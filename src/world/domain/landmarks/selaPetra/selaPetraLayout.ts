// ============================================================================
// MODULE: World / Domain / Landmarks / Sela Petra / Layout
// DESIGN: Immutable spatial blueprint for Sela-Petra — The Rose-Siq Canyon,
//         Al-Khazneh Treasury & Ad Deir Cliff Monastery at (-915, -165) (SRP)
// SUMMARY: Defines every coordinate for the Western Caravan Trail, Bab Al-Siq
//          Triumphal Gate, 4-segment winding Siq Canyon & turquoise falaj water
//          conduits, Central Canyon Plaza, Ain Musa Oasis Spring & Archery Range,
//          Al-Khazneh rock-cut facade, Triclinium Hall, Sealed Betyl Vault,
//          Switchback Cliff Stairs, Ad Deir Cliff Monastery, Summit Obelisk Spire
//          & Horizon Spyglass, 3 Hydraulic Conduit Seals, chests, beds, statues & flora.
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
export const SELA_PETRA_POS = {
  // Complex heart in the Western Rose-Canyon Frontier (-915, -165)
  x: -915.0,
  z: -165.0,
  zoneRadius: 175.0,

  // Canyon Base Floor Elevation (meters)
  plazaY: 20.0,

  // Bab Al-Siq Eastern Triumphal Gatehouse Threshold
  siqEastX: -818.0,
  siqWestX: -886.0,
  siqHalfW: 4.2,

  // Central Sunlit Canyon Amphitheater Plaza (x=-920..-886, z=-190..-140, y=20.0m)
  plazaMinX: -920.0,
  plazaMaxX: -886.0,
  plazaMinZ: -190.0,
  plazaMaxZ: -140.0,

  // South Canyon Terrace: Ain Musa Oasis Spring Pool & Archery Range
  southWingMinX: -918.0,
  southWingMaxX: -880.0,
  southWingMinZ: -140.0,
  southWingMaxZ: -122.0,
  springPoolMinX: -896.0,
  springPoolMaxX: -884.0,
  springPoolMinZ: -136.0,
  springPoolMaxZ: -125.0,
  springPoolWaterY: 19.85,
  springPoolBedY: 18.45,

  // Al-Khazneh Stylobate Stairway (x=-918..-921, y=20.0 -> 20.6m)
  stylobateStartX: -918.0,
  stylobateEndX: -921.0,
  stylobateMinZ: -174.0,
  stylobateMaxZ: -156.0,
  porticoMinX: -922.2,
  porticoMaxX: -921.0,

  // Enterable Rock-Cut Triclinium Hall (x=-941..-922.2, z=-180..-150, floorY=20.6m)
  hallMinX: -941.0,
  hallMaxX: -922.2,
  hallMinZ: -180.0,
  hallMaxZ: -150.0,
  hallFloorY: 20.6,
  hallRoofY: 30.8,

  // Sealed Sovereign Tomb Vault (x=-954..-941, z=-174..-156, floorY=20.6m)
  vaultMinX: -954.0,
  vaultMaxX: -941.0,
  vaultMinZ: -174.0,
  vaultMaxZ: -156.0,
  vaultFloorY: 20.6,
  vaultRoofY: 29.6,
  vaultGateX: -941.0,

  // North Cliff Switchback Staircase (y=20.0 -> 28.0 -> 36.0m)
  stair1MinX: -903.0,
  stair1MaxX: -897.0,
  stair1FootZ: -190.0,
  stair1TopZ: -204.0,

  midLandingMinX: -904.0,
  midLandingMaxX: -896.0,
  midLandingMinZ: -210.0,
  midLandingMaxZ: -204.0,
  midLandingY: 28.0,

  stair2StartX: -904.0,
  stair2EndX: -918.0,
  stair2MinZ: -210.0,
  stair2MaxZ: -204.0,

  // Ad Deir High Cliff Rim Terrace & Monastery Chapel (y=36.0m)
  deirY: 36.0,
  deirMainMinX: -940.0,
  deirMainMaxX: -894.0,
  deirMainMinZ: -238.0,
  deirMainMaxZ: -211.0,
  deirWestWingMinX: -940.0,
  deirWestWingMaxX: -918.0,
  deirWestWingMinZ: -211.0,
  deirWestWingMaxZ: -202.0,

  monasteryMinX: -936.0,
  monasteryMaxX: -920.0,
  monasteryMinZ: -234.0,
  monasteryMaxZ: -216.0,
  monasteryFloorY: 36.2,
  monasteryRoofY: 44.2,

  // Climbable Cliff-Rim Obelisk Watchtower (y=36.0 -> 45.6m)
  obeliskX: -902.0,
  obeliskZ: -230.0,
  obeliskRadius: 4.8,
  obeliskDeckY: 45.6,
} as const;
// #endregion

// ======================== THE SIQ WINDING CORRIDOR SEGMENTS ======================== \\
// #region The Siq Winding Corridor Segments
export interface ISelaSiqSegment {
  readonly index: number;
  readonly startX: number;
  readonly startZ: number;
  readonly endX: number;
  readonly endZ: number;
  readonly halfW: number;
  readonly centerX: number;
  readonly centerZ: number;
  readonly length: number;
  readonly yaw: number;
}

const RAW_SIQ_NODES: ReadonlyArray<{ readonly x: number; readonly z: number }> = [
  { x: -818.0, z: -165.0 },
  { x: -834.0, z: -161.0 },
  { x: -850.0, z: -157.0 },
  { x: -868.0, z: -169.0 },
  { x: -886.0, z: -165.0 },
] as const;

export const SELA_SIQ_SEGMENTS: readonly ISelaSiqSegment[] = Array.from(
  { length: RAW_SIQ_NODES.length - 1 },
  (_, index) => {
    const a = RAW_SIQ_NODES[index];
    const b = RAW_SIQ_NODES[index + 1];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    return {
      index,
      startX: a.x,
      startZ: a.z,
      endX: b.x,
      endZ: b.z,
      halfW: SELA_PETRA_POS.siqHalfW,
      centerX: (a.x + b.x) * 0.5,
      centerZ: (a.z + b.z) * 0.5,
      length: Math.hypot(dx, dz),
      yaw: -Math.atan2(dz, dx),
    };
  }
);
// #endregion

// ======================== WESTERN CARAVAN APPROACH ROAD & CAIRNS ======================== \\
// #region Western Caravan Approach Road
export const SELA_APPROACH_WAYPOINTS: ReadonlyArray<{
  readonly x: number;
  readonly z: number;
  readonly elevY: number;
}> = [
  { x: -675.0, z: -135.0, elevY: 22.4 },
  { x: -720.0, z: -146.0, elevY: 21.2 },
  { x: -762.0, z: -157.0, elevY: 20.0 },
  { x: -798.0, z: -165.0, elevY: 20.0 },
  { x: -818.0, z: -165.0, elevY: 20.0 },
] as const;

export const SELA_TRAIL_CAIRNS: ReadonlyArray<{
  readonly id: string;
  readonly x: number;
  readonly z: number;
}> = [
  { id: 'sela-cairn-1', x: -722.0, z: -140.5 },
  { id: 'sela-cairn-2', x: -722.0, z: -151.5 },
  { id: 'sela-cairn-3', x: -762.0, z: -151.5 },
  { id: 'sela-cairn-4', x: -762.0, z: -162.5 },
  { id: 'sela-cairn-5', x: -798.0, z: -159.5 },
  { id: 'sela-cairn-6', x: -798.0, z: -170.5 },
  { id: 'sela-cairn-7', x: -814.5, z: -159.0 },
  { id: 'sela-cairn-8', x: -814.5, z: -171.0 },
] as const;
// #endregion

// ======================== DOORS & CLIMBABLE OBELISK LADDER ======================== \\
// #region Doors & Ladder
export const SELA_PETRA_DOORS: readonly IFortressDoorDef[] = [
  {
    id: 'sela-treasury-door',
    buildingName: t('buildings.sela_treasury_door'),
    x: -922.2,
    y: SELA_PETRA_POS.hallFloorY,
    z: -165.0,
    minX: -922.8,
    maxX: -921.6,
    minZ: -167.2,
    maxZ: -162.8,
    interactRadius: 4.8,
  },
  {
    id: 'sela-monastery-door',
    buildingName: t('buildings.sela_monastery_door'),
    x: -920.0,
    y: SELA_PETRA_POS.monasteryFloorY,
    z: -225.0,
    minX: -920.6,
    maxX: -919.4,
    minZ: -227.0,
    maxZ: -223.0,
    interactRadius: 4.6,
  },
] as const;

export const SELA_PETRA_LADDER = {
  id: 'sela-obelisk-ladder',
  name: t('landmarks.sela_obelisk_deck'),
  ladderX: -902.0,
  ladderZ: -226.4,
  standX: -902.0,
  standZ: -225.0,
  topDismountX: -902.0,
  topDismountZ: -228.8,
  minY: SELA_PETRA_POS.deirY,
  maxY: SELA_PETRA_POS.obeliskDeckY,
} as const;
// #endregion

// ======================== HYDRAULIC SEALS, SPYGLASS, BEDS, CHESTS & ARCHERY ======================== \\
// #region Interactables
export interface ISelaConduitSealDef {
  readonly id: string;
  readonly sealIndex: 0 | 1 | 2;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly interactRadius: number;
  readonly labelKey: string;
}

export const SELA_CONDUIT_SEALS: readonly ISelaConduitSealDef[] = [
  {
    id: 'sela-seal-siq',
    sealIndex: 0,
    x: -850.0,
    y: SELA_PETRA_POS.plazaY,
    z: -153.2,
    interactRadius: 3.1,
    labelKey: 'hud.sela_seal_siq',
  },
  {
    id: 'sela-seal-spring',
    sealIndex: 1,
    x: -900.0,
    y: SELA_PETRA_POS.plazaY,
    z: -133.5,
    interactRadius: 3.1,
    labelKey: 'hud.sela_seal_spring',
  },
  {
    id: 'sela-seal-deir',
    sealIndex: 2,
    x: -909.0,
    y: SELA_PETRA_POS.deirY,
    z: -217.5,
    interactRadius: 3.1,
    labelKey: 'hud.sela_seal_deir',
  },
] as const;

export const SELA_SUMMIT_TELESCOPE = {
  id: 'telescope-sela-obelisk',
  balconyId: 'sela-obelisk-deck',
  x: -902.0,
  y: SELA_PETRA_POS.obeliskDeckY,
  z: -233.2,
  targetIslandId: 'sela-canyon-vista',
  targetNameKey: 'landmarks.sela_telescope_vista',
  interactRadius: 3.0,
  // Overlooks Southeast across the Siq Gorge, Volcano Caldera & Central Valley
  targetLookX: -580.0,
  targetLookY: 42.0,
  targetLookZ: 60.0,
  targetRadius: 96.0,
} as const;

export const SELA_PETRA_BEDS: readonly IWorldBedDef[] = [
  {
    id: 'bed-sela-triclinium',
    name: t('beds.sela_triclinium'),
    x: -926.5,
    y: SELA_PETRA_POS.hallFloorY,
    z: -153.2,
    yaw: Math.PI,
    interactRadius: 3.4,
  },
] as const;

export const SELA_PETRA_CHESTS: readonly IWorldChest[] = [
  {
    id: 'chest-sela-spring-alcove',
    name: 'Ain Musa Spring Alcove Coffer',
    x: -899.5,
    y: SELA_PETRA_POS.plazaY,
    z: -124.2,
    interactRadius: 3.8,
    goldCoins: 140,
    contents: ['sapphire_gem', 'red_orchard_apples', 'roasted_meat', 'fresh_bread_loaf'],
  },
  {
    id: 'chest-sela-triclinium',
    name: 'Nabataean Triclinium Reliquary Chest',
    x: -937.5,
    y: SELA_PETRA_POS.hallFloorY,
    z: -176.5,
    interactRadius: 3.8,
    goldCoins: 175,
    contents: ['amethyst_gem', 'elven_longbow', 'arrow_fire', 'harbor_cheese_wheel'],
  },
  {
    id: 'chest-sela-vault',
    name: 'Al-Khazneh Sovereign Betyl Hoard',
    x: -946.0,
    y: SELA_PETRA_POS.vaultFloorY,
    z: -165.0,
    interactRadius: 4.0,
    requiresSelaVault: true,
    goldCoins: 420,
    contents: ['celestial_jin_sword', 'imperial_armor', 'cavern_diamond', 'crystal_gem', 'dwarven_gold_ingot'],
  },
] as const;

export const SELA_ARCHERY_TARGETS: readonly IArcheryTargetDef[] = [
  {
    id: 'sela-archery-north',
    name: 'Rose Canyon North Bullseye',
    x: -916.2,
    z: -134.5,
    yaw: Math.PI * 0.5,
    bullseyeRadius: ARCHERY_TARGET_DIMENSIONS.discRadius,
  },
  {
    id: 'sela-archery-center',
    name: 'Nabataean Caravan Marksman Target',
    x: -916.2,
    z: -129.5,
    yaw: Math.PI * 0.5,
    bullseyeRadius: ARCHERY_TARGET_DIMENSIONS.discRadius,
  },
  {
    id: 'sela-archery-south',
    name: 'Ain Musa Gorge Bullseye',
    x: -916.2,
    z: -124.5,
    yaw: Math.PI * 0.5,
    bullseyeRadius: ARCHERY_TARGET_DIMENSIONS.discRadius,
  },
] as const;
// #endregion

// ======================== STATUES, TREES & LANTERN ANCHORS ======================== \\
// #region Statues, Trees & Lanterns
export interface ISelaStatueSpot {
  readonly id: string;
  readonly kind: 'warrior-monk' | 'dwarf-warrior';
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
  readonly scale: number;
}

export const SELA_PETRA_STATUES: readonly ISelaStatueSpot[] = [
  {
    id: 'sela-statue-siq-north',
    kind: 'warrior-monk',
    x: -815.5,
    y: SELA_PETRA_POS.plazaY,
    z: -158.0,
    yaw: Math.PI * 0.5,
    scale: 1.5,
  },
  {
    id: 'sela-statue-siq-south',
    kind: 'warrior-monk',
    x: -815.5,
    y: SELA_PETRA_POS.plazaY,
    z: -172.0,
    yaw: Math.PI * 0.5,
    scale: 1.5,
  },
  {
    id: 'sela-statue-portico-north',
    kind: 'dwarf-warrior',
    x: -916.5,
    y: SELA_PETRA_POS.plazaY,
    z: -176.0,
    yaw: Math.PI * 0.5,
    scale: 1.52,
  },
  {
    id: 'sela-statue-portico-south',
    kind: 'dwarf-warrior',
    x: -916.5,
    y: SELA_PETRA_POS.plazaY,
    z: -154.0,
    yaw: Math.PI * 0.5,
    scale: 1.52,
  },
  {
    id: 'sela-statue-deir-north',
    kind: 'warrior-monk',
    x: -918.2,
    y: SELA_PETRA_POS.deirY,
    z: -230.0,
    yaw: Math.PI * 0.5,
    scale: 1.45,
  },
  {
    id: 'sela-statue-deir-south',
    kind: 'warrior-monk',
    x: -918.2,
    y: SELA_PETRA_POS.deirY,
    z: -220.0,
    yaw: Math.PI * 0.5,
    scale: 1.45,
  },
] as const;

export const SELA_PETRA_TREES: ReadonlyArray<{
  readonly kind: 'oakyellow' | 'oakgreen' | 'animtree_compact';
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly scale: number;
}> = [
  // Bab Al-Siq Caravan Road Framing Trees
  { kind: 'oakyellow', x: -804.0, y: SELA_PETRA_POS.plazaY, z: -154.5, scale: 1.05 },
  { kind: 'animtree_compact', x: -804.0, y: SELA_PETRA_POS.plazaY, z: -175.5, scale: 1.0 },
  // Canyon Amphitheater Framing Trees (kept clear of Portico & Archery lanes)
  { kind: 'oakyellow', x: -890.0, y: SELA_PETRA_POS.plazaY, z: -183.0, scale: 1.02 },
  { kind: 'oakgreen', x: -912.0, y: SELA_PETRA_POS.plazaY, z: -183.0, scale: 0.96 },
  { kind: 'animtree_compact', x: -883.5, y: SELA_PETRA_POS.plazaY, z: -145.5, scale: 0.98 },
  // Ad Deir High Cliff Rim Terrace Flora (y = 36.0m)
  { kind: 'oakyellow', x: -935.0, y: SELA_PETRA_POS.deirY, z: -206.5, scale: 0.94 },
  { kind: 'animtree_compact', x: -924.0, y: SELA_PETRA_POS.deirY, z: -206.5, scale: 0.92 },
  { kind: 'oakgreen', x: -912.0, y: SELA_PETRA_POS.deirY, z: -234.5, scale: 0.9 },
] as const;

export const SELA_LANTERN_PYLONS: ReadonlyArray<{
  readonly x: number;
  readonly y: number;
  readonly z: number;
}> = [
  // East Caravan Roadway
  { x: -782.0, y: 20.0, z: -158.5 },
  { x: -782.0, y: 20.0, z: -168.5 },
  { x: -809.0, y: 20.0, z: -160.2 },
  { x: -809.0, y: 20.0, z: -169.8 },
  // Inside The Siq Corridor
  { x: -826.0, y: 20.0, z: -159.5 },
  { x: -826.0, y: 20.0, z: -166.5 },
  { x: -842.0, y: 20.0, z: -155.5 },
  { x: -842.0, y: 20.0, z: -162.5 },
  { x: -859.0, y: 20.0, z: -159.2 },
  { x: -859.0, y: 20.0, z: -166.8 },
  { x: -877.0, y: 20.0, z: -163.5 },
  { x: -877.0, y: 20.0, z: -170.5 },
  // Central Treasury Forecourt Plaza
  { x: -894.0, y: 20.0, z: -171.5 },
  { x: -894.0, y: 20.0, z: -158.5 },
  { x: -913.0, y: 20.0, z: -171.5 },
  { x: -913.0, y: 20.0, z: -158.5 },
  // Ad Deir High Terrace
  { x: -913.0, y: 36.0, z: -229.0 },
  { x: -913.0, y: 36.0, z: -221.0 },
] as const;
// #endregion
