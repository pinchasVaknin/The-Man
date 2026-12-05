// ============================================================================
// MODULE: World / Domain / Landmarks / Aurelian Abbey / Colliders
// DESIGN: Solid architectural wall, pillar, balustrade, archery target & gate colliders (SRP)
// SUMMARY: Declares every solid horizontal collider AABB for Porte du Levant gatehouse,
//          Sea-Viaduct parapets, Sea-Gate towers, Outer Curtain Ramparts, Coastal Scriptorium,
//          Grand Degre balustrades, Hanging Cloister Well, High Abbey Nave, Vault Gate,
//          Bell-Spire Tower, and Sea-Wall Archery targets. Registered in COLLIDABLE_WORLD_ENTITY_REGISTRY.
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import type { ISolidBuildingBox } from '../../worldTypes';
import { ARCHERY_TARGET_DIMENSIONS } from '../fortressLandmarks';
import { ABBEY_ARCHERY_TARGETS, AURELIAN_ABBEY_POS } from './aurelianAbbeyLayout';
// #endregion

// ======================== CONSTANT COLLIDER DIMENSIONS ======================== \\
// #region Collider Dimensions
const P = AURELIAN_ABBEY_POS;

/** Dynamic Tide-Vault Rune Gate inside Abbey Nave Apse; opens when Carillons match [2, 1, 3]. */
export const ABBEY_VAULT_GATE_BOX: ISolidBuildingBox = {
  id: 'abbey-vault-rune-gate',
  minX: P.vaultGateX - 0.45,
  maxX: P.vaultGateX + 0.45,
  minZ: -542.4,
  maxZ: -537.6,
  minY: P.naveFloorY,
  maxY: P.naveFloorY + 4.8,
};

export const AURELIAN_ABBEY_SOLID_BOXES: readonly ISolidBuildingBox[] = [
  // 1. Mainland Cliff Threshold Twin Gate Towers (Porte du Levant at x=257, z=-540; center gap 6.4m)
  {
    id: 'abbey-cliff-gate-north',
    minX: 254.0,
    maxX: 260.0,
    minZ: -549.2,
    maxZ: -543.4,
    minY: P.approachY,
    maxY: P.approachY + 9.2,
  },
  {
    id: 'abbey-cliff-gate-south',
    minX: 254.0,
    maxX: 260.0,
    minZ: -536.6,
    maxZ: -530.8,
    minY: P.approachY,
    maxY: P.approachY + 9.2,
  },

  // 2. 5-Arch Coastal Sea-Viaduct Side Parapets (x: 260..308, bridge spans 24m->14m)
  {
    id: 'abbey-viaduct-rail-north',
    minX: P.bridgeStartX,
    maxX: P.bridgeEndX,
    minZ: P.z - P.bridgeHalfW - 0.55,
    maxZ: P.z - P.bridgeHalfW,
    minY: P.courtyardY,
    maxY: P.approachY + 2.6,
  },
  {
    id: 'abbey-viaduct-rail-south',
    minX: P.bridgeStartX,
    maxX: P.bridgeEndX,
    minZ: P.z + P.bridgeHalfW,
    maxZ: P.z + P.bridgeHalfW + 0.55,
    minY: P.courtyardY,
    maxY: P.approachY + 2.6,
  },

  // 3. Island Sea-Gate Twin Bastions (x=307..310.4, leaves 5.6m center gate for abbey-seagate-door)
  {
    id: 'abbey-seagate-tower-north',
    minX: 306.8,
    maxX: 310.4,
    minZ: -548.2,
    maxZ: -542.8,
    minY: P.courtyardY,
    maxY: P.courtyardY + 8.5,
  },
  {
    id: 'abbey-seagate-tower-south',
    minX: 306.8,
    maxX: 310.4,
    minZ: -537.2,
    maxZ: -531.0,
    minY: P.courtyardY,
    maxY: P.courtyardY + 8.5,
  },

  // 4. Outer Curtain Perimeter Walls (y=14m courtyard -> y=19.6m parapet)
  {
    id: 'abbey-west-wall-north',
    minX: 307.2,
    maxX: 308.6,
    minZ: -568.5,
    maxZ: -549.0,
    minY: P.courtyardY,
    maxY: P.rampartY + 1.35,
  },
  {
    id: 'abbey-west-wall-south',
    minX: 307.2,
    maxX: 308.6,
    minZ: -531.0,
    maxZ: -527.5,
    minY: P.courtyardY,
    maxY: P.courtyardY + 1.4,
  },
  {
    id: 'abbey-north-curtain-wall',
    minX: 307.5,
    maxX: 368.5,
    minZ: -569.2,
    maxZ: -568.0,
    minY: P.courtyardY,
    maxY: P.rampartY + 1.35,
  },
  {
    id: 'abbey-south-balcony-wall',
    minX: 308.0,
    maxX: 346.0,
    minZ: -528.4,
    maxZ: -527.5,
    minY: P.courtyardY,
    maxY: P.courtyardY + 1.25,
  },

  // 5. Enterable Coastal Scriptorium & Pilgrim Refectory Walls (x=316..338, z=-563..-550; door at x=327, z=-550)
  {
    id: 'abbey-scriptorium-wall-north',
    minX: P.scriptoriumMinX,
    maxX: P.scriptoriumMaxX,
    minZ: P.scriptoriumMinZ - 0.55,
    maxZ: P.scriptoriumMinZ + 0.35,
    minY: P.scriptoriumFloorY,
    maxY: P.scriptoriumRoofY,
  },
  {
    id: 'abbey-scriptorium-wall-west',
    minX: P.scriptoriumMinX - 0.45,
    maxX: P.scriptoriumMinX + 0.45,
    minZ: P.scriptoriumMinZ,
    maxZ: P.scriptoriumMaxZ,
    minY: P.scriptoriumFloorY,
    maxY: P.scriptoriumRoofY,
  },
  {
    id: 'abbey-scriptorium-wall-east',
    minX: P.scriptoriumMaxX - 0.45,
    maxX: P.scriptoriumMaxX + 0.45,
    minZ: P.scriptoriumMinZ,
    maxZ: P.scriptoriumMaxZ,
    minY: P.scriptoriumFloorY,
    maxY: P.scriptoriumRoofY,
  },
  {
    id: 'abbey-scriptorium-wall-south-west',
    minX: P.scriptoriumMinX,
    maxX: 325.4,
    minZ: P.scriptoriumMaxZ - 0.45,
    maxZ: P.scriptoriumMaxZ + 0.45,
    minY: P.scriptoriumFloorY,
    maxY: P.scriptoriumRoofY,
  },
  {
    id: 'abbey-scriptorium-wall-south-east',
    minX: 328.6,
    maxX: P.scriptoriumMaxX,
    minZ: P.scriptoriumMaxZ - 0.45,
    maxZ: P.scriptoriumMaxZ + 0.45,
    minY: P.scriptoriumFloorY,
    maxY: P.scriptoriumRoofY,
  },
  {
    id: 'abbey-scriptorium-bed-frame',
    minX: 317.8,
    maxX: 320.2,
    minZ: -561.0,
    maxZ: -559.2,
    minY: P.scriptoriumFloorY,
    maxY: P.scriptoriumFloorY + 0.75,
  },
  {
    id: 'abbey-scriptorium-chest-box',
    minX: 334.4,
    maxX: 336.0,
    minZ: -560.9,
    maxZ: -559.5,
    minY: P.scriptoriumFloorY,
    maxY: P.scriptoriumFloorY + 0.85,
  },

  // 6. Grand Degre Stair Side Balustrades (x=330..346, leaves z=-544.5..-535.5 clear!)
  {
    id: 'abbey-grand-degre-rail-north',
    minX: P.grandDegreMinX,
    maxX: P.grandDegreMaxX,
    minZ: P.grandDegreMinZ - 0.65,
    maxZ: P.grandDegreMinZ,
    minY: P.courtyardY,
    maxY: P.cloisterY + 1.25,
  },
  {
    id: 'abbey-grand-degre-rail-south',
    minX: P.grandDegreMinX,
    maxX: P.grandDegreMaxX,
    minZ: P.grandDegreMaxZ,
    maxZ: P.grandDegreMaxZ + 0.65,
    minY: P.courtyardY,
    maxY: P.cloisterY + 1.25,
  },

  // 7. Upper Cloister Rim Parapets & Central Wellspring (y=22m)
  {
    id: 'abbey-cloister-west-parapet-north',
    minX: P.cloisterMinX - 0.55,
    maxX: P.cloisterMinX + 0.25,
    minZ: P.cloisterMinZ,
    maxZ: P.grandDegreMinZ,
    minY: P.cloisterY,
    maxY: P.cloisterY + 1.25,
  },
  {
    id: 'abbey-cloister-west-parapet-south',
    minX: P.cloisterMinX - 0.55,
    maxX: P.cloisterMinX + 0.25,
    minZ: P.grandDegreMaxZ,
    maxZ: P.cloisterMaxZ,
    minY: P.cloisterY,
    maxY: P.cloisterY + 1.25,
  },
  {
    id: 'abbey-cloister-north-parapet',
    minX: P.cloisterMinX,
    maxX: P.cloisterMaxX,
    minZ: P.cloisterMinZ - 0.55,
    maxZ: P.cloisterMinZ + 0.25,
    minY: P.cloisterY,
    maxY: P.cloisterY + 1.25,
  },
  {
    id: 'abbey-cloister-south-parapet',
    minX: P.cloisterMinX,
    maxX: P.cloisterMaxX,
    minZ: P.cloisterMaxZ - 0.25,
    maxZ: P.cloisterMaxZ + 0.55,
    minY: P.cloisterY,
    maxY: P.cloisterY + 1.25,
  },
  {
    id: 'abbey-cloister-well-rim',
    minX: P.cloisterWellX - 2.0,
    maxX: P.cloisterWellX + 2.0,
    minZ: P.cloisterWellZ - 2.0,
    maxZ: P.cloisterWellZ + 2.0,
    minY: P.cloisterY,
    maxY: P.cloisterY + 1.05,
  },

  // 8. Enterable High Abbey Nave & Tide-Vault Walls (x=370..394, z=-554..-526)
  {
    id: 'abbey-nave-wall-west-north',
    minX: P.naveMinX - 0.55,
    maxX: P.naveMinX + 0.55,
    minZ: P.naveMinZ,
    maxZ: -542.2,
    minY: P.naveFloorY,
    maxY: P.naveRoofY,
  },
  {
    id: 'abbey-nave-wall-west-south',
    minX: P.naveMinX - 0.55,
    maxX: P.naveMinX + 0.55,
    minZ: -537.8,
    maxZ: P.naveMaxZ,
    minY: P.naveFloorY,
    maxY: P.naveRoofY,
  },
  {
    id: 'abbey-nave-wall-north',
    minX: P.naveMinX,
    maxX: P.naveMaxX,
    minZ: P.naveMinZ - 0.65,
    maxZ: P.naveMinZ + 0.45,
    minY: P.naveFloorY,
    maxY: P.naveRoofY,
  },
  {
    id: 'abbey-nave-wall-south',
    minX: P.naveMinX,
    maxX: P.naveMaxX,
    minZ: P.naveMaxZ - 0.45,
    maxZ: P.naveMaxZ + 0.65,
    minY: P.naveFloorY,
    maxY: P.naveRoofY,
  },
  {
    id: 'abbey-nave-wall-east-apse',
    minX: P.naveMaxX - 0.65,
    maxX: P.naveMaxX + 0.65,
    minZ: P.naveMinZ,
    maxZ: P.naveMaxZ,
    minY: P.naveFloorY,
    maxY: P.naveRoofY,
  },
  // Vault Alcove Flanking Screen Walls (frame the 4.8m central Tide-Vault Rune Gate at x=384.5)
  {
    id: 'abbey-vault-screen-north',
    minX: P.vaultGateX - 0.5,
    maxX: P.vaultGateX + 0.5,
    minZ: P.naveMinZ,
    maxZ: -542.4,
    minY: P.naveFloorY,
    maxY: P.naveRoofY,
  },
  {
    id: 'abbey-vault-screen-south',
    minX: P.vaultGateX - 0.5,
    maxX: P.vaultGateX + 0.5,
    minZ: -537.6,
    maxZ: P.naveMaxZ,
    minY: P.naveFloorY,
    maxY: P.naveRoofY,
  },
  {
    id: 'abbey-vault-chest-box',
    minX: 388.8,
    maxX: 390.2,
    minZ: -540.7,
    maxZ: -539.3,
    minY: P.naveFloorY,
    maxY: P.naveFloorY + 0.9,
  },

  // 9. Bell-Spire Summit Deck Parapets (center 362.5, -554, y=33.4m, north spyglass bay + west/east/south rails with ladder gap)
  {
    id: 'abbey-spire-pillar-shaft',
    minX: 361.0,
    maxX: 364.0,
    minZ: -556.0,
    maxZ: -552.0,
    minY: P.cloisterY,
    maxY: P.bellSpireDeckY - 0.2,
  },
  {
    id: 'abbey-spire-rail-west',
    minX: P.bellSpireX - P.bellSpireRadius - 0.15,
    maxX: P.bellSpireX - P.bellSpireRadius + 0.65,
    minZ: P.bellSpireZ - 4.4,
    maxZ: P.bellSpireZ + 4.4,
    minY: P.bellSpireDeckY,
    maxY: P.bellSpireDeckY + 1.05,
  },
  {
    id: 'abbey-spire-rail-east',
    minX: P.bellSpireX + P.bellSpireRadius - 0.65,
    maxX: P.bellSpireX + P.bellSpireRadius + 0.15,
    minZ: P.bellSpireZ - 4.4,
    maxZ: P.bellSpireZ + 4.4,
    minY: P.bellSpireDeckY,
    maxY: P.bellSpireDeckY + 1.05,
  },
  {
    id: 'abbey-spire-rail-north',
    minX: P.bellSpireX - 4.4,
    maxX: P.bellSpireX + 4.4,
    minZ: P.bellSpireZ - P.bellSpireRadius - 0.15,
    maxZ: P.bellSpireZ - P.bellSpireRadius + 0.65,
    minY: P.bellSpireDeckY,
    maxY: P.bellSpireDeckY + 1.05,
  },

  // 10. Lower Nymphaeum Retaining Cliff Wall (z=-526.8..-526.0, supports y=14m courtyard edge above Nymphaeum)
  {
    id: 'abbey-nymphaeum-back-wall',
    minX: P.nymphaeumMinX,
    maxX: P.nymphaeumMaxX,
    minZ: P.nymphaeumMinZ - 1.2,
    maxZ: P.nymphaeumMinZ,
    minY: P.nymphaeumY,
    maxY: P.courtyardY,
  },
  {
    id: 'abbey-nymphaeum-east-cliff',
    minX: P.nymphaeumMaxX,
    maxX: P.nymphaeumMaxX + 2.0,
    minZ: P.nymphaeumMinZ,
    maxZ: P.nymphaeumMaxZ,
    minY: P.nymphaeumY,
    maxY: P.courtyardY,
  },
  {
    id: 'abbey-nymphaeum-chest-box',
    minX: 338.5,
    maxX: 339.9,
    minZ: -507.9,
    maxZ: -506.5,
    minY: P.nymphaeumY,
    maxY: P.nymphaeumY + 0.85,
  },

  // 11. Reused Archery target.glb Easel Targets on Courtyard Archery Promenade
  ...ABBEY_ARCHERY_TARGETS.map((tgt) => ({
    id: `${tgt.id}-box`,
    minX: tgt.x - ARCHERY_TARGET_DIMENSIONS.standHalfWidthX,
    maxX: tgt.x + ARCHERY_TARGET_DIMENSIONS.standHalfWidthX,
    minZ: tgt.z - ARCHERY_TARGET_DIMENSIONS.standHalfDepthZ,
    maxZ: tgt.z + ARCHERY_TARGET_DIMENSIONS.standHalfDepthZ,
    minY: P.courtyardY,
    maxY: P.courtyardY + ARCHERY_TARGET_DIMENSIONS.totalHeight,
  })),
] as const;
// #endregion
