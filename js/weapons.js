import { finishModel } from './surfaces.js';
import { ViewHands } from './hands.js';
import { configureArmory, buildBarrel } from './armory.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const ATTACHMENT_OPTIONS = {
  scar: {
    optic: [
      { id: 'eotech', label: 'EOTech EXPS3', adsFov: 56 },
      { id: 'acog', label: 'ACOG 4x32', adsFov: 34 },
      { id: 'reddot', label: 'Aimpoint T2', adsFov: 58 },
      { id: 'scope', label: 'LPVO 6x', adsFov: 26 },
      { id: 'clean', label: 'Clean Rail', adsFov: 62 }
    ],
    underbarrel: [
      { id: 'stubby', label: 'Stubby Grip', recoilMult: 0.78, adsSpeed: 1.0 },
      { id: 'angled', label: 'Angled Grip', recoilMult: 0.86, adsSpeed: 1.24 },
      { id: 'none', label: 'No Grip', recoilMult: 1.0, adsSpeed: 1.0 }
    ],
    rail: [
      { id: 'laser', label: 'PEQ-15 Laser', laser: true, flashlight: false, hipMult: 0.58 },
      { id: 'flashlight', label: 'Tac Flashlight', laser: false, flashlight: true, hipMult: 0.92 },
      { id: 'none', label: 'None', laser: false, flashlight: false, hipMult: 1.0 }
    ]
  },
  ak47: {
    optic: [
      { id: 'clean', label: 'AK Iron Sights', adsFov: 60 },
      { id: 'reddot', label: 'Aimpoint T2', adsFov: 56 },
      { id: 'eotech', label: 'EOTech EXPS3', adsFov: 54 },
      { id: 'acog', label: 'ACOG 4x32', adsFov: 34 }
    ],
    underbarrel: [
      { id: 'none', label: 'Bakelite Handguard', recoilMult: 1.0, adsSpeed: 1.0 },
      { id: 'vert', label: 'Vertical Grip', recoilMult: 0.76, adsSpeed: 1.08 },
      { id: 'angled', label: 'Angled Grip', recoilMult: 0.85, adsSpeed: 1.20 }
    ],
    rail: [
      { id: 'none', label: 'None', laser: false, flashlight: false, hipMult: 1.0 },
      { id: 'laser', label: 'PEQ-15 Laser', laser: true, flashlight: false, hipMult: 0.60 },
      { id: 'flashlight', label: 'Tac Flashlight', laser: false, flashlight: true, hipMult: 0.90 }
    ]
  },
  mp5sd: {
    optic: [
      { id: 'reddot', label: 'Aimpoint T2', adsFov: 58 },
      { id: 'eotech', label: 'EOTech EXPS3', adsFov: 56 },
      { id: 'acog', label: 'ACOG 4x32', adsFov: 38 },
      { id: 'clean', label: 'Clean Rail', adsFov: 64 }
    ],
    underbarrel: [
      { id: 'none', label: 'SD Shroud', recoilMult: 1.0, adsSpeed: 1.0 },
      { id: 'vert', label: 'Tactical Grip', recoilMult: 0.80, adsSpeed: 1.12 }
    ],
    rail: [
      { id: 'laser', label: 'PEQ-15 Laser', laser: true, flashlight: false, hipMult: 0.55 },
      { id: 'flashlight', label: 'Tac Flashlight', laser: false, flashlight: true, hipMult: 0.90 },
      { id: 'none', label: 'None', laser: false, flashlight: false, hipMult: 1.0 }
    ]
  },
  p90: {
    optic: [
      { id: 'reddot', label: 'Aimpoint T2', adsFov: 58 },
      { id: 'eotech', label: 'EOTech EXPS3', adsFov: 56 },
      { id: 'acog', label: 'ACOG 4x32', adsFov: 38 },
      { id: 'clean', label: 'Clean Rail', adsFov: 64 }
    ],
    underbarrel: [
      { id: 'none', label: 'Bullpup Frame', recoilMult: 1.0, adsSpeed: 1.0 }
    ],
    rail: [
      { id: 'laser', label: 'PEQ-15 Laser', laser: true, flashlight: false, hipMult: 0.52 },
      { id: 'flashlight', label: 'Tac Flashlight', laser: false, flashlight: true, hipMult: 0.90 },
      { id: 'none', label: 'None', laser: false, flashlight: false, hipMult: 1.0 }
    ]
  },
  m4: {
    optic: [
      { id: 'clean', label: 'Ghost-Ring', adsFov: 62 },
      { id: 'reddot', label: 'Aimpoint T2', adsFov: 56 },
      { id: 'eotech', label: 'EOTech EXPS3', adsFov: 54 }
    ],
    underbarrel: [
      { id: 'none', label: 'Ribbed Pump', recoilMult: 1.0, adsSpeed: 1.0 },
      { id: 'vert', label: 'Vertical Grip', recoilMult: 0.78, adsSpeed: 1.05 }
    ],
    rail: [
      { id: 'flashlight', label: 'Tac Flashlight', laser: false, flashlight: true, hipMult: 0.90 },
      { id: 'laser', label: 'PEQ-15 Laser', laser: true, flashlight: false, hipMult: 0.65 },
      { id: 'none', label: 'None', laser: false, flashlight: false, hipMult: 1.0 }
    ]
  },
  awp: {
    optic: [
      { id: '8x', label: '8x PM II Scope', adsFov: 20 },
      { id: '4x', label: '4x Mid-Range', adsFov: 34 }
    ],
    underbarrel: [
      { id: 'bipod', label: 'Bipod Deployed', recoilMult: 0.78, adsSpeed: 1.0 },
      { id: 'none', label: 'Bipod Removed', recoilMult: 1.0, adsSpeed: 1.18 }
    ],
    rail: [
      { id: 'none', label: 'None', laser: false, flashlight: false, hipMult: 1.0 },
      { id: 'laser', label: 'Rangefinder Laser', laser: true, flashlight: false, hipMult: 0.70 }
    ]
  },
  glock19: {
    optic: [
      { id: 'rmr', label: 'Trijicon RMR', adsFov: 64 },
      { id: 'clean', label: 'Iron Sights', adsFov: 66 }
    ],
    underbarrel: [
      { id: 'none', label: 'Polymer Frame', recoilMult: 1.0, adsSpeed: 1.0 }
    ],
    rail: [
      { id: 'laser', label: 'Underbarrel Laser', laser: true, flashlight: false, hipMult: 0.55 },
      { id: 'flashlight', label: 'Tac Light', laser: false, flashlight: true, hipMult: 0.90 },
      { id: 'none', label: 'None', laser: false, flashlight: false, hipMult: 1.0 }
    ]
  },
  usps: {
    optic: [
      { id: 'clean', label: 'Suppressor Irons', adsFov: 64 },
      { id: 'reddot', label: 'Micro Red-Dot', adsFov: 58 }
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
      { id: 'clean', label: 'Match Irons', adsFov: 64 },
      { id: 'eotech', label: 'EOTech Holo', adsFov: 56 },
      { id: 'acog', label: '2.5x Pistol Scope', adsFov: 40 }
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
    damage: 42,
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
  ak47: {
    id: 'ak47',
    slot: 'primary',
    name: 'AK-47M TACTICAL',
    caliber: '7.62×39mm Soviet',
    modelPath: 'assets/models/ak47.glb',
    automatic: true,
    rpm: 600,
    damage: 44,
    pellets: 1,
    pelletSpread: 0,
    magSize: 30,
    reloadTime: 1.75,
    boltCycleTime: 0,
    hipPos: new THREE.Vector3(0.24, -0.21, -0.44),
    adsPos: new THREE.Vector3(0.0, -0.068, -0.25),
    adsFov: 56,
    recoilPitch: 0.038,
    recoilYaw: 0.015,
    kickBack: 0.048,
    muzzleLocal: new THREE.Vector3(0, 0.018, -0.56),
    ejectLocal: new THREE.Vector3(0.020, 0.026, -0.14),
    holoPos: null,
    mounts: {
      optic: new THREE.Vector3(0, 0.0725, -0.115),
      grip: new THREE.Vector3(0, -0.005, -0.30),
      rail: new THREE.Vector3(0.024, 0.018, -0.32)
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
      grip: new THREE.Vector3(0, -0.018, -0.295),
      rail: new THREE.Vector3(0.024, 0.016, -0.295)
    },
    isScoped: false,
    suppressed: true
  },
  p90: {
    id: 'p90',
    slot: 'primary',
    name: 'FN P90 PDW',
    caliber: '5.7×28mm SS190',
    modelPath: 'assets/models/p90.glb',
    automatic: true,
    rpm: 900,
    damage: 25,
    pellets: 1,
    pelletSpread: 0,
    magSize: 50,
    reloadTime: 1.70,
    boltCycleTime: 0,
    hipPos: new THREE.Vector3(0.22, -0.21, -0.38),
    adsPos: new THREE.Vector3(0.0, -0.084, -0.22),
    adsFov: 58,
    recoilPitch: 0.015,
    recoilYaw: 0.007,
    kickBack: 0.022,
    muzzleLocal: new THREE.Vector3(0, 0.016, -0.26),
    ejectLocal: new THREE.Vector3(0, -0.06, -0.08),
    holoPos: null,
    mounts: {
      optic: new THREE.Vector3(0, 0.088, -0.145),
      grip: new THREE.Vector3(0, -0.04, -0.08),
      rail: new THREE.Vector3(0.024, 0.042, -0.16)
    },
    isScoped: false,
    suppressed: false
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
      optic: new THREE.Vector3(0, 0.067, -0.11),
      grip: new THREE.Vector3(0, -0.018, -0.295),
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
      grip: new THREE.Vector3(0, -0.03, -0.46),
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
      grip: new THREE.Vector3(0, -0.02, -0.02),
      rail: new THREE.Vector3(0, -0.002, -0.135)
    },
    isScoped: false,
    suppressed: false
  },
  usps: {
    id: 'usps',
    slot: 'secondary',
    name: 'HK USP-S',
    caliber: '.45 ACP Subsonic',
    modelPath: 'assets/models/usps.glb',
    automatic: false,
    rpm: 380,
    damage: 38,
    pellets: 1,
    pelletSpread: 0,
    magSize: 12,
    reloadTime: 1.25,
    boltCycleTime: 0,
    hipPos: new THREE.Vector3(0.20, -0.19, -0.38),
    adsPos: new THREE.Vector3(0.0, -0.041, -0.24),
    adsFov: 64,
    recoilPitch: 0.022,
    recoilYaw: 0.008,
    kickBack: 0.030,
    muzzleLocal: new THREE.Vector3(0, 0.024, -0.33),
    ejectLocal: new THREE.Vector3(0.016, 0.030, -0.095),
    holoPos: null,
    mounts: {
      optic: new THREE.Vector3(0, 0.064, -0.06),
      grip: new THREE.Vector3(0, -0.02, -0.02),
      rail: new THREE.Vector3(0, -0.002, -0.135)
    },
    isScoped: false,
    suppressed: true
  },
  deagle: {
    id: 'deagle',
    slot: 'secondary',
    name: 'DESERT EAGLE .50',
    caliber: '.50 Action Express',
    modelPath: 'assets/models/deagle.glb',
    automatic: false,
    rpm: 210,
    damage: 70,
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
      optic: new THREE.Vector3(0, 0.072, -0.115),
      grip: new THREE.Vector3(0, -0.02, -0.02),
      rail: new THREE.Vector3(0, -0.004, -0.155)
    },
    isScoped: false,
    suppressed: false
  }
};

configureArmory(WEAPON_CONFIGS, ATTACHMENT_OPTIONS);

export class WeaponManager {
  constructor(camera) {
    this.camera = camera;
    this.loader = new GLTFLoader();

    this.holder = new THREE.Group();
    this.camera.add(this.holder);
    this.hands=new ViewHands(this.holder);
    this.sightPoint=new THREE.Vector3();

    // Weapon-mounted tactical flashlight
    this.flashlight = new THREE.SpotLight(0xfff4e0, 0, 42, Math.PI / 5.5, 0.45, 1.4);
    this.flashlightTarget = new THREE.Object3D();
    this.flashlightTarget.position.set(0, 0, -10);
    this.camera.add(this.flashlight);
    this.camera.add(this.flashlightTarget);
    this.flashlight.target = this.flashlightTarget;

    this.weapons = {};
    this.opticTemplates = {};
    this.primaryId = 'wisp';
    this.secondaryId = 'glock19';
    this.activeId = 'wisp';
    this.adsFactor = 0;

    // Inspect / CS2 Gunsmith state
    this.inspectMode = false;
    this.inspectWepId = 'wisp';
    this.inspectYaw = -1.32;
    this.inspectPitch = 0.14;
    this.inspectZoom = 1.0;

    // Default attachments per weapon
    this.attachments = {};
    for (const [id, opts] of Object.entries(ATTACHMENT_OPTIONS)) {
      this.attachments[id] = {
        barrel: opts.barrel[0].id,
        optic: opts.optic[0].id,
        underbarrel: opts.underbarrel[0].id,
        rail: opts.rail[0].id
      };
    }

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

  _buildExtraModules(cfg) {
    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1b1e23, metalness: 0.85, roughness: 0.30 });
    const polymer = new THREE.MeshStandardMaterial({ color: 0x141619, roughness: 0.72 });
    const redMat = new THREE.MeshBasicMaterial({ color: 0xff3b30 });

    // Cloned Sculta optics with built-in glowing aiming reticles
    const eotech = this.opticTemplates.eotech.clone();
    const eoDot = new THREE.Mesh(new THREE.SphereGeometry(0.0010, 8, 8), redMat);
    eoDot.layers.set(1);
    eoDot.position.set(0, 0.002, 0);
    eotech.add(eoDot);
    eotech.position.copy(cfg.mounts.optic);
    eotech.visible = false;

    const acog = this.opticTemplates.acog.clone();
    const acDot = new THREE.Mesh(new THREE.SphereGeometry(0.0009, 8, 8), redMat);
    acDot.layers.set(1);
    acDot.position.set(0, 0, 0.06);
    acog.add(acDot);
    acog.position.copy(cfg.mounts.optic);
    acog.visible = false;

    const reddot = this.opticTemplates.reddot.clone();
    const rdDot = new THREE.Mesh(new THREE.SphereGeometry(0.0010, 8, 8), redMat);
    rdDot.layers.set(1);
    rdDot.position.set(0, 0.004, 0);
    reddot.add(rdDot);
    reddot.position.copy(cfg.mounts.optic);
    reddot.visible = false;

    const scope = this.opticTemplates.scope.clone();
    const scDot = new THREE.Mesh(new THREE.SphereGeometry(0.0009, 8, 8), redMat);
    scDot.layers.set(1);
    scDot.position.set(0, 0, 0.08);
    scope.add(scDot);
    scope.position.copy(cfg.mounts.optic);
    scope.visible = false;

    // Custom Grip
    const customGrip = new THREE.Group();
    const gShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.013, 0.085, 14), polymer);
    gShaft.position.y = -0.042;
    customGrip.add(gShaft);
    customGrip.position.copy(cfg.mounts.grip);
    customGrip.visible = false;

    // Laser Module
    const laserMod = new THREE.Group();
    const lBox = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.018, 0.055), darkMetal);
    const lEmit = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.01, 10), redMat);
    lEmit.rotation.x = Math.PI / 2;
    lEmit.position.z = -0.028;
    laserMod.add(lBox, lEmit);
    laserMod.position.copy(cfg.mounts.rail);
    laserMod.visible = false;

    // Tactical Flashlight Module
    const flashMod = new THREE.Group();
    const fBody = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.065, 14), darkMetal);
    fBody.rotation.x = Math.PI / 2;
    const fLens = new THREE.Mesh(new THREE.CircleGeometry(0.010, 12), new THREE.MeshBasicMaterial({ color: 0xfff5d6 }));
    fLens.position.z = -0.033;
    fLens.rotation.y = Math.PI;
    flashMod.add(fBody, fLens);
    flashMod.position.copy(cfg.mounts.rail);
    flashMod.visible = false;

    return { eotech, acog, reddot, scope, customGrip, laserMod, flashMod };
  }

  async loadAll() {
    const [eoG, acG, rdG, scG] = await Promise.all([
      this.loader.loadAsync('assets/models/optic_eotech.glb'),
      this.loader.loadAsync('assets/models/optic_acog.glb'),
      this.loader.loadAsync('assets/models/optic_reddot.glb'),
      this.loader.loadAsync('assets/models/optic_scope.glb'),
      this.hands.load(this.loader).catch(e=>console.warn('View hands unavailable',e))
    ]);
    this.opticTemplates.eotech = eoG.scene;
    this.opticTemplates.acog = acG.scene;
    this.opticTemplates.reddot = rdG.scene;
    this.opticTemplates.scope = scG.scene;

    const entries = Object.entries(WEAPON_CONFIGS);
    await Promise.all(entries.map(async ([id, cfg]) => {
      const gltf = await this.loader.loadAsync(cfg.modelPath);
      const root = gltf.scene;
      finishModel(root,true);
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
        rear_sight: root.getObjectByName('rear_sight'),
        front_sight: root.getObjectByName('front_sight'),
        sights: root.getObjectByName('sights'),
        foregrip: root.getObjectByName('foregrip'),
        bipod_legs: root.getObjectByName('bipod_legs'),
        bipod_springs: root.getObjectByName('bipod_springs')
      };

      const rest = {};
      for (const [k, obj] of Object.entries(parts)) {
        if (obj) rest[k] = { pos: obj.position.clone(), rot: obj.rotation.clone() };
      }

      let holoDot = null;
      if (cfg.holoPos) {
        holoDot = new THREE.Mesh(
          new THREE.SphereGeometry(0.0011, 8, 8),
          new THREE.MeshBasicMaterial({ color: 0xff3b30 })
        );
        holoDot.layers.set(1);
      holoDot.position.copy(cfg.holoPos);
        root.add(holoDot);
      }

      const modules = this._buildExtraModules(cfg);
      Object.values(modules).forEach((m) => root.add(m));

      root.visible = id === this.activeId;
      this.holder.add(root);

      const bounds = new THREE.Box3().setFromObject(root);
      const center = bounds.getCenter(new THREE.Vector3());
      const extent = bounds.getSize(new THREE.Vector3()).length();
      const barrels = {};
      for (const mod of ATTACHMENT_OPTIONS[id].barrel) {
        const model = buildBarrel(cfg,mod);
        root.add(model);
        barrels[mod.id] = model;
      }
      this.weapons[id] = { cfg, root, center, extent, barrels, parts, rest, holoDot, modules, ammo: cfg.magSize };
      this.applyAttachments(id);
    }));
  }

  setInspectMode(enabled, wepId = null) {
    if (enabled) {
      this.hands.group.visible=false;
      this.holder.traverse(obj => obj.layers.enable(1));
    } else if (this.inspectMode) {
      this.holder.rotation.set(0,0,0);
      this.drawAnim = 1;
    }
    this.inspectMode = enabled;
    if (wepId) this.inspectWepId = wepId;
    for (const [id, w] of Object.entries(this.weapons)) {
      w.root.visible = enabled ? (id === this.inspectWepId) : (id === this.activeId);
    }
  }

  getInspectMountScreenPos(slotName, camera) {
    const w = this.weapons[this.inspectWepId];
    if (!w) return null;
    const localPos = slotName === 'barrel' ? w.cfg.muzzleLocal.clone() : w.cfg.mounts[slotName];
    if (slotName === 'barrel') localPos.z -= this.getStatsFor(w.cfg.id).barrel.length*0.6;
    if (!localPos) return null;
    this.holder.updateMatrixWorld(true);
    const worldPos = localPos.clone().applyMatrix4(w.root.matrixWorld);
    const ndc = worldPos.project(camera);
    return {
      x: (ndc.x * 0.5 + 0.5) * window.innerWidth,
      y: (-ndc.y * 0.5 + 0.5) * window.innerHeight
    };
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
    for (const [key,model] of Object.entries(w.barrels)) model.visible = sel.barrel === key;
    const p = w.parts;
    const m = w.modules;

    m.eotech.visible = false;
    m.acog.visible = false;
    m.reddot.visible = false;
    m.scope.visible = false;
    m.customGrip.visible = false;
    m.laserMod.visible = false;
    m.flashMod.visible = false;

    // Optic visibility
    if (wepId === 'scar' || wepId === 'mp5sd') {
      const builtIn = (wepId === 'scar' && sel.optic === 'eotech') || (wepId === 'mp5sd' && sel.optic === 'reddot');
      if (p.optic_hood) p.optic_hood.visible = builtIn;
      if (p.optic_glass) p.optic_glass.visible = builtIn;
      if (p.optic_mount) p.optic_mount.visible = builtIn;
      if (w.holoDot) w.holoDot.visible = builtIn;
      if (!builtIn) {
        if (sel.optic === 'eotech') m.eotech.visible = true;
        if (sel.optic === 'acog') m.acog.visible = true;
        if (sel.optic === 'reddot') m.reddot.visible = true;
        if (sel.optic === 'scope') m.scope.visible = true;
      }
    } else if (wepId === 'glock19') {
      const showRmr = sel.optic === 'rmr';
      if (p.rmr_hood) p.rmr_hood.visible = showRmr;
      if (p.rmr_glass) p.rmr_glass.visible = showRmr;
      if (w.holoDot) w.holoDot.visible = showRmr;
    } else if (wepId !== 'awp') {
      if (p.rear_sight) p.rear_sight.visible = sel.optic === 'clean';
      if (p.front_sight && wepId === 'm4') p.front_sight.visible = sel.optic === 'clean';
      if (p.sights) p.sights.visible = sel.optic === 'clean';
      if (sel.optic === 'eotech') m.eotech.visible = true;
      if (sel.optic === 'acog') m.acog.visible = true;
      if (sel.optic === 'reddot') m.reddot.visible = true;
      if (sel.optic === 'scope') m.scope.visible = true;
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
      m.customGrip.rotation.x = sel.underbarrel === 'angled' ? 0.45 : 0;
    }

    // Rail visibility
    m.laserMod.visible = sel.rail === 'laser';
    m.flashMod.visible = sel.rail === 'flashlight';
  }

  getActiveAdsPos() {
    const w = this.active;
    if (!w) return new THREE.Vector3(0, -0.06, -0.25);
    const id = w.cfg.id;
    const selOptic = this.attachments[id]?.optic;

    // Iron sights / Clean rail heights
    if (selOptic === 'clean') {
      const ironY = {
        scar: -0.058,
        ak47: -0.052,
        mp5sd: -0.050,
        p90: -0.066,
        m4: -0.055,
        glock19: -0.040,
        usps: -0.042,
        deagle: -0.049
      }[id] ?? w.cfg.adsPos.y;
      return new THREE.Vector3(0, ironY, w.cfg.adsPos.z);
    }

    // Built-in optics
    if ((id === 'scar' && selOptic === 'eotech') ||
        (id === 'mp5sd' && selOptic === 'reddot') ||
        (id === 'glock19' && selOptic === 'rmr') ||
        id === 'awp') {
      return w.cfg.adsPos.clone();
    }

    // Standalone Sculta optics mounted at cfg.mounts.optic
    const opticOffset = selOptic === 'reddot' ? 0.004 : selOptic === 'eotech' ? 0.002 : 0.0;
    const targetY = -(w.cfg.mounts.optic.y + opticOffset);
    return new THREE.Vector3(0, targetY, w.cfg.adsPos.z);
  }

  alignSight() {
    if (this.adsFactor<.3 || this.isReloading || this.inspectMode) return;
    const cfg=this.active.cfg;
    const axis=this.sightPoint.copy(cfg.mounts.optic);
    axis.y=-this.getActiveAdsPos().y;
    // Cancel the displacement of the local optical center after all animation,
    // including roll about the bore and the camera-relative walking offset.
    axis.applyQuaternion(this.holder.quaternion).add(this.holder.position);
    const lock=THREE.MathUtils.smoothstep(this.adsFactor,.30,.72);
    this.holder.position.x-=axis.x*lock;
    this.holder.position.y-=axis.y*lock;
  }

  getStatsFor(wepId) {
    const w = this.weapons[wepId];
    if (!w) return { damage: 40, rpm: 600, control: 70, mobility: 75, adsFov: 60, recoilMult: 1, adsSpeed: 1, hipMult: 1, laser: false, flashlight: false };
    const opts = ATTACHMENT_OPTIONS[wepId];
    const sel = this.attachments[wepId];
    const optic = opts.optic.find((o) => o.id === sel.optic) || opts.optic[0];
    const under = opts.underbarrel.find((o) => o.id === sel.underbarrel) || opts.underbarrel[0];
    const rail = opts.rail.find((o) => o.id === sel.rail) || opts.rail[0];

    const barrel = opts.barrel.find(o=>o.id===sel.barrel) || opts.barrel[0];
    const recoilMult = (under.recoilMult ?? 1.0)*(barrel.kick ?? 1);
    const adsSpeed = (under.adsSpeed ?? 1.0)*(barrel.ads ?? 1);
    const hipMult = (rail.hipMult ?? 1.0)*(barrel.spread ?? 1);
    const rawDmg = w.cfg.damage * (w.cfg.pellets || 1);

    return {
      damage: Math.min(100, Math.round((rawDmg / 140) * 100)),
      fireRate: Math.min(100, Math.round((w.cfg.rpm / 900) * 100)),
      control: Math.min(100, Math.round((1 - (w.cfg.recoilPitch * recoilMult) / 0.16) * 100)),
      mobility: Math.min(100, Math.round((w.cfg.slot === 'secondary' ? 88 : 66) * adsSpeed)),
      accuracy: Math.min(100, Math.round((1 - (w.cfg.pelletSpread + 0.01) * hipMult / 0.08) * 100)),
      adsFov: optic.adsFov ?? w.cfg.adsFov,
      recoilMult,
      adsSpeed,
      hipMult,
      barrel,
      laser: !!rail.laser,
      flashlight: !!rail.flashlight
    };
  }

  getActiveStats() {
    return this.getStatsFor(this.activeId);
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
    if (this.weapons[this.activeId] && !this.inspectMode) {
      this.weapons[this.activeId].root.visible = false;
    }
    this.isReloading = false;
    this.reloadTimer = 0;
    this.boltCycling = 0;
    this.drawAnim = 1.0;
    this.activeId = id;
    if (!this.inspectMode) {
      this.weapons[id].root.visible = true;
    }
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
    const point = w.cfg.muzzleLocal.clone();
    point.z -= this.getActiveStats().barrel.length;
    return point.applyMatrix4(w.root.matrixWorld);
  }

  getWorldEjectPosition() {
    const w = this.active;
    return w.cfg.ejectLocal.clone().applyMatrix4(w.root.matrixWorld);
  }

  update(dt, aiming, playerSpeed, stance, leanAmount = 0, wallTuck = 0, fold = 0) {
    if (this.inspectMode) {
      const iw = this.weapons[this.inspectWepId];
      if (!iw) return;
      this.flashlight.intensity = 0;
      const usable = Math.max(0.44, 1 - 550/window.innerWidth);
      const length = this.getStatsFor(this.inspectWepId).barrel.length;
      const dist = (iw.extent+length) / Math.min(1.08, usable*this.camera.aspect*0.94);
      this.holder.rotation.set(this.inspectPitch, this.inspectYaw, 0, 'YXZ');
      this.holder.position.copy(iw.center);
      this.holder.position.z -= length/2;
      this.holder.position.applyQuaternion(this.holder.quaternion).negate();
      this.holder.position.z -= dist*this.inspectZoom;
      this.holder.position.y -= dist*0.035;
      return;
    }

    const w = this.active;
    if (!w) return;

    const stats = this.getActiveStats();
    this.flashlight.intensity = stats.flashlight ? 24 : 0;

    this.swayTime += dt;
    if (this.fireTimer > 0) this.fireTimer -= dt;

    const targetAds = (aiming && !this.isReloading && stance !== 'SPRINT' && stance !== 'VAULT') ? 1 : 0;
    this.adsFactor = THREE.MathUtils.lerp(this.adsFactor, targetAds, 1 - Math.exp(-18 * stats.adsSpeed * dt));

    const selOptic = this.attachments[w.cfg.id]?.optic;
    const isMagnified = w.cfg.isScoped || selOptic === 'acog' || selOptic === 'scope';
    w.root.visible = isMagnified ? this.adsFactor < 0.72 : true;

    let magDrop=0;
    if (this.isReloading) {
      this.reloadTimer -= dt;
      const p = 1 - Math.max(0, this.reloadTimer) / w.cfg.reloadTime;


      if (p < 0.35) magDrop = THREE.MathUtils.smoothstep(p,.18,.35);
      else if (p < 0.55) magDrop = 1.0;
      else if (p < 0.75) magDrop = 1.0 - THREE.MathUtils.smoothstep(p,.55,.72);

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

    const basePos = new THREE.Vector3().lerpVectors(w.cfg.hipPos, this.getActiveAdsPos(), this.adsFactor);
    const lock=THREE.MathUtils.smoothstep(this.adsFactor,.30,.72);
    const bobScale = Math.min(1, playerSpeed / 7) * (1-lock);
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
    const progress = this.isReloading ? 1-this.reloadTimer/w.cfg.reloadTime : 0;
    const reloadRotZ = Math.sin(progress*Math.PI)*0.54;
    this.holder.position.x -= reloadRotZ*0.085;
    this.holder.position.z += reloadRotZ*0.09;
    const leanCantZ = -leanAmount * 0.14;

    this.holder.rotation.set(
      (this.recoilRotX + sprintRotX + wallTuck * 0.38 - drawDrop * 1.2)*(1-lock) + reloadRotZ*.35,
      THREE.MathUtils.lerp(this.holder.rotation.y, sprintRotY, 1 - Math.exp(-12 * dt))*(1-lock),
      THREE.MathUtils.lerp(this.holder.rotation.z, reloadRotZ + leanCantZ + fold*.83, 1 - Math.exp(-14 * dt))
    );
    this.hands.pose(w,progress,magDrop,this.adsFactor);
  }
}
