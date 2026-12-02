# Sanctuary Companion

**[⬇️ Baixar o instalador para Windows](https://github.com/GabrielC0ut/Diablo-Company/releases/latest/download/Sanctuary-Companion-Setup.exe)** · [todas as versões](https://github.com/GabrielC0ut/Diablo-Company/releases)

Guia de builds de Diablo IV em overlay, em **português ou inglês** (Configurações → Idioma).
Builds incluídas: **Bárbaro Redemoinho** (Starter, Midgame, Endgame, Push, Speedfarm) e **Bruxo Condenação** (Starter, Midgame, Endgame), importadas do Maxroll.

> O instalador não é assinado: o Windows pode mostrar o aviso do SmartScreen. Clique em "Mais informações" → "Executar assim mesmo". O app se atualiza sozinho pelas releases deste repositório.

Projeto em desenvolvimento. Consulte [o estado do projeto](docs/ESTADO-DO-PROJETO.md) para as correções visuais em andamento e os requisitos ainda pendentes. A [referência aprovada](docs/reference/mockup-aprovado.png) orienta a interface.

Guia visual de Diablo IV para Windows x64. Escolha uma build em Minhas builds e um personagem no menu lateral. Selecione uma peça, runa ou habilidade para ver seu objetivo. Marque a conclusão no painel direito. Fixe um objetivo ou deixe o painel compacto mostrar a primeira pendência.

## Instalar e jogar
Execute o instalador. Deixe o Diablo IV em **Tela cheia em janela** (sem bordas). No jogo, aperte **Ctrl+D**: o app inteiro aparece por cima do jogo, já interativo, com todas as telas (visão geral, árvore, Paragon, planos de guerra, guia…). Aperte **Ctrl+D** de novo para esconder e voltar ao jogo. Atalho e opacidade em Configurações. O overlay compacto (painel pequeno com o objetivo fixado) continua disponível pelo botão "Abrir overlay compacto"; nele, Ctrl+Shift+F10 alterna entre clicar no painel e clicar através dele.

As marcações e o alvo fixado ficam em %APPDATA%/SanctuaryCompanion/progress.json. Cada combinação de personagem, build e variante tem seu próprio progresso. O aplicativo salva a cada alteração, inclusive enquanto estiver offline.

## Conteúdo inicial
Bárbaro Redemoinho, variante Referência visual. Os dez equipamentos e quatro runas partem da parte visível da referência fornecida. As imagens atuais dos equipamentos são ilustrativas e precisam de revisão de correspondência. As seis habilidades aparecem pelos ícones e posições. Esta seleção parcial não representa uma revisão integral do guia para a temporada atual. Origens confirmadas têm link; outras aparecem como “Origem a confirmar”.

## Desenvolver
Use Node.js 22 e npm. Execute npm ci, npm test e npm start. Para gerar o instalador local no Windows use npm run dist. A interface também abre diretamente em index.html para revisão visual, com progresso de prévia separado.

## Atualizar o catálogo
Edite os arquivos JSON em data/seasons, um por temporada. Copie a estrutura de reference.json e inclua apenas objetivos e fontes conferidos. Use IDs de build globalmente únicos e IDs estáveis de variantes e objetivos para preservar o progresso. Inclua imagens locais em assets. Rode npm test para validar o catálogo e regenerar src/catalog.js. Versione ambos. As referências externas permitidas estão em src/main.cjs.

## Publicar uma atualização
No repositório público, habilite GitHub Actions. Incremente a versão com npm version patch, faça push do commit e da tag vX.Y.Z. O workflow testa, compila no Windows e publica o instalador, blockmap, latest.yml e version.json em GitHub Releases. O destino de atualização é incorporado na compilação a partir de GITHUB_REPOSITORY. O instalador anterior à criação do repositório exige a instalação manual da primeira release oficial, usando o mesmo perfil local. As próximas releases oficiais baixam automaticamente; o jogador pode reiniciar pelo rodapé ou instalar ao sair.

A compilação inicial é sem assinatura. Antes de distribuir amplamente, conferir instalação, atualização entre duas versões, foco, DPI de 125/150%, Alt+Tab e troca entre dois monitores num Windows real.

## Guias e eventos
Árvore e Paragon incluem uma rota complementar de leveling D4Guides. Os ramos mostram níveis de desbloqueio. A previsão offline de World Boss usa o calendário D4Guides com âncora em 02/12/2026 16:30 UTC, intervalo de 210 minutos e janela de 15 minutos. Revalidar em mudanças de temporada.

## Interface 0.2.1
O Paragon reproduz a seção Paragon do guia Maxroll: quadros ligados, rotação, glifos e caminho alocado das variantes Starter, Midgame, Endgame, Push e Speedfarm, com arrastar, zoom e marcação de nós e quadros (dados do planner Maxroll; ver docs/ASSETS.md). A árvore exibe os ramos da rota de leveling com ícones e níveis. Mapa do mundo abre a cartografia interativa online de Santuário em janela separada dentro do app. Fonte da árvore: https://d4guides.gg/pt-br/build/barbaro-redemoinho-leveling .

## Idioma
Em Configurações, escolha Português (Brasil) ou English. Itens, aspectos, habilidades, árvore e Paragon usam os textos oficiais do jogo nos dois idiomas (dados do Maxroll). As notas do guia são do autor no Maxroll (em inglês) e têm tradução própria em data/translations/pt.json.

## Adicionar builds
Veja docs/IMPORTAR-BUILD.md. Resumo: `npm run import -- <link do guia no Maxroll> --id <id> --name "<Nome>" --nameEn "<Name>" --hero "<Classe>"`. Sem argumentos, `npm run import` atualiza todas as builds de data/builds.json.
