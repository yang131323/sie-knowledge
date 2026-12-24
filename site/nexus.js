/* 关系图：监管机构 / 法规 / 产品 / 参与角色 的力导向网络。
 * 83 个节点、约 150 条边。点击节点跳到机构速查、法规速查或对应考点。 */
(function (root) {
  var A = root.SIE_AGENCIES || [], L = root.SIE_LAWS || [],
      P = root.SIE_PRODUCTS || [], R = root.SIE_ROLES || [];
  var S = {
    nodes: [], links: [], cv: null, ctx: null,
    view: { x: 0, y: 0, k: 1 }, hover: null,
    panning: false, moved: false,
    dragNode: null, alpha: 1, raf: 0, size: null, fitted: false, tc: 0
  };

  var COLOR = { ag: '#2C6353', law: '#B03A2B', prod: '#8A6A3A', role: '#3F5C7A' };
  var KIND_CN = { ag: '监管机构', law: '法规', prod: '产品', role: '参与角色' };
  var BASE_R = { ag: 9, law: 4.2, prod: 6.5, role: 5.5 };
  var EDGE_LEN = { aglaw: 150, lawprod: 132, rolelaw: 140, roleprod: 136, roleag: 150, lawlaw: 105 };

  function build() {
    var nodes = [], links = [], idx = {};
    function push(id, kind, ref, label, ang, rad) {
      idx[id] = nodes.length;
      nodes.push({
        id: id, kind: kind, ref: ref, label: label,
        x: Math.cos(ang) * rad + (Math.random() - 0.5) * 40,
        y: Math.sin(ang) * rad + (Math.random() - 0.5) * 40,
        vx: 0, vy: 0, deg: 0, r: BASE_R[kind]
      });
    }
    A.forEach(function (a, i) { push(a.id, 'ag', a, a.abbr || a.cn, (i / A.length) * Math.PI * 2, 250); });
    L.forEach(function (l, i) { push(l.id, 'law', l, l.cn, (i / L.length) * Math.PI * 2 + 0.3, 170); });
    P.forEach(function (p, i) { push(p.id, 'prod', p, p.cn, (i / P.length) * Math.PI * 2 + 1.1, 240); });
    R.forEach(function (r, i) { push(r.id, 'role', r, r.cn, (i / R.length) * Math.PI * 2 + 2.0, 320); });

    function link(s, t, type) {
      if (idx[s] == null || idx[t] == null) return;
      links.push({ s: idx[s], t: idx[t], type: type, len: EDGE_LEN[type] || 95, k: 0.028 });
      nodes[idx[s]].deg++; nodes[idx[t]].deg++;
    }
    L.forEach(function (l) {
      if (l.agency) link(l.agency, l.id, 'aglaw');
      (l.products || []).forEach(function (p) { link(l.id, p, 'lawprod'); });
    });
    R.forEach(function (r) {
      (r.links || []).forEach(function (t) {
        var kind = idx[t] != null ? nodes[idx[t]].kind : null;
        if (kind === 'ag') link(t, r.id, 'roleag');
        else if (kind === 'law') link(t, r.id, 'rolelaw');
        else if (kind === 'prod') link(t, r.id, 'roleprod');
      });
    });

    nodes.forEach(function (n) { n.r = BASE_R[n.kind] + Math.min(5, n.deg * 0.45); });
    S.nodes = nodes; S.links = links;
  }

  function toScreen(n) { return { x: n.x * S.view.k + S.view.x, y: n.y * S.view.k + S.view.y }; }

  function tick() {
    var n = S.nodes, l = S.links, al = S.alpha, i, j;
    for (i = 0; i < n.length; i++) {
      for (j = i + 1; j < n.length; j++) {
        var a = n[i], b = n[j];
        var dx = b.x - a.x, dy = b.y - a.y;
        var d2 = dx * dx + dy * dy;
        if (d2 > 160000) continue;
        var d = Math.sqrt(d2);
        if (d < 6) { d = 6; dx = (Math.random() - 0.5) * 12; dy = (Math.random() - 0.5) * 12; d2 = 36; }
        var f = 2300 * al / d2;
        if (f > 9) f = 9;
        var ux = dx / d, uy = dy / d;
        a.vx -= ux * f; a.vy -= uy * f;
        b.vx += ux * f; b.vy += uy * f;
      }
    }
    l.forEach(function (e) {
      var a = n[e.s], b = n[e.t];
      var dx = b.x - a.x, dy = b.y - a.y;
      var d = Math.sqrt(dx * dx + dy * dy) || 1;
      var f = (d - e.len) * e.k * al;
      var ux = dx / d, uy = dy / d;
      a.vx += ux * f; a.vy += uy * f;
      b.vx -= ux * f; b.vy -= uy * f;
    });
    n.forEach(function (x) {
      x.vx -= x.x * 0.009 * al;
      x.vy -= x.y * 0.009 * al;
      if (x === S.dragNode) { x.vx = 0; x.vy = 0; return; }
      x.vx *= 0.85; x.vy *= 0.85;
      var sp = Math.sqrt(x.vx * x.vx + x.vy * x.vy);
      if (sp > 16) { x.vx *= 16 / sp; x.vy *= 16 / sp; }
      x.x += x.vx; x.y += x.vy;
    });
    S.alpha *= 0.9915;
  }

  function isNarrow() { return S.cv && S.cv.clientWidth < 560; }
  function labelVisible(n) {
    if (n.kind === 'law') return n === S.hover;
    if (isNarrow() && n !== S.hover && n.kind !== 'ag') return false;
    return true;
  }

  function labelText(n) {
    var t = n.label;
    if (n.kind === 'law' && t.length > 10) t = t.slice(0, 10) + '…';
    else if (t.length > 12) t = t.slice(0, 12) + '…';
    return t;
  }

  function draw() {
    var ctx = S.ctx, cv = S.cv;
    if (!ctx) return;
    var w = cv.clientWidth, h = cv.clientHeight;
    ctx.clearRect(0, 0, w, h);

    var hov = S.hover, near = {};
    if (hov) {
      near[hov.id] = 1;
      S.links.forEach(function (e) {
        if (S.nodes[e.s] === hov) near[S.nodes[e.t].id] = 1;
        if (S.nodes[e.t] === hov) near[S.nodes[e.s].id] = 1;
      });
    }

    S.links.forEach(function (e) {
      var a = toScreen(S.nodes[e.s]), b = toScreen(S.nodes[e.t]);
      var hot = hov && (S.nodes[e.s] === hov || S.nodes[e.t] === hov);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = hot ? 'rgba(176,58,43,.55)' : 'rgba(120,110,95,.13)';
      ctx.lineWidth = hot ? 1.7 : 0.8;
      ctx.stroke();
    });

    S.nodes.forEach(function (n) {
      var p = toScreen(n), r = Math.max(2.5, n.r * S.view.k);
      var dim = hov && !near[n.id];
      var col = COLOR[n.kind];
      ctx.globalAlpha = dim ? 0.25 : 1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      if (n === hov) {
        ctx.strokeStyle = col; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(p.x, p.y, r + 6, 0, Math.PI * 2); ctx.stroke();
      }
      if (labelVisible(n)) {
        var strong = n.kind === 'ag' || n === hov;
        var fs = n.kind === 'ag' ? 10.5 : n.kind === 'law' ? 8.5 : 9.5;
        ctx.font = (strong ? '600 ' : '') + fs + 'px -apple-system,"PingFang SC",sans-serif';
        ctx.textAlign = n.kind === 'ag' ? 'right' : 'left';
        ctx.textBaseline = 'middle';
        var lx = n.kind === 'ag' ? p.x - r - 6 : p.x + r + 5;
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(250,245,234,.92)';
        ctx.strokeText(labelText(n), lx, p.y);
        ctx.fillStyle = dim ? 'rgba(70,64,56,.25)' : (n === hov ? '#1B1610' : (n.kind === 'law' ? '#6B6255' : '#3A352D'));
        ctx.fillText(labelText(n), lx, p.y);
      }
      ctx.globalAlpha = 1;
    });
  }

  function fit() {
    var cv = S.cv; if (!cv) return null;
    var xs = [], ys = [];
    S.nodes.forEach(function (n) { xs.push(n.x); ys.push(n.y); });
    xs.sort(function (a, b) { return a - b; });
    ys.sort(function (a, b) { return a - b; });
    var lo = Math.floor(xs.length * 0.03), hi = Math.ceil(xs.length * 0.97) - 1;
    var minX = xs[lo] - 30, maxX = xs[hi] + 30;
    var minY = ys[lo] - 24, maxY = ys[hi] + 24;
    var w = cv.clientWidth, h = cv.clientHeight, pad = 46;
    var k = Math.min((w - pad * 2) / (maxX - minX || 1), (h - pad * 2) / (maxY - minY || 1));
    k = Math.max(0.3, Math.min(2.4, k));
    S.view.k = k;
    S.view.x = w / 2 - (minX + maxX) / 2 * k;
    S.view.y = h / 2 - (minY + maxY) / 2 * k;
    return k;
  }

  function frame() {
    var steps = 0;
    while (S.alpha > 0.02 && steps < 2) { tick(); steps++; }
    S.tc = (S.tc || 0) + 1;
    if (S.alpha > 0.03 && S.tc % 6 === 0) fit();
    draw();
    if (S.alpha > 0.02) {
      S.raf = requestAnimationFrame(frame);
    } else {
      S.raf = 0;
      if (!S.fitted) { S.fitted = true; fit(); draw(); }
    }
  }

  function restart() {
    S.alpha = 1; S.fitted = false;
    if (!S.raf) S.raf = requestAnimationFrame(frame);
  }

  function hit(mx, my) {
    for (var i = S.nodes.length - 1; i >= 0; i--) {
      var n = S.nodes[i], p = toScreen(n);
      var r = Math.max(2.5, n.r * S.view.k) + 6;
      var dx = mx - p.x, dy = my - p.y;
      if (dx * dx + dy * dy <= r * r) return n;
    }
    return null;
  }

  function target(n) {
    if (n.kind === 'ag') return '#/agencies?a=' + encodeURIComponent(n.id);
    if (n.kind === 'law') return '#/laws?l=' + encodeURIComponent(n.id);
    var pts = (n.ref.points || []);
    return pts.length ? '#/p/' + pts[0] : '#/terms';
  }

  function init() {
    stop();
    S.nodes = []; S.links = []; S.hover = null; S.alpha = 1; S.fitted = false;
    build();
    S.cv = document.getElementById('nx-canvas');
    if (!S.cv) return;
    S.ctx = S.cv.getContext('2d');
    var dpr = window.devicePixelRatio || 1;
    function size() {
      var w = S.cv.clientWidth, h = S.cv.clientHeight;
      if (!w || !h) return;
      S.cv.width = w * dpr; S.cv.height = h * dpr;
      S.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fit(); draw();
    }
    size();
    S.size = size;
    window.addEventListener('resize', size);
    restart();

    var tip = document.getElementById('nx-tip');
    var last = null;

    S.cv.addEventListener('pointermove', function (e) {
      var rect = S.cv.getBoundingClientRect();
      var mx = e.clientX - rect.left, my = e.clientY - rect.top;
      if (S.dragNode) {
        S.dragNode.x = (mx - S.view.x) / S.view.k;
        S.dragNode.y = (my - S.view.y) / S.view.k;
        S.moved = true;
        draw();
        return;
      }
      if (S.panning && last) {
        S.view.x += mx - last.x; S.view.y += my - last.y;
        last = { x: mx, y: my }; S.moved = true; draw(); return;
      }
      var n = hit(mx, my);
      if (n !== S.hover) { S.hover = n; draw(); }
      if (n && tip) {
        tip.style.display = 'block';
        tip.style.left = Math.max(4, Math.min(mx + 14, S.cv.clientWidth - 250)) + 'px';
        tip.style.top = (my + 16) + 'px';
        var sub = KIND_CN[n.kind] + (n.kind === 'law' && n.ref.year ? ' · ' + n.ref.year : '');
        var desc = n.ref.what || n.ref.duty || n.ref.goal || '';
        tip.innerHTML = '<b>' + n.ref.cn + '</b>' +
          (n.ref.en ? '<i>' + n.ref.en + (n.ref.abbr ? ' · ' + n.ref.abbr : '') + '</i>' : '') +
          '<span>' + sub + '</span>' +
          (desc ? '<p>' + desc + '</p>' : '');
        S.cv.style.cursor = 'pointer';
      } else {
        if (tip) tip.style.display = 'none';
        S.cv.style.cursor = S.panning ? 'grabbing' : 'grab';
      }
    });

    S.cv.addEventListener('pointerdown', function (e) {
      var rect = S.cv.getBoundingClientRect();
      var mx = e.clientX - rect.left, my = e.clientY - rect.top;
      var n = hit(mx, my);
      S.moved = false;
      if (n) {
        S.dragNode = n;
        restart();
      } else {
        S.panning = true;
        last = { x: mx, y: my };
      }
      S.cv.setPointerCapture(e.pointerId);
    });

    S.cv.addEventListener('pointerup', function () {
      if (S.dragNode) {
        var n = S.dragNode;
        S.dragNode = null;
        if (!S.moved) location.hash = target(n);
        restart();
      } else if (S.panning && !S.moved && S.hover) {
        location.hash = target(S.hover);
      }
      S.panning = false; last = null;
      S.cv.style.cursor = 'grab';
    });

    S.cv.addEventListener('pointerleave', function () {
      S.hover = null;
      if (tip) tip.style.display = 'none';
      draw();
    });

    S.cv.addEventListener('wheel', function (e) {
      e.preventDefault();
      var rect = S.cv.getBoundingClientRect();
      var mx = e.clientX - rect.left, my = e.clientY - rect.top;
      var k0 = S.view.k;
      var k1 = Math.max(0.35, Math.min(3, k0 * (e.deltaY > 0 ? 0.92 : 1.08)));
      S.view.x = mx - (mx - S.view.x) * (k1 / k0);
      S.view.y = my - (my - S.view.y) * (k1 / k0);
      S.view.k = k1;
      draw();
    }, { passive: false });
  }

  function stop() {
    if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; }
    if (S.size) { window.removeEventListener('resize', S.size); S.size = null; }
    S.panning = false; S.dragNode = null;
  }

  root.SIE_NEXUS = { init: init, stop: stop, dbg: function () {
    var xs = S.nodes.map(function (n) { return n.x; }).filter(isFinite);
    var ys = S.nodes.map(function (n) { return n.y; }).filter(isFinite);
    return { n: S.nodes.length, bad: S.nodes.length - xs.length,
      minX: Math.min.apply(null, xs), maxX: Math.max.apply(null, xs),
      minY: Math.min.apply(null, ys), maxY: Math.max.apply(null, ys),
      k: S.view.k, vx: S.view.x, vy: S.view.y, alpha: S.alpha,
      cw: S.cv ? S.cv.clientWidth : -1, ch: S.cv ? S.cv.clientHeight : -1, tc: S.tc };
  } };
}(typeof self !== 'undefined' ? self : this));
