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
