// ============================================================================
// MODULE: World / Models / Structures / Sela-Petra Builder
// DESIGN: Builds Sela-Petra (The Rose-Siq Canyon, Al-Khazneh Treasury & Ad Deir
//         Cliff Monastery) at (-915, -165) matching every domain collider,
//         terrain cutout, 4-segment winding Siq Canyon & turquoise falaj water
//         channels, Canyon Amphitheater Plaza, Ain Musa Oasis Spring & Archery
//         Targets, Al-Khazneh rock-cut Corinthian facade & Tholos Urn, Triclinium
//         Banquet Hall, Sealed Sovereign Betyl Vault, Switchback Cliff Stairs,
//         Ad Deir Cliff Monastery, Cliff-Rim Obelisk Watchtower with open hatch &
//         Horizon Spyglass, 3 Hydraulic Conduit Seals, chests, statues & flora (SRP).
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import * as THREE from 'three';
import {
  ARCHERY_TARGET_DIMENSIONS,
  SELA_APPROACH_WAYPOINTS,
  SELA_ARCHERY_TARGETS,
  SELA_CONDUIT_SEALS,
  SELA_LANTERN_PYLONS,
  SELA_PETRA_BEDS,
  SELA_PETRA_CHESTS,
  SELA_PETRA_DOORS,
  SELA_PETRA_LADDER,
  SELA_PETRA_POS,
  SELA_PETRA_STATUES,
  SELA_PETRA_TREES,
  SELA_SEAL_NOTCHES,
  SELA_SEAL_SOLUTION,
  SELA_SIQ_SEGMENTS,
  SELA_SUMMIT_TELESCOPE,
  SELA_TRAIL_CAIRNS,
  VIEW_DISTANCE,
  aimedTelescopeLookPoint,
  getSelaPetraSanctumPuzzleState,
  getTelescopeRuntimeAim,
  groundHeightAt,
  isSelaVaultUnlocked,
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
export interface ISelaPetraBuildResult {
  readonly rootGroup: THREE.Group;
  readonly updateSelaPetra: (
    elapsedTime: number,
    playerX: number,
    playerZ: number,
    openDoorIds?: ReadonlySet<string>,
    openedChestIds?: readonly string[]
  ) => void;
}

interface ISelaConduitSealVisual {
  readonly sealIndex: 0 | 1 | 2;
  readonly outerRing: THREE.Mesh;
  readonly innerRing: THREE.Mesh;
  readonly coreOrb: THREE.Mesh;
  readonly pipMeshes: THREE.Mesh[];
  lastNotch: number;
  spinImpulse: number;
}

interface ISelaChestVisual {
  readonly id: string;
  readonly lidPivot: THREE.Group;
  readonly lockMesh: THREE.Mesh;
  currentAngle: number;
}
// #endregion

// ======================== PROCEDURAL TEXTURES ======================== \\
// #region Procedural Textures
function createRoseSandstoneStrataTexture(disposables: THREE.Texture[]): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#b45e4e';
  c.fillRect(0, 0, size, size);

  const bands = [
    '#a65244',
    '#bc6855',
    '#c97b64',
    '#b15b4b',
    '#d0876f',
    '#ab5647',
    '#bf6e5a',
    '#9d4b3e',
  ];
  const rows = 20;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const y0 = r * rowH;
    c.fillStyle = bands[r % bands.length];
    c.beginPath();
    c.moveTo(0, y0);
    for (let x = 0; x <= size; x += 32) {
      const wave = Math.sin((x / size) * Math.PI * 2 + r * 0.85) * 1.6;
      c.lineTo(x, y0 + wave);
    }
    c.lineTo(size, y0 + rowH + 3);
    c.lineTo(0, y0 + rowH + 3);
    c.closePath();
    c.fill();

    // Subtle sedimentary vein highlight
    c.strokeStyle = 'rgba(246, 224, 200, 0.1)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(0, y0 + rowH * 0.5);
    c.bezierCurveTo(
      size * 0.33,
      y0 + rowH * 0.35,
      size * 0.66,
      y0 + rowH * 0.65,
      size,
      y0 + rowH * 0.5
    );
    c.stroke();
  }

  // Fine desert sandstone mineral grain & subtle fissures
  for (let i = 0; i < 220; i++) {
    const gx = (i * 73) % size;
    const gy = (i * 137) % size;
    c.fillStyle = i % 2 === 0 ? 'rgba(84, 34, 28, 0.12)' : 'rgba(248, 224, 198, 0.12)';
    c.fillRect(gx, gy, 2, 2);
  }
  c.strokeStyle = 'rgba(72, 26, 22, 0.11)';
  c.lineWidth = 1.0;
  for (let vx = 32; vx < size; vx += 64) {
    c.beginPath();
    c.moveTo(vx, 0);
    c.lineTo(vx + 4, size * 0.48);
    c.lineTo(vx - 3, size);
    c.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  disposables.push(tex);
  return tex;
}

function createTravertineAshlarTexture(disposables: THREE.Texture[]): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#e7ccb2';
  c.fillRect(0, 0, size, size);

  const rows = 8;
  const cols = 4;
  const rowH = size / rows;
  const colW = size / cols;
  for (let r = 0; r < rows; r++) {
    const xOff = (r % 2) * (colW * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x = col * colW + xOff;
      const y = r * rowH;
      const delta = ((r * 19 + col * 31) % 18) - 9;
      c.fillStyle = `rgb(${224 + delta}, ${188 + Math.floor(delta * 0.7)}, ${158 + Math.floor(delta * 0.6)})`;
      c.fillRect(x + 2, y + 2, colW - 4, rowH - 4);
      c.fillStyle = 'rgba(132, 74, 58, 0.22)';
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

function createNabataeanStarMosaicTexture(disposables: THREE.Texture[]): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const c = canvas.getContext('2d')!;
  const half = size * 0.5;
  c.fillStyle = '#d9b595';
  c.fillRect(0, 0, size, size);

  // Outer Concentric Sandstone & Turquoise Rings
  c.fillStyle = '#a3483b';
  c.beginPath();
  c.arc(half, half, 120, 0, Math.PI * 2);
  c.fill();

  c.fillStyle = '#e8d0b6';
  c.beginPath();
  c.arc(half, half, 102, 0, Math.PI * 2);
  c.fill();

  c.fillStyle = '#0f766e';
  c.beginPath();
  c.arc(half, half, 86, 0, Math.PI * 2);
  c.fill();

  // 8-Point Nabataean Rosette Star
  c.fillStyle = '#d9a441';
  for (let i = 0; i < 8; i++) {
    c.save();
    c.translate(half, half);
    c.rotate((i * Math.PI) / 4);
    c.beginPath();
    c.moveTo(0, -78);
    c.lineTo(14, -22);
    c.lineTo(0, 0);
    c.lineTo(-14, -22);
    c.closePath();
    c.fill();
    c.restore();
  }

  c.fillStyle = '#c25e48';
  c.beginPath();
  c.arc(half, half, 24, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#f59e0b';
  c.lineWidth = 4;
  c.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  disposables.push(tex);
  return tex;
}
// #endregion

// ======================== FLORA HELPER ======================== \\
// #region Flora Helper
function populateSelaPetraUndergrowth(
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
      roughness: 0.82,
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
// #region Build Sela-Petra
export function buildSelaPetraModel(ctx: IWorldModelBuildContext): ISelaPetraBuildResult {
  const {
    scene,
    isSoftwareGl,
    disposableGeometries,
    disposableMaterials,
    disposableTextures,
    animatedWaterMaterials,
    distanceCulledObjects,
    doorPivotHandles,
    lanternLights,
  } = ctx;

  const P = SELA_PETRA_POS;
  const rootGroup = new THREE.Group();
  rootGroup.name = 'sela-petra-sanctuary-complex';

  const trailGroup = new THREE.Group();
  trailGroup.name = 'SelaPetraCaravanTrail';
  scene.add(trailGroup);

  // Shared PBR Materials
  const sandstoneTex = createRoseSandstoneStrataTexture(disposableTextures);
  const ashlarTex = createTravertineAshlarTexture(disposableTextures);
  const mosaicTex = createNabataeanStarMosaicTexture(disposableTextures);

  sandstoneTex.anisotropy = 4;
  ashlarTex.anisotropy = 4;
  mosaicTex.anisotropy = 4;

  const roseCliffMat = new THREE.MeshStandardMaterial({
    map: sandstoneTex,
    color: 0xffffff,
    roughness: 0.84,
    metalness: 0.05,
  });
  const carvedRoseMat = new THREE.MeshStandardMaterial({
    map: ashlarTex,
    color: 0xffffff,
    roughness: 0.66,
    metalness: 0.08,
  });
  const warmOchreTrimMat = new THREE.MeshStandardMaterial({
    color: 0xd9a176,
    roughness: 0.54,
    metalness: 0.1,
  });
  const darkCanyonRockMat = new THREE.MeshStandardMaterial({
    color: 0x74342d,
    roughness: 0.88,
    metalness: 0.04,
  });
  const mosaicFloorMat = new THREE.MeshStandardMaterial({
    map: mosaicTex,
    color: 0xffffff,
    roughness: 0.38,
    metalness: 0.12,
  });
  const carvedCedarMat = new THREE.MeshStandardMaterial({
    color: 0x5c301c,
    roughness: 0.64,
    metalness: 0.08,
  });
  const gildedBronzeMat = new THREE.MeshStandardMaterial({
    color: 0xdfb14d,
    roughness: 0.3,
    metalness: 0.25,
  });
  const patinatedBronzeMat = new THREE.MeshStandardMaterial({
    color: 0x875d32,
    roughness: 0.42,
    metalness: 0.24,
  });
  const sculptedSandstoneStatueMat = new THREE.MeshStandardMaterial({
    color: 0xdfbaa0,
    roughness: 0.56,
    metalness: 0.14,
  });
  const crimsonSilkMat = new THREE.MeshStandardMaterial({
    color: 0xa62e29,
    roughness: 0.85,
    metalness: 0.04,
  });
  const amberFlameMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xf97316,
    emissiveIntensity: 1.45,
    roughness: 0.2,
    metalness: 0.18,
  });
  const turquoiseSealGlowMat = new THREE.MeshStandardMaterial({
    color: 0x5eead4,
    emissive: 0x14b8a6,
    emissiveIntensity: 1.5,
    roughness: 0.22,
    metalness: 0.2,
  });
  const turquoiseWaterMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0x14b8a6),
    roughness: 0.1,
    metalness: 0.08,
    clearcoat: isSoftwareGl ? 0 : 0.82,
    clearcoatRoughness: 0.12,
    transparent: true,
    opacity: 0.88,
    envMapIntensity: 1.0,
  });
  attachAnimatedWaterWaveShader(turquoiseWaterMat, 0.02, 0.05, animatedWaterMaterials);

  disposableMaterials.push(
    roseCliffMat,
    carvedRoseMat,
    warmOchreTrimMat,
    darkCanyonRockMat,
    mosaicFloorMat,
    carvedCedarMat,
    gildedBronzeMat,
    patinatedBronzeMat,
    sculptedSandstoneStatueMat,
    crimsonSilkMat,
    amberFlameMat,
    turquoiseSealGlowMat,
    turquoiseWaterMat
  );

  // Shared Reusable Geometries
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitCyl = new THREE.CylinderGeometry(0.5, 0.55, 1, 14);
  const coneGeo = new THREE.ConeGeometry(0.5, 1.0, 12);
  const sphereGeo = new THREE.SphereGeometry(0.5, 12, 10);
  const ringTorusGeo = new THREE.TorusGeometry(0.75, 0.08, 8, 24);
  const innerTorusGeo = new THREE.TorusGeometry(0.5, 0.06, 8, 20);
  const orbOctaGeo = new THREE.OctahedronGeometry(0.24, 0);
  const pipOctaGeo = new THREE.OctahedronGeometry(0.11, 0);
  const urnBulgeGeo = new THREE.SphereGeometry(0.65, 14, 12);
  disposableGeometries.push(
    unitBox,
    unitCyl,
    coneGeo,
    sphereGeo,
    ringTorusGeo,
    innerTorusGeo,
    orbOctaGeo,
    pipOctaGeo,
    urnBulgeGeo
  );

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

  const addCyl = (
    parent: THREE.Object3D,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    radius: number,
    height: number,
    shadow = true
  ): THREE.Mesh => {
    const m = new THREE.Mesh(unitCyl, mat);
    m.position.set(x, y, z);
    m.scale.set(radius * 2, height, radius * 2);
    m.castShadow = shadow && !isSoftwareGl;
    m.receiveShadow = shadow && !isSoftwareGl;
    parent.add(m);
    return m;
  };

  const addCorinthianColumn = (
    parent: THREE.Object3D,
    x: number,
    baseY: number,
    z: number,
    radius: number,
    height: number
  ) => {
    // Attic stepped plinth
    addBox(parent, warmOchreTrimMat, x, baseY + 0.25, z, radius * 2.55, 0.5, radius * 2.55);
    addBox(parent, carvedRoseMat, x, baseY + 0.62, z, radius * 2.2, 0.28, radius * 2.2);
    // Tall rose-sandstone fluted shaft
    const shaftH = height - 1.5;
    addCyl(parent, carvedRoseMat, x, baseY + 0.76 + shaftH * 0.5, z, radius, shaftH);
    // Nabataean Corinthian carved capital & abacus
    addCyl(parent, warmOchreTrimMat, x, baseY + height - 0.5, z, radius * 1.32, 0.58);
    addBox(parent, warmOchreTrimMat, x, baseY + height - 0.14, z, radius * 2.65, 0.28, radius * 2.65);
  };

  const addDoubleCedarDoor = (
    id: string,
    x: number,
    floorY: number,
    minZ: number,
    maxZ: number,
    doorH: number
  ) => {
    const span = maxZ - minZ;
    const leafW = span * 0.5;
    const leftPivot = new THREE.Group();
    leftPivot.position.set(x, floorY, minZ);
    const rightPivot = new THREE.Group();
    rightPivot.position.set(x, floorY, maxZ);

    const buildLeaf = (pivot: THREE.Group, sign: 1 | -1) => {
      const zOff = sign * (leafW * 0.5);
      addBox(pivot, carvedCedarMat, 0, doorH * 0.5, zOff, 0.26, doorH, leafW);
      addBox(pivot, gildedBronzeMat, 0, doorH * 0.5, zOff, 0.32, 0.22, leafW - 0.1);
      addBox(pivot, gildedBronzeMat, 0, doorH * 0.78, zOff, 0.32, 0.16, leafW * 0.78);
      addBox(pivot, gildedBronzeMat, 0, doorH * 0.22, zOff, 0.32, 0.16, leafW * 0.78);
      addBox(
        pivot,
        gildedBronzeMat,
        0,
        doorH * 0.5,
        sign * (leafW * 0.72),
        0.34,
        0.48,
        0.48,
        Math.PI * 0.25
      );
    };

    buildLeaf(leftPivot, 1);
    buildLeaf(rightPivot, -1);
    rootGroup.add(leftPivot, rightPivot);
    doorPivotHandles.push({ id, leftPivot, rightPivot, currentAngle: 0 });
  };

  // Dynamic Runtime Collections
  const sealVisuals: ISelaConduitSealVisual[] = [];
  const chestVisuals: ISelaChestVisual[] = [];

  // ==========================================================================
  // 1) WESTERN CARAVAN APPROACH CAIRNS & BAB AL-SIQ TRIUMPHAL GATEHOUSE
  // ==========================================================================
  for (const c of SELA_TRAIL_CAIRNS) {
    const gy = groundHeightAt(c.x, c.z);
    addBox(trailGroup, roseCliffMat, c.x, gy + 0.35, c.z, 1.35, 0.7, 1.35);
    addBox(trailGroup, carvedRoseMat, c.x, gy + 1.5, c.z, 0.65, 1.65, 0.65);
    addBox(trailGroup, warmOchreTrimMat, c.x, gy + 2.45, c.z, 0.92, 0.24, 0.92);
    addBox(trailGroup, amberFlameMat, c.x, gy + 2.8, c.z, 0.38, 0.42, 0.38, Math.PI * 0.25, false);
  }
  // Paved threshold apron entering Bab Al-Siq
  for (const wp of SELA_APPROACH_WAYPOINTS) {
    if (wp.x < -740) {
      addBox(trailGroup, carvedRoseMat, wp.x, wp.elevY - 0.14, wp.z, 5.5, 0.24, 4.6, 0.2, false);
    }
  }
  // Paved wide forecourt apron entering Bab Al-Siq (keeps guardian statues & pylons flush above grass)
  addBox(rootGroup, carvedRoseMat, P.siqEastX + 6.5, P.plazaY - 0.18, P.z, 15.0, 0.36, 17.6);

  // Bab Al-Siq Triumphal Gatehouse (x = -818, clear portal z=-169..-161, y=20..26.5)
  addBox(rootGroup, carvedRoseMat, P.siqEastX, P.plazaY + 6.1, -170.5, 2.35, 12.2, 3.05);
  addBox(rootGroup, carvedRoseMat, P.siqEastX, P.plazaY + 6.1, -159.5, 2.35, 12.2, 3.05);
  addBox(rootGroup, roseCliffMat, P.siqEastX, P.plazaY + 9.65, P.z, 2.05, 6.3, 14.0);
  // Decorative cornice & stepped Nabataean crowstep battlements atop Bab Al-Siq
  addBox(rootGroup, warmOchreTrimMat, P.siqEastX, P.plazaY + 6.75, P.z, 2.5, 0.45, 9.2);
  addBox(rootGroup, warmOchreTrimMat, P.siqEastX, P.plazaY + 12.95, P.z, 2.55, 0.42, 14.6);
  for (let bz = -170.5; bz <= -159.5; bz += 2.75) {
    addBox(rootGroup, carvedRoseMat, P.siqEastX, P.plazaY + 13.55, bz, 1.4, 0.8, 1.5);
    addBox(rootGroup, warmOchreTrimMat, P.siqEastX, P.plazaY + 14.1, bz, 0.85, 0.4, 0.9);
  }
  // Engaged front gatehouse pilasters & circular sculpted Nabataean sun rosette crest
  addCorinthianColumn(rootGroup, P.siqEastX + 1.15, P.plazaY, -168.9, 0.42, 6.4);
  addCorinthianColumn(rootGroup, P.siqEastX + 1.15, P.plazaY, -161.1, 0.42, 6.4);
  const gateDisc = new THREE.Mesh(unitCyl, warmOchreTrimMat);
  gateDisc.position.set(P.siqEastX + 1.06, P.plazaY + 9.5, P.z);
  gateDisc.rotation.z = Math.PI * 0.5;
  gateDisc.scale.set(2.4, 0.24, 2.4);
  rootGroup.add(gateDisc);
  const gateSunRing = new THREE.Mesh(ringTorusGeo, gildedBronzeMat);
  gateSunRing.position.set(P.siqEastX + 1.19, P.plazaY + 9.5, P.z);
  gateSunRing.rotation.y = Math.PI * 0.5;
  rootGroup.add(gateSunRing);
  const gateSunCore = new THREE.Mesh(orbOctaGeo, amberFlameMat);
  gateSunCore.position.set(P.siqEastX + 1.24, P.plazaY + 9.5, P.z);
  rootGroup.add(gateSunCore);

  // ==========================================================================
  // 2) THE SIQ — 4-SEGMENT WINDING GORGE, FALAJ WATER CHANNELS & ROCK BRIDGES
  // ==========================================================================
  for (const seg of SELA_SIQ_SEGMENTS) {
    // Winding canyon flagstone roadbed
    addBox(
      rootGroup,
      carvedRoseMat,
      seg.centerX,
      P.plazaY - 0.36,
      seg.centerZ,
      seg.length + 1.6,
      0.72,
      seg.halfW * 2.0 + 1.4,
      seg.yaw
    );

    const ux = (seg.endX - seg.startX) / seg.length;
    const uz = (seg.endZ - seg.startZ) / seg.length;
    const nx = -uz;
    const nz = ux;
    const wallOffset = seg.halfW + 1.25;
    const halfLen = seg.length * 0.5 + 1.1;
    const halfThick = 1.25;

    for (const side of [-1, 1] as const) {
      const wx = seg.centerX + nx * wallOffset * side;
      const wz = seg.centerZ + nz * wallOffset * side;
      // Pull Segment 0 cliff wall back slightly West of Bab Al-Siq (x=-818) so piers stay cleanly symmetrical
      const trimEast = seg.index === 0 ? 1.15 : 0.0;
      const wallCenterX = wx + ux * trimEast * 0.5;
      const wallCenterZ = wz + uz * trimEast * 0.5;
      const wallVisualLen = halfLen * 2.0 - trimEast;

      // Primary 1:1 collider canyon wall (minY: plazaY - 0.5, maxY: plazaY + 19.5)
      addBox(
        rootGroup,
        roseCliffMat,
        wallCenterX,
        P.plazaY + 9.5,
        wallCenterZ,
        wallVisualLen,
        20.0,
        halfThick * 2.0,
        seg.yaw
      );
      // Outer canyon rock shoulder backing kept cleanly West of Bab Al-Siq
      const backTrim = seg.index === 0 ? 2.4 : 0.0;
      const backWx = seg.centerX + ux * backTrim * 0.5 + nx * (wallOffset + 2.8) * side;
      const backWz = seg.centerZ + uz * backTrim * 0.5 + nz * (wallOffset + 2.8) * side;
      addBox(
        rootGroup,
        darkCanyonRockMat,
        backWx,
        P.plazaY + 10.6,
        backWz,
        halfLen * 2.1 - backTrim,
        22.5,
        3.6,
        seg.yaw
      );

      // Recessed Glowing Turquoise Falaj Aqueduct Water Channel tucked along inner wall base
      const chanOffset = seg.halfW - 0.25;
      const cx = seg.centerX + nx * chanOffset * side;
      const cz = seg.centerZ + nz * chanOffset * side;
      addBox(
        rootGroup,
        warmOchreTrimMat,
        cx,
        P.plazaY + 0.22,
        cz,
        seg.length + 0.6,
        0.44,
        0.65,
        seg.yaw
      );
      const waterOffset = seg.halfW - 0.2;
      const fwx = seg.centerX + nx * waterOffset * side;
      const fwz = seg.centerZ + nz * waterOffset * side;
      addBox(
        rootGroup,
        turquoiseWaterMat,
        fwx,
        P.plazaY + 0.45,
        fwz,
        seg.length + 0.5,
        0.08,
        0.34,
        seg.yaw,
        false
      );

      // Upper canyon rock overhang cornice (13-19m high, adds dramatic narrow-sky canyon shadows!)
      const ledgeOffset = seg.halfW + 0.55;
      const lx = seg.centerX + nx * ledgeOffset * side;
      const lz = seg.centerZ + nz * ledgeOffset * side;
      addBox(
        rootGroup,
        roseCliffMat,
        lx,
        P.plazaY + 16.4,
        lz,
        seg.length * 0.76,
        4.2,
        1.6,
        seg.yaw
      );
    }

    // Carved Nabataean Betyl Votive Shrine Niche in segments 1 & 3
    if (seg.index === 0 || seg.index === 2) {
      const nSide = seg.index === 0 ? -1 : 1;
      const vx = seg.centerX + nx * (seg.halfW + 0.05) * nSide;
      const vz = seg.centerZ + nz * (seg.halfW + 0.05) * nSide;
      addBox(rootGroup, warmOchreTrimMat, vx, P.plazaY + 2.2, vz, 2.2, 2.8, 0.35, seg.yaw);
      addBox(rootGroup, darkCanyonRockMat, vx, P.plazaY + 2.2, vz, 1.4, 2.0, 0.42, seg.yaw);
      addBox(rootGroup, gildedBronzeMat, vx, P.plazaY + 2.0, vz, 0.52, 1.1, 0.48, seg.yaw);
    }

    // Dramatic Natural Sandstone Canyon Arch Bridges overhead across segments 1 & 2 (high above headroom!)
    if (seg.index === 1 || seg.index === 2) {
      addBox(
        rootGroup,
        roseCliffMat,
        seg.centerX,
        P.plazaY + 15.8,
        seg.centerZ,
        4.2,
        3.4,
        seg.halfW * 2.0 + 3.2,
        seg.yaw
      );
      addBox(
        rootGroup,
        warmOchreTrimMat,
        seg.centerX,
        P.plazaY + 13.9,
        seg.centerZ,
        3.6,
        0.55,
        seg.halfW * 2.0 + 1.2,
        seg.yaw
      );
    }
  }

  // Smooth circular floor pavers at Siq bends so diagonal transitions are seamless
  for (const seg of SELA_SIQ_SEGMENTS) {
    addCyl(rootGroup, carvedRoseMat, seg.endX, P.plazaY - 0.35, seg.endZ, seg.halfW + 0.85, 0.7);
  }

  // ==========================================================================
  // 3) CENTRAL CANYON AMPHITHEATER PLAZA & SURROUNDING CLIFF WALLS
  // ==========================================================================
  // Main Plaza Flagstone Floor (x=-920..-886, z=-190..-140, y=20.0m)
  addBox(rootGroup, carvedRoseMat, -903.0, P.plazaY - 0.45, P.z, 34.8, 0.9, 50.8);
  // Inlaid Nabataean Sunburst Compass Medallion in Courtyard Center (disjoint +0.025m)
  const plazaMedallionGeo = new THREE.CylinderGeometry(8.8, 8.8, 0.05, 32);
  disposableGeometries.push(plazaMedallionGeo);
  const plazaMedallion = new THREE.Mesh(plazaMedallionGeo, mosaicFloorMat);
  plazaMedallion.position.set(-903.0, P.plazaY + 0.025, P.z);
  plazaMedallion.receiveShadow = !isSoftwareGl;
  rootGroup.add(plazaMedallion);

  // Bounding Amphitheater Cliff Walls matching colliders 1:1 + thick mountain backing
  // East-North (-886.6..-884.2, z=-191.5..-170.2)
  addBox(rootGroup, roseCliffMat, -885.4, P.plazaY + 9.75, -180.85, 2.4, 20.5, 21.3);
  addBox(rootGroup, darkCanyonRockMat, -882.2, P.plazaY + 11.0, -181.5, 4.2, 23.0, 22.0);
  // East-South (-886.6..-884.2, z=-159.8..-139.5)
  addBox(rootGroup, roseCliffMat, -885.4, P.plazaY + 9.75, -149.65, 2.4, 20.5, 20.3);
  addBox(rootGroup, darkCanyonRockMat, -882.2, P.plazaY + 11.0, -149.0, 4.2, 23.0, 21.0);
  // North-West (-921.5..-903.5, z=-191.8..-189.6)
  addBox(rootGroup, roseCliffMat, -912.5, P.plazaY + 10.75, -190.7, 18.0, 22.5, 2.2);
  addBox(rootGroup, darkCanyonRockMat, -913.0, P.plazaY + 11.8, -193.5, 19.0, 24.5, 3.6);
  // North-East (-896.5..-885.5, z=-191.8..-189.6)
  addBox(rootGroup, roseCliffMat, -891.0, P.plazaY + 9.75, -190.7, 11.0, 20.5, 2.2);
  addBox(rootGroup, darkCanyonRockMat, -890.5, P.plazaY + 10.8, -193.5, 12.0, 22.5, 3.6);

  // ==========================================================================
  // 4) AL-KHAZNEH ROCK-CUT FACADE, CORINTHIAN PORTICO, THOLOS & URN FINIAL
  // ==========================================================================
  // Stylobate Steps ascending x=-918 -> -921 (y=20.0 -> 20.6m) & Portico Landing (x=-922.2..-921)
  const stySteps = 4;
  for (let i = 0; i < stySteps; i++) {
    const sx = P.stylobateStartX - ((i + 0.5) / stySteps) * (P.stylobateStartX - P.stylobateEndX);
    const sy = P.plazaY + ((i + 1) / stySteps) * (P.hallFloorY - P.plazaY);
    addBox(rootGroup, warmOchreTrimMat, sx, P.plazaY + (sy - P.plazaY) * 0.5, P.z, 0.82, sy - P.plazaY, 18.0);
  }
  addBox(rootGroup, carvedRoseMat, -921.6, P.plazaY + 0.3, P.z, 1.3, 0.6, 18.4);

  // 6 Towering Fluted Corinthian Columns (matching sela-portico-col-1..6 1:1)
  const porticoColumnZs = [-176.2, -171.6, -167.8, -162.2, -158.4, -153.8];
  for (const cz of porticoColumnZs) {
    addCorinthianColumn(rootGroup, -920.5, P.hallFloorY, cz, 0.54, 10.5);
  }

  // Flanking Treasury Rock Cliff Wing Shoulders (z=-190..-180 & -150..-140, y=19.5..43.0)
  addBox(rootGroup, roseCliffMat, -922.1, P.plazaY + 11.25, -185.0, 3.8, 23.5, 10.0);
  addBox(rootGroup, roseCliffMat, -922.1, P.plazaY + 11.25, -145.0, 3.8, 23.5, 10.0);

  // Lower Classical Architrave, Carved Frieze & Triangular Gable Pediment (y=31.1..35.0)
  addBox(rootGroup, warmOchreTrimMat, -921.0, P.hallFloorY + 10.8, P.z, 2.7, 0.8, 26.8);
  addBox(rootGroup, carvedRoseMat, -921.2, P.hallFloorY + 11.7, P.z, 2.4, 1.1, 26.2);
  addBox(rootGroup, warmOchreTrimMat, -921.0, P.hallFloorY + 12.45, P.z, 2.8, 0.45, 27.2);
  // Central Triangular Pediment Gable Steps over Middle 4 Columns
  for (let p = 0; p < 5; p++) {
    const pw = 16.4 - p * 3.1;
    addBox(rootGroup, carvedRoseMat, -920.9, P.hallFloorY + 12.95 + p * 0.42, P.z, 2.1, 0.44, pw);
  }

  // Upper Broken Outer Pediments (North z=-174.5 & South z=-155.5) flanking the Central Tholos
  for (const [wingZ, tiltSign] of [
    [-174.5, 1],
    [-155.5, -1],
  ] as const) {
    addCorinthianColumn(rootGroup, -920.8, P.hallFloorY + 12.7, wingZ - 2.6, 0.36, 5.2);
    addCorinthianColumn(rootGroup, -920.8, P.hallFloorY + 12.7, wingZ + 2.6, 0.36, 5.2);
    addBox(rootGroup, carvedRoseMat, -921.8, P.hallFloorY + 15.3, wingZ, 1.4, 5.2, 6.2);
    const brokenEave = new THREE.Mesh(unitBox, warmOchreTrimMat);
    brokenEave.position.set(-920.9, P.hallFloorY + 18.2, wingZ);
    brokenEave.scale.set(2.3, 0.55, 6.8);
    brokenEave.rotation.x = tiltSign * 0.24;
    brokenEave.castShadow = !isSoftwareGl;
    rootGroup.add(brokenEave);
  }

  // Central Circular Tholos Pavilion & Iconic Nabataean Gilded Urn Finial (y=33.3..44.2m)
  const tholosBaseY = P.hallFloorY + 12.7;
  addCyl(rootGroup, warmOchreTrimMat, -921.1, tholosBaseY + 0.35, P.z, 3.1, 0.7);
  addCyl(rootGroup, carvedRoseMat, -921.1, tholosBaseY + 2.75, P.z, 1.85, 4.4);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    addCorinthianColumn(
      rootGroup,
      -921.1 + Math.cos(a) * 2.55,
      tholosBaseY + 0.7,
      P.z + Math.sin(a) * 2.55,
      0.28,
      4.4
    );
  }
  addCyl(rootGroup, warmOchreTrimMat, -921.1, tholosBaseY + 5.35, P.z, 3.3, 0.55);
  const tholosRoof = new THREE.Mesh(coneGeo, carvedRoseMat);
  tholosRoof.position.set(-921.1, tholosBaseY + 6.95, P.z);
  tholosRoof.scale.set(6.4, 2.7, 6.4);
  tholosRoof.castShadow = !isSoftwareGl;
  rootGroup.add(tholosRoof);

  // Nabataean Gilded Stone Urn Finial atop the Tholos Cone
  addCyl(rootGroup, warmOchreTrimMat, -921.1, tholosBaseY + 8.5, P.z, 0.45, 0.8);
  const urnBody = new THREE.Mesh(urnBulgeGeo, gildedBronzeMat);
  urnBody.position.set(-921.1, tholosBaseY + 9.35, P.z);
  urnBody.scale.set(1.15, 1.35, 1.15);
  rootGroup.add(urnBody);
  addCyl(rootGroup, gildedBronzeMat, -921.1, tholosBaseY + 10.3, P.z, 0.4, 0.55);

  // Massive Rose-Sandstone Cliff Mountain Massif encasing the Rock-Cut Treasury & Tomb Cavern!
  // Ensures zero hollow shell edges or roof gaps are ever exposed from Plaza, Siq, or Ad Deir Terrace
  addBox(rootGroup, roseCliffMat, -939.5, 37.8, P.z, 37.0, 12.6, 54.0); // Top mountain mass above roofs
  addBox(rootGroup, darkCanyonRockMat, -935.0, 44.8, P.z, 26.0, 3.6, 40.0); // High cliff crest
  addBox(rootGroup, roseCliffMat, -957.0, 29.0, P.z, 5.2, 22.0, 54.0); // Deep Western mountain backing
  addBox(rootGroup, roseCliffMat, -939.5, 29.0, -186.0, 36.0, 22.0, 11.5); // North cliff cheek massif
  addBox(rootGroup, roseCliffMat, -939.5, 29.0, -144.0, 36.0, 22.0, 11.5); // South cliff cheek massif

  // ==========================================================================
  // 5) ENTERABLE TRICLINIUM BANQUET HALL & SEALED BETYL TOMB VAULT
  // ==========================================================================
  const hallH = P.hallRoofY - P.hallFloorY;
  const hallMidY = P.hallFloorY + hallH * 0.5;
  const hallMidX = (P.hallMinX + P.hallMaxX) * 0.5;

  // Triclinium Floor + Mosaic Runner + Carved Ceilings & Perimeter Walls
  addBox(rootGroup, carvedRoseMat, hallMidX, P.hallFloorY - 0.3, P.z, 19.6, 0.6, 30.8);
  addBox(rootGroup, mosaicFloorMat, hallMidX, P.hallFloorY + 0.025, P.z, 16.0, 0.04, 6.2, 0, false);
  addBox(rootGroup, darkCanyonRockMat, hallMidX, P.hallRoofY + 0.35, P.z, 19.6, 0.7, 30.8);

  // Front Door Wall (x=-922.2, opening z=-167.2..-162.8, height 4.8m)
  addBox(rootGroup, carvedRoseMat, -922.2, hallMidY, -173.7, 0.8, hallH, 13.0);
  addBox(rootGroup, carvedRoseMat, -922.2, hallMidY, -156.3, 0.8, hallH, 13.0);
  addBox(rootGroup, warmOchreTrimMat, -922.2, P.hallFloorY + 7.5, P.z, 0.85, 5.4, 4.4);
  // North & South Triclinium Walls
  addBox(rootGroup, roseCliffMat, hallMidX, hallMidY, P.hallMinZ - 0.3, 19.8, hallH, 1.0);
  addBox(rootGroup, roseCliffMat, hallMidX, hallMidY, P.hallMaxZ + 0.3, 19.8, hallH, 1.0);

  // Swinging Al-Khazneh Treasury Double Doors (sela-treasury-door)
  addDoubleCedarDoor(SELA_PETRA_DOORS[0].id, -922.2, P.hallFloorY, -167.2, -162.8, 4.75);

  // 4 Carved Rock-Cut Triclinium Interior Columns
  for (const px of [-929.5, -936.5]) {
    for (const pz of [-172.5, -157.5]) {
      addCorinthianColumn(rootGroup, px, P.hallFloorY, pz, 0.56, hallH);
    }
  }

  // Hydraulic Seal Concord Clue Stele [1, 3, 2] mounted flush against Triclinium North Wall
  addBox(rootGroup, darkCanyonRockMat, -926.0, P.hallFloorY + 1.4, -179.4, 2.6, 2.8, 0.55);
  addBox(rootGroup, warmOchreTrimMat, -926.0, P.hallFloorY + 1.45, -179.08, 2.0, 2.0, 0.14);
  SELA_SEAL_SOLUTION.forEach((pips, row) => {
    const py = P.hallFloorY + 2.05 - row * 0.55;
    for (let c = 0; c < pips; c++) {
      addBox(
        rootGroup,
        turquoiseSealGlowMat,
        -926.55 + c * 0.46,
        py,
        -178.96,
        0.24,
        0.24,
        0.12,
        0,
        false
      );
    }
  });

  // Nabataean Triclinium Furnishings: Silk Divan Bed, Feast Table, Glowing Incense Altar
  const selaBed = SELA_PETRA_BEDS[0];
  addBox(rootGroup, carvedCedarMat, selaBed.x, selaBed.y + 0.34, selaBed.z, 2.4, 0.68, 1.7);
  addBox(rootGroup, crimsonSilkMat, selaBed.x, selaBed.y + 0.78, selaBed.z, 2.2, 0.24, 1.5);
  addBox(rootGroup, warmOchreTrimMat, selaBed.x - 0.75, selaBed.y + 0.96, selaBed.z, 0.52, 0.2, 1.3);

  addBox(rootGroup, carvedCedarMat, -933.0, P.hallFloorY + 0.42, -153.1, 3.1, 0.84, 1.7);
  addBox(rootGroup, gildedBronzeMat, -933.6, P.hallFloorY + 0.94, -153.1, 0.45, 0.22, 0.45);
  addBox(rootGroup, gildedBronzeMat, -932.3, P.hallFloorY + 0.92, -153.1, 0.55, 0.18, 0.55);

  addBox(rootGroup, warmOchreTrimMat, -933.0, P.hallFloorY + 0.68, -165.0, 1.5, 1.36, 1.5);
  addBox(rootGroup, gildedBronzeMat, -933.0, P.hallFloorY + 1.44, -165.0, 1.15, 0.2, 1.15);
  addBox(rootGroup, amberFlameMat, -933.0, P.hallFloorY + 1.72, -165.0, 0.42, 0.46, 0.42, Math.PI * 0.25, false);

  const hallLight = new THREE.PointLight(0xffb454, 2.2, 26, 1.4);
  hallLight.position.set(-931.5, P.hallFloorY + 6.5, P.z);
  rootGroup.add(hallLight);
  lanternLights.push(hallLight);

  // Vault Partition Wall & Sealed Betyl Monolith Gate (x = -941.0, opening z=-167.6..-162.4)
  const vH = P.vaultRoofY - P.vaultFloorY;
  const vMidY = P.vaultFloorY + vH * 0.5;
  const vMidX = (P.vaultMinX + P.vaultMaxX) * 0.5;
  addBox(rootGroup, carvedRoseMat, P.vaultGateX, vMidY, -173.8, 1.1, vH, 12.4);
  addBox(rootGroup, carvedRoseMat, P.vaultGateX, vMidY, -156.2, 1.1, vH, 12.4);
  addBox(rootGroup, warmOchreTrimMat, P.vaultGateX, P.vaultFloorY + 6.9, P.z, 1.15, 4.2, 5.2);

  // Sinking Nabataean Betyl Monolith Gate (syncs with isSelaVaultUnlocked())
  const vaultGateGroup = new THREE.Group();
  vaultGateGroup.position.set(P.vaultGateX, 0, P.z);
  addBox(vaultGateGroup, darkCanyonRockMat, 0, P.vaultFloorY + 4.0, 0, 0.7, 8.0, 5.1);
  addBox(vaultGateGroup, gildedBronzeMat, 0.36, P.vaultFloorY + 2.4, 0, 0.14, 3.8, 2.2);
  addBox(
    vaultGateGroup,
    turquoiseSealGlowMat,
    0.42,
    P.vaultFloorY + 2.6,
    0,
    0.16,
    1.1,
    1.1,
    Math.PI * 0.25,
    false
  );
  rootGroup.add(vaultGateGroup);

  // Sovereign Betyl Tomb Vault Chamber (x=-954..-941, z=-174..-156)
  addBox(rootGroup, mosaicFloorMat, vMidX, P.vaultFloorY + 0.025, P.z, 13.0, 0.05, 18.0, 0, false);
  addBox(rootGroup, darkCanyonRockMat, vMidX, P.vaultRoofY + 0.3, P.z, 13.6, 0.6, 18.6);
  addBox(rootGroup, roseCliffMat, P.vaultMinX - 0.2, vMidY, P.z, 1.2, vH, 19.2);
  addBox(rootGroup, roseCliffMat, vMidX, vMidY, P.vaultMinZ - 0.1, 13.0, vH, 1.0);
  addBox(rootGroup, roseCliffMat, vMidX, vMidY, P.vaultMaxZ + 0.1, 13.0, vH, 1.0);

  // Reused Sovereign Nabataean Guardian King Statue (ded_king_skelton.glb) on Tomb Plinth
  const kingPlinth = new THREE.Group();
  kingPlinth.position.set(-950.0, P.vaultFloorY, P.z);
  addBox(kingPlinth, warmOchreTrimMat, 0, 0.8, 0, 3.2, 1.6, 3.2);
  addBox(kingPlinth, gildedBronzeMat, 0, 1.72, 0, 2.7, 0.25, 2.7);
  rootGroup.add(kingPlinth);
  const mountKingStatue = (asset: IStatueModelAsset) => {
    const inst = createStatueModelInstance(asset, {
      scale: 2.25,
      castShadow: !isSoftwareGl,
      receiveShadow: !isSoftwareGl,
    });
    inst.position.set(0, 1.85, 0);
    inst.rotation.y = Math.PI * 0.5; // Face East toward the Tomb Gate
    kingPlinth.add(inst);
  };
  if (isStatueModelLoaded('ded_king_skelton')) {
    mountKingStatue(getLoadedStatueModel('ded_king_skelton'));
  } else {
    void loadStatueModel('ded_king_skelton')
      .then(mountKingStatue)
      .catch(() => undefined);
  }

  const vaultLight = new THREE.PointLight(0x2dd4bf, 1.9, 18, 1.5);
  vaultLight.position.set(-947.5, P.vaultFloorY + 5.8, P.z);
  rootGroup.add(vaultLight);
  lanternLights.push(vaultLight);

  // ==========================================================================
  // 6) SOUTH TERRACE: AIN MUSA OASIS SPRING, WATERFALL & ARCHERY TARGETS
  // ==========================================================================
  // Surrounding Oasis Flagstone Deck with exact cutout for springPoolMinX..MaxX (-896..-884), Z (-136..-125)
  addBox(rootGroup, carvedRoseMat, -907.0, P.plazaY - 0.45, -131.0, 22.0, 0.9, 18.0); // West archery deck
  addBox(rootGroup, carvedRoseMat, -882.0, P.plazaY - 0.45, -131.0, 4.0, 0.9, 18.0); // East spring rim
  addBox(rootGroup, carvedRoseMat, -890.0, P.plazaY - 0.45, -138.0, 12.0, 0.9, 4.0); // North rim
  addBox(rootGroup, carvedRoseMat, -890.0, P.plazaY - 0.45, -123.5, 12.0, 0.9, 3.0); // South rim
  // North Spring Stone Coping Curb (matches sela-spring-curb-north)
  addBox(rootGroup, warmOchreTrimMat, -890.0, P.plazaY + 0.24, -136.1, 12.0, 0.58, 0.6);

  // Ain Musa Oasis Pool Bed & Animated Turquoise Spring Water
  addBox(rootGroup, darkCanyonRockMat, -890.0, P.springPoolBedY - 0.3, -130.5, 12.6, 0.6, 11.6);
  const springGeo = new THREE.PlaneGeometry(12.0, 11.0, 14, 14);
  springGeo.rotateX(-Math.PI / 2);
  disposableGeometries.push(springGeo);
  const springMesh = new THREE.Mesh(springGeo, turquoiseWaterMat);
  springMesh.position.set(-890.0, P.springPoolWaterY, -130.5);
  springMesh.receiveShadow = !isSoftwareGl;
  rootGroup.add(springMesh);

  // Cliffside Ain Musa Waterfall Cascade pouring into South edge of Pool
  addBox(rootGroup, warmOchreTrimMat, -890.0, P.plazaY + 6.5, -122.0, 3.6, 13.0, 1.2);
  addBox(rootGroup, turquoiseWaterMat, -890.0, P.plazaY + 6.2, -122.75, 2.2, 12.4, 0.25, 0, false);

  // Bounding South Terrace Rose-Cliff Walls (matching sela-south-cliff-* 1:1)
  addBox(rootGroup, roseCliffMat, -919.1, P.plazaY + 8.75, -130.75, 2.2, 18.5, 19.5);
  addBox(rootGroup, roseCliffMat, -879.1, P.plazaY + 8.75, -130.75, 2.2, 18.5, 19.5);
  addBox(rootGroup, roseCliffMat, -899.0, P.plazaY + 8.75, -121.0, 42.0, 18.5, 2.4);

  // Reused South Terrace Archery Targets (Archery target.glb)
  const archeryHolders: THREE.Group[] = [];
  const mountTargets = (asset: IArcheryTargetModelAsset) => {
    for (let i = 0; i < SELA_ARCHERY_TARGETS.length; i++) {
      const holder = archeryHolders[i];
      if (!holder) continue;
      const inst = createArcheryTargetModelInstance(asset, {
        scale: ARCHERY_TARGET_DIMENSIONS.scale,
        castShadow: !isSoftwareGl,
        receiveShadow: !isSoftwareGl,
      });
      holder.add(inst);
    }
  };
  for (const tgt of SELA_ARCHERY_TARGETS) {
    const holder = new THREE.Group();
    holder.position.set(tgt.x, P.plazaY, tgt.z);
    holder.rotation.y = tgt.yaw;
    rootGroup.add(holder);
    archeryHolders.push(holder);
  }
  if (isArcheryTargetModelLoaded()) {
    mountTargets(getLoadedArcheryTargetModel());
  } else {
    void loadArcheryTargetModel()
      .then(mountTargets)
      .catch(() => undefined);
  }

  // ==========================================================================
  // 7) NORTH CLIFF SWITCHBACK STAIRS & AD DEIR HIGH MONASTERY + OBELISK WATCHTOWER
  // ==========================================================================
  // Stair Flight 1 (x=-903..-897, z=-190 -> -204, y=20 -> 28m)
  const s1Count = 16;
  const s1Run = P.stair1FootZ - P.stair1TopZ; // 14m
  for (let i = 0; i < s1Count; i++) {
    const sz = P.stair1FootZ - ((i + 0.5) / s1Count) * s1Run;
    const sy = P.plazaY + ((i + 0.5) / s1Count) * (P.midLandingY - P.plazaY);
    const subH = sy - (P.plazaY - 0.5);
    addBox(rootGroup, roseCliffMat, -900.0, P.plazaY - 0.5 + subH * 0.5, sz, 6.0, subH, s1Run / s1Count + 0.1);
    addBox(rootGroup, warmOchreTrimMat, -900.0, sy - 0.12, sz, 6.0, 0.24, s1Run / s1Count + 0.14);
  }
  // Flight 1 Cheek Balustrades matching sela-stair1-rail-w/e-1..4 1:1
  for (let seg = 0; seg < 4; seg++) {
    const zFoot = P.stair1FootZ - seg * 3.5;
    const zTop = zFoot - 3.5;
    const zMid = (zFoot + zTop) * 0.5;
    const yMid = P.plazaY + ((seg + 0.5) / 4) * (P.midLandingY - P.plazaY);
    addBox(rootGroup, carvedRoseMat, P.stair1MinX - 0.25, yMid + 0.85, zMid, 0.5, 1.9, 3.55);
    addBox(rootGroup, carvedRoseMat, P.stair1MaxX + 0.25, yMid + 0.85, zMid, 0.5, 1.9, 3.55);
  }

  // Mid-Cliff Overlook Landing (x=-904..-896, z=-210..-204, y=28.0m)
  addBox(rootGroup, roseCliffMat, -900.0, (P.plazaY + P.midLandingY) * 0.5 - 0.25, -207.0, 8.0, 8.5, 6.0);
  addBox(rootGroup, carvedRoseMat, -900.0, P.midLandingY - 0.2, -207.0, 8.2, 0.4, 6.2);
  addBox(rootGroup, warmOchreTrimMat, -900.0, P.midLandingY + 0.58, -210.25, 9.0, 1.35, 0.5);
  addBox(rootGroup, warmOchreTrimMat, P.midLandingMaxX + 0.25, P.midLandingY + 0.58, -207.0, 0.5, 1.35, 6.0);

  // Stair Flight 2 (x=-904 -> -918, z=-210..-204, y=28 -> 36m)
  const s2Count = 16;
  const s2Run = P.stair2StartX - P.stair2EndX; // 14m
  for (let i = 0; i < s2Count; i++) {
    const sx = P.stair2StartX - ((i + 0.5) / s2Count) * s2Run;
    const sy = P.midLandingY + ((i + 0.5) / s2Count) * (P.deirY - P.midLandingY);
    const subH = sy - (P.plazaY - 0.5);
    addBox(rootGroup, roseCliffMat, sx, P.plazaY - 0.5 + subH * 0.5, -207.0, s2Run / s2Count + 0.1, subH, 6.0);
    addBox(rootGroup, warmOchreTrimMat, sx, sy - 0.12, -207.0, s2Run / s2Count + 0.14, 0.24, 6.0);
  }
  for (let seg = 0; seg < 4; seg++) {
    const xStart = P.stair2StartX - seg * 3.5;
    const xEnd = xStart - 3.5;
    const xMid = (xStart + xEnd) * 0.5;
    const yMid = P.midLandingY + ((seg + 0.5) / 4) * (P.deirY - P.midLandingY);
    addBox(rootGroup, carvedRoseMat, xMid, yMid + 0.85, P.stair2MinZ - 0.25, 3.55, 1.9, 0.5);
    addBox(rootGroup, carvedRoseMat, xMid, yMid + 0.85, P.stair2MaxZ + 0.25, 3.55, 1.9, 0.5);
  }

  // Ad Deir High Cliff Rim Terrace (L-shape: deirMain + deirWestWing at y=36.0m)
  addBox(rootGroup, roseCliffMat, -917.0, P.deirY - 8.5, -224.5, 46.0, 17.0, 27.0);
  addBox(rootGroup, carvedRoseMat, -917.0, P.deirY - 0.35, -224.5, 46.2, 0.7, 27.2);
  addBox(rootGroup, roseCliffMat, -929.0, P.deirY - 8.5, -206.5, 22.0, 17.0, 9.0);
  addBox(rootGroup, carvedRoseMat, -929.0, P.deirY - 0.35, -206.5, 22.2, 0.7, 9.2);

  // Ad Deir Perimeter Balustrades matching sela-deir-rail-* 1:1
  addBox(rootGroup, warmOchreTrimMat, -906.0, P.deirY + 0.52, -211.25, 24.0, 1.2, 0.5);
  addBox(rootGroup, warmOchreTrimMat, -929.0, P.deirY + 0.52, -202.25, 22.0, 1.2, 0.5);
  addBox(rootGroup, warmOchreTrimMat, -894.25, P.deirY + 0.52, -224.5, 0.5, 1.2, 27.0);
  addBox(rootGroup, warmOchreTrimMat, -917.0, P.deirY + 0.52, -237.75, 46.0, 1.2, 0.5);
  addBox(rootGroup, warmOchreTrimMat, -939.75, P.deirY + 0.52, -220.0, 0.5, 1.2, 36.0);

  // Enterable Ad Deir Monastery Chapel (x=-936..-920, z=-234..-216, y=36.2..44.2m)
  const monH = P.monasteryRoofY - P.monasteryFloorY;
  const monMidY = P.monasteryFloorY + monH * 0.5;
  const monMidX = (P.monasteryMinX + P.monasteryMaxX) * 0.5;
  const monMidZ = (P.monasteryMinZ + P.monasteryMaxZ) * 0.5;

  addBox(rootGroup, mosaicFloorMat, monMidX, P.monasteryFloorY - 0.1, monMidZ, 16.0, 0.24, 18.0);
  addBox(rootGroup, carvedRoseMat, monMidX, P.monasteryRoofY - 0.3, monMidZ, 16.6, 0.6, 18.6);
  addBox(rootGroup, roseCliffMat, P.monasteryMinX + 0.35, monMidY, monMidZ, 0.7, monH, 18.0);
  // Stop North/South side walls cleanly behind East facade wall (x < monasteryMaxX - 0.72) to eliminate corner Z-fighting
  addBox(rootGroup, roseCliffMat, monMidX - 0.36, monMidY, P.monasteryMinZ + 0.35, 15.26, monH, 0.7);
  addBox(rootGroup, roseCliffMat, monMidX - 0.36, monMidY, P.monasteryMaxZ - 0.35, 15.26, monH, 0.7);
  addBox(rootGroup, carvedRoseMat, P.monasteryMaxX - 0.35, monMidY, -230.5, 0.7, monH, 7.0);
  addBox(rootGroup, carvedRoseMat, P.monasteryMaxX - 0.35, monMidY, -219.5, 0.7, monH, 7.0);
  addBox(rootGroup, warmOchreTrimMat, P.monasteryMaxX - 0.35, P.monasteryRoofY - 1.8, monMidZ, 0.75, 3.6, 4.0);

  // Carved Classical Doorway Pediment & Gilded Nabataean Betyl Emblem over Monastery Portal
  addBox(rootGroup, warmOchreTrimMat, P.monasteryMaxX + 0.08, P.monasteryFloorY + 4.75, monMidZ, 0.75, 0.45, 5.4);
  for (let gp = 0; gp < 3; gp++) {
    addBox(rootGroup, carvedRoseMat, P.monasteryMaxX + 0.06, P.monasteryFloorY + 5.18 + gp * 0.36, monMidZ, 0.65, 0.38, 4.6 - gp * 1.3);
  }
  addBox(rootGroup, gildedBronzeMat, P.monasteryMaxX + 0.14, P.monasteryFloorY + 6.75, monMidZ, 0.25, 0.95, 0.95, Math.PI * 0.25);

  // Engaged Monastery Front Columns & Broken Pediment Tholos Urn Crown atop Roof!
  for (const cz of [-232.6, -227.6, -222.4, -217.4]) {
    addCorinthianColumn(rootGroup, P.monasteryMaxX + 0.35, P.monasteryFloorY, cz, 0.42, monH);
  }
  addBox(rootGroup, warmOchreTrimMat, P.monasteryMaxX + 0.1, P.monasteryRoofY + 0.35, monMidZ, 1.8, 0.65, 18.4);
  // Roof Tholos Rotunda & Gilded Urn Pinnacle (visible for miles!)
  addCyl(rootGroup, warmOchreTrimMat, -922.5, P.monasteryRoofY + 2.2, monMidZ, 1.9, 4.4);
  const deirCone = new THREE.Mesh(coneGeo, carvedRoseMat);
  deirCone.position.set(-922.5, P.monasteryRoofY + 5.2, monMidZ);
  deirCone.scale.set(4.2, 2.2, 4.2);
  rootGroup.add(deirCone);
  const deirUrn = new THREE.Mesh(urnBulgeGeo, gildedBronzeMat);
  deirUrn.position.set(-922.5, P.monasteryRoofY + 6.75, monMidZ);
  deirUrn.scale.set(0.85, 1.0, 0.85);
  rootGroup.add(deirUrn);

  // Swinging Ad Deir Monastery Chapel Double Doors (sela-monastery-door)
  addDoubleCedarDoor(SELA_PETRA_DOORS[1].id, P.monasteryMaxX - 0.3, P.monasteryFloorY, -227.0, -223.0, 4.35);

  // Monastery Interior Stone Altar & Warm Sanctuary Light
  addBox(rootGroup, warmOchreTrimMat, -933.2, P.monasteryFloorY + 0.65, monMidZ, 1.8, 1.3, 3.2);
  addBox(rootGroup, gildedBronzeMat, -933.2, P.monasteryFloorY + 1.4, monMidZ, 0.9, 0.22, 0.9);
  addBox(rootGroup, amberFlameMat, -933.2, P.monasteryFloorY + 1.66, monMidZ, 0.38, 0.42, 0.38, Math.PI * 0.25, false);
  const monLight = new THREE.PointLight(0xffb454, 1.8, 22, 1.4);
  monLight.position.set(-927.5, P.monasteryFloorY + 5.5, monMidZ);
  rootGroup.add(monLight);
  lanternLights.push(monLight);

  // Cliff-Rim Obelisk Watchtower (x=-902, z=-230, y=36 -> 45.6m, Open South Ladder Hatch)
  const obH = P.obeliskDeckY - P.deirY;
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2 + Math.PI / 4;
    const px = P.obeliskX + Math.cos(ang) * 3.55;
    const pz = P.obeliskZ + Math.sin(ang) * 3.55;
    addCorinthianColumn(rootGroup, px, P.deirY, pz, 0.48, obH);
  }

  // Open-Hatch Circular Extruded Summit Watch Deck (y = 45.6m)
  const obShape = new THREE.Shape();
  const tr = P.obeliskRadius;
  const hatchHalfW = 1.25;
  const nStart = Math.PI * 0.5 - Math.asin(hatchHalfW / tr);
  const nEnd = Math.PI * 0.5 + Math.asin(hatchHalfW / tr);
  const nInnerZ = SELA_PETRA_LADDER.ladderZ - 1.0 - P.obeliskZ;
  obShape.absarc(0, 0, tr, nEnd, Math.PI * 2 + nStart, false);
  obShape.lineTo(hatchHalfW, nInnerZ);
  obShape.lineTo(-hatchHalfW, nInnerZ);
  obShape.closePath();
  const obDeckGeo = new THREE.ExtrudeGeometry(obShape, {
    depth: 0.44,
    bevelEnabled: false,
    curveSegments: 28,
  });
  obDeckGeo.rotateX(Math.PI / 2);
  disposableGeometries.push(obDeckGeo);
  const obDeckMesh = new THREE.Mesh(obDeckGeo, carvedRoseMat);
  obDeckMesh.position.set(P.obeliskX, P.obeliskDeckY, P.obeliskZ);
  obDeckMesh.receiveShadow = !isSoftwareGl;
  rootGroup.add(obDeckMesh);

  // Obelisk Deck Guardrails matching colliders 1:1
  addBox(rootGroup, warmOchreTrimMat, P.obeliskX, P.obeliskDeckY + 0.5, P.obeliskZ - 4.3, 8.8, 1.05, 0.4);
  addBox(rootGroup, warmOchreTrimMat, P.obeliskX - 4.3, P.obeliskDeckY + 0.5, P.obeliskZ, 0.4, 1.05, 8.8);
  addBox(rootGroup, warmOchreTrimMat, P.obeliskX + 4.3, P.obeliskDeckY + 0.5, P.obeliskZ, 0.4, 1.05, 8.8);
  addBox(rootGroup, warmOchreTrimMat, P.obeliskX - 2.95, P.obeliskDeckY + 0.5, P.obeliskZ + 4.3, 2.9, 1.05, 0.4);
  addBox(rootGroup, warmOchreTrimMat, P.obeliskX + 2.95, P.obeliskDeckY + 0.5, P.obeliskZ + 4.3, 2.9, 1.05, 0.4);

  // Twin Carved Nabataean Summit Obelisks on NW & NE parapet corners (clean sightlines for Spyglass)
  for (const oxOff of [-3.6, 3.6]) {
    addBox(rootGroup, carvedRoseMat, P.obeliskX + oxOff, P.obeliskDeckY + 2.4, P.obeliskZ - 3.6, 0.75, 4.8, 0.75);
    const spire = new THREE.Mesh(coneGeo, gildedBronzeMat);
    spire.position.set(P.obeliskX + oxOff, P.obeliskDeckY + 5.5, P.obeliskZ - 3.6);
    spire.scale.set(0.85, 1.4, 0.85);
    rootGroup.add(spire);
  }

  // Brass Climbable Ladder inside Obelisk Watchtower
  const ladHeight = SELA_PETRA_LADDER.maxY - SELA_PETRA_LADDER.minY + 0.5;
  for (const lxOff of [-0.36, 0.36]) {
    addBox(
      rootGroup,
      patinatedBronzeMat,
      SELA_PETRA_LADDER.ladderX + lxOff,
      SELA_PETRA_LADDER.minY + ladHeight * 0.5,
      SELA_PETRA_LADDER.ladderZ,
      0.1,
      ladHeight,
      0.1
    );
  }
  for (let ry = SELA_PETRA_LADDER.minY + 0.35; ry <= SELA_PETRA_LADDER.maxY + 0.35; ry += 0.42) {
    addBox(
      rootGroup,
      gildedBronzeMat,
      SELA_PETRA_LADDER.ladderX,
      ry,
      SELA_PETRA_LADDER.ladderZ,
      0.72,
      0.08,
      0.08
    );
  }

  // Summit Horizon Spyglass (SELA_SUMMIT_TELESCOPE)
  const scopeBase = new THREE.Group();
  scopeBase.position.set(
    SELA_SUMMIT_TELESCOPE.x,
    SELA_SUMMIT_TELESCOPE.y,
    SELA_SUMMIT_TELESCOPE.z
  );
  addBox(scopeBase, warmOchreTrimMat, 0, 0.45, 0, 1.25, 0.9, 1.25);
  addBox(scopeBase, gildedBronzeMat, 0, 1.0, 0, 1.38, 0.16, 1.38);
  const scopeForkGeo = new THREE.CylinderGeometry(0.14, 0.2, 1.3, 10);
  const scopeTubeGeo = new THREE.CylinderGeometry(0.22, 0.32, 3.0, 14);
  scopeTubeGeo.rotateX(Math.PI / 2);
  disposableGeometries.push(scopeForkGeo, scopeTubeGeo);
  const scopeFork = new THREE.Mesh(scopeForkGeo, patinatedBronzeMat);
  scopeFork.position.y = 1.62;
  scopeBase.add(scopeFork);
  const scopeHead = new THREE.Group();
  scopeHead.position.set(0, 2.25, 0);
  scopeHead.add(new THREE.Mesh(scopeTubeGeo, gildedBronzeMat));
  scopeBase.add(scopeHead);
  rootGroup.add(scopeBase);

  const defaultScopeView = telescopeViewFor(SELA_SUMMIT_TELESCOPE);
  scopeHead.lookAt(defaultScopeView.lookX, defaultScopeView.lookY, defaultScopeView.lookZ);

  // ==========================================================================
  // 8) REUSED STATUES, GLB FLORA, LANTERNS, HYDRAULIC SEALS & CHESTS
  // ==========================================================================
  for (const st of SELA_PETRA_STATUES) {
    const effigy = createStaticStatue({
      kind: st.kind,
      pose: { clip: 'idle', atSeconds: 0.45, blendSeconds: 0.01 },
      scale: st.scale,
      tintHex: 0xdfbaa0,
      weaponVisible: true,
      castShadow: !isSoftwareGl,
      receiveShadow: !isSoftwareGl,
    });
    effigy.skinnedMesh.material = sculptedSandstoneStatueMat;
    disposableGeometries.push(effigy.skinnedMesh.geometry);
    // Low stone pedestal grounded cleanly at st.y
    addBox(rootGroup, warmOchreTrimMat, st.x, st.y + 0.18, st.z, 1.5, 0.36, 1.5);
    const holder = new THREE.Group();
    holder.position.set(st.x, st.y + 0.36, st.z);
    holder.rotation.y = st.yaw;
    holder.add(effigy.group);
    rootGroup.add(holder);
  }

  buildInstancedFloraTreeBatch(
    ctx,
    rootGroup,
    SELA_PETRA_TREES.map((tr) => ({
      x: tr.x,
      y: tr.y,
      z: tr.z,
      scale: tr.scale,
      floraKey: tr.kind,
    }))
  );

  populateSelaPetraUndergrowth(ctx, rootGroup, 'forestfern', 1.08, [
    { x: -883.0, y: P.plazaY, z: -135.0, scale: 1.0, yaw: 0.5 },
    { x: -883.0, y: P.plazaY, z: -126.5, scale: 1.05, yaw: 2.0 },
    { x: -898.0, y: P.plazaY, z: -127.0, scale: 0.95, yaw: 1.4 },
    { x: -894.5, y: P.plazaY, z: -137.8, scale: 0.9, yaw: 2.7 },
  ]);
  populateSelaPetraUndergrowth(ctx, rootGroup, 'whiteflower', 0.95, [
    { x: -886.0, y: P.plazaY, z: -123.8, scale: 1.0, yaw: 0.9 },
    { x: -893.5, y: P.plazaY, z: -123.8, scale: 1.0, yaw: 2.2 },
    { x: -911.0, y: P.deirY, z: -234.5, scale: 0.95, yaw: 1.1 },
  ]);
  populateSelaPetraUndergrowth(ctx, rootGroup, 'cornflower', 0.98, [
    { x: -935.5, y: P.deirY, z: -206.5, scale: 1.0, yaw: 0.4 },
    { x: -924.5, y: P.deirY, z: -206.5, scale: 0.95, yaw: 1.7 },
  ]);

  // Rose-Stone Brass Torch Lantern Pylons
  for (const l of SELA_LANTERN_PYLONS) {
    addBox(rootGroup, carvedRoseMat, l.x, l.y + 0.85, l.z, 0.5, 1.7, 0.5);
    addBox(rootGroup, gildedBronzeMat, l.x, l.y + 1.8, l.z, 0.72, 0.2, 0.72);
    addBox(rootGroup, amberFlameMat, l.x, l.y + 2.08, l.z, 0.4, 0.42, 0.4, Math.PI * 0.25, false);
  }

  // 3 Interactive Hydraulic Conduit Seals (SELA_CONDUIT_SEALS)
  for (const seal of SELA_CONDUIT_SEALS) {
    addBox(rootGroup, warmOchreTrimMat, seal.x, seal.y + 0.78, seal.z, 1.25, 1.56, 1.25);
    addBox(rootGroup, gildedBronzeMat, seal.x, seal.y + 1.64, seal.z, 1.38, 0.16, 1.38);

    const outerRing = new THREE.Mesh(ringTorusGeo, gildedBronzeMat);
    outerRing.position.set(seal.x, seal.y + 2.52, seal.z);
    const innerRing = new THREE.Mesh(innerTorusGeo, patinatedBronzeMat);
    innerRing.position.set(seal.x, seal.y + 2.52, seal.z);
    const coreOrb = new THREE.Mesh(orbOctaGeo, turquoiseSealGlowMat);
    coreOrb.position.set(seal.x, seal.y + 2.52, seal.z);
    rootGroup.add(outerRing, innerRing, coreOrb);

    const pipMeshes: THREE.Mesh[] = [];
    for (let p = 0; p < SELA_SEAL_NOTCHES - 1; p++) {
      const pip = new THREE.Mesh(pipOctaGeo, patinatedBronzeMat);
      pip.position.set(seal.x - 0.36 + p * 0.36, seal.y + 1.86, seal.z + 0.65);
      rootGroup.add(pip);
      pipMeshes.push(pip);
    }

    sealVisuals.push({
      sealIndex: seal.sealIndex,
      outerRing,
      innerRing,
      coreOrb,
      pipMeshes,
      lastNotch: -1,
      spinImpulse: 0,
    });
  }

  // 3 Interactive Treasure Chests (SELA_PETRA_CHESTS)
  for (const ch of SELA_PETRA_CHESTS) {
    const chGroup = new THREE.Group();
    chGroup.position.set(ch.x, ch.y, ch.z);
    addBox(chGroup, carvedCedarMat, 0, 0.36, 0, 1.35, 0.72, 0.9);
    addBox(chGroup, gildedBronzeMat, 0, 0.36, 0, 1.4, 0.16, 0.94);
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.72, -0.45);
    addBox(lidPivot, carvedCedarMat, 0, 0.16, 0.45, 1.38, 0.32, 0.94);
    addBox(lidPivot, gildedBronzeMat, 0, 0.18, 0.45, 1.42, 0.34, 0.22);
    const lockMesh = addBox(chGroup, turquoiseSealGlowMat, 0, 0.68, 0.48, 0.22, 0.24, 0.12, 0, false);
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
    cx: -746.0,
    cz: -150.0,
    radius: 140.0,
    maxDist: VIEW_DISTANCE + 140.0,
  });

  // ==========================================================================
  // RUNTIME ANIMATION TICK
  // ==========================================================================
  const updateSelaPetra = (
    elapsedTime: number,
    _playerX: number,
    _playerZ: number,
    openDoorIds?: ReadonlySet<string>,
    openedChestIds?: readonly string[]
  ) => {
    const puzzle = getSelaPetraSanctumPuzzleState();
    const vaultOpen = isSelaVaultUnlocked();

    // Telescope Live Runtime Aim Tracking
    const activeAim = getTelescopeRuntimeAim();
    const isLooking = activeAim.id === SELA_SUMMIT_TELESCOPE.id;
    scopeBase.visible = !isLooking;
    if (isLooking) {
      const look = aimedTelescopeLookPoint(defaultScopeView, activeAim.yaw, activeAim.pitch);
      scopeHead.lookAt(look.lookX, look.lookY, look.lookZ);
    } else {
      scopeHead.lookAt(defaultScopeView.lookX, defaultScopeView.lookY, defaultScopeView.lookZ);
    }

    // Sinking Nabataean Betyl Monolith Gate inside Al-Khazneh
    const targetGateY = vaultOpen ? -8.4 : 0.0;
    vaultGateGroup.position.y += (targetGateY - vaultGateGroup.position.y) * 0.12;

    // 3 Hydraulic Conduit Seals
    for (const sv of sealVisuals) {
      const notch = puzzle.seals[sv.sealIndex];
      if (notch !== sv.lastNotch) {
        if (sv.lastNotch !== -1) sv.spinImpulse = 1.0;
        sv.lastNotch = notch;
        for (let p = 0; p < sv.pipMeshes.length; p++) {
          const lit = p < notch;
          sv.pipMeshes[p].material = lit ? turquoiseSealGlowMat : patinatedBronzeMat;
          sv.pipMeshes[p].scale.setScalar(lit ? 1.35 : 0.9);
        }
      }
      sv.spinImpulse *= 0.92;
      const targetRot = (notch * Math.PI) / 2;
      sv.outerRing.rotation.y = targetRot + sv.spinImpulse * 0.9;
      sv.innerRing.rotation.x = elapsedTime * 0.65 + notch * 0.8;
      sv.coreOrb.rotation.y = elapsedTime * 1.4;
      sv.coreOrb.position.y =
        SELA_CONDUIT_SEALS[sv.sealIndex].y + 2.52 + Math.sin(elapsedTime * 2.2 + sv.sealIndex) * 0.08;
    }

    // Treasure Chest Lids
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

  return { rootGroup, updateSelaPetra };
}
// #endregion
