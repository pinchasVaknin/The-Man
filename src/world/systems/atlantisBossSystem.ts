// ============================================================================
// MODULE: World / Systems / Atlantis Boss System
// DESIGN: Manages Lord Thalassar, Sovereign Boss of the Dry Domed Atlantis Arena (SRP)
// SUMMARY: Spawns the colossal trident-wielding Atlantean Boss seated on his North Arena
//          Throne inside the protective Force-Dome, animates melee combos & radial tidal
//          shockwaves when challenged, handles sword/arrow damage, and unlocks the Vault.
// ============================================================================

import * as THREE from 'three';
import {
  ATLANTIS_THRONE_DAIS,
  RUINED_ATLANTIS_POS,
  isInsideAtlantisDryDome,
  setAtlantisBossDefeated,
} from '../domain/landmarksRegistry';
import { createReadyWarriorMonk, WarriorMonk } from '../models/Characters/WarriorMonk_Complete';
import type { IPlayerState } from '../domain/worldTypes';

export interface IAtlantisBossHudInfo {
  readonly id: number;
  readonly name: string;
  readonly level: number;
  readonly hp: number;
  readonly maxHp: number;
  readonly isBoss: boolean;
  readonly isSubdued: boolean;
}

export interface IAtlantisBossHitResult {
  readonly hp: number;
  readonly maxHp: number;
  readonly defeatedNow: boolean;
  readonly statusMessage: string;
}

interface IAtlantisBossRuntime {
  ctrl: WarriorMonk;
  group: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
  shockwaveRing: THREE.Mesh;
  shockwaveMat: THREE.MeshBasicMaterial;
  x: number;
  y: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  level: number;
  isDead: boolean;
  isAggro: boolean;
  isSeated: boolean;
  hitFlashTimer: number;
  hitBarTimer: number;
  attackCooldown: number;
  attackWindowTimer: number;
  attackHitDelivered: boolean;
  currentClip: 'attack1' | 'attack2' | 'attack3' | 'staff_spin';
  comboIndex: number;
  shockwaveTimer: number;
  shockwaveRadius: number;
  shockwaveHitDelivered: boolean;
  playerDamageCooldown: number;
  deathElapsed: number;
}

const BOSS_SCALE = 2.35;
const BOSS_MAX_HP = 950;
const BOSS_HIT_RADIUS = 2.35;
const BOSS_HIT_HEIGHT = 4.35;
const BOSS_MOVE_SPEED = 5.6;
const BOSS_ARENA_LIMIT_R = RUINED_ATLANTIS_POS.innerArenaRadius - 2.6;
const BOSS_ENGAGE_RADIUS = 35.0;

let activeBoss: IAtlantisBossRuntime | null = null;

function rotateAngleToward(current: number, target: number, maxStep: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  if (Math.abs(diff) <= maxStep) return target;
  return current + Math.sign(diff) * maxStep;
}

function buildSovereignTridentAttachment(
  disposables: { geometries: THREE.BufferGeometry[]; materials: THREE.Material[] }
): THREE.Group {
  const trident = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.22,
    metalness: 0.85,
    emissive: new THREE.Color(0x92400e),
    emissiveIntensity: 0.35,
  });
  const cyanMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.16,
    metalness: 0.2,
    emissive: new THREE.Color(0x06b6d4),
    emissiveIntensity: 1.5,
  });
  disposables.materials.push(goldMat, cyanMat);

  const shaftGeo = new THREE.CylinderGeometry(0.032, 0.036, 1.85, 8);
  const crossGeo = new THREE.BoxGeometry(0.38, 0.055, 0.055);
  const prongGeo = new THREE.ConeGeometry(0.042, 0.34, 6);
  const orbGeo = new THREE.OctahedronGeometry(0.065, 0);
  disposables.geometries.push(shaftGeo, crossGeo, prongGeo, orbGeo);

  const shaft = new THREE.Mesh(shaftGeo, goldMat);
  shaft.position.set(0, 0.35, 0);
  const cross = new THREE.Mesh(crossGeo, goldMat);
  cross.position.set(0, 1.24, 0);
  const orb = new THREE.Mesh(orbGeo, cyanMat);
  orb.position.set(0, 1.17, 0);

  trident.add(shaft, cross, orb);
  for (const ox of [-0.15, 0, 0.15]) {
    const prong = new THREE.Mesh(prongGeo, ox === 0 ? cyanMat : goldMat);
    prong.position.set(ox, ox === 0 ? 1.44 : 1.38, 0);
    if (ox === 0) prong.scale.set(1.1, 1.25, 1.1);
    trident.add(prong);
  }
  return trident;
}

function buildSovereignCrownAttachment(
  disposables: { geometries: THREE.BufferGeometry[]; materials: THREE.Material[] }
): THREE.Group {
  const crown = new THREE.Group();
  const crownGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.24,
    metalness: 0.86,
    emissive: new THREE.Color(0x78350f),
    emissiveIntensity: 0.3,
  });
  const gemMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: new THREE.Color(0x06b6d4),
    emissiveIntensity: 1.6,
    roughness: 0.15,
  });
  disposables.materials.push(crownGoldMat, gemMat);

  const bandGeo = new THREE.TorusGeometry(0.115, 0.018, 6, 14);
  bandGeo.rotateX(Math.PI / 2);
  const spikeGeo = new THREE.ConeGeometry(0.022, 0.095, 5);
  const frontGemGeo = new THREE.OctahedronGeometry(0.028, 0);
  disposables.geometries.push(bandGeo, spikeGeo, frontGemGeo);

  const band = new THREE.Mesh(bandGeo, crownGoldMat);
  crown.add(band);
  for (let i = 0; i < 5; i++) {
    const a = ((i - 2) / 5) * Math.PI * 1.15;
    const spike = new THREE.Mesh(spikeGeo, crownGoldMat);
    spike.position.set(Math.sin(a) * 0.105, 0.048, Math.cos(a) * 0.105);
    if (i === 2) spike.scale.set(1.25, 1.35, 1.25);
    crown.add(spike);
  }
  const gem = new THREE.Mesh(frontGemGeo, gemMat);
  gem.position.set(0, 0.032, 0.12);
  crown.add(gem);
  return crown;
}

/**
 * Summary: Clears the active boss handle on world scene rebuild.
 */
export function clearAtlantisBossSystem(): void {
  activeBoss = null;
}

/**
 * Summary: Resets Lord Thalassar back to seated throne state at full HP (used on game reset / mode switch).
 */
export function resetAtlantisBossState(): void {
  setAtlantisBossDefeated(false);
  if (!activeBoss) return;
  activeBoss.x = ATLANTIS_THRONE_DAIS.x;
  activeBoss.y = ATLANTIS_THRONE_DAIS.topY + 0.25;
  activeBoss.z = ATLANTIS_THRONE_DAIS.z;
  activeBoss.yaw = ATLANTIS_THRONE_DAIS.facingYaw;
  activeBoss.hp = activeBoss.maxHp;
  activeBoss.isDead = false;
  activeBoss.isAggro = false;
  activeBoss.isSeated = true;
  activeBoss.hitFlashTimer = 0;
  activeBoss.hitBarTimer = 0;
  activeBoss.attackCooldown = 0;
  activeBoss.attackWindowTimer = 0;
  activeBoss.attackHitDelivered = false;
  activeBoss.shockwaveTimer = 0;
  activeBoss.shockwaveRadius = 0;
  activeBoss.shockwaveHitDelivered = false;
  activeBoss.playerDamageCooldown = 0;
  activeBoss.deathElapsed = 0;
  activeBoss.shockwaveRing.visible = false;
  activeBoss.bodyMat.emissive.setHex(0x063b5c);
  activeBoss.bodyMat.emissiveIntensity = 0.25;
  activeBoss.ctrl.driveRootMotion = false;
  activeBoss.ctrl.speed = 0;
  activeBoss.ctrl.setState('sit', 0);
  activeBoss.ctrl.update(2.0);
  activeBoss.group.position.set(activeBoss.x, activeBoss.y, activeBoss.z);
  activeBoss.group.rotation.y = activeBoss.yaw;
}

/**
 * Summary: Initializes Lord Thalassar inside the Dry Domed Atlantis Colosseum Arena.
 */
export function initAtlantisBoss(
  parentGroup: THREE.Group,
  isSoftwareGl: boolean,
  disposables: { geometries: THREE.BufferGeometry[]; materials: THREE.Material[] }
): void {
  activeBoss = null;
  setAtlantisBossDefeated(false);

  let ctrl: WarriorMonk;
  try {
    ctrl = createReadyWarriorMonk({
      initialState: 'sit',
      weaponVisible: false,
      scale: BOSS_SCALE,
      castShadow: !isSoftwareGl,
      receiveShadow: !isSoftwareGl,
      driveRootMotion: false,
    });
  } catch {
    return;
  }

  const baseMat = ctrl.skinnedMesh.material as THREE.MeshStandardMaterial;
  const bossMat = baseMat.clone();
  bossMat.color.setHex(0x7dd3fc);
  bossMat.emissive.setHex(0x063b5c);
  bossMat.emissiveIntensity = 0.25;
  bossMat.roughness = 0.42;
  bossMat.metalness = 0.24;
  ctrl.skinnedMesh.material = bossMat;
  disposables.materials.push(bossMat);

  if (ctrl.weaponNode) {
    const trident = buildSovereignTridentAttachment(disposables);
    trident.position.set(0, -0.18, 0);
    ctrl.weaponNode.add(trident);
  }
  const headBone = ctrl.bones[5];
  if (headBone) {
    const crown = buildSovereignCrownAttachment(disposables);
    crown.position.set(0, 0.14, 0.01);
    headBone.add(crown);
  }

  // Cyan Tidal Shockwave Ring for whirlpool trident slam
  const shockGeo = new THREE.RingGeometry(0.75, 1.0, 36);
  shockGeo.rotateX(-Math.PI / 2);
  const shockMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  disposables.geometries.push(shockGeo);
  disposables.materials.push(shockMat);

  const shockRing = new THREE.Mesh(shockGeo, shockMat);
  shockRing.visible = false;
  shockRing.position.set(0, RUINED_ATLANTIS_POS.arenaFloorY + 0.12, 0);
  parentGroup.add(shockRing);

  // Position relative to parentGroup (which is at ATLANTIS center (980, 0, 420))
  const localX = ATLANTIS_THRONE_DAIS.localX;
  const localY = ATLANTIS_THRONE_DAIS.topY + 0.25;
  const localZ = ATLANTIS_THRONE_DAIS.localZ;

  ctrl.group.position.set(localX, localY, localZ);
  ctrl.group.rotation.y = ATLANTIS_THRONE_DAIS.facingYaw;
  ctrl.update(2.2); // Settle immediately into seated pose on frame 0
  parentGroup.add(ctrl.group);

  activeBoss = {
    ctrl,
    group: ctrl.group,
    bodyMat: bossMat,
    shockwaveRing: shockRing,
    shockwaveMat: shockMat,
    x: ATLANTIS_THRONE_DAIS.x,
    y: localY,
    z: ATLANTIS_THRONE_DAIS.z,
    yaw: ATLANTIS_THRONE_DAIS.facingYaw,
    hp: BOSS_MAX_HP,
    maxHp: BOSS_MAX_HP,
    level: 12,
    isDead: false,
    isAggro: false,
    isSeated: true,
    hitFlashTimer: 0,
    hitBarTimer: 0,
    attackCooldown: 1.0,
    attackWindowTimer: 0,
    attackHitDelivered: false,
    currentClip: 'attack1',
    comboIndex: 0,
    shockwaveTimer: 0,
    shockwaveRadius: 0,
    shockwaveHitDelivered: false,
    playerDamageCooldown: 0,
    deathElapsed: 0,
  };
}

function applyBossDamage(dmg: number): IAtlantisBossHitResult | null {
  if (!activeBoss || activeBoss.isDead) return null;
  const b = activeBoss;
  b.isAggro = true;
  b.isSeated = false;
  b.hitFlashTimer = 0.16;
  b.hitBarTimer = 9.0;
  b.hp = Math.max(0, b.hp - Math.max(1, dmg));

  let defeatedNow = false;
  if (b.hp <= 0) {
    b.isDead = true;
    b.deathElapsed = 0;
    b.ctrl.speed = 0;
    b.ctrl.setState('death', 0.14);
    b.shockwaveRing.visible = false;
    setAtlantisBossDefeated(true);
    defeatedNow = true;
  }

  return {
    hp: b.hp,
    maxHp: b.maxHp,
    defeatedNow,
    statusMessage: defeatedNow
      ? 'Lord Thalassar Defeated! Sovereign Abyssal Vault Unlocked!'
      : `Lord Thalassar (${Math.ceil(b.hp)}/${b.maxHp})`,
  };
}

/**
 * Summary: Checks if a melee sword sample point strikes Lord Thalassar inside the Arena.
 */
export function checkSwordHitAtlantisBoss(
  sx: number,
  sy: number,
  sz: number,
  dmg: number,
  isHeavy: boolean
): IAtlantisBossHitResult | null {
  if (!activeBoss || activeBoss.isDead) return null;
  const b = activeBoss;
  const horiz = Math.hypot(sx - b.x, sz - b.z);
  const pad = isHeavy ? 0.55 : 0.25;
  if (horiz <= BOSS_HIT_RADIUS + pad && sy >= b.y - 0.35 && sy <= b.y + BOSS_HIT_HEIGHT) {
    return applyBossDamage(dmg);
  }
  return null;
}

/**
 * Summary: Checks if an arrow flight point strikes Lord Thalassar inside the Arena.
 */
export function checkArrowHitAtlantisBoss(
  ax: number,
  ay: number,
  az: number,
  dmg: number
): IAtlantisBossHitResult | null {
  if (!activeBoss || activeBoss.isDead) return null;
  const b = activeBoss;
  const horiz = Math.hypot(ax - b.x, az - b.z);
  if (horiz <= BOSS_HIT_RADIUS && ay >= b.y - 0.25 && ay <= b.y + BOSS_HIT_HEIGHT) {
    return applyBossDamage(dmg);
  }
  return null;
}

/**
 * Summary: Returns HUD boss bar telemetry while engaging Lord Thalassar or inside the Dry Dome Arena.
 */
export function findActiveAtlantisBoss(
  playerX?: number,
  playerY?: number,
  playerZ?: number
): IAtlantisBossHudInfo | null {
  if (!activeBoss) return null;
  const b = activeBoss;
  if (b.isDead && b.hitBarTimer <= 0.1) return null;

  const insideArena =
    playerX !== undefined &&
    playerY !== undefined &&
    playerZ !== undefined &&
    isInsideAtlantisDryDome(playerX, playerZ, playerY) &&
    Math.hypot(playerX - RUINED_ATLANTIS_POS.x, playerZ - RUINED_ATLANTIS_POS.z) <=
      RUINED_ATLANTIS_POS.innerArenaRadius + 4.0;

  if (!b.isAggro && b.hitBarTimer <= 0 && !insideArena) return null;

  return {
    id: 9901,
    name: 'Lord Thalassar, Tide-King of Atlantis',
    level: b.level,
    hp: b.hp,
    maxHp: b.maxHp,
    isBoss: true,
    isSubdued: false,
  };
}

/**
 * Summary: Advances Lord Thalassar's AI, animations, Arena boundary keeping, and tidal attacks.
 */
export function updateAtlantisBoss(
  dt: number,
  _elapsedTime: number,
  playerX: number,
  playerY: number,
  playerZ: number,
  playerState?: IPlayerState
): void {
  if (!activeBoss) return;
  const b = activeBoss;
  const safeDt = Math.min(Math.max(dt, 0.001), 0.05);

  if (b.hitFlashTimer > 0) {
    b.hitFlashTimer = Math.max(0, b.hitFlashTimer - safeDt);
    b.bodyMat.emissive.setHex(0xffffff);
    b.bodyMat.emissiveIntensity = 1.1;
  } else {
    b.bodyMat.emissive.setHex(b.isAggro && !b.isDead ? 0x0e7490 : 0x063b5c);
    b.bodyMat.emissiveIntensity = b.isAggro && !b.isDead ? 0.36 : 0.22;
  }
  if (b.hitBarTimer > 0) {
    b.hitBarTimer = Math.max(0, b.hitBarTimer - safeDt);
  }
  if (b.playerDamageCooldown > 0) {
    b.playerDamageCooldown = Math.max(0, b.playerDamageCooldown - safeDt);
  }

  // Shockwave animation
  if (b.shockwaveTimer > 0) {
    b.shockwaveTimer = Math.max(0, b.shockwaveTimer - safeDt);
    const p = 1.0 - b.shockwaveTimer / 0.85;
    b.shockwaveRadius = 2.0 + p * 14.5;
    b.shockwaveRing.scale.setScalar(b.shockwaveRadius);
    b.shockwaveRing.position.set(
      b.x - RUINED_ATLANTIS_POS.x,
      RUINED_ATLANTIS_POS.arenaFloorY + 0.14,
      b.z - RUINED_ATLANTIS_POS.z
    );
    b.shockwaveMat.opacity = Math.max(0, (1.0 - p) * 0.78);
    b.shockwaveRing.visible = b.shockwaveTimer > 0.01;

    if (
      !b.shockwaveHitDelivered &&
      playerState &&
      b.playerDamageCooldown <= 0 &&
      playerState.hp !== undefined &&
      !playerState.isFlying
    ) {
      const distP = Math.hypot(playerX - b.x, playerZ - b.z);
      if (
        Math.abs(distP - b.shockwaveRadius) <= 2.4 &&
        playerY <= RUINED_ATLANTIS_POS.arenaFloorY + 1.35 &&
        isInsideAtlantisDryDome(playerX, playerZ, playerY)
      ) {
        b.shockwaveHitDelivered = true;
        b.playerDamageCooldown = 0.85;
        playerState.hp = Math.max(0, (playerState.hp ?? 100) - 18);
        playerState.damageFlashTimer = 0.75;
      }
    }
  } else {
    b.shockwaveRing.visible = false;
  }

  if (b.isDead) {
    b.deathElapsed += safeDt;
    b.ctrl.update(safeDt);
    return;
  }

  const distToPlayer = Math.hypot(playerX - b.x, playerZ - b.z);
  const arenaDistPlayer = Math.hypot(
    playerX - RUINED_ATLANTIS_POS.x,
    playerZ - RUINED_ATLANTIS_POS.z
  );
  const playerInsideArena =
    isInsideAtlantisDryDome(playerX, playerZ, playerY) &&
    arenaDistPlayer <= BOSS_ENGAGE_RADIUS &&
    playerY <= -17.0;

  if (playerInsideArena) {
    b.isAggro = true;
    b.isSeated = false;
  } else if (b.isAggro && arenaDistPlayer > RUINED_ATLANTIS_POS.colosseumWallOuterR + 4.0) {
    // Disengage if player flees far outside the Colosseum Gateways -> return smoothly to Throne
    b.isAggro = false;
  }

  if (b.isSeated && !b.isAggro) {
    b.x = ATLANTIS_THRONE_DAIS.x;
    b.y = ATLANTIS_THRONE_DAIS.topY + 0.25;
    b.z = ATLANTIS_THRONE_DAIS.z;
    b.yaw = ATLANTIS_THRONE_DAIS.facingYaw;
    b.ctrl.speed = 0;
    b.ctrl.setState('sit', 0.25);
  } else if (!b.isAggro) {
    // Return back to Throne Dais and sit
    const dxHome = ATLANTIS_THRONE_DAIS.x - b.x;
    const dzHome = ATLANTIS_THRONE_DAIS.z - b.z;
    const dHome = Math.hypot(dxHome, dzHome);
    if (dHome > 0.65) {
      const move = Math.min(dHome, 4.2 * safeDt);
      b.x += (dxHome / dHome) * move;
      b.z += (dzHome / dHome) * move;
      b.yaw = rotateAngleToward(b.yaw, Math.atan2(dxHome, dzHome), safeDt * 6.0);
      b.ctrl.speed = 4.2;
      b.ctrl.setState('walk', 0.2);
    } else {
      b.isSeated = true;
      b.x = ATLANTIS_THRONE_DAIS.x;
      b.z = ATLANTIS_THRONE_DAIS.z;
      b.yaw = ATLANTIS_THRONE_DAIS.facingYaw;
      b.ctrl.speed = 0;
      b.ctrl.setState('sit', 0.25);
    }
  } else {
    // Active Boss Combat inside Dry Arena!
    const targetYaw = Math.atan2(playerX - b.x, playerZ - b.z);
    b.yaw = rotateAngleToward(b.yaw, targetYaw, safeDt * 7.5);
    b.attackCooldown = Math.max(0, b.attackCooldown - safeDt);

    if (b.attackWindowTimer > 0) {
      b.attackWindowTimer = Math.max(0, b.attackWindowTimer - safeDt);
      b.ctrl.speed = 0;
      b.ctrl.setState(b.currentClip, 0.12);

      // Deliver melee strike halfway through windup
      if (
        !b.attackHitDelivered &&
        b.attackWindowTimer <= 0.42 &&
        playerState &&
        b.playerDamageCooldown <= 0 &&
        !playerState.isFlying &&
        distToPlayer <= 4.6 &&
        isInsideAtlantisDryDome(playerX, playerZ, playerY)
      ) {
        b.attackHitDelivered = true;
        b.playerDamageCooldown = 0.9;
        const dmg = b.currentClip === 'staff_spin' ? 16 : 12;
        playerState.hp = Math.max(0, (playerState.hp ?? 100) - dmg);
        playerState.damageFlashTimer = 0.65;
      }
    } else if (distToPlayer <= 4.1 && b.attackCooldown <= 0) {
      const clips: ReadonlyArray<'attack1' | 'attack2' | 'attack3' | 'staff_spin'> = [
        'attack1',
        'attack2',
        'attack3',
        'staff_spin',
      ];
      b.currentClip = clips[b.comboIndex % clips.length];
      b.comboIndex++;
      b.attackWindowTimer = b.currentClip === 'staff_spin' ? 0.95 : 0.78;
      b.attackCooldown = 1.45;
      b.attackHitDelivered = false;
      if (b.currentClip === 'staff_spin') {
        b.shockwaveTimer = 0.85;
        b.shockwaveRadius = 2.0;
        b.shockwaveHitDelivered = false;
      }
      b.ctrl.speed = 0;
      b.ctrl.setState(b.currentClip, 0.12);
    } else if (distToPlayer > 3.6) {
      const dirX = (playerX - b.x) / Math.max(0.01, distToPlayer);
      const dirZ = (playerZ - b.z) / Math.max(0.01, distToPlayer);
      let nextX = b.x + dirX * BOSS_MOVE_SPEED * safeDt;
      let nextZ = b.z + dirZ * BOSS_MOVE_SPEED * safeDt;
      const arenaDx = nextX - RUINED_ATLANTIS_POS.x;
      const arenaDz = nextZ - RUINED_ATLANTIS_POS.z;
      const arenaR = Math.hypot(arenaDx, arenaDz);
      if (arenaR > BOSS_ARENA_LIMIT_R) {
        const clampScale = BOSS_ARENA_LIMIT_R / arenaR;
        nextX = RUINED_ATLANTIS_POS.x + arenaDx * clampScale;
        nextZ = RUINED_ATLANTIS_POS.z + arenaDz * clampScale;
      }
      b.x = nextX;
      b.z = nextZ;
      b.ctrl.speed = BOSS_MOVE_SPEED;
      b.ctrl.setState('run', 0.18);
    } else {
      b.ctrl.speed = 0;
      b.ctrl.setState('idle', 0.2);
    }
  }

  // Smooth ground height on Arena floor vs Throne Dais
  const dThrone = Math.hypot(b.x - ATLANTIS_THRONE_DAIS.x, b.z - ATLANTIS_THRONE_DAIS.z);
  const targetY =
    b.isSeated
      ? ATLANTIS_THRONE_DAIS.topY + 0.25
      : dThrone <= ATLANTIS_THRONE_DAIS.topRadius
        ? ATLANTIS_THRONE_DAIS.topY
        : dThrone <= ATLANTIS_THRONE_DAIS.step1Radius
          ? ATLANTIS_THRONE_DAIS.step1TopY
          : RUINED_ATLANTIS_POS.arenaFloorY;
  b.y += (targetY - b.y) * Math.min(1, safeDt * 12);

  b.group.position.set(
    b.x - RUINED_ATLANTIS_POS.x,
    b.y,
    b.z - RUINED_ATLANTIS_POS.z
  );
  b.group.rotation.y = b.yaw;
  b.ctrl.update(safeDt);
}
