// ============================================================================
// MODULE: World / Models / Structures / Dragon Realm Assets
// DESIGN: Async GLB + Draco asset loader & template cache for the Dragon Mirror
//         Statue, Skeleton Dragon, and Hydra Dragon models (SRP). Clip playback
//         for the rigged guardians lives in dragonRealmAnimation.ts.
// SUMMARY: Downloads and decodes user-provided GLBs (with local WASM Draco support),
//          measures bounds, caches templates, and instantiates grounded clones.
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { clone as cloneSkinnedHierarchy } from 'three/addons/utils/SkeletonUtils.js';
import { InfrastructureCorruptedException } from '../../../core/AppException';
import { fetchAssetBytes } from '../fetchAssetBytes';
// #endregion

// ======================== CONTRACTS ======================== \\
// #region Contracts
export type DragonRealmModelId = 'dragon_mirror_statue' | 'skeleton_dragon' | 'hydra_dragon';

export const DRAGON_REALM_MODEL_PATHS: Readonly<Record<DragonRealmModelId, string>> = {
  dragon_mirror_statue: 'models/structures/fantasy dragon 3d model lowpoly.glb',
  skeleton_dragon: 'models/animals/skeleton-dragon.glb',
  hydra_dragon: 'models/animals/hydra dragon 3d model.glb',
};

export const DRAGON_REALM_MODEL_IDS: readonly DragonRealmModelId[] = [
  'dragon_mirror_statue',
  'skeleton_dragon',
  'hydra_dragon',
];

export interface IDragonRealmModelBounds {
  readonly min: THREE.Vector3;
  readonly max: THREE.Vector3;
  readonly size: THREE.Vector3;
  readonly center: THREE.Vector3;
}

export interface IDragonRealmModelAsset {
  readonly id: DragonRealmModelId;
  readonly scene: THREE.Group;
  readonly bounds: IDragonRealmModelBounds;
  /** Clips baked into the GLB; empty for the static Tripo meshes. */
  readonly animations: readonly THREE.AnimationClip[];
}

export interface IDragonRealmInstanceOptions {
  readonly scale?: number;
  /**
   * Target world height, in world units, for the grounded instance. When set it overrides
   * `scale`: the factor is derived from the asset's measured bounds, so a re-export at
   * different modelling units keeps the same in-game size with no call-site change.
   */
  readonly targetHeight?: number;
  readonly castShadow?: boolean;
  readonly receiveShadow?: boolean;
  readonly yawOffset?: number;
}

export type DragonRealmModelFetcher = (id: DragonRealmModelId) => Promise<ArrayBuffer>;

/** Bounds shorter than this are treated as unmeasurable, so `targetHeight` is ignored. */
const MIN_MEASURABLE_HEIGHT = 1e-6;
// #endregion

// ======================== DRACO LOADER SETUP ======================== \\
// #region Draco Loader Setup
let sharedDracoLoader: DRACOLoader | null = null;

function getDracoLoader(): DRACOLoader {
  if (!sharedDracoLoader) {
    sharedDracoLoader = new DRACOLoader();
    sharedDracoLoader.setDecoderPath(`${import.meta.env.BASE_URL}draco/gltf/`);
  }
  return sharedDracoLoader;
}
// #endregion

// ======================== PARSING & INSTANCING ======================== \\
// #region Parsing & Instancing
export async function parseDragonRealmModelGlb(
  id: DragonRealmModelId,
  bytes: ArrayBuffer
): Promise<IDragonRealmModelAsset> {
  const loader = new GLTFLoader();
  loader.setDRACOLoader(getDracoLoader());
  const gltf = await loader.parseAsync(bytes, '');

  let meshCount = 0;
  gltf.scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      meshCount++;
      mesh.frustumCulled = true;
    }
  });
  if (meshCount === 0) {
    throw new InfrastructureCorruptedException(`Dragon realm model '${id}' contains no meshes.`);
  }

  // Measured at the bind pose. For skeleton-dragon.glb the bind pose is also the resting
  // ground contact (idle_1 and idle_2 share its lowest point), so grounding off this box
  // seats every looping clip correctly.
  gltf.scene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(gltf.scene);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  return {
    id,
    scene: gltf.scene,
    animations: gltf.animations,
    bounds: {
      min: box.min.clone(),
      max: box.max.clone(),
      size,
      center,
    },
  };
}

/**
 * Summary: Resolves the uniform scale factor for an instance, preferring `targetHeight` over `scale`.
 */
function resolveInstanceScale(
  asset: IDragonRealmModelAsset,
  options: IDragonRealmInstanceOptions
): number {
  const { targetHeight } = options;
  if (targetHeight !== undefined && asset.bounds.size.y > MIN_MEASURABLE_HEIGHT) {
    return targetHeight / asset.bounds.size.y;
  }
  return options.scale ?? 1;
}

/**
 * Summary: Creates a grounded clone centered at (X=0, Z=0) with its base resting cleanly at Y=0.
 * Design: Clones through SkeletonUtils so a skinned asset's SkinnedMesh is rebound to the cloned
 *         bones. THREE.Object3D.clone() leaves the copy pointing at the source skeleton, which
 *         silently freezes every instance after the first.
 */
export function createDragonRealmModelInstance(
  asset: IDragonRealmModelAsset,
  options: IDragonRealmInstanceOptions = {}
): THREE.Group {
  const scale = resolveInstanceScale(asset, options);
  const castShadow = options.castShadow ?? false;
  const receiveShadow = options.receiveShadow ?? false;
  const yawOffset = options.yawOffset ?? 0;

  const root = new THREE.Group();
  root.name = `dragon-realm-model-${asset.id}`;

  const pivot = new THREE.Group();
  if (yawOffset !== 0) {
    pivot.rotation.y = yawOffset;
  }

  const clone = cloneSkinnedHierarchy(asset.scene);
  clone.position.set(
    -asset.bounds.center.x,
    -asset.bounds.min.y,
    -asset.bounds.center.z
  );
  clone.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = castShadow;
      mesh.receiveShadow = receiveShadow;
    }
  });

  pivot.add(clone);
  root.add(pivot);
  root.scale.setScalar(scale);
  return root;
}
// #endregion

// ======================== LIBRARY CACHE ======================== \\
// #region Library Cache
const loadedAssets = new Map<DragonRealmModelId, IDragonRealmModelAsset>();
const pendingLoads = new Map<DragonRealmModelId, Promise<IDragonRealmModelAsset>>();

export const fetchDragonRealmModelFromServer: DragonRealmModelFetcher = (id) => {
  const relPath = DRAGON_REALM_MODEL_PATHS[id];
  const encoded = relPath
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');
  return fetchAssetBytes(`${import.meta.env.BASE_URL}${encoded}`, `Dragon realm model '${id}'`);
};

export function loadDragonRealmModel(
  id: DragonRealmModelId,
  fetcher: DragonRealmModelFetcher = fetchDragonRealmModelFromServer
): Promise<IDragonRealmModelAsset> {
  const cached = loadedAssets.get(id);
  if (cached) return Promise.resolve(cached);
  const pending = pendingLoads.get(id);
  if (pending) return pending;

  const load = fetcher(id)
    .then((bytes) => parseDragonRealmModelGlb(id, bytes))
    .then((asset) => {
      loadedAssets.set(id, asset);
      return asset;
    });
  pendingLoads.set(id, load);
  load.catch(() => pendingLoads.delete(id));
  return load;
}

export function preloadDragonRealmModels(
  fetcher?: DragonRealmModelFetcher
): Promise<IDragonRealmModelAsset[]> {
  return Promise.all(DRAGON_REALM_MODEL_IDS.map((id) => loadDragonRealmModel(id, fetcher)));
}

export function isDragonRealmModelLoaded(id: DragonRealmModelId): boolean {
  return loadedAssets.has(id);
}

export function getLoadedDragonRealmModel(id: DragonRealmModelId): IDragonRealmModelAsset {
  const asset = loadedAssets.get(id);
  if (!asset) {
    throw new InfrastructureCorruptedException(
      `Dragon realm model '${id}' was used before it finished loading.`
    );
  }
  return asset;
}
// #endregion
