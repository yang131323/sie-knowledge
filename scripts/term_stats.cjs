/* 统计每张考点卡实际会被标注多少条术语（模拟 markTerms 的最长优先匹配）
 * 用法：node scripts/term_stats.cjs [--list]
 */
const path = require('path');
const C = require(path.join(__dirname, '..', 'data', 'content.js')).SIE_CONTENT;
const T = require(path.join(__dirname, '..', 'data', 'terms.js')).SIE_TERMS;
let refs = { agencies: [], laws: [], products: [], roles: [] };
try { refs = require(path.join(__dirname, '..', 'data', 'refs.js')); } catch (e) {}

const CHAPTERS = C.chapters;

/* 全库并集 */
const GL_ALL = [];
const seenAll = {};
CHAPTERS.forEach(c => (c.glossary || []).forEach(g => {
  if (!seenAll[g.cn]) { seenAll[g.cn] = 1; GL_ALL.push(g); }
}));

const REF_GL = [];
Object.keys(refs).forEach(k => (refs[k] || []).forEach(x => {
  const base = (x.cn || '').split('（')[0];
  if (base && x.en) REF_GL.push({ cn: base, en: x.en, abbr: x.abbr || '' });
  (x.aliases || []).forEach(a => { if (a && x.en) REF_GL.push({ cn: a, en: x.en, abbr: x.abbr || '' }); });
}));

function glFor(ch) {
  const base = (ch && ch.glossary) || [];
  const have = {};
  base.forEach(g => { have[g.cn] = 1; });
  const extra = GL_ALL.filter(g => !have[g.cn]);
  return base.concat(extra, REF_GL, T);
}

/* 与 app.js 一致的匹配：按词长降序，逐位扫描 */
function matchTerms(text, gl) {
  const dict = gl.slice().sort((a, b) => b.cn.length - a.cn.length);
  const hits = [];
  const used = {};
  let i = 0;
  while (i < text.length) {
    let hit = null;
    for (const t of dict) {
      if (t.cn && text.startsWith(t.cn, i)) { hit = t; break; }
    }
    if (hit) {
      if (!used[hit.cn]) { used[hit.cn] = 1; hits.push(hit); }
      i += hit.cn.length;
    } else i++;
  }
  return hits;
}

function pointText(p) {
  const parts = [];
  (p.what || []).forEach(w => {
    if (typeof w === 'string') parts.push(w);
    else parts.push(w.h || '', ...(w.items || []));
  });
  return parts.concat(p.exam || [], p.traps || []).join('\n');
}

const rows = [];
CHAPTERS.forEach(ch => ch.points.forEach(p => {
  const n = matchTerms(pointText(p), glFor(ch)).length;
  rows.push({ id: p.id, ch: ch.n, t: p.t, n });
}));

const list = process.argv.includes('--list');
rows.sort((a, b) => a.n - b.n);
const total = rows.length;
const avg = rows.reduce((a, r) => a + r.n, 0) / total;
const thin = rows.filter(r => r.n < 10);
console.log('glossary 并集 ' + GL_ALL.length + ' · 通用名词 ' + T.length + ' · 机构法规 ' + REF_GL.length);
console.log('考点 ' + total + ' 张 · 平均 ' + avg.toFixed(1) + ' 条术语 · 少于 10 条 ' + thin.length + ' 张');
if (list || thin.length) {
  console.log('\n最薄的 20 张：');
  rows.slice(0, 20).forEach(r => console.log('  ' + r.id + '  ' + String(r.n).padStart(2) + ' 条  ' + r.t));
}
