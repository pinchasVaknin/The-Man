// ============================================================================
// MODULE: World / Domain / Landmarks / Sela Petra / Colliders
// DESIGN: 1:1 collision hulls for Bab Al-Siq Gate, 4-segment winding Siq Canyon
//         walls & overhangs, Canyon Plaza cliffs, Spring Oasis parapet, Archery
//         Targets, Al-Khazneh Portico & Triclinium Hall, Sealed Betyl Vault Gate,
//         Switchback Stair balustrades, Ad Deir Monastery & Obelisk Watchtower (SRP)
// SUMMARY: Guarantees crisp collision matching 3D geometry while preserving clear
//          >=4.0m portals, wide winding Siq passage, and unobstructed stairheads.
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import type { ISolidBuildingBox } from '../../worldTypes';
import { ARCHERY_TARGET_DIMENSIONS } from '../fortressLandmarks';
import {
  SELA_ARCHERY_TARGETS,
  SELA_PETRA_BEDS,
  SELA_PETRA_POS,
  SELA_SIQ_SEGMENTS,
} from './selaPetraLayout';
// #endregion

// ======================== CONSTANTS & HELPERS ======================== \\
// #region Constants & Helpers
const P = SELA_PETRA_POS;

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
export const SELA_VAULT_GATE_BOX: ISolidBuildingBox = {
  id: 'sela-vault-betyl-gate',
  minX: P.vaultGateX - 0.38,
  maxX: P.vaultGateX + 0.38,
  minZ: -167.6,
  maxZ: -162.4,
  minY: P.vaultFloorY,
  maxY: P.vaultRoofY - 1.0,
};

export const SELA_PETRA_SOLID_BOXES: readonly ISolidBuildingBox[] = [
  // 1) Bab Al-Siq Eastern Triumphal Gatehouse (x=-818, wide 8.0m portal z=-169..-161, 6.5m tall headroom)
  {
    id: 'sela-bab-gate-pier-north',
    minX: P.siqEastX - 1.1,
    maxX: P.siqEastX + 1.1,
    minZ: -172.0,
    maxZ: -169.0,
    minY: P.plazaY,
    maxY: P.plazaY + 12.2,
  },
  {
    id: 'sela-bab-gate-pier-south',
    minX: P.siqEastX - 1.1,
    maxX: P.siqEastX + 1.1,
    minZ: -161.0,
    maxZ: -158.0,
    minY: P.plazaY,
    maxY: P.plazaY + 12.2,
  },
  {
    id: 'sela-bab-gate-lintel',
    minX: P.siqEastX - 1.0,
    maxX: P.siqEastX + 1.0,
    minZ: -172.0,
    maxZ: -158.0,
    minY: P.plazaY + 6.5,
    maxY: P.plazaY + 12.8,
  },

  // 2) The Siq Winding Canyon Flanking Cliff Walls (rotated OBBs synced 1:1 with SELA_SIQ_SEGMENTS)
  ...SELA_SIQ_SEGMENTS.flatMap((seg) => {
    const ux = (seg.endX - seg.startX) / seg.length;
    const uz = (seg.endZ - seg.startZ) / seg.length;
    // Normal perpendicular to travel vector
    const nx = -uz;
    const nz = ux;
    const wallOffset = seg.halfW + 1.25; // Inner face at +/-4.2m, wall thickness 2.5m
    const halfLen = seg.length * 0.5 + 1.1;
    const halfThick = 1.25;

    const sideBoxes: ISolidBuildingBox[] = [-1, 1].map((side) => {
      const wx = seg.centerX + nx * wallOffset * side;
      const wz = seg.centerZ + nz * wallOffset * side;
      return {
        id: `sela-siq-wall-${seg.index + 1}-${side < 0 ? 'n' : 's'}`,
        minX: wx - halfLen,
        maxX: wx + halfLen,
        minZ: wz - halfThick,
        maxZ: wz + halfThick,
        minY: P.plazaY - 0.5,
        maxY: P.plazaY + 19.5,
        yaw: seg.yaw,
      };
    });
    return sideBoxes;
  }),

  // 3) Canyon Amphitheater Cliffs enclosing Plaza (leaving North Stairhead x=-903..-897, South Wing z=-140, Siq z=-170..-160 open!)
  {
    id: 'sela-plaza-cliff-east-north',
    minX: -886.6,
    maxX: -884.2,
    minZ: -191.5,
    maxZ: -170.2,
    minY: P.plazaY - 0.5,
    maxY: P.plazaY + 20.0,
  },
  {
    id: 'sela-plaza-cliff-east-south',
    minX: -886.6,
    maxX: -884.2,
    minZ: -159.8,
    maxZ: -139.5,
    minY: P.plazaY - 0.5,
    maxY: P.plazaY + 20.0,
  },
  {
    id: 'sela-plaza-cliff-north-west',
    minX: -921.5,
    maxX: -903.5,
    minZ: -191.8,
    maxZ: -189.6,
    minY: P.plazaY - 0.5,
    maxY: P.plazaY + 22.0,
  },
  {
    id: 'sela-plaza-cliff-north-east',
    minX: -896.5,
    maxX: -885.5,
    minZ: -191.8,
    maxZ: -189.6,
    minY: P.plazaY - 0.5,
    maxY: P.plazaY + 20.0,
  },

  // 4) South Terrace Walls (Ain Musa Spring Pool & Archery Range: x=-918..-880, z=-140..-122)
  {
    id: 'sela-south-cliff-west',
    minX: -920.2,
    maxX: -918.0,
    minZ: -140.5,
    maxZ: -121.0,
    minY: P.plazaY - 0.5,
    maxY: P.plazaY + 18.0,
  },
  {
    id: 'sela-south-cliff-east',
    minX: -880.2,
    maxX: -878.0,
    minZ: -140.5,
    maxZ: -121.0,
    minY: P.plazaY - 0.5,
    maxY: P.plazaY + 18.0,
  },
  {
    id: 'sela-south-cliff-south',
    minX: -920.0,
    maxX: -878.0,
    minZ: -122.2,
    maxZ: -119.8,
    minY: P.plazaY - 0.5,
    maxY: P.plazaY + 18.0,
  },
  // Low stone coping along Ain Musa Spring Basin north rim (leaves West & South edges clean for access)
  parapetBox('sela-spring-curb-north', -896.0, -884.0, -136.4, -135.8, P.plazaY, 0.55),

  // 5) Reused Archery Targets (facing East +X -> depth along X, width along Z)
  ...SELA_ARCHERY_TARGETS.map((tgt, idx) => ({
    id: `sela-archery-target-${idx + 1}`,
    minX: tgt.x - ARCHERY_TARGET_DIMENSIONS.standHalfDepthZ,
    maxX: tgt.x + ARCHERY_TARGET_DIMENSIONS.standHalfDepthZ,
    minZ: tgt.z - ARCHERY_TARGET_DIMENSIONS.standHalfWidthX,
    maxZ: tgt.z + ARCHERY_TARGET_DIMENSIONS.standHalfWidthX,
    minY: P.plazaY,
    maxY: P.plazaY + ARCHERY_TARGET_DIMENSIONS.totalHeight,
  })),

  // 6) Al-Khazneh Treasury Carved Portico Columns (6 fluted Corinthian pillars along x=-920.5)
  ...[-176.2, -171.6, -167.8, -162.2, -158.4, -153.8].map((cz, idx) => ({
    id: `sela-portico-col-${idx + 1}`,
    minX: -921.1,
    maxX: -919.9,
    minZ: cz - 0.62,
    maxZ: cz + 0.62,
    minY: P.hallFloorY,
    maxY: P.hallFloorY + 10.6,
  })),

  // Flanking Treasury Portico Cliff Facade Shoulders (outside interior hall z=-190..-180 & -150..-140)
  {
    id: 'sela-treasury-wing-north',
    minX: -924.0,
    maxX: -920.2,
    minZ: -190.0,
    maxZ: -180.0,
    minY: P.plazaY - 0.5,
    maxY: P.plazaY + 23.0,
  },
  {
    id: 'sela-treasury-wing-south',
    minX: -924.0,
    maxX: -920.2,
    minZ: -150.0,
    maxZ: -140.0,
    minY: P.plazaY - 0.5,
    maxY: P.plazaY + 23.0,
  },

  // 7) Enterable Triclinium Banquet Hall & Cavern Walls (x=-941..-922.2, z=-180..-150)
  {
    id: 'sela-hall-front-north',
    minX: -922.6,
    maxX: -921.8,
    minZ: -180.2,
    maxZ: -167.2,
    minY: P.hallFloorY,
    maxY: P.hallRoofY,
  },
  {
    id: 'sela-hall-front-south',
    minX: -922.6,
    maxX: -921.8,
    minZ: -162.8,
    maxZ: -149.8,
    minY: P.hallFloorY,
    maxY: P.hallRoofY,
  },
  {
    id: 'sela-hall-front-lintel',
    minX: -922.6,
    maxX: -921.8,
    minZ: -167.2,
    maxZ: -162.8,
    minY: P.hallFloorY + 4.8,
    maxY: P.hallRoofY,
  },
  {
    id: 'sela-hall-wall-north',
    minX: P.hallMinX - 0.6,
    maxX: P.hallMaxX + 0.4,
    minZ: P.hallMinZ - 0.8,
    maxZ: P.hallMinZ + 0.2,
    minY: P.hallFloorY,
    maxY: P.hallRoofY,
  },
  {
    id: 'sela-hall-wall-south',
    minX: P.hallMinX - 0.6,
    maxX: P.hallMaxX + 0.4,
    minZ: P.hallMaxZ - 0.2,
    maxZ: P.hallMaxZ + 0.8,
    minY: P.hallFloorY,
    maxY: P.hallRoofY,
  },
  // 4 Interior Rock Pillars inside Triclinium Hall
  ...[-929.5, -936.5].flatMap((px, ix) =>
    [-172.5, -157.5].map((pz, iz) => ({
      id: `sela-hall-pillar-${ix * 2 + iz + 1}`,
      minX: px - 0.65,
      maxX: px + 0.65,
      minZ: pz - 0.65,
      maxZ: pz + 0.65,
      minY: P.hallFloorY,
      maxY: P.hallRoofY,
    }))
  ),
  // Triclinium Divan Bed & Feast Table
  {
    id: 'sela-triclinium-bed',
    minX: SELA_PETRA_BEDS[0].x - 1.3,
    maxX: SELA_PETRA_BEDS[0].x + 1.3,
    minZ: SELA_PETRA_BEDS[0].z - 0.9,
    maxZ: SELA_PETRA_BEDS[0].z + 0.9,
    minY: P.hallFloorY,
    maxY: P.hallFloorY + 0.9,
  },
  {
    id: 'sela-triclinium-table',
    minX: -934.6,
    maxX: -931.4,
    minZ: -154.0,
    maxZ: -152.2,
    minY: P.hallFloorY,
    maxY: P.hallFloorY + 0.85,
  },
  {
    id: 'sela-triclinium-incense-altar',
    minX: -933.8,
    maxX: -932.2,
    minZ: -165.8,
    maxZ: -164.2,
    minY: P.hallFloorY,
    maxY: P.hallFloorY + 1.4,
  },

  // 8) Sealed Betyl Tomb Vault Partition & Perimeter (x=-954..-941, z=-174..-156)
  {
    id: 'sela-vault-partition-north',
    minX: P.vaultGateX - 0.6,
    maxX: P.vaultGateX + 0.6,
    minZ: P.hallMinZ,
    maxZ: -167.6,
    minY: P.vaultFloorY,
    maxY: P.vaultRoofY,
  },
  {
    id: 'sela-vault-partition-south',
    minX: P.vaultGateX - 0.6,
    maxX: P.vaultGateX + 0.6,
    minZ: -162.4,
    maxZ: P.hallMaxZ,
    minY: P.vaultFloorY,
    maxY: P.vaultRoofY,
  },
  {
    id: 'sela-vault-partition-lintel',
    minX: P.vaultGateX - 0.6,
    maxX: P.vaultGateX + 0.6,
    minZ: -167.6,
    maxZ: -162.4,
    minY: P.vaultFloorY + 4.8,
    maxY: P.vaultRoofY,
  },
  {
    id: 'sela-vault-wall-west',
    minX: P.vaultMinX - 0.8,
    maxX: P.vaultMinX + 0.4,
    minZ: P.vaultMinZ - 0.6,
    maxZ: P.vaultMaxZ + 0.6,
    minY: P.vaultFloorY,
    maxY: P.vaultRoofY,
  },
  {
    id: 'sela-vault-wall-north',
    minX: P.vaultMinX,
    maxX: P.vaultMaxX,
    minZ: P.vaultMinZ - 0.6,
    maxZ: P.vaultMinZ + 0.4,
    minY: P.vaultFloorY,
    maxY: P.vaultRoofY,
  },
  {
    id: 'sela-vault-wall-south',
    minX: P.vaultMinX,
    maxX: P.vaultMaxX,
    minZ: P.vaultMaxZ - 0.4,
    maxZ: P.vaultMaxZ + 0.6,
    minY: P.vaultFloorY,
    maxY: P.vaultRoofY,
  },
  {
    id: 'sela-vault-king-plinth',
    minX: -951.6,
    maxX: -948.4,
    minZ: -166.6,
    maxZ: -163.4,
    minY: P.vaultFloorY,
    maxY: P.vaultFloorY + 1.85,
  },

  // 9) North Cliff Switchback Staircase Balustrades & Mid-Landing Walls (y=20 -> 28 -> 36m)
  ...[0, 1, 2, 3].flatMap((seg) => {
    const zFoot = P.stair1FootZ - seg * 3.5;
    const zTop = zFoot - 3.5;
    const yMid = P.plazaY + ((seg + 0.5) / 4) * (P.midLandingY - P.plazaY);
    return [
      parapetBox(`sela-stair1-rail-w-${seg + 1}`, P.stair1MinX - 0.5, P.stair1MinX, zTop, zFoot, yMid, 1.8),
      parapetBox(`sela-stair1-rail-e-${seg + 1}`, P.stair1MaxX, P.stair1MaxX + 0.5, zTop, zFoot, yMid, 1.8),
    ];
  }),
  parapetBox('sela-midlanding-rail-north', P.midLandingMinX - 0.5, P.midLandingMaxX + 0.5, P.midLandingMinZ - 0.5, P.midLandingMinZ, P.midLandingY, 1.3),
  parapetBox('sela-midlanding-rail-east', P.midLandingMaxX, P.midLandingMaxX + 0.5, P.midLandingMinZ, P.midLandingMaxZ, P.midLandingY, 1.3),
  ...[0, 1, 2, 3].flatMap((seg) => {
    const xStart = P.stair2StartX - seg * 3.5;
    const xEnd = xStart - 3.5;
    const yMid = P.midLandingY + ((seg + 0.5) / 4) * (P.deirY - P.midLandingY);
    return [
      parapetBox(`sela-stair2-rail-n-${seg + 1}`, xEnd, xStart, P.stair2MinZ - 0.5, P.stair2MinZ, yMid, 1.8),
      parapetBox(`sela-stair2-rail-s-${seg + 1}`, xEnd, xStart, P.stair2MaxZ, P.stair2MaxZ + 0.5, yMid, 1.8),
    ];
  }),

  // 10) Ad Deir High Cliff Rim Perimeter Balustrades & Monastery Chapel (y = 36.0m)
  parapetBox('sela-deir-rail-south-east', -918.0, -894.0, -211.5, -211.0, P.deirY, 1.2),
  parapetBox('sela-deir-rail-south-west', -940.0, -918.0, -202.5, -202.0, P.deirY, 1.2),
  parapetBox('sela-deir-rail-east', -894.5, -894.0, -238.0, -211.0, P.deirY, 1.2),
  parapetBox('sela-deir-rail-north', -940.0, -894.0, -238.0, -237.5, P.deirY, 1.2),
  parapetBox('sela-deir-rail-west', -940.0, -939.5, -238.0, -202.0, P.deirY, 1.2),

  // Ad Deir Monastery Chapel (x=-936..-920, z=-234..-216, East Door at x=-920, z=-225)
  {
    id: 'sela-monastery-wall-west',
    minX: P.monasteryMinX,
    maxX: P.monasteryMinX + 0.7,
    minZ: P.monasteryMinZ,
    maxZ: P.monasteryMaxZ,
    minY: P.monasteryFloorY,
    maxY: P.monasteryRoofY,
  },
  {
    id: 'sela-monastery-wall-north',
    minX: P.monasteryMinX,
    maxX: P.monasteryMaxX,
    minZ: P.monasteryMinZ,
    maxZ: P.monasteryMinZ + 0.7,
    minY: P.monasteryFloorY,
    maxY: P.monasteryRoofY,
  },
  {
    id: 'sela-monastery-wall-south',
    minX: P.monasteryMinX,
    maxX: P.monasteryMaxX,
    minZ: P.monasteryMaxZ - 0.7,
    maxZ: P.monasteryMaxZ,
    minY: P.monasteryFloorY,
    maxY: P.monasteryRoofY,
  },
  {
    id: 'sela-monastery-front-north',
    minX: P.monasteryMaxX - 0.7,
    maxX: P.monasteryMaxX,
    minZ: P.monasteryMinZ,
    maxZ: -227.0,
    minY: P.monasteryFloorY,
    maxY: P.monasteryRoofY,
  },
  {
    id: 'sela-monastery-front-south',
    minX: P.monasteryMaxX - 0.7,
    maxX: P.monasteryMaxX,
    minZ: -223.0,
    maxZ: P.monasteryMaxZ,
    minY: P.monasteryFloorY,
    maxY: P.monasteryRoofY,
  },
  {
    id: 'sela-monastery-front-lintel',
    minX: P.monasteryMaxX - 0.7,
    maxX: P.monasteryMaxX,
    minZ: -227.0,
    maxZ: -223.0,
    minY: P.monasteryFloorY + 4.4,
    maxY: P.monasteryRoofY,
  },

  // 11) Cliff-Rim Obelisk Watchtower Columns & Summit Deck Parapet (y=36 -> 45.6m)
  ...[0, 1, 2, 3].map((i) => {
    const ang = (i * Math.PI) / 2 + Math.PI / 4;
    const px = P.obeliskX + Math.cos(ang) * 3.55;
    const pz = P.obeliskZ + Math.sin(ang) * 3.55;
    return {
      id: `sela-obelisk-col-${i + 1}`,
      minX: px - 0.55,
      maxX: px + 0.55,
      minZ: pz - 0.55,
      maxZ: pz + 0.55,
      minY: P.deirY,
      maxY: P.obeliskDeckY,
    };
  }),
  parapetBox('sela-obelisk-rail-north', P.obeliskX - 4.4, P.obeliskX + 4.4, P.obeliskZ - 4.5, P.obeliskZ - 4.1, P.obeliskDeckY, 1.05),
  parapetBox('sela-obelisk-rail-west', P.obeliskX - 4.5, P.obeliskX - 4.1, P.obeliskZ - 4.4, P.obeliskZ + 4.4, P.obeliskDeckY, 1.05),
  parapetBox('sela-obelisk-rail-east', P.obeliskX + 4.1, P.obeliskX + 4.5, P.obeliskZ - 4.4, P.obeliskZ + 4.4, P.obeliskDeckY, 1.05),
  parapetBox('sela-obelisk-rail-south-w', P.obeliskX - 4.4, P.obeliskX - 1.5, P.obeliskZ + 4.1, P.obeliskZ + 4.5, P.obeliskDeckY, 1.05),
  parapetBox('sela-obelisk-rail-south-e', P.obeliskX + 1.5, P.obeliskX + 4.4, P.obeliskZ + 4.1, P.obeliskZ + 4.5, P.obeliskDeckY, 1.05),
] as const;
// #endregion
