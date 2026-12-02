// ============================================================================
// MODULE: World / Systems / Dragon Realm Guardian AI Tests
// DESIGN: AAA tests over stepBoidsAndWildlife for the Dragon Realm guardian branch. The AI
//         function is module-private, so each case drives the real step loop with the player
//         placed inside the Sanctum and reads the guardian's resulting behaviour.
// SUMMARY: Covers the strike cadence being independent of landed melee hits, and a charge
//          that the walkable grid refuses giving way instead of pressing forward for ever.
// ============================================================================

// ======================== IMPORTS & TEST DEPENDENCIES ======================== \\
// #region Imports & Test Dependencies
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialWildlifeState,
  damageGroundAnimal,
  damageSkeletonDragonBonePillarAt,
  getActiveBonePillarCount,
  getSkeletonDragonShieldState,
  isSkeletonDragonShielded,
  stepBoidsAndWildlife,
  type IBoidBirdState,
  type ISmallAnimalState,
} from './boidsAndWildlifeSystem';
import { createInitialPlayerState, createInitialRideableHorses } from './playerPhysicsSystem';
import {
  DRAGON_REALM_HYDRA_TERRITORY,
  DRAGON_REALM_ORIGIN,
  DRAGON_REALM_SKELETON_TERRITORY,
  DRAGON_REALM_WEST_DAIS,
} from '../domain/landmarks/dragonRealm/dragonRealmLayout';
import { isInsideDragonRealm } from '../domain/landmarks/dragonRealm/dragonRealmWorld';
import type { IPlayerState } from '../domain/worldTypes';
// #endregion

// ======================== FIXTURES ======================== \\
// #region Fixtures
const FRAME_DT = 1 / 60;

const GUARDIAN_EDGE_MARGIN = 3.5;

/** The Skeleton Dragon walks freely across its main scorched region up to this territory radius. */
const GUARDIAN_WALKABLE_RADIUS = DRAGON_REALM_SKELETON_TERRITORY.roamRadius - GUARDIAN_EDGE_MARGIN;

/** Flight clears the rim, so a hovering guardian ranges a little wider. */
const GUARDIAN_FLIGHT_RADIUS = DRAGON_REALM_SKELETON_TERRITORY.roamRadius + GUARDIAN_EDGE_MARGIN;

const ARENA_X = DRAGON_REALM_ORIGIN.x + DRAGON_REALM_SKELETON_TERRITORY.lx;
const ARENA_Z = DRAGON_REALM_ORIGIN.z + DRAGON_REALM_SKELETON_TERRITORY.lz;

interface IScenario {
  readonly birds: IBoidBirdState[];
  readonly animals: ISmallAnimalState[];
  readonly dragon: ISmallAnimalState;
  readonly player: IPlayerState;
  readonly horses: ReturnType<typeof createInitialRideableHorses>;
  /** Continuous simulation clock, shared across every run on this scenario. */
  clock: number;
}

/** Summary: A live world with the player standing inside the Sanctum at the given spot. */
function setup(playerX: number, playerZ: number): IScenario {
  const { birds, animals } = createInitialWildlifeState();
  const dragon = animals.find((a) => a.species === 'skeleton_dragon');
  assert.ok(dragon, 'the Dragon Realm must spawn a skeleton dragon');

  const player = createInitialPlayerState();
  player.x = playerX;
  player.z = playerZ;
  player.y = DRAGON_REALM_ORIGIN.y + DRAGON_REALM_WEST_DAIS.topLy;
  player.vx = 0;
  player.vz = 0;
  assert.ok(
    isInsideDragonRealm(player.x, player.z, player.y),
    'the scenario player must stand inside the realm, or the guardian branch idles'
  );

  // The guardian engages anything it has been woken by, however far away it is.
  dragon.wokenUpTimer = 60;

  return { birds, animals, dragon, player, horses: createInitialRideableHorses(), clock: 10 };
}

interface IRunResult {
  /** Each behaviour the guardian passed through, in order, without repeats. */
  readonly seen: string[];
  /** Frames spent in each behaviour. */
  readonly frames: Record<string, number>;
  readonly totalFrames: number;
}

/**
 * Summary: Advances the world and reports which behaviours the guardian spent its time in.
 * Design: `warmupSeconds` is stepped on the same continuous clock but left out of the frame
 *         tally, so a guardian's one-off journey across the plaza does not read as pressing
 *         forward. The clock must not restart between phases: the blocked latch is a stamp on it.
 */
function run(scenario: IScenario, seconds: number, warmupSeconds = 0): IRunResult {
  const { birds, animals, dragon, player, horses } = scenario;
  const seen: string[] = [];
  const frames: Record<string, number> = {};
  const warmupFrames = Math.round(warmupSeconds / FRAME_DT);
  const totalFrames = Math.round(seconds / FRAME_DT);
  for (let frame = 0; frame < warmupFrames + totalFrames; frame++) {
    stepBoidsAndWildlife(FRAME_DT, 10 + frame * FRAME_DT, birds, animals, player, horses, 1.0, 0);
    const behavior = dragon.aiBehavior ?? 'grazing';
    if (seen[seen.length - 1] !== behavior) seen.push(behavior);
    if (frame >= warmupFrames) frames[behavior] = (frames[behavior] ?? 0) + 1;
  }
  return { seen, frames, totalFrames };
}

/**
 * Summary: Steps the world like `run`, calling `probe` after every frame.
 * Design: Keeps its own continuous clock across calls on the same scenario, because the
 *         blocked latch and the flight schedule are both stamps on that clock.
 */
function runWithProbe(scenario: IScenario, seconds: number, probe: () => void): void {
  const { birds, animals, dragon, player, horses } = scenario;
  const frames = Math.round(seconds / FRAME_DT);
  for (let frame = 0; frame < frames; frame++) {
    scenario.clock += FRAME_DT;
    stepBoidsAndWildlife(FRAME_DT, scenario.clock, birds, animals, player, horses, 1.0, 0);
    void dragon;
    probe();
  }
}
// #endregion

// ======================== STRIKE CADENCE ======================== \\
// #region Strike Cadence
describe('Dragon Realm guardian strike cadence', () => {
  it('strikes at a player standing next to it', () => {
    // Arrange
    const scenario = setup(ARENA_X, ARENA_Z);
    scenario.dragon.x = scenario.player.x + 4.0;
    scenario.dragon.z = scenario.player.z;

    // Act
    const { seen } = run(scenario, 6);

    // Assert
    assert.ok(
      seen.includes('roaring') || seen.includes('attacking'),
      `expected a strike while adjacent, saw ${JSON.stringify(seen)}`
    );
  });

  it('still strikes right after landing a melee hit', () => {
    // Arrange: attackHitCooldownTimer is what a landed melee hit sets. The strike cadence used
    // to share that field, so a guardian pressed against the player never struck again.
    const scenario = setup(ARENA_X, ARENA_Z);
    scenario.dragon.x = scenario.player.x + 4.0;
    scenario.dragon.z = scenario.player.z;
    scenario.dragon.attackHitCooldownTimer = 1.05;

    // Act
    const { seen } = run(scenario, 6);

    // Assert
    assert.ok(
      seen.includes('roaring') || seen.includes('attacking'),
      `a landed melee hit must not suppress the next strike, saw ${JSON.stringify(seen)}`
    );
  });
});
// #endregion

// ======================== BLOCKED APPROACH ======================== \\
// #region Blocked Approach
describe('Dragon Realm guardian blocked approach', () => {
  it('gives up a charge the walkable grid keeps refusing', () => {
    // Arrange: a spot inside the realm but well outside the guardian's walkable disc, far
    // enough that even the nearest reachable tile leaves the player out of strike range.
    const standoff = GUARDIAN_WALKABLE_RADIUS + 40;
    const scenario = setup(ARENA_X, ARENA_Z + standoff);
    assert.ok(
      Math.hypot(scenario.player.x - ARENA_X, scenario.player.z - ARENA_Z) > GUARDIAN_WALKABLE_RADIUS,
      'the scenario player must stand off the guardian walkable disc'
    );

    // Act: 12s of warm-up lets it cross the arena and reach the edge of its walkable disc,
    // so the tally that follows describes only what it does once the grid starts refusing.
    const { seen, frames, totalFrames } = run(scenario, 30, 12);

    // Assert
    assert.ok(seen.includes('charging'), `expected the guardian to set off, saw ${JSON.stringify(seen)}`);
    assert.ok(
      seen.includes('stalking'),
      `the guardian must fall back to circling, saw ${JSON.stringify(seen)}`
    );
    const chargingShare = (frames.charging ?? 0) / totalFrames;
    assert.ok(
      chargingShare < 0.35,
      `the guardian pressed forward for ${(chargingShare * 100).toFixed(0)}% of the run; ` +
        'a refused approach must not be retried on every frame'
    );
  });

  it('keeps the guardian inside the arena, on the ground or in the air', () => {
    // Arrange
    const scenario = setup(ARENA_X, ARENA_Z + GUARDIAN_WALKABLE_RADIUS + 40);

    // Act: sampled every frame, because the bound must hold throughout, not just at the end.
    let worstGrounded = 0;
    let worstOverall = 0;
    runWithProbe(scenario, 40, () => {
      const d = Math.hypot(scenario.dragon.x - ARENA_X, scenario.dragon.z - ARENA_Z);
      worstOverall = Math.max(worstOverall, d);
      if ((scenario.dragon.realmFlightAltitude ?? 0) <= 0.05) {
        worstGrounded = Math.max(worstGrounded, d);
      }
    });

    // Assert
    assert.ok(
      worstGrounded <= GUARDIAN_WALKABLE_RADIUS + 1e-6,
      `on foot the guardian reached ${worstGrounded.toFixed(2)}m from the arena centre`
    );
    assert.ok(
      worstOverall <= GUARDIAN_FLIGHT_RADIUS + 1e-6,
      `in the air the guardian reached ${worstOverall.toFixed(2)}m from the arena centre`
    );
  });
});
// #endregion

// ======================== FLIGHT ======================== \\
// #region Flight
describe('Dragon Realm guardian flight', () => {
  it('takes to the air when it cannot walk to the player, and lands again', () => {
    // Arrange
    const scenario = setup(ARENA_X, ARENA_Z + GUARDIAN_WALKABLE_RADIUS + 40);

    // Act
    const phases: string[] = [];
    let peakAltitude = 0;
    runWithProbe(scenario, 45, () => {
      const phase = scenario.dragon.realmFlightPhase ?? 'grounded';
      if (phases[phases.length - 1] !== phase) phases.push(phase);
      peakAltitude = Math.max(peakAltitude, scenario.dragon.realmFlightAltitude ?? 0);
    });

    // Assert
    assert.ok(phases.includes('takeoff'), `never took off, phases ${JSON.stringify(phases)}`);
    assert.ok(phases.includes('airborne'), `never reached hover, phases ${JSON.stringify(phases)}`);
    assert.ok(phases.includes('landing'), `never came down, phases ${JSON.stringify(phases)}`);
    assert.ok(peakAltitude > 5.0, `peak altitude was only ${peakAltitude.toFixed(2)}m`);
  });

  it('climbs clear of the melee reach so a hovering guardian fights with fire', () => {
    // Arrange: 4.8 m is the vertical melee reach enforced in playerPhysicsSystem.
    const scenario = setup(ARENA_X, ARENA_Z + GUARDIAN_WALKABLE_RADIUS + 40);

    // Act
    let hoverAltitude = 0;
    runWithProbe(scenario, 45, () => {
      if (scenario.dragon.realmFlightPhase === 'airborne') {
        hoverAltitude = Math.max(hoverAltitude, scenario.dragon.realmFlightAltitude ?? 0);
      }
    });

    // Assert
    assert.ok(hoverAltitude > 4.8, `hovered at only ${hoverAltitude.toFixed(2)}m, inside claw reach`);
    assert.ok(hoverAltitude < 12.0, `hovered at ${hoverAltitude.toFixed(2)}m, outside its own breath reach`);
  });

  it('never leaves a guardian hanging in the air once the player is gone', () => {
    // Arrange
    const scenario = setup(ARENA_X, ARENA_Z + GUARDIAN_WALKABLE_RADIUS + 40);
    runWithProbe(scenario, 20, () => undefined);

    // Act: drop the player out of the realm's vertical bounds rather than its horizontal
    // ones. A guardian more than 180 m from the player is skipped for performance by the
    // step loop, which would freeze its phase instead of exercising the reset under test.
    scenario.player.y = DRAGON_REALM_ORIGIN.y - 200;
    scenario.dragon.wokenUpTimer = 0;
    runWithProbe(scenario, 25, () => undefined);

    // Assert
    assert.equal(scenario.dragon.realmFlightPhase ?? 'grounded', 'grounded');
    assert.ok(
      (scenario.dragon.realmFlightAltitude ?? 0) <= 0.05,
      `guardian left hovering at ${(scenario.dragon.realmFlightAltitude ?? 0).toFixed(2)}m`
    );
  });

  it('roams freely across the whole main region without being pinned to a 44m circle, while Hydra patrols the separate East Expanse', () => {
    const { animals } = createInitialWildlifeState();
    const skel = animals.find((a) => a.species === 'skeleton_dragon')!;
    const hydra = animals.find((a) => a.species === 'hydra_dragon')!;
    assert.ok(hydra.x - DRAGON_REALM_ORIGIN.x > 180, 'Hydra should spawn in the separate eastern region');
    assert.ok(DRAGON_REALM_HYDRA_TERRITORY.lx > 180);

    // Put player at Crossroads (70m+ away from Skeleton Dragon's west necropolis landmark) — well past old 44m ring
    const scenario = setup(DRAGON_REALM_ORIGIN.x + 12, DRAGON_REALM_ORIGIN.z + 10);
    runWithProbe(scenario, 12, () => undefined);
    const walkedDistFromSpawn = Math.hypot(
      scenario.dragon.x - skel.homeX,
      scenario.dragon.z - skel.homeZ
    );
    assert.ok(
      walkedDistFromSpawn > 50,
      `expected Skeleton Dragon to roam freely past old 44m arena cap (moved ${walkedDistFromSpawn.toFixed(1)}m)`
    );
  });

  it('holds ground fireBreath off during head-back windup and activates it once the head lowers, and swoops low on aerial breath passes', () => {
    const scenario = setup(ARENA_X, ARENA_Z);
    scenario.dragon.x = scenario.player.x + 7.5;
    scenario.dragon.z = scenario.player.z;
    scenario.dragon.realmAttackIndex = 0;

    let earlyWindupHadFire = false;
    let midAttackHadFire = false;
    let sawSwoopCharge = false;
    let minAirSwoopAlt = Infinity;

    // Trigger ground attack then let flight cycle trigger aerial swoop
    runWithProbe(scenario, 26, () => {
      const d = scenario.dragon;
      if ((d.realmFlightAltitude ?? 0) <= 0.05 && d.aiBehavior === 'attacking' && (d.realmAttackIndex ?? 0) === 0) {
        const dur = d.realmAttackDuration ?? 2.67;
        const norm = 1 - (d.actionTimer ?? 0) / dur;
        if (norm < 0.30 && d.fireBreath !== undefined) {
          earlyWindupHadFire = true;
        }
        if (norm >= 0.42 && norm <= 0.80 && d.fireBreath !== undefined) {
          midAttackHadFire = true;
        }
      }
      if (d.realmFlightPhase === 'airborne' && d.realmAirSubphase === 'swoop_charge') {
        sawSwoopCharge = true;
        minAirSwoopAlt = Math.min(minAirSwoopAlt, d.realmFlightAltitude ?? Infinity);
      }
    });

    assert.equal(earlyWindupHadFire, false, 'ground fireBreath must NOT ignite during the head-back inhale windup');
    assert.equal(midAttackHadFire, true, 'ground fireBreath must activate once the head drops forward');
    assert.equal(sawSwoopCharge, true, 'airborne dragon should enter swoop_charge instead of hovering statically');
    assert.ok(minAirSwoopAlt < 6.0, `airborne swoop should dive low toward the player (minAlt=${minAirSwoopAlt.toFixed(2)}m)`);
  });
});
// #endregion

// ======================== BONE SHIELD ======================== \\
// #region Bone Shield
describe('Skeleton Dragon Bone Shield combat mechanic', () => {
  it('locks HP at 75% and erupts 7 Major Bone Spires (roar -> idle -> regen), unlocks on shatter, and keeps Minor 4-spire shield on long cooldown', () => {
    const scenario = setup(ARENA_X + 18, ARENA_Z);
    scenario.dragon.x = ARENA_X;
    scenario.dragon.z = ARENA_Z;

    const maxHp = scenario.dragon.maxHp ?? 4200;
    const lockHp75 = Math.ceil(maxHp * 0.75);

    // Light hit (~85% HP) must NOT trigger Minor shield quickly thanks to extended cooldown
    damageGroundAnimal(scenario.dragon, 600, scenario.player.x, scenario.player.z);
    runWithProbe(scenario, 10.0, () => undefined);
    assert.equal(isSkeletonDragonShielded(scenario.dragon), false, 'Minor Bone Shield must stay on extended cooldown early in the fight');

    // Cross 75% HP via normal combat damage -> clamps HP at lockHp75 and raises Enlarged 7-Spire Shield
    scenario.dragon.hp = lockHp75 + 80;
    const hit75 = damageGroundAnimal(scenario.dragon, 900, scenario.player.x, scenario.player.z);
    assert.equal(hit75.remainingHp, lockHp75, 'HP must lock strictly at the 75% threshold until Enlarged Shield breaks');
    assert.equal(isSkeletonDragonShielded(scenario.dragon), true);
    assert.equal(getSkeletonDragonShieldState().tier, 'major');
    assert.equal(getActiveBonePillarCount(), 7, 'Enlarged Bone Shield must summon 7 Bone Spires');

    const shieldStates: string[] = [];
    runWithProbe(scenario, 4.0, () => {
      if (isSkeletonDragonShielded(scenario.dragon)) {
        shieldStates.push(scenario.dragon.aiBehavior ?? 'grazing');
      }
    });

    assert.ok(shieldStates.includes('roaring'), 'Shielded dragon must play its laughing roar animation');
    assert.ok(shieldStates.includes('grazing'), 'Shielded dragon must transition into idle (grazing) after roaring');

    // Verify HP regenerates while spires live and direct strikes stay blocked
    const hpDuringShield = scenario.dragon.hp ?? 0;
    const blockedRes = damageGroundAnimal(scenario.dragon, 250, scenario.player.x, scenario.player.z);
    assert.equal(blockedRes.remainingHp, hpDuringShield, 'Normal attacks must be blocked while Bone Shield is active');

    runWithProbe(scenario, 1.5, () => undefined);
    assert.ok((scenario.dragon.hp ?? 0) > hpDuringShield, 'Active Bone Spires must regenerate Skeleton Dragon HP');

    // Break all 7 Enlarged Bone Spires -> shield shatters and HP threshold unlocks
    const majorPillars = getSkeletonDragonShieldState().pillars;
    for (let i = 0; i < majorPillars.length; i++) {
      const p = majorPillars[i];
      damageSkeletonDragonBonePillarAt(p.x, p.y + 1.5, p.z, p.maxHp);
    }
    assert.equal(getActiveBonePillarCount(), 0);
    assert.equal(isSkeletonDragonShielded(scenario.dragon), false);
    assert.equal(getSkeletonDragonShieldState().lockedMinHp, null);

    // HP can now drop below 75% cleanly without re-triggering the 75% Major Shield
    scenario.dragon.hp = lockHp75 + 40;
    const postUnlockHit = damageGroundAnimal(scenario.dragon, 500, scenario.player.x, scenario.player.z);
    assert.ok(postUnlockHit.remainingHp < lockHp75, 'Boss HP must pass below 75% once the 75% Major Shield has been broken');
    assert.equal(isSkeletonDragonShielded(scenario.dragon), false, '75% Major Shield must only trigger once');
  });
});
// #endregion

