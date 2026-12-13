import { CREATURES_BY_ID, getCreatureDisplayName } from '../data/creatures.js';
import { ELEMENTS, getTypeMultiplier, getEffectivenessLabel } from '../data/elements.js';
import { ITEMS } from '../data/blocks.js';
import { getCreaturePortrait, getItemIcon } from '../graphics/portraits.js';
import { getColossoMove } from '../gameplay/colosso.js';
import { soundEngine } from '../audio/soundEngine.js';
import { computeCaptureChance } from '../gameplay/battleSystem.js';

/**
 * Interface de Batalha RPG por Turnos — Beta 3.0
 * - Banner de Clima Ativo (+15% dano nos elementos do clima)
 * - Suporte a Times de Treinadores Guardiões e Boss Secreto (bolinhas ●/○ de time + bloqueio de captura)
 * - Variantes Luminosas (✦ LUMINOSO), Amuletos e novos itens (Orbe Suprema, Poção EP, Antídoto)
 */
export class BattleUI {
  constructor(container, gameState) {
    this.container = container;
    this.gameState = gameState;
    this.callbacks = {};
    this.currentSubmenu = null;
    this.locked = false;
    this.latestState = null;
    this.floatLayer = null;
  }

  show(params) {
    this.callbacks = {
      onSelectMove: params.onSelectMove,
      onDefend: params.onDefend,
      onActivateColosso: params.onActivateColosso,
      onUseItem: params.onUseItem,
      onSwitchCreature: params.onSwitchCreature,
      onFlee: params.onFlee
    };
    this.currentSubmenu = null;
    this.locked = false;
    this.container.classList.remove('hidden');
    this.update(params);
  }

  hide() {
    this.container.classList.add('hidden');
    this.container.innerHTML = '';
    this.currentSubmenu = null;
    this.floatLayer = null;
  }

  setMenuLocked(val) {
    this.locked = Boolean(val);
    this.container.querySelectorAll('[data-bcmd]').forEach((btn) => {
      btn.disabled = this.locked;
    });
    if (this.latestState) {
      this.renderSubmenuOrMain();
    }
  }

  showCaptureProgress(step, total) {
    const bar = this.container.querySelector('#capture-progress-pill');
    if (bar) {
      bar.classList.remove('hidden');
      bar.querySelector('.cp-text').textContent = `CAPTURANDO... (${step}/${total})`;
      bar.querySelector('.cp-fill').style.width = `${(step / total) * 100}%`;
    }
  }

  hideCaptureProgress() {
    const bar = this.container.querySelector('#capture-progress-pill');
    if (bar) bar.classList.add('hidden');
  }

  spawnFloatingPopup(x, y, text, type = 'damage') {
    if (!this.floatLayer) return;
    const el = document.createElement('div');
    el.className = `battle-float-num ${type}`;
    el.textContent = text;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    this.floatLayer.appendChild(el);
    setTimeout(() => el.remove(), 1050);
  }

  formatStatusBadge(state) {
    if (!state) return '';
    const badges = [];
    if (state.status?.type === 'burn') badges.push('<span class="st-badge burn">QUEIMADURA</span>');
    if (state.status?.type === 'poison') badges.push('<span class="st-badge poison">VENENO</span>');
    if (state.status?.type === 'stun') badges.push('<span class="st-badge stun">ATORDOADO</span>');
    if (state.status?.type === 'freeze') badges.push('<span class="st-badge freeze">CONGELADO</span>');
    if (state.shield) badges.push('<span class="st-badge shield">ESCUDO</span>');
    if (state.atkMult > 1.05) badges.push('<span class="st-badge buff">+ATQ</span>');
    if (state.defMult > 1.05) badges.push('<span class="st-badge buff">+DEF</span>');
    return badges.join('');
  }

  renderTeamDots(remaining, total) {
    if (!total || total <= 1) return '';
    const dots = [];
    const defeated = total - remaining;
    for (let i = 0; i < total; i++) {
      dots.push(`<span class="team-orb-dot ${i < defeated ? 'ko' : 'alive'}">${i < defeated ? '○' : '●'}</span>`);
    }
    return `<span class="trainer-team-dots">${dots.join('')}</span>`;
  }

  update(data) {
    this.latestState = data;
    if (typeof data.locked === 'boolean') this.locked = data.locked;

    const {
      playerCreatures = [],
      playerStates = [],
      activeSlot = 0,
      enemyCreature,
      enemyState,
      isBoss,
      isDoubleBoss,
      isTrainerBattle,
      isRaidBattle,
      raidStars = 0,
      raidShield = 0,
      raidShieldMax = 0,
      trainerName,
      trainerTitle,
      enemyTeamRemaining = 1,
      enemyTeamTotal = 1,
      weather,
      log
    } = data;

    const eSp = CREATURES_BY_ID[enemyCreature.speciesId];
    const eEl = ELEMENTS[eSp.element];
    const eDispName = getCreatureDisplayName(enemyCreature).toUpperCase();
    const eHpPct = Math.max(0, Math.min(100, (enemyCreature.hp / enemyCreature.maxHp) * 100));
    const eEpPct = Math.max(0, Math.min(100, (enemyCreature.ep / enemyCreature.maxEp) * 100));
    const shinyBadge = enemyCreature.shiny ? ' <span class="shiny-pill">✦ LUMINOSO</span>' : '';
    const trainerSub = isTrainerBattle
      ? `<div class="trainer-banner-row">⚔️ <b>${trainerName}</b> · ${trainerTitle} ${this.renderTeamDots(enemyTeamRemaining, enemyTeamTotal)}</div>`
      : '';

    const weatherHTML = weather
      ? `<div id="battle-weather-pill" class="battle-weather-pill" style="border-color:${weather.color}">
           <span>${weather.icon} ${weather.name}</span>
           <em style="color:${weather.color}">${weather.boostText}</em>
         </div>`
      : '';

    const raidShieldHTML =
      isRaidBattle && raidShieldMax > 0
        ? `<div class="raid-shield-row">💎 Escudo de Cristal: ${Array.from({ length: raidShieldMax }, (_, i) =>
            `<span class="rs-pip ${i < raidShield ? 'active' : 'broken'}">${i < raidShield ? '◆' : '◇'}</span>`
          ).join('')}</div>`
        : '';

    const enemyHeaderHTML = isBoss
      ? `
        <div class="boss-hp-banner">
          ${trainerSub}
          <div class="bhb-title">${eEl.symbol} ${eDispName} ★${shinyBadge}${isRaidBattle ? ` <span class="shiny-pill">RAID ${raidStars}★</span>` : ''}</div>
          <div class="bhb-bar-frame">
            <div class="bhb-bar-fill" style="width:${eHpPct}%"></div>
          </div>
          ${raidShieldHTML}
          <div class="bhb-sub">${isRaidBattle ? 'NINHO COLOSSO' : isDoubleBoss ? 'BATALHA 2vBOSS' : 'BOSS'} · Nv.${enemyCreature.level} · HP ${enemyCreature.hp}/${enemyCreature.maxHp} ${this.formatStatusBadge(enemyState)}</div>
        </div>
      `
      : `
        <div class="battle-unit-card enemy-card ${enemyCreature.shiny ? 'shiny-card' : ''}">
          ${trainerSub}
          <div class="buc-header">
            <span class="buc-name">${eDispName}${shinyBadge}</span>
            <span class="buc-lv">Nv. ${enemyCreature.level}</span>
          </div>
          <div class="buc-bars">
            <div class="buc-elem" style="color:${eEl.color}">${eEl.symbol}</div>
            <div class="buc-track-group">
              <div class="buc-track">
                <span class="buc-lbl">HP</span>
                <div class="buc-bar"><div class="hp-fill" style="width:${eHpPct}%"></div></div>
                <span class="buc-val">${enemyCreature.hp}/${enemyCreature.maxHp}</span>
              </div>
              <div class="buc-track">
                <span class="buc-lbl">EP</span>
                <div class="buc-bar"><div class="ep-fill" style="width:${eEpPct}%"></div></div>
                <span class="buc-val">${enemyCreature.ep}</span>
              </div>
            </div>
          </div>
          <div class="buc-badges">${this.formatStatusBadge(enemyState)}</div>
        </div>
      `;

    const playerCardsHTML = playerCreatures
      .map((pc, idx) => {
        if (!pc) return '';
        const pSp = CREATURES_BY_ID[pc.speciesId];
        const pEl = ELEMENTS[pSp.element];
        const pName = getCreatureDisplayName(pc).toUpperCase();
        const pHpPct = Math.max(0, Math.min(100, (pc.hp / pc.maxHp) * 100));
        const pEpPct = Math.max(0, Math.min(100, (pc.ep / pc.maxEp) * 100));
        const activeTurnCls = isDoubleBoss && idx === activeSlot && !this.locked ? 'active-turn' : '';
        const amuletTxt = pc.amuletId && ITEMS[pc.amuletId]
          ? `<span class="st-badge amulet">${ITEMS[pc.amuletId].name}</span>`
          : '';
        const colossoTurns = playerStates[idx]?.colossoTurns || 0;
        const colossoBadge =
          colossoTurns > 0
            ? `<span class="st-badge colosso">⚡ COLOSSO ${colossoTurns}t</span>`
            : '';
        return `
          <div class="battle-unit-card player-card ${activeTurnCls} ${colossoTurns > 0 ? 'colosso-card' : ''} ${pc.shiny ? 'shiny-card' : ''}">
            <div class="buc-header">
              <span class="buc-name">${pc.shiny ? '✦ ' : ''}${pc.evolved ? '✨ ' : ''}${pName}</span>
              <span class="buc-lv">Nv. ${pc.level}</span>
            </div>
            <div class="buc-bars">
              <div class="buc-elem" style="color:${pEl.color}">${pEl.symbol}</div>
              <div class="buc-track-group">
                <div class="buc-track">
                  <span class="buc-lbl">HP</span>
                  <div class="buc-bar"><div class="hp-fill" style="width:${pHpPct}%"></div></div>
                  <span class="buc-val">${pc.hp}/${pc.maxHp}</span>
                </div>
                <div class="buc-track">
                  <span class="buc-lbl">EP</span>
                  <div class="buc-bar"><div class="ep-fill" style="width:${pEpPct}%"></div></div>
                  <span class="buc-val">${pc.ep}/${pc.maxEp}</span>
                </div>
              </div>
            </div>
            <div class="buc-badges">${colossoBadge}${amuletTxt}${this.formatStatusBadge(playerStates[idx])}</div>
          </div>
        `;
      })
      .join('');

    this.container.innerHTML = `
      <div id="battle-float-layer" class="battle-float-layer pointer-events-none"></div>

      ${weatherHTML}
      ${enemyHeaderHTML}

      <div id="capture-progress-pill" class="capture-progress-pill hidden">
        <span class="cp-text">CAPTURANDO...</span>
        <div class="cp-bar"><div class="cp-fill"></div></div>
      </div>

      <div class="battle-bottom-wrap">
        <div class="battle-player-cards-row">${playerCardsHTML}</div>

        <div id="battle-submenu-host"></div>

        <div class="battle-command-bar">
          <div class="battle-log-box" id="battle-log-text">${log}</div>
          <div class="battle-main-buttons">
            <button class="bcmd-btn fight" data-bcmd="moves" ${this.locked ? 'disabled' : ''}>LUTAR</button>
            <button class="bcmd-btn bag" data-bcmd="bag" ${this.locked ? 'disabled' : ''}>MOCHILA</button>
            <button class="bcmd-btn team" data-bcmd="party" ${this.locked ? 'disabled' : ''}>EQUIPE</button>
            <button class="bcmd-btn flee" data-bcmd="flee" ${this.locked ? 'disabled' : ''}>FUGIR</button>
          </div>
        </div>
      </div>
    `;

    this.floatLayer = this.container.querySelector('#battle-float-layer');

    this.container.querySelectorAll('[data-bcmd]').forEach((btn) => {
      btn.addEventListener('click', () => {
        btn.blur();
        if (this.locked) return;
        soundEngine.playClick();
        const cmd = btn.dataset.bcmd;
        if (cmd === 'flee') {
          this.currentSubmenu = null;
          this.callbacks.onFlee?.();
        } else {
          this.currentSubmenu = this.currentSubmenu === cmd ? null : cmd;
          this.renderSubmenuOrMain();
        }
      });
    });

    this.renderSubmenuOrMain();
  }

  renderSubmenuOrMain() {
    const host = this.container.querySelector('#battle-submenu-host');
    if (!host || !this.latestState) return;
    if (this.locked || !this.currentSubmenu) {
      host.innerHTML = '';
      return;
    }

    const {
      playerCreatures = [],
      playerStates = [],
      activeSlot = 0,
      enemyCreature,
      enemyState,
      isBoss,
      isTrainerBattle,
      canColosso = false,
      weather
    } = this.latestState;
    const playerCreature = playerCreatures[activeSlot] || playerCreatures[0];
    const pState = playerStates[activeSlot] || {};
    const pSp = CREATURES_BY_ID[playerCreature.speciesId];
    const eSp = CREATURES_BY_ID[enemyCreature.speciesId];
    const isColossoActive = (pState.colossoTurns || 0) > 0;
    const baseMoves =
      Array.isArray(playerCreature.customMoves) && playerCreature.customMoves.length > 0
        ? playerCreature.customMoves
        : pSp.moves;

    if (this.currentSubmenu === 'moves') {
      host.innerHTML = `
        <div class="battle-submenu moves-wrap">
          ${
            canColosso && !isColossoActive
              ? `<button class="colosso-btn" id="btn-activate-colosso">
                   ⚡ ATIVAR FORMA COLOSSO (3 turnos · +50% HP · Golpes Colosso)
                 </button>`
              : ''
          }
          <div class="moves-grid">
            ${baseMoves
              .map((rawMove, idx) => {
                const m = isColossoActive ? getColossoMove(rawMove, pSp.element) : rawMove;
                const el = ELEMENTS[m.element];
                const mult = m.category === 'attack' ? getTypeMultiplier(m.element, eSp.element) : 1.0;
                const eff = getEffectivenessLabel(mult);
                const weatherBoosted =
                  m.category === 'attack' && weather?.boostedElements?.includes(m.element);
                const noEp = !isColossoActive && playerCreature.ep < m.epCost;
                return `
                  <button class="move-btn ${isColossoActive ? 'colosso-move' : ''}" data-move="${idx}" ${noEp ? 'disabled' : ''} style="border-left:4px solid ${el.color}">
                    <div class="mv-top">
                      <span class="mv-name">${el.symbol} ${m.name}</span>
                      <span class="mv-cost">${isColossoActive ? 'COLOSSO' : m.epCost > 0 ? `${m.epCost} EP` : `+${m.epGain || 18} EP`}</span>
                    </div>
                    <div class="mv-bottom">
                      <span>${isColossoActive ? `${m.power > 0 ? `Poder ${m.power} · ` : ''}${m.description}` : m.power > 0 ? `Poder ${m.power}` : m.category === 'heal' ? 'Cura HP' : 'Suporte'}${
                        weatherBoosted ? ` · <em style="color:${weather.color}">${weather.icon} +15%</em>` : ''
                      }</span>
                      ${eff.text ? `<span class="mv-eff ${eff.tag}">${eff.text}</span>` : ''}
                    </div>
                  </button>
                `;
              })
              .join('')}
          </div>
          <button class="defend-btn" id="btn-defend-turn">
            🛡️ Defender &amp; Recarregar (Ativa Escudo -50% dano e recupera +30 EP)
          </button>
        </div>
      `;

      const colBtn = host.querySelector('#btn-activate-colosso');
      if (colBtn) {
        colBtn.addEventListener('click', (e) => {
          e.currentTarget.blur();
          soundEngine.playClick();
          this.currentSubmenu = null;
          this.callbacks.onActivateColosso?.();
        });
      }

      host.querySelectorAll('[data-move]').forEach((btn) => {
        btn.addEventListener('click', () => {
          btn.blur();
          soundEngine.playClick();
          const idx = Number(btn.dataset.move);
          this.currentSubmenu = null;
          this.callbacks.onSelectMove?.(idx);
        });
      });

      host.querySelector('#btn-defend-turn').addEventListener('click', (e) => {
        e.currentTarget.blur();
        soundEngine.playClick();
        this.currentSubmenu = null;
        this.callbacks.onDefend?.();
      });
      return;
    }

    if (this.currentSubmenu === 'bag') {
      const battleItems = [
        'orb_common',
        'orb_gold',
        'orb_supreme',
        'potion_herb',
        'potion_super',
        'potion_ep',
        'antidote_elem'
      ];
      host.innerHTML = `
        <div class="battle-submenu bag-grid">
          ${battleItems
            .map((id) => {
              const item = ITEMS[id];
              const qty = this.gameState.getItemCount(id);
              const isCapture = item.category === 'capture';
              const blockedByTrainer = isCapture && isTrainerBattle;
              const capChance =
                isCapture && !blockedByTrainer
                  ? Math.round(computeCaptureChance(enemyCreature, enemyState, item, isBoss) * 100)
                  : null;
              const disabled = qty <= 0 || blockedByTrainer;
              return `
                <button class="bag-item-btn" data-item="${id}" ${disabled ? 'disabled' : ''}>
                  <img src="${getItemIcon(id)}" alt="${item.name}" />
                  <div>
                    <div class="bi-name">
                      ${item.name} <span>(x${qty})</span>
                      ${
                        blockedByTrainer
                          ? '<em class="cap-pct-badge blocked">Treinador</em>'
                          : capChance !== null
                            ? `<em class="cap-pct-badge">Chance: ${capChance}%</em>`
                            : ''
                      }
                    </div>
                    <div class="bi-desc">${item.description}</div>
                  </div>
                </button>
              `;
            })
            .join('')}
        </div>
      `;

      host.querySelectorAll('[data-item]').forEach((btn) => {
        btn.addEventListener('click', () => {
          btn.blur();
          soundEngine.playClick();
          const itemId = btn.dataset.item;
          this.currentSubmenu = null;
          this.callbacks.onUseItem?.(itemId);
        });
      });
      return;
    }

    if (this.currentSubmenu === 'party') {
      host.innerHTML = `
        <div class="battle-submenu party-grid">
          ${this.gameState.party
            .map((c, idx) => {
              const sp = CREATURES_BY_ID[c.speciesId];
              const el = ELEMENTS[sp.element];
              const dispName = getCreatureDisplayName(c);
              const fainted = c.hp <= 0;
              return `
                <button class="switch-btn" data-switch="${idx}" ${fainted ? 'disabled' : ''}>
                  <img src="${getCreaturePortrait(c.speciesId, Boolean(c.shiny))}" alt="${dispName}" />
                  <div>
                    <div class="sw-name">${c.shiny ? '✦ ' : ''}${dispName} <small>Nv.${c.level}</small></div>
                    <div class="sw-hp" style="color:${el.color}">${el.symbol} HP ${c.hp}/${c.maxHp} · EP ${c.ep}</div>
                  </div>
                </button>
              `;
            })
            .join('')}
        </div>
      `;

      host.querySelectorAll('[data-switch]').forEach((btn) => {
        btn.addEventListener('click', () => {
          btn.blur();
          soundEngine.playClick();
          const idx = Number(btn.dataset.switch);
          this.currentSubmenu = null;
          this.callbacks.onSwitchCreature?.(idx);
        });
      });
    }
  }
}
