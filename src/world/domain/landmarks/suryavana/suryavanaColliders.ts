// ============================================================================
// MODULE: World / Domain / Landmarks / Suryavana / Colliders
// DESIGN: 1:1 axis-aligned solid collision hulls for every Suryavana structure,
//         ramp parapet, Torana gateway, Stepwell rim balustrade, Hawa Mahal hall,
//         interior furnishings, Samrat Yantra sundial parapets, Minaret watchtower,
//         archery targets, and the vault-gated Garbhagriha Sun-Seal gate (SRP)
// SUMMARY: Guarantees crisp wall/pillar/railing collision matching 3D meshes while
//          preserving >=4.4m portals, unobstructed stairheads, and walkable galleries.
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import type { ISolidBuildingBox } from '../../worldTypes';
import { ARCHERY_TARGET_DIMENSIONS } from '../fortressLandmarks';
import {
  SURYAVANA_ARCHERY_TARGETS,
  SURYAVANA_BEDS,
  SURYAVANA_POS,
} from './suryavanaLayout';
// #endregion

// ======================== CONSTANTS & HELPERS ======================== \\
// #region Constants & Helpers
const P = SURYAVANA_POS;

function parapetBox(
  id: string,
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  baseY: number,
  height = 1.15
): ISolidBuildingBox {
  return {
    id,
    minX,
    maxX,
    minZ,
    maxZ,
    minY: baseY - 0.15,
    maxY: baseY + height,
  };
}
// #endregion

// ======================== SOLID COLLISION BOXES ======================== \\
// #region Solid Collision Boxes
export const SURYAVANA_VAULT_GATE_BOX: ISolidBuildingBox = {
  id: 'suryavana-vault-sun-seal-gate',
  minX: -865.6,
  maxX: -860.4,
  minZ: P.vaultGateZ - 0.35,
  maxZ: P.vaultGateZ + 0.35,
  minY: P.vaultFloorY,
  maxY: P.vaultRoofY - 1.2,
};

export const SURYAVANA_SOLID_BOXES: readonly ISolidBuildingBox[] = [
  // 1) East Ascent Ramp Stepped Parapet Curbs (keeps ramp sides safe without blocking ramp entry)
  ...[0, 1, 2, 3].flatMap((seg) => {
    const segLen = (P.rampFootX - P.rampTopX) / 4; // 6.5m
    const sxMax = P.rampFootX - seg * segLen;
    const sxMin = sxMax - segLen;
    const tMid = (seg + 0.5) / 4;
    const yMid = P.rampFootY + tMid * (P.plazaY - P.rampFootY);
    return [
      parapetBox(`suryavana-ramp-parapet-n-${seg + 1}`, sxMin, sxMax, 309.5, 310.1, yMid, 1.85),
      parapetBox(`suryavana-ramp-parapet-s-${seg + 1}`, sxMin, sxMax, 319.9, 320.5, yMid, 1.85),
    ];
  }),

  // 2) Suraj Torana Ceremonial Gatehouse (x=-808, wide 8.4m opening z=310.8..319.2, 6.4m tall lintel headroom!)
  {
    id: 'suryavana-torana-pillar-north',
    minX: P.toranaX - 0.85,
    maxX: P.toranaX + 0.85,
    minZ: 309.2,
    maxZ: 310.8,
    minY: P.plazaY,
    maxY: P.plazaY + 8.6,
  },
  {
    id: 'suryavana-torana-pillar-south',
    minX: P.toranaX - 0.85,
    maxX: P.toranaX + 0.85,
    minZ: 319.2,
    maxZ: 320.8,
    minY: P.plazaY,
    maxY: P.plazaY + 8.6,
  },
  {
    id: 'suryavana-torana-lintel',
    minX: P.toranaX - 0.8,
    maxX: P.toranaX + 0.8,
    minZ: 309.0,
    maxZ: 321.0,
    minY: P.plazaY + 6.4,
    maxY: P.plazaY + 8.9,
  },
  // Torana Guardian Plinths
  {
    id: 'suryavana-torana-plinth-north',
    minX: -806.1,
    maxX: -804.3,
    minZ: 306.7,
    maxZ: 308.5,
    minY: P.plazaY,
    maxY: P.plazaY + 1.0,
  },
  {
    id: 'suryavana-torana-plinth-south',
    minX: -806.1,
    maxX: -804.3,
    minZ: 321.5,
    maxZ: 323.3,
    minY: P.plazaY,
    maxY: P.plazaY + 1.0,
  },
  // Forecourt Concord Stele
  {
    id: 'suryavana-riddle-stele',
    minX: -817.2,
    maxX: -815.6,
    minZ: 306.2,
    maxZ: 308.2,
    minY: P.plazaY,
    maxY: P.plazaY + 3.1,
  },

  // 3) Outer Rim Perimeter & Stepwell Pit Safety Balustrades (keeping stairheads open!)
  // East Forecourt N/S edge rails (leaving ramp entry z=310..320 open)
  parapetBox('suryavana-forecourt-rail-east-n', -804.5, -804.0, 291.0, 310.0, P.plazaY),
  parapetBox('suryavana-forecourt-rail-east-s', -804.5, -804.0, 320.0, 339.0, P.plazaY),
  parapetBox('suryavana-forecourt-rail-north', -836.0, -804.0, 291.0, 291.5, P.plazaY),
  parapetBox('suryavana-forecourt-rail-south', -836.0, -804.0, 338.5, 339.0, P.plazaY),

  // Stepwell Pit Rim Jali Balustrades (leaving North/South stairheads x=-844..-836 open!)
  parapetBox('suryavana-pit-rail-east', -836.3, -835.8, 295.0, 335.0, P.plazaY),
  parapetBox('suryavana-pit-rail-west', -884.2, -883.7, 295.0, 335.0, P.plazaY),
  parapetBox('suryavana-pit-rail-north', -884.0, -844.5, 294.8, 295.3, P.plazaY),
  parapetBox('suryavana-pit-rail-south', -884.0, -844.5, 334.7, 335.2, P.plazaY),

  // Stepwell Inner Gallery Parapet Segments (protecting drops without blocking criss-cross stairs)
  parapetBox('suryavana-gal1-rail-east', -840.2, -839.8, 299.0, 331.0, P.gal1Y, 0.95),
  parapetBox('suryavana-gal1-rail-west', -880.2, -879.8, 299.0, 331.0, P.gal1Y, 0.95),
  parapetBox('suryavana-gal1-rail-north-w', -880.0, -864.5, 298.8, 299.2, P.gal1Y, 0.95),
  parapetBox('suryavana-gal1-rail-south-w', -880.0, -864.5, 330.8, 331.2, P.gal1Y, 0.95),

  parapetBox('suryavana-gal2-rail-east', -844.2, -843.8, 303.0, 327.0, P.gal2Y, 0.95),
  parapetBox('suryavana-gal2-rail-west', -876.2, -875.8, 303.0, 327.0, P.gal2Y, 0.95),

  // Jal Mandir Colonnade Pillars (x=-870, open bays around z=308..322)
  ...[307.0, 312.5, 317.5, 323.0].map((pz, idx) => ({
    id: `suryavana-jalmandir-pillar-${idx + 1}`,
    minX: -870.4,
    maxX: -869.6,
    minZ: pz - 0.38,
    maxZ: pz + 0.38,
    minY: P.jalMandirY,
    maxY: P.jalMandirY + 5.8,
  })),

  // 4) North Wing: Enterable 2-Story Hawa Mahal / Diwan-i-Khas Palace (x=-884..-846, z=259..285)
  // North Back Wall
  {
    id: 'suryavana-mahal-wall-north',
    minX: P.mahalMinX,
    maxX: P.mahalMaxX,
    minZ: P.mahalMinZ,
    maxZ: P.mahalMinZ + 0.7,
    minY: P.mahalFloorY,
    maxY: P.mahalRoofY + 1.3,
  },
  // East Wall
  {
    id: 'suryavana-mahal-wall-east',
    minX: P.mahalMaxX - 0.7,
    maxX: P.mahalMaxX,
    minZ: P.mahalMinZ,
    maxZ: P.mahalMaxZ,
    minY: P.mahalFloorY,
    maxY: P.mahalRoofY + 1.3,
  },
  // West Wall (split around 4.4m West Garden Door at z=269.8..274.2)
  {
    id: 'suryavana-mahal-wall-west-n',
    minX: P.mahalMinX,
    maxX: P.mahalMinX + 0.7,
    minZ: P.mahalMinZ,
    maxZ: 269.8,
    minY: P.mahalFloorY,
    maxY: P.mahalRoofY + 1.3,
  },
  {
    id: 'suryavana-mahal-wall-west-s',
    minX: P.mahalMinX,
    maxX: P.mahalMinX + 0.7,
    minZ: 274.2,
    maxZ: P.mahalMaxZ,
    minY: P.mahalFloorY,
    maxY: P.mahalRoofY + 1.3,
  },
  {
    id: 'suryavana-mahal-wall-west-lintel',
    minX: P.mahalMinX,
    maxX: P.mahalMinX + 0.7,
    minZ: 269.8,
    maxZ: 274.2,
    minY: P.mahalFloorY + 4.8,
    maxY: P.mahalRoofY + 1.3,
  },
  // South Facade Wall (split around 4.4m Main Stepwell Portal at x=-867.2..-862.8)
  {
    id: 'suryavana-mahal-wall-south-w',
    minX: P.mahalMinX,
    maxX: -867.2,
    minZ: P.mahalMaxZ - 0.7,
    maxZ: P.mahalMaxZ,
    minY: P.mahalFloorY,
    maxY: P.mahalRoofY + 1.3,
  },
  {
    id: 'suryavana-mahal-wall-south-e',
    minX: -862.8,
    maxX: P.mahalMaxX,
    minZ: P.mahalMaxZ - 0.7,
    maxZ: P.mahalMaxZ,
    minY: P.mahalFloorY,
    maxY: P.mahalRoofY + 1.3,
  },
  {
    id: 'suryavana-mahal-wall-south-lintel',
    minX: -867.2,
    maxX: -862.8,
    minZ: P.mahalMaxZ - 0.7,
    maxZ: P.mahalMaxZ,
    minY: P.mahalFloorY + 4.8,
    maxY: P.mahalRoofY + 1.3,
  },
  // Roof Jali Parapets (leaving South stairwell landing x=-853..-847 open on North-East!)
  parapetBox('suryavana-mahal-roof-rail-north', P.mahalMinX + 0.7, P.mahalMaxX - 0.7, P.mahalMinZ + 0.7, P.mahalMinZ + 1.2, P.mahalRoofY, 1.2),
  parapetBox('suryavana-mahal-roof-rail-west', P.mahalMinX + 0.7, P.mahalMinX + 1.2, P.mahalMinZ + 0.7, P.mahalMaxZ - 0.7, P.mahalRoofY, 1.2),
  parapetBox('suryavana-mahal-roof-rail-south', P.mahalMinX + 0.7, P.mahalMaxX - 0.7, P.mahalMaxZ - 1.2, P.mahalMaxZ - 0.7, P.mahalRoofY, 1.2),
  parapetBox('suryavana-mahal-roof-rail-east', P.mahalMaxX - 1.2, P.mahalMaxX - 0.7, P.mahalMinZ + 0.7, P.mahalMaxZ - 0.7, P.mahalRoofY, 1.2),
  // Interior Staircase Partition Curb (leaves entrance at z=278 open)
  parapetBox('suryavana-mahal-stair-curb', -853.4, -852.9, 263.5, 277.0, P.mahalFloorY, 3.2),

  // Mahal Interior Furnishings
  {
    id: 'suryavana-mahal-fountain-dais',
    minX: -867.2,
    maxX: -862.8,
    minZ: 269.8,
    maxZ: 274.2,
    minY: P.mahalFloorY,
    maxY: P.mahalFloorY + 1.15,
  },
  {
    id: 'suryavana-mahal-charting-table',
    minX: -861.2,
    maxX: -857.2,
    minZ: 263.2,
    maxZ: 266.4,
    minY: P.mahalFloorY,
    maxY: P.mahalFloorY + 1.05,
  },
  {
    id: 'suryavana-mahal-royal-bed',
    minX: SURYAVANA_BEDS[0].x - 1.1,
    maxX: SURYAVANA_BEDS[0].x + 1.1,
    minZ: SURYAVANA_BEDS[0].z - 1.5,
    maxZ: SURYAVANA_BEDS[0].z + 1.5,
    minY: P.mahalFloorY,
    maxY: P.mahalFloorY + 1.1,
  },

  // 5) West Wing: Samrat Yantra Sundial Parapets & Nakshatra Minaret Watchtower
  // Observatory Terrace Western Horizon Balustrades
  parapetBox('suryavana-obs-rail-west-n', -942.0, -941.5, 285.0, 310.0, P.plazaY),
  parapetBox('suryavana-obs-rail-west-s', -942.0, -941.5, 320.0, 345.0, P.plazaY),
  parapetBox('suryavana-obs-rail-north', -942.0, -896.0, 285.0, 285.5, P.plazaY),
  parapetBox('suryavana-obs-rail-south', -942.0, -896.0, 344.5, 345.0, P.plazaY),
  // Twin Curved Marble Quadrant Masonry Arcs flanking Sundial (approximated cleanly as boxes)
  {
    id: 'suryavana-quadrant-arc-north',
    minX: -921.0,
    maxX: -905.0,
    minZ: 300.0,
    maxZ: 302.2,
    minY: P.plazaY,
    maxY: P.plazaY + 4.4,
  },
  {
    id: 'suryavana-quadrant-arc-south',
    minX: -921.0,
    maxX: -905.0,
    minZ: 327.8,
    maxZ: 330.0,
    minY: P.plazaY,
    maxY: P.plazaY + 4.4,
  },
  // Samrat Yantra Gnomon Ramp Side Handrails (4 segments rising 14m -> 30m)
  ...[0, 1, 2, 3].flatMap((seg) => {
    const segLen = (P.sundialStartX - P.sundialTopX) / 4; // 8m
    const sxMax = P.sundialStartX - seg * segLen;
    const sxMin = sxMax - segLen;
    const tMid = (seg + 0.5) / 4;
    const yMid = P.plazaY + tMid * (P.sundialSummitY - P.plazaY);
    return [
      parapetBox(`suryavana-sundial-rail-n-${seg + 1}`, sxMin, sxMax, 312.0, 312.5, yMid, 2.2),
      parapetBox(`suryavana-sundial-rail-s-${seg + 1}`, sxMin, sxMax, 317.5, 318.0, yMid, 2.2),
    ];
  }),
  // Sundial Summit Horology Deck Balustrades (leaving east stair opening x=-930 open)
  parapetBox('suryavana-sundial-summit-rail-w', -939.2, -938.7, 310.0, 320.0, P.sundialSummitY),
  parapetBox('suryavana-sundial-summit-rail-n', -939.0, -930.0, 309.8, 310.3, P.sundialSummitY),
  parapetBox('suryavana-sundial-summit-rail-s', -939.0, -930.0, 319.7, 320.2, P.sundialSummitY),

  // Nakshatra Minaret Watchtower Walls (centered at (-906, 291), South entry toward terrace!)
  {
    id: 'suryavana-minaret-wall-north',
    minX: P.minaretX - 4.4,
    maxX: P.minaretX + 4.4,
    minZ: P.minaretZ - 4.4,
    maxZ: P.minaretZ - 3.8,
    minY: P.plazaY,
    maxY: P.minaretDeckY,
  },
  {
    id: 'suryavana-minaret-wall-west',
    minX: P.minaretX - 4.4,
    maxX: P.minaretX - 3.8,
    minZ: P.minaretZ - 4.4,
    maxZ: P.minaretZ + 4.4,
    minY: P.plazaY,
    maxY: P.minaretDeckY,
  },
  {
    id: 'suryavana-minaret-wall-east',
    minX: P.minaretX + 3.8,
    maxX: P.minaretX + 4.4,
    minZ: P.minaretZ - 4.4,
    maxZ: P.minaretZ + 4.4,
    minY: P.plazaY,
    maxY: P.minaretDeckY,
  },
  {
    id: 'suryavana-minaret-wall-south-w',
    minX: P.minaretX - 4.4,
    maxX: P.minaretX - 1.5,
    minZ: P.minaretZ + 3.8,
    maxZ: P.minaretZ + 4.4,
    minY: P.plazaY,
    maxY: P.minaretDeckY,
  },
  {
    id: 'suryavana-minaret-wall-south-e',
    minX: P.minaretX + 1.5,
    maxX: P.minaretX + 4.4,
    minZ: P.minaretZ + 3.8,
    maxZ: P.minaretZ + 4.4,
    minY: P.plazaY,
    maxY: P.minaretDeckY,
  },
  {
    id: 'suryavana-minaret-wall-south-lintel',
    minX: P.minaretX - 1.5,
    maxX: P.minaretX + 1.5,
    minZ: P.minaretZ + 3.8,
    maxZ: P.minaretZ + 4.4,
    minY: P.plazaY + 4.6,
    maxY: P.minaretDeckY,
  },
  // Minaret Top Deck Parapets
  parapetBox('suryavana-minaret-top-n', P.minaretX - 4.6, P.minaretX + 4.6, P.minaretZ - 4.6, P.minaretZ - 4.1, P.minaretDeckY),
  parapetBox('suryavana-minaret-top-s', P.minaretX - 4.6, P.minaretX + 4.6, P.minaretZ + 4.1, P.minaretZ + 4.6, P.minaretDeckY),
  parapetBox('suryavana-minaret-top-w', P.minaretX - 4.6, P.minaretX - 4.1, P.minaretZ - 4.6, P.minaretZ + 4.6, P.minaretDeckY),
  parapetBox('suryavana-minaret-top-e', P.minaretX + 4.1, P.minaretX + 4.6, P.minaretZ - 4.6, P.minaretZ + 4.6, P.minaretDeckY),

  // 6) South Wing: Chahar Bagh Botanical Terrace & Sealed Solar Vault (Garbhagriha)
  parapetBox('suryavana-garden-rail-west', P.gardenMinX, P.gardenMinX + 0.5, P.gardenMinZ, P.gardenMaxZ, P.plazaY),
  parapetBox('suryavana-garden-rail-east', P.gardenMaxX - 0.5, P.gardenMaxX, P.gardenMinZ, P.gardenMaxZ, P.plazaY),

  // Vault Walls (x=-876..-850, z=360..382, North portal opening x=-865.6..-860.4 = 5.2m clear!)
  {
    id: 'suryavana-vault-wall-south',
    minX: P.vaultMinX,
    maxX: P.vaultMaxX,
    minZ: P.vaultMaxZ - 0.8,
    maxZ: P.vaultMaxZ,
    minY: P.vaultFloorY,
    maxY: P.vaultRoofY,
  },
  {
    id: 'suryavana-vault-wall-west',
    minX: P.vaultMinX,
    maxX: P.vaultMinX + 0.8,
    minZ: P.vaultMinZ,
    maxZ: P.vaultMaxZ,
    minY: P.vaultFloorY,
    maxY: P.vaultRoofY,
  },
  {
    id: 'suryavana-vault-wall-east',
    minX: P.vaultMaxX - 0.8,
    maxX: P.vaultMaxX,
    minZ: P.vaultMinZ,
    maxZ: P.vaultMaxZ,
    minY: P.vaultFloorY,
    maxY: P.vaultRoofY,
  },
  {
    id: 'suryavana-vault-wall-north-w',
    minX: P.vaultMinX,
    maxX: -865.6,
    minZ: P.vaultMinZ,
    maxZ: P.vaultMinZ + 0.8,
    minY: P.vaultFloorY,
    maxY: P.vaultRoofY,
  },
  {
    id: 'suryavana-vault-wall-north-e',
    minX: -860.4,
    maxX: P.vaultMaxX,
    minZ: P.vaultMinZ,
    maxZ: P.vaultMinZ + 0.8,
    minY: P.vaultFloorY,
    maxY: P.vaultRoofY,
  },
  {
    id: 'suryavana-vault-wall-north-lintel',
    minX: -865.6,
    maxX: -860.4,
    minZ: P.vaultMinZ,
    maxZ: P.vaultMinZ + 0.8,
    minY: P.vaultFloorY + 5.2,
    maxY: P.vaultRoofY,
  },
  // Sovereign Astronomer-King Statue Pedestal inside Vault
  {
    id: 'suryavana-vault-king-pedestal',
    minX: -865.0,
    maxX: -861.0,
    minZ: 373.5,
    maxZ: 377.5,
    minY: P.vaultFloorY,
    maxY: P.vaultFloorY + 2.2,
  },

  // 7) Forecourt Archery Target Easels (reused Archery target.glb)
  ...SURYAVANA_ARCHERY_TARGETS.map((tgt) => ({
    id: tgt.id,
    minX: tgt.x - ARCHERY_TARGET_DIMENSIONS.standHalfDepthZ,
    maxX: tgt.x + ARCHERY_TARGET_DIMENSIONS.standHalfDepthZ,
    minZ: tgt.z - ARCHERY_TARGET_DIMENSIONS.standHalfWidthX,
    maxZ: tgt.z + ARCHERY_TARGET_DIMENSIONS.standHalfWidthX,
    minY: P.plazaY,
    maxY: P.plazaY + ARCHERY_TARGET_DIMENSIONS.totalHeight,
  })),
] as const;
// #endregion
