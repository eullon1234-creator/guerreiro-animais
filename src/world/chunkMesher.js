import * as THREE from 'three';
import { BLOCK_ID, BLOCKS } from '../data/blocks.js';
import { ATLAS_GRID } from '../graphics/textureAtlas.js';
import {
  CHUNK_SIZE,
  CHUNKS_X,
  CHUNKS_Z,
  WORLD_SIZE_Y
} from './worldGen.js';

/**
 * Gera malhas otimizadas por chunk com face culling e Ambient Occlusion (AO) por vértice.
 */

const FACES = [
  {
    name: 'top',
    dir: [0, 1, 0],
    shade: 1.0,
    corners: [
      [0, 1, 1],
      [1, 1, 1],
      [1, 1, 0],
      [0, 1, 0]
    ]
  },
  {
    name: 'bottom',
    dir: [0, -1, 0],
    shade: 0.62,
    corners: [
      [0, 0, 0],
      [1, 0, 0],
      [1, 0, 1],
      [0, 0, 1]
    ]
  },
  {
    name: 'side',
    dir: [1, 0, 0],
    shade: 0.84,
    corners: [
      [1, 0, 1],
      [1, 0, 0],
      [1, 1, 0],
      [1, 1, 1]
    ]
  },
  {
    name: 'side',
    dir: [-1, 0, 0],
    shade: 0.8,
    corners: [
      [0, 0, 0],
      [0, 0, 1],
      [0, 1, 1],
      [0, 1, 0]
    ]
  },
  {
    name: 'side',
    dir: [0, 0, 1],
    shade: 0.9,
    corners: [
      [0, 0, 1],
      [1, 0, 1],
      [1, 1, 1],
      [0, 1, 1]
    ]
  },
  {
    name: 'side',
    dir: [0, 0, -1],
    shade: 0.76,
    corners: [
      [1, 0, 0],
      [0, 0, 0],
      [0, 1, 0],
      [1, 1, 0]
    ]
  }
];

const UV_PAD = 0.0018;

function pushTileUVs(uvs, [tx, ty]) {
  const step = 1 / ATLAS_GRID;
  const u0 = tx * step + UV_PAD;
  const u1 = (tx + 1) * step - UV_PAD;
  const v1 = 1 - ty * step - UV_PAD;
  const v0 = 1 - (ty + 1) * step + UV_PAD;

  uvs.push(u0, v0, u1, v0, u1, v1, u0, v1);
}

function vertexAO(side1, side2, corner) {
  if (side1 && side2) return 0.58;
  const occ = side1 + side2 + corner;
  if (occ === 0) return 1.0;
  if (occ === 1) return 0.86;
  if (occ === 2) return 0.72;
  return 0.58;
}

function computeCornerAO(world, x, y, z, dir, corner) {
  const nx = dir[0];
  const ny = dir[1];
  const nz = dir[2];
  const cx = corner[0] ? 1 : -1;
  const cy = corner[1] ? 1 : -1;
  const cz = corner[2] ? 1 : -1;

  if (ny !== 0) {
    const sy = y + ny;
    const s1 = world.isOpaque(x + cx, sy, z) ? 1 : 0;
    const s2 = world.isOpaque(x, sy, z + cz) ? 1 : 0;
    const c = world.isOpaque(x + cx, sy, z + cz) ? 1 : 0;
    return vertexAO(s1, s2, c);
  }
  if (nx !== 0) {
    const sx = x + nx;
    const s1 = world.isOpaque(sx, y + cy, z) ? 1 : 0;
    const s2 = world.isOpaque(sx, y, z + cz) ? 1 : 0;
    const c = world.isOpaque(sx, y + cy, z + cz) ? 1 : 0;
    return vertexAO(s1, s2, c);
  }
  const sz = z + nz;
  const s1 = world.isOpaque(x + cx, y, sz) ? 1 : 0;
  const s2 = world.isOpaque(x, y + cy, sz) ? 1 : 0;
  const c = world.isOpaque(x + cx, y + cy, sz) ? 1 : 0;
  return vertexAO(s1, s2, c);
}

function createBuffers() {
  return { positions: [], normals: [], uvs: [], colors: [], indices: [] };
}

function addBoxToBuffers(buf, bx, by, bz, sx, sy, sz, tiles, shade = 1.0) {
  for (const face of FACES) {
    const base = buf.positions.length / 3;
    for (const [cx, cy, cz] of face.corners) {
      buf.positions.push(bx + cx * sx, by + cy * sy, bz + cz * sz);
      buf.normals.push(face.dir[0], face.dir[1], face.dir[2]);
      const c = face.shade * shade;
      buf.colors.push(c, c, c);
    }
    pushTileUVs(buf.uvs, tiles[face.name]);
    buf.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
}

function buildGeometry(buf) {
  if (buf.indices.length === 0) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(buf.positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(buf.normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(buf.colors, 3));
  geo.setIndex(buf.indices);
  geo.computeBoundingSphere();
  return geo;
}

export class WorldMesher {
  constructor(scene, world, atlasTexture) {
    this.scene = scene;
    this.world = world;
    this.group = new THREE.Group();
    this.group.name = 'VoxelChunks';
    this.scene.add(this.group);

    this.opaqueMat = new THREE.MeshLambertMaterial({
      map: atlasTexture,
      vertexColors: true
    });

    this.waterMat = new THREE.MeshLambertMaterial({
      map: atlasTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.78,
      depthWrite: false
    });

    this.emissiveMat = new THREE.MeshBasicMaterial({
      map: atlasTexture,
      vertexColors: true
    });

    this.chunkEntries = new Map();
    this.pointLights = [];

    this.buildAllChunks();
    this.buildPointLights();
  }

  buildPointLights() {
    for (const l of this.pointLights) {
      this.scene.remove(l);
    }
    this.pointLights = [];
    for (const info of this.world.lights) {
      const light = new THREE.PointLight(info.color, info.intensity, info.distance, 1.5);
      light.position.set(info.x, info.y, info.z);
      this.scene.add(light);
      this.pointLights.push(light);
    }
  }

  buildAllChunks() {
    for (let cz = 0; cz < CHUNKS_Z; cz++) {
      for (let cx = 0; cx < CHUNKS_X; cx++) {
        this.rebuildChunk(cx, cz);
      }
    }
  }

  rebuildChunkAtBlock(bx, bz) {
    const cx = Math.floor(bx / CHUNK_SIZE);
    const cz = Math.floor(bz / CHUNK_SIZE);
    const toRebuild = new Set([`${cx},${cz}`]);
    const lx = bx - cx * CHUNK_SIZE;
    const lz = bz - cz * CHUNK_SIZE;
    if (lx === 0 && cx > 0) toRebuild.add(`${cx - 1},${cz}`);
    if (lx === CHUNK_SIZE - 1 && cx < CHUNKS_X - 1) toRebuild.add(`${cx + 1},${cz}`);
    if (lz === 0 && cz > 0) toRebuild.add(`${cx},${cz - 1}`);
    if (lz === CHUNK_SIZE - 1 && cz < CHUNKS_Z - 1) toRebuild.add(`${cx},${cz + 1}`);

    for (const key of toRebuild) {
      const [rcx, rcz] = key.split(',').map(Number);
      this.rebuildChunk(rcx, rcz);
    }
  }

  rebuildChunk(cx, cz) {
    const key = `${cx},${cz}`;
    const prev = this.chunkEntries.get(key);
    if (prev) {
      for (const m of prev) {
        this.group.remove(m);
        m.geometry.dispose();
      }
    }

    const opaqueBuf = createBuffers();
    const transBuf = createBuffers();
    const emissiveBuf = createBuffers();

    const startX = cx * CHUNK_SIZE;
    const startZ = cz * CHUNK_SIZE;

    for (let y = 0; y < WORLD_SIZE_Y; y++) {
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        const z = startZ + lz;
        for (let lx = 0; lx < CHUNK_SIZE; lx++) {
          const x = startX + lx;
          const id = this.world.getBlock(x, y, z);
          if (id === BLOCK_ID.AIR) continue;
          const def = BLOCKS[id];
          if (!def) continue;

          // Formas especiais compactas para Tocha e Cerca
          if (id === BLOCK_ID.TORCH) {
            addBoxToBuffers(emissiveBuf, x + 0.4, y, z + 0.4, 0.2, 0.72, 0.2, def.tiles, 1.0);
            continue;
          }
          if (id === BLOCK_ID.FENCE) {
            addBoxToBuffers(opaqueBuf, x + 0.36, y, z + 0.36, 0.28, 1.0, 0.28, def.tiles, 0.95);
            if (this.world.getBlock(x + 1, y, z) === BLOCK_ID.FENCE) {
              addBoxToBuffers(opaqueBuf, x + 0.5, y + 0.65, z + 0.42, 0.5, 0.14, 0.16, def.tiles, 0.95);
              addBoxToBuffers(opaqueBuf, x + 0.5, y + 0.32, z + 0.42, 0.5, 0.14, 0.16, def.tiles, 0.95);
            }
            if (this.world.getBlock(x - 1, y, z) === BLOCK_ID.FENCE) {
              addBoxToBuffers(opaqueBuf, x, y + 0.65, z + 0.42, 0.5, 0.14, 0.16, def.tiles, 0.95);
              addBoxToBuffers(opaqueBuf, x, y + 0.32, z + 0.42, 0.5, 0.14, 0.16, def.tiles, 0.95);
            }
            if (this.world.getBlock(x, y, z + 1) === BLOCK_ID.FENCE) {
              addBoxToBuffers(opaqueBuf, x + 0.42, y + 0.65, z + 0.5, 0.16, 0.14, 0.5, def.tiles, 0.95);
              addBoxToBuffers(opaqueBuf, x + 0.42, y + 0.32, z + 0.5, 0.16, 0.14, 0.5, def.tiles, 0.95);
            }
            if (this.world.getBlock(x, y, z - 1) === BLOCK_ID.FENCE) {
              addBoxToBuffers(opaqueBuf, x + 0.42, y + 0.65, z, 0.16, 0.14, 0.5, def.tiles, 0.95);
              addBoxToBuffers(opaqueBuf, x + 0.42, y + 0.32, z, 0.16, 0.14, 0.5, def.tiles, 0.95);
            }
            continue;
          }

          const targetBuf = def.transparent
            ? transBuf
            : def.emissive
              ? emissiveBuf
              : opaqueBuf;

          const isLiquidTopLowered =
            (id === BLOCK_ID.WATER || id === BLOCK_ID.LAVA) &&
            this.world.getBlock(x, y + 1, z) !== id;

          for (const face of FACES) {
            const nx = x + face.dir[0];
            const ny = y + face.dir[1];
            const nz = z + face.dir[2];
            const neighborId = this.world.getBlock(nx, ny, nz);

            if (def.transparent || def.liquid) {
              if (neighborId === id || this.world.isOpaque(nx, ny, nz)) continue;
            } else {
              if (this.world.isOpaque(nx, ny, nz)) continue;
            }

            const base = targetBuf.positions.length / 3;
            for (const corner of face.corners) {
              const pyOffset = isLiquidTopLowered && corner[1] === 1 ? 0.86 : corner[1];
              targetBuf.positions.push(x + corner[0], y + pyOffset, z + corner[2]);
              targetBuf.normals.push(face.dir[0], face.dir[1], face.dir[2]);

              const ao = def.transparent || def.emissive
                ? 1.0
                : computeCornerAO(this.world, x, y, z, face.dir, corner);
              const lit = face.shade * ao;
              targetBuf.colors.push(lit, lit, lit);
            }
            pushTileUVs(targetBuf.uvs, def.tiles[face.name]);
            targetBuf.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
          }
        }
      }
    }

    const meshes = [];
    const opaqueGeo = buildGeometry(opaqueBuf);
    if (opaqueGeo) {
      const m = new THREE.Mesh(opaqueGeo, this.opaqueMat);
      m.castShadow = true;
      m.receiveShadow = true;
      this.group.add(m);
      meshes.push(m);
    }

    const transGeo = buildGeometry(transBuf);
    if (transGeo) {
      const m = new THREE.Mesh(transGeo, this.waterMat);
      m.receiveShadow = true;
      this.group.add(m);
      meshes.push(m);
    }

    const emissiveGeo = buildGeometry(emissiveBuf);
    if (emissiveGeo) {
      const m = new THREE.Mesh(emissiveGeo, this.emissiveMat);
      this.group.add(m);
      meshes.push(m);
    }

    this.chunkEntries.set(key, meshes);
  }
}
