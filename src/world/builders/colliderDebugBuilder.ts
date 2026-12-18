// ============================================================================
// MODULE: World / Builders / Visual Collider Debug Wireframe Builder
// DESIGN: Toggleable 3D wireframe overlay for AABB boxes, cylinders, doors & stairs
// SUMMARY: Renders color-coded wireframe colliders in the 3D scene to inspect
//          stair corridors, ship walls, building boxes, and obstacle cylinders.
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import * as THREE from 'three';
import {
  getEffectiveSolidBuildingBoxes,
  getHillWatchtowerLocalWalls,
  FORTRESS_DOORS,
  HILL_WATCHTOWERS,
  ROPE_BRIDGE_DEF,
  ropeBridgePointInfoAt,
  CHINESE_FORTRESS_POS,
  SOUTHEAST_HARBOR_POS,
  SOUTHERN_MINE_POS,
  ASTRAL_CITADEL_POS,
  ASTRAL_VAULT_GATE_BOX,
  isAstralVaultUnlocked,
  AURELIAN_ABBEY_POS,
  ABBEY_VAULT_GATE_BOX,
  isAbbeyVaultUnlocked,
  aurelianAbbeyBridgeHeightAt,
  QASR_MIRAJ_POS,
  MIRAJ_VAULT_GATE_BOX,
  isMirajVaultUnlocked,
  mirajEstuaryBridgeHeightAt,
  mirajCausewayHeightAt,
  HRAFNSGORGE_POS,
  HRAFN_VAULT_GATE_BOX,
  isHrafnVaultUnlocked,
  hrafnsgorgeBridgeHeightAt,
  SURYAVANA_POS,
  SURYAVANA_VAULT_GATE_BOX,
  isSuryavanaVaultUnlocked,
  SELA_PETRA_POS,
  SELA_VAULT_GATE_BOX,
  isSelaVaultUnlocked,
  getObstacleColliderMetrics,
  groundHeightAt,
} from '../terrainMath';
import { subscribeHitboxOverridesChanged } from '../domain/hitboxOverrides';
import {
  SHIP_GLB_DECK_METRICS,
  getActiveSailableShip,
  getSailableShipLocalCollisionBoxes,
} from '../systems/sailableShipSystem';
import type { IObstacleCylinder } from '../domain/worldTypes';

// #endregion

// ======================== CONSTANTS & TYPES ======================== \\
// #region Constants & Types
export interface IColliderDebugHandles {
  readonly group: THREE.Group;
  readonly setVisible: (visible: boolean) => boolean;
  readonly toggleVisible: () => boolean;
  readonly toggle: (visible?: boolean) => boolean;
  readonly isVisible: () => boolean;
  readonly syncDynamicColliders?: () => void;
}

/**
 * Summary: Builds a toggleable 3D wireframe group visualizing all physics colliders and stair ramps.
 */
// #endregion

// ======================== PUBLIC BUILDER ======================== \\
// #region Build Collider Debug Wireframes
export function buildColliderDebugWireframes(
  scene: THREE.Scene,
  obstacles: readonly IObstacleCylinder[],
  disposableGeometries: THREE.BufferGeometry[],
  disposableMaterials: THREE.Material[]
): IColliderDebugHandles {
  const group = new THREE.Group();
  group.name = 'ColliderDebugWireframes';
  group.visible = false;

  const boxWireMat = new THREE.MeshBasicMaterial({
    color: 0xff3b30,
    wireframe: true,
    transparent: true,
    opacity: 0.85,
    depthTest: true,
  });
  const stairGuardWireMat = new THREE.MeshBasicMaterial({
    color: 0xff9500,
    wireframe: true,
    transparent: true,
    opacity: 0.92,
    depthTest: true,
  });
  const cylWireMat = new THREE.MeshBasicMaterial({
    color: 0x34c759,
    wireframe: true,
    transparent: true,
    opacity: 0.72,
    depthTest: true,
  });
  const doorWireMat = new THREE.MeshBasicMaterial({
    color: 0x00e5ff,
    wireframe: true,
    transparent: true,
    opacity: 0.9,
    depthTest: true,
  });
  const walkableRampWireMat = new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    wireframe: true,
    transparent: true,
    opacity: 0.88,
    depthTest: true,
  });

  disposableMaterials.push(
    boxWireMat,
    stairGuardWireMat,
    cylWireMat,
    doorWireMat,
    walkableRampWireMat
  );

  const unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  disposableGeometries.push(unitBoxGeo);

  // 1. Effective SOLID_BUILDING_BOXES (Red / Orange for stair guards & ship walls)
  const buildingBoxMeshes: THREE.Mesh[] = [];
  const initialEffectiveBoxes = getEffectiveSolidBuildingBoxes();
  for (let i = 0; i < initialEffectiveBoxes.length; i++) {
    const b = initialEffectiveBoxes[i];
    const cx = (b.minX + b.maxX) * 0.5;
    const cz = (b.minZ + b.maxZ) * 0.5;
    const baseGroundY = groundHeightAt(cx, cz);
    const minY = b.minY !== undefined ? b.minY : baseGroundY - 0.5;
    const maxY = b.maxY !== undefined ? b.maxY : baseGroundY + 8.0;
    const w = Math.max(0.08, b.maxX - b.minX);
    const h = Math.max(0.12, maxY - minY);
    const d = Math.max(0.08, b.maxZ - b.minZ);

    const isStairOrShip =
      b.id.includes('stair') || b.id.includes('galleon') || b.id.includes('harbor');
    const mesh = new THREE.Mesh(unitBoxGeo, isStairOrShip ? stairGuardWireMat : boxWireMat);
    mesh.position.set(cx, minY + h * 0.5, cz);
    mesh.scale.set(w, h, d);
    if (b.yaw) {
      mesh.rotation.y = b.yaw;
    }
    buildingBoxMeshes.push(mesh);
    group.add(mesh);
  }

  // 2. FORTRESS_DOORS (Cyan)
  for (let i = 0; i < FORTRESS_DOORS.length; i++) {
    const d = FORTRESS_DOORS[i];
    const cx = (d.minX + d.maxX) * 0.5;
    const cz = (d.minZ + d.maxZ) * 0.5;
    const minY = d.y ?? groundHeightAt(cx, cz);
    const maxY = minY + 3.6;
    const w = Math.max(0.12, d.maxX - d.minX);
    const h = Math.max(0.2, maxY - minY);
    const depth = Math.max(0.12, d.maxZ - d.minZ);
    const mesh = new THREE.Mesh(unitBoxGeo, doorWireMat);
    mesh.position.set(cx, minY + h * 0.5, cz);
    mesh.scale.set(w, h, depth);
    group.add(mesh);
  }

  // 2b. Aetherwatch Citadel dynamic Sanctuary Vault Gate (Cyan while locked)
  const vaultW = Math.max(0.12, ASTRAL_VAULT_GATE_BOX.maxX - ASTRAL_VAULT_GATE_BOX.minX);
  const vaultH = Math.max(
    0.2,
    (ASTRAL_VAULT_GATE_BOX.maxY ?? ASTRAL_CITADEL_POS.rotundaFloorY + 4.2) -
      (ASTRAL_VAULT_GATE_BOX.minY ?? ASTRAL_CITADEL_POS.rotundaFloorY)
  );
  const vaultD = Math.max(0.12, ASTRAL_VAULT_GATE_BOX.maxZ - ASTRAL_VAULT_GATE_BOX.minZ);
  const astralVaultGateMesh = new THREE.Mesh(unitBoxGeo, doorWireMat);
  astralVaultGateMesh.position.set(
    (ASTRAL_VAULT_GATE_BOX.minX + ASTRAL_VAULT_GATE_BOX.maxX) * 0.5,
    (ASTRAL_VAULT_GATE_BOX.minY ?? ASTRAL_CITADEL_POS.rotundaFloorY) + vaultH * 0.5,
    (ASTRAL_VAULT_GATE_BOX.minZ + ASTRAL_VAULT_GATE_BOX.maxZ) * 0.5
  );
  astralVaultGateMesh.scale.set(vaultW, vaultH, vaultD);
  group.add(astralVaultGateMesh);

  // 2c. Aurelian Sea-Abbey dynamic Tide-Vault Gate (Cyan while locked)
  const abbeyVaultW = Math.max(0.12, ABBEY_VAULT_GATE_BOX.maxX - ABBEY_VAULT_GATE_BOX.minX);
  const abbeyVaultH = Math.max(
    0.2,
    (ABBEY_VAULT_GATE_BOX.maxY ?? AURELIAN_ABBEY_POS.naveFloorY + 4.8) -
      (ABBEY_VAULT_GATE_BOX.minY ?? AURELIAN_ABBEY_POS.naveFloorY)
  );
  const abbeyVaultD = Math.max(0.12, ABBEY_VAULT_GATE_BOX.maxZ - ABBEY_VAULT_GATE_BOX.minZ);
  const abbeyVaultGateMesh = new THREE.Mesh(unitBoxGeo, doorWireMat);
  abbeyVaultGateMesh.position.set(
    (ABBEY_VAULT_GATE_BOX.minX + ABBEY_VAULT_GATE_BOX.maxX) * 0.5,
    (ABBEY_VAULT_GATE_BOX.minY ?? AURELIAN_ABBEY_POS.naveFloorY) + abbeyVaultH * 0.5,
    (ABBEY_VAULT_GATE_BOX.minZ + ABBEY_VAULT_GATE_BOX.maxZ) * 0.5
  );
  abbeyVaultGateMesh.scale.set(abbeyVaultW, abbeyVaultH, abbeyVaultD);
  group.add(abbeyVaultGateMesh);

  // 2d. Qasr Al-Miraj dynamic Al-Khazneh Vault Gate (Cyan while locked)
  const mirajVaultW = Math.max(0.12, MIRAJ_VAULT_GATE_BOX.maxX - MIRAJ_VAULT_GATE_BOX.minX);
  const mirajVaultH = Math.max(
    0.2,
    (MIRAJ_VAULT_GATE_BOX.maxY ?? QASR_MIRAJ_POS.treasuryFloorY + 4.8) -
      (MIRAJ_VAULT_GATE_BOX.minY ?? QASR_MIRAJ_POS.treasuryFloorY)
  );
  const mirajVaultD = Math.max(0.12, MIRAJ_VAULT_GATE_BOX.maxZ - MIRAJ_VAULT_GATE_BOX.minZ);
  const mirajVaultGateMesh = new THREE.Mesh(unitBoxGeo, doorWireMat);
  mirajVaultGateMesh.position.set(
    (MIRAJ_VAULT_GATE_BOX.minX + MIRAJ_VAULT_GATE_BOX.maxX) * 0.5,
    (MIRAJ_VAULT_GATE_BOX.minY ?? QASR_MIRAJ_POS.treasuryFloorY) + mirajVaultH * 0.5,
    (MIRAJ_VAULT_GATE_BOX.minZ + MIRAJ_VAULT_GATE_BOX.maxZ) * 0.5
  );
  mirajVaultGateMesh.scale.set(mirajVaultW, mirajVaultH, mirajVaultD);
  group.add(mirajVaultGateMesh);

  // 2e. Hrafnsgorge dynamic Runic Vault Portcullis Gate (Cyan while locked)
  const hrafnVaultW = Math.max(0.12, HRAFN_VAULT_GATE_BOX.maxX - HRAFN_VAULT_GATE_BOX.minX);
  const hrafnVaultH = Math.max(
    0.2,
    (HRAFN_VAULT_GATE_BOX.maxY ?? HRAFNSGORGE_POS.vaultFloorY + 4.8) -
      (HRAFN_VAULT_GATE_BOX.minY ?? HRAFNSGORGE_POS.vaultFloorY)
  );
  const hrafnVaultD = Math.max(0.12, HRAFN_VAULT_GATE_BOX.maxZ - HRAFN_VAULT_GATE_BOX.minZ);
  const hrafnVaultGateMesh = new THREE.Mesh(unitBoxGeo, doorWireMat);
  hrafnVaultGateMesh.position.set(
    (HRAFN_VAULT_GATE_BOX.minX + HRAFN_VAULT_GATE_BOX.maxX) * 0.5,
    (HRAFN_VAULT_GATE_BOX.minY ?? HRAFNSGORGE_POS.vaultFloorY) + hrafnVaultH * 0.5,
    (HRAFN_VAULT_GATE_BOX.minZ + HRAFN_VAULT_GATE_BOX.maxZ) * 0.5
  );
  hrafnVaultGateMesh.scale.set(hrafnVaultW, hrafnVaultH, hrafnVaultD);
  group.add(hrafnVaultGateMesh);

  // 2f. Suryavana dynamic Garbhagriha Sun-Seal Vault Gate (Cyan while locked)
  const suryavanaVaultW = Math.max(0.12, SURYAVANA_VAULT_GATE_BOX.maxX - SURYAVANA_VAULT_GATE_BOX.minX);
  const suryavanaVaultH = Math.max(
    0.2,
    (SURYAVANA_VAULT_GATE_BOX.maxY ?? SURYAVANA_POS.vaultFloorY + 4.8) -
      (SURYAVANA_VAULT_GATE_BOX.minY ?? SURYAVANA_POS.vaultFloorY)
  );
  const suryavanaVaultD = Math.max(0.12, SURYAVANA_VAULT_GATE_BOX.maxZ - SURYAVANA_VAULT_GATE_BOX.minZ);
  const suryavanaVaultGateMesh = new THREE.Mesh(unitBoxGeo, doorWireMat);
  suryavanaVaultGateMesh.position.set(
    (SURYAVANA_VAULT_GATE_BOX.minX + SURYAVANA_VAULT_GATE_BOX.maxX) * 0.5,
    (SURYAVANA_VAULT_GATE_BOX.minY ?? SURYAVANA_POS.vaultFloorY) + suryavanaVaultH * 0.5,
    (SURYAVANA_VAULT_GATE_BOX.minZ + SURYAVANA_VAULT_GATE_BOX.maxZ) * 0.5
  );
  suryavanaVaultGateMesh.scale.set(suryavanaVaultW, suryavanaVaultH, suryavanaVaultD);
  group.add(suryavanaVaultGateMesh);

  // 2g. Sela-Petra dynamic Betyl Vault Gate (Cyan while locked)
  const selaVaultW = Math.max(0.12, SELA_VAULT_GATE_BOX.maxX - SELA_VAULT_GATE_BOX.minX);
  const selaVaultH = Math.max(
    0.2,
    (SELA_VAULT_GATE_BOX.maxY ?? SELA_PETRA_POS.vaultRoofY - 1.0) -
      (SELA_VAULT_GATE_BOX.minY ?? SELA_PETRA_POS.vaultFloorY)
  );
  const selaVaultD = Math.max(0.12, SELA_VAULT_GATE_BOX.maxZ - SELA_VAULT_GATE_BOX.minZ);
  const selaVaultGateMesh = new THREE.Mesh(unitBoxGeo, doorWireMat);
  selaVaultGateMesh.position.set(
    (SELA_VAULT_GATE_BOX.minX + SELA_VAULT_GATE_BOX.maxX) * 0.5,
    (SELA_VAULT_GATE_BOX.minY ?? SELA_PETRA_POS.vaultFloorY) + selaVaultH * 0.5,
    (SELA_VAULT_GATE_BOX.minZ + SELA_VAULT_GATE_BOX.maxZ) * 0.5
  );
  selaVaultGateMesh.scale.set(selaVaultW, selaVaultH, selaVaultD);
  group.add(selaVaultGateMesh);

  // 3. HILL_WATCHTOWERS walls: the same local walls the physics blocks on (lower deck, and upper deck)
  for (const tw of HILL_WATCHTOWERS) {
    const cosY = Math.cos(tw.yaw);
    const sinY = Math.sin(tw.yaw);
    for (const onUpper of [false, true]) {
      const bottom = onUpper ? tw.deckY : tw.baseY;
      for (const wall of getHillWatchtowerLocalWalls(tw, onUpper, false)) {
        const height = Math.max(0.12, (wall.maxY ?? bottom) - bottom);
        const width = Math.max(0.08, wall.maxX - wall.minX);
        const depth = Math.max(0.08, wall.maxZ - wall.minZ);
        const lx = (wall.minX + wall.maxX) * 0.5;
        const lz = (wall.minZ + wall.maxZ) * 0.5;
        const mesh = new THREE.Mesh(unitBoxGeo, stairGuardWireMat);
        // Same transform as the physics: local (lx, lz) -> world offset via the tower yaw.
        mesh.position.set(tw.x + lx * cosY + lz * sinY, bottom + height * 0.5, tw.z - lx * sinY + lz * cosY);
        mesh.scale.set(width, height, depth);
        mesh.rotation.y = tw.yaw;
        group.add(mesh);
      }
    }
  }

  // 3b. ROPE_BRIDGE_DEF side guardrail colliders (Orange wireframes matching player physics)
  {
    const rbVx = ROPE_BRIDGE_DEF.bx - ROPE_BRIDGE_DEF.ax;
    const rbVz = ROPE_BRIDGE_DEF.bz - ROPE_BRIDGE_DEF.az;
    const rbLen = Math.hypot(rbVx, rbVz);
    const rbYaw = Math.atan2(rbVx, rbVz);
    const rightX = Math.cos(rbYaw);
    const rightZ = -Math.sin(rbYaw);
    const tMin = ROPE_BRIDGE_DEF.deckEdgeT;
    const tMax = 1.0 - tMin;
    const segCount = 24;
    const segLen = ((tMax - tMin) * rbLen) / segCount;
    for (let s = 0; s < segCount; s++) {
      const tMid = tMin + ((s + 0.5) / segCount) * (tMax - tMin);
      const cx = ROPE_BRIDGE_DEF.ax + tMid * rbVx;
      const cz = ROPE_BRIDGE_DEF.az + tMid * rbVz;
      const info = ropeBridgePointInfoAt(cx, cz);
      const cy = info ? info.height : ROPE_BRIDGE_DEF.my;
      for (const sideSign of [-1, 1]) {
        const mesh = new THREE.Mesh(unitBoxGeo, stairGuardWireMat);
        mesh.position.set(cx + sideSign * 1.24 * rightX, cy + 0.58, cz + sideSign * 1.24 * rightZ);
        mesh.scale.set(0.12, 1.16, segLen);
        mesh.rotation.y = rbYaw;
        group.add(mesh);
      }
    }
  }

  // 4. OBSTACLE CYLINDERS (Green — 100% of world obstacles using exact getObstacleColliderMetrics)
  const unitCylGeo = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true);
  disposableGeometries.push(unitCylGeo);
  const maxObs = obstacles.length;
  const obsInstanced = new THREE.InstancedMesh(unitCylGeo, cylWireMat, maxObs);
  obsInstanced.frustumCulled = false;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < maxObs; i++) {
    const o = obstacles[i];
    const gy = groundHeightAt(o.x, o.z);
    const metrics = getObstacleColliderMetrics(o);
    dummy.position.set(o.x, gy + metrics.height * 0.5, o.z);
    dummy.scale.set(metrics.radius, metrics.height, metrics.radius);
    dummy.updateMatrix();
    obsInstanced.setMatrixAt(i, dummy.matrix);
  }
  obsInstanced.count = maxObs;
  obsInstanced.instanceMatrix.needsUpdate = true;
  group.add(obsInstanced);

  // 5. WALKABLE STAIR CORRIDORS & DECKS (Yellow wireframes)
  const addSlopeRampWireframe = (
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    yAtMinZ: number,
    yAtMaxZ: number
  ) => {
    const w = maxX - minX;
    const dz = maxZ - minZ;
    const dy = yAtMaxZ - yAtMinZ;
    const slopeLen = Math.hypot(dz, dy);
    const geo = new THREE.BoxGeometry(w, 0.12, slopeLen);
    disposableGeometries.push(geo);
    const mesh = new THREE.Mesh(geo, walkableRampWireMat);
    mesh.position.set((minX + maxX) * 0.5, (yAtMinZ + yAtMaxZ) * 0.5, (minZ + maxZ) * 0.5);
    mesh.rotation.x = -Math.atan2(dy, dz);
    group.add(mesh);
  };

  // Ship Gangplank (X-aligned slope from x=270.8 y=3.25 to x=276.2 y=3.65, z in 250.1..253.9)
  {
    const gangGeo = new THREE.BoxGeometry(5.4, 0.2, 3.8);
    disposableGeometries.push(gangGeo);
    const gangMesh = new THREE.Mesh(gangGeo, walkableRampWireMat);
    gangMesh.position.set(273.5, 3.45, 252.0);
    gangMesh.rotation.z = Math.atan2(0.4, 5.0);
    group.add(gangMesh);

    const pierGeo = new THREE.BoxGeometry(17.5, 0.35, 6.2);
    disposableGeometries.push(pierGeo);
    const pierMesh = new THREE.Mesh(pierGeo, walkableRampWireMat);
    pierMesh.position.set(262.75, 3.12, 252.0);
    group.add(pierMesh);

    const jettyGeo = new THREE.BoxGeometry(21.2, 0.35, 5.8);
    disposableGeometries.push(jettyGeo);
    const jettyMesh = new THREE.Mesh(jettyGeo, walkableRampWireMat);
    jettyMesh.position.set(264.8, 3.02, 282.0);
    group.add(jettyMesh);

    const jettyApronGeo = new THREE.BoxGeometry(4.4, 0.25, 2.2);
    disposableGeometries.push(jettyApronGeo);
    const jettyApronMesh = new THREE.Mesh(jettyApronGeo, walkableRampWireMat);
    jettyApronMesh.position.set(273.8, 2.83, 285.25);
    group.add(jettyApronMesh);
  }

  // 5b. Live Sailable Ship (ship.glb) rotated colliders & 1F / Forecastle / Stairs / 2F walkable deck wireframes
  const sailableShipDebugGroup = new THREE.Group();
  sailableShipDebugGroup.name = 'SailableShipDebugWireframes';
  const sailableShipBoxMeshes: THREE.Mesh[] = [];
  const defaultBoxes = getSailableShipLocalCollisionBoxes({
    ...getActiveSailableShip(),
    scale: 1.0,
    deckY: 0,
  });
  for (let i = 0; i < defaultBoxes.length; i++) {
    const b = defaultBoxes[i];
    const w = Math.max(0.08, b.maxX - b.minX);
    const h = Math.max(0.12, b.maxY - b.minY);
    const d = Math.max(0.08, b.maxZ - b.minZ);
    const m = new THREE.Mesh(unitBoxGeo, stairGuardWireMat);
    m.position.set((b.minX + b.maxX) * 0.5, b.minY + h * 0.5, (b.minZ + b.maxZ) * 0.5);
    m.scale.set(w, h, d);
    sailableShipBoxMeshes.push(m);
    sailableShipDebugGroup.add(m);
  }
  const addShipWalkPlane = (minX: number, maxX: number, minZ: number, maxZ: number, yMinZ: number, yMaxZ: number) => {
    const dz = maxZ - minZ;
    const dy = yMaxZ - yMinZ;
    const slopeLen = Math.hypot(dz, dy);
    const geo = new THREE.BoxGeometry(maxX - minX, 0.1, slopeLen);
    disposableGeometries.push(geo);
    const mesh = new THREE.Mesh(geo, walkableRampWireMat);
    mesh.position.set((minX + maxX) * 0.5, (yMinZ + yMaxZ) * 0.5, (minZ + maxZ) * 0.5);
    mesh.rotation.x = -Math.atan2(dy, dz);
    sailableShipDebugGroup.add(mesh);
  };
  // Forecastle, 1F Main Deck, Port/Stbd Stairs, and 2F Quarterdeck
  addShipWalkPlane(-2.2, 2.2, SHIP_GLB_DECK_METRICS.forecastleMinBz, SHIP_GLB_DECK_METRICS.forecastleMaxBz, SHIP_GLB_DECK_METRICS.forecastleOffsetY, SHIP_GLB_DECK_METRICS.forecastleOffsetY);
  addShipWalkPlane(-2.95, 2.95, SHIP_GLB_DECK_METRICS.forecastleMaxBz, SHIP_GLB_DECK_METRICS.stairStartBz, 0, 0);
  addShipWalkPlane(-2.85, -SHIP_GLB_DECK_METRICS.stairInnerHalfX, SHIP_GLB_DECK_METRICS.stairStartBz, SHIP_GLB_DECK_METRICS.stairEndBz, 0, SHIP_GLB_DECK_METRICS.quarterdeckOffsetY);
  addShipWalkPlane(SHIP_GLB_DECK_METRICS.stairInnerHalfX, 2.85, SHIP_GLB_DECK_METRICS.stairStartBz, SHIP_GLB_DECK_METRICS.stairEndBz, 0, SHIP_GLB_DECK_METRICS.quarterdeckOffsetY);
  addShipWalkPlane(-2.6, 2.6, SHIP_GLB_DECK_METRICS.quarterdeckStartBz, SHIP_GLB_DECK_METRICS.quarterdeckEndBz, SHIP_GLB_DECK_METRICS.quarterdeckOffsetY, SHIP_GLB_DECK_METRICS.quarterdeckOffsetY);
  group.add(sailableShipDebugGroup);

  let hitboxesDirty = false;
  subscribeHitboxOverridesChanged(() => {
    hitboxesDirty = true;
  });

  const refreshOverriddenWireframes = () => {
    hitboxesDirty = false;
    const effBoxes = getEffectiveSolidBuildingBoxes();
    for (let i = 0; i < effBoxes.length && i < buildingBoxMeshes.length; i++) {
      const b = effBoxes[i];
      const mesh = buildingBoxMeshes[i];
      const cx = (b.minX + b.maxX) * 0.5;
      const cz = (b.minZ + b.maxZ) * 0.5;
      const baseGroundY = groundHeightAt(cx, cz);
      const minY = b.minY !== undefined ? b.minY : baseGroundY - 0.5;
      const maxY = b.maxY !== undefined ? b.maxY : baseGroundY + 8.0;
      const w = Math.max(0.08, b.maxX - b.minX);
      const h = Math.max(0.12, maxY - minY);
      const d = Math.max(0.08, b.maxZ - b.minZ);
      mesh.position.set(cx, minY + h * 0.5, cz);
      mesh.scale.set(w, h, d);
      mesh.rotation.y = b.yaw ?? 0;
    }
    for (let i = 0; i < maxObs; i++) {
      const o = obstacles[i];
      const gy = groundHeightAt(o.x, o.z);
      const metrics = getObstacleColliderMetrics(o);
      dummy.position.set(o.x, gy + metrics.height * 0.5, o.z);
      dummy.scale.set(metrics.radius, metrics.height, metrics.radius);
      dummy.updateMatrix();
      obsInstanced.setMatrixAt(i, dummy.matrix);
    }
    obsInstanced.instanceMatrix.needsUpdate = true;

    const refreshedShipBoxes = getSailableShipLocalCollisionBoxes({
      ...getActiveSailableShip(),
      scale: 1.0,
      deckY: 0,
    });
    for (let i = 0; i < refreshedShipBoxes.length && i < sailableShipBoxMeshes.length; i++) {
      const b = refreshedShipBoxes[i];
      const m = sailableShipBoxMeshes[i];
      const w = Math.max(0.08, b.maxX - b.minX);
      const h = Math.max(0.12, b.maxY - b.minY);
      const d = Math.max(0.08, b.maxZ - b.minZ);
      m.position.set((b.minX + b.maxX) * 0.5, b.minY + h * 0.5, (b.minZ + b.maxZ) * 0.5);
      m.scale.set(w, h, d);
    }
  };

  const syncDynamicColliders = () => {
    if (hitboxesDirty) {
      refreshOverriddenWireframes();
    }
    astralVaultGateMesh.visible = !isAstralVaultUnlocked();
    abbeyVaultGateMesh.visible = !isAbbeyVaultUnlocked();
    mirajVaultGateMesh.visible = !isMirajVaultUnlocked();
    hrafnVaultGateMesh.visible = !isHrafnVaultUnlocked();
    suryavanaVaultGateMesh.visible = !isSuryavanaVaultUnlocked();
    selaVaultGateMesh.visible = !isSelaVaultUnlocked();
    const activeShip = getActiveSailableShip();
    sailableShipDebugGroup.visible = activeShip.spawned;
    if (activeShip.spawned) {
      sailableShipDebugGroup.position.set(activeShip.x, activeShip.deckY, activeShip.z);
      sailableShipDebugGroup.rotation.y = activeShip.yaw;
      sailableShipDebugGroup.scale.set(activeShip.scale || 1.0, 1.0, activeShip.scale || 1.0);
    }
  };
  syncDynamicColliders();

  // Ship Quarterdeck Port & Starboard Stairs (z: 254.5..259.5, y: 3.65..6.65)
  const shipX = SOUTHEAST_HARBOR_POS.shipX;
  addSlopeRampWireframe(shipX - 5.65, shipX - 3.45, 254.5, 259.5, 3.65, 6.65);
  addSlopeRampWireframe(shipX + 3.45, shipX + 5.65, 254.5, 259.5, 3.65, 6.65);

  // Fortress Grand Approach Stairs & Main Hall Interior Stairs
  const fz = CHINESE_FORTRESS_POS.z - -170;
  const fy = CHINESE_FORTRESS_POS.summitHeight - 26.0;
  addSlopeRampWireframe(-4.2, 4.2, -122 + fz, -78 + fz, 26.0 + fy, 12.2 + fy);
  addSlopeRampWireframe(13.55, 18.5, -206 + fz, -194 + fz, 34.15 + fy, 26.35 + fy);
  addSlopeRampWireframe(-38.6, -35.15, -167.5 + fz, -159.5 + fz, 31.6 + fy, 26.3 + fy);
  addSlopeRampWireframe(35.15, 38.6, -167.5 + fz, -159.5 + fz, 31.6 + fy, 26.3 + fy);

  // Southern Mine Walkable Entrance Steps, Grand Entry Stairs, Scaffolding Stairs, Grand Descent, and Great Bridge
  const mx = SOUTHERN_MINE_POS.x;
  const mz = SOUTHERN_MINE_POS.entranceZ;
  const mfY = SOUTHERN_MINE_POS.cavernFloorY;
  const moriaY = SOUTHERN_MINE_POS.moriaHallFloorY;
  // Entrance threshold steps (lz: 4..8, y: 2.65 -> 1.45) & Grand Entry Stairs (lz: 20..44, y: 1.45 -> -9.35)
  addSlopeRampWireframe(mx - 4.0, mx + 4.0, mz + 4.0, mz + 8.0, SOUTHERN_MINE_POS.entranceY, 1.45);
  addSlopeRampWireframe(mx - 4.0, mx + 4.0, mz + 20.0, mz + 44.0, 1.45, mfY);
  // 2nd-Floor Toolsmith Mezzanine Stairs (`hub-scaffolding-stairs`, lx: -22..-16, lz: 38..50)
  addSlopeRampWireframe(mx - 22.0, mx - 16.0, mz + 38.0, mz + 50.0, -4.85, mfY);
  // Grand Descent Flights A, B, C (lx: -7..7, lz: 122..192)
  addSlopeRampWireframe(mx - 7.0, mx + 7.0, mz + 122.0, mz + 140.0, mfY, -18.35);
  addSlopeRampWireframe(mx - 7.0, mx + 7.0, mz + 146.0, mz + 166.0, -18.35, -27.35);
  addSlopeRampWireframe(mx - 7.0, mx + 7.0, mz + 172.0, mz + 192.0, -27.35, moriaY);
  // Great Bridge across the Deep Chasm (lx: -3.5..3.5, lz: 204..294)
  addSlopeRampWireframe(mx - 3.5, mx + 3.5, mz + 204.0, mz + 294.0, moriaY, moriaY);

  // Aetherwatch Citadel Arched Viaduct Bridge & Twin Ceremonial Staircases
  {
    const bridgeSegs = 6;
    const z0 = ASTRAL_CITADEL_POS.bridgeStartZ;
    const z1 = ASTRAL_CITADEL_POS.bridgeEndZ;
    const bMinX = ASTRAL_CITADEL_POS.x - ASTRAL_CITADEL_POS.bridgeHalfW;
    const bMaxX = ASTRAL_CITADEL_POS.x + ASTRAL_CITADEL_POS.bridgeHalfW;
    const dz = (z1 - z0) / bridgeSegs;
    for (let i = 0; i < bridgeSegs; i++) {
      const tA = i / bridgeSegs;
      const tB = (i + 1) / bridgeSegs;
      const zA = z0 + i * dz;
      const zB = zA + dz;
      const yA =
        ASTRAL_CITADEL_POS.approachY +
        tA * (ASTRAL_CITADEL_POS.courtyardY - ASTRAL_CITADEL_POS.approachY) +
        Math.sin(Math.PI * tA) * ASTRAL_CITADEL_POS.bridgeCrownLift;
      const yB =
        ASTRAL_CITADEL_POS.approachY +
        tB * (ASTRAL_CITADEL_POS.courtyardY - ASTRAL_CITADEL_POS.approachY) +
        Math.sin(Math.PI * tB) * ASTRAL_CITADEL_POS.bridgeCrownLift;
      addSlopeRampWireframe(bMinX, bMaxX, zB, zA, yB, yA);
    }
    addSlopeRampWireframe(
      ASTRAL_CITADEL_POS.westStairMinX,
      ASTRAL_CITADEL_POS.westStairMaxX,
      ASTRAL_CITADEL_POS.stairTopZ,
      ASTRAL_CITADEL_POS.stairFootZ,
      ASTRAL_CITADEL_POS.upperGalleryY,
      ASTRAL_CITADEL_POS.courtyardY
    );
    addSlopeRampWireframe(
      ASTRAL_CITADEL_POS.eastStairMinX,
      ASTRAL_CITADEL_POS.eastStairMaxX,
      ASTRAL_CITADEL_POS.stairTopZ,
      ASTRAL_CITADEL_POS.stairFootZ,
      ASTRAL_CITADEL_POS.upperGalleryY,
      ASTRAL_CITADEL_POS.courtyardY
    );
  }

  // Aurelian Sea-Abbey Sea-Viaduct Bridge, Coastal Stairs, Rampart Stair & Grand Degre Stair
  {
    const P = AURELIAN_ABBEY_POS;
    const bridgeSegs = 8;
    const dxB = (P.bridgeEndX - P.bridgeStartX) / bridgeSegs;
    for (let i = 0; i < bridgeSegs; i++) {
      const xA = P.bridgeStartX + i * dxB;
      const xB = xA + dxB;
      const yA = aurelianAbbeyBridgeHeightAt(xA) ?? P.courtyardY;
      const yB = aurelianAbbeyBridgeHeightAt(xB) ?? P.courtyardY;
      const segGeo = new THREE.BoxGeometry(Math.hypot(dxB, yB - yA), 0.14, P.bridgeHalfW * 2);
      disposableGeometries.push(segGeo);
      const mesh = new THREE.Mesh(segGeo, walkableRampWireMat);
      mesh.position.set((xA + xB) * 0.5, (yA + yB) * 0.5, P.z);
      mesh.rotation.z = Math.atan2(yB - yA, dxB);
      group.add(mesh);
    }
    addSlopeRampWireframe(P.coastalStairMinX, P.coastalStairMaxX, P.coastalStairTopZ, P.coastalStairFootZ, P.courtyardY, P.nymphaeumY);
    addSlopeRampWireframe(P.quayStairXMin, P.quayStairXMax, P.quayStairTopZ, P.quayStairFootZ, P.nymphaeumY, P.quayY);
    addSlopeRampWireframe(P.rampartStairXMin, P.rampartStairXMax, P.rampartStairTopZ, P.rampartStairFootZ, P.rampartY, P.courtyardY);
    const gdLen = Math.hypot(P.grandDegreMaxX - P.grandDegreMinX, P.cloisterY - P.courtyardY);
    const gdGeo = new THREE.BoxGeometry(gdLen, 0.14, P.grandDegreMaxZ - P.grandDegreMinZ);
    disposableGeometries.push(gdGeo);
    const gdMesh = new THREE.Mesh(gdGeo, walkableRampWireMat);
    gdMesh.position.set((P.grandDegreMinX + P.grandDegreMaxX) * 0.5, (P.courtyardY + P.cloisterY) * 0.5, P.z);
    gdMesh.rotation.z = Math.atan2(P.cloisterY - P.courtyardY, P.grandDegreMaxX - P.grandDegreMinX);
    group.add(gdMesh);
  }

  // Qasr Al-Miraj Estuary Arch Bridge, Sea-Aqueduct Causeway, South Descent Stair, East Quay Stair & Treasury Podium Stair
  {
    const P = QASR_MIRAJ_POS;
    const estSegs = 6;
    const dxEst = (P.estuaryBridgeEndX - P.estuaryBridgeStartX) / estSegs;
    for (let i = 0; i < estSegs; i++) {
      const xA = P.estuaryBridgeStartX + i * dxEst;
      const xB = xA + dxEst;
      const yA = mirajEstuaryBridgeHeightAt(xA) ?? P.estuaryBridgeStartY;
      const yB = mirajEstuaryBridgeHeightAt(xB) ?? P.estuaryBridgeEndY;
      const segGeo = new THREE.BoxGeometry(Math.hypot(dxEst, yB - yA), 0.14, P.estuaryBridgeHalfW * 2);
      disposableGeometries.push(segGeo);
      const mesh = new THREE.Mesh(segGeo, walkableRampWireMat);
      mesh.position.set((xA + xB) * 0.5, (yA + yB) * 0.5, P.estuaryBridgeZ);
      mesh.rotation.z = Math.atan2(yB - yA, dxEst);
      group.add(mesh);
    }
    const seaSegs = 8;
    const dxSea = (P.bridgeEndX - P.bridgeStartX) / seaSegs;
    for (let i = 0; i < seaSegs; i++) {
      const xA = P.bridgeStartX + i * dxSea;
      const xB = xA + dxSea;
      const yA = mirajCausewayHeightAt(xA) ?? P.forecourtY;
      const yB = mirajCausewayHeightAt(xB) ?? P.courtyardY;
      const segGeo = new THREE.BoxGeometry(Math.hypot(dxSea, yB - yA), 0.14, P.bridgeHalfW * 2);
      disposableGeometries.push(segGeo);
      const mesh = new THREE.Mesh(segGeo, walkableRampWireMat);
      mesh.position.set((xA + xB) * 0.5, (yA + yB) * 0.5, P.z);
      mesh.rotation.z = Math.atan2(yB - yA, dxSea);
      group.add(mesh);
    }
    addSlopeRampWireframe(
      P.southStairMinX,
      P.southStairMaxX,
      P.southStairTopZ,
      P.southStairFootZ,
      P.courtyardY,
      P.paradeisosY
    );
    const quayLen = Math.hypot(P.quayStairMaxX - P.quayStairMinX, P.quayY - P.paradeisosY);
    const quayRampGeo = new THREE.BoxGeometry(quayLen, 0.14, P.quayStairMaxZ - P.quayStairMinZ);
    disposableGeometries.push(quayRampGeo);
    const quayRampMesh = new THREE.Mesh(quayRampGeo, walkableRampWireMat);
    quayRampMesh.position.set(
      (P.quayStairMinX + P.quayStairMaxX) * 0.5,
      (P.paradeisosY + P.quayY) * 0.5,
      (P.quayStairMinZ + P.quayStairMaxZ) * 0.5
    );
    quayRampMesh.rotation.z = Math.atan2(P.quayY - P.paradeisosY, P.quayStairMaxX - P.quayStairMinX);
    group.add(quayRampMesh);
  }

  // Hrafnsgorge Suspended Gorge Bridge, North Switchback Stairs & East Cliff Stair
  {
    const P = HRAFNSGORGE_POS;
    const hrafnSegs = 8;
    const dzBridge = (P.bridgeStartZ - P.bridgeEndZ) / hrafnSegs;
    for (let i = 0; i < hrafnSegs; i++) {
      const zA = P.bridgeEndZ + i * dzBridge;
      const zB = zA + dzBridge;
      const yA = hrafnsgorgeBridgeHeightAt(zA) ?? P.forecourtY;
      const yB = hrafnsgorgeBridgeHeightAt(zB) ?? P.plazaY;
      const segGeo = new THREE.BoxGeometry(P.bridgeHalfW * 2, 0.14, Math.hypot(dzBridge, yB - yA));
      disposableGeometries.push(segGeo);
      const mesh = new THREE.Mesh(segGeo, walkableRampWireMat);
      mesh.position.set(P.x, (yA + yB) * 0.5, (zA + zB) * 0.5);
      mesh.rotation.x = -Math.atan2(yB - yA, dzBridge);
      group.add(mesh);
    }
    addSlopeRampWireframe(
      P.stair1MinX,
      P.stair1MaxX,
      P.stair1TopZ,
      P.stair1FootZ,
      P.plazaY,
      P.midLandingY
    );
    const stair2Len = Math.hypot(P.stair2MaxX - P.stair2MinX, P.midLandingY - P.pierY);
    const stair2Geo = new THREE.BoxGeometry(stair2Len, 0.14, P.stair2MaxZ - P.stair2MinZ);
    disposableGeometries.push(stair2Geo);
    const stair2Mesh = new THREE.Mesh(stair2Geo, walkableRampWireMat);
    stair2Mesh.position.set(
      (P.stair2MinX + P.stair2MaxX) * 0.5,
      (P.pierY + P.midLandingY) * 0.5,
      (P.stair2MinZ + P.stair2MaxZ) * 0.5
    );
    stair2Mesh.rotation.z = Math.atan2(P.midLandingY - P.pierY, P.stair2MaxX - P.stair2MinX);
    group.add(stair2Mesh);

    const eastLen = Math.hypot(P.eastStairMaxX - P.eastStairMinX, P.galleryY - P.plazaY);
    const eastGeo = new THREE.BoxGeometry(eastLen, 0.14, P.eastStairMaxZ - P.eastStairMinZ);
    disposableGeometries.push(eastGeo);
    const eastMesh = new THREE.Mesh(eastGeo, walkableRampWireMat);
    eastMesh.position.set(
      (P.eastStairMinX + P.eastStairMaxX) * 0.5,
      (P.plazaY + P.galleryY) * 0.5,
      (P.eastStairMinZ + P.eastStairMaxZ) * 0.5
    );
    eastMesh.rotation.z = Math.atan2(P.galleryY - P.plazaY, P.eastStairMaxX - P.eastStairMinX);
    group.add(eastMesh);
  }

  // Suryavana East Ceremonial Ramp & Samrat Yantra Sundial Gnomon Staircase
  {
    const P = SURYAVANA_POS;
    const rampLen = Math.hypot(P.rampFootX - P.rampTopX, P.plazaY - P.rampFootY);
    const rampGeo = new THREE.BoxGeometry(rampLen, 0.14, P.rampHalfW * 2);
    disposableGeometries.push(rampGeo);
    const rampMesh = new THREE.Mesh(rampGeo, walkableRampWireMat);
    rampMesh.position.set((P.rampTopX + P.rampFootX) * 0.5, (P.rampFootY + P.plazaY) * 0.5, P.z);
    rampMesh.rotation.z = Math.atan2(P.rampFootY - P.plazaY, P.rampFootX - P.rampTopX);
    group.add(rampMesh);

    const sunLen = Math.hypot(P.sundialStartX - P.sundialTopX, P.sundialSummitY - P.plazaY);
    const sunGeo = new THREE.BoxGeometry(sunLen, 0.14, P.sundialHalfW * 2);
    disposableGeometries.push(sunGeo);
    const sunMesh = new THREE.Mesh(sunGeo, walkableRampWireMat);
    sunMesh.position.set((P.sundialTopX + P.sundialStartX) * 0.5, (P.plazaY + P.sundialSummitY) * 0.5, P.z);
    sunMesh.rotation.z = Math.atan2(P.plazaY - P.sundialSummitY, P.sundialStartX - P.sundialTopX);
    group.add(sunMesh);
  }

  // Sela-Petra Al-Khazneh Stylobate Steps & North Cliff Switchback Stairs
  {
    const P = SELA_PETRA_POS;
    const styLen = Math.hypot(P.stylobateStartX - P.stylobateEndX, P.hallFloorY - P.plazaY);
    const styGeo = new THREE.BoxGeometry(styLen, 0.14, P.stylobateMaxZ - P.stylobateMinZ);
    disposableGeometries.push(styGeo);
    const styMesh = new THREE.Mesh(styGeo, walkableRampWireMat);
    styMesh.position.set((P.stylobateEndX + P.stylobateStartX) * 0.5, (P.plazaY + P.hallFloorY) * 0.5, (P.stylobateMinZ + P.stylobateMaxZ) * 0.5);
    styMesh.rotation.z = Math.atan2(P.plazaY - P.hallFloorY, P.stylobateStartX - P.stylobateEndX);
    group.add(styMesh);

    addSlopeRampWireframe(
      P.stair1MinX,
      P.stair1MaxX,
      P.stair1TopZ,
      P.stair1FootZ,
      P.midLandingY,
      P.plazaY
    );

    const stair2Len = Math.hypot(P.stair2StartX - P.stair2EndX, P.deirY - P.midLandingY);
    const stair2Geo = new THREE.BoxGeometry(stair2Len, 0.14, P.stair2MaxZ - P.stair2MinZ);
    disposableGeometries.push(stair2Geo);
    const stair2Mesh = new THREE.Mesh(stair2Geo, walkableRampWireMat);
    stair2Mesh.position.set(
      (P.stair2EndX + P.stair2StartX) * 0.5,
      (P.midLandingY + P.deirY) * 0.5,
      (P.stair2MinZ + P.stair2MaxZ) * 0.5
    );
    stair2Mesh.rotation.z = Math.atan2(P.midLandingY - P.deirY, P.stair2StartX - P.stair2EndX);
    group.add(stair2Mesh);
  }

  scene.add(group);

  return {
    group,
    setVisible: (visible: boolean) => {
      group.visible = Boolean(visible);
      if (group.visible) syncDynamicColliders();
      return group.visible;
    },
    toggleVisible: () => {
      group.visible = !group.visible;
      if (group.visible) syncDynamicColliders();
      return group.visible;
    },
    toggle: (visible?: boolean) => {
      group.visible = visible !== undefined ? Boolean(visible) : !group.visible;
      if (group.visible) syncDynamicColliders();
      return group.visible;
    },
    isVisible: () => group.visible,
    syncDynamicColliders,
  };
}
// #endregion
