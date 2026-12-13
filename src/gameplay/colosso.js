import { CREATURES_BY_ID } from '../data/creatures.js';

/**
 * Mecânica Forma Colosso (estilo Dynamax) & Ninhos de Cristal (Raid Dens)
 */

export const COLOSSO_MOVES_BY_ELEMENT = {
  fogo: {
    name: 'Colosso Solar',
    powerMult: 1.45,
    effectText: 'Invoca Sol Radiante (+Fogo/+Planta)',
    weatherId: 'sunny',
    statBuff: null
  },
  agua: {
    name: 'Dilúvio Colosso',
    powerMult: 1.45,
    effectText: 'Invoca Chuva Elemental (+Água/+Elétrico)',
    weatherId: 'rain',
    statBuff: null
  },
  planta: {
    name: 'Floresta Ancestral',
    powerMult: 1.4,
    effectText: 'Cura +18% HP da equipe aliada',
    weatherId: null,
    healTeamPct: 0.18
  },
  terra: {
    name: 'Placa Tectônica',
    powerMult: 1.45,
    effectText: 'Eleva +35% DEF dos aliados',
    weatherId: null,
    statBuff: { stat: 'def', amount: 0.35 }
  },
  eletrico: {
    name: 'Tempestade Voltaica',
    powerMult: 1.45,
    effectText: 'Acelera +30% VEL e pode Atordoar',
    weatherId: 'storm',
    statBuff: { stat: 'spd', amount: 0.3 }
  },
  gelo: {
    name: 'Nevasca Polar',
    powerMult: 1.45,
    effectText: 'Invoca Nevasca (+Gelo) e pode Congelar',
    weatherId: 'snow',
    statBuff: null
  },
  sombrio: {
    name: 'Eclipse Abissal',
    powerMult: 1.45,
    effectText: 'Reduz -25% DEF do oponente',
    weatherId: null,
    debuffEnemy: { stat: 'def', amount: 0.25 }
  },
  neutro: {
    name: 'Impacto Titânico',
    powerMult: 1.42,
    effectText: 'Eleva +25% ATQ do usuário',
    weatherId: null,
    statBuff: { stat: 'atk', amount: 0.25 }
  }
};

export function getColossoMove(baseMove, creatureElement) {
  if (!baseMove) return null;
  if (baseMove.category !== 'attack') {
    return {
      ...baseMove,
      id: `colosso_guard_${baseMove.id}`,
      name: 'Guarda Colosso',
      category: 'buff',
      power: 0,
      epCost: 0,
      buff: { stat: 'def', amount: 0.45, shield: true },
      isColossoMove: true,
      description: 'Escudo gigante que bloqueia grande parte do próximo ataque e +45% DEF.'
    };
  }
  const el = baseMove.element !== 'neutro' ? baseMove.element : creatureElement || 'neutro';
  const cfg = COLOSSO_MOVES_BY_ELEMENT[el] || COLOSSO_MOVES_BY_ELEMENT.neutro;
  return {
    ...baseMove,
    id: `colosso_${el}_${baseMove.id}`,
    name: cfg.name,
    element: el,
    power: Math.max(88, Math.round(baseMove.power * cfg.powerMult)),
    epCost: 0,
    isColossoMove: true,
    colossoConfig: cfg,
    description: `${cfg.effectText}.`
  };
}

export const RAID_DEN_DEFINITIONS = [
  {
    id: 'den_plains',
    name: 'Ninho da Planície',
    biomeId: 'plains',
    x: 61,
    z: 66,
    stars: 2,
    pool: ['lobo_brasa', 'javali_ferro', 'falcao_trovao']
  },
  {
    id: 'den_forest',
    name: 'Ninho da Floresta',
    biomeId: 'forest',
    x: 24,
    z: 70,
    stars: 3,
    pool: ['cervo_folha', 'sapo_veneno', 'raposa_sombra']
  },
  {
    id: 'den_river',
    name: 'Ninho das Águas',
    biomeId: 'plains',
    x: 36,
    z: 42,
    stars: 2,
    pool: ['tartafluxo', 'sapo_veneno']
  },
  {
    id: 'den_ice',
    name: 'Ninho Glacial',
    biomeId: 'river_ice',
    x: 16,
    z: 22,
    stars: 4,
    pool: ['pinguim_gladiador', 'falcao_trovao', 'tartafluxo']
  },
  {
    id: 'den_mountain',
    name: 'Ninho da Montanha',
    biomeId: 'mountain',
    x: 78,
    z: 54,
    stars: 5,
    pool: ['ursopedra', 'javali_ferro', 'leao_solar']
  }
];

export function generateRaidEncounter(den, avgPartyLevel = 6) {
  const pool = den.pool || ['lobo_brasa'];
  const speciesId = pool[Math.floor(Math.random() * pool.length)];
  const sp = CREATURES_BY_ID[speciesId];
  const isRare = den.stars >= 4 || Math.random() < 0.25;
  const level = Math.max(6, Math.min(20, Math.round(avgPartyLevel + den.stars)));
  const shieldMax = den.stars >= 4 ? 4 : 3;
  const rewards = [
    { itemId: den.stars >= 4 ? 'xp_candy_l' : 'xp_candy_m', qty: 1 },
    { itemId: 'xp_candy_s', qty: 2 },
    { itemId: 'item_crystal', qty: isRare ? 2 : 1 }
  ];

  const tmByElement = {
    fogo: 'tm_flamethrower',
    agua: 'tm_hydropulse',
    planta: 'tm_solarbeam',
    eletrico: 'tm_thunderbolt',
    terra: 'tm_earthquake',
    sombrio: 'tm_shadowclaw',
    gelo: 'tm_blizzard'
  };
  const tmId = tmByElement[sp?.element];
  if (tmId && (den.stars >= 3 || isRare)) {
    rewards.push({ itemId: tmId, qty: 1 });
  }

  return {
    den,
    speciesId,
    speciesName: sp?.name || speciesId,
    level,
    stars: den.stars,
    isRare,
    shiny: Math.random() < (isRare ? 0.14 : 0.06),
    shieldMax,
    rewards
  };
}
