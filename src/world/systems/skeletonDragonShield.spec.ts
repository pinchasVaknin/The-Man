// ============================================================================
// MODULE: World / Systems / Skeleton Dragon Bone Shield Tests
// DESIGN: Unit tests for Minor (extended cooldown, 4 spires) & Major (25% HP
//         threshold lock, 7 spires, once-per-tier) Bone Shield mechanics.
// ============================================================================

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  activateSkeletonDragonBoneShield,
  applySkeletonDragonThresholdShieldOnDamage,
  createInitialSkeletonDragonShieldState,
  damageSkeletonDragonBonePillarAt,
  getActiveBonePillarCount,
  isSkeletonDragonShielded,
  SKELETON_DRAGON_MAJOR_PILLAR_COUNT,
  SKELETON_DRAGON_MINOR_PILLAR_COUNT,
  SKELETON_DRAGON_PILLAR_MAX_HP,
  SKELETON_DRAGON_SHIELD_INITIAL_COOLDOWN,
  SKELETON_DRAGON_SHIELD_RECAST_COOLDOWN,
  SKELETON_DRAGON_SHIELD_ROAR_SECONDS,
  stepSkeletonDragonBoneShield,
} from './skeletonDragonShield';
import {
  DRAGON_REALM_ORIGIN,
  DRAGON_REALM_SKELETON_TERRITORY,
} from '../domain/landmarks/dragonRealm/dragonRealmLayout';

function makeTestDragon() {
  return {
    id: 501,
    species: 'skeleton_dragon' as const,
    x: DRAGON_REALM_ORIGIN.x + DRAGON_REALM_SKELETON_TERRITORY.lx,
    y: DRAGON_REALM_ORIGIN.y + 2.0,
    z: DRAGON_REALM_ORIGIN.z + DRAGON_REALM_SKELETON_TERRITORY.lz,
    hp: 3600,
    maxHp: 4200,
    isDead: false,
    aiBehavior: 'stalking',
  };
}

describe('skeletonDragonShield', () => {
  it('uses an extended cooldown for the Minor 4-spire shield and plays laughing roar then idle', () => {
    const shield = createInitialSkeletonDragonShieldState();
    const dragon = makeTestDragon();

    // Minor shield should NOT trigger quickly (even after 20s of combat)
    for (let t = 0; t < 20; t += 0.5) {
      stepSkeletonDragonBoneShield(dragon, 0.5, true, true, t, undefined, shield);
    }
    assert.equal(isSkeletonDragonShielded(dragon, shield), false);

    // After the extended initial cooldown (48s), Minor 4-spire shield activates
    for (let t = 20; t <= SKELETON_DRAGON_SHIELD_INITIAL_COOLDOWN + 1; t += 0.5) {
      stepSkeletonDragonBoneShield(dragon, 0.5, true, true, t, undefined, shield);
    }
    assert.equal(shield.active, true);
    assert.equal(shield.tier, 'minor');
    assert.equal(shield.pillars.length, SKELETON_DRAGON_MINOR_PILLAR_COUNT);
    assert.equal(getActiveBonePillarCount(shield), SKELETON_DRAGON_MINOR_PILLAR_COUNT);

    // Laughing roar plays first, then idle while regenerating HP
    const hpBefore = dragon.hp;
    const stepEarly = stepSkeletonDragonBoneShield(dragon, 0.5, true, true, 50.0, undefined, shield);
    assert.equal(stepEarly.isLaughingRoar, true);
    assert.ok(dragon.hp > hpBefore, 'active bone spires must regenerate dragon HP');

    const stepAfterRoar = stepSkeletonDragonBoneShield(
      dragon,
      SKELETON_DRAGON_SHIELD_ROAR_SECONDS,
      true,
      true,
      53.0,
      undefined,
      shield
    );
    assert.equal(stepAfterRoar.shieldActive, true);
    assert.equal(stepAfterRoar.isLaughingRoar, false);
  });

  it('triggers Enlarged 7-spire shield once per 25% HP milestone (75%, 50%, 25%) and locks HP until broken', () => {
    const shield = createInitialSkeletonDragonShieldState();
    const dragon = makeTestDragon();
    const maxHp = dragon.maxHp;

    // Cross 75% HP (3150) -> triggers Major 7-spire shield and locks HP at 3150
    const res75 = applySkeletonDragonThresholdShieldOnDamage(
      dragon,
      3300,
      2900,
      maxHp,
      shield
    );
    assert.equal(res75.triggeredMajorShield, true);
    assert.equal(res75.remainingHp, Math.ceil(maxHp * 0.75));
    assert.equal(shield.active, true);
    assert.equal(shield.tier, 'major');
    assert.equal(shield.pillars.length, SKELETON_DRAGON_MAJOR_PILLAR_COUNT);
    assert.equal(shield.lockedMinHp, Math.ceil(maxHp * 0.75));

    // Additional damage attempts while active are locked at >= 3150
    const lockedRes = applySkeletonDragonThresholdShieldOnDamage(
      dragon,
      res75.remainingHp,
      2500,
      maxHp,
      shield
    );
    assert.equal(lockedRes.triggeredMajorShield, false);
    assert.equal(lockedRes.remainingHp, Math.ceil(maxHp * 0.75));

    // Leaving combat range must NOT drop Major shield
    const outOfRangeStep = stepSkeletonDragonBoneShield(dragon, 1.0, false, true, 10.0, undefined, shield);
    assert.equal(outOfRangeStep.shieldActive, true);
    assert.equal(shield.tier, 'major');

    // Destroy 6 of 7 spires -> shield & lock stay active; destroy 7th -> shatters & unlocks
    for (let i = 0; i < shield.pillars.length; i++) {
      const p = shield.pillars[i];
      const dmgRes = damageSkeletonDragonBonePillarAt(
        p.x,
        p.y + 1.5,
        p.z,
        SKELETON_DRAGON_PILLAR_MAX_HP,
        0.25,
        shield
      );
      assert.ok(dmgRes && dmgRes.destroyed);
      if (i < shield.pillars.length - 1) {
        assert.equal(isSkeletonDragonShielded(dragon, shield), true);
        assert.equal(dmgRes.shieldBroken, false);
      } else {
        assert.equal(dmgRes.shieldBroken, true);
        assert.equal(dmgRes.brokenTier, 'major');
        assert.equal(shield.lockedMinHp, null);
        assert.equal(shield.cooldownTimer, SKELETON_DRAGON_SHIELD_RECAST_COOLDOWN);
      }
    }

    // Crossing 75% a second time must NOT re-trigger the 75% Major shield
    const reCross75 = applySkeletonDragonThresholdShieldOnDamage(
      dragon,
      3200,
      3100,
      maxHp,
      shield
    );
    assert.equal(reCross75.triggeredMajorShield, false);
    assert.equal(reCross75.remainingHp, 3100);
    assert.equal(shield.active, false);

    // Crossing 50% (2100) triggers Major shield #2
    const res50 = applySkeletonDragonThresholdShieldOnDamage(
      dragon,
      2250,
      1900,
      maxHp,
      shield
    );
    assert.equal(res50.triggeredMajorShield, true);
    assert.equal(res50.remainingHp, Math.ceil(maxHp * 0.5));
    assert.equal(getActiveBonePillarCount(shield), SKELETON_DRAGON_MAJOR_PILLAR_COUNT);

    // Clear 50% shield, then crossing 25% (1050) triggers Major shield #3
    for (const p of shield.pillars) {
      damageSkeletonDragonBonePillarAt(p.x, p.y + 1.5, p.z, SKELETON_DRAGON_PILLAR_MAX_HP, 0.25, shield);
    }
    const res25 = applySkeletonDragonThresholdShieldOnDamage(
      dragon,
      1200,
      800,
      maxHp,
      shield
    );
    assert.equal(res25.triggeredMajorShield, true);
    assert.equal(res25.remainingHp, Math.ceil(maxHp * 0.25));
    assert.equal(getActiveBonePillarCount(shield), SKELETON_DRAGON_MAJOR_PILLAR_COUNT);
  });

  it('keeps Minor shield working alongside Major thresholds when recast cooldown completes', () => {
    const shield = createInitialSkeletonDragonShieldState();
    const dragon = makeTestDragon();
    activateSkeletonDragonBoneShield(dragon, 5.0, undefined, shield, 'minor');
    assert.equal(getActiveBonePillarCount(shield), SKELETON_DRAGON_MINOR_PILLAR_COUNT);
  });
});
