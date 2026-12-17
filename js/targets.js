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
    this.hitMeshes = [];
    this.wave = 1;
    this.losRay = new THREE.Raycaster();
  }

  async loadAssets() {
    const gltf = await this.loader.loadAsync('assets/models/operative.glb');
    this.template = gltf.scene;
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
    const shuffled = [...SPAWN_SPOTS].sort(() => Math.random() - 0.5);
    for (let i = 0; i < count; i++) {
      let role = 'rifleman';
      if (i % 3 === 1) role = 'rusher';
      if (i === 0 && waveNum >= 2) role = 'juggernaut';
      this._spawnOperative(shuffled[i], role);
    }
  }

  _spawnOperative(spot, role) {
    const root = this.template.clone();
    const baseScale = role === 'juggernaut' ? 1.36 : role === 'rusher' ? 0.98 : 1.06;
    root.scale.setScalar(baseScale);
    root.position.set(spot.x, 0, spot.z);
    this.scene.add(root);

    const maxHp = role === 'juggernaut'
      ? 260 + this.wave * 30
      : role === 'rusher'
        ? 65 + this.wave * 10
        : 90 + this.wave * 15;

    const enemy = {
      root,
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
        // Tint Juggernaut armor gold-bronze & Rusher visor bright orange
        if (role === 'juggernaut' && obj.name === 'torso') {
          obj.material = obj.material.clone();
          obj.material.color.setHex(0x52452d);
        }
        obj.userData.targetRef = enemy;
        obj.userData.isHead = obj.name === 'head_helmet' || obj.name === 'visor_glow';
        this.hitMeshes.push(obj);
        enemy.meshes.push(obj);
      }
    });

    this.enemies.push(enemy);
  }

  damageEnemy(enemy, baseDamage, isHeadshot, hitDir = null) {
    const dmg = Math.round(baseDamage * (isHeadshot ? 3.0 : 1.0));
    enemy.hp -= dmg;
    enemy.flashTimer = 0.09;

    if (enemy.hp <= 0) {
      const pos = enemy.root.position.clone();
      const role = enemy.role;
      this._beginFall(enemy, isHeadshot, hitDir);
      return { killed: true, dmg, isHeadshot, pos, role };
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

  _beginFall(enemy, isHeadshot, hitDir = null) {
    for (const m of enemy.meshes) {
      const idx = this.hitMeshes.indexOf(m);
      if (idx !== -1) this.hitMeshes.splice(idx, 1);
    }
    const eIdx = this.enemies.indexOf(enemy);
    if (eIdx !== -1) this.enemies.splice(eIdx, 1);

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

  update(dt, playerPos, envMeshes, onEnemyFire) {
    for (const e of this.enemies) {
      if (e.stunTimer > 0) {
        e.stunTimer -= dt;
        e.root.rotation.y += dt * 4.5;
        continue;
      }

      const dx = playerPos.x - e.root.position.x;
      const dz = playerPos.z - e.root.position.z;
      const distToPlayer = Math.hypot(dx, dz) || 0.001;

      if (e.role === 'rusher' && distToPlayer > 4.2 && distToPlayer < 36) {
        // Rusher aggressively closes distance
        const rushSpeed = 4.4;
        e.root.position.x += (dx / distToPlayer) * rushSpeed * dt;
        e.root.position.z += (dz / distToPlayer) * rushSpeed * dt;
      } else {
        e.strafePhase += dt * e.strafeSpeed;
        e.root.position.x = e.anchor.x + Math.sin(e.strafePhase) * e.strafeAmp;
        if (e.role === 'juggernaut' && distToPlayer > 9) {
          e.root.position.z += (dz / distToPlayer) * 1.1 * dt;
        }
      }

      e.root.rotation.y = Math.atan2(dx, dz);

      if (e.flashTimer > 0) {
        e.flashTimer -= dt;
        e.root.scale.setScalar(e.baseScale * 1.07);
      } else {
        e.root.scale.setScalar(e.baseScale);
      }

      e.fireCooldown -= dt;
      if (e.fireCooldown <= 0) {
        const baseCd = e.role === 'juggernaut' ? 0.65 : e.role === 'rusher' ? 0.85 : 1.5;
        e.fireCooldown = Math.max(0.45, baseCd - this.wave * 0.08) + Math.random() * 0.55;
        const eyeOrigin = new THREE.Vector3(e.root.position.x, 1.48 * e.baseScale, e.root.position.z);
        const targetPos = new THREE.Vector3(playerPos.x, playerPos.y + 1.45, playerPos.z);
        const dir = new THREE.Vector3().subVectors(targetPos, eyeOrigin);
        const dist = dir.length();
        if (dist < 38) {
          dir.normalize();
          this.losRay.set(eyeOrigin, dir);
          this.losRay.far = dist;
          const blocked = this.losRay.intersectObjects(envMeshes, false);
          if (blocked.length === 0) {
            onEnemyFire(eyeOrigin, targetPos, dist);
          }
        }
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
