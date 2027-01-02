import './audio-quality.css';

/**
 * Pure Web Audio API procedural Kandyan ambient soundscape (zero downloads, muted by default).
 * Adapts dynamically to `walawwa:climate` events:
 * - Day Clear/Mist: gentle low-passed breeze + occasional soft synthesized bird calls
 * - Night: warm soft Kandyan cricket/cicada shimmer
 * - Monsoon Rain: layered filtered rain patter on clay tiles + soft distant rumble
 */
export function initAudio() {
  const dock = document.getElementById('feature-dock');
  const btn = document.createElement('button');
  btn.id = 'btn-sound';
  btn.type = 'button';
  btn.className = 'glass-panel feature-pill';
  btn.textContent = 'Sound: Off';
  btn.setAttribute('aria-pressed', 'false');
  btn.title = 'Toggle procedural Kandyan ambient soundscape';
  if (dock) dock.appendChild(btn);

  let enabled = false;
  let ctx = null;
  let masterGain = null;
  let rainGain = null;
  let breezeGain = null;
  let cricketGain = null;
  let birdTimer = null;
  let thunderTimer = null;
  let climateState = { hour: 11.5, weather: 'clear', isNight: false };

  function createNoiseBuffer(audioCtx, type = 'pink') {
    const len = audioCtx.sampleRate * 3;
    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, lastOut = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      if (type === 'brown') {
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = lastOut * 2.5;
      } else {
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.12) * 0.65;
      }
    }
    return buf;
  }

  function ensureContext() {
    if (ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    ctx = new AudioCtx();
    masterGain = ctx.createGain();
    masterGain.gain.value = 0.0;
    masterGain.connect(ctx.destination);

    // Monsoon rain bed (pink noise -> bandpass)
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = createNoiseBuffer(ctx, 'pink');
    rainSrc.loop = true;
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1150;
    rainFilter.Q.value = 0.55;
    rainGain = ctx.createGain();
    rainGain.gain.value = 0;
    rainSrc.connect(rainFilter).connect(rainGain).connect(masterGain);
    rainSrc.start();

    // Soft hill-country breeze (brown noise -> lowpass)
    const breezeSrc = ctx.createBufferSource();
    breezeSrc.buffer = createNoiseBuffer(ctx, 'brown');
    breezeSrc.loop = true;
    const breezeFilter = ctx.createBiquadFilter();
    breezeFilter.type = 'lowpass';
    breezeFilter.frequency.value = 340;
    breezeGain = ctx.createGain();
    breezeGain.gain.value = 0;
    breezeSrc.connect(breezeFilter).connect(breezeGain).connect(masterGain);
    breezeSrc.start();

    // Night crickets / cicadas shimmer (subtle dual sine AM)
    const cOsc = ctx.createOscillator();
    cOsc.type = 'sine';
    cOsc.frequency.value = 4150;
    const cLfo = ctx.createOscillator();
    cLfo.type = 'sine';
    cLfo.frequency.value = 11;
    const cLfoGain = ctx.createGain();
    cLfoGain.gain.value = 0.012;
    cricketGain = ctx.createGain();
    cricketGain.gain.value = 0;
    const cMod = ctx.createGain();
    cMod.gain.value = 0.015;
    cLfo.connect(cLfoGain).connect(cMod.gain);
    cOsc.connect(cMod).connect(cricketGain).connect(masterGain);
    cOsc.start();
    cLfo.start();
  }

  function chirpBird() {
    if (!enabled || !ctx || document.hidden || climateState.isNight || climateState.weather === 'rain') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    const base = 1750 + Math.random() * 900;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.28, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(base * 0.92, now + 0.19);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.025, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(g).connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  function softThunder() {
    if (!enabled || !ctx || document.hidden || climateState.weather !== 'rain') return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = createNoiseBuffer(ctx, 'brown');
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 120;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 2.8);
    src.connect(lp).connect(g).connect(masterGain);
    src.start(now);
    src.stop(now + 2.9);
  }

  function applyMix() {
    if (!ctx || !masterGain) return;
    const now = ctx.currentTime;
    const isRain = climateState.weather === 'rain';
    const isNight = Boolean(climateState.isNight);

    masterGain.gain.setTargetAtTime(enabled && !document.hidden ? 0.5 : 0.0, now, 0.28);
    rainGain.gain.setTargetAtTime(isRain ? 0.38 : 0.0, now, 0.45);
    breezeGain.gain.setTargetAtTime(isRain ? 0.22 : 0.14, now, 0.5);
    cricketGain.gain.setTargetAtTime(isNight && !isRain ? 0.38 : 0.0, now, 0.5);
  }

  function setEnabled(on) {
    enabled = Boolean(on);
    btn.classList.toggle('active', enabled);
    btn.setAttribute('aria-pressed', String(enabled));
    btn.textContent = enabled ? 'Sound: On' : 'Sound: Off';
    if (enabled) {
      ensureContext();
      if (ctx && ctx.state === 'suspended') ctx.resume();
      clearInterval(birdTimer);
      clearInterval(thunderTimer);
      birdTimer = setInterval(chirpBird, 4600);
      thunderTimer = setInterval(softThunder, 11500);
    } else {
      clearInterval(birdTimer);
      clearInterval(thunderTimer);
    }
    applyMix();
  }

  btn.addEventListener('click', () => setEnabled(!enabled));

  window.addEventListener('walawwa:climate', (e) => {
    if (e.detail) climateState = e.detail;
    applyMix();
  });

  document.addEventListener('visibilitychange', () => {
    applyMix();
    if (ctx && enabled) {
      if (document.hidden && ctx.state === 'running') ctx.suspend();
      else if (!document.hidden && ctx.state === 'suspended') ctx.resume();
    }
  });

  const api = { setEnabled, isEnabled: () => enabled };
  window.__walawwaAudio = api;
  return api;
}
