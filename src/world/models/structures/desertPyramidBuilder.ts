// ============================================================================
// MODULE: World / Models / Structures / Grand Desert Pyramid & Bazaar Builder
// DESIGN: 72m True-Sloped Monumental Pyramid, Enterable Vaulted Grand Chamber,
//         Sunken Sacred Nile Canal & Arched Footbridge, Enthroned Immortal
//         Pharaoh (ded_king_skelton.glb), Twin Grand Gallery Ramps, Upper
//         Sun-Loggia Balcony, Sculpted Great Sphinx, Twin Obelisks, Date Palms,
//         and 4 Specialized Caravan Bazaar Merchant Shops (SRP)
// SUMMARY: Replaces the old desert pyramid blocks with a rich, zero-puzzle,
//          zero-telescope, zero-target monumental Egyptian complex.
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import * as THREE from 'three';
import {
  DESERT_PYRAMID_SANCTUARY_POS,
  DESERT_PYRAMID_MERCHANT_STALLS,
  DESERT_PYRAMID_BEDS,
  DESERT_PYRAMID_CHESTS,
  DESERT_PYRAMID_PALMS,
  VIEW_DISTANCE,
} from '../../terrainMath';
import { createStaticStatue } from '../statues/staticStatue';
import {
  createStatueModelInstance,
  getLoadedStatueModel,
  isStatueModelLoaded,
  loadStatueModel,
  type IStatueModelAsset,
} from '../statues/statueAssets';
import type { IWorldModelBuildContext } from '../types';
// #endregion

// ======================== RESULT CONTRACT ======================== \\
// #region Result Contract
export interface IDesertPyramidBuildResult {
  updateDesertPyramid: (elapsedTime: number, openedChestIds?: readonly string[]) => void;
}
// #endregion

// ======================== PROCEDURAL TEXTURE HELPERS ======================== \\
// #region Procedural Texture Helpers
function createPyramidLimestoneTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#d9b574';
  ctx.fillRect(0, 0, 512, 512);

  const rows = 8;
  const rowH = 512 / rows;
  const cols = 4;
  const colW = 512 / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const bx = c * colW + offset;
      const by = r * rowH;
      const shade = 200 + ((r * 17 + (c + 2) * 31) % 34);
      const rCol = Math.min(255, shade + 24);
      const gCol = Math.min(255, shade - 8);
      const bCol = Math.max(90, shade - 78);
      ctx.fillStyle = `rgb(${rCol}, ${gCol}, ${bCol})`;
      ctx.fillRect(bx + 2, by + 2, colW - 4, rowH - 4);

      ctx.fillStyle = 'rgba(255, 240, 200, 0.14)';
      ctx.fillRect(bx + 3, by + 3, colW - 6, 4);
      ctx.fillStyle = 'rgba(90, 58, 24, 0.18)';
      ctx.fillRect(bx + 3, by + rowH - 6, colW - 6, 3);
    }
  }

  for (let i = 0; i < 650; i++) {
    const sx = (i * 73) % 512;
    const sy = (i * 139) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(130, 88, 38, 0.14)' : 'rgba(255, 244, 212, 0.12)';
    ctx.fillRect(sx, sy, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 3);
  return tex;
}

function createSandstonePavementTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#c89f62';
  ctx.fillRect(0, 0, 512, 512);

  const grid = 6;
  const step = 512 / grid;
  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      const tone = ((r * 23 + c * 41) % 24) - 12;
      ctx.fillStyle = `rgb(${216 + tone}, ${178 + tone}, ${112 + Math.floor(tone * 0.6)})`;
      ctx.fillRect(c * step + 2, r * step + 2, step - 4, step - 4);
      ctx.strokeStyle = 'rgba(110, 76, 34, 0.45)';
      ctx.lineWidth = 2;
      ctx.strokeRect(c * step + 1, r * step + 1, step - 2, step - 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

function createHieroglyphFriezeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#cfa35e';
  ctx.fillRect(0, 0, 512, 256);

  // Lapis & Gold upper and lower Egyptian border friezes
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(0, 8, 512, 16);
  ctx.fillRect(0, 232, 512, 16);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, 28, 512, 6);
  ctx.fillRect(0, 222, 512, 6);

  // Carved cartouche panels, ankhs, scarabs & lotus motifs
  for (let i = 0; i < 8; i++) {
    const x0 = i * 64 + 8;
    ctx.strokeStyle = '#7c4a16';
    ctx.lineWidth = 3;
    ctx.strokeRect(x0, 44, 48, 168);

    // Painted cartouche inner oval
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(x0 + 10, 58, 28, 92, 14);
    ctx.stroke();

    // Ankh & Solar Disc glyph inside
    ctx.strokeStyle = i % 2 === 0 ? '#0f766e' : '#b91c1c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x0 + 24, 82, 7, 0, Math.PI * 2);
    ctx.moveTo(x0 + 24, 89);
    ctx.lineTo(x0 + 24, 124);
    ctx.moveTo(x0 + 14, 102);
    ctx.lineTo(x0 + 34, 102);
    ctx.stroke();

    // Lower lotus blossom triangle
    ctx.fillStyle = '#0f766e';
    ctx.beginPath();
    ctx.moveTo(x0 + 24, 164);
    ctx.lineTo(x0 + 12, 198);
    ctx.lineTo(x0 + 36, 198);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

function createStripedAwningTexture(primaryHex: number, accentHex: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const pCol = `#${primaryHex.toString(16).padStart(6, '0')}`;
  const aCol = `#${accentHex.toString(16).padStart(6, '0')}`;
  const stripeW = 32;
  for (let x = 0; x < 256; x += stripeW) {
    ctx.fillStyle = (x / stripeW) % 2 === 0 ? pCol : aCol;
    ctx.fillRect(x, 0, stripeW, 256);
  }
  ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
  for (let y = 0; y < 256; y += 8) {
    ctx.fillRect(0, y, 256, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}
// #endregion

interface IQuadFrustumFaces {
  north?: boolean;
  east?: boolean;
  south?: boolean;
  west?: boolean;
  top?: boolean;
  bottom?: boolean;
}

/**
 * Builds a tapered frustum/wedge prism defined by explicit bottom quad (y0) and
 * top quad (y1), with strict CCW outward normals so FrontSide culling is clean
 * and coplanar internal caps can be disabled to eliminate Z-fighting.
 */
function createQuadFrustumGeometry(
  botMinX: number,
  botMaxX: number,
  botMinZ: number,
  botMaxZ: number,
  y0: number,
  topMinX: number,
  topMaxX: number,
  topMinZ: number,
  topMaxZ: number,
  y1: number,
  faces: IQuadFrustumFaces = {}
): THREE.BufferGeometry {
  const b0 = [botMinX, y0, botMinZ];
  const b1 = [botMaxX, y0, botMinZ];
  const b2 = [botMaxX, y0, botMaxZ];
  const b3 = [botMinX, y0, botMaxZ];

  const t0 = [topMinX, y1, topMinZ];
  const t1 = [topMaxX, y1, topMinZ];
  const t2 = [topMaxX, y1, topMaxZ];
  const t3 = [topMinX, y1, topMaxZ];

  const pos: number[] = [];
  const uvs: number[] = [];

  // Strict CCW outward winding: (p3 - p0) x (p1 - p0) points outward
  const pushQuad = (
    p0: number[],
    p1: number[],
    p2: number[],
    p3: number[],
    uScale: number,
    vScale: number
  ) => {
    pos.push(
      p0[0], p0[1], p0[2],
      p3[0], p3[1], p3[2],
      p2[0], p2[1], p2[2],
      p0[0], p0[1], p0[2],
      p2[0], p2[1], p2[2],
      p1[0], p1[1], p1[2]
    );
    uvs.push(0, 0, 0, vScale, uScale, vScale, 0, 0, uScale, vScale, uScale, 0);
  };

  const wBot = Math.max(2, Math.abs(botMaxX - botMinX)) * 0.14;
  const dBot = Math.max(2, Math.abs(botMaxZ - botMinZ)) * 0.14;
  const hScale = Math.max(1, Math.abs(y1 - y0)) * 0.14;

  if (faces.north !== false) pushQuad(b0, b1, t1, t0, wBot, hScale);
  if (faces.east !== false) pushQuad(b1, b2, t2, t1, dBot, hScale);
  if (faces.south !== false) pushQuad(b2, b3, t3, t2, wBot, hScale);
  if (faces.west !== false) pushQuad(b3, b0, t0, t3, dBot, hScale);
  if (faces.top === true) pushQuad(t0, t1, t2, t3, Math.max(1, wBot * 0.5), Math.max(1, dBot * 0.5));
  if (faces.bottom === true) pushQuad(b3, b2, b1, b0, wBot, dBot);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}
// #endregion

// ======================== BUILDER ======================== \\
// #region Builder
export function buildDesertPyramidModel(ctx: IWorldModelBuildContext): IDesertPyramidBuildResult {
  const {
    scene,
    textures,
    isSoftwareGl,
    disposableGeometries,
    disposableMaterials,
    disposableTextures,
    lanternLights,
    distanceCulledObjects,
  } = ctx;

  const P = DESERT_PYRAMID_SANCTUARY_POS;
  const rootGroup = new THREE.Group();
  rootGroup.name = 'desert-pyramid-complex';

  // ---------------- Textures & Materials ---------------- \\
  const limestoneTex = createPyramidLimestoneTexture();
  const pavementTex = createSandstonePavementTexture();
  const friezeTex = createHieroglyphFriezeTexture();
  disposableTextures.push(limestoneTex, pavementTex, friezeTex);

  const limestoneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: limestoneTex,
    bumpMap: textures.rockBump,
    bumpScale: 0.05,
    roughness: 0.86,
    metalness: 0.04,
  });

  const warmSandstoneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: pavementTex,
    roughness: 0.84,
    metalness: 0.03,
  });

  const friezeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: friezeTex,
    roughness: 0.78,
    metalness: 0.08,
  });

  const electrumGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xb45309,
    emissiveIntensity: 0.34,
    roughness: 0.28,
    metalness: 0.45,
  });

  const lapisBlueMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a8a,
    roughness: 0.45,
    metalness: 0.22,
  });

  const crimsonCarpetMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    roughness: 0.82,
    metalness: 0.04,
  });

  const darkGraniteMat = new THREE.MeshStandardMaterial({
    color: 0x3b2f2f,
    map: textures.rockAlbedo,
    roughness: 0.78,
    metalness: 0.12,
  });

  const cedarWoodMat = new THREE.MeshStandardMaterial({
    color: 0x5c3416,
    map: textures.timberAlbedo,
    roughness: 0.74,
    metalness: 0.05,
  });

  const canalWaterMat = new THREE.MeshStandardMaterial({
    color: 0x14919b,
    emissive: 0x0b4f58,
    emissiveIntensity: 0.28,
    roughness: 0.12,
    metalness: 0.16,
    transparent: true,
    opacity: 0.84,
    side: THREE.DoubleSide,
  });

  const flameGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffedd5,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.35,
    roughness: 0.2,
  });

  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0x92400e,
    roughness: 0.38,
    metalness: 0.75,
  });

  const palmBarkMat = new THREE.MeshStandardMaterial({
    color: 0x6f4e32,
    map: textures.timberAlbedo,
    roughness: 0.9,
    metalness: 0.03,
  });

  const palmFrondMat = new THREE.MeshStandardMaterial({
    color: 0x3b7a2c,
    roughness: 0.78,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });

  const merchantSkinMat = new THREE.MeshStandardMaterial({ color: 0xc68b59, roughness: 0.72 });
  const merchantHairMat = new THREE.MeshStandardMaterial({ color: 0x241911, roughness: 0.84 });
  const ivoryClothMat = new THREE.MeshStandardMaterial({ color: 0xf3ead3, roughness: 0.8 });
  const crystalCyanMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0369a1, emissiveIntensity: 0.45, roughness: 0.15, metalness: 0.3 });
  const rubyGemMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.35, roughness: 0.18, metalness: 0.25 });
  const amethystGemMat = new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0x6b21a8, emissiveIntensity: 0.35, roughness: 0.18, metalness: 0.25 });
  const terracottaMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.72, metalness: 0.05 });

  disposableMaterials.push(
    limestoneMat,
    warmSandstoneMat,
    friezeMat,
    electrumGoldMat,
    lapisBlueMat,
    crimsonCarpetMat,
    darkGraniteMat,
    cedarWoodMat,
    canalWaterMat,
    flameGlowMat,
    bronzeMat,
    palmBarkMat,
    palmFrondMat,
    merchantSkinMat,
    merchantHairMat,
    ivoryClothMat,
    crystalCyanMat,
    rubyGemMat,
    amethystGemMat,
    terracottaMat
  );

  // ---------------- Small Helper Factory ---------------- \\
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  disposableGeometries.push(unitBox);

  const addBox = (
    parent: THREE.Object3D,
    mat: THREE.Material,
    cx: number,
    cy: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    rotY = 0,
    cast = !isSoftwareGl
  ): THREE.Mesh => {
    const m = new THREE.Mesh(unitBox, mat);
    m.scale.set(w, h, d);
    m.position.set(cx, cy, cz);
    if (rotY !== 0) m.rotation.y = rotY;
    m.castShadow = cast;
    m.receiveShadow = !isSoftwareGl;
    parent.add(m);
    return m;
  };

  const addBrazier = (parent: THREE.Object3D, x: number, y: number, z: number, scale = 1.0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale);
    addBox(g, bronzeMat, 0, 0.35, 0, 0.65, 0.7, 0.65);
    addBox(g, electrumGoldMat, 0, 0.78, 0, 0.84, 0.16, 0.84);
    addBox(g, bronzeMat, 0, 0.98, 0, 0.76, 0.24, 0.76);
    addBox(g, flameGlowMat, 0, 1.24, 0, 0.42, 0.48, 0.42, Math.PI * 0.25, false);
    parent.add(g);
  };

  const colShaftGeo = new THREE.CylinderGeometry(0.56, 0.68, 1, 12);
  const colCapGeo = new THREE.CylinderGeometry(1.05, 0.56, 0.9, 12);
  disposableGeometries.push(colShaftGeo, colCapGeo);

  const addLotusColumn = (parent: THREE.Object3D, x: number, baseY: number, z: number, height: number) => {
    addBox(parent, warmSandstoneMat, x, baseY + 0.22, z, 1.75, 0.44, 1.75);
    const shaftH = Math.max(1.2, height - 1.34);
    const shaft = new THREE.Mesh(colShaftGeo, limestoneMat);
    shaft.scale.set(1, shaftH, 1);
    shaft.position.set(x, baseY + 0.44 + shaftH * 0.5, z);
    shaft.castShadow = !isSoftwareGl;
    shaft.receiveShadow = !isSoftwareGl;
    const band = new THREE.Mesh(colCapGeo, lapisBlueMat);
    band.scale.set(0.68, 0.28, 0.68);
    band.position.set(x, baseY + 0.44 + shaftH - 0.18, z);
    const cap = new THREE.Mesh(colCapGeo, friezeMat);
    cap.position.set(x, baseY + height - 0.45, z);
    const abacus = addBox(parent, warmSandstoneMat, x, baseY + height - 0.02, z, 1.85, 0.24, 1.85);
    abacus.receiveShadow = !isSoftwareGl;
    parent.add(shaft, band, cap);
  };

  // ============================================================================
  // 1) THE 72m x 72m HOLLOWED GRAND PYRAMID SHELL & GILDED PYRAMIDION APEX
  // ============================================================================
  const plazaDeckY = P.baseY + 0.08; // 2.43m (8cm proud of 2.35m terrain mesh to prevent Z-fighting!)
  const upperStartY = 16.35;
  const slopeRatio = (P.halfBase - P.topHalf) / (P.apexCapBaseY - P.baseY); // 1.0
  const baseHalf = P.halfBase - 0.08; // 35.92m at y = 2.43m
  const upperBotHalf = P.halfBase - (upperStartY - P.baseY) * slopeRatio; // 22.0m

  const upperCapGeo = createQuadFrustumGeometry(
    P.x - upperBotHalf,
    P.x + upperBotHalf,
    P.z - upperBotHalf,
    P.z + upperBotHalf,
    upperStartY,
    P.x - P.topHalf,
    P.x + P.topHalf,
    P.z - P.topHalf,
    P.z + P.topHalf,
    P.apexCapBaseY
  );
  // Gilded Electrum Pyramidion Tip (y = 33.85m -> 38.35m peak!)
  const apexGeo = new THREE.ConeGeometry(P.topHalf * Math.SQRT2, P.topY - P.apexCapBaseY, 4);
  apexGeo.rotateY(Math.PI / 4);
  disposableGeometries.push(upperCapGeo, apexGeo);

  const upperPyramidMesh = new THREE.Mesh(upperCapGeo, limestoneMat);
  upperPyramidMesh.castShadow = !isSoftwareGl;
  upperPyramidMesh.receiveShadow = !isSoftwareGl;
  const apexMesh = new THREE.Mesh(apexGeo, electrumGoldMat);
  apexMesh.position.set(P.x, (P.apexCapBaseY + P.topY) * 0.5, P.z);
  apexMesh.castShadow = !isSoftwareGl;
  // Stepped Gold Collar Framing the Gilded Pyramidion Base (strictly stacked without Z-overlap)
  addBox(rootGroup, bronzeMat, P.x, P.apexCapBaseY - 0.16, P.z, P.topHalf * 2 + 0.9, 0.32, P.topHalf * 2 + 0.9);
  addBox(rootGroup, electrumGoldMat, P.x, P.apexCapBaseY + 0.12, P.z, P.topHalf * 2 + 0.25, 0.24, P.topHalf * 2 + 0.25);
  rootGroup.add(upperPyramidMesh, apexMesh);

  // Lower Sloped Outer Casing Wings Surrounding Hollow 38m x 38m Chamber (y = 2.43m -> 16.35m)
  // Every wing renders ONLY exterior sloped faces (zero internal overlapping quads or caps!)
  const wSlopeGeo = createQuadFrustumGeometry(
    P.x - baseHalf, P.hallMinX - 0.75, P.z - baseHalf, P.z + baseHalf, plazaDeckY,
    P.x - upperBotHalf, P.hallMinX - 0.75, P.z - upperBotHalf, P.z + upperBotHalf, upperStartY,
    { north: true, south: true, west: true, east: false }
  );
  const nSlopeGeo = createQuadFrustumGeometry(
    P.hallMinX - 0.75, P.x + baseHalf, P.z - baseHalf, P.hallMinZ - 0.75, plazaDeckY,
    P.hallMinX - 0.75, P.x + upperBotHalf, P.z - upperBotHalf, P.hallMinZ - 0.75, upperStartY,
    { north: true, east: true, south: false, west: false }
  );
  const sSlopeGeo = createQuadFrustumGeometry(
    P.hallMinX - 0.75, P.x + baseHalf, P.hallMaxZ + 0.75, P.z + baseHalf, plazaDeckY,
    P.hallMinX - 0.75, P.x + upperBotHalf, P.hallMaxZ + 0.75, P.z + upperBotHalf, upperStartY,
    { north: false, east: true, south: true, west: false }
  );
  const enSlopeGeo = createQuadFrustumGeometry(
    P.hallMaxX + 0.05, P.x + baseHalf, P.hallMinZ - 0.75, P.z - P.portalHalfWidthZ - 4.02, plazaDeckY,
    P.hallMaxX + 0.05, P.x + upperBotHalf, P.hallMinZ - 0.75, P.z - P.portalHalfWidthZ - 4.02, upperStartY,
    { north: false, east: true, south: false, west: false }
  );
  const esSlopeGeo = createQuadFrustumGeometry(
    P.hallMaxX + 0.05, P.x + baseHalf, P.z + P.portalHalfWidthZ + 4.02, P.hallMaxZ + 0.75, plazaDeckY,
    P.hallMaxX + 0.05, P.x + upperBotHalf, P.z + P.portalHalfWidthZ + 4.02, P.hallMaxZ + 0.75, upperStartY,
    { north: false, east: true, south: false, west: false }
  );
  disposableGeometries.push(wSlopeGeo, nSlopeGeo, sSlopeGeo, enSlopeGeo, esSlopeGeo);

  for (const g of [wSlopeGeo, nSlopeGeo, sSlopeGeo, enSlopeGeo, esSlopeGeo]) {
    const mesh = new THREE.Mesh(g, limestoneMat);
    mesh.castShadow = !isSoftwareGl;
    mesh.receiveShadow = !isSoftwareGl;
    rootGroup.add(mesh);
  }

  // Monumental Stepped Limestone Base Foundation Skirt framing N, S, W exterior edges (8cm above sand, zero overlap!)
  addBox(rootGroup, warmSandstoneMat, P.x - P.halfBase - 0.8, plazaDeckY - 0.14, P.z, 1.8, 0.28, P.halfBase * 2 + 3.2);
  addBox(rootGroup, warmSandstoneMat, P.x, plazaDeckY - 0.14, P.z - P.halfBase - 0.8, P.halfBase * 2 - 0.2, 0.28, 1.8);
  addBox(rootGroup, warmSandstoneMat, P.x, plazaDeckY - 0.14, P.z + P.halfBase + 0.8, P.halfBase * 2 - 0.2, 0.28, 1.8);

  // ============================================================================
  // 2) EAST MONUMENTAL PYLON GATEHOUSE, LOGGIA COLONNADE & ENTRANCE STEPS
  // ============================================================================
  // Left & Right Pylon Towers flanking 7.2m wide x 6.8m tall entrance portal (x = -455.2..-440.5)
  for (const signZ of [-1, 1]) {
    const pylonCZ = P.z + signZ * (P.portalHalfWidthZ + 4.0);
    // Solid stone mass from balconyMaxX to pylonFrontX, top strictly at plazaDeckY + 14.42 = 16.85m
    addBox(rootGroup, limestoneMat, -447.85, plazaDeckY + 7.21, pylonCZ, 14.7, 14.42, 8.0);
    // Front Pylon Tapered Sandstone Cornice Crown strictly seated above tower (16.85..17.70)
    addBox(rootGroup, warmSandstoneMat, P.pylonFrontX + 0.2, plazaDeckY + 14.845, pylonCZ, 3.2, 0.85, 8.6);
    // Carved Frieze Panel proudly raised in front of facade (-440.32)
    addBox(rootGroup, friezeMat, P.pylonFrontX + 0.18, plazaDeckY + 6.12, pylonCZ, 0.36, 3.8, 6.2);
    // Flagstaff Niche & Crimson Banner strictly proud of facade
    addBox(rootGroup, cedarWoodMat, P.pylonFrontX + 0.45, plazaDeckY + 8.42, pylonCZ - signZ * 1.4, 0.28, 13.8, 0.28);
    addBox(rootGroup, electrumGoldMat, P.pylonFrontX + 0.45, plazaDeckY + 15.52, pylonCZ - signZ * 1.4, 0.45, 0.55, 0.45);
    addBox(rootGroup, crimsonCarpetMat, P.pylonFrontX + 0.72, plazaDeckY + 12.52, pylonCZ - signZ * 1.4, 0.08, 4.2, 1.35);
  }

  // Ground Entrance Portal Bridge/Lintel & Carved Sun-Wing Emblem (non-overlapping in X & inset slightly from Pylon faces)
  addBox(rootGroup, warmSandstoneMat, -448.125, P.portalCeilingY - 0.1, P.z, 14.0, 1.1, P.portalHalfWidthZ * 2 - 0.02);
  addBox(rootGroup, friezeMat, P.pylonFrontX - 0.325, P.portalCeilingY - 0.05, P.z, 0.6, 1.15, P.portalHalfWidthZ * 2 - 0.02);
  addBox(rootGroup, electrumGoldMat, P.pylonFrontX + 0.12, P.portalCeilingY - 0.05, P.z, 0.24, 0.95, 1.0);
  addBox(rootGroup, lapisBlueMat, P.pylonFrontX + 0.1, P.portalCeilingY + 0.02, P.z - 1.45, 0.2, 0.45, 1.9, 0.08);
  addBox(rootGroup, lapisBlueMat, P.pylonFrontX + 0.1, P.portalCeilingY + 0.02, P.z + 1.45, 0.2, 0.45, 1.9, -0.08);

  // Upper Sun-Loggia Colonnade overlooking East Bazaar Plaza (sill y = 10.45m, columns y = 10.55..14.05m)
  addBox(rootGroup, warmSandstoneMat, -454.8, P.balconyY + 0.5, P.z, 0.9, 1.0, P.portalHalfWidthZ * 2 - 0.02);
  addBox(rootGroup, electrumGoldMat, -454.8, P.balconyY + 1.05, P.z, 1.0, 0.1, P.portalHalfWidthZ * 2 - 0.02);
  for (const lz of [-2.4, 0.0, 2.4]) {
    addLotusColumn(rootGroup, -454.0, P.balconyY + 1.1, P.z + lz, 3.5);
  }
  addBox(rootGroup, limestoneMat, -447.85, P.hallCeilingY + 1.45, P.z, 14.55, 2.5, P.portalHalfWidthZ * 2 - 0.02);

  // East Ceremonial Entrance Steps (plazaDeckY 2.43 -> hallFloorY 2.65, Corridor Floor starts strictly at -455.2!)
  for (let s = 0; s < 3; s++) {
    const sx = P.pylonFrontX - 0.45 - s * 0.85;
    const stepTop = plazaDeckY + ((s + 1) / 3) * (P.hallFloorY - plazaDeckY);
    const stepH = stepTop - (plazaDeckY - 0.16);
    addBox(rootGroup, warmSandstoneMat, sx, (plazaDeckY - 0.16) + stepH * 0.5, P.z, 0.84, stepH, P.portalHalfWidthZ * 2);
  }
  addBox(rootGroup, warmSandstoneMat, -449.1, P.hallFloorY - 0.2, P.z, 12.2, 0.4, P.portalHalfWidthZ * 2);

  // ============================================================================
  // 3) HOLLOWED GRAND PYRAMID INTERIOR: FLOOR, NILE CANAL, BRIDGE, DAIS & WINGS
  // ============================================================================
  // Inner Perimeter Stone Walls Lining the 38m x 38m Chamber with Non-Overlapping Corner Joints
  addBox(rootGroup, limestoneMat, P.hallMinX - 0.35, P.hallFloorY + 5.8, P.z, 0.7, 12.4, 38.0);
  addBox(rootGroup, friezeMat, P.hallMinX + 0.06, P.hallFloorY + 3.2, P.z, 0.12, 3.6, 36.5);
  addBox(rootGroup, limestoneMat, -474.95, P.hallFloorY + 5.8, P.hallMinZ - 0.35, 39.5, 12.4, 0.7);
  addBox(rootGroup, friezeMat, -474.6, P.hallFloorY + 3.2, P.hallMinZ + 0.06, 37.0, 3.6, 0.12);
  addBox(rootGroup, limestoneMat, -474.95, P.hallFloorY + 5.8, P.hallMaxZ + 0.35, 39.5, 12.4, 0.7);
  addBox(rootGroup, friezeMat, -474.6, P.hallFloorY + 3.2, P.hallMaxZ - 0.06, 37.0, 3.6, 0.12);
  // Inner East Corner Walls closing z = 276..283.4 and z = 306.6..314 behind Pylon Towers (eliminates sky leak!)
  addBox(rootGroup, limestoneMat, P.hallMaxX + 0.35, P.hallFloorY + 5.95, 279.7, 0.7, 11.9, 7.4);
  addBox(rootGroup, friezeMat, P.hallMaxX - 0.06, P.hallFloorY + 3.2, 279.7, 0.12, 3.6, 6.8);
  addBox(rootGroup, limestoneMat, P.hallMaxX + 0.35, P.hallFloorY + 5.95, 310.3, 0.7, 11.9, 7.4);
  addBox(rootGroup, friezeMat, P.hallMaxX - 0.06, P.hallFloorY + 3.2, 310.3, 0.12, 3.6, 6.8);

  // Vaulted Coffered Interior Ceiling Slabs (strictly abutted with ZERO corner overlap!)
  addBox(rootGroup, limestoneMat, -490.8, P.hallCeilingY + 0.35, P.z, 6.4, 0.7, 38.0); // West: -494..-487.6
  addBox(rootGroup, limestoneMat, -457.8, P.hallCeilingY + 0.35, P.z, 5.2, 0.7, 38.0); // East: -460.4..-455.2
  addBox(rootGroup, limestoneMat, -474.0, P.hallCeilingY + 0.35, P.hallMinZ + 3.2, 27.2, 0.7, 6.4); // North between W & E
  addBox(rootGroup, limestoneMat, -474.0, P.hallCeilingY + 0.35, P.hallMaxZ - 3.2, 27.2, 0.7, 6.4); // South between W & E
  addBox(rootGroup, lapisBlueMat, P.x, P.atriumCeilingY + 0.35, P.z, 26.8, 0.7, 26.8);
  addBox(rootGroup, electrumGoldMat, P.x, P.atriumCeilingY - 0.07, P.z, 8.5, 0.14, 8.5);
  // Vertical Coffer Drum Walls seated cleanly ABOVE aisle ceiling (14.55m -> 19.35m, zero corner overlap!)
  addBox(rootGroup, friezeMat, P.x - 13.1, 16.95, P.z, 0.5, 4.8, 26.7);
  addBox(rootGroup, friezeMat, P.x + 13.1, 16.95, P.z, 0.5, 4.8, 26.7);
  addBox(rootGroup, friezeMat, P.x, 16.95, P.z - 13.1, 25.7, 4.8, 0.5);
  addBox(rootGroup, friezeMat, P.x, 16.95, P.z + 13.1, 25.7, 4.8, 0.5);

  // Chamber Paved Floor Slabs framing the Sunken Sacred Nile Canal (x = -482..-460, z = 289.5..300.5)
  addBox(rootGroup, warmSandstoneMat, -488.0, P.hallFloorY - 0.25, P.z, 12.0, 0.5, 38.0); // West floor
  addBox(rootGroup, warmSandstoneMat, -457.6, P.hallFloorY - 0.25, P.z, 4.8, 0.5, 38.0);  // East floor
  addBox(rootGroup, warmSandstoneMat, -471.0, P.hallFloorY - 0.25, 282.75, 22.0, 0.5, 13.5); // North wing
  addBox(rootGroup, warmSandstoneMat, -471.0, P.hallFloorY - 0.25, 307.25, 22.0, 0.5, 13.5); // South wing

  // Sunken Sacred Nile Canal Walls (seated strictly below y = 2.15 floor underside to avoid coplanar floor Z-fighting!)
  addBox(rootGroup, darkGraniteMat, -471.0, P.canalBedY - 0.25, P.z, 22.4, 0.5, 11.4);
  addBox(rootGroup, limestoneMat, -482.22, 1.795, P.z, 0.44, 0.69, 11.0);
  addBox(rootGroup, limestoneMat, -459.78, 1.795, P.z, 0.44, 0.69, 11.0);
  addBox(rootGroup, limestoneMat, -471.0, 1.795, P.canalMinZ - 0.22, 22.88, 0.69, 0.44);
  addBox(rootGroup, limestoneMat, -471.0, 1.795, P.canalMaxZ + 0.22, 22.88, 0.69, 0.44);

  const canalWaterGeo = new THREE.PlaneGeometry(22.0, 11.0, 16, 8);
  canalWaterGeo.rotateX(-Math.PI / 2);
  disposableGeometries.push(canalWaterGeo);
  const canalWaterMesh = new THREE.Mesh(canalWaterGeo, canalWaterMat);
  canalWaterMesh.position.set(-471.0, P.canalWaterY, P.z);
  rootGroup.add(canalWaterMesh);

  // Floating 8-Sided Lily Pads & Sculpted Lotus Blossoms on the Sacred Nile Canal
  const lilyPadGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.04, 8);
  const lotusPetalGeo = new THREE.ConeGeometry(0.18, 0.28, 6);
  disposableGeometries.push(lilyPadGeo, lotusPetalGeo);
  for (const [lx, lz] of [[-465.5, 292.5], [-467.0, 297.8], [-479.8, 293.5], [-480.2, 297.5], [-463.5, 296.0]]) {
    const pad = new THREE.Mesh(lilyPadGeo, palmFrondMat);
    pad.position.set(lx, P.canalWaterY + 0.03, lz);
    const blossom = new THREE.Mesh(lotusPetalGeo, electrumGoldMat);
    blossom.position.set(lx, P.canalWaterY + 0.16, lz);
    const crown = new THREE.Mesh(lotusPetalGeo, rubyGemMat);
    crown.scale.set(0.65, 0.75, 0.65);
    crown.rotation.y = 0.5;
    crown.position.set(lx, P.canalWaterY + 0.22, lz);
    rootGroup.add(pad, blossom, crown);
  }

  // Central Arched Limestone Footbridge (exact non-overlapping 1.00m Z-segments & inset deck)
  const bridgePlankSegs = 12;
  const segLenZ = (P.bridgeMaxZ - P.bridgeMinZ) / bridgePlankSegs;
  for (let i = 0; i < bridgePlankSegs; i++) {
    const z0 = P.bridgeMinZ + (i + 0.5) * segLenZ;
    const norm = (z0 - P.z) / ((P.bridgeMaxZ - P.bridgeMinZ) * 0.5);
    const yDeck = P.hallFloorY + (1.0 - norm * norm) * (P.bridgeDeckY - P.hallFloorY);
    addBox(rootGroup, warmSandstoneMat, P.x, yDeck - 0.18, z0, 5.2, 0.36, segLenZ);
    // Low stone bridge parapets strictly outside the 5.2m deck & spaced cleanly by 3cm mortar joints
    addBox(rootGroup, limestoneMat, P.bridgeMinX + 0.18, yDeck + 0.44, z0, 0.36, 0.88, segLenZ - 0.03);
    addBox(rootGroup, limestoneMat, P.bridgeMaxX - 0.18, yDeck + 0.44, z0, 0.36, 0.88, segLenZ - 0.03);
  }
  for (const bx of [P.bridgeMinX + 0.25, P.bridgeMaxX - 0.25]) {
    for (const bz of [P.bridgeMinZ + 0.4, P.bridgeMaxZ - 0.4]) {
      addBrazier(rootGroup, bx, P.hallFloorY + 0.65, bz, 0.72);
    }
  }

  // 8 Towering Interior Papyrus-Lotus Columns
  for (const [cx, cz] of [
    [-462.5, 285.5], [-462.5, 304.5],
    [-471.0, 285.5], [-471.0, 304.5],
    [-480.0, 285.5], [-480.0, 304.5],
    [-486.0, 283.5], [-486.0, 306.5],
  ]) {
    addLotusColumn(rootGroup, cx, P.hallFloorY, cz, P.hallCeilingY - P.hallFloorY);
  }

  // ============================================================================
  // 4) WEST ROYAL PHARAOH'S SANCTUARY DAIS + ENTHRONED PHARAOH (ded_king_skelton)
  // ============================================================================
  addBox(rootGroup, warmSandstoneMat, -488.75, (P.hallFloorY + P.daisY) * 0.5, P.z, 9.5, P.daisY - P.hallFloorY, 15.0);
  // Central Crimson & Gold Royal Runner Carpet (proud above dais floor, zero Z-fight)
  addBox(rootGroup, crimsonCarpetMat, -488.0, P.daisY + 0.045, P.z, 7.6, 0.05, 4.4);
  // Ascending East Dais Steps
  for (let st = 0; st < 3; st++) {
    const sx = P.daisMaxX + 0.35 + st * 0.7;
    const hStep = (3 - st) * ((P.daisY - P.hallFloorY) / 3);
    addBox(rootGroup, warmSandstoneMat, sx, P.hallFloorY + hStep * 0.5, P.z, 0.7, hStep, 12.0);
  }

  // Towering Carved Winged Solar Stele Backdrop Behind Throne (strictly layered forward in X)
  addBox(rootGroup, darkGraniteMat, P.throneX - 1.5, P.daisY + 4.0, P.throneZ, 0.85, 8.0, 7.2);
  addBox(rootGroup, lapisBlueMat, P.throneX - 0.98, P.daisY + 4.2, P.throneZ, 0.16, 6.8, 5.8);
  addBox(rootGroup, electrumGoldMat, P.throneX - 0.82, P.daisY + 6.9, P.throneZ, 0.14, 1.15, 1.15);
  addBox(rootGroup, electrumGoldMat, P.throneX - 0.84, P.daisY + 6.9, P.throneZ - 1.55, 0.12, 0.55, 1.75);
  addBox(rootGroup, electrumGoldMat, P.throneX - 0.84, P.daisY + 6.9, P.throneZ + 1.55, 0.12, 0.55, 1.75);
  addBox(rootGroup, electrumGoldMat, P.throneX - 0.82, P.daisY + 4.1, P.throneZ - 2.65, 0.14, 6.4, 0.28);
  addBox(rootGroup, electrumGoldMat, P.throneX - 0.82, P.daisY + 4.1, P.throneZ + 2.65, 0.14, 6.4, 0.28);

  // Obsidian & Gold Royal Throne Plinth + Reused ded_king_skelton.glb Statue
  const pharaohGroup = new THREE.Group();
  pharaohGroup.position.set(P.throneX, P.daisY, P.throneZ);
  addBox(pharaohGroup, darkGraniteMat, 0, 0.75, 0, 3.1, 1.5, 3.5);
  addBox(pharaohGroup, electrumGoldMat, 0, 1.58, 0, 2.75, 0.2, 3.1);
  addBox(pharaohGroup, darkGraniteMat, -0.75, 2.85, 0, 0.55, 2.4, 2.3); // High Throne Back
  rootGroup.add(pharaohGroup);

  const mountPharaohStatue = (asset: IStatueModelAsset) => {
    const statueInst = createStaticStatueMeshForPharaoh(asset);
    pharaohGroup.add(statueInst);
  };
  const createStaticStatueMeshForPharaoh = (asset: IStatueModelAsset) => {
    const inst = createStatueModelInstance(asset, {
      scale: 2.45,
      castShadow: !isSoftwareGl,
      receiveShadow: !isSoftwareGl,
    });
    inst.position.set(0.25, 1.68, 0);
    inst.rotation.y = Math.PI * 0.5; // Faces East toward incoming visitors
    return inst;
  };
  if (isStatueModelLoaded('ded_king_skelton')) {
    mountPharaohStatue(getLoadedStatueModel('ded_king_skelton'));
  } else {
    void loadStatueModel('ded_king_skelton').then(mountPharaohStatue).catch(() => undefined);
  }

  // Reused Warrior-Monk Stone Sentinel Statues inside Dais & Flanking East Entrance Pylon
  const mountWarriorGuardian = (wx: number, wy: number, wz: number, yaw: number, tint: number) => {
    addBox(rootGroup, warmSandstoneMat, wx, wy + 0.5, wz, 1.7, 1.0, 1.7);
    addBox(rootGroup, electrumGoldMat, wx, wy + 1.04, wz, 1.5, 0.1, 1.5);
    try {
      const sentinel = createStaticStatue({
        kind: 'warrior-monk',
        pose: { clip: 'idle', atSeconds: 0.25 },
        scale: 1.55,
        tintHex: tint,
        weaponVisible: true,
        castShadow: !isSoftwareGl,
        receiveShadow: !isSoftwareGl,
      });
      sentinel.group.position.set(wx, wy + 1.09, wz);
      sentinel.group.rotation.y = yaw;
      rootGroup.add(sentinel.group);
    } catch {
      addBox(rootGroup, electrumGoldMat, wx, wy + 2.3, wz, 0.85, 2.3, 0.85, yaw);
    }
  };

  // Dais Royal Sentinels & East Pylon Outdoor Tomb Sentinels
  mountWarriorGuardian(-489.5, P.daisY, 289.2, Math.PI * 0.5, 0xd4a446);
  mountWarriorGuardian(-489.5, P.daisY, 300.8, Math.PI * 0.5, 0xd4a446);
  mountWarriorGuardian(-438.9, plazaDeckY, P.z - 5.0, Math.PI * 0.5, 0xc89a4b);
  mountWarriorGuardian(-438.9, plazaDeckY, P.z + 5.0, Math.PI * 0.5, 0xc89a4b);

  // Ornate Gilded Royal Sarcophagus & Canopic Offerings on Dais North Side
  addBox(rootGroup, darkGraniteMat, -487.7, P.daisY + 0.52, 289.15, 2.8, 1.04, 1.65);
  addBox(rootGroup, electrumGoldMat, -487.7, P.daisY + 1.15, 289.15, 2.55, 0.22, 1.4);
  addBox(rootGroup, lapisBlueMat, -487.7, P.daisY + 1.31, 289.15, 1.75, 0.1, 0.65);
  addBrazier(rootGroup, -484.8, P.daisY, 289.8, 0.9);
  addBrazier(rootGroup, -484.8, P.daisY, 300.2, 0.9);

  // ============================================================================
  // 5) NORTH TREASURY/BANQUET WING, SOUTH VIZIER QUARTERS, GRAND GALLERY & BALCONY
  // ============================================================================
  // North Banquet Table, Gold Goblets & Treasury Piles
  addBox(rootGroup, cedarWoodMat, -486.0, P.hallFloorY + 0.78, 282.1, 3.4, 0.18, 1.3);
  addBox(rootGroup, cedarWoodMat, -487.3, P.hallFloorY + 0.36, 282.1, 0.22, 0.72, 1.05);
  addBox(rootGroup, cedarWoodMat, -484.7, P.hallFloorY + 0.36, 282.1, 0.22, 0.72, 1.05);
  for (const gx of [-486.8, -486.0, -485.1]) {
    addBox(rootGroup, electrumGoldMat, gx, P.hallFloorY + 0.98, 282.05, 0.18, 0.24, 0.18);
  }
  addBox(rootGroup, electrumGoldMat, -491.8, P.hallFloorY + 0.22, 279.0, 1.4, 0.44, 2.2);
  addBox(rootGroup, crystalCyanMat, -491.8, P.hallFloorY + 0.6, 278.5, 0.32, 0.32, 0.32, 0.5);

  // South Wing: Royal Vizier's Canopied Bed (bed-pyramid-royal) & Proud Woven Carpet
  const bedDef = DESERT_PYRAMID_BEDS[0];
  addBox(rootGroup, crimsonCarpetMat, -486.5, P.hallFloorY + 0.045, 309.8, 9.0, 0.05, 6.2);
  const bedGroup = new THREE.Group();
  bedGroup.position.set(bedDef.x, P.hallFloorY + 0.07, bedDef.z);
  addBox(bedGroup, cedarWoodMat, 0, 0.28, 0, 2.4, 0.56, 1.6);
  addBox(bedGroup, ivoryClothMat, 0.08, 0.62, 0, 2.15, 0.24, 1.42);
  addBox(bedGroup, crimsonCarpetMat, -0.22, 0.76, 0, 1.45, 0.08, 1.38);
  addBox(bedGroup, electrumGoldMat, -1.06, 0.74, 0, 0.22, 0.85, 1.64);
  for (const px of [-1.1, 1.1]) {
    for (const pz of [-0.72, 0.72]) {
      addBox(bedGroup, cedarWoodMat, px, 1.35, pz, 0.14, 2.6, 0.14);
    }
  }
  addBox(bedGroup, electrumGoldMat, 0, 2.62, 0, 2.4, 0.12, 1.6);
  rootGroup.add(bedGroup);

  // Twin Grand Gallery Ascending Ramps (exact 0.80m non-overlapping steps & alternating proud frieze tiers!)
  const rampRun = P.galleryRampEndX - P.galleryRampStartX; // 16.0m
  const rampRise = P.balconyY - P.hallFloorY; // 6.8m
  const rampSteps = 20;
  const stepWidthX = rampRun / rampSteps; // 0.80m exact
  for (const zCenter of [
    (P.galleryNorthRampMinZ + P.galleryNorthRampMaxZ) * 0.5,
    (P.gallerySouthRampMinZ + P.gallerySouthRampMaxZ) * 0.5,
  ]) {
    for (let st = 0; st < rampSteps; st++) {
      const xCenter = P.galleryRampStartX + (st + 0.5) * stepWidthX;
      const stepTopY = P.hallFloorY + ((st + 1) / rampSteps) * rampRise;
      const stepBottomY = P.hallFloorY;
      const stepThickness = Math.max(0.35, stepTopY - stepBottomY);
      const isAccent = st % 4 === 0;
      addBox(
        rootGroup,
        isAccent ? friezeMat : warmSandstoneMat,
        xCenter,
        stepBottomY + stepThickness * 0.5,
        zCenter,
        stepWidthX - 0.005,
        stepThickness,
        isAccent ? 3.66 : 3.56
      );
    }
  }

  // Upper East Sanctuary Balcony Deck (y = 9.45m, x = -464..-455.2, z = 276.5..313.5)
  addBox(
    rootGroup,
    warmSandstoneMat,
    (P.balconyMinX + P.balconyMaxX) * 0.5,
    P.balconyY - 0.35,
    P.z,
    P.balconyMaxX - P.balconyMinX,
    0.7,
    P.balconyMaxZ - P.balconyMinZ
  );
  // Safety Parapet Balustrade along Balcony West Edge (leaving N/S ramp heads open!)
  const railZMidNorth = P.galleryNorthRampMaxZ + 0.4;
  const railZMidSouth = P.gallerySouthRampMinZ - 0.4;
  addBox(
    rootGroup,
    limestoneMat,
    P.balconyMinX + 0.05,
    P.balconyY + 0.52,
    P.z,
    0.42,
    1.04,
    railZMidSouth - railZMidNorth
  );
  addBox(
    rootGroup,
    electrumGoldMat,
    P.balconyMinX + 0.05,
    P.balconyY + 1.09,
    P.z,
    0.5,
    0.1,
    railZMidSouth - railZMidNorth + 0.2
  );
  addBrazier(rootGroup, P.balconyMinX + 0.6, P.balconyY, P.z - 5.5, 0.8);
  addBrazier(rootGroup, P.balconyMinX + 0.6, P.balconyY, P.z + 5.5, 0.8);

  // 3 Interactive Treasure Chests (synced with openedChestIds)
  const chestVisuals: Array<{ id: string; lidPivot: THREE.Group; currentAngle: number }> = [];
  for (const ch of DESERT_PYRAMID_CHESTS) {
    const chGroup = new THREE.Group();
    chGroup.position.set(ch.x, ch.y, ch.z);
    addBox(chGroup, cedarWoodMat, 0, 0.36, 0, 1.35, 0.72, 0.9);
    addBox(chGroup, electrumGoldMat, 0, 0.36, 0, 1.4, 0.16, 0.94);
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.72, -0.45);
    addBox(lidPivot, cedarWoodMat, 0, 0.16, 0.45, 1.38, 0.32, 0.94);
    addBox(lidPivot, electrumGoldMat, 0, 0.18, 0.45, 1.42, 0.34, 0.22);
    chGroup.add(lidPivot);
    rootGroup.add(chGroup);
    chestVisuals.push({ id: ch.id, lidPivot, currentAngle: 0 });
  }

  // ============================================================================
  // 6) EAST CARAVAN BAZAAR PLAZA, TWIN OBELISKS, GREAT SPHINX & 4 SHOPS
  // ============================================================================
  // Raised Sandstone Bazaar Courtyard Terrace (top = 2.43m, 8cm ABOVE 2.35m sand terrain, zero overlap with pylon!)
  addBox(
    rootGroup,
    warmSandstoneMat,
    (P.pylonFrontX + P.bazaarMaxX) * 0.5,
    plazaDeckY - 0.14,
    P.z,
    P.bazaarMaxX - P.pylonFrontX,
    0.28,
    P.bazaarMaxZ - P.bazaarMinZ
  );
  // Crisp East Trailhead Sandstone Approach Bevel (-396.0 -> -394.4)
  const eastCurb = addBox(rootGroup, warmSandstoneMat, P.bazaarMaxX + 0.7, plazaDeckY - 0.11, P.z, 1.4, 0.16, P.bazaarMaxZ - P.bazaarMinZ);
  eastCurb.rotation.z = -0.06;
  // Central Ceremonial Crimson Carpet (raised +3cm clear of stone slab!)
  addBox(rootGroup, crimsonCarpetMat, -418.4, plazaDeckY + 0.045, P.z, 41.2, 0.05, 4.6);

  // Twin 16.4m Engraved Granite Obelisks (stacked cleanly base -> hieroglyph die -> shaft -> apex, zero overlap!)
  const obShaftGeo = new THREE.CylinderGeometry(0.6, 1.02, 10.5, 4);
  obShaftGeo.rotateY(Math.PI / 4);
  const obTipGeo = new THREE.ConeGeometry(0.84, 1.9, 4);
  obTipGeo.rotateY(Math.PI / 4);
  disposableGeometries.push(obShaftGeo, obTipGeo);

  for (const sideZ of [-P.obeliskOffsetZ, P.obeliskOffsetZ]) {
    const oz = P.z + sideZ;
    addBox(rootGroup, warmSandstoneMat, P.obeliskX, plazaDeckY + 0.75, oz, 2.9, 1.5, 2.9);
    addBox(rootGroup, friezeMat, P.obeliskX, plazaDeckY + 2.75, oz, 2.15, 2.5, 2.15);
    const obShaft = new THREE.Mesh(obShaftGeo, darkGraniteMat);
    obShaft.position.set(P.obeliskX, plazaDeckY + 9.25, oz);
    obShaft.castShadow = !isSoftwareGl;
    const obTip = new THREE.Mesh(obTipGeo, electrumGoldMat);
    obTip.position.set(P.obeliskX, plazaDeckY + 15.45, oz);
    rootGroup.add(obShaft, obTip);
    addBrazier(rootGroup, P.obeliskX + 2.2, plazaDeckY, oz, 0.88);
  }

  // Colossal Composite Great Sphinx Monument at (-414, 322.5) Facing East (+X) (clean non-overlapping boxes!)
  const sphinxGroup = new THREE.Group();
  sphinxGroup.position.set(P.sphinxX, plazaDeckY, P.sphinxZ);
  addBox(sphinxGroup, warmSandstoneMat, 0, 0.45, 0, 13.2, 0.9, 6.0); // Stepped Plinth
  addBox(sphinxGroup, limestoneMat, -0.8, 2.45, 0, 7.6, 3.1, 3.8); // Muscular Torso
  addBox(sphinxGroup, limestoneMat, -4.4, 2.15, 0, 2.4, 2.5, 4.4); // Haunches (cleanly behind torso)
  addBox(sphinxGroup, warmSandstoneMat, -5.2, 1.35, 2.55, 2.2, 0.65, 0.65, -0.25); // Curved Tail
  // Extended Forepaws & Carved Toes Stretching East
  for (const pz of [-1.45, 1.45]) {
    addBox(sphinxGroup, limestoneMat, 4.5, 1.45, pz, 4.2, 1.1, 1.15);
    addBox(sphinxGroup, warmSandstoneMat, 6.3, 1.25, pz, 0.85, 0.72, 1.25);
  }
  // Royal Chest Apron & Lapis-Gold Neck Collar (non-overlapping proud layers)
  addBox(sphinxGroup, limestoneMat, 3.15, 3.45, 0, 1.9, 4.1, 3.2);
  addBox(sphinxGroup, lapisBlueMat, 3.4, 4.3, 0, 1.65, 0.65, 3.48);
  addBox(sphinxGroup, electrumGoldMat, 3.42, 3.82, 0, 1.68, 0.25, 3.52);
  // Pharaoh Head, Striped Nemes Headdress, Stone Beard & Golden Uraeus Cobra Crest
  addBox(sphinxGroup, warmSandstoneMat, 3.65, 6.18, 0, 1.95, 2.15, 2.15);
  addBox(sphinxGroup, lapisBlueMat, 2.65, 6.26, 0, 1.85, 2.45, 3.4);
  addBox(sphinxGroup, electrumGoldMat, 3.25, 7.58, 0, 2.65, 0.22, 3.44);
  addBox(sphinxGroup, electrumGoldMat, 4.5, 8.05, 0, 0.35, 0.75, 0.35);
  addBox(sphinxGroup, lapisBlueMat, 4.72, 4.9, 0, 0.42, 1.05, 0.48);
  rootGroup.add(sphinxGroup);

  // Palm Oasis Watering Basin & Date Palms (z = 264..274)
  const basinOuter = new THREE.CylinderGeometry(2.6, 2.8, 0.88, 16);
  const basinWater = new THREE.CylinderGeometry(2.25, 2.25, 0.14, 16);
  disposableGeometries.push(basinOuter, basinWater);
  const basinMesh = new THREE.Mesh(basinOuter, limestoneMat);
  basinMesh.position.set(P.palmOasisX, plazaDeckY + 0.44, P.palmOasisZ);
  const troughWater = new THREE.Mesh(basinWater, canalWaterMat);
  troughWater.position.set(P.palmOasisX, plazaDeckY + 0.82, P.palmOasisZ);
  rootGroup.add(basinMesh, troughWater);

  // Date Palms (Seamless Overlapping Curved Trunks, Golden Date Clusters & Two-Tier Arching Pinnate Fronds)
  const palmTrunkSegGeo = new THREE.CylinderGeometry(0.24, 0.31, 1.65, 8);
  const palmFrondBaseGeo = new THREE.BoxGeometry(0.42, 0.05, 1.85);
  palmFrondBaseGeo.translate(0, 0, 0.9);
  const palmFrondTipGeo = new THREE.ConeGeometry(0.32, 1.75, 4);
  palmFrondTipGeo.scale(1.2, 1.0, 0.18);
  palmFrondTipGeo.rotateX(Math.PI * 0.5);
  palmFrondTipGeo.translate(0, 0, 0.82);
  const dateClusterGeo = new THREE.SphereGeometry(0.32, 7, 6);
  disposableGeometries.push(palmTrunkSegGeo, palmFrondBaseGeo, palmFrondTipGeo, dateClusterGeo);

  for (const palm of DESERT_PYRAMID_PALMS) {
    const pGroup = new THREE.Group();
    pGroup.position.set(palm.x, plazaDeckY - 0.06, palm.z);
    pGroup.scale.setScalar(palm.scale);
    let curX = 0;
    let curY = 0.72;
    const leanDir = Math.cos(palm.seed * 1.9);
    for (let seg = 0; seg < 6; seg++) {
      const segMesh = new THREE.Mesh(palmTrunkSegGeo, palmBarkMat);
      segMesh.position.set(curX, curY, 0);
      segMesh.rotation.z = leanDir * 0.045 * seg;
      segMesh.scale.setScalar(1 - seg * 0.05);
      pGroup.add(segMesh);
      curX -= leanDir * 0.055 * seg;
      curY += 1.15;
    }
    const crownY = curY - 0.18;
    for (let d = 0; d < 3; d++) {
      const dc = new THREE.Mesh(dateClusterGeo, electrumGoldMat);
      const a = (d * Math.PI * 2) / 3 + palm.seed;
      dc.position.set(curX + Math.cos(a) * 0.34, crownY - 0.32, Math.sin(a) * 0.34);
      pGroup.add(dc);
    }
    // Lower drooping tier + upper arching tier
    const tiers = [
      { count: 9, pitchBase: 0.34, tipDrop: 0.42, lenScale: 1.05, yOff: -0.05 },
      { count: 6, pitchBase: -0.22, tipDrop: 0.36, lenScale: 0.86, yOff: 0.14 },
    ];
    for (const tier of tiers) {
      for (let f = 0; f < tier.count; f++) {
        const frondRoot = new THREE.Group();
        frondRoot.position.set(curX, crownY + tier.yOff, 0);
        frondRoot.rotation.y = (f * Math.PI * 2) / tier.count + palm.seed + tier.yOff * 3.0;
        frondRoot.rotation.x = tier.pitchBase;
        frondRoot.scale.setScalar(tier.lenScale);

        const baseBlade = new THREE.Mesh(palmFrondBaseGeo, palmFrondMat);
        const tipPivot = new THREE.Group();
        tipPivot.position.set(0, 0, 1.72);
        tipPivot.rotation.x = tier.tipDrop;
        tipPivot.add(new THREE.Mesh(palmFrondTipGeo, palmFrondMat));

        frondRoot.add(baseBlade, tipPivot);
        pGroup.add(frondRoot);
      }
    }
    rootGroup.add(pGroup);
  }

  // 4 Interactive Caravan Bazaar Merchant Shops (DESERT_PYRAMID_MERCHANT_STALLS)
  const merchantArms: THREE.Group[] = [];
  const npcTorsoGeo = new THREE.CylinderGeometry(0.24, 0.28, 0.68, 8);
  const npcHeadGeo = new THREE.SphereGeometry(0.18, 10, 10);
  const npcTurbanGeo = new THREE.CylinderGeometry(0.21, 0.23, 0.18, 10);
  const npcArmGeo = new THREE.CylinderGeometry(0.065, 0.055, 0.48, 8);
  npcArmGeo.translate(0, -0.2, 0);
  disposableGeometries.push(npcTorsoGeo, npcHeadGeo, npcTurbanGeo, npcArmGeo);

  for (let sIdx = 0; sIdx < DESERT_PYRAMID_MERCHANT_STALLS.length; sIdx++) {
    const stall = DESERT_PYRAMID_MERCHANT_STALLS[sIdx];
    const stGroup = new THREE.Group();
    stGroup.position.set(stall.x, plazaDeckY, stall.z);
    stGroup.rotation.y = stall.facingYaw;

    const awningTex = createStripedAwningTexture(stall.canopyPrimaryHex, stall.canopyAccentHex);
    disposableTextures.push(awningTex);
    const awningMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: awningTex,
      roughness: 0.78,
      side: THREE.DoubleSide,
    });
    const robeMat = new THREE.MeshStandardMaterial({
      color: stall.robeColorHex,
      roughness: 0.74,
    });
    disposableMaterials.push(awningMat, robeMat);

    // Timber Booth Frame, Slanted Striped Tent Roof & Woven Rug
    addBox(stGroup, warmSandstoneMat, 0, 0.08, 0, 4.4, 0.16, 3.2);
    for (const px of [-2.0, 2.0]) {
      for (const pz of [-1.35, 1.35]) {
        addBox(stGroup, cedarWoodMat, px, 1.65, pz, 0.16, 3.1, 0.16);
      }
    }
    const roofMesh = addBox(stGroup, awningMat, 0, 3.25, 0, 4.7, 0.1, 3.6, 0, !isSoftwareGl);
    roofMesh.rotation.x = 0.16;
    // Front Valance Banner (cleanly tucked below tilted awning front edge at y = 2.93)
    addBox(stGroup, awningMat, 0, 2.71, 1.65, 4.6, 0.42, 0.06, 0, false);

    // Display Counter Table (matching counter-${stall.id} OBB)
    addBox(stGroup, cedarWoodMat, 0, 0.56, 0.55, 3.9, 0.92, 0.92);
    addBox(stGroup, warmSandstoneMat, 0, 1.05, 0.55, 4.05, 0.1, 1.02);
    // Countertop Shop Props Tailored to Each Merchant Specialty (cleanly seated inside counter bounds)
    if (stall.shopType === 'swords') {
      addBox(stGroup, cedarWoodMat, -0.75, 1.16, 0.55, 0.95, 0.12, 0.42);
      addBox(stGroup, electrumGoldMat, -0.75, 1.26, 0.55, 0.85, 0.06, 0.14, 0.18);
      addBox(stGroup, darkGraniteMat, 0.65, 1.26, 0.55, 0.82, 0.06, 0.12, -0.18);
      addBox(stGroup, electrumGoldMat, 0.25, 1.26, 0.55, 0.1, 0.14, 0.26, -0.18);
      addBox(stGroup, cedarWoodMat, 1.5, 1.55, -0.95, 0.9, 1.8, 0.24);
      addBox(stGroup, terracottaMat, 2.45, 0.45, 0.3, 0.55, 0.72, 0.55);
    } else if (stall.shopType === 'stone') {
      addBox(stGroup, lapisBlueMat, -0.8, 1.14, 0.55, 0.85, 0.1, 0.65);
      addBox(stGroup, crystalCyanMat, -0.95, 1.32, 0.55, 0.22, 0.28, 0.22, 0.4);
      addBox(stGroup, amethystGemMat, -0.62, 1.3, 0.55, 0.2, 0.24, 0.2, 0.7);
      addBox(stGroup, electrumGoldMat, 0.65, 1.22, 0.55, 0.72, 0.24, 0.42);
    } else if (stall.shopType === 'clothing_and_timber') {
      addBox(stGroup, crimsonCarpetMat, -0.85, 1.22, 0.55, 0.9, 0.26, 0.55, 0.12);
      addBox(stGroup, lapisBlueMat, 0.45, 1.22, 0.55, 0.85, 0.26, 0.55, -0.1);
      addBox(stGroup, flameGlowMat, 1.38, 1.25, 0.62, 0.22, 0.3, 0.22, 0, false);
    } else {
      addBox(stGroup, terracottaMat, -1.0, 1.2, 0.55, 0.52, 0.24, 0.52);
      addBox(stGroup, electrumGoldMat, -0.35, 1.18, 0.55, 0.52, 0.2, 0.52);
      addBox(stGroup, rubyGemMat, 0.45, 1.18, 0.55, 0.52, 0.2, 0.52);
      addBox(stGroup, terracottaMat, 1.25, 1.4, -0.85, 0.48, 0.8, 0.48);
    }

    // Merchant NPC Standing Behind Counter (must match creatureBoundary.spec.ts name `merchantNpcGroup`)
    const merchantNpcGroup = new THREE.Group();
    merchantNpcGroup.position.set(0, 0.16, -0.58);
    const torso = new THREE.Mesh(npcTorsoGeo, robeMat);
    torso.position.set(0, 0.92, 0);
    const skirt = addBox(merchantNpcGroup, robeMat, 0, 0.38, 0, 0.46, 0.65, 0.32);
    skirt.castShadow = !isSoftwareGl;
    const head = new THREE.Mesh(npcHeadGeo, merchantSkinMat);
    head.position.set(0, 1.45, 0);
    const turban = new THREE.Mesh(npcTurbanGeo, ivoryClothMat);
    turban.position.set(0, 1.62, 0);
    const sash = addBox(merchantNpcGroup, electrumGoldMat, 0, 0.72, 0, 0.5, 0.1, 0.34);
    sash.castShadow = !isSoftwareGl;

    const lArm = new THREE.Mesh(npcArmGeo, robeMat);
    lArm.position.set(-0.29, 1.22, 0);
    lArm.rotation.z = 0.15;

    const rArmPivot = new THREE.Group();
    rArmPivot.position.set(0.29, 1.22, 0);
    rArmPivot.add(new THREE.Mesh(npcArmGeo, robeMat));
    merchantArms.push(rArmPivot);

    merchantNpcGroup.add(torso, head, turban, sash, lArm, rArmPivot);
    stGroup.add(merchantNpcGroup);
    rootGroup.add(stGroup);
  }

  // ============================================================================
  // 7) WARM INTERIOR & BAZAAR LIGHTING (STRICT <= 4 POINT LIGHTS)
  // ============================================================================
  const addLight = (x: number, y: number, z: number, color: number, intensity: number, dist: number) => {
    const l = new THREE.PointLight(color, intensity, dist, 1.4);
    l.position.set(x, y, z);
    l.castShadow = false;
    rootGroup.add(l);
    lanternLights.push(l);
  };
  addLight(P.throneX + 2.0, P.daisY + 6.5, P.throneZ, 0xfbbf24, 2.6, 32);
  addLight(-468.0, P.hallFloorY + 8.5, P.z, 0x38bdf8, 1.8, 30);
  addLight(-460.0, P.balconyY + 3.8, P.z, 0xfbbf24, 2.0, 26);
  addLight(-420.0, P.baseY + 4.8, P.z, 0xfde68a, 1.9, 36);

  scene.add(rootGroup);
  distanceCulledObjects.push({
    obj: rootGroup,
    cx: P.x + 19.0,
    cz: P.z,
    radius: 95.0,
    maxDist: VIEW_DISTANCE + 165.0,
  });

  // ============================================================================
  // RUNTIME ANIMATION TICK
  // ============================================================================
  const updateDesertPyramid = (elapsedTime: number, openedChestIds?: readonly string[]) => {
    if (!rootGroup.visible) return;
    canalWaterMesh.position.y = P.canalWaterY + Math.sin(elapsedTime * 1.4) * 0.025;
    for (let i = 0; i < merchantArms.length; i++) {
      merchantArms[i].rotation.x = -0.35 + Math.sin(elapsedTime * 2.1 + i * 1.4) * 0.22;
    }
    for (let i = 0; i < chestVisuals.length; i++) {
      const cv = chestVisuals[i];
      const targetAngle = openedChestIds?.includes(cv.id) ? -Math.PI * 0.52 : 0;
      cv.currentAngle += (targetAngle - cv.currentAngle) * 0.16;
      cv.lidPivot.rotation.x = cv.currentAngle;
    }
  };

  return { updateDesertPyramid };
}
// #endregion
