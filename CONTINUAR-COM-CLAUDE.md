# Continuação do Sanctuary Companion

Gabriel está entregando este projeto para continuar o desenvolvimento e enviá-lo ao repositório GitHub que ele informar. Comece lendo este arquivo, README.md, docs/ESTADO-DO-PROJETO.md e abrindo docs/reference/mockup-aprovado.png. Use o código deste pacote como checkpoint mais recente.

## Pedido do usuário e decisões aceitas

Aplicativo Windows de guia de builds de Diablo IV em overlay. O mantenedor cadastra as builds no projeto e os jogadores escolhem uma delas. Cada jogador marca manualmente o que completou. As marcações devem sobreviver ao fechamento, reinicialização e atualização do aplicativo. Guardar progresso independente por personagem, build e variante.

O usuário aprovou o mockup com o Bárbaro centralizado, equipamentos dos dois lados, runas e habilidades abaixo, menu à esquerda e detalhes à direita. Exige fidelidade ao estilo inteiro. Abra a imagem e compare com capturas reais antes de afirmar que a UI corresponde ao pedido. As versões anteriores foram rejeitadas pelo tamanho e recorte de ícones, proporções e distância visual do mockup.

A build de referência fornecida foi https://maxroll.gg/d4/build-guides/whirlwind-barbarian-guide . O conteúdo atual desse guia ainda precisa ser verificado. A imagem original enviada pelo usuário está em docs/reference/referencia-maxroll.webp.

A visão geral deve indicar pendências e permitir abrir o item para conferir aspecto, atributos e onde conseguir. Árvores de habilidades e Paragon devem ter navegação interativa semelhante à do guia Maxroll. O mapa deve apresentar a cartografia do jogo. O usuário rejeitou o desenho regional simplificado.

O atalho padrão deve ser curto. Atualmente Ctrl+D alterna o overlay, e Ctrl+Shift+F10 alterna interação. Ambos são configuráveis, incluindo teclas de função. O app deve ter instalador e atualizações automáticas publicadas no GitHub.

## Prioridades para continuar

1. Revisar os ícones completos dentro das molduras. Imagens de equipamentos foram substituídas após a versão 0.2.1, mas usam artes ilustrativas de itens únicos. Conferir correspondência com o alvo e legibilidade, incluindo calças, armas e navegação.
2. Refazer a composição conforme o mockup aprovado. Comparar em 1672 × 941, tamanho da imagem original, e na janela padrão do app. Validar em DPI 125/150%.
3. Completar Paragon com arraste, zoom, rotação e informações de glifos. Existem dados de posições e ícones para cinco quadros, seleção de nó e marcação manual. A sequência da rota e a distribuição de pontos ainda requerem validação contra a build.
4. Expandir a árvore para consultar habilidades e conexões reais da build. Atualmente há seis ramos de uma referência complementar de leveling D4Guides.
5. Validar mapa dentro do Electron e calendário de eventos. O mapa abre D4Guides em janela própria. O contador de World Boss usa uma âncora fixa e não recebe eventos ao vivo.
6. Depois das correções, publicar uma nova versão Windows pelo repositório informado e testar instalação e atualização.

## Estrutura e comandos

- src/main.cjs controla janelas, atalhos, persistência e atualização.
- src/preload.cjs expõe as operações Electron usadas pela interface.
- src/ui.js monta telas e trata interações.
- src/style.css contém a apresentação. Há regras sobrepostas acumuladas que precisam de revisão durante o refinamento visual.
- src/guide.js contém árvore, Paragon e contador.
- src/boards.js contém os dados dos quadros.
- src/skillart.js relaciona nomes e ícones de habilidades.
- data/seasons/reference.json é a fonte do catálogo, compilada para src/catalog.js.
- assets contém imagens locais, com origens registradas em docs/ASSETS.md.
- scripts/catalog.cjs valida e gera o catálogo.
- scripts/check.cjs verifica catálogo, sintaxe JavaScript e consistência de versão. Cada push na main publica o instalador na release "latest".
- .github/workflows/check.yml valida pushes e pull requests.
- .github/workflows/release.yml compila e publica o instalador ao receber uma tag vX.Y.Z.
- scripts/release.cjs obtém o destino do updater de GITHUB_REPOSITORY.

Use Node.js 22. Na raiz, execute npm ci, npm test e npm start. Para compilar localmente no Windows, execute npm run dist.

## GitHub e release

O repositório remoto ainda será informado. Confira o conteúdo existente antes de integrar. O ZIP contém arquivos na raiz do projeto, incluindo .github e .gitignore. O histórico local pode ser iniciado com git init -b main após extrair.

A versão atual é 0.2.1, mas o código contém mudanças posteriores ao instalador de mesmo número. Incremente a versão antes da próxima publicação. npm version patch atualiza package.json e package-lock.json e, dentro de um repositório Git limpo, cria o commit e a tag.

Ao enviar uma tag vX.Y.Z correspondente ao package.json, o workflow compila no Windows e publica instalador NSIS, blockmap, latest.yml e version.json. A URL do feed é incorporada usando o nome real do repositório. O instalador distribuído antes da criação do repo exige instalar uma vez a primeira release oficial para obter o feed correto.

As configurações appId e caminho de dados identificam a instalação existente. Preserve a compatibilidade com %APPDATA%/SanctuaryCompanion/progress.json e com IDs estáveis de objetivos ao atualizar o catálogo.

O repositório público é o caminho configurado para o download de atualizações. Credenciais privadas devem ser fornecidas pelo ambiente de execução. O código está sem assinatura e ainda exige teste de distribuição no Windows.

## Evidência e limites dos testes anteriores

Passaram verificações do catálogo, sintaxe e versões. Testes de interface em Chromium cobriram checklist, reabertura, isolamento por personagem, alvo fixado, painel compacto, seleção de ramo e marcação de nós. Esses scripts de teste foram temporários. As capturas em docs/reference mostram a versão 0.2.1 antes da substituição mais recente de ícones.

Ainda faltam testes do instalador e do overlay num Windows real, inclusive foco, Alt+Tab, dois monitores, DPI e atualização entre releases.

Os instaladores antigos foram compilados no Linux. Nesse ambiente foi usado localmente o extrator de desinstalador do electron-builder para contornar a ausência de Wine. Essa alteração estava em node_modules e não faz parte deste pacote. A compilação oficial está preparada para Windows via GitHub Actions.

## Critérios de aceitação

O usuário consegue escolher uma build, identificar uma pendência, consultar dados, marcar conclusão, fechar e reabrir mantendo o progresso. Os ícones aparecem inteiros e correspondem aos slots. O visual segue a referência aprovada. Paragon e habilidades permitem exploração gráfica legível. O mapa exibe cartografia real. Os atalhos são configuráveis. A atualização mantém o progresso. As informações ainda pendentes de confirmação ficam identificadas na interface.
