/* 知识点关联图：力导向布局 + 错题热力着色 */
(function () {
  'use strict';

  var API = null;
  var S = null;
  var canvas = null, c2 = null, wrap = null, tip = null;
  var raf = 0, dpr = 1, W = 0, H = 0;
  var onResize = null;

  var HEAT = ['#CFC7B8', '#D9A45E', '#C4703F', '#9C3423'];
  var HEAT_TXT = ['无错题', '1 次', '2 次', '3 次以上'];

  function heat(err) { return HEAT[Math.min(err, 3)]; }

  /* ---------------- markup ---------------- */
  function view() {
    var html = '<div class="page-head"><div class="crumb"><a href="#/">总览</a> / 关联图</div>' +
      '<h1 class="page-title">知识点关联图</h1>' +
      '<div class="page-sub">颜色 = 错题频率，连线 = 概念上的迁移关系。点节点直接进考点强化。</div></div>';

    html += '<div class="graph-wrap" id="g-wrap">' +
      '<canvas id="g-canvas"></canvas>' +
      '<div class="g-toolbar">' +
      '<button class="chip on" data-gf="all">全部考点</button>' +
      '<button class="chip" data-gf="err">只看有错题</button>' +
      '<button class="chip" data-gz="1">重置视图</button>' +
      '</div>' +
      '<div class="g-legend">' +
      '<div class="lg-title">错题频率</div>' +
      HEAT.map(function (c, i) {
        return '<div class="lg-row"><i style="background:' + c + '"></i><span>' + HEAT_TXT[i] + '</span></div>';
      }).join('') +
      '<div class="lg-sep"></div>' +
      '<div class="lg-row"><i class="lg-ring"></i><span>章节分组</span></div>' +
      '</div>' +
      '<div class="g-tip" id="g-tip"></div>' +
      '<div class="g-hint">滚轮缩放 · 拖动平移 · 点击节点进入考点</div>' +
      '</div>';

    html += '<div class="note" style="margin-top:12px">连线只保留有概念迁移的边（例如可转债↔可转债优先股同一套转换公式、除息日↔股息税持有期、Reg T↔margin call），不是全连接。</div>';
    return html;
  }

  /* ---------------- model ---------------- */
  function build(filter) {
    var nodes = [], edges = [], map = {};
    var keep = {};

    if (filter === 'err') {
      API.chapters.forEach(function (ch) {
        ch.points.forEach(function (p) { if (API.errCount(p.id) > 0) keep[p.id] = true; });
      });
      // 带上直接关联的邻居，保留上下文
      (window.SIE_LINKS || []).forEach(function (e) {
        if (keep[e[0]]) keep[e[1]] = true;
        if (keep[e[1]]) keep[e[0]] = true;
      });
    }

    var hubCount = API.chapters.length;
    var k = 0;
    API.chapters.forEach(function (ch) {
      var a = (k / hubCount) * Math.PI * 2 - Math.PI / 2;
      var hub = {
        id: 'H' + ch.n, kind: 'ch', ch: ch, label: 'Ch' + ch.n + ' ' + ch.name,
        x: Math.cos(a) * 265, y: Math.sin(a) * 225, vx: 0, vy: 0, r: 44, err: 0
      };
      k++;
      var hasAny = false;
      ch.points.forEach(function (p) { if (!filter || filter !== 'err' || keep[p.id]) hasAny = true; });
      if (!hasAny) return;
      nodes.push(hub); map[hub.id] = hub;

      ch.points.forEach(function (p, i) {
        if (filter === 'err' && !keep[p.id]) return;
        var ang = (i / ch.points.length) * Math.PI * 2;
        var err = API.errCount(p.id);
        var n = {
          id: p.id, kind: 'pt', p: p, ch: ch, err: err,
          x: hub.x + Math.cos(ang) * 34, y: hub.y + Math.sin(ang) * 34,
          vx: 0, vy: 0, r: 5.5 + Math.min(err, 4) * 1.4
        };
        nodes.push(n); map[n.id] = n;
        edges.push({ a: hub.id, b: n.id, len: 34, k: 0.45, type: 'hub' });
      });
      // 章节内顺序串联：形成知识链而不是散点
      var pts = ch.points.filter(function (p) { return map[p.id]; });
      for (var i = 0; i < pts.length - 1; i++) {
        edges.push({ a: pts[i].id, b: pts[i + 1].id, len: 26, k: 0.14, type: 'chain' });
      }
    });

    (window.SIE_LINKS || []).forEach(function (e) {
      if (map[e[0]] && map[e[1]]) edges.push({ a: e[0], b: e[1], len: 150, k: 0.003, type: 'cross' });
    });

    return { nodes: nodes, edges: edges, map: map, alpha: 1, filter: filter || 'all', view: { x: 0, y: 0, k: 1 }, hover: null, near: {} };
  }

  /* ---------------- physics ---------------- */
  function tick() {
    var nodes = S.nodes, edges = S.edges, i, j, a, b, dx, dy, d2, d, f, fx, fy;
    var alpha = S.alpha;

    for (i = 0; i < nodes.length; i++) { nodes[i].fx = 0; nodes[i].fy = 0; }

    for (i = 0; i < nodes.length; i++) {
      for (j = i + 1; j < nodes.length; j++) {
        a = nodes[i]; b = nodes[j];
        dx = b.x - a.x; dy = b.y - a.y;
        d2 = dx * dx + dy * dy;
        if (d2 < 1) { dx = Math.random() - 0.5; dy = Math.random() - 0.5; d2 = 1; }
        if (d2 > 160000) continue;
        f = (380 * alpha) / d2;
        d = Math.sqrt(d2);
        dx /= d; dy /= d;
        a.fx -= dx * f; a.fy -= dy * f;
        b.fx += dx * f; b.fy += dy * f;
      }
    }

    for (i = 0; i < edges.length; i++) {
      var e = edges[i];
      a = S.map[e.a]; b = S.map[e.b];
      if (!a || !b) continue;
      dx = b.x - a.x; dy = b.y - a.y;
      d = Math.sqrt(dx * dx + dy * dy) || 0.01;
      f = (d - e.len) * e.k * alpha * 0.5;
      dx /= d; dy /= d;
      a.fx += dx * f; a.fy += dy * f;
      b.fx -= dx * f; b.fy -= dy * f;
    }

    for (i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      n.fx += -n.x * 0.0040 * alpha;
      n.fy += -n.y * 0.0040 * alpha;
      n.vx = (n.vx + n.fx) * 0.84;
      n.vy = (n.vy + n.fy) * 0.84;
      n.x += n.vx; n.y += n.vy;
    }
    S.alpha *= 0.99;
  }

  function fitView() {
    if (!S || !S.nodes.length) return;
    var minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    S.nodes.forEach(function (n) {
      minX = Math.min(minX, n.x - n.r - 70); maxX = Math.max(maxX, n.x + n.r + 70);
      minY = Math.min(minY, n.y - n.r - 26); maxY = Math.max(maxY, n.y + n.r + 26);
    });
    var pad = 34;
    var k = Math.min((W - pad * 2) / Math.max(1, maxX - minX), (H - pad * 2) / Math.max(1, maxY - minY));
    k = Math.max(0.5, Math.min(1.55, k));
    S.view.k = k;
    S.view.x = -((minX + maxX) / 2) * k;
    S.view.y = -((minY + maxY) / 2) * k;
  }

  /* ---------------- draw ---------------- */
  function draw() {
    if (!c2) return;
    c2.setTransform(dpr, 0, 0, dpr, 0, 0);
    c2.clearRect(0, 0, W, H);
    c2.save();
    c2.translate(W / 2 + S.view.x, H / 2 + S.view.y);
    c2.scale(S.view.k, S.view.k);

    var hover = S.hover;
    var dim = hover ? S.near : null;

    /* edges */
    S.edges.forEach(function (e) {
      if (e.type === 'hub') return;
      var a = S.map[e.a], b = S.map[e.b];
      if (!a || !b) return;
      var hot = a.err > 0 && b.err > 0;
      var lit = dim && (e.a === hover || e.b === hover);
      c2.beginPath();
      c2.moveTo(a.x, a.y);
      c2.lineTo(b.x, b.y);
      if (lit) { c2.strokeStyle = 'rgba(156,52,35,.75)'; c2.lineWidth = 1.6 / S.view.k; }
      else if (hot) { c2.strokeStyle = 'rgba(156,52,35,' + (dim ? 0.10 : 0.30) + ')'; c2.lineWidth = 1.1 / S.view.k; }
      else { c2.strokeStyle = 'rgba(110,100,85,' + (dim ? 0.07 : 0.17) + ')'; c2.lineWidth = 1 / S.view.k; }
      c2.stroke();
    });

    /* nodes */
    var hubLabels = [];
    S.nodes.forEach(function (n) {
      var faded = dim && !dim[n.id];
      c2.globalAlpha = faded ? 0.16 : 1;

      if (n.kind === 'ch') {
        var hasErr = n.ch.points.some(function (p) { return API.errCount(p.id) > 0; });
        c2.beginPath();
        c2.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        c2.fillStyle = hasErr ? 'rgba(176,58,43,.035)' : 'rgba(120,110,95,.025)';
        c2.fill();
        c2.setLineDash([3 / S.view.k, 4 / S.view.k]);
        c2.strokeStyle = hasErr ? 'rgba(176,58,43,.28)' : 'rgba(120,110,95,.18)';
        c2.lineWidth = 1 / S.view.k;
        c2.stroke();
        c2.setLineDash([]);
        var ang = Math.atan2(n.y, n.x);
        var ca = Math.cos(ang), sa = Math.sin(ang);
        var lx = n.x + ca * (n.r + 12);
        var ly = n.y + sa * (n.r + 12);
        var txt = 'Ch' + n.ch.n + ' ' + n.ch.name;
        c2.font = '600 10.5px -apple-system,"PingFang SC",sans-serif';
        c2.textAlign = ca > 0.35 ? 'left' : ca < -0.35 ? 'right' : 'center';
        c2.textBaseline = 'middle';
        while (txt.length > 4 && c2.measureText(txt).width > 118) txt = txt.slice(0, -1);
        if (txt !== 'Ch' + n.ch.n + ' ' + n.ch.name) txt = txt.replace(/[\s\u00b7]+$/, '') + '…';
        c2.lineWidth = 3.2 / S.view.k;
        c2.strokeStyle = 'rgba(250,245,234,.96)';
        c2.strokeText(txt, lx, ly);
        c2.fillStyle = '#3A352D';
        c2.fillText(txt, lx, ly);
        c2.textBaseline = 'alphabetic';
      } else {
        if (n.err > 0) {
          c2.beginPath();
          c2.arc(n.x, n.y, n.r + 5, 0, Math.PI * 2);
          c2.fillStyle = 'rgba(156,52,35,.10)';
          c2.fill();
        }
        c2.beginPath();
        c2.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        c2.fillStyle = heat(n.err);
        c2.fill();
        c2.strokeStyle = (hover === n.id) ? '#191714' : 'rgba(255,253,249,.95)';
        c2.lineWidth = ((hover === n.id) ? 2 : 1.2) / S.view.k;
        c2.stroke();

        var showLabel = hover === n.id || (dim && dim[n.id]) || S.view.k >= 1.35;
        if (showLabel) {
          c2.font = '10px -apple-system,"PingFang SC",sans-serif';
          c2.textAlign = 'left';
          c2.lineWidth = 3 / S.view.k;
          c2.strokeStyle = 'rgba(255,253,249,.92)';
          c2.strokeText(n.p.t, n.x + n.r + 4, n.y + 3);
          c2.fillStyle = '#3A352D';
          c2.fillText(n.p.t, n.x + n.r + 4, n.y + 3);
        }
      }
      c2.globalAlpha = 1;
    });

    c2.restore();
  }

  /* ---------------- loop ---------------- */
  function loop() {
    var guard = 0;
    while (S.alpha > 0.02 && guard < 2) { tick(); guard++; }
    if (S.alpha <= 0.02 && !S.fitted) { S.fitted = true; fitView(); }
    draw();
    if (S.alpha > 0.02) raf = requestAnimationFrame(loop);
    else raf = 0;
  }

  function restart() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    loop();
  }

  /* ---------------- sizing ---------------- */
  function resize() {
    if (!canvas || !wrap) return;
    var r = wrap.getBoundingClientRect();
    W = Math.max(320, r.width);
    H = Math.max(320, r.height);
    dpr = window.devicePixelRatio || 1;
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    draw();
  }

  function toWorld(px, py) {
    return { x: (px - W / 2 - S.view.x) / S.view.k, y: (py - H / 2 - S.view.y) / S.view.k };
  }

  function pick(px, py) {
    var p = toWorld(px, py);
    var best = null, bd = 1e9;
    for (var i = 0; i < S.nodes.length; i++) {
      var n = S.nodes[i];
      var d = Math.hypot(n.x - p.x, n.y - p.y);
      var hitR = Math.max(n.r + 7, 10 / S.view.k);
      if (d < hitR && d < bd) { bd = d; best = n; }
    }
    return best;
  }

  /* ---------------- init ---------------- */
  function init(api) {
    API = api;
    wrap = document.getElementById('g-wrap');
    canvas = document.getElementById('g-canvas');
    tip = document.getElementById('g-tip');
    if (!wrap || !canvas) return;
    c2 = canvas.getContext('2d');
    S = build('all');
    resize();

    var down = false, moved = false, lx = 0, ly = 0;

    function onDown(e) {
      down = true; moved = false; lx = e.clientX; ly = e.clientY;
      canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = 'grabbing';
    }
    function onMove(e) {
      var r = canvas.getBoundingClientRect();
      var px = e.clientX - r.left, py = e.clientY - r.top;
      if (down) {
        var dx = e.clientX - lx, dy = e.clientY - ly;
        if (Math.abs(dx) + Math.abs(dy) > 2) moved = true;
        S.view.x += dx; S.view.y += dy;
        lx = e.clientX; ly = e.clientY;
        draw();
        return;
      }
      var n = pick(px, py);
      var id = n ? n.id : null;
      if (id !== S.hover) {
        S.hover = id;
        S.near = {};
        if (id) {
          S.near[id] = true;
          S.edges.forEach(function (ed) {
            if (ed.a === id) S.near[ed.b] = true;
            if (ed.b === id) S.near[ed.a] = true;
          });
        }
        draw();
      }
      canvas.style.cursor = n ? 'pointer' : 'grab';

      if (n && n.kind === 'pt') {
        tip.style.display = 'block';
        tip.style.left = Math.min(px + 16, W - 210) + 'px';
        tip.style.top = Math.max(10, py - 10) + 'px';
        tip.innerHTML = '<div class="tt">' + API.esc(n.p.t) + '</div>' +
          '<div class="tm">Ch' + n.ch.n + ' · ' + n.p.id + ' · p.' + n.ch.page + '</div>' +
          '<div class="te" style="color:' + (n.err ? '#B03A2B' : '#8A8377') + '">' +
          (n.err ? '错 ' + n.err + ' 次 · ' : '暂无错题 · ') + '掌握度 ' + API.mastery(n.p.id) + '/5</div>';
      } else if (n && n.kind === 'ch') {
        tip.style.display = 'block';
        tip.style.left = Math.min(px + 16, W - 210) + 'px';
        tip.style.top = Math.max(10, py - 10) + 'px';
        tip.innerHTML = '<div class="tt">Ch' + n.ch.n + ' ' + API.esc(n.ch.name) + '</div>' +
          '<div class="tm">' + n.ch.points.length + ' 个考点 · Section ' + n.ch.sec + '</div>';
      } else {
        tip.style.display = 'none';
      }
    }
    function onUp(e) {
      var r = canvas.getBoundingClientRect();
      var px = e.clientX - r.left, py = e.clientY - r.top;
      down = false;
      canvas.style.cursor = 'grab';
      if (!moved) {
        var n = pick(px, py);
        if (n && n.kind === 'pt') location.hash = '#/p/' + n.p.id;
        else if (n && n.kind === 'ch') location.hash = '#/ch/' + n.ch.n;
      }
    }
    function onWheel(e) {
      e.preventDefault();
      var r = canvas.getBoundingClientRect();
      var px = e.clientX - r.left, py = e.clientY - r.top;
      var before = toWorld(px, py);
      var k = S.view.k * (e.deltaY < 0 ? 1.12 : 0.9);
      k = Math.max(0.45, Math.min(2.8, k));
      S.view.k = k;
      var after = toWorld(px, py);
      S.view.x += (after.x - before.x) * k;
      S.view.y += (after.y - before.y) * k;
      draw();
    }

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointerleave', function () { tip.style.display = 'none'; S.hover = null; S.near = {}; draw(); });
    canvas.addEventListener('wheel', onWheel, { passive: false });

    wrap.querySelectorAll('[data-gf]').forEach(function (b) {
      b.addEventListener('click', function () {
        wrap.querySelectorAll('[data-gf]').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        S = build(b.getAttribute('data-gf'));
        resize();
        restart();
      });
    });
    wrap.querySelectorAll('[data-gz]').forEach(function (b) {
      b.addEventListener('click', function () {
        fitView();
        draw();
      });
    });

    onResize = function () { resize(); };
    window.addEventListener('resize', onResize);

    restart();
  }

  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    if (onResize) window.removeEventListener('resize', onResize);
    onResize = null;
    API = null; S = null; canvas = null; c2 = null; wrap = null; tip = null;
  }

  window.SIE_GRAPH = { view: view, init: init, stop: stop, debug: function () { return S; } };
})();
