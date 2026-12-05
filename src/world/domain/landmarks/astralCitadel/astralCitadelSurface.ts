// ============================================================================
// MODULE: World / Domain / Landmarks / Astral Citadel / Surface Math
// DESIGN: Pure analytical heightfield, walkable decks, stairs, water, roofs, and map tint (SRP)
// SUMMARY: Computes continuous ground/moat/trail shaping, multi-story citadel floors
//          (bridge, courtyard, lodge, rotunda, staircases, galleries, ramparts, summit dome),
//          water surface elevation, roof rain shelter, and minimap colors.
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import {
  ASTRAL_CITADEL_POS,
  ASTRAL_CITADEL_LADDER,
  HOTSPRING_TO_CITADEL_WAYPOINTS,
} from './astralCitadelLayout';
// #endregion

// ======================== MATH HELPERS ======================== \\
// #region Math Helpers
function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function distToSegmentWithT(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number
): { dist: number; t: number } {
  const vx = bx - ax;
  const vz = bz - az;
  const lenSq = vx * vx + vz * vz;
  if (lenSq <= 1e-8) return { dist: Math.hypot(px - ax, pz - az), t: 0 };
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / lenSq));
  return { dist: Math.hypot(px - (ax + vx * t), pz - (az + vz * t)), t };
}
// #endregion

// ======================== TRAIL & BRIDGE GEOMETRY ======================== \\
// #region Trail & Bridge Geometry
export function hotspringToCitadelTrailInfoAt(
  x: number,
  z: number
): { dist: number; targetElevY: number } {
  if (x > -340 || x < -645 || z > -288 || z < -468) {
    return { dist: Infinity, targetElevY: ASTRAL_CITADEL_POS.approachY };
  }
  let bestDist = Infinity;
  let bestY = ASTRAL_CITADEL_POS.approachY;
  for (let i = 0; i < HOTSPRING_TO_CITADEL_WAYPOINTS.length - 1; i++) {
    const a = HOTSPRING_TO_CITADEL_WAYPOINTS[i];
    const b = HOTSPRING_TO_CITADEL_WAYPOINTS[i + 1];
    const seg = distToSegmentWithT(x, z, a.x, a.z, b.x, b.z);
    if (seg.dist < bestDist) {
      bestDist = seg.dist;
      bestY = a.elevY + seg.t * (b.elevY - a.elevY);
    }
  }
  return { dist: bestDist, targetElevY: bestY };
}

export function astralCitadelBridgeHeightAt(x: number, z: number): number | null {
  if (
    Math.abs(x - ASTRAL_CITADEL_POS.x) <= ASTRAL_CITADEL_POS.bridgeHalfW &&
    z <= ASTRAL_CITADEL_POS.bridgeStartZ + 0.5 &&
    z >= ASTRAL_CITADEL_POS.bridgeEndZ - 0.5
  ) {
    const t = Math.max(
      0,
      Math.min(
        1,
        (ASTRAL_CITADEL_POS.bridgeStartZ - z) /
          (ASTRAL_CITADEL_POS.bridgeStartZ - ASTRAL_CITADEL_POS.bridgeEndZ)
      )
    );
    const linearY =
      ASTRAL_CITADEL_POS.approachY +
      t * (ASTRAL_CITADEL_POS.courtyardY - ASTRAL_CITADEL_POS.approachY);
    const archLift = Math.sin(Math.PI * t) * ASTRAL_CITADEL_POS.bridgeCrownLift;
    return linearY + archLift;
  }
  return null;
}
// #endregion

// ======================== TERRAIN SHAPING ======================== \\
// #region Terrain Shaping
export function astralCitadelTerrainHeightAt(
  x: number,
  z: number,
  baseH: number
): number {
  let h = baseH;

  // 1. Gently grade the alpine highway from Nordic Hot Springs NW gate (-346,-296) to Citadel Approach (-630,-444)
  if (x <= -344 && x >= -645 && z <= -290 && z >= -466) {
    const trailInfo = hotspringToCitadelTrailInfoAt(x, z);
    if (trailInfo.dist < 8.5) {
      const startProtect = x > -356 ? smoothstep(-344, -356, x) : 1.0;
      const w = (1.0 - smoothstep(2.6, 8.5, trailInfo.dist)) * startProtect * 0.85;
      h = h * (1.0 - w) + trailInfo.targetElevY * w;
    }
  }

  const dx = x - ASTRAL_CITADEL_POS.x;
  const dz = z - ASTRAL_CITADEL_POS.z;
  const r = Math.hypot(dx, dz);
  if (r > 94.0 && !(Math.abs(dx) <= 18.0 && z <= -438.0 && z >= -470.0)) {
    return h;
  }

  // 2. Smooth 28.0m South Approach Causeway & Forecourt Apron (-644..-616, -464..-442)
  if (Math.abs(dx) <= 18.0 && z >= -465.0 && z <= -438.0) {
    const xW = 1.0 - smoothstep(10.0, 18.0, Math.abs(dx));
    const zW = smoothstep(-438.0, -445.0, z) * (1.0 - smoothstep(-461.0, -465.0, z));
    const approachW = xW * zW;
    h = h * (1.0 - approachW) + ASTRAL_CITADEL_POS.approachY * approachW;
  }

  // 3. Level citadel perimeter bank around 28.2m outside moat, carve 24.4m sunken moat basin,
  //    and keep terrain safely below the 30.0m architectural courtyard stonework inside R <= 46m.
  if (r < 92.0) {
    const outerBlend = 1.0 - smoothstep(70.0, 92.0, r);
    // Do not flatten the South approach causeway corridor into the moat
    const onApproachCorridor =
      Math.abs(dx) <= 8.5 && z >= -466.0 && z <= -442.0
        ? 1.0 - smoothstep(5.5, 8.5, Math.abs(dx))
        : 0.0;

    let targetH = 28.4;
    if (r <= ASTRAL_CITADEL_POS.moatInnerRadius - 2.0) {
      // Keep raw earth safely sunken 0.45m under courtyard slabs so terrain never pokes through flagstones
      targetH = ASTRAL_CITADEL_POS.courtyardY - 0.45;
    } else if (r <= ASTRAL_CITADEL_POS.moatOuterRadius + 6.0) {
      const innerBank = smoothstep(
        ASTRAL_CITADEL_POS.moatInnerRadius - 2.0,
        ASTRAL_CITADEL_POS.moatInnerRadius + 3.5,
        r
      );
      const outerBank =
        1.0 -
        smoothstep(
          ASTRAL_CITADEL_POS.moatOuterRadius - 2.5,
          ASTRAL_CITADEL_POS.moatOuterRadius + 5.5,
          r
        );
      const moatDepthW = innerBank * outerBank * (1.0 - onApproachCorridor);
      targetH = targetH * (1.0 - moatDepthW) + ASTRAL_CITADEL_POS.moatBedY * moatDepthW;
    }

    h = h * (1.0 - outerBlend) + targetH * outerBlend;
  }

  return h;
}
// #endregion

// ======================== WATER, WALKABLE FLOORS, ROOFS & MINIMAP ======================== \\
// #region Water, Walkable Floors, Roofs & Minimap
export function astralCitadelWaterSurfaceAt(
  x: number,
  z: number,
  currentY?: number
): number | null {
  const fDist = Math.hypot(
    x - ASTRAL_CITADEL_POS.fountainX,
    z - ASTRAL_CITADEL_POS.fountainZ
  );
  if (
    fDist <= ASTRAL_CITADEL_POS.fountainOuterR - 0.45 &&
    (currentY === undefined || (currentY >= 29.0 && currentY <= 34.0))
  ) {
    return ASTRAL_CITADEL_POS.fountainWaterY;
  }

  const dx = x - ASTRAL_CITADEL_POS.x;
  const dz = z - ASTRAL_CITADEL_POS.z;
  const r = Math.hypot(dx, dz);
  if (
    r >= ASTRAL_CITADEL_POS.moatInnerRadius - 0.8 &&
    r <= ASTRAL_CITADEL_POS.moatOuterRadius + 1.5
  ) {
    // Only report moat water if not standing high up on bridge or ramparts
    if (currentY === undefined || currentY < ASTRAL_CITADEL_POS.courtyardY - 1.2) {
      return ASTRAL_CITADEL_POS.moatWaterY;
    }
  }
  return null;
}

export function astralCitadelWalkableHeightAt(
  x: number,
  z: number,
  currentY?: number
): { readonly height: number; readonly surface: 'bridge' | 'cabin' | 'tower' } | null {
  // Fast AABB reject outside Citadel compound + bridge
  if (
    x < ASTRAL_CITADEL_POS.courtyardMinX - 2.5 ||
    x > ASTRAL_CITADEL_POS.courtyardMaxX + 2.5 ||
    z < ASTRAL_CITADEL_POS.courtyardMinZ - 2.5 ||
    z > ASTRAL_CITADEL_POS.bridgeStartZ + 1.0
  ) {
    return null;
  }

  // 1. Grand Arched Viaduct Bridge (south of Gatehouse)
  const bridgeH = astralCitadelBridgeHeightAt(x, z);
  if (
    bridgeH !== null &&
    (currentY === undefined || currentY >= ASTRAL_CITADEL_POS.approachY - 1.2)
  ) {
    return { height: bridgeH, surface: 'bridge' };
  }

  // Inside Citadel walls only past Gatehouse
  if (z > ASTRAL_CITADEL_POS.courtyardMaxZ + 0.6) {
    return null;
  }

  // 2. Open-Air Summit Observatory Dome Deck (y = 43.2m, circular radius 12.6m)
  const rRotunda = Math.hypot(x - ASTRAL_CITADEL_POS.rotundaX, z - ASTRAL_CITADEL_POS.rotundaZ);
  const inLadderHatch =
    Math.abs(x - ASTRAL_CITADEL_LADDER.ladderX) <= 0.88 &&
    Math.abs(z - ASTRAL_CITADEL_LADDER.ladderZ) <= 0.88;
  if (
    rRotunda <= ASTRAL_CITADEL_POS.summitDeckRadius &&
    !inLadderHatch &&
    currentY !== undefined &&
    currentY >= ASTRAL_CITADEL_POS.summitDeckY - 2.2
  ) {
    return { height: ASTRAL_CITADEL_POS.summitDeckY, surface: 'tower' };
  }

  // 3. Twin Ceremonial Stepped Staircases rising smoothly from 30.0m courtyard to 36.2m Upper Galleries
  const onWestStair =
    x >= ASTRAL_CITADEL_POS.westStairMinX && x <= ASTRAL_CITADEL_POS.westStairMaxX;
  const onEastStair =
    x >= ASTRAL_CITADEL_POS.eastStairMinX && x <= ASTRAL_CITADEL_POS.eastStairMaxX;
  if (
    (onWestStair || onEastStair) &&
    z <= ASTRAL_CITADEL_POS.stairFootZ + 0.4 &&
    z >= ASTRAL_CITADEL_POS.stairTopZ - 0.4
  ) {
    const t = Math.max(
      0,
      Math.min(
        1,
        (ASTRAL_CITADEL_POS.stairFootZ - z) /
          (ASTRAL_CITADEL_POS.stairFootZ - ASTRAL_CITADEL_POS.stairTopZ)
      )
    );
    const stairY =
      ASTRAL_CITADEL_POS.courtyardY +
      t * (ASTRAL_CITADEL_POS.upperGalleryY - ASTRAL_CITADEL_POS.courtyardY);
    if (currentY === undefined || (currentY >= stairY - 1.25 && currentY <= stairY + 2.6)) {
      return { height: stairY, surface: 'bridge' };
    }
  }

  // 4. Upper Meridian Galleries & Perimeter Rampart Walkways (y = 36.2m)
  const onWestGallery =
    x >= -674.2 && x <= -640.5 && z >= -574.2 && z <= -547.8;
  const onEastGallery =
    x >= -619.5 && x <= -585.8 && z >= -574.2 && z <= -547.8;
  const onNorthSkywalk =
    x >= -641.0 && x <= -619.0 && z >= -574.2 && z <= -566.4;
  const onWestRampart =
    x >= -674.4 && x <= -670.4 && z >= -548.0 && z <= -485.6;
  const onEastRampart =
    x >= -589.6 && x <= -585.6 && z >= -548.0 && z <= -485.6;
  const onSouthRampart =
    z >= -489.6 &&
    z <= -485.6 &&
    ((x >= -674.4 && x <= -640.5) || (x >= -619.5 && x <= -585.6));

  if (
    (onWestGallery ||
      onEastGallery ||
      onNorthSkywalk ||
      onWestRampart ||
      onEastRampart ||
      onSouthRampart) &&
    currentY !== undefined &&
    currentY >= ASTRAL_CITADEL_POS.upperGalleryY - 1.5
  ) {
    return { height: ASTRAL_CITADEL_POS.upperGalleryY, surface: 'bridge' };
  }

  // 5. Astronomer's Lodge Interior Floor (y = 30.2m)
  if (
    x >= ASTRAL_CITADEL_POS.lodgeMinX - 0.6 &&
    x <= ASTRAL_CITADEL_POS.lodgeMaxX + 0.4 &&
    z >= ASTRAL_CITADEL_POS.lodgeMinZ &&
    z <= ASTRAL_CITADEL_POS.lodgeMaxZ
  ) {
    return { height: ASTRAL_CITADEL_POS.lodgeFloorY, surface: 'cabin' };
  }

  // 6. Rotunda & Sanctuary Vault Interior Floor (y = 30.2m)
  if (
    rRotunda <= ASTRAL_CITADEL_POS.rotundaOuterR - 0.4 ||
    (x >= ASTRAL_CITADEL_POS.vaultMinX &&
      x <= ASTRAL_CITADEL_POS.vaultMaxX &&
      z >= ASTRAL_CITADEL_POS.vaultMinZ &&
      z <= ASTRAL_CITADEL_POS.vaultGateZ + 2.0)
  ) {
    return { height: ASTRAL_CITADEL_POS.rotundaFloorY, surface: 'cabin' };
  }

  // 7. Main Sunlit Citadel Courtyard Plaza (y = 30.0m)
  if (
    x >= ASTRAL_CITADEL_POS.courtyardMinX - 0.5 &&
    x <= ASTRAL_CITADEL_POS.courtyardMaxX + 0.5 &&
    z >= ASTRAL_CITADEL_POS.courtyardMinZ - 0.5 &&
    z <= ASTRAL_CITADEL_POS.courtyardMaxZ + 0.5
  ) {
    return { height: ASTRAL_CITADEL_POS.courtyardY, surface: 'bridge' };
  }

  return null;
}

export function astralCitadelRoofHeightAt(x: number, z: number): number | null {
  // 1. Astronomer's Lodge gable roof
  if (
    x >= ASTRAL_CITADEL_POS.lodgeMinX - 0.6 &&
    x <= ASTRAL_CITADEL_POS.lodgeMaxX + 0.6 &&
    z >= ASTRAL_CITADEL_POS.lodgeMinZ - 0.6 &&
    z <= ASTRAL_CITADEL_POS.lodgeMaxZ + 0.6
  ) {
    return ASTRAL_CITADEL_POS.lodgeRoofY;
  }

  // 2. Archery Pavilion firing canopy
  if (
    x >= ASTRAL_CITADEL_POS.archeryCanopyMinX &&
    x <= ASTRAL_CITADEL_POS.archeryCanopyMaxX &&
    z >= ASTRAL_CITADEL_POS.archeryCanopyMinZ &&
    z <= ASTRAL_CITADEL_POS.archeryCanopyMaxZ
  ) {
    return ASTRAL_CITADEL_POS.archeryCanopyRoofY;
  }

  // 3. Rotunda Dome ceiling (set at 43.05m so 30.2m Rotunda is sheltered while 43.2m Summit Deck is open sky)
  if (
    Math.hypot(x - ASTRAL_CITADEL_POS.rotundaX, z - ASTRAL_CITADEL_POS.rotundaZ) <=
    ASTRAL_CITADEL_POS.rotundaInnerR + 0.8
  ) {
    return ASTRAL_CITADEL_POS.rotundaRoofY;
  }

  // 4. North Sanctuary Vault ceiling
  if (
    x >= ASTRAL_CITADEL_POS.vaultMinX - 0.5 &&
    x <= ASTRAL_CITADEL_POS.vaultMaxX + 0.5 &&
    z >= ASTRAL_CITADEL_POS.vaultMinZ - 0.5 &&
    z <= ASTRAL_CITADEL_POS.vaultGateZ + 0.6
  ) {
    return ASTRAL_CITADEL_POS.upperGalleryY;
  }

  return null;
}

export function astralCitadelMinimapColorAt(
  x: number,
  z: number
): [number, number, number] | null {
  // Arched Viaduct Bridge
  if (
    Math.abs(x - ASTRAL_CITADEL_POS.x) <= ASTRAL_CITADEL_POS.bridgeHalfW + 0.4 &&
    z <= ASTRAL_CITADEL_POS.bridgeStartZ &&
    z >= ASTRAL_CITADEL_POS.bridgeEndZ
  ) {
    return [214, 188, 128];
  }

  // Citadel Courtyard & Walls
  if (
    x >= ASTRAL_CITADEL_POS.courtyardMinX - 1.0 &&
    x <= ASTRAL_CITADEL_POS.courtyardMaxX + 1.0 &&
    z >= ASTRAL_CITADEL_POS.courtyardMinZ - 1.0 &&
    z <= ASTRAL_CITADEL_POS.courtyardMaxZ + 1.0
  ) {
    if (
      Math.hypot(x - ASTRAL_CITADEL_POS.fountainX, z - ASTRAL_CITADEL_POS.fountainZ) <=
      ASTRAL_CITADEL_POS.fountainOuterR
    ) {
      return [48, 212, 224]; // Glowing Meridian Fountain
    }
    if (
      Math.hypot(x - ASTRAL_CITADEL_POS.rotundaX, z - ASTRAL_CITADEL_POS.rotundaZ) <=
      ASTRAL_CITADEL_POS.rotundaOuterR
    ) {
      return [72, 162, 152]; // Verdigris Brass Observatory Dome
    }
    if (
      x >= ASTRAL_CITADEL_POS.lodgeMinX &&
      x <= ASTRAL_CITADEL_POS.lodgeMaxX &&
      z >= ASTRAL_CITADEL_POS.lodgeMinZ &&
      z <= ASTRAL_CITADEL_POS.lodgeMaxZ
    ) {
      return [176, 98, 62]; // Astronomer's Lodge Roof
    }
    const nearPerimeter =
      x <= ASTRAL_CITADEL_POS.courtyardMinX + 4.0 ||
      x >= ASTRAL_CITADEL_POS.courtyardMaxX - 4.0 ||
      z <= ASTRAL_CITADEL_POS.courtyardMinZ + 4.0 ||
      z >= ASTRAL_CITADEL_POS.courtyardMaxZ - 4.0;
    return nearPerimeter ? [178, 170, 158] : [224, 218, 204];
  }

  // Surrounding Reflecting Turquoise Moat Ring
  const r = Math.hypot(x - ASTRAL_CITADEL_POS.x, z - ASTRAL_CITADEL_POS.z);
  if (r >= ASTRAL_CITADEL_POS.moatInnerRadius && r <= ASTRAL_CITADEL_POS.moatOuterRadius) {
    return [44, 186, 206];
  }

  return null;
}
// #endregion
