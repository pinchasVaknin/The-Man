// ============================================================================
// MODULE: World / Domain / Landmarks / Qasr Al-Miraj / Puzzles
// DESIGN: Stateful Celestial Astrolabe puzzle & Al-Khazneh Vault Gate state machine (SRP)
// SUMMARY: Players align three Brass-Lapis Astrolabes across the Chahar Bagh Courtyard,
//          Sunken Paradeisos Terrace, and Treasury Antechamber to [3, 1, 2], sinking the
//          Vault Lattice Gate in Al-Khazneh Apse to unlock the Royal Sun-Crown Coffer.
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import type { ISolidBuildingBox } from '../../worldTypes';
import {
  QASR_MIRAJ_ASTROLABES,
  type IMirajAstrolabeDef,
} from './qasrMirajLayout';
import { MIRAJ_VAULT_GATE_BOX } from './qasrMirajColliders';
// #endregion

// ======================== CONSTANTS & STATE ======================== \\
// #region Constants & State
export const MIRAJ_ASTROLABE_NOTCHES = 4; // 0, 1, 2, 3
export const MIRAJ_ASTROLABE_SOLUTION: readonly [number, number, number] = [3, 1, 2];

export interface IMirajSanctumPuzzleState {
  readonly astrolabes: [number, number, number];
  readonly vaultUnlocked: boolean;
}

export interface IMirajAstrolabeActivationResult {
  readonly id: string;
  readonly astrolabeIndex: 0 | 1 | 2;
  readonly notch: number;
  readonly changed: boolean;
  readonly unlockedNow: boolean;
}

let state: IMirajSanctumPuzzleState = {
  astrolabes: [0, 0, 0],
  vaultUnlocked: false,
};

export function createInitialMirajPuzzleState(): IMirajSanctumPuzzleState {
  return { astrolabes: [0, 0, 0], vaultUnlocked: false };
}

export function getMirajSanctumPuzzleState(): IMirajSanctumPuzzleState {
  return {
    astrolabes: [state.astrolabes[0], state.astrolabes[1], state.astrolabes[2]],
    vaultUnlocked: state.vaultUnlocked,
  };
}

export function resetMirajSanctumPuzzles(): void {
  state = createInitialMirajPuzzleState();
}

export function isMirajVaultUnlocked(): boolean {
  return state.vaultUnlocked;
}

export function exportMirajSanctumPuzzleState(): IMirajSanctumPuzzleState {
  return getMirajSanctumPuzzleState();
}

export function importMirajSanctumPuzzleState(
  saved: IMirajSanctumPuzzleState | undefined
): void {
  if (!saved || !Array.isArray(saved.astrolabes) || saved.astrolabes.length < 3) {
    resetMirajSanctumPuzzles();
    return;
  }
  const a0 =
    ((Math.floor(Number(saved.astrolabes[0])) || 0) % MIRAJ_ASTROLABE_NOTCHES +
      MIRAJ_ASTROLABE_NOTCHES) %
    MIRAJ_ASTROLABE_NOTCHES;
  const a1 =
    ((Math.floor(Number(saved.astrolabes[1])) || 0) % MIRAJ_ASTROLABE_NOTCHES +
      MIRAJ_ASTROLABE_NOTCHES) %
    MIRAJ_ASTROLABE_NOTCHES;
  const a2 =
    ((Math.floor(Number(saved.astrolabes[2])) || 0) % MIRAJ_ASTROLABE_NOTCHES +
      MIRAJ_ASTROLABE_NOTCHES) %
    MIRAJ_ASTROLABE_NOTCHES;
  const solvedMatch =
    a0 === MIRAJ_ASTROLABE_SOLUTION[0] &&
    a1 === MIRAJ_ASTROLABE_SOLUTION[1] &&
    a2 === MIRAJ_ASTROLABE_SOLUTION[2];
  state = {
    astrolabes: [a0, a1, a2],
    vaultUnlocked: Boolean(saved.vaultUnlocked || solvedMatch),
  };
}
// #endregion

// ======================== INTERACTION & GATE QUERIES ======================== \\
// #region Interaction & Gate Queries
export function findNearestMirajAstrolabe(
  x: number,
  y: number,
  z: number
): IMirajAstrolabeDef | null {
  let best: IMirajAstrolabeDef | null = null;
  let bestDist = Infinity;
  for (let i = 0; i < QASR_MIRAJ_ASTROLABES.length; i++) {
    const a = QASR_MIRAJ_ASTROLABES[i];
    if (Math.abs(y - a.y) > 2.2) continue;
    const d = Math.hypot(x - a.x, z - a.z);
    if (d <= a.interactRadius && d < bestDist) {
      bestDist = d;
      best = a;
    }
  }
  return best;
}

export function activateMirajAstrolabe(id: string): IMirajAstrolabeActivationResult | null {
  const astrolabe = QASR_MIRAJ_ASTROLABES.find((a) => a.id === id);
  if (!astrolabe) return null;
  const next: [number, number, number] = [
    state.astrolabes[0],
    state.astrolabes[1],
    state.astrolabes[2],
  ];
  next[astrolabe.astrolabeIndex] =
    (next[astrolabe.astrolabeIndex] + 1) % MIRAJ_ASTROLABE_NOTCHES;
  const solvedNow =
    next[0] === MIRAJ_ASTROLABE_SOLUTION[0] &&
    next[1] === MIRAJ_ASTROLABE_SOLUTION[1] &&
    next[2] === MIRAJ_ASTROLABE_SOLUTION[2];
  const unlockedNow = !state.vaultUnlocked && solvedNow;
  state = {
    astrolabes: next,
    vaultUnlocked: state.vaultUnlocked || solvedNow,
  };
  return {
    id: astrolabe.id,
    astrolabeIndex: astrolabe.astrolabeIndex,
    notch: next[astrolabe.astrolabeIndex],
    changed: true,
    unlockedNow,
  };
}

export function closedMirajVaultGates(): readonly ISolidBuildingBox[] {
  return state.vaultUnlocked ? [] : [MIRAJ_VAULT_GATE_BOX];
}
// #endregion
