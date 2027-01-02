import * as THREE from 'three';
import './story.css';

const HERITAGE_HOTSPOTS = [
  {
    id: 'isthoppuwa',
    si: 'ඉස්තෝප්පුව',
    en: 'Front Veranda',
    anchor: new THREE.Vector3(1.5, 1.95, 4.4),
    camPos: new THREE.Vector3(1.2, 2.25, 10.6),
    target: new THREE.Vector3(1.2, 1.65, 4.0),
    desc: 'Open pillared front veranda with polished cement floor, terracotta-bordered bays, cane lounge chairs (haansi putu), and diamond-lattice privacy screens.',
  },
  {
    id: 'wadimbu',
    si: 'වඩිම්බු',
    en: 'Pierced Eave Valance',
    anchor: new THREE.Vector3(-1.15, 3.02, 5.62),
    camPos: new THREE.Vector3(-0.9, 3.25, 9.8),
    target: new THREE.Vector3(1.5, 3.3, 5.4),
    desc: 'Hand-pierced white timber valance boards trimming the front veranda eaves, portico chevron gable, and North cross-gables in classic Kandyan style.',
  },
  {
    id: 'kotha',
    si: 'කොත',
    en: 'Portico Roof Finial',
    anchor: new THREE.Vector3(1.5, 4.35, 5.52),
    camPos: new THREE.Vector3(4.1, 4.8, 9.2),
    target: new THREE.Vector3(1.5, 4.1, 5.35),
    desc: 'Turned cream timber spire crowning the centered entrance gable peak above the main veranda ridge cap.',
  },
  {
    id: 'ulu',
    si: 'කැලිකට් උළු',
    en: 'Calicut Clay Tile Roof',
    anchor: new THREE.Vector3(-2.4, 4.2, 1.8),
    camPos: new THREE.Vector3(-10.5, 6.2, 8.8),
    target: new THREE.Vector3(-1.4, 3.8, 0.2),
    desc: 'Double-pitched hipped roof laid with traditional terracotta clay tiles and symmetric curved ridge caps (ulu) shielding the limewashed walls from monsoon rain.',
  },
  {
    id: 'pila',
    si: 'පිල',
    en: 'Raised Plinth & Step',
    anchor: new THREE.Vector3(1.5, 0.35, 6.0),
    camPos: new THREE.Vector3(4.2, 1.65, 9.4),
    target: new THREE.Vector3(1.5, 0.3, 5.4),
    desc: 'Dark chocolate-brown perimeter plinth raising the residence above courtyard runoff, approached by the centered semi-circular concrete entry step.',
  },
  {
    id: 'uda-thattuwa',
    si: 'උඩ තට්ටුව',
    en: 'Upper-Story Loft',
    anchor: new THREE.Vector3(0.45, 5.25, 1.4),
    camPos: new THREE.Vector3(5.6, 6.3, 9.8),
    target: new THREE.Vector3(1.2, 4.9, 0.4),
    desc: 'Elevated central loft room crowned by its own 4-sided hipped tile roof with shuttered timber windows facing East and West.',
  },
  {
    id: 'lamps',
    si: 'විශේෂ පහන්',
    en: 'Coach-Lantern Sconces',
    anchor: new THREE.Vector3(-5.55, 2.38, -0.15),
    camPos: new THREE.Vector3(-7.45, 2.48, 0.85),
    target: new THREE.Vector3(-5.42, 2.38, -0.15),
    desc: 'Cast-aluminum hexagonal wall lanterns with curved glass bells and warm tungsten glow illuminating the white limewashed facade at dusk and night.',
  },
  {
    id: 'milepost',
    si: '10 km. සලකුණ',
    en: 'B242 Gate & Milepost',
    anchor: new THREE.Vector3(-0.3, -1.65, 18.7),
    camPos: new THREE.Vector3(-5.8, 1.6, 24.4),
    target: new THREE.Vector3(1.2, -1.5, 18.6),
    desc: 'Traditional whitewashed 10 km. milestone standing beside the road-parallel gate on B242 Kudugala-Wattegama Road leading up the cobblestone driveway.',
  },
];

export function initHotspots({ camera, flyTo, registerFeatureUpdater }) {
  const dock = document.getElementById('feature-dock');
  let active = false;
  let selectedIdx = -1;

  const btn = document.createElement('button');
  btn.id = 'btn-hotspots';
  btn.type = 'button';
  btn.className = 'glass-panel feature-pill';
  btn.textContent = 'Hotspots';
  btn.setAttribute('aria-pressed', 'false');
  btn.title = 'Toggle bilingual heritage hotspots (I)';
  if (dock) dock.appendChild(btn);

  const layer = document.createElement('div');
  layer.className = 'hotspot-layer';
  layer.hidden = true;
  document.body.appendChild(layer);

  const card = document.createElement('div');
  card.className = 'glass-panel hotspot-card';
  card.hidden = true;
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', 'Heritage architectural note');
  card.innerHTML = `
    <div class="hotspot-card-head">
      <div>
        <div class="hotspot-kicker">Heritage Note</div>
        <div class="hotspot-title" id="hs-title"></div>
        <div class="hotspot-sub" id="hs-sub"></div>
      </div>
      <button type="button" class="hotspot-close" aria-label="Close heritage note">x</button>
    </div>
    <p class="hotspot-body" id="hs-body"></p>
    <div class="hotspot-nav">
      <button type="button" class="hotspot-nav-btn" data-dir="-1">Prev</button>
      <span class="hotspot-counter" id="hs-counter"></span>
      <button type="button" class="hotspot-nav-btn" data-dir="1">Next</button>
    </div>
  `;
  document.body.appendChild(card);

  const titleEl = card.querySelector('#hs-title');
  const subEl = card.querySelector('#hs-sub');
  const bodyEl = card.querySelector('#hs-body');
  const counterEl = card.querySelector('#hs-counter');

  const pins = HERITAGE_HOTSPOTS.map((hs, idx) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'hotspot-pin';
    el.textContent = String(idx + 1);
    el.title = `${hs.si} | ${hs.en}`;
    el.setAttribute('aria-label', `${hs.si} | ${hs.en}`);
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      selectHotspot(idx);
    });
    layer.appendChild(el);
    return { hs, el };
  });

  function selectHotspot(idx) {
    if (idx < 0 || idx >= HERITAGE_HOTSPOTS.length) {
      selectedIdx = -1;
      card.hidden = true;
      pins.forEach((p) => p.el.classList.remove('active'));
      return;
    }
    selectedIdx = idx;
    const item = HERITAGE_HOTSPOTS[idx];
    titleEl.textContent = item.si;
    subEl.textContent = item.en;
    bodyEl.textContent = item.desc;
    counterEl.textContent = `${idx + 1} / ${HERITAGE_HOTSPOTS.length}`;
    card.hidden = false;
    pins.forEach((p, i) => p.el.classList.toggle('active', i === idx));
    flyTo(item.camPos, item.target, false);
  }

  function setActive(on) {
    active = Boolean(on);
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
    layer.hidden = !active;
    if (!active) selectHotspot(-1);
  }

  btn.addEventListener('click', () => setActive(!active));
  card.querySelector('.hotspot-close').addEventListener('click', () => selectHotspot(-1));
  card.querySelectorAll('.hotspot-nav-btn').forEach((nb) => {
    nb.addEventListener('click', () => {
      const dir = parseInt(nb.dataset.dir, 10);
      const next = (selectedIdx + dir + HERITAGE_HOTSPOTS.length) % HERITAGE_HOTSPOTS.length;
      selectHotspot(next);
    });
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && selectedIdx >= 0) selectHotspot(-1);
  });

  const proj = new THREE.Vector3();
  registerFeatureUpdater(() => {
    if (!active) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    for (let i = 0; i < pins.length; i++) {
      const { hs, el } = pins[i];
      proj.copy(hs.anchor).project(camera);
      const inFront = proj.z >= -1 && proj.z <= 1;
      const onScreen = proj.x >= -1.05 && proj.x <= 1.05 && proj.y >= -1.05 && proj.y <= 1.05;
      if (!inFront || !onScreen) {
        el.style.visibility = 'hidden';
      } else {
        el.style.visibility = 'visible';
        el.style.left = `${(proj.x * 0.5 + 0.5) * w}px`;
        el.style.top = `${(-proj.y * 0.5 + 0.5) * h}px`;
      }
    }
  });

  const api = {
    setActive,
    toggle: () => setActive(!active),
    select: selectHotspot,
    isActive: () => active,
  };
  window.__walawwaHotspots = api;
  return api;
}
