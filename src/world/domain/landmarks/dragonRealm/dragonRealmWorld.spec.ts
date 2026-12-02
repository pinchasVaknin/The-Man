import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DRAGON_PORTAL_SHRINE_POS,
  DRAGON_SHRINE_CIRCUMFERENTIAL_PASS,
  DRAGON_SHRINE_CRATER_LADDERS,
  DRAGON_SHRINE_KOI_BAYS,
  DRAGON_SHRINE_PASS_HOUSES,
  DRAGON_SHRINE_PASS_LANTERNS,
  DRAGON_SHRINE_WATERFALL_ANGLES,
  DRAGON_REALM_ARRIVAL_DAIS,
  DRAGON_REALM_BOUNDS,
  DRAGON_REALM_CAUSEWAY,
  DRAGON_REALM_EAST_BRIDGE,
  DRAGON_REALM_EAST_DAIS,
  DRAGON_REALM_FLOATING_ISLANDS,
  DRAGON_REALM_GUARDIAN_SPAWNS,
  DRAGON_REALM_LAVA_VENTS,
  DRAGON_REALM_NORTH_THRONE,
  DRAGON_REALM_ORIGIN,
  DRAGON_REALM_PLAZA,
  DRAGON_REALM_RETURN_GATE,
  DRAGON_REALM_SCORCHED_ZONES,
  DRAGON_REALM_SPAWN_POS,
  DRAGON_SURFACE_RETURN_POS,
} from './dragonRealmLayout';
import {
  DRAGON_REALM_COLLIDER_BOXES,
  clampInsideDragonRealmBounds,
  dragonRealmWalkableHeightAt,
  dragonShrineCraterWaterSurfaceAt,
  getDragonPortalDebugOverride,
  getRealmReturnMirrorPortalWorldPos,
  getSurfaceDragonMirrorPortalWorldPos,
  isGreenDragonDefeated,
  isInsideDragonRealm,
  isPlayerInsideRealmReturnThreshold,
  isPlayerInsideSurfacePortalThreshold,
  isPlayerNearRealmReturnPortal,
  isPlayerNearSurfaceDragonPortal,
  isSurfaceDragonPortalActive,
  resetDragonPortalDebugOverride,
  setDragonPortalDebugOverride,
  surfaceDragonShrineHeightAt,
  surfaceDragonShrineTerrainHeightAt,
  toggleDragonPortalDebug,
} from './dragonRealmWorld';
import { DRAGON_SHRINE_BRIDGES } from './dragonRealmLayout';

import {
  createInitialWildlifeState,
  getAnimalMaxHp,
  getAnimalSpeciesName,
  stepBoidsAndWildlife,
} from '../../../systems/boidsAndWildlifeSystem';
import {
  createInitialPlayerState,
  createInitialRideableHorses,
  stepPlayerPhysics,
} from '../../../systems/playerPhysicsSystem';
import {
  groundHeightAt,
  getRoofHeightAt,
  trailFactorAt,
} from '../../../systems/terrainAndBiomeSystem';
import { SACRED_CLOUD_MOUNTAIN_POS } from '../sacredCloudMountainLandmarks';
import { validateWorldEntityColliders } from '../collisionAndTerraces';
import { resolveHorizontalBoxCollision } from '../../collisionWorld';
import { getEffectiveEntityHitbox, WILDLIFE_SPECIES_TO_ENTITY_ID } from '../../hitboxOverrides';

describe('dragonRealmWorld', () => {
  it('isolates the Dragon Realm well outside main playable world', () => {
    assert.ok(DRAGON_REALM_ORIGIN.x > 1400);
    assert.equal(isInsideDragonRealm(0, 32, 2), false);
    assert.equal(isInsideDragonRealm(DRAGON_PORTAL_SHRINE_POS.x, DRAGON_PORTAL_SHRINE_POS.z, 2), false);
    assert.equal(
      isInsideDragonRealm(DRAGON_REALM_SPAWN_POS.x, DRAGON_REALM_SPAWN_POS.z, DRAGON_REALM_SPAWN_POS.y),
      true
    );
  });

  it('provides continuous walkable terrain from arrival overlook across causeway to crossroads, scorched zones, boss arenas, and north citadel', () => {
    const arrivalH = dragonRealmWalkableHeightAt(
      DRAGON_REALM_ORIGIN.x + DRAGON_REALM_ARRIVAL_DAIS.lx,
      DRAGON_REALM_ORIGIN.z + DRAGON_REALM_ARRIVAL_DAIS.lz,
      DRAGON_REALM_ORIGIN.y + DRAGON_REALM_ARRIVAL_DAIS.topLy
    );
    assert.ok(
      arrivalH !== null &&
        Math.abs(arrivalH - (DRAGON_REALM_ORIGIN.y + DRAGON_REALM_ARRIVAL_DAIS.topLy)) < 0.01
    );

    const causewayMidZ =
      DRAGON_REALM_ORIGIN.z + (DRAGON_REALM_CAUSEWAY.minLz + DRAGON_REALM_CAUSEWAY.maxLz) * 0.5;
    const bridgeMidH = dragonRealmWalkableHeightAt(DRAGON_REALM_ORIGIN.x, causewayMidZ);
    assert.ok(bridgeMidH !== null && bridgeMidH > DRAGON_REALM_ORIGIN.y + 1.0);

    const plazaH = dragonRealmWalkableHeightAt(
      DRAGON_REALM_ORIGIN.x + DRAGON_REALM_PLAZA.lx,
      DRAGON_REALM_ORIGIN.z + DRAGON_REALM_PLAZA.lz
    );
    assert.ok(plazaH !== null && Math.abs(plazaH - (DRAGON_REALM_ORIGIN.y + DRAGON_REALM_PLAZA.topLy)) < 0.01);

    const skelGround = dragonRealmWalkableHeightAt(
      DRAGON_REALM_GUARDIAN_SPAWNS.skeletonDragon.x,
      DRAGON_REALM_GUARDIAN_SPAWNS.skeletonDragon.z
    );
    const hydraGround = dragonRealmWalkableHeightAt(
      DRAGON_REALM_GUARDIAN_SPAWNS.hydraDragon.x,
      DRAGON_REALM_GUARDIAN_SPAWNS.hydraDragon.z
    );
    assert.ok(
      skelGround !== null &&
        Math.abs(skelGround - DRAGON_REALM_GUARDIAN_SPAWNS.skeletonDragon.y) < 1.5,
      `Skeleton Dragon spawn should rest on walkable ground (got ${skelGround})`
    );
    assert.ok(
      hydraGround !== null &&
        Math.abs(hydraGround - DRAGON_REALM_GUARDIAN_SPAWNS.hydraDragon.y) < 1.5,
      `Hydra spawn should rest on walkable ground (got ${hydraGround})`
    );

    for (const zone of DRAGON_REALM_SCORCHED_ZONES) {
      const zh = dragonRealmWalkableHeightAt(
        DRAGON_REALM_ORIGIN.x + zone.lx,
        DRAGON_REALM_ORIGIN.z + zone.lz
      );
      assert.ok(zh !== null && zh >= DRAGON_REALM_ORIGIN.y - 5.0);
    }
    for (const vent of DRAGON_REALM_LAVA_VENTS) {
      const vh = dragonRealmWalkableHeightAt(
        DRAGON_REALM_ORIGIN.x + vent.lx,
        DRAGON_REALM_ORIGIN.z + vent.lz
      );
      assert.ok(vh !== null);
    }

    const throneH = dragonRealmWalkableHeightAt(
      DRAGON_REALM_ORIGIN.x + DRAGON_REALM_NORTH_THRONE.lx,
      DRAGON_REALM_ORIGIN.z + DRAGON_REALM_NORTH_THRONE.lz
    );
    assert.ok(
      throneH !== null &&
        Math.abs(throneH - (DRAGON_REALM_ORIGIN.y + DRAGON_REALM_NORTH_THRONE.topLy)) < 0.01
    );

    // No floating or half-buried islands remain, and East Chasm Bridge continuously links to Hydra Expanse
    assert.equal(DRAGON_REALM_FLOATING_ISLANDS.length, 0);
    assert.ok(DRAGON_REALM_EAST_DAIS.lx > 200);
    for (let lx = DRAGON_REALM_EAST_BRIDGE.startLx; lx <= DRAGON_REALM_EAST_BRIDGE.endLx; lx += 8) {
      const brH = dragonRealmWalkableHeightAt(
        DRAGON_REALM_ORIGIN.x + lx,
        DRAGON_REALM_ORIGIN.z + DRAGON_REALM_EAST_BRIDGE.lz
      );
      assert.ok(
        brH !== null && Math.abs(brH - (DRAGON_REALM_ORIGIN.y + DRAGON_REALM_EAST_BRIDGE.deckLy)) < 0.05,
        `East bridge at lx=${lx} must remain walkable`
      );
    }
    assert.equal(
      dragonRealmWalkableHeightAt(
        DRAGON_REALM_ORIGIN.x + 140,
        DRAGON_REALM_ORIGIN.z + DRAGON_REALM_EAST_BRIDGE.lz + 35
      ),
      null,
      'Volcanic chasm beside the eastern bridge should not be walkable'
    );
  });

  it('places massive 80m northern monument on stepped crater plaza with 3 bridges, high snowy peaks, and NO wind thermal', () => {
    assert.ok(DRAGON_PORTAL_SHRINE_POS.z <= -650);
    assert.ok(DRAGON_PORTAL_SHRINE_POS.statueScale >= 75);

    const yaw = DRAGON_PORTAL_SHRINE_POS.shrineYaw;
    const atLocal = (lx: number, lz: number) => ({
      wx: DRAGON_PORTAL_SHRINE_POS.x + lx * Math.cos(yaw) + lz * Math.sin(yaw),
      wz: DRAGON_PORTAL_SHRINE_POS.z - lx * Math.sin(yaw) + lz * Math.cos(yaw),
    });

    // Plinth center returns top plinth height (targetH + plinthHeight = 32.0m)
    const plinthH = surfaceDragonShrineHeightAt(DRAGON_PORTAL_SHRINE_POS.x, DRAGON_PORTAL_SHRINE_POS.z);
    assert.ok(
      plinthH !== null &&
        Math.abs(plinthH - (DRAGON_PORTAL_SHRINE_POS.targetH + DRAGON_PORTAL_SHRINE_POS.plinthHeight)) < 0.01
    );

    // Mid-plaza & outer plaza tiers step down smoothly to targetH (29.5m)
    const midPlazaPt = atLocal(0, 28.5);
    const midPlazaH = surfaceDragonShrineHeightAt(midPlazaPt.wx, midPlazaPt.wz);
    assert.ok(
      midPlazaH !== null &&
        Math.abs(midPlazaH - (DRAGON_PORTAL_SHRINE_POS.targetH + DRAGON_PORTAL_SHRINE_POS.plazaMidHeight)) < 0.01
    );
    const outerPlazaPt = atLocal(0, 35.0);
    const outerPlazaH = surfaceDragonShrineHeightAt(outerPlazaPt.wx, outerPlazaPt.wz);
    assert.ok(
      outerPlazaH !== null &&
        Math.abs(outerPlazaH - DRAGON_PORTAL_SHRINE_POS.targetH) < 0.01
    );

    // Deep crater chasm beneath bridges + glacial water surface
    const chasmPt = atLocal(28, 56);
    const craterGroundH = surfaceDragonShrineTerrainHeightAt(chasmPt.wx, chasmPt.wz, 24.0);
    assert.ok(craterGroundH < 6.0);
    assert.equal(
      dragonShrineCraterWaterSurfaceAt(chasmPt.wx, chasmPt.wz, craterGroundH),
      DRAGON_PORTAL_SHRINE_POS.craterWaterY
    );
    assert.equal(dragonShrineCraterWaterSurfaceAt(chasmPt.wx, chasmPt.wz, DRAGON_PORTAL_SHRINE_POS.targetH), null);

    // Towering snowy mountain backdrop frames the northern rear behind the shrine (> 68m high),
    // while the southern front opens cleanly toward the snow valley (< 36m high)
    let rearPeakSamplesHigh = 0;
    for (const angDeg of [-145, -120, -105, 105, 120, 145, 180]) {
      const a = (angDeg * Math.PI) / 180;
      const peakPt = atLocal(
        Math.sin(a) * DRAGON_PORTAL_SHRINE_POS.mountainRingPeakRadius,
        Math.cos(a) * DRAGON_PORTAL_SHRINE_POS.mountainRingPeakRadius
      );
      if (surfaceDragonShrineTerrainHeightAt(peakPt.wx, peakPt.wz, 28.0) > 68.0) {
        rearPeakSamplesHigh++;
      }
    }
    assert.ok(rearPeakSamplesHigh >= 5, 'Northern mountain backdrop should tower behind the shrine');
    const southFrontPt = atLocal(0, 125);
    assert.ok(
      surfaceDragonShrineTerrainHeightAt(southFrontPt.wx, southFrontPt.wz, 24.0) < 36.0,
      'Southern approach should remain open rather than blocked by a 360-degree wall'
    );

    // All 3 arched bridges are walkable across the deep crater, while walking far below passes beneath
    assert.equal(DRAGON_SHRINE_BRIDGES.length, 3);
    for (const br of DRAGON_SHRINE_BRIDGES) {
      const midDist = (br.startDist + br.endDist) * 0.5;
      const bridgeMid = atLocal(br.dirX * midDist, br.dirZ * midDist);
      const bridgeDeckH = surfaceDragonShrineHeightAt(
        bridgeMid.wx,
        bridgeMid.wz,
        DRAGON_PORTAL_SHRINE_POS.targetH + 0.5
      );
      assert.ok(
        bridgeDeckH !== null &&
          Math.abs(bridgeDeckH - (DRAGON_PORTAL_SHRINE_POS.targetH + br.archHeight)) < 0.1
      );
      assert.equal(
        surfaceDragonShrineHeightAt(bridgeMid.wx, bridgeMid.wz, DRAGON_PORTAL_SHRINE_POS.craterFloorY),
        null
      );
    }

    // Old wind-thermal spot in front of the statue has NO upward thermal lift even with wind_glider
    const oldThermalPt = atLocal(0, 14);
    const basePlinthY = DRAGON_PORTAL_SHRINE_POS.targetH + DRAGON_PORTAL_SHRINE_POS.plinthHeight;
    const horses = createInitialRideableHorses();
    const gliderPlayer = createInitialPlayerState();
    gliderPlayer.x = oldThermalPt.wx;
    gliderPlayer.y = basePlinthY;
    gliderPlayer.z = oldThermalPt.wz;
    gliderPlayer.ownedItemIds = ['bow', 'sword', 'wind_glider'];
    for (let i = 0; i < 180; i++) {
      stepPlayerPhysics(
        gliderPlayer,
        {
          forward: 0,
          right: 0,
          sprint: false,
          relaxed: false,
          jumpPressed: i === 0,
          jumpHeld: true,
          toggleFlyRequested: false,
          toggleMountHorseRequested: false,
          lookYawDelta: 0,
          lookPitchDelta: 0,
        },
        [],
        1 / 60,
        new Set(),
        horses
      );
    }
    assert.ok(gliderPlayer.y < basePlinthY + 6.0);

    // Dragon Realm Return Ramp climbs cleanly to elevated Return Mirror Gate
    const returnMidZ =
      DRAGON_REALM_ORIGIN.z +
      (DRAGON_REALM_RETURN_GATE.rampStartLz + DRAGON_REALM_RETURN_GATE.rampTopLz) * 0.5;
    const returnMidExpected =
      DRAGON_REALM_ORIGIN.y +
      DRAGON_REALM_RETURN_GATE.ly +
      DRAGON_REALM_RETURN_GATE.bridgeTopLy * 0.5;
    const returnDeckZ = DRAGON_REALM_ORIGIN.z + DRAGON_REALM_RETURN_GATE.rampTopLz + 1.5;
    const returnDeckExpected =
      DRAGON_REALM_ORIGIN.y + DRAGON_REALM_RETURN_GATE.ly + DRAGON_REALM_RETURN_GATE.bridgeTopLy;
    const returnMidH = dragonRealmWalkableHeightAt(
      DRAGON_REALM_ORIGIN.x,
      returnMidZ,
      returnMidExpected + 0.2
    );
    const returnDeckH = dragonRealmWalkableHeightAt(
      DRAGON_REALM_ORIGIN.x,
      returnDeckZ,
      returnDeckExpected + 0.2
    );
    assert.ok(returnMidH !== null && Math.abs(returnMidH - returnMidExpected) < 0.1);
    assert.ok(returnDeckH !== null && Math.abs(returnDeckH - returnDeckExpected) < 0.05);
  });

  it('activates the Northern Mirror Gate only when the Green Dragon is defeated, with God Mode Map override', () => {
    resetDragonPortalDebugOverride();
    assert.equal(getDragonPortalDebugOverride(), 'auto');

    const { animals } = createInitialWildlifeState();
    const greenDragon = animals.find((a) => a.species === 'dragon');
    assert.ok(greenDragon, 'World should contain the Green Dragon');

    // Alive Green Dragon -> portal stays locked/hidden
    greenDragon.isDead = false;
    assert.equal(isGreenDragonDefeated(animals), false);
    assert.equal(isSurfaceDragonPortalActive(animals), false);

    // Map debug button toggles ON even while Green Dragon lives
    const toggledOn = toggleDragonPortalDebug(animals);
    assert.equal(toggledOn, true);
    assert.equal(getDragonPortalDebugOverride(), 'open');
    assert.equal(isSurfaceDragonPortalActive(animals), true);

    // Map debug button toggles OFF
    const toggledOff = toggleDragonPortalDebug(animals);
    assert.equal(toggledOff, false);
    assert.equal(getDragonPortalDebugOverride(), 'closed');
    assert.equal(isSurfaceDragonPortalActive(animals), false);

    // Resetting override returns to auto mode: slaying the Green Dragon activates the gate
    setDragonPortalDebugOverride('auto');
    greenDragon.isDead = true;
    assert.equal(isGreenDragonDefeated(animals), true);
    assert.equal(isSurfaceDragonPortalActive(animals), true);

    resetDragonPortalDebugOverride();
    greenDragon.isDead = false;
  });

  it('triggers portal entry ONLY when physically inside the mirror circle aperture', () => {
    const surfacePortal = getSurfaceDragonMirrorPortalWorldPos();

    // Base of statue (plinth level ~49m below mirror) must NOT trigger portal!
    assert.equal(
      isPlayerInsideSurfacePortalThreshold(
        surfacePortal.x,
        DRAGON_PORTAL_SHRINE_POS.targetH + DRAGON_PORTAL_SHRINE_POS.plinthHeight,
        surfacePortal.z
      ),
      false
    );
    assert.equal(
      isPlayerNearSurfaceDragonPortal(
        surfacePortal.x,
        DRAGON_PORTAL_SHRINE_POS.targetH + DRAGON_PORTAL_SHRINE_POS.plinthHeight,
        surfacePortal.z
      ),
      false
    );

    // Outside mirror circle laterally must NOT trigger
    assert.equal(
      isPlayerInsideSurfacePortalThreshold(
        surfacePortal.x + DRAGON_PORTAL_SHRINE_POS.mirrorRadius + 2.5,
        surfacePortal.y - 1.05,
        surfacePortal.z
      ),
      false
    );

    // Passing inside the elevated mirror circle aperture triggers entry
    assert.equal(
      isPlayerInsideSurfacePortalThreshold(surfacePortal.x, surfacePortal.y - 1.05, surfacePortal.z),
      true
    );
    assert.equal(
      isPlayerNearSurfaceDragonPortal(surfacePortal.x, surfacePortal.y - 1.05, surfacePortal.z),
      true
    );

    // Returning from Dragon Realm lands safely on solid plinth outside trigger zone
    assert.equal(
      isPlayerInsideSurfacePortalThreshold(
        DRAGON_SURFACE_RETURN_POS.x,
        DRAGON_SURFACE_RETURN_POS.y,
        DRAGON_SURFACE_RETURN_POS.z
      ),
      false
    );
    const returnFloorH = surfaceDragonShrineHeightAt(DRAGON_SURFACE_RETURN_POS.x, DRAGON_SURFACE_RETURN_POS.z);
    assert.ok(
      returnFloorH !== null &&
        Math.abs(returnFloorH - (DRAGON_PORTAL_SHRINE_POS.targetH + DRAGON_PORTAL_SHRINE_POS.plinthHeight)) < 0.05
    );

    // Entering Dragon Realm spawn must NOT immediately re-trigger return portal
    assert.equal(
      isPlayerInsideRealmReturnThreshold(
        DRAGON_REALM_SPAWN_POS.x,
        DRAGON_REALM_SPAWN_POS.y,
        DRAGON_REALM_SPAWN_POS.z
      ),
      false
    );

    // Walking inside elevated Dragon Realm return mirror aperture triggers return
    const realmGate = getRealmReturnMirrorPortalWorldPos();
    assert.equal(isPlayerInsideRealmReturnThreshold(realmGate.x, DRAGON_REALM_ORIGIN.y, realmGate.z), false);
    assert.equal(isPlayerInsideRealmReturnThreshold(realmGate.x, realmGate.y - 1.05, realmGate.z), true);
    assert.equal(isPlayerNearRealmReturnPortal(realmGate.x, realmGate.y - 1.05, realmGate.z), true);
  });

  it('provides valid surface clearing, statue OBB hitboxes, and non-empty collider list', () => {
    assert.equal(surfaceDragonShrineHeightAt(0, 32), null);
    assert.ok(DRAGON_REALM_COLLIDER_BOXES.length >= 30);
    assert.equal(
      DRAGON_REALM_COLLIDER_BOXES.some((b) => b.id.startsWith('dragon-shrine-rail-')),
      false
    );

    const statueColliders = DRAGON_REALM_COLLIDER_BOXES.filter((b) =>
      b.id.startsWith('dragon-shrine-statue-')
    );
    assert.ok(statueColliders.length >= 6);

    // Statue pedestal core & hollow rock ring block horizontal movement from ALL directions
    const yaw = DRAGON_PORTAL_SHRINE_POS.shrineYaw;
    const atLocal = (lx: number, lz: number) => ({
      wx: DRAGON_PORTAL_SHRINE_POS.x + lx * Math.cos(yaw) + lz * Math.sin(yaw),
      wz: DRAGON_PORTAL_SHRINE_POS.z - lx * Math.sin(yaw) + lz * Math.cos(yaw),
    });
    const testY = DRAGON_PORTAL_SHRINE_POS.targetH + DRAGON_PORTAL_SHRINE_POS.plinthHeight + 1.0;
    for (const [lx, lz] of [
      [0, 0],
      [0, 14.5],
      [-14.5, 0],
      [14.5, 0],
      [0, -14.5],
      [-12.0, 12.0],
      [12.0, 12.0],
    ]) {
      const pt = atLocal(lx, lz);
      let px = pt.wx;
      let pz = pt.wz;
      for (const box of statueColliders) {
        if (testY + 1.8 > (box.minY ?? -Infinity) && testY < (box.maxY ?? Infinity)) {
          const res = resolveHorizontalBoxCollision(px, pz, 0.45, box);
          px = res.x;
          pz = res.z;
        }
      }
      assert.ok(
        Math.hypot(px - pt.wx, pz - pt.wz) > 0.5,
        `Statue perimeter at (${lx}, ${lz}) must push player outward`
      );
    }

    // Return landing position on the front plinth stays clear of statue colliders
    let retX: number = DRAGON_SURFACE_RETURN_POS.x;
    let retZ: number = DRAGON_SURFACE_RETURN_POS.z;
    for (const box of statueColliders) {
      if (
        DRAGON_SURFACE_RETURN_POS.y + 1.8 > (box.minY ?? -Infinity) &&
        DRAGON_SURFACE_RETURN_POS.y < (box.maxY ?? Infinity)
      ) {
        const res = resolveHorizontalBoxCollision(retX, retZ, 0.45, box);
        retX = res.x;
        retZ = res.z;
      }
    }
    assert.ok(
      Math.hypot(retX - DRAGON_SURFACE_RETURN_POS.x, retZ - DRAGON_SURFACE_RETURN_POS.z) < 0.01
    );

    const clamped = clampInsideDragonRealmBounds(DRAGON_REALM_ORIGIN.x + 300, DRAGON_REALM_ORIGIN.z);
    assert.ok(clamped.x <= DRAGON_REALM_ORIGIN.x + DRAGON_REALM_BOUNDS.maxArenaRadius + 0.01);
  });

  it('registers Skeleton Dragon & Astral Hydra bosses inside Dragon Realm with hitboxes and reactive AI', () => {
    assert.equal(getAnimalSpeciesName('skeleton_dragon'), 'Skeletal Dragon');
    assert.equal(getAnimalSpeciesName('hydra_dragon'), 'Astral Hydra');
    assert.ok(getAnimalMaxHp('skeleton_dragon', 16, true) >= 4000);
    assert.ok(getAnimalMaxHp('hydra_dragon', 18, true) >= 5000);

    const skelHitbox = getEffectiveEntityHitbox(WILDLIFE_SPECIES_TO_ENTITY_ID.skeleton_dragon);
    const hydraHitbox = getEffectiveEntityHitbox(WILDLIFE_SPECIES_TO_ENTITY_ID.hydra_dragon);
    assert.ok(skelHitbox.radius >= 3.0 && skelHitbox.height >= 4.0);
    assert.ok(hydraHitbox.radius >= 3.0 && hydraHitbox.height >= 4.0);

    const { birds, animals } = createInitialWildlifeState();
    const horses = createInitialRideableHorses();
    const skel = animals.find((a) => a.species === 'skeleton_dragon');
    const hydra = animals.find((a) => a.species === 'hydra_dragon');
    assert.ok(skel && hydra);
    assert.equal(skel.isBoss, true);
    assert.equal(hydra.isBoss, true);
    assert.equal(isInsideDragonRealm(skel.x, skel.z, skel.y), true);
    assert.equal(isInsideDragonRealm(hydra.x, hydra.z, hydra.y), true);

    const player = createInitialPlayerState();
    player.x = DRAGON_REALM_GUARDIAN_SPAWNS.skeletonDragon.x + 25;
    player.y = DRAGON_REALM_GUARDIAN_SPAWNS.skeletonDragon.y;
    player.z = DRAGON_REALM_GUARDIAN_SPAWNS.skeletonDragon.z;
    for (let i = 0; i < 60; i++) {
      stepBoidsAndWildlife(1 / 60, 10 + i / 60, birds, animals, player, horses, 1.0, 0);
    }
    assert.ok(dragonRealmWalkableHeightAt(skel.x, skel.z) !== null);
    assert.ok(['charging', 'stalking', 'roaring', 'attacking'].includes(skel.aiBehavior ?? ''));

    player.x = DRAGON_REALM_GUARDIAN_SPAWNS.hydraDragon.x - 25;
    player.y = DRAGON_REALM_GUARDIAN_SPAWNS.hydraDragon.y;
    player.z = DRAGON_REALM_GUARDIAN_SPAWNS.hydraDragon.z;
    for (let i = 0; i < 60; i++) {
      stepBoidsAndWildlife(1 / 60, 11 + i / 60, birds, animals, player, horses, 1.0, 0);
    }
    assert.ok(dragonRealmWalkableHeightAt(hydra.x, hydra.z) !== null);
    assert.ok(['charging', 'stalking', 'roaring', 'attacking'].includes(hydra.aiBehavior ?? ''));
  });

  it('relocates the shrine far north-west of Sacred Cloud Mountain, links all 3 bridges with circumferential passes & enterable houses, and renders far-north boundary snow mountains', () => {
    const distFromSacred = Math.hypot(
      DRAGON_PORTAL_SHRINE_POS.x - SACRED_CLOUD_MOUNTAIN_POS.x,
      DRAGON_PORTAL_SHRINE_POS.z - SACRED_CLOUD_MOUNTAIN_POS.z
    );
    assert.ok(DRAGON_PORTAL_SHRINE_POS.z <= -950, 'Shrine should sit far north near the snow edge mountains');
    assert.ok(DRAGON_PORTAL_SHRINE_POS.x < SACRED_CLOUD_MOUNTAIN_POS.x - 100, 'Shrine should sit west/left of Sacred Cloud Mountain');
    assert.ok(distFromSacred > 280, `Shrine should be well separated from Sacred Cloud Mountain (got ${distFromSacred})`);

    const yaw = DRAGON_PORTAL_SHRINE_POS.shrineYaw;
    const atLocal = (lx: number, lz: number) => ({
      wx: DRAGON_PORTAL_SHRINE_POS.x + lx * Math.cos(yaw) + lz * Math.sin(yaw),
      wz: DRAGON_PORTAL_SHRINE_POS.z - lx * Math.sin(yaw) + lz * Math.cos(yaw),
    });

    // All 3 bridgeheads connect smoothly onto 29.5m walkable mountain-pass shelves (no blocking cliff wall)
    for (const br of DRAGON_SHRINE_BRIDGES) {
      const bridgeEnd = atLocal(br.dirX * br.endDist, br.dirZ * br.endDist);
      const justBeyond = atLocal(br.dirX * (br.endDist + 4.5), br.dirZ * (br.endDist + 4.5));
      const endTerrainH = groundHeightAt(bridgeEnd.wx, bridgeEnd.wz);
      const beyondTerrainH = groundHeightAt(justBeyond.wx, justBeyond.wz);
      assert.ok(
        Math.abs(endTerrainH - DRAGON_PORTAL_SHRINE_POS.targetH) < 0.35,
        `Bridge '${br.id}' outer end should meet 29.5m pass shelf (got ${endTerrainH})`
      );
      assert.ok(
        Math.abs(beyondTerrainH - DRAGON_PORTAL_SHRINE_POS.targetH) < 0.35,
        `Terrain past bridge '${br.id}' should remain walkable (got ${beyondTerrainH})`
      );
    }

    // Continuous circumferential pass along arcCenterRadius from West (-1.55) to East (+1.55)
    for (let deg = -88; deg <= 88; deg += 11) {
      const ang = (deg * Math.PI) / 180;
      const pt = atLocal(
        Math.sin(ang) * DRAGON_SHRINE_CIRCUMFERENTIAL_PASS.arcCenterRadius,
        Math.cos(ang) * DRAGON_SHRINE_CIRCUMFERENTIAL_PASS.arcCenterRadius
      );
      const passH = groundHeightAt(pt.wx, pt.wz);
      assert.ok(
        Math.abs(passH - DRAGON_PORTAL_SHRINE_POS.targetH) < 0.35,
        `Circumferential pass at deg=${deg} should stay near 29.5m (got ${passH})`
      );
      assert.ok(trailFactorAt(pt.wx, pt.wz) > 0.4, `Circumferential pass should carry trail shading at deg=${deg}`);
    }

    // Outer West & East descent ramps remain walkable down toward snow plains
    for (const ramp of [
      { s: DRAGON_SHRINE_CIRCUMFERENTIAL_PASS.westRampStart, e: DRAGON_SHRINE_CIRCUMFERENTIAL_PASS.westRampEnd },
      { s: DRAGON_SHRINE_CIRCUMFERENTIAL_PASS.eastRampStart, e: DRAGON_SHRINE_CIRCUMFERENTIAL_PASS.eastRampEnd },
    ]) {
      const mid = atLocal((ramp.s.lx + ramp.e.lx) * 0.5, (ramp.s.lz + ramp.e.lz) * 0.5);
      const midH = groundHeightAt(mid.wx, mid.wz);
      assert.ok(midH > 18.0 && midH <= DRAGON_PORTAL_SHRINE_POS.targetH + 0.5);
    }

    // All 4 Alpine Mountain-Pass Houses are enterable, roofed, and block wall collisions
    assert.equal(DRAGON_SHRINE_PASS_HOUSES.length, 4);
    assert.equal(DRAGON_SHRINE_PASS_LANTERNS.length, 10);
    for (const hh of DRAGON_SHRINE_PASS_HOUSES) {
      const centerWorld = atLocal(hh.lx, hh.lz);
      const floorY = surfaceDragonShrineHeightAt(
        centerWorld.wx,
        centerWorld.wz,
        DRAGON_PORTAL_SHRINE_POS.targetH + 0.5
      );
      assert.ok(
        floorY !== null && Math.abs(floorY - (DRAGON_PORTAL_SHRINE_POS.targetH + hh.floorOffsetY)) < 0.05,
        `House ${hh.id} interior floor should be walkable`
      );
      assert.ok(
        getRoofHeightAt(centerWorld.wx, centerWorld.wz) !== null,
        `House ${hh.id} interior should report an overhead roof`
      );

      // Walking through the center of the front doorway is unobstructed by wall colliders
      const doorwayLx = hh.lx + Math.sin(hh.localYaw) * (hh.halfD - 0.25);
      const doorwayLz = hh.lz + Math.cos(hh.localYaw) * (hh.halfD - 0.25);
      const doorwayWorld = atLocal(doorwayLx, doorwayLz);
      const houseColliders = DRAGON_REALM_COLLIDER_BOXES.filter((b) =>
        b.id.startsWith(`dragon-shrine-house-${hh.id}-`)
      );
      assert.equal(houseColliders.length, 5);
      let doorTestX = doorwayWorld.wx;
      let doorTestZ = doorwayWorld.wz;
      for (const box of houseColliders) {
        const res = resolveHorizontalBoxCollision(doorTestX, doorTestZ, 0.45, box);
        doorTestX = res.x;
        doorTestZ = res.z;
      }
      assert.ok(
        Math.hypot(doorTestX - doorwayWorld.wx, doorTestZ - doorwayWorld.wz) < 0.05,
        `Front doorway of ${hh.id} must remain passable`
      );

      // Back wall collider solidly blocks walking through the rear wall
      const backWallLx = hh.lx - Math.sin(hh.localYaw) * (hh.halfD - 0.2);
      const backWallLz = hh.lz - Math.cos(hh.localYaw) * (hh.halfD - 0.2);
      const backWorld = atLocal(backWallLx, backWallLz);
      const backRes = resolveHorizontalBoxCollision(backWorld.wx, backWorld.wz, 0.45, houseColliders[0]);
      assert.ok(
        Math.hypot(backRes.x - backWorld.wx, backRes.z - backWorld.wz) > 0.25,
        `Back wall of ${hh.id} should push player horizontally`
      );
    }

    // Far-north boundary mountains near PLAYABLE_RADIUS render solid high peaks
    const farNorthH = groundHeightAt(-55, -1240);
    assert.ok(farNorthH > 45.0, `Far-north snow edge should rise into boundary mountains (got ${farNorthH})`);

    const contract = validateWorldEntityColliders();
    assert.equal(contract.valid, true, contract.errors.join('; '));
  });

  it('provides climbable sanctuary ladders without cliffside crater stairs, carved waterfall gorges, and live koi schools', () => {
    // 1. Swimmer beside a crater pier rescue ladder can mount with Space and climb back up to the 29.5m plaza
    assert.equal(DRAGON_SHRINE_CRATER_LADDERS.length, 2);
    const lad = DRAGON_SHRINE_CRATER_LADDERS[0];
    const horses = createInitialRideableHorses();
    const climber = createInitialPlayerState();
    climber.x = lad.standX;
    climber.z = lad.standZ;
    climber.y = DRAGON_PORTAL_SHRINE_POS.craterWaterY - 0.85;
    climber.yaw = Math.atan2(-(lad.ladderX - lad.standX), -(lad.ladderZ - lad.standZ));
    climber.isSwimming = true;

    for (let i = 0; i < 420; i++) {
      stepPlayerPhysics(
        climber,
        {
          forward: i > 2 ? 1 : 0,
          right: 0,
          sprint: false,
          relaxed: false,
          jumpPressed: i === 0,
          jumpHeld: false,
          toggleFlyRequested: false,
          toggleMountHorseRequested: false,
          lookYawDelta: 0,
          lookPitchDelta: 0,
        },
        [],
        1 / 60,
        new Set(),
        horses
      );
      if (climber.y >= DRAGON_PORTAL_SHRINE_POS.targetH - 0.05 && climber.climbingLadderId === null) {
        break;
      }
    }
    assert.ok(
      climber.y >= DRAGON_PORTAL_SHRINE_POS.targetH - 0.1,
      `Swimmer climbing crater ladder should reach 29.5m plaza (got y=${climber.y.toFixed(2)})`
    );

    // 2. SE crater cliffside arc has NO stairway (only pier ladders remain) and waterfalls sit inside carved rock gorges
    const yaw = DRAGON_PORTAL_SHRINE_POS.shrineYaw;
    const atLocal = (lx: number, lz: number) => ({
      wx: DRAGON_PORTAL_SHRINE_POS.x + lx * Math.cos(yaw) + lz * Math.sin(yaw),
      wz: DRAGON_PORTAL_SHRINE_POS.z - lx * Math.sin(yaw) + lz * Math.cos(yaw),
    });
    const seCraterPt = atLocal(Math.sin(Math.PI * 0.25) * 76.0, Math.cos(Math.PI * 0.25) * 76.0);
    assert.equal(surfaceDragonShrineHeightAt(seCraterPt.wx, seCraterPt.wz, 16.5), null);

    for (const wfAng of DRAGON_SHRINE_WATERFALL_ANGLES) {
      const centerGorgePt = atLocal(Math.sin(wfAng) * 108.0, Math.cos(wfAng) * 108.0);
      const flankLeftPt = atLocal(Math.sin(wfAng - 0.25) * 108.0, Math.cos(wfAng - 0.25) * 108.0);
      const flankRightPt = atLocal(Math.sin(wfAng + 0.25) * 108.0, Math.cos(wfAng + 0.25) * 108.0);
      const gorgeH = surfaceDragonShrineTerrainHeightAt(centerGorgePt.wx, centerGorgePt.wz, 28.0);
      const leftH = surfaceDragonShrineTerrainHeightAt(flankLeftPt.wx, flankLeftPt.wz, 28.0);
      const rightH = surfaceDragonShrineTerrainHeightAt(flankRightPt.wx, flankRightPt.wz, 28.0);
      assert.ok(
        gorgeH < Math.max(leftH, rightH),
        `Waterfall gorge at angle ${wfAng} should carve below flanking rock shoulders (gorge=${gorgeH.toFixed(1)}, flanks=${leftH.toFixed(1)}/${rightH.toFixed(1)})`
      );
    }

    // 3. Crater lake contains 4 open-water koi bays with active swimming koi fish
    assert.equal(DRAGON_SHRINE_KOI_BAYS.length, 4);
    const { birds, animals } = createInitialWildlifeState();
    const craterKoi = animals.filter(
      (a) => a.species === 'koifish' && (a.pondId ?? '').startsWith('dragon-shrine-crater-')
    );
    assert.equal(craterKoi.length, 16);
    const player = createInitialPlayerState();
    player.x = DRAGON_PORTAL_SHRINE_POS.x;
    player.y = DRAGON_PORTAL_SHRINE_POS.targetH;
    player.z = DRAGON_PORTAL_SHRINE_POS.z;
    for (let i = 0; i < 60; i++) {
      stepBoidsAndWildlife(1 / 60, 10 + i / 60, birds, animals, player, horses, 1.0, 0);
    }
    for (const k of craterKoi) {
      assert.ok(
        dragonShrineCraterWaterSurfaceAt(k.x, k.z, k.y) === DRAGON_PORTAL_SHRINE_POS.craterWaterY,
        `Crater koi ${k.id} must remain inside crater lake water`
      );
    }
  });
});
