import * as THREE from 'three';
import { createCreatureMesh, animateCreature } from './creatureModels.js';

/**
 * Faz o Líder da Equipe (party[0]) caminhar fisicamente ao lado/atrás do jogador no mundo 3D.
 */
export class CompanionFollower {
  constructor(scene, world, gameState) {
    this.scene = scene;
    this.world = world;
    this.gameState = gameState;
    this.rig = null;
    this.currentKey = '';
    this.pos = new THREE.Vector3(46, 9, 58);
    this.visible = false;
  }

  syncWithLeader(playerPos, playerYaw, forceSnap = false) {
    const leader = this.gameState.party[0];
    if (!leader) return;
    const key = `${leader.speciesId}_${Boolean(leader.evolved)}_${Boolean(leader.shiny)}`;
    if (key !== this.currentKey || !this.rig) {
      if (this.rig) this.scene.remove(this.rig.root);
      this.rig = createCreatureMesh(leader.speciesId, 0.85, Boolean(leader.evolved), Boolean(leader.shiny));
      this.scene.add(this.rig.root);
      this.currentKey = key;
      forceSnap = true;
    }
    if (forceSnap && playerPos) {
      const sideX = Math.cos(playerYaw) * 2.1 + Math.sin(playerYaw) * 1.8;
      const sideZ = -Math.sin(playerYaw) * 2.1 + Math.cos(playerYaw) * 1.8;
      const tx = Math.max(2, Math.min(93, playerPos.x + sideX));
      const tz = Math.max(2, Math.min(93, playerPos.z + sideZ));
      const ty = this.world.getSurfaceHeight(tx, tz);
      this.pos.set(tx, ty, tz);
      this.rig.root.position.copy(this.pos);
    }
  }

  setVisible(val) {
    this.visible = val;
    if (this.rig) this.rig.root.visible = val;
  }

  update(dt, playerPos, playerYaw, active) {
    if (!active) {
      this.setVisible(false);
      return;
    }
    this.syncWithLeader(playerPos, playerYaw, false);
    if (!this.rig) return;
    this.rig.root.visible = true;

    // Alvo ligeiramente ao lado/atrás do jogador (visível na câmera sem atrapalhar cliques)
    const offsetX = Math.cos(playerYaw) * 1.85 + Math.sin(playerYaw) * 2.1;
    const offsetZ = -Math.sin(playerYaw) * 1.85 + Math.cos(playerYaw) * 2.1;
    const targetX = Math.max(2, Math.min(93, playerPos.x + offsetX));
    const targetZ = Math.max(2, Math.min(93, playerPos.z + offsetZ));

    const dx = targetX - this.pos.x;
    const dz = targetZ - this.pos.z;
    const dist = Math.hypot(dx, dz);

    if (dist > 14) {
      // Teleporta perto se o jogador usou Viagem Rápida
      const ty = this.world.getSurfaceHeight(targetX, targetZ);
      this.pos.set(targetX, ty, targetZ);
    } else if (dist > 0.45) {
      const spd = Math.min(7.2, 3.2 + dist * 0.9);
      this.pos.x += (dx / dist) * spd * dt;
      this.pos.z += (dz / dist) * spd * dt;
      const ty = this.world.getSurfaceHeight(this.pos.x, this.pos.z);
      this.pos.y += (ty - this.pos.y) * Math.min(1, dt * 10);
      this.rig.root.rotation.y = Math.atan2(dx, dz);
      animateCreature(this.rig, dt, 'walk');
    } else {
      const ty = this.world.getSurfaceHeight(this.pos.x, this.pos.z);
      this.pos.y += (ty - this.pos.y) * Math.min(1, dt * 10);
      animateCreature(this.rig, dt, 'idle');
    }

    this.rig.root.position.copy(this.pos);
  }
}
