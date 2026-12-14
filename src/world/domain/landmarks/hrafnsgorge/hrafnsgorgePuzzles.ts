// ============================================================================
// MODULE: World / Domain / Landmarks / Hrafnsgorge / Puzzles
// DESIGN: Stateful Saga Runestone puzzle & Obsidian Cliff Vault Gate state machine (SRP)
// SUMMARY: Players align three Carved Basalt Runestones across the Geothermal Lagoon Pier,
//          Hanging Cliffside Monastery Gallery, and Waterfall Overlook Balcony to [2, 3, 1],
//          sinking the Obsidian-Gold Portcullis Gate inside the West Vault Crypt to unlock the
//          Fallen Jarl Obsidian Crown Hoard.
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import type { ISolidBuildingBox } from '../../worldTypes';
import {
  HRAFNSGORGE_RUNESTONES,
  type IHrafnRunestoneDef,
} from './hrafnsgorgeLayout';
import { HRAFN_VAULT_GATE_BOX } from './hrafnsgorgeColliders';
// #endregion

// ======================== CONSTANTS & STATE ======================== \\
// #region Constants & State
export const HRAFN_RUNESTONE_NOTCHES = 4; // 0, 1, 2, 3
export const HRAFN_RUNESTONE_SOLUTION: readonly [number, number, number] = [2, 3, 1];

export interface IHrafnSanctumPuzzleState {
  readonly runestones: [number, number, number];
  readonly vaultUnlocked: boolean;
}

export interface IHrafnRunestoneActivationResult {
  readonly id: string;
  readonly stoneIndex: 0 | 1 | 2;
  readonly notch: number;
  readonly changed: boolean;
  readonly unlockedNow: boolean;
}

let state: IHrafnSanctumPuzzleState = {
  runestones: [0, 0, 0],
  vaultUnlocked: false,
};

export function createInitialHrafnPuzzleState(): IHrafnSanctumPuzzleState {
  return { runestones: [0, 0, 0], vaultUnlocked: false };
}

export function getHrafnSanctumPuzzleState(): IHrafnSanctumPuzzleState {
  return {
    runestones: [state.runestones[0], state.runestones[1], state.runestones[2]],
    vaultUnlocked: state.vaultUnlocked,
  };
}

export function resetHrafnSanctumPuzzles(): void {
  state = createInitialHrafnPuzzleState();
}

export function isHrafnVaultUnlocked(): boolean {
  return state.vaultUnlocked;
}

export function exportHrafnSanctumPuzzleState(): IHrafnSanctumPuzzleState {
  return getHrafnSanctumPuzzleState();
}

export function importHrafnSanctumPuzzleState(
  saved: IHrafnSanctumPuzzleState | undefined
): void {
  if (!saved || !Array.isArray(saved.runestones) || saved.runestones.length < 3) {
    resetHrafnSanctumPuzzles();
    return;
  }
  const r0 =
    ((Math.floor(Number(saved.runestones[0])) || 0) % HRAFN_RUNESTONE_NOTCHES +
      HRAFN_RUNESTONE_NOTCHES) %
    HRAFN_RUNESTONE_NOTCHES;
  const r1 =
    ((Math.floor(Number(saved.runestones[1])) || 0) % HRAFN_RUNESTONE_NOTCHES +
      HRAFN_RUNESTONE_NOTCHES) %
    HRAFN_RUNESTONE_NOTCHES;
  const r2 =
    ((Math.floor(Number(saved.runestones[2])) || 0) % HRAFN_RUNESTONE_NOTCHES +
      HRAFN_RUNESTONE_NOTCHES) %
    HRAFN_RUNESTONE_NOTCHES;
  const solvedMatch =
    r0 === HRAFN_RUNESTONE_SOLUTION[0] &&
    r1 === HRAFN_RUNESTONE_SOLUTION[1] &&
    r2 === HRAFN_RUNESTONE_SOLUTION[2];
  state = {
    runestones: [r0, r1, r2],
    vaultUnlocked: Boolean(saved.vaultUnlocked || solvedMatch),
  };
}
// #endregion

// ======================== INTERACTION & GATE QUERIES ======================== \\
// #region Interaction & Gate Queries
export function findNearestHrafnRunestone(
  x: number,
  y: number,
  z: number
): IHrafnRunestoneDef | null {
  let best: IHrafnRunestoneDef | null = null;
  let bestDist = Infinity;
  for (let i = 0; i < HRAFNSGORGE_RUNESTONES.length; i++) {
    const r = HRAFNSGORGE_RUNESTONES[i];
    if (Math.abs(y - r.y) > 2.2) continue;
    const d = Math.hypot(x - r.x, z - r.z);
    if (d <= r.interactRadius && d < bestDist) {
      bestDist = d;
      best = r;
    }
  }
  return best;
}

export function activateHrafnRunestone(id: string): IHrafnRunestoneActivationResult | null {
  const stone = HRAFNSGORGE_RUNESTONES.find((s) => s.id === id);
  if (!stone) return null;
  const next: [number, number, number] = [
    state.runestones[0],
    state.runestones[1],
    state.runestones[2],
  ];
  next[stone.stoneIndex] =
    (next[stone.stoneIndex] + 1) % HRAFN_RUNESTONE_NOTCHES;
  const solvedNow =
    next[0] === HRAFN_RUNESTONE_SOLUTION[0] &&
    next[1] === HRAFN_RUNESTONE_SOLUTION[1] &&
    next[2] === HRAFN_RUNESTONE_SOLUTION[2];
  const unlockedNow = !state.vaultUnlocked && solvedNow;
  state = {
    runestones: next,
    vaultUnlocked: state.vaultUnlocked || solvedNow,
  };
  return {
    id: stone.id,
    stoneIndex: stone.stoneIndex,
    notch: next[stone.stoneIndex],
    changed: true,
    unlockedNow,
  };
}

export function closedHrafnVaultGates(): readonly ISolidBuildingBox[] {
  return state.vaultUnlocked ? [] : [HRAFN_VAULT_GATE_BOX];
}
// #endregion
