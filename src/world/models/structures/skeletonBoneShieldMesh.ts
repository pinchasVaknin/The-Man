// ============================================================================
// MODULE: World / Models / Structures / Skeleton Bone Shield Mesh
// DESIGN: Composite procedural Three.js geometry & materials for the Skeleton
//         Dragon's Gothic Bone Ribcage Dome, Stacked-Vertebrae Bone Spires,
//         Cracked Crimson Floor Fissures, and Undulating Red Energy Tethers (SRP)
// SUMMARY: Pre-allocates reusable GPU-friendly merged BufferGeometries and shared
//          materials with zero per-frame allocations for both Minor (4-spire)
//          and Enlarged Major (7-spire) Bone Shield phases.
// ============================================================================

// ======================== IMPORTS & CONTRACTS ======================== \\
// #region Imports & Contracts
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  SKELETON_DRAGON_PILLAR_COUNT,
  SKELETON_DRAGON_SHIELD_RADIUS,
} from '../../systems/skeletonDragonShield';

export interface ISkeletonBoneDomeRig {
  readonly group: THREE.Group;
  readonly auraDome: THREE.Mesh;
  readonly groundCrackDisc: THREE.Mesh;
  readonly runeRing: THREE.Mesh;
  readonly coreVeins: THREE.Mesh;
  readonly boneRibcage: THREE.Mesh;
}

export interface ISkeletonBoneSpireRig {
  readonly root: THREE.Group;
  readonly eruptGroup: THREE.Group;
  readonly groundCrack: THREE.Mesh;
  readonly marrowCore: THREE.Mesh;
  readonly marrowMat: THREE.MeshStandardMaterial;
  readonly crownOrb: THREE.Mesh;
  readonly crownOrbMat: THREE.MeshBasicMaterial;
  readonly crownHalo: THREE.Mesh;
  readonly beam: THREE.Mesh;
  readonly beamMat: THREE.MeshBasicMaterial;
}

export interface ISkeletonBoneShieldVisualResources {
  readonly geometries: THREE.BufferGeometry[];
  readonly materials: THREE.Material[];
  readonly textures: THREE.Texture[];
}
// #endregion

// ======================== HELPERS ======================== \\
// #region Helpers
function preparePartForMerge(raw: THREE.BufferGeometry): THREE.BufferGeometry {
  const nonIndexed = raw.index ? raw.toNonIndexed() : raw;
  if (nonIndexed !== raw) {
    raw.dispose();
  }
  if (nonIndexed.getAttribute('uv')) {
    nonIndexed.deleteAttribute('uv');
  }
  if (!nonIndexed.getAttribute('normal')) {
    nonIndexed.computeVertexNormals();
  }
  return nonIndexed;
}

function mergePartsCleanly(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const normalized = parts.map(preparePartForMerge);
  const merged = mergeGeometries(normalized, false);
  for (let i = 0; i < normalized.length; i++) {
    normalized[i].dispose();
  }
  if (!merged) {
    return new THREE.BoxGeometry(0.1, 0.1, 0.1);
  }
  merged.computeBoundingSphere();
  return merged;
}

/**
 * Summary: Generates a procedural radial magma-crack CanvasTexture for the ground fissures.
 * Guarded for headless Node test environments where document is unavailable.
 */
function createCrimsonCrackTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, size, size);
  const cx = size * 0.5;
  const cy = size * 0.5;

  const ringGrad = ctx.createRadialGradient(cx, cy, size * 0.08, cx, cy, size * 0.49);
  ringGrad.addColorStop(0.0, 'rgba(185, 28, 28, 0.14)');
  ringGrad.addColorStop(0.56, 'rgba(239, 68, 68, 0.44)');
  ringGrad.addColorStop(0.78, 'rgba(249, 115, 22, 0.25)');
  ringGrad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = ringGrad;
  ctx.fillRect(0, 0, size, size);

  const fissureCount = 26;
  for (let i = 0; i < fissureCount; i++) {
    const baseAngle = (i / fissureCount) * Math.PI * 2;
    let x = cx + Math.cos(baseAngle) * (size * 0.09);
    let y = cy + Math.sin(baseAngle) * (size * 0.09);
    ctx.beginPath();
    ctx.moveTo(x, y);
    const steps = 6;
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const jitter = Math.sin(i * 7.3 + s * 4.1) * 0.24;
      const r = size * (0.09 + t * 0.38);
      x = cx + Math.cos(baseAngle + jitter) * r;
      y = cy + Math.sin(baseAngle + jitter) * r;
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 76, 48, 0.94)' : 'rgba(220, 38, 38, 0.78)';
    ctx.lineWidth = i % 3 === 0 ? 3.2 : 1.9;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 215, 185, 0.72)';
    ctx.lineWidth = 0.85;
    ctx.stroke();
  }

  for (const ringRatio of [0.27, 0.36, 0.43]) {
    ctx.beginPath();
    for (let k = 0; k <= 48; k++) {
      const a = (k / 48) * Math.PI * 2;
      const r = size * ringRatio + Math.sin(k * 3.7 + ringRatio * 20) * 4.2;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.strokeStyle = 'rgba(255, 68, 44, 0.74)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
// #endregion

// ======================== GOTHIC BONE DOME BUILDER ======================== \\
// #region Gothic Bone Dome Builder
/**
 * Summary: Builds the towering curved skeletal ribcage dome, glowing inner crimson
 *          veins, interlocking bone lattice struts, foreground claws, and cracked floor ring.
 */
export function createSkeletonBoneDomeRig(
  resources: ISkeletonBoneShieldVisualResources
): ISkeletonBoneDomeRig {
  const R = SKELETON_DRAGON_SHIELD_RADIUS;
  const group = new THREE.Group();
  group.visible = false;

  const crackTex = createCrimsonCrackTexture();
  if (crackTex) resources.textures.push(crackTex);

  // 1. Ground cracked-crimson fissure aura disc
  const crackDiscGeo = new THREE.CircleGeometry(R * 1.52, 40);
  crackDiscGeo.rotateX(-Math.PI * 0.5);
  const crackDiscMat = new THREE.MeshBasicMaterial({
    color: 0xff3b2f,
    map: crackTex ?? undefined,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const groundCrackDisc = new THREE.Mesh(crackDiscGeo, crackDiscMat);
  groundCrackDisc.position.y = 0.06;
  group.add(groundCrackDisc);

  // 2. Charred obsidian & glowing red caldera ring around dome base
  const runeRingGeo = new THREE.TorusGeometry(R * 0.98, 0.24, 8, 40);
  runeRingGeo.rotateX(Math.PI * 0.5);
  const runeRingMat = new THREE.MeshStandardMaterial({
    color: 0x1a1216,
    emissive: 0xe11d48,
    emissiveIntensity: 1.45,
    roughness: 0.6,
    metalness: 0.2,
  });
  const runeRing = new THREE.Mesh(runeRingGeo, runeRingMat);
  runeRing.position.y = 0.1;
  group.add(runeRing);

  // 3. Soft translucent crimson inner dome shell (keeps roaring dragon clearly framed inside)
  const auraDomeGeo = new THREE.SphereGeometry(R * 0.94, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.52);
  const auraDomeMat = new THREE.MeshBasicMaterial({
    color: 0xdc2626,
    transparent: true,
    opacity: 0.11,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const auraDome = new THREE.Mesh(auraDomeGeo, auraDomeMat);
  auraDome.scale.set(1, 1.18, 1);
  group.add(auraDome);

  // 4. Merged Tall Gothic Ribcage Dome (14 primary rib arches arching OVER the boss's wings & crown)
  const boneParts: THREE.BufferGeometry[] = [];
  const veinParts: THREE.BufferGeometry[] = [];
  const ribCount = 14;
  const ribAngles: number[] = [];

  for (let i = 0; i < ribCount; i++) {
    // Open a clean cathedral viewing arch along +Z (angle = Math.PI/2) so the boss silhouette shines
    let ang = (i / ribCount) * Math.PI * 2;
    const frontDelta = Math.atan2(Math.sin(ang - Math.PI * 0.5), Math.cos(ang - Math.PI * 0.5));
    if (Math.abs(frontDelta) < 0.44) {
      ang += Math.sign(frontDelta || 1) * 0.18;
    }
    ribAngles.push(ang);

    const cosA = Math.cos(ang);
    const sinA = Math.sin(ang);
    const twist = (i % 2 === 0 ? 1 : -1) * 0.12;
    const tx = -sinA * twist;
    const tz = cosA * twist;
    const heightScale = i % 2 === 0 ? 1.0 : 0.95;

    const ribCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cosA * (R * 0.98), -0.25, sinA * (R * 0.98)),
      new THREE.Vector3(cosA * (R * 1.1) + tx, 2.15 * heightScale, sinA * (R * 1.1) + tz),
      new THREE.Vector3(cosA * (R * 0.96) + tx * 1.4, 4.7 * heightScale, sinA * (R * 0.96) + tz * 1.4),
      new THREE.Vector3(cosA * (R * 0.62) + tx * 0.8, 6.9 * heightScale, sinA * (R * 0.62) + tz * 0.8),
      new THREE.Vector3(cosA * (R * 0.24), 7.95 * heightScale, sinA * (R * 0.24)),
    ]);
    boneParts.push(new THREE.TubeGeometry(ribCurve, 15, i % 2 === 0 ? 0.3 : 0.23, 6, false));

    // Inner glowing crimson fracture vein tracing inside face of each rib
    const veinCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cosA * (R * 0.92), 0.05, sinA * (R * 0.92)),
      new THREE.Vector3(cosA * (R * 1.02) + tx, 2.15 * heightScale, sinA * (R * 1.02) + tz),
      new THREE.Vector3(cosA * (R * 0.88) + tx * 1.3, 4.65 * heightScale, sinA * (R * 0.88) + tz * 1.3),
      new THREE.Vector3(cosA * (R * 0.55) + tx * 0.7, 6.7 * heightScale, sinA * (R * 0.55) + tz * 0.7),
      new THREE.Vector3(cosA * (R * 0.22), 7.65 * heightScale, sinA * (R * 0.22)),
    ]);
    veinParts.push(new THREE.TubeGeometry(veinCurve, 10, 0.1, 5, false));

    // Sharp jagged bone talons / spurs sprouting along the ribs
    for (const spurT of [0.22, 0.5, 0.76]) {
      const pt = ribCurve.getPoint(spurT);
      const thornGeo = new THREE.ConeGeometry(0.19, 1.2 + spurT * 0.5, 5);
      thornGeo.translate(0, 0.58, 0);
      thornGeo.rotateX(0.42);
      thornGeo.rotateY(-ang + Math.PI * 0.5);
      thornGeo.translate(pt.x, pt.y, pt.z);
      boneParts.push(thornGeo);
    }

    // Foreground perimeter upward bone claws
    const clawGeo = new THREE.ConeGeometry(0.32, 2.65 + (i % 3) * 0.35, 6);
    clawGeo.translate(0, 1.28, 0);
    clawGeo.rotateX(-0.26);
    clawGeo.rotateY(-ang + Math.PI * 0.5);
    clawGeo.translate(cosA * (R * 1.06), -0.05, sinA * (R * 1.06));
    boneParts.push(clawGeo);
  }

  // Interlocking skeletal cross-bridges linking adjacent ribs
  for (let i = 0; i < ribCount; i++) {
    const a1 = ribAngles[i];
    const a2 = ribAngles[(i + 1) % ribCount];
    const midA = Math.atan2(Math.sin(a1) + Math.sin(a2), Math.cos(a1) + Math.cos(a2));
    const frontCheck = Math.atan2(Math.sin(midA - Math.PI * 0.5), Math.cos(midA - Math.PI * 0.5));
    const isFrontWindow = Math.abs(frontCheck) < 0.44;

    const upperBrace = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a1) * (R * 0.64), 6.55, Math.sin(a1) * (R * 0.64)),
      new THREE.Vector3(Math.cos(midA) * (R * 0.54), isFrontWindow ? 7.85 : 6.95, Math.sin(midA) * (R * 0.54)),
      new THREE.Vector3(Math.cos(a2) * (R * 0.64), 6.55, Math.sin(a2) * (R * 0.64)),
    ]);
    boneParts.push(new THREE.TubeGeometry(upperBrace, 6, 0.17, 5, false));

    if (!isFrontWindow) {
      const lowerCross = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a1) * (R * 1.01), 1.65, Math.sin(a1) * (R * 1.01)),
        new THREE.Vector3(Math.cos(midA) * (R * 0.97), 2.85, Math.sin(midA) * (R * 0.97)),
        new THREE.Vector3(Math.cos(a2) * (R * 0.91), 4.05, Math.sin(a2) * (R * 0.91)),
      ]);
      boneParts.push(new THREE.TubeGeometry(lowerCross, 6, 0.16, 5, false));

      const lowerVein = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a1) * (R * 0.95), 1.65, Math.sin(a1) * (R * 0.95)),
        new THREE.Vector3(Math.cos(midA) * (R * 0.91), 2.8, Math.sin(midA) * (R * 0.91)),
        new THREE.Vector3(Math.cos(a2) * (R * 0.86), 4.0, Math.sin(a2) * (R * 0.86)),
      ]);
      veinParts.push(new THREE.TubeGeometry(lowerVein, 5, 0.07, 4, false));
    }
  }

  const ribcageGeo = mergePartsCleanly(boneParts);
  const ribcageMat = new THREE.MeshStandardMaterial({
    color: 0x9c8b7a,
    emissive: 0x360909,
    emissiveIntensity: 0.42,
    roughness: 0.86,
    metalness: 0.08,
    flatShading: true,
  });
  const boneRibcage = new THREE.Mesh(ribcageGeo, ribcageMat);
  group.add(boneRibcage);

  const coreVeinsGeo = mergePartsCleanly(veinParts);
  const coreVeinsMat = new THREE.MeshStandardMaterial({
    color: 0x450a0a,
    emissive: 0xff1f1f,
    emissiveIntensity: 2.0,
    roughness: 0.3,
  });
  const coreVeins = new THREE.Mesh(coreVeinsGeo, coreVeinsMat);
  group.add(coreVeins);

  resources.geometries.push(crackDiscGeo, runeRingGeo, auraDomeGeo, ribcageGeo, coreVeinsGeo);
  resources.materials.push(crackDiscMat, runeRingMat, auraDomeMat, ribcageMat, coreVeinsMat);

  return {
    group,
    auraDome,
    groundCrackDisc,
    runeRing,
    coreVeins,
    boneRibcage,
  };
}
// #endregion

// ======================== VERTEBRAE BONE SPIRE POOL ======================== \\
// #region Vertebrae Bone Spire Pool
function createSpireColumnBoneGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // 9 stacked slender bone vertebrae segments rising to y = 6.7m
  const vertebraCount = 9;
  for (let v = 0; v < vertebraCount; v++) {
    const t = v / (vertebraCount - 1);
    const y = 0.55 + t * 5.9;
    const discRadius = THREE.MathUtils.lerp(0.58, 0.36, t);

    const drum = new THREE.CylinderGeometry(discRadius * 1.12, discRadius * 0.82, 0.38, 7);
    drum.translate(0, y, 0);
    parts.push(drum);

    // 4 sharp lateral vertebral rib horns around each vertebra
    for (let s = 0; s < 4; s++) {
      const ang = (s / 4) * Math.PI * 2 + v * 0.45;
      const process = new THREE.ConeGeometry(0.14 * (1 - t * 0.25), 0.72 * (1 - t * 0.2), 5);
      process.translate(0, 0.35, 0);
      process.rotateX(0.95);
      process.rotateY(-ang + Math.PI * 0.5);
      process.translate(
        Math.cos(ang) * (discRadius * 0.76),
        y,
        Math.sin(ang) * (discRadius * 0.76)
      );
      parts.push(process);
    }
  }

  // 4 curved skeletal claws at the crown (y = 6.35..7.65m) cradling the fiery red spark
  for (let c = 0; c < 4; c++) {
    const ang = (c / 4) * Math.PI * 2 + Math.PI * 0.25;
    const cosA = Math.cos(ang);
    const sinA = Math.sin(ang);
    const clawCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cosA * 0.3, 6.2, sinA * 0.3),
      new THREE.Vector3(cosA * 0.56, 6.9, sinA * 0.56),
      new THREE.Vector3(cosA * 0.4, 7.45, sinA * 0.4),
      new THREE.Vector3(cosA * 0.2, 7.82, sinA * 0.2),
    ]);
    parts.push(new THREE.TubeGeometry(clawCurve, 7, 0.11, 5, false));
  }

  return mergePartsCleanly(parts);
}

function createUndulatingTetherGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const mainPoints: THREE.Vector3[] = [];
  const tendrilAPoints: THREE.Vector3[] = [];
  const tendrilBPoints: THREE.Vector3[] = [];
  const segs = 16;

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const sag = -Math.sin(t * Math.PI) * 0.085;
    const envelope = Math.sin(t * Math.PI);
    mainPoints.push(new THREE.Vector3(0, sag, t));
    tendrilAPoints.push(
      new THREE.Vector3(
        Math.sin(t * Math.PI * 3.0) * 0.14 * envelope,
        sag + Math.cos(t * Math.PI * 2.5) * 0.09 * envelope,
        t
      )
    );
    tendrilBPoints.push(
      new THREE.Vector3(
        -Math.sin(t * Math.PI * 3.0) * 0.14 * envelope,
        sag - Math.cos(t * Math.PI * 2.5) * 0.09 * envelope,
        t
      )
    );
  }

  parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(mainPoints), 16, 0.06, 5, false));
  parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tendrilAPoints), 16, 0.034, 4, false));
  parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tendrilBPoints), 16, 0.034, 4, false));

  return mergePartsCleanly(parts);
}

/**
 * Summary: Creates the pre-allocated pool of 7 towering vertebrae Bone Spires
 *          with crimson ground cracks, marrow cores, clawed orb crowns, and forked red tethers.
 */
export function createSkeletonBoneSpirePool(
  layerGroup: THREE.Group,
  resources: ISkeletonBoneShieldVisualResources
): ISkeletonBoneSpireRig[] {
  const crackTex = createCrimsonCrackTexture();
  if (crackTex) resources.textures.push(crackTex);

  const spireCrackGeo = new THREE.CircleGeometry(2.65, 24);
  spireCrackGeo.rotateX(-Math.PI * 0.5);

  const spireBaseGeo = new THREE.CylinderGeometry(0.84, 1.48, 0.65, 7);
  spireBaseGeo.translate(0, 0.25, 0);

  const spireMarrowGeo = new THREE.CylinderGeometry(0.17, 0.3, 6.6, 8);
  spireMarrowGeo.translate(0, 3.4, 0);

  const spireBoneColumnGeo = createSpireColumnBoneGeometry();

  const crownOrbGeo = new THREE.OctahedronGeometry(0.22, 0);
  const crownHaloGeo = new THREE.SphereGeometry(0.66, 12, 10);
  const spireBeamGeo = createUndulatingTetherGeometry();

  const spireCrackMat = new THREE.MeshBasicMaterial({
    color: 0xff3b2f,
    map: crackTex ?? undefined,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const spireBaseMat = new THREE.MeshStandardMaterial({
    color: 0x1a1318,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.45,
    roughness: 0.9,
  });

  const spireBoneMat = new THREE.MeshStandardMaterial({
    color: 0x9c8b7a,
    emissive: 0x3b0a0a,
    emissiveIntensity: 0.38,
    roughness: 0.86,
    flatShading: true,
  });

  const crownHaloMat = new THREE.MeshBasicMaterial({
    color: 0xff2222,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  resources.geometries.push(
    spireCrackGeo,
    spireBaseGeo,
    spireMarrowGeo,
    spireBoneColumnGeo,
    crownOrbGeo,
    crownHaloGeo,
    spireBeamGeo
  );
  resources.materials.push(spireCrackMat, spireBaseMat, spireBoneMat, crownHaloMat);

  const pool: ISkeletonBoneSpireRig[] = [];

  for (let p = 0; p < SKELETON_DRAGON_PILLAR_COUNT; p++) {
    const spireRoot = new THREE.Group();
    spireRoot.visible = false;

    const groundCrack = new THREE.Mesh(spireCrackGeo, spireCrackMat);
    groundCrack.position.y = 0.05;
    spireRoot.add(groundCrack);

    const eruptGroup = new THREE.Group();
    const baseRock = new THREE.Mesh(spireBaseGeo, spireBaseMat);

    const marrowMat = new THREE.MeshStandardMaterial({
      color: 0x7f1d1d,
      emissive: 0xff2222,
      emissiveIntensity: 2.1,
      roughness: 0.28,
    });
    const marrowCore = new THREE.Mesh(spireMarrowGeo, marrowMat);
    const vertebraeColumn = new THREE.Mesh(spireBoneColumnGeo, spireBoneMat);
    vertebraeColumn.rotation.y = p * 0.9;

    const crownOrbMat = new THREE.MeshBasicMaterial({
      color: 0xffb4a2,
      transparent: true,
      opacity: 0.98,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const crownOrb = new THREE.Mesh(crownOrbGeo, crownOrbMat);
    crownOrb.position.y = 6.95;

    const crownHalo = new THREE.Mesh(crownHaloGeo, crownHaloMat);
    crownHalo.position.y = 6.95;

    eruptGroup.add(baseRock, marrowCore, vertebraeColumn, crownOrb, crownHalo);
    spireRoot.add(eruptGroup);
    layerGroup.add(spireRoot);

    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xff3b2f,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(spireBeamGeo, beamMat);
    beam.visible = false;
    layerGroup.add(beam);

    resources.materials.push(marrowMat, crownOrbMat, beamMat);

    pool.push({
      root: spireRoot,
      eruptGroup,
      groundCrack,
      marrowCore,
      marrowMat,
      crownOrb,
      crownOrbMat,
      crownHalo,
      beam,
      beamMat,
    });
  }

  return pool;
}
// #endregion
