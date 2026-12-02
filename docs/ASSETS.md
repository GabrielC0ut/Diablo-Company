# Imagens e referências

A direção visual aprovada está em reference/mockup-aprovado.png, gerada nesta conversa. O retrato em assets/barbarian.webp deriva dessa imagem.

Imagens de equipamentos, runas, habilidades, navegação e Paragon foram obtidas das páginas públicas e arquivos em https://d4guides.gg/assets/img/ . A origem de dados dos quadros está em https://d4guides.gg/en/database/paragon-boards . Os ramos de habilidades usam https://d4guides.gg/pt-br/build/barbaro-redemoinho-leveling .

Alguns ícones foram inicialmente recortados da referência enviada pelo usuário e do mockup. O checkpoint posterior à versão 0.2.1 substituiu os equipamentos por imagens completas. Essas imagens representam tipos de equipamento e incluem artes de itens únicos usadas provisoriamente. Os nomes e objetivos do catálogo continuam a exigir correspondência visual e revisão de conteúdo.

Esta documentação registra as origens. As imagens do jogo e o conteúdo de terceiros possuem seus próprios titulares e termos. Não foi adicionada uma licença geral aos arquivos do projeto.

Fontes Cinzel e Marcellus em assets/fonts, licença SIL Open Font License (arquivos OFL-*.txt). Ícones de linha da interface em src/icons.js e os SVG provisórios helm.svg e amulet.svg foram desenhados no projeto.

## Árvore de habilidades (Maxroll, Temporada 16)

Fontes exatas, obtidas em 2026-12-02:

- Guia: https://maxroll.gg/d4/build-guides/whirlwind-barbarian-guide , seção Skills. O HTML servido traz o perfil do planejador em `window.__remixContext`, caminho `state.loaderData["branch-posts"].post.gutenbergBlock[0].plannerProfile` (perfil `n42m2s0u`, "Whirlwind Barbarian Endgame", temporada 16, data 2026-12-02 02:51:29). Dele saem pontos por nó (`profiles[].skillTree.steps[].data`, um id de nó por ponto) e a barra de habilidades (`profiles[].skillBar`) das variantes Starter, Midgame, Endgame, Push e Speedfarm.
- Dados do jogo: https://assets-ng.maxroll.gg/d4-tools/game/data.min.json (`skillTrees.Barbarian`, `skillTreeRewards`, `skills`, `skillTags`) e https://assets-ng.maxroll.gg/d4-tools/game/data.enus.json (nomes). As posições usam o mapeamento linear que o planejador aplica às coordenadas do jogo, conferido contra o DOM renderizado (erro máximo 0,1 px).
- Tooltips e rótulos de rank (ex.: 15/15+28): capturados do embed renderizado com scripts/capture-skilltree.cjs em docs/reference/maxroll-skilltree-snapshot.json. Valores numéricos e bônus de itens correspondem à variante Endgame. As outras variantes mostram apenas pontos alocados.
- Ícones de habilidades, modificadores, molduras de modificador e raízes de categoria: https://assets-ng.maxroll.gg/d4-tools/images/webp/<id>.webp , baixados inteiros para assets/skills/<id>.webp.
- Arte da árvore em assets/skilltree: frames.webp (https://assets-ng.maxroll.gg/d4-tools/static/media/frames.2e77453f.webp , sprite de molduras), bg-barbarian.webp (https://assets-ng.maxroll.gg/d4-tools/static/media/bg-barbarian.84d5d99b.webp , 5120 × 5120, recortado na faixa central de 2560 px que o planejador exibe) e large-line.webp (textura do tronco, embutida como data URI em https://assets-ng.maxroll.gg/d4-tools/static/css/embed.css).
- Capturas de referência: docs/reference/maxroll-skilltree-*.png. Capturas do app: docs/reference/app-skilltree-*.png.

Regenerar: `node scripts/capture-skilltree.cjs` (requer Playwright) e `node scripts/extract-skilltree.cjs [perfil.json] [data.min.json] [data.enus.json]`. O segundo gera src/skilltree-data.js e lista ícones ausentes.

## Paragon (página no estilo do planner Maxroll)

Coletado em 02/12/2026 a partir de https://maxroll.gg/d4/build-guides/whirlwind-barbarian-guide (seção Paragon, Season 16).

- **Build (quadros, rotação, posição, glifo e nível, nós alocados, rota de leveling, notas):** perfil do planner Maxroll `n42m2s0u` ("Whirlwind Barbarian Endgame", data 2026-12-02 02:51:29), embutido no HTML do guia em `window.__remixContext.state.loaderData["branch-posts"].post.gutenbergBlock[0].plannerProfile`. Variantes usadas: Starter, Midgame, Endgame, Push, Speedfarm (as mesmas abas do guia). As variantes ocultas "Old Rush Paragon" e "All Paragon Steps" não foram incluídas.
- **Dados do jogo (layout dos quadros, nós, atributos, limiares, glifos, nomes e textos):** `https://assets-ng.maxroll.gg/d4-tools/game/data.min.json` (versão 3.3.0.74415, ETag 97bdaa07…, o mesmo arquivo carregado pela página) e `https://assets-ng.maxroll.gg/d4-tools/game/data.enus.json`.
- **Geração:** `node scripts/extract-paragon.cjs --profile <plannerProfile.json> --data data.min.json --enus data.enus.json` grava `src/paragon-data.js`. Funciona para outras builds trocando o perfil.
- **Sprites e fundos** (arquivos reais do planner, sem recorte de capturas), em assets/paragon:
  - tiles.webp ← https://assets-ng.maxroll.gg/d4-tools/static/media/tiles.90b5ae65.webp (molduras dos nós, raio do glifo)
  - icons.webp ← https://assets-ng.maxroll.gg/d4-tools/static/media/paragon.1fd1b576.webp (ícones; índice = posição em `icons.paragon` de data.min.json)
  - board.webp ← https://assets-ng.maxroll.gg/d4-tools/static/media/board-background.824c6d84.webp
  - background.webp ← https://assets-ng.maxroll.gg/d4-tools/static/media/background.29cc59b6.webp
  - edge.webp ← imagem data-URI da regra `.d4t-ParagonBoard .d4t-edge` em https://assets-ng.maxroll.gg/d4-tools/static/css/embed.css (conector do caminho alocado)
- **Ícones de glifo** em assets/nodes (2522164659, 814259241, 1004766017) ← `https://assets-ng.maxroll.gg/d4-tools/images/webp/<id>.webp` (`paragonGlyphs[id].icon[2]`).
- **Capturas de referência:** docs/reference/maxroll-paragon-*.png (embed do Maxroll em 1600 × 1000) e docs/reference/app-paragon-*.png (app em 1672 × 941).

Validação: os textos calculados dos nós e glifos foram comparados com os tooltips renderizados pelo embed Maxroll nas cinco variantes (hover real com Playwright). Glifos e nós nomeados batem, inclusive escala por nível (ex.: Wrath 6,9% no nível 50 e 18,1% no 150). Pontos gastos batem com o contador do Maxroll (220, 284, 342, 342, 342).

Limites conhecidos:
- O raio do glifo (5) não está nos arquivos de dados; foi lido do embed (61 células em todas as variantes).
- Valores que dependem do personagem não são calculados: vida máxima do nó Warbringer ("(1,286)" no Maxroll), valores que escalam com o nível (ex.: "Life per 5 Seconds") e o total atual do atributo exigido ("+308 / 285" no Maxroll; o app mostra só o requisito).
- O bônus do glifo sobre nós normais/mágicos no raio não é somado nos textos dos nós (o Maxroll mostra, por ex., "+12 Strength" em vez de "+5").
- Os rótulos "Str/Int/Will/Dex" de cada quadro no Maxroll são fixos por quadro e não foram reproduzidos.
- A antiga fonte d4guides (src/boards.js) foi removida. Os ícones antigos em assets/nodes continuam no repositório, sem uso pela página Paragon.

## Planos de guerra (War Plans, estilo do planner Maxroll)

Coletado em 02/12/2026 das seções "War Plans" de https://maxroll.gg/d4/build-guides/whirlwind-barbarian-guide e https://maxroll.gg/d4/build-guides/doom-warlock-guide (Season 16).

- **Build:** `profiles[].warPlans` do perfil do planner (um vetor por árvore, na ordem de `warPlans` de data.min.json; id repetido = rank) e `widgetNotes.warPlans` (notas, já no catálogo).
- **Dados do jogo:** data.min.json (`warPlans`: árvore, ícone da aba e da raiz; `skillTrees.Warplans_*`: nós, posições, conexões, `group` = nó de escolha em losango; `skillTreeRewards`; `skills[poder].icons[0]` e `tags`) e data.enus.json / data.ptbr.json (`warPlans[i].name`, `skills[poder]` com `sLevel` = rank, `skillTags`).
- **Geração:** `node scripts/extract-warplans.cjs --profile <perfil> --data data.min.json --text data.enus.json|data.ptbr.json --lang en|pt --out data/generated/warplans/<build>.<lang>.json`. O importador chama nas duas línguas e baixa os ícones; `npm test` agrupa em src/warplans-data.js (global WARPLANS).
- **Imagens:** ícones em assets/warplans/<id>.webp ← https://assets-ng.maxroll.gg/d4-tools/images/webp/<id>.webp (o 1893504006, "Rune Rewards", dá 404 também no Maxroll: o nó fica sem ícone, listado em `missingIcons`). Molduras: assets/skilltree/frames.webp (regras `.d4t-node-war`, `-war-choice`, `-root`, `-joint` de embed.css). Linha: assets/warplans/line.webp ← data URI da regra `.d4t-TreeGraph .d4t-line` de https://assets-ng.maxroll.gg/d4-tools/static/css/embed.css . A máscara em losango do ícone de escolha (mask-image do sprite) virou clip-path medido no sprite, porque mask-image é bloqueada por CORS em file://.
- **Validação:** nós, ranks, ícones, nós acesos e linhas acesas conferidos com o DOM do embed renderizado (variante Endgame, 9 árvores, duas builds): 0 diferenças. Capturas: docs/reference/maxroll-warplans-*.png e docs/reference/app-warplans-*.png.
- **Marcação:** `progress.guideChecks` recebe `wp/<build>/<árvore>:<id do nó>` (o id do nó se repete entre árvores).
- **Limites:** o texto dos nós com `{icon:…}` perde o ícone inline (ex.: "Ancestral Collection of Chaos ✸"); cores de raridade ({c_legendary}) não são mantidas no tooltip; o painel de palavra-chave do Maxroll aparece como bloco extra no tooltip.
