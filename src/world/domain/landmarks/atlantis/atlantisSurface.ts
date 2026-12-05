// ============================================================================
// MODULE: World / Domain / Landmarks / Atlantis / Surface
// DESIGN: Pure terrain carve, Dry-Dome water exclusion, walkable Colosseum tiers,
//         viaduct bridges, and minimap projection for Deep-Sea Atlantis (SRP)
// SUMMARY: Contains zero Three.js dependencies so terrainMath and node:test suites
//          evaluate identically in headless tests and live 3D simulation.
// ============================================================================

export type AtlantisWalkSurface = 'ground' | 'bridge' | 'tower' | 'cabin' | 'pier';
import {
  ATLANTIS_NORTH_CITADEL_POS,
  ATLANTIS_PALACE_DISTRICTS,
  ATLANTIS_POSEIDON_STATUE_POS,
  ATLANTIS_REEF_PEAKS,
  ATLANTIS_THRONE_DAIS,
  RUINED_ATLANTIS_POS,
} from './atlantisLayout';

function smoothstepAtlantis(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Summary: Returns true when world (x, z) falls inside the overall Atlantis deep-ocean basin.
 */
export function isInsideAtlantisBasin(x: number, z: number): boolean {
  const dx = x - RUINED_ATLANTIS_POS.x;
  const dz = z - RUINED_ATLANTIS_POS.z;
  return Math.abs(dx) <= 220.0 && Math.abs(dz) <= 220.0 && dx * dx + dz * dz <= 218.0 * 218.0;
}

/**
 * Summary: Computes the outer crystal-water Force-Dome ceiling height at horizontal point (x, z).
 * Returns null outside the dome footprint.
 */
export function atlantisDomeCeilingYAt(x: number, z: number): number | null {
  const r = Math.hypot(x - RUINED_ATLANTIS_POS.x, z - RUINED_ATLANTIS_POS.z);
  if (r > RUINED_ATLANTIS_POS.domeBaseRadius) return null;
  const u = r / RUINED_ATLANTIS_POS.domeBaseRadius;
  const rise = RUINED_ATLANTIS_POS.domeApexY - RUINED_ATLANTIS_POS.domeBaseY;
  return RUINED_ATLANTIS_POS.domeBaseY + rise * Math.sqrt(Math.max(0, 1 - u * u));
}

/**
 * Summary: Returns true when the given 3D point lies INSIDE the dry air pocket shielded by the Force-Dome.
 * Swimming above the exterior dome shell returns false so the open sea still surrounds the top of the dome.
 */
export function isInsideAtlantisDryDome(x: number, z: number, currentY?: number): boolean {
  const dx = x - RUINED_ATLANTIS_POS.x;
  const dz = z - RUINED_ATLANTIS_POS.z;
  const r = Math.hypot(dx, dz);
  if (r > RUINED_ATLANTIS_POS.domeBaseRadius - 0.6) return false;
  if (currentY === undefined) {
    return r <= RUINED_ATLANTIS_POS.domeInteriorRadius;
  }
  if (currentY < RUINED_ATLANTIS_POS.seabedY - 2.0) return false;

  // Outside the Colosseum rim radius, only the 4 cardinal gateway vestibules keep air dry below doorway lintel height
  if (r > RUINED_ATLANTIS_POS.colosseumWallInnerR) {
    const inGatewayAisle =
      Math.abs(dx) <= RUINED_ATLANTIS_POS.gatewayHalfWidth ||
      Math.abs(dz) <= RUINED_ATLANTIS_POS.gatewayHalfWidth;
    return inGatewayAisle && currentY <= RUINED_ATLANTIS_POS.gatewayClearTopY;
  }

  const ceilY = atlantisDomeCeilingYAt(x, z);
  if (ceilY === null) return false;
  return currentY < ceilY - 0.25;
}

/**
 * Summary: Returns true when a submerged underwater explorer/camera is in the deep-ocean Atlantis zone OUTSIDE the Dry Dome.
 */
export function isInsideAtlantisSubmergedZone(x: number, z: number, currentY?: number): boolean {
  if (currentY !== undefined && currentY >= -0.45) return false;
  const r = Math.hypot(x - RUINED_ATLANTIS_POS.x, z - RUINED_ATLANTIS_POS.z);
  if (r > 195.0) return false;
  return !isInsideAtlantisDryDome(x, z, currentY);
}

/**
 * Summary: Sculpted deep-ocean crater terrain height under Atlantis (-32m abyssal floor + perimeter coral reef cliffs).
 */
export function atlantisTerrainHeightAt(x: number, z: number, baseOceanFloorH: number): number {
  const dx = x - RUINED_ATLANTIS_POS.x;
  const dz = z - RUINED_ATLANTIS_POS.z;
  if (Math.abs(dx) > 220.0 || Math.abs(dz) > 220.0) return baseOceanFloorH;
  const dist = Math.hypot(dx, dz);
  if (dist >= 216.0) return baseOceanFloorH;

  // Smooth deep crater carve: -32.0m inside r <= 155m, rising smoothly back to baseOceanFloorH by r = 216m
  const basinWeight = 1.0 - smoothstepAtlantis(152.0, 214.0, dist);
  const microWave =
    Math.sin(dx * 0.085) * Math.cos(dz * 0.085) * 0.42 +
    Math.sin((dx + dz) * 0.16) * 0.2;
  let craterH = RUINED_ATLANTIS_POS.seabedY + microWave * smoothstepAtlantis(54.0, 120.0, dist);

  // Sculpted coral-reef perimeter ridge mounds around r = 135..175m (keeps the 4 cardinal approaches clear)
  const nearCardinalApproach = Math.abs(dx) <= 13.0 || Math.abs(dz) <= 13.0;
  if (!nearCardinalApproach && dist >= 106.0) {
    for (let i = 0; i < ATLANTIS_REEF_PEAKS.length; i++) {
      const rp = ATLANTIS_REEF_PEAKS[i];
      const pd = Math.hypot(dx - rp.localX, dz - rp.localZ);
      if (pd < rp.radius) {
        const w = 1.0 - smoothstepAtlantis(2.0, rp.radius, pd);
        craterH = Math.max(craterH, craterH * (1 - w) + rp.topY * w);
      }
    }
  }

  return baseOceanFloorH * (1.0 - basinWeight) + craterH * basinWeight;
}

/**
 * Summary: Returns `null` inside the Dry Arena Dome so no water occupies the boss arena;
 * returns `undefined` elsewhere so ocean `WATER_LEVEL` applies seamlessly.
 */
export function atlantisWaterSurfaceAt(x: number, z: number, currentY?: number): number | null | undefined {
  if (!isInsideAtlantisBasin(x, z)) return undefined;
  if (isInsideAtlantisDryDome(x, z, currentY)) {
    return null;
  }
  return undefined;
}

/**
 * Summary: Resolves walkable floors across the Surface Wayfinder Dock, Dry Arena Floor, Throne Dais,
 * Colosseum Seating Tiers, Upper Rim Promenade, Cardinal Viaduct Bridges, Districts, Citadel & Poseidon Acropolis.
 */
export function atlantisWalkableHeightAt(
  x: number,
  z: number,
  currentY?: number
): { height: number; surface: AtlantisWalkSurface } | null {
  const dx = x - RUINED_ATLANTIS_POS.x;
  const dz = z - RUINED_ATLANTIS_POS.z;

  // 1) Compact Floating Surface Wayfinder Mooring Pier at (dockX = 886, dockZ = 420, y = 2.15)
  const onSurfaceWayfinderDock =
    x >= RUINED_ATLANTIS_POS.dockX - 2.2 &&
    x <= RUINED_ATLANTIS_POS.dockX + 9.2 &&
    Math.abs(z - RUINED_ATLANTIS_POS.dockZ) <= 5.0 &&
    (currentY === undefined || currentY >= -3.0);
  if (onSurfaceWayfinderDock) {
    return { height: RUINED_ATLANTIS_POS.dockY, surface: 'bridge' };
  }

  const dist = Math.hypot(dx, dz);
  if (dist > 152.0) return null;

  // 2) North Arena Sovereign Throne Dais steps (inside Dry Dome at localZ = -28)
  const throneDist = Math.hypot(dx - ATLANTIS_THRONE_DAIS.localX, dz - ATLANTIS_THRONE_DAIS.localZ);
  if (throneDist <= ATLANTIS_THRONE_DAIS.topRadius) {
    return { height: ATLANTIS_THRONE_DAIS.topY, surface: 'bridge' };
  }
  if (throneDist <= ATLANTIS_THRONE_DAIS.step1Radius) {
    return { height: ATLANTIS_THRONE_DAIS.step1TopY, surface: 'bridge' };
  }

  // 3) Main Circular Dry Arena Floor (r <= 38.0m, y = -26.0m)
  if (dist <= RUINED_ATLANTIS_POS.innerArenaRadius) {
    return { height: RUINED_ATLANTIS_POS.arenaFloorY, surface: 'bridge' };
  }

  // 4) 4 Cardinal Monumental Gateway Aisles passing cleanly through the Colosseum ring
  const inGatewayCorridor =
    Math.abs(dx) <= RUINED_ATLANTIS_POS.gatewayHalfWidth ||
    Math.abs(dz) <= RUINED_ATLANTIS_POS.gatewayHalfWidth;
  if (dist <= RUINED_ATLANTIS_POS.colosseumWallOuterR + 1.2 && inGatewayCorridor) {
    if (
      dist >= RUINED_ATLANTIS_POS.colosseumWallInnerR &&
      currentY !== undefined &&
      currentY >= RUINED_ATLANTIS_POS.colosseumRimY - 1.4
    ) {
      return { height: RUINED_ATLANTIS_POS.colosseumRimY, surface: 'bridge' };
    }
    return { height: RUINED_ATLANTIS_POS.arenaFloorY, surface: 'bridge' };
  }

  // 5) Stepped Colosseum Amphitheater Seating Tiers (6 climbable tiers of +0.50m inside r = 38.0..46.8m)
  if (dist > RUINED_ATLANTIS_POS.innerArenaRadius && dist <= RUINED_ATLANTIS_POS.colosseumWallInnerR) {
    const tierSpan = RUINED_ATLANTIS_POS.colosseumWallInnerR - RUINED_ATLANTIS_POS.innerArenaRadius;
    const tierIdx = Math.min(5, Math.max(0, Math.floor(((dist - RUINED_ATLANTIS_POS.innerArenaRadius) / tierSpan) * 6)));
    return {
      height: RUINED_ATLANTIS_POS.arenaFloorY + 0.5 + tierIdx * 0.5,
      surface: 'bridge',
    };
  }

  // 6) Colosseum Upper Rim Promenade (r = 46.8..50.8m) when walking on upper gallery rim
  if (dist >= RUINED_ATLANTIS_POS.colosseumWallInnerR && dist <= RUINED_ATLANTIS_POS.colosseumWallOuterR) {
    if (currentY !== undefined && currentY >= RUINED_ATLANTIS_POS.colosseumRimY - 2.0) {
      return { height: RUINED_ATLANTIS_POS.colosseumRimY, surface: 'bridge' };
    }
    return { height: RUINED_ATLANTIS_POS.arenaFloorY, surface: 'bridge' };
  }

  // 7) 4 Grand Cardinal Viaduct Bridges & Connecting Ring Boulevards (y = -26.0m)
  const onCardinalViaduct =
    dist <= 124.0 && (Math.abs(dx) <= 5.2 || Math.abs(dz) <= 5.2);
  if (onCardinalViaduct) {
    return { height: RUINED_ATLANTIS_POS.arenaFloorY, surface: 'bridge' };
  }

  // Elevated Sunken Aqueduct Sky-Bridges spanning between districts at y = -17.5m when swimming near top
  const onAqueductRing =
    dist >= 68.5 &&
    dist <= 75.5 &&
    !inGatewayCorridor &&
    currentY !== undefined &&
    currentY >= RUINED_ATLANTIS_POS.aqueductDeckY - 1.4 &&
    currentY <= RUINED_ATLANTIS_POS.aqueductDeckY + 2.5;
  if (onAqueductRing) {
    return { height: RUINED_ATLANTIS_POS.aqueductDeckY, surface: 'bridge' };
  }

  // 8) Stepped North Citadel Terrace & Poseidon Acropolis Plazas
  const citDist = Math.hypot(x - ATLANTIS_NORTH_CITADEL_POS.x, z - ATLANTIS_NORTH_CITADEL_POS.z);
  if (citDist <= 22.0) {
    if (citDist <= 14.0) return { height: ATLANTIS_NORTH_CITADEL_POS.terraceTopY, surface: 'bridge' };
    if (citDist <= 18.0) return { height: -25.25, surface: 'bridge' };
    return { height: RUINED_ATLANTIS_POS.arenaFloorY, surface: 'bridge' };
  }

  const posDist = Math.hypot(x - ATLANTIS_POSEIDON_STATUE_POS.x, z - ATLANTIS_POSEIDON_STATUE_POS.z);
  if (posDist <= 22.0) {
    if (posDist <= 9.0 && currentY !== undefined && currentY >= ATLANTIS_POSEIDON_STATUE_POS.pedestalTopY - 1.5) {
      return { height: ATLANTIS_POSEIDON_STATUE_POS.pedestalTopY, surface: 'bridge' };
    }
    if (posDist <= 14.0) return { height: ATLANTIS_POSEIDON_STATUE_POS.terraceTopY, surface: 'bridge' };
    if (posDist <= 18.0) return { height: -25.25, surface: 'bridge' };
    return { height: RUINED_ATLANTIS_POS.arenaFloorY, surface: 'bridge' };
  }

  // 9) Diagonal Palace Districts & Connecting Plazas
  for (let i = 0; i < ATLANTIS_PALACE_DISTRICTS.length; i++) {
    const d = ATLANTIS_PALACE_DISTRICTS[i];
    if (Math.hypot(x - d.x, z - d.z) <= d.radius) {
      return { height: d.floorY, surface: 'bridge' };
    }
  }

  // Diagonal sunken boulevard cross-streets linking Viaducts to Corner Palaces
  const diagDistA = Math.abs(dx - dz) * 0.70710678;
  const diagDistB = Math.abs(dx + dz) * 0.70710678;
  if (dist >= 50.0 && dist <= 112.0 && (diagDistA <= 5.5 || diagDistB <= 5.5)) {
    return { height: RUINED_ATLANTIS_POS.arenaFloorY, surface: 'bridge' };
  }

  // Outer Citadel Plaza Ring (r = 50.6..64m) around the Colosseum base
  if (dist <= 64.0) {
    return { height: RUINED_ATLANTIS_POS.arenaFloorY, surface: 'bridge' };
  }

  return null;
}

/**
 * Summary: Top-down minimap pixel RGB color for Deep-Sea Atlantis.
 */
export function atlantisMinimapColorAt(
  x: number,
  z: number
): [number, number, number] | null {
  const dx = x - RUINED_ATLANTIS_POS.x;
  const dz = z - RUINED_ATLANTIS_POS.z;
  const dist = Math.hypot(dx, dz);

  // Floating Wayfinder Dock on surface west of Atlantis
  if (
    x >= RUINED_ATLANTIS_POS.dockX - 2.0 &&
    x <= RUINED_ATLANTIS_POS.dockX + 9.0 &&
    Math.abs(z - RUINED_ATLANTIS_POS.dockZ) <= 5.0
  ) {
    return [196, 224, 236];
  }

  if (dist > 158.0) return null;

  // Glowing Cyan Citadel Beam at North Citadel
  if (Math.hypot(dx - ATLANTIS_NORTH_CITADEL_POS.localX, dz - ATLANTIS_NORTH_CITADEL_POS.localZ) <= 6.5) {
    return [56, 238, 255];
  }
  // Poseidon Acropolis Golden Trident Emblem
  if (Math.hypot(dx - ATLANTIS_POSEIDON_STATUE_POS.localX, dz - ATLANTIS_POSEIDON_STATUE_POS.localZ) <= 13.5) {
    return [232, 192, 82];
  }
  // North Arena Boss Throne Dais
  if (Math.hypot(dx - ATLANTIS_THRONE_DAIS.localX, dz - ATLANTIS_THRONE_DAIS.localZ) <= 6.5) {
    return [214, 168, 64];
  }
  // Central Golden Arcane Seal inside Arena
  if (dist <= 9.5 || Math.abs(dist - 22.0) <= 1.2) {
    return [218, 178, 72];
  }
  // Dry Arena Marble & Sand Floor
  if (dist <= RUINED_ATLANTIS_POS.innerArenaRadius) {
    return [216, 206, 178];
  }
  // Gateway Aisles
  if (
    dist <= RUINED_ATLANTIS_POS.colosseumWallOuterR &&
    (Math.abs(dx) <= RUINED_ATLANTIS_POS.gatewayHalfWidth ||
      Math.abs(dz) <= RUINED_ATLANTIS_POS.gatewayHalfWidth)
  ) {
    return [188, 212, 228];
  }
  // Dome Rim Glow
  if (Math.abs(dist - RUINED_ATLANTIS_POS.domeBaseRadius) <= 2.4) {
    return [54, 214, 245];
  }
  // Colosseum Tiers
  if (dist <= RUINED_ATLANTIS_POS.colosseumWallOuterR) {
    return [142, 178, 202];
  }
  // Cardinal Viaducts & Ring Plazas
  if (dist <= 122.0 && (Math.abs(dx) <= 5.2 || Math.abs(dz) <= 5.2)) {
    return [130, 176, 198];
  }
  for (let i = 0; i < ATLANTIS_PALACE_DISTRICTS.length; i++) {
    const d = ATLANTIS_PALACE_DISTRICTS[i];
    if (Math.hypot(x - d.x, z - d.z) <= d.radius) {
      return [102, 158, 186];
    }
  }
  // Deep Ocean Abyss around submerged districts
  return [18, 102, 152];
}
