// ============================================================================
// MODULE: World / Models / Structures / Deep-Sea Atlantis City Builder
// DESIGN: Builds the colossal submerged Greco-Atlantean metropolis at (980, 420)
//         matching the attached underwater city & domed Arena reference (SRP).
// SUMMARY: Constructs the abyssal ocean floor, coral-encrusted perimeter cliffs,
//          sunlit ocean underside & diagonal god-rays, giant dry Force-Dome
//          Colosseum with 16 flaming braziers & 4 pediment gateways, royal blue
//          Golden-Trident banners, sentinel statues, North Citadel Energy Beam,
//          Colossal Poseidon Statue with Golden Trident, Dead King memorial GLB,
//          arched aqueduct sky-bridges, medusa bells, bubble plumes, chests,
//          Sovereign Throne Boss, and Surface Wayfinder Mooring Pier.
// ============================================================================

import * as THREE from 'three';
import {
  ATLANTIS_CHESTS,
  ATLANTIS_DEAD_KING_STATUE_POS,
  ATLANTIS_NORTH_CITADEL_POS,
  ATLANTIS_PALACE_DISTRICTS,
  ATLANTIS_POSEIDON_STATUE_POS,
  ATLANTIS_REEF_PEAKS,
  ATLANTIS_THRONE_DAIS,
  RUINED_ATLANTIS_POS,
  WATER_LEVEL,
  isAtlantisBossDefeated,
} from '../../terrainMath';
import { createStaticStatue } from '../statues/staticStatue';
import { createStatueModelInstance, loadStatueModel } from '../statues/statueAssets';
import { initAtlantisBoss, updateAtlantisBoss } from '../../systems/atlantisBossSystem';
import type { IPlayerState } from '../../domain/worldTypes';
import type { IWorldModelBuildContext } from '../types';

export interface IAtlantisCityBuildResult {
  readonly rootGroup: THREE.Group;
  readonly updateAtlantisCity: (
    elapsedTime: number,
    playerX: number,
    playerY: number,
    playerZ: number,
    openedChestIds?: readonly string[],
    playerState?: IPlayerState
  ) => void;
}

interface IAtlantisChestVisual {
  readonly id: string;
  readonly lidPivot: THREE.Group;
  readonly lockMesh: THREE.Mesh;
  currentAngle: number;
}

interface IAnimatedBanner {
  readonly mesh: THREE.Mesh;
  readonly phase: number;
}

interface IAnimatedBrazierFlame {
  readonly outer: THREE.Mesh;
  readonly inner: THREE.Mesh;
  readonly phase: number;
  readonly baseY: number;
}

interface IAnimatedMedusa {
  readonly group: THREE.Group;
  readonly baseX: number;
  readonly baseY: number;
  readonly baseZ: number;
  readonly phase: number;
}

// ======================== PROCEDURAL TEXTURES ======================== \\
function createAtlanteanAshlarTexture(disposables: THREE.Texture[]): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#3b6d82';
  c.fillRect(0, 0, size, size);

  const rows = 8;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const cols = r % 2 === 0 ? 4 : 5;
    const colW = size / cols;
    const xOff = r % 2 === 0 ? 0 : -colW * 0.35;
    for (let col = 0; col <= cols; col++) {
      const shade = 148 + (((r * 17 + col * 29) % 26) - 13);
      const blueTint = 28 + ((r + col) % 3) * 8;
      c.fillStyle = `rgb(${shade - 12}, ${shade + 8}, ${shade + blueTint})`;
      const bx = xOff + col * colW;
      const by = r * rowH;
      c.fillRect(bx + 2, by + 2, colW - 4, rowH - 4);
      c.strokeStyle = 'rgba(215,244,255,0.22)';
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

function createArenaMosaicFloorTexture(disposables: THREE.Texture[]): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const c = canvas.getContext('2d')!;
  const cx = size * 0.5;
  const cy = size * 0.5;

  // Warm illuminated Colosseum sandstone & marble floor
  const grad = c.createRadialGradient(cx, cy, 18, cx, cy, 250);
  grad.addColorStop(0, '#ead8b1');
  grad.addColorStop(0.55, '#cbb68e');
  grad.addColorStop(1, '#7a8a92');
  c.fillStyle = grad;
  c.fillRect(0, 0, size, size);

  // Subtle concentric paving joints
  c.strokeStyle = 'rgba(72, 62, 46, 0.28)';
  c.lineWidth = 2;
  for (let r = 36; r <= 236; r += 28) {
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    c.stroke();
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    c.beginPath();
    c.moveTo(cx + Math.cos(a) * 36, cy + Math.sin(a) * 36);
    c.lineTo(cx + Math.cos(a) * 246, cy + Math.sin(a) * 246);
    c.stroke();
  }

  // Iconic central Golden & Cyan Arcane Astrolabe Seal Rings
  c.strokeStyle = '#d4a338';
  c.lineWidth = 6;
  for (const r of [64, 148, 224]) {
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    c.stroke();
  }
  c.strokeStyle = '#38bdf8';
  c.lineWidth = 3;
  c.beginPath();
  c.arc(cx, cy, 88, 0, Math.PI * 2);
  c.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  disposables.push(tex);
  return tex;
}

function createTridentBannerTexture(disposables: THREE.Texture[]): THREE.CanvasTexture {
  const w = 128;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d')!;

  // Royal sapphire blue tapestry field
  const grad = c.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#0f3f8c');
  grad.addColorStop(0.55, '#1357b8');
  grad.addColorStop(1, '#092d69');
  c.fillStyle = grad;
  c.fillRect(0, 0, w, h);

  // Golden border frame
  c.strokeStyle = '#eab308';
  c.lineWidth = 6;
  c.strokeRect(8, 8, w - 16, h - 22);

  // Bold Golden Trident Emblem in center
  c.fillStyle = '#facc15';
  c.strokeStyle = '#facc15';
  c.lineWidth = 8;
  c.lineCap = 'round';
  // Center shaft
  c.beginPath();
  c.moveTo(w * 0.5, h * 0.16);
  c.lineTo(w * 0.5, h * 0.78);
  c.stroke();
  // Crossbar & curved outer prongs
  c.beginPath();
  c.moveTo(w * 0.25, h * 0.36);
  c.quadraticCurveTo(w * 0.5, h * 0.44, w * 0.75, h * 0.36);
  c.stroke();
  // 3 Trident tips
  for (const [tx, ty] of [
    [w * 0.24, h * 0.22],
    [w * 0.5, h * 0.13],
    [w * 0.76, h * 0.22],
  ] as const) {
    c.beginPath();
    c.moveTo(tx, ty);
    c.lineTo(tx - 6, ty + 20);
    c.lineTo(tx + 6, ty + 20);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(tx, ty + 16);
    c.lineTo(tx, h * 0.36);
    c.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  disposables.push(tex);
  return tex;
}

// ======================== CUSTOM FORCE-DOME & WATER-CEILING SHADERS ======================== \\
function createForceDomeShaderMaterial(disposables: THREE.Material[]): THREE.ShaderMaterial {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vNormalWorld;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vNormalWorld = normalize((modelMatrix * vec4(normal, 0.0)).xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec3 vNormalWorld;
      varying vec3 vWorldPos;
      varying vec2 vUv;

      void main() {
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - abs(dot(normalize(vNormalWorld), viewDir)), 2.2);

        // Dual layered traveling ocean caustics & shimmering water-barrier ribs across crystal dome
        float p1 = vWorldPos.x * 0.22 + vWorldPos.z * 0.16 + uTime * 0.65;
        float p2 = vWorldPos.x * -0.17 + vWorldPos.z * 0.25 - uTime * 0.52;
        float causticA = sin(p1) * cos(p2) * 0.5 + 0.5;
        float causticB = sin(p1 * 1.65 - p2 * 1.15 + uTime * 0.35) * 0.5 + 0.5;
        float vein = smoothstep(0.58, 0.94, sin(p1 * 2.1 + sin(p2 * 1.5)) * 0.5 + 0.5);
        float heightNorm = clamp((vWorldPos.y + 16.5) / 14.3, 0.0, 1.0);

        vec3 deepAqua = vec3(0.06, 0.46, 0.78);
        vec3 crestCyan = vec3(0.45, 0.90, 1.0);
        vec3 sunWhite = vec3(0.95, 0.99, 1.0);

        vec3 col = mix(deepAqua, crestCyan, causticA * 0.5 + causticB * 0.35 + fresnel * 0.5);
        col = mix(col, sunWhite, vein * 0.52 + pow(fresnel, 2.8) * 0.65 + heightNorm * 0.14);

        float alpha = clamp(0.14 + fresnel * 0.46 + vein * 0.22 + heightNorm * 0.08, 0.14, 0.76);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  disposables.push(mat);
  return mat;
}

function createUnderwaterSurfaceCeilingMaterial(disposables: THREE.Material[]): THREE.ShaderMaterial {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec3 vWorldPos;
      void main() {
        vec2 rel = vWorldPos.xz - vec2(980.0, 420.0);
        float d = length(rel);
        float edgeFade = 1.0 - smoothstep(140.0, 260.0, d);
        float sunGlow = exp(-length(rel - vec2(-18.0, -42.0)) * 0.012);
        float waveA = sin(rel.x * 0.12 + uTime * 1.2) * cos(rel.y * 0.11 - uTime * 0.9);
        float waveB = sin((rel.x - rel.y) * 0.17 - uTime * 1.45);
        float shimmer = smoothstep(0.25, 0.95, 0.5 + 0.35 * waveA + 0.25 * waveB);

        vec3 deepSea = vec3(0.04, 0.38, 0.58);
        vec3 brightSun = vec3(0.68, 0.96, 1.0);
        vec3 col = mix(deepSea, brightSun, shimmer * 0.55 + sunGlow * 0.75);
        float alpha = clamp((0.36 + sunGlow * 0.5 + shimmer * 0.18) * edgeFade, 0.0, 0.88);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  disposables.push(mat);
  return mat;
}

// ======================== COMPOSITE HELPERS ======================== \\
function buildTridentStandard(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  yaw: number,
  poleGeo: THREE.BufferGeometry,
  crossBarGeo: THREE.BufferGeometry,
  bannerGeo: THREE.BufferGeometry,
  stoneMat: THREE.Material,
  goldMat: THREE.Material,
  bannerMat: THREE.Material,
  animatedBanners: IAnimatedBanner[],
  phase: number
): void {
  const std = new THREE.Group();
  std.position.set(x, y, z);
  std.rotation.y = yaw;

  const pole = new THREE.Mesh(poleGeo, stoneMat);
  pole.position.y = 3.2;
  const crossBar = new THREE.Mesh(crossBarGeo, goldMat);
  crossBar.position.set(0, 6.2, 0.4);
  const banner = new THREE.Mesh(bannerGeo, bannerMat);
  banner.position.set(0, 4.15, 0.42);
  std.add(pole, crossBar, banner);
  parent.add(std);
  animatedBanners.push({ mesh: banner, phase });
}

function buildGlowingBrazier(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  bowlGeo: THREE.BufferGeometry,
  pedestalGeo: THREE.BufferGeometry,
  outerFlameGeo: THREE.BufferGeometry,
  innerFlameGeo: THREE.BufferGeometry,
  stoneMat: THREE.Material,
  goldMat: THREE.Material,
  outerFlameMat: THREE.Material,
  innerFlameMat: THREE.Material,
  flames: IAnimatedBrazierFlame[],
  phase: number,
  scale = 1.0
): void {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);

  const ped = new THREE.Mesh(pedestalGeo, stoneMat);
  ped.position.y = 0.7;
  const bowl = new THREE.Mesh(bowlGeo, goldMat);
  bowl.position.y = 1.55;

  const outer = new THREE.Mesh(outerFlameGeo, outerFlameMat);
  outer.position.y = 2.65;
  const inner = new THREE.Mesh(innerFlameGeo, innerFlameMat);
  inner.position.y = 2.45;

  g.add(ped, bowl, outer, inner);
  parent.add(g);
  flames.push({ outer, inner, phase, baseY: 2.65 });
}

// ======================== MAIN BUILDER ======================== \\
export function buildAtlantisCityModels(ctx: IWorldModelBuildContext): IAtlantisCityBuildResult {
  const {
    scene,
    textures,
    isSoftwareGl,
    disposableGeometries,
    disposableMaterials,
    disposableTextures,
    distanceCulledObjects,
    lanternLights,
    archAssets,
  } = ctx;

  const rootGroup = new THREE.Group();
  rootGroup.name = 'deep-sea-atlantis-metropolis';
  rootGroup.position.set(RUINED_ATLANTIS_POS.x, 0, RUINED_ATLANTIS_POS.z);

  const y0 = RUINED_ATLANTIS_POS.arenaFloorY; // -26.0m

  // 1. Procedural Textures & Calibrated Atlantean Materials
  const ashlarTex = createAtlanteanAshlarTexture(disposableTextures);
  const mosaicFloorTex = createArenaMosaicFloorTexture(disposableTextures);
  const tridentBannerTex = createTridentBannerTexture(disposableTextures);

  const atlantisStoneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: ashlarTex,
    bumpMap: textures.rockBump,
    bumpScale: 0.04,
    roughness: 0.56,
    metalness: 0.1,
  });
  const atlantisTrimMat = new THREE.MeshStandardMaterial({
    color: 0x0e4f6e,
    map: textures.rockAlbedo,
    bumpMap: textures.rockBump,
    bumpScale: 0.04,
    roughness: 0.44,
    metalness: 0.16,
  });
  const warmColosseumWallMat = new THREE.MeshStandardMaterial({
    color: 0xc2c9cf,
    map: textures.rockAlbedo,
    bumpMap: textures.rockBump,
    bumpScale: 0.03,
    roughness: 0.62,
    metalness: 0.08,
  });
  const arenaMosaicMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: mosaicFloorTex,
    bumpMap: textures.rockBump,
    bumpScale: 0.025,
    roughness: 0.68,
    metalness: 0.06,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.24,
    metalness: 0.78,
    emissive: new THREE.Color(0x92400e),
    emissiveIntensity: 0.34,
  });
  const cyanEnergyMat = new THREE.MeshBasicMaterial({
    color: 0x67e8f9,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const cyanCoreMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: new THREE.Color(0x06b6d4),
    emissiveIntensity: 1.95,
    roughness: 0.16,
    metalness: 0.1,
  });
  const tridentBannerMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tridentBannerTex,
    roughness: 0.56,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });
  const outerFlameMat = new THREE.MeshBasicMaterial({
    color: 0xff6b00,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    fog: false,
  });
  const innerFlameMat = new THREE.MeshBasicMaterial({
    color: 0xffe066,
    transparent: true,
    opacity: 0.98,
    depthWrite: false,
    fog: false,
  });
  const warmGatewayGlowMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const portalCurtainMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.2,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const godRayMat = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.09,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const poseidonBronzeMat = new THREE.MeshStandardMaterial({
    color: 0x5eb8c4,
    map: textures.rockAlbedo,
    roughness: 0.34,
    metalness: 0.28,
    emissive: new THREE.Color(0x0d4f63),
    emissiveIntensity: 0.28,
  });
  const domeRibMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    emissive: new THREE.Color(0x0284c7),
    emissiveIntensity: 0.55,
    roughness: 0.22,
    metalness: 0.65,
    transparent: true,
    opacity: 0.62,
  });
  const reefRockMat = new THREE.MeshStandardMaterial({
    color: 0x164e63,
    map: textures.rockAlbedo,
    bumpMap: textures.rockBump,
    bumpScale: 0.09,
    roughness: 0.88,
    metalness: 0.03,
    flatShading: true,
  });
  const domeMat = createForceDomeShaderMaterial(disposableMaterials);
  const surfaceCeilingMat = createUnderwaterSurfaceCeilingMaterial(disposableMaterials);

  disposableMaterials.push(
    atlantisStoneMat,
    atlantisTrimMat,
    warmColosseumWallMat,
    arenaMosaicMat,
    goldMat,
    cyanEnergyMat,
    cyanCoreMat,
    tridentBannerMat,
    outerFlameMat,
    innerFlameMat,
    warmGatewayGlowMat,
    portalCurtainMat,
    godRayMat,
    poseidonBronzeMat,
    domeRibMat,
    reefRockMat
  );

  // 2. Overhead Sunlit Water Ceiling + 8 Volumetric Diagonal God-Rays
  const waterCeilingGeo = new THREE.CircleGeometry(270, 48);
  waterCeilingGeo.rotateX(Math.PI / 2);
  const godRayGeo = new THREE.CylinderGeometry(4.5, 19.5, 44.0, 12, 1, true);
  disposableGeometries.push(waterCeilingGeo, godRayGeo);

  const waterCeilingMesh = new THREE.Mesh(waterCeilingGeo, surfaceCeilingMat);
  waterCeilingMesh.position.y = WATER_LEVEL - 0.14;
  rootGroup.add(waterCeilingMesh);

  const rayPositions: ReadonlyArray<readonly [number, number, number, number]> = [
    [-28, -22, 0.22, -0.18],
    [24, -18, 0.2, -0.16],
    [0, -92, 0.18, -0.18],
    [76, -68, 0.22, -0.15],
    [-68, -62, 0.24, -0.16],
    [-58, 56, 0.22, -0.16],
    [54, 58, 0.2, -0.18],
    [6, 12, 0.19, -0.17],
  ];
  for (const [rx, rz, rotX, rotZ] of rayPositions) {
    const ray = new THREE.Mesh(godRayGeo, godRayMat);
    ray.position.set(rx, -14.5, rz);
    ray.rotation.set(rotX, 0, rotZ);
    rootGroup.add(ray);
  }

  // 3. Dry Arena Mosaic Floor, Concentric Arcane Sigils & Throne Dais (r <= 38m, y = -26.0m)
  const arenaFoundationGeo = new THREE.CylinderGeometry(39.0, 42.0, 6.2, 48);
  const arenaMosaicDiscGeo = new THREE.CylinderGeometry(38.0, 38.0, 0.14, 48);
  const goldFloorRingOuterGeo = new THREE.RingGeometry(27.5, 28.4, 48);
  goldFloorRingOuterGeo.rotateX(-Math.PI / 2);
  const cyanFloorRingGeo = new THREE.RingGeometry(11.6, 12.4, 40);
  cyanFloorRingGeo.rotateX(-Math.PI / 2);
  const arenaCenterDiscGeo = new THREE.CylinderGeometry(4.4, 4.8, 0.1, 24);
  disposableGeometries.push(
    arenaFoundationGeo,
    arenaMosaicDiscGeo,
    goldFloorRingOuterGeo,
    cyanFloorRingGeo,
    arenaCenterDiscGeo
  );

  const arenaFoundation = new THREE.Mesh(arenaFoundationGeo, atlantisTrimMat);
  arenaFoundation.position.y = y0 - 3.15;
  const arenaFloorMesh = new THREE.Mesh(arenaMosaicDiscGeo, arenaMosaicMat);
  arenaFloorMesh.position.y = y0 - 0.05;
  arenaFloorMesh.receiveShadow = !isSoftwareGl;
  const goldRingOuter = new THREE.Mesh(goldFloorRingOuterGeo, goldMat);
  goldRingOuter.position.y = y0 + 0.04;
  const cyanFloorRing = new THREE.Mesh(cyanFloorRingGeo, cyanCoreMat);
  cyanFloorRing.position.y = y0 + 0.045;
  const centerMedallion = new THREE.Mesh(arenaCenterDiscGeo, goldMat);
  centerMedallion.position.y = y0 + 0.03;
  rootGroup.add(arenaFoundation, arenaFloorMesh, goldRingOuter, cyanFloorRing, centerMedallion);

  // Sovereign Boss Throne Dais at North Arena (localX = 0, localZ = -28)
  const daisStep1Geo = new THREE.CylinderGeometry(
    ATLANTIS_THRONE_DAIS.step1Radius,
    ATLANTIS_THRONE_DAIS.step1Radius + 0.4,
    0.45,
    24
  );
  const daisStep2Geo = new THREE.CylinderGeometry(
    ATLANTIS_THRONE_DAIS.topRadius,
    ATLANTIS_THRONE_DAIS.topRadius + 0.3,
    0.45,
    24
  );
  const throneSeatGeo = new THREE.BoxGeometry(2.6, 0.65, 2.0);
  const throneBackGeo = new THREE.BoxGeometry(4.4, 5.8, 1.1);
  const throneArmGeo = new THREE.BoxGeometry(0.55, 1.35, 2.2);
  const throneCrownGeo = new THREE.ConeGeometry(2.2, 2.2, 4);
  throneCrownGeo.rotateY(Math.PI / 4);
  disposableGeometries.push(
    daisStep1Geo,
    daisStep2Geo,
    throneSeatGeo,
    throneBackGeo,
    throneArmGeo,
    throneCrownGeo
  );

  const daisGroup = new THREE.Group();
  daisGroup.position.set(ATLANTIS_THRONE_DAIS.localX, y0, ATLANTIS_THRONE_DAIS.localZ);
  const d1 = new THREE.Mesh(daisStep1Geo, atlantisStoneMat);
  d1.position.y = 0.21;
  const d2 = new THREE.Mesh(daisStep2Geo, atlantisTrimMat);
  d2.position.y = 0.63;
  const tSeat = new THREE.Mesh(throneSeatGeo, goldMat);
  tSeat.position.set(0, 1.12, -0.3);
  const tBack = new THREE.Mesh(throneBackGeo, atlantisTrimMat);
  tBack.position.set(0, 3.6, -1.65);
  const tCrown = new THREE.Mesh(throneCrownGeo, goldMat);
  tCrown.position.set(0, 7.2, -1.65);
  const tGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), cyanCoreMat);
  disposableGeometries.push(tGem.geometry);
  tGem.position.set(0, 5.1, -1.02);
  daisGroup.add(d1, d2, tSeat, tBack, tCrown, tGem);
  for (const ax of [-1.45, 1.45]) {
    const arm = new THREE.Mesh(throneArmGeo, goldMat);
    arm.position.set(ax, 1.48, -0.3);
    daisGroup.add(arm);
  }
  rootGroup.add(daisGroup);

  // 4. Stepped Colosseum Tiers, Corinthian Drum Arcade, 4 Pediment Gateways, Banners & Braziers
  const animatedBanners: IAnimatedBanner[] = [];
  const animatedFlames: IAnimatedBrazierFlame[] = [];

  // Concentric 6 tiered seating rings (interrupted cleanly at the 4 Cardinal Gateway corridors)
  for (let t = 0; t < 6; t++) {
    const rIn = 38.0 + t * 1.45;
    const rOut = rIn + 1.48;
    const tierTopY = y0 + 0.5 + t * 0.5;
    const tierHeight = tierTopY - (y0 - 0.5);
    // 4 quadrant arcs spanning between cardinal gateway clearings
    const arcSpan = Math.PI * 0.5 - 0.255;
    const tierShape = new THREE.Shape();
    for (let q = 0; q < 4; q++) {
      const a0 = q * Math.PI * 0.5 + 0.127;
      const a1 = a0 + arcSpan;
      tierShape.moveTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
      tierShape.absarc(0, 0, rOut, a0, a1, false);
      tierShape.absarc(0, 0, rIn, a1, a0, true);
      const quadGeo = new THREE.ExtrudeGeometry(
        (() => {
          const s = new THREE.Shape();
          s.absarc(0, 0, rOut, a0, a1, false);
          s.absarc(0, 0, rIn, a1, a0, true);
          return s;
        })(),
        { depth: tierHeight, bevelEnabled: false, curveSegments: 10 }
      );
      quadGeo.rotateX(Math.PI / 2);
      disposableGeometries.push(quadGeo);
      const quadMesh = new THREE.Mesh(
        quadGeo,
        t % 2 === 0 ? warmColosseumWallMat : atlantisStoneMat
      );
      quadMesh.position.y = tierTopY;
      quadMesh.receiveShadow = !isSoftwareGl;
      rootGroup.add(quadMesh);
    }
  }

  // Outer Drum Colonnade Wall, Solid Parapet Wainscot & Interlocking Cornice (r = 46.8..50.6m)
  const rimPromenadeY = RUINED_ATLANTIS_POS.colosseumRimY; // -16.5m
  const drumPierGeo = new THREE.BoxGeometry(2.8, 9.8, 3.8);
  const drumArchLintelGeo = new THREE.BoxGeometry(10.6, 1.75, 3.4);
  const drumColGeo = new THREE.CylinderGeometry(0.46, 0.56, 4.6, 10);
  const drumBaseRingGeo = new THREE.TorusGeometry(49.5, 1.05, 8, 56);
  drumBaseRingGeo.rotateX(Math.PI / 2);
  const drumGoldTrimGeo = new THREE.TorusGeometry(49.6, 0.28, 6, 56);
  drumGoldTrimGeo.rotateX(Math.PI / 2);
  disposableGeometries.push(
    drumPierGeo,
    drumArchLintelGeo,
    drumColGeo,
    drumBaseRingGeo,
    drumGoldTrimGeo
  );

  const upperRimCornice = new THREE.Mesh(drumBaseRingGeo, atlantisStoneMat);
  upperRimCornice.position.y = rimPromenadeY - 0.15;
  const upperRimGoldBand = new THREE.Mesh(drumGoldTrimGeo, goldMat);
  upperRimGoldBand.position.y = rimPromenadeY + 0.58;
  rootGroup.add(upperRimCornice, upperRimGoldBand);

  const brazierPedGeo = new THREE.CylinderGeometry(0.46, 0.68, 1.35, 8);
  const brazierBowlGeo = new THREE.CylinderGeometry(1.18, 0.52, 0.78, 10);
  const outerFlameGeo = new THREE.ConeGeometry(0.88, 2.75, 8);
  const innerFlameGeo = new THREE.ConeGeometry(0.48, 1.9, 8);
  disposableGeometries.push(brazierPedGeo, brazierBowlGeo, outerFlameGeo, innerFlameGeo);

  for (let q = 0; q < 4; q++) {
    const startAng = q * (Math.PI * 0.5) + 0.135;
    const endAng = (q + 1) * (Math.PI * 0.5) - 0.135;

    // Continuous curved solid stone lower drum parapet wall (y = -26.0..-21.0m) grounding every column & arch
    const parapetShape = new THREE.Shape();
    parapetShape.absarc(0, 0, 50.1, startAng, endAng, false);
    parapetShape.absarc(0, 0, 47.1, endAng, startAng, true);
    const parapetGeo = new THREE.ExtrudeGeometry(parapetShape, {
      depth: 5.2,
      bevelEnabled: false,
      curveSegments: 14,
    });
    parapetGeo.rotateX(Math.PI / 2);
    disposableGeometries.push(parapetGeo);
    const parapetMesh = new THREE.Mesh(parapetGeo, warmColosseumWallMat);
    parapetMesh.position.y = y0 + 5.0;
    parapetMesh.receiveShadow = !isSoftwareGl;
    rootGroup.add(parapetMesh);

    const pillarsInQuad = 7;
    for (let p = 0; p < pillarsInQuad; p++) {
      const ang = startAng + (p / (pillarsInQuad - 1)) * (endAng - startAng);
      const px = Math.cos(ang) * 48.7;
      const pz = Math.sin(ang) * 48.7;

      const pier = new THREE.Mesh(drumPierGeo, warmColosseumWallMat);
      pier.position.set(px, y0 + 4.8, pz);
      pier.rotation.y = -ang;
      rootGroup.add(pier);

      // Paired inner gallery column resting squarely atop the parapet wall (y = -21.0..-16.4m)
      const innerCol = new THREE.Mesh(drumColGeo, atlantisStoneMat);
      innerCol.position.set(Math.cos(ang) * 47.3, y0 + 7.2, Math.sin(ang) * 47.3);
      rootGroup.add(innerCol);

      if (p < pillarsInQuad - 1) {
        const midAng = ang + ((endAng - startAng) / (pillarsInQuad - 1)) * 0.5;
        const lintel = new THREE.Mesh(drumArchLintelGeo, atlantisStoneMat);
        lintel.position.set(Math.cos(midAng) * 48.7, rimPromenadeY - 0.72, Math.sin(midAng) * 48.7);
        lintel.rotation.y = -midAng + Math.PI / 2;
        rootGroup.add(lintel);

        // Mid-bay colonnade column splitting each bay into twin Classical arches
        const midCol = new THREE.Mesh(drumColGeo, atlantisStoneMat);
        midCol.position.set(Math.cos(midAng) * 48.7, y0 + 7.2, Math.sin(midAng) * 48.7);
        rootGroup.add(midCol);
      }

      // 4 Golden-Orange Flame Braziers per quadrant -> 16 glowing fires ringing the Colosseum!
      if (p >= 1 && p <= 4) {
        buildGlowingBrazier(
          rootGroup,
          px,
          rimPromenadeY + 0.35,
          pz,
          brazierBowlGeo,
          brazierPedGeo,
          outerFlameGeo,
          innerFlameGeo,
          atlantisTrimMat,
          goldMat,
          outerFlameMat,
          innerFlameMat,
          animatedFlames,
          q * 1.4 + p * 0.75,
          1.12
        );
      }
    }
  }

  // Shared banner & gateway meshes
  const bannerPoleGeo = new THREE.CylinderGeometry(0.14, 0.18, 6.6, 8);
  const bannerCrossGeo = new THREE.BoxGeometry(2.6, 0.22, 0.22);
  const bannerClothGeo = new THREE.PlaneGeometry(2.3, 4.4, 4, 8);
  const gwJambGeo = new THREE.BoxGeometry(2.3, 12.0, 4.4);
  const gwLintelGeo = new THREE.BoxGeometry(15.6, 2.2, 4.8);
  const gwPedimentGeo = new THREE.ConeGeometry(8.8, 4.2, 4);
  gwPedimentGeo.rotateY(Math.PI / 4);
  gwPedimentGeo.scale(1.0, 1.0, 0.45);
  const curtainGeo = new THREE.PlaneGeometry(10.2, 8.8);
  const gwStatuePedGeo = new THREE.BoxGeometry(2.2, 1.4, 2.2);
  disposableGeometries.push(
    bannerPoleGeo,
    bannerCrossGeo,
    bannerClothGeo,
    gwJambGeo,
    gwLintelGeo,
    gwPedimentGeo,
    curtainGeo,
    gwStatuePedGeo
  );

  // 4 Cardinal Monumental Pediment Gateways (East, South, West, North)
  for (let g = 0; g < 4; g++) {
    const gAng = (g / 4) * Math.PI * 2;
    const gx = Math.cos(gAng) * 48.7;
    const gz = Math.sin(gAng) * 48.7;
    const gwGroup = new THREE.Group();
    gwGroup.position.set(gx, y0, gz);
    gwGroup.rotation.y = -gAng + Math.PI / 2;

    for (const sx of [-6.4, 6.4]) {
      const jamb = new THREE.Mesh(gwJambGeo, atlantisStoneMat);
      jamb.position.set(sx, 6.0, 0);
      gwGroup.add(jamb);

      // Guardian Statue flanking exterior entrance of every Gateway
      const stPed = new THREE.Mesh(gwStatuePedGeo, atlantisTrimMat);
      stPed.position.set(sx * 1.18, 0.7, 3.8);
      gwGroup.add(stPed);
      try {
        const sentinel = createStaticStatue({
          kind: 'warrior-monk',
          pose: { clip: 'idle', atSeconds: 0.4 },
          scale: 1.55,
          weaponVisible: true,
          castShadow: !isSoftwareGl,
          receiveShadow: !isSoftwareGl,
        });
        sentinel.skinnedMesh.material = poseidonBronzeMat;
        sentinel.group.position.set(sx * 1.18, 1.4, 3.8);
        gwGroup.add(sentinel.group);
      } catch {
        // Fallback monument monolith if character rig unavailable in unit harness
      }

      // Royal Blue Golden-Trident Banner hanging cleanly off Gateway outer face
      const bCloth = new THREE.Mesh(bannerClothGeo, tridentBannerMat);
      bCloth.position.set(sx, 5.4, 2.45);
      gwGroup.add(bCloth);
      animatedBanners.push({ mesh: bCloth, phase: g * 1.3 + sx * 0.2 });
    }

    const lintel = new THREE.Mesh(gwLintelGeo, atlantisTrimMat);
    lintel.position.set(0, 10.6, 0);
    const pediment = new THREE.Mesh(gwPedimentGeo, warmColosseumWallMat);
    pediment.position.set(0, 13.8, 0);
    const crownGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), goldMat);
    disposableGeometries.push(crownGem.geometry);
    crownGem.position.set(0, 16.2, 0);

    // Translucent Force-Barrier Water-Curtain + Warm Golden Interior Hearth Glow at Gateway Threshold
    const curtain = new THREE.Mesh(curtainGeo, portalCurtainMat);
    curtain.position.set(0, 4.4, -0.4);
    const warmArchAura = new THREE.Mesh(curtainGeo, warmGatewayGlowMat);
    warmArchAura.scale.set(0.84, 0.88, 1.0);
    warmArchAura.position.set(0, 4.1, -1.35);

    // Warm Golden Interior Torch Light inside every Gateway Portal
    const portalLight = new THREE.PointLight(0xfbbf24, 6.4, 28.0, 1.35);
    portalLight.position.set(0, 5.2, -1.6);
    portalLight.userData.baseIntensity = 6.4;
    lanternLights.push(portalLight);

    gwGroup.add(lintel, pediment, crownGem, curtain, warmArchAura, portalLight);
    rootGroup.add(gwGroup);
  }

  // 5. Overarching Protective Crystal-Water Force-Dome & Sleek Translucent Energy Ribs
  const domeR = RUINED_ATLANTIS_POS.domeBaseRadius; // 49.5m
  const domeHeightScale =
    (RUINED_ATLANTIS_POS.domeApexY - RUINED_ATLANTIS_POS.domeBaseY) / domeR;
  const domeGeo = new THREE.SphereGeometry(domeR, 44, 20, 0, Math.PI * 2, 0, Math.PI * 0.5);
  domeGeo.scale(1.0, domeHeightScale, 1.0);
  const ribGeo = new THREE.TorusGeometry(domeR + 0.08, 0.13, 6, 36, Math.PI * 0.5);
  const apexRingGeo = new THREE.TorusGeometry(3.4, 0.26, 8, 24);
  apexRingGeo.rotateX(Math.PI / 2);
  disposableGeometries.push(domeGeo, ribGeo, apexRingGeo);

  const forceDomeMesh = new THREE.Mesh(domeGeo, domeMat);
  forceDomeMesh.position.y = RUINED_ATLANTIS_POS.domeBaseY;
  forceDomeMesh.renderOrder = 4;
  rootGroup.add(forceDomeMesh);

  for (let r = 0; r < 12; r++) {
    const rAng = (r / 12) * Math.PI * 2;
    const ribHolder = new THREE.Group();
    ribHolder.position.y = RUINED_ATLANTIS_POS.domeBaseY;
    ribHolder.rotation.y = rAng;
    const rib = new THREE.Mesh(ribGeo, domeRibMat);
    rib.scale.set(1.0, domeHeightScale, 1.0);
    ribHolder.add(rib);
    rootGroup.add(ribHolder);
  }
  const apexKeystoneRing = new THREE.Mesh(apexRingGeo, goldMat);
  apexKeystoneRing.position.y = RUINED_ATLANTIS_POS.domeApexY - 0.12;
  const apexLens = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.8, 0.28, 24), cyanCoreMat);
  disposableGeometries.push(apexLens.geometry);
  apexLens.position.y = RUINED_ATLANTIS_POS.domeApexY - 0.12;
  rootGroup.add(apexKeystoneRing, apexLens);

  // 6. Four Cardinal Arched Viaduct Causeway Bridges (r = 50..124m) & Glowing Lantern Bollards
  const viaductDeckGeo = new THREE.BoxGeometry(74.0, 1.4, 10.2);
  const viaductPierGeo = new THREE.BoxGeometry(3.4, 6.8, 10.6);
  const viaductRailGeo = new THREE.BoxGeometry(74.0, 0.9, 0.65);
  const bollardPostGeo = new THREE.CylinderGeometry(0.28, 0.36, 1.9, 8);
  const bollardOrbGeo = new THREE.OctahedronGeometry(0.42, 0);
  disposableGeometries.push(
    viaductDeckGeo,
    viaductPierGeo,
    viaductRailGeo,
    bollardPostGeo,
    bollardOrbGeo
  );

  for (let c = 0; c < 4; c++) {
    const cAng = (c / 4) * Math.PI * 2;
    const vGroup = new THREE.Group();
    vGroup.rotation.y = -cAng;

    const deck = new THREE.Mesh(viaductDeckGeo, atlantisStoneMat);
    deck.position.set(87.0, y0 - 0.72, 0);
    vGroup.add(deck);

    for (const rz of [-4.75, 4.75]) {
      const rail = new THREE.Mesh(viaductRailGeo, atlantisTrimMat);
      rail.position.set(87.0, y0 + 0.45, rz);
      vGroup.add(rail);
    }

    for (let px = 57.0; px <= 120.0; px += 14.0) {
      const pier = new THREE.Mesh(viaductPierGeo, atlantisTrimMat);
      pier.position.set(px, y0 - 3.9, 0);
      vGroup.add(pier);

      for (const sideZ of [-4.75, 4.75]) {
        const post = new THREE.Mesh(bollardPostGeo, atlantisStoneMat);
        post.position.set(px, y0 + 1.0, sideZ);
        const orb = new THREE.Mesh(bollardOrbGeo, cyanCoreMat);
        orb.position.set(px, y0 + 2.25, sideZ);
        vGroup.add(post, orb);
      }

      if (px === 71.0 || px === 99.0) {
        for (const sideZ of [-5.2, 5.2]) {
          buildTridentStandard(
            vGroup,
            px,
            y0,
            sideZ,
            sideZ > 0 ? 0 : Math.PI,
            bannerPoleGeo,
            bannerCrossGeo,
            bannerClothGeo,
            atlantisStoneMat,
            goldMat,
            tridentBannerMat,
            animatedBanners,
            c * 1.7 + px * 0.1
          );
        }
      }
    }
    rootGroup.add(vGroup);
  }

  // 7. Arched Aqueduct Sky-Bridges spanning between districts (r = 72m, deck y = -17.5m)
  const aqSpanGeo = new THREE.BoxGeometry(16.5, 1.5, 5.6);
  const aqLegGeo = new THREE.CylinderGeometry(1.05, 1.35, 14.2, 10);
  disposableGeometries.push(aqSpanGeo, aqLegGeo);
  for (let s = 0; s < 12; s++) {
    const a = ((s + 0.5) / 12) * Math.PI * 2;
    // Leave cardinal viaduct rays unobstructed
    if (Math.abs(Math.cos(a)) > 0.94 || Math.abs(Math.sin(a)) > 0.94) continue;
    const ax = Math.cos(a) * RUINED_ATLANTIS_POS.outerRingRadius;
    const az = Math.sin(a) * RUINED_ATLANTIS_POS.outerRingRadius;
    const aq = new THREE.Group();
    aq.position.set(ax, y0, az);
    aq.rotation.y = -a + Math.PI / 2;

    const topSpan = new THREE.Mesh(aqSpanGeo, atlantisStoneMat);
    topSpan.position.y = RUINED_ATLANTIS_POS.aqueductDeckY - y0 - 0.75; // +7.75m
    aq.add(topSpan);
    for (const lx of [-6.4, 6.4]) {
      const leg = new THREE.Mesh(aqLegGeo, atlantisTrimMat);
      leg.position.set(lx, 1.1, 0);
      aq.add(leg);
    }
    rootGroup.add(aq);
  }

  // 8. Monumental North Citadel Spire & Vertical Cyan Energy Beam ((980, 312))
  const citGroup = new THREE.Group();
  citGroup.position.set(ATLANTIS_NORTH_CITADEL_POS.localX, y0, ATLANTIS_NORTH_CITADEL_POS.localZ);
  const citBase1Geo = new THREE.CylinderGeometry(20.0, 22.0, 2.2, 16);
  const citBase2Geo = new THREE.CylinderGeometry(14.0, 15.2, 1.6, 16);
  const citKeepGeo = new THREE.CylinderGeometry(6.8, 8.6, 14.5, 12);
  const citSpireGeo = new THREE.ConeGeometry(5.6, 12.5, 8);
  const citDomeGeo = new THREE.SphereGeometry(4.4, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5);
  const beamCoreGeo = new THREE.CylinderGeometry(1.5, 1.9, 28.0, 16, 1, true);
  const beamAuraGeo = new THREE.CylinderGeometry(3.4, 4.6, 28.0, 16, 1, true);
  disposableGeometries.push(
    citBase1Geo,
    citBase2Geo,
    citKeepGeo,
    citSpireGeo,
    citDomeGeo,
    beamCoreGeo,
    beamAuraGeo
  );

  const c1 = new THREE.Mesh(citBase1Geo, atlantisTrimMat);
  c1.position.y = -0.35;
  const c2 = new THREE.Mesh(citBase2Geo, atlantisStoneMat);
  c2.position.y = 0.75;
  const cKeep = new THREE.Mesh(citKeepGeo, warmColosseumWallMat);
  cKeep.position.y = 8.4;
  const cSpire = new THREE.Mesh(citSpireGeo, atlantisTrimMat);
  cSpire.position.y = 21.0;
  const cCrown = new THREE.Mesh(new THREE.OctahedronGeometry(1.4, 0), cyanCoreMat);
  disposableGeometries.push(cCrown.geometry);
  cCrown.position.y = 27.6;
  citGroup.add(c1, c2, cKeep, cSpire, cCrown);

  // Flanking Domed Citadel Side Shrines
  for (const sx of [-11.5, 11.5]) {
    const sCyl = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.2, 7.6, 10), atlantisStoneMat);
    disposableGeometries.push(sCyl.geometry);
    sCyl.position.set(sx, 4.6, 2.5);
    const sDome = new THREE.Mesh(citDomeGeo, goldMat);
    sDome.position.set(sx, 8.4, 2.5);
    citGroup.add(sCyl, sDome);
  }

  // Towering Vertical Cyan Energy Beam piercing upward to the surface waves
  const beamCore = new THREE.Mesh(beamCoreGeo, cyanCoreMat);
  beamCore.position.set(0, 13.5, 6.5);
  const beamAura = new THREE.Mesh(beamAuraGeo, cyanEnergyMat);
  beamAura.position.set(0, 13.5, 6.5);
  citGroup.add(beamCore, beamAura);
  rootGroup.add(citGroup);

  // 9. Northeast Acropolis & Colossal Poseidon Statue with Giant Golden Trident ((1058, 346))
  const posGroup = new THREE.Group();
  posGroup.position.set(
    ATLANTIS_POSEIDON_STATUE_POS.localX,
    y0,
    ATLANTIS_POSEIDON_STATUE_POS.localZ
  );
  posGroup.rotation.y = ATLANTIS_POSEIDON_STATUE_POS.facingYaw;

  const posStep1Geo = new THREE.BoxGeometry(36.0, 2.2, 36.0);
  const posStep2Geo = new THREE.BoxGeometry(26.0, 1.8, 26.0);
  const posPedGeo = new THREE.BoxGeometry(12.8, 9.2, 12.8);
  const posTempleColGeo = new THREE.CylinderGeometry(0.58, 0.7, 8.8, 10);
  disposableGeometries.push(posStep1Geo, posStep2Geo, posPedGeo, posTempleColGeo);

  const pStep1 = new THREE.Mesh(posStep1Geo, atlantisTrimMat);
  pStep1.position.y = -0.35;
  const pStep2 = new THREE.Mesh(posStep2Geo, atlantisStoneMat);
  pStep2.position.y = 0.65;
  const pPed = new THREE.Mesh(posPedGeo, warmColosseumWallMat);
  pPed.position.y = 5.9;
  posGroup.add(pStep1, pStep2, pPed);

  for (const cxCol of [-10.5, -4.5, 4.5, 10.5]) {
    for (const czCol of [-10.5, 10.5]) {
      const col = new THREE.Mesh(posTempleColGeo, atlantisStoneMat);
      col.position.set(cxCol, 5.6, czCol);
      posGroup.add(col);
    }
  }

  // Colossal Poseidon Statue atop pedestal (topY = -15.5m)
  try {
    const poseidonRig = createStaticStatue({
      kind: 'warrior-monk',
      pose: { clip: 'idle', atSeconds: 0.25 },
      scale: 8.2,
      weaponVisible: false,
      castShadow: !isSoftwareGl,
      receiveShadow: !isSoftwareGl,
    });
    poseidonRig.skinnedMesh.material = poseidonBronzeMat;
    poseidonRig.group.position.set(0, 10.5, 0);
    posGroup.add(poseidonRig.group);
  } catch {
    const fallbackTorso = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3.0, 12.0, 12), poseidonBronzeMat);
    disposableGeometries.push(fallbackTorso.geometry);
    fallbackTorso.position.set(0, 16.5, 0);
    posGroup.add(fallbackTorso);
  }

  // Sculpted Orichalcum Sea-King Crown & Giant 18m Golden Trident held by Poseidon
  const pCrownBand = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.24, 6, 16), goldMat);
  pCrownBand.rotation.x = Math.PI / 2;
  pCrownBand.position.set(0, 23.6, 0.15);
  const gTridentShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 17.5, 10), goldMat);
  gTridentShaft.position.set(3.4, 17.6, 1.4);
  const gTridentCross = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.42, 0.42), goldMat);
  gTridentCross.position.set(3.4, 24.4, 1.4);
  const gTridentProng = new THREE.ConeGeometry(0.36, 2.75, 6);
  disposableGeometries.push(
    pCrownBand.geometry,
    gTridentShaft.geometry,
    gTridentCross.geometry,
    gTridentProng
  );
  posGroup.add(pCrownBand, gTridentShaft, gTridentCross);
  for (const px of [-1.42, 0, 1.42]) {
    const pr = new THREE.Mesh(gTridentProng, px === 0 ? cyanCoreMat : goldMat);
    pr.position.set(3.4 + px, px === 0 ? 25.95 : 25.45, 1.4);
    posGroup.add(pr);
  }
  rootGroup.add(posGroup);

  // 10. NW Royal Baths & SW Sunken Basilica Domed Palaces (with Banners & Braziers)
  const palBaseGeo = new THREE.CylinderGeometry(18.5, 20.5, 5.2, 16);
  const palRotundaGeo = new THREE.CylinderGeometry(7.2, 7.8, 8.8, 12);
  const palDomeGeo = new THREE.SphereGeometry(7.3, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5);
  const palColGeo = new THREE.CylinderGeometry(0.48, 0.58, 8.6, 10);
  disposableGeometries.push(palBaseGeo, palRotundaGeo, palDomeGeo, palColGeo);

  for (let i = 0; i < 2; i++) {
    const dist = ATLANTIS_PALACE_DISTRICTS[i];
    const pg = new THREE.Group();
    pg.position.set(dist.localX, y0, dist.localZ);
    const pBase = new THREE.Mesh(palBaseGeo, atlantisTrimMat);
    pBase.position.y = -2.6;
    const pRot = new THREE.Mesh(palRotundaGeo, warmColosseumWallMat);
    pRot.position.y = 4.4;
    const pDom = new THREE.Mesh(palDomeGeo, i === 0 ? atlantisTrimMat : goldMat);
    pDom.position.y = 8.8;
    const pGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.9, 0), cyanCoreMat);
    disposableGeometries.push(pGem.geometry);
    pGem.position.y = 16.8;
    pg.add(pBase, pRot, pDom, pGem);

    for (let k = 0; k < 8; k++) {
      const ka = (k / 8) * Math.PI * 2;
      const pCol = new THREE.Mesh(palColGeo, atlantisStoneMat);
      pCol.position.set(Math.cos(ka) * 12.2, 4.3, Math.sin(ka) * 12.2);
      pg.add(pCol);
    }
    buildTridentStandard(
      pg,
      0,
      0,
      14.5,
      0,
      bannerPoleGeo,
      bannerCrossGeo,
      bannerClothGeo,
      atlantisStoneMat,
      goldMat,
      tridentBannerMat,
      animatedBanners,
      i * 2.1
    );
    rootGroup.add(pg);
  }

  // 10b. Flanking Multi-Tiered Domed Skyline Palaces framing the North Citadel & Ocean Horizon
  const vistaPalaces: ReadonlyArray<readonly [number, number, number]> = [
    [-46, -104, 1.05],
    [46, -104, 1.05],
    [-92, -22, 0.92],
    [98, 22, 0.92],
  ];
  for (let vp = 0; vp < vistaPalaces.length; vp++) {
    const [vx, vz, vs] = vistaPalaces[vp];
    const vpg = new THREE.Group();
    vpg.position.set(vx, y0, vz);
    vpg.scale.setScalar(vs);
    const vpBase = new THREE.Mesh(palBaseGeo, atlantisTrimMat);
    vpBase.position.y = -2.6;
    const vpRot = new THREE.Mesh(palRotundaGeo, warmColosseumWallMat);
    vpRot.position.y = 4.4;
    const vpDom = new THREE.Mesh(palDomeGeo, vp % 2 === 0 ? goldMat : cyanCoreMat);
    vpDom.position.y = 8.8;
    const vpUpper = new THREE.Mesh(palRotundaGeo, atlantisStoneMat);
    vpUpper.scale.set(0.52, 0.72, 0.52);
    vpUpper.position.y = 14.2;
    const vpSpire = new THREE.Mesh(citSpireGeo, goldMat);
    vpSpire.scale.set(0.65, 0.58, 0.65);
    vpSpire.position.y = 20.6;
    vpg.add(vpBase, vpRot, vpDom, vpUpper, vpSpire);
    for (let k = 0; k < 6; k++) {
      const ka = (k / 6) * Math.PI * 2;
      const pCol = new THREE.Mesh(palColGeo, atlantisStoneMat);
      pCol.position.set(Math.cos(ka) * 11.2, 4.3, Math.sin(ka) * 11.2);
      vpg.add(pCol);
    }
    rootGroup.add(vpg);
  }

  // 11. Southeast Dead King Necropolis Memorial (ded_king_skelton.glb preserved!)
  const seMemorial = new THREE.Group();
  seMemorial.position.set(
    ATLANTIS_DEAD_KING_STATUE_POS.localX,
    y0,
    ATLANTIS_DEAD_KING_STATUE_POS.localZ
  );
  const seDeck = new THREE.Mesh(palBaseGeo, atlantisTrimMat);
  seDeck.position.y = -2.6;
  const dkPed = new THREE.Mesh(
    new THREE.BoxGeometry(
      ATLANTIS_DEAD_KING_STATUE_POS.pedestalHalfExtent * 2,
      ATLANTIS_DEAD_KING_STATUE_POS.pedestalHeight,
      ATLANTIS_DEAD_KING_STATUE_POS.pedestalHalfExtent * 2
    ),
    atlantisStoneMat
  );
  disposableGeometries.push(dkPed.geometry);
  dkPed.position.y = ATLANTIS_DEAD_KING_STATUE_POS.pedestalHeight * 0.5;
  const dkMount = new THREE.Group();
  dkMount.position.y = ATLANTIS_DEAD_KING_STATUE_POS.pedestalHeight;
  dkMount.rotation.y = ATLANTIS_DEAD_KING_STATUE_POS.facingYaw;
  seMemorial.add(seDeck, dkPed, dkMount);
  rootGroup.add(seMemorial);

  loadStatueModel('ded_king_skelton')
    .then((asset) => {
      if (!rootGroup.parent) return;
      const inst = createStatueModelInstance(asset, {
        scale: ATLANTIS_DEAD_KING_STATUE_POS.statueScale,
        castShadow: !isSoftwareGl,
        receiveShadow: !isSoftwareGl,
      });
      dkMount.add(inst);
    })
    .catch((err: unknown) => {
      ctx.logger.warn('Atlantis Dead King statue could not load', { error: String(err) });
    });

  // 12. Craggy Perimeter Coral Reef Cliffs, Cliffside Temple Balconies & Vibrant Coral Gardens
  const reefSpireGeo = new THREE.ConeGeometry(8.5, 19.0, 6);
  const reefLedgeGeo = new THREE.BoxGeometry(10.5, 3.2, 10.5);
  const coralBranchGeo = new THREE.ConeGeometry(0.65, 2.4, 5);
  const coralFanGeo = new THREE.CylinderGeometry(1.15, 0.28, 0.85, 7);
  disposableGeometries.push(reefSpireGeo, reefLedgeGeo, coralBranchGeo, coralFanGeo);

  for (let i = 0; i < ATLANTIS_REEF_PEAKS.length; i++) {
    const rp = ATLANTIS_REEF_PEAKS[i];
    // Cluster 3 rugged jagged spires + stepped temple terrace per reef cliff peak (replaces smooth blobs)
    for (let s = 0; s < 3; s++) {
      const ang = i * 1.3 + s * 2.1;
      const offR = s === 0 ? 0 : 7.5 + s * 2.2;
      const crag = new THREE.Mesh(reefSpireGeo, reefRockMat);
      const hScale = s === 0 ? 1.15 : 0.78 - s * 0.1;
      crag.position.set(
        rp.localX + Math.cos(ang) * offR,
        y0 + 3.2 * hScale,
        rp.localZ + Math.sin(ang) * offR
      );
      crag.scale.set(0.95 + (s % 2) * 0.35, hScale, 0.85);
      crag.rotation.set((s - 1) * 0.08, ang, (s - 1) * 0.06);
      rootGroup.add(crag);
    }

    // Ruined coral-overgrown stone balcony & Royal Trident Banner perched along inner reef face
    const toCenterAng = Math.atan2(-rp.localZ, -rp.localX);
    const terrace = new THREE.Mesh(reefLedgeGeo, atlantisTrimMat);
    terrace.position.set(
      rp.localX + Math.cos(toCenterAng) * 8.5,
      rp.topY - 3.6,
      rp.localZ + Math.sin(toCenterAng) * 8.5
    );
    terrace.rotation.y = -toCenterAng;
    rootGroup.add(terrace);

    if (i % 2 === 0) {
      buildTridentStandard(
        rootGroup,
        rp.localX + Math.cos(toCenterAng) * 10.2,
        rp.topY - 2.0,
        rp.localZ + Math.sin(toCenterAng) * 10.2,
        -toCenterAng + Math.PI / 2,
        bannerPoleGeo,
        bannerCrossGeo,
        bannerClothGeo,
        atlantisStoneMat,
        goldMat,
        tridentBannerMat,
        animatedBanners,
        i * 0.9
      );
    }
  }

  const coralMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.56,
    metalness: 0.05,
    emissive: new THREE.Color(0x281238),
    emissiveIntensity: 0.45,
  });
  disposableMaterials.push(coralMat);
  const coralCount = isSoftwareGl ? 96 : 168;
  const coralInst = new THREE.InstancedMesh(coralBranchGeo, coralMat, coralCount);
  const coralColors = [0xf43f5e, 0xf97316, 0xc026d3, 0x8b5cf6, 0x06b6d4, 0xf59e0b, 0xec4899];
  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();
  for (let i = 0; i < coralCount; i++) {
    const rp = ATLANTIS_REEF_PEAKS[i % ATLANTIS_REEF_PEAKS.length];
    const ang = (i * 2.39996) % (Math.PI * 2);
    const rr = 2.5 + ((i * 7.3) % Math.max(5, rp.radius * 0.48));
    dummy.position.set(
      rp.localX + Math.cos(ang) * rr,
      rp.topY - 2.4 - (i % 5) * 1.4,
      rp.localZ + Math.sin(ang) * rr
    );
    const sc = 0.85 + (i % 4) * 0.36;
    dummy.scale.set(sc, sc * 1.45, sc);
    dummy.rotation.set((i % 3) * 0.18 - 0.18, ang, ((i + 1) % 3) * 0.18 - 0.18);
    dummy.updateMatrix();
    coralInst.setMatrixAt(i, dummy.matrix);
    coralInst.setColorAt(i, cTmp.setHex(coralColors[i % coralColors.length]));
  }
  coralInst.instanceMatrix.needsUpdate = true;
  if (coralInst.instanceColor) coralInst.instanceColor.needsUpdate = true;
  rootGroup.add(coralInst);

  // 13. Bioluminescent Abyssal Medusa Bells & Rising Bubble Stream
  const animatedMedusas: IAnimatedMedusa[] = [];
  const medBellGeo = new THREE.SphereGeometry(2.1, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58);
  const medCoreGeo = new THREE.SphereGeometry(0.95, 10, 8);
  const medTentGeo = new THREE.CylinderGeometry(0.05, 0.02, 5.2, 5);
  const medMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.62,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const medPinkMat = new THREE.MeshBasicMaterial({
    color: 0xa855f7,
    transparent: true,
    opacity: 0.52,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  disposableGeometries.push(medBellGeo, medCoreGeo, medTentGeo);
  disposableMaterials.push(medMat, medPinkMat);

  const medSpots: ReadonlyArray<readonly [number, number, number]> = [
    [94, -56, -8.5],
    [108, -68, -12.0],
    [-86, -42, -10.5],
    [-78, 54, -9.5],
    [42, -88, -7.8],
    [-22, 86, -11.0],
  ];
  for (let m = 0; m < medSpots.length; m++) {
    const [mx, mz, my] = medSpots[m];
    const mg = new THREE.Group();
    mg.position.set(mx, my, mz);
    const bell = new THREE.Mesh(medBellGeo, m % 2 === 0 ? medMat : medPinkMat);
    const inner = new THREE.Mesh(medCoreGeo, cyanEnergyMat);
    inner.position.y = 0.25;
    mg.add(bell, inner);
    for (let t = 0; t < 5; t++) {
      const ta = (t / 5) * Math.PI * 2;
      const tent = new THREE.Mesh(medTentGeo, m % 2 === 0 ? medMat : medPinkMat);
      tent.position.set(Math.cos(ta) * 0.85, -2.4, Math.sin(ta) * 0.85);
      mg.add(tent);
    }
    rootGroup.add(mg);
    animatedMedusas.push({ group: mg, baseX: mx, baseY: my, baseZ: mz, phase: m * 1.1 });
  }

  // Rising underwater Bubble Plume Points
  const bubbleCount = isSoftwareGl ? 120 : 220;
  const bubblePos = new Float32Array(bubbleCount * 3);
  for (let i = 0; i < bubbleCount; i++) {
    const ba = (i * 2.39996) % (Math.PI * 2);
    const br = 54.0 + ((i * 11.7) % 88.0);
    bubblePos[i * 3 + 0] = Math.cos(ba) * br;
    bubblePos[i * 3 + 1] = -30.0 + ((i * 5.3) % 28.0);
    bubblePos[i * 3 + 2] = Math.sin(ba) * br;
  }
  const bubbleGeo = new THREE.BufferGeometry();
  bubbleGeo.setAttribute('position', new THREE.BufferAttribute(bubblePos, 3));
  const bubbleMat = new THREE.PointsMaterial({
    color: 0xbae6fd,
    size: 0.42,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  disposableGeometries.push(bubbleGeo);
  disposableMaterials.push(bubbleMat);
  const bubblePlumePoints = new THREE.Points(bubbleGeo, bubbleMat);
  rootGroup.add(bubblePlumePoints);

  // 14. Surface Wayfinder Mooring Pier & Dive Beacon at (dockX = 886, dockZ = 420, y = 2.15)
  const dockLocalX = RUINED_ATLANTIS_POS.dockX - RUINED_ATLANTIS_POS.x; // -94.0
  const dockGroup = new THREE.Group();
  dockGroup.position.set(dockLocalX + 3.5, RUINED_ATLANTIS_POS.dockY, 0);
  const pierDeckGeo = new THREE.BoxGeometry(11.4, 0.9, 9.8);
  const pierPylonGeo = new THREE.CylinderGeometry(0.45, 0.65, 5.2, 8);
  const diveBeamGeo = new THREE.CylinderGeometry(0.85, 1.8, 28.0, 12, 1, true);
  disposableGeometries.push(pierDeckGeo, pierPylonGeo, diveBeamGeo);

  const pierDeck = new THREE.Mesh(pierDeckGeo, atlantisStoneMat);
  pierDeck.position.y = -0.45;
  dockGroup.add(pierDeck);
  for (const px of [-4.2, 4.2]) {
    for (const pz of [-4.1, 4.1]) {
      const pylon = new THREE.Mesh(pierPylonGeo, atlantisTrimMat);
      pylon.position.set(px, 0.8, pz);
      const orb = new THREE.Mesh(bollardOrbGeo, cyanCoreMat);
      orb.position.set(px, 3.8, pz);
      dockGroup.add(pylon, orb);
    }
  }
  const diveSonarBeam = new THREE.Mesh(diveBeamGeo, cyanEnergyMat);
  diveSonarBeam.position.set(0, -14.2, 0);
  dockGroup.add(diveSonarBeam);
  rootGroup.add(dockGroup);

  // 15. Interactive Treasure Chests (Sovereign Vault + Basilica + Poseidon Shrine)
  const chestVisuals: IAtlantisChestVisual[] = [];
  const chestBodyGeo = new THREE.BoxGeometry(1.36, 0.72, 0.88);
  const chestLidGeo = new THREE.BoxGeometry(1.4, 0.28, 0.92);
  const chestLockGeo = new THREE.BoxGeometry(0.24, 0.28, 0.16);
  const chestWoodMat = archAssets?.imperialDoorWoodMat ?? atlantisTrimMat;
  disposableGeometries.push(chestBodyGeo, chestLidGeo, chestLockGeo);

  for (const ch of ATLANTIS_CHESTS) {
    const cg = new THREE.Group();
    cg.position.set(ch.x - RUINED_ATLANTIS_POS.x, ch.y, ch.z - RUINED_ATLANTIS_POS.z);
    const body = new THREE.Mesh(chestBodyGeo, chestWoodMat);
    body.position.y = 0.36;
    const band = new THREE.Mesh(chestBodyGeo, goldMat);
    band.scale.set(1.03, 0.18, 1.03);
    band.position.y = 0.56;
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.72, -0.44);
    const lid = new THREE.Mesh(chestLidGeo, chestWoodMat);
    lid.position.set(0, 0.14, 0.44);
    lidPivot.add(lid);
    const lockMesh = new THREE.Mesh(chestLockGeo, ch.requiresAtlantisBoss ? cyanCoreMat : goldMat);
    lockMesh.position.set(0, 0.62, 0.46);
    cg.add(body, band, lidPivot, lockMesh);
    rootGroup.add(cg);
    chestVisuals.push({ id: ch.id, lidPivot, lockMesh, currentAngle: 0 });
  }

  // 16. Seated & Interactive Arena Boss: Lord Thalassar
  initAtlantisBoss(rootGroup, isSoftwareGl, {
    geometries: disposableGeometries,
    materials: disposableMaterials,
  });

  scene.add(rootGroup);
  distanceCulledObjects.push({
    obj: rootGroup,
    cx: RUINED_ATLANTIS_POS.x,
    cz: RUINED_ATLANTIS_POS.z,
    radius: 195.0,
    maxDist: 360.0,
  });

  // 17. Per-frame Animation Update
  let lastT = 0;
  const updateAtlantisCity = (
    elapsedTime: number,
    playerX: number,
    playerY: number,
    playerZ: number,
    openedChestIds?: readonly string[],
    playerState?: IPlayerState
  ): void => {
    if (!rootGroup.visible) {
      lastT = elapsedTime;
      return;
    }
    const dt = Math.max(0.001, Math.min(0.05, elapsedTime - lastT));
    lastT = elapsedTime;

    domeMat.uniforms.uTime.value = elapsedTime;
    surfaceCeilingMat.uniforms.uTime.value = elapsedTime;

    // Gentle ocean current sway on Royal Trident Banners
    for (let i = 0; i < animatedBanners.length; i++) {
      const b = animatedBanners[i];
      b.mesh.rotation.x = Math.sin(elapsedTime * 2.1 + b.phase) * 0.085;
      b.mesh.rotation.z = Math.cos(elapsedTime * 1.5 + b.phase) * 0.035;
    }

    // Flickering Golden Braziers atop Colosseum Upper Rim
    for (let i = 0; i < animatedFlames.length; i++) {
      const fl = animatedFlames[i];
      const f = 0.88 + Math.sin(elapsedTime * 9.5 + fl.phase) * 0.16;
      fl.outer.scale.set(0.95 + Math.cos(elapsedTime * 7.2 + fl.phase) * 0.08, f, 0.95);
      fl.outer.position.y = fl.baseY + (f - 1.0) * 0.7;
      fl.inner.scale.setScalar(0.92 + Math.sin(elapsedTime * 12.0 + fl.phase) * 0.12);
    }

    // Citadel Vertical Energy Beam Pulse
    const beamPulse = 0.92 + Math.sin(elapsedTime * 3.4) * 0.12;
    beamAura.scale.set(beamPulse, 1.0, beamPulse);
    cyanEnergyMat.opacity = 0.62 + Math.sin(elapsedTime * 2.8) * 0.16;

    // Drifting Bioluminescent Medusa Bells
    for (let i = 0; i < animatedMedusas.length; i++) {
      const md = animatedMedusas[i];
      const pulse = Math.sin(elapsedTime * 2.2 + md.phase);
      md.group.position.set(
        md.baseX + Math.sin(elapsedTime * 0.45 + md.phase) * 2.4,
        md.baseY + pulse * 1.4,
        md.baseZ + Math.cos(elapsedTime * 0.42 + md.phase) * 2.4
      );
      const bellScaleXZ = 1.0 - pulse * 0.09;
      md.group.scale.set(bellScaleXZ, 1.0 + pulse * 0.08, bellScaleXZ);
    }

    // Rising Seafloor Bubble Plumes
    const posAttr = bubbleGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < bubbleCount; i++) {
      let by = posAttr.getY(i) + dt * (2.6 + (i % 4) * 0.55);
      if (by > -1.0) by = -30.5;
      posAttr.setY(i, by);
    }
    posAttr.needsUpdate = true;

    // Vault & Relic Chest lids + Sovereign lock shimmer
    const bossCleared = isAtlantisBossDefeated();
    for (let i = 0; i < chestVisuals.length; i++) {
      const ch = chestVisuals[i];
      const isOpen = openedChestIds ? openedChestIds.includes(ch.id) : false;
      const targetAngle = isOpen ? -1.15 : 0;
      ch.currentAngle += (targetAngle - ch.currentAngle) * Math.min(1, dt * 8.0);
      ch.lidPivot.rotation.x = ch.currentAngle;
      if (ch.id === 'chest-atlantis-sovereign-vault') {
        ch.lockMesh.visible = !bossCleared && !isOpen;
      }
    }

    // Advance Arena Boss AI
    updateAtlantisBoss(dt, elapsedTime, playerX, playerY, playerZ, playerState);
  };

  return { rootGroup, updateAtlantisCity };
}
