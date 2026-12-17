import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { PlayerController } from './player.js';
import { WeaponManager } from './weapons.js';
import { VFXManager } from './vfx.js';
import { EnemyManager } from './targets.js';
import { SoundEngine } from './audio.js';

const container = document.getElementById('game-container');
const menuOverlay = document.getElementById('menu-overlay');
const btnPlay = document.getElementById('btn-play');
const loadStatus = document.getElementById('load-status');
const scopeOverlay = document.getElementById('scope-overlay');
const damageVignette = document.getElementById('damage-vignette');
const crosshair = document.getElementById('crosshair');
const hitmarker = document.getElementById('hitmarker');
const killFeed = document.getElementById('kill-feed');

const hudWave = document.getElementById('hud-wave');
const hudScore = document.getElementById('hud-score');
const hudAcc = document.getElementById('hud-acc');
const hudHostiles = document.getElementById('hud-hostiles');
const hudKills = document.getElementById('hud-kills');
const hudHp = document.getElementById('hud-hp');
const hudArmor = document.getElementById('hud-armor');
const hudStance = document.getElementById('hud-stance');
const hudSpeed = document.getElementById('hud-speed');
const hudWeaponName = document.getElementById('hud-weapon-name');
const hudWeaponCal = document.getElementById('hud-weapon-cal');
const hudAmmo = document.getElementById('hud-ammo');
const hudReserve = document.getElementById('hud-reserve');
const hudReloadBadge = document.getElementById('hud-reload-badge');
const slot1 = document.getElementById('slot-1');
const slot2 = document.getElementById('slot-2');
const hudFlashCount = document.getElementById('hud-flash-count');
const primaryBtns = document.querySelectorAll('#primary-btns .loadout-btn');
const secondaryBtns = document.querySelectorAll('#secondary-btns .loadout-btn');

// Settings elements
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

// Scene & Camera
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b1017);
scene.fog = new THREE.FogExp2(0x0b1017, 0.015);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.04, 200);
scene.add(camera);

// PBR Environment Reflections
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

// Post-processing (Bloom for tracers, muzzle flash, optics, visors)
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

// Tactical Killhouse Lighting
const hemiLight = new THREE.HemisphereLight(0xb8cde8, 0x222730, 0.65);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff0d6, 2.2);
sunLight.position.set(18, 28, 16);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 2;
sunLight.shadow.camera.far = 95;
sunLight.shadow.camera.left = -35;
sunLight.shadow.camera.right = 35;
sunLight.shadow.camera.top = 45;
sunLight.shadow.camera.bottom = -45;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

// Indoor tactical overhead lights
for (const lz of [8, -6, -20, -34]) {
  const pl = new THREE.PointLight(0xd8e8ff, 12, 26, 1.8);
  pl.position.set(0, 5.2, lz);
  scene.add(pl);
}

// Floor
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(80, 90),
  new THREE.MeshStandardMaterial({ color: 0x1c222b, roughness: 0.85, metalness: 0.1 })
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

const grid = new THREE.GridHelper(80, 40, 0x344152, 0x222a35);
grid.position.y = 0.01;
scene.add(grid);

// State
const colliders = [];
const envHitMeshes = [floor];

const player = new PlayerController(camera, colliders);
const weapons = new WeaponManager(camera);
const vfx = new VFXManager(scene);
const enemies = new EnemyManager(scene);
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

let mouseDown = false;
let rightMouseDown = false;
let shotsFired = 0;
let shotsHit = 0;
let kills = 0;
let score = 0;
let playerHp = 100;
let playerArmor = 50;
let flashbangs = 2;
let flashTemplate = null;
const activeFlashbangs = [];
let damageFlash = 0;
let hitmarkerTimer = 0;
let ready = false;
let selectedPrimary = 'scar';
let selectedSecondary = 'glock19';

primaryBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    primaryBtns.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    selectedPrimary = btn.dataset.wep;
    if (ready) {
      weapons.setLoadout(selectedPrimary, selectedSecondary);
      refreshWeaponHud();
    }
  });
});

secondaryBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    secondaryBtns.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    selectedSecondary = btn.dataset.wep;
    if (ready) {
      weapons.setLoadout(selectedPrimary, selectedSecondary);
      refreshWeaponHud();
    }
  });
});

function placeScultaProp(template, x, z, rotY = 0, scale = 1, addCollider = true) {
  const obj = template.clone();
  obj.position.set(x, 0, z);
  obj.rotation.y = rotY;
  obj.scale.setScalar(scale);
  scene.add(obj);
  obj.updateMatrixWorld(true);
  if (addCollider) {
    colliders.push(new THREE.Box3().setFromObject(obj));
  }
  obj.traverse((o) => { if (o.isMesh) envHitMeshes.push(o); });
}

async function buildArenaAndLoad() {
  const gltfLoader = new GLTFLoader();
  const [barrierGltf, wallGltf, crateGltf, treeGltf, flashGltf] = await Promise.all([
    gltfLoader.loadAsync('assets/models/barrier.glb'),
    gltfLoader.loadAsync('assets/models/wall.glb'),
    gltfLoader.loadAsync('assets/models/crate.glb'),
    gltfLoader.loadAsync('assets/models/tree.glb'),
    gltfLoader.loadAsync('assets/models/flashbang.glb')
  ]);
  flashTemplate = flashGltf.scene;

  [barrierGltf, wallGltf, crateGltf, treeGltf].forEach((g) => {
    g.scene.traverse((o) => {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
    });
  });

  // 1. Sculta Killhouse Perimeter Walls (4m modules)
  for (let x = -20; x <= 20; x += 4) {
    placeScultaProp(wallGltf.scene, x, -42, 0);
    placeScultaProp(wallGltf.scene, x, 24, 0);
  }
  for (let z = -38; z <= 20; z += 4) {
    placeScultaProp(wallGltf.scene, -22, z, Math.PI / 2);
    placeScultaProp(wallGltf.scene, 22, z, Math.PI / 2);
  }

  // 2. Sculta Interior Breach Partitions (with doorways for CQB peeking)
  for (const x of [-18, -14, -2, 2, 14, 18]) {
    placeScultaProp(wallGltf.scene, x, -10, 0);
  }
  for (const x of [-18, -14, -10, 10, 14, 18]) {
    placeScultaProp(wallGltf.scene, x, -24, 0);
  }

  // 3. Sculta Tactical Supply Crates
  const crateSpots = [
    { x: -5.5, z: 2, r: 0.1 },
    { x: 5.5, z: 2, r: -0.1 },
    { x: -11, z: -17, r: 0.25 },
    { x: 11, z: -17, r: -0.25 },
    { x: 0, z: -31, r: 0.4 }
  ];
  for (const c of crateSpots) placeScultaProp(crateGltf.scene, c.x, c.z, c.r);

  // 4. Sculta Concrete Cover Barriers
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

  // 5. Sculta Sculpted Pine Trees around the exterior perimeter & courtyard corners
  const treeSpots = [
    { x: -26, z: -36, s: 1.1 }, { x: -27, z: -18, s: 0.95 }, { x: -26, z: 4, s: 1.2 },
    { x: 26, z: -34, s: 1.15 }, { x: 27, z: -12, s: 1.0 },  { x: 26, z: 8, s: 1.1 },
    { x: -18, z: -38, s: 0.85 }, { x: 18, z: -38, s: 0.9 }
  ];
  for (const t of treeSpots) placeScultaProp(treeGltf.scene, t.x, t.z, Math.random() * 6.28, t.s, false);

  await Promise.all([weapons.loadAll(), enemies.loadAssets()]);
  weapons.setLoadout(selectedPrimary, selectedSecondary);
  refreshWeaponHud();
  enemies.spawnWave(1);
  ready = true;
  loadStatus.textContent = 'Ready — 6 Sculta Weapons, Killhouse & Operatives loaded';
}

buildArenaAndLoad().catch((err) => {
  loadStatus.textContent = 'Load error: ' + err.message;
  loadStatus.style.color = '#ff7b72';
});

btnPlay.addEventListener('click', () => {
  if (!ready) return;
  renderer.domElement.requestPointerLock();
});

document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === renderer.domElement;
  menuOverlay.classList.toggle('hidden', locked);
  if (!locked) {
    mouseDown = false;
    rightMouseDown = false;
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
  if (e.code === 'Digit1') switchWeapon(weapons.primaryId);
  if (e.code === 'Digit2') switchWeapon(weapons.secondaryId);
  if (e.code === 'KeyG') throwFlashbang();
  if (e.code === 'KeyR') {
    if (weapons.startReload()) sound.playReload();
  }
  if (e.code === 'BracketLeft' || e.code === 'BracketRight') {
    const delta = e.code === 'BracketRight' ? 0.1 : -0.1;
    setSens.value = THREE.MathUtils.clamp(parseFloat(setSens.value) + delta, 0.05, 5.0);
    applySettings(false);
    addFeedItem(`SENSITIVITY: ${player.sensitivity.toFixed(2)}x`, false);
  }
});

function refreshWeaponHud() {
  const w = weapons.active;
  if (!w) return;
  hudWeaponName.textContent = w.cfg.name;
  hudWeaponCal.textContent = w.cfg.caliber;
  hudReserve.textContent = w.cfg.magSize;
  slot1.classList.toggle('active', weapons.activeId === weapons.primaryId);
  slot2.classList.toggle('active', weapons.activeId === weapons.secondaryId);
}

function switchWeapon(id) {
  weapons.switchTo(id);
  refreshWeaponHud();
}

function throwFlashbang() {
  if (flashbangs <= 0 || !flashTemplate) return;
  flashbangs -= 1;
  const mesh = flashTemplate.clone();
  mesh.scale.setScalar(1.6);
  const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  mesh.position.copy(camera.position).addScaledVector(fwd, 0.6);
  scene.add(mesh);
  const vel = fwd.multiplyScalar(14).add(new THREE.Vector3(0, 3.5, 0));
  activeFlashbangs.push({ mesh, vel, timer: 1.05 });
}

const raycaster = new THREE.Raycaster();

function tryFire() {
  if (!weapons.canFire()) {
    if (weapons.active && weapons.active.ammo === 0 && !weapons.isReloading) {
      if (weapons.startReload()) sound.playReload();
    }
    return;
  }

  const w = weapons.active;
  weapons.triggerFire();
  shotsFired += 1;

  sound.playGunshot(w.cfg.id);
  if (w.cfg.boltCycleTime > 0) sound.playBoltCycle();

  const yawKick = (Math.random() - 0.5) * w.cfg.recoilYaw;
  player.addRecoil(w.cfg.recoilPitch, yawKick);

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
  const baseSpread = (1 - weapons.adsFactor) * (w.cfg.id === 'awp' ? 0.032 : 0.008) + (w.cfg.pelletSpread || 0);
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
        const res = enemies.damageEnemy(hit.object.userData.targetRef, w.cfg.damage, isHead);
        vfx.spawnImpactSparks(hit.point, normal, true);

        score += isHead ? 150 : 50;
        if (res.killed) {
          kills += 1;
          score += isHead ? 300 : 150;
          addFeedItem(`${w.cfg.name} ${isHead ? 'HEADSHOT' : 'NEUTRALIZED'} (+${res.dmg})`, isHead);
          if (enemies.enemies.length === 0) {
            const nextWave = enemies.wave + 1;
            playerArmor = Math.min(50, playerArmor + 25);
            playerHp = Math.min(100, playerHp + 20);
            flashbangs = Math.min(3, flashbangs + 1);
            enemies.spawnWave(nextWave);
            addFeedItem(`SECTOR CLEARED — WAVE ${nextWave}`, false);
          }
        }
      } else {
        vfx.spawnImpactSparks(hit.point, normal, false);
      }
    }

    vfx.spawnTracer(muzzlePos, endPoint);
  }

  if (anyHit) {
    shotsHit += 1;
    sound.playHit(anyHead);
    showHitmarker(anyHead);
  }
}

function handleEnemyFire(origin, targetPos, dist) {
  vfx.spawnTracer(origin, targetPos, true);
  // Accuracy falls off with distance & player movement/lean
  const hitChance = Math.max(0.15, 0.55 - dist * 0.012 - (player.speed > 6 ? 0.18 : 0));
  if (Math.random() < hitChance) {
    let dmg = 11;
    if (playerArmor > 0) {
      const absorb = Math.min(playerArmor, Math.ceil(dmg * 0.6));
      playerArmor -= absorb;
      dmg -= absorb;
    }
    playerHp = Math.max(0, playerHp - dmg);
    damageFlash = 0.25;
    player.addRecoil(0.05, (Math.random() - 0.5) * 0.06);

    if (playerHp <= 0) {
      playerHp = 100;
      playerArmor = 50;
      score = Math.max(0, score - 250);
      player.position.set(0, 0, 14);
      addFeedItem('OPERATOR DOWN — REDEPLOYED', true);
    }
  }
}

function showHitmarker(isHeadshot) {
  hitmarkerTimer = 0.14;
  hitmarker.classList.remove('hidden');
  hitmarker.classList.toggle('headshot', isHeadshot);
}

function addFeedItem(text, isHeadshot) {
  const el = document.createElement('div');
  el.className = 'feed-item' + (isHeadshot ? ' headshot' : '');
  el.textContent = text;
  killFeed.prepend(el);
  while (killFeed.children.length > 4) killFeed.lastChild.remove();
  setTimeout(() => el.remove(), 3200);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());

  if (ready) {
    if (mouseDown && weapons.active && weapons.active.cfg.automatic) {
      tryFire();
    }

    const wCfg = weapons.active.cfg;
    const targetFov = THREE.MathUtils.lerp(player.baseFov, wCfg.adsFov, weapons.adsFactor);

    player.update(dt, weapons.adsFactor, targetFov);
    weapons.update(dt, rightMouseDown, player.speed, player.stance, player.leanAmount);
    enemies.update(dt, player.position, envHitMeshes, handleEnemyFire);
    vfx.update(dt);

    // Update thrown M84 Flashbangs
    for (let i = activeFlashbangs.length - 1; i >= 0; i--) {
      const f = activeFlashbangs[i];
      f.timer -= dt;
      f.vel.y -= 18 * dt;
      f.mesh.position.addScaledVector(f.vel, dt);
      f.mesh.rotation.x += dt * 8;
      f.mesh.rotation.z += dt * 6;
      if (f.mesh.position.y <= 0.08) {
        f.mesh.position.y = 0.08;
        f.vel.y = Math.abs(f.vel.y) * 0.45;
        f.vel.x *= 0.7;
        f.vel.z *= 0.7;
      }
      if (f.timer <= 0) {
        const stunned = enemies.stunNear(f.mesh.position, 12, 3.2);
        vfx.spawnMuzzleFlash(f.mesh.position.clone().add(new THREE.Vector3(0, 0.2, 0)));
        vfx.spawnImpactSparks(f.mesh.position, new THREE.Vector3(0, 1, 0), false);
        sound.playFlashbang();
        addFeedItem(`FLASHBANG DETONATED (${stunned} STUNNED)`, false);
        scene.remove(f.mesh);
        activeFlashbangs.splice(i, 1);
      }
    }

    // Scope overlay & 3D EOTech crosshair transition
    const scoped = wCfg.isScoped && weapons.adsFactor > 0.72;
    scopeOverlay.classList.toggle('hidden', !scoped);
    const hideCrosshair = scoped || (!wCfg.isScoped && weapons.adsFactor > 0.45);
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

    hudWave.textContent = enemies.wave;
    hudScore.textContent = score;
    hudHostiles.textContent = enemies.enemies.length;
    hudKills.textContent = kills;
    hudHp.textContent = playerHp;
    hudArmor.textContent = playerArmor;
    hudAcc.textContent = shotsFired > 0 ? `${Math.round((shotsHit / shotsFired) * 100)}%` : '100%';
    const leanTag = player.leanDir === -1 ? ' • LEAN L' : (player.leanDir === 1 ? ' • LEAN R' : '');
    hudStance.textContent = player.stance + leanTag;
    hudSpeed.textContent = `${player.speed.toFixed(1)} m/s`;
    hudAmmo.textContent = weapons.active.ammo;
    hudFlashCount.textContent = flashbangs;
    hudReloadBadge.classList.toggle('hidden', !weapons.isReloading);
  }

  composer.render();
}

animate();
