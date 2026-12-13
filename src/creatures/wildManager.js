import * as THREE from 'three';
import { CREATURES_BY_ID, getCreatureDisplayName } from '../data/creatures.js';
import { ELEMENTS } from '../data/elements.js';
import { createCreatureMesh, animateCreature } from './creatureModels.js';
import { WORLD_LANDMARKS, WORLD_SIZE_X, WORLD_SIZE_Z } from '../world/worldGen.js';

/**
 * Gerencia todas as criaturas 3D no mundo aberto:
 * - Os 10 Guerreiros Animais selvagens em seus biomas (com variantes Luminosas / Shiny ~8%)
 * - O Mini-Chefe Leão-Solar no altar das Ruínas Vulcânicas
 * - O Pasto Vivo no cercado do acampamento mostrando criaturas reais do Depósito com interação [F]
 */

const SPAWN_DEFINITIONS = [
  // Planície / Acampamento redor
  { speciesId: 'lobo_brasa', x: 60, z: 54, level: 5, radius: 5 },
  { speciesId: 'javali_ferro', x: 64, z: 75, level: 6, radius: 5 },
  { speciesId: 'lobo_brasa', x: 66, z: 42, level: 7, radius: 6 },

  // Floresta Oeste
  { speciesId: 'cervo_folha', x: 20, z: 58, level: 5, radius: 6 },
  { speciesId: 'cervo_folha', x: 16, z: 72, level: 6, radius: 5 },
  { speciesId: 'raposa_sombra', x: 18, z: 50, level: 8, radius: 6, nocturnalBoost: true },
  { speciesId: 'raposa_sombra', x: 14, z: 64, level: 9, radius: 6, nocturnalBoost: true },

  // Rio & Pântano
  { speciesId: 'tartafluxo', x: 38, z: 48, level: 5, radius: 4 },
  { speciesId: 'sapo_veneno', x: 28, z: 46, level: 6, radius: 5 },
  { speciesId: 'sapo_veneno', x: 37, z: 36, level: 7, radius: 5 },

  // Lago Gelado Noroeste
  { speciesId: 'pinguim_gladiador', x: 20, z: 24, level: 8, radius: 5 },
  { speciesId: 'pinguim_gladiador', x: 26, z: 18, level: 9, radius: 5 },

  // Montanha Rochosa Leste/Sudeste
  { speciesId: 'ursopedra', x: 74, z: 62, level: 9, radius: 5 },
  { speciesId: 'ursopedra', x: 80, z: 74, level: 10, radius: 4 },
  { speciesId: 'javali_ferro', x: 68, z: 72, level: 7, radius: 5 },
  { speciesId: 'falcao_trovao', x: 35, z: 54, level: 7, radius: 7 },
  { speciesId: 'falcao_trovao', x: 72, z: 52, level: 9, radius: 7 },

  // Ruínas Vulcânicas — Mini-Chefe Leão-Solar no altar (76, 12, 18)
  {
    speciesId: 'leao_solar',
    x: WORLD_LANDMARKS.volcanoAltar.x + 0.5,
    z: WORLD_LANDMARKS.volcanoAltar.z + 0.5,
    level: 12,
    radius: 0.6,
    isBoss: true,
    fixedY: 12
  }
];

export class WildManager {
  constructor(scene, world, labelsLayer) {
    this.scene = scene;
    this.world = world;
    this.labelsLayer = labelsLayer;
    this.entities = [];
    this.campPets = [];
    this.globalEncounterCooldown = 0;
    this.group = new THREE.Group();
    this.group.name = 'WildCreatures';
    this.scene.add(this.group);

    this.spawnInitialCreatures();
    this.syncCampPasture([]);
  }

  spawnInitialCreatures() {
    const shinyFlags = SPAWN_DEFINITIONS.map((def) => !def.isBoss && Math.random() < 0.08);
    if (!shinyFlags.some(Boolean)) {
      // Garante pelo menos 1 criatura Luminosa visível no mundo ao iniciar
      const nonBossIndices = SPAWN_DEFINITIONS.map((d, i) => (!d.isBoss ? i : -1)).filter((i) => i >= 0);
      if (nonBossIndices.length > 0) {
        const pick = nonBossIndices[Math.floor(Math.random() * Math.min(6, nonBossIndices.length))];
        shinyFlags[pick] = true;
      }
    }
    SPAWN_DEFINITIONS.forEach((def, idx) => {
      this.createWildEntity(def, shinyFlags[idx]);
    });
  }

  formatWildLabelHTML(entity) {
    const { species, level, isBoss, shiny } = entity;
    const elInfo = ELEMENTS[species.element];
    return `
      <div class="wl-state-badge hidden"></div>
      <div class="wl-name">${isBoss ? '★ ' : ''}${shiny ? '✦ ' : ''}${species.name} <span class="wl-lv">Nv.${level}</span>${
        shiny ? ' <em class="wl-shiny-tag">LUMINOSO</em>' : ''
      }</div>
      <div class="wl-meta">
        <span class="wl-elem" style="color:${elInfo.color}">${elInfo.symbol} ${elInfo.name}</span>
        <span class="wl-hp-bar"><i></i></span>
      </div>
      <div class="wl-prompt hidden">[F] Desafiar</div>
    `;
  }

  createWildEntity(def, forceShiny = false) {
    const species = CREATURES_BY_ID[def.speciesId];
    const isShiny = Boolean(forceShiny);
    const scale = def.isBoss ? 1.45 : 0.96;
    const rig = createCreatureMesh(def.speciesId, scale, false, isShiny);
    const y = def.fixedY !== undefined ? def.fixedY : this.world.getSurfaceHeight(def.x, def.z);
    rig.root.position.set(def.x, y, def.z);
    this.group.add(rig.root);

    const labelEl = document.createElement('div');
    labelEl.className = `world-label ${def.isBoss ? 'boss-label' : ''} ${isShiny ? 'shiny-label' : ''}`.trim();

    const entity = {
      id: `wild_${def.speciesId}_${Math.random().toString(36).slice(2, 7)}`,
      def,
      speciesId: def.speciesId,
      species,
      level: def.level,
      isBoss: Boolean(def.isBoss),
      shiny: isShiny,
      rig,
      homeX: def.x,
      homeZ: def.z,
      radius: def.radius,
      pos: rig.root.position,
      targetX: def.x,
      targetZ: def.z,
      waitTimer: Math.random() * 2,
      respawnTimer: 0,
      encounterCooldown: 0,
      whistleTimer: 0,
      aiState: 'wander',
      active: true,
      labelEl
    };

    labelEl.innerHTML = this.formatWildLabelHTML(entity);
    this.labelsLayer.appendChild(labelEl);
    this.entities.push(entity);
  }

  /**
   * Pasto Vivo: mostra até 6 criaturas reais do Depósito do jogador dentro do cercado,
   * ou 2 mascotes amigáveis quando o depósito ainda está vazio.
   */
  syncCampPasture(storageCreatures = []) {
    for (const old of this.campPets) {
      if (old.rig?.root) this.group.remove(old.rig.root);
      if (old.labelEl) old.labelEl.remove();
    }
    this.campPets = [];

    const bounds = WORLD_LANDMARKS.pastureBounds || { minX: 52.8, maxX: 56.2, minZ: 50.8, maxZ: 54.2 };
    const entries =
      storageCreatures.length > 0
        ? storageCreatures.slice(0, 6).map((c) => ({
            speciesId: c.speciesId,
            evolved: Boolean(c.evolved),
            shiny: Boolean(c.shiny),
            creatureRef: c,
            isMascot: false
          }))
        : [
            { speciesId: 'cervo_folha', evolved: false, shiny: false, creatureRef: null, isMascot: true },
            { speciesId: 'javali_ferro', evolved: false, shiny: false, creatureRef: null, isMascot: true }
          ];

    entries.forEach((item, idx) => {
      const rig = createCreatureMesh(item.speciesId, 0.84, item.evolved, item.shiny);
      const px = bounds.minX + 0.55 + (idx % 3) * 1.1;
      const pz = bounds.minZ + 0.75 + Math.floor(idx / 3) * 1.65;
      const py = this.world.getSurfaceHeight(px, pz);
      rig.root.position.set(px, py, pz);
      rig.root.rotation.y = (idx % 2 === 0 ? 0.65 : -0.85);
      this.group.add(rig.root);

      const dispName = item.creatureRef
        ? getCreatureDisplayName(item.creatureRef)
        : CREATURES_BY_ID[item.speciesId]?.name || item.speciesId;

      const labelEl = document.createElement('div');
      labelEl.className = 'world-label pasture-label';
      labelEl.innerHTML = `
        <div class="wl-name">♥ ${item.shiny ? '✦ ' : ''}${dispName}</div>
        <div class="wl-meta">
          <span class="wl-elem" style="color:#86efac">${
            item.isMascot ? 'Mascote do Pasto' : `Nv.${item.creatureRef.level} · Pasto`
          }</span>
        </div>
        <div class="wl-prompt hidden">[F] Carinho (+15 XP)</div>
      `;
      this.labelsLayer.appendChild(labelEl);

      this.campPets.push({
        rig,
        pos: rig.root.position,
        targetX: px,
        targetZ: pz,
        waitTimer: 1 + idx * 0.7,
        speciesId: item.speciesId,
        evolved: item.evolved,
        shiny: item.shiny,
        creatureRef: item.creatureRef,
        isMascot: item.isMascot,
        petCooldown: 0,
        labelEl
      });
    });
  }

  getNearestPasturePet(playerPos, maxDist = 4.2) {
    let best = null;
    let bestDist = maxDist;
    for (const pet of this.campPets) {
      const d = pet.pos.distanceTo(playerPos);
      if (d < bestDist) {
        bestDist = d;
        best = pet;
      }
    }
    return best ? { pet: best, dist: bestDist } : null;
  }

  petPastureCreature(pet, gameState) {
    if (!pet) return null;
    if (pet.petCooldown > 0) {
      return { onCooldown: true, remaining: Math.ceil(pet.petCooldown) };
    }

    pet.petCooldown = 25;
    if (pet.isMascot || !pet.creatureRef) {
      return {
        isMascot: true,
        name: CREATURES_BY_ID[pet.speciesId]?.name || 'Mascote'
      };
    }

    const res = gameState.grantXp(pet.creatureRef, 15);
    if (res.evolvedTo) {
      const prevPos = pet.pos.clone();
      const prevRot = pet.rig.root.rotation.y;
      this.group.remove(pet.rig.root);
      pet.evolved = true;
      pet.rig = createCreatureMesh(pet.speciesId, 0.84, true, Boolean(pet.creatureRef.shiny));
      pet.rig.root.position.copy(prevPos);
      pet.rig.root.rotation.y = prevRot;
      this.group.add(pet.rig.root);
      pet.pos = pet.rig.root.position;
    }

    const dispName = getCreatureDisplayName(pet.creatureRef);
    const nameEl = pet.labelEl?.querySelector('.wl-name');
    const elemEl = pet.labelEl?.querySelector('.wl-elem');
    if (nameEl) nameEl.textContent = `♥ ${pet.creatureRef.shiny ? '✦ ' : ''}${dispName}`;
    if (elemEl) elemEl.textContent = `Nv.${pet.creatureRef.level} · Pasto`;

    return {
      isMascot: false,
      name: dispName,
      xpGained: 15,
      leveledUp: res.leveledUp,
      evolvedTo: res.evolvedTo
    };
  }

  markDefeated(entity) {
    entity.active = false;
    entity.rig.root.visible = false;
    entity.labelEl.classList.add('hidden');
    entity.respawnTimer = entity.isBoss ? 45 : 22;
    entity.aiState = 'wander';
  }

  setFleeGrace(entity = null, seconds = 2.8) {
    this.globalEncounterCooldown = Math.max(this.globalEncounterCooldown, seconds);
    if (entity) {
      entity.encounterCooldown = 4.5;
      entity.aiState = 'wander';
    }
  }

  triggerWhistle(playerPos, radius = 18) {
    let reacted = 0;
    for (const e of this.entities) {
      if (!e.active || e.isBoss) continue;
      if (e.pos.distanceTo(playerPos) <= radius) {
        e.whistleTimer = 4.5;
        e.targetX = playerPos.x;
        e.targetZ = playerPos.z;
        reacted += 1;
      }
    }
    return reacted;
  }

  setEntityBadge(entity, badgeType) {
    const badgeEl = entity.labelEl?.querySelector('.wl-state-badge');
    if (!badgeEl) return;
    if (!badgeType) {
      badgeEl.classList.add('hidden');
      badgeEl.className = 'wl-state-badge hidden';
      badgeEl.textContent = '';
      return;
    }
    badgeEl.className = `wl-state-badge state-${badgeType}`;
    badgeEl.textContent =
      badgeType === 'chase'
        ? '!'
        : badgeType === 'flee'
          ? '!?'
          : badgeType === 'whistle'
            ? '🎵'
            : '?';
  }

  getNearestWild(playerPos, maxDist = 5.5) {
    let best = null;
    let bestDist = maxDist;
    for (const e of this.entities) {
      if (!e.active) continue;
      const d = e.pos.distanceTo(playerPos);
      if (d < bestDist) {
        bestDist = d;
        best = e;
      }
    }
    return best ? { entity: best, dist: bestDist } : null;
  }

  getBossEntity() {
    return this.entities.find((e) => e.isBoss);
  }

  hasLineOfSight(fromPos, toPos) {
    const dx = toPos.x - fromPos.x;
    const dy = toPos.y - fromPos.y;
    const dz = toPos.z - fromPos.z;
    const dist = Math.hypot(dx, dy, dz);
    const steps = Math.ceil(dist * 2.2);
    for (let i = 2; i < steps - 1; i++) {
      const t = i / steps;
      const bx = Math.floor(fromPos.x + dx * t);
      const by = Math.floor(fromPos.y + dy * t);
      const bz = Math.floor(fromPos.z + dz * t);
      if (this.world.isOpaque(bx, by, bz)) return false;
    }
    return true;
  }

  projectLabel(labelEl, worldPos, playerPos, camera, maxRange, promptDist, hideLabels, battleActive, heightOffset = 2.0) {
    const dist = worldPos.distanceTo(playerPos);
    if (hideLabels || battleActive || dist > maxRange) {
      labelEl.classList.add('hidden');
      return false;
    }

    const losTarget = new THREE.Vector3(worldPos.x, worldPos.y + 1.1, worldPos.z);
    if (!this.hasLineOfSight(camera.position, losTarget)) {
      labelEl.classList.add('hidden');
      return false;
    }

    const worldHead = new THREE.Vector3(worldPos.x, worldPos.y + heightOffset, worldPos.z);
    worldHead.project(camera);
    if (worldHead.z > 1) {
      labelEl.classList.add('hidden');
      return false;
    }

    const width = window.innerWidth;
    const height = window.innerHeight;
    const sx = (worldHead.x * 0.5 + 0.5) * width;
    const sy = (-worldHead.y * 0.5 + 0.5) * height;
    if (sx < -60 || sx > width + 60 || sy < -40 || sy > height + 40) {
      labelEl.classList.add('hidden');
      return false;
    }

    labelEl.classList.remove('hidden');
    labelEl.style.transform = `translate(-50%, -100%) translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;

    const promptEl = labelEl.querySelector('.wl-prompt');
    if (promptEl) {
      if (dist < promptDist) promptEl.classList.remove('hidden');
      else promptEl.classList.add('hidden');
    }
    return true;
  }

  update(dt, playerPos, camera, isNight, battleActive, hideLabels = false, opts = {}) {
    const stealth = Boolean(opts?.stealth);
    const canTriggerEncounter = Boolean(opts?.canTriggerEncounter);
    if (this.globalEncounterCooldown > 0) {
      this.globalEncounterCooldown = Math.max(0, this.globalEncounterCooldown - dt);
    }
    let contactEncounter = null;
    const bounds = WORLD_LANDMARKS.pastureBounds || { minX: 52.8, maxX: 56.2, minZ: 50.8, maxZ: 54.2 };

    // Animar e movimentar suavemente os moradores do Pasto Vivo
    for (const pet of this.campPets) {
      if (pet.petCooldown > 0) {
        pet.petCooldown = Math.max(0, pet.petCooldown - dt);
      }
      if (!battleActive) {
        pet.waitTimer -= dt;
        const dTarget = Math.hypot(pet.targetX - pet.pos.x, pet.targetZ - pet.pos.z);
        if (dTarget > 0.2) {
          const dx = (pet.targetX - pet.pos.x) / dTarget;
          const dz = (pet.targetZ - pet.pos.z) / dTarget;
          pet.pos.x += dx * 0.9 * dt;
          pet.pos.z += dz * 0.9 * dt;
          pet.pos.y = this.world.getSurfaceHeight(pet.pos.x, pet.pos.z);
          pet.rig.root.rotation.y = Math.atan2(dx, dz);
          animateCreature(pet.rig, dt, 'walk');
        } else {
          animateCreature(pet.rig, dt, 'idle');
          if (pet.waitTimer <= 0) {
            pet.targetX = bounds.minX + 0.4 + Math.random() * (bounds.maxX - bounds.minX - 0.8);
            pet.targetZ = bounds.minZ + 0.4 + Math.random() * (bounds.maxZ - bounds.minZ - 0.8);
            pet.waitTimer = 2.5 + Math.random() * 3.0;
          }
        }
      }

      if (pet.labelEl) {
        const promptEl = pet.labelEl.querySelector('.wl-prompt');
        if (promptEl) {
          promptEl.textContent =
            pet.petCooldown > 0
              ? `⏳ Carinho em ${Math.ceil(pet.petCooldown)}s`
              : pet.isMascot
                ? '[F] Fazer Carinho ♥'
                : '[F] Carinho (+15 XP)';
        }
        this.projectLabel(pet.labelEl, pet.pos, playerPos, camera, 11, 4.2, hideLabels, battleActive, 1.75);
      }
    }

    for (const e of this.entities) {
      if (!e.active) {
        e.respawnTimer -= dt;
        if (e.respawnTimer <= 0) {
          e.active = true;
          const newShiny = !e.isBoss && Math.random() < 0.08;
          if (newShiny !== e.shiny) {
            e.shiny = newShiny;
            this.group.remove(e.rig.root);
            const scale = e.isBoss ? 1.45 : 0.96;
            e.rig = createCreatureMesh(e.speciesId, scale, false, e.shiny);
            e.pos = e.rig.root.position;
            this.group.add(e.rig.root);
            e.labelEl.className = `world-label ${e.isBoss ? 'boss-label' : ''} ${e.shiny ? 'shiny-label' : ''}`.trim();
            e.labelEl.innerHTML = this.formatWildLabelHTML(e);
          }
          e.rig.root.visible = true;
          e.pos.x = e.homeX;
          e.pos.z = e.homeZ;
          e.pos.y = e.def.fixedY !== undefined ? e.def.fixedY : this.world.getSurfaceHeight(e.homeX, e.homeZ);
        } else {
          e.labelEl.classList.add('hidden');
          continue;
        }
      }

      if (e.encounterCooldown > 0) e.encounterCooldown = Math.max(0, e.encounterCooldown - dt);
      if (e.whistleTimer > 0) e.whistleTimer = Math.max(0, e.whistleTimer - dt);

      if (!battleActive) {
        if (e.isBoss) {
          const distToPlayer = e.pos.distanceTo(playerPos);
          if (distToPlayer < 18) {
            const ang = Math.atan2(playerPos.x - e.pos.x, playerPos.z - e.pos.z);
            e.rig.root.rotation.y = ang;
          }
          animateCreature(e.rig, dt, 'idle');
          this.setEntityBadge(e, distToPlayer < 12 ? 'chase' : null);
        } else {
          const distToPlayer = Math.hypot(playerPos.x - e.pos.x, playerPos.z - e.pos.z);
          const distFromHome = Math.hypot(e.pos.x - e.homeX, e.pos.z - e.homeZ);
          const temperament = e.species.temperament || 'curious';
          const detectRange = stealth ? 3.8 : 8.5;
          const campSafeDist = Math.hypot(e.pos.x - 49, e.pos.z - 58);

          let badgeType = null;
          let moveSpeed = e.rig.isFlying ? 2.4 : 1.5;

          if (
            e.encounterCooldown <= 0 &&
            campSafeDist > 11 &&
            temperament === 'aggressive' &&
            distToPlayer < detectRange &&
            distFromHome < e.radius + 8
          ) {
            e.aiState = 'chase';
            e.targetX = playerPos.x;
            e.targetZ = playerPos.z;
            moveSpeed = e.rig.isFlying ? 3.2 : 2.75;
            badgeType = 'chase';
          } else if (
            temperament === 'timid' &&
            !stealth &&
            distToPlayer < detectRange &&
            e.whistleTimer <= 0
          ) {
            e.aiState = 'flee';
            const awayX = e.pos.x - playerPos.x;
            const awayZ = e.pos.z - playerPos.z;
            const awayLen = Math.hypot(awayX, awayZ) || 1;
            e.targetX = Math.max(3, Math.min(WORLD_SIZE_X - 4, e.pos.x + (awayX / awayLen) * 5));
            e.targetZ = Math.max(3, Math.min(WORLD_SIZE_Z - 4, e.pos.z + (awayZ / awayLen) * 5));
            moveSpeed = 3.0;
            badgeType = 'flee';
          } else if (e.whistleTimer > 0 && distToPlayer > 2.2) {
            e.aiState = 'whistle';
            e.targetX = playerPos.x;
            e.targetZ = playerPos.z;
            moveSpeed = e.rig.isFlying ? 3.0 : 2.15;
            badgeType = 'whistle';
          } else if (
            temperament === 'curious' &&
            distToPlayer < detectRange + 1.5 &&
            distToPlayer > 2.3 &&
            distFromHome < e.radius + 5
          ) {
            e.aiState = 'curious';
            e.targetX = playerPos.x;
            e.targetZ = playerPos.z;
            moveSpeed = 1.65;
            badgeType = 'curious';
          } else {
            e.aiState = 'wander';
          }

          this.setEntityBadge(e, badgeType);

          e.waitTimer -= dt;
          const distTarget = Math.hypot(e.targetX - e.pos.x, e.targetZ - e.pos.z);
          if (distTarget > 0.25) {
            const dx = (e.targetX - e.pos.x) / distTarget;
            const dz = (e.targetZ - e.pos.z) / distTarget;
            const nx = Math.max(2, Math.min(WORLD_SIZE_X - 3, e.pos.x + dx * moveSpeed * dt));
            const nz = Math.max(2, Math.min(WORLD_SIZE_Z - 3, e.pos.z + dz * moveSpeed * dt));
            const ny = this.world.getSurfaceHeight(nx, nz);

            if (Math.abs(ny - e.pos.y) <= 2.2) {
              e.pos.x = nx;
              e.pos.z = nz;
              e.pos.y = e.pos.y + (ny - e.pos.y) * Math.min(1, dt * 8);
              e.rig.root.rotation.y = Math.atan2(dx, dz);
              animateCreature(e.rig, dt, 'walk');
            } else {
              e.waitTimer = 1.5;
              e.targetX = e.pos.x;
              e.targetZ = e.pos.z;
              animateCreature(e.rig, dt, 'idle');
            }
          } else {
            animateCreature(e.rig, dt, 'idle');
            if (e.waitTimer <= 0) {
              const ang = Math.random() * Math.PI * 2;
              const r = Math.random() * e.radius;
              const candX = Math.max(3, Math.min(WORLD_SIZE_X - 4, e.homeX + Math.cos(ang) * r));
              const candZ = Math.max(3, Math.min(WORLD_SIZE_Z - 4, e.homeZ + Math.sin(ang) * r));
              if (Math.hypot(candX - 49, candZ - 68) > 12.0) {
                e.targetX = candX;
                e.targetZ = candZ;
              }
              e.waitTimer = 2.0 + Math.random() * 3.5;
            }
          }

          if (
            canTriggerEncounter &&
            !contactEncounter &&
            this.globalEncounterCooldown <= 0 &&
            e.encounterCooldown <= 0 &&
            distToPlayer < 1.38 &&
            Math.abs(e.pos.y - playerPos.y) < 2.2
          ) {
            contactEncounter = e;
          }
        }
      }

      this.projectLabel(
        e.labelEl,
        e.pos,
        playerPos,
        camera,
        22,
        5.2,
        hideLabels,
        battleActive,
        e.isBoss ? 2.8 : 2.0
      );
    }
    void isNight;
    return contactEncounter;
  }
}
