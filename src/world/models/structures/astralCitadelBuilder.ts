// ============================================================================
// MODULE: World / Models / Structures / Astral Citadel Builder
// DESIGN: Renders Aetherwatch Citadel at (-630, -530) matching every domain collider,
//         terrain cutout, staircase, door, chest, target, dial, and telescope 1:1 (SRP).
// SUMMARY: Builds the alpine approach trail cairns, reflecting turquoise moat,
//          3-arch vaulted viaduct bridge, twin-bastion gatehouse, walkable curtain ramparts,
//          armillary fountain courtyard with GLB gardens, enterable Astronomer's Lodge,
//          Archery Pavilion with Archery target.glb, twin staircases, Observatory Rotunda,
//          [3,1,2] Meridian Dial puzzle + sinking Sanctuary Vault Gate, and Summit Telescope.
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import * as THREE from 'three';
import {
  ASTRAL_ARCHERY_TARGETS,
  ASTRAL_CITADEL_BEDS,
  ASTRAL_CITADEL_CHESTS,
  ASTRAL_CITADEL_DIALS,
  ASTRAL_CITADEL_LADDER,
  ASTRAL_CITADEL_POS,
  ASTRAL_CITADEL_STATUES,
  ASTRAL_DIAL_SOLUTION,
  ASTRAL_DIAL_STEPS,
  ASTRAL_GARDEN_TREES,
  ASTRAL_LANTERN_PYLONS,
  ASTRAL_SUMMIT_TELESCOPE,
  ASTRAL_TRAIL_CAIRNS,
  ARCHERY_TARGET_DIMENSIONS,
  aimedTelescopeLookPoint,
  astralCitadelBridgeHeightAt,
  getAstralCitadelPuzzleState,
  getTelescopeRuntimeAim,
  groundHeightAt,
  isAstralVaultUnlocked,
  telescopeViewFor,
  VIEW_DISTANCE,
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
import type { IWorldModelBuildContext } from '../types';
// #endregion

// ======================== HANDLES & CONTRACTS ======================== \\
// #region Handles & Contracts
export interface IAstralCitadelBuildResult {
  readonly rootGroup: THREE.Group;
  readonly updateAstralCitadel: (
    elapsedTime: number,
    playerX: number,
    playerZ: number,
    openDoorIds?: ReadonlySet<string>,
    openedChestIds?: readonly string[]
  ) => void;
}

interface IAstralDialVisual {
  readonly dialIndex: 0 | 1 | 2;
  readonly wheelGroup: THREE.Group;
  readonly gemMeshes: THREE.Mesh[];
}

interface IAstralChestVisual {
  readonly id: string;
  readonly lidPivot: THREE.Group;
  readonly lockMesh: THREE.Mesh;
  currentAngle: number;
}
// #endregion

// ======================== PROCEDURAL TEXTURE HELPERS ======================== \\
// #region Procedural Textures
function createAshlarLimestoneTexture(disposables: THREE.Texture[]): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#bcb5a6';
  c.fillRect(0, 0, size, size);

  const rows = 8;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const cols = r % 2 === 0 ? 4 : 5;
    const colW = size / cols;
    const xOff = r % 2 === 0 ? 0 : -colW * 0.45;
    for (let col = 0; col <= cols; col++) {
      const shade = 208 + (((r * 23 + col * 37) % 24) - 12);
      const warm = ((r + col) % 3) * 4;
      c.fillStyle = `rgb(${shade + warm}, ${shade}, ${shade - warm - 4})`;
      const bx = xOff + col * colW;
      const by = r * rowH;
      c.fillRect(bx + 2, by + 2, colW - 4, rowH - 4);
      c.strokeStyle = 'rgba(255,252,244,0.22)';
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

function createCourtyardFlagstoneTexture(disposables: THREE.Texture[]): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#9e9789';
  c.fillRect(0, 0, size, size);

  const step = 32;
  for (let y = 0; y < size; y += step) {
    const offset = ((y / step) % 2) * 16;
    for (let x = -16; x < size; x += step) {
      const delta = ((x * 13 + y * 19) % 20) - 10;
      c.fillStyle = `rgb(${216 + delta}, ${210 + delta}, ${196 + delta})`;
      c.fillRect(x + offset + 2, y + 2, step - 4, step - 4);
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

function createStarChartMosaicTexture(disposables: THREE.Texture[]): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const c = canvas.getContext('2d')!;
  const cx = size * 0.5;
  const cy = size * 0.5;

  c.fillStyle = '#141e33';
  c.fillRect(0, 0, size, size);

  const grad = c.createRadialGradient(cx, cy, 24, cx, cy, 250);
  grad.addColorStop(0, '#1e3a5f');
  grad.addColorStop(0.55, '#13223b');
  grad.addColorStop(1, '#0f172a');
  c.fillStyle = grad;
  c.beginPath();
  c.arc(cx, cy, 250, 0, Math.PI * 2);
  c.fill();

  c.strokeStyle = '#d4a73a';
  for (const [rad, lw] of [
    [238, 6],
    [194, 3],
    [142, 4],
    [76, 3],
  ] as const) {
    c.lineWidth = lw;
    c.beginPath();
    c.arc(cx, cy, rad, 0, Math.PI * 2);
    c.stroke();
  }

  for (let i = 0; i < 12; i++) {
    const ang = (i * Math.PI) / 6;
    c.strokeStyle = i % 3 === 0 ? '#eab308' : 'rgba(125,211,252,0.45)';
    c.lineWidth = i % 3 === 0 ? 3 : 1.5;
    c.beginPath();
    c.moveTo(cx + Math.cos(ang) * 44, cy + Math.sin(ang) * 44);
    c.lineTo(cx + Math.cos(ang) * 238, cy + Math.sin(ang) * 238);
    c.stroke();
  }

  c.fillStyle = '#bae6fd';
  for (let i = 0; i < 36; i++) {
    const ang = i * 2.39996;
    const rr = 60 + ((i * 29) % 165);
    c.beginPath();
    c.arc(cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr, (i % 3) + 1.5, 0, Math.PI * 2);
    c.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  disposables.push(tex);
  return tex;
}
// #endregion

// ======================== GARDEN UNDERGROWTH HELPER ======================== \\
// #region Reused GLB Undergrowth
function populateReusedUndergrowth(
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
    inst.computeBoundingSphere();
    inst.castShadow = !ctx.isSoftwareGl;
    inst.receiveShadow = !ctx.isSoftwareGl;
    parent.add(inst);
  }
}
// #endregion

// ======================== PUBLIC BUILDER ======================== \\
// #region Public Builder
export function buildAstralCitadelModel(
  ctx: IWorldModelBuildContext
): IAstralCitadelBuildResult {
  const {
    scene,
    textures,
    archAssets,
    isSoftwareGl,
    disposableGeometries,
    disposableMaterials,
    disposableTextures,
    animatedWaterMaterials,
    lanternLights,
    distanceCulledObjects,
  } = ctx;

  const rootGroup = new THREE.Group();
  rootGroup.name = 'aetherwatch-citadel-root';
  scene.add(rootGroup);

  const trailCairnsGroup = new THREE.Group();
  trailCairnsGroup.name = 'aetherwatch-trail-cairns';
  scene.add(trailCairnsGroup);

  const cx = ASTRAL_CITADEL_POS.x; // -630
  const cz = ASTRAL_CITADEL_POS.z; // -530
  const cy = ASTRAL_CITADEL_POS.courtyardY; // 30.0
  const ugy = ASTRAL_CITADEL_POS.upperGalleryY; // 36.2
  const sumY = ASTRAL_CITADEL_POS.summitDeckY; // 43.2

  const stdMat = (p: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial => {
    const m = new THREE.MeshStandardMaterial(p);
    disposableMaterials.push(m);
    return m;
  };

  // Textures & Materials (metalness <= 0.35 so metallic brass/copper gleam cleanly without envMap)
  const ashlarTex = createAshlarLimestoneTexture(disposableTextures);
  const courtyardTex = createCourtyardFlagstoneTexture(disposableTextures);
  const starMosaicTex = createStarChartMosaicTexture(disposableTextures);

  const limestoneMat = stdMat({
    color: 0xebe4d6,
    map: ashlarTex,
    bumpMap: textures.rockBump,
    bumpScale: 0.06,
    roughness: 0.68,
    metalness: 0.04,
  });
  const courtyardMat = stdMat({
    color: 0xe7e0d2,
    map: courtyardTex,
    bumpMap: textures.rockBump,
    bumpScale: 0.045,
    roughness: 0.72,
    metalness: 0.03,
  });
  const graniteMat = stdMat({
    color: 0x7e8792,
    map: textures.rockAlbedo,
    bumpMap: textures.rockBump,
    bumpScale: 0.08,
    roughness: 0.8,
    metalness: 0.06,
  });
  const darkSlateMat = stdMat({
    color: 0x263144,
    bumpMap: textures.rockBump,
    bumpScale: 0.05,
    roughness: 0.56,
    metalness: 0.14,
  });
  const verdigrisCopperMat = stdMat({
    color: 0x3b8c80,
    emissive: 0x10332e,
    emissiveIntensity: 0.16,
    roughness: 0.42,
    metalness: 0.28,
    side: THREE.DoubleSide,
  });
  const brassMat = stdMat({
    color: 0xe6b446,
    emissive: 0x62430c,
    emissiveIntensity: 0.22,
    roughness: 0.28,
    metalness: 0.34,
  });
  const darkBronzeMat = stdMat({
    color: 0x9b7236,
    emissive: 0x36220a,
    emissiveIntensity: 0.16,
    roughness: 0.36,
    metalness: 0.32,
  });
  const timberMat = stdMat({
    color: 0x7c5334,
    map: textures.timberAlbedo,
    bumpMap: textures.barkBump,
    bumpScale: 0.05,
    roughness: 0.76,
    metalness: 0.04,
  });
  const darkTimberMat = stdMat({
    color: 0x5d3d25,
    map: textures.timberAlbedo,
    bumpMap: textures.barkBump,
    bumpScale: 0.06,
    roughness: 0.78,
    metalness: 0.04,
  });
  const starMosaicMat = stdMat({
    color: 0xffffff,
    map: starMosaicTex,
    roughness: 0.38,
    metalness: 0.18,
  });
  const cyanCrystalMat = stdMat({
    color: 0x7dd3fc,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.95,
    roughness: 0.14,
    metalness: 0.1,
    transparent: true,
    opacity: 0.92,
  });
  const dialGemLitMat = stdMat({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 2.3,
    roughness: 0.16,
  });
  const dialGemDimMat = stdMat({
    color: 0x334155,
    emissive: 0x0f172a,
    emissiveIntensity: 0.2,
    roughness: 0.5,
  });
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x3bc2d4,
    emissive: 0x0b5263,
    emissiveIntensity: 0.28,
    roughness: 0.08,
    metalness: 0.06,
    transmission: 0.24,
    transparent: true,
    opacity: 0.86,
  });
  disposableMaterials.push(waterMat);
  attachAnimatedWaterWaveShader(waterMat, 0.018, 0.038, animatedWaterMaterials);

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  disposableGeometries.push(unitBox);

  const addBox = (
    parent: THREE.Object3D,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    yaw = 0,
    castShadow = !isSoftwareGl
  ): THREE.Mesh => {
    const m = new THREE.Mesh(unitBox, mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.rotation.y = yaw;
    m.castShadow = castShadow;
    m.receiveShadow = !isSoftwareGl;
    parent.add(m);
    return m;
  };

  // ==========================================================================
  // 1) ALPINE TRAIL CAIRN BEACONS (from Nordic Hot Springs NW Gate to Citadel)
  // ==========================================================================
  const cairnBaseGeo = new THREE.CylinderGeometry(0.65, 0.88, 0.55, 7);
  const cairnMidGeo = new THREE.CylinderGeometry(0.45, 0.62, 0.45, 7);
  const cairnTopGeo = new THREE.CylinderGeometry(0.28, 0.42, 0.35, 6);
  const cairnGemGeo = new THREE.OctahedronGeometry(0.24, 0);
  disposableGeometries.push(cairnBaseGeo, cairnMidGeo, cairnTopGeo, cairnGemGeo);

  for (const cairn of ASTRAL_TRAIL_CAIRNS) {
    const gy = groundHeightAt(cairn.x, cairn.z);
    const cg = new THREE.Group();
    cg.position.set(cairn.x, gy, cairn.z);
    const b1 = new THREE.Mesh(cairnBaseGeo, graniteMat);
    b1.position.y = 0.22;
    const b2 = new THREE.Mesh(cairnMidGeo, limestoneMat);
    b2.position.y = 0.66;
    const b3 = new THREE.Mesh(cairnTopGeo, graniteMat);
    b3.position.y = 1.04;
    const gem = new THREE.Mesh(cairnGemGeo, cyanCrystalMat);
    gem.position.y = 1.46;
    cg.add(b1, b2, b3, gem);
    trailCairnsGroup.add(cg);
  }

  // ==========================================================================
  // 2) SOUTH APPROACH FORECOURT, LANTERN PYLONS, STATUES & MOAT RING
  // ==========================================================================
  const appY = ASTRAL_CITADEL_POS.approachY; // 28.0
  // Approach Flagstone Causeway Apron (-642..-618, -463..-442)
  addBox(rootGroup, courtyardMat, cx, appY - 0.35, -452.5, 24.0, 0.72, 21.0, 0, false);
  addBox(rootGroup, graniteMat, cx, appY - 0.12, -442.2, 24.6, 0.28, 0.7);
  addBox(rootGroup, graniteMat, -641.7, appY - 0.12, -452.5, 0.7, 0.28, 21.0);
  addBox(rootGroup, graniteMat, -618.3, appY - 0.12, -452.5, 0.7, 0.28, 21.0);

  // Sculpted Lantern Pylons (Approach + Courtyard)
  const pylonShaftGeo = new THREE.CylinderGeometry(0.24, 0.34, 2.35, 8);
  const pylonGlowGeo = new THREE.OctahedronGeometry(0.32, 0);
  disposableGeometries.push(pylonShaftGeo, pylonGlowGeo);
  for (const pyl of ASTRAL_LANTERN_PYLONS) {
    addBox(rootGroup, graniteMat, pyl.x, pyl.y + 0.22, pyl.z, 0.88, 0.44, 0.88);
    const shaft = new THREE.Mesh(pylonShaftGeo, darkBronzeMat);
    shaft.position.set(pyl.x, pyl.y + 1.6, pyl.z);
    const cap = new THREE.Mesh(unitBox, brassMat);
    cap.position.set(pyl.x, pyl.y + 2.86, pyl.z);
    cap.scale.set(0.68, 0.16, 0.68);
    const glow = new THREE.Mesh(pylonGlowGeo, cyanCrystalMat);
    glow.position.set(pyl.x, pyl.y + 3.22, pyl.z);
    rootGroup.add(shaft, cap, glow);
  }

  // Reused Character Statues via createStaticStatue (Approach & Relic Vault Sentinels)
  const statuePedestalMat = graniteMat;
  const bronzeStatueMat = stdMat({
    color: 0xd9a84e,
    emissive: 0x452708,
    emissiveIntensity: 0.2,
    roughness: 0.32,
    metalness: 0.34,
  });
  for (const st of ASTRAL_CITADEL_STATUES) {
    const pW = st.pedestalHalf * 2;
    addBox(
      rootGroup,
      statuePedestalMat,
      st.x,
      st.y + st.pedestalHeight * 0.5,
      st.z,
      pW,
      st.pedestalHeight,
      pW,
      st.yaw
    );
    addBox(
      rootGroup,
      brassMat,
      st.x,
      st.y + st.pedestalHeight - 0.08,
      st.z,
      pW + 0.18,
      0.16,
      pW + 0.18,
      st.yaw
    );
    const effigy = createStaticStatue({
      kind: st.kind,
      pose: { clip: 'idle', atSeconds: 0.35, blendSeconds: 0.01 },
      scale: st.statueScale,
      tintHex: 0xf4c45c,
      weaponVisible: true,
      castShadow: !isSoftwareGl,
      receiveShadow: !isSoftwareGl,
    });
    effigy.skinnedMesh.material = bronzeStatueMat;
    disposableGeometries.push(effigy.skinnedMesh.geometry);
    const statueHolder = new THREE.Group();
    statueHolder.position.set(st.x, st.y + st.pedestalHeight, st.z);
    statueHolder.rotation.y = st.yaw;
    statueHolder.add(effigy.group);
    rootGroup.add(statueHolder);
  }

  // Surrounding Reflecting Turquoise Moat Water & Retaining Curbs
  const moatRingGeo = new THREE.RingGeometry(
    ASTRAL_CITADEL_POS.moatInnerRadius - 1.5,
    ASTRAL_CITADEL_POS.moatOuterRadius + 1.8,
    72
  );
  moatRingGeo.rotateX(-Math.PI / 2);
  const moatWater = new THREE.Mesh(moatRingGeo, waterMat);
  moatWater.position.set(cx, ASTRAL_CITADEL_POS.moatWaterY, cz);
  moatWater.receiveShadow = !isSoftwareGl;
  rootGroup.add(moatWater);

  const moatBedGeo = new THREE.RingGeometry(
    ASTRAL_CITADEL_POS.moatInnerRadius - 2.0,
    ASTRAL_CITADEL_POS.moatOuterRadius + 3.0,
    64
  );
  moatBedGeo.rotateX(-Math.PI / 2);
  const moatBedMesh = new THREE.Mesh(moatBedGeo, darkSlateMat);
  moatBedMesh.position.set(cx, ASTRAL_CITADEL_POS.moatBedY + 0.05, cz);
  rootGroup.add(moatBedMesh);

  // Outer Granite Moat Curb Segments (skipping South bridge causeway gap)
  const curbGeo = new THREE.BoxGeometry(5.8, 1.4, 1.25);
  disposableGeometries.push(moatRingGeo, moatBedGeo, curbGeo);
  const curbMatrices: THREE.Matrix4[] = [];
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 64; i++) {
    const ang = (i / 64) * Math.PI * 2;
    const mx = cx + Math.sin(ang) * (ASTRAL_CITADEL_POS.moatOuterRadius + 0.4);
    const mz = cz + Math.cos(ang) * (ASTRAL_CITADEL_POS.moatOuterRadius + 0.4);
    if (mz > cz + 50 && Math.abs(mx - cx) < 10.2) continue;
    dummy.position.set(mx, ASTRAL_CITADEL_POS.moatWaterY + 0.35, mz);
    dummy.rotation.set(0, ang, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    curbMatrices.push(dummy.matrix.clone());
  }
  const curbIM = new THREE.InstancedMesh(curbGeo, graniteMat, curbMatrices.length);
  curbMatrices.forEach((m, i) => curbIM.setMatrixAt(i, m));
  curbIM.instanceMatrix.needsUpdate = true;
  curbIM.computeBoundingSphere();
  rootGroup.add(curbIM);

  // ==========================================================================
  // 3) 3-ARCH VAULTED VIADUCT BRIDGE (z: -462..-486) + PARAPETS
  // ==========================================================================
  const zB0 = ASTRAL_CITADEL_POS.bridgeStartZ; // -462
  const zB1 = ASTRAL_CITADEL_POS.bridgeEndZ; // -486
  const bridgeRibCount = 24;
  const dzRib = (zB1 - zB0) / bridgeRibCount; // -1.0m
  for (let i = 0; i < bridgeRibCount; i++) {
    const zMid = zB0 + (i + 0.5) * dzRib;
    const hDeck = astralCitadelBridgeHeightAt(cx, zMid) ?? cy;
    addBox(
      rootGroup,
      courtyardMat,
      cx,
      hDeck - 0.28,
      zMid,
      ASTRAL_CITADEL_POS.bridgeHalfW * 2,
      0.56,
      Math.abs(dzRib) + 0.08
    );
    // Stone spandrel side skirts underneath deck
    addBox(
      rootGroup,
      limestoneMat,
      cx - ASTRAL_CITADEL_POS.bridgeHalfW - 0.15,
      hDeck - 0.72,
      zMid,
      0.42,
      1.1,
      Math.abs(dzRib) + 0.08
    );
    addBox(
      rootGroup,
      limestoneMat,
      cx + ASTRAL_CITADEL_POS.bridgeHalfW + 0.15,
      hDeck - 0.72,
      zMid,
      0.42,
      1.1,
      Math.abs(dzRib) + 0.08
    );
  }
  // 2 Intermediate Pier Cutwaters Sunk Into Moat Bed + Arch Piers
  for (const pierZ of [-469.5, -478.5]) {
    const hPier = (astralCitadelBridgeHeightAt(cx, pierZ) ?? cy) - 0.4;
    const hTotal = hPier - ASTRAL_CITADEL_POS.moatBedY;
    for (const side of [-1, 1]) {
      addBox(
        rootGroup,
        graniteMat,
        cx + side * (ASTRAL_CITADEL_POS.bridgeHalfW - 0.15),
        ASTRAL_CITADEL_POS.moatBedY + hTotal * 0.5,
        pierZ,
        1.45,
        hTotal,
        2.2
      );
    }
  }
  // 6-Segment Bridge Parapet Railings Matching bridgeParapetSegs() 1:1
  const parapetSegs = 6;
  const dzParapet = (zB1 - zB0) / parapetSegs;
  for (let i = 0; i < parapetSegs; i++) {
    const zMid = zB0 + (i + 0.5) * dzParapet;
    const tMid = (i + 0.5) / parapetSegs;
    const deckY =
      appY +
      tMid * (cy - appY) +
      Math.sin(Math.PI * tMid) * ASTRAL_CITADEL_POS.bridgeCrownLift;
    for (const side of [-1, 1]) {
      const px = cx + side * (ASTRAL_CITADEL_POS.bridgeHalfW + 0.35);
      addBox(rootGroup, limestoneMat, px, deckY + 0.24, zMid, 0.64, 1.56, Math.abs(dzParapet) - 0.04);
      addBox(rootGroup, brassMat, px, deckY + 1.04, zMid, 0.74, 0.12, Math.abs(dzParapet) + 0.02);
    }
  }
  if (archAssets) {
    rootGroup.add(
      archAssets.createRedImperialFlag(cx - 4.35, appY + 1.0, zB0 + 0.5, Math.PI * 0.1),
      archAssets.createRedImperialFlag(cx + 4.35, appY + 1.0, zB0 + 0.5, -Math.PI * 0.1)
    );
  }

  // ==========================================================================
  // 4) COURTYARD PLAZA, GARDEN BEDS & PERIMETER WALLS + GATEHOUSE + 4 TURRETS
  // ==========================================================================
  const cMinX = ASTRAL_CITADEL_POS.courtyardMinX; // -674
  const cMaxX = ASTRAL_CITADEL_POS.courtyardMaxX; // -586
  const cMinZ = ASTRAL_CITADEL_POS.courtyardMinZ; // -574
  const cMaxZ = ASTRAL_CITADEL_POS.courtyardMaxZ; // -486
  const spanX = cMaxX - cMinX; // 88
  const spanZ = cMaxZ - cMinZ; // 88
  const wallBaseY = ASTRAL_CITADEL_POS.moatBedY; // 24.4

  // Thick Citadel Platform Foundation Sinking to Moat Bed (top exactly at cy = 30.0m)
  addBox(
    rootGroup,
    graniteMat,
    cx,
    (wallBaseY + cy - 0.18) * 0.5,
    cz,
    spanX + 1.2,
    cy - 0.18 - wallBaseY,
    spanZ + 1.2,
    0,
    false
  );
  addBox(rootGroup, courtyardMat, cx, cy - 0.09, cz, spanX + 0.4, 0.18, spanZ + 0.4, 0, false);

  // Decorative Compass-Rose Plaza Medallion Between Gate & Fountain (offset >= 0.025m cleanly)
  const plazaMedallionGeo = new THREE.RingGeometry(8.2, 9.4, 48);
  plazaMedallionGeo.rotateX(-Math.PI / 2);
  disposableGeometries.push(plazaMedallionGeo);
  const plazaRing = new THREE.Mesh(plazaMedallionGeo, brassMat);
  plazaRing.position.set(ASTRAL_CITADEL_POS.fountainX, cy + 0.026, ASTRAL_CITADEL_POS.fountainZ);
  rootGroup.add(plazaRing);

  // Helper for Solid Curtain Wall + Merlons
  const buildCurtainWall = (
    wx: number,
    wz: number,
    sx: number,
    sz: number,
    outerParapetSide: 'N' | 'S' | 'W' | 'E'
  ) => {
    const h = ugy - wallBaseY;
    addBox(rootGroup, limestoneMat, wx, wallBaseY + h * 0.5, wz, sx, h, sz);
    // Walkable top paving strip cleanly at ugy = 36.2m
    addBox(rootGroup, courtyardMat, wx, ugy - 0.06, wz, sx + 0.1, 0.12, sz + 0.1);
    // Outer parapet + merlons
    const px =
      outerParapetSide === 'W'
        ? wx - sx * 0.5 + 0.3
        : outerParapetSide === 'E'
          ? wx + sx * 0.5 - 0.3
          : wx;
    const pz =
      outerParapetSide === 'S'
        ? wz + sz * 0.5 - 0.3
        : outerParapetSide === 'N'
          ? wz - sz * 0.5 + 0.3
          : wz;
    const psx = outerParapetSide === 'W' || outerParapetSide === 'E' ? 0.6 : sx;
    const psz = outerParapetSide === 'S' || outerParapetSide === 'N' ? 0.6 : sz;
    addBox(rootGroup, limestoneMat, px, ugy + 0.55, pz, psx, 1.1, psz);
    addBox(rootGroup, brassMat, px, ugy + 1.13, pz, psx + 0.06, 0.08, psz + 0.06);
  };

  buildCurtainWall((-674 + -640.5) * 0.5, -487.6, 33.5, 4.0, 'S');
  buildCurtainWall((-619.5 + -586) * 0.5, -487.6, 33.5, 4.0, 'S');
  buildCurtainWall(-672.4, cz, 4.0, spanZ, 'W');
  buildCurtainWall(-587.6, cz, 4.0, spanZ, 'E');
  buildCurtainWall(cx, -572.4, spanX, 4.0, 'N');

  // Sovereign Gatehouse Bastions + Arch Lintel + Main Gate + Sun-Wheel
  const bastionH = ugy + 6.5 - wallBaseY;
  for (const bx of [-636.85, -623.15]) {
    addBox(rootGroup, limestoneMat, bx, wallBaseY + bastionH * 0.5, -486.5, 7.3, bastionH, 7.4);
    addBox(rootGroup, brassMat, bx, ugy + 6.55, -486.5, 7.7, 0.36, 7.8);
    // Dome Spire Crown
    const roofCap = new THREE.Mesh(new THREE.ConeGeometry(4.6, 3.6, 8), verdigrisCopperMat);
    roofCap.position.set(bx, ugy + 8.5, -486.5);
    roofCap.rotation.y = Math.PI / 8;
    const spireFinial = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.24, 1.8, 8), brassMat);
    spireFinial.position.set(bx, ugy + 11.1, -486.5);
    disposableGeometries.push(roofCap.geometry, spireFinial.geometry);
    rootGroup.add(roofCap, spireFinial);
    if (archAssets) {
      rootGroup.add(
        archAssets.createAngledWatchtowerFlag(bx, ugy + 4.4, -482.75, -Math.PI * 0.5),
        archAssets.createRedChineseLantern(bx + (bx < cx ? 3.1 : -3.1), cy + 3.4, -482.5)
      );
    }
  }
  // Gatehouse Lintel Arch & Sun-Wheel
  addBox(rootGroup, limestoneMat, cx, cy + 6.5, -486.0, 6.4, 4.2, 4.4);
  addBox(rootGroup, brassMat, cx, cy + 4.5, -486.0, 6.6, 0.32, 4.65);
  const sunWheelGroup = new THREE.Group();
  sunWheelGroup.position.set(cx, cy + 6.6, -483.6);
  const swRingGeo = new THREE.TorusGeometry(1.35, 0.11, 8, 28);
  const swInnerGeo = new THREE.TorusGeometry(0.75, 0.08, 8, 20);
  const swCoreGeo = new THREE.OctahedronGeometry(0.45, 0);
  disposableGeometries.push(swRingGeo, swInnerGeo, swCoreGeo);
  sunWheelGroup.add(
    new THREE.Mesh(swRingGeo, brassMat),
    new THREE.Mesh(swInnerGeo, brassMat),
    new THREE.Mesh(swCoreGeo, cyanCrystalMat)
  );
  rootGroup.add(sunWheelGroup);

  if (archAssets) {
    rootGroup.add(
      archAssets.createInteractiveDoubleDoor('astral-citadel-main-gate', cx, cy, -486.0, 5.8, 4.35)
    );
  }

  // 4 Domed Corner Turret Towers (SW, SE, NW, NE)
  const turretH = ugy + 7.5 - wallBaseY;
  const turretRoofGeo = new THREE.ConeGeometry(4.2, 3.8, 8);
  disposableGeometries.push(turretRoofGeo);
  for (const [tx, tz, offX, offZ, flagYaw] of [
    [-672.5, -487.5, -2.15, 2.15, -Math.PI * 0.75],
    [-587.5, -487.5, 2.15, 2.15, -Math.PI * 0.25],
    [-672.5, -572.5, -2.15, -2.15, Math.PI * 0.75],
    [-587.5, -572.5, 2.15, -2.15, Math.PI * 0.25],
  ] as const) {
    addBox(rootGroup, limestoneMat, tx, wallBaseY + turretH * 0.5, tz, 6.0, turretH, 6.0);
    addBox(rootGroup, brassMat, tx, ugy + 7.55, tz, 6.4, 0.34, 6.4);
    const tCap = new THREE.Mesh(turretRoofGeo, verdigrisCopperMat);
    tCap.position.set(tx, ugy + 9.5, tz);
    tCap.rotation.y = Math.PI / 8;
    rootGroup.add(tCap);
    if (archAssets) {
      rootGroup.add(archAssets.createAngledWatchtowerFlag(tx + offX, ugy + 5.2, tz + offZ, flagYaw));
    }
  }

  // ==========================================================================
  // 5) CENTRAL ARMILLARY FOUNTAIN & REUSED BOTANICAL GARDENS
  // ==========================================================================
  const fx = ASTRAL_CITADEL_POS.fountainX;
  const fz = ASTRAL_CITADEL_POS.fountainZ;
  const fRingR = ASTRAL_CITADEL_POS.fountainOuterR - 0.35;
  const fSegs = 8;
  const fSideLen = 2 * fRingR * Math.tan(Math.PI / fSegs) + 0.2;
  for (let i = 0; i < fSegs; i++) {
    const ang = (i / fSegs) * Math.PI * 2;
    const rx = fx + Math.sin(ang) * fRingR;
    const rz = fz + Math.cos(ang) * fRingR;
    addBox(rootGroup, limestoneMat, rx, cy + 0.38, rz, fSideLen, 0.76, 0.72, ang);
    addBox(rootGroup, brassMat, rx, cy + 0.79, rz, fSideLen + 0.04, 0.08, 0.78, ang);
  }
  const fWaterGeo = new THREE.CircleGeometry(ASTRAL_CITADEL_POS.fountainOuterR - 0.45, 32);
  fWaterGeo.rotateX(-Math.PI / 2);
  disposableGeometries.push(fWaterGeo);
  const fWater = new THREE.Mesh(fWaterGeo, waterMat);
  fWater.position.set(fx, ASTRAL_CITADEL_POS.fountainWaterY, fz);
  rootGroup.add(fWater);

  // Fountain Pedestal & Rotating 3-Ring Brass Armillary Sphere + Zenith Crystal
  addBox(rootGroup, graniteMat, fx, cy + 1.2, fz, 3.6, 2.4, 3.6);
  addBox(rootGroup, brassMat, fx, cy + 2.52, fz, 3.85, 0.24, 3.85);
  addBox(rootGroup, limestoneMat, fx, cy + 3.2, fz, 2.0, 1.3, 2.0);
  const armillaryPivot = new THREE.Group();
  armillaryPivot.position.set(fx, cy + 6.0, fz);
  const armOuterGeo = new THREE.TorusGeometry(2.15, 0.1, 10, 40);
  const armMidGeo = new THREE.TorusGeometry(1.75, 0.085, 10, 36);
  const armInnerGeo = new THREE.TorusGeometry(1.35, 0.075, 8, 32);
  const armGemGeo = new THREE.OctahedronGeometry(0.68, 0);
  disposableGeometries.push(armOuterGeo, armMidGeo, armInnerGeo, armGemGeo);
  const armRing1 = new THREE.Mesh(armOuterGeo, brassMat);
  const armRing2 = new THREE.Mesh(armMidGeo, brassMat);
  armRing2.rotation.x = Math.PI * 0.35;
  const armRing3 = new THREE.Mesh(armInnerGeo, darkBronzeMat);
  armRing3.rotation.y = Math.PI * 0.4;
  const armCrystal = new THREE.Mesh(armGemGeo, cyanCrystalMat);
  armillaryPivot.add(armRing1, armRing2, armRing3, armCrystal);
  rootGroup.add(armillaryPivot);

  if (!isSoftwareGl) {
    const fountainPl = new THREE.PointLight(0x7dd3fc, 0, 18, 1.4);
    fountainPl.position.set(fx, cy + 6.2, fz);
    fountainPl.userData.baseIntensity = 2.6;
    rootGroup.add(fountainPl);
    lanternLights.push(fountainPl);
  }

  // Planted Stone Planters + Reused Flora Trees + Reused Undergrowth Flowers/Ferns
  const courtyardFloraSpots: Array<{ x: number; y: number; z: number; scale: number; yaw: number }> = [];
  for (const gt of ASTRAL_GARDEN_TREES) {
    if (gt.y === cy) {
      addBox(rootGroup, graniteMat, gt.x, cy + 0.14, gt.z, 3.4, 0.28, 3.4, 0, false);
      addBox(rootGroup, darkTimberMat, gt.x, cy + 0.29, gt.z, 2.9, 0.04, 2.9, 0, false);
      for (let k = 0; k < 4; k++) {
        const ang = (k / 4) * Math.PI * 2 + 0.4;
        courtyardFloraSpots.push({
          x: gt.x + Math.cos(ang) * 1.05,
          y: cy + 0.3,
          z: gt.z + Math.sin(ang) * 1.05,
          scale: 0.88 + (k % 2) * 0.18,
          yaw: ang,
        });
      }
    }
  }
  // Build tree batches with real ground elevation for outer alpine pines
  buildInstancedFloraTreeBatch(
    ctx,
    rootGroup,
    ASTRAL_GARDEN_TREES.map((gt) => ({
      x: gt.x,
      y: gt.y === cy ? cy + 0.25 : groundHeightAt(gt.x, gt.z),
      z: gt.z,
      scale: gt.scale,
      floraKey: gt.floraKey,
    }))
  );
  populateReusedUndergrowth(
    ctx,
    rootGroup,
    'cornflower',
    0.58,
    courtyardFloraSpots.filter((_, idx) => idx % 3 === 0)
  );
  populateReusedUndergrowth(
    ctx,
    rootGroup,
    'whiteflower',
    0.58,
    courtyardFloraSpots.filter((_, idx) => idx % 3 === 1)
  );
  populateReusedUndergrowth(
    ctx,
    rootGroup,
    'forestfern',
    0.85,
    courtyardFloraSpots.filter((_, idx) => idx % 3 === 2)
  );

  // ==========================================================================
  // 6) EAST WING: ENTERABLE ASTRONOMER'S LODGE (-608..-592, -536..-512)
  // ==========================================================================
  const lMinX = ASTRAL_CITADEL_POS.lodgeMinX; // -608
  const lMaxX = ASTRAL_CITADEL_POS.lodgeMaxX; // -592
  const lMinZ = ASTRAL_CITADEL_POS.lodgeMinZ; // -536
  const lMaxZ = ASTRAL_CITADEL_POS.lodgeMaxZ; // -512
  const lY = ASTRAL_CITADEL_POS.lodgeFloorY; // 30.2
  const lCX = (lMinX + lMaxX) * 0.5; // -600
  const lCZ = (lMinZ + lMaxZ) * 0.5; // -524

  // Interior Hardwood Floor Slab (top at lY = 30.2m)
  addBox(rootGroup, timberMat, lCX, lY - 0.1, lCZ, 16.0, 0.2, 24.0, 0, false);
  // Decorative Carpet Strip (offset +0.025m)
  const carpetMat = stdMat({ color: 0x7f1d1d, roughness: 0.9, metalness: 0.02 });
  addBox(rootGroup, carpetMat, -599.5, lY + 0.025, lCZ, 6.2, 0.025, 11.2, 0, false);

  // Lodge Walls Matching Colliders 1:1
  const wallH = 5.2;
  addBox(rootGroup, limestoneMat, lCX, cy + wallH * 0.5, lMinZ - 0.1, 16.0, wallH, 0.9);
  addBox(rootGroup, limestoneMat, lCX, cy + wallH * 0.5, lMaxZ + 0.1, 16.0, wallH, 0.9);
  addBox(rootGroup, limestoneMat, lMaxX, cy + wallH * 0.5, lCZ, 0.9, wallH, 24.0);
  // West wall split around doorway z = -525.55..-522.45
  addBox(rootGroup, limestoneMat, lMinX, cy + wallH * 0.5, (-536 + -525.55) * 0.5, 0.9, wallH, 10.45);
  addBox(rootGroup, limestoneMat, lMinX, cy + wallH * 0.5, (-522.45 + -512) * 0.5, 0.9, wallH, 10.45);
  addBox(rootGroup, limestoneMat, lMinX, cy + 4.325, -524.0, 0.9, 1.75, 3.1);
  // Timber Accent Beams on Lodge Exterior
  for (const bz of [-535.5, -528.0, -520.0, -512.5]) {
    addBox(rootGroup, darkTimberMat, lMinX - 0.48, cy + wallH * 0.5, bz, 0.18, wallH, 0.35);
  }
  if (archAssets) {
    const lodgeDoor = archAssets.createInteractiveDoubleDoor('astral-lodge-door', 0, 0, 0, 3.05, 3.35);
    lodgeDoor.position.set(lMinX, lY, -524.0);
    lodgeDoor.rotation.y = -Math.PI / 2;
    rootGroup.add(lodgeDoor);
  }

  // Upright Pitched Slate Gable Roof (eaves y=35.15m -> ridge y=38.85m, never dipping into Lodge interior)
  const roofProfile = new THREE.Shape();
  roofProfile.moveTo(-9.0, 0);
  roofProfile.lineTo(0, 3.7);
  roofProfile.lineTo(9.0, 0);
  roofProfile.lineTo(8.3, -0.35);
  roofProfile.lineTo(0, 3.15);
  roofProfile.lineTo(-8.3, -0.35);
  roofProfile.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(roofProfile, { depth: 25.6, bevelEnabled: false });
  disposableGeometries.push(gableGeo);
  const lodgeRoof = new THREE.Mesh(gableGeo, darkSlateMat);
  lodgeRoof.position.set(lCX, ASTRAL_CITADEL_POS.lodgeRoofY - 0.1, lMinZ - 0.8);
  lodgeRoof.castShadow = !isSoftwareGl;
  rootGroup.add(lodgeRoof);
  addBox(rootGroup, brassMat, lCX, ASTRAL_CITADEL_POS.lodgeRoofY + 3.62, lCZ, 0.48, 0.34, 25.8);

  // North & South Triangular Limestone Gable Pediments Filling Under Pitched Roof
  const gableTriShape = new THREE.Shape();
  gableTriShape.moveTo(-8.2, 0);
  gableTriShape.lineTo(8.2, 0);
  gableTriShape.lineTo(0, 3.35);
  gableTriShape.closePath();
  const gableEndGeo = new THREE.ExtrudeGeometry(gableTriShape, { depth: 0.85, bevelEnabled: false });
  disposableGeometries.push(gableEndGeo);
  for (const gzPos of [lMinZ - 0.45, lMaxZ - 0.4]) {
    const ge = new THREE.Mesh(gableEndGeo, limestoneMat);
    ge.position.set(lCX, cy + wallH - 0.1, gzPos);
    rootGroup.add(ge);
  }

  // Lodge Interior Hearth + Chimney, Bed, Drafting Table with Globe, Bookshelf
  addBox(rootGroup, graniteMat, -593.25, lY + 3.7, -524.0, 1.9, 7.4, 4.0);
  const hearthGlowMat = stdMat({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 2.2,
    roughness: 0.3,
  });
  addBox(rootGroup, hearthGlowMat, -594.15, lY + 0.55, -524.0, 0.4, 0.8, 1.8);
  if (!isSoftwareGl) {
    const hearthLight = new THREE.PointLight(0xffb454, 0, 14, 1.4);
    hearthLight.position.set(-595.5, lY + 1.4, -524.0);
    hearthLight.userData.baseIntensity = 2.4;
    rootGroup.add(hearthLight);
    lanternLights.push(hearthLight);
  }
  // Bed (ASTRAL_CITADEL_BEDS)
  for (const bed of ASTRAL_CITADEL_BEDS) {
    addBox(rootGroup, darkTimberMat, bed.x, bed.y + 0.25, bed.z, 2.5, 0.5, 1.75);
    const mattressMat = stdMat({ color: 0xe2e8f0, roughness: 0.9 });
    const quiltMat = stdMat({ color: 0x1e40af, roughness: 0.85 });
    addBox(rootGroup, mattressMat, bed.x - 0.15, bed.y + 0.56, bed.z, 2.0, 0.16, 1.55);
    addBox(rootGroup, quiltMat, bed.x - 0.35, bed.y + 0.65, bed.z, 1.45, 0.12, 1.58);
  }
  // Drafting Table & Celestial Orrery Prop
  addBox(rootGroup, darkTimberMat, -600.0, lY + 0.45, -524.0, 2.8, 0.9, 2.6);
  const deskGlobeGeo = new THREE.SphereGeometry(0.42, 14, 12);
  disposableGeometries.push(deskGlobeGeo);
  const deskGlobe = new THREE.Mesh(deskGlobeGeo, starMosaicMat);
  deskGlobe.position.set(-600.0, lY + 1.42, -524.0);
  rootGroup.add(deskGlobe);
  // North Bookshelf
  addBox(rootGroup, darkTimberMat, -601.0, lY + 1.4, -534.8, 4.8, 2.8, 1.1);
  for (let row = 0; row < 3; row++) {
    addBox(rootGroup, brassMat, -601.0, lY + 0.65 + row * 0.72, -534.4, 4.2, 0.48, 0.42);
  }

  // ==========================================================================
  // 7) WEST WING: MARKSMAN PAVILION & REUSED ARCHERY TARGETS
  // ==========================================================================
  for (const [px, pz] of [
    [-652.0, -530.5],
    [-652.0, -513.5],
    [-656.0, -530.5],
    [-656.0, -513.5],
  ] as const) {
    addBox(rootGroup, darkTimberMat, px, cy + 1.9, pz, 0.46, 3.8, 0.46);
  }
  addBox(rootGroup, darkSlateMat, -654.0, ASTRAL_CITADEL_POS.archeryCanopyRoofY, -522.0, 5.2, 0.35, 18.2);
  addBox(rootGroup, timberMat, -654.0, cy + 0.32, -522.0, 1.4, 0.48, 4.8);
  // Archery Backstop Berm & Lane Dividers
  addBox(rootGroup, graniteMat, -670.2, cy + 1.5, -522.0, 0.9, 3.0, 19.0);
  for (const lz of [-525.0, -519.0]) {
    addBox(rootGroup, brassMat, -661.0, cy + 0.04, lz, 14.0, 0.08, 0.14, 0, false);
  }
  const archeryMounts: THREE.Group[] = [];
  for (const tgt of ASTRAL_ARCHERY_TARGETS) {
    const mount = new THREE.Group();
    mount.position.set(tgt.x, cy, tgt.z);
    mount.rotation.y = tgt.yaw;
    rootGroup.add(mount);
    archeryMounts.push(mount);
  }
  const attachTargets = (asset: IArcheryTargetModelAsset) => {
    for (const m of archeryMounts) {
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
    attachTargets(getLoadedArcheryTargetModel());
  } else {
    loadArcheryTargetModel()
      .then((asset) => {
        if (rootGroup.parent) attachTargets(asset);
      })
      .catch(() => undefined);
  }

  // ==========================================================================
  // 8) TWIN CEREMONIAL STAIRCASES & UPPER MERIDIAN GALLERIES (y = 36.2m)
  // ==========================================================================
  const zFoot = ASTRAL_CITADEL_POS.stairFootZ; // -536
  const zTop = ASTRAL_CITADEL_POS.stairTopZ; // -548
  const stepCount = 16;
  const dzStep = (zTop - zFoot) / stepCount;
  for (const [sMinX, sMaxX] of [
    [ASTRAL_CITADEL_POS.westStairMinX, ASTRAL_CITADEL_POS.westStairMaxX],
    [ASTRAL_CITADEL_POS.eastStairMinX, ASTRAL_CITADEL_POS.eastStairMaxX],
  ] as const) {
    const scx = (sMinX + sMaxX) * 0.5;
    const sw = sMaxX - sMinX;
    for (let i = 0; i < stepCount; i++) {
      const t = (i + 0.5) / stepCount;
      const sy = cy + t * (ugy - cy);
      const sz = zFoot + (i + 0.5) * dzStep;
      const stepH = sy - cy + 0.25;
      addBox(rootGroup, limestoneMat, scx, cy + stepH * 0.5 - 0.12, sz, sw, stepH, Math.abs(dzStep) + 0.08);
    }
    // 6-segment Stepped Balustrades Matching twinStairRailSegs()
    for (let i = 0; i < 6; i++) {
      const t = (i + 0.5) / 6;
      const sy = cy + t * (ugy - cy);
      const sz = zFoot + (i + 0.5) * ((zTop - zFoot) / 6);
      const railH = sy - cy + 1.02;
      for (const rxRail of [sMinX - 0.275, sMaxX + 0.275]) {
        addBox(rootGroup, limestoneMat, rxRail, cy + railH * 0.5 - 0.1, sz, 0.52, railH, 2.04);
        addBox(rootGroup, brassMat, rxRail, sy + 0.96, sz, 0.58, 0.1, 2.08);
      }
    }
  }

  // Upper West, East Galleries & North Skywalk Decks (y = 36.2m) + Supporting Arched Columns
  addBox(rootGroup, courtyardMat, (-674 + -640.5) * 0.5, ugy - 0.3, (-574 + -547.8) * 0.5, 33.5, 0.6, 26.2);
  addBox(rootGroup, courtyardMat, (-619.5 + -586) * 0.5, ugy - 0.3, (-574 + -547.8) * 0.5, 33.5, 0.6, 26.2);
  addBox(rootGroup, courtyardMat, cx, ugy - 0.3, (-574 + -566.4) * 0.5, 22.0, 0.6, 7.6);
  // Gallery Colonade Pillars Supporting Upper Terraces
  for (const colX of [-662.0, -650.5, -641.8, -618.2, -609.5, -598.0]) {
    for (const colZ of [-566.0, -549.0]) {
      addBox(rootGroup, limestoneMat, colX, (cy + ugy - 0.5) * 0.5, colZ, 1.35, ugy - cy - 0.5, 1.35);
      addBox(rootGroup, brassMat, colX, ugy - 0.65, colZ, 1.55, 0.22, 1.55);
    }
  }
  // Upper Gallery Inner Brass Railings (matching astral-gallery-rail-*)
  for (const [rx0, rx1, rzMid] of [
    [-670.4, ASTRAL_CITADEL_POS.westStairMinX, -548.2],
    [ASTRAL_CITADEL_POS.westStairMaxX, -640.5, -548.2],
    [-619.5, ASTRAL_CITADEL_POS.eastStairMinX, -548.2],
    [ASTRAL_CITADEL_POS.eastStairMaxX, -589.6, -548.2],
    [-641.5, -618.5, -566.7],
  ] as const) {
    const w = rx1 - rx0;
    addBox(rootGroup, darkBronzeMat, (rx0 + rx1) * 0.5, ugy + 0.52, rzMid, w, 1.0, 0.42);
    addBox(rootGroup, brassMat, (rx0 + rx1) * 0.5, ugy + 1.02, rzMid, w, 0.1, 0.52);
  }

  // ==========================================================================
  // 9) OBSERVATORY ROTUNDA, PUZZLE HINT MURAL, DIALS, VAULT & SUMMIT TELESCOPE
  // ==========================================================================
  const rx = ASTRAL_CITADEL_POS.rotundaX; // -630
  const rz = ASTRAL_CITADEL_POS.rotundaZ; // -556
  const rFloorY = ASTRAL_CITADEL_POS.rotundaFloorY; // 30.2

  // Mosaic Floor + Colonnade Piers + Arched Wall Bays + Vault Chamber + Dome Drum
  const rotFloorGeo = new THREE.CylinderGeometry(
    ASTRAL_CITADEL_POS.rotundaOuterR,
    ASTRAL_CITADEL_POS.rotundaOuterR + 0.3,
    0.22,
    48
  );
  disposableGeometries.push(rotFloorGeo);
  const rotFloor = new THREE.Mesh(rotFloorGeo, starMosaicMat);
  rotFloor.position.set(rx, rFloorY - 0.08, rz);
  rotFloor.receiveShadow = !isSoftwareGl;
  rootGroup.add(rotFloor);

  for (const ang of [
    Math.PI * 0.25,
    Math.PI * 0.5,
    Math.PI * 0.75,
    Math.PI * 1.25,
    Math.PI * 1.5,
    Math.PI * 1.75,
  ]) {
    const px = rx + Math.sin(ang) * 10.9;
    const pz = rz + Math.cos(ang) * 10.9;
    addBox(rootGroup, limestoneMat, px, (rFloorY + sumY) * 0.5, pz, 2.7, sumY - rFloorY, 2.7, ang);
    addBox(rootGroup, brassMat, px, ugy, pz, 2.95, 0.32, 2.95, ang);
  }
  for (const [wx, wz] of [
    [rx - 7.8, rz + 7.6],
    [rx + 7.8, rz + 7.6],
    [rx - 7.8, rz - 7.6],
    [rx + 7.8, rz - 7.6],
  ] as const) {
    addBox(rootGroup, limestoneMat, wx, (rFloorY + sumY) * 0.5, wz, 4.4, sumY - rFloorY, 1.7);
  }

  // Sanctuary Vault Header Frieze (34.4..36.2m) + Constellation Alignment Hint Mural [3, 1, 2]
  addBox(rootGroup, limestoneMat, cx, rFloorY + 5.1, ASTRAL_CITADEL_POS.vaultGateZ, 12.2, 1.8, 1.05);
  addBox(rootGroup, brassMat, cx, rFloorY + 4.28, ASTRAL_CITADEL_POS.vaultGateZ + 0.05, 12.4, 0.2, 1.15);
  addBox(rootGroup, brassMat, cx, ugy + 0.05, ASTRAL_CITADEL_POS.vaultGateZ + 0.05, 12.4, 0.2, 1.15);

  const muralGroup = new THREE.Group();
  muralGroup.position.set(cx, rFloorY + 5.15, ASTRAL_CITADEL_POS.vaultGateZ + 0.56);
  addBox(muralGroup, graniteMat, 0, 0, 0, 4.4, 1.45, 0.16);
  addBox(muralGroup, brassMat, 0, 0, 0.06, 4.1, 1.25, 0.1);
  ASTRAL_DIAL_SOLUTION.forEach((pipCount, colIdx) => {
    const colX = (colIdx - 1) * 1.15;
    addBox(muralGroup, darkSlateMat, colX, 0, 0.12, 0.78, 1.05, 0.06);
    for (let p = 0; p < pipCount; p++) {
      addBox(muralGroup, dialGemLitMat, colX, -0.32 + p * 0.32, 0.16, 0.24, 0.22, 0.08);
    }
  });
  rootGroup.add(muralGroup);

  // North Sanctuary Vault Enclosure + Sinking Vault Gate + Vault Chest & Statues
  addBox(rootGroup, limestoneMat, ASTRAL_CITADEL_POS.vaultMinX - 0.6, (rFloorY + ugy) * 0.5, -569.3, 1.2, ugy - rFloorY, 9.2);
  addBox(rootGroup, limestoneMat, ASTRAL_CITADEL_POS.vaultMaxX + 0.6, (rFloorY + ugy) * 0.5, -569.3, 1.2, ugy - rFloorY, 9.2);
  addBox(rootGroup, limestoneMat, cx, (rFloorY + ugy) * 0.5, ASTRAL_CITADEL_POS.vaultMinZ - 0.6, 13.4, ugy - rFloorY, 1.2);
  addBox(rootGroup, limestoneMat, cx, rFloorY - 0.1, -569.3, 11.4, 0.2, 9.2, 0, false);

  const vaultGateGroup = new THREE.Group();
  vaultGateGroup.position.set(cx, 0, ASTRAL_CITADEL_POS.vaultGateZ);
  addBox(vaultGateGroup, darkBronzeMat, 0, rFloorY + 4.0, 0, 11.0, 0.42, 0.55);
  for (let bar = -4.5; bar <= 4.5; bar += 1.5) {
    addBox(vaultGateGroup, brassMat, bar, rFloorY + 2.1, 0, 0.28, 4.1, 0.28);
  }
  addBox(vaultGateGroup, cyanCrystalMat, 0, rFloorY + 2.1, 0, 1.1, 1.1, 0.42, Math.PI / 4);
  rootGroup.add(vaultGateGroup);

  if (!isSoftwareGl) {
    const rotundaLight = new THREE.PointLight(0x93c5fd, 0, 22, 1.4);
    rotundaLight.position.set(rx, rFloorY + 6.5, rz);
    rotundaLight.userData.baseIntensity = 2.6;
    rootGroup.add(rotundaLight);
    lanternLights.push(rotundaLight);
  }

  // Verdigris Copper Observatory Drum & Ceiling (open-cut Hatch around Ladder at -618.2, -556.0!)
  // Constructed cleanly in quadrant rings + hatch-excluded deck slabs so the ladder shaft is completely unobstructed.
  const domeSkirtGeo = new THREE.CylinderGeometry(12.6, 14.3, sumY - ugy - 0.2, 32, 1, true);
  disposableGeometries.push(domeSkirtGeo);
  const domeSkirt = new THREE.Mesh(domeSkirtGeo, verdigrisCopperMat);
  domeSkirt.position.set(rx, (ugy + sumY) * 0.5 - 0.1, rz);
  rootGroup.add(domeSkirt);

  // Summit Open-Air Deck: True Circular ExtrudeGeometry (r=12.6m) with clean East U-Notch around Ladder at (-618.2, -556.0)
  const deckR = ASTRAL_CITADEL_POS.summitDeckRadius;
  const notchHalf = 0.96;
  const notchAng = Math.asin(notchHalf / deckR);
  const hxInner = ASTRAL_CITADEL_LADDER.ladderX - rx - 0.92; // +10.88
  const deckShape = new THREE.Shape();
  deckShape.absarc(0, 0, deckR, notchAng, Math.PI * 2 - notchAng, false);
  deckShape.lineTo(hxInner, -notchHalf);
  deckShape.lineTo(hxInner, notchHalf);
  deckShape.closePath();

  const deckGeo = new THREE.ExtrudeGeometry(deckShape, {
    depth: 0.34,
    bevelEnabled: false,
    curveSegments: 48,
  });
  deckGeo.rotateX(-Math.PI / 2);
  disposableGeometries.push(deckGeo);
  const summitDeckMesh = new THREE.Mesh(deckGeo, limestoneMat);
  summitDeckMesh.position.set(rx, sumY - 0.34, rz);
  summitDeckMesh.receiveShadow = !isSoftwareGl;
  rootGroup.add(summitDeckMesh);

  // Brass Star-Chart Inlay Medallion on Summit Deck Center (offset +0.025m)
  const summitInlayGeo = new THREE.CircleGeometry(9.6, 48);
  summitInlayGeo.rotateX(-Math.PI / 2);
  disposableGeometries.push(summitInlayGeo);
  const summitInlay = new THREE.Mesh(summitInlayGeo, starMosaicMat);
  summitInlay.position.set(rx, sumY + 0.025, rz);
  rootGroup.add(summitInlay);

  // Brass Hatch Framing Coaming Around East Ladder Cutout
  addBox(rootGroup, brassMat, ASTRAL_CITADEL_LADDER.ladderX - 0.1, sumY + 0.05, rz - 0.98, 1.85, 0.14, 0.14);
  addBox(rootGroup, brassMat, ASTRAL_CITADEL_LADDER.ladderX - 0.1, sumY + 0.05, rz + 0.98, 1.85, 0.14, 0.14);
  addBox(rootGroup, brassMat, ASTRAL_CITADEL_LADDER.ladderX - 0.96, sumY + 0.05, rz, 0.14, 0.14, 2.04);

  // Summit Balustrade Ring Matching rotundaAndSummitBoxes()
  const railSegs = 12;
  const railR = ASTRAL_CITADEL_POS.summitDeckRadius - 0.35;
  const segW = 2 * railR * Math.tan(Math.PI / railSegs);
  for (let i = 0; i < railSegs; i++) {
    const ang = (i / railSegs) * Math.PI * 2;
    const sxPos = rx + Math.sin(ang) * railR;
    const szPos = rz + Math.cos(ang) * railR;
    if (Math.hypot(sxPos - ASTRAL_CITADEL_LADDER.ladderX, szPos - ASTRAL_CITADEL_LADDER.ladderZ) < 2.2) {
      continue;
    }
    addBox(rootGroup, brassMat, sxPos, sumY + 1.05, szPos, segW * 0.95, 0.12, 0.24, ang);
    addBox(rootGroup, darkBronzeMat, sxPos, sumY + 0.5, szPos, 0.22, 1.0, 0.22, ang);
  }

  // East Iron Ladder (ASTRAL_CITADEL_LADDER: 36.2m -> 43.2m)
  const ladH = ASTRAL_CITADEL_LADDER.maxY - ASTRAL_CITADEL_LADDER.minY + 0.6;
  for (const lzOff of [-0.36, 0.36]) {
    addBox(
      rootGroup,
      darkBronzeMat,
      ASTRAL_CITADEL_LADDER.ladderX,
      ASTRAL_CITADEL_LADDER.minY + ladH * 0.5,
      ASTRAL_CITADEL_LADDER.ladderZ + lzOff,
      0.1,
      ladH,
      0.1
    );
  }
  for (let ry = ASTRAL_CITADEL_LADDER.minY + 0.35; ry <= ASTRAL_CITADEL_LADDER.maxY + 0.35; ry += 0.42) {
    addBox(rootGroup, brassMat, ASTRAL_CITADEL_LADDER.ladderX, ry, ASTRAL_CITADEL_LADDER.ladderZ, 0.08, 0.08, 0.72);
  }

  // 3 Interactive Meridian Dials (ASTRAL_CITADEL_DIALS)
  const dialVisuals: IAstralDialVisual[] = [];
  const dialDiscGeo = new THREE.CylinderGeometry(0.95, 1.05, 0.16, 18);
  const dialGemGeo = new THREE.OctahedronGeometry(0.14, 0);
  disposableGeometries.push(dialDiscGeo, dialGemGeo);

  for (const d of ASTRAL_CITADEL_DIALS) {
    addBox(rootGroup, graniteMat, d.x, d.y + 0.55, d.z, 1.5, 1.1, 1.5);
    addBox(rootGroup, brassMat, d.x, d.y + 1.16, d.z, 1.65, 0.14, 1.65);

    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(d.x, d.y + 1.32, d.z);
    const disc = new THREE.Mesh(dialDiscGeo, darkBronzeMat);
    const ptr = new THREE.Mesh(unitBox, cyanCrystalMat);
    ptr.scale.set(0.18, 0.14, 0.85);
    ptr.position.set(0, 0.14, 0.35);
    wheelGroup.add(disc, ptr);
    rootGroup.add(wheelGroup);

    const gemMeshes: THREE.Mesh[] = [];
    for (let g = 0; g < ASTRAL_DIAL_STEPS; g++) {
      const ang = (g / ASTRAL_DIAL_STEPS) * Math.PI * 2;
      const gm = new THREE.Mesh(dialGemGeo, dialGemDimMat);
      gm.position.set(d.x + Math.sin(ang) * 0.78, d.y + 1.48, d.z + Math.cos(ang) * 0.78);
      rootGroup.add(gm);
      gemMeshes.push(gm);
    }
    dialVisuals.push({ dialIndex: d.dialIndex, wheelGroup, gemMeshes });
  }

  // Interactive Chests (ASTRAL_CITADEL_CHESTS) with Animated Hinged Lids
  const chestVisuals: IAstralChestVisual[] = [];
  const lidGeo = new THREE.CylinderGeometry(0.48, 0.48, 1.45, 10, 1, false, 0, Math.PI);
  lidGeo.rotateZ(Math.PI / 2);
  disposableGeometries.push(lidGeo);

  for (const chest of ASTRAL_CITADEL_CHESTS) {
    const cg = new THREE.Group();
    cg.position.set(chest.x, chest.y, chest.z);
    if (chest.id === 'chest-astral-archery') cg.rotation.y = Math.PI / 2;
    addBox(cg, graniteMat, 0, 0.08, 0, 1.62, 0.16, 1.12);
    addBox(cg, darkTimberMat, 0, 0.44, 0, 1.45, 0.56, 0.94);

    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.72, -0.45);
    const lidMesh = new THREE.Mesh(lidGeo, timberMat);
    lidMesh.position.set(0, 0, 0.45);
    const band = new THREE.Mesh(unitBox, brassMat);
    band.scale.set(1.5, 0.14, 0.98);
    band.position.set(0, 0, 0.45);
    const lockMesh = new THREE.Mesh(unitBox, cyanCrystalMat);
    lockMesh.scale.set(0.24, 0.28, 0.18);
    lockMesh.position.set(0, 0, 0.92);
    lidPivot.add(lidMesh, band, lockMesh);
    cg.add(lidPivot);
    rootGroup.add(cg);

    chestVisuals.push({ id: chest.id, lidPivot, lockMesh, currentAngle: 0 });
  }

  // ==========================================================================
  // 10) ARTICULATED EQUATORIAL SUMMIT TELESCOPE (ASTRAL_SUMMIT_TELESCOPE)
  // ==========================================================================
  const scopeBase = new THREE.Group();
  scopeBase.position.set(
    ASTRAL_SUMMIT_TELESCOPE.x,
    ASTRAL_SUMMIT_TELESCOPE.y,
    ASTRAL_SUMMIT_TELESCOPE.z
  );
  addBox(scopeBase, graniteMat, 0, 0.45, 0, 1.65, 0.9, 1.65);
  addBox(scopeBase, brassMat, 0, 1.0, 0, 1.8, 0.2, 1.8);
  const scopeForkGeo = new THREE.CylinderGeometry(0.18, 0.26, 1.45, 10);
  const scopeTubeGeo = new THREE.CylinderGeometry(0.32, 0.44, 3.8, 16);
  scopeTubeGeo.rotateX(Math.PI / 2);
  const scopeLensGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.24, 16);
  scopeLensGeo.rotateX(Math.PI / 2);
  disposableGeometries.push(scopeForkGeo, scopeTubeGeo, scopeLensGeo);

  const fork = new THREE.Mesh(scopeForkGeo, darkBronzeMat);
  fork.position.y = 1.68;
  scopeBase.add(fork);

  const scopeHead = new THREE.Group();
  scopeHead.position.set(0, 2.35, 0);
  const tube = new THREE.Mesh(scopeTubeGeo, brassMat);
  const objectiveRing = new THREE.Mesh(scopeLensGeo, verdigrisCopperMat);
  objectiveRing.position.z = 1.85;
  const lensGlass = new THREE.Mesh(scopeLensGeo, cyanCrystalMat);
  lensGlass.scale.set(0.85, 0.85, 0.4);
  lensGlass.position.z = 1.98;
  scopeHead.add(tube, objectiveRing, lensGlass);
  scopeBase.add(scopeHead);
  rootGroup.add(scopeBase);

  const defaultScopeView = telescopeViewFor(ASTRAL_SUMMIT_TELESCOPE);
  scopeHead.lookAt(
    defaultScopeView.lookX,
    defaultScopeView.lookY,
    defaultScopeView.lookZ
  );

  // Distance culling registration for entire Citadel complex
  distanceCulledObjects.push({
    obj: rootGroup,
    cx,
    cz,
    radius: 135,
    maxDist: VIEW_DISTANCE + 80,
  });
  distanceCulledObjects.push({
    obj: trailCairnsGroup,
    cx: -500,
    cz: -380,
    radius: 165,
    maxDist: VIEW_DISTANCE + 80,
  });

  // ==========================================================================
  // PER-FRAME UPDATE CALLBACK
  // ==========================================================================
  const updateAstralCitadel = (
    elapsedTime: number,
    _playerX: number,
    _playerZ: number,
    openDoorIds?: ReadonlySet<string>,
    openedChestIds?: readonly string[]
  ): void => {
    // Animate Gatehouse Sun-Wheel & Courtyard Armillary Sphere
    sunWheelGroup.rotation.z = elapsedTime * 0.28;
    armRing1.rotation.y = elapsedTime * 0.35;
    armRing2.rotation.z = -elapsedTime * 0.46;
    armRing3.rotation.x = elapsedTime * 0.55;
    armCrystal.rotation.y = elapsedTime * 0.85;
    armCrystal.position.y = Math.sin(elapsedTime * 1.9) * 0.24;

    // Sync Meridian Dials & Sinking Vault Gate
    const puzzle = getAstralCitadelPuzzleState();
    const unlocked = isAstralVaultUnlocked();
    for (const dv of dialVisuals) {
      const step = puzzle.dials[dv.dialIndex] ?? 0;
      const targetRot = (step / ASTRAL_DIAL_STEPS) * Math.PI * 2;
      dv.wheelGroup.rotation.y += (targetRot - dv.wheelGroup.rotation.y) * 0.16;
      for (let g = 0; g < dv.gemMeshes.length; g++) {
        dv.gemMeshes[g].material = g < step ? dialGemLitMat : dialGemDimMat;
      }
    }
    const targetGateY = unlocked ? -4.35 : 0.0;
    vaultGateGroup.position.y += (targetGateY - vaultGateGroup.position.y) * 0.08;

    // Animate Chest Lids when opened or toggled
    for (const cv of chestVisuals) {
      const isOpen =
        Boolean(openedChestIds?.includes(cv.id)) || Boolean(openDoorIds?.has(cv.id));
      const targetAngle = isOpen ? -1.18 : 0.0;
      if (Math.abs(targetAngle - cv.currentAngle) > 0.002) {
        cv.currentAngle += (targetAngle - cv.currentAngle) * 0.2;
        cv.lidPivot.rotation.x = cv.currentAngle;
      }
      cv.lockMesh.visible = !isOpen;
    }

    // Sync Summit Observatory Telescope Aim
    const aim = getTelescopeRuntimeAim();
    const isLooking = aim.id === ASTRAL_SUMMIT_TELESCOPE.id;
    scopeBase.visible = !isLooking;
    if (isLooking) {
      const aimed = aimedTelescopeLookPoint(defaultScopeView, aim.yaw, aim.pitch);
      scopeHead.lookAt(aimed.lookX, aimed.lookY, aimed.lookZ);
    }
  };

  return { rootGroup, updateAstralCitadel };
}
// #endregion
