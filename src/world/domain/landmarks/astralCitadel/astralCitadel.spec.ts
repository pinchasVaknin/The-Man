// ============================================================================
// MODULE: World / Domain / Landmarks / Astral Citadel / Unit Tests
// DESIGN: Validates terrain shaping, moat/bridge/stair/gallery/summit surfaces,
//         doors, ladder, bed, archery targets, [3,1,2] dial puzzle, vault chest gating,
//         save/load round-trip, and collider registry integrity.
// ============================================================================

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ASTRAL_ARCHERY_TARGETS,
  ASTRAL_CITADEL_BEDS,
  ASTRAL_CITADEL_CHESTS,
  ASTRAL_CITADEL_DIALS,
  ASTRAL_CITADEL_DOORS,
  ASTRAL_CITADEL_LADDER,
  ASTRAL_CITADEL_POS,
  ASTRAL_DIAL_SOLUTION,
  ASTRAL_SUMMIT_TELESCOPE,
  SKY_TELESCOPES,
  activateAstralDial,
  astralCitadelBridgeHeightAt,
  astralCitadelMinimapColorAt,
  astralCitadelRoofHeightAt,
  astralCitadelTerrainHeightAt,
  astralCitadelWalkableHeightAt,
  astralCitadelWaterSurfaceAt,
  closedAstralVaultGates,
  exportAstralCitadelPuzzleState,
  findLookedAtWatchtowerLadder,
  findNearestAstralDial,
  findNearestBed,
  findNearestFortressDoor,
  findNearestSkyTelescope,
  findNearestWorldChest,
  findWatchtowerLadderAt,
  getAstralCitadelPuzzleState,
  getLadderById,
  getSkyTelescope,
  groundHeightAt,
  hotspringToCitadelTrailInfoAt,
  importAstralCitadelPuzzleState,
  isAstralVaultUnlocked,
  resolveBestLookedAtInteraction,
  resetAstralCitadelPuzzles,
  telescopeViewFor,
  validateWorldEntityColliders,
} from '../../../terrainMath';
import { getNearbyArcheryTargets } from '../../../systems/combatAndInventorySystem';
import {
  applyWorldSnapshotToLiveSystems,
  captureCurrentWorldSnapshot,
  getDefaultWorldBaseline,
  resetLiveWorldToFreshBaseline,
} from '../../../systems/worldSaveManager';

test('astralCitadelTerrain_ShapesTrailMoatAndCourtyardCleanly', () => {
  const approachGround = groundHeightAt(-630, -450);
  assert.ok(
    Math.abs(approachGround - ASTRAL_CITADEL_POS.approachY) < 0.25,
    `Approach ground ${approachGround} should level at ${ASTRAL_CITADEL_POS.approachY}`
  );

  const trailMid = hotspringToCitadelTrailInfoAt(-455, -362);
  assert.ok(trailMid.dist < 0.5, 'Waypoint (-455,-362) should lie squarely on the trail');

  const moatFloor = astralCitadelTerrainHeightAt(-684, -530, 31.0);
  assert.ok(
    moatFloor < ASTRAL_CITADEL_POS.moatWaterY - 1.2,
    `Moat basin floor (${moatFloor}) must sit below water (${ASTRAL_CITADEL_POS.moatWaterY})`
  );

  const plazaEarth = groundHeightAt(-630, -522);
  assert.ok(
    plazaEarth < ASTRAL_CITADEL_POS.courtyardY - 0.1,
    `Raw earth (${plazaEarth}) inside courtyard must remain below courtyard paving (${ASTRAL_CITADEL_POS.courtyardY})`
  );
});

test('astralCitadelWalkableAndWater_BridgeStairsGalleriesHatchAndRoofsWork1to1', () => {
  const bridgeMid = astralCitadelWalkableHeightAt(-630, -474, 29.0);
  assert.ok(bridgeMid && bridgeMid.height > 30.8, 'Arched viaduct mid-span should crest above 30.8m');
  assert.equal(
    astralCitadelWaterSurfaceAt(-630, -474, bridgeMid.height),
    null,
    'Walking atop viaduct bridge must not register as swimming in moat below'
  );
  assert.equal(
    astralCitadelWaterSurfaceAt(-684, -530, 26.0),
    ASTRAL_CITADEL_POS.moatWaterY,
    'Standing inside moat basin returns moat water surface'
  );
  assert.equal(
    astralCitadelWaterSurfaceAt(-630, -522, 30.0),
    ASTRAL_CITADEL_POS.fountainWaterY,
    'Stepping inside Meridian Fountain returns fountain water surface'
  );

  const stairLow = astralCitadelWalkableHeightAt(-646, -538, 30.5);
  const stairMid = astralCitadelWalkableHeightAt(-646, -542, 33.1);
  const stairHigh = astralCitadelWalkableHeightAt(-646, -547, 35.8);
  assert.ok(stairLow && stairMid && stairHigh);
  assert.ok(stairLow.height < stairMid.height && stairMid.height < stairHigh.height);

  const underGallery = astralCitadelWalkableHeightAt(-650, -556, 30.0);
  const onGallery = astralCitadelWalkableHeightAt(-650, -556, 36.2);
  assert.equal(underGallery?.height, ASTRAL_CITADEL_POS.courtyardY);
  assert.equal(onGallery?.height, ASTRAL_CITADEL_POS.upperGalleryY);

  const onSummit = astralCitadelWalkableHeightAt(-630, -556, 43.2);
  assert.equal(onSummit?.height, ASTRAL_CITADEL_POS.summitDeckY);

  const inHatchAtSummit = astralCitadelWalkableHeightAt(
    ASTRAL_CITADEL_LADDER.ladderX,
    ASTRAL_CITADEL_LADDER.ladderZ,
    43.2
  );
  assert.equal(
    inHatchAtSummit?.height,
    ASTRAL_CITADEL_POS.upperGalleryY,
    'Ladder hatch opening must NOT place solid summit floor over ladder shaft'
  );

  const rotundaRoof = astralCitadelRoofHeightAt(-630, -556);
  assert.ok(
    rotundaRoof !== null && rotundaRoof < ASTRAL_CITADEL_POS.summitDeckY,
    'Rotunda ceiling shelter must lie just under Summit Deck height'
  );
  assert.equal(
    astralCitadelRoofHeightAt(-600, -524),
    ASTRAL_CITADEL_POS.lodgeRoofY,
    "Astronomer's Lodge interior has weatherproof gable roof"
  );
  assert.ok(astralCitadelMinimapColorAt(-630, -522) !== null);
  assert.ok(astralCitadelBridgeHeightAt(-630, -474) !== null);
});

test('astralCitadelInteractables_DoorsLadderBedArcheryTargetsAndTelescopeResolve', () => {
  const mainGate = findNearestFortressDoor(-630, ASTRAL_CITADEL_POS.courtyardY, -486.0, 0);
  assert.equal(mainGate?.id, 'astral-citadel-main-gate');

  const lodgeDoor = findNearestFortressDoor(
    -609.0,
    ASTRAL_CITADEL_POS.lodgeFloorY,
    -524.0,
    -Math.PI / 2
  );
  assert.equal(lodgeDoor?.id, 'astral-lodge-door');
  assert.equal(ASTRAL_CITADEL_DOORS.length, 2);

  const lad = getLadderById(ASTRAL_CITADEL_LADDER.id);
  assert.equal(lad?.id, 'astral-observatory-ladder');
  assert.equal(
    findWatchtowerLadderAt(ASTRAL_CITADEL_LADDER.standX, ASTRAL_CITADEL_LADDER.standZ)?.id,
    ASTRAL_CITADEL_LADDER.id
  );
  assert.equal(
    findLookedAtWatchtowerLadder(
      -616.0,
      ASTRAL_CITADEL_POS.upperGalleryY,
      ASTRAL_CITADEL_LADDER.ladderZ,
      Math.PI / 2
    )?.id,
    ASTRAL_CITADEL_LADDER.id
  );

  const bed = findNearestBed(
    ASTRAL_CITADEL_BEDS[0].x,
    ASTRAL_CITADEL_BEDS[0].y,
    ASTRAL_CITADEL_BEDS[0].z
  );
  assert.equal(bed?.id, 'bed-astral-lodge');

  for (const tgt of ASTRAL_ARCHERY_TARGETS) {
    const matches = getNearbyArcheryTargets(tgt.x, tgt.z);
    assert.ok(
      matches.some((m) => m.id === tgt.id),
      `Spatial archery target grid must include ${tgt.id}`
    );
  }

  assert.equal(SKY_TELESCOPES.length, 3);
  const summitScope = getSkyTelescope(ASTRAL_SUMMIT_TELESCOPE.id);
  assert.ok(summitScope);
  assert.equal(
    findNearestSkyTelescope(
      ASTRAL_SUMMIT_TELESCOPE.x,
      ASTRAL_SUMMIT_TELESCOPE.y,
      ASTRAL_SUMMIT_TELESCOPE.z
    )?.id,
    ASTRAL_SUMMIT_TELESCOPE.id
  );
  const view = telescopeViewFor(summitScope);
  assert.ok(view.lookX > ASTRAL_SUMMIT_TELESCOPE.x, 'Summit telescope faces SE toward world skyline');
});

test('astralCitadelPuzzle_MeridianDialsUnlockVaultChestAndPersistAcrossSaves', () => {
  const baseline = getDefaultWorldBaseline('survival');
  const mockPlayer = { ...baseline.player, openedChestIds: [] as string[] } as never;
  const openDoors = new Set<string>();
  resetLiveWorldToFreshBaseline('survival', mockPlayer, [], [], openDoors);
  resetAstralCitadelPuzzles();

  assert.equal(isAstralVaultUnlocked(), false);
  assert.equal(closedAstralVaultGates().length, 1);

  const vaultChest = ASTRAL_CITADEL_CHESTS.find((c) => c.id === 'chest-astral-vault')!;
  assert.equal(
    findNearestWorldChest(vaultChest.x, vaultChest.y, vaultChest.z, []),
    null,
    'Vault reliquary chest must remain locked behind closed vault gate until puzzle is solved'
  );

  const dial0 = ASTRAL_CITADEL_DIALS[0];
  assert.equal(findNearestAstralDial(dial0.x, dial0.y, dial0.z)?.id, dial0.id);
  const looked = resolveBestLookedAtInteraction(dial0.x, dial0.y, dial0.z + 1.4, 0, 0);
  assert.equal(looked.kind, 'astral_dial');
  assert.equal(looked.astralDial?.id, dial0.id);

  for (let i = 0; i < ASTRAL_DIAL_SOLUTION[0]; i++) activateAstralDial(ASTRAL_CITADEL_DIALS[0].id);
  for (let i = 0; i < ASTRAL_DIAL_SOLUTION[1]; i++) activateAstralDial(ASTRAL_CITADEL_DIALS[1].id);
  const finalRes = activateAstralDial(ASTRAL_CITADEL_DIALS[2].id);
  assert.equal(finalRes?.unlockedNow, false);
  const unlockRes = activateAstralDial(ASTRAL_CITADEL_DIALS[2].id);
  assert.equal(unlockRes?.unlockedNow, true);

  assert.equal(isAstralVaultUnlocked(), true);
  assert.equal(closedAstralVaultGates().length, 0);
  assert.equal(
    findNearestWorldChest(vaultChest.x, vaultChest.y, vaultChest.z, [])?.id,
    'chest-astral-vault'
  );

  const snap = captureCurrentWorldSnapshot('survival', mockPlayer, [], [], openDoors, 12.0);
  assert.deepEqual(snap.astralCitadelPuzzle?.dials, [3, 1, 2]);
  assert.equal(snap.astralCitadelPuzzle?.vaultUnlocked, true);

  resetAstralCitadelPuzzles();
  assert.equal(isAstralVaultUnlocked(), false);

  applyWorldSnapshotToLiveSystems(snap, mockPlayer, [], [], openDoors);
  assert.equal(isAstralVaultUnlocked(), true);
  assert.deepEqual(getAstralCitadelPuzzleState().dials, [3, 1, 2]);

  const exported = exportAstralCitadelPuzzleState();
  importAstralCitadelPuzzleState({ dials: [0, 0, 0], vaultUnlocked: false });
  assert.equal(isAstralVaultUnlocked(), false);
  importAstralCitadelPuzzleState(exported);
  assert.equal(isAstralVaultUnlocked(), true);

  resetLiveWorldToFreshBaseline('survival', mockPlayer, [], [], openDoors);
});

test('astralCitadelColliders_PassWorldColliderAudit', () => {
  const report = validateWorldEntityColliders();
  assert.equal(report.valid, true, `Unexpected collider audit errors: ${JSON.stringify(report.errors)}`);
});
