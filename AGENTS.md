# SIE 备考知识强化台 — 项目交接

> 新会话先读本文件，再读 `README.md` 与 `docs/handoff.md`。
> 最近一次大规模改动：2026-12-26（轮次式复习队列、移动端验收、术语全库覆盖、Mock 5 复盘）。

## 项目是什么

一个纯静态的 SIE（Securities Industry Essentials）备考站点 + 知识库，由用户逐题复盘驱动持续迭代。
没有后端、没有构建步骤，双击 `site/index.html` 或起静态服务即可用；线上跑在 GitHub Pages。

## 目录与职责

| 路径 | 作用 |
| --- | --- |
| `site/` | 前端：`index.html`、`app.js`（路由与视图）、`style.css`、`graph.js`（考点关联图）、`nexus.js`（机构法规关系图） |
| `data/content.js` | **唯一知识源**：12 章 150 个考点，每章含 glossary |
| `data/mistakes.js` | 错题台账（当前 73 条） |
| `data/mocks.js` | 7 次 Mock 战绩 |
| `data/guessed.js` | 蒙对 / 答对但理由错的记录（星级 3★ 来源） |
| `data/terms.js` | 通用金融名词 122 条（跨章生效） |
| `data/refs.js` | 机构 14 / 法规 34 / 产品 14 / 参与角色 21 |
| `data/links.js` | 考点之间的跨章关联边 |
| `data/realq.js` | 真题块 130 条，轻量结构 `{ id, sec, points, ask, note? }`：`points` 是考点 id 数组（主考点在前，一题可挂 1–3 个）；只存题眼与考点，题干/选项/解析不入库；`note` 记官方口径与教材不一致处 |
| `scripts/check.cjs` | 结构校验（章号、考点编号连续、id 唯一、错题引用存在） |
| `scripts/build.cjs` | 生成 `01-错题台账.md`、`02-薄弱图谱.md`，并刷新 `site/index.html` 的 `?v=` 版本戳 |
| `scripts/serve.py` | 本地 no-store 静态服务，端口 8765 |
| `books/` | 教材 PDF 与 `book.txt`（**已 gitignore，不可公开**） |

## 数据 schema（改之前先看）

考点对象：

```js
{ id: 'C12-11', t: '中文标题', en: 'English Title', aka: ['别名'],
  what: [ '一句话说明', { h: '小节标题', items: ['要点', ...] } ],
  exam: ['考法', ...], traps: ['陷阱', ...] }
```

- `what` 元素可以是字符串，也可以是 `{h, items}` 分节对象（渲染成小标题 + 列表）
- 章对象：`{ n, name, en, page, part, sec, weight, points: [...], glossary: [{cn,en,abbr}] }`

错题对象：

```js
{ id:'M05-Q06', mock:5, date:'2026-12-26', q:'Q6', point:'C15-02', cause:'K',
  mine:'C', answer:'D', stem:'完整英文题干', stemCn:'中文题干', why:'错因说明', cleared:false }
```

- 错因代码：K 概念 / R 规则 / S 审题 / C 计算 / E 英文 / M 记忆 / G 猜测
- `stem` 必须**逐字完整**，不得截断

Mock 对象：`{ n, date, finished, total, answered, correct, wrong, recorded, pct, seconds, note, sections[] }`

## 修改 `data/content.js` 的安全姿势（血泪教训）

1. 插入新考点或小节时，**用字符级括号扫描**定位数组边界，不要用「下一个 `\n      ] },`」——那会吞掉后面所有考点，历史上已误删过两次。
2. 合法做法示例：定位 `{ id: 'Cxx-yy'` → 找 `what: [` → 逐字符扫描（跳过字符串与转义）找到匹配的 `]` → 在它前面插入新元素。
3. 改完立刻跑 `node scripts/check.cjs`，它会报「第 N 个考点是 undefined」「编号不连续」「错题引用的 point 不存在」。
4. 再跑 `node scripts/build.cjs`，它会刷新版本戳并重建两份 markdown。

## 回复用户的固定格式

**错题复盘必须按五段模板**（用户明确要求过）：

1. **题干**：原文 + 中译，**完整逐字，不许用省略号**
2. **选项**：四项原文 + 中译 + 判定表（标出「你的选择」「答案」）
3. **解析**：怎么判断、为什么其他项错
4. **考点与错因**：各一行，不展开、不写记忆锚点、不写延伸清单
5. **入库**：`Mxx-Qxx 已录入 · Mock #N 已录错题 X 道 · 考点 N 个`

答对的题也按同样的骨架回答，但第 4 段写「错因：无」，第 5 段写「不新增记录」。

术语格式：中文名（完整英文，简称），例：`美国证券交易委员会（U.S. Securities and Exchange Commission，SEC）`。

语言：中文回复，代码与命令保留英文。

## 当前进度快照（2026-12-26）

| 项 | 值 |
| --- | --- |
| 考点 | 150（5:11 6:12 7:13 8:8 9:13 10:7 11:11 12:16 13:12 14:14 15:9 16:24） |
| 术语表 | 各章 glossary 共 2237 条 + 通用名词 122 + 机构法规产品角色 102 |
| 错题 | 115 条（Mock1 8 / Mock2 28 / Mock3 23 / Mock4 12 / Mock5 16 / Mock6 15 / Mock7 13） |
| Mock | 7 次：18% → 36% → 72% → 88% → 81% → 82% → 85% |
| 蒙对/理解错 | 6 条，计入 3★ |

## 站点关键机制（接手前必须知道）

- **路由**：hash 路由，`#/`、`#/ch/:n`、`#/p/:id`、`#/mistakes`、`#/realq?sec=&focus=`、`#/review`、`#/review/play`、`#/terms`、`#/graph`、`#/nexus`、`#/agencies`、`#/laws`、`#/search/:q`
- **复习队列是「轮次制」**：一轮 = 全部考点各过一遍，顺序按「没学过 > 错过题 > 星级低 > 高分值章节」，存在 `sie.round.v1`；走完一轮才重排
- **评分即前进**：考点卡与复习卡点评分后自动进入下一张并回到顶部
- **真题块结构**：考点集合完全相同的题合并成一张卡（`points` 排序后比较，子集不算相同、不合并）——130 题归成 100 卡，其中 19 张合并卡装了 49 题。先题后考点：卡身 `.rq-list` 逐行列出题（每行 `id="rq-<RQid>"`，mono 题号 + 题眼 + 可选 `note`，行间虚线），卡尾浅底色条 `.rq-foot` 放考点 pill（点哪个进哪个）+ 题数 + 主题。题干、选项、解析不入库，要点一律回考点卡看，避免两处重复维护
- **真题块 ⇄ 考点往返**：真题卡带 `id="rq-<RQid>"`；点「去强化这个考点」会把返回地址写进 `#/p/:id?back=<encoded>&bl=<返回条文字>`，考点页顶部有返回条、底部有返回按钮，本章上下题与下拉列表也会带着 back 继续传；回真题块时 `focus=<RQid>` 让原题滚到视口中央并闪一下高亮，`ao=1` 还原解析展开状态；点击时先 `history.pushState` 压一条「带 focus 的真题块地址」，所以浏览器后退也能精确落回那道题（不是回到顶部）。
- **导航**：按书本顺序（`FLAT` 数组），首尾位置按钮显示为禁用态
- **星级**：错≥2 → ★1；错 1 → ★2；蒙对或自评模糊 → ★3；无错但复习过 → ★4
- **术语标注**：`markTerms` 按「本章 glossary + 全库并集 + 机构法规 + 通用名词」最长匹配，每行首次出现补英文
- **数据兼容**：启动时校验 `sie.progress.v2` / `sie.cleared.v2` / `sie.daily.v1` / `sie.round.v1`，结构不符直接删除重建
- **移动端**：≤760px 侧栏折叠成横向胶囊导航；速查表变卡片；关系图只显示机构标签；术语表 ≤420px 单列

## 部署

- GitHub 仓库：`git@github.com:yang131323/sie-knowledge.git`，分支 `main`
- Pages 设置：Deploy from a branch → `main` → `/ (root)`
- 根 `index.html` 自动跳转到 `site/`
- 地址：`https://yang131323.github.io/sie-knowledge/`
- **推送即发布**，1–2 分钟后生效；用户常需要强刷

## 本地开发

```bash
cd /Users/admin/codeLibs/self/sie-exam
python3 scripts/serve.py        # 8765 端口，no-store，避免缓存干扰
node scripts/check.cjs          # 结构校验
node scripts/build.cjs          # 台账 + 版本戳
```

## 待办（下一会话可继续）

1. 用户会继续发新 Mock 的错题截图，按模板回答并录入台账
2. Ch9 打包产品是当前最弱章节（Mock 5 错了 3 题），可考虑把年金类考点再合并成一张对照表
3. 站点尚未做「只刷术语」模式，用户提过但未确认
4. `scripts/term_audit.cjs` 输出噪声大（多为叙事型标题），只能当人工筛查清单，不要当覆盖率闸门

## 用户偏好（避免重复踩坑）

- 回答要短、要直接，但错题必须完整给题干和选项
- 不要写记忆锚点、延伸陷阱清单、跨章关联（用户明确要求删掉过）
- 术语必须带英文，用户英语不好，靠反复扫词记忆
- 改动后要告诉他「改了什么、在哪看、要不要强刷」
- 数据统计三口径（计分题 / 板块合计 / 错题数）对不上时，要如实说明，不要强行凑数
- 台账条数大于平台 `wrong` 属正常：截图含不计分预试题，答错它们不进计分但会进台账，差额就是答错的预试题数
