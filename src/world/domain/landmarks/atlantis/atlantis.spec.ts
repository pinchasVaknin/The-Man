// ============================================================================
// MODULE: World / Domain / Landmarks / Atlantis / Unit Tests
// DESIGN: Validates Deep-Sea Atlantis sunken crater seabed, Dry Force-Dome water
//         exclusion, swimming-to-walking transition, 4 gateway clearances, Colosseum
//         stepped tiers, Sovereign Vault boss gating, and collider audit integrity.
// ============================================================================

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ATLANTIS_CHESTS,
  ATLANTIS_DEAD_KING_STATUE_POS,
  ATLANTIS_NORTH_CITADEL_POS,
  ATLANTIS_POSEIDON_STATUE_POS,
  ATLANTIS_SOLID_BOXES,
  ATLANTIS_THRONE_DAIS,
  RUINED_ATLANTIS_POS,
  WATER_LEVEL,
  atlantisDomeCeilingYAt,
  atlantisMinimapColorAt,
  atlantisTerrainHeightAt,
  atlantisWalkableHeightAt,
  atlantisWaterSurfaceAt,
  createInitialPlayerState,
  findNearestWorldChest,
  getWaterSurfaceHeightAt,
  groundHeightAt,
  isAtlantisBossDefeated,
  isInsideAtlantisDryDome,
  isInsideAtlantisSubmergedZone,
  pointInsideSolidBuildingBox,
  setAtlantisBossDefeated,
  stepPlayerPhysics,
  validateWorldEntityColliders,
} from '../../../terrainMath';
import { isNavigableOceanForShip, walkableHeightAt } from '../../../systems/terrainAndBiomeSystem';

test('atlantisTerrainAndWater_DeepSeabedAndDryDomeAirPocket', () => {
  // Deep ocean floor carve reaches -32m around Atlantis while preserving surrounding ocean depth
  const seabedSample = atlantisTerrainHeightAt(RUINED_ATLANTIS_POS.x + 62.0, RUINED_ATLANTIS_POS.z, -14.0);
  assert.ok(seabedSample <= -30.5, `Expected sunken Atlantis seabed <= -30.5m, got ${seabedSample}`);
  assert.ok(
    groundHeightAt(RUINED_ATLANTIS_POS.x, RUINED_ATLANTIS_POS.z) <= -31.5,
    'Center crater under Colosseum must sit at deep -32m seabed'
  );

  // Inside the protective dome, water surface is excluded (null)
  assert.equal(isInsideAtlantisDryDome(RUINED_ATLANTIS_POS.x, RUINED_ATLANTIS_POS.z, -26.0), true);
  assert.equal(atlantisWaterSurfaceAt(RUINED_ATLANTIS_POS.x, RUINED_ATLANTIS_POS.z, -26.0), null);
  assert.equal(getWaterSurfaceHeightAt(RUINED_ATLANTIS_POS.x, RUINED_ATLANTIS_POS.z, -25.0), null);

  // Above the exterior dome shell and out in the sunken plaza, ocean water remains active
  const ceilCenter = atlantisDomeCeilingYAt(RUINED_ATLANTIS_POS.x, RUINED_ATLANTIS_POS.z)!;
  assert.ok(Math.abs(ceilCenter - RUINED_ATLANTIS_POS.domeApexY) < 0.05);
  assert.equal(isInsideAtlantisDryDome(RUINED_ATLANTIS_POS.x, RUINED_ATLANTIS_POS.z, ceilCenter + 1.0), false);
  assert.equal(getWaterSurfaceHeightAt(RUINED_ATLANTIS_POS.x, RUINED_ATLANTIS_POS.z, ceilCenter + 1.0), WATER_LEVEL);
  assert.equal(isInsideAtlantisSubmergedZone(RUINED_ATLANTIS_POS.x - 62.0, RUINED_ATLANTIS_POS.z, -24.0), true);
  assert.equal(getWaterSurfaceHeightAt(RUINED_ATLANTIS_POS.x - 62.0, RUINED_ATLANTIS_POS.z, -24.0), WATER_LEVEL);

  // Ships can sail freely over the submerged metropolis, while clearing only the small surface mooring dock
  assert.equal(isNavigableOceanForShip(RUINED_ATLANTIS_POS.x, RUINED_ATLANTIS_POS.z), true);
  assert.equal(isNavigableOceanForShip(RUINED_ATLANTIS_POS.dockX + 2.0, RUINED_ATLANTIS_POS.dockZ), false);
});

test('atlantisWalkableAndGateways_FourEntrancesTiersDaisAndMonumentsClear', () => {
  // Arena floor & North Throne Dais steps
  const floor = walkableHeightAt(RUINED_ATLANTIS_POS.x, RUINED_ATLANTIS_POS.z, -26.0);
  assert.equal(floor.height, RUINED_ATLANTIS_POS.arenaFloorY);
  const daisTop = walkableHeightAt(ATLANTIS_THRONE_DAIS.x, ATLANTIS_THRONE_DAIS.z, -25.0);
  assert.equal(daisTop.height, ATLANTIS_THRONE_DAIS.topY);

  // 6 Colosseum seating tiers step upward by +0.50m (< 0.56m max step-up)
  const lowTier = atlantisWalkableHeightAt(RUINED_ATLANTIS_POS.x + 39.0, RUINED_ATLANTIS_POS.z + 10.0, -25.5);
  const highTier = atlantisWalkableHeightAt(RUINED_ATLANTIS_POS.x + 45.2, RUINED_ATLANTIS_POS.z + 10.0, -23.0);
  assert.ok(lowTier && highTier && highTier.height > lowTier.height);

  // All 4 Cardinal Gateways remain unobstructed for player passage at chest height
  const midR = (RUINED_ATLANTIS_POS.colosseumWallInnerR + RUINED_ATLANTIS_POS.colosseumWallOuterR) * 0.5;
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ] as const;
  for (const [nx, nz] of dirs) {
    const gx = RUINED_ATLANTIS_POS.x + nx * midR;
    const gz = RUINED_ATLANTIS_POS.z + nz * midR;
    const hitBox = ATLANTIS_SOLID_BOXES.some((b) =>
      pointInsideSolidBuildingBox(gx, gz, 0.35, b)
    );
    assert.equal(hitBox, false, `Cardinal gateway (${nx}, ${nz}) must stay unobstructed`);
  }

  // North Citadel Terrace, Poseidon Acropolis & Dead King Memorial Terrace exist
  const citadelWalk = walkableHeightAt(ATLANTIS_NORTH_CITADEL_POS.x + 9.0, ATLANTIS_NORTH_CITADEL_POS.z, -24.5);
  assert.equal(citadelWalk.height, ATLANTIS_NORTH_CITADEL_POS.terraceTopY);
  const poseidonWalk = walkableHeightAt(
    ATLANTIS_POSEIDON_STATUE_POS.x - 9.0,
    ATLANTIS_POSEIDON_STATUE_POS.z + 9.0,
    -24.5
  );
  assert.equal(poseidonWalk.height, ATLANTIS_POSEIDON_STATUE_POS.terraceTopY);
  const deadKingWalk = walkableHeightAt(
    ATLANTIS_DEAD_KING_STATUE_POS.x + 8.0,
    ATLANTIS_DEAD_KING_STATUE_POS.z,
    -26.0
  );
  assert.equal(deadKingWalk.height, RUINED_ATLANTIS_POS.arenaFloorY);

  assert.ok(atlantisMinimapColorAt(RUINED_ATLANTIS_POS.x, RUINED_ATLANTIS_POS.z) !== null);
});

test('atlantisPhysicsTransition_SwimsOutsideViaductAndWalksDryInsideDome', () => {
  const player = createInitialPlayerState();
  const neutralInput = {
    forward: 0,
    right: 0,
    jumpPressed: false,
    jumpHeld: false,
    sprint: false,
    relaxed: false,
    lookYawDelta: 0,
    lookPitchDelta: 0,
  };

  // 1. Outside West Gateway over the sunken viaduct -> player swims in deep water
  player.x = RUINED_ATLANTIS_POS.x - 62.0;
  player.y = -24.0;
  player.z = RUINED_ATLANTIS_POS.z;
  player.vy = 0;
  stepPlayerPhysics(player, neutralInput, [], 1 / 60);
  assert.equal(player.isSwimming, true, 'Player over sunken Atlantis viaduct outside Dome must swim');
  assert.equal(player.inWater, true);

  // 2. Stepping past the West Gateway threshold inside the Force-Dome -> switches cleanly to normal dry walking
  player.x = RUINED_ATLANTIS_POS.x - 24.0;
  player.y = RUINED_ATLANTIS_POS.arenaFloorY + 0.1;
  player.z = RUINED_ATLANTIS_POS.z;
  player.vy = 0;
  for (let i = 0; i < 6; i++) {
    stepPlayerPhysics(player, neutralInput, [], 1 / 60);
  }
  assert.equal(player.isSwimming, false, 'Inside Dry Dome player must walk normally instead of swimming');
  assert.equal(player.inWater, false);
  assert.equal(player.onGround, true);
  assert.ok(Math.abs(player.y - RUINED_ATLANTIS_POS.arenaFloorY) < 0.05);
});

test('atlantisGodModeFlight_DivesSmoothlyUnderwaterAndLandsInsideDryDome', () => {
  const player = createInitialPlayerState();
  player.isFlying = true;
  player.x = RUINED_ATLANTIS_POS.x - 62.0; // over sunken West Viaduct outside Dome
  player.y = 4.0;
  player.z = RUINED_ATLANTIS_POS.z;
  player.vy = 0;

  const diveInput = {
    forward: 0,
    right: 0,
    jumpPressed: false,
    jumpHeld: false,
    sprint: false,
    relaxed: true, // Ctrl descends in flight
    lookYawDelta: 0,
    lookPitchDelta: 0,
  };

  // Hold Ctrl for ~2.5s to dive straight through ocean surface (y=0) down below -15m
  for (let i = 0; i < 150; i++) {
    stepPlayerPhysics(player, diveInput, [], 1 / 60);
  }
  assert.ok(player.y < -15.0, `God-mode flight should dive deep underwater, got y=${player.y}`);
  assert.equal(player.isFlying, true, 'Underwater diving must preserve God-mode flight');
  assert.equal(player.isSwimming, false, 'God-mode flight must override swimming');
  assert.equal(player.inWater, true, 'Underwater tint/state must stay active while diving below y=0');

  // Continue diving down to sunken viaduct floor: hovering over submerged floor must NOT kick player out of flight
  for (let i = 0; i < 90; i++) {
    stepPlayerPhysics(player, diveInput, [], 1 / 60);
  }
  assert.equal(player.isFlying, true, 'Touching submerged ocean/viaduct floor must not cancel flight');

  // Inside Dry Dome Arena, descending to dry arena floor cleanly lands onto feet
  player.x = RUINED_ATLANTIS_POS.x;
  player.z = RUINED_ATLANTIS_POS.z;
  player.y = RUINED_ATLANTIS_POS.arenaFloorY + 0.08;
  player.vy = -1.0;
  stepPlayerPhysics(player, diveInput, [], 1 / 60);
  assert.equal(player.isFlying, false, 'Landing on dry Arena floor inside Dome must exit flight');
  assert.equal(player.onGround, true);
  assert.equal(player.inWater, false);
});

test('atlantisBossVaultAndColliders_VaultUnlocksAfterBossAndCollidersPassAudit', () => {
  setAtlantisBossDefeated(false);
  const vaultChest = ATLANTIS_CHESTS.find((c) => c.id === 'chest-atlantis-sovereign-vault')!;
  assert.equal(
    findNearestWorldChest(vaultChest.x, vaultChest.y, vaultChest.z, []),
    null,
    'Sovereign Abyssal Vault Chest must remain sealed while Lord Thalassar lives'
  );

  setAtlantisBossDefeated(true);
  assert.equal(isAtlantisBossDefeated(), true);
  assert.equal(
    findNearestWorldChest(vaultChest.x, vaultChest.y, vaultChest.z, [])?.id,
    'chest-atlantis-sovereign-vault'
  );
  setAtlantisBossDefeated(false);

  const report = validateWorldEntityColliders();
  assert.equal(report.valid, true, `Unexpected collider audit errors: ${JSON.stringify(report.errors)}`);
});
