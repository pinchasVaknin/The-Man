// ============================================================================
// MODULE: World / Domain / Types
// DESIGN: Core domain data structures, state models, and configuration types (DIP, SRP)
// SUMMARY: Declares immutable and runtime types for player state, world landmarks,
//          inventory catalog, dynamic atmosphere, weather cycles, and entities.
//          Does not contain business logic or Three.js scene instances.
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import { Result } from '../../core/Result';
import type { SkyPuzzleId } from './landmarks/skyboundIsles/skyPuzzles';
import { t } from '../../locales';
export { Result };
export { AppException, InfrastructureCorruptedException, InvalidResultAccessException } from '../../core/AppException';
// #endregion

// ======================== BIOME & LOCOMOTION TYPES ======================== \\
// #region Biome & Locomotion Types
/**
 * Summary: Categorical landscape biome enumeration identifying regional terrain characteristics.
 * Design: Guides ground textures, plant distribution, footstep audio, and minimap pixel tinting.
 */
export type BiomeType =
  | 'water'
  | 'pier'
  | 'bridge'
  | 'cabin'
  | 'trail'
  | 'shore'
  | 'meadow'
  | 'forest'
  | 'birch_grove'
  | 'swamp'
  | 'desert'
  | 'highland'
  | 'rock';

/**
 * Summary: Player traversal speed gear selection controlling movement velocities.
 * Design: Modulates stride kinematics and stamina depletion rates across relaxed, normal, and fast paces.
 */
export type WalkPaceMode = 'relaxed' | 'normal' | 'fast';

/**
 * Summary: Viewport perspective toggle between third-person follow camera and first-person immersion.
 * Design: Dictates character mesh visibility, weapon rendering modes, and reticle positioning.
 */
export type CameraPerspectiveMode = 'third_person' | 'first_person';

/**
 * Summary: Currently drawn hand-held weapon or utility tool equipment slot.
 * Design: Dispatches attack kinematics, idle poses, and lighting effects (e.g. torch illumination).
 */
export type EquippedToolSlot = 'bow' | 'sword' | 'torch' | 'unarmed';

/**
 * Summary: Elemental infusion classification for ballistic arrow projectiles.
 * Design: Determines particle flight trails, impact burst effects, and elemental damage modifiers.
 */
export type ArrowElementKind = 'normal' | 'fire' | 'wind';

/**
 * Summary: Canonical identifier union covering all collectible and craftable game items.
 * Design: Strongly-typed catalog preventing invalid inventory references across logic and UI.
 */
export type InventoryItemId =
  | 'bow'
  | 'sword'
  | 'woodcutter_axe'
  | 'katana_imperial'
  | 'elven_longbow'
  | 'dwarven_warhammer'
  | 'dwarven_pickaxe'
  | 'dragonbone_bow'
  | 'celestial_jin_sword'
  | 'godslayer_blade'
  | 'torch'
  | 'wind_glider'
  | 'unarmed'
  | 'arrow_normal'
  | 'arrow_fire'
  | 'arrow_wind'
  | 'oak_timber'
  | 'cut_granite_blocks'
  | 'iron_ingots'
  | 'imperial_clay_tiles'
  | 'marble_pillar_stone'
  | 'dwarven_gold_ore'
  | 'crystal_gem'
  | 'amethyst_gem'
  | 'sapphire_gem'
  | 'ancient_dwarven_horn'
  | 'simple_tunic'
  | 'ranger_garb'
  | 'elven_cloak'
  | 'imperial_armor'
  | 'dwarven_miner_tunic'
  | 'dwarven_iron_boots'
  | 'raw_game_meat'
  | 'roasted_meat'
  | 'fresh_bread_loaf'
  | 'harbor_cheese_wheel'
  | 'red_orchard_apples'
  | 'small_hide'
  | 'deer_hide'
  | 'sheep_hide'
  | 'wolf_hide'
  | 'jaguar_hide'
  | 'crocodile_hide'
  | 'bear_hide'
  | 'rhino_hide'
  | 'deer_antlers'
  | 'deer_meat'
  | 'bear_meat'
  | 'rotten_meat'
  | 'animal_bone'
  | 'animal_fat'
  | 'bear_claws'
  | 'wolf_fang'
  | 'crocodile_teeth'
  | 'rhino_horn'
  | 'dragon_meat'
  | 'dragon_scales'
  | 'dragon_horn'
  | 'dragon_claws'
  | 'dragon_bone'
  | 'trap_cage_small'
  | 'trap_snare'
  | 'trap_bear_jaw'
  | 'trap_net'
  | 'trap_fish'
  | 'twine_fiber'
  | 'wild_berries'
  | 'storm_fruit'
  | 'grain_seeds'
  | 'dwarven_battle_axe'
  | 'dwarven_shield'
  | 'dwarven_helmet'
  | 'dwarven_gold_ingot'
  | 'cavern_diamond'
  | 'mithril_pickaxe'
  | 'dwarven_chisel_set'
  | 'crystal_core_drill'
  | 'prospector_lantern';

export type IObstacle = IObstacleCylinder;
// #endregion

// ======================== INVENTORY & EQUIPMENT TYPES ======================== \\
// #region Inventory & Equipment Types
/**
 * Summary: Immutable definition metadata for a distinct inventory item archetype.
 * Design: Specifies market price, weapon stats, category tabs, and required hero level.
 */
export interface IInventoryItemDef {
  readonly id: InventoryItemId;
  readonly name: string;
  readonly category: 'weapons' | 'clothing' | 'materials' | 'food' | 'ammo' | 'gear' | 'treasures';
  readonly categoryLabel: string;
  readonly statLabel: string;
  readonly weight: number;
  readonly valueGold: number;
  readonly requiredLevel: number;
  readonly weaponRole?: 'bow' | 'sword';
  readonly starterOwned?: boolean;
  readonly description: string;
  readonly lore?: string;
  readonly rarity?: 'common' | 'refined' | 'epic' | 'legendary';
  /** True when the item can only be obtained as loot and is never sold by merchants. */
  readonly lootOnly?: boolean;
  /** True when a garment is sized for dwarves and cannot be worn by the human player. */
  readonly nonWearableByPlayer?: boolean;
}

export interface IWorldChest {
  readonly id: string;
  readonly name: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly interactRadius: number;
  readonly contents: readonly InventoryItemId[];
  readonly isCorpse?: boolean;
  goldCoins?: number;
  /** When set, the chest is hidden and cannot be opened until this Skybound Isles puzzle is solved. */
  readonly requiresSkyPuzzle?: SkyPuzzleId;
  /** When set, the chest cannot be opened until the Aetherwatch Citadel Meridian Vault is unlocked. */
  readonly requiresAstralVault?: boolean;
  /** When set, the chest cannot be opened until the Aurelian Sea-Abbey Tide-Vault is unlocked. */
  readonly requiresAbbeyVault?: boolean;
  /** When set, the chest cannot be opened until Qasr Al-Miraj Al-Khazneh Vault is unlocked. */
  readonly requiresMirajVault?: boolean;
  /** When set, the chest cannot be opened until the Hrafnsgorge Obsidian Crypt Vault is unlocked. */
  readonly requiresHrafnVault?: boolean;
  /** When set, the chest cannot be opened until the Suryavana Garbhagriha Solar Vault is unlocked. */
  readonly requiresSuryavanaVault?: boolean;
  /** When set, the chest cannot be opened until the Sela-Petra Al-Khazneh Betyl Vault is unlocked. */
  readonly requiresSelaVault?: boolean;
  /** When set, the chest cannot be opened until the Atlantis Arena Boss is defeated. */
  readonly requiresAtlantisBoss?: boolean;
}

function createCatalogItem(
  id: InventoryItemId,
  category: 'weapons' | 'clothing' | 'materials' | 'food' | 'ammo' | 'gear' | 'treasures',
  weight: number,
  valueGold: number,
  requiredLevel: number,
  options?: {
    weaponRole?: 'bow' | 'sword';
    starterOwned?: boolean;
    rarity?: 'common' | 'refined' | 'epic' | 'legendary';
    lootOnly?: boolean;
    nonWearableByPlayer?: boolean;
  }
): IInventoryItemDef {
  const name = t(`items.${id}.name`);
  const categoryLabel = t(`items.${id}.category`);
  const statLabel = t(`items.${id}.stat`);
  const description = t(`items.${id}.description`);
  const loreVal = t(`items.${id}.lore`);
  const lore = loreVal !== `items.${id}.lore` ? loreVal : undefined;

  return {
    id,
    name,
    category,
    categoryLabel,
    statLabel,
    weight,
    valueGold,
    requiredLevel,
    weaponRole: options?.weaponRole,
    starterOwned: options?.starterOwned,
    rarity: options?.rarity,
    lootOnly: options?.lootOnly,
    nonWearableByPlayer: options?.nonWearableByPlayer,
    description,
    lore,
  };
}

/** Summary: One-shot damage dealt by the God Mode exclusive Godslayer Blade. */
export const GODSLAYER_BLADE_DAMAGE = 99_999_999;

/** Summary: Static registry of all available inventory items in the game world. */
export const INVENTORY_ITEMS: readonly IInventoryItemDef[] = [
  createCatalogItem('bow', 'weapons', 3, 145, 1, { weaponRole: 'bow', starterOwned: true, rarity: 'refined' }),
  createCatalogItem('sword', 'weapons', 4, 180, 1, { weaponRole: 'sword', starterOwned: true, rarity: 'refined' }),
  createCatalogItem('woodcutter_axe', 'weapons', 3.4, 95, 1, { weaponRole: 'sword', starterOwned: true, rarity: 'common' }),
  createCatalogItem('katana_imperial', 'weapons', 3, 220, 1, { weaponRole: 'sword', rarity: 'refined' }),
  createCatalogItem('elven_longbow', 'weapons', 2.8, 480, 2, { weaponRole: 'bow', rarity: 'epic' }),
  createCatalogItem('dwarven_warhammer', 'weapons', 6.2, 720, 3, { weaponRole: 'sword', rarity: 'epic' }),
  createCatalogItem('dwarven_battle_axe', 'weapons', 5.0, 340, 1, { weaponRole: 'sword', rarity: 'epic' }),
  createCatalogItem('dwarven_pickaxe', 'weapons', 4.6, 260, 1, { weaponRole: 'sword', rarity: 'refined' }),
  createCatalogItem('mithril_pickaxe', 'weapons', 4.2, 480, 1, { weaponRole: 'sword', rarity: 'legendary' }),
  createCatalogItem('dragonbone_bow', 'weapons', 3.2, 980, 4, { weaponRole: 'bow', rarity: 'legendary' }),
  createCatalogItem('celestial_jin_sword', 'weapons', 3.8, 1450, 5, { weaponRole: 'sword', rarity: 'legendary' }),
  createCatalogItem('godslayer_blade', 'weapons', 1.5, 0, 1, { weaponRole: 'sword', rarity: 'legendary', lootOnly: true }),
  createCatalogItem('dwarven_shield', 'gear', 4.8, 290, 1, { rarity: 'epic' }),
  createCatalogItem('dwarven_helmet', 'gear', 2.8, 260, 1, { rarity: 'epic' }),
  createCatalogItem('dwarven_chisel_set', 'gear', 2.4, 150, 1, { rarity: 'refined' }),
  createCatalogItem('crystal_core_drill', 'gear', 3.6, 310, 1, { rarity: 'epic' }),
  createCatalogItem('prospector_lantern', 'gear', 1.8, 185, 1, { rarity: 'refined' }),
  createCatalogItem('torch', 'gear', 1.5, 45, 1, { starterOwned: true, rarity: 'common' }),
  createCatalogItem('wind_glider', 'gear', 2.8, 900, 1, { rarity: 'legendary', lootOnly: true }),
  createCatalogItem('arrow_normal', 'ammo', 1, 5, 1, { starterOwned: true, rarity: 'common' }),
  createCatalogItem('arrow_fire', 'ammo', 1, 12, 1, { starterOwned: true, rarity: 'refined' }),
  createCatalogItem('arrow_wind', 'ammo', 0.8, 15, 1, { starterOwned: true, rarity: 'refined' }),
  createCatalogItem('oak_timber', 'materials', 4, 65, 1, { starterOwned: true, rarity: 'common' }),
  createCatalogItem('cut_granite_blocks', 'materials', 8, 90, 1, { starterOwned: true, rarity: 'common' }),
  createCatalogItem('iron_ingots', 'materials', 5, 130, 1, { starterOwned: true, rarity: 'refined' }),
  createCatalogItem('imperial_clay_tiles', 'materials', 3.5, 155, 1, { starterOwned: true, rarity: 'refined' }),
  createCatalogItem('marble_pillar_stone', 'materials', 10, 260, 1, { starterOwned: true, rarity: 'epic' }),
  createCatalogItem('dwarven_gold_ore', 'materials', 6, 220, 1, { starterOwned: true, rarity: 'epic' }),
  createCatalogItem('dwarven_gold_ingot', 'materials', 4.5, 320, 1, { rarity: 'epic' }),
  createCatalogItem('crystal_gem', 'materials', 2, 350, 1, { starterOwned: true, rarity: 'legendary' }),
  createCatalogItem('cavern_diamond', 'materials', 1.5, 520, 1, { rarity: 'legendary' }),
  createCatalogItem('amethyst_gem', 'materials', 1.2, 240, 1, { rarity: 'epic' }),
  createCatalogItem('sapphire_gem', 'materials', 1.4, 290, 1, { rarity: 'epic' }),
  createCatalogItem('ancient_dwarven_horn', 'gear', 2.5, 160, 1, { rarity: 'refined' }),
  createCatalogItem('simple_tunic', 'clothing', 0.8, 25, 1, { starterOwned: true, rarity: 'common' }),
  createCatalogItem('ranger_garb', 'clothing', 1.8, 140, 1, { starterOwned: true, rarity: 'refined' }),
  createCatalogItem('elven_cloak', 'clothing', 1.2, 190, 1, { rarity: 'refined' }),
  createCatalogItem('imperial_armor', 'clothing', 4.5, 360, 2, { rarity: 'epic' }),
  createCatalogItem('dwarven_miner_tunic', 'clothing', 1.4, 85, 1, { rarity: 'common', lootOnly: true, nonWearableByPlayer: true }),
  createCatalogItem('dwarven_iron_boots', 'clothing', 2.2, 110, 1, { rarity: 'refined', lootOnly: true, nonWearableByPlayer: true }),
  createCatalogItem('raw_game_meat', 'food', 1.0, 45, 1, { rarity: 'common' }),
  createCatalogItem('deer_meat', 'food', 1.2, 55, 1, { rarity: 'common' }),
  createCatalogItem('bear_meat', 'food', 1.5, 70, 1, { rarity: 'refined' }),
  createCatalogItem('rotten_meat', 'food', 0.8, 5, 1, { rarity: 'common' }),
  createCatalogItem('roasted_meat', 'food', 0.9, 75, 1, { rarity: 'refined' }),
  createCatalogItem('fresh_bread_loaf', 'food', 0.6, 30, 1, { starterOwned: true, rarity: 'common' }),
  createCatalogItem('harbor_cheese_wheel', 'food', 1.2, 60, 1, { rarity: 'refined' }),
  createCatalogItem('red_orchard_apples', 'food', 0.5, 25, 1, { starterOwned: true, rarity: 'common' }),
  createCatalogItem('small_hide', 'materials', 0.8, 55, 1, { rarity: 'common' }),
  createCatalogItem('sheep_hide', 'materials', 1.8, 85, 1, { rarity: 'common' }),
  createCatalogItem('deer_hide', 'materials', 2.2, 115, 1, { rarity: 'refined' }),
  createCatalogItem('wolf_hide', 'materials', 2.4, 145, 1, { rarity: 'refined' }),
  createCatalogItem('jaguar_hide', 'materials', 2.6, 175, 1, { rarity: 'epic' }),
  createCatalogItem('crocodile_hide', 'materials', 3.4, 190, 1, { rarity: 'epic' }),
  createCatalogItem('bear_hide', 'materials', 4.2, 220, 1, { rarity: 'epic' }),
  createCatalogItem('rhino_hide', 'materials', 5.0, 250, 1, { rarity: 'legendary' }),
  createCatalogItem('deer_antlers', 'materials', 2.5, 140, 1, { rarity: 'refined' }),
  createCatalogItem('animal_bone', 'materials', 1.2, 35, 1, { rarity: 'common' }),
  createCatalogItem('animal_fat', 'materials', 0.9, 50, 1, { rarity: 'common' }),
  createCatalogItem('bear_claws', 'materials', 1.4, 135, 1, { rarity: 'refined' }),
  createCatalogItem('wolf_fang', 'materials', 0.7, 95, 1, { rarity: 'refined' }),
  createCatalogItem('crocodile_teeth', 'materials', 1.1, 125, 1, { rarity: 'refined' }),
  createCatalogItem('rhino_horn', 'materials', 2.8, 195, 1, { rarity: 'epic' }),
  createCatalogItem('dragon_meat', 'food', 2.0, 160, 1, { rarity: 'epic', lootOnly: true }),
  createCatalogItem('dragon_scales', 'materials', 4.5, 420, 1, { rarity: 'legendary', lootOnly: true }),
  createCatalogItem('dragon_horn', 'materials', 3.2, 380, 1, { rarity: 'legendary', lootOnly: true }),
  createCatalogItem('dragon_claws', 'materials', 1.8, 300, 1, { rarity: 'epic', lootOnly: true }),
  createCatalogItem('dragon_bone', 'materials', 3.0, 260, 1, { rarity: 'epic', lootOnly: true }),
  createCatalogItem('trap_cage_small', 'gear', 1.6, 75, 1, { rarity: 'refined' }),
  createCatalogItem('trap_snare', 'gear', 0.8, 45, 1, { rarity: 'common' }),
  createCatalogItem('trap_bear_jaw', 'gear', 3.8, 160, 1, { rarity: 'epic' }),
  createCatalogItem('trap_net', 'gear', 2.2, 95, 1, { rarity: 'refined' }),
  createCatalogItem('trap_fish', 'gear', 1.4, 65, 1, { rarity: 'common' }),
  createCatalogItem('twine_fiber', 'materials', 0.4, 15, 1, { rarity: 'common' }),
  createCatalogItem('wild_berries', 'food', 0.3, 10, 1, { rarity: 'common' }),
  createCatalogItem('storm_fruit', 'food', 0.3, 30, 1, { rarity: 'refined' }),
  createCatalogItem('grain_seeds', 'materials', 0.3, 8, 1, { rarity: 'common' }),
  createCatalogItem('unarmed', 'gear', 0, 0, 1, { starterOwned: true, rarity: 'common' }),
];

/** Summary: Readonly Map providing O(1) item definition lookups by InventoryItemId. */
export const INVENTORY_ITEM_MAP: ReadonlyMap<InventoryItemId, IInventoryItemDef> = new Map(
  INVENTORY_ITEMS.map((item) => [item.id, item])
);

/** Summary: List of starter owned item IDs derived directly from catalog definitions, with starter arrow stacks. */
export const DEFAULT_STARTER_OWNED_ITEM_IDS: readonly InventoryItemId[] = Object.freeze([
  ...INVENTORY_ITEMS.filter((item) => Boolean(item.starterOwned)).map((item) => item.id),
  'arrow_normal',
  'arrow_normal',
  'arrow_normal',
  'arrow_normal',
  'arrow_normal',
  'arrow_normal',
  'arrow_normal',
  'arrow_normal',
  'arrow_normal',
  'arrow_fire',
  'arrow_fire',
  'arrow_fire',
  'arrow_fire',
  'arrow_fire',
  'arrow_wind',
  'arrow_wind',
  'arrow_wind',
  'arrow_wind',
  'arrow_wind',
]);

/** Summary: First available non-starter market catalog item. */
export const FIRST_MARKET_CATALOG_ITEM: IInventoryItemDef =
  INVENTORY_ITEM_MAP.get('katana_imperial') ?? INVENTORY_ITEMS[0];
// #endregion

// ======================== CHARACTER SKILLS & PLAYER STATE ======================== \\
// #region Character Skills & Player State
/**
 * Summary: Player progression profile tracking experience points and mastery levels.
 * Design: Drives unlock gates for high-tier weaponry, stamina caps, and mounted speed bonuses.
 */
export interface ICharacterSkillsState {
  archeryLevel: number;
  archeryXp: number;
  archeryXpNext: number;
  swordsmanshipLevel: number;
  swordsmanshipXp: number;
  swordsmanshipXpNext: number;
  horsemanshipLevel: number;
  horsemanshipXp: number;
  horsemanshipXpNext: number;
  athleticsLevel: number;
  athleticsXp: number;
  athleticsXpNext: number;
  explorationLevel: number;
  explorationXp: number;
  explorationXpNext: number;
  lastLevelUpSkill?: string | null;
  lastLevelUpTitle?: string | null;
  lastLevelUpTimer?: number;
}

/**
 * Summary: Radial collision boundary representing trees, boulders, fences, or buildings.
 * Design: Evaluated during player and horse physics steps to enforce 2D kinematic avoidance.
 */
export interface IObstacleCylinder {
  readonly x: number;
  readonly z: number;
  radius: number;
  readonly kind: 'pine' | 'oak' | 'birch' | 'palm' | 'acacia' | 'boulder' | 'pillar';
  readonly scale: number;
  readonly seed: number;
  readonly treeVariant?:
    | 'pinetree'
    | 'oakgreen'
    | 'oakyellow'
    | 'animtree'
    | 'animtree_wide'
    | 'animtree_compact';
}

/**
 * Summary: Complete physical and combat runtime state for the player avatar.
 * Design: Single source of truth updated per tick by playerPhysicsSystem and combatAndInventorySystem.
 */
export interface IPlayerState {
  /** Downward speed (m/s) of the most recent landing, consumed by survival vitals for fall damage (PL2). */
  lastLandingSpeed?: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  pitch: number;
  onGround: boolean;
  isFlying: boolean;
  isSwimming?: boolean;
  lastJumpPressTime: number;
  coyoteTimer: number;
  jumpBufferTimer: number;
  bobPhase: number;
  bobAmount: number;
  distanceWalked: number;
  stepCount: number;
  inWater: boolean;
  currentBiome: BiomeType;
  walkPace: WalkPaceMode;
  stamina?: number; // 0..100
  maxStamina?: number; // 100
  staminaExhausted?: boolean;
  mountStamina?: number; // 0..100 stamina of active mount
  mountMaxStamina?: number; // 100
  mountStaminaExhausted?: boolean;
  hp?: number; // 0..100
  maxHp?: number; // 100
  hunger?: number; // 0..100
  maxHunger?: number; // 100
  damageFlashTimer?: number; // 0..1 red vignette timer when taking damage
  worldDaysElapsed?: number;
  lastMerchantRestockDay?: number;
  merchantStockByStallId?: Record<string, Partial<Record<InventoryItemId, number>>>;
  skills?: ICharacterSkillsState;
  goldCoins?: number;
  ownedItemIds?: InventoryItemId[];
  activeWeaponId?: InventoryItemId;
  heldTrapItemId?: InventoryItemId | null;
  equippedClothingId?: InventoryItemId;
  openedChestIds?: string[];
  chestContentsById?: Record<string, InventoryItemId[]>;
  climbingLadderId?: string | null;
  mountedHorseId?: string | null;
  mountedHorseYaw?: number;
  mountedHorsePitch?: number;
  isJumping?: boolean;
  cameraPerspective?: CameraPerspectiveMode;
  equippedTool?: EquippedToolSlot;
  arrowKind?: ArrowElementKind;
  hotbarSlots?: [
    InventoryItemId | null,
    InventoryItemId | null,
    InventoryItemId | null,
    InventoryItemId | null,
  ];
  favoriteIds?: InventoryItemId[];
  swordSwingProgress?: number; // 0..1 when swinging sword
  swordComboIndex?: number; // 0, 1, 2 for 3-hit Skyrim slash combo
  swordHeavyAttack?: boolean; // true when executing a long-press heavy forward air-cleaving attack
  swordStrikePending?: boolean; // true during Phase B Wind-Up until Phase C active strike hit window resolves
  swordHitStopTimer?: number; // brief tactile hit-stop resistance timer upon striking a target/obstacle
  swordDebugFreezeProgress?: number | null; // optional deterministic phase inspection lock
  swordTipTrailDebug?: boolean; // draws blade-tip swing path in first-person camera space when enabled
  swordChargeTime?: number; // 0..1 windup progress while holding attack button
  swordBlocking?: boolean; // Right-click parry/block guard when sword is equipped
  swordBlockProgress?: number; // 0..1 smooth interpolation into horizontal block stance
  bowZoomHeld?: boolean; // Right-click closer zoom in bow mode (without drawing arrow)
  telescopeViewId?: string | null; // Skybound Isles balcony telescope the player is looking through
  isGliding?: boolean; // Wind Glider open (jump held while falling with the glider in the inventory)
  heldStormFruit?: boolean; // Storm Fruit held in hand: left-click throws one, right-click puts it away
  bowReleaseKick?: number; // 0..1 recoil kick right after releasing an arrow
  weaponSwayX?: number; // Smooth camera-turn horizontal weapon lag
  weaponSwayY?: number; // Smooth camera-pitch/vertical weapon lag
  lastSwordHitPoint?: {
    x: number;
    y: number;
    z: number;
    age: number;
    kind: 'target' | 'obstacle' | 'wall' | 'wood';
  } | null;
  lastSwordAirWave?: {
    startX: number;
    startY: number;
    startZ: number;
    dirX: number;
    dirY: number;
    dirZ: number;
    yaw: number;
    pitch: number;
    age: number;
  } | null;
  dashCooldown?: number;
  dashTimer?: number;
  bowDrawn: boolean;
  bowDrawProgress: number; // 0..1
  arrowsShotCount: number;
  nextArrowId?: number;
  lastArrowHitTarget?: string | null;
  isCrouching?: boolean;
  isSleeping?: boolean;
  lastTameNotice?: string | null;
  lastLootNotification?: {
    text: string;
    timer: number;
  } | null;
  deathRespawnPhase?: {
    stage: 'dying' | 'waking';
    timer: number;
    cause: 'combat' | 'starvation';
    causeText?: string;
  } | null;
}

/**
 * Summary: Snapshot of hardware and touch input controls sampled per animation frame.
 * Design: Decouples raw DOM keyboard/mouse/touch events from physical simulation steps.
 */
export interface IPlayerInput {
  forward: number; // -1 to 1
  right: number;   // -1 to 1
  sprint: boolean; // Shift = fast
  relaxed: boolean; // Ctrl = relaxed (or descend when flying)
  jumpPressed: boolean;
  jumpHeld: boolean;
  toggleFlyRequested?: boolean;
  toggleMountHorseRequested?: boolean;
  lookYawDelta: number;
  lookPitchDelta: number;
}
// #endregion

// ======================== ANIMAL & HORSE ENTITY TYPES ======================== \\
// #region Animal & Horse Entity Types
/**
 * Summary: Structural definition and visual configuration for an interactive rideable horse.
 * Design: Defines color palette, home spawn coordinates, and biome habitat affinity.
 */
export interface IRideableHorseDef {
  readonly id: string;
  readonly name: string;
  readonly coatColorHex: number;
  readonly maneColorHex: number;
  readonly saddleColorHex: number;
  readonly homeX: number;
  readonly homeZ: number;
  readonly homeYaw: number;
}

/**
 * Summary: Mutable physical simulation state for an individual mountable horse.
 * Design: Governs locomotion speed, steering momentum, rider attachment, and gait phase.
 */
export interface IRideableHorseState {
  id: string;
  name: string;
  x: number;
  y: number;
  z: number;
  vy?: number;
  yaw: number;
  speed: number;
  gaitPhase: number;
  isJumping?: boolean;
  stamina?: number;
  maxStamina?: number;
  staminaExhausted?: boolean;
}
// #endregion

// ======================== ATMOSPHERE & WEATHER STATE ======================== \\
// #region Atmosphere & Weather State
/**
 * Summary: Solar and atmospheric lighting parameters computed dynamically per world hour.
 * Design: Synchronizes sun direction, hemisphere light colors, fog density, and sky Rayleigh scatter.
 */
export interface IDynamicAtmosphereState {
  worldHours: number; // 0..24 continuous clock
  timeString: string; // e.g. "06:52"
  phaseLabel: string;
  isNight: boolean;
  nightFactor: number; // 0 (day) .. 1 (full night)
  sunElevationDeg: number;
  sunAzimuthDeg: number;
  sunDirX: number;
  sunDirY: number;
  sunDirZ: number;
  sunColorHex: number;
  sunIntensity: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  hemiIntensity: number;
  fogColorHex: number;
  fogDensity: number;
  morningMistOpacity: number; // 0..1 for low-lying ground/lake mist banks
  waterDeepHex: number;
  waterShallowHex: number;
  skyTurbidity: number;
  skyRayleigh: number;
  mieCoefficient: number;
  mieDirectionalG: number;
  exposure: number;
}

/** Summary: Alias for IDynamicAtmosphereState used by atmosphere and debug controllers. */

/**
 * Summary: Seasonal cycle epoch dividing the annual calendar into 4 distinct phases.
 * Design: Modulates temperature, vegetation tints, weather patterns, and mountain snow line.
 */
export type SeasonType = 'spring' | 'summer' | 'autumn' | 'winter';

/**
 * Summary: Dynamic meteorological condition classification governing sky and terrain effects.
 * Design: Controls rain particle systems, wet ground shaders, thunder flashes, and fog volume.
 */
export type WeatherKind =
  | 'clear_clouds'
  | 'regional_rain'
  | 'dense_fog'
  | 'mountain_snow'
  | 'lightning_storm'
  | 'wind_sand';

/**
 * Summary: Execution mode for the atmospheric weather transition state machine.
 * Design: Allows switching between fast turbo verification cycle and natural seasonal cycle.
 */
export type WeatherCycleMode = 'turbo_test' | 'seasonal';

/**
 * Summary: User-selectable override options in the HUD for testing dynamic weather modes.
 * Design: Enables manual weather locking or automatic progression via seasonal engine.
 */
export type WeatherToggleOption =
  | 'auto'
  | 'clear_clouds'
  | 'regional_rain'
  | 'dense_fog'
  | 'lightning_storm'
  | 'mountain_snow'
  | 'wind_sand';

/**
 * Summary: Atmospheric snapshot capturing weather, precipitation, and cloud cover.
 * Design: Consumed by terrain shaders, foliage wind uniforms, and sound engine emitters.
 */
export interface IWeatherStateSnapshot {
  mode: WeatherCycleMode;
  season: SeasonType;
  seasonLabel: string;
  weatherKind: WeatherKind;
  weatherLabel: string;
  cloudCoverage: number;      // 0.15 .. 1.0
  cloudDarkness: number;      // 0 (white cumulus) .. 1 (dark storm clouds)
  rainIntensity: number;      // 0 .. 1 (regional rain streaks)
  snowIntensity: number;      // 0 .. 1 (high-mountain / winter snowflakes)
  fogIntensity: number;       // 0 .. 1 (dense rolling fog & mist)
  wetness: number;            // 0 .. 1 (wet ground darkening & reflective rain puddles)
  windStrength: number;       // 0.15 .. 1.0 (sways trees, grass, clouds)
  sandWindIntensity: number;  // 0 .. 1 (strong wind with blowing sand/dust)
  lightningFlash: number;     // 0 .. 1 (instantaneous lightning bolt & sky flash)
  thunderTriggered: boolean;  // true on the onset of a lightning strike
  boltOriginX: number;
  boltOriginZ: number;
}
// #endregion

// ======================== WORLD STRUCTURES & LANDMARKS ======================== \\
// #region World Structures & Landmarks
/**
 * Summary: Structural layout definition for agricultural homesteads across the valley.
 * Design: Defines house position, fenced perimeter boundaries, front gate, and enterable doors.
 */
export interface IValleyFarmDef {
  readonly id: string;
  readonly doorId: string;
  readonly name: string;
  readonly x: number;
  readonly z: number;
  readonly height: number;
  readonly clearRadius: number;
  readonly fenceHalfW: number;
  readonly fenceHalfD: number;
  readonly gateHalfW: number;
  readonly dirZ: 1 | -1;
}

/**
 * Summary: Landmark definition for strategic elevated stone watchtowers.
 * Design: Specifies base coordinate, enclosed ground floor, spiral platforms, and climbable ladders.
 */
export interface IHillWatchtowerDef {
  readonly id: string;
  readonly doorId: string;
  readonly name: string;
  readonly x: number;
  readonly z: number;
  readonly baseY: number;
  readonly deckY: number;
  readonly halfSize: number;
  readonly yaw: number;
  readonly doorSideLocalZ: 1 | -1;
  readonly bridgeSideLocalZ: 1 | -1 | 0;
  readonly localLadderX: number;
  readonly localLadderZ: number;
  readonly ladderX: number;
  readonly ladderZ: number;
  readonly standX: number;
  readonly standZ: number;
  readonly doorX: number;
  readonly doorZ: number;
  readonly doorMinX: number;
  readonly doorMaxX: number;
  readonly doorMinZ: number;
  readonly doorMaxZ: number;
  readonly isWest: boolean;
  readonly isSouth: boolean;
  readonly connectedToBridge: boolean;
}

/**
 * Summary: Monumental stone guardian statues guarding the southern mountain kingdom.
 * Design: Represents colossal stone effigies flanking the mountain pass to the deep mines.
 */
export interface IDwarvenGuardianStatueDef {
  readonly id: string;
  readonly name: string;
  readonly x: number;
  readonly z: number;
  readonly baseY: number;
  readonly pedestalHalfSize: number;
  readonly totalHeight: number;
  readonly yaw: number;
  readonly side: 'west' | 'east';
}

/**
 * Summary: Residential stone cottage architecture in the southern dwarven kingdom.
 * Design: Defines enterable mountain stone dwellings and door interaction triggers.
 */
export interface IDwarvenStoneHouseDef {
  readonly id: string;
  readonly doorId: string;
  readonly name: string;
  readonly x: number;
  readonly z: number;
  readonly terraceY: number;
  readonly floorY: number;
  readonly halfW: number;
  readonly halfD: number;
  readonly dirX: 1 | -1;
  readonly doorX: number;
  readonly doorZ: number;
}

/**
 * Summary: Operational status of the automated dwarven caravan schedule.
 * Design: Animates miners marching between village homes and deep mountain excavation sites.
 */
export interface IDwarvenMinerCaravanState {
  dwarfIndex: number;
  name: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  activity: 'resting_home' | 'caravan_to_mine' | 'mining_work' | 'caravan_to_home';
  walkCycle: number;
  miningSwing: number;
  lanternLit: boolean;
}

/**
 * Summary: Bastion watchtowers anchoring the four corners of the northern fortress.
 * Design: Provides elevated archery vantage points and connects to walkable rampart corridors.
 */
export interface ICornerWatchtowerDef {
  readonly id: string;
  readonly doorId: string;
  readonly name: string;
  readonly cx: number;
  readonly cz: number;
  readonly doorX: number;
  readonly doorZ: number;
  readonly ladderX: number;
  readonly ladderZ: number;
  readonly isWest: boolean;
  readonly isSouth: boolean;
}

/**
 * Summary: Spatial trigger volume for vertical ladder climbing interactions.
 * Design: Engages locked vertical ladder ascension kinematics when approached by the player.
 */
export interface IClimbableLadderInfo {
  readonly id: string;
  readonly name: string;
  readonly ladderX: number;
  readonly ladderZ: number;
  readonly standX: number;
  readonly standZ: number;
  readonly isWest: boolean;
  readonly isSouth: boolean;
  readonly minY: number;
  readonly maxY: number;
  readonly floors: readonly number[];
  readonly topDismountX?: number;
  readonly topDismountZ?: number;
}

/**
 * Summary: Enterable hinged door definition for fortress pavilions and halls.
 * Design: Tracks angular pivot orientation and proximity-based toggle state.
 */
export interface IFortressDoorDef {
  readonly id: string;
  readonly buildingName: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
  readonly interactRadius: number;
}

/**
 * Summary: Axis-aligned or oriented bounding box (OBB) for architectural and prop collision solid volumes.
 * Design: Prevents player, mount, wildlife, and projectile clipping into rotated or axis-aligned structures, walls, and props.
 *         When `yaw` (radians around Y) is specified, collision is evaluated in the box's rotated local frame centered at
 *         `((minX + maxX) * 0.5, (minZ + maxZ) * 0.5)` with half-extents `((maxX - minX) * 0.5, (maxZ - minZ) * 0.5)`.
 */
export interface ISolidBuildingBox {
  readonly id: string;
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
  readonly minY?: number;
  readonly maxY?: number;
  readonly yaw?: number;
  readonly colliderTag?: string;
}

/**
 * Summary: Explicit architectural justification required whenever a world entity or sub-prop is exempted from solid collision.
 * Design: Enforces intentional opt-out rather than accidental omission of hitboxes.
 */
export type NonCollidableExemptionReason =
  | 'walkable_floor_or_stair'
  | 'open_doorway_portal'
  | 'foliage_canopy'
  | 'water_or_particle_fx'
  | 'overhead_trim';

/**
 * Summary: Mandatory collision contract for world structures, landmarks, and physical props.
 * Design: Guarantees that every registered world object either provides one or more solid hitboxes (AABB / OBB / Cylinder)
 *         or declares a typed `exemptionReason` explaining why players can pass through it.
 */
export interface ICollidableWorldEntity {
  readonly entityId: string;
  readonly category: 'building' | 'wall' | 'tower' | 'stall' | 'ship' | 'prop' | 'monument' | 'foliage' | 'walkable_surface';
  readonly collidable: boolean;
  readonly exemptionReason?: NonCollidableExemptionReason;
  readonly solidBoxIds?: readonly string[];
}
// #endregion

// ======================== COMBAT & PROJECTILE TYPES ======================== \\
// #region Combat & Projectile Types
/**
 * Summary: Bullseye archery target landmark for marksman practice.
 * Design: Computes radial projectile impact accuracy and awards archery skill progression.
 */
export interface IArcheryTargetDef {
  readonly id: string;
  readonly name: string;
  readonly x: number;
  readonly z: number;
  readonly yaw: number;
  readonly bullseyeRadius: number;
}

/**
 * Summary: Historical flight trajectory sample for rendering arrow smoke ribbons.
 * Design: Maintains bounded temporal trail buffer with alpha decay for visual flight clarity.
 */
export interface IArrowTrailPoint {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  age: number;
}

/**
 * Summary: Active ballistic projectile simulated in flight.
 * Design: Integrates gravity, velocity, drag, and collision queries against targets and terrain.
 */
export interface IArrowProjectile {
  id: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  pitch: number;
  arrowKind?: ArrowElementKind;
  stuck: boolean;
  hitKind: 'none' | 'target' | 'obstacle' | 'building' | 'ground' | 'animal';
  hitTargetId: string | null;
  attachedAnimalId?: number;
  localOffsetX?: number;
  localOffsetY?: number;
  localOffsetZ?: number;
  localYawOffset?: number;
  age: number;
  trail: IArrowTrailPoint[];
}

/**
 * Summary: Error code enumeration returned on failed marketplace economy transactions.
 * Design: Strongly-typed diagnostic identifiers used to display localized user error notices.
 */
export type MarketTransactionErrorCode =
  | 'NOT_IN_MARKET'
  | 'ALREADY_OWNED'
  | 'LEVEL_TOO_LOW'
  | 'INSUFFICIENT_GOLD'
  | 'ITEM_NOT_FOUND'
  | 'NOT_OWNED'
  | 'CANNOT_SELL'
  | 'CANNOT_SELL_STARTER_GEAR'
  | 'NOT_SOLD_BY_MERCHANTS'
  | 'OUT_OF_STOCK';

/**
 * Summary: Success payload generated upon successful item purchase at a market stall.
 * Design: Returns remaining gold balance and reference to the newly acquired inventory item.
 */
export interface IBuyMarketItemPayload {
  readonly goldCoins: number;
  readonly requiredLevel: number;
  readonly playerLevel: number;
}

/**
 * Summary: Success payload generated upon successful item sale at a market stall.
 * Design: Returns updated gold balance and identification of the relinquished material.
 */
export interface ISellMarketItemPayload {
  readonly goldCoins: number;
  readonly soldForGold: number;
}

/**
 * Summary: Core interaction callback registry exposed to the game shell and UI overlays.
 * Design: Bridges UI user gestures (clicks, hotkeys) to domain state mutation systems.
 */
export interface IGameActions {
  readonly onEquipItem: (id: InventoryItemId) => void;
  readonly onBuyItem: (
    id: InventoryItemId,
    quantity?: number
  ) => Result<IBuyMarketItemPayload, MarketTransactionErrorCode>;
  readonly onSellItem: (id: InventoryItemId) => Result<ISellMarketItemPayload, MarketTransactionErrorCode>;
  readonly onTakeChestItem?: (chestId: string, itemId: InventoryItemId, quantity?: number) => void;
  readonly onStoreChestItem?: (chestId: string, itemId: InventoryItemId, quantity?: number) => void;
  readonly onTakeAllChestItems?: (chestId: string) => void;
  readonly onStoreAllChestItems?: (chestId: string) => void;
  readonly onBuyShip?: (tierId: string) => { ok: boolean; message: string };
  readonly onOpenChest?: (chestId: string) => void;
  readonly onCloseChest?: (chestId: string) => void;
  readonly onResumeGameControl?: () => void;
  readonly onAssignHotbar: (slotIndex: number, id: InventoryItemId) => void;
  readonly onToggleFavorite: (id: InventoryItemId) => void;
  readonly onSetWorldHours?: (hours: number) => void;
  readonly onSetSeason?: (season: SeasonType | 'auto') => void;
  readonly onTeleportToWorldPos?: (
    worldX: number,
    worldZ: number,
    targetLayer?: 'surface' | 'mine'
  ) => void;
  readonly onApplyGameMode?: (survivalMode: boolean) => void;
  readonly onResetWorld?: (mode: 'survival' | 'creative' | 'both') => { ok: boolean; message: string };
  readonly onCraftTrap?: (recipeId: InventoryItemId) => void;
  readonly onDeployTrap?: () => void;
  readonly onHarvestNearbyTrap?: () => void;
  readonly onDepositWorkbenchMaterial?: (itemId: InventoryItemId, count: number) => void;
  readonly onWithdrawWorkbenchMaterial?: (itemId: InventoryItemId, count: number) => void;
  readonly onDepositAllWorkbenchMaterials?: () => void;
  readonly onTakeAllFromWorkbenchStash?: () => void;
  readonly onOpenTrapWorkbench?: () => void;
  readonly onCloseTrapWorkbench?: () => void;
  readonly onToggleDragonPortalDebug?: () => boolean;
}
// #endregion
// #endregion
