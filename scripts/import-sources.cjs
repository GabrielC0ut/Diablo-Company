#!/usr/bin/env node
// Onde conseguir cada peça das builds (Temporada atual), em português e inglês.
//  - Únicos e Míticos: tabela de saque de chefes do Maxroll (boss-loot-table-cheat-sheet) + página do item no D4Guides
//    ("drops from" e local no mapa).
//  - Aspectos lendários: página do aspecto no D4Guides (como desbloquear no Códice).
// Resultado em data/sources.json (cache) e aplicado em data/seasons/*.json (item.origin, item.source e i18n.*.origin).
// Uso: node scripts/import-sources.cjs [--refresh]
const fs = require('node:fs');
const path = require('node:path');
process.chdir(path.join(__dirname, '..'));
const REFRESH = process.argv.includes('--refresh');
const OUT = 'data/sources.json';
const MAXROLL = 'https://maxroll.gg/d4/resources/boss-loot-table-cheat-sheet';
const D4G = 'https://d4guides.gg/en/database/';

async function get(u) {
  for (let k = 0; k < 2; k++) {
    try {
      const r = await fetch(u, { signal: AbortSignal.timeout(30000), headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) SanctuaryCompanion-importer' } });
      if (r.status === 404) return '';
      if (r.ok) return r.text();
    } catch {}
  }
  return '';
}
const text = h => {
  const b = h.slice(Math.max(0, h.indexOf('<body')));
  return b.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '\n')
    .replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/‍/g, '')
    .replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n');
};
const slug = s => s.toLowerCase().replace(/['’,.:]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Tabela de chefes do Maxroll: seção (chefe) → itens.
async function maxrollBosses() {
  const h = await get(MAXROLL);
  const dec = x => x.replace(/<[^>]+>/g, '').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/‍/g, '').trim();
  const bosses = {}, items = {};
  let section = '', group = '';
  const re = /<h2[^>]*>([\s\S]*?)<\/h2>|<p>([\s\S]*?)<\/p>|<span class="d4-item"[^>]*>([\s\S]*?)<\/span>/g;
  for (let m; (m = re.exec(h));) {
    if (m[1]) { section = dec(m[1]).toUpperCase(); group = ''; bosses[section] ??= {}; continue; }
    if (m[2] !== undefined) {
      const t = dec(m[2]);
      if (/is located/i.test(t) && section) bosses[section].where = t;
      else if (/:$/.test(t) && t.length < 40) group = t.replace(/:$/, '');
      else if (/items \(~/.test(t)) group = t;
      continue;
    }
    if (m[3] && section) (items[dec(m[3])] ??= []).push({ section, group });
  }
  return { bosses, items };
}
const title = s => s.toLowerCase().replace(/(^|[\s,'-])([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/\bOf\b/g, 'of').replace(/\bThe\b(?!$)/g, m => m).replace(/\bIn\b/g, 'in');

async function d4gItem(name) {
  const t = text(await get(D4G + 'items/' + slug(name)));
  if (!t) return null;
  const drops = /drops from: ([^.]+)\./.exec(t)?.[1]?.trim() || '';
  const map = (/On the world map: ([^\n]+)/.exec(t)?.[1]?.trim() || '').replace(/^\d+ places?$/, '');
  return drops || map ? { drops, map, url: D4G + 'items/' + slug(name) } : null;
}
async function d4gAspect(name) {
  for (const s of [slug(name), slug('Aspect of ' + name), slug(name + ' Aspect')]) {
    const t = text(await get(D4G + 'aspects/' + s));
    if (!t || !/Allowed Item Types/.test(t)) continue;
    const after = t.slice(t.indexOf('Allowed Item Types')).split('\n').map(x => x.trim()).filter(Boolean);
    const how = after.slice(2, after.findIndex(x => /potency|higher roll/.test(x))).join(' ').replace(/\s+/g, ' ').trim();
    const dungeon = /Complete ([^.]+?) to unlock/.exec(how)?.[1] || '';
    return { how, dungeon, salvage: /Salvage a Legendary/.test(how), url: D4G + 'aspects/' + s };
  }
  return null;
}

function describe(name, src, L) {
  const pt = L === 'pt', out = [];
  const mx = src.maxroll || [];
  for (const m of mx) {
    const sec = title(m.section);
    if (/NON-BOSS/.test(m.section)) out.push(pt ? 'Sem chefe fixo: drop aleatório ou cubo horádrico (transformar um item comum do mesmo espaço em Único).' : 'No dedicated boss: random drop or Horadric Cube (convert a Common item of the same slot into a Unique).');
    else if (/MYTHICS/.test(m.section)) out.push(pt ? 'Mítico icônico: pode cair de qualquer chefe de covil (muito raro).' : 'Iconic Mythic: can drop from any lair boss (very rare).');
    else if (/NEW SEASON/.test(m.section)) out.push((pt ? 'Masmorras finais de Baal, Mefisto e Diablo' : 'Capstone dungeons of Baal, Mephisto and Diablo') + (m.group ? ' · ' + m.group.replace(/items/i, pt ? 'itens' : 'items') : '') + '.');
    else if (/TROPH/.test(m.section)) continue;
    else out.push((pt ? 'Chefe de covil: ' : 'Lair boss: ') + sec + (src.d4g?.map ? (pt ? ' — covil: ' : ' — lair: ') + src.d4g.map : '') + '.');
  }
  if (src.d4g?.drops && !mx.length && !/General Unique Pool/.test(src.d4g.drops)) out.push((pt ? 'Cai de: ' : 'Drops from: ') + src.d4g.drops + (src.d4g.map ? ' (' + src.d4g.map + ')' : '') + '.');
  else if (src.d4g?.map && !out.length) out.push((pt ? 'Local: ' : 'Location: ') + src.d4g.map + '.');
  if (src.rarity === 'mythic' && !src.talisman && !mx.some(m => /MYTHICS/.test(m.section)))
    out.push(pt ? 'Versão Mítica: qualquer drop do Único pode vir Mítico (atributos e poder no máximo), ou use a receita "Melhorar para Mítico" no cubo horádrico.' : 'Mythic version: any drop of this Unique can roll Mythic (max stats and power), or use the "Upgrade to Mythic" Horadric Cube recipe.');
  return out.join(' ');
}
function describeAspect(a, L) {
  const pt = L === 'pt';
  if (a.dungeon) return (pt ? 'Complete a masmorra ' : 'Complete the dungeon ') + a.dungeon + (pt ? ' para liberar o aspecto no Códice de Poder.' : ' to unlock the aspect in the Codex of Power.');
  if (a.salvage) return pt ? 'Desmonte um item Lendário que tenha este aspecto para liberá-lo no Códice de Poder (desmontar um de valor maior melhora o aspecto).' : 'Salvage a Legendary item with this aspect to unlock it in the Codex of Power (salvaging a higher roll upgrades it).';
  return a.how;
}

(async () => {
  const cache = !REFRESH && fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : { uniques: {}, aspects: {} };
  const seasons = fs.readdirSync('data/seasons').filter(f => f.endsWith('.json'));
  const files = seasons.map(f => ({ f: 'data/seasons/' + f, data: JSON.parse(fs.readFileSync('data/seasons/' + f, 'utf8')) }));
  const uniques = new Map(), aspects = new Map(), talismans = new Set();
  for (const { data } of files) for (const b of data.builds) for (const v of b.variants) for (const i of v.items) {
    if (!['Equipamentos', 'Talismãs'].includes(i.group)) continue;
    const en = i.i18n?.en || i;
    if (['unique', 'mythic', 'set'].includes(i.rarity)) { uniques.set(en.name, i.rarity === 'mythic' || uniques.get(en.name) === 'mythic' ? 'mythic' : i.rarity); if (i.group === 'Talismãs') talismans.add(en.name); }
    else if (i.rarity === 'legendary' && en.name && en.name !== en.base) aspects.set(en.name, true);
  }
  let mx = null;
  for (const [name, rarity] of uniques) {
    if (cache.uniques[name] && !REFRESH) { cache.uniques[name].rarity = rarity; cache.uniques[name].talisman = talismans.has(name); continue; }
    mx ??= await maxrollBosses();
    const where = {}; for (const [k, v] of Object.entries(mx.bosses)) if (v.where) where[k] = v.where;
    const m = (mx.items[name] || []).map(x => ({ ...x }));
    cache.uniques[name] = { rarity, talisman: talismans.has(name), maxroll: m, where: Object.fromEntries(m.map(x => [x.section, where[x.section]]).filter(x => x[1])), d4g: await d4gItem(name) };
    console.log('único', name, '→', m.map(x => x.section).join(', ') || '-', '|', cache.uniques[name].d4g?.drops || '-');
  }
  for (const name of aspects.keys()) {
    if (cache.aspects[name] && !REFRESH) continue;
    cache.aspects[name] = await d4gAspect(name);
    console.log('aspecto', name, '→', cache.aspects[name]?.dungeon || (cache.aspects[name]?.salvage ? 'desmontar' : '-'));
  }
  cache.updated = new Date().toISOString().slice(0, 10);
  cache.sources = [MAXROLL, D4G];
  fs.writeFileSync(OUT, JSON.stringify(cache, null, 1) + '\n');

  for (const { f, data } of files) {
    for (const b of data.builds) for (const v of b.variants) for (const i of v.items) {
      const en = i.i18n?.en; if (!en) continue;
      const u = cache.uniques[en.name], a = cache.aspects[en.name];
      let url = '';
      for (const L of ['en', 'pt']) {
        let o = '';
        if (u && ['unique', 'mythic', 'set'].includes(i.rarity)) { o = describe(en.name, u, L); url = u.d4g?.url || (u.maxroll?.length ? MAXROLL : ''); }
        else if (a && i.rarity === 'legendary') { o = describeAspect(a, L); url = a.url; }
        if (o) i.i18n[L].origin = o; else delete i.i18n[L].origin;
      }
      if (i.i18n.pt.origin) { i.origin = i.i18n.pt.origin; i.source = url || MAXROLL; } else if (i.group !== 'Runas') { i.origin = ''; i.source = ''; }
    }
    fs.writeFileSync(f, JSON.stringify(data, null, 2) + '\n');
  }
  console.log('Origens:', Object.keys(cache.uniques).length, 'únicos,', Object.keys(cache.aspects).length, 'aspectos →', OUT);
})().catch(e => { console.error(e.message); process.exit(1); });
