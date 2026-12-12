import * as THREE from 'three';
import { BLOCK_ID } from '../data/blocks.js';
import { WORLD_SIZE_X, WORLD_SIZE_Z } from './worldGen.js';
import { seededRandom } from './noise.js';

/**
 * Gera vegetação pixel-art em InstancedMesh (grama alta, flores amarelas, flores azuis, cogumelos)
 * sobre blocos de grama na Planície e Floresta para deixar o mundo vivo como nas referências.
 */

function makeCrossPlaneGeometry() {
  const geo = new THREE.BufferGeometry();
  const s = 0.42;
  const h = 0.72;
  // Duas placas cruzadas em X centradas em (0.5, 0, 0.5)
  const positions = [
    // Plano A
    0.5 - s, 0, 0.5 - s,
    0.5 + s, 0, 0.5 + s,
    0.5 + s, h, 0.5 + s,
    0.5 - s, h, 0.5 - s,
    // Plano B
    0.5 - s, 0, 0.5 + s,
    0.5 + s, 0, 0.5 - s,
    0.5 + s, h, 0.5 - s,
    0.5 - s, h, 0.5 + s
  ];
  const uvs = [
    0, 0, 1, 0, 1, 1, 0, 1,
    0, 0, 1, 0, 1, 1, 0, 1
  ];
  const indices = [
    0, 1, 2, 0, 2, 3,
    4, 5, 6, 4, 6, 7
  ];
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function makeSpriteTexture(painter) {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const px = (x, y, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, 1, 1);
  };
  painter(px);
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  return tex;
}

function createFoliageTextures() {
  const grass = makeSpriteTexture((px) => {
    const blades = [
      [3, 15, 7], [5, 15, 10], [8, 15, 11], [11, 15, 9], [13, 15, 6]
    ];
    blades.forEach(([x, y0, h]) => {
      for (let i = 0; i < h; i++) {
        px(x, y0 - i, i > h - 3 ? '#74d649' : '#3d8f29');
        if (i < h - 2 && x + 1 < 15) px(x + 1, y0 - i, '#4fa93b');
      }
    });
  });

  const yellowFlower = makeSpriteTexture((px) => {
    for (let y = 8; y < 16; y++) px(7, y, '#2e7d22');
    px(6, 12, '#4ade80');
    px(8, 11, '#4ade80');
    for (let x = 5; x <= 9; x++) {
      for (let y = 4; y <= 7; y++) {
        if ((x === 5 || x === 9) && (y === 4 || y === 7)) continue;
        px(x, y, '#facc15');
      }
    }
    px(7, 5, '#b45309');
    px(7, 6, '#f59e0b');
  });

  const blueFlower = makeSpriteTexture((px) => {
    for (let y = 7; y < 16; y++) px(7, y, '#2e7d22');
    px(6, 12, '#4ade80');
    px(9, 10, '#4ade80');
    [
      [6, 4], [8, 4], [5, 5], [7, 5], [9, 5], [6, 6], [8, 6], [7, 3]
    ].forEach(([x, y]) => px(x, y, '#38bdf8'));
    px(7, 5, '#e0f2fe');
  });

  const mushroom = makeSpriteTexture((px) => {
    for (let y = 10; y < 16; y++) {
      px(7, y, '#f1f5f9');
      px(8, y, '#e2e8f0');
    }
    for (let x = 4; x <= 11; x++) px(x, 9, '#dc2626');
    for (let x = 5; x <= 10; x++) px(x, 8, '#ef4444');
    for (let x = 6; x <= 9; x++) px(x, 7, '#dc2626');
    px(6, 8, '#ffffff');
    px(9, 9, '#ffffff');
  });

  return [grass, yellowFlower, blueFlower, mushroom];
}

export class FoliageSystem {
  constructor(scene, world) {
    this.scene = scene;
    this.world = world;
    this.group = new THREE.Group();
    this.group.name = 'VoxelFoliage';
    this.scene.add(this.group);

    this.coordIndex = new Map(); // "x,y,z" -> { meshIdx, instanceId }
    this.meshes = [];
    this.buildFoliage();
  }

  buildFoliage() {
    const rng = seededRandom(5512);
    const geo = makeCrossPlaneGeometry();
    const textures = createFoliageTextures();
    const buckets = [[], [], [], []]; // grass, yellow, blue, mushroom

    for (let z = 3; z < WORLD_SIZE_Z - 3; z++) {
      for (let x = 3; x < WORLD_SIZE_X - 3; x++) {
        // Manter acampamento, pedestais e ruínas limpos
        if (Math.hypot(x - 49, z - 54) < 12) continue;
        if (Math.hypot(x - 49, z - 68) < 9.5) continue;

        const y = this.world.getSurfaceHeight(x, z);
        if (this.world.getBlock(x, y - 1, z) !== BLOCK_ID.GRASS) continue;
        if (this.world.getBlock(x, y, z) !== BLOCK_ID.AIR) continue;

        const biome = this.world.getBiomeAt(x, z);
        const chance = biome.id === 'forest' ? 0.14 : 0.11;
        if (rng() > chance) continue;

        const roll = rng();
        let typeIdx = 0; // grama alta
        if (biome.id === 'forest' && roll > 0.72) typeIdx = 3; // cogumelo
        else if (roll > 0.82) typeIdx = 2; // flor azul
        else if (roll > 0.65) typeIdx = 1; // flor amarela

        buckets[typeIdx].push({ x, y, z, scale: 0.78 + rng() * 0.34, rot: rng() * Math.PI });
      }
    }

    const dummy = new THREE.Object3D();
    for (let idx = 0; idx < 4; idx++) {
      const items = buckets[idx];
      if (items.length === 0) {
        this.meshes.push(null);
        continue;
      }
      const mat = new THREE.MeshLambertMaterial({
        map: textures[idx],
        alphaTest: 0.45,
        side: THREE.DoubleSide
      });
      const inst = new THREE.InstancedMesh(geo, mat, items.length);
      items.forEach((it, i) => {
        dummy.position.set(it.x, it.y, it.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, it.scale, 1);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
        this.coordIndex.set(`${it.x},${it.y},${it.z}`, { meshIdx: idx, instanceId: i });
      });
      inst.instanceMatrix.needsUpdate = true;
      this.group.add(inst);
      this.meshes.push(inst);
    }
  }

  removeAt(x, y, z) {
    const key = `${Math.floor(x)},${Math.floor(y)},${Math.floor(z)}`;
    const entry = this.coordIndex.get(key);
    if (!entry) return;
    const mesh = this.meshes[entry.meshIdx];
    if (!mesh) return;
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    mesh.setMatrixAt(entry.instanceId, zero);
    mesh.instanceMatrix.needsUpdate = true;
    this.coordIndex.delete(key);
  }
}
