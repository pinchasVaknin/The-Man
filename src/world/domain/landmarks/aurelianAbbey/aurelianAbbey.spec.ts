// ============================================================================
// MODULE: World / Domain / Landmarks / Aurelian Abbey / Unit Tests
// DESIGN: Validates coastal trail, cliff carving, 5-arch viaduct bridge, walkable
//         tiers/stairs/hatch, water basins & navigable ocean, roof shelter, doors,
//         ladder, bed, archery targets, spyglass, [2, 1, 3] carillon puzzle, vault
//         chest gating, save/load round-trip, koi pond, and collider integrity.
// ============================================================================

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ABBEY_ARCHERY_TARGETS,
  ABBEY_CARILLON_SOLUTION,
  ABBEY_SUMMIT_TELESCOPE,
  ARCHERY_TARGETS,
  AURELIAN_ABBEY_BEDS,
  AURELIAN_ABBEY_CARILLONS,
  AURELIAN_ABBEY_CHESTS,
  AURELIAN_ABBEY_DOORS,
  AURELIAN_ABBEY_LADDER,
  AURELIAN_ABBEY_POS,
  SKY_TELESCOPES,
  activateAbbeyCarillon,
  aurelianAbbeyBridgeHeightAt,
  aurelianAbbeyMinimapColorAt,
  aurelianAbbeyRoofHeightAt,
  aurelianAbbeyTerrainHeightAt,
  aurelianAbbeyWalkableHeightAt,
  aurelianAbbeyWaterSurfaceAt,
  closedAbbeyVaultGates,
  exportAbbeySanctumPuzzleState,
  findLookedAtWatchtowerLadder,
  findNearestAbbeyCarillon,
  findNearestBed,
  findNearestFortressDoor,
  findNearestSkyTelescope,
  findNearestWorldChest,
  findWatchtowerLadderAt,
  getAbbeySanctumPuzzleState,
  getLadderById,
  getSkyTelescope,
  groundHeightAt,
  hillToAbbeyTrailInfoAt,
  importAbbeySanctumPuzzleState,
  isAbbeyVaultUnlocked,
  isInsideAurelianAbbeyNoSnowZone,
  resolveBestLookedAtInteraction,
  resetAbbeySanctumPuzzles,
  telescopeViewFor,
  validateWorldEntityColliders,
} from '../../../terrainMath';
import { isNavigableOceanForShip, northernSnowZoneFactorAt, walkableHeightAt } from '../../../systems/terrainAndBiomeSystem';
import { getNearbyArcheryTargets } from '../../../systems/combatAndInventorySystem';
import { ENCLOSED_KOI_PONDS, findKoiPond } from '../../../systems/koiPonds';
import {
  applyWorldSnapshotToLiveSystems,
  captureCurrentWorldSnapshot,
  getDefaultWorldBaseline,
  resetLiveWorldToFreshBaseline,
} from '../../../systems/worldSaveManager';

test('aurelianAbbeyTerrain_ShapesTrailThresholdCoveAndNoSnowZone', () => {
  const approachGround = groundHeightAt(252.0, -540.0);
  assert.ok(
    Math.abs(approachGround - AURELIAN_ABBEY_POS.approachY) < 0.35,
    `Cliff threshold plaza (${approachGround}) must level at ${AURELIAN_ABBEY_POS.approachY}m`
  );

  const trailMid = hillToAbbeyTrailInfoAt(220.0, -456.0);
  assert.ok(trailMid.dist < 0.5, 'Coastal lantern trail waypoint (220, -456) must sit squarely on trail');

  const courtyardSubSoil = aurelianAbbeyTerrainHeightAt(330.0, -542.0, 2.0);
  assert.ok(
    courtyardSubSoil <= AURELIAN_ABBEY_POS.courtyardY - 0.15,
    `Terrain bedrock (${courtyardSubSoil}) must stay safely beneath Courtyard paving (${AURELIAN_ABBEY_POS.courtyardY}m)`
  );

  assert.equal(isInsideAurelianAbbeyNoSnowZone(AURELIAN_ABBEY_POS.x, AURELIAN_ABBEY_POS.z), true);
  assert.equal(northernSnowZoneFactorAt(AURELIAN_ABBEY_POS.x, AURELIAN_ABBEY_POS.z), 0);
});

test('aurelianAbbeyWalkableAndWater_ViaductQuayNymphaeumStairsHatchAndRoofsWork1to1', () => {
  const bridgeMid = aurelianAbbeyWalkableHeightAt(284.0, -540.0, 19.5);
  assert.ok(bridgeMid && bridgeMid.height > 19.5 && bridgeMid.height < 21.5, 'Viaduct mid-span crowns smoothly');
  assert.ok(aurelianAbbeyBridgeHeightAt(260.0) !== null);

  const quayDeck = walkableHeightAt(319.0, -485.0, 2.0);
  assert.equal(quayDeck.height, AURELIAN_ABBEY_POS.quayY);
  assert.equal(isNavigableOceanForShip(319.0, -485.0), false, 'Sea-Quay stone footprint blocks ships');
  assert.equal(isNavigableOceanForShip(319.0, -472.0), true, 'Open ocean directly south of Sea-Quay is sailable');

  const nymDeck = aurelianAbbeyWalkableHeightAt(316.0, -515.0, 3.6);
  assert.equal(nymDeck?.height, AURELIAN_ABBEY_POS.nymphaeumY);
  assert.equal(
    aurelianAbbeyWaterSurfaceAt(AURELIAN_ABBEY_POS.nymphaeumPoolX, AURELIAN_ABBEY_POS.nymphaeumPoolZ, 3.2),
    AURELIAN_ABBEY_POS.nymphaeumPoolWaterY
  );
  assert.ok(
    ENCLOSED_KOI_PONDS.some((p) => p.id === 'abbey-nymphaeum-pond'),
    'Nymphaeum Koi Pool must be registered in ENCLOSED_KOI_PONDS'
  );
  const nymPond = findKoiPond('abbey-nymphaeum-pond');
  assert.ok(nymPond && nymPond.fishCount === 8);
  assert.ok(
    nymPond.columnAt(AURELIAN_ABBEY_POS.nymphaeumPoolX, AURELIAN_ABBEY_POS.nymphaeumPoolZ, 3.4) !== null
  );

  // Coastal stair 3.4m -> 14.0m
  const csLow = aurelianAbbeyWalkableHeightAt(305.0, -508.0, 5.2);
  const csHigh = aurelianAbbeyWalkableHeightAt(305.0, -524.0, 12.2);
  assert.ok(csLow && csHigh && csLow.height < csHigh.height);

  // Grand Degre stair 14.0m -> 22.0m
  const gdLow = aurelianAbbeyWalkableHeightAt(334.0, -540.0, 16.0);
  const gdHigh = aurelianAbbeyWalkableHeightAt(344.0, -540.0, 21.0);
  assert.ok(gdLow && gdHigh && gdLow.height < gdHigh.height);

  // Scriptorium roof vs interior
  assert.equal(aurelianAbbeyRoofHeightAt(327.0, -556.0), AURELIAN_ABBEY_POS.scriptoriumRoofY);
  assert.equal(aurelianAbbeyRoofHeightAt(378.0, -540.0), AURELIAN_ABBEY_POS.naveRoofY);

  // Bell-spire summit deck & ladder hatch cutout
  const onSpire = aurelianAbbeyWalkableHeightAt(362.5, -556.0, 33.4);
  assert.equal(onSpire?.height, AURELIAN_ABBEY_POS.bellSpireDeckY);

  const inHatch = aurelianAbbeyWalkableHeightAt(
    AURELIAN_ABBEY_LADDER.ladderX,
    AURELIAN_ABBEY_LADDER.ladderZ,
    33.4
  );
  assert.equal(
    inHatch?.height,
    AURELIAN_ABBEY_POS.cloisterY,
    'Bell-spire ladder hatch must remain open down to the Cloister terrace'
  );

  assert.equal(
    aurelianAbbeyWaterSurfaceAt(AURELIAN_ABBEY_POS.cloisterWellX, AURELIAN_ABBEY_POS.cloisterWellZ, 22.2),
    AURELIAN_ABBEY_POS.cloisterWellWaterY
  );
  assert.ok(aurelianAbbeyMinimapColorAt(326.0, -515.0) !== null);
});

test('aurelianAbbeyInteractables_DoorsLadderBedArcheryTargetsAndSpyglassResolve', () => {
  assert.equal(AURELIAN_ABBEY_DOORS.length, 3);
  const seaGate = findNearestFortressDoor(308.0, AURELIAN_ABBEY_POS.courtyardY, -540.0, Math.PI / 2);
  assert.equal(seaGate?.id, 'abbey-seagate-door');

  const scriptDoor = findNearestFortressDoor(327.0, AURELIAN_ABBEY_POS.scriptoriumFloorY, -549.2, 0);
  assert.equal(scriptDoor?.id, 'abbey-scriptorium-door');

  const naveDoor = findNearestFortressDoor(369.5, AURELIAN_ABBEY_POS.naveFloorY, -540.0, Math.PI / 2);
  assert.equal(naveDoor?.id, 'abbey-nave-door');

  const lad = getLadderById(AURELIAN_ABBEY_LADDER.id);
  assert.equal(lad?.id, 'abbey-belltower-ladder');
  assert.equal(
    findWatchtowerLadderAt(AURELIAN_ABBEY_LADDER.standX, AURELIAN_ABBEY_LADDER.standZ)?.id,
    AURELIAN_ABBEY_LADDER.id
  );
  assert.equal(
    findLookedAtWatchtowerLadder(
      362.5,
      AURELIAN_ABBEY_POS.cloisterY,
      AURELIAN_ABBEY_LADDER.standZ,
      0
    )?.id,
    AURELIAN_ABBEY_LADDER.id
  );

  const bed = findNearestBed(AURELIAN_ABBEY_BEDS[0].x, AURELIAN_ABBEY_BEDS[0].y, AURELIAN_ABBEY_BEDS[0].z);
  assert.equal(bed?.id, 'bed-abbey-scriptorium');

  assert.equal(ARCHERY_TARGETS.length, 4, 'Must preserve global Archery target count');
  for (const tgt of ABBEY_ARCHERY_TARGETS) {
    const matches = getNearbyArcheryTargets(tgt.x, tgt.z);
    assert.ok(
      matches.some((m) => m.id === tgt.id),
      `Spatial archery target grid must include ${tgt.id}`
    );
  }

  assert.equal(SKY_TELESCOPES.length, 3, 'Must preserve Skybound Isles telescope array length');
  const scope = getSkyTelescope(ABBEY_SUMMIT_TELESCOPE.id);
  assert.ok(scope);
  assert.equal(
    findNearestSkyTelescope(
      ABBEY_SUMMIT_TELESCOPE.x,
      ABBEY_SUMMIT_TELESCOPE.y,
      ABBEY_SUMMIT_TELESCOPE.z
    )?.id,
    ABBEY_SUMMIT_TELESCOPE.id
  );
  const view = telescopeViewFor(scope);
  assert.ok(view.lookX > ABBEY_SUMMIT_TELESCOPE.x);
});

test('aurelianAbbeyPuzzle_Carillons213UnlockTideVaultChestAndPersist', () => {
  const baseline = getDefaultWorldBaseline('survival');
  const mockPlayer = { ...baseline.player, openedChestIds: [] as string[] } as never;
  const openDoors = new Set<string>();
  resetLiveWorldToFreshBaseline('survival', mockPlayer, [], [], openDoors);
  resetAbbeySanctumPuzzles();

  assert.equal(isAbbeyVaultUnlocked(), false);
  assert.equal(closedAbbeyVaultGates().length, 1);

  const vaultChest = AURELIAN_ABBEY_CHESTS.find((c) => c.id === 'chest-abbey-vault')!;
  assert.equal(
    findNearestWorldChest(vaultChest.x, vaultChest.y, vaultChest.z, []),
    null,
    'Abbey Vault chest must remain inaccessible until Carillons match [2, 1, 3]'
  );

  const c0 = AURELIAN_ABBEY_CARILLONS[0];
  assert.equal(findNearestAbbeyCarillon(c0.x, c0.y, c0.z)?.id, c0.id);
  const looked = resolveBestLookedAtInteraction(c0.x, c0.y, c0.z + 1.4, 0, 0);
  assert.equal(looked.kind, 'abbey_carillon');
  assert.equal(looked.abbeyCarillon?.id, c0.id);

  for (let i = 0; i < ABBEY_CARILLON_SOLUTION[0]; i++) activateAbbeyCarillon(AURELIAN_ABBEY_CARILLONS[0].id);
  for (let i = 0; i < ABBEY_CARILLON_SOLUTION[1]; i++) activateAbbeyCarillon(AURELIAN_ABBEY_CARILLONS[1].id);
  const stepA = activateAbbeyCarillon(AURELIAN_ABBEY_CARILLONS[2].id);
  assert.equal(stepA?.unlockedNow, false);
  const stepB = activateAbbeyCarillon(AURELIAN_ABBEY_CARILLONS[2].id);
  assert.equal(stepB?.unlockedNow, false);
  const unlockRes = activateAbbeyCarillon(AURELIAN_ABBEY_CARILLONS[2].id);
  assert.equal(unlockRes?.unlockedNow, true);

  assert.equal(isAbbeyVaultUnlocked(), true);
  assert.equal(closedAbbeyVaultGates().length, 0);
  assert.equal(
    findNearestWorldChest(vaultChest.x, vaultChest.y, vaultChest.z, [])?.id,
    'chest-abbey-vault'
  );

  const snap = captureCurrentWorldSnapshot('survival', mockPlayer, [], [], openDoors, 12.0);
  assert.deepEqual(snap.abbeySanctumPuzzle?.chimes, [2, 1, 3]);
  assert.equal(snap.abbeySanctumPuzzle?.vaultUnlocked, true);

  resetAbbeySanctumPuzzles();
  assert.equal(isAbbeyVaultUnlocked(), false);

  applyWorldSnapshotToLiveSystems(snap, mockPlayer, [], [], openDoors);
  assert.equal(isAbbeyVaultUnlocked(), true);
  assert.deepEqual(getAbbeySanctumPuzzleState().chimes, [2, 1, 3]);

  const exported = exportAbbeySanctumPuzzleState();
  importAbbeySanctumPuzzleState({ chimes: [0, 0, 0], vaultUnlocked: false });
  assert.equal(isAbbeyVaultUnlocked(), false);
  importAbbeySanctumPuzzleState(exported);
  assert.equal(isAbbeyVaultUnlocked(), true);

  resetLiveWorldToFreshBaseline('survival', mockPlayer, [], [], openDoors);
});

test('aurelianAbbeyColliders_PassWorldColliderAudit', () => {
  const report = validateWorldEntityColliders();
  assert.equal(report.valid, true, `Unexpected collider audit errors: ${JSON.stringify(report.errors)}`);
});
