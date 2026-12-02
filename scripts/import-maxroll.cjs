#!/usr/bin/env node
// Importa uma build do Maxroll (D4) para data/seasons/<arquivo>.json.
// Uso: node scripts/import-maxroll.cjs <url-do-guia> [--id barbaro-redemoinho] [--name Redemoinho]
//        [--hero Bárbaro] [--portrait assets/barbarian.webp] [--out data/seasons/<id>.json] [--html arquivo.html]
// Lê o perfil do planner embutido na página (window.__remixContext), cruza com os dados do jogo
// do Maxroll e baixa os ícones necessários para assets/maxroll/.
const fs = require('node:fs');
const path = require('node:path');

const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : def; };
const url = args.find(a => a.startsWith('http'));
if (!url && !opt('html')) { console.error('Informe a URL do guia do Maxroll.'); process.exit(1); }

const CACHE = '.cache/maxroll';
const ICON_DIR = 'assets/maxroll';
const CDN = 'https://assets-ng.maxroll.gg/d4-tools';
fs.mkdirSync(CACHE, { recursive: true });
fs.mkdirSync(ICON_DIR, { recursive: true });

async function get(u, type = 'text') {
  const r = await fetch(u, { headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) SanctuaryCompanion-importer' } });
  if (!r.ok) throw new Error(r.status + ' ' + u);
  return type === 'buffer' ? Buffer.from(await r.arrayBuffer()) : r.text();
}
async function cached(name, u, maxAgeH = 12) {
  const f = path.join(CACHE, name);
  if (fs.existsSync(f) && Date.now() - fs.statSync(f).mtimeMs < maxAgeH * 3600e3) return JSON.parse(fs.readFileSync(f, 'utf8'));
  const t = await get(u); fs.writeFileSync(f, t); return JSON.parse(t);
}
async function icon(id) {
  if (!id) return '';
  const rel = ICON_DIR + '/' + id + '.webp';
  if (!fs.existsSync(rel)) {
    try { fs.writeFileSync(rel, await get(CDN + '/images/webp/' + id + '.webp', 'buffer')); }
    catch (e) { console.warn('Ícone indisponível', id, e.message); return ''; }
  }
  return rel;
}

// ---- texto do jogo -------------------------------------------------------
function num(v, flags) {
  const dec = /(\d)/.exec(flags)?.[1];
  let s = dec !== undefined ? Number(v).toFixed(+dec) : (Math.abs(v) >= 100 || Number.isInteger(v) ? Math.round(v) : +Number(v).toFixed(1)).toString();
  s = Number(s).toLocaleString('en-US', { maximumFractionDigits: dec !== undefined ? +dec : 1, minimumFractionDigits: dec !== undefined ? +dec : 0 });
  return s + (flags.includes('%') ? '%' : '');
}
function evalExpr(expr, vals) {
  // suporta {value}, {value2}, Affix_Value_N, Affix_Flat_Value_N e multiplicações/divisões simples
  let e = expr.replace(/\{value(\d?)\}/g, (_, n) => 'v[' + (n ? +n - 1 : 0) + ']')
    .replace(/Affix_(?:Flat_)?Value_(\d)/g, (_, n) => 'v[' + (+n - 1) + ']');
  const names = [];  // outros atributos: usa os valores na ordem em que aparecem
  e = e.replace(/\b(?!v\b)[A-Za-z_][A-Za-z_0-9]*\b(?!\s*\()/g, m => { let k = names.indexOf(m); if (k < 0) { names.push(m); k = names.length - 1; } return 'v[' + k + ']'; });
  if (!/^[\sv\[\]\d.+\-*/()]+$/.test(e)) return null;
  try { const r = Function('v', 'return ' + e)(vals); return Number.isFinite(r) ? r : null; } catch { return null; }
}
function gameText(tpl, vals = []) {
  if (!tpl) return '';
  let s = tpl.replace(/\r/g, '').replace(/\{if:[^}]*\}((?:(?!\{if:)[\s\S])*?)\{else\}([\s\S]*?)\{\/if\}/g, '$2').replace(/\{if:[^}]*\}([\s\S]*?)\{\/if\}(\{if:[^}]*\}[\s\S]*?\{\/if\})*/g, '$1').replace(/\{if:[^}]*\}|\{\/if\}/g, '');
  s = s.replace(/\[([^\[\]|]+)\|([^|\]]*)\|[^\]]*\]/g, (m, expr, flags) => {
    const r = evalExpr(expr, vals); return r === null ? '#' : (flags.includes('~') && r > 0 ? '+' : '') + num(r, flags);
  });
  s = s.replace(/\{value\d?\}/g, () => num(vals[0] ?? 0, ''));
  s = s.replace(/\|\d?([^:;|]+):([^;]+);/g, (_, a, b) => b);              // plurais
  s = s.replace(/\{c_number\}([^{]*)\{\/c\}/g, '{$1}')                    // valores em destaque
    .replace(/\{c_important\}([^{]*)\{\/c\}/g, '__$1__')
    .replace(/\{\/?c[^}]*\}/g, '').replace(/\{[a-z_]+:[^}]*\}/gi, '').replace(/\{u\}|\{\/u\}/g, '');
  return s.replace(/\\([\[\]])/g, '$1').replace(/\n{2,}/g, '\n').trim();
}
function lexical(node) {
  // Converte as notas (editor Lexical) em blocos simples: {h|p|li, text}
  const out = [];
  const inline = n => n.text !== undefined ? n.text : (n.children || []).map(inline).join('');
  (function walk(n) {
    if (!n) return;
    if (n.type === 'heading') return out.push({ t: 'h', text: inline(n) });
    if (n.type === 'paragraph') { const t = inline(n).trim(); if (t) out.push({ t: 'p', text: t }); return; }
    if (n.type === 'listitem') { const t = (n.children || []).filter(c => c.type !== 'list').map(inline).join('').trim(); if (t) out.push({ t: 'li', text: t }); (n.children || []).filter(c => c.type === 'list').forEach(walk); return; }
    (n.children || []).forEach(walk);
  })(node?.root || node);
  return out;
}

// ---- slots ---------------------------------------------------------------
const SLOTS = {
  4: ['helm', 'Elmo', 'left'], 5: ['chest', 'Peitoral', 'left'], 13: ['gloves', 'Luvas', 'left'],
  14: ['pants', 'Calças', 'left'], 15: ['boots', 'Botas', 'left'], 8: ['weapon-2h-a', 'Arma de duas mãos', 'left'],
  18: ['amulet', 'Amuleto', 'right'], 16: ['ring1', 'Anel 1', 'right'], 17: ['ring2', 'Anel 2', 'right'],
  9: ['weapon-2h-b', 'Arma de duas mãos II', 'right'], 11: ['weapon-1h-a', 'Arma de uma mão', 'right'], 12: ['weapon-1h-b', 'Arma de uma mão II', 'right'],
  6: ['weapon-main', 'Arma principal', 'left'], 7: ['offhand', 'Mão secundária', 'right'], 10: ['offhand2', 'Mão secundária', 'right'],
  20: ['seal', 'Selo', ''], 21: ['charm1', 'Berloque 1', ''], 22: ['charm2', 'Berloque 2', ''], 23: ['charm3', 'Berloque 3', ''],
  24: ['charm4', 'Berloque 4', ''], 25: ['charm5', 'Berloque 5', ''], 26: ['charm6', 'Berloque 6', '']
};
const ORDER = [4, 5, 13, 14, 15, 8, 6, 18, 16, 17, 9, 11, 12, 7, 10, 20, 21, 22, 23, 24, 25, 26];
const RARITY = ['Common', 'Legendary', 'Unique', 'Set', 'Mythic'];
const RARITY_PT = { Common: '', Legendary: 'Lendário', Unique: 'Único', Mythic: 'Mítico', Set: 'de Conjunto' };
const TYPE_PT = { Helm: 'Elmo', ChestArmor: 'Peitoral', Gloves: 'Luvas', Legs: 'Calças', Pants: 'Calças', Boots: 'Botas', Amulet: 'Amuleto', Ring: 'Anel',
  Sword: 'Espada', Sword2H: 'Espada de Duas Mãos', Mace: 'Maça', Mace2H: 'Maça de Duas Mãos', Axe: 'Machado', Axe2H: 'Machado de Duas Mãos',
  Polearm: 'Arma de Haste', Dagger: 'Adaga', Wand: 'Varinha', Staff: 'Cajado', Bow: 'Arco', Crossbow2H: 'Besta', Shield: 'Escudo', Focus: 'Foco', Totem: 'Totem',
  Scythe: 'Foice', Scythe2H: 'Foice de Duas Mãos', Glaive: 'Glaive', Quarterstaff: 'Bordão', Flail: 'Mangual', Charm: 'Berloque', HoradricSeal: 'Selo Horádrico', Seal: 'Selo' };
const RESOURCE = ['Mana', 'Fury', 'Energy', 'Essence', 'Spirit', 'Faith'];
const DAMAGE = ['Physical', 'Fire', 'Lightning', 'Cold', 'Poison', 'Shadow', 'Holy'];

(async () => {
  const html = opt('html') ? fs.readFileSync(opt('html'), 'utf8') : await get(url);
  const i = html.indexOf('window.__remixContext =');
  if (i < 0) throw new Error('Perfil do planner não encontrado na página.');
  const ctx = new Function('return ' + html.slice(i + 23, html.indexOf(';</script>', i)))();
  const blocks = ctx.state.loaderData['branch-posts']?.post?.gutenbergBlock || [];
  const planner = blocks.map(b => b.plannerProfile).find(Boolean);
  if (!planner) throw new Error('Bloco plannerProfile ausente.');
  const D = await cached('data.min.json', CDN + '/game/data.min.json?' + Math.floor(Date.now() / 36e5));
  const E = await cached('data.enus.json', CDN + '/game/data.enus.json?' + Math.floor(Date.now() / 36e5));
  const affixById = {}; for (const [k, v] of Object.entries(D.affixes)) affixById[v.id] = k;
  const classIdx = Object.entries(D.classes).find(([, c]) => (c.name || '') === planner.class)?.[0]
    ?? { Sorcerer: 0, Druid: 1, Barbarian: 2, Rogue: 3, Necromancer: 4, Spiritborn: 5, Paladin: 6 }[planner.class] ?? 0;
  const data = planner.data;

  function affixLine(a, kind) {
    const key = affixById[a.nid]; if (!key) return null;
    const def = D.affixes[key], en = E.affixes[key] || {};
    let text;
    if (en.desc) text = gameText(en.desc, a.values || []);
    else text = (def.attributes || []).map((at, k) => {
      const name = D.attributes[at.id]?.name;
      const desc = E.attributeDescriptions[name] || E.attributeDescriptions[name + '#'];
      if (!desc) return null;
      const v = (a.values || [])[k] ?? a.values?.[0] ?? 0;
      let p = '';  // nome do parâmetro (habilidade, recurso…) em {value1}
      if (/\{value2\}/.test(desc)) {
        const pt = D.attributes[at.id]?.paramType;
        if (pt === 7) p = RESOURCE[at.param] || '';
        else if (pt === 5) p = E.skills[Object.entries(D.skills).find(([, s]) => s.id === at.param)?.[0]]?.name || '';
        else if (pt === 0) p = DAMAGE[at.param] || '';
        else if (pt === 33) p = (key.split('Category_')[1] || '').replace(/([a-z])([A-Z])/g, '$1 $2');
        return gameText(desc.replace(/\{value1\}/g, p).replace(/\{value2\}/g, '{value}'), [v]);
      }
      return gameText(desc, [v]);
    }).filter(Boolean).join(', ');
    if (!text) return null;
    const line = { text, kind: kind || (en.desc ? 'aspect' : '') };
    if (a.greater) line.greater = true;
    return line;
  }
  async function item(slotNo, it) {
    const def = D.items[it.id] || {}, en = E.items[it.id] || {};
    const [id, slot, side] = SLOTS[slotNo] || ['slot' + slotNo, 'Slot ' + slotNo, ''];
    const rarity = RARITY[def.magicType] || 'Legendary';
    const typeName = E.itemTypes[def.type]?.name || def.type || '';
    const typePt = TYPE_PT[def.type] || (/Charm/.test(def.type) ? 'Berloque' : /Seal/.test(def.type) ? 'Selo' : typeName);
    const aspectKey = it.aspects?.[0] && affixById[it.aspects[0].nid];
    const aspectEn = aspectKey ? E.affixes[aspectKey] || {} : {};
    const unique = def.magicType >= 2 && !/Talisman_Charm_Set/.test(it.id);
    const name = unique ? en.name : [en.name, aspectEn.suffix || it.name].filter(Boolean).join(' ');
    const img = def.images?.[classIdx]?.male || def.image;
    const affixes = [];
    for (const a of it.explicits || []) { const l = affixLine(a, ''); if (l) affixes.push(l); }
    for (const a of it.tempered || []) { const l = affixLine(a, 'tempered'); if (l) affixes.push(l); }
    if (it.horadric) { const l = affixLine(it.horadric, 'horadric'); if (l) affixes.push(l); }
    for (const a of it.aspects || []) { const l = affixLine(a, 'aspect'); if (l) affixes.push(l); }
    const sockets = [];
    const runes = (it.sockets || []).filter(s => s && /^Rune_/.test(s));
    if (runes.length) {
      const r = runes.map(s => ({ s, en: E.items[s] || {}, def: D.items[s] || {} }));
      sockets.push({
        runes: await Promise.all(r.map(x => icon(x.def.image))), name: r.map(x => x.en.name).join(''), title: '',
        lines: r.map((x, k) => ({ text: (x.en.name || '') + ': ' + gameText(x.en.rune?.desc || ''), tone: k ? 'rare' : 'legendary' }))
      });
    }
    for (const g of (it.sockets || []).filter(s => s && !/^Rune_/.test(s))) {
      sockets.push({ runes: [await icon(D.items[g]?.image)], name: E.items[g]?.name || g, title: '', lines: [] });
    }
    const group = slotNo >= 20 ? 'Talismãs' : 'Equipamentos';
    return {
      id, slot, side, group,
      base: [typePt, RARITY_PT[rarity]].filter(Boolean).join(' '),
      name: unique ? en.name : (aspectEn.suffix ? aspectEn.suffix.replace(/^of (the )?/i, '') : (it.name || en.name || '')),
      image: await icon(img), origin: '', source: '',
      tip: { name, type: rarity + ' ' + typeName, power: it.power ? it.power + ' Item Power' : '', affixes, sockets, flavor: en.flavor || '' }
    };
  }
  async function skill(id) {
    const def = D.skills[id] || {}, en = E.skills[id] || {};
    return { id: 'skill-' + id, slot: 'Habilidade', base: 'Barra de habilidades', name: en.name || id, group: 'Habilidades', side: '',
      image: await icon(def.icons?.[0]), origin: '', source: '',
      tip: { name: en.name || id, type: 'Skill', power: '', affixes: gameText(en.desc || '').split('\n').filter(l => l.trim() && !/^(Fury Cost|Cooldown|Lucky Hit|Charges|Generate)/.test(l)).map(text => ({ text, kind: 'skill' })), sockets: [] } };
  }

  const variants = [];
  for (const p of data.profiles) {
    if (p.hidden) continue;
    const items = [];
    for (const slotNo of ORDER) {
      const idx = p.items?.[slotNo]; if (idx === undefined) continue;
      const it = data.items[idx]; if (!it) continue;
      items.push(await item(slotNo, it));
    }
    // runas presentes nos engastes (para a faixa de runas da visão geral)
    const seen = new Set();
    for (const slotNo of ORDER) {
      const it = data.items[p.items?.[slotNo]]; if (!it) continue;
      for (const s of it.sockets || []) if (s && /^Rune_/.test(s) && !seen.has(s)) {
        seen.add(s);
        items.push({ id: 'rune-' + s, slot: 'Runa', base: 'Runa', name: E.items[s]?.name || s, group: 'Runas', side: '',
          image: await icon(D.items[s]?.image), origin: 'Engastada em: ' + (SLOTS[slotNo]?.[1] || slotNo), source: url || '',
          tip: { name: E.items[s]?.name || s, type: (D.items[s]?.type || '').replace(/Rune$/, ' Rune'), power: '', affixes: [{ text: gameText(E.items[s]?.rune?.desc || ''), kind: 'aspect' }], sockets: [] } });
      }
    }
    for (const s of p.skillBar || []) if (s) items.push(await skill(s));
    const notes = {};
    for (const [k, v] of Object.entries(p.widgetNotes || {})) notes[k] = lexical(v);
    variants.push({
      id: (p.name || 'variante').toLowerCase().normalize('NFD').replace(/[^\w]+/g, '-').replace(/^-|-$/g, ''),
      name: p.name, level: p.level, items, notes,
      faqs: (p.faqs || []).map(f => ({ title: f.title, body: lexical(f.text) })),
      mercenary: p.mercenary ? { hired: E.mercenaries?.[p.mercenary.id]?.name || p.mercenary.id, reinforcement: E.mercenaries?.[p.mercenary.support]?.name || p.mercenary.support } : null,
      planner: { skillTree: p.skillTree, skillBar: p.skillBar, paragon: p.paragon, expertise: p.expertise, technique: p.technique }
    });
  }
  const buildId = opt('id', planner.name.toLowerCase().replace(/[^\w]+/g, '-'));
  const season = {
    season: 'maxroll-' + buildId,
    builds: [{
      id: buildId, name: opt('name', planner.name), hero: opt('hero', planner.class), portrait: opt('portrait', 'assets/barbarian.webp'),
      guide: url || '', source: { profile: planner.id, updated: planner.date, season: planner.season, importedAt: new Date().toISOString() },
      intro: lexical(data.globalNotes?.intro),
      changelog: (data.noteLists?.changelog || []).map(c => ({ date: c.title, body: lexical(c.text) })),
      variants
    }]
  };
  const out = opt('out', 'data/seasons/' + buildId + '.json');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(season, null, 2) + '\n');
  try { require('node:child_process').execFileSync(process.platform === 'win32' ? 'python' : 'python3', ['scripts/trim-icons.py', ICON_DIR], { stdio: 'ignore' }); } catch { console.warn('Python/Pillow ausente: ícones não foram recortados.'); }
  // Árvore de habilidades e Paragon: gera src/skilltree-data.js e src/paragon-data.js a partir do mesmo perfil.
  const profFile = path.join(CACHE, 'profile-' + buildId + '.json');
  fs.writeFileSync(profFile, JSON.stringify(planner));
  const run = (script, a) => { try { require('node:child_process').execFileSync(process.execPath, [script, ...a], { stdio: 'inherit' }); } catch { console.warn('Falha ao gerar dados de', script); } };
  run('scripts/extract-skilltree.cjs', [profFile, path.join(CACHE, 'data.min.json'), path.join(CACHE, 'data.enus.json')]);
  run('scripts/extract-paragon.cjs', ['--profile', profFile, '--data', path.join(CACHE, 'data.min.json'), '--enus', path.join(CACHE, 'data.enus.json'), '--guide', url || '']);
  console.log('Build salva em', out, '·', variants.map(v => v.name + ' (' + v.items.length + ')').join(', '));
})().catch(e => { console.error(e.message); process.exit(1); });
