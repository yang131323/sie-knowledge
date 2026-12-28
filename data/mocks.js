/* Mock 成绩记录（canonical source）
 * 字段：n / date / finished / answered / correct / wrong / pct / seconds / sections[]
 * sections: { name 英文原名, cn 中文, sec 板块号, correct, total }
 * 说明：sections 由平台原样给出，含不计分预试题，故 total 合计 85；
 *       与头部（75 计分题）口径不同——板块多出来的是「答对的预试题」，保留原值不做换算。
 *       answered = 作答的计分题数，recorded = 已录入台账的错题数。
 * 口径：recorded 可以大于 wrong，不是数据错误。截图会连不计分的预试题一起给出，
 *       答错预试题不进计分，却会进台账，因此「台账条数 − wrong = 答错的预试题数」。
 *       例：Mock 4 wrong 9、台账 12，差的 3 道是预试题；Mock 3 wrong 21、台账 23，差 2 道。
 */
const SIE_MOCKS = [
  {
    n: 1, date: '2026-12-08', finished: false,
    total: 75, answered: 23, correct: 13, recorded: 8, unattempted: 52,
    pct: 18, seconds: 488,
    note: '只作答 23 题即提交（8 分 08 秒）。这 23 题里含不计分的预试题（Q23 已确认），所以 23 − 13 不能当作错题数。以实际收到的 8 道错题为准。',
    sections: [
      { name: 'Knowledge of Capital Markets', cn: '资本市场知识', sec: 1, correct: 2, total: 19 },
      { name: 'Understanding Products and Their Risks', cn: '理解产品及其风险', sec: 2, correct: 7, total: 37 },
      { name: 'Understanding Trading, Customer Accounts and Prohibited Activities', cn: '理解交易、客户账户与禁止行为', sec: 3, correct: 3, total: 21 },
      { name: 'Overview of the Regulatory Framework', cn: '监管框架概述', sec: 4, correct: 3, total: 8 }
    ]
  },
  {
    n: 2, date: '2026-12-09', finished: false,
    total: 75, correct: 27, wrong: 48, recorded: 28,
    pct: 36, seconds: 6303,
    note: '用时 105:03，正好用满考场时长，因超时未做完——48 道「错误」里混着未作答（平台按错计），实际作答数无法从截图反推。距 70% 及格线（约 53 题）还差 26 题。板块合计 32 对 / 85 比头部 27 多 5，差额是答对的预试题。',
    sections: [
      { name: 'Understanding Products and Their Risks', cn: '理解产品及其风险', sec: 2, correct: 16, total: 34 },
      { name: 'Understanding Trading, Customer Accounts and Prohibited Activities', cn: '理解交易、客户账户与禁止行为', sec: 3, correct: 7, total: 21 },
      { name: 'Knowledge of Capital Markets', cn: '资本市场知识', sec: 1, correct: 5, total: 17 },
      { name: 'Overview of the Regulatory Framework', cn: '监管框架概述', sec: 4, correct: 4, total: 13 }
    ]
  },
  {
    n: 3, date: '2026-12-12', finished: true,
    total: 75, answered: 75, correct: 54, wrong: 21, recorded: 21, unattempted: 0,
    pct: 72, seconds: 6170,
    note: '首次通过（72%，及格线 70%）。75 道计分题全部作答：54 对 21 错。用时 102:50，比 Mock 2 的 105:03 快 2 分钟，已是满负荷节奏（82 秒/题）。板块合计 60 对 / 85，比头部 54 多 6，差额是答对的预试题。',
    sections: [
      { name: 'Understanding Products and Their Risks', cn: '理解产品及其风险', sec: 2, correct: 29, total: 39 },
      { name: 'Understanding Trading, Customer Accounts and Prohibited Activities', cn: '理解交易、客户账户与禁止行为', sec: 3, correct: 14, total: 24 },
      { name: 'Knowledge of Capital Markets', cn: '资本市场知识', sec: 1, correct: 8, total: 11 },
      { name: 'Overview of the Regulatory Framework', cn: '监管框架概述', sec: 4, correct: 9, total: 11 }
    ]
  },
  {
    n: 4, date: '2026-12-16', finished: true,
    total: 75, answered: 75, correct: 66, wrong: 9, recorded: 12,
    pct: 88, seconds: 5954,
    note: '全部做完，88% 通过（及格线 70%）。用时 99:14，平均 79 秒/题。板块合计 71 对 / 85 比头部 66 多 5，差额为答对的预试题。台账已录 12 道错题（Q12/Q31/Q40/Q41/Q44/Q45/Q49/Q60/Q62/Q64/Q68/Q70），比头部 9 错多 3 道——多出的 3 道是不计分的预试题，答错不进计分但会进台账。',
    sections: [
      { name: 'Understanding Products and Their Risks', cn: '理解产品及其风险', sec: 2, correct: 33, total: 41 },
      { name: 'Understanding Trading, Customer Accounts and Prohibited Activities', cn: '理解交易、客户账户与禁止行为', sec: 3, correct: 19, total: 22 },
      { name: 'Knowledge of Capital Markets', cn: '资本市场知识', sec: 1, correct: 10, total: 12 },
      { name: 'Overview of the Regulatory Framework', cn: '监管框架概述', sec: 4, correct: 9, total: 10 }
    ]
  },
  {
    n: 5, date: '2026-12-26', finished: true,
    total: 75, answered: 75, correct: 61, wrong: 14, recorded: 16, unattempted: 0,
    pct: 81, seconds: 5286,
    note: '81%，61 对 14 错，用时 88:06（约 70 秒/题，比 Mock 3 快 22 分钟）。及格线 70% 约 53 题，本次超出 8 题。板块合计 69 对 / 85，比头部 61 多 8，差额是答对的预试题。最弱板块仍是产品（77%）。台账目前录了 Q6、Q11、Q14、Q28、Q30、Q32、Q33、Q34、Q43、Q44、Q60、Q71、Q78、Q79、Q55（预试）、Q83（预试）十六道（其余 12 道曾误挂本套，已更正回 Mock 4）。',
    sections: [
      { name: 'Understanding Products and Their Risks', cn: '理解产品及其风险', sec: 2, correct: 24, total: 31 },
      { name: 'Understanding Trading, Customer Accounts and Prohibited Activities', cn: '理解交易、客户账户与禁止行为', sec: 3, correct: 25, total: 30 },
      { name: 'Knowledge of Capital Markets', cn: '资本市场知识', sec: 1, correct: 9, total: 11 },
      { name: 'Overview of the Regulatory Framework', cn: '监管框架概述', sec: 4, correct: 11, total: 13 }
    ]
  },
  {
    n: 6, date: '2026-12-27', finished: true,
    total: 75, answered: 75, correct: 61, wrong: 14, recorded: 15, unattempted: 0,
    pct: 82, seconds: 5132,
    note: '82%，61 对 14 错，用时 85:32（约 68 秒/题，比 Mock 5 快 2 分半，刷新最快纪录）。及格线 70% 约 53 题，本次超出 8 题，连续三次通过。平台显示 82%，按 61/75 算为 81.3%，按平台原值记录，差额属平台取整口径。板块合计 70 对 / 85，比头部 61 多 9，差额是答对的预试题（平台提示已排除 10 道不计分预试题）。板块：产品 84%（31/37，比 Mock 5 的 77% 明显回升，仍是题量最大板块）、交易 78%（21/27，取代产品成为最弱板块）、资本市场 80%（12/15）、监管 100%（6/6，首次满分）。',
    sections: [
      { name: 'Understanding Products and Their Risks', cn: '理解产品及其风险', sec: 2, correct: 31, total: 37 },
      { name: 'Understanding Trading, Customer Accounts and Prohibited Activities', cn: '理解交易、客户账户与禁止行为', sec: 3, correct: 21, total: 27 },
      { name: 'Knowledge of Capital Markets', cn: '资本市场知识', sec: 1, correct: 12, total: 15 },
      { name: 'Overview of the Regulatory Framework', cn: '监管框架概述', sec: 4, correct: 6, total: 6 }
    ]
  },
  {
    n: 7, date: '2026-12-28', finished: true,
    total: 75, answered: 75, correct: 64, wrong: 11, recorded: 10, unattempted: 0,
    pct: 85, seconds: 4842,
    note: '85%，64 对 11 错，用时 80:42（约 65 秒/题，比 Mock 6 再快近 5 分钟，刷新最快纪录）。及格线 70% 约 53 题，本次超出 11 题，连续四次通过。64/75=85.3%，与平台 85% 一致。板块合计 72 对 / 85，比头部 64 多 8，差额是答对的预试题（平台提示已排除 10 道不计分预试题）。板块：产品 81%（30/37）、交易 92%（22/24，大幅回升）、资本市场 80%（12/15）、监管 89%（8/9）——四个板块首次全部 ≥80%。',
    sections: [
      { name: 'Understanding Products and Their Risks', cn: '理解产品及其风险', sec: 2, correct: 30, total: 37 },
      { name: 'Understanding Trading, Customer Accounts and Prohibited Activities', cn: '理解交易、客户账户与禁止行为', sec: 3, correct: 22, total: 24 },
      { name: 'Knowledge of Capital Markets', cn: '资本市场知识', sec: 1, correct: 12, total: 15 },
      { name: 'Overview of the Regulatory Framework', cn: '监管框架概述', sec: 4, correct: 8, total: 9 }
    ]
  },
];

if (typeof module !== 'undefined' && module.exports) module.exports = { SIE_MOCKS };
if (typeof window !== 'undefined') window.SIE_MOCKS = SIE_MOCKS;
