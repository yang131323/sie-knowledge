// 术语英文覆盖审计：找出正文里像「术语」但 glossary 里没有的说法
// 用法: node scripts/term_audit.cjs [--json]
const path = require('path');
const C = require(path.join(__dirname, '..', 'data', 'content.js')).SIE_CONTENT;

const SKIP = [
  '判断口径', '判断标准', '成本与税', '成本', '税', '算例', '举例', '例子', '边界', '例外',
  '三者的关系', '关系', '为什么这么设计', '为什么', '答题时先问三句', '答题', '实务', '小结',
  '场景', '机制', '局限', '对比', '对照', '区别', '步骤', '流程', '类型', '分类', '特点',
  '谁发行', '谁创造', '谁担保', '谁监管', '如何', '怎么', '多少', '什么时候', '什么',
  '一句话', '记忆', '口决定', '补充', '延伸', '常见错法', '易错', '考点', '要点', '结论',
  '第一句', '第二句', '第三句', '四类', '三类', '两类', '五项', '四项', '三个', '四个',
  '两种', '三种', '四种', '五个', '六大', '七大', '八个', '九个', '十个'
];

const clean = (s) => s.replace(/[\s　]+/g, '').replace(/[，。；、]$/, '');

function extractTerms(p) {
  const out = [];
  (p.what || []).forEach((b) => {
    if (typeof b === 'string') {
      const m = b.match(/^([\u4e00-\u9fa5A-Za-z0-9（）()]{2,14})[：:]/);
      if (m) out.push(clean(m[1]).replace(/（.*?）$/, ''));
    } else if (b && b.h) {
      const h = clean(b.h.split(/[：:—\-]/)[0]).replace(/（.*?）$/, '');
      if (h) out.push(h);
    }
  });
  return out;
}

const report = [];
let total = 0;
C.chapters.forEach((ch) => {
  const bank = ch.glossary.map((g) => g.cn);
  const has = (t) => bank.some((cn) => cn === t || cn.includes(t) || t.includes(cn));
  const seen = new Set();
  const missing = [];
  ch.points.forEach((p) => {
    extractTerms(p).forEach((t) => {
      if (t.length < 2 || t.length > 14) return;
      if (SKIP.includes(t)) return;
      if (/^[0-9]/.test(t)) return;
      if (has(t)) return;
      const key = t;
      if (seen.has(key)) return;
      seen.add(key);
      missing.push({ term: t, point: p.id });
    });
  });
  total += missing.length;
  report.push({ ch: ch.n, name: ch.name, glossary: bank.length, missing });
});

if (process.argv.includes('--json')) {
  console.log(JSON.stringify(report, null, 1));
} else {
  report.forEach((r) => {
    console.log(`Ch${r.ch} ${r.name}  glossary=${r.glossary}  缺=${r.missing.length}`);
    if (r.missing.length) console.log('   ' + r.missing.map((m) => m.term + '@' + m.point).join('  '));
  });
  console.log('TOTAL missing =', total);
}
