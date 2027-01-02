import * as THREE from 'three';

function createGableWall(width, height, thickness, material) {
  const s = new THREE.Shape();
  s.moveTo(-width / 2, 0);
  s.lineTo(width / 2, 0);
  s.lineTo(0, height);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: thickness, bevelEnabled: false });
  geo.translate(0, 0, -thickness / 2);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Helper to create a clean quad/triangle roof face with dark soffit backing
 * from world-space vertices (p0, p1, p2[, p3]) in counter-clockwise outward order.
 */
function addRoofPoly(parent, pts, mats, uvScale = 0.42) {
  const tris =
    pts.length === 4
      ? [pts[0], pts[1], pts[2], pts[0], pts[2], pts[3]]
      : [pts[0], pts[1], pts[2]];

  const pos = new Float32Array(tris.length * 3);
  const uvs = new Float32Array(tris.length * 2);

  // Planar UV projection using edge0->edge1 basis so tiles align consistently
  const origin = pts[0];
  const uDir = new THREE.Vector3().subVectors(pts[1], origin).normalize();
  const nDir = new THREE.Vector3()
    .crossVectors(
      new THREE.Vector3().subVectors(pts[1], origin),
      new THREE.Vector3().subVectors(pts[2], origin)
    )
    .normalize();
  const vDir = new THREE.Vector3().crossVectors(nDir, uDir).normalize();

  tris.forEach((p, i) => {
    pos[i * 3] = p.x;
    pos[i * 3 + 1] = p.y;
    pos[i * 3 + 2] = p.z;
    const rel = new THREE.Vector3().subVectors(p, origin);
    uvs[i * 2] = rel.dot(uDir) * uvScale;
    uvs[i * 2 + 1] = rel.dot(vDir) * uvScale;
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.computeVertexNormals();

  const topMesh = new THREE.Mesh(geo, mats.roofTile);
  topMesh.castShadow = true;
  topMesh.receiveShadow = true;
  parent.add(topMesh);

  const soffit = new THREE.Mesh(geo, mats.darkRafter);
  soffit.position.y = -0.065;
  parent.add(soffit);
  return topMesh;
}

/**
 * Traditional Kandyan pierced timber eave valance ("wadimbu")
 */
function buildWadimbuStrip(length, height = 0.24, material) {
  const shape = new THREE.Shape();
  const half = length / 2;
  shape.moveTo(-half, 0);
  shape.lineTo(half, 0);
  shape.lineTo(half, height);
  shape.lineTo(-half, height);
  shape.closePath();

  const unit = 0.44;
  const count = Math.max(1, Math.floor((length - 0.12) / unit));
  const startX = -((count - 1) * unit) / 2;
  const r = 0.056;
  const cy = height * 0.48;

  for (let i = 0; i < count; i++) {
    const cx = startX + i * unit;
    const h = new THREE.Path();
    h.absellipse(cx - r * 1.15, cy, r * 0.88, r * 0.78, 0, Math.PI * 2, false, 0);
    shape.holes.push(h);
    const h2 = new THREE.Path();
    h2.absellipse(cx + r * 1.15, cy, r * 0.88, r * 0.78, 0, Math.PI * 2, false, 0);
    shape.holes.push(h2);
  }

  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.032, bevelEnabled: false });
  geo.translate(0, 0, -0.016);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Single continuous mitered inverted-V pierced wadimbu board for the open entrance portico gable
 */
function buildGableWadimbu(halfW, riseH, stripH = 0.24, material) {
  const capClipX = 0.035;
  const capClipY = riseH - (capClipX / halfW) * riseH;
  const shape = new THREE.Shape();
  shape.moveTo(-halfW, 0);
  shape.lineTo(-capClipX, capClipY);
  shape.lineTo(capClipX, capClipY);
  shape.lineTo(halfW, 0);
  shape.lineTo(halfW, -stripH);
  shape.lineTo(0, riseH - stripH);
  shape.lineTo(-halfW, -stripH);
  shape.closePath();

  const fracs = [0.24, 0.52, 0.8];
  for (const side of [-1, 1]) {
    const ang = -side * Math.atan2(riseH, halfW);
    const dx = Math.cos(ang) * 0.044;
    const dy = Math.sin(ang) * 0.044;
    for (const f of fracs) {
      const cx = side * halfW * f;
      const cy = riseH * (1 - f) - stripH * 0.5;
      const h1 = new THREE.Path();
      h1.absellipse(cx - dx, cy - dy, 0.048, 0.038, 0, Math.PI * 2, false, ang);
      shape.holes.push(h1);
      const h2 = new THREE.Path();
      h2.absellipse(cx + dx, cy + dy, 0.048, 0.038, 0, Math.PI * 2, false, ang);
      shape.holes.push(h2);
    }
  }

  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.032, bevelEnabled: false });
  geo.translate(0, 0, -0.016);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Single continuous sloped pierced wadimbu board for the veranda side eaves
 */
function buildSlopedWadimbu(zLen, dropY, stripH = 0.24, material) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(zLen, -dropY);
  shape.lineTo(zLen, -dropY - stripH);
  shape.lineTo(0, -stripH);
  shape.closePath();

  const count = 6;
  const ang = -Math.atan2(dropY, zLen);
  const dx = Math.cos(ang) * 0.046;
  const dy = Math.sin(ang) * 0.046;
  for (let i = 0; i < count; i++) {
    const u = 0.26 + (i / (count - 1)) * (zLen - 0.52);
    const cy = -u * (dropY / zLen) - stripH * 0.5;
    const h1 = new THREE.Path();
    h1.absellipse(u - dx, cy - dy, 0.056, 0.044, 0, Math.PI * 2, false, ang);
    shape.holes.push(h1);
    const h2 = new THREE.Path();
    h2.absellipse(u + dx, cy + dy, 0.056, 0.044, 0, Math.PI * 2, false, ang);
    shape.holes.push(h2);
  }

  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.032, bevelEnabled: false });
  geo.translate(0, 0, -0.016);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Floating mid-height diagonal cross-lattice veranda screen
 * Slats strictly trimmed flush inside the cream frame rails.
 */
function buildLatticeScreen(width, height = 0.64, mats) {
  const g = new THREE.Group();
  const frameT = 0.052;
  const depth = 0.042;

  const topRail = new THREE.Mesh(new THREE.BoxGeometry(width, frameT, depth), mats.latticeCream);
  topRail.position.y = height / 2 - frameT / 2;
  topRail.castShadow = true;
  const botRail = new THREE.Mesh(new THREE.BoxGeometry(width, frameT, depth), mats.latticeCream);
  botRail.position.y = -height / 2 + frameT / 2;
  botRail.castShadow = true;
  g.add(topRail, botRail);

  const stL = new THREE.Mesh(new THREE.BoxGeometry(0.045, height + 0.14, depth + 0.008), mats.latticeCream);
  stL.position.x = -width / 2 + 0.022;
  const stR = new THREE.Mesh(new THREE.BoxGeometry(0.045, height + 0.14, depth + 0.008), mats.latticeCream);
  stR.position.x = width / 2 - 0.022;
  g.add(stL, stR);

  const cStile = new THREE.Shape();
  cStile.moveTo(-0.052, -height / 2 - 0.055);
  cStile.quadraticCurveTo(0, -height / 2 - 0.115, 0.052, -height / 2 - 0.055);
  cStile.lineTo(0.052, height / 2 + 0.055);
  cStile.quadraticCurveTo(0, height / 2 + 0.115, -0.052, height / 2 + 0.055);
  cStile.closePath();

  const hTop = new THREE.Path();
  hTop.absarc(0, height / 2 + 0.028, 0.022, 0, Math.PI * 2, true);
  cStile.holes.push(hTop);
  const hBot = new THREE.Path();
  hBot.absarc(0, -height / 2 - 0.028, 0.022, 0, Math.PI * 2, true);
  cStile.holes.push(hBot);
  const hMid = new THREE.Path();
  hMid.moveTo(-0.014, -height * 0.24);
  hMid.lineTo(0.014, -height * 0.24);
  hMid.lineTo(0.014, height * 0.24);
  hMid.lineTo(-0.014, height * 0.24);
  hMid.closePath();
  cStile.holes.push(hMid);

  const stileGeo = new THREE.ExtrudeGeometry(cStile, { depth: depth + 0.006, bevelEnabled: false });
  stileGeo.translate(0, 0, -(depth + 0.006) / 2);
  const midStile = new THREE.Mesh(stileGeo, mats.latticeCream);
  midStile.castShadow = true;
  g.add(midStile);

  // Exact Liang-Barsky 45° diagonal line-vs-rectangle clipping so every slat meets the frame cleanly
  const yBot = -height / 2 + frameT - 0.012;
  const yTop = height / 2 - frameT + 0.012;
  const panelBounds = [
    { xMin: -width / 2 + 0.04, xMax: -0.048 },
    { xMin: 0.048, xMax: width / 2 - 0.04 },
  ];
  const slatGeo = new THREE.BoxGeometry(0.014, 1.0, 0.014);
  const dummy = new THREE.Object3D();
  const transforms = [];
  const clusterStep = 0.24;

  for (const { xMin, xMax } of panelBounds) {
    for (const slope of [1, -1]) {
      const cStart = slope > 0 ? xMin - yTop : xMin + yBot;
      const cEnd = slope > 0 ? xMax - yBot : xMax + yTop;
      for (let c = cStart + 0.08; c < cEnd; c += clusterStep) {
        for (let sub = 0; sub < 3; sub++) {
          const offsetC = c + sub * 0.025;
          // Parametrize line as x = offsetC + t, y = slope * t
          const txMin = xMin - offsetC;
          const txMax = xMax - offsetC;
          const tyMin = slope > 0 ? yBot : -yTop;
          const tyMax = slope > 0 ? yTop : -yBot;
          const tMin = Math.max(txMin, tyMin);
          const tMax = Math.min(txMax, tyMax);
          const span = tMax - tMin;
          if (span < 0.06) continue;
          const midT = (tMin + tMax) * 0.5;
          transforms.push({
            x: offsetC + midT,
            y: slope * midT,
            z: slope > 0 ? -0.008 : 0.008,
            rotZ: slope > 0 ? -Math.PI / 4 : Math.PI / 4,
            len: span * Math.SQRT2,
          });
        }
      }
    }
  }

  const inst = new THREE.InstancedMesh(slatGeo, mats.latticeCream, Math.max(1, transforms.length));
  inst.castShadow = true;
  transforms.forEach((tr, i) => {
    dummy.position.set(tr.x, tr.y, tr.z);
    dummy.rotation.set(0, 0, tr.rotZ);
    dummy.scale.set(1, tr.len, 1);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  });
  inst.instanceMatrix.needsUpdate = true;
  g.add(inst);

  return g;
}

/**
 * Reusable Kandyan Heritage Window with dark interior backing, segmental-arch header,
 * floral frosted transom glass, 7 white iron security bars, and paired dark teak shutters.
 */
function buildKandyanWindow(w, h, mats, options = {}) {
  const { openLeft = 1.85, openRight = 1.85, bars = 7, isCasement = false } = options;
  const g = new THREE.Group();

  const back = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.02, h - 0.02), mats.darkInterior);
  back.position.z = 0.012;
  g.add(back);

  if (!isCasement) {
    const archShape = new THREE.Shape();
    archShape.moveTo(-w / 2 - 0.05, h / 2);
    archShape.lineTo(w / 2 + 0.05, h / 2);
    archShape.quadraticCurveTo(0, h / 2 + 0.16, -w / 2 - 0.05, h / 2);
    const arch = new THREE.Mesh(new THREE.ExtrudeGeometry(archShape, { depth: 0.06, bevelEnabled: false }), mats.limewashWall);
    arch.position.z = 0.0;
    g.add(arch);
  }

  const ft = 0.065;
  const fd = 0.12;
  const frameTop = new THREE.Mesh(new THREE.BoxGeometry(w + ft * 2, ft, fd), mats.teakWood);
  frameTop.position.set(0, h / 2 + ft / 2, 0.02);
  const frameBot = new THREE.Mesh(new THREE.BoxGeometry(w + ft * 2 + 0.04, ft + 0.02, fd + 0.05), mats.teakWood);
  frameBot.position.set(0, -h / 2 - ft / 2, 0.03);
  const frameL = new THREE.Mesh(new THREE.BoxGeometry(ft, h, fd), mats.teakWood);
  frameL.position.set(-w / 2 - ft / 2, 0, 0.02);
  const frameR = new THREE.Mesh(new THREE.BoxGeometry(ft, h, fd), mats.teakWood);
  frameR.position.set(w / 2 + ft / 2, 0, 0.02);
  g.add(frameTop, frameBot, frameL, frameR);

  const transomH = isCasement ? 0 : h * 0.24;
  if (!isCasement) {
    const transBar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.055, fd * 0.8), mats.teakWood);
    transBar.position.set(0, h / 2 - transomH, 0.025);
    g.add(transBar);

    const glass = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.02, transomH - 0.03), mats.frostedGlass);
    glass.position.set(0, h / 2 - transomH / 2, 0.028);
    g.add(glass);

    const openH = h - transomH - 0.04;
    const barGeo = new THREE.CylinderGeometry(0.013, 0.013, openH, 6);
    for (let i = 0; i < bars; i++) {
      const t = bars === 1 ? 0 : i / (bars - 1) - 0.5;
      const bar = new THREE.Mesh(barGeo, mats.ironWhite);
      bar.position.set(t * (w - 0.14), -transomH / 2, 0.042);
      bar.castShadow = true;
      g.add(bar);
    }
  } else {
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.04, h - 0.04), mats.frostedGlass);
    glass.position.set(0, 0, 0.025);
    g.add(glass);
  }

  const leafW = w / 2 - 0.01;
  const leafH = h - transomH - 0.02;
  const makeShutterLeaf = () => {
    const lg = new THREE.Group();
    const panel = new THREE.Mesh(new THREE.BoxGeometry(leafW, leafH, 0.04), mats.teakWood);
    panel.castShadow = true;
    panel.receiveShadow = true;
    lg.add(panel);
    const rTop = new THREE.Mesh(new THREE.BoxGeometry(leafW * 0.62, leafH * 0.34, 0.052), mats.darkRafter);
    rTop.position.set(0, leafH * 0.21, 0);
    const rBot = new THREE.Mesh(new THREE.BoxGeometry(leafW * 0.62, leafH * 0.34, 0.052), mats.darkRafter);
    rBot.position.set(0, -leafH * 0.21, 0);
    lg.add(rTop, rBot);
    const hTop = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.028, 0.056), mats.ironBlack);
    hTop.position.set(-leafW * 0.35, leafH * 0.34, 0);
    const hBot = hTop.clone();
    hBot.position.y = -leafH * 0.34;
    lg.add(hTop, hBot);
    return lg;
  };

  const leftPivot = new THREE.Group();
  leftPivot.position.set(-w / 2, -transomH / 2, 0.055);
  const leftLeaf = makeShutterLeaf();
  leftLeaf.position.set(leafW / 2, 0, 0);
  leftPivot.add(leftLeaf);
  leftPivot.rotation.y = -openLeft;
  g.add(leftPivot);

  const rightPivot = new THREE.Group();
  rightPivot.position.set(w / 2, -transomH / 2, 0.055);
  const rightLeaf = makeShutterLeaf();
  rightLeaf.scale.x = -1;
  rightLeaf.position.set(-leafW / 2, 0, 0);
  rightPivot.add(rightLeaf);
  rightPivot.rotation.y = openRight;
  g.add(rightPivot);

  return g;
}

/**
 * Wide 3-pane horizontal kitchen casement window (review_6786/frame_037)
 */
function buildTripleKitchenWindow(w, h, mats) {
  const g = new THREE.Group();
  const back = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.04, h - 0.04), mats.darkInterior);
  back.position.z = 0.012;
  g.add(back);

  const ft = 0.06;
  const fd = 0.1;
  const top = new THREE.Mesh(new THREE.BoxGeometry(w + ft * 2, ft, fd), mats.teakWood);
  top.position.set(0, h / 2 + ft / 2, 0.02);
  const bot = top.clone();
  bot.position.y = -h / 2 - ft / 2;
  const left = new THREE.Mesh(new THREE.BoxGeometry(ft, h, fd), mats.teakWood);
  left.position.set(-w / 2 - ft / 2, 0, 0.02);
  const right = left.clone();
  right.position.x = w / 2 + ft / 2;
  g.add(top, bot, left, right);

  const paneW = (w - ft * 2) / 3;
  [-paneW - ft, 0, paneW + ft].forEach((px, i) => {
    if (i < 2) {
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.045, h, fd * 0.9), mats.teakWood);
      mullion.position.set(px + paneW / 2 + ft / 2, 0, 0.02);
      g.add(mullion);
    }
    const paneGroup = new THREE.Group();
    paneGroup.position.set(px - paneW / 2, 0, 0.04);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(paneW - 0.03, h - 0.04, 0.03), mats.teakWood);
    frame.position.x = paneW / 2;
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(paneW - 0.12, h - 0.14), mats.frostedGlass);
    glass.position.set(paneW / 2, 0, 0.02);
    paneGroup.add(frame, glass);
    if (i === 1) paneGroup.rotation.y = -0.95;
    g.add(paneGroup);
  });

  const pipeGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.85, 6);
  const p1 = new THREE.Mesh(pipeGeo, mats.ironWhite);
  p1.position.set(-0.22, -h / 2 - 0.52, 0.06);
  const p2 = new THREE.Mesh(pipeGeo, mats.ironWhite);
  p2.position.set(-0.08, -h / 2 - 0.52, 0.06);
  g.add(p1, p2);
  return g;
}

function makeRafterGeometry(length, height = 0.11, thickness = 0.05) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(length - 0.18, 0);
  s.quadraticCurveTo(length - 0.06, 0.0, length, height * 0.45);
  s.lineTo(length, height);
  s.lineTo(0, height);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: thickness, bevelEnabled: false });
  geo.translate(0, 0, -thickness / 2);
  return geo;
}

function addRidgeCaps(parent, start, end, mat) {
  // Ensure ridge/hip tile material renders cleanly on both draped sides
  if (mat && mat.side !== THREE.DoubleSide) {
    mat.side = THREE.DoubleSide;
    mat.needsUpdate = true;
  }

  const len = start.distanceTo(end);
  const count = Math.max(2, Math.floor(len / 0.34));
  const step = len / count;

  // Symmetric half-round cap arching downward on BOTH ±X sides when rotated onto +Z axis:
  // CylinderGeometry axis is +Y, theta=0 is +Z. rotateX(-PI/2) maps +Y -> -Z and +Z (crest) -> +Y.
  const capGeo = new THREE.CylinderGeometry(
    0.115,
    0.125,
    step * 1.12,
    10,
    1,
    false,
    -Math.PI * 0.58,
    Math.PI * 1.16
  );
  capGeo.rotateX(-Math.PI / 2);

  const inst = new THREE.InstancedMesh(capGeo, mat, count);
  inst.castShadow = true;
  inst.receiveShadow = true;

  // Twist-free orthonormal basis so hip caps never roll sideways into vertical fins
  const dir = new THREE.Vector3().subVectors(end, start).normalize();
  const worldUp = new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3().crossVectors(worldUp, dir);
  if (right.lengthSq() < 1e-6) {
    right.set(1, 0, 0);
  } else {
    right.normalize();
  }
  const up = new THREE.Vector3().crossVectors(dir, right).normalize();
  const basis = new THREE.Matrix4().makeBasis(right, up, dir);
  const quat = new THREE.Quaternion().setFromRotationMatrix(basis);

  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    dummy.position.lerpVectors(start, end, t);
    dummy.position.addScaledVector(up, 0.015);
    dummy.quaternion.copy(quat);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  }
  inst.instanceMatrix.needsUpdate = true;
  parent.add(inst);
}

function addRoofSlope(parent, width, slopeLen, mats, pos, rotX, rotY = 0) {
  const g = new THREE.Group();
  g.position.copy(pos);
  g.rotation.order = 'YXZ';
  g.rotation.y = rotY;
  g.rotation.x = rotX;

  const tileDeck = new THREE.Mesh(new THREE.BoxGeometry(width, 0.08, slopeLen), mats.roofTile);
  tileDeck.castShadow = true;
  tileDeck.receiveShadow = true;
  g.add(tileDeck);

  const soffit = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.06, slopeLen - 0.06), mats.darkRafter);
  soffit.rotation.x = Math.PI / 2;
  soffit.position.y = -0.048;
  g.add(soffit);

  const spacing = 0.56;
  const rCount = Math.max(2, Math.floor(width / spacing));
  const rGeo = makeRafterGeometry(slopeLen + 0.04, 0.1, 0.05);
  rGeo.rotateY(-Math.PI / 2);
  const rafters = new THREE.InstancedMesh(rGeo, mats.darkRafter, rCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < rCount; i++) {
    const x = -width / 2 + 0.24 + (i / (rCount - 1)) * (width - 0.48);
    dummy.position.set(x, -0.13, -slopeLen / 2 - 0.01);
    dummy.updateMatrix();
    rafters.setMatrixAt(i, dummy.matrix);
  }
  rafters.instanceMatrix.needsUpdate = true;
  g.add(rafters);

  parent.add(g);
  return g;
}

/**
 * Valley-clipped North (+X) projecting cross-gable roof.
 * Terminates STRICTLY FLUSH along lower North slope:
 *   lowerNorthY(x) = 4.48 - (1.30 / 2.95) * (x - 3.00)
 */
function addValleyClippedGable(parent, centerZ, xFront, halfSpanZ, ridgeY, eaveY, mats) {
  const xRidgeHit = 3.0 + ((4.48 - ridgeY) * 2.95) / 1.3;
  const xEaveHit = 3.0 + ((4.48 - eaveY) * 2.95) / 1.3;

  addRoofPoly(
    parent,
    [
      new THREE.Vector3(xRidgeHit, ridgeY, centerZ),
      new THREE.Vector3(xFront, ridgeY, centerZ),
      new THREE.Vector3(xFront, eaveY, centerZ + halfSpanZ),
      new THREE.Vector3(xEaveHit, eaveY, centerZ + halfSpanZ),
    ],
    mats
  );
  addRoofPoly(
    parent,
    [
      new THREE.Vector3(xFront, ridgeY, centerZ),
      new THREE.Vector3(xRidgeHit, ridgeY, centerZ),
      new THREE.Vector3(xEaveHit, eaveY, centerZ - halfSpanZ),
      new THREE.Vector3(xFront, eaveY, centerZ - halfSpanZ),
    ],
    mats
  );

  addRidgeCaps(
    parent,
    new THREE.Vector3(xRidgeHit + 0.08, ridgeY + 0.01, centerZ),
    new THREE.Vector3(xFront - 0.04, ridgeY + 0.01, centerZ),
    mats.ridgeTile
  );

  [1, -1].forEach((side) => {
    const start = new THREE.Vector3(xFront, ridgeY, centerZ);
    const end = new THREE.Vector3(xFront, eaveY, centerZ + side * halfSpanZ);
    const len = start.distanceTo(end);
    const barge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.13, len), mats.darkRafter);
    barge.position.lerpVectors(start, end, 0.5);
    barge.position.x = xFront - 0.04;
    barge.position.y -= 0.05;
    barge.rotation.x = side * Math.atan2(ridgeY - eaveY, halfSpanZ);
    parent.add(barge);
  });

  // Pierced white chevron wadimbu board on North projecting cross-gable front
  const gWad = buildGableWadimbu(halfSpanZ, ridgeY - eaveY, 0.22, mats.columnCream);
  gWad.rotation.y = Math.PI / 2;
  gWad.position.set(xFront + 0.015, eaveY, centerZ);
  parent.add(gWad);

  const halfWallW = 1.35;
  const baseY = 3.18;
  const shoulderY = ridgeY - ((ridgeY - eaveY) / halfSpanZ) * halfWallW - 0.048 - baseY;
  const apexY = ridgeY - 0.048 - baseY;
  const gShape = new THREE.Shape();
  gShape.moveTo(-halfWallW, 0);
  gShape.lineTo(halfWallW, 0);
  gShape.lineTo(halfWallW, shoulderY);
  gShape.lineTo(0, apexY);
  gShape.lineTo(-halfWallW, shoulderY);
  gShape.closePath();
  const gGeo = new THREE.ExtrudeGeometry(gShape, { depth: 0.38, bevelEnabled: false });
  gGeo.translate(0, 0, -0.19);
  const gWall = new THREE.Mesh(gGeo, mats.limewashWall);
  gWall.castShadow = true;
  gWall.receiveShadow = true;
  gWall.rotation.y = Math.PI / 2;
  gWall.position.set(5.38, baseY, centerZ);
  parent.add(gWall);
}

export function buildHouse(mats) {
  const group = new THREE.Group();
  group.name = 'AmbagaspitiyaWalawwa';

  // ===== 1. PLINTH, VERANDA ("ISTHOPPUWA") & SEMI-CIRCULAR STEP =====
  const verandaSlab = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.34, 2.75), mats.concreteStep);
  verandaSlab.position.set(1.5, 0.17, 4.375);
  verandaSlab.receiveShadow = true;
  verandaSlab.castShadow = true;
  group.add(verandaSlab);

  const verandaTop = new THREE.Mesh(new THREE.PlaneGeometry(7.76, 2.7), mats.verandaFloor);
  verandaTop.rotation.x = -Math.PI / 2;
  verandaTop.position.set(1.5, 0.345, 4.375);
  verandaTop.receiveShadow = true;
  group.add(verandaTop);

  // Semi-circular front entrance step ("pila") CENTERED at x = +1.50, projecting OUTWARD (+Z)
  const stepShape = new THREE.Shape();
  stepShape.absarc(0, 0, 1.24, 0, Math.PI, false);
  stepShape.closePath();
  const stepGeo = new THREE.ExtrudeGeometry(stepShape, { depth: 0.17, bevelEnabled: false });
  stepGeo.rotateX(Math.PI / 2);
  const stepMesh = new THREE.Mesh(stepGeo, mats.concreteStep);
  stepMesh.position.set(1.5, 0.17, 5.75);
  stepMesh.receiveShadow = true;
  stepMesh.castShadow = true;
  group.add(stepMesh);

  const mat1 = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.018, 0.38), mats.coirMat);
  mat1.position.set(1.18, 0.18, 6.26);
  const mat2 = mat1.clone();
  mat2.position.set(1.82, 0.18, 6.26);
  const matDoor = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.018, 0.48), mats.coirMat);
  matDoor.position.set(-0.935, 0.355, 3.4);
  group.add(mat1, mat2, matDoor);

  // Perimeter concrete walkways
  const southApron = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.18, 14.66), mats.pilaBrown);
  southApron.position.set(-5.69, 0.09, -3.45);
  southApron.receiveShadow = true;
  southApron.castShadow = true;
  const southFrontApron = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.18, 0.585), mats.pilaBrown);
  southFrontApron.position.set(-3.9, 0.09, 3.5875);
  southFrontApron.receiveShadow = true;
  southFrontApron.castShadow = true;
  // Continuous straight rear concrete plinth strip running full straight West wall ONLY (x = -5.40..+0.40)
  const rearApron = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.18, 0.58), mats.pilaBrown);
  rearApron.position.set(-2.5, 0.09, -10.49);
  rearApron.receiveShadow = true;
  rearApron.castShadow = true;
  // Front veranda corridor in chocolate dark brown (4mm below grey semi-circular step top)
  const verandaFrontCorridor = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.166, 0.53), mats.pilaBrown);
  verandaFrontCorridor.position.set(1.5, 0.083, 6.015);
  verandaFrontCorridor.receiveShadow = true;
  verandaFrontCorridor.castShadow = true;
  // North lattice-area corridor ONLY (z = 3.00..6.28, flush with verandaFrontCorridor at NE corner)
  const verandaNorthCorridor = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.166, 3.28), mats.pilaBrown);
  verandaNorthCorridor.position.set(5.69, 0.083, 4.64);
  verandaNorthCorridor.receiveShadow = true;
  verandaNorthCorridor.castShadow = true;
  // South veranda side corridor connecting southFrontApron seamlessly to verandaFrontCorridor
  const verandaSouthCorridor = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.166, 2.4), mats.pilaBrown);
  verandaSouthCorridor.position.set(-2.69, 0.083, 5.08);
  verandaSouthCorridor.receiveShadow = true;
  verandaSouthCorridor.castShadow = true;
  group.add(
    southApron,
    southFrontApron,
    rearApron,
    verandaFrontCorridor,
    verandaNorthCorridor,
    verandaSouthCorridor
  );

  // ===== 2. MAIN HOUSE MASSING & NORTH TWIN-GABLE PROJECTIONS =====
  const mainBody = new THREE.Mesh(new THREE.BoxGeometry(10.6, 3.22, 9.2), mats.limewashWall);
  mainBody.position.set(-0.1, 1.61, -1.6);
  mainBody.castShadow = true;
  mainBody.receiveShadow = true;
  group.add(mainBody);

  // Slight front-South bedroom bay OUTSIDE veranda roof (x = -5.4 to -2.4)
  const southFrontBay = new THREE.Mesh(new THREE.BoxGeometry(3.0, 3.16, 0.35), mats.limewashWall);
  southFrontBay.position.set(-3.9, 1.58, 3.12);
  southFrontBay.castShadow = true;
  southFrontBay.receiveShadow = true;
  group.add(southFrontBay);

  // North (+X) twin projecting gable bays framing recessed straight middle wall
  const northGableBayF = new THREE.Mesh(new THREE.BoxGeometry(0.38, 3.22, 2.7), mats.limewashWall);
  northGableBayF.position.set(5.38, 1.61, 1.35);
  northGableBayF.castShadow = true;
  northGableBayF.receiveShadow = true;
  const northGableBayR = new THREE.Mesh(new THREE.BoxGeometry(0.38, 3.22, 2.7), mats.limewashWall);
  northGableBayR.position.set(5.38, 1.61, -4.75);
  northGableBayR.castShadow = true;
  northGableBayR.receiveShadow = true;
  group.add(northGableBayF, northGableBayR);

  // ===== 3. UPPER-STORY LOFT ("UDA THATTUWA") BOX (balanced height: y = 3.22..5.62m) =====
  const loftBox = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.4, 8.2), mats.creamWall);
  loftBox.position.set(0.7, 4.42, -1.5);
  loftBox.castShadow = true;
  loftBox.receiveShadow = true;
  group.add(loftBox);

  // ===== 4. CONTINUOUS STRAIGHT REAR WALL — NO L-BEND! (IMG_6783/frame_129, frame_139) =====
  // Kitchen section: x = -2.85 to +0.40 (z = -6.20 to -10.20), wall height 2.38m STRICTLY BELOW roof!
  const kitchenWing = new THREE.Mesh(new THREE.BoxGeometry(3.25, 2.38, 4.0), mats.creamWall);
  kitchenWing.position.set(-1.225, 1.19, -8.2);
  kitchenWing.castShadow = true;
  kitchenWing.receiveShadow = true;
  group.add(kitchenWing);

  // Clean right-triangle filler wall on East side (x = +0.39) tucked 0.06m BELOW kitchen roof!
  const kTri = new THREE.Shape();
  kTri.moveTo(-10.18, 2.36);
  kTri.lineTo(-6.2, 2.36);
  kTri.lineTo(-6.2, 3.36);
  kTri.closePath();
  const kTriGeo = new THREE.ExtrudeGeometry(kTri, { depth: 0.14, bevelEnabled: false });
  kTriGeo.rotateY(-Math.PI / 2);
  const kSideGable = new THREE.Mesh(kTriGeo, mats.creamWall);
  kSideGable.position.set(0.4, 0, 0);
  group.add(kSideGable);

  // Attached Toilet Annex — FLUSH at z = -10.20 (ONE SINGLE CONTINUOUS STRAIGHT WEST WALL!)
  const annex = new THREE.Mesh(new THREE.BoxGeometry(2.55, 2.45, 4.0), mats.annexWall);
  annex.position.set(-4.125, 1.225, -8.2);
  annex.castShadow = true;
  annex.receiveShadow = true;
  group.add(annex);

  // Flat concrete roof slab holding the 2 ribbed black water tanks (cleanly above annex)
  const annexSlab = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.14, 3.85), mats.concreteWorn);
  annexSlab.position.set(-4.125, 2.52, -8.55);
  annexSlab.castShadow = true;
  group.add(annexSlab);

  // Kitchen exterior wooden door on the straight West wall (x = -0.45, z = -10.21)
  const kDoorGroup = new THREE.Group();
  kDoorGroup.position.set(-0.45, 1.0, -10.21);
  kDoorGroup.rotation.y = Math.PI;
  const kDoorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.96, 2.0, 0.1), mats.teakWood);
  const kDoorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.88, 0.12), mats.darkRafter);
  kDoorPanel.position.y = -0.02;
  kDoorGroup.add(kDoorFrame, kDoorPanel);
  group.add(kDoorGroup);

  // Toilet annex doorway facing West (-Z) on the SAME straight wall (x = -4.05, z = -10.21)
  const annexDoor = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 1.94), mats.darkInterior);
  annexDoor.position.set(-4.05, 0.99, -10.21);
  annexDoor.rotation.y = Math.PI;
  group.add(annexDoor);

  // Upright sheltering curved terracotta clay-tile mini-awning anchored solidly into annex wall (-Z)
  const awningGeo = new THREE.CylinderGeometry(0.54, 0.54, 1.12, 12, 1, true, Math.PI * 0.5, Math.PI * 0.45);
  awningGeo.rotateZ(Math.PI / 2);
  const awning = new THREE.Mesh(awningGeo, mats.roofTile);
  awning.position.set(-4.05, 1.72, -10.18);
  awning.castShadow = true;
  group.add(awning);
  [-0.52, 0.52].forEach((ox) => {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.04, 0.5), mats.darkRafter);
    bracket.position.set(-4.05 + ox, 1.88, -10.44);
    bracket.castShadow = true;
    group.add(bracket);
  });

  // Wall vent + framed wall mirror on South-west side of annex (x = -5.41, facing -X)
  const annexVent = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.2, 0.45), mats.darkInterior);
  annexVent.position.set(-5.41, 2.06, -9.15);
  const mirrorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.85, 0.48), mats.teakWood);
  mirrorFrame.position.set(-5.42, 1.35, -9.15);
  const mirrorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.77), mats.glassClear);
  mirrorGlass.rotation.y = -Math.PI / 2;
  mirrorGlass.position.set(-5.45, 1.35, -9.15);
  group.add(annexVent, mirrorFrame, mirrorGlass);

  // 2 Black Ribbed Plastic Water Tanks atop toilet slab (1,000 L + 300 L)
  const makeWaterTank = (radius, height) => {
    const pts = [new THREE.Vector2(0, 0), new THREE.Vector2(radius, 0)];
    for (let i = 0; i < 5; i++) {
      const y0 = (i / 5) * height * 0.88 + 0.04;
      pts.push(new THREE.Vector2(radius, y0));
      pts.push(new THREE.Vector2(radius + 0.024, y0 + 0.03));
      pts.push(new THREE.Vector2(radius, y0 + 0.06));
    }
    pts.push(new THREE.Vector2(radius * 0.96, height * 0.92));
    pts.push(new THREE.Vector2(radius * 0.42, height));
    pts.push(new THREE.Vector2(radius * 0.38, height + 0.07));
    pts.push(new THREE.Vector2(0, height + 0.07));
    const mesh = new THREE.Mesh(new THREE.LatheGeometry(pts, 16), mats.waterTankBlack);
    mesh.castShadow = true;
    return mesh;
  };
  const tankBig = makeWaterTank(0.54, 1.24);
  tankBig.position.set(-3.55, 2.59, -8.35);
  const tankSmall = makeWaterTank(0.38, 0.88);
  tankSmall.position.set(-4.65, 2.59, -9.05);
  const tankPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.12, 6), mats.ironWhite);
  tankPipe.rotation.z = Math.PI / 2;
  tankPipe.rotation.y = 0.52;
  tankPipe.position.set(-4.1, 3.22, -8.7);
  group.add(tankBig, tankSmall, tankPipe);

  // Compact concrete 3-vent smoke-box hood tucked cleanly at kitchen edge
  const ventBox = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.58, 0.65), mats.annexWall);
  ventBox.position.set(-2.35, 2.95, -9.2);
  const ventCap = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.08, 0.88), mats.concreteWorn);
  ventCap.position.set(-2.35, 3.28, -9.2);
  group.add(ventBox, ventCap);
  // 3 dark horizontal smoke-vent slots on rear (-Z) face of smoke-box hood
  [2.80, 2.95, 3.10].forEach((sy) => {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.055, 0.06), mats.darkInterior);
    slot.position.set(-2.35, sy, -9.52);
    group.add(slot);
  });

  // Wide 3-pane horizontal casement kitchen window on INNER courtyard wall facing +X (x = +0.41)
  const kitchenWin = buildTripleKitchenWindow(1.75, 0.82, mats);
  kitchenWin.rotation.y = Math.PI / 2;
  kitchenWin.position.set(0.41, 1.44, -8.2);
  group.add(kitchenWin);

  // Outdoor Concrete Bathing Tank ("nana tankiya") — OPEN & UNOBSTRUCTED facing straight rear wall!
  const btGroup = new THREE.Group();
  btGroup.position.set(-2.55, 0, -12.35);
  const btW = 2.1;
  const btD = 1.65;
  const btH = 0.92;
  const btPad = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.1, 2.3), mats.concreteStep);
  btPad.position.set(0, 0.05, 0.08);
  btPad.receiveShadow = true;
  btGroup.add(btPad);

  const btWalls = [
    new THREE.Mesh(new THREE.BoxGeometry(btW, btH, 0.16), mats.concreteWorn),
    new THREE.Mesh(new THREE.BoxGeometry(btW, btH, 0.16), mats.concreteWorn),
    new THREE.Mesh(new THREE.BoxGeometry(0.16, btH, btD), mats.concreteWorn),
    new THREE.Mesh(new THREE.BoxGeometry(0.16, btH, btD), mats.concreteWorn),
  ];
  btWalls[0].position.set(0, btH / 2, btD / 2 - 0.08);
  btWalls[1].position.set(0, btH / 2, -btD / 2 + 0.08);
  btWalls[2].position.set(-btW / 2 + 0.08, btH / 2, 0);
  btWalls[3].position.set(btW / 2 - 0.08, btH / 2, 0);
  btWalls.forEach((w) => {
    w.castShadow = true;
    w.receiveShadow = true;
    btGroup.add(w);
  });
  const btWater = new THREE.Mesh(new THREE.PlaneGeometry(btW - 0.32, btD - 0.32), mats.waterSurface);
  btWater.rotation.x = -Math.PI / 2;
  btWater.position.y = 0.78;
  btGroup.add(btWater);
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.28, 10), mats.waterTankBlack);
  bucket.position.set(-0.65, btH + 0.14, 0.68);
  bucket.castShadow = true;
  btGroup.add(bucket);
  group.add(btGroup);

  // Small rusty burn barrel beside rear edge
  const barrelMat = new THREE.MeshStandardMaterial({ color: '#5c3c2a', roughness: 0.92, metalness: 0.35 });
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.85, 10), barrelMat);
  barrel.position.set(0.15, 0.425, -12.6);
  barrel.castShadow = true;
  group.add(barrel);

  // ===== 5. VERANDA COLUMNS, EAVE BEAM & FLOATING DIAGONAL LATTICE SCREENS =====
  const buildColumn = (x, z) => {
    const cg = new THREE.Group();
    cg.position.set(x, 0.34, z);
    // cap2 top strictly at local y = 2.26 -> world y = 2.60m (well below veranda roof!)
    const pts = [
      new THREE.Vector2(0.21, 0),
      new THREE.Vector2(0.21, 0.06),
      new THREE.Vector2(0.175, 0.09),
      new THREE.Vector2(0.165, 2.02),
      new THREE.Vector2(0.19, 2.07),
      new THREE.Vector2(0.22, 2.12),
    ];
    const shaft = new THREE.Mesh(new THREE.LatheGeometry(pts, 18), mats.columnCream);
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    cg.add(shaft);
    const cap1 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.46), mats.columnCream);
    cap1.position.y = 2.15;
    const cap2 = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.08, 0.54), mats.columnCream);
    cap2.position.y = 2.22;
    cap2.castShadow = true;
    cg.add(cap1, cap2);
    return cg;
  };

  [-2.15, 0.28, 2.72, 5.15].forEach((cx) => group.add(buildColumn(cx, 5.52)));

  // Continuous dark teak eave beam resting cleanly on column capitals (y = 2.60..2.70m)
  const eaveBeam = new THREE.Mesh(new THREE.BoxGeometry(7.7, 0.1, 0.16), mats.darkRafter);
  eaveBeam.position.set(1.5, 2.65, 5.52);
  eaveBeam.castShadow = true;
  eaveBeam.receiveShadow = true;
  group.add(eaveBeam);

  // Floating lattice screens in LEFT & RIGHT bays (MIDDLE bay Col2-Col3 OPEN behind centered pila!)
  const latSouthReturn = buildLatticeScreen(2.25, 0.64, mats);
  latSouthReturn.rotation.y = Math.PI / 2;
  latSouthReturn.position.set(-2.15, 1.66, 4.25);

  const latLeft = buildLatticeScreen(2.08, 0.64, mats);
  latLeft.position.set(-0.935, 1.66, 5.52);

  const latFarR = buildLatticeScreen(2.08, 0.64, mats);
  latFarR.position.set(3.935, 1.66, 5.52);

  const latNorthReturn = buildLatticeScreen(2.25, 0.64, mats);
  latNorthReturn.rotation.y = Math.PI / 2;
  latNorthReturn.position.set(5.15, 1.66, 4.25);

  group.add(latSouthReturn, latLeft, latFarR, latNorthReturn);

  // ===== 6. CLOSED DOUBLE TEAK FRONT DOOR (LEFT BAY) & ALL EXTERIOR WINDOWS =====
  const doorGroup = new THREE.Group();
  doorGroup.position.set(-0.935, 1.48, 3.01);
  const dW = 1.26;
  const dH = 2.25;
  doorGroup.add(new THREE.Mesh(new THREE.BoxGeometry(dW + 0.16, dH + 0.16, 0.14), mats.teakWood));
  [-0.31, 0.31].forEach((lx) => {
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.78, 0.18), mats.teakWood);
    leaf.position.set(lx, -0.18, 0.01);
    doorGroup.add(leaf);
    const pTop = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 0.2), mats.darkRafter);
    pTop.position.set(lx, 0.25, 0.015);
    const pBot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 0.2), mats.darkRafter);
    pBot.position.set(lx, -0.56, 0.015);
    doorGroup.add(pTop, pBot);
  });
  const knobL = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), mats.brass);
  knobL.position.set(-0.06, -0.12, 0.12);
  const knobR = knobL.clone();
  knobR.position.x = 0.06;
  doorGroup.add(knobL, knobR);
  for (let i = 0; i < 4; i++) {
    const louver = new THREE.Mesh(new THREE.BoxGeometry(dW - 0.06, 0.032, 0.19), mats.ironWhite);
    louver.position.set(0, 0.8 + i * 0.085, 0.01);
    louver.rotation.x = 0.35;
    doorGroup.add(louver);
  }
  group.add(doorGroup);

  // 2 front veranda windows in MIDDLE & RIGHT bays (door is on LEFT bay at x = -0.935)
  [1.5, 3.935].forEach((wx) => {
    const wf = buildKandyanWindow(1.02, 1.44, mats, { openLeft: 2.85, openRight: 2.85 });
    wf.position.set(wx, 1.72, 3.01);
    group.add(wf);
  });

  // Front-South bedroom window OUTSIDE veranda roof
  const winSouthFront = buildKandyanWindow(1.04, 1.42, mats, { openLeft: 1.95, openRight: 1.95 });
  winSouthFront.position.set(-3.9, 1.68, 3.3);
  group.add(winSouthFront);

  // South (-X) elevation: 3 windows EVENLY SPACED across full wall
  [1.35, -1.65, -4.65].forEach((wz, idx) => {
    const w = buildKandyanWindow(1.04, 1.42, mats, {
      openLeft: idx === 1 ? 1.5 : 1.95,
      openRight: idx === 0 ? 1.65 : 1.95,
    });
    w.rotation.y = -Math.PI / 2;
    w.position.set(-5.41, 1.7, wz);
    group.add(w);
  });

  // North (+X) elevation: EXACT rhythm (1st gable+1 -> mid wall+2 -> 2nd gable+1)
  const nWinGableF = buildKandyanWindow(1.02, 1.42, mats, { openLeft: 0.08, openRight: 0.08 });
  nWinGableF.rotation.y = Math.PI / 2;
  nWinGableF.position.set(5.57, 1.7, 1.35);

  const nWinMid1 = buildKandyanWindow(0.96, 1.38, mats, { openLeft: 1.85, openRight: 1.85 });
  nWinMid1.rotation.y = Math.PI / 2;
  nWinMid1.position.set(5.21, 1.7, -0.95);

  const nWinMid2 = buildKandyanWindow(0.96, 1.38, mats, { openLeft: 1.85, openRight: 1.85 });
  nWinMid2.rotation.y = Math.PI / 2;
  nWinMid2.position.set(5.21, 1.7, -2.55);

  const nWinGableR = buildKandyanWindow(1.02, 1.42, mats, { openLeft: 0.08, openRight: 0.08 });
  nWinGableR.rotation.y = Math.PI / 2;
  nWinGableR.position.set(5.57, 1.7, -4.75);
  group.add(nWinGableF, nWinMid1, nWinMid2, nWinGableR);

  // Rear inner courtyard window beside hanging clay pots
  const winRearInner = buildKandyanWindow(0.88, 1.25, mats, { openLeft: 0.05, openRight: 0.05 });
  winRearInner.rotation.y = Math.PI;
  winRearInner.position.set(1.25, 1.55, -6.21);
  group.add(winRearInner);

  // Upper-story loft ("uda thattuwa") shuttered windows (well-proportioned & visible front & rear!)
  const loftWinF = buildKandyanWindow(0.88, 0.78, mats, { openLeft: 0.04, openRight: 0.04, isCasement: true });
  loftWinF.position.set(0.7, 5.02, 2.61);
  const loftWinR = buildKandyanWindow(0.88, 0.78, mats, { openLeft: 0.04, openRight: 0.04, isCasement: true });
  loftWinR.rotation.y = Math.PI;
  loftWinR.position.set(0.7, 5.02, -5.61);
  group.add(loftWinF, loftWinR);

  // ===== 7. CLEAN WATERTIGHT HIPPED KANDYAN ROOFS (STRICTLY PLANAR, ZERO POKE-THROUGH!) =====
  // (a) Upper-story loft 4-sided hipped clay-tile roof (eave 5.56, ridge 6.56)
  const lrF = new THREE.Vector3(0.7, 6.56, 1.2);
  const lrR = new THREE.Vector3(0.7, 6.56, -4.2);
  const lNW = new THREE.Vector3(3.35, 5.56, -5.95);
  const lNE = new THREE.Vector3(3.35, 5.56, 3.0);
  const lSW = new THREE.Vector3(-1.95, 5.56, -5.95);
  const lSE = new THREE.Vector3(-1.95, 5.56, 3.0);

  // Full-length North upper slope + South upper slope + East & West hipped end triangles!
  addRoofPoly(group, [lrR, lrF, lNE, lNW], mats); // North (+X)
  addRoofPoly(group, [lrF, lrR, lSW, lSE], mats); // South (-X)
  addRoofPoly(group, [lrF, lSE, lNE], mats);      // East (+Z front hip)
  addRoofPoly(group, [lrR, lNW, lSW], mats);      // West (-Z rear hip)
  addRidgeCaps(group, lrR, lrF, mats.ridgeTile);
  addRidgeCaps(group, lrF, lNE, mats.ridgeTile);
  addRidgeCaps(group, lrF, lSE, mats.ridgeTile);
  addRidgeCaps(group, lrR, lNW, mats.ridgeTile);
  addRidgeCaps(group, lrR, lSW, mats.ridgeTile);

  // (b) Lower Main Hipped Roof Skirt (100% strictly planar faces, aligned flush to loftBox North wall x = 3.00!)
  const mSW = new THREE.Vector3(-6.15, 3.18, -6.75);
  const mSE = new THREE.Vector3(-6.15, 3.18, 3.65);
  const mNW = new THREE.Vector3(5.95, 3.18, -6.75);
  const mNE = new THREE.Vector3(5.95, 3.18, 3.65);
  const cSW = new THREE.Vector3(-1.6, 4.48, -5.6);
  const cSE = new THREE.Vector3(-1.6, 4.48, 2.6);
  const cNW = new THREE.Vector3(3.0, 4.48, -5.6);
  const cNE = new THREE.Vector3(3.0, 4.48, 2.6);

  // Full-length South, North (cut around twin cross-gables), East & West hipped skirts around loft base
  addRoofPoly(group, [cSE, cSW, mSW, mSE], mats); // South (-X)
  const tGable = (4.48 - 4.18) / (4.48 - 3.18);
  const xGableHit = 3.0 + tGable * (5.95 - 3.0);
  const hNW = cNW.clone().lerp(mNW, tGable);
  const hNE = cNE.clone().lerp(mNE, tGable);
  const vR = new THREE.Vector3(xGableHit, 4.18, -4.75);
  const vF = new THREE.Vector3(xGableHit, 4.18, 1.35);
  const eRW = new THREE.Vector3(5.95, 3.18, -4.75 - 1.58);
  const eRE = new THREE.Vector3(5.95, 3.18, -4.75 + 1.58);
  const eFW = new THREE.Vector3(5.95, 3.18, 1.35 - 1.58);
  const eFE = new THREE.Vector3(5.95, 3.18, 1.35 + 1.58);
  addRoofPoly(group, [cNW, cNE, hNE, hNW], mats); // Upper North band above both gables
  addRoofPoly(group, [hNW, vR, eRW, mNW], mats); // West of rear gable
  addRoofPoly(group, [vR, vF, eFW, eRE], mats);  // Center between rear & front gables
  addRoofPoly(group, [vF, hNE, mNE, eFE], mats); // East of front gable
  addRoofPoly(group, [cNE, cSE, mSE, mNE], mats); // East (+Z front skirt)
  addRoofPoly(group, [cSW, cNW, mNW, mSW], mats); // West (-Z rear skirt)
  addRidgeCaps(group, cSE, mSE, mats.ridgeTile);
  addRidgeCaps(group, cNE, mNE, mats.ridgeTile);
  addRidgeCaps(group, cSW, mSW, mats.ridgeTile);
  addRidgeCaps(group, cNW, mNW, mats.ridgeTile);

  // (c) Valley-clipped North (+X) twin projecting cross-gables (flush with main roof eave y = 3.18!)
  addValleyClippedGable(group, 1.35, 6.08, 1.58, 4.18, 3.18, mats);
  addValleyClippedGable(group, -4.75, 6.08, 1.58, 4.18, 3.18, mats);

  // (d) Watertight, Zero-Poke-Through Front Veranda Roof + Centered Portico Gable (x = +1.50)!
  //     Starts at zStart = 3.60, yStart = 3.20 (tucked cleanly under main eave z = 3.65, y = 3.18!)
  const porticoCX = 1.5;
  const porticoHalfW = 1.42; // spans x = +0.08 .. +2.92
  const porticoPeakY = 3.68;
  const verandaEaveY = 2.74;
  const verandaStartY = 3.2;
  const zStart = 3.6;
  const zRidgeRear = 3.246; // exact flush kiss with East main slope at y = 3.68
  const zEave = 6.38;
  const zPorticoFront = zEave; // flush with veranda eave line so corners meet seamlessly
  const xValleyL = 0.775; // exact coplanar valley with Portico Left at y = 3.20
  const xValleyR = 2.225; // exact coplanar valley with Portico Right at y = 3.20

  // Left veranda shed roof (x = -2.42..+0.08 at eave, valley-matched to 0.775 at zStart = 3.60)
  addRoofPoly(
    group,
    [
      new THREE.Vector3(-2.42, verandaStartY, zStart),
      new THREE.Vector3(-2.42, verandaEaveY, zEave),
      new THREE.Vector3(porticoCX - porticoHalfW, verandaEaveY, zEave),
      new THREE.Vector3(xValleyL, verandaStartY, zStart),
    ],
    mats
  );

  // Right veranda shed roof (clipped flush at x = 5.45 — zero NE poke-through!)
  addRoofPoly(
    group,
    [
      new THREE.Vector3(xValleyR, verandaStartY, zStart),
      new THREE.Vector3(porticoCX + porticoHalfW, verandaEaveY, zEave),
      new THREE.Vector3(5.45, verandaEaveY, zEave),
      new THREE.Vector3(5.45, verandaStartY, zStart),
    ],
    mats
  );

  // Subtle dark soffit rafter tails under Left & Right veranda eaves
  for (let x = -2.0; x <= 5.2; x += 0.56) {
    if (x > porticoCX - porticoHalfW + 0.15 && x < porticoCX + porticoHalfW - 0.15) continue;
    const rTail = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.09, 2.76), mats.darkRafter);
    rTail.position.set(x, 2.89, 4.98);
    rTail.rotation.x = 0.164;
    group.add(rTail);
  }

  // Watertight valley-matched Portico Left & Right slopes (100% coplanar, outward +Y normals)
  const pRidgeRear = new THREE.Vector3(porticoCX, porticoPeakY, zRidgeRear);
  const pRidgeFront = new THREE.Vector3(porticoCX, porticoPeakY, zPorticoFront);
  const pValleyL = new THREE.Vector3(xValleyL, verandaStartY, zStart);
  const pValleyR = new THREE.Vector3(xValleyR, verandaStartY, zStart);
  const pEaveL_F = new THREE.Vector3(porticoCX - porticoHalfW, verandaEaveY, zPorticoFront);
  const pEaveR_F = new THREE.Vector3(porticoCX + porticoHalfW, verandaEaveY, zPorticoFront);

  addRoofPoly(group, [pRidgeRear, pValleyL, pEaveL_F, pRidgeFront], mats); // Portico Left slope
  addRoofPoly(group, [pRidgeRear, pRidgeFront, pEaveR_F, pValleyR], mats); // Portico Right slope
  addRidgeCaps(group, pRidgeRear, pRidgeFront, mats.ridgeTile);

  // Open entrance portico gable (no white triangle wall) with exposed dark timber ridge beam & rafters
  const pRidgeBeam = new THREE.Mesh(
    new THREE.BoxGeometry(0.075, 0.11, zEave - zRidgeRear - 0.08),
    mats.darkRafter
  );
  pRidgeBeam.position.set(porticoCX, porticoPeakY - 0.11, (zRidgeRear + zEave) / 2);
  pRidgeBeam.castShadow = true;
  group.add(pRidgeBeam);

  [4.3, 5.0, 5.65, 6.24].forEach((rz) => {
    const hw = 0.725 + (porticoHalfW - 0.725) * ((rz - zStart) / (zEave - zStart)) - 0.06;
    const dropY = hw * ((porticoPeakY - verandaEaveY) / porticoHalfW);
    const rLen = Math.hypot(hw, dropY);
    const rAng = Math.atan2(dropY, hw);
    [-1, 1].forEach((side) => {
      const rafter = new THREE.Mesh(new THREE.BoxGeometry(rLen, 0.07, 0.05), mats.darkRafter);
      rafter.position.set(
        porticoCX + (side * hw) / 2,
        porticoPeakY - dropY / 2 - 0.105,
        rz
      );
      rafter.rotation.z = -side * rAng;
      rafter.castShadow = true;
      group.add(rafter);
    });
  });

  // Pure-white triangle back wall closing off the main roof slope inside the open entrance portico
  const porticoBackWall = createGableWall(1.48, 0.47, 0.06, mats.limewashWall);
  porticoBackWall.position.set(porticoCX, 3.16, 3.67);
  group.add(porticoBackWall);

  // Turned cream "kotha" spire finial seated cleanly behind the front ridge cap end-face
  const kothaPts = [
    new THREE.Vector2(0.056, -0.025),
    new THREE.Vector2(0.056, 0.02),
    new THREE.Vector2(0.046, 0.06),
    new THREE.Vector2(0.055, 0.12),
    new THREE.Vector2(0.026, 0.2),
    new THREE.Vector2(0.038, 0.28),
    new THREE.Vector2(0.015, 0.4),
    new THREE.Vector2(0.004, 0.56),
  ];
  const kotha = new THREE.Mesh(new THREE.LatheGeometry(kothaPts, 12), mats.columnCream);
  kotha.position.set(porticoCX, porticoPeakY + 0.115, zEave - 0.12);
  kotha.castShadow = true;
  group.add(kotha);

  // Wadimbu pierced valance boards (exact flush alignment on front, portico chevron & BOTH sides!)
  const wadSouthFront = buildWadimbuStrip(3.65, 0.24, mats.columnCream);
  wadSouthFront.position.set(-4.25, 2.94, 3.68);

  const wadVerandaL = buildWadimbuStrip(2.5, 0.24, mats.columnCream);
  wadVerandaL.position.set(-1.17, verandaEaveY - 0.24, zEave + 0.045);

  const wadVerandaR = buildWadimbuStrip(2.53, 0.24, mats.columnCream);
  wadVerandaR.position.set(4.185, verandaEaveY - 0.24, zEave + 0.045);

  const wadPorticoChevron = buildGableWadimbu(
    porticoHalfW,
    porticoPeakY - verandaEaveY,
    0.24,
    mats.columnCream
  );
  wadPorticoChevron.position.set(porticoCX, verandaEaveY, zEave + 0.045);

  const wadVerandaSouth = buildSlopedWadimbu(
    zEave + 0.015 - zStart,
    verandaStartY - verandaEaveY,
    0.24,
    mats.columnCream
  );
  wadVerandaSouth.rotation.y = -Math.PI / 2;
  wadVerandaSouth.position.set(-2.435, verandaStartY, zStart);

  const wadVerandaNorth = buildSlopedWadimbu(
    zEave + 0.015 - zStart,
    verandaStartY - verandaEaveY,
    0.24,
    mats.columnCream
  );
  wadVerandaNorth.rotation.y = -Math.PI / 2;
  wadVerandaNorth.position.set(5.465, verandaStartY, zStart);

  // Horizontal North eave wadimbu strips between & outside the twin North gables
  const wadNorthMid = buildWadimbuStrip(2.94, 0.22, mats.columnCream);
  wadNorthMid.rotation.y = Math.PI / 2;
  wadNorthMid.position.set(5.965, 2.96, -1.7);

  const wadNorthEast = buildWadimbuStrip(0.72, 0.22, mats.columnCream);
  wadNorthEast.rotation.y = Math.PI / 2;
  wadNorthEast.position.set(5.965, 2.96, 3.29);

  const wadNorthWest = buildWadimbuStrip(0.42, 0.22, mats.columnCream);
  wadNorthWest.rotation.y = Math.PI / 2;
  wadNorthWest.position.set(5.965, 2.96, -6.54);

  group.add(
    wadSouthFront,
    wadVerandaL,
    wadVerandaR,
    wadPorticoChevron,
    wadVerandaSouth,
    wadVerandaNorth,
    wadNorthMid,
    wadNorthEast,
    wadNorthWest
  );

  // (e) Watertight Rear Kitchen Wing lean-to roof — STRICTLY ABOVE 2.38m walls (ZERO wall poke!)
  addRoofSlope(group, 3.9, 4.65, mats, new THREE.Vector3(-1.15, 3.01, -8.38), 0.195, Math.PI);
  addRidgeCaps(group, new THREE.Vector3(-3.08, 3.45, -6.16), new THREE.Vector3(0.78, 3.45, -6.16), mats.ridgeTile);

  // Neat stepped lower eave awning on inner rear wall above 4 hanging clay pots (x = +1.7..+5.3)
  addRoofSlope(group, 3.65, 1.15, mats, new THREE.Vector3(3.52, 2.86, -6.72), 0.3, Math.PI);

  return group;
}
