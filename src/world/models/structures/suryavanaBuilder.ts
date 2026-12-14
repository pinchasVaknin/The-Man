// ============================================================================
// MODULE: World / Models / Structures / Suryavana Builder
// DESIGN: Builds Suryavana (The Crimson Sun-Stepwell, Hawa Mahal Lattice Palace
//         & Samrat Solar Observatory) at (-870, 315) matching every domain collider,
//         terrain cutout, ramps, 4-tier Chand-Baori stepwell galleries & criss-cross
//         stairs, emerald koi basin, Jal Mandir pavilion, 2-story Hawa Mahal interior,
//         Samrat Yantra walkable sundial, Minaret open hatch, horizon spyglass,
//         Navagraha astrolabes, vault gate, reused GLB statues/targets, and flora (SRP).
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import * as THREE from 'three';
import {
  ARCHERY_TARGET_DIMENSIONS,
  SURYAVANA_ARCHERY_TARGETS,
  SURYAVANA_ASTROLABES,
  SURYAVANA_ASTROLABE_NOTCHES,
  SURYAVANA_ASTROLABE_SOLUTION,
  SURYAVANA_BEDS,
  SURYAVANA_CHESTS,
  SURYAVANA_DOORS,
  SURYAVANA_LADDER,
  SURYAVANA_LANTERN_PYLONS,
  SURYAVANA_POS,
  SURYAVANA_STATUES,
  SURYAVANA_SUMMIT_TELESCOPE,
  SURYAVANA_TRAIL_CAIRNS,
  SURYAVANA_TREES,
  VIEW_DISTANCE,
  aimedTelescopeLookPoint,
  getSuryavanaSanctumPuzzleState,
  getTelescopeRuntimeAim,
  groundHeightAt,
  isSuryavanaVaultUnlocked,
  suryavanaAscentRampHeightAt,
  suryavanaSundialRampHeightAt,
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
export interface ISuryavanaBuildResult {
  readonly rootGroup: THREE.Group;
  readonly updateSuryavana: (
    elapsedTime: number,
    playerX: number,
    playerZ: number,
    openDoorIds?: ReadonlySet<string>,
    openedChestIds?: readonly string[]
  ) => void;
}

interface ISuryavanaAstrolabeVisual {
  readonly ringIndex: 0 | 1 | 2;
  readonly ringMesh: THREE.Mesh;
  readonly innerRingMesh: THREE.Mesh;
  readonly sunOrbMesh: THREE.Mesh;
  readonly pipMeshes: THREE.Mesh[];
  lastNotch: number;
  spinImpulse: number;
}

interface ISuryavanaChestVisual {
  readonly id: string;
  readonly lidPivot: THREE.Group;
  readonly lockMesh: THREE.Mesh;
  currentAngle: number;
}
// #endregion

// ======================== PROCEDURAL TEXTURES ======================== \\
// #region Procedural Textures
function createCrimsonSandstoneTexture(disposables: THREE.Texture[]): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#9c3a30';
  c.fillRect(0, 0, size, size);

  const rows = 8;
  const cols = 4;
  const rowH = size / rows;
  const colW = size / cols;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x = col * colW + offset;
      const y = r * rowH;
      const v = ((r * 17 + col * 29) % 24) - 12;
      c.fillStyle = `rgb(${168 + v}, ${72 + Math.floor(v * 0.6)}, ${56 + Math.floor(v * 0.5)})`;
      c.fillRect(x + 2, y + 2, colW - 4, rowH - 4);
      c.fillStyle = 'rgba(242, 224, 198, 0.22)';
      c.fillRect(x, y, colW, 2);
      c.fillRect(x, y, 2, rowH);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  disposables.push(tex);
  return tex;
}

function createCreamMarbleScaleTexture(disposables: THREE.Texture[]): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#f4ead6';
  c.fillRect(0, 0, size, size);

  // Subtle soft Makrana marble mineral veins (zero dark tick dashes)
  for (let i = 0; i < 14; i++) {
    const y0 = (i * 23) % size;
    c.strokeStyle = i % 2 === 0 ? 'rgba(196, 152, 98, 0.14)' : 'rgba(222, 194, 152, 0.22)';
    c.lineWidth = i % 3 === 0 ? 3 : 1.5;
    c.beginPath();
    c.moveTo(0, y0);
    c.bezierCurveTo(size * 0.35, (y0 + 18) % size, size * 0.7, (y0 - 14 + size) % size, size, (y0 + 8) % size);
    c.stroke();
  }
  // Faint 64px ashlar stone joints
  c.strokeStyle = 'rgba(176, 136, 92, 0.16)';
  c.lineWidth = 1.5;
  for (let g = 0; g < size; g += 64) {
    c.beginPath();
    c.moveTo(0, g);
    c.lineTo(size, g);
    c.moveTo(g, 0);
    c.lineTo(g, size);
    c.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 1);
  disposables.push(tex);
  return tex;
}

function createJaliLatticeTexture(disposables: THREE.Texture[]): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#b95542';
  c.fillRect(0, 0, size, size);

  const cell = 32;
  for (let y = 0; y < size; y += cell) {
    for (let x = 0; x < size; x += cell) {
      c.fillStyle = '#401b1d';
      c.beginPath();
      c.moveTo(x + cell * 0.5, y + 5);
      c.lineTo(x + cell - 5, y + cell * 0.5);
      c.lineTo(x + cell * 0.5, y + cell - 5);
      c.lineTo(x + 5, y + cell * 0.5);
      c.closePath();
      c.fill();
      c.strokeStyle = '#e7c38a';
      c.lineWidth = 1.8;
      c.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  disposables.push(tex);
  return tex;
}

function createSheeshMahalFloorTexture(disposables: THREE.Texture[]): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#e8d7bd';
  c.fillRect(0, 0, size, size);

  const step = 64;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      c.fillStyle = '#9b352c';
      c.fillRect(x + 3, y + 3, step - 6, step - 6);
      c.fillStyle = '#1e3a5f';
      c.beginPath();
      c.arc(x + step * 0.5, y + step * 0.5, 18, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#eab308';
      c.lineWidth = 3;
      c.stroke();
      c.fillStyle = '#facc15';
      c.fillRect(x + step * 0.5 - 5, y + step * 0.5 - 5, 10, 10);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 3);
  disposables.push(tex);
  return tex;
}
// #endregion

// ======================== FLORA HELPER ======================== \\
// #region Flora Helper
function populateSuryavanaUndergrowth(
  ctx: IWorldModelBuildContext,
  parent: THREE.Group,
  floraKey: 'forestfern' | 'whiteflower' | 'cornflower' | 'forestbush',
  baseScale: number,
  spots: ReadonlyArray<{ x: number; y: number; z: number; scale: number; yaw: number }>
): void {
  if (spots.length === 0) return;
  const submeshes = getFloraSubmeshes(floraKey, 'high');
  if (!submeshes || submeshes.length === 0) return;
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
      const url = getFloraTextureUrl(floraKey, sub.matId);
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
      side: THREE.DoubleSide,
      roughness: 0.8,
      metalness: 0.04,
    });
    ctx.disposableMaterials.push(mat);

    const mesh = new THREE.InstancedMesh(geo, mat, spots.length);
    mesh.receiveShadow = !ctx.isSoftwareGl;
    for (let i = 0; i < spots.length; i++) {
      const s = spots[i];
      dummy.position.set(s.x, s.y, s.z);
      dummy.rotation.set(0, s.yaw, 0);
      dummy.scale.setScalar(baseScale * s.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    parent.add(mesh);
  }
}
// #endregion

// ======================== MAIN BUILDER ======================== \\
// #region Build Suryavana
export function buildSuryavanaStructure(ctx: IWorldModelBuildContext): ISuryavanaBuildResult {
  const {
    scene,
    isSoftwareGl,
    disposableGeometries,
    disposableMaterials,
    disposableTextures,
    animatedWaterMaterials,
    distanceCulledObjects,
    doorPivotHandles,
  } = ctx;

  const P = SURYAVANA_POS;
  const rootGroup = new THREE.Group();
  rootGroup.name = 'suryavana-crimson-stepwell-complex';

  const trailGroup = new THREE.Group();
  trailGroup.name = 'SuryavanaPilgrimTrail';
  scene.add(trailGroup);

  // Shared PBR Materials
  const sandstoneTex = createCrimsonSandstoneTexture(disposableTextures);
  const marbleScaleTex = createCreamMarbleScaleTexture(disposableTextures);
  const jaliTex = createJaliLatticeTexture(disposableTextures);
  const floorMosaicTex = createSheeshMahalFloorTexture(disposableTextures);

  const maxAniso = 4;
  sandstoneTex.anisotropy = maxAniso;
  marbleScaleTex.anisotropy = maxAniso;
  jaliTex.anisotropy = maxAniso;
  floorMosaicTex.anisotropy = maxAniso;

  const crimsonStoneMat = new THREE.MeshStandardMaterial({
    map: sandstoneTex,
    color: 0xffffff,
    roughness: 0.78,
    metalness: 0.06,
  });
  const warmTerracottaMat = new THREE.MeshStandardMaterial({
    map: sandstoneTex,
    color: 0xe6987a,
    roughness: 0.74,
    metalness: 0.06,
  });
  const creamMarbleMat = new THREE.MeshStandardMaterial({
    map: marbleScaleTex,
    color: 0xfef8ec,
    roughness: 0.42,
    metalness: 0.08,
  });
  const jaliScreenMat = new THREE.MeshStandardMaterial({
    map: jaliTex,
    color: 0xffffff,
    roughness: 0.68,
    metalness: 0.1,
  });
  const mahalMosaicMat = new THREE.MeshStandardMaterial({
    map: floorMosaicTex,
    color: 0xffffff,
    roughness: 0.36,
    metalness: 0.14,
  });
  const brassGoldMat = new THREE.MeshStandardMaterial({
    color: 0xd9a441,
    roughness: 0.28,
    metalness: 0.85,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0x7c5328,
    roughness: 0.4,
    metalness: 0.74,
  });
  const carvedTeakMat = new THREE.MeshStandardMaterial({
    color: 0x6e3a22,
    roughness: 0.62,
    metalness: 0.1,
  });
  const sculptedStatueMat = new THREE.MeshStandardMaterial({
    color: 0xe3ceb0,
    roughness: 0.46,
    metalness: 0.22,
  });
  const saffronSilkMat = new THREE.MeshStandardMaterial({
    color: 0xd94826,
    roughness: 0.84,
    metalness: 0.04,
  });
  const sunGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.4,
    roughness: 0.22,
    metalness: 0.25,
  });
  const emeraldWaterMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0x0d9488),
    roughness: 0.12,
    metalness: 0.1,
    clearcoat: isSoftwareGl ? 0 : 0.85,
    clearcoatRoughness: 0.1,
    transparent: true,
    opacity: 0.88,
    envMapIntensity: 1.1,
  });
  attachAnimatedWaterWaveShader(emeraldWaterMat, 0.025, 0.055, animatedWaterMaterials);

  disposableMaterials.push(
    crimsonStoneMat,
    warmTerracottaMat,
    creamMarbleMat,
    jaliScreenMat,
    mahalMosaicMat,
    brassGoldMat,
    bronzeMat,
    carvedTeakMat,
    sculptedStatueMat,
    saffronSilkMat,
    sunGlowMat,
    emeraldWaterMat
  );

  // Reusable Geometry Primitives
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitCyl = new THREE.CylinderGeometry(0.5, 0.58, 1, 12);
  const domeGeo = new THREE.SphereGeometry(1, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56);
  const finialConeGeo = new THREE.ConeGeometry(0.24, 0.9, 10);
  disposableGeometries.push(unitBox, unitCyl, domeGeo, finialConeGeo);

  const addBox = (
    parent: THREE.Object3D,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    rotY = 0,
    shadow = true
  ): THREE.Mesh => {
    const m = new THREE.Mesh(unitBox, mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    if (rotY !== 0) m.rotation.y = rotY;
    m.castShadow = shadow && !isSoftwareGl;
    m.receiveShadow = shadow && !isSoftwareGl;
    parent.add(m);
    return m;
  };

  const addChhatri = (
    parent: THREE.Object3D,
    cx: number,
    baseY: number,
    cz: number,
    radius = 2.1,
    pillarH = 3.2
  ) => {
    const g = new THREE.Group();
    g.position.set(cx, baseY, cz);
    // Octagonal stone base plinth
    addBox(g, warmTerracottaMat, 0, 0.18, 0, radius * 2.1, 0.36, radius * 2.1);
    const pOff = radius * 0.72;
    for (const [px, pz] of [
      [-pOff, -pOff],
      [pOff, -pOff],
      [-pOff, pOff],
      [pOff, pOff],
    ]) {
      const col = new THREE.Mesh(unitCyl, creamMarbleMat);
      col.position.set(px, 0.36 + pillarH * 0.5, pz);
      col.scale.set(0.45, pillarH, 0.45);
      col.castShadow = !isSoftwareGl;
      g.add(col);
    }
    // Eaves cornice chhajja
    addBox(g, crimsonStoneMat, 0, 0.36 + pillarH + 0.16, 0, radius * 2.3, 0.32, radius * 2.3);
    // Fluted Cupola Dome
    const dome = new THREE.Mesh(domeGeo, creamMarbleMat);
    dome.position.set(0, 0.36 + pillarH + 0.25, 0);
    dome.scale.set(radius * 0.92, radius * 1.05, radius * 0.92);
    dome.castShadow = !isSoftwareGl;
    g.add(dome);
    // Gilded Kalash Spire
    const spire = new THREE.Mesh(finialConeGeo, brassGoldMat);
    spire.position.set(0, 0.36 + pillarH + 0.25 + radius * 1.05 + 0.35, 0);
    spire.scale.setScalar(radius * 0.48);
    g.add(spire);
    parent.add(g);
  };

  // Dynamic Runtime Collections
  const chestVisuals: ISuryavanaChestVisual[] = [];
  const astrolabeVisuals: ISuryavanaAstrolabeVisual[] = [];

  // ==========================================================================
  // 1) AMBER CARAVAN STAMBHA LANTERN PILLARS & EAST ASCENT RAMP + FORECOURT
  // ==========================================================================
  for (const c of SURYAVANA_TRAIL_CAIRNS) {
    const gy = groundHeightAt(c.x, c.z);
    addBox(trailGroup, crimsonStoneMat, c.x, gy + 0.3, c.z, 1.3, 0.6, 1.3);
    addBox(trailGroup, warmTerracottaMat, c.x, gy + 1.45, c.z, 0.65, 1.8, 0.65);
    addBox(trailGroup, creamMarbleMat, c.x, gy + 2.45, c.z, 0.95, 0.24, 0.95);
    addBox(trailGroup, sunGlowMat, c.x, gy + 2.8, c.z, 0.42, 0.46, 0.42, Math.PI * 0.25, false);
  }

  // Paved Sandstone Arrival Forecourt Apron under East Ramp Foot & Flanking Chhatris
  addBox(rootGroup, crimsonStoneMat, P.rampFootX + 3.5, P.rampFootY - 0.32, P.z, 9.6, 0.64, 17.6);
  addBox(rootGroup, creamMarbleMat, P.rampFootX + 3.2, P.rampFootY - 0.02, P.z, 7.6, 0.08, 10.6);

  // East Ascent Ceremonial Ramp (x=-778..-804, z=310..320, y=2.4m -> 14.0m)
  const rampSteps = 26;
  const rampRun = P.rampFootX - P.rampTopX; // 26m
  for (let i = 0; i < rampSteps; i++) {
    const sx = P.rampFootX - ((i + 0.5) / rampSteps) * rampRun;
    const sy = suryavanaAscentRampHeightAt(sx) ?? P.rampFootY;
    const subH = sy + 0.4;
    addBox(
      rootGroup,
      warmTerracottaMat,
      sx,
      sy - subH * 0.5 - 0.18,
      P.z,
      1.15,
      subH,
      P.rampHalfW * 2.0
    );
    addBox(
      rootGroup,
      i % 2 === 0 ? creamMarbleMat : crimsonStoneMat,
      sx,
      sy - 0.1,
      P.z,
      1.16,
      0.2,
      P.rampHalfW * 2.0
    );
  }
  // Stepped Ramp Parapets & Masonry Cheek Walls hugging every tread + Guarding Corner Chhatris
  for (let i = 0; i < rampSteps; i++) {
    const sx = P.rampFootX - ((i + 0.5) / rampSteps) * rampRun;
    const sy = suryavanaAscentRampHeightAt(sx) ?? P.rampFootY;
    const wallTopY = sy + 1.15;
    const wallBottomY = -0.5;
    const wallH = wallTopY - wallBottomY;
    const wallMidY = (wallTopY + wallBottomY) * 0.5;
    addBox(rootGroup, crimsonStoneMat, sx, wallMidY, 309.8, 1.12, wallH, 0.62);
    addBox(rootGroup, crimsonStoneMat, sx, wallMidY, 320.2, 1.12, wallH, 0.62);
    addBox(rootGroup, creamMarbleMat, sx, wallTopY + 0.07, 309.8, 1.14, 0.14, 0.72);
    addBox(rootGroup, creamMarbleMat, sx, wallTopY + 0.07, 320.2, 1.14, 0.14, 0.72);
  }
  addChhatri(rootGroup, P.rampFootX + 1.0, P.rampFootY, 309.0, 1.4, 2.5);
  addChhatri(rootGroup, P.rampFootX + 1.0, P.rampFootY, 321.0, 1.4, 2.5);

  // East Arrival Forecourt Deck (x=-836..-804, z=291..339, y=14.0m)
  addBox(rootGroup, warmTerracottaMat, -820.0, P.plazaY - 1.5, P.z, 32.0, 3.0, 48.0);
  addBox(rootGroup, crimsonStoneMat, -804.25, P.plazaY + 0.5, 300.5, 0.5, 1.15, 19.0);
  addBox(rootGroup, crimsonStoneMat, -804.25, P.plazaY + 0.5, 329.5, 0.5, 1.15, 19.0);
  addBox(rootGroup, crimsonStoneMat, -820.0, P.plazaY + 0.5, 291.25, 32.0, 1.15, 0.5);
  addBox(rootGroup, crimsonStoneMat, -820.0, P.plazaY + 0.5, 338.75, 32.0, 1.15, 0.5);

  // Suraj Torana Ceremonial Archway (x=-808, z=315, wide 8.4m portal!)
  addBox(rootGroup, crimsonStoneMat, P.toranaX, P.plazaY + 4.3, 310.0, 1.7, 8.6, 1.6);
  addBox(rootGroup, crimsonStoneMat, P.toranaX, P.plazaY + 4.3, 320.0, 1.7, 8.6, 1.6);
  addBox(rootGroup, jaliScreenMat, P.toranaX, P.plazaY + 7.65, P.z, 1.6, 2.5, 12.0);
  addBox(rootGroup, brassGoldMat, P.toranaX, P.plazaY + 8.95, P.z, 1.9, 0.3, 12.4);
  addChhatri(rootGroup, P.toranaX, P.plazaY + 8.9, 310.0, 1.7, 2.6);
  addChhatri(rootGroup, P.toranaX, P.plazaY + 8.9, 320.0, 1.7, 2.6);
  // Central Golden Sunburst Finial over Torana Arch
  const sunDiscGeo = new THREE.TorusGeometry(1.15, 0.16, 10, 24);
  disposableGeometries.push(sunDiscGeo);
  const toranaSunDisc = new THREE.Mesh(sunDiscGeo, brassGoldMat);
  toranaSunDisc.position.set(P.toranaX, P.plazaY + 10.6, P.z);
  toranaSunDisc.rotation.y = Math.PI * 0.5;
  rootGroup.add(toranaSunDisc);

  // Swinging Carved Teak Double Door inside Torana Gateway
  {
    const td = SURYAVANA_DOORS[0];
    const leftPivot = new THREE.Group();
    leftPivot.position.set(td.x, td.y, 311.6);
    const rightPivot = new THREE.Group();
    rightPivot.position.set(td.x, td.y, 318.4);
    addBox(leftPivot, carvedTeakMat, 0, 2.9, 1.7, 0.28, 5.8, 3.4);
    addBox(leftPivot, brassGoldMat, 0, 2.9, 1.7, 0.34, 0.24, 3.3);
    addBox(leftPivot, brassGoldMat, 0, 4.3, 1.7, 0.34, 0.18, 2.6);
    addBox(leftPivot, brassGoldMat, 0, 1.4, 1.7, 0.34, 0.18, 2.6);
    addBox(leftPivot, brassGoldMat, 0, 2.9, 2.8, 0.36, 0.72, 0.72, Math.PI * 0.25);
    addBox(rightPivot, carvedTeakMat, 0, 2.9, -1.7, 0.28, 5.8, 3.4);
    addBox(rightPivot, brassGoldMat, 0, 2.9, -1.7, 0.34, 0.24, 3.3);
    addBox(rightPivot, brassGoldMat, 0, 4.3, -1.7, 0.34, 0.18, 2.6);
    addBox(rightPivot, brassGoldMat, 0, 1.4, -1.7, 0.34, 0.18, 2.6);
    addBox(rightPivot, brassGoldMat, 0, 2.9, -2.8, 0.36, 0.72, 0.72, Math.PI * 0.25);
    rootGroup.add(leftPivot, rightPivot);
    doorPivotHandles.push({ id: td.id, leftPivot, rightPivot, currentAngle: 0 });
  }

  // Guardian Statues Plinths & Forecourt Concord Stele [2, 3, 1]
  addBox(rootGroup, crimsonStoneMat, -805.2, P.plazaY + 0.5, 307.6, 1.8, 1.0, 1.8);
  addBox(rootGroup, crimsonStoneMat, -805.2, P.plazaY + 0.5, 322.4, 1.8, 1.0, 1.8);

  addBox(rootGroup, crimsonStoneMat, -816.4, P.plazaY + 1.55, 307.2, 1.6, 3.1, 2.0);
  addBox(rootGroup, creamMarbleMat, -815.55, P.plazaY + 1.75, 307.2, 0.16, 2.1, 1.5);
  // Etched Astrolabe Riddle Solution Pip Display: [2, 3, 1]
  SURYAVANA_ASTROLABE_SOLUTION.forEach((pips, row) => {
    const py = P.plazaY + 2.3 - row * 0.55;
    for (let c = 0; c < pips; c++) {
      addBox(
        rootGroup,
        sunGlowMat,
        -815.42,
        py,
        306.75 + c * 0.38,
        0.1,
        0.22,
        0.22,
        0,
        false
      );
    }
  });

  // Reused Forecourt Archery Targets (Archery target.glb)
  const archeryHolders: Array<{ holder: THREE.Group; yaw: number }> = [];
  const mountTargets = (asset: IArcheryTargetModelAsset) => {
    for (let i = 0; i < SURYAVANA_ARCHERY_TARGETS.length; i++) {
      const tgt = SURYAVANA_ARCHERY_TARGETS[i];
      const holder = archeryHolders[i]?.holder;
      if (!holder) continue;
      const inst = createArcheryTargetModelInstance(asset, {
        scale: ARCHERY_TARGET_DIMENSIONS.scale,
        castShadow: !isSoftwareGl,
        receiveShadow: !isSoftwareGl,
      });
      holder.add(inst);
    }
  };
  for (const tgt of SURYAVANA_ARCHERY_TARGETS) {
    const holder = new THREE.Group();
    holder.position.set(tgt.x, P.plazaY, tgt.z);
    holder.rotation.y = tgt.yaw;
    rootGroup.add(holder);
    archeryHolders.push({ holder, yaw: tgt.yaw });
  }
  if (isArcheryTargetModelLoaded()) {
    mountTargets(getLoadedArcheryTargetModel());
  } else {
    void loadArcheryTargetModel()
      .then(mountTargets)
      .catch(() => undefined);
  }

  // ==========================================================================
  // 2) COLOSSAL CHAND-BAORI SUNKEN STEPWELL & EMERALD MIRROR POOL
  // ==========================================================================
  // Upper Veranda Rim Slabs & Corner Chhatris around Pit (x=-896..-830, z=285..345)
  addBox(rootGroup, warmTerracottaMat, -863.0, P.plazaY - 1.4, 290.0, 66.0, 2.8, 10.0); // North Rim
  addBox(rootGroup, warmTerracottaMat, -863.0, P.plazaY - 1.4, 340.0, 66.0, 2.8, 10.0); // South Rim
  addBox(rootGroup, warmTerracottaMat, -890.0, P.plazaY - 1.4, P.z, 12.0, 2.8, 40.0); // West Rim
  // Rim Balustrades (matching colliders, leaving N/S Flight A stairheads x=-844..-836 open!)
  addBox(rootGroup, jaliScreenMat, -836.05, P.plazaY + 0.55, P.z, 0.5, 1.15, 40.0);
  addBox(rootGroup, jaliScreenMat, -883.95, P.plazaY + 0.55, P.z, 0.5, 1.15, 40.0);
  addBox(rootGroup, jaliScreenMat, -864.25, P.plazaY + 0.55, 295.05, 39.5, 1.15, 0.5);
  addBox(rootGroup, jaliScreenMat, -864.25, P.plazaY + 0.55, 334.95, 39.5, 1.15, 0.5);

  addChhatri(rootGroup, -833.0, P.plazaY, 288.0, 2.1, 3.4);
  addChhatri(rootGroup, -893.0, P.plazaY, 288.0, 2.1, 3.4);
  addChhatri(rootGroup, -833.0, P.plazaY, 342.0, 2.1, 3.4);
  addChhatri(rootGroup, -893.0, P.plazaY, 342.0, 2.1, 3.4);

  // Concentric Stepped Gallery Rings (Gallery 1 = 11.2m, Gallery 2 = 8.4m, Gallery 3 = 5.6m)
  const buildGalleryRing = (
    outMinX: number,
    outMaxX: number,
    outMinZ: number,
    outMaxZ: number,
    inMinX: number,
    inMaxX: number,
    inMinZ: number,
    inMaxZ: number,
    topY: number,
    thickness: number
  ) => {
    const midY = topY - thickness * 0.5;
    const totalW = outMaxX - outMinX;
    const midX = (outMinX + outMaxX) * 0.5;
    const northD = inMinZ - outMinZ;
    const southD = outMaxZ - inMaxZ;
    const westW = inMinX - outMinX;
    const eastW = outMaxX - inMaxX;
    const innerD = inMaxZ - inMinZ;
    const midInnerZ = (inMinZ + inMaxZ) * 0.5;
    addBox(rootGroup, crimsonStoneMat, midX, midY, outMinZ + northD * 0.5, totalW, thickness, northD);
    addBox(rootGroup, crimsonStoneMat, midX, midY, outMaxZ - southD * 0.5, totalW, thickness, southD);
    addBox(rootGroup, warmTerracottaMat, outMinX + westW * 0.5, midY, midInnerZ, westW, thickness, innerD);
    addBox(rootGroup, warmTerracottaMat, outMaxX - eastW * 0.5, midY, midInnerZ, eastW, thickness, innerD);
  };

  buildGalleryRing(-884, -836, 295, 335, P.gal1InnerMinX, P.gal1InnerMaxX, P.gal1InnerMinZ, P.gal1InnerMaxZ, P.gal1Y, 2.8);
  buildGalleryRing(P.gal1InnerMinX, P.gal1InnerMaxX, P.gal1InnerMinZ, P.gal1InnerMaxZ, P.gal2InnerMinX, P.gal2InnerMaxX, P.gal2InnerMinZ, P.gal2InnerMaxZ, P.gal2Y, 2.8);
  buildGalleryRing(P.gal2InnerMinX, P.gal2InnerMaxX, P.gal2InnerMinZ, P.gal2InnerMaxZ, P.gal3InnerMinX, P.gal3InnerMaxX, P.gal3InnerMinZ, P.gal3InnerMaxZ, P.gal3Y, 2.8);

  // Inner Stepwell Gallery Balustrades matching colliders 1:1
  addBox(rootGroup, jaliScreenMat, -840.0, P.gal1Y + 0.48, P.z, 0.4, 0.95, 32.0);
  addBox(rootGroup, jaliScreenMat, -880.0, P.gal1Y + 0.48, P.z, 0.4, 0.95, 32.0);
  addBox(rootGroup, jaliScreenMat, -872.25, P.gal1Y + 0.48, 299.0, 15.5, 0.95, 0.4);
  addBox(rootGroup, jaliScreenMat, -872.25, P.gal1Y + 0.48, 331.0, 15.5, 0.95, 0.4);
  addBox(rootGroup, jaliScreenMat, -844.0, P.gal2Y + 0.48, P.z, 0.4, 0.95, 24.0);
  addBox(rootGroup, jaliScreenMat, -876.0, P.gal2Y + 0.48, P.z, 0.4, 0.95, 24.0);

  // Walkable Stepwell Stair Flights A, B, C, D + Decorative Chand-Baori Diamond Triangle Flights!
  const buildStairFlightX = (
    xStartHigh: number,
    xEndLow: number,
    zCenter: number,
    widthZ: number,
    yHigh: number,
    yLow: number,
    steps = 10
  ) => {
    const run = xStartHigh - xEndLow;
    for (let i = 0; i < steps; i++) {
      const sx = xStartHigh - ((i + 0.5) / steps) * run;
      const sy = yHigh + ((i + 0.5) / steps) * (yLow - yHigh);
      addBox(
        rootGroup,
        i % 2 === 0 ? creamMarbleMat : warmTerracottaMat,
        sx,
        sy - 0.2,
        zCenter,
        run / steps + 0.08,
        0.4,
        widthZ
      );
    }
  };
  for (const sz of [297.0, 333.0]) {
    buildStairFlightX(-842.0, -852.0, sz, 4.0, P.plazaY, P.gal1Y, 10);
  }
  for (const sz of [301.0, 329.0]) {
    buildStairFlightX(-854.0, -864.0, sz, 4.0, P.gal1Y, P.gal2Y, 10);
  }
  for (const sz of [305.0, 325.0]) {
    buildStairFlightX(-864.0, -872.0, sz, 4.0, P.gal2Y, P.gal3Y, 8);
  }
  // Flight D (West North/South steps down from 5.6m to Jal Mandir 3.5m)
  for (let i = 0; i < 6; i++) {
    const sy = P.gal3Y + ((i + 0.5) / 6) * (P.jalMandirY - P.gal3Y);
    const zN = 303.0 + ((i + 0.5) / 6) * 4.5;
    const zS = 327.0 - ((i + 0.5) / 6) * 4.5;
    addBox(rootGroup, creamMarbleMat, -871.75, sy - 0.2, zN, 6.5, 0.4, 0.85);
    addBox(rootGroup, creamMarbleMat, -871.75, sy - 0.2, zS, 6.5, 0.4, 0.85);
  }

  // Chand-Baori Visual Criss-Cross Geometric Triangle Steps along Pit Walls (visual signature!)
  for (const wallZ of [295.4, 334.6]) {
    const sign = wallZ < P.z ? 1 : -1;
    for (let bx = -878; bx <= -842; bx += 6) {
      for (let tier = 0; tier < 3; tier++) {
        const yTop = P.plazaY - tier * 2.8;
        const zBase = wallZ + sign * tier * 4.0;
        for (let k = 0; k < 5; k++) {
          const stepH = (k + 0.5) * (2.6 / 5);
          addBox(
            rootGroup,
            crimsonStoneMat,
            bx - 1.3 + k * 0.26,
            yTop - stepH,
            zBase + sign * (0.2 + k * 0.14),
            1.4 - k * 0.18,
            0.35,
            0.45
          );
          addBox(
            rootGroup,
            crimsonStoneMat,
            bx + 1.3 - k * 0.26,
            yTop - stepH,
            zBase + sign * (0.2 + k * 0.14),
            1.4 - k * 0.18,
            0.35,
            0.45
          );
        }
      }
    }
  }

  // Subterranean Jal Mandir Water-Edge Pavilion & Emerald Mirror Pool
  addBox(rootGroup, warmTerracottaMat, -874.75, P.jalMandirY - 0.4, P.z, 12.5, 0.8, 18.0);
  addBox(rootGroup, mahalMosaicMat, -874.75, P.jalMandirY - 0.04, P.z, 11.2, 0.08, 16.4);
  for (const pz of [307.0, 312.5, 317.5, 323.0]) {
    addBox(rootGroup, creamMarbleMat, -870.0, P.jalMandirY + 2.9, pz, 0.72, 5.8, 0.72);
  }
  addBox(rootGroup, crimsonStoneMat, -875.5, P.jalMandirY + 5.9, P.z, 12.2, 0.65, 18.0);
  addChhatri(rootGroup, -875.5, P.jalMandirY + 6.2, P.z, 2.3, 2.8);

  // Mirror Pool Bed & Animated Emerald Water Surface
  addBox(rootGroup, bronzeMat, P.poolCenterX, P.poolBedY - 0.2, P.poolCenterZ, 21.0, 0.4, 16.0);
  const poolGeo = new THREE.PlaneGeometry(20.0, 15.0, 20, 16);
  poolGeo.rotateX(-Math.PI / 2);
  disposableGeometries.push(poolGeo);
  const poolWaterMesh = new THREE.Mesh(poolGeo, emeraldWaterMat);
  poolWaterMesh.position.set(P.poolCenterX, P.poolWaterY, P.poolCenterZ);
  poolWaterMesh.receiveShadow = !isSoftwareGl;
  rootGroup.add(poolWaterMesh);

  // ==========================================================================
  // 3) NORTH WING: ENTERABLE 2-STORY HAWA MAHAL / DIWAN-I-KHAS PALACE
  // ==========================================================================
  const mMidX = (P.mahalMinX + P.mahalMaxX) * 0.5;
  const mMidZ = (P.mahalMinZ + P.mahalMaxZ) * 0.5;
  const mH = P.mahalRoofY - P.mahalFloorY;
  const mMidY = P.mahalFloorY + mH * 0.5;

  addBox(rootGroup, mahalMosaicMat, mMidX, P.mahalFloorY - 0.12, mMidZ, 38.0, 0.24, 26.0);
  // North, East, West (split door), South (split door) Walls
  addBox(rootGroup, crimsonStoneMat, mMidX, mMidY, P.mahalMinZ + 0.35, 38.0, mH + 1.2, 0.7);
  addBox(rootGroup, crimsonStoneMat, P.mahalMaxX - 0.35, mMidY, mMidZ, 0.7, mH + 1.2, 26.0);
  addBox(rootGroup, crimsonStoneMat, P.mahalMinX + 0.35, mMidY, 264.4, 0.7, mH + 1.2, 10.8);
  addBox(rootGroup, crimsonStoneMat, P.mahalMinX + 0.35, mMidY, 279.6, 0.7, mH + 1.2, 10.8);
  addBox(rootGroup, jaliScreenMat, P.mahalMinX + 0.35, P.mahalRoofY - 0.75, 272.0, 0.7, 4.1, 4.4);
  addBox(rootGroup, crimsonStoneMat, -875.6, mMidY, P.mahalMaxZ - 0.35, 16.8, mH + 1.2, 0.7);
  addBox(rootGroup, crimsonStoneMat, -854.4, mMidY, P.mahalMaxZ - 0.35, 16.8, mH + 1.2, 0.7);
  addBox(rootGroup, jaliScreenMat, -865.0, P.mahalRoofY - 0.75, P.mahalMaxZ - 0.35, 4.4, 4.1, 0.7);

  // Honeycomb Hawa Mahal Jharokha Lattice Ornaments on South Stepwell Facade
  for (const jx of [-880.0, -875.0, -870.0, -860.0, -855.0, -850.0]) {
    addBox(rootGroup, jaliScreenMat, jx, P.mahalFloorY + 4.4, P.mahalMaxZ + 0.35, 3.0, 3.8, 0.75);
    addBox(rootGroup, creamMarbleMat, jx, P.mahalFloorY + 6.5, P.mahalMaxZ + 0.45, 3.3, 0.35, 0.95);
  }

  // 2nd Floor Roof Viewing Terrace (with open East Stairwell Cutout x=-853..-847, z=265..278)
  addBox(rootGroup, warmTerracottaMat, -868.5, P.mahalRoofY - 0.2, mMidZ, 31.0, 0.4, 26.0);
  addBox(rootGroup, warmTerracottaMat, -850.0, P.mahalRoofY - 0.2, 262.0, 6.0, 0.4, 6.0);
  addBox(rootGroup, warmTerracottaMat, -850.0, P.mahalRoofY - 0.2, 281.5, 6.0, 0.4, 7.0);
  // Roof Jali Parapets matching colliders
  addBox(rootGroup, jaliScreenMat, mMidX, P.mahalRoofY + 0.6, P.mahalMinZ + 0.95, 36.6, 1.2, 0.5);
  addBox(rootGroup, jaliScreenMat, P.mahalMinX + 0.95, P.mahalRoofY + 0.6, mMidZ, 0.5, 1.2, 24.6);
  addBox(rootGroup, jaliScreenMat, mMidX, P.mahalRoofY + 0.6, P.mahalMaxZ - 0.95, 36.6, 1.2, 0.5);
  addBox(rootGroup, jaliScreenMat, P.mahalMaxX - 0.95, P.mahalRoofY + 0.6, mMidZ, 0.5, 1.2, 24.6);
  // 5 Rooftop Fluted Chhatri Crown Cupolas (Hawa Mahal Silhouette)
  for (const cx of [-879.0, -872.0, -865.0, -858.0, -851.0]) {
    addChhatri(rootGroup, cx, P.mahalRoofY, P.mahalMinZ + 4.5, cx === -865.0 ? 2.6 : 1.7, cx === -865.0 ? 3.8 : 2.8);
  }

  // East Interior Staircase rising 14.2m -> 21.8m (x=-853..-847, z=278 -> 264)
  for (let i = 0; i < 16; i++) {
    const sz = 278.0 - ((i + 0.5) / 16) * 14.0;
    const sy = P.mahalFloorY + ((i + 0.5) / 16) * (P.mahalRoofY - P.mahalFloorY);
    addBox(rootGroup, creamMarbleMat, -850.0, sy - 0.2, sz, 5.8, 0.4, 0.95);
  }
  addBox(rootGroup, crimsonStoneMat, -853.15, P.mahalFloorY + 1.6, 270.25, 0.5, 3.2, 13.5);

  // Swinging Mahal Doors (South & West)
  {
    const sd = SURYAVANA_DOORS[1];
    const lp = new THREE.Group();
    lp.position.set(-867.2, sd.y, sd.z);
    const rp = new THREE.Group();
    rp.position.set(-862.8, sd.y, sd.z);
    addBox(lp, carvedTeakMat, 1.1, 2.3, 0, 2.2, 4.6, 0.24);
    addBox(lp, brassGoldMat, 1.1, 2.3, 0, 2.1, 0.22, 0.28);
    addBox(lp, brassGoldMat, 1.1, 3.5, 0, 1.7, 0.16, 0.28);
    addBox(lp, brassGoldMat, 1.1, 1.1, 0, 1.7, 0.16, 0.28);
    addBox(lp, brassGoldMat, 1.75, 2.3, 0, 0.48, 0.48, 0.3, Math.PI * 0.25);
    addBox(rp, carvedTeakMat, -1.1, 2.3, 0, 2.2, 4.6, 0.24);
    addBox(rp, brassGoldMat, -1.1, 2.3, 0, 2.1, 0.22, 0.28);
    addBox(rp, brassGoldMat, -1.1, 3.5, 0, 1.7, 0.16, 0.28);
    addBox(rp, brassGoldMat, -1.1, 1.1, 0, 1.7, 0.16, 0.28);
    addBox(rp, brassGoldMat, -1.75, 2.3, 0, 0.48, 0.48, 0.3, Math.PI * 0.25);
    rootGroup.add(lp, rp);
    doorPivotHandles.push({ id: sd.id, leftPivot: lp, rightPivot: rp, currentAngle: 0 });

    const wd = SURYAVANA_DOORS[2];
    const wlp = new THREE.Group();
    wlp.position.set(wd.x, wd.y, 269.8);
    const wrp = new THREE.Group();
    wrp.position.set(wd.x, wd.y, 274.2);
    addBox(wlp, carvedTeakMat, 0, 2.3, 1.1, 0.24, 4.6, 2.2);
    addBox(wlp, brassGoldMat, 0, 2.3, 1.1, 0.28, 0.22, 2.1);
    addBox(wlp, brassGoldMat, 0, 3.5, 1.1, 0.28, 0.16, 1.7);
    addBox(wlp, brassGoldMat, 0, 1.1, 1.1, 0.28, 0.16, 1.7);
    addBox(wlp, brassGoldMat, 0, 2.3, 1.75, 0.3, 0.48, 0.48, Math.PI * 0.25);
    addBox(wrp, carvedTeakMat, 0, 2.3, -1.1, 0.24, 4.6, 2.2);
    addBox(wrp, brassGoldMat, 0, 2.3, -1.1, 0.28, 0.22, 2.1);
    addBox(wrp, brassGoldMat, 0, 3.5, -1.1, 0.28, 0.16, 1.7);
    addBox(wrp, brassGoldMat, 0, 1.1, -1.1, 0.28, 0.16, 1.7);
    addBox(wrp, brassGoldMat, 0, 2.3, -1.75, 0.3, 0.48, 0.48, Math.PI * 0.25);
    rootGroup.add(wlp, wrp);
    doorPivotHandles.push({ id: wd.id, leftPivot: wlp, rightPivot: wrp, currentAngle: 0 });
  }

  // Interior Mahal Furnishings: Central Lotus Fountain, Astronomer Charting Desk, Royal Bed
  addBox(rootGroup, creamMarbleMat, -865.0, P.mahalFloorY + 0.45, 272.0, 4.4, 0.9, 4.4);
  addBox(rootGroup, emeraldWaterMat, -865.0, P.mahalFloorY + 0.95, 272.0, 3.2, 0.14, 3.2, 0, false);
  addBox(rootGroup, brassGoldMat, -865.0, P.mahalFloorY + 1.55, 272.0, 0.7, 1.1, 0.7);
  addBox(rootGroup, sunGlowMat, -865.0, P.mahalFloorY + 2.3, 272.0, 0.45, 0.45, 0.45, Math.PI * 0.25, false);

  addBox(rootGroup, carvedTeakMat, -859.2, P.mahalFloorY + 0.5, 264.8, 3.8, 1.0, 3.0);
  addBox(rootGroup, brassGoldMat, -859.2, P.mahalFloorY + 1.12, 264.8, 1.8, 0.16, 1.4);

  const bed = SURYAVANA_BEDS[0];
  addBox(rootGroup, carvedTeakMat, bed.x, bed.y + 0.35, bed.z, 2.2, 0.7, 3.0);
  addBox(rootGroup, saffronSilkMat, bed.x, bed.y + 0.85, bed.z, 1.9, 0.36, 2.6);
  addBox(rootGroup, creamMarbleMat, bed.x, bed.y + 1.05, bed.z - 0.95, 1.6, 0.22, 0.55);

  // ==========================================================================
  // 4) WEST WING: JANTAR MANTAR SAMRAT YANTRA SUNDIAL & NAKSHATRA MINARET
  // ==========================================================================
  // Observatory Base Deck (x=-942..-896, z=285..345, y=14.0m)
  addBox(rootGroup, warmTerracottaMat, -919.0, P.plazaY - 1.4, P.z, 46.0, 2.8, 60.0);
  addBox(rootGroup, jaliScreenMat, -941.75, P.plazaY + 0.55, 297.5, 0.5, 1.15, 25.0);
  addBox(rootGroup, jaliScreenMat, -941.75, P.plazaY + 0.55, 332.5, 0.5, 1.15, 25.0);
  addBox(rootGroup, jaliScreenMat, -919.0, P.plazaY + 0.55, 285.25, 46.0, 1.15, 0.5);
  addBox(rootGroup, jaliScreenMat, -919.0, P.plazaY + 0.55, 344.75, 46.0, 1.15, 0.5);

  // Colossal Walkable Samrat Yantra Gnomon Sundial Wedge (x=-898 -> -930, y=14 -> 30m)
  // Built as cohesive crimson sandstone masonry piers beneath clean Makrana cream-marble steps
  const sundialSteps = 32;
  const sundialRun = P.sundialStartX - P.sundialTopX; // 32m
  for (let i = 0; i < sundialSteps; i++) {
    const sx = P.sundialStartX - ((i + 0.5) / sundialSteps) * sundialRun;
    const sy = suryavanaSundialRampHeightAt(sx) ?? P.plazaY;
    const subH = Math.max(0.4, sy - P.plazaY - 0.28);
    addBox(
      rootGroup,
      i % 4 === 0 ? crimsonStoneMat : warmTerracottaMat,
      sx,
      P.plazaY + subH * 0.5,
      P.z,
      1.08,
      subH,
      P.sundialHalfW * 2.0 - 0.16
    );
    addBox(
      rootGroup,
      creamMarbleMat,
      sx,
      sy - 0.16,
      P.z,
      1.12,
      0.32,
      P.sundialHalfW * 2.0
    );
  }
  // Continuous Stepped Handrail Parapet Walls hugging every Sundial tread down to plaza deck
  for (let i = 0; i < sundialSteps; i++) {
    const sx = P.sundialStartX - ((i + 0.5) / sundialSteps) * sundialRun;
    const sy = suryavanaSundialRampHeightAt(sx) ?? P.plazaY;
    const railTopY = sy + 1.2;
    const railH = railTopY - P.plazaY;
    const railMidY = P.plazaY + railH * 0.5;
    addBox(rootGroup, crimsonStoneMat, sx, railMidY, 312.25, 1.08, railH, 0.5);
    addBox(rootGroup, crimsonStoneMat, sx, railMidY, 317.75, 1.08, railH, 0.5);
    addBox(rootGroup, creamMarbleMat, sx, railTopY + 0.07, 312.25, 1.1, 0.14, 0.6);
    addBox(rootGroup, creamMarbleMat, sx, railTopY + 0.07, 317.75, 1.1, 0.14, 0.6);
  }

  // Summit Horology Deck (x=-939..-930, z=310..320, y=30.0m) + Substructure Masonry Pier
  addBox(rootGroup, crimsonStoneMat, -934.5, P.plazaY + 7.8, P.z, 9.0, 15.6, 10.0);
  addBox(rootGroup, creamMarbleMat, -934.5, P.sundialSummitY - 0.2, P.z, 9.0, 0.4, 10.0);
  addBox(rootGroup, jaliScreenMat, -938.95, P.sundialSummitY + 0.55, P.z, 0.5, 1.15, 10.0);
  addBox(rootGroup, jaliScreenMat, -934.5, P.sundialSummitY + 0.55, 310.05, 9.0, 1.15, 0.5);
  addBox(rootGroup, jaliScreenMat, -934.5, P.sundialSummitY + 0.55, 319.95, 9.0, 1.15, 0.5);

  // Twin Giant Calibrated White-Marble Equatorial Quadrant Arcs anchored on crimson sandstone piers
  for (const [zPos, rotDir] of [
    [301.1, -1],
    [328.9, 1],
  ] as const) {
    for (let s = 0; s < 6; s++) {
      const lx = -920.0 + s * 2.7;
      const ly = P.plazaY + 1.1 + Math.pow(s / 5, 1.6) * 3.1;
      const supportTop = ly - 0.8;
      if (supportTop > P.plazaY + 0.05) {
        const supportH = supportTop - P.plazaY;
        addBox(
          rootGroup,
          crimsonStoneMat,
          lx,
          P.plazaY + supportH * 0.5,
          zPos,
          2.6,
          supportH,
          2.0,
          rotDir * 0.06 * s
        );
      }
      addBox(rootGroup, creamMarbleMat, lx, ly, zPos, 2.8, 2.2, 2.2, rotDir * 0.06 * s);
      addBox(rootGroup, brassGoldMat, lx, ly + 1.12, zPos, 0.16, 0.12, 2.28, rotDir * 0.06 * s);
    }
  }

  // Animated Giant Brass Equatorial Armillary Sphere above the Sundial Midpoint
  const giantArmillary = new THREE.Group();
  giantArmillary.position.set(-914.0, P.plazaY + 13.8, P.z);
  const armRingOuterGeo = new THREE.TorusGeometry(4.4, 0.22, 12, 36);
  const armRingInnerGeo = new THREE.TorusGeometry(3.2, 0.16, 10, 28);
  disposableGeometries.push(armRingOuterGeo, armRingInnerGeo);
  const armOuter = new THREE.Mesh(armRingOuterGeo, brassGoldMat);
  armOuter.rotation.x = Math.PI * 0.25;
  const armInner = new THREE.Mesh(armRingInnerGeo, brassGoldMat);
  armInner.rotation.y = Math.PI * 0.35;
  giantArmillary.add(armOuter, armInner);
  rootGroup.add(giantArmillary);

  // Summit Horizon Telescope (SURYAVANA_SUMMIT_TELESCOPE)
  const scopeBase = new THREE.Group();
  scopeBase.position.set(
    SURYAVANA_SUMMIT_TELESCOPE.x,
    SURYAVANA_SUMMIT_TELESCOPE.y,
    SURYAVANA_SUMMIT_TELESCOPE.z
  );
  addBox(scopeBase, creamMarbleMat, 0, 0.45, 0, 1.25, 0.9, 1.25);
  addBox(scopeBase, brassGoldMat, 0, 1.0, 0, 1.4, 0.16, 1.4);
  const scopeForkGeo = new THREE.CylinderGeometry(0.14, 0.2, 1.35, 10);
  const scopeTubeGeo = new THREE.CylinderGeometry(0.24, 0.34, 3.2, 14);
  scopeTubeGeo.rotateX(Math.PI / 2);
  disposableGeometries.push(scopeForkGeo, scopeTubeGeo);
  const scopeFork = new THREE.Mesh(scopeForkGeo, bronzeMat);
  scopeFork.position.y = 1.65;
  scopeBase.add(scopeFork);
  const scopeHead = new THREE.Group();
  scopeHead.position.set(0, 2.28, 0);
  scopeHead.add(new THREE.Mesh(scopeTubeGeo, brassGoldMat));
  scopeBase.add(scopeHead);
  rootGroup.add(scopeBase);

  const defaultScopeView = telescopeViewFor(SURYAVANA_SUMMIT_TELESCOPE);
  scopeHead.lookAt(defaultScopeView.lookX, defaultScopeView.lookY, defaultScopeView.lookZ);

  // Climbable Nakshatra Minaret Watchtower (-906, 291, y=14 -> 26.8m, open South Ladder Hatch)
  const mTowerH = P.minaretDeckY - P.plazaY;
  const mTowerMidY = P.plazaY + mTowerH * 0.5;
  addBox(rootGroup, crimsonStoneMat, P.minaretX, mTowerMidY, P.minaretZ - 4.1, 8.8, mTowerH, 0.6);
  addBox(rootGroup, crimsonStoneMat, P.minaretX - 4.1, mTowerMidY, P.minaretZ, 0.6, mTowerH, 8.8);
  addBox(rootGroup, crimsonStoneMat, P.minaretX + 4.1, mTowerMidY, P.minaretZ, 0.6, mTowerH, 8.8);
  addBox(rootGroup, crimsonStoneMat, P.minaretX - 2.95, mTowerMidY, P.minaretZ + 4.1, 2.9, mTowerH, 0.6);
  addBox(rootGroup, crimsonStoneMat, P.minaretX + 2.95, mTowerMidY, P.minaretZ + 4.1, 2.9, mTowerH, 0.6);
  addBox(rootGroup, jaliScreenMat, P.minaretX, P.plazaY + 8.7, P.minaretZ + 4.1, 3.0, mTowerH - 4.6, 0.6);

  // Minaret Top Deck Slab with Extruded South Ladder Hatch Cutout
  const towerShape = new THREE.Shape();
  const tr = P.minaretRadius;
  const hatchHalfW = 1.25;
  const nStart = Math.PI * 0.5 - Math.asin(hatchHalfW / tr);
  const nEnd = Math.PI * 0.5 + Math.asin(hatchHalfW / tr);
  const nInnerZ = SURYAVANA_LADDER.ladderZ - 1.1 - P.minaretZ;
  towerShape.absarc(0, 0, tr, nEnd, Math.PI * 2 + nStart, false);
  towerShape.lineTo(hatchHalfW, nInnerZ);
  towerShape.lineTo(-hatchHalfW, nInnerZ);
  towerShape.closePath();
  const towerDeckGeo = new THREE.ExtrudeGeometry(towerShape, {
    depth: 0.42,
    bevelEnabled: false,
    curveSegments: 28,
  });
  towerDeckGeo.rotateX(Math.PI / 2);
  disposableGeometries.push(towerDeckGeo);
  const towerDeckMesh = new THREE.Mesh(towerDeckGeo, creamMarbleMat);
  towerDeckMesh.position.set(P.minaretX, P.minaretDeckY, P.minaretZ);
  towerDeckMesh.receiveShadow = !isSoftwareGl;
  rootGroup.add(towerDeckMesh);

  addBox(rootGroup, jaliScreenMat, P.minaretX, P.minaretDeckY + 0.55, P.minaretZ - 4.35, 9.2, 1.15, 0.5);
  addBox(rootGroup, jaliScreenMat, P.minaretX, P.minaretDeckY + 0.55, P.minaretZ + 4.35, 9.2, 1.15, 0.5);
  addBox(rootGroup, jaliScreenMat, P.minaretX - 4.35, P.minaretDeckY + 0.55, P.minaretZ, 0.5, 1.15, 9.2);
  addBox(rootGroup, jaliScreenMat, P.minaretX + 4.35, P.minaretDeckY + 0.55, P.minaretZ, 0.5, 1.15, 9.2);
  addChhatri(rootGroup, P.minaretX, P.minaretDeckY, P.minaretZ - 1.2, 2.2, 3.2);

  // Brass Ladder Rungs inside Minaret
  const ladHeight = SURYAVANA_LADDER.maxY - SURYAVANA_LADDER.minY + 0.6;
  for (const lxOff of [-0.36, 0.36]) {
    addBox(
      rootGroup,
      bronzeMat,
      SURYAVANA_LADDER.ladderX + lxOff,
      SURYAVANA_LADDER.minY + ladHeight * 0.5,
      SURYAVANA_LADDER.ladderZ,
      0.1,
      ladHeight,
      0.1
    );
  }
  for (let ry = SURYAVANA_LADDER.minY + 0.35; ry <= SURYAVANA_LADDER.maxY + 0.35; ry += 0.42) {
    addBox(
      rootGroup,
      brassGoldMat,
      SURYAVANA_LADDER.ladderX,
      ry,
      SURYAVANA_LADDER.ladderZ,
      0.72,
      0.08,
      0.08
    );
  }

  // ==========================================================================
  // 5) SOUTH WING: CHAHAR BAGH BOTANICAL TERRACE & SEALED GARBHAGRIHA VAULT
  // ==========================================================================
  addBox(rootGroup, warmTerracottaMat, -862.0, P.plazaY - 1.4, 352.5, 52.0, 2.8, 15.0);
  addBox(rootGroup, jaliScreenMat, P.gardenMinX + 0.25, P.plazaY + 0.55, 352.5, 0.5, 1.15, 15.0);
  addBox(rootGroup, jaliScreenMat, P.gardenMaxX - 0.25, P.plazaY + 0.55, 352.5, 0.5, 1.15, 15.0);
  // Mughal Chahar Bagh Stone-Curbed Irrigation Reflection Channels
  for (const cx of [-875.0, -851.0]) {
    addBox(rootGroup, emeraldWaterMat, cx, P.plazaY + 0.06, 352.5, 14.0, 0.1, 1.8, 0, false);
    addBox(rootGroup, creamMarbleMat, cx, P.plazaY + 0.09, 351.48, 14.5, 0.18, 0.24);
    addBox(rootGroup, creamMarbleMat, cx, P.plazaY + 0.09, 353.52, 14.5, 0.18, 0.24);
    addBox(rootGroup, creamMarbleMat, cx - 7.13, P.plazaY + 0.09, 352.5, 0.24, 0.18, 2.28);
    addBox(rootGroup, creamMarbleMat, cx + 7.13, P.plazaY + 0.09, 352.5, 0.24, 0.18, 2.28);
    addBox(rootGroup, brassGoldMat, cx, P.plazaY + 0.22, 352.5, 0.55, 0.26, 0.55);
  }

  // Garbhagriha Solar Vault Sanctuary (x=-876..-850, z=360..382)
  const vMidX = (P.vaultMinX + P.vaultMaxX) * 0.5;
  const vMidZ = (P.vaultMinZ + P.vaultMaxZ) * 0.5;
  const vH = P.vaultRoofY - P.vaultFloorY;
  const vMidY = P.vaultFloorY + vH * 0.5;

  addBox(rootGroup, mahalMosaicMat, vMidX, P.vaultFloorY - 0.12, vMidZ, 26.0, 0.24, 22.0);
  addBox(rootGroup, crimsonStoneMat, vMidX, vMidY, P.vaultMaxZ - 0.4, 26.0, vH, 0.8);
  addBox(rootGroup, crimsonStoneMat, P.vaultMinX + 0.4, vMidY, vMidZ, 0.8, vH, 22.0);
  addBox(rootGroup, crimsonStoneMat, P.vaultMaxX - 0.4, vMidY, vMidZ, 0.8, vH, 22.0);
  addBox(rootGroup, crimsonStoneMat, -870.8, vMidY, P.vaultMinZ + 0.4, 10.4, vH, 0.8);
  addBox(rootGroup, crimsonStoneMat, -855.2, vMidY, P.vaultMinZ + 0.4, 10.4, vH, 0.8);
  addBox(rootGroup, jaliScreenMat, -863.0, P.vaultRoofY - 1.7, P.vaultMinZ + 0.4, 5.2, 3.4, 0.8);
  addBox(rootGroup, crimsonStoneMat, vMidX, P.vaultRoofY - 0.3, vMidZ, 27.0, 0.6, 23.0);
  addChhatri(rootGroup, vMidX, P.vaultRoofY, vMidZ, 3.0, 4.0);

  // Vault Antechamber Door (suryavana-vault-ante-door at z=363.2)
  {
    const vd = SURYAVANA_DOORS[3];
    const lp = new THREE.Group();
    lp.position.set(-865.2, vd.y, vd.z);
    const rp = new THREE.Group();
    rp.position.set(-860.8, vd.y, vd.z);
    addBox(lp, carvedTeakMat, 1.1, 2.3, 0, 2.2, 4.6, 0.24);
    addBox(lp, brassGoldMat, 1.1, 2.3, 0, 2.1, 0.22, 0.28);
    addBox(lp, brassGoldMat, 1.1, 3.5, 0, 1.7, 0.16, 0.28);
    addBox(lp, brassGoldMat, 1.1, 1.1, 0, 1.7, 0.16, 0.28);
    addBox(lp, brassGoldMat, 1.75, 2.3, 0, 0.48, 0.48, 0.3, Math.PI * 0.25);
    addBox(rp, carvedTeakMat, -1.1, 2.3, 0, 2.2, 4.6, 0.24);
    addBox(rp, brassGoldMat, -1.1, 2.3, 0, 2.1, 0.22, 0.28);
    addBox(rp, brassGoldMat, -1.1, 3.5, 0, 1.7, 0.16, 0.28);
    addBox(rp, brassGoldMat, -1.1, 1.1, 0, 1.7, 0.16, 0.28);
    addBox(rp, brassGoldMat, -1.75, 2.3, 0, 0.48, 0.48, 0.3, Math.PI * 0.25);
    rootGroup.add(lp, rp);
    doorPivotHandles.push({ id: vd.id, leftPivot: lp, rightPivot: rp, currentAngle: 0 });
  }

  // Sinking Gilded Sun-Seal Gate at P.vaultGateZ = 360.0
  const vaultGateGroup = new THREE.Group();
  vaultGateGroup.position.set(-863.0, 0, P.vaultGateZ);
  addBox(vaultGateGroup, bronzeMat, 0, P.vaultFloorY + 5.0, 0, 5.2, 0.45, 0.65);
  for (let gx = -2.0; gx <= 2.0; gx += 0.8) {
    addBox(vaultGateGroup, brassGoldMat, gx, P.vaultFloorY + 2.5, 0, 0.26, 4.9, 0.32);
  }
  addBox(vaultGateGroup, sunGlowMat, 0, P.vaultFloorY + 2.5, 0, 1.1, 1.1, 0.45, Math.PI * 0.25, false);
  rootGroup.add(vaultGateGroup);

  // Reused Astronomer-King Statue (ded_king_skelton.glb) inside Vault on Gold-Marble Lotus Dais
  const kingPlinth = new THREE.Group();
  kingPlinth.position.set(-863.0, P.vaultFloorY, 375.5);
  addBox(kingPlinth, creamMarbleMat, 0, 0.9, 0, 4.0, 1.8, 4.0);
  addBox(kingPlinth, brassGoldMat, 0, 1.95, 0, 3.2, 0.3, 3.2);
  rootGroup.add(kingPlinth);
  const mountKingStatue = (asset: IStatueModelAsset) => {
    const inst = createStatueModelInstance(asset, {
      scale: 2.3,
      castShadow: !isSoftwareGl,
      receiveShadow: !isSoftwareGl,
    });
    inst.position.set(0, 2.1, 0);
    inst.rotation.y = Math.PI;
    kingPlinth.add(inst);
  };
  if (isStatueModelLoaded('ded_king_skelton')) {
    mountKingStatue(getLoadedStatueModel('ded_king_skelton'));
  } else {
    void loadStatueModel('ded_king_skelton')
      .then(mountKingStatue)
      .catch(() => undefined);
  }

  // ==========================================================================
  // 6) REUSED GUARDIAN STATUES, GLB FLORA, LANTERNS, ASTROLABES & CHESTS
  // ==========================================================================
  for (const st of SURYAVANA_STATUES) {
    const effigy = createStaticStatue({
      kind: st.kind,
      pose: { clip: 'idle', atSeconds: 0.4, blendSeconds: 0.01 },
      scale: st.scale,
      tintHex: 0xe3ceb0,
      weaponVisible: true,
      castShadow: !isSoftwareGl,
      receiveShadow: !isSoftwareGl,
    });
    effigy.skinnedMesh.material = sculptedStatueMat;
    disposableGeometries.push(effigy.skinnedMesh.geometry);
    const holder = new THREE.Group();
    holder.position.set(st.x, st.y + (st.id.includes('torana') ? 1.0 : 0), st.z);
    holder.rotation.y = st.yaw;
    holder.add(effigy.group);
    rootGroup.add(holder);
  }

  buildInstancedFloraTreeBatch(
    ctx,
    rootGroup,
    SURYAVANA_TREES.map((tr) => ({
      x: tr.x,
      y: tr.y,
      z: tr.z,
      scale: tr.scale,
      floraKey: tr.kind,
    }))
  );

  populateSuryavanaUndergrowth(ctx, rootGroup, 'cornflower', 1.0, [
    { x: -876.0, y: P.plazaY, z: 350.0, scale: 1.0, yaw: 0.4 },
    { x: -855.0, y: P.plazaY, z: 350.0, scale: 1.05, yaw: 1.8 },
    { x: -811.0, y: P.plazaY, z: 296.0, scale: 0.95, yaw: 2.2 },
    { x: -811.0, y: P.plazaY, z: 334.0, scale: 0.95, yaw: 0.9 },
  ]);
  populateSuryavanaUndergrowth(ctx, rootGroup, 'whiteflower', 0.95, [
    { x: -878.0, y: P.plazaY, z: 355.0, scale: 1.0, yaw: 1.2 },
    { x: -853.0, y: P.plazaY, z: 355.0, scale: 1.0, yaw: 2.4 },
  ]);
  populateSuryavanaUndergrowth(ctx, rootGroup, 'forestfern', 1.05, [
    { x: -880.0, y: P.jalMandirY, z: 308.0, scale: 1.05, yaw: 0.7 },
    { x: -880.0, y: P.jalMandirY, z: 322.0, scale: 1.05, yaw: 2.1 },
  ]);

  // Brass Sun-Lantern Pylons
  for (const l of SURYAVANA_LANTERN_PYLONS) {
    addBox(rootGroup, crimsonStoneMat, l.x, l.y + 0.85, l.z, 0.52, 1.7, 0.52);
    addBox(rootGroup, brassGoldMat, l.x, l.y + 1.8, l.z, 0.72, 0.2, 0.72);
    addBox(rootGroup, sunGlowMat, l.x, l.y + 2.08, l.z, 0.42, 0.44, 0.42, Math.PI * 0.25, false);
  }

  // 3 Interactive Navagraha Solar Astrolabes
  const astOuterGeo = new THREE.TorusGeometry(0.84, 0.08, 8, 24);
  const astInnerGeo = new THREE.TorusGeometry(0.58, 0.06, 8, 20);
  const astOrbGeo = new THREE.OctahedronGeometry(0.28, 0);
  const astPipGeo = new THREE.OctahedronGeometry(0.13, 0);
  disposableGeometries.push(astOuterGeo, astInnerGeo, astOrbGeo, astPipGeo);

  for (const ast of SURYAVANA_ASTROLABES) {
    addBox(rootGroup, creamMarbleMat, ast.x, ast.y + 0.8, ast.z, 1.25, 1.6, 1.25);
    addBox(rootGroup, brassGoldMat, ast.x, ast.y + 1.68, ast.z, 1.38, 0.16, 1.38);
    const ringMesh = new THREE.Mesh(astOuterGeo, brassGoldMat);
    ringMesh.position.set(ast.x, ast.y + 2.6, ast.z);
    const innerRingMesh = new THREE.Mesh(astInnerGeo, bronzeMat);
    innerRingMesh.position.set(ast.x, ast.y + 2.6, ast.z);
    const sunOrbMesh = new THREE.Mesh(astOrbGeo, sunGlowMat);
    sunOrbMesh.position.set(ast.x, ast.y + 2.6, ast.z);
    rootGroup.add(ringMesh, innerRingMesh, sunOrbMesh);

    const pipMeshes: THREE.Mesh[] = [];
    for (let p = 0; p < SURYAVANA_ASTROLABE_NOTCHES - 1; p++) {
      const pip = new THREE.Mesh(astPipGeo, bronzeMat);
      pip.position.set(ast.x - 0.36 + p * 0.36, ast.y + 1.9, ast.z + 0.65);
      rootGroup.add(pip);
      pipMeshes.push(pip);
    }
    astrolabeVisuals.push({
      ringIndex: ast.ringIndex,
      ringMesh,
      innerRingMesh,
      sunOrbMesh,
      pipMeshes,
      lastNotch: -1,
      spinImpulse: 0,
    });
  }

  // 3 Interactive Treasure Chests (SURYAVANA_CHESTS)
  for (const ch of SURYAVANA_CHESTS) {
    const chGroup = new THREE.Group();
    chGroup.position.set(ch.x, ch.y, ch.z);
    addBox(chGroup, carvedTeakMat, 0, 0.36, 0, 1.35, 0.72, 0.9);
    addBox(chGroup, brassGoldMat, 0, 0.36, 0, 1.4, 0.16, 0.94);
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.72, -0.45);
    addBox(lidPivot, carvedTeakMat, 0, 0.16, 0.45, 1.38, 0.32, 0.94);
    addBox(lidPivot, brassGoldMat, 0, 0.18, 0.45, 1.42, 0.34, 0.22);
    const lockMesh = addBox(chGroup, sunGlowMat, 0, 0.68, 0.48, 0.22, 0.24, 0.12, 0, false);
    chGroup.add(lidPivot);
    rootGroup.add(chGroup);
    chestVisuals.push({ id: ch.id, lidPivot, lockMesh, currentAngle: 0 });
  }

  scene.add(rootGroup);
  distanceCulledObjects.push({
    obj: rootGroup,
    cx: P.x,
    cz: P.z,
    radius: 175.0,
    maxDist: VIEW_DISTANCE + 170.0,
  });
  distanceCulledObjects.push({
    obj: trailGroup,
    cx: -646.5,
    cz: 307.5,
    radius: 190.0,
    maxDist: VIEW_DISTANCE + 140.0,
  });

  // ==========================================================================
  // RUNTIME ANIMATION TICK
  // ==========================================================================
  const updateSuryavana = (
    elapsedTime: number,
    _playerX: number,
    _playerZ: number,
    openDoorIds?: ReadonlySet<string>,
    openedChestIds?: readonly string[]
  ) => {
    const puzzle = getSuryavanaSanctumPuzzleState();
    const vaultOpen = isSuryavanaVaultUnlocked();

    // Rotate Giant Brass Equatorial Armillary Rings slowly
    giantArmillary.rotation.y = elapsedTime * 0.22;
    armInner.rotation.z = elapsedTime * 0.35;

    // Telescope Live Runtime Aim Tracking
    const activeAim = getTelescopeRuntimeAim();
    const isLooking = activeAim.id === SURYAVANA_SUMMIT_TELESCOPE.id;
    scopeBase.visible = !isLooking;
    if (isLooking) {
      const look = aimedTelescopeLookPoint(defaultScopeView, activeAim.yaw, activeAim.pitch);
      scopeHead.lookAt(look.lookX, look.lookY, look.lookZ);
    } else {
      scopeHead.lookAt(defaultScopeView.lookX, defaultScopeView.lookY, defaultScopeView.lookZ);
    }

    // Sinking Garbhagriha Vault Sun-Seal Gate
    const targetGateY = vaultOpen ? -5.4 : 0.0;
    vaultGateGroup.position.y += (targetGateY - vaultGateGroup.position.y) * 0.12;

    // Navagraha Solar Astrolabes
    for (const av of astrolabeVisuals) {
      const notch = puzzle.astrolabes[av.ringIndex];
      if (notch !== av.lastNotch) {
        if (av.lastNotch !== -1) av.spinImpulse = 1.0;
        av.lastNotch = notch;
        for (let p = 0; p < av.pipMeshes.length; p++) {
          const lit = p < notch;
          av.pipMeshes[p].material = lit ? sunGlowMat : bronzeMat;
          av.pipMeshes[p].scale.setScalar(lit ? 1.35 : 0.9);
        }
      }
      av.spinImpulse *= 0.92;
      const targetRingRot = (notch * Math.PI) / 2;
      av.ringMesh.rotation.y = targetRingRot + av.spinImpulse * 0.9;
      av.innerRingMesh.rotation.x = elapsedTime * 0.65 + notch * 0.8;
      av.sunOrbMesh.rotation.y = elapsedTime * 1.4;
      av.sunOrbMesh.position.y =
        SURYAVANA_ASTROLABES[av.ringIndex].y + 2.6 + Math.sin(elapsedTime * 2.2 + av.ringIndex) * 0.08;
    }

    // Chest Lid Animation
    for (const ch of chestVisuals) {
      const isOpen =
        Boolean(openedChestIds?.includes(ch.id)) || Boolean(openDoorIds?.has(ch.id));
      const targetAngle = isOpen ? -1.45 : 0.0;
      if (Math.abs(targetAngle - ch.currentAngle) > 0.002) {
        ch.currentAngle += (targetAngle - ch.currentAngle) * 0.16;
        ch.lidPivot.rotation.x = ch.currentAngle;
      }
      ch.lockMesh.visible = !isOpen;
    }
  };

  return { rootGroup, updateSuryavana };
}
// #endregion
