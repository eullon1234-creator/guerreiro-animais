/**
 * Receitas de Crafting Básico — Beta 1.0
 */

export const RECIPES = [
  {
    id: 'craft_orb_common',
    resultId: 'orb_common',
    resultQty: 1,
    ingredients: [
      { itemId: 'block_stone', qty: 2 },
      { itemId: 'block_wood', qty: 1 }
    ],
    summary: 'Captura Guerreiros Animais selvagens em batalha.'
  },
  {
    id: 'craft_orb_gold',
    resultId: 'orb_gold',
    resultQty: 1,
    ingredients: [
      { itemId: 'block_stone', qty: 2 },
      { itemId: 'item_crystal', qty: 1 }
    ],
    summary: 'Chance 1.85x maior de capturar criaturas raras.'
  },
  {
    id: 'craft_potion_herb',
    resultId: 'potion_herb',
    resultQty: 1,
    ingredients: [
      { itemId: 'item_herbs', qty: 2 }
    ],
    summary: 'Restaura 45 HP durante ou fora da batalha.'
  },
  {
    id: 'craft_potion_super',
    resultId: 'potion_super',
    resultQty: 1,
    ingredients: [
      { itemId: 'item_herbs', qty: 3 },
      { itemId: 'item_crystal', qty: 1 }
    ],
    summary: 'Restaura 100 HP de um Guerreiro Animal.'
  },
  {
    id: 'craft_campfire',
    resultId: 'block_campfire',
    resultQty: 1,
    ingredients: [
      { itemId: 'block_stone', qty: 3 },
      { itemId: 'block_wood', qty: 2 },
      { itemId: 'item_coal', qty: 1 }
    ],
    summary: 'Altar posicionável: interaja [F] ou clique direito para curar toda a equipe.'
  },
  {
    id: 'craft_torch',
    resultId: 'block_torch',
    resultQty: 2,
    ingredients: [
      { itemId: 'block_wood', qty: 1 },
      { itemId: 'item_coal', qty: 1 }
    ],
    summary: 'Ilumina seu acampamento durante a noite.'
  },
  {
    id: 'craft_planks',
    resultId: 'block_planks',
    resultQty: 4,
    ingredients: [
      { itemId: 'block_wood', qty: 1 }
    ],
    summary: 'Blocos refinados para construir cabanas e pontes.'
  },
  {
    id: 'craft_fence',
    resultId: 'block_fence',
    resultQty: 4,
    ingredients: [
      { itemId: 'block_wood', qty: 2 }
    ],
    summary: 'Delimite um pasto seguro no seu acampamento.'
  },
  {
    id: 'craft_orb_supreme',
    resultId: 'orb_supreme',
    resultQty: 1,
    ingredients: [
      { itemId: 'orb_gold', qty: 1 },
      { itemId: 'item_crystal', qty: 2 },
      { itemId: 'block_obsidian', qty: 2 }
    ],
    summary: 'Orbe suprema (2.75x) para capturar Luminosos e Boss!'
  },
  {
    id: 'craft_potion_ep',
    resultId: 'potion_ep',
    resultQty: 2,
    ingredients: [
      { itemId: 'item_herbs', qty: 1 },
      { itemId: 'item_crystal', qty: 1 }
    ],
    summary: 'Restaura +60 de Energia (EP) para golpes especiais.'
  },
  {
    id: 'craft_antidote',
    resultId: 'antidote_elem',
    resultQty: 2,
    ingredients: [
      { itemId: 'item_herbs', qty: 2 },
      { itemId: 'item_coal', qty: 1 }
    ],
    summary: 'Cura qualquer condição negativa e restaura +20 HP.'
  },
  {
    id: 'craft_pickaxe_crystal',
    resultId: 'tool_pickaxe_crystal',
    resultQty: 1,
    ingredients: [
      { itemId: 'block_stone', qty: 3 },
      { itemId: 'block_wood', qty: 2 },
      { itemId: 'item_crystal', qty: 2 }
    ],
    summary: 'Mineração turbo com +1 recurso bônus em minérios, pedra e madeira!'
  },
  {
    id: 'craft_amulet_solar',
    resultId: 'amulet_solar',
    resultQty: 1,
    ingredients: [
      { itemId: 'item_crystal', qty: 2 },
      { itemId: 'item_coal', qty: 2 }
    ],
    summary: 'Amuleto equipável na equipe: +18% de Ataque.'
  },
  {
    id: 'craft_amulet_obsidian',
    resultId: 'amulet_obsidian',
    resultQty: 1,
    ingredients: [
      { itemId: 'block_obsidian', qty: 3 },
      { itemId: 'item_crystal', qty: 1 }
    ],
    summary: 'Amuleto equipável na equipe: +22% Defesa e +10% HP.'
  },
  {
    id: 'craft_amulet_feather',
    resultId: 'amulet_feather',
    resultQty: 1,
    ingredients: [
      { itemId: 'item_crystal', qty: 1 },
      { itemId: 'item_herbs', qty: 2 },
      { itemId: 'block_wood', qty: 2 }
    ],
    summary: 'Amuleto equipável na equipe: +25% de Velocidade.'
  },
  {
    id: 'craft_bp_camp',
    resultId: 'bp_camp',
    resultQty: 1,
    ingredients: [
      { itemId: 'block_wood', qty: 2 },
      { itemId: 'block_stone', qty: 3 },
      { itemId: 'item_coal', qty: 1 }
    ],
    summary: 'Construção rápida: monta mini-acampamento completo com fogueira!'
  },
  {
    id: 'craft_bp_bridge',
    resultId: 'bp_bridge',
    resultQty: 1,
    ingredients: [
      { itemId: 'block_planks', qty: 4 }
    ],
    summary: 'Construção rápida: estende 5 blocos de ponte à sua frente com 1 toque.'
  },
  {
    id: 'craft_bp_tower',
    resultId: 'bp_tower',
    resultQty: 1,
    ingredients: [
      { itemId: 'block_planks', qty: 6 },
      { itemId: 'block_stone', qty: 4 }
    ],
    summary: 'Construção rápida: ergue plataforma elevada com escada e tocha.'
  }
];
