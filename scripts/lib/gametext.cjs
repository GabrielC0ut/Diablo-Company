// Texto do jogo (D4/Maxroll): modelos com [expr|flags|], {c_*}, {if:…}, plurais.
// gameText(tpl, values, lang) → texto simples com marcações leves usadas pelo app:
//   {valor} = número em destaque, __palavra__ = termo do jogo sublinhado.
function num(v, flags = '', lang = 'en') {
  const dec = /(\d)/.exec(flags)?.[1];
  // Sem casas decimais no modelo, o jogo arredonda (x62,5% → x63%).
  const n = dec !== undefined ? +Number(v).toFixed(+dec) : Math.round(v);
  const s = n.toLocaleString(lang === 'pt' ? 'pt-BR' : 'en-US', { maximumFractionDigits: dec !== undefined ? +dec : 1, minimumFractionDigits: dec !== undefined ? +dec : 0 });
  return s + (flags.includes('%') ? '%' : '');
}
function evalExpr(expr, vals) {
  let e = expr.replace(/\{value(\d?)\}/g, (_, n) => 'v[' + (n ? +n - 1 : 0) + ']')
    .replace(/Affix_(?:Flat_)?Value_(\d)/g, (_, n) => 'v[' + (+n - 1) + ']');
  const names = [];  // outros atributos: usa os valores na ordem em que aparecem
  e = e.replace(/\b(?!v\b|Floor\b|Ceil\b|Round\b|Min\b|Max\b|Abs\b)[A-Za-z_][A-Za-z_0-9]*\b(?!\s*\()/g, m => { let k = names.indexOf(m); if (k < 0) { names.push(m); k = names.length - 1; } return 'v[' + k + ']'; });
  e = e.replace(/\b(Floor|Ceil|Round|Min|Max|Abs)\(/g, (_, f) => 'M.' + f.toLowerCase() + '(');
  if (!/^[\sv\[\]\d.+\-*/(),M.flooceiruandmxbs]+$/.test(e)) return null;
  try { const r = Function('v', 'M', 'return ' + e)(vals, Math); return Number.isFinite(r) ? r : null; } catch { return null; }
}
function gameText(tpl, vals = [], lang = 'en') {
  if (!tpl) return '';
  let s = tpl.replace(/\r/g, '')
    .replace(/\{if:[^}]*\}((?:(?!\{if:)[\s\S])*?)\{else\}([\s\S]*?)\{\/if\}/g, '$2')
    .replace(/\{if:[^}]*\}([\s\S]*?)\{\/if\}(\{if:[^}]*\}[\s\S]*?\{\/if\})*/g, '$1')
    .replace(/\{if:[^}]*\}|\{\/if\}/g, '');
  s = s.replace(/\[([^\[\]|]+)\|([^|\]]*)\|[^\]]*\]/g, (m, expr, flags) => {
    const r = evalExpr(expr, vals); return r === null ? '#' : (flags.includes('~') && r > 0 ? '+' : '') + num(r, flags, lang);
  });
  s = s.replace(/\{value\d?\}/g, () => num(vals[0] ?? 0, '', lang));
  s = s.replace(/\|\d?([^:;|]+):([^;]+);/g, (_, a, b) => b);              // plurais
  s = s.replace(/\{c_number\}([^{]*)\{\/c\}/g, '{$1}')                    // valores em destaque
    .replace(/\{c_important\}([^{]*)\{\/c\}/g, '__$1__')
    .replace(/\{\/?c[^}]*\}/g, '').replace(/\{[a-z_]+:[^}]*\}/gi, '').replace(/\{\/?[ub]\}/g, '');
  return clean(s.replace(/\\([\[\]])/g, '$1').replace(/\[(x|\+)\]/g, '').replace(/\n{2,}/g, '\n').trim());
}
// Remove marcas de gênero/número das traduções ([ms], [fp]…).
const clean = s => String(s || '').replace(/\[[mfn][sp]\]/g, '').replace(/[ \t]{2,}/g, ' ');
// Tira as linhas de rótulo (custo, recarga, chance de golpe de sorte…) do modelo de habilidade.
const skillBody = tpl => String(tpl || '').replace(/\r/g, '').split('\n').filter(l => !/\{c_label\}/.test(l)).join('\n');
function lexical(node) {
  // Converte as notas (editor Lexical) em blocos simples: {t: h|p|li, text}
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
// Escolhe a forma do gênero/número ([ms], [fs], [mp], [fp]) que combina com o item base.
function pickGender(text, gender) {
  const s = String(text || '');
  if (!/\[[mfn][sp]\]/.test(s)) return s;
  const forms = {}; s.replace(/\[([mfn][sp])\]([^\[]*)/g, (_, g, t) => { forms[g] = t.trim(); });
  return forms[gender] || forms.ms || Object.values(forms)[0] || '';
}
const genderOf = text => (/^\s*\[([mfn][sp])\]/.exec(text || '') || [])[1] || 'ms';
module.exports = { pickGender, genderOf, num, evalExpr, gameText, clean, skillBody, lexical };
