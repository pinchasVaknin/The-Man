// ============================================================================
// MODULE: World / Domain / Landmarks / Qasr Al-Miraj / Colliders
// DESIGN: Solid architectural wall, pillar, balustrade, archery target & gate colliders (SRP)
// SUMMARY: Declares every solid horizontal collider AABB for Southern Estuary Bridge parapets,
//          Sunset Forecourt pylons, 4-Arch Sea-Aqueduct parapets, Porte Al-Miraj gate towers,
//          Courtyard perimeter walls & Central Pavilion Fountain spire, Diwan Library,
//          Paradeisos stair/balustrades & East Quay chest, Rose-Canyon Treasury wings,
//          Interior Hypostyle columns, Vault Apse Gate & Crown Coffer, Minaret shaft &
//          summit railings (with open south ladder hatch), and Colonnade Archery targets.
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import type { ISolidBuildingBox } from '../../worldTypes';
import { ARCHERY_TARGET_DIMENSIONS } from '../fortressLandmarks';
import { MIRAJ_ARCHERY_TARGETS, QASR_MIRAJ_POS } from './qasrMirajLayout';
// #endregion

// ======================== CONSTANT COLLIDER DIMENSIONS ======================== \\
// #region Collider Dimensions
const P = QASR_MIRAJ_POS;

/** Dynamic Brass-Lapis Vault Gate inside Treasury Apse; sinks when Astrolabes match [3, 1, 2]. */
export const MIRAJ_VAULT_GATE_BOX: ISolidBuildingBox = {
  id: 'miraj-vault-rune-gate',
  minX: P.vaultGateX - 0.45,
  maxX: P.vaultGateX + 0.45,
  minZ: 817.4,
  maxZ: 822.6,
  minY: P.treasuryFloorY,
  maxY: P.treasuryFloorY + 4.8,
};

export const QASR_MIRAJ_SOLID_BOXES: readonly ISolidBuildingBox[] = [
  // 1. Southern Estuary 3-Arch Bridge Side Parapets (x=196..252, z=766 +- 3.2)
  {
    id: 'miraj-estuary-rail-north',
    minX: P.estuaryBridgeStartX,
    maxX: P.estuaryBridgeEndX,
    minZ: P.estuaryBridgeZ - P.estuaryBridgeHalfW - 0.55,
    maxZ: P.estuaryBridgeZ - P.estuaryBridgeHalfW,
    minY: P.estuaryBridgeStartY,
    maxY: P.estuaryBridgeEndY + 3.2,
  },
  {
    id: 'miraj-estuary-rail-south',
    minX: P.estuaryBridgeStartX,
    maxX: P.estuaryBridgeEndX,
    minZ: P.estuaryBridgeZ + P.estuaryBridgeHalfW,
    maxZ: P.estuaryBridgeZ + P.estuaryBridgeHalfW + 0.55,
    minY: P.estuaryBridgeStartY,
    maxY: P.estuaryBridgeEndY + 3.2,
  },

  // 2. Sunset Forecourt Gatehouse Twin Sandstone Pylons (x=318..324, leaves 9.2m central promenade)
  {
    id: 'miraj-forecourt-pylon-north',
    minX: 318.0,
    maxX: 324.0,
    minZ: 810.0,
    maxZ: 815.4,
    minY: P.forecourtY,
    maxY: P.forecourtY + 8.4,
  },
  {
    id: 'miraj-forecourt-pylon-south',
    minX: 318.0,
    maxX: 324.0,
    minZ: 824.6,
    maxZ: 830.0,
    minY: P.forecourtY,
    maxY: P.forecourtY + 8.4,
  },

  // 3. 4-Arch Sea-Aqueduct Causeway Parapets & Conduit Channels (x=330..396, z=820 +- 4.2)
  {
    id: 'miraj-aqueduct-rail-north',
    minX: P.bridgeStartX,
    maxX: P.bridgeEndX,
    minZ: P.z - P.bridgeHalfW - 0.75,
    maxZ: P.z - P.bridgeHalfW,
    minY: P.forecourtY,
    maxY: P.courtyardY + 2.5,
  },
  {
    id: 'miraj-aqueduct-rail-south',
    minX: P.bridgeStartX,
    maxX: P.bridgeEndX,
    minZ: P.z + P.bridgeHalfW,
    maxZ: P.z + P.bridgeHalfW + 0.75,
    minY: P.forecourtY,
    maxY: P.courtyardY + 2.5,
  },

  // 4. Porte Al-Miraj Twin Monumental Gate Towers (x=394.4..398.0, leaves 5.6m center gap for miraj-grand-gate-door)
  {
    id: 'miraj-grand-gate-tower-north',
    minX: 394.4,
    maxX: 398.0,
    minZ: 810.4,
    maxZ: 817.2,
    minY: P.courtyardY,
    maxY: P.courtyardY + 11.2,
  },
  {
    id: 'miraj-grand-gate-tower-south',
    minX: 394.4,
    maxX: 398.0,
    minZ: 822.8,
    maxZ: 829.6,
    minY: P.courtyardY,
    maxY: P.courtyardY + 11.2,
  },

  // 5. Outer Courtyard Rim Walls & Parapets (y=7.8m)
  {
    id: 'miraj-courtyard-west-wall-north',
    minX: P.courtyardMinX - 0.65,
    maxX: P.courtyardMinX + 0.45,
    minZ: P.courtyardMinZ,
    maxZ: 810.4,
    minY: P.courtyardY,
    maxY: P.courtyardY + 3.2,
  },
  {
    id: 'miraj-courtyard-west-wall-south',
    minX: P.courtyardMinX - 0.65,
    maxX: P.courtyardMinX + 0.45,
    minZ: 829.6,
    maxZ: P.courtyardMaxZ,
    minY: P.courtyardY,
    maxY: P.courtyardY + 3.2,
  },
  {
    id: 'miraj-courtyard-north-wall',
    minX: P.courtyardMinX,
    maxX: P.courtyardMaxX,
    minZ: P.courtyardMinZ - 0.65,
    maxZ: P.courtyardMinZ + 0.45,
    minY: P.courtyardY,
    maxY: P.courtyardY + 3.2,
  },
  {
    id: 'miraj-courtyard-south-parapet-west',
    minX: P.courtyardMinX,
    maxX: P.southStairMinX,
    minZ: P.courtyardMaxZ - 0.35,
    maxZ: P.courtyardMaxZ + 0.55,
    minY: P.courtyardY,
    maxY: P.courtyardY + 1.25,
  },
  {
    id: 'miraj-courtyard-south-parapet-east',
    minX: P.southStairMaxX,
    maxX: P.courtyardMaxX,
    minZ: P.courtyardMaxZ - 0.35,
    maxZ: P.courtyardMaxZ + 0.55,
    minY: P.courtyardY,
    maxY: P.courtyardY + 1.25,
  },
  {
    id: 'miraj-pavilion-fountain-spire',
    minX: P.pavilionX - 1.2,
    maxX: P.pavilionX + 1.2,
    minZ: P.pavilionZ - 1.2,
    maxZ: P.pavilionZ + 1.2,
    minY: P.courtyardY,
    maxY: P.courtyardY + 2.8,
  },

  // 6. Enterable West Scholar's Library (Diwan Al-Nujum: x=400..418, z=788..800, door at x=409, z=800)
  {
    id: 'miraj-diwan-wall-north',
    minX: P.diwanMinX,
    maxX: P.diwanMaxX,
    minZ: P.diwanMinZ - 0.45,
    maxZ: P.diwanMinZ + 0.45,
    minY: P.diwanFloorY,
    maxY: P.diwanRoofY,
  },
  {
    id: 'miraj-diwan-wall-west',
    minX: P.diwanMinX - 0.45,
    maxX: P.diwanMinX + 0.45,
    minZ: P.diwanMinZ,
    maxZ: P.diwanMaxZ,
    minY: P.diwanFloorY,
    maxY: P.diwanRoofY,
  },
  {
    id: 'miraj-diwan-wall-east',
    minX: P.diwanMaxX - 0.45,
    maxX: P.diwanMaxX + 0.45,
    minZ: P.diwanMinZ,
    maxZ: P.diwanMaxZ,
    minY: P.diwanFloorY,
    maxY: P.diwanRoofY,
  },
  {
    id: 'miraj-diwan-wall-south-west',
    minX: P.diwanMinX,
    maxX: 407.4,
    minZ: P.diwanMaxZ - 0.45,
    maxZ: P.diwanMaxZ + 0.45,
    minY: P.diwanFloorY,
    maxY: P.diwanRoofY,
  },
  {
    id: 'miraj-diwan-wall-south-east',
    minX: 410.6,
    maxX: P.diwanMaxX,
    minZ: P.diwanMaxZ - 0.45,
    maxZ: P.diwanMaxZ + 0.45,
    minY: P.diwanFloorY,
    maxY: P.diwanRoofY,
  },
  {
    id: 'miraj-diwan-bed-frame',
    minX: 402.6,
    maxX: 405.0,
    minZ: 790.2,
    maxZ: 792.2,
    minY: P.diwanFloorY,
    maxY: P.diwanFloorY + 0.75,
  },
  {
    id: 'miraj-diwan-chest-box',
    minX: 414.0,
    maxX: 415.6,
    minZ: 790.4,
    maxZ: 792.0,
    minY: P.diwanFloorY,
    maxY: P.diwanFloorY + 0.85,
  },
  {
    id: 'miraj-diwan-reading-table',
    minX: 407.9,
    maxX: 410.1,
    minZ: 792.8,
    maxZ: 794.2,
    minY: P.diwanFloorY,
    maxY: P.diwanFloorY + 0.9,
  },

  // 7. South Twin Descent Stair & Sunken Paradeisos Terrace (y=4.6m)
  {
    id: 'miraj-south-stair-rail-west',
    minX: P.southStairMinX - 0.65,
    maxX: P.southStairMinX,
    minZ: P.southStairTopZ,
    maxZ: P.southStairFootZ,
    minY: P.paradeisosY,
    maxY: P.courtyardY + 1.25,
  },
  {
    id: 'miraj-south-stair-rail-east',
    minX: P.southStairMaxX,
    maxX: P.southStairMaxX + 0.65,
    minZ: P.southStairTopZ,
    maxZ: P.southStairFootZ,
    minY: P.paradeisosY,
    maxY: P.courtyardY + 1.25,
  },
  {
    id: 'miraj-paradeisos-west-parapet',
    minX: P.paradeisosMinX - 0.55,
    maxX: P.paradeisosMinX + 0.25,
    minZ: P.paradeisosMinZ,
    maxZ: P.paradeisosMaxZ,
    minY: P.paradeisosY,
    maxY: P.paradeisosY + 1.25,
  },
  {
    id: 'miraj-paradeisos-south-parapet',
    minX: P.paradeisosMinX,
    maxX: P.paradeisosMaxX,
    minZ: P.paradeisosMaxZ - 0.25,
    maxZ: P.paradeisosMaxZ + 0.55,
    minY: P.paradeisosY,
    maxY: P.paradeisosY + 1.25,
  },
  {
    id: 'miraj-paradeisos-chest-box',
    minX: 451.0,
    maxX: 452.6,
    minZ: 873.2,
    maxZ: 874.8,
    minY: P.paradeisosY,
    maxY: P.paradeisosY + 0.85,
  },

  // 8. Rose-Canyon Rock-Cut Treasury Exterior Wings & Hypostyle Interior Hall (x=466..498, z=806..834)
  {
    id: 'miraj-courtyard-east-cliff-north',
    minX: P.courtyardMaxX - 0.4,
    maxX: P.courtyardMaxX + 2.4,
    minZ: P.courtyardMinZ,
    maxZ: 817.6,
    minY: P.courtyardY,
    maxY: P.treasuryRoofY + 6.0,
  },
  {
    id: 'miraj-courtyard-east-cliff-south',
    minX: P.courtyardMaxX - 0.4,
    maxX: P.courtyardMaxX + 2.4,
    minZ: 822.4,
    maxZ: P.courtyardMaxZ,
    minY: P.courtyardY,
    maxY: P.treasuryRoofY + 6.0,
  },
  {
    id: 'miraj-treasury-wall-north',
    minX: P.treasuryMinX,
    maxX: P.treasuryMaxX,
    minZ: P.treasuryMinZ - 0.75,
    maxZ: P.treasuryMinZ + 0.55,
    minY: P.treasuryFloorY,
    maxY: P.treasuryRoofY,
  },
  {
    id: 'miraj-treasury-wall-south',
    minX: P.treasuryMinX,
    maxX: P.treasuryMaxX,
    minZ: P.treasuryMaxZ - 0.55,
    maxZ: P.treasuryMaxZ + 0.75,
    minY: P.treasuryFloorY,
    maxY: P.treasuryRoofY,
  },
  {
    id: 'miraj-treasury-wall-east-apse',
    minX: P.treasuryMaxX - 0.65,
    maxX: P.treasuryMaxX + 0.75,
    minZ: P.treasuryMinZ,
    maxZ: P.treasuryMaxZ,
    minY: P.treasuryFloorY,
    maxY: P.treasuryRoofY,
  },
  // Interior Hypostyle Nave Columns flanking the central aisle (x=473 & x=479, z=815.5 & z=824.5)
  {
    id: 'miraj-treasury-col-nw',
    minX: 472.2,
    maxX: 473.8,
    minZ: 814.7,
    maxZ: 816.3,
    minY: P.treasuryFloorY,
    maxY: P.treasuryRoofY,
  },
  {
    id: 'miraj-treasury-col-sw',
    minX: 472.2,
    maxX: 473.8,
    minZ: 823.7,
    maxZ: 825.3,
    minY: P.treasuryFloorY,
    maxY: P.treasuryRoofY,
  },
  {
    id: 'miraj-treasury-col-ne',
    minX: 478.2,
    maxX: 479.8,
    minZ: 814.7,
    maxZ: 816.3,
    minY: P.treasuryFloorY,
    maxY: P.treasuryRoofY,
  },
  {
    id: 'miraj-treasury-col-se',
    minX: 478.2,
    maxX: 479.8,
    minZ: 823.7,
    maxZ: 825.3,
    minY: P.treasuryFloorY,
    maxY: P.treasuryRoofY,
  },
  // Vault Apse Partition Screens framing the 5.2m wide Vault Lattice Gate (x=485.5)
  {
    id: 'miraj-vault-screen-north',
    minX: P.vaultGateX - 0.5,
    maxX: P.vaultGateX + 0.5,
    minZ: P.treasuryMinZ,
    maxZ: 817.4,
    minY: P.treasuryFloorY,
    maxY: P.treasuryRoofY,
  },
  {
    id: 'miraj-vault-screen-south',
    minX: P.vaultGateX - 0.5,
    maxX: P.vaultGateX + 0.5,
    minZ: 822.6,
    maxZ: P.treasuryMaxZ,
    minY: P.treasuryFloorY,
    maxY: P.treasuryRoofY,
  },
  {
    id: 'miraj-vault-chest-box',
    minX: 491.7,
    maxX: 493.3,
    minZ: 819.2,
    maxZ: 820.8,
    minY: P.treasuryFloorY,
    maxY: P.treasuryFloorY + 0.95,
  },

  // 9. Northern Cliffside Minaret Shaft & Summit Balcony Railings (ladder hatch left open on south side)
  {
    id: 'miraj-minaret-shaft',
    minX: P.minaretX - 1.65,
    maxX: P.minaretX + 1.65,
    minZ: P.minaretZ - 1.65,
    maxZ: P.minaretZ + 1.65,
    minY: P.courtyardY,
    maxY: P.minaretDeckY - 0.25,
  },
  {
    id: 'miraj-minaret-rail-west',
    minX: P.minaretX - P.minaretRadius - 0.15,
    maxX: P.minaretX - P.minaretRadius + 0.65,
    minZ: P.minaretZ - 4.0,
    maxZ: P.minaretZ + 4.0,
    minY: P.minaretDeckY,
    maxY: P.minaretDeckY + 1.05,
  },
  {
    id: 'miraj-minaret-rail-east',
    minX: P.minaretX + P.minaretRadius - 0.65,
    maxX: P.minaretX + P.minaretRadius + 0.15,
    minZ: P.minaretZ - 4.0,
    maxZ: P.minaretZ + 4.0,
    minY: P.minaretDeckY,
    maxY: P.minaretDeckY + 1.05,
  },
  {
    id: 'miraj-minaret-rail-north',
    minX: P.minaretX - 4.0,
    maxX: P.minaretX + 4.0,
    minZ: P.minaretZ - P.minaretRadius - 0.15,
    maxZ: P.minaretZ - P.minaretRadius + 0.65,
    minY: P.minaretDeckY,
    maxY: P.minaretDeckY + 1.05,
  },

  // 10. Courtyard South Colonnade Archery Targets (reused Archery target.glb)
  ...MIRAJ_ARCHERY_TARGETS.map((tgt) => ({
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
