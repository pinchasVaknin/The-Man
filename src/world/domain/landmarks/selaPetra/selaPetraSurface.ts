// ============================================================================
// MODULE: World / Domain / Landmarks / Sela Petra / Surface & Terrain Math
// DESIGN: Pure analytical heightfield sculpting, winding Siq corridor geometry,
//         Ain Musa Spring Basin, multi-tier walkable Canyon Plaza, Al-Khazneh
//         Cavern Floors, Switchback Cliff Stairs, Ad Deir Terrace, Obelisk Deck
//         (with open ladder hatch cutout), interior roofs, no-snow zone, and minimap (SRP)
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import { distToSegment, smoothstep } from '../../noiseAndMath';
import {
  SELA_APPROACH_WAYPOINTS,
  SELA_PETRA_LADDER,
  SELA_PETRA_POS,
  SELA_SIQ_SEGMENTS,
} from './selaPetraLayout';
// #endregion

// ======================== CONSTANTS & TYPES ======================== \\
// #region Constants & Types
const P = SELA_PETRA_POS;
export type SelaWalkSurface = 'ground' | 'bridge' | 'tower' | 'cabin' | 'pier';
// #endregion

// ======================== TRAIL & SIQ CORRIDOR GEOMETRY ======================== \\
// #region Trail & Siq Corridor Geometry
export function selaPetraTrailInfoAt(
  x: number,
  z: number
): { readonly dist: number; readonly targetElevY: number } {
  if (x < -826.0 || x > -665.0 || z < -180.0 || z > -124.0) {
    return { dist: 999, targetElevY: P.plazaY };
  }
  let bestDist = 999;
  let bestElev = P.plazaY;
  for (let i = 0; i < SELA_APPROACH_WAYPOINTS.length - 1; i++) {
    const a = SELA_APPROACH_WAYPOINTS[i];
    const b = SELA_APPROACH_WAYPOINTS[i + 1];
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

export function selaSiqCorridorDistAt(x: number, z: number): number {
  let bestDist = 999;
  for (let i = 0; i < SELA_SIQ_SEGMENTS.length; i++) {
    const seg = SELA_SIQ_SEGMENTS[i];
    const d = distToSegment(x, z, seg.startX, seg.startZ, seg.endX, seg.endZ);
    if (d < bestDist) bestDist = d;
  }
  return bestDist;
}
// #endregion

// ======================== TERRAIN SCULPTING ======================== \\
// #region Terrain Sculpting
/**
 * Summary: Shapes the Western Caravan Road, carves the S-winding Siq Gorge & deep
 *          Canyon Amphitheater inside surrounding rose-sandstone cliff peaks, and
 *          levels the northern Ad Deir cliff plateau above the gorge.
 */
export function selaPetraTerrainHeightAt(
  x: number,
  z: number,
  rawH: number
): number {
  let h = rawH;

  // 1. Eastern Caravan Road grading from (-675, -135) west to Bab Al-Siq (-818, -165)
  if (x >= -824.0 && x <= -670.0 && z >= -180.0 && z <= -124.0) {
    const trail = selaPetraTrailInfoAt(x, z);
    if (trail.dist < 10.5) {
      const eastProtect = x > -688.0 ? smoothstep(-670.0, -688.0, x) : 1.0;
      const trailW = (1.0 - smoothstep(3.6, 10.5, trail.dist)) * eastProtect * 0.92;
      h = h * (1.0 - trailW) + trail.targetElevY * trailW;
    }
  }

  // Only sculpt mountain massif & canyon inside Sela zone envelope
  if (x < -985.0 || x > -805.0 || z < -265.0 || z > -100.0) {
    return h;
  }

  // 2. Sculpt outer stratified Rose-Sandstone Cliff Massif rising above 36-43m outside canyon walls
  const mDx = (x - -905.0) / 80.0;
  const mDz = (z - -176.0) / 74.0;
  const mR = Math.hypot(mDx, mDz);
  if (mR < 1.25) {
    const plateauW = 1.0 - smoothstep(0.76, 1.24, mR);
    const cliffTarget =
      z < -194.0
        ? 35.15 // Ad Deir Cliff Rim bedrock shelf (below 36.0m terrace masonry!)
        : 39.2 + Math.sin(x * 0.08 + z * 0.07) * 2.1;
    h = h * (1.0 - plateauW) + Math.max(h, cliffTarget) * plateauW;
  }

  // 2b. Level Bab Al-Siq Arrival Forecourt (x=-822..-804, z=-176..-154) cleanly at plazaY - 0.25m
  if (x >= -822.0 && x <= -804.0 && z >= -176.0 && z <= -154.0) {
    const gateApronW =
      (1.0 - smoothstep(7.5, 11.0, Math.abs(z - P.z))) *
      smoothstep(-804.0, -809.0, x);
    h = h * (1.0 - gateApronW) + Math.min(h, P.plazaY - 0.35) * gateApronW;
  }

  // 3. Carve The Siq Winding Gorge & Bab Al-Siq Entrance with generous 4m vertex margin so zero rock triangles poke walls
  if (x >= -892.0 && x <= -812.0 && z >= -190.0 && z <= -140.0) {
    const siqD = selaSiqCorridorDistAt(x, z);
    if (siqD < 14.5) {
      const floorCut = P.plazaY - 0.65;
      const cutW = 1.0 - smoothstep(8.2, 14.5, siqD);
      h = h * (1.0 - cutW) + Math.min(h, floorCut) * cutW;
    }
  }

  // 4. Carve Central Canyon Amphitheater, South Terrace & Underground Al-Khazneh / Tomb Cavern Volume
  // Keep terrain strictly below 19.35m (and < 17.8m under Spring Pool) with generous outer clearance
  const insideCentralOrVault =
    x >= P.vaultMinX - 8.5 &&
    x <= P.plazaMaxX + 6.5 &&
    z >= P.plazaMinZ - 6.0 &&
    z <= P.plazaMaxZ + 6.0;
  const insideSouthTerrace =
    x >= P.southWingMinX - 8.5 &&
    x <= P.southWingMaxX + 6.5 &&
    z >= P.southWingMinZ - 2.0 &&
    z <= P.southWingMaxZ + 6.5;

  if (insideCentralOrVault || insideSouthTerrace) {
    const inPoolMargin =
      x >= P.springPoolMinX - 3.0 &&
      x <= P.springPoolMaxX + 3.0 &&
      z >= P.springPoolMinZ - 3.0 &&
      z <= P.springPoolMaxZ + 3.0;
    const clampFloor = inPoolMargin ? P.springPoolBedY - 0.65 : P.plazaY - 0.65;
    h = Math.min(h, clampFloor);
  }

  // 5. Grade cleanly beneath the North Cliff Switchback Staircase (y = 20 -> 28 -> 36m)
  if (
    x >= P.stair2EndX - 3.0 &&
    x <= P.stair1MaxX + 3.5 &&
    z >= P.midLandingMinZ - 2.5 &&
    z <= P.stair1FootZ + 2.5
  ) {
    if (
      x >= P.stair1MinX - 2.5 &&
      x <= P.stair1MaxX + 2.5 &&
      z >= P.stair1TopZ - 2.0 &&
      z <= P.stair1FootZ + 2.0
    ) {
      const t1 = Math.max(0, Math.min(1, (P.stair1FootZ - z) / (P.stair1FootZ - P.stair1TopZ)));
      const s1Y = P.plazaY + t1 * (P.midLandingY - P.plazaY) - 1.1;
      h = Math.min(h, s1Y);
    }
    if (
      x >= P.stair2EndX - 2.5 &&
      x <= P.midLandingMaxX + 2.5 &&
      z >= P.midLandingMinZ - 2.0 &&
      z <= P.midLandingMaxZ + 2.0
    ) {
      const t2 = Math.max(0, Math.min(1, (P.stair2StartX - x) / (P.stair2StartX - P.stair2EndX)));
      const s2Y = P.midLandingY + t2 * (P.deirY - P.midLandingY) - 1.1;
      h = Math.min(h, s2Y);
    }
  }

  // 6. Clamp bedrock cleanly beneath Ad Deir High Terrace (y=36.0m) so coarse terrain never pokes stone slabs
  if (
    (x >= P.deirMainMinX - 2.0 &&
      x <= P.deirMainMaxX + 2.0 &&
      z >= P.deirMainMinZ - 2.0 &&
      z <= P.deirMainMaxZ + 1.5) ||
    (x >= P.deirWestWingMinX - 2.0 &&
      x <= P.deirWestWingMaxX + 1.5 &&
      z >= P.deirWestWingMinZ - 1.5 &&
      z <= P.deirWestWingMaxZ + 2.0)
  ) {
    h = Math.min(h, P.deirY - 0.85);
  }

  return h;
}
// #endregion

// ======================== WATER BASIN QUERIES ======================== \\
// #region Water Basin Queries
export function selaPetraWaterSurfaceAt(
  x: number,
  z: number,
  currentY?: number
): number | null {
  if (
    x >= P.springPoolMinX &&
    x <= P.springPoolMaxX &&
    z >= P.springPoolMinZ &&
    z <= P.springPoolMaxZ &&
    (currentY === undefined || (currentY >= P.springPoolBedY - 1.0 && currentY <= P.deirY - 2.0))
  ) {
    return P.springPoolWaterY;
  }
  return null;
}
// #endregion

// ======================== WALKABLE DECKS, STAIRS & ROOFS ======================== \\
// #region Walkable Surfaces
export function selaPetraWalkableHeightAt(
  x: number,
  z: number,
  currentY?: number
): { readonly height: number; readonly surface: SelaWalkSurface } | null {
  if (Math.hypot(x - P.x, z - P.z) > P.zoneRadius + 24.0) return null;

  const preferClosest = (candidates: Array<{ height: number; surface: SelaWalkSurface }>) => {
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

  const candidates: Array<{ height: number; surface: SelaWalkSurface }> = [];

  // 1. Cliff-Rim Obelisk Summit Watch-Deck (y = 45.6m) with Open Ladder Hatch around (-902, -226.4)
  const obDist = Math.hypot(x - P.obeliskX, z - P.obeliskZ);
  if (obDist <= P.obeliskRadius) {
    const inHatch =
      Math.abs(x - SELA_PETRA_LADDER.ladderX) <= 1.25 &&
      z >= SELA_PETRA_LADDER.ladderZ - 1.0 &&
      z <= SELA_PETRA_LADDER.ladderZ + 1.35;
    if (!inHatch) {
      candidates.push({ height: P.obeliskDeckY, surface: 'tower' });
    }
  }

  // 2. Ad Deir Monastery Chapel Interior Floor (y=36.2m) & Roof (y=44.2m)
  if (
    x >= P.monasteryMinX &&
    x <= P.monasteryMaxX &&
    z >= P.monasteryMinZ &&
    z <= P.monasteryMaxZ
  ) {
    candidates.push({ height: P.monasteryFloorY, surface: 'cabin' });
    candidates.push({ height: P.monasteryRoofY, surface: 'cabin' });
  }

  // 3. Ad Deir High Cliff Terrace (L-shape avoiding Stair 1/2/Mid cutout)
  const onDeirMain =
    x >= P.deirMainMinX &&
    x <= P.deirMainMaxX &&
    z >= P.deirMainMinZ &&
    z <= P.deirMainMaxZ;
  const onDeirWestWing =
    x >= P.deirWestWingMinX &&
    x <= P.deirWestWingMaxX &&
    z >= P.deirWestWingMinZ &&
    z <= P.deirWestWingMaxZ;
  if (onDeirMain || onDeirWestWing) {
    candidates.push({ height: P.deirY, surface: 'bridge' });
  }

  // 4. North Cliff Switchback Staircase (Flight 1, Mid Landing, Flight 2)
  if (
    x >= P.stair1MinX &&
    x <= P.stair1MaxX &&
    z >= P.stair1TopZ &&
    z <= P.stair1FootZ
  ) {
    const t1 = (P.stair1FootZ - z) / (P.stair1FootZ - P.stair1TopZ);
    candidates.push({
      height: P.plazaY + t1 * (P.midLandingY - P.plazaY),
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
    x >= P.stair2EndX &&
    x < P.stair2StartX &&
    z >= P.stair2MinZ &&
    z <= P.stair2MaxZ
  ) {
    const t2 = (P.stair2StartX - x) / (P.stair2StartX - P.stair2EndX);
    candidates.push({
      height: P.midLandingY + t2 * (P.deirY - P.midLandingY),
      surface: 'bridge',
    });
  }

  // 5. Al-Khazneh Sealed Tomb Vault (floorY = 20.6m) & Triclinium Cavern Hall (floorY = 20.6m)
  if (
    x >= P.vaultMinX &&
    x <= P.vaultMaxX &&
    z >= P.vaultMinZ &&
    z <= P.vaultMaxZ
  ) {
    candidates.push({ height: P.vaultFloorY, surface: 'cabin' });
  }
  if (
    x >= P.hallMinX &&
    x <= P.hallMaxX &&
    z >= P.hallMinZ &&
    z <= P.hallMaxZ
  ) {
    candidates.push({ height: P.hallFloorY, surface: 'cabin' });
  }

  // 6. Al-Khazneh Stylobate Steps & Portico (x=-922.2..-918.0, z=-174..-156 -> 20.0m..20.6m)
  if (
    x >= P.porticoMinX &&
    x <= P.stylobateStartX &&
    z >= P.stylobateMinZ &&
    z <= P.stylobateMaxZ
  ) {
    if (x <= P.stylobateEndX) {
      candidates.push({ height: P.hallFloorY, surface: 'bridge' });
    } else {
      const tSty = (P.stylobateStartX - x) / (P.stylobateStartX - P.stylobateEndX);
      candidates.push({ height: P.plazaY + tSty * (P.hallFloorY - P.plazaY), surface: 'bridge' });
    }
  }

  // 7. South Canyon Terrace: Ain Musa Oasis Spring Basin & Archery Range
  if (
    x >= P.southWingMinX &&
    x <= P.southWingMaxX &&
    z >= P.southWingMinZ &&
    z <= P.southWingMaxZ
  ) {
    if (
      x >= P.springPoolMinX &&
      x <= P.springPoolMaxX &&
      z >= P.springPoolMinZ &&
      z <= P.springPoolMaxZ
    ) {
      candidates.push({ height: P.springPoolBedY, surface: 'ground' });
    } else {
      candidates.push({ height: P.plazaY, surface: 'bridge' });
    }
  }

  // 8. Central Canyon Amphitheater Plaza (y = 20.0m) & Winding Siq Paved Floor (y = 20.0m)
  if (
    x >= P.plazaMinX &&
    x <= P.plazaMaxX &&
    z >= P.plazaMinZ &&
    z <= P.plazaMaxZ
  ) {
    candidates.push({ height: P.plazaY, surface: 'bridge' });
  }
  if (x >= P.siqWestX && x <= P.siqEastX + 2.5 && selaSiqCorridorDistAt(x, z) <= P.siqHalfW + 0.6) {
    candidates.push({ height: P.plazaY, surface: 'bridge' });
  }

  return preferClosest(candidates);
}

/** Weatherproof interior roof heights for Al-Khazneh Triclinium, Vault & Ad Deir Monastery. */
export function selaPetraRoofHeightAt(x: number, z: number): number | null {
  if (
    x >= P.hallMinX &&
    x <= P.hallMaxX &&
    z >= P.hallMinZ &&
    z <= P.hallMaxZ
  ) {
    return P.hallRoofY;
  }
  if (
    x >= P.vaultMinX &&
    x <= P.vaultMaxX &&
    z >= P.vaultMinZ &&
    z <= P.vaultMaxZ
  ) {
    return P.vaultRoofY;
  }
  if (
    x >= P.monasteryMinX &&
    x <= P.monasteryMaxX &&
    z >= P.monasteryMinZ &&
    z <= P.monasteryMaxZ
  ) {
    return P.monasteryRoofY;
  }
  return null;
}

/** Excludes alpine snow on warm desert rose-sandstone canyon cliffs & Ad Deir terrace. */
export function isInsideSelaPetraNoSnowZone(x: number, z: number): boolean {
  return Math.hypot(x - P.x, z - P.z) <= P.zoneRadius;
}
// #endregion

// ======================== MINIMAP SURFACE COLORS ======================== \\
// #region Minimap Surface Colors
export function selaPetraMinimapColorAt(
  x: number,
  z: number
): [number, number, number] | null {
  if (Math.hypot(x - P.x, z - P.z) > P.zoneRadius && selaPetraTrailInfoAt(x, z).dist > 5.0) {
    return null;
  }
  if (Math.hypot(x - P.obeliskX, z - P.obeliskZ) <= P.obeliskRadius) {
    return [238, 186, 102]; // Sun-lit Obelisk Crown
  }
  if (
    x >= P.monasteryMinX &&
    x <= P.monasteryMaxX &&
    z >= P.monasteryMinZ &&
    z <= P.monasteryMaxZ
  ) {
    return [196, 114, 96]; // Ad Deir Rose Monastery Roof
  }
  if (
    (x >= P.deirMainMinX && x <= P.deirMainMaxX && z >= P.deirMainMinZ && z <= P.deirMainMaxZ) ||
    (x >= P.deirWestWingMinX && x <= P.deirWestWingMaxX && z >= P.deirWestWingMinZ && z <= P.deirWestWingMaxZ)
  ) {
    return [218, 162, 134]; // Ad Deir Cliff Rim Terrace
  }
  if (
    x >= P.vaultMinX &&
    x <= P.hallMaxX &&
    z >= P.hallMinZ &&
    z <= P.hallMaxZ
  ) {
    return [168, 92, 78]; // Al-Khazneh Cavern Roof Massif
  }
  if (
    x >= P.springPoolMinX &&
    x <= P.springPoolMaxX &&
    z >= P.springPoolMinZ &&
    z <= P.springPoolMaxZ
  ) {
    return [46, 192, 214]; // Ain Musa Turquoise Spring
  }
  if (
    (x >= P.plazaMinX && x <= P.plazaMaxX && z >= P.plazaMinZ && z <= P.plazaMaxZ) ||
    (x >= P.southWingMinX && x <= P.southWingMaxX && z >= P.southWingMinZ && z <= P.southWingMaxZ)
  ) {
    return [226, 178, 146]; // Canyon Amphitheater Flagstone
  }
  if (x >= P.siqWestX && x <= P.siqEastX && selaSiqCorridorDistAt(x, z) <= P.siqHalfW + 1.0) {
    return [204, 142, 114]; // The Siq Gorge Floor
  }
  if (selaPetraTrailInfoAt(x, z).dist <= 4.0) {
    return [208, 168, 128]; // Caravan Road
  }
  return null;
}
// #endregion
