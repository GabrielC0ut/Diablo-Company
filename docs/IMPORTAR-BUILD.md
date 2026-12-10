# Importar builds do Maxroll

## Jeito rápido (várias de uma vez)
```bash
npm run add -- https://maxroll.gg/d4/build-guides/<guia1> https://maxroll.gg/d4/build-guides/<guia2>
npm run add -- --file links.txt
```
Nome, classe e id saem do próprio guia. Se um link falhar, os outros continuam e o resumo no fim mostra o que deu errado.


```bash
npm run import -- <url-do-guia> --id <id-unico> --name "<Nome PT>" --nameEn "<Name EN>" --hero "<Classe PT>" [--portrait assets/<retrato>.webp]
npm run import            # reimporta todas as builds de data/builds.json
npm test                  # valida e gera src/catalog.js, src/skilltree-data.js, src/paragon-data.js
```

Atrás de proxy, use `NODE_USE_ENV_PROXY=1`.

## O que o importador faz
- Lê o perfil do planner embutido na página (`window.__remixContext` → `plannerProfile`): todas as variantes visíveis.
- Cruza com os dados do jogo do Maxroll (`data.min.json`, `data.enus.json`, `data.ptbr.json`), em cache em `.cache/maxroll` por 12 h.
- Gera `data/seasons/<id>.json`: itens por slot (aspectos, atributos, têmpera, cubo, engastes), talismãs, runas, barra de habilidades, notas do guia, FAQ, mercenários e changelog, com textos em `i18n.en` e `i18n.pt`.
- Gera árvore e Paragon por idioma em `data/generated/{skilltree,paragon}/<id>.<en|pt>.json`.
- Baixa ícones (`assets/maxroll`, `assets/skills`, `assets/nodes`) e o retrato da classe (`assets/portraits`), e recorta margens dos ícones novos com `scripts/trim-icons.py` (Python + Pillow).
- Registra a build em `data/builds.json`.

## Tradução das notas do guia
As notas são texto do autor (inglês). A tradução fica em `data/translations/pt.json` (inglês → português).
Depois de importar, o que faltar aparece em `data/translations/pendente-pt.json`; traduza, adicione em `pt.json` e rode o import de novo.

## Limites
- Valores de habilidades que dependem de fórmulas aparecem como `#`.
- Os tooltips da árvore do Bárbaro vêm de uma captura do planner (`docs/reference/skilltree-snapshot.barbaro-redemoinho.json`, `scripts/capture-skilltree.cjs`); nas outras builds e em português o texto vem dos dados do jogo, sem os números calculados.
- IDs de itens seguem o slot (`helm`, `chest`, `ring1`…) e de variantes o nome (`endgame`…). Reimportar preserva o progresso.
