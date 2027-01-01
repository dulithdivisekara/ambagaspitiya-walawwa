import * as THREE from 'three';

function loadPBRSet(loader, folder, repeatX = 1, repeatY = 1, maxAniso = 4, maps = { diff: true, normal: true, rough: true }) {
  const prep = (url, isColor = false) => {
    const tex = loader.load(url);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = maxAniso;
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };
  const out = {};
  if (maps.diff) out.map = prep(`${folder}/diff.jpg`, true);
  if (maps.normal) out.normalMap = prep(`${folder}/nor_gl.jpg`, false);
  if (maps.rough) out.roughnessMap = prep(`${folder}/rough.jpg`, false);
  return out;
}

function makeVerandaFloorCanvas(isMobile = false) {
  const s = isMobile ? 0.5 : 1.0;
  const w = Math.round(1024 * s);
  const h = Math.round(512 * s);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  // Polished grey cement base
  ctx.fillStyle = '#9a9b95';
  ctx.fillRect(0, 0, w, h);

  // Subtle trowel mottling
  const mottleCount = isMobile ? 260 : 500;
  for (let i = 0; i < mottleCount; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const r = (12 + Math.random() * 38) * s;
    const shade = 135 + Math.floor(Math.random() * 38);
    ctx.fillStyle = `rgba(${shade}, ${shade}, ${shade - 5}, 0.12)`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Three iconic terracotta-red rectangular painted borders (from frame_193, frame_230)
  ctx.strokeStyle = '#964938';
  ctx.lineWidth = 14 * s;
  const bays = [
    { x: 52 * s, y: 78 * s, w: 266 * s, h: 356 * s },
    { x: 378 * s, y: 78 * s, w: 266 * s, h: 356 * s },
    { x: 704 * s, y: 78 * s, w: 266 * s, h: 356 * s },
  ];
  for (const b of bays) {
    ctx.strokeRect(b.x, b.y, b.w, b.h);
    ctx.strokeStyle = 'rgba(120,52,38,0.35)';
    ctx.lineWidth = 3 * s;
    ctx.strokeRect(b.x + 14 * s, b.y + 14 * s, b.w - 28 * s, b.h - 28 * s);
    ctx.strokeStyle = '#964938';
    ctx.lineWidth = 14 * s;
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = isMobile ? 2 : 4;
  return tex;
}

function makeFrostedFloralGlassCanvas() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c8d2d2';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = 'rgba(255,255,255,0.62)';
  ctx.fillStyle = 'rgba(120,136,140,0.22)';
  ctx.lineWidth = 1.4;
  const step = 32;
  for (let y = 0; y < 128 + step; y += step) {
    for (let x = 0; x < 256 + step; x += step) {
      const cx = x + ((y / step) % 2 === 0 ? 0 : step / 2);
      ctx.beginPath();
      ctx.arc(cx, y - 6, 6, 0, Math.PI * 2);
      ctx.arc(cx + 6, y, 6, 0, Math.PI * 2);
      ctx.arc(cx, y + 6, 6, 0, Math.PI * 2);
      ctx.arc(cx - 6, y, 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function makeTextCanvas(text, bg, fg, w = 256, h = 96, font = 'bold 48px Inter, sans-serif', border = null) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, w - 8, h - 8);
  }
  ctx.fillStyle = fg;
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2 + 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeMilepostCanvas() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#e7e4da';
  ctx.fillRect(0, 0, 256, 512);
  ctx.fillStyle = '#24231e';
  ctx.fillRect(0, 420, 256, 92);
  ctx.fillStyle = '#332f28';
  ctx.fillRect(42, 74, 172, 165);
  ctx.fillStyle = '#ede8d6';
  ctx.font = 'bold 110px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('10', 128, 160);
  ctx.fillStyle = '#22211d';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText('km.', 128, 286);
  ctx.fillRect(58, 330, 140, 74);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMaterials(renderer, manager, options = {}) {
  const { isMobile = false } = options;
  const loader = new THREE.TextureLoader(manager);
  const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), isMobile ? 2 : 4);

  const roofTex = loadPBRSet(loader, './textures/roof_tiles', 4, 2.5, maxAniso);
  const plasterTex = loadPBRSet(loader, './textures/white_plaster_02', 2.5, 1.5, maxAniso, { diff: false, normal: true, rough: true });
  const yellowPlasterTex = loadPBRSet(loader, './textures/yellow_plaster', 1.8, 1.2, maxAniso, { diff: false, normal: true, rough: false });
  const concFloorTex = loadPBRSet(loader, './textures/concrete_floor_worn_001', 2.5, 2.5, maxAniso);
  const concWallTex = loadPBRSet(loader, './textures/concrete_wall_003', 1.5, 1.2, maxAniso);
  const raftersTex = loadPBRSet(loader, './textures/weathered_brown_planks', 2.2, 2.2, maxAniso);
  const teakTex = loadPBRSet(loader, './textures/wood_table_worn', 1.2, 1.2, maxAniso);
  const cobbleTex = loadPBRSet(loader, './textures/grassy_cobblestone', 2.0, 7.0, maxAniso);
  const dirtTex = loadPBRSet(loader, './textures/brown_mud_leaves_01', 9, 9, maxAniso);
  const ironTex = loadPBRSet(loader, './textures/corrugated_iron', 3, 2, maxAniso);
  const barkTex = loadPBRSet(loader, './textures/bark_brown_02', 1.2, 3.5, maxAniso);
  const asphaltTex = loadPBRSet(loader, './textures/asphalt_02', 12, 1.8, maxAniso);
  const wickerTex = loadPBRSet(loader, './textures/wicker', 2, 2, maxAniso);

  const verandaFloorMap = makeVerandaFloorCanvas(isMobile);
  const frostedGlassMap = makeFrostedFloralGlassCanvas();

  return {
    roofTile: new THREE.MeshStandardMaterial({
      ...roofTex,
      color: new THREE.Color('#9e5a44'),
      roughness: 0.92,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
    ridgeTile: new THREE.MeshStandardMaterial({
      ...roofTex,
      color: new THREE.Color('#804736'),
      roughness: 0.92,
      metalness: 0.02,
    }),
    limewashWall: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#ffffff'),
      normalMap: plasterTex.normalMap,
      normalScale: new THREE.Vector2(0.14, 0.14),
      roughnessMap: plasterTex.roughnessMap,
      roughness: 0.88,
      metalness: 0.0,
    }),
    creamWall: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#fcfcfa'),
      normalMap: plasterTex.normalMap,
      normalScale: new THREE.Vector2(0.12, 0.12),
      roughness: 0.86,
      metalness: 0.0,
    }),
    columnCream: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#ffffff'),
      normalMap: plasterTex.normalMap,
      normalScale: new THREE.Vector2(0.1, 0.1),
      roughness: 0.78,
      metalness: 0.0,
    }),
    latticeCream: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#fcfcfa'),
      roughness: 0.75,
      metalness: 0.02,
    }),
    annexWall: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#f7f7f4'),
      normalMap: yellowPlasterTex.normalMap,
      normalScale: new THREE.Vector2(0.14, 0.14),
      roughness: 0.9,
      metalness: 0.0,
    }),
    verandaFloor: new THREE.MeshStandardMaterial({
      map: verandaFloorMap,
      normalMap: concFloorTex.normalMap,
      normalScale: new THREE.Vector2(0.22, 0.22),
      roughness: 0.62,
      metalness: 0.04,
    }),
    concreteWorn: new THREE.MeshStandardMaterial({
      ...concWallTex,
      color: new THREE.Color('#b6b4a9'),
      roughness: 0.92,
      metalness: 0.02,
    }),
    concreteStep: new THREE.MeshStandardMaterial({
      ...concFloorTex,
      color: new THREE.Color('#a4a196'),
      roughness: 0.82,
      metalness: 0.02,
    }),
    pilaBrown: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#3d231a'),
      normalMap: concFloorTex.normalMap,
      normalScale: new THREE.Vector2(0.18, 0.18),
      roughnessMap: concFloorTex.roughnessMap,
      roughness: 0.8,
      metalness: 0.03,
    }),
    darkRafter: new THREE.MeshStandardMaterial({
      ...raftersTex,
      color: new THREE.Color('#5f4331'),
      roughness: 0.86,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
    teakWood: new THREE.MeshStandardMaterial({
      ...teakTex,
      color: new THREE.Color('#583a27'),
      roughness: 0.68,
      metalness: 0.04,
    }),
    wickerCane: new THREE.MeshStandardMaterial({
      ...wickerTex,
      color: new THREE.Color('#d2c598'),
      roughness: 0.85,
      metalness: 0.0,
      side: THREE.DoubleSide,
    }),
    frostedGlass: new THREE.MeshStandardMaterial({
      map: frostedGlassMap,
      color: new THREE.Color('#dae5e4'),
      roughness: 0.35,
      metalness: 0.05,
    }),
    ironWhite: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#ecebe6'),
      roughness: 0.55,
      metalness: 0.15,
    }),
    ironBlack: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#1f2224'),
      roughness: 0.42,
      metalness: 0.72,
    }),
    gateGreen: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#475c4a'),
      roughness: 0.62,
      metalness: 0.55,
    }),
    brass: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#b8923e'),
      roughness: 0.32,
      metalness: 0.88,
    }),
    terracottaPot: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#6f503f'),
      roughness: 0.9,
      metalness: 0.0,
    }),
    coirMat: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#4a4338'),
      roughness: 0.98,
      metalness: 0.0,
    }),
    waterTankBlack: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#1e2226'),
      roughness: 0.42,
      metalness: 0.08,
    }),
    corrugatedIron: new THREE.MeshStandardMaterial({
      ...ironTex,
      color: new THREE.Color('#b5b7b0'),
      roughness: 0.55,
      metalness: 0.45,
      side: THREE.DoubleSide,
    }),
    cobbleDrive: new THREE.MeshStandardMaterial({
      ...cobbleTex,
      color: new THREE.Color('#b5a890'),
      roughness: 0.94,
      metalness: 0.0,
    }),
    dirtYard: new THREE.MeshStandardMaterial({
      ...dirtTex,
      color: new THREE.Color('#a6967a'),
      roughness: 0.98,
      metalness: 0.0,
    }),
    asphalt: new THREE.MeshStandardMaterial({
      ...asphaltTex,
      color: new THREE.Color('#707069'),
      roughness: 0.95,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
    bark: new THREE.MeshStandardMaterial({
      ...barkTex,
      color: new THREE.Color('#6e5c4a'),
      roughness: 0.95,
      metalness: 0.0,
    }),
    buddhaWhite: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#f1f0eb'),
      roughness: 0.52,
      metalness: 0.02,
    }),
    elephantDark: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#42443e'),
      roughness: 0.85,
      metalness: 0.02,
    }),
    glassClear: isMobile
      ? new THREE.MeshStandardMaterial({
          color: new THREE.Color('#e8f2f5'),
          transparent: true,
          opacity: 0.34,
          roughness: 0.14,
          metalness: 0.05,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      : new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#e8f2f5'),
          transparent: true,
          opacity: 0.34,
          roughness: 0.12,
          metalness: 0.05,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
    waterSurface: isMobile
      ? new THREE.MeshStandardMaterial({
          color: new THREE.Color('#3b5642'),
          transparent: true,
          opacity: 0.82,
          roughness: 0.14,
          metalness: 0.1,
        })
      : new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#3b5642'),
          transparent: true,
          opacity: 0.82,
          roughness: 0.12,
          metalness: 0.1,
        }),
    leafGreen: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#3c6228'),
      roughness: 0.78,
      metalness: 0.0,
      side: THREE.DoubleSide,
    }),
    leafLight: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#588332'),
      roughness: 0.74,
      metalness: 0.0,
      side: THREE.DoubleSide,
    }),
    leafRed: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#8f2d3a'),
      roughness: 0.72,
      metalness: 0.0,
      side: THREE.DoubleSide,
    }),
    succulentGreen: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#8ba884'),
      roughness: 0.65,
      metalness: 0.0,
    }),
    anthuriumRed: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#c83232'),
      roughness: 0.35,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
    darkInterior: new THREE.MeshBasicMaterial({ color: 0x16120e }),
  };
}
