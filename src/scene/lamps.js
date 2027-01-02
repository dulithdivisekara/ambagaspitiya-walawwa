import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

function normalizeForMerge(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  for (const attrName of Object.keys(g.attributes)) {
    if (attrName !== 'position' && attrName !== 'normal') {
      g.deleteAttribute(attrName);
    }
  }
  if (!g.attributes.normal) {
    g.computeVertexNormals();
  }
  return g;
}

/**
 * Shared procedural geometry templates for the black cast-aluminum hexagonal
 * coach-lantern wall sconce shown in reference_frames/frame_081_03m39s.jpg
 */
function createCoachLanternGeometries() {
  // Scrolled hexagonal wall backplate (sits flush against local -Z wall, facing +Z)
  const plateShape = new THREE.Shape();
  plateShape.moveTo(0, 0.095);
  plateShape.lineTo(0.055, 0.055);
  plateShape.lineTo(0.06, -0.055);
  plateShape.lineTo(0, -0.095);
  plateShape.lineTo(-0.06, -0.055);
  plateShape.lineTo(-0.055, 0.055);
  plateShape.closePath();

  const backplateGeo = new THREE.ExtrudeGeometry(plateShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelSize: 0.004,
    bevelThickness: 0.004,
    bevelSegments: 1,
  });
  backplateGeo.translate(0, -0.08, 0);

  // Concave swept bracket arm
  const armCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.08, 0.02),
    new THREE.Vector3(0, -0.065, 0.085),
    new THREE.Vector3(0, -0.055, 0.145),
  ]);
  const armGeo = new THREE.TubeGeometry(armCurve, 10, 0.014, 6, false);

  // Turned downward bottom finial
  const finPts = [
    new THREE.Vector2(0.002, -0.058),
    new THREE.Vector2(0.016, -0.048),
    new THREE.Vector2(0.009, -0.032),
    new THREE.Vector2(0.011, 0.0),
    new THREE.Vector2(0.026, 0.012),
    new THREE.Vector2(0.048, 0.03),
  ];
  const baseFinialGeo = new THREE.LatheGeometry(finPts, 10);
  baseFinialGeo.translate(0, -0.065, 0.145);

  // Curved glass bell
  const glassPts = [
    new THREE.Vector2(0.044, 0.028),
    new THREE.Vector2(0.062, 0.075),
    new THREE.Vector2(0.074, 0.135),
    new THREE.Vector2(0.078, 0.178),
  ];
  const glassGeo = new THREE.LatheGeometry(glassPts, 6);
  glassGeo.translate(0, -0.065, 0.145);

  // 6 slim curved ribs around glass
  const ribGeos = [];
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const pts = glassPts.map(
      (p) =>
        new THREE.Vector3(
          Math.cos(ang) * (p.x + 0.003),
          p.y - 0.065,
          0.145 + Math.sin(ang) * (p.x + 0.003)
        )
    );
    ribGeos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 6, 0.0055, 4, false));
  }

  // Flared stepped domed hood & upright spire finial
  const hoodPts = [
    new THREE.Vector2(0.098, 0.176),
    new THREE.Vector2(0.102, 0.184),
    new THREE.Vector2(0.082, 0.194),
    new THREE.Vector2(0.058, 0.214),
    new THREE.Vector2(0.022, 0.232),
    new THREE.Vector2(0.008, 0.252),
    new THREE.Vector2(0.015, 0.264),
    new THREE.Vector2(0.003, 0.305),
  ];
  const hoodGeo = new THREE.LatheGeometry(hoodPts, 10);
  hoodGeo.translate(0, -0.065, 0.145);

  // Merge all static black metal parts into 1 shared BufferGeometry
  const blackRaw = [backplateGeo, armGeo, baseFinialGeo, ...ribGeos, hoodGeo];
  const blackNormalized = blackRaw.map(normalizeForMerge);
  const blackMergedGeo = mergeGeometries(blackNormalized, false);
  const blackFallbackGeos = blackMergedGeo ? null : blackRaw;
  if (blackMergedGeo) {
    blackRaw.forEach((g) => g.dispose());
    blackNormalized.forEach((g) => g.dispose());
  } else {
    blackNormalized.forEach((g) => g.dispose());
  }

  // Shared teardrop bulb geometry
  const bulbGeo = new THREE.SphereGeometry(0.032, 10, 8);
  bulbGeo.scale(0.85, 1.25, 0.85);
  bulbGeo.translate(0, 0.045, 0.145);

  // Shared vertical white PVC wire conduit (tucks cleanly up to eave soffit)
  const conduitGeo = new THREE.BoxGeometry(0.018, 0.8, 0.014);
  conduitGeo.translate(0, 0.36, 0.008);

  return { blackMergedGeo, blackFallbackGeos, glassGeo, bulbGeo, conduitGeo };
}

function buildCoachLantern(geos, mats, bulbMat, glassMat) {
  const g = new THREE.Group();
  if (geos.blackMergedGeo) {
    g.add(new THREE.Mesh(geos.blackMergedGeo, mats.ironBlack));
  } else {
    geos.blackFallbackGeos.forEach((geo) => g.add(new THREE.Mesh(geo, mats.ironBlack)));
  }
  g.add(new THREE.Mesh(geos.glassGeo, glassMat));
  g.add(new THREE.Mesh(geos.bulbGeo, bulbMat));
  g.add(new THREE.Mesh(geos.conduitGeo, mats.ironWhite));
  return g;
}

export function buildLampsAndLightingFixtures(mats, options = {}) {
  const { isMobile = false } = options;
  const group = new THREE.Group();
  group.name = 'ExteriorLamps';

  const bulbMat = new THREE.MeshStandardMaterial({
    color: '#f5f2ea',
    emissive: '#ffb247',
    emissiveIntensity: 0.0,
    roughness: 0.25,
  });

  const lanternGlassMat = isMobile
    ? new THREE.MeshStandardMaterial({
        color: '#e8f0f2',
        emissive: '#ffaa44',
        emissiveIntensity: 0.0,
        transparent: true,
        opacity: 0.42,
        roughness: 0.18,
        metalness: 0.05,
        side: THREE.DoubleSide,
      })
    : new THREE.MeshPhysicalMaterial({
        color: '#e8f0f2',
        emissive: '#ffaa44',
        emissiveIntensity: 0.0,
        transparent: true,
        opacity: 0.42,
        roughness: 0.15,
        metalness: 0.05,
        side: THREE.DoubleSide,
      });

  const flameMat = new THREE.MeshBasicMaterial({
    color: '#ffbe4f',
  });

  const lanternGeos = createCoachLanternGeometries();

  // 8 Black Hexagonal Coach-Lantern Wall Sconces (exact spacing between updated windows!)
  const placements = [
    // Front veranda wall (facing +Z, at z = 3.02) — between Left door (-0.935), Mid win (+1.50) & Right win (+3.935)
    { pos: [0.28, 2.28, 3.02], rotY: 0 },
    { pos: [2.72, 2.28, 3.02], rotY: 0 },
    // South (-X) wall (facing -X, at x = -5.42) — centered cleanly BETWEEN evenly spaced windows
    { pos: [-5.42, 2.34, 2.35], rotY: -Math.PI / 2 },
    { pos: [-5.42, 2.34, -0.15], rotY: -Math.PI / 2 }, // Lamp Detail hero sconce
    { pos: [-5.42, 2.34, -3.15], rotY: -Math.PI / 2 },
    // North (+X) wall — twin gable bays & middle bay
    { pos: [5.58, 2.34, 2.15], rotY: Math.PI / 2 },
    { pos: [5.22, 2.34, -1.75], rotY: Math.PI / 2 },
    { pos: [5.58, 2.34, -3.95], rotY: Math.PI / 2 },
  ];

  placements.forEach((p, idx) => {
    const lamp = buildCoachLantern(lanternGeos, mats, bulbMat, lanternGlassMat);
    lamp.name = `CoachLantern_${idx}`;
    lamp.position.set(p.pos[0], p.pos[1], p.pos[2]);
    lamp.rotation.y = p.rotY;
    group.add(lamp);
  });

  // 2 Veranda Hanging Bare-Bulb Pendants (frame_028, frame_230)
  const buildPendant = (x, z) => {
    const pg = new THREE.Group();
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.4, 6), mats.ironWhite);
    cord.position.set(x, 2.78, z);
    const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.06, 8), mats.ironWhite);
    socket.position.set(x, 2.58, z);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), bulbMat);
    bulb.position.set(x, 2.52, z);
    pg.add(cord, socket, bulb);
    return pg;
  };
  group.add(buildPendant(-0.935, 4.35));
  group.add(buildPendant(2.72, 4.35));

  // Small exterior bare bulb on toilet annex South-west corner (frame_048)
  const annexBulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), bulbMat);
  annexBulb.position.set(-5.48, 2.28, -9.15);
  group.add(annexBulb);

  // 2 Decorative Hanging Terracotta Teardrop Shades near Buddha Shrine corner (frame_201)
  const shadePts = [
    new THREE.Vector2(0.015, 0.24),
    new THREE.Vector2(0.032, 0.16),
    new THREE.Vector2(0.068, 0.08),
    new THREE.Vector2(0.075, 0.03),
    new THREE.Vector2(0.06, 0.0),
  ];
  const shadeGeo = new THREE.LatheGeometry(shadePts, 12);
  [
    [4.45, 2.35, 4.9],
    [4.88, 2.42, 4.55],
  ].forEach(([x, y, z]) => {
    const sg = new THREE.Group();
    const soffitY = 3.135 - (0.46 / 2.78) * (z - 3.6);
    const wireBottom = y + 0.23;
    const wireH = Math.max(0.12, soffitY - wireBottom);
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, wireH, 4), mats.ironBlack);
    wire.position.set(x, wireBottom + wireH / 2, z);
    const shade = new THREE.Mesh(shadeGeo, mats.terracottaPot);
    shade.position.set(x, y, z);
    sg.add(wire, shade);
    group.add(sg);
  });

  // Tiny Flame Wick on Brass Oil Lamp (Pahana) on Buddha Shrine Table (frame_201)
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.048, 6), flameMat);
  flame.position.set(4.55, 1.37, 4.5);
  flame.visible = false;
  group.add(flame);

  // Pooled warm PointLights (5 lightweight lights for crisp Night / Golden Hour glow)
  const poolSpecs = [
    { pos: [-0.45, 2.42, 3.85], color: 0xffb34d, maxNight: 18, dist: 12 }, // Front Left door & entry wash
    { pos: [3.2, 2.35, 4.35], color: 0xffc26d, maxNight: 12, dist: 9 },    // Veranda right bay & shrine
    { pos: [-5.85, 2.35, -0.15], color: 0xffaa42, maxNight: 12, dist: 9 }, // South hero lamp pool
    { pos: [-5.85, 2.35, -3.15], color: 0xffaa42, maxNight: 9, dist: 8 },  // South rear sconce
    { pos: [5.95, 2.35, -1.75], color: 0xffaa42, maxNight: 11, dist: 10 }, // North twin-gable wall
  ];
  const pointLights = poolSpecs.map((s) => {
    const pl = new THREE.PointLight(s.color, 0, s.dist, 1.8);
    pl.position.set(...s.pos);
    group.add(pl);
    return { light: pl, maxNight: s.maxNight };
  });

  function updateLightingMode(mode) {
    if (mode === 'day') {
      bulbMat.emissiveIntensity = 0.0;
      lanternGlassMat.emissiveIntensity = 0.0;
      lanternGlassMat.opacity = 0.42;
      flame.visible = false;
      pointLights.forEach((p) => (p.light.intensity = 0));
    } else if (mode === 'golden') {
      bulbMat.emissiveIntensity = 1.6;
      lanternGlassMat.emissiveIntensity = 0.5;
      lanternGlassMat.opacity = 0.58;
      flame.visible = true;
      pointLights.forEach((p) => (p.light.intensity = p.maxNight * 0.42));
    } else {
      bulbMat.emissiveIntensity = 3.2;
      lanternGlassMat.emissiveIntensity = 1.15;
      lanternGlassMat.opacity = 0.72;
      flame.visible = true;
      pointLights.forEach((p) => (p.light.intensity = p.maxNight));
    }
  }

  return { group, updateLightingMode };
}
