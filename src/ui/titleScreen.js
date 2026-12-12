import { CREATURES_BY_ID } from '../data/creatures.js';
import { ELEMENTS } from '../data/elements.js';
import { soundEngine } from '../audio/soundEngine.js';

/**
 * Tela Inicial & Seleção de Companheiro Inicial sobre a cena 3D dos 3 pedestais (Imagem 1).
 */
export class TitleScreenUI {
  constructor(container, { onSelectStarter, onStartNewGame, onContinueGame }) {
    this.container = container;
    this.onSelectStarter = onSelectStarter;
    this.onStartNewGame = onStartNewGame;
    this.onContinueGame = onContinueGame;
    this.selectedStarter = 'lobo_brasa';
  }

  show(hasSave) {
    this.container.classList.remove('hidden');
    const starters = ['lobo_brasa', 'tartafluxo', 'cervo_folha'];

    this.container.innerHTML = `
      <div class="title-overlay">
        <div class="title-header">
          <div class="title-logo-row">
            <h1 class="title-logo">GUERREIRO<br/>ANIMAIS</h1>
            <span class="beta-badge">BETA 4.0 · MOBILE</span>
          </div>
          <p class="title-subtitle">ESCOLHA SEU COMPANHEIRO</p>
        </div>

        <div class="starter-cards-row">
          ${starters
            .map((id) => {
              const sp = CREATURES_BY_ID[id];
              const el = ELEMENTS[sp.element];
              const active = id === this.selectedStarter ? 'selected' : '';
              return `
                <button class="starter-card ${active} elem-${sp.element}" data-starter="${id}">
                  <div class="sc-icon" style="background:${el.bgTint};border-color:${el.color}">
                    <span>${el.symbol}</span>
                  </div>
                  <div class="sc-elem" style="color:${el.color}">${el.name.toUpperCase()}</div>
                  <div class="sc-name">${sp.name.toUpperCase()}</div>
                  <div class="sc-stats">HP ${sp.baseStats.hp} · ATQ ${sp.baseStats.atk} · VEL ${sp.baseStats.spd}</div>
                </button>
              `;
            })
            .join('')}
        </div>

        <div class="title-actions">
          <button id="btn-play-new" class="btn-play">JOGAR</button>
          ${
            hasSave
              ? '<button id="btn-play-continue" class="btn-continue">CONTINUAR AVENTURA</button>'
              : ''
          }
        </div>

        <div class="title-controls-note">
          WASD / Joystick Mover · R / 🐎 Montar · E Craft · T Equipe · J Missões/Torre · F Interagir
        </div>
      </div>
    `;

    this.container.querySelectorAll('.starter-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundEngine.playClick();
        this.selectedStarter = btn.dataset.starter;
        this.container.querySelectorAll('.starter-card').forEach((c) => c.classList.remove('selected'));
        btn.classList.add('selected');
        this.onSelectStarter?.(this.selectedStarter);
      });
    });

    this.container.querySelector('#btn-play-new').addEventListener('click', () => {
      soundEngine.playClick();
      this.onStartNewGame?.(this.selectedStarter);
    });

    const contBtn = this.container.querySelector('#btn-play-continue');
    if (contBtn) {
      contBtn.addEventListener('click', () => {
        soundEngine.playClick();
        this.onContinueGame?.();
      });
    }
  }

  hide() {
    this.container.classList.add('hidden');
  }
}
