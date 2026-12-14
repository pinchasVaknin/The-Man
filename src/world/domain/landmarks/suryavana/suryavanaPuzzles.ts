// ============================================================================
// MODULE: World / Domain / Landmarks / Suryavana / Puzzles
// DESIGN: Stateful Navagraha Solar Astrolabe puzzle & Garbhagriha Vault Gate state machine (SRP)
// SUMMARY: Players align three Brass Solar Astrolabes across the Chahar Bagh Terrace,
//          Subterranean Jal Mandir Pavilion, and Samrat Yantra Sundial Summit to [2, 3, 1],
//          sliding open the Gilded Sun-Seal Gate inside the South Garbhagriha Treasury to
//          unlock the Astronomer-King Shrine and Sovereign Sun-Vault Hoard.
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import type { ISolidBuildingBox } from '../../worldTypes';
import {
  SURYAVANA_ASTROLABES,
  type ISuryavanaAstrolabeDef,
} from './suryavanaLayout';
import { SURYAVANA_VAULT_GATE_BOX } from './suryavanaColliders';
// #endregion

// ======================== CONSTANTS & STATE ======================== \\
// #region Constants & State
export const SURYAVANA_ASTROLABE_NOTCHES = 4; // 0, 1, 2, 3
export const SURYAVANA_ASTROLABE_SOLUTION: readonly [number, number, number] = [2, 3, 1];

export interface ISuryavanaPuzzleState {
  readonly astrolabes: [number, number, number];
  readonly vaultUnlocked: boolean;
}

export interface ISuryavanaAstrolabeActivationResult {
  readonly id: string;
  readonly ringIndex: 0 | 1 | 2;
  readonly notch: number;
  readonly changed: boolean;
  readonly unlockedNow: boolean;
}

let state: ISuryavanaPuzzleState = {
  astrolabes: [0, 0, 0],
  vaultUnlocked: false,
};

export function createInitialSuryavanaPuzzleState(): ISuryavanaPuzzleState {
  return { astrolabes: [0, 0, 0], vaultUnlocked: false };
}

export function getSuryavanaSanctumPuzzleState(): ISuryavanaPuzzleState {
  return {
    astrolabes: [state.astrolabes[0], state.astrolabes[1], state.astrolabes[2]],
    vaultUnlocked: state.vaultUnlocked,
  };
}

export function resetSuryavanaSanctumPuzzles(): void {
  state = createInitialSuryavanaPuzzleState();
}

export function isSuryavanaVaultUnlocked(): boolean {
  return state.vaultUnlocked;
}

export function exportSuryavanaSanctumPuzzleState(): ISuryavanaPuzzleState {
  return getSuryavanaSanctumPuzzleState();
}

export function importSuryavanaSanctumPuzzleState(
  saved: ISuryavanaPuzzleState | undefined
): void {
  if (!saved || !Array.isArray(saved.astrolabes) || saved.astrolabes.length < 3) {
    resetSuryavanaSanctumPuzzles();
    return;
  }
  const a0 =
    ((Math.floor(Number(saved.astrolabes[0])) || 0) % SURYAVANA_ASTROLABE_NOTCHES +
      SURYAVANA_ASTROLABE_NOTCHES) %
    SURYAVANA_ASTROLABE_NOTCHES;
  const a1 =
    ((Math.floor(Number(saved.astrolabes[1])) || 0) % SURYAVANA_ASTROLABE_NOTCHES +
      SURYAVANA_ASTROLABE_NOTCHES) %
    SURYAVANA_ASTROLABE_NOTCHES;
  const a2 =
    ((Math.floor(Number(saved.astrolabes[2])) || 0) % SURYAVANA_ASTROLABE_NOTCHES +
      SURYAVANA_ASTROLABE_NOTCHES) %
    SURYAVANA_ASTROLABE_NOTCHES;
  const solvedMatch =
    a0 === SURYAVANA_ASTROLABE_SOLUTION[0] &&
    a1 === SURYAVANA_ASTROLABE_SOLUTION[1] &&
    a2 === SURYAVANA_ASTROLABE_SOLUTION[2];
  state = {
    astrolabes: [a0, a1, a2],
    vaultUnlocked: Boolean(saved.vaultUnlocked || solvedMatch),
  };
}
// #endregion

// ======================== INTERACTION & GATE QUERIES ======================== \\
// #region Interaction & Gate Queries
export function findNearestSuryavanaAstrolabe(
  x: number,
  y: number,
  z: number
): ISuryavanaAstrolabeDef | null {
  let best: ISuryavanaAstrolabeDef | null = null;
  let bestDist = Infinity;
  for (let i = 0; i < SURYAVANA_ASTROLABES.length; i++) {
    const ast = SURYAVANA_ASTROLABES[i];
    if (Math.abs(y - ast.y) > 2.2) continue;
    const d = Math.hypot(x - ast.x, z - ast.z);
    if (d <= ast.interactRadius && d < bestDist) {
      bestDist = d;
      best = ast;
    }
  }
  return best;
}

export function activateSuryavanaAstrolabe(
  id: string
): ISuryavanaAstrolabeActivationResult | null {
  const ast = SURYAVANA_ASTROLABES.find((a) => a.id === id);
  if (!ast) return null;
  const next: [number, number, number] = [
    state.astrolabes[0],
    state.astrolabes[1],
    state.astrolabes[2],
  ];
  next[ast.ringIndex] = (next[ast.ringIndex] + 1) % SURYAVANA_ASTROLABE_NOTCHES;
  const solvedNow =
    next[0] === SURYAVANA_ASTROLABE_SOLUTION[0] &&
    next[1] === SURYAVANA_ASTROLABE_SOLUTION[1] &&
    next[2] === SURYAVANA_ASTROLABE_SOLUTION[2];
  const unlockedNow = !state.vaultUnlocked && solvedNow;
  state = {
    astrolabes: next,
    vaultUnlocked: state.vaultUnlocked || solvedNow,
  };
  return {
    id: ast.id,
    ringIndex: ast.ringIndex,
    notch: next[ast.ringIndex],
    changed: true,
    unlockedNow,
  };
}

export function closedSuryavanaVaultGates(): readonly ISolidBuildingBox[] {
  return state.vaultUnlocked ? [] : [SURYAVANA_VAULT_GATE_BOX];
}
// #endregion
