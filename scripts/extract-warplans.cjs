#!/usr/bin/env node
// Planos de guerra (War Plans) de uma build, a partir do perfil do planner Maxroll e dos dados do jogo.
//
//   node scripts/extract-warplans.cjs --profile <perfil.json> --data <data.min.json> --text <data.enus.json|data.ptbr.json> \
//     [--lang en|pt] [--out data/generated/warplans/<id>.<lang>.json] [--guide <url do guia>] [--profiles Starter,Endgame]
//
// Fontes (iguais às do planner):
// - data.min.json: `warPlans` (ordem das árvores, ícone da aba e da raiz), `skillTrees.Warplans_*` (nós, posições, conexões,
//   `group` = nó de escolha), `skillTreeRewards` (poder e ranks de cada nó) e `skills` (ícones, tags).
// - texto: `warPlans[i].name` (nome da árvore), `skills[poder]` (nome e descrição, variável sLevel = rank) e `skillTags` (palavras-chave).
// - perfil: `profiles[].warPlans` = um vetor por árvore, na ordem de `warPlans`, com o id de cada ponto gasto (repetido = rank).
// As posições usam o mesmo mapeamento linear do planner que scripts/extract-skilltree.cjs (conferido no embed: mesmo left/top).
const fs = require('node:fs');
const path = require('node:path');
const { gameText, clean } = require('./lib/gametext.cjs');

const args = {};
for (let i = 2; i < process.argv.length; i += 2) args[process.argv[i].replace(/^--/, '')] = process.argv[i + 1];
for (const k of ['profile', 'data', 'text']) if (!args[k]) { console.error('Falta --' + k); process.exit(1); }
const LANG = args.lang || (/ptbr/.test(args.text) ? 'pt' : 'en');
const read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const raw = read(args.profile), planner = raw.data && raw.data.profiles ? raw.data : raw;
const D = read(args.data), T = read(args.text);
const ICON_DIR = 'assets/warplans';

const MAP = { ax: 0.12996254748526154, bx: 1277.4591767877052, ay: 0.24374372791973134, by: 2558.4217569635553 };
const px = p => [Math.round((MAP.ax * p.x + MAP.bx) * 10) / 10, Math.round((MAP.ay * p.y + MAP.by) * 10) / 10];
const icons = new Set();
const icon = id => { if (!id) return ''; icons.add(String(id)); return ICON_DIR + '/' + id + '.webp'; };

// Texto do nó no rank pedido: resolve {if:sLevel…} e [expr|fmt|] com sLevel = rank.
function rankText(tpl, rank) {
  let s = String(tpl || '').replace(/\{\/?[ub]\}/g, '');
  s = s.replace(/\{if:sLevel(<|==|>)(\d+)\}([\s\S]*?)\{\/if\}/g, (m, op, n, body) => (op === '<' ? rank < +n : op === '>' ? rank > +n : rank === +n) ? body : '');
  s = s.replace(/\|(\d)\?\|\]/g, '||]'); // "2?" = até 2 casas: deixa o formatador escolher
  return gameText(s, [rank], LANG).replace(/^[•\s]+/, '').replace(/ +([.,])/g, '$1');
}
function texts(power, max) {
  const t = T.skills[power] || {};
  const desc = [];
  for (let r = 1; r <= max; r++) desc.push(rankText(t.desc, r));
  return { name: clean(t.name) || power, desc: desc.every(d => d === desc[0]) ? [desc[0]] : desc };
}

const trees = D.warPlans.map((w, ti) => {
  const tree = D.skillTrees[w.tree];
  const nodes = tree.nodes.map((n, i) => {
    const [x, y] = px(n.pos);
    const out = { i, id: n.id, x, y };
    if (n.root === 1) { out.t = 'root'; out.icon = icon(w.rootIcon); return out; }
    if (!n.rewardId) { out.t = 'joint'; return out; }
    const r = D.skillTreeRewards[n.rewardId], sk = D.skills[r.power] || {};
    Object.assign(out, { t: n.group !== undefined ? 'choice' : 'war', max: r.ranks || 1, icon: icon(sk.icons && sk.icons[0]), ...texts(r.power, r.ranks || 1) });
    if (n.group !== undefined) out.group = n.group;
    const tags = (sk.tags || []).map(k => rankText((T.skillTags[k] || {}).desc, 1)).filter(Boolean);
    if (tags.length) out.tags = tags;
    return out;
  });
  const links = tree.connections.map(c => [c.node1, c.node2, ...(c.corners || []).map(px)]);
  return { key: w.tree, name: clean((T.warPlans[ti] || {}).name) || w.tree, icon: icon(w.icon), nodes, links };
});

// Caminho aceso: raiz, nós com pontos e as junções no caminho até eles (pai pela busca em largura a partir da raiz).
function litFor(tree, alloc) {
  const adj = tree.nodes.map(() => []);
  for (const [a, b] of tree.links) { adj[a].push(b); adj[b].push(a); }
  const root = tree.nodes.find(n => n.t === 'root').i, parent = tree.nodes.map(() => -1), seen = new Set([root]), q = [root];
  while (q.length) { const n = q.shift(); for (const m of adj[n]) if (!seen.has(m)) { seen.add(m); parent[m] = n; q.push(m); } }
  const lit = new Set([root]);
  for (const n of tree.nodes) if (alloc[n.id]) {
    lit.add(n.i);
    for (let k = parent[n.i]; k >= 0 && tree.nodes[k].t === 'joint'; k = parent[k]) lit.add(k);
  }
  return [...lit].sort((a, b) => a - b);
}

const wanted = args.profiles ? args.profiles.split(',') : null;
const variants = [];
for (const p of planner.profiles) {
  if (wanted ? !wanted.includes(p.name) : p.hidden) continue;
  const plans = trees.map((tree, ti) => {
    const order = ((p.warPlans || [])[ti] || []).filter(id => tree.nodes.some(n => n.id === id && n.max));
    const alloc = {};
    for (const id of order) alloc[id] = (alloc[id] || 0) + 1;
    return { points: order.length, order, alloc, lit: litFor(tree, alloc) };
  });
  variants.push({ name: p.name, plans });
}

// Ícones que ainda não estão no disco (o importador baixa e roda de novo). Alguns não existem nem no CDN do Maxroll
// (ex.: 1893504006, "Rune Rewards"): a página desenha o nó sem ícone, como o planner.
const missing = [...icons].filter(id => !fs.existsSync(path.join(__dirname, '..', ICON_DIR, id + '.webp')));
const result = {
  source: {
    guide: args.guide || '', lang: LANG, profileId: raw.id || '', profileName: raw.name || '', profileDate: raw.date || '',
    season: raw.season || planner.season || '', gameDataVersion: D.version || '', generated: new Date().toISOString().slice(0, 10),
    game: 'https://assets-ng.maxroll.gg/d4-tools/game/data.min.json'
  },
  trees, variants, missingIcons: missing.map(id => ICON_DIR + '/' + id + '.webp')
};
if (args.out) { fs.mkdirSync(path.dirname(args.out), { recursive: true }); fs.writeFileSync(args.out, JSON.stringify(result)); }
else process.stdout.write(JSON.stringify(result));
console.error('warplans', LANG, '-', trees.length, 'árvores,', variants.map(v => v.name + ' ' + v.plans.reduce((s, x) => s + x.points, 0) + 'pts').join(', ') +
  (missing.length ? '\n  Ícones ausentes em ' + ICON_DIR + ': ' + missing.join(' ') : ''));
