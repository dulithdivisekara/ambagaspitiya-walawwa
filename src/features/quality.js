import './audio-quality.css';

const MODES = ['auto', 'eco', 'high'];
const LABELS = { auto: 'Quality: Auto', eco: 'Quality: Eco', high: 'Quality: High' };
const STORAGE_KEY = 'walawwa_quality_mode';

export function initQuality({ renderer, sunLight, isMobile, registerFeatureUpdater }) {
  const dock = document.getElementById('feature-dock');
  let mode = 'auto';
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (MODES.includes(saved)) mode = saved;
  } catch {}

  const btn = document.createElement('button');
  btn.id = 'btn-quality';
  btn.type = 'button';
  btn.className = 'glass-panel feature-pill';
  btn.title = 'Cycle graphics quality (Auto / Eco / High)';
  if (dock) dock.appendChild(btn);

  // Optional FPS & draw-call badge (toggled by F key, hidden by default)
  const badge = document.createElement('div');
  badge.className = 'glass-panel fps-badge';
  badge.hidden = true;
  badge.textContent = '-- fps';
  document.body.appendChild(badge);

  function applyMode(next) {
    mode = MODES.includes(next) ? next : 'auto';
    btn.textContent = LABELS[mode];
    btn.classList.toggle('active', mode !== 'auto');
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch {}

    let dpr = Math.min(window.devicePixelRatio, isMobile ? 1.25 : 1.5);
    let shadowsOn = true;
    let density = 1.0;

    if (mode === 'eco') {
      dpr = 1.0;
      shadowsOn = false;
      density = 0.45;
    } else if (mode === 'high') {
      dpr = Math.min(window.devicePixelRatio, 1.5);
      shadowsOn = true;
      density = 1.0;
    }

    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = shadowsOn;
    if (sunLight) sunLight.castShadow = shadowsOn;
    window.__walawwaClimate?.setDensityScale?.(density);
  }

  btn.addEventListener('click', () => {
    const idx = MODES.indexOf(mode);
    applyMode(MODES[(idx + 1) % MODES.length]);
  });

  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.key.toLowerCase() === 'f') {
      badge.hidden = !badge.hidden;
    }
  });

  let frames = 0;
  let accum = 0;
  registerFeatureUpdater((dt) => {
    if (badge.hidden) return;
    frames++;
    accum += dt;
    if (accum >= 0.5) {
      const fps = Math.round(frames / accum);
      const calls = renderer.info?.render?.calls ?? 0;
      badge.textContent = `${fps} fps · ${calls} draws`;
      frames = 0;
      accum = 0;
    }
  });

  applyMode(mode);

  const api = { setMode: applyMode, getMode: () => mode };
  window.__walawwaQuality = api;
  return api;
}
