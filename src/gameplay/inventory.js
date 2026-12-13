import { ITEMS } from '../data/blocks.js';
import { RECIPES } from '../data/recipes.js';
import { BIOME_BADGE_IDS, MERCHANT_TRADES } from '../data/trainers.js';
import {
  CREATURES_BY_ID,
  createCreatureInstance,
  xpForLevel,
  computeStatsForLevel,
  getCreatureDisplayName
} from '../data/creatures.js';

/**
 * Gerencia Inventário, Hotbar (9 slots), Equipe Ativa (máx. 6), Depósito/Pasto,
 * Amuletos Equipáveis, Evoluções, Insígnias, Mercador, Missões e Animapedia.
 */
export class GameState {
  constructor() {
    this.reset('lobo_brasa');
  }

  reset(starterId = 'lobo_brasa') {
    this.starterId = starterId;
    this.items = {
      tool_pickaxe: 1,
      orb_common: 5,
      orb_gold: 2,
      potion_herb: 4,
      potion_super: 1,
      potion_ep: 1,
      antidote_elem: 1,
      block_grass: 8,
      block_stone: 10,
      block_wood: 6,
      block_planks: 8,
      block_torch: 4,
      block_campfire: 1,
      bp_bridge: 1,
      item_herbs: 2,
      item_coal: 1
    };

    this.hotbar = [
      'block_grass',
      'block_stone',
      'block_wood',
      'orb_gold',
      'potion_herb',
      'tool_pickaxe',
      'orb_common',
      'bp_bridge',
      'block_campfire'
    ];
    this.selectedSlot = 3;

    const starter = createCreatureInstance(starterId, 5, false, false);
    this.party = [starter];
    this.storage = [];

    this.animapedia = {};
    for (const id of Object.keys(CREATURES_BY_ID)) {
      this.animapedia[id] = id === starterId ? 'captured' : 'unknown';
    }
    this.shinyDex = {};

    this.battlesWon = 0;
    this.totalCaptured = 1;
    this.badges = [];
    this.defeatedTrainers = [];
    this.merchantGiftClaimed = false;
    this.towerBestWave = 0;
    this.towerCurrentWave = 1;
    this.towerCoins = 0;
    this.campBuff = null;
    this.questFlags = {
      craftedGoldOrb: false,
      equippedAmulet: false,
      evolvedAny: false,
      capturedShiny: false,
      defeatedBoss: false,
      defeatedSecretBoss: false,
      clearedTowerWave: false
    };
    this.completedQuests = [];
  }

  getSelectedItemId() {
    return this.hotbar[this.selectedSlot] || null;
  }

  getItemCount(itemId) {
    return this.items[itemId] || 0;
  }

  assignItemToHotbar(itemId, slotIdx = this.selectedSlot) {
    if (!itemId || !ITEMS[itemId]) return;
    const existing = this.hotbar.indexOf(itemId);
    if (existing !== -1) {
      const tmp = this.hotbar[slotIdx];
      this.hotbar[slotIdx] = itemId;
      this.hotbar[existing] = tmp;
    } else {
      this.hotbar[slotIdx] = itemId;
    }
    this.selectedSlot = slotIdx;
  }

  addItem(itemId, qty = 1) {
    if (!itemId || !ITEMS[itemId]) return;
    this.items[itemId] = (this.items[itemId] || 0) + qty;
    if (!this.hotbar.includes(itemId)) {
      const emptyIdx = this.hotbar.findIndex((id) => !id || (this.items[id] || 0) <= 0);
      if (emptyIdx !== -1) {
        this.hotbar[emptyIdx] = itemId;
      }
    }
  }

  consumeItem(itemId, qty = 1) {
    if ((this.items[itemId] || 0) < qty) return false;
    this.items[itemId] -= qty;
    if (this.items[itemId] < 0) this.items[itemId] = 0;
    return true;
  }

  canCraft(recipeId) {
    const recipe = RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return false;
    return recipe.ingredients.every((ing) => this.getItemCount(ing.itemId) >= ing.qty);
  }

  craft(recipeId) {
    const recipe = RECIPES.find((r) => r.id === recipeId);
    if (!recipe || !this.canCraft(recipeId)) return false;
    for (const ing of recipe.ingredients) {
      this.consumeItem(ing.itemId, ing.qty);
    }
    this.addItem(recipe.resultId, recipe.resultQty);
    if (recipe.resultId === 'orb_gold') {
      this.questFlags.craftedGoldOrb = true;
    }
    return recipe;
  }

  canTrade(tradeOrId) {
    const trade =
      typeof tradeOrId === 'string'
        ? MERCHANT_TRADES.find((t) => t.id === tradeOrId)
        : tradeOrId;
    if (!trade) return false;
    return trade.cost.every((c) => this.getItemCount(c.itemId) >= c.qty);
  }

  executeTrade(tradeId) {
    const trade = MERCHANT_TRADES.find((t) => t.id === tradeId);
    if (!trade || !this.canTrade(trade)) return null;
    for (const c of trade.cost) {
      this.consumeItem(c.itemId, c.qty);
    }
    this.addItem(trade.resultId, trade.resultQty);
    return trade;
  }

  claimMerchantGift() {
    if (this.merchantGiftClaimed) return false;
    this.merchantGiftClaimed = true;
    this.addItem('potion_ep', 1);
    this.addItem('antidote_elem', 1);
    this.addItem('orb_common', 2);
    return true;
  }

  markSeen(speciesId) {
    if (this.animapedia[speciesId] === 'unknown') {
      this.animapedia[speciesId] = 'seen';
    }
  }

  markCaptured(speciesId) {
    this.animapedia[speciesId] = 'captured';
  }

  addCreatureToTeamOrStorage(creature) {
    this.markCaptured(creature.speciesId);
    this.totalCaptured += 1;
    if (creature.shiny) {
      this.shinyDex[creature.speciesId] = true;
      this.questFlags.capturedShiny = true;
    }
    if (this.party.length < 6) {
      this.party.push(creature);
      return 'party';
    }
    this.storage.push(creature);
    return 'storage';
  }

  getFirstAliveIndex() {
    return this.party.findIndex((c) => c.hp > 0);
  }

  getAliveIndices() {
    const out = [];
    for (let i = 0; i < this.party.length; i++) {
      if (this.party[i].hp > 0) out.push(i);
    }
    return out;
  }

  healAllParty() {
    for (const c of this.party) {
      c.hp = c.maxHp;
      c.ep = c.maxEp;
    }
  }

  healCreatureWithPotion(partyIdx, itemId) {
    const c = this.party[partyIdx];
    const item = ITEMS[itemId];
    if (!c || !item || item.category !== 'heal') return 0;
    if (c.hp >= c.maxHp) return 0;
    if (!this.consumeItem(itemId, 1)) return 0;
    const before = c.hp;
    c.hp = Math.min(c.maxHp, c.hp + item.healAmount);
    return c.hp - before;
  }

  restoreEpWithPotion(partyIdx, itemId) {
    const c = this.party[partyIdx];
    const item = ITEMS[itemId];
    if (!c || !item || item.category !== 'ep_heal') return 0;
    if (c.ep >= c.maxEp) return 0;
    if (!this.consumeItem(itemId, 1)) return 0;
    const before = c.ep;
    c.ep = Math.min(c.maxEp, c.ep + item.epAmount);
    return c.ep - before;
  }

  recalcCreatureStats(c) {
    if (!c) return;
    const oldMax = c.maxHp || 100;
    const newStats = computeStatsForLevel(
      c.speciesId,
      c.level,
      Boolean(c.evolved),
      Boolean(c.shiny),
      c.amuletId || null
    );
    c.maxHp = newStats.maxHp;
    c.atk = newStats.atk;
    c.def = newStats.def;
    c.spd = newStats.spd;
    c.maxEp = newStats.maxEp;
    if (c.hp > 0) {
      const diff = Math.max(0, c.maxHp - oldMax);
      c.hp = Math.min(c.maxHp, c.hp + diff);
    } else {
      c.hp = 0;
    }
    c.ep = Math.min(c.maxEp, c.ep ?? c.maxEp);
  }

  equipAmulet(partyIdx, amuletId) {
    const c = this.party[partyIdx];
    const item = ITEMS[amuletId];
    if (!c || !item || item.category !== 'amulet') return false;
    if (!this.consumeItem(amuletId, 1)) return false;
    if (c.amuletId) {
      this.addItem(c.amuletId, 1);
    }
    c.amuletId = amuletId;
    this.questFlags.equippedAmulet = true;
    this.recalcCreatureStats(c);
    return true;
  }

  unequipAmulet(partyIdx) {
    const c = this.party[partyIdx];
    if (!c || !c.amuletId) return false;
    const prev = c.amuletId;
    c.amuletId = null;
    this.addItem(prev, 1);
    this.recalcCreatureStats(c);
    return true;
  }

  canEvolve(creature) {
    if (!creature || creature.evolved) return { can: false, reason: '' };
    const sp = CREATURES_BY_ID[creature.speciesId];
    if (!sp?.evolution) return { can: false, reason: '' };
    if (creature.level >= sp.evolution.minLevel) {
      return { can: true, mode: 'level', reason: `Pronto (Nv.${sp.evolution.minLevel}+)` };
    }
    if (this.getItemCount(sp.evolution.stoneItem) > 0) {
      return { can: true, mode: 'crystal', reason: 'Usar 1× Cristal Solar' };
    }
    return { can: false, reason: `Requer Nv.${sp.evolution.minLevel} ou 1 Cristal Solar` };
  }

  evolveCreature(partyIdx, allowCrystal = true) {
    const c = this.party[partyIdx];
    if (!c || c.evolved) return null;
    const sp = CREATURES_BY_ID[c.speciesId];
    if (!sp?.evolution) return null;

    if (c.level < sp.evolution.minLevel) {
      if (!allowCrystal || !this.consumeItem(sp.evolution.stoneItem, 1)) {
        return null;
      }
    }

    const oldName = getCreatureDisplayName(c);
    c.evolved = true;
    this.questFlags.evolvedAny = true;
    this.recalcCreatureStats(c);
    c.hp = Math.min(c.maxHp, c.hp + 12);
    c.ep = c.maxEp;
    return { oldName, newName: sp.evolution.name, creature: c };
  }

  grantXp(creature, amount) {
    creature.xp += amount;
    let leveledUp = 0;
    let evolvedTo = null;
    const sp = CREATURES_BY_ID[creature.speciesId];

    while (creature.xp >= creature.nextXp && creature.level < 50) {
      creature.xp -= creature.nextXp;
      creature.level += 1;
      creature.nextXp = xpForLevel(creature.level);
      if (!creature.evolved && sp?.evolution && creature.level >= sp.evolution.minLevel) {
        creature.evolved = true;
        evolvedTo = sp.evolution.name;
        this.questFlags.evolvedAny = true;
      }
      const oldMax = creature.maxHp;
      const newStats = computeStatsForLevel(
        creature.speciesId,
        creature.level,
        Boolean(creature.evolved),
        Boolean(creature.shiny),
        creature.amuletId || null
      );
      creature.maxHp = newStats.maxHp;
      creature.atk = newStats.atk;
      creature.def = newStats.def;
      creature.spd = newStats.spd;
      creature.maxEp = newStats.maxEp;
      creature.hp = Math.min(creature.maxHp, creature.hp + Math.max(4, newStats.maxHp - oldMax));
      creature.ep = creature.maxEp;
      leveledUp += 1;
    }
    return { leveledUp, evolvedTo };
  }

  useXpCandy(partyIdx, itemId) {
    const c = this.party[partyIdx];
    const item = ITEMS[itemId];
    if (!c || !item || item.category !== 'xp_candy') return null;
    if (!this.consumeItem(itemId, 1)) return null;
    const res = this.grantXp(c, item.xpAmount);
    return { ...res, xpAmount: item.xpAmount, name: getCreatureDisplayName(c) };
  }

  teachTmMove(partyIdx, tmId) {
    const c = this.party[partyIdx];
    const item = ITEMS[tmId];
    if (!c || !item || item.category !== 'tm' || !item.move) return null;
    const sp = CREATURES_BY_ID[c.speciesId];
    if (!sp || !item.compatibleElements.includes(sp.element)) return null;

    const currentMoves = Array.isArray(c.customMoves) && c.customMoves.length > 0
      ? c.customMoves.map((m) => ({ ...m }))
      : sp.moves.map((m) => ({ ...m }));

    if (currentMoves.some((m) => m.id === item.move.id)) {
      return { alreadyKnown: true, name: getCreatureDisplayName(c), moveName: item.move.name };
    }
    if (!this.consumeItem(tmId, 1)) return null;

    const replaceIdx = currentMoves.length >= 4 ? 3 : currentMoves.length;
    const replacedName = currentMoves[replaceIdx]?.name || null;
    currentMoves[replaceIdx] = { ...item.move };
    c.customMoves = currentMoves;
    return {
      learnedName: item.move.name,
      replacedName,
      name: getCreatureDisplayName(c)
    };
  }

  cookCampStew() {
    this.healAllParty();
    const usedHerbs = this.consumeItem('item_herbs', 1);
    if (usedHerbs) {
      this.campBuff = {
        label: 'Ensopado de Ervas (+25% XP em Batalha)',
        expiresAt: Date.now() + 5 * 60 * 1000
      };
    }
    return { usedHerbs, campBuff: this.campBuff };
  }

  grantBadge(badgeId) {
    if (!badgeId) return false;
    if (!Array.isArray(this.badges)) this.badges = [];
    if (this.badges.includes(badgeId)) return false;
    this.badges.push(badgeId);
    return true;
  }

  hasAllBiomeBadges() {
    return BIOME_BADGE_IDS.every((id) => (this.badges || []).includes(id));
  }

  setPartyLeader(index) {
    if (index <= 0 || index >= this.party.length) return;
    const [picked] = this.party.splice(index, 1);
    this.party.unshift(picked);
  }

  movePartyToStorage(partyIdx) {
    if (this.party.length <= 1) return false;
    if (partyIdx < 0 || partyIdx >= this.party.length) return false;
    const [removed] = this.party.splice(partyIdx, 1);
    this.storage.push(removed);
    return true;
  }

  swapPartyAndStorage(partyIdx, storageIdx) {
    if (partyIdx < 0 || partyIdx >= this.party.length) return;
    if (storageIdx < 0 || storageIdx >= this.storage.length) return;
    const tmp = this.party[partyIdx];
    this.party[partyIdx] = this.storage[storageIdx];
    this.storage[storageIdx] = tmp;
  }

  moveStorageToParty(storageIdx) {
    if (this.party.length >= 6) return false;
    if (storageIdx < 0 || storageIdx >= this.storage.length) return false;
    const [c] = this.storage.splice(storageIdx, 1);
    this.party.push(c);
    return true;
  }
}
