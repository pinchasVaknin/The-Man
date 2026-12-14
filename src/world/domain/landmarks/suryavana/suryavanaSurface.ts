// ============================================================================
// MODULE: World / Domain / Landmarks / Suryavana / Surface & Terrain Math
// DESIGN: Pure analytical heightfield sculpting, Amber Pilgrim Way, Ascent Ramp,
//         4-tier Chand-Baori Sunken Stepwell pit & criss-cross stairways, emerald
//         mirror-pool water surface, 2-story Hawa Mahal interior stair/roof,
//         walkable Samrat Yantra Sundial ramp, open Minaret ladder hatch, and
//         minimap palette (SRP)
// SUMMARY: Shapes the Far-West Sun-Mesa pedestal and deep sunken stepwell pit,
//          clamps bedrock beneath interiors and subterranean grotto floors, and
//          provides 1:1 walkable surface, roof, water, and trail height queries.
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import { distToSegment, smoothstep } from '../../noiseAndMath';
import {
  SURYAVANA_APPROACH_WAYPOINTS,
  SURYAVANA_LADDER,
  SURYAVANA_POS,
} from './suryavanaLayout';
// #endregion

// ======================== CONSTANTS & TYPES ======================== \\
// #region Constants & Types
const P = SURYAVANA_POS;
export type SuryavanaWalkSurface = 'ground' | 'bridge' | 'tower' | 'cabin' | 'pier';
// #endregion

// ======================== TRAIL & RAMP GEOMETRY ======================== \\
// #region Trail & Ramp Geometry
function closestPolylineInfo(
  x: number,
  z: number,
  pts: ReadonlyArray<{ readonly x: number; readonly z: number; readonly elevY: number }>
): { readonly dist: number; readonly targetElevY: number } {
  let bestDist = 999;
  let bestElev = pts[0].elevY;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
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

export function suryavanaTrailInfoAt(
  x: number,
  z: number
): { readonly dist: number; readonly targetElevY: number } {
  if (x < -784.0 || x > -510.0 || z < 285.0 || z > 335.0) {
    return { dist: 999, targetElevY: P.rampFootY };
  }
  return closestPolylineInfo(x, z, SURYAVANA_APPROACH_WAYPOINTS);
}

/** East Ascent Ceremonial Ramp elevation from x=-778 (2.4m) to x=-804 (14.0m). */
export function suryavanaAscentRampHeightAt(x: number): number | null {
  if (x > P.rampFootX || x < P.rampTopX) return null;
  const t = Math.max(0, Math.min(1, (P.rampFootX - x) / (P.rampFootX - P.rampTopX)));
  return P.rampFootY + t * (P.plazaY - P.rampFootY);
}

/** Walkable Samrat Yantra Sundial Gnomon Staircase elevation from x=-898 (14.0m) to x=-930 (30.0m). */
export function suryavanaSundialRampHeightAt(x: number): number | null {
  if (x > P.sundialStartX || x < P.sundialTopX) return null;
  const t = Math.max(0, Math.min(1, (P.sundialStartX - x) / (P.sundialStartX - P.sundialTopX)));
  return P.plazaY + t * (P.sundialSummitY - P.plazaY);
}
// #endregion

// ======================== TERRAIN SCULPTING ======================== \\
// #region Terrain Sculpting
/**
 * Summary: Shapes the Amber Pilgrim Way trail, elevates the Far-West Crimson Sun-Mesa,
 *          carves out the 12m deep Chand-Baori Stepwell canyon pit so bedrock never clips
 *          subterranean galleries or pool water, and clamps floors under interiors.
 */
export function suryavanaTerrainHeightAt(x: number, z: number, rawH: number): number {
  let h = rawH;

  // 1. Amber Caravan Pilgrim Way Trail west from Desert Pyramid (-515, 300) -> (-778, 315)
  if (x >= -784.0 && x <= -512.0 && z >= 286.0 && z <= 334.0) {
    const trail = closestPolylineInfo(x, z, SURYAVANA_APPROACH_WAYPOINTS);
    if (trail.dist < 10.5) {
      const w = 1.0 - smoothstep(3.4, 10.5, trail.dist);
      h = h * (1.0 - w * 0.92) + trail.targetElevY * (w * 0.92);
    }
  }

  // 2. Crimson Sun-Mesa Plateau beneath the entire Suryavana Compound (x=-965..-760, z=235..410)
  if (x >= -968.0 && x <= -760.0 && z >= 235.0 && z <= 410.0) {
    // Rectangular signed distance outside the core mesa compound
    const outX = Math.max(0, -943.0 - x, x - (-803.0));
    const outZ = Math.max(0, 258.0 - z, z - 383.0);
    const edgeDist = Math.hypot(outX, outZ);
    if (edgeDist < 28.0) {
      const rampCorridor = x >= -804.5 && Math.abs(z - P.z) <= 15.0;
      const mesaW = 1.0 - smoothstep(0.0, 26.0, edgeDist);
      const targetMesa = rampCorridor
        ? (suryavanaAscentRampHeightAt(Math.max(P.rampTopX, Math.min(P.rampFootX, x))) ?? P.rampFootY) - 0.55
        : P.plazaY - 0.45;
      h = h * (1.0 - mesaW) + targetMesa * mesaW;
    }

    // Wide flat paved arrival forecourt pad beneath East Ramp foot & flanking Chhatris (-782..-764, z=301..329)
    if (x >= -782.0 && x <= -762.0 && z >= 299.0 && z <= 331.0) {
      const padOutX = Math.max(0, -778.5 - x, x - (-768.0));
      const padOutZ = Math.max(0, 305.0 - z, z - 325.0);
      const padDist = Math.hypot(padOutX, padOutZ);
      const padW = 1.0 - smoothstep(0.0, 5.5, padDist);
      h = h * (1.0 - padW) + (P.rampFootY - 0.15) * padW;
    }

    // Wide canyon clearance beneath the East Ascent Ramp and its stone cheek walls
    if (x >= -806.0 && x <= -776.5 && Math.abs(z - P.z) <= 14.5) {
      const rampY = suryavanaAscentRampHeightAt(Math.max(P.rampTopX, Math.min(P.rampFootX, x))) ?? P.rampFootY;
      const rampZBlend = 1.0 - smoothstep(7.5, 14.5, Math.abs(z - P.z));
      const desired = rampY - 0.55;
      h = Math.min(h, desired * rampZBlend + h * (1.0 - rampZBlend));
      h = h * (1.0 - rampZBlend) + desired * rampZBlend;
    }

    // 3. Carve the 12.4m-deep Chand-Baori Stepwell Canyon Pit cleanly down to poolBedY with zero corner clipping
    if (x >= P.pitMinX - 3.5 && x <= P.pitMaxX + 3.5 && z >= P.pitMinZ - 3.5 && z <= P.pitMaxZ + 3.5) {
      const dxIn = Math.min(x - P.pitMinX, P.pitMaxX - x);
      const dzIn = Math.min(z - P.pitMinZ, P.pitMaxZ - z);
      const wallMargin = Math.min(dxIn, dzIn);
      if (wallMargin >= -0.4) {
        h = P.poolBedY - 0.15;
      } else {
        const edgeFade = smoothstep(-3.5, -0.4, wallMargin);
        h = Math.min(h, (P.plazaY - 0.45) * (1.0 - edgeFade) + (P.poolBedY - 0.15) * edgeFade);
      }
    }

    // Keep bedrock cleanly below North Mahal Ground Floor & South Vault Ground Floor
    if (x >= P.mahalMinX - 1.0 && x <= P.mahalMaxX + 1.0 && z >= P.mahalMinZ - 1.0 && z <= P.mahalMaxZ + 1.0) {
      h = Math.min(h, P.mahalFloorY - 0.28);
    }
    if (x >= P.vaultMinX - 1.0 && x <= P.vaultMaxX + 1.0 && z >= P.vaultMinZ - 1.0 && z <= P.vaultMaxZ + 1.0) {
      h = Math.min(h, P.vaultFloorY - 0.28);
    }
  }

  return h;
}
// #endregion

// ======================== WATER & WALKABLE SURFACES ======================== \\
// #region Water & Walkable Surfaces
export function suryavanaWaterSurfaceAt(
  x: number,
  z: number,
  currentY?: number
): number | null {
  if (
    x >= P.poolMinX &&
    x <= P.poolMaxX &&
    z >= P.poolMinZ &&
    z <= P.poolMaxZ &&
    (currentY === undefined || currentY <= P.poolWaterY + 3.2)
  ) {
    return P.poolWaterY;
  }
  return null;
}

/**
 * Summary: Computes the walkable deck, ramp, stair, gallery, and floor elevation inside Suryavana,
 *          or returns null outside the complex structures.
 */
export function suryavanaWalkableHeightAt(
  x: number,
  z: number,
  currentY?: number
): { readonly height: number; readonly surface: SuryavanaWalkSurface } | null {
  // Fast coarse reject
  if (x < -945.0 || x > -776.0 || z < 256.0 || z > 385.0) {
    return null;
  }

  const candidates: Array<{ height: number; surface: SuryavanaWalkSurface }> = [];
  const pushIfReachable = (height: number, surface: SuryavanaWalkSurface) => {
    if (currentY === undefined || height <= currentY + 1.75) {
      candidates.push({ height, surface });
    }
  };

  // 1. East Ascent Ceremonial Ramp (x=-804..-778, z=310..320)
  if (x >= P.rampTopX - 0.4 && x <= P.rampFootX + 0.4 && Math.abs(z - P.z) <= P.rampHalfW + 0.3) {
    const ry = suryavanaAscentRampHeightAt(Math.max(P.rampTopX, Math.min(P.rampFootX, x)));
    if (ry !== null) pushIfReachable(ry, 'bridge');
  }

  // 2. East Arrival Forecourt Promenade (x=-836..-804, z=291..339)
  if (x >= P.forecourtMinX && x <= P.forecourtMaxX && z >= P.forecourtMinZ && z <= P.forecourtMaxZ) {
    pushIfReachable(P.plazaY, 'ground');
  }

  // 3. Stepwell Upper Rim Veranda Promenade (x=-896..-830, z=285..345 minus open pit x=-884..-836, z=295..335)
  const inOuterRim = x >= P.rimMinX && x <= P.rimMaxX && z >= P.rimMinZ && z <= P.rimMaxZ;
  const inPitOpening = x > P.pitMinX && x < P.pitMaxX && z > P.pitMinZ && z < P.pitMaxZ;
  if (inOuterRim && !inPitOpening) {
    pushIfReachable(P.plazaY, 'ground');
  }

  // 4. Chand-Baori Sunken Stepwell Concentric Walkaround Galleries & Criss-Cross Stair Flights
  if (x >= P.pitMinX && x <= P.pitMaxX && z >= P.pitMinZ && z <= P.pitMaxZ) {
    // Flight A (Rim 14.0m -> Gallery 1 11.2m): North z=295..299 & South z=331..335 along x=-852..-842
    if (
      x >= -852.0 &&
      x <= -842.0 &&
      ((z >= 295.0 && z <= 299.0) || (z >= 331.0 && z <= 335.0))
    ) {
      const t = Math.max(0, Math.min(1, (-842.0 - x) / 10.0));
      pushIfReachable(P.plazaY + t * (P.gal1Y - P.plazaY), 'bridge');
    } else if (
      x < P.gal1InnerMinX ||
      x > P.gal1InnerMaxX ||
      z < P.gal1InnerMinZ ||
      z > P.gal1InnerMaxZ
    ) {
      pushIfReachable(P.gal1Y, 'ground');
    }

    // Flight B (Gallery 1 11.2m -> Gallery 2 8.4m): North z=299..303 & South z=327..331 along x=-864..-854
    if (
      x >= -864.0 &&
      x <= -854.0 &&
      ((z >= 299.0 && z <= 303.0) || (z >= 327.0 && z <= 331.0))
    ) {
      const t = Math.max(0, Math.min(1, (-854.0 - x) / 10.0));
      pushIfReachable(P.gal1Y + t * (P.gal2Y - P.gal1Y), 'bridge');
    } else if (
      x >= P.gal1InnerMinX &&
      x <= P.gal1InnerMaxX &&
      z >= P.gal1InnerMinZ &&
      z <= P.gal1InnerMaxZ &&
      (x < P.gal2InnerMinX || x > P.gal2InnerMaxX || z < P.gal2InnerMinZ || z > P.gal2InnerMaxZ)
    ) {
      pushIfReachable(P.gal2Y, 'ground');
    }

    // Flight C (Gallery 2 8.4m -> Gallery 3 5.6m): North z=303..307 & South z=323..327 along x=-872..-864
    if (
      x >= -872.0 &&
      x <= -864.0 &&
      ((z >= 303.0 && z <= 307.0) || (z >= 323.0 && z <= 327.0))
    ) {
      const t = Math.max(0, Math.min(1, (-864.0 - x) / 8.0));
      pushIfReachable(P.gal2Y + t * (P.gal3Y - P.gal2Y), 'bridge');
    } else if (
      x >= P.gal2InnerMinX &&
      x <= P.gal2InnerMaxX &&
      z >= P.gal2InnerMinZ &&
      z <= P.gal2InnerMaxZ &&
      (x < P.gal3InnerMinX || x > P.gal3InnerMaxX || z < P.gal3InnerMinZ || z > P.gal3InnerMaxZ)
    ) {
      pushIfReachable(P.gal3Y, 'ground');
    }

    // Flight D (Gallery 3 5.6m -> Jal Mandir Water-Edge Quay 3.5m): West North/South x=-875..-868.5
    if (x >= -875.0 && x <= -868.5 && z >= 303.0 && z <= 307.5) {
      const t = Math.max(0, Math.min(1, (z - 303.0) / 4.5));
      pushIfReachable(P.gal3Y + t * (P.jalMandirY - P.gal3Y), 'bridge');
    }
    if (x >= -875.0 && x <= -868.5 && z >= 322.5 && z <= 327.0) {
      const t = Math.max(0, Math.min(1, (327.0 - z) / 4.5));
      pushIfReachable(P.gal3Y + t * (P.jalMandirY - P.gal3Y), 'bridge');
    }

    // West Jal Mandir Subterranean Sanctuary Quay (x=-881..-868.5, z=306..324, y=3.5m)
    if (
      x >= P.jalMandirMinX &&
      x <= P.jalMandirMaxX &&
      z >= P.jalMandirMinZ &&
      z <= P.jalMandirMaxZ
    ) {
      pushIfReachable(P.jalMandirY, 'pier');
    }

    // Submerged Pool Bed inside Mirror Pool (x=-868.5..-848.5, z=307.5..322.5)
    if (x >= P.poolMinX && x <= P.poolMaxX && z >= P.poolMinZ && z <= P.poolMaxZ) {
      pushIfReachable(P.poolBedY, 'ground');
    }
  }

  // 5. North Wing: 2-Story Hawa Mahal / Diwan-i-Khas Palace (x=-884..-846, z=259..285)
  if (x >= P.mahalMinX && x <= P.mahalMaxX && z >= P.mahalMinZ && z <= P.mahalMaxZ) {
    // Ground floor
    pushIfReachable(P.mahalFloorY, 'cabin');
    // East Interior Grand Staircase (x=-853..-847, z=264..278, rising 14.2m -> 21.8m as z decreases from 278 to 264)
    if (x >= -853.0 && x <= -847.0 && z >= 264.0 && z <= 278.0) {
      const stT = Math.max(0, Math.min(1, (278.0 - z) / 14.0));
      pushIfReachable(P.mahalFloorY + stT * (P.mahalRoofY - P.mahalFloorY), 'bridge');
    }
    // 2nd Floor Roof Viewing Terrace (leaving East Stairwell cutout x=-853..-847, z=265..278 open for climbing!)
    const inStairwellCutout = x >= -853.0 && x <= -847.0 && z >= 265.0 && z <= 278.0;
    if (!inStairwellCutout) {
      pushIfReachable(P.mahalRoofY, 'cabin');
    }
  }

  // 6. West Wing: Samrat Yantra Sundial Terrace, Gnomon Ramp & Nakshatra Minaret Watchtower
  if (x >= P.obsMinX && x <= P.obsMaxX && z >= P.obsMinZ && z <= P.obsMaxZ) {
    pushIfReachable(P.plazaY, 'ground');
  }
  // Walkable Samrat Yantra Sundial Staircase (x=-930..-898, z=315 +- 2.6)
  if (x >= P.sundialTopX - 0.2 && x <= P.sundialStartX + 0.2 && Math.abs(z - P.z) <= P.sundialHalfW + 0.2) {
    const sy = suryavanaSundialRampHeightAt(Math.max(P.sundialTopX, Math.min(P.sundialStartX, x)));
    if (sy !== null) pushIfReachable(sy, 'bridge');
  }
  // Summit Horology Deck (x=-939..-930, z=310..320)
  if (
    x >= P.sundialSummitMinX &&
    x <= P.sundialSummitMaxX &&
    z >= P.sundialSummitMinZ &&
    z <= P.sundialSummitMaxZ
  ) {
    pushIfReachable(P.sundialSummitY, 'tower');
  }
  // Nakshatra Minaret Watchtower Top Deck (with open ladder hatch around ladderX/Z!)
  const distMinaret = Math.hypot(x - P.minaretX, z - P.minaretZ);
  if (distMinaret <= P.minaretRadius) {
    const overHatch =
      Math.hypot(x - SURYAVANA_LADDER.ladderX, z - SURYAVANA_LADDER.ladderZ) <= 1.25;
    if (!overHatch || (currentY !== undefined && currentY >= P.minaretDeckY - 0.6)) {
      pushIfReachable(P.minaretDeckY, 'tower');
    }
  }

  // 7. South Wing: Chahar Bagh Botanical Terrace & Garbhagriha Solar Vault
  if (x >= P.gardenMinX && x <= P.gardenMaxX && z >= P.gardenMinZ && z <= P.gardenMaxZ) {
    pushIfReachable(P.plazaY, 'ground');
  }
  if (x >= P.vaultMinX && x <= P.vaultMaxX && z >= P.vaultMinZ && z <= P.vaultMaxZ) {
    pushIfReachable(P.vaultFloorY, 'cabin');
  }

  if (candidates.length === 0) return null;
  let best = candidates[0];
  for (let i = 1; i < candidates.length; i++) {
    if (candidates[i].height > best.height) {
      best = candidates[i];
    }
  }
  return best;
}

export function suryavanaRoofHeightAt(x: number, z: number): number | null {
  // Hawa Mahal Ground Floor Ceiling (except open stairwell cutout)
  if (x >= P.mahalMinX && x <= P.mahalMaxX && z >= P.mahalMinZ && z <= P.mahalMaxZ) {
    if (!(x >= -853.0 && x <= -847.0 && z >= 265.0 && z <= 278.0)) {
      return P.mahalRoofY;
    }
  }
  // South Garbhagriha Vault Roof
  if (x >= P.vaultMinX && x <= P.vaultMaxX && z >= P.vaultMinZ && z <= P.vaultMaxZ) {
    return P.vaultRoofY;
  }
  // Nakshatra Minaret Ceiling (except open ladder hatch)
  if (Math.hypot(x - P.minaretX, z - P.minaretZ) <= P.minaretRadius - 0.2) {
    if (Math.hypot(x - SURYAVANA_LADDER.ladderX, z - SURYAVANA_LADDER.ladderZ) > 1.25) {
      return P.minaretDeckY;
    }
  }
  // Subterranean Jal Mandir Grotto Canopy
  if (
    x >= P.jalMandirMinX &&
    x <= P.jalMandirMaxX &&
    z >= P.jalMandirMinZ &&
    z <= P.jalMandirMaxZ
  ) {
    return P.jalMandirY + 6.0;
  }
  return null;
}
// #endregion

// ======================== MINIMAP PALETTE ======================== \\
// #region Minimap Palette
export function suryavanaMinimapColorAt(
  x: number,
  z: number
): [number, number, number] | null {
  // Amber Caravan Pilgrim Way road ribbon
  const trail = suryavanaTrailInfoAt(x, z);
  if (trail.dist < 4.5) {
    return [186, 114, 72];
  }

  if (x < -946.0 || x > -776.0 || z < 256.0 || z > 385.0) {
    return null;
  }

  // East Ascent Ramp
  if (x >= P.rampTopX && x <= P.rampFootX && Math.abs(z - P.z) <= P.rampHalfW) {
    return [192, 92, 66];
  }

  // Mirror Pool Emerald Turquoise
  if (x >= P.poolMinX && x <= P.poolMaxX && z >= P.poolMinZ && z <= P.poolMaxZ) {
    return [24, 152, 136];
  }

  // Stepwell Pit Stepped Crimson Masonry
  if (x >= P.pitMinX && x <= P.pitMaxX && z >= P.pitMinZ && z <= P.pitMaxZ) {
    return [162, 68, 52];
  }

  // Hawa Mahal Crimson-Rose & Gilded Cupola Roofline
  if (x >= P.mahalMinX && x <= P.mahalMaxX && z >= P.mahalMinZ && z <= P.mahalMaxZ) {
    return [212, 112, 92];
  }

  // Samrat Yantra White-Marble Calibration Sundial & Terrace
  if (x >= P.sundialSummitMinX && x <= P.sundialStartX && Math.abs(z - P.z) <= 5.5) {
    return [238, 224, 198];
  }
  if (Math.hypot(x - P.minaretX, z - P.minaretZ) <= P.minaretRadius) {
    return [222, 168, 86];
  }

  // Garbhagriha Vault
  if (x >= P.vaultMinX && x <= P.vaultMaxX && z >= P.vaultMinZ && z <= P.vaultMaxZ) {
    return [174, 74, 54];
  }

  // South Botanical Terrace
  if (x >= P.gardenMinX && x <= P.gardenMaxX && z >= P.gardenMinZ && z <= P.gardenMaxZ) {
    return [92, 148, 84];
  }

  // Forecourt, Rim & Observatory Sandstone Plaza
  if (
    (x >= P.obsMinX && x <= P.forecourtMaxX && z >= P.rimMinZ && z <= P.rimMaxZ) ||
    (x >= P.forecourtMinX && x <= P.forecourtMaxX && z >= P.forecourtMinZ && z <= P.forecourtMaxZ)
  ) {
    return [202, 118, 86];
  }

  return null;
}
// #endregion
