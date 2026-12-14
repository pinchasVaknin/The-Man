// ============================================================================
// MODULE: World / Models / Structures / Qasr Al-Miraj Builder
// DESIGN: Builds Qasr Al-Miraj (Hanging Water-Palace & Petra Rose-Canyon Treasury) at (450, 820)
//         matching every domain collider, terrain cutout, bridge, stair, hatch, water basin,
//         door, archery target, celestial astrolabe, vault gate, and statue 1:1 (SRP).
// SUMMARY: Renders the Spice Coast trail cairns, Southern Estuary 3-Arch Bridge, Sunset Forecourt
//          Gatehouse, 4-Arch Sea-Aqueduct Causeway, Porte Al-Miraj Grand Gateway (reused
//          warrior-monk guardians), Chahar Bagh Courtyard with Central Alhambra Fountain Pavilion,
//          Twin Mirror Koi Basins, Concord Tablet [3, 1, 2], West Diwan Library, Colonnade
//          Archery Range (reused Archery target.glb), Sunken Paradeisos Plunge Terrace, East
//          Jade Sea Quay, 2-Story Petra Al-Khazneh Treasury & Hypostyle Vault Apse (reused
//          dwarf-warrior & ded_king_skelton.glb), Minaret + Summit Spyglass, and GLB flora.
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import * as THREE from 'three';
import {
  ARCHERY_TARGET_DIMENSIONS,
  MIRAJ_ARCHERY_TARGETS,
  MIRAJ_ASTROLABE_NOTCHES,
  MIRAJ_ASTROLABE_SOLUTION,
  MIRAJ_GARDEN_TREES,
  MIRAJ_LANTERN_PYLONS,
  MIRAJ_SUMMIT_TELESCOPE,
  MIRAJ_TRAIL_CAIRNS,
  QASR_MIRAJ_ASTROLABES,
  QASR_MIRAJ_BEDS,
  QASR_MIRAJ_CHESTS,
  QASR_MIRAJ_DOORS,
  QASR_MIRAJ_LADDER,
  QASR_MIRAJ_POS,
  QASR_MIRAJ_STATUES,
  VIEW_DISTANCE,
  aimedTelescopeLookPoint,
  getMirajSanctumPuzzleState,
  getTelescopeRuntimeAim,
  groundHeightAt,
  isMirajVaultUnlocked,
  mirajCausewayHeightAt,
  mirajEstuaryBridgeHeightAt,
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
export interface IQasrMirajBuildResult {
  readonly rootGroup: THREE.Group;
  readonly updateQasrMiraj: (
    elapsedTime: number,
    playerX: number,
    playerZ: number,
    openDoorIds?: ReadonlySet<string>,
    openedChestIds?: readonly string[]
  ) => void;
}

interface IMirajAstrolabeVisual {
  readonly astrolabeIndex: 0 | 1 | 2;
  readonly outerRing: THREE.Mesh;
  readonly innerRing: THREE.Mesh;
  readonly coreCrystal: THREE.Mesh;
  readonly pipMeshes: THREE.Mesh[];
  lastNotch: number;
  spinImpulse: number;
}

interface IMirajChestVisual {
  readonly id: string;
  readonly lidPivot: THREE.Group;
  readonly lockMesh: THREE.Mesh;
  currentAngle: number;
}
// #endregion

// ======================== PROCEDURAL TEXTURES ======================== \\
// #region Procedural Textures
function createRoseSandstoneAshlarTexture(disposables: THREE.Texture[]): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#a45b46';
  c.fillRect(0, 0, size, size);

  const rows = 8;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const cols = r % 2 === 0 ? 4 : 5;
    const colW = size / cols;
    const xOff = r % 2 === 0 ? 0 : -colW * 0.42;
    for (let col = 0; col <= cols; col++) {
      const varShade = (((r * 17 + col * 29) % 24) - 12);
      const red = Math.min(242, Math.max(150, 212 + varShade));
      const green = Math.min(185, Math.max(105, 134 + Math.floor(varShade * 0.7)));
      const blue = Math.min(155, Math.max(85, 110 + Math.floor(varShade * 0.6)));
      c.fillStyle = `rgb(${red}, ${green}, ${blue})`;
      const bx = xOff + col * colW;
      const by = r * rowH;
      c.fillRect(bx + 2, by + 2, colW - 4, rowH - 4);
      c.fillStyle = 'rgba(255, 224, 198, 0.14)';
      c.fillRect(bx + 4, by + 6, colW - 8, 4);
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

function createZellijCourtyardTexture(disposables: THREE.Texture[]): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#d7c3a8';
  c.fillRect(0, 0, size, size);

  const step = 32;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const delta = ((x * 13 + y * 29) % 16) - 8;
      const isBand = (x / step + y / step) % 4 === 0;
      c.fillStyle = isBand
        ? '#1d7a8c'
        : `rgb(${232 + delta}, ${212 + delta}, ${184 + delta})`;
      c.fillRect(x + 2, y + 2, step - 4, step - 4);
      if (isBand) {
        c.fillStyle = '#e8b954';
        c.fillRect(x + 11, y + 11, 10, 10);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  disposables.push(tex);
  return tex;
}

function createZellijTileMosaicTexture(disposables: THREE.Texture[]): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#0d5e72';
  c.fillRect(0, 0, size, size);

  const cell = 32;
  for (let y = 0; y < size; y += cell) {
    for (let x = 0; x < size; x += cell) {
      c.fillStyle = (x / cell + y / cell) % 2 === 0 ? '#1491a6' : '#0b4b61';
      c.fillRect(x + 1, y + 1, cell - 2, cell - 2);
      c.fillStyle = '#f2c14e';
      c.beginPath();
      c.moveTo(x + cell * 0.5, y + 4);
      c.lineTo(x + cell - 4, y + cell * 0.5);
      c.lineTo(x + cell * 0.5, y + cell - 4);
      c.lineTo(x + 4, y + cell * 0.5);
      c.closePath();
      c.fill();
      c.fillStyle = '#e0f7fa';
      c.fillRect(x + cell * 0.5 - 3, y + cell * 0.5 - 3, 6, 6);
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

function createCanyonStrataTexture(disposables: THREE.Texture[]): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const c = canvas.getContext('2d')!;
  const strataPalette = ['#9e4f3c', '#b76249', '#8a3e30', '#c77a5c', '#a95540', '#7c392d'];
  const bandH = size / 12;
  for (let b = 0; b < 12; b++) {
    c.fillStyle = strataPalette[b % strataPalette.length];
    c.fillRect(0, b * bandH, size, bandH + 1);
    c.fillStyle = 'rgba(255, 210, 175, 0.1)';
    c.fillRect(0, b * bandH + 3, size, 3);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 3);
  disposables.push(tex);
  return tex;
}
// #endregion

// ======================== REUSED GLB FLORA UNDERGROWTH ======================== \\
// #region Reused GLB Undergrowth
function populateMirajUndergrowth(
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
    inst.receiveShadow = !ctx.isSoftwareGl;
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
export function buildQasrMirajModel(
  ctx: IWorldModelBuildContext
): IQasrMirajBuildResult {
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

  const P = QASR_MIRAJ_POS;
  const rootGroup = new THREE.Group();
  rootGroup.name = 'QasrAlMirajPalaceRoot';
  scene.add(rootGroup);

  const trailApproachGroup = new THREE.Group();
  trailApproachGroup.name = 'QasrMirajSpiceCoastTrail';
  scene.add(trailApproachGroup);

  // Textures & Materials
  const roseAshlarTex = createRoseSandstoneAshlarTexture(disposableTextures);
  const zellijCourtTex = createZellijCourtyardTexture(disposableTextures);
  zellijCourtTex.repeat.set(4, 4);
  const zellijExtCourtTex = createZellijCourtyardTexture(disposableTextures);
  zellijExtCourtTex.repeat.set(0.28, 0.28);
  const zellijTileTex = createZellijTileMosaicTexture(disposableTextures);
  const canyonStrataTex = createCanyonStrataTexture(disposableTextures);

  const roseStoneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: roseAshlarTex,
    roughness: 0.74,
    metalness: 0.04,
  });
  const warmSandstoneMat = new THREE.MeshStandardMaterial({
    color: 0xe3b896,
    roughness: 0.76,
    metalness: 0.04,
  });
  const canyonCliffMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: canyonStrataTex,
    roughness: 0.9,
    metalness: 0.02,
  });
  const zellijFloorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: zellijCourtTex,
    roughness: 0.8,
    metalness: 0.05,
  });
  const zellijExtFloorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: zellijExtCourtTex,
    roughness: 0.8,
    metalness: 0.05,
  });
  const zellijMosaicMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: zellijTileTex,
    roughness: 0.34,
    metalness: 0.14,
  });
  const alabasterMat = new THREE.MeshStandardMaterial({
    color: 0xf7efe4,
    roughness: 0.52,
    metalness: 0.05,
  });
  const darkSlateMat = new THREE.MeshStandardMaterial({
    color: 0x333c4b,
    roughness: 0.84,
    metalness: 0.05,
  });
  const cedarTimberMat = new THREE.MeshStandardMaterial({
    color: 0x62361c,
    roughness: 0.72,
    metalness: 0.05,
  });
  const darkWalnutMat = new THREE.MeshStandardMaterial({
    color: 0x3d2212,
    roughness: 0.78,
    metalness: 0.06,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0xa27433,
    roughness: 0.34,
    metalness: 0.28,
  });
  const gildedBrassMat = new THREE.MeshStandardMaterial({
    color: 0xe5b34c,
    roughness: 0.26,
    metalness: 0.32,
  });
  const turquoiseGlazeMat = new THREE.MeshStandardMaterial({
    color: 0x168d9f,
    roughness: 0.32,
    metalness: 0.16,
  });
  const copperDomeMat = new THREE.MeshStandardMaterial({
    color: 0x2f877f,
    roughness: 0.42,
    metalness: 0.22,
  });
  const amberFlameMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.55,
    roughness: 0.2,
  });
  const lapisRuneMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.35,
    roughness: 0.2,
  });
  const pipDimMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.48,
    metalness: 0.15,
  });
  const pipLitMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x22d3ee,
    emissiveIntensity: 1.75,
    roughness: 0.18,
  });
  const silkBedMat = new THREE.MeshStandardMaterial({
    color: 0x9f1239,
    roughness: 0.84,
  });
  const silkPillowMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    roughness: 0.76,
  });
  const poolWaterMat = new THREE.MeshPhysicalMaterial({
    color: 0x0e8c9e,
    emissive: 0x064e5c,
    emissiveIntensity: 0.4,
    roughness: 0.14,
    metalness: 0.14,
    transparent: true,
    opacity: 0.85,
  });
  attachAnimatedWaterWaveShader(poolWaterMat, 0.04, 2.2);
  animatedWaterMaterials.push(poolWaterMat);

  const conduitWaterMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.72,
    roughness: 0.16,
    transparent: true,
    opacity: 0.82,
  });
  attachAnimatedWaterWaveShader(conduitWaterMat, 0.06, 3.0);
  animatedWaterMaterials.push(conduitWaterMat);

  disposableMaterials.push(
    roseStoneMat,
    warmSandstoneMat,
    canyonCliffMat,
    zellijFloorMat,
    zellijExtFloorMat,
    zellijMosaicMat,
    alabasterMat,
    darkSlateMat,
    cedarTimberMat,
    darkWalnutMat,
    bronzeMat,
    gildedBrassMat,
    turquoiseGlazeMat,
    copperDomeMat,
    amberFlameMat,
    lapisRuneMat,
    pipDimMat,
    pipLitMat,
    silkBedMat,
    silkPillowMat,
    poolWaterMat,
    conduitWaterMat
  );

  // Shared unit primitives & helpers
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 16);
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
    h: number,
    castShadow = !isSoftwareGl
  ): THREE.Mesh => {
    const m = new THREE.Mesh(unitCyl, mat);
    m.position.set(x, y, z);
    m.scale.set(rBot * 2, h, rTop * 2);
    m.castShadow = castShadow;
    m.receiveShadow = !isSoftwareGl;
    parent.add(m);
    return m;
  };

  const addQubbaDome = (
    parent: THREE.Object3D,
    domeMat: THREE.Material,
    trimMat: THREE.Material,
    x: number,
    baseY: number,
    z: number,
    radius: number,
    heightScale = 1.12
  ): void => {
    const drumGeo = new THREE.CylinderGeometry(radius * 0.92, radius * 0.96, 0.65, 16);
    const domeGeo = new THREE.SphereGeometry(radius, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.54);
    const spireGeo = new THREE.ConeGeometry(radius * 0.14, radius * 0.72, 10);
    disposableGeometries.push(drumGeo, domeGeo, spireGeo);

    const drum = new THREE.Mesh(drumGeo, trimMat);
    drum.position.set(x, baseY + 0.32, z);
    const dome = new THREE.Mesh(domeGeo, domeMat);
    dome.position.set(x, baseY + 0.58, z);
    dome.scale.set(1, heightScale, 1);
    const spire = new THREE.Mesh(spireGeo, gildedBrassMat);
    spire.position.set(x, baseY + 0.58 + radius * heightScale + radius * 0.3, z);
    parent.add(drum, dome, spire);
  };

  // ==========================================================================
  // 1) SPICE COAST TRAIL CAIRNS & SOUTHERN ESTUARY 3-ARCH BRIDGE (x=196..252, z=766)
  // ==========================================================================
  for (const c of MIRAJ_TRAIL_CAIRNS) {
    const gy = groundHeightAt(c.x, c.z);
    addBox(trailApproachGroup, roseStoneMat, c.x, gy + 0.45, c.z, 1.05, 0.95, 1.05);
    addBox(trailApproachGroup, warmSandstoneMat, c.x, gy + 1.4, c.z, 0.62, 1.1, 0.62);
    addBox(trailApproachGroup, amberFlameMat, c.x, gy + 2.1, c.z, 0.44, 0.48, 0.44, 0, false);
    addBox(trailApproachGroup, bronzeMat, c.x, gy + 2.46, c.z, 0.76, 0.18, 0.76);
  }

  // Southern Estuary 3-Arch Bridge spanning the river mouth (196..252, z=766)
  const estSegs = 28;
  const estSpan = P.estuaryBridgeEndX - P.estuaryBridgeStartX;
  const estSegLen = estSpan / estSegs;
  for (let i = 0; i < estSegs; i++) {
    const x0 = P.estuaryBridgeStartX + (i / estSegs) * estSpan;
    const x1 = P.estuaryBridgeStartX + ((i + 1) / estSegs) * estSpan;
    const y0 = mirajEstuaryBridgeHeightAt(x0) ?? P.estuaryBridgeStartY;
    const y1 = mirajEstuaryBridgeHeightAt(x1) ?? P.estuaryBridgeEndY;
    const xMid = (x0 + x1) * 0.5;
    const yMid = (y0 + y1) * 0.5;
    const slope = Math.atan2(y1 - y0, x1 - x0);

    const deck = new THREE.Mesh(unitBox, warmSandstoneMat);
    deck.position.set(xMid, yMid - 0.18, P.estuaryBridgeZ);
    deck.scale.set(estSegLen * 1.08, 0.36, P.estuaryBridgeHalfW * 2);
    deck.rotation.z = slope;
    deck.castShadow = !isSoftwareGl;
    deck.receiveShadow = !isSoftwareGl;
    trailApproachGroup.add(deck);

    for (const side of [-1, 1] as const) {
      const rail = new THREE.Mesh(unitBox, roseStoneMat);
      rail.position.set(xMid, yMid + 0.58, P.estuaryBridgeZ + side * (P.estuaryBridgeHalfW + 0.275));
      rail.scale.set(estSegLen * 1.06, 1.15, 0.55);
      rail.rotation.z = slope;
      trailApproachGroup.add(rail);
    }
  }
  // 4 River Piers + 3 Sandstone Arches under Southern Estuary Bridge
  for (let pIdx = 0; pIdx < 4; pIdx++) {
    const px = P.estuaryBridgeStartX + 4.0 + pIdx * 16.0;
    const py = mirajEstuaryBridgeHeightAt(px) ?? 3.5;
    const pierH = py + 5.5;
    addBox(trailApproachGroup, canyonCliffMat, px, -5.5 + pierH * 0.5 - 0.25, P.estuaryBridgeZ, 2.8, pierH, P.estuaryBridgeHalfW * 2 + 1.2);
    addBox(trailApproachGroup, warmSandstoneMat, px, py - 0.9, P.estuaryBridgeZ, 3.3, 1.1, P.estuaryBridgeHalfW * 2 + 1.4);
  }
  for (let archIdx = 0; archIdx < 3; archIdx++) {
    const ax = P.estuaryBridgeStartX + 12.0 + archIdx * 16.0;
    const ay = (mirajEstuaryBridgeHeightAt(ax) ?? 4.2) - 7.15;
    const archGeo = new THREE.TorusGeometry(6.2, 0.72, 8, 18, Math.PI);
    disposableGeometries.push(archGeo);
    const archMesh = new THREE.Mesh(archGeo, roseStoneMat);
    archMesh.position.set(ax, ay, P.estuaryBridgeZ);
    trailApproachGroup.add(archMesh);
  }

  // ==========================================================================
  // 2) SUNSET FORECOURT GATEHOUSE & 4-ARCH SEA-AQUEDUCT (x=312..396, z=820)
  // ==========================================================================
  addBox(rootGroup, canyonCliffMat, 321.0, 2.1, P.z, 18.4, 8.0, 20.6);
  addBox(rootGroup, zellijFloorMat, 321.0, P.forecourtY - 0.2, P.z, 18.0, 0.4, 20.0);

  // Twin Sunset Forecourt Monumental Pylons (matching miraj-forecourt-pylon-north & south)
  for (const [gz, zLen] of [
    [812.7, 5.4],
    [827.3, 5.4],
  ] as const) {
    addBox(rootGroup, roseStoneMat, 321.0, P.forecourtY + 4.2, gz, 6.0, 8.4, zLen);
    addBox(rootGroup, zellijMosaicMat, 321.0, P.forecourtY + 7.5, gz, 6.24, 0.95, zLen + 0.24);
    addBox(rootGroup, warmSandstoneMat, 321.0, P.forecourtY + 8.55, gz, 6.4, 0.5, zLen + 0.4);
    addQubbaDome(rootGroup, copperDomeMat, gildedBrassMat, 321.0, P.forecourtY + 8.8, gz, 2.05, 1.15);
  }
  // High Carved Sandstone Forecourt Archway spanning z=815.4..824.6 (headroom 6.0m above floor)
  addBox(rootGroup, roseStoneMat, 321.0, P.forecourtY + 7.1, P.z, 5.6, 2.2, 9.2);
  addBox(rootGroup, zellijMosaicMat, 318.12, P.forecourtY + 7.2, P.z, 0.16, 1.5, 7.6);
  addBox(rootGroup, gildedBrassMat, 321.0, P.forecourtY + 8.35, P.z, 5.8, 0.32, 9.4);

  // 4-Arch Sea-Aqueduct Causeway spanning deep Rose Strait (x=330..396, z=820)
  const aqSegs = 34;
  const aqSpan = P.bridgeEndX - P.bridgeStartX;
  const aqSegLen = aqSpan / aqSegs;
  for (let i = 0; i < aqSegs; i++) {
    const x0 = P.bridgeStartX + (i / aqSegs) * aqSpan;
    const x1 = P.bridgeStartX + ((i + 1) / aqSegs) * aqSpan;
    const y0 = mirajCausewayHeightAt(x0) ?? P.forecourtY;
    const y1 = mirajCausewayHeightAt(x1) ?? P.courtyardY;
    const xMid = (x0 + x1) * 0.5;
    const yMid = (y0 + y1) * 0.5;
    const slope = Math.atan2(y1 - y0, x1 - x0);

    const deck = new THREE.Mesh(unitBox, zellijFloorMat);
    deck.position.set(xMid, yMid - 0.18, P.z);
    deck.scale.set(aqSegLen * 1.08, 0.36, P.bridgeHalfW * 2);
    deck.rotation.z = slope;
    deck.castShadow = !isSoftwareGl;
    deck.receiveShadow = !isSoftwareGl;
    rootGroup.add(deck);

    // Side Aqueduct Stone Walls + Running Water Conduits on top
    for (const side of [-1, 1] as const) {
      const curbZ = P.z + side * (P.bridgeHalfW + 0.375);
      const curb = new THREE.Mesh(unitBox, roseStoneMat);
      curb.position.set(xMid, yMid + 0.65, curbZ);
      curb.scale.set(aqSegLen * 1.06, 1.4, 0.75);
      curb.rotation.z = slope;
      rootGroup.add(curb);

      const channel = new THREE.Mesh(unitBox, conduitWaterMat);
      channel.position.set(xMid, yMid + 1.38, curbZ);
      channel.scale.set(aqSegLen * 1.06, 0.16, 0.42);
      channel.rotation.z = slope;
      rootGroup.add(channel);
    }
  }
  // 5 Deep Strait Aqueduct Piers + 4 Rose-Sandstone Vault Arches
  for (let pIdx = 0; pIdx < 5; pIdx++) {
    const px = P.bridgeStartX + 4.0 + pIdx * 14.5;
    const py = mirajCausewayHeightAt(px) ?? 7.4;
    const pierH = py + 8.5;
    addBox(rootGroup, canyonCliffMat, px, -8.5 + pierH * 0.5 - 0.25, P.z, 3.0, pierH, P.bridgeHalfW * 2 + 1.4);
    addBox(rootGroup, roseStoneMat, px, py - 1.1, P.z, 3.4, 1.3, P.bridgeHalfW * 2 + 1.6);
  }
  for (let archIdx = 0; archIdx < 4; archIdx++) {
    const ax = P.bridgeStartX + 11.25 + archIdx * 14.5;
    const ay = (mirajCausewayHeightAt(ax) ?? 7.8) - 6.65;
    const archGeo = new THREE.TorusGeometry(5.6, 0.78, 10, 20, Math.PI);
    disposableGeometries.push(archGeo);
    const archMesh = new THREE.Mesh(archGeo, roseStoneMat);
    archMesh.position.set(ax, ay, P.z);
    rootGroup.add(archMesh);
  }

  // ==========================================================================
  // 3) PORTE AL-MIRAJ MONUMENTAL GATEWAY & CHAHAR BAGH COURTYARD (y=7.8m)
  // ==========================================================================
  // Island Masonry Foundation Plinths keeping Koi Pond beds (6.25m) clear underneath
  addBox(rootGroup, canyonCliffMat, 431.0, 0.65, P.z, 70.6, 10.3, 68.4);
  // Perimeter Rose-Stone Skirt Walls reaching Courtyard 7.8m slab
  addBox(rootGroup, roseStoneMat, 431.0, 6.7, 786.6, 70.4, 2.2, 2.0);
  addBox(rootGroup, roseStoneMat, 431.0, 6.7, 853.4, 70.4, 2.2, 2.0);
  addBox(rootGroup, roseStoneMat, 396.6, 6.7, P.z, 2.0, 2.2, 68.0);
  addBox(rootGroup, roseStoneMat, 465.4, 6.7, P.z, 2.0, 2.2, 68.0);

  // Porte Al-Miraj Twin Gatehouse Towers (matching miraj-grand-gate-tower-north & south)
  for (const gz of [813.8, 826.2]) {
    addBox(rootGroup, roseStoneMat, 396.2, P.courtyardY + 5.6, gz, 3.6, 11.2, 6.8);
    addBox(rootGroup, zellijMosaicMat, 396.2, P.courtyardY + 9.4, gz, 3.82, 1.35, 7.02);
    addBox(rootGroup, warmSandstoneMat, 396.2, P.courtyardY + 11.35, gz, 4.0, 0.45, 7.2);
    addQubbaDome(rootGroup, gildedBrassMat, turquoiseGlazeMat, 396.2, P.courtyardY + 11.6, gz, 1.75, 1.18);
  }
  // Overhead Horseshoe Portal Tympanum & Lantern Crest
  addBox(rootGroup, roseStoneMat, 396.2, P.courtyardY + 8.6, P.z, 3.4, 5.2, 5.6);
  addBox(rootGroup, zellijMosaicMat, 394.42, P.courtyardY + 8.4, P.z, 0.16, 3.2, 5.2);
  addBox(rootGroup, gildedBrassMat, 396.2, P.courtyardY + 11.35, P.z, 3.6, 0.35, 6.0);

  // Swinging Porte Al-Miraj Double Portal Doors (miraj-grand-gate-door)
  {
    const grandDoor = QASR_MIRAJ_DOORS[0];
    const leftPivot = new THREE.Group();
    leftPivot.position.set(grandDoor.x, grandDoor.y, 817.25);
    const rightPivot = new THREE.Group();
    rightPivot.position.set(grandDoor.x, grandDoor.y, 822.75);
    addBox(leftPivot, cedarTimberMat, 0, 2.65, 1.35, 0.3, 5.3, 2.68);
    addBox(leftPivot, gildedBrassMat, 0, 2.65, 1.35, 0.34, 0.24, 2.7);
    addBox(leftPivot, gildedBrassMat, 0, 4.2, 1.35, 0.34, 0.2, 2.7);
    addBox(rightPivot, cedarTimberMat, 0, 2.65, -1.35, 0.3, 5.3, 2.68);
    addBox(rightPivot, gildedBrassMat, 0, 2.65, -1.35, 0.34, 0.24, 2.7);
    addBox(rightPivot, gildedBrassMat, 0, 4.2, -1.35, 0.34, 0.2, 2.7);
    rootGroup.add(leftPivot, rightPivot);
    doorPivotHandles.push({ id: grandDoor.id, leftPivot, rightPivot, currentAngle: 0 });
  }

  // Chahar Bagh Courtyard Deck with Cutout Openings for North & South Mirror Koi Basins
  const courtShape = new THREE.Shape();
  courtShape.moveTo(P.courtyardMinX, P.courtyardMinZ);
  courtShape.lineTo(P.courtyardMaxX, P.courtyardMinZ);
  courtShape.lineTo(P.courtyardMaxX, P.courtyardMaxZ);
  courtShape.lineTo(P.courtyardMinX, P.courtyardMaxZ);
  courtShape.closePath();

  for (const [px, pz] of [
    [P.northPondX, P.northPondZ],
    [P.southPondX, P.southPondZ],
  ] as const) {
    const pondHole = new THREE.Path();
    pondHole.absarc(px, pz, P.gardenPondR, 0, Math.PI * 2, true);
    courtShape.holes.push(pondHole);
  }
  const courtGeo = new THREE.ExtrudeGeometry(courtShape, {
    depth: 1.9,
    bevelEnabled: false,
    curveSegments: 36,
  });
  courtGeo.rotateX(Math.PI / 2);
  disposableGeometries.push(courtGeo);
  const courtMesh = new THREE.Mesh(courtGeo, zellijExtFloorMat);
  courtMesh.position.set(0, P.courtyardY, 0);
  courtMesh.receiveShadow = !isSoftwareGl;
  rootGroup.add(courtMesh);

  // North & South Koi Basin Walls, Pebble Beds, Marble Rims & Animated Turquoise Water
  const pondBedGeo = new THREE.CircleGeometry(P.gardenPondR + 0.3, 32);
  pondBedGeo.rotateX(-Math.PI / 2);
  const pondRimGeo = new THREE.TorusGeometry(P.gardenPondR + 0.16, 0.3, 10, 36);
  pondRimGeo.rotateX(Math.PI / 2);
  const pondWaterGeo = new THREE.CircleGeometry(P.gardenPondR, 32);
  pondWaterGeo.rotateX(-Math.PI / 2);
  const pondWallGeo = new THREE.CylinderGeometry(
    P.gardenPondR + 0.05,
    P.gardenPondR + 0.05,
    P.courtyardY - P.gardenPondBedY + 0.1,
    32,
    1,
    true
  );
  disposableGeometries.push(pondBedGeo, pondRimGeo, pondWaterGeo, pondWallGeo);

  for (const [px, pz] of [
    [P.northPondX, P.northPondZ],
    [P.southPondX, P.southPondZ],
  ] as const) {
    const bed = new THREE.Mesh(pondBedGeo, darkSlateMat);
    bed.position.set(px, P.gardenPondBedY, pz);
    const rim = new THREE.Mesh(pondRimGeo, alabasterMat);
    rim.position.set(px, P.courtyardY + 0.18, pz);
    const wall = new THREE.Mesh(pondWallGeo, zellijMosaicMat);
    wall.material = new THREE.MeshStandardMaterial({
      map: zellijTileTex,
      side: THREE.BackSide,
      roughness: 0.4,
    });
    disposableMaterials.push(wall.material as THREE.Material);
    wall.position.set(px, (P.courtyardY + P.gardenPondBedY) * 0.5, pz);
    const water = new THREE.Mesh(pondWaterGeo, poolWaterMat);
    water.position.set(px, P.gardenPondWaterY, pz);
    rootGroup.add(bed, rim, wall, water);
  }

  // Decorative Flush Salsabil Water Rills radiating along Chahar Bagh Axes
  addBox(rootGroup, conduitWaterMat, 421.0, P.courtyardY + 0.02, P.z, 34.0, 0.04, 1.35, 0, false);
  addBox(rootGroup, conduitWaterMat, P.pavilionX, P.courtyardY + 0.02, 804.0, 1.35, 0.04, 24.0, 0, false);
  addBox(rootGroup, conduitWaterMat, P.pavilionX, P.courtyardY + 0.02, 836.0, 1.35, 0.04, 24.0, 0, false);

  // Courtyard Perimeter Walls & South Balustrades (matching colliders)
  addBox(rootGroup, roseStoneMat, P.courtyardMinX - 0.1, P.courtyardY + 1.6, 798.2, 1.1, 3.2, 24.4);
  addBox(rootGroup, roseStoneMat, P.courtyardMinX - 0.1, P.courtyardY + 1.6, 841.8, 1.1, 3.2, 24.4);
  addBox(rootGroup, roseStoneMat, 431.0, P.courtyardY + 1.6, P.courtyardMinZ - 0.1, 70.0, 3.2, 1.1);
  addBox(rootGroup, roseStoneMat, 412.0, P.courtyardY + 0.625, P.courtyardMaxZ + 0.1, 32.0, 1.25, 0.9);
  addBox(rootGroup, roseStoneMat, 451.0, P.courtyardY + 0.625, P.courtyardMaxZ + 0.1, 30.0, 1.25, 0.9);

  // Central Alhambra Fountain Pavilion (434, 820)
  addCyl(rootGroup, alabasterMat, P.pavilionX, P.courtyardY + 0.06, P.pavilionZ, P.pavilionRadius, P.pavilionRadius + 0.25, 0.12);
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const cx = P.pavilionX + Math.cos(ang) * 4.35;
    const cz = P.pavilionZ + Math.sin(ang) * 4.35;
    addCyl(rootGroup, alabasterMat, cx, P.courtyardY + 2.6, cz, 0.26, 0.3, 5.2);
    addBox(rootGroup, gildedBrassMat, cx, P.courtyardY + 5.25, cz, 0.72, 0.26, 0.72);
  }
  const pavRingGeo = new THREE.TorusGeometry(4.35, 0.44, 10, 24);
  pavRingGeo.rotateX(Math.PI / 2);
  disposableGeometries.push(pavRingGeo);
  const pavRing = new THREE.Mesh(pavRingGeo, roseStoneMat);
  pavRing.position.set(P.pavilionX, P.courtyardY + 5.55, P.pavilionZ);
  rootGroup.add(pavRing);
  addQubbaDome(rootGroup, turquoiseGlazeMat, zellijMosaicMat, P.pavilionX, P.courtyardY + 5.75, P.pavilionZ, 4.1, 1.15);

  // Central Alabaster Fountain Spire inside Pavilion (matching miraj-pavilion-fountain-spire)
  addCyl(rootGroup, alabasterMat, P.pavilionX, P.courtyardY + 0.45, P.pavilionZ, 1.0, 1.15, 0.9);
  addCyl(rootGroup, alabasterMat, P.pavilionX, P.courtyardY + 1.35, P.pavilionZ, 0.55, 0.65, 1.2);
  addCyl(rootGroup, alabasterMat, P.pavilionX, P.courtyardY + 2.15, P.pavilionZ, 0.22, 0.32, 0.95);
  addCyl(rootGroup, conduitWaterMat, P.pavilionX, P.courtyardY + 1.65, P.pavilionZ, 0.16, 0.34, 2.2, false);

  // Engraved Brass Concord Mosaic Tablet displaying [3, 1, 2] solution clearly facing West (-X)
  addBox(rootGroup, roseStoneMat, 455.5, P.courtyardY + 1.1, 808.0, 1.2, 2.2, 2.8);
  addBox(rootGroup, darkSlateMat, 454.84, P.courtyardY + 1.25, 808.0, 0.16, 1.5, 2.4);
  for (let col = 0; col < 3; col++) {
    const pz = 807.2 + col * 0.8;
    const pips = MIRAJ_ASTROLABE_SOLUTION[col];
    for (let k = 0; k < pips; k++) {
      addBox(rootGroup, lapisRuneMat, 454.72, P.courtyardY + 0.95 + k * 0.32, pz, 0.14, 0.2, 0.2, 0, false);
    }
  }

  // ==========================================================================
  // 4) ENTERABLE WEST DIWAN AL-NUJUM LIBRARY (400..418, 788..800, y=8.0..13.2)
  // ==========================================================================
  const dwMidX = (P.diwanMinX + P.diwanMaxX) * 0.5;
  const dwMidZ = (P.diwanMinZ + P.diwanMaxZ) * 0.5;
  addBox(rootGroup, zellijFloorMat, dwMidX, P.diwanFloorY - 0.1, dwMidZ, 18.0, 0.2, 12.0);
  // Exact walls matching miraj-diwan-wall-* colliders
  addBox(rootGroup, roseStoneMat, dwMidX, 10.6, P.diwanMinZ, 18.0, 5.2, 0.9);
  addBox(rootGroup, roseStoneMat, P.diwanMinX, 10.6, dwMidZ, 0.9, 5.2, 12.0);
  addBox(rootGroup, roseStoneMat, P.diwanMaxX, 10.6, dwMidZ, 0.9, 5.2, 12.0);
  addBox(rootGroup, roseStoneMat, 403.7, 10.6, P.diwanMaxZ, 7.4, 5.2, 0.9);
  addBox(rootGroup, roseStoneMat, 414.3, 10.6, P.diwanMaxZ, 7.4, 5.2, 0.9);
  addBox(rootGroup, roseStoneMat, 409.0, 12.35, P.diwanMaxZ, 3.2, 1.7, 0.9);
  // Roof Deck & Glazed Turquoise Dome
  addBox(rootGroup, warmSandstoneMat, dwMidX, P.diwanRoofY - 0.22, dwMidZ, 19.2, 0.44, 13.2);
  addBox(rootGroup, zellijMosaicMat, dwMidX, P.diwanRoofY + 0.16, dwMidZ, 18.0, 0.35, 12.0);
  addQubbaDome(rootGroup, turquoiseGlazeMat, gildedBrassMat, dwMidX, P.diwanRoofY + 0.35, dwMidZ, 3.8, 1.05);

  // Stained Mosaic Mashrabiya Windows on Diwan South Facade
  for (const wx of [403.7, 414.3]) {
    addBox(rootGroup, zellijMosaicMat, wx, P.diwanFloorY + 2.6, P.diwanMaxZ + 0.46, 1.8, 2.2, 0.12, 0, false);
  }
  // Swinging Diwan Door (miraj-diwan-door)
  {
    const dwDoor = QASR_MIRAJ_DOORS[1];
    const leftPivot = new THREE.Group();
    leftPivot.position.set(407.45, dwDoor.y, dwDoor.z);
    const rightPivot = new THREE.Group();
    rightPivot.position.set(410.55, dwDoor.y, dwDoor.z);
    addBox(leftPivot, cedarTimberMat, 0.78, 1.75, 0, 1.54, 3.5, 0.22);
    addBox(leftPivot, gildedBrassMat, 0.78, 1.75, 0, 1.56, 0.18, 0.24);
    addBox(rightPivot, cedarTimberMat, -0.78, 1.75, 0, 1.54, 3.5, 0.22);
    addBox(rightPivot, gildedBrassMat, -0.78, 1.75, 0, 1.56, 0.18, 0.24);
    rootGroup.add(leftPivot, rightPivot);
    doorPivotHandles.push({ id: dwDoor.id, leftPivot, rightPivot, currentAngle: 0 });
  }
  // Diwan Silk Divan Bed (bed-miraj-diwan), Reading Table, Celestial Orb & Bookshelves
  const dwBed = QASR_MIRAJ_BEDS[0];
  addBox(rootGroup, darkWalnutMat, dwBed.x, dwBed.y + 0.24, dwBed.z, 2.35, 0.46, 1.5);
  addBox(rootGroup, silkBedMat, dwBed.x + 0.12, dwBed.y + 0.56, dwBed.z, 2.05, 0.22, 1.3);
  addBox(rootGroup, silkPillowMat, dwBed.x - 0.72, dwBed.y + 0.7, dwBed.z, 0.48, 0.16, 1.1);
  // Central Scholar Reading Table + Celestial Brass Orb
  addBox(rootGroup, darkWalnutMat, 409.0, P.diwanFloorY + 0.35, 793.5, 1.85, 0.7, 1.15);
  addBox(rootGroup, cedarTimberMat, 409.0, P.diwanFloorY + 0.76, 793.5, 2.15, 0.14, 1.35);
  addCyl(rootGroup, gildedBrassMat, 409.0, P.diwanFloorY + 1.05, 793.5, 0.24, 0.24, 0.36);
  // North Wall Scholar Bookcases
  addBox(rootGroup, darkWalnutMat, dwMidX, P.diwanFloorY + 1.7, P.diwanMinZ + 0.7, 11.2, 3.4, 0.52);

  if (!isSoftwareGl) {
    const dwLight = new THREE.PointLight(0xffb74d, 0, 20, 1.5);
    dwLight.position.set(dwMidX, P.diwanFloorY + 3.8, dwMidZ);
    dwLight.userData.baseIntensity = 2.4;
    rootGroup.add(dwLight);
    lanternLights.push(dwLight);
  }

  // ==========================================================================
  // 5) SOUTH COLONNADE ARCHERY PROMENADE (Archery target.glb)
  // ==========================================================================
  for (const colX of [403.0, 408.0, 413.0, 418.0]) {
    addCyl(rootGroup, alabasterMat, colX, P.courtyardY + 2.2, 851.6, 0.26, 0.3, 4.4);
  }
  addBox(rootGroup, roseStoneMat, 410.5, P.courtyardY + 4.6, 851.6, 17.5, 0.55, 2.8);

  const mirajTargetMounts: THREE.Group[] = [];
  for (const tgt of MIRAJ_ARCHERY_TARGETS) {
    const mount = new THREE.Group();
    mount.position.set(tgt.x, P.courtyardY, tgt.z);
    mount.rotation.y = tgt.yaw;
    rootGroup.add(mount);
    mirajTargetMounts.push(mount);
  }
  const mountMirajArcheryTargets = (asset: IArcheryTargetModelAsset) => {
    for (const m of mirajTargetMounts) {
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
    mountMirajArcheryTargets(getLoadedArcheryTargetModel());
  } else {
    void loadArcheryTargetModel()
      .then((asset) => {
        if (rootGroup.parent) mountMirajArcheryTargets(asset);
      })
      .catch(() => undefined);
  }

  // ==========================================================================
  // 6) SOUTH STAIR, SUNKEN PARADEISOS PLUNGE TERRACE & EAST JADE SEA QUAY
  // ==========================================================================
  // South Twin Descent Stair (x=428..436, z=854..864, 7.8m -> 4.6m)
  for (let i = 0; i < 12; i++) {
    const zStep = P.southStairTopZ + ((i + 0.5) / 12) * (P.southStairFootZ - P.southStairTopZ);
    const yStep = P.courtyardY - ((i + 0.5) / 12) * (P.courtyardY - P.paradeisosY);
    addBox(rootGroup, warmSandstoneMat, 432.0, yStep - 0.22, zStep, 8.0, 0.44, 0.95);
  }
  addBox(rootGroup, roseStoneMat, P.southStairMinX - 0.325, 6.2, 859.0, 0.65, 5.2, 10.2);
  addBox(rootGroup, roseStoneMat, P.southStairMaxX + 0.325, 6.2, 859.0, 0.65, 5.2, 10.2);

  // Sunken Paradeisos Terrace (408..456, 864..884, y=4.6m) with Cutout Plunge Koi Pool
  const parDeckShape = new THREE.Shape();
  parDeckShape.moveTo(P.paradeisosMinX, P.paradeisosMinZ);
  parDeckShape.lineTo(P.paradeisosMaxX, P.paradeisosMinZ);
  parDeckShape.lineTo(P.paradeisosMaxX, P.paradeisosMaxZ);
  parDeckShape.lineTo(P.paradeisosMinX, P.paradeisosMaxZ);
  parDeckShape.closePath();
  const plungeHole = new THREE.Path();
  plungeHole.absarc(P.plungePoolX, P.plungePoolZ, P.plungePoolR, 0, Math.PI * 2, true);
  parDeckShape.holes.push(plungeHole);
  const parDeckGeo = new THREE.ExtrudeGeometry(parDeckShape, {
    depth: 1.5,
    bevelEnabled: false,
    curveSegments: 36,
  });
  parDeckGeo.rotateX(Math.PI / 2);
  disposableGeometries.push(parDeckGeo);
  const parDeckMesh = new THREE.Mesh(parDeckGeo, zellijExtFloorMat);
  parDeckMesh.position.set(0, P.paradeisosY, 0);
  parDeckMesh.receiveShadow = !isSoftwareGl;
  rootGroup.add(parDeckMesh);

  // Paradeisos Under-Slab Stone Skirt (kept below 3.1m so plunge pool bed 3.25m is unobstructed)
  addBox(rootGroup, canyonCliffMat, 432.0, -0.5, 874.0, 48.2, 6.8, 20.2);
  // South-East Rose-Sandstone Cliff Shoulder covering exposed hillside above Quay & Paradeisos
  addBox(rootGroup, canyonCliffMat, 472.0, 7.2, 853.0, 26.0, 14.0, 22.0);
  addBox(rootGroup, canyonCliffMat, 486.0, 5.2, 848.0, 22.0, 12.0, 18.0);
  // Retaining North Waterfall Wall behind Paradeisos + Two Cascading Aqueduct Chutes
  addBox(rootGroup, roseStoneMat, 418.0, 6.2, 863.4, 20.0, 3.6, 1.1);
  addBox(rootGroup, roseStoneMat, 446.0, 6.2, 863.4, 20.0, 3.6, 1.1);
  for (const spX of [421.0, 443.0]) {
    addBox(rootGroup, bronzeMat, spX, P.courtyardY - 0.3, 863.2, 1.2, 0.45, 1.6);
    addBox(rootGroup, conduitWaterMat, spX, 6.2, 864.1, 0.76, 3.3, 0.24, 0, false);
  }
  // Paradeisos West & South Parapets
  addBox(rootGroup, roseStoneMat, P.paradeisosMinX - 0.15, P.paradeisosY + 0.625, 874.0, 0.8, 1.25, 20.0);
  addBox(rootGroup, roseStoneMat, 432.0, P.paradeisosY + 0.625, P.paradeisosMaxZ + 0.15, 48.0, 1.25, 0.8);

  // Plunge Koi Pool Bed, Marble Rim, Basin Wall & Shimmering Water
  const plungeBedGeo = new THREE.CircleGeometry(P.plungePoolR + 0.3, 32);
  plungeBedGeo.rotateX(-Math.PI / 2);
  const plungeRimGeo = new THREE.TorusGeometry(P.plungePoolR + 0.18, 0.3, 10, 36);
  plungeRimGeo.rotateX(Math.PI / 2);
  const plungeWaterGeo = new THREE.CircleGeometry(P.plungePoolR, 32);
  plungeWaterGeo.rotateX(-Math.PI / 2);
  disposableGeometries.push(plungeBedGeo, plungeRimGeo, plungeWaterGeo);
  const plungeBed = new THREE.Mesh(plungeBedGeo, darkSlateMat);
  plungeBed.position.set(P.plungePoolX, P.plungePoolBedY, P.plungePoolZ);
  const plungeRim = new THREE.Mesh(plungeRimGeo, alabasterMat);
  plungeRim.position.set(P.plungePoolX, P.paradeisosY + 0.18, P.plungePoolZ);
  const plungeWater = new THREE.Mesh(plungeWaterGeo, poolWaterMat);
  plungeWater.position.set(P.plungePoolX, P.plungePoolWaterY, P.plungePoolZ);
  rootGroup.add(plungeBed, plungeRim, plungeWater);

  // Shading Cedar Pergolas in Paradeisos
  for (const pgX of [414.0, 451.8]) {
    for (const dx of [-2.4, 2.4]) {
      for (const dz of [-3.2, 3.2]) {
        addBox(rootGroup, cedarTimberMat, pgX + dx, P.paradeisosY + 1.9, 874.0 + dz, 0.3, 3.8, 0.3);
      }
    }
    for (let pz = -3.2; pz <= 3.2; pz += 1.6) {
      addBox(rootGroup, cedarTimberMat, pgX, P.paradeisosY + 3.9, 874.0 + pz, 5.4, 0.22, 0.24);
    }
  }

  // East Quay Descent Stair (x=456..478, z=864..870, 4.6m -> 1.8m) & East Jade Sea Quay (1.8m)
  for (let i = 0; i < 16; i++) {
    const xStep = P.quayStairMinX + ((i + 0.5) / 16) * (P.quayStairMaxX - P.quayStairMinX);
    const yStep = P.paradeisosY - ((i + 0.5) / 16) * (P.paradeisosY - P.quayY);
    addBox(rootGroup, warmSandstoneMat, xStep, yStep - 0.22, 867.0, 1.5, 0.44, 6.0);
  }
  addBox(rootGroup, canyonCliffMat, 467.0, 0.4, 867.0, 22.0, 5.2, 6.2);
  addBox(rootGroup, canyonCliffMat, 493.0, -3.2, 867.0, 30.0, 9.6, 18.0);
  addBox(rootGroup, zellijFloorMat, 493.0, P.quayY - 0.18, 867.0, 30.2, 0.36, 18.2);
  for (const bx of [481.5, 490.0, 498.5, 506.0]) {
    addCyl(rootGroup, bronzeMat, bx, P.quayY + 0.48, 875.1, 0.28, 0.34, 0.96);
  }

  // ==========================================================================
  // 7) 2-STORY ROSE-CANYON PETRA TREASURY (AL-KHAZNEH) & VAULT APSE (x=466..498)
  // ==========================================================================
  // Podium Stair (x=458..466, z=815.5..824.5, 7.8m -> 8.2m)
  for (let i = 0; i < 4; i++) {
    const xStep = P.treasuryStairMinX + ((i + 0.5) / 4) * (P.treasuryStairMaxX - P.treasuryStairMinX);
    const yStep = P.courtyardY + ((i + 0.5) / 4) * (P.treasuryFloorY - P.courtyardY);
    addBox(rootGroup, alabasterMat, xStep, yStep - 0.18, P.z, 2.1, 0.36, 9.0);
  }

  // Flanking Courtyard East Cliff Wings (matching miraj-courtyard-east-cliff-north & south, recessed at x=467.2 so facade columns project proudly forward)
  addBox(rootGroup, canyonCliffMat, 467.4, 17.8, 796.0, 2.8, 20.0, 20.0);
  addBox(rootGroup, roseStoneMat, 467.4, 15.2, 811.8, 2.6, 14.8, 11.6);
  addBox(rootGroup, roseStoneMat, 467.4, 15.2, 828.2, 2.6, 14.8, 11.6);
  addBox(rootGroup, canyonCliffMat, 467.4, 17.8, 844.0, 2.8, 20.0, 20.0);
  // Carved Portal Overhead Surround (z=817.6..822.4, above 5.2m door)
  addBox(rootGroup, roseStoneMat, 467.2, 15.6, P.z, 2.6, 4.4, 5.0);

  // Sculpted Stepped Rose-Canyon Cliff Gorge Backdrop framing Al-Khazneh (organic crags rising to 34m)
  addBox(rootGroup, canyonCliffMat, 484.0, 25.8, P.z, 34.0, 12.4, 52.0);
  addBox(rootGroup, canyonCliffMat, 482.5, 19.0, 793.5, 32.0, 24.0, 23.0);
  addBox(rootGroup, canyonCliffMat, 482.5, 19.0, 846.5, 32.0, 24.0, 23.0);
  addBox(rootGroup, canyonCliffMat, 505.5, 20.5, P.z, 15.0, 34.0, 70.0);
  addBox(rootGroup, canyonCliffMat, 488.0, 33.0, 812.0, 24.0, 7.5, 24.0);
  addBox(rootGroup, canyonCliffMat, 492.0, 34.5, 830.0, 22.0, 8.5, 22.0);

  // 2-Story Petra Al-Khazneh Rock-Cut Facade standing proudly in 3D relief at x=464.5..466.0
  for (const colZ of [808.0, 811.8, 816.2, 823.8, 828.2, 832.0]) {
    addCyl(rootGroup, alabasterMat, 464.6, P.treasuryFloorY + 0.35, colZ, 0.72, 0.82, 0.7);
    addCyl(rootGroup, roseStoneMat, 464.6, P.treasuryFloorY + 4.35, colZ, 0.5, 0.58, 7.3);
    addBox(rootGroup, gildedBrassMat, 464.6, P.treasuryFloorY + 8.2, colZ, 1.45, 0.48, 1.45);
  }
  // Lower Order Entablature & Central Sculpted Triangular Pediment
  addBox(rootGroup, roseStoneMat, 465.0, P.treasuryFloorY + 8.9, P.z, 2.4, 1.0, 28.0);
  addBox(rootGroup, gildedBrassMat, 463.85, P.treasuryFloorY + 8.9, P.z, 0.3, 0.36, 28.2);
  // Classical Stepped Pediment Gable over Entrance
  addBox(rootGroup, roseStoneMat, 464.8, P.treasuryFloorY + 9.9, P.z, 2.2, 0.95, 10.6);
  addBox(rootGroup, alabasterMat, 464.6, P.treasuryFloorY + 10.65, P.z, 2.0, 0.65, 6.8);
  addBox(rootGroup, gildedBrassMat, 464.4, P.treasuryFloorY + 11.15, P.z, 1.6, 0.35, 3.2);

  // Upper Story Broken-Pediment Wings + Central Cylindrical Tholos & Sun-Urn Finisher
  for (const wz of [810.6, 829.4]) {
    addBox(rootGroup, roseStoneMat, 465.1, 22.8, wz, 2.4, 7.6, 7.8);
    addCyl(rootGroup, warmSandstoneMat, 464.0, 22.5, wz - 2.6, 0.38, 0.44, 6.8);
    addCyl(rootGroup, warmSandstoneMat, 464.0, 22.5, wz + 2.6, 0.38, 0.44, 6.8);
    addBox(rootGroup, zellijMosaicMat, 463.85, 22.5, wz, 0.2, 4.2, 3.0, 0, false);
    addBox(rootGroup, gildedBrassMat, 464.8, 26.85, wz, 2.6, 0.6, 8.6);
  }
  // Central Tholos Rotunda standing prominently in upper center bay (x=464.8, z=820, y=19.8..28.8)
  addCyl(rootGroup, roseStoneMat, 464.8, 20.1, P.z, 3.0, 3.2, 1.3);
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    addCyl(
      rootGroup,
      alabasterMat,
      464.8 + Math.cos(ang) * 2.25,
      22.9,
      P.z + Math.sin(ang) * 2.25,
      0.26,
      0.3,
      4.4
    );
  }
  const tholosConeGeo = new THREE.ConeGeometry(3.3, 2.5, 16);
  const sunUrnGeo = new THREE.SphereGeometry(1.05, 14, 12);
  disposableGeometries.push(tholosConeGeo, sunUrnGeo);
  const tholosCone = new THREE.Mesh(tholosConeGeo, roseStoneMat);
  tholosCone.position.set(464.8, 26.2, P.z);
  const sunUrn = new THREE.Mesh(sunUrnGeo, gildedBrassMat);
  sunUrn.position.set(464.8, 28.2, P.z);
  rootGroup.add(tholosCone, sunUrn);

  // Hypostyle Treasury Sanctuary Interior (x=466..498, z=806..834, floor=8.2, roof=19.6)
  const trMidX = (P.treasuryMinX + P.treasuryMaxX) * 0.5;
  addBox(rootGroup, zellijFloorMat, trMidX, P.treasuryFloorY - 0.1, P.z, 32.0, 0.2, 28.0);
  addBox(rootGroup, roseStoneMat, trMidX, 13.9, P.treasuryMinZ - 0.1, 32.0, 11.4, 1.2);
  addBox(rootGroup, roseStoneMat, trMidX, 13.9, P.treasuryMaxZ + 0.1, 32.0, 11.4, 1.2);
  addBox(rootGroup, roseStoneMat, P.treasuryMaxX + 0.05, 13.9, P.z, 1.3, 11.4, 28.0);
  addBox(rootGroup, warmSandstoneMat, trMidX, P.treasuryRoofY - 0.25, P.z, 32.4, 0.5, 28.4);

  // 4 Interior Fluted Hypostyle Columns matching miraj-treasury-col-*
  for (const cx of [473.0, 479.0]) {
    for (const cz of [815.5, 824.5]) {
      addCyl(rootGroup, roseStoneMat, cx, 13.9, cz, 0.62, 0.72, 11.4);
      addBox(rootGroup, gildedBrassMat, cx, P.treasuryFloorY + 10.9, cz, 1.6, 0.5, 1.6);
    }
  }
  // Wall Sconces & Lapis Glazed Shrine Panels
  for (const sx of [471.5, 478.5, 491.5]) {
    addBox(rootGroup, amberFlameMat, sx, P.treasuryFloorY + 3.4, P.treasuryMinZ + 0.62, 0.36, 0.5, 0.24, 0, false);
    addBox(rootGroup, amberFlameMat, sx, P.treasuryFloorY + 3.4, P.treasuryMaxZ - 0.62, 0.36, 0.5, 0.24, 0, false);
    addBox(rootGroup, zellijMosaicMat, sx, P.treasuryFloorY + 6.4, P.treasuryMinZ + 0.56, 2.2, 3.6, 0.14, 0, false);
    addBox(rootGroup, zellijMosaicMat, sx, P.treasuryFloorY + 6.4, P.treasuryMaxZ - 0.56, 2.2, 3.6, 0.14, 0, false);
  }

  // Vault Divider Screens & Sinking Brass-Lapis Lattice Gate (x=485.5)
  addBox(rootGroup, roseStoneMat, P.vaultGateX, 13.9, 811.7, 1.0, 11.4, 11.4);
  addBox(rootGroup, roseStoneMat, P.vaultGateX, 13.9, 828.3, 1.0, 11.4, 11.4);
  addBox(rootGroup, roseStoneMat, P.vaultGateX, 16.3, P.z, 1.0, 6.6, 5.2);

  const vaultGateGroup = new THREE.Group();
  vaultGateGroup.position.set(P.vaultGateX, 0, P.z);
  addBox(vaultGateGroup, bronzeMat, 0, P.treasuryFloorY + 4.55, 0, 0.68, 0.5, 5.2);
  for (let bar = -2.0; bar <= 2.0; bar += 0.8) {
    addBox(vaultGateGroup, gildedBrassMat, 0, P.treasuryFloorY + 2.25, bar, 0.28, 4.5, 0.26);
  }
  const sealGeo = new THREE.BoxGeometry(0.44, 1.05, 1.05);
  disposableGeometries.push(sealGeo);
  const sealMesh = new THREE.Mesh(sealGeo, lapisRuneMat);
  sealMesh.position.set(0, P.treasuryFloorY + 2.3, 0);
  sealMesh.rotation.x = Math.PI / 4;
  vaultGateGroup.add(sealMesh);
  rootGroup.add(vaultGateGroup);

  // Swinging Treasury Portal Door (miraj-treasury-door)
  {
    const trDoor = QASR_MIRAJ_DOORS[2];
    const leftPivot = new THREE.Group();
    leftPivot.position.set(trDoor.x, trDoor.y, 817.65);
    const rightPivot = new THREE.Group();
    rightPivot.position.set(trDoor.x, trDoor.y, 822.35);
    addBox(leftPivot, cedarTimberMat, 0, 2.6, 1.16, 0.28, 5.2, 2.3);
    addBox(leftPivot, gildedBrassMat, 0, 2.6, 1.16, 0.32, 0.24, 2.32);
    addBox(rightPivot, cedarTimberMat, 0, 2.6, -1.16, 0.28, 5.2, 2.3);
    addBox(rightPivot, gildedBrassMat, 0, 2.6, -1.16, 0.32, 0.24, 2.32);
    rootGroup.add(leftPivot, rightPivot);
    doorPivotHandles.push({ id: trDoor.id, leftPivot, rightPivot, currentAngle: 0 });
  }

  // Royal Apse Sanctuary Pedestal & Reused King Effigy Statue (ded_king_skelton.glb)
  const royalApsePlinth = new THREE.Group();
  royalApsePlinth.position.set(495.5, P.treasuryFloorY, P.z);
  addBox(royalApsePlinth, alabasterMat, 0, 0.5, 0, 2.8, 1.0, 3.0);
  addBox(royalApsePlinth, gildedBrassMat, 0, 1.08, 0, 2.4, 0.18, 2.6);
  rootGroup.add(royalApsePlinth);

  const mountRoyalApseStatue = (asset: IStatueModelAsset) => {
    const inst = createStatueModelInstance(asset, {
      scale: 2.35,
      castShadow: !isSoftwareGl,
      receiveShadow: !isSoftwareGl,
    });
    inst.position.set(0, 1.17, 0);
    inst.rotation.y = -Math.PI * 0.5;
    royalApsePlinth.add(inst);
  };
  if (isStatueModelLoaded('ded_king_skelton')) {
    mountRoyalApseStatue(getLoadedStatueModel('ded_king_skelton'));
  } else {
    void loadStatueModel('ded_king_skelton')
      .then(mountRoyalApseStatue)
      .catch(() => undefined);
  }

  if (!isSoftwareGl) {
    const trLight = new THREE.PointLight(0xfde68a, 0, 28, 1.4);
    trLight.position.set(478.0, P.treasuryFloorY + 6.8, P.z);
    trLight.userData.baseIntensity = 2.8;
    rootGroup.add(trLight);
    lanternLights.push(trLight);
  }

  // ==========================================================================
  // 8) NORTHERN CLIFFSIDE MINARET, LADDER HATCH & HORIZON SPYGLASS (y=24.6m)
  // ==========================================================================
  addBox(
    rootGroup,
    roseStoneMat,
    P.minaretX,
    (P.courtyardY + P.minaretDeckY) * 0.5 - 0.15,
    P.minaretZ,
    3.3,
    P.minaretDeckY - P.courtyardY - 0.3,
    3.3
  );
  addBox(rootGroup, zellijMosaicMat, P.minaretX, P.minaretDeckY - 2.0, P.minaretZ, 3.46, 1.4, 3.46);

  // Minaret Summit Balcony Deck (r=5.8m, y=24.6m) with Clean Open South Ladder Hatch
  const minDeckShape = new THREE.Shape();
  const minR = P.minaretRadius;
  const hHalfW = 1.25;
  const notchStartAng = Math.PI * 0.5 - Math.asin(hHalfW / minR);
  const notchEndAng = Math.PI * 0.5 + Math.asin(hHalfW / minR);
  const notchInnerZ = QASR_MIRAJ_LADDER.ladderZ - 1.1 - P.minaretZ; // +3.4m South of tower center
  minDeckShape.absarc(0, 0, minR, notchEndAng, Math.PI * 2 + notchStartAng, false);
  minDeckShape.lineTo(hHalfW, notchInnerZ);
  minDeckShape.lineTo(-hHalfW, notchInnerZ);
  minDeckShape.closePath();

  const minDeckGeo = new THREE.ExtrudeGeometry(minDeckShape, {
    depth: 0.4,
    bevelEnabled: false,
    curveSegments: 36,
  });
  minDeckGeo.rotateX(Math.PI / 2);
  disposableGeometries.push(minDeckGeo);
  const minDeckMesh = new THREE.Mesh(minDeckGeo, zellijExtFloorMat);
  minDeckMesh.position.set(P.minaretX, P.minaretDeckY, P.minaretZ);
  minDeckMesh.receiveShadow = !isSoftwareGl;
  rootGroup.add(minDeckMesh);

  // Minaret Balcony Safety Balustrades (matching colliders; open at South ladder notch)
  addBox(rootGroup, roseStoneMat, P.minaretX - P.minaretRadius + 0.25, P.minaretDeckY + 0.52, P.minaretZ, 0.6, 1.04, 8.0);
  addBox(rootGroup, roseStoneMat, P.minaretX + P.minaretRadius - 0.25, P.minaretDeckY + 0.52, P.minaretZ, 0.6, 1.04, 8.0);
  addBox(rootGroup, roseStoneMat, P.minaretX, P.minaretDeckY + 0.52, P.minaretZ - P.minaretRadius + 0.25, 8.0, 1.04, 0.6);

  // Climbable Brass-Rung Ladder (QASR_MIRAJ_LADDER: 7.8m -> 24.6m)
  const ladHeight = QASR_MIRAJ_LADDER.maxY - QASR_MIRAJ_LADDER.minY + 0.6;
  for (const lxOff of [-0.36, 0.36]) {
    addBox(
      rootGroup,
      bronzeMat,
      QASR_MIRAJ_LADDER.ladderX + lxOff,
      QASR_MIRAJ_LADDER.minY + ladHeight * 0.5,
      QASR_MIRAJ_LADDER.ladderZ,
      0.1,
      ladHeight,
      0.1
    );
  }
  for (let ry = QASR_MIRAJ_LADDER.minY + 0.35; ry <= QASR_MIRAJ_LADDER.maxY + 0.35; ry += 0.42) {
    addBox(rootGroup, gildedBrassMat, QASR_MIRAJ_LADDER.ladderX, ry, QASR_MIRAJ_LADDER.ladderZ, 0.72, 0.08, 0.08);
  }

  // Minaret 4-Column Crown Pavilion & Pierced Turquoise/Gold Qubba
  for (const [cxOff, czOff] of [
    [-2.5, -2.5],
    [2.5, -2.5],
    [-2.5, 2.5],
    [2.5, 2.5],
  ]) {
    addCyl(rootGroup, alabasterMat, P.minaretX + cxOff, P.minaretDeckY + 2.4, P.minaretZ + czOff, 0.3, 0.36, 4.8);
  }
  addBox(rootGroup, zellijMosaicMat, P.minaretX, P.minaretDeckY + 5.05, P.minaretZ, 6.2, 0.5, 6.2);
  addQubbaDome(rootGroup, gildedBrassMat, turquoiseGlazeMat, P.minaretX, P.minaretDeckY + 5.3, P.minaretZ, 2.9, 1.25);

  // Minaret Horizon Spyglass (MIRAJ_SUMMIT_TELESCOPE)
  const scopeBase = new THREE.Group();
  scopeBase.position.set(MIRAJ_SUMMIT_TELESCOPE.x, MIRAJ_SUMMIT_TELESCOPE.y, MIRAJ_SUMMIT_TELESCOPE.z);
  addBox(scopeBase, alabasterMat, 0, 0.45, 0, 1.3, 0.9, 1.3);
  addBox(scopeBase, gildedBrassMat, 0, 1.0, 0, 1.45, 0.18, 1.45);
  const scopeForkGeo = new THREE.CylinderGeometry(0.14, 0.2, 1.35, 10);
  const scopeTubeGeo = new THREE.CylinderGeometry(0.24, 0.34, 3.2, 14);
  scopeTubeGeo.rotateX(Math.PI / 2);
  disposableGeometries.push(scopeForkGeo, scopeTubeGeo);
  const scopeFork = new THREE.Mesh(scopeForkGeo, bronzeMat);
  scopeFork.position.y = 1.65;
  scopeBase.add(scopeFork);
  const scopeHead = new THREE.Group();
  scopeHead.position.set(0, 2.28, 0);
  const scopeTube = new THREE.Mesh(scopeTubeGeo, gildedBrassMat);
  scopeHead.add(scopeTube);
  scopeBase.add(scopeHead);
  rootGroup.add(scopeBase);

  const defaultScopeView = telescopeViewFor(MIRAJ_SUMMIT_TELESCOPE);
  scopeHead.lookAt(defaultScopeView.lookX, defaultScopeView.lookY, defaultScopeView.lookZ);

  // ==========================================================================
  // 9) REUSED GUARDIAN STATUES, GLB FLORA, LANTERNS, ASTROLABES & CHESTS
  // ==========================================================================
  for (const st of QASR_MIRAJ_STATUES) {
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
    const guardianHolder = new THREE.Group();
    guardianHolder.position.set(st.x, st.y, st.z);
    guardianHolder.rotation.y = st.yaw;
    guardianHolder.add(effigy.group);
    rootGroup.add(guardianHolder);
  }

  buildInstancedFloraTreeBatch(
    ctx,
    rootGroup,
    MIRAJ_GARDEN_TREES.map((tr) => ({
      x: tr.x,
      y: tr.y,
      z: tr.z,
      scale: tr.scale,
      floraKey: tr.kind,
    }))
  );

  // Reused GLB Flowerbeds across Courtyard, Forecourt & Sunken Paradeisos
  populateMirajUndergrowth(ctx, rootGroup, 'cornflower', 0.9, [
    { x: 402.0, y: P.courtyardY, z: 811.0, scale: 1.0, yaw: 0.4 },
    { x: 425.0, y: P.courtyardY, z: 811.0, scale: 0.95, yaw: 1.2 },
    { x: 416.0, y: P.paradeisosY, z: 867.5, scale: 1.0, yaw: 2.1 },
    { x: 448.0, y: P.paradeisosY, z: 880.5, scale: 0.95, yaw: 0.8 },
  ]);
  populateMirajUndergrowth(ctx, rootGroup, 'whiteflower', 0.9, [
    { x: 402.0, y: P.courtyardY, z: 829.0, scale: 1.0, yaw: 1.7 },
    { x: 446.5, y: P.courtyardY, z: 833.5, scale: 0.95, yaw: 0.5 },
    { x: 421.0, y: P.paradeisosY, z: 880.5, scale: 1.0, yaw: 2.6 },
  ]);
  populateMirajUndergrowth(ctx, rootGroup, 'forestfern', 1.05, [
    { x: 426.0, y: P.courtyardY, z: 839.0, scale: 1.1, yaw: 0.9 },
    { x: 446.0, y: P.courtyardY, z: 798.5, scale: 1.05, yaw: 2.2 },
    { x: 418.0, y: P.paradeisosY, z: 879.5, scale: 1.15, yaw: 1.3 },
    { x: 446.0, y: P.paradeisosY, z: 868.5, scale: 1.1, yaw: 0.3 },
  ]);

  // Brass Lantern Pylons lining the Aqueduct, Courtyard, Paradeisos & East Quay
  for (const l of MIRAJ_LANTERN_PYLONS) {
    addBox(rootGroup, roseStoneMat, l.x, l.y + 0.9, l.z, 0.44, 1.8, 0.44);
    addBox(rootGroup, amberFlameMat, l.x, l.y + 2.05, l.z, 0.46, 0.5, 0.46, 0, false);
    addBox(rootGroup, bronzeMat, l.x, l.y + 2.42, l.z, 0.72, 0.16, 0.72);
  }

  // 3 Interactive Brass-Lapis Celestial Astrolabes (QASR_MIRAJ_ASTROLABES)
  const astrolabeVisuals: IMirajAstrolabeVisual[] = [];
  const outerRingGeo = new THREE.TorusGeometry(0.92, 0.08, 10, 26);
  const innerRingGeo = new THREE.TorusGeometry(0.64, 0.07, 8, 22);
  const coreGeo = new THREE.OctahedronGeometry(0.24, 0);
  const pipGeo = new THREE.OctahedronGeometry(0.14, 0);
  disposableGeometries.push(outerRingGeo, innerRingGeo, coreGeo, pipGeo);

  for (const ast of QASR_MIRAJ_ASTROLABES) {
    addBox(rootGroup, alabasterMat, ast.x, ast.y + 0.55, ast.z, 1.45, 1.1, 1.45);
    addCyl(rootGroup, bronzeMat, ast.x, ast.y + 1.25, ast.z, 0.42, 0.55, 0.35);

    const outerRing = new THREE.Mesh(outerRingGeo, gildedBrassMat);
    outerRing.position.set(ast.x, ast.y + 2.25, ast.z);
    const innerRing = new THREE.Mesh(innerRingGeo, bronzeMat);
    innerRing.position.set(ast.x, ast.y + 2.25, ast.z);
    const coreCrystal = new THREE.Mesh(coreGeo, lapisRuneMat);
    coreCrystal.position.set(ast.x, ast.y + 2.25, ast.z);
    rootGroup.add(outerRing, innerRing, coreCrystal);

    const pipMeshes: THREE.Mesh[] = [];
    for (let k = 0; k < MIRAJ_ASTROLABE_NOTCHES - 1; k++) {
      const pm = new THREE.Mesh(pipGeo, pipDimMat);
      pm.position.set(ast.x - 0.36 + k * 0.36, ast.y + 1.25, ast.z + 0.74);
      rootGroup.add(pm);
      pipMeshes.push(pm);
    }
    astrolabeVisuals.push({
      astrolabeIndex: ast.astrolabeIndex,
      outerRing,
      innerRing,
      coreCrystal,
      pipMeshes,
      lastNotch: 0,
      spinImpulse: 0,
    });
  }

  // 3 Interactive Treasure Chests (QASR_MIRAJ_CHESTS)
  const chestVisuals: IMirajChestVisual[] = [];
  const lidGeo = new THREE.CylinderGeometry(0.48, 0.48, 1.45, 10, 1, false, 0, Math.PI);
  lidGeo.rotateZ(Math.PI / 2);
  disposableGeometries.push(lidGeo);

  for (const chest of QASR_MIRAJ_CHESTS) {
    const cg = new THREE.Group();
    cg.position.set(chest.x, chest.y, chest.z);
    if (chest.id === 'chest-miraj-vault') cg.rotation.y = -Math.PI / 2;
    addBox(cg, alabasterMat, 0, 0.08, 0, 1.64, 0.16, 1.14);
    addBox(cg, darkWalnutMat, 0, 0.44, 0, 1.46, 0.56, 0.96);

    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.72, -0.45);
    const lidMesh = new THREE.Mesh(lidGeo, cedarTimberMat);
    lidMesh.position.set(0, 0, 0.45);
    const band = new THREE.Mesh(unitBox, gildedBrassMat);
    band.scale.set(1.52, 0.14, 0.98);
    band.position.set(0, 0, 0.45);
    const lockMesh = new THREE.Mesh(unitBox, lapisRuneMat);
    lockMesh.scale.set(0.24, 0.28, 0.18);
    lockMesh.position.set(0, 0, 0.92);
    lidPivot.add(lidMesh, band, lockMesh);
    cg.add(lidPivot);
    rootGroup.add(cg);

    chestVisuals.push({ id: chest.id, lidPivot, lockMesh, currentAngle: 0 });
  }

  // Distance Culling Registrations
  distanceCulledObjects.push({
    obj: rootGroup,
    cx: 418.0,
    cz: P.z,
    radius: 155,
    maxDist: VIEW_DISTANCE + 95,
  });
  distanceCulledObjects.push({
    obj: trailApproachGroup,
    cx: 215.0,
    cz: 762.0,
    radius: 135,
    maxDist: VIEW_DISTANCE + 95,
  });

  // ==========================================================================
  // PER-FRAME ANIMATION UPDATE
  // ==========================================================================
  const updateQasrMiraj = (
    elapsedTime: number,
    _playerX: number,
    _playerZ: number,
    openDoorIds?: ReadonlySet<string>,
    openedChestIds?: readonly string[]
  ): void => {
    const puzzle = getMirajSanctumPuzzleState();
    const unlocked = isMirajVaultUnlocked();

    // Update 3 Astrolabes (armillary gimbal spin + notch crystal indicators)
    for (const av of astrolabeVisuals) {
      const notch = puzzle.astrolabes[av.astrolabeIndex] ?? 0;
      if (notch !== av.lastNotch) {
        av.lastNotch = notch;
        av.spinImpulse = 1.0;
      }
      av.spinImpulse *= 0.92;
      const baseRate = 0.45 + notch * 0.35;
      av.outerRing.rotation.y = elapsedTime * baseRate + notch * (Math.PI * 0.5) + av.spinImpulse * 2.2;
      av.outerRing.rotation.x = Math.sin(elapsedTime * 0.8 + av.astrolabeIndex) * 0.25;
      av.innerRing.rotation.x = elapsedTime * (baseRate * 1.45) + av.spinImpulse * 2.8;
      av.innerRing.rotation.z = Math.cos(elapsedTime * 0.9) * 0.4;
      av.coreCrystal.rotation.y = -elapsedTime * 1.2;
      const coreScale = 0.9 + notch * 0.1 + av.spinImpulse * 0.3;
      av.coreCrystal.scale.setScalar(coreScale);
      for (let k = 0; k < av.pipMeshes.length; k++) {
        av.pipMeshes[k].material = k < notch ? pipLitMat : pipDimMat;
      }
    }

    // Sinking Al-Khazneh Vault Gate
    const targetGateY = unlocked ? -4.85 : 0.0;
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

    // Sync Minaret Horizon Spyglass
    const aim = getTelescopeRuntimeAim();
    const isLooking = aim.id === MIRAJ_SUMMIT_TELESCOPE.id;
    scopeBase.visible = !isLooking;
    if (isLooking) {
      const aimed = aimedTelescopeLookPoint(defaultScopeView, aim.yaw, aim.pitch);
      scopeHead.lookAt(aimed.lookX, aimed.lookY, aimed.lookZ);
    }
  };

  return { rootGroup, updateQasrMiraj };
}
// #endregion
