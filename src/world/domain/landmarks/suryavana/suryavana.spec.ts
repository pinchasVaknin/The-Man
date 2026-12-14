// ============================================================================
// MODULE: World / Domain / Landmarks / Suryavana / Unit Tests
// DESIGN: AAA verification suite for Suryavana spatial integrity, multi-tier
//         Stepwell descent math, Hawa Mahal 2-story access, Samrat Yantra Sundial,
//         Solar Astrolabe puzzle & Garbhagriha Sun-Vault gate, collision parity,
//         water basin & terrain clamping, and full world registry validation (AAA)
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  SURYAVANA_ASTROLABES,
  SURYAVANA_ARCHERY_TARGETS,
  SURYAVANA_CHESTS,
  SURYAVANA_DOORS,
  SURYAVANA_LADDER,
  SURYAVANA_POS,
  SURYAVANA_SUMMIT_TELESCOPE,
} from './suryavanaLayout';
import {
  SURYAVANA_SOLID_BOXES,
  SURYAVANA_VAULT_GATE_BOX,
} from './suryavanaColliders';
import {
  SURYAVANA_ASTROLABE_SOLUTION,
  activateSuryavanaAstrolabe,
  closedSuryavanaVaultGates,
  exportSuryavanaSanctumPuzzleState,
  findNearestSuryavanaAstrolabe,
  getSuryavanaSanctumPuzzleState,
  importSuryavanaSanctumPuzzleState,
  isSuryavanaVaultUnlocked,
  resetSuryavanaSanctumPuzzles,
} from './suryavanaPuzzles';
import {
  suryavanaAscentRampHeightAt,
  suryavanaMinimapColorAt,
  suryavanaRoofHeightAt,
  suryavanaSundialRampHeightAt,
  suryavanaTerrainHeightAt,
  suryavanaTrailInfoAt,
  suryavanaWalkableHeightAt,
  suryavanaWaterSurfaceAt,
} from './suryavanaSurface';
import {
  CHINESE_FORTRESS_POS,
  DESERT_PYRAMID_SANCTUARY_POS,
  HRAFNSGORGE_POS,
  PLAYABLE_RADIUS,
  QASR_MIRAJ_POS,
  SOUTHERN_DRAGON_RUINS_POS,
  VOLCANO_SANCTUM_POS,
  validateWorldEntityColliders,
} from '../../landmarksRegistry';
import {
  getNearbyArcheryTargets,
} from '../../../systems/combatAndInventorySystem';
import { findNearestBed, WORLD_CHESTS } from '../interactionLandmarks';
import { getSkyTelescope } from '../skyboundIsles/skyTelescopes';
// #endregion

// ======================== GEOGRAPHY & CLEARANCE TESTS ======================== \\
// #region Geography & Clearance
test('Suryavana sits in an untouched Far-West Sun-Mesa region far from every existing landmark', () => {
  const r = Math.hypot(SURYAVANA_POS.x, SURYAVANA_POS.z);
  assert.ok(r < PLAYABLE_RADIUS - 250, `Expected Suryavana well inside playable radius, got r=${r}`);

  const peers = [
    ['Volcano Sanctum', VOLCANO_SANCTUM_POS],
    ['Desert Pyramid', DESERT_PYRAMID_SANCTUARY_POS],
    ['Southern Dragon Ruins', SOUTHERN_DRAGON_RUINS_POS],
    ['Chinese Fortress', CHINESE_FORTRESS_POS],
    ['Qasr Al-Miraj', QASR_MIRAJ_POS],
    ['Hrafnsgorge', HRAFNSGORGE_POS],
  ] as const;

  for (const [name, p] of peers) {
    const d = Math.hypot(SURYAVANA_POS.x - p.x, SURYAVANA_POS.z - p.z);
    assert.ok(d >= 300, `Expected >=300m separation from ${name}, got ${d.toFixed(1)}m`);
  }
});

test('Amber Caravan Pilgrim Trail and East Ascent Ramp connect smoothly from desert to 14m mesa', () => {
  const startTrail = suryavanaTrailInfoAt(-515.0, 300.0);
  const footTrail = suryavanaTrailInfoAt(SURYAVANA_POS.rampFootX, SURYAVANA_POS.z);
  assert.ok(startTrail.dist < 0.2, 'Trail should touch western desert approach');
  assert.ok(footTrail.dist < 0.2, 'Trail should touch East Ascent Ramp foot');

  const rampFoot = suryavanaAscentRampHeightAt(SURYAVANA_POS.rampFootX);
  const rampMid = suryavanaAscentRampHeightAt(-791.0);
  const rampTop = suryavanaAscentRampHeightAt(SURYAVANA_POS.rampTopX);
  assert.ok(rampFoot !== null && Math.abs(rampFoot - SURYAVANA_POS.rampFootY) < 0.05);
  assert.ok(rampMid !== null && rampMid > 7.0 && rampMid < 10.0);
  assert.ok(rampTop !== null && Math.abs(rampTop - SURYAVANA_POS.plazaY) < 0.05);
});
// #endregion

// ======================== MULTI-TIER STEPWELL, PALACE & OBSERVATORY SURFACES ======================== \\
// #region Surface & Architecture Tests
test('Chand-Baori Stepwell stairs and galleries step continuously from 14m rim to 3.5m Jal Mandir quay', () => {
  const rimWalk = suryavanaWalkableHeightAt(-833.0, 290.0, 14.0);
  const flightAMid = suryavanaWalkableHeightAt(-847.0, 297.0, 13.0);
  const gal1Walk = suryavanaWalkableHeightAt(-853.0, 297.0, 11.4);
  const flightBMid = suryavanaWalkableHeightAt(-859.0, 301.0, 10.0);
  const gal2Walk = suryavanaWalkableHeightAt(-850.0, 301.0, 8.6);
  const flightCMid = suryavanaWalkableHeightAt(-868.0, 305.0, 7.2);
  const jalMandir = suryavanaWalkableHeightAt(-875.0, 315.0, 3.8);

  assert.equal(rimWalk?.height, SURYAVANA_POS.plazaY);
  assert.ok(flightAMid && flightAMid.height > 11.2 && flightAMid.height < 14.0);
  assert.equal(gal1Walk?.height, SURYAVANA_POS.gal1Y);
  assert.ok(flightBMid && flightBMid.height > 8.4 && flightBMid.height < 11.2);
  assert.equal(gal2Walk?.height, SURYAVANA_POS.gal2Y);
  assert.ok(flightCMid && flightCMid.height > 5.6 && flightCMid.height < 8.4);
  assert.equal(jalMandir?.height, SURYAVANA_POS.jalMandirY);

  const poolWater = suryavanaWaterSurfaceAt(SURYAVANA_POS.poolCenterX, SURYAVANA_POS.poolCenterZ, 3.5);
  assert.equal(poolWater, SURYAVANA_POS.poolWaterY);
  assert.ok(
    suryavanaTerrainHeightAt(SURYAVANA_POS.poolCenterX, SURYAVANA_POS.poolCenterZ, 2.0) <
      SURYAVANA_POS.poolWaterY - 1.2,
    'Terrain inside stepwell pit must be deeply excavated below pool water'
  );
});

test('Hawa Mahal 2-story interior floor, staircase, roof viewing balcony, Samrat Sundial & Minaret hatch resolve cleanly', () => {
  const groundFloor = suryavanaWalkableHeightAt(-865.0, 278.0, 14.2);
  const midStair = suryavanaWalkableHeightAt(-850.0, 271.0, 18.0);
  const roofTerrace = suryavanaWalkableHeightAt(-865.0, 278.0, 21.8);
  assert.equal(groundFloor?.height, SURYAVANA_POS.mahalFloorY);
  assert.ok(midStair && midStair.height > 17.5 && midStair.height < 18.5);
  assert.equal(roofTerrace?.height, SURYAVANA_POS.mahalRoofY);
  assert.equal(suryavanaRoofHeightAt(-865.0, 278.0), SURYAVANA_POS.mahalRoofY);

  const sundialMid = suryavanaSundialRampHeightAt(-914.0);
  const sundialSummit = suryavanaWalkableHeightAt(-935.0, 315.0, 30.0);
  assert.ok(sundialMid !== null && Math.abs(sundialMid - 22.0) < 0.05);
  assert.equal(sundialSummit?.height, SURYAVANA_POS.sundialSummitY);

  // Minaret open ladder hatch should allow climbing from below without ceiling block
  const overHatchFromBelow = suryavanaWalkableHeightAt(
    SURYAVANA_LADDER.ladderX,
    SURYAVANA_LADDER.ladderZ,
    15.0
  );
  assert.notEqual(overHatchFromBelow?.height, SURYAVANA_POS.minaretDeckY);
  const onMinaretDeck = suryavanaWalkableHeightAt(
    SURYAVANA_LADDER.topDismountX,
    SURYAVANA_LADDER.topDismountZ,
    SURYAVANA_POS.minaretDeckY
  );
  assert.equal(onMinaretDeck?.height, SURYAVANA_POS.minaretDeckY);
});
// #endregion

// ======================== PUZZLE, INTERACTABLES & COLLIDER PARITY TESTS ======================== \\
// #region Puzzle & Collider Tests
test('Navagraha Solar Astrolabes unlock Garbhagriha Sun-Seal Vault gate at [2, 3, 1] and round-trip cleanly', () => {
  resetSuryavanaSanctumPuzzles();
  assert.equal(isSuryavanaVaultUnlocked(), false);
  assert.equal(closedSuryavanaVaultGates().length, 1);

  for (let i = 0; i < SURYAVANA_ASTROLABES.length; i++) {
    const a = SURYAVANA_ASTROLABES[i];
    const found = findNearestSuryavanaAstrolabe(a.x, a.y, a.z);
    assert.equal(found?.id, a.id);
    for (let click = 0; click < SURYAVANA_ASTROLABE_SOLUTION[i]; click++) {
      activateSuryavanaAstrolabe(a.id);
    }
  }

  assert.equal(isSuryavanaVaultUnlocked(), true);
  assert.equal(closedSuryavanaVaultGates().length, 0);

  const exported = exportSuryavanaSanctumPuzzleState();
  resetSuryavanaSanctumPuzzles();
  assert.equal(isSuryavanaVaultUnlocked(), false);
  importSuryavanaSanctumPuzzleState(exported);
  assert.equal(isSuryavanaVaultUnlocked(), true);
  assert.deepEqual(getSuryavanaSanctumPuzzleState().astrolabes, [2, 3, 1]);
  resetSuryavanaSanctumPuzzles();
});

test('Suryavana chests, beds, doors, telescope, archery targets and world collider registry validate cleanly', () => {
  for (const door of SURYAVANA_DOORS) {
    assert.ok(door.maxX > door.minX && door.maxZ > door.minZ);
  }
  const bed = findNearestBed(-878.0, SURYAVANA_POS.mahalFloorY, 264.5);
  assert.equal(bed?.id, 'bed-suryavana-mahal');

  const telescope = getSkyTelescope(SURYAVANA_SUMMIT_TELESCOPE.id);
  assert.ok(telescope, 'Summit telescope must be registered in skyTelescopes.ts');

  for (const chest of SURYAVANA_CHESTS) {
    assert.ok(
      WORLD_CHESTS.some((wc) => wc.id === chest.id),
      `Chest ${chest.id} must be mounted in WORLD_CHESTS`
    );
  }

  const southTargets = getNearbyArcheryTargets(
    SURYAVANA_ARCHERY_TARGETS[0].x,
    SURYAVANA_ARCHERY_TARGETS[0].z
  );
  const northTargets = getNearbyArcheryTargets(
    SURYAVANA_ARCHERY_TARGETS[2].x,
    SURYAVANA_ARCHERY_TARGETS[2].z
  );
  const combinedIds = new Set([...southTargets, ...northTargets].map((t) => t.id));
  assert.equal(
    SURYAVANA_ARCHERY_TARGETS.filter((s) => combinedIds.has(s.id)).length,
    SURYAVANA_ARCHERY_TARGETS.length,
    'All 3 Suryavana archery targets must live in ARCHERY_TARGETS_SPATIAL_GRID'
  );

  assert.ok(SURYAVANA_SOLID_BOXES.length > 35);
  assert.ok(SURYAVANA_VAULT_GATE_BOX.maxY !== undefined && SURYAVANA_VAULT_GATE_BOX.minY !== undefined && SURYAVANA_VAULT_GATE_BOX.maxY > SURYAVANA_VAULT_GATE_BOX.minY);
  const validation = validateWorldEntityColliders();
  assert.equal(validation.valid, true, `Collider validation failed: ${validation.errors.join('; ')}`);

  assert.ok(suryavanaMinimapColorAt(SURYAVANA_POS.poolCenterX, SURYAVANA_POS.poolCenterZ));
});
// #endregion
