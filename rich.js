/**
 * dcn-rich.js - 提词稿的格式(加粗、颜色、停顿、列表、分段)
 *
 * App 和电脑端网页共用这一份(网页端是 web/rich.js, 发布时从这里拷过去, 不要分别改)。
 *
 * 带格式的稿子存成一段简单标记(稿子的 rich 字段), 同时照旧存纯文字(text 字段: 去掉标记和停顿,
 * 列表换成 "• " / "1. " 开头), 所以只认 text 的旧代码(字数统计、旧版本 App)照常能用。没有 rich 的稿子就是纯文字。
 *
 * 标记:
 *   <b>重点</b>              加粗
 *   <c r>强调</c>            颜色: y 黄 / r 红 / g 绿 / u 蓝
 *   <p 2>                    停顿 2 秒(0.5 ~ 10 秒), 提词滚到这里停住再继续
 *   <i KEY 3 名字>           图片标记: 提词滚到这里时(念到这里)记下时间, 剪辑时自动把这张图片加进视频, 显示 3 秒(最少 0.5 秒, 不设上限)。
 *                            KEY 是图片内容的指纹(imageKey), 名字只用来显示(里面的 > 写成 &gt;)
 *   <i KEY 3 @0.3,0.2,0.4 名字>  图片标记带位置(1.1.8, 电脑端设): 图片中心在画面的 (30%, 20%), 宽占画面宽的 40%(高按图片比例);
 *   <i KEY 3 @f 名字>        铺满画面。没有 @ 这一项就是默认位置(画面左上角)
 *   <i KEY 3 @f @z1.5,0.4,0.6 名字>  铺满后又放大到 1.5 倍、挪过(1.4.0, 含义见 dcn-place.js); 旧版 App 按普通铺满显示
 *   铺满和居中最大后面还可以跟 @p0.24,0.58       人像圆圈的中心放在画面这里(1.4.0); 没有就在右上角
 *   再后面可以跟 @s0.4                    人像圆圈的直径 / 画面短边; 没有就跟随手机设置里的小窗大小
 *   最后可以跟 @x                         这张图片出现时不要人像圆圈(位置和大小照样留着, 恢复时用)
 *   <i KEY 3 @0.5,0.5,1 名字>  居中最大: 整张图都看得见(1.4.0 起按铺满处理, 空出的地方垫模糊底; 旧版是居中放到最大)
 *   <v ID @0.5,0.5,0.6 名字> 视频片段标记(1.1.8): 念到这里时把这段视频叠进画面(原声压低保留), 位置写法同图片(可省略 = 铺满)。
 *                            视频本身不进稿子(扫码传不了这么大), ID 是网页或手机随机起的编号, 手机上第一次用到时从相册选一次, 按 ID 记住
 *   <l b> / <l n>            放在行首: 这一行是项目编号(•) / 数字编号(1. 2. 3.); <l b2> / <l n2> 是缩进一级(◦ / a. b. c.)
 *   换行就是换行; 空行分段。文字里的 & 和 < 写成 &amp; 和 &lt;
 * 加粗和颜色可以套在一起: <c r><b>很重要</b></c>
 *
 * 数字编号自动算: 连着的同级编号行依次 1. 2. 3.; 中间夹空行不断号, 夹一行普通文字从 1 重新开始。
 */
(function (global) {
  'use strict';

  var COLORS = { y: '#ffd93b', r: '#ff6b6b', g: '#3ddc97', u: '#5ab0ff' };
  var COLOR_KEYS = ['y', 'r', 'g', 'u'];
  var PAUSE_MIN = 0.5;
  var PAUSE_MAX = 10;
  var MEDIA_MAX = 30;   // 一条视频最多带 30 个图片和视频(陛下 12-20 定), 稿子里多插的不会加进视频
  var IMG_SEC_MIN = 0.5, IMG_SEC_MAX = 86400, IMG_SEC_DEF = 8;   // 陛下 12-17 定: 不设上限(86400 只防乱填的天文数字), 比录像长就显示到结尾; 默认 8 秒(陛下 12-14 定)
  var BOLD_WEIGHT = 700;
  var LIST_RE = /^([bn])(2)?$/;      // 列表: b 项目 / n 数字, 后面跟 2 是第二级
  var MARK_A = '';             // 改列表时临时标出光标位置(私用区字符, 稿子里不会有)
  var MARK_B = '';

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function unesc(s) { return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'); }
  function escName(s) { return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/[\r\n]+/g, ' ').trim(); }

  function clampPause(n) {
    n = Math.round(Number(n) * 2) / 2;
    if (!(n > 0)) n = 1;
    return Math.max(PAUSE_MIN, Math.min(PAUSE_MAX, n));
  }

  function clampImgSec(n) {
    var raw = Number(n);
    n = Math.round(raw * 2) / 2;
    // 填得太小(如 0.2 秒)取最短 0.5 秒, 不悄悄换成默认 8 秒
    if (!(n > 0) || !isFinite(n)) n = n === Infinity ? IMG_SEC_MAX : (raw > 0 ? IMG_SEC_MIN : IMG_SEC_DEF);
    return Math.max(IMG_SEC_MIN, Math.min(IMG_SEC_MAX, n));
  }

  /** 图片内容的指纹(两路 FNV-1a 32 位, 36 进制): 网页和手机对同一张图算出来一样, 用来在标记里认图 */
  function imageKey(data) {
    var a = 0x811c9dc5, b = 0x01000193 ^ 0x5bd1e995;
    data = String(data || '');
    for (var i = 0; i < data.length; i++) {
      var c = data.charCodeAt(i);
      a = Math.imul(a ^ c, 0x01000193) >>> 0;
      b = Math.imul(b ^ c, 0x01000193 ^ 0x2f) >>> 0;
    }
    return a.toString(36) + b.toString(36);
  }

  var POS_RE = /^@(f|[0-9.]+,[0-9.]+,[0-9.]+)(?:\s+@z([0-9.]+),([0-9.]+),([0-9.]+))?(?:\s+@p([0-9.]+),([0-9.]+))?(?:\s+@s([0-9.]+))?(\s+@x)?$/;
  /** 图片位置(铺满的可以带 p: [横, 纵] 人像圆圈的中心, s: 圆圈直径 / 画面短边, off: 不要圆圈): '@f' → { f: true }; '@f @z倍数,横,纵' → { f: true, z, x, y }; '@cx,cy,w' → { x, y, w }(都是画面比例); 写错了返回 null(默认位置) */
  function parsePos(s) {
    var m = POS_RE.exec(String(s || '').trim());
    if (!m) return null;
    var p = m[5] === undefined ? null : [Number(m[5]), Number(m[6])];
    var size = Number(m[7]);
    var full = function (o) { if (p && p[0] <= 1 && p[1] <= 1) o.p = p; if (size > 0 && size <= 1) o.s = size; if (m[8]) o.off = true; return o; };
    if (m[1] === 'f') {
      var z = m[2] === undefined ? [] : [m[2], m[3], m[4]].map(Number);
      return z.length && z.every(isFinite) && z[0] <= 10 && z[1] <= 1 && z[2] <= 1 ? full({ f: true, z: z[0], x: z[1], y: z[2] }) : full({ f: true });
    }
    if (m[1] === '0.5,0.5,1') return full({ f: true, z: 0, x: 0.5, y: 0.5 });   // 居中最大
    var v = m[1].split(',').map(Number);
    if (!v.every(function (n) { return n >= 0 && n <= 1; }) || !(v[2] > 0)) return null;
    return { x: v[0], y: v[1], w: v[2] };
  }
  function posStr(pos) {
    if (!pos) return '';
    if (pos.f) {
      var nums = function (a) { return a.map(function (n) { return Math.round(n * 1000) / 1000; }).join(','); };
      var tail = (pos.p ? ' @p' + nums(pos.p) : '') + (pos.s ? ' @s' + nums([pos.s]) : '') + (pos.off ? ' @x' : '');
      if (pos.z === undefined) return '@f' + tail;
      if (pos.z === 0 && pos.x === 0.5 && pos.y === 0.5) return '@0.5,0.5,1' + tail;
      return '@f @z' + nums([pos.z, pos.x, pos.y]) + tail;
    }
    var r = function (n) { return String(Math.round(Math.max(0, Math.min(1, Number(n) || 0)) * 1000) / 1000); };
    return pos.w > 0 ? '@' + r(pos.x) + ',' + r(pos.y) + ',' + r(pos.w) : '';
  }

  function parseImg(arg) {
    var m = /^([0-9a-z]+)(?:\s+([0-9.]+))?(?:\s+(@\S+(?:\s+@z[0-9.,]+)?(?:\s+@p[0-9.,]+)?(?:\s+@s[0-9.]+)?(?:\s+@x(?=\s|$))?))?(?:\s+([\s\S]*))?$/.exec(arg);
    if (!m) return null;
    var pos = parsePos(m[3]);
    var n = (m[3] && !pos ? m[3] + ' ' : '') + (m[4] || '');
    var p = { img: m[1], d: clampImgSec(m[2]), n: unesc(n.trim()) };
    if (pos) p.pos = pos;
    return p;
  }

  /** 视频标记: 'ID [@位置] [名字]' → { vid, n, pos } */
  function parseVid(arg) {
    var m = /^([0-9a-z]{4,24})(?:\s+(@\S+(?:\s+@z[0-9.,]+)?(?:\s+@p[0-9.,]+)?(?:\s+@s[0-9.]+)?(?:\s+@x(?=\s|$))?))?(?:\s+([\s\S]*))?$/.exec(arg);
    if (!m) return null;
    var pos = parsePos(m[2]);
    var p = { vid: m[1], n: unesc(((m[2] && !pos ? m[2] + ' ' : '') + (m[3] || '')).trim()) };
    if (pos) p.pos = pos;
    return p;
  }
  /** 新视频标记的编号: 8 位小写字母数字 */
  function newVid() {
    var s = '';
    while (s.length < 8) s += Math.floor(Math.random() * 36).toString(36);
    return s;
  }

  function normList(arg) {
    var m = LIST_RE.exec(String(arg || '').trim());
    return m ? m[1] + (m[2] || '') : 'b';
  }

  /**
   * 标记 → 片段列表: { text, b, c } / { pause: 秒 } / { list: 'b' | 'n' | 'b2' | 'n2' }。
   * 写错的标记(不认识的标签、没关上的)按文字处理或忽略, 不会出错。
   */
  function parse(markup) {
    var out = [];
    var bold = 0, colors = [];
    var re = /<(\/?)(b|c|p|l|i|v)(?:\s+([^>]*))?>/g;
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
      else if (tag === 'l' && !close) out.push({ list: normList(arg) });
      else if (tag === 'i' && !close) { var im = parseImg(arg); if (im) out.push(im); }
      else if (tag === 'v' && !close) { var vm = parseVid(arg); if (vm) out.push(vm); }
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
      if (p.list) {
        setFmt(false, '');
        s += '<l ' + normList(p.list) + '>';
        return;
      }
      if (p.img) {
        setFmt(false, '');
        var nm = escName(p.n);
        var ps = posStr(p.pos);
        s += '<i ' + p.img + ' ' + clampImgSec(p.d) + (ps ? ' ' + ps : '') + (nm ? ' ' + nm : '') + '>';
        return;
      }
      if (p.vid) {
        setFmt(false, '');
        var vn = escName(p.n), vp = posStr(p.pos);
        s += '<v ' + p.vid + (vp ? ' ' + vp : '') + (vn ? ' ' + vn : '') + '>';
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

  function letters(n) {
    var s = '';
    while (n > 0) { n--; s = String.fromCharCode(97 + n % 26) + s; n = Math.floor(n / 26); }
    return s;
  }

  /**
   * 标记 → 行: [{ list: '' | 'b' | 'n' | 'b2' | 'n2', mark: '•' | '1.' ..., parts: [{text,b,c} | {pause}] }]
   * mark 是列表行前面显示的符号或编号。
   */
  function lines(markup) {
    var cur = { list: '', parts: [] };
    var out = [cur];
    parse(markup).forEach(function (p) {
      if (p.list) { cur.list = p.list; return; }
      if (p.pause || p.img || p.vid) { cur.parts.push(p); return; }
      p.text.split('\n').forEach(function (t, i) {
        if (i) { cur = { list: '', parts: [] }; out.push(cur); }
        if (t) cur.parts.push({ text: t, b: p.b, c: p.c });
      });
    });
    var n1 = 0, n2 = 0;
    out.forEach(function (l) {
      l.mark = '';
      var blank = !l.parts.some(function (p) { return p.pause || p.img || p.vid || /\S/.test(p.text.replace(/[]/g, '')); });
      if (!l.list) {
        if (!blank) { n1 = 0; n2 = 0; }
        return;
      }
      if (l.list.length === 1) {
        n2 = 0;
        if (l.list === 'n') l.mark = (++n1) + '.';
        else { n1 = 0; l.mark = '•'; }
      } else if (l.list === 'n2') l.mark = letters(++n2) + '.';
      else { n2 = 0; l.mark = '◦'; }
    });
    return out;
  }

  /** 标记 → 纯文字(停顿去掉, 列表行前面加上符号或编号, 第二级多缩进四格) */
  function toPlain(markup) {
    return lines(markup).map(function (l) {
      var s = l.parts.map(function (p) { return p.text || ''; }).join('');
      return l.list ? (l.list.length > 1 ? '    ' : '') + l.mark + ' ' + s : s;
    }).join('\n');
  }

  /** 停顿一共多少秒 */
  function pauseSeconds(markup) {
    return parse(markup).reduce(function (a, p) { return a + (p.pause || 0); }, 0);
  }

  /** 有没有任何格式(没有的话就不用存 rich, 当纯文字稿) */
  function hasFormat(markup) {
    return parse(markup).some(function (p) { return p.pause || p.img || p.vid || p.b || p.c || p.list; });
  }

  /** 稿子里的图片标记, 按出现顺序: [{ img: KEY, d: 秒, n: 名字 }] */
  function images(markup) {
    return parse(markup).filter(function (p) { return p.img; });
  }
  /** 稿子里的视频标记, 按出现顺序: [{ vid, n, pos }] */
  function videos(markup) {
    return parse(markup).filter(function (p) { return p.vid; });
  }
  /** 图片改名: 把稿子里这张图片(key)的标记名字都换成 name, 秒数不动 */
  function renameImage(markup, key, name) {
    var nm = escName(name);
    return String(markup || '').replace(/<i ([0-9a-z]+)((?:\s+[0-9.]+)?)((?:\s+@\S+(?:\s+@z[0-9.,]+)?)?)(?:\s+[^>]*)?>/g, function (all, k, sec, pos) {
      if (pos && !parsePos(pos)) pos = '';
      return k === key ? '<i ' + k + sec + pos + (nm ? ' ' + nm : '') + '>' : all;
    });
  }
  /** 电脑上粘贴截图自动起的名字("截图 14:04"、"Screenshot 14:04 (2)")显示时去掉时间和重名编号, 只显示"截图"(陛下 12-21 定: 时间容易误会, 有编号就分得清) */
  function shownName(n) {
    var m = /^(截图|Screenshot) \d{1,2}:\d{2}(?: \(\d+\))?$/.exec(String(n || ''));
    return m ? m[1] : (n || '');
  }
  /** 标记上显示的名字: 自动起的"截图""粘贴的图片""视频"这类名字不显示(陛下 12-21: 有编号和缩略图就分得清, 这些字多余), 自己起的名字照常显示 */
  var AUTO_NAMES = { '截图': 1, 'Screenshot': 1, '粘贴的图片': 1, 'Pasted image': 1, '视频': 1, 'Video': 1 };
  function chipName(n) { var s = shownName(n); return AUTO_NAMES[s] ? '' : s; }
  /** 图片标记上的名字: 只显示自己改过的名字(图片带 named 标记), 自动起的、原文件名都不显示(陛下 12-21 定) */
  function iconName(c) { return c && c.named ? shownName(c.name) : ''; }
  /** 稿子里用到几张不同的图片 */
  function imageCount(markup) {
    var seen = {};
    images(markup).forEach(function (p) { seen[p.img] = 1; });
    return Object.keys(seen).length;
  }

  /** 稿子 → 标记: 有 rich 用 rich, 没有就把纯文字转义 */
  function ofScript(s) {
    return s && typeof s.rich === 'string' && s.rich ? s.rich : esc(s && s.text || '');
  }

  // ===================================================================== 显示

  /**
   * 把标记画进一个元素(提词板、预览、编辑器)。
   * 普通行是文字(用换行符分开), 列表行是一个 <div class="rl" data-l="n" data-mark="1.">, 符号由 CSS ::before 显示。
   * opts.editable: 编辑器用, 停顿做成不能编辑的小块, 空的列表行放一个 <br> 让光标能停进去;
   * opts.pauseLabel(秒) 返回停顿上显示的字;
   * opts.paragraphs: 在每行(opts.blankParagraphs 时只在空行后的段首)开头放一个空的定位点(class="rp"), 用来跳段。
   */
  function render(markup, el, opts) {
    opts = opts || {};
    var doc = el.ownerDocument;
    el.textContent = '';
    var label = opts.pauseLabel || function (sec) { return sec + 's'; };
    var ls = lines(markup);
    var prevBlank = true;
    ls.forEach(function (line, i) {
      var host = el;
      var filled = line.parts.length > 0;
      if (line.list) {
        host = doc.createElement('div');
        host.className = 'rl rl-' + line.list;
        host.setAttribute('data-l', line.list);
        host.setAttribute('data-mark', line.mark);
        el.appendChild(host);
      }
      if (opts.paragraphs && (filled || line.list) && (prevBlank || !opts.blankParagraphs)) {
        var a = doc.createElement('span');
        a.className = 'rp';
        host.appendChild(a);
      }
      line.parts.forEach(function (p) {
        if (p.pause) {
          var z = doc.createElement('span');
          z.className = 'rz';
          z.setAttribute('data-s', String(p.pause));
          z.textContent = label(p.pause);
          if (opts.editable) z.contentEditable = 'false';
          host.appendChild(z);
          return;
        }
        if (p.img) {
          var g = doc.createElement('span');
          g.className = 'ri';
          g.setAttribute('data-k', p.img);
          g.setAttribute('data-d', String(p.d));
          g.setAttribute('data-n', p.n || '');
          if (p.pos) g.setAttribute('data-pos', posStr(p.pos));
          g.textContent = opts.imageLabel ? opts.imageLabel(p) : (p.n || '?');
          if (opts.editable) g.contentEditable = 'false';
          host.appendChild(g);
          return;
        }
        if (p.vid) {
          var vg = doc.createElement('span');
          vg.className = 'rv';
          vg.setAttribute('data-v', p.vid);
          vg.setAttribute('data-n', p.n || '');
          if (p.pos) vg.setAttribute('data-pos', posStr(p.pos));
          vg.textContent = opts.videoLabel ? opts.videoLabel(p) : (p.n || '?');
          if (opts.editable) vg.contentEditable = 'false';
          host.appendChild(vg);
          return;
        }
        var node;
        if (p.b || p.c) {
          node = doc.createElement('span');
          if (p.b) node.style.fontWeight = String(BOLD_WEIGHT);
          if (p.c) { node.style.color = COLORS[p.c]; node.setAttribute('data-c', p.c); }
          if (p.b) node.setAttribute('data-b', '1');
          node.textContent = p.text;
        } else {
          node = doc.createTextNode(p.text);
        }
        host.appendChild(node);
      });
      if (line.list && !filled && opts.editable) host.appendChild(doc.createElement('br'));
      // 编辑器里最后一行是空的普通行(例如列表后面回车退出): 放一个 <br> 占住这一行, 光标才停得进去
      var visible = line.parts.some(function (p) { return p.pause || p.img || p.vid || p.text.replace(/[\uE000\uE001]/g, ''); });
      if (opts.editable && !line.list && !visible && i > 0 && i === ls.length - 1) {
        host.appendChild(doc.createElement('br'));
        return;
      }
      // 普通行后面接换行符; 列表行本身是块, 前后自然换行, 不用再加
      if (!line.list && i < ls.length - 1) el.appendChild(doc.createTextNode('\n'));
      prevBlank = !filled && !line.list;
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

  function isItem(node) { return node.nodeType === 1 && node.classList.contains('rl') && node.hasAttribute('data-l'); }

  /**
   * 编辑器(contenteditable)里的内容 → 标记。
   * 加粗、颜色看计算后的样式, 所以不管浏览器用 <b>、<font> 还是 style 实现都能认出来;
   * <div>/<p>/<br> 按换行算; 停顿小块(class="rz")按停顿算; 列表行(class="rl")按 data-l 算。
   */
  function fromDom(root) {
    var win = root.ownerDocument.defaultView;
    var parts = [];
    var atStart = true;   // 输出停在一行的开头
    function nl() { parts.push({ text: '\n', b: false, c: '' }); atStart = true; }
    function hasContent(el) { return (el.textContent || '').replace(/[​\s]/g, '') !== '' || !!el.querySelector('.rz, .ri, .rv'); }
    function walk(node) {
      if (node.nodeType === 3) {
        var s = node.nodeValue.replace(/ /g, ' ').replace(/​/g, '');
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
      if (node.classList.contains('ri')) {
        if (node.getAttribute('data-k')) {
          var ip = { img: node.getAttribute('data-k'), d: clampImgSec(node.getAttribute('data-d')), n: node.getAttribute('data-n') || '' };
          var pp = parsePos(node.getAttribute('data-pos'));
          if (pp) ip.pos = pp;
          parts.push(ip);
        }
        atStart = false;
        return;
      }
      if (node.classList.contains('rv')) {
        if (node.getAttribute('data-v')) {
          var vp2 = { vid: node.getAttribute('data-v'), n: node.getAttribute('data-n') || '' };
          var vpp = parsePos(node.getAttribute('data-pos'));
          if (vpp) vp2.pos = vpp;
          parts.push(vp2);
        }
        atStart = false;
        return;
      }
      if (node.nodeName === 'BR') {
        // 块里最后一个 <br> 跟在文字后面(或是空列表行里占位的)时只是浏览器补的, 换行由块结束来算
        var par = node.parentNode;
        if (!node.nextSibling && par !== root && BLOCK_RE.test(par.nodeName) && (hasContent(par) || isItem(par))) return;
        nl();
        return;
      }
      var block = node !== root && BLOCK_RE.test(node.nodeName);
      if (block && !atStart) nl();
      if (node !== root && isItem(node)) {
        parts.push({ list: normList(node.getAttribute('data-l')) });
        atStart = false;
      }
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
      if (p.pause || p.list || p.img || p.vid) { parts.push(p); return; }
      var s = p.text.slice(0, left);
      left -= s.length;
      parts.push({ text: s, b: p.b, c: p.c });
    });
    return build(parts);
  }

  // ===================================================================== 编辑器里的列表操作
  //
  // 列表操作都按同一个办法做: 在光标(选区)两头插两个临时字符 → 读出标记 → 按行改标记 → 重新画 → 把光标放回临时字符处。
  // 这样不依赖各家浏览器 contenteditable 的列表行为(手机 WebView 和电脑浏览器结果一样)。

  function listOfLine(s) {
    var m = /^<l ([^>]*)>/.exec(s);
    return m ? normList(m[1]) : '';
  }
  function setLineList(s, list) {
    s = s.replace(/^<l [^>]*>/, '');
    return list ? '<l ' + list + '>' + s : s;
  }
  function lineText(s) { return unesc(s.replace(/<[^>]*>/g, '')).replace(/[​]/g, ''); }

  function selectionIn(root) {
    var sel = root.ownerDocument.getSelection();
    if (!sel || !sel.rangeCount) return null;
    var r = sel.getRangeAt(0);
    return root.contains(r.startContainer) && root.contains(r.endContainer) ? r : null;
  }

  /** 空的列表行补一个 <br>(不然没有高度, 光标进不去) */
  function fillEmptyItems(root) {
    [].forEach.call(root.querySelectorAll('.rl'), function (it) {
      if (!it.textContent.replace(/​/g, '') && !it.querySelector('br, .rz, .ri, .rv')) it.appendChild(root.ownerDocument.createElement('br'));
    });
  }

  /**
   * 按行改编辑器内容。fn(rows, a, b) 拿到每行的标记字符串数组和选区起止行号, 返回新的行数组(可以增减行)。
   * 选区两头的临时字符留在行里就行, 改完会变回光标。
   */
  function editLines(root, fn, opts) {
    var doc = root.ownerDocument;
    var range = selectionIn(root);
    if (!range) {
      range = doc.createRange();
      range.selectNodeContents(root);
      range.collapse(false);
    }
    var startR = range.cloneRange(); startR.collapse(true);
    var endR = range.cloneRange(); endR.collapse(false);
    endR.insertNode(doc.createTextNode(MARK_B));
    startR.insertNode(doc.createTextNode(MARK_A));
    var rows = fromDom(root).split('\n');
    var a = 0, b = 0;
    rows.forEach(function (r, i) { if (r.indexOf(MARK_A) >= 0) a = i; if (r.indexOf(MARK_B) >= 0) b = i; });
    var next = fn(rows.slice(), a, Math.max(a, b));
    render(next.join('\n'), root, opts);
    // 光标放回去
    var w = doc.createTreeWalker(root, 4 /* NodeFilter.SHOW_TEXT */);
    var s = null, e = null, n;
    while ((n = w.nextNode())) {
      var i = n.nodeValue.indexOf(MARK_A); if (i >= 0) s = [n, i];
      var j = n.nodeValue.indexOf(MARK_B); if (j >= 0) e = [n, j];
    }
    if (e) e[0].deleteData(e[1], 1);
    if (s) {
      s[0].deleteData(s[1], 1);
      if (e && e[0] === s[0] && e[1] > s[1]) e[1]--;
    }
    // 只剩临时字符的文字节点删掉, 光标放到它原来的位置(列表行里就是行首)
    function settle(pt) {
      if (!pt || pt[0].nodeValue) return pt;
      var node = pt[0], par = node.parentNode;
      var idx = [].indexOf.call(par.childNodes, node);
      par.removeChild(node);
      return [par, idx];
    }
    var same = s && e && s[0] === e[0];
    s = settle(s);
    e = same ? s : settle(e);
    fillEmptyItems(root);
    root.focus();
    var r2 = doc.createRange();
    if (s) { r2.setStart(s[0], s[1]); r2.setEnd((e || s)[0], (e || s)[1]); }
    else { r2.selectNodeContents(root); r2.collapse(false); }
    var sel = doc.getSelection();
    sel.removeAllRanges();
    sel.addRange(r2);
    return true;
  }

  /** 选中的行切换成项目编号(kind 'b')或数字编号('n'); 已经全是这种就取消 */
  function toggleList(root, kind, opts) {
    return editLines(root, function (rows, a, b) {
      var targets = [];
      for (var i = a; i <= b; i++) if (a === b || lineText(rows[i]).trim() || listOfLine(rows[i])) targets.push(i);
      var all = targets.length && targets.every(function (i) { return listOfLine(rows[i]).charAt(0) === kind; });
      targets.forEach(function (i) {
        var cur = listOfLine(rows[i]);
        rows[i] = setLineList(rows[i], all ? '' : kind + (cur.length > 1 ? '2' : ''));
      });
      return rows;
    }, opts);
  }

  /** 选中的列表行缩进(dir 1)或减少缩进(-1); 第一级再减少缩进就不是列表了 */
  function indentList(root, dir, opts) {
    return editLines(root, function (rows, a, b) {
      for (var i = a; i <= b; i++) {
        var cur = listOfLine(rows[i]);
        if (!cur) continue;
        if (dir > 0) rows[i] = setLineList(rows[i], cur.charAt(0) + '2');
        else rows[i] = setLineList(rows[i], cur.length > 1 ? cur.charAt(0) : '');
      }
      return rows;
    }, opts);
  }

  /** 光标所在的列表行元素(不在列表里返回 null) */
  function itemAtCaret(root) {
    var r = selectionIn(root);
    if (!r) return null;
    var n = r.startContainer;
    var el = n.nodeType === 1 ? n : n.parentNode;
    while (el && el !== root) { if (isItem(el)) return el; el = el.parentNode; }
    return null;
  }

  /**
   * 编辑器里列表的按键: 列表行里回车 = 下一行接着编号(空行回车 = 退出列表, 第二级先退到第一级);
   * 行首退格 = 去掉这一行的编号; Tab / Shift+Tab = 缩进 / 减少缩进。
   * onChange() 在内容被改过后调用(更新字数、保存)。
   */
  function bindListKeys(root, onChange, opts) {
    var doc = root.ownerDocument;
    function caretAtItemStart(it) {
      var r = selectionIn(root);
      if (!r || !r.collapsed) return false;
      var pre = doc.createRange();
      pre.selectNodeContents(it);
      pre.setEnd(r.startContainer, r.startOffset);
      return !pre.toString().replace(/​/g, '') && !pre.cloneContents().querySelector('.rz, .ri, .rv');
    }
    function enter() {
      if (!itemAtCaret(root)) return false;
      var r = selectionIn(root);
      if (r && !r.collapsed) r.deleteContents();
      editLines(root, function (rows, a) {
        var row = rows[a];
        var list = listOfLine(row);
        if (!lineText(row).trim() && !/<p /.test(row)) {
          rows[a] = setLineList(row, list.length > 1 ? list.charAt(0) : '');
          return rows;
        }
        var k = row.indexOf(MARK_A);
        rows.splice(a, 1, row.slice(0, k), setLineList(row.slice(k), list));
        return rows;
      }, opts);
      return true;
    }
    function backspace() {
      var it = itemAtCaret(root);
      if (!it || !caretAtItemStart(it)) return false;
      editLines(root, function (rows, a) {
        var list = listOfLine(rows[a]);
        rows[a] = setLineList(rows[a], list.length > 1 ? list.charAt(0) : '');
        return rows;
      }, opts);
      return true;
    }
    function done(e) { e.preventDefault(); renumber(root); if (onChange) onChange(); }
    root.addEventListener('beforeinput', function (e) {
      if (e.inputType === 'insertParagraph' || e.inputType === 'insertLineBreak') { if (enter()) done(e); }
      else if (e.inputType === 'deleteContentBackward') { if (backspace()) done(e); }
    });
    root.addEventListener('keydown', function (e) {
      if (e.isComposing) return;
      if (e.key === 'Tab' && itemAtCaret(root)) { indentList(root, e.shiftKey ? -1 : 1, opts); done(e); }
    });
    root.addEventListener('input', function () { renumber(root); });
  }

  /** 重新算列表行的符号和编号(打字、回车之后) */
  function renumber(root) {
    var items = root.querySelectorAll('.rl');
    if (!items.length) return;
    var ls = lines(fromDom(root)).filter(function (l) { return l.list; });
    if (ls.length !== items.length) return;
    [].forEach.call(items, function (it, i) {
      if (it.getAttribute('data-mark') !== ls[i].mark) it.setAttribute('data-mark', ls[i].mark);
    });
  }

  // ===================================================================== 拖动标记换位置(编辑器里)
  /**
   * 编辑器里的图片标记(.ri)和停顿标记(.rz)可以拖到别处: 鼠标按住一挪就拖; 手指要先按住一会儿(holdMs)再拖,
   * 免得和上下滑动稿子冲突。拖的时候标记跟着手指走, 放下的位置有一条竖线; 靠近上下边会自动滚。
   * opts: { scroller: 会滚动的那个元素, holdMs, onMoved() }
   */
  function dragMarkers(ed, opts) {
    opts = opts || {};
    var doc = ed.ownerDocument, win = doc.defaultView;
    var HOLD = opts.holdMs || 380, SLOP = 6, EDGE = 48, STEP = 10;
    var d = null, eatClickUntil = 0;
    function chipOf(t) { var c = t && t.closest ? t.closest('.ri, .rv, .rz') : null; return c && ed.contains(c) ? c : null; }
    function scroller() { return opts.scroller || ed; }

    /** (x,y) 处能放的位置: 不在被拖的标记里, 落在别的标记上就放在它前面或后面 */
    function dropRange(x, y) {
      var r = null;
      if (doc.caretRangeFromPoint) r = doc.caretRangeFromPoint(x, y);
      else if (doc.caretPositionFromPoint) { var p = doc.caretPositionFromPoint(x, y); if (p) { r = doc.createRange(); r.setStart(p.offsetNode, p.offset); } }
      if (!r || !ed.contains(r.startContainer)) return null;
      var hit = r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentNode;
      var other = hit && hit.closest ? hit.closest('.ri, .rv, .rz') : null;
      if (other === d.g) return null;
      if (other && ed.contains(other)) {
        var b = other.getBoundingClientRect();
        r = doc.createRange();
        if (x < b.left + b.width / 2) r.setStartBefore(other); else r.setStartAfter(other);
      }
      r.collapse(true);
      return r;
    }
    function caretBox(r) {
      var b = r.getBoundingClientRect();
      if (b.height) return b;
      // 落在两个元素之间时量不出位置: 临时放一个空字符量一下
      var m = doc.createElement('span');
      m.textContent = '\u200b';
      r.insertNode(m);
      b = m.getBoundingClientRect();
      m.parentNode.removeChild(m);
      return b;
    }
    function place(x, y) {
      d.x = x; d.y = y;
      d.ghost.style.transform = 'translate(' + Math.round(x - d.dx) + 'px,' + Math.round(y - d.dy) + 'px)';
      var r = dropRange(x, y);
      d.range = r;
      if (!r) { d.line.style.display = 'none'; return; }
      var b = caretBox(r.cloneRange());
      d.range = dropRange(x, y);   // 量位置时插过又删了一个节点, 重新取一次
      d.line.style.display = 'block';
      d.line.style.left = Math.round(b.left - 1) + 'px';
      d.line.style.top = Math.round(b.top) + 'px';
      d.line.style.height = Math.max(14, Math.round(b.height)) + 'px';
    }
    function tick() {
      if (!d || !d.on) return;
      var sc = scroller(), b = sc.getBoundingClientRect();
      var top = Math.max(b.top, 0), bottom = Math.min(b.bottom, win.innerHeight);
      var dy = d.y < top + EDGE ? -STEP : d.y > bottom - EDGE ? STEP : 0;
      if (dy) { var before = sc.scrollTop; sc.scrollTop += dy; if (sc.scrollTop !== before) place(d.x, d.y); }
      d.raf = win.requestAnimationFrame(tick);
    }
    function begin() {
      var g = d.g, b = g.getBoundingClientRect();
      d.on = true;
      d.dx = d.x0 - b.left; d.dy = d.y0 - b.top;
      if (d.touch) { d.dx = b.width / 2; d.dy = b.height + 30; }   // 手指会挡住: 拖着的标记放在手指上方
      d.ghost = g.cloneNode(true);
      d.ghost.className += ' ri-ghost';
      d.ghost.style.cssText += ';position:fixed;left:0;top:0;margin:0;z-index:9999;pointer-events:none;font-size:' + win.getComputedStyle(g).fontSize + ';';
      d.line = doc.createElement('i');
      d.line.className = 'ri-drop';
      d.line.style.cssText = 'position:fixed;width:3px;border-radius:2px;z-index:9998;pointer-events:none;display:none;';
      doc.body.appendChild(d.ghost);
      doc.body.appendChild(d.line);
      g.classList.add('ri-dragging');
      if (win.getSelection) { try { win.getSelection().removeAllRanges(); } catch (e) { /* 没有选区 */ } }
      place(d.x0, d.y0);
      d.raf = win.requestAnimationFrame(tick);
    }
    function end(drop) {
      if (!d) return;
      clearTimeout(d.timer);
      var was = d;
      d = null;
      if (!was.on) return;
      win.cancelAnimationFrame(was.raf);
      was.ghost.remove();
      was.line.remove();
      was.g.classList.remove('ri-dragging');
      eatClickUntil = Date.now() + 400;
      if (!drop || !was.range) return;
      var g = was.g, z = g.nextSibling;
      var zw = z && z.nodeType === 3 && z.nodeValue === '\u200b' ? z : null;   // 插入时跟在后面的光标占位, 一起搬走
      was.range.insertNode(g);
      if (zw) g.parentNode.insertBefore(zw, g.nextSibling);
      if (opts.onMoved) opts.onMoved(g);
    }

    // 鼠标: 按住挪动就拖
    ed.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch' || e.button !== 0) return;
      var g = chipOf(e.target);
      if (!g) return;
      e.preventDefault();   // 不让浏览器选中文字或拖出原生的拖放
      d = { g: g, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, on: false, id: e.pointerId };
    });
    win.addEventListener('pointermove', function (e) {
      if (!d || d.touch || e.pointerId !== d.id) return;
      if (!d.on && Math.abs(e.clientX - d.x0) + Math.abs(e.clientY - d.y0) > SLOP) begin();
      if (d && d.on) place(e.clientX, e.clientY);
    });
    win.addEventListener('pointerup', function (e) { if (d && !d.touch && e.pointerId === d.id) end(true); });
    win.addEventListener('pointercancel', function (e) { if (d && !d.touch && e.pointerId === d.id) end(false); });
    win.addEventListener('keydown', function (e) { if (d && d.on && e.key === 'Escape') end(false); });

    // 手指: 按住一会儿再拖; 没到时间就挪动了是在滑动稿子
    ed.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) { end(false); return; }
      var g = chipOf(e.target);
      if (!g) return;
      var t0 = e.touches[0];
      d = { g: g, x0: t0.clientX, y0: t0.clientY, x: t0.clientX, y: t0.clientY, on: false, touch: true };
      d.timer = setTimeout(function () { if (d && !d.on) begin(); }, HOLD);
    }, { passive: true });
    ed.addEventListener('touchmove', function (e) {
      if (!d || !d.touch) return;
      var t0 = e.touches[0];
      if (!d.on) {
        if (Math.abs(t0.clientX - d.x0) + Math.abs(t0.clientY - d.y0) > SLOP) end(false);
        return;
      }
      if (e.cancelable) e.preventDefault();   // 拖着的时候不滚动页面
      place(t0.clientX, t0.clientY);
    }, { passive: false });
    ed.addEventListener('touchend', function (e) {
      if (!d || !d.touch) return;
      if (d.on && e.cancelable) e.preventDefault();
      end(true);
    });
    ed.addEventListener('touchcancel', function () { end(false); });
    // 长按标记不要弹出系统菜单; 拖完松手的那一下不算点(不弹改秒数的菜单)
    ed.addEventListener('contextmenu', function (e) { if (chipOf(e.target)) e.preventDefault(); });
    ed.addEventListener('click', function (e) {
      if (Date.now() < eatClickUntil && chipOf(e.target)) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
    return { dragging: function () { return !!(d && d.on); } };
  }

  var api = {
    truncate: truncate,
    dragMarkers: dragMarkers,
    COLORS: COLORS,
    COLOR_KEYS: COLOR_KEYS,
    PAUSE_MIN: PAUSE_MIN,
    PAUSE_MAX: PAUSE_MAX,
    esc: esc,
    parse: parse,
    build: build,
    lines: lines,
    toPlain: toPlain,
    shownName: shownName,
    chipName: chipName,
    iconName: iconName,
    pauseSeconds: pauseSeconds,
    hasFormat: hasFormat,
    images: images,
    imageCount: imageCount,
    renameImage: renameImage,
    imageKey: imageKey,
    clampImgSec: clampImgSec,
    parsePos: parsePos,
    videos: videos,
    newVid: newVid,
    posStr: posStr,
    IMG_SEC_DEF: IMG_SEC_DEF,
    MEDIA_MAX: MEDIA_MAX,
    ofScript: ofScript,
    render: render,
    fromDom: fromDom,
    clampPause: clampPause,
    toggleList: toggleList,
    indentList: indentList,
    itemAtCaret: itemAtCaret,
    bindListKeys: bindListKeys,
    renumber: renumber
  };
  global.DcnRich = api;
}(typeof window !== 'undefined' ? window : globalThis));
