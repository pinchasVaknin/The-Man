// ============================================================================
// MODULE: World / Domain / Landmarks / Sela Petra / Puzzles
// DESIGN: Stateful Nabataean Hydraulic Conduit Seal puzzle & Vault Gate state machine (SRP)
// SUMMARY: Players align three Hydraulic Conduit Seals across The Siq Sanctuary
//          Niche, Ain Musa Spring Basin, and Ad Deir High Monastery Terrace to
//          [1, 3, 2], sliding open the Betyl Monolith Seal Gate inside Al-Khazneh
//          to unlock the Sovereign Nabataean Guardian Tomb and Royal Betyl Hoard.
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import type { ISolidBuildingBox } from '../../worldTypes';
import {
  SELA_CONDUIT_SEALS,
  type ISelaConduitSealDef,
} from './selaPetraLayout';
import { SELA_VAULT_GATE_BOX } from './selaPetraColliders';
// #endregion

// ======================== CONSTANTS & STATE ======================== \\
// #region Constants & State
export const SELA_SEAL_NOTCHES = 4; // 0, 1, 2, 3
export const SELA_SEAL_SOLUTION: readonly [number, number, number] = [1, 3, 2];

export interface ISelaPetraPuzzleState {
  readonly seals: [number, number, number];
  readonly vaultUnlocked: boolean;
}

export interface ISelaSealActivationResult {
  readonly id: string;
  readonly sealIndex: 0 | 1 | 2;
  readonly notch: number;
  readonly changed: boolean;
  readonly unlockedNow: boolean;
}

let state: ISelaPetraPuzzleState = {
  seals: [0, 0, 0],
  vaultUnlocked: false,
};

export function createInitialSelaPetraPuzzleState(): ISelaPetraPuzzleState {
  return { seals: [0, 0, 0], vaultUnlocked: false };
}

export function getSelaPetraSanctumPuzzleState(): ISelaPetraPuzzleState {
  return {
    seals: [state.seals[0], state.seals[1], state.seals[2]],
    vaultUnlocked: state.vaultUnlocked,
  };
}

export function resetSelaPetraSanctumPuzzles(): void {
  state = createInitialSelaPetraPuzzleState();
}

export function isSelaVaultUnlocked(): boolean {
  return state.vaultUnlocked;
}

export function exportSelaPetraSanctumPuzzleState(): ISelaPetraPuzzleState {
  return getSelaPetraSanctumPuzzleState();
}

export function importSelaPetraSanctumPuzzleState(
  saved: ISelaPetraPuzzleState | undefined
): void {
  if (!saved || !Array.isArray(saved.seals) || saved.seals.length < 3) {
    resetSelaPetraSanctumPuzzles();
    return;
  }
  const s0 =
    ((Math.floor(Number(saved.seals[0])) || 0) % SELA_SEAL_NOTCHES + SELA_SEAL_NOTCHES) %
    SELA_SEAL_NOTCHES;
  const s1 =
    ((Math.floor(Number(saved.seals[1])) || 0) % SELA_SEAL_NOTCHES + SELA_SEAL_NOTCHES) %
    SELA_SEAL_NOTCHES;
  const s2 =
    ((Math.floor(Number(saved.seals[2])) || 0) % SELA_SEAL_NOTCHES + SELA_SEAL_NOTCHES) %
    SELA_SEAL_NOTCHES;
  const solvedMatch =
    s0 === SELA_SEAL_SOLUTION[0] &&
    s1 === SELA_SEAL_SOLUTION[1] &&
    s2 === SELA_SEAL_SOLUTION[2];
  state = {
    seals: [s0, s1, s2],
    vaultUnlocked: Boolean(saved.vaultUnlocked || solvedMatch),
  };
}
// #endregion

// ======================== INTERACTION & GATE QUERIES ======================== \\
// #region Interaction & Gate Queries
export function findNearestSelaConduitSeal(
  x: number,
  y: number,
  z: number
): ISelaConduitSealDef | null {
  let best: ISelaConduitSealDef | null = null;
  let bestDist = Infinity;
  for (let i = 0; i < SELA_CONDUIT_SEALS.length; i++) {
    const seal = SELA_CONDUIT_SEALS[i];
    if (Math.abs(y - seal.y) > 2.2) continue;
    const d = Math.hypot(x - seal.x, z - seal.z);
    if (d <= seal.interactRadius && d < bestDist) {
      bestDist = d;
      best = seal;
    }
  }
  return best;
}

export function activateSelaConduitSeal(id: string): ISelaSealActivationResult | null {
  const seal = SELA_CONDUIT_SEALS.find((s) => s.id === id);
  if (!seal) return null;
  const next: [number, number, number] = [state.seals[0], state.seals[1], state.seals[2]];
  next[seal.sealIndex] = (next[seal.sealIndex] + 1) % SELA_SEAL_NOTCHES;
  const solvedNow =
    next[0] === SELA_SEAL_SOLUTION[0] &&
    next[1] === SELA_SEAL_SOLUTION[1] &&
    next[2] === SELA_SEAL_SOLUTION[2];
  const unlockedNow = !state.vaultUnlocked && solvedNow;
  state = {
    seals: next,
    vaultUnlocked: state.vaultUnlocked || solvedNow,
  };
  return {
    id: seal.id,
    sealIndex: seal.sealIndex,
    notch: next[seal.sealIndex],
    changed: true,
    unlockedNow,
  };
}

export function closedSelaVaultGates(): readonly ISolidBuildingBox[] {
  return state.vaultUnlocked ? [] : [SELA_VAULT_GATE_BOX];
}
// #endregion
