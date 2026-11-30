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
 * Summary: Walkable carved stone cliffside stairway & lakeside jetty ascending the South-East
 *          crater wall back up to the circumferential mountain pass.
 */
export const DRAGON_SHRINE_CRATER_STAIRWAY = {
  angleRad: 0.56,
  dirX: Math.sin(0.56),
  dirZ: Math.cos(0.56),
  jettyStartRadius: 52.5,
  stairStartRadius: 56.5,
  stairEndRadius: 96.0,
  halfWidth: 2.35,
  jettyHeightY: DRAGON_PORTAL_SHRINE_POS.craterWaterY + 0.35,
  topHeightY: DRAGON_PORTAL_SHRINE_POS.targetH,
} as const;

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

/** Summary: Spatial containment bounds for the Dragon Mirror Sanctum. */
export const DRAGON_REALM_BOUNDS = {
  minX: DRAGON_REALM_ORIGIN.x - 140,
  maxX: DRAGON_REALM_ORIGIN.x + 140,
  minZ: DRAGON_REALM_ORIGIN.z - 150,
  maxZ: DRAGON_REALM_ORIGIN.z + 130,
  minY: DRAGON_REALM_ORIGIN.y - 30,
  maxY: DRAGON_REALM_ORIGIN.y + 110,
  fallRecoveryY: DRAGON_REALM_ORIGIN.y - 16,
  maxArenaRadius: 96,
} as const;

/** Summary: Arrival & Return Dais inside the Dragon Realm (south edge looking north). */
export const DRAGON_REALM_ARRIVAL_DAIS = {
  lx: 0,
  lz: 48,
  radius: 11.5,
  topLy: 0.0,
} as const;

/** Summary: Player teleport landing point inside the Dragon Realm facing the sanctuary & dragons. */
export const DRAGON_REALM_SPAWN_POS = {
  x: DRAGON_REALM_ORIGIN.x + 0,
  y: DRAGON_REALM_ORIGIN.y + 0.12,
  z: DRAGON_REALM_ORIGIN.z + 37.5,
  yaw: 0.0, // Facing -Z (north toward the Astral Causeway and Sanctuary Plaza)
  pitch: -0.04,
} as const;

/** Summary: Return Mirror Gate positioned behind the arrival pad inside the Dragon Realm with a walk-in ramp. */
export const DRAGON_REALM_RETURN_GATE = {
  lx: 0,
  ly: 0.0,
  lz: 53.5,
  statueScale: 16.0,
  mirrorCenterLx: 0.31,
  mirrorCenterLy: 9.86,
  mirrorCenterLz: 1.03,
  mirrorRadius: 0.94,
  mirrorOvalScaleY: 1.045,
  mirrorYawOffset: 0.16,
  rampStartLz: 39.5,
  rampTopLz: 50.8,
  deckEndLz: 55.2,
  bridgeHalfWidth: 2.4,
  bridgeTopLy: 8.8,
  interactRadius: 5.5,
  portalPlaneDepthTol: 1.45,
} as const;

/** Summary: Glowing Astral Causeway Bridge connecting Arrival Dais to Sanctuary Plaza. */
export const DRAGON_REALM_CAUSEWAY = {
  halfWidth: 4.2,
  minLz: 18.0,
  maxLz: 38.0,
  baseLy: 0.0,
  plazaLy: 0.8,
  archHeight: 1.15,
} as const;

/** Summary: Central Obsidian Sanctuary Plaza hosting the astral sigil and flanking dragon arenas. */
export const DRAGON_REALM_PLAZA = {
  lx: 0,
  lz: -10.0,
  radius: 32.0,
  topLy: 0.8,
} as const;

/** Summary: Western Necropolis Bone Dais where the Skeleton Dragon dwells. */
export const DRAGON_REALM_WEST_DAIS = {
  lx: -21.0,
  lz: -12.0,
  radius: 10.5,
  rampOuterRadius: 14.5,
  topLy: 1.8,
} as const;

/** Summary: Eastern Abyssal Crystal Basin Dais where the Hydra Dragon dwells. */
export const DRAGON_REALM_EAST_DAIS = {
  lx: 21.0,
  lz: -12.0,
  radius: 10.5,
  rampOuterRadius: 14.5,
  topLy: 1.8,
} as const;

/** Summary: Northern Astral Crown Spire staircase and elevated astrolabe dais. */
export const DRAGON_REALM_NORTH_THRONE = {
  lx: 0,
  lz: -51.0,
  radius: 12.0,
  topLy: 4.8,
  stairHalfWidth: 4.6,
  stairStartLz: -35.0,
  stairEndLz: -43.0,
} as const;

/** Summary: Decorative floating crystal islands around the perimeter of the Other World. */
export const DRAGON_REALM_FLOATING_ISLANDS = [
  { id: 'isle-nw', lx: -46, ly: 8.5, lz: -48, radius: 9.5, height: 11.0, phase: 0.2 },
  { id: 'isle-ne', lx: 46, ly: 10.2, lz: -46, radius: 10.2, height: 12.5, phase: 1.4 },
  { id: 'isle-w-outer', lx: -56, ly: 3.5, lz: 12, radius: 8.2, height: 9.5, phase: 2.3 },
  { id: 'isle-e-outer', lx: 56, ly: 4.8, lz: 10, radius: 8.8, height: 10.0, phase: 3.1 },
  { id: 'isle-sw', lx: -34, ly: -3.2, lz: 46, radius: 7.4, height: 8.4, phase: 4.0 },
  { id: 'isle-se', lx: 34, ly: -2.4, lz: 46, radius: 7.4, height: 8.4, phase: 4.9 },
  { id: 'isle-north-apex', lx: 0, ly: 18.0, lz: -84, radius: 13.5, height: 18.0, phase: 5.5 },
] as const;

/** Summary: World coordinates where the two new dragons spawn inside the Dragon Realm. */
export const DRAGON_REALM_GUARDIAN_SPAWNS = {
  skeletonDragon: {
    x: DRAGON_REALM_ORIGIN.x + DRAGON_REALM_WEST_DAIS.lx,
    y: DRAGON_REALM_ORIGIN.y + DRAGON_REALM_WEST_DAIS.topLy,
    z: DRAGON_REALM_ORIGIN.z + DRAGON_REALM_WEST_DAIS.lz,
    yaw: Math.PI * 0.42,
    patrolRadius: 16.0,
    level: 16,
  },
  hydraDragon: {
    x: DRAGON_REALM_ORIGIN.x + DRAGON_REALM_EAST_DAIS.lx,
    y: DRAGON_REALM_ORIGIN.y + DRAGON_REALM_EAST_DAIS.topLy,
    z: DRAGON_REALM_ORIGIN.z + DRAGON_REALM_EAST_DAIS.lz,
    yaw: -Math.PI * 0.42,
    patrolRadius: 16.0,
    level: 18,
  },
} as const;

/** Summary: Cooldown in seconds before a player can automatically re-trigger portal traversal. */
export const DRAGON_PORTAL_TELEPORT_COOLDOWN_SEC = 2.4;
// #endregion
