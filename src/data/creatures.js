import { ITEMS } from './blocks.js';

/**
 * Catálogo dos 10 Guerreiros Animais — Beta 3.0
 * Todos os 10 Guerreiros possuem evolução + suporte a variantes Luminosas (Shiny) e Amuletos.
 */

export const CREATURES_LIST = [
  {
    id: 'lobo_brasa',
    dexNumber: 1,
    name: 'Lobo-Brasa',
    element: 'fogo',
    biome: 'Planície / Vulcão',
    rarity: 'Inicial',
    temperament: 'aggressive',
    isStarter: true,
    isBoss: false,
    evolution: {
      name: 'Lobo-Vulcão',
      minLevel: 10,
      stoneItem: 'item_crystal',
      statMult: 1.22,
      description: 'Forma evoluída envolvida em placas vulcânicas incandescentes (+22% em todos os atributos).'
    },
    description: 'Um lobo ágil cuja juba flamejante aquece os acampamentos nas noites frias e incendeia inimigos em combate.',
    baseStats: { hp: 95, atk: 24, def: 14, spd: 22 },
    moves: [
      {
        id: 'investida',
        name: 'Investida',
        element: 'neutro',
        category: 'attack',
        power: 36,
        epCost: 0,
        epGain: 18,
        description: 'Avança rapidamente contra o alvo. Recupera +18 EP.'
      },
      {
        id: 'mordida_flamejante',
        name: 'Mordida Flamejante',
        element: 'fogo',
        category: 'attack',
        power: 54,
        epCost: 20,
        statusEffect: { type: 'burn', chance: 0.35, duration: 3 },
        description: 'Mordida ardente com 35% de chance de causar Queimadura.'
      },
      {
        id: 'uivo_guerra',
        name: 'Uivo de Guerra',
        element: 'fogo',
        category: 'buff',
        power: 0,
        epCost: 15,
        buff: { stat: 'atk', amount: 0.3 },
        description: 'Aumenta o Ataque do usuário em +30%.'
      },
      {
        id: 'chuva_brasas',
        name: 'Chuva de Brasas',
        element: 'fogo',
        category: 'attack',
        power: 82,
        epCost: 40,
        statusEffect: { type: 'burn', chance: 0.25, duration: 3 },
        description: 'Tempestade de cubos incandescentes de alto dano.'
      }
    ]
  },
  {
    id: 'tartafluxo',
    dexNumber: 2,
    name: 'Tartafluxo',
    element: 'agua',
    biome: 'Rio / Lago',
    rarity: 'Inicial',
    temperament: 'curious',
    isStarter: true,
    isBoss: false,
    evolution: {
      name: 'Leviatã-Casco',
      minLevel: 10,
      stoneItem: 'item_crystal',
      statMult: 1.22,
      description: 'Forma blindada com cristais oceânicos dorsais (+22% em todos os atributos).'
    },
    description: 'Guardião dos rios cristalinos. Seu casco hexagonal resiste aos ataques mais brutais enquanto libera torrentes de água.',
    baseStats: { hp: 120, atk: 17, def: 25, spd: 12 },
    moves: [
      {
        id: 'pancada_casco',
        name: 'Pancada de Casco',
        element: 'neutro',
        category: 'attack',
        power: 34,
        epCost: 0,
        epGain: 18,
        description: 'Golpe firme com o casco. Recupera +18 EP.'
      },
      {
        id: 'jato_agua',
        name: "Jato d'Água",
        element: 'agua',
        category: 'attack',
        power: 52,
        epCost: 18,
        description: 'Dispara um jato pressurizado de água contra o oponente.'
      },
      {
        id: 'casco_blindado',
        name: 'Casco Blindado',
        element: 'agua',
        category: 'buff',
        power: 0,
        epCost: 20,
        buff: { stat: 'def', amount: 0.35, shield: true },
        description: 'Aumenta Defesa (+35%) e ativa um Escudo para o próximo turno.'
      },
      {
        id: 'maremoto',
        name: 'Maremoto',
        element: 'agua',
        category: 'attack',
        power: 80,
        epCost: 38,
        description: 'Invoca uma onda gigante que devasta o campo inimigo.'
      }
    ]
  },
  {
    id: 'cervo_folha',
    dexNumber: 3,
    name: 'Cervo-Folha',
    element: 'planta',
    biome: 'Floresta Densa',
    rarity: 'Inicial',
    temperament: 'timid',
    isStarter: true,
    isBoss: false,
    evolution: {
      name: 'Guardião-Bosque',
      minLevel: 10,
      stoneItem: 'item_crystal',
      statMult: 1.22,
      description: 'Forma anciã coroada por galhadas luminosas e musgo dourado (+22% em todos os atributos).'
    },
    description: 'Nobre protetor da floresta com galhadas floridas que canalizam a energia solar para curar aliados.',
    baseStats: { hp: 105, atk: 19, def: 18, spd: 20 },
    moves: [
      {
        id: 'chifrada',
        name: 'Chifrada',
        element: 'neutro',
        category: 'attack',
        power: 35,
        epCost: 0,
        epGain: 18,
        description: 'Investida com os chifres de madeira. Recupera +18 EP.'
      },
      {
        id: 'chicote_vinha',
        name: 'Chicote de Vinha',
        element: 'planta',
        category: 'attack',
        power: 52,
        epCost: 18,
        description: 'Chicoteia o inimigo com vinhas esmeraldas.'
      },
      {
        id: 'fotossintese',
        name: 'Fotossíntese',
        element: 'planta',
        category: 'heal',
        power: 0,
        epCost: 25,
        healPercent: 0.35,
        description: 'Absorve luz solar e recupera 35% do HP máximo.'
      },
      {
        id: 'tempestade_folhas',
        name: 'Tempestade de Folhas',
        element: 'planta',
        category: 'attack',
        power: 80,
        epCost: 38,
        description: 'Ciclone cortante de folhas afiadas de alto impacto.'
      }
    ]
  },
  {
    id: 'ursopedra',
    dexNumber: 4,
    name: 'Ursopedra',
    element: 'terra',
    biome: 'Montanha / Caverna',
    rarity: 'Incomum',
    temperament: 'aggressive',
    isStarter: false,
    isBoss: false,
    evolution: {
      name: 'Colosso-Âmbar',
      minLevel: 12,
      stoneItem: 'item_crystal',
      statMult: 1.22,
      description: 'Forma titânica com grandes cristais âmbar luminosos nos ombros e elmo (+22% atributos).'
    },
    description: 'Colosso de granito vivo com cristais âmbar nos ombros. Lento para se mover, mas quase indestrutível.',
    baseStats: { hp: 135, atk: 26, def: 24, spd: 10 },
    moves: [
      {
        id: 'esmagar',
        name: 'Esmagar',
        element: 'neutro',
        category: 'attack',
        power: 38,
        epCost: 0,
        epGain: 18,
        description: 'Golpe pesado com as patas de granito. Recupera +18 EP.'
      },
      {
        id: 'pedregulho',
        name: 'Pedregulho',
        element: 'terra',
        category: 'attack',
        power: 56,
        epCost: 20,
        description: 'Arremessa um bloco maciço de rocha contra o alvo.'
      },
      {
        id: 'muralha_rocha',
        name: 'Muralha de Rocha',
        element: 'terra',
        category: 'buff',
        power: 0,
        epCost: 20,
        buff: { stat: 'def', amount: 0.45 },
        description: 'Eleva a Defesa em +45% formando placas de granito.'
      },
      {
        id: 'terremoto',
        name: 'Terremoto',
        element: 'terra',
        category: 'attack',
        power: 84,
        epCost: 42,
        statusEffect: { type: 'stun', chance: 0.3, duration: 1 },
        description: 'Abala o solo com dano maciço e 30% de chance de Atordoar.'
      }
    ]
  },
  {
    id: 'falcao_trovao',
    dexNumber: 5,
    name: 'Falcão-Trovão',
    element: 'eletrico',
    biome: 'Picos / Planície Alta',
    rarity: 'Incomum',
    temperament: 'curious',
    isStarter: false,
    isBoss: false,
    evolution: {
      name: 'Águia-Tempestade',
      minLevel: 11,
      stoneItem: 'item_crystal',
      statMult: 1.22,
      description: 'Forma alada elétrica com crista dourada dupla e pontas de plasma (+22% atributos).'
    },
    description: 'A ave mais veloz da Beta 1.0. Plana sobre rios e montanhas carregando descargas elétricas nas asas.',
    baseStats: { hp: 88, atk: 23, def: 13, spd: 30 },
    moves: [
      {
        id: 'bicada_veloz',
        name: 'Bicada Veloz',
        element: 'neutro',
        category: 'attack',
        power: 34,
        epCost: 0,
        epGain: 18,
        priority: 1,
        description: 'Ataque instantâneo que sempre age primeiro. Recupera +18 EP.'
      },
      {
        id: 'raio_cortante',
        name: 'Raio Cortante',
        element: 'eletrico',
        category: 'attack',
        power: 54,
        epCost: 20,
        statusEffect: { type: 'stun', chance: 0.25, duration: 1 },
        description: 'Descarga elétrica cortante com 25% de chance de Atordoar.'
      },
      {
        id: 'voo_evasivo',
        name: 'Voo Evasivo',
        element: 'eletrico',
        category: 'buff',
        power: 0,
        epCost: 16,
        buff: { stat: 'spd', amount: 0.4 },
        description: 'Acelera pelos céus aumentando a Velocidade em +40%.'
      },
      {
        id: 'trovoada',
        name: 'Trovoada',
        element: 'eletrico',
        category: 'attack',
        power: 82,
        epCost: 40,
        description: 'Invoca um relâmpago devastador do céu sobre o rival.'
      }
    ]
  },
  {
    id: 'sapo_veneno',
    dexNumber: 6,
    name: 'Sapo-Veneno',
    element: 'planta',
    biome: 'Margem de Rio / Pântano',
    rarity: 'Comum',
    temperament: 'timid',
    isStarter: false,
    isBoss: false,
    evolution: {
      name: 'Rei-Tóxico',
      minLevel: 10,
      stoneItem: 'item_crystal',
      statMult: 1.22,
      description: 'Forma anfíbia real coroada com esporos neon gigantes (+22% atributos).'
    },
    description: 'Mestre em táticas de desgaste que enfraquece os adversários com esporos e toxinas fluorescentes.',
    baseStats: { hp: 100, atk: 20, def: 17, spd: 18 },
    moves: [
      {
        id: 'lingua_chicote',
        name: 'Língua Chicote',
        element: 'neutro',
        category: 'attack',
        power: 34,
        epCost: 0,
        epGain: 18,
        description: 'Golpe rápido de longa distância. Recupera +18 EP.'
      },
      {
        id: 'dardo_toxico',
        name: 'Dardo Tóxico',
        element: 'planta',
        category: 'attack',
        power: 46,
        epCost: 18,
        statusEffect: { type: 'poison', chance: 0.75, duration: 3 },
        description: 'Aplica Veneno por 3 turnos (75% de chance).'
      },
      {
        id: 'nuvem_esporos',
        name: 'Nuvem de Esporos',
        element: 'planta',
        category: 'debuff',
        power: 0,
        epCost: 16,
        debuff: { stat: 'atk', amount: 0.3 },
        description: 'Reduz o Ataque do inimigo em 30%.'
      },
      {
        id: 'explosao_acida',
        name: 'Explosão Ácida',
        element: 'planta',
        category: 'attack',
        power: 68,
        epCost: 35,
        bonusIfPoisoned: 1.5,
        description: 'Causa +50% de dano extra se o inimigo estiver Envenenado!'
      }
    ]
  },
  {
    id: 'raposa_sombra',
    dexNumber: 7,
    name: 'Raposa-Sombra',
    element: 'sombrio',
    biome: 'Floresta (Noturna)',
    rarity: 'Raro',
    temperament: 'curious',
    isStarter: false,
    isBoss: false,
    evolution: {
      name: 'Kitsune-Eclipse',
      minLevel: 12,
      stoneItem: 'item_crystal',
      statMult: 1.24,
      description: 'Forma mística de três caudas flamejantes violeta e aura lunar (+24% atributos).'
    },
    description: 'Criatura esquiva que vaga pelas florestas sob a luz da lua quadrada, golpeando pontos fracos com precisão.',
    baseStats: { hp: 90, atk: 25, def: 14, spd: 26 },
    moves: [
      {
        id: 'arranhao',
        name: 'Arranhão',
        element: 'neutro',
        category: 'attack',
        power: 35,
        epCost: 0,
        epGain: 18,
        description: 'Golpe rápido com garras afiadas. Recupera +18 EP.'
      },
      {
        id: 'corte_sombrio',
        name: 'Corte Sombrio',
        element: 'sombrio',
        category: 'attack',
        power: 54,
        epCost: 20,
        critChance: 0.4,
        description: 'Lâmina de sombras com 40% de chance de Acerto Crítico.'
      },
      {
        id: 'ilusao',
        name: 'Ilusão',
        element: 'sombrio',
        category: 'debuff',
        power: 0,
        epCost: 18,
        debuff: { stat: 'acc', amount: 0.3 },
        description: 'Envolve o alvo em miragens, reduzindo sua precisão.'
      },
      {
        id: 'pesadelo',
        name: 'Pesadelo',
        element: 'sombrio',
        category: 'attack',
        power: 84,
        epCost: 40,
        critChance: 0.25,
        description: 'Explosão sombria de energia roxa com alto poder crítico.'
      }
    ]
  },
  {
    id: 'javali_ferro',
    dexNumber: 8,
    name: 'Javali-Ferro',
    element: 'terra',
    biome: 'Planície Rochosa',
    rarity: 'Comum',
    temperament: 'aggressive',
    isStarter: false,
    isBoss: false,
    evolution: {
      name: 'Titã-Aço',
      minLevel: 11,
      stoneItem: 'item_crystal',
      statMult: 1.22,
      description: 'Armadura pesada prateada e presas gigantes douradas (+22% atributos).'
    },
    description: 'Coberto por placas metálicas naturais e presas brancas resistentes, avança sem temer obstáculos.',
    baseStats: { hp: 115, atk: 22, def: 22, spd: 16 },
    moves: [
      {
        id: 'cabecada',
        name: 'Cabeçada',
        element: 'neutro',
        category: 'attack',
        power: 36,
        epCost: 0,
        epGain: 18,
        description: 'Impacto frontal resistente. Recupera +18 EP.'
      },
      {
        id: 'ariete_ferro',
        name: 'Aríete de Ferro',
        element: 'terra',
        category: 'attack',
        power: 56,
        epCost: 22,
        description: 'Carga blindada que rompe defesas inimigas.'
      },
      {
        id: 'furia_selvagem',
        name: 'Fúria Selvagem',
        element: 'terra',
        category: 'buff',
        power: 0,
        epCost: 22,
        buff: { stat: 'atk_spd', amount: 0.25 },
        description: 'Eleva Ataque e Velocidade em +25%.'
      },
      {
        id: 'impacto_sismico',
        name: 'Impacto Sísmico',
        element: 'terra',
        category: 'attack',
        power: 80,
        epCost: 38,
        description: 'Salto esmagador que estremece a terra ao redor.'
      }
    ]
  },
  {
    id: 'pinguim_gladiador',
    dexNumber: 9,
    name: 'Pinguim-Gladiador',
    element: 'gelo',
    biome: 'Lago / Área Fria',
    rarity: 'Incomum',
    temperament: 'timid',
    isStarter: false,
    isBoss: false,
    evolution: {
      name: 'Imperador-Glacial',
      minLevel: 12,
      stoneItem: 'item_crystal',
      statMult: 1.22,
      description: 'Manto real azul-safira, coroa glacial e lança de cristal (+22% atributos).'
    },
    description: 'Guerreiro disciplinado das águas geladas. Usa seu elmo de cristal e asa-escudo para bloquear ataques.',
    baseStats: { hp: 110, atk: 20, def: 21, spd: 15 },
    moves: [
      {
        id: 'bico_gelado',
        name: 'Bico Gelado',
        element: 'gelo',
        category: 'attack',
        power: 36,
        epCost: 0,
        epGain: 18,
        description: 'Golpe preciso com bico congelante. Recupera +18 EP.'
      },
      {
        id: 'lanca_gelo',
        name: 'Lança de Gelo',
        element: 'gelo',
        category: 'attack',
        power: 54,
        epCost: 22,
        statusEffect: { type: 'freeze', chance: 0.3, duration: 1 },
        description: 'Estaca glacial com 30% de chance de Congelar por 1 turno.'
      },
      {
        id: 'barreira_glacial',
        name: 'Barreira Glacial',
        element: 'gelo',
        category: 'buff',
        power: 0,
        epCost: 20,
        buff: { stat: 'def', amount: 0.25, shield: true },
        description: 'Ergue escudo de gelo reduzindo pela metade o próximo dano.'
      },
      {
        id: 'nevasca',
        name: 'Nevasca',
        element: 'gelo',
        category: 'attack',
        power: 80,
        epCost: 40,
        statusEffect: { type: 'freeze', chance: 0.2, duration: 1 },
        description: 'Rajada polar intensa de cristais de gelo.'
      }
    ]
  },
  {
    id: 'leao_solar',
    dexNumber: 10,
    name: 'Leão-Solar',
    element: 'fogo',
    biome: 'Ruínas Vulcânicas',
    rarity: 'Raro / Mini-Chefe',
    temperament: 'aggressive',
    isStarter: false,
    isBoss: true,
    evolution: {
      name: 'Leão-Eclipse',
      minLevel: 15,
      stoneItem: 'item_crystal',
      statMult: 1.25,
      description: 'Forma suprema coroada com auréola solar e chamas violetas do eclipse (+25% atributos).'
    },
    description: 'Rei lendário das Ruínas Vulcânicas. Sua juba radiante arde como o sol sobre o altar de obsidiana e lava.',
    baseStats: { hp: 150, atk: 28, def: 22, spd: 24 },
    moves: [
      {
        id: 'garra_real',
        name: 'Garra Real',
        element: 'neutro',
        category: 'attack',
        power: 40,
        epCost: 0,
        epGain: 18,
        description: 'Corte majestoso dourado. Recupera +18 EP.'
      },
      {
        id: 'rugido_solar',
        name: 'Rugido Solar',
        element: 'fogo',
        category: 'debuff',
        power: 0,
        epCost: 18,
        debuff: { stat: 'def', amount: 0.3 },
        description: 'Rugido ensurdecedor que reduz a Defesa inimiga em 30%.'
      },
      {
        id: 'chama_sagrada',
        name: 'Chama Sagrada',
        element: 'fogo',
        category: 'attack',
        power: 62,
        epCost: 24,
        statusEffect: { type: 'burn', chance: 0.45, duration: 3 },
        description: 'Fogo dourado purificador com 45% de chance de Queimadura.'
      },
      {
        id: 'supernova',
        name: 'Supernova',
        element: 'fogo',
        category: 'attack',
        power: 96,
        epCost: 48,
        statusEffect: { type: 'burn', chance: 0.35, duration: 3 },
        description: 'Golpe supremo solar que libera uma explosão colossal de chamas.'
      }
    ]
  }
];

export const CREATURES_BY_ID = Object.fromEntries(
  CREATURES_LIST.map((c) => [c.id, c])
);

export function xpForLevel(level) {
  return Math.floor(35 * Math.pow(level, 1.45));
}

export function computeStatsForLevel(speciesId, level, evolved = false, shiny = false, amuletId = null) {
  const species = CREATURES_BY_ID[speciesId];
  const factor = 1 + (level - 1) * 0.14;
  const evoMult = evolved && species.evolution ? (species.evolution.statMult || 1.22) : 1.0;
  const shinyMult = shiny ? 1.1 : 1.0;
  const bonus = amuletId ? (ITEMS[amuletId]?.statBonus || {}) : {};
  return {
    maxHp: Math.round(species.baseStats.hp * factor * evoMult * shinyMult * (bonus.hpMult || 1.0)),
    atk: Math.round(species.baseStats.atk * factor * evoMult * shinyMult * (bonus.atkMult || 1.0)),
    def: Math.round(species.baseStats.def * factor * evoMult * shinyMult * (bonus.defMult || 1.0)),
    spd: Math.round(species.baseStats.spd * factor * evoMult * shinyMult * (bonus.spdMult || 1.0)),
    maxEp: 100
  };
}

export function getCreatureDisplayName(creatureOrSpecies, evolved = false) {
  if (!creatureOrSpecies) return '';
  if (typeof creatureOrSpecies === 'string') {
    const sp = CREATURES_BY_ID[creatureOrSpecies];
    return evolved && sp?.evolution ? sp.evolution.name : sp?.name || creatureOrSpecies;
  }
  const sp = CREATURES_BY_ID[creatureOrSpecies.speciesId];
  if (!sp) return '';
  return creatureOrSpecies.evolved && sp.evolution ? sp.evolution.name : sp.name;
}

export function createCreatureInstance(speciesId, level = 5, evolved = false, shiny = false) {
  const isShiny = Boolean(shiny);
  const stats = computeStatsForLevel(speciesId, level, evolved, isShiny, null);
  return {
    uid: `${speciesId}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    speciesId,
    level,
    evolved,
    shiny: isShiny,
    amuletId: null,
    xp: 0,
    nextXp: xpForLevel(level),
    hp: stats.maxHp,
    ep: stats.maxEp,
    ...stats
  };
}
