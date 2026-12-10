// Idioma do app: 'pt' (padrão) ou 'en'.
// - Conteúdo das builds: cada item/variante/build traz os textos dos dois idiomas (gerados pelo importador);
//   localizeCatalog() copia os do idioma atual para os campos usados pelas telas.
// - Interface: as telas são escritas em português; em inglês, translateDom() troca os textos renderizados
//   usando UI_EN (texto exato) e UI_EN_RULES (padrões com números).
let LANG = 'pt';
function setLang(lang) {
  LANG = lang === 'en' ? 'en' : 'pt';
  document.documentElement.lang = LANG === 'en' ? 'en' : 'pt-BR';
  localizeCatalog();
}
function localizeCatalog() {
  for (const b of catalog) {
    b._pt ??= { name: b.name, hero: b.hero, intro: b.i18n?.pt?.intro || b.intro, changelog: b.i18n?.pt?.changelog || b.changelog };
    b._en ??= { name: b.i18n?.en?.name || b.name, hero: b.i18n?.en?.hero || b.hero, intro: b.intro, changelog: b.changelog };
    Object.assign(b, LANG === 'en' ? b._en : b._pt);
    for (const v of b.variants) {
      v._en ??= { notes: v.notes, faqs: v.faqs };
      Object.assign(v, LANG === 'en' ? v._en : { ...v._en, ...(v.i18n?.pt || {}) });
      for (const i of v.items) if (i.i18n) Object.assign(i, i.i18n[LANG] || i.i18n.pt);
    }
  }
}
function translateText(s) {
  if (LANG !== 'en' || !s) return s;
  const core = s.trim();
  if (!core) return s;
  let out = UI_EN[core];
  if (out === undefined) for (const [re, rep] of UI_EN_RULES) if (re.test(core)) { out = core.replace(re, rep); break; }
  return out === undefined ? s : s.replace(core, out);
}
function translateDom(rootNode) {
  if (LANG !== 'en' || !rootNode) return;
  const walker = document.createTreeWalker(rootNode, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const t = translateText(n.nodeValue); if (t !== n.nodeValue) n.nodeValue = t;
  }
  const els = rootNode.querySelectorAll ? rootNode.querySelectorAll('[title],[aria-label],[placeholder]') : [];
  for (const el of els) for (const a of ['title', 'aria-label', 'placeholder']) {
    const v = el.getAttribute(a); if (v) { const t = translateText(v); if (t !== v) el.setAttribute(a, t); }
  }
}
// Traduz também o que aparece depois (tooltips, painéis atualizados por hover).
new MutationObserver(list => {
  if (LANG !== 'en') return;
  for (const m of list) for (const n of m.addedNodes) {
    if (n.nodeType === 3) { const t = translateText(n.nodeValue); if (t !== n.nodeValue) n.nodeValue = t; }
    else if (n.nodeType === 1) translateDom(n);
  }
}).observe(document.documentElement, { childList: true, subtree: true });

const UI_EN = {
"◈ Horádrico": "◈ Horadric",
"Afixo horádrico": "Horadric affix",
"Ativo quando o conjunto correspondente está ativo no Selo (Talismãs).": "Active while the matching set is active in your Seal (Talismans).",
"Atalho do overlay (mostra/esconde o app por cima do jogo)": "Overlay shortcut (shows/hides the app over the game)",
"Atalho de interação (só no overlay compacto)": "Interaction shortcut (compact overlay only)",
"Use o jogo em \"Tela cheia em janela\" (sem bordas) para o overlay aparecer por cima.": "Run the game in \"Windowed Fullscreen\" (borderless) so the overlay shows on top.",
"Desempenho": "Performance",
"Aceleração de vídeo (GPU)": "Hardware acceleration (GPU)",
"Desligue se o jogo perder FPS com o app aberto. Vale depois de reiniciar o app. No modo overlay, a janela principal é descarregada para liberar memória.": "Turn off if the game loses FPS while the app is open. Applies after restarting the app. In overlay mode the main window is unloaded to free memory.",
"Atualizações": "Updates",
"Versão instalada:": "Installed version:",
"prévia no navegador": "browser preview",
"O app procura atualizações ao abrir e a cada 6 horas. A atualização baixada é instalada ao reiniciar ou ao fechar o app.": "The app checks for updates on launch and every 6 hours. A downloaded update installs when you restart or close the app.",
"Reiniciar e instalar agora": "Restart and install now",
"Verificar atualizações agora": "Check for updates now",
"Atualizações disponíveis na edição instalada.": "Updates are available in the installed app.",
"Buscando atualização…": "Checking for updates…",
"Você está na versão atual.": "You're on the latest version.",
"Reiniciar para atualizar": "Restart to update",
"Atualização indisponível no momento.": "Update unavailable right now.",
"Disponível só no app instalado.": "Only available in the installed app.",
"Idioma / Language": "Idioma / Language",
"Minhas builds": "My builds",
"Visão geral": "Overview",
"Planejador": "Planner",
"Itens": "Items",
"Aspectos": "Aspects",
"Runas": "Runes",
"Habilidades": "Skills",
"Paragon": "Paragon",
"Talismãs": "Talismans",
"Guia da build": "Build guide",
"Mapa do mundo": "World map",
"Configurações": "Settings",
"Personagem": "Character",
"+ Novo personagem": "+ New character",
"Meu personagem": "My character",
"Catálogo de builds": "Build catalog",
"Variante": "Variant",
"Equipado": "Equipped",
"Na mochila": "In inventory",
"Falta": "Missing",
"A conferir": "To check",
"Na barra": "On bar",
"Estado da peça": "Item state",
"Sua peça": "Your item",
"Seu progresso": "Your progress",
"Objetivo da build": "Build goal",
"Aspecto pendente": "Aspect missing",
"Aspecto obtido": "Aspect obtained",
"Poder único": "Unique power",
"Poder único obtido": "Unique power obtained",
"Onde conseguir": "Where to get",
"Origem ainda não cadastrada": "Source not registered yet",
"Origem a confirmar": "Source to confirm",
"Fonte a confirmar": "Source to confirm",
"Fonte confirmada": "Confirmed source",
"A fonte exata deste aspecto ainda não foi confirmada.": "The exact source of this aspect has not been confirmed yet.",
"A fonte exata deste item ainda não foi confirmada.": "The exact source of this item has not been confirmed yet.",
"Abrir a página de referência deste item.": "Open this item's reference page.",
"Marcado como obtido. Clique para desmarcar.": "Marked as obtained. Click to unmark.",
"Clique quando tiver o aspecto no Códice ou numa peça.": "Click when you have the aspect in the Codex or on an item.",
"Fixar no overlay": "Pin to overlay",
"Abrir overlay compacto": "Open compact overlay",
"Guia no Maxroll": "Guide on Maxroll",
"Abrir no Maxroll": "Open on Maxroll",
"Atributos ainda não cadastrados para esta peça.": "Stats not registered for this item yet.",
"Só pendentes": "Pending only",
"Runa": "Rune",
"Habilidade": "Skill",
"Barra de habilidades": "Skill bar",
"Atalho da visão geral": "Overview shortcut",
"Atalho de interação": "Interaction shortcut",
"Opacidade do overlay": "Overlay opacity",
"Salvar preferências": "Save preferences",
"Atalho inválido ou em uso. Escolha outra combinação.": "Invalid or taken shortcut. Choose another combination.",
"Falha ao salvar o progresso. Verifique o espaço disponível.": "Could not save progress. Check available disk space.",
"Falha ao abrir o progresso salvo. Reinicie o aplicativo.": "Could not open saved progress. Restart the app.",
"Buscar build ou classe": "Search build or class",
"Nenhuma build encontrada.": "No build found.",
"Nome do personagem": "Character name",
"Criar": "Create",
"Cancelar": "Cancel",
"Marcar equipado": "Mark equipped",
"Desmarcar": "Unmark",
"Interativo": "Interactive",
"Ativar interação": "Enable interaction",
"Introdução": "Introduction",
"Equipamentos": "Equipment",
"Mercenário": "Mercenary",
"Mercenários": "Mercenaries",
"Planos de guerra": "War plans",
"Mercenários": "Mercenaries",
"Mercenários ainda não importados para esta build.": "Mercenaries not imported for this build yet.",
"Esta variante não tem mercenário no planner.": "This variant has no mercenary in the planner.",
"Contratado": "Hired",
"Reforço": "Reinforcement",
"Habilidade do reforço": "Reinforcement skill",
"Gatilho do reforço": "Reinforcement trigger",
"Gatilho": "Trigger",
"Habilidade": "Skill",
"Passiva": "Passive",
"Benefício fixo do mercenário": "Mercenary's built-in perk",
"Nenhum nó escolhido.": "No node chosen.",
"Passe o mouse num nó ou nas habilidades do reforço para ver o efeito. Clique para selecionar e marcar como feito. Duplo clique marca direto.": "Hover a node or the reinforcement skills to see the effect. Click to select and mark as done. Double-click marks it directly.",
"Filtro de itens": "Loot filter",
"Rotação": "Rotation",
"Changelog": "Changelog",
"Contratado:": "Hired:",
"· Reforço:": "· Reinforcement:",
"Escolha o próximo objetivo para acompanhar durante a partida.": "Choose the next goal to track while playing.",
"◇ Fixar": "◇ Pin",
"◆ Fixado": "◆ Pinned",
"Build concluída.": "Build complete.",
"Aspectos da build": "Build aspects",
"Mapa de Santuário": "Map of Sanctuary",
"Previsão do calendário · World Boss": "Calendar forecast · World Boss",
"Abrir mapa do mundo": "Open world map",
"Consultar guia de leveling ↗": "Open leveling guide ↗",
"Árvore de habilidades": "Skill tree",
"Nível": "Level",
"Pontos": "Points",
"nós da build marcados": "build nodes checked",
"Clique em um nó da árvore para ver nome, rank e descrição.": "Click a node in the tree to see its name, rank and description.",
"Arraste para mover. Use a roda do mouse para aproximar.": "Drag to move. Use the mouse wheel to zoom.",
"Descrição não capturada do planejador.": "Description not captured from the planner.",
"✓ Feito": "✓ Done",
"Marcar como feito": "Mark as done",
"Nó não usado nesta variante.": "Node not used in this variant.",
"Aproximar": "Zoom in",
"Afastar": "Zoom out",
"Centralizar": "Center",
"Árvore ainda não importada para esta build.": "Skill tree not imported for this build yet.",
"Paragon ainda não importado para esta build.": "Paragon not imported for this build yet.",
"Nó normal": "Normal node",
"Nó mágico": "Magic node",
"Nó raro": "Rare node",
"Nó lendário": "Legendary node",
"Portão de conexão": "Board gate",
"Encaixe de glifo": "Glyph socket",
"Nó inicial": "Starting node",
"Bônus adicional": "Additional bonus",
"Bônus lendário": "Legendary bonus",
"Bônus:": "Bonus:",
"Não usado nesta variante": "Not used in this variant",
"Alocado nesta variante": "Allocated in this variant",
"Concluir quadro": "Complete board",
"Desmarcar quadro": "Unmark board",
"Marcar ponto": "Mark node",
"Desmarcar ponto": "Unmark node",
"Como usar": "How to use",
"Quadros usados": "Boards used",
"Marcados": "Checked",
"Rota de leveling": "Leveling route",
"Enquadrar tudo": "Fit all",
"Centralizar quadro": "Center board",
"Sem glifo": "No glyph",
"Arraste para mover. Use a roda do mouse para zoom. Passe o mouse num nó para ver os atributos. Clique para selecionar e marcar. Duplo clique marca direto.": "Drag to move. Use the mouse wheel to zoom. Hover a node to see its stats. Click to select and mark. Double-click marks directly.",
"Glyph leveling priority": "Glyph leveling priority",
"Prioridade de glifos": "Glyph priority",
"Requisito (comprado no raio):": "Requirement (purchased in radius):",
"mais": "more",
"Fixar": "Pin",
"Fixado": "Pinned",
"Objetivo fixado": "Pinned goal",
"Próximo objetivo": "Next goal",
"Nenhum objetivo fixado. Fixe uma peça para acompanhá-la no overlay.": "No goal pinned. Pin a piece to track it in the overlay.",
"Todas as peças estão equipadas.": "Every piece is equipped.",
"Grupo concluído.": "Group complete.",
"Planos de guerra ainda não importados para esta build.": "War plans not imported for this build yet.",
"Escolha a atividade nos ícones acima. Passe o mouse num nó para ver o efeito. Clique para selecionar e marcar como feito. Duplo clique marca direto.": "Pick an activity from the icons above. Hover a node to see its effect. Click to select and mark it as done. Double-click marks directly.",
"Nós escolhidos": "Chosen nodes",
"Nenhum ponto nesta árvore.": "No points in this tree.",
"Feitos": "Done",
"Escolhido nesta variante": "Chosen in this variant",
"Mecânica da classe": "Class mechanic",
"Mecânica": "Class mechanic",
"Mecânica da classe ainda não importada para esta build.": "Class mechanic not imported for this build yet.",
"Perícia com armas": "Weapon Expertise",
"Outras perícias": "Other expertises",
"Sem arma neste arsenal.": "No weapon in this arsenal.",
"Nenhuma habilidade ligada.": "No skill bound.",
"Fragmentos de alma": "Soul Shards",
"Escolha desta variante": "This variant's choice",
"Sub-fragmento": "Shard Fragment",
"Fragmento de alma": "Soul Shard",
"Nenhum fragmento escolhido nesta variante.": "No shard chosen in this variant.",
"Valores base: o guia soma a Potência dos demônios que vem do equipamento.": "Base values: the guide adds the demon Potency granted by gear.",
"Sem escolhas de mecânica": "No class-mechanic choices",
"Esta build não tem escolhas de mecânica da classe no planner Maxroll.": "This build has no class-mechanic choices in the Maxroll planner.",
"Passe o mouse num ícone para ver o efeito. Clique para ver os detalhes ao lado.": "Hover an icon to see its effect. Click to see the details on the side.",
"Por rank": "By rank",
"Bônus do rank 10:": "Rank 10 bonus:"
};
const UI_EN_RULES = [
  [/^Escolhido nesta variante · ✓ Feito$/, "Chosen in this variant \u00b7 \u2713 Done"],
  [/^Não usado nesta variante · ✓ Feito$/, "Not used in this variant \u00b7 \u2713 Done"],
  [/^Reforço · ✓ Feito$/, "Reinforcement \u00b7 \u2713 Done"],
  [/^Reforço · (.+)$/, "Reinforcement \u00b7 $1"],
  [/^Baixando atualização (.*)…$/, "Downloading update $1…"],
  [/^Baixando atualização… (\d+)%$/, "Downloading update… $1%"],
  [/^(\d+) de (\d+) concluídos$/, "$1 of $2 done"],
  [/^(\d+) de (\d+)$/, "$1 of $2"],
  [/^(.+) · nível (\d+) · (.+)$/, "$1 \u00b7 level $2 \u00b7 $3"],
  [/^(.+) · nível (\d+)$/, "$1 \u00b7 level $2"],
  [/^Concluir quadro (.+)$/, "Complete board $1"],
  [/^Desmarcar quadro (.+)$/, "Unmark board $1"],
  [/^Fonte: Maxroll · perfil (\S+) · Temporada (\d+) · atualizado (.+)$/, "Source: Maxroll \u00b7 profile $1 \u00b7 Season $2 \u00b7 updated $3"],
  [/^Fonte: planner Maxroll \((.+)\), dados do jogo (.+)$/, "Source: Maxroll planner ($1), game data $2"],
  [/^Guia da build · (.+)$/, "Build guide \u00b7 $1"],
  [/^Planejador Maxroll · (.+) · Temporada (\d+)$/, "Maxroll planner \u00b7 $1 \u00b7 Season $2"],
  [/^Janela prevista termina em (.+)$/, "Expected window ends in $1"],
  [/^Próximo World Boss em (.+)$/, "Next World Boss in $1"],
  [/^(.+) · Ativar interação$/, "$1 \u00b7 Enable interaction"],
  [/^(.+) · Interativo$/, "$1 \u00b7 Interactive"],
  [/^(.+) · Origem a confirmar$/, "$1 \u00b7 Source to confirm"],
  [/^([○✓]) Aspecto obtido$/, "$1 Aspect obtained"],
  [/^Glifo lendário · Nível (\d+)$/, "Legendary glyph \u00b7 Level $1"],
  [/^Raio (\d+)$/, "Radius $1"],
  [/^Requisito: (.+)$/, "Requires: $1"],
  [/^Rank (.+)$/, "Rank $1"],
  [/^(.+) · ✓ Concluído$/, "$1 \u00b7 \u2713 Done"],
  [/^(.+) · ✓ Feito$/, "$1 \u00b7 \u2713 Done"],
  [/^Marcar como feito (.+)$/, "Mark as done $1"],
  [/^Desmarcar (.+)$/, "Unmark $1"],
  [/^Outros vínculos: (.+)$/, "Other bindings: $1"]
];
