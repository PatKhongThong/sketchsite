import * as THREE from 'three';

export class PlayerController {
  constructor(camera, colliders = []) {
    this.camera = camera;
    this.colliders = colliders;

    this.position = new THREE.Vector3(0, 0, 14);
    this.velocity = new THREE.Vector3();

    this.yaw = 0;
    this.pitch = 0;

    // Settings
    this.sensitivity = 1.0;
    this.adsSensitivity = 0.55;
    this.toggleLean = true;
    this.baseFov = 80;

    // Crisp Siege-style recoil + transient camera punch
    this.punchPitch = 0;
    this.punchRoll = 0;
    this.recoilRecoveryPitch = 0;

    // Stance & movement
    this.eyeHeight = 1.68;
    this.targetEyeHeight = 1.68;
    this.leanDir = 0; // -1 left, 0 center, +1 right
    this.leanAmount = 0;
    this.slideTimer = 0;
    this.grounded = true;
    this.landing = 0;
    this.bobPhase = 0;
    this.bobAmp = 0;

    this.stance = 'STANDING';
    this.speed = 0;

    this.keys = {};
    this.adsFactor = 0;

    this._bindEvents();
  }

  _bindEvents() {
    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      if (!e.repeat && this.toggleLean && document.pointerLockElement !== null) {
        if (e.code === 'KeyQ') {
          this.leanDir = this.leanDir === -1 ? 0 : -1;
        } else if (e.code === 'KeyE') {
          this.leanDir = this.leanDir === 1 ? 0 : 1;
        }
      }
      if ((e.code === 'KeyC' || e.code === 'ControlLeft') && this.keys['ShiftLeft'] && this.grounded && this.slideTimer <= 0 && this.speed > 5.0) {
        this._startSlide();
      }
    });
    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });
    document.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement === null) return;
      const baseSens = 0.0020 * this.sensitivity;
      const sens = THREE.MathUtils.lerp(baseSens, baseSens * this.adsSensitivity, this.adsFactor);
      this.yaw -= e.movementX * sens;
      this.pitch -= e.movementY * sens;
      this.pitch = THREE.MathUtils.clamp(this.pitch, -Math.PI * 0.47, Math.PI * 0.47);
    });
  }

  resetInputs() {
    this.keys = {};
  }

  _startSlide() {
    this.slideTimer = 0.52;
    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const dir = new THREE.Vector3();
    if (this.keys['KeyW']) dir.add(forward);
    if (this.keys['KeyS']) dir.sub(forward);
    if (this.keys['KeyD']) dir.add(right);
    if (this.keys['KeyA']) dir.sub(right);
    if (dir.lengthSq() < 0.01) dir.copy(forward);
    dir.normalize();
    this.velocity.x = dir.x * 13.5;
    this.velocity.z = dir.z * 13.5;
  }

  addRecoil(pitchKick, yawKick) {
    // Real vertical/horizontal climb + fast transient punch
    this.pitch = THREE.MathUtils.clamp(this.pitch + pitchKick * 0.65, -Math.PI * 0.47, Math.PI * 0.47);
    this.yaw += yawKick;
    this.recoilRecoveryPitch += pitchKick * 0.35;
    this.punchPitch += pitchKick * 0.45;
    this.punchRoll += (Math.random() - 0.5) * pitchKick * 0.9;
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

    this.eyeHeight = THREE.MathUtils.lerp(this.eyeHeight, this.targetEyeHeight, 1 - Math.exp(-15 * dt));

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
      const drag = Math.exp(-2.8 * dt);
      this.velocity.x *= drag;
      this.velocity.z *= drag;
    } else {
      const accel = this.grounded ? 14.0 : 4.5;
      this.velocity.x = THREE.MathUtils.lerp(this.velocity.x, wish.x * maxSpeed, 1 - Math.exp(-accel * dt));
      this.velocity.z = THREE.MathUtils.lerp(this.velocity.z, wish.z * maxSpeed, 1 - Math.exp(-accel * dt));
    }

    if (this.keys['Space'] && this.grounded) {
      this.velocity.y = 6.8;
      this.grounded = false;
      this.slideTimer = 0;
    }

    this.landing *= Math.exp(-11 * dt);
    this.velocity.y -= 20.0 * dt;
    this.position.addScaledVector(this.velocity, dt);

    if (this.position.y <= 0) {
      if (!this.grounded) this.landing = Math.min(0.145,-this.velocity.y*0.016);
      this.position.y = 0;
      this.velocity.y = 0;
      this.grounded = true;
    }

    this.position.x = THREE.MathUtils.clamp(this.position.x, -21, 21);
    this.position.z = THREE.MathUtils.clamp(this.position.z, -41, 23);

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
        const inward = Math.min(0,(this.velocity.x*dx + this.velocity.z*dz)/dist);
        this.velocity.x -= inward*dx/dist;
        this.velocity.z -= inward*dz/dist;
      }
    }

    this.speed = Math.hypot(this.velocity.x, this.velocity.z);

    // Lean (Toggle or Hold)
    let targetLean = this.leanDir;
    if (!this.toggleLean) {
      targetLean = 0;
      if (this.keys['KeyQ']) targetLean -= 1;
      if (this.keys['KeyE']) targetLean += 1;
    }
    this.leanAmount = THREE.MathUtils.lerp(this.leanAmount, targetLean, 1 - Math.exp(-15 * dt));

    // Head bob
    if (this.grounded && this.speed > 0.6 && this.slideTimer <= 0) {
      const freq = this.stance === 'SPRINT' ? 12.5 : 8.5;
      this.bobPhase += dt * freq;
      const targetAmp = (this.stance === 'SPRINT' ? 0.05 : 0.024) * (1 - adsFactor * 0.85);
      this.bobAmp = THREE.MathUtils.lerp(this.bobAmp, targetAmp, 1 - Math.exp(-10 * dt));
    } else {
      this.bobAmp = THREE.MathUtils.lerp(this.bobAmp, 0, 1 - Math.exp(-10 * dt));
    }

    // Fast, crisp recoil punch decay (no rubbery bounce)
    const decay = Math.exp(-22 * dt);
    this.punchPitch *= decay;
    this.punchRoll *= decay;
    if (this.recoilRecoveryPitch > 0) {
      const rec = Math.min(this.recoilRecoveryPitch, dt * 0.14);
      this.recoilRecoveryPitch -= rec;
      this.pitch = THREE.MathUtils.clamp(this.pitch - rec, -Math.PI * 0.47, Math.PI * 0.47);
    }

    const leanOffset = right.clone().multiplyScalar(this.leanAmount * 0.44);
    const bobY = Math.sin(this.bobPhase * 2) * this.bobAmp;
    this.camera.position.set(
      this.position.x + leanOffset.x,
      this.position.y + this.eyeHeight + bobY - this.landing,
      this.position.z + leanOffset.z
    );

    const slideRoll = this.slideTimer > 0 ? 0.08 : 0;
    const roll = -this.leanAmount * 0.16 + slideRoll + this.punchRoll;
    const euler = new THREE.Euler(
      THREE.MathUtils.clamp(this.pitch + this.punchPitch, -Math.PI * 0.48, Math.PI * 0.48),
      this.yaw,
      roll,
      'YXZ'
    );
    this.camera.quaternion.setFromEuler(euler);

    const speedBoost = this.slideTimer > 0 ? 8 : (this.stance === 'SPRINT' ? 4 : 0);
    const desiredFov = targetFov + speedBoost * (1 - adsFactor);
    if (Math.abs(this.camera.fov - desiredFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, desiredFov, 1 - Math.exp(-14 * dt));
      this.camera.updateProjectionMatrix();
    }
  }
}
