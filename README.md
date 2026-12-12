# Guerreiro Animais — Beta 4.0 Mobile

RPG 3D Voxel em turnos com captura de criaturas, exploração de biomas, construção rápida e suporte completo para celular (PWA).

## Principais Recursos

- **Exploração 3D Voxel (`Three.js`):** biomas variados, ciclo dia/noite, clima dinâmico otimizado (`InstancedMesh`), folhagem e partículas.
- **Batalha RPG por Turnos:** 10 guerreiros animais com elementos, vantagens de tipo, status, captura com Orbes-Totem, variantes luminosas e evolução.
- **Torre dos Guerreiros:** arena de ondas crescentes com recordes e Moedas da Torre.
- **Montaria Elemental (`[R]` / `🐎`):** monte no líder da equipe para bônus elementais (turbo, surfe ou imã de drops).
- **Crafting & Blueprints:** construção rápida de Ponte (`bp_bridge`), Acampamento (`bp_camp`) e Torre de Vigia (`bp_tower`).
- **Mobile & PWA:** joystick flutuante com Auto-Sprint, controles touch configuráveis, gaveta `☰ Menu`, aviso de orientação retrato, presets gráficos (`Leve` / `Médio` / `Alto`), Auto-Jump, contador de FPS e Service Worker.
- **Save Portátil (`GA4:`):** exporte e importe seu progresso entre PC e celular diretamente pela aba `⚙ Config`.

## Como Rodar Localmente

```bash
npm install
npm run dev
```

Para gerar o build de produção (PWA estático em `dist/`):

```bash
npm run build
npm run preview
```

## Tecnologias

- [Three.js](https://threejs.org/)
- [Vite](https://vite.dev/) + `vite-plugin-singlefile`
- HTML5 / CSS3 / JavaScript (ES Modules)
- PWA (Manifest + Service Worker)
