#!/usr/bin/env node
// Builds src/paragon-data.js from a Maxroll D4 planner profile plus the game data
// files used by the Maxroll planner (data.min.json + data.enus.json).
//
// Usage:
//   node scripts/extract-paragon.cjs --profile <planner-profile.json> \
//     --data <data.min.json> --enus <data.enus.json> [--out src/paragon-data.js] \
//     [--guide <guide url>] [--profiles Starter,Midgame,Endgame,Push,Speedfarm]
//
// <planner-profile.json> is the `plannerProfile` object found in the guide HTML at
// window.__remixContext.state.loaderData["branch-posts"].post.gutenbergBlock[0].plannerProfile
// (or just its `data` member). See docs/ASSETS.md for the exact download steps.
// Glyph radius is not in the game data files; it is read from --radius (default 5,
// the value the Maxroll embed draws for every variant of the reference build).
const fs = require('node:fs');
const path = require('node:path');

const args = {};
for (let i = 2; i < process.argv.length; i += 2) args[process.argv[i].replace(/^--/, '')] = process.argv[i + 1];
for (const k of ['profile', 'data', 'enus']) if (!args[k]) { console.error('Missing --' + k); process.exit(1); }
const out = args.out || path.join(__dirname, '..', 'src', 'paragon-data.js');
const radius = Number(args.radius || 5);

const read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const rawProfile = read(args.profile);
const profile = rawProfile.data && rawProfile.data.profiles ? rawProfile : { data: rawProfile };
const D = read(args.data), E = read(args.enus);
const wanted = (args.profiles || 'Starter,Midgame,Endgame,Push,Speedfarm').split(',');

const ATTR = D.attributes, FORM = D.attributeFormulas, DESC = E.attributeDescriptions;
const ICONS = D.icons.paragon;
const STAT_NAMES = { Strength: 'Strength', Intelligence: 'Intelligence', Willpower: 'Willpower', Dexterity: 'Dexterity' };

// ---------- text helpers ----------
function fmt(v, spec) {
  // spec examples from the game strings: "", "~", "%", "1%", "1%+", "1%x"
  const m = /^(\d?)(%?)([~+x]?)$/.exec(spec || '');
  if (!m) return String(v);
  const dec = m[1] ? Number(m[1]) : 0;
  let n = m[2] ? v : v;
  let s = (Math.round(n * 10 ** dec + 1e-9) / 10 ** dec).toFixed(dec);
  s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  if (m[2]) s += '%';
  if (m[3] === '~') s = (v >= 0 ? '+' : '') + s;
  if (m[3] === 'x' || m[3] === '+') s += '[' + m[3] + ']'; // multiplicative / additive markers, as in game

  return s;
}
function clean(t) {
  return t.replace(/\{c_lightgray\}\\\[(.)\\\]\{\/c\}/g, '[$1]')
    .replace(/\\\[/g, '[').replace(/\\\]/g, ']')
    .replace(/\{\/?(c_[a-z_]+|c|u|\/u|icon:[^}]*)\}/g, '')
    .replace(/\s+/g, ' ').trim();
}
// Evaluate "[expr|spec|]" chunks. vars: {value, value1, value2, GlyphAffixScalar}
function render(template, vars) {
  return clean(template.replace(/\[([^\[\]|]*)\|([^|]*)\|\]/g, (all, expr, spec) => {
    let e = expr;
    for (const [k, v] of Object.entries(vars)) e = e.split('{' + k + '}').join(String(v));
    if (!/^[\d.+\-*/() ]+$/.test(e)) return '\u0000'; // needs live character data (e.g. PlayerHealthMax)
    // eslint-disable-next-line no-new-func
    try { const r = Function('return (' + e + ')')(); return Number.isFinite(r) ? fmt(r, spec) : '\u0000'; } catch { return '\u0000'; }
  }).replace(/\{(value\d?)\}/g, (a, k) => vars[k] ?? a))
    .replace(/\s*\(?\u0000\)?/g, '');
}
const constFormula = name => {
  const f = FORM[name];
  if (!f || f.length !== 1 || !/^[\d.]+$/.test(f[0].formula)) return null;
  return Number(f[0].formula);
};
const statName = id => { const n = ATTR[String(id)].name.replace(/_(Total|Core)$/, ''); return STAT_NAMES[n] || n; };
const skillNameById = {};
for (const [k, s] of Object.entries(D.skills)) if (s && s.id) skillNameById[s.id] = (E.skills[k] || {}).name || k;

const UI = E.uiStrings;
function paramName(attr, param) {
  if (param == null) return '';
  if (attr.paramType === 7) return (UI.resourceType || {})[param] || '';
  if (attr.paramType === 0) return (UI.damageType || {})[param] || '';
  if (attr.paramType === 5) return skillNameById[param] || '';
  return '';
}
function attrLine(a) {
  const attr = ATTR[String(a.id)], name = attr.name;
  const tpl = DESC[name + '#' + a.param] || DESC[name];
  const value = a.formula ? constFormula(a.formula) : a.value;
  if (!tpl || value == null) return null;
  // Level-scaled values (e.g. Life per 5 Seconds) depend on the character level: keep the label, drop the number.
  if (a.levelScaling) return render(tpl.replace(/[+]?\[[^\]]*\|[^|]*\|\]/g, ''), { value1: paramName(attr, a.param) }) + (args.lang === 'pt' || /ptbr/.test(args.enus) ? ' (valor escala com o nível)' : ' (scales with level)');
  // Maxroll prints "Damage while Berserking" for the "... is Active" strings.
  return render(tpl, { value, value2: value, value1: paramName(attr, a.param) }).replace(/ is Active$/, '');
}

// ---------- nodes ----------
const nodeCache = {};
function nodeInfo(key) {
  if (nodeCache[key]) return nodeCache[key];
  const n = D.paragonNodes[key];
  if (!n) throw new Error('Unknown paragon node ' + key);
  const en = E.paragonNodes[key] || {};
  const kind = n.start ? 'start' : n.gate ? 'gate' : n.socket ? 'socket' : ['normal', 'normal', 'magic', 'rare', 'legendary'][n.rarity];
  const iconId = n.iconMask || n.icon;
  const info = { name: en.name || '', kind, icon: ICONS.indexOf(iconId), iconId };
  const lines = (n.attributes || []).map(attrLine).filter(Boolean);
  if (lines.length) info.stats = lines;
  const core = {};
  for (const a of n.attributes || []) {
    const nm = ATTR[String(a.id)].name;
    if (/_Core$/.test(nm)) core[statName(a.id)] = constFormula(a.formula) ?? a.value;
  }
  if (Object.keys(core).length) info.core = core;
  if (n.thresholds && n.thresholds.length) {
    // The rare-node bonus repeats the listed attribute (Maxroll shows "Another +X ... if requirements met").
    info.bonus = (n.thresholdAttributes || []).map(i => lines[i]).filter(Boolean);
    info.req = n.thresholds.flatMap(t => D.paragonThresholds[t].attributes.map(r => {
      const m = /^(\d+)\+(\d+)\*ParagonBoardEquipIndex$/.exec(String(r.value));
      return m ? { stat: statName(r.id), base: Number(m[1]), per: Number(m[2]) } : { stat: statName(r.id), base: Number(r.value), per: 0 };
    }));
  }
  if (n.power) info.desc = render((E.skills[n.power] || {}).desc || '', {});
  if (n.rarity === 2) info.boostable = 'magic';
  if (n.rarity === 0 && !n.gate && !n.socket && !n.start) info.boostable = 'normal';
  return (nodeCache[key] = info);
}

// ---------- glyphs ----------
function glyphInfo(id, level) {
  const g = D.paragonGlyphs[id];
  if (!g) throw new Error('Unknown glyph ' + id);
  const res = { id, name: (E.paragonGlyphs[id] || {}).name || id, level, radius, iconId: g.icon[2], lines: [], bonus: [], legendary: [], req: [] };
  for (const key of g.affixes) {
    const a = D.paragonGlyphAffixes[key], en = E.paragonGlyphAffixes[key] || {};
    if (a.power) {
      res.bonus.push(render((E.skills[a.power] || {}).desc || '', {}));
      for (const t of a.thresholds || []) for (const r of D.paragonThresholds[t].attributes) res.req.push({ stat: statName(r.id), value: Number(r.value) });
      continue;
    }
    // Scalar = (base + perLevel * (level - 1)) * formula constant * displayFactor.
    // Checked against the Maxroll tooltips at levels 50 and 150 (Wrath 6.9% / 18.1%, Challenger 140.5%).
    const raw = a.base + a.perLevel * (level - 1);
    const f = a.formula ? constFormula(a.formula) : 1;
    const scalar = raw * (f == null ? 1 : f) * (a.displayFactor || 1);
    const text = render(en.desc || '', { GlyphAffixScalar: scalar });
    if (a.affectedRarity) res.boost = { rarity: a.affectedRarity === 1 ? 'normal' : 'magic', pct: scalar / 100 };
    (a.requiredRank >= 2 ? res.legendary : res.lines).push(text);
  }
  return res;
}

// ---------- boards & variants ----------
const W = 21;
const rot = (x, y, r) => [[x, y], [20 - y, x], [20 - x, 20 - y], [y, 20 - x]][((r % 4) + 4) % 4];
const boards = {}, nodes = {}, glyphs = {};
const variants = [];
for (const name of wanted) {
  const p = profile.data.profiles.find(x => x.name === name);
  if (!p) { console.warn('Profile not found:', name); continue; }
  const step = p.paragon.steps[p.paragon.steps.length - 1];
  const vb = step.data.boards.map((b, equipIndex) => {
    if (!boards[b.id]) {
      const layout = D.paragonBoards[b.id];
      if (layout.width !== W) throw new Error('Unexpected board width');
      boards[b.id] = { name: (E.paragonBoards[b.id] || {}).name || b.id, cells: [] };
      layout.nodes.forEach((k, i) => { if (k) { boards[b.id].cells.push([i, k]); nodes[k] ??= nodeInfo(k); } });
    }
    const layout = D.paragonBoards[b.id];
    const allocated = Object.keys(b.nodes).map(Number);
    // start node is always active, like in the planner
    layout.nodes.forEach((k, i) => { if (k && D.paragonNodes[k].start && !allocated.includes(i)) allocated.push(i); });
    allocated.sort((a, c) => a - c);
    let glyph = null;
    if (b.glyph) { const gk = b.glyph + '@' + b.glyphLevel; glyphs[gk] ??= glyphInfo(b.glyph, b.glyphLevel); glyph = gk; }
    // Purchased core stats on this board, with the glyph's normal/magic node bonus applied inside its radius.
    const g = glyph && glyphs[glyph];
    const socket = layout.nodes.findIndex(k => k && D.paragonNodes[k].socket);
    const totals = { Strength: 0, Intelligence: 0, Willpower: 0, Dexterity: 0 };
    for (const i of allocated) {
      const info = nodes[layout.nodes[i]];
      if (!info.core) continue;
      const inRange = socket >= 0 && Math.abs(i % W - socket % W) + Math.abs(Math.floor(i / W) - Math.floor(socket / W)) <= radius;
      const mult = g && g.boost && inRange && info.boostable === g.boost.rarity ? 1 + g.boost.pct : 1;
      for (const [s, v] of Object.entries(info.core)) totals[s] += v * mult;
    }
    for (const s in totals) totals[s] = Math.round(totals[s]);
    return { id: b.id, rotation: b.rotation || 0, x: b.position.x, y: b.position.y, glyph, nodes: allocated, totals };
  });
  const order = (step.data.order || []).map(o => [o.board, o.index]);
  // Planner notes for the Paragon widget (rich text): keep headings and list items as plain lines.
  const notes = [];
  const walk = (node, depth) => {
    if (!node || !node.children) return;
    if (node.type === 'heading' || node.type === 'listitem' || node.type === 'paragraph') {
      const text = node.children.map(c => c.text || (c.children || []).map(x => x.text || '').join('')).join('').trim();
      if (text) notes.push({ type: node.type === 'heading' ? 'h' : node.type === 'listitem' ? 'li' : 'p', text });
      return;
    }
    node.children.forEach(c => walk(c, depth + 1));
  };
  walk(p.widgetNotes && p.widgetNotes.paragon && p.widgetNotes.paragon.root, 0);
  // Spent points: every allocated node except the free start node and the entry gate of each attached board.
  const allocatedTotal = vb.reduce((s, b) => s + b.nodes.length, 0);
  variants.push({ name, boards: vb, order, notes, allocated: allocatedTotal, points: allocatedTotal - 1 - (vb.length - 1) });
}

const result = {
  source: {
    guide: args.guide || 'https://maxroll.gg/d4/build-guides/whirlwind-barbarian-guide',
    profileId: rawProfile.id || '', profileName: rawProfile.name || '', profileDate: rawProfile.date || '',
    season: rawProfile.season || profile.data.season || '', gameDataVersion: D.version,
    generated: new Date().toISOString().slice(0, 10),
  },
  radius, boards, nodes, glyphs, variants,
};
// sanity: rotation helper exported for the page, keep the convention documented in the data
result.rotation = 'cell (x,y) of an unrotated board moves to: r1 (20-y,x), r2 (20-x,20-y), r3 (y,20-x)';
void rot;
if (out.endsWith('.json')) fs.writeFileSync(out, JSON.stringify(result));
else fs.writeFileSync(out, '// Generated by scripts/extract-paragon.cjs. Do not edit by hand.\n// Source: Maxroll D4 planner profile + Maxroll game data (see docs/ASSETS.md).\nconst PARAGON=' + JSON.stringify(result) + ';\n');
console.log('Wrote', out, '-', variants.map(v => v.name + ' ' + v.points + 'pts').join(', '),
  '-', Object.keys(nodes).length, 'node types,', Object.keys(glyphs).length, 'glyph levels');
for (const v of variants) for (const b of v.boards) console.log('  ', v.name, boards[b.id].name, glyphs[b.glyph]?.name, JSON.stringify(b.totals));
