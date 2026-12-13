/**
 * Controles Virtuais Touch / Mobile Profissionais — Beta 4.0 Mobile
 * - Joystick esquerdo flutuante com Auto-Sprint (ao empurrar >85% para frente)
 * - Arrasto de câmera na tela
 * - Botões direitos ergonômicos: Interagir [F] pulsante, Minerar contínuo (segurar),
 *   Construir/Usar Blueprint, Montar/Desmontar (🐎) e Pular/Planar.
 */
export class TouchControlsUI {
  constructor(
    container,
    { player, onInteract, onPrimary, onSecondary, onMiningHold, onToggleMount, onWhistle, onToggleCrouch }
  ) {
    this.container = container;
    this.player = player;
    this.onInteract = onInteract;
    this.onPrimary = onPrimary;
    this.onSecondary = onSecondary;
    this.onMiningHold = onMiningHold;
    this.onToggleMount = onToggleMount;
    this.onWhistle = onWhistle;
    this.onToggleCrouch = onToggleCrouch;

    const isTouchDevice =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(pointer: coarse)')?.matches ||
        ('ontouchstart' in window && window.innerWidth <= 1024));

    this.userEnabled = Boolean(isTouchDevice);
    this.modeAllows = false;
    this.joyTouchId = null;
    this.lookTouchId = null;
    this.pinchDist = null;
    this.lastLookPos = { x: 0, y: 0 };
    this.joyOrigin = { cx: 0, cy: 0 };

    this.render();
    this.bindEvents();
    this.syncVisibility();
  }

  render() {
    this.container.innerHTML = `
      <div class="tc-joy-zone pointer-events-auto" id="tc-joy-zone" aria-label="Área do Joystick">
        <div class="tc-joystick-base" id="tc-joy-base">
          <div class="tc-joystick-knob" id="tc-joy-knob"></div>
        </div>
      </div>

      <div class="tc-actions-cluster pointer-events-auto">
        <div class="tc-actions-row">
          <button class="tc-btn tc-sub" id="tc-btn-whistle" title="Assobiar para chamar criaturas [Q]">🎵</button>
          <button class="tc-btn tc-sub" id="tc-btn-crouch" title="Modo Furtivo / Agachar [Z]">🥷</button>
          <button class="tc-btn tc-mount" id="tc-btn-mount" title="Montar no Líder [R]">🐎</button>
          <button class="tc-btn tc-interact" id="tc-btn-interact" title="Interagir / Desafiar [F]">⚔️ F</button>
        </div>
        <div class="tc-actions-row">
          <button class="tc-btn tc-mine" id="tc-btn-mine" title="Segure para Minerar">⛏</button>
          <button class="tc-btn tc-place" id="tc-btn-place" title="Construir / Blueprint / Item">🧱</button>
        </div>
        <button class="tc-btn tc-jump" id="tc-btn-jump" title="Pular / Planar">▲ Pular</button>
      </div>
    `;

    this.joyZone = this.container.querySelector('#tc-joy-zone');
    this.joyBase = this.container.querySelector('#tc-joy-base');
    this.joyKnob = this.container.querySelector('#tc-joy-knob');
    this.interactBtn = this.container.querySelector('#tc-btn-interact');
    this.mountBtn = this.container.querySelector('#tc-btn-mount');
    this.crouchBtn = this.container.querySelector('#tc-btn-crouch');
  }

  setInteractReady(ready) {
    if (!this.interactBtn) return;
    this.interactBtn.classList.toggle('ready', Boolean(ready));
  }

  setMountedState(mounted) {
    if (!this.mountBtn) return;
    this.mountBtn.classList.toggle('active', Boolean(mounted));
  }

  setCrouchState(crouching) {
    if (!this.crouchBtn) return;
    this.crouchBtn.classList.toggle('active', Boolean(crouching));
  }

  bindEvents() {
    const updateJoy = (clientX, clientY) => {
      const maxR = 44;
      let dx = clientX - this.joyOrigin.cx;
      let dy = clientY - this.joyOrigin.cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }
      this.joyKnob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
      const nx = dx / maxR;
      const ny = dy / maxR;
      this.player.touchMove.strafe = nx;
      this.player.touchMove.forward = -ny;
      const sprint = -ny > 0.84;
      this.player.touchMove.sprint = sprint;
      this.joyBase.classList.toggle('sprinting', sprint);
    };

    const resetJoy = () => {
      this.joyTouchId = null;
      this.joyBase.style.left = '';
      this.joyBase.style.top = '';
      this.joyBase.classList.remove('floating', 'sprinting');
      this.joyKnob.style.transform = 'translate(0px, 0px)';
      this.player.touchMove.strafe = 0;
      this.player.touchMove.forward = 0;
      this.player.touchMove.sprint = false;
    };

    this.joyZone.addEventListener(
      'touchstart',
      (e) => {
        e.preventDefault();
        e.stopPropagation();
        const t = e.changedTouches[0];
        if (!t) return;
        this.joyTouchId = t.identifier;
        const zRect = this.joyZone.getBoundingClientRect();
        const pad = 54;
        const localX = Math.max(pad, Math.min(zRect.width - pad, t.clientX - zRect.left));
        const localY = Math.max(pad, Math.min(zRect.height - pad, t.clientY - zRect.top));
        this.joyOrigin = { cx: zRect.left + localX, cy: zRect.top + localY };
        this.joyBase.classList.add('floating');
        this.joyBase.style.left = `${localX}px`;
        this.joyBase.style.top = `${localY}px`;
        updateJoy(t.clientX, t.clientY);
      },
      { passive: false }
    );

    this.joyZone.addEventListener(
      'touchmove',
      (e) => {
        if (this.joyTouchId === null) return;
        for (const t of e.changedTouches) {
          if (t.identifier === this.joyTouchId) {
            e.preventDefault();
            e.stopPropagation();
            updateJoy(t.clientX, t.clientY);
          }
        }
      },
      { passive: false }
    );

    const endJoy = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === this.joyTouchId) {
          e.preventDefault();
          resetJoy();
        }
      }
    };
    this.joyZone.addEventListener('touchend', endJoy, { passive: false });
    this.joyZone.addEventListener('touchcancel', endJoy, { passive: false });

    // Arrastar dedo no canvas para girar câmera e pinça de 2 dedos para zoom no mobile
    this.player.canvas.addEventListener(
      'touchstart',
      (e) => {
        if (!this.userEnabled || !this.modeAllows) return;
        if (e.touches.length === 2) {
          this.pinchDist = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
          );
          this.lookTouchId = null;
          return;
        }
        const t = e.changedTouches[0];
        if (!t) return;
        this.lookTouchId = t.identifier;
        this.lastLookPos = { x: t.clientX, y: t.clientY };
      },
      { passive: true }
    );

    this.player.canvas.addEventListener(
      'touchmove',
      (e) => {
        if (!this.userEnabled || !this.modeAllows) return;
        if (e.touches.length === 2 && this.pinchDist !== null) {
          const nextDist = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
          );
          const diff = this.pinchDist - nextDist;
          this.pinchDist = nextDist;
          this.player.adjustZoom(diff * 0.018);
          return;
        }
        if (this.lookTouchId === null) return;
        for (const t of e.changedTouches) {
          if (t.identifier === this.lookTouchId) {
            const dx = t.clientX - this.lastLookPos.x;
            const dy = t.clientY - this.lastLookPos.y;
            this.lastLookPos = { x: t.clientX, y: t.clientY };
            this.player.applyLookDelta(dx, dy);
          }
        }
      },
      { passive: true }
    );

    const endLook = (e) => {
      if (e.touches.length < 2) {
        this.pinchDist = null;
      }
      for (const t of e.changedTouches) {
        if (t.identifier === this.lookTouchId) {
          this.lookTouchId = null;
        }
      }
    };
    this.player.canvas.addEventListener('touchend', endLook, { passive: true });
    this.player.canvas.addEventListener('touchcancel', endLook, { passive: true });

    // Pular (suporta segurar para planar com Falcão-Trovão)
    const jumpBtn = this.container.querySelector('#tc-btn-jump');
    const setJump = (val) => {
      this.player.touchMove.jump = val;
    };
    jumpBtn.addEventListener('touchstart', (e) => {
      e.preventDefault();
      e.stopPropagation();
      setJump(true);
    }, { passive: false });
    jumpBtn.addEventListener('touchend', (e) => {
      e.preventDefault();
      setJump(false);
    }, { passive: false });
    jumpBtn.addEventListener('touchcancel', () => setJump(false), { passive: true });
    jumpBtn.addEventListener('mousedown', (e) => {
      e.stopPropagation();
      setJump(true);
    });
    window.addEventListener('mouseup', () => setJump(false));

    // Minerar contínuo ao segurar ⛏
    const mineBtn = this.container.querySelector('#tc-btn-mine');
    mineBtn.addEventListener('touchstart', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.onMiningHold?.(true);
    }, { passive: false });
    const stopMine = (e) => {
      e?.preventDefault?.();
      this.onMiningHold?.(false);
    };
    mineBtn.addEventListener('touchend', stopMine, { passive: false });
    mineBtn.addEventListener('touchcancel', stopMine, { passive: false });
    mineBtn.addEventListener('mousedown', (e) => {
      e.stopPropagation();
      this.onMiningHold?.(true);
    });
    window.addEventListener('mouseup', () => this.onMiningHold?.(false));
    mineBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      mineBtn.blur();
    });

    const bindTap = (sel, fn) => {
      const btn = this.container.querySelector(sel);
      btn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        e.stopPropagation();
        fn?.();
      }, { passive: false });
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        btn.blur();
        fn?.();
      });
    };

    bindTap('#tc-btn-interact', this.onInteract);
    bindTap('#tc-btn-place', this.onSecondary);
    bindTap('#tc-btn-mount', this.onToggleMount);
    bindTap('#tc-btn-whistle', this.onWhistle);
    bindTap('#tc-btn-crouch', this.onToggleCrouch);
  }

  setEnabled(val) {
    this.userEnabled = Boolean(val);
    if (!this.userEnabled) {
      this.player.touchMove.forward = 0;
      this.player.touchMove.strafe = 0;
      this.player.touchMove.jump = false;
      this.player.touchMove.sprint = false;
    }
    this.syncVisibility();
    return this.userEnabled;
  }

  toggle() {
    return this.setEnabled(!this.userEnabled);
  }

  setModeVisible(allowed) {
    this.modeAllows = Boolean(allowed);
    if (!this.modeAllows) {
      this.player.touchMove.forward = 0;
      this.player.touchMove.strafe = 0;
      this.player.touchMove.jump = false;
      this.player.touchMove.sprint = false;
      this.onMiningHold?.(false);
    }
    this.syncVisibility();
  }

  syncVisibility() {
    if (this.userEnabled && this.modeAllows) {
      this.container.classList.remove('hidden');
    } else {
      this.container.classList.add('hidden');
    }
  }
}
