import * as THREE from 'three';

const MAX_DECALS = 50;

export class VFXManager {
  constructor(scene) {
    this.scene = scene;
    this.tracers = [];
    this.casings = [];
    this.sparks = [];
    this.flashes = [];
    this.rings = [];
    this.smokes = [];
    this.decals = [];

    this.tracerGeo = new THREE.CylinderGeometry(0.015, 0.015, 3.6, 6);
    this.tracerGeo.rotateX(Math.PI / 2);
    this.tracerMat = new THREE.MeshBasicMaterial({ color: 0xffdf7a });
    this.enemyTracerMat = new THREE.MeshBasicMaterial({ color: 0xff4655 });

    this.casingGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.06, 8);
    this.casingGeo.rotateX(Math.PI / 2);
    this.casingMat = new THREE.MeshStandardMaterial({
      color: 0xe6b84c,
      metalness: 0.94,
      roughness: 0.16
    });

    this.sparkGeo = new THREE.BoxGeometry(0.03, 0.03, 0.14);
    this.sparkMat = new THREE.MeshBasicMaterial({ color: 0xffb347 });
    this.bloodSparkMat = new THREE.MeshBasicMaterial({ color: 0xff4655 });

    this.flashCoreGeo = new THREE.OctahedronGeometry(0.13, 0);
    this.flashSpikeGeo = new THREE.ConeGeometry(0.075, 0.36, 5);
    this.flashSpikeGeo.rotateX(Math.PI / 2);
    this.flashCoreMat = new THREE.MeshBasicMaterial({ color: 0xfff8dc, transparent: true, opacity: 0.98 });
    this.flashSpikeMat = new THREE.MeshBasicMaterial({ color: 0xff9f2e, transparent: true, opacity: 0.90 });

    this.ringGeo = new THREE.RingGeometry(0.05, 0.09, 16);
    this.ringMat = new THREE.MeshBasicMaterial({ color: 0xffcc66, side: THREE.DoubleSide, transparent: true, opacity: 0.75 });

    this.smokeGeo = new THREE.DodecahedronGeometry(0.11, 0);
    this.smokeMat = new THREE.MeshBasicMaterial({ color: 0xaab4c2, transparent: true, opacity: 0.28 });

    this.decalGeo = new THREE.CircleGeometry(0.055, 8);
    this.decalMat = new THREE.MeshBasicMaterial({ color: 0x0b0e12, transparent: true, opacity: 0.85, depthWrite: false });

    // Tactical laser dot
    this.laserDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.024, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xff2a3c })
    );
    this.laserDot.visible = false;
    this.scene.add(this.laserDot);

    this.muzzleLight = new THREE.PointLight(0xffaa44, 0, 18, 2);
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
    this.muzzleLight.intensity = 28;
    this.muzzleLightTimer = 0.055;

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
      spike.rotation.x = 0.38;
      spike.position.z = 0.12;
      group.add(spike);
    }

    this.scene.add(group);
    this.flashes.push({ group, life: 0.052, maxLife: 0.052 });

    // Shockwave ring
    const ring = new THREE.Mesh(this.ringGeo, this.ringMat);
    ring.position.copy(worldPos);
    if (forwardVec) {
      this._tmpVec.copy(worldPos).add(forwardVec);
      ring.lookAt(this._tmpVec);
    }
    this.scene.add(ring);
    this.rings.push({ mesh: ring, life: 0.08, maxLife: 0.08 });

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

    this.casings.push({
      mesh,
      vel,
      angVel: new THREE.Vector3(
        (Math.random() - 0.5) * 36,
        (Math.random() - 0.5) * 36,
        (Math.random() - 0.5) * 36
      ),
      life: 3.5
    });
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

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.scene.remove(r.mesh);
        this.rings.splice(i, 1);
      } else {
        const p = 1 - r.life / r.maxLife;
        r.mesh.scale.setScalar(1 + p * 5.5);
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
