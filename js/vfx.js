import * as THREE from 'three';

export class VFXManager {
  constructor(scene) {
    this.scene = scene;
    this.tracers = [];
    this.casings = [];
    this.sparks = [];
    this.flashes = [];

    // Shared geometries & materials
    this.tracerGeo = new THREE.CylinderGeometry(0.012, 0.012, 1.8, 6);
    this.tracerGeo.rotateX(Math.PI / 2);
    this.tracerMat = new THREE.MeshBasicMaterial({ color: 0xffd27d });

    this.casingGeo = new THREE.CylinderGeometry(0.006, 0.006, 0.045, 8);
    this.casingGeo.rotateX(Math.PI / 2);
    this.casingMat = new THREE.MeshStandardMaterial({
      color: 0xd9a841,
      metalness: 0.9,
      roughness: 0.22
    });

    this.sparkGeo = new THREE.BoxGeometry(0.025, 0.025, 0.09);
    this.sparkMat = new THREE.MeshBasicMaterial({ color: 0xffaa33 });
    this.bloodSparkMat = new THREE.MeshBasicMaterial({ color: 0xff3b30 });

    this.flashGeo = new THREE.OctahedronGeometry(0.14, 0);
    this.flashMat = new THREE.MeshBasicMaterial({
      color: 0xffc857,
      transparent: true,
      opacity: 0.9
    });

    // Dynamic muzzle flash light
    this.muzzleLight = new THREE.PointLight(0xffaa44, 0, 12, 2);
    this.scene.add(this.muzzleLight);
    this.muzzleLightTimer = 0;
  }

  spawnMuzzleFlash(worldPos) {
    this.muzzleLight.position.copy(worldPos);
    this.muzzleLight.intensity = 18;
    this.muzzleLightTimer = 0.045;

    const flash = new THREE.Mesh(this.flashGeo, this.flashMat.clone());
    flash.position.copy(worldPos);
    flash.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    flash.scale.set(1.2, 1.2, 2.2);
    this.scene.add(flash);
    this.flashes.push({ mesh: flash, life: 0.045, maxLife: 0.045 });
  }

  spawnTracer(startPos, endPos) {
    const dir = new THREE.Vector3().subVectors(endPos, startPos);
    const totalDist = dir.length();
    if (totalDist < 0.5) return;
    dir.normalize();

    const mesh = new THREE.Mesh(this.tracerGeo, this.tracerMat);
    mesh.position.copy(startPos);
    mesh.lookAt(endPos);
    this.scene.add(mesh);

    this.tracers.push({
      mesh,
      dir,
      traveled: 0,
      totalDist,
      speed: 220
    });
  }

  spawnShellCasing(worldPos, rightVec, upVec, forwardVec) {
    const mesh = new THREE.Mesh(this.casingGeo, this.casingMat);
    mesh.position.copy(worldPos);
    mesh.castShadow = true;
    this.scene.add(mesh);

    const vel = new THREE.Vector3()
      .addScaledVector(rightVec, 2.4 + Math.random() * 1.1)
      .addScaledVector(upVec, 2.1 + Math.random() * 0.9)
      .addScaledVector(forwardVec, -0.4 + Math.random() * 0.6);

    this.casings.push({
      mesh,
      vel,
      angVel: new THREE.Vector3(
        (Math.random() - 0.5) * 30,
        (Math.random() - 0.5) * 30,
        (Math.random() - 0.5) * 30
      ),
      life: 3.5
    });
  }

  spawnImpactSparks(point, normal, isTarget = false) {
    const count = isTarget ? 10 : 7;
    const mat = isTarget ? this.bloodSparkMat : this.sparkMat;
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.sparkGeo, mat);
      mesh.position.copy(point);
      const vel = normal.clone()
        .multiplyScalar(2.5 + Math.random() * 4.5)
        .add(new THREE.Vector3(
          (Math.random() - 0.5) * 5,
          (Math.random() - 0.2) * 5,
          (Math.random() - 0.5) * 5
        ));
      mesh.lookAt(point.clone().add(vel));
      this.scene.add(mesh);
      this.sparks.push({ mesh, vel, life: 0.22 + Math.random() * 0.18 });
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
        this.scene.remove(f.mesh);
        f.mesh.material.dispose();
        this.flashes.splice(i, 1);
      } else {
        f.mesh.material.opacity = f.life / f.maxLife;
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
