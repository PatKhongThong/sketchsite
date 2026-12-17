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
  constructor(scene) {
    this.scene = scene;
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
    const count = Math.min(SPAWN_SPOTS.length, 4 + waveNum * 2);
    const shuffled = [...SPAWN_SPOTS].sort(() => Math.random() - 0.5);
    for (let i = 0; i < count; i++) {
      this._spawnOperative(shuffled[i]);
    }
  }

  _spawnOperative(spot) {
    const root = this.template.clone();
    root.scale.setScalar(1.06);
    root.position.set(spot.x, 0, spot.z);
    this.scene.add(root);

    const maxHp = 90 + this.wave * 15;
    const enemy = {
      root,
      hp: maxHp,
      maxHp,
      anchor: new THREE.Vector3(spot.x, 0, spot.z),
      strafePhase: Math.random() * Math.PI * 2,
      strafeAmp: 1.2 + Math.random() * 1.4,
      strafeSpeed: 1.1 + Math.random() * 0.6,
      fireCooldown: 1.0 + Math.random() * 1.5,
      flashTimer: 0,
      stunTimer: 0,
      meshes: []
    };

    root.traverse((obj) => {
      if (obj.isMesh) {
        obj.userData.targetRef = enemy;
        obj.userData.isHead = obj.name === 'head_helmet' || obj.name === 'visor_glow';
        this.hitMeshes.push(obj);
        enemy.meshes.push(obj);
      }
    });

    this.enemies.push(enemy);
  }

  damageEnemy(enemy, baseDamage, isHeadshot) {
    const dmg = Math.round(baseDamage * (isHeadshot ? 3.0 : 1.0));
    enemy.hp -= dmg;
    enemy.flashTimer = 0.09;

    if (enemy.hp <= 0) {
      this._beginFall(enemy, isHeadshot);
      return { killed: true, dmg, isHeadshot };
    }
    return { killed: false, dmg, isHeadshot };
  }

  _beginFall(enemy, isHeadshot) {
    for (const m of enemy.meshes) {
      const idx = this.hitMeshes.indexOf(m);
      if (idx !== -1) this.hitMeshes.splice(idx, 1);
    }
    const eIdx = this.enemies.indexOf(enemy);
    if (eIdx !== -1) this.enemies.splice(eIdx, 1);

    this.dyingEnemies.push({
      root: enemy.root,
      timer: 1.35,
      fallProgress: 0,
      kickSpeed: isHeadshot ? 3.2 : 1.8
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

      e.strafePhase += dt * e.strafeSpeed;
      e.root.position.x = e.anchor.x + Math.sin(e.strafePhase) * e.strafeAmp;

      const dx = playerPos.x - e.root.position.x;
      const dz = playerPos.z - e.root.position.z;
      e.root.rotation.y = Math.atan2(dx, dz);

      if (e.flashTimer > 0) {
        e.flashTimer -= dt;
        e.root.scale.setScalar(1.12);
      } else {
        e.root.scale.setScalar(1.06);
      }

      e.fireCooldown -= dt;
      if (e.fireCooldown <= 0) {
        e.fireCooldown = Math.max(0.55, 1.8 - this.wave * 0.12) + Math.random() * 0.7;
        const eyeOrigin = new THREE.Vector3(e.root.position.x, 1.48, e.root.position.z);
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

    // Update falling eliminated operatives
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
