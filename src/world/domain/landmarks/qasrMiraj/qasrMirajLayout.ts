// ============================================================================
// MODULE: World / Domain / Landmarks / Qasr Al-Miraj / Layout
// DESIGN: Immutable spatial blueprint for Qasr Al-Miraj — Hanging Water-Palace & Rose-Canyon Treasury (SRP)
// SUMMARY: Defines every coordinate for the Spice Coast approach trail, Southern Estuary 3-Arch Bridge,
//          Sunset Forecourt Gatehouse, 4-Arch Sea-Aqueduct Causeway, Porte Al-Miraj Grand Gateway,
//          Chahar Bagh Courtyard, Garden Koi Pools, West Diwan Library, Sunken Paradeisos Plunge Terrace,
//          East Jade Ocean Quay, 2-Story Rose-Canyon Petra Treasury, Vault Apse, Minaret & Spyglass,
//          doors, ladder, bed, chests, archery targets, astrolabes, statues, and flora anchors.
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
export const QASR_MIRAJ_POS = {
  // Palace complex heart in the far-southeast Rose Strait offshore peninsula
  x: 450.0,
  z: 820.0,
  zoneRadius: 155.0,

  // Southern Estuary 3-Arch Bridge crossing the Southern River mouth (x=196..252, z=766)
  estuaryBridgeStartX: 196.0,
  estuaryBridgeEndX: 252.0,
  estuaryBridgeZ: 766.0,
  estuaryBridgeHalfW: 3.2,
  estuaryBridgeStartY: 2.4,
  estuaryBridgeEndY: 3.0,
  estuaryBridgeCrownLift: 2.0,

  // Spice Coast Headland ascent to Sunset Forecourt Gatehouse (x=312..330, z=810..830, y=6.2m)
  forecourtMinX: 312.0,
  forecourtMaxX: 330.0,
  forecourtMinZ: 810.0,
  forecourtMaxZ: 830.0,
  forecourtY: 6.2,

  // 4-Arch Sea-Aqueduct Causeway over the Rose Strait (x=330..396, z=820, y=6.2m -> 7.8m)
  bridgeStartX: 330.0,
  bridgeEndX: 396.0,
  bridgeHalfW: 4.2,
  bridgeCrownLift: 1.15,
  grandGateX: 396.0,

  // Chahar Bagh Courtyard Terrace (x=396..466, z=786..854, y=7.8m)
  courtyardY: 7.8,
  courtyardMinX: 396.0,
  courtyardMaxX: 466.0,
  courtyardMinZ: 786.0,
  courtyardMaxZ: 854.0,

  // Central Alhambra Fountain Pavilion (434, 820)
  pavilionX: 434.0,
  pavilionZ: 820.0,
  pavilionRadius: 4.8,

  // Flanking Garden Koi Pools in Courtyard (open unobstructed octagonal water basins)
  northPondX: 419.0,
  northPondZ: 806.5,
  southPondX: 419.0,
  southPondZ: 833.5,
  gardenPondR: 4.4,
  gardenPondWaterY: 7.55,
  gardenPondBedY: 6.25,

  // Enterable West Scholar's Library Pavilion (Diwan Al-Nujum)
  diwanMinX: 400.0,
  diwanMaxX: 418.0,
  diwanMinZ: 788.0,
  diwanMaxZ: 800.0,
  diwanFloorY: 8.0,
  diwanRoofY: 13.2,

  // South Twin Descent Stair (7.8m -> 4.6m) & Sunken Southern Paradeisos Plunge Terrace
  southStairMinX: 428.0,
  southStairMaxX: 436.0,
  southStairTopZ: 854.0,
  southStairFootZ: 864.0,

  paradeisosMinX: 408.0,
  paradeisosMaxX: 456.0,
  paradeisosMinZ: 864.0,
  paradeisosMaxZ: 884.0,
  paradeisosY: 4.6,
  plungePoolX: 432.0,
  plungePoolZ: 874.0,
  plungePoolR: 4.5,
  plungePoolWaterY: 4.45,
  plungePoolBedY: 3.25,

  // East Ocean Quay Stair (4.6m -> 1.8m) & East Jade Sea Quay (sailable harbor berth)
  quayStairMinX: 456.0,
  quayStairMaxX: 478.0,
  quayStairMinZ: 864.0,
  quayStairMaxZ: 870.0,

  quayMinX: 478.0,
  quayMaxX: 508.0,
  quayMinZ: 858.0,
  quayMaxZ: 876.0,
  quayY: 1.8,

  // Courtyard-to-Treasury Podium Stair (x=458..466, z=815.5..824.5, 7.8m -> 8.2m)
  treasuryStairMinX: 458.0,
  treasuryStairMaxX: 466.0,
  treasuryStairMinZ: 815.5,
  treasuryStairMaxZ: 824.5,

  // 2-Story Rose-Canyon Rock-Cut Petra Treasury & Grand Hypostyle Hall
  treasuryMinX: 466.0,
  treasuryMaxX: 498.0,
  treasuryMinZ: 806.0,
  treasuryMaxZ: 834.0,
  treasuryFloorY: 8.2,
  treasuryRoofY: 19.6,

  // Treasury Vault Apse Chamber (gated at x = 485.5 until Astrolabes align [3, 1, 2])
  vaultGateX: 485.5,
  vaultMinX: 485.5,
  vaultMaxX: 497.5,
  vaultMinZ: 814.5,
  vaultMaxZ: 825.5,

  // Climbable Northern Cliffside Minaret & Summit Spyglass Balcony (y = 24.6m)
  minaretX: 456.0,
  minaretZ: 791.0,
  minaretDeckY: 24.6,
  minaretRadius: 5.8,
} as const;
// #endregion

// ======================== SPICE COAST APPROACH TRAIL & CAIRNS ======================== \\
// #region Spice Coast Trail
export const MIRAJ_APPROACH_WAYPOINTS: ReadonlyArray<{
  readonly x: number;
  readonly z: number;
  readonly elevY: number;
}> = [
  { x: 105.0, z: 715.0, elevY: 2.2 },
  { x: 132.0, z: 734.0, elevY: 2.25 },
  { x: 164.0, z: 756.0, elevY: 2.35 },
  { x: 196.0, z: 766.0, elevY: 2.4 },
] as const;

export const MIRAJ_HEADLAND_WAYPOINTS: ReadonlyArray<{
  readonly x: number;
  readonly z: number;
  readonly elevY: number;
}> = [
  { x: 252.0, z: 766.0, elevY: 3.0 },
  { x: 282.0, z: 793.0, elevY: 4.6 },
  { x: 312.0, z: 820.0, elevY: 6.2 },
] as const;

export const MIRAJ_TRAIL_CAIRNS: ReadonlyArray<{
  readonly id: string;
  readonly x: number;
  readonly z: number;
}> = [
  { id: 'miraj-cairn-1', x: 118.0, z: 721.0 },
  { id: 'miraj-cairn-2', x: 148.0, z: 742.0 },
  { id: 'miraj-cairn-3', x: 182.0, z: 759.5 },
  { id: 'miraj-cairn-4', x: 193.5, z: 761.0 },
  { id: 'miraj-cairn-5', x: 193.5, z: 771.0 },
  { id: 'miraj-cairn-6', x: 266.0, z: 774.0 },
  { id: 'miraj-cairn-7', x: 296.0, z: 810.0 },
] as const;
// #endregion

// ======================== DOORS & LADDERS ======================== \\
// #region Doors & Ladders
export const QASR_MIRAJ_DOORS: readonly IFortressDoorDef[] = [
  {
    id: 'miraj-grand-gate-door',
    buildingName: t('buildings.miraj_grand_gate_door'),
    x: 396.0,
    y: QASR_MIRAJ_POS.courtyardY,
    z: 820.0,
    minX: 395.4,
    maxX: 396.6,
    minZ: 817.2,
    maxZ: 822.8,
    interactRadius: 4.8,
  },
  {
    id: 'miraj-diwan-door',
    buildingName: t('buildings.miraj_diwan_door'),
    x: 409.0,
    y: QASR_MIRAJ_POS.diwanFloorY,
    z: 800.0,
    minX: 407.4,
    maxX: 410.6,
    minZ: 799.45,
    maxZ: 800.55,
    interactRadius: 4.2,
  },
  {
    id: 'miraj-treasury-door',
    buildingName: t('buildings.miraj_treasury_door'),
    x: 466.0,
    y: QASR_MIRAJ_POS.treasuryFloorY,
    z: 820.0,
    minX: 465.4,
    maxX: 466.6,
    minZ: 817.6,
    maxZ: 822.4,
    interactRadius: 4.8,
  },
] as const;

export const QASR_MIRAJ_LADDER = {
  id: 'miraj-minaret-ladder',
  name: t('landmarks.miraj_minaret_deck'),
  ladderX: QASR_MIRAJ_POS.minaretX,
  ladderZ: 795.5,
  standX: QASR_MIRAJ_POS.minaretX,
  standZ: 796.7,
  topDismountX: QASR_MIRAJ_POS.minaretX,
  topDismountZ: 793.2,
  minY: QASR_MIRAJ_POS.courtyardY,
  maxY: QASR_MIRAJ_POS.minaretDeckY,
} as const;
// #endregion

// ======================== INTERACTABLES: ASTROLABES, SPYGLASS, BEDS, CHESTS, ARCHERY ======================== \\
// #region Interactables
export interface IMirajAstrolabeDef {
  readonly id: string;
  readonly astrolabeIndex: 0 | 1 | 2;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly interactRadius: number;
  readonly labelKey: string;
}

export const QASR_MIRAJ_ASTROLABES: readonly IMirajAstrolabeDef[] = [
  {
    id: 'miraj-astrolabe-courtyard',
    astrolabeIndex: 0,
    x: 431.0,
    y: QASR_MIRAJ_POS.courtyardY,
    z: 792.0,
    interactRadius: 3.0,
    labelKey: 'hud.miraj_astrolabe_courtyard',
  },
  {
    id: 'miraj-astrolabe-paradeisos',
    astrolabeIndex: 1,
    x: 414.0,
    y: QASR_MIRAJ_POS.paradeisosY,
    z: 874.0,
    interactRadius: 3.0,
    labelKey: 'hud.miraj_astrolabe_paradeisos',
  },
  {
    id: 'miraj-astrolabe-treasury',
    astrolabeIndex: 2,
    x: 474.0,
    y: QASR_MIRAJ_POS.treasuryFloorY,
    z: 811.5,
    interactRadius: 3.0,
    labelKey: 'hud.miraj_astrolabe_treasury',
  },
] as const;

export const MIRAJ_SUMMIT_TELESCOPE = {
  id: 'telescope-miraj-minaret',
  balconyId: 'miraj-minaret-deck',
  x: QASR_MIRAJ_POS.minaretX,
  y: QASR_MIRAJ_POS.minaretDeckY,
  z: 787.0,
  targetIslandId: 'miraj-horizon-vista',
  targetNameKey: 'landmarks.miraj_telescope_vista',
  interactRadius: 3.0,
  // Faces northwest across the Rose Strait, Southern Valley & Central Citadel
  targetLookX: 0.0,
  targetLookY: 42.0,
  targetLookZ: -170.0,
  targetRadius: 96.0,
} as const;

export const QASR_MIRAJ_BEDS: readonly IWorldBedDef[] = [
  {
    id: 'bed-miraj-diwan',
    name: t('beds.miraj_diwan'),
    x: 403.8,
    y: QASR_MIRAJ_POS.diwanFloorY,
    z: 791.2,
    yaw: Math.PI * 0.5,
    interactRadius: 3.4,
  },
] as const;

export const QASR_MIRAJ_CHESTS: readonly IWorldChest[] = [
  {
    id: 'chest-miraj-diwan',
    name: 'Diwan Star-Scholar Coffer',
    x: 414.8,
    y: QASR_MIRAJ_POS.diwanFloorY,
    z: 791.2,
    interactRadius: 3.8,
    goldCoins: 145,
    contents: ['sapphire_gem', 'elven_longbow', 'arrow_fire', 'harbor_cheese_wheel'],
  },
  {
    id: 'chest-miraj-paradeisos',
    name: 'Paradeisos Plunge Pavilion Chest',
    x: 451.8,
    y: QASR_MIRAJ_POS.paradeisosY,
    z: 874.0,
    interactRadius: 3.8,
    goldCoins: 125,
    contents: ['amethyst_gem', 'katana_imperial', 'roasted_meat', 'fresh_bread_loaf'],
  },
  {
    id: 'chest-miraj-vault',
    name: 'Al-Khazneh Royal Sun-Crown Vault',
    x: 492.5,
    y: QASR_MIRAJ_POS.treasuryFloorY,
    z: 820.0,
    interactRadius: 4.0,
    requiresMirajVault: true,
    goldCoins: 420,
    contents: [
      'celestial_jin_sword',
      'imperial_armor',
      'cavern_diamond',
      'crystal_gem',
      'dwarven_gold_ingot',
    ],
  },
] as const;

export const MIRAJ_ARCHERY_TARGETS: readonly IArcheryTargetDef[] = [
  {
    id: 'miraj-archery-west',
    name: 'West Colonnade Sandstone Target',
    x: 405.5,
    z: 847.5,
    yaw: Math.PI,
    bullseyeRadius: ARCHERY_TARGET_DIMENSIONS.discRadius,
  },
  {
    id: 'miraj-archery-center',
    name: 'Central Garden Royal Bullseye',
    x: 410.5,
    z: 847.5,
    yaw: Math.PI,
    bullseyeRadius: ARCHERY_TARGET_DIMENSIONS.discRadius,
  },
  {
    id: 'miraj-archery-east',
    name: 'East Rose-Pillar Butt',
    x: 415.5,
    z: 847.5,
    yaw: Math.PI,
    bullseyeRadius: ARCHERY_TARGET_DIMENSIONS.discRadius,
  },
] as const;
// #endregion

// ======================== STATUES, FLORA & LANTERN ANCHORS ======================== \\
// #region Statue, Flora & Lantern Anchors
export interface IMirajStatueSpot {
  readonly id: string;
  readonly kind: 'warrior-monk' | 'dwarf-warrior';
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
  readonly scale: number;
}

export const QASR_MIRAJ_STATUES: readonly IMirajStatueSpot[] = [
  {
    id: 'miraj-statue-gate-north',
    kind: 'warrior-monk',
    x: 393.5,
    y: QASR_MIRAJ_POS.courtyardY,
    z: 815.6,
    yaw: -Math.PI * 0.5,
    scale: 1.48,
  },
  {
    id: 'miraj-statue-gate-south',
    kind: 'warrior-monk',
    x: 393.5,
    y: QASR_MIRAJ_POS.courtyardY,
    z: 824.4,
    yaw: -Math.PI * 0.5,
    scale: 1.48,
  },
  {
    id: 'miraj-statue-treasury-north',
    kind: 'dwarf-warrior',
    x: 463.8,
    y: QASR_MIRAJ_POS.treasuryFloorY,
    z: 813.8,
    yaw: -Math.PI * 0.5,
    scale: 1.42,
  },
  {
    id: 'miraj-statue-treasury-south',
    kind: 'dwarf-warrior',
    x: 463.8,
    y: QASR_MIRAJ_POS.treasuryFloorY,
    z: 826.2,
    yaw: -Math.PI * 0.5,
    scale: 1.42,
  },
] as const;

export const MIRAJ_GARDEN_TREES: ReadonlyArray<{
  readonly kind: 'oakyellow' | 'oakgreen' | 'pinetree' | 'animtree_compact';
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly scale: number;
}> = [
  // Spice Coast Headland & Forecourt Sentinels
  { kind: 'animtree_compact', x: 314.0, y: QASR_MIRAJ_POS.forecourtY, z: 811.8, scale: 1.04 },
  { kind: 'oakyellow', x: 314.0, y: QASR_MIRAJ_POS.forecourtY, z: 828.2, scale: 0.96 },
  // Courtyard Garden Oaks & Cypresses (framing the two Garden Koi Ponds & Pavilion)
  { kind: 'oakyellow', x: 425.0, y: QASR_MIRAJ_POS.courtyardY, z: 798.5, scale: 0.94 },
  { kind: 'animtree_compact', x: 405.5, y: QASR_MIRAJ_POS.courtyardY, z: 806.5, scale: 1.02 },
  { kind: 'oakgreen', x: 405.5, y: QASR_MIRAJ_POS.courtyardY, z: 833.5, scale: 0.92 },
  { kind: 'oakyellow', x: 448.0, y: QASR_MIRAJ_POS.courtyardY, z: 842.0, scale: 0.95 },
  // Sunken Paradeisos Lush Foliage
  { kind: 'animtree_compact', x: 412.0, y: QASR_MIRAJ_POS.paradeisosY, z: 880.5, scale: 1.0 },
  { kind: 'oakgreen', x: 451.5, y: QASR_MIRAJ_POS.paradeisosY, z: 880.5, scale: 0.95 },
] as const;

export const MIRAJ_LANTERN_PYLONS: ReadonlyArray<{
  readonly x: number;
  readonly y: number;
  readonly z: number;
}> = [
  // Forecourt Gatehouse & 4-Arch Sea-Aqueduct Lanterns
  { x: 322.0, y: 6.2, z: 815.4 },
  { x: 322.0, y: 6.2, z: 824.6 },
  { x: 346.5, y: 7.4, z: 816.2 },
  { x: 346.5, y: 7.4, z: 823.8 },
  { x: 379.5, y: 7.9, z: 816.2 },
  { x: 379.5, y: 7.9, z: 823.8 },
  // Chahar Bagh Grand Axis & Pavilion Lanterns
  { x: 410.0, y: 7.8, z: 815.6 },
  { x: 410.0, y: 7.8, z: 824.4 },
  { x: 446.0, y: 7.8, z: 815.6 },
  { x: 446.0, y: 7.8, z: 824.4 },
  // Paradeisos & East Jade Quay
  { x: 423.0, y: 4.6, z: 866.0 },
  { x: 441.0, y: 4.6, z: 866.0 },
  { x: 484.0, y: 1.8, z: 861.0 },
  { x: 499.0, y: 1.8, z: 873.0 },
] as const;
// #endregion
