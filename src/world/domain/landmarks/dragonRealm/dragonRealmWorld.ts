// ============================================================================
// MODULE: World / Domain / Landmarks / Dragon Realm World Queries
// DESIGN: Pure analytical floor heights, portal proximity queries, and collider
//         boxes for both the Surface Dragon Mirror Shrine and Dragon Realm (SRP)
// SUMMARY: Provides walkableHeightAt floor overrides, zero-water masks, solid
//          colliders, and portal traversal triggers without Three.js dependencies.
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import type { ISolidBuildingBox } from '../../worldTypes';
import {
  DRAGON_PORTAL_SHRINE_POS,
  DRAGON_REALM_ARRIVAL_DAIS,
  DRAGON_REALM_BOUNDS,
  DRAGON_REALM_CAUSEWAY,
  DRAGON_REALM_EAST_BRIDGE,
  DRAGON_REALM_EAST_DAIS,
  DRAGON_REALM_LAVA_VENTS,
  DRAGON_REALM_NORTH_THRONE,
  DRAGON_REALM_ORIGIN,
  DRAGON_REALM_PLAZA,
  DRAGON_REALM_RETURN_GATE,
  DRAGON_REALM_WEST_DAIS,
  DRAGON_SHRINE_BRIDGES,
  DRAGON_SHRINE_CIRCUMFERENTIAL_PASS,
  DRAGON_SHRINE_CRATER_ICE_FORMATIONS,
  DRAGON_SHRINE_CRATER_LADDERS,
  DRAGON_SHRINE_PASS_HOUSES,
  DRAGON_SHRINE_PASS_LANTERNS,
  DRAGON_SHRINE_WATERFALL_ANGLES,
} from './dragonRealmLayout';
// #endregion

// ======================== HELPER FUNCTIONS ======================== \\
// #region Helpers
function smoothstep01(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function linear01(edge0: number, edge1: number, x: number): number {
  return Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
}

/** Summary: Debug override mode controlled from the World Map in God Mode. */
export type DragonPortalDebugOverride = 'auto' | 'open' | 'closed';

let dragonPortalDebugOverride: DragonPortalDebugOverride = 'auto';

export function getDragonPortalDebugOverride(): DragonPortalDebugOverride {
  return dragonPortalDebugOverride;
}

export function setDragonPortalDebugOverride(mode: DragonPortalDebugOverride): void {
  dragonPortalDebugOverride = mode;
}

export function resetDragonPortalDebugOverride(): void {
  dragonPortalDebugOverride = 'auto';
}

/**
 * Summary: Returns true once the colossal Green Dragon (`species === 'dragon'`) in the Southern Ruins
 *          has been slain.
 */
export function isGreenDragonDefeated(
  animals: ReadonlyArray<{ readonly species: string; readonly isDead?: boolean }>
): boolean {
  const greenDragons = animals.filter((a) => a.species === 'dragon');
  return greenDragons.length > 0 && greenDragons.every((d) => Boolean(d.isDead));
}

/**
 * Summary: Returns true when the Northern Dragon Mirror Portal is active and visible,
 *          respecting the Map debug override or Green Dragon defeat status.
 */
export function isSurfaceDragonPortalActive(
  animals: ReadonlyArray<{ readonly species: string; readonly isDead?: boolean }>
): boolean {
  if (dragonPortalDebugOverride === 'open') return true;
  if (dragonPortalDebugOverride === 'closed') return false;
  return isGreenDragonDefeated(animals);
}

/**
 * Summary: Toggles the Northern Dragon Mirror Portal debug override ON/OFF from the Map UI.
 */
export function toggleDragonPortalDebug(
  animals: ReadonlyArray<{ readonly species: string; readonly isDead?: boolean }>
): boolean {
  const currentlyActive = isSurfaceDragonPortalActive(animals);
  dragonPortalDebugOverride = currentlyActive ? 'closed' : 'open';
  return !currentlyActive;
}

/** Summary: Computes the world-space coordinates of the surface statue's mirror portal center. */
export function getSurfaceDragonMirrorPortalWorldPos(): { x: number; y: number; z: number } {
  const yaw = DRAGON_PORTAL_SHRINE_POS.shrineYaw + DRAGON_PORTAL_SHRINE_POS.statueLocalYawOffset;
  const sinY = Math.sin(yaw);
  const cosY = Math.cos(yaw);
  const lx = DRAGON_PORTAL_SHRINE_POS.mirrorCenterLocal.x;
  const lz = DRAGON_PORTAL_SHRINE_POS.mirrorCenterLocal.z;
  return {
    x: DRAGON_PORTAL_SHRINE_POS.x + lx * cosY + lz * sinY,
    y:
      DRAGON_PORTAL_SHRINE_POS.targetH +
      DRAGON_PORTAL_SHRINE_POS.plinthHeight +
      DRAGON_PORTAL_SHRINE_POS.mirrorCenterLocal.y,
    z: DRAGON_PORTAL_SHRINE_POS.z - lx * sinY + lz * cosY,
  };
}

/** Summary: Computes the world-space center of the return mirror portal inside the Dragon Realm. */
export function getRealmReturnMirrorPortalWorldPos(): { x: number; y: number; z: number } {
  // realmReturnGateGroup sits at (lx, ly, lz) with rotation.y = Math.PI (local +Z points toward -Z in world space)
  return {
    x: DRAGON_REALM_ORIGIN.x + DRAGON_REALM_RETURN_GATE.lx - DRAGON_REALM_RETURN_GATE.mirrorCenterLx,
    y: DRAGON_REALM_ORIGIN.y + DRAGON_REALM_RETURN_GATE.ly + DRAGON_REALM_RETURN_GATE.mirrorCenterLy,
    z: DRAGON_REALM_ORIGIN.z + DRAGON_REALM_RETURN_GATE.lz - DRAGON_REALM_RETURN_GATE.mirrorCenterLz,
  };
}

export function toSurfaceShrineLocal(x: number, z: number): { lx: number; lz: number } {
  const yaw = DRAGON_PORTAL_SHRINE_POS.shrineYaw + DRAGON_PORTAL_SHRINE_POS.statueLocalYawOffset;
  const dx = x - DRAGON_PORTAL_SHRINE_POS.x;
  const dz = z - DRAGON_PORTAL_SHRINE_POS.z;
  const sinY = Math.sin(yaw);
  const cosY = Math.cos(yaw);
  return {
    lx: dx * cosY - dz * sinY,
    lz: dx * sinY + dz * cosY,
  };
}

/**
 * Summary: Computes raw ridge/peak shaping around the Northern Dragon Shrine crater massif:
 *          uses a towering northern rear mountain backdrop (feeding the waterfalls and blending
 *          seamlessly into the map-edge snow peaks), opens the southern front toward the valley,
 *          and carves continuous circumferential mountain passes linking all 3 bridgeheads and outer ramps.
 */
export function surfaceDragonShrineTerrainHeightAt(x: number, z: number, baseH: number): number {
  const { lx, lz } = toSurfaceShrineLocal(x, z);
  const d = Math.hypot(lx, lz);
  const outerR = DRAGON_PORTAL_SHRINE_POS.mountainRingOuterRadius;
  if (d >= outerR) {
    return baseH;
  }

  const targetH = DRAGON_PORTAL_SHRINE_POS.targetH;
  const craterFloorY = DRAGON_PORTAL_SHRINE_POS.craterFloorY;
  const craterOuterR = DRAGON_PORTAL_SHRINE_POS.craterOuterRadius;
  const angFromSouth = Math.atan2(lx, lz);

  const passCfg = DRAGON_SHRINE_CIRCUMFERENTIAL_PASS;
  const absAng = Math.abs(angFromSouth);

  // Towering alpine mountain backdrop behind (North, -Z) and flanking NW/NE shoulders of the crater
  const rearBackdropWeight = smoothstep01(-4.0, -56.0, lz);
  const peakHarmonics =
    Math.pow(Math.abs(Math.sin(angFromSouth * 4.5 + 0.4)), 1.35) * 24.0 +
    Math.pow(Math.abs(Math.cos(angFromSouth * 7.0 - 0.85)), 1.5) * 14.0 +
    Math.sin(lx * 0.065 + lz * 0.052) * 4.8 +
    Math.cos(lx * 0.11 - lz * 0.095) * 2.8;
  const northCrestBoost = smoothstep01(10.0, -90.0, lz) * 14.0;
  const rawPeakH = 74.0 + peakHarmonics + northCrestBoost;

  const rimProfile =
    d < DRAGON_PORTAL_SHRINE_POS.mountainRingPeakRadius
      ? smoothstep01(craterOuterR - 18.0, DRAGON_PORTAL_SHRINE_POS.mountainRingPeakRadius, d)
      : 1.0 - smoothstep01(DRAGON_PORTAL_SHRINE_POS.mountainRingPeakRadius, outerR, d);

  const rearMountainH = baseH + rearBackdropWeight * rimProfile * Math.max(0, rawPeakH - baseH);

  // Open southern/flanking crater rim shelf (holds crater water at targetH while sloping gently to valley baseH)
  const southRimOuterSlope = 1.0 - smoothstep01(112.0, 178.0, d);
  const openRimShelfH = baseH * (1.0 - southRimOuterSlope) + targetH * southRimOuterSlope;
  const combinedOuterH = Math.max(baseH, rearMountainH, openRimShelfH);

  // Carve the deep crater bowl inside d <= craterOuterR (94m), keeping the rim flush at targetH along the pass arc
  const openPassMask = 1.0 - smoothstep01(passCfg.maxAbsAngleRad, passCfg.angleFadeEndRad, absAng);
  let h = combinedOuterH;
  if (d <= craterOuterR + 8.0) {
    const wallT = smoothstep01(60.0, craterOuterR - 2.0, d);
    const craterMicroRock =
      d > 35.0
        ? (Math.sin(lx * 0.15) * Math.cos(lz * 0.14) * 0.55 + Math.sin(d * 0.35) * 0.3) *
          (1.0 - wallT)
        : 0;
    const basinFloor = craterFloorY + craterMicroRock;
    const rawRimH = Math.max(targetH, combinedOuterH);
    const rimOrPeak = rawRimH * (1.0 - openPassMask) + targetH * openPassMask;
    h = basinFloor * (1.0 - wallT) + rimOrPeak * wallT;
  }

  // Continuous Circumferential Mountain Passes curving from West Bridgehead -> South Bridgehead -> East Bridgehead
  if (absAng <= passCfg.angleFadeEndRad && d >= 91.0 && d <= 128.0) {
    const passAngW = 1.0 - smoothstep01(passCfg.maxAbsAngleRad, passCfg.angleFadeEndRad, absAng);
    const radialDist = Math.max(
      0,
      Math.abs(d - passCfg.arcCenterRadius) - (passCfg.arcHalfWidth + 1.5)
    );
    const passRadialW = 1.0 - smoothstep01(0.0, 9.5, radialDist);
    const innerCraterProtect = smoothstep01(89.5, 92.5, d);
    const arcPassW = passAngW * passRadialW * innerCraterProtect;
    if (arcPassW > 0.001) {
      h = h * (1.0 - arcPassW) + targetH * arcPassW;
    }
  }

  // Flat mountain-shelf terraces beneath the 4 Alpine Pass Houses
  for (let i = 0; i < DRAGON_SHRINE_PASS_HOUSES.length; i++) {
    const hh = DRAGON_SHRINE_PASS_HOUSES[i];
    const hd = Math.hypot(lx - hh.lx, lz - hh.lz);
    if (hd < 17.5) {
      const hw = (1.0 - smoothstep01(9.5, 17.5, hd)) * smoothstep01(90.5, 95.5, d);
      if (hw > 0.001) {
        h = h * (1.0 - hw) + targetH * hw;
      }
    }
  }

  // Southern Ceremonial Approach Road leading straight from South Bridgehead out into the snow valley
  if (lz >= 96.0 && lz <= 200.0 && Math.abs(lx) <= 24.0) {
    const roadFloorW = 1.0 - smoothstep01(8.0, 22.0, Math.abs(lx));
    const roadEntryFade = smoothstep01(96.0, 104.0, lz) * (1.0 - smoothstep01(172.0, 198.0, lz));
    const roadW = roadFloorW * roadEntryFade;
    if (roadW > 0.001) {
      const rampOutT = smoothstep01(112.0, passCfg.southRoadEndLz, lz);
      const roadElev = targetH * (1.0 - rampOutT) + baseH * rampOutT;
      h = h * (1.0 - roadW) + roadElev * roadW;
    }
  }

  // Western & Eastern Outer Mountain Pass Descent Ramps linking bridgeheads out to the snow plains
  const sideRamps = [
    { start: passCfg.westRampStart, end: passCfg.westRampEnd },
    { start: passCfg.eastRampStart, end: passCfg.eastRampEnd },
  ] as const;
  for (let i = 0; i < sideRamps.length; i++) {
    const { start, end } = sideRamps[i];
    const vx = end.lx - start.lx;
    const vz = end.lz - start.lz;
    const lenSq = vx * vx + vz * vz;
    const tRaw = ((lx - start.lx) * vx + (lz - start.lz) * vz) / lenSq;
    if (tRaw >= -0.15 && tRaw <= 1.15) {
      const tClamped = Math.max(0, Math.min(1, tRaw));
      const px = start.lx + vx * tClamped;
      const pz = start.lz + vz * tClamped;
      const pDist = Math.hypot(lx - px, lz - pz);
      if (pDist < 17.0) {
        const endFade = tRaw < 0 ? smoothstep01(-0.15, 0.0, tRaw) : 1.0 - smoothstep01(0.86, 1.15, tRaw);
        const rampW =
          (1.0 - smoothstep01(passCfg.sideRampHalfWidth - 1.0, 16.5, pDist)) *
          endFade *
          smoothstep01(94.0, 101.0, d);
        if (rampW > 0.001) {
          const elevT = smoothstep01(0.08, 0.92, tClamped);
          const rampElev = targetH * (1.0 - elevT) + baseH * elevT;
          h = h * (1.0 - rampW) + rampElev * rampW;
        }
      }
    }
  }

  // Carve rocky U-shaped waterfall gorges into the rear cliff faces so cascades pour from inside
  // flanking mountain walls rather than emerging above mountain ridges or hitting mid-wall humps
  for (let i = 0; i < DRAGON_SHRINE_WATERFALL_ANGLES.length; i++) {
    const wfAng = DRAGON_SHRINE_WATERFALL_ANGLES[i];
    const dAng = Math.atan2(Math.sin(angFromSouth - wfAng), Math.cos(angFromSouth - wfAng));
    if (Math.abs(dAng) < 0.185 && d >= 68.0 && d <= 136.0) {
      const angW = 1.0 - smoothstep01(0.038, 0.182, Math.abs(dAng));
      const radW =
        smoothstep01(68.0, 82.0, d) * (1.0 - smoothstep01(121.0, 136.0, d));
      const carveW = angW * radW;
      if (carveW > 0.001) {
        const lipH = targetH + 22.0;
        const sourceH = targetH + 34.0;
        const channelFloorH =
          d >= 93.0
            ? lipH + (sourceH - lipH) * smoothstep01(93.0, 122.0, d)
            : craterFloorY + (lipH - craterFloorY) * smoothstep01(70.0, 93.0, d);
        if (h > channelFloorH) {
          h = h * (1.0 - carveW) + channelFloorH * carveW;
        }
      }
    }
  }

  // Slightly recess terrain beneath outer bridge deck ends so snow never pokes through stone slabs
  for (let i = 0; i < DRAGON_SHRINE_BRIDGES.length; i++) {
    const br = DRAGON_SHRINE_BRIDGES[i];
    const along = lx * br.dirX + lz * br.dirZ;
    const across = Math.abs(-lx * br.dirZ + lz * br.dirX);
    if (along >= br.endDist - 7.0 && along <= br.endDist + 2.5 && across <= br.halfWidth + 1.5) {
      const alongFade =
        smoothstep01(br.endDist - 7.0, br.endDist - 4.0, along) *
        (1.0 - smoothstep01(br.endDist - 0.5, br.endDist + 2.5, along));
      const acrossFade = 1.0 - smoothstep01(br.halfWidth - 0.2, br.halfWidth + 1.5, across);
      h -= 0.18 * alongFade * acrossFade;
    }
  }

  return h;
}

/**
 * Summary: Returns the icy glacial plunge-pool surface height inside the deep Dragon Shrine crater
 *          when queried at crater-floor altitudes (never flooding the elevated plaza or bridges).
 */
export function dragonShrineCraterWaterSurfaceAt(
  x: number,
  z: number,
  currentY?: number
): number | null {
  const { lx, lz } = toSurfaceShrineLocal(x, z);
  const d = Math.hypot(lx, lz);
  if (d > 82.0 || d < DRAGON_PORTAL_SHRINE_POS.plazaOuterRadius - 0.5) {
    return null;
  }
  if (currentY !== undefined && currentY > DRAGON_PORTAL_SHRINE_POS.craterWaterY + 8.0) {
    return null;
  }
  return DRAGON_PORTAL_SHRINE_POS.craterWaterY;
}
// #endregion

// ======================== CONTAINMENT & FLOOR HEIGHTS ======================== \\
// #region Containment & Floor Heights
/**
 * Summary: Returns true when the given world coordinates lie within the isolated
 *          Dragon Mirror Sanctum dimension volume.
 */
export function isInsideDragonRealm(x: number, z: number, currentY?: number): boolean {
  if (
    x < DRAGON_REALM_BOUNDS.minX ||
    x > DRAGON_REALM_BOUNDS.maxX ||
    z < DRAGON_REALM_BOUNDS.minZ ||
    z > DRAGON_REALM_BOUNDS.maxZ
  ) {
    return false;
  }
  if (currentY !== undefined) {
    return currentY >= DRAGON_REALM_BOUNDS.minY && currentY <= DRAGON_REALM_BOUNDS.maxY;
  }
  return true;
}

function blendSegmentRoadHeight(
  lx: number,
  lz: number,
  x0: number,
  z0: number,
  h0: number,
  x1: number,
  z1: number,
  h1: number,
  halfWidth: number,
  skirtWidth: number,
  baseH: number
): number {
  const vx = x1 - x0;
  const vz = z1 - z0;
  const lenSq = vx * vx + vz * vz;
  if (lenSq < 1e-5) return baseH;
  const tRaw = ((lx - x0) * vx + (lz - z0) * vz) / lenSq;
  if (tRaw < -0.12 || tRaw > 1.12) return baseH;
  const t = Math.max(0, Math.min(1, tRaw));
  const px = x0 + vx * t;
  const pz = z0 + vz * t;
  const dist = Math.hypot(lx - px, lz - pz);
  if (dist >= halfWidth + skirtWidth) return baseH;
  const endFade =
    tRaw < 0
      ? smoothstep01(-0.12, 0.0, tRaw)
      : tRaw > 1
        ? 1.0 - smoothstep01(1.0, 1.12, tRaw)
        : 1.0;
  const w = (1.0 - smoothstep01(halfWidth, halfWidth + skirtWidth, dist)) * endFade;
  const targetH = h0 + (h1 - h0) * smoothstep01(0.0, 1.0, t);
  return baseH * (1.0 - w) + targetH * w;
}

export function signedDistToDragonRealmContinent(lx: number, lz: number): number {
  const mainDist = Math.hypot(lx, lz) - 202.0;
  const hydraDist = Math.hypot(lx - DRAGON_REALM_EAST_DAIS.lx, lz - DRAGON_REALM_EAST_DAIS.lz) - 90.0;
  // Capsule bridge corridor linking the main continent eastward to Hydra Expanse
  const bx = Math.max(DRAGON_REALM_EAST_BRIDGE.startLx - 12.0, Math.min(DRAGON_REALM_EAST_BRIDGE.endLx + 12.0, lx));
  const passDist = Math.hypot(lx - bx, lz - DRAGON_REALM_EAST_BRIDGE.lz) - 16.0;
  return Math.min(mainDist, hydraDist, passDist);
}

/**
 * Summary: Pure analytical terrain elevation (relative to DRAGON_REALM_ORIGIN.y) for the
 *          massive two-wing Dragon Realm continent: Main Scorched Volcanic Wasteland +
 *          connected Eastern Sulfuric Expanse for the Astral Hydra (without flat arena circles).
 */
export function dragonRealmTerrainHeightAt(lx: number, lz: number): number {
  const r = Math.hypot(lx, lz);
  const ang = Math.atan2(lx, lz);

  // Rolling volcanic & scorched ashland terrain (gentle walkable relief across both regions)
  let h =
    1.15 +
    Math.sin(lx * 0.028 + lz * 0.019) * 1.45 +
    Math.cos(lx * 0.017 - lz * 0.031) * 1.25 +
    Math.sin(lx * 0.064 - lz * 0.052) * 0.45 +
    Math.cos(r * 0.042 + ang * 2.0) * 0.75;

  // Sunken scorched basins with flat molten floor centers around volcanic lava vents
  for (let i = 0; i < DRAGON_REALM_LAVA_VENTS.length; i++) {
    const vent = DRAGON_REALM_LAVA_VENTS[i];
    const dVent = Math.hypot(lx - vent.lx, lz - vent.lz);
    if (dVent < vent.radius + 11.0) {
      const rimRidge =
        Math.exp(-Math.pow((dVent - (vent.radius + 3.6)) / 3.4, 2.0)) * 2.2;
      h += rimRidge;
      const flatPoolW = 1.0 - smoothstep01(vent.radius * 0.84, vent.radius + 3.0, dVent);
      if (flatPoolW > 0.001) {
        const flatFloorH = -0.85;
        h = h * (1.0 - flatPoolW) + flatFloorH * flatPoolW;
      }
    }
  }

  // Smooth Central Obsidian Crossroads Junction (r = 26m, topLy = 0.8)
  const dPlaza = Math.hypot(lx - DRAGON_REALM_PLAZA.lx, lz - DRAGON_REALM_PLAZA.lz);
  if (dPlaza < DRAGON_REALM_PLAZA.radius + 16.0) {
    const wPlaza = 1.0 - smoothstep01(DRAGON_REALM_PLAZA.radius - 1.0, DRAGON_REALM_PLAZA.radius + 16.0, dPlaza);
    h = h * (1.0 - wPlaza) + DRAGON_REALM_PLAZA.topLy * wPlaza;
  }

  // South Arrival Overlook Plateau (lz = 142, topLy = 4.5)
  const dArrival = Math.hypot(lx - DRAGON_REALM_ARRIVAL_DAIS.lx, lz - DRAGON_REALM_ARRIVAL_DAIS.lz);
  if (dArrival < DRAGON_REALM_ARRIVAL_DAIS.radius + 18.0) {
    const wArr =
      1.0 - smoothstep01(DRAGON_REALM_ARRIVAL_DAIS.radius + 1.0, DRAGON_REALM_ARRIVAL_DAIS.radius + 18.0, dArrival);
    h = h * (1.0 - wArr) + DRAGON_REALM_ARRIVAL_DAIS.topLy * wArr;
  }

  // Northern Ashcrown Citadel Plateau & Stair Approach Slope
  const dNorth = Math.hypot(lx - DRAGON_REALM_NORTH_THRONE.lx, lz - DRAGON_REALM_NORTH_THRONE.lz);
  if (dNorth < DRAGON_REALM_NORTH_THRONE.radius + 20.0) {
    const wNorth =
      1.0 - smoothstep01(DRAGON_REALM_NORTH_THRONE.radius + 1.0, DRAGON_REALM_NORTH_THRONE.radius + 20.0, dNorth);
    h = h * (1.0 - wNorth) + DRAGON_REALM_NORTH_THRONE.topLy * wNorth;
  }

  // Natural rolling Frostfire Bone Necropolis elevation (gentle organic hill, no flat circle rim)
  const dWest = Math.hypot(lx - DRAGON_REALM_WEST_DAIS.lx, lz - DRAGON_REALM_WEST_DAIS.lz);
  if (dWest < 38.0) {
    const wNecro = (1.0 - smoothstep01(12.0, 38.0, dWest)) * 0.45;
    h = h * (1.0 - wNecro) + DRAGON_REALM_WEST_DAIS.topLy * wNecro;
  }

  // Sprawling Eastern Hydra Sulfuric Basin gentle elevation (organic valley, no circle rim)
  const dEast = Math.hypot(lx - DRAGON_REALM_EAST_DAIS.lx, lz - DRAGON_REALM_EAST_DAIS.lz);
  if (dEast < 72.0) {
    const wHydra = (1.0 - smoothstep01(24.0, 72.0, dEast)) * 0.55;
    h = h * (1.0 - wHydra) + DRAGON_REALM_EAST_DAIS.topLy * wHydra;
  }

  // Grand Obsidian Roads linking Crossroads to Arrival, North Citadel, Frostfire Wasteland, and Eastern Hydra Pass
  h = blendSegmentRoadHeight(
    lx,
    lz,
    0,
    DRAGON_REALM_CAUSEWAY.maxLz,
    DRAGON_REALM_CAUSEWAY.baseLy,
    0,
    DRAGON_REALM_CAUSEWAY.minLz,
    DRAGON_REALM_CAUSEWAY.plazaLy,
    DRAGON_REALM_CAUSEWAY.halfWidth,
    6.5,
    h
  );
  h = blendSegmentRoadHeight(
    lx,
    lz,
    0,
    -DRAGON_REALM_PLAZA.radius + 2.0,
    DRAGON_REALM_PLAZA.topLy,
    0,
    DRAGON_REALM_NORTH_THRONE.stairStartLz,
    2.4,
    5.2,
    6.5,
    h
  );
  h = blendSegmentRoadHeight(
    lx,
    lz,
    0,
    DRAGON_REALM_NORTH_THRONE.stairStartLz,
    2.4,
    0,
    DRAGON_REALM_NORTH_THRONE.stairEndLz,
    DRAGON_REALM_NORTH_THRONE.topLy,
    DRAGON_REALM_NORTH_THRONE.stairHalfWidth,
    5.5,
    h
  );
  h = blendSegmentRoadHeight(
    lx,
    lz,
    -24.0,
    -4.0,
    DRAGON_REALM_PLAZA.topLy,
    DRAGON_REALM_WEST_DAIS.lx + 24.0,
    DRAGON_REALM_WEST_DAIS.lz,
    DRAGON_REALM_WEST_DAIS.topLy,
    5.4,
    6.5,
    h
  );
  // Eastern Crossroads -> West Bridge Approach & East Bridge Landfall -> Hydra Sulfuric Expanse
  h = blendSegmentRoadHeight(
    lx,
    lz,
    24.0,
    -4.0,
    DRAGON_REALM_PLAZA.topLy,
    DRAGON_REALM_EAST_BRIDGE.startLx + 2.0,
    DRAGON_REALM_EAST_BRIDGE.lz,
    DRAGON_REALM_EAST_BRIDGE.deckLy - 0.12,
    5.4,
    6.5,
    h
  );
  h = blendSegmentRoadHeight(
    lx,
    lz,
    DRAGON_REALM_EAST_BRIDGE.endLx - 2.0,
    DRAGON_REALM_EAST_BRIDGE.lz,
    DRAGON_REALM_EAST_BRIDGE.deckLy - 0.12,
    DRAGON_REALM_EAST_BRIDGE.endLx + 28.0,
    DRAGON_REALM_EAST_BRIDGE.lz,
    DRAGON_REALM_EAST_DAIS.topLy,
    DRAGON_REALM_EAST_BRIDGE.halfWidth,
    5.0,
    h
  );

  // Volcanic chasm gorge between Main Continent & Hydra Wing (drops cleanly below & beside the East Bridge)
  const bridgeZDist = Math.abs(lz - DRAGON_REALM_EAST_BRIDGE.lz);
  if (lx > 94.0 && lx < 174.0 && bridgeZDist < 68.0) {
    const chasmX = smoothstep01(94.0, 112.0, lx) * (1.0 - smoothstep01(156.0, 174.0, lx));
    const chasmZ = 1.0 - smoothstep01(50.0, 68.0, bridgeZDist);
    h -= chasmX * chasmZ * 12.5;
  }

  // Outer Jagged Volcanic Rim Mountains encircling BOTH wings of the continent (leaving the Eastern Pass open)
  const rimSignedDist = signedDistToDragonRealmContinent(lx, lz);
  if (rimSignedDist > 0.0) {
    const rimT = smoothstep01(0.0, 52.0, rimSignedDist);
    const crags =
      18.0 +
      Math.pow(Math.abs(Math.sin(ang * 5.0 + 0.6)), 1.3) * 14.0 +
      Math.pow(Math.abs(Math.cos(ang * 9.0 - 0.9)), 1.4) * 9.0 +
      Math.sin(lx * 0.08 + lz * 0.07) * 3.5;
    h += rimT * crags;
  }

  return h;
}

/**
 * Summary: Returns true when local (lx, lz) lies inside the playable Dragon Realm continent
 *          (Main Scorched Wasteland, Eastern Chasm Pass, or Eastern Hydra Expanse).
 */
export function isDragonRealmPlayablePoint(lx: number, lz: number): boolean {
  return signedDistToDragonRealmContinent(lx, lz) <= 14.0;
}

/**
 * Summary: Analytical walkable height inside the Dragon Mirror Sanctum dimension.
 * Returns null only past outer continent cliffs, or the walkable floor/ramp Y in world coordinates.
 */
export function dragonRealmWalkableHeightAt(x: number, z: number, currentY?: number): number | null {
  const lx = x - DRAGON_REALM_ORIGIN.x;
  const lz = z - DRAGON_REALM_ORIGIN.z;
  if (!isDragonRealmPlayablePoint(lx, lz)) {
    return null;
  }

  const terrainLy = dragonRealmTerrainHeightAt(lx, lz);
  const onEastBridge =
    lx >= DRAGON_REALM_EAST_BRIDGE.startLx &&
    lx <= DRAGON_REALM_EAST_BRIDGE.endLx &&
    Math.abs(lz - DRAGON_REALM_EAST_BRIDGE.lz) <= DRAGON_REALM_EAST_BRIDGE.halfWidth;
  if (
    !onEastBridge &&
    Math.abs(lz - DRAGON_REALM_EAST_BRIDGE.lz) < 62.0 &&
    lx > 110.0 &&
    lx < 172.0 &&
    terrainLy < -4.2
  ) {
    return null;
  }

  let bestY: number = DRAGON_REALM_ORIGIN.y + terrainLy;

  const take = (y: number) => {
    if (y > bestY) {
      bestY = y;
    }
  };

  // Arrival Overlook Dais
  const dArrival = Math.hypot(lx - DRAGON_REALM_ARRIVAL_DAIS.lx, lz - DRAGON_REALM_ARRIVAL_DAIS.lz);
  if (dArrival <= DRAGON_REALM_ARRIVAL_DAIS.radius) {
    take(DRAGON_REALM_ORIGIN.y + DRAGON_REALM_ARRIVAL_DAIS.topLy);
  }

  // Walkable Return Mirror Ramp rising from Arrival Dais up into the Return Mirror Gate aperture
  if (
    Math.abs(lx) <= DRAGON_REALM_RETURN_GATE.bridgeHalfWidth &&
    lz >= DRAGON_REALM_RETURN_GATE.rampStartLz &&
    lz <= DRAGON_REALM_RETURN_GATE.deckEndLz
  ) {
    const t = linear01(DRAGON_REALM_RETURN_GATE.rampStartLz, DRAGON_REALM_RETURN_GATE.rampTopLz, lz);
    const rampY =
      DRAGON_REALM_ORIGIN.y +
      DRAGON_REALM_RETURN_GATE.ly +
      DRAGON_REALM_RETURN_GATE.bridgeTopLy * t;
    if (currentY === undefined || currentY >= rampY - 2.6) {
      take(rampY);
    }
  }

  // Central Crossroads Junction
  const dPlaza = Math.hypot(lx - DRAGON_REALM_PLAZA.lx, lz - DRAGON_REALM_PLAZA.lz);
  if (dPlaza <= DRAGON_REALM_PLAZA.radius) {
    take(DRAGON_REALM_ORIGIN.y + DRAGON_REALM_PLAZA.topLy);
  }

  // Eastern Chasm Bridge Deck
  if (
    lx >= DRAGON_REALM_EAST_BRIDGE.startLx &&
    lx <= DRAGON_REALM_EAST_BRIDGE.endLx &&
    Math.abs(lz - DRAGON_REALM_EAST_BRIDGE.lz) <= DRAGON_REALM_EAST_BRIDGE.halfWidth
  ) {
    take(DRAGON_REALM_ORIGIN.y + DRAGON_REALM_EAST_BRIDGE.deckLy);
  }

  // Northern Ashcrown Citadel & Ceremonial Staircase
  const dNorth = Math.hypot(lx - DRAGON_REALM_NORTH_THRONE.lx, lz - DRAGON_REALM_NORTH_THRONE.lz);
  if (dNorth <= DRAGON_REALM_NORTH_THRONE.radius) {
    take(DRAGON_REALM_ORIGIN.y + DRAGON_REALM_NORTH_THRONE.topLy);
  }
  if (
    Math.abs(lx) <= DRAGON_REALM_NORTH_THRONE.stairHalfWidth &&
    lz >= DRAGON_REALM_NORTH_THRONE.stairEndLz &&
    lz <= DRAGON_REALM_NORTH_THRONE.stairStartLz
  ) {
    const t = smoothstep01(
      DRAGON_REALM_NORTH_THRONE.stairStartLz,
      DRAGON_REALM_NORTH_THRONE.stairEndLz,
      lz
    );
    take(
      DRAGON_REALM_ORIGIN.y +
        2.4 +
        (DRAGON_REALM_NORTH_THRONE.topLy - 2.4) * t
    );
  }

  return bestY;
}

/**
 * Summary: Surface elevation for the redesigned Northern Dragon Mirror Shrine central stepped
 *          plaza and the three ceremonial arched bridges spanning across the deep crater.
 */
export function surfaceDragonShrineHeightAt(
  x: number,
  z: number,
  currentY?: number
): number | null {
  const { lx, lz } = toSurfaceShrineLocal(x, z);
  const d = Math.hypot(lx, lz);
  const targetH = DRAGON_PORTAL_SHRINE_POS.targetH;

  // 1. Multi-tiered Central Plaza crowning the crater's obsidian pier
  if (d <= DRAGON_PORTAL_SHRINE_POS.plazaOuterRadius) {
    if (d <= DRAGON_PORTAL_SHRINE_POS.plinthTopRadius) {
      return targetH + DRAGON_PORTAL_SHRINE_POS.plinthHeight;
    }
    if (d <= DRAGON_PORTAL_SHRINE_POS.plinthRadius) {
      const t =
        1 -
        smoothstep01(
          DRAGON_PORTAL_SHRINE_POS.plinthTopRadius,
          DRAGON_PORTAL_SHRINE_POS.plinthRadius,
          d
        );
      return (
        targetH +
        DRAGON_PORTAL_SHRINE_POS.plazaMidHeight +
        (DRAGON_PORTAL_SHRINE_POS.plinthHeight - DRAGON_PORTAL_SHRINE_POS.plazaMidHeight) * t
      );
    }
    if (d <= DRAGON_PORTAL_SHRINE_POS.plazaMidRadius) {
      return targetH + DRAGON_PORTAL_SHRINE_POS.plazaMidHeight;
    }
    if (d <= DRAGON_PORTAL_SHRINE_POS.plazaMidRadius + 3.0) {
      const t =
        1 -
        smoothstep01(
          DRAGON_PORTAL_SHRINE_POS.plazaMidRadius,
          DRAGON_PORTAL_SHRINE_POS.plazaMidRadius + 3.0,
          d
        );
      return targetH + DRAGON_PORTAL_SHRINE_POS.plazaMidHeight * t;
    }
    return targetH;
  }

  // 2. Three monumental arched stone bridges crossing the deep crater
  for (let i = 0; i < DRAGON_SHRINE_BRIDGES.length; i++) {
    const br = DRAGON_SHRINE_BRIDGES[i];
    const along = lx * br.dirX + lz * br.dirZ;
    const across = Math.abs(-lx * br.dirZ + lz * br.dirX);
    if (
      along >= br.startDist - 0.8 &&
      along <= br.endDist + 1.2 &&
      across <= br.halfWidth + 0.35
    ) {
      const t = Math.max(0, Math.min(1, (along - br.startDist) / (br.endDist - br.startDist)));
      const deckY = targetH + Math.sin(t * Math.PI) * br.archHeight;
      if (currentY === undefined || currentY >= deckY - 3.2) {
        return deckY;
      }
    }
  }

  // 3. Enterable Alpine Mountain-Pass House floors & front threshold steps
  for (let i = 0; i < DRAGON_SHRINE_PASS_HOUSES.length; i++) {
    const hh = DRAGON_SHRINE_PASS_HOUSES[i];
    const dx = lx - hh.lx;
    const dz = lz - hh.lz;
    if (Math.abs(dx) > 9.0 || Math.abs(dz) > 9.0) continue;
    const cosY = Math.cos(hh.localYaw);
    const sinY = Math.sin(hh.localYaw);
    const hlx = dx * cosY - dz * sinY;
    const hlz = dx * sinY + dz * cosY;
    if (currentY !== undefined && currentY > targetH + hh.wallHeight + 0.5) continue;
    if (Math.abs(hlx) <= hh.halfW + 0.2 && Math.abs(hlz) <= hh.halfD + 0.15) {
      return targetH + hh.floorOffsetY;
    }
    if (
      Math.abs(hlx) <= hh.doorHalfWidth + 0.55 &&
      hlz > hh.halfD + 0.15 &&
      hlz <= hh.halfD + 0.95
    ) {
      const stepT = 1.0 - linear01(hh.halfD + 0.15, hh.halfD + 0.95, hlz);
      return targetH + hh.floorOffsetY * stepT;
    }
  }

  // 4. Crater Sanctuary Rescue Docks (at water level beside the South Bridge pier ladders)
  if (currentY === undefined || currentY <= DRAGON_PORTAL_SHRINE_POS.craterWaterY + 3.8) {
    for (let i = 0; i < DRAGON_SHRINE_CRATER_LADDERS.length; i++) {
      const lad = DRAGON_SHRINE_CRATER_LADDERS[i];
      const dx = lx - lad.dockCenterLx;
      const dz = lz - lad.dockCenterLz;
      if (Math.abs(dx) > 3.5 || Math.abs(dz) > 3.5) continue;
      const cosL = Math.cos(lad.localYaw);
      const sinL = Math.sin(lad.localYaw);
      const localAcross = dx * cosL - dz * sinL;
      const localOut = dx * sinL + dz * cosL;
      if (Math.abs(localAcross) <= 2.15 && Math.abs(localOut) <= 1.75) {
        return lad.dockY;
      }
    }
  }

  return null;
}

/**
 * Summary: Clamps a horizontal coordinate safely inside the two-wing Dragon Realm playable floor.
 */
export function clampInsideDragonRealmBounds(x: number, z: number): { x: number; z: number } {
  const lx = x - DRAGON_REALM_ORIGIN.x;
  const lz = z - DRAGON_REALM_ORIGIN.z;
  if (isDragonRealmPlayablePoint(lx, lz)) {
    return { x, z };
  }
  // Project onto whichever wing (Main Scorched Continent vs Eastern Hydra Expanse) is closer
  const dMain = Math.hypot(lx, lz);
  const dHydra = Math.hypot(lx - DRAGON_REALM_EAST_DAIS.lx, lz - DRAGON_REALM_EAST_DAIS.lz);
  if (dHydra < dMain) {
    const s = 100.0 / (dHydra || 1);
    return {
      x: DRAGON_REALM_ORIGIN.x + DRAGON_REALM_EAST_DAIS.lx + (lx - DRAGON_REALM_EAST_DAIS.lx) * s,
      z: DRAGON_REALM_ORIGIN.z + DRAGON_REALM_EAST_DAIS.lz + (lz - DRAGON_REALM_EAST_DAIS.lz) * s,
    };
  }
  const s = 212.0 / (dMain || 1);
  return {
    x: DRAGON_REALM_ORIGIN.x + lx * s,
    z: DRAGON_REALM_ORIGIN.z + lz * s,
  };
}
// #endregion

// ======================== PORTAL PROXIMITY & TRIGGERS ======================== \\
// #region Portal Proximity & Triggers
/**
 * Summary: Projects world coordinates into the Surface Dragon Mirror's aperture plane.
 * localAcross: sideways offset in mirror plane, localVert: vertical offset from center,
 * localDepth: distance perpendicular to the mirror face (+ in front, 0 inside, - behind).
 */
function getSurfaceMirrorPlaneOffset(x: number, y: number, z: number) {
  const portal = getSurfaceDragonMirrorPortalWorldPos();
  const yaw =
    DRAGON_PORTAL_SHRINE_POS.shrineYaw +
    DRAGON_PORTAL_SHRINE_POS.statueLocalYawOffset +
    DRAGON_PORTAL_SHRINE_POS.mirrorYawOffset;
  const fx = Math.sin(yaw);
  const fz = Math.cos(yaw);
  const rx = Math.cos(yaw);
  const rz = -Math.sin(yaw);
  const dx = x - portal.x;
  const dz = z - portal.z;
  return {
    localAcross: dx * rx + dz * rz,
    localVert: (y + 1.05 - portal.y) / DRAGON_PORTAL_SHRINE_POS.mirrorOvalScaleY,
    localDepth: dx * fx + dz * fz,
  };
}

/**
 * Summary: True when the player stands close in front of the elevated colossal mirror portal
 *          on the upper portal bridge (for non-interactive guidance hint only).
 */
export function isPlayerNearSurfaceDragonPortal(x: number, y: number, z: number): boolean {
  const { localAcross, localVert, localDepth } = getSurfaceMirrorPlaneOffset(x, y, z);
  const inPlaneDist = Math.hypot(localAcross, localVert);
  return (
    inPlaneDist <= DRAGON_PORTAL_SHRINE_POS.mirrorRadius + 2.2 &&
    localDepth >= -1.5 &&
    localDepth <= DRAGON_PORTAL_SHRINE_POS.interactRadius
  );
}

/**
 * Summary: True ONLY when the player physically steps/flies right inside the swirling
 *          mirror circle aperture on the colossal statue (never at the statue base or outside).
 */
export function isPlayerInsideSurfacePortalThreshold(x: number, y: number, z: number): boolean {
  const { localAcross, localVert, localDepth } = getSurfaceMirrorPlaneOffset(x, y, z);
  const inPlaneDist = Math.hypot(localAcross, localVert);
  return (
    Math.abs(localDepth) <= DRAGON_PORTAL_SHRINE_POS.portalPlaneDepthTol &&
    inPlaneDist <=
      DRAGON_PORTAL_SHRINE_POS.mirrorRadius * DRAGON_PORTAL_SHRINE_POS.portalApertureTolerance
  );
}

/**
 * Summary: True when the player stands on the Return Bridge right in front of the Return Mirror Gate.
 */
export function isPlayerNearRealmReturnPortal(x: number, y: number, z: number): boolean {
  const gate = getRealmReturnMirrorPortalWorldPos();
  const inPlaneDist = Math.hypot(x - gate.x, y + 1.05 - gate.y);
  const localDepth = gate.z - z;
  return (
    inPlaneDist <= DRAGON_REALM_RETURN_GATE.mirrorRadius + 1.8 &&
    localDepth >= -1.2 &&
    localDepth <= DRAGON_REALM_RETURN_GATE.interactRadius
  );
}

/**
 * Summary: True ONLY when the player steps right inside the swirling Return Mirror vortex
 *          aperture inside the Dragon Realm.
 */
export function isPlayerInsideRealmReturnThreshold(x: number, y: number, z: number): boolean {
  const gate = getRealmReturnMirrorPortalWorldPos();
  const inPlaneDist = Math.hypot(x - gate.x, y + 1.05 - gate.y);
  const localDepth = gate.z - z;
  return (
    Math.abs(localDepth) <= DRAGON_REALM_RETURN_GATE.portalPlaneDepthTol &&
    inPlaneDist <= DRAGON_REALM_RETURN_GATE.mirrorRadius * 1.05
  );
}
// #endregion

// ======================== SOLID COLLISION BOXES ======================== \\
// #region Solid Collision Boxes
function makePillarCollider(
  id: string,
  wx: number,
  wy: number,
  wz: number,
  halfW: number,
  height: number
): ISolidBuildingBox {
  return {
    id,
    minX: wx - halfW,
    maxX: wx + halfW,
    minZ: wz - halfW,
    maxZ: wz + halfW,
    minY: wy,
    maxY: wy + height,
  };
}

function shrineLocalToWorld(lx: number, lz: number): { wx: number; wz: number } {
  const yaw = DRAGON_PORTAL_SHRINE_POS.shrineYaw;
  return {
    wx: DRAGON_PORTAL_SHRINE_POS.x + lx * Math.cos(yaw) + lz * Math.sin(yaw),
    wz: DRAGON_PORTAL_SHRINE_POS.z - lx * Math.sin(yaw) + lz * Math.cos(yaw),
  };
}

function makeShrineOrientedBox(
  id: string,
  lxMin: number,
  lxMax: number,
  lzMin: number,
  lzMax: number,
  minY: number,
  maxY: number
): ISolidBuildingBox {
  const { wx, wz } = shrineLocalToWorld((lxMin + lxMax) * 0.5, (lzMin + lzMax) * 0.5);
  const halfX = (lxMax - lxMin) * 0.5;
  const halfZ = (lzMax - lzMin) * 0.5;
  return {
    id,
    minX: wx - halfX,
    maxX: wx + halfX,
    minZ: wz - halfZ,
    maxZ: wz + halfZ,
    minY,
    maxY,
    yaw: DRAGON_PORTAL_SHRINE_POS.shrineYaw,
  };
}

function makeShrineSubOrientedBox(
  id: string,
  originLx: number,
  originLz: number,
  localYaw: number,
  hlxMin: number,
  hlxMax: number,
  hlzMin: number,
  hlzMax: number,
  minY: number,
  maxY: number
): ISolidBuildingBox {
  const localCx = (hlxMin + hlxMax) * 0.5;
  const localCz = (hlzMin + hlzMax) * 0.5;
  const cosSub = Math.cos(localYaw);
  const sinSub = Math.sin(localYaw);
  const shrineLx = originLx + localCx * cosSub + localCz * sinSub;
  const shrineLz = originLz - localCx * sinSub + localCz * cosSub;
  const { wx, wz } = shrineLocalToWorld(shrineLx, shrineLz);
  const halfX = (hlxMax - hlxMin) * 0.5;
  const halfZ = (hlzMax - hlzMin) * 0.5;
  return {
    id,
    minX: wx - halfX,
    maxX: wx + halfX,
    minZ: wz - halfZ,
    maxZ: wz + halfZ,
    minY,
    maxY,
    yaw: DRAGON_PORTAL_SHRINE_POS.shrineYaw + localYaw,
  };
}

const SHRINE_PLINTH_TOP_Y = DRAGON_PORTAL_SHRINE_POS.targetH + DRAGON_PORTAL_SHRINE_POS.plinthHeight;
const SHRINE_OBELISK_ANGLES = [-2.52, -1.94, -1.16, -0.58, 0.58, 2.52] as const;

/**
 * Summary: Solid collision boxes for the Colossal Surface Dragon Mirror Statue, crater plaza
 *          obelisks, stone pier, arched bridge parapets, circumferential pass lodges & lanterns
 *          plus Dragon Realm monolith pillars and return bridge rails.
 */
export const DRAGON_REALM_COLLIDER_BOXES: readonly ISolidBuildingBox[] = [
  // Colossal Surface Dragon Mirror Statue hitboxes matching decoded 80m GLB geometry (mirror aperture stays open!)
  makeShrineOrientedBox(
    'dragon-shrine-statue-base-core',
    -14.5,
    14.5,
    -14.8,
    14.8,
    SHRINE_PLINTH_TOP_Y - 0.5,
    SHRINE_PLINTH_TOP_Y + 18.0
  ),
  makeShrineSubOrientedBox(
    'dragon-shrine-statue-base-diag',
    0,
    0,
    Math.PI / 4,
    -14.0,
    14.0,
    -14.0,
    14.0,
    SHRINE_PLINTH_TOP_Y - 0.5,
    SHRINE_PLINTH_TOP_Y + 14.5
  ),
  makeShrineOrientedBox(
    'dragon-shrine-statue-mid-coil',
    -16.6,
    16.4,
    -9.5,
    18.2,
    SHRINE_PLINTH_TOP_Y + 18.0,
    SHRINE_PLINTH_TOP_Y + 34.0
  ),
  makeShrineOrientedBox(
    'dragon-shrine-statue-under-mirror',
    -16.5,
    16.5,
    -11.5,
    14.5,
    SHRINE_PLINTH_TOP_Y + 34.0,
    SHRINE_PLINTH_TOP_Y + 44.0
  ),
  makeShrineOrientedBox(
    'dragon-shrine-statue-wing-west',
    -18.2,
    -3.6,
    -11.0,
    8.5,
    SHRINE_PLINTH_TOP_Y + 44.0,
    SHRINE_PLINTH_TOP_Y + 58.0
  ),
  makeShrineOrientedBox(
    'dragon-shrine-statue-wing-east',
    6.6,
    18.2,
    -11.0,
    8.5,
    SHRINE_PLINTH_TOP_Y + 44.0,
    SHRINE_PLINTH_TOP_Y + 58.0
  ),
  makeShrineOrientedBox(
    'dragon-shrine-statue-mirror-spine',
    -6.5,
    8.0,
    -12.0,
    1.5,
    SHRINE_PLINTH_TOP_Y + 44.0,
    SHRINE_PLINTH_TOP_Y + 58.0
  ),
  makeShrineOrientedBox(
    'dragon-shrine-statue-upper-crest',
    -17.5,
    16.5,
    -13.5,
    6.5,
    SHRINE_PLINTH_TOP_Y + 54.8,
    SHRINE_PLINTH_TOP_Y + 72.0
  ),
  makeShrineOrientedBox(
    'dragon-shrine-statue-head',
    -12.0,
    12.0,
    -10.0,
    7.0,
    SHRINE_PLINTH_TOP_Y + 72.0,
    SHRINE_PLINTH_TOP_Y + 80.2
  ),
  // 6 Ringing Obsidian Rune Obelisks along the outer plaza perimeter (clear of bridges & widened plinth)
  ...SHRINE_OBELISK_ANGLES.map((ang, idx) => {
    const { wx, wz } = shrineLocalToWorld(Math.sin(ang) * 33.4, Math.cos(ang) * 33.4);
    return makePillarCollider(
      `dragon-shrine-obelisk-${idx}`,
      wx,
      DRAGON_PORTAL_SHRINE_POS.targetH,
      wz,
      1.35,
      19.0
    );
  }),
  // Central Plaza crater support foundation pier segments (flush with 36.2m pier wall so swimmers can grab ladders)
  ...Array.from({ length: 8 }, (_, idx) => {
    const a = (idx / 8) * Math.PI * 2;
    const { wx, wz } = shrineLocalToWorld(Math.sin(a) * 30.8, Math.cos(a) * 30.8);
    return {
      id: `dragon-shrine-pier-wall-${idx}`,
      minX: wx - 5.2,
      maxX: wx + 5.2,
      minZ: wz - 5.2,
      maxZ: wz + 5.2,
      minY: 0,
      maxY: DRAGON_PORTAL_SHRINE_POS.targetH - 0.35,
      yaw: DRAGON_PORTAL_SHRINE_POS.shrineYaw + a,
    } satisfies ISolidBuildingBox;
  }),
  // Crater Glacial Ice Spires & Waterfall Plunge Rocks
  ...DRAGON_SHRINE_CRATER_ICE_FORMATIONS.map((f) => {
    const { wx, wz } = shrineLocalToWorld(f.lx, f.lz);
    return makePillarCollider(
      `dragon-shrine-crater-${f.id}`,
      wx,
      DRAGON_PORTAL_SHRINE_POS.craterFloorY - 0.5,
      wz,
      f.radius * 0.72,
      f.height + 2.5
    );
  }),
  // Arched Crater Bridge side parapets & bridgehead brazier pillars
  ...DRAGON_SHRINE_BRIDGES.flatMap((br) => {
    const perpX = -br.dirZ;
    const perpZ = br.dirX;
    const midAlong = (br.startDist + br.endDist) * 0.5;
    const halfLen = (br.endDist - br.startDist) * 0.5;
    const railOffset = br.halfWidth + br.parapetWidth * 0.5;
    const bridgeYaw = DRAGON_PORTAL_SHRINE_POS.shrineYaw + Math.atan2(br.dirX, br.dirZ);

    const makeBridgeRail = (side: -1 | 1): ISolidBuildingBox => {
      const lx = br.dirX * midAlong + perpX * side * railOffset;
      const lz = br.dirZ * midAlong + perpZ * side * railOffset;
      const { wx, wz } = shrineLocalToWorld(lx, lz);
      return {
        id: `dragon-shrine-bridge-${br.id}-parapet-${side < 0 ? 'left' : 'right'}`,
        minX: wx - br.parapetWidth * 0.55,
        maxX: wx + br.parapetWidth * 0.55,
        minZ: wz - halfLen,
        maxZ: wz + halfLen,
        minY: DRAGON_PORTAL_SHRINE_POS.targetH - 0.6,
        maxY: DRAGON_PORTAL_SHRINE_POS.targetH + br.archHeight + 2.2,
        yaw: bridgeYaw,
      };
    };

    const brazierSpots: ISolidBuildingBox[] = [];
    for (const endDist of [br.startDist + 1.2, br.endDist - 1.5]) {
      for (const side of [-1, 1] as const) {
        const lx = br.dirX * endDist + perpX * side * (br.halfWidth + 0.85);
        const lz = br.dirZ * endDist + perpZ * side * (br.halfWidth + 0.85);
        const { wx, wz } = shrineLocalToWorld(lx, lz);
        brazierSpots.push(
          makePillarCollider(
            `dragon-shrine-brazier-${br.id}-${endDist > 60 ? 'rim' : 'plaza'}-${side < 0 ? 'l' : 'r'}`,
            wx,
            DRAGON_PORTAL_SHRINE_POS.targetH - 0.4,
            wz,
            0.95,
            3.6
          )
        );
      }
    }

    return [makeBridgeRail(-1), makeBridgeRail(1), ...brazierSpots];
  }),
  // Four Enterable Alpine Mountain-Pass Lodges (4 walls + split front doorway leaving entrance open)
  ...DRAGON_SHRINE_PASS_HOUSES.flatMap((hh) => {
    const baseY = DRAGON_PORTAL_SHRINE_POS.targetH;
    const topY = baseY + hh.wallHeight + hh.roofHeight + 1.2;
    return [
      makeShrineSubOrientedBox(
        `dragon-shrine-house-${hh.id}-wall-back`,
        hh.lx,
        hh.lz,
        hh.localYaw,
        -hh.halfW,
        hh.halfW,
        -hh.halfD,
        -hh.halfD + 0.55,
        baseY - 0.8,
        topY
      ),
      makeShrineSubOrientedBox(
        `dragon-shrine-house-${hh.id}-wall-left`,
        hh.lx,
        hh.lz,
        hh.localYaw,
        -hh.halfW,
        -hh.halfW + 0.55,
        -hh.halfD,
        hh.halfD,
        baseY - 0.8,
        topY
      ),
      makeShrineSubOrientedBox(
        `dragon-shrine-house-${hh.id}-wall-right`,
        hh.lx,
        hh.lz,
        hh.localYaw,
        hh.halfW - 0.55,
        hh.halfW,
        -hh.halfD,
        hh.halfD,
        baseY - 0.8,
        topY
      ),
      makeShrineSubOrientedBox(
        `dragon-shrine-house-${hh.id}-wall-front-left`,
        hh.lx,
        hh.lz,
        hh.localYaw,
        -hh.halfW,
        -hh.doorHalfWidth,
        hh.halfD - 0.55,
        hh.halfD,
        baseY - 0.8,
        topY
      ),
      makeShrineSubOrientedBox(
        `dragon-shrine-house-${hh.id}-wall-front-right`,
        hh.lx,
        hh.lz,
        hh.localYaw,
        hh.doorHalfWidth,
        hh.halfW,
        hh.halfD - 0.55,
        hh.halfD,
        baseY - 0.8,
        topY
      ),
    ];
  }),
  // Waystone Lantern Posts along the circumferential crater rim and outer West/East descent ramps
  ...DRAGON_SHRINE_PASS_LANTERNS.map((lt) => {
    const { wx, wz } = shrineLocalToWorld(lt.lx, lt.lz);
    const groundY = surfaceDragonShrineTerrainHeightAt(wx, wz, DRAGON_PORTAL_SHRINE_POS.targetH);
    return makePillarCollider(
      `dragon-shrine-pass-lantern-${lt.id}`,
      wx,
      groundY - 0.4,
      wz,
      0.52,
      3.8
    );
  }),
  // Dragon Realm Arrival & Return Gate flanking rune pillars (leaving center portal & ramp open!)
  makePillarCollider(
    'dragon-realm-return-pillar-west',
    DRAGON_REALM_ORIGIN.x - 4.2,
    DRAGON_REALM_ORIGIN.y + DRAGON_REALM_RETURN_GATE.ly,
    DRAGON_REALM_ORIGIN.z + DRAGON_REALM_RETURN_GATE.lz,
    0.75,
    10.5
  ),
  makePillarCollider(
    'dragon-realm-return-pillar-east',
    DRAGON_REALM_ORIGIN.x + 4.2,
    DRAGON_REALM_ORIGIN.y + DRAGON_REALM_RETURN_GATE.ly,
    DRAGON_REALM_ORIGIN.z + DRAGON_REALM_RETURN_GATE.lz,
    0.75,
    10.5
  ),
  // Dragon Realm Return Ramp upper bridge safety guard rails
  {
    id: 'dragon-realm-return-rail-west',
    minX: DRAGON_REALM_ORIGIN.x - DRAGON_REALM_RETURN_GATE.bridgeHalfWidth - 0.65,
    maxX: DRAGON_REALM_ORIGIN.x - DRAGON_REALM_RETURN_GATE.bridgeHalfWidth - 0.05,
    minZ: DRAGON_REALM_ORIGIN.z + DRAGON_REALM_RETURN_GATE.rampTopLz - 1.5,
    maxZ: DRAGON_REALM_ORIGIN.z + DRAGON_REALM_RETURN_GATE.deckEndLz,
    minY: DRAGON_REALM_ORIGIN.y + DRAGON_REALM_RETURN_GATE.ly + DRAGON_REALM_RETURN_GATE.bridgeTopLy - 1.0,
    maxY: DRAGON_REALM_ORIGIN.y + DRAGON_REALM_RETURN_GATE.ly + DRAGON_REALM_RETURN_GATE.bridgeTopLy + 2.4,
  },
  {
    id: 'dragon-realm-return-rail-east',
    minX: DRAGON_REALM_ORIGIN.x + DRAGON_REALM_RETURN_GATE.bridgeHalfWidth + 0.05,
    maxX: DRAGON_REALM_ORIGIN.x + DRAGON_REALM_RETURN_GATE.bridgeHalfWidth + 0.65,
    minZ: DRAGON_REALM_ORIGIN.z + DRAGON_REALM_RETURN_GATE.rampTopLz - 1.5,
    maxZ: DRAGON_REALM_ORIGIN.z + DRAGON_REALM_RETURN_GATE.deckEndLz,
    minY: DRAGON_REALM_ORIGIN.y + DRAGON_REALM_RETURN_GATE.ly + DRAGON_REALM_RETURN_GATE.bridgeTopLy - 1.0,
    maxY: DRAGON_REALM_ORIGIN.y + DRAGON_REALM_RETURN_GATE.ly + DRAGON_REALM_RETURN_GATE.bridgeTopLy + 2.4,
  },
  // Ring of 8 Sanctuary Obelisk Pillars around outer Crossroads Plaza perimeter (radius ~24.5m)
  ...Array.from({ length: 8 }, (_, idx) => {
    const angle = (idx / 8) * Math.PI * 2 + Math.PI / 8;
    const wx = DRAGON_REALM_ORIGIN.x + Math.cos(angle) * 24.5;
    const wz = DRAGON_REALM_ORIGIN.z + DRAGON_REALM_PLAZA.lz + Math.sin(angle) * 24.5;
    return makePillarCollider(
      `dragon-realm-plaza-obelisk-${idx}`,
      wx,
      DRAGON_REALM_ORIGIN.y + DRAGON_REALM_PLAZA.topLy - 0.3,
      wz,
      0.9,
      8.5
    );
  }),
  // Western Frostfire Bone Necropolis scattered rib monoliths (no enclosing circle)
  ...[
    { lx: -136.0, lz: -54.0 },
    { lx: -144.0, lz: -22.0 },
    { lx: -134.0, lz: 18.0 },
    { lx: -88.0, lz: -58.0 },
    { lx: -90.0, lz: 28.0 },
  ].map((pt, idx) => {
    const gy = DRAGON_REALM_ORIGIN.y + dragonRealmTerrainHeightAt(pt.lx, pt.lz) - 0.5;
    return makePillarCollider(
      `dragon-realm-west-arena-pillar-${idx}`,
      DRAGON_REALM_ORIGIN.x + pt.lx,
      gy,
      DRAGON_REALM_ORIGIN.z + pt.lz,
      1.25,
      11.0
    );
  }),
  // Eastern Sulfuric Expanse Hydra Monoliths scattered organically across the eastern wing
  ...[
    { lx: 222.0, lz: -66.0 },
    { lx: 294.0, lz: -64.0 },
    { lx: 312.0, lz: -18.0 },
    { lx: 292.0, lz: 32.0 },
    { lx: 224.0, lz: 36.0 },
  ].map((pt, idx) => {
    const gy = DRAGON_REALM_ORIGIN.y + dragonRealmTerrainHeightAt(pt.lx, pt.lz) - 0.5;
    return makePillarCollider(
      `dragon-realm-east-arena-pillar-${idx}`,
      DRAGON_REALM_ORIGIN.x + pt.lx,
      gy,
      DRAGON_REALM_ORIGIN.z + pt.lz,
      1.25,
      11.0
    );
  }),
  // Astral Crown Spire crystal core pedestal (back of northern citadel dais)
  makePillarCollider(
    'dragon-realm-north-throne-core',
    DRAGON_REALM_ORIGIN.x,
    DRAGON_REALM_ORIGIN.y + DRAGON_REALM_NORTH_THRONE.topLy - 0.3,
    DRAGON_REALM_ORIGIN.z + DRAGON_REALM_NORTH_THRONE.lz - 5.2,
    1.6,
    9.5
  ),
];
// #endregion
