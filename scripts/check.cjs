// 数据完整性自检：改完 content.js / mistakes.js 后跑一次
// node scripts/check.cjs
const C = require('../data/content.js').SIE_CONTENT;
const M = require('../data/mistakes.js').SIE_MISTAKES;

let bad = 0;
const fail = (msg) => { console.log('✗ ' + msg); bad++; };

// 1. 章节号连续（Ch5 起）
C.chapters.forEach((ch, i) => {
  if (ch.n !== i + 5) fail(`第 ${i + 1} 个章节对象的 n 是 ${ch.n}，应为 ${i + 5}`);
});

// 2. 考点 id 唯一且无空缺
const ids = [];
C.chapters.forEach((ch) => {
  ch.points.forEach((p) => ids.push(p.id));
  if (!ch.points.length) fail(`Ch${ch.n} 没有考点`);
  if (!ch.glossary || !ch.glossary.length) fail(`Ch${ch.n} 没有 glossary`);
  // 章内编号连续 C{ch}-01..N
  ch.points.forEach((p, i) => {
    const want = 'C' + String(ch.n).padStart(2, '0') + '-' + String(i + 1).padStart(2, '0');
    if (p.id !== want) fail(`Ch${ch.n} 第 ${i + 1} 个考点是 ${p.id}，应为 ${want}`);
    if (p.id.slice(0, 3) !== 'C' + String(ch.n).padStart(2, '0')) fail(`${p.id} 落在了 Ch${ch.n}`);
    if (!p.what || !p.what.length) fail(`${p.id} 缺 what`);
    if (!p.exam || !p.exam.length) fail(`${p.id} 缺 exam`);
    if (!p.traps || !p.traps.length) fail(`${p.id} 缺 traps`);
  });
});
const dupe = ids.filter((x, i) => ids.indexOf(x) !== i);
if (dupe.length) fail('重复考点 id：' + [...new Set(dupe)].join(', '));

// 3. 错题引用的考点必须存在
const set = new Set(ids);
M.forEach((m) => { if (!set.has(m.point)) fail(`${m.id} 指向不存在的考点 ${m.point}`); });

// 3b. 真题块：id 唯一、考点必须存在（point 为 null 表示未映射）
const R = require('../data/realq.js').SIE_REALQ;
const rids = R.map((q) => q.id);
const rdupe = rids.filter((x, i) => rids.indexOf(x) !== i);
if (rdupe.length) fail('重复真题 id：' + [...new Set(rdupe)].join(', '));
R.forEach((q) => {
  const pts = (q.points && q.points.length) ? q.points : (q.point ? [q.point] : []);
  if (!pts.length) fail(`${q.id} 没有挂任何考点`);
  if (new Set(pts).size !== pts.length) fail(`${q.id} 的 points 有重复考点`);
  pts.forEach((pid) => {
    if (!set.has(pid)) fail(`${q.id} 指向不存在的考点 ${pid}`);
  });
  if (!q.ask || !q.sec) fail(`${q.id} 缺 ask / sec`);
});

// 4. 错题 id 唯一
const mids = M.map((m) => m.id);
const mdupe = mids.filter((x, i) => mids.indexOf(x) !== i);
if (mdupe.length) fail('重复错题 id：' + [...new Set(mdupe)].join(', '));

const total = ids.length;
if (bad) { console.log(`\n${bad} 处问题`); process.exit(1); }
console.log(`✓ ${C.chapters.length} 章 ${total} 考点 · ${M.length} 错题 · 结构完整`);
