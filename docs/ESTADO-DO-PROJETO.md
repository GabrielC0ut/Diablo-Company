# Estado do projeto

Checkpoint preparado para o primeiro envio ao GitHub em 2 de dezembro de 2026.

## Objetivo acordado
Aplicativo Windows com catálogo de builds cadastrado pelo mantenedor, progresso manual por personagem e variante, instalador NSIS e atualizações por GitHub Releases. A interface deve seguir fielmente docs/reference/mockup-aprovado.png.

## Implementado
Visão geral com equipamentos, runas e habilidades, seleção de builds, planejador de pendências, aspectos, marcações persistentes, painel compacto com passagem de cliques, atalhos configuráveis e opacidade. Ctrl+D alterna o overlay. O Paragon mostra os nós de cinco quadros e permite marcar pontos individualmente. O mapa abre o serviço online D4Guides em uma janela do app. O workflow de release compila no Windows.

## Trabalho pendente solicitado pelo usuário
1. Conferir todos os ícones, tamanho dentro das molduras e nitidez. O último checkpoint substituiu os recortes por imagens completas com margem transparente, mas a revisão visual ainda está pendente.
2. Ajustar composição, proporções, textura, tipografia e detalhes ao mockup aprovado. O usuário rejeitou a fidelidade da versão 0.2.1.
3. Completar a interação de Paragon semelhante à referência Maxroll, incluindo navegação por arraste, zoom, rotação e consulta de glifos. A implementação atual permite seleção de quadro e marcação de nós.
4. Conferir a árvore completa e a ordem de habilidades da build escolhida. A rota atual vem de uma referência complementar de leveling.
5. Rever dados por temporada e substituir ícones ilustrativos por imagens correspondentes ao item indicado.
6. Validar o mapa online dentro do Electron, o overlay no Windows, DPI de 125/150%, múltiplos monitores e atualização entre duas releases.
7. Revalidar o calendário de World Boss. O contador atual calcula uma previsão offline a partir de 02/12/2026 16:30 UTC.

## Publicação
O pacote atual contém alterações posteriores ao instalador 0.2.1. Fazer nova revisão e incrementar a versão antes de publicar uma release. O primeiro envio ao GitHub deve levar o código e a documentação. Publicar uma release exige uma tag vX.Y.Z correspondente à versão em package.json.

O repositório ainda será informado pelo usuário. O script de release usa GITHUB_REPOSITORY para incorporar o proprietário e o nome reais no instalador, sem placeholders de destino. A atualização automática começa com a primeira instalação gerada pelo workflow desse repositório.

## Versão 0.3.0 (refação visual)
- Visão geral refeita sobre o mockup aprovado: menu com ícones em linha, barra de título com trilha, título com emblema e seletor de variante, 6 slots de cada lado do retrato, runas e barra de habilidades com moldura, painel de detalhes com cartões (Sua peça, Objetivo, Aspecto, Onde conseguir, Fonte, Fixar no overlay).
- Layout escala a partir de 1672 × 941 (zoom mínimo 0,62, máximo 1,4). Testado em 1672 × 941, 1420 × 850 e 880 × 610 no Chromium.
- Estados por peça: Equipado (progress.done, compatível com saves antigos), Na mochila e A conferir (progress.state), Falta (padrão).
- Slots reorganizados para os 12 do Bárbaro no jogo. Elmo e Amuleto adicionados com aspecto a confirmar e ícone provisório em SVG.
- Ícones de equipamentos e runas recortados para preencher a moldura.
- Fontes Cinzel e Marcellus (OFL) incluídas em assets/fonts.
- Janela principal com barra de título própria (titleBarOverlay do Electron). Falta conferir no Windows.
- Prompts das imagens que faltam em docs/PROMPTS-IMAGENS.md.
- Ainda pendente: árvore de habilidades e Paragon no estilo Maxroll.

## Paragon no estilo Maxroll (feat/paragon)
- src/paragon.js + src/paragon.css + src/paragon-data.js (gerado por scripts/extract-paragon.cjs).
- Cinco quadros ligados pelos portões, rotação real, glifos com nível, caminho alocado, raio do glifo, rota de leveling opcional.
- Arrastar, zoom pela roda e botões, tooltip ao passar o mouse, painel lateral com marcação de nó e de quadro.
- IDs de marcação: `s16/node/<BoardId>/<índice no quadro sem rotação>` e `s16/board/<nome do quadro>`.
- Variante segue a do app (fallback Endgame) e pode ser trocada pelas abas da página.
- Fontes e limites em docs/ASSETS.md.

## Versão 0.4.0
- Dados reais do Maxroll (planner) com importador reexecutável: Bárbaro Redemoinho (5 variantes) e Bruxo Condenação (3 variantes).
- Árvore de habilidades e Paragon no estilo do planner, por build e idioma.
- Idioma português/inglês em Configurações: conteúdo do jogo pelos textos oficiais, notas do guia com tradução própria, interface traduzida.
- Tooltip de item no estilo do jogo; páginas Talismãs e Guia da build.
- Instalador com nome fixo (Sanctuary-Companion-Setup.exe) para o link de download do README.
