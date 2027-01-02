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

export function initTools({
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
  getVehiclesVisible,
}) {
  const walk = createWalkMode({ camera, controls, getTerrainHeight, registerFeatureUpdater, flyTo });
  const measure = createMeasureTool({ scene, camera, renderer, house, terrain });
  const share = createShareHelper({ camera, controls });

  share.restoreFromHash();

  let popoverOpen = false;
  const toggleBtn = document.getElementById('btn-tools-desk');

  const popover = document.createElement('div');
  popover.id = 'tools-popover';
  popover.className = 'glass-panel tools-popover hud-collapsible';
  popover.setAttribute('role', 'region');
  popover.setAttribute('aria-label', 'Exploration and scene tools');
  popover.innerHTML = `
    <div class="tools-label">Explore & Scene</div>
    <button type="button" class="tools-item" data-tool="walk" aria-pressed="false">
      <span>Walk Mode</span><span class="tools-item-meta">Eye level</span>
    </button>
    <button type="button" class="tools-item" data-tool="measure" aria-pressed="false">
      <span>Measure Ruler</span><span class="tools-item-meta">m · ft</span>
    </button>
    <button type="button" class="tools-item active" data-tool="vehicles" aria-pressed="true">
      <span>Vehicles</span><span class="tools-item-meta" data-role="veh-meta">Shown</span>
    </button>
    <button type="button" class="tools-item" data-tool="quality">
      <span>Quality</span><span class="tools-item-meta" data-role="qual-meta">Auto</span>
    </button>
    <div class="tools-label">Share & Help</div>
    <button type="button" class="tools-item" data-tool="snapshot">
      <span>Postcard Photo</span><span class="tools-item-meta">PNG · P</span>
    </button>
    <button type="button" class="tools-item" data-tool="share">
      <span>Copy View Link</span><span class="tools-item-meta">URL</span>
    </button>
    <button type="button" class="tools-item" data-tool="shortcuts">
      <span>Keyboard Shortcuts</span><span class="tools-item-meta">?</span>
    </button>
  `;
  document.body.appendChild(popover);

  function setOpen(open) {
    popoverOpen = Boolean(open);
    popover.classList.toggle('open', popoverOpen);
    if (toggleBtn) {
      toggleBtn.classList.toggle('active', popoverOpen);
      toggleBtn.setAttribute('aria-expanded', String(popoverOpen));
    }
  }

  if (toggleBtn) {
    toggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const next = !popoverOpen;
      if (next) window.dispatchEvent(new CustomEvent('walawwa:popover', { detail: 'tools' }));
      setOpen(next);
    });
  }

  window.addEventListener('walawwa:popover', (e) => {
    if (e.detail !== 'tools' && popoverOpen) setOpen(false);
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

  function syncWalkButtons() {
    const on = walk.isActive();
    document.querySelectorAll('[data-tool="walk"]').forEach((b) => {
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    });
  }

  function syncMeasureButtons() {
    const on = measure.isActive();
    document.querySelectorAll('[data-tool="measure"]').forEach((b) => {
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    });
  }

  function syncVehicleButtons(visible) {
    document.querySelectorAll('[data-tool="vehicles"]').forEach((b) => {
      b.classList.toggle('active', visible);
      b.setAttribute('aria-pressed', String(visible));
      const meta = b.querySelector('[data-role="veh-meta"]');
      if (meta) meta.textContent = visible ? 'Shown' : 'Hidden';
    });
  }

  function syncQualityButtons(mode) {
    const label = mode.charAt(0).toUpperCase() + mode.slice(1);
    document.querySelectorAll('[data-tool="quality"]').forEach((b) => {
      b.classList.toggle('active', mode !== 'auto');
      const meta = b.querySelector('[data-role="qual-meta"]');
      if (meta) meta.textContent = label;
    });
  }

  // Bind both desktop popover items AND mobile sheet items cleanly by data-tool
  function bindToolAction(sel, handler) {
    document.querySelectorAll(sel).forEach((el) => el.addEventListener('click', handler));
  }

  bindToolAction('[data-tool="walk"]', () => {
    const on = walk.toggle();
    syncWalkButtons();
    setOpen(false);
    window.dispatchEvent(new CustomEvent('walawwa:popover', { detail: null }));
    showToast(on ? 'Walk Mode on · Eye level' : 'Orbit Mode restored');
  });

  bindToolAction('[data-tool="measure"]', () => {
    measure.toggle();
    syncMeasureButtons();
    setOpen(false);
    window.dispatchEvent(new CustomEvent('walawwa:popover', { detail: null }));
  });

  bindToolAction('[data-tool="vehicles"]', () => {
    if (typeof toggleVehicles === 'function') {
      const vis = toggleVehicles();
      syncVehicleButtons(vis);
    }
  });

  bindToolAction('[data-tool="quality"]', () => {
    const next = window.__walawwaQuality?.cycle?.();
    if (next) syncQualityButtons(next);
  });

  bindToolAction('[data-tool="snapshot"]', () => {
    setOpen(false);
    window.dispatchEvent(new CustomEvent('walawwa:popover', { detail: null }));
    takePostcardSnapshot({ renderer, scene, camera, onDone: () => showToast('Postcard PNG saved') });
  });

  bindToolAction('[data-tool="share"]', async () => {
    await share.copyShareUrl();
    setOpen(false);
    window.dispatchEvent(new CustomEvent('walawwa:popover', { detail: null }));
    showToast('View link copied');
  });

  bindToolAction('[data-tool="shortcuts"]', () => {
    setOpen(false);
    window.__walawwaShortcuts?.toggle?.();
  });

  window.addEventListener('walawwa:quality', (e) => {
    if (e.detail?.mode) syncQualityButtons(e.detail.mode);
  });

  // Initial state sync
  if (typeof getVehiclesVisible === 'function') syncVehicleButtons(getVehiclesVisible());
  if (window.__walawwaQuality?.getMode) syncQualityButtons(window.__walawwaQuality.getMode());

  const api = {
    setOpen,
    setWalkMode: (on) => {
      walk.setActive(on);
      syncWalkButtons();
    },
    setMeasureActive: (on) => {
      measure.setActive(on);
      syncMeasureButtons();
    },
    copyShareUrl: share.copyShareUrl,
  };
  window.__walawwaTools = api;
  return api;
}
