import * as THREE from 'three';

function createSoftMistTexture() {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  g.addColorStop(0.0, 'rgba(232, 238, 240, 0.52)');
  g.addColorStop(0.45, 'rgba(220, 229, 232, 0.24)');
  g.addColorStop(1.0, 'rgba(210, 220, 225, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Lightweight GPU-driven Sri Lankan hill-country weather system:
 * - Clear: dry surfaces, crisp atmosphere
 * - Mist (මීදුම): drifting soft low-lying wisps across yard & driveway banks
 * - Monsoon Rain (වර්ෂාව): single-draw-call slanted GPU rain + wet surface sheen + occasional distant lightning
 * - Fireflies (කණාමැදිරි): subtle additive pulsing points automatically active on calm nights
 */
export function createWeatherSystem(scene, mats, options = {}) {
  const { isMobile = false } = options;
  const group = new THREE.Group();
  group.name = 'WeatherSystem';
  scene.add(group);

  // Snapshot original dry roughness values so rain sheen restores cleanly
  const wettableKeys = [
    'roofTile',
    'ridgeTile',
    'cobbleDrive',
    'asphalt',
    'concreteStep',
    'pilaBrown',
    'verandaFloor',
  ];
  const dryRoughness = {};
  wettableKeys.forEach((k) => {
    if (mats[k]) dryRoughness[k] = mats[k].roughness;
  });

  // 1. Monsoon Rain (single THREE.Points draw call, GPU modulo loop)
  const rainMax = isMobile ? 700 : 1400;
  const rainGeo = new THREE.BufferGeometry();
  const rainPos = new Float32Array(rainMax * 3);
  const rainSpeed = new Float32Array(rainMax);
  const rainOffset = new Float32Array(rainMax);
  const rainSpread = 34;
  const rainHeight = 20;

  for (let i = 0; i < rainMax; i++) {
    rainPos[i * 3] = (Math.random() - 0.5) * rainSpread;
    rainPos[i * 3 + 1] = Math.random() * rainHeight;
    rainPos[i * 3 + 2] = (Math.random() - 0.5) * rainSpread;
    rainSpeed[i] = 14 + Math.random() * 8;
    rainOffset[i] = Math.random() * rainHeight;
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  rainGeo.setAttribute('aSpeed', new THREE.BufferAttribute(rainSpeed, 1));
  rainGeo.setAttribute('aOffset', new THREE.BufferAttribute(rainOffset, 1));

  const rainMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.62 },
      uHeight: { value: rainHeight },
      uWindX: { value: 0.22 },
      uColor: { value: new THREE.Color('#dbe8f2') },
    },
    vertexShader: `
      uniform float uTime;
      uniform float uHeight;
      uniform float uWindX;
      attribute float aSpeed;
      attribute float aOffset;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        float fall = mod(uTime * aSpeed + aOffset, uHeight);
        p.y = uHeight - fall - 3.0;
        p.x += (fall - uHeight * 0.5) * uWindX;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(68.0 / max(1.0, -mv.z), 8.0, 42.0);
        vAlpha = smoothstep(0.0, 1.5, fall) * (1.0 - smoothstep(uHeight - 2.0, uHeight, fall));
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      uniform vec3 uColor;
      varying float vAlpha;
      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        // Rotated slender rain streak
        float rx = uv.x * 0.96 - uv.y * 0.24;
        float ry = uv.x * 0.24 + uv.y * 0.96;
        float line = smoothstep(0.075, 0.0, abs(rx)) * smoothstep(0.48, 0.05, abs(ry));
        float a = line * uOpacity * vAlpha;
        if (a < 0.02) discard;
        gl_FragColor = vec4(uColor, a);
      }
    `,
  });
  const rainPoints = new THREE.Points(rainGeo, rainMat);
  rainPoints.frustumCulled = false;
  rainPoints.visible = false;
  group.add(rainPoints);

  // 2. Kandyan Morning Mist (soft drifting billboards)
  const mistMax = isMobile ? 24 : 42;
  const mistTex = createSoftMistTexture();
  const mistGeo = new THREE.BufferGeometry();
  const mistPos = new Float32Array(mistMax * 3);
  const mistBase = new Float32Array(mistMax * 3);
  const mistPhase = new Float32Array(mistMax);

  for (let i = 0; i < mistMax; i++) {
    const x = (Math.random() - 0.5) * 34;
    const y = 0.6 + Math.random() * 5.2;
    const z = (Math.random() - 0.5) * 36;
    mistBase[i * 3] = x;
    mistBase[i * 3 + 1] = y;
    mistBase[i * 3 + 2] = z;
    mistPos[i * 3] = x;
    mistPos[i * 3 + 1] = y;
    mistPos[i * 3 + 2] = z;
    mistPhase[i] = Math.random() * Math.PI * 2;
  }
  mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPos, 3));

  const mistMat = new THREE.PointsMaterial({
    map: mistTex,
    size: isMobile ? 10.5 : 13.0,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    color: new THREE.Color('#dfe8ec'),
  });
  const mistPoints = new THREE.Points(mistGeo, mistMat);
  mistPoints.frustumCulled = false;
  mistPoints.visible = false;
  group.add(mistPoints);

  // 3. Night Fireflies (additive-blended pulsing GPU points, zero Bloom pass needed)
  const fireflyMax = isMobile ? 60 : 110;
  const ffGeo = new THREE.BufferGeometry();
  const ffPos = new Float32Array(fireflyMax * 3);
  const ffSeed = new Float32Array(fireflyMax);
  for (let i = 0; i < fireflyMax; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 5.5 + Math.random() * 14.0;
    ffPos[i * 3] = Math.cos(angle) * radius;
    ffPos[i * 3 + 1] = 0.6 + Math.random() * 3.8;
    ffPos[i * 3 + 2] = Math.sin(angle) * radius + 2.0;
    ffSeed[i] = Math.random() * 100.0;
  }
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  ffGeo.setAttribute('aSeed', new THREE.BufferAttribute(ffSeed, 1));

  const ffMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uVisibility: { value: 0 },
    },
    vertexShader: `
      uniform float uTime;
      attribute float aSeed;
      varying float vPulse;
      void main() {
        vec3 p = position;
        p.x += sin(uTime * 0.45 + aSeed) * 1.1;
        p.y += sin(uTime * 0.68 + aSeed * 1.7) * 0.45;
        p.z += cos(uTime * 0.39 + aSeed * 0.9) * 1.1;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        vPulse = pow(sin(uTime * 2.1 + aSeed * 3.1) * 0.5 + 0.5, 1.35);
        gl_PointSize = clamp((52.0 + 44.0 * vPulse) / max(1.0, -mv.z), 4.0, 15.0);
      }
    `,
    fragmentShader: `
      uniform float uVisibility;
      varying float vPulse;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float glow = pow(1.0 - d * 2.0, 2.0);
        vec3 col = mix(vec3(0.75, 0.95, 0.25), vec3(1.0, 0.92, 0.42), vPulse);
        gl_FragColor = vec4(col * (0.6 + 0.9 * vPulse), glow * vPulse * uVisibility);
      }
    `,
  });
  const fireflyPoints = new THREE.Points(ffGeo, ffMat);
  fireflyPoints.visible = false;
  group.add(fireflyPoints);

  let weather = 'clear';
  let wetness = 0;
  let nightFactor = 0;
  let densityScale = 1.0;
  let nextLightning = 7 + Math.random() * 9;
  let lightningTimer = 0;

  function applyWetness(w) {
    const targetDrop = {
      roofTile: 0.42,
      ridgeTile: 0.42,
      cobbleDrive: 0.46,
      asphalt: 0.48,
      concreteStep: 0.36,
      pilaBrown: 0.35,
      verandaFloor: 0.2,
    };
    wettableKeys.forEach((k) => {
      if (mats[k] && dryRoughness[k] !== undefined) {
        mats[k].roughness = Math.max(0.18, dryRoughness[k] - targetDrop[k] * w);
      }
    });
  }

  function applyDensity() {
    rainGeo.setDrawRange(0, Math.max(120, Math.round(rainMax * densityScale)));
    mistGeo.setDrawRange(0, Math.max(8, Math.round(mistMax * densityScale)));
    ffGeo.setDrawRange(0, Math.max(20, Math.round(fireflyMax * densityScale)));
  }
  applyDensity();

  function setWeather(mode) {
    const next = mode === 'mist' || mode === 'rain' ? mode : 'clear';
    weather = next;
    rainPoints.visible = weather === 'rain';
    mistPoints.visible = weather === 'mist' || weather === 'rain';
    mistMat.opacity = weather === 'rain' ? 0.14 : 0.24;
  }

  function setNightFactor(f) {
    nightFactor = THREE.MathUtils.clamp(f, 0, 1);
  }

  function setDensityScale(scale) {
    densityScale = THREE.MathUtils.clamp(scale, 0.25, 1.0);
    applyDensity();
  }

  function update(dt, elapsed, cameraPos) {
    // Smoothly transition wet sheen on exterior surfaces
    const targetWet = weather === 'rain' ? 1.0 : 0.0;
    if (Math.abs(wetness - targetWet) > 0.005) {
      wetness += (targetWet - wetness) * Math.min(1, dt * 1.4);
      applyWetness(wetness);
    }

    let lightningPulse = 0;
    if (weather === 'rain') {
      rainMat.uniforms.uTime.value = elapsed;
      if (cameraPos) {
        rainPoints.position.set(cameraPos.x, 0, cameraPos.z);
      }
      nextLightning -= dt;
      if (nextLightning <= 0) {
        lightningTimer = 0.22;
        nextLightning = 8 + Math.random() * 11;
      }
      if (lightningTimer > 0) {
        lightningTimer -= dt;
        lightningPulse = Math.sin(Math.max(0, lightningTimer / 0.22) * Math.PI) * 0.9;
      }
    }

    if (mistPoints.visible) {
      const arr = mistGeo.attributes.position.array;
      const count = Math.max(8, Math.round(mistMax * densityScale));
      for (let i = 0; i < count; i++) {
        const ph = mistPhase[i];
        arr[i * 3] = mistBase[i * 3] + Math.sin(elapsed * 0.14 + ph) * 2.8;
        arr[i * 3 + 1] = mistBase[i * 3 + 1] + Math.cos(elapsed * 0.18 + ph * 1.3) * 0.35;
        arr[i * 3 + 2] = mistBase[i * 3 + 2] + Math.cos(elapsed * 0.12 + ph * 0.8) * 2.2;
      }
      mistGeo.attributes.position.needsUpdate = true;
    }

    const showFireflies = nightFactor > 0.55 && weather !== 'rain';
    fireflyPoints.visible = showFireflies;
    if (showFireflies) {
      ffMat.uniforms.uTime.value = elapsed;
      ffMat.uniforms.uVisibility.value = THREE.MathUtils.smoothstep(nightFactor, 0.55, 0.9);
    }

    return { lightningPulse };
  }

  return {
    setWeather,
    setNightFactor,
    setDensityScale,
    update,
    getWeather: () => weather,
  };
}
