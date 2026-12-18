/* 蒙对的题：答对了但自述靠猜。不计入错题台账，但星级按 3 星处理。 */
(function (root) {
  var LIST = [
    { point: 'C16-13', mock: 3, q: 56, date: '2026-12-12', note: '内幕交易民事罚款三倍' },
    { point: 'C16-02', mock: 3, q: 64, date: '2026-12-12', note: 'NASAA 制定州级示范框架（预试题）' },
    { point: 'C16-12', mock: 3, q: 65, date: '2026-12-12', note: '存款入金属于洗钱放置阶段（预试题）' }
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports.SIE_GUESSED = LIST;
  if (root) root.SIE_GUESSED = LIST;
})(typeof window !== 'undefined' ? window : null);
