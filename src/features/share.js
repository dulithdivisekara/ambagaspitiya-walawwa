/**
 * Encodes & restores camera view + climate state in URL hash (#p=...&t=...&h=...&w=...)
 */
function fmt(n) {
  return Number(n).toFixed(2);
}

function parseVec3(str) {
  if (!str) return null;
  const parts = str.split(',').map(Number);
  if (parts.length !== 3 || parts.some((v) => !Number.isFinite(v))) return null;
  return parts;
}

export function createShareHelper({ camera, controls }) {
  function buildHash() {
    const p = camera.position;
    const t = controls.target;
    const params = new URLSearchParams();
    params.set('p', `${fmt(p.x)},${fmt(p.y)},${fmt(p.z)}`);
    params.set('t', `${fmt(t.x)},${fmt(t.y)},${fmt(t.z)}`);
    const climate = window.__walawwaClimate?.getState?.();
    if (climate) {
      params.set('h', Number(climate.hour).toFixed(2));
      params.set('w', climate.weather);
    }
    return `#${params.toString()}`;
  }

  function restoreFromHash() {
    if (!window.location.hash || window.location.hash.length < 3) return false;
    try {
      const params = new URLSearchParams(window.location.hash.slice(1));
      const pos = parseVec3(params.get('p'));
      const tgt = parseVec3(params.get('t'));
      if (pos && tgt) {
        camera.position.set(pos[0], pos[1], pos[2]);
        controls.target.set(tgt[0], tgt[1], tgt[2]);
        controls.update();
      }
      const h = parseFloat(params.get('h'));
      const w = params.get('w');
      if (window.__walawwaClimate) {
        if (Number.isFinite(h)) window.__walawwaClimate.setTime(h, true);
        if (w) window.__walawwaClimate.setWeather(w);
      }
      return Boolean(pos && tgt);
    } catch {
      return false;
    }
  }

  async function copyShareUrl() {
    const hash = buildHash();
    const url = `${window.location.origin}${window.location.pathname}${hash}`;
    window.history.replaceState(null, '', hash);
    try {
      await navigator.clipboard.writeText(url);
      return url;
    } catch {
      return url;
    }
  }

  const api = { buildHash, restoreFromHash, copyShareUrl };
  window.__walawwaShare = api;
  return api;
}
