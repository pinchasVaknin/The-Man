// ============================================================================
// MODULE: World / Domain / Landmarks / Desert Pyramid / Layout
// DESIGN: Immutable coordinate & architectural specification for the Grand Pyramid
//         of Ra-Khem, Sacred Nile Canal, Pharaoh's Throne Sanctuary, Upper Balcony,
//         Twin Granite Obelisks, Great Sphinx, and 4-Stall Caravan Bazaar (SRP)
// SUMMARY: Single source of truth consumed by terrain math, colliders, shops,
//          chests, beds, minimap, and the 3D procedural builder.
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import type { IWorldChest, InventoryItemId } from '../../worldTypes';
import { t } from '../../../../locales';
// #endregion

// ======================== CORE LANDMARK POSITIONS ======================== \\
// #region Core Landmark Positions
/**
 * Summary: Grand Desert Pyramid & Caravan Bazaar Sanctuary at (-475, 295) in the Western Desert.
 * Design: Colossal 72m x 72m limestone pyramid (peak y = 38.35m) with an enterable columned
 *         interior hall, sunken turquoise Nile canal & arched bridge, enthroned Immortal Pharaoh
 *         shrine, twin Grand Gallery ascending ramps to an East Sun-Loggia balcony, and an
 *         eastern sandstone forecourt housing a sculpted Great Sphinx, twin obelisks, palm oasis,
 *         and 4 specialized merchant bazaar shops.
 */
export const DESERT_PYRAMID_SANCTUARY_POS = {
  x: -475.0,
  z: 295.0,
  baseY: 2.35,
  topY: 38.35,
  halfBase: 36.0,
  topHalf: 4.5,
  apexCapBaseY: 33.85,
  rampMaxX: -398.0,
  rampHalfWidthZ: 4.2,

  // Walkable Interior Dimensions (x in [-494, -456], z in [276, 314])
  hallFloorY: 2.65,
  hallInnerHalf: 19.0,
  hallMinX: -494.0,
  hallMaxX: -455.2,
  hallMinZ: 276.0,
  hallMaxZ: 314.0,
  hallCeilingY: 13.85,
  atriumCeilingY: 19.35,

  // East Monumental Pylon Entrance Portal (7.2m wide x 6.8m tall)
  pylonFrontX: -440.5,
  pylonBackX: -455.2,
  portalHalfWidthZ: 3.6,
  portalCeilingY: 9.45,

  // Interior Sunken Sacred Nile Canal & Central Arched Bridge
  canalMinX: -482.0,
  canalMaxX: -460.0,
  canalMinZ: 289.5,
  canalMaxZ: 300.5,
  canalWaterY: 2.35,
  canalBedY: 1.45,
  bridgeMinX: -478.0,
  bridgeMaxX: -472.0,
  bridgeMinZ: 289.0,
  bridgeMaxZ: 301.0,
  bridgeDeckY: 3.25,

  // West Royal Pharaoh's Sanctuary Dais
  daisMinX: -493.5,
  daisMaxX: -484.0,
  daisMinZ: 287.5,
  daisMaxZ: 302.5,
  daisY: 3.45,
  throneX: -491.2,
  throneZ: 295.0,

  // Twin Interior Grand Gallery Ascending Ramps & Upper East Viewing Balcony
  galleryRampStartX: -480.0,
  galleryRampEndX: -464.0,
  galleryNorthRampMinZ: 276.5,
  galleryNorthRampMaxZ: 280.2,
  gallerySouthRampMinZ: 309.8,
  gallerySouthRampMaxZ: 313.5,
  balconyMinX: -464.0,
  balconyMaxX: -455.2,
  balconyMinZ: 276.5,
  balconyMaxZ: 313.5,
  balconyY: 9.45,

  // Exterior Forecourt, Bazaar Plaza, Obelisks & Great Sphinx
  bazaarMinX: -442.5,
  bazaarMaxX: -396.0,
  bazaarMinZ: 266.0,
  bazaarMaxZ: 324.0,
  obeliskX: -435.5,
  obeliskOffsetZ: 9.5,
  sphinxX: -414.0,
  sphinxZ: 322.5,
  palmOasisX: -414.0,
  palmOasisZ: 268.0,
  westTrailJoinX: -514.0,
  eastTrailJoinX: -396.0,
} as const;
// #endregion

// ======================== CARAVAN BAZAAR MERCHANT STALLS ======================== \\
// #region Caravan Bazaar Merchant Stalls
export interface IPyramidBazaarStallDef {
  readonly id: string;
  readonly name: string;
  readonly shopType: 'swords' | 'stone' | 'clothing_and_timber' | 'food';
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

export const DESERT_PYRAMID_MERCHANT_STALLS: readonly IPyramidBazaarStallDef[] = [
  {
    id: 'market-pyramid-weapons',
    name: t('landmarks.market_pyramid_weapons'),
    shopType: 'swords',
    x: -427.0,
    y: DESERT_PYRAMID_SANCTUARY_POS.baseY,
    z: 282.0,
    facingYaw: 0, // Faces South (+Z) toward the Processional Avenue
    radius: 4.5,
    canopyPrimaryHex: 0xb91c1c,
    canopyAccentHex: 0xf59e0b,
    robeColorHex: 0x991b1b,
    allowedItemIds: [
      'sword',
      'katana_imperial',
      'celestial_jin_sword',
      'elven_longbow',
      'dragonbone_bow',
      'arrow_normal',
      'arrow_fire',
      'arrow_wind',
    ],
  },
  {
    id: 'market-pyramid-relics',
    name: t('landmarks.market_pyramid_relics'),
    shopType: 'stone',
    x: -413.0,
    y: DESERT_PYRAMID_SANCTUARY_POS.baseY,
    z: 282.0,
    facingYaw: 0, // Faces South (+Z) toward the Processional Avenue
    radius: 4.5,
    canopyPrimaryHex: 0x0f766e,
    canopyAccentHex: 0xfbbf24,
    robeColorHex: 0x0e7490,
    allowedItemIds: [
      'dwarven_gold_ore',
      'dwarven_gold_ingot',
      'crystal_gem',
      'cavern_diamond',
      'amethyst_gem',
      'sapphire_gem',
      'marble_pillar_stone',
      'cut_granite_blocks',
    ],
  },
  {
    id: 'market-pyramid-outfitter',
    name: t('landmarks.market_pyramid_outfitter'),
    shopType: 'clothing_and_timber',
    x: -427.0,
    y: DESERT_PYRAMID_SANCTUARY_POS.baseY,
    z: 308.0,
    facingYaw: Math.PI, // Faces North (-Z) toward the Processional Avenue
    radius: 4.5,
    canopyPrimaryHex: 0x1e40af,
    canopyAccentHex: 0xfbbf24,
    robeColorHex: 0x1d4ed8,
    allowedItemIds: [
      'simple_tunic',
      'ranger_garb',
      'elven_cloak',
      'imperial_armor',
      'torch',
      'prospector_lantern',
      'ancient_dwarven_horn',
      'wolf_hide',
      'jaguar_hide',
      'crocodile_hide',
    ],
  },
  {
    id: 'market-pyramid-provisions',
    name: t('landmarks.market_pyramid_provisions'),
    shopType: 'food',
    x: -413.0,
    y: DESERT_PYRAMID_SANCTUARY_POS.baseY,
    z: 308.0,
    facingYaw: Math.PI, // Faces North (-Z) toward the Processional Avenue
    radius: 4.5,
    canopyPrimaryHex: 0x15803d,
    canopyAccentHex: 0xfef3c7,
    robeColorHex: 0xa16207,
    allowedItemIds: [
      'fresh_bread_loaf',
      'red_orchard_apples',
      'harbor_cheese_wheel',
      'roasted_meat',
      'deer_meat',
      'wild_berries',
      'oak_timber',
      'trap_snare',
      'trap_net',
      'twine_fiber',
    ],
  },
] as const;
// #endregion

// ======================== BEDS, CHESTS & PROPS ======================== \\
// #region Beds, Chests & Props
export const DESERT_PYRAMID_BEDS = [
  {
    id: 'bed-pyramid-royal',
    name: t('beds.pyramid_royal'),
    x: -489.5,
    y: DESERT_PYRAMID_SANCTUARY_POS.hallFloorY + 0.16,
    z: 310.5,
    yaw: Math.PI,
    interactRadius: 3.4,
  },
] as const;

export const DESERT_PYRAMID_CHESTS: readonly IWorldChest[] = [
  {
    id: 'chest-pyramid-treasury',
    name: "Pharaoh's Golden Treasury Chest",
    x: -489.0,
    y: DESERT_PYRAMID_SANCTUARY_POS.hallFloorY,
    z: 279.0,
    interactRadius: 4.0,
    goldCoins: 85,
    contents: ['cavern_diamond', 'celestial_jin_sword', 'dwarven_gold_ingot', 'sapphire_gem'],
  },
  {
    id: 'chest-pyramid-vizier',
    name: "Royal Vizier's Expedition Coffer",
    x: -483.0,
    y: DESERT_PYRAMID_SANCTUARY_POS.hallFloorY,
    z: 311.5,
    interactRadius: 4.0,
    goldCoins: 35,
    contents: ['elven_cloak', 'arrow_fire', 'roasted_meat', 'torch', 'prospector_lantern'],
  },
  {
    id: 'chest-pyramid-balcony',
    name: 'Sun-Loggia High Relic Coffer',
    x: -458.5,
    y: DESERT_PYRAMID_SANCTUARY_POS.balconyY,
    z: 295.0,
    interactRadius: 4.0,
    goldCoins: 60,
    contents: ['dragonbone_bow', 'imperial_armor', 'crystal_gem', 'arrow_wind'],
  },
] as const;

export const DESERT_PYRAMID_PALMS = [
  { x: -421.0, z: 264.5, scale: 1.08, seed: 1.2 },
  { x: -406.5, z: 264.8, scale: 1.16, seed: 2.7 },
  { x: -428.0, z: 272.0, scale: 0.96, seed: 4.1 },
  { x: -399.5, z: 273.5, scale: 1.02, seed: 5.5 },
  { x: -402.0, z: 319.5, scale: 1.1, seed: 6.8 },
  { x: -427.5, z: 324.5, scale: 0.98, seed: 8.3 },
] as const;
// #endregion
