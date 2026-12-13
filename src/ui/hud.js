import { CREATURES_BY_ID, getCreatureDisplayName } from '../data/creatures.js';
import { ELEMENTS } from '../data/elements.js';
import { ITEMS } from '../data/blocks.js';
import { BADGES } from '../data/trainers.js';
import { getCreaturePortrait, getItemIcon } from '../graphics/portraits.js';
import { WORLD_SIZE_X, WORLD_SIZE_Z, WORLD_LANDMARKS } from '../world/worldGen.js';
import { getActiveQuest } from '../gameplay/quests.js';

/**
 * HUD de Exploração 3D — Beta 4.0 Mobile:
 * - Gaveta compacta ☰ Menu no mobile para deixar a cena 3D limpa
 * - Pill de Montaria ativa (#hud-mount-pill) com bônus elemental
 * - Painel de Missão Ativa + Insígnias + Minimapa com Clima/NPCs/Luminosos
 */
export class ExploreHUD {
  constructor(
    container,
    {
      gameState,
      world,
      onSlotSelect,
      onOpenModal,
      onChallengeNearest,
      onToggleCamera,
      onToggleDayNight,
      onToggleMute,
      onToggleTouch,
      onToggleMount
    }
  ) {
    this.container = container;
    this.gameState = gameState;
    this.world = world;
    this.onSlotSelect = onSlotSelect;
    this.onOpenModal = onOpenModal;
    this.onChallengeNearest = onChallengeNearest;
    this.onToggleCamera = onToggleCamera;
    this.onToggleDayNight = onToggleDayNight;
    this.onToggleMute = onToggleMute;
    this.onToggleTouch = onToggleTouch;
    this.onToggleMount = onToggleMount;

    this.rendered = false;
    this.minimapTerrain = null;
    this._lastContextHTML = '';
    this.buildTerrainCache();
  }

  buildTerrainCache() {
    const size = 96;
    const off = document.createElement('canvas');
    off.width = size;
    off.height = size;
    const ctx = off.getContext('2d');
    for (let z = 0; z < WORLD_SIZE_Z; z++) {
      for (let x = 0; x < WORLD_SIZE_X; x++) {
        const biome = this.world.getBiomeAt(x, z);
        const h = this.world.getSurfaceHeight(x, z) - 1;
        const b = this.world.getBlock(x, h, z);
        let col = biome.color;
        if (b === 5) col = '#2a8be2';
        else if (b === 16) col = '#8ce0fc';
        else if (b === 15) col = '#eef6fc';
        else if (b === 19) col = '#ff6b14';
        else if (b === 18) col = '#d94814';
        else if (b === 17) col = '#291b3b';
        else if (b === 4) col = '#e6d69d';
        else if (b === 10 || b === 11) col = '#b0834d';
        ctx.fillStyle = col;
        ctx.fillRect(x, z, 1, 1);
      }
    }
    this.minimapTerrain = off;
  }

  show() {
    if (!this.rendered) {
      this.renderStructure();
      this.rendered = true;
    }
    this.container.classList.remove('hidden');
    this.container.classList.remove('menu-open');
    this.refreshPartyAndHotbar();
  }

  hide() {
    this.container.classList.add('hidden');
    this.container.classList.remove('menu-open');
  }

  renderStructure() {
    this.container.innerHTML = `
      <div class="crosshair">+</div>

      <!-- Painel clicável da Missão Ativa + Insígnias -->
      <div id="hud-quest-box" class="hud-quest-box" title="Clique ou pressione J para abrir Missões, Torre & Loja"></div>

      <!-- Pill de Montaria Ativa -->
      <div id="hud-mount-pill" class="hud-mount-pill hidden"></div>

      <!-- Barra lateral esquerda da equipe -->
      <div id="hud-party-sidebar" class="hud-party-sidebar"></div>

      <!-- Minimapa + Info do Bioma & Clima no canto superior direito -->
      <div class="hud-minimap-box" id="hud-minimap-btn" title="Clique ou pressione B para Mapa & Viagem Rápida">
        <div class="minimap-compass">N</div>
        <canvas id="minimap-canvas" width="126" height="126"></canvas>
        <div class="minimap-meta">
          <div id="hud-biome-name" class="mm-biome">Planície &amp; Acampamento</div>
          <div id="hud-weather-pill" class="mm-weather">☀️ Sol Radiante</div>
          <div id="hud-boss-hint" class="mm-boss">★ Leão-Solar</div>
        </div>
      </div>

      <!-- Banner contextual de interação próximo a criatura, NPC, pasto ou mobília -->
      <div id="hud-context-action" class="hud-context-action hidden"></div>

      <button id="hud-mobile-menu-btn" class="hud-mobile-menu-btn" title="Abrir/Fechar Menu Rápido">☰ Menu</button>

      <div class="hud-bottom-left" id="hud-menu-drawer">
        <button class="hud-key-btn" data-action="modal:craft"><span>E</span> Craft</button>
        <button class="hud-key-btn" data-action="modal:party"><span>T</span> Equipe</button>
        <button class="hud-key-btn" data-action="modal:dex"><span>P</span> Animapedia</button>
        <button class="hud-key-btn" data-action="modal:map"><span>B</span> Mapa</button>
        <button class="hud-key-btn" data-action="modal:quests"><span>J</span> Missões/Torre</button>
        <button class="hud-key-btn" data-action="modal:settings"><span>⚙</span> Config</button>
        <button class="hud-key-btn" data-action="mount"><span>R</span> 🐎 Montar</button>
        <button class="hud-key-btn" data-action="camera"><span>C</span> Câmera</button>
        <button class="hud-key-btn" data-action="daynight"><span>N</span> <em id="hud-phase-label">Dia</em></button>
        <button class="hud-key-btn" data-action="mute"><span>M</span> Som</button>
        <button class="hud-key-btn" data-action="touch"><span>V</span> 📱 Touch</button>
      </div>

      <div class="hud-bottom-center">
        <div class="hud-vitals-row">
          <div class="hud-hearts" title="Vitalidade do Explorador">♥♥♥♥♥♥♥♥♥♥</div>
          <div class="hud-item-title" id="hud-selected-name">Orbe-Totem Dourado</div>
        </div>
        <div id="hud-hotbar" class="hud-hotbar"></div>
      </div>
    `;

    this.container.querySelector('#hud-quest-box').addEventListener('click', (e) => {
      e.stopPropagation();
      this.container.classList.remove('menu-open');
      this.onOpenModal?.('quests');
    });

    this.container.querySelector('#hud-minimap-btn').addEventListener('click', (e) => {
      e.currentTarget.blur();
      this.container.classList.remove('menu-open');
      this.onOpenModal?.('map');
    });

    this.container.querySelector('#hud-mobile-menu-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      e.currentTarget.blur();
      this.container.classList.toggle('menu-open');
    });

    this.container.querySelectorAll('.hud-key-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        btn.blur();
        this.container.classList.remove('menu-open');
        const act = btn.dataset.action;
        if (act.startsWith('modal:')) this.onOpenModal?.(act.split(':')[1]);
        else if (act === 'mount') this.onToggleMount?.();
        else if (act === 'camera') this.onToggleCamera?.();
        else if (act === 'daynight') this.onToggleDayNight?.();
        else if (act === 'mute') this.onToggleMute?.();
        else if (act === 'touch') this.onToggleTouch?.();
      });
    });

    this.container.querySelector('#hud-context-action').addEventListener('click', (e) => {
      e.stopPropagation();
      e.currentTarget.blur();
      this.onChallengeNearest?.();
    });
  }

  refreshPartyAndHotbar() {
    if (!this.rendered) return;

    const questEl = this.container.querySelector('#hud-quest-box');
    if (questEl) {
      const { quest, prog, allDone } = getActiveQuest(this.gameState);
      const earnedBadges = this.gameState.badges || [];
      const badgeStrip = Object.values(BADGES)
        .map((b) => {
          const has = earnedBadges.includes(b.id);
          return `<span class="hq-badge-dot ${has ? 'earned' : ''}" title="${b.name}">${b.symbol}</span>`;
        })
        .join('');
      questEl.innerHTML = `
        <div class="hq-top-row">
          <span class="hq-tag">${allDone ? '🏆 CONQUISTA' : '📜 MISSÃO'}</span>
          <span class="hq-badges-strip">${badgeStrip}</span>
        </div>
        <div class="hq-title">${quest.title} <span>(${prog.current}/${prog.target})</span></div>
        <div class="hq-desc">${quest.description}</div>
        <div class="hq-reward">Recompensa: ${quest.rewardText} · [J] Abrir</div>
      `;
    }

    const partyEl = this.container.querySelector('#hud-party-sidebar');
    partyEl.innerHTML = this.gameState.party
      .map((c, idx) => {
        const sp = CREATURES_BY_ID[c.speciesId];
        const el = ELEMENTS[sp.element];
        const dispName = getCreatureDisplayName(c);
        const hpPct = Math.max(0, Math.min(100, (c.hp / c.maxHp) * 100));
        const hpColor = hpPct > 50 ? '#22c55e' : hpPct > 25 ? '#eab308' : '#ef4444';
        return `
          <div class="party-slot ${idx === 0 ? 'leader' : ''} ${c.shiny ? 'shiny-slot' : ''}" data-party-open="1">
            <img src="${getCreaturePortrait(c.speciesId, Boolean(c.shiny))}" alt="${dispName}" />
            <div class="ps-info">
              <div class="ps-top">
                <span class="ps-name">${c.shiny ? '✦ ' : ''}${c.evolved ? '✨ ' : ''}${dispName}</span>
                <span class="ps-lv">Nv.${c.level}</span>
              </div>
              <div class="ps-bar"><div style="width:${hpPct}%;background:${hpColor}"></div></div>
              <div class="ps-elem" style="color:${el.color}">${el.symbol} ${c.hp}/${c.maxHp}</div>
            </div>
          </div>
        `;
      })
      .join('');

    partyEl.querySelectorAll('[data-party-open]').forEach((el) => {
      el.addEventListener('click', () => this.onOpenModal?.('party'));
    });

    const hotbarEl = this.container.querySelector('#hud-hotbar');
    hotbarEl.innerHTML = this.gameState.hotbar
      .map((itemId, i) => {
        const qty = itemId ? this.gameState.getItemCount(itemId) : 0;
        const selected = i === this.gameState.selectedSlot ? 'selected' : '';
        const item = itemId ? ITEMS[itemId] : null;
        return `
          <button class="hotbar-slot ${selected}" data-slot="${i}" title="${item ? item.name : 'Vazio'}">
            <span class="hs-num">${i + 1}</span>
            ${
              item && qty > 0
                ? `<img src="${getItemIcon(itemId)}" alt="${item.name}" /><span class="hs-qty">${
                    item.category === 'tool' ? '' : qty
                  }</span>`
                : ''
            }
          </button>
        `;
      })
      .join('');

    hotbarEl.querySelectorAll('.hotbar-slot').forEach((slotBtn) => {
      slotBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        slotBtn.blur();
        const idx = Number(slotBtn.dataset.slot);
        this.onSlotSelect?.(idx);
      });
    });

    const selectedId = this.gameState.getSelectedItemId();
    const selItem = selectedId ? ITEMS[selectedId] : null;
    const titleEl = this.container.querySelector('#hud-selected-name');
    if (titleEl) {
      titleEl.textContent = selItem
        ? `${selItem.name}${selItem.category !== 'tool' ? ` (${this.gameState.getItemCount(selectedId)})` : ''}`
        : 'Mão Vazia';
    }
  }

  updateLive({
    playerPos,
    playerYaw,
    biome,
    weather,
    phaseLabel,
    mountBonus,
    nearestWild,
    nearestNpc,
    nearestPet,
    contextHint,
    wildEntities = [],
    npcEntities = [],
    raidDens = []
  }) {
    if (!this.rendered) return;

    const mountPill = this.container.querySelector('#hud-mount-pill');
    if (mountPill) {
      if (mountBonus) {
        mountPill.classList.remove('hidden');
        mountPill.textContent = `🐎 Montado · ${mountBonus.label}`;
      } else {
        mountPill.classList.add('hidden');
      }
    }

    const biomeEl = this.container.querySelector('#hud-biome-name');
    if (biomeEl) biomeEl.textContent = biome.name;

    const weatherEl = this.container.querySelector('#hud-weather-pill');
    if (weatherEl && weather) {
      weatherEl.textContent = `${weather.icon} ${weather.name} (${weather.boostText})`;
      weatherEl.style.color = weather.color;
    }

    const phaseEl = this.container.querySelector('#hud-phase-label');
    if (phaseEl) phaseEl.textContent = phaseLabel;

    const bossDist = Math.round(
      Math.hypot(
        playerPos.x - WORLD_LANDMARKS.volcanoAltar.x,
        playerPos.z - WORLD_LANDMARKS.volcanoAltar.z
      )
    );
    const bossHint = this.container.querySelector('#hud-boss-hint');
    if (bossHint) {
      bossHint.textContent = `★ Leão-Solar: ${bossDist}m (NE)`;
    }

    const ctxEl = this.container.querySelector('#hud-context-action');
    if (ctxEl) {
      let nextHTML = '';
      if (nearestWild) {
        const sp = nearestWild.entity.species;
        const shinyTag = nearestWild.entity.shiny ? '✦ ' : '';
        nextHTML = `<strong>[F]</strong> Desafiar <b>${shinyTag}${sp.name}</b> (Nv.${nearestWild.entity.level})`;
      } else if (nearestNpc) {
        const def = nearestNpc.npc.def;
        nextHTML =
          def.role === 'merchant'
            ? `<strong>[F]</strong> Loja, Torre &amp; Missões com <b>${def.name}</b>`
            : `<strong>[F]</strong> Desafiar <b>${def.name}</b> (${def.title})`;
      } else if (nearestPet) {
        const pet = nearestPet.pet;
        const pName = pet.creatureRef
          ? getCreatureDisplayName(pet.creatureRef)
          : CREATURES_BY_ID[pet.speciesId]?.name || 'Mascote';
        nextHTML =
          pet.petCooldown > 0
            ? `<strong>♥</strong> <b>${pName}</b> descansando (${Math.ceil(pet.petCooldown)}s)`
            : `<strong>[F]</strong> Carinho em <b>${pName}</b> ${pet.isMascot ? '♥' : '(+15 XP)'}`;
      } else if (contextHint) {
        nextHTML = contextHint;
      }

      if (nextHTML) {
        ctxEl.classList.remove('hidden');
        if (this._lastContextHTML !== nextHTML) {
          this._lastContextHTML = nextHTML;
          ctxEl.innerHTML = nextHTML;
        }
      } else {
        this._lastContextHTML = '';
        ctxEl.classList.add('hidden');
      }
    }

    const mm = this.container.querySelector('#minimap-canvas');
    if (mm && this.minimapTerrain) {
      const ctx = mm.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, mm.width, mm.height);

      const viewR = 30;
      const sx = Math.max(0, Math.min(WORLD_SIZE_X - viewR * 2, playerPos.x - viewR));
      const sz = Math.max(0, Math.min(WORLD_SIZE_Z - viewR * 2, playerPos.z - viewR));
      ctx.drawImage(this.minimapTerrain, sx, sz, viewR * 2, viewR * 2, 0, 0, mm.width, mm.height);

      const toMM = (wx, wz) => [
        ((wx - sx) / (viewR * 2)) * mm.width,
        ((wz - sz) / (viewR * 2)) * mm.height
      ];

      for (const npc of npcEntities) {
        const [mx, mz] = toMM(npc.pos.x, npc.pos.z);
        if (mx < 0 || mx > mm.width || mz < 0 || mz > mm.height) continue;
        ctx.save();
        ctx.translate(mx, mz);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = npc.def.isSecretBoss
          ? '#fde047'
          : npc.def.role === 'merchant'
            ? '#38bdf8'
            : '#c084fc';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.2;
        const r = npc.def.isSecretBoss ? 4.2 : 3.2;
        ctx.fillRect(-r, -r, r * 2, r * 2);
        ctx.strokeRect(-r, -r, r * 2, r * 2);
        ctx.restore();
      }

      for (const e of wildEntities) {
        if (!e.active) continue;
        const [mx, mz] = toMM(e.pos.x, e.pos.z);
        if (mx < 0 || mx > mm.width || mz < 0 || mz > mm.height) continue;
        ctx.fillStyle = e.isBoss ? '#facc15' : e.shiny ? '#67e8f9' : '#ffffff';
        ctx.beginPath();
        ctx.arc(mx, mz, e.isBoss ? 4.5 : e.shiny ? 3.5 : 2.5, 0, Math.PI * 2);
        ctx.fill();
        if (e.isBoss || e.shiny) {
          ctx.strokeStyle = e.isBoss ? '#ef4444' : '#facc15';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }

      for (const den of raidDens) {
        if (!den.active) continue;
        const [mx, mz] = toMM(den.pos.x, den.pos.z);
        if (mx < 0 || mx > mm.width || mz < 0 || mz > mm.height) continue;
        ctx.fillStyle = den.def.stars >= 4 ? '#facc15' : '#ec4899';
        ctx.strokeStyle = '#fdf4ff';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(mx, mz, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      const [px, pz] = toMM(playerPos.x, playerPos.z);
      ctx.save();
      ctx.translate(px, pz);
      ctx.rotate(-playerYaw);
      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(4.5, 5);
      ctx.lineTo(0, 2.5);
      ctx.lineTo(-4.5, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }
}
