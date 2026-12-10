#!/usr/bin/env node
// Mercenários de uma build (contratado com a árvore de habilidades, reforço com habilidade e gatilho), a partir do
// perfil do planner Maxroll e dos dados do jogo.
//
//   node scripts/extract-mercenary.cjs --profile <perfil.json> --data <data.min.json> --text <data.enus.json|data.ptbr.json> \
//     [--lang en|pt] [--out data/generated/mercenary/<id>.<lang>.json] [--guide <url do guia>] [--profiles Starter,Endgame]
//
// Fontes (iguais às do planner):
// - perfil: `profiles[].mercenary` = { id (contratado), tree (ids dos nós escolhidos), support (reforço),
//   supportSkills [habilidade do reforço, gatilho] }.
// - data.min.json: `mercenaries[classe]` (habilidades e árvore), `skillTrees.Mercenary_*` (nós, posições, conexões com
//   cantos, `rootSkill`), `skillTreeRewards` (poder de cada nó, type 0 = habilidade, 2 = passiva) e `skills` (ícones,
//   recarga, primaryTag).
// - texto: `mercenaries[classe].name`, `skills[poder]` (nome/descrição) e `skillTags[primaryTag]` (subtítulo do tooltip).
// - Gatilhos do reforço: não estão nos dados do jogo. O planner (assets-ng.maxroll.gg/d4-tools/static/js, objeto
//   `mercenaryTriggers`) traz só inglês; o texto pt abaixo é a tradução do app. Quando o gatilho é uma habilidade do
//   jogador, o planner escreve "Cast when the player casts <nome da habilidade>".
// - Retratos: o planner usa um sprite 4 × 1 (embed.css, .mercenary_MercenaryButton__icon) com a ordem
//   CursedChild, ShieldBearer, BountyHunter, BerserkerCrone; copiado em assets/mercenary/portraits.webp.
// Posições: mesmo mapeamento do planner que extract-warplans.cjs com escala 0,8 (conferido no embed: nó 483 em
// x 1250 → left 1407,4; nó 481 em y 600 → top 2675,4; raiz em 1277,5 / 2311,9).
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
const ICON_DIR = 'assets/mercenary';

const MAP = { ax: 0.12996254748526154 * 0.8, bx: 1277.4591767877052, ay: 0.24374372791973134 * 0.8, by: 2558.4217569635553 };
const px = p => [Math.round((MAP.ax * p.x + MAP.bx) * 10) / 10, Math.round((MAP.ay * p.y + MAP.by) * 10) / 10];
const PORTRAIT = { MercenaryClass_CursedChild: 0, MercenaryClass_ShieldBearer: 1, MercenaryClass_BountyHunter: 2, MercenaryClass_BerserkerCrone: 3 };
const TRIGGERS = {
  trigger_skill: { icon: 3062347201, en: ['Skill Cast', 'Cast when the player casts any skill in combat.'], pt: ['Uso de habilidade', 'Usada quando o jogador usa qualquer habilidade em combate.'] },
  trigger_injured: { icon: 3015758820, en: ['Injured', 'Cast when the player becomes __Injured__.'], pt: ['Ferido', 'Usada quando o jogador fica __Ferido__.'] },
  trigger_cc: { icon: 3760871682, en: ['Control Impaired', 'Cast when the player is hit with a Control Impairing Effect.'], pt: ['Controle prejudicado', 'Usada quando o jogador é atingido por um efeito de controle.'] }
};
const icons = new Set();
const icon = id => { if (!id) return ''; icons.add(String(id)); return ICON_DIR + '/' + id + '.webp'; };

// Nome, subtítulo, linha de recarga (valor base dos dados; o planner mostra o valor já com a redução de recarga da build) e texto.
function skill(power) {
  const t = T.skills[power] || {}, s = D.skills[power] || {};
  const lines = String(t.desc || '').replace(/\r/g, '').replace(/\[\{cooldown time\}\|[^\]]*\]/g, s.cooldown !== undefined ? '{c_number}' + s.cooldown + '{/c}' : '#').split('\n');
  const label = lines.filter(l => /\{c_label\}/.test(l)).map(l => gameText(l, [], LANG)).filter(l => !/#/.test(l));
  const desc = gameText(lines.filter(l => !/\{c_label\}/.test(l)).join('\n'), [], LANG).replace(/ +([.,])/g, '$1');
  const out = { key: power, name: clean(t.name) || power, icon: icon(s.icons && s.icons[0]), desc };
  const tag = clean((T.skillTags[s.primaryTag] || {}).name);
  if (tag) out.tag = tag;
  if (label.length) out.label = label;
  return out;
}

const mercs = {};
function merc(key) {
  if (mercs[key]) return mercs[key];
  const m = D.mercenaries[key];
  if (!m) throw new Error('Mercenário desconhecido: ' + key);
  const tree = D.skillTrees[m.tree];
  const nodes = tree.nodes.map((n, i) => {
    const [x, y] = px(n.pos), out = { i, id: n.id, x, y };
    if (n.root === 1) return Object.assign(out, { t: 'root' }, skill(tree.rootSkill));
    if (!n.rewardId) return Object.assign(out, { t: 'joint' });
    const r = D.skillTreeRewards[n.rewardId];
    return Object.assign(out, { t: r.type === 0 ? 'skill' : 'passive', group: n.group }, skill(r.power));
  });
  const links = tree.connections.map(c => [c.node1, c.node2, ...(c.corners || []).map(px)]);
  return mercs[key] = { key, name: clean((T.mercenaries[key] || {}).name) || key, portrait: PORTRAIT[key] ?? -1, tree: m.tree, nodes, links };
}

// Caminho aceso (como o planner): raiz, nós escolhidos e as junções entre eles (pai pela busca em largura a partir da raiz).
function litFor(m, chosen) {
  const adj = m.nodes.map(() => []);
  for (const [a, b] of m.links) { adj[a].push(b); adj[b].push(a); }
  const root = m.nodes.find(n => n.t === 'root').i, parent = m.nodes.map(() => -1), seen = new Set([root]), q = [root];
  while (q.length) { const n = q.shift(); for (const k of adj[n]) if (!seen.has(k)) { seen.add(k); parent[k] = n; q.push(k); } }
  const lit = new Set([root]);
  for (const n of m.nodes) if (chosen.includes(n.id)) {
    lit.add(n.i);
    for (let k = parent[n.i]; k >= 0 && m.nodes[k].t === 'joint'; k = parent[k]) lit.add(k);
  }
  return [...lit].sort((a, b) => a - b);
}

function trigger(id) {
  if (!id) return null;
  const t = TRIGGERS[id];
  if (t) return { key: id, name: t[LANG][0], text: t[LANG][1], icon: icon(t.icon) };
  const s = D.skills[id], name = clean((T.skills[id] || {}).name);
  if (!s || !name) return null;
  return { key: id, name, text: (LANG === 'pt' ? 'Usada quando o jogador usa ' : 'Cast when the player casts ') + name, icon: icon(s.icons && s.icons[0]), playerSkill: true };
}

const wanted = args.profiles ? args.profiles.split(',') : null;
const variants = [];
for (const p of planner.profiles) {
  if (wanted ? !wanted.includes(p.name) : p.hidden) continue;
  const mc = p.mercenary;
  if (!mc || !mc.id) { variants.push({ name: p.name, hired: null }); continue; }
  const m = merc(mc.id), chosen = (mc.tree || []).filter(id => (m?.nodes || []).some(n => n.id === id && n.t !== 'joint' && n.t !== 'root'));
  if (!m?.nodes) { variants.push({ name: p.name, hired: null }); continue; }
  const v = { name: p.name, hired: mc.id, tree: chosen, lit: litFor(m, chosen) };
  if (mc.support) {
    const s = D.mercenaries[mc.support];
    if (!s) throw new Error('Reforço desconhecido: ' + mc.support);
    mercs[mc.support] ??= { key: mc.support, name: clean((T.mercenaries[mc.support] || {}).name) || mc.support, portrait: PORTRAIT[mc.support] ?? -1 };
    const [sk, tr] = mc.supportSkills || [];
    v.support = { key: mc.support, skill: sk && D.skills[sk] ? skill(sk) : null, trigger: trigger(tr) };
  }
  variants.push(v);
}

const missing = [...icons].filter(id => !fs.existsSync(path.join(__dirname, '..', ICON_DIR, id + '.webp')));
const result = {
  source: {
    guide: args.guide || '', lang: LANG, profileId: raw.id || '', profileName: raw.name || '', profileDate: raw.date || '',
    season: raw.season || planner.season || '', gameDataVersion: D.version || '', generated: new Date().toISOString().slice(0, 10),
    game: 'https://assets-ng.maxroll.gg/d4-tools/game/data.min.json'
  },
  mercs, variants, missingIcons: missing.map(id => ICON_DIR + '/' + id + '.webp')
};
if (args.out) { fs.mkdirSync(path.dirname(args.out), { recursive: true }); fs.writeFileSync(args.out, JSON.stringify(result)); }
else process.stdout.write(JSON.stringify(result));
console.error('mercenary', LANG, '-', variants.map(v => v.name + ' ' + (v.hired ? mercs[v.hired].name + ' ' + v.tree.length + ' nós' : '—')).join(', ') +
  (missing.length ? '\n  Ícones ausentes em ' + ICON_DIR + ': ' + missing.join(' ') : ''));
