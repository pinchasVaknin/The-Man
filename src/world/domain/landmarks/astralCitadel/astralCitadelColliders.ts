// ============================================================================
// MODULE: World / Domain / Landmarks / Astral Citadel / Colliders
// DESIGN: Authoritative solid box definitions for Aetherwatch Citadel (SRP)
// SUMMARY: Declares exact AABB and OBB hitboxes for gatehouse bastions, curtain walls,
//          bridge parapets, twin stepped staircase rails, upper galleries, observatory arcade piers,
//          fountain rim/core, statues, lodge walls & furniture, dials, chests, and archery targets.
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import type { ISolidBuildingBox } from '../../worldTypes';
import { ARCHERY_TARGET_DIMENSIONS } from '../fortressLandmarks';
import {
  ASTRAL_ARCHERY_TARGETS,
  ASTRAL_CITADEL_CHESTS,
  ASTRAL_CITADEL_DIALS,
  ASTRAL_CITADEL_POS,
  ASTRAL_CITADEL_STATUES,
  ASTRAL_GARDEN_TREES,
  ASTRAL_LANTERN_PYLONS,
} from './astralCitadelLayout';
// #endregion

// ======================== DYNAMIC BRIDGE PARAPET HELPERS ======================== \\
// #region Dynamic Bridge Parapet Helpers
function bridgeParapetSegs(): ISolidBuildingBox[] {
  const out: ISolidBuildingBox[] = [];
  const segCount = 6;
  const z0 = ASTRAL_CITADEL_POS.bridgeStartZ; // -462
  const z1 = ASTRAL_CITADEL_POS.bridgeEndZ; // -486
  const dz = (z1 - z0) / segCount; // -4.0 per segment
  for (let i = 0; i < segCount; i++) {
    const za = z0 + i * dz;
    const zb = za + dz;
    const tMid = (i + 0.5) / segCount;
    const baseLinear =
      ASTRAL_CITADEL_POS.approachY +
      tMid * (ASTRAL_CITADEL_POS.courtyardY - ASTRAL_CITADEL_POS.approachY);
    const crown = Math.sin(Math.PI * tMid) * ASTRAL_CITADEL_POS.bridgeCrownLift;
    const deckY = baseLinear + crown;
    for (const side of ['west', 'east'] as const) {
      const cx =
        ASTRAL_CITADEL_POS.x +
        (side === 'west'
          ? -(ASTRAL_CITADEL_POS.bridgeHalfW + 0.35)
          : ASTRAL_CITADEL_POS.bridgeHalfW + 0.35);
      out.push({
        id: `astral-bridge-rail-${side}-${i}`,
        minX: cx - 0.35,
        maxX: cx + 0.35,
        minZ: zb,
        maxZ: za,
        minY: deckY - 0.6,
        maxY: deckY + 1.08,
      });
    }
  }
  return out;
}

function twinStairRailSegs(): ISolidBuildingBox[] {
  const out: ISolidBuildingBox[] = [];
  const segCount = 6;
  const zFoot = ASTRAL_CITADEL_POS.stairFootZ; // -536
  const zTop = ASTRAL_CITADEL_POS.stairTopZ; // -548
  const dz = (zTop - zFoot) / segCount; // -2.0m each
  const y0 = ASTRAL_CITADEL_POS.courtyardY;
  const y1 = ASTRAL_CITADEL_POS.upperGalleryY;

  const railSpecs: ReadonlyArray<{ id: string; minX: number; maxX: number }> = [
    { id: 'west-outer', minX: ASTRAL_CITADEL_POS.westStairMinX - 0.55, maxX: ASTRAL_CITADEL_POS.westStairMinX },
    { id: 'west-inner', minX: ASTRAL_CITADEL_POS.westStairMaxX, maxX: ASTRAL_CITADEL_POS.westStairMaxX + 0.55 },
    { id: 'east-inner', minX: ASTRAL_CITADEL_POS.eastStairMinX - 0.55, maxX: ASTRAL_CITADEL_POS.eastStairMinX },
    { id: 'east-outer', minX: ASTRAL_CITADEL_POS.eastStairMaxX, maxX: ASTRAL_CITADEL_POS.eastStairMaxX + 0.55 },
  ];

  for (const spec of railSpecs) {
    for (let i = 0; i < segCount; i++) {
      const za = zFoot + i * dz;
      const zb = za + dz;
      const tMid = (i + 0.5) / segCount;
      const stepY = y0 + tMid * (y1 - y0);
      out.push({
        id: `astral-stair-rail-${spec.id}-${i}`,
        minX: spec.minX,
        maxX: spec.maxX,
        minZ: zb,
        maxZ: za,
        minY: y0 - 0.2,
        maxY: stepY + 1.02,
      });
    }
  }
  return out;
}

function fountainRimBoxes(): ISolidBuildingBox[] {
  const out: ISolidBuildingBox[] = [
    {
      id: 'astral-fountain-core-pedestal',
      minX: ASTRAL_CITADEL_POS.fountainX - 1.9,
      maxX: ASTRAL_CITADEL_POS.fountainX + 1.9,
      minZ: ASTRAL_CITADEL_POS.fountainZ - 1.9,
      maxZ: ASTRAL_CITADEL_POS.fountainZ + 1.9,
      minY: ASTRAL_CITADEL_POS.courtyardY,
      maxY: ASTRAL_CITADEL_POS.courtyardY + 8.6,
    },
  ];
  const segs = 8;
  const ringR = ASTRAL_CITADEL_POS.fountainOuterR - 0.35;
  const sideLen = 2 * ringR * Math.tan(Math.PI / segs) + 0.2;
  for (let i = 0; i < segs; i++) {
    const ang = (i / segs) * Math.PI * 2;
    const cx = ASTRAL_CITADEL_POS.fountainX + Math.sin(ang) * ringR;
    const cz = ASTRAL_CITADEL_POS.fountainZ + Math.cos(ang) * ringR;
    out.push({
      id: `astral-fountain-rim-${i}`,
      minX: cx - sideLen * 0.5,
      maxX: cx + sideLen * 0.5,
      minZ: cz - 0.38,
      maxZ: cz + 0.38,
      minY: ASTRAL_CITADEL_POS.courtyardY,
      maxY: ASTRAL_CITADEL_POS.courtyardY + 0.78,
      yaw: ang,
    });
  }
  return out;
}

function rotundaAndSummitBoxes(): ISolidBuildingBox[] {
  const out: ISolidBuildingBox[] = [];
  const rx = ASTRAL_CITADEL_POS.rotundaX;
  const rz = ASTRAL_CITADEL_POS.rotundaZ;
  const pierR = 10.9;
  // 8 arcade piers around Rotunda circumference, avoiding South doorway (angle=0) and North vault archway (angle=PI)
  const pierAngles = [
    Math.PI * 0.25,
    Math.PI * 0.5,
    Math.PI * 0.75,
    Math.PI * 1.25,
    Math.PI * 1.5,
    Math.PI * 1.75,
  ];
  pierAngles.forEach((ang, idx) => {
    const px = rx + Math.sin(ang) * pierR;
    const pz = rz + Math.cos(ang) * pierR;
    out.push({
      id: `astral-rotunda-pier-${idx}`,
      minX: px - 1.35,
      maxX: px + 1.35,
      minZ: pz - 1.35,
      maxZ: pz + 1.35,
      minY: ASTRAL_CITADEL_POS.rotundaFloorY,
      maxY: ASTRAL_CITADEL_POS.summitDeckY,
      yaw: ang,
    });
  });

  // Rotunda solid arched wall infill panels between side piers (leaving S doorway & N vault & W/E colonnade openings)
  for (const [id, cx, cz, halfW, halfD] of [
    ['astral-rotunda-wall-sw', rx - 7.8, rz + 7.6, 2.2, 0.85],
    ['astral-rotunda-wall-se', rx + 7.8, rz + 7.6, 2.2, 0.85],
    ['astral-rotunda-wall-nw', rx - 7.8, rz - 7.6, 2.2, 0.85],
    ['astral-rotunda-wall-ne', rx + 7.8, rz - 7.6, 2.2, 0.85],
  ] as const) {
    out.push({
      id,
      minX: cx - halfW,
      maxX: cx + halfW,
      minZ: cz - halfD,
      maxZ: cz + halfD,
      minY: ASTRAL_CITADEL_POS.rotundaFloorY,
      maxY: ASTRAL_CITADEL_POS.summitDeckY,
    });
  }

  // Northern Relic Vault enclosing walls (opening faces South through astral-sanctuary-vault-gate at z = -565.2)
  out.push(
    {
      id: 'astral-vault-wall-west',
      minX: ASTRAL_CITADEL_POS.vaultMinX - 1.2,
      maxX: ASTRAL_CITADEL_POS.vaultMinX,
      minZ: ASTRAL_CITADEL_POS.vaultMinZ - 0.8,
      maxZ: ASTRAL_CITADEL_POS.vaultGateZ + 0.6,
      minY: ASTRAL_CITADEL_POS.rotundaFloorY,
      maxY: ASTRAL_CITADEL_POS.upperGalleryY,
    },
    {
      id: 'astral-vault-wall-east',
      minX: ASTRAL_CITADEL_POS.vaultMaxX,
      maxX: ASTRAL_CITADEL_POS.vaultMaxX + 1.2,
      minZ: ASTRAL_CITADEL_POS.vaultMinZ - 0.8,
      maxZ: ASTRAL_CITADEL_POS.vaultGateZ + 0.6,
      minY: ASTRAL_CITADEL_POS.rotundaFloorY,
      maxY: ASTRAL_CITADEL_POS.upperGalleryY,
    },
    {
      id: 'astral-vault-wall-north',
      minX: ASTRAL_CITADEL_POS.vaultMinX - 1.2,
      maxX: ASTRAL_CITADEL_POS.vaultMaxX + 1.2,
      minZ: ASTRAL_CITADEL_POS.vaultMinZ - 1.2,
      maxZ: ASTRAL_CITADEL_POS.vaultMinZ,
      minY: ASTRAL_CITADEL_POS.rotundaFloorY,
      maxY: ASTRAL_CITADEL_POS.upperGalleryY,
    }
  );

  // Summit Deck circular brass balustrade ring (12 chord segments leaving East ladder hatch clear)
  const railSegs = 12;
  const railR = ASTRAL_CITADEL_POS.summitDeckRadius - 0.35;
  const segW = 2 * railR * Math.tan(Math.PI / railSegs);
  for (let i = 0; i < railSegs; i++) {
    const ang = (i / railSegs) * Math.PI * 2;
    const cx = rx + Math.sin(ang) * railR;
    const cz = rz + Math.cos(ang) * railR;
    // Leave East ladder access clear around (angle = PI/2 -> sin=1, cos=0 -> x = rx + railR)
    if (Math.hypot(cx - -618.2, cz - -556.0) < 2.2) continue;
    out.push({
      id: `astral-summit-rail-${i}`,
      minX: cx - segW * 0.48,
      maxX: cx + segW * 0.48,
      minZ: cz - 0.25,
      maxZ: cz + 0.25,
      minY: ASTRAL_CITADEL_POS.summitDeckY,
      maxY: ASTRAL_CITADEL_POS.summitDeckY + 1.15,
      yaw: ang,
    });
  }

  return out;
}
// #endregion

// ======================== STATIC CITADEL COLLIDER COLLECTION ======================== \\
// #region Static Citadel Colliders
const cy = ASTRAL_CITADEL_POS.courtyardY;
const ugy = ASTRAL_CITADEL_POS.upperGalleryY;
const minX = ASTRAL_CITADEL_POS.courtyardMinX; // -674
const maxX = ASTRAL_CITADEL_POS.courtyardMaxX; // -586
const minZ = ASTRAL_CITADEL_POS.courtyardMinZ; // -574
const maxZ = ASTRAL_CITADEL_POS.courtyardMaxZ; // -486

export const ASTRAL_CITADEL_SOLID_BOXES: readonly ISolidBuildingBox[] = [
  // 1. Sovereign Gatehouse Bastion Towers & South Curtain Wall
  {
    id: 'astral-gatehouse-bastion-west',
    minX: -640.5,
    maxX: -633.2,
    minZ: -490.2,
    maxZ: -482.8,
    minY: ASTRAL_CITADEL_POS.moatBedY,
    maxY: ugy + 6.5,
  },
  {
    id: 'astral-gatehouse-bastion-east',
    minX: -626.8,
    maxX: -619.5,
    minZ: -490.2,
    maxZ: -482.8,
    minY: ASTRAL_CITADEL_POS.moatBedY,
    maxY: ugy + 6.5,
  },
  {
    id: 'astral-gatehouse-lintel-arch',
    minX: -633.2,
    maxX: -626.8,
    minZ: -488.2,
    maxZ: -483.8,
    minY: cy + 4.4,
    maxY: cy + 8.6,
  },
  {
    id: 'astral-curtain-wall-south-west',
    minX: minX,
    maxX: -640.5,
    minZ: maxZ - 3.6,
    maxZ: maxZ + 0.4,
    minY: ASTRAL_CITADEL_POS.moatBedY,
    maxY: ugy - 0.08,
  },
  {
    id: 'astral-curtain-wall-south-east',
    minX: -619.5,
    maxX: maxX,
    minZ: maxZ - 3.6,
    maxZ: maxZ + 0.4,
    minY: ASTRAL_CITADEL_POS.moatBedY,
    maxY: ugy - 0.08,
  },
  // South outer parapets on curtain wall top
  {
    id: 'astral-parapet-south-west',
    minX: minX,
    maxX: -640.5,
    minZ: maxZ - 0.25,
    maxZ: maxZ + 0.4,
    minY: ugy,
    maxY: ugy + 1.15,
  },
  {
    id: 'astral-parapet-south-east',
    minX: -619.5,
    maxX: maxX,
    minZ: maxZ - 0.25,
    maxZ: maxZ + 0.4,
    minY: ugy,
    maxY: ugy + 1.15,
  },

  // 2. West, East, and North Curtain Walls (walkable top at y = 36.2m, inner/outer parapets 36.2..37.35m)
  {
    id: 'astral-curtain-wall-west',
    minX: minX - 0.4,
    maxX: minX + 3.6,
    minZ: minZ,
    maxZ: maxZ,
    minY: ASTRAL_CITADEL_POS.moatBedY,
    maxY: ugy - 0.08,
  },
  {
    id: 'astral-curtain-wall-east',
    minX: maxX - 3.6,
    maxX: maxX + 0.4,
    minZ: minZ,
    maxZ: maxZ,
    minY: ASTRAL_CITADEL_POS.moatBedY,
    maxY: ugy - 0.08,
  },
  {
    id: 'astral-curtain-wall-north',
    minX: minX,
    maxX: maxX,
    minZ: minZ - 0.4,
    maxZ: minZ + 3.6,
    minY: ASTRAL_CITADEL_POS.moatBedY,
    maxY: ugy - 0.08,
  },
  {
    id: 'astral-parapet-west-outer',
    minX: minX - 0.4,
    maxX: minX + 0.25,
    minZ: minZ,
    maxZ: maxZ,
    minY: ugy,
    maxY: ugy + 1.15,
  },
  {
    id: 'astral-parapet-east-outer',
    minX: maxX - 0.25,
    maxX: maxX + 0.4,
    minZ: minZ,
    maxZ: maxZ,
    minY: ugy,
    maxY: ugy + 1.15,
  },
  {
    id: 'astral-parapet-north-outer',
    minX: minX,
    maxX: maxX,
    minZ: minZ - 0.4,
    maxZ: minZ + 0.25,
    minY: ugy,
    maxY: ugy + 1.15,
  },
  // Inner upper gallery south edge railings (x in [-670, -649] & [-643, -640] on west, [-620, -617] & [-611, -590] on east)
  {
    id: 'astral-gallery-rail-west-a',
    minX: -670.4,
    maxX: ASTRAL_CITADEL_POS.westStairMinX,
    minZ: -548.5,
    maxZ: -547.9,
    minY: ugy,
    maxY: ugy + 1.05,
  },
  {
    id: 'astral-gallery-rail-west-b',
    minX: ASTRAL_CITADEL_POS.westStairMaxX,
    maxX: -640.5,
    minZ: -548.5,
    maxZ: -547.9,
    minY: ugy,
    maxY: ugy + 1.05,
  },
  {
    id: 'astral-gallery-rail-east-a',
    minX: -619.5,
    maxX: ASTRAL_CITADEL_POS.eastStairMinX,
    minZ: -548.5,
    maxZ: -547.9,
    minY: ugy,
    maxY: ugy + 1.05,
  },
  {
    id: 'astral-gallery-rail-east-b',
    minX: ASTRAL_CITADEL_POS.eastStairMaxX,
    maxX: -589.6,
    minZ: -548.5,
    maxZ: -547.9,
    minY: ugy,
    maxY: ugy + 1.05,
  },
  {
    id: 'astral-gallery-rail-north-edge',
    minX: -641.5,
    maxX: -618.5,
    minZ: -567.0,
    maxZ: -566.4,
    minY: ugy,
    maxY: ugy + 1.05,
  },

  // 3. Four Corner Citadel Turret Towers
  {
    id: 'astral-corner-turret-sw',
    minX: minX - 1.5,
    maxX: minX + 4.5,
    minZ: maxZ - 4.5,
    maxZ: maxZ + 1.5,
    minY: ASTRAL_CITADEL_POS.moatBedY,
    maxY: ugy + 7.5,
  },
  {
    id: 'astral-corner-turret-se',
    minX: maxX - 4.5,
    maxX: maxX + 1.5,
    minZ: maxZ - 4.5,
    maxZ: maxZ + 1.5,
    minY: ASTRAL_CITADEL_POS.moatBedY,
    maxY: ugy + 7.5,
  },
  {
    id: 'astral-corner-turret-nw',
    minX: minX - 1.5,
    maxX: minX + 4.5,
    minZ: minZ - 1.5,
    maxZ: minZ + 4.5,
    minY: ASTRAL_CITADEL_POS.moatBedY,
    maxY: ugy + 7.5,
  },
  {
    id: 'astral-corner-turret-ne',
    minX: maxX - 4.5,
    maxX: maxX + 1.5,
    minZ: minZ - 1.5,
    maxZ: minZ + 4.5,
    minY: ASTRAL_CITADEL_POS.moatBedY,
    maxY: ugy + 7.5,
  },

  // 4. Bridge Parapets & Twin Ceremonial Staircase Balustrades
  ...bridgeParapetSegs(),
  ...twinStairRailSegs(),

  // 5. Central Armillary Fountain Basin & Core Pedestal
  ...fountainRimBoxes(),

  // 6. Observatory Rotunda Piers, Relic Vault Walls & Summit Deck Balustrade
  ...rotundaAndSummitBoxes(),

  // 7. East Wing: Enterable Astronomer's Lodge Walls (door at x=-608, z=-524) & Interior Furniture
  {
    id: 'astral-lodge-wall-north',
    minX: ASTRAL_CITADEL_POS.lodgeMinX,
    maxX: ASTRAL_CITADEL_POS.lodgeMaxX,
    minZ: ASTRAL_CITADEL_POS.lodgeMinZ - 0.55,
    maxZ: ASTRAL_CITADEL_POS.lodgeMinZ + 0.35,
    minY: cy,
    maxY: cy + 5.2,
  },
  {
    id: 'astral-lodge-wall-south',
    minX: ASTRAL_CITADEL_POS.lodgeMinX,
    maxX: ASTRAL_CITADEL_POS.lodgeMaxX,
    minZ: ASTRAL_CITADEL_POS.lodgeMaxZ - 0.35,
    maxZ: ASTRAL_CITADEL_POS.lodgeMaxZ + 0.55,
    minY: cy,
    maxY: cy + 5.2,
  },
  {
    id: 'astral-lodge-wall-east',
    minX: ASTRAL_CITADEL_POS.lodgeMaxX - 0.45,
    maxX: ASTRAL_CITADEL_POS.lodgeMaxX + 0.45,
    minZ: ASTRAL_CITADEL_POS.lodgeMinZ,
    maxZ: ASTRAL_CITADEL_POS.lodgeMaxZ,
    minY: cy,
    maxY: cy + 5.2,
  },
  {
    id: 'astral-lodge-wall-west-north',
    minX: ASTRAL_CITADEL_POS.lodgeMinX - 0.45,
    maxX: ASTRAL_CITADEL_POS.lodgeMinX + 0.45,
    minZ: ASTRAL_CITADEL_POS.lodgeMinZ,
    maxZ: -525.55,
    minY: cy,
    maxY: cy + 5.2,
  },
  {
    id: 'astral-lodge-wall-west-south',
    minX: ASTRAL_CITADEL_POS.lodgeMinX - 0.45,
    maxX: ASTRAL_CITADEL_POS.lodgeMinX + 0.45,
    minZ: -522.45,
    maxZ: ASTRAL_CITADEL_POS.lodgeMaxZ,
    minY: cy,
    maxY: cy + 5.2,
  },
  {
    id: 'astral-lodge-wall-west-header',
    minX: ASTRAL_CITADEL_POS.lodgeMinX - 0.45,
    maxX: ASTRAL_CITADEL_POS.lodgeMinX + 0.45,
    minZ: -525.55,
    maxZ: -522.45,
    minY: cy + 3.45,
    maxY: cy + 5.2,
  },
  {
    id: 'astral-lodge-hearth',
    minX: -594.2,
    maxX: -592.3,
    minZ: -526.0,
    maxZ: -522.0,
    minY: ASTRAL_CITADEL_POS.lodgeFloorY,
    maxY: ASTRAL_CITADEL_POS.lodgeRoofY + 2.4,
  },
  {
    id: 'astral-lodge-bed-box',
    minX: -596.6,
    maxX: -593.8,
    minZ: -533.8,
    maxZ: -531.0,
    minY: ASTRAL_CITADEL_POS.lodgeFloorY,
    maxY: ASTRAL_CITADEL_POS.lodgeFloorY + 0.95,
  },
  {
    id: 'astral-lodge-drafting-table',
    minX: -601.5,
    maxX: -598.5,
    minZ: -525.4,
    maxZ: -522.6,
    minY: ASTRAL_CITADEL_POS.lodgeFloorY,
    maxY: ASTRAL_CITADEL_POS.lodgeFloorY + 1.05,
  },
  {
    id: 'astral-lodge-bookshelf-north',
    minX: -603.5,
    maxX: -598.5,
    minZ: -535.4,
    maxZ: -534.2,
    minY: ASTRAL_CITADEL_POS.lodgeFloorY,
    maxY: ASTRAL_CITADEL_POS.lodgeFloorY + 2.9,
  },

  // 8. West Wing: Archery Pavilion Posts
  ...[
    [-652.0, -530.5],
    [-652.0, -513.5],
    [-656.0, -530.5],
    [-656.0, -513.5],
  ].map(([px, pz], idx) => ({
    id: `astral-archery-canopy-post-${idx}`,
    minX: px - 0.25,
    maxX: px + 0.25,
    minZ: pz - 0.25,
    maxZ: pz + 0.25,
    minY: cy,
    maxY: cy + 3.8,
  })),

  // 9. Static Guardian Statues (Pedestal + Body)
  ...ASTRAL_CITADEL_STATUES.flatMap((st) => [
    {
      id: `${st.id}-pedestal`,
      minX: st.x - st.pedestalHalf,
      maxX: st.x + st.pedestalHalf,
      minZ: st.z - st.pedestalHalf,
      maxZ: st.z + st.pedestalHalf,
      minY: st.y,
      maxY: st.y + st.pedestalHeight,
      yaw: st.yaw,
    },
    {
      id: `${st.id}-body`,
      minX: st.x - 0.72,
      maxX: st.x + 0.72,
      minZ: st.z - 0.68,
      maxZ: st.z + 0.68,
      minY: st.y + st.pedestalHeight,
      maxY: st.y + st.pedestalHeight + st.statueScale * 1.85,
      yaw: st.yaw,
    },
  ]),

  // 10. Dial Pedestals, Chests, Summit Telescope, Lantern Pylons, Archery Targets & Tree Trunks
  ...ASTRAL_CITADEL_DIALS.map((d) => ({
    id: `${d.id}-pedestal`,
    minX: d.x - 0.85,
    maxX: d.x + 0.85,
    minZ: d.z - 0.85,
    maxZ: d.z + 0.85,
    minY: d.y,
    maxY: d.y + 1.45,
  })),
  ...ASTRAL_CITADEL_CHESTS.map((c) => ({
    id: `${c.id}-box`,
    minX: c.x - 0.75,
    maxX: c.x + 0.75,
    minZ: c.z - 0.55,
    maxZ: c.z + 0.55,
    minY: c.y,
    maxY: c.y + 0.9,
  })),
  {
    id: 'astral-summit-telescope-mount',
    minX: -630.9,
    maxX: -629.1,
    minZ: -551.4,
    maxZ: -549.6,
    minY: ASTRAL_CITADEL_POS.summitDeckY,
    maxY: ASTRAL_CITADEL_POS.summitDeckY + 2.3,
  },
  ...ASTRAL_LANTERN_PYLONS.map((p) => ({
    id: `${p.id}-box`,
    minX: p.x - 0.45,
    maxX: p.x + 0.45,
    minZ: p.z - 0.45,
    maxZ: p.z + 0.45,
    minY: p.y,
    maxY: p.y + 3.4,
  })),
  ...ASTRAL_ARCHERY_TARGETS.map((tgt) => ({
    id: `${tgt.id}-box`,
    minX: tgt.x - ARCHERY_TARGET_DIMENSIONS.standHalfDepthZ,
    maxX: tgt.x + ARCHERY_TARGET_DIMENSIONS.standHalfDepthZ,
    minZ: tgt.z - ARCHERY_TARGET_DIMENSIONS.standHalfWidthX,
    maxZ: tgt.z + ARCHERY_TARGET_DIMENSIONS.standHalfWidthX,
    minY: ASTRAL_CITADEL_POS.courtyardY,
    maxY: ASTRAL_CITADEL_POS.courtyardY + ARCHERY_TARGET_DIMENSIONS.totalHeight,
  })),
  ...ASTRAL_GARDEN_TREES.map((t) => ({
    id: `${t.id}-trunk`,
    minX: t.x - 0.48,
    maxX: t.x + 0.48,
    minZ: t.z - 0.48,
    maxZ: t.z + 0.48,
    minY: t.y,
    maxY: t.y + 4.8,
  })),
] as const;

export const ASTRAL_VAULT_GATE_BOX: ISolidBuildingBox = {
  id: 'astral-sanctuary-vault-gate',
  minX: ASTRAL_CITADEL_POS.vaultMinX,
  maxX: ASTRAL_CITADEL_POS.vaultMaxX,
  minZ: ASTRAL_CITADEL_POS.vaultGateZ - 0.45,
  maxZ: ASTRAL_CITADEL_POS.vaultGateZ + 0.45,
  minY: ASTRAL_CITADEL_POS.rotundaFloorY,
  maxY: ASTRAL_CITADEL_POS.rotundaFloorY + 4.2,
};
// #endregion
