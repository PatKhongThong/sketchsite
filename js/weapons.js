import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const WEAPON_CONFIGS = {
  scar: {
    id: 'scar',
    name: 'FN SCAR-H',
    caliber: '7.62×51mm NATO',
    modelPath: 'assets/models/scar_h.glb',
    automatic: true,
    rpm: 625,
    damage: 38,
    magSize: 20,
    reloadTime: 1.65,
    boltCycleTime: 0,
    hipPos: new THREE.Vector3(0.24, -0.21, -0.44),
    adsPos: new THREE.Vector3(0.0, -0.079, -0.26),
    adsFov: 58,
    recoilPitch: 0.032,
    recoilYaw: 0.012,
    kickBack: 0.042,
    muzzleLocal: new THREE.Vector3(0, 0.022, -0.60),
    ejectLocal: new THREE.Vector3(0.022, 0.024, -0.14),
    isScoped: false
  },
  awp: {
    id: 'awp',
    name: 'AI AWP',
    caliber: '.338 Lapua Magnum',
    modelPath: 'assets/models/awp_sniper.glb',
    automatic: false,
    rpm: 48,
    damage: 120,
    magSize: 5,
    reloadTime: 2.1,
    boltCycleTime: 0.85,
    hipPos: new THREE.Vector3(0.25, -0.22, -0.46),
    adsPos: new THREE.Vector3(0.0, -0.082, -0.20),
    adsFov: 20,
    recoilPitch: 0.14,
    recoilYaw: 0.03,
    kickBack: 0.085,
    muzzleLocal: new THREE.Vector3(0, 0.022, -0.87),
    ejectLocal: new THREE.Vector3(0.024, 0.024, -0.10),
    isScoped: true
  }
};

export class WeaponManager {
  constructor(camera) {
    this.camera = camera;
    this.loader = new GLTFLoader();

    this.holder = new THREE.Group();
    this.camera.add(this.holder);

    this.weapons = {};
    this.activeId = 'scar';
    this.adsFactor = 0;

    // Animation state
    this.fireTimer = 0;
    this.boltAnim = 0;
    this.boltCycling = 0;
    this.reloadTimer = 0;
    this.isReloading = false;
    this.recoilOffsetZ = 0;
    this.recoilRotX = 0;
    this.swayTime = 0;
  }

  async loadAll() {
    for (const [id, cfg] of Object.entries(WEAPON_CONFIGS)) {
      const gltf = await this.loader.loadAsync(cfg.modelPath);
      const root = gltf.scene;
      root.traverse((obj) => {
        if (obj.isMesh) {
          obj.castShadow = false;
          obj.receiveShadow = true;
        }
      });

      // Cache articulated parts for mechanical animations
      const parts = {
        bolt_carrier: root.getObjectByName('bolt_carrier'),
        charging_handle: root.getObjectByName('charging_handle'),
        trigger: root.getObjectByName('trigger'),
        magazine: root.getObjectByName('magazine'),
        mag_base: root.getObjectByName('mag_base'),
        bolt_handle: root.getObjectByName('bolt_handle'),
        bolt_body: root.getObjectByName('bolt_body')
      };

      // Save original rest transforms
      const rest = {};
      for (const [k, obj] of Object.entries(parts)) {
        if (obj) {
          rest[k] = {
            pos: obj.position.clone(),
            rot: obj.rotation.clone()
          };
        }
      }

      root.visible = id === this.activeId;
      this.holder.add(root);

      // Add glowing holographic reticle dot inside SCAR-H EOTech optic
      if (id === 'scar') {
        const holoDot = new THREE.Mesh(
          new THREE.SphereGeometry(0.0012, 8, 8),
          new THREE.MeshBasicMaterial({ color: 0xff3b30 })
        );
        holoDot.position.set(0, 0.079, -0.145);
        root.add(holoDot);
      }

      this.weapons[id] = {
        cfg,
        root,
        parts,
        rest,
        ammo: cfg.magSize
      };
    }
  }

  get active() {
    return this.weapons[this.activeId];
  }

  switchTo(id) {
    if (!this.weapons[id] || id === this.activeId) return;
    this.isReloading = false;
    this.reloadTimer = 0;
    this.boltCycling = 0;
    this.weapons[this.activeId].root.visible = false;
    this.activeId = id;
    this.weapons[id].root.visible = true;
    this._resetParts(this.weapons[id]);
  }

  _resetParts(w) {
    for (const [k, obj] of Object.entries(w.parts)) {
      if (obj && w.rest[k]) {
        obj.position.copy(w.rest[k].pos);
        obj.rotation.copy(w.rest[k].rot);
      }
    }
  }

  canFire() {
    const w = this.active;
    if (!w || this.isReloading || this.fireTimer > 0 || this.boltCycling > 0) return false;
    return w.ammo > 0;
  }

  triggerFire() {
    const w = this.active;
    w.ammo -= 1;
    this.fireTimer = 60 / w.cfg.rpm;
    this.boltAnim = 1.0;
    this.recoilOffsetZ += w.cfg.kickBack;
    this.recoilRotX += w.cfg.kickBack * 1.4;
    if (w.cfg.boltCycleTime > 0) {
      this.boltCycling = w.cfg.boltCycleTime;
    }
  }

  startReload() {
    const w = this.active;
    if (!w || this.isReloading || w.ammo >= w.cfg.magSize) return false;
    this.isReloading = true;
    this.reloadTimer = w.cfg.reloadTime;
    this.boltCycling = 0;
    return true;
  }

  getWorldMuzzlePosition() {
    const w = this.active;
    return w.cfg.muzzleLocal.clone().applyMatrix4(w.root.matrixWorld);
  }

  getWorldEjectPosition() {
    const w = this.active;
    return w.cfg.ejectLocal.clone().applyMatrix4(w.root.matrixWorld);
  }

  update(dt, aiming, playerSpeed, stance) {
    const w = this.active;
    if (!w) return;

    this.swayTime += dt;
    if (this.fireTimer > 0) this.fireTimer -= dt;

    // ADS interpolation (cancelled while reloading or sprinting)
    const targetAds = (aiming && !this.isReloading && stance !== 'SPRINT') ? 1 : 0;
    this.adsFactor = THREE.MathUtils.lerp(this.adsFactor, targetAds, 1 - Math.exp(-14 * dt));

    // Hide AWP 3D mesh when fully scoped so scope overlay is crisp
    if (w.cfg.isScoped) {
      w.root.visible = this.adsFactor < 0.72;
    } else {
      w.root.visible = true;
    }

    // Reload animation
    if (this.isReloading) {
      this.reloadTimer -= dt;
      const p = 1 - Math.max(0, this.reloadTimer) / w.cfg.reloadTime;

      // Drop mag out (0..0.45), insert fresh mag (0.45..0.75), rack charging handle (0.75..1.0)
      let magDrop = 0;
      if (p < 0.35) magDrop = (p / 0.35);
      else if (p < 0.55) magDrop = 1.0;
      else if (p < 0.75) magDrop = 1.0 - (p - 0.55) / 0.20;

      if (w.parts.magazine) {
        w.parts.magazine.position.y = w.rest.magazine.pos.y - magDrop * 0.24;
      }
      if (w.parts.mag_base) {
        w.parts.mag_base.position.y = w.rest.mag_base.pos.y - magDrop * 0.24;
      }

      if (p > 0.75) {
        const rack = Math.sin(((p - 0.75) / 0.25) * Math.PI);
        if (w.parts.charging_handle) {
          w.parts.charging_handle.position.z = w.rest.charging_handle.pos.z + rack * 0.075;
        }
        if (w.parts.bolt_carrier) {
          w.parts.bolt_carrier.position.z = w.rest.bolt_carrier.pos.z + rack * 0.075;
        }
        if (w.parts.bolt_handle) {
          w.parts.bolt_handle.position.z = w.rest.bolt_handle.pos.z + rack * 0.08;
        }
      }

      if (this.reloadTimer <= 0) {
        this.isReloading = false;
        w.ammo = w.cfg.magSize;
        this._resetParts(w);
      }
    } else {
      // Reciprocating bolt blowback (SCAR-H)
      if (this.boltAnim > 0) {
        this.boltAnim = Math.max(0, this.boltAnim - dt * 14);
        const slide = Math.sin(this.boltAnim * Math.PI) * 0.072;
        if (w.parts.bolt_carrier) {
          w.parts.bolt_carrier.position.z = w.rest.bolt_carrier.pos.z + slide;
        }
        if (w.parts.charging_handle) {
          w.parts.charging_handle.position.z = w.rest.charging_handle.pos.z + slide;
        }
        if (w.parts.trigger) {
          w.parts.trigger.rotation.x = w.rest.trigger.rot.x - Math.sin(this.boltAnim * Math.PI) * 0.28;
        }
      }

      // Bolt-action cycling (AWP)
      if (this.boltCycling > 0) {
        this.boltCycling = Math.max(0, this.boltCycling - dt);
        const p = 1 - this.boltCycling / w.cfg.boltCycleTime;
        let lift = 0;
        let pull = 0;
        if (p < 0.2) {
          lift = p / 0.2;
        } else if (p < 0.5) {
          lift = 1;
          pull = (p - 0.2) / 0.3;
        } else if (p < 0.8) {
          lift = 1;
          pull = 1 - (p - 0.5) / 0.3;
        } else {
          lift = 1 - (p - 0.8) / 0.2;
        }
        if (w.parts.bolt_handle) {
          w.parts.bolt_handle.rotation.z = w.rest.bolt_handle.rot.z + lift * 0.65;
          w.parts.bolt_handle.position.z = w.rest.bolt_handle.pos.z + pull * 0.095;
        }
        if (w.parts.bolt_body) {
          w.parts.bolt_body.position.z = w.rest.bolt_body.pos.z + pull * 0.095;
        }
      }
    }

    // Recoil kickback recovery
    this.recoilOffsetZ = THREE.MathUtils.lerp(this.recoilOffsetZ, 0, 1 - Math.exp(-16 * dt));
    this.recoilRotX = THREE.MathUtils.lerp(this.recoilRotX, 0, 1 - Math.exp(-16 * dt));

    // Viewmodel position (Hip <-> ADS + bob + sprint tilt + reload tilt)
    const basePos = new THREE.Vector3().lerpVectors(w.cfg.hipPos, w.cfg.adsPos, this.adsFactor);
    const bobScale = Math.min(1, playerSpeed / 7) * (1 - this.adsFactor * 0.85);
    const bobX = Math.cos(this.swayTime * 8) * 0.008 * bobScale;
    const bobY = Math.abs(Math.sin(this.swayTime * 8)) * 0.010 * bobScale;

    this.holder.position.set(
      basePos.x + bobX,
      basePos.y - bobY - (this.isReloading ? 0.05 : 0),
      basePos.z + this.recoilOffsetZ
    );

    const sprintRotY = stance === 'SPRINT' ? 0.42 : 0;
    const sprintRotX = stance === 'SPRINT' ? -0.18 : 0;
    const reloadRotZ = this.isReloading ? 0.32 : 0;

    this.holder.rotation.set(
      this.recoilRotX + sprintRotX,
      THREE.MathUtils.lerp(this.holder.rotation.y, sprintRotY, 1 - Math.exp(-12 * dt)),
      THREE.MathUtils.lerp(this.holder.rotation.z, reloadRotZ, 1 - Math.exp(-12 * dt))
    );
  }
}
