// ============================================================================
// MODULE: World / Domain / Landmarks / Atlantis / Progress State
// DESIGN: Pure domain progress flag for Atlantis Sovereign Vault unlock (SRP)
// SUMMARY: Tracks whether the Atlantis Arena Boss has been defeated so the
//          Sovereign Abyssal Vault Chest unlocks without coupling domain to Three.js.
// ============================================================================

let atlantisBossDefeated = false;

/** Summary: Returns true once the Atlantis Arena Boss has been defeated in the current session. */
export function isAtlantisBossDefeated(): boolean {
  return atlantisBossDefeated;
}

/** Summary: Updates the Atlantis Arena Boss defeat unlock flag. */
export function setAtlantisBossDefeated(defeated: boolean): void {
  atlantisBossDefeated = defeated;
}
