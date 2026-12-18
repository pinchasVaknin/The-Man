// ============================================================================
// MODULE: World / Models / Terrain And Water Model
// DESIGN: 7x7 chunked procedural terrain mesh and animated physical water surface (SRP)
// SUMMARY: Constructs multi-biome terrain chunks with procedural shaders and puddles,
//          along with real-time wave-deformed reflective water surface mesh.
// ============================================================================

// ======================== IMPORTS & DEPENDENCIES ======================== \\
// #region Imports & Dependencies
import * as THREE from 'three';
import {
  WATER_LEVEL,
  SOUTHERN_MINE_POS,
  VOLCANO_SANCTUM_POS,
  MURKY_SWAMP_BIOME_POS,
  groundHeightAt,
  getSurfaceNormalAt,
  trailFactorAt,
  birchGroveFactorAt,
  regionalForestDensityAt,
  southwestOasisBiomeFactorAt,
  northernSnowZoneFactorAt,
  isInsideSacredCloudMountainNoSnowZone,
  sacredMountainApproachDistanceAt,
  SACRED_CLOUD_MOUNTAIN_POS,
  DRAGON_PORTAL_SHRINE_POS,
  PLAYABLE_RADIUS,
  toSurfaceShrineLocal,
  fbm2D,
  kukulkanJungleFactorAt,
} from '../../terrainMath';
import {
  volcanicBadlandsFactorAt,
  northernTundraFactorAt,
  murkySwampBiomeFactorAt,
  easternCoastlineXAt,
} from '../../systems/terrainAndBiomeSystem';
import type { IWorldModelBuildContext } from '../types';
// #endregion

// ======================== SHADER HELPERS ======================== \\
// #region Shader Helpers
/**
 * Summary: Attaches a dynamic vertex wave and fragment normal ripple deformation shader to water materials.
 * @param mat Material to patch in place.
 * @param waveHeight Wave amplitude in meters.
 * @param rippleStrength Normal ripple strength.
 * @param animatedWaterMaterials List that collects the material for per-frame time updates.
 */
export function attachAnimatedWaterWaveShader(
  mat: THREE.MeshPhysicalMaterial,
  waveHeight = 0.045,
  rippleStrength = 0.042,
  animatedWaterMaterials?: THREE.MeshPhysicalMaterial[]
): void {
  mat.userData.uTime = { value: 0 };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = mat.userData.uTime;
    shader.vertexShader =
      `uniform float uTime;\nvarying vec3 vWaterWorldPos;\n` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vec4 wp = modelMatrix * vec4(transformed, 1.0);
        float p1 = dot(wp.xz, vec2(0.52, 0.34));
        float p2 = dot(wp.xz, vec2(-0.44, 0.58));
        float p3 = dot(wp.xz, vec2(0.95, -0.78));
        float w1 = sin(p1 + uTime * 1.75) * ${waveHeight.toFixed(4)};
        float w2 = cos(p2 - uTime * 1.40) * ${(waveHeight * 0.72).toFixed(4)};
        float w3 = sin(p3 + uTime * 2.25) * ${(waveHeight * 0.38).toFixed(4)};
        transformed.y += w1 + w2 + w3;
        vWaterWorldPos = wp.xyz;
        `
      );
    shader.fragmentShader =
      `uniform float uTime;\nvarying vec3 vWaterWorldPos;\n` +
      shader.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `
        if (vWaterWorldPos.y > -2.5 && vWaterWorldPos.x > -225.0 && vWaterWorldPos.x < 100.0 && vWaterWorldPos.z > 414.0 && vWaterWorldPos.z < 735.0) {
          discard;
        }
        #include <normal_fragment_maps>
        // Multi-directional incommensurate wave ripples with distance attenuation (prevents axis-aligned dot-grid specular aliasing)
        float camDist = length(cameraPosition - vWaterWorldPos);
        float distFade = 1.0 - smoothstep(26.0, 145.0, camDist);
        float r1 = dot(vWaterWorldPos.xz, vec2(1.42, 0.91));
        float r2 = dot(vWaterWorldPos.xz, vec2(-1.12, 1.54));
        float r3 = dot(vWaterWorldPos.xz, vec2(0.58, -1.96));
        float dr1 = cos(r1 + uTime * 2.35);
        float dr2 = sin(r2 - uTime * 1.95);
        float dr3 = cos(r3 + uTime * 2.75);
        float rx = (dr1 * 0.84 - dr2 * 0.59 + dr3 * 0.28) * ${(rippleStrength * 0.52).toFixed(4)} * distFade;
        float rz = (dr1 * 0.54 + dr2 * 0.81 - dr3 * 0.96) * ${(rippleStrength * 0.52).toFixed(4)} * distFade;
        normal = normalize(normal + vec3(rx, 0.0, rz));
        `
      );
  };
  if (animatedWaterMaterials) {
    animatedWaterMaterials.push(mat);
  }
}

function smoothstepLocal(edge0: number, edge1: number, val: number): number {
  const t = Math.max(0, Math.min(1, (val - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}
// #endregion

// ======================== BUILD TERRAIN & WATER ======================== \\
// #region Build Terrain & Water
/**
 * Summary: Meshes and material uniforms generated for ground terrain and water planes.
 * Design: Supplies terrain mesh, custom shader uniforms, and swimmable water surfaces.
 */
export interface ITerrainAndWaterResult {
  readonly waterMaterial: THREE.MeshPhysicalMaterial;
  readonly terrainMaterial: THREE.MeshStandardMaterial;
}

/**
 * Summary: Builds the 7x7 spatially chunked terrain grid and the animated central water surface mesh.
 * @param ctx Shared build context (scene, textures, disposal lists).
 * @returns Terrain material and water meshes for later updates.
 */
export function buildTerrainAndWaterModel(ctx: IWorldModelBuildContext): ITerrainAndWaterResult {
  const { scene, textures, isSoftwareGl, disposableGeometries, disposableMaterials, animatedWaterMaterials, distanceCulledObjects } = ctx;

  textures.terrainAlbedo.repeat.set(28, 28);
  textures.terrainBump.repeat.set(28, 28);

  // 1. SPATIALLY CHUNKED TERRAIN MESH (7x7 Grid of 220m Chunks = 1,540m x 1,540m)
  const terrainMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    map: textures.terrainAlbedo,
    bumpMap: textures.terrainBump,
    bumpScale: 0.08,
    roughness: 0.88,
    metalness: 0.04,
  });
  terrainMat.userData.uWetness = { value: 0.0 };
  terrainMat.userData.uTime = { value: 0.0 };
  terrainMat.onBeforeCompile = (shader) => {
    shader.uniforms.uWetness = terrainMat.userData.uWetness;
    shader.uniforms.uTime = terrainMat.userData.uTime;
    shader.vertexShader =
      `varying vec3 vTerrainWorldPos;\nvarying vec3 vTerrainWorldNormal;\n` +
      shader.vertexShader.replace(
        '#include <worldpos_vertex>',
        `
        #include <worldpos_vertex>
        vTerrainWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vTerrainWorldNormal = normalize((modelMatrix * vec4(objectNormal, 0.0)).xyz);
        `
      );
    shader.fragmentShader =
      `uniform float uWetness;\nuniform float uTime;\nvarying vec3 vTerrainWorldPos;\nvarying vec3 vTerrainWorldNormal;\n` +
      shader.fragmentShader
        .replace(
          '#include <clipping_planes_fragment>',
          `
          #include <clipping_planes_fragment>
          // Carve a real tunnel entrance opening into the steep North face of the Far-South Dwarven Mine Mountain
          if (abs(vTerrainWorldPos.x - (${SOUTHERN_MINE_POS.x.toFixed(1)})) < 5.05 && vTerrainWorldPos.z > ${(SOUTHERN_MINE_POS.entranceZ - 1.15).toFixed(2)} && vTerrainWorldPos.z < ${(SOUTHERN_MINE_POS.entranceZ + 34.5).toFixed(1)} && vTerrainWorldPos.y > 1.85 && vTerrainWorldPos.y < 9.5) {
            discard;
          }
          // Carve arched ground-level tunnel portal openings at the 3 Mountain Bear Caves while keeping the floor intact and mountain peak solid above
          {
            // Cave 0: (-85, -76), facingYaw = 0 (+Z entrance), floorY = 2.2
            float c0x = vTerrainWorldPos.x - (-85.0);
            float c0z = vTerrainWorldPos.z - (-76.0);
            float c0y = vTerrainWorldPos.y - 2.2;
            if (c0z > -9.0 && c0z < 6.45 && c0y > 0.05 && ((c0x * c0x) / 19.5 + ((c0y - 0.35) * (c0y - 0.35)) / 22.5) < 1.0) {
              discard;
            }
            // Cave 1: (-186, -45), facingYaw = PI/2 (+X entrance), floorY = 2.25
            float c1x = -(vTerrainWorldPos.z - (-45.0));
            float c1z = vTerrainWorldPos.x - (-186.0);
            float c1y = vTerrainWorldPos.y - 2.25;
            if (c1z > -9.0 && c1z < 6.45 && c1y > 0.05 && ((c1x * c1x) / 19.5 + ((c1y - 0.35) * (c1y - 0.35)) / 22.5) < 1.0) {
              discard;
            }
            // Cave 2: (38, 294), facingYaw = PI (-Z entrance), floorY = 2.25 (unpopulated deep Southern Forest hill)
            float c2x = -(vTerrainWorldPos.x - 38.0);
            float c2z = -(vTerrainWorldPos.z - 294.0);
            float c2y = vTerrainWorldPos.y - 2.25;
            if (c2z > -9.0 && c2z < 6.45 && c2y > 0.05 && ((c2x * c2x) / 19.5 + ((c2y - 0.35) * (c2y - 0.35)) / 22.5) < 1.0) {
              discard;
            }
            // Colossal Volcano Sanctum: (-620, 115), 3 Cardinal Baffled Corridors (East +X, North -Z, South +Z), floorY = 3.2
            float vkx = vTerrainWorldPos.x - (${VOLCANO_SANCTUM_POS.x.toFixed(1)});
            float vkz = vTerrainWorldPos.z - (${VOLCANO_SANCTUM_POS.z.toFixed(1)});
            float vky = vTerrainWorldPos.y - (${VOLCANO_SANCTUM_POS.floorY.toFixed(1)});
            if (vky > 0.06 && vky < 9.8) {
              float eastHalfW = (vkx > 44.5 && vkx < 69.5) ? 11.4 : 5.1;
              if (vkx > 26.0 && vkx < 96.5 && abs(vkz) < eastHalfW) {
                discard;
              }
              float northHalfW = (vkz < -44.5 && vkz > -69.5) ? 11.4 : 5.1;
              if (vkz < -26.0 && vkz > -96.5 && abs(vkx) < northHalfW) {
                discard;
              }
              float southHalfW = (vkz > 44.5 && vkz < 69.5) ? 11.4 : 5.1;
              if (vkz > 26.0 && vkz < 96.5 && abs(vkx) < southHalfW) {
                discard;
              }
            }
          }
          float pWave1 = sin(vTerrainWorldPos.x * 0.24 + cos(vTerrainWorldPos.z * 0.21) * 1.6);
          float pWave2 = cos(vTerrainWorldPos.z * 0.31 - sin(vTerrainWorldPos.x * 0.27) * 1.4);
          float pWave3 = sin((vTerrainWorldPos.x + vTerrainWorldPos.z) * 0.52);
          float puddleField = (pWave1 * 0.45 + pWave2 * 0.35 + pWave3 * 0.20) * 0.5 + 0.5;
          float flatGroundMask = smoothstep(0.90, 0.965, vTerrainWorldNormal.y)
            * smoothstep(0.35, 0.75, vTerrainWorldPos.y)
            * (1.0 - smoothstep(12.5, 15.5, vTerrainWorldPos.y));
          float puddleMask = smoothstep(0.54, 0.67, puddleField) * flatGroundMask * smoothstep(0.12, 0.82, uWetness);
          `
        )
        .replace(
          '#include <color_fragment>',
          `
          #include <color_fragment>
          if (uWetness > 0.01) {
            // Dampen & darken soil, grass, trails, and rock when wet
            diffuseColor.rgb *= mix(1.0, 0.64, uWetness * 0.85);
            // Reflective sky-tinted standing water puddles in low flat basins
            vec3 puddleTint = vec3(0.20, 0.30, 0.42);
            diffuseColor.rgb = mix(diffuseColor.rgb, puddleTint, puddleMask * 0.84);
          }
          // Animated glowing magma veins & lava fissures on the Colossal Western Volcano Sanctum cone & Badlands
          {
            vec2 volDelta = vTerrainWorldPos.xz - vec2(${VOLCANO_SANCTUM_POS.x.toFixed(1)}, ${VOLCANO_SANCTUM_POS.z.toFixed(1)});
            float volR = length(volDelta);
            if (volR < 240.0) {
              float volAng = atan(volDelta.y, volDelta.x);
              float veinWave = abs(sin(volAng * 9.0 + volR * 0.085 + sin(volR * 0.18) * 0.7));
              float coneVeinMask = (1.0 - smoothstep(0.0, 0.19, veinWave))
                * smoothstep(${(VOLCANO_SANCTUM_POS.floorY + 6.0).toFixed(1)}, ${(VOLCANO_SANCTUM_POS.floorY + 20.0).toFixed(1)}, vTerrainWorldPos.y)
                * (1.0 - smoothstep(${(VOLCANO_SANCTUM_POS.outerRadius - 12.0).toFixed(1)}, ${(VOLCANO_SANCTUM_POS.outerRadius - 2.0).toFixed(1)}, volR));
              float badlandsCrackWave = abs(sin(volAng * 6.0 + volR * 0.055 + cos(volR * 0.12) * 0.5));
              float badlandsFissure = (1.0 - smoothstep(0.0, 0.085, badlandsCrackWave))
                * smoothstep(102.0, 118.0, volR)
                * (1.0 - smoothstep(190.0, 235.0, volR));
              float craterGlow = (1.0 - smoothstep(24.0, 36.5, volR)) * smoothstep(42.0, 58.0, vTerrainWorldPos.y);
              float lavaPulse = 0.78 + 0.22 * sin(uTime * 3.4 - volR * 0.28);
              float totalLava = clamp(max(max(coneVeinMask * 0.92, badlandsFissure * 0.75), craterGlow), 0.0, 1.0) * lavaPulse;
              vec3 moltenColor = mix(vec3(0.95, 0.22, 0.02), vec3(1.0, 0.68, 0.12), totalLava);
              diffuseColor.rgb = mix(diffuseColor.rgb, moltenColor, totalLava * 0.88);
            }
          }
          `
        )
        .replace(
          '#include <emissivemap_fragment>',
          `
          #include <emissivemap_fragment>
          {
            vec2 volDeltaE = vTerrainWorldPos.xz - vec2(${VOLCANO_SANCTUM_POS.x.toFixed(1)}, ${VOLCANO_SANCTUM_POS.z.toFixed(1)});
            float volRE = length(volDeltaE);
            if (volRE < 240.0) {
              float volAngE = atan(volDeltaE.y, volDeltaE.x);
              float veinWaveE = abs(sin(volAngE * 9.0 + volRE * 0.085 + sin(volRE * 0.18) * 0.7));
              float coneVeinMaskE = (1.0 - smoothstep(0.0, 0.18, veinWaveE))
                * smoothstep(${(VOLCANO_SANCTUM_POS.floorY + 6.5).toFixed(1)}, ${(VOLCANO_SANCTUM_POS.floorY + 21.0).toFixed(1)}, vTerrainWorldPos.y)
                * (1.0 - smoothstep(${(VOLCANO_SANCTUM_POS.outerRadius - 12.0).toFixed(1)}, ${(VOLCANO_SANCTUM_POS.outerRadius - 2.0).toFixed(1)}, volRE));
              float badlandsCrackWaveE = abs(sin(volAngE * 6.0 + volRE * 0.055 + cos(volRE * 0.12) * 0.5));
              float badlandsFissureE = (1.0 - smoothstep(0.0, 0.08, badlandsCrackWaveE))
                * smoothstep(102.0, 118.0, volRE)
                * (1.0 - smoothstep(190.0, 235.0, volRE));
              float craterGlowE = (1.0 - smoothstep(24.5, 36.0, volRE)) * smoothstep(42.0, 58.0, vTerrainWorldPos.y);
              float lavaPulseE = 0.8 + 0.2 * sin(uTime * 3.4 - volRE * 0.28);
              float lavaStrength = max(max(coneVeinMaskE, badlandsFissureE * 0.7), craterGlowE) * lavaPulseE;
              totalEmissiveRadiance += vec3(1.35, 0.36, 0.04) * lavaStrength;
            }
          }
          `
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
          #include <roughnessmap_fragment>
          if (uWetness > 0.01) {
            roughnessFactor = mix(roughnessFactor, 0.20, uWetness * 0.78);
            roughnessFactor = mix(roughnessFactor, 0.03, puddleMask);
          }
          `
        )
        .replace(
          '#include <metalnessmap_fragment>',
          `
          #include <metalnessmap_fragment>
          if (uWetness > 0.01) {
            metalnessFactor = mix(metalnessFactor, 0.16, uWetness * 0.5);
            metalnessFactor = mix(metalnessFactor, 0.58, puddleMask);
          }
          `
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
          #include <normal_fragment_maps>
          if (puddleMask > 0.02) {
            vec2 cellUv = fract(vTerrainWorldPos.xz * 0.45) - 0.5;
            float ring = sin(length(cellUv) * 42.0 - uTime * 14.0) * exp(-length(cellUv) * 4.5);
            float ripple = ring * puddleMask * 0.09;
            normal = normalize(normal + vec3(ripple, 0.0, -ripple));
          }
          `
        );
  };
  disposableMaterials.push(terrainMat);

  const cSand = new THREE.Color(0xb8a47e);
  const cLakebed = new THREE.Color(0x1b3a44);
  const cDeepSea = new THREE.Color(0x072336);
  const cMeadow = new THREE.Color(0x52823a);
  const cLush = new THREE.Color(0x3d692b);
  const cForest = new THREE.Color(0x2d4f20);
  const cBirchFloor = new THREE.Color(0x7a6532);
  const cSavannaDirt = new THREE.Color(0xb58852);
  const cDesertSand = new THREE.Color(0xdcb478);
  const cDesertTerracotta = new THREE.Color(0xc27d4e);
  const cTrail = new THREE.Color(0x8c7355);
  const cSnowTrail = new THREE.Color(0xeaf2fa);
  const cRock = new THREE.Color(0x706c66);
  const cPeak = new THREE.Color(0x9b9790);
  const cAlpineCliff = new THREE.Color(0x2d3544);
  const cSnow = new THREE.Color(0xeef5fc);
  const cVolcanoBasalt = new THREE.Color(0x1d1716);
  const cVolcanoAsh = new THREE.Color(0x382e2b);
  const cVolcanoMagma = new THREE.Color(0xf24c13);
  const cSwampPeatMud = new THREE.Color(0x2d271c);
  const cSwampMoss = new THREE.Color(0x334d24);
  const cSwampBogBed = new THREE.Color(0x1c2b1e);
  const cJungleFloor = new THREE.Color(0x265e22);
  const tmpColor = new THREE.Color();
  const tmpDesertColor = new THREE.Color();

  const chunkSize = 220;
  const chunkSegs = isSoftwareGl ? 34 : 44;
  const gridRadius = 7;

  const buildTerrainChunk = (cx: number, cz: number) => {
    const chunkGeo = new THREE.PlaneGeometry(chunkSize, chunkSize, chunkSegs, chunkSegs);
    chunkGeo.rotateX(-Math.PI / 2);
    disposableGeometries.push(chunkGeo);

    const posAttr = chunkGeo.attributes.position;
    const vertCount = posAttr.count;
    const colors = new Float32Array(vertCount * 3);

    // Pass 1: Sample ground height once per vertex (tucking coarse 5m visual chunk cleanly beneath the 0.75m polar Sacred Mountain mesh)
    for (let i = 0; i < vertCount; i++) {
      const wx = cx + posAttr.getX(i);
      const wz = cz + posAttr.getZ(i);
      let vy = groundHeightAt(wx, wz);
      const smDx = wx - SACRED_CLOUD_MOUNTAIN_POS.x;
      const smDz = wz - SACRED_CLOUD_MOUNTAIN_POS.z;
      const smR = Math.hypot(smDx, smDz);
      if (smR < 89.5) {
        const underW = smoothstepLocal(89.5, 80.0, smR);
        vy = vy * (1.0 - underW) + 18.0 * underW;
      }
      posAttr.setY(i, vy);
    }

    // Compute analytical mesh normals directly from the height grid instead of 4 extra groundHeightAt calls per vertex
    chunkGeo.computeVertexNormals();
    const normalAttr = chunkGeo.attributes.normal;

    // Pass 2: Compute biome vertex colors using precomputed y and normal.ny
    for (let i = 0; i < vertCount; i++) {
      const wx = cx + posAttr.getX(i);
      const wz = cz + posAttr.getZ(i);
      const y = posAttr.getY(i);
      const ny = normalAttr.getY(i);

      const tf = trailFactorAt(wx, wz);
      const bf = birchGroveFactorAt(wx, wz);
      const swDesert = southwestOasisBiomeFactorAt(wx, wz);
      const noSnowSacred = isInsideSacredCloudMountainNoSnowZone(wx, wz);
      const tundraFactor = noSnowSacred ? 0 : northernTundraFactorAt(wx, wz);
      const snowFactor = noSnowSacred ? 0 : northernSnowZoneFactorAt(wx, wz);
      const coastX = easternCoastlineXAt(wz);
      const macroNoise = fbm2D(wx * 0.035 + 2.1, wz * 0.035 - 6.3, 2) * 0.5 + 0.5;

      if (y < WATER_LEVEL - 0.6) {
        if (y < WATER_LEVEL - 2.0) {
          const deepT = Math.min(1, Math.max(0, (WATER_LEVEL - 2.0 - y) / 4.5));
          tmpColor.copy(cLakebed).lerp(cDeepSea, deepT);
        } else {
          const shoalT = Math.max(0, Math.min(1, (y - (WATER_LEVEL - 2.0)) / 1.4));
          tmpColor.copy(cLakebed).lerp(cSand, shoalT * 0.65);
        }
      } else if (y < WATER_LEVEL + 0.42 || (wx >= coastX - 16.0 && y < WATER_LEVEL + 1.15)) {
        const maxBeachY = wx >= coastX - 16.0 ? WATER_LEVEL + 1.15 : WATER_LEVEL + 0.42;
        const shoreT = Math.max(0, Math.min(1, (y - (WATER_LEVEL - 0.6)) / (maxBeachY - (WATER_LEVEL - 0.6))));
        tmpColor.copy(cSand).lerp(cMeadow, shoreT * shoreT);
      } else {
        tmpColor.copy(cMeadow).lerp(cLush, macroNoise);
        const forestDensity = regionalForestDensityAt(wx, wz);
        if (bf > 0.05) {
          tmpColor.lerp(cBirchFloor, bf * 0.72);
        } else if (forestDensity > 0.35 && swDesert < 0.25) {
          const forestFloorWeight = smoothstepLocal(0.35, 0.85, forestDensity) * 0.68 * (1.0 - swDesert * 4.0);
          tmpColor.lerp(cForest, forestFloorWeight);
        }
        // Vast South-West Savanna Dirt, Terracotta Canyon Soil & Golden Desert Sands
        if (swDesert > 0.02) {
          tmpDesertColor
            .copy(cSavannaDirt)
            .lerp(cDesertSand, smoothstepLocal(0.25, 0.85, swDesert))
            .lerp(cDesertTerracotta, macroNoise * 0.38);
          tmpColor.lerp(tmpDesertColor, Math.min(0.96, swDesert * 1.08));
        }
        // Gradual Northern Taiga & Frost Tundra Ecotone before Alpine Snow
        if (tundraFactor > 0.04) {
          tmpColor.lerp(cPeak, tundraFactor * 0.55);
          tmpColor.lerp(cSnow, Math.max(0, tundraFactor - 0.35) * 0.48);
        }
        // Deep Emerald Rainforest halo around the Kukulkan-Angkor Sanctuary
        const jungleF = kukulkanJungleFactorAt(wx, wz);
        if (jungleF > 0.02) {
          tmpColor.lerp(cJungleFloor, Math.min(0.92, jungleF * 0.94));
        }
      }

      if (tf > 0.01 && y > WATER_LEVEL + 0.15) {
        tmpColor.lerp(cTrail, tf * 0.85);
      }

      if (ny < 0.82 || y > 10.5) {
        const slopeFactor = Math.min(1, Math.max(0, (0.83 - ny) * 5.5));
        const heightFactor = Math.min(1, Math.max(0, (y - 10.5) / 16.0));
        const rockMix = Math.max(slopeFactor, heightFactor);
        if (swDesert > 0.35) {
          tmpColor.lerp(cDesertTerracotta, rockMix * 0.65);
          tmpColor.lerp(cRock, rockMix * 0.45);
        } else if (noSnowSacred) {
          tmpColor.lerp(cDesertTerracotta, rockMix * 0.42);
          tmpColor.lerp(cRock, rockMix * 0.48);
        } else {
          tmpColor.lerp(y > 20 ? cPeak : cRock, rockMix);
        }
      }

      // Blend alpine snow frost onto high northern mountains & ridges
      if (snowFactor > 0.15 && ny > 0.62) {
        tmpColor.lerp(cSnow, Math.min(0.92, (snowFactor - 0.15) * 1.1));
      }

      // Dramatic dark granite cliffs & wet crater floor inside the Dragon Shrine crater and rear mountain wall
      const dsCraterDist = Math.hypot(wx - DRAGON_PORTAL_SHRINE_POS.x, wz - DRAGON_PORTAL_SHRINE_POS.z);
      if (dsCraterDist < DRAGON_PORTAL_SHRINE_POS.mountainRingOuterRadius) {
        const dsLocal = toSurfaceShrineLocal(wx, wz);
        if (ny < 0.76 && (dsCraterDist < 106.0 || dsLocal.lz < 25.0)) {
          const cliffSteep = smoothstepLocal(0.76, 0.42, ny);
          tmpColor.lerp(cAlpineCliff, cliffSteep * 0.88);
        }
        if (dsCraterDist < DRAGON_PORTAL_SHRINE_POS.craterOuterRadius + 6.0 && y < DRAGON_PORTAL_SHRINE_POS.targetH - 2.0) {
          const basinRockW = 1.0 - smoothstepLocal(DRAGON_PORTAL_SHRINE_POS.targetH - 14.0, DRAGON_PORTAL_SHRINE_POS.targetH - 2.0, y);
          tmpColor.lerp(cAlpineCliff, basinRockW * 0.85);
          if (y < DRAGON_PORTAL_SHRINE_POS.craterWaterY + 1.6) {
            tmpColor.lerp(cLakebed, basinRockW * 0.65);
          }
        }
      }

      // Bright snow-colored approach trail leading from the Fortress corridor to Sacred Cloud Mountain
      const sacredAppD = sacredMountainApproachDistanceAt(wx, wz).dist;
      if (sacredAppD < 4.6) {
        const snowTrailMix = 1.0 - smoothstepLocal(1.8, 4.6, sacredAppD);
        tmpColor.lerp(cSnowTrail, snowTrailMix * 0.92);
      }

      // Blend basalt foothills & scorched volcanic ashlands across the Western Volcanic Badlands
      const volBadlands = volcanicBadlandsFactorAt(wx, wz);
      if (volBadlands > 0.02) {
        const foothillMix = smoothstepLocal(0.02, 0.46, volBadlands);
        const ashMix = smoothstepLocal(0.38, 0.92, volBadlands);
        tmpColor.lerp(cSavannaDirt, foothillMix * 0.48);
        tmpColor.lerp(cVolcanoAsh, ashMix * 0.92);
      }
      const volDist = Math.hypot(wx - VOLCANO_SANCTUM_POS.x, wz - VOLCANO_SANCTUM_POS.z);
      if (volDist < VOLCANO_SANCTUM_POS.outerRadius + 12.0) {
        const volMix = smoothstepLocal(VOLCANO_SANCTUM_POS.outerRadius + 12.0, VOLCANO_SANCTUM_POS.outerRadius - 6.0, volDist);
        tmpColor.lerp(cVolcanoBasalt, volMix * 0.96);
        if (volDist < 24.5 && y > 26.0) {
          const magmaGlow = smoothstepLocal(24.5, 16.5, volDist) * (0.5 + 0.5 * macroNoise);
          tmpColor.lerp(cVolcanoMagma, magmaGlow * 0.9);
        }
      }

      // Blend Murky Swamp dark peat mud, bog beds, and mossy hummocks
      const swampFactor = murkySwampBiomeFactorAt(wx, wz);
      if (swampFactor > 0.02) {
        const swampMix = smoothstepLocal(0.02, 0.55, swampFactor);
        if (y < WATER_LEVEL - 0.05) {
          tmpColor.lerp(cSwampBogBed, swampMix * 0.92);
        } else if (y < WATER_LEVEL + 0.22) {
          tmpColor.lerp(cSwampPeatMud, swampMix * 0.88);
        } else {
          tmpColor.lerp(cSwampMoss, swampMix * 0.78);
          tmpColor.lerp(cSwampPeatMud, (1.0 - macroNoise) * swampMix * 0.42);
        }
      }

      colors[i * 3] = tmpColor.r;
      colors[i * 3 + 1] = tmpColor.g;
      colors[i * 3 + 2] = tmpColor.b;
    }

    chunkGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    chunkGeo.computeBoundingSphere();

    const chunkMesh = new THREE.Mesh(chunkGeo, terrainMat);
    chunkMesh.position.set(cx, 0, cz);
    chunkMesh.receiveShadow = !isSoftwareGl;
    scene.add(chunkMesh);

    distanceCulledObjects.push({
      obj: chunkMesh,
      cx,
      cz,
      radius: chunkSize * 0.72,
    });
  };

  const halfChunk = chunkSize * 0.5;
  const maxTerrainChunkDist = PLAYABLE_RADIUS + 260;
  for (let gx = -gridRadius; gx <= gridRadius; gx++) {
    for (let gz = -gridRadius; gz <= gridRadius; gz++) {
      const cx = gx * chunkSize;
      const cz = gz * chunkSize;
      const nearDist = Math.hypot(
        Math.max(0, Math.abs(cx) - halfChunk),
        Math.max(0, Math.abs(cz) - halfChunk)
      );
      if (nearDist <= maxTerrainChunkDist) {
        buildTerrainChunk(cx, cz);
      }
    }
  }

  // 2. REALISTIC ANIMATED WATER SURFACE (MOVING WAVES & SURFACE RIPPLES)
  const waterSegs = isSoftwareGl ? 64 : 96;
  const waterGeo = new THREE.PlaneGeometry(420, 420, waterSegs, waterSegs);
  waterGeo.rotateX(-Math.PI / 2);
  waterGeo.computeBoundingSphere();
  disposableGeometries.push(waterGeo);

  const waterMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0x0b4b69),
    roughness: 0.14,
    metalness: 0.12,
    clearcoat: isSoftwareGl ? 0 : 0.72,
    clearcoatRoughness: 0.12,
    transparent: true,
    opacity: 0.91,
    envMapIntensity: 0.85,
  });
  attachAnimatedWaterWaveShader(waterMat, 0.052, 0.044, animatedWaterMaterials);
  disposableMaterials.push(waterMat);

  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.set(0, WATER_LEVEL, 0);
  waterMesh.receiveShadow = !isSoftwareGl;
  scene.add(waterMesh);
  distanceCulledObjects.push({
    obj: waterMesh,
    cx: 0,
    cz: 0,
    radius: 300,
  });

  // Southern River, Crocodile Lagoon, Mountain Gorge Pass & Forked Swamp Branch water surface
  const southRiverWaterSegs = isSoftwareGl ? 56 : 96;
  const southRiverWaterGeo = new THREE.PlaneGeometry(520, 600, southRiverWaterSegs, southRiverWaterSegs);
  southRiverWaterGeo.rotateX(-Math.PI / 2);
  southRiverWaterGeo.computeBoundingSphere();
  disposableGeometries.push(southRiverWaterGeo);

  const southRiverWaterMesh = new THREE.Mesh(southRiverWaterGeo, waterMat);
  southRiverWaterMesh.position.set(85, WATER_LEVEL, 595);
  southRiverWaterMesh.receiveShadow = !isSoftwareGl;
  scene.add(southRiverWaterMesh);
  distanceCulledObjects.push({
    obj: southRiverWaterMesh,
    cx: 85,
    cz: 595,
    radius: 300,
    maxDist: 210,
  });

  // Continuous North-to-South Eastern Sea water surface centered on Ruined Atlantis (980, 420) so no seam crosses Atlantis
  const eastTileW = 320;
  const eastTileD = 360;
  const eastTileSegsX = isSoftwareGl ? 48 : 80;
  const eastTileSegsZ = isSoftwareGl ? 48 : 80;
  const eastTileGeo = new THREE.PlaneGeometry(eastTileW, eastTileD, eastTileSegsX, eastTileSegsZ);
  eastTileGeo.rotateX(-Math.PI / 2);
  eastTileGeo.computeBoundingSphere();
  disposableGeometries.push(eastTileGeo);

  for (const tileCx of [340, 660, 980, 1300]) {
    for (const tileCz of [-1020, -660, -300, 60, 420, 780, 1140]) {
      const tileMesh = new THREE.Mesh(eastTileGeo, waterMat);
      tileMesh.position.set(tileCx, WATER_LEVEL, tileCz);
      tileMesh.receiveShadow = !isSoftwareGl;
      scene.add(tileMesh);
      distanceCulledObjects.push({
        obj: tileMesh,
        cx: tileCx,
        cz: tileCz,
        radius: 260,
        maxDist: 460,
      });
    }
  }

  // Vast Murky Swamp & Hippo Marshland water surface (-95, 790) south of the extended Mountain Ridge
  const swampWaterSegs = isSoftwareGl ? 56 : 96;
  const swampWaterGeo = new THREE.PlaneGeometry(490, 490, swampWaterSegs, swampWaterSegs);
  swampWaterGeo.rotateX(-Math.PI / 2);
  swampWaterGeo.computeBoundingSphere();
  disposableGeometries.push(swampWaterGeo);

  const swampWaterMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0x214432),
    roughness: 0.14,
    metalness: 0.12,
    clearcoat: isSoftwareGl ? 0 : 0.88,
    clearcoatRoughness: 0.1,
    transparent: true,
    opacity: 0.88,
    envMapIntensity: 1.15,
  });
  attachAnimatedWaterWaveShader(swampWaterMat, 0.024, 0.065, animatedWaterMaterials);
  disposableMaterials.push(swampWaterMat);

  const swampWaterMesh = new THREE.Mesh(swampWaterGeo, swampWaterMat);
  swampWaterMesh.position.set(MURKY_SWAMP_BIOME_POS.x, WATER_LEVEL, MURKY_SWAMP_BIOME_POS.z);
  swampWaterMesh.receiveShadow = !isSoftwareGl;
  scene.add(swampWaterMesh);
  distanceCulledObjects.push({
    obj: swampWaterMesh,
    cx: MURKY_SWAMP_BIOME_POS.x,
    cz: MURKY_SWAMP_BIOME_POS.z,
    radius: 360,
  });

  return { waterMaterial: waterMat, terrainMaterial: terrainMat };
}
// #endregion
