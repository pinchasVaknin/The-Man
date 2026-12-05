// ============================================================================
// MODULE: World / Domain / Landmarks / Aurelian Abbey / Surface & Terrain Math
// DESIGN: Pure analytical heightfield sculpting, coastal road bed, sea-viaduct deck,
//         water basins, multi-level walkable surfaces, roofs, and minimap colors (SRP)
// SUMMARY: Grades the Northeast cliffside trail & approach plaza, forms the offshore
//          tidal granite island base under Aurelian Sea-Abbey, provides exact 1:1
//          walkable heights for Quay, Nymphaeum, Coastal Stair, Sea-Viaduct,
//          Courtyard, Ramparts, Grand Degre, Hanging Cloister, Nave, and Bell-Spire Deck
//          (with ladder hatch cutout), plus weatherproof interior roofs.
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import { distToSegment, smoothstep } from '../../noiseAndMath';
import {
  AURELIAN_ABBEY_LADDER,
  AURELIAN_ABBEY_POS,
  HILL_TO_ABBEY_WAYPOINTS,
} from './aurelianAbbeyLayout';
// #endregion

// ======================== CONSTANTS & HELPERS ======================== \\
// #region Constants
const P = AURELIAN_ABBEY_POS;
export type AbbeyWalkSurface = 'ground' | 'bridge' | 'tower' | 'cabin' | 'pier';
// #endregion

// ======================== TRAIL & BRIDGE GEOMETRY ======================== \\
// #region Trail & Bridge Geometry
export function hillToAbbeyTrailInfoAt(
  x: number,
  z: number
): { readonly dist: number; readonly targetElevY: number } {
  if (x < 176.0 || x > 256.0 || z < -556.0 || z > -354.0) {
    return { dist: 999, targetElevY: P.approachY };
  }
  let bestDist = 999;
  let bestElev = P.approachY;
  for (let i = 0; i < HILL_TO_ABBEY_WAYPOINTS.length - 1; i++) {
    const a = HILL_TO_ABBEY_WAYPOINTS[i];
    const b = HILL_TO_ABBEY_WAYPOINTS[i + 1];
    const d = distToSegment(x, z, a.x, a.z, b.x, b.z);
    if (d < bestDist) {
      bestDist = d;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const lenSq = dx * dx + dz * dz || 1;
      const tProj = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / lenSq));
      bestElev = a.elevY + tProj * (b.elevY - a.elevY);
    }
  }
  return { dist: bestDist, targetElevY: bestElev };
}

export function aurelianAbbeyBridgeHeightAt(x: number): number | null {
  if (x < P.bridgeStartX || x > P.bridgeEndX) return null;
  const t = Math.max(0, Math.min(1, (x - P.bridgeStartX) / (P.bridgeEndX - P.bridgeStartX)));
  return (
    P.approachY +
    t * (P.courtyardY - P.approachY) +
    Math.sin(Math.PI * t) * P.bridgeCrownLift
  );
}
// #endregion

// ======================== TERRAIN SCULPTING ======================== \\
// #region Terrain Sculpting
/**
 * Summary: Shapes the Northeast cliffside approach plaza, shoreline channel, and offshore
 *          tidal granite island bedrock beneath Aurelian Sea-Abbey.
 */
export function aurelianAbbeyTerrainHeightAt(
  x: number,
  z: number,
  rawH: number
): number {
  let h = rawH;

  // 1. Coastal trail grading from East Watchtower ridge toward the cliff threshold
  if (x >= 178.0 && x <= 254.0 && z >= -556.0 && z <= -356.0) {
    const trailInfo = hillToAbbeyTrailInfoAt(x, z);
    if (trailInfo.dist < 8.5) {
      const startProtect = z < -374.0 ? smoothstep(-358.0, -374.0, z) : 1.0;
      const trailW = (1.0 - smoothstep(2.8, 8.5, trailInfo.dist)) * startProtect * 0.85;
      h = h * (1.0 - trailW) + trailInfo.targetElevY * trailW;
    }
  }

  // 2. Mainland Cliff Approach Ramp & Gatehouse Terrace (x=230..262, z=-554..-526 -> 24.0m)
  if (x >= 224.0 && x <= 272.0 && z >= -560.0 && z <= -520.0) {
    const zBand = 1.0 - smoothstep(9.0, 20.0, Math.abs(z - P.z));
    if (x <= P.approachMaxX + 2.0) {
      const xIn = smoothstep(225.0, P.approachRampEndX, x);
      const plazaH = P.approachY - 0.14;
      const w = Math.min(1, zBand * xIn);
      h = h * (1.0 - w) + plazaH * w;
    }
    // Sheer sea-cliff drop-off immediately east of x=260 into the deep tidal channel
    if (x > P.approachMaxX) {
      const cliffW = smoothstep(P.approachMaxX, 272.0, x) * zBand;
      h = h * (1.0 - cliffW) + (-7.2) * cliffW;
    }
  }

  // 3. Offshore Tidal Granite Island Bedrock (centered around 348, -540; keeps southern cove clear for sea quay!)
  const islDx = (x - 348.0) / 56.0;
  const islDz = (z - -544.0) / 48.0;
  const islR = Math.hypot(islDx, islDz);
  if (islR < 1.35) {
    // Submerge south-western cove around Quay (z > -504, x < 336) cleanly below sea level
    const inQuayCove = x >= 298.0 && x <= 338.0 && z >= -504.0 && z <= -472.0;
    if (inQuayCove) {
      const coveBed = -5.8;
      const coveW =
        smoothstep(298.0, 305.0, x) *
        (1.0 - smoothstep(331.0, 338.0, x)) *
        smoothstep(-504.0, -497.0, z) *
        (1.0 - smoothstep(-479.0, -472.0, z));
      h = Math.min(h, coveBed * coveW + h * (1.0 - coveW));
    } else if (x >= 306.0 && x <= 344.0 && z >= -528.0 && z <= -502.0) {
      // Sunken Nymphaeum grotto rock bed stays cleanly below 3.4m terrace & 2.05m Koi pool bed
      const nymFloor = 1.7;
      const nymW = 1.0 - smoothstep(1.0, 1.32, islR);
      h = h * (1.0 - nymW) + Math.min(h, nymFloor) * nymW;
    } else {
      const targetCore =
        x >= 346.0 ? 20.6 : x >= 306.0 ? 12.6 : 4.0;
      const rockLift = (1.0 - smoothstep(0.62, 1.24, islR)) * (targetCore + 7.2) - 7.2;
      h = Math.max(h, rockLift);
      // Clamp directly underneath constructed masonry so earth never clips floors
      if (x >= 307.0 && x <= 368.0 && z >= -568.5 && z <= -527.5) {
        h = Math.min(h, P.courtyardY - 0.9);
      }
      if (x >= 346.0 && x <= 394.5 && z >= -562.5 && z <= -517.5) {
        h = Math.min(h, P.cloisterY - 0.9);
      }
    }
  }

  return h;
}
// #endregion

// ======================== WATER BASIN QUERIES ======================== \\
// #region Water Basin Queries
export function aurelianAbbeyWaterSurfaceAt(
  x: number,
  z: number,
  currentY?: number
): number | null {
  // 1. Sunken Roman Nymphaeum Koi Pool (center 326, -515, r = 6.2, waterY = 3.55m)
  const nymDist = Math.hypot(x - P.nymphaeumPoolX, z - P.nymphaeumPoolZ);
  if (
    nymDist <= P.nymphaeumPoolR &&
    (currentY === undefined || (currentY >= 0.9 && currentY <= P.courtyardY - 1.5))
  ) {
    return P.nymphaeumPoolWaterY;
  }

  // 2. Upper Hanging Cloister Spring Basin (center 358, -540, r = 2.0, waterY = 22.35m)
  const wellDist = Math.hypot(x - P.cloisterWellX, z - P.cloisterWellZ);
  if (
    wellDist <= 1.85 &&
    (currentY === undefined || currentY >= P.cloisterY - 1.0)
  ) {
    return P.cloisterWellWaterY;
  }

  return null;
}
// #endregion

// ======================== WALKABLE DECKS, STAIRS & ROOFS ======================== \\
// #region Walkable Surfaces
export function aurelianAbbeyWalkableHeightAt(
  x: number,
  z: number,
  currentY?: number
): { readonly height: number; readonly surface: AbbeyWalkSurface } | null {
  if (Math.hypot(x - P.x, z - P.z) > P.zoneRadius + 16.0) return null;

  const preferHigher = (candidates: Array<{ height: number; surface: AbbeyWalkSurface }>) => {
    if (candidates.length === 0) return null;
    if (candidates.length === 1) return candidates[0];
    if (currentY === undefined) {
      return candidates.reduce((a, b) => (b.height > a.height ? b : a));
    }
    let best = candidates[0];
    let bestDelta = Math.abs(best.height - currentY);
    for (let i = 1; i < candidates.length; i++) {
      const c = candidates[i];
      const delta = Math.abs(c.height - currentY);
      if (c.height <= currentY + 1.45 && delta < bestDelta) {
        best = c;
        bestDelta = delta;
      }
    }
    return best;
  };

  const candidates: Array<{ height: number; surface: AbbeyWalkSurface }> = [];

  // 1. Mainland Cliff Threshold Approach Plaza (x=246..260, z=-549..-531) & Approach Ramp (x=230..246)
  if (
    x >= P.approachMinX &&
    x <= P.approachMaxX &&
    z >= P.approachMinZ &&
    z <= P.approachMaxZ
  ) {
    candidates.push({ height: P.approachY, surface: 'bridge' });
  } else if (
    x >= P.approachRampStartX &&
    x < P.approachRampEndX &&
    z >= -545.0 &&
    z <= -535.0
  ) {
    const tRamp = (x - P.approachRampStartX) / (P.approachRampEndX - P.approachRampStartX);
    const rampY = 26.8 + tRamp * (P.approachY - 26.8);
    candidates.push({ height: rampY, surface: 'bridge' });
  }

  // 2. 5-Arch Coastal Sea-Viaduct Bridge (x=260..308, z=-540 +- 3.8)
  if (x >= P.bridgeStartX && x <= P.bridgeEndX && Math.abs(z - P.z) <= P.bridgeHalfW) {
    const bh = aurelianAbbeyBridgeHeightAt(x);
    if (bh !== null) {
      candidates.push({ height: bh, surface: 'bridge' });
    }
  }

  // 3. Bell-Spire Summit Deck (y = 33.4m) with Ladder Hatch Cutout around (364, -549.5)
  const spireD = Math.hypot(x - P.bellSpireX, z - P.bellSpireZ);
  if (spireD <= P.bellSpireRadius) {
    const inHatch =
      Math.abs(x - AURELIAN_ABBEY_LADDER.ladderX) <= 1.25 &&
      z >= AURELIAN_ABBEY_LADDER.ladderZ - 1.1 &&
      z <= AURELIAN_ABBEY_LADDER.ladderZ + 1.35;
    if (!inHatch) {
      candidates.push({ height: P.bellSpireDeckY, surface: 'tower' });
    }
  }

  // 4. High Abbey Nave Roof (walkable/landable for glider/flying) & Nave Interior Floor (y = 22.2m)
  if (x >= P.naveMinX && x <= P.naveMaxX && z >= P.naveMinZ && z <= P.naveMaxZ) {
    candidates.push({ height: P.naveFloorY, surface: 'cabin' });
  }

  // 5. Suspended Hanging Cloister Garden Terrace (x=346..370, z=-562..-518, y=22.0m)
  if (
    x >= P.cloisterMinX &&
    x <= P.cloisterMaxX &&
    z >= P.cloisterMinZ &&
    z <= P.cloisterMaxZ
  ) {
    const wellD = Math.hypot(x - P.cloisterWellX, z - P.cloisterWellZ);
    if (wellD >= 1.75) {
      candidates.push({ height: P.cloisterY, surface: 'bridge' });
    } else {
      candidates.push({ height: P.cloisterY - 0.45, surface: 'bridge' });
    }
  }

  // 6. Grand Degre Monumental Staircase (x=330..346, z=-544.5..-535.5, 14.0m -> 22.0m)
  if (
    x >= P.grandDegreMinX &&
    x <= P.grandDegreMaxX &&
    z >= P.grandDegreMinZ &&
    z <= P.grandDegreMaxZ
  ) {
    const tStair = (x - P.grandDegreMinX) / (P.grandDegreMaxX - P.grandDegreMinX);
    candidates.push({
      height: P.courtyardY + tStair * (P.cloisterY - P.courtyardY),
      surface: 'bridge',
    });
  }

  // 7. Outer Rampart Walk (y = 18.2m) & Rampart Stair (x=309..313.5, z=-556..-545)
  if (
    x >= P.rampartStairXMin &&
    x <= P.rampartStairXMax &&
    z >= P.rampartStairTopZ &&
    z <= P.rampartStairFootZ
  ) {
    const tRampart = (P.rampartStairFootZ - z) / (P.rampartStairFootZ - P.rampartStairTopZ);
    candidates.push({
      height: P.courtyardY + tRampart * (P.rampartY - P.courtyardY),
      surface: 'bridge',
    });
  }
  if (
    (x >= P.westRampartMinX &&
      x <= P.westRampartMaxX &&
      z >= P.westRampartMinZ &&
      z <= P.westRampartMaxZ) ||
    (x >= P.northRampartMinX &&
      x <= P.northRampartMaxX &&
      z >= P.northRampartMinZ &&
      z <= P.northRampartMaxZ)
  ) {
    candidates.push({ height: P.rampartY, surface: 'bridge' });
  }

  // 8. Scriptorium Floor (y = 14.2m) & Outer Tidal Courtyard (x=308..368, z=-568..-528, y=14.0m)
  if (
    x >= P.scriptoriumMinX &&
    x <= P.scriptoriumMaxX &&
    z >= P.scriptoriumMinZ &&
    z <= P.scriptoriumMaxZ
  ) {
    candidates.push({ height: P.scriptoriumFloorY, surface: 'cabin' });
    candidates.push({ height: P.scriptoriumRoofY, surface: 'cabin' });
  } else if (
    x >= P.courtyardMinX &&
    x <= P.courtyardMaxX &&
    z >= P.courtyardMinZ &&
    z <= P.courtyardMaxZ
  ) {
    candidates.push({ height: P.courtyardY, surface: 'bridge' });
  }

  // 9. Long Coastal Stair linking Nymphaeum (z=-504, y=3.4m) up to Courtyard (z=-528, y=14.0m)
  if (
    x >= P.coastalStairMinX &&
    x <= P.coastalStairMaxX &&
    z >= P.coastalStairTopZ &&
    z <= P.coastalStairFootZ
  ) {
    const tCoastal = (P.coastalStairFootZ - z) / (P.coastalStairFootZ - P.coastalStairTopZ);
    candidates.push({
      height: P.nymphaeumY + tCoastal * (P.courtyardY - P.nymphaeumY),
      surface: 'bridge',
    });
  }

  // 10. Sunken Roman Nymphaeum Terrace & Koi Pool Bed (y=3.4m / 2.05m)
  if (
    x >= P.nymphaeumMinX &&
    x <= P.nymphaeumMaxX &&
    z >= P.nymphaeumMinZ &&
    z <= P.nymphaeumMaxZ
  ) {
    const poolD = Math.hypot(x - P.nymphaeumPoolX, z - P.nymphaeumPoolZ);
    if (poolD <= P.nymphaeumPoolR) {
      candidates.push({ height: P.nymphaeumPoolBedY, surface: 'bridge' });
    } else {
      candidates.push({ height: P.nymphaeumY, surface: 'bridge' });
    }
  }

  // 11. Quay-to-Nymphaeum Step Stair (z=-504..-492, y=1.8m..3.4m) & Tidal Ship Quay (y=1.8m)
  if (
    x >= P.quayStairXMin &&
    x <= P.quayStairXMax &&
    z >= P.quayStairTopZ &&
    z <= P.quayStairFootZ
  ) {
    const tQuay = (P.quayStairFootZ - z) / (P.quayStairFootZ - P.quayStairTopZ);
    candidates.push({
      height: P.quayY + tQuay * (P.nymphaeumY - P.quayY),
      surface: 'bridge',
    });
  }
  if (x >= P.quayMinX && x <= P.quayMaxX && z >= P.quayMinZ && z <= P.quayMaxZ) {
    candidates.push({ height: P.quayY, surface: 'pier' });
  }

  return preferHigher(candidates);
}

/** Weatherproof interior roof heights for Scriptorium and High Abbey Nave. */
export function aurelianAbbeyRoofHeightAt(x: number, z: number): number | null {
  if (
    x >= P.scriptoriumMinX &&
    x <= P.scriptoriumMaxX &&
    z >= P.scriptoriumMinZ &&
    z <= P.scriptoriumMaxZ
  ) {
    return P.scriptoriumRoofY;
  }
  if (x >= P.naveMinX && x <= P.naveMaxX && z >= P.naveMinZ && z <= P.naveMaxZ) {
    return P.naveRoofY;
  }
  return null;
}

/** Excludes alpine snow on warm coastal travertine Abbey & approach headland. */
export function isInsideAurelianAbbeyNoSnowZone(x: number, z: number): boolean {
  return Math.hypot(x - 322.0, z - P.z) <= 104.0;
}
// #endregion

// ======================== MINIMAP SURFACE COLORS ======================== \\
// #region Minimap Surface Colors
export function aurelianAbbeyMinimapColorAt(
  x: number,
  z: number
): [number, number, number] | null {
  if (Math.hypot(x - 322.0, z - P.z) > 106.0 && hillToAbbeyTrailInfoAt(x, z).dist > 4.2) {
    return null;
  }
  if (x >= P.naveMinX && x <= P.naveMaxX && z >= P.naveMinZ && z <= P.naveMaxZ) {
    return [186, 154, 108]; // Gilded Basilica Nave Stone Roof
  }
  if (Math.hypot(x - P.bellSpireX, z - P.bellSpireZ) <= P.bellSpireRadius) {
    return [242, 198, 92]; // Bell-Spire Gold Crown
  }
  if (x >= P.cloisterMinX && x <= P.cloisterMaxX && z >= P.cloisterMinZ && z <= P.cloisterMaxZ) {
    if (Math.hypot(x - P.cloisterWellX, z - P.cloisterWellZ) <= 2.4) return [42, 178, 212];
    return [112, 168, 96]; // Hanging Cloister Gardens
  }
  if (x >= P.grandDegreMinX && x <= P.grandDegreMaxX && z >= P.grandDegreMinZ && z <= P.grandDegreMaxZ) {
    return [224, 212, 186]; // Grand Degre Steps
  }
  if (x >= P.scriptoriumMinX && x <= P.scriptoriumMaxX && z >= P.scriptoriumMinZ && z <= P.scriptoriumMaxZ) {
    return [154, 108, 76]; // Scriptorium Terracotta Roof
  }
  if (x >= P.courtyardMinX && x <= P.courtyardMaxX && z >= P.courtyardMinZ && z <= P.courtyardMaxZ) {
    return [214, 204, 182]; // Tidal Courtyard Travertine
  }
  if (x >= P.nymphaeumMinX && x <= P.nymphaeumMaxX && z >= P.nymphaeumMinZ && z <= P.nymphaeumMaxZ) {
    if (Math.hypot(x - P.nymphaeumPoolX, z - P.nymphaeumPoolZ) <= P.nymphaeumPoolR) {
      return [38, 188, 214]; // Turquoise Nymphaeum Koi Pool
    }
    return [226, 218, 202]; // Nymphaeum Marble Colonnade
  }
  if (x >= P.quayMinX && x <= P.quayMaxX && z >= P.quayMinZ && z <= P.quayMaxZ) {
    return [168, 152, 126]; // Sea Quay Pier
  }
  if (x >= P.bridgeStartX && x <= P.bridgeEndX && Math.abs(z - P.z) <= P.bridgeHalfW + 0.5) {
    return [220, 208, 184]; // 5-Arch Sea Viaduct
  }
  if (x >= P.approachRampStartX && x <= P.approachMaxX && z >= P.approachMinZ && z <= P.approachMaxZ) {
    return [206, 196, 174]; // Cliff Threshold Plaza
  }
  if (hillToAbbeyTrailInfoAt(x, z).dist <= 3.2) {
    return [196, 178, 146]; // Coastal Lantern Road
  }
  return null;
}
// #endregion
