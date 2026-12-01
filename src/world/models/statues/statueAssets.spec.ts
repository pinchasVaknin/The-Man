// ============================================================================
// MODULE: World / Models / Statues / Statue Assets Tests
// DESIGN: AAA tests for the static statue GLB library with an injected byte fetcher.
//         The loader and grounding behaviour is driven by a synthetic uncompressed GLB:
//         ded_king_skelton.glb ships Draco-compressed, and decoding Draco needs the WASM
//         decoder and a Worker, neither of which exists under the Node test runner. The
//         shipped file is covered instead by reading its glTF JSON chunk directly.
// SUMMARY: Verifies the not-loaded guard, empty-mesh rejection, shared concurrent loads,
//          retry after failure, grounded instantiation, and the shape of the shipped GLB.
// ============================================================================

// ======================== IMPORTS & TEST DEPENDENCIES ======================== \\
// #region Imports & Test Dependencies
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import {
  createStatueModelInstance,
  getLoadedStatueModel,
  isStatueModelLoaded,
  loadStatueModel,
  parseStatueModelGlb,
  type StatueModelId,
} from './statueAssets';
import { InfrastructureCorruptedException } from '../../../core/AppException';
// #endregion

// ======================== FIXTURES ======================== \\
// #region Fixtures
(globalThis as { self?: unknown }).self ??= globalThis;

const SHIPPED_STATUE_PATH = fileURLToPath(
  new URL('../../../../public/models/statues/ded_king_skelton.glb', import.meta.url)
);

/** Summary: Wraps a glTF JSON object, and optionally a binary chunk, into GLB container bytes. */
function buildGlb(json: object, bin?: Uint8Array): ArrayBuffer {
  let text = JSON.stringify(json);
  while (text.length % 4 !== 0) text += ' ';
  const body = new TextEncoder().encode(text);
  const binPadded = bin === undefined ? undefined : new Uint8Array(bin.length + ((4 - (bin.length % 4)) % 4));
  if (bin !== undefined && binPadded !== undefined) binPadded.set(bin);

  const binChunkSize = binPadded === undefined ? 0 : 8 + binPadded.length;
  const glb = new ArrayBuffer(12 + 8 + body.length + binChunkSize);
  const view = new DataView(glb);
  view.setUint32(0, 0x46546c67, true);
  view.setUint32(4, 2, true);
  view.setUint32(8, glb.byteLength, true);
  view.setUint32(12, body.length, true);
  view.setUint32(16, 0x4e4f534a, true);
  new Uint8Array(glb, 20).set(body);

  if (binPadded !== undefined) {
    const binStart = 20 + body.length;
    view.setUint32(binStart, binPadded.length, true);
    view.setUint32(binStart + 4, 0x004e4942, true);
    new Uint8Array(glb, binStart + 8).set(binPadded);
  }
  return glb;
}

/**
 * Summary: A minimal single-triangle GLB spanning x,z in [-1, 1] and y in [0, 2].
 * Design: Uncompressed on purpose, so the loader path under test never needs a Draco decoder.
 */
function buildTriangleStatueGlb(): ArrayBuffer {
  const positions = new Float32Array([-1, 0, -1, 1, 0, 1, 0, 2, 0]);
  const bin = new Uint8Array(positions.buffer.slice(0));
  return buildGlb(
    {
      asset: { version: '2.0' },
      scene: 0,
      scenes: [{ nodes: [0] }],
      nodes: [{ mesh: 0 }],
      meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
      accessors: [
        {
          bufferView: 0,
          componentType: 5126,
          count: 3,
          type: 'VEC3',
          min: [-1, 0, -1],
          max: [1, 2, 1],
        },
      ],
      bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: bin.length }],
      buffers: [{ byteLength: bin.length }],
    },
    bin
  );
}

/** Summary: Reads the glTF JSON chunk out of a GLB without decoding any geometry. */
function readGlbJson(absolutePath: string): {
  meshes?: unknown[];
  images?: unknown[];
  extensionsRequired?: string[];
} {
  const buf = readFileSync(absolutePath);
  assert.equal(buf.readUInt32LE(0), 0x46546c67, 'file does not start with the glTF magic');
  const totalLength = buf.readUInt32LE(8);
  let offset = 12;
  while (offset < totalLength) {
    const chunkLength = buf.readUInt32LE(offset);
    const chunkType = buf.readUInt32LE(offset + 4);
    if (chunkType === 0x4e4f534a) {
      return JSON.parse(buf.subarray(offset + 8, offset + 8 + chunkLength).toString('utf8'));
    }
    offset += 8 + chunkLength + ((4 - (chunkLength % 4)) % 4);
  }
  throw new Error('GLB has no JSON chunk');
}
// #endregion

// ======================== GUARD & PARSE TESTS ======================== \\
// #region Guard & Parse Tests
test('getLoadedStatueModel_WhenModelNotLoaded_ShouldThrowInfrastructureCorrupted', () => {
  assert.equal(isStatueModelLoaded('ded_king_skelton'), false);
  assert.throws(() => getLoadedStatueModel('ded_king_skelton'), InfrastructureCorruptedException);
});

test('parseStatueModelGlb_WhenGlbHasNoMeshes_ShouldReject', async () => {
  const emptySceneGlb = buildGlb({ asset: { version: '2.0' }, scenes: [{ nodes: [] }], scene: 0 });

  await assert.rejects(
    parseStatueModelGlb('ded_king_skelton', emptySceneGlb),
    InfrastructureCorruptedException
  );
});
// #endregion

// ======================== SHIPPED ASSET ======================== \\
// #region Shipped Asset
test('shippedStatueGlb_WhenInspected_ShouldBeOneDracoCompressedMeshWithItsTexture', () => {
  const glb = readGlbJson(SHIPPED_STATUE_PATH);

  assert.equal(glb.meshes?.length, 1, 'expected a single statue mesh');
  assert.equal(glb.images?.length, 1, 'expected the statue texture to still be embedded');
  assert.ok(
    (glb.extensionsRequired ?? []).includes('KHR_draco_mesh_compression'),
    'the shipped statue is Draco-compressed; statueAssets must keep its Draco-capable loader'
  );
});
// #endregion

// ======================== LOADING & GROUNDING TESTS ======================== \\
// #region Loading & Grounding Tests
test('loadStatueModel_WhenFirstDownloadFailsThenSucceeds_ShouldRetryAndDeduplicate', async () => {
  // Arrange
  const failing = () => Promise.reject(new Error('offline'));
  await assert.rejects(loadStatueModel('ded_king_skelton', failing));

  let fetches = 0;
  const fetcher = (_id: StatueModelId) => {
    fetches++;
    return Promise.resolve(buildTriangleStatueGlb());
  };

  // Act
  const [first, second] = await Promise.all([
    loadStatueModel('ded_king_skelton', fetcher),
    loadStatueModel('ded_king_skelton', fetcher),
  ]);

  // Assert
  assert.equal(fetches, 1, 'concurrent loads must share one download');
  assert.equal(first, second);
  assert.equal(isStatueModelLoaded('ded_king_skelton'), true);
  assert.equal(getLoadedStatueModel('ded_king_skelton'), first);
  assert.ok(first.bounds.size.y > 0.5);
});

test('createStatueModelInstance_WhenScaled_ShouldSitGroundedAndCentered', () => {
  // Arrange
  const asset = getLoadedStatueModel('ded_king_skelton');

  // Act
  const instance = createStatueModelInstance(asset, { scale: 6.0 });
  instance.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(instance);

  // Assert
  assert.ok(Math.abs(box.min.y) < 1e-3, `Expected grounded min.y near 0, got ${box.min.y}`);
  assert.ok(Math.abs((box.min.x + box.max.x) * 0.5) < 1e-3, 'Expected centered X');
  assert.ok(Math.abs((box.min.z + box.max.z) * 0.5) < 1e-3, 'Expected centered Z');
  assert.ok(box.max.y > 5.0, `Expected scaled statue height > 5m, got ${box.max.y}`);
});
// #endregion
