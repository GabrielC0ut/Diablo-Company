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
