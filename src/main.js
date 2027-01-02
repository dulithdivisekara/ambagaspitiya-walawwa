import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';

import { createMaterials } from './materials.js';
import { buildTerrain, getTerrainHeight } from './scene/terrain.js';
import { buildHouse } from './scene/house.js';
import { buildLampsAndLightingFixtures } from './scene/lamps.js';
import { buildPropsAndGarden } from './scene/props.js';
import { initClimate } from './features/climate.js';
import { initTour } from './features/tour.js';
import { initShortcuts } from './features/shortcuts.js';
import { initTools } from './features/tools.js';
import { initAudio } from './features/audio.js';
import { initQuality } from './features/quality.js';

const PRESETS = {
  landing: {
    pos: new THREE.Vector3(-6.8, 4.8, 15.4),
    target: new THREE.Vector3(0.6, 2.2, 1.0),
  },
  front: {
    pos: new THREE.Vector3(1.2, 3.6, 15.2),
    target: new THREE.Vector3(1.0, 2.5, 2.2),
  },
  side: {
    pos: new THREE.Vector3(-13.8, 3.1, -1.6),
    target: new THREE.Vector3(-1.0, 1.9, -1.6),
  },
  north: {
    pos: new THREE.Vector3(14.5, 4.1, -1.6),
    target: new THREE.Vector3(4.5, 2.2, -1.6),
  },
  veranda: {
    pos: new THREE.Vector3(1.2, 1.85, 9.6),
    target: new THREE.Vector3(1.0, 1.35, 4.0),
  },
  aerial: {
    pos: new THREE.Vector3(-16.5, 22.0, 26.5),
    target: new THREE.Vector3(1.0, 0.0, 2.5),
  },
  roof: {
    pos: new THREE.Vector3(9.2, 8.6, 8.8),
    target: new THREE.Vector3(0.8, 4.5, 0.5),
  },
  roof_ne: {
    pos: new THREE.Vector3(11.2, 5.2, 6.6),
    target: new THREE.Vector3(4.2, 3.4, 2.4),
  },
  driveway: {
    pos: new THREE.Vector3(-7.5, 3.4, 24.5),
    target: new THREE.Vector3(1.2, -1.7, 18.6),
  },
  lamp: {
    pos: new THREE.Vector3(-7.45, 2.48, 0.85),
    target: new THREE.Vector3(-5.42, 2.38, -0.15),
  },
  rear: {
    pos: new THREE.Vector3(6.4, 4.4, -15.6),
    target: new THREE.Vector3(-1.2, 2.3, -8.2),
  },
};

const wrap = document.getElementById('canvas-wrap');
const loadingOverlay = document.getElementById('loading');
const progressBar = document.getElementById('progress-bar');
const loadingStatus = document.getElementById('loading-status');
const contextLostBanner = document.getElementById('context-lost-banner');
const controlsDrawer = document.getElementById('controls-drawer');
const controlsMenuBtn = document.getElementById('btn-controls-menu');
const walkPadBtn = document.getElementById('btn-walk-pad');
const touchWalkPad = document.getElementById('touch-walk-pad');
const hintTouch = document.getElementById('hint-touch');

const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
const getIsMobile = () => isCoarsePointer || Math.min(window.innerWidth, window.innerHeight) < 768;
const isMobile = getIsMobile();

const BASE_FOV = 44;
function computeResponsiveFov(aspect) {
  if (aspect >= 1.0) return BASE_FOV;
  const baseRad = THREE.MathUtils.degToRad(BASE_FOV);
  const effectiveAspect = Math.max(aspect, 0.58);
  const vFovRad = 2 * Math.atan(Math.tan(baseRad / 2) / effectiveAspect);
  return THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(vFovRad), BASE_FOV, 66);
}

// Renderer with strict notebook & mobile performance budget
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'default' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.25 : 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
wrap.appendChild(renderer.domElement);

// Prevent Safari pinch-gesture page zoom over the 3D canvas
renderer.domElement.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });

const scene = new THREE.Scene();
scene.background = new THREE.Color('#c8d8e6');
scene.fog = new THREE.FogExp2('#c9d6dc', 0.0085);

const PORTRAIT_PULLBACK_PRESETS = new Set(['landing', 'front', 'side', 'north', 'veranda', 'aerial', 'rear']);
function getPresetPose(name) {
  const p = PRESETS[name];
  if (!p) return null;
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  const pos = p.pos.clone();
  const target = p.target.clone();
  if (aspect < 1.0 && PORTRAIT_PULLBACK_PRESETS.has(name)) {
    const mult = name === 'veranda' ? 0.42 : 0.72;
    const pull = 1 + Math.min(0.48, (1.0 - aspect) * mult);
    const offset = pos.clone().sub(target).multiplyScalar(pull);
    pos.copy(target).add(offset);
  }
  return { pos, target };
}

const initAspect = window.innerWidth / Math.max(1, window.innerHeight);
const camera = new THREE.PerspectiveCamera(computeResponsiveFov(initAspect), initAspect, 0.15, 160);
const initPose = getPresetPose('landing');
camera.position.copy(initPose.pos);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.minDistance = 1.4;
controls.maxDistance = 46;
controls.maxPolarAngle = Math.PI * 0.485;
controls.touches = {
  ONE: THREE.TOUCH.ROTATE,
  TWO: THREE.TOUCH.DOLLY_PAN,
};
controls.rotateSpeed = isMobile ? 0.72 : 1.0;
controls.zoomSpeed = isMobile ? 0.85 : 1.0;
controls.panSpeed = isMobile ? 0.8 : 1.0;
controls.target.copy(initPose.target);
controls.update();

// Loading manager
const manager = new THREE.LoadingManager();
manager.onProgress = (_url, loaded, total) => {
  const pct = Math.min(95, Math.round((loaded / Math.max(1, total)) * 90) + 5);
  progressBar.style.width = `${pct}%`;
  loadingStatus.textContent = `${pct}%`;
};
manager.onLoad = () => {
  progressBar.style.width = '100%';
  loadingStatus.textContent = '100%';
  setTimeout(() => loadingOverlay.classList.add('hidden'), 220);
};

// Materials & Scene Construction
const mats = createMaterials(renderer, manager, { isMobile });
const terrain = buildTerrain(mats);
const house = buildHouse(mats);
const lamps = buildLampsAndLightingFixtures(mats, { isMobile });
const { group: propsGroup, vehiclesGroup } = buildPropsAndGarden(mats);

scene.add(terrain, house, lamps.group, propsGroup);

// Procedural Night Sky Dome (lightweight gradient shader)
const nightSkyGeo = new THREE.SphereGeometry(95, 24, 16);
const nightSkyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  uniforms: {
    topColor: { value: new THREE.Color('#091021') },
    horizonColor: { value: new THREE.Color('#1a2540') },
  },
  vertexShader: `
    varying vec3 vWorldPos;
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: `
    uniform vec3 topColor;
    uniform vec3 horizonColor;
    varying vec3 vWorldPos;
    void main() {
      float h = clamp(normalize(vWorldPos).y * 1.4, 0.0, 1.0);
      gl_FragColor = vec4(mix(horizonColor, topColor, pow(h, 0.7)), 1.0);
    }
  `,
});
const nightSkyDome = new THREE.Mesh(nightSkyGeo, nightSkyMat);
nightSkyDome.visible = false;
scene.add(nightSkyDome);

// Primary lights (shadow map capped at 1024 on mobile, 2048 on desktop)
const shadowSize = isMobile ? 1024 : 2048;

const sunLight = new THREE.DirectionalLight('#fff6e5', 2.4);
sunLight.position.set(14, 20, 16);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(shadowSize, shadowSize);
sunLight.shadow.camera.near = 2;
sunLight.shadow.camera.far = 65;
const sd = 20;
sunLight.shadow.camera.left = -sd;
sunLight.shadow.camera.right = sd;
sunLight.shadow.camera.top = sd;
sunLight.shadow.camera.bottom = -sd;
sunLight.shadow.bias = -0.0005;
sunLight.shadow.normalBias = 0.03;
scene.add(sunLight);

const hemiLight = new THREE.HemisphereLight('#d6e8f8', '#5c5b43', 0.85);
scene.add(hemiLight);

// Load 1K HDRIs asynchronously (non-blocking)
const hdrLoader = new HDRLoader();
const envCache = { day: null, golden: null };
let currentMode = 'day';

async function ensureHDR(mode) {
  if (mode === 'night') return null;
  if (envCache[mode]) return envCache[mode];
  const file =
    mode === 'day'
      ? './hdri/kloofendal_43d_clear_puresky_1k.hdr'
      : './hdri/spruit_sunrise_1k.hdr';
  try {
    const tex = await hdrLoader.loadAsync(file);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    envCache[mode] = tex;
    return tex;
  } catch (err) {
    console.warn(`HDRI load failed for ${mode}:`, err);
    return null;
  }
}

function syncLightingButtons(mode) {
  currentMode = mode;
  document.body.classList.toggle('mode-night', mode === 'night');
  document.querySelectorAll('.pill-btn[data-light]').forEach((b) => {
    b.classList.toggle('active', b.dataset.light === mode);
  });
}

// --- Phase 1: Sri Lankan Climate & Solar Engine ---
const climate = initClimate({
  scene,
  renderer,
  sunLight,
  hemiLight,
  nightSkyDome,
  lamps,
  mats,
  ensureHDR,
  isMobile,
  onModeSync: syncLightingButtons,
});

function setLighting(mode, instant = false) {
  syncLightingButtons(mode);
  climate.setPresetMode(mode, instant);
  if (instant) {
    renderer.render(scene, camera);
  }
}

// Smooth elevated arc camera transition (avoids clipping through roofs & walls)
let animState = null;
function segmentHitsHouseBox(a, b) {
  const minX = -6.3;
  const maxX = 6.3;
  const minZ = -10.2;
  const maxZ = 6.8;
  const maxY = 8.4;
  for (let i = 1; i <= 11; i++) {
    const t = i / 12;
    const x = a.x + (b.x - a.x) * t;
    const y = a.y + (b.y - a.y) * t;
    const z = a.z + (b.z - a.z) * t;
    if (x > minX && x < maxX && z > minZ && z < maxZ && y < maxY) {
      return true;
    }
  }
  return false;
}

function flyTo(pos, target, instant = false) {
  const endPos = pos.clone ? pos.clone() : new THREE.Vector3(...pos);
  const endTarget = target.clone ? target.clone() : new THREE.Vector3(...target);
  if (instant) {
    animState = null;
    camera.position.copy(endPos);
    controls.target.copy(endTarget);
    controls.update();
    renderer.render(scene, camera);
    return;
  }

  const startPos = camera.position.clone();
  const mid = startPos.clone().lerp(endPos, 0.5);
  const dist = startPos.distanceTo(endPos);
  const crossesHouse = segmentHitsHouseBox(startPos, endPos);

  if (crossesHouse) {
    // Arc gracefully over/outside the roofline so the camera never clips indoors
    const houseCenter = new THREE.Vector3(0.5, 0, -0.5);
    const out = new THREE.Vector3(mid.x - houseCenter.x, 0, mid.z - houseCenter.z);
    if (out.lengthSq() < 0.5) {
      out.set(startPos.x >= 0 ? 1 : -1, 0, 1).normalize();
    } else {
      out.normalize();
    }
    mid.y = Math.max(mid.y + 4.8, 10.6);
    mid.addScaledVector(out, Math.min(7.5, dist * 0.25));
  } else if (dist > 8) {
    mid.y += Math.min(2.6, dist * 0.12);
  }

  const arcCurve = new THREE.QuadraticBezierCurve3(startPos, mid, endPos);
  const duration = THREE.MathUtils.clamp(0.85 + dist * 0.022, 0.95, 1.45);

  animState = {
    arcCurve,
    startTarget: controls.target.clone(),
    endTarget,
    elapsed: 0,
    duration,
  };
}

function setPreset(name, instant = false) {
  const p = getPresetPose(name);
  if (!p) return;
  document.querySelectorAll('.dock-btn[data-preset]').forEach((b) => {
    b.classList.toggle('active', b.dataset.preset === name);
  });
  flyTo(p.pos, p.target, instant);
}

// Cancel transition when user starts interacting
controls.addEventListener('start', () => {
  animState = null;
});

// WASD / Arrow / Q-E free movement controls
const heldKeys = new Set();
const MOVE_CODES = new Set([
  'KeyW', 'KeyS', 'KeyA', 'KeyD',
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'KeyQ', 'KeyE', 'ShiftLeft', 'ShiftRight',
]);
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const tag = e.target?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable) return;
  if (MOVE_CODES.has(e.code)) {
    heldKeys.add(e.code);
  }
});
window.addEventListener('keyup', (e) => {
  heldKeys.delete(e.code);
});
window.addEventListener('blur', () => {
  heldKeys.clear();
});
const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

// UI Wiring
let drawerOpen = false;
function setDrawerOpen(open) {
  drawerOpen = Boolean(open);
  if (controlsDrawer) controlsDrawer.classList.toggle('open', drawerOpen);
  if (controlsMenuBtn) controlsMenuBtn.setAttribute('aria-expanded', String(drawerOpen));
}

if (controlsMenuBtn) {
  controlsMenuBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const next = !drawerOpen;
    if (next) window.dispatchEvent(new CustomEvent('walawwa:popover', { detail: 'drawer' }));
    setDrawerOpen(next);
  });
}

window.addEventListener('walawwa:popover', (e) => {
  if (e.detail !== 'drawer' && drawerOpen) setDrawerOpen(false);
});

wrap.addEventListener('pointerdown', () => {
  if (drawerOpen) setDrawerOpen(false);
  if (hintTouch && !hintTouch.classList.contains('faded')) {
    hintTouch.classList.add('faded');
  }
});

// Auto-fade touch gesture hint after 5s
if (hintTouch) {
  setTimeout(() => hintTouch.classList.add('faded'), 5000);
}

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && drawerOpen) setDrawerOpen(false);
});

document.querySelectorAll('.pill-btn[data-light]').forEach((btn) => {
  btn.addEventListener('click', () => {
    setLighting(btn.dataset.light);
    if (getIsMobile()) setDrawerOpen(false);
  });
});

document.querySelectorAll('.dock-btn[data-preset]').forEach((btn) => {
  btn.addEventListener('click', () => {
    setPreset(btn.dataset.preset);
    if (getIsMobile()) {
      btn.scrollIntoView({ inline: 'center', behavior: 'smooth', block: 'nearest' });
    }
  });
});

const vehiclesBtn = document.getElementById('btn-vehicles');
let vehiclesVisible = true;
function setVehiclesVisible(v) {
  vehiclesVisible = Boolean(v);
  vehiclesGroup.visible = vehiclesVisible;
  if (vehiclesBtn) {
    vehiclesBtn.classList.toggle('active', vehiclesVisible);
    vehiclesBtn.setAttribute('aria-pressed', String(vehiclesVisible));
  }
}
function toggleVehicles() {
  setVehiclesVisible(!vehiclesVisible);
  return vehiclesVisible;
}

// Optional Mobile Touch Walk Pad
const heldTouchMoves = new Set();
let walkPadVisible = false;
function setWalkPadVisible(v) {
  walkPadVisible = Boolean(v);
  if (touchWalkPad) touchWalkPad.hidden = !walkPadVisible;
  if (walkPadBtn) {
    walkPadBtn.classList.toggle('active', walkPadVisible);
    walkPadBtn.setAttribute('aria-pressed', String(walkPadVisible));
  }
  if (!walkPadVisible) heldTouchMoves.clear();
}
if (walkPadBtn) {
  walkPadBtn.addEventListener('click', () => {
    setWalkPadVisible(!walkPadVisible);
    if (getIsMobile()) setDrawerOpen(false);
  });
}
if (touchWalkPad) {
  touchWalkPad.querySelectorAll('[data-move]').forEach((btn) => {
    const dir = btn.dataset.move;
    const press = (e) => {
      e.preventDefault();
      e.stopPropagation();
      heldTouchMoves.add(dir);
      btn.classList.add('pressed');
    };
    const release = () => {
      heldTouchMoves.delete(dir);
      btn.classList.remove('pressed');
    };
    btn.addEventListener('pointerdown', press);
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('pointerleave', release);
  });
}

const toggleUiBtn = document.getElementById('btn-toggle-ui');
toggleUiBtn.addEventListener('click', () => {
  const collapsed = document.body.classList.toggle('ui-collapsed');
  toggleUiBtn.textContent = collapsed ? 'Show UI' : 'Hide UI';
  if (collapsed && drawerOpen) setDrawerOpen(false);
});

// Responsive Viewport / Orientation handler (dynamic portrait FOV)
function updateViewport() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const aspect = w / Math.max(1, h);
  camera.aspect = aspect;
  camera.fov = computeResponsiveFov(aspect);
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, getIsMobile() ? 1.25 : 1.5));
  renderer.setSize(w, h);
}
window.addEventListener('resize', updateViewport);
window.addEventListener('orientationchange', () => {
  updateViewport();
  setTimeout(updateViewport, 150);
});

// WebGL Context Loss & Restore Recovery
renderer.domElement.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  if (contextLostBanner) contextLostBanner.hidden = false;
  renderer.setAnimationLoop(null);
});
renderer.domElement.addEventListener('webglcontextrestored', () => {
  if (contextLostBanner) contextLostBanner.hidden = true;
  renderer.render(scene, camera);
  if (!document.hidden) renderer.setAnimationLoop(animate);
});

// Modular feature frame updaters
const preControlsUpdaters = [];
function registerPreControlsUpdater(fn) {
  preControlsUpdaters.push(fn);
}
const featureUpdaters = [];
function registerFeatureUpdater(fn) {
  featureUpdaters.push(fn);
}

// Animation Loop
const compassRotor = document.getElementById('compass-rotor');
const _cmpFwd = new THREE.Vector3();
const timer = new THREE.Timer();
let elapsedTotal = 0;
function animate() {
  timer.update();
  const dt = Math.min(0.05, timer.getDelta());
  elapsedTotal += dt;

  // Run pre-controls updaters (e.g. smooth cinematic tour); bypass OrbitControls damping if active
  let bypassOrbit = false;
  for (let i = 0; i < preControlsUpdaters.length; i++) {
    if (preControlsUpdaters[i](dt, elapsedTotal)) bypassOrbit = true;
  }

  if (!bypassOrbit && animState) {
    animState.elapsed += dt;
    const t = Math.min(1, animState.elapsed / animState.duration);
    const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    animState.arcCurve.getPoint(e, camera.position);
    controls.target.lerpVectors(animState.startTarget, animState.endTarget, e);
    if (t >= 1) animState = null;
  }

  // Apply smooth WASD / Arrow / Q-E / Touch Walk Pad movement
  let moveF = 0;
  let moveR = 0;
  let moveY = 0;
  if (heldKeys.has('KeyW') || heldKeys.has('ArrowUp') || heldTouchMoves.has('forward')) moveF += 1;
  if (heldKeys.has('KeyS') || heldKeys.has('ArrowDown') || heldTouchMoves.has('back')) moveF -= 1;
  if (heldKeys.has('KeyD') || heldKeys.has('ArrowRight') || heldTouchMoves.has('right')) moveR += 1;
  if (heldKeys.has('KeyA') || heldKeys.has('ArrowLeft') || heldTouchMoves.has('left')) moveR -= 1;
  if (heldKeys.has('KeyE') || heldTouchMoves.has('up')) moveY += 1;
  if (heldKeys.has('KeyQ') || heldTouchMoves.has('down')) moveY -= 1;
  if (moveF !== 0 || moveR !== 0 || moveY !== 0) {
    animState = null;
    bypassOrbit = false;
    camera.getWorldDirection(_fwd);
    _fwd.y = 0;
    if (_fwd.lengthSq() > 1e-6) _fwd.normalize();
    _right.crossVectors(_fwd, _up).normalize();
    const speed = heldKeys.has('ShiftLeft') || heldKeys.has('ShiftRight') ? 14.0 : 7.0;
    const step = speed * dt;
    const dx = (_fwd.x * moveF + _right.x * moveR) * step;
    const dz = (_fwd.z * moveF + _right.z * moveR) * step;
    const dy = moveY * step;
    const nextX = THREE.MathUtils.clamp(camera.position.x + dx, -29, 29);
    const nextZ = THREE.MathUtils.clamp(camera.position.z + dz, -29, 29);
    const appliedDx = nextX - camera.position.x;
    const appliedDz = nextZ - camera.position.z;
    const minY = getTerrainHeight(nextX, nextZ) + 0.55;
    const nextY = THREE.MathUtils.clamp(camera.position.y + dy, minY, 32);
    const appliedDy = nextY - camera.position.y;
    camera.position.set(nextX, nextY, nextZ);
    controls.target.x += appliedDx;
    controls.target.y += appliedDy;
    controls.target.z += appliedDz;
  }

  if (!bypassOrbit) {
    controls.update();
  }

  climate.update(dt, elapsedTotal, camera.position);
  for (let i = 0; i < featureUpdaters.length; i++) {
    featureUpdaters[i](dt, elapsedTotal);
  }

  // Rotate analog compass dial so N points strictly toward world +X (carport / van side)
  if (compassRotor) {
    camera.getWorldDirection(_cmpFwd);
    _cmpFwd.y = 0;
    if (_cmpFwd.lengthSq() > 1e-6) {
      _cmpFwd.normalize();
      const northRad = Math.atan2(-_cmpFwd.z, _cmpFwd.x);
      const northDeg = (northRad * 180) / Math.PI;
      compassRotor.style.transform = `rotate(${northDeg.toFixed(1)}deg)`;
    }
  }

  renderer.render(scene, camera);
}

// Pause rendering when tab/app is backgrounded to save mobile battery
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    heldKeys.clear();
    heldTouchMoves.clear();
    renderer.setAnimationLoop(null);
  } else {
    timer.update();
    renderer.setAnimationLoop(animate);
  }
});

// Kick off initial lighting & render loop, then warm Golden Hour HDRI when idle
setLighting('day');
const preloadGolden = () => ensureHDR('golden');
if ('requestIdleCallback' in window) {
  window.requestIdleCallback(preloadGolden, { timeout: 3000 });
} else {
  setTimeout(preloadGolden, 2500);
}
renderer.setAnimationLoop(animate);

// --- Phase 2: Auto-Tour & Shortcuts (Hotspots archived in _archive/) ---
initTour({ camera, controls, renderer, registerPreControlsUpdater });
initShortcuts({ setPreset });

// --- Phase 3: Exploration Tools & Sharing ---
initTools({
  scene,
  camera,
  renderer,
  controls,
  house,
  terrain,
  getTerrainHeight,
  registerFeatureUpdater,
  flyTo,
  toggleVehicles,
  getVehiclesVisible: () => vehiclesVisible,
});

// --- Phase 4: Soundscape & Quality Switcher ---
initAudio();
initQuality({ renderer, sunLight, isMobile, registerFeatureUpdater });

// Public debug / verification handle
window.__walawwaApp = {
  setPreset: (name, instant = true) => setPreset(name, instant),
  flyTo,
  setLighting: (mode, instant = true) => setLighting(mode, instant),
  setDrawerOpen,
  setWalkPadVisible,
  registerFeatureUpdater,
  getSceneObjects: () => ({ scene, camera, renderer, controls, house, terrain, getTerrainHeight }),
  setCamera: (pos, target) => {
    animState = null;
    camera.position.set(pos[0], pos[1], pos[2]);
    controls.target.set(target[0], target[1], target[2]);
    controls.update();
    renderer.render(scene, camera);
  },
  getCamera: () => ({
    pos: [camera.position.x, camera.position.y, camera.position.z],
    target: [controls.target.x, controls.target.y, controls.target.z],
  }),
  setVehiclesVisible,
  getStats: () => ({
    triangles: renderer.info.render.triangles,
    calls: renderer.info.render.calls,
    geometries: renderer.info.memory.geometries,
    textures: renderer.info.memory.textures,
    fov: Math.round(camera.fov * 10) / 10,
    lighting: currentMode,
    vehiclesVisible,
    drawerOpen,
    walkPadVisible,
  }),
};
