import './story.css';

const PRESET_KEYS = ['front', 'side', 'north', 'veranda', 'aerial', 'lamp', 'rear'];

export function initShortcuts({ setPreset }) {
  // Make desktop compass card clickable to jump to cardinal views
  const compass = document.querySelector('.compass-card');
  if (compass) {
    const bind = (sel, preset, label) => {
      const el = compass.querySelector(sel);
      if (!el) return;
      el.title = `Jump to ${label}`;
      el.addEventListener('click', () => setPreset(preset));
    };
    bind('.cmp-n', 'north', 'North Gables');
    bind('.cmp-s', 'side', 'South Side');
    bind('.cmp-e', 'front', 'Front Elevation');
    bind('.cmp-w', 'rear', 'Rear Courtyard');
    bind('.cmp-rose', 'aerial', 'Aerial Overview');
  }

  // Add subtle "?" shortcuts trigger on desktop
  const dock = document.getElementById('feature-dock');
  const btn = document.createElement('button');
  btn.id = 'btn-shortcuts';
  btn.type = 'button';
  btn.className = 'glass-panel feature-pill shortcuts-pill';
  btn.textContent = '?';
  btn.title = 'Keyboard shortcuts (?)';
  btn.setAttribute('aria-label', 'Keyboard shortcuts');
  if (dock) dock.appendChild(btn);

  const modal = document.createElement('div');
  modal.id = 'shortcuts-modal';
  modal.className = 'glass-panel shortcuts-modal';
  modal.hidden = true;
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-label', 'Keyboard shortcuts');
  modal.innerHTML = `
    <div class="shortcuts-head">
      <span class="shortcuts-title">Keyboard Shortcuts</span>
      <button type="button" class="hotspot-close" aria-label="Close shortcuts">x</button>
    </div>
    <div class="shortcuts-list">
      <span class="shortcuts-key">1 - 7</span><span>Camera presets</span>
      <span class="shortcuts-key">WASD</span><span>Move freely around site</span>
      <span class="shortcuts-key">Q / E</span><span>Move down / up</span>
      <span class="shortcuts-key">Shift</span><span>Faster movement</span>
      <span class="shortcuts-key">R</span><span>Reset to Front Elevation</span>
      <span class="shortcuts-key">H</span><span>Hide / Show interface</span>
      <span class="shortcuts-key">I</span><span>Toggle heritage hotspots</span>
      <span class="shortcuts-key">T</span><span>Toggle cinematic auto-tour</span>
      <span class="shortcuts-key">?</span><span>Toggle this panel</span>
    </div>
  `;
  document.body.appendChild(modal);

  function setModalOpen(open) {
    modal.hidden = !open;
    btn.classList.toggle('active', open);
  }

  btn.addEventListener('click', () => setModalOpen(modal.hidden));
  modal.querySelector('.hotspot-close').addEventListener('click', () => setModalOpen(false));

  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable) return;

    if (e.key === '?') {
      e.preventDefault();
      setModalOpen(modal.hidden);
      return;
    }
    if (e.key === 'Escape' && !modal.hidden) {
      setModalOpen(false);
      return;
    }
    const idx = parseInt(e.key, 10);
    if (idx >= 1 && idx <= PRESET_KEYS.length) {
      setPreset(PRESET_KEYS[idx - 1]);
      return;
    }
    const lower = e.key.toLowerCase();
    if (lower === 'r') setPreset('front');
    else if (lower === 'h') document.getElementById('btn-toggle-ui')?.click();
    else if (lower === 'i') window.__walawwaHotspots?.toggle?.();
    else if (lower === 't') window.__walawwaTour?.toggle?.();
  });

  return { setModalOpen };
}
