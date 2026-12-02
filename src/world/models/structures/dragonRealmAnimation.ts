// ============================================================================
// MODULE: World / Models / Structures / Dragon Realm Animation
// DESIGN: AnimationMixer playback wrapper plus the pure AI-state -> clip mapping
//         for the rigged Dragon Realm guardians (SRP, split from asset loading)
// SUMMARY: Wraps a guardian instance in a crossfading clip player and resolves which
//          baked clip a guardian should be running from its AI state and ground speed.
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import * as THREE from 'three';
// #endregion

// ======================== CONTRACTS ======================== \\
// #region Contracts

/**
 * Clip names baked into skeleton-dragon.glb. The GLB ships twelve; the Dragon Realm AI never
 * takes a guardian airborne, so the four flight clips stay registered but unmapped.
 */
export const SKELETON_DRAGON_CLIP_NAMES = {
  idlePrimary: 'idle_1',
  idleVariant: 'idle_2',
  walk: 'walk',
  run: 'run',
  roar: 'roar',
} as const;

/**
 * One-shot melee and breath clips, cycled per attack so a long fight does not replay a single
 * strike. `fire_breath` leads the cycle because the breath cone VFX is keyed to it.
 */
export const SKELETON_DRAGON_ATTACK_CYCLE: readonly string[] = [
  'fire_breath',
  'attack_claw',
  'attack_ground_slam',
];

/** Clips the guardian plays while it is off the ground. */
export const SKELETON_DRAGON_FLIGHT_CLIP_NAMES = {
  takeoff: 'takeoff',
  hover: 'fly_loop',
  land: 'land',
  airBreath: 'fire_breath_air',
} as const;

/** Ground speed, in world units per second, at or above which a guardian runs. */
export const REALM_DRAGON_RUN_SPEED = 4.0;

/** Ground speed, in world units per second, at or above which a guardian walks. */
export const REALM_DRAGON_WALK_SPEED = 0.5;

export interface IRealmDragonClipRequest {
  readonly clipName: string;
  /** False for the one-shot attack clips, which hold their last frame until the state changes. */
  readonly loop: boolean;
  /** Playback rate. Above 1 for clips longer than the AI state that triggers them. */
  readonly timeScale: number;
}

/**
 * The realm AI holds 'attacking' for roughly 2.67 seconds. `fire_breath` is baked at 4.0 seconds,
 * so compressing it by 1.5x lands the entire breath inside the bout while keeping the head-lowering
 * timing intact. Takeoff and landing (2.333s baked) are also briskly paced so flight transitions
 * feel snappy rather than sluggish.
 */
export const DRAGON_BREATH_CLIP_TIME_SCALE = 1.5;
export const DRAGON_TAKEOFF_CLIP_TIME_SCALE = 1.85;
export const DRAGON_LAND_CLIP_TIME_SCALE = 1.9;

/**
 * Normalized clip-time windows `[start, end]` where the dragon's head is actually lowered/aimed
 * and jaws are open, omitting the deep-inhale wind-up where the head rears backward.
 */
export const DRAGON_GROUND_BREATH_ACTIVE_WINDOW: readonly [number, number] = [0.36, 0.88];
export const DRAGON_AIR_BREATH_ACTIVE_WINDOW: readonly [number, number] = [0.28, 0.82];

export interface IRealmDragonAnimationInput {
  /** `ISmallAnimalState.aiBehavior`, or 'grazing' when the AI has not set one. */
  readonly aiState: string;
  /**
   * `ISmallAnimalState.realmFlightPhase`, or 'grounded'. Typed as a plain string for the same
   * reason as `aiState`: the model layer reads the simulation's vocabulary without depending
   * on the systems module that owns it.
   */
  readonly flightPhase?: string;
  /** Horizontal speed in world units per second. */
  readonly speed: number;
  /** Monotonic counter advanced once per completed attack clip. */
  readonly attackIndex: number;
  /** Monotonic counter advanced once per completed idle cycle. */
  readonly idleIndex: number;
}

export interface IRealmDragonClipOptions {
  readonly loop?: boolean;
  readonly fadeSeconds?: number;
  readonly timeScale?: number;
}

export interface IRealmDragonAnimator {
  readonly clipNames: readonly string[];
  /** Crossfades to `clipName`. A no-op when that clip is already active, so it is frame-safe. */
  readonly play: (clipName: string, options?: IRealmDragonClipOptions) => void;
  /** True once a non-looping active clip has reached its final frame. */
  readonly isActiveClipFinished: () => boolean;
  readonly activeClipName: () => string | null;
  /** Normalized `[0, 1]` progress through the active clip, or `null` when idle. */
  readonly activeClipNormalizedTime: () => number | null;
  readonly update: (dt: number) => void;
  /** Releases the mixer's cached bindings; the instance's meshes are disposed by their owner. */
  readonly dispose: () => void;
}

/** Default crossfade between guardian clips, in seconds. */
const DEFAULT_FADE_SECONDS = 0.28;

/** Guards against a zero-length clip reporting itself as perpetually finished. */
const MIN_CLIP_DURATION = 1e-4;
// #endregion

// ======================== AI STATE MAPPING ======================== \\
// #region AI State Mapping

/**
 * Summary: Picks the clip a skeleton dragon should be playing for one frame of AI state.
 * Design: Pure so the mapping is unit-testable without a WebGL context. Speed wins over the
 *         slower AI states, which keeps a guardian from sliding along in an idle pose when the
 *         steering pushes it faster than its nominal behaviour implies.
 * @param input Current AI state, ground speed and the attack/idle cycle counters.
 * @returns The clip name to play and whether it should loop.
 */
export function resolveSkeletonDragonClip(
  input: IRealmDragonAnimationInput
): IRealmDragonClipRequest {
  const { aiState, speed, attackIndex, idleIndex } = input;
  const flightPhase = input.flightPhase ?? 'grounded';

  // Off the ground, the flight clips own the body outright: a walk cycle under a hovering
  // dragon reads as running on air, and the ground attacks plant feet that are not there.
  if (flightPhase === 'takeoff') {
    return {
      clipName: SKELETON_DRAGON_FLIGHT_CLIP_NAMES.takeoff,
      loop: false,
      timeScale: DRAGON_TAKEOFF_CLIP_TIME_SCALE,
    };
  }
  if (flightPhase === 'landing') {
    return {
      clipName: SKELETON_DRAGON_FLIGHT_CLIP_NAMES.land,
      loop: false,
      timeScale: DRAGON_LAND_CLIP_TIME_SCALE,
    };
  }
  if (flightPhase === 'airborne') {
    return aiState === 'attacking'
      ? { clipName: SKELETON_DRAGON_FLIGHT_CLIP_NAMES.airBreath, loop: false, timeScale: 1 }
      : { clipName: SKELETON_DRAGON_FLIGHT_CLIP_NAMES.hover, loop: true, timeScale: 1 };
  }

  if (aiState === 'attacking') {
    const cycle = SKELETON_DRAGON_ATTACK_CYCLE;
    const slot = ((attackIndex % cycle.length) + cycle.length) % cycle.length;
    const clipName = cycle[slot];
    return {
      clipName,
      loop: false,
      timeScale: clipEmitsDragonBreath(clipName) ? DRAGON_BREATH_CLIP_TIME_SCALE : 1,
    };
  }

  if (aiState === 'roaring') {
    return { clipName: SKELETON_DRAGON_CLIP_NAMES.roar, loop: true, timeScale: 1 };
  }

  if (speed >= REALM_DRAGON_RUN_SPEED || aiState === 'charging') {
    return { clipName: SKELETON_DRAGON_CLIP_NAMES.run, loop: true, timeScale: 1 };
  }

  if (speed >= REALM_DRAGON_WALK_SPEED || aiState === 'stalking') {
    return { clipName: SKELETON_DRAGON_CLIP_NAMES.walk, loop: true, timeScale: 1 };
  }

  const useVariant = (((idleIndex % 2) + 2) % 2) === 1;
  return {
    clipName: useVariant
      ? SKELETON_DRAGON_CLIP_NAMES.idleVariant
      : SKELETON_DRAGON_CLIP_NAMES.idlePrimary,
    loop: true,
    timeScale: 1,
  };
}

/**
 * Summary: Reports whether the breath cone VFX should be lit for the given clip and progress.
 * Design: `fire_breath` begins with the dragon rearing its head back for a deep inhale before
 *         plunging its head forward/downward; gating on `normalizedTime` keeps fire suppressed
 *         until the jaws actually drop and open.
 */
export function clipEmitsDragonBreath(
  clipName: string | null,
  normalizedTime?: number
): boolean {
  if (clipName === 'fire_breath') {
    return normalizedTime === undefined
      ? true
      : normalizedTime >= DRAGON_GROUND_BREATH_ACTIVE_WINDOW[0] &&
          normalizedTime <= DRAGON_GROUND_BREATH_ACTIVE_WINDOW[1];
  }
  if (clipName === 'fire_breath_air') {
    return normalizedTime === undefined
      ? true
      : normalizedTime >= DRAGON_AIR_BREATH_ACTIVE_WINDOW[0] &&
          normalizedTime <= DRAGON_AIR_BREATH_ACTIVE_WINDOW[1];
  }
  return false;
}
// #endregion

// ======================== ANIMATOR ======================== \\
// #region Animator

/**
 * Summary: Builds a crossfading clip player over a guardian instance's cloned skeleton.
 * Design: Owns one AnimationMixer rooted at the instance, and one lazily created AnimationAction
 *         per clip. `play` is idempotent per clip so callers may invoke it every frame.
 * @param instanceRoot Group returned by `createDragonRealmModelInstance`.
 * @param clips Clips carried by the loaded asset.
 * @returns An animator, or null when the asset has no clips.
 */
export function createRealmDragonAnimator(
  instanceRoot: THREE.Object3D,
  clips: readonly THREE.AnimationClip[]
): IRealmDragonAnimator | null {
  if (clips.length === 0) return null;

  const mixer = new THREE.AnimationMixer(instanceRoot);
  const byName = new Map<string, THREE.AnimationClip>();
  for (const clip of clips) {
    byName.set(clip.name, clip);
  }

  let activeAction: THREE.AnimationAction | null = null;
  let activeName: string | null = null;

  const play = (clipName: string, options: IRealmDragonClipOptions = {}): void => {
    if (clipName === activeName) return;

    const clip = byName.get(clipName);
    if (clip === undefined) return;

    const loop = options.loop ?? true;
    const fade = options.fadeSeconds ?? DEFAULT_FADE_SECONDS;

    const next = mixer.clipAction(clip);
    next.enabled = true;
    next.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
    next.clampWhenFinished = !loop;
    next.timeScale = options.timeScale ?? 1;
    next.reset();

    if (activeAction !== null) {
      next.crossFadeFrom(activeAction, fade, false);
    } else {
      next.fadeIn(fade);
    }
    next.play();

    activeAction = next;
    activeName = clipName;
  };

  const isActiveClipFinished = (): boolean => {
    if (activeAction === null) return false;
    const duration = activeAction.getClip().duration;
    if (duration <= MIN_CLIP_DURATION) return true;
    return !activeAction.isRunning() || activeAction.time >= duration - MIN_CLIP_DURATION;
  };

  const activeClipNormalizedTime = (): number | null => {
    if (activeAction === null) return null;
    const duration = activeAction.getClip().duration;
    if (duration <= MIN_CLIP_DURATION) return 1;
    return Math.max(0, Math.min(1, activeAction.time / duration));
  };

  return {
    clipNames: [...byName.keys()],
    play,
    isActiveClipFinished,
    activeClipName: () => activeName,
    activeClipNormalizedTime,
    update: (dt: number) => {
      if (dt > 0) mixer.update(dt);
    },
    dispose: () => {
      mixer.stopAllAction();
      mixer.uncacheRoot(instanceRoot);
      activeAction = null;
      activeName = null;
    },
  };
}
// #endregion
