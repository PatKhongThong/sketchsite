import { buildYard, createStudio } from './yard.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { PlayerController } from './player.js';
import { WeaponManager, ATTACHMENT_OPTIONS, WEAPON_CONFIGS } from './weapons.js';
import { VFXManager } from './vfx.js';
import { EnemyManager } from './targets.js';
import { SoundEngine } from './audio.js';
import { JoltPhysicsWorld } from './physics.js';

const container = document.getElementById('game-container');
const menuOverlay = document.getElementById('menu-overlay');
const calloutSvg = document.getElementById('callout-svg');
const btnPlay = document.getElementById('btn-play');
const btnSettings = document.getElementById('btn-settings');
const btnCloseSettings = document.getElementById('btn-close-settings');
const settingsDrawer = document.getElementById('settings-drawer');
const loadStatus = document.getElementById('load-status');
const scopeOverlay = document.getElementById('scope-overlay');
const damageVignette = document.getElementById('damage-vignette');
const crosshair = document.getElementById('crosshair');
const hitmarker = document.getElementById('hitmarker');

const primaryBtns = document.querySelectorAll('#primary-btns .loadout-btn');
const secondaryBtns = document.querySelectorAll('#secondary-btns .loadout-btn');
const gunsmithWepName = document.getElementById('gunsmith-wep-name');
const gunsmithWepCal = document.getElementById('gunsmith-wep-cal');
const attOpticBtns = document.getElementById('att-optic-btns');
const attUnderBtns = document.getElementById('att-under-btns');
const attRailBtns = document.getElementById('att-rail-btns');

const cardOptic = document.getElementById('card-optic');
const cardUnder = document.getElementById('card-under');
const cardRail = document.getElementById('card-rail');

const statDamage = document.getElementById('stat-damage');
const statFireRate = document.getElementById('stat-firerate');
const statControl = document.getElementById('stat-control');
const statMobility = document.getElementById('stat-mobility');
const statAccuracy = document.getElementById('stat-accuracy');
const valStatDamage = document.getElementById('val-stat-damage');
const valStatFireRate = document.getElementById('val-stat-firerate');
const valStatControl = document.getElementById('val-stat-control');
const valStatMobility = document.getElementById('val-stat-mobility');
const valStatAccuracy = document.getElementById('val-stat-accuracy');

const setSens = document.getElementById('set-sens');
const numSens = document.getElementById('num-sens');
const setAdsSens = document.getElementById('set-ads-sens');
const setFov = document.getElementById('set-fov');
const setVol = document.getElementById('set-vol');
const setToggleLean = document.getElementById('set-toggle-lean');
const valAdsSens = document.getElementById('val-ads-sens');
const valFov = document.getElementById('val-fov');
const valVol = document.getElementById('val-vol');

// Renderer + ACESFilmic Tone Mapping + Soft Shadows
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x69818e);
scene.fog = new THREE.FogExp2(0x69818e, 0.019);

const camera = new THREE.PerspectiveCamera(80, window.innerWidth / window.innerHeight, 0.04, 200);
scene.add(camera);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.34,
  0.42,
  0.88
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// Clean Tactical Killhouse Lighting
scene.add(new THREE.HemisphereLight(0xb8cde8, 0x222730, 0.78));

const sunLight = new THREE.DirectionalLight(0xffe2bb, 3.1);
sunLight.position.set(26, 19, 12);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 2;
sunLight.shadow.camera.far = 100;
sunLight.shadow.camera.left = -36;
sunLight.shadow.camera.right = 36;
sunLight.shadow.camera.top = 46;
sunLight.shadow.camera.bottom = -46;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

for (const lz of [8, -6, -20, -34]) {
  const pl = new THREE.PointLight(0xdcebff, 14, 26, 1.7);
  pl.position.set(0, 5.2, lz);
  scene.add(pl);
}

function createFloorTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#242b35';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 4000; i++) {
    const v = 32 + Math.floor(Math.random() * 18);
    ctx.fillStyle = `rgb(${v},${v + 4},${v + 10})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
  }

  ctx.strokeStyle = '#171c24';
  ctx.lineWidth = 4;
  ctx.strokeRect(0, 0, 512, 512);
  ctx.beginPath();
  ctx.moveTo(256, 0); ctx.lineTo(256, 512);
  ctx.moveTo(0, 256); ctx.lineTo(512, 256);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 180, 45, 0.22)';
  ctx.fillRect(0, 0, 512, 10);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 16);
  tex.anisotropy = 8;
  return tex;
}

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(90, 100),
  new THREE.MeshStandardMaterial({
    map: createFloorTexture(),
    roughness: 0.78,
    metalness: 0.12
  })
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

const laserGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
const laserLine = new THREE.Line(
  laserGeo,
  new THREE.LineBasicMaterial({ color: 0xff2a3c, transparent: true, opacity: 0.55 })
);
laserLine.frustumCulled = false;
scene.add(laserLine);

const colliders = [];
const envHitMeshes = [floor];

const physics = new JoltPhysicsWorld();
const player = new PlayerController(camera, colliders);
const weapons = new WeaponManager(camera);
const studio = createStudio(camera);
const vfx = new VFXManager(scene, physics);
const enemies = new EnemyManager(scene, physics);
const sound = new SoundEngine();

function applySettings(fromNum = false) {
  const rawS = parseFloat(fromNum ? numSens.value : setSens.value);
  const s = THREE.MathUtils.clamp(isNaN(rawS) ? 1.0 : rawS, 0.05, 5.0);
  setSens.value = s;
  numSens.value = s.toFixed(2);

  const ads = parseFloat(setAdsSens.value);
  const fov = parseInt(setFov.value, 10);
  const vol = parseFloat(setVol.value);
  const tLean = setToggleLean.checked;

  player.sensitivity = s;
  player.adsSensitivity = ads;
  player.baseFov = fov;
  player.toggleLean = tLean;
  sound.setVolume(vol);

  valAdsSens.textContent = `${ads.toFixed(2)}x`;
  valFov.textContent = `${fov}°`;
  valVol.textContent = `${Math.round(vol * 100)}%`;

  localStorage.setItem('bp_settings', JSON.stringify({ s, ads, fov, vol, tLean }));
}

try {
  const saved = JSON.parse(localStorage.getItem('bp_settings') || 'null');
  if (saved) {
    if (saved.s !== undefined) { setSens.value = saved.s; numSens.value = Number(saved.s).toFixed(2); }
    if (saved.ads !== undefined) setAdsSens.value = saved.ads;
    if (saved.fov !== undefined) setFov.value = saved.fov;
    if (saved.vol !== undefined) setVol.value = saved.vol;
    if (saved.tLean !== undefined) setToggleLean.checked = saved.tLean;
  }
} catch (_) {}
applySettings();

[setSens, setAdsSens, setFov, setVol, setToggleLean].forEach((el) => {
  el.addEventListener('input', () => applySettings(false));
  el.addEventListener('change', () => applySettings(false));
});
numSens.addEventListener('input', () => applySettings(true));
numSens.addEventListener('change', () => applySettings(true));

btnSettings.addEventListener('click', () => settingsDrawer.classList.toggle('hidden'));
btnCloseSettings.addEventListener('click', () => settingsDrawer.classList.add('hidden'));

let mouseDown = false;
let rightMouseDown = false;
let playerHp = 100;
let playerArmor = 50;
let flashbangs = 2;
let flashTemplate = null;
let fieldKit;
let waveDelay = 0;
let frags = 0;
let deaths = 0;
let footfall = 0;
const record = document.getElementById('run-record');
const report = document.getElementById('report');
let reportTime = 0;
function announce(text, duration = 1.6) {
  report.textContent = text;
  reportTime = duration;
  report.classList.remove('hidden');
}
const activeFlashbangs = [];
const barrels = [];
const woodBarricades = [];
const pickups = [];
let killStreak = 0;
let streakTimer = 0;
let slowMoTimer = 0;
let damageFlash = 0;
let hitmarkerTimer = 0;
let wallTuckSmooth = 0;
let ready = false;
let selectedPrimary = 'scar';
let selectedSecondary = 'glock19';
let editingWep = 'scar';

// 3D Inspect Orbit Controls
let draggingInspect = false;
let lastPointerX = 0;
let lastPointerY = 0;

menuOverlay.addEventListener('mousedown', (e) => {
  if (e.target !== menuOverlay || e.button !== 0) return;
  draggingInspect = true;
  lastPointerX = e.clientX;
  lastPointerY = e.clientY;
});

window.addEventListener('mousemove', (e) => {
  if (!draggingInspect || !weapons.inspectMode) return;
  const dx = e.clientX - lastPointerX;
  const dy = e.clientY - lastPointerY;
  lastPointerX = e.clientX;
  lastPointerY = e.clientY;
  weapons.inspectYaw += dx * 0.008;
  weapons.inspectPitch = THREE.MathUtils.clamp(weapons.inspectPitch + dy * 0.006, -0.8, 0.8);
});

window.addEventListener('mouseup', () => {
  draggingInspect = false;
});

menuOverlay.addEventListener('wheel', (e) => {
  if (!weapons.inspectMode || e.target !== menuOverlay) return;
  weapons.inspectZoom = THREE.MathUtils.clamp(weapons.inspectZoom + e.deltaY * 0.0008, 0.55, 1.65);
}, { passive: true });

function resetView() {
  weapons.inspectYaw = -1.32;
  weapons.inspectPitch = 0.12;
  weapons.inspectZoom = 1;
}
document.getElementById('reset-view').addEventListener('click',resetView);
menuOverlay.addEventListener('dblclick',e => { if (e.target === menuOverlay) resetView(); });
window.addEventListener('keydown',e => {
  if (!weapons.inspectMode || !settingsDrawer.classList.contains('hidden')) return;
  if (e.code === 'ArrowLeft') weapons.inspectYaw -= 0.12;
  if (e.code === 'ArrowRight') weapons.inspectYaw += 0.12;
  if (e.code === 'ArrowUp') weapons.inspectPitch = Math.max(-0.8,weapons.inspectPitch-0.08);
  if (e.code === 'ArrowDown') weapons.inspectPitch = Math.min(0.8,weapons.inspectPitch+0.08);
});

function renderAttachmentRow(container, wepId, slotName, options) {
  container.innerHTML = '';
  const currentId = weapons.attachments[wepId]?.[slotName];
  for (const opt of options) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'loadout-btn' + (opt.id === currentId ? ' active' : '');
    btn.textContent = opt.label;
    btn.setAttribute('aria-pressed', String(opt.id === currentId));
    btn.addEventListener('click', () => {
      weapons.setAttachment(wepId, slotName, opt.id);
      renderGunsmith();
      container.querySelector('.active')?.focus({preventScroll:true});
    });
    container.appendChild(btn);
  }
}

function updateStatsPanel(wepId) {
  const s = weapons.getStatsFor(wepId);
  statDamage.style.width = `${s.damage}%`;
  statFireRate.style.width = `${s.fireRate}%`;
  statControl.style.width = `${s.control}%`;
  statMobility.style.width = `${s.mobility}%`;
  statAccuracy.style.width = `${s.accuracy}%`;
  valStatDamage.textContent = s.damage;
  valStatFireRate.textContent = s.fireRate;
  valStatControl.textContent = s.control;
  valStatMobility.textContent = s.mobility;
  valStatAccuracy.textContent = s.accuracy;
}

function renderGunsmith() {
  const cfg = WEAPON_CONFIGS[editingWep];
  const opts = ATTACHMENT_OPTIONS[editingWep];
  gunsmithWepName.textContent = cfg.name;
  gunsmithWepCal.textContent = cfg.caliber;
  renderAttachmentRow(attOpticBtns, editingWep, 'optic', opts.optic);
  renderAttachmentRow(attUnderBtns, editingWep, 'underbarrel', opts.underbarrel);
  renderAttachmentRow(attRailBtns, editingWep, 'rail', opts.rail);
  updateStatsPanel(editingWep);
  for (const btn of [...primaryBtns,...secondaryBtns]) {
    btn.setAttribute('aria-pressed',String(btn.classList.contains('active')));
  }
  if (ready) {
    weapons.setInspectMode(true, editingWep);
  }
}

primaryBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    primaryBtns.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    selectedPrimary = btn.dataset.wep;
    editingWep = selectedPrimary;
    if (ready) weapons.setLoadout(selectedPrimary, selectedSecondary);
    renderGunsmith();
  });
});

secondaryBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    secondaryBtns.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    selectedSecondary = btn.dataset.wep;
    editingWep = selectedSecondary;
    if (ready) weapons.setLoadout(selectedPrimary, selectedSecondary);
    renderGunsmith();
  });
});

renderGunsmith();

function updateCalloutLines() {
  if (!weapons.inspectMode || !ready || window.innerWidth <= 950 || window.innerHeight <= 570) {
    delete calloutSvg.dataset.lines;
    calloutSvg.innerHTML = '';
    return;
  }

  const pairs = [
    { slot: 'optic', card: cardOptic, anchorSide: 'right' },
    { slot: 'grip', card: cardUnder, anchorSide: 'right' },
    { slot: 'rail', card: cardRail, anchorSide: 'left' }
  ];

  let svgHtml = '';
  for (const p of pairs) {
    const pt = weapons.getInspectMountScreenPos(p.slot, camera);
    if (!pt) continue;
    const rect = p.card.getBoundingClientRect();
    const startX = p.anchorSide === 'right' ? rect.right : rect.left;
    const startY = rect.top + rect.height * 0.5;
    const elbowX = p.anchorSide === 'right' ? startX + 32 : startX - 32;

    svgHtml += `
      <polyline points="${startX},${startY} ${elbowX},${startY} ${pt.x.toFixed(1)},${pt.y.toFixed(1)}"
        fill="none" stroke="rgba(255, 148, 99, 0.8)" stroke-width="1.5" stroke-dasharray="4 3" />
      <circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="4.5" fill="#ff8051" stroke="#ece8e1" stroke-width="1.5" />
    `;
  }
  if (calloutSvg.dataset.lines !== svgHtml) {
    calloutSvg.innerHTML = svgHtml;
    calloutSvg.dataset.lines = svgHtml;
  }
}

function placeScultaProp(template, x, z, rotY = 0, scale = 1, addCollider = true, isDynamic = false, mass = 60) {
  const obj = template.clone();
  obj.position.set(x, 0, z);
  obj.rotation.y = rotY;
  obj.scale.setScalar(scale);
  scene.add(obj);
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  new THREE.Box3().setFromObject(template).getSize(size).multiplyScalar(scale);
  box.getCenter(center);

  if (addCollider) {
    colliders.push(box);
  }
  if (physics.ready) {
    if (isDynamic) {
      const entry = physics.createDynamicBox(
        obj,
        { x: size.x * 0.5, y: size.y * 0.5, z: size.z * 0.5 },
        center,
        { x: 0, y: 0, z: 0 },
        { x: 0, y: 0, z: 0 },
        { mass, restitution: 0.25, friction: 0.7, quat: obj.quaternion, meshOffset: { x: 0, y: -size.y * 0.5, z: 0 } }
      );
      if (addCollider) entry.collider = box;
      obj.traverse((o) => { if (o.isMesh) o.userData.dynBody = entry; });
    } else if (addCollider) {
      physics.createStaticBox(center, { x: size.x * 0.5, y: size.y * 0.5, z: size.z * 0.5 }, rotY);
    }
  }
  obj.traverse((o) => { if (o.isMesh) envHitMeshes.push(o); });
}

async function buildArenaAndLoad() {
  await physics.init();
  const gltfLoader = new GLTFLoader();
  const [barrierGltf, wallGltf, crateGltf, treeGltf, flashGltf, barrelGltf, woodGltf, sandbagGltf, rackGltf, dummyGltf, bridge, kit] = await Promise.all([
    gltfLoader.loadAsync('assets/models/barrier.glb'),
    gltfLoader.loadAsync('assets/models/wall.glb'),
    gltfLoader.loadAsync('assets/models/crate.glb'),
    gltfLoader.loadAsync('assets/models/tree.glb'),
    gltfLoader.loadAsync('assets/models/flashbang.glb'),
    gltfLoader.loadAsync('assets/models/explosive_barrel.glb'),
    gltfLoader.loadAsync('assets/models/wood_barricade.glb'),
    gltfLoader.loadAsync('assets/models/sandbag_bunker.glb'),
    gltfLoader.loadAsync('assets/models/server_rack.glb'),
    gltfLoader.loadAsync('assets/models/target_dummy.glb'),
    gltfLoader.loadAsync('assets/models/gantry.glb'),
    gltfLoader.loadAsync('assets/models/field_kit.glb')
  ]);
  flashTemplate = flashGltf.scene;
  fieldKit = kit.scene;
  buildYard(scene, bridge.scene);

  [barrierGltf, wallGltf, crateGltf, treeGltf, barrelGltf, woodGltf, sandbagGltf, rackGltf, dummyGltf].forEach((g) => {
    g.scene.traverse((o) => {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
    });
  });

  for (let x = -20; x <= 20; x += 4) {
    placeScultaProp(wallGltf.scene, x, -42, 0);
    placeScultaProp(wallGltf.scene, x, 24, 0);
  }
  for (let z = -38; z <= 20; z += 4) {
    placeScultaProp(wallGltf.scene, -22, z, Math.PI / 2);
    placeScultaProp(wallGltf.scene, 22, z, Math.PI / 2);
  }

  for (const x of [-18, -14, -2, 2, 14, 18]) {
    placeScultaProp(wallGltf.scene, x, -10, 0);
  }
  for (const x of [-18, -14, -10, 10, 14, 18]) {
    placeScultaProp(wallGltf.scene, x, -24, 0);
  }

  const crateSpots = [
    { x: -5.5, z: 2, r: 0.1 },
    { x: 5.5, z: 2, r: -0.1 },
    { x: -11, z: -17, r: 0.25 },
    { x: 11, z: -17, r: -0.25 },
    { x: 0, z: -31, r: 0.4 }
  ];
  for (const c of crateSpots) placeScultaProp(crateGltf.scene, c.x, c.z, c.r, 1, true, true, 90);

  const barrierSpots = [
    { x: -6, z: 7, r: 0 },
    { x: 6, z: 7, r: 0 },
    { x: 0, z: -2, r: 0 },
    { x: -8, z: -14, r: 0.25 },
    { x: 8, z: -14, r: -0.25 },
    { x: -7, z: -29, r: 0 },
    { x: 7, z: -29, r: 0 }
  ];
  for (const b of barrierSpots) placeScultaProp(barrierGltf.scene, b.x, b.z, b.r);

  const treeSpots = [
    { x: -26, z: -36, s: 1.1 }, { x: -27, z: -18, s: 0.95 }, { x: -26, z: 4, s: 1.2 },
    { x: 26, z: -34, s: 1.15 }, { x: 27, z: -12, s: 1.0 },  { x: 26, z: 8, s: 1.1 },
    { x: -18, z: -38, s: 0.85 }, { x: 18, z: -38, s: 0.9 }
  ];
  for (const t of treeSpots) placeScultaProp(treeGltf.scene, t.x, t.z, Math.random() * 6.28, t.s, false);

  // 6. Explosive Red Hazard Barrels
  const barrelSpots = [
    { x: -8.5, z: -3 }, { x: 8.5, z: -3 },
    { x: -13, z: -15 }, { x: 13, z: -15 },
    { x: 0, z: -22 }, { x: -6, z: -30 }, { x: 6, z: -30 }
  ];
  for (const bp of barrelSpots) {
    const bObj = barrelGltf.scene.clone();
    bObj.position.set(bp.x, 0, bp.z);
    scene.add(bObj);
    bObj.updateMatrixWorld(true);
    const colBox = new THREE.Box3().setFromObject(bObj);
    colliders.push(colBox);
    const barrelRef = { root: bObj, hp: 35, exploded: false, colBox, pos: new THREE.Vector3(bp.x, 0.5, bp.z), meshes: [] };
    bObj.traverse((o) => {
      if (o.isMesh) {
        o.userData.barrelRef = barrelRef;
        envHitMeshes.push(o);
        barrelRef.meshes.push(o);
      }
    });
    addSolidCover(barrelRef);
    barrels.push(barrelRef);
  }

  // 7. Breachable Wooden Doorway Barricades
  const woodSpots = [
    { x: -8, z: -10 }, { x: 8, z: -10 },
    { x: -3.5, z: -24 }, { x: 3.5, z: -24 }
  ];
  for (const wp of woodSpots) {
    const wObj = woodGltf.scene.clone();
    wObj.position.set(wp.x, 0, wp.z);
    scene.add(wObj);
    wObj.updateMatrixWorld(true);
    const colBox = new THREE.Box3().setFromObject(wObj);
    colliders.push(colBox);
    const woodRef = { root: wObj, hp: 55, broken: false, colBox, pos: new THREE.Vector3(wp.x, 1.2, wp.z), meshes: [] };
    wObj.traverse((o) => {
      if (o.isMesh) {
        o.userData.woodRef = woodRef;
        envHitMeshes.push(o);
        woodRef.meshes.push(o);
      }
    });
    addSolidCover(woodRef);
    woodBarricades.push(woodRef);
  }

  // 8. Sandbag Bunkers, Tactical Server Racks & Steel Silhouette Targets
  for (const sb of [{ x: -3.2, z: 5.5, r: 0.18 }, { x: 3.2, z: 5.5, r: -0.18 }, { x: -12, z: -20, r: 0.3 }, { x: 12, z: -20, r: -0.3 }]) {
    placeScultaProp(sandbagGltf.scene, sb.x, sb.z, sb.r);
  }
  for (const sr of [{ x: -19, z: -38, r: 0 }, { x: -17.5, z: -38, r: 0 }, { x: 17.5, z: -38, r: 0 }, { x: 19, z: -38, r: 0 }]) {
    placeScultaProp(rackGltf.scene, sr.x, sr.z, sr.r);
  }
  for (const td of [{ x: -16, z: 4, r: 0.25 }, { x: 16, z: 4, r: -0.25 }, { x: -16, z: -28, r: 0.1 }, { x: 16, z: -28, r: -0.1 }]) {
    placeScultaProp(dummyGltf.scene, td.x, td.z, td.r, 1, true, true, 45);
  }

  await Promise.all([weapons.loadAll(), enemies.loadAssets()]);
  weapons.setLoadout(selectedPrimary, selectedSecondary);
  weapons.setInspectMode(true, editingWep);
  enemies.spawnWave(1);
  ready = true;
  btnPlay.disabled = false;
  loadStatus.textContent = 'READY';
  renderGunsmith();
}

buildArenaAndLoad().catch((err) => {
  loadStatus.textContent = 'LOAD ERROR: ' + err.message;
  loadStatus.style.color = '#ff4655';
});

btnPlay.addEventListener('click', () => {
  if (!ready) return;
  settingsDrawer.classList.add('hidden');
  renderer.domElement.requestPointerLock();
});

document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === renderer.domElement;
  document.getElementById('hud').classList.toggle('hidden', !locked);
  if (!locked) {
    record.textContent = `WAVE ${enemies.wave}   /   ${frags} ELIMINATIONS   /   ${deaths} DEATHS`;
    btnPlay.textContent = 'RESUME';
  } else if (btnPlay.textContent === 'DEPLOY') {
    announce('NORTH TERMINAL   /   WAVE 1');
  }
  menuOverlay.classList.toggle('hidden', locked);
  if (ready) {
    weapons.setInspectMode(!locked, editingWep);
  }
  if (!locked) {
    mouseDown = false;
    rightMouseDown = false;
    player.resetInputs();
  }
});

window.addEventListener('mousedown', (e) => {
  if (document.pointerLockElement !== renderer.domElement) return;
  if (e.button === 0) {
    mouseDown = true;
    tryFire();
  } else if (e.button === 2) {
    rightMouseDown = true;
  }
});

window.addEventListener('mouseup', (e) => {
  if (e.button === 0) mouseDown = false;
  if (e.button === 2) rightMouseDown = false;
});

window.addEventListener('contextmenu', (e) => e.preventDefault());

window.addEventListener('keydown', (e) => {
  if (document.pointerLockElement !== renderer.domElement) return;
  if (e.code === 'Digit1') weapons.switchTo(weapons.primaryId);
  if (e.code === 'Digit2') weapons.switchTo(weapons.secondaryId);
  if (e.code === 'KeyG') throwFlashbang();
  if (e.code === 'KeyR') {
    if (weapons.startReload()) sound.playReload();
  }
  if (e.code === 'BracketLeft' || e.code === 'BracketRight') {
    const delta = e.code === 'BracketRight' ? 0.1 : -0.1;
    setSens.value = THREE.MathUtils.clamp(parseFloat(setSens.value) + delta, 0.05, 5.0);
    applySettings(false);
  }
});

function throwFlashbang() {
  if (flashbangs <= 0 || !flashTemplate) return;
  flashbangs -= 1;
  const mesh = flashTemplate.clone();
  mesh.scale.setScalar(1.6);
  const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  const startPos = camera.position.clone().addScaledVector(fwd, 0.6);
  mesh.position.copy(startPos);
  scene.add(mesh);
  const vel = fwd.multiplyScalar(15).add(new THREE.Vector3(0, 3.6, 0));
  let physEntry = null;
  if (physics.ready) {
    try {
      physEntry = physics.createDynamicSphere(mesh, 0.09, startPos, vel, { mass: 0.5, restitution: 0.55, friction: 0.5 });
    } catch (err) {
      console.warn('[physics] flashbang body failed, using fallback arc:', err);
    }
  }
  activeFlashbangs.push({ mesh, vel, physEntry, timer: 1.05 });
}

const raycaster = new THREE.Raycaster();
const tuckRay = new THREE.Raycaster();

function spawnPickup(pos) {
  const mesh = fieldKit.clone();
  mesh.position.set(pos.x, 0.55, pos.z);
  scene.add(mesh);
  pickups.push({ mesh, life: 18 });
}

function registerKill(res) {
  frags++;
  killStreak += 1;
  streakTimer = 4.2;
  sound.playKillConfirm(killStreak);
  if (killStreak >= 3) {
    slowMoTimer = 2.2;
  }
  if (res.role === 'juggernaut' && res.pos) {
    spawnPickup(res.pos);
  }
  if (!waveDelay && enemies.enemies.length === 0) {
    waveDelay = 3.8;
    announce(`WAVE ${enemies.wave} CLEAR   /   RESUPPLIED`,3.3);
    playerArmor = Math.min(50, playerArmor + 25);
    playerHp = Math.min(100, playerHp + 20);
    flashbangs = Math.min(3, flashbangs + 1);

  }
}

function addSolidCover(ref) {
  if (!physics.ready) return;
  const center = ref.colBox.getCenter(new THREE.Vector3());
  const half = ref.colBox.getSize(new THREE.Vector3()).multiplyScalar(0.5);
  ref.body = physics.createStaticBox(center, half);
}

function removeSolidCover(ref) {
  if (ref.body) physics.removeEntry({ id: ref.body.GetID() });
}

function breakWoodBarricade(wRef, direction) {
  if (wRef.broken) return;
  wRef.broken = true;
  removeSolidCover(wRef);
  scene.remove(wRef.root);
  const cIdx = colliders.indexOf(wRef.colBox);
  if (cIdx !== -1) colliders.splice(cIdx, 1);
  for (const m of wRef.meshes) {
    const eIdx = envHitMeshes.indexOf(m);
    if (eIdx !== -1) envHitMeshes.splice(eIdx, 1);
  }
  sound.playWoodShatter();
  vfx.spawnWoodDebris(wRef.pos, direction);
  vfx.spawnImpactSparks(wRef.pos, new THREE.Vector3(0, 1, 0), false);
}

function detonateBarrel(bRef) {
  if (bRef.exploded) return;
  bRef.exploded = true;
  removeSolidCover(bRef);
  scene.remove(bRef.root);
  const cIdx = colliders.indexOf(bRef.colBox);
  if (cIdx !== -1) colliders.splice(cIdx, 1);
  for (const m of bRef.meshes) {
    const eIdx = envHitMeshes.indexOf(m);
    if (eIdx !== -1) envHitMeshes.splice(eIdx, 1);
  }

  sound.playExplosion();
  physics.applyExplosionImpulse(bRef.pos, 9.5, 720);
  vfx.spawnMuzzleFlash(bRef.pos.clone().add(new THREE.Vector3(0, 0.4, 0)));
  vfx.spawnImpactSparks(bRef.pos, new THREE.Vector3(0, 1, 0), false);
  vfx.spawnImpactSparks(bRef.pos, new THREE.Vector3(1, 0.6, 0), true);
  player.addRecoil(0.055, (Math.random() - 0.5) * 0.04);

  const blastKills = enemies.blastNear(bRef.pos, 8.5, 250);
  for (const k of blastKills) registerKill(k);

  for (const w of woodBarricades) {
    if (!w.broken && w.pos.distanceTo(bRef.pos) < 6.0) breakWoodBarricade(w, w.pos.clone().sub(bRef.pos).normalize());
  }
  for (const other of barrels) {
    if (!other.exploded && other.pos.distanceTo(bRef.pos) < 6.5) {
      setTimeout(() => detonateBarrel(other), 110);
    }
  }
}

function tryFire() {
  if (!weapons.canFire()) {
    if (weapons.active && weapons.active.ammo === 0 && !weapons.isReloading) {
      if (weapons.startReload()) sound.playReload();
    }
    return;
  }

  const w = weapons.active;
  const stats = weapons.getActiveStats();
  weapons.triggerFire();

  sound.playGunshot(w.cfg.id);
  if (w.cfg.boltCycleTime > 0) sound.playBoltCycle();

  const yawKick = (Math.random() - 0.5) * w.cfg.recoilYaw * stats.recoilMult;
  player.addRecoil(w.cfg.recoilPitch * stats.recoilMult, yawKick);

  camera.updateMatrixWorld(true);
  const muzzlePos = weapons.getWorldMuzzlePosition();
  const ejectPos = weapons.getWorldEjectPosition();
  const camRight = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
  const camUp = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  const camFwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);

  if (!w.cfg.suppressed) {
    vfx.spawnMuzzleFlash(muzzlePos, camFwd);
  }
  vfx.spawnShellCasing(ejectPos, camRight, camUp, camFwd);
  sound.playShellClink(0.34 + Math.random() * 0.08);

  const pellets = w.cfg.pellets || 1;
  const baseSpread = (1 - weapons.adsFactor) * (w.cfg.id === 'awp' ? 0.032 : 0.008) * stats.hipMult + (w.cfg.pelletSpread || 0);
  const allMeshes = [...enemies.hitMeshes, ...envHitMeshes];
  let anyHit = false;
  let anyHead = false;

  for (let p = 0; p < pellets; p++) {
    const dir = camFwd.clone();
    dir.x += (Math.random() - 0.5) * baseSpread;
    dir.y += (Math.random() - 0.5) * baseSpread;
    dir.z += (Math.random() - 0.5) * baseSpread;
    dir.normalize();

    raycaster.set(camera.position, dir);
    const hits = raycaster.intersectObjects(allMeshes, false);

    let endPoint = camera.position.clone().addScaledVector(dir, 120);
    if (hits.length > 0) {
      const hit = hits[0];
      endPoint = hit.point;
      const normal = hit.face ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld) : new THREE.Vector3(0, 1, 0);

      if (hit.object.userData.targetRef) {
        anyHit = true;
        const isHead = hit.object.userData.isHead;
        if (isHead) anyHead = true;
        const res = enemies.damageEnemy(hit.object.userData.targetRef, w.cfg.damage, isHead, dir);
        vfx.spawnImpactSparks(hit.point, normal, true);

        if (res.killed) {
          registerKill(res);
        }
      } else if (hit.object.userData.barrelRef) {
        vfx.spawnImpactSparks(hit.point, normal, false);
        const bRef = hit.object.userData.barrelRef;
        bRef.hp -= w.cfg.damage;
        if (bRef.hp <= 0) detonateBarrel(bRef);
      } else if (hit.object.userData.woodRef) {
        vfx.spawnImpactSparks(hit.point, normal, false);
        const wRef = hit.object.userData.woodRef;
        wRef.hp -= w.cfg.damage;
        if (wRef.hp <= 0) breakWoodBarricade(wRef, dir);
      } else {
        if (hit.object.userData.dynBody) {
          const imp = dir.clone().multiplyScalar(Math.min(105, w.cfg.damage * 1.3));
          physics.applyImpulse(hit.object.userData.dynBody, imp, hit.point);
        }
        vfx.spawnImpactSparks(hit.point, normal, false);
      }
    }

    vfx.spawnTracer(muzzlePos, endPoint);
  }

  if (anyHit) {
    sound.playHit(anyHead);
    showHitmarker(anyHead);
  }
}

function handleEnemyFire(origin, targetPos, dist) {
  sound.playContact((origin.x-player.position.x)*Math.cos(player.yaw)/dist -
    (origin.z-player.position.z)*Math.sin(player.yaw)/dist,dist);
  const dir = new THREE.Vector3().subVectors(targetPos, origin).normalize();
  vfx.spawnMuzzleFlash(origin, dir);
  vfx.spawnTracer(origin, targetPos, true);
  const hitChance = Math.max(0.15, 0.52 - dist * 0.012 - (player.speed > 6 ? 0.18 : 0));
  if (Math.random() < hitChance) {
    let dmg = 11;
    if (playerArmor > 0) {
      const absorb = Math.min(playerArmor, Math.ceil(dmg * 0.6));
      playerArmor -= absorb;
      dmg -= absorb;
    }
    playerHp = Math.max(0, playerHp - dmg);
    damageFlash = 0.25;
    player.addRecoil(0.035, (Math.random() - 0.5) * 0.04);

    if (playerHp <= 0) {
      deaths++;
      killStreak = 0;
      player.velocity.set(0,0,0);
      player.yaw = player.pitch = 0;
      announce('REDEPLOYED   /   RECEIVING');
      playerHp = 100;
      playerArmor = 50;
      flashbangs = 2;
      player.position.set(0, 0, 14);
    }
  }
}

function showHitmarker(isHeadshot) {
  hitmarkerTimer = 0.14;
  hitmarker.classList.remove('hidden');
  hitmarker.classList.toggle('headshot', isHeadshot);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();
const _fwd = new THREE.Vector3();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());

  if (ready) {
    if (weapons.inspectMode) {
      if (camera.fov !== 55) {
        camera.fov = 55;
        camera.updateProjectionMatrix();
      }
      camera.updateMatrixWorld(true);
      studio(true);
      weapons.update(dt, false, 0, 'STANDING', 0, 0);
      laserLine.visible = false;
      vfx.setLaserDot(null, false);
      crosshair.style.opacity = '0';
      scopeOverlay.classList.add('hidden');
      updateCalloutLines();
    } else {
      studio(false);
      if (reportTime > 0 && (reportTime -= dt) <= 0) report.classList.add('hidden');
      if (waveDelay > 0 && (waveDelay -= dt) <= 0) {
        waveDelay = 0;
        enemies.spawnWave(enemies.wave + 1);
        announce(`WAVE ${enemies.wave}   /   ${enemies.enemies.length} CONTACTS`);
      }
      if (mouseDown && weapons.active && weapons.active.cfg.automatic) {
        tryFire();
      }

      if (streakTimer > 0) {
        streakTimer -= dt;
        if (streakTimer <= 0) killStreak = 0;
      }
      if (slowMoTimer > 0) {
        slowMoTimer = Math.max(0, slowMoTimer - dt);
      }
      const worldDt = slowMoTimer > 0 ? dt * 0.45 : dt;

      const wCfg = weapons.active.cfg;
      const stats = weapons.getActiveStats();
      const targetFov = THREE.MathUtils.lerp(player.baseFov, stats.adsFov, weapons.adsFactor) - (slowMoTimer > 0 ? 5 : 0);

      player.update(dt, weapons.adsFactor, targetFov);
      if (player.grounded && player.slideTimer <= 0) {
        footfall += player.speed*dt;
        if (footfall > (player.stance === 'SPRINT' ? 2.1 : 1.65)) {
          footfall = 0;
          sound.playStep(player.stance);
        }
      }

      _fwd.set(0, 0, -1).applyQuaternion(camera.quaternion);
      tuckRay.set(camera.position, _fwd);
      tuckRay.far = 0.85;
      const wallHits = tuckRay.intersectObjects(envHitMeshes, false);
      const targetTuck = wallHits.length > 0 ? THREE.MathUtils.clamp((0.85 - wallHits[0].distance) / 0.5, 0, 1) : 0;
      wallTuckSmooth = THREE.MathUtils.lerp(wallTuckSmooth, targetTuck, 1 - Math.exp(-16 * dt));

      weapons.update(dt, rightMouseDown, player.speed, player.stance, player.leanAmount, wallTuckSmooth);
      physics.step(worldDt, scene);
      enemies.update(worldDt, player.position, envHitMeshes, handleEnemyFire, colliders, player.eyeHeight);
      vfx.update(worldDt);

      // Update Supply Pickups
      for (let i = pickups.length - 1; i >= 0; i--) {
        const pk = pickups[i];
        pk.life -= dt;
        pk.mesh.rotation.y += dt * 2.5;
        pk.mesh.position.y = 0.55 + Math.sin(clock.elapsedTime * 3.5) * 0.12;
        if (pk.mesh.position.distanceTo(player.position) < 1.6) {
          playerHp = Math.min(100, playerHp + 35);
          playerArmor = Math.min(50, playerArmor + 25);
          flashbangs = Math.min(3, flashbangs + 1);
          sound.playPickup();
          scene.remove(pk.mesh);
          pickups.splice(i, 1);
        } else if (pk.life <= 0) {
          scene.remove(pk.mesh);
          pickups.splice(i, 1);
        }
      }

      const showLaser = stats.laser && !wCfg.isScoped && !weapons.isReloading && player.stance !== 'SPRINT' && wallTuckSmooth < 0.4;
      laserLine.visible = showLaser;
      if (showLaser) {
        camera.updateMatrixWorld(true);
        const laserStart = weapons.getWorldMuzzlePosition();
        tuckRay.set(camera.position, _fwd);
        tuckRay.far = 65;
        const lHits = tuckRay.intersectObjects([...enemies.hitMeshes, ...envHitMeshes], false);
        const laserEnd = lHits.length > 0 ? lHits[0].point : camera.position.clone().addScaledVector(_fwd, 65);
        const posAttr = laserLine.geometry.attributes.position;
        posAttr.setXYZ(0, laserStart.x, laserStart.y, laserStart.z);
        posAttr.setXYZ(1, laserEnd.x, laserEnd.y, laserEnd.z);
        posAttr.needsUpdate = true;
        vfx.setLaserDot(laserEnd, lHits.length > 0);
      } else {
        vfx.setLaserDot(null, false);
      }

      for (let i = activeFlashbangs.length - 1; i >= 0; i--) {
        const f = activeFlashbangs[i];
        f.timer -= worldDt;
        if (!f.physEntry) {
          f.vel.y -= 18 * worldDt;
          f.mesh.position.addScaledVector(f.vel, worldDt);
          f.mesh.rotation.x += worldDt * 8;
          f.mesh.rotation.z += worldDt * 6;
          if (f.mesh.position.y <= 0.08) {
            f.mesh.position.y = 0.08;
            f.vel.y = Math.abs(f.vel.y) * 0.45;
            f.vel.x *= 0.7;
            f.vel.z *= 0.7;
          }
        }
        if (f.timer <= 0) {
          enemies.stunNear(f.mesh.position, 12, 3.2);
          vfx.spawnMuzzleFlash(f.mesh.position.clone().add(new THREE.Vector3(0, 0.2, 0)));
          vfx.spawnImpactSparks(f.mesh.position, new THREE.Vector3(0, 1, 0), false);
          sound.playFlashbang();
          if (f.physEntry) {
            physics.removeEntry(f.physEntry, scene);
          } else {
            scene.remove(f.mesh);
          }
          activeFlashbangs.splice(i, 1);
        }
      }

      const selOptic = weapons.attachments[wCfg.id]?.optic;
      const isMagnified = wCfg.isScoped || selOptic === 'acog' || selOptic === 'scope';
      const scoped = isMagnified && weapons.adsFactor > 0.72;
      scopeOverlay.classList.toggle('hidden', !scoped);
      const hideCrosshair = scoped || (!isMagnified && weapons.adsFactor > 0.45 && selOptic !== 'clean');
      crosshair.style.opacity = hideCrosshair ? '0' : String(1 - weapons.adsFactor * 0.85);
      const spreadPx = 6 + player.speed * 1.4 + weapons.recoilOffsetZ * 120;
      crosshair.style.setProperty('--spread', `${spreadPx.toFixed(1)}px`);

      if (hitmarkerTimer > 0) {
        hitmarkerTimer -= dt;
        if (hitmarkerTimer <= 0) hitmarker.classList.add('hidden');
      }

      if (damageFlash > 0) {
        damageFlash = Math.max(0, damageFlash - dt);
        damageVignette.style.opacity = String(damageFlash / 0.25);
      }
    }
  }

  composer.render();
}

animate();
