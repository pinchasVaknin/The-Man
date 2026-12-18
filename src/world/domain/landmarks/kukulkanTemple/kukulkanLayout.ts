// ============================================================================
// MODULE: World / Domain / Landmarks / Kukulkan Temple / Layout
// DESIGN: Immutable architectural & spatial specification for Kukulkan-Angkor:
//         The Emerald Jungle Step-Temple Citadel, 112m Cosmic Lotus Moat,
//         7-Headed Naga Serpent Causeway, 3-Spire Khmer Gopura Gatehouse,
//         5-Tower Mount Meru Step-Pyramid with Enterable Jade-King Sanctum Crypt,
//         Great Pok-ta-Pok Ballcourt, Jaguar Warrior Pavilion, Terraced Sacred
//         Cenote Sinkhole & Waterfall, and 3-Stall Jungle Bazaar (SRP)
// SUMMARY: Single source of truth consumed by terrain math, colliders, shops,
//          beds, chests, minimap, and the 3D procedural builder.
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import type { IWorldChest, InventoryItemId } from '../../worldTypes';
import { t } from '../../../../locales';
// #endregion

// ======================== CORE LANDMARK POSITIONS ======================== \\
// #region Core Landmark Positions
/**
 * Summary: Kukulkan-Angkor — The Emerald Step-Temple Citadel at (-560, 880) in the Deep South-West Rainforest.
 * Design: Combines Angkor Wat's rectangular cosmic moat, Naga serpent causeway, 3-spire gopura,
 *         3 concentric terraces, and 5 Mount Meru lotus-bud Prasat towers with Chichen Itza's
 *         feathered-serpent balustrades, sunken Sacred Cenote + cliff waterfall, and Great Ballcourt.
 *         Zero puzzles, zero telescopes, zero archery targets.
 */
export const KUKULKAN_TEMPLE_POS = {
  x: -560.0,
  z: 880.0,

  // Valley Terrace & Moat Elevations (decks sit >= +8cm proud above terrain to avoid Z-fighting)
  terrainBaseY: 4.52,
  plazaDeckY: 4.6,
  islandDeckY: 4.68,
  bridgeDeckY: 4.74,

  // Cosmic Lotus Moat (outer 108m x 108m square, island 84m x 84m -> 12m wide swimmable water ring)
  moatOuterHalf: 54.0,
  moatInnerHalf: 42.0,
  moatWaterY: 4.1,
  moatBedY: 2.0,
  bridgeHalfW: 4.5, // 9m wide cardinal bridges across N, S, E moat

  // East Arrival Plaza & Jungle Bazaar (x in [-506, -478], z in [854, 906])
  eastPlazaMinX: -506.0,
  eastPlazaMaxX: -478.0,
  eastPlazaMinZ: 854.0,
  eastPlazaMaxZ: 906.0,
  eastTrailJoinX: -478.0,

  // East 3-Spire Carved Khmer Gopura Gatehouse (on East Island edge above bridgehead)
  gopuraMinX: -518.5,
  gopuraMaxX: -513.5,
  gopuraMinZ: 871.0,
  gopuraMaxZ: 889.0,
  gopuraPortalHalfW: 3.0, // Open arched doorway: z in [877.0, 883.0]
  gopuraCeilingY: 10.68,

  // Central 5-Tower Kukulkan-Meru Step-Pyramid (center (-560, 880))
  tier1Half: 31.0, // x in [-591, -529], z in [849, 911]
  tier1DeckY: 9.48,
  tier2Half: 21.5, // x in [-581.5, -538.5], z in [858.5, 901.5]
  tier2DeckY: 14.28,
  tier3Half: 11.5, // x in [-571.5, -548.5], z in [868.5, 891.5]
  tier3DeckY: 19.08,
  summitFloorY: 19.24,
  summitCeilingY: 24.4,
  summitSpireTopY: 36.8,
  sanctumWallHalf: 6.2, // Crown sanctuary footprint
  sanctumDoorHalf: 2.7,

  // Enterable Torchlit Inner Sanctum Hall (inside Tier 1)
  hallMinX: -578.0,
  hallMaxX: -542.0,
  hallMinZ: 866.0,
  hallMaxZ: 894.0,
  hallFloorY: 4.76,
  hallCeilingY: 8.92,
  hallPortalHalfW: 3.0, // East & West vaulted approach passages (z in [877.0, 883.0])

  // West Jade-King Altar Dais inside Inner Sanctum
  daisMinX: -576.0,
  daisMaxX: -568.5,
  daisMinZ: 874.5,
  daisMaxZ: 885.5,
  daisY: 5.56,
  kingStatueX: -573.5,
  kingStatueZ: 880.0,

  // Corner Prasat Lotus Towers perched on Tier 2 corners (offset +-17.5m from center)
  cornerTowerOffset: 17.5,
  cornerTowerHalf: 2.6,
  cornerTowerTopY: 26.8,

  // Tier 1 Stairways: N/S centered + East twin flanking stairs (straddling East Sanctum Portal!)
  tier1NorthSouthStairHalfW: 2.8,
  tier1StairFootOffset: 35.5, // from center (-35.5..+35.5 = +-35.5)
  tier1StairTopOffset: 31.0,
  eastFlankStairNorthMinZ: 863.5,
  eastFlankStairNorthMaxZ: 869.0,
  eastFlankStairSouthMinZ: 891.0,
  eastFlankStairSouthMaxZ: 896.5,

  // Tier 2 & Tier 3 Cardinal Stairways (centered on N, S, E, W)
  tier2StairHalfW: 2.6,
  tier2StairFootOffset: 27.5,
  tier2StairTopOffset: 21.5,
  tier3StairHalfW: 2.4,
  tier3StairFootOffset: 17.5,
  tier3StairTopOffset: 11.5,

  // North Courtyard — Great Pok-ta-Pok Ballcourt & Jaguar Warrior Lodge
  northPlazaMinX: -590.0,
  northPlazaMaxX: -532.0,
  northPlazaMinZ: 792.0,
  northPlazaMaxZ: 826.0,
  ballcourtFieldMinX: -569.5,
  ballcourtFieldMaxX: -550.5,
  ballcourtFieldMinZ: 796.5,
  ballcourtFieldMaxZ: 822.0,
  ballcourtWallThickX: 3.8,
  ballcourtWallHeight: 5.4,
  warriorPavilionX: -584.0,
  warriorPavilionZ: 809.0,
  warriorPavilionHalfX: 5.2,
  warriorPavilionHalfZ: 5.5,

  // South Courtyard — Great Sacred Cenote Sinkhole & Jungle Waterfall
  southPlazaMinX: -586.0,
  southPlazaMaxX: -534.0,
  southPlazaMinZ: 934.0,
  southPlazaMaxZ: 976.0,
  cenoteX: -560.0,
  cenoteZ: 954.0,
  cenoteRadius: 13.5,
  cenoteWaterY: 2.6,
  cenoteBedY: 0.6,
  cenoteStairMinX: -562.5,
  cenoteStairMaxX: -557.5,
  cenoteStairTopZ: 940.0,
  cenoteStairBottomZ: 946.5,
  waterfallCliffZ: 969.0,
} as const;
// #endregion

// ======================== APPROACH TRAIL WAYPOINTS ======================== \\
// #region Approach Trail Waypoints
export interface IKukulkanWaypoint {
  readonly x: number;
  readonly z: number;
}

/** Smooth emerald jungle trail linking the southern frontier road into Kukulkan's East Arrival Plaza. */
export const KUKULKAN_APPROACH_WAYPOINTS: readonly IKukulkanWaypoint[] = [
  { x: -295.0, z: 792.0 },
  { x: -348.0, z: 818.0 },
  { x: -405.0, z: 848.0 },
  { x: -448.0, z: 868.0 },
  { x: KUKULKAN_TEMPLE_POS.eastTrailJoinX, z: KUKULKAN_TEMPLE_POS.z },
] as const;
// #endregion

// ======================== JUNGLE BAZAAR MERCHANT STALLS ======================== \\
// #region Jungle Bazaar Merchant Stalls
export interface IKukulkanBazaarStallDef {
  readonly id: string;
  readonly name: string;
  readonly shopType: 'swords' | 'stone' | 'food';
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly facingYaw: number;
  readonly radius: number;
  readonly canopyPrimaryHex: number;
  readonly canopyAccentHex: number;
  readonly robeColorHex: number;
  readonly allowedItemIds: readonly InventoryItemId[];
}

export const KUKULKAN_MERCHANT_STALLS: readonly IKukulkanBazaarStallDef[] = [
  {
    id: 'market-kukulkan-armory',
    name: t('landmarks.market_kukulkan_armory'),
    shopType: 'swords',
    x: -493.0,
    y: KUKULKAN_TEMPLE_POS.plazaDeckY,
    z: 864.5,
    facingYaw: 0, // Faces South (+Z) toward the East Processional Avenue
    radius: 4.5,
    canopyPrimaryHex: 0x0f766e,
    canopyAccentHex: 0xf59e0b,
    robeColorHex: 0x0d9488,
    allowedItemIds: [
      'sword',
      'katana_imperial',
      'celestial_jin_sword',
      'bow',
      'elven_longbow',
      'dragonbone_bow',
      'arrow_normal',
      'arrow_fire',
      'arrow_wind',
    ],
  },
  {
    id: 'market-kukulkan-jade',
    name: t('landmarks.market_kukulkan_jade'),
    shopType: 'stone',
    x: -493.0,
    y: KUKULKAN_TEMPLE_POS.plazaDeckY,
    z: 895.5,
    facingYaw: Math.PI, // Faces North (-Z) toward the East Processional Avenue
    radius: 4.5,
    canopyPrimaryHex: 0x047857,
    canopyAccentHex: 0xfde047,
    robeColorHex: 0x15803d,
    allowedItemIds: [
      'crystal_gem',
      'sapphire_gem',
      'amethyst_gem',
      'cavern_diamond',
      'dwarven_gold_ingot',
      'dwarven_gold_ore',
      'marble_pillar_stone',
      'cut_granite_blocks',
    ],
  },
  {
    id: 'market-kukulkan-spices',
    name: t('landmarks.market_kukulkan_spices'),
    shopType: 'food',
    x: -482.5,
    y: KUKULKAN_TEMPLE_POS.plazaDeckY,
    z: 895.5,
    facingYaw: Math.PI, // Faces North (-Z) toward the East Processional Avenue
    radius: 4.5,
    canopyPrimaryHex: 0xb91c1c,
    canopyAccentHex: 0xfacc15,
    robeColorHex: 0xb45309,
    allowedItemIds: [
      'fresh_bread_loaf',
      'red_orchard_apples',
      'harbor_cheese_wheel',
      'roasted_meat',
      'deer_meat',
      'wild_berries',
      'torch',
      'prospector_lantern',
      'trap_snare',
      'trap_net',
      'oak_timber',
    ],
  },
] as const;
// #endregion

// ======================== BEDS, CHESTS & JUNGLE TREES ======================== \\
// #region Beds, Chests & Jungle Trees
export const KUKULKAN_BEDS = [
  {
    id: 'bed-kukulkan-priest',
    name: t('beds.kukulkan_priest'),
    x: -573.0,
    y: KUKULKAN_TEMPLE_POS.hallFloorY + 0.16,
    z: 869.5,
    yaw: 0,
    interactRadius: 3.4,
  },
  {
    id: 'bed-kukulkan-warrior',
    name: t('beds.kukulkan_warrior'),
    x: KUKULKAN_TEMPLE_POS.warriorPavilionX,
    y: KUKULKAN_TEMPLE_POS.islandDeckY + 0.16,
    z: KUKULKAN_TEMPLE_POS.warriorPavilionZ - 2.0,
    yaw: 0,
    interactRadius: 3.4,
  },
] as const;

export const KUKULKAN_CHESTS: readonly IWorldChest[] = [
  {
    id: 'chest-kukulkan-sanctum',
    name: 'Jade-King Sanctum Relic Coffer',
    x: -573.0,
    y: KUKULKAN_TEMPLE_POS.hallFloorY,
    z: 890.5,
    interactRadius: 4.0,
    goldCoins: 90,
    contents: ['celestial_jin_sword', 'cavern_diamond', 'dwarven_gold_ingot', 'sapphire_gem'],
  },
  {
    id: 'chest-kukulkan-summit',
    name: 'Quetzal Sun-Crown Treasury Chest',
    x: -560.0,
    y: KUKULKAN_TEMPLE_POS.summitFloorY,
    z: 880.0,
    interactRadius: 4.0,
    goldCoins: 120,
    contents: ['dragonbone_bow', 'imperial_armor', 'arrow_wind', 'crystal_gem', 'amethyst_gem'],
  },
  {
    id: 'chest-kukulkan-ballcourt',
    name: 'Pok-ta-Pok Champion Vault',
    x: -560.0,
    y: KUKULKAN_TEMPLE_POS.plazaDeckY + 0.36,
    z: 794.6,
    interactRadius: 4.0,
    goldCoins: 55,
    contents: ['elven_cloak', 'katana_imperial', 'arrow_fire', 'roasted_meat'],
  },
  {
    id: 'chest-kukulkan-cenote',
    name: 'Sacred Cenote Offering Chest',
    x: -575.5,
    y: KUKULKAN_TEMPLE_POS.plazaDeckY,
    z: 954.0,
    interactRadius: 4.0,
    goldCoins: 75,
    contents: ['sapphire_gem', 'prospector_lantern', 'elven_longbow', 'dwarven_gold_ore'],
  },
] as const;

export const KUKULKAN_JUNGLE_PALMS = [
  // East Plaza Tropical Corner Framing (clear of stalls & trail)
  { x: -480.0, z: 857.5, scale: 1.18, seed: 1.1 },
  { x: -502.5, z: 857.0, scale: 1.12, seed: 2.4 },
  { x: -502.5, z: 903.0, scale: 1.15, seed: 3.7 },
  { x: -479.5, z: 903.0, scale: 1.08, seed: 4.9 },
  // Island Corner Gardens (clear of pyramid plinths)
  { x: -522.0, z: 842.0, scale: 1.24, seed: 5.3 },
  { x: -522.0, z: 918.0, scale: 1.22, seed: 6.1 },
  { x: -598.0, z: 842.0, scale: 1.26, seed: 7.4 },
  { x: -598.0, z: 918.0, scale: 1.2, seed: 8.8 },
  // North Ballcourt Perimeter Trees
  { x: -535.0, z: 794.5, scale: 1.16, seed: 9.2 },
  { x: -587.0, z: 794.5, scale: 1.18, seed: 10.6 },
  // South Sacred Cenote Rainforest Rim Palms
  { x: -537.5, z: 942.5, scale: 1.25, seed: 11.4 },
  { x: -582.5, z: 942.5, scale: 1.22, seed: 12.1 },
  { x: -538.5, z: 968.5, scale: 1.3, seed: 13.7 },
  { x: -581.5, z: 968.5, scale: 1.28, seed: 14.3 },
] as const;
// #endregion
