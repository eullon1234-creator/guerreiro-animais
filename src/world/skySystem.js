import * as THREE from 'three';

/**
 * Ciclo dinâmico de Dia, Pôr do Sol e Noite com Sol, Lua Quadrada, Nuvens Cúbicas, Estrelas e Névoa.
 * timeOfDay: 0.0 -> amanhecer, 0.28 -> dia ensolarado, 0.52 -> pôr do sol, 0.78 -> noite estrelada
 */
export class SkySystem {
  constructor(scene) {
    this.scene = scene;
    this.timeOfDay = 0.24; // Começa de manhã ensolarada (como Imagens 1 e 2)
    this.autoCycle = true;
    this.cycleSpeed = 0.0022; // ciclo suave (~7.5 minutos dia completo)

    this.hemi = new THREE.HemisphereLight(0xdff4ff, 0x485e38, 0.85);
    this.scene.add(this.hemi);

    this.sunLight = new THREE.DirectionalLight(0xfff4d6, 1.55);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 140;
    const d = 44;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.skyColor = new THREE.Color(0x7cc9ff);
    this.scene.background = this.skyColor;
    this.scene.fog = new THREE.FogExp2(0x7cc9ff, 0.0075);

    this.buildSkyBodies();
  }

  setShadowQuality(level = 'high') {
    if (level === 'low') {
      this.sunLight.castShadow = false;
      return;
    }
    this.sunLight.castShadow = true;
    const size = level === 'medium' ? 1024 : 2048;
    if (this.sunLight.shadow.mapSize.x !== size) {
      this.sunLight.shadow.mapSize.set(size, size);
      if (this.sunLight.shadow.map) {
        this.sunLight.shadow.map.dispose();
        this.sunLight.shadow.map = null;
      }
    }
  }

  buildSkyBodies() {
    this.skyGroup = new THREE.Group();
    this.scene.add(this.skyGroup);

    // Sol quadrado
    this.sunMesh = new THREE.Mesh(
      new THREE.BoxGeometry(9, 9, 2),
      new THREE.MeshBasicMaterial({ color: 0xfff3a8, fog: false })
    );
    this.skyGroup.add(this.sunMesh);

    // Lua quadrada (estilo Imagem 4 & 5)
    this.moonMesh = new THREE.Mesh(
      new THREE.BoxGeometry(8, 8, 2),
      new THREE.MeshBasicMaterial({ color: 0xe2e8f0, fog: false })
    );
    this.skyGroup.add(this.moonMesh);

    // Estrelas cúbicas
    const starGeo = new THREE.BoxGeometry(0.65, 0.65, 0.65);
    this.starMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      fog: false
    });
    this.starsGroup = new THREE.Group();
    for (let i = 0; i < 85; i++) {
      const s = new THREE.Mesh(starGeo, this.starMat);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.42;
      const r = 98;
      s.position.set(
        Math.cos(theta) * Math.cos(phi) * r,
        Math.sin(phi) * r + 15,
        Math.sin(theta) * Math.cos(phi) * r
      );
      this.starsGroup.add(s);
    }
    this.skyGroup.add(this.starsGroup);

    // Nuvens cúbicas estilo Minecraft
    this.cloudsGroup = new THREE.Group();
    const cloudMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.88,
      fog: false
    });
    for (let i = 0; i < 16; i++) {
      const cluster = new THREE.Group();
      const blocks = 2 + (i % 3);
      for (let b = 0; b < blocks; b++) {
        const w = 8 + ((i * 3 + b) % 7);
        const l = 6 + ((i * 5 + b) % 5);
        const piece = new THREE.Mesh(new THREE.BoxGeometry(w, 1.8, l), cloudMat);
        piece.position.set((b - 1) * 4.5, 0, ((b % 2) - 0.5) * 3.5);
        cluster.add(piece);
      }
      cluster.position.set(
        ((i * 23) % 160) - 80,
        36 + (i % 3) * 2.5,
        ((i * 31) % 160) - 80
      );
      this.cloudsGroup.add(cluster);
    }
    this.skyGroup.add(this.cloudsGroup);
    this.cloudMat = cloudMat;
  }

  isNight() {
    return this.timeOfDay > 0.56 || this.timeOfDay < 0.06;
  }

  getPhaseLabel() {
    if (this.timeOfDay >= 0.06 && this.timeOfDay < 0.44) return 'Dia';
    if (this.timeOfDay >= 0.44 && this.timeOfDay <= 0.58) return 'Entardecer';
    return 'Noite';
  }

  toggleDayNight() {
    if (this.isNight()) {
      this.timeOfDay = 0.24; // Dia
    } else if (this.timeOfDay < 0.44) {
      this.timeOfDay = 0.49; // Pôr do sol (como Imagem 3)
    } else {
      this.timeOfDay = 0.78; // Noite estrelada (como Imagem 4)
    }
  }

  setPreset(phase) {
    if (phase === 'day') this.timeOfDay = 0.24;
    else if (phase === 'sunset') this.timeOfDay = 0.49;
    else if (phase === 'night') this.timeOfDay = 0.78;
  }

  update(dt, focusPos, biomeId = 'plains') {
    if (this.autoCycle) {
      this.timeOfDay = (this.timeOfDay + dt * this.cycleSpeed) % 1;
    }

    this.skyGroup.position.set(focusPos.x, 0, focusPos.z);

    // Animação lenta das nuvens
    for (const c of this.cloudsGroup.children) {
      c.position.x += dt * 1.1;
      if (c.position.x > 85) c.position.x = -85;
    }

    const angle = this.timeOfDay * Math.PI * 2;
    const sunY = Math.sin(angle);
    const sunX = Math.cos(angle);
    const orbitR = 95;

    this.sunMesh.position.set(sunX * orbitR, sunY * orbitR, -35);
    this.sunMesh.lookAt(focusPos.x, 8, focusPos.z);
    this.sunMesh.visible = sunY > -0.15;

    this.moonMesh.position.set(-sunX * orbitR, -sunY * orbitR, 35);
    this.moonMesh.lookAt(focusPos.x, 8, focusPos.z);
    this.moonMesh.visible = -sunY > -0.15;

    // Direção da luz principal
    const activeDirY = sunY > 0.05 ? sunY : -sunY;
    const activeDirX = sunY > 0.05 ? sunX : -sunX;
    this.sunLight.position.set(
      focusPos.x + activeDirX * 42,
      Math.max(18, activeDirY * 58),
      focusPos.z - 22
    );
    this.sunLight.target.position.set(focusPos.x, focusPos.y, focusPos.z);

    // Paleta por horário
    const daySky = new THREE.Color(0x7ac8ff);
    const sunsetSky = new THREE.Color(0xf59e56);
    const nightSky = new THREE.Color(0x131b3a);
    const volcanoTint = new THREE.Color(0x522536);

    let targetSky = daySky.clone();
    if (sunY > 0.25) {
      targetSky.copy(daySky);
      this.sunLight.color.setHex(0xfff5db);
      this.sunLight.intensity = 1.55;
      this.hemi.intensity = 0.85;
      this.hemi.color.setHex(0xdcf3ff);
      this.hemi.groundColor.setHex(0x4a6337);
      this.starMat.opacity = 0;
      this.cloudMat.color.setHex(0xffffff);
    } else if (sunY > -0.1) {
      const t = Math.max(0, Math.min(1, (0.25 - sunY) / 0.35));
      targetSky.copy(daySky).lerp(sunsetSky, t);
      this.sunLight.color.setHex(0xffb067);
      this.sunLight.intensity = 1.3 - t * 0.4;
      this.hemi.intensity = 0.75 - t * 0.15;
      this.hemi.color.setHex(0xffc796);
      this.hemi.groundColor.setHex(0x3f343c);
      this.starMat.opacity = Math.max(0, (t - 0.5) * 1.2);
      this.cloudMat.color.setHex(0xffd7b0);
    } else {
      const t = Math.max(0, Math.min(1, (-0.1 - sunY) / 0.25));
      targetSky.copy(sunsetSky).lerp(nightSky, t);
      this.sunLight.color.setHex(0x8aa8ff);
      this.sunLight.intensity = 0.55;
      this.hemi.intensity = 0.45;
      this.hemi.color.setHex(0x4b6399);
      this.hemi.groundColor.setHex(0x161b2e);
      this.starMat.opacity = 0.85 * t + 0.15;
      this.cloudMat.color.setHex(0x3a476e);
    }

    if (biomeId === 'volcano') {
      const volcanoSky = new THREE.Color(0x4b1f33);
      targetSky.lerp(volcanoSky, 0.86);
      this.sunLight.color.setHex(0xff9f59);
      this.sunLight.intensity = 1.1;
      this.hemi.color.setHex(0xc2594a);
      this.hemi.groundColor.setHex(0x2a141c);
      this.hemi.intensity = 0.65;
      this.cloudMat.color.setHex(0xd97757);
      this.starMat.opacity = Math.max(this.starMat.opacity, 0.45);
    }

    this.skyColor.copy(targetSky);
    this.scene.fog.color.copy(targetSky);
    this.scene.fog.density = biomeId === 'volcano' ? 0.0155 : 0.0075;
  }
}
