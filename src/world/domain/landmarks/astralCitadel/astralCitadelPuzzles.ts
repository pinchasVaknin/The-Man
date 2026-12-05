// ============================================================================
// MODULE: World / Domain / Landmarks / Astral Citadel / Puzzles
// DESIGN: Stateful Meridian Dial alignment puzzle unlocking the North Sanctuary Vault (SRP)
// SUMMARY: Tracks the 3 bronze Meridian Dials across the courtyard and upper galleries,
//          provides save/restore export/import helpers, and exposes the dynamic Vault Gate collider.
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import type { ISolidBuildingBox } from '../../worldTypes';
import { ASTRAL_CITADEL_DIALS } from './astralCitadelLayout';
import { ASTRAL_VAULT_GATE_BOX } from './astralCitadelColliders';
// #endregion

// ======================== CONSTANTS & TYPES ======================== \\
// #region Constants & Types
export const ASTRAL_DIAL_STEPS = 6;

/**
 * Alignment displayed by the glowing 3-gem constellation mural inside the Rotunda:
 * West Courtyard Dial = 3, West Gallery Solstice Dial = 1, East Gallery Zenith Dial = 2.
 */
export const ASTRAL_DIAL_SOLUTION: readonly [number, number, number] = [3, 1, 2];

export interface IAstralCitadelPuzzleState {
  dials: [number, number, number];
  vaultUnlocked: boolean;
}

export interface IAstralDialActivationResult {
  readonly changed: boolean;
  readonly unlockedNow: boolean;
  readonly dialIndex: 0 | 1 | 2;
  readonly step: number;
}
// #endregion

// ======================== STATE & ACCESSORS ======================== \\
// #region State & Accessors
let state: IAstralCitadelPuzzleState = createInitialAstralPuzzleState();

export function createInitialAstralPuzzleState(): IAstralCitadelPuzzleState {
  return {
    dials: [0, 0, 0],
    vaultUnlocked: false,
  };
}

export function getAstralCitadelPuzzleState(): Readonly<IAstralCitadelPuzzleState> {
  return state;
}

export function resetAstralCitadelPuzzles(): void {
  state = createInitialAstralPuzzleState();
}

export function isAstralVaultUnlocked(): boolean {
  return state.vaultUnlocked;
}

export function exportAstralCitadelPuzzleState(): IAstralCitadelPuzzleState {
  return {
    dials: [...state.dials] as [number, number, number],
    vaultUnlocked: state.vaultUnlocked,
  };
}

export function importAstralCitadelPuzzleState(
  saved: Partial<IAstralCitadelPuzzleState> | undefined
): void {
  const dialsRaw = Array.isArray(saved?.dials) && saved.dials.length === 3 ? saved.dials : [0, 0, 0];
  const dials: [number, number, number] = [
    normalizeStep(Number(dialsRaw[0]) || 0),
    normalizeStep(Number(dialsRaw[1]) || 0),
    normalizeStep(Number(dialsRaw[2]) || 0),
  ];
  const unlocked =
    Boolean(saved?.vaultUnlocked) ||
    dials.every((step, idx) => step === ASTRAL_DIAL_SOLUTION[idx]);
  state = {
    dials,
    vaultUnlocked: unlocked,
  };
}
// #endregion

// ======================== INTERACTION LOGIC ======================== \\
// #region Interaction Logic
export function findNearestAstralDial(
  x: number,
  y: number,
  z: number
): (typeof ASTRAL_CITADEL_DIALS)[number] | null {
  let best: (typeof ASTRAL_CITADEL_DIALS)[number] | null = null;
  let bestDist = Infinity;
  for (let i = 0; i < ASTRAL_CITADEL_DIALS.length; i++) {
    const dial = ASTRAL_CITADEL_DIALS[i];
    if (Math.abs(y - dial.y) > 1.8) continue;
    const d = Math.hypot(x - dial.x, z - dial.z);
    if (d <= dial.interactRadius && d < bestDist) {
      best = dial;
      bestDist = d;
    }
  }
  return best;
}

export function activateAstralDial(id: string): IAstralDialActivationResult | null {
  const dial = ASTRAL_CITADEL_DIALS.find((d) => d.id === id);
  if (!dial) return null;
  if (state.vaultUnlocked) {
    return {
      changed: false,
      unlockedNow: false,
      dialIndex: dial.dialIndex,
      step: state.dials[dial.dialIndex],
    };
  }
  const nextStep = normalizeStep(state.dials[dial.dialIndex] + 1);
  state.dials[dial.dialIndex] = nextStep;
  const solvedNow = state.dials.every((step, idx) => step === ASTRAL_DIAL_SOLUTION[idx]);
  if (solvedNow) {
    state.vaultUnlocked = true;
  }
  return {
    changed: true,
    unlockedNow: solvedNow,
    dialIndex: dial.dialIndex,
    step: nextStep,
  };
}

export function closedAstralVaultGates(): readonly ISolidBuildingBox[] {
  return state.vaultUnlocked ? [] : [ASTRAL_VAULT_GATE_BOX];
}
// #endregion

// ======================== PRIVATE HELPERS ======================== \\
// #region Helpers
function normalizeStep(step: number): number {
  return ((Math.round(step) % ASTRAL_DIAL_STEPS) + ASTRAL_DIAL_STEPS) % ASTRAL_DIAL_STEPS;
}
// #endregion
