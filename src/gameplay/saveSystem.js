/**
 * Sistema de Salvamento Automático em localStorage + Exportação/Importação PC ↔ Celular — Beta 4.0
 */

const SAVE_KEY = 'guerreiro_animais_beta1_save';

export function hasSavedGame() {
  try {
    return Boolean(localStorage.getItem(SAVE_KEY));
  } catch {
    return false;
  }
}

export function buildSavePayload({ gameState, player, world, sky }) {
  return {
    version: 1,
    savedAt: Date.now(),
    starterId: gameState.starterId,
    items: gameState.items,
    hotbar: gameState.hotbar,
    selectedSlot: gameState.selectedSlot,
    party: gameState.party,
    storage: gameState.storage,
    animapedia: gameState.animapedia,
    battlesWon: gameState.battlesWon,
    totalCaptured: gameState.totalCaptured,
    questFlags: gameState.questFlags,
    completedQuests: gameState.completedQuests,
    badges: gameState.badges || [],
    defeatedTrainers: gameState.defeatedTrainers || [],
    shinyDex: gameState.shinyDex || {},
    merchantGiftClaimed: Boolean(gameState.merchantGiftClaimed),
    towerBestWave: gameState.towerBestWave || 0,
    towerCurrentWave: gameState.towerCurrentWave || 1,
    towerCoins: gameState.towerCoins || 0,
    campBuff: gameState.campBuff || null,
    playerPos: { x: player.pos.x, y: player.pos.y, z: player.pos.z, yaw: player.yaw },
    timeOfDay: sky.timeOfDay,
    worldMods: world.exportModifications()
  };
}

export function saveGame(stateBundle) {
  try {
    const payload = buildSavePayload(stateBundle);
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || data.version !== 1) return null;
    return data;
  } catch {
    return null;
  }
}

export function exportSaveCode(stateBundle) {
  const payload = buildSavePayload(stateBundle);
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return 'GA4:' + btoa(bin);
}

export function importSaveCode(code) {
  try {
    if (typeof code !== 'string') return null;
    const trimmed = code.trim();
    if (!trimmed.startsWith('GA4:')) return null;
    const bin = atob(trimmed.slice(4));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const data = JSON.parse(json);
    if (!data || data.version !== 1 || !Array.isArray(data.party) || data.party.length === 0) {
      return null;
    }
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    return data;
  } catch {
    return null;
  }
}

export function clearSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // ignore
  }
}
