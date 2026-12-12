import * as THREE from 'three';

/**
 * Sistema de Clima Dinâmico por Bioma — Beta 4.0 Mobile
 * Otimizado com THREE.InstancedMesh (1 único draw call para todas as partículas).
 */
export const WEATHER_BY_BIOME = {
  plains: {
    id: 'sun',
    name: 'Sol Radiante',
    icon: '☀️',
    color: '#fde047',
    particleColor: '#fef08a',
    particleOpacity: 0.55,
    boostedElements: ['planta', 'fogo'],
    boostText: '+15% Planta/Fogo'
  },
  forest: {
    id: 'rain',
    name: 'Chuva da Floresta',
    icon: '🌧️',
    color: '#60a5fa',
    particleColor: '#60a5fa',
    particleOpacity: 0.65,
    boostedElements: ['agua', 'planta'],
    boostText: '+15% Água/Planta'
  },
  river_ice: {
    id: 'snow',
    name: 'Nevasca Glacial',
    icon: '❄️',
    color: '#e0f2fe',
    particleColor: '#f8fafc',
    particleOpacity: 0.85,
    boostedElements: ['gelo', 'agua'],
    boostText: '+15% Gelo/Água'
  },
  mountain: {
    id: 'storm',
    name: 'Ventos & Trovoada',
    icon: '⚡',
    color: '#facc15',
    particleColor: '#fde047',
    particleOpacity: 0.72,
    boostedElements: ['eletrico', 'terra'],
    boostText: '+15% Elétrico/Terra'
  },
  volcano: {
    id: 'ash',
    name: 'Cinzas Vulcânicas',
    icon: '🌋',
    color: '#fb923c',
    particleColor: '#fb923c',
    particleOpacity: 0.75,
    boostedElements: ['fogo', 'sombrio'],
    boostText: '+15% Fogo/Sombrio'
  }
};

export function getWeatherForBiome(biomeId) {
  return WEATHER_BY_BIOME[biomeId] || WEATHER_BY_BIOME.plains;
}

export class WeatherSystem {
  constructor(scene) {
    this.scene = scene;
    this.maxCount = 110;
    this.qualityMax = 110;

    const unitGeo = new THREE.BoxGeometry(1, 1, 1);
    this.material = new THREE.MeshBasicMaterial({
      color: '#fef08a',
      transparent: true,
      opacity: 0.55
    });

    this.instancedMesh = new THREE.InstancedMesh(unitGeo, this.material, this.maxCount);
    this.instancedMesh.name = 'WeatherParticles';
    this.instancedMesh.frustumCulled = false;
    this.scene.add(this.instancedMesh);

    this.dummy = new THREE.Object3D();
    this.drops = [];
    for (let i = 0; i < this.maxCount; i++) {
      this.drops.push({
        ox: (Math.random() - 0.5) * 28,
        oy: Math.random() * 14,
        oz: (Math.random() - 0.5) * 28,
        phase: Math.random() * Math.PI * 2,
        speed: 0.8 + Math.random() * 0.5
      });
    }
    this.currentWeatherId = '';
  }

  setQuality(level = 'high') {
    this.qualityMax = level === 'low' ? 35 : level === 'medium' ? 70 : 110;
  }

  getWeatherForBiome(biomeId) {
    return getWeatherForBiome(biomeId);
  }

  update(dt, focusPos, biomeId = 'plains') {
    const weather = getWeatherForBiome(biomeId);
    const wid = weather.id;

    if (this.currentWeatherId !== wid) {
      this.currentWeatherId = wid;
      this.material.color.set(weather.particleColor);
      this.material.opacity = weather.particleOpacity;
    }

    const activeCount = Math.min(
      this.qualityMax,
      wid === 'sun' ? Math.min(28, this.qualityMax) : this.maxCount
    );
    this.instancedMesh.count = activeCount;

    let sx = 0.09;
    let sy = 0.09;
    let sz = 0.09;
    if (wid === 'rain') { sx = 0.05; sy = 0.42; sz = 0.05; }
    else if (wid === 'snow') { sx = 0.13; sy = 0.13; sz = 0.13; }
    else if (wid === 'storm') { sx = 0.07; sy = 0.34; sz = 0.07; }
    else if (wid === 'ash') { sx = 0.11; sy = 0.11; sz = 0.11; }

    this.dummy.scale.set(sx, sy, sz);

    for (let i = 0; i < activeCount; i++) {
      const d = this.drops[i];
      if (wid === 'rain') {
        d.oy -= dt * 15 * d.speed;
        d.ox -= dt * 1.4;
        if (d.oy < -1) d.oy = 13 + Math.random() * 3;
      } else if (wid === 'snow') {
        d.oy -= dt * 2.6 * d.speed;
        d.ox += Math.sin(d.phase) * dt * 1.1;
        d.phase += dt * 2.4;
        if (d.oy < -1) d.oy = 13 + Math.random() * 3;
      } else if (wid === 'storm') {
        d.oy -= dt * 16.5 * d.speed;
        d.ox += dt * 4.5;
        if (d.oy < -1) d.oy = 13 + Math.random() * 3;
      } else if (wid === 'ash') {
        d.oy += dt * 1.9 * d.speed;
        d.ox += Math.sin(d.phase) * dt * 0.9;
        d.phase += dt * 2.0;
        if (d.oy > 14) d.oy = -1;
      } else {
        d.oy += Math.sin(d.phase) * dt * 0.55;
        d.ox += Math.cos(d.phase * 0.7) * dt * 0.45;
        d.phase += dt * 1.5;
      }

      if (d.ox > 15) d.ox = -15;
      if (d.ox < -15) d.ox = 15;
      if (d.oz > 15) d.oz = -15;
      if (d.oz < -15) d.oz = 15;

      this.dummy.position.set(
        focusPos.x + d.ox,
        Math.max(2, focusPos.y + d.oy),
        focusPos.z + d.oz
      );
      this.dummy.updateMatrix();
      this.instancedMesh.setMatrixAt(i, this.dummy.matrix);
    }

    this.instancedMesh.instanceMatrix.needsUpdate = true;
  }
}
