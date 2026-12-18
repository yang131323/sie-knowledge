/* 演示数据：仅当 URL 带 ?demo=1 时载入，不混入真实台账 */
const SIE_DEMO = { mistakes: [
  { id:'M01-Q12', mock:1, date:'2026-12-08', q:'Q12', point:'C07-04', cause:'C', mine:'B', answer:'D',
    stem:'A 6% coupon bond quoted at 95. Which yield is highest?', why:'把 current yield 当成了 YTM，没有考虑折价摊销带来的资本利得', cleared:false },
  { id:'M01-Q27', mock:1, date:'2026-12-08', q:'Q27', point:'C11-03', cause:'K', mine:'A', answer:'C',
    stem:'An XYZ 50 put is quoted at 3 when XYZ trades at 52. The put is:', why:'把权利金算进内在价值判断，误判成虚值', cleared:false },
  { id:'M01-Q33', mock:1, date:'2026-12-08', q:'Q33', point:'C08-02', cause:'R', mine:'D', answer:'B',
    stem:'Which statement about revenue bonds is TRUE?', why:'记错「是否需要选民批准」，与 GO bond 搞反', cleared:false },
  { id:'M01-Q41', mock:1, date:'2026-12-08', q:'Q41', point:'C12-03', cause:'K', mine:'C', answer:'A',
    stem:'Two siblings open an account with right of survivorship. This is a:', why:'JTWROS 与 TIC 的继承结果混淆', cleared:true },
  { id:'M01-Q55', mock:1, date:'2026-12-08', q:'Q55', point:'C16-12', cause:'R', mine:'B', answer:'D',
    stem:'A SAR must be filed when a transaction exceeds:', why:'误记 SAR 有 $10,000 门槛，实际没有金额门槛', cleared:false },
  { id:'M01-Q63', mock:1, date:'2026-12-08', q:'Q63', point:'C09-02', cause:'K', mine:'A', answer:'B',
    stem:'Which is TRUE of closed-end fund shares?', why:'默认所有基金都按 NAV 赎回，忽略封闭式在二级市场交易', cleared:false },
  { id:'M01-Q70', mock:1, date:'2026-12-08', q:'Q70', point:'C13-08', cause:'M', mine:'C', answer:'A',
    stem:'Which of the following is a leading economic indicator?', why:'没记住 M2 属 leading、CPI 属 lagging', cleared:false },
  { id:'M01-Q78', mock:1, date:'2026-12-08', q:'Q78', point:'C05-04', cause:'K', mine:'B', answer:'D',
    stem:'Under a firm commitment offering, the underwriter:', why:'把包销与代销的风险归属搞反', cleared:false }
]};
if (typeof window !== 'undefined') window.SIE_DEMO = SIE_DEMO;
