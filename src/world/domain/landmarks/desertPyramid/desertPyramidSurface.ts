// ============================================================================
// MODULE: World / Domain / Landmarks / Desert Pyramid / Surface & Terrain Math
// DESIGN: Analytical desert terrain flattening, Sunken Sacred Nile Canal carving,
//         multi-level interior chamber floors, Royal Dais, arched footbridge,
//         twin Grand Gallery ascending ramps, Upper Sun-Loggia balcony, exterior
//         sloped pyramid casing, water plane, and minimap palette (SRP)
// SUMMARY: Guarantees clean 1:1 floor, stair, ceiling, water, and terrain math
//          with zero sand clipping inside chambers or the Nile canal.
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import { smoothstep } from '../../noiseAndMath';
import { DESERT_PYRAMID_SANCTUARY_POS } from './desertPyramidLayout';
// #endregion

// ======================== CONSTANTS & TYPES ======================== \\
// #region Constants & Types
const P = DESERT_PYRAMID_SANCTUARY_POS;
export type DesertPyramidWalkSurface = 'ground' | 'bridge' | 'tower' | 'cabin' | 'pier';
// #endregion

// ======================== HELPERS ======================== \\
// #region Helpers
export function isInsideDesertPyramidInterior(x: number, z: number): boolean {
  const inMainHall =
    x >= P.hallMinX - 0.5 &&
    x <= P.hallMaxX + 0.5 &&
    z >= P.hallMinZ - 0.5 &&
    z <= P.hallMaxZ + 0.5;
  if (inMainHall) return true;
  return (
    x >= P.pylonBackX - 0.5 &&
    x <= P.pylonFrontX + 1.5 &&
    Math.abs(z - P.z) <= P.portalHalfWidthZ + 0.4
  );
}

/** True inside the monument & bazaar plaza region where snow is disabled. */
export function isInsideDesertPyramidCompound(x: number, z: number): boolean {
  return x >= P.x - P.halfBase - 8.0 && x <= P.eastTrailJoinX + 8.0 && z >= 254.0 && z <= 336.0;
}

export function desertPyramidGalleryRampHeightAt(x: number): number | null {
  if (x < P.galleryRampStartX - 0.4 || x > P.galleryRampEndX + 0.4) return null;
  const t = Math.max(
    0,
    Math.min(1, (x - P.galleryRampStartX) / (P.galleryRampEndX - P.galleryRampStartX))
  );
  return P.hallFloorY + t * (P.balconyY - P.hallFloorY);
}

export function desertPyramidBridgeHeightAt(z: number): number {
  const halfSpan = (P.bridgeMaxZ - P.bridgeMinZ) * 0.5;
  const norm = Math.max(-1, Math.min(1, (z - P.z) / (halfSpan || 1)));
  return P.hallFloorY + (1.0 - norm * norm) * (P.bridgeDeckY - P.hallFloorY);
}
// #endregion

// ======================== TERRAIN SCULPTING ======================== \\
// #region Terrain Sculpting
/**
 * Summary: Flattens the Grand Pyramid & Bazaar Plaza to baseY (2.35m) and carves
 *          the Sunken Sacred Nile Canal basin down below canalBedY (1.45m).
 */
export function desertPyramidTerrainHeightAt(x: number, z: number, rawH: number): number {
  if (x < -524.0 || x > -386.0 || z < 248.0 || z > 342.0) {
    return rawH;
  }

  let h = rawH;

  // Flat sandstone plaza covering pyramid footprint + west apron + east bazaar court
  const outX = Math.max(0, P.westTrailJoinX - x, x - P.eastTrailJoinX);
  const outZ = Math.max(0, 260.0 - z, z - 330.0);
  const edgeDist = Math.hypot(outX, outZ);
  if (edgeDist < 16.0) {
    const plazaW = 1.0 - smoothstep(0.0, 16.0, edgeDist);
    h = h * (1.0 - plazaW) + P.baseY * plazaW;
  }

  // Carve the Sunken Sacred Nile Canal basin cleanly below canalBedY
  if (
    x >= P.canalMinX - 1.2 &&
    x <= P.canalMaxX + 1.2 &&
    z >= P.canalMinZ - 1.2 &&
    z <= P.canalMaxZ + 1.2
  ) {
    const inX = Math.min(x - P.canalMinX, P.canalMaxX - x);
    const inZ = Math.min(z - P.canalMinZ, P.canalMaxZ - z);
    const margin = Math.min(inX, inZ);
    if (margin >= -0.15) {
      h = P.canalBedY - 0.1;
    } else {
      const fade = smoothstep(-1.2, -0.15, margin);
      h = h * (1.0 - fade) + (P.canalBedY - 0.1) * fade;
    }
  }

  return h;
}
// #endregion

// ======================== WATER & WALKABLE SURFACES ======================== \\
// #region Water & Walkable Surfaces
export function desertPyramidWaterSurfaceAt(
  x: number,
  z: number,
  currentY?: number
): number | null {
  if (
    x >= P.canalMinX &&
    x <= P.canalMaxX &&
    z >= P.canalMinZ &&
    z <= P.canalMaxZ &&
    (currentY === undefined || currentY <= P.canalWaterY + 3.2)
  ) {
    return P.canalWaterY;
  }
  return null;
}

/**
 * Summary: Computes the ceiling clamp Y inside the Pyramid Grand Chamber and East Portal Corridor,
 *          or returns null outside the interior rooms.
 */
export function desertPyramidCeilingAt(
  x: number,
  z: number,
  currentY?: number
): number | null {
  // East Entrance Pylon Corridor ceiling
  if (
    x >= P.hallMaxX &&
    x <= P.pylonFrontX + 0.5 &&
    Math.abs(z - P.z) <= P.portalHalfWidthZ + 0.3
  ) {
    if (currentY === undefined || currentY <= P.portalCeilingY + 0.4) {
      return P.portalCeilingY;
    }
    return null;
  }

  // Main Interior Chamber
  if (
    x >= P.hallMinX &&
    x <= P.hallMaxX &&
    z >= P.hallMinZ &&
    z <= P.hallMaxZ
  ) {
    if (
      x >= P.balconyMinX &&
      x <= P.balconyMaxX &&
      z >= P.balconyMinZ &&
      z <= P.balconyMaxZ &&
      currentY !== undefined &&
      currentY < P.balconyY - 0.55
    ) {
      return P.balconyY - 0.35;
    }
    const maxLocal = Math.max(Math.abs(x - P.x), Math.abs(z - P.z));
    return maxLocal <= 13.0 ? P.atriumCeilingY : P.hallCeilingY;
  }

  return null;
}

/**
 * Summary: Computes the walkable surface height (floor, bridge, dais, Grand Gallery ramp,
 *          Upper Balcony, or exterior sloped casing when airborne/above) inside the
 *          Grand Desert Pyramid & Bazaar complex.
 */
export function desertPyramidWalkableHeightAt(
  x: number,
  z: number,
  currentY?: number
): { readonly height: number; readonly surface: DesertPyramidWalkSurface } | null {
  const dx = x - P.x;
  const dz = z - P.z;
  const absX = Math.abs(dx);
  const absZ = Math.abs(dz);
  const maxCoord = Math.max(absX, absZ);

  if (maxCoord > P.halfBase + 2.5 && (x < P.bazaarMinX || x > P.bazaarMaxX || z < P.bazaarMinZ || z > P.bazaarMaxZ)) {
    return null;
  }

  const plazaDeckY = P.baseY + 0.08;

  // 1. Exterior Bazaar Forecourt Plaza (raised 8cm sandstone terrace at 2.43m above 2.35m sand terrain)
  if (x >= P.pylonFrontX && x <= P.bazaarMaxX && z >= P.bazaarMinZ && z <= P.bazaarMaxZ) {
    return { height: plazaDeckY, surface: 'ground' };
  }
  if (x > P.bazaarMaxX && x <= P.bazaarMaxX + 1.8 && z >= P.bazaarMinZ && z <= P.bazaarMaxZ) {
    const tCurb = Math.max(0, Math.min(1, (P.bazaarMaxX + 1.8 - x) / 1.8));
    return { height: P.baseY + tCurb * 0.08, surface: 'ground' };
  }

  // 2. East Monumental Pylon Entrance Steps & Corridor (smooth transition from plazaDeckY to hallFloorY)
  if (x >= P.hallMaxX && x <= P.pylonFrontX + 0.6 && absZ <= P.portalHalfWidthZ + 0.2) {
    if (x >= P.pylonFrontX - 2.6) {
      const tStep = Math.max(0, Math.min(1, (P.pylonFrontX - x) / 2.6));
      return {
        height: plazaDeckY + tStep * (P.hallFloorY - plazaDeckY),
        surface: 'bridge',
      };
    }
    if (currentY === undefined || currentY <= P.portalCeilingY + 0.6) {
      return { height: P.hallFloorY, surface: 'cabin' };
    }
  }

  // 3. Exterior Pyramid Sloped Casing (only when player flies/glides/stands above exterior slope!)
  const slopeSurfaceY =
    maxCoord <= P.topHalf
      ? P.apexCapBaseY
      : P.baseY + (P.halfBase - maxCoord) * ((P.apexCapBaseY - P.baseY) / (P.halfBase - P.topHalf));

  if (
    maxCoord <= P.halfBase &&
    currentY !== undefined &&
    currentY >= slopeSurfaceY - 1.55 &&
    currentY >= P.hallCeilingY - 0.5
  ) {
    return { height: slopeSurfaceY, surface: 'tower' };
  }

  // 4. Inside the Pyramid Grand Chamber (x in [hallMinX..hallMaxX], z in [hallMinZ..hallMaxZ])
  if (x >= P.hallMinX && x <= P.hallMaxX && z >= P.hallMinZ && z <= P.hallMaxZ) {
    const candidates: Array<{ height: number; surface: DesertPyramidWalkSurface }> = [];
    const pushIfReachable = (height: number, surface: DesertPyramidWalkSurface) => {
      if (currentY === undefined || height <= currentY + 1.65) {
        candidates.push({ height, surface });
      }
    };

    // Upper East Sanctuary Balcony (y = 9.45m)
    if (
      x >= P.balconyMinX &&
      x <= P.balconyMaxX &&
      z >= P.balconyMinZ &&
      z <= P.balconyMaxZ
    ) {
      pushIfReachable(P.balconyY, 'cabin');
    }

    // North & South Twin Grand Gallery Ascending Ramps
    const onNorthRamp =
      x >= P.galleryRampStartX - 0.3 &&
      x <= P.galleryRampEndX + 0.3 &&
      z >= P.galleryNorthRampMinZ - 0.25 &&
      z <= P.galleryNorthRampMaxZ + 0.25;
    const onSouthRamp =
      x >= P.galleryRampStartX - 0.3 &&
      x <= P.galleryRampEndX + 0.3 &&
      z >= P.gallerySouthRampMinZ - 0.25 &&
      z <= P.gallerySouthRampMaxZ + 0.25;
    if (onNorthRamp || onSouthRamp) {
      const rampY = desertPyramidGalleryRampHeightAt(
        Math.max(P.galleryRampStartX, Math.min(P.galleryRampEndX, x))
      );
      if (rampY !== null && (currentY === undefined || (currentY >= rampY - 1.5 && currentY <= rampY + 2.6))) {
        pushIfReachable(rampY, 'bridge');
      }
    }

    // Central Arched Limestone Footbridge spanning across the Sunken Nile Canal
    if (x >= P.bridgeMinX && x <= P.bridgeMaxX && z >= P.bridgeMinZ && z <= P.bridgeMaxZ) {
      pushIfReachable(desertPyramidBridgeHeightAt(z), 'bridge');
    }

    // West Royal Pharaoh's Sanctuary Dais & East Approach Steps
    if (x >= P.daisMinX && x <= P.daisMaxX && z >= P.daisMinZ && z <= P.daisMaxZ) {
      pushIfReachable(P.daisY, 'cabin');
    } else if (x > P.daisMaxX && x <= P.daisMaxX + 2.2 && z >= 289.0 && z <= 301.0) {
      const tDais = Math.max(0, Math.min(1, (P.daisMaxX + 2.2 - x) / 2.2));
      pushIfReachable(P.hallFloorY + tDais * (P.daisY - P.hallFloorY), 'bridge');
    }

    // Sunken Sacred Nile Canal Bed vs Main Limestone Chamber Floor
    if (x >= P.canalMinX && x <= P.canalMaxX && z >= P.canalMinZ && z <= P.canalMaxZ) {
      pushIfReachable(P.canalBedY, 'ground');
    } else {
      pushIfReachable(P.hallFloorY, 'cabin');
    }

    if (candidates.length > 0) {
      let best = candidates[0];
      for (let i = 1; i < candidates.length; i++) {
        if (candidates[i].height > best.height) {
          best = candidates[i];
        }
      }
      return best;
    }

    return { height: P.hallFloorY, surface: 'cabin' };
  }

  // 5. Exterior Perimeter Limestone Plinth Walk (just outside the sloped casing base)
  if (maxCoord <= P.halfBase + 2.5) {
    return { height: plazaDeckY, surface: 'ground' };
  }

  return null;
}

/**
 * Summary: Backwards-compatible scalar height query for the Grand Desert Pyramid complex.
 */
export function desertPyramidHeightAt(
  x: number,
  z: number,
  currentY?: number
): number | null {
  const sample = desertPyramidWalkableHeightAt(x, z, currentY);
  return sample ? sample.height : null;
}
// #endregion

// ======================== MINIMAP PALETTE ======================== \\
// #region Minimap Palette
export function desertPyramidMinimapColorAt(
  x: number,
  z: number
): [number, number, number] | null {
  const dx = x - P.x;
  const dz = z - P.z;
  const maxC = Math.max(Math.abs(dx), Math.abs(dz));

  if (maxC <= P.halfBase) {
    if (maxC <= P.topHalf) {
      return [252, 214, 64]; // Gilded Electrum Pyramidion Apex
    }
    if (
      x >= P.hallMaxX &&
      Math.abs(dz) <= P.portalHalfWidthZ
    ) {
      return [214, 166, 86]; // Monumental East Pylon Entrance Corridor
    }
    const band = Math.floor(((P.halfBase - maxC) / (P.halfBase - P.topHalf)) * 8) % 2;
    return band === 0 ? [232, 188, 96] : [212, 166, 78];
  }

  // East Bazaar Plaza, Twin Obelisks, 4 Stalls & Great Sphinx
  if (x >= P.bazaarMinX && x <= P.bazaarMaxX && z >= P.bazaarMinZ && z <= P.bazaarMaxZ) {
    if (Math.hypot(x - P.sphinxX, z - P.sphinxZ) <= 6.2) {
      return [238, 192, 82]; // Great Sphinx Monument
    }
    if (Math.hypot(x - P.palmOasisX, z - P.palmOasisZ) <= 3.8) {
      return [64, 166, 78]; // Desert Bazaar Palm Oasis
    }
    for (const stallSign of [-1, 1]) {
      const sz = P.z + stallSign * 13.0;
      if ((Math.abs(x - (-427.0)) <= 2.4 || Math.abs(x - (-413.0)) <= 2.4) && Math.abs(z - sz) <= 2.0) {
        return [198, 72, 54]; // Merchant Bazaar Awning
      }
    }
    return [218, 184, 118]; // Paved Sandstone Bazaar Forecourt
  }

  return null;
}
// #endregion
