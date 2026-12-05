// ============================================================================
// MODULE: World / Models / Structures / Aurelian Abbey Builder
// DESIGN: Builds Aurelian Sea-Abbey & Sunken Nymphaeum at the NE coast/island (344, -540)
//         matching every domain collider, terrain cutout, stair, bridge, door, ladder,
//         water basin, archery target, carillon chime, vault gate, and statue 1:1 (SRP).
// SUMMARY: Renders the Coastal Lantern Trail, Porte du Levant Cliff Gatehouse, 5-Arch
//          Coastal Sea-Viaduct Bridge, Offshore Sea-Quay Pier, Sunken Roman Nymphaeum
//          with cascading aqueduct spouts & Koi Pool, Fortified Courtyard & Ramparts,
//          Coastal Scriptorium, Sea-Wall Archery Promenade (Archery target.glb),
//          Grand Degre Stair, Hanging Cloister Gardens (reused GLB trees & undergrowth),
//          High Abbey Nave, [2, 1, 3] Tidal Carillon Vault Gate + ded_king_skelton.glb,
//          and Bell-Spire Carillon Deck + Mariner Spyglass.
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import * as THREE from 'three';
import {
  ABBEY_ARCHERY_TARGETS,
  ABBEY_CARILLON_NOTES,
  ABBEY_CARILLON_SOLUTION,
  ABBEY_GARDEN_TREES,
  ABBEY_LANTERN_PYLONS,
  ABBEY_SUMMIT_TELESCOPE,
  ABBEY_TRAIL_CAIRNS,
  ARCHERY_TARGET_DIMENSIONS,
  AURELIAN_ABBEY_BEDS,
  AURELIAN_ABBEY_CARILLONS,
  AURELIAN_ABBEY_CHESTS,
  AURELIAN_ABBEY_DOORS,
  AURELIAN_ABBEY_LADDER,
  AURELIAN_ABBEY_POS,
  AURELIAN_ABBEY_STATUES,
  VIEW_DISTANCE,
  aimedTelescopeLookPoint,
  aurelianAbbeyBridgeHeightAt,
  getAbbeySanctumPuzzleState,
  getTelescopeRuntimeAim,
  groundHeightAt,
  isAbbeyVaultUnlocked,
  telescopeViewFor,
} from '../../terrainMath';
import { attachAnimatedWaterWaveShader } from './terrainAndWaterModel';
import { buildInstancedFloraTreeBatch } from './vegetationModels';
import {
  createArcheryTargetModelInstance,
  getLoadedArcheryTargetModel,
  isArcheryTargetModelLoaded,
  loadArcheryTargetModel,
  type IArcheryTargetModelAsset,
} from '../equipment/archeryTargetAssets';
import { getFloraSubmeshes, getFloraTextureUrl } from '../plants/floraAssets';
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

// ======================== HANDLES & CONTRACTS ======================== \\
// #region Handles & Contracts
export interface IAurelianAbbeyBuildResult {
  readonly rootGroup: THREE.Group;
  readonly updateAurelianAbbey: (
    elapsedTime: number,
    playerX: number,
    playerZ: number,
    openDoorIds?: ReadonlySet<string>,
    openedChestIds?: readonly string[]
  ) => void;
}

interface IAbbeyCarillonVisual {
  readonly carillonIndex: 0 | 1 | 2;
  readonly chimeRing: THREE.Mesh;
  readonly bellSwingPivot: THREE.Group;
  readonly pipMeshes: THREE.Mesh[];
  lastTone: number;
  ringImpulse: number;
}

interface IAbbeyChestVisual {
  readonly id: string;
  readonly lidPivot: THREE.Group;
  readonly lockMesh: THREE.Mesh;
  currentAngle: number;
}
// #endregion

// ======================== PROCEDURAL TEXTURES ======================== \\
// #region Procedural Textures
function createTravertineAshlarTexture(disposables: THREE.Texture[]): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#c4b89f';
  c.fillRect(0, 0, size, size);

  const rows = 8;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const cols = r % 2 === 0 ? 4 : 5;
    const colW = size / cols;
    const xOff = r % 2 === 0 ? 0 : -colW * 0.4;
    for (let col = 0; col <= cols; col++) {
      const shade = 214 + (((r * 19 + col * 31) % 22) - 11);
      const warm = ((r + col) % 3) * 5;
      c.fillStyle = `rgb(${shade + warm}, ${shade - 2}, ${shade - warm - 10})`;
      const bx = xOff + col * colW;
      const by = r * rowH;
      c.fillRect(bx + 2, by + 2, colW - 4, rowH - 4);
      c.strokeStyle = 'rgba(255,248,232,0.22)';
      c.lineWidth = 1;
      c.strokeRect(bx + 3, by + 3, colW - 6, rowH - 6);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  disposables.push(tex);
  return tex;
}

function createRomanFlagstoneTexture(disposables: THREE.Texture[]): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#a89f8b';
  c.fillRect(0, 0, size, size);

  const step = 32;
  for (let y = 0; y < size; y += step) {
    const off = ((y / step) % 2) * 16;
    for (let x = -16; x < size; x += step) {
      const delta = ((x * 17 + y * 23) % 18) - 9;
      c.fillStyle = `rgb(${218 + delta}, ${208 + delta}, ${188 + delta})`;
      c.fillRect(x + off + 2, y + 2, step - 4, step - 4);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  disposables.push(tex);
  return tex;
}

function createRoseWindowMosaicTexture(disposables: THREE.Texture[]): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const c = canvas.getContext('2d')!;
  const cx = size * 0.5;
  const cy = size * 0.5;

  c.fillStyle = '#182235';
  c.fillRect(0, 0, size, size);

  const petals = 12;
  for (let i = 0; i < petals; i++) {
    const a0 = (i / petals) * Math.PI * 2;
    const a1 = ((i + 0.85) / petals) * Math.PI * 2;
    c.fillStyle = i % 3 === 0 ? '#0ea5e9' : i % 3 === 1 ? '#f59e0b' : '#e11d48';
    c.beginPath();
    c.moveTo(cx, cy);
    c.arc(cx, cy, 224, a0, a1);
    c.closePath();
    c.fill();
  }

  c.strokeStyle = '#d4a73a';
  for (const [rad, lw] of [
    [236, 10],
    [172, 6],
    [106, 6],
    [52, 5],
  ] as const) {
    c.lineWidth = lw;
    c.beginPath();
    c.arc(cx, cy, rad, 0, Math.PI * 2);
    c.stroke();
  }

  c.fillStyle = '#38bdf8';
  c.beginPath();
  c.arc(cx, cy, 44, 0, Math.PI * 2);
  c.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  disposables.push(tex);
  return tex;
}
// #endregion

// ======================== REUSED GLB FLORA UNDERGROWTH ======================== \\
// #region Reused GLB Undergrowth
function populateAbbeyUndergrowth(
  ctx: IWorldModelBuildContext,
  parent: THREE.Group,
  floraId: 'cornflower' | 'whiteflower' | 'forestfern' | 'forestbush',
  baseScale: number,
  spots: ReadonlyArray<{ x: number; y: number; z: number; scale: number; yaw: number }>
): void {
  if (spots.length === 0) return;
  const submeshes = getFloraSubmeshes(floraId, 'high');
  const dummy = new THREE.Object3D();

  for (const sub of submeshes) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(sub.positions, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(sub.normals, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(sub.uvs, 2));
    geo.setIndex(new THREE.BufferAttribute(sub.indices, 1));
    ctx.disposableGeometries.push(geo);

    let mapTex: THREE.Texture | null = null;
    try {
      const url = getFloraTextureUrl(floraId, sub.matId);
      mapTex = new THREE.TextureLoader().load(url);
      mapTex.colorSpace = THREE.SRGBColorSpace;
      mapTex.flipY = false;
      ctx.disposableTextures.push(mapTex);
    } catch {
      mapTex = null;
    }

    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: mapTex,
      alphaTest: 0.35,
      roughness: 0.78,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    ctx.disposableMaterials.push(mat);

    const inst = new THREE.InstancedMesh(geo, mat, spots.length);
    for (let i = 0; i < spots.length; i++) {
      const s = spots[i];
      dummy.position.set(s.x, s.y, s.z);
      dummy.rotation.set(0, s.yaw, 0);
      dummy.scale.setScalar(baseScale * s.scale);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    parent.add(inst);
  }
}
// #endregion

// ======================== MAIN BUILDER ======================== \\
// #region Main Builder
export function buildAurelianAbbeyModel(
  ctx: IWorldModelBuildContext
): IAurelianAbbeyBuildResult {
  const {
    scene,
    isSoftwareGl,
    disposableGeometries,
    disposableMaterials,
    disposableTextures,
    distanceCulledObjects,
    doorPivotHandles,
    lanternLights,
    animatedWaterMaterials,
  } = ctx;

  const P = AURELIAN_ABBEY_POS;
  const rootGroup = new THREE.Group();
  rootGroup.name = 'AurelianAbbeySanctumRoot';
  scene.add(rootGroup);

  const trailCairnsGroup = new THREE.Group();
  trailCairnsGroup.name = 'AurelianAbbeyTrailCairns';
  scene.add(trailCairnsGroup);

  // Textures & Materials
  const travertineTex = createTravertineAshlarTexture(disposableTextures);
  const flagstoneTex = createRomanFlagstoneTexture(disposableTextures);
  const roseWindowTex = createRoseWindowMosaicTexture(disposableTextures);

  const travertineMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: travertineTex,
    roughness: 0.76,
    metalness: 0.04,
  });
  const flagstoneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: flagstoneTex,
    roughness: 0.84,
    metalness: 0.04,
  });
  const darkSlateMat = new THREE.MeshStandardMaterial({
    color: 0x3b4454,
    roughness: 0.82,
    metalness: 0.06,
  });
  const terracottaMat = new THREE.MeshStandardMaterial({
    color: 0xb65b3d,
    roughness: 0.78,
    metalness: 0.05,
  });
  const cliffGraniteMat = new THREE.MeshStandardMaterial({
    color: 0x6f6c64,
    roughness: 0.9,
    metalness: 0.03,
  });
  const oakTimberMat = new THREE.MeshStandardMaterial({
    color: 0x5d391e,
    roughness: 0.72,
    metalness: 0.05,
  });
  const darkTimberMat = new THREE.MeshStandardMaterial({
    color: 0x3b2312,
    roughness: 0.78,
    metalness: 0.06,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x2a313c,
    roughness: 0.42,
    metalness: 0.25,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0x9b7434,
    roughness: 0.34,
    metalness: 0.24,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9a845,
    roughness: 0.28,
    metalness: 0.25,
  });
  const verdigrisMat = new THREE.MeshStandardMaterial({
    color: 0x3b8b82,
    roughness: 0.5,
    metalness: 0.18,
  });
  const roseMosaicMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: roseWindowTex,
    emissive: 0x0e7490,
    emissiveIntensity: 0.36,
    roughness: 0.35,
    metalness: 0.12,
  });
  const amberFlameMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.55,
    roughness: 0.2,
  });
  const aquaRuneMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.25,
    roughness: 0.22,
  });
  const gemDimMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.45,
    metalness: 0.15,
  });
  const gemLitMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x22d3ee,
    emissiveIntensity: 1.65,
    roughness: 0.18,
  });
  const clothBedMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    roughness: 0.85,
  });
  const clothPillowMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    roughness: 0.78,
  });
  const poolWaterMat = new THREE.MeshPhysicalMaterial({
    color: 0x0e7490,
    emissive: 0x083344,
    emissiveIntensity: 0.35,
    roughness: 0.14,
    metalness: 0.15,
    transparent: true,
    opacity: 0.84,
  });
  attachAnimatedWaterWaveShader(poolWaterMat, 0.04, 2.2);
  animatedWaterMaterials.push(poolWaterMat);

  const conduitWaterMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.72,
    roughness: 0.16,
    transparent: true,
    opacity: 0.8,
  });
  attachAnimatedWaterWaveShader(conduitWaterMat, 0.06, 3.0);
  animatedWaterMaterials.push(conduitWaterMat);

  disposableMaterials.push(
    travertineMat,
    flagstoneMat,
    darkSlateMat,
    terracottaMat,
    cliffGraniteMat,
    oakTimberMat,
    darkTimberMat,
    ironMat,
    bronzeMat,
    brassMat,
    verdigrisMat,
    roseMosaicMat,
    amberFlameMat,
    aquaRuneMat,
    gemDimMat,
    gemLitMat,
    clothBedMat,
    clothPillowMat,
    poolWaterMat,
    conduitWaterMat
  );

  // Shared unit primitives
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 14);
  disposableGeometries.push(unitBox, unitCyl);

  const addBox = (
    parent: THREE.Object3D,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rotY = 0,
    castShadow = !isSoftwareGl
  ): THREE.Mesh => {
    const m = new THREE.Mesh(unitBox, mat);
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    if (rotY !== 0) m.rotation.y = rotY;
    m.castShadow = castShadow;
    m.receiveShadow = !isSoftwareGl;
    parent.add(m);
    return m;
  };

  const addCyl = (
    parent: THREE.Object3D,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    rTop: number,
    rBot: number,
    h: number
  ): THREE.Mesh => {
    const m = new THREE.Mesh(unitCyl, mat);
    m.position.set(x, y, z);
    m.scale.set(rBot * 2, h, rTop * 2);
    m.castShadow = !isSoftwareGl;
    m.receiveShadow = !isSoftwareGl;
    parent.add(m);
    return m;
  };

  // ==========================================================================
  // 1) COASTAL LANTERN TRAIL CAIRNS (x=199..247.5)
  // ==========================================================================
  for (const c of ABBEY_TRAIL_CAIRNS) {
    const gy = groundHeightAt(c.x, c.z);
    addBox(trailCairnsGroup, cliffGraniteMat, c.x, gy + 0.4, c.z, 1.0, 0.9, 1.0);
    addBox(trailCairnsGroup, travertineMat, c.x, gy + 1.35, c.z, 0.65, 1.1, 0.65);
    addBox(trailCairnsGroup, amberFlameMat, c.x, gy + 2.05, c.z, 0.42, 0.45, 0.42, 0, false);
    addBox(trailCairnsGroup, bronzeMat, c.x, gy + 2.4, c.z, 0.72, 0.18, 0.72);
  }

  // ==========================================================================
  // 2) MAINLAND CLIFF THRESHOLD PLAZA & PORTE DU LEVANT GATEHOUSE (x=230..260)
  // ==========================================================================
  // Approach ramp slab & cliff threshold terrace
  for (let s = 0; s < 16; s++) {
    const t0 = s / 16;
    const t1 = (s + 1) / 16;
    const xMid = P.approachRampStartX + ((t0 + t1) * 0.5) * (P.approachRampEndX - P.approachRampStartX);
    const yMid = 26.8 + ((t0 + t1) * 0.5) * (P.approachY - 26.8);
    addBox(rootGroup, flagstoneMat, xMid, yMid - 0.16, P.z, 1.1, 0.32, 10.2);
  }
  addBox(rootGroup, flagstoneMat, 253.0, P.approachY - 0.25, P.z, 14.2, 0.5, 18.4);
  addBox(rootGroup, cliffGraniteMat, 253.0, P.approachY - 6.0, P.z, 14.4, 11.0, 18.8);

  // Twin Levant Cliff Gatehouse Towers (x=254..260, framing 6.4m ocean reveal arch)
  for (const gz of [-546.3, -533.7]) {
    addBox(rootGroup, travertineMat, 257.0, P.approachY + 4.6, gz, 6.0, 9.2, 5.8);
    addBox(rootGroup, darkSlateMat, 257.0, P.approachY + 9.4, gz, 6.4, 0.5, 6.2);
    // Crenellations
    for (const cx of [254.6, 259.4]) {
      for (const czOff of [-2.2, 0, 2.2]) {
        addBox(rootGroup, travertineMat, cx, P.approachY + 10.1, gz + czOff, 0.9, 1.0, 1.1);
      }
    }
  }
  // Overhead vaulted cliff gatehouse lintel & aqueduct arch
  addBox(rootGroup, travertineMat, 257.0, P.approachY + 7.2, P.z, 5.8, 2.2, 7.2);
  addBox(rootGroup, conduitWaterMat, 257.0, P.approachY + 8.42, P.z, 4.4, 0.25, 12.8, 0, false);

  // ==========================================================================
  // 3) 5-ARCH COASTAL SEA-VIADUCT BRIDGE (x=260..308, z=-540, y=24m -> 14m)
  // ==========================================================================
  const bridgeSegs = 32;
  const bridgeSpan = P.bridgeEndX - P.bridgeStartX;
  const segLen = bridgeSpan / bridgeSegs;
  for (let i = 0; i < bridgeSegs; i++) {
    const t0 = i / bridgeSegs;
    const t1 = (i + 1) / bridgeSegs;
    const x0 = P.bridgeStartX + t0 * bridgeSpan;
    const x1 = P.bridgeStartX + t1 * bridgeSpan;
    const y0 = aurelianAbbeyBridgeHeightAt(x0) ?? P.courtyardY;
    const y1 = aurelianAbbeyBridgeHeightAt(x1) ?? P.courtyardY;
    const xMid = (x0 + x1) * 0.5;
    const yMid = (y0 + y1) * 0.5;
    const slope = Math.atan2(y1 - y0, x1 - x0);

    const deckSeg = new THREE.Mesh(unitBox, flagstoneMat);
    deckSeg.position.set(xMid, yMid - 0.18, P.z);
    deckSeg.scale.set(segLen * 1.08, 0.36, P.bridgeHalfW * 2);
    deckSeg.rotation.z = slope;
    deckSeg.castShadow = !isSoftwareGl;
    deckSeg.receiveShadow = !isSoftwareGl;
    rootGroup.add(deckSeg);

    // Side stone curb parapets matching bridge slope
    for (const side of [-1, 1] as const) {
      const rail = new THREE.Mesh(unitBox, travertineMat);
      rail.position.set(xMid, yMid + 0.58, P.z + side * (P.bridgeHalfW + 0.28));
      rail.scale.set(segLen * 1.06, 1.15, 0.54);
      rail.rotation.z = slope;
      rootGroup.add(rail);
    }
  }
  // 5 Deep Sea Viaduct Piers anchored down to seabed (-9m) + vaulted stone arch spandrels
  for (let pIdx = 0; pIdx < 5; pIdx++) {
    const px = P.bridgeStartX + 4.5 + pIdx * 9.8;
    const py = aurelianAbbeyBridgeHeightAt(px) ?? 18.0;
    const pierH = py - -9.0;
    addBox(rootGroup, cliffGraniteMat, px, -9.0 + pierH * 0.5 - 0.25, P.z, 2.8, pierH, P.bridgeHalfW * 2 + 1.0);
    addBox(rootGroup, travertineMat, px, py - 1.2, P.z, 3.2, 1.4, P.bridgeHalfW * 2 + 1.2);
  }
  for (let archIdx = 0; archIdx < 4; archIdx++) {
    const ax = P.bridgeStartX + 9.4 + archIdx * 9.8;
    const ay = (aurelianAbbeyBridgeHeightAt(ax) ?? 18.0) - 2.6;
    const archMesh = new THREE.Mesh(
      new THREE.TorusGeometry(3.6, 0.68, 8, 16, Math.PI),
      travertineMat
    );
    disposableGeometries.push(archMesh.geometry);
    archMesh.position.set(ax, ay - 2.4, P.z);
    rootGroup.add(archMesh);
  }

  // ==========================================================================
  // 4) ISLAND SEA-GATE & MIDDLE TIDAL COURTYARD (y=14.0m) + RAMPART WALK (y=18.2m)
  // ==========================================================================
  // Main Island Foundation Rock (below 14m) & Travertine Cloister-Nave Podium (14m -> 22m)
  addBox(rootGroup, cliffGraniteMat, 338.0, 5.5, -548.0, 62.0, 17.0, 42.0);
  addBox(rootGroup, cliffGraniteMat, 370.0, 5.5, -540.0, 48.0, 17.0, 44.0);
  addBox(rootGroup, travertineMat, 370.0, 18.0, -540.0, 48.0, 8.0, 44.0);
  for (let px = 348.0; px <= 390.0; px += 7.0) {
    addBox(rootGroup, travertineMat, px, 18.0, -517.8, 1.4, 8.0, 0.8);
    addBox(rootGroup, travertineMat, px, 18.0, -562.2, 1.4, 8.0, 0.8);
  }

  // Island Sea-Gate Towers (x=306.8..310.4) & Animated Double Gate Door (abbey-seagate-door)
  addBox(rootGroup, travertineMat, 308.6, P.courtyardY + 4.25, -545.5, 3.6, 8.5, 5.4);
  addBox(rootGroup, travertineMat, 308.6, P.courtyardY + 4.25, -534.1, 3.6, 8.5, 6.2);
  addBox(rootGroup, travertineMat, 308.6, P.courtyardY + 6.4, P.z, 3.4, 2.2, 6.2);
  {
    const seaGateDef = AURELIAN_ABBEY_DOORS[0];
    const leftPivot = new THREE.Group();
    leftPivot.position.set(seaGateDef.x, seaGateDef.y, -542.7);
    const rightPivot = new THREE.Group();
    rightPivot.position.set(seaGateDef.x, seaGateDef.y, -537.3);
    addBox(leftPivot, darkTimberMat, 0, 2.3, 1.32, 0.28, 4.6, 2.62);
    addBox(leftPivot, ironMat, 0, 2.3, 1.32, 0.34, 0.24, 2.64);
    addBox(rightPivot, darkTimberMat, 0, 2.3, -1.32, 0.28, 4.6, 2.62);
    addBox(rightPivot, ironMat, 0, 2.3, -1.32, 0.34, 0.24, 2.64);
    rootGroup.add(leftPivot, rightPivot);
    doorPivotHandles.push({
      id: seaGateDef.id,
      leftPivot,
      rightPivot,
      currentAngle: 0,
    });
  }

  // Tidal Courtyard Cobblestone Paving (308..368, -568..-528, y=14.0m)
  addBox(rootGroup, flagstoneMat, 338.0, P.courtyardY - 0.2, -548.0, 60.0, 0.4, 40.0);

  // Curtain Perimeter Parapets & Crenellations
  addBox(rootGroup, travertineMat, 307.9, P.rampartY - 1.5, -558.7, 1.4, 5.8, 19.5);
  addBox(rootGroup, travertineMat, 307.9, P.courtyardY + 0.7, -529.2, 1.4, 1.4, 3.5);
  addBox(rootGroup, travertineMat, 338.0, P.rampartY - 1.5, -568.6, 61.0, 5.8, 1.2);
  addBox(rootGroup, travertineMat, 327.0, P.courtyardY + 0.62, -527.95, 38.0, 1.25, 0.9);
  for (let cx = 310.0; cx <= 366.0; cx += 3.2) {
    addBox(rootGroup, travertineMat, cx, P.rampartY + 1.0, -568.6, 1.3, 1.0, 0.9);
  }

  // West Rampart Walk (y=18.2m) & Rampart Staircase (z=-545 -> -556)
  for (let i = 0; i < 12; i++) {
    const zStep = P.rampartStairFootZ - ((i + 0.5) / 12) * (P.rampartStairFootZ - P.rampartStairTopZ);
    const yStep = P.courtyardY + ((i + 0.5) / 12) * (P.rampartY - P.courtyardY);
    addBox(rootGroup, travertineMat, 313.2, yStep - 0.25, zStep, 4.0, 0.5, 1.15);
  }
  addBox(rootGroup, flagstoneMat, 311.9, P.rampartY - 0.2, -562.0, 6.6, 0.4, 12.0);
  addBox(rootGroup, flagstoneMat, 327.3, P.rampartY - 0.2, -565.75, 37.4, 0.4, 4.5);

  // ==========================================================================
  // 5) ENTERABLE COASTAL SCRIPTORIUM & PILGRIM REFECTORY (316..338, -563..-550)
  // ==========================================================================
  const scMidX = (P.scriptoriumMinX + P.scriptoriumMaxX) * 0.5;
  const scMidZ = (P.scriptoriumMinZ + P.scriptoriumMaxZ) * 0.5;
  addBox(rootGroup, darkTimberMat, scMidX, P.scriptoriumFloorY - 0.1, scMidZ, 22.0, 0.2, 13.0);
  addBox(rootGroup, travertineMat, scMidX, 16.9, P.scriptoriumMinZ - 0.1, 22.0, 5.4, 0.9);
  addBox(rootGroup, travertineMat, P.scriptoriumMinX, 16.9, scMidZ, 0.9, 5.4, 13.0);
  addBox(rootGroup, travertineMat, P.scriptoriumMaxX, 16.9, scMidZ, 0.9, 5.4, 13.0);
  addBox(rootGroup, travertineMat, 320.7, 16.9, P.scriptoriumMaxZ, 9.4, 5.4, 0.9);
  addBox(rootGroup, travertineMat, 333.3, 16.9, P.scriptoriumMaxZ, 9.4, 5.4, 0.9);
  addBox(rootGroup, travertineMat, 327.0, 18.7, P.scriptoriumMaxZ, 3.2, 1.8, 0.9);
  // Terracotta hipped gable roof
  addBox(rootGroup, terracottaMat, scMidX, P.scriptoriumRoofY - 0.2, scMidZ, 23.2, 0.4, 14.2);
  addBox(rootGroup, terracottaMat, scMidX, P.scriptoriumRoofY + 0.9, scMidZ, 19.6, 1.2, 10.6);

  // Scriptorium Stained Glass Lancet Windows & Interior Furnishings (Bed, Tables, Bookshelves)
  for (const wx of [321.5, 332.5]) {
    addBox(rootGroup, roseMosaicMat, wx, P.scriptoriumFloorY + 2.6, P.scriptoriumMaxZ - 0.46, 1.5, 2.2, 0.12, 0, false);
  }
  {
    const scDoor = AURELIAN_ABBEY_DOORS[1];
    const leftPivot = new THREE.Group();
    leftPivot.position.set(325.45, scDoor.y, scDoor.z);
    const rightPivot = new THREE.Group();
    rightPivot.position.set(328.55, scDoor.y, scDoor.z);
    addBox(leftPivot, oakTimberMat, 0.78, 1.75, 0, 1.54, 3.5, 0.22);
    addBox(rightPivot, oakTimberMat, -0.78, 1.75, 0, 1.54, 3.5, 0.22);
    rootGroup.add(leftPivot, rightPivot);
    doorPivotHandles.push({ id: scDoor.id, leftPivot, rightPivot, currentAngle: 0 });
  }
  // Archivist's Rest Bed (bed-abbey-scriptorium)
  const scBed = AURELIAN_ABBEY_BEDS[0];
  addBox(rootGroup, darkTimberMat, scBed.x, scBed.y + 0.25, scBed.z, 2.3, 0.45, 1.45);
  addBox(rootGroup, clothBedMat, scBed.x + 0.1, scBed.y + 0.56, scBed.z, 2.0, 0.22, 1.25);
  addBox(rootGroup, clothPillowMat, scBed.x - 0.72, scBed.y + 0.7, scBed.z, 0.48, 0.16, 1.05);
  // Central oak refectory desk & wall bookcases
  addBox(rootGroup, oakTimberMat, 327.0, P.scriptoriumFloorY + 0.48, -557.2, 4.4, 0.14, 1.6);
  addBox(rootGroup, darkTimberMat, 327.0, P.scriptoriumFloorY + 0.22, -557.2, 3.8, 0.44, 1.2);
  addBox(rootGroup, darkTimberMat, 327.0, P.scriptoriumFloorY + 1.6, P.scriptoriumMinZ + 0.75, 7.2, 3.2, 0.65);

  if (!isSoftwareGl) {
    const scLight = new THREE.PointLight(0xffb74d, 0, 18, 1.5);
    scLight.position.set(scMidX, P.scriptoriumFloorY + 3.8, scMidZ);
    scLight.userData.baseIntensity = 2.2;
    rootGroup.add(scLight);
    lanternLights.push(scLight);
  }

  // ==========================================================================
  // 6) COURTYARD ARCHERY PROMENADE (Archery target.glb) & CONCORD TABLET
  // ==========================================================================
  const abbeyTargetMounts: THREE.Group[] = [];
  for (const tgt of ABBEY_ARCHERY_TARGETS) {
    const mount = new THREE.Group();
    mount.position.set(tgt.x, P.courtyardY, tgt.z);
    mount.rotation.y = tgt.yaw;
    rootGroup.add(mount);
    abbeyTargetMounts.push(mount);
  }
  const mountAbbeyArcheryTargets = (asset: IArcheryTargetModelAsset) => {
    for (const m of abbeyTargetMounts) {
      if (m.children.length > 0) continue;
      m.add(
        createArcheryTargetModelInstance(asset, {
          scale: ARCHERY_TARGET_DIMENSIONS.scale,
          castShadow: !isSoftwareGl,
          receiveShadow: !isSoftwareGl,
        })
      );
    }
  };
  if (isArcheryTargetModelLoaded()) {
    mountAbbeyArcheryTargets(getLoadedArcheryTargetModel());
  } else {
    void loadArcheryTargetModel()
      .then((asset) => {
        if (rootGroup.parent) mountAbbeyArcheryTargets(asset);
      })
      .catch(() => undefined);
  }

  // Engraved Concord Pedestal beside Grand Degre displaying [2, 1, 3] solution visually
  addBox(rootGroup, travertineMat, 328.2, P.courtyardY + 0.6, -547.8, 2.2, 1.2, 1.2);
  addBox(rootGroup, darkSlateMat, 328.2, P.courtyardY + 1.32, -547.8, 2.0, 0.18, 1.0);
  for (let col = 0; col < 3; col++) {
    const px = 327.55 + col * 0.65;
    const pipCount = ABBEY_CARILLON_SOLUTION[col];
    for (let k = 0; k < pipCount; k++) {
      addBox(rootGroup, aquaRuneMat, px, P.courtyardY + 1.5 + k * 0.22, -547.8, 0.16, 0.16, 0.16, 0, false);
    }
  }

  // ==========================================================================
  // 7) LOWER SEA-QUAY PIER, LONG COASTAL STAIR & SUNKEN ROMAN NYMPHAEUM
  // ==========================================================================
  // Offshore Stone Sea Quay Pier (304..334, -492..-478, deck y=1.8m)
  addBox(rootGroup, cliffGraniteMat, 319.0, -3.5, -485.0, 30.0, 9.8, 14.0);
  addBox(rootGroup, flagstoneMat, 319.0, P.quayY - 0.18, -485.0, 30.2, 0.36, 14.2);
  for (const bx of [307.0, 319.0, 331.0]) {
    addCyl(rootGroup, ironMat, bx, P.quayY + 0.45, -478.8, 0.28, 0.34, 0.9);
  }

  // Quay-to-Nymphaeum Steps (z=-492 -> -504, y=1.8m -> 3.4m)
  for (let i = 0; i < 8; i++) {
    const zStep = P.quayStairFootZ - ((i + 0.5) / 8) * (P.quayStairFootZ - P.quayStairTopZ);
    const yStep = P.quayY + ((i + 0.5) / 8) * (P.nymphaeumY - P.quayY);
    addBox(rootGroup, travertineMat, 309.0, yStep - 0.2, zStep, 6.0, 0.4, 1.6);
  }

  // Long Coastal Stair (x=302..308, z=-504..-528, y=3.4m -> 14.0m)
  for (let i = 0; i < 24; i++) {
    const zStep = P.coastalStairFootZ - ((i + 0.5) / 24) * (P.coastalStairFootZ - P.coastalStairTopZ);
    const yStep = P.nymphaeumY + ((i + 0.5) / 24) * (P.courtyardY - P.nymphaeumY);
    addBox(rootGroup, travertineMat, 305.0, yStep - 0.28, zStep, 6.0, 0.56, 1.15);
  }
  // Nymphaeum West Sea-Wall Pier Buttresses under Coastal Stair
  addBox(rootGroup, cliffGraniteMat, 305.0, 3.0, -516.0, 6.2, 11.0, 24.5);

  // Sunken Roman Nymphaeum Terrace (310..342, -526..-504, y=3.4m) with Cutout Koi Pool
  const nymDeckShape = new THREE.Shape();
  nymDeckShape.moveTo(P.nymphaeumMinX, P.nymphaeumMinZ);
  nymDeckShape.lineTo(P.nymphaeumMaxX, P.nymphaeumMinZ);
  nymDeckShape.lineTo(P.nymphaeumMaxX, P.nymphaeumMaxZ);
  nymDeckShape.lineTo(P.nymphaeumMinX, P.nymphaeumMaxZ);
  nymDeckShape.closePath();
  const nymHole = new THREE.Path();
  nymHole.absarc(P.nymphaeumPoolX, P.nymphaeumPoolZ, P.nymphaeumPoolR, 0, Math.PI * 2, true);
  nymDeckShape.holes.push(nymHole);
  const nymDeckGeo = new THREE.ExtrudeGeometry(nymDeckShape, {
    depth: 1.5,
    bevelEnabled: false,
    curveSegments: 36,
  });
  nymDeckGeo.rotateX(Math.PI / 2);
  disposableGeometries.push(nymDeckGeo);
  const nymDeckMesh = new THREE.Mesh(nymDeckGeo, flagstoneMat);
  nymDeckMesh.position.set(0, P.nymphaeumY, 0);
  nymDeckMesh.receiveShadow = !isSoftwareGl;
  rootGroup.add(nymDeckMesh);
  // Textured stone seabed plinth under Nymphaeum (eliminates sea gap under slab edge) & flagstone walkway aprons
  addBox(rootGroup, cliffGraniteMat, 326.0, -0.45, -515.0, 32.2, 6.9, 22.4);
  addBox(rootGroup, travertineMat, 326.0, P.nymphaeumY - 0.55, -504.1, 32.4, 1.1, 0.9);
  addBox(rootGroup, travertineMat, 341.9, P.nymphaeumY - 0.55, -515.0, 0.9, 1.1, 22.4);

  // Nymphaeum Koi Pool Basin Floor, Marble Rim & Animated Water Plane
  const poolBedGeo = new THREE.CircleGeometry(P.nymphaeumPoolR + 0.4, 36);
  poolBedGeo.rotateX(-Math.PI / 2);
  disposableGeometries.push(poolBedGeo);
  const poolBed = new THREE.Mesh(poolBedGeo, darkSlateMat);
  poolBed.position.set(P.nymphaeumPoolX, P.nymphaeumPoolBedY, P.nymphaeumPoolZ);
  rootGroup.add(poolBed);

  const poolRimGeo = new THREE.TorusGeometry(P.nymphaeumPoolR + 0.2, 0.36, 10, 40);
  poolRimGeo.rotateX(Math.PI / 2);
  disposableGeometries.push(poolRimGeo);
  const poolRim = new THREE.Mesh(poolRimGeo, travertineMat);
  poolRim.position.set(P.nymphaeumPoolX, P.nymphaeumY + 0.25, P.nymphaeumPoolZ);
  rootGroup.add(poolRim);

  const poolWaterGeo = new THREE.CircleGeometry(P.nymphaeumPoolR, 36);
  poolWaterGeo.rotateX(-Math.PI / 2);
  disposableGeometries.push(poolWaterGeo);
  const poolWater = new THREE.Mesh(poolWaterGeo, poolWaterMat);
  poolWater.position.set(P.nymphaeumPoolX, P.nymphaeumPoolWaterY, P.nymphaeumPoolZ);
  rootGroup.add(poolWater);

  // Nymphaeum Back Aqueduct Retaining Wall (Travertine Ashlar + Niche Trim) & Cascading Water Falls
  addBox(rootGroup, travertineMat, 326.0, 8.7, -526.6, 32.0, 10.6, 1.3);
  addBox(rootGroup, travertineMat, 343.0, 8.7, -515.0, 2.0, 10.6, 22.5);
  addBox(rootGroup, brassMat, 326.0, P.nymphaeumY + 9.25, -525.8, 32.2, 0.36, 1.6);
  for (const colX of [314.0, 319.5, 326.0, 332.5, 338.0]) {
    addCyl(rootGroup, travertineMat, colX, P.nymphaeumY + 4.4, -525.2, 0.55, 0.65, 8.8);
    addBox(rootGroup, bronzeMat, colX, P.nymphaeumY + 8.95, -525.2, 1.5, 0.4, 1.5);
  }
  // Twin cascading shimmering aqueduct water chutes + horizontal spillway troughs pouring cleanly into the Nymphaeum Koi Pool
  for (const spoutX of [322.8, 329.2]) {
    addBox(rootGroup, bronzeMat, spoutX, P.courtyardY - 1.15, -525.2, 1.3, 0.65, 2.2);
    addBox(rootGroup, conduitWaterMat, spoutX, 8.1, -523.9, 0.72, 9.2, 0.32, 0, false);
    addBox(rootGroup, travertineMat, spoutX, P.nymphaeumY + 0.25, -522.4, 1.32, 0.52, 3.6);
    addBox(rootGroup, conduitWaterMat, spoutX, P.nymphaeumY + 0.56, -522.4, 0.76, 0.18, 3.55, 0, false);
  }

  // ==========================================================================
  // 8) GRAND DEGRE STAIR, HANGING CLOISTER GARDENS & WELLSPRING (y=14m -> 22m)
  // ==========================================================================
  for (let i = 0; i < 18; i++) {
    const xStep = P.grandDegreMinX + ((i + 0.5) / 18) * (P.grandDegreMaxX - P.grandDegreMinX);
    const yStep = P.courtyardY + ((i + 0.5) / 18) * (P.cloisterY - P.courtyardY);
    addBox(rootGroup, travertineMat, xStep, yStep - 0.25, P.z, 1.05, 0.5, 9.0);
  }
  addBox(rootGroup, travertineMat, 338.0, 18.2, P.grandDegreMinZ - 0.32, 16.4, 7.6, 0.64);
  addBox(rootGroup, travertineMat, 338.0, 18.2, P.grandDegreMaxZ + 0.32, 16.4, 7.6, 0.64);

  // Hanging Cloister Upper Terrace (346..370, -562..-518, y=22.0m)
  addBox(rootGroup, flagstoneMat, 358.0, P.cloisterY - 0.2, P.z, 24.0, 0.4, 44.0);
  addBox(rootGroup, travertineMat, 358.0, P.cloisterY + 0.62, P.cloisterMinZ - 0.15, 24.4, 1.25, 0.8);
  addBox(rootGroup, travertineMat, 358.0, P.cloisterY + 0.62, P.cloisterMaxZ + 0.15, 24.4, 1.25, 0.8);
  addBox(rootGroup, travertineMat, P.cloisterMinX - 0.15, P.cloisterY + 0.62, -553.2, 0.8, 1.25, 17.6);
  addBox(rootGroup, travertineMat, P.cloisterMinX - 0.15, P.cloisterY + 0.62, -526.8, 0.8, 1.25, 17.6);

  // Cloister Central Fountain Wellspring (center 358, -540)
  const wellRimGeo = new THREE.TorusGeometry(2.0, 0.38, 10, 24);
  wellRimGeo.rotateX(Math.PI / 2);
  disposableGeometries.push(wellRimGeo);
  const wellRim = new THREE.Mesh(wellRimGeo, travertineMat);
  wellRim.position.set(P.cloisterWellX, P.cloisterY + 0.52, P.cloisterWellZ);
  rootGroup.add(wellRim);
  const wellWaterGeo = new THREE.CircleGeometry(1.85, 24);
  wellWaterGeo.rotateX(-Math.PI / 2);
  disposableGeometries.push(wellWaterGeo);
  const wellWater = new THREE.Mesh(wellWaterGeo, poolWaterMat);
  wellWater.position.set(P.cloisterWellX, P.cloisterWellWaterY, P.cloisterWellZ);
  rootGroup.add(wellWater);

  // ==========================================================================
  // 9) HIGH ABBEY NAVE & SEALED TIDE-VAULT APSE (370..394, -554..-526, y=22.2m)
  // ==========================================================================
  const naveMidX = (P.naveMinX + P.naveMaxX) * 0.5;
  addBox(rootGroup, flagstoneMat, naveMidX, P.naveFloorY - 0.1, P.z, 24.0, 0.2, 28.0);
  // West Facade flanking abbey-nave-door
  addBox(rootGroup, travertineMat, P.naveMinX, 27.5, -548.1, 1.1, 10.6, 11.8);
  addBox(rootGroup, travertineMat, P.naveMinX, 27.5, -531.9, 1.1, 10.6, 11.8);
  addBox(rootGroup, travertineMat, P.naveMinX, 30.2, P.z, 1.1, 5.2, 4.4);
  // Illuminated Rose Window above Abbey West Nave Portal
  const roseGeo = new THREE.CylinderGeometry(3.1, 3.1, 0.24, 24);
  roseGeo.rotateZ(Math.PI / 2);
  disposableGeometries.push(roseGeo);
  const roseWindowMesh = new THREE.Mesh(roseGeo, roseMosaicMat);
  roseWindowMesh.position.set(P.naveMinX - 0.55, 29.5, P.z);
  rootGroup.add(roseWindowMesh);

  // Side Nave Walls, Buttresses, East Apse & Vaulted Nave Roof
  addBox(rootGroup, travertineMat, naveMidX, 27.5, P.naveMinZ - 0.1, 24.0, 10.6, 1.1);
  addBox(rootGroup, travertineMat, naveMidX, 27.5, P.naveMaxZ + 0.1, 24.0, 10.6, 1.1);
  addBox(rootGroup, travertineMat, P.naveMaxX, 27.5, P.z, 1.3, 10.6, 28.0);
  addBox(rootGroup, oakTimberMat, naveMidX, P.naveRoofY - 0.25, P.z, 25.6, 0.5, 29.6);
  addBox(rootGroup, terracottaMat, naveMidX, P.naveRoofY + 1.3, P.z, 21.0, 2.2, 23.0);

  // Vaulted Ceiling Beams, Clerestory Stained Glass Lancets, Warm Sconces & Sanctuary Oak Pews
  for (const rxBeam of [375.0, 380.0, 387.5]) {
    addBox(rootGroup, darkTimberMat, rxBeam, P.naveRoofY - 0.85, P.z, 0.85, 0.7, 26.8);
  }
  for (const wxLan of [373.8, 377.8, 381.8]) {
    addBox(rootGroup, roseMosaicMat, wxLan, P.naveFloorY + 6.4, P.naveMinZ + 0.52, 1.5, 3.4, 0.16, 0, false);
    addBox(rootGroup, roseMosaicMat, wxLan, P.naveFloorY + 6.4, P.naveMaxZ - 0.52, 1.5, 3.4, 0.16, 0, false);
    addBox(rootGroup, amberFlameMat, wxLan, P.naveFloorY + 3.2, P.naveMinZ + 0.62, 0.36, 0.45, 0.24, 0, false);
    addBox(rootGroup, amberFlameMat, wxLan, P.naveFloorY + 3.2, P.naveMaxZ - 0.62, 0.36, 0.45, 0.24, 0, false);
  }
  for (const pewX of [374.5, 377.5]) {
    addBox(rootGroup, oakTimberMat, pewX, P.naveFloorY + 0.35, -544.5, 0.75, 0.65, 3.2);
    addBox(rootGroup, oakTimberMat, pewX, P.naveFloorY + 0.35, -535.5, 0.75, 0.65, 3.2);
  }

  // Vault Flanking Screens & Sinking Tidal Rune-Gate (x=384.5)
  addBox(rootGroup, travertineMat, P.vaultGateX, 27.5, -548.2, 1.0, 10.6, 11.6);
  addBox(rootGroup, travertineMat, P.vaultGateX, 27.5, -531.8, 1.0, 10.6, 11.6);
  addBox(rootGroup, travertineMat, P.vaultGateX, 30.0, P.z, 1.0, 5.6, 4.8);

  const vaultGateGroup = new THREE.Group();
  vaultGateGroup.position.set(P.vaultGateX, 0, P.z);
  addBox(vaultGateGroup, bronzeMat, 0, P.naveFloorY + 4.4, 0, 0.65, 0.48, 4.8);
  for (let bar = -1.8; bar <= 1.8; bar += 0.9) {
    addBox(vaultGateGroup, brassMat, 0, P.naveFloorY + 2.2, bar, 0.28, 4.3, 0.28);
  }
  const sealGeo = new THREE.BoxGeometry(0.42, 0.95, 0.95);
  disposableGeometries.push(sealGeo);
  const sealMesh = new THREE.Mesh(sealGeo, aquaRuneMat);
  sealMesh.position.set(0, P.naveFloorY + 2.2, 0);
  sealMesh.rotation.x = Math.PI / 4;
  vaultGateGroup.add(sealMesh);
  rootGroup.add(vaultGateGroup);

  // Swinging Abbey Nave Door (abbey-nave-door)
  {
    const naveDoor = AURELIAN_ABBEY_DOORS[2];
    const leftPivot = new THREE.Group();
    leftPivot.position.set(naveDoor.x, naveDoor.y, -542.15);
    const rightPivot = new THREE.Group();
    rightPivot.position.set(naveDoor.x, naveDoor.y, -537.85);
    addBox(leftPivot, oakTimberMat, 0, 2.2, 1.06, 0.26, 4.4, 2.1);
    addBox(leftPivot, brassMat, 0, 2.2, 1.06, 0.3, 0.2, 2.12);
    addBox(rightPivot, oakTimberMat, 0, 2.2, -1.06, 0.26, 4.4, 2.1);
    addBox(rightPivot, brassMat, 0, 2.2, -1.06, 0.3, 0.2, 2.12);
    rootGroup.add(leftPivot, rightPivot);
    doorPivotHandles.push({ id: naveDoor.id, leftPivot, rightPivot, currentAngle: 0 });
  }

  // Interior Nave Columns & Gilded Sea-King Ossuary Statue (ded_king_skelton.glb) in Vault Apse
  for (const px of [375.0, 380.0]) {
    for (const pz of [-546.5, -533.5]) {
      addCyl(rootGroup, travertineMat, px, 27.4, pz, 0.55, 0.65, 10.4);
    }
  }
  const ossuaryPedestal = new THREE.Group();
  ossuaryPedestal.position.set(391.8, P.naveFloorY, P.z);
  addBox(ossuaryPedestal, travertineMat, 0, 0.45, 0, 2.6, 0.9, 2.6);
  addBox(ossuaryPedestal, brassMat, 0, 0.98, 0, 2.3, 0.16, 2.3);
  rootGroup.add(ossuaryPedestal);

  const mountOssuaryStatue = (asset: IStatueModelAsset) => {
    const inst = createStatueModelInstance(asset, {
      scale: 2.35,
      castShadow: !isSoftwareGl,
      receiveShadow: !isSoftwareGl,
    });
    inst.position.set(0, 1.06, 0);
    inst.rotation.y = -Math.PI * 0.5;
    ossuaryPedestal.add(inst);
  };
  if (isStatueModelLoaded('ded_king_skelton')) {
    mountOssuaryStatue(getLoadedStatueModel('ded_king_skelton'));
  } else {
    void loadStatueModel('ded_king_skelton')
      .then(mountOssuaryStatue)
      .catch(() => undefined);
  }

  if (!isSoftwareGl) {
    const naveLight = new THREE.PointLight(0x93c5fd, 0, 26, 1.4);
    naveLight.position.set(naveMidX, P.naveFloorY + 6.5, P.z);
    naveLight.userData.baseIntensity = 2.5;
    rootGroup.add(naveLight);
    lanternLights.push(naveLight);
  }

  // ==========================================================================
  // 10) BELL-SPIRE TOWER, HATCH DECK, GIANT CARILLON BELL & SPYGLASS (y=33.4m)
  // ==========================================================================
  addBox(
    rootGroup,
    travertineMat,
    P.bellSpireX,
    (P.cloisterY + P.bellSpireDeckY) * 0.5 - 0.1,
    P.bellSpireZ,
    3.0,
    P.bellSpireDeckY - P.cloisterY - 0.2,
    4.0
  );

  // Bell-Spire Summit Deck with Rectangular South Notch around Ladder (362.5, -549.2)
  const bellDeckShape = new THREE.Shape();
  const sRadius = P.bellSpireRadius;
  const hHalfW = 1.15;
  const notchStartAng = Math.PI * 0.5 - Math.asin(hHalfW / sRadius);
  const notchEndAng = Math.PI * 0.5 + Math.asin(hHalfW / sRadius);
  const notchInnerZ = P.bellSpireZ - AURELIAN_ABBEY_LADDER.ladderZ + 1.0; // relative +Z notch depth
  bellDeckShape.absarc(0, 0, sRadius, notchEndAng, Math.PI * 2 + notchStartAng, false);
  bellDeckShape.lineTo(hHalfW, -notchInnerZ);
  bellDeckShape.lineTo(-hHalfW, -notchInnerZ);
  bellDeckShape.closePath();

  const bellDeckGeo = new THREE.ExtrudeGeometry(bellDeckShape, {
    depth: 0.36,
    bevelEnabled: false,
    curveSegments: 36,
  });
  bellDeckGeo.rotateX(Math.PI / 2);
  disposableGeometries.push(bellDeckGeo);
  const bellDeckMesh = new THREE.Mesh(bellDeckGeo, flagstoneMat);
  bellDeckMesh.position.set(P.bellSpireX, P.bellSpireDeckY, P.bellSpireZ);
  bellDeckMesh.receiveShadow = !isSoftwareGl;
  rootGroup.add(bellDeckMesh);

  // Bell-Spire Summit Safety Balustrade (matching colliders; open at South ladder notch)
  addBox(rootGroup, travertineMat, P.bellSpireX - P.bellSpireRadius + 0.25, P.bellSpireDeckY + 0.5, P.bellSpireZ, 0.55, 1.0, 8.8);
  addBox(rootGroup, travertineMat, P.bellSpireX + P.bellSpireRadius - 0.25, P.bellSpireDeckY + 0.5, P.bellSpireZ, 0.55, 1.0, 8.8);
  addBox(rootGroup, travertineMat, P.bellSpireX, P.bellSpireDeckY + 0.5, P.bellSpireZ - P.bellSpireRadius + 0.25, 8.8, 1.0, 0.55);

  // Climbable Bronze Ladder (AURELIAN_ABBEY_LADDER: 22.0m -> 33.4m)
  const ladHeight = AURELIAN_ABBEY_LADDER.maxY - AURELIAN_ABBEY_LADDER.minY + 0.6;
  for (const lxOff of [-0.36, 0.36]) {
    addBox(
      rootGroup,
      ironMat,
      AURELIAN_ABBEY_LADDER.ladderX + lxOff,
      AURELIAN_ABBEY_LADDER.minY + ladHeight * 0.5,
      AURELIAN_ABBEY_LADDER.ladderZ,
      0.1,
      ladHeight,
      0.1
    );
  }
  for (let ry = AURELIAN_ABBEY_LADDER.minY + 0.35; ry <= AURELIAN_ABBEY_LADDER.maxY + 0.35; ry += 0.42) {
    addBox(rootGroup, brassMat, AURELIAN_ABBEY_LADDER.ladderX, ry, AURELIAN_ABBEY_LADDER.ladderZ, 0.72, 0.08, 0.08);
  }

  // Belfry 4-Pillar Crown, Swinging Great Bell & Summit Mariner Spyglass
  const bellCanopyY = P.bellSpireDeckY + 5.2;
  for (const [bxOff, bzOff] of [
    [-2.8, -2.8],
    [2.8, -2.8],
    [-2.8, 2.8],
    [2.8, 2.8],
  ]) {
    addCyl(rootGroup, travertineMat, P.bellSpireX + bxOff, P.bellSpireDeckY + 2.6, P.bellSpireZ + bzOff, 0.34, 0.4, 5.2);
  }
  addBox(rootGroup, verdigrisMat, P.bellSpireX, bellCanopyY + 0.4, P.bellSpireZ, 6.4, 0.6, 6.4);
  const spireConeGeo = new THREE.ConeGeometry(4.2, 6.2, 8);
  disposableGeometries.push(spireConeGeo);
  const spireCone = new THREE.Mesh(spireConeGeo, verdigrisMat);
  spireCone.position.set(P.bellSpireX, bellCanopyY + 3.8, P.bellSpireZ);
  rootGroup.add(spireCone);

  const summitBellPivot = new THREE.Group();
  summitBellPivot.position.set(P.bellSpireX, bellCanopyY - 0.15, P.bellSpireZ);
  const greatBellGeo = new THREE.CylinderGeometry(0.65, 1.45, 2.1, 18);
  disposableGeometries.push(greatBellGeo);
  const greatBellMesh = new THREE.Mesh(greatBellGeo, brassMat);
  greatBellMesh.position.y = -1.25;
  summitBellPivot.add(greatBellMesh);
  rootGroup.add(summitBellPivot);

  // Mariner Spyglass (ABBEY_SUMMIT_TELESCOPE)
  const scopeBase = new THREE.Group();
  scopeBase.position.set(ABBEY_SUMMIT_TELESCOPE.x, ABBEY_SUMMIT_TELESCOPE.y, ABBEY_SUMMIT_TELESCOPE.z);
  addBox(scopeBase, travertineMat, 0, 0.45, 0, 1.3, 0.9, 1.3);
  addBox(scopeBase, brassMat, 0, 1.0, 0, 1.45, 0.18, 1.45);
  const scopeForkGeo = new THREE.CylinderGeometry(0.14, 0.2, 1.35, 10);
  const scopeTubeGeo = new THREE.CylinderGeometry(0.24, 0.34, 3.2, 14);
  scopeTubeGeo.rotateX(Math.PI / 2);
  disposableGeometries.push(scopeForkGeo, scopeTubeGeo);
  const scopeFork = new THREE.Mesh(scopeForkGeo, bronzeMat);
  scopeFork.position.y = 1.65;
  scopeBase.add(scopeFork);
  const scopeHead = new THREE.Group();
  scopeHead.position.set(0, 2.28, 0);
  const scopeTube = new THREE.Mesh(scopeTubeGeo, brassMat);
  scopeHead.add(scopeTube);
  scopeBase.add(scopeHead);
  rootGroup.add(scopeBase);

  const defaultScopeView = telescopeViewFor(ABBEY_SUMMIT_TELESCOPE);
  scopeHead.lookAt(defaultScopeView.lookX, defaultScopeView.lookY, defaultScopeView.lookZ);

  // ==========================================================================
  // 11) REUSED STATUES, GLB TREES, GLB UNDERGROWTH, LANTERNS, CARILLONS & CHESTS
  // ==========================================================================
  for (const st of AURELIAN_ABBEY_STATUES) {
    const effigy = createStaticStatue({
      kind: st.kind,
      pose: { clip: 'idle', atSeconds: 0.35, blendSeconds: 0.01 },
      scale: st.scale,
      tintHex: 0xf4c45c,
      weaponVisible: true,
      castShadow: !isSoftwareGl,
      receiveShadow: !isSoftwareGl,
    });
    effigy.skinnedMesh.material = bronzeMat;
    disposableGeometries.push(effigy.skinnedMesh.geometry);
    const statueHolder = new THREE.Group();
    statueHolder.position.set(st.x, st.y, st.z);
    statueHolder.rotation.y = st.yaw;
    statueHolder.add(effigy.group);
    rootGroup.add(statueHolder);
  }

  buildInstancedFloraTreeBatch(
    ctx,
    rootGroup,
    ABBEY_GARDEN_TREES.map((tr) => ({
      x: tr.x,
      y: tr.y,
      z: tr.z,
      scale: tr.scale,
      floraKey: tr.kind,
    }))
  );

  // Cloister & Nymphaeum GLB Flowerbeds
  populateAbbeyUndergrowth(ctx, rootGroup, 'cornflower', 0.9, [
    { x: 350.0, y: P.cloisterY, z: -553.0, scale: 1.0, yaw: 0.4 },
    { x: 350.0, y: P.cloisterY, z: -527.5, scale: 0.95, yaw: 1.3 },
    { x: 317.2, y: P.nymphaeumY, z: -519.2, scale: 1.0, yaw: 2.2 },
    { x: 334.8, y: P.nymphaeumY, z: -511.2, scale: 0.95, yaw: 0.7 },
  ]);
  populateAbbeyUndergrowth(ctx, rootGroup, 'whiteflower', 0.9, [
    { x: 364.8, y: P.cloisterY, z: -528.2, scale: 1.0, yaw: 1.8 },
    { x: 358.0, y: P.cloisterY, z: -556.5, scale: 1.0, yaw: 0.9 },
    { x: 317.2, y: P.nymphaeumY, z: -510.8, scale: 0.95, yaw: 2.5 },
  ]);
  populateAbbeyUndergrowth(ctx, rootGroup, 'forestfern', 1.05, [
    { x: 352.0, y: P.cloisterY, z: -533.0, scale: 1.1, yaw: 0.6 },
    { x: 352.0, y: P.cloisterY, z: -547.0, scale: 1.05, yaw: 2.1 },
    { x: 335.5, y: P.nymphaeumY, z: -519.8, scale: 1.15, yaw: 1.1 },
  ]);

  // Warm Beacon Lantern Pylons
  for (const l of ABBEY_LANTERN_PYLONS) {
    addBox(rootGroup, travertineMat, l.x, l.y + 0.9, l.z, 0.42, 1.8, 0.42);
    addBox(rootGroup, amberFlameMat, l.x, l.y + 2.05, l.z, 0.46, 0.5, 0.46, 0, false);
    addBox(rootGroup, bronzeMat, l.x, l.y + 2.42, l.z, 0.68, 0.16, 0.68);
  }

  // 3 Interactive Bronze Tidal Carillons (AURELIAN_ABBEY_CARILLONS)
  const carillonVisuals: IAbbeyCarillonVisual[] = [];
  const pipGeo = new THREE.OctahedronGeometry(0.15, 0);
  const chimeRingGeo = new THREE.TorusGeometry(0.85, 0.08, 8, 22);
  chimeRingGeo.rotateX(Math.PI / 2);
  disposableGeometries.push(pipGeo, chimeRingGeo);

  for (const c of AURELIAN_ABBEY_CARILLONS) {
    addBox(rootGroup, travertineMat, c.x, c.y + 0.5, c.z, 1.5, 1.0, 1.5);
    addCyl(rootGroup, bronzeMat, c.x - 0.62, c.y + 1.8, c.z, 0.12, 0.14, 2.2);
    addCyl(rootGroup, bronzeMat, c.x + 0.62, c.y + 1.8, c.z, 0.12, 0.14, 2.2);
    addBox(rootGroup, brassMat, c.x, c.y + 2.95, c.z, 1.55, 0.2, 0.45);

    const bellSwingPivot = new THREE.Group();
    bellSwingPivot.position.set(c.x, c.y + 2.82, c.z);
    addCyl(bellSwingPivot, brassMat, 0, -0.52, 0, 0.24, 0.48, 0.85);
    rootGroup.add(bellSwingPivot);

    const chimeRing = new THREE.Mesh(chimeRingGeo, gemLitMat);
    chimeRing.position.set(c.x, c.y + 1.35, c.z);
    rootGroup.add(chimeRing);

    const pipMeshes: THREE.Mesh[] = [];
    for (let k = 0; k < ABBEY_CARILLON_NOTES - 1; k++) {
      const pm = new THREE.Mesh(pipGeo, gemDimMat);
      pm.position.set(c.x - 0.35 + k * 0.35, c.y + 1.25, c.z + 0.72);
      rootGroup.add(pm);
      pipMeshes.push(pm);
    }
    carillonVisuals.push({
      carillonIndex: c.carillonIndex,
      chimeRing,
      bellSwingPivot,
      pipMeshes,
      lastTone: 0,
      ringImpulse: 0,
    });
  }

  // 3 Interactive Treasure Chests (AURELIAN_ABBEY_CHESTS)
  const chestVisuals: IAbbeyChestVisual[] = [];
  const lidGeo = new THREE.CylinderGeometry(0.48, 0.48, 1.45, 10, 1, false, 0, Math.PI);
  lidGeo.rotateZ(Math.PI / 2);
  disposableGeometries.push(lidGeo);

  for (const chest of AURELIAN_ABBEY_CHESTS) {
    const cg = new THREE.Group();
    cg.position.set(chest.x, chest.y, chest.z);
    if (chest.id === 'chest-abbey-vault') cg.rotation.y = -Math.PI / 2;
    addBox(cg, travertineMat, 0, 0.08, 0, 1.62, 0.16, 1.12);
    addBox(cg, darkTimberMat, 0, 0.44, 0, 1.45, 0.56, 0.94);

    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.72, -0.45);
    const lidMesh = new THREE.Mesh(lidGeo, oakTimberMat);
    lidMesh.position.set(0, 0, 0.45);
    const band = new THREE.Mesh(unitBox, brassMat);
    band.scale.set(1.5, 0.14, 0.98);
    band.position.set(0, 0, 0.45);
    const lockMesh = new THREE.Mesh(unitBox, aquaRuneMat);
    lockMesh.scale.set(0.24, 0.28, 0.18);
    lockMesh.position.set(0, 0, 0.92);
    lidPivot.add(lidMesh, band, lockMesh);
    cg.add(lidPivot);
    rootGroup.add(cg);

    chestVisuals.push({ id: chest.id, lidPivot, lockMesh, currentAngle: 0 });
  }

  // Distance culling registration
  distanceCulledObjects.push({
    obj: rootGroup,
    cx: 326.0,
    cz: P.z,
    radius: 145,
    maxDist: VIEW_DISTANCE + 95,
  });
  distanceCulledObjects.push({
    obj: trailCairnsGroup,
    cx: 222.0,
    cz: -450.0,
    radius: 135,
    maxDist: VIEW_DISTANCE + 95,
  });

  // ==========================================================================
  // PER-FRAME UPDATE CALLBACK
  // ==========================================================================
  const updateAurelianAbbey = (
    elapsedTime: number,
    _playerX: number,
    _playerZ: number,
    openDoorIds?: ReadonlySet<string>,
    openedChestIds?: readonly string[]
  ): void => {
    const puzzle = getAbbeySanctumPuzzleState();
    const unlocked = isAbbeyVaultUnlocked();

    // Gentle breeze swing on summit carillon bell (dramatically amplified when unlocked)
    const summitAmp = unlocked ? 0.26 : 0.07;
    summitBellPivot.rotation.z = Math.sin(elapsedTime * 1.45) * summitAmp;

    // Update 3 Carillon Chime Visuals & Sinking Tide-Vault Rune Gate
    for (const cv of carillonVisuals) {
      const tone = puzzle.chimes[cv.carillonIndex] ?? 0;
      if (tone !== cv.lastTone) {
        cv.lastTone = tone;
        cv.ringImpulse = 1.0;
      }
      cv.ringImpulse *= 0.92;
      cv.bellSwingPivot.rotation.x = Math.sin(elapsedTime * 9.0) * cv.ringImpulse * 0.35;
      const ringScale = 0.85 + tone * 0.12 + cv.ringImpulse * 0.4;
      cv.chimeRing.scale.setScalar(ringScale);
      cv.chimeRing.rotation.y = elapsedTime * (0.4 + tone * 0.35);
      for (let k = 0; k < cv.pipMeshes.length; k++) {
        cv.pipMeshes[k].material = k < tone ? gemLitMat : gemDimMat;
      }
    }

    const targetGateY = unlocked ? -4.75 : 0.0;
    vaultGateGroup.position.y += (targetGateY - vaultGateGroup.position.y) * 0.08;

    // Animate Chest Lids
    for (const ch of chestVisuals) {
      const isOpen =
        Boolean(openedChestIds?.includes(ch.id)) || Boolean(openDoorIds?.has(ch.id));
      const targetAngle = isOpen ? -1.18 : 0.0;
      if (Math.abs(targetAngle - ch.currentAngle) > 0.002) {
        ch.currentAngle += (targetAngle - ch.currentAngle) * 0.2;
        ch.lidPivot.rotation.x = ch.currentAngle;
      }
      ch.lockMesh.visible = !isOpen;
    }

    // Sync Mariner Summit Spyglass
    const aim = getTelescopeRuntimeAim();
    const isLooking = aim.id === ABBEY_SUMMIT_TELESCOPE.id;
    scopeBase.visible = !isLooking;
    if (isLooking) {
      const aimed = aimedTelescopeLookPoint(defaultScopeView, aim.yaw, aim.pitch);
      scopeHead.lookAt(aimed.lookX, aimed.lookY, aimed.lookZ);
    }
  };

  return { rootGroup, updateAurelianAbbey };
}
// #endregion
