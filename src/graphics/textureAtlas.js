import * as THREE from 'three';
import { TILE } from '../data/blocks.js';

/**
 * Gera um atlas de texturas 256x256 (16x16 tiles de 16x16 pixels) em estilo Minecraft pixel-art.
 */
export const ATLAS_GRID = 16;
export const TILE_SIZE = 16;

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function drawTile(ctx, [tx, ty], painter) {
  const ox = tx * TILE_SIZE;
  const oy = ty * TILE_SIZE;
  const px = (x, y, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(ox + x, oy + y, 1, 1);
  };
  painter(px, ox, oy);
}

export function createVoxelAtlasTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_GRID * TILE_SIZE;
  canvas.height = ATLAS_GRID * TILE_SIZE;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const rng = seededRand(20261210);

  // 1. Grama topo
  drawTile(ctx, TILE.GRASS_TOP, (px) => {
    const palette = ['#4fa93b', '#5bb844', '#469734', '#63c24b', '#3f8a2e'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        px(x, y, palette[Math.floor(rng() * palette.length)]);
      }
    }
  });

  // 2. Terra
  drawTile(ctx, TILE.DIRT, (px) => {
    const palette = ['#7f5534', '#724a2c', '#8b5e3b', '#694326', '#946846'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        px(x, y, palette[Math.floor(rng() * palette.length)]);
      }
    }
  });

  // 3. Grama lateral
  drawTile(ctx, TILE.GRASS_SIDE, (px) => {
    const dirt = ['#7f5534', '#724a2c', '#8b5e3b', '#694326'];
    const grass = ['#4fa93b', '#5bb844', '#469734', '#63c24b'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const edge = 3 + ((x * 5 + 2) % 3);
        if (y <= edge) {
          px(x, y, grass[Math.floor(rng() * grass.length)]);
        } else {
          px(x, y, dirt[Math.floor(rng() * dirt.length)]);
        }
      }
    }
  });

  // 4. Pedra
  drawTile(ctx, TILE.STONE, (px) => {
    const palette = ['#878b91', '#7a7e84', '#9499a0', '#6d7178', '#a0a5ad'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        let col = palette[Math.floor(rng() * palette.length)];
        if ((y % 5 === 0 && (x + y) % 7 < 3)) col = '#666a70';
        px(x, y, col);
      }
    }
  });

  // 5. Areia
  drawTile(ctx, TILE.SAND, (px) => {
    const palette = ['#e8d89e', '#decb8d', '#efe1ae', '#d3be7d'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        px(x, y, palette[Math.floor(rng() * palette.length)]);
      }
    }
  });

  // 6. Água
  drawTile(ctx, TILE.WATER, (px) => {
    const palette = ['#2a8be2', '#2680d4', '#3398ee', '#4fb2f7'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const wave = ((x + y * 2) % 8 === 0) ? '#72c9ff' : palette[Math.floor(rng() * 3)];
        px(x, y, wave);
      }
    }
  });

  // 7. Tronco Carvalho Topo
  drawTile(ctx, TILE.OAK_TOP, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const border = x === 0 || y === 0 || x === 15 || y === 15;
        const ring = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
        if (border) px(x, y, '#593b21');
        else if (Math.floor(ring) % 2 === 0) px(x, y, '#b88b58');
        else px(x, y, '#9d7244');
      }
    }
  });

  // 8. Tronco Carvalho Lateral
  drawTile(ctx, TILE.OAK_SIDE, (px) => {
    const bark = ['#684527', '#5a3a1f', '#76502e', '#4c3018'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const stripe = x % 3 === 0 ? bark[3] : bark[Math.floor(rng() * 3)];
        px(x, y, stripe);
      }
    }
  });

  // 9. Folhas Carvalho
  drawTile(ctx, TILE.OAK_LEAVES, (px) => {
    const palette = ['#3d8a27', '#337520', '#4ca133', '#275c18', '#5db641'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        px(x, y, palette[Math.floor(rng() * palette.length)]);
      }
    }
  });

  // 10. Tronco Pinheiro
  drawTile(ctx, TILE.PINE_SIDE, (px) => {
    const bark = ['#4b301c', '#3c2615', '#5a3a22'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        px(x, y, (x % 4 === 1) ? '#342011' : bark[Math.floor(rng() * bark.length)]);
      }
    }
  });

  // 11. Folhas Pinheiro
  drawTile(ctx, TILE.PINE_LEAVES, (px) => {
    const palette = ['#265c2b', '#1f4d24', '#317036', '#193d1d'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        px(x, y, palette[Math.floor(rng() * palette.length)]);
      }
    }
  });

  // 12. Tábuas de Madeira
  drawTile(ctx, TILE.PLANKS, (px) => {
    const wood = ['#bc884f', '#ae7b44', '#c9965c', '#9d6c38'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if (y % 4 === 0 || (x === 8 && y < 8) || (x === 3 && y >= 8)) {
          px(x, y, '#7f5327');
        } else {
          px(x, y, wood[Math.floor(rng() * wood.length)]);
        }
      }
    }
  });

  // 13. Pedregulho
  drawTile(ctx, TILE.COBBLESTONE, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const mortar = (y % 4 === 0) || ((x + (Math.floor(y / 4) * 3)) % 5 === 0);
        if (mortar) px(x, y, '#54585e');
        else px(x, y, rng() > 0.5 ? '#868b92' : '#73777e');
      }
    }
  });

  // 14 & 15. Pedestal Esculpido (topo e lado, estilo Imagem 1)
  drawTile(ctx, TILE.PEDESTAL_TOP, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const edge = x === 0 || y === 0 || x === 15 || y === 15;
        const inner = x === 2 || y === 2 || x === 13 || y === 13;
        if (edge) px(x, y, '#6d727a');
        else if (inner) px(x, y, '#bcc1c9');
        else px(x, y, rng() > 0.5 ? '#9ba0a8' : '#8e939b');
      }
    }
  });

  drawTile(ctx, TILE.PEDESTAL_SIDE, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const trim = y < 2 || y > 13;
        const frame = x === 1 || x === 14 || y === 3 || y === 12;
        if (trim) px(x, y, '#b5bac2');
        else if (frame) px(x, y, '#686d75');
        else px(x, y, rng() > 0.5 ? '#91969e' : '#858a92');
      }
    }
  });

  // 16. Minério de Carvão
  drawTile(ctx, TILE.ORE_COAL, (px) => {
    const stone = ['#858990', '#797d84', '#92979e'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        px(x, y, stone[Math.floor(rng() * stone.length)]);
      }
    }
    const flecks = [
      [3, 3], [4, 3], [3, 4], [10, 4], [11, 4], [11, 5],
      [5, 9], [6, 9], [6, 10], [11, 11], [12, 11], [12, 12], [2, 12]
    ];
    flecks.forEach(([fx, fy]) => px(fx, fy, '#1d1f24'));
  });

  // 17. Cristal Solar (azul-turquesa / ouro brilhante na pedra)
  drawTile(ctx, TILE.ORE_CRYSTAL, (px) => {
    const stone = ['#6e727a', '#63676e', '#7c8089'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        px(x, y, stone[Math.floor(rng() * stone.length)]);
      }
    }
    const gems = [
      [3, 4, '#22d3ee'], [4, 4, '#67e8f9'], [4, 5, '#0891b2'],
      [10, 3, '#fbbf24'], [11, 3, '#fde68a'], [11, 4, '#f59e0b'],
      [7, 9, '#22d3ee'], [8, 9, '#a5f3fc'], [8, 10, '#06b6d4'],
      [12, 11, '#fbbf24'], [12, 12, '#fef08a']
    ];
    gems.forEach(([gx, gy, c]) => px(gx, gy, c));
  });

  // 18. Neve
  drawTile(ctx, TILE.SNOW, (px) => {
    const snow = ['#f3f8fc', '#e7f1f9', '#ffffff', '#dceaf6'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        px(x, y, snow[Math.floor(rng() * snow.length)]);
      }
    }
  });

  // 19. Gelo Cristalino
  drawTile(ctx, TILE.ICE, (px) => {
    const ice = ['#7fd7f7', '#95e2fb', '#6bc6ea', '#b7ecfd'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const streak = (x + y) % 7 === 0 ? '#dcf5ff' : ice[Math.floor(rng() * 3)];
        px(x, y, streak);
      }
    }
  });

  // 20. Obsidiana
  drawTile(ctx, TILE.OBSIDIAN, (px) => {
    const obs = ['#1d142b', '#261a38', '#150e20', '#33244a'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        px(x, y, obs[Math.floor(rng() * obs.length)]);
      }
    }
  });

  // 21. Magma Rachado (estilo Imagem 5!)
  drawTile(ctx, TILE.MAGMA, (px) => {
    const rock = ['#2a1b24', '#38222a', '#21141c'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const crack = ((x * 3 + y * 5) % 11 === 0) || ((x * 7 - y * 3 + 32) % 13 === 0);
        const hot = ((x + y) % 9 === 0) && crack;
        if (hot) px(x, y, '#fde047');
        else if (crack) px(x, y, '#f97316');
        else px(x, y, rock[Math.floor(rng() * rock.length)]);
      }
    }
  });

  // 22. Lava
  drawTile(ctx, TILE.LAVA, (px) => {
    const lava = ['#ff6b14', '#ff8c1a', '#ea4c0e', '#ffd43b'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const bright = ((x * 2 + y * 3) % 7 === 0);
        px(x, y, bright ? lava[3] : lava[Math.floor(rng() * 3)]);
      }
    }
  });

  // 23. Cerca
  drawTile(ctx, TILE.FENCE, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const post = x >= 5 && x <= 10;
        const rail = (y >= 4 && y <= 6) || (y >= 10 && y <= 12);
        if (post || rail) px(x, y, (x + y) % 3 === 0 ? '#78502a' : '#966639');
        else px(x, y, '#593b1e');
      }
    }
  });

  // 24. Tocha
  drawTile(ctx, TILE.TORCH, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if (y < 5 && x >= 5 && x <= 10) {
          px(x, y, y < 2 ? '#fef08a' : '#fb923c');
        } else if (x >= 6 && x <= 9) {
          px(x, y, (y % 2 === 0) ? '#784c27' : '#5e391b');
        } else {
          px(x, y, '#3d2817');
        }
      }
    }
  });

  // 25. Fogueira Topo
  drawTile(ctx, TILE.CAMPFIRE_TOP, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const dist = Math.hypot(x - 7.5, y - 7.5);
        if (dist < 2.8) px(x, y, '#fef08a');
        else if (dist < 4.8) px(x, y, '#f97316');
        else if (dist < 6.4) px(x, y, '#7c3f1d');
        else px(x, y, '#6e737b');
      }
    }
  });

  // 26. Fogueira Lado
  drawTile(ctx, TILE.CAMPFIRE_SIDE, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if (y < 5 && x >= 4 && x <= 11) {
          px(x, y, (x + y) % 2 === 0 ? '#fb923c' : '#fde047');
        } else if (y >= 5 && y <= 9 && x >= 2 && x <= 13) {
          px(x, y, '#694020');
        } else {
          px(x, y, (x + y) % 4 === 0 ? '#5c6066' : '#7b8088');
        }
      }
    }
  });

  // 27. Neve Lateral sobre Terra
  drawTile(ctx, TILE.SNOW_GRASS_SIDE, (px) => {
    const dirt = ['#7f5534', '#724a2c', '#8b5e3b'];
    const snow = ['#f3f8fc', '#e5f0f9', '#ffffff'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const edge = 3 + ((x * 3 + 1) % 3);
        px(x, y, y <= edge ? snow[Math.floor(rng() * 3)] : dirt[Math.floor(rng() * 3)]);
      }
    }
  });

  // 28. Mesa de Crafting Topo
  drawTile(ctx, TILE.CRAFT_TOP, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const border = x === 0 || y === 0 || x === 15 || y === 15;
        const grid = x % 4 === 0 || y % 4 === 0;
        if (border) px(x, y, '#69401f');
        else if (grid) px(x, y, '#472a14');
        else px(x, y, (x + y) % 3 === 0 ? '#c28b51' : '#b0783f');
      }
    }
  });

  // 29. Mesa de Crafting Lado (ferramentas pintadas)
  drawTile(ctx, TILE.CRAFT_SIDE, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if (y < 3) px(x, y, '#8f592c');
        else if (x === 0 || x === 15 || y === 15) px(x, y, '#633c1c');
        else if (y >= 5 && y <= 11 && (x === 4 || x === 5 || x === 10 || x === 11)) px(x, y, '#cbd5e1');
        else px(x, y, (x + y) % 2 === 0 ? '#b8834b' : '#a8743e');
      }
    }
  });

  // 30. Baú Topo
  drawTile(ctx, TILE.CHEST_TOP, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const border = x <= 1 || y <= 1 || x >= 14 || y >= 14;
        px(x, y, border ? '#593616' : (y % 4 === 0 ? '#7c4c22' : '#9c6430'));
      }
    }
  });

  // 31. Baú Frente (com fecho dourado)
  drawTile(ctx, TILE.CHEST_FRONT, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if (x >= 6 && x <= 9 && y >= 5 && y <= 8) px(x, y, '#facc15');
        else if (y === 6) px(x, y, '#3f250e');
        else if (x <= 1 || y <= 1 || x >= 14 || y >= 14) px(x, y, '#593616');
        else px(x, y, (x + y) % 3 === 0 ? '#8c5829' : '#9c6430');
      }
    }
  });

  // 32 & 33. Cama do Explorador (travesseiro claro + cobertor vermelho)
  drawTile(ctx, TILE.BED_TOP, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if (y < 5) px(x, y, (x === 1 || x === 14 || y === 0) ? '#cbd5e1' : '#f8fafc');
        else if (y === 5) px(x, y, '#e2e8f0');
        else px(x, y, (x + y) % 4 === 0 ? '#b91c1c' : '#dc2626');
      }
    }
  });

  drawTile(ctx, TILE.BED_SIDE, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if (y < 9) px(x, y, x < 5 ? '#f1f5f9' : '#dc2626');
        else if (y >= 9 && y <= 12) px(x, y, '#8c5829');
        else px(x, y, (x < 3 || x > 12) ? '#593616' : '#3a2210');
      }
    }
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;

  return texture;
}
