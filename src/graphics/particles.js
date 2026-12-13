import * as THREE from 'three';

/**
 * Gerenciador leve de partículas cúbicas 3D (quebra de bloco, fogueira, golpes elementais, captura).
 */
export class ParticleSystem {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
    this.unitGeo = new THREE.BoxGeometry(1, 1, 1);
    this.matCache = new Map();
    this.group = new THREE.Group();
    this.group.name = 'ParticleSystem';
    this.scene.add(this.group);
  }

  getMaterial(color) {
    if (!this.matCache.has(color)) {
      this.matCache.set(
        color,
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 })
      );
    }
    return this.matCache.get(color);
  }

  spawn({
    x,
    y,
    z,
    vx = 0,
    vy = 2,
    vz = 0,
    color = '#ffffff',
    size = 0.14,
    life = 0.7,
    gravity = 9.0,
    spin = 4
  }) {
    if (this.particles.length > 260) {
      const oldest = this.particles.shift();
      this.group.remove(oldest.mesh);
    }
    const mat = this.getMaterial(color).clone();
    const mesh = new THREE.Mesh(this.unitGeo, mat);
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(size);
    this.group.add(mesh);

    this.particles.push({
      mesh,
      mat,
      vx,
      vy,
      vz,
      life,
      maxLife: life,
      gravity,
      spin,
      baseSize: size
    });
  }

  emitBlockBreak(x, y, z, color) {
    for (let i = 0; i < 14; i++) {
      this.spawn({
        x: x + (Math.random() - 0.5) * 0.6,
        y: y + (Math.random() - 0.5) * 0.6,
        z: z + (Math.random() - 0.5) * 0.6,
        vx: (Math.random() - 0.5) * 4.5,
        vy: 1.5 + Math.random() * 3.5,
        vz: (Math.random() - 0.5) * 4.5,
        color,
        size: 0.12 + Math.random() * 0.1,
        life: 0.45 + Math.random() * 0.25,
        gravity: 12
      });
    }
  }

  emitEmber(x, y, z, color = '#fb923c') {
    this.spawn({
      x: x + (Math.random() - 0.5) * 0.5,
      y: y + 0.1,
      z: z + (Math.random() - 0.5) * 0.5,
      vx: (Math.random() - 0.5) * 0.6,
      vy: 1.2 + Math.random() * 1.4,
      vz: (Math.random() - 0.5) * 0.6,
      color,
      size: 0.11 + Math.random() * 0.08,
      life: 0.9 + Math.random() * 0.5,
      gravity: -0.4
    });
  }

  emitElementBurst(origin, target, element = 'fogo') {
    const paletteMap = {
      fogo: ['#f97316', '#fde047', '#ef4444'],
      agua: ['#38bdf8', '#93c5fd', '#ffffff'],
      planta: ['#4ade80', '#22c55e', '#fde047'],
      terra: ['#d97706', '#78716c', '#fbbf24'],
      eletrico: ['#facc15', '#fef08a', '#38bdf8'],
      gelo: ['#67e8f9', '#e0f2fe', '#ffffff'],
      sombrio: ['#c084fc', '#7e22ce', '#22d3ee'],
      neutro: ['#f8fafc', '#cbd5e1', '#fbbf24']
    };
    const colors = paletteMap[element] || paletteMap.neutro;
    const dir = new THREE.Vector3().subVectors(target, origin);

    if (element === 'eletrico') {
      // Relâmpago vertical caindo do céu no alvo
      for (let i = 0; i < 24; i++) {
        this.spawn({
          x: target.x + (Math.random() - 0.5) * 0.65,
          y: target.y + 0.4 + i * 0.35,
          z: target.z + (Math.random() - 0.5) * 0.65,
          vx: (Math.random() - 0.5) * 2.2,
          vy: -4.5,
          vz: (Math.random() - 0.5) * 2.2,
          color: colors[i % colors.length],
          size: 0.19,
          life: 0.42,
          gravity: 2.0
        });
      }
      return;
    }

    if (element === 'terra') {
      // Blocos de pedra explodindo de baixo para cima no alvo
      for (let i = 0; i < 22; i++) {
        const ang = (i / 22) * Math.PI * 2;
        this.spawn({
          x: target.x + Math.cos(ang) * 0.9,
          y: target.y + 0.15,
          z: target.z + Math.sin(ang) * 0.9,
          vx: Math.cos(ang) * 1.4,
          vy: 3.4 + Math.random() * 2.8,
          vz: Math.sin(ang) * 1.4,
          color: colors[i % colors.length],
          size: 0.22 + Math.random() * 0.1,
          life: 0.65,
          gravity: 11.0
        });
      }
      return;
    }

    // Jato contínuo em arco do atacante até o alvo (estilo Imagem 3!)
    const steps = element === 'fogo' || element === 'agua' ? 30 : 24;
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      const arc = Math.sin(t * Math.PI) * (element === 'planta' ? 0.55 : 0.28);
      const px = origin.x + dir.x * t + (Math.random() - 0.5) * 0.42;
      const py = origin.y + dir.y * t + 0.75 + arc + (Math.random() - 0.5) * 0.38;
      const pz = origin.z + dir.z * t + (Math.random() - 0.5) * 0.42;
      this.spawn({
        x: px,
        y: py,
        z: pz,
        vx: dir.x * 1.25 + (Math.random() - 0.5) * 2.0,
        vy: 0.7 + (Math.random() - 0.5) * 2.0,
        vz: dir.z * 1.25 + (Math.random() - 0.5) * 2.0,
        color: colors[i % colors.length],
        size: (element === 'fogo' ? 0.2 : 0.17) + Math.random() * 0.12,
        life: 0.45 + Math.random() * 0.3,
        gravity: element === 'agua' ? 6.0 : 1.0
      });
    }
  }

  emitStatusTick(center, statusType) {
    const color =
      statusType === 'burn'
        ? '#f97316'
        : statusType === 'poison'
          ? '#c084fc'
          : '#facc15';
    this.spawn({
      x: center.x + (Math.random() - 0.5) * 0.9,
      y: center.y + 0.5 + Math.random() * 0.6,
      z: center.z + (Math.random() - 0.5) * 0.9,
      vx: (Math.random() - 0.5) * 0.5,
      vy: 1.3 + Math.random() * 0.9,
      vz: (Math.random() - 0.5) * 0.5,
      color,
      size: 0.12,
      life: 0.55,
      gravity: -0.4
    });
  }

  emitCaptureRings(center, captured = false) {
    const colors = captured
      ? ['#fde047', '#22d3ee', '#ffffff']
      : ['#22d3ee', '#c084fc', '#38bdf8'];
    for (let i = 0; i < 20; i++) {
      const ang = (i / 20) * Math.PI * 2;
      const radius = 1.1;
      this.spawn({
        x: center.x + Math.cos(ang) * radius,
        y: center.y + 0.4 + (i % 3) * 0.35,
        z: center.z + Math.sin(ang) * radius,
        vx: Math.cos(ang + 1.4) * 2.2,
        vy: 1.0 + Math.random() * 1.5,
        vz: Math.sin(ang + 1.4) * 2.2,
        color: colors[i % colors.length],
        size: 0.15,
        life: 0.75,
        gravity: -0.5
      });
    }
  }

  emitLevelUp(center) {
    for (let i = 0; i < 26; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.5 + Math.random() * 2.5;
      this.spawn({
        x: center.x,
        y: center.y + 0.6,
        z: center.z,
        vx: Math.cos(ang) * spd,
        vy: 2.5 + Math.random() * 3.0,
        vz: Math.sin(ang) * spd,
        color: i % 2 === 0 ? '#fde047' : '#38bdf8',
        size: 0.16,
        life: 0.9,
        gravity: 4.5
      });
    }
  }

  emitWhistleRing(center) {
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2;
      this.spawn({
        x: center.x + Math.cos(ang) * 0.5,
        y: center.y + 1.65,
        z: center.z + Math.sin(ang) * 0.5,
        vx: Math.cos(ang) * 4.8,
        vy: 0.4 + Math.random() * 0.4,
        vz: Math.sin(ang) * 4.8,
        color: i % 2 === 0 ? '#fde047' : '#38bdf8',
        size: 0.14,
        life: 0.55,
        gravity: -0.2
      });
    }
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.group.remove(p.mesh);
        p.mat.dispose();
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += p.spin * dt;
      p.mesh.rotation.y += p.spin * dt;
      const ratio = p.life / p.maxLife;
      p.mat.opacity = Math.max(0, ratio);
      p.mesh.scale.setScalar(p.baseSize * (0.4 + 0.6 * ratio));
    }
  }
}
