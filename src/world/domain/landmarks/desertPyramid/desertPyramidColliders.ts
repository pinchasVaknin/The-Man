// ============================================================================
// MODULE: World / Domain / Landmarks / Desert Pyramid / Colliders
// DESIGN: 1:1 axis-aligned solid collision hulls for the 72m Grand Pyramid,
//         East Entrance Pylon, Interior Hypostyle Columns, Royal Throne Dais,
//         Grand Gallery Ramp & Balcony Balustrades, Twin Granite Obelisks,
//         Great Sphinx, Palm Oasis Basin, and 4 Caravan Merchant Stalls (SRP)
// SUMMARY: Blocks walking through solid masonry while keeping the 7.2m Portal,
//          interior wings, Sacred Canal bridge, Grand Gallery ramps, and bazaar
//          avenue unobstructed.
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import type { ISolidBuildingBox } from '../../worldTypes';
import {
  DESERT_PYRAMID_MERCHANT_STALLS,
  DESERT_PYRAMID_SANCTUARY_POS,
} from './desertPyramidLayout';
// #endregion

// ======================== CONSTANTS & HELPERS ======================== \\
// #region Constants & Helpers
const P = DESERT_PYRAMID_SANCTUARY_POS;
// #endregion

// ======================== SOLID COLLISION BOXES ======================== \\
// #region Solid Collision Boxes
export const DESERT_PYRAMID_SOLID_BOXES: readonly ISolidBuildingBox[] = [
  // 1) Pyramid Exterior Solid Masonry Shell Surrounding the 38m x 38m Hollow Interior
  {
    id: 'desert-pyramid-shell-west',
    minX: P.x - P.halfBase,
    maxX: P.hallMinX,
    minZ: P.z - P.halfBase,
    maxZ: P.z + P.halfBase,
    minY: P.baseY,
    maxY: P.hallCeilingY + 2.5,
  },
  {
    id: 'desert-pyramid-shell-north',
    minX: P.hallMinX,
    maxX: P.x + P.halfBase,
    minZ: P.z - P.halfBase,
    maxZ: P.hallMinZ,
    minY: P.baseY,
    maxY: P.hallCeilingY + 2.5,
  },
  {
    id: 'desert-pyramid-shell-south',
    minX: P.hallMinX,
    maxX: P.x + P.halfBase,
    minZ: P.hallMaxZ,
    maxZ: P.z + P.halfBase,
    minY: P.baseY,
    maxY: P.hallCeilingY + 2.5,
  },
  // East Entrance Pylon Flank Towers (leaving central z = 291.4..298.6 portal open, plus full Balcony x = -464..-455.2 clear!)
  {
    id: 'desert-pyramid-shell-east-north',
    minX: P.balconyMaxX,
    maxX: P.pylonFrontX,
    minZ: P.hallMinZ,
    maxZ: P.z - P.portalHalfWidthZ,
    minY: P.baseY,
    maxY: P.hallCeilingY + 2.5,
  },
  {
    id: 'desert-pyramid-shell-east-south',
    minX: P.balconyMaxX,
    maxX: P.pylonFrontX,
    minZ: P.z + P.portalHalfWidthZ,
    maxZ: P.hallMaxZ,
    minY: P.baseY,
    maxY: P.hallCeilingY + 2.5,
  },
  // East Pylon Lintel Wall above ground corridor (y = 9.45..15.5) blocking walking straight out East from the Upper Loggia
  {
    id: 'desert-pyramid-east-loggia-rail',
    minX: P.balconyMaxX - 0.3,
    maxX: P.pylonFrontX,
    minZ: P.z - P.portalHalfWidthZ,
    maxZ: P.z + P.portalHalfWidthZ,
    minY: P.portalCeilingY,
    maxY: P.hallCeilingY + 2.5,
  },

  // 2) Interior Hypostyle Hall Lotus Columns (radius ~0.68m square core, keeping ramps, canal, bridge & aisles open)
  ...[
    [-462.5, 285.5],
    [-462.5, 304.5],
    [-471.0, 285.5],
    [-471.0, 304.5],
    [-480.0, 285.5],
    [-480.0, 304.5],
    [-486.0, 283.5],
    [-486.0, 306.5],
  ].map(([cx, cz], idx) => ({
    id: `desert-pyramid-hall-column-${idx + 1}`,
    minX: cx - 0.68,
    maxX: cx + 0.68,
    minZ: cz - 0.68,
    maxZ: cz + 0.68,
    minY: P.hallFloorY,
    maxY: P.hallCeilingY,
  })),

  // 3) West Royal Pharaoh's Sanctuary Throne Plinth, Royal Sarcophagus & Guardian Pillars
  {
    id: 'desert-pyramid-pharaoh-throne',
    minX: P.throneX - 1.65,
    maxX: P.throneX + 1.65,
    minZ: P.throneZ - 1.85,
    maxZ: P.throneZ + 1.85,
    minY: P.daisY,
    maxY: P.daisY + 4.4,
  },
  {
    id: 'desert-pyramid-royal-sarcophagus',
    minX: -489.2,
    maxX: -486.2,
    minZ: 288.2,
    maxZ: 290.1,
    minY: P.daisY,
    maxY: P.daisY + 1.35,
  },
  {
    id: 'desert-pyramid-banquet-table',
    minX: -487.8,
    maxX: -484.2,
    minZ: 281.4,
    maxZ: 282.8,
    minY: P.hallFloorY,
    maxY: P.hallFloorY + 1.05,
  },

  // 4) Central Arched Canal Bridge Parapet Curbs (x = -478.0 & -472.0, keeps players on bridge)
  {
    id: 'desert-pyramid-bridge-rail-west',
    minX: P.bridgeMinX - 0.25,
    maxX: P.bridgeMinX + 0.25,
    minZ: P.bridgeMinZ,
    maxZ: P.bridgeMaxZ,
    minY: P.hallFloorY,
    maxY: P.bridgeDeckY + 0.95,
  },
  {
    id: 'desert-pyramid-bridge-rail-east',
    minX: P.bridgeMaxX - 0.25,
    maxX: P.bridgeMaxX + 0.25,
    minZ: P.bridgeMinZ,
    maxZ: P.bridgeMaxZ,
    minY: P.hallFloorY,
    maxY: P.bridgeDeckY + 0.95,
  },

  // 5) Upper East Sanctuary Balcony Safety Balustrade (leaves both North & South Grand Gallery ramp heads open!)
  {
    id: 'desert-pyramid-balcony-west-rail',
    minX: P.balconyMinX - 0.25,
    maxX: P.balconyMinX + 0.35,
    minZ: P.galleryNorthRampMaxZ + 0.4,
    maxZ: P.gallerySouthRampMinZ - 0.4,
    minY: P.balconyY - 0.1,
    maxY: P.balconyY + 1.05,
  },

  // 6) Exterior Twin Granite Obelisks & Pylon Guardian Warrior-Monk Statues
  {
    id: 'desert-pyramid-obelisk-north',
    minX: P.obeliskX - 1.45,
    maxX: P.obeliskX + 1.45,
    minZ: P.z - P.obeliskOffsetZ - 1.45,
    maxZ: P.z - P.obeliskOffsetZ + 1.45,
    minY: P.baseY,
    maxY: P.baseY + 16.5,
  },
  {
    id: 'desert-pyramid-obelisk-south',
    minX: P.obeliskX - 1.45,
    maxX: P.obeliskX + 1.45,
    minZ: P.z + P.obeliskOffsetZ - 1.45,
    maxZ: P.z + P.obeliskOffsetZ + 1.45,
    minY: P.baseY,
    maxY: P.baseY + 16.5,
  },
  {
    id: 'desert-pyramid-guardian-north',
    minX: -439.8,
    maxX: -438.0,
    minZ: P.z - 5.9,
    maxZ: P.z - 4.1,
    minY: P.baseY,
    maxY: P.baseY + 5.2,
  },
  {
    id: 'desert-pyramid-guardian-south',
    minX: -439.8,
    maxX: -438.0,
    minZ: P.z + 4.1,
    maxZ: P.z + 5.9,
    minY: P.baseY,
    maxY: P.baseY + 5.2,
  },

  // 7) Great Sculpted Sphinx Monument & Palm Oasis Basin
  {
    id: 'desert-pyramid-sphinx',
    minX: P.sphinxX - 6.6,
    maxX: P.sphinxX + 6.6,
    minZ: P.sphinxZ - 3.0,
    maxZ: P.sphinxZ + 3.0,
    minY: P.baseY,
    maxY: P.baseY + 8.4,
  },
  {
    id: 'desert-pyramid-palm-oasis-basin',
    minX: P.palmOasisX - 2.6,
    maxX: P.palmOasisX + 2.6,
    minZ: P.palmOasisZ - 2.6,
    maxZ: P.palmOasisZ + 2.6,
    minY: P.baseY,
    maxY: P.baseY + 1.15,
  },

  // 8) 4 Specialized Caravan Bazaar Merchant Stall Counters (oriented facing the central Processional Avenue)
  ...DESERT_PYRAMID_MERCHANT_STALLS.map((stall) => ({
    id: `counter-${stall.id}`,
    minX: stall.x - 2.15,
    maxX: stall.x + 2.15,
    minZ: stall.z - 1.55,
    maxZ: stall.z + 1.55,
    minY: stall.y,
    maxY: stall.y + 3.4,
    yaw: stall.facingYaw,
  })),
] as const;
// #endregion
