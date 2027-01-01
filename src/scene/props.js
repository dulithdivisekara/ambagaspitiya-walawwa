import * as THREE from 'three';
import { getTerrainHeight, getRoadDistance } from './terrain.js';
import { makeTextCanvas } from '../materials.js';

/**
 * Traditional Sri Lankan planter's lounge chair ("haansi putu")
 * Reference: reference_frames/frame_217_10m00s.jpg
 */
function buildHaansiPutu(mats) {
  const g = new THREE.Group();

  // Sloped curved side rails
  const railCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.38, 0.38),
    new THREE.Vector3(0, 0.31, 0.08),
    new THREE.Vector3(0, 0.36, -0.18),
    new THREE.Vector3(0, 0.92, -0.45),
  ]);
  const railGeo = new THREE.TubeGeometry(railCurve, 12, 0.028, 6, false);

  [-0.29, 0.29].forEach((sx) => {
    const rail = new THREE.Mesh(railGeo, mats.teakWood);
    rail.position.x = sx;
    rail.castShadow = true;
    g.add(rail);

    // Long flat wooden armrest extending forward
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.03, 0.88), mats.teakWood);
    arm.position.set(sx, 0.56, 0.14);
    arm.rotation.x = 0.06;
    arm.castShadow = true;
    g.add(arm);

    // Front turned leg
    const fLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.02, 0.54, 8), mats.teakWood);
    fLeg.position.set(sx, 0.27, 0.38);
    g.add(fLeg);

    // Back angled leg
    const bLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.02, 0.58, 8), mats.teakWood);
    bLeg.position.set(sx, 0.28, -0.32);
    bLeg.rotation.x = -0.32;
    g.add(bLeg);
  });

  // Top wooden crest bar
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.075, 0.035), mats.teakWood);
  topBar.position.set(0, 0.92, -0.46);
  g.add(topBar);

  // Woven cane seat & curved backrest (ambientCG Wicker013)
  const seat = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.58), mats.wickerCane);
  seat.rotation.x = -Math.PI / 2 - 0.1;
  seat.position.set(0, 0.35, 0.08);
  g.add(seat);

  const back = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.62), mats.wickerCane);
  back.position.set(0, 0.63, -0.32);
  back.rotation.x = -0.46;
  g.add(back);

  return g;
}

/**
 * Weathered square flared concrete flower pot with glossy anthurium leaves & red spathes
 * Reference: reference_frames/frame_038_01m39s.jpg
 */
function buildAnthuriumPot(mats, seed = 0) {
  const g = new THREE.Group();
  const potPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.16, 0),
    new THREE.Vector2(0.24, 0.34),
    new THREE.Vector2(0.27, 0.37),
    new THREE.Vector2(0.27, 0.41),
    new THREE.Vector2(0.22, 0.41),
  ];
  const pot = new THREE.Mesh(new THREE.LatheGeometry(potPts, 4), mats.concreteWorn);
  pot.rotation.y = Math.PI / 4;
  pot.castShadow = true;
  pot.receiveShadow = true;
  g.add(pot);

  const soil = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.32), mats.dirtYard);
  soil.position.y = 0.35;
  g.add(soil);

  // Heart-shaped leaf blades
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.bezierCurveTo(0.14, 0.06, 0.16, 0.24, 0, 0.34);
  leafShape.bezierCurveTo(-0.16, 0.24, -0.14, 0.06, 0, 0);
  const leafGeo = new THREE.ShapeGeometry(leafShape, 6);

  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + seed;
    const isRed = i === 0 || i === 3;
    const leaf = new THREE.Mesh(leafGeo, isRed ? mats.anthuriumRed : mats.leafGreen);
    leaf.position.set(Math.cos(ang) * 0.06, 0.46 + (i % 2) * 0.09, Math.sin(ang) * 0.06);
    leaf.rotation.set(0.65 + (i % 3) * 0.16, ang + Math.PI / 2, 0);
    leaf.scale.setScalar(isRed ? 0.52 : 0.85 + (i % 2) * 0.2);
    g.add(leaf);
  }
  return g;
}

/**
 * Hanging terracotta bowl planter with bottom finial & cascading burro's tail succulent
 * Reference: reference_frames/frame_141_06m29s.jpg, frame_153_07m03s.jpg
 */
function buildHangingClayPlanter(mats) {
  const g = new THREE.Group();
  const bowlPts = [
    new THREE.Vector2(0.004, -0.09),
    new THREE.Vector2(0.025, -0.065),
    new THREE.Vector2(0.018, -0.04),
    new THREE.Vector2(0.042, -0.01),
    new THREE.Vector2(0.16, 0.025),
    new THREE.Vector2(0.21, 0.095),
    new THREE.Vector2(0.225, 0.11),
    new THREE.Vector2(0.195, 0.115),
  ];
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(bowlPts, 14), mats.terracottaPot);
  bowl.castShadow = true;
  g.add(bowl);

  // 3 thin green suspension wires rising to eave
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.82, 4), mats.gateGreen);
    wire.position.set(Math.cos(a) * 0.14, 0.49, Math.sin(a) * 0.14);
    wire.rotation.z = Math.cos(a) * 0.15;
    wire.rotation.x = -Math.sin(a) * 0.15;
    g.add(wire);
  }

  // Cascading burro's tail succulent strands ("randan")
  const strandCount = 9;
  for (let i = 0; i < strandCount; i++) {
    const a = (i / strandCount) * Math.PI * 2;
    const len = 0.42 + (i % 3) * 0.24;
    const strand = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.012, len, 5), mats.succulentGreen);
    strand.position.set(Math.cos(a) * 0.195, 0.06 - len / 2, Math.sin(a) * 0.195);
    strand.rotation.z = Math.cos(a) * -0.08;
    g.add(strand);
  }

  return g;
}

/**
 * White Seated Buddha Statue Shrine + Rope-Wrapped Tripod Glass Table + Brass Oil Lamp
 * Reference: reference_frames/frame_201_09m16s.jpg, frame_205_09m27s.jpg
 */
function buildBuddhaShrine(mats) {
  const g = new THREE.Group();
  const ropeMat = new THREE.MeshStandardMaterial({ color: '#7b6343', roughness: 0.96 });

  // Tripod rope-wrapped legs
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.92, 6), ropeMat);
    leg.position.set(Math.cos(a) * 0.24, 0.46, Math.sin(a) * 0.24);
    g.add(leg);
  }
  const glassTop = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.018, 16), mats.glassClear);
  glassTop.position.y = 0.92;
  g.add(glassTop);

  // Lotus pedestal + stylized seated Buddha statue
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.09, 14), mats.buddhaWhite);
  base.position.set(0, 0.98, -0.08);
  const knees = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.13, 12), mats.buddhaWhite);
  knees.scale.set(1.18, 1, 0.72);
  knees.position.set(0, 1.07, -0.08);
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.29, 12), mats.buddhaWhite);
  torso.scale.set(1.1, 1, 0.72);
  torso.position.set(0, 1.26, -0.09);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), mats.buddhaWhite);
  head.position.set(0, 1.48, -0.09);
  const ushnisha = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.075, 8), mats.buddhaWhite);
  ushnisha.position.set(0, 1.58, -0.09);
  g.add(base, knees, torso, head, ushnisha);

  // White saucer + traditional brass oil lamp (pahana)
  const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.065, 0.014, 12), mats.buddhaWhite);
  saucer.position.set(0, 0.935, 0.15);
  const lampPts = [
    new THREE.Vector2(0.036, 0),
    new THREE.Vector2(0.01, 0.035),
    new THREE.Vector2(0.012, 0.075),
    new THREE.Vector2(0.04, 0.095),
    new THREE.Vector2(0.008, 0.125),
    new THREE.Vector2(0.004, 0.145),
  ];
  const pahana = new THREE.Mesh(new THREE.LatheGeometry(lampPts, 10), mats.brass);
  pahana.position.set(0, 0.94, 0.15);
  g.add(saucer, pahana);

  return g;
}

/**
 * Stylized dark weathered fiber elephant sculpture on right veranda bay
 * Reference: reference_frames/frame_196_09m01s.jpg
 */
function buildElephantStatue(mats) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), mats.elephantDark);
  body.scale.set(0.95, 0.9, 1.38);
  body.position.set(0, 0.48, 0);
  body.castShadow = true;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), mats.elephantDark);
  head.position.set(0, 0.56, 0.34);
  head.castShadow = true;

  // Trunk curving down
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.5, 0.49),
    new THREE.Vector3(0, 0.28, 0.54),
    new THREE.Vector3(0, 0.14, 0.45),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 10, 0.052, 8, false), mats.elephantDark);

  // Cream tusks
  const tuskGeo = new THREE.ConeGeometry(0.022, 0.24, 6);
  [-0.1, 0.1].forEach((tx) => {
    const tusk = new THREE.Mesh(tuskGeo, mats.buddhaWhite);
    tusk.position.set(tx, 0.41, 0.54);
    tusk.rotation.x = Math.PI * 0.62;
    g.add(tusk);
  });

  // Ears
  const earGeo = new THREE.CylinderGeometry(0.14, 0.11, 0.03, 10);
  [-0.22, 0.22].forEach((ex, i) => {
    const ear = new THREE.Mesh(earGeo, mats.elephantDark);
    ear.position.set(ex, 0.58, 0.28);
    ear.rotation.z = i === 0 ? 1.15 : -1.15;
    ear.rotation.y = i === 0 ? -0.3 : 0.3;
    g.add(ear);
  });

  // 4 sturdy legs
  [
    [-0.15, 0.2],
    [0.15, 0.2],
    [-0.15, -0.22],
    [0.15, -0.22],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.38, 8), mats.elephantDark);
    leg.position.set(lx, 0.19, lz);
    leg.castShadow = true;
    g.add(leg);
  });

  g.add(body, head, trunk);
  return g;
}

/**
 * Toyota LiteAce Van (51-3450) — boxy white 1980s/90s Sri Lankan van
 * Reference: reference_frames/frame_181_08m19s.jpg
 */
function buildLiteAceVan(mats) {
  const g = new THREE.Group();
  const whitePaint = new THREE.MeshStandardMaterial({ color: '#ecece6', roughness: 0.36, metalness: 0.12 });
  const glassDark = new THREE.MeshStandardMaterial({ color: '#263038', roughness: 0.18, metalness: 0.4 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#1b1d1f', roughness: 0.9 });
  const plateMat = new THREE.MeshStandardMaterial({
    map: makeTextCanvas('51-3450', '#181a1c', '#f2efe6', 256, 64, 'bold 42px Inter, sans-serif'),
  });

  const lower = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.78, 3.85), whitePaint);
  lower.position.y = 0.68;
  lower.castShadow = true;
  const upper = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.76, 3.55), whitePaint);
  upper.position.set(0, 1.42, -0.08);
  upper.castShadow = true;
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.62, 0.1), glassDark);
  windshield.position.set(0, 1.4, 1.72);
  windshield.rotation.x = -0.22;
  const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.63, 0.52, 2.75), glassDark);
  sideGlass.position.set(0, 1.42, -0.18);
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.2, 0.22), mats.ironBlack);
  bumper.position.set(0, 0.38, 1.92);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.11), plateMat);
  plate.position.set(0, 0.38, 2.04);

  // Headlights
  const hlMat = new THREE.MeshStandardMaterial({ color: '#f4f0dc', roughness: 0.2 });
  [-0.58, 0.58].forEach((hx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.06), hlMat);
    hl.position.set(hx, 0.72, 1.92);
    g.add(hl);
  });

  // 4 wheels
  const wheelGeo = new THREE.CylinderGeometry(0.31, 0.31, 0.2, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  [
    [-0.78, 1.2],
    [0.78, 1.2],
    [-0.78, -1.2],
    [0.78, -1.2],
  ].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(wheelGeo, tireMat);
    w.position.set(wx, 0.31, wz);
    w.castShadow = true;
    g.add(w);
  });

  g.add(lower, upper, windshield, sideGlass, bumper, plate);
  return g;
}

/**
 * Yamaha Ray ZR Scooter (CP BEY 0974)
 * Reference: reference_frames/frame_177_08m08s.jpg, frame_188_08m39s.jpg
 */
function buildRayZRScooter() {
  const g = new THREE.Group();
  const bodyBlack = new THREE.MeshStandardMaterial({ color: '#1f2124', roughness: 0.35, metalness: 0.3 });
  const bodyWhite = new THREE.MeshStandardMaterial({ color: '#f0f0ec', roughness: 0.32, metalness: 0.15 });
  const bodyRed = new THREE.MeshStandardMaterial({ color: '#a82328', roughness: 0.38, metalness: 0.25 });
  const wheelGeo = new THREE.CylinderGeometry(0.23, 0.23, 0.11, 12);
  wheelGeo.rotateZ(Math.PI / 2);

  const fWheel = new THREE.Mesh(wheelGeo, bodyBlack);
  fWheel.position.set(0, 0.23, 0.56);
  const rWheel = new THREE.Mesh(wheelGeo, bodyBlack);
  rWheel.position.set(0, 0.23, -0.52);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.95), bodyBlack);
  deck.position.set(0, 0.32, 0.02);
  const rear = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.38, 0.72), bodyRed);
  rear.position.set(0, 0.54, -0.34);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.62), bodyBlack);
  seat.position.set(0, 0.76, -0.28);
  const apron = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 0.28), bodyWhite);
  apron.position.set(0, 0.64, 0.45);
  apron.rotation.x = -0.28;
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.66, 8), bodyBlack);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.0, 0.36);

  const plateMat = new THREE.MeshStandardMaterial({
    map: makeTextCanvas('CP BEY 0974', '#ffffff', '#181818', 256, 64, 'bold 34px Inter, sans-serif', '#181818'),
  });
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.06), plateMat);
  plate.position.set(0, 0.84, 0.55);
  plate.rotation.x = -0.35;

  g.add(fWheel, rWheel, deck, rear, seat, apron, bar, plate);
  g.traverse((c) => {
    if (c.isMesh) c.castShadow = true;
  });
  return g;
}

/**
 * Instanced coconut palm tree generator (curved trunk + arched fronds)
 */
function buildCoconutPalm(mats, height = 9.0, leanX = 0.8, leanZ = 0.4) {
  const g = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(leanX * 0.45, height * 0.45, leanZ * 0.45),
    new THREE.Vector3(leanX, height, leanZ),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.16, 7, false), mats.bark);
  trunk.castShadow = true;
  g.add(trunk);

  const crown = new THREE.Vector3(leanX, height, leanZ);
  const frondShape = new THREE.Shape();
  frondShape.moveTo(0, 0);
  frondShape.quadraticCurveTo(0.45, 1.4, 0, 3.1);
  frondShape.quadraticCurveTo(-0.45, 1.4, 0, 0);
  const frondGeo = new THREE.ShapeGeometry(frondShape, 5);

  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const f = new THREE.Mesh(frondGeo, i % 2 === 0 ? mats.leafGreen : mats.leafLight);
    f.position.copy(crown);
    f.rotation.order = 'YXZ';
    f.rotation.y = a;
    f.rotation.x = 1.05 + (i % 3) * 0.22;
    f.castShadow = true;
    g.add(f);
  }
  return g;
}

export function buildPropsAndGarden(mats) {
  const group = new THREE.Group();
  group.name = 'PropsAndGarden';

  // ===== 1. VERANDA FURNITURE, ELEPHANT & BUDDHA SHRINE (x = -2.15..+5.15) =====
  // 3 traditional haansi putu cane lounge chairs clear of front wall & folded-back shutters
  const chair1 = buildHaansiPutu(mats);
  chair1.position.set(1.65, 0.34, 3.84);
  chair1.rotation.y = -0.1;
  const chair2 = buildHaansiPutu(mats);
  chair2.position.set(2.6, 0.34, 3.84);
  chair2.rotation.y = -0.02;
  const chair3 = buildHaansiPutu(mats);
  chair3.position.set(3.55, 0.34, 3.84);
  chair3.rotation.y = 0.08;
  group.add(chair1, chair2, chair3);

  // Potted bird's-nest fern beside Left front door (IMG_6783 frame_199, frame_216, frame_230)
  const fernGroup = new THREE.Group();
  fernGroup.position.set(-0.1, 0.34, 3.45);
  const fernPotPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.14, 0),
    new THREE.Vector2(0.21, 0.34),
    new THREE.Vector2(0.23, 0.37),
    new THREE.Vector2(0.2, 0.37),
  ];
  const fernPot = new THREE.Mesh(new THREE.LatheGeometry(fernPotPts, 14), mats.terracottaPot);
  fernPot.castShadow = true;
  fernGroup.add(fernPot);
  const frondShape = new THREE.Shape();
  frondShape.moveTo(0, 0);
  frondShape.quadraticCurveTo(0.09, 0.28, 0, 0.62);
  frondShape.quadraticCurveTo(-0.09, 0.28, 0, 0);
  const fernFrondGeo = new THREE.ShapeGeometry(frondShape, 5);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const frond = new THREE.Mesh(fernFrondGeo, i % 2 === 0 ? mats.leafGreen : mats.leafLight);
    frond.position.y = 0.36;
    frond.rotation.order = 'YXZ';
    frond.rotation.y = a;
    frond.rotation.x = 0.55 + (i % 2) * 0.22;
    frond.castShadow = true;
    fernGroup.add(frond);
  }
  group.add(fernGroup);

  // Ceramic floor urn with dried foliage beside South return lattice (IMG_6783 frame_049, frame_209)
  const urnGroup = new THREE.Group();
  urnGroup.position.set(-1.78, 0.34, 4.35);
  const urnPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.11, 0),
    new THREE.Vector2(0.21, 0.18),
    new THREE.Vector2(0.22, 0.32),
    new THREE.Vector2(0.14, 0.44),
    new THREE.Vector2(0.1, 0.52),
    new THREE.Vector2(0.125, 0.55),
  ];
  const urnMesh = new THREE.Mesh(new THREE.LatheGeometry(urnPts, 14), mats.terracottaPot);
  urnMesh.castShadow = true;
  urnGroup.add(urnMesh);
  const driedMat = new THREE.MeshStandardMaterial({ color: '#4f3e2e', roughness: 0.96 });
  for (let i = 0; i < 5; i++) {
    const twig = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), driedMat);
    const a = (i / 5) * Math.PI * 2;
    twig.position.set(Math.cos(a) * 0.08, 0.62 + (i % 2) * 0.06, Math.sin(a) * 0.08);
    twig.scale.set(0.8, 1.35, 0.8);
    urnGroup.add(twig);
  }
  group.add(urnGroup);

  // Small round wooden side table on right veranda bay (IMG_6783 frame_219)
  const sideTbl = new THREE.Group();
  sideTbl.position.set(3.2, 0.34, 4.88);
  const tblTop = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.035, 16), mats.teakWood);
  tblTop.position.y = 0.44;
  tblTop.castShadow = true;
  sideTbl.add(tblTop);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.014, 0.44, 6), mats.teakWood);
    leg.position.set(Math.cos(a) * 0.16, 0.22, Math.sin(a) * 0.16);
    sideTbl.add(leg);
  }
  group.add(sideTbl);

  // Fiber elephant statue (frame_196)
  const elephant = buildElephantStatue(mats);
  elephant.position.set(3.95, 0.34, 4.85);
  elephant.rotation.y = 0.55;
  group.add(elephant);

  // Seated Buddha statue shrine on rope-wrapped tripod glass table (frame_201)
  const shrine = buildBuddhaShrine(mats);
  shrine.position.set(4.55, 0.34, 4.35);
  shrine.rotation.y = -0.35;
  group.add(shrine);

  // ===== 2. PLANTERS & HANGING CLAY POTS =====
  // Concrete anthurium pots along veranda edge (clear of centered semi-circular pila x = +0.26..+2.74) + South-front bedroom
  [
    [-1.75, 5.95, 0.166],
    [-0.65, 5.95, 0.166],
    [3.35, 5.95, 0.166],
    [4.3, 5.95, 0.166],
    [5.05, 5.95, 0.166],
    [-3.3, 4.15, 0.0],
    [-4.1, 4.15, 0.0],
    [-4.9, 4.15, 0.0],
  ].forEach(([px, pz, py], idx) => {
    const pot = buildAnthuriumPot(mats, idx * 1.1);
    pot.position.set(px, py, pz);
    group.add(pot);
  });

  // 4 hanging terracotta bowl planters on MAIN INNER REAR WALL (review_6786/frame_035 — away from kitchen window!)
  [2.1, 2.95, 3.8, 4.65].forEach((px) => {
    const hp = buildHangingClayPlanter(mats);
    hp.position.set(px, 1.65, -6.58);
    group.add(hp);
  });

  // ===== 3. CARPORT & VEHICLES (wider ~2.0m passage beside North twin gables, NO white SUV on driveway!) =====
  const carport = new THREE.Group();
  carport.name = 'Carport';
  const cpRoof = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.06, 5.5), mats.corrugatedIron);
  cpRoof.position.set(9.15, 2.38, -0.6);
  cpRoof.rotation.z = -0.09;
  cpRoof.castShadow = true;
  cpRoof.receiveShadow = true;
  carport.add(cpRoof);

  // 4 carport concrete posts (inner posts at x = +7.55, giving ~2.0m open walkway from wall at x = +5.55!)
  [
    [7.55, -3.05],
    [10.75, -3.05],
    [7.55, 1.85],
    [10.75, 1.85],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.45, 0.14), mats.concreteWorn);
    post.position.set(px, 1.22, pz);
    post.castShadow = true;
    carport.add(post);
  });
  group.add(carport);

  const vehiclesGroup = new THREE.Group();
  vehiclesGroup.name = 'Vehicles';

  const van = buildLiteAceVan(mats);
  van.position.set(9.15, 0.0, -0.6);
  van.rotation.y = 0; // facing +Z front driveway
  vehiclesGroup.add(van);

  const scooter = buildRayZRScooter();
  scooter.position.set(6.5, 0.0, 4.8);
  scooter.rotation.y = 0.48;
  vehiclesGroup.add(scooter);
  group.add(vehiclesGroup);

  // ===== 4. TROPICAL KANDYAN GARDEN, HEDGE & UNOBSTRUCTED CANOPY =====
  // Tighter organic green "gangawerella" hedge at x = -8.15 (~2.5m South dirt walkway, review_6785 00:28)
  const hedgeGeo = new THREE.IcosahedronGeometry(0.68, 1);
  const hedgeCount = 28;
  const hedgeInst = new THREE.InstancedMesh(hedgeGeo, mats.leafGreen, hedgeCount);
  hedgeInst.castShadow = true;
  hedgeInst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 14; i++) {
    const z = 5.4 - i * 1.15;
    const x = -8.15 + Math.sin(i * 0.6) * 0.15;
    const y = getTerrainHeight(x, z) + 0.48;
    dummy.position.set(x, y, z);
    dummy.rotation.set(i * 0.3, i * 0.7, i * 0.2);
    dummy.scale.set(0.85 + (i % 2) * 0.14, 0.76 + (i % 3) * 0.12, 1.12);
    dummy.updateMatrix();
    hedgeInst.setMatrixAt(i * 2, dummy.matrix);

    dummy.position.set(x + (i % 2 === 0 ? 0.22 : -0.22), y + 0.22, z + 0.4);
    dummy.scale.set(0.66, 0.6, 0.82);
    dummy.updateMatrix();
    hedgeInst.setMatrixAt(i * 2 + 1, dummy.matrix);
  }
  hedgeInst.instanceMatrix.needsUpdate = true;
  group.add(hedgeInst);

  // Organic multi-blade red ti / cordyline rosettes & low rounded tufts along driveway banks ("kanda")
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, 0);
  bladeShape.quadraticCurveTo(0.11, 0.36, 0, 0.92);
  bladeShape.quadraticCurveTo(-0.11, 0.36, 0, 0);
  const bladeGeo = new THREE.ShapeGeometry(bladeShape, 5);
  const buildTiRosette = (mat, seed = 0) => {
    const rg = new THREE.Group();
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.045, 0.35, 5), mats.bark);
    stem.position.y = 0.16;
    rg.add(stem);
    const bladeCount = 9;
    for (let b = 0; b < bladeCount; b++) {
      const ang = (b / bladeCount) * Math.PI * 2 + seed;
      const blade = new THREE.Mesh(bladeGeo, mat);
      blade.position.y = 0.28 + (b % 3) * 0.06;
      blade.rotation.order = 'YXZ';
      blade.rotation.y = ang;
      blade.rotation.x = 0.42 + (b % 3) * 0.24;
      blade.scale.setScalar(0.85 + (b % 2) * 0.25);
      blade.castShadow = true;
      rg.add(blade);
    }
    return rg;
  };
  const tuftGeo = new THREE.IcosahedronGeometry(0.42, 1);
  [
    [-1.6, 10.6],
    [-1.9, 13.0],
    [-1.4, 15.6],
    [-0.9, 17.5],
    [4.4, 10.8],
    [4.8, 13.6],
    [5.1, 16.0],
    [4.9, 17.6],
    [11.8, 5.4],
    [12.4, 1.8],
  ].forEach(([tx, tz], i) => {
    if (getRoadDistance(tx, tz) < 3.6) return;
    const ty = getTerrainHeight(tx, tz);
    if (i % 2 === 0) {
      const ti = buildTiRosette(mats.leafRed, i * 0.7);
      ti.position.set(tx, ty - 0.04, tz);
      group.add(ti);
    } else {
      const tuft = new THREE.Mesh(tuftGeo, mats.leafLight);
      tuft.position.set(tx, ty + 0.24, tz);
      tuft.scale.set(1.25, 0.72, 1.15);
      tuft.castShadow = true;
      group.add(tuft);
    }
  });

  // Tall curved coconut palms & gate Traveller's Palm (pushed outside orbit paths!)
  const palmSpecs = [
    [-11.8, -16.8, 10.8, -1.2, -0.5],
    [6.8, -17.5, 11.4, 1.1, -0.6],
    [15.2, -7.2, 10.0, -0.9, 0.8],
    [15.6, 6.8, 10.4, 0.7, 0.9],
    [-14.2, 11.5, 9.6, -1.0, 0.6],
    [4.9, 18.6, 7.6, 0.6, 0.3], // Traveller's palm right inside gate (review_6786/frame_074)
  ];
  palmSpecs.forEach(([x, z, h, lx, lz]) => {
    if (getRoadDistance(x, z) < 3.8) return;
    const palm = buildCoconutPalm(mats, h, lx, lz);
    palm.position.set(x, getTerrainHeight(x, z) - 0.1, z);
    group.add(palm);
  });

  // Multi-cluster organic perimeter hillside canopy trees (pushed FAR outward: z < -16.8, x > 14.8, x < -13.5)
  // ZERO camera obstructions on Rear Courtyard, Side View, or North Gables!
  const canopyGeo = new THREE.IcosahedronGeometry(1.55, 1);
  const canopyCoords = [
    [-13.5, -16.8, 1.3],
    [-8.5, -18.5, 1.45],
    [-2.5, -19.2, 1.5],
    [3.8, -18.8, 1.45],
    [9.8, -17.6, 1.4],
    [15.2, -13.2, 1.35],
    [16.2, -4.5, 1.3],
    [15.8, 3.0, 1.25],
    [15.0, 11.2, 1.15],
    [-16.2, 12.5, 1.15],
    [-22.8, -3.2, 1.3],
    [-24.5, -10.5, 1.35],
  ];
  const canopyInst = new THREE.InstancedMesh(canopyGeo, mats.leafGreen, canopyCoords.length * 3);
  canopyInst.castShadow = true;
  let ci = 0;
  canopyCoords.forEach(([cx, cz, s], idx) => {
    if (getRoadDistance(cx, cz) < 4.5) return;
    const by = getTerrainHeight(cx, cz);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 3.4, 6), mats.bark);
    trunk.position.set(cx, by + 1.6, cz);
    group.add(trunk);

    dummy.position.set(cx, by + 3.6, cz);
    dummy.rotation.set(idx * 0.4, idx * 0.8, 0);
    dummy.scale.set(s, s * 0.78, s);
    dummy.updateMatrix();
    canopyInst.setMatrixAt(ci++, dummy.matrix);

    dummy.position.set(cx + (idx % 2 === 0 ? 1.25 : -1.25), by + 2.9, cz + 0.7);
    dummy.scale.set(s * 0.72, s * 0.62, s * 0.72);
    dummy.updateMatrix();
    canopyInst.setMatrixAt(ci++, dummy.matrix);

    dummy.position.set(cx - (idx % 2 === 0 ? 0.95 : -0.95), by + 3.1, cz - 0.8);
    dummy.scale.set(s * 0.66, s * 0.58, s * 0.66);
    dummy.updateMatrix();
    canopyInst.setMatrixAt(ci++, dummy.matrix);
  });
  canopyInst.instanceMatrix.needsUpdate = true;
  group.add(canopyInst);

  return { group, vehiclesGroup };
}
