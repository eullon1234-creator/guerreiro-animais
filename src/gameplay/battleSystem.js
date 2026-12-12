import * as THREE from 'three';
import { CREATURES_BY_ID, createCreatureInstance, getCreatureDisplayName } from '../data/creatures.js';
import { getTypeMultiplier, getEffectivenessLabel, ELEMENTS } from '../data/elements.js';
import { ITEMS } from '../data/blocks.js';
import { BADGES } from '../data/trainers.js';
import {
  createCreatureMesh,
  animateCreature,
  createOrbMesh,
  createNpcVoxelMesh,
  animateNpc
} from '../creatures/creatureModels.js';
import { soundEngine } from '../audio/soundEngine.js';
import { vibrate } from './settings.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Calcula a chance real (0..0.95) de captura com base no HP, bônus do Orbe-Totem e status.
 */
export function computeCaptureChance(enemyCreature, enemyState, item, isBoss = false) {
  if (!enemyCreature || !item) return 0;
  const hpFactor = Math.max(0.18, 1 - enemyCreature.hp / enemyCreature.maxHp);
  const statusBonus = enemyState?.status ? 1.35 : 1.0;
  const bossPenalty = isBoss ? 0.65 : 1.0;
  return Math.min(0.95, Math.max(0.22, hpFactor * (item.captureBonus || 1.0) * statusBonus * bossPenalty + 0.14));
}

/**
 * Sistema de Batalha RPG por Turnos — Beta 4.0 Mobile
 * Suporta Selvagens, Times de Treinadores, Boss Secreto, Torre dos Guerreiros (Ondas Infinitas),
 * Clima Dinâmico (+15% dano) e feedback tátil (vibração mobile).
 */
export class BattleSystem {
  constructor({ scene, camera, world, particles, gameState, battleUI, onBattleEnd }) {
    this.scene = scene;
    this.camera = camera;
    this.world = world;
    this.particles = particles;
    this.gameState = gameState;
    this.battleUI = battleUI;
    this.onBattleEnd = onBattleEnd;

    this.active = false;
    this.busy = false;
    this.arenaGroup = new THREE.Group();
    this.scene.add(this.arenaGroup);

    this.playerActors = [];
    this.playerPositions = [];
    this.playerStates = [];
    this.playerIndices = [];

    this.enemyActor = null;
    this.trainerNpcMesh = null;
    this.wildEntity = null;
    this.trainerEntity = null;
    this.isTrainerBattle = false;
    this.isBoss = false;
    this.enemyTeam = [];
    this.enemyTeamIdx = 0;
    this.enemyInstance = null;
    this.enemyState = null;
    this.weather = null;

    this.isDoubleBoss = false;
    this.activeTurnSlot = 0;
    this.queuedAllyActions = [];

    this.orbMesh = null;
    this.statusTickTimer = 0;
    this.camPos = new THREE.Vector3();
    this.camLook = new THREE.Vector3();
  }

  startBattle(encounter, options = {}) {
    if (this.active) return;
    let alive = this.gameState.getAliveIndices();
    if (alive.length === 0) {
      this.gameState.healAllParty();
      alive = this.gameState.getAliveIndices();
    }

    const isTrainer = Boolean(encounter?.def?.team || options?.trainerEntity);
    const trainerEntity = isTrainer ? (options?.trainerEntity || encounter) : null;
    const wildEntity = isTrainer ? null : (options?.wildEntity || encounter);

    this.active = true;
    this.busy = false;
    this.isTrainerBattle = isTrainer;
    this.trainerEntity = trainerEntity;
    this.wildEntity = wildEntity;
    this.weather = options?.weather || null;
    this.isBoss = isTrainer ? Boolean(trainerEntity.def.isSecretBoss) : Boolean(wildEntity?.isBoss);
    this.isDoubleBoss = Boolean(this.isBoss && alive.length >= 2);
    this.playerIndices = this.isDoubleBoss ? [alive[0], alive[1]] : [alive[0]];
    this.activeTurnSlot = 0;
    this.queuedAllyActions = [];

    if (isTrainer) {
      this.enemyTeam = trainerEntity.def.team.map((spec) => {
        const inst = createCreatureInstance(
          spec.speciesId,
          spec.level,
          Boolean(spec.evolved),
          Boolean(spec.shiny)
        );
        if (this.isBoss) {
          inst.maxHp = Math.round(inst.maxHp * 1.18);
          inst.hp = inst.maxHp;
        }
        return inst;
      });
      this.enemyTeamIdx = 0;
      this.enemyInstance = this.enemyTeam[0];
      if (trainerEntity?.rig?.root) {
        trainerEntity.rig.root.visible = false;
      }
    } else {
      const inst = createCreatureInstance(
        wildEntity.speciesId,
        wildEntity.level,
        false,
        Boolean(wildEntity.shiny)
      );
      if (wildEntity.isBoss) {
        inst.maxHp = Math.round(inst.maxHp * 1.25);
        inst.hp = inst.maxHp;
      }
      this.enemyTeam = [inst];
      this.enemyTeamIdx = 0;
      this.enemyInstance = inst;
      if (wildEntity?.rig?.root) {
        wildEntity.rig.root.visible = false;
      }
    }

    this.gameState.markSeen(this.enemyInstance.speciesId);

    this.playerStates = this.playerIndices.map(() => this.createCombatBuffState());
    this.enemyState = this.createCombatBuffState();

    const rawAnchor = isTrainer ? trainerEntity.pos : wildEntity.pos;
    const basePos = new THREE.Vector3(rawAnchor.x, rawAnchor.y ?? 9, rawAnchor.z);
    const eX = basePos.x;
    const eZ = basePos.z;
    const isAltarBoss = !isTrainer && wildEntity?.isBoss;
    const eY = isAltarBoss ? basePos.y : this.world.getSurfaceHeight(eX, eZ);

    let pX;
    let pZ;
    let dir;
    let bestCamPos = null;

    if (isAltarBoss) {
      pX = eX - 2.0;
      pZ = eZ + 6.4;
      dir = new THREE.Vector3(eX - pX, 0, eZ - pZ).normalize();
    } else {
      let bestScore = -Infinity;
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2 + 0.35;
        const candDir = new THREE.Vector3(Math.cos(ang), 0, Math.sin(ang));
        const cx = Math.max(4, Math.min(91, eX - candDir.x * 4.7));
        const cz = Math.max(4, Math.min(91, eZ - candDir.z * 4.7));
        const cy = this.world.getSurfaceHeight(cx, cz);

        const rightCand = new THREE.Vector3(-candDir.z, 0, candDir.x);
        const camCand = new THREE.Vector3(cx, cy, cz)
          .addScaledVector(candDir, -4.4)
          .addScaledVector(rightCand, 2.5)
          .add(new THREE.Vector3(0, 2.5, 0));

        let score = -Math.abs(cy - eY) * 6;
        for (let t = 0; t <= 10; t++) {
          const frac = t / 10;
          const sx = Math.floor(camCand.x + (eX - camCand.x) * frac);
          const sy = Math.floor(camCand.y + (eY + 1.0 - camCand.y) * frac);
          const sz = Math.floor(camCand.z + (eZ - camCand.z) * frac);
          if (this.world.isSolid(sx, sy, sz) || this.world.isSolid(sx, sy + 1, sz)) {
            score -= 20;
          }
        }
        if (this.world.isSolid(Math.floor(cx), Math.floor(cy + 1), Math.floor(cz))) {
          score -= 30;
        }
        if (score > bestScore) {
          bestScore = score;
          pX = cx;
          pZ = cz;
          dir = candDir;
          bestCamPos = camCand;
        }
      }
    }

    this.enemyPos = new THREE.Vector3(eX, eY, eZ);
    const rightVec = new THREE.Vector3(-dir.z, 0, dir.x);

    if (this.isDoubleBoss) {
      const p1x = pX - rightVec.x * 1.05;
      const p1z = pZ - rightVec.z * 1.05;
      const p2x = pX + rightVec.x * 1.45;
      const p2z = pZ + rightVec.z * 1.45;
      this.playerPositions = [
        new THREE.Vector3(p1x, this.world.getSurfaceHeight(p1x, p1z), p1z),
        new THREE.Vector3(p2x, this.world.getSurfaceHeight(p2x, p2z), p2z)
      ];
    } else {
      const pY = this.world.getSurfaceHeight(pX, pZ);
      this.playerPositions = [new THREE.Vector3(pX, pY, pZ)];
    }

    this.playerActors = [];
    for (let i = 0; i < this.playerIndices.length; i++) {
      this.spawnPlayerActor(i);
    }
    this.spawnEnemyActor();

    this.trainerNpcMesh = null;
    if (isTrainer && trainerEntity?.def?.appearance) {
      const npcRig = createNpcVoxelMesh(trainerEntity.def.appearance);
      const nx = Math.max(3, Math.min(92, eX + dir.x * 2.1));
      const nz = Math.max(3, Math.min(92, eZ + dir.z * 2.1));
      const ny = this.world.getSurfaceHeight(nx, nz);
      npcRig.root.position.set(nx, ny, nz);
      npcRig.root.lookAt(this.playerPositions[0].x, ny, this.playerPositions[0].z);
      this.arenaGroup.add(npcRig.root);
      this.trainerNpcMesh = npcRig;
    }

    const mainPPos = this.playerPositions[0];
    if (bestCamPos && !isAltarBoss) {
      this.camPos.copy(bestCamPos);
      const groundUnderCam = this.world.getSurfaceHeight(this.camPos.x, this.camPos.z);
      if (groundUnderCam - mainPPos.y < 3 && this.camPos.y < groundUnderCam + 1.6) {
        this.camPos.y = groundUnderCam + 1.6;
      }
    } else {
      this.camPos.copy(mainPPos)
        .addScaledVector(dir, this.isBoss ? -5.1 : -4.6)
        .addScaledVector(rightVec, this.isBoss ? 3.1 : 2.75)
        .add(new THREE.Vector3(0, 2.7, 0));

      const groundUnderCam = this.world.getSurfaceHeight(this.camPos.x, this.camPos.z);
      if (this.camPos.y < groundUnderCam + 1.8) {
        this.camPos.y = groundUnderCam + 1.8;
      }
    }

    this.camLook.copy(mainPPos)
      .lerp(this.enemyPos, 0.54)
      .add(new THREE.Vector3(0, this.isBoss ? 0.9 : 0.65, 0));

    soundEngine.playBattleStart();
    vibrate(25);

    const p0Name = getCreatureDisplayName(this.getPlayerCreature(0));
    const eName = getCreatureDisplayName(this.enemyInstance);

    let startLog = `Um ${eName}${this.enemyInstance.shiny ? ' ✦ Luminoso' : ''} selvagem (Nv.${this.enemyInstance.level}) apareceu! Vai, ${p0Name}!`;
    if (isTrainer) {
      startLog = `${trainerEntity.def.name}: "${trainerEntity.def.introQuote}" (${eName} entrou!)`;
    } else if (this.isDoubleBoss) {
      const p1Name = getCreatureDisplayName(this.getPlayerCreature(1));
      startLog = `Encontro Raro 2vBoss! ${p0Name} e ${p1Name} enfrentam ${eName}!`;
    } else if (this.isBoss) {
      startLog = `Encontro Raro! ${eName} bloqueia o Altar Vulcânico!`;
    }

    this.battleUI.show({
      ...this.buildUIPayload(startLog, false),
      onSelectMove: (moveIdx) => this.handlePlayerMove(moveIdx),
      onDefend: () => this.handleDefend(),
      onUseItem: (itemId) => this.handlePlayerItem(itemId),
      onSwitchCreature: (partyIdx) => this.handleSwitchCreature(partyIdx),
      onFlee: () => this.handleFlee()
    });
  }

  buildUIPayload(logText, lockMenu = this.busy) {
    return {
      playerCreatures: this.playerIndices.map((idx) => this.gameState.party[idx]),
      playerStates: this.playerStates,
      activeSlot: this.activeTurnSlot,
      enemyCreature: this.enemyInstance,
      enemyState: this.enemyState,
      isBoss: this.isBoss,
      isDoubleBoss: this.isDoubleBoss,
      isTrainerBattle: this.isTrainerBattle,
      trainerName: this.trainerEntity?.def?.name || '',
      trainerTitle: this.trainerEntity?.def?.title || '',
      enemyTeamRemaining: Math.max(0, this.enemyTeam.length - this.enemyTeamIdx),
      enemyTeamTotal: this.enemyTeam.length,
      weather: this.weather,
      log: logText,
      locked: lockMenu
    };
  }

  createCombatBuffState() {
    return {
      atkMult: 1.0,
      defMult: 1.0,
      spdMult: 1.0,
      accMult: 1.0,
      shield: false,
      status: null,
      animState: 'idle',
      animTime: 0
    };
  }

  getPlayerCreature(slot = 0) {
    return this.gameState.party[this.playerIndices[slot]];
  }

  spawnPlayerActor(slot = 0) {
    if (this.playerActors[slot]) {
      this.arenaGroup.remove(this.playerActors[slot].root);
    }
    const creature = this.getPlayerCreature(slot);
    const rig = createCreatureMesh(
      creature.speciesId,
      0.98,
      Boolean(creature.evolved),
      Boolean(creature.shiny)
    );
    rig.root.position.copy(this.playerPositions[slot]);
    rig.root.lookAt(this.enemyPos.x, this.playerPositions[slot].y, this.enemyPos.z);
    this.arenaGroup.add(rig.root);
    this.playerActors[slot] = rig;
  }

  spawnEnemyActor() {
    if (this.enemyActor) {
      this.arenaGroup.remove(this.enemyActor.root);
    }
    const scale = this.isBoss ? 1.4 : 1.02;
    const rig = createCreatureMesh(
      this.enemyInstance.speciesId,
      scale,
      Boolean(this.enemyInstance.evolved),
      Boolean(this.enemyInstance.shiny)
    );
    rig.root.position.copy(this.enemyPos);
    rig.root.lookAt(this.playerPositions[0].x, this.enemyPos.y, this.playerPositions[0].z);
    this.arenaGroup.add(rig.root);
    this.enemyActor = rig;
  }

  spawnFloatingText(worldPos, text, type = 'damage') {
    const pos = worldPos.clone().add(new THREE.Vector3(0, 1.55, 0));
    pos.project(this.camera);
    if (pos.z > 1) return;
    const sx = (pos.x * 0.5 + 0.5) * window.innerWidth;
    const sy = (-pos.y * 0.5 + 0.5) * window.innerHeight;
    this.battleUI.spawnFloatingPopup(sx, sy, text, type);
  }

  syncUI(logText, lockMenu = this.busy) {
    for (let i = 0; i < this.playerActors.length; i++) {
      const rig = this.playerActors[i];
      const st = this.playerStates[i];
      if (!rig || !st) continue;
      if (rig.shieldAura) rig.shieldAura.visible = Boolean(st.shield);
      if (rig.freezeCage) rig.freezeCage.visible = st.status?.type === 'freeze';
    }
    if (this.enemyActor && this.enemyState) {
      if (this.enemyActor.shieldAura) this.enemyActor.shieldAura.visible = Boolean(this.enemyState.shield);
      if (this.enemyActor.freezeCage) this.enemyActor.freezeCage.visible = this.enemyState.status?.type === 'freeze';
    }

    this.battleUI.update(this.buildUIPayload(logText, lockMenu));
  }

  async handlePlayerMove(moveIdx) {
    if (!this.active || this.busy) return;
    const slot = this.activeTurnSlot;
    const pCreature = this.getPlayerCreature(slot);
    if (!pCreature || pCreature.hp <= 0) return;

    const pSpecies = CREATURES_BY_ID[pCreature.speciesId];
    const move = pSpecies.moves[moveIdx];
    if (!move) return;

    if (pCreature.ep < move.epCost) {
      this.syncUI('Energia insuficiente! Use um golpe básico (+18 EP), Defender (+30 EP) ou Poção de Energia.', false);
      return;
    }

    await this.queueOrExecutePlayerAction({ type: 'move', slot, move });
  }

  async handleDefend() {
    if (!this.active || this.busy) return;
    await this.queueOrExecutePlayerAction({ type: 'defend', slot: this.activeTurnSlot });
  }

  async queueOrExecutePlayerAction(action) {
    if (this.isDoubleBoss && this.activeTurnSlot === 0) {
      const secondAlive = this.getPlayerCreature(1)?.hp > 0;
      if (secondAlive) {
        this.queuedAllyActions = [action];
        this.activeTurnSlot = 1;
        const name2 = getCreatureDisplayName(this.getPlayerCreature(1));
        this.syncUI(`Agora escolha a ação de ${name2}!`, false);
        return;
      }
    }

    const actions = this.isDoubleBoss ? [...this.queuedAllyActions, action] : [action];
    this.queuedAllyActions = [];
    this.activeTurnSlot = 0;

    this.busy = true;
    this.battleUI.setMenuLocked(true);

    await this.resolveRound(actions);
  }

  async resolveRound(playerActions) {
    const eCreature = this.enemyInstance;
    const eSpecies = CREATURES_BY_ID[eCreature.speciesId];
    const enemyMove = this.chooseEnemyMove(eCreature, eSpecies);

    const events = playerActions.map((act) => {
      const c = this.getPlayerCreature(act.slot);
      const st = this.playerStates[act.slot];
      const prio = act.type === 'defend' ? 50 : act.move?.priority ? 200 : 0;
      return { side: 'player', slot: act.slot, action: act, spd: c.spd * st.spdMult + prio };
    });

    events.push({
      side: 'enemy',
      move: enemyMove,
      spd: eCreature.spd * this.enemyState.spdMult + (enemyMove.priority ? 200 : 0)
    });

    events.sort((a, b) => b.spd - a.spd);

    let comboBonus = false;
    if (playerActions.length === 2) {
      const m0 = playerActions[0].move;
      const m1 = playerActions[1].move;
      if (
        m0?.category === 'attack' &&
        m1?.category === 'attack' &&
        m0.element !== 'neutro' &&
        m1.element !== 'neutro' &&
        m0.element !== m1.element
      ) {
        comboBonus = true;
      }
    }

    let attacksDoneByAllies = 0;
    for (const ev of events) {
      if (!this.active) return;
      if (ev.side === 'player') {
        const c = this.getPlayerCreature(ev.slot);
        if (!c || c.hp <= 0) continue;
        if (ev.action.type === 'defend') {
          await this.executeDefend(ev.slot);
        } else {
          attacksDoneByAllies += 1;
          const applyCombo = comboBonus && attacksDoneByAllies === 2;
          await this.executePlayerAttack(ev.slot, ev.action.move, applyCombo);
        }
      } else {
        if (eCreature.hp <= 0) continue;
        await this.executeEnemyAttack(ev.move);
      }
    }

    if (this.active) {
      await this.resolveEndOfRoundStatus();
    }
  }

  chooseEnemyMove(eCreature, eSpecies) {
    const affordable = eSpecies.moves.filter((m) => eCreature.ep >= m.epCost);
    if (affordable.length === 0) return eSpecies.moves[0];
    const attacks = affordable.filter((m) => m.category === 'attack');
    if (attacks.length > 0 && Math.random() < 0.78) {
      return attacks[Math.floor(Math.random() * attacks.length)];
    }
    return affordable[Math.floor(Math.random() * affordable.length)];
  }

  async executeDefend(slot) {
    const c = this.getPlayerCreature(slot);
    const st = this.playerStates[slot];
    const name = getCreatureDisplayName(c);
    st.shield = true;
    const epGain = Math.min(c.maxEp - c.ep, 30);
    c.ep += epGain;
    soundEngine.playHeal();
    this.spawnFloatingText(this.playerPositions[slot], `ESCUDO! +${epGain} EP`, 'heal');
    this.syncUI(`${name} assumiu postura defensiva e recuperou +${epGain} EP!`);
    await sleep(750);
  }

  async executePlayerAttack(slot, move, applyCombo = false) {
    const attacker = this.getPlayerCreature(slot);
    const attState = this.playerStates[slot];
    const attOrigin = this.playerPositions[slot];
    const defender = this.enemyInstance;
    const defState = this.enemyState;
    const defTarget = this.enemyPos;
    const attName = getCreatureDisplayName(attacker);
    const attSpecies = CREATURES_BY_ID[attacker.speciesId];
    const defSpecies = CREATURES_BY_ID[defender.speciesId];
    const defName = getCreatureDisplayName(defender);

    if (attState.status && (attState.status.type === 'stun' || attState.status.type === 'freeze')) {
      const label = attState.status.type === 'freeze' ? 'congelado' : 'atordoado';
      attState.status.turns -= 1;
      if (attState.status.turns <= 0) attState.status = null;
      this.spawnFloatingText(attOrigin, label.toUpperCase(), 'status');
      this.syncUI(`${attName} está ${label} e não pôde agir!`);
      await sleep(850);
      return;
    }

    attacker.ep = Math.max(0, attacker.ep - move.epCost);
    if (move.epGain) attacker.ep = Math.min(attacker.maxEp, attacker.ep + move.epGain);

    this.syncUI(`${attName} usou ${move.name}!`);
    attState.animState = 'attack';
    attState.animTime = 0;
    soundEngine.playAttack(move.element);
    this.particles.emitElementBurst(attOrigin, defTarget, move.element);
    await sleep(460);
    attState.animState = 'idle';

    if (Math.random() > attState.accMult) {
      this.spawnFloatingText(defTarget, 'ERROU!', 'status');
      this.syncUI(`${attName} errou o golpe!`);
      await sleep(700);
      return;
    }

    if (move.category === 'heal') {
      const amount = Math.max(12, Math.round(attacker.maxHp * (move.healPercent || 0.35)));
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + amount);
      soundEngine.playHeal();
      this.spawnFloatingText(attOrigin, `+${amount} HP`, 'heal');
      this.syncUI(`${attName} recuperou ${amount} de HP!`);
      await sleep(780);
      return;
    }

    if (move.category === 'buff') {
      if (move.buff.stat === 'atk') attState.atkMult = Math.min(2.0, attState.atkMult + move.buff.amount);
      if (move.buff.stat === 'def') attState.defMult = Math.min(2.0, attState.defMult + move.buff.amount);
      if (move.buff.stat === 'spd') attState.spdMult = Math.min(2.0, attState.spdMult + move.buff.amount);
      if (move.buff.stat === 'atk_spd') {
        attState.atkMult = Math.min(2.0, attState.atkMult + move.buff.amount);
        attState.spdMult = Math.min(2.0, attState.spdMult + move.buff.amount);
      }
      if (move.buff.shield) attState.shield = true;
      soundEngine.playHeal();
      this.spawnFloatingText(attOrigin, 'FORTALECIDO!', 'heal');
      this.syncUI(`${attName} fortaleceu seus atributos!`);
      await sleep(750);
      return;
    }

    if (move.category === 'debuff') {
      if (move.debuff.stat === 'atk') defState.atkMult = Math.max(0.5, defState.atkMult - move.debuff.amount);
      if (move.debuff.stat === 'def') defState.defMult = Math.max(0.5, defState.defMult - move.debuff.amount);
      if (move.debuff.stat === 'acc') defState.accMult = Math.max(0.6, defState.accMult - move.debuff.amount);
      this.spawnFloatingText(defTarget, '-ATRIBUTO', 'status');
      this.syncUI(`${defName} teve seus atributos reduzidos!`);
      await sleep(750);
      return;
    }

    const mult = getTypeMultiplier(move.element, defSpecies.element);
    const stab = move.element === attSpecies.element ? 1.12 : 1.0;
    const weatherMult = this.weather?.boostedElements?.includes(move.element) ? 1.15 : 1.0;
    const crit = Math.random() < (move.critChance || 0.08) ? 1.45 : 1.0;
    const poisonBonus = move.bonusIfPoisoned && defState.status?.type === 'poison' ? move.bonusIfPoisoned : 1.0;
    const comboMult = applyCombo ? 1.25 : 1.0;
    const shieldMult = defState.shield ? 0.5 : 1.0;
    if (defState.shield) defState.shield = false;

    const atkVal = attacker.atk * attState.atkMult;
    const defVal = Math.max(6, defender.def * defState.defMult);
    const randFactor = 0.92 + Math.random() * 0.16;

    const rawDamage =
      (move.power * 0.42 * (atkVal / defVal) + 6) *
      mult *
      stab *
      weatherMult *
      crit *
      poisonBonus *
      comboMult *
      shieldMult *
      randFactor;

    const damage = Math.max(4, Math.round(rawDamage));
    defender.hp = Math.max(0, defender.hp - damage);

    defState.animState = 'hit';
    defState.animTime = 0;
    soundEngine.playHit(mult);
    if (crit > 1.1 || mult > 1.05) vibrate(25);

    const eff = getEffectivenessLabel(mult);
    const popLabel = applyCombo
      ? `COMBO! -${damage}`
      : crit > 1.1
        ? `CRÍTICO! -${damage}`
        : `-${damage}`;
    const popType = mult > 1.05 || applyCombo || crit > 1.1 ? 'super' : 'damage';
    this.spawnFloatingText(defTarget, popLabel, popType);

    const comboTxt = applyCombo ? ' COMBO ELEMENTAL (+25%)!' : '';
    const weatherTxt = weatherMult > 1.05 ? ' Clima +15%!' : '';
    const critTxt = crit > 1.1 ? ' Acerto Crítico!' : '';
    const effTxt = eff.text ? ` ${eff.text}` : '';
    this.syncUI(`${attName} causou ${damage} de dano!${effTxt}${critTxt}${weatherTxt}${comboTxt}`);
    await sleep(540);
    defState.animState = 'idle';

    if (defender.hp > 0 && move.statusEffect && !defState.status) {
      if (Math.random() < move.statusEffect.chance) {
        defState.status = { type: move.statusEffect.type, turns: move.statusEffect.duration };
        const statusNames = {
          burn: 'Queimadura',
          poison: 'Veneno',
          stun: 'Atordoamento',
          freeze: 'Congelamento'
        };
        this.spawnFloatingText(defTarget, statusNames[move.statusEffect.type].toUpperCase(), 'status');
        this.syncUI(`${defName} sofreu ${statusNames[move.statusEffect.type]}!`);
        await sleep(620);
      }
    }

    if (defender.hp <= 0) {
      await this.handleEnemyDefeated(false);
    }
  }

  async executeEnemyAttack(move) {
    const attacker = this.enemyInstance;
    const attState = this.enemyState;
    const attSpecies = CREATURES_BY_ID[attacker.speciesId];
    const attName = getCreatureDisplayName(attacker);

    if (attState.status && (attState.status.type === 'stun' || attState.status.type === 'freeze')) {
      const label = attState.status.type === 'freeze' ? 'congelado' : 'atordoado';
      attState.status.turns -= 1;
      if (attState.status.turns <= 0) attState.status = null;
      this.spawnFloatingText(this.enemyPos, label.toUpperCase(), 'status');
      this.syncUI(`${attName} está ${label} e não pôde agir!`);
      await sleep(850);
      return;
    }

    attacker.ep = Math.max(0, attacker.ep - move.epCost);
    if (move.epGain) attacker.ep = Math.min(attacker.maxEp, attacker.ep + move.epGain);

    const aliveSlots = this.playerIndices
      .map((_, i) => i)
      .filter((i) => this.getPlayerCreature(i)?.hp > 0);
    if (aliveSlots.length === 0) return;

    const targetSlots = move.id === 'supernova' && aliveSlots.length > 1
      ? aliveSlots
      : [aliveSlots[Math.floor(Math.random() * aliveSlots.length)]];

    this.syncUI(`${attName} usou ${move.name}!`);
    attState.animState = 'attack';
    attState.animTime = 0;
    soundEngine.playAttack(move.element);
    for (const ts of targetSlots) {
      this.particles.emitElementBurst(this.enemyPos, this.playerPositions[ts], move.element);
    }
    await sleep(460);
    attState.animState = 'idle';

    if (Math.random() > attState.accMult) {
      this.spawnFloatingText(this.playerPositions[targetSlots[0]], 'ESQUIVOU!', 'heal');
      this.syncUI(`${attName} errou o golpe!`);
      await sleep(700);
      return;
    }

    if (move.category === 'buff') {
      if (move.buff.stat === 'def') attState.defMult = Math.min(2.0, attState.defMult + move.buff.amount);
      if (move.buff.stat === 'atk') attState.atkMult = Math.min(2.0, attState.atkMult + move.buff.amount);
      if (move.buff.stat === 'spd') attState.spdMult = Math.min(2.0, attState.spdMult + move.buff.amount);
      if (move.buff.stat === 'atk_spd') {
        attState.atkMult = Math.min(2.0, attState.atkMult + move.buff.amount);
        attState.spdMult = Math.min(2.0, attState.spdMult + move.buff.amount);
      }
      if (move.buff.shield) attState.shield = true;
      soundEngine.playHeal();
      this.spawnFloatingText(this.enemyPos, 'FORTALECIDO!', 'status');
      this.syncUI(`${attName} fortaleceu seus atributos!`);
      await sleep(750);
      return;
    }

    if (move.category === 'heal') {
      const amount = Math.max(12, Math.round(attacker.maxHp * (move.healPercent || 0.35)));
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + amount);
      soundEngine.playHeal();
      this.spawnFloatingText(this.enemyPos, `+${amount} HP`, 'heal');
      this.syncUI(`${attName} recuperou ${amount} de HP!`);
      await sleep(750);
      return;
    }

    if (move.category === 'debuff') {
      const defState = this.playerStates[targetSlots[0]];
      const defName = getCreatureDisplayName(this.getPlayerCreature(targetSlots[0]));
      if (move.debuff.stat === 'atk') defState.atkMult = Math.max(0.5, defState.atkMult - move.debuff.amount);
      if (move.debuff.stat === 'def') defState.defMult = Math.max(0.5, defState.defMult - move.debuff.amount);
      if (move.debuff.stat === 'acc') defState.accMult = Math.max(0.6, defState.accMult - move.debuff.amount);
      this.spawnFloatingText(this.playerPositions[targetSlots[0]], '-ATRIBUTO', 'status');
      this.syncUI(`${defName} teve seus atributos reduzidos!`);
      await sleep(750);
      return;
    }

    for (const ts of targetSlots) {
      const defender = this.getPlayerCreature(ts);
      const defState = this.playerStates[ts];
      const defSpecies = CREATURES_BY_ID[defender.speciesId];
      const defName = getCreatureDisplayName(defender);

      const mult = getTypeMultiplier(move.element, defSpecies.element);
      const stab = move.element === attSpecies.element ? 1.12 : 1.0;
      const weatherMult = this.weather?.boostedElements?.includes(move.element) ? 1.15 : 1.0;
      const aoeScale = targetSlots.length > 1 ? 0.65 : 1.0;
      const shieldMult = defState.shield ? 0.5 : 1.0;
      if (defState.shield) defState.shield = false;

      const atkVal = attacker.atk * attState.atkMult;
      const defVal = Math.max(6, defender.def * defState.defMult);
      const randFactor = 0.92 + Math.random() * 0.16;

      const rawDamage =
        (move.power * 0.42 * (atkVal / defVal) + 6) *
        mult *
        stab *
        weatherMult *
        aoeScale *
        shieldMult *
        randFactor;

      const damage = Math.max(4, Math.round(rawDamage));
      defender.hp = Math.max(0, defender.hp - damage);

      defState.animState = 'hit';
      defState.animTime = 0;
      soundEngine.playHit(mult);
      vibrate(20);
      this.spawnFloatingText(this.playerPositions[ts], `-${damage}`, 'damage');

      const eff = getEffectivenessLabel(mult);
      this.syncUI(`${attName} acertou ${defName} (-${damage} HP)!${eff.text ? ` ${eff.text}` : ''}`);
      await sleep(500);
      defState.animState = 'idle';

      if (defender.hp > 0 && move.statusEffect && !defState.status) {
        if (Math.random() < move.statusEffect.chance) {
          defState.status = { type: move.statusEffect.type, turns: move.statusEffect.duration };
        }
      }

      if (defender.hp <= 0) {
        await this.handlePlayerCreatureFainted(ts);
        if (!this.active) return;
      }
    }
  }

  async resolveEndOfRoundStatus() {
    for (let i = 0; i < this.playerIndices.length; i++) {
      const c = this.getPlayerCreature(i);
      const st = this.playerStates[i];
      if (!this.active || !c || c.hp <= 0 || !st.status) continue;
      if (st.status.type === 'burn' || st.status.type === 'poison') {
        const dot = Math.max(4, Math.round(c.maxHp * 0.08));
        c.hp = Math.max(0, c.hp - dot);
        this.spawnFloatingText(this.playerPositions[i], `-${dot}`, 'status');
        this.syncUI(`${getCreatureDisplayName(c)} perdeu ${dot} HP por ${st.status.type === 'burn' ? 'Queimadura' : 'Veneno'}!`);
        await sleep(600);
        st.status.turns -= 1;
        if (st.status.turns <= 0) st.status = null;
        if (c.hp <= 0) {
          await this.handlePlayerCreatureFainted(i);
          if (!this.active) return;
        }
      }
    }

    if (this.active && this.enemyInstance.hp > 0 && this.enemyState.status) {
      const st = this.enemyState.status;
      if (st.type === 'burn' || st.type === 'poison') {
        const dot = Math.max(4, Math.round(this.enemyInstance.maxHp * 0.08));
        this.enemyInstance.hp = Math.max(0, this.enemyInstance.hp - dot);
        this.spawnFloatingText(this.enemyPos, `-${dot}`, 'status');
        const name = getCreatureDisplayName(this.enemyInstance);
        this.syncUI(`${name} perdeu ${dot} HP por ${st.type === 'burn' ? 'Queimadura' : 'Veneno'}!`);
        await sleep(600);
        st.turns -= 1;
        if (st.turns <= 0) this.enemyState.status = null;
        if (this.enemyInstance.hp <= 0) {
          await this.handleEnemyDefeated(false);
          if (!this.active) return;
        }
      }
    }

    if (this.active) {
      if (this.getPlayerCreature(0)?.hp <= 0 && this.playerIndices.length > 1) {
        this.activeTurnSlot = 1;
      } else {
        this.activeTurnSlot = 0;
      }
      this.busy = false;
      const activeName = getCreatureDisplayName(this.getPlayerCreature(this.activeTurnSlot));
      this.syncUI(
        this.isDoubleBoss ? `Escolha a ação de ${activeName}!` : 'Escolha a próxima ação!',
        false
      );
    }
  }

  async handlePlayerItem(itemId) {
    if (!this.active || this.busy) return;
    const item = ITEMS[itemId];
    if (!item || this.gameState.getItemCount(itemId) <= 0) return;

    const slot = this.activeTurnSlot;
    const pCreature = this.getPlayerCreature(slot);
    const pName = getCreatureDisplayName(pCreature);
    const eSpecies = CREATURES_BY_ID[this.enemyInstance.speciesId];

    if (item.category === 'heal') {
      this.busy = true;
      this.battleUI.setMenuLocked(true);
      this.gameState.consumeItem(itemId, 1);
      const before = pCreature.hp;
      pCreature.hp = Math.min(pCreature.maxHp, pCreature.hp + item.healAmount);
      const gained = pCreature.hp - before;
      soundEngine.playHeal();
      this.spawnFloatingText(this.playerPositions[slot], `+${gained} HP`, 'heal');
      this.syncUI(`Usou ${item.name}! ${pName} recuperou ${gained} HP!`);
      await sleep(800);

      await this.executeEnemyAttack(this.chooseEnemyMove(this.enemyInstance, eSpecies));
      if (this.active) await this.resolveEndOfRoundStatus();
      return;
    }

    if (item.category === 'ep_heal') {
      this.busy = true;
      this.battleUI.setMenuLocked(true);
      this.gameState.consumeItem(itemId, 1);
      const before = pCreature.ep;
      pCreature.ep = Math.min(pCreature.maxEp, pCreature.ep + item.epAmount);
      const gained = pCreature.ep - before;
      soundEngine.playHeal();
      this.spawnFloatingText(this.playerPositions[slot], `+${gained} EP`, 'heal');
      this.syncUI(`Usou ${item.name}! ${pName} recuperou +${gained} de Energia!`);
      await sleep(800);

      await this.executeEnemyAttack(this.chooseEnemyMove(this.enemyInstance, eSpecies));
      if (this.active) await this.resolveEndOfRoundStatus();
      return;
    }

    if (item.category === 'cure') {
      this.busy = true;
      this.battleUI.setMenuLocked(true);
      this.gameState.consumeItem(itemId, 1);
      if (this.playerStates[slot]) this.playerStates[slot].status = null;
      const before = pCreature.hp;
      pCreature.hp = Math.min(pCreature.maxHp, pCreature.hp + (item.healAmount || 20));
      const gained = pCreature.hp - before;
      soundEngine.playHeal();
      this.spawnFloatingText(this.playerPositions[slot], `PURIFICADO! +${gained}`, 'heal');
      this.syncUI(`${item.name} curou status negativos e +${gained} HP de ${pName}!`);
      await sleep(800);

      await this.executeEnemyAttack(this.chooseEnemyMove(this.enemyInstance, eSpecies));
      if (this.active) await this.resolveEndOfRoundStatus();
      return;
    }

    if (item.category === 'capture') {
      if (this.isTrainerBattle) {
        this.syncUI('Não é possível capturar o Guerreiro de outro Treinador!', false);
        return;
      }
      this.busy = true;
      this.battleUI.setMenuLocked(true);
      this.queuedAllyActions = [];
      this.activeTurnSlot = 0;
      await this.attemptCapture(item);
    }
  }

  async attemptCapture(item) {
    this.gameState.consumeItem(item.id, 1);
    const eCreature = this.enemyInstance;
    const eSpecies = CREATURES_BY_ID[eCreature.speciesId];
    const orbTier = item.orbTier || (item.id === 'orb_gold' ? 'gold' : 'common');

    this.syncUI(`Você lançou ${item.name} em ${eSpecies.name}!`);
    soundEngine.playOrbThrow();

    const orb = createOrbMesh(orbTier, 0.36);
    const startPos = this.playerPositions[0].clone().add(new THREE.Vector3(0, 1.3, 0));
    orb.position.copy(startPos);
    this.arenaGroup.add(orb);
    this.orbMesh = orb;

    const targetPos = this.enemyPos.clone().add(new THREE.Vector3(0, 1.15, 0));
    for (let i = 1; i <= 16; i++) {
      const t = i / 16;
      orb.position.lerpVectors(startPos, targetPos, t);
      orb.position.y += Math.sin(t * Math.PI) * 1.6;
      orb.rotation.y += 0.35;
      await sleep(24);
    }

    this.particles.emitCaptureRings(this.enemyPos, false);

    const chance = computeCaptureChance(eCreature, this.enemyState, item, this.isBoss);
    const success = Math.random() < chance;
    const shakes = success ? 3 : Math.random() < 0.5 ? 2 : 1;

    for (let s = 1; s <= shakes; s++) {
      soundEngine.playOrbShake(s);
      vibrate(14);
      this.battleUI.showCaptureProgress(s, 3);
      this.syncUI(`Capturando ${eSpecies.name}... (${s}/3)`);
      for (let k = 0; k < 10; k++) {
        orb.rotation.z = Math.sin((k / 10) * Math.PI * 2) * 0.45;
        orb.rotation.y += 0.2;
        await sleep(45);
      }
      this.particles.emitCaptureRings(this.enemyPos, false);
      await sleep(240);
    }

    this.battleUI.hideCaptureProgress();

    if (success) {
      soundEngine.playCaptureSuccess();
      vibrate([30, 50, 80]);
      this.particles.emitCaptureRings(this.enemyPos, true);
      if (this.enemyActor) this.enemyActor.root.visible = false;
      this.spawnFloatingText(this.enemyPos, 'CAPTURADO!', 'heal');
      this.syncUI(`Sucesso! ${eSpecies.name}${eCreature.shiny ? ' ✦ Luminoso' : ''} foi capturado!`);
      await sleep(1050);
      this.arenaGroup.remove(orb);
      this.orbMesh = null;

      const dest = this.gameState.addCreatureToTeamOrStorage(eCreature);
      await this.handleEnemyDefeated(true, dest);
    } else {
      soundEngine.playCaptureFail();
      this.arenaGroup.remove(orb);
      this.orbMesh = null;
      this.spawnFloatingText(this.enemyPos, 'ESCAPOU!', 'status');
      this.syncUI(`Oh não! ${eSpecies.name} escapou do Orbe-Totem!`);
      await sleep(800);

      const enemyMove = this.chooseEnemyMove(eCreature, eSpecies);
      await this.executeEnemyAttack(enemyMove);
      if (this.active) await this.resolveEndOfRoundStatus();
    }
  }

  async handleSwitchCreature(newPartyIdx) {
    if (!this.active || this.busy) return;
    if (this.playerIndices.includes(newPartyIdx)) return;
    const next = this.gameState.party[newPartyIdx];
    if (!next || next.hp <= 0) return;

    this.busy = true;
    this.battleUI.setMenuLocked(true);
    const slot = this.activeTurnSlot;
    this.playerIndices[slot] = newPartyIdx;
    this.playerStates[slot] = this.createCombatBuffState();
    this.spawnPlayerActor(slot);

    this.syncUI(`Você enviou ${getCreatureDisplayName(next)} para a batalha!`);
    await sleep(750);

    const eSpecies = CREATURES_BY_ID[this.enemyInstance.speciesId];
    await this.executeEnemyAttack(this.chooseEnemyMove(this.enemyInstance, eSpecies));
    if (this.active) await this.resolveEndOfRoundStatus();
  }

  async handleFlee() {
    if (!this.active || this.busy) return;
    this.busy = true;
    this.battleUI.setMenuLocked(true);
    const chance = this.isTrainerBattle ? 0.45 : this.isBoss ? 0.55 : 0.85;
    if (Math.random() < chance) {
      this.syncUI('Você recuou com segurança para a exploração 3D!');
      await sleep(700);
      this.endBattle({ outcome: 'fled', wildEntity: this.wildEntity, trainerEntity: this.trainerEntity });
    } else {
      this.syncUI('Não conseguiu fugir!');
      await sleep(650);
      const eSpecies = CREATURES_BY_ID[this.enemyInstance.speciesId];
      await this.executeEnemyAttack(this.chooseEnemyMove(this.enemyInstance, eSpecies));
      if (this.active) await this.resolveEndOfRoundStatus();
    }
  }

  async handlePlayerCreatureFainted(slot) {
    const fallenName = getCreatureDisplayName(this.getPlayerCreature(slot));
    this.syncUI(`${fallenName} foi derrotado!`);
    if (this.playerActors[slot]) this.playerActors[slot].root.visible = false;
    await sleep(850);

    const reserveIdx = this.gameState.party.findIndex(
      (c, idx) => c.hp > 0 && !this.playerIndices.includes(idx)
    );

    if (reserveIdx !== -1) {
      this.playerIndices[slot] = reserveIdx;
      this.playerStates[slot] = this.createCombatBuffState();
      this.spawnPlayerActor(slot);
      this.syncUI(`Vai, ${getCreatureDisplayName(this.getPlayerCreature(slot))}! Assuma a luta!`);
      await sleep(800);
      return;
    }

    const anyAliveInField = this.playerIndices.some((idx) => this.gameState.party[idx]?.hp > 0);
    if (!anyAliveInField) {
      this.syncUI('Toda sua equipe caiu! Voltando ao Acampamento para recuperação...');
      await sleep(1200);
      this.gameState.healAllParty();
      this.endBattle({ outcome: 'defeat', wildEntity: this.wildEntity, trainerEntity: this.trainerEntity });
    }
  }

  async handleEnemyDefeated(wasCaptured, storageDest = 'party') {
    if (!wasCaptured && this.isTrainerBattle && this.enemyTeamIdx + 1 < this.enemyTeam.length) {
      const defeatedName = getCreatureDisplayName(this.enemyInstance);
      const koXp = Math.round(24 + this.enemyInstance.level * 7);

      for (let i = 0; i < this.playerIndices.length; i++) {
        const c = this.getPlayerCreature(i);
        if (!c || c.hp <= 0) continue;
        const { leveledUp, evolvedTo } = this.gameState.grantXp(c, koXp);
        if (leveledUp > 0) {
          soundEngine.playLevelUp();
          this.particles.emitLevelUp(this.playerPositions[i]);
        }
        if (evolvedTo) {
          soundEngine.playEvolution();
          this.spawnPlayerActor(i);
        }
      }

      this.syncUI(`${defeatedName} foi derrotado! (+${koXp} XP)`);
      await sleep(750);

      this.enemyTeamIdx += 1;
      this.enemyInstance = this.enemyTeam[this.enemyTeamIdx];
      this.enemyState = this.createCombatBuffState();
      this.gameState.markSeen(this.enemyInstance.speciesId);
      this.spawnEnemyActor();

      const nextName = getCreatureDisplayName(this.enemyInstance);
      this.syncUI(`${this.trainerEntity.def.name} enviou ${nextName} (Nv.${this.enemyInstance.level})!`);
      await sleep(850);
      return;
    }

    await this.handleVictory(wasCaptured, storageDest);
  }

  async handleVictory(wasCaptured, storageDest = 'party') {
    const eName = getCreatureDisplayName(this.enemyInstance);
    const trainerBonus = this.isTrainerBattle ? (this.trainerEntity.def.xpBonus || 70) : 0;
    const xpReward =
      Math.round((26 + this.enemyInstance.level * 9) * (this.isBoss ? 2.1 : 1.0)) + trainerBonus;

    this.gameState.battlesWon += 1;
    if (!this.isTrainerBattle && this.wildEntity?.isBoss) {
      this.gameState.questFlags.defeatedBoss = true;
    }

    const messages = [];
    for (let i = 0; i < this.playerIndices.length; i++) {
      const c = this.getPlayerCreature(i);
      if (!c || c.hp <= 0) continue;
      if (this.playerStates[i]) this.playerStates[i].animState = 'celebrate';
      const { leveledUp, evolvedTo } = this.gameState.grantXp(c, xpReward);
      if (leveledUp > 0) {
        soundEngine.playLevelUp();
        this.particles.emitLevelUp(this.playerPositions[i]);
        messages.push(`${getCreatureDisplayName(c)} subiu para o Nv.${c.level}!`);
      }
      if (evolvedTo) {
        soundEngine.playEvolution();
        this.spawnPlayerActor(i);
        messages.push(`INCRÍVEL! Evoluiu para ${evolvedTo}!`);
      }
    }

    if (this.isTrainerBattle && this.trainerEntity?.isTowerWave) {
      const wave = this.trainerEntity.waveNumber;
      const coinsGained = 15 * wave;
      this.gameState.towerBestWave = Math.max(this.gameState.towerBestWave || 0, wave);
      this.gameState.towerCurrentWave = wave + 1;
      this.gameState.towerCoins = (this.gameState.towerCoins || 0) + coinsGained;
      this.gameState.questFlags.clearedTowerWave = true;

      const rewardId = wave % 5 === 0 ? 'orb_supreme' : wave % 2 === 0 ? 'orb_gold' : 'item_crystal';
      this.gameState.addItem(rewardId, 1);
      const rwName = ITEMS[rewardId]?.name || rewardId;

      this.syncUI(`${this.trainerEntity.def.victoryQuote} (+${xpReward} XP)`);
      messages.push(`🏟️ Onda ${wave} vencida! +${coinsGained} Moedas da Torre & +1 ${rwName}!`);
    } else if (this.isTrainerBattle) {
      const def = this.trainerEntity.def;
      const firstClear = !this.gameState.defeatedTrainers.includes(def.id);
      if (firstClear) this.gameState.defeatedTrainers.push(def.id);
      if (def.isSecretBoss) this.gameState.questFlags.defeatedSecretBoss = true;

      const gotBadge = def.badgeId ? this.gameState.grantBadge(def.badgeId) : false;
      const rewards = firstClear ? def.firstReward || [] : def.rematchReward || [];
      const rewardNames = [];
      for (const rw of rewards) {
        this.gameState.addItem(rw.itemId, rw.qty);
        const it = ITEMS[rw.itemId];
        if (it) rewardNames.push(`${it.name} x${rw.qty}`);
      }

      this.syncUI(`${def.name}: "${def.victoryQuote}" (+${xpReward} XP!)`);
      if (gotBadge && BADGES[def.badgeId]) {
        messages.unshift(`🏅 Conquistou ${BADGES[def.badgeId].symbol} ${BADGES[def.badgeId].name}!`);
      }
      if (rewardNames.length > 0) {
        messages.push(`Recompensa: ${rewardNames.join(', ')}`);
      }
    } else if (wasCaptured) {
      const destMsg =
        storageDest === 'party'
          ? 'adicionado à sua Equipe Ativa'
          : 'enviado ao Pasto / Depósito do Acampamento';
      this.syncUI(`${eName} foi ${destMsg}! +${xpReward} XP!`);
    } else {
      this.syncUI(`Vitória! ${eName} foi derrotado! +${xpReward} XP!`);
    }

    for (const msg of messages) {
      await sleep(800);
      this.syncUI(msg);
    }

    await sleep(1050);
    this.endBattle({
      outcome: wasCaptured ? 'captured' : 'victory',
      wildEntity: this.wildEntity,
      trainerEntity: this.trainerEntity
    });
  }

  endBattle(result) {
    this.active = false;
    this.busy = false;
    while (this.arenaGroup.children.length > 0) {
      this.arenaGroup.remove(this.arenaGroup.children[0]);
    }
    this.playerActors = [];
    this.playerStates = [];
    this.playerPositions = [];
    this.enemyActor = null;
    this.trainerNpcMesh = null;
    this.battleUI.hide();
    this.onBattleEnd({
      ...result,
      isTrainerBattle: this.isTrainerBattle
    });
  }

  update(dt, time) {
    if (!this.active) return;

    this.camera.position.lerp(this.camPos, Math.min(1, dt * 6));
    this.camera.lookAt(this.camLook);

    this.statusTickTimer -= dt;
    const emitTick = this.statusTickTimer <= 0;
    if (emitTick) this.statusTickTimer = 0.25;

    for (let i = 0; i < this.playerActors.length; i++) {
      const actor = this.playerActors[i];
      const st = this.playerStates[i];
      if (actor && st) {
        st.animTime += dt;
        animateCreature(actor, dt, st.animState, st.animTime);
        if (emitTick && st.status && (st.status.type === 'burn' || st.status.type === 'poison' || st.status.type === 'stun')) {
          this.particles.emitStatusTick(this.playerPositions[i], st.status.type);
        }
      }
    }

    if (this.enemyActor && this.enemyState) {
      this.enemyState.animTime += dt;
      animateCreature(this.enemyActor, dt, this.enemyState.animState, this.enemyState.animTime);
      if (emitTick && this.enemyState.status && (this.enemyState.status.type === 'burn' || this.enemyState.status.type === 'poison' || this.enemyState.status.type === 'stun')) {
        this.particles.emitStatusTick(this.enemyPos, this.enemyState.status.type);
      }
    }

    if (this.trainerNpcMesh) {
      animateNpc(this.trainerNpcMesh, dt);
    }

    if (this.orbMesh) {
      this.orbMesh.rotation.y += dt * 3;
    }
    void time;
  }
}
