// ============================================================================
// MODULE: World / Domain / Landmarks / Aurelian Abbey / Puzzles
// DESIGN: Stateful Tidal Resonance Carillon puzzle & Vault Floodgate state machine (SRP)
// SUMMARY: Players ring three Bronze Tidal Carillons across the Sunken Nymphaeum,
//          Sea-Wall Rampart, and Hanging Cloister to match chord [2, 1, 3], sinking
//          the Tide-Vault Rune Gate in the Abbey Nave to reveal the Crown Reliquary.
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import type { ISolidBuildingBox } from '../../worldTypes';
import {
  AURELIAN_ABBEY_CARILLONS,
  type IAbbeyCarillonDef,
} from './aurelianAbbeyLayout';
import { ABBEY_VAULT_GATE_BOX } from './aurelianAbbeyColliders';
// #endregion

// ======================== CONSTANTS & STATE ======================== \\
// #region Constants & State
export const ABBEY_CARILLON_NOTES = 4; // 0, 1, 2, 3
export const ABBEY_CARILLON_SOLUTION: readonly [number, number, number] = [2, 1, 3];

export interface IAbbeySanctumPuzzleState {
  readonly chimes: [number, number, number];
  readonly vaultUnlocked: boolean;
}

export interface IAbbeyCarillonActivationResult {
  readonly id: string;
  readonly chimeIndex: 0 | 1 | 2;
  readonly tone: number;
  readonly changed: boolean;
  readonly unlockedNow: boolean;
}

let state: IAbbeySanctumPuzzleState = {
  chimes: [0, 0, 0],
  vaultUnlocked: false,
};

export function createInitialAbbeyPuzzleState(): IAbbeySanctumPuzzleState {
  return { chimes: [0, 0, 0], vaultUnlocked: false };
}

export function getAbbeySanctumPuzzleState(): IAbbeySanctumPuzzleState {
  return {
    chimes: [state.chimes[0], state.chimes[1], state.chimes[2]],
    vaultUnlocked: state.vaultUnlocked,
  };
}

export function resetAbbeySanctumPuzzles(): void {
  state = createInitialAbbeyPuzzleState();
}

export function isAbbeyVaultUnlocked(): boolean {
  return state.vaultUnlocked;
}

export function exportAbbeySanctumPuzzleState(): IAbbeySanctumPuzzleState {
  return getAbbeySanctumPuzzleState();
}

export function importAbbeySanctumPuzzleState(
  saved: IAbbeySanctumPuzzleState | undefined
): void {
  if (!saved || !Array.isArray(saved.chimes) || saved.chimes.length < 3) {
    resetAbbeySanctumPuzzles();
    return;
  }
  const c0 = ((Math.floor(Number(saved.chimes[0])) || 0) % ABBEY_CARILLON_NOTES + ABBEY_CARILLON_NOTES) % ABBEY_CARILLON_NOTES;
  const c1 = ((Math.floor(Number(saved.chimes[1])) || 0) % ABBEY_CARILLON_NOTES + ABBEY_CARILLON_NOTES) % ABBEY_CARILLON_NOTES;
  const c2 = ((Math.floor(Number(saved.chimes[2])) || 0) % ABBEY_CARILLON_NOTES + ABBEY_CARILLON_NOTES) % ABBEY_CARILLON_NOTES;
  const solvedMatch =
    c0 === ABBEY_CARILLON_SOLUTION[0] &&
    c1 === ABBEY_CARILLON_SOLUTION[1] &&
    c2 === ABBEY_CARILLON_SOLUTION[2];
  state = {
    chimes: [c0, c1, c2],
    vaultUnlocked: Boolean(saved.vaultUnlocked || solvedMatch),
  };
}
// #endregion

// ======================== INTERACTION & GATE QUERIES ======================== \\
// #region Interaction & Gate Queries
export function findNearestAbbeyCarillon(
  x: number,
  y: number,
  z: number
): IAbbeyCarillonDef | null {
  let best: IAbbeyCarillonDef | null = null;
  let bestDist = Infinity;
  for (let i = 0; i < AURELIAN_ABBEY_CARILLONS.length; i++) {
    const c = AURELIAN_ABBEY_CARILLONS[i];
    if (Math.abs(y - c.y) > 2.2) continue;
    const d = Math.hypot(x - c.x, z - c.z);
    if (d <= c.interactRadius && d < bestDist) {
      bestDist = d;
      best = c;
    }
  }
  return best;
}

export function activateAbbeyCarillon(id: string): IAbbeyCarillonActivationResult | null {
  const carillon = AURELIAN_ABBEY_CARILLONS.find((c) => c.id === id);
  if (!carillon) return null;
  const next: [number, number, number] = [state.chimes[0], state.chimes[1], state.chimes[2]];
  next[carillon.carillonIndex] = (next[carillon.carillonIndex] + 1) % ABBEY_CARILLON_NOTES;
  const solvedNow =
    next[0] === ABBEY_CARILLON_SOLUTION[0] &&
    next[1] === ABBEY_CARILLON_SOLUTION[1] &&
    next[2] === ABBEY_CARILLON_SOLUTION[2];
  const unlockedNow = !state.vaultUnlocked && solvedNow;
  state = {
    chimes: next,
    vaultUnlocked: state.vaultUnlocked || solvedNow,
  };
  return {
    id: carillon.id,
    chimeIndex: carillon.carillonIndex,
    tone: next[carillon.carillonIndex],
    changed: true,
    unlockedNow,
  };
}

export function closedAbbeyVaultGates(): readonly ISolidBuildingBox[] {
  return state.vaultUnlocked ? [] : [ABBEY_VAULT_GATE_BOX];
}
// #endregion
