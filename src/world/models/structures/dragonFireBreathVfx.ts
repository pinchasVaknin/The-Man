// ============================================================================
// MODULE: World / Models / Structures / Dragon Fire Breath VFX
// DESIGN: Reusable volumetric fire plume (SRP), modelled on the proven forest dragon breath:
//         three nested additive cones for the plume, a mouth orb at the jaws, a stream of
//         hurtling fireballs, and an optional point light. Built once per dragon and driven
//         by `update`; it owns nothing about who is breathing or why.
// SUMMARY: Builds a fire-breath plume that points along local +Z, animates its flicker,
//          swirl and fireball stream, and hands its geometries and materials to the caller
//          so the scene's existing disposal lists stay the single owner.
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import * as THREE from 'three';
// #endregion

// ======================== CONTRACTS ======================== \\
// #region Contracts
export interface IDragonFireBreathVfxOptions {
  /** World length of the plume, in metres. The cone set is scaled to it. */
  readonly length: number;
  /** Radius of the outermost cone at its far end, in metres. */
  readonly spread: number;
  /** Hurtling fireballs in the stream. Zero is valid for a low-cost plume. */
  readonly fireballCount?: number;
  /** Adds a flickering point light at the jaws. Skip it on a software renderer. */
  readonly withLight?: boolean;
}

export interface IDragonFireBreathVfx {
  /** Plume root, pointing along local +Z. Parent it to the jaws and aim the parent. */
  readonly group: THREE.Group;
  /** Shows or hides the whole plume, light included. */
  readonly setVisible: (visible: boolean) => void;
  /**
   * Advances flicker, swirl and the fireball stream. Call only while visible.
   * @param reachScale Fraction of the full length to draw, 0..1. Pass the distance to
   *        whatever the fire is hitting so the plume stops there instead of running
   *        straight through it, which at point-blank range means through the camera.
   */
  readonly update: (elapsedTime: number, reachScale?: number) => void;
  /** Geometries the caller must dispose with the rest of the scene. */
  readonly geometries: readonly THREE.BufferGeometry[];
  /** Materials the caller must dispose with the rest of the scene. */
  readonly materials: readonly THREE.Material[];
  /** The point light, when one was built, so the caller can register it for quality control. */
  readonly light: THREE.PointLight | null;
}

/** Cone proportions relative to `length` and `spread`, innermost first. */
const CONE_LAYERS: ReadonlyArray<{
  readonly lengthFactor: number;
  readonly radiusFactor: number;
  readonly color: number;
  readonly opacity: number;
  readonly segments: number;
}> = [
  { lengthFactor: 0.70, radiusFactor: 0.35, color: 0xfff7cc, opacity: 0.94, segments: 14 },
  { lengthFactor: 0.86, radiusFactor: 0.67, color: 0xff7711, opacity: 0.82, segments: 16 },
  { lengthFactor: 1.00, radiusFactor: 1.00, color: 0xd9260f, opacity: 0.64, segments: 16 },
];

const DEFAULT_FIREBALL_COUNT = 16;

/** Shortest the plume is ever drawn, so a muzzle flare survives even at touching range. */
const MIN_REACH_SCALE = 0.22;
// #endregion

// ======================== CONSTRUCTION & ANIMATION ======================== \\
// #region Construction & Animation

/** Summary: An additive, depth-write-free material for a plume layer. */
function createPlumeMaterial(color: number, opacity: number): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

/**
 * Summary: Builds a dragon fire-breath plume aimed along local +Z.
 * Design: Every cone is translated so its apex sits at the origin (the jaws) and its base
 *         sits forward, which lets the caller aim the whole plume by rotating the parent.
 * @param options Plume length and spread in metres, fireball count, and whether to light it.
 * @returns The plume handle, including the resources the caller must dispose.
 */
export function createDragonFireBreathVfx(
  options: IDragonFireBreathVfxOptions
): IDragonFireBreathVfx {
  const { length, spread } = options;
  const fireballCount = options.fireballCount ?? DEFAULT_FIREBALL_COUNT;

  const group = new THREE.Group();
  group.name = 'dragon-fire-breath';
  group.visible = false;

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const coneMeshes: THREE.Mesh[] = [];

  for (const layer of CONE_LAYERS) {
    const coneLength = length * layer.lengthFactor;
    const geometry = new THREE.ConeGeometry(
      spread * layer.radiusFactor,
      coneLength,
      layer.segments,
      1,
      true
    );
    geometry.rotateX(Math.PI / 2);
    geometry.translate(0, 0, coneLength * 0.5);
    const material = createPlumeMaterial(layer.color, layer.opacity);
    geometries.push(geometry);
    materials.push(material);
    const mesh = new THREE.Mesh(geometry, material);
    coneMeshes.push(mesh);
    group.add(mesh);
  }

  const coreMaterial = materials[0];
  const midMaterial = materials[1];

  const mouthOrbGeometry = new THREE.SphereGeometry(spread * 0.31, 12, 12);
  geometries.push(mouthOrbGeometry);
  group.add(new THREE.Mesh(mouthOrbGeometry, coreMaterial));

  const emberMaterial = new THREE.MeshStandardMaterial({
    color: 0xffaa22,
    emissive: 0xff4500,
    emissiveIntensity: 2.6,
    roughness: 0.2,
  });
  materials.push(emberMaterial);

  const fireballs: THREE.Mesh[] = [];
  if (fireballCount > 0) {
    const fireballGeometry = new THREE.IcosahedronGeometry(spread * 0.21, 1);
    geometries.push(fireballGeometry);
    for (let i = 0; i < fireballCount; i++) {
      const material = i % 3 === 0 ? coreMaterial : i % 2 === 0 ? midMaterial : emberMaterial;
      const fireball = new THREE.Mesh(fireballGeometry, material);
      fireballs.push(fireball);
      group.add(fireball);
    }
  }

  let light: THREE.PointLight | null = null;
  if (options.withLight === true) {
    light = new THREE.PointLight(0xff5500, 0, length * 2.4, 1.5);
    light.visible = false;
    light.position.set(0, 0, length * 0.3);
    group.add(light);
  }

  const setVisible = (visible: boolean): void => {
    group.visible = visible;
    if (light !== null) {
      light.visible = visible;
      if (!visible) light.intensity = 0;
    }
  };

  const update = (elapsedTime: number, reachScale = 1): void => {
    const reach = Math.max(MIN_REACH_SCALE, Math.min(1, reachScale));
    // Only Z is scaled: the cones run along Z with their radii in XY, so this shortens the
    // jet without pinching it, and the fireball stream travels the shorter distance with it.
    group.scale.set(1, 1, reach);

    const flicker = 0.88 + Math.sin(elapsedTime * 28.0) * 0.16;
    coneMeshes[0].scale.set(flicker, flicker, 0.92 + Math.cos(elapsedTime * 22.0) * 0.12);
    coneMeshes[1].scale.set(
      1.0 + Math.cos(elapsedTime * 24.0) * 0.18,
      1.0 + Math.sin(elapsedTime * 20.0) * 0.18,
      1.0 + Math.sin(elapsedTime * 18.0) * 0.14
    );
    coneMeshes[2].scale.set(
      1.05 + Math.sin(elapsedTime * 19.0) * 0.22,
      1.05 + Math.cos(elapsedTime * 17.0) * 0.22,
      1.0 + Math.cos(elapsedTime * 15.0) * 0.16
    );

    for (let i = 0; i < fireballs.length; i++) {
      const fireball = fireballs[i];
      // Each ball runs the length of the plume on its own offset, so the stream never gaps.
      const progress = (elapsedTime * 2.8 + i / fireballs.length) % 1.0;
      const swirlAngle = elapsedTime * 9.0 + i * 1.35;
      const swirlRadius = progress * spread * 0.6;
      fireball.position.set(
        Math.cos(swirlAngle) * swirlRadius,
        Math.sin(swirlAngle) * swirlRadius - progress * progress * (length * 0.055),
        length * 0.05 + progress * length * 0.95
      );
      fireball.scale.setScalar((0.45 + progress * 1.55) * (1.0 - progress * 0.35));
      fireball.rotation.set(elapsedTime * 6.0 + i, elapsedTime * 8.0, i);
    }

    if (light !== null) {
      light.intensity = 5.8 + Math.sin(elapsedTime * 30.0) * 1.8;
    }
  };

  return { group, setVisible, update, geometries, materials, light };
}
// #endregion
