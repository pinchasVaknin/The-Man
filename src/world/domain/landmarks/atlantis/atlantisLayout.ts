// ============================================================================
// MODULE: World / Domain / Landmarks / Atlantis / Layout
// DESIGN: Spatial constants, districts, chests, and monuments for Deep-Sea Atlantis (SRP)
// SUMMARY: Defines the coordinate contract for the sunken Greco-Atlantean metropolis
//          centered at (980, 420) deep beneath WATER_LEVEL = 0.0, with its dry
//          domed Colosseum Arena, 4 Cardinal Gateways, Boss Throne, Citadel, and Statues.
// ============================================================================

import type { IWorldChest } from '../../worldTypes';

/**
 * Summary: Central coordinate & geometric constants for Underwater Atlantis & its Surface Wayfinder Dock.
 */
export const RUINED_ATLANTIS_POS = {
  x: 980.0,
  z: 420.0,
  outerRadius: 185.0,
  seabedRadius: 158.0,
  reefInnerRadius: 142.0,
  reefOuterRadius: 174.0,
  outerRingRadius: 72.0,
  lagoonRadius: 140.0,
  innerArenaRadius: 38.0,
  colosseumWallInnerR: 46.8,
  colosseumWallOuterR: 50.6,
  domeBaseRadius: 49.5,
  domeInteriorRadius: 47.4,
  domeBaseY: -16.5,
  domeApexY: -2.2,
  arenaFloorY: -26.0,
  outerRingY: -26.0,
  seabedY: -32.0,
  colosseumRimY: -16.5,
  aqueductDeckY: -17.5,
  gatewayHalfWidth: 5.2,
  gatewayClearTopY: -17.4,
  dockX: 886.0,
  dockZ: 420.0,
  dockY: 2.15,
} as const;

/**
 * Summary: North Arena Sovereign Throne Dais where the Boss sits before engaging the player.
 */
export const ATLANTIS_THRONE_DAIS = {
  localX: 0.0,
  localZ: -28.0,
  x: RUINED_ATLANTIS_POS.x,
  z: RUINED_ATLANTIS_POS.z - 28.0,
  baseY: RUINED_ATLANTIS_POS.arenaFloorY,
  step1TopY: -25.58,
  step1Radius: 7.4,
  topY: -25.15,
  topRadius: 5.2,
  facingYaw: 0.0,
} as const;

/**
 * Summary: Monumental Dead King Skeleton Statue memorial in the Southeast Sunken Plaza (ded_king_skelton.glb).
 */
export const ATLANTIS_DEAD_KING_STATUE_POS = {
  localX: 64.0,
  localZ: 64.0,
  x: RUINED_ATLANTIS_POS.x + 64.0,
  z: RUINED_ATLANTIS_POS.z + 64.0,
  baseY: RUINED_ATLANTIS_POS.arenaFloorY,
  pedestalHeight: 1.5,
  pedestalHalfExtent: 3.6,
  statueScale: 6.2,
  facingYaw: -Math.PI * 0.75,
} as const;

/**
 * Summary: Northeast Acropolis & Colossal Poseidon Statue holding the Great Golden Trident.
 */
export const ATLANTIS_POSEIDON_STATUE_POS = {
  localX: 78.0,
  localZ: -74.0,
  x: RUINED_ATLANTIS_POS.x + 78.0,
  z: RUINED_ATLANTIS_POS.z - 74.0,
  baseY: RUINED_ATLANTIS_POS.arenaFloorY,
  terraceTopY: -24.5,
  pedestalTopY: -15.5,
  facingYaw: -Math.PI * 0.72,
} as const;

/**
 * Summary: Northern Grand Citadel Spire & Vertical Abyssal Energy Conduit behind the Colosseum.
 */
export const ATLANTIS_NORTH_CITADEL_POS = {
  localX: 0.0,
  localZ: -108.0,
  x: RUINED_ATLANTIS_POS.x,
  z: RUINED_ATLANTIS_POS.z - 108.0,
  baseY: RUINED_ATLANTIS_POS.arenaFloorY,
  terraceTopY: -24.5,
  spireTopY: -1.1,
} as const;

/**
 * Summary: Corner District Pavilions surrounding the Colosseum Arena.
 */
export const ATLANTIS_PALACE_DISTRICTS = [
  {
    id: 'nw-palace',
    label: 'North-West Royal Baths',
    localX: -74.0,
    localZ: -72.0,
    x: RUINED_ATLANTIS_POS.x - 74.0,
    z: RUINED_ATLANTIS_POS.z - 72.0,
    radius: 20.0,
    floorY: RUINED_ATLANTIS_POS.arenaFloorY,
  },
  {
    id: 'sw-basilica',
    label: 'South-West Sunken Basilica',
    localX: -74.0,
    localZ: 72.0,
    x: RUINED_ATLANTIS_POS.x - 74.0,
    z: RUINED_ATLANTIS_POS.z + 72.0,
    radius: 20.0,
    floorY: RUINED_ATLANTIS_POS.arenaFloorY,
  },
  {
    id: 'se-memorial',
    label: 'South-East Royal Necropolis',
    localX: 64.0,
    localZ: 64.0,
    x: RUINED_ATLANTIS_POS.x + 64.0,
    z: RUINED_ATLANTIS_POS.z + 64.0,
    radius: 20.0,
    floorY: RUINED_ATLANTIS_POS.arenaFloorY,
  },
  {
    id: 'ne-acropolis',
    label: 'Poseidon Acropolis',
    localX: 78.0,
    localZ: -74.0,
    x: RUINED_ATLANTIS_POS.x + 78.0,
    z: RUINED_ATLANTIS_POS.z - 74.0,
    radius: 22.0,
    floorY: RUINED_ATLANTIS_POS.arenaFloorY,
  },
] as const;

/**
 * Summary: Elevated Coral Reef Cliff Outcrops framing the perimeter basin of Atlantis.
 */
export const ATLANTIS_REEF_PEAKS: ReadonlyArray<{
  readonly localX: number;
  readonly localZ: number;
  readonly radius: number;
  readonly topY: number;
}> = [
  { localX: -124, localZ: 88, radius: 28, topY: -14.5 },
  { localX: -136, localZ: -46, radius: 26, topY: -15.5 },
  { localX: -66, localZ: -134, radius: 29, topY: -14.0 },
  { localX: 68, localZ: -134, radius: 29, topY: -14.2 },
  { localX: 136, localZ: -32, radius: 28, topY: -15.0 },
  { localX: 124, localZ: 96, radius: 30, topY: -14.8 },
  { localX: 14, localZ: 144, radius: 28, topY: -15.5 },
  { localX: -102, localZ: 122, radius: 27, topY: -15.2 },
] as const;

/**
 * Summary: Treasure Chests inside Deep-Sea Atlantis (Sovereign Vault unlocks after defeating Lord Thalassar).
 */
export const ATLANTIS_CHESTS: readonly IWorldChest[] = [
  {
    id: 'chest-atlantis-sovereign-vault',
    name: 'Sovereign Abyssal Vault Chest',
    x: RUINED_ATLANTIS_POS.x,
    y: ATLANTIS_THRONE_DAIS.topY,
    z: RUINED_ATLANTIS_POS.z - 32.0,
    interactRadius: 4.5,
    goldCoins: 500,
    contents: [
      'celestial_jin_sword',
      'imperial_armor',
      'cavern_diamond',
      'dwarven_gold_ingot',
      'sapphire_gem',
      'amethyst_gem',
    ],
    requiresAtlantisBoss: true,
  },
  {
    id: 'chest-atlantis-basilica',
    name: 'Sunken Basilica Relic Chest',
    x: RUINED_ATLANTIS_POS.x - 74.0,
    y: RUINED_ATLANTIS_POS.arenaFloorY,
    z: RUINED_ATLANTIS_POS.z + 72.0,
    interactRadius: 4.5,
    goldCoins: 260,
    contents: ['dragonbone_bow', 'arrow_wind', 'sapphire_gem', 'crystal_gem'],
  },
  {
    id: 'chest-atlantis-poseidon-shrine',
    name: 'Trident Shrine Offering Chest',
    x: ATLANTIS_POSEIDON_STATUE_POS.x - 8.5,
    y: ATLANTIS_POSEIDON_STATUE_POS.terraceTopY,
    z: ATLANTIS_POSEIDON_STATUE_POS.z + 8.5,
    interactRadius: 4.5,
    goldCoins: 220,
    contents: ['dwarven_gold_ingot', 'cavern_diamond', 'amethyst_gem'],
  },
] as const;
