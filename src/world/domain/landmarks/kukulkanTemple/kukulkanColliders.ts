// ============================================================================
// MODULE: World / Domain / Landmarks / Kukulkan Temple / Solid Collision Boxes
// DESIGN: Exact 1:1 axis-aligned & OBB obstacle colliders for Gopura piers,
//         Naga serpent bridge balustrades, Pyramid terrace cores (preserving open
//         Sanctum portal corridors & all 10 walkable staircases!), 4 Corner Prasat
//         towers, Crown Sanctuary corner piers, Jade-King Throne & Altar,
//         Great Pok-ta-Pok Ballcourt sloped walls, Warrior Pavilion pillars & bed,
//         Sacred Cenote waterfall cliff rim, and 3 Jungle Bazaar stalls (SRP)
// SUMMARY: Guarantees players never walk through solid temple walls or pillars
//          while every staircase, bridge, Gopura archway, and Sanctum hall stays clear.
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import type { ISolidBuildingBox } from '../../worldTypes';
import {
  KUKULKAN_BEDS,
  KUKULKAN_MERCHANT_STALLS,
  KUKULKAN_TEMPLE_POS,
} from './kukulkanLayout';
// #endregion

// ======================== CONSTANTS & HELPERS ======================== \\
// #region Constants & Helpers
const K = KUKULKAN_TEMPLE_POS;
// #endregion

// ======================== COLLIDERS ======================== \\
// #region Colliders
export const KUKULKAN_TEMPLE_SOLID_BOXES: readonly ISolidBuildingBox[] = [
  // ============================================================================
  // 1) EAST 3-SPIRE KHMER GOPURA GATEHOUSE & NAGA CAUSEWAY BALUSTRADES
  // ============================================================================
  // Twin Carved Naga Balustrades flanking the East Causeway (z = 875.2 & 884.8)
  {
    id: 'kukulkan-naga-rail-north',
    minX: K.x + K.moatInnerHalf,
    maxX: K.x + K.moatOuterHalf,
    minZ: K.z - K.bridgeHalfW - 0.35,
    maxZ: K.z - K.bridgeHalfW + 0.25,
    minY: K.bridgeDeckY,
    maxY: K.bridgeDeckY + 1.55,
  },
  {
    id: 'kukulkan-naga-rail-south',
    minX: K.x + K.moatInnerHalf,
    maxX: K.x + K.moatOuterHalf,
    minZ: K.z + K.bridgeHalfW - 0.25,
    maxZ: K.z + K.bridgeHalfW + 0.35,
    minY: K.bridgeDeckY,
    maxY: K.bridgeDeckY + 1.55,
  },
  // North & South Bridge Low Balustrades
  {
    id: 'kukulkan-north-bridge-rail-w',
    minX: K.x - K.bridgeHalfW - 0.3,
    maxX: K.x - K.bridgeHalfW + 0.25,
    minZ: K.z - K.moatOuterHalf,
    maxZ: K.z - K.moatInnerHalf,
    minY: K.bridgeDeckY,
    maxY: K.bridgeDeckY + 1.25,
  },
  {
    id: 'kukulkan-north-bridge-rail-e',
    minX: K.x + K.bridgeHalfW - 0.25,
    maxX: K.x + K.bridgeHalfW + 0.3,
    minZ: K.z - K.moatOuterHalf,
    maxZ: K.z - K.moatInnerHalf,
    minY: K.bridgeDeckY,
    maxY: K.bridgeDeckY + 1.25,
  },
  {
    id: 'kukulkan-south-bridge-rail-w',
    minX: K.x - K.bridgeHalfW - 0.3,
    maxX: K.x - K.bridgeHalfW + 0.25,
    minZ: K.z + K.moatInnerHalf,
    maxZ: K.z + K.moatOuterHalf,
    minY: K.bridgeDeckY,
    maxY: K.bridgeDeckY + 1.25,
  },
  {
    id: 'kukulkan-south-bridge-rail-e',
    minX: K.x + K.bridgeHalfW - 0.25,
    maxX: K.x + K.bridgeHalfW + 0.3,
    minZ: K.z + K.moatInnerHalf,
    maxZ: K.z + K.moatOuterHalf,
    minY: K.bridgeDeckY,
    maxY: K.bridgeDeckY + 1.25,
  },
  // East Gopura North & South Flanking Pier Towers (open vaulted archway z in [877.0, 883.0]!)
  {
    id: 'kukulkan-gopura-pier-north',
    minX: K.gopuraMinX,
    maxX: K.gopuraMaxX,
    minZ: K.gopuraMinZ,
    maxZ: K.z - K.gopuraPortalHalfW,
    minY: K.islandDeckY,
    maxY: K.gopuraCeilingY + 5.8,
  },
  {
    id: 'kukulkan-gopura-pier-south',
    minX: K.gopuraMinX,
    maxX: K.gopuraMaxX,
    minZ: K.z + K.gopuraPortalHalfW,
    maxZ: K.gopuraMaxZ,
    minY: K.islandDeckY,
    maxY: K.gopuraCeilingY + 5.8,
  },
  {
    id: 'kukulkan-gopura-arch-lintel',
    minX: K.gopuraMinX,
    maxX: K.gopuraMaxX,
    minZ: K.z - K.gopuraPortalHalfW,
    maxZ: K.z + K.gopuraPortalHalfW,
    minY: K.gopuraCeilingY,
    maxY: K.gopuraCeilingY + 6.4,
  },
  // Twin East Gopura Outer Guardian Statue Pedestals
  {
    id: 'kukulkan-gopura-sentinel-n',
    minX: -512.85,
    maxX: -511.15,
    minZ: 873.35,
    maxZ: 875.05,
    minY: K.islandDeckY,
    maxY: K.islandDeckY + 3.4,
  },
  {
    id: 'kukulkan-gopura-sentinel-s',
    minX: -512.85,
    maxX: -511.15,
    minZ: 884.95,
    maxZ: 886.65,
    minY: K.islandDeckY,
    maxY: K.islandDeckY + 3.4,
  },

  // ============================================================================
  // 2) TIER-1 STEP-PYRAMID CORE WALLS AROUND THE ENTERABLE INNER SANCTUM HALL
  // ============================================================================
  // North Solid Quadrant Block (x in [-591, -529], z in [849, 866], excluding North stairway mouth x in [-562.8, -557.2] at outer plinth)
  {
    id: 'kukulkan-t1-north-wall',
    minX: K.x - K.tier1Half,
    maxX: K.x + K.tier1Half,
    minZ: K.z - K.tier1Half,
    maxZ: K.hallMinZ,
    minY: K.islandDeckY,
    maxY: K.tier1DeckY,
  },
  // South Solid Quadrant Block (x in [-591, -529], z in [894, 911])
  {
    id: 'kukulkan-t1-south-wall',
    minX: K.x - K.tier1Half,
    maxX: K.x + K.tier1Half,
    minZ: K.hallMaxZ,
    maxZ: K.z + K.tier1Half,
    minY: K.islandDeckY,
    maxY: K.tier1DeckY,
  },
  // East Portal Flanking Wall Piers (x in [-542, -529], open portal z in [877, 883]!)
  {
    id: 'kukulkan-t1-east-wall-north',
    minX: K.hallMaxX,
    maxX: K.x + K.tier1Half,
    minZ: K.hallMinZ,
    maxZ: K.z - K.hallPortalHalfW,
    minY: K.islandDeckY,
    maxY: K.tier1DeckY,
  },
  {
    id: 'kukulkan-t1-east-wall-south',
    minX: K.hallMaxX,
    maxX: K.x + K.tier1Half,
    minZ: K.z + K.hallPortalHalfW,
    maxZ: K.hallMaxZ,
    minY: K.islandDeckY,
    maxY: K.tier1DeckY,
  },
  // West Portal Flanking Wall Piers (x in [-591, -578], open portal z in [877, 883]!)
  {
    id: 'kukulkan-t1-west-wall-north',
    minX: K.x - K.tier1Half,
    maxX: K.hallMinX,
    minZ: K.hallMinZ,
    maxZ: K.z - K.hallPortalHalfW,
    minY: K.islandDeckY,
    maxY: K.tier1DeckY,
  },
  {
    id: 'kukulkan-t1-west-wall-south',
    minX: K.x - K.tier1Half,
    maxX: K.hallMinX,
    minZ: K.z + K.hallPortalHalfW,
    maxZ: K.hallMaxZ,
    minY: K.islandDeckY,
    maxY: K.tier1DeckY,
  },
  // Inner Sanctum Ceiling Slab above the East/West portals & main hall (prevents upward clipping while walkable top sits at tier1DeckY)
  {
    id: 'kukulkan-t1-east-portal-lintel',
    minX: K.hallMaxX,
    maxX: K.x + K.tier1Half,
    minZ: K.z - K.hallPortalHalfW,
    maxZ: K.z + K.hallPortalHalfW,
    minY: K.hallCeilingY,
    maxY: K.tier1DeckY,
  },
  {
    id: 'kukulkan-t1-west-portal-lintel',
    minX: K.x - K.tier1Half,
    maxX: K.hallMinX,
    minZ: K.z - K.hallPortalHalfW,
    maxZ: K.z + K.hallPortalHalfW,
    minY: K.hallCeilingY,
    maxY: K.tier1DeckY,
  },

  // ============================================================================
  // 3) INNER SANCTUM COLONNADE PILLARS, JADE-KING THRONE & BED
  // ============================================================================
  ...[-566.5, -558.0, -549.5].flatMap((px) =>
    [872.0, 888.0].map((pz) => ({
      id: `kukulkan-hall-pillar-${Math.round(-px)}-${pz}`,
      minX: px - 0.65,
      maxX: px + 0.65,
      minZ: pz - 0.65,
      maxZ: pz + 0.65,
      minY: K.hallFloorY,
      maxY: K.hallCeilingY,
    }))
  ),
  // Jade-King Obsidian Throne Plinth (reused ded_king_skelton.glb)
  {
    id: 'kukulkan-king-throne',
    minX: K.kingStatueX - 1.5,
    maxX: K.kingStatueX + 1.4,
    minZ: K.kingStatueZ - 1.65,
    maxZ: K.kingStatueZ + 1.65,
    minY: K.daisY,
    maxY: K.daisY + 4.0,
  },
  // High Priest's Sanctum Bed
  {
    id: 'kukulkan-priest-bed-box',
    minX: KUKULKAN_BEDS[0].x - 1.15,
    maxX: KUKULKAN_BEDS[0].x + 1.15,
    minZ: KUKULKAN_BEDS[0].z - 0.8,
    maxZ: KUKULKAN_BEDS[0].z + 0.8,
    minY: K.hallFloorY,
    maxY: K.hallFloorY + 1.15,
  },

  // ============================================================================
  // 4) TIER 2 & TIER 3 SOLID PYRAMID TERRACE CORES + 4 CORNER PRASAT TOWERS
  // ============================================================================
  {
    id: 'kukulkan-tier2-core',
    minX: K.x - K.tier2Half,
    maxX: K.x + K.tier2Half,
    minZ: K.z - K.tier2Half,
    maxZ: K.z + K.tier2Half,
    minY: K.tier1DeckY,
    maxY: K.tier2DeckY,
  },
  // 4 Corner Lotus-Bud Prasat Towers on Tier 2
  ...[-1, 1].flatMap((sx) =>
    [-1, 1].map((sz) => ({
      id: `kukulkan-corner-prasat-${sx < 0 ? 'w' : 'e'}${sz < 0 ? 'n' : 's'}`,
      minX: K.x + sx * K.cornerTowerOffset - K.cornerTowerHalf,
      maxX: K.x + sx * K.cornerTowerOffset + K.cornerTowerHalf,
      minZ: K.z + sz * K.cornerTowerOffset - K.cornerTowerHalf,
      maxZ: K.z + sz * K.cornerTowerOffset + K.cornerTowerHalf,
      minY: K.tier2DeckY,
      maxY: K.cornerTowerTopY,
    }))
  ),
  {
    id: 'kukulkan-tier3-core',
    minX: K.x - K.tier3Half,
    maxX: K.x + K.tier3Half,
    minZ: K.z - K.tier3Half,
    maxZ: K.z + K.tier3Half,
    minY: K.tier2DeckY,
    maxY: K.tier3DeckY,
  },
  // Summit Crown Sanctuary: 4 thick corner L-piers (open on all 4 cardinal doorways!)
  ...[-1, 1].flatMap((sx) =>
    [-1, 1].map((sz) => ({
      id: `kukulkan-summit-pier-${sx < 0 ? 'w' : 'e'}${sz < 0 ? 'n' : 's'}`,
      minX: K.x + sx * (K.sanctumWallHalf - 1.55) - 1.55,
      maxX: K.x + sx * (K.sanctumWallHalf - 1.55) + 1.55,
      minZ: K.z + sz * (K.sanctumWallHalf - 1.55) - 1.55,
      maxZ: K.z + sz * (K.sanctumWallHalf - 1.55) + 1.55,
      minY: K.tier3DeckY,
      maxY: K.summitCeilingY,
    }))
  ),

  // ============================================================================
  // 5) STAIRCASE SERPENT BALUSTRADES (TIER 1 & TIER 2 & TIER 3)
  // ============================================================================
  // North & South Tier-1 Serpent Side Balustrades
  ...[-1, 1].flatMap((sz) =>
    [-1, 1].map((sx) => ({
      id: `kukulkan-t1-stair-rail-${sz < 0 ? 'n' : 's'}-${sx < 0 ? 'w' : 'e'}`,
      minX: K.x + sx * (K.tier1NorthSouthStairHalfW + 0.35) - 0.35,
      maxX: K.x + sx * (K.tier1NorthSouthStairHalfW + 0.35) + 0.35,
      minZ: K.z + sz * (sz < 0 ? K.tier1StairFootOffset : K.tier1StairTopOffset) - (sz < 0 ? 0.3 : 0.0),
      maxZ: K.z + sz * (sz < 0 ? K.tier1StairTopOffset : K.tier1StairFootOffset) + (sz > 0 ? 0.3 : 0.0),
      minY: K.islandDeckY,
      maxY: K.tier1DeckY + 0.9,
    }))
  ),
  // East Twin Flanking Staircase Balustrades
  ...[
    { tag: 'n1', z: K.eastFlankStairNorthMinZ - 0.3 },
    { tag: 'n2', z: K.eastFlankStairNorthMaxZ + 0.3 },
    { tag: 's1', z: K.eastFlankStairSouthMinZ - 0.3 },
    { tag: 's2', z: K.eastFlankStairSouthMaxZ + 0.3 },
  ].map((b) => ({
    id: `kukulkan-t1-east-stair-rail-${b.tag}`,
    minX: K.x + K.tier1StairTopOffset,
    maxX: K.x + K.tier1StairFootOffset + 0.4,
    minZ: b.z - 0.3,
    maxZ: b.z + 0.3,
    minY: K.islandDeckY,
    maxY: K.tier1DeckY + 0.85,
  })),

  // ============================================================================
  // 6) NORTH COURTYARD — GREAT POK-TA-POK BALLCOURT & JAGUAR WARRIOR PAVILION
  // ============================================================================
  // Ballcourt West & East Sloped Temple Spectator Walls
  {
    id: 'kukulkan-ballcourt-wall-west',
    minX: K.ballcourtFieldMinX - K.ballcourtWallThickX,
    maxX: K.ballcourtFieldMinX,
    minZ: K.ballcourtFieldMinZ,
    maxZ: K.ballcourtFieldMaxZ,
    minY: K.plazaDeckY,
    maxY: K.plazaDeckY + K.ballcourtWallHeight,
  },
  {
    id: 'kukulkan-ballcourt-wall-east',
    minX: K.ballcourtFieldMaxX,
    maxX: K.ballcourtFieldMaxX + K.ballcourtWallThickX,
    minZ: K.ballcourtFieldMinZ,
    maxZ: K.ballcourtFieldMaxZ,
    minY: K.plazaDeckY,
    maxY: K.plazaDeckY + K.ballcourtWallHeight,
  },
  // Jaguar Warrior Rest Pavilion Pillars & Bed
  ...[-4.6, 4.6].flatMap((px) =>
    [-4.8, 4.8].map((pz) => ({
      id: `kukulkan-warrior-pav-col-${px < 0 ? 'w' : 'e'}${pz < 0 ? 'n' : 's'}`,
      minX: K.warriorPavilionX + px - 0.38,
      maxX: K.warriorPavilionX + px + 0.38,
      minZ: K.warriorPavilionZ + pz - 0.38,
      maxZ: K.warriorPavilionZ + pz + 0.38,
      minY: K.islandDeckY,
      maxY: K.islandDeckY + 4.2,
    }))
  ),
  {
    id: 'kukulkan-warrior-bed-box',
    minX: KUKULKAN_BEDS[1].x - 1.15,
    maxX: KUKULKAN_BEDS[1].x + 1.15,
    minZ: KUKULKAN_BEDS[1].z - 0.8,
    maxZ: KUKULKAN_BEDS[1].z + 0.8,
    minY: K.islandDeckY,
    maxY: K.islandDeckY + 1.15,
  },

  // ============================================================================
  // 7) SOUTH SACRED CENOTE CLIFF ROCKS & SENTINEL STATUE PEDESTALS
  // ============================================================================
  {
    id: 'kukulkan-cenote-sentinel-west',
    minX: K.cenoteX - 16.3,
    maxX: K.cenoteX - 14.5,
    minZ: K.cenoteZ - 4.9,
    maxZ: K.cenoteZ - 3.1,
    minY: K.plazaDeckY,
    maxY: K.plazaDeckY + 3.4,
  },
  {
    id: 'kukulkan-cenote-sentinel-east',
    minX: K.cenoteX + 14.5,
    maxX: K.cenoteX + 16.3,
    minZ: K.cenoteZ - 4.9,
    maxZ: K.cenoteZ - 3.1,
    minY: K.plazaDeckY,
    maxY: K.plazaDeckY + 3.4,
  },
  {
    id: 'kukulkan-cenote-waterfall-cliff',
    minX: K.cenoteX - 14.0,
    maxX: K.cenoteX + 14.0,
    minZ: K.waterfallCliffZ - 1.0,
    maxZ: K.waterfallCliffZ + 8.5,
    minY: K.cenoteBedY,
    maxY: K.plazaDeckY + 22.0,
  },

  // ============================================================================
  // 8) 3 JUNGLE BAZAAR MERCHANT STALL COUNTERS
  // ============================================================================
  ...KUKULKAN_MERCHANT_STALLS.map((stall) => ({
    id: `counter-${stall.id}`,
    minX: stall.x - 1.98,
    maxX: stall.x + 1.98,
    minZ: stall.z + (stall.facingYaw === 0 ? 0.08 : -1.04),
    maxZ: stall.z + (stall.facingYaw === 0 ? 1.04 : -0.08),
    minY: stall.y,
    maxY: stall.y + 1.28,
  })),
] as const;
// #endregion
