// ============================================================================
// MODULE: World / Models / Draco glTF Loader
// DESIGN: One shared DRACOLoader for every GLB loader in the project (SRP). The decoder
//         is a WASM module served from /draco/gltf/, so it is created once and reused
//         rather than re-instantiated per asset.
// SUMMARY: Hands out GLTFLoader instances that can decode KHR_draco_mesh_compression,
//          so a Draco-compressed asset loads wherever a plain GLB would.
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
// #endregion

// ======================== SHARED DECODER ======================== \\
// #region Shared Decoder
let sharedDracoLoader: DRACOLoader | null = null;

/**
 * Summary: Where the Draco decoder WASM is served from.
 * Design: `import.meta.env` only exists under Vite. Node test runners import these modules
 *         directly, so the bundler global is read defensively and falls back to the site root;
 *         a test never reaches the decoder anyway, it just must not crash on the way past.
 */
function resolveDecoderPath(): string {
  const base = import.meta.env?.BASE_URL ?? '/';
  return `${base}draco/gltf/`;
}

/**
 * Summary: The process-wide DRACOLoader, created on first use.
 * Design: Shared because each instance spins up its own decoder worker pool; one pool is
 *         enough for every asset, and the WASM payload is then fetched only once.
 */
export function getSharedDracoLoader(): DRACOLoader {
  if (!sharedDracoLoader) {
    sharedDracoLoader = new DRACOLoader();
    sharedDracoLoader.setDecoderPath(resolveDecoderPath());
  }
  return sharedDracoLoader;
}

/**
 * Summary: A GLTFLoader wired to the shared Draco decoder.
 * Design: Every GLB loader in the project goes through this, so an asset that is re-exported
 *         with Draco compression keeps loading without touching its call site. An uncompressed
 *         GLB is unaffected: the extension handler only runs when the file declares it.
 */
export function createDracoCapableGltfLoader(): GLTFLoader {
  const loader = new GLTFLoader();
  loader.setDRACOLoader(getSharedDracoLoader());
  return loader;
}
// #endregion
