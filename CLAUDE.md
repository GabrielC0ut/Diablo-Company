# Instruções para o Claude

De agora em diante, corte todas as palavras de enchimento. Resposta indireta, só o essencial. Use frases de 3 a 6 palavras. Rode as ferramentas primeiro, mostre o resultado e pare. Não narre o que está fazendo. Dê um resuminho importante apenas no final, depois que fizer tudo.

Não releia arquivos inteiros sem necessidade: use este mapa e `grep -n`.

## O que é
Sanctuary Companion: app Electron (Windows) de guia de builds de Diablo IV, overlay por cima do jogo.
JS/CSS puro, sem framework nem bundler. UI em português; inglês via dicionário. Repositório: GabrielC0ut/Diablo-Company.

## Comandos
```bash
npm test                          # valida catálogo, gera src/*-data.js, checa sintaxe/versões
npm run import                    # reimporta todas as builds de data/builds.json (Maxroll)
npm run add -- <url1> <url2> ...    # várias builds de uma vez (nome, classe e id automáticos)
npm run add -- --file links.txt     # um link por linha
node scripts/import-sources.cjs [--refresh]   # "onde conseguir" (chefes/aspectos)
```
- Atrás do proxy desta nuvem: prefixe `NODE_USE_ENV_PROXY=1` e `node --no-warnings`.
- Cache de dados do jogo: `.cache/maxroll/` (data.min.json, data.enus.json, data.ptbr.json, profile-<id>.json).

## Adicionar builds (pedido do usuário: "adicione estas builds: <links>")
1. `NODE_USE_ENV_PROXY=1 npm run add -- <links>` → importa tudo, baixa ícones/retrato/fundo, gera os arquivos do app e lista o que falhou.
2. `npm test`, commit, push (publica sozinho). Não abrir arquivos nem tirar prints, salvo erro.
3. Notas do guia ficam em inglês até traduzir (`data/translations/pendente-pt.json` → `pt.json`). Só traduzir se o usuário pedir.
4. Nome PT automático = nome da habilidade em PT quando existir; para outro nome: `npm run add -- <url> --name "X"` (só com 1 link).

## Publicar
- Cada push na `main` → GitHub Actions (`.github/workflows/release.yml`) compila no Windows e substitui a release `latest` com versão `0.4.<run_number>`.
- Link fixo: https://github.com/GabrielC0ut/Diablo-Company/releases/latest/download/Sanctuary-Companion-Setup.exe
- Na sessão de nuvem, push de **tag** é bloqueado: não use tags.
- Acompanhar: `gh run list --repo GabrielC0ut/Diablo-Company --workflow release.yml --limit 1` e `gh run watch <id> --exit-status`.
- Commit com `git -c user.name=Claude -c user.email=noreply@anthropic.com commit`.

## Mapa do código
| Arquivo | Papel |
|---|---|
| `src/main.cjs` | Electron: janelas, Ctrl+D (app inteiro por cima do jogo), bandeja (X minimiza), atualizador, opacidade, GPU |
| `src/preload.cjs` | expõe `window.desktop` (read/write/mode/url/prefs/opacity/checkUpdate/version…) |
| `index.html` / `overlay.html` | ordem dos scripts importa; overlay.html é a página leve do painel compacto |
| `src/ui.js` | estado, `show()`, `context()`, sidebar (NAV/WIDE), visão geral, detalhes, tooltip, configurações, `root.onclick` (despacho de `data-action`) |
| `src/guide.js` | `guidePage()`: Planejador, Aspectos, Árvore, Paragon, Planos de guerra, Mercenários, Mecânica, Mapa |
| `src/i18n.js` | `LANG`, `setLang`, `localizeCatalog`, `UI_EN` (texto PT→EN exato) e `UI_EN_RULES` (regex) |
| `src/icons.js` | `ico()`, `iconPaths`, `classEmblem` (carregar antes das páginas) |
| `src/dropdown.js` | menu `dropdown(id, [[v,l]], atual, classe, rótulo)`; dispara `change` no `root` |
| `src/skilltree.js`, `paragon.js`, `warplans.js`, `mercenary.js`, `mechanic.js` | páginas no estilo do planner Maxroll |
| `src/*-data.js`, `src/catalog.js` | **gerados** por `scripts/catalog.cjs` — nunca editar à mão |
| `scripts/import-maxroll.cjs` | lê `window.__remixContext → plannerProfile`, gera `data/seasons/<id>.json` (PT/EN em `i18n`) e chama os extratores |
| `scripts/extract-{skilltree,paragon,warplans,mercenary,mechanic}.cjs` | → `data/generated/<tipo>/<id>.<en\|pt>.json` |
| `scripts/lib/gametext.cjs` | texto do jogo (`gameText`, `pickGender`, `lexical`) |
| `scripts/import-sources.cjs` | origem dos itens: Maxroll boss-loot + D4Guides → `data/sources.json` |
| `data/translations/pt.json` | tradução das notas do guia; faltantes em `pendente-pt.json` |
| `scripts/trim-icons.py` | recorta margem dos ícones novos (Python + Pillow) |
| `assets/icon.ico`, `icon.png`, `tray-*.png` | ícone do app/instalador/bandeja (original em `docs/icon-source.png`) |

## Regras que já quebraram o app
- **Nunca** declare global `desktop` no renderer (o preload já expõe → tela preta no Electron). `npm test` checa.
- Scripts do renderer dividem o escopo global: prefixe variáveis, funções e `data-action` de cada página (`st*`, `pg*`, `wp*`, `mc*` mercenário, `mech*`/`mh*` mecânica).
- CSP `'self'`: sem `<style>` inline, sem `style=""` em HTML gerado, sem CDN, sem `data:` em img (`el.style` via JS é ok).
- Layout desenhado em 1672×941 e escalado por CSS `zoom` (`fit()` em ui.js): conta de mouse divide pelo zoom.
- IDs de builds, variantes (`endgame`…) e itens (`helm`, `ring1`…) são chave do progresso salvo: não mude.
- Item: `rarity`, `title` (nome no cartão como no Maxroll), `sockets` (engastes), `tip` (tooltip), `origin`/`source`, `i18n.en|pt`.

## Testar
- Navegador: Playwright em `file:///…/index.html` a 1672×941; estado via `page.evaluate(()=>{data.build='bruxo-ruina';data.variant='endgame';page='Paragon';show()})`; inglês: `data.lang='en';setLang('en');show()`.
- Electron: `xvfb-run -a node_modules/electron/dist/electron --no-sandbox <probe.cjs>` com probe que faz `require('./src/main.cjs')`; `SANCTUARY_TEST=1` expõe `global.sanctuaryToggle()` (Ctrl+D).
- Referências: `docs/reference/mockup-aprovado.png`, capturas do Maxroll em `docs/reference/maxroll-*.png`.
