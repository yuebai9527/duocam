/* 图片/视频摆在画面哪里(1.4.0, 陛下 12-23 定): 三个位置按钮(默认、居中最大、铺满画面) + 自由拖动缩放。
   App 和电脑端网页共用这一份(网页端是 web/place.js, 发布时从这里拷过去, 不要分别改)。
   - 位置 pos(存在稿子标记里, 见 dcn-rich.js): null 默认; { x, y, w } 自由摆放(中心和宽, 画面比例); { f: true } 铺满;
     { f: true, z, x, y } 铺满后又缩放、挪过。z 是相对"刚好铺满"的倍数, 小于 1 时露出整张图、空出的地方垫这张图的模糊画面;
     x y 是多出(或空出)的部分按几比几分在两边, 0 靠左/上, 1 靠右/下。z = 0 表示整张图都看得见 = "居中最大"。
     铺满和居中最大时还可以有 p: [横, 纵] = 人像圆圈的中心(画面比例), 没有就是右上角; s = 圆圈直径 / 画面短边, 没有就跟随设置。
   - view() 的公式导出时也要用: DualCamMotionPlan.java 和 ViewController.swift 里各有一份, 改了要一起改。 */
(function (global) {
  'use strict';

  var Z_MAX = 4;
  var BLUR = [180, 54, 18];       // 模糊: 一步步缩到短边 18 像素
  var DIM = 0.6;                  // 模糊底压暗
  var NEW_MAX = 0.5, ICON_MAX = 0.25, ICON_PX = 300, MARGIN = 0.04, MIN_SHORT = 0.1;
  var WIN_MARGIN = 0.045;         // 人像圆圈离画面边(同 dcn-motion.js)
  var WIN_MIN = 0.2, WIN_MAX = 0.6;   // 圆圈直径 / 画面短边(陛下 12-23 定)
  var WIN_SIZES = [0.30, 0.40, 0.52];   // 小、中、大: 拍摄时轻点小窗换的也是这三档
  var WIN_SNAP = 0.015;           // 离默认大小这么近就吸回默认
  var SNAP = 0.02;                // 离正中这么近就吸到正中
  var NEAR = 1e-3;
  var TIP_KEY = 'dcn.ringTip4', TIP_TIMES = 3;   // 圆圈是什么的气泡: 只在前 3 次出现, 不自动消失, 碰到画面才收起(陛下 12-23 定)

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  // ------------------------------------------------------------------ 计算

  /** 整张图刚好放进画面时, 相对"刚好铺满"的倍数 */
  function zMin(d, W, H) { return Math.min(W / d[0], H / d[1]) / Math.max(W / d[0], H / d[1]); }
  /** 铺满的图片(原始宽高 d)实际画在哪: vw [z, x, y], 空 = 刚好铺满居中; gap 要不要垫模糊底 */
  function view(d, W, H, vw) {
    var k = Math.max(W / d[0], H / d[1]) * (vw ? Math.max(vw[0], zMin(d, W, H)) : 1);
    var w = d[0] * k, h = d[1] * k;
    return { k: k, x: (W - w) * (vw ? vw[1] : 0.5), y: (H - h) * (vw ? vw[2] : 0.5), w: w, h: h, gap: w < W * 0.999 || h < H * 0.999 };
  }
  /** 是不是"居中最大": 整张图都看得见, 而且在正中 */
  function isMax(d, W, H, vw) {
    if (!vw || vw[0] > zMin(d, W, H) + NEAR) return false;
    var v = view(d, W, H, vw);
    return (v.w > W * 0.999 || Math.abs(vw[1] - 0.5) < 0.005) && (v.h > H * 0.999 || Math.abs(vw[2] - 0.5) < 0.005);
  }
  /** 从一个矩形(像素)反推 vw */
  function fromRect(d, W, H, x, y, w) {
    var z = w / (d[0] * Math.max(W / d[0], H / d[1])), lo = zMin(d, W, H);
    z = clamp(z, lo, Z_MAX);
    var h = w * d[1] / d[0];
    var part = function (p, len, full) { return Math.abs(full - len) < full * NEAR ? 0.5 : clamp(p / (full - len), 0, 1); };
    return [z <= lo + NEAR ? 0 : z, part(x, w, W), part(y, h, H)];
  }
  /** 以画面上一点(px, py)为中心缩放到 z 倍 */
  function zoomAt(d, W, H, vw, z, px, py) {
    var v = view(d, W, H, vw), k1 = Math.max(W / d[0], H / d[1]);
    var w = d[0] * k1 * clamp(z, zMin(d, W, H), Z_MAX), r = w / v.w;
    return fromRect(d, W, H, px - (px - v.x) * r, py - (py - v.y) * r, w);
  }
  /** 挪动(像素); 空出来的那个方向靠近正中时吸住 */
  function moveBy(d, W, H, vw, dx, dy) {
    var v = view(d, W, H, vw), n = fromRect(d, W, H, v.x + dx, v.y + dy, v.w);
    if (vw && vw[0]) n[0] = vw[0];
    if (!vw) n[0] = 1;
    if (v.w < W * 0.999 && Math.abs(n[1] - 0.5) * (W - v.w) < SNAP * W) n[1] = 0.5;
    if (v.h < H * 0.999 && Math.abs(n[2] - 0.5) * (H - v.h) < SNAP * H) n[2] = 0.5;
    return n;
  }
  function posOf(vw) { return vw ? { f: true, z: vw[0], x: vw[1], y: vw[2] } : { f: true }; }
  function vwOf(pos) { return pos && pos.f && pos.z !== undefined ? [pos.z, pos.x, pos.y] : null; }

  /** 点一下圆圈: 换到比现在大的下一档, 最大了回到小(同拍摄时)。lim [最小, 最大]; 返回 { v 大小, i 第几档 } */
  function nextSize(cur, lim) {
    var v = WIN_SIZES.map(function (x) { return clamp(x, lim[0], lim[1]); });
    for (var i = 0; i < v.length; i++) if (v[i] > cur + 0.005) return { v: v[i], i: i };
    return { v: v[0], i: 0 };
  }
  /** 圆圈上闪一下"小/中/大" */
  function flash(el, text) {
    el.setAttribute('data-size', text || '');
    el.classList.remove('is-sized');
    void el.offsetWidth;
    el.classList.add('is-sized');
  }

  /** 气泡还剩不剩次数; 剩就记一次 */
  var tipSeen = 0;
  function takeTip() {
    try { tipSeen = Math.max(tipSeen, Number(global.localStorage.getItem(TIP_KEY)) || 0); } catch (e) { /* 存不了就只记这一次打开的 */ }
    if (tipSeen >= TIP_TIMES) return false;
    tipSeen++;
    try { global.localStorage.setItem(TIP_KEY, String(tipSeen)); } catch (e) { /* 同上 */ }
    return true;
  }

  // ------------------------------------------------------------------ 模糊底

  var SMOOTH = 3, SMOOTH_AT = 4;   // 放大几次; 用第几号画布开始(0~2 缩小用, 3 是 dcn-motion.js 垫底用)
  var SPREAD = [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]];
  var tiny = [];
  function small(i, w, h) {
    var c = tiny[i] || (tiny[i] = global.document.createElement('canvas'));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    var g = c.getContext('2d');
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    return { c: c, g: g };
  }
  /**
   * 把 src 的 [sx, sy, sw, sh](像素)缩成短边 18 像素的小图(放大回来就是糊的)。大小和预览尺寸无关, 预览和成片一样糊。
   * 返回前先一倍一倍放大 3 次, 每次把错开一个像素的几份平均: iPhone 上直接放大会看出一格一格的方块
   */
  function shrink(src, sx, sy, sw, sh, W, H) {
    var out = null, s = Math.min(W, H);
    BLUR.forEach(function (n, i) {
      var c = small(i, Math.max(2, Math.round(W / s * n)), Math.max(2, Math.round(H / s * n)));
      c.g.fillStyle = '#000';
      c.g.fillRect(0, 0, c.c.width, c.c.height);
      if (out) c.g.drawImage(out, 0, 0, c.c.width, c.c.height); else c.g.drawImage(src, sx, sy, sw, sh, 0, 0, c.c.width, c.c.height);
      out = c.c;
    });
    for (var i = 0; i < SMOOTH; i++) {
      var b = small(SMOOTH_AT + i, out.width * 2, out.height * 2);
      SPREAD.forEach(function (d, n) {
        b.g.globalAlpha = 1 / (n + 1);
        b.g.drawImage(out, d[0], d[1], b.c.width, b.c.height);
      });
      b.g.globalAlpha = 1;
      out = b.c;
    }
    return out;
  }
  /** 用 src(原始宽高 iw ih)垫满 W×H: 居中裁成画面比例, 模糊, 再压暗 */
  function backdrop(g, src, iw, ih, W, H) {
    var k = Math.max(W / iw, H / ih), sw = W / k, sh = H / k;
    var b = shrink(src, (iw - sw) / 2, (ih - sh) / 2, sw, sh, W, H);
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.drawImage(b, 0, 0, W, H);
    g.fillStyle = 'rgba(0,0,0,' + (1 - DIM) + ')';
    g.fillRect(0, 0, W, H);
  }

  // ------------------------------------------------------------------ 预览框(手机和网页的位置窗口都用它)

  var PERSON_FULL = '<svg viewBox="0 0 90 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="90" height="160"/><circle cx="45" cy="62" r="16"/><path d="M10 160c0-46 14-72 35-72s35 26 35 72z"/></svg>';
  var PERSON = '<svg viewBox="0 0 90 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="90" height="90"/><circle cx="45" cy="36" r="17"/><path d="M8 100c0-28 14-42 37-42s37 14 37 42z"/></svg>';

  /**
   * host: 画面比例的空元素; onChange: 位置变了(拖动、缩放、按按钮)时调用; sizeName(i): 小中大三档的名字; tipText(): 圆圈前几次出现时气泡里的话; tagText(): 圆圈上一直挂着的小标签(前摄)。
   * 返回 { open(o), setRatio, press(kind), mode, pos, size, setSize, render }
   */
  function create(host, onChange, sizeName, tipText, tagText) {
    var doc = global.document;
    var s = { d: [9, 16], video: false, pos: null, p: null, s: null, back: [], ratio: [9, 16], win: WIN_SIZES[0], known: false, off: false };   // p s off: 圆圈挪到的位置、调过的大小、点 × 去掉了, 和图片位置分开记(换位置按钮时圆圈不动)
    var add = function (tag, cls, html) { var e = doc.createElement(tag); e.className = cls; if (html) e.innerHTML = html; host.appendChild(e); return e; };
    host.classList.add('pl-host');
    var person = add('div', 'pl-person', PERSON_FULL);
    var bg = add('canvas', 'pl-bg');
    var box = add('div', 'pl-img', '<img alt="" draggable="false"><i data-c="nw"></i><i data-c="ne"></i><i data-c="sw"></i><i data-c="se"></i>');
    var img = box.firstChild;
    var gx = add('span', 'pl-gx'), gy = add('span', 'pl-gy');
    var ring = add('div', 'pl-win', PERSON), tag = add('span', 'pl-tag'), knob = add('b', 'pl-size');
    var del = add('b', 'pl-del', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'), tip = add('div', 'pl-tip');
    tip.setAttribute('role', 'status');
    tip.hidden = true;
    img.addEventListener('load', function () { paintBg(); });

    function W() { return s.ratio[0]; }
    function H() { return s.ratio[1]; }
    function hOf(w) { return w * (W() / H()) / (s.d[0] / s.d[1]); }
    function maxW() { return Math.min(1, 1 / Math.max(1e-6, hOf(1))); }
    function minW() { return Math.min(maxW(), MIN_SHORT / Math.min(1, hOf(1) * H() / W())); }
    /** 实际摆在哪 [x, y, w, h](画面比例, 和手机上 dcn-overlay planCues / clipItem 的算法一样) */
    function rect() {
      var p = s.pos, w, h;
      if (p && p.f) { var v = view(s.d, W(), H(), vwOf(p)); return [v.x / W(), v.y / H(), v.w / W(), v.h / H()]; }
      if (p) {
        w = clamp(p.w, minW(), maxW()); h = hOf(w);
        return [clamp(p.x - w / 2, 0, 1 - w), clamp(p.y - h / 2, 0, 1 - h), w, h];
      }
      if (s.video) { w = Math.min(0.5, maxW()); h = hOf(w); return [(1 - w) / 2, (1 - h) / 2, w, h]; }
      var max = Math.max(s.d[0], s.d[1]) <= ICON_PX ? ICON_MAX : NEW_MAX;
      w = Math.min(max, max / Math.max(1e-6, hOf(1))); h = hOf(w);
      return [Math.min(MARGIN, 1 - w), Math.min(MARGIN * W() / H(), 1 - h), w, h];
    }
    /** 人像圆圈的中心和半宽半高(画面比例); p 空 = 右上角 */
    function ringAt(p) {
      var S = Math.min(W(), H()), z = s.s || s.win, hw = z / 2 * S / W(), hh = z / 2 * S / H();
      var d = [1 - WIN_MARGIN * S / W() - hw, WIN_MARGIN * S / H() + hh], c = p || d;
      return { x: clamp(c[0], hw, 1 - hw), y: clamp(c[1], hh, 1 - hh), hw: hw, hh: hh, d: d };
    }
    function ringSize(v) { v = clamp(v, WIN_MIN, WIN_MAX); s.s = Math.abs(v - s.win) < WIN_SNAP ? null : v; }
    /** 两根手指是不是按在圆圈上(中点在圈里, 手指离圈不远): 是就缩放圆圈, 不动图片 */
    function onRing(a, b) {
      if (ring.hidden || s.off) return false;
      var r = ring.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, k = r.width / 2;
      return Math.hypot((a.x + b.x) / 2 - x, (a.y + b.y) / 2 - y) <= k && Math.max(Math.hypot(a.x - x, a.y - y), Math.hypot(b.x - x, b.y - y)) <= k * 1.6;
    }
    function mode() { return !s.pos ? 'def' : !s.pos.f ? 'free' : isMax(s.d, W(), H(), vwOf(s.pos)) ? 'max' : 'fill'; }

    function paintBg() {
      bg.width = Math.max(2, Math.round(host.clientWidth / 2)); bg.height = Math.max(2, Math.round(host.clientHeight / 2));
      if (img.naturalWidth > 0) backdrop(bg.getContext('2d'), img, img.naturalWidth, img.naturalHeight, bg.width, bg.height);
    }
    function render() {
      var b = rect(), full = !!(s.pos && s.pos.f);
      box.style.left = b[0] * 100 + '%'; box.style.top = b[1] * 100 + '%';
      box.style.width = b[2] * 100 + '%'; box.style.height = b[3] * 100 + '%';
      box.classList.toggle('is-fill', full);
      bg.hidden = !(full && (b[2] < 0.999 || b[3] < 0.999));
      ring.hidden = !full;
      knob.hidden = tag.hidden = del.hidden = !full || s.off;
      ring.classList.toggle('is-off', s.off);   // 去掉人像后原地留个虚线圈, 点一下回来(只在这里看得到, 不进成片)
      var o = ringAt(s.p);
      ring.style.width = o.hw * 200 + '%';
      ring.style.left = (o.x - o.hw) * 100 + '%';
      ring.style.top = (o.y - o.hh) * 100 + '%';
      // × 和改大小的圆点在圈上, 朝画面中间的那一边(× 在上, 圆点在下), 不会出画面; 圆圈很小时往外推, 标签往另一边让
      var px = o.hw * 2 * host.clientWidth, out = clamp((90 - px) / 3, 0, 10), side = o.x > 0.5 ? -1 : 1;
      knob.style.left = del.style.left = 'calc(' + (o.x + o.hw * 0.707 * side) * 100 + '% + ' + out * side + 'px)';
      knob.style.top = 'calc(' + (o.y + o.hh * 0.707) * 100 + '% + ' + out + 'px)';
      del.style.top = 'max(' + 'calc(' + (o.y - o.hh * 0.707) * 100 + '% - ' + out + 'px), 14px)';
      // 标签骑在圆圈下沿, 圆圈贴着画面底时往里让
      tag.style.left = 'calc(' + o.x * 100 + '% - ' + out * side + 'px)';
      tag.style.top = 'min(' + (o.y + o.hh) * 100 + '%, calc(100% - 11px))';
      knob.classList.toggle('is-r', !(o.x > 0.5));
      var moving = !!g.on && g.moved;
      gx.hidden = !(moving && Math.abs(b[0] + b[2] / 2 - 0.5) < NEAR && b[2] < 0.999);
      gy.hidden = !(moving && Math.abs(b[1] + b[3] / 2 - 0.5) < NEAR && b[3] < 0.999);
      placeTip();
    }
    function changed() { render(); if (onChange) onChange(); }

    function hideTip() { tip.hidden = true; }
    function showTip() {
      var text = tipText && tipText();
      if (!text || !takeTip()) return;
      tip.textContent = text;
      tip.hidden = false;
      placeTip();
    }
    /** 气泡贴在圆圈下面(圆圈在下半边就贴上面), 尖角对着圆心, 不出画面 */
    function placeTip() {
      if (tip.hidden) return;
      if (ring.hidden) { hideTip(); return; }
      var o = ringAt(s.p), right = o.x > 0.5, low = o.y > 0.5, pc = function (v) { return v * 100 + '%'; };
      tip.style.left = right ? 'auto' : pc(o.x - o.hw);
      tip.style.right = right ? pc(1 - o.x - o.hw) : 'auto';
      tip.style.top = low ? 'auto' : 'calc(' + pc(o.y + o.hh) + ' + 24px)';
      tip.style.bottom = low ? 'calc(' + pc(1 - o.y + o.hh) + ' + 16px)' : 'auto';
      tip.style.maxWidth = 'calc(' + pc(right ? o.x + o.hw : 1 - o.x + o.hw) + ' - 8px)';
      tip.style.setProperty('--a', Math.round(o.hw * host.clientWidth) + 'px');
      tip.classList.toggle('is-right', right);
      tip.classList.toggle('is-up', low);
      // 预览框太矮放不下时, 宁可压住一点圆圈也不出画面
      if (tip.offsetTop < 4) { tip.style.top = '4px'; tip.style.bottom = 'auto'; }
      else if (tip.offsetTop + tip.offsetHeight > host.clientHeight - 4) { tip.style.top = 'auto'; tip.style.bottom = '4px'; }
    }

    /** 点位置按钮: 已经是这个位置时再点一次, 回到点它之前的样子(陛下 12-23 定) */
    function press(m) {
      var had = !ring.hidden;
      if (mode() === m) {
        if (m === 'def' && !s.back.length) return;
        var p = null;
        do { p = s.back.length ? s.back.pop() : null; s.pos = p; } while (s.back.length && mode() === m);
      } else {
        s.back.push(s.pos);
        s.pos = m === 'max' ? posOf([0, 0.5, 0.5]) : m === 'fill' ? { f: true } : null;
      }
      changed();
      if (!had && !ring.hidden && !s.off) showTip();
    }

    /** 自由摆放: 中心(cx, cy)和宽, 不出画面 */
    function free(cx, cy, w, snap) {
      w = clamp(w, minW(), maxW());
      var h = hOf(w);
      if (snap && Math.abs(cx - 0.5) < SNAP) cx = 0.5;
      if (snap && Math.abs(cy - 0.5) < SNAP) cy = 0.5;
      s.pos = { x: clamp(cx, w / 2, 1 - w / 2), y: clamp(cy, h / 2, 1 - h / 2), w: w };
    }

    // 手势: 一根手指(或鼠标)挪动、拖四角改大小; 两根手指缩放; 滚轮缩放
    var g = { on: null, pts: {}, moved: false };
    function pts() { return Object.keys(g.pts).map(function (k) { return g.pts[k]; }); }
    function begin(corner) {
      var a = pts(), r = host.getBoundingClientRect(), b = rect();
      g.r = r; g.b = b; g.vw = vwOf(s.pos); g.full = !!(s.pos && s.pos.f);
      if (a.length >= 2) g.on = { pinch: Math.max(1, Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y)), x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2, z: b[2] };
      else if (a.length === 1) g.on = { x: a[0].x, y: a[0].y, c: corner || '' };
      else g.on = null;
    }
    host.addEventListener('pointerdown', hideTip, true);   // 手一碰画面就收起, 不挡操作
    host.addEventListener('wheel', hideTip, { capture: true, passive: true });
    host.addEventListener('pointerdown', function (e) {
      if (e.button > 0 || Object.keys(g.pts).length >= 2) return;
      var one = g.ring ? (g.ring.two || g.ring.rs ? null : { id: g.ring.id, x: g.ring.px, y: g.ring.py }) : pts()[0], me = { id: e.pointerId, x: e.clientX, y: e.clientY };
      if (one && s.pos && s.pos.f && onRing(one, me)) {
        e.preventDefault();
        if (!g.ring) { one.id = +Object.keys(g.pts)[0]; g.pts = {}; g.on = null; g.moved = false; host.classList.remove('is-drag'); }
        g.ring = { two: [one, me], d: Math.max(1, Math.hypot(one.x - me.x, one.y - me.y)), s: s.s || s.win };
        try { host.setPointerCapture(e.pointerId); } catch (x) { /* 指针已经没了 */ }
        ring.classList.add('is-drag');
        return;
      }
      if (g.ring) return;
      if (!one && (ring.contains(e.target) || e.target === knob || del.contains(e.target))) {
        // 拖人像圆圈; 按在圆点上就是改大小(陛下 12-23); 点一下 × 去掉, 去掉后点虚线圈回来(陛下 12-24)
        e.preventDefault();
        var o = ringAt(s.p), rr = host.getBoundingClientRect(), kr = knob.getBoundingClientRect(), xr = del.getBoundingClientRect();
        var far = function (q) { return q.width ? Math.hypot(e.clientX - q.left - q.width / 2, e.clientY - q.top - q.height / 2) : 1e9; }, dk = far(kr), dx = far(xr);   // 按实际落点算, e.target 可能被浏览器挪到旁边
        g.ring = { id: e.pointerId, x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY, cx: o.x, cy: o.y, w: rr.width || 1, h: rr.height || 1, moved: false, del: dx <= 21 && dx < dk };
        if (dk <= 21 && !g.ring.del) {
          // 没挪过的贴着右上角变大变小, 挪过的绕着圆心
          var ax = rr.left + (s.p ? o.x : o.x + o.hw) * rr.width, ay = rr.top + (s.p ? o.y : o.y - o.hh) * rr.height;
          g.ring.rs = { x: ax, y: ay, d: Math.max(1, Math.hypot(e.clientX - ax, e.clientY - ay)), s: s.s || s.win };
        }
        try { host.setPointerCapture(e.pointerId); } catch (x) { /* 指针已经没了 */ }
        if (!s.off) ring.classList.add('is-drag');
        return;
      }
      var onImg = box.contains(e.target);
      if (!Object.keys(g.pts).length && !onImg && !(s.pos && s.pos.f) && e.pointerType === 'mouse') return;
      e.preventDefault();
      g.pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      g.moved = false;
      g.off = !onImg && !(s.pos && s.pos.f);   // 手指按在图片外面: 单指不挪, 等第二根手指来缩放
      try { host.setPointerCapture(e.pointerId); } catch (x) { /* 指针已经没了 */ }
      begin(e.target.getAttribute && e.target.getAttribute('data-c'));
      host.classList.add('is-drag');
    });
    host.addEventListener('pointermove', function (e) {
      var q = g.ring;
      if (q) {
        if (q.two) {
          q.two.forEach(function (a) { if (a.id === e.pointerId) { a.x = e.clientX; a.y = e.clientY; } });
          ringSize(q.s * Math.hypot(q.two[0].x - q.two[1].x, q.two[0].y - q.two[1].y) / q.d);
          changed();
          return;
        }
        if (e.pointerId !== q.id) return;
        q.px = e.clientX; q.py = e.clientY;
        if (q.rs) { ringSize(q.rs.s * Math.hypot(e.clientX - q.rs.x, e.clientY - q.rs.y) / q.rs.d); changed(); return; }
        if (!q.moved && Math.abs(e.clientX - q.x) + Math.abs(e.clientY - q.y) < (e.pointerType === 'mouse' ? 3 : 8)) return;
        q.moved = true;
        if (s.off) return;
        var o1 = ringAt([q.cx + (e.clientX - q.x) / q.w, q.cy + (e.clientY - q.y) / q.h]);
        // 拖回右上角附近就吸住, 等于没挪过
        s.p = Math.abs(o1.x - o1.d[0]) < SNAP && Math.abs(o1.y - o1.d[1]) < SNAP ? null : [o1.x, o1.y];
        changed();
        return;
      }
      if (!g.pts[e.pointerId] || !g.on) return;
      g.pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      var a = pts(), o = g.on, b = g.b, rw = g.r.width || 1, rh = g.r.height || 1;
      if (o.pinch) {
        if (a.length < 2) return;
        g.moved = true;
        var k = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) / o.pinch;
        var mx = (a[0].x + a[1].x) / 2, my = (a[0].y + a[1].y) / 2;
        if (g.full) {
          var v0 = g.vw || [1, 0.5, 0.5], z0 = Math.max(v0[0], zMin(s.d, W(), H()));
          var vw = zoomAt(s.d, W(), H(), v0, z0 * k, (o.x - g.r.left) / rw * W(), (o.y - g.r.top) / rh * H());
          s.pos = posOf(moveBy(s.d, W(), H(), vw, (mx - o.x) / rw * W(), (my - o.y) / rh * H()));
        } else free(b[0] + b[2] / 2 + (mx - o.x) / rw, b[1] + b[3] / 2 + (my - o.y) / rh, b[2] * k, true);
        changed();
        return;
      }
      var dx = (e.clientX - o.x) / rw, dy = (e.clientY - o.y) / rh;
      if (!g.moved && Math.abs(e.clientX - o.x) + Math.abs(e.clientY - o.y) < 3) return;
      if (g.off) return;
      g.moved = true;
      if (g.full) s.pos = posOf(moveBy(s.d, W(), H(), g.vw, dx * W(), dy * H()));
      else if (!o.c) free(b[0] + b[2] / 2 + dx, b[1] + b[3] / 2 + dy, b[2], true);
      else {
        // 拖角: 对角不动, 按横竖拖动量的平均改大小(保持图片比例)
        var west = o.c.indexOf('w') >= 0, north = o.c.indexOf('n') >= 0, q = b[3] / b[2];
        var ax = west ? b[0] + b[2] : b[0], ay = north ? b[1] + b[3] : b[1];
        var room = Math.min(west ? ax : 1 - ax, (north ? ay : 1 - ay) / q);
        var w = clamp(b[2] + ((west ? -dx : dx) + (north ? -dy : dy) / q) / 2, Math.min(minW(), room), Math.min(maxW(), room));
        free(west ? ax - w / 2 : ax + w / 2, north ? ay - w * q / 2 : ay + w * q / 2, w);
      }
      changed();
    });
    function up(e) {
      if (g.ring && (g.ring.id === e.pointerId || (g.ring.two && g.ring.two.some(function (a) { return a.id === e.pointerId; })))) {
        var q = g.ring;
        g.ring = null;
        ring.classList.remove('is-drag');
        if (e.type === 'pointerup' && !q.two && !q.moved && (s.off || q.del)) { s.off = !s.off; ring.classList.remove('is-sized'); changed(); return; }
        if (e.type === 'pointerup' && !q.two && !q.rs && !q.moved) {
          // 点一下: 换小中大。知道手机上的默认大小时, 换到那一档就是恢复默认; 网页不知道, 照点的记下来
          var n = nextSize(s.s || s.win, [WIN_MIN, WIN_MAX]);
          s.s = s.known && Math.abs(n.v - s.win) < WIN_SNAP ? null : n.v;
          changed();
          flash(ring, sizeName && sizeName(n.i));
        }
        return;
      }
      if (!g.pts[e.pointerId]) return;
      delete g.pts[e.pointerId];
      begin('');
      if (!g.on) { host.classList.remove('is-drag'); g.moved = false; render(); }
    }
    host.addEventListener('pointerup', up);
    host.addEventListener('pointercancel', up);
    host.addEventListener('wheel', function (e) {
      e.preventDefault();
      var k = Math.exp(-clamp(e.deltaY, -120, 120) / 600), b = rect(), r = host.getBoundingClientRect();
      if (!s.off && (ring.contains(e.target) || e.target === knob || del.contains(e.target))) ringSize((s.s || s.win) * k);   // 滚轮停在圆圈上: 缩放圆圈
      else if (s.pos && s.pos.f) {
        var vw = vwOf(s.pos) || [1, 0.5, 0.5], z = Math.max(vw[0], zMin(s.d, W(), H()));
        s.pos = posOf(zoomAt(s.d, W(), H(), vw, z * k, (e.clientX - r.left) / r.width * W(), (e.clientY - r.top) / r.height * H()));
      } else free(b[0] + b[2] / 2, b[1] + b[3] / 2, b[2] * k);
      changed();
    }, { passive: false });

    return {
      /** o: { src, w, h, video, pos, ratio: [宽, 高], win: 人像圆圈直径 / 画面短边 } */
      open: function (o) {
        s.d = [o.w > 0 ? o.w : 9, o.h > 0 ? o.h : 16];
        s.video = !!o.video; s.back = [];
        s.pos = o.pos && o.pos.f ? posOf(vwOf(o.pos)) : o.pos || null;
        s.p = o.pos && o.pos.p || null;
        s.s = o.pos && o.pos.s ? clamp(o.pos.s, WIN_MIN, WIN_MAX) : null;
        s.off = !!(o.pos && o.pos.off);
        if (o.ratio) s.ratio = o.ratio;
        s.known = o.win > 0;
        if (s.known) s.win = o.win;
        g.pts = {}; g.on = null; g.moved = false; g.ring = null;
        hideTip();
        tag.textContent = tagText ? tagText() : '';
        if (o.src) img.src = o.src; else img.removeAttribute('src');
        img.hidden = !o.src;
        box.classList.toggle('noimg', !o.src);
        render();
      },
      setSrc: function (src) { img.src = src; img.hidden = false; box.classList.remove('noimg'); },
      setRatio: function (r) { s.ratio = r; render(); },
      press: press,
      mode: mode,
      /** 铺满时人像圆圈是不是去掉了 */
      off: function () { return !!(s.pos && s.pos.f && s.off); },
      pos: function () {
        if (!s.pos || !s.pos.f || !(s.p || s.s || s.off)) return s.pos;
        var o = posOf(vwOf(s.pos));
        if (s.p) o.p = s.p.slice();
        if (s.s) o.s = s.s;
        if (s.off) o.off = true;
        return o;
      },
      /** 大小滑杆: 自由摆放是图片宽占画面的百分比, 铺满是相对"刚好铺满"的百分比 */
      size: function () {
        var c = function (v) { return Math.round(v * 100); };
        if (s.pos && s.pos.f) { var lo = zMin(s.d, W(), H()), vw = vwOf(s.pos); return { min: c(lo), max: Z_MAX * 100, value: c(vw ? Math.max(vw[0], lo) : 1) }; }
        return { min: c(minW()), max: c(maxW()), value: c(rect()[2]) };
      },
      setSize: function (v) {
        var b = rect();
        if (s.pos && s.pos.f) s.pos = posOf(zoomAt(s.d, W(), H(), vwOf(s.pos) || [1, 0.5, 0.5], v / 100, W() / 2, H() / 2));
        else free(b[0] + b[2] / 2, b[1] + b[3] / 2, v / 100);
        changed();
      },
      render: function () { paintBg(); render(); }
    };
  }

  global.DcnPlace = { create: create, view: view, isMax: isMax, zMin: zMin, zoomAt: zoomAt, moveBy: moveBy, vwOf: vwOf, backdrop: backdrop, shrink: shrink, small: small, DIM: DIM, WIN_MIN: WIN_MIN, WIN_MAX: WIN_MAX, WIN_SNAP: WIN_SNAP, WIN_SIZES: WIN_SIZES, nextSize: nextSize, flash: flash };
}(window));
