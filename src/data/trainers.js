/**
 * Catálogo de Treinadores NPCs, Mercador Mentor, Insígnias de Bioma e Boss Secreto — Beta 3.0
 */

export const BADGES = {
  badge_forest: {
    id: 'badge_forest',
    name: 'Insígnia da Floresta',
    symbol: '🌿',
    color: '#4ade80',
    trainerName: 'Guardiã Flora'
  },
  badge_ice: {
    id: 'badge_ice',
    name: 'Insígnia Glacial',
    symbol: '❄️',
    color: '#38bdf8',
    trainerName: 'Gladiador Boreas'
  },
  badge_mountain: {
    id: 'badge_mountain',
    name: 'Insígnia da Montanha',
    symbol: '⛰️',
    color: '#fbbf24',
    trainerName: 'Forjador Vulcan'
  },
  badge_champion: {
    id: 'badge_champion',
    name: 'Coroa Eclipse',
    symbol: '👑',
    color: '#c084fc',
    trainerName: 'Campeão Solarius'
  }
};

export const BIOME_BADGE_IDS = ['badge_forest', 'badge_ice', 'badge_mountain'];

export const MERCHANT_TRADES = [
  {
    id: 'trade_crystal',
    resultId: 'item_crystal',
    resultQty: 1,
    cost: [
      { itemId: 'block_stone', qty: 4 },
      { itemId: 'item_coal', qty: 2 }
    ],
    summary: 'Refinar pedra e carvão em 1 Cristal Solar puro.'
  },
  {
    id: 'trade_potion_ep',
    resultId: 'potion_ep',
    resultQty: 2,
    cost: [
      { itemId: 'item_herbs', qty: 2 },
      { itemId: 'block_wood', qty: 2 }
    ],
    summary: 'Tônico de acampamento que restaura +60 EP em batalha.'
  },
  {
    id: 'trade_antidote',
    resultId: 'antidote_elem',
    resultQty: 2,
    cost: [
      { itemId: 'item_herbs', qty: 2 },
      { itemId: 'item_coal', qty: 1 }
    ],
    summary: 'Remove Queimadura, Veneno, Congelamento e cura +20 HP.'
  },
  {
    id: 'trade_orb_supreme',
    resultId: 'orb_supreme',
    resultQty: 1,
    cost: [
      { itemId: 'orb_gold', qty: 1 },
      { itemId: 'item_crystal', qty: 2 }
    ],
    summary: 'Troca Orbe Dourado e Cristais pela Orbe Suprema (2.75x).'
  },
  {
    id: 'trade_amulet_solar',
    resultId: 'amulet_solar',
    resultQty: 1,
    cost: [
      { itemId: 'item_crystal', qty: 2 },
      { itemId: 'block_obsidian', qty: 2 }
    ],
    summary: 'Amuleto forjado pelo Mentor: +18% de Ataque na equipe.'
  },
  {
    id: 'trade_amulet_feather',
    resultId: 'amulet_feather',
    resultQty: 1,
    cost: [
      { itemId: 'item_crystal', qty: 2 },
      { itemId: 'item_herbs', qty: 3 }
    ],
    summary: 'Amuleto leve de vento: +25% de Velocidade em turnos.'
  }
];

export const TRAINERS_LIST = [
  {
    id: 'mentor_camp',
    name: 'Mestre Kael',
    title: 'Mentor & Mercador',
    role: 'merchant',
    biomeId: 'plains',
    biomeName: 'Acampamento Inicial',
    x: 48.4,
    z: 51.6,
    yaw: 0.35,
    greeting: 'Bem-vindo, aventureiro! Troque recursos ou pegue suprimentos na Loja do Mentor.',
    appearance: {
      coatColor: '#1d4ed8',
      hairColor: '#92400e',
      accentColor: '#fbbf24',
      hatColor: '#1e3a8a',
      isChampion: false
    }
  },
  {
    id: 'trainer_forest',
    name: 'Guardiã Flora',
    title: 'Guardiã da Floresta',
    role: 'trainer',
    isSecretBoss: false,
    biomeId: 'forest',
    biomeName: 'Floresta Densa',
    x: 21.5,
    z: 61.5,
    yaw: 1.1,
    badgeId: 'badge_forest',
    introQuote: 'A floresta responde ao coração de quem protege seus bichos. Mostre sua força!',
    victoryQuote: 'Brilhante sintonia! Leve a Insígnia da Floresta com você.',
    team: [
      { speciesId: 'cervo_folha', level: 7, evolved: false, shiny: false },
      { speciesId: 'sapo_veneno', level: 8, evolved: false, shiny: false }
    ],
    firstReward: [
      { itemId: 'item_crystal', qty: 2 },
      { itemId: 'potion_ep', qty: 2 }
    ],
    rematchReward: [
      { itemId: 'potion_ep', qty: 1 },
      { itemId: 'item_herbs', qty: 2 }
    ],
    xpBonus: 85,
    appearance: {
      coatColor: '#15803d',
      hairColor: '#713f12',
      accentColor: '#4ade80',
      hatColor: '#166534',
      isChampion: false
    }
  },
  {
    id: 'trainer_ice',
    name: 'Gladiador Boreas',
    title: 'Guardião Glacial',
    role: 'trainer',
    isSecretBoss: false,
    biomeId: 'river_ice',
    biomeName: 'Lago Gelado',
    x: 24.5,
    z: 29.5,
    yaw: -0.6,
    badgeId: 'badge_ice',
    introQuote: 'No frio do Lago Gelado só os estrategistas prevalecem. Prepare seu time!',
    victoryQuote: 'Resistência digna de uma fortaleza! A Insígnia Glacial é sua.',
    team: [
      { speciesId: 'tartafluxo', level: 9, evolved: false, shiny: false },
      { speciesId: 'pinguim_gladiador', level: 10, evolved: false, shiny: false }
    ],
    firstReward: [
      { itemId: 'item_crystal', qty: 2 },
      { itemId: 'orb_gold', qty: 1 },
      { itemId: 'antidote_elem', qty: 2 }
    ],
    rematchReward: [
      { itemId: 'antidote_elem', qty: 1 },
      { itemId: 'potion_super', qty: 1 }
    ],
    xpBonus: 115,
    appearance: {
      coatColor: '#0284c7',
      hairColor: '#e2e8f0',
      accentColor: '#67e8f9',
      hatColor: '#0369a1',
      isChampion: false
    }
  },
  {
    id: 'trainer_mountain',
    name: 'Forjador Vulcan',
    title: 'Guardião da Montanha',
    role: 'trainer',
    isSecretBoss: false,
    biomeId: 'mountain',
    biomeName: 'Montanha Rochosa',
    x: 75.5,
    z: 63.5,
    yaw: -1.4,
    badgeId: 'badge_mountain',
    introQuote: 'Minerei esta montanha por anos. Vamos testar o peso da sua equipe contra aço e rocha!',
    victoryQuote: 'Você superou meu Colosso-Âmbar! Tome a Insígnia da Montanha e esta Orbe Suprema.',
    team: [
      { speciesId: 'javali_ferro', level: 10, evolved: false, shiny: false },
      { speciesId: 'falcao_trovao', level: 10, evolved: false, shiny: false },
      { speciesId: 'ursopedra', level: 11, evolved: true, shiny: false }
    ],
    firstReward: [
      { itemId: 'item_crystal', qty: 3 },
      { itemId: 'orb_supreme', qty: 1 }
    ],
    rematchReward: [
      { itemId: 'item_crystal', qty: 1 },
      { itemId: 'potion_super', qty: 1 }
    ],
    xpBonus: 155,
    appearance: {
      coatColor: '#b45309',
      hairColor: '#334155',
      accentColor: '#f59e0b',
      hatColor: '#78350f',
      isChampion: false
    }
  },
  {
    id: 'secret_champion',
    name: 'Campeão Solarius',
    title: 'Boss Secreto · Eclipse',
    role: 'secret_boss',
    isSecretBoss: true,
    requiresBadges: 3,
    biomeId: 'volcano',
    biomeName: 'Ruínas Vulcânicas',
    x: 71.5,
    z: 26.5,
    yaw: 0.3,
    badgeId: 'badge_champion',
    introQuote: 'As 3 Insígnias despertaram meu selo! Enfrente meus Guardiões Luminosos Evoluídos em 2vBoss!',
    victoryQuote: 'Lendário! Você conquistou a Coroa Eclipse e domina todos os Guerreiros Animais!',
    team: [
      { speciesId: 'raposa_sombra', level: 13, evolved: true, shiny: true },
      { speciesId: 'leao_solar', level: 15, evolved: true, shiny: true }
    ],
    firstReward: [
      { itemId: 'orb_supreme', qty: 2 },
      { itemId: 'item_crystal', qty: 5 }
    ],
    rematchReward: [
      { itemId: 'orb_supreme', qty: 1 },
      { itemId: 'potion_ep', qty: 2 }
    ],
    xpBonus: 260,
    appearance: {
      coatColor: '#581c87',
      hairColor: '#fde047',
      accentColor: '#facc15',
      hatColor: '#f59e0b',
      isChampion: true
    }
  }
];

const TOWER_SPECIES_POOL = [
  'lobo_brasa',
  'tartafluxo',
  'cervo_folha',
  'ursopedra',
  'falcao_trovao',
  'sapo_veneno',
  'raposa_sombra',
  'javali_ferro',
  'pinguim_gladiador'
];

export function generateTowerWaveEncounter(waveNumber = 1, playerPos = { x: 49, y: 9, z: 54 }) {
  const wave = Math.max(1, Math.floor(waveNumber));
  const isBossWave = wave % 5 === 0;
  const count = isBossWave ? 2 : wave >= 3 ? 3 : 2;
  const baseLv = Math.min(35, 5 + wave * 2);
  const team = [];

  for (let i = 0; i < count; i++) {
    const isFinalBossSlot = isBossWave && i === count - 1;
    const spId = isFinalBossSlot
      ? 'leao_solar'
      : TOWER_SPECIES_POOL[(wave * 3 + i * 2) % TOWER_SPECIES_POOL.length];
    const evolved = wave >= 3 || isFinalBossSlot;
    const shiny = isFinalBossSlot || (wave >= 4 && (wave + i) % 3 === 0);
    team.push({
      speciesId: spId,
      level: baseLv + i,
      evolved,
      shiny
    });
  }

  return {
    id: `tower_wave_${wave}`,
    isTowerWave: true,
    waveNumber: wave,
    pos: {
      x: playerPos?.x ?? 49,
      y: playerPos?.y ?? 9,
      z: playerPos?.z ?? 54
    },
    def: {
      id: `tower_wave_${wave}`,
      name: isBossWave ? `Guardião da Torre · Onda ${wave}` : `Desafiante da Torre · Onda ${wave}`,
      title: isBossWave ? 'Torre · Boss de Onda' : 'Arena de Ondas',
      role: 'tower',
      isSecretBoss: isBossWave,
      introQuote: isBossWave
        ? `Onda ${wave} Suprema! Prove que sua equipe domina a Torre dos Guerreiros!`
        : `Desafio da Torre — Onda ${wave}! Meus Guerreiros estão prontos!`,
      victoryQuote: `Onda ${wave} vencida! Sua equipe avança na Torre dos Guerreiros!`,
      team,
      xpBonus: 55 + wave * 25,
      appearance: {
        coatColor: isBossWave ? '#7e22ce' : '#0f766e',
        hairColor: isBossWave ? '#fde047' : '#e2e8f0',
        accentColor: isBossWave ? '#facc15' : '#38bdf8',
        hatColor: isBossWave ? '#f59e0b' : '#115e59',
        isChampion: isBossWave
      }
    }
  };
}
