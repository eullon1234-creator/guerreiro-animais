/**
 * Catálogo de Blocos Voxel & Itens — Beta 1.0
 * Para adicionar novos blocos após a Beta 1.0:
 * 1) Defina o ID e propriedades em BLOCKS abaixo.
 * 2) Desenhe os tiles correspondentes em src/graphics/textureAtlas.js.
 */

export const BLOCK_ID = {
  AIR: 0,
  GRASS: 1,
  DIRT: 2,
  STONE: 3,
  SAND: 4,
  WATER: 5,
  OAK_LOG: 6,
  OAK_LEAVES: 7,
  PINE_LOG: 8,
  PINE_LEAVES: 9,
  PLANKS: 10,
  COBBLESTONE: 11,
  PEDESTAL: 12,
  ORE_COAL: 13,
  ORE_CRYSTAL: 14,
  SNOW: 15,
  ICE: 16,
  OBSIDIAN: 17,
  MAGMA: 18,
  LAVA: 19,
  FENCE: 20,
  TORCH: 21,
  CAMPFIRE: 22,
  CRAFT_TABLE: 23,
  STORAGE_CHEST: 24,
  CAMP_BED: 25
};

// Índices (tx, ty) na grade 16x16 do atlas de texturas
export const TILE = {
  GRASS_TOP: [0, 0],
  GRASS_SIDE: [1, 0],
  DIRT: [2, 0],
  STONE: [3, 0],
  SAND: [4, 0],
  WATER: [5, 0],
  OAK_TOP: [6, 0],
  OAK_SIDE: [7, 0],
  OAK_LEAVES: [8, 0],
  PINE_SIDE: [9, 0],
  PINE_LEAVES: [10, 0],
  PLANKS: [11, 0],
  COBBLESTONE: [12, 0],
  PEDESTAL_TOP: [13, 0],
  PEDESTAL_SIDE: [14, 0],
  ORE_COAL: [15, 0],

  ORE_CRYSTAL: [0, 1],
  SNOW: [1, 1],
  ICE: [2, 1],
  OBSIDIAN: [3, 1],
  MAGMA: [4, 1],
  LAVA: [5, 1],
  FENCE: [6, 1],
  TORCH: [7, 1],
  CAMPFIRE_TOP: [8, 1],
  CAMPFIRE_SIDE: [9, 1],
  SNOW_GRASS_SIDE: [10, 1],
  CRAFT_TOP: [11, 1],
  CRAFT_SIDE: [12, 1],
  CHEST_TOP: [13, 1],
  CHEST_FRONT: [14, 1],
  BED_TOP: [15, 1],
  BED_SIDE: [0, 2]
};

export const BLOCKS = {
  [BLOCK_ID.AIR]: {
    id: BLOCK_ID.AIR,
    name: 'Ar',
    solid: false,
    transparent: true,
    breakable: false
  },
  [BLOCK_ID.GRASS]: {
    id: BLOCK_ID.GRASS,
    name: 'Bloco de Grama',
    solid: true,
    transparent: false,
    breakable: true,
    dropItem: 'block_grass',
    tiles: { top: TILE.GRASS_TOP, side: TILE.GRASS_SIDE, bottom: TILE.DIRT },
    color: '#4f9c3d'
  },
  [BLOCK_ID.DIRT]: {
    id: BLOCK_ID.DIRT,
    name: 'Terra',
    solid: true,
    transparent: false,
    breakable: true,
    dropItem: 'block_dirt',
    tiles: { top: TILE.DIRT, side: TILE.DIRT, bottom: TILE.DIRT },
    color: '#7c5334'
  },
  [BLOCK_ID.STONE]: {
    id: BLOCK_ID.STONE,
    name: 'Pedra',
    solid: true,
    transparent: false,
    breakable: true,
    dropItem: 'block_stone',
    tiles: { top: TILE.STONE, side: TILE.STONE, bottom: TILE.STONE },
    color: '#888c92'
  },
  [BLOCK_ID.SAND]: {
    id: BLOCK_ID.SAND,
    name: 'Areia',
    solid: true,
    transparent: false,
    breakable: true,
    dropItem: 'block_sand',
    tiles: { top: TILE.SAND, side: TILE.SAND, bottom: TILE.SAND },
    color: '#e6d69d'
  },
  [BLOCK_ID.WATER]: {
    id: BLOCK_ID.WATER,
    name: 'Água',
    solid: false,
    liquid: true,
    transparent: true,
    breakable: false,
    tiles: { top: TILE.WATER, side: TILE.WATER, bottom: TILE.WATER },
    color: '#2c8ee0'
  },
  [BLOCK_ID.OAK_LOG]: {
    id: BLOCK_ID.OAK_LOG,
    name: 'Madeira de Carvalho',
    solid: true,
    transparent: false,
    breakable: true,
    dropItem: 'block_wood',
    tiles: { top: TILE.OAK_TOP, side: TILE.OAK_SIDE, bottom: TILE.OAK_TOP },
    color: '#6b4728'
  },
  [BLOCK_ID.OAK_LEAVES]: {
    id: BLOCK_ID.OAK_LEAVES,
    name: 'Folhas / Ervas',
    solid: true,
    transparent: false,
    breakable: true,
    dropItem: 'item_herbs',
    tiles: { top: TILE.OAK_LEAVES, side: TILE.OAK_LEAVES, bottom: TILE.OAK_LEAVES },
    color: '#3c8527'
  },
  [BLOCK_ID.PINE_LOG]: {
    id: BLOCK_ID.PINE_LOG,
    name: 'Madeira de Pinheiro',
    solid: true,
    transparent: false,
    breakable: true,
    dropItem: 'block_wood',
    tiles: { top: TILE.OAK_TOP, side: TILE.PINE_SIDE, bottom: TILE.OAK_TOP },
    color: '#4c321d'
  },
  [BLOCK_ID.PINE_LEAVES]: {
    id: BLOCK_ID.PINE_LEAVES,
    name: 'Folhas de Pinheiro',
    solid: true,
    transparent: false,
    breakable: true,
    dropItem: 'item_herbs',
    tiles: { top: TILE.PINE_LEAVES, side: TILE.PINE_LEAVES, bottom: TILE.PINE_LEAVES },
    color: '#29632c'
  },
  [BLOCK_ID.PLANKS]: {
    id: BLOCK_ID.PLANKS,
    name: 'Tábuas de Madeira',
    solid: true,
    transparent: false,
    breakable: true,
    dropItem: 'block_planks',
    tiles: { top: TILE.PLANKS, side: TILE.PLANKS, bottom: TILE.PLANKS },
    color: '#b4834b'
  },
  [BLOCK_ID.COBBLESTONE]: {
    id: BLOCK_ID.COBBLESTONE,
    name: 'Pedregulho',
    solid: true,
    transparent: false,
    breakable: true,
    dropItem: 'block_stone',
    tiles: { top: TILE.COBBLESTONE, side: TILE.COBBLESTONE, bottom: TILE.COBBLESTONE },
    color: '#6f737a'
  },
  [BLOCK_ID.PEDESTAL]: {
    id: BLOCK_ID.PEDESTAL,
    name: 'Pedestal Esculpido',
    solid: true,
    transparent: false,
    breakable: true,
    dropItem: 'block_stone',
    tiles: { top: TILE.PEDESTAL_TOP, side: TILE.PEDESTAL_SIDE, bottom: TILE.COBBLESTONE },
    color: '#a3a8b0'
  },
  [BLOCK_ID.ORE_COAL]: {
    id: BLOCK_ID.ORE_COAL,
    name: 'Minério de Carvão',
    solid: true,
    transparent: false,
    breakable: true,
    dropItem: 'item_coal',
    tiles: { top: TILE.ORE_COAL, side: TILE.ORE_COAL, bottom: TILE.ORE_COAL },
    color: '#34363b'
  },
  [BLOCK_ID.ORE_CRYSTAL]: {
    id: BLOCK_ID.ORE_CRYSTAL,
    name: 'Cristal Solar',
    solid: true,
    transparent: false,
    emissive: true,
    breakable: true,
    dropItem: 'item_crystal',
    tiles: { top: TILE.ORE_CRYSTAL, side: TILE.ORE_CRYSTAL, bottom: TILE.ORE_CRYSTAL },
    color: '#38bdf8'
  },
  [BLOCK_ID.SNOW]: {
    id: BLOCK_ID.SNOW,
    name: 'Bloco de Neve',
    solid: true,
    transparent: false,
    breakable: true,
    dropItem: 'block_snow',
    tiles: { top: TILE.SNOW, side: TILE.SNOW_GRASS_SIDE, bottom: TILE.DIRT },
    color: '#eef6fc'
  },
  [BLOCK_ID.ICE]: {
    id: BLOCK_ID.ICE,
    name: 'Gelo Cristalino',
    solid: true,
    transparent: true,
    breakable: true,
    dropItem: 'block_ice',
    tiles: { top: TILE.ICE, side: TILE.ICE, bottom: TILE.ICE },
    color: '#8ce0fc'
  },
  [BLOCK_ID.OBSIDIAN]: {
    id: BLOCK_ID.OBSIDIAN,
    name: 'Obsidiana',
    solid: true,
    transparent: false,
    breakable: true,
    dropItem: 'block_obsidian',
    tiles: { top: TILE.OBSIDIAN, side: TILE.OBSIDIAN, bottom: TILE.OBSIDIAN },
    color: '#251936'
  },
  [BLOCK_ID.MAGMA]: {
    id: BLOCK_ID.MAGMA,
    name: 'Bloco de Magma',
    solid: true,
    transparent: false,
    emissive: true,
    breakable: true,
    dropItem: 'block_obsidian',
    tiles: { top: TILE.MAGMA, side: TILE.MAGMA, bottom: TILE.MAGMA },
    color: '#d94814'
  },
  [BLOCK_ID.LAVA]: {
    id: BLOCK_ID.LAVA,
    name: 'Lava',
    solid: false,
    liquid: true,
    transparent: false,
    emissive: true,
    breakable: false,
    tiles: { top: TILE.LAVA, side: TILE.LAVA, bottom: TILE.LAVA },
    color: '#ff6d12'
  },
  [BLOCK_ID.FENCE]: {
    id: BLOCK_ID.FENCE,
    name: 'Cerca de Madeira',
    solid: true,
    transparent: false,
    breakable: true,
    dropItem: 'block_fence',
    tiles: { top: TILE.FENCE, side: TILE.FENCE, bottom: TILE.FENCE },
    color: '#8f6336'
  },
  [BLOCK_ID.TORCH]: {
    id: BLOCK_ID.TORCH,
    name: 'Tocha Acesa',
    solid: false,
    transparent: false,
    emissive: true,
    breakable: true,
    dropItem: 'block_torch',
    tiles: { top: TILE.TORCH, side: TILE.TORCH, bottom: TILE.OAK_SIDE },
    color: '#ffb703'
  },
  [BLOCK_ID.CAMPFIRE]: {
    id: BLOCK_ID.CAMPFIRE,
    name: 'Fogueira / Altar de Cura',
    solid: true,
    transparent: false,
    emissive: true,
    breakable: true,
    interactHeal: true,
    dropItem: 'block_campfire',
    tiles: { top: TILE.CAMPFIRE_TOP, side: TILE.CAMPFIRE_SIDE, bottom: TILE.COBBLESTONE },
    color: '#ff7b00'
  },
  [BLOCK_ID.CRAFT_TABLE]: {
    id: BLOCK_ID.CRAFT_TABLE,
    name: 'Mesa de Crafting',
    solid: true,
    transparent: false,
    breakable: false,
    interactModal: 'craft',
    tiles: { top: TILE.CRAFT_TOP, side: TILE.CRAFT_SIDE, bottom: TILE.PLANKS },
    color: '#b4783c'
  },
  [BLOCK_ID.STORAGE_CHEST]: {
    id: BLOCK_ID.STORAGE_CHEST,
    name: 'Baú de Depósito',
    solid: true,
    transparent: false,
    breakable: false,
    interactModal: 'party',
    tiles: { top: TILE.CHEST_TOP, side: TILE.CHEST_FRONT, bottom: TILE.CHEST_TOP },
    color: '#a16207'
  },
  [BLOCK_ID.CAMP_BED]: {
    id: BLOCK_ID.CAMP_BED,
    name: 'Cama do Explorador',
    solid: true,
    transparent: false,
    breakable: false,
    interactBed: true,
    tiles: { top: TILE.BED_TOP, side: TILE.BED_SIDE, bottom: TILE.PLANKS },
    color: '#dc2626'
  }
};

export const ITEMS = {
  tool_pickaxe: {
    id: 'tool_pickaxe',
    name: 'Picareta de Aço',
    category: 'tool',
    swingDuration: 0.22,
    mineBonus: 0,
    description: 'Ferramenta para minerar blocos e cristais com rapidez.'
  },
  tool_pickaxe_crystal: {
    id: 'tool_pickaxe_crystal',
    name: 'Picareta Reforçada',
    category: 'tool',
    swingDuration: 0.13,
    mineBonus: 1,
    description: 'Minera 40% mais rápido e garante +1 recurso bônus em pedra, madeira, ervas e minérios!'
  },
  orb_common: {
    id: 'orb_common',
    name: 'Orbe-Totem Comum',
    category: 'capture',
    captureBonus: 1.0,
    orbTier: 'common',
    description: 'Orbe mágico cúbico para capturar Guerreiros Animais selvagens.'
  },
  orb_gold: {
    id: 'orb_gold',
    name: 'Orbe-Totem Dourado',
    category: 'capture',
    captureBonus: 1.85,
    orbTier: 'gold',
    description: 'Orbe raro de alta potência (1.85x de chance de captura).'
  },
  orb_supreme: {
    id: 'orb_supreme',
    name: 'Orbe-Totem Suprema',
    category: 'capture',
    captureBonus: 2.75,
    orbTier: 'supreme',
    description: 'Relíquia de captura suprema (2.75x de chance). Ideal para Luminosos e Chefes!'
  },
  potion_herb: {
    id: 'potion_herb',
    name: 'Poção de Erva',
    category: 'heal',
    healAmount: 45,
    description: 'Restaura 45 de HP de um Guerreiro Animal.'
  },
  potion_super: {
    id: 'potion_super',
    name: 'Super Poção Solar',
    category: 'heal',
    healAmount: 100,
    description: 'Restaura 100 de HP de um Guerreiro Animal.'
  },
  potion_ep: {
    id: 'potion_ep',
    name: 'Poção de Energia',
    category: 'ep_heal',
    epAmount: 60,
    description: 'Recupera +60 de Energia (EP) para liberar golpes supremos em batalha.'
  },
  antidote_elem: {
    id: 'antidote_elem',
    name: 'Antídoto Elemental',
    category: 'cure',
    healAmount: 20,
    description: 'Remove Queimadura, Veneno, Atordoamento ou Congelamento e cura +20 HP.'
  },
  amulet_solar: {
    id: 'amulet_solar',
    name: 'Amuleto Solar',
    category: 'amulet',
    statBonus: { atkMult: 1.18 },
    badgeText: '+18% ATQ',
    description: 'Equipável na equipe: fortalece o Ataque do Guerreiro em +18%.'
  },
  amulet_obsidian: {
    id: 'amulet_obsidian',
    name: 'Escudo de Obsidiana',
    category: 'amulet',
    statBonus: { defMult: 1.22, hpMult: 1.1 },
    badgeText: '+22% DEF · +10% HP',
    description: 'Equipável na equipe: aumenta Defesa em +22% e HP máximo em +10%.'
  },
  amulet_feather: {
    id: 'amulet_feather',
    name: 'Pena Elétrica',
    category: 'amulet',
    statBonus: { spdMult: 1.25 },
    badgeText: '+25% VEL',
    description: 'Equipável na equipe: acelera o Guerreiro em +25% de Velocidade.'
  },
  bp_camp: {
    id: 'bp_camp',
    name: 'Kit Acampamento',
    category: 'blueprint',
    blueprintId: 'camp',
    description: 'Construção rápida: posiciona base de pedra 3×3 com fogueira de cura, cercas e tocha.'
  },
  bp_bridge: {
    id: 'bp_bridge',
    name: 'Ponte Rápida (5m)',
    category: 'blueprint',
    blueprintId: 'bridge',
    description: 'Construção rápida: estende uma ponte de 5 tábuas à sua frente para cruzar rios e lava.'
  },
  bp_tower: {
    id: 'bp_tower',
    name: 'Torre de Vigia',
    category: 'blueprint',
    blueprintId: 'tower',
    description: 'Construção rápida: ergue uma torre de vigia com degraus de pedra, mirante e tocha.'
  },
  block_grass: { id: 'block_grass', name: 'Bloco de Grama', category: 'block', blockId: BLOCK_ID.GRASS },
  block_dirt: { id: 'block_dirt', name: 'Bloco de Terra', category: 'block', blockId: BLOCK_ID.DIRT },
  block_stone: { id: 'block_stone', name: 'Pedra', category: 'block', blockId: BLOCK_ID.STONE },
  block_sand: { id: 'block_sand', name: 'Areia', category: 'block', blockId: BLOCK_ID.SAND },
  block_wood: { id: 'block_wood', name: 'Madeira Bruta', category: 'block', blockId: BLOCK_ID.OAK_LOG },
  block_planks: { id: 'block_planks', name: 'Tábuas', category: 'block', blockId: BLOCK_ID.PLANKS },
  block_fence: { id: 'block_fence', name: 'Cerca de Madeira', category: 'block', blockId: BLOCK_ID.FENCE },
  block_torch: { id: 'block_torch', name: 'Tocha Acesa', category: 'block', blockId: BLOCK_ID.TORCH },
  block_campfire: { id: 'block_campfire', name: 'Fogueira / Altar de Cura', category: 'block', blockId: BLOCK_ID.CAMPFIRE },
  block_snow: { id: 'block_snow', name: 'Bloco de Neve', category: 'block', blockId: BLOCK_ID.SNOW },
  block_ice: { id: 'block_ice', name: 'Gelo Cristalino', category: 'block', blockId: BLOCK_ID.ICE },
  block_obsidian: { id: 'block_obsidian', name: 'Obsidiana', category: 'block', blockId: BLOCK_ID.OBSIDIAN },
  item_herbs: { id: 'item_herbs', name: 'Ervas Silvestres', category: 'material', description: 'Coletadas de folhas de árvores para fazer poções e ensopado no acampamento.' },
  item_coal: { id: 'item_coal', name: 'Carvão Mineral', category: 'material', description: 'Combustível encontrado em montanhas.' },
  item_crystal: { id: 'item_crystal', name: 'Cristal Solar', category: 'material', description: 'Minério brilhante raro para Orbes Dourados.' },
  xp_candy_s: {
    id: 'xp_candy_s',
    name: 'Doce de XP (P)',
    category: 'xp_candy',
    xpAmount: 45,
    description: 'Doce cristalizado obtido em Raids: concede +45 XP imediato a um guerreiro.'
  },
  xp_candy_m: {
    id: 'xp_candy_m',
    name: 'Doce de XP (M)',
    category: 'xp_candy',
    xpAmount: 130,
    description: 'Doce energético de Raid: concede +130 XP imediato a um guerreiro.'
  },
  xp_candy_l: {
    id: 'xp_candy_l',
    name: 'Doce de XP (G)',
    category: 'xp_candy',
    xpAmount: 320,
    description: 'Doce raro de Ninho 4★+: concede +320 XP imediato a um guerreiro.'
  },
  tm_flamethrower: {
    id: 'tm_flamethrower',
    name: 'Disco TM: Lança-Chamas',
    category: 'tm',
    move: {
      id: 'tm_lanca_chamas',
      name: 'Lança-Chamas',
      element: 'fogo',
      category: 'attack',
      power: 72,
      epCost: 28,
      statusEffect: { type: 'burn', chance: 0.3, duration: 3 },
      description: 'Técnica de Disco: rajada contínua de fogo (72 poder, 30% Queimadura).'
    },
    compatibleElements: ['fogo', 'terra', 'neutro'],
    description: 'Ensina Lança-Chamas a guerreiros de Fogo, Terra ou Neutro.'
  },
  tm_hydropulse: {
    id: 'tm_hydropulse',
    name: 'Disco TM: Pulso Hídrico',
    category: 'tm',
    move: {
      id: 'tm_pulso_hidrico',
      name: 'Pulso Hídrico',
      element: 'agua',
      category: 'attack',
      power: 70,
      epCost: 26,
      description: 'Técnica de Disco: anel sônico aquático de alto impacto.'
    },
    compatibleElements: ['agua', 'gelo', 'eletrico'],
    description: 'Ensina Pulso Hídrico a guerreiros de Água, Gelo ou Elétrico.'
  },
  tm_solarbeam: {
    id: 'tm_solarbeam',
    name: 'Disco TM: Raio Solar',
    category: 'tm',
    move: {
      id: 'tm_raio_solar',
      name: 'Raio Solar',
      element: 'planta',
      category: 'attack',
      power: 86,
      epCost: 36,
      description: 'Técnica de Disco: concentra luz solar em um feixe devastador.'
    },
    compatibleElements: ['planta', 'fogo'],
    description: 'Ensina Raio Solar a guerreiros de Planta ou Fogo.'
  },
  tm_thunderbolt: {
    id: 'tm_thunderbolt',
    name: 'Disco TM: Raio Trovão',
    category: 'tm',
    move: {
      id: 'tm_raio_trovao',
      name: 'Raio Trovão',
      element: 'eletrico',
      category: 'attack',
      power: 74,
      epCost: 28,
      statusEffect: { type: 'stun', chance: 0.25, duration: 1 },
      description: 'Técnica de Disco: descarga elétrica precisa (25% Atordoar).'
    },
    compatibleElements: ['eletrico', 'agua', 'sombrio'],
    description: 'Ensina Raio Trovão a guerreiros Elétricos, Água ou Sombrios.'
  },
  tm_earthquake: {
    id: 'tm_earthquake',
    name: 'Disco TM: Sismo Titânico',
    category: 'tm',
    move: {
      id: 'tm_sismo_titanico',
      name: 'Sismo Titânico',
      element: 'terra',
      category: 'attack',
      power: 88,
      epCost: 38,
      description: 'Técnica de Disco: tremor sísmico de altíssimo poder.'
    },
    compatibleElements: ['terra', 'fogo', 'planta'],
    description: 'Ensina Sismo Titânico a guerreiros de Terra, Fogo ou Planta.'
  },
  tm_shadowclaw: {
    id: 'tm_shadowclaw',
    name: 'Disco TM: Garra Sombria',
    category: 'tm',
    move: {
      id: 'tm_garra_sombria',
      name: 'Garra Sombria',
      element: 'sombrio',
      category: 'attack',
      power: 68,
      epCost: 24,
      critChance: 0.28,
      description: 'Técnica de Disco: golpe sombrio com 28% de chance de Crítico.'
    },
    compatibleElements: ['sombrio', 'eletrico', 'fogo'],
    description: 'Ensina Garra Sombria a guerreiros Sombrios, Elétricos ou Fogo.'
  },
  tm_blizzard: {
    id: 'tm_blizzard',
    name: 'Disco TM: Vento Polar',
    category: 'tm',
    move: {
      id: 'tm_vento_polar',
      name: 'Vento Polar',
      element: 'gelo',
      category: 'attack',
      power: 84,
      epCost: 36,
      statusEffect: { type: 'freeze', chance: 0.25, duration: 1 },
      description: 'Técnica de Disco: rajada ártica que pode Congelar o alvo.'
    },
    compatibleElements: ['gelo', 'agua'],
    description: 'Ensina Vento Polar a guerreiros de Gelo ou Água.'
  }
};
