import { CREATURES_LIST, CREATURES_BY_ID, getCreatureDisplayName } from '../data/creatures.js';
import { ELEMENTS, TYPE_CHART } from '../data/elements.js';
import { ITEMS } from '../data/blocks.js';
import { RECIPES } from '../data/recipes.js';
import { BADGES, MERCHANT_TRADES, TRAINERS_LIST } from '../data/trainers.js';
import { BETA_QUESTS } from '../gameplay/quests.js';
import { WAYPOINTS } from '../world/worldGen.js';
import { getWeatherForBiome } from '../world/weatherSystem.js';
import { getCreaturePortrait, getItemIcon } from '../graphics/portraits.js';
import { soundEngine } from '../audio/soundEngine.js';

/**
 * Modais — Guerreiro Animais Beta 4.0 Mobile:
 * - Crafting (E): receitas + Blueprints rápidos + Mochila
 * - Equipe & Pasto (T): líder, curar HP/EP, amuletos, evoluções 10/10, Pasto Vivo
 * - Animapedia (P): lista interativa com badge Luminoso, evolução e ficha detalhada
 * - Mapa (B): viagem rápida com clima e Guardião NPC do bioma
 * - Missões & Torre (J): Torre dos Guerreiros (Ondas), Insígnias, Mestre Kael e 9 Missões
 * - Config (⚙): Gráficos mobile, Auto-Jump, Sensibilidade Touch, FPS e Export/Import Save
 */
export class ModalManager {
  constructor(
    container,
    {
      gameState,
      settings,
      onClose,
      onCrafted,
      onTeleport,
      onPartyUpdated,
      onHotbarEquip,
      onEvolve,
      onQuestProgress,
      onShowToast,
      onStartTowerWave,
      onSettingsChanged,
      onExportSave,
      onImportSave,
      onToggleTouch
    }
  ) {
    this.container = container;
    this.gameState = gameState;
    this.settings = settings || {};
    this.onClose = onClose;
    this.onCrafted = onCrafted;
    this.onTeleport = onTeleport;
    this.onPartyUpdated = onPartyUpdated;
    this.onHotbarEquip = onHotbarEquip;
    this.onEvolve = onEvolve;
    this.onQuestProgress = onQuestProgress;
    this.onShowToast = onShowToast;
    this.onStartTowerWave = onStartTowerWave;
    this.onSettingsChanged = onSettingsChanged;
    this.onExportSave = onExportSave;
    this.onImportSave = onImportSave;
    this.onToggleTouch = onToggleTouch;

    this.activeModal = null;
    this.selectedDexId = null;
    this.lastExportedCode = '';
  }

  updateSettingsRef(newSettings) {
    this.settings = { ...(newSettings || {}) };
  }

  isOpen() {
    return this.activeModal !== null;
  }

  open(type) {
    this.activeModal = type;
    this.selectedDexId = null;
    this.container.classList.remove('hidden');
    this.render();
  }

  close() {
    this.activeModal = null;
    this.selectedDexId = null;
    this.container.classList.add('hidden');
    this.container.innerHTML = '';
    this.onClose?.();
  }

  render() {
    if (!this.activeModal) return;

    const tabs = [
      { id: 'craft', label: 'Crafting (E)' },
      { id: 'party', label: 'Equipe & Pasto (T)' },
      { id: 'dex', label: 'Animapedia (P)' },
      { id: 'map', label: 'Mapa (B)' },
      { id: 'quests', label: 'Missões & Torre (J)' },
      { id: 'settings', label: '⚙️ Config' }
    ];

    let bodyHTML = '';
    if (this.activeModal === 'craft') bodyHTML = this.renderCraftTab();
    else if (this.activeModal === 'party') bodyHTML = this.renderPartyTab();
    else if (this.activeModal === 'dex') bodyHTML = this.renderDexTab();
    else if (this.activeModal === 'map') bodyHTML = this.renderMapTab();
    else if (this.activeModal === 'quests') bodyHTML = this.renderQuestsTab();
    else if (this.activeModal === 'settings') bodyHTML = this.renderSettingsTab();

    this.container.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-window">
          <div class="modal-topbar">
            <div class="modal-tabs">
              ${tabs
                .map(
                  (t) =>
                    `<button class="mtab ${t.id === this.activeModal ? 'active' : ''}" data-tab="${t.id}">${t.label}</button>`
                )
                .join('')}
            </div>
            <button class="modal-close-btn" id="modal-close-x">✕ Fechar [ESC]</button>
          </div>
          <div class="modal-body">${bodyHTML}</div>
        </div>
      </div>
    `;

    this.container.querySelector('#modal-close-x').addEventListener('click', () => {
      soundEngine.playClick();
      this.close();
    });

    this.container.querySelector('.modal-backdrop').addEventListener('click', (e) => {
      if (e.target.classList.contains('modal-backdrop')) this.close();
    });

    this.container.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundEngine.playClick();
        this.activeModal = btn.dataset.tab;
        this.selectedDexId = null;
        this.render();
      });
    });

    this.bindTabActions();
  }

  renderCraftTab() {
    const ownedItems = Object.entries(this.gameState.items).filter(([, qty]) => qty > 0);
    const activeSlot = this.gameState.selectedSlot + 1;

    return `
      <div class="craft-layout">
        <div class="craft-section">
          <h3>Fabricação (Crafting &amp; Blueprints · ${RECIPES.length} Receitas)</h3>
          <div class="recipe-list">
            ${RECIPES.map((rec) => {
              const resItem = ITEMS[rec.resultId];
              const ok = this.gameState.canCraft(rec.id);
              const isBp = resItem?.category === 'blueprint';
              const ingStr = rec.ingredients
                .map((ing) => {
                  const has = this.gameState.getItemCount(ing.itemId);
                  const cls = has >= ing.qty ? 'ok' : 'miss';
                  return `<span class="ing-pill ${cls}">${ITEMS[ing.itemId].name}: ${has}/${ing.qty}</span>`;
                })
                .join('');
              return `
                <div class="recipe-row ${isBp ? 'bp-recipe' : ''}">
                  <img src="${getItemIcon(rec.resultId)}" alt="${resItem.name}" />
                  <div class="rr-info">
                    <div class="rr-title">${isBp ? '🏗️ ' : ''}${resItem.name} ${rec.resultQty > 1 ? `x${rec.resultQty}` : ''}</div>
                    <div class="rr-desc">${rec.summary}</div>
                    <div class="rr-ings">${ingStr}</div>
                  </div>
                  <button class="btn-craft" data-craft="${rec.id}" ${ok ? '' : 'disabled'}>Fabricar</button>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <div class="craft-section">
          <h3>Mochila (Clique para equipar no Slot ${activeSlot})</h3>
          <div class="inv-grid">
            ${ownedItems
              .map(([id, qty]) => {
                const it = ITEMS[id];
                if (!it) return '';
                const inSlot = this.gameState.getSelectedItemId() === id ? 'equipped' : '';
                return `
                  <button class="inv-card ${inSlot}" data-equip-item="${id}" title="${it.description || it.name} — Clique para equipar">
                    <img src="${getItemIcon(id)}" alt="${it.name}" />
                    <div class="ic-name">${it.name}</div>
                    <div class="ic-qty">x${qty}</div>
                  </button>
                `;
              })
              .join('')}
          </div>
        </div>
      </div>
    `;
  }

  renderPartyTab() {
    const potions = ['potion_herb', 'potion_super'].filter((id) => this.gameState.getItemCount(id) > 0);
    const hasEpPotion = this.gameState.getItemCount('potion_ep') > 0;
    const availableAmulets = ['amulet_solar', 'amulet_obsidian', 'amulet_feather'].filter(
      (id) => this.gameState.getItemCount(id) > 0
    );
    const xpCandies = ['xp_candy_s', 'xp_candy_m', 'xp_candy_l'].filter(
      (id) => this.gameState.getItemCount(id) > 0
    );
    const ownedTms = Object.values(ITEMS).filter(
      (it) => it.category === 'tm' && this.gameState.getItemCount(it.id) > 0
    );
    const campActive = this.gameState.campBuff?.expiresAt > Date.now();

    return `
      <div class="party-modal-layout">
        <h3>Equipe Ativa (${this.gameState.party.length}/6) — Líder segue você e pode servir de Montaria [R]!</h3>
        ${
          campActive
            ? `<div class="dex-summary" style="margin-bottom:8px;border-color:#f59e0b;color:#fde68a">🍲 Bônus Ativo: <b>${this.gameState.campBuff.label}</b></div>`
            : ''
        }
        <div class="pm-grid">
          ${this.gameState.party
            .map((c, idx) => {
              const sp = CREATURES_BY_ID[c.speciesId];
              const el = ELEMENTS[sp.element];
              const dispName = getCreatureDisplayName(c);
              const needHeal = c.hp < c.maxHp;
              const needEp = c.ep < c.maxEp;
              const evoCheck = this.gameState.canEvolve(c);
              const amuletItem = c.amuletId ? ITEMS[c.amuletId] : null;
              const compatTms = ownedTms.filter((tm) => tm.compatibleElements.includes(sp.element));
              const movesList =
                Array.isArray(c.customMoves) && c.customMoves.length > 0 ? c.customMoves : sp.moves;
              return `
                <div class="pm-card ${c.evolved ? 'evolved' : ''} ${c.shiny ? 'shiny-card' : ''}">
                  <img src="${getCreaturePortrait(c.speciesId, Boolean(c.shiny))}" alt="${dispName}" />
                  <div class="pm-info">
                    <div class="pm-name">
                      ${c.shiny ? '✦ ' : ''}${c.evolved ? '✨ ' : ''}${dispName}
                      <span class="pm-lv">Nv.${c.level}</span>
                      ${c.shiny ? '<em class="shiny-pill">Luminoso</em>' : ''}
                    </div>
                    <div class="pm-el" style="color:${el.color}">${el.symbol} ${el.name} · XP ${c.xp}/${c.nextXp}</div>
                    <div class="pm-stats">HP ${c.hp}/${c.maxHp} · EP ${c.ep}/${c.maxEp} · ATQ ${c.atk} · DEF ${c.def} · VEL ${c.spd}</div>
                    <div class="pm-stats" style="color:#94a3b8;font-size:11px">Golpes: ${movesList.map((m) => m.name).join(' · ')}</div>
                    ${
                      amuletItem
                        ? `<div class="pm-amulet-row">
                             <span>🧿 ${amuletItem.name} (${amuletItem.badgeText})</span>
                             <button class="pm-mini-btn" data-unequip-amulet="${idx}">Remover</button>
                           </div>`
                        : availableAmulets.length > 0
                          ? `<div class="pm-amulet-row">
                               <span>Sem amuleto:</span>
                               ${availableAmulets
                                 .map(
                                   (amId) =>
                                     `<button class="pm-mini-btn equip" data-equip-amulet-idx="${idx}" data-amulet-id="${amId}">+ ${ITEMS[amId].name}</button>`
                                 )
                                 .join('')}
                             </div>`
                          : ''
                    }
                    ${
                      xpCandies.length > 0
                        ? `<div class="pm-amulet-row">
                             <span>🍬 Doce XP:</span>
                             ${xpCandies
                               .map(
                                 (cid) =>
                                   `<button class="pm-mini-btn equip" data-candy-idx="${idx}" data-candy-id="${cid}">+${ITEMS[cid].xpAmount} XP (x${this.gameState.getItemCount(cid)})</button>`
                               )
                               .join('')}
                           </div>`
                        : ''
                    }
                    ${
                      compatTms.length > 0
                        ? `<div class="pm-amulet-row">
                             <span>💿 TM:</span>
                             ${compatTms
                               .map(
                                 (tm) =>
                                   `<button class="pm-mini-btn equip" data-tm-idx="${idx}" data-tm-id="${tm.id}" title="${tm.description}">${tm.move.name} (x${this.gameState.getItemCount(tm.id)})</button>`
                               )
                               .join('')}
                           </div>`
                        : ''
                    }
                    ${
                      sp.evolution && !c.evolved
                        ? `<div class="pm-evo-hint">Evolução: ${sp.evolution.name} (${evoCheck.reason})</div>`
                        : ''
                    }
                    <div class="pm-actions">
                      ${
                        idx > 0
                          ? `<button class="pm-btn" data-leader="${idx}">Tornar Líder</button>`
                          : '<span class="leader-tag">★ Líder / Montaria</span>'
                      }
                      ${
                        needHeal && potions.length > 0
                          ? `<button class="pm-btn heal" data-heal-idx="${idx}" data-heal-item="${potions[0]}">Curar HP</button>`
                          : ''
                      }
                      ${
                        needEp && hasEpPotion
                          ? `<button class="pm-btn ep" data-ep-idx="${idx}">⚡ +EP</button>`
                          : ''
                      }
                      ${
                        evoCheck.can
                          ? `<button class="pm-btn evo" data-evolve-idx="${idx}">✨ Evoluir</button>`
                          : ''
                      }
                      ${
                        this.gameState.party.length > 1
                          ? `<button class="pm-btn pasture" data-to-storage="${idx}" title="Enviar ao cercado do Pasto Vivo">🏡 Pasto</button>`
                          : ''
                      }
                    </div>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>

        <h3 style="margin-top:16px">Pasto Vivo &amp; Depósito (${this.gameState.storage.length}) — Até 6 ficam soltos no cercado para receber carinho!</h3>
        ${
          this.gameState.storage.length === 0
            ? '<p class="empty-note">Nenhum Guerreiro Animal no pasto/depósito ainda. Capture mais de 6 ou clique em "Pasto" acima para soltar um companheiro no cercado!</p>'
            : `<div class="pm-grid">
                ${this.gameState.storage
                  .map((c, sIdx) => {
                    const sp = CREATURES_BY_ID[c.speciesId];
                    const el = ELEMENTS[sp.element];
                    const dispName = getCreatureDisplayName(c);
                    return `
                      <div class="pm-card ${c.shiny ? 'shiny-card' : ''}">
                        <img src="${getCreaturePortrait(c.speciesId, Boolean(c.shiny))}" alt="${dispName}" />
                        <div class="pm-info">
                          <div class="pm-name">${c.shiny ? '✦ ' : ''}${c.evolved ? '✨ ' : ''}${dispName} <span class="pm-lv">Nv.${c.level}</span></div>
                          <div class="pm-el" style="color:${el.color}">${el.symbol} ${el.name} · XP ${c.xp}/${c.nextXp}</div>
                          <div class="pm-actions">
                            <button class="pm-btn" data-to-party="${sIdx}">Trazer p/ Equipe</button>
                          </div>
                        </div>
                      </div>
                    `;
                  })
                  .join('')}
              </div>`
        }
      </div>
    `;
  }

  renderDexTab() {
    if (this.selectedDexId) {
      return this.renderDexDetail(this.selectedDexId);
    }

    const capturedCount = Object.values(this.gameState.animapedia).filter((s) => s === 'captured').length;
    const seenCount = Object.values(this.gameState.animapedia).filter((s) => s !== 'unknown').length;
    const shinyCount = Object.keys(this.gameState.shinyDex || {}).length;

    return `
      <div>
        <div class="dex-summary">
          Animapedia Beta 4.0 — Encontrados: <b>${seenCount}/10</b> · Capturados: <b>${capturedCount}/10</b> · Luminosos: <b>${shinyCount}/10</b>
          <span style="color:#94a3b8;margin-left:8px">(Clique em uma criatura descoberta para abrir a ficha completa)</span>
        </div>
        <div class="dex-grid">
          ${CREATURES_LIST.map((sp) => {
            const state = this.gameState.animapedia[sp.id] || 'unknown';
            const el = ELEMENTS[sp.element];
            const isUnknown = state === 'unknown';
            const hasShiny = Boolean(this.gameState.shinyDex?.[sp.id]);
            return `
              <div class="dex-card ${state} ${!isUnknown ? 'clickable' : ''}" data-dex-id="${!isUnknown ? sp.id : ''}">
                <div class="dex-num">#${String(sp.dexNumber).padStart(2, '0')}</div>
                <img src="${getCreaturePortrait(sp.id, hasShiny)}" alt="${sp.name}" class="${isUnknown ? 'silhouette' : ''}" />
                <div class="dex-info">
                  <div class="dex-name">${isUnknown ? '??? (Não Descoberto)' : sp.name}${hasShiny ? ' ✦' : ''}</div>
                  <div class="dex-meta" style="color:${el.color}">${el.symbol} ${el.name} · ${sp.biome}</div>
                  <div class="dex-desc">${isUnknown ? `Explore ${sp.biome} para encontrar este Guerreiro Animal.` : sp.description}</div>
                  <div class="dex-status-pill ${state}">
                    ${state === 'captured' ? '★ Capturado · Ver Ficha' : state === 'seen' ? '👁 Avistado · Ver Ficha' : '🔒 Bloqueado'}
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  renderDexDetail(speciesId) {
    const sp = CREATURES_BY_ID[speciesId];
    const el = ELEMENTS[sp.element];
    const state = this.gameState.animapedia[speciesId] || 'unknown';
    const hasShiny = Boolean(this.gameState.shinyDex?.[speciesId]);

    const strongAgainst = Object.entries(TYPE_CHART[sp.element] || {})
      .filter(([, mult]) => mult > 1.05)
      .map(([elId]) => `${ELEMENTS[elId].symbol} ${ELEMENTS[elId].name}`);

    const weakAgainst = Object.entries(TYPE_CHART)
      .filter(([, row]) => (row[sp.element] ?? 1.0) > 1.05)
      .map(([atkEl]) => `${ELEMENTS[atkEl].symbol} ${ELEMENTS[atkEl].name}`);

    const maxBase = 155;
    const statRow = (label, val, barVal, color) => `
      <div class="dd-stat-row">
        <span>${label}</span>
        <div class="dd-stat-bar"><div style="width:${Math.min(100, (barVal / maxBase) * 100)}%;background:${color}"></div></div>
        <b>${val}</b>
      </div>
    `;

    const catLabel = (cat) => {
      if (cat === 'buff') return 'Suporte';
      if (cat === 'debuff') return 'Enfraquecer';
      if (cat === 'heal') return 'Cura';
      return 'Golpe';
    };

    return `
      <div class="dex-detail-view">
        <button class="pm-btn" id="btn-dex-back" style="align-self:flex-start;padding:6px 12px">← Voltar para os 10 Guerreiros</button>
        <div class="dd-header">
          <img src="${getCreaturePortrait(sp.id, hasShiny)}" alt="${sp.name}" />
          <div>
            <div class="dd-title">#${String(sp.dexNumber).padStart(2, '0')} ${sp.name} <span class="dex-status-pill ${state}">${state === 'captured' ? '★ Capturado' : '👁 Avistado'}</span> ${hasShiny ? '<span class="shiny-pill">✦ Luminoso Registrado</span>' : ''}</div>
            <div class="dd-sub" style="color:${el.color}">${el.symbol} Elemento ${el.name} · Bioma: ${sp.biome} · Raridade: ${sp.rarity}</div>
            <p class="dd-desc">${sp.description}</p>
            ${
              sp.evolution
                ? `<div class="dd-evo">✨ Evolui no Nv.${sp.evolution.minLevel} (ou com Cristal Solar) para <b>${sp.evolution.name}</b> — ${sp.evolution.description}</div>`
                : ''
            }
          </div>
        </div>

        <div class="dd-cols">
          <div class="dd-box">
            <h4>Atributos Base</h4>
            ${statRow('HP', sp.baseStats.hp, sp.baseStats.hp, '#22c55e')}
            ${statRow('ATQ', sp.baseStats.atk, sp.baseStats.atk * 4, '#ef4444')}
            ${statRow('DEF', sp.baseStats.def, sp.baseStats.def * 4, '#38bdf8')}
            ${statRow('VEL', sp.baseStats.spd, sp.baseStats.spd * 4, '#facc15')}
            <div class="dd-matchups">
              <div><b style="color:#4ade80">Vantagem (1.5x):</b> ${strongAgainst.length ? strongAgainst.join(', ') : 'Neutro'}</div>
              <div><b style="color:#f87171">Fraqueza (1.5x):</b> ${weakAgainst.length ? weakAgainst.join(', ') : 'Nenhuma'}</div>
            </div>
          </div>

          <div class="dd-box">
            <h4>Os 4 Golpes</h4>
            <div class="dd-moves">
              ${sp.moves
                .map((m) => {
                  const mel = ELEMENTS[m.element];
                  return `
                    <div class="dd-move-item" style="border-left:3px solid ${mel.color}">
                      <div class="dd-mv-top">
                        <span>${mel.symbol} ${m.name}</span>
                        <span>${m.power > 0 ? `Poder ${m.power}` : catLabel(m.category)} · ${m.epCost > 0 ? `${m.epCost} EP` : `+${m.epGain || 18} EP`}</span>
                      </div>
                      <div class="dd-mv-desc">${m.description}</div>
                    </div>
                  `;
                })
                .join('')}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  renderMapTab() {
    const wpToBiome = {
      camp: 'plains',
      forest: 'forest',
      ice_lake: 'river_ice',
      mountain: 'mountain',
      volcano: 'volcano'
    };

    return `
      <div class="map-tab-layout">
        <p class="map-intro">Escolha um bioma para viajar rapidamente (com Clima Elemental e Guardião NPC):</p>
        <div class="waypoints-grid">
          ${WAYPOINTS.map((wp) => {
            const bId = wpToBiome[wp.id] || 'plains';
            const weather = getWeatherForBiome(bId);
            const npc = TRAINERS_LIST.find((t) => t.biomeId === bId);
            const defeated = npc && this.gameState.defeatedTrainers?.includes(npc.id);
            return `
              <div class="wp-card">
                <div class="wp-title">${wp.name}</div>
                <div class="wp-biome">Bioma: ${wp.biome} (X:${wp.x}, Z:${wp.z})</div>
                <div class="wp-weather" style="color:${weather.color}">${weather.icon} ${weather.name} · ${weather.boostText}</div>
                ${
                  npc
                    ? `<div class="wp-npc">${npc.role === 'merchant' ? '🛒' : '⚔️'} ${npc.name} (${npc.title}) ${
                        defeated ? '✔' : ''
                      }</div>`
                    : ''
                }
                <div class="wp-desc">${wp.desc}</div>
                <button class="btn-craft" data-tp="${wp.id}">Viajar Agora</button>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  renderQuestsTab() {
    const earned = this.gameState.badges || [];
    const biomeBadgeCount = earned.filter((b) => b !== 'badge_champion').length;
    const secretUnlocked = this.gameState.hasAllBiomeBadges();
    const completedCount = (this.gameState.completedQuests || []).length;
    const nextWave = this.gameState.towerCurrentWave || 1;
    const bestWave = this.gameState.towerBestWave || 0;
    const towerCoins = this.gameState.towerCoins || 0;

    return `
      <div class="quests-shop-layout">
        <!-- Torre dos Guerreiros (Arena de Ondas) -->
        <div class="tower-arena-card">
          <div class="tac-info">
            <div class="tac-title">🏟️ Torre dos Guerreiros — Arena de Ondas</div>
            <div class="tac-stats">Recorde: <b>Onda ${bestWave}</b> · Próxima: <b>Onda ${nextWave}</b> · 🪙 <b>${towerCoins}</b> Moedas</div>
            <div class="tac-desc">Enfrente ondas crescentes com times evoluídos e Boss Luminoso a cada 5 ondas. Recompensa: Cristais e Orbes!</div>
          </div>
          <div class="tac-actions">
            <button class="btn-craft" id="btn-start-tower">⚔️ Iniciar Onda ${nextWave}</button>
            ${nextWave > 1 ? '<button class="pm-btn" id="btn-reset-tower">↺ Onda 1</button>' : ''}
          </div>
        </div>

        <!-- Insígnias & Boss Secreto -->
        <div class="qs-section" style="margin-top:12px">
          <h3>Insígnias dos Guardiões (${biomeBadgeCount}/3) &amp; Selo Eclipse</h3>
          <div class="badges-grid">
            ${Object.values(BADGES)
              .map((b) => {
                const has = earned.includes(b.id);
                return `
                  <div class="badge-card ${has ? 'earned' : 'locked'}" style="border-color:${has ? b.color : '#334155'}">
                    <div class="bc-sym">${b.symbol}</div>
                    <div>
                      <div class="bc-name">${b.name}</div>
                      <div class="bc-sub">${has ? `Conquistada (${b.trainerName})` : `Vença ${b.trainerName}`}</div>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
          <div class="secret-boss-status ${secretUnlocked ? 'open' : 'sealed'}">
            ${
              secretUnlocked
                ? '🔥 Selo Aberto! Desafie o Boss Secreto Campeão Solarius nas Ruínas Vulcânicas (X:71, Z:26)!'
                : `🔒 Selo do Campeão Secreto: conquiste as 3 Insígnias dos Guardiões para desbloquear (${biomeBadgeCount}/3).`
            }
          </div>
        </div>

        <!-- Mercador Mestre Kael + Missões -->
        <div class="craft-layout" style="margin-top:14px">
          <div class="craft-section">
            <div class="merchant-head-row">
              <h3>Loja do Mestre Kael (Trocas)</h3>
              ${
                !this.gameState.merchantGiftClaimed
                  ? '<button class="btn-craft" id="btn-claim-gift">🎁 Kit Inicial Grátis</button>'
                  : '<span class="leader-tag">✔ Kit Resgatado</span>'
              }
            </div>
            <div class="recipe-list">
              ${MERCHANT_TRADES.map((tr) => {
                const resItem = ITEMS[tr.resultId];
                const ok = this.gameState.canTrade(tr);
                const costStr = tr.cost
                  .map((c) => {
                    const has = this.gameState.getItemCount(c.itemId);
                    const cls = has >= c.qty ? 'ok' : 'miss';
                    return `<span class="ing-pill ${cls}">${ITEMS[c.itemId].name}: ${has}/${c.qty}</span>`;
                  })
                  .join('');
                return `
                  <div class="recipe-row">
                    <img src="${getItemIcon(tr.resultId)}" alt="${resItem.name}" />
                    <div class="rr-info">
                      <div class="rr-title">${resItem.name} ${tr.resultQty > 1 ? `x${tr.resultQty}` : ''}</div>
                      <div class="rr-desc">${tr.summary}</div>
                      <div class="rr-ings">${costStr}</div>
                    </div>
                    <button class="btn-craft" data-trade="${tr.id}" ${ok ? '' : 'disabled'}>Trocar</button>
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          <div class="craft-section">
            <h3>Missões Beta 4.0 (${completedCount}/${BETA_QUESTS.length})</h3>
            <div class="quest-list">
              ${BETA_QUESTS.map((q) => {
                const done = (this.gameState.completedQuests || []).includes(q.id);
                const prog = q.progress(this.gameState);
                return `
                  <div class="quest-row ${done ? 'done' : ''}">
                    <div class="qr-top">
                      <span class="qr-title">${done ? '✔ ' : '📜 '}${q.title}</span>
                      <span class="qr-prog">${done ? 'Concluída' : `${prog.current}/${prog.target}`}</span>
                    </div>
                    <div class="qr-desc">${q.description}</div>
                    <div class="qr-reward">Recompensa: ${q.rewardText}</div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  renderSettingsTab() {
    const s = this.settings || {};
    const gfx = s.graphics || 'medium';
    const sens = Number(s.touchSensitivity ?? 1.0);
    const volPct = Math.round((s.soundVolume ?? 1.0) * 100);

    return `
      <div class="settings-tab-layout">
        <div class="settings-grid">
          <div class="set-box">
            <h3>Desempenho &amp; Gráficos Mobile</h3>
            <div class="set-row">
              <span>Qualidade Gráfica</span>
              <div class="set-pills">
                <button class="sp-btn ${gfx === 'low' ? 'active' : ''}" data-set-graphics="low">Leve</button>
                <button class="sp-btn ${gfx === 'medium' ? 'active' : ''}" data-set-graphics="medium">Médio</button>
                <button class="sp-btn ${gfx === 'high' ? 'active' : ''}" data-set-graphics="high">Alto</button>
              </div>
            </div>
            <div class="set-row">
              <span>Auto-Jump (subir blocos 1m)</span>
              <button class="sp-btn ${s.autoJump ? 'active' : ''}" data-toggle-setting="autoJump">${s.autoJump ? 'Ligado' : 'Desligado'}</button>
            </div>
            <div class="set-row">
              <span>Vibração Tátil (Mobile)</span>
              <button class="sp-btn ${s.haptics ? 'active' : ''}" data-toggle-setting="haptics">${s.haptics ? 'Ligada' : 'Desligada'}</button>
            </div>
            <div class="set-row">
              <span>Mostrar Contador de FPS</span>
              <button class="sp-btn ${s.showFps ? 'active' : ''}" data-toggle-setting="showFps">${s.showFps ? 'Visível' : 'Oculto'}</button>
            </div>
            <div class="set-row">
              <span>Câmera Rápida em Batalha</span>
              <button class="sp-btn ${s.fastBattleCamera ? 'active' : ''}" data-toggle-setting="fastBattleCamera">${s.fastBattleCamera ? 'Ligada' : 'Normal'}</button>
            </div>
            <div class="set-row">
              <span>Música de Fundo</span>
              <button class="sp-btn ${s.musicEnabled !== false ? 'active' : ''}" data-toggle-setting="musicEnabled">${s.musicEnabled !== false ? 'Ligada' : 'Desligada'}</button>
            </div>
            <div class="set-row col">
              <span>Sensibilidade Câmera Touch (<b id="lbl-touch-sens">${sens.toFixed(1)}x</b>)</span>
              <input type="range" id="rng-touch-sens" min="0.5" max="2.0" step="0.1" value="${sens}" />
            </div>
            <div class="set-row col">
              <span>Volume Geral (<b id="lbl-sound-vol">${volPct}%</b>)</span>
              <input type="range" id="rng-sound-vol" min="0" max="100" step="5" value="${volPct}" />
            </div>
            <div style="margin-top:8px">
              <button class="pm-btn" id="btn-modal-toggle-touch" style="padding:7px 12px">📱 Alternar Controles Touch na Tela</button>
            </div>
          </div>

          <div class="set-box">
            <h3>Transferir Save (PC ↔ Celular)</h3>
            <p class="empty-note" style="margin-bottom:8px">
              Gere um código curto para copiar seu progresso do computador para o celular (ou vice-versa), sem precisar de conta.
            </p>
            <div class="save-transfer-box">
              <button class="btn-craft" id="btn-export-save">📋 Gerar &amp; Copiar Código de Save</button>
              <textarea id="save-code-box" rows="3" readonly placeholder="Clique acima para gerar seu código GA4:...">${this.lastExportedCode || ''}</textarea>

              <textarea id="import-code-box" rows="3" placeholder="Cole aqui o código GA4:... para carregar seu save neste aparelho"></textarea>
              <button class="pm-btn" id="btn-import-save" style="padding:8px 12px;font-size:12px">📥 Importar Código de Save</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  bindTabActions() {
    this.container.querySelectorAll('[data-craft]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rec = this.gameState.craft(btn.dataset.craft);
        if (rec) {
          soundEngine.playHeal();
          this.onCrafted?.(rec);
          this.render();
        }
      });
    });

    this.container.querySelectorAll('[data-equip-item]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const itemId = btn.dataset.equipItem;
        this.gameState.assignItemToHotbar(itemId, this.gameState.selectedSlot);
        soundEngine.playClick();
        this.onHotbarEquip?.(itemId);
        this.render();
      });
    });

    this.container.querySelectorAll('[data-leader]').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundEngine.playClick();
        this.gameState.setPartyLeader(Number(btn.dataset.leader));
        this.onPartyUpdated?.();
        this.render();
      });
    });

    this.container.querySelectorAll('[data-heal-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const healed = this.gameState.healCreatureWithPotion(
          Number(btn.dataset.healIdx),
          btn.dataset.healItem
        );
        if (healed > 0) {
          soundEngine.playHeal();
          this.onPartyUpdated?.();
          this.render();
        }
      });
    });

    this.container.querySelectorAll('[data-ep-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const gained = this.gameState.restoreEpWithPotion(
          Number(btn.dataset.epIdx),
          'potion_ep'
        );
        if (gained > 0) {
          soundEngine.playHeal();
          this.onPartyUpdated?.();
          this.render();
        }
      });
    });

    this.container.querySelectorAll('[data-equip-amulet-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ok = this.gameState.equipAmulet(
          Number(btn.dataset.equipAmuletIdx),
          btn.dataset.amuletId
        );
        if (ok) {
          soundEngine.playHeal();
          this.onShowToast?.(`Amuleto equipado: ${ITEMS[btn.dataset.amuletId].name}!`);
          this.onQuestProgress?.();
          this.onPartyUpdated?.();
          this.render();
        }
      });
    });

    this.container.querySelectorAll('[data-unequip-amulet]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.gameState.unequipAmulet(Number(btn.dataset.unequipAmulet))) {
          soundEngine.playClick();
          this.onPartyUpdated?.();
          this.render();
        }
      });
    });

    this.container.querySelectorAll('[data-evolve-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = this.gameState.evolveCreature(Number(btn.dataset.evolveIdx), true);
        if (res) {
          soundEngine.playEvolution();
          this.onEvolve?.(res);
          this.onQuestProgress?.();
          this.render();
        }
      });
    });

    this.container.querySelectorAll('[data-candy-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = this.gameState.useXpCandy(
          Number(btn.dataset.candyIdx),
          btn.dataset.candyId
        );
        if (res) {
          if (res.evolvedTo) soundEngine.playEvolution();
          else if (res.leveledUp > 0) soundEngine.playLevelUp();
          else soundEngine.playHeal();
          this.onShowToast?.(
            res.evolvedTo
              ? `✨ ${res.name} evoluiu para ${res.evolvedTo}!`
              : `🍬 ${res.name} ganhou +${res.xpAmount} XP!`
          );
          this.onPartyUpdated?.();
          this.render();
        }
      });
    });

    this.container.querySelectorAll('[data-tm-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = this.gameState.teachTmMove(Number(btn.dataset.tmIdx), btn.dataset.tmId);
        if (!res) return;
        if (res.alreadyKnown) {
          this.onShowToast?.(`${res.name} já conhece ${res.moveName}!`);
          return;
        }
        soundEngine.playQuestComplete();
        this.onShowToast?.(
          `💿 ${res.name} aprendeu ${res.learnedName}${res.replacedName ? ` (substituiu ${res.replacedName})` : ''}!`
        );
        this.onPartyUpdated?.();
        this.render();
      });
    });

    this.container.querySelectorAll('[data-to-storage]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.gameState.movePartyToStorage(Number(btn.dataset.toStorage))) {
          soundEngine.playClick();
          this.onShowToast?.('Enviado para o Pasto Vivo do Acampamento!');
          this.onPartyUpdated?.();
          this.render();
        }
      });
    });

    this.container.querySelectorAll('[data-to-party]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sIdx = Number(btn.dataset.toParty);
        if (this.gameState.party.length < 6) {
          this.gameState.moveStorageToParty(sIdx);
        } else {
          this.gameState.swapPartyAndStorage(this.gameState.party.length - 1, sIdx);
        }
        soundEngine.playClick();
        this.onPartyUpdated?.();
        this.render();
      });
    });

    this.container.querySelectorAll('.dex-card.clickable').forEach((card) => {
      card.addEventListener('click', () => {
        const id = card.dataset.dexId;
        if (id) {
          soundEngine.playClick();
          this.selectedDexId = id;
          this.render();
        }
      });
    });

    const backBtn = this.container.querySelector('#btn-dex-back');
    if (backBtn) {
      backBtn.addEventListener('click', () => {
        soundEngine.playClick();
        this.selectedDexId = null;
        this.render();
      });
    }

    this.container.querySelectorAll('[data-tp]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const wp = WAYPOINTS.find((w) => w.id === btn.dataset.tp);
        if (wp) {
          soundEngine.playClick();
          this.close();
          this.onTeleport?.(wp);
        }
      });
    });

    this.container.querySelectorAll('[data-trade]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tr = this.gameState.executeTrade(btn.dataset.trade);
        if (tr) {
          soundEngine.playHeal();
          const it = ITEMS[tr.resultId];
          this.onShowToast?.(`Troca realizada: ${it.name} x${tr.resultQty}!`);
          this.onPartyUpdated?.();
          this.render();
        }
      });
    });

    const giftBtn = this.container.querySelector('#btn-claim-gift');
    if (giftBtn) {
      giftBtn.addEventListener('click', () => {
        if (this.gameState.claimMerchantGift()) {
          soundEngine.playQuestComplete();
          this.onShowToast?.('Kit do Mestre Kael recebido: +2 Orbes, +1 Poção EP, +1 Antídoto!');
          this.onPartyUpdated?.();
          this.render();
        }
      });
    }

    const towerStartBtn = this.container.querySelector('#btn-start-tower');
    if (towerStartBtn) {
      towerStartBtn.addEventListener('click', () => {
        const wave = this.gameState.towerCurrentWave || 1;
        soundEngine.playClick();
        this.close();
        this.onStartTowerWave?.(wave);
      });
    }

    const towerResetBtn = this.container.querySelector('#btn-reset-tower');
    if (towerResetBtn) {
      towerResetBtn.addEventListener('click', () => {
        soundEngine.playClick();
        this.gameState.towerCurrentWave = 1;
        this.render();
      });
    }

    // Aba Configurações & Transferência de Save
    this.container.querySelectorAll('[data-set-graphics]').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundEngine.playClick();
        this.settings = { ...this.settings, graphics: btn.dataset.setGraphics };
        this.onSettingsChanged?.(this.settings);
        this.render();
      });
    });

    this.container.querySelectorAll('[data-toggle-setting]').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundEngine.playClick();
        const key = btn.dataset.toggleSetting;
        this.settings = { ...this.settings, [key]: !this.settings[key] };
        this.onSettingsChanged?.(this.settings);
        this.render();
      });
    });

    const rngSens = this.container.querySelector('#rng-touch-sens');
    if (rngSens) {
      rngSens.addEventListener('input', () => {
        const val = Number(rngSens.value);
        const lbl = this.container.querySelector('#lbl-touch-sens');
        if (lbl) lbl.textContent = `${val.toFixed(1)}x`;
        this.settings = { ...this.settings, touchSensitivity: val };
        this.onSettingsChanged?.(this.settings);
      });
    }

    const rngVol = this.container.querySelector('#rng-sound-vol');
    if (rngVol) {
      rngVol.addEventListener('input', () => {
        const pct = Number(rngVol.value);
        const lbl = this.container.querySelector('#lbl-sound-vol');
        if (lbl) lbl.textContent = `${pct}%`;
        this.settings = { ...this.settings, soundVolume: pct / 100 };
        this.onSettingsChanged?.(this.settings);
      });
    }

    const toggleTouchBtn = this.container.querySelector('#btn-modal-toggle-touch');
    if (toggleTouchBtn) {
      toggleTouchBtn.addEventListener('click', () => {
        soundEngine.playClick();
        this.onToggleTouch?.();
      });
    }

    const exportBtn = this.container.querySelector('#btn-export-save');
    if (exportBtn) {
      exportBtn.addEventListener('click', () => {
        const code = this.onExportSave?.() || '';
        this.lastExportedCode = code;
        const box = this.container.querySelector('#save-code-box');
        if (box) {
          box.value = code;
          box.select();
        }
        try {
          navigator.clipboard?.writeText?.(code);
        } catch {
          // ignore
        }
        soundEngine.playPickup();
        this.onShowToast?.('Código de Save gerado! Copie e guarde com segurança.');
      });
    }

    const importBtn = this.container.querySelector('#btn-import-save');
    if (importBtn) {
      importBtn.addEventListener('click', () => {
        const raw = this.container.querySelector('#import-code-box')?.value || '';
        const ok = this.onImportSave?.(raw);
        if (ok) {
          soundEngine.playQuestComplete();
          this.close();
        } else {
          soundEngine.playCaptureFail();
          this.onShowToast?.('Código inválido! Verifique se começa com GA4: completo.');
        }
      });
    }
  }
}
