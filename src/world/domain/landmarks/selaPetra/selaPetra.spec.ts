// ============================================================================
// MODULE: World / Domain / Landmarks / Sela Petra / Unit Tests
// DESIGN: Validates Sela-Petra spatial isolation, winding Siq continuity,
//         Ain Musa pool depth, Triclinium/Vault cavern floors, Switchback
//         Stair walkability, Obelisk ladder hatch, puzzle state machine,
//         chests, doors, archery targets & collider audit guarantees.
// ============================================================================

import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  ASTRAL_CITADEL_POS,
  SURYAVANA_POS,
  VOLCANO_SANCTUM_POS,
  SELA_ARCHERY_TARGETS,
  SELA_CONDUIT_SEALS,
  SELA_PETRA_BEDS,
  SELA_PETRA_CHESTS,
  SELA_PETRA_DOORS,
  SELA_PETRA_LADDER,
  SELA_PETRA_POS,
  SELA_PETRA_SOLID_BOXES,
  SELA_PETRA_STATUES,
  SELA_PETRA_TREES,
  SELA_SEAL_SOLUTION,
  SELA_SUMMIT_TELESCOPE,
  SELA_VAULT_GATE_BOX,
  activateSelaConduitSeal,
  closedSelaVaultGates,
  exportSelaPetraSanctumPuzzleState,
  findNearestSelaConduitSeal,
  getSelaPetraSanctumPuzzleState,
  importSelaPetraSanctumPuzzleState,
  isInsideSelaPetraNoSnowZone,
  isSelaVaultUnlocked,
  resetSelaPetraSanctumPuzzles,
  selaPetraRoofHeightAt,
  selaPetraTerrainHeightAt,
  selaPetraTrailInfoAt,
  selaPetraWalkableHeightAt,
  selaPetraWaterSurfaceAt,
} from '../../landmarksRegistry';
import { FORTRESS_DOORS, WORLD_BEDS, WORLD_CHESTS, getLadderById } from '../interactionLandmarks';
import { ARCHERY_TARGETS_SPATIAL_GRID } from '../../../systems/combatAndInventorySystem';
import { pointInsideSolidBuildingBox } from '../../collisionWorld';
import { getWaterSurfaceHeightAt, groundHeightAt } from '../../../systems/terrainAndBiomeSystem';

test('selaPetraPosition_WhenMeasuredAgainstNeighbors_ShouldBeCleanlyIsolated', () => {
  assert.ok(
    Math.hypot(SELA_PETRA_POS.x - VOLCANO_SANCTUM_POS.x, SELA_PETRA_POS.z - VOLCANO_SANCTUM_POS.z) > 350,
    'Sela-Petra must stay well clear of Volcano Sanctum'
  );
  assert.ok(
    Math.hypot(SELA_PETRA_POS.x - ASTRAL_CITADEL_POS.x, SELA_PETRA_POS.z - ASTRAL_CITADEL_POS.z) > 400,
    'Sela-Petra must stay well clear of Astral Citadel'
  );
  assert.ok(
    Math.hypot(SELA_PETRA_POS.x - SURYAVANA_POS.x, SELA_PETRA_POS.z - SURYAVANA_POS.z) > 420,
    'Sela-Petra must stay well clear of Suryavana'
  );
});

test('selaPetraSiqAndPlaza_WhenSampledAlongCorridor_ShouldStayFlatAndUnobstructed', () => {
  const siqSamples: Array<[number, number]> = [
    [-818, -165],
    [-834, -161],
    [-850, -157],
    [-868, -169],
    [-886, -165],
    [-903, -165],
  ];
  for (const [sx, sz] of siqSamples) {
    const walk = selaPetraWalkableHeightAt(sx, sz, SELA_PETRA_POS.plazaY);
    assert.ok(walk && Math.abs(walk.height - SELA_PETRA_POS.plazaY) < 0.05, `Walkable floor expected at (${sx}, ${sz})`);
    const rawH = selaPetraTerrainHeightAt(sx, sz, 25.0);
    assert.ok(rawH < SELA_PETRA_POS.plazaY - 0.3, `Terrain must be carved below plaza floor at (${sx}, ${sz})`);
    for (const box of SELA_PETRA_SOLID_BOXES) {
      if ((box.maxY ?? 99) > SELA_PETRA_POS.plazaY && (box.minY ?? 0) < SELA_PETRA_POS.plazaY + 1.8) {
        assert.equal(
          pointInsideSolidBuildingBox(sx, sz, 0.38, box),
          false,
          `Corridor centerline (${sx}, ${sz}) clipped collider ${box.id}`
        );
      }
    }
  }
  assert.ok(selaPetraTrailInfoAt(-762, -157).dist < 0.5);
});

test('selaPetraMultiLevelDecksAndHatch_WhenQueriedAcrossHeights_ShouldResolveCleanly', () => {
  // Stylobate -> Triclinium Hall -> Sealed Vault
  const hallWalk = selaPetraWalkableHeightAt(-932, -165, SELA_PETRA_POS.hallFloorY);
  assert.equal(hallWalk?.height, SELA_PETRA_POS.hallFloorY);
  assert.equal(selaPetraRoofHeightAt(-932, -165), SELA_PETRA_POS.hallRoofY);

  // Ain Musa Spring Basin water & bed
  assert.equal(selaPetraWaterSurfaceAt(-890, -130, 19.5), SELA_PETRA_POS.springPoolWaterY);
  assert.equal(getWaterSurfaceHeightAt(-890, -130, 19.5), SELA_PETRA_POS.springPoolWaterY);
  const poolBedWalk = selaPetraWalkableHeightAt(-890, -130, 19.5);
  assert.equal(poolBedWalk?.height, SELA_PETRA_POS.springPoolBedY);
  assert.ok(groundHeightAt(-890, -130) < SELA_PETRA_POS.springPoolBedY - 0.25);

  // Switchback Cliff Stairs: Flight 1 (20->28) -> Mid Landing (28) -> Flight 2 (28->36)
  const s1Mid = selaPetraWalkableHeightAt(-900, -197, 24.0);
  assert.ok(s1Mid && Math.abs(s1Mid.height - 24.0) < 0.05);
  const midLand = selaPetraWalkableHeightAt(-900, -207, 28.0);
  assert.equal(midLand?.height, SELA_PETRA_POS.midLandingY);
  const s2Mid = selaPetraWalkableHeightAt(-911, -207, 32.0);
  assert.ok(s2Mid && Math.abs(s2Mid.height - 32.0) < 0.05);

  // Ad Deir Terrace, Monastery Chapel & Obelisk Hatch
  const deirWalk = selaPetraWalkableHeightAt(-910, -220, SELA_PETRA_POS.deirY);
  assert.equal(deirWalk?.height, SELA_PETRA_POS.deirY);
  assert.equal(selaPetraRoofHeightAt(-928, -225), SELA_PETRA_POS.monasteryRoofY);

  const hatchWalk = selaPetraWalkableHeightAt(SELA_PETRA_LADDER.ladderX, SELA_PETRA_LADDER.ladderZ, 44.0);
  assert.equal(hatchWalk?.height, SELA_PETRA_POS.deirY, 'Ladder hatch must stay open to terrace below');
  const obDeck = selaPetraWalkableHeightAt(SELA_PETRA_LADDER.topDismountX, SELA_PETRA_LADDER.topDismountZ, 45.6);
  assert.equal(obDeck?.height, SELA_PETRA_POS.obeliskDeckY);

  assert.equal(isInsideSelaPetraNoSnowZone(SELA_PETRA_POS.x, SELA_PETRA_POS.z), true);
});

test('selaPetraPuzzle_WhenAlignedToSolutionAndSaved_ShouldUnlockBetylVaultGate', () => {
  resetSelaPetraSanctumPuzzles();
  assert.equal(isSelaVaultUnlocked(), false);
  assert.equal(closedSelaVaultGates().length, 1);
  assert.equal(closedSelaVaultGates()[0].id, SELA_VAULT_GATE_BOX.id);

  for (let i = 0; i < 3; i++) {
    const seal = SELA_CONDUIT_SEALS[i];
    assert.ok(findNearestSelaConduitSeal(seal.x, seal.y, seal.z)?.id === seal.id);
    for (let k = 0; k < SELA_SEAL_SOLUTION[i]; k++) {
      activateSelaConduitSeal(seal.id);
    }
  }

  assert.equal(isSelaVaultUnlocked(), true);
  assert.equal(closedSelaVaultGates().length, 0);

  const saved = exportSelaPetraSanctumPuzzleState();
  resetSelaPetraSanctumPuzzles();
  assert.equal(isSelaVaultUnlocked(), false);
  importSelaPetraSanctumPuzzleState(saved);
  assert.equal(isSelaVaultUnlocked(), true);
  assert.deepEqual(getSelaPetraSanctumPuzzleState().seals, [...SELA_SEAL_SOLUTION]);
  resetSelaPetraSanctumPuzzles();
});

test('selaPetraRegistryEntries_ShouldWireDoorsLadderBedsChestsTargetsStatuesAndFlora', () => {
  assert.equal(SELA_PETRA_DOORS.length, 2);
  for (const d of SELA_PETRA_DOORS) {
    assert.ok(FORTRESS_DOORS.some((fd) => fd.id === d.id));
  }
  assert.ok(getLadderById(SELA_PETRA_LADDER.id));
  assert.ok(WORLD_BEDS.some((b) => b.id === SELA_PETRA_BEDS[0].id));
  assert.equal(SELA_PETRA_CHESTS.length, 3);
  for (const c of SELA_PETRA_CHESTS) {
    assert.ok(WORLD_CHESTS.some((wc) => wc.id === c.id));
  }
  for (const tgt of SELA_ARCHERY_TARGETS) {
    assert.ok(ARCHERY_TARGETS_SPATIAL_GRID.query(tgt.x, tgt.z).some((t) => t.id === tgt.id));
  }
  assert.equal(SELA_PETRA_STATUES.length, 6);
  assert.equal(SELA_PETRA_TREES.length, 8);
  assert.equal(SELA_SUMMIT_TELESCOPE.id, 'telescope-sela-obelisk');
});
