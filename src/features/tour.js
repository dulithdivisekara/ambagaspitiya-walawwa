import * as THREE from 'three';

const TOUR_POS_POINTS = [
  new THREE.Vector3(-6.2, 2.5, 24.5),   // B242 approach & gate
  new THREE.Vector3(1.2, 2.4, 15.6),    // Climbing driveway
  new THREE.Vector3(1.2, 2.6, 10.2),    // Front veranda close-up
  new THREE.Vector3(-12.5, 3.8, 7.0),   // South-East 3/4 diagonal
  new THREE.Vector3(-14.2, 3.4, -2.5),  // South elevation
  new THREE.Vector3(-6.0, 4.6, -15.4),  // Rear courtyard West
  new THREE.Vector3(7.2, 4.4, -15.0),   // Rear-North corner
  new THREE.Vector3(14.8, 4.3, -1.6),   // North twin gables
  new THREE.Vector3(11.6, 6.2, 12.6),   // North-East 3/4
  new THREE.Vector3(-14.5, 19.5, 24.5), // High aerial overview
];

const TOUR_LOOK_POINTS = [
  new THREE.Vector3(1.2, -1.0, 18.2),
  new THREE.Vector3(1.2, 2.2, 4.0),
  new THREE.Vector3(1.2, 1.9, 3.6),
  new THREE.Vector3(0.4, 2.2, 0.4),
  new THREE.Vector3(-0.8, 2.0, -1.6),
  new THREE.Vector3(-0.5, 2.0, -6.5),
  new THREE.Vector3(-0.5, 2.2, -6.0),
  new THREE.Vector3(4.0, 2.2, -1.6),
  new THREE.Vector3(0.6, 2.2, 0.6),
  new THREE.Vector3(0.8, 0.8, 2.0),
];

export function initTour({ camera, controls, registerFeatureUpdater }) {
  const dock = document.getElementById('feature-dock');
  const posCurve = new THREE.CatmullRomCurve3(TOUR_POS_POINTS, true, 'catmullrom', 0.45);
  const lookCurve = new THREE.CatmullRomCurve3(TOUR_LOOK_POINTS, true, 'catmullrom', 0.45);

  let playing = false;
  let progress = 0;
  const durationSec = 34;

  const btn = document.createElement('button');
  btn.id = 'btn-tour';
  btn.type = 'button';
  btn.className = 'glass-panel feature-pill';
  btn.textContent = 'Play Tour';
  btn.setAttribute('aria-pressed', 'false');
  btn.title = 'Start cinematic exterior flyaround (T)';
  if (dock) dock.appendChild(btn);

  function setPlaying(on) {
    playing = Boolean(on);
    btn.classList.toggle('active', playing);
    btn.setAttribute('aria-pressed', String(playing));
    btn.textContent = playing ? 'Stop Tour' : 'Play Tour';
    if (playing) progress = 0;
  }

  btn.addEventListener('click', () => setPlaying(!playing));

  // Yield immediately on user interaction
  controls.addEventListener('start', () => {
    if (playing) setPlaying(false);
  });
  document.querySelectorAll('.dock-btn[data-preset]').forEach((db) => {
    db.addEventListener('click', () => {
      if (playing) setPlaying(false);
    });
  });
  window.addEventListener('keydown', (e) => {
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      if (playing) setPlaying(false);
    }
  });

  registerFeatureUpdater((dt) => {
    if (!playing) return;
    progress = (progress + dt / durationSec) % 1;
    posCurve.getPointAt(progress, camera.position);
    lookCurve.getPointAt(progress, controls.target);
  });

  const api = {
    setPlaying,
    toggle: () => setPlaying(!playing),
    isPlaying: () => playing,
  };
  window.__walawwaTour = api;
  return api;
}
