// ============================================================================
// MODULE: World / Domain / Landmarks / Hrafnsgorge / Surface & Terrain Math
// DESIGN: Pure analytical heightfield sculpting, Basalt Pilgrim Way, Suspended Gorge Bridge,
//         geothermal emerald crater lagoon, multi-tier stairs/galleries/sky-bridge,
//         open spire hatch, interior bedrock clamps, no-snow thermal zone, and minimap (SRP)
// SUMMARY: Shapes the North-Northwest Basalt Pilgrim trail, deepens the steaming emerald
//          geothermal crater lagoon beneath the suspended bridge, raises the surrounding
//          hexagonal basalt cliff amphitheater, clamps bedrock cleanly beneath constructed
//          interiors and hanging galleries, and exposes 1:1 walkable surface & water queries.
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import { distToSegment, fbm2D, smoothstep } from '../../noiseAndMath';
import {
  HRAFNSGORGE_APPROACH_WAYPOINTS,
  HRAFNSGORGE_LADDER,
  HRAFNSGORGE_POS,
} from './hrafnsgorgeLayout';
// #endregion

// ======================== CONSTANTS & TYPES ======================== \\
// #region Constants & Types
const P = HRAFNSGORGE_POS;
export type HrafnWalkSurface = 'ground' | 'bridge' | 'tower' | 'cabin' | 'pier';
// #endregion

// ======================== TRAIL & BRIDGE GEOMETRY ======================== \\
// #region Trail & Bridge Geometry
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

export function hrafnsgorgeTrailInfoAt(
  x: number,
  z: number
): { readonly dist: number; readonly targetElevY: number } {
  if (x < -430.0 || x > -380.0 || z < -726.0 || z > -320.0) {
    return { dist: 999, targetElevY: 28.4 };
  }
  return closestPolylineInfo(x, z, HRAFNSGORGE_APPROACH_WAYPOINTS);
}

/** Smoothly cambered Suspended Iron-Cedar Bridge deck elevation from z=-734 (28.4m) to z=-770 (31.2m). */
export function hrafnsgorgeBridgeHeightAt(z: number): number | null {
  if (z > P.bridgeStartZ || z < P.bridgeEndZ) return null;
  const span = P.bridgeStartZ - P.bridgeEndZ; // 36m
  const t = Math.max(0, Math.min(1, (P.bridgeStartZ - z) / span));
  return P.forecourtY + t * (P.plazaY - P.forecourtY) + Math.sin(Math.PI * t) * P.bridgeCrownLift;
}
// #endregion

// ======================== TERRAIN SCULPTING ======================== \\
// #region Terrain Sculpting
/**
 * Summary: Sculpted Basalt Pilgrim Way trail, South Gorge Forecourt, steaming emerald crater
 *          lagoon, central basalt citadel pillar base, and towering basalt gorge rim cliffs.
 */
export function hrafnsgorgeTerrainHeightAt(x: number, z: number, rawH: number): number {
  let h = rawH;

  // 1. Basalt Pilgrim Way Trail branching NNW from Hotspring road (-395, -326) -> (-410, -720)
  if (x >= -428.0 && x <= -382.0 && z >= -726.0 && z <= -324.0) {
    const trail = closestPolylineInfo(x, z, HRAFNSGORGE_APPROACH_WAYPOINTS);
    if (trail.dist < 10.5) {
      const w = 1.0 - smoothstep(3.4, 10.5, trail.dist);
      h = h * (1.0 - w * 0.92) + trail.targetElevY * (w * 0.92);
    }
  }

  // 2. South Gorge Forecourt Headland under Porte Hrafn Gatehouse (x=-424..-396, z=-736..-718)
  if (x >= -428.0 && x <= -392.0 && z >= -740.0 && z <= -714.0) {
    const foreW =
      (1.0 - smoothstep(10.0, 18.0, Math.abs(x - P.x))) *
      smoothstep(-714.0, -720.0, z) *
      (1.0 - smoothstep(-733.5, -740.0, z));
    h = h * (1.0 - foreW) + (P.forecourtY - 0.18) * foreW;
  }

  // 3. Geothermal Emerald Crater Basin & Basalt Cliff Amphitheater centered at (-410, -802)
  const crDx = (x - P.craterCenterX) / 56.0;
  const crDz = (z - P.craterCenterZ) / 54.0;
  const crR = Math.hypot(crDx, crDz);
  const inSouthEntryCorridor = Math.abs(x - P.x) < 17.5 && z >= -752.0;

  if (crR < 1.68) {
    // Crater plunge basin floor (clamped cleanly beneath 17.8m emerald lagoon)
    if (crR < 1.12 && !inSouthEntryCorridor) {
      const bowlW = 1.0 - smoothstep(0.74, 1.12, crR);
      h = h * (1.0 - bowlW) + P.craterBedY * bowlW;
    }

    // Surrounding Hexagonal Basalt Amphitheater Rim Cliffs (44m..56m)
    if (crR >= 0.88 && !inSouthEntryCorridor) {
      const rimRise = smoothstep(0.88, 1.06, crR) * (1.0 - smoothstep(1.32, 1.68, crR));
      if (rimRise > 0.002) {
        const crag =
          fbm2D(x * 0.05 + 1.4, z * 0.05 - 2.3, 2) * 4.5 +
          Math.sin(x * 0.14 - z * 0.11) * 1.8;
        const rimTarget = 26.0 + rimRise * (24.5 + crag);
        h = Math.max(h, rimTarget);
      }
    }

    // Keep open chasm clearance beneath Suspended Bridge (z=-770..-734, x=-424..-396)
    if (x >= -424.0 && x <= -396.0 && z >= -770.0 && z <= -736.0) {
      const chasmW =
        (1.0 - smoothstep(8.0, 14.0, Math.abs(x - P.x))) *
        smoothstep(-736.0, -743.0, z) *
        (1.0 - smoothstep(-766.0, -770.5, z));
      h = h * (1.0 - chasmW) + P.craterBedY * chasmW;
    }

    // Central Basalt Citadel Island Sea-Stack Bedrock (safe beneath 31.2m plaza & 31.4m Stave Hall)
    if (
      x >= P.plazaMinX - 2.0 &&
      x <= P.plazaMaxX + 2.0 &&
      z >= P.plazaMinZ - 2.0 &&
      z <= P.plazaMaxZ + 2.0
    ) {
      h = Math.max(h, P.plazaY - 1.25);
      h = Math.min(h, P.plazaY - 0.9);
    }

    // Clamp beneath West Basalt Vault Sanctuary interior so cliff rock never bleeds through walls/floors
    if (
      x >= P.vaultMinX - 2.0 &&
      x <= P.vaultMaxX + 2.0 &&
      z >= P.vaultMinZ - 2.5 &&
      z <= P.vaultMaxZ + 2.5
    ) {
      h = Math.min(h, P.vaultFloorY - 0.95);
    }

    // Keep sheer cliff drop beneath East Hanging Cliffside Gallery (x=-372..-356) & High Sky-Bridge so decks hang cleanly over abyss
    if (
      x >= P.galleryMinX - 6.0 &&
      x <= P.galleryMaxX - 1.2 &&
      z >= P.galleryMinZ - 2.0 &&
      z <= P.galleryMaxZ + 2.0
    ) {
      h = Math.min(h, 23.0);
    }

    // Keep open chasm & water clearance beneath North Switchback Stair, Lagoon Pier & Overlook Balcony
    if (x >= -442.0 && x <= -400.0 && z >= -858.0 && z <= -818.5) {
      h = Math.min(h, P.craterBedY + 0.5);
    }
  }

  return h;
}
// #endregion

// ======================== WATER BASIN QUERIES ======================== \\
// #region Water Basin Queries
export function hrafnsgorgeWaterSurfaceAt(
  x: number,
  z: number,
  currentY?: number
): number | null {
  // 1. Central Plaza Twin Geothermal Koi Ponds
  if (
    Math.hypot(x - P.westPondX, z - P.westPondZ) <= P.pondR &&
    (currentY === undefined || currentY >= P.plazaY - 2.2)
  ) {
    return P.pondWaterY;
  }
  if (
    Math.hypot(x - P.eastPondX, z - P.eastPondZ) <= P.pondR &&
    (currentY === undefined || currentY >= P.plazaY - 2.2)
  ) {
    return P.pondWaterY;
  }

  // 2. Geothermal Emerald Crater Lagoon (open chasm crater at y=17.8m beneath bridges & cliffs)
  const crR = Math.hypot((x - P.craterCenterX) / 49.5, (z - P.craterCenterZ) / 47.5);
  if (
    crR <= 1.0 &&
    (currentY === undefined || currentY <= P.craterWaterY + 3.0) &&
    !(
      x >= P.plazaMinX - 1.0 &&
      x <= P.plazaMaxX + 1.0 &&
      z >= P.plazaMinZ - 1.0 &&
      z <= P.plazaMaxZ + 1.0
    ) &&
    !(
      x >= P.vaultMinX - 1.5 &&
      x <= P.vaultMaxX + 1.0 &&
      z >= P.vaultMinZ - 1.0 &&
      z <= P.vaultMaxZ + 1.0
    ) &&
    !(
      x >= P.forecourtMinX - 1.0 &&
      x <= P.forecourtMaxX + 1.0 &&
      z >= P.forecourtMinZ - 1.0 &&
      z <= P.forecourtMaxZ + 1.0
    )
  ) {
    return P.craterWaterY;
  }

  return null;
}
// #endregion

// ======================== WALKABLE DECKS, STAIRS & ROOFS ======================== \\
// #region Walkable Surfaces
export function hrafnsgorgeWalkableHeightAt(
  x: number,
  z: number,
  currentY?: number
): { readonly height: number; readonly surface: HrafnWalkSurface } | null {
  if (Math.hypot(x - P.x, z - P.z) > P.zoneRadius) return null;

  const preferClosest = (candidates: Array<{ height: number; surface: HrafnWalkSurface }>) => {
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
      if (c.height <= currentY + 1.55 && delta < bestDelta) {
        best = c;
        bestDelta = delta;
      }
    }
    return best;
  };

  const candidates: Array<{ height: number; surface: HrafnWalkSurface }> = [];

  // 1. South Gorge Forecourt Terrace (y=28.4m)
  if (
    x >= P.forecourtMinX &&
    x <= P.forecourtMaxX &&
    z >= P.forecourtMinZ &&
    z <= P.forecourtMaxZ
  ) {
    candidates.push({ height: P.forecourtY, surface: 'bridge' });
  }

  // 2. Suspended Iron-Cedar Gorge Bridge (z=-770..-734, x=-410 +- 3.4)
  if (z <= P.bridgeStartZ && z >= P.bridgeEndZ && Math.abs(x - P.x) <= P.bridgeHalfW) {
    const bh = hrafnsgorgeBridgeHeightAt(z);
    if (bh !== null) candidates.push({ height: bh, surface: 'bridge' });
  }

  // 3. Enterable Borgund Stave Great Hall (x=-424..-396, z=-818..-794, floor=31.4, roof=40.6)
  if (x >= P.hallMinX && x <= P.hallMaxX && z >= P.hallMinZ && z <= P.hallMaxZ) {
    candidates.push({ height: P.hallFloorY, surface: 'cabin' });
    candidates.push({ height: P.hallRoofY, surface: 'cabin' });
  }

  // 4. Central Basalt Island Citadel Plaza (excluding Stave Hall interior; includes Koi Pond beds)
  if (
    x >= P.plazaMinX &&
    x <= P.plazaMaxX &&
    z >= P.plazaMinZ &&
    z <= P.plazaMaxZ &&
    !(x >= P.hallMinX && x <= P.hallMaxX && z >= P.hallMinZ && z <= P.hallMaxZ)
  ) {
    const dWestPond = Math.hypot(x - P.westPondX, z - P.westPondZ);
    const dEastPond = Math.hypot(x - P.eastPondX, z - P.eastPondZ);
    if (dWestPond <= P.pondR || dEastPond <= P.pondR) {
      candidates.push({ height: P.pondBedY, surface: 'bridge' });
    } else {
      candidates.push({ height: P.plazaY, surface: 'bridge' });
    }
  }

  // 5. West Basalt Arch Causeway & Carved Obsidian Vault Crypt
  if (
    x >= P.westBridgeMinX &&
    x <= P.westBridgeMaxX &&
    z >= P.westBridgeMinZ &&
    z <= P.westBridgeMaxZ
  ) {
    const tWest = (P.westBridgeMaxX - x) / (P.westBridgeMaxX - P.westBridgeMinX);
    candidates.push({
      height: P.plazaY + tWest * (P.vaultFloorY - P.plazaY),
      surface: 'bridge',
    });
  }
  if (x >= P.vaultMinX && x <= P.vaultMaxX && z >= P.vaultMinZ && z <= P.vaultMaxZ) {
    candidates.push({ height: P.vaultFloorY, surface: 'cabin' });
    candidates.push({ height: P.vaultRoofY, surface: 'cabin' });
  }

  // 6. North Causeway Landing, Switchback Stairs & Geothermal Lagoon Pier
  if (
    x >= P.northLandingMinX &&
    x <= P.northLandingMaxX &&
    z >= P.northLandingMinZ &&
    z <= P.northLandingMaxZ
  ) {
    candidates.push({ height: P.plazaY, surface: 'bridge' });
  }
  if (
    x >= P.stair1MinX &&
    x <= P.stair1MaxX &&
    z >= P.stair1FootZ &&
    z <= P.stair1TopZ
  ) {
    const t1 = (z - P.stair1FootZ) / (P.stair1TopZ - P.stair1FootZ);
    candidates.push({
      height: P.midLandingY + t1 * (P.plazaY - P.midLandingY),
      surface: 'bridge',
    });
  }
  if (
    x >= P.midLandingMinX &&
    x <= P.midLandingMaxX &&
    z >= P.midLandingMinZ &&
    z <= P.midLandingMaxZ
  ) {
    candidates.push({ height: P.midLandingY, surface: 'bridge' });
  }
  if (
    x >= P.stair2MinX &&
    x <= P.stair2MaxX &&
    z >= P.stair2MinZ &&
    z <= P.stair2MaxZ
  ) {
    const t2 = (x - P.stair2MinX) / (P.stair2MaxX - P.stair2MinX);
    candidates.push({
      height: P.pierY + t2 * (P.midLandingY - P.pierY),
      surface: 'bridge',
    });
  }
  if (x >= P.pierMinX && x <= P.pierMaxX && z >= P.pierMinZ && z <= P.pierMaxZ) {
    candidates.push({ height: P.pierY, surface: 'pier' });
  }

  // 7. East Cliff Stair (31.2m -> 38.4m), Hanging Cliffside Gallery, High Sky-Bridge & North Overlook (38.4m)
  if (
    x >= P.eastStairMinX &&
    x <= P.eastStairMaxX &&
    z >= P.eastStairMinZ &&
    z <= P.eastStairMaxZ
  ) {
    const tEast = (x - P.eastStairMinX) / (P.eastStairMaxX - P.eastStairMinX);
    candidates.push({
      height: P.plazaY + tEast * (P.galleryY - P.plazaY),
      surface: 'bridge',
    });
  }
  if (
    x >= P.galleryMinX &&
    x <= P.galleryMaxX &&
    z >= P.galleryMinZ &&
    z <= P.galleryMaxZ
  ) {
    candidates.push({ height: P.galleryY, surface: 'bridge' });
  }
  if (
    x >= P.skyBridgeMinX &&
    x <= P.skyBridgeMaxX &&
    z >= P.skyBridgeMinZ &&
    z <= P.skyBridgeMaxZ
  ) {
    candidates.push({ height: P.galleryY, surface: 'bridge' });
  }
  if (
    x >= P.overlookMinX &&
    x <= P.overlookMaxX &&
    z >= P.overlookMinZ &&
    z <= P.overlookMaxZ
  ) {
    candidates.push({ height: P.galleryY, surface: 'bridge' });
  }

  // 8. Raven Bell-Spire Watchtower Summit Deck (y=51.4m) with Open South Ladder Hatch Cutout
  if (Math.hypot(x - P.spireX, z - P.spireZ) <= P.spireRadius) {
    const inHatch =
      Math.abs(x - HRAFNSGORGE_LADDER.ladderX) <= 1.25 &&
      z >= HRAFNSGORGE_LADDER.ladderZ - 1.1 &&
      z <= HRAFNSGORGE_LADDER.ladderZ + 1.35;
    if (!inHatch) {
      candidates.push({ height: P.spireDeckY, surface: 'tower' });
    }
  }

  return preferClosest(candidates);
}

/** Weatherproof interior ceiling heights for Borgund Stave Hall and Carved Obsidian Vault Sanctuary. */
export function hrafnsgorgeRoofHeightAt(x: number, z: number): number | null {
  if (x >= P.hallMinX && x <= P.hallMaxX && z >= P.hallMinZ && z <= P.hallMaxZ) {
    return P.hallRoofY;
  }
  if (x >= P.vaultMinX && x <= P.vaultMaxX && z >= P.vaultMinZ && z <= P.vaultMaxZ) {
    return P.vaultRoofY;
  }
  return null;
}

/** Suppresses snow inside the steaming geothermal crater caldera & heated basalt terraces. */
export function isInsideHrafnsgorgeNoSnowZone(x: number, z: number): boolean {
  const crR = Math.hypot((x - P.craterCenterX) / 52.0, (z - P.craterCenterZ) / 50.0);
  if (crR <= 1.04) return true;
  if (
    x >= P.forecourtMinX - 2.0 &&
    x <= P.forecourtMaxX + 2.0 &&
    z >= P.forecourtMinZ - 2.0 &&
    z <= P.forecourtMaxZ + 2.0
  ) {
    return true;
  }
  return false;
}
// #endregion

// ======================== MINIMAP SURFACE COLORS ======================== \\
// #region Minimap Surface Colors
export function hrafnsgorgeMinimapColorAt(
  x: number,
  z: number
): [number, number, number] | null {
  if (Math.hypot(x - P.x, z - P.z) > 142.0 && hrafnsgorgeTrailInfoAt(x, z).dist > 4.2) {
    return null;
  }
  if (Math.hypot(x - P.spireX, z - P.spireZ) <= P.spireRadius) {
    return [218, 172, 72]; // Raven Bell-Spire Timber & Bronze Crown
  }
  if (x >= P.hallMinX && x <= P.hallMaxX && z >= P.hallMinZ && z <= P.hallMaxZ) {
    return [92, 54, 42]; // Borgund Stave Hall Tarred Shingle Roof
  }
  if (x >= P.vaultMinX && x <= P.vaultMaxX && z >= P.vaultMinZ && z <= P.vaultMaxZ) {
    return [52, 58, 70]; // Carved Obsidian Cliff Vault
  }
  if (
    (x >= P.galleryMinX && x <= P.galleryMaxX && z >= P.galleryMinZ && z <= P.galleryMaxZ) ||
    (x >= P.skyBridgeMinX && x <= P.skyBridgeMaxX && z >= P.skyBridgeMinZ && z <= P.skyBridgeMaxZ) ||
    (x >= P.overlookMinX && x <= P.overlookMaxX && z >= P.overlookMinZ && z <= P.overlookMaxZ)
  ) {
    return [148, 86, 54]; // Hanging Timber Cliff Galleries & Sky-Bridge
  }
  if (x >= P.plazaMinX && x <= P.plazaMaxX && z >= P.plazaMinZ && z <= P.plazaMaxZ) {
    if (
      Math.hypot(x - P.westPondX, z - P.westPondZ) <= P.pondR ||
      Math.hypot(x - P.eastPondX, z - P.eastPondZ) <= P.pondR
    ) {
      return [34, 196, 178]; // Steaming Emerald Koi Basins
    }
    return [84, 92, 102]; // Hexagonal Basalt Plaza
  }
  if (
    (x >= P.northLandingMinX && x <= P.northLandingMaxX && z >= P.northLandingMinZ && z <= P.northLandingMaxZ) ||
    (x >= P.stair1MinX && x <= P.stair1MaxX && z >= P.stair1FootZ && z <= P.stair1TopZ) ||
    (x >= P.midLandingMinX && x <= P.midLandingMaxX && z >= P.midLandingMinZ && z <= P.midLandingMaxZ) ||
    (x >= P.stair2MinX && x <= P.stair2MaxX && z >= P.stair2MinZ && z <= P.stair2MaxZ) ||
    (x >= P.pierMinX && x <= P.pierMaxX && z >= P.pierMinZ && z <= P.pierMaxZ)
  ) {
    return [96, 104, 114]; // Basalt Lagoon Switchback & Pier
  }
  if (z <= P.bridgeStartZ && z >= P.bridgeEndZ && Math.abs(x - P.x) <= P.bridgeHalfW + 0.6) {
    return [136, 94, 62]; // Suspended Cedar Gorge Bridge
  }
  if (x >= P.forecourtMinX && x <= P.forecourtMaxX && z >= P.forecourtMinZ && z <= P.forecourtMaxZ) {
    return [88, 96, 106]; // Porte Hrafn Forecourt
  }
  if (Math.hypot((x - P.craterCenterX) / 48.0, (z - P.craterCenterZ) / 46.0) <= 1.0) {
    return [26, 152, 146]; // Geothermal Emerald Crater Lagoon
  }
  if (hrafnsgorgeTrailInfoAt(x, z).dist <= 3.6) {
    return [112, 116, 124]; // Basalt Pilgrim Way
  }
  return null;
}
// #endregion
