import * as THREE from 'three';

const MAX_DECALS = 50;

export class VFXManager {
  constructor(scene, physics = null) {
    this.scene = scene;
    this.physics = physics;
    this.tracers = [];
    this.casings = [];
    this.sparks = [];
    this.flashes = [];
    this.smokes = [];
    this.decals = [];

    this.woodDebrisGeo = new THREE.BoxGeometry(0.28, 0.05, 0.14);
    this.woodDebrisMat = new THREE.MeshStandardMaterial({ color: 0x8c5e32, roughness: 0.8 });

    this.tracerGeo = new THREE.CylinderGeometry(0.005, 0.005, 2.4, 6);
    this.tracerGeo.rotateX(Math.PI / 2);
    this.tracerMat = new THREE.MeshBasicMaterial({ color: 0xffdf7a });
    this.enemyTracerMat = new THREE.MeshBasicMaterial({ color: 0xff4655 });

    this.casingGeo = new THREE.CylinderGeometry(0.006, 0.006, 0.045, 8);
    this.casingGeo.rotateX(Math.PI / 2);
    this.casingMat = new THREE.MeshStandardMaterial({
      color: 0xe6b84c,
      metalness: 0.94,
      roughness: 0.16
    });

    this.sparkGeo = new THREE.BoxGeometry(0.018, 0.018, 0.09);
    this.sparkMat = new THREE.MeshBasicMaterial({ color: 0xffb347 });
    this.bloodSparkMat = new THREE.MeshBasicMaterial({ color: 0xff4655 });

    this.flashCoreGeo = new THREE.OctahedronGeometry(0.042, 0);
    this.flashSpikeGeo = new THREE.ConeGeometry(0.024, 0.11, 5);
    this.flashSpikeGeo.rotateX(Math.PI / 2);
    this.flashCoreMat = new THREE.MeshBasicMaterial({ color: 0xfff8dc, transparent: true, opacity: 0.85 });
    this.flashSpikeMat = new THREE.MeshBasicMaterial({ color: 0xff9f2e, transparent: true, opacity: 0.72 });

    this.smokeGeo = new THREE.DodecahedronGeometry(0.032, 0);
    this.smokeMat = new THREE.MeshBasicMaterial({ color: 0xaab4c2, transparent: true, opacity: 0.18 });

    this.decalGeo = new THREE.CircleGeometry(0.045, 8);
    this.decalMat = new THREE.MeshBasicMaterial({ color: 0x0b0e12, transparent: true, opacity: 0.85, depthWrite: false });

    // Tactical laser dot
    this.laserDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.022, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xff2a3c })
    );
    this.laserDot.visible = false;
    this.scene.add(this.laserDot);

    this.muzzleLight = new THREE.PointLight(0xffaa44, 0, 10, 2);
    this.scene.add(this.muzzleLight);
    this.muzzleLightTimer = 0;

    this._tmpVec = new THREE.Vector3();
  }

  setLaserDot(pos, visible) {
    this.laserDot.visible = visible;
    if (visible && pos) this.laserDot.position.copy(pos);
  }

  spawnMuzzleFlash(worldPos, forwardVec) {
    this.muzzleLight.position.copy(worldPos);
    this.muzzleLight.intensity = 8;
    this.muzzleLightTimer = 0.035;

    const group = new THREE.Group();
    group.position.copy(worldPos);
    if (forwardVec) {
      this._tmpVec.copy(worldPos).add(forwardVec);
      group.lookAt(this._tmpVec);
    }

    group.add(new THREE.Mesh(this.flashCoreGeo, this.flashCoreMat));
    for (let i = 0; i < 3; i++) {
      const spike = new THREE.Mesh(this.flashSpikeGeo, this.flashSpikeMat);
      spike.rotation.z = (i * Math.PI * 2) / 3 + Math.random() * 0.5;
      spike.rotation.x = 0.35;
      spike.position.z = 0.04;
      group.add(spike);
    }

    this.scene.add(group);
    this.flashes.push({ group, life: 0.032, maxLife: 0.032 });

    // Smoke puff
    const smoke = new THREE.Mesh(this.smokeGeo, this.smokeMat);
    smoke.position.copy(worldPos);
    this.scene.add(smoke);
    const vel = forwardVec ? forwardVec.clone().multiplyScalar(2.2) : new THREE.Vector3();
    vel.y += 0.8;
    this.smokes.push({ mesh: smoke, vel, life: 0.55, maxLife: 0.55 });
  }

  spawnTracer(startPos, endPos, isEnemy = false) {
    const dir = new THREE.Vector3().subVectors(endPos, startPos);
    const totalDist = dir.length();
    if (totalDist < 0.4) return;
    dir.normalize();

    const mesh = new THREE.Mesh(this.tracerGeo, isEnemy ? this.enemyTracerMat : this.tracerMat);
    mesh.position.copy(startPos);
    mesh.lookAt(endPos);
    this.scene.add(mesh);

    this.tracers.push({ mesh, dir, traveled: 0, totalDist, speed: isEnemy ? 130 : 250 });
  }

  spawnShellCasing(worldPos, rightVec, upVec, forwardVec) {
    const mesh = new THREE.Mesh(this.casingGeo, this.casingMat);
    mesh.position.copy(worldPos);
    mesh.castShadow = true;
    this.scene.add(mesh);

    const vel = new THREE.Vector3()
      .addScaledVector(rightVec, 2.8 + Math.random() * 1.2)
      .addScaledVector(upVec, 2.6 + Math.random() * 1.0)
      .addScaledVector(forwardVec, -0.5 + Math.random() * 0.7);
    const ang = {
      x: (Math.random() - 0.5) * 32,
      y: (Math.random() - 0.5) * 32,
      z: (Math.random() - 0.5) * 32
    };

    if (this.physics && this.physics.ready) {
      this.physics.createDynamicBox(
        mesh,
        { x: 0.008, y: 0.008, z: 0.024 },
        worldPos,
        vel,
        ang,
        { mass: 0.02, restitution: 0.45, friction: 0.5, life: 3.0 }
      );
      return;
    }

    this.casings.push({
      mesh,
      vel,
      angVel: new THREE.Vector3(ang.x, ang.y, ang.z),
      life: 3.5
    });
  }

  spawnWoodDebris(pos, direction) {
    for (let i = 0; i < 8; i++) {
      const mesh = new THREE.Mesh(this.woodDebrisGeo, this.woodDebrisMat);
      const p = {
        x: pos.x + (Math.random() - 0.5) * 1.4,
        y: pos.y + (Math.random() - 0.5) * 1.2,
        z: pos.z + (Math.random() - 0.5) * 0.2
      };
      mesh.position.set(p.x, p.y, p.z);
      mesh.castShadow = true;
      this.scene.add(mesh);
      const vel = {
        x: (Math.random() - 0.5) * 8,
        y: 2 + Math.random() * 5,
        z: (Math.random() - 0.5) * 8
      };
      vel.x += direction.x * 5;
      vel.z += direction.z * 5;
      const ang = {
        x: (Math.random() - 0.5) * 18,
        y: (Math.random() - 0.5) * 18,
        z: (Math.random() - 0.5) * 18
      };
      if (this.physics && this.physics.ready) {
        this.physics.createDynamicBox(
          mesh,
          { x: 0.14, y: 0.025, z: 0.07 },
          p,
          vel,
          ang,
          { mass: 1.5, restitution: 0.35, friction: 0.65, life: 3.5 }
        );
      } else {
        this.casings.push({mesh, vel: new THREE.Vector3(vel.x, vel.y, vel.z),
          angVel: new THREE.Vector3(ang.x, ang.y, ang.z), life: 3.5});
      }
    }
  }

  spawnImpactDecal(point, normal) {
    if (this.decals.length >= MAX_DECALS) {
      const oldest = this.decals.shift();
      this.scene.remove(oldest);
    }
    const decal = new THREE.Mesh(this.decalGeo, this.decalMat);
    decal.position.copy(point).addScaledVector(normal, 0.01);
    this._tmpVec.copy(decal.position).add(normal);
    decal.lookAt(this._tmpVec);
    this.scene.add(decal);
    this.decals.push(decal);
  }

  spawnImpactSparks(point, normal, isTarget = false) {
    if (!isTarget) {
      this.spawnImpactDecal(point, normal);
    }
    const count = isTarget ? 16 : 10;
    const mat = isTarget ? this.bloodSparkMat : this.sparkMat;
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.sparkGeo, mat);
      mesh.position.copy(point);
      const vel = normal.clone()
        .multiplyScalar(3.2 + Math.random() * 5.5)
        .add(new THREE.Vector3(
          (Math.random() - 0.5) * 6.0,
          (Math.random() - 0.1) * 6.0,
          (Math.random() - 0.5) * 6.0
        ));
      this._tmpVec.copy(point).add(vel);
      mesh.lookAt(this._tmpVec);
      this.scene.add(mesh);
      this.sparks.push({ mesh, vel, life: 0.28 + Math.random() * 0.20 });
    }
  }

  update(dt) {
    if (this.muzzleLightTimer > 0) {
      this.muzzleLightTimer -= dt;
      if (this.muzzleLightTimer <= 0) this.muzzleLight.intensity = 0;
    }

    for (let i = this.flashes.length - 1; i >= 0; i--) {
      const f = this.flashes[i];
      f.life -= dt;
      if (f.life <= 0) {
        this.scene.remove(f.group);
        this.flashes.splice(i, 1);
      } else {
        f.group.scale.setScalar(0.8 + 0.6 * (f.life / f.maxLife));
      }
    }

    for (let i = this.smokes.length - 1; i >= 0; i--) {
      const s = this.smokes[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.scene.remove(s.mesh);
        this.smokes.splice(i, 1);
      } else {
        s.mesh.position.addScaledVector(s.vel, dt);
        s.vel.multiplyScalar(0.94);
        s.mesh.scale.addScalar(dt * 4.2);
      }
    }

    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const t = this.tracers[i];
      const step = t.speed * dt;
      t.traveled += step;
      t.mesh.position.addScaledVector(t.dir, step);
      if (t.traveled >= t.totalDist) {
        this.scene.remove(t.mesh);
        this.tracers.splice(i, 1);
      }
    }

    for (let i = this.casings.length - 1; i >= 0; i--) {
      const c = this.casings[i];
      c.life -= dt;
      c.vel.y -= 18.0 * dt;
      c.mesh.position.addScaledVector(c.vel, dt);
      c.mesh.rotation.x += c.angVel.x * dt;
      c.mesh.rotation.y += c.angVel.y * dt;
      c.mesh.rotation.z += c.angVel.z * dt;
      if (c.mesh.position.y <= 0.015) {
        c.mesh.position.y = 0.015;
        c.vel.y = Math.abs(c.vel.y) * 0.48;
        c.vel.x *= 0.72;
        c.vel.z *= 0.72;
        c.angVel.multiplyScalar(0.6);
      }
      if (c.life <= 0) {
        this.scene.remove(c.mesh);
        this.casings.splice(i, 1);
      }
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life -= dt;
      s.vel.y -= 14.0 * dt;
      s.mesh.position.addScaledVector(s.vel, dt);
      s.mesh.scale.multiplyScalar(0.92);
      if (s.life <= 0) {
        this.scene.remove(s.mesh);
        this.sparks.splice(i, 1);
      }
    }
  }
}
