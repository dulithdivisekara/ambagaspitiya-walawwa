import { createWalkMode } from './walk.js';
import { createMeasureTool } from './measure.js';
import { takePostcardSnapshot } from './snapshot.js';
import { createShareHelper } from './share.js';
import './tools.css';

function showToast(msg) {
  let el = document.querySelector('.walawwa-toast');
  if (!el) {
    el = document.createElement('div');
    el.className = 'walawwa-toast';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove('show'), 2200);
}

export function initTools({ scene, camera, renderer, controls, house, terrain, getTerrainHeight, registerFeatureUpdater, flyTo }) {
  const dock = document.getElementById('feature-dock');
  const walk = createWalkMode({ camera, controls, getTerrainHeight, registerFeatureUpdater, flyTo });
  const measure = createMeasureTool({ scene, camera, renderer, house, terrain });
  const share = createShareHelper({ camera, controls });

  // Restore deep-linked view if present
  share.restoreFromHash();

  let popoverOpen = false;
  const toggleBtn = document.createElement('button');
  toggleBtn.id = 'btn-tools';
  toggleBtn.type = 'button';
  toggleBtn.className = 'glass-panel feature-pill';
  toggleBtn.textContent = 'Tools';
  toggleBtn.setAttribute('aria-expanded', 'false');
  toggleBtn.setAttribute('aria-controls', 'tools-popover');
  if (dock) dock.appendChild(toggleBtn);

  const popover = document.createElement('div');
  popover.id = 'tools-popover';
  popover.className = 'glass-panel tools-popover hud-collapsible';
  popover.setAttribute('role', 'region');
  popover.setAttribute('aria-label', 'Exploration tools');
  popover.innerHTML = `
    <div class="tools-label">Exploration & Sharing</div>
    <button type="button" class="tools-item" id="tool-walk" aria-pressed="false">
      <span>Walk Mode</span><span class="tools-item-meta">Eye level</span>
    </button>
    <button type="button" class="tools-item" id="tool-measure" aria-pressed="false">
      <span>Measure Ruler</span><span class="tools-item-meta">m · ft</span>
    </button>
    <button type="button" class="tools-item" id="tool-snapshot">
      <span>Postcard Photo</span><span class="tools-item-meta">PNG</span>
    </button>
    <button type="button" class="tools-item" id="tool-share">
      <span>Copy View Link</span><span class="tools-item-meta">URL</span>
    </button>
  `;
  document.body.appendChild(popover);

  const walkBtn = popover.querySelector('#tool-walk');
  const measureBtn = popover.querySelector('#tool-measure');

  const setOpen = (open) => {
    popoverOpen = Boolean(open);
    popover.classList.toggle('open', popoverOpen);
    toggleBtn.classList.toggle('active', popoverOpen);
    toggleBtn.setAttribute('aria-expanded', String(popoverOpen));
  };

  toggleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    setOpen(!popoverOpen);
  });

  renderer.domElement.addEventListener('pointerdown', () => {
    if (popoverOpen) setOpen(false);
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && popoverOpen) setOpen(false);
    if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 'p') {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      takePostcardSnapshot({ renderer, scene, camera, onDone: () => showToast('Postcard saved') });
    }
  });

  walkBtn.addEventListener('click', () => {
    const on = walk.toggle();
    walkBtn.classList.toggle('active', on);
    walkBtn.setAttribute('aria-pressed', String(on));
    setOpen(false);
    showToast(on ? 'Walk Mode on · Eye level' : 'Orbit Mode restored');
  });

  measureBtn.addEventListener('click', () => {
    const on = measure.toggle();
    measureBtn.classList.toggle('active', on);
    measureBtn.setAttribute('aria-pressed', String(on));
    setOpen(false);
  });

  popover.querySelector('#tool-snapshot').addEventListener('click', () => {
    setOpen(false);
    takePostcardSnapshot({ renderer, scene, camera, onDone: () => showToast('Postcard PNG saved') });
  });

  popover.querySelector('#tool-share').addEventListener('click', async () => {
    await share.copyShareUrl();
    setOpen(false);
    showToast('View link copied');
  });

  const api = {
    setWalkMode: (on) => {
      walk.setActive(on);
      walkBtn.classList.toggle('active', walk.isActive());
      walkBtn.setAttribute('aria-pressed', String(walk.isActive()));
    },
    setMeasureActive: (on) => {
      measure.setActive(on);
      measureBtn.classList.toggle('active', measure.isActive());
      measureBtn.setAttribute('aria-pressed', String(measure.isActive()));
    },
    copyShareUrl: share.copyShareUrl,
  };
  window.__walawwaTools = api;
  return api;
}
