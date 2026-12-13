import * as THREE from 'three';
import './style.css';
import { createVoxelAtlasTexture } from './graphics/textureAtlas.js';
import { ParticleSystem } from './graphics/particles.js';
import { DropManager } from './graphics/drops.js';
import { VoxelWorld, STARTER_PEDESTALS, WORLD_LANDMARKS, WAYPOINTS } from './world/worldGen.js';
import { WorldMesher } from './world/chunkMesher.js';
import { SkySystem } from './world/skySystem.js';
import { WeatherSystem, WEATHER_BY_BIOME } from './world/weatherSystem.js';
import { FoliageSystem } from './world/foliage.js';
import { RaidDenManager } from './world/raidDenManager.js';
import { createCreatureMesh, animateCreature } from './creatures/creatureModels.js';
import { WildManager } from './creatures/wildManager.js';
import { TrainerManager } from './creatures/trainerManager.js';
import { CompanionFollower } from './creatures/companionFollower.js';
import { GameState } from './gameplay/inventory.js';
import { PlayerController } from './gameplay/playerController.js';
import { BattleSystem } from './gameplay/battleSystem.js';
import { evaluateQuests } from './gameplay/quests.js';
import { generateTowerWaveEncounter } from './data/trainers.js';
import {
  hasSavedGame,
  saveGame,
  loadGame,
  exportSaveCode,
  importSaveCode
} from './gameplay/saveSystem.js';
import { loadSettings, saveSettings, isMobileViewport } from './gameplay/settings.js';
import { TitleScreenUI } from './ui/titleScreen.js';
import { ExploreHUD } from './ui/hud.js';
import { TouchControlsUI } from './ui/touchControls.js';
import { BattleUI } from './ui/battleUI.js';
import { ModalManager } from './ui/modals.js';
import { soundEngine } from './audio/soundEngine.js';
import { ITEMS } from './data/blocks.js';

/**
 * Guerreiro Animais — Beta 4.0 Mobile Edition
 * PWA instalável, presets gráficos, controles touch com Auto-Jump e joystick flutuante,
 * Montaria com habilidades elementais, Torre dos Guerreiros, Blueprints e Save portátil.
 */

if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

let activeSettings = loadSettings();

const canvas = document.getElementById('game-canvas');
const labelsLayer = document.getElementById('world-labels-layer');
const titleContainer = document.getElementById('title-screen');
const hudContainer = document.getElementById('explore-hud');
const touchContainer = document.getElementById('touch-controls');
const battleContainer = document.getElementById('battle-hud');
const modalContainer = document.getElementById('modal-layer');
const toastLayer = document.getElementById('toast-layer');
const fpsCounterEl = document.getElementById('fps-counter');
const rotateOverlayEl = document.getElementById('rotate-overlay');
const continuePortraitBtn = document.getElementById('btn-continue-portrait');

let portraitDismissed = false;
function checkOrientationOverlay() {
  if (!rotateOverlayEl) return;
  const isPortrait = window.innerHeight > window.innerWidth;
  const narrowPhone = window.innerWidth <= 680;
  if (isPortrait && narrowPhone && !portraitDismissed) {
    rotateOverlayEl.classList.remove('hidden');
  } else {
    rotateOverlayEl.classList.add('hidden');
  }
}
continuePortraitBtn?.addEventListener('click', () => {
  portraitDismissed = true;
  rotateOverlayEl?.classList.add('hidden');
});

function showToast(text) {
  const el = document.createElement('div');
  el.className = 'toast-msg';
  el.textContent = text;
  toastLayer.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 3200);
}

// 1. Setup Three.js
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(64, window.innerWidth / window.innerHeight, 0.1, 210);

// 2. Mundo, Texturas, Folhagem, Céu, Clima, Partículas, Drops, Criaturas e NPCs
const atlasTexture = createVoxelAtlasTexture();
const world = new VoxelWorld();
const savedData = loadGame();
if (savedData?.worldMods) {
  world.applyModifications(savedData.worldMods);
}

const mesher = new WorldMesher(scene, world, atlasTexture);
const foliage = new FoliageSystem(scene, world);
const sky = new SkySystem(scene);
if (typeof savedData?.timeOfDay === 'number') {
  sky.timeOfDay = savedData.timeOfDay;
}
const weather = new WeatherSystem(scene);

const particles = new ParticleSystem(scene);
const wildManager = new WildManager(scene, world, labelsLayer);
const trainerManager = new TrainerManager(scene, world, labelsLayer);
const raidDenManager = new RaidDenManager(scene, world, labelsLayer);
const gameState = new GameState();
const companion = new CompanionFollower(scene, world, gameState);

const drops = new DropManager(scene, world, gameState, (itemId) => {
  exploreHUD.refreshPartyAndHotbar();
  const it = ITEMS[itemId];
  if (it) showToast(`+1 ${it.name}`);
  triggerSave();
});

// 3. Modelos de vitrine nos 3 Pedestais para a Tela Inicial
let selectedStarterId = 'lobo_brasa';
const titlePedestalGroup = new THREE.Group();
scene.add(titlePedestalGroup);
const pedestalRigs = [];

for (const ped of STARTER_PEDESTALS) {
  const rig = createCreatureMesh(ped.speciesId, 1.05, false, false);
  rig.root.position.set(ped.x + 0.5, ped.y, ped.z + 0.5);
  rig.root.rotation.y = 0;
  titlePedestalGroup.add(rig.root);
  pedestalRigs.push({ speciesId: ped.speciesId, rig });
}

// 4. Modais, HUD, Touch e Batalha
let mode = 'title';

function applyGraphicsQuality(settings) {
  const gfx = settings.graphics || 'medium';
  const dpr = window.devicePixelRatio || 1;
  const maxDpr = gfx === 'low' ? 1.0 : gfx === 'medium' ? (isMobileViewport() ? 1.35 : 1.5) : 2.0;
  renderer.setPixelRatio(Math.min(dpr, maxDpr));
  renderer.shadowMap.enabled = gfx !== 'low';
  sky.setShadowQuality(gfx);
  weather.setQuality(gfx);
  camera.far = gfx === 'low' ? 135 : gfx === 'medium' ? 175 : 210;
  camera.updateProjectionMatrix();

  if (fpsCounterEl) {
    fpsCounterEl.classList.toggle('hidden', !settings.showFps);
  }
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  applyGraphicsQuality(activeSettings);
  checkOrientationOverlay();
});

function checkQuests() {
  const done = evaluateQuests(gameState);
  if (done.length > 0) {
    soundEngine.playQuestComplete();
    for (const q of done) {
      showToast(`Missão Concluída: ${q.title}! (${q.rewardText})`);
    }
    exploreHUD.refreshPartyAndHotbar();
  }
}

function openModalTab(tab) {
  if (mode !== 'explore') return;
  soundEngine.playClick();
  player.setEnabled(false);
  touchControls.setModeVisible(false);
  modals.open(tab);
}

const battleUI = new BattleUI(battleContainer, gameState);

const player = new PlayerController({
  scene,
  camera,
  canvas,
  world,
  mesher,
  particles,
  foliage,
  drops,
  gameState,
  settings: activeSettings,
  onAction: (type, payload) => {
    if (type === 'hotbarChanged') {
      exploreHUD.refreshPartyAndHotbar();
    } else if (type === 'itemCollected') {
      exploreHUD.refreshPartyAndHotbar();
      const it = ITEMS[payload];
      if (it) showToast(`+1 ${it.name}`);
      triggerSave();
    } else if (type === 'blockPlaced') {
      exploreHUD.refreshPartyAndHotbar();
      triggerSave();
    } else if (type === 'blueprintPlaced') {
      exploreHUD.refreshPartyAndHotbar();
      player.buildHandItem(gameState.getSelectedItemId());
      showToast(`🏗️ Estrutura construída: ${payload}!`);
      triggerSave();
    } else if (type === 'potionUsed') {
      exploreHUD.refreshPartyAndHotbar();
      showToast(`Restaurou +${payload.healed}!`);
      triggerSave();
    } else if (type === 'healCampfire') {
      healAtCampfire();
    } else if (type === 'openModal') {
      openModalTab(payload);
    } else if (type === 'restBed') {
      restAtBed();
    } else if (type === 'whistle') {
      soundEngine.playWhistle();
      particles.emitWhistleRing(payload || player.pos);
    } else if (type === 'toast') {
      showToast(payload);
    }
  }
});

function handleWhistle() {
  if (mode !== 'explore' || modals.isOpen()) return;
  player.triggerWhistle();
  const reacted = wildManager.triggerWhistle(player.pos, 18);
  showToast(
    reacted > 0
      ? `🎵 Assobio! ${reacted} criatura(s) próxima(s) reagiram!`
      : '🎵 Assobio! Nenhuma criatura selvagem por perto.'
  );
}

function handleToggleCrouch() {
  if (mode !== 'explore' || modals.isOpen()) return;
  const stealth = player.toggleCrouch();
  touchControls.setCrouchState(stealth);
  showToast(stealth ? '🥷 Modo Furtivo ativado' : 'Modo Furtivo desativado');
}

function handleToggleMount() {
  if (mode !== 'explore' || modals.isOpen()) return;
  const res = player.toggleMount();
  touchControls.setMountedState(player.mounted);
  touchControls.setCrouchState(player.isStealth());
  if (res.mounted) {
    showToast(`🐎 Montou em ${res.name} (${res.bonus.label})!`);
  } else if (res.reason) {
    showToast(res.reason);
  } else {
    companion.syncWithLeader(player.pos, player.avatarYaw, true);
    showToast('Desmontou do companheiro.');
  }
}

const touchControls = new TouchControlsUI(touchContainer, {
  player,
  onInteract: () => triggerContextAction(),
  onPrimary: () => player.handlePrimaryAction(),
  onSecondary: () => player.handleSecondaryAction(),
  onMiningHold: (active) => player.setMiningHold(active),
  onToggleMount: () => handleToggleMount(),
  onWhistle: () => handleWhistle(),
  onToggleCrouch: () => handleToggleCrouch()
});

const battleSystem = new BattleSystem({
  scene,
  camera,
  world,
  particles,
  gameState,
  battleUI,
  onWeatherChange: (weatherKey) => {
    const map = {
      sunny: WEATHER_BY_BIOME.plains,
      rain: WEATHER_BY_BIOME.forest,
      snow: WEATHER_BY_BIOME.river_ice,
      storm: WEATHER_BY_BIOME.mountain
    };
    return map[weatherKey] || null;
  },
  onBattleEnd: (result) => {
    if (result.raidDenId && (result.outcome === 'victory' || result.outcome === 'captured')) {
      raidDenManager.markDenCleared(result.raidDenId);
    }
    if (result.trainerEntity?.rig?.root) {
      result.trainerEntity.rig.root.visible = true;
    }
    if (result.wildEntity) {
      if (result.outcome === 'victory' || result.outcome === 'captured') {
        wildManager.markDefeated(result.wildEntity);
      } else {
        result.wildEntity.rig.root.visible = true;
        wildManager.setFleeGrace(result.wildEntity, 2.8);
      }
    } else {
      wildManager.setFleeGrace(null, 2.0);
    }
    if (result.outcome === 'defeat') {
      const camp = WAYPOINTS[0];
      player.teleport(camp.x, camp.z, camp.yaw);
      showToast('Equipe restaurada no Acampamento Inicial!');
    }
    mode = 'explore';
    soundEngine.setMusicMode('explore');
    player.setEnabled(true);
    touchControls.setModeVisible(true);
    touchControls.setMountedState(player.mounted);
    companion.syncWithLeader(player.pos, player.yaw, true);
    wildManager.syncCampPasture(gameState.storage);
    trainerManager.refreshLabels(gameState);
    checkQuests();
    exploreHUD.show();
    exploreHUD.refreshPartyAndHotbar();
    triggerSave();
  }
});

function applyImportedSaveData(data) {
  gameState.starterId = data.starterId || 'lobo_brasa';
  gameState.items = { ...gameState.items, ...(data.items || {}) };
  gameState.hotbar = data.hotbar || gameState.hotbar;
  gameState.selectedSlot = data.selectedSlot ?? 3;
  gameState.party = data.party?.length ? normalizeCreaturesList(data.party) : gameState.party;
  gameState.storage = normalizeCreaturesList(data.storage || []);
  gameState.animapedia = data.animapedia || gameState.animapedia;
  gameState.shinyDex = data.shinyDex || {};
  gameState.battlesWon = data.battlesWon || 0;
  gameState.totalCaptured = data.totalCaptured || 1;
  gameState.badges = Array.isArray(data.badges) ? data.badges : [];
  gameState.defeatedTrainers = Array.isArray(data.defeatedTrainers) ? data.defeatedTrainers : [];
  gameState.merchantGiftClaimed = Boolean(data.merchantGiftClaimed);
  gameState.towerBestWave = data.towerBestWave || 0;
  gameState.towerCurrentWave = data.towerCurrentWave || 1;
  gameState.towerCoins = data.towerCoins || 0;
  gameState.campBuff = data.campBuff && data.campBuff.expiresAt > Date.now() ? data.campBuff : null;
  gameState.questFlags = {
    craftedGoldOrb: false,
    equippedAmulet: false,
    evolvedAny: false,
    capturedShiny: false,
    defeatedBoss: false,
    defeatedSecretBoss: false,
    clearedTowerWave: false,
    ...(data.questFlags || {})
  };
  gameState.completedQuests = data.completedQuests || [];
  if (data.worldMods) {
    world.generateBaseWorld();
    world.applyModifications(data.worldMods);
    mesher.rebuildAll();
  }
  if (data.playerPos) {
    player.pos.set(data.playerPos.x, data.playerPos.y, data.playerPos.z);
    player.vel.set(0, 0, 0);
    player.yaw = data.playerPos.yaw ?? 0;
    player.resolveVerticalOverlap();
  }
  if (typeof data.timeOfDay === 'number') {
    sky.timeOfDay = data.timeOfDay;
  }
}

const modals = new ModalManager(modalContainer, {
  gameState,
  settings: activeSettings,
  onClose: () => {
    if (mode === 'explore') {
      player.setEnabled(true);
      touchControls.setModeVisible(true);
    }
  },
  onCrafted: (recipe) => {
    const it = ITEMS[recipe.resultId];
    showToast(`Fabricou ${it.name}${recipe.resultQty > 1 ? ` x${recipe.resultQty}` : ''}!`);
    checkQuests();
    exploreHUD.refreshPartyAndHotbar();
    player.buildHandItem(gameState.getSelectedItemId());
    triggerSave();
  },
  onHotbarEquip: (itemId) => {
    const it = ITEMS[itemId];
    if (it) showToast(`Equipado na Hotbar: ${it.name}`);
    player.buildHandItem(gameState.getSelectedItemId());
    exploreHUD.refreshPartyAndHotbar();
    triggerSave();
  },
  onTeleport: (wp) => {
    player.teleport(wp.x, wp.z, wp.yaw);
    companion.syncWithLeader(player.pos, player.yaw, true);
    showToast(`Viajou para: ${wp.name}`);
    player.setEnabled(true);
    touchControls.setModeVisible(true);
    triggerSave();
  },
  onPartyUpdated: () => {
    companion.syncWithLeader(player.pos, player.yaw, false);
    wildManager.syncCampPasture(gameState.storage);
    exploreHUD.refreshPartyAndHotbar();
    triggerSave();
  },
  onEvolve: (res) => {
    companion.syncWithLeader(player.pos, player.yaw, false);
    particles.emitLevelUp(player.pos);
    showToast(`✨ ${res.oldName} evoluiu para ${res.newName}!`);
    exploreHUD.refreshPartyAndHotbar();
    triggerSave();
  },
  onQuestProgress: () => {
    checkQuests();
    trainerManager.refreshLabels(gameState);
    exploreHUD.refreshPartyAndHotbar();
    triggerSave();
  },
  onShowToast: (msg) => showToast(msg),
  onStartTowerWave: (waveNum) => {
    const biome = world.getBiomeAt(player.pos.x, player.pos.z);
    const activeWeather = weather.getWeatherForBiome(biome.id);
    const enc = generateTowerWaveEncounter(waveNum, player.pos);
    player.dismount(true);
    touchControls.setMountedState(false);
    player.setEnabled(false);
    touchControls.setModeVisible(false);
    exploreHUD.hide();
    mode = 'battle';
    soundEngine.setMusicMode(enc.def.isSecretBoss ? 'boss' : 'battle');
    battleSystem.startBattle(enc, { weather: activeWeather });
  },
  onSettingsChanged: (newSettings) => {
    activeSettings = saveSettings(newSettings);
    modals.updateSettingsRef(activeSettings);
    player.updateSettings(activeSettings);
    soundEngine.setVolume(activeSettings.soundVolume);
    soundEngine.setMusicEnabled(activeSettings.musicEnabled);
    applyGraphicsQuality(activeSettings);
  },
  onExportSave: () => exportSaveCode({ gameState, player, world, sky }),
  onImportSave: (code) => {
    const imported = importSaveCode(code);
    if (!imported) return false;
    player.dismount(true);
    applyImportedSaveData(imported);
    companion.syncWithLeader(player.pos, player.yaw, true);
    wildManager.syncCampPasture(gameState.storage);
    trainerManager.refreshLabels(gameState);
    exploreHUD.refreshPartyAndHotbar();
    showToast('Save importado com sucesso! Bem-vindo de volta!');
    return true;
  },
  onToggleTouch: () => {
    const on = touchControls.toggle();
    showToast(on ? 'Controles Touch: Ativados' : 'Controles Touch: Ocultos');
  }
});

const exploreHUD = new ExploreHUD(hudContainer, {
  gameState,
  world,
  onSlotSelect: (idx) => {
    soundEngine.playClick();
    gameState.selectedSlot = idx;
    player.buildHandItem(gameState.getSelectedItemId());
    exploreHUD.refreshPartyAndHotbar();
  },
  onOpenModal: (tab) => openModalTab(tab),
  onChallengeNearest: () => triggerContextAction(),
  onToggleCamera: () => {
    soundEngine.playClick();
    const tp = player.toggleThirdPerson();
    showToast(tp ? 'Câmera: 3ª Pessoa' : 'Câmera: 1ª Pessoa');
  },
  onToggleDayNight: () => {
    soundEngine.playClick();
    sky.toggleDayNight();
    showToast(`Horário alterado para: ${sky.getPhaseLabel()}`);
  },
  onToggleMute: () => {
    const muted = soundEngine.toggleMute();
    showToast(muted ? 'Som: Desligado' : 'Som: Ligado');
  },
  onToggleTouch: () => {
    soundEngine.playClick();
    const on = touchControls.toggle();
    showToast(on ? 'Controles Touch: Ativados' : 'Controles Touch: Ocultos');
  },
  onToggleMount: () => handleToggleMount()
});

// Aplicar configurações iniciais de gráfico e som
applyGraphicsQuality(activeSettings);
soundEngine.setVolume(activeSettings.soundVolume);
soundEngine.setMusicEnabled(activeSettings.musicEnabled);
checkOrientationOverlay();

function healAtCampfire() {
  const { usedHerbs } = gameState.cookCampStew();
  soundEngine.playHeal();
  particles.emitLevelUp(player.pos);
  exploreHUD.refreshPartyAndHotbar();
  showToast(
    usedHerbs
      ? '🍲 Acampamento: Equipe 100% curada + Ensopado de Ervas (+25% XP por 5min)!'
      : 'Fogueira: Toda a sua equipe recuperou 100% de HP e Energia!'
  );
  triggerSave();
}

function restAtBed() {
  gameState.healAllParty();
  soundEngine.playHeal();
  sky.setPreset(sky.isNight() ? 'day' : 'night');
  exploreHUD.refreshPartyAndHotbar();
  showToast(`Descansou na Cama! Equipe curada (${sky.getPhaseLabel()})`);
  triggerSave();
}

function getNearbyFurnitureAction() {
  const distCamp = Math.hypot(
    player.pos.x - WORLD_LANDMARKS.campfire.x,
    player.pos.z - WORLD_LANDMARKS.campfire.z
  );
  if (distCamp < 4.2) {
    return { type: 'campfire', hint: '<strong>[F]</strong> Curar toda a equipe na <b>Fogueira</b>' };
  }
  const distCraft = Math.hypot(
    player.pos.x - WORLD_LANDMARKS.craftTable.x,
    player.pos.z - WORLD_LANDMARKS.craftTable.z
  );
  if (distCraft < 3.4) {
    return { type: 'craft', hint: '<strong>[F]</strong> Usar <b>Mesa de Crafting</b>' };
  }
  const distChest = Math.hypot(
    player.pos.x - WORLD_LANDMARKS.storageChest.x,
    player.pos.z - WORLD_LANDMARKS.storageChest.z
  );
  if (distChest < 3.4) {
    return { type: 'chest', hint: '<strong>[F]</strong> Abrir <b>Baú de Depósito</b>' };
  }
  const distBed = Math.hypot(
    player.pos.x - WORLD_LANDMARKS.campBed.x,
    player.pos.z - WORLD_LANDMARKS.campBed.z
  );
  if (distBed < 3.4) {
    return { type: 'bed', hint: '<strong>[F]</strong> Descansar na <b>Cama do Explorador</b>' };
  }
  return null;
}

function startWildEncounter(wildEntity, reasonToast = null) {
  if (!wildEntity || mode !== 'explore' || modals.isOpen()) return;
  const activeBiome = world.getBiomeAt(player.pos.x, player.pos.z);
  const activeWeather = weather.getWeatherForBiome(activeBiome.id);
  player.dismount(true);
  touchControls.setMountedState(false);
  touchControls.setCrouchState(false);
  player.setEnabled(false);
  touchControls.setModeVisible(false);
  exploreHUD.hide();
  mode = 'battle';
  if (reasonToast) showToast(reasonToast);
  soundEngine.setMusicMode(wildEntity.isBoss ? 'boss' : 'battle');
  battleSystem.startBattle(wildEntity, { weather: activeWeather });
}

function startTrainerEncounter(npc) {
  if (!npc || mode !== 'explore' || modals.isOpen()) return;
  const activeBiome = world.getBiomeAt(player.pos.x, player.pos.z);
  const activeWeather = weather.getWeatherForBiome(activeBiome.id);
  player.dismount(true);
  touchControls.setMountedState(false);
  touchControls.setCrouchState(false);
  player.setEnabled(false);
  touchControls.setModeVisible(false);
  exploreHUD.hide();
  mode = 'battle';
  soundEngine.setMusicMode(npc.def.isSecretBoss ? 'boss' : 'battle');
  battleSystem.startBattle(npc, { weather: activeWeather });
}

function startRaidEncounter(denObj) {
  if (!denObj || mode !== 'explore' || modals.isOpen()) return;
  const activeBiome = world.getBiomeAt(player.pos.x, player.pos.z);
  const activeWeather = weather.getWeatherForBiome(activeBiome.id);
  const raidEncounter = raidDenManager.buildEncounterForDen(denObj, gameState.party);
  player.dismount(true);
  touchControls.setMountedState(false);
  touchControls.setCrouchState(false);
  player.setEnabled(false);
  touchControls.setModeVisible(false);
  exploreHUD.hide();
  mode = 'battle';
  soundEngine.setMusicMode('boss');
  battleSystem.startBattle(null, { weather: activeWeather, raidEncounter });
}

function triggerContextAction() {
  if (mode !== 'explore' || modals.isOpen()) return;

  // 1. Ninho de Cristal (Raid Den) próximo
  const nearDen = raidDenManager.getNearestActiveDen(player.pos, 4.6);
  if (nearDen) {
    startRaidEncounter(nearDen.den);
    return;
  }

  // 2. Criatura Selvagem próxima
  const nearWild = wildManager.getNearestWild(player.pos, 5.5);
  if (nearWild) {
    startWildEncounter(nearWild.entity);
    return;
  }

  // 2. NPC Treinador, Mercador ou Boss Secreto próximo
  const nearNpc = trainerManager.getNearestNpc(player.pos, 4.6);
  if (nearNpc) {
    const npc = nearNpc.npc;
    if (npc.def.role === 'merchant') {
      showToast(npc.def.greeting);
      openModalTab('quests');
      return;
    }
    if (npc.def.isSecretBoss && !gameState.hasAllBiomeBadges()) {
      const count = (gameState.badges || []).filter((b) => b !== 'badge_champion').length;
      soundEngine.playClick();
      showToast(`Selo bloqueado! Conquiste as 3 Insígnias dos Guardiões (${count}/3) para enfrentar Solarius.`);
      return;
    }
    startTrainerEncounter(npc);
    return;
  }

  // 3. Pasto Vivo: carinho em criatura do Depósito
  const nearPet = wildManager.getNearestPasturePet(player.pos, 4.2);
  if (nearPet) {
    const res = wildManager.petPastureCreature(nearPet.pet, gameState);
    if (res?.onCooldown) {
      showToast(`Aguarde ${res.remaining}s para dar novo carinho!`);
    } else if (res?.isMascot) {
      soundEngine.playHeal();
      particles.emitLevelUp(nearPet.pet.pos);
      showToast(`Você fez carinho em ${res.name}! ♥`);
    } else if (res) {
      soundEngine.playHeal();
      particles.emitLevelUp(nearPet.pet.pos);
      const lvMsg = res.leveledUp ? ' · SUBIU DE NÍVEL!' : '';
      const evoMsg = res.evolvedTo ? ` · EVOLUIU PARA ${res.evolvedTo}!` : '';
      showToast(`Carinho em ${res.name}! +${res.xpGained} XP${lvMsg}${evoMsg}`);
      checkQuests();
      exploreHUD.refreshPartyAndHotbar();
      triggerSave();
    }
    return;
  }

  // 4. Mobília da cabana ou fogueira
  const furn = getNearbyFurnitureAction();
  if (!furn) return;
  if (furn.type === 'campfire') healAtCampfire();
  else if (furn.type === 'craft') openModalTab('craft');
  else if (furn.type === 'chest') openModalTab('party');
  else if (furn.type === 'bed') restAtBed();
}

function triggerSave() {
  if (mode === 'title') return;
  saveGame({ gameState, player, world, sky });
}

function normalizeCreaturesList(list) {
  if (!Array.isArray(list)) return [];
  return list.map((c) => ({
    ...c,
    shiny: Boolean(c.shiny),
    amuletId: c.amuletId || null,
    customMoves: Array.isArray(c.customMoves) ? c.customMoves : null
  }));
}

function enterExploreMode(starterId, loadExisting = false) {
  titleScreen.hide();
  titlePedestalGroup.visible = false;

  if (loadExisting && savedData) {
    applyImportedSaveData(savedData);
    showToast('Aventura carregada! Bem-vindo à Beta 4.0 Mobile!');
  } else {
    gameState.reset(starterId);
    player.teleport(46, 56, 0.55);
    showToast('Beta 4.0 Mobile: Use [R] ou 🐎 para montar, explore e desafie a Torre!');
  }

  mode = 'explore';
  player.setEnabled(true);
  touchControls.setModeVisible(true);
  touchControls.setMountedState(player.mounted);
  companion.syncWithLeader(player.pos, player.yaw, true);
  wildManager.syncCampPasture(gameState.storage);
  trainerManager.refreshLabels(gameState);
  soundEngine.setMusicMode('explore');
  checkQuests();
  exploreHUD.show();
  triggerSave();
}

const titleScreen = new TitleScreenUI(titleContainer, {
  onSelectStarter: (id) => {
    selectedStarterId = id;
    soundEngine.setMusicMode('title');
  },
  onStartNewGame: (starterId) => {
    enterExploreMode(starterId, false);
  },
  onContinueGame: () => {
    enterExploreMode(selectedStarterId, true);
  }
});

titleScreen.show(hasSavedGame());

// 5. Atalhos de Teclado Globais
document.addEventListener(
  'keydown',
  (e) => {
    if (mode !== 'explore') return;
    if (e.target && (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT')) return;

    const k = e.key ? e.key.toLowerCase() : '';

    if (e.code === 'Escape' || k === 'escape') {
      if (modals.isOpen()) modals.close();
      return;
    }

    const modalKeyMap = {
      KeyE: 'craft',
      KeyT: 'party',
      KeyP: 'dex',
      KeyB: 'map',
      KeyJ: 'quests'
    };
    const letterMap = { e: 'craft', t: 'party', p: 'dex', b: 'map', j: 'quests' };
    const targetTab = modalKeyMap[e.code] || letterMap[k];

    if (targetTab) {
      e.preventDefault();
      document.activeElement?.blur?.();
      if (modals.activeModal === targetTab) modals.close();
      else openModalTab(targetTab);
      return;
    }

    if (modals.isOpen()) return;

    if (e.code === 'Space') {
      e.preventDefault();
      document.activeElement?.blur?.();
    }

    if (e.code.startsWith('Digit') || /^[1-9]$/.test(k)) {
      const num = /^[1-9]$/.test(k) ? Number(k) : Number(e.code.replace('Digit', ''));
      if (num >= 1 && num <= 9) {
        gameState.selectedSlot = num - 1;
        player.buildHandItem(gameState.getSelectedItemId());
        exploreHUD.refreshPartyAndHotbar();
      }
    } else if (e.code === 'KeyF' || k === 'f') {
      triggerContextAction();
    } else if (e.code === 'KeyQ' || k === 'q') {
      handleWhistle();
    } else if (e.code === 'KeyZ' || k === 'z') {
      handleToggleCrouch();
    } else if (e.code === 'KeyR' || k === 'r') {
      handleToggleMount();
    } else if (e.code === 'KeyC' || k === 'c') {
      const tp = player.toggleThirdPerson();
      showToast(tp ? 'Câmera: 3ª Pessoa' : 'Câmera: 1ª Pessoa');
    } else if (e.code === 'KeyN' || k === 'n') {
      sky.toggleDayNight();
      showToast(`Horário: ${sky.getPhaseLabel()}`);
    } else if (e.code === 'KeyM' || k === 'm') {
      const muted = soundEngine.toggleMute();
      showToast(muted ? 'Som: Desligado' : 'Som: Ligado');
    } else if (e.code === 'KeyV' || k === 'v') {
      const on = touchControls.toggle();
      showToast(on ? 'Controles Touch: Ativados' : 'Controles Touch: Ocultos');
    }
  },
  true
);

// 6. Loop Principal
let lastTime = performance.now();
let emberTimer = 0;
let saveTimer = 0;
let fpsFrames = 0;
let fpsAccum = 0;

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const timeSec = now * 0.001;

  if (activeSettings.showFps && fpsCounterEl) {
    fpsFrames += 1;
    fpsAccum += dt;
    if (fpsAccum >= 0.5) {
      fpsCounterEl.textContent = `${Math.round(fpsFrames / fpsAccum)} FPS`;
      fpsFrames = 0;
      fpsAccum = 0;
    }
  }

  emberTimer -= dt;
  if (emberTimer <= 0) {
    emberTimer = 0.2;
    particles.emitEmber(
      WORLD_LANDMARKS.campfire.x + 0.5,
      WORLD_LANDMARKS.campfire.y + 0.7,
      WORLD_LANDMARKS.campfire.z + 0.5,
      '#fb923c'
    );
    particles.emitEmber(
      WORLD_LANDMARKS.volcanoAltar.x + (Math.random() - 0.5) * 9,
      11.5,
      WORLD_LANDMARKS.volcanoAltar.z + (Math.random() - 0.5) * 9,
      Math.random() > 0.4 ? '#fde047' : '#f97316'
    );
  }

  if (mode === 'title') {
    sky.update(dt * 0.2, new THREE.Vector3(49, 10, 66), 'plains');
    camera.position.set(49.5 + Math.sin(timeSec * 0.35) * 0.55, 12.5, 77.6);
    camera.lookAt(49.5, 9.6, 65.5);

    for (const item of pedestalRigs) {
      const state = item.speciesId === selectedStarterId ? 'celebrate' : 'idle';
      animateCreature(item.rig, dt, state, timeSec);
    }
    companion.setVisible(false);
    wildManager.update(dt, new THREE.Vector3(49, 10, 68), camera, false, false, true);
    trainerManager.update(dt, new THREE.Vector3(49, 10, 68), camera, false, true);
    raidDenManager.update(dt, timeSec, new THREE.Vector3(49, 10, 68), camera, false, true);
  } else if (mode === 'explore') {
    const biome = world.getBiomeAt(player.pos.x, player.pos.z);
    const activeWeather = weather.getWeatherForBiome(biome.id);
    sky.update(dt, player.pos, biome.id);
    weather.update(dt, player.pos, biome.id);
    player.update(dt, timeSec);
    drops.update(dt, player.pos, player.getDropMagnetRadius());
    companion.update(dt, player.pos, player.thirdPerson ? player.avatarYaw : player.yaw, !player.mounted);
    const contactWild = wildManager.update(dt, player.pos, camera, sky.isNight(), false, modals.isOpen(), {
      stealth: player.isStealth(),
      canTriggerEncounter: !modals.isOpen()
    });
    trainerManager.update(dt, player.pos, camera, false, modals.isOpen(), gameState);
    raidDenManager.update(dt, timeSec, player.pos, camera, false, modals.isOpen());

    if (contactWild) {
      startWildEncounter(contactWild, `⚡ ${contactWild.species.name} selvagem avançou para a batalha!`);
    }

    if (biome.id === 'volcano' && Math.random() < dt * 8) {
      particles.emitEmber(
        player.pos.x + (Math.random() - 0.5) * 14,
        player.pos.y + 0.5,
        player.pos.z + (Math.random() - 0.5) * 14,
        '#fb923c'
      );
    }

    const nearestDen = raidDenManager.getNearestActiveDen(player.pos, 4.6);
    const nearestWild = wildManager.getNearestWild(player.pos, 5.5);
    const nearestNpc = trainerManager.getNearestNpc(player.pos, 4.6);
    const nearestPet = wildManager.getNearestPasturePet(player.pos, 4.2);
    const furn = getNearbyFurnitureAction();

    touchControls.setInteractReady(Boolean(nearestDen || nearestWild || nearestNpc || nearestPet || furn));

    exploreHUD.updateLive({
      playerPos: player.pos,
      playerYaw: player.yaw,
      biome,
      weather: activeWeather,
      phaseLabel: sky.getPhaseLabel(),
      mountBonus: player.getMountBonus(),
      nearestWild,
      nearestNpc,
      nearestPet,
      contextHint: nearestDen
        ? `<strong>[F]</strong> Entrar na Raid <b>${nearestDen.den.def.name} (${'★'.repeat(nearestDen.den.def.stars)})</b>`
        : furn
          ? furn.hint
          : null,
      wildEntities: wildManager.entities,
      npcEntities: trainerManager.npcs,
      raidDens: raidDenManager.dens
    });

    saveTimer += dt;
    if (saveTimer > 15) {
      saveTimer = 0;
      triggerSave();
    }
  } else if (mode === 'battle') {
    const biome = world.getBiomeAt(player.pos.x, player.pos.z);
    sky.update(dt * 0.3, player.pos, biome.id);
    weather.update(dt * 0.4, player.pos, biome.id);
    companion.setVisible(false);
    battleSystem.update(dt, timeSec);
    wildManager.update(dt, player.pos, camera, sky.isNight(), true, true);
    trainerManager.update(dt, player.pos, camera, true, true);
    raidDenManager.update(dt, timeSec, player.pos, camera, true, true);
  }

  particles.update(dt);
  renderer.render(scene, camera);
}

requestAnimationFrame(animate);
