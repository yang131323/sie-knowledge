/* SIE 知识强化台 */
(function () {
  'use strict';

  var CONTENT = window.SIE_CONTENT;
  if (!CONTENT) { document.getElementById('app').textContent = '数据未加载：请确认 data/content.js 存在'; return; }

  var DEMO = new URLSearchParams(location.search).get('demo') === '1';
  var MOCKS = (window.SIE_MOCKS || []).slice();
  var MISTAKES = (DEMO && window.SIE_DEMO) ? window.SIE_DEMO.mistakes.slice() : (window.SIE_MISTAKES || []).slice();
  var REALQ = (window.SIE_REALQ || []).slice();

  var CAUSE = {
    K: ['概念混淆', 'var(--red)'], M: ['记忆缺失', 'var(--amber)'], C: ['计算失误', '#7A5AA0'],
    R: ['规则细节', 'var(--green)'], E: ['英文理解', 'var(--blue)'], S: ['审题', '#8A7A3B'],
    G: ['猜测', 'var(--muted)']
  };
  var LV = ['未掌握', '初识', '巩固', '巩固', '掌握', '熟练'];
  var INTERVALS = [0, 1, 3, 7, 16, 35];

  var chapters = CONTENT.chapters;
  var pointIndex = {};
  var FLAT = [];
  chapters.forEach(function (ch) {
    ch.points.forEach(function (p) { pointIndex[p.id] = { p: p, ch: ch }; FLAT.push(p.id); });
  });

  /* ---------------- storage ---------------- */
  var LS_P = 'sie.progress.v2', LS_C = 'sie.cleared.v2';
  function load(key, dflt) {
    try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : dflt; } catch (e) { return dflt; }
  }
  function save(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }

  var progress = load(LS_P, {});
  var GUESSED = (window.SIE_GUESSED || []).slice();
  var guessedIdx = {};
  GUESSED.forEach(function (g) { guessedIdx[g.point] = g; });
  var cleared = load(LS_C, {});
  var LS_D = 'sie.daily.v1';
  var daily = load(LS_D, {});

  /* ---------------- 数据兼容 ----------------
     新版只认自己认识的字段。旧版 / 损坏的数据直接删除并重新开始，
     避免读到脏数据后页面空白或进度错乱。 */
  function validProgress(o) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return false;
    for (var k in o) {
      if (!Object.prototype.hasOwnProperty.call(o, k)) continue;
      var v = o[k];
      if (!v || typeof v !== 'object') return false;
      if (typeof v.lvl !== 'number' || typeof v.due !== 'number') return false;
    }
    return true;
  }
  function validCleared(o) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return false;
    for (var k in o) if (o[k] !== true && o[k] !== false) return false;
    return true;
  }
  function validDaily(o) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return false;
    for (var k in o) {
      var v = o[k];
      if (!v || typeof v !== 'object' || typeof v.n !== 'number') return false;
    }
    return true;
  }
  if (!validProgress(progress)) { try { localStorage.removeItem(LS_P); } catch (e) {} progress = {}; }
  if (!validCleared(cleared)) { try { localStorage.removeItem(LS_C); } catch (e) {} cleared = {}; }
  if (!validDaily(daily)) { try { localStorage.removeItem(LS_D); } catch (e) {} daily = {}; }

  /* ---------------- 学习轮次 ----------------
     一轮 = 全部考点各过一遍。过完一轮才重新排序，
     所以「一天看不完」不再是问题，进度会累积。 */
  var LS_R = 'sie.round.v1';
  var round = load(LS_R, null);

  function allIds() {
    var out = [];
    chapters.forEach(function (ch) { ch.points.forEach(function (p) { out.push(p.id); }); });
    return out;
  }
  function roundOK(r) {
    if (!r || typeof r !== 'object' || !Array.isArray(r.ids) || !r.done) return false;
    var ids = allIds();
    if (r.ids.length !== ids.length) return false;
    for (var i = 0; i < r.ids.length; i++) if (!pointIndex[r.ids[i]]) return false;
    return true;
  }
  if (!roundOK(round)) { try { localStorage.removeItem(LS_R); } catch (e) {} round = null; }
  if (!round) newRound();

  function rScore(p, ch) {
    var e = errCount(p.id), st = progress[p.id];
    var star = starsFor(p.id);
    var risk = star ? (6 - star) * 2 : 0;        /* 星级低 = 问题大，排前面 */
    var never = st ? 0 : 14;                     /* 从没学过的最优先 */
    var lapse = st ? Math.min(4, (st.lapses || 0) * 3) : 0;
    var due = isDue(p.id) ? 4 : 0;
    var sec = (ch.sec <= 2) ? 2 : 0;
    return never + e * 10 + risk + lapse + due + sec - mastery(p.id);
  }
  function newRound() {
    var list = [];
    chapters.forEach(function (ch) {
      ch.points.forEach(function (p) { list.push({ id: p.id, v: rScore(p, ch) }); });
    });
    list.sort(function (a, b) { return b.v - a.v; });
    round = { createdAt: Date.now(), ids: list.map(function (x) { return x.id; }), done: {} };
    save(LS_R, round);
    return round;
  }
  function ensureRound(force) {
    if (force || !round) newRound();
    return round;
  }
  function roundTodo() {
    if (!round) return allIds();
    return round.ids.filter(function (id) { return !round.done[id]; });
  }
  function roundDone(id) {
    if (!round) return;
    round.done[id] = 1;
    save(LS_R, round);
  }
  function nextOpen(id) {
    if (!round) return null;
    var i = round.ids.indexOf(id);
    if (i < 0) return null;
    for (var k = i + 1; k < round.ids.length; k++) {
      if (!round.done[round.ids[k]]) return round.ids[k];
    }
    return null;
  }
  function prevDone(id) {
    if (!round) return null;
    var i = round.ids.indexOf(id);
    if (i < 0) return null;
    for (var k = i - 1; k >= 0; k--) {
      if (round.done[round.ids[k]]) return round.ids[k];
    }
    return null;
  }

  var DAY = 86400000;
  function dkey(t) {
    var d = new Date(t);
    function p(n) { return n < 10 ? '0' + n : '' + n; }
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }
  function dayCount(t) { var r = daily[dkey(t)]; return r ? r.n : 0; }
  function todayCount() { return dayCount(Date.now()); }
  function streakDays() {
    var n = 0, t = startOfDay(Date.now());
    if (!dayCount(t)) t -= DAY;
    while (dayCount(t) > 0) { n++; t -= DAY; }
    return n;
  }
  function last7() {
    var out = [], t = startOfDay(Date.now()) - 6 * DAY;
    for (var i = 0; i < 7; i++) { out.push({ t: t, n: dayCount(t) }); t += DAY; }
    return out;
  }
  function startOfDay(t) { var d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function isDue(id) { var st = progress[id]; return !st || st.due <= Date.now(); }
  function mastery(id) { var st = progress[id]; return st ? st.lvl : 0; }

  function gradePoint(id, g) {
    var st = progress[id] || { lvl: 0, due: 0, lapses: 0, seen: 0, fuzzy: 0 };
    if (g === 0) { st.lvl = Math.max(0, st.lvl - 2); st.lapses++; st.due = startOfDay(Date.now()) + 1; }
    else if (g === 1) { st.lvl = Math.max(1, st.lvl); st.fuzzy = (st.fuzzy || 0) + 1; st.due = Date.now() + DAY; }
    else { st.lvl = Math.min(5, st.lvl + 1); st.due = Date.now() + INTERVALS[st.lvl] * DAY; }
    st.seen++;
    progress[id] = st; save(LS_P, progress);

    var k = dkey(Date.now());
    var rec = daily[k] || (daily[k] = { n: 0, ids: {} });
    if (!rec.ids[id]) { rec.ids[id] = 1; rec.n++; }
    save(LS_D, daily);

    return st;
  }

  /* ---------------- derived ---------------- */
  function errCount(pid) {
    var n = 0;
    for (var i = 0; i < MISTAKES.length; i++) if (MISTAKES[i].point === pid) n++;
    return n;
  }
  function chErrCount(ch) { var n = 0; ch.points.forEach(function (p) { n += errCount(p.id); }); return n; }
  function chMastery(ch) {
    var s = 0; ch.points.forEach(function (p) { s += mastery(p.id); });
    return ch.points.length ? s / (ch.points.length * 5) : 0;
  }
  function chStat(ch) {
    var seen = 0, sum = 0, err = 0, done = 0;
    ch.points.forEach(function (p) {
      if (progress[p.id]) seen++;
      sum += mastery(p.id);
    });
    MISTAKES.forEach(function (m) {
      for (var i = 0; i < ch.points.length; i++) {
        if (ch.points[i].id === m.point) { err++; if (cleared[m.id]) done++; break; }
      }
    });
    return { seen: seen, sum: sum, err: err, done: done };
  }
  function pgrRow(label, val, max, note, color) {
    var pct = max ? Math.round(val / max * 100) : 0;
    return '<div class="pgr"><div class="pgr-top"><span class="pgr-l">' + label + '</span>' +
      '<span class="pgr-v">' + note + '</span></div>' +
      '<div class="bar"><i style="width:' + pct + '%;background:' + (color || 'var(--green)') + '"></i></div></div>';
  }
  function progressBlock(embedded) {
    var sumAll = 0, seenAll = 0, clrAll = 0;
    chapters.forEach(function (ch) {
      ch.points.forEach(function (p) { sumAll += mastery(p.id); if (progress[p.id]) seenAll++; });
    });
    MISTAKES.forEach(function (m) { if (cleared[m.id]) clrAll++; });
    var total = totalPoints();
    var mastered = 0;
    chapters.forEach(function (ch) { ch.points.forEach(function (p) { if (mastery(p.id) >= 4) mastered++; }); });
    var body =
      pgrRow('知识掌握', sumAll, total * 5, Math.round(sumAll / (total * 5) * 100) + '% · ' + mastered + ' / ' + total + ' 个考点已掌握', 'var(--green)') +
      pgrRow('复习覆盖', seenAll, total, seenAll + ' / ' + total + ' 个考点至少复习过一次', '#8A6A3A') +
      pgrRow('错题处理', clrAll, MISTAKES.length || 1, clrAll + ' / ' + MISTAKES.length + ' 道错题标记已解决', 'var(--red)');
    if (embedded) return '<div class="pgrs in-tile">' + body + '</div>';
    return '<div class="tile pgrs">' + body + '</div>';
  }
  function totalPoints() { var n = 0; chapters.forEach(function (c) { n += c.points.length; }); return n; }
  function dueList() {
    var out = [];
    chapters.forEach(function (ch) { ch.points.forEach(function (p) { if (isDue(p.id)) out.push({ p: p, ch: ch, errs: errCount(p.id) }); }); });
    out.sort(function (a, b) { return (b.errs * 5 + (b.ch.sec <= 2 ? 1 : 0)) - (a.errs * 5 + (a.ch.sec <= 2 ? 1 : 0)); });
    return out;
  }
  function causeStats() {
    var m = {};
    MISTAKES.forEach(function (x) { m[x.cause] = (m[x.cause] || 0) + 1; });
    return m;
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------------- routing ---------------- */
  function route() {
    var h = (location.hash || '#/').replace(/^#/, '');
    var qs = '';
    var qi = h.indexOf('?');
    if (qi >= 0) { qs = h.slice(qi + 1); h = h.slice(0, qi); }
    var parts = h.split('/').filter(Boolean);
    var params = new URLSearchParams(qs);
    return { parts: parts, params: params };
  }

  /* ---------------- components ---------------- */
  function starsFor(id) {
    var n = errCount(id);
    if (n >= 2) return 1;
    if (n === 1) return 2;
    if (guessedIdx[id]) return 3;
    var st0 = progress[id];
    if (st0 && st0.fuzzy > 0 && st0.lvl < 3) return 3;
    if (mastery(id) > 0) return 4;
    return 0;
  }
  var STAR_TIP = {
    1: '错过 2 次以上：最薄弱，优先复习',
    2: '错过 1 次：还没巩固',
    3: '模糊：蒙对或自评「模糊」，知识还不牢',
    4: '复习过且无错题'
  };
  function starHtml(id) {
    var k = starsFor(id);
    if (!k) return '';
    var s = '';
    for (var i = 0; i < k; i++) s += '★';
    return '<span class="stars s' + k + '" title="' + STAR_TIP[k] + '">' + s + '</span>';
  }

  function pillFor(id) {
    var lv = mastery(id);
    var cls = lv === 0 ? 'lv0' : lv <= 1 ? 'lv1' : 'lv2';
    return '<span class="pill dot ' + cls + '">' + LV[lv] + '</span>';
  }

  function sidebar(r) {
    var cur = r.parts[0] === 'ch' ? Number(r.parts[1]) : null;
    var errTotal = MISTAKES.length;
    var due = dueList().length;
    var html = '<aside class="rail">';
    html += '<div class="brand"><div class="brand-kicker">SIE · Exam Prep</div><div class="brand-title">知识强化台</div>';
    html += '<div class="brand-sub">' + totalPoints() + ' 考点 · 12 章' + (DEMO ? ' · DEMO' : '') + '</div></div>';
    html += '<nav class="nav">';
    html += navLink('#/', '总览', '◧', null, r.parts.length === 0);
    html += navLink('#/review', '强化队列', '↻', due, r.parts[0] === 'review');
    html += navLink('#/mistakes', '错题本', '✕', errTotal, r.parts[0] === 'mistakes');
    html += navLink('#/realq', '真题块', '◉', REALQ.length, r.parts[0] === 'realq');
    html += navLink('#/graph', '关联图', '⌗', null, r.parts[0] === 'graph');
    html += navLink('#/nexus', '关系图', '◈', null, r.parts[0] === 'nexus');
    html += navLink('#/terms', '专有名词表', '¶', null, r.parts[0] === 'terms');
    html += navLink('#/agencies', '机构速查', '⚖', null, r.parts[0] === 'agencies');
    html += navLink('#/laws', '法规速查', '§', null, r.parts[0] === 'laws');
    html += '</nav>';
    html += '<div class="rail-label">章节目录</div><div class="ch-list">';
    chapters.forEach(function (ch) {
      var e = chErrCount(ch);
      html += '<a class="ch-item' + (cur === ch.n ? ' on' : '') + '" href="#/ch/' + ch.n + '">' +
        '<span class="n">C' + ch.n + '</span><span class="nm">' + esc(ch.name) + '</span>' +
        (e ? '<span class="cnt">' + e + '</span>' : '') + '</a>';
    });
    html += '</div>';
    if (DEMO) html += '<div style="margin-top:22px;padding:0 10px" class="note">演示模式，数据不写入真实台账。<a href="index.html" style="text-decoration:underline">退出</a></div>';
    html += '</aside>';
    return html;
  }
  function navLink(href, label, ico, badge, on) {
    return '<a href="' + href + '" class="' + (on ? 'on' : '') + '"><span class="ico">' + ico + '</span>' + label +
      (badge ? '<span class="badge">' + badge + '</span>' : '') + '</a>';
  }

  /* ---------------- views ---------------- */
  /* ---------------- 进度导出 / 导入 ---------------- */
  var EXPORT_KEYS = [LS_P, LS_C, LS_D];

  function exportProgress() {
    var data = {};
    EXPORT_KEYS.forEach(function (k) {
      var v = localStorage.getItem(k);
      if (v) data[k] = v;
    });
    var payload = JSON.stringify({
      app: 'sie-exam', v: 1,
      exportedAt: new Date().toISOString(),
      data: data
    }, null, 2);
    var stamp = new Date().toISOString().slice(0, 10);
    var blob = new Blob([payload], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'sie-progress-' + stamp + '.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    flash('已导出进度文件');
  }

  function importProgress(file) {
    var fr = new FileReader();
    fr.onload = function () {
      var obj;
      try { obj = JSON.parse(String(fr.result)); }
      catch (err) { alert('文件解析失败：' + err.message); return; }
      var data = (obj && obj.data) ? obj.data : obj;
      var n = 0;
      EXPORT_KEYS.forEach(function (k) {
        if (!data[k]) return;
        localStorage.setItem(k, typeof data[k] === 'string' ? data[k] : JSON.stringify(data[k]));
        n++;
      });
      if (!n) { alert('文件里没有可导入的进度数据'); return; }
      alert('已导入 ' + n + ' 项进度，页面将刷新');
      location.reload();
    };
    fr.readAsText(file);
  }

  function viewDashboard() {
    var total = totalPoints();
    var mastered = 0, learning = 0;
    chapters.forEach(function (ch) { ch.points.forEach(function (p) { var lv = mastery(p.id); if (lv >= 4) mastered++; else if (lv > 0) learning++; }); });
    var todoIds = roundTodo();
    var due = todoIds.slice(0, 6).map(itemFor);
    var cs = causeStats();
    var causeTotal = MISTAKES.length || 1;

    var html = '<div class="page-head">';
    html += '<div class="crumb">SIE / 总览</div>';
    html += '<h1 class="page-title">今天该补哪一块</h1>';
    html += '<div class="page-sub">按「错误密度 × 官方权重」排序，先修高分值区的漏洞。</div>';
    html += '</div>';

    html += '<div class="stats">';
    html += stat('考点总数', total, '12 章', '');
    html += stat('错题', MISTAKES.length, '累计录入', MISTAKES.length ? 'hot' : '');
    html += stat('本轮剩余', roundTodo().length, '共 ' + round.ids.length + ' 张', roundTodo().length ? 'hot' : 'ok');
    html += stat('已掌握', mastered, '掌握 ' + Math.round(mastered / total * 100) + '%', 'ok');
    html += stat('今日已复习', todayCount(), streakDays() ? '连续 ' + streakDays() + ' 天' : '今天还没开始', todayCount() ? 'ok' : '');
    html += '</div>';

    var d7 = last7();
    var d7max = 1;
    d7.forEach(function (x) { if (x.n > d7max) d7max = x.n; });
    html += '<div class="tile day7"><div class="day7-h">复习进度</div>' + progressBlock(true) +
      '<div class="day7-h" style="margin-top:16px">近 7 天复习量</div><div class="day7-row">';
    d7.forEach(function (x) {
      var h = Math.round(x.n / d7max * 34);
      html += '<div class="day7-col"><div class="day7-n">' + (x.n || '') + '</div>' +
        '<div class="day7-bar"><i style="height:' + (x.n ? Math.max(3, h) : 0) + 'px"></i></div>' +
        '<div class="day7-d">' + dkey(x.t).slice(5) + '</div></div>';
    });
    html += '</div></div>';

    html += '<div class="tile datatool"><div class="day7-h">数据迁移</div>' +
      '<div class="databox">' +
      '<span class="db-note">复习进度保存在当前浏览器。换设备或换域名前先导出，到新地址再导入，否则记录是空的。</span>' +
      '<button class="btn sm" data-dl="1">导出进度</button>' +
      '<label class="btn sm" for="imp-file">导入进度</label>' +
      '<input id="imp-file" type="file" accept="application/json,.json" style="display:none">' +
      '</div></div>';

    /* Mock 战绩 */
    if (MOCKS.length) {
      html += '<div class="section-title">Mock 战绩</div><div class="tile" style="padding:20px 24px">';
      MOCKS.slice().reverse().forEach(function (mk) {
        var mm = Math.floor(mk.seconds / 60), ss = mk.seconds % 60;
        html += '<div class="mk-mock">' +
          '<div class="mk-mock-top"><div><span class="mk-mock-n">Mock #' + mk.n + '</span>' +
          '<span class="mk-mock-d">' + mk.date + (mk.finished ? '' : ' · 未做完') + '</span></div>' +
          '<div class="mk-mock-sc"><b>' + mk.pct + '%</b><span>' + mk.correct + '/' + mk.total +
          ' · 用时 ' + mm + ':' + String(ss).padStart(2, '0') + '</span></div></div>' +
          '<div class="mk-mock-att">' + mkLine(mk) + '</div>';
        mk.sections.forEach(function (sc) {
          var pct = sc.total ? Math.round(sc.correct / sc.total * 100) : 0;
          html += '<div class="mk-sec"><span class="mk-sec-n">Sec ' + sc.sec + ' ' + esc(sc.cn) + '</span>' +
            '<div class="bar" style="flex:1;margin:0"><i style="width:' + pct + '%;background:' + (pct < 70 ? 'var(--red)' : 'var(--green)') + '"></i></div>' +
            '<span class="mk-sec-v">' + pct + '% (' + sc.correct + '/' + sc.total + ')</span></div>';
        });
        if (mk.note) html += '<div class="note" style="margin-top:10px">' + esc(mk.note) + '</div>';
        html += '</div>';
      });
      html += '</div>';
    }

    /* 热力 */
    html += '<div class="section-title">章节热力</div><div class="heat">';
    chapters.forEach(function (ch) {
      var e = chErrCount(ch);
      var cls = e >= 6 ? 'h3' : e >= 3 ? 'h2' : e >= 1 ? 'h1' : '';
      var m = Math.round(chMastery(ch) * 100);
      html += '<a class="heat-cell ' + cls + '" href="#/ch/' + ch.n + '">' +
        '<div class="hc-top"><span class="hc-n">Ch' + ch.n + '</span><span class="hc-w">Sec ' + ch.sec + '</span></div>' +
        '<div class="hc-nm">' + esc(ch.name) + '</div>' +
        '<div class="hc-meta">' + ch.points.length + ' 考点' + (e ? ' · ' + e + ' 错题' : '') + '</div>' +
        '<div class="bar"><i style="width:' + m + '%"></i></div></a>';
    });
    html += '</div>';

    /* 推荐队列 */
    html += '<div class="section-title">下一步 · 优先复习</div><div class="tile">';
    if (!due.length) {
      html += '<div class="q-row"><div class="q-body"><div class="q-title">这一轮已经过完</div><div class="q-meta">去强化队列点「再来一轮」，会按这次的结果重排</div></div></div>';
    } else {
      due.slice(0, 6).forEach(function (x, i) {
        html += '<a class="q-row" href="#/p/' + x.p.id + '">' +
          '<span class="q-idx">' + String(i + 1).padStart(2, '0') + '</span>' +
          '<div class="q-body"><div class="q-title">' + esc(x.p.t) + '</div>' +
          '<div class="q-meta">Ch' + x.ch.n + ' · ' + x.p.id + (x.errs ? ' · 错 ' + x.errs + ' 次' : '') + '</div></div>' +
          pillFor(x.p.id) + '<span class="q-cta">去强化 →</span></a>';
      });
    }
    html += '</div>';
    html += '<div style="margin-top:12px"><a class="btn primary" href="#/review">继续本轮 · 剩 ' + todoIds.length + ' 张</a></div>';

    /* 错因 */
    html += '<div class="section-title">错因分布</div><div class="tile" style="padding:18px 22px">';
    if (!MISTAKES.length) {
      html += '<div class="note">还没有错题记录。把 mock 结果发给我，或在 <code>data/mistakes.js</code> 里按模板补一行。</div>';
    } else {
      Object.keys(CAUSE).forEach(function (k) {
        var n = cs[k] || 0;
        var pct = Math.round(n / causeTotal * 100);
        html += '<div style="display:flex;align-items:center;gap:12px;padding:5px 0">' +
          '<span style="width:76px;font-size:12.5px;color:var(--ink-2)">' + CAUSE[k][0] + '</span>' +
          '<div class="bar" style="flex:1;margin:0"><i style="width:' + pct + '%;background:' + CAUSE[k][1] + '"></i></div>' +
          '<span style="width:44px;text-align:right;font-family:var(--mono);font-size:11.5px;color:var(--muted)">' + n + '</span></div>';
      });
    }
    html += '</div>';
    return html;
  }
  function stat(k, v, s, cls) {
    return '<div class="tile stat ' + cls + '"><div class="k">' + k + '</div><div class="v">' + v + '</div><div class="s">' + s + '</div></div>';
  }

  function viewChapter(n) {
    var ch = chapters.filter(function (c) { return c.n === n; })[0];
    if (!ch) return viewDashboard();
    var html = '<div class="page-head"><div class="crumb"><a href="#/">总览</a> / Ch' + ch.n + '</div></div>';
    html += '<div class="tile ch-head"><div class="top"><div>' +
      '<h1>Ch' + ch.n + ' ' + esc(ch.name) + '</h1>' +
      '<div class="en">' + esc(ch.en) + '</div></div>' +
      '<div>' + pillFor(ch.points[0].id) + '</div></div>' +
      '<div class="ch-facts">' +
      fact('官方位置', ch.part + ' · Section ' + ch.sec) +
      fact('分值权重', ch.weight) +
      fact('考点数', ch.points.length) +
      fact('错题', chErrCount(ch)) +
      fact('原书页码', 'p.' + ch.page) +
      '</div>';
    var cs2 = chStat(ch);
    html += '<div class="pgrs ch-pgrs">' +
      pgrRow('本章掌握度', cs2.sum, ch.points.length * 5, Math.round(cs2.sum / (ch.points.length * 5) * 100) + '%', 'var(--green)') +
      pgrRow('复习覆盖', cs2.seen, ch.points.length, cs2.seen + ' / ' + ch.points.length + ' 个考点', '#8A6A3A') +
      pgrRow('错题处理', cs2.done, cs2.err || 1, cs2.err ? cs2.done + ' / ' + cs2.err + ' 道已解决' : '本章没有错题', 'var(--red)') +
      '</div></div>';

    html += '<div class="section-title">考点</div><div class="tile">';
    ch.points.forEach(function (p) {
      var e = errCount(p.id);
      html += '<a class="pt-row" href="#/p/' + p.id + '">' +
        '<span class="pt-id">' + p.id + '</span>' +
        '<span class="pt-title">' + esc(p.t) + (p.traps && p.traps.length ? '<span class="trap">陷阱</span>' : '') + '</span>' +
        starHtml(p.id) + (e ? '<span class="pill err">错 ' + e + '</span>' : '') + pillFor(p.id) + '</a>';
    });
    html += '</div>';

    if (ch.glossary && ch.glossary.length) {
      html += '<div class="section-title">专有名词表 · ' + ch.glossary.length + ' 条</div>' +
        '<div class="tile">' + glossaryTable(ch.glossary) + '</div>';
    }
    return html;
  }

  function fact(k, v) { return '<div class="fact"><div class="k">' + k + '</div><div class="v">' + esc(v) + '</div></div>'; }

  /* ---------- 术语标注与分节渲染 ---------- */
  function markTerms(text, gl, used, bag) {
    if (!gl || !gl.length) return esc(text);
    if (!used) used = {};
    var order = gl.slice().sort(function (a, b) { return b.cn.length - a.cn.length; });
    var out = '', i = 0;
    while (i < text.length) {
      var hit = null;
      for (var k = 0; k < order.length; k++) {
        var cn = order[k].cn;
        if (cn && text.substr(i, cn.length) === cn) { hit = order[k]; break; }
      }
      if (!hit) { out += esc(text.charAt(i)); i += 1; continue; }
      var tail = text.substr(i + hit.cn.length, 20);
      var dupEn = /^[（(]\s*[A-Za-z]/.test(tail);
      var alias = tail.match(/^（([^（）A-Za-z0-9]{1,10})）/);
      var add = '', skip = 0;
      if (!used[hit.cn]) {
        used[hit.cn] = 1;
        if (bag) bag.push({ cn: hit.cn, en: hit.en, abbr: hit.abbr || '' });
        if (!dupEn) {
          add = '（' + esc(hit.en) + (hit.abbr ? '，' + esc(hit.abbr) : '');
          if (alias) { add += '，' + esc(alias[1]); skip = alias[0].length; }
          add += '）';
        }
      }
      out += '<strong class="term">' + esc(hit.cn) + '</strong>' + add;
      i += hit.cn.length + skip;
    }
    return out;
  }

  function lstBlock(title, items, gl, used, cls, bag) {
    if (!items || !items.length) return '';
    var h = '<div class="block"><div class="block-h">' + title + '</div><ul class="lst ' + (cls || '') + '">';
    items.forEach(function (c) { h += '<li>' + markTerms(c, gl, null, bag) + '</li>'; });
    return h + '</ul></div>';
  }

  function whatBlock(items, gl, used, bag) {
    if (!items || !items.length) return '';
    var h = '<div class="block"><div class="block-h">这是什么</div>', buf = [], groups = [];
    function flush() {
      if (!buf.length) return;
      h += '<ul class="lst what">';
      buf.forEach(function (c) { h += '<li>' + markTerms(c, gl, null, bag) + '</li>'; });
      h += '</ul>';
      buf = [];
    }
    items.forEach(function (it) {
      if (typeof it === 'string') { buf.push(it); return; }
      flush();
      groups.push(it);
      h += '<div class="sub"><div class="sub-h">' + markTerms(it.h, gl, null, bag) + '</div><ul class="lst what">';
      (it.items || []).forEach(function (c) { h += '<li>' + markTerms(c, gl, null, bag) + '</li>'; });
      h += '</ul></div>';
    });
    flush();
    return h + '</div>';
  }

  function pointBody(p, ch) {
    var gl = glFor(ch), used = {}, bag = [];
    var html = whatBlock(p.what || p.core, gl, used, bag) +
      lstBlock('考试怎么考', p.exam, gl, used, 'exam', bag) +
      lstBlock('易错点', p.traps, gl, used, 'traps', bag);
    return html + termListBlock(bag);
  }

  function termListBlock(bag) {
    if (!bag || !bag.length) return '';
    var idx = {}, list = [];
    bag.forEach(function (t) {
      var key = t.en + '|' + (t.abbr || '');
      if (idx[key]) {
        var rec = idx[key];
        if (rec.cn.indexOf(t.cn) < 0) rec.cn += '、' + t.cn;
        return;
      }
      var r = { cn: t.cn, en: t.en, abbr: t.abbr || '' };
      idx[key] = r; list.push(r);
    });
    if (!list.length) return '';
    var h = '<div class="block terms"><div class="block-h">本节术语</div><ul class="lst terms">';
    list.forEach(function (t) {
      h += '<li><strong class="tm-cn">' + esc(t.cn) + '</strong>' +
        '<span class="tm-en">' + esc(t.en) + (t.abbr ? '（' + esc(t.abbr) + '）' : '') + '</span></li>';
    });
    return h + '</ul></div>';
  }

  function glossaryTable(gl) {
    if (!gl || !gl.length) return '';
    var h = '<div class="gloss">';
    gl.forEach(function (t) {
      var key = t.abbr
        ? '<span class="gl-ab">' + esc(t.abbr) + '</span><span class="gl-full">（' + esc(t.en) + '）</span>'
        : '<span class="gl-ab">' + esc(t.en) + '</span>';
      key = '<span class="gl-term">' + key + '</span>';
      h += '<div class="gl-row">' + key +
        '<span class="gl-cn"><span class="gl-col">：</span>' + esc(t.cn) + '</span></div>';
    });
    return h + '</div>';
  }

  function viewTerms() {
    var total = chapters.reduce(function (a, c) { return a + ((c.glossary && c.glossary.length) || 0); }, 0);
    var html = '<div class="page-head"><div class="crumb"><a href="#/">总览</a> / 专有名词表</div>' +
      '<h1 class="page-title">专有名词表</h1>' +
      '<div class="page-sub">共 ' + total + ' 条 · 按章节排列 · 格式：简写（完整英文名称）：中文解释</div></div>';
    if (!total) {
      return '<div class="page-head"><div class="crumb"><a href="#/">总览</a> / 专有名词表</div>' +
        '<h1 class="page-title">专有名词表</h1></div>' +
        '<div class="tile"><div class="mk-card"><div class="note">没有读到术语数据（共 0 条）。' +
        '通常是浏览器缓存了旧版 <code>data/content.js</code>：按 Cmd+Shift+R 强制刷新，或确认页面是通过 http 打开而非 file://。</div></div></div>';
    }
    html += '<div class="tile" style="padding:16px 20px"><div class="gl-nav">';
    chapters.forEach(function (c) {
      if (!c.glossary || !c.glossary.length) return;
      html += '<a class="chip" href="#/ch/' + c.n + '">Ch' + c.n + ' ' + esc(c.name) + ' · ' + c.glossary.length + '</a>';
    });
    html += '</div></div>';
    chapters.forEach(function (c) {
      if (!c.glossary || !c.glossary.length) return;
      html += '<div class="section-title">Ch' + c.n + ' ' + esc(c.name) + ' · ' + c.glossary.length + ' 条</div>' +
        '<div class="tile">' + glossaryTable(c.glossary) + '</div>';
    });
    if (TERMS.length) {
      html += '<div class="section-title">通用金融名词 · ' + TERMS.length + ' 条（跨章生效）</div>' +
        '<div class="tile">' + glossaryTable(TERMS) + '</div>';
    }
    return html;
  }

  var REF_GROUP = { ag: '监管机构', law: '法规', prod: '产品', role: '参与角色' };
  var PROD_CH = { stock: 6, pref: 6, bond: 7, tsy: 7, muni: 8, mf: 9, cef: 9, uit: 9, etf: 9, annuity: 9, dpp: 10, reit: 10, opt: 11, margin: 12 };

  function refHref(r, curId) {
    if (r.kind === 'ag') return '#/agencies?a=' + r.id;
    if (r.kind === 'law') return '#/laws?l=' + r.id;
    if (r.kind === 'role') return '#/nexus';
    if (r.kind === 'prod' && PROD_CH[r.id]) return '#/ch/' + PROD_CH[r.id];
    var rec = REF_IDX[r.id];
    var pts = (rec && rec.o.points) || [];
    var other = pts.filter(function (x) { return x !== curId; });
    return other.length ? '#/p/' + other[0] : '#/nexus';
  }

  function relatedBlock(pid) {
    var list = P2REF[pid];
    if (!list || !list.length) return '';
    var h = '<div class="block rel"><div class="block-h">相关知识</div>';
    ['ag', 'law', 'prod', 'role'].forEach(function (g) {
      var items = list.filter(function (r) { return r.kind === g; });
      if (!items.length) return;
      h += '<div class="rel-row"><span class="rel-k">' + REF_GROUP[g] + '</span><span class="rel-v">' +
        items.map(function (r) {
          var label = esc(r.cn);
          if (r.en) {
            label += '<span class="rel-en">（' + esc(r.en) + (r.abbr ? '，' + esc(r.abbr) : '') + '）</span>';
          } else if (r.abbr) {
            label = '<span class="rel-ab">' + esc(r.abbr) + '</span> ' + esc(r.cn);
          }
          return '<a class="ref-link k-' + r.kind + '" href="' + refHref(r, pid) + '">' + label + '</a>';
        }).join('<span class="ref-sep">、</span>') + '</span></div>';
    });
    return h + '</div>';
  }

  function viewPoint(id, back, bl) {
    var rec = pointIndex[id];
    if (!rec) return viewDashboard();
    var p = rec.p, ch = rec.ch;
    var mks = MISTAKES.filter(function (m) { return m.point === id; });
    var fi = FLAT.indexOf(p.id);
    var prevId = fi > 0 ? FLAT[fi - 1] : null;
    var nextId = (fi >= 0 && fi < FLAT.length - 1) ? FLAT[fi + 1] : null;
    var prev = prevId ? pointIndex[prevId].p : null, next = nextId ? pointIndex[nextId].p : null;

    var ci = ch.points.indexOf(p);
    var cPrev = ci > 0 ? ch.points[ci - 1].id : null;
    var cNext = (ci >= 0 && ci < ch.points.length - 1) ? ch.points[ci + 1].id : null;
    var psOpts = ch.points.map(function (x) {
      var xe = errCount(x.id);
      return '<option value="' + x.id + '"' + (x.id === p.id ? ' selected' : '') + '>' +
        x.id + ' · ' + esc(x.t) + (xe ? ' · 错 ' + xe : '') + '</option>';
    }).join('');

    var backBar = back
      ? '<div class="rq-backbar"><a href="' + esc(back) + '">← ' + esc(bl || '返回真题块') + '</a>' +
        '<span class="rq-backhint">返回后筛选与位置都保留</span></div>'
      : '';
    var qSuffix = back
      ? '?back=' + encodeURIComponent(back) + '&bl=' + encodeURIComponent(bl || '')
      : '';

    var html = '<div class="page-head">';
    html += '<div class="crumb"><a href="#/">总览</a> / <a href="#/ch/' + ch.n + '">Ch' + ch.n + ' ' + esc(ch.name) + '</a> / ' + p.id + '</div>';
    html += backBar;
    html += '</div>';

    /* 本章考点切换条：嵌在知识卡顶部的章节索引，宽度随卡片，吸顶不超出正文 */
    var sw = '';
    sw += '<div class="pt-switch">';
    sw += '<a class="ps-ch" href="#/ch/' + ch.n + '" title="返回 Ch' + ch.n + ' 章节页">' +
      '<span class="ps-k">Ch' + ch.n + '</span><span class="ps-nm">' + esc(ch.name) + '</span></a>';
    sw += '<div class="ps-ctl">';
    sw += '<button type="button" class="ps-pick" data-ps-toggle aria-haspopup="listbox" aria-expanded="false" aria-label="展开本章考点列表">' +
      '<span class="ps-id">' + p.id + '</span><span class="ps-t">' + esc(p.t) + '</span>' +
      '<svg class="ps-chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
      '</button>';
    sw += '<span class="ps-pos" aria-label="本章第 ' + (ci + 1) + ' 个，共 ' + ch.points.length + ' 个">' + (ci + 1) + ' / ' + ch.points.length + '</span>';
    sw += cPrev
      ? '<a class="ps-arrow" href="#/p/' + cPrev + qSuffix + '" aria-label="本章上一个考点" title="本章上一个：' + cPrev + '"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M7.5 2.5 4 6l3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg></a>'
      : '<span class="ps-arrow off" aria-disabled="true"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M7.5 2.5 4 6l3.5 3.5" fill="none" stroke="#B8B0A2" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
    sw += cNext
      ? '<a class="ps-arrow" href="#/p/' + cNext + qSuffix + '" aria-label="本章下一个考点" title="本章下一个：' + cNext + '"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 2.5 8 6l-3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg></a>'
      : '<span class="ps-arrow off" aria-disabled="true"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 2.5 8 6l-3.5 3.5" fill="none" stroke="#B8B0A2" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
    sw += '</div>';
    sw += '<div class="ps-pop" role="listbox" aria-label="本章考点">';
    sw += '<div class="ps-pop-h"><span>Ch' + ch.n + ' · 本章考点</span><span class="ps-pop-c">' + ch.points.length + ' 个</span></div>';
    sw += '<div class="ps-pop-list">';
    ch.points.forEach(function (x) {
      var xe = errCount(x.id);
      var cur = x.id === p.id;
      sw += '<a class="ps-item' + (cur ? ' on' : '') + '" role="option" aria-selected="' + (cur ? 'true' : 'false') + '" href="#/p/' + x.id + qSuffix + '">' +
        '<span class="ps-dot"></span>' +
        '<span class="ps-i-id">' + x.id + '</span>' +
        '<span class="ps-i-t">' + esc(x.t) + '</span>' +
        starHtml(x.id) +
        (xe ? '<span class="pill err">错 ' + xe + '</span>' : '') +
        '</a>';
    });
    sw += '</div></div>';
    sw += '</div>';

    html += '<div class="point-wrap"><div>';
    html += '<div class="tile card">' + sw + '<div class="id">' + p.id + ' · Ch' + ch.n + ' · 原书 p.' + ch.page + '</div>';
    html += '<h2>' + esc(p.t) + ' ' + starHtml(p.id) + '</h2>';
    if (p.en) html += '<div class="pt-en">' + esc(p.en) + (p.aka && p.aka.length ? ' · ' + esc(p.aka.slice(0, 3).join(' / ')) : '') + '</div>';
    html += pointBody(p, ch);
    html += relatedBlock(p.id);
    html += '<div class="acts nav-acts">';
    html += prev
      ? '<a class="btn navside prev" href="#/p/' + prev.id + qSuffix + '" title="' + esc(prev.t) + '">← 上一个</a>'
      : '<span class="btn navside prev nav-off" aria-disabled="true">← 上一个</span>';
    html += '<div class="grades">';
    html += '<button class="btn g0" data-grade="0" data-id="' + p.id + '">忘了<span class="rev-key">1</span></button>';
    html += '<button class="btn g1" data-grade="1" data-id="' + p.id + '">模糊<span class="rev-key">2</span></button>';
    html += '<button class="btn g2" data-grade="2" data-id="' + p.id + '">记住了<span class="rev-key">3</span></button>';
    html += '</div>';
    html += next
      ? '<a class="btn navside next" href="#/p/' + next.id + qSuffix + '" title="' + esc(next.t) + '">下一个 →</a>'
      : '<span class="btn navside next nav-off" aria-disabled="true">下一个 →</span>';
    html += '</div>';
    if (back) html += '<div class="rq-backrow"><a class="mini-btn" href="' + esc(back) + '">← ' + esc(bl || '返回真题块') + '</a></div>';
    html += '</div></div>';

    html += '<div class="side">';
    html += '<div class="tile"><h3>关联错题 · ' + mks.length + '</h3>';
    if (!mks.length) html += '<div class="empty-mini">这个考点还没错题记录。做完 mock 后补进来，图谱才会变准。</div>';
    else mks.forEach(function (m) {
      html += '<div class="mk"><div class="q">' + esc(m.q) + ' · ' + esc(m.date || '') + ' · ' + (CAUSE[m.cause] ? CAUSE[m.cause][0] : m.cause) + '</div>';
      if (m.stem) html += '<div class="stem">' + esc(m.stem) + '</div>';
      html += '<div class="ans">你选 <b>' + esc(m.mine) + '</b> · 答案 ' + esc(m.answer) + '</div>';
      if (m.why) html += '<div class="why">' + esc(m.why) + '</div>';
      html += '</div>';
    });
    html += '</div>';
    html += '<div class="tile"><h3>当前状态</h3>' + pillFor(p.id) +
      '<div class="empty-mini" style="margin-top:8px">' +
      (progress[p.id] ? '已复习 ' + progress[p.id].seen + ' 次 · 下次 ' + new Date(progress[p.id].due).toLocaleDateString('zh-CN') : '尚未复习') +
      '</div></div>';
    html += '</div></div>';
    return html;
  }

  function viewMistakes(filterCh, filterCause, onlyOpen) {
    var list = MISTAKES.slice();
    if (filterCh) list = list.filter(function (m) { return pointIndex[m.point] && pointIndex[m.point].ch.n === filterCh; });
    if (filterCause) list = list.filter(function (m) { return m.cause === filterCause; });
    if (onlyOpen) list = list.filter(function (m) { return !cleared[m.id]; });

    var html = '<div class="page-head"><div class="crumb"><a href="#/">总览</a> / 错题本</div>' +
      '<div style="display:flex;align-items:flex-end;justify-content:space-between;gap:16px;flex-wrap:wrap">' +
      '<div><h1 class="page-title">错题本</h1><div class="page-sub">' + MISTAKES.length + ' 道 · 点进考点可直接强化</div></div>' +
      '<a class="btn" href="#/graph">知识点关联图 →</a></div></div>';

    if (!MISTAKES.length) {
      html += '<div class="tile" style="padding:34px 30px"><div class="rev-done"><div class="big">还没有错题</div>' +
        '<div class="sub">第一次 mock 后，把错题发我，我按考点编号录入。</div></div>' +
        '<div class="note" style="max-width:520px;margin:0 auto">先想看看这个站点怎么用？打开 <a href="index.html?demo=1" style="text-decoration:underline;color:var(--red)">演示模式</a>，里面有 8 道样例错题。</div></div>';
      return html;
    }

    html += '<div class="filters">';
    html += chip('全部章节', '#/mistakes' + qsFor(null, filterCause, onlyOpen), !filterCh);
    chapters.forEach(function (ch) {
      if (!chErrCount(ch)) return;
      html += chip('Ch' + ch.n, '#/mistakes' + qsFor(ch.n, filterCause, onlyOpen), filterCh === ch.n);
    });
    html += '</div>';

    html += '<div class="filters">';
    html += chip('全部错因', '#/mistakes' + qsFor(filterCh, null, onlyOpen), !filterCause);
    Object.keys(CAUSE).forEach(function (k) {
      var n = MISTAKES.filter(function (m) { return m.cause === k; }).length;
      if (!n) return;
      html += chip(CAUSE[k][0] + '<span class="c">' + n + '</span>', '#/mistakes' + qsFor(filterCh, k, onlyOpen), filterCause === k);
    });
    html += chip('只看未解决', '#/mistakes' + qsFor(filterCh, filterCause, !onlyOpen), onlyOpen);
    html += '</div>';

    html += '<div class="tile">';
    if (!list.length) html += '<div class="mk-card"><div class="note">这个筛选下没有题。</div></div>';
    list.forEach(function (m) {
      var rec = pointIndex[m.point];
      var done = !!cleared[m.id];
      html += '<div class="mk-card ' + (done ? 'done' : '') + '"><div class="mk-top">' +
        '<span class="mk-qid">' + esc(m.id) + '</span>' +
        (rec ? '<a class="pill ghost" href="#/p/' + m.point + '">' + m.point + ' ' + esc(rec.p.t) + '</a>' : '<span class="pill">考点未映射</span>') +
        '<span class="pill" style="color:' + (CAUSE[m.cause] ? CAUSE[m.cause][1] : 'inherit') + '">' + (CAUSE[m.cause] ? CAUSE[m.cause][0] : m.cause) + '</span>' +
        (rec ? '<span style="margin-left:auto">' + pillFor(m.point) + '</span>' : '') + '</div>';
      if (m.stem) html += '<div class="mk-stem">' + esc(m.stem) + '</div>';
      if (m.stemCn) html += '<div class="mk-stem-cn">' + esc(m.stemCn) + '</div>';
      html += '<div class="mk-ansline"><span class="mine">你选 ' + esc(m.mine) + '</span><span>答案 ' + esc(m.answer) + '</span>' +
        (rec ? '<span>Ch' + rec.ch.n + ' · p.' + rec.ch.page + '</span>' : '') + '</div>';
      if (m.why) html += '<div class="mk-why">' + esc(m.why) + '</div>';
      html += '<div class="mk-acts">' +
        (rec ? '<a class="mini-btn" href="#/p/' + m.point + '">去强化这个考点</a>' : '') +
        '<button class="mini-btn ' + (done ? 'done' : '') + '" data-clear="' + esc(m.id) + '">' + (done ? '✓ 已解决' : '标记已解决') + '</button>' +
        '</div></div>';
    });
    html += '</div>';
    return html;
  }
  function chip(label, href, on) { return '<a class="chip ' + (on ? 'on' : '') + '" href="' + href + '">' + label + '</a>'; }
  function qsFor(ch, cause, open) {
    var p = [];
    if (ch) p.push('ch=' + ch);
    if (cause) p.push('cause=' + cause);
    if (open) p.push('open=1');
    return p.length ? '?' + p.join('&') : '';
  }

  /* ---------------- review ---------------- */
  var session = null;

  function viewReview() {
    ensureRound(false);
    var todoN = roundTodo().length, totalN = round.ids.length, doneN = totalN - todoN;
    var weak = [];
    chapters.forEach(function (ch) { ch.points.forEach(function (p) { if (errCount(p.id) > 0) weak.push({ p: p, ch: ch, errs: errCount(p.id) }); }); });
    weak.sort(function (a, b) { return b.errs - a.errs; });

    var html = '<div class="page-head"><div class="crumb"><a href="#/">总览</a> / 强化队列</div>' +
      '<h1 class="page-title">强化队列</h1>' +
      '<div class="page-sub">一轮 = 148 个考点各过一遍。过完这一轮才按结果重排，所以任何时候停下都能接着看。</div></div>';

    html += '<div class="stats" style="margin-bottom:18px">' +
      stat('本轮剩余', todoN, '共 ' + totalN + ' 张', todoN ? 'hot' : 'ok') +
      stat('本轮已完成', doneN, totalN ? Math.round(doneN / totalN * 100) + '%' : '0%', '') +
      stat('有错题的考点', weak.length, '优先处理', '') +
      stat('今日已学', todayCount(), streakDays() ? '连续 ' + streakDays() + ' 天' : '今天还没开始', todayCount() ? 'ok' : '') +
      '</div>';

    html += '<div class="tile" style="padding:30px">' + progressBlock(true) +
      '<div class="rev-done" style="padding:10px">' +
      '<div class="big">' + todoN + ' 张待过（本轮共 ' + totalN + '）</div>' +
      '<div class="sub">顺序：没学过的最先 → 错过题的 → 星级低的 → 高分值章节。走完一轮才重排。</div>' +
      '<div class="rev-acts" style="margin-top:22px">' +
      (todoN
        ? '<a class="btn primary" href="#/review/play">继续（剩 ' + todoN + '）</a>'
        : '<a class="btn primary" href="#" data-newround="1">本轮已完成 · 再来一轮</a>') +
      '<a class="btn" href="#" data-newround="1">重新开始一轮</a>' +
      '</div></div></div>';

    if (weak.length) {
      html += '<div class="section-title">错误最多的考点</div><div class="tile">';
      weak.slice(0, 8).forEach(function (x, i) {
        html += '<a class="q-row" href="#/p/' + x.p.id + '"><span class="q-idx">' + String(i + 1).padStart(2, '0') + '</span>' +
          '<div class="q-body"><div class="q-title">' + esc(x.p.t) + '</div><div class="q-meta">Ch' + x.ch.n + ' · ' + x.p.id + ' · 错 ' + x.errs + ' 次</div></div>' +
          pillFor(x.p.id) + '</a>';
      });
      html += '</div>';
    }
    return html;
  }

  function itemFor(id) {
    var o = pointIndex[id];
    return { id: id, p: o.p, ch: o.ch, errs: errCount(id), due: isDue(id) };
  }

  var peekId = null;
  function ensureSession() { ensureRound(false); }
  function startSession() { ensureRound(false); location.hash = '#/review/play'; }

  function viewPlay() {
    ensureRound(false);
    var ids = roundTodo();
    var total = round.ids.length, doneN = total - ids.length;
    var peek = (peekId && pointIndex[peekId]) ? peekId : null;

    if (!ids.length && !peek) {
      return '<div class="rev-stage"><div class="tile rev-done"><div class="big">这一轮 ' + total + ' 张全部过完了</div>' +
        '<div class="sub">下一轮按这一轮的结果重排：错了的、忘了的排前面，已经稳的排后面。</div>' +
        '<div class="rev-acts"><a class="btn primary" href="#" data-newround="1">再来一轮</a>' +
        '<a class="btn" href="#/review">回到队列</a></div></div></div>';
    }

    var curId = peek || ids[0];
    var cur = itemFor(curId);
    var isDone = peek ? true : false;
    var pct = Math.round(doneN / total * 100);
    var html = '<div class="rev-stage"><div class="rev-bar"><span>本轮 ' + (doneN + (peek ? 0 : 1)) + ' / ' + total + '</span>' +
      '<div class="track"><i style="width:' + pct + '%"></i></div>' +
      '<span>剩余 ' + ids.length + '</span></div>';

    html += '<div class="rev-card">';
    html += '<div class="rc-ch">Ch' + cur.ch.n + ' · ' + cur.p.id + ' · ' + esc(cur.ch.name) + ' ' + starHtml(cur.p.id) + '</div>';
    html += '<div class="rc-body">' + pointBody(cur.p, cur.ch) + relatedBlock(cur.p.id);
    if (cur.errs) html += '<div class="note" style="margin-top:14px">这个考点累计错 ' + cur.errs + ' 次。</div>';
    html += '</div></div>';

    var pv = prevDone(curId);
    html += '<div class="acts nav-acts">' +
      (pv ? '<button class="btn navside prev" data-peek="' + pv + '">← 上一个</button>'
          : '<span class="btn navside prev nav-off" aria-disabled="true">← 上一个</span>') +
      '<div class="grades">' +
      '<button class="btn g0" data-grade="0" data-id="' + cur.id + '">忘了<span class="rev-key">1</span></button>' +
      '<button class="btn g1" data-grade="1" data-id="' + cur.id + '">模糊<span class="rev-key">2</span></button>' +
      '<button class="btn g2" data-grade="2" data-id="' + cur.id + '">记住了<span class="rev-key">3</span></button>' +
      '</div>' +
      '<button class="btn navside next" data-next="' + cur.id + '"' +
        (isDone ? ' title="回到本轮"' : ' title="跳过这张，本轮不再出现"') + '>下一个 →</button>' +
      '</div>';
    html += '</div>';
    return html;
  }

  /* ---------------- search ---------------- */
  function viewSearch(q) {
    var kw = (q || '').toLowerCase();
    var hits = [];
    chapters.forEach(function (ch) {
      ch.points.forEach(function (p) {
        var bodyTxt = (p.what || p.core).map(function (x) { return typeof x === 'string' ? x : x.h + ' ' + x.items.join(' '); }).join(' ');
        var bodyLow = bodyTxt.toLowerCase() + ' ' + p.t.toLowerCase();
        var terms = (ch.glossary || []).filter(function (t) {
          return bodyLow.indexOf(t.cn.toLowerCase()) >= 0 ||
            (t.abbr && bodyLow.indexOf(t.abbr.toLowerCase()) >= 0) ||
            bodyLow.indexOf(t.en.toLowerCase()) >= 0;
        }).map(function (t) { return t.cn + ' ' + t.en + ' ' + t.abbr; }).join(' ');
        var hay = (p.id + ' ' + p.t + ' ' + (p.en || '') + ' ' + ((p.aka || []).join(' ')) + ' ' + bodyTxt + ' ' + (p.exam || []).join(' ') +
          ' ' + (p.traps || []).join(' ') + ' ' + terms).toLowerCase();
        if (hay.indexOf(kw) >= 0) hits.push({ p: p, ch: ch });
      });
    });
    var html = '<div class="page-head"><div class="crumb"><a href="#/">总览</a> / 搜索</div>' +
      '<h1 class="page-title">「' + esc(q) + '」</h1><div class="page-sub">' + hits.length + ' 个考点命中</div></div>';
    html += '<div class="tile">';
    if (!hits.length) html += '<div class="mk-card"><div class="note">没有命中。试试点名（如 margin、wash sale、529）或考点编号。</div></div>';
    hits.forEach(function (x) {
      html += '<a class="pt-row" href="#/p/' + x.p.id + '"><span class="pt-id">' + x.p.id + '</span>' +
        '<span class="pt-title">' + esc(x.p.t) + '</span><span class="pill ghost">Ch' + x.ch.n + '</span>' + pillFor(x.p.id) + '</a>';
    });
    html += '</div>';
    return html;
  }

  /* ---------------- 关系图 / 速查表 ---------------- */
  var AGENCIES = (window.SIE_AGENCIES || []);
  var LAWS = (window.SIE_LAWS || []);
  var PRODUCTS = (window.SIE_PRODUCTS || []);
  var ROLES = (window.SIE_ROLES || []).slice();
  var REF_IDX = {};
  AGENCIES.forEach(function (a) { REF_IDX[a.id] = { kind: 'ag', o: a }; });
  LAWS.forEach(function (l) { REF_IDX[l.id] = { kind: 'law', o: l }; });
  PRODUCTS.forEach(function (p) { REF_IDX[p.id] = { kind: 'prod', o: p }; });
  ROLES.forEach(function (r) { REF_IDX[r.id] = { kind: 'role', o: r }; });

  // 机构 / 法规 / 产品 / 角色的名称也参与正文标注：这些是跨章通用的高频考点词
  var REF_GL = [];
  [AGENCIES, LAWS, PRODUCTS, ROLES].forEach(function (list) {
    (list || []).forEach(function (x) {
      var base = (x.cn || '').split('（')[0];
      if (base && x.en) REF_GL.push({ cn: base, en: x.en, abbr: x.abbr || '' });
      (x.aliases || []).forEach(function (a) {
        if (a && x.en) REF_GL.push({ cn: a, en: x.en, abbr: x.abbr || '' });
      });
    });
  });

  var TERMS = (window.SIE_TERMS || []).slice();

  /* 全库术语并集：任何一章定义过的词，在任何一章的正文里都能被标注 */
  var GL_ALL = [];
  (function () {
    var seen = {};
    chapters.forEach(function (c) {
      (c.glossary || []).forEach(function (g) {
        if (!seen[g.cn]) { seen[g.cn] = 1; GL_ALL.push(g); }
      });
    });
  })();

  function glFor(ch) {
    var base = (ch && ch.glossary) || [];
    var have = {};
    base.forEach(function (g) { have[g.cn] = 1; });
    var extra = GL_ALL.filter(function (g) { return !have[g.cn]; });
    return base.concat(extra, REF_GL, TERMS);
  }

  var P2REF = {};
  function addRefs(list, kind) {
    list.forEach(function (x) {
      (x.points || []).forEach(function (pid) {
        (P2REF[pid] = P2REF[pid] || []).push({ kind: kind, id: x.id, cn: x.cn, en: x.en || '', abbr: x.abbr || '' });
      });
    });
  }
  addRefs(AGENCIES, 'ag'); addRefs(LAWS, 'law'); addRefs(PRODUCTS, 'prod'); addRefs(ROLES, 'role');

  // 从考点正文里补出未手工标注的机构与法规关联
  var PT_TEXT = {};
  chapters.forEach(function (c) {
    c.points.forEach(function (p) {
      PT_TEXT[p.id] = [p.t].concat(p.what || p.core || [], p.exam || [], p.traps || []).join(' ');
    });
  });
  function deriveRefs(list, kind) {
    list.forEach(function (x) {
      var re = x.abbr && x.abbr.length >= 3
        ? new RegExp('(^|[^A-Za-z0-9])' + x.abbr.replace(/[+]/g, '\\+').replace(/-/g, '\\-') + '($|[^A-Za-z0-9])')
        : null;
      Object.keys(PT_TEXT).forEach(function (pid) {
        var t = PT_TEXT[pid], hit = false;
        if (re && re.test(t)) hit = true;
        if (!hit && x.cn && x.cn.length >= 3 && t.indexOf(x.cn) >= 0) hit = true;
        if (!hit && x.year && t.indexOf(String(x.year)) >= 0) hit = true;
        if (!hit) return;
        var arr = P2REF[pid] = P2REF[pid] || [];
        for (var i = 0; i < arr.length; i++) if (arr[i].id === x.id) return;
        arr.push({ kind: kind, id: x.id, cn: x.cn, en: x.en || '', abbr: x.abbr || '' });
      });
    });
  }
  deriveRefs(AGENCIES, 'ag');
  deriveRefs(LAWS, 'law');

  // 章节级关联：该章讲的产品与主要参与者
  var CH_REF = {
    5: ['issuer', 'underwriter', 'syndicate'],
    6: ['stock', 'pref'],
    7: ['bond', 'tsy'],
    8: ['muni', 'msrb'],
    9: ['mf', 'cef', 'uit', 'etf', 'annuity', 'board'],
    10: ['dpp', 'reit', 'lp', 'gp'],
    11: ['opt', 'marketmaker'],
    12: ['margin', 'bd', 'rr', 'custodian'],
    13: ['fed'],
    14: ['bd', 'exchange', 'ats', 'clearing', 'transfer'],
    15: ['irs', 'dol'],
    16: ['sec', 'finra', 'sro']
  };
  chapters.forEach(function (c) {
    var ids = CH_REF[c.n] || [];
    c.points.forEach(function (p) {
      ids.forEach(function (rid) {
        var rec = REF_IDX[rid]; if (!rec) return;
        var arr = P2REF[p.id] = P2REF[p.id] || [];
        for (var i = 0; i < arr.length; i++) if (arr[i].id === rid) return;
        arr.push({ kind: rec.kind, id: rid, cn: rec.o.cn, en: rec.o.en || '', abbr: rec.o.abbr || '' });
      });
    });
  });

  function navBtns(graph) {
    return '<div class="nx-bar">' +
      '<button class="btn sm" data-nav="back" title="返回上一页">← 后退</button>' +
      '<button class="btn sm" data-nav="forward" title="前进到下一页">前进 →</button>' +
      (graph ? '<button class="btn sm" data-nav="reset" title="重新排布图形">重置视图</button>' +
        '<span class="nx-hint">点节点跳转 · 拖动平移 · 滚轮缩放</span>' : '') +
      '</div>';
  }

  function viewNexus() {
    var html = '<div class="page-head"><div class="crumb"><a href="#/">总览</a> / 关系图</div>' +
      '<h1 class="page-title">机构 · 法规 · 产品 · 角色 关系图</h1>' +
      '<div class="page-sub">' + AGENCIES.length + ' 个监管主体 · ' + LAWS.length + ' 部法规 · ' +
      PRODUCTS.length + ' 类产品 · ' + ROLES.length + ' 个参与角色。点任意节点进入对应条目。</div></div>';
    html += navBtns(true);
    html += '<div class="nx-wrap"><canvas id="nx-canvas"></canvas><div id="nx-tip" class="nx-tip"></div></div>';
    html += '<div class="nx-legend">' +
      '<span><i style="background:#2C6353"></i>监管机构</span>' +
      '<span><i style="background:#B03A2B"></i>法规</span>' +
      '<span><i style="background:#8A6A3A"></i>产品</span>' +
      '<span><i style="background:#3F5C7A"></i>参与角色</span>' +
      '<span class="note">连线表示「谁制定 / 谁执行 / 管什么 / 谁参与」· 可拖动节点、滚轮缩放</span></div>';
    return html;
  }

  function linkChips(ids) {
    var out = [];
    (ids || []).forEach(function (id) {
      var r = REF_IDX[id]; if (!r) return;
      var href = r.kind === 'ag' ? '#/agencies?a=' + encodeURIComponent(id)
        : r.kind === 'law' ? '#/laws?l=' + encodeURIComponent(id)
        : (r.o.points && r.o.points[0] ? '#/p/' + r.o.points[0] : '#/terms');
      out.push('<a class="ref-link" href="' + href + '">' + esc(r.o.cn) + '</a>');
    });
    return out.join('<span class="ref-sep">、</span>');
  }

  function viewAgencies(sel) {
    var html = '<div class="page-head"><div class="crumb"><a href="#/">总览</a> / 机构速查</div>' +
      '<h1 class="page-title">监管机构速查</h1>' +
      '<div class="page-sub">谁会管你、管到哪一步、哪一步不归它管。</div></div>';
    html += navBtns();
    html += '<div class="tile"><table class="ref-tbl"><thead><tr>' +
      '<th style="width:20%">机构</th><th style="width:26%">职责</th><th style="width:22%">能做什么</th>' +
      '<th style="width:18%">不管什么</th><th style="width:14%">依据法规</th></tr></thead><tbody>';
    AGENCIES.forEach(function (a) {
      html += '<tr id="ag-' + a.id + '"' + (sel === a.id ? ' class="ref-on"' : '') + '>' +
        '<td data-label="机构"><b>' + esc(a.cn) + '</b><div class="ref-sub">' + esc(a.abbr || '') +
        (a.abbr ? ' · ' : '') + esc(a.en) + '</div><div class="ref-kind">' + esc(a.kind) + '</div></td>' +
        '<td data-label="职责">' + esc(a.duty) + '</td>' +
        '<td data-label="能做什么">' + esc(a.powers) + '</td>' +
        '<td data-label="不管什么">' + esc(a.limits) + '</td>' +
        '<td data-label="依据法规">' + linkChips(a.laws) + '</td></tr>';
    });
    html += '</tbody></table></div>';
    return html;
  }

  function viewLaws(sel) {
    var html = '<div class="page-head"><div class="crumb"><a href="#/">总览</a> / 法规速查</div>' +
      '<h1 class="page-title">法规速查</h1>' +
      '<div class="page-sub">每部法规管什么、核心要求是什么、谁来执行。</div></div>';
    html += navBtns();
    html += '<div class="tile"><table class="ref-tbl"><thead><tr>' +
      '<th style="width:19%">法规</th><th style="width:23%">管什么</th><th style="width:31%">核心要求</th>' +
      '<th style="width:11%">执行机构</th><th style="width:16%">适用产品</th></tr></thead><tbody>';
    LAWS.forEach(function (l) {
      var ag = REF_IDX[l.agency];
      html += '<tr id="law-' + l.id + '"' + (sel === l.id ? ' class="ref-on"' : '') + '>' +
        '<td data-label="法规"><b>' + esc(l.cn) + '</b><div class="ref-sub">' + esc(l.en) +
        (l.year ? ' · ' + l.year : '') + '</div></td>' +
        '<td data-label="管什么">' + esc(l.goal) + '</td>' +
        '<td data-label="核心要求">' + esc(l.content) + '</td>' +
        '<td data-label="执行机构">' + (ag ? '<a class="chip" href="#/agencies?a=' + encodeURIComponent(l.agency) + '">' + esc(ag.o.cn) + '</a>' : '—') + '</td>' +
        '<td data-label="适用产品">' + linkChips(l.products) + '</td></tr>';
    });
    html += '</tbody></table></div>';
    return html;
  }

  /* ---------------- 真题块 ---------------- */
  function realqSecs() {
    var out = [];
    REALQ.forEach(function (q) { if (out.indexOf(q.sec) < 0) out.push(q.sec); });
    return out;
  }
  /* 一条真题可能对应多个考点：优先取 points 数组，兼容老的单个 point */
  function realqPoints(q) {
    var ids = (q.points && q.points.length) ? q.points.slice() : (q.point ? [q.point] : []);
    return ids;
  }
  function realqQs(sec) {
    var p = [];
    if (sec) p.push('sec=' + encodeURIComponent(sec));
    return p;
  }
  function viewRealq(secFilter) {
    var list = REALQ.slice();
    if (secFilter) list = list.filter(function (q) { return q.sec === secFilter; });
    var noPoint = REALQ.filter(function (q) { return !realqPoints(q).length; }).length;

    var html = '<div class="page-head"><div class="crumb"><a href="#/">总览</a> / 真题块</div>' +
      '<div style="display:flex;align-items:flex-end;justify-content:space-between;gap:16px;flex-wrap:wrap">' +
      '<div><h1 class="page-title">真题块</h1><div class="page-sub">' + REALQ.length +
      ' 道回忆版真题 → 考点归位 · 只给题眼与考点，不复述选项</div></div>' +
      '<a class="btn" href="#/mistakes">错题本 →</a></div></div>';

    if (!REALQ.length) {
      html += '<div class="tile" style="padding:34px 30px"><div class="note">还没有真题数据：把同学回忆的真题发我，我按考点编号录入 <code>data/realq.js</code>。</div></div>';
      return html;
    }

    html += '<div class="note" style="margin-bottom:14px">来源：同学回忆版真题整理（飞书 docx）。这里只保留「这道题考哪」——题眼一句话 + 对应考点，题干与选项不复述。<code>注：</code> 标记的是官方口径与教材不一致的地方，考试按教材答。' +
      (noPoint ? ' 另有 ' + noPoint + ' 条没能对上考点。' : '') + '</div>';

    html += '<div class="filters">';
    html += chip('全部主题', '#/realq', !secFilter);
    realqSecs().forEach(function (s) {
      var n = REALQ.filter(function (q) { return q.sec === s; }).length;
      html += chip(esc(s) + '<span class="c">' + n + '</span>', '#/realq' + (realqQs(s).length ? '?' + realqQs(s).join('&') : ''), secFilter === s);
    });
    html += '</div>';

    var selfUrl = '#/realq' + (secFilter ? '?' + realqQs(secFilter).join('&') : '');

    html += '<div class="tile">';
    if (!list.length) html += '<div class="mk-card"><div class="note">这个主题下没有题。</div></div>';

    /* 考点完全相同的题合并成一张卡：题一一列，考点标签共用（子集关系不算相同，不合并） */
    var groups = [], byKey = {};
    list.forEach(function (q) {
      var ids = realqPoints(q);
      var key = ids.length ? ids.slice().sort().join('|') : '_none';
      if (!byKey[key]) { byKey[key] = { ids: ids, items: [] }; groups.push(byKey[key]); }
      byKey[key].items.push(q);
    });

    groups.forEach(function (g) {
      var ids = g.ids, first = g.items[0].id;
      var secs = {};
      g.items.forEach(function (q) { secs[q.sec] = 1; });
      var mixedSec = Object.keys(secs).length > 1;
      var backUrl = selfUrl + (selfUrl.indexOf('?') > 0 ? '&' : '?') + 'focus=' + first;
      var blText = '返回真题块 · ' + first;

      html += '<div class="mk-card rq-card rq-grp' + (g.items.length > 1 ? ' merged' : '') + '">';

      /* 先题后考点：题行在上，考点标签收在卡尾 */
      html += '<div class="rq-list">';
      g.items.forEach(function (q) {
        html += '<div class="rq-row" id="rq-' + esc(q.id) + '">' +
          '<span class="rq-no">' + esc(q.id) + '</span>' +
          '<div class="rq-body">' +
            '<div class="rq-t">' + esc(q.ask) + '</div>' +
            (q.note ? '<div class="rq-note">注：' + esc(q.note) + '</div>' : '') +
            (mixedSec ? '<div class="rq-sec-inline">' + esc(q.sec) + '</div>' : '') +
          '</div>' +
          '</div>';
      });
      html += '</div>';

      /* 卡尾：考点标签（点哪个进哪个）+ 题数 + 主题 */
      html += '<div class="rq-foot">';
      if (ids.length) {
        ids.forEach(function (pid) {
          var rec = pointIndex[pid];
          if (!rec) {
            html += '<span class="pill">' + esc(pid) + '（未收录）</span>';
            return;
          }
          var goHref = '#/p/' + pid + '?back=' + encodeURIComponent(backUrl) + '&bl=' + encodeURIComponent(blText);
          var goData = ' data-rq-go data-rq-point="' + esc(pid) + '" data-rq-back="' + esc(backUrl) + '" data-rq-bl="' + esc(blText) + '"';
          html += '<a class="pill ghost rq-pill" href="' + goHref + '"' + goData + ' title="Ch' + rec.ch.n + ' · p.' + rec.ch.page + '">' +
            pid + ' ' + esc(rec.p.t) + '</a>';
        });
      } else {
        html += '<span class="pill">考点未映射</span>';
      }
      html += '<span class="rq-grp-n">' + g.items.length + ' 道</span>';
      if (!mixedSec) html += '<span class="rq-sec">' + esc(g.items[0].sec) + '</span>';
      html += '</div>';

      html += '</div>';
    });
    html += '</div>';
    return html;
  }

  /* ---------------- render ---------------- */
  function mkLine(mk) {
    var rec = '已录错题 <b>' + (mk.recorded || 0) + '</b> 道';
    if (mk.answered && mk.unattempted) {
      return '作答 ' + mk.answered + ' 题（含不计分预试题）· 计分正确 ' + mk.correct +
        ' · 未作答 ' + mk.unattempted + ' 题（按错计）· ' + rec;
    }
    if (mk.finished && mk.answered) {
      return '完成全部 ' + mk.total + ' 题 · ' + mk.correct + ' 对 ' + mk.wrong + ' 错 · ' + rec;
    }
    return '超时未做完（' + mk.wrong + ' 题错误中含未作答，平台按错计）· 计分正确 ' + mk.correct + ' · ' + rec;
  }

  function render() {
    var r = route();
    var html = '<div class="shell">' + sidebar(r) + '<main class="main">';
    var p0 = r.parts[0];

    if (!p0) html += viewDashboard();
    else if (p0 === 'ch') html += viewChapter(Number(r.parts[1]));
    else if (p0 === 'p') html += viewPoint(r.parts[1], r.params.get('back'), r.params.get('bl'));
    else if (p0 === 'mistakes') html += viewMistakes(Number(r.params.get('ch')) || null, r.params.get('cause'), r.params.get('open') === '1');
    else if (p0 === 'realq') html += viewRealq(r.params.get('sec'));
    else if (p0 === 'graph') html += window.SIE_GRAPH ? window.SIE_GRAPH.view() : '<div class="note">图形模块未加载</div>';
    else if (p0 === 'review') {
      if (r.parts[1] === 'play') { if (!session) ensureSession(r.params.get('mode') || 'due'); html += viewPlay(); }
      else html += viewReview();
    }
    else if (p0 === 'start') { startSession(r.params.get('mode') || 'due'); html += viewPlay(); }
    else if (p0 === 'terms') html += viewTerms();
    else if (p0 === 'nexus') html += viewNexus();
    else if (p0 === 'agencies') html += viewAgencies(r.params.get('a'));
    else if (p0 === 'laws') html += viewLaws(r.params.get('l'));
    else if (p0 === 'search') html += viewSearch(decodeURIComponent(r.parts.slice(1).join('/')));
    else html += viewDashboard();

    html += '</main></div>';
    document.getElementById('app').innerHTML = html;

    if (p0 === 'nexus' && window.SIE_NEXUS) {
      requestAnimationFrame(function () { window.SIE_NEXUS.init(); });
    } else if (window.SIE_NEXUS) {
      window.SIE_NEXUS.stop();
    }
    if (p0 === 'agencies' || p0 === 'laws') {
      var sel = p0 === 'agencies' ? r.params.get('a') : r.params.get('l');
      if (sel) {
        var row = document.getElementById((p0 === 'agencies' ? 'ag-' : 'law-') + sel);
        if (row) row.scrollIntoView({ block: 'center' });
      }
    }
    if (p0 === 'graph' && window.SIE_GRAPH) {
      var gapi = { chapters: chapters, esc: esc, errCount: errCount, mastery: mastery };
      requestAnimationFrame(function () { window.SIE_GRAPH.init(gapi); });
    } else if (window.SIE_GRAPH) {
      window.SIE_GRAPH.stop();
    }
    if (p0 !== 'review' || r.parts[1] !== 'play') window.scrollTo(0, 0);

    /* 从考点返回真题块：定位到原来那道题 */
    if (p0 === 'realq') {
      var foc = r.params.get('focus');
      var hit = foc ? document.getElementById('rq-' + foc) : null;
      if (hit) {
        hit.classList.add('rq-hit');
        hit.scrollIntoView({ block: 'center' });
        setTimeout(function () { hit.classList.remove('rq-hit'); }, 2400);
      }
    }

    /* 窄屏：把当前所在的导航胶囊滚到可见位置 */
    if (window.innerWidth <= 760) {
      ['.nav a.on', '.ch-item.on'].forEach(function (sel) {
        var el = document.querySelector(sel);
        var box = el && el.parentElement;
        if (!el || !box || box.scrollWidth <= box.clientWidth) return;
        box.scrollLeft = el.offsetLeft - (box.clientWidth - el.offsetWidth) / 2;
      });
    }
  }

  /* ---------------- events ---------------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-nav]');
    if (!t) return;
    e.preventDefault();
    var k = t.getAttribute('data-nav');
    if (k === 'back') history.back();
    else if (k === 'forward') history.forward();
    else if (k === 'reset' && window.SIE_NEXUS) window.SIE_NEXUS.init();
  });

  /* 真题块 → 考点：往历史里压一条带着 focus 的真题块地址，
     这样浏览器后退也能精确落回原来那道题 */
  document.addEventListener('click', function (e) {
    var go = e.target.closest('[data-rq-go]');
    if (!go) return;
    var point = go.getAttribute('data-rq-point');
    var back = go.getAttribute('data-rq-back');
    if (!point || !back) return;
    /* 先在历史里压一条「带着 focus 的真题块地址」，后退才能落回这道题 */
    try { history.pushState(null, '', back); } catch (_) {}
    e.preventDefault();
    location.hash = '#/p/' + point +
      '?back=' + encodeURIComponent(back) +
      '&bl=' + encodeURIComponent(go.getAttribute('data-rq-bl') || '返回真题块');
  });

  function closePS() {
    var sw = document.querySelector('.pt-switch');
    if (sw) sw.classList.remove('open');
    var bt = document.querySelector('[data-ps-toggle]');
    if (bt) bt.setAttribute('aria-expanded', 'false');
  }
  document.addEventListener('click', function (e) {
    var tg = e.target.closest('[data-ps-toggle]');
    if (tg) {
      e.preventDefault();
      var sw = tg.closest('.pt-switch');
      var open = sw.classList.toggle('open');
      tg.setAttribute('aria-expanded', open ? 'true' : 'false');
      return;
    }
    if (e.target.closest('.ps-item')) { closePS(); return; }
    if (e.target.closest('.ps-pop')) return;
    if (document.querySelector('.pt-switch.open')) closePS();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && document.querySelector('.pt-switch.open')) closePS();
  });

  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-dl]')) {
      e.preventDefault();
      exportProgress();
    }
  });

  document.addEventListener('change', function (e) {
    if (e.target && e.target.id === 'imp-file' && e.target.files && e.target.files[0]) {
      importProgress(e.target.files[0]);
    }
  });

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-grade]');
    if (t) {
      e.preventDefault();
      var id = t.getAttribute('data-id');
      var g = Number(t.getAttribute('data-grade'));
      var st = gradePoint(id, g);
      peekId = null;
      roundDone(id);
      if (location.hash.indexOf('#/p/') >= 0) {
        var fi2 = FLAT.indexOf(id);
        if (fi2 >= 0 && fi2 < FLAT.length - 1) { location.hash = '#/p/' + FLAT[fi2 + 1]; return; }
      }
      render();
      if (location.hash.indexOf('/review/play') >= 0) window.scrollTo(0, 0);
      else flash('已记录：' + LV[st.lvl] + ' · 下次 ' + new Date(st.due).toLocaleDateString('zh-CN'));
      return;
    }
    var c = e.target.closest('[data-clear]');
    if (c) {
      var mid = c.getAttribute('data-clear');
      cleared[mid] = !cleared[mid];
      save(LS_C, cleared);
      render();
      return;
    }
    var pk = e.target.closest('[data-peek]');
    if (pk) {
      e.preventDefault();
      peekId = pk.getAttribute('data-peek');
      render();
      window.scrollTo(0, 0);
      return;
    }
    var nx = e.target.closest('[data-next]');
    if (nx) {
      e.preventDefault();
      var nid = nx.getAttribute('data-next');
      peekId = null;
      if (round && !round.done[nid]) roundDone(nid);
      render();
      window.scrollTo(0, 0);
      return;
    }
    var sk = e.target.closest('[data-skip]');
    if (sk) {
      e.preventDefault();
      var sid = sk.getAttribute('data-skip');
      if (round) {
        round.ids = round.ids.filter(function (x) { return x !== sid; }).concat([sid]);
        save(LS_R, round);
      }
      render();
      window.scrollTo(0, 0);
      return;
    }
    var nr = e.target.closest('[data-newround]');
    if (nr) {
      e.preventDefault();
      newRound();
      if (location.hash.indexOf('/review/play') >= 0) render();
      else location.hash = '#/review/play';
      return;
    }
    var rs = e.target.closest('[data-restart]');
    if (rs) { e.preventDefault(); newRound(); location.hash = '#/review/play'; return; }
  });

  document.addEventListener('keydown', function (e) {
    if (location.hash.indexOf('/review/play') < 0) return;
    if (['1', '2', '3'].indexOf(e.key) >= 0) {
      e.preventDefault();
      advance(Number(e.key) - 1);
    }
  });

  function advance(g) {
    var ids = roundTodo();
    if (!ids.length) return;
    gradePoint(ids[0], g);
    roundDone(ids[0]);
    render();
    window.scrollTo(0, 0);
  }

  function flash(msg) {
    var d = document.createElement('div');
    d.textContent = msg;
    d.style.cssText = 'position:fixed;left:50%;bottom:30px;transform:translateX(-50%);background:#191714;color:#FBF7EF;' +
      'padding:9px 18px;border-radius:8px;font-size:12.5px;z-index:99;opacity:0;transition:opacity .2s';
    document.body.appendChild(d);
    (window.requestAnimationFrame || function (cb) { setTimeout(cb, 0); })(function () { d.style.opacity = '1'; });
    setTimeout(function () { d.style.opacity = '0'; setTimeout(function () { d.remove(); }, 250); }, 1600);
  }

  window.addEventListener('hashchange', function () {
    var r = route();
    if (!(r.parts[0] === 'review' && r.parts[1] === 'play')) session = null;
    render();
  });

  render();
})();
