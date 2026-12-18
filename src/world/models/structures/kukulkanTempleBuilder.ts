// ============================================================================
// MODULE: World / Models / Structures / Kukulkan-Angkor Jungle Temple Builder
// DESIGN: Emerald Step-Temple Citadel at (-560, 880) combining Angkor Wat's
//         108m Cosmic Lotus Moat, 7-Headed Naga Serpent Causeway, 3-Spire Carved
//         Khmer Gopura Gatehouse, 3 Concentric Walkable Terraces & 5 Mount Meru
//         Lotus-Bud Prasat Towers, with Chichen Itza's Feathered Serpent Stairs,
//         Enterable Jade-King Sanctum Vault (reused ded_king_skelton.glb),
//         Great Pok-ta-Pok Ballcourt, Jaguar Warrior Pavilion, Terraced Sacred
//         Cenote + Cliffside Waterfall, and 3-Stall Jungle Bazaar (SRP)
// SUMMARY: Pure monumental adventure architecture with zero telescopes, zero
//          puzzles, zero archery targets, and strict zero-Z-fighting geometry.
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import * as THREE from 'three';
import {
  KUKULKAN_BEDS,
  KUKULKAN_CHESTS,
  KUKULKAN_JUNGLE_PALMS,
  KUKULKAN_MERCHANT_STALLS,
  KUKULKAN_TEMPLE_POS,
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
export interface IKukulkanTempleBuildResult {
  updateKukulkanTemple: (elapsedTime: number, openedChestIds?: readonly string[]) => void;
}
// #endregion

// ======================== PROCEDURAL TEXTURE HELPERS ======================== \\
// #region Procedural Texture Helpers
function createKhmerSandstoneTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#9b8c6e';
  ctx.fillRect(0, 0, 512, 512);

  const rows = 8;
  const cols = 4;
  const rowH = 512 / rows;
  const colW = 512 / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const bx = c * colW + offset;
      const by = r * rowH;
      const warm = ((r * 29 + (c + 3) * 19) % 28) - 14;
      const moss = ((r * 13 + (c + 5) * 41) % 5) === 0 ? 12 : 0;
      ctx.fillStyle = `rgb(${152 + warm - moss}, ${140 + warm + Math.floor(moss * 0.5)}, ${104 + warm - moss})`;
      ctx.fillRect(bx + 2, by + 2, colW - 4, rowH - 4);

      ctx.fillStyle = 'rgba(225, 212, 175, 0.14)';
      ctx.fillRect(bx + 3, by + 3, colW - 6, 4);
      ctx.fillStyle = 'rgba(42, 48, 32, 0.22)';
      ctx.fillRect(bx + 3, by + rowH - 6, colW - 6, 3);
    }
  }

  for (let i = 0; i < 700; i++) {
    const sx = (i * 89) % 512;
    const sy = (i * 151) % 512;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(48, 92, 44, 0.22)' : 'rgba(55, 48, 36, 0.16)';
    ctx.fillRect(sx, sy, 3, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 3);
  return tex;
}

function createJungleFlagstoneTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#4e5d3e';
  ctx.fillRect(0, 0, 512, 512);

  const grid = 6;
  const step = 512 / grid;
  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      const tone = ((r * 31 + c * 17) % 24) - 12;
      ctx.fillStyle = `rgb(${156 + tone}, ${142 + tone}, ${106 + Math.floor(tone * 0.7)})`;
      ctx.fillRect(c * step + 3, r * step + 3, step - 6, step - 6);
      ctx.fillStyle = 'rgba(54, 96, 46, 0.18)';
      ctx.fillRect(c * step + 4, r * step + step - 8, step - 8, 4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  return tex;
}

function createMayaFriezeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#8b7a5e';
  ctx.fillRect(0, 0, 512, 256);

  // Jade emerald & sunlit gold stepped Maya fret bands
  ctx.fillStyle = '#0f766e';
  ctx.fillRect(0, 10, 512, 18);
  ctx.fillRect(0, 228, 512, 18);
  ctx.fillStyle = '#d97706';
  ctx.fillRect(0, 32, 512, 7);
  ctx.fillRect(0, 217, 512, 7);

  for (let i = 0; i < 8; i++) {
    const x0 = i * 64 + 6;
    ctx.strokeStyle = '#3f3728';
    ctx.lineWidth = 3;
    ctx.strokeRect(x0, 48, 52, 160);

    // Stepped Quetzal diamond motif
    ctx.fillStyle = i % 2 === 0 ? '#047857' : '#b45309';
    ctx.beginPath();
    ctx.moveTo(x0 + 26, 64);
    ctx.lineTo(x0 + 44, 128);
    ctx.lineTo(x0 + 26, 192);
    ctx.lineTo(x0 + 8, 128);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#facc15';
    ctx.fillRect(x0 + 20, 122, 12, 12);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(4, 1);
  return tex;
}

function createWaterfallRibbonTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, 'rgba(20, 184, 166, 0.35)');
  grad.addColorStop(0.2, 'rgba(103, 232, 249, 0.72)');
  grad.addColorStop(0.5, 'rgba(224, 242, 254, 0.92)');
  grad.addColorStop(0.8, 'rgba(103, 232, 249, 0.72)');
  grad.addColorStop(1, 'rgba(20, 184, 166, 0.35)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  for (let i = 0; i < 160; i++) {
    const x = ((i * 37) % 230) + 12;
    const y = (i * 71) % 480;
    const h = 24 + ((i * 19) % 44);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.52)' : 'rgba(45,212,191,0.45)';
    ctx.fillRect(x, y, 4 + (i % 5), h);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2);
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

// ======================== BUILDER ======================== \\
// #region Builder
export function buildKukulkanTempleModel(ctx: IWorldModelBuildContext): IKukulkanTempleBuildResult {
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

  const K = KUKULKAN_TEMPLE_POS;
  const rootGroup = new THREE.Group();
  rootGroup.name = 'kukulkan-angkor-complex';

  // ---------------- Textures & Materials ---------------- \\
  const sandstoneTex = createKhmerSandstoneTexture();
  const flagstoneTex = createJungleFlagstoneTexture();
  const friezeTex = createMayaFriezeTexture();
  const waterfallTex = createWaterfallRibbonTexture();
  disposableTextures.push(sandstoneTex, flagstoneTex, friezeTex, waterfallTex);

  const sandstoneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: sandstoneTex,
    bumpMap: textures.rockBump,
    bumpScale: 0.055,
    roughness: 0.86,
    metalness: 0.04,
  });

  const flagstoneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: flagstoneTex,
    roughness: 0.84,
    metalness: 0.04,
  });

  const friezeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: friezeTex,
    roughness: 0.78,
    metalness: 0.08,
  });

  const jadeStoneMat = new THREE.MeshStandardMaterial({
    color: 0x0f766e,
    roughness: 0.42,
    metalness: 0.2,
  });

  const brightJadeMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x065f46,
    emissiveIntensity: 0.26,
    roughness: 0.34,
    metalness: 0.24,
  });

  const sunGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xb45309,
    emissiveIntensity: 0.36,
    roughness: 0.28,
    metalness: 0.48,
  });

  const basaltMat = new THREE.MeshStandardMaterial({
    color: 0x2d332d,
    map: textures.rockAlbedo,
    roughness: 0.82,
    metalness: 0.1,
  });

  const mossyRockMat = new THREE.MeshStandardMaterial({
    color: 0x3b4d36,
    map: textures.rockAlbedo,
    roughness: 0.9,
    metalness: 0.04,
  });

  const crimsonRunnerMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    roughness: 0.82,
    metalness: 0.04,
  });

  const cedarWoodMat = new THREE.MeshStandardMaterial({
    color: 0x5c3416,
    map: textures.timberAlbedo,
    roughness: 0.76,
    metalness: 0.05,
  });

  const moatWaterMat = new THREE.MeshStandardMaterial({
    color: 0x0d9488,
    emissive: 0x064e4b,
    emissiveIntensity: 0.28,
    roughness: 0.12,
    metalness: 0.18,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
  });

  const waterfallMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: waterfallTex,
    emissive: 0x2dd4bf,
    emissiveIntensity: 0.32,
    roughness: 0.18,
    transparent: true,
    opacity: 0.86,
    side: THREE.DoubleSide,
  });

  const flameGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffedd5,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });

  const lotusPadMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.78 });
  const lotusBloomMat = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    emissive: 0xbe185d,
    emissiveIntensity: 0.25,
    roughness: 0.55,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.38, metalness: 0.72 });
  const palmBarkMat = new THREE.MeshStandardMaterial({ color: 0x6b4b30, map: textures.timberAlbedo, roughness: 0.9 });
  const palmFrondMat = new THREE.MeshStandardMaterial({ color: 0x2f7d32, roughness: 0.74, side: THREE.DoubleSide });
  const merchantSkinMat = new THREE.MeshStandardMaterial({ color: 0xb97a4b, roughness: 0.72 });
  const ivoryClothMat = new THREE.MeshStandardMaterial({ color: 0xf4ebd3, roughness: 0.8 });
  const terracottaMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.72, metalness: 0.05 });
  const crystalCyanMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0369a1, emissiveIntensity: 0.45, roughness: 0.16, metalness: 0.3 });
  const amethystMat = new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0x6b21a8, emissiveIntensity: 0.35, roughness: 0.18, metalness: 0.25 });

  disposableMaterials.push(
    sandstoneMat,
    flagstoneMat,
    friezeMat,
    jadeStoneMat,
    brightJadeMat,
    sunGoldMat,
    basaltMat,
    mossyRockMat,
    crimsonRunnerMat,
    cedarWoodMat,
    moatWaterMat,
    waterfallMat,
    flameGlowMat,
    lotusPadMat,
    lotusBloomMat,
    bronzeMat,
    palmBarkMat,
    palmFrondMat,
    merchantSkinMat,
    ivoryClothMat,
    terracottaMat,
    crystalCyanMat,
    amethystMat
  );

  // ---------------- Primitive Factory Helpers ---------------- \\
  const unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  const unitCylGeo = new THREE.CylinderGeometry(1, 1, 1, 10);
  const sphereGeo = new THREE.SphereGeometry(0.5, 10, 8);
  disposableGeometries.push(unitBoxGeo, unitCylGeo, sphereGeo);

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
    cast = !isSoftwareGl
  ) => {
    const m = new THREE.Mesh(unitBoxGeo, mat);
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    if (rotY !== 0) m.rotation.y = rotY;
    m.castShadow = cast;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  const addCylinder = (
    parent: THREE.Object3D,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    cast = !isSoftwareGl
  ) => {
    const m = new THREE.Mesh(unitCylGeo, mat);
    m.scale.set(r, h, r);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  const addBrazier = (parent: THREE.Object3D, x: number, y: number, z: number, scale = 1.0) => {
    const bg = new THREE.Group();
    bg.position.set(x, y, z);
    bg.scale.setScalar(scale);
    addBox(bg, basaltMat, 0, 0.35, 0, 0.88, 0.7, 0.88);
    addCylinder(bg, bronzeMat, 0, 0.92, 0, 0.44, 0.42);
    const flame = new THREE.Mesh(sphereGeo, flameGlowMat);
    flame.scale.set(0.45, 0.72, 0.45);
    flame.position.set(0, 1.32, 0);
    flame.castShadow = false;
    bg.add(flame);
    parent.add(bg);
    return bg;
  };

  /**
   * Builds a multi-tier carved Angkor Prasat lotus-bud sandstone tower crown
   * (non-overlapping recessed receding bands ending in a gilded finial).
   */
  const addPrasatLotusTower = (
    parent: THREE.Object3D,
    x: number,
    baseY: number,
    z: number,
    halfW: number,
    totalH: number
  ) => {
    const tg = new THREE.Group();
    tg.position.set(x, baseY, z);
    const tiers = 5;
    let curY = 0;
    for (let t = 0; t < tiers; t++) {
      const ratio = 1.0 - t * 0.17;
      const tierW = halfW * 2.0 * ratio;
      const tierH = (totalH * 0.76) / tiers;
      addBox(tg, t % 2 === 0 ? sandstoneMat : friezeMat, 0, curY + tierH * 0.5, 0, tierW, tierH, tierW);
      // Corner lotus antefix projections slightly outward & separated vertically
      const cornOff = tierW * 0.44;
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          addBox(tg, jadeStoneMat, sx * cornOff, curY + tierH * 0.78, sz * cornOff, 0.34 * ratio, tierH * 0.45, 0.34 * ratio);
        }
      }
      curY += tierH;
    }
    // Tapering lotus-bud pinnacle & gilded trident finial
    const tipH = totalH * 0.24;
    addBox(tg, brightJadeMat, 0, curY + tipH * 0.28, 0, halfW * 0.42, tipH * 0.56, halfW * 0.42);
    addCylinder(tg, sunGoldMat, 0, curY + tipH * 0.78, 0, halfW * 0.1, tipH * 0.44);
    const orb = new THREE.Mesh(sphereGeo, sunGoldMat);
    orb.scale.setScalar(halfW * 0.22);
    orb.position.set(0, curY + tipH, 0);
    tg.add(orb);
    parent.add(tg);
  };

  /** Builds a multi-headed sculpted Khmer Naga Cobra Hood statue facing a yaw angle. */
  const addNagaSerpentHead = (parent: THREE.Object3D, x: number, y: number, z: number, yaw: number) => {
    const ng = new THREE.Group();
    ng.position.set(x, y, z);
    ng.rotation.y = yaw;
    addBox(ng, sandstoneMat, 0, 0.55, 0, 1.1, 1.1, 1.2);
    // Fan of 7 sculpted cobra hood crests behind main serpent head
    for (let i = -3; i <= 3; i++) {
      const ang = i * 0.22;
      const hx = Math.sin(ang) * 0.62;
      const hy = 1.65 + Math.cos(ang) * 0.68;
      addBox(ng, i === 0 ? brightJadeMat : jadeStoneMat, hx, hy, -0.15, 0.22, 0.92, 0.26, -ang * 0.35);
    }
    addBox(ng, sandstoneMat, 0, 1.45, 0.25, 0.58, 0.55, 0.75);
    addBox(ng, sunGoldMat, -0.18, 1.56, 0.64, 0.12, 0.12, 0.1);
    addBox(ng, sunGoldMat, 0.18, 1.56, 0.64, 0.12, 0.12, 0.1);
    parent.add(ng);
  };

  /** Mounts a carved stone static sentinel guardian on a stepped jade-trimmed plinth. */
  const mountStaticGuardian = (
    kind: 'warrior-monk' | 'dwarf-warrior',
    wx: number,
    wy: number,
    wz: number,
    yaw: number,
    tintHex: number,
    scale = 1.55
  ) => {
    addBox(rootGroup, sandstoneMat, wx, wy + 0.48, wz, 1.65, 0.96, 1.65);
    addBox(rootGroup, brightJadeMat, wx, wy + 1.0, wz, 1.45, 0.08, 1.45);
    try {
      const sentinel = createStaticStatue({
        kind,
        pose: { clip: 'idle', atSeconds: 0.3 },
        scale,
        tintHex,
        weaponVisible: true,
        castShadow: !isSoftwareGl,
        receiveShadow: !isSoftwareGl,
      });
      sentinel.group.position.set(wx, wy + 1.04, wz);
      sentinel.group.rotation.y = yaw;
      rootGroup.add(sentinel.group);
    } catch {
      addBox(rootGroup, jadeStoneMat, wx, wy + 2.1, wz, 0.85, 2.1, 0.85, yaw);
    }
  };

  // ============================================================================
  // 1) COSMIC LOTUS MOAT, STONE BASIN WALLS & 3 CARDINAL CAUSEWAY BRIDGES
  // ============================================================================
  // 4 Non-overlapping water quads framing the 84m x 84m Inner Sanctuary Island (waterY = 4.10m)
  const addWaterStrip = (x: number, z: number, w: number, d: number) => {
    const wg = new THREE.PlaneGeometry(w, d, 1, 1);
    wg.rotateX(-Math.PI / 2);
    disposableGeometries.push(wg);
    const wm = new THREE.Mesh(wg, moatWaterMat);
    wm.position.set(x, K.moatWaterY, z);
    wm.receiveShadow = true;
    rootGroup.add(wm);
    return wm;
  };
  const waterMeshes: THREE.Mesh[] = [
    addWaterStrip(K.x, K.z - 48.0, 108.0, 12.0), // North Moat Strip (z: 826..838)
    addWaterStrip(K.x, K.z + 48.0, 108.0, 12.0), // South Moat Strip (z: 922..934)
    addWaterStrip(K.x - 48.0, K.z, 12.0, 84.0), // West Moat Strip (x: -614..-602, z: 838..922)
    addWaterStrip(K.x + 48.0, K.z, 12.0, 84.0), // East Moat Strip (x: -518..-506, z: 838..922)
  ];

  // Outer Moat Sandstone Retaining Curbs + Inner Island Raised Sandstone Plinth (y = 4.68m)
  addBox(rootGroup, flagstoneMat, K.x, K.islandDeckY - 0.24, K.z, K.moatInnerHalf * 2.0, 0.48, K.moatInnerHalf * 2.0);
  // Crisp stone retaining wall lip dropping into the moat water (Inner Island & Outer Rim, corner-disjoint)
  addBox(rootGroup, basaltMat, K.x, K.moatBedY + 1.1, K.z - K.moatInnerHalf, K.moatInnerHalf * 2.0, 2.2, 0.5);
  addBox(rootGroup, basaltMat, K.x, K.moatBedY + 1.1, K.z + K.moatInnerHalf, K.moatInnerHalf * 2.0, 2.2, 0.5);
  addBox(rootGroup, basaltMat, K.x - K.moatInnerHalf, K.moatBedY + 1.1, K.z, 0.5, 2.2, K.moatInnerHalf * 2.0 - 0.55);
  addBox(rootGroup, basaltMat, K.x + K.moatInnerHalf, K.moatBedY + 1.1, K.z, 0.5, 2.2, K.moatInnerHalf * 2.0 - 0.55);
  addBox(rootGroup, basaltMat, K.x, K.moatBedY + 1.24, K.z - K.moatOuterHalf, K.moatOuterHalf * 2.0 + 0.6, 2.48, 0.62);
  addBox(rootGroup, basaltMat, K.x, K.moatBedY + 1.24, K.z + K.moatOuterHalf, K.moatOuterHalf * 2.0 + 0.6, 2.48, 0.62);
  addBox(rootGroup, basaltMat, K.x - K.moatOuterHalf, K.moatBedY + 1.24, K.z, 0.62, 2.48, K.moatOuterHalf * 2.0 - 0.65);
  addBox(rootGroup, basaltMat, K.x + K.moatOuterHalf, K.moatBedY + 1.24, K.z, 0.62, 2.48, K.moatOuterHalf * 2.0 - 0.65);

  // Floating Pink & White Lotus Blossoms across the Cosmic Moat
  const lotusClusters: Array<{ mesh: THREE.Object3D; baseY: number; phase: number }> = [];
  for (let i = 0; i < 24; i++) {
    const side = i % 4;
    let lx = K.x;
    let lz = K.z;
    const tAlong = (((i * 37) % 80) - 40);
    if (side === 0) {
      lx = K.x + tAlong;
      lz = K.z - 48.0 + ((i % 3) - 1) * 2.6;
    } else if (side === 1) {
      lx = K.x + tAlong;
      lz = K.z + 48.0 + ((i % 3) - 1) * 2.6;
    } else if (side === 2) {
      lx = K.x - 48.0 + ((i % 3) - 1) * 2.6;
      lz = K.z + tAlong;
    } else {
      lx = K.x + 48.0 + ((i % 3) - 1) * 2.6;
      lz = K.z + tAlong;
    }
    // Skip bridges
    if (Math.abs(lx - K.x) < 6.0 || Math.abs(lz - K.z) < 6.0) continue;
    const lg = new THREE.Group();
    lg.position.set(lx, K.moatWaterY + 0.03, lz);
    addCylinder(lg, lotusPadMat, 0, 0, 0, 0.85, 0.04, false);
    const flower = new THREE.Mesh(sphereGeo, lotusBloomMat);
    flower.scale.set(0.36, 0.28, 0.36);
    flower.position.set(0, 0.14, 0);
    lg.add(flower);
    rootGroup.add(lg);
    lotusClusters.push({ mesh: lg, baseY: K.moatWaterY + 0.03, phase: i * 0.7 });
  }

  // 3 Causeway Stone Bridges (East Naga Causeway, North Warrior Bridge, South Cenote Bridge)
  const buildCausewayBridge = (
    cx: number,
    cz: number,
    w: number,
    d: number,
    isEastWest: boolean,
    withNagaSerpents: boolean
  ) => {
    const bg = new THREE.Group();
    bg.position.set(cx, 0, cz);
    // Stone Bridge Deck & Arch Piers
    addBox(bg, sandstoneMat, 0, K.bridgeDeckY - 0.16, 0, w, 0.36, d);
    addBox(bg, crimsonRunnerMat, 0, K.bridgeDeckY + 0.04, 0, isEastWest ? w - 0.4 : 4.2, 0.04, isEastWest ? 4.2 : d - 0.4);
    for (const pOff of [-3.2, 3.2]) {
      addBox(
        bg,
        basaltMat,
        isEastWest ? pOff : 0,
        (K.moatBedY + K.bridgeDeckY) * 0.5,
        isEastWest ? 0 : pOff,
        isEastWest ? 1.4 : w - 0.4,
        K.bridgeDeckY - K.moatBedY,
        isEastWest ? d - 0.4 : 1.4
      );
    }
    // Side Balustrades
    for (const s of [-1, 1]) {
      addBox(
        bg,
        friezeMat,
        isEastWest ? 0 : s * K.bridgeHalfW,
        K.bridgeDeckY + 0.52,
        isEastWest ? s * K.bridgeHalfW : 0,
        isEastWest ? w : 0.52,
        1.04,
        isEastWest ? 0.52 : d
      );
      if (withNagaSerpents) {
        addNagaSerpentHead(bg, w * 0.5 - 0.4, K.bridgeDeckY + 0.3, s * K.bridgeHalfW, Math.PI * 0.5);
        addBrazier(bg, 0, K.bridgeDeckY + 0.9, s * K.bridgeHalfW, 0.72);
      }
    }
    rootGroup.add(bg);
  };
  buildCausewayBridge(K.x + 48.0, K.z, 12.6, K.bridgeHalfW * 2.0 + 0.6, true, true);
  buildCausewayBridge(K.x, K.z - 48.0, K.bridgeHalfW * 2.0 + 0.6, 12.6, false, false);
  buildCausewayBridge(K.x, K.z + 48.0, K.bridgeHalfW * 2.0 + 0.6, 12.6, false, false);

  // ============================================================================
  // 2) EAST ARRIVAL PLAZA, 3-SPIRE KHMER GOPURA GATEHOUSE & 3 JUNGLE BAZAAR SHOPS
  // ============================================================================
  // Raised Flagstone East Arrival Courtyard (y = 4.60m -> +8cm above terrainBaseY)
  addBox(
    rootGroup,
    flagstoneMat,
    (K.eastPlazaMinX + K.eastPlazaMaxX) * 0.5,
    K.plazaDeckY - 0.16,
    K.z,
    K.eastPlazaMaxX - K.eastPlazaMinX,
    0.32,
    K.eastPlazaMaxZ - K.eastPlazaMinZ
  );
  const trailBevel = addBox(
    rootGroup,
    flagstoneMat,
    K.eastPlazaMaxX + 0.9,
    K.plazaDeckY - 0.11,
    K.z,
    1.8,
    0.16,
    K.eastPlazaMaxZ - K.eastPlazaMinZ
  );
  trailBevel.rotation.z = -0.04;
  // Crimson Ceremonial Processional Carpet leading into the Naga Bridge
  addBox(rootGroup, crimsonRunnerMat, -492.0, K.plazaDeckY + 0.035, K.z, 28.0, 0.04, 4.4);
  addBrazier(rootGroup, -479.5, K.plazaDeckY, K.z - 4.2, 1.0);
  addBrazier(rootGroup, -479.5, K.plazaDeckY, K.z + 4.2, 1.0);

  // East 3-Spire Carved Khmer Gopura Gatehouse astride Western Bridgehead
  const gopuraXMid = (K.gopuraMinX + K.gopuraMaxX) * 0.5;
  const gopuraArchZ = K.gopuraPortalHalfW;
  // North & South Flanking Piers
  addBox(rootGroup, sandstoneMat, gopuraXMid, (K.islandDeckY + K.gopuraCeilingY) * 0.5, K.z - 6.0, 5.0, K.gopuraCeilingY - K.islandDeckY, 6.0);
  addBox(rootGroup, sandstoneMat, gopuraXMid, (K.islandDeckY + K.gopuraCeilingY) * 0.5, K.z + 6.0, 5.0, K.gopuraCeilingY - K.islandDeckY, 6.0);
  // Vaulted Portal Over-Lintel & Carved Naga Pediment
  addBox(rootGroup, friezeMat, gopuraXMid, K.gopuraCeilingY + 0.9, K.z, 5.0, 1.8, gopuraArchZ * 2.0 + 12.0);
  addBox(rootGroup, jadeStoneMat, gopuraXMid + 2.58, K.gopuraCeilingY + 0.45, K.z, 0.14, 1.0, 6.4);
  // 3 Crowning Lotus Prasat Spires (Central High Spire + Twin Wing Spires)
  addPrasatLotusTower(rootGroup, gopuraXMid, K.gopuraCeilingY + 1.8, K.z, 2.3, 6.8);
  addPrasatLotusTower(rootGroup, gopuraXMid, K.gopuraCeilingY + 1.8, K.z - 6.2, 1.75, 4.9);
  addPrasatLotusTower(rootGroup, gopuraXMid, K.gopuraCeilingY + 1.8, K.z + 6.2, 1.75, 4.9);

  // Twin Warrior-Monk Carved Jade-Stone Gopura Sentinels
  mountStaticGuardian('warrior-monk', -512.0, K.islandDeckY, 874.2, Math.PI * 0.5, 0x2dd4bf, 1.6);
  mountStaticGuardian('warrior-monk', -512.0, K.islandDeckY, 885.8, Math.PI * 0.5, 0x2dd4bf, 1.6);

  // 3 Specialized Jungle Bazaar Merchant Pavilions
  const merchantArms: THREE.Group[] = [];
  const npcTorsoGeo = new THREE.CylinderGeometry(0.24, 0.28, 0.68, 8);
  const npcHeadGeo = new THREE.SphereGeometry(0.18, 10, 10);
  const npcCrownGeo = new THREE.CylinderGeometry(0.26, 0.2, 0.22, 8);
  const npcArmGeo = new THREE.CylinderGeometry(0.065, 0.055, 0.48, 8);
  npcArmGeo.translate(0, -0.2, 0);
  disposableGeometries.push(npcTorsoGeo, npcHeadGeo, npcCrownGeo, npcArmGeo);

  for (let sIdx = 0; sIdx < KUKULKAN_MERCHANT_STALLS.length; sIdx++) {
    const stall = KUKULKAN_MERCHANT_STALLS[sIdx];
    const stGroup = new THREE.Group();
    stGroup.position.set(stall.x, stall.y, stall.z);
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

    addBox(stGroup, sandstoneMat, 0, 0.08, 0, 4.4, 0.16, 3.2);
    for (const px of [-2.0, 2.0]) {
      for (const pz of [-1.35, 1.35]) {
        addBox(stGroup, cedarWoodMat, px, 1.65, pz, 0.16, 3.1, 0.16);
      }
    }
    const roofMesh = addBox(stGroup, awningMat, 0, 3.25, 0, 4.7, 0.1, 3.6, 0, !isSoftwareGl);
    roofMesh.rotation.x = 0.16;
    addBox(stGroup, awningMat, 0, 2.71, 1.65, 4.6, 0.42, 0.06, 0, false);

    // Carved Jade & Cedar Counter
    addBox(stGroup, cedarWoodMat, 0, 0.56, 0.55, 3.9, 0.92, 0.92);
    addBox(stGroup, sandstoneMat, 0, 1.05, 0.55, 4.05, 0.1, 1.02);

    if (stall.shopType === 'swords') {
      addBox(stGroup, jadeStoneMat, -0.75, 1.24, 0.55, 0.9, 0.1, 0.28, 0.15);
      addBox(stGroup, sunGoldMat, 0.55, 1.24, 0.55, 0.85, 0.08, 0.16, -0.2);
      addBox(stGroup, basaltMat, 1.35, 1.45, -0.9, 0.7, 1.6, 0.24);
    } else if (stall.shopType === 'stone') {
      addBox(stGroup, brightJadeMat, -0.8, 1.26, 0.55, 0.34, 0.34, 0.34, 0.35);
      addBox(stGroup, crystalCyanMat, -0.15, 1.28, 0.55, 0.26, 0.32, 0.26, 0.6);
      addBox(stGroup, amethystMat, 0.45, 1.26, 0.55, 0.24, 0.28, 0.24, 0.2);
      addBox(stGroup, sunGoldMat, 1.1, 1.22, 0.55, 0.65, 0.22, 0.38);
    } else {
      addBox(stGroup, terracottaMat, -0.95, 1.22, 0.55, 0.52, 0.26, 0.52);
      addBox(stGroup, sunGoldMat, -0.25, 1.2, 0.55, 0.48, 0.22, 0.48);
      addBox(stGroup, crimsonRunnerMat, 0.45, 1.2, 0.55, 0.52, 0.22, 0.52);
      addBox(stGroup, terracottaMat, 1.25, 1.4, -0.85, 0.48, 0.8, 0.48);
    }

    // Merchant NPC Standing Behind Counter (must match creatureBoundary.spec.ts `merchantNpcGroup`)
    const merchantNpcGroup = new THREE.Group();
    merchantNpcGroup.position.set(0, 0.16, -0.58);
    const torso = new THREE.Mesh(npcTorsoGeo, robeMat);
    torso.position.set(0, 0.92, 0);
    addBox(merchantNpcGroup, robeMat, 0, 0.38, 0, 0.46, 0.65, 0.32);
    const head = new THREE.Mesh(npcHeadGeo, merchantSkinMat);
    head.position.set(0, 1.45, 0);
    const crown = new THREE.Mesh(npcCrownGeo, brightJadeMat);
    crown.position.set(0, 1.65, 0);
    addBox(merchantNpcGroup, sunGoldMat, 0, 0.72, 0, 0.5, 0.1, 0.34);

    const lArm = new THREE.Mesh(npcArmGeo, robeMat);
    lArm.position.set(-0.29, 1.22, 0);
    lArm.rotation.z = 0.15;

    const rArmPivot = new THREE.Group();
    rArmPivot.position.set(0.29, 1.22, 0);
    rArmPivot.add(new THREE.Mesh(npcArmGeo, robeMat));
    merchantArms.push(rArmPivot);

    merchantNpcGroup.add(torso, head, crown, lArm, rArmPivot);
    stGroup.add(merchantNpcGroup);
    rootGroup.add(stGroup);
  }

  // ============================================================================
  // 3) CENTRAL 5-TOWER KUKULKAN-MERU STEP-PYRAMID & ENTERABLE JADE SANCTUM HALL
  // ============================================================================
  const t1H = K.tier1DeckY - K.islandDeckY; // 4.80m
  const t1MidY = K.islandDeckY + t1H * 0.5;
  // North & South Solid Tier-1 Quadrants (exact collider bounds, zero corner overlap)
  addBox(rootGroup, sandstoneMat, K.x, t1MidY, (K.z - K.tier1Half + K.hallMinZ) * 0.5, K.tier1Half * 2.0, t1H, K.hallMinZ - (K.z - K.tier1Half));
  addBox(rootGroup, sandstoneMat, K.x, t1MidY, (K.hallMaxZ + K.z + K.tier1Half) * 0.5, K.tier1Half * 2.0, t1H, K.z + K.tier1Half - K.hallMaxZ);
  // East Portal Piers (leaving open East Sanctum Entrance z in [877, 883]!)
  const ePierW = K.x + K.tier1Half - K.hallMaxX;
  const ePierX = (K.hallMaxX + K.x + K.tier1Half) * 0.5;
  const pierSideD = K.z - K.hallPortalHalfW - K.hallMinZ;
  addBox(rootGroup, sandstoneMat, ePierX, t1MidY, K.hallMinZ + pierSideD * 0.5, ePierW, t1H, pierSideD);
  addBox(rootGroup, sandstoneMat, ePierX, t1MidY, K.hallMaxZ - pierSideD * 0.5, ePierW, t1H, pierSideD);
  // West Portal Piers (leaving open West Window/Passage z in [877, 883]!)
  const wPierW = K.hallMinX - (K.x - K.tier1Half);
  const wPierX = (K.x - K.tier1Half + K.hallMinX) * 0.5;
  addBox(rootGroup, sandstoneMat, wPierX, t1MidY, K.hallMinZ + pierSideD * 0.5, wPierW, t1H, pierSideD);
  addBox(rootGroup, sandstoneMat, wPierX, t1MidY, K.hallMaxZ - pierSideD * 0.5, wPierW, t1H, pierSideD);

  // Inner Sanctum Floor Slab (y = 4.76m) & Overlying Tier-1 Ceiling / Deck Roof (y = 8.92m..9.48m)
  addBox(rootGroup, flagstoneMat, K.x, K.hallFloorY - 0.04, K.z, K.tier1Half * 2.0 - 0.2, 0.08, K.hallMaxZ - K.hallMinZ);
  const ceilThickness = K.tier1DeckY - K.hallCeilingY; // 0.56m
  addBox(
    rootGroup,
    sandstoneMat,
    K.x,
    K.hallCeilingY + ceilThickness * 0.5,
    K.z,
    K.tier1Half * 2.0,
    ceilThickness,
    K.hallMaxZ - K.hallMinZ
  );
  // Carved Frieze Cornice Bands around Tier 1 Outer Wall Perimeter (slight +0.08m outward offset!)
  addBox(rootGroup, friezeMat, K.x, K.tier1DeckY - 0.42, K.z - K.tier1Half - 0.05, K.tier1Half * 2.0 + 0.14, 0.84, 0.1);
  addBox(rootGroup, friezeMat, K.x, K.tier1DeckY - 0.42, K.z + K.tier1Half + 0.05, K.tier1Half * 2.0 + 0.14, 0.84, 0.1);
  addBox(rootGroup, friezeMat, K.x - K.tier1Half - 0.05, K.tier1DeckY - 0.42, K.z, 0.1, 0.84, K.tier1Half * 2.0 + 0.14);
  addBox(rootGroup, friezeMat, K.x + K.tier1Half + 0.05, K.tier1DeckY - 0.42, K.z, 0.1, 0.84, K.tier1Half * 2.0 + 0.14);

  // Inner Sanctum 6 Carved Pillars, Crimson Processional Carpet & Stepped Jade-King Dais
  for (const px of [-566.5, -558.0, -549.5]) {
    for (const pz of [872.0, 888.0]) {
      addBox(rootGroup, sandstoneMat, px, (K.hallFloorY + K.hallCeilingY) * 0.5, pz, 1.15, K.hallCeilingY - K.hallFloorY, 1.15);
      addBox(rootGroup, jadeStoneMat, px, K.hallFloorY + 0.35, pz, 1.32, 0.7, 1.32);
      addBox(rootGroup, sunGoldMat, px, K.hallCeilingY - 0.35, pz, 1.32, 0.7, 1.32);
    }
  }
  addBox(rootGroup, crimsonRunnerMat, -554.5, K.hallFloorY + 0.035, K.z, 26.0, 0.04, 4.2);

  // West Jade-King Stepped Dais + Reused ded_king_skelton.glb Sovereign!
  addBox(
    rootGroup,
    jadeStoneMat,
    (K.daisMinX + K.daisMaxX) * 0.5,
    (K.hallFloorY + K.daisY) * 0.5,
    K.z,
    K.daisMaxX - K.daisMinX,
    K.daisY - K.hallFloorY,
    K.daisMaxZ - K.daisMinZ
  );
  addBox(rootGroup, basaltMat, K.daisMaxX + 1.0, K.hallFloorY + 0.21, K.z, 2.0, 0.42, 8.8);
  addBox(rootGroup, sandstoneMat, K.daisMaxX + 0.45, K.hallFloorY + 0.42, K.z, 0.9, 0.84, 8.8);
  const kingGroup = new THREE.Group();
  kingGroup.position.set(K.kingStatueX, K.daisY, K.kingStatueZ);
  addBox(kingGroup, basaltMat, 0, 0.75, 0, 2.8, 1.5, 3.2);
  addBox(kingGroup, sunGoldMat, 0, 1.56, 0, 2.5, 0.14, 2.8);
  addBox(kingGroup, brightJadeMat, -0.9, 2.8, 0, 0.45, 2.6, 2.2);
  rootGroup.add(kingGroup);

  const mountKingStatue = (asset: IStatueModelAsset) => {
    const inst = createStatueModelInstance(asset, {
      scale: 2.35,
      castShadow: !isSoftwareGl,
      receiveShadow: !isSoftwareGl,
    });
    inst.position.set(0.15, 1.64, 0);
    inst.rotation.y = Math.PI * 0.5;
    kingGroup.add(inst);
  };
  if (isStatueModelLoaded('ded_king_skelton')) {
    mountKingStatue(getLoadedStatueModel('ded_king_skelton'));
  } else {
    void loadStatueModel('ded_king_skelton').then(mountKingStatue).catch(() => undefined);
  }
  addBrazier(rootGroup, K.daisMaxX + 0.4, K.hallFloorY, K.z - 5.2, 0.85);
  addBrazier(rootGroup, K.daisMaxX + 0.4, K.hallFloorY, K.z + 5.2, 0.85);

  // Sanctum High Priest Bed (bed-kukulkan-priest)
  const priestBed = KUKULKAN_BEDS[0];
  addBox(rootGroup, crimsonRunnerMat, priestBed.x, K.hallFloorY + 0.035, priestBed.z, 3.4, 0.04, 2.8);
  addBox(rootGroup, cedarWoodMat, priestBed.x, K.hallFloorY + 0.28, priestBed.z, 2.3, 0.5, 1.5);
  addBox(rootGroup, ivoryClothMat, priestBed.x, K.hallFloorY + 0.59, priestBed.z, 2.05, 0.22, 1.32);
  addBox(rootGroup, brightJadeMat, priestBed.x - 0.5, K.hallFloorY + 0.72, priestBed.z, 0.9, 0.06, 1.28);

  // Tier 2 Middle Terrace (y = 9.48m..14.28m) & 4 Corner Prasat Lotus Towers
  const t2H = K.tier2DeckY - K.tier1DeckY;
  addBox(rootGroup, sandstoneMat, K.x, K.tier1DeckY + t2H * 0.5, K.z, K.tier2Half * 2.0, t2H, K.tier2Half * 2.0);
  addBox(rootGroup, friezeMat, K.x, K.tier2DeckY - 0.42, K.z - K.tier2Half - 0.05, K.tier2Half * 2.0 + 0.2, 0.8, 0.1);
  addBox(rootGroup, friezeMat, K.x, K.tier2DeckY - 0.42, K.z + K.tier2Half + 0.05, K.tier2Half * 2.0 + 0.2, 0.8, 0.1);
  addBox(rootGroup, friezeMat, K.x - K.tier2Half - 0.05, K.tier2DeckY - 0.42, K.z, 0.1, 0.8, K.tier2Half * 2.0);
  addBox(rootGroup, friezeMat, K.x + K.tier2Half + 0.05, K.tier2DeckY - 0.42, K.z, 0.1, 0.8, K.tier2Half * 2.0);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addPrasatLotusTower(
        rootGroup,
        K.x + sx * K.cornerTowerOffset,
        K.tier2DeckY,
        K.z + sz * K.cornerTowerOffset,
        K.cornerTowerHalf,
        K.cornerTowerTopY - K.tier2DeckY
      );
    }
  }

  // Tier 3 Upper Summit Terrace (y = 14.28m..19.08m) & Towering Central Mount-Meru Crown Temple
  const t3H = K.tier3DeckY - K.tier2DeckY;
  addBox(rootGroup, sandstoneMat, K.x, K.tier2DeckY + t3H * 0.5, K.z, K.tier3Half * 2.0, t3H, K.tier3Half * 2.0);
  addBox(rootGroup, friezeMat, K.x, K.tier3DeckY - 0.42, K.z - K.tier3Half - 0.05, K.tier3Half * 2.0 + 0.2, 0.8, 0.1);
  addBox(rootGroup, friezeMat, K.x, K.tier3DeckY - 0.42, K.z + K.tier3Half + 0.05, K.tier3Half * 2.0 + 0.2, 0.8, 0.1);
  addBox(rootGroup, friezeMat, K.x - K.tier3Half - 0.05, K.tier3DeckY - 0.42, K.z, 0.1, 0.8, K.tier3Half * 2.0);
  addBox(rootGroup, friezeMat, K.x + K.tier3Half + 0.05, K.tier3DeckY - 0.42, K.z, 0.1, 0.8, K.tier3Half * 2.0);
  addBox(rootGroup, flagstoneMat, K.x, (K.tier3DeckY + K.summitFloorY) * 0.5, K.z, K.sanctumWallHalf * 2.0, 0.16, K.sanctumWallHalf * 2.0);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addBox(
        rootGroup,
        sandstoneMat,
        K.x + sx * (K.sanctumWallHalf - 1.55),
        (K.summitFloorY + K.summitCeilingY) * 0.5,
        K.z + sz * (K.sanctumWallHalf - 1.55),
        3.1,
        K.summitCeilingY - K.summitFloorY,
        3.1
      );
    }
  }
  addBox(rootGroup, friezeMat, K.x, K.summitCeilingY + 0.45, K.z, K.sanctumWallHalf * 2.0 + 0.4, 0.9, K.sanctumWallHalf * 2.0 + 0.4);
  // Central Main Mount-Meru Lotus Prasat Spire rising from summitCeilingY + 0.9 to summitSpireTopY (36.8m)!
  addPrasatLotusTower(
    rootGroup,
    K.x,
    K.summitCeilingY + 0.9,
    K.z,
    4.6,
    K.summitSpireTopY - (K.summitCeilingY + 0.9)
  );
  // Twin Summit Guardians (reused warrior-monk statues)
  mountStaticGuardian('warrior-monk', K.x, K.tier3DeckY, K.z - 8.6, 0, 0xfbbf24, 1.45);
  mountStaticGuardian('warrior-monk', K.x, K.tier3DeckY, K.z + 8.6, Math.PI, 0xfbbf24, 1.45);

  // Monumental Non-Overlapping Stepped Staircases with Kukulkan Serpent Balustrades
  const buildStepFlight = (
    axis: 'x' | 'z',
    dirSign: -1 | 1,
    centerCross: number,
    footOffset: number,
    topOffset: number,
    yStart: number,
    yEnd: number,
    width: number,
    withSerpentHeads: boolean
  ) => {
    const steps = 12;
    const span = footOffset - topOffset;
    const stepRun = span / steps;
    const totalRise = yEnd - yStart;
    for (let i = 0; i < steps; i++) {
      const dist = footOffset - (i + 0.5) * stepRun;
      const stepH = ((i + 1) / steps) * totalRise;
      const wx = axis === 'x' ? K.x + dirSign * dist : centerCross;
      const wz = axis === 'z' ? K.z + dirSign * dist : centerCross;
      addBox(
        rootGroup,
        i % 3 === 0 ? brightJadeMat : sandstoneMat,
        wx,
        yStart + stepH * 0.5,
        wz,
        axis === 'x' ? stepRun - 0.004 : width,
        stepH,
        axis === 'z' ? stepRun - 0.004 : width
      );
    }
    // Flanking Serpent Side Walls & Carved Kukulkan Heads at foot
    for (const s of [-1, 1]) {
      const railCross = centerCross + s * (width * 0.5 + 0.35);
      const midDist = (footOffset + topOffset) * 0.5;
      const wx = axis === 'x' ? K.x + dirSign * midDist : railCross;
      const wz = axis === 'z' ? K.z + dirSign * midDist : railCross;
      addBox(
        rootGroup,
        friezeMat,
        wx,
        (yStart + yEnd) * 0.5 + 0.25,
        wz,
        axis === 'x' ? span + 0.4 : 0.62,
        totalRise * 0.5 + 0.6,
        axis === 'z' ? span + 0.4 : 0.62
      );
      if (withSerpentHeads) {
        const headX = axis === 'x' ? K.x + dirSign * (footOffset + 0.55) : railCross;
        const headZ = axis === 'z' ? K.z + dirSign * (footOffset + 0.55) : railCross;
        const headYaw = axis === 'x' ? (dirSign > 0 ? Math.PI * 0.5 : -Math.PI * 0.5) : dirSign > 0 ? 0 : Math.PI;
        addNagaSerpentHead(rootGroup, headX, yStart, headZ, headYaw);
      }
    }
  };

  // Tier 1 Stairs: North, South, and East Twin Flanking Flights
  buildStepFlight('z', -1, K.x, K.tier1StairFootOffset, K.tier1StairTopOffset, K.islandDeckY, K.tier1DeckY, K.tier1NorthSouthStairHalfW * 2.0, true);
  buildStepFlight('z', 1, K.x, K.tier1StairFootOffset, K.tier1StairTopOffset, K.islandDeckY, K.tier1DeckY, K.tier1NorthSouthStairHalfW * 2.0, true);
  buildStepFlight('x', 1, (K.eastFlankStairNorthMinZ + K.eastFlankStairNorthMaxZ) * 0.5, K.tier1StairFootOffset, K.tier1StairTopOffset, K.islandDeckY, K.tier1DeckY, 5.5, true);
  buildStepFlight('x', 1, (K.eastFlankStairSouthMinZ + K.eastFlankStairSouthMaxZ) * 0.5, K.tier1StairFootOffset, K.tier1StairTopOffset, K.islandDeckY, K.tier1DeckY, 5.5, true);

  // Tier 2 & Tier 3 Cardinal Stairways (N, S, E, W)
  for (const [axis, dir] of [['x', 1], ['x', -1], ['z', 1], ['z', -1]] as const) {
    buildStepFlight(axis, dir, axis === 'x' ? K.z : K.x, K.tier2StairFootOffset, K.tier2StairTopOffset, K.tier1DeckY, K.tier2DeckY, K.tier2StairHalfW * 2.0, false);
    buildStepFlight(axis, dir, axis === 'x' ? K.z : K.x, K.tier3StairFootOffset, K.tier3StairTopOffset, K.tier2DeckY, K.tier3DeckY, K.tier3StairHalfW * 2.0, false);
  }

  // ============================================================================
  // 4) NORTH COURTYARD — GREAT POK-TA-POK BALLCOURT & JAGUAR WARRIOR PAVILION
  // ============================================================================
  addBox(
    rootGroup,
    flagstoneMat,
    (K.northPlazaMinX + K.northPlazaMaxX) * 0.5,
    K.plazaDeckY - 0.16,
    (K.northPlazaMinZ + K.northPlazaMaxZ) * 0.5,
    K.northPlazaMaxX - K.northPlazaMinX,
    0.32,
    K.northPlazaMaxZ - K.northPlazaMinZ
  );
  // Ballcourt Centerline Strip & Sacred Carved Stone Scoring Rings (tlachtemalacatl)
  const courtMidZ = (K.ballcourtFieldMinZ + K.ballcourtFieldMaxZ) * 0.5;
  addBox(rootGroup, brightJadeMat, K.x, K.plazaDeckY + 0.03, courtMidZ, 18.0, 0.04, 0.5);
  const stoneBall = new THREE.Mesh(sphereGeo, basaltMat);
  stoneBall.scale.setScalar(0.75);
  stoneBall.position.set(K.x, K.plazaDeckY + 0.38, courtMidZ);
  rootGroup.add(stoneBall);

  for (const side of [-1, 1]) {
    const wallCenterX = side < 0 ? K.ballcourtFieldMinX - K.ballcourtWallThickX * 0.5 : K.ballcourtFieldMaxX + K.ballcourtWallThickX * 0.5;
    addBox(
      rootGroup,
      sandstoneMat,
      wallCenterX,
      K.plazaDeckY + K.ballcourtWallHeight * 0.5,
      courtMidZ,
      K.ballcourtWallThickX,
      K.ballcourtWallHeight,
      K.ballcourtFieldMaxZ - K.ballcourtFieldMinZ
    );
    addBox(
      rootGroup,
      friezeMat,
      wallCenterX,
      K.plazaDeckY + K.ballcourtWallHeight - 0.46,
      courtMidZ,
      K.ballcourtWallThickX + 0.16,
      0.78,
      K.ballcourtFieldMaxZ - K.ballcourtFieldMinZ + 0.1
    );
    // Stone Scoring Ring mounted facing court center at y = 8.4m
    const ringX = side < 0 ? K.ballcourtFieldMinX + 0.55 : K.ballcourtFieldMaxX - 0.55;
    const torusGeo = new THREE.TorusGeometry(0.65, 0.18, 10, 18);
    disposableGeometries.push(torusGeo);
    const ringMesh = new THREE.Mesh(torusGeo, sunGoldMat);
    ringMesh.position.set(ringX, K.plazaDeckY + 3.8, courtMidZ);
    ringMesh.rotation.y = Math.PI * 0.5;
    rootGroup.add(ringMesh);
  }
  // North Endzone Champion Dais
  addBox(rootGroup, sandstoneMat, K.x, K.plazaDeckY + 0.18, 794.8, 12.0, 0.36, 2.8);

  // Jaguar Warrior Rest Pavilion (West side of Ballcourt) + warrior-bed + dwarf-warrior guardian
  addBox(rootGroup, sandstoneMat, K.warriorPavilionX, K.islandDeckY - 0.14, K.warriorPavilionZ, K.warriorPavilionHalfX * 2.0, 0.28, K.warriorPavilionHalfZ * 2.0);
  for (const px of [-4.6, 4.6]) {
    for (const pz of [-4.8, 4.8]) {
      addBox(rootGroup, cedarWoodMat, K.warriorPavilionX + px, K.islandDeckY + 2.1, K.warriorPavilionZ + pz, 0.65, 4.2, 0.65);
    }
  }
  addBox(rootGroup, cedarWoodMat, K.warriorPavilionX, K.islandDeckY + 4.45, K.warriorPavilionZ, K.warriorPavilionHalfX * 2.1, 0.5, K.warriorPavilionHalfZ * 2.1);
  addBox(rootGroup, brightJadeMat, K.warriorPavilionX, K.islandDeckY + 4.95, K.warriorPavilionZ, K.warriorPavilionHalfX * 1.5, 0.5, K.warriorPavilionHalfZ * 1.5);
  const wBed = KUKULKAN_BEDS[1];
  addBox(rootGroup, cedarWoodMat, wBed.x, K.islandDeckY + 0.28, wBed.z, 2.3, 0.5, 1.5);
  addBox(rootGroup, ivoryClothMat, wBed.x, K.islandDeckY + 0.59, wBed.z, 2.05, 0.22, 1.32);
  addBox(rootGroup, crimsonRunnerMat, wBed.x - 0.5, K.islandDeckY + 0.72, wBed.z, 0.9, 0.06, 1.28);
  mountStaticGuardian('dwarf-warrior', K.warriorPavilionX + 5.8, K.plazaDeckY, K.warriorPavilionZ - 3.6, Math.PI * 0.5, 0xfbbf24, 1.55);

  // ============================================================================
  // 5) SOUTH COURTYARD — GREAT SACRED CENOTE SINKHOLE & CLIFF WATERFALL
  // ============================================================================
  // 4 Outer Frame Quads around the Sacred Cenote Pool so NO solid stone slab covers the sinkhole water!
  const southCx = (K.southPlazaMinX + K.southPlazaMaxX) * 0.5;
  addBox(rootGroup, flagstoneMat, southCx, K.plazaDeckY - 0.16, 937.5, K.southPlazaMaxX - K.southPlazaMinX, 0.32, 7.0); // North rim strip
  addBox(rootGroup, flagstoneMat, K.southPlazaMinX + 5.8, K.plazaDeckY - 0.16, K.cenoteZ, 11.6, 0.32, 28.0); // West rim strip
  addBox(rootGroup, flagstoneMat, K.southPlazaMaxX - 5.8, K.plazaDeckY - 0.16, K.cenoteZ, 11.6, 0.32, 28.0); // East rim strip

  // Carved Aquamarine Cenote Water Surface Disc & Rising Foam Ring
  const cenoteGeo = new THREE.CircleGeometry(K.cenoteRadius + 0.4, 32);
  cenoteGeo.rotateX(-Math.PI / 2);
  disposableGeometries.push(cenoteGeo);
  const cenoteWaterMesh = new THREE.Mesh(cenoteGeo, moatWaterMat);
  cenoteWaterMesh.position.set(K.cenoteX, K.cenoteWaterY, K.cenoteZ);
  rootGroup.add(cenoteWaterMesh);

  // North Stepped Limestone Stair Descent down into the Cenote Pool
  const cSteps = 10;
  for (let i = 0; i < cSteps; i++) {
    const zPos = K.cenoteStairTopZ + ((i + 0.5) / cSteps) * (K.cenoteStairBottomZ - K.cenoteStairTopZ);
    const topY = K.plazaDeckY + ((i + 1) / cSteps) * (K.cenoteBedY - K.plazaDeckY);
    addBox(rootGroup, sandstoneMat, K.cenoteX, topY - 0.25, zPos, 5.0, 0.5, (K.cenoteStairBottomZ - K.cenoteStairTopZ) / cSteps + 0.04);
  }

  // Towering Jungle Cliff Rocks & Animated 22m Sacred Waterfall Cascading into Cenote
  addBox(rootGroup, mossyRockMat, K.cenoteX - 8.5, K.plazaDeckY + 9.0, K.waterfallCliffZ + 3.5, 9.5, 21.0, 7.5, 0.12);
  addBox(rootGroup, mossyRockMat, K.cenoteX + 8.5, K.plazaDeckY + 9.0, K.waterfallCliffZ + 3.5, 9.5, 21.0, 7.5, -0.12);
  addBox(rootGroup, mossyRockMat, K.cenoteX, K.plazaDeckY + 10.5, K.waterfallCliffZ + 4.8, 12.0, 22.0, 6.0);
  const wfGeo = new THREE.PlaneGeometry(7.2, 21.0, 1, 1);
  disposableGeometries.push(wfGeo);
  const waterfallMesh = new THREE.Mesh(wfGeo, waterfallMat);
  waterfallMesh.position.set(K.cenoteX, K.cenoteWaterY + 10.2, K.waterfallCliffZ + 0.8);
  waterfallMesh.rotation.x = 0.08;
  rootGroup.add(waterfallMesh);

  // Twin Cenote Cliff Guardian Statues
  mountStaticGuardian('warrior-monk', K.cenoteX - 15.4, K.plazaDeckY, K.cenoteZ - 4.0, Math.PI * 0.35, 0x34d399, 1.5);
  mountStaticGuardian('warrior-monk', K.cenoteX + 15.4, K.plazaDeckY, K.cenoteZ - 4.0, -Math.PI * 0.35, 0x34d399, 1.5);

  // ============================================================================
  // 6) 4 INTERACTIVE TREASURE CHESTS & LUSH TROPICAL RAINFOREST PALMS
  // ============================================================================
  const chestVisuals: Array<{ id: string; lidPivot: THREE.Group; currentAngle: number }> = [];
  for (const ch of KUKULKAN_CHESTS) {
    const chGroup = new THREE.Group();
    chGroup.position.set(ch.x, ch.y, ch.z);
    addBox(chGroup, cedarWoodMat, 0, 0.36, 0, 1.35, 0.72, 0.9);
    addBox(chGroup, sunGoldMat, 0, 0.36, 0, 1.4, 0.16, 0.94);
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.72, -0.45);
    addBox(lidPivot, cedarWoodMat, 0, 0.16, 0.45, 1.38, 0.32, 0.94);
    addBox(lidPivot, sunGoldMat, 0, 0.18, 0.45, 1.42, 0.34, 0.22);
    chGroup.add(lidPivot);
    rootGroup.add(chGroup);
    chestVisuals.push({ id: ch.id, lidPivot, currentAngle: 0 });
  }

  // Sculpted Tropical Palms Framing the Compound
  const palmSegGeo = new THREE.CylinderGeometry(0.24, 0.3, 1.45, 7);
  const palmCrownGeo = new THREE.BoxGeometry(0.6, 0.1, 1.9);
  palmCrownGeo.translate(0, 0, 0.95);
  disposableGeometries.push(palmSegGeo, palmCrownGeo);
  for (const palm of KUKULKAN_JUNGLE_PALMS) {
    const pg = new THREE.Group();
    pg.position.set(palm.x, K.plazaDeckY, palm.z);
    pg.scale.setScalar(palm.scale);
    for (let seg = 0; seg < 6; seg++) {
      const m = new THREE.Mesh(palmSegGeo, palmBarkMat);
      m.position.set(Math.sin(palm.seed + seg * 0.2) * 0.25, 0.7 + seg * 1.25, 0);
      m.scale.setScalar(1.0 - seg * 0.08);
      m.castShadow = !isSoftwareGl;
      pg.add(m);
    }
    for (let f = 0; f < 9; f++) {
      const fg = new THREE.Group();
      fg.position.set(Math.sin(palm.seed + 1.0) * 0.25, 7.8, 0);
      fg.rotation.y = (f / 9) * Math.PI * 2.0 + palm.seed;
      fg.rotation.x = 0.25 + (f % 2) * 0.2;
      const blade = new THREE.Mesh(palmCrownGeo, palmFrondMat);
      blade.castShadow = !isSoftwareGl;
      fg.add(blade);
      pg.add(fg);
    }
    rootGroup.add(pg);
  }

  // ============================================================================
  // 7) WARM TEMPLE LIGHTING (STRICT <= 4 POINT LIGHTS)
  // ============================================================================
  const addLight = (x: number, y: number, z: number, color: number, intensity: number, dist: number) => {
    const l = new THREE.PointLight(color, intensity, dist, 1.4);
    l.position.set(x, y, z);
    l.castShadow = false;
    rootGroup.add(l);
    lanternLights.push(l);
  };
  addLight(K.kingStatueX + 2.5, K.daisY + 4.8, K.kingStatueZ, 0xfbbf24, 2.8, 34); // Jade-King Sanctum Altar
  addLight(-492.0, K.plazaDeckY + 5.2, K.z, 0xfde68a, 2.0, 38); // East Bazaar & Gopura Approach
  addLight(K.x, K.summitFloorY + 4.5, K.z, 0x34d399, 2.1, 28); // Mount Meru Summit Sanctuary
  addLight(K.cenoteX, K.cenoteWaterY + 6.0, K.cenoteZ + 4.0, 0x2dd4bf, 2.2, 34); // Sacred Cenote Grotto

  scene.add(rootGroup);
  distanceCulledObjects.push({
    obj: rootGroup,
    cx: K.x + 14.0,
    cz: K.z,
    radius: 120.0,
    maxDist: VIEW_DISTANCE + 170.0,
  });

  // ============================================================================
  // RUNTIME ANIMATION TICK
  // ============================================================================
  const updateKukulkanTemple = (elapsedTime: number, openedChestIds?: readonly string[]) => {
    if (!rootGroup.visible) return;
    const waveOffset = Math.sin(elapsedTime * 1.45) * 0.028;
    for (let i = 0; i < waterMeshes.length; i++) {
      waterMeshes[i].position.y = K.moatWaterY + waveOffset;
    }
    cenoteWaterMesh.position.y = K.cenoteWaterY + waveOffset * 1.1;
    waterfallTex.offset.y = -(elapsedTime * 0.85) % 1.0;

    for (let i = 0; i < lotusClusters.length; i++) {
      const lc = lotusClusters[i];
      lc.mesh.position.y = lc.baseY + Math.sin(elapsedTime * 1.6 + lc.phase) * 0.035;
    }
    for (let i = 0; i < merchantArms.length; i++) {
      merchantArms[i].rotation.x = -0.35 + Math.sin(elapsedTime * 2.1 + i * 1.3) * 0.22;
    }
    for (let i = 0; i < chestVisuals.length; i++) {
      const cv = chestVisuals[i];
      const targetAngle = openedChestIds?.includes(cv.id) ? -Math.PI * 0.52 : 0;
      cv.currentAngle += (targetAngle - cv.currentAngle) * 0.16;
      cv.lidPivot.rotation.x = cv.currentAngle;
    }
  };

  return { updateKukulkanTemple };
}
// #endregion
