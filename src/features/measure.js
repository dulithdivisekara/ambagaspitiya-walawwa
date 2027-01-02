import * as THREE from 'three';

/**
 * 2-point Raycaster 3D architectural measurement ruler (meters & feet)
 */
export function createMeasureTool({ scene, camera, renderer, house, terrain }) {
  const group = new THREE.Group();
  group.name = 'MeasureTool';
  scene.add(group);

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const markerGeo = new THREE.SphereGeometry(0.11, 14, 12);
  const markerMat = new THREE.MeshBasicMaterial({ color: 0xa64a2d, depthTest: false });
  const lineMat = new THREE.LineBasicMaterial({ color: 0xe2a246, depthTest: false });

  let active = false;
  let points = [];
  let meshes = [];
  let line = null;
  let downPos = null;

  const hud = document.createElement('div');
  hud.className = 'glass-panel measure-hud';
  hud.hidden = true;
  hud.innerHTML = `
    <span class="measure-value" id="measure-value">Click 2 points to measure</span>
    <button type="button" class="measure-btn" id="measure-clear">Clear</button>
    <button type="button" class="measure-btn" id="measure-done">Done</button>
  `;
  document.body.appendChild(hud);
  const valEl = hud.querySelector('#measure-value');

  function clearGeometry() {
    meshes.forEach((m) => group.remove(m));
    meshes = [];
    if (line) {
      line.geometry.dispose();
      group.remove(line);
      line = null;
    }
    points = [];
    valEl.textContent = 'Click 2 points to measure';
  }

  function addPoint(pt) {
    if (points.length >= 2) clearGeometry();
    const p = pt.clone ? pt.clone() : new THREE.Vector3(...pt);
    points.push(p);
    const m = new THREE.Mesh(markerGeo, markerMat);
    m.renderOrder = 999;
    m.position.copy(p);
    group.add(m);
    meshes.push(m);

    if (points.length === 1) {
      valEl.textContent = 'Click second point';
    } else if (points.length === 2) {
      const geo = new THREE.BufferGeometry().setFromPoints(points);
      line = new THREE.Line(geo, lineMat);
      line.renderOrder = 998;
      group.add(line);
      const meters = points[0].distanceTo(points[1]);
      const feet = meters * 3.28084;
      valEl.textContent = `${meters.toFixed(2)} m · ${feet.toFixed(1)} ft`;
    }
  }

  function setActive(on) {
    active = Boolean(on);
    hud.hidden = !active;
    renderer.domElement.style.cursor = active ? 'crosshair' : '';
    if (!active) clearGeometry();
  }

  renderer.domElement.addEventListener('pointerdown', (e) => {
    if (!active) return;
    downPos = { x: e.clientX, y: e.clientY };
  });

  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!active || !downPos) return;
    const moved = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
    downPos = null;
    if (moved > 6) return; // Ignore orbit drags

    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const targets = [house, terrain].filter(Boolean);
    const hits = raycaster.intersectObjects(targets, true);
    if (hits.length > 0) {
      addPoint(hits[0].point);
    }
  });

  hud.querySelector('#measure-clear').addEventListener('click', clearGeometry);
  hud.querySelector('#measure-done').addEventListener('click', () => setActive(false));
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && active) setActive(false);
  });

  const api = {
    setActive,
    toggle: () => {
      setActive(!active);
      return active;
    },
    isActive: () => active,
    clear: clearGeometry,
    measureDemoPoints: (p1, p2) => {
      clearGeometry();
      addPoint(p1);
      addPoint(p2);
    },
  };
  window.__walawwaMeasure = api;
  return api;
}
