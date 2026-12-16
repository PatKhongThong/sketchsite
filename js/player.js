import * as THREE from 'three';

export class PlayerController {
  constructor(camera, colliders = []) {
    this.camera = camera;
    this.colliders = colliders;

    this.position = new THREE.Vector3(0, 0, 14);
    this.velocity = new THREE.Vector3();

    this.yaw = 0;
    this.pitch = 0;

    // Recoil spring state
    this.recoilPitch = 0;
    this.recoilYaw = 0;
    this.recoilVelPitch = 0;
    this.recoilVelYaw = 0;

    // Stance & movement
    this.eyeHeight = 1.68;
    this.targetEyeHeight = 1.68;
    this.leanAmount = 0;
    this.slideTimer = 0;
    this.slideDir = new THREE.Vector3();
    this.grounded = true;
    this.bobPhase = 0;
    this.bobAmp = 0;

    this.stance = 'STANDING';
    this.speed = 0;

    this.keys = {};
    this.adsFactor = 0;
    this.baseFov = 75;

    this._bindEvents();
  }

  _bindEvents() {
    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      if ((e.code === 'KeyC' || e.code === 'ControlLeft') && this.keys['ShiftLeft'] && this.grounded && this.slideTimer <= 0 && this.speed > 5.0) {
        this._startSlide();
      }
    });
    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });
    document.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement === null) return;
      const sens = THREE.MathUtils.lerp(0.0020, 0.00055, this.adsFactor);
      this.yaw -= e.movementX * sens;
      this.pitch -= e.movementY * sens;
      this.pitch = THREE.MathUtils.clamp(this.pitch, -Math.PI * 0.47, Math.PI * 0.47);
    });
  }

  _startSlide() {
    this.slideTimer = 0.55;
    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const dir = new THREE.Vector3();
    if (this.keys['KeyW']) dir.add(forward);
    if (this.keys['KeyS']) dir.sub(forward);
    if (this.keys['KeyD']) dir.add(right);
    if (this.keys['KeyA']) dir.sub(right);
    if (dir.lengthSq() < 0.01) dir.copy(forward);
    dir.normalize();
    this.slideDir.copy(dir);
    this.velocity.x = dir.x * 13.5;
    this.velocity.z = dir.z * 13.5;
  }

  addRecoil(pitchKick, yawKick) {
    this.recoilVelPitch += pitchKick;
    this.recoilVelYaw += yawKick;
  }

  update(dt, adsFactor, targetFov) {
    this.adsFactor = adsFactor;

    const crouchHeld = this.keys['KeyC'] || this.keys['ControlLeft'];
    const sprintHeld = (this.keys['ShiftLeft'] || this.keys['ShiftRight']) && !crouchHeld && adsFactor < 0.2;

    if (this.slideTimer > 0) {
      this.slideTimer -= dt;
      this.stance = 'SLIDING';
      this.targetEyeHeight = 0.85;
    } else if (crouchHeld) {
      this.stance = 'CROUCH';
      this.targetEyeHeight = 1.05;
    } else if (sprintHeld && (this.keys['KeyW'] || this.keys['KeyA'] || this.keys['KeyD'])) {
      this.stance = 'SPRINT';
      this.targetEyeHeight = 1.68;
    } else {
      this.stance = 'STANDING';
      this.targetEyeHeight = 1.68;
    }

    this.eyeHeight = THREE.MathUtils.lerp(this.eyeHeight, this.targetEyeHeight, 1 - Math.exp(-14 * dt));

    // Wish direction
    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const wish = new THREE.Vector3();
    if (this.keys['KeyW']) wish.add(forward);
    if (this.keys['KeyS']) wish.sub(forward);
    if (this.keys['KeyD']) wish.add(right);
    if (this.keys['KeyA']) wish.sub(right);
    if (wish.lengthSq() > 0) wish.normalize();

    let maxSpeed = 6.2;
    if (this.stance === 'SPRINT') maxSpeed = 9.4;
    else if (this.stance === 'CROUCH') maxSpeed = 3.4;
    if (adsFactor > 0.3) maxSpeed = Math.min(maxSpeed, 3.6);

    if (this.slideTimer > 0) {
      // Slide friction
      const drag = Math.exp(-2.8 * dt);
      this.velocity.x *= drag;
      this.velocity.z *= drag;
    } else {
      const accel = this.grounded ? 14.0 : 4.5;
      const targetVx = wish.x * maxSpeed;
      const targetVz = wish.z * maxSpeed;
      this.velocity.x = THREE.MathUtils.lerp(this.velocity.x, targetVx, 1 - Math.exp(-accel * dt));
      this.velocity.z = THREE.MathUtils.lerp(this.velocity.z, targetVz, 1 - Math.exp(-accel * dt));
    }

    // Jump
    if (this.keys['Space'] && this.grounded) {
      this.velocity.y = 6.8;
      this.grounded = false;
      this.slideTimer = 0;
    }

    // Gravity
    this.velocity.y -= 20.0 * dt;
    this.position.addScaledVector(this.velocity, dt);

    if (this.position.y <= 0) {
      this.position.y = 0;
      this.velocity.y = 0;
      this.grounded = true;
    }

    // Arena bounds & barrier AABB pushout
    this.position.x = THREE.MathUtils.clamp(this.position.x, -28, 28);
    this.position.z = THREE.MathUtils.clamp(this.position.z, -44, 26);

    const playerRadius = 0.55;
    for (const box of this.colliders) {
      const cx = THREE.MathUtils.clamp(this.position.x, box.min.x, box.max.x);
      const cz = THREE.MathUtils.clamp(this.position.z, box.min.z, box.max.z);
      const dx = this.position.x - cx;
      const dz = this.position.z - cz;
      const distSq = dx * dx + dz * dz;
      if (distSq < playerRadius * playerRadius && this.position.y < box.max.y) {
        const dist = Math.sqrt(distSq) || 0.001;
        const overlap = playerRadius - dist;
        this.position.x += (dx / dist) * overlap;
        this.position.z += (dz / dist) * overlap;
      }
    }

    this.speed = Math.hypot(this.velocity.x, this.velocity.z);

    // Lean
    let targetLean = 0;
    if (this.keys['KeyQ']) targetLean -= 1;
    if (this.keys['KeyE']) targetLean += 1;
    this.leanAmount = THREE.MathUtils.lerp(this.leanAmount, targetLean, 1 - Math.exp(-12 * dt));

    // Head bob
    if (this.grounded && this.speed > 0.6 && this.slideTimer <= 0) {
      const freq = this.stance === 'SPRINT' ? 12.5 : 8.5;
      this.bobPhase += dt * freq;
      const targetAmp = (this.stance === 'SPRINT' ? 0.055 : 0.028) * (1 - adsFactor * 0.8);
      this.bobAmp = THREE.MathUtils.lerp(this.bobAmp, targetAmp, 1 - Math.exp(-10 * dt));
    } else {
      this.bobAmp = THREE.MathUtils.lerp(this.bobAmp, 0, 1 - Math.exp(-10 * dt));
    }

    // Recoil spring-damper
    const k = 140;
    const d = 18;
    const accP = -k * this.recoilPitch - d * this.recoilVelPitch;
    const accY = -k * this.recoilYaw - d * this.recoilVelYaw;
    this.recoilVelPitch += accP * dt;
    this.recoilVelYaw += accY * dt;
    this.recoilPitch += this.recoilVelPitch * dt;
    this.recoilYaw += this.recoilVelYaw * dt;

    // Apply camera transform
    const leanOffset = right.clone().multiplyScalar(this.leanAmount * 0.42);
    const bobY = Math.sin(this.bobPhase * 2) * this.bobAmp;
    this.camera.position.set(
      this.position.x + leanOffset.x,
      this.position.y + this.eyeHeight + bobY,
      this.position.z + leanOffset.z
    );

    const slideRoll = this.slideTimer > 0 ? 0.08 : 0;
    const roll = -this.leanAmount * 0.14 + slideRoll;
    const euler = new THREE.Euler(
      THREE.MathUtils.clamp(this.pitch + this.recoilPitch, -Math.PI * 0.48, Math.PI * 0.48),
      this.yaw + this.recoilYaw,
      roll,
      'YXZ'
    );
    this.camera.quaternion.setFromEuler(euler);

    // Dynamic FOV (sprint/slide boost + ADS zoom)
    const speedBoost = this.slideTimer > 0 ? 9 : (this.stance === 'SPRINT' ? 5 : 0);
    const desiredFov = targetFov + speedBoost * (1 - adsFactor);
    if (Math.abs(this.camera.fov - desiredFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, desiredFov, 1 - Math.exp(-14 * dt));
      this.camera.updateProjectionMatrix();
    }
  }
}
