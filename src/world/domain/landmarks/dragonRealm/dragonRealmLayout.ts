// ============================================================================
// MODULE: World / Domain / Landmarks / Dragon Realm Layout
// DESIGN: Spatial constants and pure layout descriptors for the Surface Dragon
//         Mirror Gate and the isolated Dragon Mirror Sanctum dimension (SRP)
// SUMMARY: Defines coordinates, platform geometry, portal triggers, return landing
//          points, and dragon arena anchors with zero runtime dependencies.
// ============================================================================

// ======================== SURFACE DRAGON MIRROR SHRINE ======================== \\
// #region Surface Dragon Mirror Shrine
export interface IDragonShrineBridgeDef {
  readonly id: 'south' | 'west' | 'east';
  /** Unit direction vector in shrine local XZ plane from center plaza outward to mountain rim. */
  readonly dirX: number;
  readonly dirZ: number;
  readonly startDist: number;
  readonly endDist: number;
  readonly halfWidth: number;
  readonly archHeight: number;
  readonly parapetWidth: number;
}

export interface IDragonShrinePassHouseDef {
  readonly id: 'west-gate' | 'sw-lodge' | 'se-lodge' | 'east-gate';
  readonly lx: number;
  readonly lz: number;
  readonly localYaw: number;
  readonly halfW: number;
  readonly halfD: number;
  readonly wallHeight: number;
  readonly roofHeight: number;
  readonly floorOffsetY: number;
  readonly doorHalfWidth: number;
}

export interface IDragonShrineCraterLadderDef {
  readonly id: string;
  readonly name: string;
  readonly lx: number;
  readonly lz: number;
  readonly ladderX: number;
  readonly ladderZ: number;
  readonly standX: number;
  readonly standZ: number;
  readonly topDismountX: number;
  readonly topDismountZ: number;
  readonly dockCenterLx: number;
  readonly dockCenterLz: number;
  readonly localYaw: number;
  readonly minY: number;
  readonly maxY: number;
  readonly dockY: number;
}

/**
 * Summary: World position and basin profile for the colossal Dragon Mirror Gate
 *          set into the northern snow boundary mountains (-55, -1040), north and slightly
 *          west of Sacred Cloud Mountain (104, -760), framed by rear waterfall cliffs and
 *          circumferential mountain passes.
 */
export const DRAGON_PORTAL_SHRINE_POS = {
  x: -55.0,
  z: -1040.0,
  targetH: 29.5,
  innerRadius: 21.0,
  outerRadius: 37.0,
  clearRadius: 128.0,
  plazaOuterRadius: 37.0,
  plazaMidRadius: 30.8,
  plazaMidHeight: 1.2,
  plinthRadius: 27.2,
  plinthTopRadius: 24.4,
  plinthHeight: 2.5,
  craterInnerRadius: 36.5,
  craterOuterRadius: 94.0,
  craterFloorY: 2.0,
  craterWaterY: 3.4,
  mountainRingInnerRadius: 94.0,
  mountainRingPeakRadius: 136.0,
  mountainRingOuterRadius: 215.0,
  mountainMaxPeakHeight: 108.0,
  /** Colossal 80-meter statue towering against the northern snow mountain wall. */
  statueScale: 80.0,
  /** Yaw angle facing South toward the snow valley & central world (0, 32) from (-55, -1040). */
  shrineYaw: Math.atan2(0 - -55.0, 32 - -1040.0),
  /** Additional local Y rotation offset for the statue base. */
  statueLocalYawOffset: 0,
  /**
   * Local center, radius, and face yaw tilt of the statue's central black mirror disc
   * in scaled shrine space (measured from the GLB circle mesh; statue base sits at plinthHeight).
   */
  mirrorCenterLocal: { x: 1.56, y: 49.28, z: 5.15 },
  mirrorRadius: 4.68,
  mirrorOvalScaleY: 1.045,
  mirrorYawOffset: 0.16,
  interactRadius: 11.5,
  portalPlaneDepthTol: 2.6,
  portalApertureTolerance: 0.96,
} as const;

const SHRINE_COS_YAW = Math.cos(DRAGON_PORTAL_SHRINE_POS.shrineYaw);
const SHRINE_SIN_YAW = Math.sin(DRAGON_PORTAL_SHRINE_POS.shrineYaw);

function shrineLocalToWorldLayout(lx: number, lz: number): { x: number; z: number } {
  return {
    x: DRAGON_PORTAL_SHRINE_POS.x + lx * SHRINE_COS_YAW + lz * SHRINE_SIN_YAW,
    z: DRAGON_PORTAL_SHRINE_POS.z - lx * SHRINE_SIN_YAW + lz * SHRINE_COS_YAW,
  };
}

/**
 * Summary: Three monumental arched stone bridges spanning across the deep crater
 *          from the circumferential mountain passes to the central Dragon Shrine plaza.
 */
export const DRAGON_SHRINE_BRIDGES: readonly IDragonShrineBridgeDef[] = [
  {
    id: 'south',
    dirX: 0,
    dirZ: 1,
    startDist: 36.2,
    endDist: 98.0,
    halfWidth: 4.8,
    archHeight: 1.65,
    parapetWidth: 0.72,
  },
  {
    id: 'west',
    dirX: -1,
    dirZ: 0,
    startDist: 36.2,
    endDist: 99.0,
    halfWidth: 3.8,
    archHeight: 1.45,
    parapetWidth: 0.65,
  },
  {
    id: 'east',
    dirX: 1,
    dirZ: 0,
    startDist: 36.2,
    endDist: 99.0,
    halfWidth: 3.8,
    archHeight: 1.45,
    parapetWidth: 0.65,
  },
] as const;

/**
 * Summary: Two vertical sanctuary escape ladders & stone rescue docks flanking the South Bridge
 *          on the central obsidian pier so any player falling into the crater lake can climb back up.
 */
export const DRAGON_SHRINE_CRATER_LADDERS: readonly IDragonShrineCraterLadderDef[] = (
  [
    { id: 'dragon-shrine-crater-ladder-sw', lx: -7.8, name: 'West Sanctuary Pier Ladder' },
    { id: 'dragon-shrine-crater-ladder-se', lx: 7.8, name: 'East Sanctuary Pier Ladder' },
  ] as const
).map(({ id, lx, name }) => {
  const pierR = 36.15;
  const lz = Math.sqrt(pierR * pierR - lx * lx);
  const nx = lx / pierR;
  const nz = lz / pierR;
  const ladderWorld = shrineLocalToWorldLayout(lx + nx * 0.15, lz + nz * 0.15);
  const standWorld = shrineLocalToWorldLayout(lx + nx * 1.05, lz + nz * 1.05);
  const topDismountWorld = shrineLocalToWorldLayout(lx - nx * 2.1, lz - nz * 2.1);
  return {
    id,
    name,
    lx,
    lz,
    ladderX: ladderWorld.x,
    ladderZ: ladderWorld.z,
    standX: standWorld.x,
    standZ: standWorld.z,
    topDismountX: topDismountWorld.x,
    topDismountZ: topDismountWorld.z,
    dockCenterLx: lx + nx * 2.1,
    dockCenterLz: lz + nz * 2.1,
    localYaw: Math.atan2(nx, nz),
    minY: DRAGON_PORTAL_SHRINE_POS.craterWaterY - 1.0,
    maxY: DRAGON_PORTAL_SHRINE_POS.targetH,
    dockY: DRAGON_PORTAL_SHRINE_POS.craterWaterY + 0.35,
  };
});

/**
 * Summary: Polar angles (in local shrine space from South) where the 4 crater waterfalls
 *          cascade down through carved mountain cliff gorges into the crater lake.
 */
export const DRAGON_SHRINE_WATERFALL_ANGLES = [-2.78, -2.38, 2.38, 2.78] as const;

/**
 * Summary: Glacial ice spires & waterfall plunge rock clusters in the crater basin
 *          with matching solid colliders in DRAGON_REALM_COLLIDER_BOXES.
 */
export const DRAGON_SHRINE_CRATER_ICE_FORMATIONS: ReadonlyArray<{
  readonly id: string;
  readonly lx: number;
  readonly lz: number;
  readonly radius: number;
  readonly height: number;
  readonly kind: 'ice_spire' | 'plunge_rock';
}> = [
  { id: 'plunge-rock-nw-outer', lx: Math.sin(-2.78) * 68.0, lz: Math.cos(-2.78) * 68.0, radius: 2.6, height: 4.8, kind: 'plunge_rock' },
  { id: 'plunge-rock-nw-inner', lx: Math.sin(-2.38) * 67.5, lz: Math.cos(-2.38) * 67.5, radius: 2.8, height: 5.2, kind: 'plunge_rock' },
  { id: 'plunge-rock-ne-inner', lx: Math.sin(2.38) * 67.5, lz: Math.cos(2.38) * 67.5, radius: 2.8, height: 5.2, kind: 'plunge_rock' },
  { id: 'plunge-rock-ne-outer', lx: Math.sin(2.78) * 68.0, lz: Math.cos(2.78) * 68.0, radius: 2.6, height: 4.8, kind: 'plunge_rock' },
  { id: 'ice-spire-sw', lx: -56.0, lz: 48.0, radius: 2.2, height: 6.4, kind: 'ice_spire' },
  { id: 'ice-spire-west', lx: -64.0, lz: -18.0, radius: 2.4, height: 7.2, kind: 'ice_spire' },
  { id: 'ice-spire-east', lx: 64.0, lz: -18.0, radius: 2.4, height: 7.2, kind: 'ice_spire' },
] as const;

/**
 * Summary: Four deep open-water bays inside the Dragon Shrine crater lake hosting Royal Koi schools.
 */
export const DRAGON_SHRINE_KOI_BAYS: ReadonlyArray<{
  readonly id: string;
  readonly worldX: number;
  readonly worldZ: number;
  readonly lx: number;
  readonly lz: number;
  readonly patrolRadius: number;
  readonly maxRadius: number;
  readonly fishCount: number;
}> = (
  [
    { id: 'dragon-shrine-crater-sw', lx: -35.5, lz: 35.5, patrolRadius: 5.8, maxRadius: 9.5, fishCount: 4 },
    { id: 'dragon-shrine-crater-se', lx: 38.0, lz: 31.5, patrolRadius: 5.5, maxRadius: 9.0, fishCount: 4 },
    { id: 'dragon-shrine-crater-nw', lx: -36.0, lz: -34.0, patrolRadius: 5.8, maxRadius: 9.5, fishCount: 4 },
    { id: 'dragon-shrine-crater-ne', lx: 36.0, lz: -34.0, patrolRadius: 5.8, maxRadius: 9.5, fishCount: 4 },
  ] as const
).map((bay) => {
  const world = shrineLocalToWorldLayout(bay.lx, bay.lz);
  return {
    ...bay,
    worldX: world.x,
    worldZ: world.z,
  };
});

/**
 * Summary: Circumferential mountain-ledge pass geometry linking the West, South, and East
 *          bridgeheads around the crater rim and descending via outer mountain passes.
 */
export const DRAGON_SHRINE_CIRCUMFERENTIAL_PASS = {
  arcCenterRadius: 105.0,
  arcHalfWidth: 8.5,
  maxAbsAngleRad: 1.76,
  angleFadeEndRad: 2.18,
  southRoadStartLz: 102.0,
  southRoadEndLz: 192.0,
  southRoadHalfWidth: 10.0,
  westRampStart: { lx: -110.0, lz: 12.0 },
  westRampEnd: { lx: -176.0, lz: 56.0 },
  eastRampStart: { lx: 110.0, lz: 12.0 },
  eastRampEnd: { lx: 176.0, lz: 56.0 },
  sideRampHalfWidth: 7.5,
} as const;

/**
 * Summary: Four enterable Nordic-Alpine mountain-pass lodges guarding the West & East
 *          bridgeheads and flanking the sweeping circumferential cliffside passes.
 */
export const DRAGON_SHRINE_PASS_HOUSES: readonly IDragonShrinePassHouseDef[] = [
  {
    id: 'west-gate',
    lx: -116.0,
    lz: -11.0,
    localYaw: Math.PI * 0.45,
    halfW: 4.4,
    halfD: 3.4,
    wallHeight: 3.8,
    roofHeight: 3.0,
    floorOffsetY: 0.35,
    doorHalfWidth: 1.2,
  },
  {
    id: 'sw-lodge',
    lx: -84.0,
    lz: 76.0,
    localYaw: Math.PI * 0.76,
    halfW: 4.4,
    halfD: 3.4,
    wallHeight: 3.8,
    roofHeight: 3.0,
    floorOffsetY: 0.35,
    doorHalfWidth: 1.2,
  },
  {
    id: 'se-lodge',
    lx: 84.0,
    lz: 76.0,
    localYaw: -Math.PI * 0.76,
    halfW: 4.4,
    halfD: 3.4,
    wallHeight: 3.8,
    roofHeight: 3.0,
    floorOffsetY: 0.35,
    doorHalfWidth: 1.2,
  },
  {
    id: 'east-gate',
    lx: 116.0,
    lz: -11.0,
    localYaw: -Math.PI * 0.45,
    halfW: 4.4,
    halfD: 3.4,
    wallHeight: 3.8,
    roofHeight: 3.0,
    floorOffsetY: 0.35,
    doorHalfWidth: 1.2,
  },
] as const;

/**
 * Summary: Waystone lantern posts lining the crater rim of the circumferential mountain
 *          passes and the outer West/East descent ramps.
 */
export const DRAGON_SHRINE_PASS_LANTERNS: ReadonlyArray<{
  readonly id: string;
  readonly lx: number;
  readonly lz: number;
}> = [
  ...[-1.25, -0.78, -0.32, 0.32, 0.78, 1.25].map((ang, idx) => ({
    id: `rim-${idx}`,
    lx: Math.sin(ang) * 97.6,
    lz: Math.cos(ang) * 97.6,
  })),
  { id: 'west-ramp-top', lx: -124.0, lz: 26.0 },
  { id: 'west-ramp-mid', lx: -152.0, lz: 45.0 },
  { id: 'east-ramp-top', lx: 124.0, lz: 26.0 },
  { id: 'east-ramp-mid', lx: 152.0, lz: 45.0 },
];

/**
 * Summary: Landing point on the obsidian plinth when returning from the Dragon Realm.
 * Placed safely on solid plinth ground in front of the 80m statue (beyond 20.8m base radius).
 */
export const DRAGON_SURFACE_RETURN_POS = {
  x: DRAGON_PORTAL_SHRINE_POS.x + Math.sin(DRAGON_PORTAL_SHRINE_POS.shrineYaw) * 22.6,
  y: DRAGON_PORTAL_SHRINE_POS.targetH + DRAGON_PORTAL_SHRINE_POS.plinthHeight + 0.1,
  z: DRAGON_PORTAL_SHRINE_POS.z + Math.cos(DRAGON_PORTAL_SHRINE_POS.shrineYaw) * 22.6,
  yaw: DRAGON_PORTAL_SHRINE_POS.shrineYaw,
} as const;
// #endregion

// ======================== DRAGON REALM DIMENSION ======================== \\
// #region Dragon Realm Dimension
/**
 * Summary: Origin of the isolated Dragon Mirror Sanctum dimension.
 * Located well outside PLAYABLE_RADIUS (1260m) and well above the ocean floor so
 * outdoor terrain, water, and sky are completely isolated.
 */
export const DRAGON_REALM_ORIGIN = {
  x: 1600,
  y: 120,
  z: 0,
} as const;

/**
 * Summary: Spatial containment bounds for the expansive Dragon Mirror Sanctum.
 * Kept strictly east of x = 1325 (> PLAYABLE_RADIUS = 1260) for full isolation.
 */
export const DRAGON_REALM_BOUNDS = {
  minX: DRAGON_REALM_ORIGIN.x - 265,
  maxX: DRAGON_REALM_ORIGIN.x + 395,
  minZ: DRAGON_REALM_ORIGIN.z - 255,
  maxZ: DRAGON_REALM_ORIGIN.z + 255,
  minY: DRAGON_REALM_ORIGIN.y - 30,
  maxY: DRAGON_REALM_ORIGIN.y + 135,
  fallRecoveryY: DRAGON_REALM_ORIGIN.y - 16,
  maxArenaRadius: 375,
} as const;

/** Summary: Arrival & Return Mirror Dais perched on the southern volcanic overlook. */
export const DRAGON_REALM_ARRIVAL_DAIS = {
  lx: 0,
  lz: 142,
  radius: 13.5,
  topLy: 4.5,
} as const;

/** Summary: Player teleport landing point inside the Dragon Realm facing north over the vast scorched realm. */
export const DRAGON_REALM_SPAWN_POS = {
  x: DRAGON_REALM_ORIGIN.x + 0,
  y: DRAGON_REALM_ORIGIN.y + DRAGON_REALM_ARRIVAL_DAIS.topLy + 0.12,
  z: DRAGON_REALM_ORIGIN.z + 131.5,
  yaw: 0.0, // Facing -Z (north toward the Obsidian Causeway, Crossroads, and Citadel)
  pitch: -0.05,
} as const;

/** Summary: Return Mirror Gate positioned behind the arrival pad inside the Dragon Realm with a walk-in ramp. */
export const DRAGON_REALM_RETURN_GATE = {
  lx: 0,
  ly: DRAGON_REALM_ARRIVAL_DAIS.topLy,
  lz: 150.5,
  statueScale: 16.0,
  mirrorCenterLx: 0.31,
  mirrorCenterLy: 9.86,
  mirrorCenterLz: 1.03,
  mirrorRadius: 0.94,
  mirrorOvalScaleY: 1.045,
  mirrorYawOffset: 0.16,
  rampStartLz: 136.5,
  rampTopLz: 147.8,
  deckEndLz: 152.2,
  bridgeHalfWidth: 2.4,
  bridgeTopLy: 8.8,
  interactRadius: 5.5,
  portalPlaneDepthTol: 1.45,
} as const;

/** Summary: Grand Southern Scorched Obsidian Causeway descending from Arrival Overlook to Central Crossroads. */
export const DRAGON_REALM_CAUSEWAY = {
  halfWidth: 5.5,
  minLz: 26.0,
  maxLz: 129.0,
  baseLy: DRAGON_REALM_ARRIVAL_DAIS.topLy,
  plazaLy: 0.8,
  archHeight: 0.0,
} as const;

/** Summary: Central Obsidian Crossroads Junction linking the Arrival Overlook, North Citadel, Frostfire Wasteland, and Eastern Hydra Pass. */
export const DRAGON_REALM_PLAZA = {
  lx: 0,
  lz: 0.0,
  radius: 26.0,
  topLy: 0.8,
} as const;

/** Summary: Western Frostfire Bone Necropolis landmark & Skeleton Dragon roaming territory across the main scorched continent. */
export const DRAGON_REALM_WEST_DAIS = {
  lx: -102.0,
  lz: -18.0,
  radius: 14.0,
  arenaRadius: 135.0,
  rampOuterRadius: 20.0,
  topLy: 2.0,
} as const;

/** Summary: Full roaming domain of the Skeletal Dragon across the main scorched volcanic continent. */
export const DRAGON_REALM_SKELETON_TERRITORY = {
  lx: -24.0,
  lz: -14.0,
  roamRadius: 135.0,
} as const;

/** Summary: Volcanic chasm bridge & mountain pass linking the main scorched continent eastward to the Hydra Expanse. */
export const DRAGON_REALM_EAST_BRIDGE = {
  startLx: 88.0,
  endLx: 178.0,
  lz: -18.0,
  halfWidth: 8.5,
  deckLy: 2.0,
} as const;

/** Summary: Separate Eastern Sulfuric Expanse region built specifically for the Astral Hydra boss. */
export const DRAGON_REALM_EAST_DAIS = {
  lx: 256.0,
  lz: -18.0,
  radius: 14.0,
  arenaRadius: 82.0,
  rampOuterRadius: 20.0,
  topLy: 2.0,
} as const;

/** Summary: Full roaming domain of the Astral Hydra inside its separate eastern Sulfuric Expanse. */
export const DRAGON_REALM_HYDRA_TERRITORY = {
  lx: DRAGON_REALM_EAST_DAIS.lx,
  lz: DRAGON_REALM_EAST_DAIS.lz,
  roamRadius: DRAGON_REALM_EAST_DAIS.arenaRadius,
} as const;

/** Summary: Northern Ashcrown Citadel & Grand Ceremonial Staircase overlooking the scorched continent. */
export const DRAGON_REALM_NORTH_THRONE = {
  lx: 0,
  lz: -136.0,
  radius: 18.0,
  topLy: 9.5,
  stairHalfWidth: 5.5,
  stairStartLz: -104.0,
  stairEndLz: -120.0,
} as const;

/** Summary: Named burnt & scorched ashland zones surrounding the roads and regions (ready for future wildlife). */
export const DRAGON_REALM_SCORCHED_ZONES = [
  { id: 'sw-ashlands', name: 'Charred Ashlands', lx: -86, lz: 92, radius: 52, heat: 0.85 },
  { id: 'se-cinder-wastes', name: 'Cinder Wastes', lx: 82, lz: 86, radius: 52, heat: 0.9 },
  { id: 'nw-burnt-timber', name: 'Scorched Petrified Reach', lx: -96, lz: -112, radius: 54, heat: 0.78 },
  { id: 'ne-slag-basin', name: 'Obsidian Slag Basin', lx: 84, lz: -108, radius: 50, heat: 0.95 },
  { id: 'east-hydra-expanse', name: 'Emerald Sulfur Expanse', lx: 256, lz: -18, radius: 92, heat: 0.82 },
] as const;

/** Summary: Volcanic lava fissure vents & cinder pools decorating the burnt ashlands and Hydra expanse. */
export const DRAGON_REALM_LAVA_VENTS = [
  { id: 'vent-sw-1', lx: -68, lz: 72, radius: 9.5 },
  { id: 'vent-sw-2', lx: -124, lz: 96, radius: 11.0 },
  { id: 'vent-se-1', lx: 72, lz: 76, radius: 10.0 },
  { id: 'vent-se-2', lx: 122, lz: 98, radius: 11.0 },
  { id: 'vent-nw-1', lx: -76, lz: -108, radius: 10.5 },
  { id: 'vent-ne-1', lx: 78, lz: -106, radius: 11.0 },
  { id: 'vent-hydra-n', lx: 248, lz: -72, radius: 10.5 },
  { id: 'vent-hydra-s', lx: 266, lz: 38, radius: 11.0 },
] as const;

/** Summary: Floating island remnants intentionally removed so no floating or buried rocks clutter the horizon. */
export const DRAGON_REALM_FLOATING_ISLANDS: ReadonlyArray<{
  readonly id: string;
  readonly lx: number;
  readonly ly: number;
  readonly lz: number;
  readonly radius: number;
  readonly height: number;
  readonly phase: number;
}> = [];

/** Summary: World coordinates where the two Dragon Realm bosses dwell in their respective vast territories. */
export const DRAGON_REALM_GUARDIAN_SPAWNS = {
  skeletonDragon: {
    x: DRAGON_REALM_ORIGIN.x - 62.0,
    y: DRAGON_REALM_ORIGIN.y + DRAGON_REALM_WEST_DAIS.topLy,
    z: DRAGON_REALM_ORIGIN.z - 18.0,
    yaw: Math.PI * 0.42,
    patrolRadius: DRAGON_REALM_SKELETON_TERRITORY.roamRadius,
    level: 16,
  },
  hydraDragon: {
    x: DRAGON_REALM_ORIGIN.x + DRAGON_REALM_EAST_DAIS.lx,
    y: DRAGON_REALM_ORIGIN.y + DRAGON_REALM_EAST_DAIS.topLy,
    z: DRAGON_REALM_ORIGIN.z + DRAGON_REALM_EAST_DAIS.lz,
    yaw: -Math.PI * 0.45,
    patrolRadius: DRAGON_REALM_HYDRA_TERRITORY.roamRadius,
    level: 18,
  },
} as const;

/** Summary: Cooldown in seconds before a player can automatically re-trigger portal traversal. */
export const DRAGON_PORTAL_TELEPORT_COOLDOWN_SEC = 2.4;
// #endregion
