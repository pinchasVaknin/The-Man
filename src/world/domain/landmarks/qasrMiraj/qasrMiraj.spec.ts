// ============================================================================
// MODULE: World / Domain / Landmarks / Qasr Al-Miraj / Unit Tests
// DESIGN: Validates Spice Coast trail, Estuary 3-Arch Bridge, Rose-Canyon cliff
//         carving, 4-Arch Sea-Aqueduct, walkable tiers/stairs/hatch, Garden &
//         Paradeisos Koi pools, navigable East Quay harbor, roof shelter, doors,
//         ladder, bed, archery targets, spyglass, [3, 1, 2] astrolabe puzzle,
//         vault chest gating, save/load round-trip, and collider integrity.
// ============================================================================

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ARCHERY_TARGETS,
  MIRAJ_ARCHERY_TARGETS,
  MIRAJ_ASTROLABE_SOLUTION,
  MIRAJ_SUMMIT_TELESCOPE,
  QASR_MIRAJ_ASTROLABES,
  QASR_MIRAJ_BEDS,
  QASR_MIRAJ_CHESTS,
  QASR_MIRAJ_DOORS,
  QASR_MIRAJ_LADDER,
  QASR_MIRAJ_POS,
  SKY_TELESCOPES,
  activateMirajAstrolabe,
  closedMirajVaultGates,
  exportMirajSanctumPuzzleState,
  findLookedAtWatchtowerLadder,
  findNearestBed,
  findNearestFortressDoor,
  findNearestMirajAstrolabe,
  findNearestSkyTelescope,
  findNearestWorldChest,
  findWatchtowerLadderAt,
  getLadderById,
  getMirajSanctumPuzzleState,
  getSkyTelescope,
  groundHeightAt,
  importMirajSanctumPuzzleState,
  isMirajVaultUnlocked,
  mirajCausewayHeightAt,
  mirajEstuaryBridgeHeightAt,
  mirajTrailInfoAt,
  qasrMirajMinimapColorAt,
  qasrMirajRoofHeightAt,
  qasrMirajTerrainHeightAt,
  qasrMirajWalkableHeightAt,
  qasrMirajWaterSurfaceAt,
  resetMirajSanctumPuzzles,
  resolveBestLookedAtInteraction,
  telescopeViewFor,
  validateWorldEntityColliders,
} from '../../../terrainMath';
import { isNavigableOceanForShip, walkableHeightAt } from '../../../systems/terrainAndBiomeSystem';
import { getNearbyArcheryTargets } from '../../../systems/combatAndInventorySystem';
import { ENCLOSED_KOI_PONDS, findKoiPond } from '../../../systems/koiPonds';
import {
  applyWorldSnapshotToLiveSystems,
  captureCurrentWorldSnapshot,
  getDefaultWorldBaseline,
  resetLiveWorldToFreshBaseline,
} from '../../../systems/worldSaveManager';

test('qasrMirajTerrain_ShapesSpiceTrailHeadlandCliffsAndClampedInteriors', () => {
  const trailMid = mirajTrailInfoAt(164.0, 756.0);
  assert.ok(trailMid.dist < 0.5, 'Spice Coast trail waypoint (164, 756) must sit squarely on trail');

  const forecourtGround = groundHeightAt(320.0, 820.0);
  assert.ok(
    Math.abs(forecourtGround - (QASR_MIRAJ_POS.forecourtY - 0.18)) < 0.4,
    `Sunset Forecourt headland ground (${forecourtGround}) must level cleanly beneath 6.2m slab`
  );

  const courtyardSubSoil = qasrMirajTerrainHeightAt(434.0, 820.0, 4.0);
  assert.ok(
    courtyardSubSoil <= QASR_MIRAJ_POS.courtyardY - 0.25,
    `Courtyard bedrock (${courtyardSubSoil}) must stay safely beneath 7.8m terrace`
  );

  const treasurySubSoil = qasrMirajTerrainHeightAt(482.0, 820.0, 18.0);
  assert.ok(
    treasurySubSoil <= QASR_MIRAJ_POS.treasuryFloorY - 0.25,
    `Treasury Hall bedrock (${treasurySubSoil}) must stay safely beneath 8.2m hall floor`
  );

  const canyonPeak = qasrMirajTerrainHeightAt(504.0, 792.0, 6.0);
  assert.ok(
    canyonPeak >= 22.0,
    `Rose-Canyon cliff backdrop (${canyonPeak}) must tower above the carved palace facade`
  );
});

test('qasrMirajWalkableAndWater_BridgesQuayKoiPoolsStairsHatchAndRoofsWork1to1', () => {
  const estuaryMid = qasrMirajWalkableHeightAt(224.0, QASR_MIRAJ_POS.estuaryBridgeZ, 3.8);
  assert.ok(
    estuaryMid && estuaryMid.height > 4.2 && estuaryMid.height < 5.0,
    'Southern Estuary 3-Arch Bridge crowns cleanly across river mouth'
  );
  assert.ok(mirajEstuaryBridgeHeightAt(224.0) !== null);

  const aqueductMid = qasrMirajWalkableHeightAt(363.0, QASR_MIRAJ_POS.z, 7.6);
  assert.ok(
    aqueductMid && aqueductMid.height > 7.8 && aqueductMid.height < 8.5,
    '4-Arch Sea-Aqueduct crowns smoothly across Rose Strait'
  );
  assert.ok(mirajCausewayHeightAt(363.0) !== null);

  const quayDeck = walkableHeightAt(492.0, 867.0, 2.0);
  assert.equal(quayDeck.height, QASR_MIRAJ_POS.quayY);
  assert.equal(isNavigableOceanForShip(492.0, 867.0), false, 'East Jade Quay footprint blocks ships');
  assert.equal(isNavigableOceanForShip(532.0, 895.0), true, 'Open sea south-east of Jade Quay is sailable');

  // Courtyard North & South Koi Pools + Paradeisos Plunge Koi Pool
  assert.equal(
    qasrMirajWaterSurfaceAt(QASR_MIRAJ_POS.northPondX, QASR_MIRAJ_POS.northPondZ, 7.2),
    QASR_MIRAJ_POS.gardenPondWaterY
  );
  assert.equal(
    qasrMirajWaterSurfaceAt(QASR_MIRAJ_POS.southPondX, QASR_MIRAJ_POS.southPondZ, 7.2),
    QASR_MIRAJ_POS.gardenPondWaterY
  );
  assert.equal(
    qasrMirajWaterSurfaceAt(QASR_MIRAJ_POS.plungePoolX, QASR_MIRAJ_POS.plungePoolZ, 4.2),
    QASR_MIRAJ_POS.plungePoolWaterY
  );

  for (const pondId of [
    'miraj-north-garden-pond',
    'miraj-south-garden-pond',
    'miraj-paradeisos-pond',
  ]) {
    const pond = findKoiPond(pondId);
    assert.ok(pond && pond.fishCount === 6, `${pondId} must exist in ENCLOSED_KOI_PONDS with 6 koi`);
    assert.ok(
      ENCLOSED_KOI_PONDS.some((p) => p.id === pondId),
      `${pondId} must be registered in ENCLOSED_KOI_PONDS`
    );
  }

  // South Descent Stair (7.8m -> 4.6m)
  const stairTop = qasrMirajWalkableHeightAt(432.0, 855.0, 7.6);
  const stairFoot = qasrMirajWalkableHeightAt(432.0, 863.0, 4.9);
  assert.ok(stairTop && stairFoot && stairTop.height > stairFoot.height);

  // Diwan Library & Treasury Hypostyle Roofs
  assert.equal(qasrMirajRoofHeightAt(409.0, 794.0), QASR_MIRAJ_POS.diwanRoofY);
  assert.equal(qasrMirajRoofHeightAt(478.0, 820.0), QASR_MIRAJ_POS.treasuryRoofY);

  // Minaret Summit Balcony Deck & Open South Ladder Hatch Cutout
  const onDeck = qasrMirajWalkableHeightAt(456.0, 789.0, QASR_MIRAJ_POS.minaretDeckY);
  assert.equal(onDeck?.height, QASR_MIRAJ_POS.minaretDeckY);

  const inHatch = qasrMirajWalkableHeightAt(
    QASR_MIRAJ_LADDER.ladderX,
    QASR_MIRAJ_LADDER.ladderZ,
    QASR_MIRAJ_POS.minaretDeckY
  );
  assert.equal(
    inHatch?.height,
    QASR_MIRAJ_POS.courtyardY,
    'Minaret south ladder hatch must remain open down to the Courtyard'
  );

  assert.ok(qasrMirajMinimapColorAt(434.0, 820.0) !== null);
});

test('qasrMirajInteractables_DoorsLadderBedArcheryTargetsAndSpyglassResolve', () => {
  assert.equal(QASR_MIRAJ_DOORS.length, 3);
  const grandGate = findNearestFortressDoor(396.0, QASR_MIRAJ_POS.courtyardY, 820.0, Math.PI / 2);
  assert.equal(grandGate?.id, 'miraj-grand-gate-door');

  const diwanDoor = findNearestFortressDoor(409.0, QASR_MIRAJ_POS.diwanFloorY, 800.4, Math.PI);
  assert.equal(diwanDoor?.id, 'miraj-diwan-door');

  const treasuryDoor = findNearestFortressDoor(465.6, QASR_MIRAJ_POS.treasuryFloorY, 820.0, Math.PI / 2);
  assert.equal(treasuryDoor?.id, 'miraj-treasury-door');

  const lad = getLadderById(QASR_MIRAJ_LADDER.id);
  assert.equal(lad?.id, 'miraj-minaret-ladder');
  assert.equal(
    findWatchtowerLadderAt(QASR_MIRAJ_LADDER.standX, QASR_MIRAJ_LADDER.standZ)?.id,
    QASR_MIRAJ_LADDER.id
  );
  assert.equal(
    findLookedAtWatchtowerLadder(
      QASR_MIRAJ_LADDER.ladderX,
      QASR_MIRAJ_POS.courtyardY,
      QASR_MIRAJ_LADDER.standZ,
      0
    )?.id,
    QASR_MIRAJ_LADDER.id
  );

  const bed = findNearestBed(QASR_MIRAJ_BEDS[0].x, QASR_MIRAJ_BEDS[0].y, QASR_MIRAJ_BEDS[0].z);
  assert.equal(bed?.id, 'bed-miraj-diwan');

  assert.equal(ARCHERY_TARGETS.length, 4, 'Must preserve global Archery target count');
  for (const tgt of MIRAJ_ARCHERY_TARGETS) {
    const matches = getNearbyArcheryTargets(tgt.x, tgt.z);
    assert.ok(
      matches.some((m) => m.id === tgt.id),
      `Spatial archery target grid must include ${tgt.id}`
    );
  }

  assert.equal(SKY_TELESCOPES.length, 3, 'Must preserve Skybound Isles telescope array length');
  const scope = getSkyTelescope(MIRAJ_SUMMIT_TELESCOPE.id);
  assert.ok(scope);
  assert.equal(
    findNearestSkyTelescope(
      MIRAJ_SUMMIT_TELESCOPE.x,
      MIRAJ_SUMMIT_TELESCOPE.y,
      MIRAJ_SUMMIT_TELESCOPE.z
    )?.id,
    MIRAJ_SUMMIT_TELESCOPE.id
  );
  const view = telescopeViewFor(scope);
  assert.ok(view.lookX < MIRAJ_SUMMIT_TELESCOPE.x);
});

test('qasrMirajPuzzle_Astrolabes312UnlockTreasuryVaultChestAndPersist', () => {
  const baseline = getDefaultWorldBaseline('survival');
  const mockPlayer = { ...baseline.player, openedChestIds: [] as string[] } as never;
  const openDoors = new Set<string>();
  resetLiveWorldToFreshBaseline('survival', mockPlayer, [], [], openDoors);
  resetMirajSanctumPuzzles();

  assert.equal(isMirajVaultUnlocked(), false);
  assert.equal(closedMirajVaultGates().length, 1);

  const vaultChest = QASR_MIRAJ_CHESTS.find((c) => c.id === 'chest-miraj-vault')!;
  assert.equal(
    findNearestWorldChest(vaultChest.x, vaultChest.y, vaultChest.z, []),
    null,
    'Al-Khazneh Vault chest must remain sealed until Astrolabes align [3, 1, 2]'
  );

  const a0 = QASR_MIRAJ_ASTROLABES[0];
  assert.equal(findNearestMirajAstrolabe(a0.x, a0.y, a0.z)?.id, a0.id);
  const looked = resolveBestLookedAtInteraction(a0.x, a0.y, a0.z + 1.4, 0, 0);
  assert.equal(looked.kind, 'miraj_astrolabe');
  assert.equal(looked.mirajAstrolabe?.id, a0.id);

  for (let i = 0; i < MIRAJ_ASTROLABE_SOLUTION[0]; i++) activateMirajAstrolabe(QASR_MIRAJ_ASTROLABES[0].id);
  for (let i = 0; i < MIRAJ_ASTROLABE_SOLUTION[1]; i++) activateMirajAstrolabe(QASR_MIRAJ_ASTROLABES[1].id);
  const stepA = activateMirajAstrolabe(QASR_MIRAJ_ASTROLABES[2].id);
  assert.equal(stepA?.unlockedNow, false);
  const unlockRes = activateMirajAstrolabe(QASR_MIRAJ_ASTROLABES[2].id);
  assert.equal(unlockRes?.unlockedNow, true);

  assert.equal(isMirajVaultUnlocked(), true);
  assert.equal(closedMirajVaultGates().length, 0);
  assert.equal(
    findNearestWorldChest(vaultChest.x, vaultChest.y, vaultChest.z, [])?.id,
    'chest-miraj-vault'
  );

  const snap = captureCurrentWorldSnapshot('survival', mockPlayer, [], [], openDoors, 12.0);
  assert.deepEqual(snap.mirajSanctumPuzzle?.astrolabes, [3, 1, 2]);
  assert.equal(snap.mirajSanctumPuzzle?.vaultUnlocked, true);

  resetMirajSanctumPuzzles();
  assert.equal(isMirajVaultUnlocked(), false);

  applyWorldSnapshotToLiveSystems(snap, mockPlayer, [], [], openDoors);
  assert.equal(isMirajVaultUnlocked(), true);
  assert.deepEqual(getMirajSanctumPuzzleState().astrolabes, [3, 1, 2]);

  const exported = exportMirajSanctumPuzzleState();
  importMirajSanctumPuzzleState({ astrolabes: [0, 0, 0], vaultUnlocked: false });
  assert.equal(isMirajVaultUnlocked(), false);
  importMirajSanctumPuzzleState(exported);
  assert.equal(isMirajVaultUnlocked(), true);

  resetLiveWorldToFreshBaseline('survival', mockPlayer, [], [], openDoors);
});

test('qasrMirajColliders_PassWorldColliderAudit', () => {
  const report = validateWorldEntityColliders();
  assert.equal(report.valid, true, `Unexpected collider audit errors: ${JSON.stringify(report.errors)}`);
});
