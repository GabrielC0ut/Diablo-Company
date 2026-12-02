# Importar uma build do Maxroll

```bash
npm run import -- <url-do-guia> --id <id-unico> --name "<Nome>" --hero "<Classe>" --portrait assets/<retrato>.webp
npm test
```

- Lê o perfil do planner embutido na página (`window.__remixContext` → `plannerProfile`).
- Cruza com os dados do jogo do Maxroll (`assets-ng.maxroll.gg/d4-tools/game/data.min.json` e `data.enus.json`), guardados em `.cache/maxroll` por 12 h.
- Baixa os ícones em `assets/maxroll/` (`assets-ng.maxroll.gg/d4-tools/images/webp/<id>.webp`) e recorta as margens com `scripts/trim-icons.py` (Python + Pillow).
- Gera `data/seasons/<id>.json` com todas as variantes visíveis: itens por slot (aspectos, atributos, têmpera, cubo, engastes), talismãs, runas, barra de habilidades, notas do guia, FAQ, mercenários, changelog e os dados brutos de árvore e Paragon (`variants[].planner`).
- IDs de itens seguem o slot (`helm`, `chest`, `ring1`…). IDs de variantes seguem o nome (`endgame`…). Reimportar mantém o progresso.
- Atrás de proxy, use `NODE_USE_ENV_PROXY=1`.
- Valores de habilidades que dependem de fórmulas aparecem como `#`.
- Também gera `src/skilltree-data.js` e `src/paragon-data.js` (scripts `extract-skilltree.cjs` e `extract-paragon.cjs`) a partir do mesmo perfil.
- Limite atual: árvore e Paragon guardam uma build só (a última importada). Ao adicionar a segunda build, esses arquivos precisam passar a ser indexados por build.
- Os textos de tooltip da árvore vêm de `docs/reference/maxroll-skilltree-snapshot.json` (capturado com `scripts/capture-skilltree.cjs`, requer Playwright). Para outra build, rode a captura de novo.
