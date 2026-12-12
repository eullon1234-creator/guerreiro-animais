import * as THREE from 'three';
import { ITEMS } from '../data/blocks.js';
import { soundEngine } from '../audio/soundEngine.js';

/**
 * Gerenciador de Drops 3D no chão:
 * Ao minerar um bloco, um mini-cubo giratório salta no mundo e é atraído ao jogador ao se aproximar.
 */
export class DropManager {
  constructor(scene, world, gameState, onCollect) {
    this.scene = scene;
    this.world = world;
    this.gameState = gameState;
    this.onCollect = onCollect;
    this.drops = [];
    this.geo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
    this.group = new THREE.Group();
    this.group.name = 'WorldDrops';
    this.scene.add(this.group);
  }

  spawnDrop(x, y, z, itemId, color = '#94a3b8') {
    if (!itemId || !ITEMS[itemId]) return;
    const mat = new THREE.MeshLambertMaterial({ color });
    const mesh = new THREE.Mesh(this.geo, mat);
    mesh.castShadow = true;
    mesh.position.set(x + 0.5, y + 0.45, z + 0.5);
    this.group.add(mesh);

    this.drops.push({
      mesh,
      mat,
      itemId,
      vx: (Math.random() - 0.5) * 2.2,
      vy: 3.6,
      vz: (Math.random() - 0.5) * 2.2,
      age: 0
    });
  }

  update(dt, playerPos, magnetRadius = 3.0) {
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.age += dt;

      // Gravidade simples até a superfície
      d.vy -= 14 * dt;
      d.mesh.position.x += d.vx * dt;
      d.mesh.position.y += d.vy * dt;
      d.mesh.position.z += d.vz * dt;
      d.vx *= 0.92;
      d.vz *= 0.92;

      const groundY = this.world.getSurfaceHeight(d.mesh.position.x, d.mesh.position.z) + 0.28;
      if (d.mesh.position.y < groundY) {
        d.mesh.position.y = groundY;
        d.vy = 0;
      }

      // Flutuação e rotação
      d.mesh.rotation.y += dt * 2.6;
      const hoverOffset = Math.sin(d.age * 4) * 0.05;
      d.mesh.position.y = Math.max(d.mesh.position.y, groundY + hoverOffset);

      // Atração magnética após 0.3s (ampliada em montaria Terra/Planta)
      const targetPos = new THREE.Vector3(playerPos.x, playerPos.y + 0.9, playerPos.z);
      const dist = d.mesh.position.distanceTo(targetPos);
      if (d.age > 0.3 && dist < magnetRadius) {
        d.mesh.position.lerp(targetPos, Math.min(1, dt * (magnetRadius > 4 ? 12 : 9)));
        if (dist < 0.85) {
          this.gameState.addItem(d.itemId, 1);
          soundEngine.playPickup();
          this.onCollect?.(d.itemId);
          this.group.remove(d.mesh);
          d.mat.dispose();
          this.drops.splice(i, 1);
          continue;
        }
      }

      if (d.age > 90) {
        this.group.remove(d.mesh);
        d.mat.dispose();
        this.drops.splice(i, 1);
      }
    }
  }
}
