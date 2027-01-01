import * as THREE from 'three';
import { makeMilepostCanvas } from '../materials.js';

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// B242 Kudugala-Wattegama Rd defined by explicit control points passing IN FRONT of the driveway mouth
// Centerline at driveway X (~2.2) sits at z = 22.0 (inner shoulder at z ≈ 19.85 -> true T-junction!)
const B242_POINTS = [
  new THREE.Vector3(-23.0, -2.35, -24.0),
  new THREE.Vector3(-19.5, -2.35, -14.0),
  new THREE.Vector3(-15.0, -2.35, -2.0),
  new THREE.Vector3(-11.8, -2.35, 8.5),
  new THREE.Vector3(-6.2, -2.35, 16.5),
  new THREE.Vector3(2.2, -2.35, 22.0),
  new THREE.Vector3(12.5, -2.35, 25.5),
  new THREE.Vector3(24.0, -2.35, 28.0),
];
const roadCurve = new THREE.CatmullRomCurve3(B242_POINTS);
const ROAD_SAMPLES = roadCurve.getPoints(120).map((p) => ({ x: p.x, z: p.z }));

// Exact B242 road frame at the driveway mouth
let tMouth = 0.56;
let bestMouthDistSq = Infinity;
for (let i = 0; i <= 200; i++) {
  const t = i / 200;
  const pt = roadCurve.getPoint(t);
  const dSq = (pt.x - 1.95) * (pt.x - 1.95) + (pt.z - 18.0) * (pt.z - 18.0);
  if (dSq < bestMouthDistSq) {
    bestMouthDistSq = dSq;
    tMouth = t;
  }
}
const pMouth = roadCurve.getPoint(tMouth);
const mouthTan = roadCurve.getTangent(tMouth).normalize();
if (mouthTan.x < 0) mouthTan.negate();
const mouthInward = new THREE.Vector3(mouthTan.z, 0, -mouthTan.x).normalize();
if (mouthInward.z > 0) mouthInward.negate();
const pShoulder = pMouth.clone().addScaledVector(mouthInward, 2.15);
const DRIVE_L_TOP = new THREE.Vector3(-0.26, 0, 7.6);
const DRIVE_R_TOP = new THREE.Vector3(3.26, 0, 7.6);
const DRIVE_L_BOT = pShoulder.clone().addScaledVector(mouthTan, -1.76);
DRIVE_L_BOT.y = -2.35;
const DRIVE_R_BOT = pShoulder.clone().addScaledVector(mouthTan, 1.76);
DRIVE_R_BOT.y = -2.35;

export function getRoadDistance(x, z) {
  let minSq = Infinity;
  for (let i = 0; i < ROAD_SAMPLES.length; i++) {
    const dx = x - ROAD_SAMPLES[i].x;
    const dz = z - ROAD_SAMPLES[i].z;
    const dSq = dx * dx + dz * dz;
    if (dSq < minSq) minSq = dSq;
  }
  return Math.sqrt(minSq);
}

// Legacy helper kept exported in case anything imports it
export function getRoadCenterX(z) {
  let bestX = ROAD_SAMPLES[0].x;
  let bestDz = Infinity;
  for (let i = 0; i < ROAD_SAMPLES.length; i++) {
    const dz = Math.abs(ROAD_SAMPLES[i].z - z);
    if (dz < bestDz) {
      bestDz = dz;
      bestX = ROAD_SAMPLES[i].x;
    }
  }
  return bestX;
}

export function getDriveCenterX(z) {
  const t = Math.max(0, Math.min(1, (z - 7.6) / Math.max(1, pShoulder.z - 7.6)));
  return 1.5 + t * (pShoulder.x - 1.5);
}

export function getDriveHeight(z) {
  return -2.35 * smoothstep(7.6, pShoulder.z - 0.6, z);
}

export function getTerrainHeight(x, z) {
  let y = 0;

  const southEdge = -8.2;
  const northEdge = 11.4;
  const frontEdge = 7.8;
  const rearEdge = -14.4;

  const dxPad = x < southEdge ? southEdge - x : x > northEdge ? x - northEdge : 0;
  const dzPad = z < rearEdge ? rearEdge - z : z > frontEdge ? z - frontEdge : 0;
  const padDist = Math.hypot(dxPad, dzPad);

  const roadDist = getRoadDistance(x, z);

  // Sloped cobblestone driveway meeting B242 flush at T-junction (z = 7.6..19.8)
  const dCenter = getDriveCenterX(z);
  const bankDist = Math.abs(x - dCenter);
  const onDrivewayX = 1 - smoothstep(2.05, 3.25, bankDist);
  if (z > 7.4 && z < 20.6) {
    const driveY = getDriveHeight(z);
    y = y * (1 - onDrivewayX) + driveY * onDrivewayX;

    // Gentle raised planted earth embankments ("kanda") flanking BOTH sides, rolling smoothly into yard & road
    const bankMask = smoothstep(1.85, 3.85, bankDist) * (1 - smoothstep(4.8, 7.6, bankDist));
    const bankAlong = smoothstep(7.8, 11.4, z) * (1 - smoothstep(14.8, 17.6, z));
    y += bankMask * bankAlong * 1.1;
  }

  // Smooth slope downward toward B242 road on South (-X) & Front (+Z)
  if (x < southEdge || z > frontEdge) {
    const dropFactor = smoothstep(0.0, 5.8, padDist);
    const roadNear = 1 - smoothstep(2.4, 8.6, roadDist);
    const targetDrop = -2.42 * Math.max(dropFactor * 0.9, roadNear);
    if (onDrivewayX > 0.1 && z > 7.6 && z < pShoulder.z + 0.4) {
      y = Math.min(y, getDriveHeight(z) - 0.05);
    } else if (z > 7.8 && bankDist < 6.5 && z < 18.6) {
      const bankFade = smoothstep(15.0, 18.6, z);
      y = y * (1 - bankFade) + targetDrop * bankFade;
    } else {
      y = Math.min(y, targetDrop);
    }
  }

  // Broad, completely flat road bed & verge at y = -2.44m inside roadDist < 3.2m (blend 3.2..5.8m)
  const roadFlat = 1 - smoothstep(3.2, 5.8, roadDist);
  if (roadFlat > 0.01) {
    y = y * (1 - roadFlat) + -2.44 * roadFlat;
  }

  // Rising rear earth embankment behind drainage channel cutoff (z < -14.8)
  if (z < -14.8) {
    const rearRise = smoothstep(-14.8, -22.0, z) * 2.55;
    y += rearRise * (1 - roadFlat);
  }
  // Gentle hillside rise beyond carport (+X > 12.2)
  if (x > 12.2 && z < 11.0) {
    const northBank = smoothstep(12.2, 20.5, x) * 1.5;
    y += northBank * (1 - roadFlat);
  }

  if (padDist > 1.4 && roadFlat < 0.25 && bankDist > 3.5) {
    const noise = (Math.sin(x * 0.32) * Math.cos(z * 0.28) + Math.sin((x + z) * 0.16)) * 0.06;
    y += noise * Math.min(1, padDist / 5.0);
  }

  return y;
}

/**
 * Helper: builds a solid grounded 3D ribbon prism with sloped side skirts extending down into terrain
 * so ZERO floating gaps can ever appear beneath a road or driveway!
 */
function buildGroundedRibbon(samples, getPointFn, halfW, skirtDepth, skirtFlare, uvRepeatZ, material) {
  const verts = [];
  const uvs = [];
  const idx = [];
  // 4 vertices per cross-section: [leftSkirtBot, leftTop, rightTop, rightSkirtBot]
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const { p, perp } = getPointFn(t);
    const pLB = p.clone().addScaledVector(perp, -(halfW + skirtFlare));
    pLB.y -= skirtDepth;
    const pLT = p.clone().addScaledVector(perp, -halfW);
    const pRT = p.clone().addScaledVector(perp, halfW);
    const pRB = p.clone().addScaledVector(perp, halfW + skirtFlare);
    pRB.y -= skirtDepth;

    verts.push(
      pLB.x, pLB.y, pLB.z,
      pLT.x, pLT.y, pLT.z,
      pRT.x, pRT.y, pRT.z,
      pRB.x, pRB.y, pRB.z
    );
    uvs.push(
      -0.2, t * uvRepeatZ,
      0.0, t * uvRepeatZ,
      1.0, t * uvRepeatZ,
      1.2, t * uvRepeatZ
    );
    if (i < samples) {
      const k = i * 4;
      const n = k + 4;
      // Left skirt
      idx.push(k + 0, n + 0, k + 1, k + 1, n + 0, n + 1);
      // Top surface
      idx.push(k + 1, n + 1, k + 2, k + 2, n + 1, n + 2);
      // Right skirt
      idx.push(k + 2, n + 2, k + 3, k + 3, n + 2, n + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  return mesh;
}

export function buildTerrain(mats) {
  const group = new THREE.Group();
  group.name = 'TerrainAndRoad';

  const size = 64;
  const segs = 104;
  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cGrass = new THREE.Color('#4f6d34');
  const cDirt = new THREE.Color('#9c8a6c');
  const cCobbleHint = new THREE.Color('#807d70');
  const cBank = new THREE.Color('#415b29');
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = getTerrainHeight(x, z);
    pos.setY(i, y);

    // Smooth feathered vertex color blending between grass, bank, yard dirt, and cobble verge
    const yardMaskX = smoothstep(-9.8, -7.2, x) * (1 - smoothstep(10.0, 12.6, x));
    const yardMaskZ = smoothstep(-15.8, -13.4, z) * (1 - smoothstep(7.0, 9.2, z));
    const yardMask = yardMaskX * yardMaskZ;

    const dDist = Math.abs(x - getDriveCenterX(z));
    const driveMask =
      smoothstep(6.8, 8.6, z) *
      (1 - smoothstep(pShoulder.z - 1.2, pShoulder.z + 0.6, z)) *
      (1 - smoothstep(1.4, 2.8, dDist));

    const bankTint = smoothstep(0.15, 0.75, y);
    tmp.copy(cGrass).lerp(cBank, bankTint);
    tmp.lerp(cDirt, yardMask);
    tmp.lerp(cCobbleHint, driveMask * 0.82);
    const n = Math.sin(x * 0.85) * Math.cos(z * 0.8) * 0.045;
    tmp.offsetHSL(0, 0, n);
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    normalMap: mats.dirtYard.normalMap,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughness: 0.96,
    metalness: 0.0,
  });
  const terrain = new THREE.Mesh(geo, terrainMat);
  terrain.receiveShadow = true;
  group.add(terrain);

  // Solid Grounded 3D B242 Kudugala-Wattegama Rd asphalt prism (using explicit CatmullRomCurve3!)
  const roadMesh = buildGroundedRibbon(
    84,
    (t) => {
      const p = roadCurve.getPoint(t);
      const tan = roadCurve.getTangent(t);
      const perp = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
      return { p, perp };
    },
    2.15,
    0.45,
    0.55,
    14,
    mats.asphalt
  );
  group.add(roadMesh);

  // Crisp shoulder lines along road surface
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xe6e4dc });
  [-1.92, 1.92].forEach((off) => {
    const lPts = roadCurve.getPoints(84).map((p, i) => {
      const tan = roadCurve.getTangent(i / 84);
      const perp = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
      return p.clone().addScaledVector(perp, off).add(new THREE.Vector3(0, 0.015, 0));
    });
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(lPts), lineMat));
  });

  // Angled Shoulder-Flush Feathered Driveway Prism (5-point cross-section, ZERO overlap onto B242 asphalt)
  {
    const segsD = 36;
    const verts = [];
    const uvs = [];
    const idx = [];
    for (let i = 0; i <= segsD; i++) {
      const t = i / segsD;
      const pL = DRIVE_L_TOP.clone().lerp(DRIVE_L_BOT, t);
      const pR = DRIVE_R_TOP.clone().lerp(DRIVE_R_BOT, t);
      const pC = pL.clone().lerp(pR, 0.5);
      const dir = pR.clone().sub(pL).normalize();

      const topFeather = -0.025 * (1 - smoothstep(0.0, 0.08, t));
      const botDip = -0.006 * smoothstep(0.88, 1.0, t);
      const crown = 0.036 * smoothstep(0.0, 0.08, t) * (1 - smoothstep(0.88, 1.0, t));
      const yL = Math.max(-2.356, getDriveHeight(pL.z) + topFeather + crown * 0.65 + botDip);
      const yC = Math.max(-2.356, getDriveHeight(pC.z) + topFeather + crown + botDip);
      const yR = Math.max(-2.356, getDriveHeight(pR.z) + topFeather + crown * 0.65 + botDip);

      const pLS = pL.clone().addScaledVector(dir, -0.55);
      pLS.y = yL - 0.6;
      const pLE = pL.clone();
      pLE.y = yL;
      const pCE = pC.clone();
      pCE.y = yC;
      const pRE = pR.clone();
      pRE.y = yR;
      const pRS = pR.clone().addScaledVector(dir, 0.55);
      pRS.y = yR - 0.6;

      verts.push(
        pLS.x, pLS.y, pLS.z,
        pLE.x, pLE.y, pLE.z,
        pCE.x, pCE.y, pCE.z,
        pRE.x, pRE.y, pRE.z,
        pRS.x, pRS.y, pRS.z
      );
      uvs.push(
        -0.15, t * 5.4,
        0.0, t * 5.4,
        0.5, t * 5.4,
        1.0, t * 5.4,
        1.15, t * 5.4
      );
      if (i < segsD) {
        const k = i * 5;
        const n = k + 5;
        for (let s = 0; s < 4; s++) {
          idx.push(k + s, n + s, k + s + 1, k + s + 1, n + s, n + s + 1);
        }
      }
    }
    const driveGeo = new THREE.BufferGeometry();
    driveGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    driveGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    driveGeo.setIndex(idx);
    driveGeo.computeVertexNormals();
    const driveMesh = new THREE.Mesh(driveGeo, mats.cobbleDrive);
    driveMesh.receiveShadow = true;
    group.add(driveMesh);
  }

  // Instanced irregular granite cobbles strictly clamped inside driveway (ZERO stones on B242 asphalt!)
  const cobbleGeo = new THREE.DodecahedronGeometry(0.18, 0);
  cobbleGeo.scale(1.3, 0.22, 1.0);
  const cobbleMat = new THREE.MeshStandardMaterial({
    color: '#76746b',
    roughness: 0.94,
    metalness: 0.02,
  });
  const cobbleCount = 195;
  const cobbles = new THREE.InstancedMesh(cobbleGeo, cobbleMat, cobbleCount);
  cobbles.receiveShadow = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < cobbleCount; i++) {
    let x;
    let y;
    let z;
    if (i < 18) {
      // Sparse organic transition stones tapering into front yard dirt
      z = 6.9 + Math.random() * 1.1;
      x = 1.5 + (Math.random() - 0.5) * 3.1;
      y = getTerrainHeight(x, z) + 0.012;
    } else {
      const t = 0.03 + Math.random() * 0.85;
      const pL = DRIVE_L_TOP.clone().lerp(DRIVE_L_BOT, t);
      const pR = DRIVE_R_TOP.clone().lerp(DRIVE_R_BOT, t);
      const u = 0.08 + Math.random() * 0.84;
      const pt = pL.lerp(pR, u);
      x = pt.x;
      z = pt.z;
      const topFeather = -0.025 * (1 - smoothstep(0.0, 0.08, t));
      const botDip = -0.006 * smoothstep(0.88, 1.0, t);
      const crown = 0.036 * smoothstep(0.0, 0.08, t) * (1 - smoothstep(0.88, 1.0, t));
      const crownFactor = 1.0 - 0.35 * Math.abs(u * 2 - 1);
      const driveSurfY = Math.max(-2.356, getDriveHeight(z) + topFeather + crown * crownFactor + botDip);
      y = Math.max(getTerrainHeight(x, z), driveSurfY) + 0.014;
    }
    dummy.position.set(x, y, z);
    dummy.rotation.set(0.1, Math.random() * Math.PI, 0.04 * (Math.random() - 0.5));
    const s = 0.62 + Math.random() * 0.85;
    dummy.scale.set(s, 0.65 + Math.random() * 0.45, s * (0.65 + Math.random() * 0.45));
    dummy.updateMatrix();
    cobbles.setMatrixAt(i, dummy.matrix);
  }
  cobbles.instanceMatrix.needsUpdate = true;
  group.add(cobbles);

  // Concrete Gate Pillars aligned PARALLEL to B242 road right at entrance mouth
  const gateRotY = Math.atan2(-mouthTan.z, mouthTan.x);
  const pGateCenter = pMouth.clone().addScaledVector(mouthInward, 2.85);
  const pillarLPos = pGateCenter.clone().addScaledVector(mouthTan, -1.8);
  const pillarRPos = pGateCenter.clone().addScaledVector(mouthTan, 1.8);
  const pillarY = -2.42;

  const buildGatePillar = (x, y, z) => {
    const pGroup = new THREE.Group();
    pGroup.position.set(x, y, z);
    pGroup.rotation.y = gateRotY;
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.44, 0.56), mats.concreteWorn);
    shaft.position.y = 0.72;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.12, 0.68), mats.concreteWorn);
    neck.position.y = 1.5;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.09, 0.84), mats.concreteWorn);
    cap.position.y = 1.6;
    cap.castShadow = true;
    const topPyramid = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.2, 4), mats.concreteWorn);
    topPyramid.rotation.y = Math.PI / 4;
    topPyramid.position.y = 1.74;
    pGroup.add(shaft, neck, cap, topPyramid);
    return pGroup;
  };
  group.add(buildGatePillar(pillarLPos.x, pillarY, pillarLPos.z));
  group.add(buildGatePillar(pillarRPos.x, pillarY, pillarRPos.z));

  // Green welded steel diamond-mesh gate spanning EXACTLY between the two road-parallel pillars
  const gateGroup = new THREE.Group();
  const hingePos = pillarLPos.clone().addScaledVector(mouthTan, 0.28);
  gateGroup.position.set(hingePos.x, pillarY + 0.14, hingePos.z);
  gateGroup.rotation.y = gateRotY;
  const gW = 3.04;
  const gH = 1.28;
  const bt = 0.04;
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(gW, bt, bt), mats.gateGreen);
  topBar.position.set(gW / 2, gH, 0);
  const midBar = new THREE.Mesh(new THREE.BoxGeometry(gW, 0.03, 0.03), mats.gateGreen);
  midBar.position.set(gW / 2, gH * 0.52, 0);
  const botBar = new THREE.Mesh(new THREE.BoxGeometry(gW, bt, bt), mats.gateGreen);
  botBar.position.set(gW / 2, 0, 0);
  const leftBar = new THREE.Mesh(new THREE.BoxGeometry(bt, gH, bt), mats.gateGreen);
  leftBar.position.set(0, gH / 2, 0);
  const rightBar = new THREE.Mesh(new THREE.BoxGeometry(bt, gH, bt), mats.gateGreen);
  rightBar.position.set(gW, gH / 2, 0);
  gateGroup.add(topBar, midBar, botBar, leftBar, rightBar);

  const meshRod = new THREE.BoxGeometry(0.015, 1.55, 0.015);
  const rods = new THREE.InstancedMesh(meshRod, mats.gateGreen, 28);
  let rIdx = 0;
  for (let i = 0; i < 14; i++) {
    const px = 0.2 + i * 0.21;
    dummy.position.set(px, gH * 0.5, 0);
    dummy.rotation.set(0, 0, 0.55);
    dummy.scale.set(1, 0.85, 1);
    dummy.updateMatrix();
    rods.setMatrixAt(rIdx++, dummy.matrix);
    dummy.rotation.set(0, 0, -0.55);
    dummy.updateMatrix();
    rods.setMatrixAt(rIdx++, dummy.matrix);
  }
  rods.instanceMatrix.needsUpdate = true;
  gateGroup.add(rods);

  const curlGeo = new THREE.TorusGeometry(0.11, 0.012, 6, 14);
  for (let i = 0; i < 7; i++) {
    const curl = new THREE.Mesh(curlGeo, mats.gateGreen);
    curl.position.set(0.35 + i * 0.4, gH + 0.1, 0);
    gateGroup.add(curl);
  }
  const mailbox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.12), mats.teakWood);
  mailbox.position.set(1.75, 0.72, 0.06);
  gateGroup.add(mailbox);
  group.add(gateGroup);

  // Triangular white concrete "10 km." milepost RIGHT NEXT TO the left gate pillar, facing B242 road
  const postMatFace = new THREE.MeshStandardMaterial({ map: makeMilepostCanvas(), roughness: 0.88 });
  const postSideMat = new THREE.MeshStandardMaterial({ color: '#e0ddd3', roughness: 0.9 });
  const postGroup = new THREE.Group();
  const mpPos = pillarLPos.clone().addScaledVector(mouthTan, -0.85).addScaledVector(mouthInward, -0.15);
  mpPos.y = -2.42;
  postGroup.position.copy(mpPos);
  postGroup.rotation.y = Math.atan2(-mouthInward.x, -mouthInward.z);
  const postBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.95, 0.22),
    [postSideMat, postSideMat, postSideMat, postSideMat, postMatFace, postSideMat]
  );
  postBody.position.y = 0.48;
  postBody.castShadow = true;
  postGroup.add(postBody);
  group.add(postGroup);

  // Concrete drainage channel (kanuwa) marking rear cutoff (-Z = -14.55)
  const drain = new THREE.Mesh(new THREE.BoxGeometry(19.5, 0.14, 0.42), mats.concreteWorn);
  drain.position.set(0.4, 0.03, -14.55);
  drain.receiveShadow = true;
  group.add(drain);

  return group;
}
