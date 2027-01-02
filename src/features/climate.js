import * as THREE from 'three';
import { createWeatherSystem } from '../scene/weather.js';
import './climate.css';

const MODE_HOURS = {
  dawn: 6.1,
  day: 11.5,
  golden: 17.6,
  night: 20.8,
};

const WEATHER_OPTIONS = [
  { id: 'clear', label: 'Clear' },
  { id: 'mist', label: 'Mist · මීදුම' },
  { id: 'rain', label: 'Rain · වර්ෂාව' },
];

const C_DAWN_SUN = new THREE.Color('#ffbd80');
const C_NOON_SUN = new THREE.Color('#fff6e5');
const C_GOLDEN_SUN = new THREE.Color('#ffae63');
const C_NIGHT_SUN = new THREE.Color('#7a9ad6');

const C_DAY_SKY = new THREE.Color('#d6e8f8');
const C_GOLDEN_SKY = new THREE.Color('#f5c08e');
const C_NIGHT_SKY = new THREE.Color('#4a6494');
const C_RAIN_SKY = new THREE.Color('#768594');

const C_DAY_GND = new THREE.Color('#5c5b43');
const C_GOLDEN_GND = new THREE.Color('#604a33');
const C_NIGHT_GND = new THREE.Color('#3d2c22');

const C_DAY_FOG = new THREE.Color('#c9d6dc');
const C_GOLDEN_FOG = new THREE.Color('#d8b490');
const C_NIGHT_FOG = new THREE.Color('#0f1728');
const C_MIST_FOG = new THREE.Color('#d4dee2');
const C_RAIN_FOG = new THREE.Color('#5d6b78');

const _sunCol = new THREE.Color();
const _skyCol = new THREE.Color();
const _gndCol = new THREE.Color();
const _fogCol = new THREE.Color();

function formatClock(hour) {
  const wrapped = ((hour % 24) + 24) % 24;
  const h24 = Math.floor(wrapped);
  const mins = Math.round((wrapped - h24) * 60);
  const adjH = mins === 60 ? (h24 + 1) % 24 : h24;
  const adjM = mins === 60 ? 0 : mins;
  const ampm = adjH >= 12 ? 'PM' : 'AM';
  const h12 = adjH % 12 === 0 ? 12 : adjH % 12;
  return `${h12}:${String(adjM).padStart(2, '0')} ${ampm}`;
}

function buildClimateMarkup(prefix) {
  return `
    <div class="climate-header">
      <span class="climate-label">Time of Day · Kandy</span>
      <span class="climate-clock" data-role="clock">11:30 AM</span>
    </div>
    <input
      id="${prefix}-time-slider"
      class="climate-slider"
      data-role="slider"
      type="range"
      min="5.5"
      max="23.5"
      step="0.05"
      value="11.5"
      aria-label="Time of day slider"
    />
    <div class="climate-row" role="group" aria-label="Time presets">
      <button type="button" class="climate-chip" data-hour="6.1">Dawn</button>
      <button type="button" class="climate-chip active" data-hour="11.5">Day</button>
      <button type="button" class="climate-chip" data-hour="17.6">Golden</button>
      <button type="button" class="climate-chip" data-hour="20.8">Night</button>
    </div>
    <div class="climate-label">Weather · කාලගුණය</div>
    <div class="climate-row" role="group" aria-label="Weather mode">
      ${WEATHER_OPTIONS.map(
        (o) => `<button type="button" class="climate-chip${o.id === 'clear' ? ' active' : ''}" data-weather="${o.id}">${o.label}</button>`
      ).join('')}
    </div>
  `;
}

export function initClimate({
  scene,
  renderer,
  sunLight,
  hemiLight,
  nightSkyDome,
  lamps,
  mats,
  ensureHDR,
  isMobile = false,
  onModeSync,
}) {
  const weatherSys = createWeatherSystem(scene, mats, { isMobile });

  let hour = MODE_HOURS.day;
  let weather = 'clear';
  let baseSunIntensity = 2.4;
  let popoverOpen = false;
  let activeHdrMode = 'day';
  let lastLampMode = 'day';

  const containers = [];
  const toggleBtn = document.getElementById('btn-climate-desk');

  // Desktop Popover (anchored top-right under controls bar)
  const popover = document.createElement('div');
  popover.id = 'climate-popover';
  popover.className = 'glass-panel climate-popover hud-collapsible';
  popover.setAttribute('role', 'region');
  popover.setAttribute('aria-label', 'Climate and time of day');
  popover.innerHTML = `<div class="climate-block">${buildClimateMarkup('desk-climate')}</div>`;
  document.body.appendChild(popover);
  containers.push(popover);

  // Mobile Unified Sheet Slot
  const mobSlot = document.getElementById('mobile-climate-slot');
  if (mobSlot) {
    const mobBlock = document.createElement('div');
    mobBlock.className = 'climate-block';
    mobBlock.innerHTML = buildClimateMarkup('mob-climate');
    mobSlot.appendChild(mobBlock);
    containers.push(mobBlock);
  }

  function setOpen(open) {
    popoverOpen = Boolean(open);
    popover.classList.toggle('open', popoverOpen);
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-expanded', String(popoverOpen));
      toggleBtn.classList.toggle('active', popoverOpen);
    }
  }

  if (toggleBtn) {
    toggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const next = !popoverOpen;
      if (next) window.dispatchEvent(new CustomEvent('walawwa:popover', { detail: 'climate' }));
      setOpen(next);
    });
  }

  window.addEventListener('walawwa:popover', (e) => {
    if (e.detail !== 'climate' && popoverOpen) setOpen(false);
  });

  const wrap = document.getElementById('canvas-wrap');
  if (wrap) {
    wrap.addEventListener('pointerdown', () => {
      if (popoverOpen) setOpen(false);
    });
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && popoverOpen) setOpen(false);
  });

  containers.forEach((c) => {
    const sl = c.querySelector('[data-role="slider"]');
    if (sl) {
      sl.addEventListener('input', () => setTime(parseFloat(sl.value)));
    }
    c.querySelectorAll('[data-hour]').forEach((btn) => {
      btn.addEventListener('click', () => setTime(parseFloat(btn.dataset.hour)));
    });
    c.querySelectorAll('[data-weather]').forEach((btn) => {
      btn.addEventListener('click', () => setWeather(btn.dataset.weather));
    });
  });

  function updateUI() {
    const formatted = formatClock(hour);
    containers.forEach((c) => {
      const clock = c.querySelector('[data-role="clock"]');
      if (clock) clock.textContent = formatted;
      const sl = c.querySelector('[data-role="slider"]');
      if (sl && Math.abs(parseFloat(sl.value) - hour) > 0.02) sl.value = String(hour);
      c.querySelectorAll('[data-hour]').forEach((b) => {
        b.classList.toggle('active', Math.abs(hour - parseFloat(b.dataset.hour)) < 0.85);
      });
      c.querySelectorAll('[data-weather]').forEach((b) => {
        b.classList.toggle('active', b.dataset.weather === weather);
      });
    });
  }

  function emit() {
    const isNight = hour >= 18.6 || hour < 5.75;
    window.dispatchEvent(new CustomEvent('walawwa:climate', { detail: { hour, weather, isNight } }));
  }

  function applyAtmosphere(instant = false) {
    const dayProgress = THREE.MathUtils.clamp((hour - 5.75) / 12.5, 0, 1);
    const isNight = hour >= 18.6 || hour < 5.75;
    const goldenFactor = Math.max(
      THREE.MathUtils.smoothstep(hour, 15.8, 17.6) * (1 - THREE.MathUtils.smoothstep(hour, 18.0, 19.2)),
      THREE.MathUtils.smoothstep(hour, 5.5, 6.2) * (1 - THREE.MathUtils.smoothstep(hour, 6.9, 8.2))
    );
    const nightFactor =
      hour >= 17.7
        ? THREE.MathUtils.smoothstep(hour, 17.7, 19.2)
        : hour < 6.4
          ? 1 - THREE.MathUtils.smoothstep(hour, 5.5, 6.4)
          : 0;

    weatherSys.setNightFactor(nightFactor);

    if (isNight) {
      sunLight.position.set(-12, 18, 12);
    } else if (Math.abs(hour - MODE_HOURS.golden) < 0.35) {
      sunLight.position.set(-18, 7.5, 16);
    } else if (Math.abs(hour - MODE_HOURS.day) < 0.6) {
      sunLight.position.set(14, 20, 16);
    } else {
      const ang = dayProgress * Math.PI;
      sunLight.position.set(Math.sin(ang * 0.7) * 14 - 4, Math.max(4.5, Math.sin(ang) * 22), Math.cos(ang) * 20);
    }

    if (hour < 8.0) {
      _sunCol.copy(C_DAWN_SUN).lerp(C_NOON_SUN, THREE.MathUtils.clamp((hour - 5.75) / 2.25, 0, 1));
    } else if (hour > 15.5) {
      _sunCol.copy(C_NOON_SUN).lerp(C_GOLDEN_SUN, THREE.MathUtils.clamp((hour - 15.5) / 2.2, 0, 1));
    } else {
      _sunCol.copy(C_NOON_SUN);
    }
    _sunCol.lerp(C_NIGHT_SUN, nightFactor);

    _skyCol.copy(C_DAY_SKY).lerp(C_GOLDEN_SKY, goldenFactor).lerp(C_NIGHT_SKY, nightFactor);
    _gndCol.copy(C_DAY_GND).lerp(C_GOLDEN_GND, goldenFactor).lerp(C_NIGHT_GND, nightFactor);
    _fogCol.copy(C_DAY_FOG).lerp(C_GOLDEN_FOG, goldenFactor).lerp(C_NIGHT_FOG, nightFactor);

    baseSunIntensity = THREE.MathUtils.lerp(2.4, 2.65, goldenFactor) * (1 - nightFactor) + 0.96 * nightFactor;
    let hemiIntensity = THREE.MathUtils.lerp(0.85, 0.68, goldenFactor) * (1 - nightFactor) + 0.82 * nightFactor;
    let fogDensity = THREE.MathUtils.lerp(0.0115, 0.0125, goldenFactor) * (1 - nightFactor) + 0.0125 * nightFactor;
    let exposure = THREE.MathUtils.lerp(1.02, 1.0, goldenFactor) * (1 - nightFactor) + 1.16 * nightFactor;
    let envIntensity = THREE.MathUtils.lerp(0.85, 0.72, goldenFactor);

    if (weather === 'mist') {
      _fogCol.lerp(C_MIST_FOG, isNight ? 0.25 : 0.72);
      fogDensity = Math.max(fogDensity, isNight ? 0.022 : 0.028);
      baseSunIntensity *= 0.82;
      hemiIntensity *= 1.06;
    } else if (weather === 'rain') {
      _skyCol.lerp(C_RAIN_SKY, isNight ? 0.35 : 0.75);
      _fogCol.lerp(C_RAIN_FOG, isNight ? 0.35 : 0.82);
      fogDensity = Math.max(fogDensity, isNight ? 0.024 : 0.029);
      baseSunIntensity *= 0.42;
      hemiIntensity *= 0.88;
      exposure *= 0.94;
      envIntensity *= 0.55;
    }

    sunLight.color.copy(_sunCol);
    sunLight.intensity = baseSunIntensity;
    hemiLight.color.copy(_skyCol);
    hemiLight.groundColor.copy(_gndCol);
    hemiLight.intensity = hemiIntensity;
    scene.fog.color.copy(_fogCol);
    scene.fog.density = fogDensity;
    renderer.toneMappingExposure = exposure;
    scene.environmentIntensity = envIntensity;

    const lampMode = nightFactor > 0.55 ? 'night' : goldenFactor > 0.3 || weather === 'rain' ? 'golden' : 'day';
    if (lampMode !== lastLampMode) {
      lastLampMode = lampMode;
      lamps.updateLightingMode(lampMode);
    }

    const topMode = nightFactor > 0.55 ? 'night' : goldenFactor > 0.38 ? 'golden' : 'day';
    if (topMode !== activeHdrMode || instant) {
      activeHdrMode = topMode;
      if (typeof onModeSync === 'function') onModeSync(topMode);
    }

    if (topMode === 'night') {
      nightSkyDome.visible = true;
      scene.background = new THREE.Color(weather === 'rain' ? '#09101c' : '#0c1324');
      scene.environment = null;
    } else {
      nightSkyDome.visible = false;
      if (weather === 'rain') {
        scene.background = _fogCol.clone();
      } else if (!scene.background || scene.background.isColor) {
        scene.background = new THREE.Color(topMode === 'golden' ? '#d8b490' : '#c8d8e6');
      }
      if (typeof ensureHDR === 'function') {
        ensureHDR(topMode).then((hdr) => {
          if (hdr && activeHdrMode === topMode) {
            scene.environment = hdr;
            if (weather !== 'rain') scene.background = hdr;
          }
        });
      }
    }

    updateUI();
    emit();
  }

  function setTime(newHour, instant = false) {
    hour = THREE.MathUtils.clamp(Number(newHour), 5.5, 23.5);
    applyAtmosphere(instant);
  }

  function setPresetMode(mode, instant = false) {
    hour = MODE_HOURS[mode] ?? MODE_HOURS.day;
    applyAtmosphere(instant);
  }

  function setWeather(mode) {
    weather = mode === 'mist' || mode === 'rain' ? mode : 'clear';
    weatherSys.setWeather(weather);
    applyAtmosphere(false);
  }

  function update(dt, elapsed, cameraPos) {
    const res = weatherSys.update(dt, elapsed, cameraPos);
    if (res.lightningPulse > 0.01) {
      sunLight.intensity = baseSunIntensity + res.lightningPulse * 2.2;
    } else if (weather === 'rain') {
      sunLight.intensity = baseSunIntensity;
    }
  }

  applyAtmosphere(true);

  const api = {
    setTime,
    setPresetMode,
    setWeather,
    setOpen,
    setDensityScale: (s) => weatherSys.setDensityScale(s),
    update,
    getState: () => ({ hour, weather, mode: activeHdrMode }),
  };

  window.__walawwaClimate = api;
  return api;
}
