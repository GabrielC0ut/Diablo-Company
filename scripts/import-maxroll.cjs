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
for (const d of [CACHE, ICON_DIR, 'assets/portraits', 'data/translations', 'data/generated/skilltree', 'data/generated/paragon', 'data/generated/warplans', 'assets/warplans', 'data/generated/mercenary', 'assets/mercenary', 'data/generated/mechanic', 'assets/mechanic']) fs.mkdirSync(d, { recursive: true });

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
const RARITY = { en: { common: 'Common', magic: 'Magic', rare: 'Rare', legendary: 'Legendary', unique: 'Unique', set: 'Set', mythic: 'Mythic Unique' },
  pt: { common: 'Comum', magic: 'Mágico', rare: 'Raro', legendary: 'Lendário', unique: 'Único', set: 'de Conjunto', mythic: 'Único Mítico' } };
// Raridade do item no planner: o campo "mythic" marca únicos elevados a Mítico; magicType 4 já é Mítico (selo, tocha…).
const rarityOf = (it, def) => {
  if (it.mythic || def.magicType === 4 || def.forcedQuality >= 5) return 'mythic';
  // Selo lendário genérico: o jogo mostra Mágico/Raro conforme o número de afixos.
  if (def.type === 'HoradricSeal' && def.magicType === 1) { const n = (it.explicits || []).length; if (n <= 1) return 'magic'; if (n === 2) return 'rare'; }
  return ['common', 'legendary', 'unique', 'set'][def.magicType] || 'legendary';
};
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
  entry = { ...entry };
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
  // Parâmetros de categoria (paramType 33) são o hash djb33 do nome da tag em minúsculas.
  const tagByHash = {}; for (const k of Object.keys(D.skillTags || {})) { let h = 0; for (const c of k.toLowerCase()) h = (h * 33 + c.charCodeAt(0)) >>> 0; tagByHash[h] = k; }
  const skillKeyById = {}; for (const [k, s] of Object.entries(D.skills)) if (s?.id) skillKeyById[s.id] = k;
  // Nome automático: "Whirlwind Barbarian Endgame" → "Whirlwind"; em PT usa o nome oficial da habilidade se houver ("Redemoinho").
  const ascii = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const nameEn = entry.nameEn || planner.name.replace(new RegExp('\\b(' + planner.class + '|Sorc|Barb|Necro|Endgame|Leveling|Starter|Build|Guide)\\b', 'gi'), '').replace(/\s+/g, ' ').trim() || planner.name;
  const skillKey = Object.keys(T.en.skills).find(k => clean(T.en.skills[k]?.name) === nameEn && k.startsWith(planner.class));
  const namePt = entry.name || (skillKey && clean(T.pt.skills[skillKey]?.name)) || nameEn;
  const heroPt = entry.hero || clean(T.pt.classes?.[classIdx]?.nameMale) || planner.class;
  entry = { ...entry, name: namePt, nameEn, hero: heroPt };
  const buildId = entry.id || ascii(heroPt + ' ' + namePt);

  // fundo da árvore de habilidades da classe (bg-<classe>.webp do planner, faixa central de 2560 px)
  const bg = 'assets/skilltree/bg-' + planner.class.toLowerCase() + '.webp';
  if (!fs.existsSync(bg)) {
    try {
      const css = await get(CDN + '/static/css/embed.css');
      const m = new RegExp('bg-' + planner.class.toLowerCase() + '\\.[0-9a-f]+\\.webp').exec(css);
      if (m) {
        const tmp = path.join(CACHE, m[0]); fs.writeFileSync(tmp, await get(CDN + '/static/media/' + m[0], 'buffer'));
        execFileSync(process.platform === 'win32' ? 'python' : 'python3', ['-c', "import sys;from PIL import Image;im=Image.open(sys.argv[1]);W,H=im.size;im=im.crop(((W-2560)//2,0,(W+2560)//2,H)) if W>2560 else im;im.resize((2560,5120)).save(sys.argv[2],'WEBP',quality=80)", tmp, bg]);
      }
    } catch { console.warn('Fundo da árvore não baixado para', planner.class); }
  }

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
    if (txt.desc) {
      // Affix_Value_N está na posição do atributo com esse nome (os valores podem vir repetidos por atributo).
      const vals = [...(a.values || [])], attrs = def.attributes || [];
      attrs.forEach((at, k) => { const m = /^Affix_Value_(\d)$/.exec(D.attributes[at.id]?.name || ''); if (m && a.values?.[k] !== undefined) vals[+m[1] - 1] = a.values[k]; });
      text = gameText(txt.desc, vals, L);
    }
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
        else if (pt === 33) p = clean(X.skillTags?.[tagByHash[at.param >>> 0]]?.name || '');
        return gameText(desc.replace(/\{value1\}/g, p).replace(/\{value2\}/g, '{value}'), [v], L);
      }
      return gameText(desc, [v], L);
    }).filter(Boolean).join(', ');
    if (!text) return null;
    const line = { text, kind: kind || (/\{c_set\}/.test(txt.desc || '') ? 'horadric' : txt.desc ? 'aspect' : '') };
    if (a.greater && kind !== 'tempered') line.greater = true;
    return line;
  }
  // Palavra rúnica: runa de condição + runa de efeito. A oferenda gerada/consumida escala o valor {s1}:
  // efeito × max(1, cond/efeito); condição × max(1, efeito/cond). Ex.: MoniGar (100/25) → Gar 2 × 4 = 8%.
  function runeword(runes, sock, L) {
    const X = T[L], info = s => ({ s, d: D.items[s]?.rune || {}, t: X.items[s] || {} });
    const cond = runes.map(info).find(r => /Condition/.test(D.items[r.s]?.type)), eff = runes.map(info).find(r => /Effect/.test(D.items[r.s]?.type));
    const ratio = cond && eff && eff.d.value ? cond.d.value / eff.d.value : 1;
    const s1 = r => { let v = (r.d.dynamicValue || 0) * (r === eff ? Math.max(1, ratio) : Math.max(1, 1 / ratio)); if (r.d.maxValue) v = Math.min(v, r.d.maxValue); return +v.toFixed(1); };
    const text = r => gameText(String(r.t.rune?.desc || '').replace(/\{\/c\]/g, '{/c}').replace(/\{s1\}/g, s1(r)), [], L);
    const lines = [cond, eff].filter(Boolean).map((r, k) => ({ text: text(r), tone: k ? 'rare' : 'legendary' }));
    if (eff?.t.rune?.overflow) lines.push({ text: '(' + (L === 'pt' ? 'Excedente' : 'Overflow') + ': ' + clean(eff.t.rune.overflow) + ')', tone: 'muted' });
    return { runes: runes.map(s => sock[s]), name: runes.map(s => clean(X.items[s]?.name)).join(''),
      cost: cond && eff ? '(' + cond.d.value + '/' + eff.d.value + ')' : '', title: [clean(cond?.t.rune?.prefix), clean(eff?.t.rune?.suffix)].filter(Boolean).join(' '), lines };
  }
  // Espaços de amuleto do selo: base do item + afixos "+1 espaço".
  function sealSlots(it, def) {
    let n = (def.attributes || []).find(x => D.attributes[x.id]?.name === 'Talisman_Charm_Slot_Count_Base')?.value || 0;
    if (!n) return 0;
    for (const a of it.explicits || []) for (const at of D.affixes[affixById[a.nid]]?.attributes || []) if (/Talisman_Charm_Slot_Count(?!_Base)/.test(D.attributes[at.id]?.name || '')) n += a.values?.[0] ?? at.value ?? 1;
    return n;
  }
  // Bônus do conjunto (amuletos de conjunto).
  function setInfo(def, L) {
    const set = def.set && D.itemSets[def.set]; if (!set) return null;
    const X = T[L];
    return { name: clean(X.itemSets?.[def.set]?.name || def.set), bonuses: set.bonuses.map(b => ({ req: b.required, text: gameText(X.affixes[b.affix]?.desc || '', [], L) })).filter(b => b.text) };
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
    // Engastes como aparecem no ícone do item (gema/runa encaixada ou espaço vazio).
    const socketIcons = [];
    for (const s of it.sockets || []) socketIcons.push(s ? await icon(D.items[s]?.socketedImage || D.items[s]?.image) : '');
    const i18n = {};
    for (const L of ['en', 'pt']) {
      const X = T[L], txt = X.items[it.id] || {}, typeName = clean(X.itemTypes[def.type]?.name || def.type || '');
      // Linha de tipo como no jogo: [Ancestral] [Horádrico] Raridade Tipo.
      const anc = it.upgrade > 0 || (def.type === 'HoradricSeal' && rarity !== 'magic' && rarity !== 'rare' && it.power >= 800);
      // Em português as palavras concordam com o tipo do item ("Botas Lendárias", "Espada Única Mítica").
      const gq = genderOf(X.itemTypes[def.type]?.name), Q = X.uiStrings?.itemQuality || {};
      const qw = k => clean(pickGender(Q[k] || '', gq));
      const rword = L === 'pt' && Q.Legendary ? { common: qw('Normal'), magic: qw('Magic'), rare: qw('Rare'), legendary: qw('Legendary'), unique: qw('Unique'), set: qw('Set'), mythic: qw('Unique') + ' ' + qw('Mythic') }[rarity] : RARITY[L][rarity];
      const tags = L === 'pt' ? [it.horadric ? (Q['Ullo Sar'] ? qw('Ullo Sar') : 'Horádrico') : '', anc ? qw('Ancestral') || 'Ancestral' : ''] : [anc ? 'Ancestral' : '', it.horadric ? 'Horadric' : ''];
      const rlabel = [L === 'pt' ? '' : tags.filter(Boolean).join(' '), rword, L === 'pt' ? tags.filter(Boolean).join(' ') : ''].filter(Boolean).join(' ');
      // Aspectos dão nome ao item como prefixo ("Battle-Mad …") ou sufixo ("… of Anger Management").
      const g = genderOf(txt.name);
      const prefix = clean(pickGender(X.affixes[aspectKeys[0]]?.prefix, g));
      const suffix = prefix ? '' : clean(pickGender(X.affixes[aspectKeys[0]]?.suffix, g));
      const aspectLabel = (prefix || suffix || '').replace(/^(of (the )?|d[aeo]s? )/i, '');
      // Nome do aspecto como no Códice: "Aspect of Heavenly Strength" / "Crushing Aspect"; "Aspecto da Força do Paraíso" / "Aspecto Esmagador".
      const aPre = clean(pickGender(X.affixes[aspectKeys[0]]?.prefix, 'ms')), aSuf = clean(pickGender(X.affixes[aspectKeys[0]]?.suffix, 'ms'));
      const aspectName = !aspectKeys.length ? '' : L === 'pt' ? 'Aspecto ' + (aSuf || aPre) : (aSuf ? 'Aspect ' + aSuf : aPre + ' Aspect');
      const affixes = [];
      // Implícitos do item base (ex.: Indestrutível).
      for (const k of def.implicits || []) { const nid = D.affixes[k]?.id; const l = nid && affixLine({ nid, values: [] }, 'implicit', L); if (l) affixes.push(l); }
      // O jogo mostra só os 4 primeiros afixos comuns (2 nos amuletos de talismã); o perfil guarda antigos no fim.
      let regular = 0; const maxRegular = /Charm/.test(def.type) && def.magicType === 3 ? 2 : 4;
      for (const a of it.explicits || []) {
        const k = affixById[a.nid], isPower = !!T.en.affixes[k]?.desc, cube = /^X2_Transfiguration/.test(k || '');
        if (!isPower && !cube && ++regular > maxRegular) continue;
        const l = affixLine(a, cube ? 'cube' : '', L); if (l) affixes.push(l);
      }
      const charmSlots = sealSlots(it, def);
      if (charmSlots) affixes.unshift({ text: L === 'pt' ? 'Libera {' + charmSlots + '} espaços de amuleto' : 'Unlocks {' + charmSlots + '} Charm Slots', kind: 'implicit' });
      for (const a of it.tempered || []) { const l = affixLine(a, 'tempered', L); if (l) affixes.push(l); }
      if (it.horadric) { const l = affixLine(it.horadric, 'horadric', L); if (l) affixes.push(l); }
      for (const a of it.aspects || []) { const l = affixLine(a, 'aspect', L); if (l) affixes.push(l); }
      const sockets = [];
      const runes = (it.sockets || []).filter(s => s && /^Rune_/.test(s));
      if (runes.length) sockets.push(runeword(runes, sock, L));
      for (const g of (it.sockets || []).filter(s => s && !/^Rune_/.test(s))) sockets.push({ runes: [sock[g]], name: clean(X.items[g]?.name || g), title: '', lines: [] });
      const base = clean(txt.name);
      // Selos: o lendário usa o nome aleatório do planner; mágico/raro é nomeado pelos afixos (prefixo + base + sufixo).
      let sealName = '';
      if (def.type === 'HoradricSeal' && rarity !== 'mythic') {
        if (rarity === 'legendary') sealName = it.name || '';
        else { const ks = (it.explicits || []).map(a => affixById[a.nid]); const pre = clean(pickGender(ks.map(k => X.affixes[k]?.prefix).find(Boolean), genderOf(txt.name))), suf = clean(pickGender(ks.map(k => X.affixes[k]?.suffix).find(Boolean), genderOf(txt.name)));
          sealName = (L === 'pt' ? [base, pre, suf] : [pre, base, suf]).filter(Boolean).join(' '); }
      }
      i18n[L] = {
        slot: wslot ? wslot[L === 'pt' ? 0 : 1] : (L === 'pt' ? slotPt : slotEn),
        base: L === 'pt' ? [typeName, rword].join(' ') : [rword, typeName].join(' '),
        name: unique ? base : sealName || (aspectLabel || base),
        // Cartão como no Maxroll: nome do único, ou o nome curto do aspecto ("Heavenly Strength", "Battle-Mad").
        title: unique ? base : sealName || aspectLabel || base, aspectName,
        tip: { name: unique ? base : sealName || (L === 'pt' ? [base, prefix, suffix] : [prefix, base, suffix]).filter(Boolean).join(' '),
          type: L === 'pt' ? typeName + ' ' + rlabel : rlabel + ' ' + typeName, power: it.power ? WORD[L].power(it.power) : '',
          affixes, sockets, set: setInfo(def, L), flavor: clean(txt.flavor) }
      };
    }
    return { id, side, rarity, group: slotNo >= 20 ? 'Talismãs' : 'Equipamentos', image, sockets: socketIcons, origin: '', source: '', ...i18n.pt, i18n };
  }
  async function rune(s, slotNo) {
    const i18n = {};
    for (const L of ['en', 'pt']) {
      const X = T[L], name = clean(X.items[s]?.name || s);
      i18n[L] = { slot: WORD[L].rune, base: WORD[L].rune, name, origin: WORD[L].socketed(SLOTS[slotNo]?.[L === 'pt' ? 2 : 3] || slotNo),
        tip: { name, type: clean(X.itemTypes[D.items[s]?.type]?.name || WORD[L].rune), power: '', affixes: [{ text: gameText(String(X.items[s]?.rune?.desc || '').replace(/\{\/c\]/g, '{/c}').replace(/\{s1\}/g, D.items[s]?.rune?.dynamicValue ?? '#'), [], L), kind: 'aspect' }], sockets: [] } };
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
    // O selo define quantos espaços de amuleto estão liberados (21…20+N).
    const seal = data.items[p.items?.[20]];
    const slotsOpen = seal ? sealSlots(seal, D.items[seal.id] || {}) || 6 : 6;
    for (const slotNo of ORDER) {
      if (slotNo > 20 + slotsOpen) continue;
      const it = data.items[p.items?.[slotNo]]; if (it) items.push(await item(slotNo, it));
    }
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
  // mercenários (contratado + árvore, reforço + gatilho), por idioma; mesma lógica de ícones dos planos de guerra
  const mercenary = () => { for (const L of ['en', 'pt']) execFileSync(process.execPath, ['scripts/extract-mercenary.cjs', '--profile', prof, '--data', path.join(CACHE, 'data.min.json'),
    '--text', path.join(CACHE, L === 'pt' ? 'data.ptbr.json' : 'data.enus.json'), '--lang', L, '--out', 'data/generated/mercenary/' + buildId + '.' + L + '.json',
    '--guide', url, '--profiles', variants.map(v => v.name).join(',')], { stdio: ['ignore', 'ignore', 'ignore'] }); };
  mercenary();
  // mecânica da classe (perícias/arsenal do Bárbaro, fragmentos de alma do Bruxo…), por idioma
  const mechanic = () => { for (const L of ['en', 'pt']) execFileSync(process.execPath, ['scripts/extract-mechanic.cjs', '--profile', prof, '--data', path.join(CACHE, 'data.min.json'),
    '--text', path.join(CACHE, L === 'pt' ? 'data.ptbr.json' : 'data.enus.json'), '--lang', L, '--out', 'data/generated/mechanic/' + buildId + '.' + L + '.json',
    '--guide', url, '--profiles', variants.map(v => v.name).join(',')], { stdio: ['ignore', 'ignore', 'ignore'] }); };
  mechanic();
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
  const mc = JSON.parse(fs.readFileSync('data/generated/mercenary/' + buildId + '.en.json'));
  let mcNew = 0;
  for (const f of mc.missingIcons || []) {
    try { fs.writeFileSync(f, await get(CDN + '/images/webp/' + path.basename(f), 'buffer')); mcNew++; } catch { console.warn('Ícone de mercenário indisponível', f); }
  }
  if (mcNew) mercenary();
  let mhNew = 0;
  for (const f of JSON.parse(fs.readFileSync('data/generated/mechanic/' + buildId + '.en.json')).missingIcons || []) {
    try { fs.writeFileSync(f, await get(CDN + '/images/webp/' + path.basename(f), 'buffer')); mhNew++; } catch { console.warn('Ícone da mecânica indisponível', f); }
  }
  if (mhNew) mechanic();
  console.log('✓', build.name, '(' + planner.class + ') →', variants.map(v => v.name + ' ' + v.items.length).join(', '));
  return { id: buildId, url, name: entry.name, nameEn: entry.nameEn, hero: entry.hero, portrait: entry.portrait };
}

(async () => {
  const D = await cached('data.min.json', CDN + '/game/data.min.json');
  const T = { en: await cached('data.enus.json', CDN + '/game/data.enus.json'), pt: await cached('data.ptbr.json', CDN + '/game/data.ptbr.json') };
  const registry = readJson(REGISTRY, []);
  // Várias de uma vez: links como argumentos e/ou --file arquivo.txt (um link por linha).
  const urls = [...args.filter(a => a.startsWith('http')), ...(opt('file') ? fs.readFileSync(opt('file'), 'utf8').split(/\s+/).filter(u => u.startsWith('http')) : [])];
  let list = registry;
  if (urls.length) list = urls.map(url => {
    const entry = { ...(registry.find(r => r.url === url) || {}), url };
    if (urls.length === 1) for (const k of ['id', 'name', 'nameEn', 'hero', 'portrait']) if (opt(k)) entry[k] = opt(k);
    return entry;
  });
  if (!list.length) { console.error('Nenhuma build: informe a URL do guia do Maxroll.'); process.exit(1); }
  const ok = [], failed = [];
  for (const entry of list) {
    let saved;
    try { saved = await importBuild(entry, D, T); ok.push(saved.name || saved.id); }
    catch (e) { failed.push(entry.url + ' → ' + e.message); console.warn('✗', entry.url, e.message); continue; }
    const k = registry.findIndex(r => r.id === saved.id || r.url === saved.url);
    const clean = Object.fromEntries(Object.entries(saved).filter(([, v]) => v));
    if (k >= 0) registry[k] = clean; else registry.push(clean);
  }
  fs.writeFileSync(REGISTRY, JSON.stringify(registry, null, 2) + '\n');
  // Onde conseguir (chefes, aspectos): usa o cache data/sources.json e busca só o que for novo.
  try { execFileSync(process.execPath, ['scripts/import-sources.cjs'], { stdio: 'inherit' }); } catch { console.warn('Origens não atualizadas.'); }
  if (newIcons.length) {
    try { execFileSync(process.platform === 'win32' ? 'python' : 'python3', ['scripts/trim-icons.py', ...newIcons], { stdio: 'ignore' }); }
    catch { console.warn('Python/Pillow ausente: ícones novos não foram recortados.'); }
  }
  const pend = Object.keys(readJson(PENDING, {})).length;
  if (pend) console.log('Notas sem tradução PT:', pend, '→', PENDING);
  console.log('\nImportadas:', ok.length, ok.join(', '));
  if (failed.length) { console.log('Falharam:', failed.length); failed.forEach(f => console.log('  ' + f)); process.exitCode = 1; }
  // Gera os arquivos do app e valida.
  try { execFileSync(process.execPath, ['scripts/catalog.cjs'], { stdio: 'inherit' }); } catch { process.exitCode = 1; }
})().catch(e => { console.error(e.message); process.exit(1); });
