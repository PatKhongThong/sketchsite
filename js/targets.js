import { finishModel, contact } from './surfaces.js';
import { Sentinel } from './sentinel.js';
import { YardRoutes } from './navigation.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const SPAWN_SPOTS = [
  { x: -10, z: -4 },
  { x: 10, z: -4 },
  { x: -14, z: -16 },
  { x: 0, z: -18 },
  { x: 14, z: -16 },
  { x: -8, z: -28 },
  { x: 8, z: -28 },
  { x: -16, z: -34 },
  { x: 0, z: -36 },
  { x: 16, z: -34 },
  { x: -5, z: -8 },
  { x: 5, z: -8 }
];

export class EnemyManager {
  constructor(scene, physics = null) {
    this.scene = scene;
    this.physics = physics;
    this.loader = new GLTFLoader();
    this.template = null;
    this.enemies = [];
    this.dyingEnemies = [];
    this.disabled = [];
    this.hitMeshes = [];
    this.wave = 1;
    this.routes = new YardRoutes();
    this.losRay = new THREE.Raycaster();
  }

  async loadAssets() {
    const gltf = await this.loader.loadAsync('assets/models/sentinel.glb');
    this.template = gltf.scene;
    finishModel(this.template,true);
    this.template.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
  }

  spawnWave(waveNum) {
    this.wave = waveNum;
    const count = Math.min(SPAWN_SPOTS.length, 5 + waveNum * 2);
    const shuffled = SPAWN_SPOTS.filter(p=>waveNum!==1 || p.z<=-14).sort(() => Math.random() - 0.5);
    for (let i = 0; i < count; i++) {
      let role = 'rifleman';
      if (i % 3 === 1) role = 'rusher';
      if (i === 0 && waveNum >= 2) role = 'juggernaut';
      if (waveNum===1 && i===0) {
        this._spawnOperative({x:0,z:6.8},'rifleman');
        this.enemies[0].patrol = 0;
        this.enemies[0].sentry = true;
      } else this._spawnOperative(shuffled[i], role);
    }
  }

  _spawnOperative(spot, role) {
    const root = this.template.clone();
    const baseScale = role === 'juggernaut' ? 1.36 : role === 'rusher' ? 0.98 : 1.06;
    root.scale.setScalar(baseScale);
    root.position.set(spot.x, 0, spot.z);
    this.scene.add(root);

    const maxHp = role === 'juggernaut'
      ? 160 + Math.min(60,this.wave*8)
      : role === 'rusher'
        ? 62 + Math.min(18,this.wave*3)
        : 78 + Math.min(22,this.wave*3);

    const enemy = {
      root,
      rig: new Sentinel(root,role),
      memory: root.position.clone(), searchRoute: new YardRoutes(),
      alert: 0, suspicion: 0, scan: Math.random()*0.18, sees: false,
      patrol: Math.random() * Math.PI * 2,
      blocked: true, stride: new THREE.Vector3(),
      role,
      baseScale,
      hp: maxHp,
      maxHp,
      anchor: new THREE.Vector3(spot.x, 0, spot.z),
      strafePhase: Math.random() * Math.PI * 2,
      strafeAmp: role === 'rusher' ? 0.6 : 1.4 + Math.random() * 1.4,
      strafeSpeed: role === 'rusher' ? 2.4 : 1.1 + Math.random() * 0.6,
      fireCooldown: 0.9 + Math.random() * 1.4,
      flashTimer: 0,
      stunTimer: 0,
      meshes: []
    };

    root.traverse((obj) => {
      if (obj.isMesh) {
        obj.userData.targetRef = enemy;
        let parent = obj;
        while (parent && parent !== root && parent.name !== 'head') parent = parent.parent;
        obj.userData.isHead = parent?.name === 'head';
        this.hitMeshes.push(obj);
        enemy.meshes.push(obj);
      }
    });

    enemy.shadow=contact(root,1.06,.85);
    this.enemies.push(enemy);
  }

  noise(origin, radius, clue=origin) {
    for (const e of this.enemies) {
      if (e.root.position.distanceToSquared(origin) > radius*radius) continue;
      if (!e.sees) e.memory.copy(clue);
      if (e.alert <= 0) e.fireCooldown = 0.62;
      e.alert = Math.max(e.alert,5.5);
    }
  }

  damageEnemy(enemy, baseDamage, isHeadshot, hitDir = null) {
    const dmg = Math.round(baseDamage * (isHeadshot ? 3.0 : 1.0));
    const unseen = enemy.alert <= 0;
    enemy.hp -= dmg;
    if (!enemy.sees && hitDir) enemy.memory.copy(enemy.root.position).addScaledVector(hitDir,-4);
    enemy.alert = 6;
    enemy.flashTimer = 0.09;

    if (enemy.hp <= 0) {
      const pos = enemy.root.position.clone();
      const role = enemy.role;
      this._beginFall(enemy, isHeadshot, hitDir);
      return { killed: true, unseen, dmg, isHeadshot, pos, role };
    }
    return { killed: false, dmg, isHeadshot };
  }

  blastNear(origin, radius = 8.5, maxDamage = 240) {
    const results = [];
    const snapshot = [...this.enemies];
    for (const e of snapshot) {
      const d = e.root.position.distanceTo(origin);
      if (d <= radius) {
        const falloff = 1 - (d / radius) * 0.65;
        const dir = new THREE.Vector3().subVectors(e.root.position, origin).normalize();
        const res = this.damageEnemy(e, maxDamage * falloff, false, dir);
        if (res.killed) results.push(res);
      }
    }
    return results;
  }

  retire(enemy) {
    enemy.shadow.removeFromParent();
    for (const m of enemy.meshes) {
      const idx = this.hitMeshes.indexOf(m);
      if (idx !== -1) this.hitMeshes.splice(idx, 1);
    }
    const eIdx = this.enemies.indexOf(enemy);
    if (eIdx !== -1) this.enemies.splice(eIdx, 1);

  }

  _beginFall(enemy, isHeadshot, hitDir = null) {
    this.retire(enemy);
    if (this.physics && this.physics.ready) {
      const s = enemy.baseScale;
      const halfH = 0.85 * s;
      const pos = {
        x: enemy.root.position.x,
        y: enemy.root.position.y + halfH,
        z: enemy.root.position.z
      };
      const dir = hitDir ? hitDir.clone().normalize() : new THREE.Vector3(0, 0, -1);
      const strength = isHeadshot ? 5.5 : 3.2;
      const linVel = {
        x: dir.x * strength,
        y: 1.8 + Math.random() * 1.2,
        z: dir.z * strength
      };
      const angVel = {
        x: (Math.random() - 0.5) * 6 + dir.z * (isHeadshot ? 8 : 5),
        y: (Math.random() - 0.5) * 4,
        z: (Math.random() - 0.5) * 6 - dir.x * (isHeadshot ? 8 : 5)
      };
      this.physics.createDynamicBox(
        enemy.root,
        { x: 0.28 * s, y: halfH, z: 0.22 * s },
        pos,
        linVel,
        angVel,
        {
          mass: 75,
          restitution: 0.18,
          friction: 0.75,
          quat: enemy.root.quaternion,
          meshOffset: { x: 0, y: -halfH, z: 0 },
          life: 3.2
        }
      );
      return;
    }

    this.dyingEnemies.push({
      root: enemy.root,
      timer: 1.4,
      fallProgress: 0,
      kickSpeed: isHeadshot ? 3.6 : 2.1
    });
  }

  stunNear(origin, radius = 12, duration = 3.2) {
    let count = 0;
    for (const e of this.enemies) {
      if (e.root.position.distanceTo(origin) <= radius) {
        e.stunTimer = duration;
        count += 1;
      }
    }
    return count;
  }

  update(dt, playerPos, envMeshes, onEnemyFire, boxes, eyeHeight) {
    this.routes.update(dt, playerPos, boxes);
    for (const e of this.enemies) {
      if (e.stunTimer > 0) {
        e.stunTimer -= dt;
        e.rig.update(e,dt,0,0,1,1);
        continue;
      }

      const dx = playerPos.x - e.root.position.x;
      const dz = playerPos.z - e.root.position.z;
      const distToPlayer = Math.hypot(dx, dz) || 0.001;

      const pos = e.root.position;
      const rush = e.role === 'rusher';
      e.alert = Math.max(0,e.alert-dt);
      e.scan -= dt;
      if (e.scan <= 0) {
        e.scan = 0.17;
        const forward = (-Math.sin(e.root.rotation.y)*dx-Math.cos(e.root.rotation.y)*dz)/distToPlayer;
        const range = eyeHeight < 1.35 ? 13 : 22;
        e.sees = false;
        if (e.alert > 0 || (distToPlayer < 2.5 && eyeHeight>1.35) || (forward > 0.34 && distToPlayer < range)) {
          const eye = new THREE.Vector3(pos.x,1.48*e.baseScale,pos.z);
          const look = new THREE.Vector3(dx,playerPos.y+eyeHeight-eye.y,dz);
          this.losRay.far = look.length();
          this.losRay.set(eye,look.normalize());
          e.sees = this.losRay.intersectObjects(envMeshes,false).length === 0;
        }
        e.blocked = !e.sees;
      }
      if (e.sees) {
        e.memory.copy(playerPos);
        e.suspicion += dt*(distToPlayer < 5 ? 5 : eyeHeight < 1.35 ? 0.95 : 1.9);
        if (e.alert > 0 || e.suspicion >= 1) {
          if (e.alert <= 0) e.fireCooldown = 0.38;
          e.alert = 5;
        }
      } else e.suspicion = Math.max(0,e.suspicion-dt*1.6);
      const awake = e.alert > 0;
      const advance = e.blocked || distToPlayer > (rush ? 4 : 14);
      e.strafePhase += dt * e.strafeSpeed;
      const step = e.stride;
      if (!awake) {
        e.patrol += dt*0.59;
        step.set(THREE.MathUtils.clamp(e.anchor.x+Math.sin(e.patrol)*2-pos.x,-1,1),0,
          THREE.MathUtils.clamp(e.anchor.z+Math.cos(e.patrol)*1.35-pos.z,-1,1));
      } else if (!e.sees) {
        e.searchRoute.update(dt,e.memory,boxes);
        if (Math.hypot(e.memory.x-pos.x,e.memory.z-pos.z)<1.2) step.set(0,0,0);
        else e.searchRoute.steer(pos,step).multiplyScalar(rush ? 3.1 : 1.7);
      } else if (advance) {
        this.routes.steer(pos,step).multiplyScalar(rush ? 4.35 : e.role === 'juggernaut' ? 1.55 : 2.45);
      } else {
        step.set(dz,0,-dx).normalize().multiplyScalar(Math.cos(e.strafePhase)*1.65);
      }
      for (const neighbor of this.enemies) {
        if (neighbor === e) continue;
        const x = pos.x-neighbor.root.position.x, z = pos.z-neighbor.root.position.z;
        const separation = Math.hypot(x,z);
        if (separation > 0 && separation < 1.35) {
          step.x += x*(1.35-separation)*3/separation;
          step.z += z*(1.35-separation)*3/separation;
        }
      }
      const x = pos.x, z = pos.z;
      this.routes.move(pos,step.multiplyScalar(dt));
      const travel = Math.hypot(pos.x-x,pos.z-z);
      e.rig.update(e,dt,travel,dx,dz,playerPos.y+eyeHeight);
      const patrolYaw=(e.sentry ? 0 : Math.PI)+Math.sin(e.patrol)*(e.sentry ? .65 : 1.35);
      const searchYaw=Math.atan2(pos.x-e.memory.x,pos.z-e.memory.z)+.45*Math.sin(e.strafePhase*2);
      const heading = e.sees ? Math.atan2(-dx,-dz) : awake ? searchYaw : patrolYaw;
      const turn = heading-e.root.rotation.y;
      e.root.rotation.y += Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-10*dt));
      e.flashTimer = Math.max(0,e.flashTimer-dt);
      e.root.rotation.x = -e.flashTimer*1.3;

      if (!awake) continue;
      e.fireCooldown -= dt;
      if (e.sees && e.fireCooldown <= 0) {
        const baseCd = e.role === 'juggernaut' ? 0.65 : e.role === 'rusher' ? 0.85 : 1.5;
        e.fireCooldown = Math.max(0.45, baseCd - this.wave * 0.08) + Math.random() * 0.55;
        const eyeOrigin = new THREE.Vector3(e.root.position.x, 1.48 * e.baseScale, e.root.position.z);
        const targetPos = new THREE.Vector3(playerPos.x, playerPos.y + eyeHeight, playerPos.z);
        const dir = new THREE.Vector3().subVectors(targetPos, eyeOrigin);
        const dist = dir.length();
        e.blocked = true;
        if (dist < 38) {
          dir.normalize();
          this.losRay.set(eyeOrigin, dir);
          this.losRay.far = dist;
          const blocked = this.losRay.intersectObjects(envMeshes, false);
          e.blocked = blocked.length > 0;
          if (!e.blocked) {
            this.noise(pos,12,e.memory);
            onEnemyFire(eyeOrigin, targetPos, dist);
            e.rig.recoil = 1;
          }
        }
      }
    }

    for (let i=this.disabled.length-1; i>=0; i--) {
      const down=this.disabled[i];
      down.life-=dt;
      if (down.life<=0) {
        this.scene.remove(down.root);
        this.disabled.splice(i,1);
      }
    }
    for (let i = this.dyingEnemies.length - 1; i >= 0; i--) {
      const d = this.dyingEnemies[i];
      d.timer -= dt;
      d.fallProgress = Math.min(1, d.fallProgress + dt * 5.2);
      d.root.rotation.x = -d.fallProgress * (Math.PI * 0.48);
      d.root.position.y = d.fallProgress * 0.14;
      const back = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(0, d.root.rotation.y, 0));
      if (d.fallProgress < 0.7) {
        d.root.position.addScaledVector(back, d.kickSpeed * dt);
      }
      if (d.timer <= 0) {
        this.scene.remove(d.root);
        this.dyingEnemies.splice(i, 1);
      }
    }
  }
}
