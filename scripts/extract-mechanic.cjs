#!/usr/bin/env node
// Mecânica da classe de uma build, a partir do perfil do planner Maxroll e dos dados do jogo.
//
//   node scripts/extract-mechanic.cjs --profile <perfil.json> --data <data.min.json> --text <data.enus.json|data.ptbr.json> \
//     [--lang en|pt] [--out data/generated/mechanic/<id>.<lang>.json] [--guide <url do guia>] [--profiles Starter,Endgame]
//
// O que o guia Maxroll mostra no bloco lateral do equipamento (conferido em docs/reference/maxroll-mechanic-*.png):
// - Bárbaro, "Weapon Expertise": a perícia de cada arma do arsenal (empunhadura dupla = espaços 11/12, concussão = 8,
//   corte = 9, nessa ordem) e a técnica (`technique`) numa moldura vermelha maior; rank = `expertise[poder]`, 10 quando
//   o planner não guarda nada (`expertise: {}`; o guia mostra 10). `arsenal` liga habilidade → arsenal (ex.: "blunt").
//   Fontes: `classes[].weaponExpertise` (poder + bônus do rank 10), `skills` (ícones), `itemTypes` e `uiStrings.global`
//   (SkillArsenalBinding_*, Arsenal*, TechniqueLabel, ExpertiseDescriptionLabel, TechniqueDescriptionLabel).
// - Bruxo, "Soul Shards": `warlockShard` (um dos 4 fragmentos de alma) e `warlockFragment` (um dos 3 sub-fragmentos dele).
//   Fontes: `classes[].warlockShards` e `uiStrings.global.SummonTooltip_*`. Os textos usam Warlock_Pet_Potency = 0
//   (valores base; o guia soma a Potência que vem do equipamento).
// - Outras classes: `kind: 'none'` (a página mostra que a build não tem escolhas de mecânica no planner).
const fs = require('node:fs');
const path = require('node:path');
const { gameText, clean } = require('./lib/gametext.cjs');

const args = {};
for (let i = 2; i < process.argv.length; i += 2) args[process.argv[i].replace(/^--/, '')] = process.argv[i + 1];
for (const k of ['profile', 'data', 'text']) if (!args[k]) { console.error('Falta --' + k); process.exit(1); }
const LANG = args.lang || (/ptbr/.test(args.text) ? 'pt' : 'en');
const read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const raw = read(args.profile), planner = raw.data && raw.data.profiles ? raw.data : raw;
const D = read(args.data), T = read(args.text), UI = (T.uiStrings || {}).global || {};
const ICON_DIR = 'assets/mechanic';
const icons = new Set();
const icon = id => { if (!id) return ''; icons.add(String(id)); return ICON_DIR + '/' + id + '.webp'; };
const ui = k => clean(UI[k] || '');
const uiText = (k, s1) => gameText(String(UI[k] || '').replace(/\{s1\}/g, s1 || ''), [], LANG);

// Texto do jogo com as variáveis da mecânica resolvidas (rank da perícia, potência dos demônios) e os {if:} avaliados.
// {buffduration:x}: só quando o poder tem um único buff com duração numérica (ex.: sangramento de 5 s da espada de duas mãos).
function text(tpl, vars = {}, power = '') {
  const durs = (((D.skills[power] || {}).buffs) || []).map(b => b.duration).filter(d => typeof d === 'number');
  let s = String(tpl || '').replace(/\r/g, '')
    .replace(/\{buffduration:[^}]*\}/g, m => durs.length === 1 ? String(durs[0]) : m)
    .replace(/\{c_lightgray\}\\\[[x+]\\\]\{\/c\}/g, '')
    .replace(/Weapon_Expertise_Level\(\d+\)/g, String(vars.rank ?? 0))
    .replace(/Warlock_Pet_Potency\(-?\d+\)/g, '0');
  const test = c => { const m = /^\s*(-?[\d.]+)\s*(<=|>=|==|<|>)\s*(-?[\d.]+)\s*$/.exec(c); if (!m) return null; const a = +m[1], b = +m[3];
    return { '<': a < b, '>': a > b, '==': a === b, '<=': a <= b, '>=': a >= b }[m[2]]; };
  for (let k = 0; k < 5; k++) s = s.replace(/\{if:([^}]*)\}((?:(?!\{if:)[\s\S])*?)(?:\{else\}((?:(?!\{if:)[\s\S])*?))?\{\/if\}/g, (m, c, a, b) => {
    const r = test(c); return r === null ? m : r ? a : (b || ''); });
  s = s.replace(/\|(\d)\?\|\]/g, '||]');
  return gameText(s, [], LANG).replace(/\{#\}|#/g, '…').replace(/ +([.,])/g, '$1');
}
const skillName = k => clean((T.skills[k] || {}).name) || k;
const skillIcon = k => icon(((D.skills[k] || {}).icons || [])[0]);
const typeName = t => clean((T.itemTypes[t] || {}).name) || t;

const CLASSES = Object.values(D.classes), pClass = (planner.profiles[0] || {}).class || raw.class;
const cls = CLASSES.find(c => c.tree === pClass || c.name === pClass) ||
  CLASSES.find(c => c.tree === raw.class) || {};
const wanted = args.profiles ? args.profiles.split(',') : null;
const profiles = planner.profiles.filter(p => wanted ? wanted.includes(p.name) : !p.hidden);
let kind = 'none', mech = {}, variants = profiles.map(p => ({ name: p.name }));

if (cls.weaponExpertise) {
  kind = 'barbarian';
  const MAX = 10;
  const expertise = cls.weaponExpertise.map(w => ({
    power: w.power, itemType: w.itemType, weapon: typeName(w.itemType), name: skillName(w.power), icon: skillIcon(w.power), max: MAX,
    desc: Array.from({ length: MAX }, (_, r) => text(T.skills[w.power] && T.skills[w.power].desc, { rank: r + 1 }, w.power)),
    rankup: Array.from({ length: MAX - 1 }, (_, r) => text(T.skills[w.power] && T.skills[w.power].rankup, { rank: r + 1 })),
    bonus: text((T.skills[w.rank10] || {}).desc, { rank: MAX })
  }));
  const ARSENALS = [['dual', [11, 12], 'ArsenalDualWield', 'SkillArsenalBinding_DualWield'], ['blunt', [8], 'ArsenalBludgeoning', 'SkillArsenalBinding_Bludgeoning'],
    ['slash', [9], 'ArsenalSlicing', 'SkillArsenalBinding_Slicing']];
  const arsenalOf = b => /dual/i.test(b) ? 'dual' : /blunt|bludg/i.test(b) ? 'blunt' : /slic|slash/i.test(b) ? 'slash' : b;
  mech = {
    labels: { technique: ui('TechniqueLabel'), selection: ui('SkillArsenalBinding_Header'), anyWeapon: ui('TechniqueDescriptionLabel'),
      using: Object.fromEntries(expertise.map(e => [e.power, uiText('ExpertiseDescriptionLabel', e.weapon)])) },
    arsenals: ARSENALS.map(([key, slots, label, short]) => ({ key, slots, name: ui(label), short: ui(short) })),
    expertise
  };
  variants = profiles.map(p => {
    const rank = power => Math.min(MAX, (p.expertise || {})[power] ?? MAX);
    const weapons = [];
    for (const [key, slots] of ARSENALS) for (const s of slots) {
      const it = planner.items[(p.items || {})[s]], base = it && D.items[it.id];
      const w = base && cls.weaponExpertise.find(x => x.itemType === base.type);
      if (w && !weapons.some(x => x.power === w.power && x.arsenal === key)) weapons.push({ power: w.power, rank: rank(w.power), arsenal: key, slot: s });
    }
    const arsenal = Object.entries(p.arsenal || {}).map(([skill, b]) => ({ skill, name: skillName(skill), icon: skillIcon(skill), arsenal: arsenalOf(b), raw: b }));
    return { name: p.name, weapons, technique: p.technique ? { power: p.technique, rank: rank(p.technique) } : null, arsenal };
  });
} else if (cls.warlockShards) {
  kind = 'warlock';
  const SUMMON = { Mastermind: 'Manipulator' };
  mech = {
    shards: cls.warlockShards.map((s, i) => {
      const key = s.power.replace(/^Warlock_ClassMechanic_/, '');
      return { power: s.power, sprite: i, name: skillName(s.power), desc: text((T.skills[s.power] || {}).desc, {}, s.power),
        grants: text(UI['SummonTooltip_' + (SUMMON[key] || key)] || ''), summon: skillName(s.summon), summonIcon: skillIcon(s.summon),
        fragments: s.fragments.map((f, j) => ({ power: f, sprite: j, name: skillName(f), desc: text((T.skills[f] || {}).desc, {}, f) })) };
    })
  };
  variants = profiles.map(p => ({ name: p.name, shard: p.warlockShard || '', fragment: p.warlockFragment || '' }));
}

const missing = [...icons].filter(id => !fs.existsSync(path.join(__dirname, '..', ICON_DIR, id + '.webp')));
const result = {
  source: {
    guide: args.guide || '', lang: LANG, profileId: raw.id || '', profileName: raw.name || '', profileDate: raw.date || '',
    season: raw.season || planner.season || '', gameDataVersion: D.version || '', generated: new Date().toISOString().slice(0, 10),
    game: 'https://assets-ng.maxroll.gg/d4-tools/game/data.min.json'
  },
  class: cls.tree || '', kind, ...mech, variants, missingIcons: missing.map(id => ICON_DIR + '/' + id + '.webp')
};
if (args.out) { fs.mkdirSync(path.dirname(args.out), { recursive: true }); fs.writeFileSync(args.out, JSON.stringify(result)); }
else process.stdout.write(JSON.stringify(result));
console.error('mechanic', LANG, '-', cls.tree, kind, variants.map(v => v.name).join(', ') + (missing.length ? '\n  Ícones ausentes em ' + ICON_DIR + ': ' + missing.join(' ') : ''));
