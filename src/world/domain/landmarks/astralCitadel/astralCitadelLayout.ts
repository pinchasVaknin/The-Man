// ============================================================================
// MODULE: World / Domain / Landmarks / Astral Citadel / Layout
// DESIGN: Immutable coordinate blueprint for Aetherwatch Citadel in the NW Alpine Highland (SRP)
// SUMMARY: Defines every coordinate, terrace, ramp, bridge, rotunda, vault, lodge,
//          archery wing, door, ladder, bed, chest, telescope, and reused GLB prop anchor.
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
export const ASTRAL_CITADEL_POS = {
  x: -630.0,
  z: -530.0,
  approachY: 28.0,
  courtyardY: 30.0,
  lodgeFloorY: 30.2,
  rotundaFloorY: 30.2,
  upperGalleryY: 36.2,
  summitDeckY: 43.2,
  rotundaRoofY: 43.05,
  moatWaterY: 26.8,
  moatBedY: 24.4,
  fountainWaterY: 30.48,
  moatInnerRadius: 46.5,
  moatOuterRadius: 62.5,
  courtyardMinX: -674.0,
  courtyardMaxX: -586.0,
  courtyardMinZ: -574.0,
  courtyardMaxZ: -486.0,
  bridgeStartZ: -462.0,
  bridgeEndZ: -486.0,
  bridgeHalfW: 3.8,
  bridgeCrownLift: 2.35,
  gateCenterZ: -486.0,
  fountainX: -630.0,
  fountainZ: -522.0,
  fountainOuterR: 7.4,
  rotundaX: -630.0,
  rotundaZ: -556.0,
  rotundaInnerR: 10.6,
  rotundaOuterR: 12.2,
  summitDeckRadius: 12.6,
  vaultMinX: -635.5,
  vaultMaxX: -624.5,
  vaultMinZ: -573.5,
  vaultMaxZ: -565.5,
  vaultGateZ: -565.2,
  lodgeMinX: -608.0,
  lodgeMaxX: -592.0,
  lodgeMinZ: -536.0,
  lodgeMaxZ: -512.0,
  lodgeRoofY: 35.4,
  archeryCanopyMinX: -656.5,
  archeryCanopyMaxX: -651.5,
  archeryCanopyMinZ: -531.0,
  archeryCanopyMaxZ: -513.0,
  archeryCanopyRoofY: 33.8,
  stairFootZ: -536.0,
  stairTopZ: -548.0,
  westStairMinX: -649.0,
  westStairMaxX: -643.0,
  eastStairMinX: -617.0,
  eastStairMaxX: -611.0,
  upperNorthMinZ: -572.0,
  upperNorthMaxZ: -566.5,
  zoneRadius: 96.0,
} as const;
// #endregion

// ======================== CONNECTING ALPINE TRAIL & CAIRNS ======================== \\
// #region Connecting Alpine Trail & Cairns
export const HOTSPRING_TO_CITADEL_WAYPOINTS: ReadonlyArray<{
  readonly x: number;
  readonly z: number;
  readonly elevY: number;
}> = [
  { x: -346.0, z: -296.0, elevY: 32.8 },
  { x: -395.0, z: -326.0, elevY: 31.6 },
  { x: -455.0, z: -362.0, elevY: 30.4 },
  { x: -520.0, z: -396.0, elevY: 29.4 },
  { x: -582.0, z: -424.0, elevY: 28.6 },
  { x: -630.0, z: -444.0, elevY: 28.0 },
  { x: -630.0, z: -462.0, elevY: 28.0 },
] as const;

export const ASTRAL_TRAIL_CAIRNS: ReadonlyArray<{
  readonly id: string;
  readonly x: number;
  readonly z: number;
}> = [
  { id: 'astral-cairn-1', x: -392.0, z: -319.0 },
  { id: 'astral-cairn-2', x: -452.0, z: -355.0 },
  { id: 'astral-cairn-3', x: -518.0, z: -389.0 },
  { id: 'astral-cairn-4', x: -580.0, z: -418.0 },
  { id: 'astral-cairn-5', x: -622.0, z: -444.0 },
  { id: 'astral-cairn-6', x: -638.0, z: -444.0 },
  { id: 'astral-cairn-7', x: -644.0, z: -454.0 },
  { id: 'astral-cairn-8', x: -616.0, z: -454.0 },
] as const;
// #endregion

// ======================== DOORS & LADDER ======================== \\
// #region Doors & Ladder
export const ASTRAL_CITADEL_DOORS: readonly IFortressDoorDef[] = [
  {
    id: 'astral-citadel-main-gate',
    buildingName: t('buildings.astral_citadel_gate'),
    x: -630.0,
    y: ASTRAL_CITADEL_POS.courtyardY,
    z: -486.0,
    minX: -633.0,
    maxX: -627.0,
    minZ: -486.7,
    maxZ: -485.3,
    interactRadius: 4.8,
  },
  {
    id: 'astral-lodge-door',
    buildingName: t('buildings.astral_lodge_door'),
    x: -608.0,
    y: ASTRAL_CITADEL_POS.lodgeFloorY,
    z: -524.0,
    minX: -608.55,
    maxX: -607.45,
    minZ: -525.55,
    maxZ: -522.45,
    interactRadius: 4.0,
  },
] as const;

export const ASTRAL_CITADEL_LADDER = {
  id: 'astral-observatory-ladder',
  name: t('landmarks.astral_observatory_deck'),
  ladderX: -618.2,
  ladderZ: -556.0,
  standX: -616.9,
  standZ: -556.0,
  topDismountX: -620.6,
  topDismountZ: -556.0,
  minY: ASTRAL_CITADEL_POS.upperGalleryY,
  maxY: ASTRAL_CITADEL_POS.summitDeckY,
} as const;
// #endregion

// ======================== INTERACTABLES: DIALS, TELESCOPE, CHESTS, BEDS, ARCHERY ======================== \\
// #region Interactables
export interface IAstralDialDef {
  readonly id: string;
  readonly dialIndex: 0 | 1 | 2;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly interactRadius: number;
  readonly labelKey: string;
}

export const ASTRAL_CITADEL_DIALS: readonly IAstralDialDef[] = [
  {
    id: 'astral-dial-courtyard-west',
    dialIndex: 0,
    x: -656.0,
    y: ASTRAL_CITADEL_POS.courtyardY,
    z: -504.0,
    interactRadius: 2.8,
    labelKey: 'hud.astral_turn_west_dial',
  },
  {
    id: 'astral-dial-gallery-west',
    dialIndex: 1,
    x: -656.0,
    y: ASTRAL_CITADEL_POS.upperGalleryY,
    z: -558.0,
    interactRadius: 2.8,
    labelKey: 'hud.astral_turn_solstice_dial',
  },
  {
    id: 'astral-dial-gallery-east',
    dialIndex: 2,
    x: -604.0,
    y: ASTRAL_CITADEL_POS.upperGalleryY,
    z: -558.0,
    interactRadius: 2.8,
    labelKey: 'hud.astral_turn_zenith_dial',
  },
] as const;

export const ASTRAL_SUMMIT_TELESCOPE = {
  id: 'telescope-astral-citadel-summit',
  balconyId: 'astral-summit-deck',
  x: -630.0,
  y: ASTRAL_CITADEL_POS.summitDeckY,
  z: -550.5,
  targetIslandId: 'astral-vista',
  targetNameKey: 'landmarks.astral_telescope_vista',
  interactRadius: 3.0,
  // Points east-southeast over the Imperial Fortress & Cloudspire skyline
  targetLookX: 0.0,
  targetLookY: 40.0,
  targetLookZ: -341.0,
  targetRadius: 72.0,
} as const;

export const ASTRAL_CITADEL_BEDS: readonly IWorldBedDef[] = [
  {
    id: 'bed-astral-lodge',
    name: t('beds.astral_lodge'),
    x: -595.2,
    y: ASTRAL_CITADEL_POS.lodgeFloorY,
    z: -532.4,
    yaw: -Math.PI * 0.5,
    interactRadius: 3.4,
  },
] as const;

export const ASTRAL_CITADEL_CHESTS: readonly IWorldChest[] = [
  {
    id: 'chest-astral-archery',
    name: 'Marksman Conservatory Chest',
    x: -654.2,
    y: ASTRAL_CITADEL_POS.courtyardY,
    z: -511.2,
    interactRadius: 3.8,
    goldCoins: 95,
    contents: ['elven_longbow', 'arrow_wind', 'sapphire_gem', 'roasted_meat'],
  },
  {
    id: 'chest-astral-lodge',
    name: "Astronomer's Archive Coffer",
    x: -595.0,
    y: ASTRAL_CITADEL_POS.lodgeFloorY,
    z: -515.0,
    interactRadius: 3.8,
    goldCoins: 140,
    contents: ['crystal_gem', 'amethyst_gem', 'elven_cloak', 'harbor_cheese_wheel'],
  },
  {
    id: 'chest-astral-vault',
    name: 'Meridian Vault Crown Reliquary',
    x: -630.0,
    y: ASTRAL_CITADEL_POS.rotundaFloorY,
    z: -570.4,
    interactRadius: 4.0,
    goldCoins: 380,
    contents: [
      'celestial_jin_sword',
      'wind_glider',
      'crystal_gem',
      'sapphire_gem',
      'amethyst_gem',
      'dwarven_gold_ore',
    ],
    requiresAstralVault: true,
  },
] as const;

export const ASTRAL_ARCHERY_TARGETS: readonly IArcheryTargetDef[] = [
  {
    id: 'astral-archery-target-0',
    name: t('landmarks.astral_target_south'),
    x: -667.5,
    z: -528.0,
    yaw: Math.PI / 2,
    bullseyeRadius: ARCHERY_TARGET_DIMENSIONS.discRadius,
  },
  {
    id: 'astral-archery-target-1',
    name: t('landmarks.astral_target_center'),
    x: -667.5,
    z: -522.0,
    yaw: Math.PI / 2,
    bullseyeRadius: ARCHERY_TARGET_DIMENSIONS.discRadius,
  },
  {
    id: 'astral-archery-target-2',
    name: t('landmarks.astral_target_north'),
    x: -667.5,
    z: -516.0,
    yaw: Math.PI / 2,
    bullseyeRadius: ARCHERY_TARGET_DIMENSIONS.discRadius,
  },
] as const;
// #endregion

// ======================== STATIC STATUE & GLB GARDEN PLACEMENTS ======================== \\
// #region Statues & Flora
export interface IAstralStatueSpot {
  readonly id: string;
  readonly kind: 'dwarf-warrior' | 'warrior-monk';
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
  readonly pedestalHalf: number;
  readonly pedestalHeight: number;
  readonly statueScale: number;
}

export const ASTRAL_CITADEL_STATUES: readonly IAstralStatueSpot[] = [
  {
    id: 'astral-approach-statue-west',
    kind: 'warrior-monk',
    x: -636.6,
    y: ASTRAL_CITADEL_POS.approachY,
    z: -456.0,
    yaw: 0.28,
    pedestalHalf: 1.3,
    pedestalHeight: 1.6,
    statueScale: 2.3,
  },
  {
    id: 'astral-approach-statue-east',
    kind: 'warrior-monk',
    x: -623.4,
    y: ASTRAL_CITADEL_POS.approachY,
    z: -456.0,
    yaw: -0.28,
    pedestalHalf: 1.3,
    pedestalHeight: 1.6,
    statueScale: 2.3,
  },
  {
    id: 'astral-vault-sentinel-west',
    kind: 'dwarf-warrior',
    x: -633.8,
    y: ASTRAL_CITADEL_POS.rotundaFloorY,
    z: -568.8,
    yaw: 0.25,
    pedestalHalf: 0.9,
    pedestalHeight: 0.9,
    statueScale: 1.55,
  },
  {
    id: 'astral-vault-sentinel-east',
    kind: 'dwarf-warrior',
    x: -626.2,
    y: ASTRAL_CITADEL_POS.rotundaFloorY,
    z: -568.8,
    yaw: -0.25,
    pedestalHalf: 0.9,
    pedestalHeight: 0.9,
    statueScale: 1.55,
  },
] as const;

export const ASTRAL_GARDEN_TREES: ReadonlyArray<{
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly floraKey: 'pinetree' | 'oakyellow' | 'animtree_compact' | 'oakgreen';
  readonly scale: number;
}> = [
  { id: 'astral-tree-sw', x: -644.5, y: ASTRAL_CITADEL_POS.courtyardY, z: -502.5, floraKey: 'oakyellow', scale: 0.82 },
  { id: 'astral-tree-se', x: -615.5, y: ASTRAL_CITADEL_POS.courtyardY, z: -502.5, floraKey: 'oakyellow', scale: 0.82 },
  { id: 'astral-tree-nw', x: -644.5, y: ASTRAL_CITADEL_POS.courtyardY, z: -528.5, floraKey: 'animtree_compact', scale: 0.78 },
  { id: 'astral-tree-ne', x: -615.5, y: ASTRAL_CITADEL_POS.courtyardY, z: -528.5, floraKey: 'animtree_compact', scale: 0.78 },
  { id: 'astral-outer-pine-1', x: -698.0, y: 28.4, z: -500.0, floraKey: 'pinetree', scale: 1.04 },
  { id: 'astral-outer-pine-2', x: -702.0, y: 28.4, z: -540.0, floraKey: 'pinetree', scale: 1.12 },
  { id: 'astral-outer-pine-3', x: -562.0, y: 28.4, z: -504.0, floraKey: 'pinetree', scale: 1.06 },
  { id: 'astral-outer-pine-4', x: -560.0, y: 28.4, z: -545.0, floraKey: 'pinetree', scale: 1.1 },
  { id: 'astral-outer-pine-5', x: -650.0, y: 28.2, z: -448.0, floraKey: 'pinetree', scale: 0.98 },
  { id: 'astral-outer-pine-6', x: -610.0, y: 28.2, z: -448.0, floraKey: 'pinetree', scale: 0.98 },
] as const;

export const ASTRAL_LANTERN_PYLONS: ReadonlyArray<{
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
}> = [
  { id: 'astral-pylon-approach-w1', x: -635.2, y: ASTRAL_CITADEL_POS.approachY, z: -448.0 },
  { id: 'astral-pylon-approach-e1', x: -624.8, y: ASTRAL_CITADEL_POS.approachY, z: -448.0 },
  { id: 'astral-pylon-approach-w2', x: -635.2, y: ASTRAL_CITADEL_POS.approachY, z: -460.0 },
  { id: 'astral-pylon-approach-e2', x: -624.8, y: ASTRAL_CITADEL_POS.approachY, z: -460.0 },
  { id: 'astral-pylon-courtyard-w', x: -635.0, y: ASTRAL_CITADEL_POS.courtyardY, z: -498.0 },
  { id: 'astral-pylon-courtyard-e', x: -625.0, y: ASTRAL_CITADEL_POS.courtyardY, z: -498.0 },
  { id: 'astral-pylon-rotunda-w', x: -635.2, y: ASTRAL_CITADEL_POS.courtyardY, z: -541.5 },
  { id: 'astral-pylon-rotunda-e', x: -624.8, y: ASTRAL_CITADEL_POS.courtyardY, z: -541.5 },
] as const;
// #endregion
