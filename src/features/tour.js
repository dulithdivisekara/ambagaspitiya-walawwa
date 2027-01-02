import * as THREE from 'three';

/**
 * Silky 60 FPS cinematic exterior auto-tour around Ambagaspitiya Walawwa:
 * - Single centripetal CatmullRomCurve3 encircling the residence (obstacle-free)
 * - Unified parameter u for position & target (zero gaze whip/drift)
 * - Smooth 1.4s cubic intro blend from current camera pose (zero snap on start)
 * - Critically-damped exponential smoothing + direct camera.lookAt while active
 * - Pauses OrbitControls damping so controls never fight the tour
 */
const TOUR_POS_POINTS = [
  new THREE.Vector3(1.4, 3.6, 15.8),    // Front elevation hero
  new THREE.Vector3(-8.8, 3.8, 13.5),   // SE approach
  new THREE.Vector3(-13.8, 3.6, 4.5),   // SE side
  new THREE.Vector3(-14.2, 3.6, -5.5),  // SW rear approach
  new THREE.Vector3(-8.0, 4.6, -15.6),  // SW rear corner
  new THREE.Vector3(2.5, 4.8, -16.8),   // Rear courtyard West
  new THREE.Vector3(11.6, 4.8, -13.2),  // NW corner
  new THREE.Vector3(15.2, 4.4, -2.5),   // North twin gables
  new THREE.Vector3(12.8, 5.2, 9.6),    // NE carport side
  new THREE.Vector3(6.8, 9.2, 19.6),    // Rising aerial sweep
  new THREE.Vector3(-10.2, 14.5, 22.8), // High aerial overview
  new THREE.Vector3(-2.5, 6.2, 20.5),   // Gentle descent back to front
];

const TOUR_LOOK_POINTS = [
  new THREE.Vector3(1.0, 2.2, 2.2),
  new THREE.Vector3(0.4, 2.2, 1.0),
  new THREE.Vector3(-0.6, 2.1, 0.2),
  new THREE.Vector3(-0.8, 2.0, -3.5),
  new THREE.Vector3(-0.8, 2.1, -6.5),
  new THREE.Vector3(0.0, 2.2, -7.2),
  new THREE.Vector3(1.8, 2.2, -5.5),
  new THREE.Vector3(3.2, 2.2, -1.5),
  new THREE.Vector3(1.4, 2.2, 1.2),
  new THREE.Vector3(0.8, 1.6, 0.8),
  new THREE.Vector3(0.6, 1.2, 1.0),
  new THREE.Vector3(1.0, 2.0, 2.0),
];

export function initTour({ camera, controls, renderer, registerPreControlsUpdater }) {
  const posCurve = new THREE.CatmullRomCurve3(TOUR_POS_POINTS, true, 'centripetal', 0.5);
  const lookCurve = new THREE.CatmullRomCurve3(TOUR_LOOK_POINTS, true, 'centripetal', 0.5);

  const durationSec = 42;
  const introDuration = 1.4;
  let playing = false;
  let progress = 0;
  let introElapsed = 0;
  const introStartPos = new THREE.Vector3();
  const introStartTarget = new THREE.Vector3();
  const desiredPos = new THREE.Vector3();
  const desiredTarget = new THREE.Vector3();
  const smoothPos = new THREE.Vector3();
  const smoothTarget = new THREE.Vector3();

  const deskBtn = document.getElementById('btn-tour-desk');
  const mobBtn = document.getElementById('btn-tour-mob');

  function syncButtons() {
    [deskBtn, mobBtn].forEach((b) => {
      if (!b) return;
      b.classList.toggle('active', playing);
      b.setAttribute('aria-pressed', String(playing));
      const label = b.querySelector('.btn-label') || b;
      label.textContent = playing ? 'Stop Tour' : 'Play Tour';
    });
  }

  function setPlaying(on) {
    const next = Boolean(on);
    if (next === playing) return;
    playing = next;
    if (playing) {
      progress = 0;
      introElapsed = 0;
      introStartPos.copy(camera.position);
      introStartTarget.copy(controls.target);
      smoothPos.copy(camera.position);
      smoothTarget.copy(controls.target);
      // Close any open popovers / mobile sheet so tour plays unobstructed
      window.dispatchEvent(new CustomEvent('walawwa:popover', { detail: null }));
    } else {
      controls.update();
    }
    syncButtons();
  }

  deskBtn?.addEventListener('click', () => setPlaying(!playing));
  mobBtn?.addEventListener('click', () => setPlaying(!playing));

  // Yield immediately & cleanly on user input (pointer drag, scroll, WASD, or preset click)
  const dom = renderer?.domElement;
  if (dom) {
    dom.addEventListener('pointerdown', () => { if (playing) setPlaying(false); });
    dom.addEventListener('wheel', () => { if (playing) setPlaying(false); }, { passive: true });
  }
  document.querySelectorAll('.dock-btn[data-preset]').forEach((db) => {
    db.addEventListener('click', () => { if (playing) setPlaying(false); });
  });
  window.addEventListener('keydown', (e) => {
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      if (playing) setPlaying(false);
    }
  });

  // Pre-controls updater: runs BEFORE controls.update() and returns `true` to skip OrbitControls damping during tour
  registerPreControlsUpdater((dt) => {
    if (!playing) return false;

    const clampedDt = Math.min(dt, 0.05);
    if (introElapsed < introDuration) {
      introElapsed += clampedDt;
      const t = Math.min(1, introElapsed / introDuration);
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      posCurve.getPoint(0, desiredPos);
      lookCurve.getPoint(0, desiredTarget);
      smoothPos.lerpVectors(introStartPos, desiredPos, e);
      smoothTarget.lerpVectors(introStartTarget, desiredTarget, e);
    } else {
      progress = (progress + clampedDt / durationSec) % 1;
      // Unified curve parameter `u` guarantees position & look-at never drift apart
      posCurve.getPoint(progress, desiredPos);
      lookCurve.getPoint(progress, desiredTarget);
      const alpha = 1 - Math.exp(-5.5 * clampedDt);
      smoothPos.lerp(desiredPos, alpha);
      smoothTarget.lerp(desiredTarget, alpha);
    }

    camera.position.copy(smoothPos);
    controls.target.copy(smoothTarget);
    camera.lookAt(smoothTarget);
    return true; // Tell main loop to bypass OrbitControls.update() while touring
  });

  const api = {
    setPlaying,
    toggle: () => setPlaying(!playing),
    isPlaying: () => playing,
  };
  window.__walawwaTour = api;
  return api;
}
