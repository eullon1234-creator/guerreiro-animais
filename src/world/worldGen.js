import { BLOCK_ID, BLOCKS } from '../data/blocks.js';
import { fbm2D, seededRandom } from './noise.js';

export const WORLD_SIZE_X = 96;
export const WORLD_SIZE_Y = 32;
export const WORLD_SIZE_Z = 96;
export const CHUNK_SIZE = 16;
export const CHUNKS_X = WORLD_SIZE_X / CHUNK_SIZE;
export const CHUNKS_Z = WORLD_SIZE_Z / CHUNK_SIZE;
export const WATER_LEVEL = 6;

export const BIOMES = {
  PLAINS: { id: 'plains', name: 'Planície & Acampamento', color: '#58b343' },
  FOREST: { id: 'forest', name: 'Floresta Densa', color: '#2d7a36' },
  RIVER_ICE: { id: 'river_ice', name: 'Rio & Lago Gelado', color: '#4cb5f5' },
  MOUNTAIN: { id: 'mountain', name: 'Montanha Rochosa', color: '#8a8e96' },
  VOLCANO: { id: 'volcano', name: 'Ruínas Vulcânicas', color: '#7f1d1d' }
};

export const WAYPOINTS = [
  {
    id: 'camp',
    name: 'Acampamento Inicial',
    biome: 'Planície Verde',
    x: 49,
    z: 58,
    yaw: 0.15,
    desc: 'Sua base segura com cabana, cercado, fogueira de cura e pedestais iniciais.'
  },
  {
    id: 'forest',
    name: 'Floresta Densa',
    biome: 'Floresta',
    x: 18,
    z: 62,
    yaw: 0.4,
    desc: 'Lar de Cervo-Folha, Sapo-Veneno e da rara Raposa-Sombra à noite.'
  },
  {
    id: 'ice_lake',
    name: 'Lago Gelado & Rio',
    biome: 'Lago / Área Fria',
    x: 20,
    z: 20,
    yaw: -0.5,
    desc: 'Águas frias e bancos de gelo onde vive o Pinguim-Gladiador.'
  },
  {
    id: 'mountain',
    name: 'Montanha Rochosa',
    biome: 'Montanha / Caverna',
    x: 78,
    z: 64,
    yaw: -1.1,
    desc: 'Picos ricos em Carvão e Cristal Solar, lar de Ursopedra e Javali-Ferro.'
  },
  {
    id: 'volcano',
    name: 'Ruínas Vulcânicas',
    biome: 'Ruínas Vulcânicas',
    x: 75,
    z: 30,
    yaw: 0.0,
    desc: 'Altar ancestral de obsidiana e lava onde o Leão-Solar aguarda!'
  }
];

// Posição dos 3 pedestais iniciais (visíveis na Tela Inicial e no mundo)
export const STARTER_PEDESTALS = [
  { speciesId: 'lobo_brasa', x: 44, y: 10, z: 68 },
  { speciesId: 'tartafluxo', x: 49, y: 10, z: 68 },
  { speciesId: 'cervo_folha', x: 54, y: 10, z: 68 }
];

// Posições importantes do mundo
export const WORLD_LANDMARKS = {
  campCenter: { x: 49, z: 54 },
  campfire: { x: 49, y: 9, z: 54 },
  pastureCenter: { x: 54.5, z: 52.5 },
  pastureBounds: { minX: 52.8, maxX: 56.2, minZ: 50.8, maxZ: 54.2 },
  campMentor: { x: 48.4, z: 51.6 },
  volcanoAltar: { x: 76, y: 12, z: 18 },
  craftTable: { x: 42, y: 9, z: 48 },
  storageChest: { x: 45, y: 9, z: 48 },
  campBed: { x: 42, y: 9, z: 50 }
};

export class VoxelWorld {
  constructor() {
    this.blocks = new Uint8Array(WORLD_SIZE_X * WORLD_SIZE_Y * WORLD_SIZE_Z);
    this.modifiedBlocks = new Map();
    this.lights = [];
    this.generateBaseWorld();
  }

  idx(x, y, z) {
    return x + z * WORLD_SIZE_X + y * WORLD_SIZE_X * WORLD_SIZE_Z;
  }

  inBounds(x, y, z) {
    return (
      x >= 0 &&
      x < WORLD_SIZE_X &&
      y >= 0 &&
      y < WORLD_SIZE_Y &&
      z >= 0 &&
      z < WORLD_SIZE_Z
    );
  }

  getBlock(x, y, z) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const iz = Math.floor(z);
    if (!this.inBounds(ix, iy, iz)) {
      return iy < 0 ? BLOCK_ID.OBSIDIAN : BLOCK_ID.AIR;
    }
    return this.blocks[this.idx(ix, iy, iz)];
  }

  setBlock(x, y, z, blockId, recordModification = false) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const iz = Math.floor(z);
    if (!this.inBounds(ix, iy, iz)) return false;
    this.blocks[this.idx(ix, iy, iz)] = blockId;
    if (recordModification) {
      this.modifiedBlocks.set(`${ix},${iy},${iz}`, blockId);
    }
    return true;
  }

  isSolid(x, y, z) {
    const id = this.getBlock(x, y, z);
    return Boolean(BLOCKS[id]?.solid);
  }

  isOpaque(x, y, z) {
    const id = this.getBlock(x, y, z);
    if (id === BLOCK_ID.AIR) return false;
    const def = BLOCKS[id];
    if (!def || def.transparent || def.liquid) return false;
    if (id === BLOCK_ID.TORCH || id === BLOCK_ID.FENCE) return false;
    return true;
  }

  getSurfaceHeight(x, z) {
    const ix = Math.max(0, Math.min(WORLD_SIZE_X - 1, Math.floor(x)));
    const iz = Math.max(0, Math.min(WORLD_SIZE_Z - 1, Math.floor(z)));
    for (let y = WORLD_SIZE_Y - 1; y >= 1; y--) {
      const id = this.getBlock(ix, y, iz);
      if (id !== BLOCK_ID.AIR && id !== BLOCK_ID.TORCH) {
        return y + 1;
      }
    }
    return 8;
  }

  getBiomeAt(x, z) {
    const distVolcano = Math.hypot(x - 76, z - 19);
    if (distVolcano < 20) return BIOMES.VOLCANO;

    const distIce = Math.hypot(x - 19, z - 20);
    if (distIce < 19) return BIOMES.RIVER_ICE;

    const riverCenterX = 33 + Math.sin(z * 0.085) * 4.5;
    if (Math.abs(x - riverCenterX) < 4.5 && z > 10 && z < 88) {
      return BIOMES.RIVER_ICE;
    }

    const distMountain = Math.hypot(x - 80, z - 68);
    if (distMountain < 21 || x > 68 && z > 44) return BIOMES.MOUNTAIN;

    if (x < 30 && z >= 38) return BIOMES.FOREST;

    return BIOMES.PLAINS;
  }

  exportModifications() {
    const entries = [];
    this.modifiedBlocks.forEach((val, key) => entries.push([key, val]));
    return entries;
  }

  applyModifications(entries) {
    if (!Array.isArray(entries)) return;
    for (const [key, blockId] of entries) {
      const [x, y, z] = key.split(',').map(Number);
      if (this.inBounds(x, y, z)) {
        this.setBlock(x, y, z, blockId, true);
      }
    }
  }

  generateBaseWorld() {
    this.blocks.fill(BLOCK_ID.AIR);
    this.lights = [];
    const rng = seededRandom(9001);

    // 1. Terreno base por bioma
    for (let z = 0; z < WORLD_SIZE_Z; z++) {
      for (let x = 0; x < WORLD_SIZE_X; x++) {
        const riverCenterX = 33 + Math.sin(z * 0.085) * 4.5;
        const distRiver = Math.abs(x - riverCenterX);
        const distCamp = Math.hypot(x - 49, z - 57);
        const distPedestals = Math.hypot(x - 49, z - 68);
        const distVolcano = Math.hypot(x - 76, z - 19);
        const distIce = Math.hypot(x - 19, z - 20);
        const distMountain = Math.hypot(x - 80, z - 68);

        const baseNoise = fbm2D(x * 0.055, z * 0.055, 3, 42);
        let h = Math.round(7 + baseNoise * 5);

        // Planície suave ao redor do acampamento e pedestais
        if (distCamp < 15) {
          const blend = Math.max(0, 1 - distCamp / 15);
          h = Math.round(h * (1 - blend) + 8 * blend);
        }
        if (distPedestals < 9) {
          h = 8;
        }

        // Floresta oeste
        if (x < 30 && z >= 38) {
          h = Math.round(7.5 + fbm2D(x * 0.06, z * 0.06, 3, 88) * 5.5);
        }

        // Montanha rochosa leste/sudeste
        if (distMountain < 22) {
          const m = (1 - distMountain / 22);
          h = Math.max(h, Math.round(9 + m * m * 14 + baseNoise * 4));
        }

        // Lago gelado noroeste
        let isIceLake = false;
        if (distIce < 18) {
          const lakeShape = distIce + (baseNoise - 0.5) * 4;
          if (lakeShape < 8.5) {
            h = 4;
            isIceLake = true;
          } else {
            h = Math.round(7 + (lakeShape - 8.5) * 0.55);
          }
        }

        // Ruínas vulcânicas nordeste
        let isVolcano = false;
        if (distVolcano < 20) {
          isVolcano = true;
          if (distVolcano < 10) {
            h = 8; // clareira da arena vulcânica
          } else {
            h = Math.round(8 + ((distVolcano - 10) / 10) * 9 + baseNoise * 4);
          }
        }

        // Rio cruzando o centro-oeste
        let inRiver = false;
        if (!isVolcano && distRiver < 3.4) {
          inRiver = true;
          h = 4;
        } else if (!isVolcano && distRiver < 5.2 && distCamp > 10) {
          h = Math.min(h, 6);
        }

        h = Math.max(2, Math.min(WORLD_SIZE_Y - 6, h));

        for (let y = 0; y <= h; y++) {
          let block = BLOCK_ID.STONE;

          if (y === 0) {
            block = BLOCK_ID.OBSIDIAN;
          } else if (isVolcano) {
            if (y === h) {
              block = (x + z) % 5 === 0 ? BLOCK_ID.MAGMA : BLOCK_ID.OBSIDIAN;
            } else if (y > h - 3) {
              block = BLOCK_ID.OBSIDIAN;
            } else {
              block = BLOCK_ID.STONE;
            }
          } else if (inRiver || isIceLake) {
            block = y === h ? BLOCK_ID.SAND : BLOCK_ID.STONE;
          } else if (distRiver < 5.2 && y === h && h <= WATER_LEVEL + 1) {
            block = BLOCK_ID.SAND;
          } else if (distIce < 18 && y === h) {
            block = BLOCK_ID.SNOW;
          } else if (h >= 13) {
            if (y === h && h >= 19) block = BLOCK_ID.SNOW;
            else if (y > h - 2 && rng() < 0.08) block = BLOCK_ID.ORE_CRYSTAL;
            else if (y > h - 4 && rng() < 0.1) block = BLOCK_ID.ORE_COAL;
            else block = BLOCK_ID.STONE;
          } else {
            if (y === h) block = BLOCK_ID.GRASS;
            else if (y >= h - 2) block = BLOCK_ID.DIRT;
            else block = rng() < 0.07 ? BLOCK_ID.ORE_COAL : BLOCK_ID.STONE;
          }

          this.setBlock(x, y, z, block);
        }

        // Preencher água do rio e do lago gelado
        if (inRiver || isIceLake) {
          for (let y = h + 1; y <= WATER_LEVEL; y++) {
            const topIce = isIceLake && y === WATER_LEVEL && ((x + z) % 3 !== 0 || distIce < 4.5);
            this.setBlock(x, y, z, topIce ? BLOCK_ID.ICE : BLOCK_ID.WATER);
          }
        }

        // Flores/folhinhas decorativas? Não usamos blocks 2D, mas pedras e veios de cristal expostos na montanha
        if (distMountain < 18 && h >= 11 && rng() < 0.06) {
          this.setBlock(x, h, z, rng() < 0.45 ? BLOCK_ID.ORE_CRYSTAL : BLOCK_ID.ORE_COAL);
        }
      }
    }

    // 2. Construir Ponte de Madeira sobre o rio perto do acampamento (z = 56..58)
    for (let x = 27; x <= 40; x++) {
      for (let z = 56; z <= 58; z++) {
        this.setBlock(x, 7, z, BLOCK_ID.PLANKS);
        if ((z === 56 || z === 58) && (x === 28 || x === 33 || x === 39)) {
          this.setBlock(x, 8, z, BLOCK_ID.FENCE);
          if (x === 33) this.setBlock(x, 9, z, BLOCK_ID.TORCH);
        }
      }
    }

    // 3. Construir o Acampamento Inicial (Cabana + Fogueira de Cura + Cercado)
    this.buildCampsite();

    // 4. Construir os 3 Pedestais Iniciais na colina cênica (Imagem 1)
    this.buildStarterPedestals();

    // 5. Construir Ruínas Vulcânicas + Altar do Leão-Solar + Cascatas de Lava (Imagem 5)
    this.buildVolcanicRuins();

    // 5b. Construir Estádios Voxel abertos nos 3 biomas dos Guardiões
    this.buildBiomeStadiums();

    // 6. Plantar Árvores na Floresta e Planície
    this.plantTrees(rng);
  }

  buildCampsite() {
    // Nivelar área do acampamento em y = 8
    for (let z = 46; z <= 61; z++) {
      for (let x = 39; x <= 57; x++) {
        for (let y = 9; y <= 18; y++) {
          this.setBlock(x, y, z, BLOCK_ID.AIR);
        }
        this.setBlock(x, 8, z, BLOCK_ID.GRASS);
      }
    }

    // Cabana de madeira acolhedora (x: 41..46, z: 47..51) igual Imagem 4
    const cx0 = 41, cx1 = 46, cz0 = 47, cz1 = 51;
    for (let x = cx0; x <= cx1; x++) {
      for (let z = cz0; z <= cz1; z++) {
        this.setBlock(x, 8, z, BLOCK_ID.COBBLESTONE);
        const isBorder = x === cx0 || x === cx1 || z === cz0 || z === cz1;
        const isCorner = (x === cx0 || x === cx1) && (z === cz0 || z === cz1);
        for (let y = 9; y <= 11; y++) {
          if (isBorder) {
            // Porta na frente (z === cz1, x === 43..44) e janelas laterais
            const isDoor = z === cz1 && (x === 43 || x === 44) && y <= 10;
            const isWindow = (x === cx0 || x === cx1) && z === 49 && y === 10;
            if (isDoor || isWindow) {
              this.setBlock(x, y, z, BLOCK_ID.AIR);
            } else {
              this.setBlock(x, y, z, isCorner ? BLOCK_ID.OAK_LOG : BLOCK_ID.PLANKS);
            }
          }
        }
      }
    }
    // Telhado inclinado
    for (let x = cx0 - 1; x <= cx1 + 1; x++) {
      for (let z = cz0; z <= cz1; z++) {
        this.setBlock(x, 12, z, BLOCK_ID.PLANKS);
      }
    }
    for (let x = cx0; x <= cx1; x++) {
      for (let z = cz0 + 1; z <= cz1 - 1; z++) {
        this.setBlock(x, 13, z, BLOCK_ID.PLANKS);
      }
    }
    // Chaminé de pedra
    for (let y = 9; y <= 15; y++) {
      this.setBlock(cx0, y, cz0 + 1, BLOCK_ID.COBBLESTONE);
    }

    // Mobília interna da cabana + luz interna acolhedora
    this.setBlock(42, 9, 48, BLOCK_ID.CRAFT_TABLE);
    this.setBlock(45, 9, 48, BLOCK_ID.STORAGE_CHEST);
    this.setBlock(42, 9, 50, BLOCK_ID.CAMP_BED);
    this.setBlock(44, 11, 48, BLOCK_ID.TORCH);
    this.lights.push({ x: 43.5, y: 11.2, z: 49.0, color: 0xffb35c, intensity: 1.6, distance: 11 });

    // Fogueira / Altar de Cura central (49, 9, 54)
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        this.setBlock(49 + dx, 8, 54 + dz, BLOCK_ID.COBBLESTONE);
      }
    }
    this.setBlock(49, 9, 54, BLOCK_ID.CAMPFIRE);
    this.lights.push({ x: 49.5, y: 11, z: 54.5, color: 0xff8c2b, intensity: 2.2, distance: 18 });

    // Cercado do pasto (x: 52..57, z: 50..55) com abertura
    for (let x = 52; x <= 57; x++) {
      for (let z = 50; z <= 55; z++) {
        if (x === 52 || x === 57 || z === 50 || z === 55) {
          if (x === 52 && z === 52) continue; // portão aberto
          this.setBlock(x, 9, z, BLOCK_ID.FENCE);
        }
      }
    }

    // Tochas nos cantos do acampamento e cercado
    const torches = [
      [42, 10, 52],
      [45, 10, 52],
      [52, 10, 50],
      [57, 10, 50],
      [52, 10, 55],
      [57, 10, 55]
    ];
    for (const [tx, ty, tz] of torches) {
      this.setBlock(tx, ty, tz, BLOCK_ID.TORCH);
    }
  }

  buildStarterPedestals() {
    // Plataforma gramada limpa com os 3 pedestais lado a lado (visão panorâmica norte-sul para Imagem 1)
    for (let z = 64; z <= 73; z++) {
      for (let x = 40; x <= 58; x++) {
        for (let y = 9; y <= 16; y++) {
          this.setBlock(x, y, z, BLOCK_ID.AIR);
        }
        this.setBlock(x, 8, z, BLOCK_ID.GRASS);
      }
    }

    for (const p of STARTER_PEDESTALS) {
      for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
          this.setBlock(p.x + dx, 8, p.z + dz, BLOCK_ID.COBBLESTONE);
        }
      }
      this.setBlock(p.x, 9, p.z, BLOCK_ID.PEDESTAL);
    }
  }

  buildVolcanicRuins() {
    const ax = WORLD_LANDMARKS.volcanoAltar.x;
    const az = WORLD_LANDMARKS.volcanoAltar.z;

    // Clareira obsidiana + lava ao redor do altar
    for (let z = az - 10; z <= az + 12; z++) {
      for (let x = ax - 10; x <= ax + 10; x++) {
        if (!this.inBounds(x, 8, z)) continue;
        for (let y = 9; y <= 20; y++) {
          this.setBlock(x, y, z, BLOCK_ID.AIR);
        }
        const d = Math.max(Math.abs(x - ax), Math.abs(z - az));
        if (d <= 6 && d >= 4) {
          this.setBlock(x, 7, z, BLOCK_ID.OBSIDIAN);
          this.setBlock(x, 8, z, d === 5 ? BLOCK_ID.LAVA : BLOCK_ID.MAGMA);
        } else {
          this.setBlock(x, 8, z, (x + z) % 4 === 0 ? BLOCK_ID.MAGMA : BLOCK_ID.OBSIDIAN);
        }
      }
    }

    // Ponte de obsidiana até o altar
    for (let z = az + 3; z <= az + 7; z++) {
      for (let x = ax - 1; x <= ax + 1; x++) {
        this.setBlock(x, 8, z, BLOCK_ID.OBSIDIAN);
      }
    }

    // Altar escalonado em 3 degraus (base 5x5 -> 3x3 -> topo)
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        this.setBlock(ax + dx, 9, az + dz, BLOCK_ID.OBSIDIAN);
      }
    }
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        this.setBlock(
          ax + dx,
          10,
          az + dz,
          (dx === 0 || dz === 0) ? BLOCK_ID.MAGMA : BLOCK_ID.OBSIDIAN
        );
      }
    }
    this.setBlock(ax, 11, az, BLOCK_ID.PEDESTAL);

    // Pilares antigos em ruínas
    const pillars = [
      [ax - 7, az - 5, 5],
      [ax + 7, az - 5, 6],
      [ax - 7, az + 6, 4],
      [ax + 7, az + 6, 5]
    ];
    for (const [px, pz, ph] of pillars) {
      for (let y = 9; y <= 8 + ph; y++) {
        this.setBlock(px, y, pz, y % 2 === 0 ? BLOCK_ID.COBBLESTONE : BLOCK_ID.OBSIDIAN);
      }
    }

    // Monte vulcânico ao fundo com cascata de lava (z = az - 13)
    for (let dx = -6; dx <= 6; dx++) {
      for (let dz = -5; dz <= 2; dz++) {
        const vx = ax + dx;
        const vz = az - 13 + dz;
        if (!this.inBounds(vx, 8, vz)) continue;
        const dist = Math.hypot(dx, dz);
        const peak = Math.max(9, Math.round(21 - dist * 1.6));
        for (let y = 8; y <= peak; y++) {
          this.setBlock(vx, y, vz, y === peak && dist < 2 ? BLOCK_ID.MAGMA : BLOCK_ID.OBSIDIAN);
        }
      }
    }
    // Cascata de lava escorrendo do pico
    for (let step = 0; step <= 8; step++) {
      const ly = Math.max(8, 20 - Math.floor(step * 1.4));
      const lz = az - 12 + step;
      if (this.inBounds(ax, ly, lz)) {
        for (let y = ly; y <= 20 - step; y++) {
          if (y >= 8) this.setBlock(ax, y, lz, BLOCK_ID.LAVA);
        }
        this.setBlock(ax, 8, lz, BLOCK_ID.LAVA);
      }
    }

    this.lights.push({ x: ax + 0.5, y: 14, z: az + 0.5, color: 0xff6d1a, intensity: 3.0, distance: 26 });
  }

  buildBiomeStadiums() {
    const stadiums = [
      { cx: 21, cz: 61, floor: BLOCK_ID.PLANKS, accent: BLOCK_ID.OAK_LOG, pillar: BLOCK_ID.TORCH },
      { cx: 24, cz: 29, floor: BLOCK_ID.ICE, accent: BLOCK_ID.COBBLESTONE, pillar: BLOCK_ID.TORCH },
      { cx: 75, cz: 63, floor: BLOCK_ID.COBBLESTONE, accent: BLOCK_ID.OBSIDIAN, pillar: BLOCK_ID.TORCH }
    ];

    for (const st of stadiums) {
      const baseY = 8;
      for (let dx = -4; dx <= 4; dx++) {
        for (let dz = -4; dz <= 4; dz++) {
          const x = st.cx + dx;
          const z = st.cz + dz;
          if (!this.inBounds(x, baseY, z)) continue;
          for (let y = baseY + 1; y <= baseY + 7; y++) {
            this.setBlock(x, y, z, BLOCK_ID.AIR);
          }
          const isRim = Math.abs(dx) === 4 || Math.abs(dz) === 4;
          const isCenterCross = dx === 0 || dz === 0;
          this.setBlock(x, baseY, z, isRim || isCenterCross ? st.accent : st.floor);

          const isCorner = Math.abs(dx) === 4 && Math.abs(dz) === 4;
          const isEntrance = (dx === 0 && Math.abs(dz) === 4) || (dz === 0 && Math.abs(dx) === 4);
          if (isCorner) {
            this.setBlock(x, baseY + 1, z, st.accent);
            this.setBlock(x, baseY + 2, z, st.accent);
            this.setBlock(x, baseY + 3, z, st.pillar);
          } else if (isRim && !isEntrance) {
            this.setBlock(x, baseY + 1, z, BLOCK_ID.FENCE);
          }
        }
      }
      this.lights.push({ x: st.cx + 0.5, y: baseY + 4, z: st.cz + 0.5, color: 0xfef08a, intensity: 1.5, distance: 16 });
    }
  }

  plantTrees(rng) {
    const spots = [];
    for (let z = 6; z < WORLD_SIZE_Z - 6; z += 4) {
      for (let x = 6; x < WORLD_SIZE_X - 6; x += 4) {
        const tx = x + Math.floor((rng() - 0.5) * 2);
        const tz = z + Math.floor((rng() - 0.5) * 2);
        // Evitar acampamento, pedestais, ruínas vulcânicas e áreas dos treinadores NPCs
        if (Math.hypot(tx - 49, tz - 56) < 16) continue;
        if (Math.hypot(tx - 49, tz - 68) < 11) continue;
        if (Math.hypot(tx - 76, tz - 19) < 22) continue;
        if (Math.hypot(tx - 21, tz - 61) < 3.2) continue;
        if (Math.hypot(tx - 24, tz - 29) < 3.2) continue;
        if (Math.hypot(tx - 75, tz - 63) < 3.2) continue;

        const y = this.getSurfaceHeight(tx, tz) - 1;
        const ground = this.getBlock(tx, y, tz);
        if (ground !== BLOCK_ID.GRASS && ground !== BLOCK_ID.SNOW) continue;

        const biome = this.getBiomeAt(tx, tz);
        const density = biome.id === 'forest' ? 0.55 : biome.id === 'river_ice' ? 0.25 : 0.18;
        if (rng() > density) continue;

        // Evitar árvores coladas
        if (spots.some(([sx, sz]) => Math.hypot(sx - tx, sz - tz) < 4.2)) continue;
        spots.push([tx, tz]);

        const isPine = biome.id === 'river_ice' || (biome.id === 'forest' && rng() < 0.45);
        this.placeTree(tx, y + 1, tz, isPine, rng);
      }
    }
  }

  placeTree(x, baseY, z, isPine, rng) {
    if (isPine) {
      const h = 5 + Math.floor(rng() * 2);
      for (let dy = 0; dy < h; dy++) {
        this.setBlock(x, baseY + dy, z, BLOCK_ID.PINE_LOG);
      }
      for (let layer = 2; layer <= h + 1; layer++) {
        const r = layer === h + 1 ? 0 : layer >= h - 1 ? 1 : 2;
        for (let dx = -r; dx <= r; dx++) {
          for (let dz = -r; dz <= r; dz++) {
            if (Math.abs(dx) === r && Math.abs(dz) === r && r > 1) continue;
            if (dx === 0 && dz === 0 && layer < h) continue;
            if (this.getBlock(x + dx, baseY + layer, z + dz) === BLOCK_ID.AIR) {
              this.setBlock(x + dx, baseY + layer, z + dz, BLOCK_ID.PINE_LEAVES);
            }
          }
        }
      }
    } else {
      const h = 4 + Math.floor(rng() * 2);
      for (let dy = 0; dy < h; dy++) {
        this.setBlock(x, baseY + dy, z, BLOCK_ID.OAK_LOG);
      }
      for (let dy = h - 2; dy <= h + 1; dy++) {
        const r = dy >= h ? 1 : 2;
        for (let dx = -r; dx <= r; dx++) {
          for (let dz = -r; dz <= r; dz++) {
            if (Math.abs(dx) === r && Math.abs(dz) === r && rng() < 0.5) continue;
            if (dx === 0 && dz === 0 && dy < h) continue;
            if (this.getBlock(x + dx, baseY + dy, z + dz) === BLOCK_ID.AIR) {
              this.setBlock(x + dx, baseY + dy, z + dz, BLOCK_ID.OAK_LEAVES);
            }
          }
        }
      }
    }
  }
}
