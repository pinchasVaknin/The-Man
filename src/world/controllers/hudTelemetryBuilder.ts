// ============================================================================
// MODULE: World / Controllers / HUD Telemetry Builder
// DESIGN: Pure mapping from world state to the HUD telemetry contract (SRP)
// SUMMARY: Builds the ITelemetrySnapshot the React HUD renders: player vitals, nearby
//          interactables (door, ladder, horse, market, bed, dead animal), time of day,
//          weather and inventory. Reads world queries only; mutates nothing.
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import type { ITelemetrySnapshot } from '../domain/gameShellTypes';
import type {
  IPlayerState,
  IRideableHorseState,
  IWeatherStateSnapshot,
  SeasonType,
} from '../domain/worldTypes';
import {
  findLookedAtWatchtowerLadder,
  findNearestFallenTree,
  findNearestMarketStall,
  findNearestWorldChest,
  getChestContents,
  getMerchantStallStock,
  getTreeDisplayName,
  resolveBestLookedAtInteraction,
  walkableHeightValueAt,
} from '../terrainMath';
import { WATER_LEVEL } from '../domain/landmarksRegistry';
import {
  getDragonPortalDebugOverride,
  isInsideDragonRealm,
  isPlayerNearRealmReturnPortal,
  isPlayerNearSurfaceDragonPortal,
  isSurfaceDragonPortalActive,
} from '../domain/landmarks/dragonRealm/dragonRealmWorld';
import { getSkyTelescope } from '../domain/landmarks/skyboundIsles/skyTelescopes';
import { getActiveWindCoreCount } from '../domain/landmarks/skyboundIsles/skyPuzzles';
import { WIND_CORES } from '../domain/landmarks/skyboundIsles/windCoresLayout';
import { findHarvestableStormFruitBush } from '../domain/landmarksRegistry';
import { findReadableSkyJournal, getOpenSkyJournal } from '../domain/landmarks/skyboundIsles/skyJournal';
import { isInsideSkyboundRegion } from '../domain/landmarks/skyboundIsles/skyboundLayout';
import { t } from '../../locales';
import { findNearestRideableHorse } from '../systems/playerPhysicsSystem';
import {
  findNearestDeadLootableAnimal,
  findTargetedLiveAnimal,
  getActiveBonePillarCount,
  getAnimalSpeciesName,
  getAnimalStrengthAndLevel,
  getOrInitAnimalCorpseLoot,
  getSkeletonDragonShieldState,
  isSkeletonDragonShielded,
  type ISmallAnimalState,
} from '../systems/boidsAndWildlifeSystem';
import {
  computeTrapPlacementPreview,
  findNearestPlacedTrap,
  type IPlacedTrap,
} from '../systems/animalTrapsSystem';
import {
  findNearestDeadLootableDwarf,
  findTargetedLiveDwarf,
  getOrInitDwarfCorpseLoot,
} from '../builders/dwarvenKingdomBuilder';
import { findNearestRideableMinecartStation } from '../systems/dwarvenMineAndCaravanSystem';
// #endregion

// ======================== CONTRACTS ======================== \\
// #region Contracts
/**
 * Summary: Everything the HUD snapshot is derived from.
 * Design: Timed notifications arrive already resolved (null once their timer ran out).
 */
export interface IHudTelemetryInput {
  readonly player: IPlayerState;
  readonly horses: readonly IRideableHorseState[];
  readonly openDoorIds: ReadonlySet<string>;
  readonly atmosphere: {
    readonly timeString: string;
    readonly phaseLabel: string;
    readonly sunElevationDeg: number;
  };
  readonly weather: IWeatherStateSnapshot;
  readonly colliderDebugVisible: boolean;
  readonly pointerLocked: boolean;
  readonly lootNotification: string | null;
  readonly arrowHitTargetName: string | null;
  readonly activeEnemyHealthBar?: {
    readonly id: number;
    readonly name: string;
    readonly level?: number;
    readonly hp: number;
    readonly maxHp: number;
    readonly isBoss: boolean;
    readonly isSubdued?: boolean;
    readonly shieldedSpires?: number;
    readonly shieldTier?: 'minor' | 'major';
    readonly shieldLockThresholdRatio?: number;
  } | null;
  readonly isSleepingInBed: boolean;
  readonly worldHours: number;
  readonly forcedSeason: SeasonType | 'auto';
  readonly placedTraps?: readonly IPlacedTrap[];
  readonly activeAnimals?: readonly ISmallAnimalState[];
  readonly drivingMinecart?: {
    readonly lineId: string;
    readonly lineName: string;
    readonly speed: number;
  } | null;
}
// #endregion

// ======================== BUILDER ======================== \\
// #region Builder
/**
 * Summary: Builds the HUD telemetry snapshot for the current frame.
 * Design: Arrays and the skills record are copied so the HUD never holds live world state.
 */
export function buildTelemetrySnapshot(input: IHudTelemetryInput): ITelemetrySnapshot {
  const { player } = input;
  const normYaw = ((((player.yaw * 180) / Math.PI) % 360) + 360) % 360;
  const lookedAt = resolveBestLookedAtInteraction(
    player.x,
    player.y,
    player.z,
    player.yaw,
    player.pitch
  );
  const nearDoor = lookedAt.kind === 'door' ? lookedAt.door : null;
  const nearBed = lookedAt.kind === 'bed' ? lookedAt.bed : null;
  const nearChest = lookedAt.kind === 'chest' ? lookedAt.chest : null;
  const viewingTelescope = player.telescopeViewId ? getSkyTelescope(player.telescopeViewId) : undefined;
  const nearTelescope = !viewingTelescope && lookedAt.kind === 'telescope' ? lookedAt.telescope : null;
  const nearMechanism = lookedAt.kind === 'sky_mechanism' ? lookedAt.mechanism : null;
  const nearDial = lookedAt.kind === 'astral_dial' ? lookedAt.astralDial : null;
  const nearCarillon = lookedAt.kind === 'abbey_carillon' ? lookedAt.abbeyCarillon : null;
  const nearAstrolabe = lookedAt.kind === 'miraj_astrolabe' ? lookedAt.mirajAstrolabe : null;
  const nearRunestone = lookedAt.kind === 'hrafn_runestone' ? lookedAt.hrafnRunestone : null;
  const nearSuryavanaAstrolabe = lookedAt.kind === 'suryavana_astrolabe' ? lookedAt.suryavanaAstrolabe : null;
  const nearSelaSeal = lookedAt.kind === 'sela_conduit_seal' ? lookedAt.selaConduitSeal : null;
  const inDragonRealm = isInsideDragonRealm(player.x, player.z, player.y);
  const dragonPortalActive = isSurfaceDragonPortalActive(input.activeAnimals ?? []);
  const dragonPortalDebugOverride = getDragonPortalDebugOverride();
  const nearbyDragonPortal: ITelemetrySnapshot['nearbyDragonPortal'] = inDragonRealm
    ? isPlayerNearRealmReturnPortal(player.x, player.y, player.z)
      ? { destination: 'surface' }
      : null
    : dragonPortalActive && isPlayerNearSurfaceDragonPortal(player.x, player.y, player.z)
      ? { destination: 'dragon_realm' }
      : null;
  const openJournal = getOpenSkyJournal();
  const nearJournal = !openJournal && lookedAt.kind === 'none' ? findReadableSkyJournal(player.x, player.y, player.z, player.yaw) : null;
  const nearStormBush =
    lookedAt.kind === 'none' ? findHarvestableStormFruitBush(player.x, player.y, player.z, player.yaw) : null;
  const nearTrapWorkbench =
    lookedAt.kind === 'trap_workbench' && lookedAt.trapWorkbench
      ? {
          id: lookedAt.trapWorkbench.id,
          name: lookedAt.trapWorkbench.name,
          nameHe: lookedAt.trapWorkbench.nameHe,
        }
      : null;

  const nearTrap = input.placedTraps
    ? findNearestPlacedTrap(player.x, player.y, player.z, input.placedTraps, 3.2)
    : null;
  const nearbyPlacedTrap = nearTrap
    ? {
        id: nearTrap.id,
        kind: nearTrap.kind,
        status: nearTrap.status,
        sprung: nearTrap.status === 'sprung',
        caughtSpecies: nearTrap.caughtSpecies,
        caughtAnimalName: nearTrap.caughtAnimalName,
        caughtAnimalLevel: nearTrap.caughtAnimalLevel,
        x: nearTrap.x,
        y: nearTrap.y,
        z: nearTrap.z,
      }
    : null;

  const targetedLive = input.activeAnimals
    ? findTargetedLiveAnimal(
        player.x,
        player.y,
        player.z,
        player.yaw,
        player.pitch,
        5.5,
        input.activeAnimals
      )
    : null;
  const targetedDwarf = !targetedLive
    ? findTargetedLiveDwarf(player.x, player.y, player.z, player.yaw, player.pitch, 18.0)
    : null;
  const targetedCreature = targetedLive
    ? (() => {
        const stats = getAnimalStrengthAndLevel(targetedLive);
        const shieldedSpires =
          targetedLive.species === 'skeleton_dragon' && isSkeletonDragonShielded(targetedLive)
            ? getActiveBonePillarCount()
            : 0;
        const shieldState = shieldedSpires > 0 ? getSkeletonDragonShieldState() : null;
        return {
          id: targetedLive.id,
          species: targetedLive.species,
          speciesName: getAnimalSpeciesName(targetedLive.species),
          level: stats.level,
          hp: targetedLive.hp ?? stats.level,
          maxHp: targetedLive.maxHp ?? stats.level,
          alertLevel: targetedLive.aiBehavior ?? targetedLive.alertLevel,
          threatRating: stats.threatRating,
          isBoss: Boolean(targetedLive.isBoss),
          ...(shieldedSpires > 0 && shieldState
            ? {
                shieldedSpires,
                shieldTier: shieldState.tier,
                ...(shieldState.lockedThresholdRatio !== null
                  ? { shieldLockThresholdRatio: shieldState.lockedThresholdRatio }
                  : {}),
              }
            : {}),
        };
      })()
    : targetedDwarf
      ? {
          id: 9000 + targetedDwarf.id,
          species: 'dwarf_warrior',
          speciesName: `${targetedDwarf.name} (Dwarven Miner)`,
          level: targetedDwarf.level,
          hp: Math.max(0, targetedDwarf.hp),
          maxHp: Math.max(1, targetedDwarf.maxHp),
          alertLevel: targetedDwarf.isAggro ? 'attacking' : 'mining',
          threatRating: 'dangerous' as const,
          isBoss: false,
        }
      : null;

  const nearLadder = findLookedAtWatchtowerLadder(
    player.x,
    player.y,
    player.z,
    player.yaw,
    player.pitch
  );
  const nearHorse = !player.mountedHorseId
    ? findNearestRideableHorse(player.x, player.y, player.z, input.horses)
    : null;
  const nearMarket = findNearestMarketStall(
    player.x,
    player.z,
    player.y > 45 || player.isFlying || (player.x < 80 && player.z > 280) ? player.y : undefined
  );
  const nearDeadAnimal = findNearestDeadLootableAnimal(
    player.x,
    player.z,
    undefined,
    3.4,
    player.isFlying ? player.y : undefined
  );
  const nearDeadDwarf = !nearDeadAnimal
    ? findNearestDeadLootableDwarf(
        player.x,
        player.z,
        3.4,
        player.isFlying ? player.y : undefined
      )
    : null;
  const nearFallenTree = findNearestFallenTree(player.x, player.z, 4.4);
  const resolvedLootNotification =
    input.lootNotification ??
    (player.lastLootNotification && player.lastLootNotification.timer > 0
      ? player.lastLootNotification.text
      : null);
  return {
    x: player.x,
    y: player.y,
    z: player.z,
    yawDeg: normYaw,
    distanceWalked: player.distanceWalked,
    stepCount: player.stepCount,
    biome: player.currentBiome,
    walkPace: player.walkPace,
    isFlying: player.isFlying,
    isSwimming: player.isSwimming,
    isCrouching: Boolean(player.isCrouching),
    colliderDebugVisible: input.colliderDebugVisible,
    cameraPerspective: player.cameraPerspective,
    equippedTool: player.equippedTool,
    activeWeaponId: player.activeWeaponId,
    equippedClothingId: player.equippedClothingId,
    arrowKind: player.arrowKind,
    hotbarSlots: player.hotbarSlots ? [...player.hotbarSlots] : undefined,
    favoriteIds: player.favoriteIds ? [...player.favoriteIds] : undefined,
    goldCoins: player.goldCoins ?? 280,
    ownedItemIds: player.ownedItemIds ? [...player.ownedItemIds] : undefined,
    nearbyMarket: nearMarket
      ? {
          id: nearMarket.id,
          name: nearMarket.name,
          stock: { ...getMerchantStallStock(player, nearMarket.id) },
        }
      : null,
    nearbyDeadAnimal: nearDeadAnimal
      ? {
          id: String(nearDeadAnimal.id),
          species: nearDeadAnimal.species,
          speciesName: getAnimalSpeciesName(nearDeadAnimal.species),
        }
      : nearDeadDwarf
        ? {
            id: `dwarf-${nearDeadDwarf.id}`,
            species: 'dwarf_warrior',
            speciesName: `${nearDeadDwarf.name}`,
          }
        : null,
    nearbyChest: nearChest
      ? {
          id: nearChest.id,
          name: nearChest.name,
          isOpened: input.openDoorIds.has(nearChest.id),
          ...(nearChest.goldCoins ? { goldCoins: nearChest.goldCoins } : {}),
          contents: [...getChestContents(player, nearChest)],
        }
      : nearDeadDwarf
        ? {
            id: `corpse-dwarf-${nearDeadDwarf.id}`,
            name: `${nearDeadDwarf.name} (Corpse)`,
            isOpened: true,
            isCorpse: true,
            goldCoins: nearDeadDwarf.goldDrop,
            contents: [...getOrInitDwarfCorpseLoot(nearDeadDwarf)],
          }
        : nearDeadAnimal && input.openDoorIds.has(`corpse-animal-${nearDeadAnimal.id}`)
          ? {
              id: `corpse-animal-${nearDeadAnimal.id}`,
              name: `${getAnimalSpeciesName(nearDeadAnimal.species)} (Corpse)`,
              isOpened: true,
              isCorpse: true,
              goldCoins: 0,
              contents: [...getOrInitAnimalCorpseLoot(nearDeadAnimal)],
            }
          : null,
    nearbyFallenTree: nearFallenTree
      ? {
          id: nearFallenTree.id,
          kind: nearFallenTree.kind,
          name: getTreeDisplayName(nearFallenTree.kind),
          woodYield: nearFallenTree.woodYield,
        }
      : null,
    activeEnemyHealthBar: input.activeEnemyHealthBar ? { ...input.activeEnemyHealthBar } : null,
    lootNotification: resolvedLootNotification,
    swordSwingProgress: player.swordSwingProgress,
    dashCooldown: player.dashCooldown,
    bowDrawn: player.bowDrawn,
    bowDrawProgress: player.bowDrawProgress,
    arrowsShotCount: player.arrowsShotCount,
    lastArrowHitTarget: player.lastArrowHitTarget,
    lastArrowHitTargetName: input.arrowHitTargetName,
    timeString: input.atmosphere.timeString,
    phaseLabel: input.atmosphere.phaseLabel,
    sunElevationDeg: input.atmosphere.sunElevationDeg,
    pointerLocked: input.pointerLocked,
    weatherKind: input.weather.weatherKind,
    weatherLabel: input.weather.weatherLabel,
    wetness: input.weather.wetness,
    mountedHorseId: player.mountedHorseId,
    nearbyHorse: nearHorse
      ? {
          id: nearHorse.id,
          name: nearHorse.name,
        }
      : null,
    nearbyDoor: nearDoor
      ? {
          id: nearDoor.id,
          buildingName: nearDoor.buildingName,
          isOpen: input.openDoorIds.has(nearDoor.id),
        }
      : null,
    nearbyBed: nearBed
      ? {
          id: nearBed.id,
          name: nearBed.name,
        }
      : null,
    ...(nearTrapWorkbench ? { nearbyTrapWorkbench: nearTrapWorkbench } : {}),
    ...(nearStormBush ? { nearbyStormFruitBush: true } : {}),
    ...(openJournal ? { journal: { title: t(openJournal.titleKey), lines: openJournal.lineKeys.map((k) => t(k)) } } : {}),
    ...(nearJournal ? { nearbyJournal: true } : {}),
    ...(nearTelescope ? { nearbyTelescope: { id: nearTelescope.id, islandName: nearTelescope.targetNameKey ? t(nearTelescope.targetNameKey) : skyIslandName(nearTelescope.targetIslandId) } } : {}),
    ...(viewingTelescope ? { telescopeView: { islandName: viewingTelescope.targetNameKey ? t(viewingTelescope.targetNameKey) : skyIslandName(viewingTelescope.targetIslandId) } } : {}),
    ...(nearbyDragonPortal ? { nearbyDragonPortal } : {}),
    dragonPortalActive,
    dragonPortalDebugOverride,
    ...(inDragonRealm ? { inDragonRealm: true } : {}),
    ...(nearDial
      ? { nearbySkyMechanism: { id: nearDial.id, label: t(nearDial.labelKey) } }
      : nearCarillon
        ? { nearbySkyMechanism: { id: nearCarillon.id, label: t(nearCarillon.labelKey) } }
        : nearAstrolabe
          ? { nearbySkyMechanism: { id: nearAstrolabe.id, label: t(nearAstrolabe.labelKey) } }
          : nearRunestone
            ? { nearbySkyMechanism: { id: nearRunestone.id, label: t(nearRunestone.labelKey) } }
            : nearSuryavanaAstrolabe
              ? { nearbySkyMechanism: { id: nearSuryavanaAstrolabe.id, label: t(nearSuryavanaAstrolabe.labelKey) } }
              : nearSelaSeal
                ? { nearbySkyMechanism: { id: nearSelaSeal.id, label: t(nearSelaSeal.labelKey) } }
                : nearMechanism
                  ? { nearbySkyMechanism: { id: nearMechanism.id, label: t(nearMechanism.labelKey) } }
                  : {}),
    ...(isInsideSkyboundRegion(player.x, player.z) ? { skyWindCores: { active: getActiveWindCoreCount(), total: WIND_CORES.length } } : {}),
    ...(nearbyPlacedTrap ? { nearbyPlacedTrap } : {}),
    ...(player.heldTrapItemId
      ? (() => {
          const ownedCount = (player.ownedItemIds ?? []).filter(
            (id) => id === player.heldTrapItemId
          ).length;
          if (ownedCount <= 0) return {};
          const preview = computeTrapPlacementPreview(
            input.placedTraps ?? [],
            player.heldTrapItemId,
            player.x,
            player.y,
            player.z,
            player.yaw,
            (gx, gz) => walkableHeightValueAt(gx, gz),
            WATER_LEVEL,
            player.pitch
          );
          if (!preview) return {};
          return {
            heldTrapStatus: {
              itemId: player.heldTrapItemId,
              name: preview.trapName,
              count: ownedCount,
              valid: preview.valid,
              reason: preview.reason,
            },
          };
        })()
      : {}),
    ...(targetedCreature ? { targetedCreature } : {}),
    ...(input.placedTraps
      ? {
          placedTrapsCount: input.placedTraps.length,
          sprungTrapsCount: input.placedTraps.filter((t) => t.status === 'sprung').length,
        }
      : {}),
    isSleepingInBed: input.isSleepingInBed,
    worldHours: input.worldHours,
    season: input.weather.season,
    seasonLabel: input.weather.seasonLabel,
    forcedSeason: input.forcedSeason,
    nearbyLadder: Boolean(nearLadder),
    climbingLadder: Boolean(player.climbingLadderId),
    nearbyMinecart: !input.drivingMinecart
      ? findNearestRideableMinecartStation(player.x, player.y, player.z, 4.2)
      : null,
    drivingMinecart: input.drivingMinecart ? { ...input.drivingMinecart } : null,
    stamina: player.stamina,
    maxStamina: player.maxStamina,
    staminaExhausted: Boolean(player.staminaExhausted),
    mountStamina: player.mountStamina ?? 100,
    mountMaxStamina: player.mountMaxStamina ?? 100,
    mountStaminaExhausted: Boolean(player.mountStaminaExhausted),
    hp: player.hp ?? 100,
    maxHp: player.maxHp ?? 100,
    hunger: player.hunger ?? 100,
    maxHunger: player.maxHunger ?? 100,
    damageFlashIntensity: Math.max(0, Math.min(1, player.damageFlashTimer ?? 0)),
    skills: player.skills ? { ...player.skills } : undefined,
    ...(player.deathRespawnPhase ? { deathRespawnPhase: { ...player.deathRespawnPhase } } : {}),
  };
}
// #endregion

// ======================== PRIVATE HELPERS ======================== \\
// #region Sky Island Names
/** Localized display name of a Skybound Isles island (`floating-garden` -> `landmarks.floating_garden`). */
function skyIslandName(islandId: string): string {
  return t(`landmarks.${islandId.replace(/-/g, '_')}`);
}
// #endregion
