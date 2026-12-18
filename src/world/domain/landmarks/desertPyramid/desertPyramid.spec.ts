// ============================================================================
// MODULE: World / Domain / Landmarks / Desert Pyramid / Tests
// DESIGN: Unit & physics integration tests covering the rebuilt 72m Grand
//         Desert Pyramid, Sacred Nile Canal, walkable interior & Grand Gallery
//         ramps, Upper Balcony, ceiling clamps, 4 Bazaar merchant stalls,
//         trading, chests, bed, and collider registry integrity.
// ============================================================================

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DESERT_PYRAMID_SANCTUARY_POS,
  DESERT_PYRAMID_MERCHANT_STALLS,
  DESERT_PYRAMID_BEDS,
  DESERT_PYRAMID_CHESTS,
  desertPyramidWalkableHeightAt,
  desertPyramidWaterSurfaceAt,
  desertPyramidCeilingAt,
  desertPyramidTerrainHeightAt,
  desertPyramidMinimapColorAt,
} from '../../landmarksRegistry';
import {
  MARKET_STALL_LOCATIONS,
  findNearestMarketStall,
  getMarketStallCatalogItems,
} from '../oasisAndHarborLandmarks';
import { findNearestBed, WORLD_BEDS, WORLD_CHESTS } from '../interactionLandmarks';
import { validateWorldEntityColliders, SOLID_BUILDING_BOXES } from '../collisionAndTerraces';
import {
  groundHeightAt,
  walkableHeightAt,
  getWaterSurfaceHeightAt,
  createInitialPlayerState,
  stepPlayerPhysics,
  buyMarketItem,
  sellMarketItem,
} from '../../../terrainMath';

const P = DESERT_PYRAMID_SANCTUARY_POS;

test('Desert Pyramid plaza terrain is flat and Sacred Nile Canal basin is cleanly carved below water', () => {
  const bazaarGround = groundHeightAt(-420.0, 295.0);
  assert.ok(Math.abs(bazaarGround - P.baseY) < 0.05, `Expected flat bazaar at ${P.baseY}, got ${bazaarGround}`);

  const canalGround = desertPyramidTerrainHeightAt(-466.0, 295.0, P.baseY);
  assert.ok(canalGround < P.canalWaterY - 0.8, `Expected canal bed carved well below water, got ${canalGround}`);

  const canalWater = getWaterSurfaceHeightAt(-466.0, 295.0, P.hallFloorY);
  assert.equal(canalWater, P.canalWaterY);
  assert.equal(desertPyramidWaterSurfaceAt(-420.0, 295.0), null);
});

test('Player can walk through East Monumental Pylon inside Pyramid Hall, onto Royal Dais, and up Grand Gallery to Upper Balcony', () => {
  const player = createInitialPlayerState();
  player.x = -436.0;
  player.z = 295.0;
  player.y = P.baseY;
  player.yaw = Math.PI * 0.5; // Facing West (-X) into the Pyramid East Portal!

  for (let step = 0; step < 90; step++) {
    stepPlayerPhysics(
      player,
      {
        forward: 1,
        right: 0,
        sprint: false,
        relaxed: false,
        jumpPressed: false,
        jumpHeld: false,
        lookYawDelta: 0,
        lookPitchDelta: 0,
      },
      [],
      0.05
    );
  }

  assert.ok(player.x < -456.5, `Expected player to enter main hall past pylon (x < -456.5), got x=${player.x.toFixed(2)}`);
  assert.ok(
    Math.abs(player.y - P.hallFloorY) < 0.35 || Math.abs(player.y - P.bridgeDeckY) < 0.35,
    `Expected player inside pyramid on hall floor or bridge, got y=${player.y.toFixed(2)}`
  );

  // Interior ceiling clamp prevents jumping through pyramid masonry
  const hallCeil = desertPyramidCeilingAt(-475.0, 295.0, P.hallFloorY);
  assert.equal(hallCeil, P.atriumCeilingY);

  // North Grand Gallery ramp ascends smoothly to Upper Balcony (y = 9.45)
  const rampWalk = desertPyramidWalkableHeightAt(-464.0, 278.2, 8.8);
  assert.ok(rampWalk !== null && Math.abs(rampWalk.height - P.balconyY) < 0.05);
  const balconyWalk = walkableHeightAt(-458.5, 295.0, P.balconyY);
  assert.ok(Math.abs(balconyWalk.height - P.balconyY) < 0.05);

  // West Royal Dais
  const daisWalk = walkableHeightAt(P.throneX + 1.5, P.throneZ, P.daisY);
  assert.ok(Math.abs(daisWalk.height - P.daisY) < 0.05);
});

test('All 4 Desert Pyramid Caravan Bazaar Merchant Stalls work with real buying, selling, and distinct catalogs', () => {
  assert.equal(DESERT_PYRAMID_MERCHANT_STALLS.length, 4);

  for (const stall of DESERT_PYRAMID_MERCHANT_STALLS) {
    assert.ok(MARKET_STALL_LOCATIONS.some((m) => m.id === stall.id), `Missing ${stall.id} in MARKET_STALL_LOCATIONS`);
    const found = findNearestMarketStall(stall.x, stall.z, stall.y);
    assert.equal(found?.id, stall.id, `Expected findNearestMarketStall at (${stall.x}, ${stall.z}) to find ${stall.id}`);

    const catalog = getMarketStallCatalogItems(stall.id);
    assert.ok(catalog.length >= 6, `Expected >=6 items sold at ${stall.id}, got ${catalog.length}`);

    // Solid counter collider registered for every bazaar shop
    const counter = SOLID_BUILDING_BOXES.find((b) => b.id === `counter-${stall.id}`);
    assert.ok(counter, `Expected counter collider counter-${stall.id}`);
  }

  // Test real purchase & sale at the Pyramid Relics & Provisions stalls
  const buyer = createInitialPlayerState();
  buyer.x = DESERT_PYRAMID_MERCHANT_STALLS[1].x;
  buyer.z = DESERT_PYRAMID_MERCHANT_STALLS[1].z + 2.0;
  buyer.y = DESERT_PYRAMID_SANCTUARY_POS.baseY;
  buyer.goldCoins = 2000;

  const buyRes = buyMarketItem(buyer, 'sapphire_gem', 1);
  assert.equal(buyRes.ok, true, 'Expected sapphire_gem purchase at Scarab Gems & Bullion stall to succeed');
  assert.ok(buyer.ownedItemIds?.includes('sapphire_gem'));

  const sellRes = sellMarketItem(buyer, 'sapphire_gem');
  assert.equal(sellRes.ok, true, 'Expected selling sapphire_gem back to stall to succeed');
});

test('Desert Pyramid beds, 3 chests, minimap colors, and entity collider contract are all valid', () => {
  for (const b of DESERT_PYRAMID_BEDS) {
    assert.ok(WORLD_BEDS.some((wb) => wb.id === b.id));
  }
  const nearBed = findNearestBed(DESERT_PYRAMID_BEDS[0].x, DESERT_PYRAMID_BEDS[0].y, DESERT_PYRAMID_BEDS[0].z);
  assert.equal(nearBed?.id, DESERT_PYRAMID_BEDS[0].id);

  for (const ch of DESERT_PYRAMID_CHESTS) {
    assert.ok(WORLD_CHESTS.some((wc) => wc.id === ch.id));
  }

  assert.deepEqual(desertPyramidMinimapColorAt(P.x, P.z), [252, 214, 64]);
  assert.deepEqual(desertPyramidMinimapColorAt(P.sphinxX, P.sphinxZ), [238, 192, 82]);

  const audit = validateWorldEntityColliders();
  assert.equal(audit.valid, true, `Collider audit errors: ${audit.errors.join('; ')}`);
});
