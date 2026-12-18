// ============================================================================
// MODULE: World / Domain / Landmarks / Kukulkan Temple / Tests
// DESIGN: Unit & physics integration tests covering the Kukulkan-Angkor Emerald
//         Step-Temple Citadel, Cosmic Lotus Moat, 3 Causeway Bridges, Gopura
//         Gatehouse, Enterable Jade-King Sanctum Vault, Walkable 3-Tier Step
//         Pyramid Stairs & Summit, Great Pok-ta-Pok Ballcourt, Sacred Cenote
//         Waterfall Pool, 3 Jungle Bazaar Stalls, 2 Beds, 4 Chests, and Colliders.
// ============================================================================

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  KUKULKAN_TEMPLE_POS,
  KUKULKAN_MERCHANT_STALLS,
  KUKULKAN_BEDS,
  KUKULKAN_CHESTS,
  kukulkanJungleFactorAt,
  kukulkanTerrainHeightAt,
  kukulkanWaterSurfaceAt,
  kukulkanCeilingAt,
  kukulkanWalkableHeightAt,
  kukulkanMinimapColorAt,
} from '../../landmarksRegistry';
import {
  MARKET_STALL_LOCATIONS,
  findNearestMarketStall,
  getMarketStallCatalogItems,
} from '../oasisAndHarborLandmarks';
import {
  findNearestBed,
  findNearestWorldChest,
  WORLD_BEDS,
  WORLD_CHESTS,
} from '../interactionLandmarks';
import { validateWorldEntityColliders, SOLID_BUILDING_BOXES } from '../collisionAndTerraces';
import {
  groundHeightAt,
  walkableHeightAt,
  getWaterSurfaceHeightAt,
  getRoofHeightAt,
  createInitialPlayerState,
  stepPlayerPhysics,
  buyMarketItem,
  sellMarketItem,
  sampleMinimapColorAt,
} from '../../../terrainMath';

const K = KUKULKAN_TEMPLE_POS;

test('Kukulkan-Angkor valley plaza is level, moat & cenote carve below water, and jungle halo suppresses desert', () => {
  const plazaG = groundHeightAt(-492.0, K.z);
  assert.ok(Math.abs(plazaG - K.terrainBaseY) < 0.05, `Expected plaza ground ~${K.terrainBaseY}, got ${plazaG}`);

  // Cosmic Lotus Moat carved to moatBedY (2.0m) with swimmable water at 4.1m
  const moatGround = kukulkanTerrainHeightAt(K.x + 48.0, K.z + 20.0, K.terrainBaseY);
  assert.equal(moatGround, K.moatBedY);
  assert.equal(getWaterSurfaceHeightAt(K.x + 48.0, K.z + 20.0, K.moatWaterY), K.moatWaterY);

  // Walking across East Naga Causeway Bridge at bridgeDeckY sees null water surface
  assert.equal(kukulkanWaterSurfaceAt(K.x + 48.0, K.z, K.bridgeDeckY), null);

  // Deep Sacred Cenote Pool carved to 0.6m with water at 2.6m, cliff rises high behind cenote
  const cenoteBed = groundHeightAt(K.cenoteX, K.cenoteZ);
  assert.ok(Math.abs(cenoteBed - K.cenoteBedY) < 0.05);
  assert.equal(getWaterSurfaceHeightAt(K.cenoteX, K.cenoteZ, K.cenoteWaterY), K.cenoteWaterY);

  const waterfallCliff = groundHeightAt(K.cenoteX, K.waterfallCliffZ + 10.0);
  assert.ok(waterfallCliff > 20.0, `Expected high waterfall cliff behind cenote, got ${waterfallCliff}`);

  // Rainforest halo active around temple center
  assert.ok(kukulkanJungleFactorAt(K.x, K.z) > 0.9);
});

test('Player walks cleanly across East Naga Bridge, through Gopura into Jade-King Sanctum and onto Dais', () => {
  const player = createInitialPlayerState();
  player.x = -504.0;
  player.z = K.z;
  player.y = K.plazaDeckY;
  player.yaw = Math.PI * 0.5; // Facing West (-X) straight across Naga Causeway & through Gopura!

  for (let step = 0; step < 160; step++) {
    stepPlayerPhysics(
      player,
      {
        forward: 1,
        right: 0,
        sprint: true,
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

  // Should have crossed East Bridge (-506..-518), passed Gopura (-513.5..-518.5), crossed East Tier-1 portal (-529..-542), and entered Sanctum!
  assert.ok(player.x < -544.0, `Expected player to cross bridge & Gopura inside Sanctum hall (x < -544), got x=${player.x.toFixed(2)}`);
  assert.ok(
    Math.abs(player.y - K.hallFloorY) < 0.35 || Math.abs(player.y - K.daisY) < 0.35,
    `Expected player standing on Sanctum floor/dais, got y=${player.y.toFixed(2)}`
  );

  // Gopura pier and Tier 1 outer wall block off-axis movement
  const wallBlocked = createInitialPlayerState();
  wallBlocked.x = -509.0;
  wallBlocked.z = K.z - 6.0; // Directly east of North Gopura Pier
  wallBlocked.y = K.bridgeDeckY;
  wallBlocked.yaw = Math.PI * 0.5;
  for (let step = 0; step < 40; step++) {
    stepPlayerPhysics(
      wallBlocked,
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
  assert.ok(wallBlocked.x >= -514.2, `Expected North Gopura Pier to block player, got x=${wallBlocked.x.toFixed(2)}`);
});

test('All pyramid stair flights climb smoothly to Tier 3 Summit Sanctuary and Sanctum ceiling blocks jump clipping', () => {
  // Tier 1 -> Tier 2 -> Tier 3 -> Summit floor
  const t1Walk = kukulkanWalkableHeightAt(K.x, K.z - 33.25, 7.0);
  assert.ok(t1Walk !== null && t1Walk.height > K.islandDeckY + 1.5 && t1Walk.height < K.tier1DeckY);

  const t2Walk = walkableHeightAt(K.x, K.z - 24.5, 11.8);
  assert.ok(t2Walk.height > K.tier1DeckY + 1.5 && t2Walk.height < K.tier2DeckY);

  const t3Walk = walkableHeightAt(K.x, K.z - 14.5, 16.5);
  assert.ok(t3Walk.height > K.tier2DeckY + 1.5 && t3Walk.height < K.tier3DeckY);

  const summitWalk = walkableHeightAt(K.x, K.z, K.summitFloorY);
  assert.equal(summitWalk.height, K.summitFloorY);

  // Ceilings exposed both in landmark helper and world roof system
  assert.equal(kukulkanCeilingAt(K.x, K.z, K.hallFloorY), K.hallCeilingY);
  assert.equal(getRoofHeightAt(-516.0, K.z), K.gopuraCeilingY);

  // Sacred Cenote stairs descend toward pool bed & water triggers swimming off stairs
  const cenoteStair = kukulkanWalkableHeightAt(K.cenoteX, (K.cenoteStairTopZ + K.cenoteStairBottomZ) * 0.5, 3.5);
  assert.ok(cenoteStair !== null && cenoteStair.height < K.plazaDeckY && cenoteStair.height > K.cenoteBedY);
  const cenoteCenterWalk = kukulkanWalkableHeightAt(K.cenoteX, K.cenoteZ, 1.0);
  assert.equal(cenoteCenterWalk?.surface, 'ground');
  assert.equal(cenoteCenterWalk?.height, K.cenoteBedY);
});

test('All 3 Kukulkan Jungle Bazaar shops, 2 beds, 4 chests, minimap colors, and collider audit pass cleanly', () => {
  assert.equal(KUKULKAN_MERCHANT_STALLS.length, 3);
  for (const stall of KUKULKAN_MERCHANT_STALLS) {
    assert.ok(MARKET_STALL_LOCATIONS.some((m) => m.id === stall.id), `Missing ${stall.id} in MARKET_STALL_LOCATIONS`);
    const found = findNearestMarketStall(stall.x, stall.z, stall.y);
    assert.equal(found?.id, stall.id);
    const catalog = getMarketStallCatalogItems(stall.id);
    assert.ok(catalog.length >= 8, `Expected >=8 items in ${stall.id}, got ${catalog.length}`);
    assert.ok(SOLID_BUILDING_BOXES.some((b) => b.id === `counter-${stall.id}`));
  }

  // Test real buy & sell flow at Jade & Relic Lapidary
  const buyer = createInitialPlayerState();
  buyer.x = KUKULKAN_MERCHANT_STALLS[1].x;
  buyer.z = KUKULKAN_MERCHANT_STALLS[1].z - 2.0;
  buyer.y = K.plazaDeckY;
  buyer.goldCoins = 3000;
  const buyRes = buyMarketItem(buyer, 'cavern_diamond', 1);
  assert.equal(buyRes.ok, true, 'Expected cavern_diamond purchase to succeed');
  const sellRes = sellMarketItem(buyer, 'cavern_diamond');
  assert.equal(sellRes.ok, true, 'Expected cavern_diamond sale to succeed');

  // Beds
  assert.equal(KUKULKAN_BEDS.length, 2);
  for (const b of KUKULKAN_BEDS) {
    assert.ok(WORLD_BEDS.some((wb) => wb.id === b.id));
    assert.equal(findNearestBed(b.x, b.y, b.z)?.id, b.id);
  }

  // Chests
  assert.equal(KUKULKAN_CHESTS.length, 4);
  for (const ch of KUKULKAN_CHESTS) {
    assert.ok(WORLD_CHESTS.some((wc) => wc.id === ch.id));
    assert.equal(findNearestWorldChest(ch.x, ch.y, ch.z)?.id, ch.id);
  }

  // Minimap topographic colors
  assert.deepEqual(kukulkanMinimapColorAt(K.x, K.z), [34, 197, 132]);
  assert.deepEqual(sampleMinimapColorAt(K.x + 48.0, K.z + 20.0), [24, 158, 148]);
  assert.deepEqual(sampleMinimapColorAt(K.cenoteX, K.cenoteZ), [20, 184, 166]);

  // Global entity collider integrity audit
  const audit = validateWorldEntityColliders();
  assert.equal(audit.valid, true, `Collider audit errors: ${audit.errors.join('; ')}`);
});
