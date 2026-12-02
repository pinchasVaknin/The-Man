// ============================================================================
// MODULE: World / Systems / Skeleton Dragon Bone Shield
// DESIGN: Encapsulated state & pure rules for the Skeleton Dragon's ground Bone
//         Shield phase (Minor cooldown phase & 25%-threshold Enlarged Major phase)
//         and its destructible ground-erupted Bone Regen Spires (SRP)
// SUMMARY: Manages summoning 4 (Minor) or 7 (Enlarged Major) vertebrae bone spires
//          out of the earth, shielding the boss from direct attacks, locking boss
//          HP at each 25% threshold (75%, 50%, 25%) while the Enlarged Shield is
//          active, regenerating HP per unbroken spire, triggering its laughing
//          roar into idle loop, and shattering once all spires are broken.
// ============================================================================

// ======================== IMPORTS & CONSTANTS ======================== \\
// #region Imports & Contracts
import {
  DRAGON_REALM_ORIGIN,
  DRAGON_REALM_SKELETON_TERRITORY,
  dragonRealmWalkableHeightAt,
} from '../domain/landmarksRegistry';

export type BoneShieldTier = 'minor' | 'major';

export interface ISkeletonDragonBonePillar {
  readonly id: string;
  readonly index: number;
  x: number;
  y: number;
  z: number;
  hp: number;
  maxHp: number;
  broken: boolean;
  hitFlashTimer: number;
  riseProgress: number;
  collapseProgress: number;
}

export interface ISkeletonDragonShieldState {
  active: boolean;
  tier: BoneShieldTier;
  dragonId: number | null;
  pillars: ISkeletonDragonBonePillar[];
  cooldownTimer: number;
  roarTimer: number;
  elapsedShieldTime: number;
  lastElapsedTime: number;
  nextLaughAt: number;
  shieldExpandProgress: number;
  shatterFlashTimer: number;
  triggeredThresholds: number[];
  lockedThresholdRatio: number | null;
  lockedMinHp: number | null;
}

export interface IBonePillarDamageResult {
  readonly hit: true;
  readonly pillar: ISkeletonDragonBonePillar;
  readonly destroyed: boolean;
  readonly remainingCount: number;
  readonly shieldBroken: boolean;
  readonly brokenTier: BoneShieldTier;
}

export const SKELETON_DRAGON_SHIELD_RADIUS = 6.4;
export const SKELETON_DRAGON_MAJOR_SHIELD_RADIUS = 8.8;
export const SKELETON_DRAGON_MINOR_PILLAR_COUNT = 4;
export const SKELETON_DRAGON_MAJOR_PILLAR_COUNT = 7;
/** Pool capacity matching the maximum number of simultaneously active Bone Spires. */
export const SKELETON_DRAGON_PILLAR_COUNT = SKELETON_DRAGON_MAJOR_PILLAR_COUNT;
export const SKELETON_DRAGON_PILLAR_MAX_HP = 120;
export const SKELETON_DRAGON_PILLAR_HIT_RADIUS = 2.0;
export const SKELETON_DRAGON_PILLAR_HIT_HEIGHT = 7.4;
export const SKELETON_DRAGON_PILLAR_REGEN_PER_SEC = 16.0;
export const SKELETON_DRAGON_SHIELD_INITIAL_COOLDOWN = 48.0;
export const SKELETON_DRAGON_SHIELD_RECAST_COOLDOWN = 54.0;
export const SKELETON_DRAGON_SHIELD_ROAR_SECONDS = 2.6;
export const SKELETON_DRAGON_SHIELD_LAUGH_INTERVAL = 11.5;
export const SKELETON_DRAGON_MAJOR_THRESHOLDS = [0.75, 0.5, 0.25] as const;

const PILLAR_MIN_RING_RADIUS = 16.0;
const PILLAR_MAX_RING_RADIUS = 24.0;
// #endregion

// ======================== STATE MANAGEMENT ======================== \\
// #region State Management
export function createInitialSkeletonDragonShieldState(): ISkeletonDragonShieldState {
  return {
    active: false,
    tier: 'minor',
    dragonId: null,
    pillars: [],
    cooldownTimer: SKELETON_DRAGON_SHIELD_INITIAL_COOLDOWN,
    roarTimer: 0,
    elapsedShieldTime: 0,
    lastElapsedTime: 0,
    nextLaughAt: SKELETON_DRAGON_SHIELD_LAUGH_INTERVAL,
    shieldExpandProgress: 0,
    shatterFlashTimer: 0,
    triggeredThresholds: [],
    lockedThresholdRatio: null,
    lockedMinHp: null,
  };
}

let activeSkeletonDragonShield: ISkeletonDragonShieldState =
  createInitialSkeletonDragonShieldState();

export function getSkeletonDragonShieldState(): ISkeletonDragonShieldState {
  return activeSkeletonDragonShield;
}

export function resetSkeletonDragonShieldState(): void {
  activeSkeletonDragonShield = createInitialSkeletonDragonShieldState();
}

export function getActiveBonePillarCount(
  shield: ISkeletonDragonShieldState = activeSkeletonDragonShield
): number {
  if (!shield.active) return 0;
  let count = 0;
  for (let i = 0; i < shield.pillars.length; i++) {
    if (!shield.pillars[i].broken) count++;
  }
  return count;
}

export function isSkeletonDragonShielded(
  dragon: { readonly id: number; readonly species: string; readonly isDead?: boolean },
  shield: ISkeletonDragonShieldState = activeSkeletonDragonShield
): boolean {
  if (dragon.species !== 'skeleton_dragon' || dragon.isDead) return false;
  if (!shield.active) return false;
  if (shield.dragonId !== null && shield.dragonId !== dragon.id) return false;
  return getActiveBonePillarCount(shield) > 0;
}
// #endregion

// ======================== SHIELD & PILLAR LOGIC ======================== \\
// #region Shield & Pillar Logic
function findWalkableBonePillarSpot(
  centerX: number,
  centerZ: number,
  fallbackY: number,
  baseAngle: number,
  walkableHeightFn: (x: number, z: number) => number | null,
  placedPillars: readonly ISkeletonDragonBonePillar[],
  isMajor: boolean
): { x: number; y: number; z: number } {
  const territoryX = DRAGON_REALM_ORIGIN.x + DRAGON_REALM_SKELETON_TERRITORY.lx;
  const territoryZ = DRAGON_REALM_ORIGIN.z + DRAGON_REALM_SKELETON_TERRITORY.lz;
  const maxTerrRadius = DRAGON_REALM_SKELETON_TERRITORY.roamRadius - 4.0;

  const angleOffsets = [0, 0.28, -0.28, 0.56, -0.56, 0.92, -0.92];
  const radii = isMajor
    ? [21.5, 18.0, PILLAR_MAX_RING_RADIUS, 15.0]
    : [18.5, PILLAR_MIN_RING_RADIUS, PILLAR_MAX_RING_RADIUS, 13.5];

  const hasEnoughSpacing = (cx: number, cz: number, minGap: number): boolean => {
    for (let k = 0; k < placedPillars.length; k++) {
      if (Math.hypot(cx - placedPillars[k].x, cz - placedPillars[k].z) < minGap) {
        return false;
      }
    }
    return true;
  };

  for (let rIdx = 0; rIdx < radii.length; rIdx++) {
    const r = radii[rIdx];
    for (let aIdx = 0; aIdx < angleOffsets.length; aIdx++) {
      const ang = baseAngle + angleOffsets[aIdx];
      const cx = centerX + Math.cos(ang) * r;
      const cz = centerZ + Math.sin(ang) * r;
      if (Math.hypot(cx - territoryX, cz - territoryZ) > maxTerrRadius) continue;
      if (!hasEnoughSpacing(cx, cz, 5.5)) continue;
      const gy = walkableHeightFn(cx, cz);
      if (gy !== null) {
        return { x: cx, y: gy, z: cz };
      }
    }
  }

  for (let rIdx = 0; rIdx < radii.length; rIdx++) {
    const r = radii[rIdx];
    const cx = centerX + Math.cos(baseAngle) * r;
    const cz = centerZ + Math.sin(baseAngle) * r;
    const gy = walkableHeightFn(cx, cz);
    if (gy !== null) {
      return { x: cx, y: gy, z: cz };
    }
  }

  return {
    x: centerX + Math.cos(baseAngle) * (isMajor ? 16.5 : 14.0),
    y: walkableHeightFn(centerX, centerZ) ?? fallbackY,
    z: centerZ + Math.sin(baseAngle) * (isMajor ? 16.5 : 14.0),
  };
}

export function activateSkeletonDragonBoneShield(
  dragon: { readonly id: number; readonly x: number; readonly y: number; readonly z: number },
  elapsedTime: number,
  walkableHeightFn: (x: number, z: number) => number | null = dragonRealmWalkableHeightAt,
  shield: ISkeletonDragonShieldState = activeSkeletonDragonShield,
  tier: BoneShieldTier = 'minor',
  lockedThresholdRatio: number | null = null,
  lockedMinHp: number | null = null
): ISkeletonDragonShieldState {
  const pillarCount =
    tier === 'major' ? SKELETON_DRAGON_MAJOR_PILLAR_COUNT : SKELETON_DRAGON_MINOR_PILLAR_COUNT;
  const angleSeed = ((elapsedTime * 0.73 + dragon.id * 1.17) % (Math.PI * 2)) + Math.PI * 0.25;
  const pillars: ISkeletonDragonBonePillar[] = [];
  for (let i = 0; i < pillarCount; i++) {
    const angle = angleSeed + (i / pillarCount) * Math.PI * 2;
    const spot = findWalkableBonePillarSpot(
      dragon.x,
      dragon.z,
      dragon.y,
      angle,
      walkableHeightFn,
      pillars,
      tier === 'major'
    );
    pillars.push({
      id: `skeleton_bone_spire_${i}`,
      index: i,
      x: spot.x,
      y: spot.y,
      z: spot.z,
      hp: SKELETON_DRAGON_PILLAR_MAX_HP,
      maxHp: SKELETON_DRAGON_PILLAR_MAX_HP,
      broken: false,
      hitFlashTimer: 0,
      riseProgress: 0,
      collapseProgress: 0,
    });
  }

  shield.active = true;
  shield.tier = tier;
  shield.dragonId = dragon.id;
  shield.pillars = pillars;
  shield.roarTimer = SKELETON_DRAGON_SHIELD_ROAR_SECONDS;
  shield.elapsedShieldTime = 0;
  shield.nextLaughAt = SKELETON_DRAGON_SHIELD_LAUGH_INTERVAL;
  shield.shieldExpandProgress = 0;
  shield.shatterFlashTimer = 0;
  shield.lockedThresholdRatio = tier === 'major' ? lockedThresholdRatio : null;
  shield.lockedMinHp = tier === 'major' ? lockedMinHp : null;
  return shield;
}

/**
 * Summary: Enforces the 25% HP threshold lock and triggers the Enlarged Bone Shield
 *          exactly once per milestone (75%, 50%, 25%) when the Skeleton Dragon takes damage.
 */
export function applySkeletonDragonThresholdShieldOnDamage(
  dragon: {
    readonly id: number;
    readonly species: string;
    readonly x: number;
    readonly y: number;
    readonly z: number;
    readonly isDead?: boolean;
  },
  currentHp: number,
  candidateRemainingHp: number,
  maxHp: number,
  shield: ISkeletonDragonShieldState = activeSkeletonDragonShield,
  walkableHeightFn: (x: number, z: number) => number | null = dragonRealmWalkableHeightAt
): { readonly remainingHp: number; readonly triggeredMajorShield: boolean } {
  if (dragon.species !== 'skeleton_dragon' || dragon.isDead || maxHp <= 0) {
    return { remainingHp: candidateRemainingHp, triggeredMajorShield: false };
  }

  if (shield.dragonId !== null && shield.dragonId !== dragon.id) {
    shield.triggeredThresholds = [];
    shield.lockedThresholdRatio = null;
    shield.lockedMinHp = null;
    shield.dragonId = dragon.id;
  }

  if (shield.active && shield.tier === 'major' && shield.lockedMinHp !== null) {
    return {
      remainingHp: Math.max(currentHp, shield.lockedMinHp),
      triggeredMajorShield: false,
    };
  }

  for (let i = 0; i < SKELETON_DRAGON_MAJOR_THRESHOLDS.length; i++) {
    const threshold = SKELETON_DRAGON_MAJOR_THRESHOLDS[i];
    if (shield.triggeredThresholds.includes(threshold)) continue;
    const thresholdHp = Math.ceil(maxHp * threshold);
    if (candidateRemainingHp <= thresholdHp) {
      shield.triggeredThresholds.push(threshold);
      const lockedHp =
        currentHp >= thresholdHp
          ? Math.max(candidateRemainingHp, thresholdHp)
          : Math.max(candidateRemainingHp, currentHp);
      activateSkeletonDragonBoneShield(
        dragon,
        shield.lastElapsedTime,
        walkableHeightFn,
        shield,
        'major',
        threshold,
        lockedHp
      );
      return {
        remainingHp: lockedHp,
        triggeredMajorShield: true,
      };
    }
  }

  return { remainingHp: candidateRemainingHp, triggeredMajorShield: false };
}

export function stepSkeletonDragonBoneShield(
  dragon: {
    readonly id: number;
    readonly species: string;
    x: number;
    y: number;
    z: number;
    hp?: number;
    maxHp?: number;
    isDead?: boolean;
    aiBehavior?: string;
  },
  dt: number,
  engaged: boolean,
  grounded: boolean,
  elapsedTime: number,
  walkableHeightFn: (x: number, z: number) => number | null = dragonRealmWalkableHeightAt,
  shield: ISkeletonDragonShieldState = activeSkeletonDragonShield
): { readonly shieldActive: boolean; readonly isLaughingRoar: boolean } {
  if (dragon.species !== 'skeleton_dragon' || dragon.isDead) {
    if (shield.active && (shield.dragonId === null || shield.dragonId === dragon.id)) {
      shield.active = false;
      shield.tier = 'minor';
      shield.lockedThresholdRatio = null;
      shield.lockedMinHp = null;
    }
    return { shieldActive: false, isLaughingRoar: false };
  }

  shield.lastElapsedTime = elapsedTime;

  if (shield.shatterFlashTimer > 0) {
    shield.shatterFlashTimer = Math.max(0, shield.shatterFlashTimer - dt);
  }

  for (let i = 0; i < shield.pillars.length; i++) {
    const p = shield.pillars[i];
    if (p.hitFlashTimer > 0) {
      p.hitFlashTimer = Math.max(0, p.hitFlashTimer - dt);
    }
    if (!p.broken && p.riseProgress < 1) {
      p.riseProgress = Math.min(1, p.riseProgress + dt * 2.8);
    } else if (p.broken && p.collapseProgress < 1) {
      p.collapseProgress = Math.min(1, p.collapseProgress + dt * 3.2);
    }
  }

  if (shield.active) {
    const aliveCount = getActiveBonePillarCount(shield);
    if (aliveCount <= 0) {
      shield.active = false;
      shield.tier = 'minor';
      shield.lockedThresholdRatio = null;
      shield.lockedMinHp = null;
      shield.cooldownTimer = SKELETON_DRAGON_SHIELD_RECAST_COOLDOWN;
      shield.shatterFlashTimer = 0.65;
      shield.shieldExpandProgress = 0;
      return { shieldActive: false, isLaughingRoar: false };
    }

    if (!engaged) {
      // Major (25% threshold) shield must NEVER be bypassed by running out of range; pause regen instead.
      if (shield.tier === 'major') {
        shield.shieldExpandProgress = Math.min(1, shield.shieldExpandProgress + dt * 3.4);
        return { shieldActive: true, isLaughingRoar: false };
      }
      // Minor shield drops cleanly if player leaves combat range, keeping a substantial recast delay.
      shield.active = false;
      shield.pillars = [];
      shield.cooldownTimer = Math.max(shield.cooldownTimer, 18.0);
      shield.shieldExpandProgress = 0;
      return { shieldActive: false, isLaughingRoar: false };
    }

    shield.shieldExpandProgress = Math.min(1, shield.shieldExpandProgress + dt * 3.4);
    shield.elapsedShieldTime += dt;
    if (shield.roarTimer > 0) {
      shield.roarTimer = Math.max(0, shield.roarTimer - dt);
    } else if (shield.elapsedShieldTime >= shield.nextLaughAt) {
      shield.roarTimer = SKELETON_DRAGON_SHIELD_ROAR_SECONDS;
      shield.nextLaughAt = shield.elapsedShieldTime + SKELETON_DRAGON_SHIELD_LAUGH_INTERVAL;
    }

    const maxHp = dragon.maxHp ?? 4200;
    const currentHp = dragon.hp ?? maxHp;
    const regenedHp = Math.min(
      maxHp,
      currentHp + aliveCount * SKELETON_DRAGON_PILLAR_REGEN_PER_SEC * dt
    );
    dragon.hp =
      shield.tier === 'major' && shield.lockedMinHp !== null
        ? Math.max(shield.lockedMinHp, regenedHp)
        : regenedHp;

    return {
      shieldActive: true,
      isLaughingRoar: shield.roarTimer > 0,
    };
  }

  shield.shieldExpandProgress = Math.max(0, shield.shieldExpandProgress - dt * 3.0);

  if (!engaged) {
    shield.cooldownTimer = Math.max(shield.cooldownTimer, SKELETON_DRAGON_SHIELD_INITIAL_COOLDOWN);
    return { shieldActive: false, isLaughingRoar: false };
  }

  shield.cooldownTimer = Math.max(0, shield.cooldownTimer - dt);

  if (
    grounded &&
    shield.cooldownTimer <= 0 &&
    dragon.aiBehavior !== 'attacking' &&
    dragonRealmWalkableHeightAt(dragon.x, dragon.z) !== null
  ) {
    activateSkeletonDragonBoneShield(
      dragon,
      elapsedTime,
      walkableHeightFn,
      shield,
      'minor',
      null,
      null
    );
    return { shieldActive: true, isLaughingRoar: true };
  }

  return { shieldActive: false, isLaughingRoar: false };
}

export function damageSkeletonDragonBonePillarAt(
  x: number,
  y: number,
  z: number,
  damage: number,
  hitRadiusPad = 0.25,
  shield: ISkeletonDragonShieldState = activeSkeletonDragonShield
): IBonePillarDamageResult | null {
  if (!shield.active) return null;

  let bestPillar: ISkeletonDragonBonePillar | null = null;
  let bestDist = Infinity;

  for (let i = 0; i < shield.pillars.length; i++) {
    const p = shield.pillars[i];
    if (p.broken) continue;
    const d = Math.hypot(x - p.x, z - p.z);
    if (
      d <= SKELETON_DRAGON_PILLAR_HIT_RADIUS + hitRadiusPad &&
      y >= p.y - 0.5 &&
      y <= p.y + SKELETON_DRAGON_PILLAR_HIT_HEIGHT &&
      d < bestDist
    ) {
      bestDist = d;
      bestPillar = p;
    }
  }

  if (!bestPillar) return null;

  bestPillar.hp = Math.max(0, bestPillar.hp - Math.max(1, damage));
  bestPillar.hitFlashTimer = 0.22;
  const destroyed = bestPillar.hp <= 0;
  if (destroyed) {
    bestPillar.broken = true;
  }

  const remainingCount = getActiveBonePillarCount(shield);
  const brokenTier = shield.tier;
  const shieldBroken = remainingCount === 0;
  if (shieldBroken) {
    shield.active = false;
    shield.tier = 'minor';
    shield.lockedThresholdRatio = null;
    shield.lockedMinHp = null;
    shield.cooldownTimer = SKELETON_DRAGON_SHIELD_RECAST_COOLDOWN;
    shield.shatterFlashTimer = 0.7;
    shield.roarTimer = 0;
  }

  return {
    hit: true,
    pillar: bestPillar,
    destroyed,
    remainingCount,
    shieldBroken,
    brokenTier,
  };
}
// #endregion
