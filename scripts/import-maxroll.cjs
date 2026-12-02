#!/usr/bin/env node
// Importa builds do Maxroll (D4) para o catálogo, em inglês e português.
//
//   npm run import                      → reimporta todas as builds de data/builds.json
//   npm run import -- <url> [--id x] [--name "Nome"] [--hero "Classe"] [--portrait assets/...]
//                                       → importa/atualiza uma build e a registra em data/builds.json
//
// Lê o perfil do planner embutido na página (window.__remixContext → plannerProfile), cruza com os
// dados do jogo do Maxroll (data.min.json, data.enus.json, data.ptbr.json), baixa ícones e retrato,
// gera data/seasons/<id>.json e os dados de árvore/Paragon/planos de guerra em data/generated/.
// As notas do guia (texto do autor) usam a memória de tradução data/translations/pt.json; o que
// faltar é listado em data/translations/pendente-pt.json.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { gameText, clean, skillBody, lexical, pickGender, genderOf } = require('./lib/gametext.cjs');

const ROOT = path.join(__dirname, '..');
process.chdir(ROOT);
const CACHE = '.cache/maxroll', ICON_DIR = 'assets/maxroll', CDN = 'https://assets-ng.maxroll.gg/d4-tools';
const REGISTRY = 'data/builds.json', TM = 'data/translations/pt.json', PENDING = 'data/translations/pendente-pt.json';
for (const d of [CACHE, ICON_DIR, 'assets/portraits', 'data/translations', 'data/generated/skilltree', 'data/generated/paragon', 'data/generated/warplans', 'assets/warplans']) fs.mkdirSync(d, { recursive: true });

const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : def; };

async function get(u, type = 'text') {
  const r = await fetch(u, { headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) SanctuaryCompanion-importer' } });
  if (!r.ok) throw new Error(r.status + ' ' + u);
  return type === 'buffer' ? Buffer.from(await r.arrayBuffer()) : r.text();
}
async function cached(name, u, maxAgeH = 12) {
  const f = path.join(CACHE, name);
  if (fs.existsSync(f) && Date.now() - fs.statSync(f).mtimeMs < maxAgeH * 3600e3) return JSON.parse(fs.readFileSync(f, 'utf8'));
  const t = await get(u + '?' + Math.floor(Date.now() / 36e5)); fs.writeFileSync(f, t); return JSON.parse(t);
}
const newIcons = [];
async function icon(id) {
  if (!id) return '';
  const rel = ICON_DIR + '/' + id + '.webp';
  if (!fs.existsSync(rel)) {
    try { fs.writeFileSync(rel, await get(CDN + '/images/webp/' + id + '.webp', 'buffer')); newIcons.push(rel); }
    catch (e) { console.warn('Ícone indisponível', id, e.message); return ''; }
  }
  return rel;
}
const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };

// ---- vocabulário ---------------------------------------------------------
const SLOTS = {
  4: ['helm', 'left', 'Elmo', 'Helm'], 5: ['chest', 'left', 'Peitoral', 'Chest'], 13: ['gloves', 'left', 'Luvas', 'Gloves'],
  14: ['pants', 'left', 'Calças', 'Pants'], 15: ['boots', 'left', 'Botas', 'Boots'], 8: ['weapon-2h-a', 'left', 'Arma de duas mãos', 'Two-Handed Weapon'],
  6: ['weapon-main', 'left', 'Arma principal', 'Main Hand'],
  18: ['amulet', 'right', 'Amuleto', 'Amulet'], 16: ['ring1', 'right', 'Anel 1', 'Ring 1'], 17: ['ring2', 'right', 'Anel 2', 'Ring 2'],
  9: ['weapon-2h-b', 'right', 'Arma de duas mãos II', 'Two-Handed Weapon II'], 11: ['weapon-1h-a', 'right', 'Arma de uma mão', 'One-Handed Weapon'],
  12: ['weapon-1h-b', 'right', 'Arma de uma mão II', 'One-Handed Weapon II'], 7: ['offhand', 'right', 'Mão secundária', 'Off-Hand'], 10: ['offhand2', 'right', 'Mão secundária', 'Off-Hand'],
  20: ['seal', '', 'Selo', 'Seal'], 21: ['charm1', '', 'Berloque 1', 'Charm 1'], 22: ['charm2', '', 'Berloque 2', 'Charm 2'], 23: ['charm3', '', 'Berloque 3', 'Charm 3'],
  24: ['charm4', '', 'Berloque 4', 'Charm 4'], 25: ['charm5', '', 'Berloque 5', 'Charm 5'], 26: ['charm6', '', 'Berloque 6', 'Charm 6']
};
const ORDER = [4, 5, 13, 14, 15, 8, 6, 18, 16, 17, 9, 11, 12, 7, 10, 20, 21, 22, 23, 24, 25, 26];
const RARITY = { en: { common: 'Common', rare: 'Rare', legendary: 'Legendary', unique: 'Unique', set: 'Set', mythic: 'Mythic Unique' },
  pt: { common: 'Comum', rare: 'Raro', legendary: 'Lendário', unique: 'Único', set: 'de Conjunto', mythic: 'Único Mítico' } };
// Raridade do item no planner: o campo "mythic" marca únicos elevados a Mítico; magicType 4 já é Mítico (selo, tocha…).
const rarityOf = (it, def) => it.mythic || def.magicType === 4 ? 'mythic' : ['common', 'legendary', 'unique', 'set'][def.magicType] || 'legendary';
const TWO_HANDED = /2H|Polearm|Staff|Bow|Crossbow|Glaive|Quarterstaff/;
// Nome do espaço da arma pelo tipo do item (o mesmo número de espaço muda de classe para classe).
function weaponSlot(slotNo, type) {
  if (![6, 7, 10].includes(+slotNo)) return null;
  if (TWO_HANDED.test(type)) return ['Arma de duas mãos', 'Two-Handed Weapon'];
  if (/Shield|Focus|Totem/.test(type)) return ['Mão secundária', 'Off-Hand'];
  return +slotNo === 6 ? ['Arma principal', 'Main Hand'] : ['Arma de uma mão', 'One-Handed Weapon'];
}
const RESOURCE = { en: ['Mana', 'Fury', 'Energy', 'Essence', 'Spirit', 'Faith', 'Wrath'], pt: ['Mana', 'Fúria', 'Energia', 'Essência', 'Espírito', 'Fé', 'Ira'] };
const DAMAGE = { en: ['Physical', 'Fire', 'Lightning', 'Cold', 'Poison', 'Shadow', 'Holy'], pt: ['Física', 'Fogo', 'Raio', 'Frio', 'Veneno', 'Sombra', 'Sagrado'] };
const WORD = {
  en: { power: n => n + ' Item Power', rune: 'Rune', skill: 'Skill', bar: 'Skill Bar', socketed: s => 'Socketed in: ' + s },
  pt: { power: n => n + ' de Poder do Item', rune: 'Runa', skill: 'Habilidade', bar: 'Barra de habilidades', socketed: s => 'Engastada em: ' + s }
};

async function importBuild(entry, D, T) {
  const url = entry.url;
  const html = await get(url);
  const i = html.indexOf('window.__remixContext =');
  if (i < 0) throw new Error('Perfil do planner não encontrado na página: ' + url);
  const ctx = new Function('return ' + html.slice(i + 23, html.indexOf(';</script>', i)))();
  const planner = (ctx.state.loaderData['branch-posts']?.post?.gutenbergBlock || []).map(b => b.plannerProfile).find(Boolean);
  if (!planner) throw new Error('Bloco plannerProfile ausente: ' + url);
  const data = planner.data;
  const affixById = {}; for (const [k, v] of Object.entries(D.affixes)) affixById[v.id] = k;
  const classIdx = Object.entries(D.classes).find(([, c]) => c.name === planner.class)?.[0] ?? 0;
  const skillKeyById = {}; for (const [k, s] of Object.entries(D.skills)) if (s?.id) skillKeyById[s.id] = k;
  const buildId = entry.id || planner.name.toLowerCase().replace(/[^\w]+/g, '-');

  // retrato: o informado, ou a arte da classe usada pelo planner do Maxroll
  let portrait = entry.portrait;
  if (!portrait) {
    const css = await get(CDN + '/static/css/embed.css');
    const m = new RegExp(planner.class.toLowerCase() + '-v2\\.[0-9a-f]+\\.webp').exec(css);
    portrait = 'assets/portraits/' + planner.class.toLowerCase() + '.webp';
    if (m && !fs.existsSync(portrait)) fs.writeFileSync(portrait, await get(CDN + '/static/media/' + m[0], 'buffer'));
  }

  function affixLine(a, kind, L) {
    const X = T[L], key = affixById[a.nid]; if (!key) return null;
    const def = D.affixes[key], txt = X.affixes[key] || {};
    let text;
    if (txt.desc) text = gameText(txt.desc, a.values || [], L);
    else text = (def.attributes || []).map((at, k) => {
      const name = D.attributes[at.id]?.name;
      const desc = X.attributeDescriptions[name] || X.attributeDescriptions[name + '#'];
      if (!desc) return null;
      const v = (a.values || [])[k] ?? a.values?.[0] ?? 0;
      if (/\{value2\}/.test(desc)) {
        const pt = D.attributes[at.id]?.paramType;
        let p = '';
        if (pt === 7) p = RESOURCE[L][at.param] || '';
        else if (pt === 5) p = clean(X.skills[skillKeyById[at.param]]?.name || '');
        else if (pt === 0) p = DAMAGE[L][at.param] || '';
        else if (pt === 33) p = (key.split('Category_')[1] || '').replace(/([a-z])([A-Z])/g, '$1 $2');
        return gameText(desc.replace(/\{value1\}/g, p).replace(/\{value2\}/g, '{value}'), [v], L);
      }
      return gameText(desc, [v], L);
    }).filter(Boolean).join(', ');
    if (!text) return null;
    const line = { text, kind: kind || (txt.desc ? 'aspect' : '') };
    if (a.greater) line.greater = true;
    return line;
  }
  async function item(slotNo, it) {
    const def = D.items[it.id] || {};
    const [id, side, slotPt, slotEn] = SLOTS[slotNo] || ['slot' + slotNo, '', 'Slot ' + slotNo, 'Slot ' + slotNo];
    const rarity = rarityOf(it, def), unique = ['unique', 'mythic', 'set'].includes(rarity);
    const wslot = weaponSlot(slotNo, def.type);
    const aspectKeys = (it.aspects || []).map(a => affixById[a.nid]).filter(Boolean);
    const image = await icon(def.images?.[classIdx]?.male || def.image);
    const sock = {};
    for (const s of it.sockets || []) if (s) sock[s] = await icon(D.items[s]?.image);
    const i18n = {};
    for (const L of ['en', 'pt']) {
      const X = T[L], txt = X.items[it.id] || {}, typeName = clean(X.itemTypes[def.type]?.name || def.type || '');
      const rlabel = RARITY[L][rarity];
      // Aspectos dão nome ao item como prefixo ("Battle-Mad …") ou sufixo ("… of Anger Management").
      const g = genderOf(txt.name);
      const prefix = clean(pickGender(aspectKeys.map(k => X.affixes[k]?.prefix).find(Boolean), g));
      const suffix = clean(pickGender(aspectKeys.map(k => X.affixes[k]?.suffix).find(Boolean), g));
      const aspectLabel = (prefix || suffix || '').replace(/^(of (the )?|d[aeo]s? )/i, '');
      const affixes = [];
      for (const a of it.explicits || []) { const l = affixLine(a, '', L); if (l) affixes.push(l); }
      for (const a of it.tempered || []) { const l = affixLine(a, 'tempered', L); if (l) affixes.push(l); }
      if (it.horadric) { const l = affixLine(it.horadric, 'horadric', L); if (l) affixes.push(l); }
      for (const a of it.aspects || []) { const l = affixLine(a, 'aspect', L); if (l) affixes.push(l); }
      const sockets = [];
      const runes = (it.sockets || []).filter(s => s && /^Rune_/.test(s));
      if (runes.length) sockets.push({
        runes: runes.map(s => sock[s]), name: runes.map(s => clean(X.items[s]?.name)).join(''), title: '',
        lines: runes.map((s, k) => ({ text: clean(X.items[s]?.name) + ': ' + gameText(X.items[s]?.rune?.desc || '', [], L), tone: k ? 'rare' : 'legendary' }))
      });
      for (const g of (it.sockets || []).filter(s => s && !/^Rune_/.test(s))) sockets.push({ runes: [sock[g]], name: clean(X.items[g]?.name || g), title: '', lines: [] });
      const base = clean(txt.name);
      i18n[L] = {
        slot: wslot ? wslot[L === 'pt' ? 0 : 1] : (L === 'pt' ? slotPt : slotEn),
        base: L === 'pt' ? [typeName, rlabel].join(' ') : [rlabel, typeName].join(' '),
        name: unique ? base : (aspectLabel || base),
        tip: { name: unique ? base : (L === 'pt' ? [base, prefix, suffix] : [prefix, base, suffix]).filter(Boolean).join(' '),
          type: L === 'pt' ? typeName + ' ' + rlabel : rlabel + ' ' + typeName, power: it.power ? WORD[L].power(it.power) : '',
          affixes, sockets, flavor: clean(txt.flavor) }
      };
    }
    return { id, side, rarity, group: slotNo >= 20 ? 'Talismãs' : 'Equipamentos', image, origin: '', source: '', ...i18n.pt, i18n };
  }
  async function rune(s, slotNo) {
    const i18n = {};
    for (const L of ['en', 'pt']) {
      const X = T[L], name = clean(X.items[s]?.name || s);
      i18n[L] = { slot: WORD[L].rune, base: WORD[L].rune, name, origin: WORD[L].socketed(SLOTS[slotNo]?.[L === 'pt' ? 2 : 3] || slotNo),
        tip: { name, type: clean(X.itemTypes[D.items[s]?.type]?.name || WORD[L].rune), power: '', affixes: [{ text: gameText(X.items[s]?.rune?.desc || '', [], L), kind: 'aspect' }], sockets: [] } };
    }
    return { id: 'rune-' + s, side: '', rarity: ['common', 'magic', 'rare', 'legendary'][D.items[s]?.rune?.rarity] || 'rare', group: 'Runas', image: await icon(D.items[s]?.image), source: url, ...i18n.pt, i18n };
  }
  async function skill(id) {
    const i18n = {};
    for (const L of ['en', 'pt']) {
      const X = T[L], name = clean(X.skills[id]?.name || id);
      i18n[L] = { slot: WORD[L].skill, base: WORD[L].bar, name,
        tip: { name, type: WORD[L].skill, power: '', affixes: gameText(skillBody(X.skills[id]?.desc), [], L).split('\n').filter(l => l.trim()).map(text => ({ text, kind: 'skill' })), sockets: [] } };
    }
    return { id: 'skill-' + id, side: '', group: 'Habilidades', image: await icon(D.skills[id]?.icons?.[0]), origin: '', source: '', ...i18n.pt, i18n };
  }

  // notas do autor: inglês original + memória de tradução
  const tm = readJson(TM, {}), pending = readJson(PENDING, {});
  const tr = blocks => blocks.map(b => { if (!tm[b.text]) pending[b.text] = ''; return { ...b, text: tm[b.text] || b.text }; });
  const variants = [];
  for (const p of data.profiles) {
    if (p.hidden) continue;
    const items = [];
    for (const slotNo of ORDER) { const it = data.items[p.items?.[slotNo]]; if (it) items.push(await item(slotNo, it)); }
    const seen = new Set();
    for (const slotNo of ORDER) {
      const it = data.items[p.items?.[slotNo]]; if (!it) continue;
      for (const s of it.sockets || []) if (s && /^Rune_/.test(s) && !seen.has(s)) { seen.add(s); items.push(await rune(s, slotNo)); }
    }
    for (const s of p.skillBar || []) if (s) items.push(await skill(s));
    const notes = {};
    for (const [k, v] of Object.entries(p.widgetNotes || {})) notes[k] = lexical(v);
    const faqs = (p.faqs || []).map(f => ({ title: f.title, body: lexical(f.text) }));
    const merc = p.mercenary ? { hired: clean(T.en.mercenaries?.[p.mercenary.id]?.name || p.mercenary.id), reinforcement: clean(T.en.mercenaries?.[p.mercenary.support]?.name || p.mercenary.support) } : null;
    variants.push({
      id: (p.name || 'variante').toLowerCase().normalize('NFD').replace(/[^\w]+/g, '-').replace(/^-|-$/g, ''),
      name: p.name, level: p.level, items, notes, faqs, mercenary: merc,
      i18n: { pt: {
        notes: Object.fromEntries(Object.entries(notes).map(([k, v]) => [k, tr(v)])),
        faqs: faqs.map(f => ({ title: tm[f.title] || (pending[f.title] ??= '', f.title), body: tr(f.body) }))
      } }
    });
  }
  const intro = lexical(data.globalNotes?.intro);
  const changelog = (data.noteLists?.changelog || []).map(c => ({ date: c.title, body: lexical(c.text) }));
  const build = {
    id: buildId, name: entry.name || planner.name, hero: entry.hero || planner.class, heroClass: planner.class, portrait,
    guide: url, source: { profile: planner.id, updated: planner.date, season: planner.season, importedAt: new Date().toISOString() },
    intro, changelog, variants,
    i18n: { en: { name: entry.nameEn || planner.name, hero: planner.class }, pt: { intro: tr(intro), changelog: changelog.map(c => ({ date: c.date, body: tr(c.body) })) } }
  };
  fs.writeFileSync('data/seasons/' + buildId + '.json', JSON.stringify({ season: 'maxroll-' + buildId, builds: [build] }, null, 2) + '\n');
  for (const k of Object.keys(pending)) if (tm[k]) delete pending[k];
  fs.writeFileSync(PENDING, JSON.stringify(pending, null, 2) + '\n');

  // árvore e Paragon, por idioma
  const prof = path.join(CACHE, 'profile-' + buildId + '.json');
  fs.writeFileSync(prof, JSON.stringify(planner));
  const snap = 'docs/reference/skilltree-snapshot.' + buildId + '.json';
  for (const L of ['en', 'pt']) {
    const text = path.join(CACHE, L === 'pt' ? 'data.ptbr.json' : 'data.enus.json');
    execFileSync(process.execPath, ['scripts/extract-skilltree.cjs', prof, path.join(CACHE, 'data.min.json'), text,
      L === 'en' && fs.existsSync(snap) ? snap : '-', '--out', 'data/generated/skilltree/' + buildId + '.' + L + '.json', '--lang', L, '--guide', url], { stdio: ['ignore', 'ignore', 'inherit'] });
    execFileSync(process.execPath, ['scripts/extract-paragon.cjs', '--profile', prof, '--data', path.join(CACHE, 'data.min.json'), '--enus', text,
      '--out', 'data/generated/paragon/' + buildId + '.' + L + '.json', '--guide', url, '--profiles', variants.map(v => v.name).join(',')], { stdio: ['ignore', 'ignore', 'inherit'] });
  }
  // planos de guerra, por idioma (rodado de novo depois de baixar ícones novos, para a lista missingIcons ficar certa)
  const warPlans = () => { for (const L of ['en', 'pt']) execFileSync(process.execPath, ['scripts/extract-warplans.cjs', '--profile', prof, '--data', path.join(CACHE, 'data.min.json'),
    '--text', path.join(CACHE, L === 'pt' ? 'data.ptbr.json' : 'data.enus.json'), '--lang', L, '--out', 'data/generated/warplans/' + buildId + '.' + L + '.json',
    '--guide', url, '--profiles', variants.map(v => v.name).join(',')], { stdio: ['ignore', 'ignore', 'ignore'] }); };
  warPlans();
  // ícones da árvore que ainda não existem em assets/skills
  const st = JSON.parse(fs.readFileSync('data/generated/skilltree/' + buildId + '.en.json'));
  const pg = JSON.parse(fs.readFileSync('data/generated/paragon/' + buildId + '.en.json'));
  const files = [...st.nodes.flatMap(n => [n.icon, n.frame]), ...Object.values(st.variants).flatMap(v => v.bar.map(b => b.icon)),
    ...Object.values(pg.glyphs || {}).map(g => g.iconId && 'assets/nodes/' + g.iconId + '.webp')];
  for (const f of new Set(files)) {
    if (f && !fs.existsSync(f)) {
      try { fs.writeFileSync(f, await get(CDN + '/images/webp/' + path.basename(f), 'buffer')); } catch { console.warn('Ícone da árvore indisponível', f); }
    }
  }
  const wp = JSON.parse(fs.readFileSync('data/generated/warplans/' + buildId + '.en.json'));
  let wpNew = 0;
  for (const f of wp.missingIcons || []) {
    try { fs.writeFileSync(f, await get(CDN + '/images/webp/' + path.basename(f), 'buffer')); wpNew++; } catch { console.warn('Ícone dos planos de guerra indisponível', f); }
  }
  if (wpNew) warPlans();
  console.log('✓', build.name, '(' + planner.class + ') →', variants.map(v => v.name + ' ' + v.items.length).join(', '));
  return { id: buildId, url, name: entry.name, nameEn: entry.nameEn, hero: entry.hero, portrait: entry.portrait };
}

(async () => {
  const D = await cached('data.min.json', CDN + '/game/data.min.json');
  const T = { en: await cached('data.enus.json', CDN + '/game/data.enus.json'), pt: await cached('data.ptbr.json', CDN + '/game/data.ptbr.json') };
  const registry = readJson(REGISTRY, []);
  const url = args.find(a => a.startsWith('http'));
  let list = registry;
  if (url) {
    const entry = { ...(registry.find(r => r.url === url || r.id === opt('id')) || {}), url };
    for (const k of ['id', 'name', 'nameEn', 'hero', 'portrait']) if (opt(k)) entry[k] = opt(k);
    list = [entry];
  }
  if (!list.length) { console.error('Nenhuma build: informe a URL do guia do Maxroll.'); process.exit(1); }
  for (const entry of list) {
    const saved = await importBuild(entry, D, T);
    const k = registry.findIndex(r => r.id === saved.id || r.url === saved.url);
    const clean = Object.fromEntries(Object.entries(saved).filter(([, v]) => v));
    if (k >= 0) registry[k] = clean; else registry.push(clean);
  }
  fs.writeFileSync(REGISTRY, JSON.stringify(registry, null, 2) + '\n');
  if (newIcons.length) {
    try { execFileSync(process.platform === 'win32' ? 'python' : 'python3', ['scripts/trim-icons.py', ...newIcons], { stdio: 'ignore' }); }
    catch { console.warn('Python/Pillow ausente: ícones novos não foram recortados.'); }
  }
  const pend = Object.keys(readJson(PENDING, {})).length;
  if (pend) console.log('Notas sem tradução PT:', pend, '→', PENDING);
})().catch(e => { console.error(e.message); process.exit(1); });
