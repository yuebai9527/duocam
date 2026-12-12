/**
 * dcn-rich.js - 提词稿的格式(加粗、颜色、停顿、分段)
 *
 * App 和电脑端网页共用这一份(网页端是 web/rich.js, 发布时从这里拷过去, 不要分别改)。
 *
 * 带格式的稿子存成一段简单标记(稿子的 rich 字段), 同时照旧存纯文字(text 字段: 去掉标记和停顿),
 * 所以只认 text 的旧代码(字数统计、旧版本 App)照常能用。没有 rich 的稿子就是纯文字。
 *
 * 标记:
 *   <b>重点</b>              加粗
 *   <c r>强调</c>            颜色: y 黄 / r 红 / g 绿 / u 蓝
 *   <p 2>                    停顿 2 秒(0.5 ~ 10 秒), 提词滚到这里停住再继续
 *   换行就是换行; 空行分段。文字里的 & 和 < 写成 &amp; 和 &lt;
 * 加粗和颜色可以套在一起: <c r><b>很重要</b></c>
 */
(function (global) {
  'use strict';

  var COLORS = { y: '#ffd93b', r: '#ff6b6b', g: '#3ddc97', u: '#5ab0ff' };
  var COLOR_KEYS = ['y', 'r', 'g', 'u'];
  var PAUSE_MIN = 0.5;
  var PAUSE_MAX = 10;
  var BOLD_WEIGHT = 700;

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function unesc(s) { return s.replace(/&lt;/g, '<').replace(/&amp;/g, '&'); }

  function clampPause(n) {
    n = Math.round(Number(n) * 2) / 2;
    if (!(n > 0)) n = 1;
    return Math.max(PAUSE_MIN, Math.min(PAUSE_MAX, n));
  }

  /**
   * 标记 → 片段列表: { text, b, c } 或 { pause: 秒 }。
   * 写错的标记(不认识的标签、没关上的)按文字处理或忽略, 不会出错。
   */
  function parse(markup) {
    var out = [];
    var bold = 0, colors = [];
    var re = /<(\/?)(b|c|p)(?:\s+([^>]*))?>/g;
    var last = 0, m;
    markup = String(markup || '');
    function push(text) {
      if (!text) return;
      text = unesc(text);
      var c = colors.length ? colors[colors.length - 1] : '';
      var prev = out[out.length - 1];
      if (prev && prev.text !== undefined && prev.b === !!bold && prev.c === c) prev.text += text;
      else out.push({ text: text, b: !!bold, c: c });
    }
    while ((m = re.exec(markup))) {
      push(markup.slice(last, m.index));
      last = re.lastIndex;
      var close = m[1] === '/', tag = m[2], arg = (m[3] || '').trim();
      if (tag === 'b') bold = Math.max(0, bold + (close ? -1 : 1));
      else if (tag === 'c') {
        if (close) colors.pop();
        else colors.push(COLORS[arg] ? arg : '');
      } else if (tag === 'p' && !close) out.push({ pause: clampPause(arg) });
    }
    push(markup.slice(last));
    return out;
  }

  /** 片段列表 → 标记(只在格式变化的地方开关标签) */
  function build(parts) {
    var s = '';
    var curB = false, curC = '';
    function setFmt(b, c) {
      if (b === curB && c === curC) return;
      if (curB) s += '</b>';
      if (curC) s += '</c>';
      if (c) s += '<c ' + c + '>';
      if (b) s += '<b>';
      curB = b;
      curC = c;
    }
    parts.forEach(function (p) {
      if (p.pause) {
        setFmt(false, '');
        s += '<p ' + clampPause(p.pause) + '>';
        return;
      }
      if (!p.text) return;
      // 换行不带格式(编辑器里一行的格式不会延续到下一行)
      p.text.split('\n').forEach(function (line, i) {
        if (i) { setFmt(false, ''); s += '\n'; }
        if (line) { setFmt(!!p.b, p.c || ''); s += esc(line); }
      });
    });
    setFmt(false, '');
    return s;
  }

  /** 标记 → 纯文字(停顿去掉) */
  function toPlain(markup) {
    return parse(markup).map(function (p) { return p.text || ''; }).join('');
  }

  /** 停顿一共多少秒 */
  function pauseSeconds(markup) {
    return parse(markup).reduce(function (a, p) { return a + (p.pause || 0); }, 0);
  }

  /** 有没有任何格式(没有的话就不用存 rich, 当纯文字稿) */
  function hasFormat(markup) {
    return parse(markup).some(function (p) { return p.pause || p.b || p.c; });
  }

  /** 稿子 → 标记: 有 rich 用 rich, 没有就把纯文字转义 */
  function ofScript(s) {
    return s && typeof s.rich === 'string' && s.rich ? s.rich : esc(s && s.text || '');
  }

  // ===================================================================== 显示

  /**
   * 把标记画进一个元素(提词板、预览、编辑器)。
   * opts.editable: 编辑器用, 停顿做成不能编辑的小块; opts.pauseLabel(秒) 返回停顿上显示的字;
   * opts.paragraphs: 在每段开头放一个空的定位点(class="rp"), 用来跳段。
   */
  function render(markup, el, opts) {
    opts = opts || {};
    var doc = el.ownerDocument;
    el.textContent = '';
    var label = opts.pauseLabel || function (sec) { return '⏸ ' + sec + 's'; };
    var atLineStart = true, prevBlank = true;
    function anchor() {
      if (!opts.paragraphs) return;
      var a = doc.createElement('span');
      a.className = 'rp';
      el.appendChild(a);
    }
    parse(markup).forEach(function (p) {
      if (p.pause) {
        if (atLineStart && prevBlank) anchor();
        atLineStart = false;
        prevBlank = false;
        var z = doc.createElement('span');
        z.className = 'rz';
        z.setAttribute('data-s', String(p.pause));
        z.textContent = label(p.pause);
        if (opts.editable) z.contentEditable = 'false';
        el.appendChild(z);
        return;
      }
      // 按行拆开, 方便在段首放定位点
      p.text.split('\n').forEach(function (line, i) {
        if (i) {
          el.appendChild(doc.createTextNode('\n'));
          prevBlank = atLineStart;
          atLineStart = true;
        }
        if (!line) return;
        if (atLineStart && (prevBlank || !opts.blankParagraphs)) anchor();
        atLineStart = false;
        prevBlank = false;
        var node;
        if (p.b || p.c) {
          node = doc.createElement('span');
          if (p.b) node.style.fontWeight = String(BOLD_WEIGHT);
          if (p.c) { node.style.color = COLORS[p.c]; node.setAttribute('data-c', p.c); }
          if (p.b) node.setAttribute('data-b', '1');
          node.textContent = line;
        } else {
          node = doc.createTextNode(line);
        }
        el.appendChild(node);
      });
    });
  }

  // ===================================================================== 编辑器 → 标记

  function hexOf(color) {
    var m = /^rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(color || '');
    if (!m) return String(color || '').toLowerCase();
    return '#' + [m[1], m[2], m[3]].map(function (v) { return ('0' + Number(v).toString(16)).slice(-2); }).join('');
  }

  function colorKey(css) {
    var h = hexOf(css);
    for (var k in COLORS) if (COLORS[k] === h) return k;
    return '';
  }

  var BLOCK_RE = /^(DIV|P|LI|H[1-6]|BLOCKQUOTE|PRE)$/;

  /**
   * 编辑器(contenteditable)里的内容 → 标记。
   * 加粗、颜色看计算后的样式, 所以不管浏览器用 <b>、<font> 还是 style 实现都能认出来;
   * <div>/<p>/<br> 按换行算; 停顿小块(class="rz")按停顿算。
   */
  function fromDom(root) {
    var win = root.ownerDocument.defaultView;
    var parts = [];
    var atStart = true;   // 输出停在一行的开头
    function nl() { parts.push({ text: '\n', b: false, c: '' }); atStart = true; }
    function hasContent(el) { return (el.textContent || '').replace(/[\u200b\s]/g, '') !== '' || !!el.querySelector('.rz'); }
    function walk(node) {
      if (node.nodeType === 3) {
        var s = node.nodeValue.replace(/\u00a0/g, ' ').replace(/\u200b/g, '');
        if (!s) return;
        var cs = win.getComputedStyle(node.parentNode);
        parts.push({ text: s, b: Number(cs.fontWeight) >= 600 || cs.fontWeight === 'bold', c: colorKey(cs.color) });
        atStart = /\n$/.test(s);
        return;
      }
      if (node.nodeType !== 1) return;
      if (node.classList.contains('rz')) {
        parts.push({ pause: clampPause(node.getAttribute('data-s')) });
        atStart = false;
        return;
      }
      if (node.nodeName === 'BR') {
        // 块里最后一个 <br> 跟在文字后面时只是浏览器补的, 换行由块结束来算
        var par = node.parentNode;
        if (!node.nextSibling && par !== root && BLOCK_RE.test(par.nodeName) && hasContent(par)) return;
        nl();
        return;
      }
      var block = node !== root && BLOCK_RE.test(node.nodeName);
      if (block && !atStart) nl();
      for (var ch = node.firstChild; ch; ch = ch.nextSibling) walk(ch);
      if (block && !atStart) nl();
    }
    walk(root);
    var out = build(parts);
    return out.replace(/\n$/, '');
  }

  /** 纯文字超过 max 个字时截断(格式保留在截断前的部分) */
  function truncate(markup, max) {
    var left = max;
    var parts = [];
    parse(markup).forEach(function (p) {
      if (left <= 0) return;
      if (p.pause) { parts.push(p); return; }
      var s = p.text.slice(0, left);
      left -= s.length;
      parts.push({ text: s, b: p.b, c: p.c });
    });
    return build(parts);
  }

  var api = {
    truncate: truncate,
    COLORS: COLORS,
    COLOR_KEYS: COLOR_KEYS,
    PAUSE_MIN: PAUSE_MIN,
    PAUSE_MAX: PAUSE_MAX,
    esc: esc,
    parse: parse,
    build: build,
    toPlain: toPlain,
    pauseSeconds: pauseSeconds,
    hasFormat: hasFormat,
    ofScript: ofScript,
    render: render,
    fromDom: fromDom,
    clampPause: clampPause
  };
  global.DcnRich = api;
}(typeof window !== 'undefined' ? window : globalThis));
