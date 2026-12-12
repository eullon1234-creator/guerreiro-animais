/**
 * Sistema de Missões / Objetivos — Guerreiro Animais Beta 3.0 (8 Missões Progressivas)
 */

export const BETA_QUESTS = [
  {
    id: 'q_capture_2',
    title: 'Primeiro Recruta',
    description: 'Capture seu 2º Guerreiro Animal selvagem usando um Orbe-Totem.',
    rewardText: '+2 Orbe-Totem Comum',
    reward: { itemId: 'orb_common', qty: 2 },
    progress: (gs) => ({ current: Math.min(2, gs.totalCaptured || 1), target: 2 }),
    isComplete: (gs) => (gs.totalCaptured || 1) >= 2
  },
  {
    id: 'q_craft_gold',
    title: 'Artesão de Orbes',
    description: 'Fabrique 1 Orbe-Totem Dourado na Mochila/Crafting [E].',
    rewardText: '+2 Super Poção Solar',
    reward: { itemId: 'potion_super', qty: 2 },
    progress: (gs) => ({ current: gs.questFlags?.craftedGoldOrb ? 1 : 0, target: 1 }),
    isComplete: (gs) => Boolean(gs.questFlags?.craftedGoldOrb)
  },
  {
    id: 'q_equip_amulet',
    title: 'Forja de Amuletos',
    description: 'Fabrique ou troque um Amuleto e equipe em um Guerreiro na aba Equipe [T].',
    rewardText: '+2 Poção de Energia',
    reward: { itemId: 'potion_ep', qty: 2 },
    progress: (gs) => ({ current: gs.questFlags?.equippedAmulet ? 1 : 0, target: 1 }),
    isComplete: (gs) => Boolean(gs.questFlags?.equippedAmulet)
  },
  {
    id: 'q_trainer_1',
    title: 'Primeira Insígnia',
    description: 'Derrote qualquer Guardião de Bioma (Guardiã Flora na Floresta, Boreas ou Vulcan).',
    rewardText: '+2 Antídoto Elemental',
    reward: { itemId: 'antidote_elem', qty: 2 },
    progress: (gs) => {
      const count = (gs.badges || []).filter((b) => b !== 'badge_champion').length;
      return { current: Math.min(1, count), target: 1 };
    },
    isComplete: (gs) => (gs.badges || []).some((b) => b !== 'badge_champion')
  },
  {
    id: 'q_evolve_1',
    title: 'Despertar Evolutivo',
    description: 'Evolua qualquer Guerreiro Animal na aba Equipe [T] ou subindo de nível.',
    rewardText: '+1 Amuleto Solar',
    reward: { itemId: 'amulet_solar', qty: 1 },
    progress: (gs) => {
      const hasEvolved =
        Boolean(gs.questFlags?.evolvedAny) ||
        (gs.party || []).some((c) => c.evolved) ||
        (gs.storage || []).some((c) => c.evolved);
      return { current: hasEvolved ? 1 : 0, target: 1 };
    },
    isComplete: (gs) =>
      Boolean(gs.questFlags?.evolvedAny) ||
      (gs.party || []).some((c) => c.evolved) ||
      (gs.storage || []).some((c) => c.evolved)
  },
  {
    id: 'q_boss_lion',
    title: 'Desafio das Ruínas',
    description: 'Derrote ou capture o Mini-Chefe Leão-Solar nas Ruínas Vulcânicas (NE).',
    rewardText: '+2 Orbe-Totem Dourado',
    reward: { itemId: 'orb_gold', qty: 2 },
    progress: (gs) => ({ current: gs.questFlags?.defeatedBoss ? 1 : 0, target: 1 }),
    isComplete: (gs) => Boolean(gs.questFlags?.defeatedBoss)
  },
  {
    id: 'q_badges_3',
    title: 'Tríade dos Guardiões',
    description: 'Conquiste as 3 Insígnias dos Guardiões (Floresta, Lago Gelado e Montanha).',
    rewardText: '+1 Orbe-Totem Suprema',
    reward: { itemId: 'orb_supreme', qty: 1 },
    progress: (gs) => {
      const count = (gs.badges || []).filter((b) => b !== 'badge_champion').length;
      return { current: Math.min(3, count), target: 3 };
    },
    isComplete: (gs) => (gs.badges || []).filter((b) => b !== 'badge_champion').length >= 3
  },
  {
    id: 'q_secret_boss',
    title: 'Selo do Campeão Eclipse',
    description: 'Desafie e vença o Boss Secreto Campeão Solarius nas Ruínas Vulcânicas!',
    rewardText: '+1 Pena Elétrica & Coroa Eclipse',
    reward: { itemId: 'amulet_feather', qty: 1 },
    progress: (gs) => ({ current: gs.questFlags?.defeatedSecretBoss ? 1 : 0, target: 1 }),
    isComplete: (gs) => Boolean(gs.questFlags?.defeatedSecretBoss)
  },
  {
    id: 'q_tower_1',
    title: 'Campeão da Torre',
    description: 'Inicie e vença a Onda 1 da Torre dos Guerreiros na aba Missões & Loja [J].',
    rewardText: '+1 Kit Acampamento',
    reward: { itemId: 'bp_camp', qty: 1 },
    progress: (gs) => ({ current: gs.questFlags?.clearedTowerWave ? 1 : 0, target: 1 }),
    isComplete: (gs) => Boolean(gs.questFlags?.clearedTowerWave)
  }
];

export function evaluateQuests(gameState) {
  if (!Array.isArray(gameState.completedQuests)) gameState.completedQuests = [];
  const newlyCompleted = [];

  for (const q of BETA_QUESTS) {
    if (gameState.completedQuests.includes(q.id)) continue;
    if (q.isComplete(gameState)) {
      gameState.completedQuests.push(q.id);
      if (q.reward) {
        gameState.addItem(q.reward.itemId, q.reward.qty);
      }
      newlyCompleted.push(q);
    }
  }
  return newlyCompleted;
}

export function getActiveQuest(gameState) {
  const completed = gameState.completedQuests || [];
  for (const q of BETA_QUESTS) {
    if (!completed.includes(q.id)) {
      return { quest: q, prog: q.progress(gameState), allDone: false };
    }
  }
  return {
    quest: {
      id: 'all_done',
      title: 'Mestre dos Guerreiros!',
      description: 'Todas as missões da Beta concluídas! Complete a Animapedia (10/10).',
      rewardText: 'Campeão'
    },
    prog: {
      current: Object.values(gameState.animapedia || {}).filter((s) => s === 'captured').length,
      target: 10
    },
    allDone: true
  };
}
