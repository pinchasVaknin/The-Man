// ============================================================================
// MODULE: World / Domain / Landmarks / Aurelian Abbey / Layout
// DESIGN: Immutable spatial blueprint for Aurelian Sea-Abbey & Sunken Nymphaeum (SRP)
// SUMMARY: Defines every coordinate, cliff threshold, sea viaduct bridge, lower sea quay,
//          sunken Roman nymphaeum, tidal courtyard, ramparts, Scriptorium, Grand Degre,
//          Hanging Cloister Gardens, High Abbey Nave, Vault Reliquary, Bell-Spire,
//          doors, ladders, beds, chests, archery targets, carillon puzzle chimes, and props.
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
export const AURELIAN_ABBEY_POS = {
  // Island Abbey heart in the unused Northeast Sea headland/offshore bay
  x: 344.0,
  z: -540.0,
  zoneRadius: 118.0,

  // Mainland cliff approach plaza (Porte du Levant threshold)
  approachMinX: 246.0,
  approachMaxX: 260.0,
  approachMinZ: -549.0,
  approachMaxZ: -531.0,
  approachY: 24.0,
  approachRampStartX: 230.0,
  approachRampEndX: 246.0,

  // 5-Arch Coastal Sea-Viaduct connecting Mainland Gate (x=260, y=24m) to Abbey Sea-Gate (x=308, y=14m)
  bridgeStartX: 260.0,
  bridgeEndX: 308.0,
  bridgeHalfW: 3.8,
  bridgeCrownLift: 1.25,
  seaGateX: 308.5,

  // Middle Tier: Fortified Tidal Courtyard (y = 14.0m)
  courtyardY: 14.0,
  courtyardMinX: 308.0,
  courtyardMaxX: 368.0,
  courtyardMinZ: -568.0,
  courtyardMaxZ: -528.0,

  // West Curtain Rampart Walk & Stair (14.0m -> 18.2m)
  rampartY: 18.2,
  rampartStairXMin: 311.2,
  rampartStairXMax: 315.2,
  rampartStairFootZ: -545.0,
  rampartStairTopZ: -556.0,
  westRampartMinX: 308.6,
  westRampartMaxX: 315.2,
  westRampartMinZ: -568.0,
  westRampartMaxZ: -556.0,
  northRampartMinX: 308.6,
  northRampartMaxX: 346.0,
  northRampartMinZ: -568.0,
  northRampartMaxZ: -563.5,

  // Enterable Coastal Scriptorium & Pilgrim Refectory (North Courtyard Wing)
  scriptoriumMinX: 316.0,
  scriptoriumMaxX: 338.0,
  scriptoriumMinZ: -563.0,
  scriptoriumMaxZ: -550.0,
  scriptoriumFloorY: 14.2,
  scriptoriumRoofY: 19.6,

  // Lower Tier: Sea-Quay & Sunken Roman Nymphaeum
  quayMinX: 304.0,
  quayMaxX: 334.0,
  quayMinZ: -492.0,
  quayMaxZ: -478.0,
  quayY: 1.8,

  quayStairXMin: 306.0,
  quayStairXMax: 312.0,
  quayStairFootZ: -492.0,
  quayStairTopZ: -504.0,

  nymphaeumMinX: 310.0,
  nymphaeumMaxX: 342.0,
  nymphaeumMinZ: -526.0,
  nymphaeumMaxZ: -504.0,
  nymphaeumY: 3.4,
  nymphaeumPoolX: 326.0,
  nymphaeumPoolZ: -515.0,
  nymphaeumPoolR: 6.2,
  nymphaeumPoolWaterY: 3.55,
  nymphaeumPoolBedY: 2.05,

  // Long Coastal Stair linking Nymphaeum (z=-504, y=3.4m) up to Courtyard (z=-528, y=14.0m)
  coastalStairMinX: 302.0,
  coastalStairMaxX: 308.0,
  coastalStairFootZ: -504.0,
  coastalStairTopZ: -528.0,

  // Upper Tier: Grand Degre Stair (x=330..346, 14.0m -> 22.0m), Cloister Gardens & High Nave (y=22.0m)
  grandDegreMinX: 330.0,
  grandDegreMaxX: 346.0,
  grandDegreMinZ: -544.5,
  grandDegreMaxZ: -535.5,

  cloisterY: 22.0,
  cloisterMinX: 346.0,
  cloisterMaxX: 370.0,
  cloisterMinZ: -562.0,
  cloisterMaxZ: -518.0,
  cloisterWellX: 358.0,
  cloisterWellZ: -540.0,
  cloisterWellOuterR: 3.2,
  cloisterWellWaterY: 22.35,

  naveFloorY: 22.2,
  naveMinX: 370.0,
  naveMaxX: 394.0,
  naveMinZ: -554.0,
  naveMaxZ: -526.0,
  naveRoofY: 32.8,

  // Vault Reliquary Chamber at East Apse of Abbey Nave
  vaultMinX: 384.5,
  vaultMaxX: 393.5,
  vaultMinZ: -545.5,
  vaultMaxZ: -534.5,
  vaultGateX: 384.5,

  // Summit Tier: Gilded Bell-Spire & Sea Observatory Crown (north transept above cloister)
  bellSpireX: 362.5,
  bellSpireZ: -554.0,
  bellSpireDeckY: 33.4,
  bellSpireRadius: 6.4,
} as const;
// #endregion

// ======================== CONNECTING COASTAL LANTERN TRAIL ======================== \\
// #region Connecting Coastal Lantern Trail
export const HILL_TO_ABBEY_WAYPOINTS: ReadonlyArray<{
  readonly x: number;
  readonly z: number;
  readonly elevY: number;
}> = [
  { x: 184.0, z: -362.0, elevY: 29.0 },
  { x: 204.0, z: -406.0, elevY: 28.4 },
  { x: 220.0, z: -456.0, elevY: 27.6 },
  { x: 226.0, z: -504.0, elevY: 27.2 },
  { x: 230.0, z: -540.0, elevY: 26.8 },
  { x: 246.0, z: -540.0, elevY: 24.0 },
] as const;

export const ABBEY_TRAIL_CAIRNS: ReadonlyArray<{
  readonly id: string;
  readonly x: number;
  readonly z: number;
}> = [
  { id: 'abbey-cairn-1', x: 199.0, z: -404.0 },
  { id: 'abbey-cairn-2', x: 215.0, z: -454.0 },
  { id: 'abbey-cairn-3', x: 221.0, z: -502.0 },
  { id: 'abbey-cairn-4', x: 233.0, z: -534.5 },
  { id: 'abbey-cairn-5', x: 233.0, z: -545.5 },
  { id: 'abbey-cairn-6', x: 247.5, z: -533.0 },
  { id: 'abbey-cairn-7', x: 247.5, z: -547.0 },
] as const;
// #endregion

// ======================== DOORS & LADDERS ======================== \\
// #region Doors & Ladders
export const AURELIAN_ABBEY_DOORS: readonly IFortressDoorDef[] = [
  {
    id: 'abbey-seagate-door',
    buildingName: t('buildings.abbey_seagate_door'),
    x: 308.5,
    y: AURELIAN_ABBEY_POS.courtyardY,
    z: -540.0,
    minX: 307.9,
    maxX: 309.1,
    minZ: -542.8,
    maxZ: -537.2,
    interactRadius: 4.8,
  },
  {
    id: 'abbey-scriptorium-door',
    buildingName: t('buildings.abbey_scriptorium_door'),
    x: 327.0,
    y: AURELIAN_ABBEY_POS.scriptoriumFloorY,
    z: -550.0,
    minX: 325.4,
    maxX: 328.6,
    minZ: -550.55,
    maxZ: -549.45,
    interactRadius: 4.2,
  },
  {
    id: 'abbey-nave-door',
    buildingName: t('buildings.abbey_nave_door'),
    x: 370.0,
    y: AURELIAN_ABBEY_POS.naveFloorY,
    z: -540.0,
    minX: 369.4,
    maxX: 370.6,
    minZ: -542.2,
    maxZ: -537.8,
    interactRadius: 4.5,
  },
] as const;

export const AURELIAN_ABBEY_LADDER = {
  id: 'abbey-belltower-ladder',
  name: t('landmarks.abbey_belltower_deck'),
  ladderX: 362.5,
  ladderZ: -549.2,
  standX: 362.5,
  standZ: -547.9,
  topDismountX: 362.5,
  topDismountZ: -551.6,
  minY: AURELIAN_ABBEY_POS.cloisterY,
  maxY: AURELIAN_ABBEY_POS.bellSpireDeckY,
} as const;
// #endregion

// ======================== INTERACTABLES: CARILLONS, SPYGLASS, CHESTS, BEDS, ARCHERY ======================== \\
// #region Interactables
export interface IAbbeyCarillonDef {
  readonly id: string;
  readonly carillonIndex: 0 | 1 | 2;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly interactRadius: number;
  readonly labelKey: string;
}

export const AURELIAN_ABBEY_CARILLONS: readonly IAbbeyCarillonDef[] = [
  {
    id: 'abbey-carillon-nymphaeum',
    carillonIndex: 0,
    x: 314.0,
    y: AURELIAN_ABBEY_POS.nymphaeumY,
    z: -515.0,
    interactRadius: 3.0,
    labelKey: 'hud.abbey_chime_nymphaeum',
  },
  {
    id: 'abbey-carillon-rampart',
    carillonIndex: 1,
    x: 311.0,
    y: AURELIAN_ABBEY_POS.rampartY,
    z: -565.0,
    interactRadius: 3.0,
    labelKey: 'hud.abbey_chime_rampart',
  },
  {
    id: 'abbey-carillon-cloister',
    carillonIndex: 2,
    x: 358.0,
    y: AURELIAN_ABBEY_POS.cloisterY,
    z: -522.0,
    interactRadius: 3.0,
    labelKey: 'hud.abbey_chime_cloister',
  },
] as const;

export const ABBEY_SUMMIT_TELESCOPE = {
  id: 'telescope-abbey-bellspire',
  balconyId: 'abbey-bellspire-deck',
  x: 362.5,
  y: AURELIAN_ABBEY_POS.bellSpireDeckY,
  z: -558.2,
  targetIslandId: 'abbey-sea-vista',
  targetNameKey: 'landmarks.abbey_telescope_vista',
  interactRadius: 3.0,
  // Faces south-southeast across the Eastern Sea & Floating Sky Islands
  targetLookX: 720.0,
  targetLookY: 96.0,
  targetLookZ: -35.0,
  targetRadius: 88.0,
} as const;

export const AURELIAN_ABBEY_BEDS: readonly IWorldBedDef[] = [
  {
    id: 'bed-abbey-scriptorium',
    name: t('beds.abbey_scriptorium'),
    x: 319.0,
    y: AURELIAN_ABBEY_POS.scriptoriumFloorY,
    z: -560.2,
    yaw: Math.PI * 0.5,
    interactRadius: 3.4,
  },
] as const;

export const AURELIAN_ABBEY_CHESTS: readonly IWorldChest[] = [
  {
    id: 'chest-abbey-nymphaeum',
    name: 'Sunken Nymphaeum Tide-Grotto Coffer',
    x: 339.2,
    y: AURELIAN_ABBEY_POS.nymphaeumY,
    z: -507.2,
    interactRadius: 3.8,
    goldCoins: 115,
    contents: ['sapphire_gem', 'katana_imperial', 'roasted_meat', 'fresh_bread_loaf'],
  },
  {
    id: 'chest-abbey-scriptorium',
    name: 'Abbey Scriptorium Illuminator Chest',
    x: 335.2,
    y: AURELIAN_ABBEY_POS.scriptoriumFloorY,
    z: -560.2,
    interactRadius: 3.8,
    goldCoins: 135,
    contents: ['amethyst_gem', 'elven_longbow', 'arrow_fire', 'harbor_cheese_wheel'],
  },
  {
    id: 'chest-abbey-vault',
    name: 'Aurelian Tide-Vault Crown Reliquary',
    x: 389.5,
    y: AURELIAN_ABBEY_POS.naveFloorY,
    z: -540.0,
    interactRadius: 4.0,
    requiresAbbeyVault: true,
    goldCoins: 360,
    contents: ['celestial_jin_sword', 'imperial_armor', 'cavern_diamond', 'crystal_gem', 'dwarven_gold_ingot'],
  },
] as const;

export const ABBEY_ARCHERY_TARGETS: readonly IArcheryTargetDef[] = [
  {
    id: 'abbey-archery-west',
    name: 'West Sea-Wall Bullseye',
    x: 317.5,
    z: -529.8,
    yaw: Math.PI,
    bullseyeRadius: ARCHERY_TARGET_DIMENSIONS.discRadius,
  },
  {
    id: 'abbey-archery-center',
    name: 'Central Cloister Butt',
    x: 322.0,
    z: -529.8,
    yaw: Math.PI,
    bullseyeRadius: ARCHERY_TARGET_DIMENSIONS.discRadius,
  },
  {
    id: 'abbey-archery-east',
    name: 'Bastion Tide Target',
    x: 326.5,
    z: -529.8,
    yaw: Math.PI,
    bullseyeRadius: ARCHERY_TARGET_DIMENSIONS.discRadius,
  },
] as const;
// #endregion

// ======================== STATUE, FLORA & LANTERN ANCHORS ======================== \\
// #region Statue, Flora & Lantern Anchors
export interface IAbbeyStatueSpot {
  readonly id: string;
  readonly kind: 'warrior-monk' | 'dwarf-warrior';
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
  readonly scale: number;
}

export const AURELIAN_ABBEY_STATUES: readonly IAbbeyStatueSpot[] = [
  {
    id: 'abbey-statue-cliff-north',
    kind: 'warrior-monk',
    x: 256.8,
    y: AURELIAN_ABBEY_POS.approachY,
    z: -545.2,
    yaw: Math.PI * 0.5,
    scale: 1.45,
  },
  {
    id: 'abbey-statue-cliff-south',
    kind: 'warrior-monk',
    x: 256.8,
    y: AURELIAN_ABBEY_POS.approachY,
    z: -534.8,
    yaw: Math.PI * 0.5,
    scale: 1.45,
  },
  {
    id: 'abbey-statue-nymphaeum-west',
    kind: 'dwarf-warrior',
    x: 318.2,
    y: AURELIAN_ABBEY_POS.nymphaeumY,
    z: -523.5,
    yaw: 0.25,
    scale: 1.38,
  },
  {
    id: 'abbey-statue-nymphaeum-east',
    kind: 'dwarf-warrior',
    x: 333.8,
    y: AURELIAN_ABBEY_POS.nymphaeumY,
    z: -523.5,
    yaw: -0.25,
    scale: 1.38,
  },
  {
    id: 'abbey-statue-nave-north',
    kind: 'warrior-monk',
    x: 368.5,
    y: AURELIAN_ABBEY_POS.cloisterY,
    z: -544.0,
    yaw: -Math.PI * 0.5,
    scale: 1.4,
  },
  {
    id: 'abbey-statue-nave-south',
    kind: 'warrior-monk',
    x: 368.5,
    y: AURELIAN_ABBEY_POS.cloisterY,
    z: -536.0,
    yaw: -Math.PI * 0.5,
    scale: 1.4,
  },
] as const;

export const ABBEY_GARDEN_TREES: ReadonlyArray<{
  readonly kind: 'oakyellow' | 'oakgreen' | 'pinetree' | 'animtree_compact';
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly scale: number;
}> = [
  // Mainland Cliffside Sentinel Pines
  { kind: 'pinetree', x: 247.5, y: AURELIAN_ABBEY_POS.approachY, z: -551.5, scale: 1.05 },
  { kind: 'pinetree', x: 247.5, y: AURELIAN_ABBEY_POS.approachY, z: -528.5, scale: 1.02 },
  // Middle Courtyard Mediterranean Cypresses / Compact Trees (clear of South Archery Range)
  { kind: 'animtree_compact', x: 313.5, y: AURELIAN_ABBEY_POS.courtyardY, z: -532.0, scale: 1.05 },
  { kind: 'oakyellow', x: 342.0, y: AURELIAN_ABBEY_POS.courtyardY, z: -532.0, scale: 0.92 },
  // Suspended Hanging Cloister Garden Trees (y = 22.0m)
  { kind: 'oakyellow', x: 350.5, y: AURELIAN_ABBEY_POS.cloisterY, z: -556.5, scale: 0.95 },
  { kind: 'animtree_compact', x: 350.5, y: AURELIAN_ABBEY_POS.cloisterY, z: -524.5, scale: 1.0 },
  { kind: 'oakgreen', x: 365.5, y: AURELIAN_ABBEY_POS.cloisterY, z: -524.5, scale: 0.88 },
  { kind: 'oakyellow', x: 365.5, y: AURELIAN_ABBEY_POS.cloisterY, z: -546.5, scale: 0.82 },
] as const;

export const ABBEY_LANTERN_PYLONS: ReadonlyArray<{
  readonly x: number;
  readonly y: number;
  readonly z: number;
}> = [
  { x: 251.0, y: 24.0, z: -544.5 },
  { x: 251.0, y: 24.0, z: -535.5 },
  { x: 274.0, y: 22.0, z: -543.8 },
  { x: 274.0, y: 22.0, z: -536.2 },
  { x: 294.0, y: 17.8, z: -543.8 },
  { x: 294.0, y: 17.8, z: -536.2 },
  { x: 315.0, y: 14.0, z: -544.5 },
  { x: 315.0, y: 14.0, z: -535.5 },
  { x: 329.5, y: 14.0, z: -545.2 },
  { x: 329.5, y: 14.0, z: -534.8 },
  { x: 309.5, y: 1.8, z: -480.0 },
  { x: 330.5, y: 1.8, z: -480.0 },
  { x: 351.0, y: 22.0, z: -540.0 },
] as const;
// #endregion
