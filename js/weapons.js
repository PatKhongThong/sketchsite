import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const ATTACHMENT_OPTIONS = {
  scar: {
    optic: [
      { id: 'holo', label: 'EOTech Holo', adsFov: 56 },
      { id: 'acog', label: '2.5x ACOG', adsFov: 36 },
      { id: 'clean', label: 'Clean Rail', adsFov: 62 }
    ],
    underbarrel: [
      { id: 'stubby', label: 'Stubby Grip', recoilMult: 0.80, adsSpeed: 1.0 },
      { id: 'angled', label: 'Angled Grip', recoilMult: 0.88, adsSpeed: 1.22 },
      { id: 'none', label: 'No Grip', recoilMult: 1.0, adsSpeed: 1.0 }
    ],
    rail: [
      { id: 'laser', label: 'Laser Sight', laser: true, flashlight: false, hipMult: 0.60 },
      { id: 'flashlight', label: 'Flashlight', laser: false, flashlight: true, hipMult: 0.92 },
      { id: 'none', label: 'None', laser: false, flashlight: false, hipMult: 1.0 }
    ]
  },
  mp5sd: {
    optic: [
      { id: 'micro', label: 'Micro Red-Dot', adsFov: 60 },
      { id: 'acog', label: '2x Tactical', adsFov: 42 },
      { id: 'clean', label: 'Clean Rail', adsFov: 64 }
    ],
    underbarrel: [
      { id: 'none', label: 'No Grip', recoilMult: 1.0, adsSpeed: 1.0 },
      { id: 'handstop', label: 'Tactical Grip', recoilMult: 0.82, adsSpeed: 1.10 }
    ],
    rail: [
      { id: 'laser', label: 'Laser Sight', laser: true, flashlight: false, hipMult: 0.55 },
      { id: 'flashlight', label: 'Flashlight', laser: false, flashlight: true, hipMult: 0.90 },
      { id: 'none', label: 'None', laser: false, flashlight: false, hipMult: 1.0 }
    ]
  },
  m4: {
    optic: [
      { id: 'irons', label: 'Ghost-Ring', adsFov: 62 },
      { id: 'rmr', label: 'RMR Reflex', adsFov: 56 }
    ],
    underbarrel: [
      { id: 'none', label: 'No Grip', recoilMult: 1.0, adsSpeed: 1.0 },
      { id: 'vert', label: 'Vertical Grip', recoilMult: 0.78, adsSpeed: 1.05 }
    ],
    rail: [
      { id: 'flashlight', label: 'Flashlight', laser: false, flashlight: true, hipMult: 0.90 },
      { id: 'laser', label: 'Laser Sight', laser: true, flashlight: false, hipMult: 0.65 },
      { id: 'none', label: 'None', laser: false, flashlight: false, hipMult: 1.0 }
    ]
  },
  awp: {
    optic: [
      { id: '8x', label: '8x PM II Scope', adsFov: 20 },
      { id: '4x', label: '4x Mid-Range', adsFov: 34 }
    ],
    underbarrel: [
      { id: 'bipod', label: 'Bipod Deployed', recoilMult: 0.80, adsSpeed: 1.0 },
      { id: 'none', label: 'Bipod Removed', recoilMult: 1.0, adsSpeed: 1.15 }
    ],
    rail: [
      { id: 'none', label: 'None', laser: false, flashlight: false, hipMult: 1.0 },
      { id: 'laser', label: 'Rangefinder Laser', laser: true, flashlight: false, hipMult: 0.70 }
    ]
  },
  glock19: {
    optic: [
      { id: 'rmr', label: 'Trijicon RMR', adsFov: 64 },
      { id: 'irons', label: 'Iron Sights', adsFov: 66 }
    ],
    underbarrel: [
      { id: 'none', label: 'Standard Frame', recoilMult: 1.0, adsSpeed: 1.0 }
    ],
    rail: [
      { id: 'laser', label: 'Underbarrel Laser', laser: true, flashlight: false, hipMult: 0.55 },
      { id: 'flashlight', label: 'Tac Light', laser: false, flashlight: true, hipMult: 0.90 },
      { id: 'none', label: 'None', laser: false, flashlight: false, hipMult: 1.0 }
    ]
  },
  deagle: {
    optic: [
      { id: 'irons', label: 'Match Irons', adsFov: 64 },
      { id: 'rmr', label: 'RMR Reflex', adsFov: 58 }
    ],
    underbarrel: [
      { id: 'none', label: 'Heavy Frame', recoilMult: 1.0, adsSpeed: 1.0 }
    ],
    rail: [
      { id: 'none', label: 'None', laser: false, flashlight: false, hipMult: 1.0 },
      { id: 'laser', label: 'Underbarrel Laser', laser: true, flashlight: false, hipMult: 0.60 }
    ]
  }
};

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
    mounts: {
      optic: new THREE.Vector3(0, 0.079, -0.145),
      grip: new THREE.Vector3(0, -0.025, -0.242),
      rail: new THREE.Vector3(0.026, 0.022, -0.245)
    },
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
    mounts: {
      optic: new THREE.Vector3(0, 0.066, -0.115),
      grip: new THREE.Vector3(0, -0.024, -0.295),
      rail: new THREE.Vector3(0.024, 0.016, -0.295)
    },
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
    mounts: {
      optic: new THREE.Vector3(0, 0.052, -0.11),
      grip: new THREE.Vector3(0, -0.025, -0.295),
      rail: new THREE.Vector3(0.022, 0.012, -0.34)
    },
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
    mounts: {
      optic: new THREE.Vector3(0, 0.082, -0.10),
      grip: new THREE.Vector3(0, -0.03, -0.35),
      rail: new THREE.Vector3(0.024, 0.005, -0.45)
    },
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
    mounts: {
      optic: new THREE.Vector3(0, 0.047, -0.036),
      grip: new THREE.Vector3(0, -0.01, -0.12),
      rail: new THREE.Vector3(0, -0.002, -0.135)
    },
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
    mounts: {
      optic: new THREE.Vector3(0, 0.054, -0.11),
      grip: new THREE.Vector3(0, -0.01, -0.14),
      rail: new THREE.Vector3(0, -0.004, -0.155)
    },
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

    // Weapon-mounted tactical flashlight
    this.flashlight = new THREE.SpotLight(0xfff4e0, 0, 42, Math.PI / 5.5, 0.45, 1.4);
    this.flashlight.position.set(0, 0, 0);
    this.flashlightTarget = new THREE.Object3D();
    this.flashlightTarget.position.set(0, 0, -10);
    this.camera.add(this.flashlight);
    this.camera.add(this.flashlightTarget);
    this.flashlight.target = this.flashlightTarget;

    this.weapons = {};
    this.primaryId = 'scar';
    this.secondaryId = 'glock19';
    this.activeId = 'scar';
    this.adsFactor = 0;

    // Default attachments per weapon
    this.attachments = {};
    for (const [id, opts] of Object.entries(ATTACHMENT_OPTIONS)) {
      this.attachments[id] = {
        optic: opts.optic[0].id,
        underbarrel: opts.underbarrel[0].id,
        rail: opts.rail[0].id
      };
    }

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

  _buildAttachmentModules(cfg) {
    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1b1e23, metalness: 0.85, roughness: 0.30 });
    const polymer = new THREE.MeshStandardMaterial({ color: 0x141619, roughness: 0.72 });
    const lensMat = new THREE.MeshBasicMaterial({ color: 0x2a9d8f, transparent: true, opacity: 0.35 });
    const redMat = new THREE.MeshBasicMaterial({ color: 0xff3b30 });

    // 1. Custom 2.5x ACOG / Tactical Scope
    const acog = new THREE.Group();
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.019, 0.11, 16), darkMetal);
    tube.rotation.x = Math.PI / 2;
    const mount = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.022, 0.06), darkMetal);
    mount.position.y = -0.018;
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.014, 16), lensMat);
    lens.position.z = 0.056;
    acog.add(tube, mount, lens);
    acog.position.copy(cfg.mounts.optic);
    acog.visible = false;

    // 2. Custom RMR Reflex Sight (for M4 / Deagle)
    const rmr = new THREE.Group();
    const rHood = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.018, 0.032), darkMetal);
    const rDot = new THREE.Mesh(new THREE.SphereGeometry(0.0012, 8, 8), redMat);
    rmr.add(rHood, rDot);
    rmr.position.copy(cfg.mounts.optic);
    rmr.visible = false;

    // 3. Custom Vertical / Angled Grip
    const customGrip = new THREE.Group();
    const gShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.013, 0.085, 14), polymer);
    gShaft.position.y = -0.042;
    customGrip.add(gShaft);
    customGrip.position.copy(cfg.mounts.grip);
    customGrip.visible = false;

    // 4. Side/Underbarrel Laser Module
    const laserMod = new THREE.Group();
    const lBox = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.018, 0.055), darkMetal);
    const lEmit = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.01, 10), redMat);
    lEmit.rotation.x = Math.PI / 2;
    lEmit.position.z = -0.028;
    laserMod.add(lBox, lEmit);
    laserMod.position.copy(cfg.mounts.rail);
    laserMod.visible = false;

    // 5. Tactical Flashlight Module
    const flashMod = new THREE.Group();
    const fBody = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.065, 14), darkMetal);
    fBody.rotation.x = Math.PI / 2;
    const fLens = new THREE.Mesh(new THREE.CircleGeometry(0.010, 12), new THREE.MeshBasicMaterial({ color: 0xfff5d6 }));
    fLens.position.z = -0.033;
    fLens.rotation.y = Math.PI;
    flashMod.add(fBody, fLens);
    flashMod.position.copy(cfg.mounts.rail);
    flashMod.visible = false;

    return { acog, rmr, customGrip, laserMod, flashMod };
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
        bolt_body: root.getObjectByName('bolt_body'),
        optic_hood: root.getObjectByName('optic_hood'),
        optic_glass: root.getObjectByName('optic_glass'),
        optic_mount: root.getObjectByName('optic_mount'),
        rmr_hood: root.getObjectByName('rmr_hood'),
        rmr_glass: root.getObjectByName('rmr_glass'),
        foregrip: root.getObjectByName('foregrip'),
        bipod_legs: root.getObjectByName('bipod_legs'),
        bipod_springs: root.getObjectByName('bipod_springs')
      };

      const rest = {};
      for (const [k, obj] of Object.entries(parts)) {
        if (obj) {
          rest[k] = { pos: obj.position.clone(), rot: obj.rotation.clone() };
        }
      }

      let holoDot = null;
      if (cfg.holoPos) {
        holoDot = new THREE.Mesh(
          new THREE.SphereGeometry(0.0011, 8, 8),
          new THREE.MeshBasicMaterial({ color: 0xff3b30 })
        );
        holoDot.position.copy(cfg.holoPos);
        root.add(holoDot);
      }

      const modules = this._buildAttachmentModules(cfg);
      Object.values(modules).forEach((m) => root.add(m));

      root.visible = id === this.activeId;
      this.holder.add(root);

      this.weapons[id] = { cfg, root, parts, rest, holoDot, modules, ammo: cfg.magSize };
      this.applyAttachments(id);
    }));
  }

  setAttachment(wepId, slot, optId) {
    if (!this.attachments[wepId]) return;
    this.attachments[wepId][slot] = optId;
    this.applyAttachments(wepId);
  }

  applyAttachments(wepId) {
    const w = this.weapons[wepId];
    if (!w) return;
    const sel = this.attachments[wepId];
    const p = w.parts;
    const m = w.modules;

    // Reset custom modules
    m.acog.visible = false;
    m.rmr.visible = false;
    m.customGrip.visible = false;
    m.laserMod.visible = false;
    m.flashMod.visible = false;

    // Optic visibility
    if (wepId === 'scar' || wepId === 'mp5sd') {
      const showBuiltIn = sel.optic === 'holo' || sel.optic === 'micro';
      if (p.optic_hood) p.optic_hood.visible = showBuiltIn;
      if (p.optic_glass) p.optic_glass.visible = showBuiltIn;
      if (p.optic_mount) p.optic_mount.visible = showBuiltIn;
      if (w.holoDot) w.holoDot.visible = showBuiltIn;
      m.acog.visible = sel.optic === 'acog';
    } else if (wepId === 'glock19') {
      const showRmr = sel.optic === 'rmr';
      if (p.rmr_hood) p.rmr_hood.visible = showRmr;
      if (p.rmr_glass) p.rmr_glass.visible = showRmr;
      if (w.holoDot) w.holoDot.visible = showRmr;
    } else if (wepId === 'm4' || wepId === 'deagle') {
      m.rmr.visible = sel.optic === 'rmr';
    }

    // Underbarrel visibility
    if (wepId === 'scar') {
      if (p.foregrip) p.foregrip.visible = sel.underbarrel === 'stubby';
      m.customGrip.visible = sel.underbarrel === 'angled';
      m.customGrip.rotation.x = sel.underbarrel === 'angled' ? 0.45 : 0;
    } else if (wepId === 'awp') {
      const showBipod = sel.underbarrel === 'bipod';
      if (p.bipod_legs) p.bipod_legs.visible = showBipod;
      if (p.bipod_springs) p.bipod_springs.visible = showBipod;
    } else {
      m.customGrip.visible = sel.underbarrel !== 'none';
    }

    // Rail visibility
    m.laserMod.visible = sel.rail === 'laser';
    m.flashMod.visible = sel.rail === 'flashlight';
  }

  getActiveStats() {
    const w = this.active;
    if (!w) return { adsFov: 60, recoilMult: 1, adsSpeed: 1, hipMult: 1, laser: false, flashlight: false };
    const opts = ATTACHMENT_OPTIONS[w.cfg.id];
    const sel = this.attachments[w.cfg.id];
    const optic = opts.optic.find((o) => o.id === sel.optic) || opts.optic[0];
    const under = opts.underbarrel.find((o) => o.id === sel.underbarrel) || opts.underbarrel[0];
    const rail = opts.rail.find((o) => o.id === sel.rail) || opts.rail[0];
    return {
      adsFov: optic.adsFov ?? w.cfg.adsFov,
      recoilMult: under.recoilMult ?? 1.0,
      adsSpeed: under.adsSpeed ?? 1.0,
      hipMult: rail.hipMult ?? 1.0,
      laser: !!rail.laser,
      flashlight: !!rail.flashlight
    };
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
    const stats = this.getActiveStats();
    w.ammo -= 1;
    this.fireTimer = 60 / w.cfg.rpm;
    this.boltAnim = 1.0;
    this.recoilOffsetZ += w.cfg.kickBack * stats.recoilMult;
    this.recoilRotX += w.cfg.kickBack * 1.45 * stats.recoilMult;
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

    const stats = this.getActiveStats();
    this.flashlight.intensity = stats.flashlight ? 24 : 0;

    this.swayTime += dt;
    if (this.fireTimer > 0) this.fireTimer -= dt;

    const targetAds = (aiming && !this.isReloading && stance !== 'SPRINT') ? 1 : 0;
    this.adsFactor = THREE.MathUtils.lerp(this.adsFactor, targetAds, 1 - Math.exp(-18 * stats.adsSpeed * dt));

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
