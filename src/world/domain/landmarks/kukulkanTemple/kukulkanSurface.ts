// ============================================================================
// MODULE: World / Domain / Landmarks / Kukulkan Temple / Surface & Terrain Math
// DESIGN: Analytical rainforest terrain sculpting, Cosmic Lotus Moat carving,
//         deep Sacred Cenote sinkhole pool + waterfall cliff amphitheater,
//         walkable 3-tier step-pyramid terraces & cardinal serpent stairs,
//         Inner Sanctum vault floor & ceiling, Great Pok-ta-Pok Ballcourt,
//         approach trail blending, water plane queries, and minimap palette (SRP)
// SUMMARY: Guarantees smooth 1:1 walkable, swim, ceiling, and terrain math with
//          zero clipping or Z-fighting.
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import { distToSegment, fbm2D, smoothstep } from '../../noiseAndMath';
import { KUKULKAN_APPROACH_WAYPOINTS, KUKULKAN_TEMPLE_POS } from './kukulkanLayout';
// #endregion

// ======================== CONSTANTS & TYPES ======================== \\
// #region Constants & Types
const K = KUKULKAN_TEMPLE_POS;
export type KukulkanWalkSurface = 'ground' | 'bridge' | 'tower' | 'cabin' | 'pier';
// #endregion

// ======================== HELPERS ======================== \\
// #region Helpers
export function kukulkanJungleFactorAt(x: number, z: number): number {
  const d = Math.hypot(x - K.x, z - K.z);
  if (d > 175.0) return 0;
  const warp = fbm2D(x * 0.022 + 3.1, z * 0.022 - 4.7, 2) * 14.0;
  return 1.0 - smoothstep(118.0, 168.0, d + warp);
}

export function kukulkanTrailInfoAt(x: number, z: number): { readonly dist: number; readonly targetY: number } {
  let minDist = Infinity;
  let bestT = 0;
  let bestSeg = 0;
  for (let i = 0; i < KUKULKAN_APPROACH_WAYPOINTS.length - 1; i++) {
    const a = KUKULKAN_APPROACH_WAYPOINTS[i];
    const b = KUKULKAN_APPROACH_WAYPOINTS[i + 1];
    const d = distToSegment(x, z, a.x, a.z, b.x, b.z);
    if (d < minDist) {
      minDist = d;
      bestSeg = i;
      const vx = b.x - a.x;
      const vz = b.z - a.z;
      const lenSq = vx * vx + vz * vz;
      bestT = lenSq > 1e-6 ? Math.max(0, Math.min(1, ((x - a.x) * vx + (z - a.z) * vz) / lenSq)) : 0;
    }
  }
  const overallT = (bestSeg + bestT) / Math.max(1, KUKULKAN_APPROACH_WAYPOINTS.length - 1);
  const targetY = 2.0 + overallT * (K.terrainBaseY - 2.0);
  return { dist: minDist, targetY };
}

export function isInsideKukulkanCompound(x: number, z: number): boolean {
  return (
    x >= K.x - 68.0 &&
    x <= K.eastTrailJoinX + 10.0 &&
    z >= K.northPlazaMinZ - 8.0 &&
    z <= K.southPlazaMaxZ + 12.0
  );
}

export function isInsideKukulkanInnerSanctum(x: number, z: number): boolean {
  const inMainHall =
    x >= K.hallMinX - 0.4 &&
    x <= K.hallMaxX + 0.4 &&
    z >= K.hallMinZ - 0.4 &&
    z <= K.hallMaxZ + 0.4;
  if (inMainHall) return true;
  // East & West vaulted approach passages
  return (
    Math.abs(z - K.z) <= K.hallPortalHalfW + 0.35 &&
    ((x >= K.hallMaxX - 0.4 && x <= K.x + K.tier1Half + 0.5) ||
      (x <= K.hallMinX + 0.4 && x >= K.x - K.tier1Half - 0.5))
  );
}

function isOnMoatBridgeDeck(x: number, z: number): boolean {
  const dx = x - K.x;
  const dz = z - K.z;
  // East Naga Causeway Bridge
  if (
    x >= K.x + K.moatInnerHalf - 0.6 &&
    x <= K.x + K.moatOuterHalf + 0.6 &&
    Math.abs(dz) <= K.bridgeHalfW
  ) {
    return true;
  }
  // North Warrior Causeway Bridge
  if (
    Math.abs(dx) <= K.bridgeHalfW &&
    z >= K.z - K.moatOuterHalf - 0.6 &&
    z <= K.z - K.moatInnerHalf + 0.6
  ) {
    return true;
  }
  // South Cenote Causeway Bridge
  if (
    Math.abs(dx) <= K.bridgeHalfW &&
    z >= K.z + K.moatInnerHalf - 0.6 &&
    z <= K.z + K.moatOuterHalf + 0.6
  ) {
    return true;
  }
  return false;
}
// #endregion

// ======================== TERRAIN SCULPTING ======================== \\
// #region Terrain Sculpting
/**
 * Summary: Flattens the Kukulkan-Angkor Jungle Sanctuary valley bowl to terrainBaseY (4.52m),
 *          smooths the East Emerald Jungle Caravan Trail, carves the 112m Cosmic Lotus Moat
 *          and deep Sacred Cenote sinkhole pool, and preserves the dramatic jungle waterfall cliff
 *          rising behind the Cenote.
 */
export function kukulkanTerrainHeightAt(x: number, z: number, rawH: number): number {
  let h = rawH;

  // 1. Blend smooth approach trail elevation east of the sanctuary
  if (x >= -488.0 && x <= -290.0 && z >= 780.0 && z <= 910.0) {
    const tr = kukulkanTrailInfoAt(x, z);
    if (tr.dist < 8.5) {
      const tw = 1.0 - smoothstep(2.8, 8.5, tr.dist);
      h = h * (1.0 - tw) + tr.targetY * tw;
    }
  }

  if (x < -645.0 || x > -455.0 || z < 765.0 || z > 1005.0) {
    return h;
  }

  // 2. Sanctuary Valley Bowl flattening around East Plaza, Moat & Island, North Ballcourt, South Cenote
  const inMainBowl =
    x >= K.x - 66.0 && x <= K.eastTrailJoinX + 8.0 && z >= K.northPlazaMinZ - 8.0 && z <= K.southPlazaMaxZ + 2.0;
  const outX = Math.max(0, K.x - 60.0 - x, x - (K.eastTrailJoinX + 4.0));
  const outZ = Math.max(0, K.northPlazaMinZ - 4.0 - z, z - (K.southPlazaMaxZ - 2.0));
  const edgeDist = inMainBowl ? 0 : Math.hypot(outX, outZ);
  if (edgeDist < 24.0) {
    const bowlW = 1.0 - smoothstep(0.0, 24.0, edgeDist);
    h = h * (1.0 - bowlW) + K.terrainBaseY * bowlW;
  }

  // 3. Dramatic Emerald Jungle Cliff Amphitheater behind South Sacred Cenote (z >= 968)
  if (z >= 966.0 && z <= 1002.0 && Math.abs(x - K.x) <= 46.0) {
    const latCliff = 1.0 - smoothstep(26.0, 46.0, Math.abs(x - K.x));
    const backRise = smoothstep(967.0, 982.0, z) * (1.0 - smoothstep(992.0, 1002.0, z));
    const crag = fbm2D(x * 0.08 + 1.5, z * 0.08 - 2.2, 2) * 2.4;
    const cliffTargetY = K.terrainBaseY + latCliff * backRise * (22.5 + crag);
    h = Math.max(h, cliffTargetY);
  }

  // 4. Carve Cosmic Lotus Moat basin (rectangular channel: innerHalf=42..outerHalf=54)
  const dx = Math.abs(x - K.x);
  const dz = Math.abs(z - K.z);
  const maxC = Math.max(dx, dz);
  if (maxC >= K.moatInnerHalf - 1.2 && maxC <= K.moatOuterHalf + 1.2) {
    const inDist = Math.min(maxC - K.moatInnerHalf, K.moatOuterHalf - maxC);
    if (inDist >= -0.15) {
      h = K.moatBedY;
    } else {
      const fade = smoothstep(-1.2, -0.15, inDist);
      h = h * (1.0 - fade) + K.moatBedY * fade;
    }
  }

  // 5. Carve Deep Sacred Cenote Sinkhole Pool at (-560, 954)
  const cenoteDist = Math.hypot(x - K.cenoteX, z - K.cenoteZ);
  if (cenoteDist <= K.cenoteRadius + 2.2) {
    if (cenoteDist <= K.cenoteRadius - 2.0) {
      h = K.cenoteBedY;
    } else {
      const rimT = smoothstep(K.cenoteRadius - 2.0, K.cenoteRadius + 2.2, cenoteDist);
      h = K.cenoteBedY * (1.0 - rimT) + h * rimT;
    }
  }

  return h;
}
// #endregion

// ======================== WATER, CEILINGS & WALKABLE SURFACES ======================== \\
// #region Water, Ceilings & Walkable Surfaces
export function kukulkanWaterSurfaceAt(
  x: number,
  z: number,
  currentY?: number
): number | null {
  // Cosmic Lotus Moat water surface (swimmable beneath bridge decks too if player is at water height)
  const maxC = Math.max(Math.abs(x - K.x), Math.abs(z - K.z));
  if (maxC >= K.moatInnerHalf && maxC <= K.moatOuterHalf) {
    const onBridge = isOnMoatBridgeDeck(x, z);
    if (!onBridge || (currentY !== undefined && currentY < K.bridgeDeckY - 0.55)) {
      if (currentY === undefined || currentY <= K.moatWaterY + 3.2) {
        return K.moatWaterY;
      }
    }
  }

  // Deep Sacred Cenote sinkhole water
  const cenoteDist = Math.hypot(x - K.cenoteX, z - K.cenoteZ);
  if (cenoteDist <= K.cenoteRadius && (currentY === undefined || currentY <= K.cenoteWaterY + 3.2)) {
    return K.cenoteWaterY;
  }

  return null;
}

export function kukulkanCeilingAt(
  x: number,
  z: number,
  currentY?: number
): number | null {
  // 1. East Gopura Gatehouse Archway
  if (
    x >= K.gopuraMinX - 0.4 &&
    x <= K.gopuraMaxX + 0.4 &&
    Math.abs(z - K.z) <= K.gopuraPortalHalfW + 0.4 &&
    (currentY === undefined || currentY <= K.gopuraCeilingY + 0.5)
  ) {
    return K.gopuraCeilingY;
  }

  // 2. Central Tier-1 Inner Sanctum Hall & East/West Vaulted Corridors
  if (isInsideKukulkanInnerSanctum(x, z) && (currentY === undefined || currentY <= K.hallCeilingY + 0.6)) {
    return K.hallCeilingY;
  }

  // 3. Summit Crown Sanctuary Roof
  if (
    Math.abs(x - K.x) <= K.sanctumWallHalf + 0.4 &&
    Math.abs(z - K.z) <= K.sanctumWallHalf + 0.4 &&
    currentY !== undefined &&
    currentY >= K.tier3DeckY - 0.5 &&
    currentY <= K.summitCeilingY + 0.5
  ) {
    return K.summitCeilingY;
  }

  // 4. North Jaguar Warrior Rest Pavilion Roof
  if (
    Math.abs(x - K.warriorPavilionX) <= K.warriorPavilionHalfX + 0.6 &&
    Math.abs(z - K.warriorPavilionZ) <= K.warriorPavilionHalfZ + 0.6 &&
    (currentY === undefined || currentY <= K.islandDeckY + 4.4)
  ) {
    return K.islandDeckY + 4.2;
  }

  return null;
}

/**
 * Summary: Computes walkable heights across the Kukulkan-Angkor Jungle Temple complex:
 *          East Bazaar Plaza, 3 Cardinal Causeway Bridges, Inner Island Courtyard,
 *          Inner Sanctum Hall + Stepped Jade-King Altar Dais, 3 Concentric Pyramid Terraces
 *          + 10 Monumental Stair Flights, North Great Pok-ta-Pok Ballcourt, and
 *          South Sacred Cenote Descent Steps & Pool Bed.
 */
export function kukulkanWalkableHeightAt(
  x: number,
  z: number,
  currentY?: number
): { readonly height: number; readonly surface: KukulkanWalkSurface } | null {
  if (x < -630.0 || x > K.eastTrailJoinX + 3.0 || z < K.northPlazaMinZ - 3.0 || z > K.southPlazaMaxZ + 3.0) {
    return null;
  }

  const dx = x - K.x;
  const dz = z - K.z;
  const absX = Math.abs(dx);
  const absZ = Math.abs(dz);
  const maxC = Math.max(absX, absZ);

  const candidates: Array<{ height: number; surface: KukulkanWalkSurface }> = [];
  const pushIfReachable = (height: number, surface: KukulkanWalkSurface) => {
    if (currentY === undefined || height <= currentY + 1.65) {
      candidates.push({ height, surface });
    }
  };

  // 1. East Arrival Plaza & Smooth Trail Bevel
  if (x >= K.eastPlazaMinX && x <= K.eastPlazaMaxX && z >= K.eastPlazaMinZ && z <= K.eastPlazaMaxZ) {
    pushIfReachable(K.plazaDeckY, 'ground');
  } else if (x > K.eastPlazaMaxX && x <= K.eastPlazaMaxX + 2.0 && z >= K.eastPlazaMinZ && z <= K.eastPlazaMaxZ) {
    const tCurb = Math.max(0, Math.min(1, (K.eastPlazaMaxX + 2.0 - x) / 2.0));
    pushIfReachable(K.terrainBaseY + tCurb * (K.plazaDeckY - K.terrainBaseY), 'ground');
  }

  // 2. North Ballcourt Courtyard & Jaguar Warrior Pavilion Deck
  if (x >= K.northPlazaMinX && x <= K.northPlazaMaxX && z >= K.northPlazaMinZ && z <= K.northPlazaMaxZ) {
    // Raised Warrior Pavilion floor
    if (absX + K.x - K.warriorPavilionX >= -999 && Math.abs(x - K.warriorPavilionX) <= K.warriorPavilionHalfX && Math.abs(z - K.warriorPavilionZ) <= K.warriorPavilionHalfZ) {
      pushIfReachable(K.islandDeckY, 'cabin');
    } else if (Math.abs(dx) <= 6.0 && z <= 796.2 && z >= 793.4) {
      // North Endzone Champion Altar Dais
      pushIfReachable(K.plazaDeckY + 0.36, 'tower');
    } else {
      pushIfReachable(K.plazaDeckY, 'ground');
    }
  }

  // 3. South Sacred Cenote Terrace, Pool Rim Stairs & Sinkhole Pool Floor
  if (x >= K.southPlazaMinX && x <= K.southPlazaMaxX && z >= K.southPlazaMinZ && z <= K.southPlazaMaxZ) {
    const cenoteDist = Math.hypot(x - K.cenoteX, z - K.cenoteZ);
    if (
      x >= K.cenoteStairMinX &&
      x <= K.cenoteStairMaxX &&
      z >= K.cenoteStairTopZ &&
      z <= K.cenoteStairBottomZ
    ) {
      const tStep = Math.max(0, Math.min(1, (z - K.cenoteStairTopZ) / (K.cenoteStairBottomZ - K.cenoteStairTopZ)));
      pushIfReachable(K.plazaDeckY + tStep * (K.cenoteBedY - K.plazaDeckY), 'bridge');
    } else if (cenoteDist <= K.cenoteRadius) {
      pushIfReachable(K.cenoteBedY, 'ground');
    } else {
      pushIfReachable(K.plazaDeckY, 'ground');
    }
  }

  // 4. Cosmic Lotus Moat Canal + 3 Cardinal Causeway Bridges
  if (maxC >= K.moatInnerHalf && maxC <= K.moatOuterHalf) {
    if (isOnMoatBridgeDeck(x, z)) {
      // Arched crown + smooth end ramps (+0.14m arch height at midspan)
      const bridgeMidDist =
        x >= K.x + K.moatInnerHalf && Math.abs(dz) <= K.bridgeHalfW
          ? Math.abs(x - (K.x + (K.moatInnerHalf + K.moatOuterHalf) * 0.5)) / 6.0
          : Math.abs(Math.abs(dz) - (K.moatInnerHalf + K.moatOuterHalf) * 0.5) / 6.0;
      const archCrown = (1.0 - Math.min(1, bridgeMidDist * bridgeMidDist)) * 0.14;
      pushIfReachable(K.bridgeDeckY + archCrown, 'bridge');
    }
    pushIfReachable(K.moatBedY, 'ground');
  }

  // 5. Inner Sanctuary Island & 5-Tower Kukulkan-Meru Step-Pyramid
  if (maxC <= K.moatInnerHalf + 0.2) {
    // Courtyard island base deck
    pushIfReachable(K.islandDeckY, 'ground');

    // Inside Tier-1 Sanctum Hall + Jade-King Dais (only reachable when below hallCeilingY or inside portal)
    if (isInsideKukulkanInnerSanctum(x, z) && (currentY === undefined || currentY <= K.hallCeilingY - 0.35)) {
      if (x >= K.daisMinX && x <= K.daisMaxX && z >= K.daisMinZ && z <= K.daisMaxZ) {
        pushIfReachable(K.daisY, 'cabin');
      } else if (x > K.daisMaxX && x <= K.daisMaxX + 2.0 && Math.abs(dz) <= 4.5) {
        const tDais = Math.max(0, Math.min(1, (K.daisMaxX + 2.0 - x) / 2.0));
        pushIfReachable(K.hallFloorY + tDais * (K.daisY - K.hallFloorY), 'bridge');
      } else {
        pushIfReachable(K.hallFloorY, 'cabin');
      }
    }

    // Tier 1 Stairways (Island 4.68m -> Tier 1 9.48m): North, South & Twin East Flanking Stairs
    const t1Span = K.tier1StairFootOffset - K.tier1StairTopOffset; // 4.5m
    if (absX <= K.tier1NorthSouthStairHalfW + 0.25 && absZ >= K.tier1StairTopOffset - 0.3 && absZ <= K.tier1StairFootOffset + 0.5) {
      const tSt = Math.max(0, Math.min(1, (K.tier1StairFootOffset - absZ) / t1Span));
      const stairY = K.islandDeckY + tSt * (K.tier1DeckY - K.islandDeckY);
      if (currentY === undefined || (currentY >= stairY - 1.6 && currentY <= stairY + 2.8)) {
        pushIfReachable(stairY, 'bridge');
      }
    }
    const onEastFlankStair =
      dx >= K.tier1StairTopOffset - 0.3 &&
      dx <= K.tier1StairFootOffset + 0.5 &&
      ((z >= K.eastFlankStairNorthMinZ - 0.2 && z <= K.eastFlankStairNorthMaxZ + 0.2) ||
        (z >= K.eastFlankStairSouthMinZ - 0.2 && z <= K.eastFlankStairSouthMaxZ + 0.2));
    if (onEastFlankStair) {
      const tSt = Math.max(0, Math.min(1, (K.tier1StairFootOffset - dx) / t1Span));
      const stairY = K.islandDeckY + tSt * (K.tier1DeckY - K.islandDeckY);
      if (currentY === undefined || (currentY >= stairY - 1.6 && currentY <= stairY + 2.8)) {
        pushIfReachable(stairY, 'bridge');
      }
    }

    // Tier 1 Deck (9.48m): excludes East/West Inner Sanctum ceiling cut? No! Tier 1 roof covers Inner Sanctum completely!
    if (maxC <= K.tier1Half) {
      pushIfReachable(K.tier1DeckY, 'tower');
    }

    // Tier 2 Stairways (Tier 1 9.48m -> Tier 2 14.28m): 4 Cardinal Flights
    const t2Span = K.tier2StairFootOffset - K.tier2StairTopOffset; // 6.0m
    const onT2Cardinal =
      (absX <= K.tier2StairHalfW + 0.25 && absZ >= K.tier2StairTopOffset - 0.3 && absZ <= K.tier2StairFootOffset + 0.5) ||
      (absZ <= K.tier2StairHalfW + 0.25 && absX >= K.tier2StairTopOffset - 0.3 && absX <= K.tier2StairFootOffset + 0.5);
    if (onT2Cardinal) {
      const maxArm = Math.max(absX, absZ);
      const tSt = Math.max(0, Math.min(1, (K.tier2StairFootOffset - maxArm) / t2Span));
      const stairY = K.tier1DeckY + tSt * (K.tier2DeckY - K.tier1DeckY);
      if (currentY === undefined || (currentY >= stairY - 1.6 && currentY <= stairY + 2.8)) {
        pushIfReachable(stairY, 'bridge');
      }
    }

    // Tier 2 Deck (14.28m)
    if (maxC <= K.tier2Half) {
      pushIfReachable(K.tier2DeckY, 'tower');
    }

    // Tier 3 Stairways (Tier 2 14.28m -> Tier 3 19.08m): 4 Cardinal Flights
    const t3Span = K.tier3StairFootOffset - K.tier3StairTopOffset; // 6.0m
    const onT3Cardinal =
      (absX <= K.tier3StairHalfW + 0.25 && absZ >= K.tier3StairTopOffset - 0.3 && absZ <= K.tier3StairFootOffset + 0.5) ||
      (absZ <= K.tier3StairHalfW + 0.25 && absX >= K.tier3StairTopOffset - 0.3 && absX <= K.tier3StairFootOffset + 0.5);
    if (onT3Cardinal) {
      const maxArm = Math.max(absX, absZ);
      const tSt = Math.max(0, Math.min(1, (K.tier3StairFootOffset - maxArm) / t3Span));
      const stairY = K.tier2DeckY + tSt * (K.tier3DeckY - K.tier2DeckY);
      if (currentY === undefined || (currentY >= stairY - 1.6 && currentY <= stairY + 2.8)) {
        pushIfReachable(stairY, 'bridge');
      }
    }

    // Tier 3 Upper Summit Terrace (19.08m) & Crown Sanctuary Floor (19.24m)
    if (maxC <= K.tier3Half) {
      if (maxC <= K.sanctumWallHalf + 0.4) {
        pushIfReachable(K.summitFloorY, 'cabin');
      } else {
        pushIfReachable(K.tier3DeckY, 'tower');
      }
    }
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

export function kukulkanHeightAt(
  x: number,
  z: number,
  currentY?: number
): number | null {
  const sample = kukulkanWalkableHeightAt(x, z, currentY);
  return sample ? sample.height : null;
}
// #endregion

// ======================== MINIMAP PALETTE ======================== \\
// #region Minimap Palette
export function kukulkanMinimapColorAt(
  x: number,
  z: number
): [number, number, number] | null {
  const dx = x - K.x;
  const dz = z - K.z;
  const absX = Math.abs(dx);
  const absZ = Math.abs(dz);
  const maxC = Math.max(absX, absZ);

  // 1. 5-Tower Step-Pyramid & Inner Island
  if (maxC <= K.moatOuterHalf) {
    if (maxC >= K.moatInnerHalf) {
      if (isOnMoatBridgeDeck(x, z)) {
        return [208, 184, 134]; // Carved Causeway Stone Bridge
      }
      return [24, 158, 148]; // Cosmic Lotus Moat Water
    }
    if (maxC <= K.sanctumWallHalf) {
      return [34, 197, 132]; // Central Mount-Meru Jade Sun Spire
    }
    if (maxC <= K.tier3Half) {
      return [218, 192, 132]; // Tier 3 Summit Terrace
    }
    if (maxC <= K.tier2Half) {
      const cornerDist = Math.max(
        Math.abs(absX - K.cornerTowerOffset),
        Math.abs(absZ - K.cornerTowerOffset)
      );
      if (cornerDist <= K.cornerTowerHalf) {
        return [34, 197, 132]; // 4 Corner Prasat Jade Towers
      }
      return [186, 168, 126]; // Tier 2 Terrace
    }
    if (maxC <= K.tier1Half) {
      return [156, 146, 118]; // Tier 1 Plinth Terrace
    }
    return [128, 148, 102]; // Mossy Island Sandstone Courtyard
  }

  // 2. East Arrival Plaza & Jungle Bazaar
  if (x >= K.eastPlazaMinX && x <= K.eastPlazaMaxX && z >= K.eastPlazaMinZ && z <= K.eastPlazaMaxZ) {
    if (Math.abs(dz) <= 3.0) {
      return [206, 178, 126]; // Processional Road to Gopura
    }
    return [152, 144, 110];
  }

  // 3. North Courtyard: Pok-ta-Pok Ballcourt
  if (x >= K.northPlazaMinX && x <= K.northPlazaMaxX && z >= K.northPlazaMinZ && z <= K.northPlazaMaxZ) {
    if (x >= K.ballcourtFieldMinX && x <= K.ballcourtFieldMaxX && z >= K.ballcourtFieldMinZ && z <= K.ballcourtFieldMaxZ) {
      return [196, 166, 108]; // Great Ballcourt Arena
    }
    return [136, 142, 104];
  }

  // 4. South Courtyard: Sacred Cenote Sinkhole
  if (x >= K.southPlazaMinX && x <= K.southPlazaMaxX && z >= K.southPlazaMinZ && z <= K.southPlazaMaxZ) {
    if (Math.hypot(x - K.cenoteX, z - K.cenoteZ) <= K.cenoteRadius) {
      return [20, 184, 166]; // Sacred Aquamarine Cenote Pool
    }
    return [112, 138, 92];
  }

  // 5. Surrounding Deep Emerald Rainforest Halo
  const jungleF = kukulkanJungleFactorAt(x, z);
  if (jungleF > 0.35) {
    return [44, 106, 48];
  }

  return null;
}
// #endregion
