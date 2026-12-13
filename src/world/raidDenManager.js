import * as THREE from 'three';
import { RAID_DEN_DEFINITIONS, generateRaidEncounter } from '../gameplay/colosso.js';

/**
 * Gerencia os Ninhos de Cristal (Raid Dens) espalhados pelos biomas com feixes de energia 3D.
 */
export class RaidDenManager {
  constructor(scene, world, labelsLayer) {
    this.scene = scene;
    this.world = world;
    this.labelsLayer = labelsLayer;
    this.dens = [];
    this.group = new THREE.Group();
    this.group.name = 'RaidDens';
    this.scene.add(this.group);
    this.initDens();
  }

  initDens() {
    const baseGeo = new THREE.BoxGeometry(1.4, 0.35, 1.4);
    const crystalGeo = new THREE.BoxGeometry(0.65, 0.75, 0.65);
    const beamGeo = new THREE.CylinderGeometry(0.28, 0.48, 22, 10, 1, true);

    RAID_DEN_DEFINITIONS.forEach((def, idx) => {
      const y = this.world.getSurfaceHeight(def.x, def.z);
      const wrap = new THREE.Group();
      wrap.position.set(def.x + 0.5, y, def.z + 0.5);

      const baseMat = new THREE.MeshLambertMaterial({ color: '#334155' });
      const baseMesh = new THREE.Mesh(baseGeo, baseMat);
      baseMesh.position.y = 0.17;

      const isRare = def.stars >= 4;
      const beamColor = isRare ? '#facc15' : '#ec4899';
      const crystalMat = new THREE.MeshBasicMaterial({ color: isRare ? '#fde047' : '#f472b6' });
      const crystalMesh = new THREE.Mesh(crystalGeo, crystalMat);
      crystalMesh.position.y = 0.6;

      const beamMat = new THREE.MeshBasicMaterial({
        color: beamColor,
        transparent: true,
        opacity: 0.38,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const beamMesh = new THREE.Mesh(beamGeo, beamMat);
      beamMesh.position.y = 11.2;

      wrap.add(baseMesh, crystalMesh, beamMesh);
      this.group.add(wrap);

      const labelEl = document.createElement('div');
      labelEl.className = `world-label raid-label ${isRare ? 'boss-label' : ''}`.trim();
      const starsTxt = '★'.repeat(def.stars);
      labelEl.innerHTML = `
        <div class="wl-name">💎 ${def.name} <span class="wl-lv">${starsTxt}</span></div>
        <div class="wl-meta"><span class="wl-elem" style="color:${beamColor}">Ninho Colosso</span></div>
        <div class="wl-prompt hidden">[F] Entrar na Raid</div>
      `;
      this.labelsLayer.appendChild(labelEl);

      // Mantém 3 ninhos ativos no início e alterna os demais
      const startsActive = idx < 3;
      const denObj = {
        id: def.id,
        def,
        wrap,
        pos: wrap.position,
        crystalMesh,
        beamMesh,
        beamMat,
        labelEl,
        active: startsActive,
        respawnTimer: startsActive ? 0 : 25 + idx * 12
      };
      beamMesh.visible = startsActive;
      this.dens.push(denObj);
    });
  }

  markDenCleared(denId) {
    const den = this.dens.find((d) => d.id === denId);
    if (!den) return;
    den.active = false;
    den.beamMesh.visible = false;
    den.labelEl.classList.add('hidden');
    den.respawnTimer = 120;
  }

  getNearestActiveDen(playerPos, maxDist = 4.6) {
    let best = null;
    let bestDist = maxDist;
    for (const den of this.dens) {
      if (!den.active) continue;
      const d = den.pos.distanceTo(playerPos);
      if (d < bestDist) {
        bestDist = d;
        best = den;
      }
    }
    return best ? { den: best, dist: bestDist } : null;
  }

  buildEncounterForDen(denObj, party = []) {
    const avgLv =
      party.length > 0
        ? party.reduce((acc, c) => acc + (c.level || 5), 0) / party.length
        : 6;
    return generateRaidEncounter(denObj.def, avgLv);
  }

  update(dt, timeSec, playerPos, camera, battleActive, hideLabels = false) {
    const width = window.innerWidth;
    const height = window.innerHeight;

    for (const den of this.dens) {
      if (!den.active) {
        den.respawnTimer -= dt;
        if (den.respawnTimer <= 0) {
          den.active = true;
          den.beamMesh.visible = true;
        } else {
          den.labelEl.classList.add('hidden');
          continue;
        }
      }

      den.crystalMesh.rotation.y += dt * 1.4;
      den.beamMesh.rotation.y -= dt * 0.8;
      den.beamMat.opacity = 0.28 + Math.sin(timeSec * 3.2) * 0.12;

      const dist = den.pos.distanceTo(playerPos);
      if (hideLabels || battleActive || dist > 26) {
        den.labelEl.classList.add('hidden');
        continue;
      }

      const worldHead = new THREE.Vector3(den.pos.x, den.pos.y + 2.2, den.pos.z);
      worldHead.project(camera);
      if (worldHead.z > 1) {
        den.labelEl.classList.add('hidden');
        continue;
      }

      const sx = (worldHead.x * 0.5 + 0.5) * width;
      const sy = (-worldHead.y * 0.5 + 0.5) * height;
      if (sx < -60 || sx > width + 60 || sy < -40 || sy > height + 40) {
        den.labelEl.classList.add('hidden');
        continue;
      }

      den.labelEl.classList.remove('hidden');
      den.labelEl.style.transform = `translate(-50%, -100%) translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;
      const promptEl = den.labelEl.querySelector('.wl-prompt');
      if (promptEl) {
        promptEl.classList.toggle('hidden', dist >= 4.6);
      }
    }
  }
}
