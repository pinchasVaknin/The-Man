// ============================================================================
// MODULE: World / Domain / Landmarks / Suryavana / Layout
// DESIGN: Immutable spatial blueprint for Suryavana — The Crimson Sun-Stepwell,
//         Hawa Mahal Lattice Palace & Samrat Solar Observatory (SRP)
// SUMMARY: Defines coordinates in the Far-West Sun-Mesa frontier (-870, 315) for
//          the Amber Caravan Pilgrim Way, East Ascent Ramp & Suraj Torana Gatehouse,
//          Forecourt Archery Range, 4-Tier Chand-Baori Sunken Stepwell & Emerald Koi
//          Pool, Subterranean Jal Mandir Pavilion, Enterable 2-Story Hawa Mahal /
//          Diwan-i-Khas Palace, Monumental Walkable Samrat Yantra Sundial & Horizon
//          Spyglass, Climbable Nakshatra Minaret Watchtower, Chahar Bagh Botanical
//          Terrace, Sealed Garbhagriha Sun-Vault, Astrolabes, Chests, Statues & Flora.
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
export const SURYAVANA_POS = {
  // Complex heart in the Far-West Sun-Mesa Desert Frontier
  x: -870.0,
  z: 315.0,
  zoneRadius: 155.0,

  // Grand East Ascent Ceremonial Ramp (x=-778..-804, z=310..320, y=2.4m -> 14.0m)
  rampFootX: -778.0,
  rampTopX: -804.0,
  rampHalfW: 5.0,
  rampFootY: 2.4,

  // Upper Mesa Promenade & Forecourt Deck (y = 14.0m)
  plazaY: 14.0,
  forecourtMinX: -836.0,
  forecourtMaxX: -804.0,
  forecourtMinZ: 291.0,
  forecourtMaxZ: 339.0,
  toranaX: -808.0,

  // Colossal Chand-Baori Sunken Stepwell Outer Rim Bounds (x=-896..-830, z=285..345)
  rimMinX: -896.0,
  rimMaxX: -830.0,
  rimMinZ: 285.0,
  rimMaxZ: 345.0,

  // Stepwell Open Canyon Pit (x=-884..-836, z=295..335)
  pitMinX: -884.0,
  pitMaxX: -836.0,
  pitMinZ: 295.0,
  pitMaxZ: 335.0,

  // Stepwell Concentric Walkaround Gallery Elevations (each 4m terrace width)
  gal1Y: 11.2,
  gal1InnerMinX: -880.0,
  gal1InnerMaxX: -840.0,
  gal1InnerMinZ: 299.0,
  gal1InnerMaxZ: 331.0,

  gal2Y: 8.4,
  gal2InnerMinX: -876.0,
  gal2InnerMaxX: -844.0,
  gal2InnerMinZ: 303.0,
  gal2InnerMaxZ: 327.0,

  gal3Y: 5.6,
  gal3InnerMinX: -872.0,
  gal3InnerMaxX: -848.0,
  gal3InnerMinZ: 307.0,
  gal3InnerMaxZ: 323.0,

  // Subterranean Emerald Mirror-Pool & Jal Mandir Water-Edge Grotto
  poolMinX: -868.5,
  poolMaxX: -848.5,
  poolMinZ: 307.5,
  poolMaxZ: 322.5,
  poolCenterX: -858.5,
  poolCenterZ: 315.0,
  poolR: 7.4,
  poolWaterY: 3.2,
  poolBedY: 1.6,

  jalMandirMinX: -881.0,
  jalMandirMaxX: -868.5,
  jalMandirMinZ: 306.0,
  jalMandirMaxZ: 324.0,
  jalMandirY: 3.5,

  // North Wing: Enterable 2-Story Hawa Mahal / Diwan-i-Khas Palace (x=-884..-846, z=259..285)
  mahalMinX: -884.0,
  mahalMaxX: -846.0,
  mahalMinZ: 259.0,
  mahalMaxZ: 285.0,
  mahalFloorY: 14.2,
  mahalRoofY: 21.8,

  // West Wing: Monumental Jantar Mantar / Samrat Yantra Sundial Terrace (x=-942..-896, z=285..345)
  obsMinX: -942.0,
  obsMaxX: -896.0,
  obsMinZ: 285.0,
  obsMaxZ: 345.0,

  // Walkable Samrat Yantra Sundial Gnomon Staircase (x=-898 -> -930, z=315 +- 2.6, y=14.0 -> 30.0m)
  sundialStartX: -898.0,
  sundialTopX: -930.0,
  sundialHalfW: 2.6,
  sundialSummitMinX: -939.0,
  sundialSummitMaxX: -930.0,
  sundialSummitMinZ: 310.0,
  sundialSummitMaxZ: 320.0,
  sundialSummitY: 30.0,

  // Climbable Northwest Nakshatra Minaret Watchtower (y=14.0 -> 26.8m)
  minaretX: -906.0,
  minaretZ: 291.0,
  minaretRadius: 5.2,
  minaretDeckY: 26.8,

  // South Wing: Chahar Bagh Botanical Terrace & Sealed Solar Vault (Garbhagriha)
  gardenMinX: -888.0,
  gardenMaxX: -836.0,
  gardenMinZ: 345.0,
  gardenMaxZ: 360.0,

  vaultMinX: -876.0,
  vaultMaxX: -850.0,
  vaultMinZ: 360.0,
  vaultMaxZ: 382.0,
  vaultFloorY: 14.2,
  vaultRoofY: 22.8,
  vaultGateZ: 360.0,
} as const;
// #endregion

// ======================== AMBER CARAVAN PILGRIM WAY & STAMBHA PILLARS ======================== \\
// #region Pilgrim Way
export const SURYAVANA_APPROACH_WAYPOINTS: ReadonlyArray<{
  readonly x: number;
  readonly z: number;
  readonly elevY: number;
}> = [
  { x: -515.0, z: 300.0, elevY: 2.35 },
  { x: -585.0, z: 305.0, elevY: 2.6 },
  { x: -655.0, z: 310.0, elevY: 2.55 },
  { x: -725.0, z: 313.0, elevY: 2.5 },
  { x: -778.0, z: 315.0, elevY: 2.4 },
] as const;

export const SURYAVANA_TRAIL_CAIRNS: ReadonlyArray<{
  readonly id: string;
  readonly x: number;
  readonly z: number;
}> = [
  { id: 'suryavana-stambha-1', x: -545.0, z: 296.5 },
  { id: 'suryavana-stambha-2', x: -612.0, z: 313.0 },
  { id: 'suryavana-stambha-3', x: -678.0, z: 305.0 },
  { id: 'suryavana-stambha-4', x: -738.0, z: 320.0 },
  { id: 'suryavana-stambha-5', x: -775.0, z: 308.5 },
  { id: 'suryavana-stambha-6', x: -775.0, z: 321.5 },
] as const;
// #endregion

// ======================== DOORS & LADDERS ======================== \\
// #region Doors & Ladders
export const SURYAVANA_DOORS: readonly IFortressDoorDef[] = [
  {
    id: 'suryavana-torana-gate-door',
    buildingName: t('buildings.suryavana_torana_gate_door'),
    x: SURYAVANA_POS.toranaX,
    y: SURYAVANA_POS.plazaY,
    z: 315.0,
    minX: SURYAVANA_POS.toranaX - 0.6,
    maxX: SURYAVANA_POS.toranaX + 0.6,
    minZ: 311.6,
    maxZ: 318.4,
    interactRadius: 4.8,
  },
  {
    id: 'suryavana-mahal-south-door',
    buildingName: t('buildings.suryavana_mahal_south_door'),
    x: -865.0,
    y: SURYAVANA_POS.mahalFloorY,
    z: SURYAVANA_POS.mahalMaxZ,
    minX: -867.2,
    maxX: -862.8,
    minZ: SURYAVANA_POS.mahalMaxZ - 0.6,
    maxZ: SURYAVANA_POS.mahalMaxZ + 0.6,
    interactRadius: 4.8,
  },
  {
    id: 'suryavana-mahal-west-door',
    buildingName: t('buildings.suryavana_mahal_west_door'),
    x: SURYAVANA_POS.mahalMinX,
    y: SURYAVANA_POS.mahalFloorY,
    z: 272.0,
    minX: SURYAVANA_POS.mahalMinX - 0.6,
    maxX: SURYAVANA_POS.mahalMinX + 0.6,
    minZ: 269.8,
    maxZ: 274.2,
    interactRadius: 4.6,
  },
  {
    id: 'suryavana-vault-ante-door',
    buildingName: t('buildings.suryavana_vault_ante_door'),
    x: -863.0,
    y: SURYAVANA_POS.vaultFloorY,
    z: 363.2,
    minX: -865.2,
    maxX: -860.8,
    minZ: 362.6,
    maxZ: 363.8,
    interactRadius: 4.6,
  },
] as const;

export const SURYAVANA_LADDER = {
  id: 'suryavana-minaret-ladder',
  name: t('landmarks.suryavana_minaret_deck'),
  ladderX: SURYAVANA_POS.minaretX,
  ladderZ: 294.6,
  standX: SURYAVANA_POS.minaretX,
  standZ: 295.8,
  topDismountX: SURYAVANA_POS.minaretX,
  topDismountZ: 292.4,
  minY: SURYAVANA_POS.plazaY,
  maxY: SURYAVANA_POS.minaretDeckY,
} as const;
// #endregion

// ======================== INTERACTABLES: ASTROLABES, SPYGLASS, BEDS, CHESTS, ARCHERY ======================== \\
// #region Interactables
export interface ISuryavanaAstrolabeDef {
  readonly id: string;
  readonly ringIndex: 0 | 1 | 2;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly interactRadius: number;
  readonly labelKey: string;
}

export const SURYAVANA_ASTROLABES: readonly ISuryavanaAstrolabeDef[] = [
  {
    id: 'suryavana-astrolabe-garden',
    ringIndex: 0,
    x: -844.0,
    y: SURYAVANA_POS.plazaY,
    z: 352.0,
    interactRadius: 3.0,
    labelKey: 'hud.suryavana_astrolabe_garden',
  },
  {
    id: 'suryavana-astrolabe-jalmandir',
    ringIndex: 1,
    x: -875.5,
    y: SURYAVANA_POS.jalMandirY,
    z: 315.0,
    interactRadius: 3.0,
    labelKey: 'hud.suryavana_astrolabe_jalmandir',
  },
  {
    id: 'suryavana-astrolabe-sundial',
    ringIndex: 2,
    x: -933.0,
    y: SURYAVANA_POS.sundialSummitY,
    z: 311.6,
    interactRadius: 3.0,
    labelKey: 'hud.suryavana_astrolabe_sundial',
  },
] as const;

export const SURYAVANA_SUMMIT_TELESCOPE = {
  id: 'telescope-suryavana-samrat',
  balconyId: 'suryavana-sundial-summit',
  x: -936.2,
  y: SURYAVANA_POS.sundialSummitY,
  z: 315.0,
  targetIslandId: 'suryavana-desert-vista',
  targetNameKey: 'landmarks.suryavana_telescope_vista',
  interactRadius: 3.0,
  // Faces east across the sunken Chand-Baori Stepwell and Western Desert Pyramid horizon
  targetLookX: -475.0,
  targetLookY: 16.0,
  targetLookZ: 295.0,
  targetRadius: 110.0,
} as const;

export const SURYAVANA_BEDS: readonly IWorldBedDef[] = [
  {
    id: 'bed-suryavana-mahal',
    name: t('beds.suryavana_mahal'),
    x: -878.0,
    y: SURYAVANA_POS.mahalFloorY,
    z: 264.5,
    yaw: Math.PI * 0.5,
    interactRadius: 3.4,
  },
] as const;

export const SURYAVANA_CHESTS: readonly IWorldChest[] = [
  {
    id: 'chest-suryavana-jalmandir',
    name: 'Jal Mandir Lotus Diver Coffer',
    x: -875.0,
    y: SURYAVANA_POS.jalMandirY,
    z: 309.0,
    interactRadius: 3.8,
    goldCoins: 170,
    contents: ['sapphire_gem', 'elven_longbow', 'arrow_wind', 'red_orchard_apples'],
  },
  {
    id: 'chest-suryavana-mahal',
    name: 'Diwan-i-Khas Lattice Silk Chest',
    x: -878.0,
    y: SURYAVANA_POS.mahalFloorY,
    z: 279.0,
    interactRadius: 3.8,
    goldCoins: 190,
    contents: ['katana_imperial', 'amethyst_gem', 'arrow_fire', 'roasted_meat'],
  },
  {
    id: 'chest-suryavana-vault',
    name: 'Garbhagriha Sovereign Sun-Vault Hoard',
    x: -863.0,
    y: SURYAVANA_POS.vaultFloorY,
    z: 370.0,
    interactRadius: 4.0,
    requiresSuryavanaVault: true,
    goldCoins: 520,
    contents: [
      'celestial_jin_sword',
      'dragonbone_bow',
      'imperial_armor',
      'cavern_diamond',
      'dwarven_gold_ingot',
    ],
  },
] as const;

export const SURYAVANA_ARCHERY_TARGETS: readonly IArcheryTargetDef[] = [
  {
    id: 'suryavana-archery-south-outer',
    name: 'Forecourt South Crimson Bullseye',
    x: -826.0,
    z: 295.5,
    yaw: Math.PI * 0.5,
    bullseyeRadius: ARCHERY_TARGET_DIMENSIONS.discRadius,
  },
  {
    id: 'suryavana-archery-south-inner',
    name: 'Forecourt Saffron Royal Bullseye',
    x: -826.0,
    z: 299.5,
    yaw: Math.PI * 0.5,
    bullseyeRadius: ARCHERY_TARGET_DIMENSIONS.discRadius,
  },
  {
    id: 'suryavana-archery-north',
    name: 'Forecourt Sunburst Target',
    x: -826.0,
    z: 332.5,
    yaw: Math.PI * 0.5,
    bullseyeRadius: ARCHERY_TARGET_DIMENSIONS.discRadius,
  },
] as const;
// #endregion

// ======================== STATUES, FLORA & STAMBHA LANTERN PYLONS ======================== \\
// #region Statue, Flora & Lantern Anchors
export interface ISuryavanaStatueSpot {
  readonly id: string;
  readonly kind: 'warrior-monk' | 'dwarf-warrior';
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
  readonly scale: number;
}

export const SURYAVANA_STATUES: readonly ISuryavanaStatueSpot[] = [
  {
    id: 'suryavana-statue-torana-north',
    kind: 'warrior-monk',
    x: -805.2,
    y: SURYAVANA_POS.plazaY,
    z: 307.6,
    yaw: Math.PI * 0.5,
    scale: 1.56,
  },
  {
    id: 'suryavana-statue-torana-south',
    kind: 'warrior-monk',
    x: -805.2,
    y: SURYAVANA_POS.plazaY,
    z: 322.4,
    yaw: Math.PI * 0.5,
    scale: 1.56,
  },
  {
    id: 'suryavana-statue-vault-west',
    kind: 'dwarf-warrior',
    x: -867.2,
    y: SURYAVANA_POS.plazaY,
    z: 357.8,
    yaw: Math.PI,
    scale: 1.48,
  },
  {
    id: 'suryavana-statue-vault-east',
    kind: 'dwarf-warrior',
    x: -858.8,
    y: SURYAVANA_POS.plazaY,
    z: 357.8,
    yaw: Math.PI,
    scale: 1.48,
  },
] as const;

export const SURYAVANA_TREES: ReadonlyArray<{
  readonly kind: 'oakyellow' | 'oakgreen' | 'animtree_compact' | 'animtree_wide';
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly scale: number;
}> = [
  // East Arrival Forecourt Sun-Groves
  { kind: 'oakyellow', x: -808.5, y: SURYAVANA_POS.plazaY, z: 294.5, scale: 1.05 },
  { kind: 'oakyellow', x: -808.5, y: SURYAVANA_POS.plazaY, z: 335.5, scale: 1.02 },
  // West Observatory Terrace Shade Trees
  { kind: 'animtree_compact', x: -935.5, y: SURYAVANA_POS.plazaY, z: 292.0, scale: 0.96 },
  { kind: 'oakyellow', x: -935.5, y: SURYAVANA_POS.plazaY, z: 338.0, scale: 1.04 },
  // South Chahar Bagh Courtyard Oasis Trees
  { kind: 'animtree_wide', x: -881.5, y: SURYAVANA_POS.plazaY, z: 352.5, scale: 0.92 },
  { kind: 'oakgreen', x: -849.5, y: SURYAVANA_POS.plazaY, z: 352.5, scale: 0.94 },
  // North Mahal Flanking Trees
  { kind: 'oakyellow', x: -891.5, y: SURYAVANA_POS.plazaY, z: 274.0, scale: 0.98 },
  { kind: 'oakgreen', x: -840.5, y: SURYAVANA_POS.plazaY, z: 274.0, scale: 0.96 },
] as const;

export const SURYAVANA_LANTERN_PYLONS: ReadonlyArray<{
  readonly x: number;
  readonly y: number;
  readonly z: number;
}> = [
  // Ascent Ramp Flankers
  { x: -784.0, y: 5.08, z: 310.6 },
  { x: -784.0, y: 5.08, z: 319.4 },
  { x: -796.0, y: 10.43, z: 310.6 },
  { x: -796.0, y: 10.43, z: 319.4 },
  // Forecourt & Torana Lanterns
  { x: -815.0, y: 14.0, z: 308.5 },
  { x: -815.0, y: 14.0, z: 321.5 },
  // Rim Corner Promenade Chhatri Lanterns
  { x: -833.0, y: 14.0, z: 288.0 },
  { x: -893.0, y: 14.0, z: 288.0 },
  { x: -833.0, y: 14.0, z: 342.0 },
  { x: -893.0, y: 14.0, z: 342.0 },
  // Jal Mandir Water-Level Brass Braziers
  { x: -870.0, y: 3.5, z: 308.0 },
  { x: -870.0, y: 3.5, z: 322.0 },
  // Samrat Yantra Sundial Summit Beacons
  { x: -931.0, y: 30.0, z: 311.0 },
  { x: -931.0, y: 30.0, z: 319.0 },
] as const;
// #endregion
