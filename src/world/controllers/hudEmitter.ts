// ============================================================================
// MODULE: World / Controllers / HUD Emitter
// DESIGN: Turns the live world state into the input of the HUD telemetry builder (SRP)
// SUMMARY: Chooses what the enemy health bar shows (the animal just hit, or a dwarf fighting the player), and maps
//          the player, world and feedback state onto IHudTelemetryInput. The canvas calls it once per HUD update.
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import type { IHudTelemetryInput } from './hudTelemetryBuilder';
import type { IHudFeedbackState } from '../domain/hudFeedbackState';
import type { IMinecartRide } from '../domain/restAndRideState';
import type { IPlayerState } from '../domain/worldTypes';
import { findActiveCombatDwarf } from '../builders/dwarvenKingdomBuilder';
import { findActiveAtlantisBoss } from '../systems/atlantisBossSystem';
import {
  getActiveBonePillarCount,
  getAnimalSpeciesName,
  getAnimalStrengthAndLevel,
  getSkeletonDragonShieldState,
  isSkeletonDragonShielded,
} from '../systems/boidsAndWildlifeSystem';
// #endregion

// ======================== CONTRACTS ======================== \\
// #region Contracts
/** Summary: The live state the HUD is built from. Values are read at the moment of the update. */
export interface IHudEmitSources {
  readonly player: IPlayerState;
  readonly horses: IHudTelemetryInput['horses'];
  readonly openDoorIds: IHudTelemetryInput['openDoorIds'];
  readonly atmosphere: IHudTelemetryInput['atmosphere'];
  readonly weather: IHudTelemetryInput['weather'];
  readonly colliderDebugVisible: boolean;
  readonly pointerLocked: boolean;
  readonly hudFeedback: IHudFeedbackState;
  readonly isSleepingInBed: boolean;
  readonly worldHours: number;
  readonly forcedSeason: IHudTelemetryInput['forcedSeason'];
  readonly placedTraps: IHudTelemetryInput['placedTraps'];
  readonly activeAnimals: IHudTelemetryInput['activeAnimals'];
  readonly activeMinecartRide: IMinecartRide | null;
}
// #endregion

// ======================== BUILDER ======================== \\
// #region Builder
/**
 * Summary: Builds the HUD telemetry input from the live state.
 * Design: The enemy bar shows the animal just hit while its timer runs; otherwise it shows a dwarf fighting the player.
 */
export function buildHudTelemetryInput(src: IHudEmitSources): IHudTelemetryInput {
  const { hudFeedback: feedback, player } = src;
  const hit = feedback.hitAnimal;
  const showEnemyBar =
    feedback.hitAnimalTimer > 0 && hit !== null && (!hit.isDead || feedback.hitAnimalTimer > 0.3);
  const combatDwarf = !showEnemyBar ? findActiveCombatDwarf(player.x, player.z) : null;

  let activeEnemyHealthBar: IHudTelemetryInput['activeEnemyHealthBar'] = null;
  const activeShieldSpires = getActiveBonePillarCount();
  const shieldedSkeletonDragon =
    !showEnemyBar && activeShieldSpires > 0 && src.activeAnimals
      ? src.activeAnimals.find(
          (a) =>
            a.species === 'skeleton_dragon' &&
            !a.isDead &&
            isSkeletonDragonShielded(a) &&
            Math.hypot(a.x - player.x, a.z - player.z) <= 85
        )
      : undefined;
  const displayedAnimal = showEnemyBar && hit ? hit : shieldedSkeletonDragon;

  const atlantisBoss = !displayedAnimal ? findActiveAtlantisBoss(player.x, player.y, player.z) : null;

  if (displayedAnimal) {
    const isDragonBoss =
      displayedAnimal.species === 'dragon' ||
      displayedAnimal.species === 'skeleton_dragon' ||
      displayedAnimal.species === 'hydra_dragon';
    const spires =
      displayedAnimal.species === 'skeleton_dragon' && isSkeletonDragonShielded(displayedAnimal)
        ? activeShieldSpires
        : 0;
    const shieldState = spires > 0 ? getSkeletonDragonShieldState() : null;
    activeEnemyHealthBar = {
      id: displayedAnimal.id,
      name:
        displayedAnimal.isBoss && !isDragonBoss
          ? `King ${getAnimalSpeciesName(displayedAnimal.species)}`
          : getAnimalSpeciesName(displayedAnimal.species),
      level: getAnimalStrengthAndLevel(displayedAnimal).level,
      hp: Math.max(0, displayedAnimal.hp ?? 0),
      maxHp: Math.max(1, displayedAnimal.maxHp ?? 1),
      isBoss: Boolean(displayedAnimal.isBoss || isDragonBoss),
      isSubdued: Boolean(displayedAnimal.isSubdued),
      ...(spires > 0 && shieldState
        ? {
            shieldedSpires: spires,
            shieldTier: shieldState.tier,
            ...(shieldState.lockedThresholdRatio !== null
              ? { shieldLockThresholdRatio: shieldState.lockedThresholdRatio }
              : {}),
          }
        : {}),
    };
  } else if (atlantisBoss) {
    activeEnemyHealthBar = {
      id: atlantisBoss.id,
      name: atlantisBoss.name,
      level: atlantisBoss.level,
      hp: Math.max(0, atlantisBoss.hp),
      maxHp: Math.max(1, atlantisBoss.maxHp),
      isBoss: true,
      isSubdued: false,
    };
  } else if (combatDwarf) {
    activeEnemyHealthBar = {
      id: 9000 + combatDwarf.id,
      name: `${combatDwarf.name} (Dwarven Warrior)`,
      level: combatDwarf.level,
      hp: Math.max(0, combatDwarf.hp),
      maxHp: Math.max(1, combatDwarf.maxHp),
      isBoss: false,
      isSubdued: false,
    };
  }

  const ride = src.activeMinecartRide;
  return {
    player,
    horses: src.horses,
    openDoorIds: src.openDoorIds,
    atmosphere: src.atmosphere,
    weather: src.weather,
    colliderDebugVisible: src.colliderDebugVisible,
    pointerLocked: src.pointerLocked,
    lootNotification: feedback.lootNotificationTimer > 0 ? feedback.lootNotification : null,
    arrowHitTargetName: feedback.arrowHitTimer > 0 ? feedback.arrowHitTargetName : null,
    activeEnemyHealthBar,
    isSleepingInBed: src.isSleepingInBed,
    worldHours: src.worldHours,
    forcedSeason: src.forcedSeason,
    placedTraps: src.placedTraps,
    activeAnimals: src.activeAnimals,
    drivingMinecart: ride
      ? {
          lineId: ride.lineId,
          lineName: ride.lineName,
          speed: Math.round(Math.abs(ride.velocity) * 10) / 10,
        }
      : null,
  };
}
// #endregion
