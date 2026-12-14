// ============================================================================
// MODULE: World / Domain / Landmarks / Qasr Al-Miraj / Surface & Terrain Math
// DESIGN: Pure analytical heightfield sculpting, Spice Coast trail, Estuary Bridge,
//         Sea-Aqueduct deck, water basins, multi-tier walkable floors, roofs, and minimap (SRP)
// SUMMARY: Grades the Southeast Spice Coast trail & Estuary Bridge abutments, forms the
//          Sunset Forecourt headland and towering Rose-Canyon cliff peninsula under Qasr Al-Miraj,
//          clamps bedrock safely under constructed interiors, and exposes 1:1 walkable heights for
//          the Estuary Bridge, Headland Causeway, Sea-Aqueduct, Courtyard, Diwan Library,
//          South Descent Stair, Paradeisos Plunge Terrace, East Jade Quay, Treasury Hall,
//          and Minaret Summit Balcony (with open south ladder hatch).
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import { distToSegment, fbm2D, smoothstep } from '../../noiseAndMath';
import {
  MIRAJ_APPROACH_WAYPOINTS,
  MIRAJ_HEADLAND_WAYPOINTS,
  QASR_MIRAJ_LADDER,
  QASR_MIRAJ_POS,
} from './qasrMirajLayout';
// #endregion

// ======================== CONSTANTS & TYPES ======================== \\
// #region Constants & Types
const P = QASR_MIRAJ_POS;
export type MirajWalkSurface = 'ground' | 'bridge' | 'tower' | 'cabin' | 'pier';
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

export function mirajTrailInfoAt(
  x: number,
  z: number
): { readonly dist: number; readonly targetElevY: number } {
  if (x < 98.0 || x > 322.0 || z < 706.0 || z > 832.0) {
    return { dist: 999, targetElevY: 2.2 };
  }
  const westInfo = closestPolylineInfo(x, z, MIRAJ_APPROACH_WAYPOINTS);
  const eastInfo = closestPolylineInfo(x, z, MIRAJ_HEADLAND_WAYPOINTS);
  return westInfo.dist <= eastInfo.dist ? westInfo : eastInfo;
}

export function mirajEstuaryBridgeHeightAt(x: number): number | null {
  if (x < P.estuaryBridgeStartX || x > P.estuaryBridgeEndX) return null;
  const t = Math.max(
    0,
    Math.min(1, (x - P.estuaryBridgeStartX) / (P.estuaryBridgeEndX - P.estuaryBridgeStartX))
  );
  return (
    P.estuaryBridgeStartY +
    t * (P.estuaryBridgeEndY - P.estuaryBridgeStartY) +
    Math.sin(Math.PI * t) * P.estuaryBridgeCrownLift
  );
}

export function mirajCausewayHeightAt(x: number): number | null {
  if (x < P.bridgeStartX || x > P.bridgeEndX) return null;
  const t = Math.max(0, Math.min(1, (x - P.bridgeStartX) / (P.bridgeEndX - P.bridgeStartX)));
  return P.forecourtY + t * (P.courtyardY - P.forecourtY) + Math.sin(Math.PI * t) * P.bridgeCrownLift;
}
// #endregion

// ======================== TERRAIN SCULPTING ======================== \\
// #region Terrain Sculpting
/**
 * Summary: Shapes the Southeast Spice Coast trail, Estuary abutment banks, Sunset Forecourt
 *          headland peninsula, deep Rose Strait sea channel, and Rose-Canyon cliff massif.
 */
export function qasrMirajTerrainHeightAt(x: number, z: number, rawH: number): number {
  let h = rawH;

  // 1. West Spice Coast Trail & Estuary Bridge West Abutment (x=100..202, z=710..776)
  if (x >= 98.0 && x <= 204.0 && z >= 706.0 && z <= 780.0) {
    const trail = closestPolylineInfo(x, z, MIRAJ_APPROACH_WAYPOINTS);
    if (trail.dist < 9.5) {
      const w = 1.0 - smoothstep(3.2, 9.5, trail.dist);
      h = h * (1.0 - w * 0.9) + trail.targetElevY * (w * 0.9);
    }
    const abutmentDist = Math.hypot(x - 193.0, z - P.estuaryBridgeZ);
    if (abutmentDist < 10.5) {
      const aw = 1.0 - smoothstep(4.5, 10.5, abutmentDist);
      h = h * (1.0 - aw) + (P.estuaryBridgeStartY - 0.08) * aw;
    }
  }

  // 2. Sculpted Sandstone Coastal Headland Peninsula from East River Bank (252, 766) -> Sunset Forecourt (330, 820)
  if (x >= 242.0 && x <= 344.0 && z >= 746.0 && z <= 848.0) {
    const headland = closestPolylineInfo(x, z, MIRAJ_HEADLAND_WAYPOINTS);
    const eastShoreBoost = Math.hypot(x - P.estuaryBridgeEndX, z - P.estuaryBridgeZ);
    const roadDist = Math.min(headland.dist, eastShoreBoost * 0.9);
    if (roadDist < 22.0 && x <= P.forecourtMaxX + 2.0) {
      const targetRoadY =
        eastShoreBoost < headland.dist ? P.estuaryBridgeEndY - 0.1 : headland.targetElevY - 0.12;
      const roadW = 1.0 - smoothstep(6.5, 22.0, roadDist);
      h = Math.max(h, -4.5 + roadW * (targetRoadY + 4.5));
      if (roadDist < 7.2) {
        const flatW = 1.0 - smoothstep(3.8, 7.2, roadDist);
        h = h * (1.0 - flatW) + targetRoadY * flatW;
      }
    }
    // Forecourt plateau bedrock directly under Sunset Gatehouse (clamped slightly below 6.2m slab)
    if (
      x >= P.forecourtMinX - 4.0 &&
      x <= P.forecourtMaxX + 1.0 &&
      z >= P.forecourtMinZ - 5.0 &&
      z <= P.forecourtMaxZ + 5.0
    ) {
      const fW =
        smoothstep(P.forecourtMinX - 4.0, P.forecourtMinX + 1.0, x) *
        (1.0 - smoothstep(P.forecourtMaxX - 1.5, P.forecourtMaxX + 1.0, x)) *
        (1.0 - smoothstep(10.0, 15.0, Math.abs(z - P.z)));
      h = h * (1.0 - fW) + (P.forecourtY - 0.18) * fW;
    }
  }

  // 3. Open Deep Sea Strait beneath 4-Arch Sea-Aqueduct (x=331..395)
  if (x >= 331.0 && x <= 395.5 && z >= 776.0 && z <= 868.0) {
    const seaChanW =
      smoothstep(331.0, 342.0, x) *
      (1.0 - smoothstep(388.0, 395.5, x)) *
      (1.0 - smoothstep(30.0, 46.0, Math.abs(z - P.z)));
    h = h * (1.0 - seaChanW) + (-7.2) * seaChanW;
  }

  // 4. Qasr Al-Miraj Offshore Rose-Sandstone Peninsula & Cliff Canyon Massif (395..540, 756..896)
  const penDx = (x - 458.0) / 72.0;
  const penDz = (z - 822.0) / 64.0;
  const penR = Math.hypot(penDx, penDz);
  if (penR < 1.38) {
    // Submerge East Jade Ocean Quay basin safely beneath sea level around (478..516, 854..882)
    const inQuayWater = x >= 476.0 && x <= 525.0 && z >= 852.0 && z <= 892.0;
    if (inQuayWater) {
      const qWaterW =
        smoothstep(476.0, 484.0, x) *
        (1.0 - smoothstep(516.0, 525.0, x)) *
        smoothstep(852.0, 860.0, z) *
        (1.0 - smoothstep(884.0, 892.0, z));
      h = Math.min(h, -5.8 * qWaterW + h * (1.0 - qWaterW));
    } else if (
      x >= P.paradeisosMinX - 2.0 &&
      x <= P.paradeisosMaxX + 2.0 &&
      z >= P.paradeisosMinZ - 2.0 &&
      z <= P.paradeisosMaxZ + 2.0
    ) {
      // Keep bedrock under Sunken Paradeisos terrace below 4.6m floor & 3.25m plunge pool bed
      h = Math.min(h, 2.8);
    } else {
      // Base island sandstone shelf
      const baseLift = (1.0 - smoothstep(0.68, 1.28, penR)) * 13.8 - 7.2;
      h = Math.max(h, baseLift);

      // Towering Rose-Sandstone Cliff Massif enveloping North, East, and South flanks behind Treasury facade
      const cliffDx = (x - 498.0) / 42.0;
      const cliffDz = (z - 820.0) / 54.0;
      const cliffR = Math.hypot(cliffDx, cliffDz);
      if (cliffR < 1.22 && x >= 465.0) {
        const cliffRampX = smoothstep(465.0, 476.0, x);
        const crag =
          fbm2D(x * 0.055 + 2.2, z * 0.055 - 1.7, 2) * 3.4 +
          Math.sin(x * 0.12 - z * 0.09) * 1.4;
        const cliffHeight = 8.0 + cliffRampX * (1.0 - smoothstep(0.45, 1.18, cliffR)) * (29.5 + crag);
        h = Math.max(h, cliffHeight);
      }

      // Clamp bedrock inside Open Chahar Bagh Courtyard & Diwan & Hypostyle Treasury Chamber so terrain vertices never bleed through walls/floors
      if (
        x >= P.courtyardMinX - 2.0 &&
        x <= P.courtyardMaxX + 1.5 &&
        z >= P.courtyardMinZ - 2.5 &&
        z <= P.courtyardMaxZ + 2.5
      ) {
        h = Math.min(h, P.courtyardY - 0.9);
      }
      if (
        x >= P.treasuryMinX - 1.5 &&
        x <= P.treasuryMaxX + 4.5 &&
        z >= P.treasuryMinZ - 4.5 &&
        z <= P.treasuryMaxZ + 4.5
      ) {
        h = Math.min(h, P.treasuryFloorY - 0.9);
      }
      // Keep SE Quarry/Cliff Shoulder and East Quay approach tucked cleanly beneath sandstone cliff masonry & stairs (zero terrain bleed behind Paradeisos)
      if (x >= 454.0 && x <= 525.0 && z >= 840.0 && z <= 892.0) {
        const southDrop = smoothstep(840.0, 847.0, z);
        const quayApproachDrop = smoothstep(850.0, 859.0, z);
        const maxShoulderH = 9.2 - quayApproachDrop * 9.0;
        h = Math.min(h, h * (1.0 - southDrop) + maxShoulderH * southDrop);
      }
    }
  }

  return h;
}
// #endregion

// ======================== WATER BASIN QUERIES ======================== \\
// #region Water Basin Queries
export function qasrMirajWaterSurfaceAt(
  x: number,
  z: number,
  currentY?: number
): number | null {
  // 1. North Courtyard Garden Koi Pool
  if (
    Math.hypot(x - P.northPondX, z - P.northPondZ) <= P.gardenPondR &&
    (currentY === undefined || currentY >= P.courtyardY - 2.2)
  ) {
    return P.gardenPondWaterY;
  }
  // 2. South Courtyard Garden Koi Pool
  if (
    Math.hypot(x - P.southPondX, z - P.southPondZ) <= P.gardenPondR &&
    (currentY === undefined || currentY >= P.courtyardY - 2.2)
  ) {
    return P.gardenPondWaterY;
  }
  // 3. Sunken Paradeisos Plunge Koi Pool
  if (
    Math.hypot(x - P.plungePoolX, z - P.plungePoolZ) <= P.plungePoolR &&
    (currentY === undefined || (currentY >= 1.5 && currentY <= P.courtyardY - 1.5))
  ) {
    return P.plungePoolWaterY;
  }
  return null;
}
// #endregion

// ======================== WALKABLE DECKS, STAIRS & ROOFS ======================== \\
// #region Walkable Surfaces
export function qasrMirajWalkableHeightAt(
  x: number,
  z: number,
  currentY?: number
): { readonly height: number; readonly surface: MirajWalkSurface } | null {
  // Fast exit outside Spice Coast Trail + Qasr Al-Miraj Complex
  const nearBridge = x >= P.estuaryBridgeStartX - 6.0 && x <= 332.0 && z >= 756.0 && z <= 838.0;
  const nearPalace = Math.hypot(x - P.x, z - P.z) <= P.zoneRadius + 16.0;
  if (!nearBridge && !nearPalace) return null;

  const preferClosest = (candidates: Array<{ height: number; surface: MirajWalkSurface }>) => {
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

  const candidates: Array<{ height: number; surface: MirajWalkSurface }> = [];

  // 1. Southern Estuary 3-Arch Bridge (x=196..252, z=766 +- 3.2)
  if (
    x >= P.estuaryBridgeStartX &&
    x <= P.estuaryBridgeEndX &&
    Math.abs(z - P.estuaryBridgeZ) <= P.estuaryBridgeHalfW
  ) {
    const bh = mirajEstuaryBridgeHeightAt(x);
    if (bh !== null) candidates.push({ height: bh, surface: 'bridge' });
  }

  // 2. Sunset Forecourt Gatehouse Terrace (x=312..330, z=810..830, y=6.2m)
  if (
    x >= P.forecourtMinX &&
    x <= P.forecourtMaxX &&
    z >= P.forecourtMinZ &&
    z <= P.forecourtMaxZ
  ) {
    candidates.push({ height: P.forecourtY, surface: 'bridge' });
  }

  // 3. 4-Arch Sea-Aqueduct Causeway (x=330..396, z=820 +- 4.2)
  if (x >= P.bridgeStartX && x <= P.bridgeEndX && Math.abs(z - P.z) <= P.bridgeHalfW) {
    const ch = mirajCausewayHeightAt(x);
    if (ch !== null) candidates.push({ height: ch, surface: 'bridge' });
  }

  // 4. Minaret Summit Balcony Deck (y = 24.6m) with open south Ladder Hatch Cutout
  const minaretD = Math.hypot(x - P.minaretX, z - P.minaretZ);
  if (minaretD <= P.minaretRadius) {
    const inHatch =
      Math.abs(x - QASR_MIRAJ_LADDER.ladderX) <= 1.25 &&
      z >= QASR_MIRAJ_LADDER.ladderZ - 1.1 &&
      z <= QASR_MIRAJ_LADDER.ladderZ + 1.35;
    if (!inHatch) {
      candidates.push({ height: P.minaretDeckY, surface: 'tower' });
    }
  }

  // 5. Enterable West Scholar's Diwan Floor (8.0m) & Roof (13.2m)
  if (x >= P.diwanMinX && x <= P.diwanMaxX && z >= P.diwanMinZ && z <= P.diwanMaxZ) {
    candidates.push({ height: P.diwanFloorY, surface: 'cabin' });
    candidates.push({ height: P.diwanRoofY, surface: 'cabin' });
  }

  // 6. Treasury Stair Podium (7.8m -> 8.2m) & Rock-Cut Treasury Hall Floor (8.2m) & Roof Cliff (19.6m)
  if (
    x >= P.treasuryStairMinX &&
    x <= P.treasuryStairMaxX &&
    z >= P.treasuryStairMinZ &&
    z <= P.treasuryStairMaxZ
  ) {
    const tPod = (x - P.treasuryStairMinX) / (P.treasuryStairMaxX - P.treasuryStairMinX);
    candidates.push({
      height: P.courtyardY + tPod * (P.treasuryFloorY - P.courtyardY),
      surface: 'bridge',
    });
  }
  if (
    x >= P.treasuryMinX &&
    x <= P.treasuryMaxX &&
    z >= P.treasuryMinZ &&
    z <= P.treasuryMaxZ
  ) {
    candidates.push({ height: P.treasuryFloorY, surface: 'cabin' });
    candidates.push({ height: P.treasuryRoofY, surface: 'cabin' });
  }

  // 7. Chahar Bagh Grand Courtyard Terrace (with twin Koi Pool wading depths)
  if (
    x >= P.courtyardMinX &&
    x <= P.courtyardMaxX &&
    z >= P.courtyardMinZ &&
    z <= P.courtyardMaxZ &&
    !(x >= P.diwanMinX && x <= P.diwanMaxX && z >= P.diwanMinZ && z <= P.diwanMaxZ)
  ) {
    const dNorthPond = Math.hypot(x - P.northPondX, z - P.northPondZ);
    const dSouthPond = Math.hypot(x - P.southPondX, z - P.southPondZ);
    if (dNorthPond <= P.gardenPondR || dSouthPond <= P.gardenPondR) {
      candidates.push({ height: P.gardenPondBedY, surface: 'bridge' });
    } else {
      candidates.push({ height: P.courtyardY, surface: 'bridge' });
    }
  }

  // 8. South Twin Descent Stair (z=854..864, 7.8m -> 4.6m)
  if (
    x >= P.southStairMinX &&
    x <= P.southStairMaxX &&
    z >= P.southStairTopZ &&
    z <= P.southStairFootZ
  ) {
    const tDown = (P.southStairFootZ - z) / (P.southStairFootZ - P.southStairTopZ);
    candidates.push({
      height: P.paradeisosY + tDown * (P.courtyardY - P.paradeisosY),
      surface: 'bridge',
    });
  }

  // 9. Sunken Southern Paradeisos Plunge Terrace & Koi Pool Bed
  if (
    x >= P.paradeisosMinX &&
    x <= P.paradeisosMaxX &&
    z >= P.paradeisosMinZ &&
    z <= P.paradeisosMaxZ
  ) {
    const poolD = Math.hypot(x - P.plungePoolX, z - P.plungePoolZ);
    if (poolD <= P.plungePoolR) {
      candidates.push({ height: P.plungePoolBedY, surface: 'bridge' });
    } else {
      candidates.push({ height: P.paradeisosY, surface: 'bridge' });
    }
  }

  // 10. East Quay Descent Stair (x=456..478, 4.6m -> 1.8m) & East Jade Sea Quay (1.8m)
  if (
    x >= P.quayStairMinX &&
    x <= P.quayStairMaxX &&
    z >= P.quayStairMinZ &&
    z <= P.quayStairMaxZ
  ) {
    const tQuay = (P.quayStairMaxX - x) / (P.quayStairMaxX - P.quayStairMinX);
    candidates.push({
      height: P.quayY + tQuay * (P.paradeisosY - P.quayY),
      surface: 'bridge',
    });
  }
  if (x >= P.quayMinX && x <= P.quayMaxX && z >= P.quayMinZ && z <= P.quayMaxZ) {
    candidates.push({ height: P.quayY, surface: 'pier' });
  }

  return preferClosest(candidates);
}

/** Weatherproof interior ceiling heights for Diwan Library and Treasury Hypostyle Hall. */
export function qasrMirajRoofHeightAt(x: number, z: number): number | null {
  if (x >= P.diwanMinX && x <= P.diwanMaxX && z >= P.diwanMinZ && z <= P.diwanMaxZ) {
    return P.diwanRoofY;
  }
  if (
    x >= P.treasuryMinX &&
    x <= P.treasuryMaxX &&
    z >= P.treasuryMinZ &&
    z <= P.treasuryMaxZ
  ) {
    return P.treasuryRoofY;
  }
  return null;
}
// #endregion

// ======================== MINIMAP SURFACE COLORS ======================== \\
// #region Minimap Surface Colors
export function qasrMirajMinimapColorAt(
  x: number,
  z: number
): [number, number, number] | null {
  if (Math.hypot(x - P.x, z - P.z) > 136.0 && mirajTrailInfoAt(x, z).dist > 4.2 && !(x >= P.estuaryBridgeStartX && x <= P.estuaryBridgeEndX && Math.abs(z - P.estuaryBridgeZ) <= P.estuaryBridgeHalfW + 0.6)) {
    return null;
  }
  if (Math.hypot(x - P.minaretX, z - P.minaretZ) <= P.minaretRadius) {
    return [244, 198, 94]; // Gilded Minaret Dome
  }
  if (x >= P.treasuryMinX && x <= P.treasuryMaxX && z >= P.treasuryMinZ && z <= P.treasuryMaxZ) {
    return [196, 118, 92]; // Rose-Ochre Canyon Treasury Cliff Roof
  }
  if (x >= P.diwanMinX && x <= P.diwanMaxX && z >= P.diwanMinZ && z <= P.diwanMaxZ) {
    return [46, 152, 168]; // Turquoise-Tiled Diwan Roof
  }
  if (x >= P.courtyardMinX && x <= P.courtyardMaxX && z >= P.courtyardMinZ && z <= P.courtyardMaxZ) {
    if (
      Math.hypot(x - P.northPondX, z - P.northPondZ) <= P.gardenPondR ||
      Math.hypot(x - P.southPondX, z - P.southPondZ) <= P.gardenPondR
    ) {
      return [38, 194, 214]; // Turquoise Garden Koi Pools
    }
    if (Math.hypot(x - P.pavilionX, z - P.pavilionZ) <= P.pavilionRadius) {
      return [242, 224, 174]; // Golden Fountain Pavilion
    }
    return [222, 194, 162]; // Rose-Cream Courtyard Travertine
  }
  if (x >= P.paradeisosMinX && x <= P.paradeisosMaxX && z >= P.paradeisosMinZ && z <= P.paradeisosMaxZ) {
    if (Math.hypot(x - P.plungePoolX, z - P.plungePoolZ) <= P.plungePoolR) {
      return [38, 194, 214];
    }
    return [214, 184, 152];
  }
  if (x >= P.quayMinX && x <= P.quayMaxX && z >= P.quayMinZ && z <= P.quayMaxZ) {
    return [174, 156, 128]; // Jade Ocean Quay
  }
  if (x >= P.bridgeStartX && x <= P.bridgeEndX && Math.abs(z - P.z) <= P.bridgeHalfW + 0.6) {
    return [224, 192, 156]; // 4-Arch Sea-Aqueduct
  }
  if (x >= P.forecourtMinX && x <= P.forecourtMaxX && z >= P.forecourtMinZ && z <= P.forecourtMaxZ) {
    return [212, 182, 148]; // Sunset Forecourt
  }
  if (
    x >= P.estuaryBridgeStartX &&
    x <= P.estuaryBridgeEndX &&
    Math.abs(z - P.estuaryBridgeZ) <= P.estuaryBridgeHalfW + 0.6
  ) {
    return [212, 184, 146]; // Southern Estuary Arch Bridge
  }
  if (mirajTrailInfoAt(x, z).dist <= 3.4) {
    return [204, 174, 134]; // Spice Coast Road
  }
  return null;
}
// #endregion
