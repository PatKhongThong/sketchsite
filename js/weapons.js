import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const WEAPON_CONFIGS = {
  scar: {
    id: 'scar',
    slot: 'primary',
    name: 'FN SCAR-H',
    caliber: '7.62×51mm NATO',
    modelPath: 'assets/models/scar_h.glb',
    automatic: true,
    rpm: 625,
    damage: 40,
    pellets: 1,
    pelletSpread: 0,
    magSize: 20,
    reloadTime: 1.65,
    boltCycleTime: 0,
    hipPos: new THREE.Vector3(0.24, -0.21, -0.44),
    adsPos: new THREE.Vector3(0.0, -0.079, -0.26),
    adsFov: 56,
    recoilPitch: 0.032,
    recoilYaw: 0.012,
    kickBack: 0.042,
    muzzleLocal: new THREE.Vector3(0, 0.022, -0.60),
    ejectLocal: new THREE.Vector3(0.022, 0.024, -0.14),
    holoPos: new THREE.Vector3(0, 0.079, -0.145),
    isScoped: false,
    suppressed: false
  },
  mp5sd: {
    id: 'mp5sd',
    slot: 'primary',
    name: 'HK MP5SD',
    caliber: '9×19mm Subsonic',
    modelPath: 'assets/models/mp5sd.glb',
    automatic: true,
    rpm: 800,
    damage: 27,
    pellets: 1,
    pelletSpread: 0,
    magSize: 30,
    reloadTime: 1.45,
    boltCycleTime: 0,
    hipPos: new THREE.Vector3(0.23, -0.20, -0.42),
    adsPos: new THREE.Vector3(0.0, -0.066, -0.24),
    adsFov: 60,
    recoilPitch: 0.018,
    recoilYaw: 0.008,
    kickBack: 0.026,
    muzzleLocal: new THREE.Vector3(0, 0.016, -0.52),
    ejectLocal: new THREE.Vector3(0.018, 0.022, -0.13),
    holoPos: new THREE.Vector3(0, 0.066, -0.115),
    isScoped: false,
    suppressed: true
  },
  m4: {
    id: 'm4',
    slot: 'primary',
    name: 'BENELLI M4',
    caliber: '12-Gauge 00 Buck',
    modelPath: 'assets/models/m4_shotgun.glb',
    automatic: false,
    rpm: 190,
    damage: 22,
    pellets: 8,
    pelletSpread: 0.048,
    magSize: 7,
    reloadTime: 1.85,
    boltCycleTime: 0,
    hipPos: new THREE.Vector3(0.24, -0.21, -0.42),
    adsPos: new THREE.Vector3(0.0, -0.056, -0.22),
    adsFov: 62,
    recoilPitch: 0.095,
    recoilYaw: 0.024,
    kickBack: 0.075,
    muzzleLocal: new THREE.Vector3(0, 0.026, -0.68),
    ejectLocal: new THREE.Vector3(0.022, 0.022, -0.12),
    holoPos: null,
    isScoped: false,
    suppressed: false
  },
  awp: {
    id: 'awp',
    slot: 'primary',
    name: 'AI AWP',
    caliber: '.338 Lapua Magnum',
    modelPath: 'assets/models/awp_sniper.glb',
    automatic: false,
    rpm: 48,
    damage: 135,
    pellets: 1,
    pelletSpread: 0,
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
    holoPos: null,
    isScoped: true,
    suppressed: false
  },
  glock19: {
    id: 'glock19',
    slot: 'secondary',
    name: 'GLOCK 19 TAC',
    caliber: '9×19mm +P',
    modelPath: 'assets/models/glock19.glb',
    automatic: false,
    rpm: 420,
    damage: 32,
    pellets: 1,
    pelletSpread: 0,
    magSize: 15,
    reloadTime: 1.15,
    boltCycleTime: 0,
    hipPos: new THREE.Vector3(0.20, -0.19, -0.38),
    adsPos: new THREE.Vector3(0.0, -0.047, -0.24),
    adsFov: 64,
    recoilPitch: 0.024,
    recoilYaw: 0.009,
    kickBack: 0.032,
    muzzleLocal: new THREE.Vector3(0, 0.024, -0.19),
    ejectLocal: new THREE.Vector3(0.016, 0.030, -0.095),
    holoPos: new THREE.Vector3(0, 0.047, -0.036),
    isScoped: false,
    suppressed: false
  },
  deagle: {
    id: 'deagle',
    slot: 'secondary',
    name: 'DESERT EAGLE .50',
    caliber: '.50 Action Express',
    modelPath: 'assets/models/deagle.glb',
    automatic: false,
    rpm: 210,
    damage: 68,
    pellets: 1,
    pelletSpread: 0,
    magSize: 7,
    reloadTime: 1.35,
    boltCycleTime: 0,
    hipPos: new THREE.Vector3(0.21, -0.20, -0.40),
    adsPos: new THREE.Vector3(0.0, -0.050, -0.25),
    adsFov: 64,
    recoilPitch: 0.085,
    recoilYaw: 0.022,
    kickBack: 0.068,
    muzzleLocal: new THREE.Vector3(0, 0.030, -0.23),
    ejectLocal: new THREE.Vector3(0.018, 0.032, -0.075),
    holoPos: null,
    isScoped: false,
    suppressed: false
  }
};

export class WeaponManager {
  constructor(camera) {
    this.camera = camera;
    this.loader = new GLTFLoader();

    this.holder = new THREE.Group();
    this.camera.add(this.holder);

    this.weapons = {};
    this.primaryId = 'scar';
    this.secondaryId = 'glock19';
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
    this.drawAnim = 1.0;
    this.swayTime = 0;
  }

  async loadAll() {
    const entries = Object.entries(WEAPON_CONFIGS);
    await Promise.all(entries.map(async ([id, cfg]) => {
      const gltf = await this.loader.loadAsync(cfg.modelPath);
      const root = gltf.scene;
      root.traverse((obj) => {
        if (obj.isMesh) {
          obj.castShadow = false;
          obj.receiveShadow = true;
        }
      });

      const parts = {
        bolt_carrier: root.getObjectByName('bolt_carrier'),
        charging_handle: root.getObjectByName('charging_handle'),
        slide: root.getObjectByName('slide'),
        trigger: root.getObjectByName('trigger'),
        magazine: root.getObjectByName('magazine'),
        mag_base: root.getObjectByName('mag_base'),
        bolt_handle: root.getObjectByName('bolt_handle'),
        bolt_body: root.getObjectByName('bolt_body')
      };

      const rest = {};
      for (const [k, obj] of Object.entries(parts)) {
        if (obj) {
          rest[k] = { pos: obj.position.clone(), rot: obj.rotation.clone() };
        }
      }

      if (cfg.holoPos) {
        const holoDot = new THREE.Mesh(
          new THREE.SphereGeometry(0.0011, 8, 8),
          new THREE.MeshBasicMaterial({ color: 0xff3b30 })
        );
        holoDot.position.copy(cfg.holoPos);
        root.add(holoDot);
      }

      root.visible = id === this.activeId;
      this.holder.add(root);

      this.weapons[id] = { cfg, root, parts, rest, ammo: cfg.magSize };
    }));
  }

  get active() {
    return this.weapons[this.activeId];
  }

  setLoadout(primaryId, secondaryId) {
    const wasPrimary = this.activeId === this.primaryId;
    this.primaryId = primaryId;
    this.secondaryId = secondaryId;
    this.switchTo(wasPrimary ? primaryId : secondaryId);
  }

  switchTo(id) {
    if (!this.weapons[id]) return;
    if (this.weapons[this.activeId]) {
      this.weapons[this.activeId].root.visible = false;
    }
    this.isReloading = false;
    this.reloadTimer = 0;
    this.boltCycling = 0;
    this.drawAnim = 1.0;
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
    this.recoilRotX += w.cfg.kickBack * 1.45;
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

  update(dt, aiming, playerSpeed, stance, leanAmount = 0, wallTuck = 0) {
    const w = this.active;
    if (!w) return;

    this.swayTime += dt;
    if (this.fireTimer > 0) this.fireTimer -= dt;

    const targetAds = (aiming && !this.isReloading && stance !== 'SPRINT') ? 1 : 0;
    this.adsFactor = THREE.MathUtils.lerp(this.adsFactor, targetAds, 1 - Math.exp(-18 * dt));

    w.root.visible = w.cfg.isScoped ? this.adsFactor < 0.72 : true;

    if (this.isReloading) {
      this.reloadTimer -= dt;
      const p = 1 - Math.max(0, this.reloadTimer) / w.cfg.reloadTime;

      let magDrop = 0;
      if (p < 0.35) magDrop = p / 0.35;
      else if (p < 0.55) magDrop = 1.0;
      else if (p < 0.75) magDrop = 1.0 - (p - 0.55) / 0.20;

      if (w.parts.magazine) w.parts.magazine.position.y = w.rest.magazine.pos.y - magDrop * 0.24;
      if (w.parts.mag_base) w.parts.mag_base.position.y = w.rest.mag_base.pos.y - magDrop * 0.24;

      if (p > 0.75) {
        const rack = Math.sin(((p - 0.75) / 0.25) * Math.PI);
        if (w.parts.charging_handle) w.parts.charging_handle.position.z = w.rest.charging_handle.pos.z + rack * 0.075;
        if (w.parts.bolt_carrier) w.parts.bolt_carrier.position.z = w.rest.bolt_carrier.pos.z + rack * 0.075;
        if (w.parts.slide) w.parts.slide.position.z = w.rest.slide.pos.z + rack * 0.045;
        if (w.parts.bolt_handle) w.parts.bolt_handle.position.z = w.rest.bolt_handle.pos.z + rack * 0.08;
      }

      if (this.reloadTimer <= 0) {
        this.isReloading = false;
        w.ammo = w.cfg.magSize;
        this._resetParts(w);
      }
    } else {
      if (this.boltAnim > 0) {
        this.boltAnim = Math.max(0, this.boltAnim - dt * 15);
        const slideAmt = Math.sin(this.boltAnim * Math.PI);
        if (w.parts.bolt_carrier) w.parts.bolt_carrier.position.z = w.rest.bolt_carrier.pos.z + slideAmt * 0.072;
        if (w.parts.charging_handle && w.cfg.id === 'scar') {
          w.parts.charging_handle.position.z = w.rest.charging_handle.pos.z + slideAmt * 0.072;
        }
        if (w.parts.slide) w.parts.slide.position.z = w.rest.slide.pos.z + slideAmt * 0.042;
        if (w.parts.trigger) w.parts.trigger.rotation.x = w.rest.trigger.rot.x - slideAmt * 0.28;
      }

      if (this.boltCycling > 0) {
        this.boltCycling = Math.max(0, this.boltCycling - dt);
        const p = 1 - this.boltCycling / w.cfg.boltCycleTime;
        let lift = 0, pull = 0;
        if (p < 0.2) lift = p / 0.2;
        else if (p < 0.5) { lift = 1; pull = (p - 0.2) / 0.3; }
        else if (p < 0.8) { lift = 1; pull = 1 - (p - 0.5) / 0.3; }
        else lift = 1 - (p - 0.8) / 0.2;

        if (w.parts.bolt_handle) {
          w.parts.bolt_handle.rotation.z = w.rest.bolt_handle.rot.z + lift * 0.65;
          w.parts.bolt_handle.position.z = w.rest.bolt_handle.pos.z + pull * 0.095;
        }
        if (w.parts.bolt_body) {
          w.parts.bolt_body.position.z = w.rest.bolt_body.pos.z + pull * 0.095;
        }
      }
    }

    if (this.drawAnim > 0) {
      this.drawAnim = Math.max(0, this.drawAnim - dt * 4.5);
    }

    this.recoilOffsetZ = THREE.MathUtils.lerp(this.recoilOffsetZ, 0, 1 - Math.exp(-16 * dt));
    this.recoilRotX = THREE.MathUtils.lerp(this.recoilRotX, 0, 1 - Math.exp(-16 * dt));

    const basePos = new THREE.Vector3().lerpVectors(w.cfg.hipPos, w.cfg.adsPos, this.adsFactor);
    const bobScale = Math.min(1, playerSpeed / 7) * (1 - this.adsFactor * 0.88);
    const bobX = Math.cos(this.swayTime * 8) * 0.008 * bobScale;
    const bobY = Math.abs(Math.sin(this.swayTime * 8)) * 0.010 * bobScale;
    const breathY = Math.sin(this.swayTime * 1.8) * 0.0018 * (1 - this.adsFactor * 0.4);
    const drawDrop = this.drawAnim * this.drawAnim * 0.22;

    this.holder.position.set(
      basePos.x + bobX,
      basePos.y - bobY + breathY - drawDrop - (this.isReloading ? 0.05 : 0) + wallTuck * 0.04,
      basePos.z + this.recoilOffsetZ + wallTuck * 0.16
    );

    const sprintRotY = stance === 'SPRINT' ? 0.42 : 0;
    const sprintRotX = stance === 'SPRINT' ? -0.18 : 0;
    const reloadRotZ = this.isReloading ? 0.32 : 0;
    const leanCantZ = -leanAmount * 0.14;

    this.holder.rotation.set(
      this.recoilRotX + sprintRotX + wallTuck * 0.38 - drawDrop * 1.2,
      THREE.MathUtils.lerp(this.holder.rotation.y, sprintRotY, 1 - Math.exp(-12 * dt)),
      THREE.MathUtils.lerp(this.holder.rotation.z, reloadRotZ + leanCantZ, 1 - Math.exp(-14 * dt))
    );
  }
}
