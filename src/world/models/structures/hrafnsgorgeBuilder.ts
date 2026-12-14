// ============================================================================
// MODULE: World / Models / Structures / Hrafnsgorge Builder
// DESIGN: Builds Hrafnsgorge (Obsidian Basalt Sanctuary & Hanging Stave Hall) at (-410, -800)
//         matching every domain collider, terrain cutout, suspension bridge, stair, hatch,
//         crater lagoon, koi ponds, portals, archery targets, runestones, vault gate,
//         reused statues, and GLB flora 1:1 (SRP).
// SUMMARY: Renders the Basalt Pilgrim Way cairns, Porte Hrafn Gatehouse (reused dwarf-warrior
//          guardians), 36m Suspended Iron-Cedar Gorge Bridge over the emerald geothermal crater
//          lagoon, hexagonal Reynisfjara basalt column cliffs & twin waterfalls, Central Basalt
//          Citadel Plaza with Twin Geothermal Koi Ponds, Saga Clue Stele [2, 3, 1], Viking
//          Longbow Archery Range (reused Archery target.glb), enterable Borgund Dragon-Gable
//          Stave Great Hall with central stone hearth & timber dragon finials, North Switchback
//          Stair & Lagoon Pier, West Carved Obsidian Cliff Vault Sanctuary (reused warrior-monk
//          & ded_king_skelton.glb), East Hanging Cliffside Monastery Gallery, High Chasm
//          Timber Sky-Bridge, Raven Bell-Spire Watchtower & Horizon Spyglass, and GLB pines/ferns.
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import * as THREE from 'three';
import {
  ARCHERY_TARGET_DIMENSIONS,
  HRAFN_RUNESTONE_NOTCHES,
  HRAFN_RUNESTONE_SOLUTION,
  HRAFNSGORGE_ARCHERY_TARGETS,
  HRAFNSGORGE_BEDS,
  HRAFNSGORGE_BRAZIER_PYLONS,
  HRAFNSGORGE_CHESTS,
  HRAFNSGORGE_DOORS,
  HRAFNSGORGE_LADDER,
  HRAFNSGORGE_POS,
  HRAFNSGORGE_RUNESTONES,
  HRAFNSGORGE_STATUES,
  HRAFNSGORGE_SUMMIT_TELESCOPE,
  HRAFNSGORGE_TRAIL_CAIRNS,
  HRAFNSGORGE_TREES,
  VIEW_DISTANCE,
  aimedTelescopeLookPoint,
  getHrafnSanctumPuzzleState,
  getTelescopeRuntimeAim,
  groundHeightAt,
  hrafnsgorgeBridgeHeightAt,
  isHrafnVaultUnlocked,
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
export interface IHrafnsgorgeBuildResult {
  readonly rootGroup: THREE.Group;
  readonly updateHrafnsgorge: (
    elapsedTime: number,
    playerX: number,
    playerZ: number,
    openDoorIds?: ReadonlySet<string>,
    openedChestIds?: readonly string[]
  ) => void;
}

interface IHrafnRunestoneVisual {
  readonly stoneIndex: 0 | 1 | 2;
  readonly ringMesh: THREE.Mesh;
  readonly gemMesh: THREE.Mesh;
  readonly pipMeshes: THREE.Mesh[];
  lastNotch: number;
  spinImpulse: number;
}

interface IHrafnChestVisual {
  readonly id: string;
  readonly lidPivot: THREE.Group;
  readonly lockMesh: THREE.Mesh;
  currentAngle: number;
}
// #endregion

// ======================== PROCEDURAL TEXTURES ======================== \\
// #region Procedural Textures
function createBasaltColumnTexture(disposables: THREE.Texture[]): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#252a33';
  c.fillRect(0, 0, size, size);

  for (let i = 0; i < 16; i++) {
    const x = (i / 16) * size;
    const shade = 34 + ((i * 19) % 18);
    c.fillStyle = `rgb(${shade}, ${shade + 4}, ${shade + 11})`;
    c.fillRect(x + 1, 0, size / 16 - 2, size);
    c.fillStyle = 'rgba(12, 16, 22, 0.35)';
    c.fillRect(x, 0, 2, size);
  }
  for (let y = 0; y < size; y += 28) {
    c.fillStyle = 'rgba(20, 42, 46, 0.25)';
    c.fillRect(0, y, size, 3);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  disposables.push(tex);
  return tex;
}

function createBasaltPlazaTexture(disposables: THREE.Texture[]): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#313744';
  c.fillRect(0, 0, size, size);

  const step = 32;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const d = ((x * 11 + y * 23) % 14) - 7;
      const isTrim = (x / step + y / step) % 4 === 0;
      c.fillStyle = isTrim
        ? '#1f4e52'
        : `rgb(${64 + d}, ${70 + d}, ${82 + d})`;
      c.fillRect(x + 2, y + 2, step - 4, step - 4);
      if (isTrim) {
        c.fillStyle = '#5eead4';
        c.fillRect(x + 12, y + 12, 8, 8);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  disposables.push(tex);
  return tex;
}

function createTarredStaveTimberTexture(disposables: THREE.Texture[]): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#332018';
  c.fillRect(0, 0, size, size);

  const planks = 8;
  const w = size / planks;
  for (let i = 0; i < planks; i++) {
    const tone = ((i * 29) % 16) - 8;
    c.fillStyle = `rgb(${64 + tone}, ${40 + Math.floor(tone * 0.6)}, ${28 + Math.floor(tone * 0.4)})`;
    c.fillRect(i * w + 2, 0, w - 4, size);
    c.fillStyle = 'rgba(20, 10, 6, 0.45)';
    c.fillRect(i * w, 0, 2, size);
    for (let ry = 16; ry < size; ry += 64) {
      c.fillStyle = '#78716c';
      c.fillRect(i * w + w * 0.5 - 2, ry, 4, 4);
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

function createStaveShingleTexture(disposables: THREE.Texture[]): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#2b1b15';
  c.fillRect(0, 0, size, size);

  const rowH = 32;
  const colW = 32;
  for (let row = 0; row < size / rowH; row++) {
    const offX = row % 2 === 0 ? 0 : colW * 0.5;
    for (let col = -1; col <= size / colW; col++) {
      const shade = ((row * 17 + col * 31) % 14) - 7;
      c.fillStyle = `rgb(${56 + shade}, ${36 + shade}, ${29 + shade})`;
      c.beginPath();
      c.moveTo(offX + col * colW + 2, row * rowH);
      c.lineTo(offX + (col + 1) * colW - 2, row * rowH);
      c.lineTo(offX + col * colW + colW * 0.5, (row + 1) * rowH - 2);
      c.closePath();
      c.fill();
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

// ======================== REUSED GLB FLORA UNDERGROWTH ======================== \\
// #region Reused GLB Undergrowth
function populateHrafnUndergrowth(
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
export function buildHrafnsgorgeModel(
  ctx: IWorldModelBuildContext
): IHrafnsgorgeBuildResult {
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

  const P = HRAFNSGORGE_POS;
  const rootGroup = new THREE.Group();
  rootGroup.name = 'HrafnsgorgeSanctuaryRoot';
  scene.add(rootGroup);

  const trailGroup = new THREE.Group();
  trailGroup.name = 'HrafnsgorgePilgrimTrail';
  scene.add(trailGroup);

  // Materials
  const basaltTex = createBasaltColumnTexture(disposableTextures);
  const plazaTex = createBasaltPlazaTexture(disposableTextures);
  const plazaExtTex = createBasaltPlazaTexture(disposableTextures);
  plazaExtTex.repeat.set(0.26, 0.26);
  const staveTex = createTarredStaveTimberTexture(disposableTextures);
  const shingleTex = createStaveShingleTexture(disposableTextures);

  const basaltColMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: basaltTex,
    roughness: 0.86,
    metalness: 0.08,
  });
  const basaltSlabMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: plazaTex,
    roughness: 0.78,
    metalness: 0.08,
  });
  const basaltExtSlabMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: plazaExtTex,
    roughness: 0.78,
    metalness: 0.08,
  });
  const staveWoodMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: staveTex,
    roughness: 0.74,
    metalness: 0.06,
  });
  const shingleRoofMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: shingleTex,
    roughness: 0.8,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const crimsonTimberMat = new THREE.MeshStandardMaterial({
    color: 0x6f261e,
    roughness: 0.68,
    metalness: 0.06,
  });
  const forgedIronMat = new THREE.MeshStandardMaterial({
    color: 0x3b424e,
    roughness: 0.42,
    metalness: 0.36,
  });
  const vikingBronzeMat = new THREE.MeshStandardMaterial({
    color: 0xb6893b,
    roughness: 0.32,
    metalness: 0.34,
  });
  const hearthGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffedd5,
    emissive: 0xf97316,
    emissiveIntensity: 1.65,
    roughness: 0.25,
  });
  const runeGlowMat = new THREE.MeshStandardMaterial({
    color: 0x99f6e4,
    emissive: 0x14b8a6,
    emissiveIntensity: 1.45,
    roughness: 0.2,
  });
  const pipDimMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.5,
    metalness: 0.15,
  });
  const pipLitMat = new THREE.MeshStandardMaterial({
    color: 0x5eead4,
    emissive: 0x2dd4bf,
    emissiveIntensity: 1.8,
    roughness: 0.18,
  });
  const furBedMat = new THREE.MeshStandardMaterial({
    color: 0x5c4637,
    roughness: 0.9,
  });
  const linenMat = new THREE.MeshStandardMaterial({
    color: 0xe7dfd3,
    roughness: 0.82,
  });
  const emeraldWaterMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f9d94,
    emissive: 0x064e4b,
    emissiveIntensity: 0.44,
    roughness: 0.14,
    metalness: 0.14,
    transparent: true,
    opacity: 0.86,
  });
  attachAnimatedWaterWaveShader(emeraldWaterMat, 0.045, 2.3);
  animatedWaterMaterials.push(emeraldWaterMat);

  const waterfallMat = new THREE.MeshPhysicalMaterial({
    color: 0x99f6e4,
    emissive: 0x0d9488,
    emissiveIntensity: 0.72,
    roughness: 0.2,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
  });
  attachAnimatedWaterWaveShader(waterfallMat, 0.12, 3.8);
  animatedWaterMaterials.push(waterfallMat);

  disposableMaterials.push(
    basaltColMat,
    basaltSlabMat,
    basaltExtSlabMat,
    staveWoodMat,
    shingleRoofMat,
    crimsonTimberMat,
    forgedIronMat,
    vikingBronzeMat,
    hearthGlowMat,
    runeGlowMat,
    pipDimMat,
    pipLitMat,
    furBedMat,
    linenMat,
    emeraldWaterMat,
    waterfallMat
  );

  // Shared Primitives
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitHex = new THREE.CylinderGeometry(0.5, 0.5, 1, 6);
  const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 14);
  disposableGeometries.push(unitBox, unitHex, unitCyl);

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

  const addHex = (
    parent: THREE.Object3D,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    radius: number,
    height: number,
    rotY = 0,
    castShadow = !isSoftwareGl
  ): THREE.Mesh => {
    const m = new THREE.Mesh(unitHex, mat);
    m.position.set(x, y, z);
    m.scale.set(radius * 2, height, radius * 2);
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
    radius: number,
    height: number,
    castShadow = !isSoftwareGl
  ): THREE.Mesh => {
    const m = new THREE.Mesh(unitCyl, mat);
    m.position.set(x, y, z);
    m.scale.set(radius * 2, height, radius * 2);
    m.castShadow = castShadow;
    m.receiveShadow = !isSoftwareGl;
    parent.add(m);
    return m;
  };

  const addDragonGable = (
    parent: THREE.Object3D,
    cx: number,
    baseY: number,
    cz: number,
    widthX: number,
    heightY: number,
    lengthZ: number
  ): void => {
    const slopeAngle = Math.atan2(heightY, widthX * 0.5);
    const slopeLen = Math.hypot(widthX * 0.5, heightY);
    for (const side of [-1, 1]) {
      const m = new THREE.Mesh(unitBox, shingleRoofMat);
      m.position.set(cx + side * widthX * 0.25, baseY + heightY * 0.5, cz);
      m.scale.set(slopeLen + 0.55, 0.34, lengthZ + 0.8);
      m.rotation.z = -side * slopeAngle;
      m.castShadow = !isSoftwareGl;
      m.receiveShadow = !isSoftwareGl;
      parent.add(m);
    }
    // Gable front & back triangles approximated cleanly via ridge crest & stepped fascia
    addBox(parent, crimsonTimberMat, cx, baseY + heightY + 0.1, cz, 0.55, 0.55, lengthZ + 2.4);
    // Sweeping Carved Dragon-Prow Finials on South & North gables
    for (const dirZ of [-1, 1]) {
      const zProw = cz + dirZ * (lengthZ * 0.5 + 0.9);
      const neck = addBox(
        parent,
        crimsonTimberMat,
        cx,
        baseY + heightY + 0.75,
        zProw + dirZ * 0.45,
        0.34,
        1.5,
        0.55
      );
      neck.rotation.x = dirZ * 0.45;
      addBox(
        parent,
        vikingBronzeMat,
        cx,
        baseY + heightY + 1.45,
        zProw + dirZ * 0.9,
        0.4,
        0.45,
        0.95
      );
    }
  };

  // ==========================================================================
  // 1) BASALT PILGRIM WAY CAIRNS
  // ==========================================================================
  for (const c of HRAFNSGORGE_TRAIL_CAIRNS) {
    const cy = groundHeightAt(c.x, c.z);
    addHex(trailGroup, basaltColMat, c.x, cy + 0.9, c.z, 0.95, 1.8, 0.25);
    addHex(trailGroup, basaltColMat, c.x, cy + 2.1, c.z, 0.65, 1.0, 0.55);
    addBox(trailGroup, hearthGlowMat, c.x, cy + 2.8, c.z, 0.42, 0.42, 0.42, Math.PI * 0.25, false);
  }

  // ==========================================================================
  // 2) GEOTHERMAL EMERALD CRATER LAGOON, REYNISFJARA BASALT ORGAN PIPES & WATERFALLS
  // ==========================================================================
  const lagoonGeo = new THREE.CircleGeometry(49.5, 42);
  lagoonGeo.rotateX(-Math.PI / 2);
  lagoonGeo.scale(1.0, 1.0, 46.0 / 48.0);
  disposableGeometries.push(lagoonGeo);
  const lagoonMesh = new THREE.Mesh(lagoonGeo, emeraldWaterMat);
  lagoonMesh.position.set(P.craterCenterX, P.craterWaterY, P.craterCenterZ);
  rootGroup.add(lagoonMesh);

  // Clustered Hexagonal Basalt Cliff Organ-Pipe Formations ringing the gorge walls
  for (let i = 0; i < 44; i++) {
    const ang = (i / 44) * Math.PI * 2;
    for (let step = 0; step < 3; step++) {
      const rIn = 46.5 + step * 3.8;
      const px = P.craterCenterX + Math.cos(ang + step * 0.04) * rIn;
      const pz = P.craterCenterZ + Math.sin(ang + step * 0.04) * (rIn * 0.96);

      // Keep clear of South Bridge approach, Citadel Plaza, Vault Crypt, Hanging Gallery, Sky-Bridge, Overlook, Lagoon Pier & Waterfalls
      if (pz > -756.0 && Math.abs(px - P.x) < 18.0) continue;
      if (px >= P.plazaMinX - 3.5 && px <= P.plazaMaxX + 3.5 && pz >= P.plazaMinZ - 3.5 && pz <= P.plazaMaxZ + 3.5) continue;
      if (px >= P.vaultMinX - 3.5 && px <= P.westBridgeMaxX + 2.5 && pz >= P.vaultMinZ - 3.5 && pz <= P.vaultMaxZ + 3.5) continue;
      if (px >= P.eastStairMinX - 2.0 && px <= P.galleryMaxX + 4.5 && pz >= P.galleryMinZ - 4.0 && pz <= P.galleryMaxZ + 4.0) continue;
      if (Math.hypot(px - P.spireX, pz - P.spireZ) <= P.spireRadius + 4.0) continue;
      if (px >= P.overlookMinX - 4.0 && px <= P.galleryMinX + 2.5 && pz >= P.overlookMinZ - 4.5 && pz <= P.skyBridgeMaxZ + 3.0) continue;
      if (px >= P.pierMinX - 3.0 && px <= P.midLandingMaxX + 3.0 && pz >= P.pierMinZ - 3.0 && pz <= P.northLandingMaxZ + 2.5) continue;
      if (pz < -846.0 && (Math.abs(px - (-427.0)) < 7.0 || Math.abs(px - (-393.0)) < 7.0)) continue;

      const colH = 14.0 + step * 8.5 + ((i * 13 + step * 7) % 11);
      addHex(rootGroup, basaltColMat, px, P.craterBedY + colH * 0.5, pz, 2.3 - step * 0.25, colH, ang);
    }
  }

  // Twin Roaring Glacial Cliff Waterfalls on North Canyon Face
  for (const wfX of [-427.0, -393.0]) {
    addBox(rootGroup, basaltColMat, wfX, 34.0, -854.5, 9.0, 32.0, 4.0);
    const fallGeo = new THREE.PlaneGeometry(5.6, 30.5, 4, 10);
    disposableGeometries.push(fallGeo);
    const fallMesh = new THREE.Mesh(fallGeo, waterfallMat);
    fallMesh.position.set(wfX, P.craterWaterY + 14.8, -851.8);
    fallMesh.rotation.x = 0.08;
    rootGroup.add(fallMesh);

    // Foaming plunge pool splash ring
    addCyl(rootGroup, waterfallMat, wfX, P.craterWaterY + 0.14, -849.5, 4.4, 0.28, false);
  }

  // ==========================================================================
  // 3) FORECOURT, PORTE HRAFN GATEHOUSE & 36m SUSPENDED IRON-CEDAR BRIDGE
  // ==========================================================================
  addBox(rootGroup, basaltSlabMat, P.x, P.forecourtY - 0.75, -727.0, 24.0, 1.5, 14.0);

  // Twin Monumental Basalt Gate Towers (matching hrafn-gate-pylon-west/east colliders)
  for (const gx of [-417.25, -402.75]) {
    addBox(rootGroup, basaltColMat, gx, P.forecourtY + 6.8, P.gatehouseZ, 8.5, 13.6, 6.0);
    addHex(rootGroup, basaltColMat, gx - 2.4, P.forecourtY + 7.5, P.gatehouseZ + 2.6, 1.8, 15.0, 0.3);
    addHex(rootGroup, basaltColMat, gx + 2.4, P.forecourtY + 7.5, P.gatehouseZ + 2.6, 1.8, 15.0, 0.3);
    addDragonGable(rootGroup, gx, P.forecourtY + 13.6, P.gatehouseZ, 8.8, 4.2, 6.4);
  }
  // Soaring Overhead Portal Lintel above Gate Door (minY=33.3 -> 4.9m open clearance)
  addBox(rootGroup, basaltColMat, P.x, P.forecourtY + 6.3, P.gatehouseZ, 6.4, 2.8, 4.8);
  addBox(rootGroup, forgedIronMat, P.x, P.forecourtY + 6.2, P.gatehouseZ + 2.44, 3.6, 1.85, 0.22);
  addBox(rootGroup, crimsonTimberMat, P.x, P.forecourtY + 6.2, P.gatehouseZ + 2.52, 3.1, 1.45, 0.16);
  for (const rOff of [-0.95, 0.0, 0.95]) {
    addBox(rootGroup, runeGlowMat, P.x + rOff, P.forecourtY + 6.2, P.gatehouseZ + 2.62, 0.22, 1.05, 0.08, 0, false);
  }
  addBox(rootGroup, forgedIronMat, P.x, P.forecourtY + 6.2, P.gatehouseZ + 2.62, 2.6, 0.16, 0.1, 0, false);

  // Swinging Porte Hrafn Gate Door (hrafn-gorge-gate-door)
  {
    const gDoor = HRAFNSGORGE_DOORS[0];
    const leftPivot = new THREE.Group();
    leftPivot.position.set(-412.95, gDoor.y, gDoor.z);
    const rightPivot = new THREE.Group();
    rightPivot.position.set(-407.05, gDoor.y, gDoor.z);
    addBox(leftPivot, staveWoodMat, 1.45, 2.45, 0, 2.9, 4.9, 0.32);
    addBox(leftPivot, forgedIronMat, 1.45, 2.45, 0, 2.92, 0.3, 0.36);
    addBox(rightPivot, staveWoodMat, -1.45, 2.45, 0, 2.9, 4.9, 0.32);
    addBox(rightPivot, forgedIronMat, -1.45, 2.45, 0, 2.92, 0.3, 0.36);
    rootGroup.add(leftPivot, rightPivot);
    doorPivotHandles.push({ id: gDoor.id, leftPivot, rightPivot, currentAngle: 0 });
  }

  // Suspended Iron-Cedar Gorge Bridge Deck Planks, Catenary Suspension Cables & Parapets
  const bridgeSegs = 28;
  const bridgeLen = P.bridgeStartZ - P.bridgeEndZ; // 36m
  for (let i = 0; i < bridgeSegs; i++) {
    const zA = P.bridgeStartZ - (i / bridgeSegs) * bridgeLen;
    const zB = P.bridgeStartZ - ((i + 1) / bridgeSegs) * bridgeLen;
    const zMid = (zA + zB) * 0.5;
    const yA = hrafnsgorgeBridgeHeightAt(zA) ?? P.forecourtY;
    const yB = hrafnsgorgeBridgeHeightAt(zB) ?? P.plazaY;
    const pitch = Math.atan2(yB - yA, zA - zB);
    const plankLen = Math.hypot(zA - zB, yB - yA) + 0.08;
    const plank = addBox(
      rootGroup,
      staveWoodMat,
      P.x,
      (yA + yB) * 0.5 - 0.16,
      zMid,
      P.bridgeHalfW * 2,
      0.32,
      plankLen
    );
    plank.rotation.x = -pitch;

    // Iron-Timber Suspension Posts + Catenary Cable Hangers
    if (i % 3 === 0 || i === bridgeSegs - 1) {
      const yDeck = (yA + yB) * 0.5;
      const tNorm = (P.bridgeStartZ - zMid) / bridgeLen;
      const cableY = P.forecourtY + 6.5 - Math.sin(Math.PI * tNorm) * 4.1 + tNorm * 1.6;
      for (const side of [-1, 1]) {
        const px = P.x + side * (P.bridgeHalfW + 0.32);
        addBox(rootGroup, staveWoodMat, px, yDeck + 0.65, zMid, 0.42, 1.5, 0.42);
        addBox(
          rootGroup,
          forgedIronMat,
          px,
          (yDeck + cableY) * 0.5,
          zMid,
          0.1,
          Math.max(0.2, cableY - yDeck),
          0.1
        );
      }
    }
  }
  // Catenary Cable Segments & Side Handrails matching hrafn-bridge-rail-west/east
  for (let i = 0; i < 12; i++) {
    const zA = P.bridgeStartZ - (i / 12) * bridgeLen;
    const zB = P.bridgeStartZ - ((i + 1) / 12) * bridgeLen;
    const zMid = (zA + zB) * 0.5;
    const tA = (P.bridgeStartZ - zA) / bridgeLen;
    const tB = (P.bridgeStartZ - zB) / bridgeLen;
    const yDeckA = hrafnsgorgeBridgeHeightAt(zA) ?? P.forecourtY;
    const yDeckB = hrafnsgorgeBridgeHeightAt(zB) ?? P.plazaY;
    const cY_A = P.forecourtY + 6.5 - Math.sin(Math.PI * tA) * 4.1 + tA * 1.6;
    const cY_B = P.forecourtY + 6.5 - Math.sin(Math.PI * tB) * 4.1 + tB * 1.6;

    for (const side of [-1, 1]) {
      const rx = P.x + side * (P.bridgeHalfW + 0.32);
      const rail = addBox(
        rootGroup,
        crimsonTimberMat,
        rx,
        (yDeckA + yDeckB) * 0.5 + 1.15,
        zMid,
        0.55,
        0.35,
        Math.hypot(zA - zB, yDeckB - yDeckA) + 0.15
      );
      rail.rotation.x = -Math.atan2(yDeckB - yDeckA, zA - zB);

      const cable = addBox(
        rootGroup,
        forgedIronMat,
        rx,
        (cY_A + cY_B) * 0.5,
        zMid,
        0.16,
        0.16,
        Math.hypot(zA - zB, cY_B - cY_A) + 0.15
      );
      cable.rotation.x = -Math.atan2(cY_B - cY_A, zA - zB);
    }
  }
  // Bridge North & South Suspension Stone Pylons
  for (const pz of [P.bridgeStartZ - 0.5, P.bridgeEndZ + 0.5]) {
    const base = pz > -750 ? P.forecourtY : P.plazaY;
    for (const side of [-1, 1]) {
      addHex(rootGroup, basaltColMat, P.x + side * (P.bridgeHalfW + 0.6), base + 4.2, pz, 1.35, 8.8);
    }
  }

  // ==========================================================================
  // 4) CENTRAL BASALT ISLAND PLAZA, KOI BASINS, CLUE STELE & ARCHERY RANGE
  // ==========================================================================
  // Plaza Deck Slab with Open Cutouts for Twin Geothermal Koi Basins
  const plazaShape = new THREE.Shape();
  plazaShape.moveTo(P.plazaMinX, P.plazaMinZ);
  plazaShape.lineTo(P.plazaMaxX, P.plazaMinZ);
  plazaShape.lineTo(P.plazaMaxX, P.plazaMaxZ);
  plazaShape.lineTo(P.plazaMinX, P.plazaMaxZ);
  plazaShape.closePath();
  for (const [px, pz] of [
    [P.westPondX, P.westPondZ],
    [P.eastPondX, P.eastPondZ],
  ] as const) {
    const hole = new THREE.Path();
    hole.absarc(px, pz, P.pondR, 0, Math.PI * 2, true);
    plazaShape.holes.push(hole);
  }
  const plazaGeo = new THREE.ExtrudeGeometry(plazaShape, {
    depth: 2.0,
    bevelEnabled: false,
    curveSegments: 32,
  });
  plazaGeo.rotateX(Math.PI / 2);
  disposableGeometries.push(plazaGeo);
  const plazaMesh = new THREE.Mesh(plazaGeo, basaltExtSlabMat);
  plazaMesh.position.set(0, P.plazaY, 0);
  plazaMesh.receiveShadow = !isSoftwareGl;
  rootGroup.add(plazaMesh);

  // Basalt Cliff Skirt & Clustered Organ-Pipe Sea-Stack Supporting Central Island down to Lagoon Bed (14m)
  addBox(
    rootGroup,
    basaltColMat,
    P.x,
    (P.craterBedY + P.plazaY - 2.0) * 0.5,
    (P.plazaMinZ + P.plazaMaxZ) * 0.5,
    P.plazaMaxX - P.plazaMinX - 1.2,
    P.plazaY - 2.0 - P.craterBedY,
    P.plazaMaxZ - P.plazaMinZ - 1.2
  );
  for (let i = 0; i < 20; i++) {
    const ang = (i / 20) * Math.PI * 2;
    const rx = P.x + Math.cos(ang) * 29.0;
    const rz = -794.0 + Math.sin(ang) * 25.0;
    const hCol = 15.0 + ((i * 7) % 5);
    addHex(rootGroup, basaltColMat, rx, P.craterBedY + hCol * 0.5, rz, 2.2, hCol, ang);
  }

  // Twin Geothermal Koi Basins (hrafn-west-geothermal-pond & hrafn-east-geothermal-pond)
  const pondBedGeo = new THREE.CylinderGeometry(P.pondR + 0.15, P.pondR + 0.15, 0.25, 28);
  const pondRimGeo = new THREE.TorusGeometry(P.pondR + 0.18, 0.34, 8, 28);
  pondRimGeo.rotateX(Math.PI / 2);
  const pondWaterGeo = new THREE.CircleGeometry(P.pondR + 0.04, 28);
  pondWaterGeo.rotateX(-Math.PI / 2);
  const pondWallGeo = new THREE.CylinderGeometry(
    P.pondR + 0.08,
    P.pondR + 0.08,
    P.plazaY - P.pondBedY,
    28,
    1,
    true
  );
  disposableGeometries.push(pondBedGeo, pondRimGeo, pondWaterGeo, pondWallGeo);
  const pondWallMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: basaltTex,
    side: THREE.BackSide,
    roughness: 0.72,
  });
  disposableMaterials.push(pondWallMat);

  for (const [px, pz] of [
    [P.westPondX, P.westPondZ],
    [P.eastPondX, P.eastPondZ],
  ] as const) {
    const bed = new THREE.Mesh(pondBedGeo, basaltColMat);
    bed.position.set(px, P.pondBedY, pz);
    const rim = new THREE.Mesh(pondRimGeo, basaltColMat);
    rim.position.set(px, P.plazaY + 0.16, pz);
    const wall = new THREE.Mesh(pondWallGeo, pondWallMat);
    wall.position.set(px, (P.plazaY + P.pondBedY) * 0.5, pz);
    const water = new THREE.Mesh(pondWaterGeo, emeraldWaterMat);
    water.position.set(px, P.pondWaterY, pz);
    rootGroup.add(bed, rim, wall, water);
  }

  // Plaza Outer Parapets (matching hrafn-plaza-* colliders 1:1)
  addBox(rootGroup, basaltColMat, (P.plazaMinX + P.x - P.bridgeHalfW) * 0.5, P.plazaY + 0.625, P.plazaMaxZ + 0.1, (P.x - P.bridgeHalfW) - P.plazaMinX, 1.25, 0.9);
  addBox(rootGroup, basaltColMat, (P.plazaMaxX + P.x + P.bridgeHalfW) * 0.5, P.plazaY + 0.625, P.plazaMaxZ + 0.1, P.plazaMaxX - (P.x + P.bridgeHalfW), 1.25, 0.9);
  addBox(rootGroup, basaltColMat, P.plazaMinX - 0.1, P.plazaY + 0.625, (P.westBridgeMaxZ + P.plazaMaxZ) * 0.5, 0.9, 1.25, P.plazaMaxZ - P.westBridgeMaxZ);
  addBox(rootGroup, basaltColMat, P.plazaMinX - 0.1, P.plazaY + 0.625, (P.plazaMinZ + P.westBridgeMinZ) * 0.5, 0.9, 1.25, P.westBridgeMinZ - P.plazaMinZ);
  addBox(rootGroup, basaltColMat, P.plazaMaxX + 0.1, P.plazaY + 0.625, (P.eastStairMaxZ + P.plazaMaxZ) * 0.5, 0.9, 1.25, P.plazaMaxZ - P.eastStairMaxZ);
  addBox(rootGroup, basaltColMat, P.plazaMaxX + 0.1, P.plazaY + 0.625, (P.plazaMinZ + P.eastStairMinZ) * 0.5, 0.9, 1.25, P.eastStairMinZ - P.plazaMinZ);
  addBox(rootGroup, basaltColMat, (P.plazaMinX + P.hallMinX) * 0.5, P.plazaY + 0.625, P.plazaMinZ - 0.1, P.hallMinX - P.plazaMinX, 1.25, 0.9);
  addBox(rootGroup, basaltColMat, (P.hallMaxX + P.plazaMaxX) * 0.5, P.plazaY + 0.625, P.plazaMinZ - 0.1, P.plazaMaxX - P.hallMaxX, 1.25, 0.9);

  // Saga Rune Clue Stele showing [2, 3, 1] solution facing South & East toward Plaza entrance
  addBox(rootGroup, basaltColMat, -417.0, P.plazaY + 1.75, -788.0, 2.2, 3.5, 1.5);
  addBox(rootGroup, forgedIronMat, -417.0, P.plazaY + 3.55, -788.0, 2.4, 0.28, 1.7);
  addCyl(rootGroup, vikingBronzeMat, -417.0, P.plazaY + 3.85, -788.0, 0.45, 0.4);
  for (let col = 0; col < 3; col++) {
    const cx = -417.55 + col * 0.55;
    const cz = -788.45 + col * 0.45;
    const pips = HRAFN_RUNESTONE_SOLUTION[col];
    for (let k = 0; k < pips; k++) {
      addBox(rootGroup, runeGlowMat, -415.84, P.plazaY + 1.2 + k * 0.42, cz, 0.12, 0.24, 0.24, 0, false);
      addBox(rootGroup, runeGlowMat, cx, P.plazaY + 1.2 + k * 0.42, -787.2, 0.24, 0.24, 0.12, 0, false);
    }
  }

  // Viking Longbow Shooting Gallery & Reused Archery Targets
  for (const cx of [-435.5, -430.5, -425.5]) {
    addCyl(rootGroup, staveWoodMat, cx, P.plazaY + 2.1, -771.2, 0.22, 4.2);
  }
  addBox(rootGroup, crimsonTimberMat, -430.5, P.plazaY + 4.3, -771.8, 12.2, 0.45, 2.8);

  const hrafnTargetMounts: THREE.Group[] = [];
  for (const tgt of HRAFNSGORGE_ARCHERY_TARGETS) {
    const mount = new THREE.Group();
    mount.position.set(tgt.x, P.plazaY, tgt.z);
    mount.rotation.y = tgt.yaw;
    rootGroup.add(mount);
    hrafnTargetMounts.push(mount);
  }
  const mountHrafnTargets = (asset: IArcheryTargetModelAsset) => {
    for (const m of hrafnTargetMounts) {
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
    mountHrafnTargets(getLoadedArcheryTargetModel());
  } else {
    void loadArcheryTargetModel()
      .then((asset) => {
        if (rootGroup.parent) mountHrafnTargets(asset);
      })
      .catch(() => undefined);
  }

  // ==========================================================================
  // 5) ENTERABLE BORGUND DRAGON-GABLE STAVE GREAT HALL (x=-424..-396, z=-818..-794)
  // ==========================================================================
  const hMidX = (P.hallMinX + P.hallMaxX) * 0.5;
  const hMidZ = (P.hallMinZ + P.hallMaxZ) * 0.5;
  const hWallH = P.hallRoofY - P.hallFloorY;
  const hMidY = P.hallFloorY + hWallH * 0.5;

  // Floor Slab & Side Stave Walls matching colliders 1:1
  addBox(rootGroup, staveWoodMat, hMidX, P.hallFloorY - 0.1, hMidZ, 28.0, 0.2, 24.0);
  addBox(rootGroup, staveWoodMat, P.hallMinX, hMidY, hMidZ, 1.1, hWallH, 24.0);
  addBox(rootGroup, staveWoodMat, P.hallMaxX, hMidY, hMidZ, 1.1, hWallH, 24.0);
  // South Wall flanking 4.4m entry door (x=-412.2..-407.8, door top 36.4m)
  addBox(rootGroup, staveWoodMat, -418.1, hMidY, P.hallMaxZ, 11.8, hWallH, 1.1);
  addBox(rootGroup, staveWoodMat, -401.9, hMidY, P.hallMaxZ, 11.8, hWallH, 1.1);
  addBox(rootGroup, staveWoodMat, P.x, P.hallRoofY - 2.1, P.hallMaxZ, 4.6, 4.2, 1.1);
  addBox(rootGroup, forgedIronMat, P.x, P.hallFloorY + 5.12, P.hallMaxZ + 0.56, 4.8, 0.3, 0.24);
  // North Wall flanking 4.0m exit door (x=-412.0..-408.0)
  addBox(rootGroup, staveWoodMat, -418.0, hMidY, P.hallMinZ, 12.0, hWallH, 1.1);
  addBox(rootGroup, staveWoodMat, -402.0, hMidY, P.hallMinZ, 12.0, hWallH, 1.1);
  addBox(rootGroup, staveWoodMat, P.x, P.hallRoofY - 2.1, P.hallMinZ, 4.2, 4.2, 1.1);
  addBox(rootGroup, forgedIronMat, P.x, P.hallFloorY + 5.12, P.hallMinZ - 0.56, 4.4, 0.3, 0.24);

  // Exterior Painted Crimson Stave Trim & Shield Medallions
  for (const wx of [-420.0, -415.0, -405.0, -400.0]) {
    addBox(rootGroup, crimsonTimberMat, wx, P.hallFloorY + 4.5, P.hallMaxZ + 0.62, 0.5, 8.6, 0.22);
    addCyl(rootGroup, vikingBronzeMat, wx, P.hallFloorY + 5.2, P.hallMaxZ + 0.78, 0.85, 0.16);
  }

  // Swinging Stave Hall South & North Portals
  for (const doorIdx of [1, 2] as const) {
    const d = HRAFNSGORGE_DOORS[doorIdx];
    const halfSpan = (d.maxX - d.minX) * 0.5;
    const leftPivot = new THREE.Group();
    leftPivot.position.set(d.minX + 0.05, d.y, d.z);
    const rightPivot = new THREE.Group();
    rightPivot.position.set(d.maxX - 0.05, d.y, d.z);
    addBox(leftPivot, crimsonTimberMat, halfSpan * 0.5, 2.5, 0, halfSpan - 0.06, 5.0, 0.28);
    addBox(leftPivot, vikingBronzeMat, halfSpan * 0.5, 2.5, 0, halfSpan - 0.04, 0.22, 0.34);
    addBox(rightPivot, crimsonTimberMat, -halfSpan * 0.5, 2.5, 0, halfSpan - 0.06, 5.0, 0.28);
    addBox(rightPivot, vikingBronzeMat, -halfSpan * 0.5, 2.5, 0, halfSpan - 0.04, 0.22, 0.34);
    rootGroup.add(leftPivot, rightPivot);
    doorPivotHandles.push({ id: d.id, leftPivot, rightPivot, currentAngle: 0 });
  }

  // Ceiling Deck + Iconic 4-Tier Cascading Borgund Stave Roof & Clerestory Drums
  addBox(rootGroup, staveWoodMat, hMidX, P.hallRoofY - 0.25, hMidZ, 29.0, 0.5, 25.0);
  addDragonGable(rootGroup, hMidX, P.hallRoofY, hMidZ, 29.0, 4.8, 24.6);
  addBox(rootGroup, staveWoodMat, hMidX, P.hallRoofY + 3.4, hMidZ, 19.6, 3.0, 21.0);
  addBox(rootGroup, crimsonTimberMat, hMidX, P.hallRoofY + 4.85, hMidZ, 20.0, 0.35, 21.4);
  addDragonGable(rootGroup, hMidX, P.hallRoofY + 4.9, hMidZ, 19.6, 4.4, 20.8);
  addBox(rootGroup, staveWoodMat, hMidX, P.hallRoofY + 7.9, hMidZ, 11.4, 2.6, 14.5);
  addDragonGable(rootGroup, hMidX, P.hallRoofY + 9.2, hMidZ, 11.6, 4.0, 14.2);
  addBox(rootGroup, crimsonTimberMat, hMidX, P.hallRoofY + 11.8, hMidZ, 5.2, 2.2, 7.6);
  addDragonGable(rootGroup, hMidX, P.hallRoofY + 12.9, hMidZ, 5.8, 3.4, 7.4);

  // 4 Interior Pine Stave Columns + Longhouse Central Stone Hearth + Feast Table + Bed
  for (const cx of [-417.0, -403.0]) {
    for (const cz of [-812.0, -800.0]) {
      addBox(rootGroup, staveWoodMat, cx, hMidY, cz, 1.1, hWallH, 1.1);
      addBox(rootGroup, vikingBronzeMat, cx, P.hallFloorY + 6.2, cz, 1.25, 0.32, 1.25);
    }
  }
  // Glowing Longhouse Hearth
  addBox(rootGroup, basaltColMat, P.x, P.hallFloorY + 0.55, -806.0, 4.4, 1.1, 3.0);
  addBox(rootGroup, hearthGlowMat, P.x, P.hallFloorY + 1.18, -806.0, 2.6, 0.32, 1.6, 0, false);
  addBox(rootGroup, forgedIronMat, P.x, P.hallFloorY + 6.5, -806.0, 1.6, 5.2, 1.6);
  // Feast Table & Fur Bed
  addBox(rootGroup, staveWoodMat, -419.2, P.hallFloorY + 0.45, -806.0, 3.8, 0.9, 5.8);
  const hallBed = HRAFNSGORGE_BEDS[0];
  addBox(rootGroup, staveWoodMat, hallBed.x, hallBed.y + 0.26, hallBed.z, 2.3, 0.52, 1.85);
  addBox(rootGroup, furBedMat, hallBed.x + 0.2, hallBed.y + 0.58, hallBed.z, 1.75, 0.22, 1.65);
  addBox(rootGroup, linenMat, hallBed.x - 0.72, hallBed.y + 0.64, hallBed.z, 0.55, 0.2, 1.45);

  if (!isSoftwareGl) {
    const hallLight = new THREE.PointLight(0xfb923c, 0, 30, 1.4);
    hallLight.position.set(P.x, P.hallFloorY + 4.8, -806.0);
    hallLight.userData.baseIntensity = 2.8;
    rootGroup.add(hallLight);
    lanternLights.push(hallLight);
  }

  // ==========================================================================
  // 6) NORTH LAGOON SWITCHBACK STAIR & LOWER GEOTHERMAL PIER
  // ==========================================================================
  addBox(rootGroup, basaltSlabMat, -410.0, P.plazaY - 0.6, -821.5, 8.0, 1.2, 7.0);
  addBox(rootGroup, basaltColMat, P.northLandingMinX - 0.2, P.plazaY + 0.6, -821.5, 0.7, 1.2, 7.0);
  addBox(rootGroup, basaltColMat, P.northLandingMaxX + 0.2, P.plazaY + 0.6, -821.5, 0.7, 1.2, 7.0);

  // Stair Flight 1 (z=-825..-833, y=31.2 -> 24.8)
  for (let i = 0; i < 10; i++) {
    const sz = P.stair1TopZ - ((i + 0.5) / 10) * (P.stair1TopZ - P.stair1FootZ);
    const sy = P.plazaY - ((i + 0.5) / 10) * (P.plazaY - P.midLandingY);
    addBox(rootGroup, basaltSlabMat, -410.0, sy - 0.3, sz, 6.0, 0.6, 0.9);
  }
  addBox(rootGroup, basaltColMat, P.stair1MinX - 0.27, (P.plazaY + P.midLandingY) * 0.5, -829.0, 0.55, P.plazaY - P.midLandingY + 2.0, 8.2);
  addBox(rootGroup, basaltColMat, P.stair1MaxX + 0.27, (P.plazaY + P.midLandingY) * 0.5, -829.0, 0.55, P.plazaY - P.midLandingY + 2.0, 8.2);

  // Mid Landing (x=-414..-406, z=-838..-833, y=24.8)
  addBox(rootGroup, basaltSlabMat, -410.0, P.midLandingY - 0.5, -835.5, 8.0, 1.0, 5.0);
  addBox(rootGroup, basaltColMat, -410.0, P.midLandingY + 0.6, P.midLandingMinZ - 0.2, 8.0, 1.2, 0.7);
  addBox(rootGroup, basaltColMat, P.midLandingMaxX + 0.2, P.midLandingY + 0.6, -835.5, 0.7, 1.2, 5.0);

  // Stair Flight 2 (x=-414..-424, y=24.8 -> 18.4)
  for (let i = 0; i < 12; i++) {
    const sx = P.stair2MaxX - ((i + 0.5) / 12) * (P.stair2MaxX - P.stair2MinX);
    const sy = P.midLandingY - ((i + 0.5) / 12) * (P.midLandingY - P.pierY);
    addBox(rootGroup, basaltSlabMat, sx, sy - 0.3, -835.5, 0.95, 0.6, 5.0);
  }
  addBox(rootGroup, basaltColMat, -419.0, (P.midLandingY + P.pierY) * 0.5, P.stair2MinZ - 0.27, 10.2, P.midLandingY - P.pierY + 2.0, 0.55);
  addBox(rootGroup, basaltColMat, -419.0, (P.midLandingY + P.pierY) * 0.5, P.stair2MaxZ + 0.27, 10.2, P.midLandingY - P.pierY + 2.0, 0.55);

  // Lower Geothermal Lagoon Pier (x=-438..-424, z=-844..-830, y=18.4)
  addBox(rootGroup, basaltSlabMat, -431.0, P.pierY - 0.4, -837.0, 14.0, 0.8, 14.0);
  addHex(rootGroup, basaltColMat, -436.0, (P.craterBedY + P.pierY) * 0.5, -842.0, 1.6, P.pierY - P.craterBedY);
  addHex(rootGroup, basaltColMat, -426.0, (P.craterBedY + P.pierY) * 0.5, -842.0, 1.6, P.pierY - P.craterBedY);
  addBox(rootGroup, basaltColMat, P.pierMinX - 0.15, P.pierY + 0.57, -837.0, 0.8, 1.15, 14.0);
  addBox(rootGroup, basaltColMat, -431.0, P.pierY + 0.57, P.pierMinZ - 0.15, 14.0, 1.15, 0.8);
  addBox(rootGroup, basaltColMat, -431.0, P.pierY + 0.57, P.pierMaxZ + 0.15, 14.0, 1.15, 0.8);

  // ==========================================================================
  // 7) WEST BASALT CAUSEWAY & CARVED OBSIDIAN VAULT CRYPT (REUSED ded_king_skelton.glb)
  // ==========================================================================
  addBox(rootGroup, basaltSlabMat, -441.0, P.plazaY - 0.4, -805.0, 6.2, 0.9, 8.0);
  addBox(rootGroup, basaltColMat, -441.0, P.plazaY + 0.65, P.westBridgeMinZ - 0.27, 6.2, 1.3, 0.55);
  addBox(rootGroup, basaltColMat, -441.0, P.plazaY + 0.65, P.westBridgeMaxZ + 0.27, 6.2, 1.3, 0.55);

  const vMidX = (P.vaultMinX + P.vaultMaxX) * 0.5;
  const vMidZ = (P.vaultMinZ + P.vaultMaxZ) * 0.5;
  const vH = P.vaultRoofY - P.vaultFloorY;
  const vMidY = P.vaultFloorY + vH * 0.5;

  addBox(rootGroup, basaltSlabMat, vMidX, P.vaultFloorY - 0.1, vMidZ, 26.0, 0.2, 24.0);
  addBox(rootGroup, basaltColMat, P.vaultMaxX, vMidY, -812.2, 1.2, vH, 9.6);
  addBox(rootGroup, basaltColMat, P.vaultMaxX, vMidY, -797.8, 1.2, vH, 9.6);
  addBox(rootGroup, basaltColMat, P.vaultMaxX, P.vaultRoofY - 1.9, -805.0, 1.2, 3.8, 4.8);
  addBox(rootGroup, basaltColMat, vMidX, vMidY, P.vaultMinZ, 26.0, vH, 1.2);
  addBox(rootGroup, basaltColMat, vMidX, vMidY, P.vaultMaxZ, 26.0, vH, 1.2);
  addBox(rootGroup, basaltColMat, P.vaultMinX, vMidY, vMidZ, 1.3, vH, 24.0);
  addBox(rootGroup, basaltColMat, vMidX, P.vaultRoofY - 0.25, vMidZ, 27.0, 0.5, 25.0);
  // Decorative cliff basalt organ-pipes framing the Vault Crypt cliff face
  for (const bz of [-817.0, -812.0, -798.0, -793.0]) {
    addHex(rootGroup, basaltColMat, P.vaultMaxX + 0.9, P.vaultFloorY + 6.5, bz, 1.4, 13.5, 0.35);
  }

  // Swinging Vault Antechamber Door (hrafn-vault-ante-door)
  {
    const vDoor = HRAFNSGORGE_DOORS[3];
    const leftPivot = new THREE.Group();
    leftPivot.position.set(vDoor.x, vDoor.y, -807.35);
    const rightPivot = new THREE.Group();
    rightPivot.position.set(vDoor.x, vDoor.y, -802.65);
    addBox(leftPivot, forgedIronMat, 0, 2.6, 1.15, 0.28, 5.2, 2.3);
    addBox(leftPivot, vikingBronzeMat, 0, 2.6, 1.15, 0.32, 0.24, 2.32);
    addBox(rightPivot, forgedIronMat, 0, 2.6, -1.15, 0.28, 5.2, 2.3);
    addBox(rightPivot, vikingBronzeMat, 0, 2.6, -1.15, 0.32, 0.24, 2.32);
    rootGroup.add(leftPivot, rightPivot);
    doorPivotHandles.push({ id: vDoor.id, leftPivot, rightPivot, currentAngle: 0 });
  }

  // Vault Divider Screens & Sinking Obsidian-Gold Runic Portcullis Gate (x=-459.0)
  addBox(rootGroup, basaltColMat, P.vaultGateX, vMidY, -812.3, 1.0, vH, 9.4);
  addBox(rootGroup, basaltColMat, P.vaultGateX, vMidY, -797.7, 1.0, vH, 9.4);
  addBox(rootGroup, basaltColMat, P.vaultGateX, P.vaultRoofY - 2.1, -805.0, 1.0, 4.2, 5.2);

  const vaultGateGroup = new THREE.Group();
  vaultGateGroup.position.set(P.vaultGateX, 0, -805.0);
  addBox(vaultGateGroup, forgedIronMat, 0, P.vaultFloorY + 4.55, 0, 0.72, 0.5, 5.2);
  for (let bar = -2.0; bar <= 2.0; bar += 0.8) {
    addBox(vaultGateGroup, vikingBronzeMat, 0, P.vaultFloorY + 2.25, bar, 0.3, 4.5, 0.26);
  }
  const sealGeo = new THREE.BoxGeometry(0.45, 1.05, 1.05);
  disposableGeometries.push(sealGeo);
  const sealMesh = new THREE.Mesh(sealGeo, runeGlowMat);
  sealMesh.position.set(0, P.vaultFloorY + 2.3, 0);
  sealMesh.rotation.x = Math.PI / 4;
  vaultGateGroup.add(sealMesh);
  rootGroup.add(vaultGateGroup);

  // Fallen Jarl Sovereign Plinth & Reused ded_king_skelton.glb
  const kingPlinth = new THREE.Group();
  kingPlinth.position.set(-467.2, P.vaultFloorY, -805.0);
  addBox(kingPlinth, basaltColMat, 0, 0.5, 0, 3.0, 1.0, 3.0);
  addBox(kingPlinth, vikingBronzeMat, 0, 1.08, 0, 2.5, 0.16, 2.5);
  rootGroup.add(kingPlinth);
  const mountJarlStatue = (asset: IStatueModelAsset) => {
    const inst = createStatueModelInstance(asset, {
      scale: 2.35,
      castShadow: !isSoftwareGl,
      receiveShadow: !isSoftwareGl,
    });
    inst.position.set(0, 1.16, 0);
    inst.rotation.y = Math.PI * 0.5;
    kingPlinth.add(inst);
  };
  if (isStatueModelLoaded('ded_king_skelton')) {
    mountJarlStatue(getLoadedStatueModel('ded_king_skelton'));
  } else {
    void loadStatueModel('ded_king_skelton')
      .then(mountJarlStatue)
      .catch(() => undefined);
  }

  // ==========================================================================
  // 8) EAST CLIFF STAIR, HANGING CLIFFSIDE MONASTERY GALLERY, SKY-BRIDGE & BELL-SPIRE
  // ==========================================================================
  // East Cliff Timber Stair (x=-382..-368, z=-804..-796, y=31.2 -> 38.4)
  for (let i = 0; i < 16; i++) {
    const sx = P.eastStairMinX + ((i + 0.5) / 16) * (P.eastStairMaxX - P.eastStairMinX);
    const sy = P.plazaY + ((i + 0.5) / 16) * (P.galleryY - P.plazaY);
    addBox(rootGroup, staveWoodMat, sx, sy - 0.25, -800.0, 0.95, 0.5, 8.0);
  }
  addBox(rootGroup, crimsonTimberMat, -375.0, (P.plazaY + P.galleryY) * 0.5, P.eastStairMinZ - 0.27, 14.2, P.galleryY - P.plazaY + 2.0, 0.55);
  addBox(rootGroup, crimsonTimberMat, -375.0, (P.plazaY + P.galleryY) * 0.5, P.eastStairMaxZ + 0.27, 14.2, P.galleryY - P.plazaY + 2.0, 0.55);

  // Hanging Cliffside Monastery Gallery (x=-368..-356, z=-848..-784, y=38.4)
  addBox(rootGroup, staveWoodMat, -362.0, P.galleryY - 0.35, -816.0, 12.0, 0.7, 64.0);
  // Diagonal Cantilevered Cliff Braces plunging down into east cliff face (Xuankong Si silhouette)
  for (let bz = -844; bz <= -788; bz += 8) {
    const brace = new THREE.Mesh(unitBox, crimsonTimberMat);
    brace.position.set(-361.5, P.galleryY - 4.2, bz);
    brace.scale.set(1.0, 11.2, 0.85);
    brace.rotation.z = -0.68;
    brace.castShadow = !isSoftwareGl;
    rootGroup.add(brace);
  }
  // Hanging Gallery Covered Timber Shrine Canopy around z=-790 (Runestone #2 shelter)
  addDragonGable(rootGroup, -362.0, P.galleryY + 4.4, -790.0, 12.0, 3.2, 12.0);
  for (const gz of [-795.0, -785.0]) {
    addBox(rootGroup, staveWoodMat, -367.2, P.galleryY + 2.2, gz, 0.5, 4.4, 0.5);
    addBox(rootGroup, staveWoodMat, -356.8, P.galleryY + 2.2, gz, 0.5, 4.4, 0.5);
  }
  // Hanging Gallery Railings matching colliders 1:1
  addBox(rootGroup, crimsonTimberMat, P.galleryMinX - 0.1, P.galleryY + 0.6, (P.eastStairMaxZ + P.galleryMaxZ) * 0.5, 0.7, 1.2, P.galleryMaxZ - P.eastStairMaxZ);
  addBox(rootGroup, crimsonTimberMat, P.galleryMinX - 0.1, P.galleryY + 0.6, (P.skyBridgeMaxZ + P.eastStairMinZ) * 0.5, 0.7, 1.2, P.eastStairMinZ - P.skyBridgeMaxZ);
  addBox(rootGroup, crimsonTimberMat, P.galleryMinX - 0.1, P.galleryY + 0.6, (P.galleryMinZ + P.skyBridgeMinZ) * 0.5, 0.7, 1.2, P.skyBridgeMinZ - P.galleryMinZ);
  addBox(rootGroup, basaltColMat, P.galleryMaxX + 0.15, P.galleryY + 2.2, -816.0, 1.0, 4.4, 64.0);
  addBox(rootGroup, crimsonTimberMat, -362.0, P.galleryY + 0.6, P.galleryMaxZ + 0.1, 12.0, 1.2, 0.7);
  addBox(rootGroup, crimsonTimberMat, -362.0, P.galleryY + 0.6, P.galleryMinZ - 0.1, 12.0, 1.2, 0.7);

  // High Chasm Timber Sky-Bridge (x=-404..-368, z=-845.5..-840.0, y=38.4)
  addBox(rootGroup, staveWoodMat, -386.0, P.galleryY - 0.3, -842.75, 36.0, 0.6, 5.5);
  addBox(rootGroup, crimsonTimberMat, -386.0, P.galleryY + 0.6, P.skyBridgeMinZ - 0.27, 36.0, 1.2, 0.55);
  addBox(rootGroup, crimsonTimberMat, -386.0, P.galleryY + 0.6, P.skyBridgeMaxZ + 0.27, 36.0, 1.2, 0.55);
  // Sky-Bridge Arch Under-Truss
  for (const bx of [-396.0, -386.0, -376.0]) {
    addBox(rootGroup, crimsonTimberMat, bx, P.galleryY - 1.8, -842.75, 0.65, 3.0, 5.2);
  }

  // North Waterfall Overlook Balcony (x=-420..-404, z=-854..-838, y=38.4)
  addBox(rootGroup, staveWoodMat, -412.0, P.galleryY - 0.35, -846.0, 16.0, 0.7, 16.0);
  addBox(rootGroup, crimsonTimberMat, P.overlookMinX - 0.15, P.galleryY + 0.6, -846.0, 0.75, 1.2, 16.0);
  addBox(rootGroup, crimsonTimberMat, -412.0, P.galleryY + 0.6, P.overlookMinZ - 0.15, 16.0, 1.2, 0.75);
  addBox(rootGroup, crimsonTimberMat, -412.0, P.galleryY + 0.6, P.overlookMaxZ + 0.15, 16.0, 1.2, 0.75);
  addBox(rootGroup, crimsonTimberMat, P.overlookMaxX + 0.15, P.galleryY + 0.6, (P.overlookMinZ + P.skyBridgeMinZ) * 0.5, 0.75, 1.2, P.skyBridgeMinZ - P.overlookMinZ);
  addBox(rootGroup, crimsonTimberMat, P.overlookMaxX + 0.15, P.galleryY + 0.6, (P.skyBridgeMaxZ + P.overlookMaxZ) * 0.5, 0.75, 1.2, P.overlookMaxZ - P.skyBridgeMaxZ);

  // Raven Bell-Spire Watchtower (base 38.4m -> Summit Deck 51.4m, open South Ladder Hatch)
  addBox(
    rootGroup,
    basaltColMat,
    P.spireX,
    (P.galleryY + P.spireDeckY) * 0.5 - 0.12,
    P.spireZ,
    3.2,
    P.spireDeckY - P.galleryY - 0.25,
    3.2
  );
  const spireShape = new THREE.Shape();
  const spR = P.spireRadius;
  const hHalfW = 1.25;
  const nStart = Math.PI * 0.5 - Math.asin(hHalfW / spR);
  const nEnd = Math.PI * 0.5 + Math.asin(hHalfW / spR);
  const nInnerZ = HRAFNSGORGE_LADDER.ladderZ - 1.1 - P.spireZ; // +2.9m South
  spireShape.absarc(0, 0, spR, nEnd, Math.PI * 2 + nStart, false);
  spireShape.lineTo(hHalfW, nInnerZ);
  spireShape.lineTo(-hHalfW, nInnerZ);
  spireShape.closePath();
  const spireDeckGeo = new THREE.ExtrudeGeometry(spireShape, {
    depth: 0.42,
    bevelEnabled: false,
    curveSegments: 32,
  });
  spireDeckGeo.rotateX(Math.PI / 2);
  disposableGeometries.push(spireDeckGeo);
  const spireDeckMesh = new THREE.Mesh(spireDeckGeo, basaltExtSlabMat);
  spireDeckMesh.position.set(P.spireX, P.spireDeckY, P.spireZ);
  spireDeckMesh.receiveShadow = !isSoftwareGl;
  rootGroup.add(spireDeckMesh);

  // Summit Railings (matching colliders; South ladder cutout left open)
  addBox(rootGroup, crimsonTimberMat, P.spireX - P.spireRadius + 0.25, P.spireDeckY + 0.52, P.spireZ, 0.6, 1.04, 7.6);
  addBox(rootGroup, crimsonTimberMat, P.spireX + P.spireRadius - 0.25, P.spireDeckY + 0.52, P.spireZ, 0.6, 1.04, 7.6);
  addBox(rootGroup, crimsonTimberMat, P.spireX, P.spireDeckY + 0.52, P.spireZ - P.spireRadius + 0.25, 7.6, 1.04, 0.6);

  // Climbable Bronze-Iron Rung Ladder (38.4m -> 51.4m)
  const ladHeight = HRAFNSGORGE_LADDER.maxY - HRAFNSGORGE_LADDER.minY + 0.6;
  for (const lxOff of [-0.36, 0.36]) {
    addBox(
      rootGroup,
      forgedIronMat,
      HRAFNSGORGE_LADDER.ladderX + lxOff,
      HRAFNSGORGE_LADDER.minY + ladHeight * 0.5,
      HRAFNSGORGE_LADDER.ladderZ,
      0.1,
      ladHeight,
      0.1
    );
  }
  for (let ry = HRAFNSGORGE_LADDER.minY + 0.35; ry <= HRAFNSGORGE_LADDER.maxY + 0.35; ry += 0.42) {
    addBox(rootGroup, vikingBronzeMat, HRAFNSGORGE_LADDER.ladderX, ry, HRAFNSGORGE_LADDER.ladderZ, 0.72, 0.08, 0.08);
  }

  // Summit Bell Pavilion Canopy & Bronze Watch-Bell
  for (const [cxOff, czOff] of [
    [-2.2, -2.2],
    [2.2, -2.2],
    [-2.2, 2.2],
    [2.2, 2.2],
  ]) {
    addBox(rootGroup, staveWoodMat, P.spireX + cxOff, P.spireDeckY + 2.4, P.spireZ + czOff, 0.42, 4.8, 0.42);
  }
  addDragonGable(rootGroup, P.spireX, P.spireDeckY + 4.8, P.spireZ, 6.2, 3.0, 6.2);
  const bellGeo = new THREE.CylinderGeometry(0.45, 0.88, 1.15, 14);
  disposableGeometries.push(bellGeo);
  const bellMesh = new THREE.Mesh(bellGeo, vikingBronzeMat);
  bellMesh.position.set(P.spireX, P.spireDeckY + 4.1, P.spireZ);
  rootGroup.add(bellMesh);

  // Spire Horizon Spyglass (HRAFNSGORGE_SUMMIT_TELESCOPE)
  const scopeBase = new THREE.Group();
  scopeBase.position.set(
    HRAFNSGORGE_SUMMIT_TELESCOPE.x,
    HRAFNSGORGE_SUMMIT_TELESCOPE.y,
    HRAFNSGORGE_SUMMIT_TELESCOPE.z
  );
  addBox(scopeBase, basaltColMat, 0, 0.45, 0, 1.25, 0.9, 1.25);
  addBox(scopeBase, vikingBronzeMat, 0, 1.0, 0, 1.4, 0.16, 1.4);
  const scopeForkGeo = new THREE.CylinderGeometry(0.14, 0.2, 1.35, 10);
  const scopeTubeGeo = new THREE.CylinderGeometry(0.24, 0.34, 3.2, 14);
  scopeTubeGeo.rotateX(Math.PI / 2);
  disposableGeometries.push(scopeForkGeo, scopeTubeGeo);
  const scopeFork = new THREE.Mesh(scopeForkGeo, forgedIronMat);
  scopeFork.position.y = 1.65;
  scopeBase.add(scopeFork);
  const scopeHead = new THREE.Group();
  scopeHead.position.set(0, 2.28, 0);
  const scopeTube = new THREE.Mesh(scopeTubeGeo, vikingBronzeMat);
  scopeHead.add(scopeTube);
  scopeBase.add(scopeHead);
  rootGroup.add(scopeBase);

  const defaultScopeView = telescopeViewFor(HRAFNSGORGE_SUMMIT_TELESCOPE);
  scopeHead.lookAt(defaultScopeView.lookX, defaultScopeView.lookY, defaultScopeView.lookZ);

  // ==========================================================================
  // 9) REUSED GUARDIAN STATUES, GLB FLORA, BRAZIERS, RUNESTONES & CHESTS
  // ==========================================================================
  for (const st of HRAFNSGORGE_STATUES) {
    const effigy = createStaticStatue({
      kind: st.kind,
      pose: { clip: 'idle', atSeconds: 0.4, blendSeconds: 0.01 },
      scale: st.scale,
      tintHex: 0x6b7280,
      weaponVisible: true,
      castShadow: !isSoftwareGl,
      receiveShadow: !isSoftwareGl,
    });
    effigy.skinnedMesh.material = forgedIronMat;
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
    HRAFNSGORGE_TREES.map((tr) => ({
      x: tr.x,
      y: tr.y,
      z: tr.z,
      scale: tr.scale,
      floraKey: tr.kind,
    }))
  );

  populateHrafnUndergrowth(ctx, rootGroup, 'forestfern', 1.05, [
    { x: -431.5, y: P.plazaY, z: -792.0, scale: 1.1, yaw: 0.5 },
    { x: -388.5, y: P.plazaY, z: -792.0, scale: 1.05, yaw: 1.9 },
    { x: -432.5, y: P.pierY, z: -842.0, scale: 1.1, yaw: 2.3 },
    { x: -417.0, y: P.forecourtY, z: -722.0, scale: 1.0, yaw: 0.8 },
  ]);
  populateHrafnUndergrowth(ctx, rootGroup, 'whiteflower', 0.9, [
    { x: -429.0, y: P.plazaY, z: -782.0, scale: 1.0, yaw: 1.1 },
    { x: -391.0, y: P.plazaY, z: -782.0, scale: 0.95, yaw: 2.5 },
  ]);
  populateHrafnUndergrowth(ctx, rootGroup, 'forestbush', 0.95, [
    { x: -434.0, y: P.plazaY, z: -810.0, scale: 1.0, yaw: 0.4 },
    { x: -386.0, y: P.plazaY, z: -810.0, scale: 1.0, yaw: 2.1 },
  ]);

  // Glowing Basalt Braziers
  for (const b of HRAFNSGORGE_BRAZIER_PYLONS) {
    addHex(rootGroup, basaltColMat, b.x, b.y + 0.85, b.z, 0.42, 1.7);
    addBox(rootGroup, forgedIronMat, b.x, b.y + 1.8, b.z, 0.72, 0.22, 0.72);
    addBox(rootGroup, hearthGlowMat, b.x, b.y + 2.08, b.z, 0.44, 0.44, 0.44, Math.PI * 0.25, false);
  }

  // 3 Interactive Basalt Saga Runestones (HRAFNSGORGE_RUNESTONES)
  const runestoneVisuals: IHrafnRunestoneVisual[] = [];
  const rsRingGeo = new THREE.TorusGeometry(0.82, 0.08, 8, 22);
  const rsGemGeo = new THREE.OctahedronGeometry(0.28, 0);
  const rsPipGeo = new THREE.OctahedronGeometry(0.14, 0);
  disposableGeometries.push(rsRingGeo, rsGemGeo, rsPipGeo);

  for (const rs of HRAFNSGORGE_RUNESTONES) {
    addHex(rootGroup, basaltColMat, rs.x, rs.y + 0.85, rs.z, 0.85, 1.7);
    const ringMesh = new THREE.Mesh(rsRingGeo, vikingBronzeMat);
    ringMesh.position.set(rs.x, rs.y + 2.25, rs.z);
    const gemMesh = new THREE.Mesh(rsGemGeo, runeGlowMat);
    gemMesh.position.set(rs.x, rs.y + 2.25, rs.z);
    rootGroup.add(ringMesh, gemMesh);

    const pipMeshes: THREE.Mesh[] = [];
    for (let k = 0; k < HRAFN_RUNESTONE_NOTCHES - 1; k++) {
      const pm = new THREE.Mesh(rsPipGeo, pipDimMat);
      pm.position.set(rs.x - 0.36 + k * 0.36, rs.y + 1.45, rs.z + 0.78);
      rootGroup.add(pm);
      pipMeshes.push(pm);
    }
    runestoneVisuals.push({
      stoneIndex: rs.stoneIndex,
      ringMesh,
      gemMesh,
      pipMeshes,
      lastNotch: 0,
      spinImpulse: 0,
    });
  }

  // 3 Interactive Treasure Chests (HRAFNSGORGE_CHESTS)
  const chestVisuals: IHrafnChestVisual[] = [];
  const lidGeo = new THREE.CylinderGeometry(0.48, 0.48, 1.45, 10, 1, false, 0, Math.PI);
  lidGeo.rotateZ(Math.PI / 2);
  disposableGeometries.push(lidGeo);

  for (const chest of HRAFNSGORGE_CHESTS) {
    const cg = new THREE.Group();
    cg.position.set(chest.x, chest.y, chest.z);
    if (chest.id === 'chest-hrafn-vault') cg.rotation.y = Math.PI / 2;
    addBox(cg, basaltColMat, 0, 0.08, 0, 1.64, 0.16, 1.14);
    addBox(cg, staveWoodMat, 0, 0.44, 0, 1.46, 0.56, 0.96);

    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.72, -0.45);
    const lidMesh = new THREE.Mesh(lidGeo, crimsonTimberMat);
    lidMesh.position.set(0, 0, 0.45);
    const band = new THREE.Mesh(unitBox, forgedIronMat);
    band.scale.set(1.52, 0.14, 0.98);
    band.position.set(0, 0, 0.45);
    const lockMesh = new THREE.Mesh(unitBox, runeGlowMat);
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
    cx: P.x,
    cz: P.z,
    radius: 170,
    maxDist: VIEW_DISTANCE + 110,
  });
  distanceCulledObjects.push({
    obj: trailGroup,
    cx: -404.0,
    cz: -520.0,
    radius: 220,
    maxDist: VIEW_DISTANCE + 110,
  });

  // ==========================================================================
  // PER-FRAME ANIMATION UPDATE
  // ==========================================================================
  const updateHrafnsgorge = (
    elapsedTime: number,
    _playerX: number,
    _playerZ: number,
    openDoorIds?: ReadonlySet<string>,
    openedChestIds?: readonly string[]
  ): void => {
    const puzzle = getHrafnSanctumPuzzleState();
    const unlocked = isHrafnVaultUnlocked();

    // Update 3 Basalt Runestones
    for (const rv of runestoneVisuals) {
      const notch = puzzle.runestones[rv.stoneIndex] ?? 0;
      if (notch !== rv.lastNotch) {
        rv.lastNotch = notch;
        rv.spinImpulse = 1.0;
      }
      rv.spinImpulse *= 0.92;
      const rate = 0.45 + notch * 0.35;
      rv.ringMesh.rotation.y = elapsedTime * rate + notch * (Math.PI * 0.5) + rv.spinImpulse * 2.2;
      rv.ringMesh.rotation.x = Math.sin(elapsedTime * 0.85 + rv.stoneIndex) * 0.25;
      rv.gemMesh.rotation.y = -elapsedTime * 1.3;
      rv.gemMesh.scale.setScalar(0.9 + notch * 0.1 + rv.spinImpulse * 0.3);
      for (let k = 0; k < rv.pipMeshes.length; k++) {
        rv.pipMeshes[k].material = k < notch ? pipLitMat : pipDimMat;
      }
    }

    // Sinking Obsidian-Gold Vault Portcullis Gate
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

    // Sync Spire Horizon Spyglass
    const aim = getTelescopeRuntimeAim();
    const isLooking = aim.id === HRAFNSGORGE_SUMMIT_TELESCOPE.id;
    scopeBase.visible = !isLooking;
    if (isLooking) {
      const aimed = aimedTelescopeLookPoint(defaultScopeView, aim.yaw, aim.pitch);
      scopeHead.lookAt(aimed.lookX, aimed.lookY, aimed.lookZ);
    }
  };

  return { rootGroup, updateHrafnsgorge };
}
// #endregion
