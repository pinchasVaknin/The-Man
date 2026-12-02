// ============================================================================
// MODULE: World / Models / Structures / Dragon Realm Builder
// DESIGN: Constructs the Surface Dragon Mirror Gate and the isolated Dragon
//         Mirror Sanctum dimension (Astral Nebula Sky, Obsidian Sanctuary Plaza,
//         Bone & Crystal Dragon Daises, Floating Islands & Portal Shaders) (SRP)
// SUMMARY: Builds distance-culled surface portal shrine meshes + GLSL portal
//          vortex and the full otherworldly Dragon Realm environment with pooled
//          lighting and zero-GC per-frame updates.
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import * as THREE from 'three';
import {
  DRAGON_PORTAL_SHRINE_POS,
  DRAGON_SHRINE_BRIDGES,
  DRAGON_SHRINE_CIRCUMFERENTIAL_PASS,
  DRAGON_SHRINE_CRATER_ICE_FORMATIONS,
  DRAGON_SHRINE_CRATER_LADDERS,
  DRAGON_SHRINE_PASS_HOUSES,
  DRAGON_SHRINE_PASS_LANTERNS,
  DRAGON_SHRINE_WATERFALL_ANGLES,
  DRAGON_REALM_ARRIVAL_DAIS,
  DRAGON_REALM_CAUSEWAY,
  DRAGON_REALM_EAST_BRIDGE,
  DRAGON_REALM_EAST_DAIS,
  DRAGON_REALM_LAVA_VENTS,
  DRAGON_REALM_NORTH_THRONE,
  DRAGON_REALM_ORIGIN,
  DRAGON_REALM_PLAZA,
  DRAGON_REALM_RETURN_GATE,
  DRAGON_REALM_SCORCHED_ZONES,
  DRAGON_REALM_WEST_DAIS,
} from '../../domain/landmarks/dragonRealm/dragonRealmLayout';
import {
  dragonRealmTerrainHeightAt,
  isInsideDragonRealm,
  isSurfaceDragonPortalActive,
  signedDistToDragonRealmContinent,
  surfaceDragonShrineHeightAt,
  surfaceDragonShrineTerrainHeightAt,
} from '../../domain/landmarks/dragonRealm/dragonRealmWorld';
import { getActiveWorldAnimals } from '../../systems/boidsAndWildlifeSystem';
import { groundHeightAt } from '../../systems/terrainAndBiomeSystem';
import { VIEW_DISTANCE, isWithinViewDistance } from '../../terrainMath';
import type { IWorldModelBuildContext } from '../types';
import {
  createDragonRealmModelInstance,
  isDragonRealmModelLoaded,
  loadDragonRealmModel,
  type IDragonRealmModelAsset,
} from './dragonRealmAssets';
// #endregion

// ======================== SHADERS & TEXTURES ======================== \\
// #region Shaders & Textures
function createRadialGlowSpriteTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    grad.addColorStop(0.28, 'rgba(216, 180, 254, 0.85)');
    grad.addColorStop(0.65, 'rgba(99, 102, 241, 0.28)');
    grad.addColorStop(1.0, 'rgba(15, 10, 30, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSanctuarySigilTexture(): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;

    // Dark obsidian slate base
    const baseGrad = ctx.createRadialGradient(cx, cy, 40, cx, cy, cx);
    baseGrad.addColorStop(0, '#1e1635');
    baseGrad.addColorStop(0.55, '#131024');
    baseGrad.addColorStop(1, '#0b0915');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, size, size);

    // Subtle radial stone tile joints
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.14)';
    ctx.lineWidth = 3;
    for (const r of [140, 240, 340, 440, 488]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 140, cy + Math.sin(a) * 140);
      ctx.lineTo(cx + Math.cos(a) * 488, cy + Math.sin(a) * 488);
      ctx.stroke();
    }

    // Glowing arcane octagram
    ctx.save();
    ctx.translate(cx, cy);
    ctx.shadowColor = '#a855f7';
    ctx.shadowBlur = 18;
    ctx.strokeStyle = 'rgba(196, 181, 253, 0.72)';
    ctx.lineWidth = 4;
    for (let k = 0; k < 2; k++) {
      ctx.beginPath();
      for (let i = 0; i <= 4; i++) {
        const ang = (i / 4) * Math.PI * 2 + k * (Math.PI / 4);
        const px = Math.cos(ang) * 320;
        const py = Math.sin(ang) * 320;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    // Inner rune circles
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 210, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 118, 0, Math.PI * 2);
    ctx.stroke();

    // Glyph ticks along ring
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const r0 = i % 3 === 0 ? 226 : 232;
      const r1 = 256;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.stroke();
    }
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createPortalVortexShaderMaterial(
  colorCoreHex: number,
  colorEdgeHex: number
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColorCore: { value: new THREE.Color(colorCoreHex) },
      uColorEdge: { value: new THREE.Color(colorEdgeHex) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColorCore;
      uniform vec3 uColorEdge;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;

        float angle = atan(p.y, p.x);
        float swirl = angle + 4.8 * (1.0 - r) - uTime * 2.4;
        float spiral1 = sin(swirl * 3.0 + noise(p * 4.5 + uTime * 0.45) * 4.2);
        float spiral2 = cos(swirl * 5.0 - uTime * 1.6 + r * 8.0);
        float energy = smoothstep(-0.35, 0.95, spiral1 * 0.55 + spiral2 * 0.45);

        float rim = smoothstep(0.62, 0.98, r) * (1.0 - smoothstep(0.95, 1.0, r));
        float abyssCore = 1.0 - smoothstep(0.0, 0.42, r);

        vec3 col = mix(vec3(0.02, 0.01, 0.06), uColorEdge, energy * 0.78);
        col = mix(col, uColorCore, rim * 1.15 + smoothstep(0.25, 0.78, energy) * 0.65);
        col += vec3(0.65, 0.92, 1.0) * pow(max(0.0, spiral1 * spiral2), 3.0) * (1.0 - r) * 0.8;
        col *= (1.0 - abyssCore * 0.52);

        float alpha = clamp((0.76 + energy * 0.24 + rim * 0.4) * (1.0 - smoothstep(0.94, 1.0, r)), 0.0, 1.0);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

function createNebulaSkyDomeMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec3 vDir;

      float hash3(vec3 p) {
        p = fract(p * vec3(443.8975, 397.2973, 491.1871));
        p += dot(p, p.yxz + 19.19);
        return fract((p.x + p.y) * p.z);
      }

      float noise3(vec3 p) {
        vec3 i = floor(p);
        vec3 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(
            mix(hash3(i + vec3(0,0,0)), hash3(i + vec3(1,0,0)), f.x),
            mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x),
            f.y
          ),
          mix(
            mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x),
            mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x),
            f.y
          ),
          f.z
        );
      }

      float fbm3(vec3 p) {
        float v = 0.0;
        float amp = 0.5;
        for (int i = 0; i < 4; i++) {
          v += amp * noise3(p);
          p = p * 2.05 + vec3(1.7, 3.1, 2.3);
          amp *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vDir);
        float horizonGlow = exp(-abs(d.y) * 3.6);
        float upper = smoothstep(-0.2, 0.85, d.y);

        vec3 skyCol = mix(vec3(0.07, 0.03, 0.16), vec3(0.02, 0.01, 0.07), upper);
        skyCol += vec3(0.14, 0.05, 0.28) * horizonGlow;

        float nebA = fbm3(d * 2.8 + vec3(uTime * 0.008, 0.0, -uTime * 0.006));
        float nebB = fbm3(d * 4.4 - vec3(0.0, uTime * 0.006, uTime * 0.009));
        float auroraBand = exp(-pow((d.y - 0.18 + sin(d.x * 3.2 + uTime * 0.12) * 0.12) * 3.4, 2.0));

        skyCol += vec3(0.32, 0.11, 0.54) * smoothstep(0.42, 0.85, nebA) * 0.72;
        skyCol += vec3(0.06, 0.45, 0.58) * smoothstep(0.48, 0.88, nebB) * auroraBand * 0.95;

        // Smooth circular starfield (two octaves of twinkling cosmic pinpoints)
        vec3 starCoordA = d * 155.0;
        float starValA = hash3(floor(starCoordA));
        float starGlowA = smoothstep(0.42, 0.04, length(fract(starCoordA) - 0.5));
        float starMaskA = smoothstep(0.985, 0.999, starValA) * starGlowA;
        float twinkleA = 0.6 + 0.4 * sin(uTime * 2.2 + starValA * 90.0);

        vec3 starCoordB = d * 245.0;
        float starValB = hash3(floor(starCoordB));
        float starGlowB = smoothstep(0.38, 0.03, length(fract(starCoordB) - 0.5));
        float starMaskB = smoothstep(0.989, 0.9995, starValB) * starGlowB;
        float twinkleB = 0.55 + 0.45 * cos(uTime * 1.7 + starValB * 75.0);

        skyCol += vec3(0.84, 0.92, 1.0) * starMaskA * twinkleA * 1.65;
        skyCol += vec3(0.95, 0.80, 1.0) * starMaskB * twinkleB * 1.25;

        gl_FragColor = vec4(skyCol, 1.0);
      }
    `,
    side: THREE.BackSide,
    fog: false,
    depthWrite: false,
  });
}

function createVoidMistPlaneMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        vec2 c = vUv * 2.0 - 1.0;
        float dist = length(c);
        float edgeFade = 1.0 - smoothstep(0.55, 1.0, dist);
        float w1 = noise(vUv * 12.0 + vec2(uTime * 0.04, -uTime * 0.03));
        float w2 = noise(vUv * 24.0 - vec2(uTime * 0.06, uTime * 0.05));
        float cloud = smoothstep(0.32, 0.85, w1 * 0.65 + w2 * 0.35);

        vec3 col = mix(vec3(0.04, 0.02, 0.10), vec3(0.16, 0.08, 0.34), cloud);
        col += vec3(0.05, 0.28, 0.42) * smoothstep(0.62, 0.92, w2) * 0.55;
        gl_FragColor = vec4(col, edgeFade * (0.42 + cloud * 0.38));
      }
    `,
    transparent: true,
    depthWrite: false,
  });
}

function createGlacialWaterfallShaderMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        float flow1 = noise(vec2(vUv.x * 10.0, vUv.y * 8.0 + uTime * 2.7));
        float flow2 = noise(vec2(vUv.x * 22.0 + 3.1, vUv.y * 16.0 + uTime * 4.2));
        float streak = smoothstep(0.22, 0.85, flow1 * 0.58 + flow2 * 0.42);
        float bottomFoam = smoothstep(0.22, 0.0, vUv.y);
        float topCrestFoam = smoothstep(0.86, 0.99, vUv.y) * 0.65;
        float topFade = smoothstep(1.0, 0.94, vUv.y);
        float sideEdge = 1.0 - smoothstep(0.36, 0.5, abs(vUv.x - 0.5));

        vec3 deepAqua = vec3(0.24, 0.66, 0.92);
        vec3 whiteFoam = vec3(0.92, 0.98, 1.0);
        vec3 col = mix(deepAqua, whiteFoam, clamp(streak * 0.85 + bottomFoam * 0.9 + topCrestFoam, 0.0, 1.0));
        float alpha = sideEdge * topFade * (0.62 + streak * 0.34 + bottomFoam * 0.3);
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.96));
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

function createCraterMistMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        float ringMask = smoothstep(0.28, 0.46, r) * (1.0 - smoothstep(0.76, 1.0, r));
        float m1 = noise(vUv * 8.0 + vec2(uTime * 0.05, -uTime * 0.03));
        float m2 = noise(vUv * 16.0 - vec2(uTime * 0.08, uTime * 0.04));
        float cloud = smoothstep(0.26, 0.82, m1 * 0.65 + m2 * 0.35);
        vec3 mistCol = mix(vec3(0.62, 0.82, 0.96), vec3(0.88, 0.95, 1.0), cloud);
        gl_FragColor = vec4(mistCol, ringMask * cloud * 0.44);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}
// #endregion

// ======================== PORTAL VORTEX HELPER ======================== \\
// #region Portal Vortex Helper
interface IPortalVortexRig {
  readonly group: THREE.Group;
  readonly vortexMat: THREE.ShaderMaterial;
  readonly haloRing: THREE.Mesh;
  readonly ovalScaleY: number;
  readonly embers: THREE.Points;
  readonly emberPhase: Float32Array;
  readonly emberBaseRadius: Float32Array;
}

function buildMirrorPortalVortexRig(
  ctx: IWorldModelBuildContext,
  radius: number,
  ovalScaleY: number,
  colorCoreHex: number,
  colorEdgeHex: number,
  glowSpriteTex: THREE.CanvasTexture
): IPortalVortexRig {
  const { disposableGeometries, disposableMaterials } = ctx;
  const group = new THREE.Group();

  // Solid opaque abyss disc completely concealing the statue's black circle behind the portal
  const backGeo = new THREE.CircleGeometry(radius * 1.005, 56);
  const backMat = new THREE.MeshBasicMaterial({
    color: 0x04020b,
    side: THREE.DoubleSide,
    depthWrite: true,
  });
  disposableGeometries.push(backGeo);
  disposableMaterials.push(backMat);
  const backDisc = new THREE.Mesh(backGeo, backMat);
  backDisc.scale.set(1, ovalScaleY, 1);
  backDisc.position.z = 0;
  group.add(backDisc);

  // Swirling cosmic shader portal facing outward (+Z) and inward (-Z) flush over the statue's black circle
  const vortexGeo = new THREE.CircleGeometry(radius, 56);
  const vortexMat = createPortalVortexShaderMaterial(colorCoreHex, colorEdgeHex);
  disposableGeometries.push(vortexGeo);
  disposableMaterials.push(vortexMat);
  const vortexMeshFront = new THREE.Mesh(vortexGeo, vortexMat);
  vortexMeshFront.scale.set(1, ovalScaleY, 1);
  vortexMeshFront.position.z = 0.045;
  group.add(vortexMeshFront);

  const vortexMeshBack = new THREE.Mesh(vortexGeo, vortexMat);
  vortexMeshBack.scale.set(1, ovalScaleY, 1);
  vortexMeshBack.rotation.y = Math.PI;
  vortexMeshBack.position.z = -0.045;
  group.add(vortexMeshBack);

  // Outer glowing rune halo torus framing the mirror circle
  const haloTube = Math.max(0.045, radius * 0.036);
  const haloGeo = new THREE.TorusGeometry(radius * 1.015, haloTube, 12, 56);
  const haloMat = new THREE.MeshBasicMaterial({
    color: colorCoreHex,
    transparent: true,
    opacity: 0.88,
  });
  disposableGeometries.push(haloGeo);
  disposableMaterials.push(haloMat);
  const haloRing = new THREE.Mesh(haloGeo, haloMat);
  haloRing.scale.set(1, ovalScaleY, 1);
  haloRing.position.z = 0.055;
  group.add(haloRing);

  // Orbiting portal embers scaled with aperture radius
  const count = ctx.isSoftwareGl ? 40 : 88;
  const positions = new Float32Array(count * 3);
  const emberPhase = new Float32Array(count);
  const emberBaseRadius = new Float32Array(count);
  const depthScale = Math.max(1.0, radius * 0.45);
  for (let i = 0; i < count; i++) {
    emberPhase[i] = (i / count) * Math.PI * 2;
    emberBaseRadius[i] = radius * (0.48 + ((i * 17) % 19) / 28);
    positions[i * 3] = Math.cos(emberPhase[i]) * emberBaseRadius[i];
    positions[i * 3 + 1] = Math.sin(emberPhase[i]) * emberBaseRadius[i] * ovalScaleY;
    positions[i * 3 + 2] = (0.06 + (i % 7) * 0.035) * depthScale;
  }
  const emberGeo = new THREE.BufferGeometry();
  emberGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const emberMat = new THREE.PointsMaterial({
    size: Math.max(0.24, radius * 0.16),
    map: glowSpriteTex,
    color: colorCoreHex,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  disposableGeometries.push(emberGeo);
  disposableMaterials.push(emberMat);
  const embers = new THREE.Points(emberGeo, emberMat);
  group.add(embers);

  return { group, vortexMat, haloRing, ovalScaleY, embers, emberPhase, emberBaseRadius };
}

function updatePortalVortexRig(rig: IPortalVortexRig, elapsedTime: number): void {
  rig.vortexMat.uniforms.uTime.value = elapsedTime;
  rig.haloRing.rotation.z = elapsedTime * 0.35;
  const pulse = 1.0 + Math.sin(elapsedTime * 2.6) * 0.025;
  rig.haloRing.scale.set(pulse, pulse * rig.ovalScaleY, 1);

  const posAttr = rig.embers.geometry.getAttribute('position') as THREE.BufferAttribute;
  const arr = posAttr.array as Float32Array;
  const count = rig.emberPhase.length;
  for (let i = 0; i < count; i++) {
    const baseR = rig.emberBaseRadius[i];
    const wobble = Math.max(0.16, baseR * 0.08);
    const a = rig.emberPhase[i] + elapsedTime * (0.65 + (i % 5) * 0.14);
    const r = baseR + Math.sin(elapsedTime * 2.2 + i) * wobble;
    arr[i * 3] = Math.cos(a) * r;
    arr[i * 3 + 1] = Math.sin(a) * r * rig.ovalScaleY;
    arr[i * 3 + 2] = 0.16 + Math.sin(elapsedTime * 3.1 + i * 0.7) * wobble * 0.8;
  }
  posAttr.needsUpdate = true;
}
// #endregion

// ======================== PUBLIC ORCHESTRATOR ======================== \\
// #region Builder Entrypoint
export interface IDragonRealmHandles {
  readonly surfaceShrineGroup: THREE.Group;
  readonly dragonRealmGroup: THREE.Group;
  readonly updateDragonRealm: (elapsedTime: number, playerX: number, playerY: number, playerZ: number) => void;
}

/**
 * Summary: Builds the Surface Dragon Mirror Gate + swirling portal AND the entire
 *          isolated Dragon Mirror Sanctum dimension ("Other World").
 */
export function buildDragonRealmModels(ctx: IWorldModelBuildContext): IDragonRealmHandles {
  const {
    scene,
    isSoftwareGl,
    disposableGeometries,
    disposableMaterials,
    disposableTextures,
    distanceCulledObjects,
    lanternLights,
  } = ctx;

  const glowSpriteTex = createRadialGlowSpriteTexture();
  const sigilTex = createSanctuarySigilTexture();
  disposableTextures.push(glowSpriteTex, sigilTex);

  // Shared materials for the Surface Altar & Dragon Realm obsidian architecture
  const obsidianMat = new THREE.MeshStandardMaterial({
    color: 0x161224,
    roughness: 0.48,
    metalness: 0.28,
  });
  const slateFloorMat = new THREE.MeshStandardMaterial({
    color: 0x26203a,
    roughness: 0.62,
    metalness: 0.18,
  });
  const sigilFloorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: sigilTex,
    emissive: 0x4c1d95,
    emissiveMap: sigilTex,
    emissiveIntensity: 0.55,
    roughness: 0.52,
    metalness: 0.24,
  });
  const boneSpireMat = new THREE.MeshStandardMaterial({
    color: 0xbcb3a1,
    roughness: 0.78,
    metalness: 0.06,
  });
  const runeGoldMat = new THREE.MeshStandardMaterial({
    color: 0xd4a448,
    emissive: 0x7c2d12,
    emissiveIntensity: 0.22,
    roughness: 0.34,
    metalness: 0.72,
  });
  const cyanCrystalMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.15,
    roughness: 0.18,
    metalness: 0.35,
  });
  const violetCrystalMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0x9333ea,
    emissiveIntensity: 1.25,
    roughness: 0.18,
    metalness: 0.35,
  });
  const emeraldVenomCrystalMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x059669,
    emissiveIntensity: 1.15,
    roughness: 0.2,
    metalness: 0.32,
  });
  disposableMaterials.push(
    obsidianMat,
    slateFloorMat,
    sigilFloorMat,
    boneSpireMat,
    runeGoldMat,
    cyanCrystalMat,
    violetCrystalMat,
    emeraldVenomCrystalMat
  );

  const registerPortalLight = (
    parent: THREE.Object3D,
    lx: number,
    ly: number,
    lz: number,
    colorHex: number,
    intensity: number,
    distance: number,
    isRealmLight: boolean
  ) => {
    const pl = new THREE.PointLight(colorHex, intensity, distance, 1.4);
    pl.position.set(lx, ly, lz);
    pl.userData.baseIntensity = intensity;
    if (isRealmLight) {
      pl.userData.isDragonRealmLight = true;
    }
    parent.add(pl);
    lanternLights.push(pl);
    return pl;
  };

  // =========================================================================
  // 1. SURFACE DRAGON MIRROR SHRINE CRATER CITADEL (at DRAGON_PORTAL_SHRINE_POS)
  // =========================================================================
  const surfaceShrineGroup = new THREE.Group();
  surfaceShrineGroup.name = 'dragon-mirror-shrine';
  surfaceShrineGroup.position.set(
    DRAGON_PORTAL_SHRINE_POS.x,
    DRAGON_PORTAL_SHRINE_POS.targetH,
    DRAGON_PORTAL_SHRINE_POS.z
  );
  surfaceShrineGroup.rotation.y = DRAGON_PORTAL_SHRINE_POS.shrineYaw;
  scene.add(surfaceShrineGroup);

  const graniteStoneMat = new THREE.MeshStandardMaterial({
    color: 0x4e5563,
    roughness: 0.78,
    metalness: 0.1,
  });
  const snowCapMat = new THREE.MeshStandardMaterial({
    color: 0xeaf2fb,
    roughness: 0.9,
    metalness: 0.02,
  });
  const pineLeafMat = new THREE.MeshStandardMaterial({
    color: 0x1f3d2b,
    roughness: 0.88,
    metalness: 0.02,
  });
  const pineTrunkMat = new THREE.MeshStandardMaterial({
    color: 0x463022,
    roughness: 0.92,
    metalness: 0.02,
  });
  const craterPoolMat = new THREE.MeshPhysicalMaterial({
    color: 0x2082aa,
    roughness: 0.14,
    metalness: 0.1,
    transparent: true,
    opacity: 0.58,
  });
  const goldInlayMat = new THREE.MeshStandardMaterial({
    color: 0xe3b353,
    emissive: 0x7c4a12,
    emissiveIntensity: 0.3,
    roughness: 0.3,
    metalness: 0.76,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const flameOuterMat = new THREE.MeshBasicMaterial({
    color: 0xff7b1c,
    transparent: true,
    opacity: 0.88,
  });
  const flameCoreMat = new THREE.MeshBasicMaterial({
    color: 0xfff0a8,
  });
  const glacialWaterfallMat = createGlacialWaterfallShaderMaterial();
  const craterMistMat = createCraterMistMaterial();
  disposableMaterials.push(
    graniteStoneMat,
    snowCapMat,
    pineLeafMat,
    pineTrunkMat,
    craterPoolMat,
    goldInlayMat,
    flameOuterMat,
    flameCoreMat,
    glacialWaterfallMat,
    craterMistMat
  );

  const surfaceCrystals: THREE.Mesh[] = [];
  const surfaceFlames: THREE.Group[] = [];

  // A. Deep Crater Citadel Pier + 3-Tiered Stone Plaza with Golden Rune Inlays
  const pierDepth = DRAGON_PORTAL_SHRINE_POS.targetH - DRAGON_PORTAL_SHRINE_POS.craterFloorY + 3.5;
  const centralPierGeo = new THREE.CylinderGeometry(36.2, 35.6, pierDepth, 24);
  const buttressRibGeo = new THREE.BoxGeometry(3.2, pierDepth, 5.2);
  const plazaOuterGeo = new THREE.CylinderGeometry(
    DRAGON_PORTAL_SHRINE_POS.plazaOuterRadius,
    DRAGON_PORTAL_SHRINE_POS.plazaOuterRadius,
    1.1,
    32
  );
  const plazaMidGeo = new THREE.CylinderGeometry(
    DRAGON_PORTAL_SHRINE_POS.plazaMidRadius,
    DRAGON_PORTAL_SHRINE_POS.plazaMidRadius + 2.8,
    DRAGON_PORTAL_SHRINE_POS.plazaMidHeight,
    32
  );
  const outerPadGeo = new THREE.CylinderGeometry(
    DRAGON_PORTAL_SHRINE_POS.plinthTopRadius,
    DRAGON_PORTAL_SHRINE_POS.plinthRadius,
    DRAGON_PORTAL_SHRINE_POS.plinthHeight - DRAGON_PORTAL_SHRINE_POS.plazaMidHeight,
    24
  );
  const sigilTopGeo = new THREE.CircleGeometry(DRAGON_PORTAL_SHRINE_POS.plinthTopRadius - 0.15, 36);
  sigilTopGeo.rotateX(-Math.PI * 0.5);
  const goldRingOuterGeo = new THREE.RingGeometry(34.2, 35.0, 48);
  goldRingOuterGeo.rotateX(-Math.PI * 0.5);
  const goldRingMidGeo = new THREE.RingGeometry(29.3, 30.0, 48);
  goldRingMidGeo.rotateX(-Math.PI * 0.5);
  const goldRingPlinthGeo = new THREE.RingGeometry(23.3, 24.0, 48);
  goldRingPlinthGeo.rotateX(-Math.PI * 0.5);
  disposableGeometries.push(
    centralPierGeo,
    buttressRibGeo,
    plazaOuterGeo,
    plazaMidGeo,
    outerPadGeo,
    sigilTopGeo,
    goldRingOuterGeo,
    goldRingMidGeo,
    goldRingPlinthGeo
  );

  const centralPierMesh = new THREE.Mesh(centralPierGeo, obsidianMat);
  centralPierMesh.position.y = -pierDepth * 0.5 - 0.4;
  centralPierMesh.receiveShadow = true;
  surfaceShrineGroup.add(centralPierMesh);

  for (let b = 0; b < 8; b++) {
    const ang = (b / 8) * Math.PI * 2;
    const rib = new THREE.Mesh(buttressRibGeo, graniteStoneMat);
    rib.position.set(Math.sin(ang) * 34.4, -pierDepth * 0.5 - 0.5, Math.cos(ang) * 34.4);
    rib.rotation.y = ang;
    surfaceShrineGroup.add(rib);
  }

  const plazaOuterMesh = new THREE.Mesh(plazaOuterGeo, graniteStoneMat);
  plazaOuterMesh.position.y = -0.55;
  plazaOuterMesh.receiveShadow = true;
  surfaceShrineGroup.add(plazaOuterMesh);

  const plazaMidMesh = new THREE.Mesh(plazaMidGeo, slateFloorMat);
  plazaMidMesh.position.y = DRAGON_PORTAL_SHRINE_POS.plazaMidHeight * 0.5;
  plazaMidMesh.receiveShadow = true;
  surfaceShrineGroup.add(plazaMidMesh);

  const outerPad = new THREE.Mesh(outerPadGeo, obsidianMat);
  outerPad.position.y =
    (DRAGON_PORTAL_SHRINE_POS.plazaMidHeight + DRAGON_PORTAL_SHRINE_POS.plinthHeight) * 0.5;
  outerPad.receiveShadow = true;
  surfaceShrineGroup.add(outerPad);

  const sigilTop = new THREE.Mesh(sigilTopGeo, sigilFloorMat);
  sigilTop.position.y = DRAGON_PORTAL_SHRINE_POS.plinthHeight + 0.025;
  sigilTop.receiveShadow = true;
  surfaceShrineGroup.add(sigilTop);

  const goldRingOuter = new THREE.Mesh(goldRingOuterGeo, goldInlayMat);
  goldRingOuter.position.y = 0.03;
  const goldRingMid = new THREE.Mesh(goldRingMidGeo, goldInlayMat);
  goldRingMid.position.y = DRAGON_PORTAL_SHRINE_POS.plazaMidHeight + 0.03;
  const goldRingPlinth = new THREE.Mesh(goldRingPlinthGeo, goldInlayMat);
  goldRingPlinth.position.y = DRAGON_PORTAL_SHRINE_POS.plinthHeight + 0.035;
  surfaceShrineGroup.add(goldRingOuter, goldRingMid, goldRingPlinth);

  // B. 6 Perimeter Obsidian & Gold Rune Obelisks with Floating Cyan/Violet Crystals
  const SHRINE_OBELISK_ANGLES = [-2.52, -1.94, -1.16, -0.58, 0.58, 2.52] as const;
  const shrinePillarGeo = new THREE.CylinderGeometry(0.84, 1.48, 17.5, 6);
  const shrinePillarBaseGeo = new THREE.CylinderGeometry(1.85, 2.15, 1.2, 6);
  const shrinePillarCollarGeo = new THREE.CylinderGeometry(1.75, 1.95, 1.6, 6);
  const shrineCrystalGeo = new THREE.OctahedronGeometry(1.25, 0);
  disposableGeometries.push(shrinePillarGeo, shrinePillarBaseGeo, shrinePillarCollarGeo, shrineCrystalGeo);

  for (let i = 0; i < SHRINE_OBELISK_ANGLES.length; i++) {
    const ang = SHRINE_OBELISK_ANGLES[i];
    const ox = Math.sin(ang) * 33.4;
    const oz = Math.cos(ang) * 33.4;

    const pBase = new THREE.Mesh(shrinePillarBaseGeo, graniteStoneMat);
    pBase.position.set(ox, 0.55, oz);
    pBase.receiveShadow = true;
    surfaceShrineGroup.add(pBase);

    const pMesh = new THREE.Mesh(shrinePillarGeo, obsidianMat);
    pMesh.position.set(ox, 8.75, oz);
    pMesh.castShadow = !isSoftwareGl;
    pMesh.receiveShadow = true;
    surfaceShrineGroup.add(pMesh);

    const collar = new THREE.Mesh(shrinePillarCollarGeo, runeGoldMat);
    collar.position.set(ox, 16.5, oz);
    surfaceShrineGroup.add(collar);

    const cMesh = new THREE.Mesh(
      shrineCrystalGeo,
      i % 2 === 0 ? cyanCrystalMat : violetCrystalMat
    );
    cMesh.position.set(ox, 19.2, oz);
    surfaceShrineGroup.add(cMesh);
    surfaceCrystals.push(cMesh);
  }

  // C. Three Monumental Wyrm-Gate Arched Stone Bridges with Rune Channels & Sculpted Dragon Archways
  const craterPoolLocalY = DRAGON_PORTAL_SHRINE_POS.craterWaterY - DRAGON_PORTAL_SHRINE_POS.targetH;
  const brazierBaseGeo = new THREE.CylinderGeometry(0.75, 1.05, 2.2, 8);
  const brazierBowlGeo = new THREE.CylinderGeometry(0.92, 0.48, 0.65, 8);
  const flameConeGeo = new THREE.ConeGeometry(0.48, 1.45, 7);
  const flameInnerGeo = new THREE.ConeGeometry(0.24, 0.95, 6);
  const bridgePierGeo = new THREE.BoxGeometry(1.7, pierDepth, 2.2);
  const bridgePierFootGeo = new THREE.CylinderGeometry(1.7, 2.35, 3.4, 8);
  const crystalShardGeo = new THREE.ConeGeometry(0.55, 2.8, 5);
  const balPostGeo = new THREE.BoxGeometry(0.92, 1.85, 0.96);
  const balCapGeo = new THREE.OctahedronGeometry(0.42, 0);
  disposableGeometries.push(
    brazierBaseGeo,
    brazierBowlGeo,
    flameConeGeo,
    flameInnerGeo,
    bridgePierGeo,
    bridgePierFootGeo,
    crystalShardGeo,
    balPostGeo,
    balCapGeo
  );

  const addFlamingBrazier = (lx: number, ly: number, lz: number, addLight: boolean) => {
    const ped = new THREE.Mesh(brazierBaseGeo, graniteStoneMat);
    ped.position.set(lx, ly + 1.1, lz);
    ped.castShadow = !isSoftwareGl;
    ped.receiveShadow = true;
    surfaceShrineGroup.add(ped);

    const bowl = new THREE.Mesh(brazierBowlGeo, runeGoldMat);
    bowl.position.set(lx, ly + 2.4, lz);
    surfaceShrineGroup.add(bowl);

    const flameGrp = new THREE.Group();
    flameGrp.position.set(lx, ly + 2.75, lz);
    const outerFlame = new THREE.Mesh(flameConeGeo, flameOuterMat);
    outerFlame.position.y = 0.62;
    const innerFlame = new THREE.Mesh(flameInnerGeo, flameCoreMat);
    innerFlame.position.y = 0.45;
    flameGrp.add(outerFlame, innerFlame);
    surfaceShrineGroup.add(flameGrp);
    surfaceFlames.push(flameGrp);

    if (addLight) {
      registerPortalLight(surfaceShrineGroup, lx, ly + 4.1, lz, 0xff9d3b, 4.6, 32, false);
    }
  };

  for (let bIdx = 0; bIdx < DRAGON_SHRINE_BRIDGES.length; bIdx++) {
    const br = DRAGON_SHRINE_BRIDGES[bIdx];
    const brGroup = new THREE.Group();
    brGroup.rotation.y = Math.atan2(br.dirX, br.dirZ);
    surfaceShrineGroup.add(brGroup);

    const segCount = 14;
    const span = br.endDist - br.startDist;
    const segLen = span / segCount + 0.16;
    const slabGeo = new THREE.BoxGeometry(br.halfWidth * 2 + 0.35, 1.08, segLen);
    const slabUnderKerbGeo = new THREE.BoxGeometry(br.halfWidth * 2 + 0.72, 0.38, segLen);
    const runeRunnerGeo = new THREE.BoxGeometry(0.62, 0.045, segLen);
    const goldRailGeo = new THREE.BoxGeometry(0.18, 0.06, segLen);
    const paverSeamGeo = new THREE.BoxGeometry(br.halfWidth * 2 - 0.5, 0.05, 0.24);
    const parapetGeo = new THREE.BoxGeometry(br.parapetWidth, 1.05, segLen);
    const parapetCapGeo = new THREE.BoxGeometry(br.parapetWidth + 0.18, 0.16, segLen);
    const pier1Along = br.startDist + (3.5 / segCount) * span;
    const pier2Along = br.startDist + (9.5 / segCount) * span;
    const bayDefs = [
      { a0: br.startDist - 0.6, a1: pier1Along },
      { a0: pier1Along, a1: pier2Along },
      { a0: pier2Along, a1: br.endDist + 0.8 },
    ] as const;
    const bayArchGeos = bayDefs.map(
      (b) => new THREE.TorusGeometry((b.a1 - b.a0) * 0.5, 0.72, 7, 18, Math.PI)
    );
    const crossTieGeo = new THREE.BoxGeometry(br.halfWidth * 2 - 0.6, 0.65, 0.85);
    disposableGeometries.push(
      slabGeo,
      slabUnderKerbGeo,
      runeRunnerGeo,
      goldRailGeo,
      paverSeamGeo,
      parapetGeo,
      parapetCapGeo,
      ...bayArchGeos,
      crossTieGeo
    );

    for (let s = 0; s < segCount; s++) {
      const tMid = (s + 0.5) / segCount;
      const along = br.startDist + tMid * span;
      const deckY = Math.sin(tMid * Math.PI) * br.archHeight;
      const slopePitch = Math.atan2(
        Math.cos(tMid * Math.PI) * Math.PI * br.archHeight,
        span
      );

      const slab = new THREE.Mesh(slabGeo, slateFloorMat);
      slab.position.set(0, deckY - 0.54, along);
      slab.rotation.x = -slopePitch;
      slab.receiveShadow = true;
      slab.castShadow = !isSoftwareGl;
      brGroup.add(slab);

      const underKerb = new THREE.Mesh(slabUnderKerbGeo, graniteStoneMat);
      underKerb.position.set(0, deckY - 1.18, along);
      underKerb.rotation.x = -slopePitch;
      brGroup.add(underKerb);

      const runeRunner = new THREE.Mesh(runeRunnerGeo, cyanCrystalMat);
      runeRunner.position.set(0, deckY + 0.025, along);
      runeRunner.rotation.x = -slopePitch;
      brGroup.add(runeRunner);

      for (const railSide of [-1, 1] as const) {
        const gRail = new THREE.Mesh(goldRailGeo, goldInlayMat);
        gRail.position.set(railSide * 0.44, deckY + 0.035, along);
        gRail.rotation.x = -slopePitch;
        brGroup.add(gRail);
      }

      const seam = new THREE.Mesh(paverSeamGeo, graniteStoneMat);
      seam.position.set(0, deckY + 0.022, along - segLen * 0.46);
      seam.rotation.x = -slopePitch;
      brGroup.add(seam);

      for (const side of [-1, 1] as const) {
        const edgeTrim = new THREE.Mesh(goldRailGeo, goldInlayMat);
        edgeTrim.position.set(side * (br.halfWidth - 0.25), deckY + 0.035, along);
        edgeTrim.rotation.x = -slopePitch;
        brGroup.add(edgeTrim);

        const para = new THREE.Mesh(parapetGeo, graniteStoneMat);
        para.position.set(side * (br.halfWidth + br.parapetWidth * 0.5), deckY + 0.46, along);
        para.rotation.x = -slopePitch;
        para.castShadow = !isSoftwareGl;
        para.receiveShadow = true;
        brGroup.add(para);

        const paraCap = new THREE.Mesh(parapetCapGeo, obsidianMat);
        paraCap.position.set(side * (br.halfWidth + br.parapetWidth * 0.5), deckY + 1.02, along);
        paraCap.rotation.x = -slopePitch;
        brGroup.add(paraCap);

        // Carved Obsidian & Crystal Balustrade Pillars every 2nd bridge segment
        if (s % 2 === 1 && s > 1 && s < segCount - 2) {
          const post = new THREE.Mesh(balPostGeo, obsidianMat);
          post.position.set(side * (br.halfWidth + br.parapetWidth * 0.5), deckY + 0.96, along);
          post.castShadow = !isSoftwareGl;
          brGroup.add(post);

          const postCrystal = new THREE.Mesh(
            balCapGeo,
            (s + bIdx) % 2 === 0 ? cyanCrystalMat : violetCrystalMat
          );
          postCrystal.position.set(side * (br.halfWidth + br.parapetWidth * 0.5), deckY + 2.25, along);
          brGroup.add(postCrystal);
          surfaceCrystals.push(postCrystal);
        }
      }

      if (s === 3 || s === 9) {
        const tie = new THREE.Mesh(crossTieGeo, obsidianMat);
        tie.position.set(0, deckY - 3.6, along);
        brGroup.add(tie);

        for (const side of [-1, 1] as const) {
          const pier = new THREE.Mesh(bridgePierGeo, obsidianMat);
          pier.position.set(
            side * (br.halfWidth - 0.3),
            deckY - pierDepth * 0.5 - 0.6,
            along
          );
          brGroup.add(pier);

          const foot = new THREE.Mesh(bridgePierFootGeo, graniteStoneMat);
          foot.position.set(
            side * (br.halfWidth - 0.3),
            craterPoolLocalY - 0.4,
            along
          );
          brGroup.add(foot);
        }
      }
    }

    // Vaulted 3-Bay Stone Rib Arches Anchored Directly Into Piers & Cliffs + Hanging Glacial Icicles
    const icicleGeo = new THREE.ConeGeometry(0.34, 3.6, 5);
    icicleGeo.rotateX(Math.PI);
    disposableGeometries.push(icicleGeo);
    for (const side of [-1, 1] as const) {
      for (let bayIdx = 0; bayIdx < bayDefs.length; bayIdx++) {
        const bay = bayDefs[bayIdx];
        const bayRadius = (bay.a1 - bay.a0) * 0.5;
        const bayMid = (bay.a0 + bay.a1) * 0.5;
        const bayDeckY = Math.sin(((bayMid - br.startDist) / span) * Math.PI) * br.archHeight;
        const bayRise = bayIdx === 1 ? 8.2 : 5.4;
        const underArch = new THREE.Mesh(bayArchGeos[bayIdx], slateFloorMat);
        underArch.rotation.y = Math.PI * 0.5;
        underArch.scale.set(1.0, bayRise / bayRadius, 1.0);
        underArch.position.set(
          side * (br.halfWidth - 0.35),
          bayDeckY - 0.65 - bayRise,
          bayMid
        );
        brGroup.add(underArch);
      }

      for (let ic = 0; ic < 5; ic++) {
        const icAlong = br.startDist + 7.5 + ic * ((span - 14.0) / 4);
        const icicle = new THREE.Mesh(icicleGeo, cyanCrystalMat);
        icicle.position.set(side * (br.halfWidth + 0.15), -2.1 - (ic % 2) * 0.7, icAlong);
        icicle.scale.set(0.9 + (ic % 3) * 0.2, 0.8 + (ic % 2) * 0.5, 0.9 + (ic % 3) * 0.2);
        brGroup.add(icicle);
      }
    }

    // Sculpted Horned Dragon Wyrm-Gate Archways Framing Bridge Plaza & Rim Entrances
    const gateBaseGeo = new THREE.CylinderGeometry(1.1, 1.35, 1.2, 6);
    const gatePillarGeo = new THREE.CylinderGeometry(0.66, 0.86, 7.6, 6);
    const gateCapGeo = new THREE.CylinderGeometry(1.12, 0.82, 0.9, 6);
    const gateArchCurveGeo = new THREE.TorusGeometry(br.halfWidth + 0.85, 0.62, 7, 20, Math.PI);
    const gateHornGeo = new THREE.ConeGeometry(0.55, 3.8, 5);
    const gateKeystoneGeo = new THREE.OctahedronGeometry(0.95, 0);
    disposableGeometries.push(
      gateBaseGeo,
      gatePillarGeo,
      gateCapGeo,
      gateArchCurveGeo,
      gateHornGeo,
      gateKeystoneGeo
    );

    for (const archAlong of [br.startDist + 4.8, br.endDist - 4.6]) {
      const archDeckY = Math.sin(((archAlong - br.startDist) / span) * Math.PI) * br.archHeight;
      for (const side of [-1, 1] as const) {
        const px = side * (br.halfWidth + 0.85);
        const gBase = new THREE.Mesh(gateBaseGeo, graniteStoneMat);
        gBase.position.set(px, archDeckY + 0.6, archAlong);
        brGroup.add(gBase);

        const gPillar = new THREE.Mesh(gatePillarGeo, obsidianMat);
        gPillar.position.set(px, archDeckY + 4.4, archAlong);
        gPillar.castShadow = !isSoftwareGl;
        gPillar.receiveShadow = true;
        brGroup.add(gPillar);

        const gCap = new THREE.Mesh(gateCapGeo, runeGoldMat);
        gCap.position.set(px, archDeckY + 8.35, archAlong);
        brGroup.add(gCap);

        // Sweeping upturned Dragon-Wing Horn Eaves flanking the archway crest
        const gHorn = new THREE.Mesh(gateHornGeo, graniteStoneMat);
        gHorn.position.set(side * (br.halfWidth + 2.25), archDeckY + 9.45, archAlong);
        gHorn.rotation.z = side * -0.78;
        brGroup.add(gHorn);

        const gCrystalTip = new THREE.Mesh(balCapGeo, cyanCrystalMat);
        gCrystalTip.position.set(side * (br.halfWidth + 3.55), archDeckY + 10.75, archAlong);
        brGroup.add(gCrystalTip);
        surfaceCrystals.push(gCrystalTip);
      }

      const archSpanMesh = new THREE.Mesh(gateArchCurveGeo, slateFloorMat);
      archSpanMesh.position.set(0, archDeckY + 8.2, archAlong);
      archSpanMesh.scale.set(1.0, 0.58, 1.0);
      archSpanMesh.castShadow = !isSoftwareGl;
      brGroup.add(archSpanMesh);

      const keystone = new THREE.Mesh(gateKeystoneGeo, cyanCrystalMat);
      keystone.position.set(0, archDeckY + 8.2 + (br.halfWidth + 0.85) * 0.58, archAlong);
      keystone.scale.set(0.85, 1.35, 0.65);
      brGroup.add(keystone);
      surfaceCrystals.push(keystone);
    }

    // Bridgehead Flaming Braziers (plaza & outer rim ends) + Cyan Crystal Accents
    const perpX = -br.dirZ;
    const perpZ = br.dirX;
    for (const endDist of [br.startDist + 1.2, br.endDist - 1.5]) {
      for (const side of [-1, 1] as const) {
        const bx = br.dirX * endDist + perpX * side * (br.halfWidth + 0.85);
        const bz = br.dirZ * endDist + perpZ * side * (br.halfWidth + 0.85);
        addFlamingBrazier(bx, 0.0, bz, br.id === 'south' && endDist > 60 && side === 1);

        // Glowing frost crystal clusters beside bridgeheads
        for (let k = 0; k < 3; k++) {
          const cr = new THREE.Mesh(
            crystalShardGeo,
            k === 1 ? cyanCrystalMat : violetCrystalMat
          );
          cr.position.set(
            bx + side * (1.2 + k * 0.45),
            0.95 + k * 0.22,
            bz + (k - 1) * 0.75
          );
          cr.scale.setScalar(0.68 + k * 0.22);
          cr.rotation.z = side * -(0.22 + k * 0.14);
          cr.rotation.x = (k - 1) * 0.18;
          surfaceShrineGroup.add(cr);
        }
      }
    }
  }

  // D. Deep Crater Glacial Pool + Chasm Mist + 4 Towering Cliff-Proud Mountain Waterfalls + Ice Spires
  const craterPoolGeo = new THREE.CircleGeometry(84.0, 48);
  craterPoolGeo.rotateX(-Math.PI * 0.5);
  const craterMistGeo = new THREE.CircleGeometry(82.0, 48);
  craterMistGeo.rotateX(-Math.PI * 0.5);
  const waterfallSplashGeo = new THREE.RingGeometry(1.8, 15.0, 24);
  waterfallSplashGeo.rotateX(-Math.PI * 0.5);
  disposableGeometries.push(craterPoolGeo, craterMistGeo, waterfallSplashGeo);

  const craterPoolMesh = new THREE.Mesh(craterPoolGeo, craterPoolMat);
  craterPoolMesh.position.y = craterPoolLocalY;
  surfaceShrineGroup.add(craterPoolMesh);

  const craterMistMesh = new THREE.Mesh(craterMistGeo, craterMistMat);
  craterMistMesh.position.y = craterPoolLocalY + 5.8;
  surfaceShrineGroup.add(craterMistMesh);

  // 4 Towering Cascading Waterfalls emerging from sculpted rocky mountain gorges into the crater lake
  const WATERFALL_ANGLES = DRAGON_SHRINE_WATERFALL_ANGLES;
  const sampleWaterfallGroundLocalY = (lx: number, lz: number): number => {
    const wx =
      DRAGON_PORTAL_SHRINE_POS.x +
      lx * Math.cos(DRAGON_PORTAL_SHRINE_POS.shrineYaw) +
      lz * Math.sin(DRAGON_PORTAL_SHRINE_POS.shrineYaw);
    const wz =
      DRAGON_PORTAL_SHRINE_POS.z -
      lx * Math.sin(DRAGON_PORTAL_SHRINE_POS.shrineYaw) +
      lz * Math.cos(DRAGON_PORTAL_SHRINE_POS.shrineYaw);
    return groundHeightAt(wx, wz) - DRAGON_PORTAL_SHRINE_POS.targetH;
  };

  const buildWaterfallRibbonGeometry = (
    ang: number,
    rTop: number,
    rBot: number,
    wTop: number,
    wBot: number,
    rows: number
  ): THREE.BufferGeometry => {
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    const cols = 6;
    const sinA = Math.sin(ang);
    const cosA = Math.cos(ang);
    const tanX = cosA;
    const tanZ = -sinA;
    const rLip = 93.0;
    const lipCrestY =
      sampleWaterfallGroundLocalY(sinA * (rLip + 0.5), cosA * (rLip + 0.5)) + 0.85;

    for (let rIdx = 0; rIdx <= rows; rIdx++) {
      const t = rIdx / rows;
      const rad = rTop + (rBot - rTop) * t;
      const halfW = (wTop + (wBot - wTop) * t) * 0.5;
      // Keep spring source seated inside the mountain cleft while pouring clear over the gorge lip
      const springEmbed = Math.min(1, Math.max(0, (rTop - rad) / 6.0));

      for (let cIdx = 0; cIdx <= cols; cIdx++) {
        const u = cIdx / cols;
        const offset = (u - 0.5) * 2.0 * halfW;
        const archForward = Math.sin(u * Math.PI) * 1.45;
        const px = sinA * (rad - archForward) + tanX * offset;
        const pz = cosA * (rad - archForward) + tanZ * offset;
        const terrainAtVertexY = sampleWaterfallGroundLocalY(px, pz) + 0.55 + springEmbed * 0.75;

        let yVal: number;
        if (rIdx === rows) {
          yVal = craterPoolLocalY - 1.6;
        } else if (rad >= rLip) {
          const upperT = (rTop - rad) / Math.max(1, rTop - rLip);
          const sourceY = sampleWaterfallGroundLocalY(sinA * rTop, cosA * rTop) + 0.2;
          const chuteProfileY = sourceY * (1 - upperT) + lipCrestY * upperT;
          yVal = Math.max(terrainAtVertexY, chuteProfileY);
        } else {
          // Clean parabolic free-fall arc from cliff lip down into crater water
          const fallT = Math.min(1, Math.max(0, (rLip - rad) / Math.max(1, rLip - rBot)));
          const fallArc = Math.pow(fallT, 2.05);
          const freeFallY = lipCrestY * (1 - fallArc) + (craterPoolLocalY - 1.6) * fallArc;
          yVal = Math.max(freeFallY, terrainAtVertexY);
        }

        positions.push(px, yVal, pz);
        uvs.push(u, 1.0 - t);
      }
    }

    const rowStride = cols + 1;
    for (let rIdx = 0; rIdx < rows; rIdx++) {
      for (let cIdx = 0; cIdx < cols; cIdx++) {
        const a = rIdx * rowStride + cIdx;
        const b = a + 1;
        const c = a + rowStride;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  };

  const gorgeBoulderGeo = new THREE.DodecahedronGeometry(1.0, 0);
  disposableGeometries.push(gorgeBoulderGeo);

  for (let w = 0; w < WATERFALL_ANGLES.length; w++) {
    const ang = WATERFALL_ANGLES[w];
    const rTop = 120.0;
    const rBot = 66.0;
    const wfGeo = buildWaterfallRibbonGeometry(ang, rTop, rBot, 9.6, 16.5, 26);
    disposableGeometries.push(wfGeo);
    const wfMesh = new THREE.Mesh(wfGeo, glacialWaterfallMat);
    surfaceShrineGroup.add(wfMesh);

    const splashMesh = new THREE.Mesh(waterfallSplashGeo, craterMistMat);
    splashMesh.position.set(Math.sin(ang) * rBot, craterPoolLocalY + 0.4, Math.cos(ang) * rBot);
    surfaceShrineGroup.add(splashMesh);

    // Sculpted mountain-cleft rock overhang & craggy boulders framing the waterfall mouth
    const sinA = Math.sin(ang);
    const cosA = Math.cos(ang);
    const tanX = cosA;
    const tanZ = -sinA;
    const mouthY = sampleWaterfallGroundLocalY(sinA * (rTop - 1.0), cosA * (rTop - 1.0));
    const capRock = new THREE.Mesh(gorgeBoulderGeo, graniteStoneMat);
    capRock.position.set(sinA * (rTop + 3.0), mouthY + 1.2, cosA * (rTop + 3.0));
    capRock.scale.set(7.2, 4.0, 5.8);
    capRock.rotation.set(0.18, ang + 0.35, -0.12);
    capRock.receiveShadow = true;
    surfaceShrineGroup.add(capRock);

    for (const side of [-1, 1] as const) {
      for (const rOff of [100.0, 110.0, 119.0]) {
        const bx = sinA * rOff + tanX * side * (6.2 + (rOff % 3) * 0.5);
        const bz = cosA * rOff + tanZ * side * (6.2 + (rOff % 3) * 0.5);
        const by = sampleWaterfallGroundLocalY(bx, bz);
        const sideBoulder = new THREE.Mesh(gorgeBoulderGeo, graniteStoneMat);
        sideBoulder.position.set(bx, by + 0.4, bz);
        sideBoulder.scale.set(3.8, 3.2 + (rOff % 2) * 1.1, 3.6);
        sideBoulder.rotation.set(side * 0.25, ang + rOff * 0.17, 0.22);
        sideBoulder.receiveShadow = true;
        surfaceShrineGroup.add(sideBoulder);
      }
    }
  }

  // Crater Plunge Boulders & Glacial Crystal Ice Spires (backed by DRAGON_SHRINE_CRATER_ICE_FORMATIONS colliders)
  const plungeBoulderGeo = new THREE.DodecahedronGeometry(1.0, 1);
  const iceSpireConeGeo = new THREE.ConeGeometry(1.0, 1.0, 6);
  disposableGeometries.push(plungeBoulderGeo, iceSpireConeGeo);
  const craterFloorLocalY = DRAGON_PORTAL_SHRINE_POS.craterFloorY - DRAGON_PORTAL_SHRINE_POS.targetH;

  for (let fIdx = 0; fIdx < DRAGON_SHRINE_CRATER_ICE_FORMATIONS.length; fIdx++) {
    const form = DRAGON_SHRINE_CRATER_ICE_FORMATIONS[fIdx];
    const fGrp = new THREE.Group();
    fGrp.position.set(form.lx, craterFloorLocalY, form.lz);
    surfaceShrineGroup.add(fGrp);

    if (form.kind === 'plunge_rock') {
      const mainRock = new THREE.Mesh(plungeBoulderGeo, graniteStoneMat);
      mainRock.scale.set(form.radius, form.height * 0.55, form.radius * 0.9);
      mainRock.position.y = form.height * 0.42;
      mainRock.rotation.y = fIdx * 1.1;
      mainRock.receiveShadow = true;
      fGrp.add(mainRock);

      const iceCap = new THREE.Mesh(iceSpireConeGeo, cyanCrystalMat);
      iceCap.scale.set(form.radius * 0.55, form.height * 0.65, form.radius * 0.55);
      iceCap.position.set(form.radius * 0.25, form.height * 0.72, -form.radius * 0.18);
      iceCap.rotation.z = -0.22;
      fGrp.add(iceCap);
    } else {
      const baseIce = new THREE.Mesh(plungeBoulderGeo, slateFloorMat);
      baseIce.scale.set(form.radius * 1.1, 1.4, form.radius * 1.05);
      baseIce.position.y = 0.85;
      fGrp.add(baseIce);

      const mainSpire = new THREE.Mesh(iceSpireConeGeo, cyanCrystalMat);
      mainSpire.scale.set(form.radius * 0.72, form.height, form.radius * 0.72);
      mainSpire.position.y = form.height * 0.5 + 0.5;
      mainSpire.rotation.y = fIdx * 0.9;
      fGrp.add(mainSpire);

      const subSpire = new THREE.Mesh(iceSpireConeGeo, violetCrystalMat);
      subSpire.scale.set(form.radius * 0.45, form.height * 0.62, form.radius * 0.45);
      subSpire.position.set(form.radius * 0.45, form.height * 0.35 + 0.5, form.radius * 0.2);
      subSpire.rotation.z = -0.35;
      fGrp.add(subSpire);
    }
  }

  // D2. Crater Lake Escape Routes: 2 Sanctuary Pier Ladders + Rescue Docks & Walkable SE Cliff Stairway
  const dockDeckGeo = new THREE.BoxGeometry(4.2, 1.05, 3.4);
  const dockPilingGeo = new THREE.CylinderGeometry(0.24, 0.28, 4.5, 7);
  const ladderRailGeo = new THREE.BoxGeometry(0.14, 28.4, 0.16);
  const ladderRungGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.88, 6);
  ladderRungGeo.rotateZ(Math.PI * 0.5);
  const ladderArchPostGeo = new THREE.BoxGeometry(0.22, 1.35, 0.22);
  disposableGeometries.push(dockDeckGeo, dockPilingGeo, ladderRailGeo, ladderRungGeo, ladderArchPostGeo);

  for (let lIdx = 0; lIdx < DRAGON_SHRINE_CRATER_LADDERS.length; lIdx++) {
    const lad = DRAGON_SHRINE_CRATER_LADDERS[lIdx];
    const dockLocalY = lad.dockY - DRAGON_PORTAL_SHRINE_POS.targetH;

    // Stone & Timber Rescue Dock anchored into the crater floor
    const dockGrp = new THREE.Group();
    dockGrp.position.set(lad.dockCenterLx, dockLocalY, lad.dockCenterLz);
    dockGrp.rotation.y = lad.localYaw;
    surfaceShrineGroup.add(dockGrp);

    const dockDeck = new THREE.Mesh(dockDeckGeo, graniteStoneMat);
    dockDeck.position.y = -0.525;
    dockDeck.receiveShadow = true;
    dockGrp.add(dockDeck);

    for (const px of [-1.75, 1.75]) {
      for (const pz of [-1.3, 1.3]) {
        const piling = new THREE.Mesh(dockPilingGeo, obsidianMat);
        piling.position.set(px, -2.25, pz);
        dockGrp.add(piling);
      }
    }

    // Warm Dockside Beacon Lantern so falling players spot the ladders immediately from the lake
    const dockLamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), flameCoreMat);
    dockLamp.position.set(lad.lx < 0 ? -1.55 : 1.55, 1.45, 1.1);
    const dockLampPost = new THREE.Mesh(ladderArchPostGeo, obsidianMat);
    dockLampPost.position.set(lad.lx < 0 ? -1.55 : 1.55, 0.65, 1.1);
    dockGrp.add(dockLamp, dockLampPost);
    disposableGeometries.push(dockLamp.geometry);
    registerPortalLight(
      dockGrp,
      lad.lx < 0 ? -1.55 : 1.55,
      1.65,
      1.1,
      0xffb347,
      4.2,
      26,
      false
    );

    // Full-Height Climbable Sanctuary Ladder hugging the pier wall from dock up to Plaza
    const ladGrp = new THREE.Group();
    ladGrp.position.set(lad.lx, 0, lad.lz);
    ladGrp.rotation.y = lad.localYaw;
    surfaceShrineGroup.add(ladGrp);

    const ladHeight = DRAGON_PORTAL_SHRINE_POS.targetH - lad.minY + 0.6;
    const ladCenterY = (lad.minY - DRAGON_PORTAL_SHRINE_POS.targetH + 0.6) * 0.5;
    for (const side of [-0.46, 0.46]) {
      const rail = new THREE.Mesh(ladderRailGeo, obsidianMat);
      rail.position.set(side, ladCenterY, 0.22);
      rail.scale.y = ladHeight / 28.4;
      ladGrp.add(rail);

      const topGrab = new THREE.Mesh(ladderArchPostGeo, runeGoldMat);
      topGrab.position.set(side, 0.65, 0.22);
      ladGrp.add(topGrab);
    }

    const rungCount = Math.floor(ladHeight / 0.48);
    for (let r = 0; r < rungCount; r++) {
      const ry = lad.minY - DRAGON_PORTAL_SHRINE_POS.targetH + 0.35 + r * 0.48;
      const rung = new THREE.Mesh(ladderRungGeo, runeGoldMat);
      rung.position.set(0, ry, 0.22);
      ladGrp.add(rung);
    }
  }

  // E. Snow-Dusted Alpine Pine Trees Grounded Safely on Outer Mountain Slopes (InstancedMesh)
  const pinePositions: Array<{ lx: number; ly: number; lz: number; scale: number; rotY: number }> = [];
  const pineRings = [106, 120, 136, 154, 174];
  const shrineYaw = DRAGON_PORTAL_SHRINE_POS.shrineYaw;
  const sampleSlopeAnchor = (lx: number, lz: number): { yMin: number; yMax: number; yCenter: number } => {
    const sample = (sx: number, sz: number) => {
      const wx = DRAGON_PORTAL_SHRINE_POS.x + sx * Math.cos(shrineYaw) + sz * Math.sin(shrineYaw);
      const wz = DRAGON_PORTAL_SHRINE_POS.z - sx * Math.sin(shrineYaw) + sz * Math.cos(shrineYaw);
      return groundHeightAt(wx, wz);
    };
    const h0 = sample(lx, lz);
    const h1 = sample(lx + 3.4, lz);
    const h2 = sample(lx - 3.4, lz);
    const h3 = sample(lx, lz + 3.4);
    const h4 = sample(lx, lz - 3.4);
    return {
      yCenter: h0,
      yMin: Math.min(h0, h1, h2, h3, h4),
      yMax: Math.max(h0, h1, h2, h3, h4),
    };
  };

  for (let r = 0; r < pineRings.length; r++) {
    const rad = pineRings[r];
    const count = isSoftwareGl ? 14 + r * 3 : 24 + r * 5;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + r * 0.41;
      const lx = Math.sin(ang) * rad;
      const lz = Math.cos(ang) * rad;
      const dLocal = Math.hypot(lx, lz);
      const angSouth = Math.abs(Math.atan2(lx, lz));
      // Keep circumferential mountain passes, southern approach, outer ramps, and house clearings unobstructed
      if (dLocal >= 89.0 && dLocal <= 126.0 && angSouth < 1.88) continue;
      if (lz > 75 && Math.abs(lx) < 24.0) continue;
      if (Math.abs(lx) > 84 && Math.abs(lz) < 16.0) continue;
      if (
        DRAGON_SHRINE_PASS_HOUSES.some((hh) => Math.hypot(lx - hh.lx, lz - hh.lz) < 14.0)
      ) {
        continue;
      }
      const passCfg = DRAGON_SHRINE_CIRCUMFERENTIAL_PASS;
      const nearSideRamp = [
        [passCfg.westRampStart, passCfg.westRampEnd],
        [passCfg.eastRampStart, passCfg.eastRampEnd],
      ].some(([a, b]) => {
        const vx = b.lx - a.lx;
        const vz = b.lz - a.lz;
        const tSeg = Math.max(0, Math.min(1, ((lx - a.lx) * vx + (lz - a.lz) * vz) / (vx * vx + vz * vz)));
        return Math.hypot(lx - (a.lx + vx * tSeg), lz - (a.lz + vz * tSeg)) < 16.0;
      });
      if (nearSideRamp) continue;
      const wx = DRAGON_PORTAL_SHRINE_POS.x + lx * Math.cos(shrineYaw) + lz * Math.sin(shrineYaw);
      const wz = DRAGON_PORTAL_SHRINE_POS.z - lx * Math.sin(shrineYaw) + lz * Math.cos(shrineYaw);
      if (surfaceDragonShrineHeightAt(wx, wz) !== null) continue;
      const { yCenter, yMin, yMax } = sampleSlopeAnchor(lx, lz);
      // Skip sheer cliff faces where coarse terrain chunk triangles diverge from analytical curve
      if (yMax - yMin > 6.5) continue;
      if (yCenter < DRAGON_PORTAL_SHRINE_POS.targetH - 1.0 || yCenter > 88.0) continue;
      const scale = 1.05 + ((i * 7 + r * 11) % 7) * 0.14;
      pinePositions.push({
        lx,
        // Anchor trunk solidly below lowest adjacent terrain vertex so zero pines ever float
        ly: yMin - DRAGON_PORTAL_SHRINE_POS.targetH - 1.35,
        lz,
        scale,
        rotY: ((i * 37 + r * 19) % 628) / 100,
      });
    }
  }
  if (pinePositions.length > 0) {
    const pTrunkGeo = new THREE.CylinderGeometry(0.32, 0.56, 4.8, 6);
    const pTier1Geo = new THREE.ConeGeometry(2.8, 5.4, 7);
    const pTier2Geo = new THREE.ConeGeometry(2.1, 4.6, 7);
    const pSnowTipGeo = new THREE.ConeGeometry(1.45, 3.3, 7);
    disposableGeometries.push(pTrunkGeo, pTier1Geo, pTier2Geo, pSnowTipGeo);

    const pineTrunkInst = new THREE.InstancedMesh(pTrunkGeo, pineTrunkMat, pinePositions.length);
    const pineTier1Inst = new THREE.InstancedMesh(pTier1Geo, pineLeafMat, pinePositions.length);
    const pineTier2Inst = new THREE.InstancedMesh(pTier2Geo, pineLeafMat, pinePositions.length);
    const pineSnowInst = new THREE.InstancedMesh(pSnowTipGeo, snowCapMat, pinePositions.length);
    const dummy = new THREE.Object3D();

    for (let i = 0; i < pinePositions.length; i++) {
      const p = pinePositions[i];
      dummy.rotation.set(0, p.rotY, 0);
      dummy.scale.setScalar(p.scale);

      dummy.position.set(p.lx, p.ly + 2.3 * p.scale, p.lz);
      dummy.updateMatrix();
      pineTrunkInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.lx, p.ly + 5.2 * p.scale, p.lz);
      dummy.updateMatrix();
      pineTier1Inst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.lx, p.ly + 8.0 * p.scale, p.lz);
      dummy.updateMatrix();
      pineTier2Inst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.lx, p.ly + 10.2 * p.scale, p.lz);
      dummy.updateMatrix();
      pineSnowInst.setMatrixAt(i, dummy.matrix);
    }
    pineTrunkInst.instanceMatrix.needsUpdate = true;
    pineTier1Inst.instanceMatrix.needsUpdate = true;
    pineTier2Inst.instanceMatrix.needsUpdate = true;
    pineSnowInst.instanceMatrix.needsUpdate = true;
    surfaceShrineGroup.add(pineTrunkInst, pineTier1Inst, pineTier2Inst, pineSnowInst);
  }

  // F. Sculpted Multi-Part Colossal Dragon Mirror Statue (matches reference astrolabe & coiled ice dragon)
  const surfaceFallbackStatueGroup = new THREE.Group();
  surfaceFallbackStatueGroup.name = 'dragon-mirror-statue-procedural';
  surfaceFallbackStatueGroup.position.y = DRAGON_PORTAL_SHRINE_POS.plinthHeight;
  surfaceShrineGroup.add(surfaceFallbackStatueGroup);

  {
    const pedBaseGeo = new THREE.CylinderGeometry(8.2, 9.4, 2.2, 8);
    const pedUpperGeo = new THREE.CylinderGeometry(6.4, 7.6, 2.4, 8);
    const pedGoldTrimGeo = new THREE.TorusGeometry(7.9, 0.24, 8, 24);
    pedGoldTrimGeo.rotateX(Math.PI * 0.5);
    const pedStepGeo = new THREE.BoxGeometry(5.6, 0.75, 2.2);

    const mirrorCollarGeo = new THREE.TorusGeometry(DRAGON_PORTAL_SHRINE_POS.mirrorRadius + 1.45, 0.85, 10, 40);
    const mirrorGoldOuterGeo = new THREE.TorusGeometry(DRAGON_PORTAL_SHRINE_POS.mirrorRadius + 0.55, 0.3, 8, 40);
    const mirrorGoldInnerGeo = new THREE.TorusGeometry(DRAGON_PORTAL_SHRINE_POS.mirrorRadius + 2.15, 0.22, 8, 40);
    const mirrorDiscGeo = new THREE.CircleGeometry(DRAGON_PORTAL_SHRINE_POS.mirrorRadius - 0.1, 36);
    const mirrorSpokeGeo = new THREE.BoxGeometry(0.28, 1.55, 0.36);

    const segSphereGeo = new THREE.DodecahedronGeometry(1.0, 1);
    const dorsalSpineGeo = new THREE.ConeGeometry(0.55, 2.2, 5);
    const wingBladeGeo = new THREE.ConeGeometry(1.65, 13.5, 4);
    const headSkullGeo = new THREE.DodecahedronGeometry(2.85, 1);
    const snoutGeo = new THREE.BoxGeometry(2.6, 1.9, 4.4);
    const jawGeo = new THREE.BoxGeometry(2.1, 0.95, 3.6);
    const eyeGeo = new THREE.SphereGeometry(0.46, 8, 8);
    const hornGeo = new THREE.ConeGeometry(0.68, 6.2, 6);
    const clawTalonGeo = new THREE.ConeGeometry(0.42, 2.1, 5);

    disposableGeometries.push(
      pedBaseGeo,
      pedUpperGeo,
      pedGoldTrimGeo,
      pedStepGeo,
      mirrorCollarGeo,
      mirrorGoldOuterGeo,
      mirrorGoldInnerGeo,
      mirrorDiscGeo,
      mirrorSpokeGeo,
      segSphereGeo,
      dorsalSpineGeo,
      wingBladeGeo,
      headSkullGeo,
      snoutGeo,
      jawGeo,
      eyeGeo,
      hornGeo,
      clawTalonGeo
    );

    // Carved Octagonal Altar Podium & Front Steps
    const pedBase = new THREE.Mesh(pedBaseGeo, graniteStoneMat);
    pedBase.position.set(0, 1.1, -1.6);
    pedBase.rotation.y = Math.PI / 8;
    pedBase.castShadow = !isSoftwareGl;
    pedBase.receiveShadow = true;
    surfaceFallbackStatueGroup.add(pedBase);

    const pedUpper = new THREE.Mesh(pedUpperGeo, obsidianMat);
    pedUpper.position.set(0, 3.4, -1.6);
    pedUpper.rotation.y = Math.PI / 8;
    pedUpper.castShadow = !isSoftwareGl;
    pedUpper.receiveShadow = true;
    surfaceFallbackStatueGroup.add(pedUpper);

    const pedGoldTrim = new THREE.Mesh(pedGoldTrimGeo, goldInlayMat);
    pedGoldTrim.position.set(0, 2.25, -1.6);
    surfaceFallbackStatueGroup.add(pedGoldTrim);

    for (let st = 0; st < 3; st++) {
      const step = new THREE.Mesh(pedStepGeo, slateFloorMat);
      step.position.set(0, 0.38 + st * 0.72, 6.4 - st * 1.15);
      surfaceFallbackStatueGroup.add(step);
    }

    // Celestial Astrolabe Mirror Frame (centered at mirrorCenterLocal)
    const mc = DRAGON_PORTAL_SHRINE_POS.mirrorCenterLocal;
    const mirrorGroup = new THREE.Group();
    mirrorGroup.position.set(mc.x, mc.y, mc.z);
    mirrorGroup.scale.set(1, DRAGON_PORTAL_SHRINE_POS.mirrorOvalScaleY, 1);
    mirrorGroup.rotation.y = DRAGON_PORTAL_SHRINE_POS.mirrorYawOffset;
    surfaceFallbackStatueGroup.add(mirrorGroup);

    const darkMirrorMat = new THREE.MeshStandardMaterial({
      color: 0x05050a,
      emissive: 0x0b1022,
      emissiveIntensity: 0.45,
      roughness: 0.12,
      metalness: 0.72,
      side: THREE.DoubleSide,
    });
    disposableMaterials.push(darkMirrorMat);
    const mirrorBacking = new THREE.Mesh(mirrorDiscGeo, darkMirrorMat);
    mirrorBacking.position.z = -0.14;
    mirrorGroup.add(mirrorBacking);

    mirrorGroup.add(new THREE.Mesh(mirrorCollarGeo, obsidianMat));
    const gOuter = new THREE.Mesh(mirrorGoldOuterGeo, goldInlayMat);
    gOuter.position.z = 0.25;
    const gInner = new THREE.Mesh(mirrorGoldInnerGeo, goldInlayMat);
    gInner.position.z = 0.22;
    mirrorGroup.add(gOuter, gInner);

    for (let sp = 0; sp < 12; sp++) {
      const ang = (sp / 12) * Math.PI * 2;
      const spoke = new THREE.Mesh(mirrorSpokeGeo, goldInlayMat);
      const rSp = DRAGON_PORTAL_SHRINE_POS.mirrorRadius + 1.35;
      spoke.position.set(Math.cos(ang) * rSp, Math.sin(ang) * rSp, 0.26);
      spoke.rotation.z = ang - Math.PI * 0.5;
      mirrorGroup.add(spoke);
    }

    // Coiled Armored Dragon Body Wrapping Continuously Around Pedestal & Mirror Frame
    const dragonCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-8.8, 1.4, 4.8),
      new THREE.Vector3(-9.6, 5.2, -1.5),
      new THREE.Vector3(-6.2, 12.5, -5.0),
      new THREE.Vector3(4.8, 20.5, -4.4),
      new THREE.Vector3(8.6, 29.5, 0.4),
      new THREE.Vector3(6.2, 39.5, 2.2),
      new THREE.Vector3(-3.8, 48.0, 1.8),
      new THREE.Vector3(-5.2, 56.5, 2.8),
      new THREE.Vector3(-1.2, 63.0, 4.2),
      new THREE.Vector3(1.5, 67.2, 5.6),
    ]);
    const coreTubeGeo = new THREE.TubeGeometry(dragonCurve, 44, 1.85, 10, false);
    disposableGeometries.push(coreTubeGeo);
    const coreTubeMesh = new THREE.Mesh(coreTubeGeo, obsidianMat);
    coreTubeMesh.castShadow = !isSoftwareGl;
    coreTubeMesh.receiveShadow = true;
    surfaceFallbackStatueGroup.add(coreTubeMesh);

    const segCount = 44;
    const upVec = new THREE.Vector3(0, 1, 0);
    for (let s = 0; s < segCount; s++) {
      const t = s / (segCount - 1);
      const pt = dragonCurve.getPoint(t);
      const tan = dragonCurve.getTangent(t);
      const radius = 1.25 + Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.85) * 1.65;

      const segMesh = new THREE.Mesh(segSphereGeo, s % 2 === 0 ? slateFloorMat : obsidianMat);
      segMesh.position.copy(pt);
      segMesh.scale.set(radius, radius * 0.9, radius * 1.35);
      segMesh.quaternion.setFromUnitVectors(upVec, tan);
      segMesh.castShadow = !isSoftwareGl;
      surfaceFallbackStatueGroup.add(segMesh);

      if (s > 2 && s < segCount - 1 && s % 2 === 0) {
        const ridge = new THREE.Mesh(
          dorsalSpineGeo,
          s % 4 === 0 ? cyanCrystalMat : goldInlayMat
        );
        ridge.position.set(pt.x, pt.y + radius * 0.92, pt.z - 0.55);
        ridge.rotation.x = -0.55;
        ridge.scale.setScalar(0.85 + (1 - t) * 0.5);
        surfaceFallbackStatueGroup.add(ridge);
      }
    }

    // Roaring Horned Dragon Head Crowning Top of the Mirror
    const headGrp = new THREE.Group();
    headGrp.position.set(1.5, 67.8, 6.2);
    headGrp.rotation.x = 0.26;
    surfaceFallbackStatueGroup.add(headGrp);

    const skull = new THREE.Mesh(headSkullGeo, slateFloorMat);
    skull.scale.set(1.05, 0.95, 1.35);
    headGrp.add(skull);

    const snout = new THREE.Mesh(snoutGeo, obsidianMat);
    snout.position.set(0, 0.15, 2.9);
    headGrp.add(snout);

    const lowerJaw = new THREE.Mesh(jawGeo, slateFloorMat);
    lowerJaw.position.set(0, -1.35, 2.5);
    lowerJaw.rotation.x = 0.34;
    headGrp.add(lowerJaw);

    const mawGlow = new THREE.Mesh(eyeGeo, flameCoreMat);
    mawGlow.position.set(0, -0.55, 2.6);
    mawGlow.scale.set(1.6, 1.1, 2.1);
    headGrp.add(mawGlow);

    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(eyeGeo, flameOuterMat);
      eye.position.set(side * 1.35, 0.85, 2.35);
      headGrp.add(eye);

      const mainHorn = new THREE.Mesh(hornGeo, cyanCrystalMat);
      mainHorn.position.set(side * 1.85, 2.9, -1.6);
      mainHorn.rotation.z = side * -0.34;
      mainHorn.rotation.x = -0.68;
      headGrp.add(mainHorn);

      const browHorn = new THREE.Mesh(hornGeo, obsidianMat);
      browHorn.position.set(side * 2.25, 1.35, -0.8);
      browHorn.scale.setScalar(0.72);
      browHorn.rotation.z = side * -0.55;
      browHorn.rotation.x = -0.45;
      headGrp.add(browHorn);
    }

    // Swept Fanned Crystal & Granite Wing Pinions (no flat rectangular boxes!)
    for (const side of [-1, 1]) {
      for (let f = 0; f < 5; f++) {
        const featherAngle = 0.18 + f * 0.22;
        const blade = new THREE.Mesh(
          wingBladeGeo,
          f % 2 === 0 ? slateFloorMat : cyanCrystalMat
        );
        blade.position.set(
          side * (7.2 + f * 1.55),
          49.5 - f * 2.6,
          0.4 - f * 0.35
        );
        blade.scale.set(0.75 - f * 0.06, 1.05 - f * 0.1, 0.36);
        blade.rotation.z = side * -(featherAngle + 0.15);
        blade.rotation.y = side * 0.24;
        blade.castShadow = !isSoftwareGl;
        surfaceFallbackStatueGroup.add(blade);
      }

      // Forelimb Talons Gripping the Altar Steps
      const forearm = new THREE.Mesh(pedStepGeo, obsidianMat);
      forearm.position.set(side * 6.8, 3.2, 4.2);
      forearm.scale.set(0.42, 3.4, 1.1);
      forearm.rotation.z = side * 0.18;
      surfaceFallbackStatueGroup.add(forearm);

      for (let cl = -1; cl <= 1; cl++) {
        const talon = new THREE.Mesh(clawTalonGeo, goldInlayMat);
        talon.position.set(side * 6.8 + cl * 0.72, 1.4, 5.4);
        talon.rotation.x = Math.PI * 0.68;
        surfaceFallbackStatueGroup.add(talon);
      }
    }

    // Radiant Frost-Cyan Crystal Clusters Sprouting Around Dragon Base & Coils
    for (let c = 0; c < 18; c++) {
      const a = (c / 18) * Math.PI * 2;
      const r = 7.4 + (c % 3) * 1.3;
      const sh = new THREE.Mesh(
        crystalShardGeo,
        c % 4 === 0 ? violetCrystalMat : cyanCrystalMat
      );
      sh.position.set(Math.sin(a) * r, 2.2 + (c % 4) * 1.65, Math.cos(a) * r - 1.2);
      sh.scale.setScalar(1.25 + (c % 3) * 0.45);
      sh.rotation.z = -Math.sin(a) * 0.45;
      sh.rotation.x = Math.cos(a) * 0.38;
      surfaceFallbackStatueGroup.add(sh);
    }
  }

  // Animated cosmic Mirror Portal Vortex positioned flush on the colossal 80m statue's central black mirror circle
  const surfacePortalRig = buildMirrorPortalVortexRig(
    ctx,
    DRAGON_PORTAL_SHRINE_POS.mirrorRadius,
    DRAGON_PORTAL_SHRINE_POS.mirrorOvalScaleY,
    0x38bdf8,
    0x9333ea,
    glowSpriteTex
  );
  surfacePortalRig.group.position.set(
    DRAGON_PORTAL_SHRINE_POS.mirrorCenterLocal.x,
    DRAGON_PORTAL_SHRINE_POS.plinthHeight + DRAGON_PORTAL_SHRINE_POS.mirrorCenterLocal.y,
    DRAGON_PORTAL_SHRINE_POS.mirrorCenterLocal.z
  );
  surfacePortalRig.group.rotation.y = DRAGON_PORTAL_SHRINE_POS.mirrorYawOffset;
  surfacePortalRig.group.visible = false;
  surfaceShrineGroup.add(surfacePortalRig.group);

  const surfacePortalLight = registerPortalLight(
    surfaceShrineGroup,
    DRAGON_PORTAL_SHRINE_POS.mirrorCenterLocal.x,
    DRAGON_PORTAL_SHRINE_POS.plinthHeight + DRAGON_PORTAL_SHRINE_POS.mirrorCenterLocal.y,
    DRAGON_PORTAL_SHRINE_POS.mirrorCenterLocal.z + 2.5,
    0xa855f7,
    0,
    85,
    false
  );
  surfacePortalLight.userData.isSurfaceDragonPortalLight = true;

  // G. 10 Waystone Lantern Posts & 4 Enterable Alpine Houses (clean rim with zero dashed strips)
  const timberMat = new THREE.MeshStandardMaterial({
    color: 0x523624,
    roughness: 0.86,
    metalness: 0.04,
  });
  const warmWindowMat = new THREE.MeshStandardMaterial({
    color: 0xffd28a,
    emissive: 0xff9b38,
    emissiveIntensity: 1.35,
    roughness: 0.25,
    metalness: 0.08,
  });
  const hearthGlowMat = new THREE.MeshBasicMaterial({
    color: 0xffb347,
  });
  disposableMaterials.push(timberMat, warmWindowMat, hearthGlowMat);

  const rimPostPlinthGeo = new THREE.CylinderGeometry(0.46, 0.58, 0.65, 6);
  const rimPostShaftGeo = new THREE.BoxGeometry(0.36, 2.25, 0.36);
  const rimLanternCoreGeo = new THREE.BoxGeometry(0.54, 0.52, 0.54);
  const rimLanternCapGeo = new THREE.ConeGeometry(0.62, 0.48, 4);
  disposableGeometries.push(
    rimPostPlinthGeo,
    rimPostShaftGeo,
    rimLanternCoreGeo,
    rimLanternCapGeo
  );

  for (let i = 0; i < DRAGON_SHRINE_PASS_LANTERNS.length; i++) {
    const lt = DRAGON_SHRINE_PASS_LANTERNS[i];
    const wx =
      DRAGON_PORTAL_SHRINE_POS.x +
      lt.lx * Math.cos(shrineYaw) +
      lt.lz * Math.sin(shrineYaw);
    const wz =
      DRAGON_PORTAL_SHRINE_POS.z -
      lt.lx * Math.sin(shrineYaw) +
      lt.lz * Math.cos(shrineYaw);
    const localGroundY =
      surfaceDragonShrineTerrainHeightAt(wx, wz, DRAGON_PORTAL_SHRINE_POS.targetH) -
      DRAGON_PORTAL_SHRINE_POS.targetH;

    const lGrp = new THREE.Group();
    lGrp.name = `dragon-shrine-pass-lantern-${lt.id}`;
    lGrp.position.set(lt.lx, localGroundY, lt.lz);

    const plinth = new THREE.Mesh(rimPostPlinthGeo, graniteStoneMat);
    plinth.position.y = 0.25;
    plinth.castShadow = !isSoftwareGl;
    plinth.receiveShadow = true;
    lGrp.add(plinth);

    const shaft = new THREE.Mesh(rimPostShaftGeo, timberMat);
    shaft.position.y = 1.65;
    shaft.castShadow = !isSoftwareGl;
    lGrp.add(shaft);

    const lampCore = new THREE.Mesh(rimLanternCoreGeo, warmWindowMat);
    lampCore.position.y = 2.95;
    lGrp.add(lampCore);

    const lampCap = new THREE.Mesh(rimLanternCapGeo, slateFloorMat);
    lampCap.position.y = 3.42;
    lampCap.rotation.y = Math.PI * 0.25;
    lGrp.add(lampCap);

    surfaceShrineGroup.add(lGrp);
    registerPortalLight(surfaceShrineGroup, lt.lx, localGroundY + 2.95, lt.lz, 0xffa84c, 3.2, 22, false);
  }

  // Four Enterable Nordic-Alpine Mountain-Pass Houses flanking bridgeheads & circumferential passes
  for (let hIdx = 0; hIdx < DRAGON_SHRINE_PASS_HOUSES.length; hIdx++) {
    const hh = DRAGON_SHRINE_PASS_HOUSES[hIdx];
    const hGroup = new THREE.Group();
    hGroup.name = `dragon-shrine-pass-house-${hh.id}`;
    hGroup.position.set(hh.lx, 0, hh.lz);
    hGroup.rotation.y = hh.localYaw;
    surfaceShrineGroup.add(hGroup);

    const fOff = hh.floorOffsetY;
    const wH = hh.wallHeight;
    const rH = hh.roofHeight;
    const wallFullH = fOff + wH;
    const halfSpanX = hh.halfW;
    const halfSpanZ = hh.halfD;

    const plinthGeo = new THREE.BoxGeometry(halfSpanX * 2 + 0.3, 1.15, halfSpanZ * 2 + 0.3);
    const stepGeo = new THREE.BoxGeometry(hh.doorHalfWidth * 2 + 0.9, 0.34, 0.85);
    const backWallGeo = new THREE.BoxGeometry(halfSpanX * 2, wallFullH, 0.52);
    const sideWallGeo = new THREE.BoxGeometry(0.52, wallFullH, halfSpanZ * 2);
    const frontWingW = halfSpanX - hh.doorHalfWidth;
    const frontWingGeo = new THREE.BoxGeometry(frontWingW, wallFullH, 0.52);
    const lintelGeo = new THREE.BoxGeometry(hh.doorHalfWidth * 2 + 0.7, 0.72, 0.66);
    const cornerBeamGeo = new THREE.BoxGeometry(0.32, wallFullH + 0.1, 0.32);
    const windowGeo = new THREE.BoxGeometry(0.62, 1.05, 1.15);
    const frontWinGeo = new THREE.BoxGeometry(0.95, 0.95, 0.62);
    const chimneyGeo = new THREE.BoxGeometry(1.15, wH + rH + 1.35, 0.95);
    const hearthBaseGeo = new THREE.BoxGeometry(1.45, 0.42, 0.9);
    const benchGeo = new THREE.BoxGeometry(0.72, 0.44, 2.2);
    const tableGeo = new THREE.BoxGeometry(0.85, 0.76, 1.65);

    const roofPitch = Math.atan2(rH, halfSpanX + 0.55);
    const roofSlopeLen = Math.hypot(halfSpanX + 0.55, rH) + 0.35;
    const roofSlopeGeo = new THREE.BoxGeometry(roofSlopeLen, 0.28, halfSpanZ * 2 + 0.9);
    const roofSnowGeo = new THREE.BoxGeometry(roofSlopeLen + 0.08, 0.18, halfSpanZ * 2 + 0.82);
    const ridgeBeamGeo = new THREE.BoxGeometry(0.38, 0.38, halfSpanZ * 2 + 1.05);

    const gableShape = new THREE.Shape();
    gableShape.moveTo(-halfSpanX, 0);
    gableShape.lineTo(halfSpanX, 0);
    gableShape.lineTo(0, rH);
    gableShape.closePath();
    const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.46, bevelEnabled: false });

    disposableGeometries.push(
      plinthGeo,
      stepGeo,
      backWallGeo,
      sideWallGeo,
      frontWingGeo,
      lintelGeo,
      cornerBeamGeo,
      windowGeo,
      frontWinGeo,
      chimneyGeo,
      hearthBaseGeo,
      benchGeo,
      tableGeo,
      roofSlopeGeo,
      roofSnowGeo,
      ridgeBeamGeo,
      gableGeo
    );

    const plinthMesh = new THREE.Mesh(plinthGeo, slateFloorMat);
    plinthMesh.position.set(0, fOff - 0.575, 0);
    plinthMesh.receiveShadow = true;
    hGroup.add(plinthMesh);

    const stepMesh = new THREE.Mesh(stepGeo, graniteStoneMat);
    stepMesh.position.set(0, 0.17, halfSpanZ + 0.42);
    stepMesh.receiveShadow = true;
    hGroup.add(stepMesh);

    const backWall = new THREE.Mesh(backWallGeo, graniteStoneMat);
    backWall.position.set(0, wallFullH * 0.5, -halfSpanZ + 0.26);
    backWall.castShadow = !isSoftwareGl;
    backWall.receiveShadow = true;
    hGroup.add(backWall);

    const leftWall = new THREE.Mesh(sideWallGeo, graniteStoneMat);
    leftWall.position.set(-halfSpanX + 0.26, wallFullH * 0.5, 0);
    leftWall.castShadow = !isSoftwareGl;
    leftWall.receiveShadow = true;
    hGroup.add(leftWall);

    const rightWall = new THREE.Mesh(sideWallGeo, graniteStoneMat);
    rightWall.position.set(halfSpanX - 0.26, wallFullH * 0.5, 0);
    rightWall.castShadow = !isSoftwareGl;
    rightWall.receiveShadow = true;
    hGroup.add(rightWall);

    const frontCenterOffset = (halfSpanX + hh.doorHalfWidth) * 0.5;
    for (const side of [-1, 1] as const) {
      const fWall = new THREE.Mesh(frontWingGeo, graniteStoneMat);
      fWall.position.set(side * frontCenterOffset, wallFullH * 0.5, halfSpanZ - 0.26);
      fWall.castShadow = !isSoftwareGl;
      fWall.receiveShadow = true;
      hGroup.add(fWall);

      const fWin = new THREE.Mesh(frontWinGeo, warmWindowMat);
      fWin.position.set(side * frontCenterOffset, fOff + 2.05, halfSpanZ - 0.25);
      hGroup.add(fWin);

      const sWin = new THREE.Mesh(windowGeo, warmWindowMat);
      sWin.position.set(side * (halfSpanX - 0.25), fOff + 2.05, 0.15);
      hGroup.add(sWin);

      for (const zSide of [-1, 1] as const) {
        const post = new THREE.Mesh(cornerBeamGeo, timberMat);
        post.position.set(side * (halfSpanX - 0.12), wallFullH * 0.5, zSide * (halfSpanZ - 0.12));
        hGroup.add(post);
      }
    }

    const lintel = new THREE.Mesh(lintelGeo, timberMat);
    lintel.position.set(0, wallFullH - 0.36, halfSpanZ - 0.25);
    lintel.castShadow = !isSoftwareGl;
    hGroup.add(lintel);

    const porchLantern = new THREE.Mesh(rimLanternCoreGeo, warmWindowMat);
    porchLantern.scale.setScalar(0.55);
    porchLantern.position.set(0, fOff + 3.05, halfSpanZ + 0.28);
    hGroup.add(porchLantern);

    const chimney = new THREE.Mesh(chimneyGeo, graniteStoneMat);
    chimney.position.set(-halfSpanX + 1.35, (wH + rH + 1.35) * 0.5, -halfSpanZ + 0.55);
    chimney.castShadow = !isSoftwareGl;
    hGroup.add(chimney);

    const hearthFire = new THREE.Mesh(hearthBaseGeo, hearthGlowMat);
    hearthFire.position.set(-halfSpanX + 1.35, fOff + 0.21, -halfSpanZ + 0.92);
    hGroup.add(hearthFire);

    const bench = new THREE.Mesh(benchGeo, timberMat);
    bench.position.set(halfSpanX - 0.95, fOff + 0.22, -0.5);
    hGroup.add(bench);

    const table = new THREE.Mesh(tableGeo, timberMat);
    table.position.set(halfSpanX - 0.95, fOff + 0.38, 1.0);
    hGroup.add(table);

    for (const side of [-1, 1] as const) {
      const slopeGrp = new THREE.Group();
      slopeGrp.position.set(
        side * (halfSpanX * 0.5 + 0.22),
        wallFullH + rH * 0.5 - 0.12,
        0
      );
      slopeGrp.rotation.z = -side * roofPitch;
      const roofPanel = new THREE.Mesh(roofSlopeGeo, timberMat);
      roofPanel.castShadow = !isSoftwareGl;
      roofPanel.receiveShadow = true;
      slopeGrp.add(roofPanel);

      const snowPanel = new THREE.Mesh(roofSnowGeo, snowCapMat);
      snowPanel.position.y = 0.21;
      snowPanel.receiveShadow = true;
      slopeGrp.add(snowPanel);
      hGroup.add(slopeGrp);

      const gable = new THREE.Mesh(gableGeo, timberMat);
      gable.position.set(0, wallFullH - 0.05, side < 0 ? -halfSpanZ + 0.04 : halfSpanZ - 0.5);
      hGroup.add(gable);
    }

    const ridgeBeam = new THREE.Mesh(ridgeBeamGeo, goldInlayMat);
    ridgeBeam.position.set(0, wallFullH + rH + 0.08, 0);
    hGroup.add(ridgeBeam);

    registerPortalLight(hGroup, 0, fOff + 2.6, 0.1, 0xffa64d, 3.8, 18, false);
  }

  // =========================================================================
  // 2. ISOLATED SCORCHED DRAGON REALM CONTINENT AT DRAGON_REALM_ORIGIN
  // =========================================================================
  const sanctumDimensionGroup = new THREE.Group();
  sanctumDimensionGroup.name = 'dragon-realm-root';
  sanctumDimensionGroup.position.set(
    DRAGON_REALM_ORIGIN.x,
    DRAGON_REALM_ORIGIN.y,
    DRAGON_REALM_ORIGIN.z
  );
  sanctumDimensionGroup.visible = false;
  scene.add(sanctumDimensionGroup);

  // Player-centered Nebula Sky Dome (radius 310 < camera far plane 360)
  const skyDomeGeo = new THREE.SphereGeometry(310, 48, 32);
  const skyDomeMat = createNebulaSkyDomeMaterial();
  disposableGeometries.push(skyDomeGeo);
  disposableMaterials.push(skyDomeMat);
  const skyDomeMesh = new THREE.Mesh(skyDomeGeo, skyDomeMat);
  skyDomeMesh.position.set(0, 12, 0);
  sanctumDimensionGroup.add(skyDomeMesh);

  // Swirling Astral Void Sea far below outer volcanic rim cliffs
  const voidSeaGeo = new THREE.PlaneGeometry(980, 980);
  voidSeaGeo.rotateX(-Math.PI * 0.5);
  const voidSeaMat = createVoidMistPlaneMaterial();
  disposableGeometries.push(voidSeaGeo);
  disposableMaterials.push(voidSeaMat);
  const voidSeaMesh = new THREE.Mesh(voidSeaGeo, voidSeaMat);
  voidSeaMesh.position.set(0, -26, 0);
  sanctumDimensionGroup.add(voidSeaMesh);

  // Procedural Tileable Volcanic Rock Bump Texture
  const realmRockBumpCanvas = document.createElement('canvas');
  realmRockBumpCanvas.width = 256;
  realmRockBumpCanvas.height = 256;
  const rockCtx = realmRockBumpCanvas.getContext('2d');
  if (rockCtx) {
    rockCtx.fillStyle = '#808080';
    rockCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 480; i++) {
      const rx = ((i * 73) % 256);
      const ry = ((i * 137) % 256);
      const rad = 2 + (i % 7);
      const shade = i % 2 === 0 ? 'rgba(220,220,220,0.18)' : 'rgba(20,20,20,0.22)';
      rockCtx.fillStyle = shade;
      rockCtx.beginPath();
      rockCtx.arc(rx, ry, rad, 0, Math.PI * 2);
      rockCtx.fill();
    }
  }
  const realmRockBumpTex = new THREE.CanvasTexture(realmRockBumpCanvas);
  realmRockBumpTex.wrapS = THREE.RepeatWrapping;
  realmRockBumpTex.wrapT = THREE.RepeatWrapping;
  realmRockBumpTex.repeat.set(28, 24);
  disposableTextures.push(realmRockBumpTex);

  // Continuous Two-Wing Scorched Continent & Hydra Expanse Terrain Mesh (lx: -280..+420, lz: -270..+270)
  const terrainSpanX = 700;
  const terrainSpanZ = 540;
  const terrainSegsX = isSoftwareGl ? 104 : 156;
  const terrainSegsZ = isSoftwareGl ? 80 : 120;
  const realmTerrainGeo = new THREE.PlaneGeometry(terrainSpanX, terrainSpanZ, terrainSegsX, terrainSegsZ);
  realmTerrainGeo.rotateX(-Math.PI * 0.5);
  realmTerrainGeo.translate(70, 0, 0);
  const tPosAttr = realmTerrainGeo.attributes.position as THREE.BufferAttribute;
  const tCount = tPosAttr.count;
  const tColors = new Float32Array(tCount * 3);
  const colCharcoal = new THREE.Color(0x181316);
  const colAsh = new THREE.Color(0x2a1f1c);
  const colScorchedEmber = new THREE.Color(0x471d12);
  const colBasaltRim = new THREE.Color(0x1f1926);
  const colObsidianRoad = new THREE.Color(0x171429);
  const colWestFrost = new THREE.Color(0x22293a);
  const colEastJade = new THREE.Color(0x142c24);
  const tmpTerrainCol = new THREE.Color();

  const smooth01 = (e0: number, e1: number, x: number) => {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };
  const segDist = (lx: number, lz: number, x0: number, z0: number, x1: number, z1: number) => {
    const vx = x1 - x0;
    const vz = z1 - z0;
    const lenSq = vx * vx + vz * vz || 1;
    const t = Math.max(0, Math.min(1, ((lx - x0) * vx + (lz - z0) * vz) / lenSq));
    return Math.hypot(lx - (x0 + vx * t), lz - (z0 + vz * t));
  };

  for (let i = 0; i < tCount; i++) {
    const lx = tPosAttr.getX(i);
    const lz = tPosAttr.getZ(i);
    const ly = dragonRealmTerrainHeightAt(lx, lz);
    tPosAttr.setY(i, ly);

    const sdCont = signedDistToDragonRealmContinent(lx, lz);
    const nPatch = Math.sin(lx * 0.055 + lz * 0.04) * 0.5 + 0.5;
    const nSoot = Math.cos(lx * 0.09 - lz * 0.08) * 0.5 + 0.5;
    tmpTerrainCol.copy(colCharcoal).lerp(colAsh, nPatch * 0.72);
    tmpTerrainCol.lerp(colScorchedEmber, Math.pow(nSoot, 2.0) * 0.45);

    // Highlight scorched crater basins around volcanic vents
    for (let v = 0; v < DRAGON_REALM_LAVA_VENTS.length; v++) {
      const vent = DRAGON_REALM_LAVA_VENTS[v];
      const dv = Math.hypot(lx - vent.lx, lz - vent.lz);
      if (dv < vent.radius + 14.0) {
        const vw = 1.0 - smooth01(vent.radius * 0.5, vent.radius + 14.0, dv);
        tmpTerrainCol.lerp(colScorchedEmber, vw * 0.75);
      }
    }

    // Gentle frosted-ash mineral tint near Western Necropolis ruins (no sharp circle edge)
    const dWest = Math.hypot(lx - DRAGON_REALM_WEST_DAIS.lx, lz - DRAGON_REALM_WEST_DAIS.lz);
    if (dWest < 64.0) {
      const ww = 1.0 - smooth01(14.0, 64.0, dWest);
      tmpTerrainCol.lerp(colWestFrost, ww * 0.6);
    }

    // Separate Eastern Hydra Expanse emerald sulfur rock palette
    const dEast = Math.hypot(lx - DRAGON_REALM_EAST_DAIS.lx, lz - DRAGON_REALM_EAST_DAIS.lz);
    if (dEast < 98.0) {
      const ew = 1.0 - smooth01(48.0, 98.0, dEast);
      tmpTerrainCol.lerp(colEastJade, ew * 0.85);
    }

    // Grand Obsidian Roads & East Bridge approaches
    const dPlaza = Math.hypot(lx - DRAGON_REALM_PLAZA.lx, lz - DRAGON_REALM_PLAZA.lz);
    const roadDist = Math.min(
      segDist(lx, lz, 0, DRAGON_REALM_CAUSEWAY.maxLz, 0, DRAGON_REALM_NORTH_THRONE.lz),
      segDist(lx, lz, -24, -6, DRAGON_REALM_WEST_DAIS.lx + 18, DRAGON_REALM_WEST_DAIS.lz),
      segDist(
        lx,
        lz,
        22,
        -4,
        DRAGON_REALM_EAST_BRIDGE.startLx + 4,
        DRAGON_REALM_EAST_BRIDGE.lz
      ),
      segDist(
        lx,
        lz,
        DRAGON_REALM_EAST_BRIDGE.endLx - 4,
        DRAGON_REALM_EAST_BRIDGE.lz,
        DRAGON_REALM_EAST_DAIS.lx - 10,
        DRAGON_REALM_EAST_DAIS.lz
      )
    );
    const roadBlend = Math.max(
      1.0 - smooth01(DRAGON_REALM_PLAZA.radius - 2.0, DRAGON_REALM_PLAZA.radius + 9.0, dPlaza),
      1.0 - smooth01(5.0, 10.5, roadDist)
    );
    if (roadBlend > 0.001) {
      tmpTerrainCol.lerp(colObsidianRoad, roadBlend);
    }

    if (sdCont > -8.0) {
      tmpTerrainCol.lerp(colBasaltRim, smooth01(-8.0, 26.0, sdCont) * 0.84);
    }

    tColors[i * 3] = tmpTerrainCol.r;
    tColors[i * 3 + 1] = tmpTerrainCol.g;
    tColors[i * 3 + 2] = tmpTerrainCol.b;
  }
  realmTerrainGeo.setAttribute('color', new THREE.BufferAttribute(tColors, 3));
  realmTerrainGeo.computeVertexNormals();
  disposableGeometries.push(realmTerrainGeo);

  const realmTerrainShaderUniforms = {
    uTime: { value: 0 },
  };
  const realmTerrainMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    bumpMap: realmRockBumpTex,
    bumpScale: 0.42,
    roughness: 0.88,
    metalness: 0.08,
  });
  realmTerrainMat.onBeforeCompile = (shader) => {
    shader.uniforms.uRealmTime = realmTerrainShaderUniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vRealmLocalPos;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vRealmLocalPos = position;`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uRealmTime;
        varying vec3 vRealmLocalPos;
        float realmHash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }
        float realmNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(realmHash(i), realmHash(i + vec2(1.0, 0.0)), u.x),
            mix(realmHash(i + vec2(0.0, 1.0)), realmHash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        vec2 rp = vRealmLocalPos.xz;
        float dCross = length(rp - vec2(0.0, 0.0));
        float dHydraCenter = length(rp - vec2(${DRAGON_REALM_EAST_DAIS.lx.toFixed(1)}, ${DRAGON_REALM_EAST_DAIS.lz.toFixed(1)}));
        float dNorthA = length(rp - vec2(0.0, ${DRAGON_REALM_NORTH_THRONE.lz.toFixed(1)}));
        float dArrA = length(rp - vec2(0.0, ${DRAGON_REALM_ARRIVAL_DAIS.lz.toFixed(1)}));
        float keepClear =
          smoothstep(24.0, 34.0, dCross) *
          smoothstep(18.0, 28.0, dNorthA) *
          smoothstep(15.0, 25.0, dArrA);
        float nsRoadMask = 1.0 - (1.0 - smoothstep(6.0, 12.0, abs(rp.x))) * (1.0 - smoothstep(138.0, 148.0, abs(rp.y)));
        float ewRoadMask = 1.0 - (1.0 - smoothstep(6.0, 12.0, abs(rp.y + 12.0))) * (1.0 - smoothstep(82.0, 96.0, abs(rp.x - 10.0)));
        float mainMask = 1.0 - smoothstep(192.0, 224.0, length(rp));
        float eastMask = 1.0 - smoothstep(78.0, 98.0, dHydraCenter);
        float regionMask = max(mainMask, eastMask);
        float scorchedMask = clamp(keepClear * nsRoadMask * ewRoadMask * regionMask, 0.0, 1.0);
        float crackA = abs(realmNoise(rp * 0.095) - 0.5);
        float crackB = abs(realmNoise(rp * 0.21 + vec2(4.2, -3.1)) - 0.5);
        float fissure = smoothstep(0.048, 0.009, crackA * 0.65 + crackB * 0.35);
        float emberPulse = 0.68 + 0.32 * sin(uRealmTime * 2.1 + rp.x * 0.08 + rp.y * 0.08);
        vec3 lavaCol = vec3(1.0, 0.28, 0.04);
        vec3 hydraSulfurCol = vec3(0.18, 0.92, 0.52);
        vec3 crackColor = mix(lavaCol, hydraSulfurCol, eastMask * 0.72);
        totalEmissiveRadiance += crackColor * fissure * scorchedMask * emberPulse * 1.45;`
      );
  };
  disposableMaterials.push(realmTerrainMat);

  const realmTerrainMesh = new THREE.Mesh(realmTerrainGeo, realmTerrainMat);
  realmTerrainMesh.receiveShadow = true;
  sanctumDimensionGroup.add(realmTerrainMesh);

  // Reusable Grounded Sanctuary Dais Disc Builder
  const buildGroundedDais = (
    lx: number,
    ly: number,
    lz: number,
    radius: number,
    useSigilFloor: boolean,
    rimColorMat: THREE.Material,
    sigilTintHex?: number
  ) => {
    const grp = new THREE.Group();
    grp.position.set(lx, ly, lz);

    const capGeo = new THREE.CylinderGeometry(radius, radius + 1.4, 0.95, 36);
    const trimGeo = new THREE.TorusGeometry(radius * 0.985, 0.16, 8, 48);
    trimGeo.rotateX(Math.PI * 0.5);
    disposableGeometries.push(capGeo, trimGeo);

    const cap = new THREE.Mesh(capGeo, slateFloorMat);
    cap.position.y = -0.475;
    cap.receiveShadow = true;
    grp.add(cap);

    if (useSigilFloor) {
      const topDiscGeo = new THREE.CircleGeometry(radius - 0.35, 48);
      topDiscGeo.rotateX(-Math.PI * 0.5);
      disposableGeometries.push(topDiscGeo);
      let mat: THREE.Material = sigilFloorMat;
      if (sigilTintHex !== undefined) {
        const tintedMat = sigilFloorMat.clone();
        tintedMat.emissive.setHex(sigilTintHex);
        disposableMaterials.push(tintedMat);
        mat = tintedMat;
      }
      const topDisc = new THREE.Mesh(topDiscGeo, mat);
      topDisc.position.y = 0.025;
      topDisc.receiveShadow = true;
      grp.add(topDisc);
    }

    const trim = new THREE.Mesh(trimGeo, rimColorMat);
    trim.position.y = -0.04;
    grp.add(trim);

    sanctumDimensionGroup.add(grp);
    return grp;
  };

  // A. South Arrival Overlook Dais & Elevated Return Mirror Gate (lz = 142, ly = 4.5)
  buildGroundedDais(
    DRAGON_REALM_ARRIVAL_DAIS.lx,
    DRAGON_REALM_ARRIVAL_DAIS.topLy,
    DRAGON_REALM_ARRIVAL_DAIS.lz,
    DRAGON_REALM_ARRIVAL_DAIS.radius,
    true,
    cyanCrystalMat
  );

  const realmReturnGateGroup = new THREE.Group();
  realmReturnGateGroup.position.set(
    DRAGON_REALM_RETURN_GATE.lx,
    DRAGON_REALM_RETURN_GATE.ly,
    DRAGON_REALM_RETURN_GATE.lz
  );
  realmReturnGateGroup.rotation.y = Math.PI;
  sanctumDimensionGroup.add(realmReturnGateGroup);

  const returnPortalRig = buildMirrorPortalVortexRig(
    ctx,
    DRAGON_REALM_RETURN_GATE.mirrorRadius,
    DRAGON_REALM_RETURN_GATE.mirrorOvalScaleY,
    0x38bdf8,
    0xc084fc,
    glowSpriteTex
  );
  returnPortalRig.group.position.set(
    DRAGON_REALM_RETURN_GATE.mirrorCenterLx,
    DRAGON_REALM_RETURN_GATE.mirrorCenterLy,
    DRAGON_REALM_RETURN_GATE.mirrorCenterLz
  );
  returnPortalRig.group.rotation.y = DRAGON_REALM_RETURN_GATE.mirrorYawOffset;
  realmReturnGateGroup.add(returnPortalRig.group);

  const gatePillarGeo = new THREE.CylinderGeometry(0.55, 0.85, 10.5, 6);
  const gateArchBeamGeo = new THREE.TorusGeometry(4.2, 0.35, 8, 28, Math.PI);
  disposableGeometries.push(gatePillarGeo, gateArchBeamGeo);
  for (const side of [-1, 1]) {
    const p = new THREE.Mesh(gatePillarGeo, obsidianMat);
    p.position.set(side * 4.2, 5.25, 0);
    realmReturnGateGroup.add(p);

    const flameCrystal = new THREE.Mesh(shrineCrystalGeo, cyanCrystalMat);
    flameCrystal.position.set(side * 4.2, 11.4, 0);
    realmReturnGateGroup.add(flameCrystal);
    surfaceCrystals.push(flameCrystal);
  }
  const gateArchBeam = new THREE.Mesh(gateArchBeamGeo, runeGoldMat);
  gateArchBeam.position.set(0, 10.2, 0);
  realmReturnGateGroup.add(gateArchBeam);

  // Walkable Glowing Return Ramp rising from Arrival Overlook (ly = 4.5) into Return Mirror Gate
  const returnRampSteps = 12;
  const returnRampSpan = DRAGON_REALM_RETURN_GATE.rampTopLz - DRAGON_REALM_RETURN_GATE.rampStartLz;
  const returnStepDepth = returnRampSpan / returnRampSteps + 0.25;
  const returnStepGeo = new THREE.BoxGeometry(
    DRAGON_REALM_RETURN_GATE.bridgeHalfWidth * 2,
    0.7,
    returnStepDepth
  );
  const returnCurbGeo = new THREE.BoxGeometry(0.32, 0.36, returnStepDepth);
  const returnDeckLen = DRAGON_REALM_RETURN_GATE.deckEndLz - DRAGON_REALM_RETURN_GATE.rampTopLz;
  const returnDeckGeo = new THREE.BoxGeometry(
    DRAGON_REALM_RETURN_GATE.bridgeHalfWidth * 2,
    0.85,
    returnDeckLen + 0.4
  );
  const returnPierGeo = new THREE.BoxGeometry(0.9, DRAGON_REALM_RETURN_GATE.bridgeTopLy, 1.1);
  disposableGeometries.push(returnStepGeo, returnCurbGeo, returnDeckGeo, returnPierGeo);

  for (let i = 0; i < returnRampSteps; i++) {
    const t = (i + 0.5) / returnRampSteps;
    const lz = DRAGON_REALM_RETURN_GATE.rampStartLz + t * returnRampSpan;
    const stepTopY = DRAGON_REALM_RETURN_GATE.ly + DRAGON_REALM_RETURN_GATE.bridgeTopLy * t;

    const rStep = new THREE.Mesh(returnStepGeo, slateFloorMat);
    rStep.position.set(0, stepTopY - 0.35, lz);
    rStep.receiveShadow = true;
    sanctumDimensionGroup.add(rStep);

    for (const side of [-1, 1]) {
      const rCurb = new THREE.Mesh(returnCurbGeo, cyanCrystalMat);
      rCurb.position.set(
        side * (DRAGON_REALM_RETURN_GATE.bridgeHalfWidth + 0.14),
        stepTopY + 0.14,
        lz
      );
      sanctumDimensionGroup.add(rCurb);
    }
  }

  const returnDeck = new THREE.Mesh(returnDeckGeo, slateFloorMat);
  returnDeck.position.set(
    0,
    DRAGON_REALM_RETURN_GATE.ly + DRAGON_REALM_RETURN_GATE.bridgeTopLy - 0.425,
    (DRAGON_REALM_RETURN_GATE.rampTopLz + DRAGON_REALM_RETURN_GATE.deckEndLz) * 0.5
  );
  returnDeck.receiveShadow = true;
  sanctumDimensionGroup.add(returnDeck);

  for (const side of [-1, 1]) {
    const rPier = new THREE.Mesh(returnPierGeo, obsidianMat);
    rPier.position.set(
      side * (DRAGON_REALM_RETURN_GATE.bridgeHalfWidth - 0.4),
      DRAGON_REALM_RETURN_GATE.ly + DRAGON_REALM_RETURN_GATE.bridgeTopLy * 0.5,
      DRAGON_REALM_RETURN_GATE.rampTopLz
    );
    sanctumDimensionGroup.add(rPier);
  }

  const attachDragonMirrorStatue = (asset: IDragonRealmModelAsset) => {
    const surfaceStatue = createDragonRealmModelInstance(asset, {
      scale: DRAGON_PORTAL_SHRINE_POS.statueScale,
      castShadow: !isSoftwareGl,
      receiveShadow: true,
      yawOffset: DRAGON_PORTAL_SHRINE_POS.statueLocalYawOffset,
    });
    surfaceStatue.position.y = DRAGON_PORTAL_SHRINE_POS.plinthHeight;
    surfaceShrineGroup.add(surfaceStatue);
    surfaceFallbackStatueGroup.visible = false;

    const realmStatue = createDragonRealmModelInstance(asset, {
      scale: DRAGON_REALM_RETURN_GATE.statueScale,
      castShadow: false,
      receiveShadow: true,
      yawOffset: DRAGON_PORTAL_SHRINE_POS.statueLocalYawOffset,
    });
    realmReturnGateGroup.add(realmStatue);
  };

  if (isDragonRealmModelLoaded('dragon_mirror_statue')) {
    void loadDragonRealmModel('dragon_mirror_statue').then(attachDragonMirrorStatue);
  } else {
    void loadDragonRealmModel('dragon_mirror_statue')
      .then(attachDragonMirrorStatue)
      .catch(() => {
        // Fallback arch frames the glowing vortex cleanly
      });
  }

  // B. Grand Scorched Waystone Torch Posts & Obsidian Rib Arches along the 4 Main Roads
  const ribPillarGeo = new THREE.TorusGeometry(7.2, 0.46, 8, 24, Math.PI);
  const waystoneBaseGeo = new THREE.CylinderGeometry(0.45, 0.68, 2.8, 6);
  const waystoneFlameGeo = new THREE.OctahedronGeometry(0.42, 0);
  disposableGeometries.push(ribPillarGeo, waystoneBaseGeo, waystoneFlameGeo);

  for (const ribLz of [118.0, 82.0, 48.0]) {
    const topY = dragonRealmTerrainHeightAt(0, ribLz);
    const rib = new THREE.Mesh(ribPillarGeo, obsidianMat);
    rib.position.set(0, topY - 0.8, ribLz);
    sanctumDimensionGroup.add(rib);

    for (const side of [-1, 1]) {
      const brazierCrystal = new THREE.Mesh(shrineCrystalGeo, flameOuterMat);
      brazierCrystal.position.set(side * 6.4, topY + 0.9, ribLz);
      sanctumDimensionGroup.add(brazierCrystal);
      surfaceCrystals.push(brazierCrystal);
    }
  }

  const placeWaystoneTorch = (lx: number, lz: number, crystalMat: THREE.Material) => {
    const gy = dragonRealmTerrainHeightAt(lx, lz);
    const post = new THREE.Mesh(waystoneBaseGeo, obsidianMat);
    post.position.set(lx, gy + 1.35, lz);
    const crystal = new THREE.Mesh(waystoneFlameGeo, crystalMat);
    crystal.position.set(lx, gy + 3.25, lz);
    sanctumDimensionGroup.add(post, crystal);
    surfaceCrystals.push(crystal);
  };
  for (const lz of [100, 64, -46, -74, -96]) {
    placeWaystoneTorch(-6.8, lz, lz > 0 ? flameOuterMat : runeGoldMat);
    placeWaystoneTorch(6.8, lz, lz > 0 ? flameOuterMat : runeGoldMat);
  }
  for (const t of [0.22, 0.55, 0.85]) {
    const wx = -24 + (DRAGON_REALM_WEST_DAIS.lx + 24 + 24) * t;
    const wz = -6 + (DRAGON_REALM_WEST_DAIS.lz + 6) * t;
    placeWaystoneTorch(wx, wz - 6.8, cyanCrystalMat);
    placeWaystoneTorch(wx, wz + 6.8, cyanCrystalMat);

    const ex = 24 + (DRAGON_REALM_EAST_BRIDGE.startLx - 24) * t;
    const ez = -4 + (DRAGON_REALM_EAST_BRIDGE.lz + 4) * t;
    placeWaystoneTorch(ex, ez - 6.8, emeraldVenomCrystalMat);
    placeWaystoneTorch(ex, ez + 6.8, emeraldVenomCrystalMat);
  }

  // C. Central Crossroads Obsidian Plaza (open flagstones & obelisks without boss arena rings)
  const crossroadsCapGeo = new THREE.CylinderGeometry(
    DRAGON_REALM_PLAZA.radius,
    DRAGON_REALM_PLAZA.radius + 1.5,
    0.95,
    8
  );
  disposableGeometries.push(crossroadsCapGeo);
  const crossroadsCap = new THREE.Mesh(crossroadsCapGeo, slateFloorMat);
  crossroadsCap.position.set(
    DRAGON_REALM_PLAZA.lx,
    DRAGON_REALM_PLAZA.topLy - 0.475,
    DRAGON_REALM_PLAZA.lz
  );
  crossroadsCap.receiveShadow = true;
  sanctumDimensionGroup.add(crossroadsCap);

  const obeliskGeo = new THREE.CylinderGeometry(0.45, 1.05, 8.2, 6);
  const obeliskCapCrystalGeo = new THREE.OctahedronGeometry(0.95, 0);
  disposableGeometries.push(obeliskGeo, obeliskCapCrystalGeo);
  for (let idx = 0; idx < 8; idx++) {
    const angle = (idx / 8) * Math.PI * 2 + Math.PI / 8;
    const ox = Math.cos(angle) * (DRAGON_REALM_PLAZA.radius + 2.0);
    const oz = DRAGON_REALM_PLAZA.lz + Math.sin(angle) * (DRAGON_REALM_PLAZA.radius + 2.0);

    const ob = new THREE.Mesh(obeliskGeo, obsidianMat);
    ob.position.set(ox, DRAGON_REALM_PLAZA.topLy + 4.1, oz);
    sanctumDimensionGroup.add(ob);

    const cr = new THREE.Mesh(
      obeliskCapCrystalGeo,
      idx % 2 === 0 ? cyanCrystalMat : violetCrystalMat
    );
    cr.position.set(ox, DRAGON_REALM_PLAZA.topLy + 9.4, oz);
    sanctumDimensionGroup.add(cr);
    surfaceCrystals.push(cr);
  }

  // D. WESTERN FROSTFIRE BONE NECROPOLIS RUINS (Skeletal Dragon roams freely across entire main continent)
  {
    const ax = DRAGON_REALM_WEST_DAIS.lx;
    const az = DRAGON_REALM_WEST_DAIS.lz;

    const ribCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 5.8, 1.4),
      new THREE.Vector3(0, 10.6, 5.2),
      new THREE.Vector3(0, 12.6, 10.2),
    ]);
    const leviathanRibGeo = new THREE.TubeGeometry(ribCurve, 18, 0.68, 7, false);
    const ribTipConeGeo = new THREE.ConeGeometry(0.68, 2.8, 7);
    ribTipConeGeo.rotateX(Math.PI * 0.44);
    const pedBaseBlockGeo = new THREE.CylinderGeometry(1.75, 2.05, 1.8, 6);
    const pedColGeo = new THREE.CylinderGeometry(0.95, 1.45, 10.6, 6);
    const pedCapCollarGeo = new THREE.CylinderGeometry(1.45, 1.15, 0.85, 6);
    const shardGeo = new THREE.ConeGeometry(0.85, 5.4, 5);
    disposableGeometries.push(
      leviathanRibGeo,
      ribTipConeGeo,
      pedBaseBlockGeo,
      pedColGeo,
      pedCapCollarGeo,
      shardGeo
    );

    const westRuinCoords: readonly [number, number][] = [
      [-138, -56],
      [-146, -24],
      [-136, 20],
      [-92, -62],
      [-94, 30],
    ];
    for (let i = 0; i < westRuinCoords.length; i++) {
      const [px, pz] = westRuinCoords[i];
      const py = dragonRealmTerrainHeightAt(px, pz);

      const baseBlock = new THREE.Mesh(pedBaseBlockGeo, slateFloorMat);
      baseBlock.position.set(px, py - 0.1, pz);
      sanctumDimensionGroup.add(baseBlock);

      const ped = new THREE.Mesh(pedColGeo, obsidianMat);
      ped.position.set(px, py + 4.3, pz);
      sanctumDimensionGroup.add(ped);

      const collar = new THREE.Mesh(pedCapCollarGeo, slateFloorMat);
      collar.position.set(px, py + 9.6, pz);
      sanctumDimensionGroup.add(collar);

      const ribGroup = new THREE.Group();
      ribGroup.position.set(px, py + 0.6, pz);
      ribGroup.rotation.y = Math.atan2(ax - px, az - pz);
      const rib = new THREE.Mesh(leviathanRibGeo, boneSpireMat);
      const ribTip = new THREE.Mesh(ribTipConeGeo, boneSpireMat);
      ribTip.position.set(0, 12.85, 11.4);
      ribGroup.add(rib, ribTip);
      sanctumDimensionGroup.add(ribGroup);

      const frostCrystal = new THREE.Mesh(shardGeo, cyanCrystalMat);
      frostCrystal.position.set(px, py + 12.2, pz);
      sanctumDimensionGroup.add(frostCrystal);
      surfaceCrystals.push(frostCrystal);
    }

    // Colossal Horned Leviathan Skull & Rib Throne Monument overlooking Western Rim (-150, -18)
    const skullBaseX = ax - 48.0;
    const skullBaseY = dragonRealmTerrainHeightAt(skullBaseX, az);
    const skullGrp = new THREE.Group();
    skullGrp.position.set(skullBaseX, skullBaseY - 0.4, az);
    skullGrp.rotation.y = Math.PI * 0.5;
    sanctumDimensionGroup.add(skullGrp);

    const skullPedestalGeo = new THREE.CylinderGeometry(4.2, 5.2, 2.4, 8);
    const craniumGeo = new THREE.DodecahedronGeometry(3.8, 0);
    const snoutBoxGeo = new THREE.BoxGeometry(3.2, 2.0, 5.4);
    const fangGeo = new THREE.ConeGeometry(0.32, 1.35, 5);
    fangGeo.rotateX(Math.PI);
    const altarHornGeo = new THREE.ConeGeometry(0.75, 9.2, 6);
    disposableGeometries.push(skullPedestalGeo, craniumGeo, snoutBoxGeo, fangGeo, altarHornGeo);

    const skullPed = new THREE.Mesh(skullPedestalGeo, obsidianMat);
    skullPed.position.set(0, 1.2, 0);
    const cranium = new THREE.Mesh(craniumGeo, boneSpireMat);
    cranium.position.set(0, 5.8, 0);
    cranium.scale.set(1.15, 0.88, 1.35);
    const snoutMesh = new THREE.Mesh(snoutBoxGeo, boneSpireMat);
    snoutMesh.position.set(0, 4.9, 3.8);
    skullGrp.add(skullPed, cranium, snoutMesh);

    for (const side of [-1, 1] as const) {
      const horn = new THREE.Mesh(altarHornGeo, boneSpireMat);
      horn.position.set(side * 3.1, 8.8, -1.8);
      horn.rotation.z = side * -0.45;
      horn.rotation.x = -0.6;
      const brow = new THREE.Mesh(altarHornGeo, obsidianMat);
      brow.position.set(side * 1.9, 6.9, 1.6);
      brow.scale.setScalar(0.55);
      brow.rotation.z = side * -0.35;
      brow.rotation.x = -0.75;
      const eyeSocket = new THREE.Mesh(waystoneFlameGeo, cyanCrystalMat);
      eyeSocket.position.set(side * 1.65, 5.9, 3.0);
      eyeSocket.scale.setScalar(1.5);
      const fang = new THREE.Mesh(fangGeo, boneSpireMat);
      fang.position.set(side * 1.15, 3.4, 5.7);
      skullGrp.add(horn, brow, eyeSocket, fang);
    }
  }

  // E. VOLCANIC CHASM BRIDGE + SEPARATE EASTERN HYDRA EXPANSE (lx = 256, lz = -18)
  {
    const bridgeLen = DRAGON_REALM_EAST_BRIDGE.endLx - DRAGON_REALM_EAST_BRIDGE.startLx + 8.0;
    const bridgeMidX = (DRAGON_REALM_EAST_BRIDGE.startLx + DRAGON_REALM_EAST_BRIDGE.endLx) * 0.5;
    const bridgeDeckGeo = new THREE.BoxGeometry(
      bridgeLen,
      1.6,
      DRAGON_REALM_EAST_BRIDGE.halfWidth * 2
    );
    const bridgeCurbGeo = new THREE.BoxGeometry(bridgeLen, 0.55, 0.72);
    const bridgePierGeo = new THREE.BoxGeometry(3.2, 28.0, 2.8);
    disposableGeometries.push(bridgeDeckGeo, bridgeCurbGeo, bridgePierGeo);

    const bridgeDeck = new THREE.Mesh(bridgeDeckGeo, slateFloorMat);
    bridgeDeck.position.set(
      bridgeMidX,
      DRAGON_REALM_EAST_BRIDGE.deckLy - 0.8,
      DRAGON_REALM_EAST_BRIDGE.lz
    );
    bridgeDeck.receiveShadow = true;
    sanctumDimensionGroup.add(bridgeDeck);

    for (const side of [-1, 1] as const) {
      const curb = new THREE.Mesh(bridgeCurbGeo, obsidianMat);
      curb.position.set(
        bridgeMidX,
        DRAGON_REALM_EAST_BRIDGE.deckLy + 0.25,
        DRAGON_REALM_EAST_BRIDGE.lz + side * (DRAGON_REALM_EAST_BRIDGE.halfWidth - 0.36)
      );
      sanctumDimensionGroup.add(curb);

      for (const pierX of [104, 133, 162]) {
        const pier = new THREE.Mesh(bridgePierGeo, obsidianMat);
        pier.position.set(
          pierX,
          DRAGON_REALM_EAST_BRIDGE.deckLy - 14.0,
          DRAGON_REALM_EAST_BRIDGE.lz + side * (DRAGON_REALM_EAST_BRIDGE.halfWidth - 1.2)
        );
        sanctumDimensionGroup.add(pier);
      }
    }

    const colPlinthGeo = new THREE.CylinderGeometry(1.65, 2.0, 1.8, 6);
    const colShaftGeo = new THREE.CylinderGeometry(0.85, 1.35, 10.6, 6);
    const colCrownGeo = new THREE.CylinderGeometry(1.45, 1.1, 0.9, 6);
    const calderaCrystalGeo = new THREE.ConeGeometry(0.95, 5.8, 5);
    const jadePoolGeo = new THREE.CircleGeometry(5.6, 24);
    jadePoolGeo.rotateX(-Math.PI * 0.5);
    disposableGeometries.push(
      colPlinthGeo,
      colShaftGeo,
      colCrownGeo,
      calderaCrystalGeo,
      jadePoolGeo
    );

    const jadePoolMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.78,
    });
    disposableMaterials.push(jadePoolMat);

    // Bridge guard lanterns & waystone pillars
    for (const bx of [92, 133, 174]) {
      for (const side of [-1, 1] as const) {
        const pz = DRAGON_REALM_EAST_BRIDGE.lz + side * (DRAGON_REALM_EAST_BRIDGE.halfWidth - 0.8);
        const post = new THREE.Mesh(waystoneBaseGeo, obsidianMat);
        post.position.set(bx, DRAGON_REALM_EAST_BRIDGE.deckLy + 1.4, pz);
        const cr = new THREE.Mesh(waystoneFlameGeo, emeraldVenomCrystalMat);
        cr.position.set(bx, DRAGON_REALM_EAST_BRIDGE.deckLy + 3.4, pz);
        sanctumDimensionGroup.add(post, cr);
        surfaceCrystals.push(cr);
      }
    }

    // Scattered Obsidian-Gold Monoliths & Emerald Venom Pools across the Hydra's Eastern Expanse (no arena ring)
    const eastMonoliths: readonly [number, number][] = [
      [216, -68],
      [298, -66],
      [318, -18],
      [296, 34],
      [218, 38],
      [254, -76],
    ];
    for (let i = 0; i < eastMonoliths.length; i++) {
      const [px, pz] = eastMonoliths[i];
      const py = dragonRealmTerrainHeightAt(px, pz);

      const plinth = new THREE.Mesh(colPlinthGeo, slateFloorMat);
      plinth.position.set(px, py - 0.1, pz);
      sanctumDimensionGroup.add(plinth);

      const col = new THREE.Mesh(colShaftGeo, obsidianMat);
      col.position.set(px, py + 4.3, pz);
      sanctumDimensionGroup.add(col);

      const crown = new THREE.Mesh(colCrownGeo, runeGoldMat);
      crown.position.set(px, py + 9.6, pz);
      sanctumDimensionGroup.add(crown);

      const spire = new THREE.Mesh(
        calderaCrystalGeo,
        i % 2 === 0 ? emeraldVenomCrystalMat : violetCrystalMat
      );
      spire.position.set(px, py + 12.8, pz);
      spire.scale.setScalar(0.95 + (i % 3) * 0.2);
      sanctumDimensionGroup.add(spire);
      surfaceCrystals.push(spire);
    }

    const sulfurPools: readonly [number, number][] = [
      [232, -52],
      [296, -18],
      [234, 18],
    ];
    for (let i = 0; i < sulfurPools.length; i++) {
      const [poolX, poolZ] = sulfurPools[i];
      const poolY = dragonRealmTerrainHeightAt(poolX, poolZ);
      const pool = new THREE.Mesh(jadePoolGeo, jadePoolMat);
      pool.position.set(poolX, poolY + 0.12, poolZ);
      sanctumDimensionGroup.add(pool);

      const clusterSpire = new THREE.Mesh(calderaCrystalGeo, emeraldVenomCrystalMat);
      clusterSpire.position.set(poolX + 5.2, poolY + 2.4, poolZ + (i - 1) * 2.5);
      clusterSpire.rotation.z = -0.22;
      sanctumDimensionGroup.add(clusterSpire);
    }
  }

  // F. Northern Ashcrown Citadel & Grand Ceremonial Staircase (lz = -136, topLy = 9.5)
  buildGroundedDais(
    DRAGON_REALM_NORTH_THRONE.lx,
    DRAGON_REALM_NORTH_THRONE.topLy,
    DRAGON_REALM_NORTH_THRONE.lz,
    DRAGON_REALM_NORTH_THRONE.radius,
    true,
    runeGoldMat
  );

  const numSteps = 16;
  const stairGeo = new THREE.BoxGeometry(
    DRAGON_REALM_NORTH_THRONE.stairHalfWidth * 2,
    0.55,
    1.35
  );
  disposableGeometries.push(stairGeo);
  for (let s = 0; s < numSteps; s++) {
    const t = (s + 0.5) / numSteps;
    const lz =
      DRAGON_REALM_NORTH_THRONE.stairStartLz +
      (DRAGON_REALM_NORTH_THRONE.stairEndLz - DRAGON_REALM_NORTH_THRONE.stairStartLz) * t;
    const sy = 2.4 + (DRAGON_REALM_NORTH_THRONE.topLy - 2.4) * t;
    const step = new THREE.Mesh(stairGeo, slateFloorMat);
    step.position.set(0, sy - 0.25, lz);
    sanctumDimensionGroup.add(step);
  }

  const throneBeaconPedestalGeo = new THREE.CylinderGeometry(1.6, 2.2, 2.4, 8);
  const astroOuterGeo = new THREE.TorusGeometry(5.2, 0.18, 10, 48);
  const astroInnerGeo = new THREE.TorusGeometry(3.6, 0.15, 10, 40);
  const beamGeo = new THREE.CylinderGeometry(0.75, 1.35, 92, 16, 1, true);
  disposableGeometries.push(throneBeaconPedestalGeo, astroOuterGeo, astroInnerGeo, beamGeo);

  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xa855f7,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  disposableMaterials.push(beamMat);

  const pedestal = new THREE.Mesh(throneBeaconPedestalGeo, obsidianMat);
  pedestal.position.set(0, DRAGON_REALM_NORTH_THRONE.topLy + 1.2, DRAGON_REALM_NORTH_THRONE.lz - 5.2);
  sanctumDimensionGroup.add(pedestal);

  const astroOuterRing = new THREE.Mesh(astroOuterGeo, runeGoldMat);
  astroOuterRing.position.set(0, DRAGON_REALM_NORTH_THRONE.topLy + 7.2, DRAGON_REALM_NORTH_THRONE.lz - 5.2);
  sanctumDimensionGroup.add(astroOuterRing);

  const astroInnerRing = new THREE.Mesh(astroInnerGeo, cyanCrystalMat);
  astroInnerRing.position.copy(astroOuterRing.position);
  sanctumDimensionGroup.add(astroInnerRing);

  const throneCoreCrystal = new THREE.Mesh(obeliskCapCrystalGeo, violetCrystalMat);
  throneCoreCrystal.scale.setScalar(1.65);
  throneCoreCrystal.position.copy(astroOuterRing.position);
  sanctumDimensionGroup.add(throneCoreCrystal);

  const skyBeam = new THREE.Mesh(beamGeo, beamMat);
  skyBeam.position.set(0, DRAGON_REALM_NORTH_THRONE.topLy + 46, DRAGON_REALM_NORTH_THRONE.lz - 5.2);
  sanctumDimensionGroup.add(skyBeam);

  // G. Scorched & Burnt Ashland Features: Lava Vents, Charred Dead Trees, Basalt Boulders & Ruined Arches
  const magmaPoolMat = new THREE.ShaderMaterial({
    uniforms: { uTime: realmTerrainShaderUniforms.uTime },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vec2 c = vUv * 2.0 - 1.0;
        float r = length(c);
        if (r > 1.0) discard;
        float swirl = sin(r * 10.0 - uTime * 1.8 + atan(c.y, c.x) * 3.0) * 0.5 + 0.5;
        vec3 crust = vec3(0.16, 0.04, 0.02);
        vec3 magma = vec3(1.0, 0.36, 0.04);
        vec3 core = vec3(1.0, 0.82, 0.32);
        vec3 col = mix(crust, magma, smoothstep(0.25, 0.85, swirl));
        col = mix(col, core, (1.0 - r) * 0.55 * swirl);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  disposableMaterials.push(magmaPoolMat);

  for (let i = 0; i < DRAGON_REALM_LAVA_VENTS.length; i++) {
    const vent = DRAGON_REALM_LAVA_VENTS[i];
    const poolGeo = new THREE.CircleGeometry(vent.radius * 0.56, 28);
    poolGeo.rotateX(-Math.PI * 0.5);
    disposableGeometries.push(poolGeo);
    const poolMesh = new THREE.Mesh(poolGeo, magmaPoolMat);
    const centerY = dragonRealmTerrainHeightAt(vent.lx, vent.lz);
    poolMesh.position.set(vent.lx, centerY + 0.24, vent.lz);
    sanctumDimensionGroup.add(poolMesh);
  }

  // Ruined Scorched Stone Arches across the 4 Burnt Ashland Quadrants
  const ruinPillarGeo = new THREE.BoxGeometry(1.5, 8.6, 1.5);
  const ruinLintelGeo = new THREE.BoxGeometry(7.8, 1.35, 1.75);
  disposableGeometries.push(ruinPillarGeo, ruinLintelGeo);
  for (let zIdx = 0; zIdx < DRAGON_REALM_SCORCHED_ZONES.length; zIdx++) {
    const zone = DRAGON_REALM_SCORCHED_ZONES[zIdx];
    const rx = zone.id === 'east-hydra-expanse' ? 274 : zone.lx * 0.92;
    const rz = zone.id === 'east-hydra-expanse' ? -62 : zone.lz * 0.88;
    const ry = dragonRealmTerrainHeightAt(rx, rz);
    const rGrp = new THREE.Group();
    rGrp.position.set(rx, ry - 0.8, rz);
    rGrp.rotation.y = zIdx * 0.85 + 0.4;
    sanctumDimensionGroup.add(rGrp);

    for (const side of [-1, 1] as const) {
      const col = new THREE.Mesh(ruinPillarGeo, obsidianMat);
      col.position.set(side * 2.8, 3.3, 0);
      col.rotation.z = side * 0.05;
      rGrp.add(col);
    }
    const lintel = new THREE.Mesh(ruinLintelGeo, graniteStoneMat);
    lintel.position.set(0, 7.6, 0);
    lintel.rotation.z = zIdx % 2 === 0 ? 0.04 : -0.05;
    rGrp.add(lintel);
  }

  // Instanced Charred Burnt Dead Trees across both Main Continent & Eastern Hydra Expanse
  const isNearFeature = (lx: number, lz: number): boolean => {
    if (signedDistToDragonRealmContinent(lx, lz) > -10) return true;
    const r = Math.hypot(lx, lz);
    if (r < DRAGON_REALM_PLAZA.radius + 10) return true;
    if (Math.hypot(lx - DRAGON_REALM_ARRIVAL_DAIS.lx, lz - DRAGON_REALM_ARRIVAL_DAIS.lz) < 26) return true;
    if (Math.hypot(lx - DRAGON_REALM_NORTH_THRONE.lx, lz - DRAGON_REALM_NORTH_THRONE.lz) < 32) return true;
    if (Math.hypot(lx - (DRAGON_REALM_WEST_DAIS.lx - 48), lz - DRAGON_REALM_WEST_DAIS.lz) < 16) return true;
    if (segDist(lx, lz, 0, DRAGON_REALM_CAUSEWAY.maxLz, 0, DRAGON_REALM_NORTH_THRONE.lz) < 15.0) return true;
    if (segDist(lx, lz, -24, -6, DRAGON_REALM_WEST_DAIS.lx + 18, DRAGON_REALM_WEST_DAIS.lz) < 15.0) return true;
    if (segDist(lx, lz, 22, -4, DRAGON_REALM_EAST_DAIS.lx - 10, DRAGON_REALM_EAST_DAIS.lz) < 15.0) return true;
    for (let v = 0; v < DRAGON_REALM_LAVA_VENTS.length; v++) {
      const vent = DRAGON_REALM_LAVA_VENTS[v];
      if (Math.hypot(lx - vent.lx, lz - vent.lz) < vent.radius + 7.5) return true;
    }
    return false;
  };

  const burntTreeSpots: Array<{ lx: number; ly: number; lz: number; scale: number; rotY: number }> = [];
  const treeTarget = isSoftwareGl ? 68 : 130;
  for (let k = 0; k < 560 && burntTreeSpots.length < treeTarget; k++) {
    const hashA = Math.sin(k * 12.9898 + 4.1414) * 43758.5453;
    const hashB = Math.sin(k * 78.233 + 1.919) * 24634.6345;
    const u = hashA - Math.floor(hashA);
    const v = hashB - Math.floor(hashB);
    const lx = -195 + u * 535;
    const lz = (v * 2 - 1) * 195;
    if (isNearFeature(lx, lz)) continue;
    const ly = dragonRealmTerrainHeightAt(lx, lz);
    const scale = 0.85 + ((k * 7) % 10) * 0.08;
    burntTreeSpots.push({ lx, ly, lz, scale, rotY: u * Math.PI * 2 });
  }

  if (burntTreeSpots.length > 0) {
    const charredWoodMat = new THREE.MeshStandardMaterial({
      color: 0x1a1514,
      emissive: 0x3b1206,
      emissiveIntensity: 0.25,
      roughness: 0.94,
      metalness: 0.04,
    });
    const charredTrunkGeo = new THREE.CylinderGeometry(0.24, 0.52, 5.2, 6);
    const charredBranchGeo = new THREE.CylinderGeometry(0.08, 0.22, 3.2, 5);
    const charredEmberBaseGeo = new THREE.DodecahedronGeometry(0.55, 0);
    disposableMaterials.push(charredWoodMat);
    disposableGeometries.push(charredTrunkGeo, charredBranchGeo, charredEmberBaseGeo);

    const trunkInst = new THREE.InstancedMesh(charredTrunkGeo, charredWoodMat, burntTreeSpots.length);
    const branchLInst = new THREE.InstancedMesh(charredBranchGeo, charredWoodMat, burntTreeSpots.length);
    const branchRInst = new THREE.InstancedMesh(charredBranchGeo, charredWoodMat, burntTreeSpots.length);
    const emberStubInst = new THREE.InstancedMesh(charredEmberBaseGeo, flameOuterMat, burntTreeSpots.length);
    const tDummy = new THREE.Object3D();

    for (let i = 0; i < burntTreeSpots.length; i++) {
      const tr = burntTreeSpots[i];
      tDummy.position.set(tr.lx, tr.ly + 2.3 * tr.scale, tr.lz);
      tDummy.rotation.set(0.04, tr.rotY, 0.05);
      tDummy.scale.setScalar(tr.scale);
      tDummy.updateMatrix();
      trunkInst.setMatrixAt(i, tDummy.matrix);

      tDummy.position.set(
        tr.lx + Math.cos(tr.rotY) * 0.65 * tr.scale,
        tr.ly + 4.4 * tr.scale,
        tr.lz - Math.sin(tr.rotY) * 0.65 * tr.scale
      );
      tDummy.rotation.set(0.32, tr.rotY, -0.58);
      tDummy.updateMatrix();
      branchLInst.setMatrixAt(i, tDummy.matrix);

      tDummy.position.set(
        tr.lx - Math.cos(tr.rotY) * 0.62 * tr.scale,
        tr.ly + 4.1 * tr.scale,
        tr.lz + Math.sin(tr.rotY) * 0.62 * tr.scale
      );
      tDummy.rotation.set(-0.28, tr.rotY + 0.6, 0.62);
      tDummy.updateMatrix();
      branchRInst.setMatrixAt(i, tDummy.matrix);

      tDummy.position.set(tr.lx, tr.ly + 0.18 * tr.scale, tr.lz);
      tDummy.rotation.set(0, tr.rotY, 0);
      tDummy.scale.set(tr.scale * 1.15, tr.scale * 0.45, tr.scale * 1.15);
      tDummy.updateMatrix();
      emberStubInst.setMatrixAt(i, tDummy.matrix);
    }
    trunkInst.instanceMatrix.needsUpdate = true;
    branchLInst.instanceMatrix.needsUpdate = true;
    branchRInst.instanceMatrix.needsUpdate = true;
    emberStubInst.instanceMatrix.needsUpdate = true;
    sanctumDimensionGroup.add(trunkInst, branchLInst, branchRInst, emberStubInst);
  }

  // Instanced Scorched Basalt Boulders across both Continent Wings & Volcanic Rim
  const rockSpots: Array<{ lx: number; ly: number; lz: number; sx: number; sy: number; sz: number; rotY: number }> = [];
  const rockTarget = isSoftwareGl ? 92 : 170;
  for (let k = 0; k < 640 && rockSpots.length < rockTarget; k++) {
    const hA = Math.sin(k * 31.41 + 9.21) * 35758.5453;
    const hB = Math.cos(k * 52.17 + 3.17) * 19634.6345;
    const u = hA - Math.floor(hA);
    const v = hB - Math.floor(hB);
    const lx = -195 + u * 545;
    const lz = (v * 2 - 1) * 195;
    const sdCont = signedDistToDragonRealmContinent(lx, lz);
    // Keep boulders strictly on the rolling interior plains (never on steep rim cliffs or chasm lips)
    if (sdCont > -10 || isNearFeature(lx, lz)) continue;
    // Never place boulders inside or near the East chasm pit / East Bridge deck
    if (lx > 82 && lx < 188) {
      continue;
    }
    const sampleGroundMin = Math.min(
      dragonRealmTerrainHeightAt(lx, lz),
      dragonRealmTerrainHeightAt(lx - 3.5, lz - 3.5),
      dragonRealmTerrainHeightAt(lx + 3.5, lz - 3.5),
      dragonRealmTerrainHeightAt(lx - 3.5, lz + 3.5),
      dragonRealmTerrainHeightAt(lx + 3.5, lz + 3.5)
    );
    const baseS = 1.2 + (k % 5) * 0.55;
    rockSpots.push({
      lx,
      ly: sampleGroundMin,
      lz,
      sx: baseS * (0.9 + u * 0.5),
      sy: baseS * (0.75 + v * 0.7),
      sz: baseS * (0.9 + (1 - u) * 0.5),
      rotY: u * Math.PI * 2,
    });
  }
  if (rockSpots.length > 0) {
    const rockInstGeo = new THREE.DodecahedronGeometry(1.0, 0);
    const scorchedRockMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
      metalness: 0.08,
    });
    disposableGeometries.push(rockInstGeo);
    disposableMaterials.push(scorchedRockMat);

    const rockInst = new THREE.InstancedMesh(rockInstGeo, scorchedRockMat, rockSpots.length);
    const rDummy = new THREE.Object3D();
    const rCol = new THREE.Color();
    for (let i = 0; i < rockSpots.length; i++) {
      const rk = rockSpots[i];
      rDummy.position.set(rk.lx, rk.ly - rk.sy * 0.18, rk.lz);
      rDummy.rotation.set(0.12 * (i % 3), rk.rotY, 0.1 * (i % 2));
      rDummy.scale.set(rk.sx, rk.sy, rk.sz);
      rDummy.updateMatrix();
      rockInst.setMatrixAt(i, rDummy.matrix);
      rCol.setHex(i % 3 === 0 ? 0x261d1b : i % 3 === 1 ? 0x1c1722 : 0x33211b);
      rockInst.setColorAt(i, rCol);
    }
    rockInst.instanceMatrix.needsUpdate = true;
    if (rockInst.instanceColor) rockInst.instanceColor.needsUpdate = true;
    sanctumDimensionGroup.add(rockInst);
  }

  // H. Player-Centered Floating Embers Particle Cloud inside the Dragon Realm (zero-GC buffer update)
  const realmEmberCount = isSoftwareGl ? 120 : 320;
  const realmEmberPos = new Float32Array(realmEmberCount * 3);
  const realmEmberSeed = new Float32Array(realmEmberCount * 2);
  for (let i = 0; i < realmEmberCount; i++) {
    const angle = ((i * 137.5) * Math.PI) / 180;
    const rad = 6 + ((i * 29) % 72);
    realmEmberPos[i * 3] = Math.cos(angle) * rad;
    realmEmberPos[i * 3 + 1] = -4 + ((i * 7) % 34);
    realmEmberPos[i * 3 + 2] = Math.sin(angle) * rad;
    realmEmberSeed[i * 2] = angle;
    realmEmberSeed[i * 2 + 1] = rad;
  }
  const realmEmberGeo = new THREE.BufferGeometry();
  realmEmberGeo.setAttribute('position', new THREE.BufferAttribute(realmEmberPos, 3));
  const realmEmberMat = new THREE.PointsMaterial({
    size: 0.52,
    map: glowSpriteTex,
    color: 0xfb923c,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  disposableGeometries.push(realmEmberGeo);
  disposableMaterials.push(realmEmberMat);
  const realmEmbers = new THREE.Points(realmEmberGeo, realmEmberMat);
  sanctumDimensionGroup.add(realmEmbers);

  // J. Pooled Realm PointLights (handled seamlessly by atmosphereRenderController)
  registerPortalLight(sanctumDimensionGroup, 0, DRAGON_REALM_ARRIVAL_DAIS.topLy + 6.5, DRAGON_REALM_ARRIVAL_DAIS.lz, 0x38bdf8, 6.2, 56, true);
  registerPortalLight(sanctumDimensionGroup, 0, 8.0, 75, 0xf97316, 5.4, 52, true);
  registerPortalLight(sanctumDimensionGroup, 0, 10.5, 0, 0xc084fc, 6.6, 68, true);
  registerPortalLight(
    sanctumDimensionGroup,
    DRAGON_REALM_WEST_DAIS.lx,
    DRAGON_REALM_WEST_DAIS.topLy + 9.5,
    DRAGON_REALM_WEST_DAIS.lz,
    0x38bdf8,
    7.2,
    78,
    true
  );
  registerPortalLight(
    sanctumDimensionGroup,
    DRAGON_REALM_EAST_BRIDGE.startLx * 0.5 + DRAGON_REALM_EAST_BRIDGE.endLx * 0.5,
    DRAGON_REALM_EAST_BRIDGE.deckLy + 6.5,
    DRAGON_REALM_EAST_BRIDGE.lz,
    0x34d399,
    6.4,
    68,
    true
  );
  registerPortalLight(
    sanctumDimensionGroup,
    DRAGON_REALM_EAST_DAIS.lx,
    DRAGON_REALM_EAST_DAIS.topLy + 9.5,
    DRAGON_REALM_EAST_DAIS.lz,
    0x34d399,
    7.6,
    88,
    true
  );
  registerPortalLight(
    sanctumDimensionGroup,
    DRAGON_REALM_NORTH_THRONE.lx,
    DRAGON_REALM_NORTH_THRONE.topLy + 8.5,
    DRAGON_REALM_NORTH_THRONE.lz,
    0xf59e0b,
    6.8,
    64,
    true
  );
  for (let v = 0; v < DRAGON_REALM_LAVA_VENTS.length; v++) {
    const vent = DRAGON_REALM_LAVA_VENTS[v];
    const vy = dragonRealmTerrainHeightAt(vent.lx, vent.lz);
    registerPortalLight(sanctumDimensionGroup, vent.lx, vy + 4.5, vent.lz, 0xf97316, 5.8, 48, true);
  }

  // Keep the colossal 80m northern monument, crater bridges & waterfalls visible from afar (700m)
  distanceCulledObjects.push({
    obj: surfaceShrineGroup,
    cx: DRAGON_PORTAL_SHRINE_POS.x,
    cz: DRAGON_PORTAL_SHRINE_POS.z,
    radius: 215,
    maxDist: 700,
  });

  // =========================================================================
  // 3. PER-FRAME ANIMATION TICK
  // =========================================================================
  const updateDragonRealm = (
    elapsedTime: number,
    playerX: number,
    playerY: number,
    playerZ: number
  ) => {
    const inRealm = isInsideDragonRealm(playerX, playerZ, playerY);

    // Distance-cull + layer-isolate Surface Shrine
    if (inRealm) {
      surfaceShrineGroup.visible = false;
    } else {
      surfaceShrineGroup.visible = isWithinViewDistance(
        DRAGON_PORTAL_SHRINE_POS.x,
        DRAGON_PORTAL_SHRINE_POS.z,
        playerX,
        playerZ,
        215,
        700
      );
    }

    const portalActive = isSurfaceDragonPortalActive(getActiveWorldAnimals());
    surfacePortalRig.group.visible = portalActive;
    surfacePortalLight.userData.baseIntensity = portalActive ? 11.0 : 0;
    surfacePortalLight.intensity = portalActive ? 11.0 : 0;

    if (surfaceShrineGroup.visible) {
      if (portalActive) {
        updatePortalVortexRig(surfacePortalRig, elapsedTime);
      }
      glacialWaterfallMat.uniforms.uTime.value = elapsedTime;
      craterMistMat.uniforms.uTime.value = elapsedTime;
      for (let i = 0; i < surfaceCrystals.length; i++) {
        surfaceCrystals[i].rotation.y = elapsedTime * 0.9 + i * 0.6;
      }
      for (let i = 0; i < surfaceFlames.length; i++) {
        const pulse = 0.88 + Math.sin(elapsedTime * 7.5 + i * 1.9) * 0.16;
        surfaceFlames[i].scale.set(1.0, pulse, 1.0);
        surfaceFlames[i].rotation.y = elapsedTime * 1.8 + i;
      }
    }

    // Isolate the Other World entirely when player is on the surface
    sanctumDimensionGroup.visible = inRealm;
    if (!inRealm) {
      return;
    }

    // Keep sky dome, void sea, and ember cloud centered near the player across the huge 235m continent
    const pLx = playerX - DRAGON_REALM_ORIGIN.x;
    const pLz = playerZ - DRAGON_REALM_ORIGIN.z;
    skyDomeMesh.position.set(pLx, 12, pLz);
    voidSeaMesh.position.set(pLx, -26, pLz);
    realmEmbers.position.set(pLx, Math.max(0, playerY - DRAGON_REALM_ORIGIN.y - 4), pLz);

    realmTerrainShaderUniforms.uTime.value = elapsedTime;
    skyDomeMat.uniforms.uTime.value = elapsedTime;
    voidSeaMat.uniforms.uTime.value = elapsedTime;
    updatePortalVortexRig(returnPortalRig, elapsedTime);

    for (let i = 0; i < surfaceCrystals.length; i++) {
      const cr = surfaceCrystals[i];
      cr.rotation.y = elapsedTime * 0.9 + i * 0.6;
    }
    astroOuterRing.rotation.y = elapsedTime * 0.42;
    astroOuterRing.rotation.x = Math.sin(elapsedTime * 0.35) * 0.35;
    astroInnerRing.rotation.x = elapsedTime * 0.68;
    astroInnerRing.rotation.z = elapsedTime * 0.25;
    throneCoreCrystal.rotation.y = -elapsedTime * 1.1;

    // Drift scorched embers upward around player
    const posAttr = realmEmbers.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    for (let i = 0; i < realmEmberCount; i++) {
      let y = arr[i * 3 + 1] + 0.022;
      if (y > 30) y = -4;
      arr[i * 3 + 1] = y;
      const baseAngle = realmEmberSeed[i * 2] + elapsedTime * 0.05;
      const rad = realmEmberSeed[i * 2 + 1];
      arr[i * 3] = Math.cos(baseAngle) * rad;
      arr[i * 3 + 2] = Math.sin(baseAngle) * rad;
    }
    posAttr.needsUpdate = true;
  };

  return {
    surfaceShrineGroup,
    dragonRealmGroup: sanctumDimensionGroup,
    updateDragonRealm,
  };
}
// #endregion
