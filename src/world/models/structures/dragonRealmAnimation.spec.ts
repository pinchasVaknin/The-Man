// ============================================================================
// MODULE: Test / Dragon Realm Animation Specification
// DESIGN: Unit verification of the pure AI-state -> clip mapping, plus a guard that reads the
//         shipped GLB so a re-export dropping the rig or a clip fails here, not in the world (AAA)
// SUMMARY: Validates the attack cycle, speed overrides, idle alternation, breath-cone keying
//          and that skeleton-dragon.glb still carries its skin and all twelve clips.
// ============================================================================

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  clipEmitsDragonBreath,
  resolveSkeletonDragonClip,
  DRAGON_AIR_BREATH_ACTIVE_WINDOW,
  DRAGON_BREATH_CLIP_TIME_SCALE,
  DRAGON_GROUND_BREATH_ACTIVE_WINDOW,
  DRAGON_LAND_CLIP_TIME_SCALE,
  DRAGON_TAKEOFF_CLIP_TIME_SCALE,
  REALM_DRAGON_RUN_SPEED,
  REALM_DRAGON_WALK_SPEED,
  SKELETON_DRAGON_ATTACK_CYCLE,
  SKELETON_DRAGON_CLIP_NAMES,
  SKELETON_DRAGON_FLIGHT_CLIP_NAMES,
} from './dragonRealmAnimation';
import { DRAGON_REALM_MODEL_PATHS } from './dragonRealmAssets';

const REPO_ROOT = fileURLToPath(new URL('../../../../', import.meta.url));

/** Reads the JSON chunk of a binary glTF without pulling in a WebGL-dependent loader. */
function readGlbJson(absolutePath: string): {
  animations?: Array<{ name?: string; channels: unknown[] }>;
  skins?: unknown[];
  meshes?: unknown[];
} {
  const buf = readFileSync(absolutePath);
  assert.equal(buf.readUInt32LE(0), 0x46546c67, 'file does not start with the glTF magic');
  const totalLength = buf.readUInt32LE(8);

  let offset = 12;
  while (offset < totalLength) {
    const chunkLength = buf.readUInt32LE(offset);
    const chunkType = buf.readUInt32LE(offset + 4);
    if (chunkType === 0x4e4f534a) {
      return JSON.parse(buf.subarray(offset + 8, offset + 8 + chunkLength).toString('utf8'));
    }
    offset += 8 + chunkLength + ((4 - (chunkLength % 4)) % 4);
  }
  throw new Error('GLB has no JSON chunk');
}

const baseInput = { aiState: 'grazing', speed: 0, attackIndex: 0, idleIndex: 0 };

describe('skeleton dragon GLB asset', () => {
  it('is reachable at the kebab-case path the loader resolves', () => {
    assert.equal(
      DRAGON_REALM_MODEL_PATHS.skeleton_dragon,
      'models/animals/skeleton-dragon.glb'
    );
    assert.doesNotMatch(
      DRAGON_REALM_MODEL_PATHS.skeleton_dragon,
      / /,
      'asset paths must not contain spaces'
    );
  });

  it('ships a rigged mesh with every clip the AI state mapping can request', () => {
    const glb = readGlbJson(`${REPO_ROOT}public/${DRAGON_REALM_MODEL_PATHS.skeleton_dragon}`);

    assert.equal(glb.meshes?.length, 1, 'expected a single dragon mesh');
    assert.equal(glb.skins?.length, 1, 'expected one skin: an unrigged export cannot animate');

    const clipNames = (glb.animations ?? []).map((a) => a.name);
    assert.equal(clipNames.length, 12);

    const required = [
      ...Object.values(SKELETON_DRAGON_CLIP_NAMES),
      ...SKELETON_DRAGON_ATTACK_CYCLE,
      ...Object.values(SKELETON_DRAGON_FLIGHT_CLIP_NAMES),
    ];
    for (const name of required) {
      assert.ok(clipNames.includes(name), `GLB is missing the '${name}' clip`);
    }

    for (const animation of glb.animations ?? []) {
      assert.ok(
        animation.channels.length > 0,
        `clip '${animation.name}' has no channels and would not move the rig`
      );
    }
  });
});

describe('resolveSkeletonDragonClip', () => {
  it('cycles the three one-shot attacks so a long fight never repeats one strike', () => {
    const picked = [0, 1, 2, 3].map(
      (attackIndex) =>
        resolveSkeletonDragonClip({ ...baseInput, aiState: 'attacking', attackIndex }).clipName
    );

    assert.deepEqual(picked, [
      'fire_breath',
      'attack_claw',
      'attack_ground_slam',
      'fire_breath',
    ]);
  });

  it('marks attack clips as one-shot and every other clip as looping', () => {
    assert.equal(
      resolveSkeletonDragonClip({ ...baseInput, aiState: 'attacking' }).loop,
      false
    );
    assert.equal(resolveSkeletonDragonClip({ ...baseInput, aiState: 'roaring' }).loop, true);
    assert.equal(resolveSkeletonDragonClip(baseInput).loop, true);
  });

  it('maps each realm AI behaviour to its clip', () => {
    assert.equal(resolveSkeletonDragonClip({ ...baseInput, aiState: 'roaring' }).clipName, 'roar');
    assert.equal(resolveSkeletonDragonClip({ ...baseInput, aiState: 'charging' }).clipName, 'run');
    assert.equal(resolveSkeletonDragonClip({ ...baseInput, aiState: 'stalking' }).clipName, 'walk');
    assert.equal(resolveSkeletonDragonClip(baseInput).clipName, 'idle_1');
  });

  it('lets ground speed override a slower behaviour so the dragon never slides in place', () => {
    assert.equal(
      resolveSkeletonDragonClip({ ...baseInput, speed: REALM_DRAGON_RUN_SPEED }).clipName,
      'run'
    );
    assert.equal(
      resolveSkeletonDragonClip({ ...baseInput, speed: REALM_DRAGON_WALK_SPEED }).clipName,
      'walk'
    );
    assert.equal(
      resolveSkeletonDragonClip({ ...baseInput, speed: REALM_DRAGON_WALK_SPEED - 0.01 }).clipName,
      'idle_1'
    );
  });

  it('keeps an attack playing even while the guardian is still moving fast', () => {
    const request = resolveSkeletonDragonClip({
      ...baseInput,
      aiState: 'attacking',
      speed: 9.0,
    });
    assert.equal(request.clipName, 'fire_breath');
  });

  it('compresses the breath clip so it fits inside the AI attack bout', () => {
    assert.equal(
      resolveSkeletonDragonClip({ ...baseInput, aiState: 'attacking', attackIndex: 0 }).timeScale,
      DRAGON_BREATH_CLIP_TIME_SCALE
    );
    assert.ok(DRAGON_BREATH_CLIP_TIME_SCALE > 1);
  });

  it('plays every clip that already fits its state at the baked rate', () => {
    for (const input of [
      { ...baseInput, aiState: 'attacking', attackIndex: 1 },
      { ...baseInput, aiState: 'attacking', attackIndex: 2 },
      { ...baseInput, aiState: 'roaring' },
      { ...baseInput, aiState: 'charging' },
      { ...baseInput, aiState: 'stalking' },
      baseInput,
    ]) {
      assert.equal(resolveSkeletonDragonClip(input).timeScale, 1);
    }
  });

  it('alternates the two idle clips', () => {
    assert.equal(resolveSkeletonDragonClip({ ...baseInput, idleIndex: 0 }).clipName, 'idle_1');
    assert.equal(resolveSkeletonDragonClip({ ...baseInput, idleIndex: 1 }).clipName, 'idle_2');
    assert.equal(resolveSkeletonDragonClip({ ...baseInput, idleIndex: 2 }).clipName, 'idle_1');
  });

  it('never indexes outside the attack cycle or idle pair on a negative counter', () => {
    for (const counter of [-1, -2, -7]) {
      const attack = resolveSkeletonDragonClip({
        ...baseInput,
        aiState: 'attacking',
        attackIndex: counter,
      });
      assert.ok(SKELETON_DRAGON_ATTACK_CYCLE.includes(attack.clipName));

      const idle = resolveSkeletonDragonClip({ ...baseInput, idleIndex: counter });
      assert.ok(['idle_1', 'idle_2'].includes(idle.clipName));
    }
  });

  it('falls back to idle for an AI behaviour the guardian has no clip for', () => {
    assert.equal(
      resolveSkeletonDragonClip({ ...baseInput, aiState: 'sleeping' }).clipName,
      'idle_1'
    );
  });
});

describe('resolveSkeletonDragonClip in flight', () => {
  it('hands the body to the flight clips while off the ground', () => {
    const takeoff = resolveSkeletonDragonClip({ ...baseInput, flightPhase: 'takeoff' });
    assert.equal(takeoff.clipName, 'takeoff');
    assert.equal(takeoff.timeScale, DRAGON_TAKEOFF_CLIP_TIME_SCALE);
    assert.ok(DRAGON_TAKEOFF_CLIP_TIME_SCALE > 1);

    assert.equal(
      resolveSkeletonDragonClip({ ...baseInput, flightPhase: 'airborne' }).clipName,
      'fly_loop'
    );

    const landing = resolveSkeletonDragonClip({ ...baseInput, flightPhase: 'landing' });
    assert.equal(landing.clipName, 'land');
    assert.equal(landing.timeScale, DRAGON_LAND_CLIP_TIME_SCALE);
    assert.ok(DRAGON_LAND_CLIP_TIME_SCALE > 1);
  });

  it('breathes the airborne variant while hovering', () => {
    const request = resolveSkeletonDragonClip({
      ...baseInput,
      aiState: 'attacking',
      flightPhase: 'airborne',
    });
    assert.equal(request.clipName, 'fire_breath_air');
    assert.equal(request.loop, false);
  });

  it('never plays a ground locomotion clip in the air', () => {
    for (const phase of ['takeoff', 'airborne', 'landing']) {
      for (const aiState of ['charging', 'stalking', 'roaring', 'grazing']) {
        const { clipName } = resolveSkeletonDragonClip({
          ...baseInput,
          aiState,
          speed: 8,
          flightPhase: phase,
        });
        assert.ok(
          !['walk', 'run', 'idle_1', 'idle_2'].includes(clipName),
          `phase ${phase} with aiState ${aiState} fell back to the ground clip ${clipName}`
        );
      }
    }
  });

  it('returns to the ground clips once grounded again', () => {
    assert.equal(
      resolveSkeletonDragonClip({ ...baseInput, flightPhase: 'grounded', speed: 6 }).clipName,
      'run'
    );
    assert.equal(resolveSkeletonDragonClip({ ...baseInput }).clipName, 'idle_1');
  });
});

describe('clipEmitsDragonBreath', () => {
  it('lights the breath cone only for the breath clips and after the head-lowering wind-up', () => {
    assert.equal(clipEmitsDragonBreath('fire_breath'), true);
    assert.equal(clipEmitsDragonBreath('fire_breath', 0.1), false);
    assert.equal(
      clipEmitsDragonBreath('fire_breath', DRAGON_GROUND_BREATH_ACTIVE_WINDOW[0] - 0.02),
      false
    );
    assert.equal(
      clipEmitsDragonBreath('fire_breath', DRAGON_GROUND_BREATH_ACTIVE_WINDOW[0] + 0.05),
      true
    );
    assert.equal(clipEmitsDragonBreath('fire_breath', 0.95), false);

    assert.equal(clipEmitsDragonBreath('fire_breath_air'), true);
    assert.equal(clipEmitsDragonBreath('fire_breath_air', 0.1), false);
    assert.equal(
      clipEmitsDragonBreath('fire_breath_air', DRAGON_AIR_BREATH_ACTIVE_WINDOW[0] + 0.05),
      true
    );

    assert.equal(clipEmitsDragonBreath('fly_loop'), false);
    assert.equal(clipEmitsDragonBreath('takeoff'), false);
    assert.equal(clipEmitsDragonBreath('attack_claw'), false);
    assert.equal(clipEmitsDragonBreath('attack_ground_slam'), false);
    assert.equal(clipEmitsDragonBreath('roar'), false);
    assert.equal(clipEmitsDragonBreath(null), false);
  });
});
