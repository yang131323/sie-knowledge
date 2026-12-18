#!/usr/bin/env node
/* 从 data/*.js 重新生成 01-错题台账.md 与 02-薄弱图谱.md
 * 用法：node scripts/build.cjs
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const { SIE_CONTENT } = require(path.join(ROOT, 'data/content.js'));
const { SIE_MISTAKES } = require(path.join(ROOT, 'data/mistakes.js'));

const CAUSE = {
  K: '概念混淆', M: '记忆缺失', C: '计算失误', R: '规则细节',
  E: '英文理解', S: '审题', G: '猜测'
};
const chapters = SIE_CONTENT.chapters;
const idx = {};
chapters.forEach(ch => ch.points.forEach(p => (idx[p.id] = { p, ch })));
const M = SIE_MISTAKES;

const errByPoint = {};
M.forEach(m => (errByPoint[m.point] = (errByPoint[m.point] || 0) + 1));
const errByCh = {};
chapters.forEach(ch => {
  ch.points.forEach(p => (errByCh[ch.n] = (errByCh[ch.n] || 0) + (errByPoint[p.id] || 0)));
});

/* ---------- 01 台账 ---------- */
const mocks = [...new Set(M.map(m => m.mock))].sort((a, b) => a - b);
let out = `# 错题台账

> 由 \`data/mistakes.js\` 自动生成，请勿手改（改数据后运行 \`node scripts/build.cjs\`）。
> 错因代码：K 概念混淆 / M 记忆缺失 / C 计算失误 / R 规则细节 / E 英文理解 / S 审题 / G 猜测

## 汇总

| Mock | 日期 | 错题数 | 主要失分章节 |
| --- | --- | --- | --- |
`;
if (!mocks.length) out += `| — | — | 0 | — |\n`;
mocks.forEach(mk => {
  const list = M.filter(m => m.mock === mk);
  const cnt = {};
  list.forEach(m => { const c = idx[m.point] ? idx[m.point].ch.n : '?'; cnt[c] = (cnt[c] || 0) + 1; });
  const top = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 3)
    .map(([c, n]) => `Ch${c}(${n})`).join('、');
  out += `| #${mk} | ${list[0].date || '—'} | ${list.length} | ${top} |\n`;
});
out += '\n---\n';
mocks.forEach(mk => {
  const list = M.filter(m => m.mock === mk);
  out += `\n## Mock #${mk}\n\n> 日期：${list[0].date || '—'} ｜ 错题 ${list.length} 道\n\n`;
  out += `| 题号 | 章节 | 考点 | 考点名称 | 错因 | 我选 | 答案 | 错因说明 |\n| --- | --- | --- | --- | --- | --- | --- | --- |\n`;
  list.forEach(m => {
    const rec = idx[m.point];
    out += `| ${m.q} | ${rec ? 'Ch' + rec.ch.n : '?'} | ${m.point} | ${rec ? rec.p.t : '未映射'} | ${m.cause} ${CAUSE[m.cause] || ''} | ${m.mine} | ${m.answer} | ${m.why || ''} |\n`;
  });
});
if (!mocks.length) out += `\n（暂无数据）\n`;
fs.writeFileSync(path.join(ROOT, '01-错题台账.md'), out);

/* ---------- 02 薄弱图谱 ---------- */
const total = chapters.reduce((s, c) => s + c.points.length, 0);
let g = `# 薄弱图谱（自动生成）

> 数据来源：\`data/mistakes.js\`（错题） + 浏览器 localStorage（掌握度）。
> 掌握度只在站点里记录，此处只反映错题分布。

## 一、章节热力

| 章节 | 官方位置 | 考点数 | 错题 | 错误密度 | 优先级 |
| --- | --- | --- | --- | --- | --- |
`;
chapters.forEach(ch => {
  const e = errByCh[ch.n] || 0;
  const d = (e / ch.points.length);
  const pct = Math.round(d * 100);
  const pri = d >= 0.3 ? '**P0**' : d >= 0.15 ? 'P1' : e > 0 ? 'P2' : '—';
  g += `| Ch${ch.n} ${ch.name} | Sec ${ch.sec} · ${ch.weight} | ${ch.points.length} | ${e || ''} | ${e ? pct + '%' : '—'} | ${pri} |\n`;
});

g += `\n## 二、考点级错误榜\n\n| 考点 | 名称 | 章节 | 错误次数 |\n| --- | --- | --- | --- |\n`;
const rank = Object.entries(errByPoint).sort((a, b) => b[1] - a[1]);
if (!rank.length) g += `| — | — | — | — |\n`;
rank.forEach(([id, n]) => {
  const rec = idx[id];
  g += `| ${id} | ${rec ? rec.p.t : '未映射'} | ${rec ? 'Ch' + rec.ch.n : '?'} | ${n} |\n`;
});

g += `\n## 三、反复出错（≥2 次）\n\n`;
const repeat = rank.filter(([, n]) => n >= 2);
if (!repeat.length) g += `暂无。\n`;
else repeat.forEach(([id, n]) => g += `- ${id} ${idx[id] ? idx[id].p.t : ''} —— ${n} 次\n`);

g += `\n## 四、错因分布\n\n| 错因 | 次数 | 占比 |\n| --- | --- | --- |\n`;
const cs = {};
M.forEach(m => (cs[m.cause] = (cs[m.cause] || 0) + 1));
Object.keys(CAUSE).forEach(k => {
  const n = cs[k] || 0;
  if (!n && !M.length) return;
  g += `| ${k} ${CAUSE[k]} | ${n} | ${M.length ? Math.round(n / M.length * 100) + '%' : '—'} |\n`;
});
g += `\n## 五、考点覆盖率\n\n已建档考点 ${total} 个，已命中错题 ${Object.keys(errByPoint).length} 个（${Math.round(Object.keys(errByPoint).length / total * 100)}%）。\n`;

fs.writeFileSync(path.join(ROOT, '02-薄弱图谱.md'), g);
// 静态文件版本戳：避免浏览器缓存旧版 app.js / content.js
const idxPath = path.join(ROOT, 'site/index.html');
const stamp = String(Date.now()).slice(-8);
fs.writeFileSync(idxPath, fs.readFileSync(idxPath, 'utf8').replace(/\?v=[0-9a-z]+/g, '?v=' + stamp));

console.log(`ok: ${mocks.length} mock(s), ${M.length} mistake(s), ${total} points · assets v=${stamp}`);
