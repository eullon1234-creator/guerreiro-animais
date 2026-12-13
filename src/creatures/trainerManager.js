import * as THREE from 'three';
import { TRAINERS_LIST, BADGES } from '../data/trainers.js';
import { createNpcVoxelMesh, animateNpc } from './creatureModels.js';

/**
 * Gerencia os NPCs 3D no mundo (Mercador Mestre Kael, 3 Guardiões de Bioma e Campeão Solarius).
 */
export class TrainerManager {
  constructor(scene, world, labelsLayer) {
    this.scene = scene;
    this.world = world;
    this.labelsLayer = labelsLayer;
    this.npcs = [];
    this.group = new THREE.Group();
    this.group.name = 'TrainersNPCs';
    this.scene.add(this.group);

    this.spawnNpcs();
  }

  spawnNpcs() {
    for (const def of TRAINERS_LIST) {
      const rig = createNpcVoxelMesh(def.appearance);
      const y = this.world.getSurfaceHeight(def.x, def.z);
      rig.root.position.set(def.x, y, def.z);
      rig.root.rotation.y = def.yaw || 0;
      this.group.add(rig.root);

      const labelEl = document.createElement('div');
      labelEl.className = `world-label npc-label ${def.isSecretBoss ? 'boss-label' : def.role === 'merchant' ? 'merchant-label' : 'trainer-label'}`;
      labelEl.innerHTML = `
        <div class="wl-state-badge hidden"></div>
        <div class="wl-name">${def.isSecretBoss ? '👑 ' : def.role === 'merchant' ? '🛒 ' : '⚔️ '}${def.name}</div>
        <div class="wl-meta">
          <span class="wl-npc-status">${def.title}</span>
        </div>
        <div class="wl-prompt hidden">[F] Interagir</div>
      `;
      this.labelsLayer.appendChild(labelEl);

      this.npcs.push({
        id: def.id,
        def,
        rig,
        pos: rig.root.position,
        labelEl
      });
    }
  }

  refreshLabels(gameState) {
    if (!gameState) return;
    const biomeBadges = gameState.badges ? gameState.badges.filter((b) => b !== 'badge_champion').length : 0;

    for (const npc of this.npcs) {
      const { def, labelEl } = npc;
      const statusEl = labelEl.querySelector('.wl-npc-status');
      const promptEl = labelEl.querySelector('.wl-prompt');
      const defeated = gameState.defeatedTrainers?.includes(def.id);

      if (def.role === 'merchant') {
        statusEl.textContent = '🛒 Trocas & Missões';
        promptEl.textContent = '[F] Abrir Loja & Missões';
      } else if (def.isSecretBoss) {
        if (defeated) {
          statusEl.textContent = '👑 Coroa Eclipse Conquistada';
          promptEl.textContent = '[F] Revanche 2vBoss';
        } else if (biomeBadges < (def.requiresBadges || 3)) {
          statusEl.textContent = `🔒 Requer 3 Insígnias (${biomeBadges}/3)`;
          promptEl.textContent = '[F] Inspecionar Selo';
        } else {
          statusEl.textContent = '🔥 Selo Aberto · Boss Secreto 2vBoss';
          promptEl.textContent = '[F] Desafiar Solarius';
        }
      } else {
        const badge = BADGES[def.badgeId];
        if (defeated) {
          statusEl.textContent = `✔ Vencido · ${badge?.symbol || ''}`;
          promptEl.textContent = '[F] Revanche de Treinador';
        } else {
          statusEl.textContent = `${badge?.symbol || '★'} ${def.title} (${def.team.length} Guerreiros)`;
          promptEl.textContent = '[F] Desafiar Treinador';
        }
      }
    }
  }

  getNearestNpc(playerPos, maxDist = 4.6) {
    let best = null;
    let bestDist = maxDist;
    for (const npc of this.npcs) {
      const d = npc.pos.distanceTo(playerPos);
      if (d < bestDist) {
        bestDist = d;
        best = npc;
      }
    }
    return best ? { npc: best, dist: bestDist } : null;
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

  update(dt, playerPos, camera, battleActive, hideLabels = false, gameState = null) {
    const width = window.innerWidth;
    const height = window.innerHeight;

    for (const npc of this.npcs) {
      const dist = npc.pos.distanceTo(playerPos);
      if (!battleActive && dist < 12) {
        const targetRot = Math.atan2(playerPos.x - npc.pos.x, playerPos.z - npc.pos.z);
        npc.rig.root.rotation.y = targetRot;
      }
      animateNpc(npc.rig, dt);

      const badgeEl = npc.labelEl?.querySelector('.wl-state-badge');
      if (badgeEl) {
        const undefeatedGuardian =
          npc.def.role === 'trainer' &&
          !npc.def.isSecretBoss &&
          gameState &&
          !gameState.defeatedTrainers?.includes(npc.id);
        if (!battleActive && undefeatedGuardian && dist < 6.4) {
          badgeEl.className = 'wl-state-badge state-chase';
          badgeEl.textContent = '!';
        } else {
          badgeEl.className = 'wl-state-badge hidden';
          badgeEl.textContent = '';
        }
      }

      if (hideLabels || battleActive || dist > 22) {
        npc.labelEl.classList.add('hidden');
        continue;
      }

      const losTarget = new THREE.Vector3(npc.pos.x, npc.pos.y + 1.4, npc.pos.z);
      if (!this.hasLineOfSight(camera.position, losTarget)) {
        npc.labelEl.classList.add('hidden');
        continue;
      }

      const worldHead = new THREE.Vector3(npc.pos.x, npc.pos.y + 2.35, npc.pos.z);
      worldHead.project(camera);
      if (worldHead.z > 1) {
        npc.labelEl.classList.add('hidden');
        continue;
      }

      const sx = (worldHead.x * 0.5 + 0.5) * width;
      const sy = (-worldHead.y * 0.5 + 0.5) * height;
      if (sx < -60 || sx > width + 60 || sy < -40 || sy > height + 40) {
        npc.labelEl.classList.add('hidden');
        continue;
      }

      npc.labelEl.classList.remove('hidden');
      npc.labelEl.style.transform = `translate(-50%, -100%) translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;

      const promptEl = npc.labelEl.querySelector('.wl-prompt');
      if (dist < 4.6) {
        promptEl.classList.remove('hidden');
      } else {
        promptEl.classList.add('hidden');
      }
    }
  }
}
