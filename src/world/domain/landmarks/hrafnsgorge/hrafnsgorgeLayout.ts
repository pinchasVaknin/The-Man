// ============================================================================
// MODULE: World / Domain / Landmarks / Hrafnsgorge / Layout
// DESIGN: Immutable spatial blueprint for Hrafnsgorge — Obsidian Basalt Sanctuary & Hanging Stave Hall (SRP)
// SUMMARY: Defines coordinates in the deep North-Northwest highlands (-410, -800) for the
//          Basalt Pilgrim Way, South Gorge Forecourt, Porte Hrafn Gatehouse, Suspended Gorge
//          Bridge, Central Basalt Island Plaza, Twin Geothermal Koi Basins, Viking Longbow
//          Archery Range, enterable Borgund Dragon-Gable Stave Great Hall, North Lagoon
//          Switchback Stair & Geothermal Pier, West Carved Obsidian Vault Crypt, East
//          Hanging Cliffside Monastery Gallery, High Gorge Sky-Bridge, North Waterfall
//          Overlook, Bell-Spire Watchtower & Horizon Spyglass, Runestones, chests, and flora.
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import type {
  IArcheryTargetDef,
  IFortressDoorDef,
  IWorldChest,
} from '../../worldTypes';
import { ARCHERY_TARGET_DIMENSIONS } from '../fortressLandmarks';
import type { IWorldBedDef } from '../interactionLandmarks';
import { t } from '../../../../locales';
// #endregion

// ======================== CORE SPATIAL ANCHORS ======================== \\
// #region Core Spatial Anchors
export const HRAFNSGORGE_POS = {
  // Complex heart in the North-Northwest Basalt Highland Gorge
  x: -410.0,
  z: -800.0,
  zoneRadius: 160.0,

  // Geothermal Emerald Crater Basin
  craterCenterX: -410.0,
  craterCenterZ: -802.0,
  craterBedY: 14.0,
  craterWaterY: 17.8,

  // South Gorge Forecourt & Porte Hrafn Gatehouse (z=-734..-720, y=28.4m)
  forecourtMinX: -422.0,
  forecourtMaxX: -398.0,
  forecourtMinZ: -734.0,
  forecourtMaxZ: -720.0,
  forecourtY: 28.4,
  gatehouseZ: -733.0,

  // Suspended Iron-Cedar Gorge Bridge over Crater Chasm (z=-770..-734, x=-410 +- 3.4)
  bridgeStartZ: -734.0,
  bridgeEndZ: -770.0,
  bridgeHalfW: 3.4,
  bridgeCrownLift: 0.55,

  // Central Basalt Island Citadel Plaza (x=-438..-382, z=-818..-770, y=31.2m)
  plazaY: 31.2,
  plazaMinX: -438.0,
  plazaMaxX: -382.0,
  plazaMinZ: -818.0,
  plazaMaxZ: -770.0,

  // Twin Plaza Geothermal Koi Pools
  westPondX: -422.5,
  westPondZ: -785.0,
  eastPondX: -397.5,
  eastPondZ: -785.0,
  pondR: 4.0,
  pondWaterY: 31.0,
  pondBedY: 29.8,

  // Enterable Borgund Dragon-Gable Stave Great Hall (Skaldhall)
  hallMinX: -424.0,
  hallMaxX: -396.0,
  hallMinZ: -818.0,
  hallMaxZ: -794.0,
  hallFloorY: 31.4,
  hallRoofY: 40.6,

  // North Causeway Landing & Switchback Stair down to Geothermal Lagoon Pier
  northLandingMinX: -414.0,
  northLandingMaxX: -406.0,
  northLandingMinZ: -825.0,
  northLandingMaxZ: -818.0,

  stair1MinX: -413.0,
  stair1MaxX: -407.0,
  stair1TopZ: -825.0,
  stair1FootZ: -833.0,
  midLandingY: 24.8,
  midLandingMinX: -414.0,
  midLandingMaxX: -406.0,
  midLandingMinZ: -838.0,
  midLandingMaxZ: -833.0,

  stair2MinX: -424.0,
  stair2MaxX: -414.0,
  stair2MinZ: -838.0,
  stair2MaxZ: -833.0,

  pierMinX: -438.0,
  pierMaxX: -424.0,
  pierMinZ: -844.0,
  pierMaxZ: -830.0,
  pierY: 18.4,

  // West Basalt Arch Causeway & Carved Obsidian Cliff Vault Sanctuary
  westBridgeMinX: -444.0,
  westBridgeMaxX: -438.0,
  westBridgeMinZ: -809.0,
  westBridgeMaxZ: -801.0,

  vaultMinX: -470.0,
  vaultMaxX: -444.0,
  vaultMinZ: -817.0,
  vaultMaxZ: -793.0,
  vaultFloorY: 31.4,
  vaultRoofY: 40.4,
  vaultGateX: -459.0,

  // East Cliff Timber Stair & Hanging Cliffside Monastery Gallery (y=38.4m)
  eastStairMinX: -382.0,
  eastStairMaxX: -368.0,
  eastStairMinZ: -804.0,
  eastStairMaxZ: -796.0,

  galleryY: 38.4,
  galleryMinX: -368.0,
  galleryMaxX: -356.0,
  galleryMinZ: -848.0,
  galleryMaxZ: -784.0,

  // High Chasm Timber Sky-Bridge & North Waterfall Overlook Balcony (y=38.4m)
  skyBridgeMinX: -404.0,
  skyBridgeMaxX: -368.0,
  skyBridgeMinZ: -845.5,
  skyBridgeMaxZ: -840.0,

  overlookMinX: -420.0,
  overlookMaxX: -404.0,
  overlookMinZ: -854.0,
  overlookMaxZ: -838.0,

  // Climbable Raven Bell-Spire Watchtower & Summit Spyglass Deck (y=38.4m -> 51.4m)
  spireX: -362.0,
  spireZ: -822.0,
  spireRadius: 5.4,
  spireDeckY: 51.4,
} as const;
// #endregion

// ======================== BASALT PILGRIM WAY TRAIL & CAIRNS ======================== \\
// #region Basalt Pilgrim Trail
export const HRAFNSGORGE_APPROACH_WAYPOINTS: ReadonlyArray<{
  readonly x: number;
  readonly z: number;
  readonly elevY: number;
}> = [
  { x: -395.0, z: -326.0, elevY: 31.6 },
  { x: -399.0, z: -420.0, elevY: 31.0 },
  { x: -403.0, z: -515.0, elevY: 30.2 },
  { x: -407.0, z: -610.0, elevY: 29.6 },
  { x: -409.5, z: -674.0, elevY: 29.0 },
  { x: -410.0, z: -720.0, elevY: 28.4 },
] as const;

export const HRAFNSGORGE_TRAIL_CAIRNS: ReadonlyArray<{
  readonly id: string;
  readonly x: number;
  readonly z: number;
}> = [
  { id: 'hrafn-cairn-1', x: -392.0, z: -360.0 },
  { id: 'hrafn-cairn-2', x: -404.5, z: -440.0 },
  { id: 'hrafn-cairn-3', x: -398.5, z: -530.0 },
  { id: 'hrafn-cairn-4', x: -412.5, z: -618.0 },
  { id: 'hrafn-cairn-5', x: -405.0, z: -682.0 },
  { id: 'hrafn-cairn-6', x: -416.0, z: -718.0 },
  { id: 'hrafn-cairn-7', x: -404.0, z: -718.0 },
] as const;
// #endregion

// ======================== DOORS & LADDERS ======================== \\
// #region Doors & Ladders
export const HRAFNSGORGE_DOORS: readonly IFortressDoorDef[] = [
  {
    id: 'hrafn-gorge-gate-door',
    buildingName: t('buildings.hrafn_gorge_gate_door'),
    x: -410.0,
    y: HRAFNSGORGE_POS.forecourtY,
    z: HRAFNSGORGE_POS.gatehouseZ,
    minX: -413.0,
    maxX: -407.0,
    minZ: HRAFNSGORGE_POS.gatehouseZ - 0.6,
    maxZ: HRAFNSGORGE_POS.gatehouseZ + 0.6,
    interactRadius: 4.8,
  },
  {
    id: 'hrafn-stave-hall-door',
    buildingName: t('buildings.hrafn_stave_hall_door'),
    x: -410.0,
    y: HRAFNSGORGE_POS.hallFloorY,
    z: HRAFNSGORGE_POS.hallMaxZ,
    minX: -412.2,
    maxX: -407.8,
    minZ: HRAFNSGORGE_POS.hallMaxZ - 0.6,
    maxZ: HRAFNSGORGE_POS.hallMaxZ + 0.6,
    interactRadius: 4.6,
  },
  {
    id: 'hrafn-stave-north-door',
    buildingName: t('buildings.hrafn_stave_north_door'),
    x: -410.0,
    y: HRAFNSGORGE_POS.hallFloorY,
    z: HRAFNSGORGE_POS.hallMinZ,
    minX: -412.0,
    maxX: -408.0,
    minZ: HRAFNSGORGE_POS.hallMinZ - 0.6,
    maxZ: HRAFNSGORGE_POS.hallMinZ + 0.6,
    interactRadius: 4.4,
  },
  {
    id: 'hrafn-vault-ante-door',
    buildingName: t('buildings.hrafn_vault_ante_door'),
    x: HRAFNSGORGE_POS.vaultMaxX,
    y: HRAFNSGORGE_POS.vaultFloorY,
    z: -805.0,
    minX: HRAFNSGORGE_POS.vaultMaxX - 0.6,
    maxX: HRAFNSGORGE_POS.vaultMaxX + 0.6,
    minZ: -807.4,
    maxZ: -802.6,
    interactRadius: 4.6,
  },
] as const;

export const HRAFNSGORGE_LADDER = {
  id: 'hrafn-spire-ladder',
  name: t('landmarks.hrafn_spire_deck'),
  ladderX: HRAFNSGORGE_POS.spireX,
  ladderZ: -818.0,
  standX: HRAFNSGORGE_POS.spireX,
  standZ: -816.8,
  topDismountX: HRAFNSGORGE_POS.spireX,
  topDismountZ: -820.2,
  minY: HRAFNSGORGE_POS.galleryY,
  maxY: HRAFNSGORGE_POS.spireDeckY,
} as const;
// #endregion

// ======================== INTERACTABLES: RUNESTONES, SPYGLASS, BEDS, CHESTS, ARCHERY ======================== \\
// #region Interactables
export interface IHrafnRunestoneDef {
  readonly id: string;
  readonly stoneIndex: 0 | 1 | 2;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly interactRadius: number;
  readonly labelKey: string;
}

export const HRAFNSGORGE_RUNESTONES: readonly IHrafnRunestoneDef[] = [
  {
    id: 'hrafn-rune-lagoon',
    stoneIndex: 0,
    x: -431.0,
    y: HRAFNSGORGE_POS.pierY,
    z: -839.0,
    interactRadius: 3.0,
    labelKey: 'hud.hrafn_rune_lagoon',
  },
  {
    id: 'hrafn-rune-gallery',
    stoneIndex: 1,
    x: -361.0,
    y: HRAFNSGORGE_POS.galleryY,
    z: -790.0,
    interactRadius: 3.0,
    labelKey: 'hud.hrafn_rune_gallery',
  },
  {
    id: 'hrafn-rune-overlook',
    stoneIndex: 2,
    x: -412.0,
    y: HRAFNSGORGE_POS.galleryY,
    z: -848.0,
    interactRadius: 3.0,
    labelKey: 'hud.hrafn_rune_overlook',
  },
] as const;

export const HRAFNSGORGE_SUMMIT_TELESCOPE = {
  id: 'telescope-hrafn-spire',
  balconyId: 'hrafn-spire-deck',
  x: HRAFNSGORGE_POS.spireX,
  y: HRAFNSGORGE_POS.spireDeckY,
  z: -826.2,
  targetIslandId: 'hrafn-highland-vista',
  targetNameKey: 'landmarks.hrafn_telescope_vista',
  interactRadius: 3.0,
  // Faces southwest across the Aetherwatch Citadel & Dragon Mirror Highlands
  targetLookX: -630.0,
  targetLookY: 46.0,
  targetLookZ: -530.0,
  targetRadius: 96.0,
} as const;

export const HRAFNSGORGE_BEDS: readonly IWorldBedDef[] = [
  {
    id: 'bed-hrafn-skaldhall',
    name: t('beds.hrafn_skaldhall'),
    x: -420.5,
    y: HRAFNSGORGE_POS.hallFloorY,
    z: -814.5,
    yaw: Math.PI * 0.5,
    interactRadius: 3.4,
  },
] as const;

export const HRAFNSGORGE_CHESTS: readonly IWorldChest[] = [
  {
    id: 'chest-hrafn-hall',
    name: 'Skaldhall Chieftain War-Coffer',
    x: -399.5,
    y: HRAFNSGORGE_POS.hallFloorY,
    z: -814.5,
    interactRadius: 3.8,
    goldCoins: 165,
    contents: ['dwarven_battle_axe', 'sapphire_gem', 'roasted_meat', 'arrow_fire'],
  },
  {
    id: 'chest-hrafn-lagoon',
    name: 'Geothermal Lagoon Diver Chest',
    x: -435.0,
    y: HRAFNSGORGE_POS.pierY,
    z: -835.0,
    interactRadius: 3.8,
    goldCoins: 140,
    contents: ['amethyst_gem', 'elven_longbow', 'arrow_wind', 'harbor_cheese_wheel'],
  },
  {
    id: 'chest-hrafn-vault',
    name: 'Fallen Jarl Obsidian Crown Hoard',
    x: -463.8,
    y: HRAFNSGORGE_POS.vaultFloorY,
    z: -805.0,
    interactRadius: 4.0,
    requiresHrafnVault: true,
    goldCoins: 460,
    contents: [
      'dragonbone_bow',
      'dwarven_warhammer',
      'imperial_armor',
      'cavern_diamond',
      'dwarven_gold_ingot',
    ],
  },
] as const;

export const HRAFNSGORGE_ARCHERY_TARGETS: readonly IArcheryTargetDef[] = [
  {
    id: 'hrafn-archery-west',
    name: 'Basalt Ridge West Longbow Butt',
    x: -434.5,
    z: -772.8,
    yaw: Math.PI,
    bullseyeRadius: ARCHERY_TARGET_DIMENSIONS.discRadius,
  },
  {
    id: 'hrafn-archery-center',
    name: 'Jarl Center Raven Bullseye',
    x: -430.5,
    z: -772.8,
    yaw: Math.PI,
    bullseyeRadius: ARCHERY_TARGET_DIMENSIONS.discRadius,
  },
  {
    id: 'hrafn-archery-east',
    name: 'Basalt Ridge East Longbow Butt',
    x: -426.5,
    z: -772.8,
    yaw: Math.PI,
    bullseyeRadius: ARCHERY_TARGET_DIMENSIONS.discRadius,
  },
] as const;
// #endregion

// ======================== STATUES, FLORA & BRAZIER ANCHORS ======================== \\
// #region Statue, Flora & Brazier Anchors
export interface IHrafnStatueSpot {
  readonly id: string;
  readonly kind: 'warrior-monk' | 'dwarf-warrior';
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
  readonly scale: number;
}

export const HRAFNSGORGE_STATUES: readonly IHrafnStatueSpot[] = [
  {
    id: 'hrafn-statue-gate-west',
    kind: 'dwarf-warrior',
    x: -414.5,
    y: HRAFNSGORGE_POS.forecourtY,
    z: -726.0,
    yaw: 0.0,
    scale: 1.55,
  },
  {
    id: 'hrafn-statue-gate-east',
    kind: 'dwarf-warrior',
    x: -405.5,
    y: HRAFNSGORGE_POS.forecourtY,
    z: -726.0,
    yaw: 0.0,
    scale: 1.55,
  },
  {
    id: 'hrafn-statue-vault-north',
    kind: 'warrior-monk',
    x: -442.2,
    y: HRAFNSGORGE_POS.plazaY,
    z: -809.2,
    yaw: Math.PI * 0.5,
    scale: 1.44,
  },
  {
    id: 'hrafn-statue-vault-south',
    kind: 'warrior-monk',
    x: -442.2,
    y: HRAFNSGORGE_POS.plazaY,
    z: -800.8,
    yaw: Math.PI * 0.5,
    scale: 1.44,
  },
] as const;

export const HRAFNSGORGE_TREES: ReadonlyArray<{
  readonly kind: 'pinetree' | 'oakgreen' | 'animtree_compact';
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly scale: number;
}> = [
  // South Gorge Forecourt Flanking Pines
  { kind: 'pinetree', x: -420.0, y: HRAFNSGORGE_POS.forecourtY, z: -722.5, scale: 1.12 },
  { kind: 'pinetree', x: -400.0, y: HRAFNSGORGE_POS.forecourtY, z: -722.5, scale: 1.08 },
  // Central Basalt Citadel Plaza Nordics Pines & Hardy Oaks
  { kind: 'pinetree', x: -433.5, y: HRAFNSGORGE_POS.plazaY, z: -790.5, scale: 1.05 },
  { kind: 'animtree_compact', x: -433.5, y: HRAFNSGORGE_POS.plazaY, z: -814.5, scale: 0.96 },
  { kind: 'pinetree', x: -386.5, y: HRAFNSGORGE_POS.plazaY, z: -790.5, scale: 1.08 },
  { kind: 'oakgreen', x: -386.5, y: HRAFNSGORGE_POS.plazaY, z: -814.5, scale: 0.92 },
  { kind: 'pinetree', x: -387.0, y: HRAFNSGORGE_POS.plazaY, z: -774.5, scale: 1.02 },
  // Geothermal Pier Moss Pine
  { kind: 'animtree_compact', x: -435.5, y: HRAFNSGORGE_POS.pierY, z: -842.0, scale: 0.92 },
] as const;

export const HRAFNSGORGE_BRAZIER_PYLONS: ReadonlyArray<{
  readonly x: number;
  readonly y: number;
  readonly z: number;
}> = [
  // Forecourt & Suspended Bridge Span Braziers
  { x: -414.2, y: 28.4, z: -721.5 },
  { x: -405.8, y: 28.4, z: -721.5 },
  { x: -413.7, y: 29.9, z: -743.0 },
  { x: -406.3, y: 29.9, z: -743.0 },
  { x: -413.7, y: 31.1, z: -761.0 },
  { x: -406.3, y: 31.1, z: -761.0 },
  // Central Island Plaza Braziers
  { x: -414.5, y: 31.2, z: -775.5 },
  { x: -405.5, y: 31.2, z: -775.5 },
  { x: -414.5, y: 31.2, z: -792.0 },
  { x: -405.5, y: 31.2, z: -792.0 },
  // Lagoon Pier & Hanging Monastery Gallery
  { x: -427.0, y: 18.4, z: -832.0 },
  { x: -366.8, y: 38.4, z: -796.0 },
  { x: -366.8, y: 38.4, z: -812.0 },
  { x: -406.5, y: 38.4, z: -846.5 },
] as const;
// #endregion
