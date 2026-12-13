/**
 * Gerador procedural de retratos pixel-art (32x32 -> DataURL)
 * para os 10 Guerreiros Animais e ícones da hotbar/inventário.
 */

const PORTRAIT_CACHE = new Map();
const ITEM_ICON_CACHE = new Map();

function makePixelCanvas(size = 16) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const rect = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  return { c, ctx, rect };
}

export function getCreaturePortrait(speciesId, shiny = false) {
  const key = `${speciesId}_${shiny ? 'S' : 'N'}`;
  if (PORTRAIT_CACHE.has(key)) return PORTRAIT_CACHE.get(key);
  const { c, rect } = makePixelCanvas(16);

  // Fundo sutil de pixel
  rect(0, 0, 16, 16, '#1b2230');

  switch (speciesId) {
    case 'lobo_brasa':
      rect(0, 0, 16, 16, '#2a1612');
      rect(3, 3, 3, 3, '#991b1b'); // orelha esq
      rect(10, 3, 3, 3, '#991b1b'); // orelha dir
      rect(4, 4, 1, 2, '#f97316');
      rect(11, 4, 1, 2, '#f97316');
      rect(3, 5, 10, 8, '#b91c1c'); // rosto
      rect(2, 9, 12, 4, '#f97316'); // juba fogo
      rect(4, 10, 8, 3, '#fde047'); // brilho juba
      rect(5, 7, 2, 2, '#fef08a'); // olho esq
      rect(9, 7, 2, 2, '#fef08a'); // olho dir
      rect(6, 9, 4, 3, '#dc2626'); // focinho
      rect(7, 9, 2, 1, '#111827'); // nariz
      break;

    case 'tartafluxo':
      rect(0, 0, 16, 16, '#0f2736');
      rect(4, 3, 8, 4, '#1e3a8a'); // casco topo
      rect(3, 5, 10, 8, '#2dd4bf'); // rosto turquesa
      rect(5, 7, 2, 2, '#0f172a');
      rect(9, 7, 2, 2, '#0f172a');
      rect(5, 7, 1, 1, '#ffffff');
      rect(9, 7, 1, 1, '#ffffff');
      rect(5, 10, 6, 3, '#99f6e4'); // queixo claro
      rect(2, 11, 12, 2, '#1d4ed8'); // colar casco
      break;

    case 'cervo_folha':
      rect(0, 0, 16, 16, '#132a1a');
      rect(2, 1, 2, 4, '#78350f'); // galha esq
      rect(12, 1, 2, 4, '#78350f'); // galha dir
      rect(1, 2, 4, 2, '#4ade80'); // folha galha
      rect(11, 2, 4, 2, '#4ade80');
      rect(3, 1, 1, 1, '#facc15'); // florzinha
      rect(12, 1, 1, 1, '#facc15');
      rect(4, 5, 8, 8, '#4d7c0f'); // cabeça musgo
      rect(5, 9, 6, 4, '#a16207'); // focinho madeira
      rect(5, 7, 2, 2, '#14532d');
      rect(9, 7, 2, 2, '#14532d');
      rect(7, 10, 2, 1, '#1c1917');
      break;

    case 'ursopedra':
      rect(0, 0, 16, 16, '#232429');
      rect(2, 3, 3, 3, '#6b7280'); // orelha
      rect(11, 3, 3, 3, '#6b7280');
      rect(1, 9, 3, 4, '#d97706'); // cristal ombro
      rect(12, 9, 3, 4, '#d97706');
      rect(3, 5, 10, 9, '#78716c'); // rosto granito
      rect(5, 8, 2, 2, '#f59e0b'); // olhos ambar
      rect(9, 8, 2, 2, '#f59e0b');
      rect(6, 10, 4, 3, '#a8a29e');
      rect(7, 10, 2, 1, '#1c1917');
      break;

    case 'falcao_trovao':
      rect(0, 0, 16, 16, '#1e2538');
      rect(4, 2, 8, 3, '#facc15'); // crista
      rect(3, 4, 10, 9, '#eab308'); // cabeça amarela
      rect(3, 6, 3, 4, '#1f2937'); // faixa preta
      rect(10, 6, 3, 4, '#1f2937');
      rect(5, 6, 2, 2, '#38bdf8'); // olho
      rect(9, 6, 2, 2, '#38bdf8');
      rect(6, 8, 4, 4, '#f59e0b'); // bico dourado
      rect(7, 11, 2, 2, '#b45309');
      break;

    case 'sapo_veneno':
      rect(0, 0, 16, 16, '#1d152b');
      rect(2, 5, 12, 9, '#581c87'); // corpo roxo
      rect(3, 3, 4, 4, '#facc15'); // olho saltado
      rect(9, 3, 4, 4, '#facc15');
      rect(4, 4, 2, 2, '#111827');
      rect(10, 4, 2, 2, '#111827');
      rect(4, 9, 8, 2, '#4ade80'); // faixa neon veneno
      rect(3, 11, 2, 2, '#4ade80');
      rect(11, 11, 2, 2, '#4ade80');
      break;

    case 'raposa_sombra':
      rect(0, 0, 16, 16, '#130e1f');
      rect(2, 2, 3, 4, '#18181b'); // orelha
      rect(11, 2, 3, 4, '#18181b');
      rect(3, 2, 1, 2, '#c084fc'); // ponta roxa
      rect(12, 2, 1, 2, '#c084fc');
      rect(3, 5, 10, 8, '#27272a'); // rosto carvão
      rect(5, 7, 2, 2, '#e879f9'); // olho brilhante
      rect(9, 7, 2, 2, '#e879f9');
      rect(6, 10, 4, 3, '#3f3f46');
      rect(7, 11, 2, 1, '#a855f7');
      break;

    case 'javali_ferro':
      rect(0, 0, 16, 16, '#1e2228');
      rect(3, 4, 10, 9, '#64748b'); // cabeça aço
      rect(4, 3, 8, 2, '#94a3b8'); // placa dorsal
      rect(5, 7, 2, 2, '#ef4444'); // olho feroz
      rect(9, 7, 2, 2, '#ef4444');
      rect(5, 9, 6, 3, '#475569'); // focinho
      rect(3, 10, 2, 3, '#f8fafc'); // presa esq
      rect(11, 10, 2, 3, '#f8fafc'); // presa dir
      break;

    case 'pinguim_gladiador':
      rect(0, 0, 16, 16, '#0f2838');
      rect(6, 1, 4, 3, '#38bdf8'); // crista elmo
      rect(3, 3, 10, 4, '#7dd3fc'); // elmo gelo
      rect(3, 6, 10, 8, '#0284c7'); // cabeça azul
      rect(4, 7, 8, 6, '#f8fafc'); // rosto branco
      rect(5, 8, 2, 2, '#0f172a');
      rect(9, 8, 2, 2, '#0f172a');
      rect(6, 10, 4, 2, '#f59e0b'); // bico
      break;

    case 'leao_solar':
    default:
      rect(0, 0, 16, 16, '#2b140d');
      rect(1, 2, 14, 13, '#ea580c'); // juba externa laranja
      rect(2, 3, 12, 11, '#facc15'); // juba interna ouro
      rect(4, 5, 8, 8, '#fef3c7'); // rosto branco-dourado
      rect(5, 7, 2, 2, '#fb923c'); // olhos brilhantes
      rect(9, 7, 2, 2, '#fb923c');
      rect(6, 9, 4, 3, '#fde68a');
      rect(7, 9, 2, 1, '#9a3412');
      break;
  }

  if (shiny) {
    // Moldura dourada + estrelinha prismática para variantes Luminosas
    rect(0, 0, 16, 1, '#fde047');
    rect(0, 15, 16, 1, '#fde047');
    rect(0, 0, 1, 16, '#fde047');
    rect(15, 0, 1, 16, '#fde047');
    rect(12, 1, 1, 3, '#67e8f9');
    rect(11, 2, 3, 1, '#ffffff');
    rect(12, 2, 1, 1, '#fef08a');
  }

  const url = c.toDataURL();
  PORTRAIT_CACHE.set(key, url);
  return url;
}

export function getItemIcon(itemId) {
  if (ITEM_ICON_CACHE.has(itemId)) return ITEM_ICON_CACHE.get(itemId);
  const { c, rect } = makePixelCanvas(16);

  switch (itemId) {
    case 'tool_pickaxe':
      rect(3, 2, 9, 3, '#cbd5e1');
      rect(10, 4, 3, 3, '#94a3b8');
      for (let i = 0; i < 9; i++) {
        rect(11 - i, 4 + i, 2, 2, '#854d0e');
      }
      break;

    case 'tool_pickaxe_crystal':
      rect(3, 2, 9, 3, '#22d3ee');
      rect(10, 4, 3, 3, '#06b6d4');
      rect(5, 2, 3, 1, '#a5f3fc');
      for (let i = 0; i < 9; i++) {
        rect(11 - i, 4 + i, 2, 2, '#ca8a04');
      }
      break;

    case 'orb_common':
      rect(3, 3, 10, 10, '#0284c7');
      rect(4, 4, 8, 8, '#38bdf8');
      rect(2, 7, 12, 2, '#e2e8f0');
      rect(6, 6, 4, 4, '#ffffff');
      rect(7, 7, 2, 2, '#22d3ee');
      break;

    case 'orb_gold':
      rect(2, 2, 12, 12, '#b45309');
      rect(3, 3, 10, 10, '#facc15');
      rect(5, 5, 6, 6, '#22d3ee');
      rect(6, 6, 4, 4, '#a5f3fc');
      rect(7, 7, 2, 2, '#ffffff');
      break;

    case 'orb_supreme':
      rect(2, 2, 12, 12, '#581c87');
      rect(3, 3, 10, 10, '#a855f7');
      rect(2, 7, 12, 2, '#facc15');
      rect(5, 5, 6, 6, '#fde047');
      rect(6, 6, 4, 4, '#38bdf8');
      rect(7, 7, 2, 2, '#ffffff');
      break;

    case 'potion_herb':
      rect(6, 2, 4, 2, '#a16207');
      rect(5, 4, 6, 2, '#cbd5e1');
      rect(4, 6, 8, 8, '#16a34a');
      rect(5, 7, 6, 6, '#4ade80');
      rect(6, 8, 2, 2, '#bbf7d0');
      break;

    case 'potion_super':
      rect(6, 2, 4, 2, '#f59e0b');
      rect(5, 4, 6, 2, '#e2e8f0');
      rect(4, 6, 8, 8, '#ea580c');
      rect(5, 7, 6, 6, '#facc15');
      rect(6, 8, 2, 2, '#fef9c3');
      break;

    case 'potion_ep':
      rect(6, 2, 4, 2, '#0284c7');
      rect(5, 4, 6, 2, '#e2e8f0');
      rect(4, 6, 8, 8, '#0ea5e9');
      rect(5, 7, 6, 6, '#38bdf8');
      rect(6, 8, 2, 2, '#e0f2fe');
      break;

    case 'antidote_elem':
      rect(6, 2, 4, 2, '#7e22ce');
      rect(5, 4, 6, 2, '#e2e8f0');
      rect(4, 6, 8, 8, '#c026d3');
      rect(5, 7, 6, 6, '#f0abfc');
      rect(7, 8, 2, 4, '#ffffff');
      rect(6, 9, 4, 2, '#ffffff');
      break;

    case 'amulet_solar':
      rect(5, 2, 6, 2, '#fbbf24');
      rect(4, 4, 2, 3, '#f59e0b');
      rect(10, 4, 2, 3, '#f59e0b');
      rect(4, 7, 8, 7, '#b45309');
      rect(5, 8, 6, 5, '#f97316');
      rect(6, 9, 4, 3, '#fde047');
      break;

    case 'amulet_obsidian':
      rect(3, 3, 10, 10, '#291b3b');
      rect(4, 4, 8, 8, '#4c1d95');
      rect(5, 5, 6, 6, '#7e22ce');
      rect(7, 6, 2, 4, '#38bdf8');
      break;

    case 'amulet_feather':
      rect(10, 2, 3, 3, '#fef08a');
      rect(8, 4, 4, 4, '#facc15');
      rect(5, 7, 5, 4, '#eab308');
      rect(3, 10, 4, 4, '#38bdf8');
      rect(4, 12, 2, 2, '#ffffff');
      break;

    case 'bp_camp':
      rect(2, 11, 12, 3, '#64748b');
      rect(4, 5, 8, 6, '#f97316');
      rect(6, 7, 4, 4, '#fde047');
      rect(2, 3, 2, 8, '#854d0e');
      rect(12, 3, 2, 8, '#854d0e');
      break;

    case 'bp_bridge':
      rect(1, 9, 14, 3, '#b4834b');
      rect(1, 8, 14, 1, '#d9a466');
      rect(2, 5, 2, 4, '#7c5327');
      rect(7, 5, 2, 4, '#7c5327');
      rect(12, 5, 2, 4, '#7c5327');
      rect(2, 6, 12, 1, '#9a6834');
      break;

    case 'bp_tower':
      rect(5, 6, 6, 8, '#94a3b8');
      rect(3, 4, 10, 3, '#b4834b');
      rect(7, 1, 2, 3, '#fb923c');
      rect(7, 1, 2, 1, '#fef08a');
      rect(6, 9, 4, 5, '#475569');
      break;

    case 'item_herbs':
      rect(5, 3, 6, 9, '#22c55e');
      rect(3, 5, 4, 5, '#4ade80');
      rect(9, 6, 4, 5, '#16a34a');
      rect(7, 11, 2, 3, '#15803d');
      break;

    case 'item_coal':
      rect(4, 4, 8, 8, '#1f2937');
      rect(5, 5, 5, 5, '#374151');
      rect(6, 6, 2, 2, '#4b5563');
      break;

    case 'item_crystal':
      rect(6, 2, 4, 12, '#06b6d4');
      rect(4, 5, 8, 6, '#22d3ee');
      rect(6, 4, 3, 6, '#a5f3fc');
      break;

    case 'block_campfire':
      rect(2, 11, 12, 3, '#7c3f1d');
      rect(4, 4, 8, 7, '#f97316');
      rect(6, 6, 4, 5, '#fde047');
      break;

    case 'block_torch':
      rect(7, 6, 2, 8, '#784c27');
      rect(6, 2, 4, 4, '#fb923c');
      rect(7, 2, 2, 2, '#fef08a');
      break;

    case 'block_grass':
      rect(2, 2, 12, 4, '#5bb844');
      rect(2, 6, 12, 8, '#7f5534');
      break;

    case 'block_stone':
      rect(2, 2, 12, 12, '#878b91');
      rect(4, 4, 4, 3, '#6d7178');
      rect(8, 9, 4, 3, '#a0a5ad');
      break;

    case 'block_wood':
      rect(2, 2, 12, 12, '#684527');
      rect(5, 2, 2, 12, '#4c3018');
      rect(10, 2, 2, 12, '#7c5334');
      break;

    case 'block_planks':
      rect(2, 2, 12, 12, '#bc884f');
      rect(2, 6, 12, 1, '#7f5327');
      rect(2, 10, 12, 1, '#7f5327');
      break;

    case 'block_fence':
      rect(3, 3, 3, 10, '#8f6336');
      rect(10, 3, 3, 10, '#8f6336');
      rect(2, 5, 12, 2, '#a37342');
      rect(2, 9, 12, 2, '#a37342');
      break;

    case 'block_obsidian':
      rect(2, 2, 12, 12, '#1d142b');
      rect(4, 4, 4, 4, '#33244a');
      break;

    case 'block_snow':
      rect(2, 2, 12, 12, '#eef6fc');
      rect(3, 3, 4, 3, '#ffffff');
      break;

    case 'block_ice':
      rect(2, 2, 12, 12, '#7fd7f7');
      rect(4, 4, 6, 2, '#dcf5ff');
      break;

    case 'block_sand':
      rect(2, 2, 12, 12, '#e8d89e');
      rect(5, 6, 3, 2, '#d3be7d');
      break;

    case 'xp_candy_s':
    case 'xp_candy_m':
    case 'xp_candy_l': {
      const col = itemId === 'xp_candy_l' ? '#facc15' : itemId === 'xp_candy_m' ? '#a855f7' : '#38bdf8';
      rect(3, 5, 10, 6, col);
      rect(1, 6, 3, 4, '#e2e8f0');
      rect(12, 6, 3, 4, '#e2e8f0');
      rect(6, 6, 4, 4, '#ffffff');
      break;
    }

    case 'tm_flamethrower':
    case 'tm_hydropulse':
    case 'tm_solarbeam':
    case 'tm_thunderbolt':
    case 'tm_earthquake':
    case 'tm_shadowclaw':
    case 'tm_blizzard': {
      const col =
        itemId === 'tm_flamethrower'
          ? '#f97316'
          : itemId === 'tm_hydropulse'
            ? '#38bdf8'
            : itemId === 'tm_solarbeam'
              ? '#4ade80'
              : itemId === 'tm_thunderbolt'
                ? '#facc15'
                : itemId === 'tm_earthquake'
                  ? '#d97706'
                  : itemId === 'tm_shadowclaw'
                    ? '#a855f7'
                    : '#67e8f9';
      rect(2, 2, 12, 12, '#1e293b');
      rect(3, 3, 10, 10, col);
      rect(6, 6, 4, 4, '#0f172a');
      rect(7, 7, 2, 2, '#ffffff');
      break;
    }

    case 'block_dirt':
    default:
      rect(2, 2, 12, 12, '#7f5534');
      rect(5, 5, 3, 3, '#694326');
      break;
  }

  const url = c.toDataURL();
  ITEM_ICON_CACHE.set(itemId, url);
  return url;
}
