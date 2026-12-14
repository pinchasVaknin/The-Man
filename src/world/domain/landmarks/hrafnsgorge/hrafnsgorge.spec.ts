// ============================================================================
// MODULE: World / Domain / Landmarks / Hrafnsgorge / Unit Tests
// DESIGN: Validates Hrafnsgorge coordinates, non-overlap, walkable tiers, geothermal koi ponds,
//         doors, ladder hatch, bed, archery targets, spyglass, Runestone [2, 3, 1] puzzle,
//         save/load persistence, and 1:1 collider integrity without touching WebGL.
// ============================================================================

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  HRAFN_RUNESTONE_SOLUTION,
  HRAFN_VAULT_GATE_BOX,
  HRAFNSGORGE_ARCHERY_TARGETS,
  HRAFNSGORGE_BEDS,
  HRAFNSGORGE_CHESTS,
  HRAFNSGORGE_DOORS,
  HRAFNSGORGE_LADDER,
  HRAFNSGORGE_POS,
  HRAFNSGORGE_RUNESTONES,
  HRAFNSGORGE_SOLID_BOXES,
  HRAFNSGORGE_SUMMIT_TELESCOPE,
  activateHrafnRunestone,
  closedHrafnVaultGates,
  exportHrafnSanctumPuzzleState,
  findNearestBed,
  findNearestFortressDoor,
  findNearestSkyTelescope,
  findWatchtowerLadderAt,
  getLadderById,
  resolveBestLookedAtInteraction,
  hrafnsgorgeBridgeHeightAt,
  hrafnsgorgeMinimapColorAt,
  hrafnsgorgeRoofHeightAt,
  hrafnsgorgeTerrainHeightAt,
  hrafnsgorgeTrailInfoAt,
  hrafnsgorgeWalkableHeightAt,
  hrafnsgorgeWaterSurfaceAt,
  importHrafnSanctumPuzzleState,
  isHrafnVaultUnlocked,
  isInsideHrafnsgorgeNoSnowZone,
  resetHrafnSanctumPuzzles,
  telescopeViewFor,
  validateWorldEntityColliders,
} from '../../landmarksRegistry';
import { ASTRAL_CITADEL_POS } from '../astralCitadel/astralCitadelLayout';
import { DRAGON_PORTAL_SHRINE_POS } from '../dragonRealm/dragonRealmLayout';
import { SACRED_CLOUD_MOUNTAIN_POS } from '../sacredCloudMountainLandmarks';
import {
  groundHeightAt,
  northernSnowZoneFactorAt,
  walkableHeightAt,
  getWaterSurfaceHeightAt,
} from '../../../systems/terrainAndBiomeSystem';
import { getNearbyArcheryTargets } from '../../../systems/combatAndInventorySystem';
import { ENCLOSED_KOI_PONDS, findKoiPond } from '../../../systems/koiPonds';

test('hrafnsgorgeLocation_FarNorthwestAwayFromAllExistingLandmarksAndWorldRim', () => {
  assert.equal(HRAFNSGORGE_POS.x, -410);
  assert.equal(HRAFNSGORGE_POS.z, -800);
  const rimDist = Math.hypot(HRAFNSGORGE_POS.x, HRAFNSGORGE_POS.z);
  assert.ok(rimDist < 1015, `Complex center r=${rimDist} must remain inside border mountain wall`);

  assert.ok(
    Math.hypot(HRAFNSGORGE_POS.x - ASTRAL_CITADEL_POS.x, HRAFNSGORGE_POS.z - ASTRAL_CITADEL_POS.z) > 320
  );
  assert.ok(
    Math.hypot(
      HRAFNSGORGE_POS.x - DRAGON_PORTAL_SHRINE_POS.x,
      HRAFNSGORGE_POS.z - DRAGON_PORTAL_SHRINE_POS.z
    ) > 400
  );
  assert.ok(
    Math.hypot(
      HRAFNSGORGE_POS.x - SACRED_CLOUD_MOUNTAIN_POS.x,
      HRAFNSGORGE_POS.z - SACRED_CLOUD_MOUNTAIN_POS.z
    ) > 490
  );
});

test('hrafnsgorgeTerrainAndLagoon_CarvesEmeraldCraterClampsInteriorsAndSuppressesCalderaSnow', () => {
  const craterFloor = groundHeightAt(HRAFNSGORGE_POS.craterCenterX, -752.0);
  assert.ok(craterFloor <= 16.0, `Expected crater chasm beneath bridge mid-span, got ${craterFloor}`);

  const trailEnd = hrafnsgorgeTrailInfoAt(-410.0, -720.0);
  assert.ok(trailEnd.dist < 0.2);

  // Bedrock strictly clamped beneath Stave Great Hall & Vault Crypt floors so ground never pokes inside
  assert.ok(groundHeightAt(-410.0, -806.0) <= HRAFNSGORGE_POS.hallFloorY - 0.85);
  assert.ok(groundHeightAt(-455.0, -805.0) <= HRAFNSGORGE_POS.vaultFloorY - 0.85);

  // Caldera heat suppresses snow while outer cliffs stay alpine
  assert.equal(isInsideHrafnsgorgeNoSnowZone(HRAFNSGORGE_POS.x, HRAFNSGORGE_POS.z), true);
  assert.equal(northernSnowZoneFactorAt(HRAFNSGORGE_POS.x, HRAFNSGORGE_POS.z), 0);

  // Raw height outside crater returns unmodified raw height
  assert.equal(hrafnsgorgeTerrainHeightAt(0, 0, 12.3), 12.3);
});

test('hrafnsgorgeWalkableAndWater_BridgeKoiPondsStairsHangingGallerySkyBridgeAndSpireHatchWork1to1', () => {
  // Suspended Bridge mid-span arches smoothly over crater chasm
  const bridgeMid = hrafnsgorgeWalkableHeightAt(-410.0, -752.0, 30.0);
  assert.equal(bridgeMid?.surface, 'bridge');
  assert.ok(
    Math.abs((bridgeMid?.height ?? 0) - (hrafnsgorgeBridgeHeightAt(-752.0) ?? 0)) < 1e-6
  );

  // Emerald crater lagoon beneath chasm & Twin Plaza Koi Ponds
  assert.equal(hrafnsgorgeWaterSurfaceAt(-426.0, -758.0, 17.0), HRAFNSGORGE_POS.craterWaterY);
  assert.equal(
    getWaterSurfaceHeightAt(HRAFNSGORGE_POS.westPondX, HRAFNSGORGE_POS.westPondZ, HRAFNSGORGE_POS.plazaY),
    HRAFNSGORGE_POS.pondWaterY
  );
  assert.equal(
    getWaterSurfaceHeightAt(HRAFNSGORGE_POS.eastPondX, HRAFNSGORGE_POS.eastPondZ, HRAFNSGORGE_POS.plazaY),
    HRAFNSGORGE_POS.pondWaterY
  );
  assert.ok(findKoiPond('hrafn-west-geothermal-pond'));
  assert.ok(findKoiPond('hrafn-east-geothermal-pond'));
  assert.ok(ENCLOSED_KOI_PONDS.some((p) => p.id === 'hrafn-west-geothermal-pond'));

  // Stave Hall & Cliff Vault Roofs
  assert.equal(hrafnsgorgeRoofHeightAt(-410.0, -806.0), HRAFNSGORGE_POS.hallRoofY);
  assert.equal(hrafnsgorgeRoofHeightAt(-456.0, -805.0), HRAFNSGORGE_POS.vaultRoofY);

  // Switchback stairs & Lower Geothermal Pier (y=18.4m)
  const pierWalk = walkableHeightAt(-431.0, -839.0, 18.5);
  assert.equal(pierWalk.height, HRAFNSGORGE_POS.pierY);

  // East Hanging Gallery & High Sky-Bridge (y=38.4m)
  const galleryWalk = walkableHeightAt(-362.0, -796.0, 38.4);
  assert.equal(galleryWalk.height, HRAFNSGORGE_POS.galleryY);
  const skyBridgeWalk = walkableHeightAt(-386.0, -842.5, 38.4);
  assert.equal(skyBridgeWalk.height, HRAFNSGORGE_POS.galleryY);

  // Bell-Spire Watchtower deck + open south ladder hatch cutout
  const onDeck = hrafnsgorgeWalkableHeightAt(-362.0, -824.0, HRAFNSGORGE_POS.spireDeckY);
  assert.equal(onDeck?.height, HRAFNSGORGE_POS.spireDeckY);
  const inHatch = hrafnsgorgeWalkableHeightAt(
    HRAFNSGORGE_LADDER.ladderX,
    HRAFNSGORGE_LADDER.ladderZ,
    HRAFNSGORGE_POS.spireDeckY
  );
  assert.equal(inHatch?.height, HRAFNSGORGE_POS.galleryY);

  assert.ok(hrafnsgorgeMinimapColorAt(-410.0, -800.0) !== null);
});

test('hrafnsgorgeInteractables_DoorsLadderBedArcheryTargetsAndSpyglassResolve', () => {
  assert.equal(HRAFNSGORGE_DOORS.length, 4);
  const gateDoor = findNearestFortressDoor(-410.0, HRAFNSGORGE_POS.forecourtY, -732.0, 0);
  assert.equal(gateDoor?.id, 'hrafn-gorge-gate-door');

  const hallDoor = findNearestFortressDoor(-410.0, HRAFNSGORGE_POS.hallFloorY, -793.2, 0);
  assert.equal(hallDoor?.id, 'hrafn-stave-hall-door');

  const lad = getLadderById(HRAFNSGORGE_LADDER.id);
  assert.equal(lad?.id, 'hrafn-spire-ladder');
  assert.equal(
    findWatchtowerLadderAt(HRAFNSGORGE_LADDER.standX, HRAFNSGORGE_LADDER.standZ)?.id,
    HRAFNSGORGE_LADDER.id
  );

  const bed = findNearestBed(HRAFNSGORGE_BEDS[0].x, HRAFNSGORGE_BEDS[0].y, HRAFNSGORGE_BEDS[0].z);
  assert.equal(bed?.id, 'bed-hrafn-skaldhall');

  const scope = findNearestSkyTelescope(
    HRAFNSGORGE_SUMMIT_TELESCOPE.x,
    HRAFNSGORGE_SUMMIT_TELESCOPE.y,
    HRAFNSGORGE_SUMMIT_TELESCOPE.z + 1.0
  );
  assert.equal(scope?.id, HRAFNSGORGE_SUMMIT_TELESCOPE.id);
  const view = telescopeViewFor(HRAFNSGORGE_SUMMIT_TELESCOPE);
  assert.ok(Number.isFinite(view.fovDeg) && view.lookX === -630);

  const nearbyTargets = getNearbyArcheryTargets(-430.5, -772.8);
  assert.equal(
    nearbyTargets.filter((t) => HRAFNSGORGE_ARCHERY_TARGETS.some((m) => m.id === t.id)).length,
    3
  );
});

test('hrafnsgorgePuzzle_Runestones231UnlockObsidianVaultChestAndPersist', () => {
  resetHrafnSanctumPuzzles();
  assert.equal(isHrafnVaultUnlocked(), false);
  assert.equal(closedHrafnVaultGates().length, 1);

  const vaultChest = HRAFNSGORGE_CHESTS.find((c) => c.id === 'chest-hrafn-vault')!;
  const lockedLook = resolveBestLookedAtInteraction(
    vaultChest.x + 1.2,
    vaultChest.y,
    vaultChest.z,
    Math.PI * 0.5,
    0
  );
  assert.equal(lockedLook.kind, 'none');

  const r0 = HRAFNSGORGE_RUNESTONES[0];
  const looked = resolveBestLookedAtInteraction(r0.x, r0.y, r0.z + 1.5, 0, 0);
  assert.equal(looked.kind, 'hrafn_runestone');
  assert.equal(looked.hrafnRunestone?.id, r0.id);

  for (let i = 0; i < HRAFN_RUNESTONE_SOLUTION[0]; i++) activateHrafnRunestone(HRAFNSGORGE_RUNESTONES[0].id);
  for (let i = 0; i < HRAFN_RUNESTONE_SOLUTION[1]; i++) activateHrafnRunestone(HRAFNSGORGE_RUNESTONES[1].id);
  const unlockRes = activateHrafnRunestone(HRAFNSGORGE_RUNESTONES[2].id);
  assert.equal(unlockRes?.unlockedNow, true);
  assert.equal(isHrafnVaultUnlocked(), true);
  assert.equal(closedHrafnVaultGates().length, 0);

  const unlockedLook = resolveBestLookedAtInteraction(
    vaultChest.x + 1.2,
    vaultChest.y,
    vaultChest.z,
    Math.PI * 0.5,
    0
  );
  assert.equal(unlockedLook.kind, 'chest');
  assert.equal(unlockedLook.chest?.id, 'chest-hrafn-vault');

  const snap = exportHrafnSanctumPuzzleState();
  resetHrafnSanctumPuzzles();
  assert.equal(isHrafnVaultUnlocked(), false);
  importHrafnSanctumPuzzleState(snap);
  assert.equal(isHrafnVaultUnlocked(), true);
  resetHrafnSanctumPuzzles();
});

test('hrafnsgorgeColliders_PassWorldColliderAudit', () => {
  assert.ok(HRAFNSGORGE_SOLID_BOXES.length >= 42);
  assert.equal(HRAFN_VAULT_GATE_BOX.id, 'hrafn-vault-rune-gate');
  const audit = validateWorldEntityColliders();
  assert.equal(audit.valid, true, `Collider audit errors: ${audit.errors.join('; ')}`);
});
