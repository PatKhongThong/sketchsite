import * as THREE from 'three';

const MAX_DECALS = 40;

export class VFXManager {
  constructor(scene) {
    this.scene = scene;
    this.tracers = [];
    this.casings = [];
    this.sparks = [];
    this.flashes = [];
    this.smokes = [];
    this.decals = [];

    this.tracerGeo = new THREE.CylinderGeometry(0.010, 0.010, 2.2, 6);
    this.tracerGeo.rotateX(Math.PI / 2);
    this.tracerMat = new THREE.MeshBasicMaterial({ color: 0xffe08a });
    this.enemyTracerMat = new THREE.MeshBasicMaterial({ color: 0xff4655 });

    this.casingGeo = new THREE.CylinderGeometry(0.006, 0.006, 0.045, 8);
    this.casingGeo.rotateX(Math.PI / 2);
    this.casingMat = new THREE.MeshStandardMaterial({
      color: 0xd9a841,
      metalness: 0.92,
      roughness: 0.20
    });

    this.sparkGeo = new THREE.BoxGeometry(0.020, 0.020, 0.085);
    this.sparkMat = new THREE.MeshBasicMaterial({ color: 0xffb347 });
    this.bloodSparkMat = new THREE.MeshBasicMaterial({ color: 0xff4655 });

    this.flashCoreGeo = new THREE.OctahedronGeometry(0.085, 0);
    this.flashSpikeGeo = new THREE.ConeGeometry(0.05, 0.24, 5);
    this.flashSpikeGeo.rotateX(Math.PI / 2);
    this.flashCoreMat = new THREE.MeshBasicMaterial({ color: 0xfff5d6, transparent: true, opacity: 0.95 });
    this.flashSpikeMat = new THREE.MeshBasicMaterial({ color: 0xff9f2e, transparent: true, opacity: 0.85 });

    this.smokeGeo = new THREE.DodecahedronGeometry(0.075, 0);
    this.smokeMat = new THREE.MeshBasicMaterial({ color: 0x9aa4b2, transparent: true, opacity: 0.24 });

    this.decalGeo = new THREE.CircleGeometry(0.042, 8);
    this.decalMat = new THREE.MeshBasicMaterial({ color: 0x11151b, transparent: true, opacity: 0.78, depthWrite: false });

    this.muzzleLight = new THREE.PointLight(0xffb454, 0, 14, 2);
    this.scene.add(this.muzzleLight);
    this.muzzleLightTimer = 0;

    this._tmpVec = new THREE.Vector3();
  }

  spawnMuzzleFlash(worldPos, forwardVec) {
    this.muzzleLight.position.copy(worldPos);
    this.muzzleLight.intensity = 22;
    this.muzzleLightTimer = 0.048;

    const group = new THREE.Group();
    group.position.copy(worldPos);
    if (forwardVec) {
      this._tmpVec.copy(worldPos).add(forwardVec);
      group.lookAt(this._tmpVec);
    }

    group.add(new THREE.Mesh(this.flashCoreGeo, this.flashCoreMat));
    for (let i = 0; i < 3; i++) {
      const spike = new THREE.Mesh(this.flashSpikeGeo, this.flashSpikeMat);
      spike.rotation.z = (i * Math.PI * 2) / 3 + Math.random() * 0.4;
      spike.rotation.x = 0.35;
      spike.position.z = 0.08;
      group.add(spike);
    }

    this.scene.add(group);
    this.flashes.push({ group, life: 0.045, maxLife: 0.045 });

    const smoke = new THREE.Mesh(this.smokeGeo, this.smokeMat);
    smoke.position.copy(worldPos);
    this.scene.add(smoke);
    const vel = forwardVec ? forwardVec.clone().multiplyScalar(1.7) : new THREE.Vector3();
    vel.y += 0.6;
    this.smokes.push({ mesh: smoke, vel, life: 0.42, maxLife: 0.42 });
  }

  spawnTracer(startPos, endPos, isEnemy = false) {
    const dir = new THREE.Vector3().subVectors(endPos, startPos);
    const totalDist = dir.length();
    if (totalDist < 0.5) return;
    dir.normalize();

    const mesh = new THREE.Mesh(this.tracerGeo, isEnemy ? this.enemyTracerMat : this.tracerMat);
    mesh.position.copy(startPos);
    mesh.lookAt(endPos);
    this.scene.add(mesh);

    this.tracers.push({ mesh, dir, traveled: 0, totalDist, speed: isEnemy ? 140 : 260 });
  }

  spawnShellCasing(worldPos, rightVec, upVec, forwardVec) {
    const mesh = new THREE.Mesh(this.casingGeo, this.casingMat);
    mesh.position.copy(worldPos);
    mesh.castShadow = true;
    this.scene.add(mesh);

    const vel = new THREE.Vector3()
      .addScaledVector(rightVec, 2.5 + Math.random() * 1.1)
      .addScaledVector(upVec, 2.2 + Math.random() * 0.9)
      .addScaledVector(forwardVec, -0.4 + Math.random() * 0.6);

    this.casings.push({
      mesh,
      vel,
      angVel: new THREE.Vector3(
        (Math.random() - 0.5) * 32,
        (Math.random() - 0.5) * 32,
        (Math.random() - 0.5) * 32
      ),
      life: 3.2
    });
  }

  spawnImpactDecal(point, normal) {
    if (this.decals.length >= MAX_DECALS) {
      const oldest = this.decals.shift();
      this.scene.remove(oldest);
    }
    const decal = new THREE.Mesh(this.decalGeo, this.decalMat);
    decal.position.copy(point).addScaledVector(normal, 0.008);
    this._tmpVec.copy(decal.position).add(normal);
    decal.lookAt(this._tmpVec);
    this.scene.add(decal);
    this.decals.push(decal);
  }

  spawnImpactSparks(point, normal, isTarget = false) {
    if (!isTarget) {
      this.spawnImpactDecal(point, normal);
    }
    const count = isTarget ? 12 : 7;
    const mat = isTarget ? this.bloodSparkMat : this.sparkMat;
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.sparkGeo, mat);
      mesh.position.copy(point);
      const vel = normal.clone()
        .multiplyScalar(2.6 + Math.random() * 4.5)
        .add(new THREE.Vector3(
          (Math.random() - 0.5) * 5.0,
          (Math.random() - 0.2) * 5.0,
          (Math.random() - 0.5) * 5.0
        ));
      this._tmpVec.copy(point).add(vel);
      mesh.lookAt(this._tmpVec);
      this.scene.add(mesh);
      this.sparks.push({ mesh, vel, life: 0.22 + Math.random() * 0.16 });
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
        const s = 0.7 + 0.5 * (f.life / f.maxLife);
        f.group.scale.setScalar(s);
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
        s.vel.multiplyScalar(0.95);
        s.mesh.scale.addScalar(dt * 3.5);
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
        c.vel.y = Math.abs(c.vel.y) * 0.45;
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
