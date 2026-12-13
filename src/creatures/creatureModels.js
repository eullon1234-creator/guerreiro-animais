import * as THREE from 'three';

const matCache = new Map();
const patternTexCache = new Map();
const unitBox = new THREE.BoxGeometry(1, 1, 1);

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Gera mini-texturas pixel-art 16x16 brancas em escala de cinza para multiplicar pela cor do material,
 * dando riqueza voxel (pelagem, escamas hexagonais, pedra granito, chama granulada, gelo e musgo).
 */
function getPatternTexture(pattern = 'fur') {
  if (pattern === 'solid') return null;
  if (patternTexCache.has(pattern)) return patternTexCache.get(pattern);

  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const rng = seededRand(pattern.length * 919 + 42);

  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      let lum = 235;
      if (pattern === 'shell') {
        const hex = (x % 6 === 0) || (y % 6 === 0) || ((x + y) % 8 === 0);
        lum = hex ? 170 : 230 + Math.floor(rng() * 25);
      } else if (pattern === 'stone') {
        lum = (x * 3 + y * 5) % 11 === 0 ? 175 : 210 + Math.floor(rng() * 42);
      } else if (pattern === 'flame') {
        lum = 205 + ((x + y) % 3) * 20 + Math.floor(rng() * 14);
      } else if (pattern === 'ice') {
        lum = (x + y) % 5 === 0 ? 255 : 205 + Math.floor(rng() * 35);
      } else if (pattern === 'moss') {
        lum = rng() < 0.2 ? 190 : 225 + Math.floor(rng() * 30);
      } else {
        // fur / feather
        const streak = (y % 3 === 0 && rng() < 0.45) ? 200 : 228;
        lum = streak + Math.floor(rng() * 27);
      }
      lum = Math.max(120, Math.min(255, lum));
      ctx.fillStyle = `rgb(${lum},${lum},${lum})`;
      ctx.fillRect(x, y, 1, 1);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  patternTexCache.set(pattern, tex);
  return tex;
}

let currentMeshShiny = false;

function tintShinyColor(hex) {
  return new THREE.Color(hex).offsetHSL(0.14, 0.14, 0.06).getStyle();
}

function getMat(color, emissive = false, pattern = 'fur', shiny = false) {
  const finalColor = shiny && pattern !== 'solid' ? tintShinyColor(color) : color;
  const key = `${finalColor}_${emissive ? 'E' : 'L'}_${pattern}`;
  if (!matCache.has(key)) {
    const map = getPatternTexture(pattern);
    const opts = map ? { color: finalColor, map } : { color: finalColor };
    if (emissive) {
      matCache.set(key, new THREE.MeshBasicMaterial(opts));
    } else {
      matCache.set(key, new THREE.MeshLambertMaterial(opts));
    }
  }
  return matCache.get(key);
}

function addPart(parent, w, h, d, x, y, z, color, emissive = false, pattern = 'fur', shiny = currentMeshShiny) {
  const mesh = new THREE.Mesh(unitBox, getMat(color, emissive, pattern, shiny));
  mesh.scale.set(w, h, d);
  mesh.position.set(x, y, z);
  mesh.castShadow = !emissive;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/**
 * Constrói o modelo 3D voxel articulado para qualquer um dos 10 Guerreiros Animais (com evolução + Luminoso).
 * Frente voltada para +Z.
 */
export function createCreatureMesh(speciesId, scale = 1.0, evolved = false, shiny = false) {
  currentMeshShiny = Boolean(shiny);
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const headPivot = new THREE.Group();
  bodyPivot.add(headPivot);

  const tailPivot = new THREE.Group();
  bodyPivot.add(tailPivot);

  const legs = [];
  const wings = [];
  let isFlying = false;

  switch (speciesId) {
    case 'lobo_brasa': {
      // Corpo vermelho-escuro com pelagem pixelada + juba e cauda flamejantes
      addPart(bodyPivot, 0.72, 0.54, 1.12, 0, 0.76, 0, '#991b1b', false, 'fur');
      addPart(bodyPivot, 0.88, 0.62, 0.45, 0, 0.9, 0.36, '#ea580c', true, 'flame');
      addPart(bodyPivot, 0.78, 0.42, 0.35, 0, 1.08, 0.32, '#facc15', true, 'flame');
      addPart(bodyPivot, 0.44, 0.28, 0.5, 0, 1.06, -0.05, '#f97316', true, 'flame');

      headPivot.position.set(0, 1.02, 0.62);
      addPart(headPivot, 0.62, 0.54, 0.58, 0, 0, 0.12, '#b91c1c', false, 'fur');
      addPart(headPivot, 0.36, 0.24, 0.32, 0, -0.1, 0.48, '#dc2626', false, 'fur');
      addPart(headPivot, 0.12, 0.1, 0.08, 0, -0.04, 0.65, '#111827', false, 'solid');
      addPart(headPivot, 0.16, 0.28, 0.14, -0.2, 0.36, 0.05, '#7f1d1d', false, 'fur');
      addPart(headPivot, 0.16, 0.28, 0.14, 0.2, 0.36, 0.05, '#7f1d1d', false, 'fur');
      addPart(headPivot, 0.08, 0.18, 0.08, -0.2, 0.38, 0.08, '#fb923c', true, 'flame');
      addPart(headPivot, 0.08, 0.18, 0.08, 0.2, 0.38, 0.08, '#fb923c', true, 'flame');
      addPart(headPivot, 0.12, 0.1, 0.06, -0.16, 0.06, 0.42, '#fef08a', true, 'solid');
      addPart(headPivot, 0.12, 0.1, 0.06, 0.16, 0.06, 0.42, '#fef08a', true, 'solid');

      [
        [-0.22, 0.5, 0.38],
        [0.22, 0.5, 0.38],
        [-0.22, 0.5, -0.38],
        [0.22, 0.5, -0.38]
      ].forEach(([lx, ly, lz]) => {
        const leg = new THREE.Group();
        leg.position.set(lx, ly, lz);
        addPart(leg, 0.2, 0.5, 0.2, 0, -0.25, 0, '#7f1d1d', false, 'fur');
        addPart(leg, 0.21, 0.12, 0.23, 0, -0.44, 0.03, '#ea580c', true, 'flame');
        bodyPivot.add(leg);
        legs.push(leg);
      });

      tailPivot.position.set(0, 0.88, -0.58);
      addPart(tailPivot, 0.24, 0.24, 0.45, 0, 0.15, -0.18, '#b91c1c', false, 'fur');
      addPart(tailPivot, 0.32, 0.38, 0.34, 0, 0.35, -0.38, '#f97316', true, 'flame');
      addPart(tailPivot, 0.22, 0.28, 0.22, 0, 0.52, -0.44, '#fde047', true, 'flame');

      if (evolved) {
        // Lobo-Vulcão: ombreiras de obsidiana + crista dorsal flamejante
        addPart(bodyPivot, 0.32, 0.22, 0.34, -0.44, 1.02, 0.28, '#291a38', false, 'stone');
        addPart(bodyPivot, 0.32, 0.22, 0.34, 0.44, 1.02, 0.28, '#291a38', false, 'stone');
        addPart(headPivot, 0.16, 0.26, 0.24, 0, 0.38, 0.05, '#fde047', true, 'flame');
      }
      break;
    }

    case 'tartafluxo': {
      addPart(bodyPivot, 1.06, 0.48, 1.18, 0, 0.68, 0, '#1e3a8a', false, 'shell');
      addPart(bodyPivot, 0.86, 0.22, 0.94, 0, 0.96, 0, '#1d4ed8', false, 'shell');
      addPart(bodyPivot, 0.54, 0.08, 0.6, 0, 1.08, 0, '#38bdf8', false, 'shell');
      addPart(bodyPivot, 0.92, 0.16, 1.04, 0, 0.42, 0, '#99f6e4', false, 'shell');

      headPivot.position.set(0, 0.62, 0.68);
      addPart(headPivot, 0.48, 0.42, 0.48, 0, 0, 0.14, '#2dd4bf', false, 'shell');
      addPart(headPivot, 0.1, 0.1, 0.06, -0.14, 0.06, 0.38, '#0f172a', false, 'solid');
      addPart(headPivot, 0.1, 0.1, 0.06, 0.14, 0.06, 0.38, '#0f172a', false, 'solid');
      addPart(headPivot, 0.04, 0.05, 0.07, -0.14, 0.08, 0.39, '#ffffff', true, 'solid');
      addPart(headPivot, 0.04, 0.05, 0.07, 0.14, 0.08, 0.39, '#ffffff', true, 'solid');

      [
        [-0.44, 0.4, 0.4],
        [0.44, 0.4, 0.4],
        [-0.44, 0.4, -0.4],
        [0.44, 0.4, -0.4]
      ].forEach(([lx, ly, lz]) => {
        const leg = new THREE.Group();
        leg.position.set(lx, ly, lz);
        addPart(leg, 0.28, 0.38, 0.28, 0, -0.2, 0, '#14b8a6', false, 'shell');
        addPart(leg, 0.31, 0.1, 0.31, 0, -0.35, 0.02, '#e0f2fe', false, 'ice');
        bodyPivot.add(leg);
        legs.push(leg);
      });

      tailPivot.position.set(0, 0.48, -0.62);
      addPart(tailPivot, 0.18, 0.16, 0.26, 0, 0, -0.1, '#2dd4bf', false, 'shell');

      if (evolved) {
        // Leviatã-Casco: cristais oceânicos ciano no casco + barbatanas na cabeça
        addPart(bodyPivot, 0.22, 0.34, 0.22, -0.22, 1.18, -0.1, '#22d3ee', true, 'ice');
        addPart(bodyPivot, 0.22, 0.34, 0.22, 0.22, 1.18, -0.1, '#22d3ee', true, 'ice');
        addPart(bodyPivot, 0.26, 0.42, 0.26, 0, 1.24, 0.16, '#67e8f9', true, 'ice');
        addPart(headPivot, 0.12, 0.22, 0.24, -0.28, 0.12, 0.02, '#38bdf8', true, 'ice');
        addPart(headPivot, 0.12, 0.22, 0.24, 0.28, 0.12, 0.02, '#38bdf8', true, 'ice');
      }
      break;
    }

    case 'cervo_folha': {
      addPart(bodyPivot, 0.64, 0.56, 1.08, 0, 0.94, 0, '#4d7c0f', false, 'moss');
      addPart(bodyPivot, 0.56, 0.16, 0.85, 0, 1.24, -0.05, '#65a30d', false, 'moss');
      addPart(bodyPivot, 0.34, 0.48, 0.36, 0, 1.22, 0.42, '#65a30d', false, 'moss');

      headPivot.position.set(0, 1.48, 0.52);
      addPart(headPivot, 0.46, 0.42, 0.48, 0, 0, 0.08, '#4d7c0f', false, 'moss');
      addPart(headPivot, 0.28, 0.22, 0.28, 0, -0.08, 0.38, '#a16207', false, 'fur');
      addPart(headPivot, 0.1, 0.1, 0.06, -0.14, 0.05, 0.32, '#14532d', false, 'solid');
      addPart(headPivot, 0.1, 0.1, 0.06, 0.14, 0.05, 0.32, '#14532d', false, 'solid');
      addPart(headPivot, 0.2, 0.14, 0.1, -0.28, 0.14, -0.02, '#65a30d', false, 'moss');
      addPart(headPivot, 0.2, 0.14, 0.1, 0.28, 0.14, -0.02, '#65a30d', false, 'moss');
      [-1, 1].forEach((side) => {
        addPart(headPivot, 0.08, 0.42, 0.08, side * 0.16, 0.38, 0, '#78350f', false, 'stone');
        addPart(headPivot, 0.22, 0.08, 0.08, side * 0.24, 0.46, 0, '#78350f', false, 'stone');
        addPart(headPivot, 0.24, 0.22, 0.22, side * 0.28, 0.58, 0, '#4ade80', false, 'moss');
        addPart(headPivot, 0.16, 0.16, 0.16, side * 0.15, 0.64, 0.05, '#22c55e', false, 'moss');
        addPart(headPivot, 0.1, 0.1, 0.1, side * 0.32, 0.68, 0.06, '#facc15', true, 'solid');
      });

      [
        [-0.2, 0.68, 0.38],
        [0.2, 0.68, 0.38],
        [-0.2, 0.68, -0.38],
        [0.2, 0.68, -0.38]
      ].forEach(([lx, ly, lz]) => {
        const leg = new THREE.Group();
        leg.position.set(lx, ly, lz);
        addPart(leg, 0.15, 0.68, 0.15, 0, -0.34, 0, '#713f12', false, 'fur');
        addPart(leg, 0.16, 0.12, 0.17, 0, -0.62, 0, '#365314', false, 'moss');
        bodyPivot.add(leg);
        legs.push(leg);
      });

      tailPivot.position.set(0, 1.08, -0.56);
      addPart(tailPivot, 0.18, 0.2, 0.18, 0, 0.06, -0.08, '#a3e635', false, 'moss');

      if (evolved) {
        // Guardião-Bosque: coroa solar dourada nos chifres e manto floral
        addPart(bodyPivot, 0.72, 0.24, 0.52, 0, 1.24, 0.24, '#22c55e', false, 'moss');
        addPart(headPivot, 0.18, 0.24, 0.18, 0, 0.54, 0.05, '#fde047', true, 'flame');
      }
      break;
    }

    case 'ursopedra': {
      addPart(bodyPivot, 1.15, 0.92, 1.48, 0, 0.96, 0, '#78716c', false, 'stone');
      addPart(bodyPivot, 1.24, 0.48, 0.62, 0, 1.12, 0.35, '#57534e', false, 'stone');
      addPart(bodyPivot, 0.22, 0.42, 0.22, -0.58, 1.44, 0.36, '#b45309', false, 'ice');
      addPart(bodyPivot, 0.22, 0.42, 0.22, 0.58, 1.44, 0.36, '#b45309', false, 'ice');
      addPart(bodyPivot, 0.16, 0.32, 0.16, -0.45, 1.46, 0.12, '#d97706', false, 'ice');
      addPart(bodyPivot, 0.16, 0.32, 0.16, 0.45, 1.46, 0.12, '#d97706', false, 'ice');

      headPivot.position.set(0, 1.08, 0.84);
      addPart(headPivot, 0.78, 0.68, 0.64, 0, 0, 0.12, '#78716c', false, 'stone');
      addPart(headPivot, 0.42, 0.3, 0.28, 0, -0.14, 0.48, '#a8a29e', false, 'stone');
      addPart(headPivot, 0.16, 0.12, 0.08, 0, -0.06, 0.63, '#1c1917', false, 'solid');
      addPart(headPivot, 0.2, 0.2, 0.14, -0.3, 0.36, 0.05, '#57534e', false, 'stone');
      addPart(headPivot, 0.2, 0.2, 0.14, 0.3, 0.36, 0.05, '#57534e', false, 'stone');
      addPart(headPivot, 0.12, 0.1, 0.06, -0.18, 0.08, 0.44, '#fbbf24', true, 'solid');
      addPart(headPivot, 0.12, 0.1, 0.06, 0.18, 0.08, 0.44, '#fbbf24', true, 'solid');

      [
        [-0.38, 0.58, 0.46],
        [0.38, 0.58, 0.46],
        [-0.38, 0.58, -0.46],
        [0.38, 0.58, -0.46]
      ].forEach(([lx, ly, lz]) => {
        const leg = new THREE.Group();
        leg.position.set(lx, ly, lz);
        addPart(leg, 0.34, 0.58, 0.34, 0, -0.29, 0, '#57534e', false, 'stone');
        bodyPivot.add(leg);
        legs.push(leg);
      });

      tailPivot.position.set(0, 0.9, -0.76);
      addPart(tailPivot, 0.22, 0.22, 0.2, 0, 0, -0.06, '#57534e', false, 'stone');
      if (evolved) {
        // Colosso-Âmbar: torres maiores de cristal âmbar e coroa de granito
        addPart(bodyPivot, 0.3, 0.56, 0.3, -0.64, 1.56, 0.34, '#f59e0b', true, 'ice');
        addPart(bodyPivot, 0.3, 0.56, 0.3, 0.64, 1.56, 0.34, '#f59e0b', true, 'ice');
        addPart(headPivot, 0.52, 0.2, 0.44, 0, 0.42, 0.08, '#b45309', true, 'ice');
      }
      break;
    }

    case 'falcao_trovao': {
      isFlying = true;
      bodyPivot.position.y = 0.95;
      addPart(bodyPivot, 0.5, 0.48, 0.85, 0, 0.25, 0, '#eab308', false, 'fur');
      addPart(bodyPivot, 0.52, 0.26, 0.46, 0, 0.35, 0.08, '#1f2937', false, 'fur');

      headPivot.position.set(0, 0.48, 0.46);
      addPart(headPivot, 0.42, 0.4, 0.42, 0, 0, 0.08, '#facc15', false, 'fur');
      addPart(headPivot, 0.14, 0.22, 0.26, 0, 0.24, -0.06, '#fef08a', false, 'fur');
      addPart(headPivot, 0.18, 0.16, 0.28, 0, -0.06, 0.36, '#f59e0b', false, 'solid');
      addPart(headPivot, 0.08, 0.08, 0.06, -0.15, 0.06, 0.26, '#38bdf8', true, 'solid');
      addPart(headPivot, 0.08, 0.08, 0.06, 0.15, 0.06, 0.26, '#38bdf8', true, 'solid');

      [-1, 1].forEach((side) => {
        const wing = new THREE.Group();
        wing.position.set(side * 0.26, 0.38, 0.05);
        addPart(wing, 0.72, 0.1, 0.48, side * 0.36, 0, 0, '#facc15', false, 'fur');
        addPart(wing, 0.44, 0.09, 0.36, side * 0.88, 0.04, -0.06, '#1f2937', false, 'fur');
        if (evolved) {
          addPart(wing, 0.28, 0.12, 0.28, side * 1.12, 0.08, -0.04, '#38bdf8', true, 'flame');
        }
        bodyPivot.add(wing);
        wings.push({ mesh: wing, side });
      });

      tailPivot.position.set(0, 0.24, -0.44);
      addPart(tailPivot, 0.42, 0.08, 0.46, 0, 0, -0.22, '#1f2937', false, 'fur');
      addPart(tailPivot, 0.16, 0.09, 0.4, 0, 0.02, -0.22, '#facc15', false, 'fur');
      if (evolved) {
        // Águia-Tempestade: dupla crista elétrica brilhante
        addPart(headPivot, 0.12, 0.3, 0.24, -0.12, 0.32, -0.06, '#38bdf8', true, 'flame');
        addPart(headPivot, 0.12, 0.3, 0.24, 0.12, 0.32, -0.06, '#38bdf8', true, 'flame');
      }
      break;
    }

    case 'sapo_veneno': {
      addPart(bodyPivot, 0.92, 0.56, 0.94, 0, 0.52, 0, '#581c87', false, 'shell');
      addPart(bodyPivot, 0.82, 0.16, 0.8, 0, 0.28, 0.06, '#7e22ce', false, 'shell');
      addPart(bodyPivot, 0.22, 0.12, 0.22, -0.24, 0.82, -0.1, '#4ade80', true, 'moss');
      addPart(bodyPivot, 0.22, 0.12, 0.22, 0.24, 0.82, -0.1, '#4ade80', true, 'moss');
      addPart(bodyPivot, 0.26, 0.12, 0.22, 0, 0.82, -0.32, '#22c55e', true, 'moss');

      headPivot.position.set(0, 0.66, 0.34);
      addPart(headPivot, 0.8, 0.36, 0.44, 0, 0, 0.1, '#6b21a8', false, 'shell');
      addPart(headPivot, 0.22, 0.22, 0.22, -0.26, 0.22, 0.14, '#facc15', true, 'solid');
      addPart(headPivot, 0.22, 0.22, 0.22, 0.26, 0.22, 0.14, '#facc15', true, 'solid');
      addPart(headPivot, 0.1, 0.1, 0.08, -0.26, 0.22, 0.24, '#111827', false, 'solid');
      addPart(headPivot, 0.1, 0.1, 0.08, 0.26, 0.22, 0.24, '#111827', false, 'solid');

      [
        [-0.4, 0.34, 0.32],
        [0.4, 0.34, 0.32],
        [-0.44, 0.34, -0.32],
        [0.44, 0.34, -0.32]
      ].forEach(([lx, ly, lz]) => {
        const leg = new THREE.Group();
        leg.position.set(lx, ly, lz);
        addPart(leg, 0.24, 0.34, 0.28, 0, -0.17, 0, '#4c1d95', false, 'shell');
        bodyPivot.add(leg);
        legs.push(leg);
      });

      if (evolved) {
        // Rei-Tóxico: coroa real de esporos neon e bulbos dorsais grandes
        addPart(headPivot, 0.36, 0.16, 0.24, 0, 0.26, 0.04, '#fde047', true, 'moss');
        addPart(bodyPivot, 0.34, 0.26, 0.34, -0.26, 0.9, -0.18, '#22c55e', true, 'moss');
        addPart(bodyPivot, 0.34, 0.26, 0.34, 0.26, 0.9, -0.18, '#22c55e', true, 'moss');
      }
      break;
    }

    case 'raposa_sombra': {
      addPart(bodyPivot, 0.6, 0.48, 1.02, 0, 0.72, 0, '#18181b', false, 'fur');
      addPart(bodyPivot, 0.64, 0.38, 0.34, 0, 0.78, 0.35, '#27272a', false, 'fur');

      headPivot.position.set(0, 0.98, 0.56);
      addPart(headPivot, 0.54, 0.46, 0.52, 0, 0, 0.1, '#18181b', false, 'fur');
      addPart(headPivot, 0.28, 0.2, 0.3, 0, -0.1, 0.42, '#27272a', false, 'fur');
      addPart(headPivot, 0.16, 0.32, 0.14, -0.18, 0.36, 0.04, '#18181b', false, 'fur');
      addPart(headPivot, 0.16, 0.32, 0.14, 0.18, 0.36, 0.04, '#18181b', false, 'fur');
      addPart(headPivot, 0.12, 0.14, 0.12, -0.18, 0.5, 0.04, '#c084fc', true, 'flame');
      addPart(headPivot, 0.12, 0.14, 0.12, 0.18, 0.5, 0.04, '#c084fc', true, 'flame');
      addPart(headPivot, 0.12, 0.1, 0.06, -0.14, 0.05, 0.36, '#e879f9', true, 'solid');
      addPart(headPivot, 0.12, 0.1, 0.06, 0.14, 0.05, 0.36, '#e879f9', true, 'solid');

      [
        [-0.19, 0.48, 0.34],
        [0.19, 0.48, 0.34],
        [-0.19, 0.48, -0.34],
        [0.19, 0.48, -0.34]
      ].forEach(([lx, ly, lz]) => {
        const leg = new THREE.Group();
        leg.position.set(lx, ly, lz);
        addPart(leg, 0.17, 0.48, 0.17, 0, -0.24, 0, '#18181b', false, 'fur');
        addPart(leg, 0.18, 0.12, 0.19, 0, -0.43, 0.02, '#a855f7', true, 'flame');
        bodyPivot.add(leg);
        legs.push(leg);
      });

      tailPivot.position.set(0, 0.84, -0.52);
      addPart(tailPivot, 0.28, 0.28, 0.52, 0, 0.16, -0.22, '#27272a', false, 'fur');
      addPart(tailPivot, 0.3, 0.3, 0.3, 0, 0.34, -0.46, '#c084fc', true, 'flame');

      if (evolved) {
        // Kitsune-Eclipse: 2 caudas laterais flamejantes extras + joia lunar na testa
        addPart(tailPivot, 0.22, 0.22, 0.46, -0.32, 0.24, -0.24, '#3b0764', false, 'fur');
        addPart(tailPivot, 0.24, 0.24, 0.24, -0.42, 0.38, -0.46, '#e879f9', true, 'flame');
        addPart(tailPivot, 0.22, 0.22, 0.46, 0.32, 0.24, -0.24, '#3b0764', false, 'fur');
        addPart(tailPivot, 0.24, 0.24, 0.24, 0.42, 0.38, -0.46, '#e879f9', true, 'flame');
        addPart(headPivot, 0.14, 0.14, 0.1, 0, 0.18, 0.34, '#fde047', true, 'solid');
      }
      break;
    }

    case 'javali_ferro': {
      addPart(bodyPivot, 0.82, 0.64, 1.12, 0, 0.7, 0, '#64748b', false, 'stone');
      addPart(bodyPivot, 0.88, 0.24, 0.86, 0, 1.04, 0.04, '#94a3b8', false, 'stone');
      addPart(bodyPivot, 0.5, 0.16, 0.5, 0, 1.18, 0.12, '#cbd5e1', false, 'stone');

      headPivot.position.set(0, 0.72, 0.64);
      addPart(headPivot, 0.64, 0.56, 0.52, 0, 0, 0.08, '#475569', false, 'stone');
      addPart(headPivot, 0.42, 0.28, 0.24, 0, -0.1, 0.36, '#334155', false, 'stone');
      addPart(headPivot, 0.1, 0.26, 0.12, -0.22, -0.06, 0.44, '#f8fafc', false, 'solid');
      addPart(headPivot, 0.1, 0.26, 0.12, 0.22, -0.06, 0.44, '#f8fafc', false, 'solid');
      addPart(headPivot, 0.1, 0.08, 0.06, -0.2, 0.1, 0.34, '#ef4444', true, 'solid');
      addPart(headPivot, 0.1, 0.08, 0.06, 0.2, 0.1, 0.34, '#ef4444', true, 'solid');

      [
        [-0.28, 0.4, 0.38],
        [0.28, 0.4, 0.38],
        [-0.28, 0.4, -0.38],
        [0.28, 0.4, -0.38]
      ].forEach(([lx, ly, lz]) => {
        const leg = new THREE.Group();
        leg.position.set(lx, ly, lz);
        addPart(leg, 0.22, 0.4, 0.22, 0, -0.2, 0, '#334155', false, 'stone');
        bodyPivot.add(leg);
        legs.push(leg);
      });

      if (evolved) {
        // Titã-Aço: ombreiras reforçadas e presas alongadas douradas
        addPart(bodyPivot, 1.04, 0.22, 0.52, 0, 1.12, 0.22, '#e2e8f0', false, 'stone');
        addPart(headPivot, 0.12, 0.38, 0.14, -0.26, 0.02, 0.46, '#facc15', false, 'solid');
        addPart(headPivot, 0.12, 0.38, 0.14, 0.26, 0.02, 0.46, '#facc15', false, 'solid');
      }
      break;
    }

    case 'pinguim_gladiador': {
      addPart(bodyPivot, 0.72, 0.88, 0.6, 0, 0.64, 0, '#0284c7', false, 'fur');
      addPart(bodyPivot, 0.54, 0.72, 0.16, 0, 0.62, 0.28, '#f8fafc', false, 'fur');

      headPivot.position.set(0, 1.24, 0.04);
      addPart(headPivot, 0.58, 0.52, 0.54, 0, 0, 0, '#0284c7', false, 'fur');
      addPart(headPivot, 0.44, 0.38, 0.1, 0, -0.04, 0.25, '#f8fafc', false, 'fur');
      addPart(headPivot, 0.66, 0.22, 0.62, 0, 0.24, 0, '#7dd3fc', false, 'ice');
      addPart(headPivot, 0.16, 0.3, 0.42, 0, 0.44, -0.02, '#38bdf8', true, 'ice');
      addPart(headPivot, 0.2, 0.12, 0.22, 0, -0.06, 0.36, '#f59e0b', false, 'solid');
      addPart(headPivot, 0.09, 0.1, 0.06, -0.12, 0.06, 0.3, '#0f172a', false, 'solid');
      addPart(headPivot, 0.09, 0.1, 0.06, 0.12, 0.06, 0.3, '#0f172a', false, 'solid');

      const shieldArm = new THREE.Group();
      shieldArm.position.set(-0.44, 0.78, 0.08);
      addPart(shieldArm, 0.14, 0.5, 0.32, 0, -0.1, 0.06, '#0284c7', false, 'fur');
      addPart(shieldArm, 0.14, 0.68, 0.54, -0.1, -0.08, 0.18, '#67e8f9', false, 'ice');
      addPart(shieldArm, 0.16, 0.36, 0.26, -0.12, -0.08, 0.18, '#e0f2fe', false, 'ice');
      bodyPivot.add(shieldArm);
      wings.push({ mesh: shieldArm, side: -1 });

      const rightArm = new THREE.Group();
      rightArm.position.set(0.44, 0.78, 0.04);
      addPart(rightArm, 0.14, 0.52, 0.3, 0, -0.12, 0, '#0284c7', false, 'fur');
      if (evolved) {
        // Lança de cristal na mão direita
        addPart(rightArm, 0.1, 0.1, 1.05, 0.06, -0.12, 0.38, '#67e8f9', true, 'ice');
        addPart(rightArm, 0.18, 0.18, 0.28, 0.06, -0.12, 0.9, '#e0f2fe', true, 'ice');
      }
      bodyPivot.add(rightArm);
      wings.push({ mesh: rightArm, side: 1 });

      [
        [-0.2, 0.2, 0.06],
        [0.2, 0.2, 0.06]
      ].forEach(([lx, ly, lz]) => {
        const leg = new THREE.Group();
        leg.position.set(lx, ly, lz);
        addPart(leg, 0.22, 0.18, 0.34, 0, -0.1, 0.08, '#f59e0b', false, 'solid');
        bodyPivot.add(leg);
        legs.push(leg);
      });

      if (evolved) {
        // Imperador-Glacial: manto real azul nas costas + coroa tripla
        addPart(bodyPivot, 0.78, 0.78, 0.14, 0, 0.62, -0.34, '#1e3a8a', false, 'fur');
        addPart(headPivot, 0.52, 0.16, 0.5, 0, 0.36, 0, '#fde047', true, 'solid');
      }
      break;
    }

    case 'leao_solar':
    default: {
      // Leão-Solar: corpo branco-marfim texturizado + JUBA ESCULPIDA RADIAL em 3 camadas!
      addPart(bodyPivot, 0.86, 0.72, 1.4, 0, 0.92, 0, '#fef3c7', false, 'fur');
      addPart(bodyPivot, 0.9, 0.22, 1.15, 0, 1.28, -0.04, '#fde68a', false, 'fur');
      // Cristas dorsais flamejantes
      addPart(bodyPivot, 0.24, 0.26, 0.7, 0, 1.44, -0.18, '#f97316', true, 'flame');
      addPart(bodyPivot, 0.16, 0.2, 0.45, 0, 1.54, -0.1, '#fde047', true, 'flame');

      // Cabeça + Juba esculpida ao redor da cabeça (raios de sol em blocos)
      headPivot.position.set(0, 1.24, 0.82);
      addPart(headPivot, 0.66, 0.62, 0.56, 0, 0, 0.14, '#fef3c7', false, 'fur');
      addPart(headPivot, 0.38, 0.26, 0.28, 0, -0.14, 0.46, '#fde68a', false, 'fur');
      addPart(headPivot, 0.14, 0.1, 0.08, 0, -0.06, 0.61, '#9a3412', false, 'solid');
      addPart(headPivot, 0.18, 0.2, 0.12, -0.26, 0.36, 0.06, '#f59e0b', false, 'fur');
      addPart(headPivot, 0.18, 0.2, 0.12, 0.26, 0.36, 0.06, '#f59e0b', false, 'fur');
      addPart(headPivot, 0.13, 0.1, 0.06, -0.16, 0.08, 0.44, '#fb923c', true, 'solid');
      addPart(headPivot, 0.13, 0.1, 0.06, 0.16, 0.08, 0.44, '#fb923c', true, 'solid');

      // Anel interno dourado + tufos radiais externos laranja/amarelo da juba
      addPart(headPivot, 0.96, 0.92, 0.34, 0, 0.04, -0.04, '#f59e0b', true, 'flame');
      const maneSpikes = [
        [0, 0.62, 0.34, 0.28],
        [-0.42, 0.5, 0.26, 0.26],
        [0.42, 0.5, 0.26, 0.26],
        [-0.58, 0.14, 0.28, 0.34],
        [0.58, 0.14, 0.28, 0.34],
        [-0.5, -0.28, 0.26, 0.3],
        [0.5, -0.28, 0.26, 0.3],
        [0, -0.48, 0.52, 0.26]
      ];
      maneSpikes.forEach(([sx, sy, sw, sh], idx) => {
        addPart(headPivot, sw, sh, 0.28, sx, sy, -0.06, idx % 2 === 0 ? '#ea580c' : '#fb923c', true, 'flame');
        addPart(headPivot, sw * 0.65, sh * 0.65, 0.18, sx * 0.88, sy * 0.88, 0.04, '#fde047', true, 'flame');
      });
      // Colar peitoral solar
      addPart(bodyPivot, 0.98, 0.52, 0.42, 0, 0.96, 0.54, '#ea580c', true, 'flame');
      addPart(bodyPivot, 0.72, 0.38, 0.32, 0, 0.82, 0.64, '#facc15', true, 'flame');

      [
        [-0.3, 0.58, 0.48],
        [0.3, 0.58, 0.48],
        [-0.3, 0.58, -0.48],
        [0.3, 0.58, -0.48]
      ].forEach(([lx, ly, lz]) => {
        const leg = new THREE.Group();
        leg.position.set(lx, ly, lz);
        addPart(leg, 0.24, 0.58, 0.24, 0, -0.29, 0, '#fef3c7', false, 'fur');
        addPart(leg, 0.26, 0.14, 0.28, 0, -0.52, 0.03, '#f59e0b', false, 'fur');
        bodyPivot.add(leg);
        legs.push(leg);
      });

      tailPivot.position.set(0, 1.06, -0.72);
      addPart(tailPivot, 0.14, 0.14, 0.65, 0, 0.18, -0.28, '#fde68a', false, 'fur');
      addPart(tailPivot, 0.3, 0.36, 0.3, 0, 0.42, -0.62, '#f97316', true, 'flame');
      addPart(tailPivot, 0.2, 0.26, 0.2, 0, 0.56, -0.64, '#fde047', true, 'flame');

      if (evolved) {
        // Leão-Eclipse: coroa eclipse roxo-dourada e ombreiras flamejantes
        addPart(headPivot, 0.48, 0.22, 0.32, 0, 0.52, 0.14, '#c084fc', true, 'flame');
        addPart(bodyPivot, 0.32, 0.26, 0.38, -0.48, 1.24, 0.35, '#a855f7', true, 'flame');
        addPart(bodyPivot, 0.32, 0.26, 0.38, 0.48, 1.24, 0.35, '#a855f7', true, 'flame');
      }
      break;
    }
  }

  // Auras de status visuais usadas durante o combate
  const shieldAura = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 1.45, 1.55),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.25,
      wireframe: false,
      depthWrite: false
    })
  );
  shieldAura.position.y = 0.88;
  shieldAura.visible = false;
  root.add(shieldAura);

  const freezeCage = new THREE.Mesh(
    new THREE.BoxGeometry(1.35, 1.5, 1.45),
    new THREE.MeshBasicMaterial({
      color: 0xa5f3fc,
      transparent: true,
      opacity: 0.38,
      depthWrite: false
    })
  );
  freezeCage.position.y = 0.85;
  freezeCage.visible = false;
  root.add(freezeCage);

  let shinyHalo = null;
  if (shiny) {
    shinyHalo = new THREE.Group();
    shinyHalo.position.y = 1.15;
    const starGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    const goldMat = new THREE.MeshBasicMaterial({ color: '#fde047' });
    const cyanMat = new THREE.MeshBasicMaterial({ color: '#67e8f9' });
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2;
      const star = new THREE.Mesh(starGeo, i % 2 === 0 ? goldMat : cyanMat);
      star.position.set(Math.cos(ang) * 0.95, (i % 2 === 0 ? 0.18 : -0.14), Math.sin(ang) * 0.95);
      shinyHalo.add(star);
    }
    root.add(shinyHalo);
  }

  currentMeshShiny = false;
  const finalScale = evolved ? scale * 1.12 : scale;
  root.scale.setScalar(finalScale);

  return {
    root,
    bodyPivot,
    headPivot,
    tailPivot,
    legs,
    wings,
    shieldAura,
    freezeCage,
    shinyHalo,
    isFlying,
    phase: Math.random() * Math.PI * 2
  };
}

/**
 * Anima o rig da criatura conforme o estado atual.
 */
export function animateCreature(rig, dt, state = 'idle', time = 0) {
  rig.phase += dt * (state === 'walk' ? 8.5 : state === 'attack' ? 14 : 3.2);
  const t = rig.phase;

  rig.bodyPivot.rotation.set(0, 0, 0);
  rig.bodyPivot.position.y = rig.isFlying ? 0.95 + Math.sin(t) * 0.22 : 0;

  if (rig.shieldAura?.visible) {
    rig.shieldAura.rotation.y += dt * 1.5;
  }
  if (rig.shinyHalo) {
    rig.shinyHalo.rotation.y += dt * 2.2;
    rig.shinyHalo.position.y = 1.15 + Math.sin(t * 0.9) * 0.1;
  }

  if (rig.isFlying && rig.wings.length > 0) {
    const flap = Math.sin(t * 2.4) * 0.55;
    for (const w of rig.wings) {
      w.mesh.rotation.z = w.side * flap;
    }
  }

  if (state === 'walk') {
    for (let i = 0; i < rig.legs.length; i++) {
      const sign = i % 2 === 0 ? 1 : -1;
      rig.legs[i].rotation.x = Math.sin(t) * 0.52 * sign;
    }
    rig.bodyPivot.position.y += Math.abs(Math.sin(t)) * 0.07;
    rig.headPivot.rotation.y = Math.sin(t * 0.5) * 0.08;
    rig.tailPivot.rotation.y = Math.sin(t * 1.4) * 0.22;
  } else if (state === 'attack') {
    rig.bodyPivot.position.z = Math.sin(time * 18) * 0.32;
    rig.bodyPivot.rotation.x = 0.16;
    rig.headPivot.rotation.x = -0.12;
  } else if (state === 'hit') {
    rig.bodyPivot.rotation.z = Math.sin(time * 36) * 0.18;
    rig.bodyPivot.position.x = Math.sin(time * 40) * 0.12;
  } else if (state === 'celebrate') {
    rig.bodyPivot.position.y += Math.abs(Math.sin(t * 2.2)) * 0.38;
    rig.headPivot.rotation.x = Math.sin(t * 2.2) * 0.16;
    rig.tailPivot.rotation.y = Math.sin(t * 3.5) * 0.4;
  } else {
    for (const leg of rig.legs) {
      leg.rotation.x *= 0.85;
    }
    rig.headPivot.rotation.y = Math.sin(t * 0.6) * 0.12;
    rig.headPivot.rotation.x = Math.sin(t * 0.8) * 0.05;
    rig.tailPivot.rotation.y = Math.sin(t * 1.4) * 0.2;
    if (!rig.isFlying && rig.wings.length > 0) {
      for (const w of rig.wings) {
        w.mesh.rotation.x = Math.sin(t) * 0.08;
      }
    }
  }
}

export function createOrbMesh(tier = false, scale = 0.35) {
  currentMeshShiny = false;
  const resolved = tier === true ? 'gold' : tier === false ? 'common' : tier;
  const group = new THREE.Group();
  const outerColor = resolved === 'supreme' ? '#a855f7' : resolved === 'gold' ? '#facc15' : '#38bdf8';
  const trimColor = resolved === 'supreme' ? '#facc15' : resolved === 'gold' ? '#b45309' : '#1e3a8a';
  const coreColor = resolved === 'supreme' ? '#fde047' : '#67e8f9';

  addPart(group, 1.0, 1.0, 1.0, 0, 0, 0, trimColor, false, 'stone', false);
  addPart(group, 1.08, 0.72, 0.72, 0, 0, 0, outerColor, false, 'stone', false);
  addPart(group, 0.72, 1.08, 0.72, 0, 0, 0, outerColor, false, 'stone', false);
  addPart(group, 0.72, 0.72, 1.08, 0, 0, 0, outerColor, false, 'stone', false);
  addPart(group, 0.56, 0.56, 1.14, 0, 0, 0, coreColor, true, 'ice', false);
  addPart(group, 1.14, 0.56, 0.56, 0, 0, 0, coreColor, true, 'ice', false);
  addPart(group, 0.56, 1.14, 0.56, 0, 0, 0, coreColor, true, 'ice', false);

  group.scale.setScalar(scale);
  return group;
}

export function createPlayerVoxelMesh() {
  currentMeshShiny = false;
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Tronco, faixa e mochila de explorador
  addPart(bodyPivot, 0.56, 0.72, 0.3, 0, 1.06, 0, '#2563eb', false, 'fur', false);
  addPart(bodyPivot, 0.58, 0.12, 0.33, 0, 0.8, 0, '#f59e0b', false, 'solid', false);
  addPart(bodyPivot, 0.42, 0.48, 0.18, 0, 1.08, -0.22, '#92400e', false, 'fur', false);

  // Cabeça com rosto, olhos e cabelo
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.67, 0);
  addPart(headPivot, 0.5, 0.5, 0.5, 0, 0, 0, '#f3c6a5', false, 'solid', false);
  addPart(headPivot, 0.54, 0.18, 0.54, 0, 0.2, -0.02, '#5c3a21', false, 'fur', false);
  addPart(headPivot, 0.52, 0.26, 0.12, 0, 0.08, -0.22, '#5c3a21', false, 'fur', false);
  addPart(headPivot, 0.08, 0.09, 0.04, -0.11, 0.01, 0.25, '#0f172a', false, 'solid', false);
  addPart(headPivot, 0.08, 0.09, 0.04, 0.11, 0.01, 0.25, '#0f172a', false, 'solid', false);
  bodyPivot.add(headPivot);

  // Braços articulados no ombro
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.4, 1.34, 0);
  addPart(leftArm, 0.22, 0.46, 0.22, 0, -0.21, 0, '#1d4ed8', false, 'fur', false);
  addPart(leftArm, 0.2, 0.22, 0.2, 0, -0.53, 0, '#f3c6a5', false, 'solid', false);
  bodyPivot.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.4, 1.34, 0);
  addPart(rightArm, 0.22, 0.46, 0.22, 0, -0.21, 0, '#1d4ed8', false, 'fur', false);
  addPart(rightArm, 0.2, 0.22, 0.2, 0, -0.53, 0, '#f3c6a5', false, 'solid', false);
  const heldAnchor = new THREE.Group();
  heldAnchor.position.set(0, -0.58, 0.14);
  rightArm.add(heldAnchor);
  bodyPivot.add(rightArm);

  // Pernas articuladas no quadril (pés exatamente em y = 0.0)
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.14, 0.7, 0);
  addPart(leftLeg, 0.24, 0.54, 0.26, 0, -0.27, 0, '#334155', false, 'stone', false);
  addPart(leftLeg, 0.25, 0.16, 0.28, 0, -0.62, 0.02, '#1e293b', false, 'stone', false);
  bodyPivot.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.14, 0.7, 0);
  addPart(rightLeg, 0.24, 0.54, 0.26, 0, -0.27, 0, '#334155', false, 'stone', false);
  addPart(rightLeg, 0.25, 0.16, 0.28, 0, -0.62, 0.02, '#1e293b', false, 'stone', false);
  bodyPivot.add(rightLeg);

  return {
    root,
    bodyPivot,
    headPivot,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    heldAnchor,
    walkPhase: 0
  };
}

export function animatePlayerAvatar(
  rig,
  dt,
  {
    moving = false,
    sprinting = false,
    onGround = true,
    mounted = false,
    crouching = false,
    swing = 0,
    whistleTimer = 0,
    throwTimer = 0
  } = {}
) {
  if (!rig) return;
  const lerpK = Math.min(1, dt * 14);

  if (mounted) {
    rig.bodyPivot.rotation.x += (0 - rig.bodyPivot.rotation.x) * lerpK;
    rig.bodyPivot.position.y += (0.04 - rig.bodyPivot.position.y) * lerpK;
    rig.leftLeg.rotation.x += (-0.85 - rig.leftLeg.rotation.x) * lerpK;
    rig.rightLeg.rotation.x += (-0.85 - rig.rightLeg.rotation.x) * lerpK;
    rig.leftLeg.rotation.z += (0.28 - rig.leftLeg.rotation.z) * lerpK;
    rig.rightLeg.rotation.z += (-0.28 - rig.rightLeg.rotation.z) * lerpK;
    rig.leftArm.rotation.x += (-0.45 - rig.leftArm.rotation.x) * lerpK;
    const rightTarget = swing > 0 ? -0.45 - swing * 1.45 : -0.45;
    rig.rightArm.rotation.x += (rightTarget - rig.rightArm.rotation.x) * Math.min(1, dt * 22);
    rig.headPivot.rotation.x += (0 - rig.headPivot.rotation.x) * lerpK;
    return;
  }

  rig.leftLeg.rotation.z += (0 - rig.leftLeg.rotation.z) * lerpK;
  rig.rightLeg.rotation.z += (0 - rig.rightLeg.rotation.z) * lerpK;

  if (!onGround) {
    rig.bodyPivot.rotation.x += (0 - rig.bodyPivot.rotation.x) * lerpK;
    rig.leftLeg.rotation.x += (0.45 - rig.leftLeg.rotation.x) * lerpK;
    rig.rightLeg.rotation.x += (-0.38 - rig.rightLeg.rotation.x) * lerpK;
    rig.leftArm.rotation.x += (-0.55 - rig.leftArm.rotation.x) * lerpK;
    const rightJump = swing > 0 ? -0.55 - swing * 1.55 : -0.55;
    rig.rightArm.rotation.x += (rightJump - rig.rightArm.rotation.x) * Math.min(1, dt * 22);
    rig.bodyPivot.position.y += (0 - rig.bodyPivot.position.y) * lerpK;
    return;
  }

  const targetLean = crouching ? 0.24 : 0;
  rig.bodyPivot.rotation.x += (targetLean - rig.bodyPivot.rotation.x) * lerpK;
  const baseBodyY = crouching ? -0.18 : 0;

  if (moving) {
    const speed = crouching ? 5.8 : sprinting ? 12.5 : 8.5;
    rig.walkPhase += dt * speed;
    const amp = crouching ? 0.38 : sprinting ? 0.78 : 0.56;
    const legAng = Math.sin(rig.walkPhase) * amp;
    rig.leftLeg.rotation.x = legAng - (crouching ? 0.22 : 0);
    rig.rightLeg.rotation.x = -legAng - (crouching ? 0.22 : 0);
    rig.leftArm.rotation.x = whistleTimer > 0 ? -1.45 : -legAng * 0.82;
    const rightBase = throwTimer > 0 ? -2.1 + (1 - throwTimer) * 2.5 : swing > 0 ? -0.65 - swing * 1.55 : legAng * 0.82;
    rig.rightArm.rotation.x = rightBase;
    rig.bodyPivot.position.y = baseBodyY + Math.abs(Math.cos(rig.walkPhase)) * (crouching ? 0.025 : 0.045);
    rig.headPivot.rotation.x = Math.sin(rig.walkPhase * 2) * 0.025 - targetLean * 0.5;
  } else {
    rig.walkPhase += dt * 2.2;
    const breathe = Math.sin(rig.walkPhase) * 0.035;
    const crouchKnee = crouching ? -0.22 : 0;
    rig.leftLeg.rotation.x += (crouchKnee - rig.leftLeg.rotation.x) * lerpK;
    rig.rightLeg.rotation.x += (crouchKnee - rig.rightLeg.rotation.x) * lerpK;
    const leftTarget = whistleTimer > 0 ? -1.55 : breathe;
    rig.leftArm.rotation.x += (leftTarget - rig.leftArm.rotation.x) * Math.min(1, dt * 18);
    const rightIdle =
      throwTimer > 0
        ? -2.2 + (1 - Math.min(1, throwTimer * 2)) * 2.6
        : swing > 0
          ? -0.65 - swing * 1.55
          : -breathe;
    rig.rightArm.rotation.x += (rightIdle - rig.rightArm.rotation.x) * Math.min(1, dt * 22);
    rig.bodyPivot.position.y += (baseBodyY - rig.bodyPivot.position.y) * lerpK;
    rig.headPivot.rotation.x += (-targetLean * 0.55 - rig.headPivot.rotation.x) * lerpK;
  }
}

export function createNpcVoxelMesh({
  coatColor = '#1d4ed8',
  hairColor = '#5c3a21',
  accentColor = '#facc15',
  hatColor = '#1e3a8a',
  isChampion = false
} = {}) {
  currentMeshShiny = false;
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Tronco + Capa nas costas + Faixa
  addPart(bodyPivot, 0.58, 0.74, 0.34, 0, 1.05, 0, coatColor, false, 'fur', false);
  addPart(bodyPivot, 0.6, 0.12, 0.37, 0, 0.88, 0, accentColor, isChampion, 'solid', false);
  addPart(bodyPivot, 0.54, 0.88, 0.08, 0, 0.96, -0.22, hatColor, false, 'fur', false);

  // Cabeça + Rosto + Olhos + Chapéu/Coroa
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.66, 0);
  addPart(headPivot, 0.5, 0.5, 0.5, 0, 0, 0, '#f3c6a5', false, 'solid', false);
  addPart(headPivot, 0.53, 0.22, 0.53, 0, 0.14, -0.02, hairColor, false, 'fur', false);
  addPart(headPivot, 0.08, 0.08, 0.04, -0.12, 0.02, 0.25, '#0f172a', false, 'solid', false);
  addPart(headPivot, 0.08, 0.08, 0.04, 0.12, 0.02, 0.25, '#0f172a', false, 'solid', false);
  addPart(headPivot, 0.56, 0.16, 0.56, 0, 0.26, 0, hatColor, false, 'fur', false);
  if (isChampion) {
    addPart(headPivot, 0.38, 0.16, 0.38, 0, 0.39, 0, '#fde047', true, 'solid', false);
  } else {
    addPart(headPivot, 0.18, 0.12, 0.18, 0, 0.36, 0, accentColor, true, 'solid', false);
  }
  bodyPivot.add(headPivot);

  // Braços
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.41, 1.32, 0);
  addPart(leftArm, 0.22, 0.66, 0.22, 0, -0.28, 0, coatColor, false, 'fur', false);
  addPart(leftArm, 0.23, 0.12, 0.23, 0, -0.55, 0, accentColor, false, 'solid', false);
  bodyPivot.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.41, 1.32, 0);
  addPart(rightArm, 0.22, 0.66, 0.22, 0, -0.28, 0, coatColor, false, 'fur', false);
  addPart(rightArm, 0.23, 0.12, 0.23, 0, -0.55, 0, accentColor, false, 'solid', false);
  bodyPivot.add(rightArm);

  // Pernas
  addPart(bodyPivot, 0.24, 0.7, 0.26, -0.14, 0.35, 0, '#1e293b', false, 'stone', false);
  addPart(bodyPivot, 0.24, 0.7, 0.26, 0.14, 0.35, 0, '#1e293b', false, 'stone', false);

  let halo = null;
  if (isChampion) {
    halo = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.95, 0.12),
      new THREE.MeshBasicMaterial({ color: '#c084fc', transparent: true, opacity: 0.45 })
    );
    halo.position.set(0, 1.65, -0.35);
    root.add(halo);
  }

  return {
    root,
    bodyPivot,
    headPivot,
    leftArm,
    rightArm,
    halo,
    phase: Math.random() * Math.PI * 2
  };
}

export function animateNpc(rig, dt) {
  rig.phase += dt * 2.4;
  const t = rig.phase;
  rig.headPivot.rotation.y = Math.sin(t * 0.7) * 0.14;
  rig.leftArm.rotation.x = Math.sin(t) * 0.1;
  rig.rightArm.rotation.x = -Math.sin(t) * 0.1;
  if (rig.halo) {
    rig.halo.rotation.z += dt * 1.4;
  }
}
