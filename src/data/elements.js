/**
 * Sistema Elemental de Guerreiro Animais — Beta 1.0
 * Para adicionar novos elementos após a Beta 1.0, basta incluí-los em ELEMENTS e TYPE_CHART.
 */

export const ELEMENTS = {
  fogo: {
    id: 'fogo',
    name: 'Fogo',
    color: '#f97316',
    darkColor: '#9a3412',
    bgTint: 'rgba(249, 115, 22, 0.22)',
    symbol: '🔥'
  },
  agua: {
    id: 'agua',
    name: 'Água',
    color: '#38bdf8',
    darkColor: '#075985',
    bgTint: 'rgba(56, 189, 248, 0.22)',
    symbol: '💧'
  },
  planta: {
    id: 'planta',
    name: 'Planta',
    color: '#4ade80',
    darkColor: '#166534',
    bgTint: 'rgba(74, 222, 128, 0.22)',
    symbol: '🌿'
  },
  terra: {
    id: 'terra',
    name: 'Terra',
    color: '#d97706',
    darkColor: '#78350f',
    bgTint: 'rgba(217, 119, 6, 0.22)',
    symbol: '🪨'
  },
  eletrico: {
    id: 'eletrico',
    name: 'Elétrico',
    color: '#facc15',
    darkColor: '#854d0e',
    bgTint: 'rgba(250, 204, 21, 0.22)',
    symbol: '⚡'
  },
  gelo: {
    id: 'gelo',
    name: 'Gelo',
    color: '#67e8f9',
    darkColor: '#155e75',
    bgTint: 'rgba(103, 232, 249, 0.22)',
    symbol: '❄️'
  },
  sombrio: {
    id: 'sombrio',
    name: 'Sombrio',
    color: '#c084fc',
    darkColor: '#581c87',
    bgTint: 'rgba(192, 132, 252, 0.22)',
    symbol: '🌙'
  },
  neutro: {
    id: 'neutro',
    name: 'Neutro',
    color: '#cbd5e1',
    darkColor: '#334155',
    bgTint: 'rgba(203, 213, 225, 0.18)',
    symbol: '✦'
  }
};

/**
 * Matriz de multiplicadores elementais (atacante -> defensor).
 * Super Efetivo = 1.5 | Pouco Efetivo = 0.65 | Neutro = 1.0
 */
export const TYPE_CHART = {
  fogo: {
    planta: 1.5,
    gelo: 1.5,
    agua: 0.65,
    terra: 0.65,
    fogo: 0.65
  },
  agua: {
    fogo: 1.5,
    terra: 1.5,
    planta: 0.65,
    eletrico: 0.65,
    agua: 0.65
  },
  planta: {
    agua: 1.5,
    terra: 1.5,
    fogo: 0.65,
    gelo: 0.65,
    planta: 0.65
  },
  terra: {
    fogo: 1.5,
    eletrico: 1.5,
    agua: 0.65,
    planta: 0.65,
    gelo: 0.65
  },
  eletrico: {
    agua: 1.5,
    terra: 0.65,
    planta: 0.65,
    eletrico: 0.65
  },
  gelo: {
    planta: 1.5,
    terra: 1.5,
    fogo: 0.65,
    gelo: 0.65
  },
  sombrio: {
    planta: 1.5,
    eletrico: 1.5,
    sombrio: 1.5,
    fogo: 0.65
  },
  neutro: {}
};

export function getTypeMultiplier(attackType, defenderType) {
  const row = TYPE_CHART[attackType];
  if (!row) return 1.0;
  return row[defenderType] ?? 1.0;
}

export function getEffectivenessLabel(mult) {
  if (mult > 1.05) return { text: 'Super Efetivo!', tag: 'super', mult };
  if (mult < 0.95) return { text: 'Pouco Efetivo...', tag: 'resist', mult };
  return { text: '', tag: 'neutral', mult: 1.0 };
}
