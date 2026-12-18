// ============================================================================
// MODULE: World / Domain / Landmarks / Registry Facade
// DESIGN: Facade pattern aggregating domain landmark and spatial coordinate submodules (SRP, DIP)
// SUMMARY: Exposes all world landmarks, interactive doors, climbable ladders,
//          solid collision boxes, and leveled terraces from focused submodules.
// ============================================================================

// ======================== CORE & NATURAL LANDMARKS ======================== \\
// #region Core & Natural Landmarks
export {
  WATER_LEVEL,
  PLAYER_EYE_HEIGHT,
  PLAYABLE_RADIUS,
  VIEW_DISTANCE,
  SNOW_LINE_ALTITUDE,
  WORLD_SPAWN,
  WATERFALL_CLIFF_POS,
  WATERFALL_POOL_POS,
  BIRCH_GROVE_CENTER,
  MAGIC_STONE_CIRCLE_POS,
  WALKABLE_MOUNTAINS,
  SMALL_MEADOW_HILLS,
  BEAR_MOUNTAIN_CAVES,
  SOUTHERN_RIVER_WAYPOINTS,
  SOUTHERN_RIVER_SWAMP_BRANCH_WAYPOINTS,
  SOUTHERN_PASS_VALLEY_POS,
  SOUTHERN_DRAGON_RUINS_POS,
  DESERT_DRAGON_PASS_POS,
  SOUTHERN_RIVER_BRIDGE_POS,
  CROCODILE_RIVER_BEND_POS,
  MURKY_SWAMP_BIOME_POS,
  VOLCANO_SANCTUM_POS,
  NORDIC_FROST_SHRINE_POS,
  DESERT_PYRAMID_SANCTUARY_POS,
  SMUGGLER_ISLAND_POS,
  RUINED_ATLANTIS_POS,
  ATLANTIS_DEAD_KING_STATUE_POS,
  SAILABLE_SHIP_INITIAL_POS,
  FLOATING_ISLAND_STAIR_POS,
  FLOATING_WATERFALL_STEP_ISLANDS,
  SKY_WIND_GEYSERS,
  type IFloatingWaterfallStepIsland,
  type ISkyWindGeyser,
  southernRiverBridgeHeightAt,
  floatingBloomingIslandHeightAt,
  desertPyramidHeightAt,
  isWithinViewDistance,
} from './landmarks/coreLandmarks';
// #endregion

// ======================== SKYBOUND ISLES ARCHIPELAGO ======================== \
// #region Skybound Isles
export {
  SKY_HARBOR,
  STORM_ISLAND,
  SKYBOUND_ISLANDS,
  SKY_BRIDGES,
  SKYBOUND_REGION,
  WINDSPIRE,
  getSkyIsland,
  isInsideSkyboundRegion,
  type ISkyIsland,
  type ISkyBridge,
  type SkyLayer,
} from './landmarks/skyboundIsles/skyboundLayout';
export {
  SKY_CLOUDS,
  SKY_ROUTES,
  SKY_REST_PLATFORMS,
  SKY_CLOUD_MAZE,
  type ISkyRestPlatform,
} from './landmarks/skyboundIsles/skyCloudRoutes';
export {
  SKY_CLOUD_KIND_CONFIG,
  DEFAULT_BOUNCE_VY,
  STORM_GUST_SPEED_MPS,
  getSkyCloudRuntimes,
  resetSkyClouds,
  stepSkyClouds,
  skyCloudSurfaceAt,
  isCloudSolid,
  type SkyCloudKind,
  type SkyCloudState,
  type ISkyCloudDef,
  type ISkyCloudRuntime,
} from './landmarks/skyboundIsles/skyCloudSystem';
export {
  SKY_WIND_CURRENTS,
  sampleSkyWindAt,
  applySkyWind,
  isWindCurrentActive,
  SKY_WIND_FLOWERS,
  stepSkyWindFlowers,
  getWindFlowerOpenness,
  resetSkyWindFlowers,
  type ISkyWindFlower,
  type ISkyWindCurrent,
  type IWindSample,
  type SkyWindMode,
} from './landmarks/skyboundIsles/skyWindSystem';
export {
  ARRIVAL_PLAZA,
  ARRIVAL_GATE,
  PLAZA_PILLARS,
  PLAZA_BENCHES,
  PLAZA_LANTERNS,
  SKY_BALCONIES,
  BALCONY_TELESCOPE_SPOTS,
  WINDSPIRE_STAIR,
  WINDSPIRE_BALCONY,
  WINDSPIRE_TOP_LANDING,
  WINDSPIRE_SUMMIT,
  WIND_CORE_SOCKETS,
  SKY_GARDEN_AREA,
  GARDEN_CANOPY_PERCH,
  SKY_BOUNCE_PADS,
  GARDEN_TREES,
  GARDEN_PONDS,
  SKY_DOCK_PIER,
  MOORED_AIRSHIP_DECK,
  AIRSHIP_GANGPLANK,
  DOCK_CRATES,
  DOCK_CRANE,
  SKY_HARBOR_SOLID_BOXES,
  windspireStairHeightsAt,
  type ISkyDeckRect,
  type ISkySolidBox,
  type ISkyBouncePad,
} from './landmarks/skyboundIsles/skyHarborLayout';
export {
  OBSERVATORY_TOWER,
  OBSERVATORY_CHAMBER,
  OBSERVATORY_CHEST_SPOT,
  OBSERVATORY_CHAMBER_GATE,
  OBSERVATORY_STAR_MAP,
  OBSERVATORY_BALCONY,
  OBSERVATORY_BALCONY_RAMP,
  OBSERVATORY_DIAL,
  OBSERVATORY_LEVERS,
  OBSERVATORY_GIANT_TELESCOPE,
  OBSERVATORY_TELESCOPE_PLATFORM,
  OBSERVATORY_TELESCOPE_STAIR,
  OBSERVATORY_SOLID_BOXES,
} from './landmarks/skyboundIsles/observatoryLayout';
export {
  CRYSTAL_ISLETS,
  CRYSTAL_STEPPING_ROCKS,
  GIANT_CRYSTAL,
  RESONANCE_CLUE_PILLAR,
  CRYSTAL_PASSAGE_RAMP,
  CRYSTAL_GROTTO,
  CRYSTAL_PASSAGE_GATE,
  RESONANCE_CRYSTALS,
  RESONANCE_ORDER,
  CRYSTAL_DEPOSITS,
  CRYSTAL_CLUSTERS,
  CRYSTAL_SOLID_BOXES,
  type ICrystalDisc,
  type ICrystalCluster,
  type ICrystalDepositDef,
} from './landmarks/skyboundIsles/crystalIslesLayout';
export {
  CRYSTAL_CHIPS_TO_MINE,
  CRYSTAL_REGROW_SEC,
  MINING_TOOL_IDS,
  getCrystalDeposits,
  resetCrystalDeposits,
  stepCrystalDeposits,
  strikeCrystalDeposit,
  type ICrystalDepositRuntime,
  type ICrystalStrikeResult,
} from './landmarks/skyboundIsles/skyCrystalMining';
export {
  STORM_FRUIT_BUSHES,
  STORM_FRUIT_REGROW_SEC,
  exportStormFruitState,
  getStormFruitRegrowSec,
  importStormFruitState,
  isStormFruitReady,
  findHarvestableStormFruitBush,
  harvestStormFruitBush,
  resetStormFruit,
  stepStormFruitRegrowth,
  type IStormFruitBushState,
} from './landmarks/skyboundIsles/skyStormFruit';
export {
  SKY_PICKUPS,
  SKY_PICKUP_HOVER_M,
  collectSkyPickupsAt,
  isSkyPickupCollected,
  resetSkyPickups,
  exportSkyPickupState,
  importSkyPickupState,
  type ISkyPickupDef,
} from './landmarks/skyboundIsles/skyPickups';
export {
  RUINS_TEMPLE,
  RUINS_TEMPLE_DOOR,
  RUINS_CHEST_SPOT,
  RUINS_PORTICO_COLUMNS,
  RUINS_CLUE_WALL,
  RUINS_STAIR_LANDING,
  RUINS_BROKEN_STAIR,
  RUINS_COLUMN_TOP,
  RUINS_SEALED_ROOM,
  RUINS_SEALED_CRACK,
  RUINS_BROKEN_BRIDGE,
  RUINS_STATUES,
  RUINS_RUNES,
  RUINS_SOLID_BOXES,
  type IRuinsPlatform,
} from './landmarks/skyboundIsles/ancientRuinsLayout';
export {
  WIND_CORES,
  WIND_CORE_UNLOCKS,
  WIND_CORE_SOLID_BOXES,
  type IWindCoreDef,
} from './landmarks/skyboundIsles/windCoresLayout';
export {
  SKY_MECHANISMS,
  OBSERVATORY_RING_STEPS,
  OBSERVATORY_RING_SOLUTION,
  RUINS_RUNE_COUNT,
  createSkyPuzzleState,
  getSkyPuzzleState,
  resetSkyPuzzles,
  exportSkyPuzzleState,
  importSkyPuzzleState,
  isSkyPuzzleSolved,
  getActiveWindCoreCount,
  isWindCoreActive,
  findNearestSkyMechanism,
  activateSkyMechanism,
  closedSkyGates,
  skyGatesWithState,
  type SkyPuzzleId,
  type SkyMechanismGroup,
  type ISkyPuzzleState,
  type ISkyMechanism,
  type ISkyActivationResult,
} from './landmarks/skyboundIsles/skyPuzzles';
export {
  SKY_TELESCOPES,
  TELESCOPE_MIN_FOV_DEG,
  TELESCOPE_MAX_FOV_DEG,
  getSkyTelescope,
  findNearestSkyTelescope,
  telescopeViewFor,
  aimedTelescopeLookPoint,
  syncTelescopeRuntimeAim,
  getTelescopeRuntimeAim,
  shouldExitTelescopeView,
  type ISkyTelescope,
  type ITelescopeView,
} from './landmarks/skyboundIsles/skyTelescopes';
export {
  GARDEN_LAKE,
  GARDEN_STREAM,
  GARDEN_WATERFALL_LIP,
  GARDEN_WATERFALL,
  GARDEN_CAVE_FLOOR,
  GARDEN_CAVE_LEDGE,
  GARDEN_CAVE_RAMP,
  GARDEN_CAVE_CHEST_SPOT,
  SKY_TREE,
  SKY_TREE_HOLLOW_ENTRANCE,
  SKY_TREE_HOLLOW_PADS,
  SKY_TREE_HOLLOW_CHEST_SPOT,
  SKY_TREE_ROOT_LANDING,
  SKY_TREE_ROOT_CLIMB_START,
  SKY_TREE_ROOT_CLIMB_RAMPS,
  GARDEN_BOUNCE_PADS,
  SKY_TREE_BRANCH_LOW,
  SKY_TREE_BRANCH_HIGH,
  SKY_TREE_CROWN,
  SKY_TREE_BRANCHES,
  GARDEN_WIND_FLOWER_SPOT,
  GARDEN_ROOT_RAMP,
  GARDEN_ROOT_NOOK,
  GARDEN_SOLID_BOXES,
  type IGardenPlatform,
} from './landmarks/skyboundIsles/floatingGardenLayout';
export {
  SKYBOUND_BOUNCE_PADS,
  SKYBOUND_SOLID_BOXES,
  skyBouncePadAt,
  skyboundSurfaceAt,
  createSkyFallTracker,
  updateSkyFallRecovery,
  type ISkyFallTracker,
  type ISkySurfaceHit,
} from './landmarks/skyboundIsles/skyboundSurface';
// #endregion

// ======================== SETTLEMENTS & FARMS ======================== \\
// #region Settlements & Farms
export {
  HUNTER_LODGE_POS,
  RIVERSIDE_WINDMILLS,
  SAKURA_SANCTUARY_POS,
  SAKURA_SANCTUARY_YAW,
  LAKESIDE_TEA_PAVILION_POS,
  VALLEY_FARMS,
  RIDEABLE_HORSES,
} from './landmarks/settlementLandmarks';
// #endregion

// ======================== HIGHLAND BRIDGE & WATCHTOWERS ======================== \\
// #region Highland Bridge & Watchtowers
export {
  HILL_BRIDGE_YAW,
  HILL_BRIDGE_COS,
  HILL_BRIDGE_SIN,
  HILL_WATCHTOWERS,
  ROPE_BRIDGE_DEF,
  ropeBridgePointInfoAt,
} from './landmarks/highlandBridgeLandmarks';
// #endregion

// ======================== DWARVEN KINGDOM ======================== \\
// #region Dwarven Kingdom
export {
  SOUTHERN_MINE_POS,
  DWARVEN_GUARDIAN_STATUES,
  DWARVEN_STONE_HOUSES,
} from './landmarks/dwarvenLandmarks';
// #endregion

// ======================== OASIS & HARBOR ======================== \\
// #region Oasis & Harbor
export {
  SOUTHWEST_OASIS_POS,
  SOUTHEAST_HARBOR_POS,
  MARKET_STALL_LOCATIONS,
  findNearestMarketStall,
  getMarketStallCatalogItems,
} from './landmarks/oasisAndHarborLandmarks';
// #endregion

// ======================== CHINESE FORTRESS ======================== \\
// #region Chinese Fortress
export {
  FORTRESS_Z_OFFSET,
  FORTRESS_Y_OFFSET,
  CHINESE_FORTRESS_POS,
  CORNER_WATCHTOWERS,
  ARCHERY_TARGETS,
  HOT_SPRING_ARCHERY_TARGETS,
  ARCHERY_TARGET_DIMENSIONS,
  isChineseFortressWalkableZone,
  chineseFortressStairHeightAt,
} from './landmarks/fortressLandmarks';
// #endregion

// ======================== INTERACTIONS LADDERS AND DOORS ======================== \\
// #region Interactions
export {
  getLadderById,
  findWatchtowerLadderAt,
  isOnWatchtowerLadder,
  findLookedAtWatchtowerLadder,
  FORTRESS_DOORS,
  findNearestFortressDoor,
  WORLD_BEDS,
  findNearestBed,
  type IWorldBedDef,
  SURVIVAL_CABIN_SPAWN,
  WORLD_CHESTS,
  findNearestWorldChest,
  computeInteractableGazeScore,
  resolveBestLookedAtInteraction,
  WORLD_TRAP_WORKBENCHES,
  findNearestTrapWorkbench,
  type ITrapWorkbench,
} from './landmarks/interactionLandmarks';
// #endregion

// ======================== COLLISION & TERRACES ======================== \\
// #region Collision & Terraces
export {
  SOLID_BUILDING_BOXES,
  FLAT_BUILDING_TERRACES,
  CLEAR_ZONES,
  COLLIDABLE_WORLD_ENTITY_REGISTRY,
  validateWorldEntityColliders,
  getObstacleColliderMetrics,
  getHillWatchtowerLocalWalls,
} from './landmarks/collisionAndTerraces';
export {
  getSolidBuildingWorldAABB,
  pointInsideSolidBuildingBox,
  resolveHorizontalBoxCollision,
  getNearbySolidBuildingBoxes,
  getEffectiveSolidBuildingBoxes,
  invalidateSolidBoxSpatialIndex,
} from './collisionWorld';
// #endregion

// ======================== SACRED CLOUD MOUNTAIN ======================== \\
// #region Sacred Cloud Mountain
export {
  SACRED_CLOUD_MOUNTAIN_POS,
  CHINESE_BAGUA_PLATFORM_POS,
  SACRED_MOUNTAIN_APPROACH_WAYPOINTS,
  SACRED_MOUNTAIN_CAIRN_MARKERS,
  FORTRESS_TO_HOTSPRING_WAYPOINTS,
  FORTRESS_TO_HOTSPRING_CAIRN_MARKERS,
  SACRED_MOUNTAIN_SPIRAL_SEGMENTS,
  SACRED_LOTUS_STEPPING_STONES,
  SACRED_CLOUD_MOUNTAIN_SOLID_BOXES,
  sacredMountainHullRadiusAtY,
  sacredMountainBaseConeHeightAtR,
  sacredMountainTerrainHeightAt,
  isInsideSacredCloudMountainNoSnowZone,
  isInsideSacredCloudMountainZone,
  sacredMountainApproachDistanceAt,
  fortressToHotSpringDistanceAt,
  sampleSacredSpiralAtS,
  teardropPoolSignedDist,
  chineseBaguaPlatformWalkableHeightAt,
  sacredCloudMountainWalkableHeightAt,
  sacredCloudMountainWaterSurfaceAt,
  evaluateSkyDragonPatrol,
  type IApproachWaypoint,
  type ISacredMountainCairnMarker,
  type TSacredSpiralSegmentKind,
  type ISacredSpiralSegment,
  type ILotusSteppingStoneDef,
  type TSkyDragonPatrolPhase,
  type ISkyDragonPatrolSample,
} from './landmarks/sacredCloudMountainLandmarks';
// #endregion

// ======================== DRAGON MIRROR SHRINE & REALM ======================== \\
// #region Dragon Mirror Shrine & Realm
export {
  DRAGON_PORTAL_SHRINE_POS,
  DRAGON_SHRINE_BRIDGES,
  type IDragonShrineBridgeDef,
  type IDragonShrinePassHouseDef,
  type IDragonShrineCraterLadderDef,
  DRAGON_SHRINE_CIRCUMFERENTIAL_PASS,
  DRAGON_SHRINE_CRATER_ICE_FORMATIONS,
  DRAGON_SHRINE_CRATER_LADDERS,
  DRAGON_SHRINE_KOI_BAYS,
  DRAGON_SHRINE_PASS_HOUSES,
  DRAGON_SHRINE_PASS_LANTERNS,
  DRAGON_SHRINE_WATERFALL_ANGLES,
  DRAGON_SURFACE_RETURN_POS,
  DRAGON_REALM_ORIGIN,
  DRAGON_REALM_BOUNDS,
  DRAGON_REALM_ARRIVAL_DAIS,
  DRAGON_REALM_SPAWN_POS,
  DRAGON_REALM_RETURN_GATE,
  DRAGON_REALM_CAUSEWAY,
  DRAGON_REALM_PLAZA,
  DRAGON_REALM_WEST_DAIS,
  DRAGON_REALM_SKELETON_TERRITORY,
  DRAGON_REALM_EAST_BRIDGE,
  DRAGON_REALM_EAST_DAIS,
  DRAGON_REALM_HYDRA_TERRITORY,
  DRAGON_REALM_NORTH_THRONE,
  DRAGON_REALM_SCORCHED_ZONES,
  DRAGON_REALM_LAVA_VENTS,
  DRAGON_REALM_FLOATING_ISLANDS,
  DRAGON_REALM_GUARDIAN_SPAWNS,
  DRAGON_PORTAL_TELEPORT_COOLDOWN_SEC,
} from './landmarks/dragonRealm/dragonRealmLayout';
export {
  type DragonPortalDebugOverride,
  getDragonPortalDebugOverride,
  setDragonPortalDebugOverride,
  resetDragonPortalDebugOverride,
  isGreenDragonDefeated,
  isSurfaceDragonPortalActive,
  toggleDragonPortalDebug,
  toSurfaceShrineLocal,
  surfaceDragonShrineTerrainHeightAt,
  dragonShrineCraterWaterSurfaceAt,
  isInsideDragonRealm,
  dragonRealmTerrainHeightAt,
  dragonRealmWalkableHeightAt,
  surfaceDragonShrineHeightAt,
  clampInsideDragonRealmBounds,
  getSurfaceDragonMirrorPortalWorldPos,
  getRealmReturnMirrorPortalWorldPos,
  isPlayerNearSurfaceDragonPortal,
  isPlayerInsideSurfacePortalThreshold,
  isPlayerNearRealmReturnPortal,
  isPlayerInsideRealmReturnThreshold,
  DRAGON_REALM_COLLIDER_BOXES,
} from './landmarks/dragonRealm/dragonRealmWorld';
// #endregion

// ======================== AETHERWATCH CITADEL ======================== \\
// #region Aetherwatch Citadel
export {
  ASTRAL_CITADEL_POS,
  HOTSPRING_TO_CITADEL_WAYPOINTS,
  ASTRAL_TRAIL_CAIRNS,
  ASTRAL_CITADEL_DOORS,
  ASTRAL_CITADEL_LADDER,
  ASTRAL_CITADEL_DIALS,
  ASTRAL_SUMMIT_TELESCOPE,
  ASTRAL_CITADEL_BEDS,
  ASTRAL_CITADEL_CHESTS,
  ASTRAL_ARCHERY_TARGETS,
  ASTRAL_CITADEL_STATUES,
  ASTRAL_GARDEN_TREES,
  ASTRAL_LANTERN_PYLONS,
  type IAstralDialDef,
  type IAstralStatueSpot,
} from './landmarks/astralCitadel/astralCitadelLayout';
export {
  ASTRAL_CITADEL_SOLID_BOXES,
  ASTRAL_VAULT_GATE_BOX,
} from './landmarks/astralCitadel/astralCitadelColliders';
export {
  ASTRAL_DIAL_STEPS,
  ASTRAL_DIAL_SOLUTION,
  createInitialAstralPuzzleState,
  getAstralCitadelPuzzleState,
  resetAstralCitadelPuzzles,
  isAstralVaultUnlocked,
  exportAstralCitadelPuzzleState,
  importAstralCitadelPuzzleState,
  findNearestAstralDial,
  activateAstralDial,
  closedAstralVaultGates,
  type IAstralCitadelPuzzleState,
  type IAstralDialActivationResult,
} from './landmarks/astralCitadel/astralCitadelPuzzles';
export {
  hotspringToCitadelTrailInfoAt,
  astralCitadelBridgeHeightAt,
  astralCitadelTerrainHeightAt,
  astralCitadelWaterSurfaceAt,
  astralCitadelWalkableHeightAt,
  astralCitadelRoofHeightAt,
  astralCitadelMinimapColorAt,
} from './landmarks/astralCitadel/astralCitadelSurface';
// #endregion

// ======================== AURELIAN SEA-ABBEY & NYMPHAEUM ======================== \\
// #region Aurelian Sea-Abbey
export {
  AURELIAN_ABBEY_POS,
  HILL_TO_ABBEY_WAYPOINTS,
  ABBEY_TRAIL_CAIRNS,
  AURELIAN_ABBEY_DOORS,
  AURELIAN_ABBEY_LADDER,
  AURELIAN_ABBEY_CARILLONS,
  ABBEY_SUMMIT_TELESCOPE,
  AURELIAN_ABBEY_BEDS,
  AURELIAN_ABBEY_CHESTS,
  ABBEY_ARCHERY_TARGETS,
  AURELIAN_ABBEY_STATUES,
  ABBEY_GARDEN_TREES,
  ABBEY_LANTERN_PYLONS,
  type IAbbeyCarillonDef,
  type IAbbeyStatueSpot,
} from './landmarks/aurelianAbbey/aurelianAbbeyLayout';
export {
  AURELIAN_ABBEY_SOLID_BOXES,
  ABBEY_VAULT_GATE_BOX,
} from './landmarks/aurelianAbbey/aurelianAbbeyColliders';
export {
  ABBEY_CARILLON_NOTES,
  ABBEY_CARILLON_SOLUTION,
  createInitialAbbeyPuzzleState,
  getAbbeySanctumPuzzleState,
  resetAbbeySanctumPuzzles,
  isAbbeyVaultUnlocked,
  exportAbbeySanctumPuzzleState,
  importAbbeySanctumPuzzleState,
  findNearestAbbeyCarillon,
  activateAbbeyCarillon,
  closedAbbeyVaultGates,
  type IAbbeySanctumPuzzleState,
  type IAbbeyCarillonActivationResult,
} from './landmarks/aurelianAbbey/aurelianAbbeyPuzzles';
export {
  hillToAbbeyTrailInfoAt,
  aurelianAbbeyBridgeHeightAt,
  aurelianAbbeyTerrainHeightAt,
  aurelianAbbeyWaterSurfaceAt,
  aurelianAbbeyWalkableHeightAt,
  aurelianAbbeyRoofHeightAt,
  isInsideAurelianAbbeyNoSnowZone,
  aurelianAbbeyMinimapColorAt,
} from './landmarks/aurelianAbbey/aurelianAbbeySurface';
// #endregion

// ======================== DEEP-SEA ATLANTIS ======================== \\
// #region Deep-Sea Atlantis
export {
  ATLANTIS_THRONE_DAIS,
  ATLANTIS_POSEIDON_STATUE_POS,
  ATLANTIS_NORTH_CITADEL_POS,
  ATLANTIS_PALACE_DISTRICTS,
  ATLANTIS_REEF_PEAKS,
  ATLANTIS_CHESTS,
} from './landmarks/atlantis/atlantisLayout';
export {
  ATLANTIS_SOLID_BOXES,
} from './landmarks/atlantis/atlantisColliders';
export {
  isInsideAtlantisBasin,
  atlantisDomeCeilingYAt,
  isInsideAtlantisDryDome,
  isInsideAtlantisSubmergedZone,
  atlantisTerrainHeightAt,
  atlantisWaterSurfaceAt,
  atlantisWalkableHeightAt,
  atlantisMinimapColorAt,
} from './landmarks/atlantis/atlantisSurface';
export {
  isAtlantisBossDefeated,
  setAtlantisBossDefeated,
} from './landmarks/atlantis/atlantisProgress';
// #endregion

// ======================== QASR AL-MIRAJ — HANGING WATER-PALACE & TREASURY ======================== \\
// #region Qasr Al-Miraj
export {
  QASR_MIRAJ_POS,
  MIRAJ_APPROACH_WAYPOINTS,
  MIRAJ_HEADLAND_WAYPOINTS,
  MIRAJ_TRAIL_CAIRNS,
  QASR_MIRAJ_DOORS,
  QASR_MIRAJ_LADDER,
  QASR_MIRAJ_ASTROLABES,
  MIRAJ_SUMMIT_TELESCOPE,
  QASR_MIRAJ_BEDS,
  QASR_MIRAJ_CHESTS,
  MIRAJ_ARCHERY_TARGETS,
  QASR_MIRAJ_STATUES,
  MIRAJ_GARDEN_TREES,
  MIRAJ_LANTERN_PYLONS,
  type IMirajAstrolabeDef,
  type IMirajStatueSpot,
} from './landmarks/qasrMiraj/qasrMirajLayout';
export {
  QASR_MIRAJ_SOLID_BOXES,
  MIRAJ_VAULT_GATE_BOX,
} from './landmarks/qasrMiraj/qasrMirajColliders';
export {
  MIRAJ_ASTROLABE_NOTCHES,
  MIRAJ_ASTROLABE_SOLUTION,
  createInitialMirajPuzzleState,
  getMirajSanctumPuzzleState,
  resetMirajSanctumPuzzles,
  isMirajVaultUnlocked,
  exportMirajSanctumPuzzleState,
  importMirajSanctumPuzzleState,
  findNearestMirajAstrolabe,
  activateMirajAstrolabe,
  closedMirajVaultGates,
  type IMirajSanctumPuzzleState,
  type IMirajAstrolabeActivationResult,
} from './landmarks/qasrMiraj/qasrMirajPuzzles';
export {
  mirajTrailInfoAt,
  mirajEstuaryBridgeHeightAt,
  mirajCausewayHeightAt,
  qasrMirajTerrainHeightAt,
  qasrMirajWaterSurfaceAt,
  qasrMirajWalkableHeightAt,
  qasrMirajRoofHeightAt,
  qasrMirajMinimapColorAt,
} from './landmarks/qasrMiraj/qasrMirajSurface';
// #endregion

// ======================== HRAFNSGORGE — OBSIDIAN BASALT SANCTUARY & STAVE HALL ======================== \\
// #region Hrafnsgorge
export {
  HRAFNSGORGE_POS,
  HRAFNSGORGE_APPROACH_WAYPOINTS,
  HRAFNSGORGE_TRAIL_CAIRNS,
  HRAFNSGORGE_DOORS,
  HRAFNSGORGE_LADDER,
  HRAFNSGORGE_RUNESTONES,
  HRAFNSGORGE_SUMMIT_TELESCOPE,
  HRAFNSGORGE_BEDS,
  HRAFNSGORGE_CHESTS,
  HRAFNSGORGE_ARCHERY_TARGETS,
  HRAFNSGORGE_STATUES,
  HRAFNSGORGE_TREES,
  HRAFNSGORGE_BRAZIER_PYLONS,
  type IHrafnRunestoneDef,
  type IHrafnStatueSpot,
} from './landmarks/hrafnsgorge/hrafnsgorgeLayout';
export {
  HRAFNSGORGE_SOLID_BOXES,
  HRAFN_VAULT_GATE_BOX,
} from './landmarks/hrafnsgorge/hrafnsgorgeColliders';
export {
  HRAFN_RUNESTONE_NOTCHES,
  HRAFN_RUNESTONE_SOLUTION,
  createInitialHrafnPuzzleState,
  getHrafnSanctumPuzzleState,
  resetHrafnSanctumPuzzles,
  isHrafnVaultUnlocked,
  exportHrafnSanctumPuzzleState,
  importHrafnSanctumPuzzleState,
  findNearestHrafnRunestone,
  activateHrafnRunestone,
  closedHrafnVaultGates,
  type IHrafnSanctumPuzzleState,
  type IHrafnRunestoneActivationResult,
} from './landmarks/hrafnsgorge/hrafnsgorgePuzzles';
export {
  hrafnsgorgeTrailInfoAt,
  hrafnsgorgeBridgeHeightAt,
  hrafnsgorgeTerrainHeightAt,
  hrafnsgorgeWaterSurfaceAt,
  hrafnsgorgeWalkableHeightAt,
  hrafnsgorgeRoofHeightAt,
  isInsideHrafnsgorgeNoSnowZone,
  hrafnsgorgeMinimapColorAt,
} from './landmarks/hrafnsgorge/hrafnsgorgeSurface';
// #endregion

// ======================== SURYAVANA — CRIMSON SUN-STEPWELL & SAMRAT OBSERVATORY ======================== \\
// #region Suryavana
export {
  SURYAVANA_POS,
  SURYAVANA_APPROACH_WAYPOINTS,
  SURYAVANA_TRAIL_CAIRNS,
  SURYAVANA_DOORS,
  SURYAVANA_LADDER,
  SURYAVANA_ASTROLABES,
  SURYAVANA_SUMMIT_TELESCOPE,
  SURYAVANA_BEDS,
  SURYAVANA_CHESTS,
  SURYAVANA_ARCHERY_TARGETS,
  SURYAVANA_STATUES,
  SURYAVANA_TREES,
  SURYAVANA_LANTERN_PYLONS,
  type ISuryavanaAstrolabeDef,
  type ISuryavanaStatueSpot,
} from './landmarks/suryavana/suryavanaLayout';
export {
  SURYAVANA_SOLID_BOXES,
  SURYAVANA_VAULT_GATE_BOX,
} from './landmarks/suryavana/suryavanaColliders';
export {
  SURYAVANA_ASTROLABE_NOTCHES,
  SURYAVANA_ASTROLABE_SOLUTION,
  createInitialSuryavanaPuzzleState,
  getSuryavanaSanctumPuzzleState,
  resetSuryavanaSanctumPuzzles,
  isSuryavanaVaultUnlocked,
  exportSuryavanaSanctumPuzzleState,
  importSuryavanaSanctumPuzzleState,
  findNearestSuryavanaAstrolabe,
  activateSuryavanaAstrolabe,
  closedSuryavanaVaultGates,
  type ISuryavanaPuzzleState,
  type ISuryavanaAstrolabeActivationResult,
} from './landmarks/suryavana/suryavanaPuzzles';
export {
  suryavanaTrailInfoAt,
  suryavanaAscentRampHeightAt,
  suryavanaSundialRampHeightAt,
  suryavanaTerrainHeightAt,
  suryavanaWaterSurfaceAt,
  suryavanaWalkableHeightAt,
  suryavanaRoofHeightAt,
  suryavanaMinimapColorAt,
} from './landmarks/suryavana/suryavanaSurface';
// #endregion

// ======================== SELA-PETRA — ROSE-SIQ CANYON & AL-KHAZNEH TREASURY ======================== \\
// #region Sela-Petra
export {
  SELA_PETRA_POS,
  SELA_SIQ_SEGMENTS,
  SELA_APPROACH_WAYPOINTS,
  SELA_TRAIL_CAIRNS,
  SELA_PETRA_DOORS,
  SELA_PETRA_LADDER,
  SELA_CONDUIT_SEALS,
  SELA_SUMMIT_TELESCOPE,
  SELA_PETRA_BEDS,
  SELA_PETRA_CHESTS,
  SELA_ARCHERY_TARGETS,
  SELA_PETRA_STATUES,
  SELA_PETRA_TREES,
  SELA_LANTERN_PYLONS,
  type ISelaSiqSegment,
  type ISelaConduitSealDef,
  type ISelaStatueSpot,
} from './landmarks/selaPetra/selaPetraLayout';
export {
  SELA_PETRA_SOLID_BOXES,
  SELA_VAULT_GATE_BOX,
} from './landmarks/selaPetra/selaPetraColliders';
export {
  SELA_SEAL_NOTCHES,
  SELA_SEAL_SOLUTION,
  createInitialSelaPetraPuzzleState,
  getSelaPetraSanctumPuzzleState,
  resetSelaPetraSanctumPuzzles,
  isSelaVaultUnlocked,
  exportSelaPetraSanctumPuzzleState,
  importSelaPetraSanctumPuzzleState,
  findNearestSelaConduitSeal,
  activateSelaConduitSeal,
  closedSelaVaultGates,
  type ISelaPetraPuzzleState,
  type ISelaSealActivationResult,
} from './landmarks/selaPetra/selaPetraPuzzles';
export {
  selaPetraTrailInfoAt,
  selaSiqCorridorDistAt,
  selaPetraTerrainHeightAt,
  selaPetraWaterSurfaceAt,
  selaPetraWalkableHeightAt,
  selaPetraRoofHeightAt,
  isInsideSelaPetraNoSnowZone,
  selaPetraMinimapColorAt,
} from './landmarks/selaPetra/selaPetraSurface';
// #endregion

// ======================== GRAND DESERT PYRAMID & CARAVAN BAZAAR ======================== \\
// #region Grand Desert Pyramid
export {
  DESERT_PYRAMID_MERCHANT_STALLS,
  DESERT_PYRAMID_BEDS,
  DESERT_PYRAMID_CHESTS,
  DESERT_PYRAMID_PALMS,
  type IPyramidBazaarStallDef,
} from './landmarks/desertPyramid/desertPyramidLayout';
export { DESERT_PYRAMID_SOLID_BOXES } from './landmarks/desertPyramid/desertPyramidColliders';
export {
  isInsideDesertPyramidInterior,
  isInsideDesertPyramidCompound,
  desertPyramidGalleryRampHeightAt,
  desertPyramidBridgeHeightAt,
  desertPyramidTerrainHeightAt,
  desertPyramidWaterSurfaceAt,
  desertPyramidCeilingAt,
  desertPyramidWalkableHeightAt,
  desertPyramidMinimapColorAt,
  type DesertPyramidWalkSurface,
} from './landmarks/desertPyramid/desertPyramidSurface';
// #endregion

// ======================== KUKULKAN-ANGKOR JUNGLE TEMPLE CITADEL ======================== \\
// #region Kukulkan-Angkor Jungle Temple Citadel
export {
  KUKULKAN_TEMPLE_POS,
  KUKULKAN_APPROACH_WAYPOINTS,
  KUKULKAN_MERCHANT_STALLS,
  KUKULKAN_BEDS,
  KUKULKAN_CHESTS,
  KUKULKAN_JUNGLE_PALMS,
  type IKukulkanWaypoint,
  type IKukulkanBazaarStallDef,
} from './landmarks/kukulkanTemple/kukulkanLayout';
export { KUKULKAN_TEMPLE_SOLID_BOXES } from './landmarks/kukulkanTemple/kukulkanColliders';
export {
  kukulkanJungleFactorAt,
  kukulkanTrailInfoAt,
  isInsideKukulkanCompound,
  isInsideKukulkanInnerSanctum,
  kukulkanTerrainHeightAt,
  kukulkanWaterSurfaceAt,
  kukulkanCeilingAt,
  kukulkanWalkableHeightAt,
  kukulkanHeightAt,
  kukulkanMinimapColorAt,
  type KukulkanWalkSurface,
} from './landmarks/kukulkanTemple/kukulkanSurface';
// #endregion



