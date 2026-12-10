// Generates src/skilltree-data.js from the Maxroll planner profile and Maxroll D4 game data.
// Usage: node scripts/extract-skilltree.cjs [profile.json] [data.min.json] [data.enus.json] [snapshot.json]
// Defaults look for the JSON files next to the repository folder (../) and the
// tooltip snapshot captured by scripts/capture-skilltree.cjs in docs/reference.
// Prints the icon ids used so missing ones can be downloaded into assets/skills.
const fs = require('node:fs');
const path = require('node:path');
const repo = path.join(__dirname, '..');
const pos = [], flags = {};
for (let i = 2; i < process.argv.length; i++) { const a = process.argv[i]; if (a.startsWith('--')) flags[a.slice(2)] = process.argv[++i]; else pos.push(a); }
const arg = (i, d) => path.resolve(pos[i] && pos[i] !== '-' ? pos[i] : d);
const { gameText, clean: cleanText, skillBody } = require('./lib/gametext.cjs');
const LANG = flags.lang || 'en';
const profilePath = arg(0, path.join(repo, '..', 'maxroll-planner-profile.json'));
const gamePath = arg(1, path.join(repo, '..', 'data.min.json'));
const textPath = arg(2, path.join(repo, '..', 'data.enus.json'));
const snapPath = arg(3, path.join(repo, 'docs', 'reference', 'maxroll-skilltree-snapshot.json'));

const profileFile = JSON.parse(fs.readFileSync(profilePath, 'utf8'));
const game = JSON.parse(fs.readFileSync(gamePath, 'utf8'));
const text = JSON.parse(fs.readFileSync(textPath, 'utf8'));
const snap = pos[3] !== '-' && fs.existsSync(snapPath) ? JSON.parse(fs.readFileSync(snapPath, 'utf8')) : { ranks: {}, tooltips: {} };
const planner = profileFile.data || profileFile;
const heroClass = profileFile.class || 'Barbarian';
const tree = game.skillTrees[heroClass] || game.skillTrees[heroClass + '_NEW'] || game.skillTrees[Object.keys(game.skillTrees).find(k => k.startsWith(heroClass))];
const rewards = game.skillTreeRewards;

// The planner places nodes with a linear map of the game coordinates
// (verified against the rendered DOM: max error 0.1 px).
const MAP = { ax: 0.12996254748526154, bx: 1277.4591767877052, ay: 0.24374372791973134, by: 2558.4217569635553 };
const px = p => [Math.round((MAP.ax * p.x + MAP.bx) * 10) / 10, Math.round((MAP.ay * p.y + MAP.by) * 10) / 10];

const icons = new Set();
const icon = id => { if (!id) return ''; icons.add(id); return 'assets/skills/' + id + '.webp'; };
const primaryName = tag => (tag || '').replace(/^Skill_Primary_/, '').replace(/_/g, ' ');

// Tooltip HTML from Maxroll, reduced to a whitelist of tags and classes.
function clean(html) {
  if (!html) return '';
  let h = html.replace(/<div class="d4t-top-icon-frame[^"]*">.*?<\/div><\/div>/, '');
  const cut = h.search(/<div class="d4t-separator d4t-right">|<div class="d4t-header">Arsenal Selection/);
  if (cut > 0) h = h.slice(0, cut);
  h = h.replace(/<span class="d4t-sprite-icon".*?<\/span><\/span>/g, '')
    .replace(/<div class="d4t-header">Rank .*?<\/div>/, '')
    .replace(/<div class="d4t-center d4-color-lightgray">\(Item Contribution.*?<\/div>/, '')
    .replace(/<div class="d4t-(title|sub-title)">.*?<\/div>/g, '')
    .replace(/^<div class="d4t-GameTooltip[^"]*">/, '').replace(/00<\/div>$/, '');
  h = h.replace(/<(\/?)([a-z]+)([^>]*)>/g, (m, close, tag, attrs) => {
    if (!['div', 'span', 'ul', 'li', 'p', 'br'].includes(tag)) return '';
    if (close) return '</' + tag + '>';
    const c = /class="([^"]*)"/.exec(attrs);
    const cls = c ? c[1].split(/\s+/).filter(x => /^d4t?-[a-z-]+$/i.test(x)).join(' ') : '';
    return '<' + tag + (cls ? ' class="' + cls + '"' : '') + '>';
  });
  // Balance divs that lost their wrapper.
  const open = (h.match(/<div/g) || []).length, closed = (h.match(/<\/div>/g) || []).length;
  for (let i = closed; i > open; i--) h = h.replace(/<\/div>(?![\s\S]*<\/div>)/, '');
  for (let i = closed; i < open; i++) h += '</div>';
  return h.replace(/\s+/g, ' ').trim();
}

const nodes = tree.nodes.map((n, index) => {
  const [x, y] = px(n.pos);
  const out = { i: index, id: n.id, x, y, lvl: n.requiredLevel || 0 };
  if (n.root === 1) out.t = 'root';
  else if (n.root === 2 || !n.rewardId) out.t = 'joint';
  else {
    const r = rewards[n.rewardId], skill = game.skills[r.power] || {}, words = (text.skills[r.power] || {});
    out.power = r.power;
    if (r.type === 0) {
      out.t = 'skill'; out.name = cleanText(words.name) || r.power; out.max = r.ranks; out.icon = icon(skill.icons?.[0]);
      out.cat = primaryName(skill.primaryTag);
    } else if (r.type === 1) {
      const k = (skill.mods || []).findIndex(m => m.id === r.mod), mod = skill.mods[k] || {};
      out.t = mod.border ? 'mod' : 'minor'; out.name = cleanText(words.mods?.[k]?.name) || n.rewardId; out.sub = cleanText(words.name) || r.power;
      out.icon = icon(mod.icons?.[0]); if (mod.border) out.frame = icon(mod.border); out.max = 1;
    } else {
      out.t = 'minor'; out.name = cleanText(words.name) || r.power; out.max = r.ranks; out.icon = icon(skill.icons?.[0]);
    }
    const tip = snap.tooltips[n.id];
    if (tip) out.tip = clean(tip.html);
    else {
      const desc = r.type === 1 ? (words.mods?.[(skill.mods || []).findIndex(m => m.id === r.mod)]?.desc || '') : skillBody(words.desc);
      const body = gameText(desc, [], LANG).split('\n').filter(Boolean)
        .map(l => '<div class="d4t-desc">' + l.replace(/[<>&]/g, '').replace(/\{([^}]+)\}/g, '<span class="d4-color-number">$1</span>').replace(/__([^_]+)__/g, '<span class="d4-color-important">$1</span>') + '</div>').join('');
      if (body) out.tip = body;
    }
    if (snap.ranks[n.id]) out.ref = snap.ranks[n.id];
  }
  return out;
});

// Root categories: the primary tag of the first skill reached from each root.
const adj = nodes.map(() => []);
const links = tree.connections.map(c => {
  adj[c.node1].push(c.node2); adj[c.node2].push(c.node1);
  return [c.node1, c.node2, ...(c.corners || []).map(px)];
});
const roots = nodes.filter(n => n.t === 'root').sort((a, b) => a.y - b.y);
for (const r of roots) {
  const seen = new Set([r.i]), queue = [r.i];
  while (queue.length) {
    const n = nodes[queue.shift()];
    if (n.t === 'skill') { r.cat = n.cat; break; }
    for (const m of adj[n.i]) if (!seen.has(m) && nodes[m].t !== 'root') { seen.add(m); queue.push(m); }
  }
  const tag = game.skillTags['Skill_Primary_' + (r.cat || '').replace(/ /g, '_')];
  r.icon = icon(tag?.image); r.name = r.cat;
}
const trunk = roots.slice(1).map((r, k) => [roots[k].i, r.i]);

// Parent of every node, walking out from the roots, so joints light up on the way to allocated nodes.
const parent = new Array(nodes.length).fill(-1), seen = new Set(roots.map(r => r.i)), queue = roots.map(r => r.i);
while (queue.length) { const n = queue.shift(); for (const m of adj[n]) if (!seen.has(m)) { seen.add(m); parent[m] = n; queue.push(m); } }

const skillName = id => cleanText(text.skills[id]?.name) || id;
const variants = {};
for (const p of planner.profiles) {
  if (p.hidden) continue;
  const step = p.skillTree.steps[p.skillTree.position || 0];
  const alloc = {};
  for (const id of step.data) alloc[id] = (alloc[id] || 0) + 1;
  const lit = new Set(roots.map(r => r.i));
  for (const n of nodes) if (alloc[n.id]) for (let k = n.i; k >= 0 && !lit.has(k); k = parent[k]) lit.add(k);
  const skillBar = p.skillBar.map(id => ({ id, name: skillName(id), icon: icon(game.skills[id]?.icons?.[0]) }));
  variants[p.name] = { level: p.level, points: step.data.length, alloc, lit: [...lit].sort((a, b) => a - b), bar: skillBar };
}
const prof = profileFile;
const data = {
  source: {
    guide: flags.guide || '', bg: 'assets/skilltree/bg-' + heroClass.toLowerCase() + '.webp', lang: LANG,
    profile: prof.id, name: prof.name, season: prof.season, updated: prof.date,
    game: 'https://assets-ng.maxroll.gg/d4-tools/game/data.min.json', snapshot: snap.capturedAt || '', snapshotVariant: snap.variant || ''
  },
  size: { w: 2560, h: 5120 }, heroClass, nodes, links, trunk, variants
};
const out = '// Generated by scripts/extract-skilltree.cjs. Do not edit by hand.\nconst SKILLTREE=' + JSON.stringify(data) + ';\n';
if (flags.out) fs.writeFileSync(path.resolve(flags.out), JSON.stringify(data));
else fs.writeFileSync(path.join(repo, 'src', 'skilltree-data.js'), out);
const missing = [...icons].filter(id => !fs.existsSync(path.join(repo, 'assets', 'skills', id + '.webp')));
console.log('skilltree-data.js: ' + nodes.length + ' nós, ' + links.length + ' conexões, variantes: ' + Object.keys(variants).join(', '));
if (missing.length) console.log('Ícones ausentes em assets/skills: ' + missing.join(' '));
