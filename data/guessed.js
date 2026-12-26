/* 蒙对的题：答对了但自述靠猜。不计入错题台账，但星级按 3 星处理。 */
(function (root) {
  var LIST = [
    { point: 'C16-13', mock: 3, q: 56, date: '2026-12-12', note: '内幕交易民事罚款三倍' },
    { point: 'C16-02', mock: 3, q: 64, date: '2026-12-12', note: 'NASAA 制定州级示范框架（预试题）' },
    { point: 'C16-12', mock: 3, q: 65, date: '2026-12-12', note: '存款入金属于洗钱放置阶段（预试题）' },
    { point: 'C06-10', mock: 5, q: 2, date: '2026-12-24', note: '答对但理由错：以为认股权不能买未发行股票（实际错在折价，认股权确实折价）' },
    { point: 'C06-11', mock: 5, q: 2, date: '2026-12-24', note: '答对但理由错：认股权证可行权买入新发行股票是对的，错在「折价」——证的行权价通常溢价' },
    { point: 'C14-14', mock: 5, q: 25, date: '2026-12-24', note: '答对但凭感觉：5% 加价政策是指导线，不是上限也不是 SEC 规则' }
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports.SIE_GUESSED = LIST;
  if (root) root.SIE_GUESSED = LIST;
})(typeof window !== 'undefined' ? window : null);
