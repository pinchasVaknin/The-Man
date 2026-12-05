// ============================================================================
// MODULE: World / Domain / Landmarks / Atlantis / Colliders
// DESIGN: Solid architectural colliders matching the Colosseum, Gateways, Throne,
//         Citadel, Poseidon Acropolis, Palaces, and Dead King Statue 1:1 (SRP)
// SUMMARY: Exposes ATLANTIS_SOLID_BOXES for player physics & F3 debug wireframes.
// ============================================================================

import type { ISolidBuildingBox } from '../../worldTypes';
import {
  ATLANTIS_DEAD_KING_STATUE_POS,
  ATLANTIS_NORTH_CITADEL_POS,
  ATLANTIS_PALACE_DISTRICTS,
  ATLANTIS_POSEIDON_STATUE_POS,
  ATLANTIS_THRONE_DAIS,
  RUINED_ATLANTIS_POS,
} from './atlantisLayout';

const Y0 = RUINED_ATLANTIS_POS.arenaFloorY;

/**
 * Summary: Builds Colosseum outer drum wall segments between the 4 Cardinal Gateways,
 *          plus solid Gateway jamb pillars leaving full clear passages for walking/swimming.
 */
function buildColosseumWallColliders(): ISolidBuildingBox[] {
  const boxes: ISolidBuildingBox[] = [];
  const cx = RUINED_ATLANTIS_POS.x;
  const cz = RUINED_ATLANTIS_POS.z;
  const midR = (RUINED_ATLANTIS_POS.colosseumWallInnerR + RUINED_ATLANTIS_POS.colosseumWallOuterR) * 0.5; // 48.7m
  const wallMaxY = RUINED_ATLANTIS_POS.colosseumRimY; // -16.5m (sits atop rim)

  // 4 Quadrant arcs between cardinal gateways (each quadrant has 4 solid wall chords matching the drum arc)
  for (let q = 0; q < 4; q++) {
    const startAngle = q * (Math.PI / 2) + 0.145;
    const endAngle = (q + 1) * (Math.PI / 2) - 0.145;
    const segmentsPerQuad = 5;
    for (let s = 0; s < segmentsPerQuad; s++) {
      const aMid = startAngle + ((s + 0.5) / segmentsPerQuad) * (endAngle - startAngle);
      const px = cx + Math.cos(aMid) * midR;
      const pz = cz + Math.sin(aMid) * midR;
      const halfSpan = 4.2;
      boxes.push({
        id: `atlantis-colosseum-wall-${q}-${s}`,
        minX: px - halfSpan,
        maxX: px + halfSpan,
        minZ: pz - halfSpan,
        maxZ: pz + halfSpan,
        minY: Y0 - 0.5,
        maxY: wallMaxY,
      });
    }
  }

  // 4 Cardinal Gateway Jamb Pillars (clear width 10.4m between centerlines, solid piers on each side)
  const gateways: ReadonlyArray<{ id: string; nx: number; nz: number }> = [
    { id: 'east', nx: 1, nz: 0 },
    { id: 'south', nx: 0, nz: 1 },
    { id: 'west', nx: -1, nz: 0 },
    { id: 'north', nx: 0, nz: -1 },
  ];
  for (const gw of gateways) {
    const px = -gw.nz;
    const pz = gw.nx;
    for (const side of [-1, 1] as const) {
      const jx = cx + gw.nx * midR + px * side * 6.4;
      const jz = cz + gw.nz * midR + pz * side * 6.4;
      boxes.push({
        id: `atlantis-gate-${gw.id}-jamb-${side < 0 ? 'a' : 'b'}`,
        minX: jx - 1.15,
        maxX: jx + 1.15,
        minZ: jz - 1.15,
        maxZ: jz + 1.15,
        minY: Y0 - 0.5,
        maxY: wallMaxY + 3.2,
      });
    }
  }
  return boxes;
}

/**
 * Summary: Solid collision boxes across Deep-Sea Atlantis landmarks and monuments.
 */
export const ATLANTIS_SOLID_BOXES: readonly ISolidBuildingBox[] = [
  ...buildColosseumWallColliders(),

  // Dead King Skeleton Statue Pedestal & Body in SE Necropolis
  {
    id: 'atlantis-dead-king-statue-pedestal',
    minX: ATLANTIS_DEAD_KING_STATUE_POS.x - ATLANTIS_DEAD_KING_STATUE_POS.pedestalHalfExtent,
    maxX: ATLANTIS_DEAD_KING_STATUE_POS.x + ATLANTIS_DEAD_KING_STATUE_POS.pedestalHalfExtent,
    minZ: ATLANTIS_DEAD_KING_STATUE_POS.z - ATLANTIS_DEAD_KING_STATUE_POS.pedestalHalfExtent,
    maxZ: ATLANTIS_DEAD_KING_STATUE_POS.z + ATLANTIS_DEAD_KING_STATUE_POS.pedestalHalfExtent,
    minY: ATLANTIS_DEAD_KING_STATUE_POS.baseY,
    maxY: ATLANTIS_DEAD_KING_STATUE_POS.baseY + ATLANTIS_DEAD_KING_STATUE_POS.pedestalHeight,
  },
  {
    id: 'atlantis-dead-king-statue-body',
    minX: ATLANTIS_DEAD_KING_STATUE_POS.x - 2.4,
    maxX: ATLANTIS_DEAD_KING_STATUE_POS.x + 2.4,
    minZ: ATLANTIS_DEAD_KING_STATUE_POS.z - 2.4,
    maxZ: ATLANTIS_DEAD_KING_STATUE_POS.z + 2.4,
    minY: ATLANTIS_DEAD_KING_STATUE_POS.baseY + ATLANTIS_DEAD_KING_STATUE_POS.pedestalHeight,
    maxY:
      ATLANTIS_DEAD_KING_STATUE_POS.baseY +
      ATLANTIS_DEAD_KING_STATUE_POS.pedestalHeight +
      ATLANTIS_DEAD_KING_STATUE_POS.statueScale,
  },

  // Sovereign Boss Throne Backrest Stone Slab (North Arena)
  {
    id: 'atlantis-boss-throne-back',
    minX: ATLANTIS_THRONE_DAIS.x - 2.8,
    maxX: ATLANTIS_THRONE_DAIS.x + 2.8,
    minZ: ATLANTIS_THRONE_DAIS.z - 2.6,
    maxZ: ATLANTIS_THRONE_DAIS.z - 0.8,
    minY: ATLANTIS_THRONE_DAIS.topY,
    maxY: ATLANTIS_THRONE_DAIS.topY + 6.4,
  },

  // North Grand Citadel Core Sanctuary & Spire Plinth
  {
    id: 'atlantis-north-citadel-core',
    minX: ATLANTIS_NORTH_CITADEL_POS.x - 7.5,
    maxX: ATLANTIS_NORTH_CITADEL_POS.x + 7.5,
    minZ: ATLANTIS_NORTH_CITADEL_POS.z - 7.5,
    maxZ: ATLANTIS_NORTH_CITADEL_POS.z + 7.5,
    minY: ATLANTIS_NORTH_CITADEL_POS.terraceTopY,
    maxY: ATLANTIS_NORTH_CITADEL_POS.spireTopY,
  },

  // Northeast Poseidon Statue Pedestal & Titan Body
  {
    id: 'atlantis-poseidon-pedestal',
    minX: ATLANTIS_POSEIDON_STATUE_POS.x - 6.5,
    maxX: ATLANTIS_POSEIDON_STATUE_POS.x + 6.5,
    minZ: ATLANTIS_POSEIDON_STATUE_POS.z - 6.5,
    maxZ: ATLANTIS_POSEIDON_STATUE_POS.z + 6.5,
    minY: ATLANTIS_POSEIDON_STATUE_POS.terraceTopY,
    maxY: ATLANTIS_POSEIDON_STATUE_POS.pedestalTopY,
  },
  {
    id: 'atlantis-poseidon-colossus',
    minX: ATLANTIS_POSEIDON_STATUE_POS.x - 3.8,
    maxX: ATLANTIS_POSEIDON_STATUE_POS.x + 3.8,
    minZ: ATLANTIS_POSEIDON_STATUE_POS.z - 3.8,
    maxZ: ATLANTIS_POSEIDON_STATUE_POS.z + 3.8,
    minY: ATLANTIS_POSEIDON_STATUE_POS.pedestalTopY,
    maxY: ATLANTIS_POSEIDON_STATUE_POS.pedestalTopY + 15.0,
  },

  // NW Royal Baths & SW Sunken Basilica Core Rotunda Columns
  ...ATLANTIS_PALACE_DISTRICTS.slice(0, 2).map((d) => ({
    id: `atlantis-${d.id}-shrine`,
    minX: d.x - 5.2,
    maxX: d.x + 5.2,
    minZ: d.z - 5.2,
    maxZ: d.z + 5.2,
    minY: d.floorY,
    maxY: d.floorY + 11.5,
  })),
] as const;
