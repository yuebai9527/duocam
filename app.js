/* DuoCam Narrator 电脑端: 写提词稿(带格式)、排练预览、生成二维码给 App 扫码导入。
   稿子只存在这个浏览器(localStorage), 不上传。二维码格式见 App 的 js/dcn-scan.js。 */
(function () {
  'use strict';

  var R = window.DcnRich;
  // 网页版本: 配套的 App 版本 + 这次发布号(取自 index.html 里 app.js 的 ?v=, 每次发布都会改), 显示在顶栏, 一看就知道新版生效没有
  var WEB_APP_VER = '1.2.0';
  var WEB_BUILD = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([^&#]+)/) || [])[1] || 'dev';
  // 发布号是发布那一刻(北京时间)精确到秒: 20261217203015 → 2026-12-17 20:30:15
  var WEB_BUILD_TXT = /^\d{14}$/.test(WEB_BUILD) ? WEB_BUILD.replace(/^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)$/, '$1-$2-$3 $4:$5:$6') : WEB_BUILD;
  function $(id) { return document.getElementById(id); }

  // ============================================================ 文案
  var T = {
    zh: {
      appTitle: 'DuoCam Narrator 提词稿', appSub: '在电脑上写稿、排练，用手机扫码导入', webVer: '网页版本 {v}，发布于 {b}（北京时间）', newVer: '网页有新版本（发布于 {b}）。稿子已自动保存，刷新后就是新版。', newVerGo: '刷新', newVerLater: '稍后',
      newScript: '+ 新建提词稿', pickHint: '勾选几篇可以一次扫进手机', exportAll: '导出备份', importTxt: '导入稿子', exportTip: '把全部提词稿各存成一个 .txt 文件（只有文字，不含颜色、加粗和图片）', importTip: '把 .txt 文件导入成提词稿（可以一次选多个）', savedAuto: '已自动保存', savedAt: '已自动保存 {t}', savedFail: '没存上：浏览器空间满了', savedTip: '每改一个字都会立刻存进这个浏览器，不用手动保存（按 Ctrl+S 也行）', savedCtrlS: '已自动保存，不用手动保存',
      localNote: '<b>稿子只存在这台电脑的这个浏览器里</b>，不会上传到任何地方。<b>清除浏览器数据、换电脑或换浏览器都会看不到</b>，请定期点“导出备份”。',
      titlePh: '标题（手机上同名的稿子会被替换）', textPh: '把要说的话写在这里…（截图可以直接 Ctrl+V 粘贴进来）', untitled: '未命名',
      bullets: '项目编号', numbers: '数字编号', indent: '增加缩进（Tab）', outdent: '减少缩进（Shift+Tab）',
      bold: '加粗', yellow: '黄色', red: '红色', green: '绿色', blue: '蓝色', noColor: '去掉颜色', pause: '停顿',
      fmtHint: '选中文字后点加粗或颜色；列表行回车接着编号，空行回车结束列表。停顿插在光标处，提词滚到那里会停几秒，点停顿可以改秒数或删除。图片也插在光标处：录制时念到这里，这张图片就会出现在画面上（默认左上角），点它可以设位置、大小、显示几秒或删除。截图按 Ctrl+V 直接粘贴，或把图片文件拖进来，就插在光标（或松手）的位置，同时存进“图片”页。',
      imgBtn: '图片', imgInsert: '在光标处插入图片：念到这里时，图片会加进视频。截图也可以直接按 Ctrl+V 粘贴，或把图片文件拖进来', imgPickTitle: '插入图片（念到这里时自动加进视频）',
      imgPickEmpty: '还没有图片。先切到左上角的“图片”，把图片加进来。', imgPickNote: '默认显示 {s} 秒，放在画面左上角；插入后点它可以设位置、大小和秒数。手机 App 需要 1.1.6 或更新版本（按设好的位置摆放需要 1.1.8）。',
      imgAutoNote1: '稿子里有 {n} 张图片：在手机上用这篇稿子录制时，念到图片的时刻会被记下，图片会在那一刻出现在画面上（没设位置就在左上角）：预览时就能看到，保存和分享的视频会带上（Pro），打开剪辑还可以拖动调整。',
      imgAutoNote: '稿子里有 {n} 张图片：在手机上用这篇稿子录制时，念到每张图片的时刻会被记下，图片会在那一刻出现在画面上（没设位置就在左上角）：预览时就能看到，保存和分享的视频会带上（Pro），打开剪辑还可以拖动调整。',
      imgMissing: '（图片已删除，不会导入）', imgGone: '图片已删除', imgView: '看大图', imgSwap: '换图', fold: '收起右栏（二维码暂停轮播，编辑区变宽）', foldOpen: '展开右栏（扫码导入 / 排练预览）', unfold: '展开扫码导入 / 排练预览', imgRename: '改名', imgRenameSave: '保存', imgRenamedNum: '这个名字已有别的图片在用，改成了“{name}”。', imgSwapTitle: '换一张图片（显示秒数不变）', imgSwapNote: '点一张换掉当前图片，显示秒数不变。', imgUseInsert: '插入这张', imgUseSwap: '换成这张',
      vidTag: '视频', vidUnnamed: '视频', vidPlace: '位置', vidRename: '改名', vidMenuNote: '念到这里时这段视频从头播到尾，叠在画面上，原声压低保留。手机上第一次用到这篇稿子时，要从相册里选这段视频。', placeVidTitle: '视频“{name}”的位置和大小', placeVidNote: '默认放在画面正中，宽度占一半。拖动改位置，拖四个角改大小，也可以铺满画面。录完在手机剪辑页里还能再调。', placeVidNoteFill: '铺满：视频盖住整个画面。录完在手机剪辑页里还能再调。',
      imgPlace: '位置和时长', placeTitle: '“{name}”的位置、大小和显示时长', placeFrameHint: '视频画面', placeRatio: '预览画幅', placeWhere: '位置', placeFill: '铺满画面', placeDefault: '默认（左上角）', placeSize: '大小', placeSec: '显示', placeSecUnit: '秒', placeOk: '保存', placeCancel: '取消',
      placeNote: '拖动图片改位置，拖四个角改大小。位置和大小按画面比例记，录成别的画幅也会放在差不多的地方；录完在手机剪辑页里还能再调。手机 App 需要 1.1.8 或更新版本才会按这里摆放；旧版本仍放在左上角，标记名字前会多出一串数字。', placeNoteDef: '现在是默认位置（画面左上角）。', placeNoteFill: '铺满：图片盖住整个画面，按画面比例居中裁掉多出的部分。', imgPosTag: '已定位', imgPosFillTag: '铺满',
      estimate: '，预计扫完约 {t}', estimateLong: '。码比较多，手机对准屏幕别动，预计扫完约 {t}',
      delete: '删除这篇', deleteAsk: '删除这篇提词稿？删除后无法恢复。', deletePause: '删除',
      tabScan: '扫码导入', tabRehearse: '排练预览',
      step1: '在左边写好或粘贴提词稿；想一次导入几篇，就在列表里勾选。',
      step2: '手机打开 DuoCam Narrator，在提词器窗口或提词稿页点<b>扫码</b>。',
      step3: '手机对准下面的二维码，收全后自动导入。',
      whatOne: '将导入：<b>{t}</b>', whatMany: '将导入勾选的 <b>{n} 篇</b>', whatImgs: '，带 <b>{n} 张图片</b>', mediaOver: '这篇稿子已插入 {n} 处图片和视频。一条视频最多带 {max} 处，后面多出来的不会加进视频。', whatImg: '，带 <b>1 张图片</b>',
      fullscreen: '全屏显示二维码', close: '关闭', slow: '扫不上？放慢', fast: '恢复速度',
      empty: '写下内容后，这里会出现二维码。',
      one: '一张码，扫一下就好', many: '共 {n} 张码自动轮播，正在显示第 {i} 张，乱序扫也没关系',
      syncTune: '同时把排练里的提词器设置带到手机（语速 {sp}×、字号 {fs}）',
      stats: '{n} 字 · 约 {t} 读完', statsWords: '{n} 个词 · 约 {t} 读完',
      min: '{m} 分 {s} 秒', minOnly: '{m} 分钟', sec: '{s} 秒', pauseSec: '{s}秒', lang: 'English', themeAuto: '外观跟随电脑设置', themeLight: '白天模式（浅色）', themeDark: '夜间模式（深色）',
      importFail: '没能读取这个文件：',
      rearCam: '后摄画面', frontCam: '前摄（可用电脑摄像头）',
      play: '开始排练', pausePlay: '暂停', restart: '从头开始', prevPara: '回到这一段开头', nextPara: '下一段',
      speed: '语速', font: '字号', lines: '行数', clear: '透明度',
      camOn: '用电脑摄像头当前摄', camOff: '关掉电脑摄像头', camFail: '打不开电脑摄像头：',
      rehearseNote: '提词板按 App 的语速滚动，碰到停顿会停住。操作和手机上一样：单击提词板开始或暂停，上下拖动回退或跳过，按住半秒再拖动可以挪位置，拖右下角可以调宽高。摄像头画面只在这台电脑上显示，不会上传。',
      noScript: '先在左边写一篇提词稿。',
      modeScripts: '提词稿', modeIcons: '图片',
      iconAdd: '+ 添加图片', iconPickHint: '勾选几个可以一次扫进手机',
      dropTitle: '把图片拖到这里，或点这里选择', dropText: '也可以直接粘贴（Ctrl+V）。PNG、JPG、WebP、SVG、GIF 都可以。程序会自动缩小、压缩到 20K 字节以内（最长边不超过 1080 像素），透明背景会保留；压缩后先给你看效果，再决定用不用。',
      iconHint: '图片导入手机后，剪辑视频时点“媒体”→“+ 添加”就能选用，叠加在画面上。',
      iconNamePh: '图片名称（手机上有同名的不会覆盖，会加编号另存）', iconDelete: '删除这张图片', iconDeleteAsk: '删除这张图片？删除后无法恢复。',
      iconInfo: '{w}×{h} 像素 · {kb} KB · {fmt}',
      step1Icons: '在左边添加图片；想一次导入几个，就在列表里勾选。',
      step2Icons: '手机打开 DuoCam Narrator，剪辑视频时点<b>媒体</b>→<b>+ 添加</b>→<b>扫码导入图片</b>。',
      whatIcon: '将导入图片：<b>{t}</b>', whatIcons: '将导入勾选的 <b>{n} 张图片</b>',
      iconEmpty: '添加图片后，这里会出现二维码。', cycle: '转一圈约 {s} 秒',
      iconTooMany: '勾选的图片合计 {kb} KB，太多了，一次最多 {max} KB，请少勾几个。',
      iconTooBig: '这张图片压不到 20K 字节以内，换一张试试：', iconReadFail: '没能读取这张图片：',
      iconNotImage: '这些不是图片，没有加进来：',
      cmpTitle: '图片压缩好了', cmpTitleN: '图片压缩好了（{i}/{n}）', cmpOrig: '原图', cmpNew: '压缩后', cmpInfo: '{w}×{h} 像素 · {kb} KB',
      cmpNote: '导入手机的是压缩后的图片。看得清就点“使用”，不满意就放弃。', cmpUse: '使用', cmpDiscard: '放弃', compressing: '正在压缩图片…',
      zoomTip: '点击看大图', zoomHelp: '滚轮放大缩小 · 拖动移动 · 双击切换适应/原始大小 · Esc 关闭', zoomClose: '关闭', zoomFit: '适应窗口',
      iconsFull: '图片最多存 {n} 张，请先删掉一些。', pastedName: '粘贴的图片', shotName: '截图 {t}',
      localNoteIcons: '<b>图片只存在这台电脑的这个浏览器里</b>，不会上传到任何地方。<b>清除浏览器数据会一起删掉</b>，原图请自己留一份。'
    },
    en: {
      appTitle: 'DuoCam Narrator Scripts', appSub: 'Write and rehearse on your computer, scan into the app', webVer: 'Web version {v}, published {b} (Beijing time)', newVer: 'A new version of this page is out (published {b}). Your scripts are saved; refresh to get it.', newVerGo: 'Refresh', newVerLater: 'Later',
      newScript: '+ New script', pickHint: 'Tick several to scan them in one go', exportAll: 'Export backup', importTxt: 'Import', exportTip: 'Save every script as its own .txt file (text only, no colours, bold or images)', importTip: 'Turn .txt files into scripts (you can pick several)', savedAuto: 'Saved automatically', savedAt: 'Saved automatically {t}', savedFail: 'Not saved: browser storage is full', savedTip: 'Every change is saved in this browser right away, so there is nothing to save by hand (Ctrl+S works too)', savedCtrlS: 'Already saved automatically',
      localNote: '<b>Scripts are kept only in this browser on this computer</b> and are never uploaded. <b>Clearing browser data, or switching computer or browser, means you won’t see them</b>, so use Export backup now and then.',
      titlePh: 'Title (replaces a phone script with the same title)', textPh: 'Write what you want to say… (paste screenshots straight in with Ctrl+V)', untitled: 'Untitled',
      bullets: 'Bulleted list', numbers: 'Numbered list', indent: 'Indent (Tab)', outdent: 'Outdent (Shift+Tab)',
      bold: 'Bold', yellow: 'Yellow', red: 'Red', green: 'Green', blue: 'Blue', noColor: 'No color', pause: 'Pause',
      fmtHint: 'Select text, then tap Bold or a color. In a list, Enter starts the next item; Enter on an empty item ends the list. A pause goes where the cursor is: the teleprompter stops there for a few seconds. Click a pause to change or delete it. An image also goes where the cursor is: when you read that spot while recording, the image appears in the video (top left by default). Click it to set its place, size and time, or to delete it. Paste a screenshot with Ctrl+V or drag an image file in, and it goes where the cursor is (or where you drop it) and is also kept on the Images tab.',
      imgBtn: 'Image', imgInsert: 'Insert an image at the cursor: it is added to the video when you read this spot. You can also paste a screenshot with Ctrl+V or drag an image file in', imgPickTitle: 'Insert image (added to the video when you read this spot)',
      imgPickEmpty: 'No images yet. Switch to Images at the top left and add some first.', imgPickNote: 'Shows for {s} s at the top left of the picture; click it after inserting to set its place, size and time. Needs the phone app 1.1.6 or later (1.1.8 for the place you set).',
      imgAutoNote1: 'This script has {n} image. When you record with it in the phone app, the moment you read it is noted and the image appears at that moment (top left unless you set a place): you see it in the preview, saved and shared videos include it (Pro), and Edit lets you drag it.',
      imgAutoNote: 'This script has {n} images. When you record with it in the phone app, the moment you read each one is noted and the images appear at those moments (top left unless you set a place): you see them in the preview, saved and shared videos include them (Pro), and Edit lets you drag them.',
      imgMissing: ' (image deleted, won’t be imported)', imgGone: 'Image deleted', imgView: 'View large', imgSwap: 'Change image', fold: 'Collapse this panel (the QR code pauses and the editor gets wider)', foldOpen: 'Show the panel (scan into app / rehearse)', unfold: 'Show scan into app / rehearse', imgRename: 'Rename', imgRenameSave: 'Save', imgRenamedNum: 'That name is taken by another image, so it is now "{name}".', imgSwapTitle: 'Change image (keeps the time)', imgSwapNote: 'Click one to replace the current image. The time stays the same.', imgUseInsert: 'Insert this image', imgUseSwap: 'Use this image',
      vidTag: 'video', vidUnnamed: 'Video', vidPlace: 'Place', vidRename: 'Rename', vidMenuNote: 'When you read this spot, this video plays to its end over the picture, with its own sound turned down. Pick it from the album on the phone the first time you use this script.', placeVidTitle: 'Place and size for video "{name}"', placeVidNote: 'By default it sits in the middle at half the width. Drag it to move it, drag a corner to resize it, or fill the frame. You can still adjust it in the phone editor.', placeVidNoteFill: 'Full screen: the video covers the whole picture. You can still adjust it in the phone editor.',
      imgPlace: 'Place & time', placeTitle: 'Place, size and time for "{name}"', placeFrameHint: 'Video', placeRatio: 'Preview shape', placeWhere: 'Place', placeFill: 'Full screen', placeDefault: 'Default (top left)', placeSize: 'Size', placeSec: 'Show for', placeSecUnit: 's', placeOk: 'Save', placeCancel: 'Cancel',
      placeNote: 'Drag the image to move it; drag a corner to resize. Place and size are kept as a share of the picture, so other video shapes put it in about the same spot. You can still adjust it in the phone editor. Needs the phone app 1.1.8 or later; older versions keep it at the top left and show some numbers before its name.', placeNoteDef: 'This is the default place (top left of the picture).', placeNoteFill: 'Full screen: the image covers the whole picture, trimmed evenly to fit its shape.', imgPosTag: 'placed', imgPosFillTag: 'full screen',
      estimate: ' About {t} to scan.', estimateLong: ' Lots of codes: hold the phone steady on the screen. About {t} to scan.',
      delete: 'Delete script', deleteAsk: 'Delete this script? This can’t be undone.', deletePause: 'Delete',
      tabScan: 'Scan into app', tabRehearse: 'Rehearse',
      step1: 'Write or paste your script on the left. To import several at once, tick them in the list.',
      step2: 'On your phone, open DuoCam Narrator and tap <b>Scan</b> in the teleprompter or on the Scripts page.',
      step3: 'Point the phone at the code below. It imports as soon as every part is in.',
      whatOne: 'Imports: <b>{t}</b>', whatMany: 'Imports the <b>{n} ticked scripts</b>', whatImgs: ' with <b>{n} images</b>', mediaOver: 'This script now has {n} image and video markers. A video can include up to {max}; the markers after that won’t be added to the video.', whatImg: ' with <b>1 image</b>',
      fullscreen: 'Show code full screen', close: 'Close', slow: 'Can’t scan? Slow down', fast: 'Normal speed',
      empty: 'A QR code appears here once you write something.',
      one: 'One code: just scan it', many: '{n} codes take turns (showing {i}). Any order works.',
      syncTune: 'Also send the rehearsal teleprompter settings to the phone (speed {sp}×, text size {fs})',
      stats: '{n} characters · about {t} to read', statsWords: '{n} words · about {t} to read',
      min: '{m} min {s} s', minOnly: '{m} min', sec: '{s} s', pauseSec: '{s} s', lang: '中文', themeAuto: 'Match my computer', themeLight: 'Day mode (light)', themeDark: 'Night mode (dark)',
      importFail: 'Couldn’t read this file: ',
      rearCam: 'Rear camera', frontCam: 'Front camera (use your webcam)',
      play: 'Start rehearsal', pausePlay: 'Pause', restart: 'From the top', prevPara: 'Back to the start of this paragraph', nextPara: 'Next paragraph',
      speed: 'Speed', font: 'Text size', lines: 'Lines', clear: 'Transparency',
      camOn: 'Use webcam as front camera', camOff: 'Turn off webcam', camFail: 'Couldn’t open the webcam: ',
      rehearseNote: 'The teleprompter scrolls at the app’s pace and stops at pauses. It works like on the phone: click it to start or pause, drag up or down to go back or skip, hold for half a second and drag to move it, and drag the bottom-right corner to resize it. Webcam video stays on this computer.',
      noScript: 'Write a script on the left first.',
      modeScripts: 'Scripts', modeIcons: 'Images',
      iconAdd: '+ Add images', iconPickHint: 'Tick several to scan them in one go',
      dropTitle: 'Drop images here, or click to choose', dropText: 'You can also paste (Ctrl+V). PNG, JPG, WebP, SVG and GIF all work. Each image is shrunk and compressed to under 20 KB (longest side up to 1080 px), keeping transparency. You see the result before it is added.',
      iconHint: 'Once an image is on the phone, tap Media → + Add while editing a video to put it on the picture.',
      iconNamePh: 'Image name (a same-name image on the phone is kept; this one gets a number)', iconDelete: 'Delete image', iconDeleteAsk: 'Delete this image? This can’t be undone.',
      iconInfo: '{w}×{h} px · {kb} KB · {fmt}',
      step1Icons: 'Add images on the left. To import several at once, tick them in the list.',
      step2Icons: 'On your phone, open DuoCam Narrator. While editing a video, tap <b>Media</b> → <b>+ Add</b> → <b>Scan images in</b>.',
      whatIcon: 'Imports image: <b>{t}</b>', whatIcons: 'Imports the <b>{n} ticked images</b>',
      iconEmpty: 'A QR code appears here once you add an image.', cycle: 'One round takes about {s} s.',
      iconTooMany: 'The ticked images add up to {kb} KB, more than the {max} KB one scan can take. Untick a few.',
      iconTooBig: 'This image can’t be compressed to 20 KB. Try another one: ', iconReadFail: 'Couldn’t read this image: ',
      iconNotImage: 'These aren’t images and were left out: ',
      cmpTitle: 'Image compressed', cmpTitleN: 'Image compressed ({i}/{n})', cmpOrig: 'Original', cmpNew: 'Compressed', cmpInfo: '{w}×{h} px · {kb} KB',
      cmpNote: 'The compressed image is what goes to your phone. Use it if it is clear enough, or discard it.', cmpUse: 'Use', cmpDiscard: 'Discard', compressing: 'Compressing…',
      zoomTip: 'Click to view large', zoomHelp: 'Scroll to zoom · drag to move · double-click for fit/actual size · Esc to close', zoomClose: 'Close', zoomFit: 'Fit to window',
      iconsFull: 'You can keep up to {n} images. Delete some first.', pastedName: 'Pasted image', shotName: 'Screenshot {t}',
      localNoteIcons: '<b>Images are kept only in this browser on this computer</b> and are never uploaded. <b>Clearing browser data deletes them too</b>, so keep your originals.'
    }
  };
  var LANG_KEY = 'dcnweb.lang';
  var lang = localStorage.getItem(LANG_KEY) || (/^zh/i.test(navigator.language) ? 'zh' : 'en');
  function t(k, v) {
    var s = T[lang][k] || k;
    if (v) Object.keys(v).forEach(function (n) { s = s.split('{' + n + '}').join(v[n]); });
    return s;
  }
  /** 和 t 一样, 但返回 HTML: 填进去的值(关键数字)加粗高亮 */
  function th(k, v) {
    var s = escHtml(T[lang][k] || k);
    if (v) Object.keys(v).forEach(function (n) { s = s.split('{' + n + '}').join('<b class="hl">' + escHtml(v[n]) + '</b>'); });
    return s;
  }
  function escHtml(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function pauseLabel(sec) { return t('pauseSec', { s: sec }); }
  // 图片标记: 显示"名字 · 3秒"; 名字以图片库里的为准(改过名也跟着), 图片删掉了就标出来
  var keyCache = {};
  function keyOf(c) { if (!keyCache[c.id] || keyCache[c.id].d !== c.data) keyCache[c.id] = { d: c.data, k: R.imageKey(c.data) }; return keyCache[c.id].k; }
  function iconByKey(k) { return icons.filter(function (c) { return keyOf(c) === k; })[0] || null; }
  // ===================================================================== 视频标记(1.1.8)
  // 视频本身不进稿子也不随二维码传: 只在这台电脑上记名字、尺寸和一张小缩略图(摆位置时用), 手机上从相册选一次
  var VIDS = 'dcnweb.videos';
  function loadVids() { try { var o = JSON.parse(localStorage.getItem(VIDS) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function saveVid(id, v) {
    var o = loadVids(); o[id] = v;
    try { localStorage.setItem(VIDS, JSON.stringify(o)); } catch (e) { delete v.thumb; try { localStorage.setItem(VIDS, JSON.stringify(o)); } catch (e2) { /* 存不下就不要缩略图 */ } }
  }
  function videoLabel(p) {
    // 只显示自己起的名字和"铺满"; "已定位""视频"这类字不显示(陛下 12-21: 多余)。没名字又没缩略图时才写"视频"
    var v = loadVids()[p.vid];
    var s = [R.chipName(p.n), p.pos && p.pos.f ? t('imgPosFillTag') : ''].filter(Boolean).join(' · ');
    return s || (v && v.thumb ? '' : t('vidTag'));
  }
  function relabelVideos(root) {
    var vs = loadVids();
    [].forEach.call((root || document).querySelectorAll('.rv'), function (g) {
      var p = { vid: g.getAttribute('data-v'), n: g.getAttribute('data-n'), pos: R.parsePos(g.getAttribute('data-pos')) };
      g.textContent = videoLabel(p);
      var v = vs[p.vid];
      g.classList.toggle('has-th', !!(v && v.thumb));
      if (v && v.thumb) g.style.setProperty('--ri-img', 'url("' + v.thumb + '")'); else g.style.removeProperty('--ri-img');
    });
  }
  /** 点视频标记: 位置、改名、删除 */
  function editVideo(g) {
    closePzMenu();
    var id = g.getAttribute('data-v'), v = loadVids()[id] || null;
    var outer = document.createElement('div');
    outer.className = 'pz-menu img-mark-menu';
    var head = document.createElement('div');
    head.className = 'imk-head';
    if (v && v.thumb) { var th = document.createElement('span'); th.className = 'imk-thumb'; var im = document.createElement('img'); im.src = v.thumb; im.alt = ''; th.appendChild(im); head.appendChild(th); }
    var hn = document.createElement('b');
    hn.textContent = g.getAttribute('data-n') || t('vidUnnamed');
    head.appendChild(hn);
    outer.appendChild(head);
    var note = document.createElement('p'); note.className = 'imk-note'; note.textContent = t('vidMenuNote'); outer.appendChild(note);
    var btns = document.createElement('div');
    btns.className = 'imk-btns';
    outer.appendChild(btns);
    var add = function (label, cls, fn) { var b = document.createElement('button'); b.type = 'button'; b.className = 'tb' + (cls ? ' ' + cls : ''); b.textContent = label; b.addEventListener('click', function (ev) { ev.stopPropagation(); fn(); }); btns.appendChild(b); return b; };
    add(t('vidPlace'), '', function () {
      closePzMenu();
      openPlace(g, { data: v && v.thumb || '', w: v ? v.w : 9, h: v ? v.h : 16, name: g.getAttribute('data-n') || t('vidUnnamed') }, true);
    });
    add(t('vidRename'), '', function () {
      var inp = document.createElement('input');
      inp.type = 'text'; inp.className = 'imk-name'; inp.maxLength = 40; inp.value = g.getAttribute('data-n') || '';
      var ok = document.createElement('button'); ok.type = 'button'; ok.className = 'tb cur'; ok.textContent = t('imgRenameSave');
      var commit = function () {
        var nv = inp.value.replace(/\s+/g, ' ').trim().slice(0, 40);
        closePzMenu();
        if (!nv) return;
        g.setAttribute('data-n', nv);
        var o = loadVids(); if (o[id]) { o[id].name = nv; saveVid(id, o[id]); }
        relabelVideos($('text')); onEdit();
      };
      ok.addEventListener('click', function (e2) { e2.stopPropagation(); commit(); });
      inp.addEventListener('keydown', function (e2) { if (e2.key === 'Enter') { e2.preventDefault(); commit(); } else if (e2.key === 'Escape') { e2.preventDefault(); closePzMenu(); } });
      hn.replaceWith(inp); head.appendChild(ok); inp.focus(); inp.select();
    });
    add(t('deletePause'), 'danger', function () { g.remove(); closePzMenu(); onEdit(); });
    pzMenu = outer;
    var r = g.getBoundingClientRect();
    pzMenu.style.top = Math.round(r.bottom + window.scrollY + 6) + 'px';
    document.body.appendChild(pzMenu);
    pzMenu.style.left = Math.round(Math.max(8, Math.min(r.left, document.documentElement.clientWidth - pzMenu.offsetWidth - 8)) + window.scrollX) + 'px';
  }

  function imageLabel(p) {
    var c = iconByKey(p.img);
    // 缩略图和编号已经说明是哪张: "截图"这类自动名字和"已定位"不显示(陛下 12-21), 只留自己起的名字、秒数和"铺满"
    return [c ? R.iconName(c) : (R.shownName(p.n) || t('imgGone')) + t('imgMissing'), pauseLabel(p.d), p.pos && p.pos.f ? t('imgPosFillTag') : ''].filter(Boolean).join(' · ');
  }
  function relabelImages(root) {
    [].forEach.call((root || document).querySelectorAll('.ri'), function (g) {
      var p = { img: g.getAttribute('data-k'), d: Number(g.getAttribute('data-d')), n: g.getAttribute('data-n'), pos: R.parsePos(g.getAttribute('data-pos')) };
      var c = iconByKey(p.img);
      g.textContent = imageLabel(p);
      g.classList.toggle('gone', !c);
      g.classList.toggle('has-th', !!c);   // 小缩略图, 一眼认出是哪张
      if (c) g.style.setProperty('--ri-img', 'url("' + c.data + '")'); else g.style.removeProperty('--ri-img');
      if (c && c.name !== p.n) g.setAttribute('data-n', c.name);
    });
  }

  // ============================================================ 存储(只在本机浏览器)
  var KEY = 'dcnweb.scripts', CUR = 'dcnweb.cur', PICK = 'dcnweb.pick', TUNE = 'dcnweb.tune', SYNC = 'dcnweb.syncTune';
  function load() { try { var a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  var storeOk = true;
  function store() {
    try { localStorage.setItem(KEY, JSON.stringify(scripts)); storeOk = true; } catch (e) { storeOk = false; }
    return storeOk;
  }
  var scripts = load();
  var cur = localStorage.getItem(CUR) || '';
  var picked = (function () { try { return JSON.parse(localStorage.getItem(PICK) || '[]'); } catch (e) { return []; } }());
  function find(id) { return scripts.filter(function (s) { return s.id === id; })[0] || null; }
  function newId() { return 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function markupOf(s) { return R.ofScript(s); }
  function titleOf(s) {
    if (s.title) return s.title;
    var first = s.text.trim().split('\n')[0] || t('untitled');
    return first.length > 40 ? first.slice(0, 39) + '…' : first;
  }
  function savePicked() {
    picked = picked.filter(function (id) { return !!find(id); });
    localStorage.setItem(PICK, JSON.stringify(picked));
  }

  // 字数 / 朗读时间: 和 App 一致(中文按字, 英文按词; 停顿算进时长)
  var CJK = /[぀-ヿ㐀-鿿豈-﫿가-힯]/g;
  function units(text) {
    var cjk = (text.match(CJK) || []).length;
    var words = text.replace(CJK, ' ').split(/\s+/).filter(function (w) { return /[^\s.,!?;:'"()\-–—…]/.test(w); }).length;
    return { cjk: cjk, words: words };
  }
  function readSeconds(text) { var u = units(text); return u.cjk / 4 + u.words / 2.5; }
  function fmtTime(sec) {
    sec = Math.max(1, Math.round(sec));
    var m = Math.floor(sec / 60), r = sec % 60;
    return !m ? t('sec', { s: r }) : r ? t('min', { m: m, s: r }) : t('minOnly', { m: m });
  }
  function statsOf(s) {
    var u = units(s.text);
    var time = fmtTime(readSeconds(s.text) + (s.rich ? R.pauseSeconds(s.rich) : 0));
    return u.cjk >= u.words ? t('stats', { n: s.text.replace(/\s/g, '').length, t: time }) : t('statsWords', { n: u.words, t: time });
  }
  function statsHtml(s) {
    var u = units(s.text);
    var time = fmtTime(readSeconds(s.text) + (s.rich ? R.pauseSeconds(s.rich) : 0));
    return u.cjk >= u.words ? th('stats', { n: s.text.replace(/\s/g, '').length, t: time }) : th('statsWords', { n: u.words, t: time });
  }

  // ============================================================ 列表
  function renderList() {
    var box = $('list');
    box.textContent = '';
    scripts.forEach(function (s) {
      var row = document.createElement('div');
      row.className = 'item' + (s.id === cur ? ' on' : '');
      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = picked.indexOf(s.id) >= 0;
      cb.title = t('pickHint');
      cb.addEventListener('click', function (e) { e.stopPropagation(); });
      cb.addEventListener('change', function () {
        picked = picked.filter(function (id) { return id !== s.id; });
        if (cb.checked) picked.push(s.id);
        savePicked();
        rebuild();
      });
      var it = document.createElement('div');
      it.className = 'it';
      var h = document.createElement('b'); h.textContent = titleOf(s);
      var m = document.createElement('small'); m.textContent = s.text.trim() ? statsOf(s) : '';
      it.appendChild(h); it.appendChild(m);
      row.appendChild(cb); row.appendChild(it);
      row.addEventListener('click', function () { open(s.id); });
      box.appendChild(row);
    });
  }

  function open(id) {
    var s = find(id);
    if (!s) {
      s = { id: newId(), title: '', text: '', updated: Date.now() };
      scripts.unshift(s);
      store();
    }
    cur = s.id;
    localStorage.setItem(CUR, cur);
    $('title').value = s.title;
    R.render(markupOf(s), $('text'), { editable: true, pauseLabel: pauseLabel, imageLabel: imageLabel, videoLabel: videoLabel });
    relabelVideos($('text'));
    relabelImages($('text'));
    renderEditState();
    renderList();
    savedAt = 0;
    showSaved(false);
    rebuild();
    rehearseReset();
  }

  // ============================================================ 编辑器
  // 去掉颜色: 用当前昼夜模式下的正文颜色(不在颜色表里, 存稿时认作没颜色)
  function textColor() { return getComputedStyle(document.documentElement).getPropertyValue('--text').trim() || '#f4f5f8'; }
  var saveTimer = 0;
  function renderEditState() {
    var s = find(cur);
    var m = R.fromDom($('text'));
    $('text').classList.toggle('is-empty', !R.toPlain(m) && !/<p /.test(m));
    $('stats').innerHTML = s && s.text.trim() ? statsHtml(s) : '';
    var nImg = R.imageCount(m);   // 稿子里有图片: 说明录制时念到的时刻会记下, 手机剪辑时自动加进画面
    $('imgNote').hidden = !nImg;
    if (nImg) $('imgNote').innerHTML = th(nImg === 1 ? 'imgAutoNote1' : 'imgAutoNote', { n: nImg });
    $('del').style.visibility = s ? 'visible' : 'hidden';
    var on = false;
    try { on = document.queryCommandState('bold') && $('text').contains(document.getSelection().anchorNode); } catch (e) { on = false; }
    $('tBold').classList.toggle('on', !!on);
    var item = R.itemAtCaret($('text'));
    var kind = item ? item.getAttribute('data-l').charAt(0) : '';
    [].forEach.call(document.querySelectorAll('.tb.lst'), function (b) { b.classList.toggle('on', b.getAttribute('data-list') === kind); });
    [].forEach.call(document.querySelectorAll('.tb.indent'), function (b) { b.classList.toggle('off', !item); });
  }
  function onEdit() {
    var s = find(cur);
    if (!s) return;
    var m = R.truncate(R.fromDom($('text')), 20000);
    s.title = $('title').value.trim().slice(0, 40);
    s.text = R.toPlain(m);
    if (R.hasFormat(m)) s.rich = m; else delete s.rich;
    s.updated = Date.now();
    store();
    renderEditState();
    renderList();
    showSaved(true);
    clearTimeout(saveTimer);
    // 停手一会儿再更新二维码和排练预览; 排练预览看不见时不用跟着重排(切过去时会重排)
    saveTimer = setTimeout(function () { rebuild(); if (!$('paneRehearse').classList.contains('hidden')) rehearseReset(true); }, 350);
  }
  function exec(cmd, arg) {
    $('text').focus();
    try { document.execCommand('styleWithCSS', false, false); } catch (e) { /* 无 */ }
    document.execCommand(cmd, false, arg);
    onEdit();
  }
  function selRange() {
    var sel = document.getSelection();
    if (!sel.rangeCount) return null;
    var r = sel.getRangeAt(0);
    return $('text').contains(r.commonAncestorContainer) ? r : null;
  }
  function insertPause(sec) {
    var ed = $('text');
    var range = selRange();
    if (!range) { range = document.createRange(); range.selectNodeContents(ed); range.collapse(false); }
    var z = document.createElement('span');
    z.className = 'rz';
    z.contentEditable = 'false';
    z.setAttribute('data-s', String(sec));
    z.textContent = pauseLabel(sec);
    range.deleteContents();
    range.insertNode(z);
    var after = document.createTextNode('​');
    z.parentNode.insertBefore(after, z.nextSibling);
    ed.focus();
    var r = document.createRange();
    r.setStart(after, 1);
    r.collapse(true);
    var sel = document.getSelection();
    sel.removeAllRanges();
    sel.addRange(r);
    onEdit();
  }
  /** 光标处插入图片标记(和停顿一样是不能编辑的小块) */
  function insertImage(c) {
    var ed = $('text');
    var range = savedRange || selRange();
    if (!range) { range = document.createRange(); range.selectNodeContents(ed); range.collapse(false); }
    var g = document.createElement('span');
    g.className = 'ri';
    g.contentEditable = 'false';
    g.setAttribute('data-k', keyOf(c));
    g.setAttribute('data-d', String(R.IMG_SEC_DEF));
    g.setAttribute('data-n', c.name || '');
    g.textContent = imageLabel({ img: keyOf(c), d: R.IMG_SEC_DEF, n: c.name });
    g.className = 'ri has-th';
    g.style.setProperty('--ri-img', 'url("' + c.data + '")');
    range.deleteContents();
    range.insertNode(g);
    var after = document.createTextNode('​');
    g.parentNode.insertBefore(after, g.nextSibling);
    ed.focus();
    var r = document.createRange();
    r.setStart(after, 1);
    r.collapse(true);
    var sel = document.getSelection();
    sel.removeAllRanges();
    sel.addRange(r);
    savedRange = null;
    onEdit();
    // 超过一条视频能带的上限要提醒(陛下 12-20); 一次粘贴几张只提醒一次
    clearTimeout(mediaWarnT);
    mediaWarnT = setTimeout(function () {
      var n = $('text').querySelectorAll('.ri, .rv').length;
      if (n > R.MEDIA_MAX) alert(t('mediaOver', { n: n, max: R.MEDIA_MAX }));
    }, 0);
    return g;
  }
  var mediaWarnT = 0;
  // 点"图片": 弹出图片库选一张
  var savedRange = null;
  /** 选图菜单: 插入新图片; opts.replace 是图片标记时改成"换图"(秒数不变, 当前那张标出来) */
  function openImgMenu(opts) {
    var swap = opts && opts.replace || null;
    closePzMenu();
    if (!swap) {
      savedRange = selRange();
      if (savedRange) savedRange = savedRange.cloneRange();
    }
    var curKey = swap ? swap.getAttribute('data-k') : '';
    function use(c) { closePzMenu(); if (swap) setImage(swap, c); else insertImage(c); }
    pzMenu = document.createElement('div');
    pzMenu.className = 'pz-menu img-menu';
    var h = document.createElement('b'); h.textContent = t(swap ? 'imgSwapTitle' : 'imgPickTitle'); pzMenu.appendChild(h);
    if (!icons.length) {
      var e = document.createElement('p'); e.textContent = t('imgPickEmpty'); pzMenu.appendChild(e);
    } else {
      var grid = document.createElement('div'); grid.className = 'img-grid';
      icons.forEach(function (c) {
        var cell = document.createElement('div');
        cell.className = 'img-cell' + (curKey && keyOf(c) === curKey ? ' cur' : '');
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'img-pick';
        b.title = R.shownName(c.name) || t('untitled');
        var th = document.createElement('span'); th.className = 'thumb';
        var im = document.createElement('img'); im.src = c.data; im.alt = ''; th.appendChild(im);
        var nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = R.shownName(c.name) || t('untitled');
        b.appendChild(th); b.appendChild(nm);
        b.addEventListener('mousedown', function (ev) { ev.preventDefault(); });
        b.addEventListener('click', function () { use(c); });
        // 右上角放大镜: 先看清楚再插(菜单不关)
        var z = document.createElement('button');
        z.type = 'button';
        z.className = 'img-zoom';
        z.title = t('imgView');
        z.setAttribute('aria-label', t('imgView') + ' · ' + (c.name || t('untitled')));
        z.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5M8 10.5h5M10.5 8v5"/></svg>';
        z.addEventListener('mousedown', function (ev) { ev.preventDefault(); });
        // 看清楚了可以在大图里直接用这张
        z.addEventListener('click', function (ev) { ev.stopPropagation(); zoomView(c.data, c.name || t('untitled'), { label: t(swap ? 'imgUseSwap' : 'imgUseInsert'), run: function () { use(c); } }); });
        cell.appendChild(b); cell.appendChild(z);
        grid.appendChild(cell);
      });
      pzMenu.appendChild(grid);
      var n = document.createElement('p'); n.innerHTML = swap ? th('imgSwapNote') : th('imgPickNote', { s: R.IMG_SEC_DEF }); pzMenu.appendChild(n);
    }
    var r = (swap || $('tImg')).getBoundingClientRect();
    pzMenu.style.top = Math.round(r.bottom + window.scrollY + 6) + 'px';
    pzMenu.style.left = '0px';
    document.body.appendChild(pzMenu);
    // 量出菜单宽度再定位: 右边放不下就往左挪, 不压滚动条
    var vw = document.documentElement.clientWidth, mw = pzMenu.offsetWidth;
    pzMenu.style.left = Math.round(Math.max(8, Math.min(r.left, vw - mw - 8)) + window.scrollX) + 'px';
  }
  /** 图片改名: 图片库里的名字, 当前编辑器和所有稿子里这张图的标记都跟着改 */
  function renameIcon(c, v) {
    v = String(v || '').replace(/\s+/g, ' ').trim().slice(0, 40);
    if (!v || v === c.name || v === R.shownName(c.name)) return;
    var base = v, k = 2;
    while (icons.some(function (o) { return o !== c && o.name === v; })) v = base + ' (' + (k++) + ')';
    if (v !== base) toast(t('imgRenamedNum', { name: v }));
    c.name = v;
    c.named = 1;   // 自己改过的名字才显示在标记上
    c.updated = Date.now();
    if (!storeIcons()) return;
    var key = keyOf(c);
    scripts.forEach(function (s) { if (s.id !== cur && typeof s.rich === 'string' && s.rich.indexOf('<i ' + key) >= 0) s.rich = R.renameImage(s.rich, key, v); });
    store();
    relabelImages($('text'));
    renderIconList();
    onEdit();
  }
  /** 换图: 标记换成另一张图片, 秒数不变 */
  function setImage(g, c) {
    if (!g.isConnected) return;
    g.setAttribute('data-k', keyOf(c));
    g.setAttribute('data-n', c.name || '');
    relabelImages($('text'));
    onEdit();
  }
  // 点图片标记: 改显示几秒或删除
  var IMG_SECS = [2, 3, 5, 8, 10];
  function editImage(g) {
    closePzMenu();
    pzMenu = document.createElement('div');
    pzMenu.className = 'pz-menu img-mark-menu';
    var c = iconByKey(g.getAttribute('data-k'));
    // 上面是这张图的缩略图和名字(点缩略图看大图), 下面一排操作按钮
    var head = document.createElement('div');
    head.className = 'imk-head';
    if (c) {
      var th = document.createElement('button');
      th.type = 'button';
      th.className = 'imk-thumb';
      th.title = t('imgView');
      th.setAttribute('aria-label', t('imgView') + ' · ' + (c.name || t('untitled')));
      var im = document.createElement('img'); im.src = c.data; im.alt = ''; th.appendChild(im);
      th.addEventListener('click', function () { closePzMenu(); zoomView(c.data, c.name || t('untitled'), { label: t('imgSwap'), run: function () { openImgMenu({ replace: g }); } }); });
      head.appendChild(th);
    }
    var hn = document.createElement('b');
    hn.textContent = c ? R.shownName(c.name) || t('untitled') : R.shownName(g.getAttribute('data-n') || '') + t('imgMissing');
    if (!c) hn.className = 'gone';
    head.appendChild(hn);
    var outer = pzMenu;
    outer.appendChild(head);
    pzMenu = document.createElement('div');
    pzMenu.className = 'imk-btns';
    outer.appendChild(pzMenu);
    if (c) {
      var v = document.createElement('button');
      v.type = 'button';
      v.className = 'tb';
      v.textContent = t('imgView');
      v.addEventListener('click', function () { closePzMenu(); zoomView(c.data, c.name || t('untitled'), { label: t('imgSwap'), run: function () { openImgMenu({ replace: g }); } }); });
      pzMenu.appendChild(v);
    }
    var sw = document.createElement('button');
    sw.type = 'button';
    sw.className = 'tb';
    sw.textContent = t('imgSwap');
    // 先关掉这个小菜单再开选图菜单, 别让这一下点击又把新菜单关了
    sw.addEventListener('click', function (ev) { ev.stopPropagation(); openImgMenu({ replace: g }); });
    pzMenu.appendChild(sw);
    if (c) {
      // 改名: 名字那一行变成输入框, 回车或"保存"生效, Esc 放弃
      var rn = document.createElement('button');
      rn.type = 'button';
      rn.className = 'tb';
      rn.textContent = t('imgRename');
      rn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var inp = document.createElement('input');
        inp.type = 'text';
        inp.className = 'imk-name';
        inp.maxLength = 40;
        inp.value = R.shownName(c.name);
        inp.setAttribute('aria-label', t('imgRename'));
        var ok = document.createElement('button');
        ok.type = 'button';
        ok.className = 'tb cur';
        ok.textContent = t('imgRenameSave');
        function commit() { var v = inp.value; closePzMenu(); renameIcon(c, v); }
        ok.addEventListener('click', function (e2) { e2.stopPropagation(); commit(); });
        inp.addEventListener('keydown', function (e2) {
          if (e2.key === 'Enter') { e2.preventDefault(); commit(); }
          else if (e2.key === 'Escape') { e2.preventDefault(); closePzMenu(); }
        });
        hn.replaceWith(inp);
        head.appendChild(ok);
        rn.disabled = true;
        inp.focus();
        inp.select();
      });
      pzMenu.appendChild(rn);
    }
    if (c) {
      var pb = document.createElement('button');
      pb.type = 'button';
      pb.className = 'tb';
      pb.textContent = t('imgPlace');
      pb.addEventListener('click', function (ev) { ev.stopPropagation(); closePzMenu(); openPlace(g, c); });
      pzMenu.appendChild(pb);
    }
    IMG_SECS.forEach(function (n) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'tb';
      b.textContent = n + 's';
      if (Number(g.getAttribute('data-d')) === n) b.className += ' cur';
      b.addEventListener('click', function () { g.setAttribute('data-d', String(n)); relabelImages($('text')); closePzMenu(); onEdit(); });
      pzMenu.appendChild(b);
    });
    var d = document.createElement('button');
    d.type = 'button';
    d.className = 'tb danger';
    d.textContent = t('deletePause');
    d.addEventListener('click', function () { g.remove(); closePzMenu(); onEdit(); });
    pzMenu.appendChild(d);
    pzMenu = outer;
    var r = g.getBoundingClientRect();
    pzMenu.style.top = Math.round(r.bottom + window.scrollY + 6) + 'px';
    document.body.appendChild(pzMenu);
    pzMenu.style.left = Math.round(Math.max(8, Math.min(r.left, document.documentElement.clientWidth - pzMenu.offsetWidth - 8)) + window.scrollX) + 'px';
  }
  // ===================================================================== 图片位置(1.1.8)
  // 在手机外形的预览里摆图片: 拖动改位置, 拖四角改大小, 可以铺满; 显示秒数可以自己填(最少 0.5 秒, 不设上限)。
  // 存进标记: <i KEY 秒 @中心x,中心y,宽 名字> / @f 铺满(都是画面比例), 手机按同样的算法摆放(dcn-overlay planCues)。
  var PLACE_RATIOS = [[9, 16], [3, 4], [1, 1], [4, 3], [16, 9]];
  var PLACE_NEW_MAX = 0.5, PLACE_ICON_MAX = 0.25, PLACE_ICON_PX = 300, PLACE_MARGIN = 0.04, PLACE_MIN_SHORT = 0.1;
  var pl = { g: null, c: null, ratio: 0, pos: null, sec: 8, drag: null, video: false };
  function plFrame() { var r = PLACE_RATIOS[pl.ratio]; return { w: r[0], h: r[1] }; }
  /** 图片宽为 w(画面宽的比例)时的高(画面高的比例) */
  function plH(w) { var f = plFrame(); return w * (f.w / f.h) / (pl.c.w / pl.c.h); }
  function plMaxW() { return Math.min(1, 1 / Math.max(1e-6, plH(1))); }
  function plMinW() { var f = plFrame(), k = plH(1) * f.h / f.w; return Math.min(plMaxW(), PLACE_MIN_SHORT / Math.min(1, k)); }
  /** 现在实际摆在哪: [x, y, w, h](和手机上的算法一样) */
  function plBox() {
    if (pl.pos && pl.pos.f) return [0, 0, 1, 1];
    var w, h;
    if (pl.video && !pl.pos) {   // 视频默认: 画面正中、宽一半的小窗(和手机一样)
      w = Math.min(0.5, plMaxW()); h = plH(w);
      return [(1 - w) / 2, (1 - h) / 2, w, h];
    }
    if (pl.pos) {
      w = Math.max(plMinW(), Math.min(pl.pos.w, plMaxW())); h = plH(w);
      return [Math.max(0, Math.min(1 - w, pl.pos.x - w / 2)), Math.max(0, Math.min(1 - h, pl.pos.y - h / 2)), w, h];
    }
    var max = Math.max(pl.c.w, pl.c.h) <= PLACE_ICON_PX ? PLACE_ICON_MAX : PLACE_NEW_MAX, f = plFrame();
    w = Math.min(max, max / Math.max(1e-6, plH(1))); h = plH(w);
    return [Math.min(PLACE_MARGIN, 1 - w), Math.min(PLACE_MARGIN * f.w / f.h, 1 - h), w, h];
  }
  function plFromBox(b) { pl.pos = { x: b[0] + b[2] / 2, y: b[1] + b[3] / 2, w: b[2] }; }
  function openPlace(g, c, video) {
    pl.g = g; pl.c = c; pl.video = !!video;
    pl.pos = R.parsePos(g.getAttribute('data-pos'));
    pl.sec = R.clampImgSec(g.getAttribute('data-d'));
    $('placeTitle').textContent = t(video ? 'placeVidTitle' : 'placeTitle', { name: R.shownName(c.name) || t('untitled') });
    $('placeSecRow').hidden = pl.video;
    $('placeDefault').hidden = pl.video;
    $('placeFill').textContent = t('placeFill');
    // 没有缩略图(旧视频标记)时不放空 src, 否则显示破图标; 用一块紫色代替
    if (c.data) $('placeImgEl').src = c.data; else $('placeImgEl').removeAttribute('src');
    $('placeImgEl').hidden = !c.data;
    $('placeImg').classList.toggle('noimg', !c.data);
    $('placeSecN').value = String(pl.sec);
    var dlg = $('placeDlg');
    if (!dlg.open) dlg.showModal();
    plRender();
    // 窄屏时弹窗要上下滚: 焦点放保存但不滚过去, 先看到预览和图片
    $('placeOk').focus({ preventScroll: true });
    dlg.scrollTop = 0;
  }
  function plRender() {
    if (!pl.c) return;
    var f = plFrame(), st = $('placeStage').getBoundingClientRect();
    // 手机外形按舞台大小摆: 高优先, 横画幅时宽优先
    var maxW = Math.max(120, st.width - 24), maxH = Math.max(160, st.height - 24);
    var k = Math.min(maxW / f.w, maxH / f.h);
    var fr = $('placeFrame');
    fr.style.width = Math.round(f.w * k) + 'px'; fr.style.height = Math.round(f.h * k) + 'px';
    var b = plBox(), el = $('placeImg');
    el.style.left = b[0] * 100 + '%'; el.style.top = b[1] * 100 + '%';
    el.style.width = b[2] * 100 + '%'; el.style.height = b[3] * 100 + '%';
    var full = !!(pl.pos && pl.pos.f);
    el.classList.toggle('fill', full);
    // 视频: 按钮是"小窗"(按下 = 不铺满); 图片: 按钮是"铺满画面"
    var on = full;
    $('placeFill').setAttribute('aria-pressed', String(on));
    $('placeFill').classList.toggle('cur', on);
    $('placeDefault').classList.toggle('cur', !pl.pos);
    var r = $('placeSizeR');
    r.disabled = full;
    r.min = String(Math.round(plMinW() * 100)); r.max = String(Math.round(plMaxW() * 100));
    r.value = String(Math.round(b[2] * 100));
    $('placeSizeV').textContent = Math.round(b[2] * 100) + '%';
    [].forEach.call($('placeRatios').children, function (x, i) { x.classList.toggle('cur', i === pl.ratio); });
    [].forEach.call($('placeSecs').children, function (x) { x.classList.toggle('cur', Number(x.getAttribute('data-s')) === pl.sec); });
    var note = t('placeNote'), sp = lang === 'zh' ? '' : ' ';   // 中文句号后不加空格
    if (pl.pos && pl.pos.f) note = note.replace(/^[^。.]*[。.]\s*/, '');   // 铺满时不能拖, 去掉"拖动…改大小"那句
    $('placeNote').textContent = pl.video ? t(pl.pos && pl.pos.f ? 'placeVidNoteFill' : 'placeVidNote') : (pl.pos ? (pl.pos.f ? t('placeNoteFill') + sp : '') : t('placeNoteDef') + sp) + note;
  }
  function plSave() {
    var g = pl.g;
    if (g && g.isConnected) {
      if (!pl.video) {
        var n = Number($('placeSecN').value);
        if (n > 0) pl.sec = R.clampImgSec(n);
        g.setAttribute('data-d', String(pl.sec));
      }
      var s = R.posStr(pl.pos);
      if (s) g.setAttribute('data-pos', s); else g.removeAttribute('data-pos');
      relabelImages($('text'));
      relabelVideos($('text'));
      onEdit();
    }
    $('placeDlg').close();
  }
  function bindPlace() {
    PLACE_RATIOS.forEach(function (r, i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'tb'; b.textContent = r[0] + ':' + r[1];
      b.addEventListener('click', function () { pl.ratio = i; plRender(); });
      $('placeRatios').appendChild(b);
    });
    IMG_SECS.forEach(function (n) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'tb'; b.textContent = n + 's'; b.setAttribute('data-s', String(n));
      b.addEventListener('click', function () { pl.sec = n; $('placeSecN').value = String(n); plRender(); });
      $('placeSecs').appendChild(b);
    });
    $('placeSecN').addEventListener('input', function () { var n = Number(this.value); if (n > 0) { pl.sec = R.clampImgSec(n); plRender(); } });
    $('placeSecN').addEventListener('change', function () { this.value = String(pl.sec); });
    $('placeSecN').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); plSave(); } });
    $('placeFill').addEventListener('click', function () {
      pl.pos = pl.pos && pl.pos.f ? null : { f: true };
      plRender();
    });
    $('placeDefault').addEventListener('click', function () { pl.pos = null; plRender(); });
    $('placeSizeR').addEventListener('input', function () {
      if (pl.pos && pl.pos.f) return;
      var b = plBox(), w = Number(this.value) / 100;
      var cx = b[0] + b[2] / 2, cy = b[1] + b[3] / 2;
      pl.pos = { x: cx, y: cy, w: w };
      plFromBox(plBox());
      plRender();
    });
    $('placeOk').addEventListener('click', plSave);
    $('placeCancel').addEventListener('click', function () { $('placeDlg').close(); });
    // 关掉后光标放回这个标记后面: 用鼠标点保存/取消时选区会停在按钮文字上, 接着打的字就丢了
    $('placeDlg').addEventListener('close', function () {
      var g = pl.g, ed = $('text');
      pl.g = null; pl.drag = null;
      if (!g || !g.isConnected || !ed.contains(g)) return;
      var r = document.createRange(), nx = g.nextSibling;
      if (nx && nx.nodeType === 3 && nx.data.charAt(0) === '\u200b') r.setStart(nx, 1); else r.setStartAfter(g);
      r.collapse(true);
      ed.focus({ preventScroll: true });
      var sel = document.getSelection(); sel.removeAllRanges(); sel.addRange(r);
    });
    window.addEventListener('resize', function () { if ($('placeDlg').open) plRender(); });
    var el = $('placeImg');
    el.addEventListener('pointerdown', function (e) {
      if (!pl.c || (pl.pos && pl.pos.f)) return;
      e.preventDefault();
      var fr = $('placeFrame').getBoundingClientRect();
      pl.drag = { c: e.target.getAttribute('data-c') || '', x0: e.clientX, y0: e.clientY, b: plBox(), fw: fr.width, fh: fr.height };
      el.setPointerCapture(e.pointerId);
      el.classList.add('dragging');
    });
    el.addEventListener('pointermove', function (e) {
      var d = pl.drag;
      if (!d) return;
      var dx = (e.clientX - d.x0) / d.fw, dy = (e.clientY - d.y0) / d.fh, b = d.b.slice();
      if (!d.c) {
        b[0] = Math.max(0, Math.min(1 - b[2], b[0] + dx));
        b[1] = Math.max(0, Math.min(1 - b[3], b[1] + dy));
      } else {
        // 拖角: 对角不动, 按横向拖动量改宽(保持图片比例)
        var west = d.c.indexOf('w') >= 0, north = d.c.indexOf('n') >= 0;
        var ax = west ? b[0] + b[2] : b[0], ay = north ? b[1] + b[3] : b[1];
        var w = b[2] + (west ? -dx : dx);
        var roomW = west ? ax : 1 - ax, roomH = north ? ay : 1 - ay;
        w = Math.max(plMinW(), Math.min(w, plMaxW(), roomW));
        if (plH(w) > roomH) w = Math.max(plMinW(), roomH / Math.max(1e-6, plH(1)));
        var h = plH(w);
        b = [west ? ax - w : ax, north ? ay - h : ay, w, h];
      }
      plFromBox(b);
      plRender();
    });
    function end() { pl.drag = null; el.classList.remove('dragging'); }
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }

  // 点停顿: 小菜单改秒数或删除
  var pzMenu = null;
  function closePzMenu() { if (pzMenu) { pzMenu.remove(); pzMenu = null; } }
  function editPause(z) {
    closePzMenu();
    pzMenu = document.createElement('div');
    pzMenu.className = 'pz-menu';
    [1, 2, 3, 5].forEach(function (n) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'tb';
      b.textContent = n + 's';
      if (Number(z.getAttribute('data-s')) === n) b.className += ' cur';
      b.addEventListener('click', function () { z.setAttribute('data-s', String(n)); z.textContent = pauseLabel(n); closePzMenu(); onEdit(); });
      pzMenu.appendChild(b);
    });
    var d = document.createElement('button');
    d.type = 'button';
    d.className = 'tb danger';
    d.textContent = t('deletePause');
    d.addEventListener('click', function () { z.remove(); closePzMenu(); onEdit(); });
    pzMenu.appendChild(d);
    var r = z.getBoundingClientRect();
    pzMenu.style.left = Math.round(r.left + window.scrollX) + 'px';
    pzMenu.style.top = Math.round(r.bottom + window.scrollY + 6) + 'px';
    document.body.appendChild(pzMenu);
  }

  // ============================================================ 编码: JSON → deflate-raw → Base45 → 分段 → 二维码
  // 每张码: DC1:S:<内容编号>:<第几段>:<共几段>:<Base45 数据>; 内容: { l: [{t, x | r}], s?: {sp, fs, ln} }
  var B45 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';
  function base45(bytes) {
    var out = '';
    for (var i = 0; i < bytes.length; i += 2) {
      if (i + 1 < bytes.length) {
        var n = bytes[i] * 256 + bytes[i + 1];
        out += B45[n % 45] + B45[Math.floor(n / 45) % 45] + B45[Math.floor(n / 2025)];
      } else {
        out += B45[bytes[i] % 45] + B45[Math.floor(bytes[i] / 45)];
      }
    }
    return out;
  }
  var CRC_TABLE = (function () {
    var tb = [];
    for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; tb[n] = c >>> 0; }
    return tb;
  }());
  function crc32(bytes) {
    var c = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  function deflate(bytes) {
    var cs = new CompressionStream('deflate-raw');
    var w = cs.writable.getWriter(); w.write(bytes); w.close();
    return new Response(cs.readable).arrayBuffer().then(function (b) { return new Uint8Array(b); });
  }

  var SINGLE_MAX = 1900;   // 一张码最多放这么多字符(约 30 级, 电脑屏幕上手机能稳稳扫出)
  var CHUNK = 700;         // 分段时每张码的数据字符数(约 20 级)
  var FPS_FAST = 4, FPS_SLOW = 2;
  var CHUNK_ICON = 1000;   // 图标: 每张码约 23 级, 一个 20K 的图标约 30 张
  var FPS_ICON = 5, FPS_ICON_SLOW = 2.5;
  var SCAN_ROUNDS = 1.5;            // 预计扫完要转几圈(有的码一圈里没扫上, 下一圈补)
  var heavy = false;                // 这次的码里有图片: 每张码放得多一些、轮播快一些

  /** 一组稿子(+ 提词器设置) → 每张码的文字; 稿子里插了图片就把这些图片一起带上(图片库里删掉了的不带) */
  function encode(list, tune) {
    var body = { l: list.map(function (s) { return s.rich ? { t: s.title, r: s.rich } : { t: s.title, x: s.text }; }) };
    if (tune) body.s = tune;
    var g = scriptImages(list);
    if (g.length) body.g = g.map(iconOut);
    heavy = g.length > 0;
    return encodeBody(body, heavy ? CHUNK_ICON : CHUNK);
  }
  /** 二维码里的一张图片; u: 名字是自己改过的(手机上标记才显示名字) */
  function iconOut(c) { var o = { n: c.name, d: c.data, w: c.w, h: c.h }; if (c.named) o.u = 1; return o; }
  function scriptImages(list) {
    var out = [];
    list.forEach(function (s) {
      if (s.rich) R.images(s.rich).forEach(function (p) { var c = iconByKey(p.img); if (c && out.indexOf(c) < 0) out.push(c); });
    });
    return out;
  }
  /** 一组图标 → 每张码的文字(图标数据大, 每张码放得多一些、轮播快一些) */
  function encodeIcons(list) {
    return encodeBody({ g: list.map(iconOut) }, CHUNK_ICON);
  }
  function encodeBody(body, chunk) {
    return deflate(new TextEncoder().encode(JSON.stringify(body))).then(function (z) {
      var id = crc32(z).toString(36).toUpperCase();
      var data = base45(z);
      var head = function (i, n) { return 'DC1:S:' + id + ':' + i.toString(36).toUpperCase() + ':' + n.toString(36).toUpperCase() + ':'; };
      if (head(0, 1).length + data.length <= SINGLE_MAX) return [head(0, 1) + data];
      var out = [], n = Math.ceil(data.length / chunk);
      for (var i = 0; i < n; i++) out.push(head(i, n) + data.slice(i * chunk, (i + 1) * chunk));
      return out;
    });
  }

  /** 要扫的稿子: 勾选了就是勾选的那几篇(按列表顺序), 否则是正在编辑的这篇 */
  function scanList() {
    var ticked = scripts.filter(function (s) { return picked.indexOf(s.id) >= 0 && s.text.trim(); });
    if (ticked.length) return ticked;
    var s = find(cur);
    return s && s.text.trim() ? [s] : [];
  }
  function tuneForScan() { return $('syncTune').checked ? { sp: tune.sp / 10, fs: tune.fs } : null; }

  var frames = [], qrs = [], frameI = 0, timer = 0, slow = false, buildSeq = 0, emptyMsg = '';
  function rebuild() {
    if (mode === 'icons') { rebuildIcons(); return; }
    var list = scanList();
    var seq = ++buildSeq;
    var ticked = picked.length && list.length && list[0].id !== cur || list.length > 1;
    var nImg = scriptImages(list).length;
    $('what').innerHTML = !list.length ? '' : (ticked && list.length > 1 ? t('whatMany', { n: list.length }) : t('whatOne', { t: escHtml(titleOf(list[0])) })) + (nImg ? t(nImg === 1 ? 'whatImg' : 'whatImgs', { n: nImg }) : '');
    if (!list.length) { heavy = false; setFrames([]); return; }
    encode(list, tuneForScan()).then(function (out) { if (seq === buildSeq) setFrames(out); });
  }
  function makeQr(str) { var q = qrcode(0, 'M'); q.addData(str, 'Alphanumeric'); q.make(); return q; }
  function draw(canvas, q, px) {
    var n = q.getModuleCount(), quiet = 4, size = (n + quiet * 2) * px;
    canvas.width = size; canvas.height = size;
    var g = canvas.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, size, size);
    g.fillStyle = '#000';
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) g.fillRect((c + quiet) * px, (r + quiet) * px, px, px);
  }
  function setFrames(list) {
    frames = list;
    qrs = new Array(list.length);   // 二维码用到哪张才生成哪张(一张几十毫秒, 一次全生成长稿子会卡住打字)
    if (frameI >= list.length) frameI = 0;
    clearInterval(timer);
    $('canvas').style.display = list.length ? '' : 'none';
    $('codeEmpty').style.display = list.length ? 'none' : '';
    if (!list.length && !emptyMsg) emptyMsg = t(mode === 'icons' ? 'iconEmpty' : 'empty');
    $('codeEmpty').textContent = emptyMsg;
    emptyMsg = '';
    $('slowBtn').style.display = list.length > 1 ? '' : 'none';
    $('fullBtn').disabled = !list.length;
    paint();
    if (list.length > 1 && !folded) timer = setInterval(next, 1000 / fps());   // 右栏收起时不轮播
    renderStatus();
  }
  function qrAt(i) { return qrs[i] || (qrs[i] = makeQr(frames[i])); }
  /** 二维码看得见吗: 右栏收起、在排练页时都看不见(全屏扫码时看得见) */
  function codeShown() { return $('full').classList.contains('on') || (!folded && !$('paneScan').classList.contains('hidden')); }
  function next() { frameI = (frameI + 1) % frames.length; paint(); renderStatus(); }
  function paint() {
    if (!frames.length || !codeShown()) return;
    draw($('canvas'), qrAt(frameI), 4);
    if ($('full').classList.contains('on')) draw($('fcanvas'), qrAt(frameI), 6);
  }
  function fps() { return mode === 'icons' || heavy ? (slow ? FPS_ICON_SLOW : FPS_ICON) : (slow ? FPS_SLOW : FPS_FAST); }
  function dur(sec) { sec = Math.max(1, Math.ceil(sec)); return sec >= 60 ? (sec % 60 ? t('min', { m: Math.floor(sec / 60), s: sec % 60 }) : t('minOnly', { m: sec / 60 })) : t('sec', { s: sec }); }
  var FOLD = 'dcnweb.fold';
  var folded = (function () { try { return localStorage.getItem(FOLD) === '1'; } catch (e) { return false; } }());
  function setFolded(on) {
    folded = on;
    try { localStorage.setItem(FOLD, on ? '1' : '0'); } catch (e) { /* 只对本次生效 */ }
    applyFold();
    if (on) { setRunning(false); clearInterval(timer); } else { setFrames(frames); if (!$('paneRehearse').classList.contains('hidden')) fitPhone(); }
    var ef = $('edgeFold');
    if (document.activeElement === ef) ef.focus(); else (on ? $('unfold') : $('fold')).focus();
  }
  function applyFold() {
    $('app').classList.toggle('folded', folded);
    $('unfold').hidden = !folded;
    var ef = $('edgeFold');
    ef.classList.toggle('open', folded);
    ef.title = t(folded ? 'foldOpen' : 'fold');
    ef.setAttribute('aria-label', ef.title);
    ef.setAttribute('aria-expanded', String(!folded));
    placeEdge();
  }
  /** 把手放在编辑区和右栏之间那条线上, 竖直方向在右栏可见部分的中间 */
  function placeEdge() {
    var ef = $('edgeFold'), r = $('right').getBoundingClientRect();
    if (!r.width || getComputedStyle(ef).display === 'none') return;
    var top = Math.max(r.top, 0), bottom = Math.min(r.bottom, window.innerHeight);
    ef.style.left = Math.round(r.left - ef.offsetWidth / 2) + 'px';
    ef.style.top = Math.round((top + bottom) / 2 - ef.offsetHeight / 2) + 'px';
  }
  var toastT = 0;
  function toast(msg) {
    var el = $('toast');
    if (!el) { el = document.createElement('div'); el.id = 'toast'; el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = msg; el.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(function () { el.hidden = true; }, 4000);
  }
  // 右上角提示"已自动保存": 每次改动后闪一下, 显示最后保存的时间
  var savedAt = 0, savedFlash = 0;
  function showSaved(flash) {
    var el = $('saved'), s = find(cur);
    el.hidden = !s;
    if (!s) return;
    el.classList.toggle('fail', !storeOk);
    if (!storeOk) { $('savedText').textContent = t('savedFail'); return; }
    if (flash) savedAt = Date.now();
    var at = savedAt || s.updated || 0;
    var tm = at ? new Date(at).toLocaleTimeString(lang === 'zh' ? 'zh-CN' : 'en', { hour: '2-digit', minute: '2-digit' }) : '';
    $('savedText').textContent = tm ? t('savedAt', { t: tm }) : t('savedAuto');
    if (flash) {
      el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
      clearTimeout(savedFlash);
      savedFlash = setTimeout(function () { showSaved(false); }, 2500);
    }
  }
  function renderStatus() {
    var s = !frames.length ? '' : frames.length === 1 ? th('one') : th('many', { n: frames.length, i: frameI + 1 });
    if (frames.length > 1) {
      var round = frames.length / fps(), est = round * SCAN_ROUNDS;
      if (mode === 'icons' || heavy) s += (lang === 'zh' ? '，' : ' ') + th('cycle', { s: Math.ceil(round) });
      s += th(est >= 60 ? 'estimateLong' : 'estimate', { t: dur(est) });
    }
    $('status').innerHTML = s;
    $('fstatus').innerHTML = s;
  }

  // ============================================================ 排练预览(和 App 提词板一样的样式和滚动)
  var PHONE_W = 390, PHONE_H = 844;
  var LINE_HEIGHT = 1.4, FADE_LINES = 0.4, PAD_Y = 8, DIM_ALPHA = 0.7, GAP = 8;
  var TOP_BAR = 60, PIP_D = 0.30 * PHONE_W, PIP_M = 18, PIP_TOP = 78, PREFER_W_RATIO = 0.6;
  var MIN_W = 200, LINES_MIN = 2, REC_TOP = PHONE_H - 40 - 72;   // 提词板最窄; 最矮放得下几行; 录制键上沿(提词板不压住录制键那一排)
  var PPOS = 'dcnweb.prompterPos';
  var ppos = (function () { try { var p = JSON.parse(localStorage.getItem(PPOS) || 'null'); return p && isFinite(p.cx) && isFinite(p.cy) && p.w > 0 ? p : null; } catch (e) { return null; } }());
  function savePpos() { try { if (ppos) localStorage.setItem(PPOS, JSON.stringify(ppos)); else localStorage.removeItem(PPOS); } catch (e) { /* 只对本次生效 */ } }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  var tune = (function () {
    var d = { sp: 10, fs: 26, ln: 3, cl: 30 };
    try { var o = JSON.parse(localStorage.getItem(TUNE) || '{}'); Object.keys(d).forEach(function (k) { if (typeof o[k] === 'number') d[k] = o[k]; }); } catch (e) { /* 用默认 */ }
    return d;
  }());
  var rh = { holdStop: null, offset: 0, max: 0, pxPerS: 0, running: false, raf: 0, lastTs: 0, holdUntil: 0, stops: [], paras: [], elapsed: 0, total: 0 };

  function lineH() { return tune.fs * LINE_HEIGHT; }

  function minPh() { return Math.round(2 * PAD_Y + lineH() * (FADE_LINES + LINES_MIN)); }
  function placePrompter() {
    var lh = lineH();
    var h = Math.round(2 * PAD_Y + lh * (FADE_LINES + tune.ln));
    // 默认位置: 顶栏下面; 小窗左边够宽就放在小窗左边, 否则放到小窗下面占满宽度
    var leftW = PHONE_W - PIP_D - PIP_M - 3 * GAP;
    var x = GAP, y = TOP_BAR + GAP, w = leftW;
    if (leftW < PHONE_W * PREFER_W_RATIO) { y = PIP_TOP + PIP_D + GAP; w = PHONE_W - 2 * GAP; }
    // 拖过、调过大小: 用记住的位置(中心点比例 + 宽高), 不出手机屏幕、不压住顶栏和录制键
    var yMin = TOP_BAR + GAP, yMax = REC_TOP - GAP;
    if (ppos) {
      if (ppos.h) h = Math.round(clamp(ppos.h, minPh(), Math.max(minPh(), yMax - yMin)));
      w = clamp(ppos.w, MIN_W, PHONE_W - 2 * GAP);
      x = clamp(ppos.cx * PHONE_W - w / 2, GAP, PHONE_W - GAP - w);
      y = clamp(ppos.cy * PHONE_H - h / 2, yMin, Math.max(yMin, yMax - h));
    }
    rh.geo = { x: x, y: y, w: w, h: h };
    var p = $('prompter');
    p.style.left = x + 'px'; p.style.top = y + 'px'; p.style.width = w + 'px'; p.style.height = h + 'px';
    p.style.setProperty('--pbg', String(1 - tune.cl / 100));
    var fade = lh * FADE_LINES;
    p.style.setProperty('--fs', tune.fs + 'px');
    p.style.setProperty('--fade', fade + 'px');
    p.style.setProperty('--lh', lh + 'px');
    var g = 'linear-gradient(to bottom, transparent 0, #000 ' + fade + 'px, #000 ' + (fade + lh) + 'px, rgba(0,0,0,' + DIM_ALPHA + ') ' + (fade + lh + PAD_Y) + 'px)';
    $('pView').style.webkitMaskImage = g;
    $('pView').style.maskImage = g;
  }

  function rehearseReset(keepPos) {
    var s = find(cur);
    var frac = keepPos && rh.max ? rh.offset / rh.max : 0;
    setRunning(false);
    placePrompter();
    if (s && s.text.trim()) R.render(markupOf(s).replace(/^\s+|\s+$/g, ''), $('pText'), { paragraphs: true, pauseLabel: pauseLabel, imageLabel: function (p) { var c = iconByKey(p.img); return [c ? R.iconName(c) : (R.shownName(p.n) || t('imgGone')) + t('imgMissing'), pauseLabel(p.d)].filter(Boolean).join(' · '); }, videoLabel: function (p) { return R.chipName(p.n) || t('vidUnnamed'); } });
    else $('pText').textContent = t('noScript');
    [].forEach.call($('pText').querySelectorAll('.ri'), function (g) { g.classList.toggle('gone', !iconByKey(g.getAttribute('data-k'))); });
    var lh = lineH(), fade = lh * FADE_LINES;
    rh.max = Math.max(0, $('pText').scrollHeight - fade - lh);
    var secs = s ? readSeconds(s.text) / (tune.sp / 10) : 0;
    rh.pxPerS = secs > 0 ? rh.max / secs : 0;
    var w = $('pText').clientWidth || 1;
    rh.stops = [].map.call($('pText').querySelectorAll('.rz'), function (z) {
      var f = Math.min(0.5, (z.offsetLeft + z.offsetWidth) / w);   // 最多越过阅读线半行, 倒数时标记看得见(同 App)
      return { y: Math.max(0, z.offsetTop - fade + lh * f), sec: Number(z.getAttribute('data-s')) || 1, el: z };
    }).filter(function (x) { return x.y > 0 && x.y < rh.max; });
    rh.paras = [].map.call($('pText').querySelectorAll('.rp'), function (a) { return Math.max(0, Math.min(rh.max, a.offsetTop - fade)); });
    rh.total = secs + rh.stops.reduce(function (a, x) { return a + x.sec; }, 0);
    rh.offset = frac * rh.max;
    rh.elapsed = rh.pxPerS ? rh.offset / rh.pxPerS : 0;
    applyOffset();
    renderTune();
  }

  function clock(sec) { sec = Math.max(0, Math.round(sec)); return Math.floor(sec / 60) + ':' + ('0' + sec % 60).slice(-2); }
  function applyOffset() {
    $('pText').style.transform = 'translateY(' + (-rh.offset) + 'px)';
    $('clock').textContent = clock(rh.elapsed) + ' / ' + clock(rh.total);
    $('playBtn').textContent = t(rh.running ? 'pausePlay' : 'play');
    var nav = rh.paras.length > 1;
    $('prevBtn').disabled = !nav;
    $('nextBtn').disabled = !nav;
  }
  function frame(ts) {
    rh.raf = 0;
    if (!rh.running) return;
    if (rh.lastTs) rh.elapsed += Math.min(0.1, (ts - rh.lastTs) / 1000);
    if (rh.holdUntil) {
      if (ts < rh.holdUntil) { holdTick(ts); rh.lastTs = ts; applyOffset(); rh.raf = requestAnimationFrame(frame); return; }
      holdEnd();
    }
    if (rh.lastTs) {
      var dt = Math.min(0.1, (ts - rh.lastTs) / 1000);
      var from = rh.offset;
      rh.offset = Math.min(rh.max, rh.offset + rh.pxPerS * dt);
      var stop = rh.stops.filter(function (x) { return x.y > from && x.y <= rh.offset; })[0];
      if (stop) { rh.offset = stop.y; holdStart(stop, ts); }
      applyOffset();
      if (rh.offset >= rh.max) { setRunning(false); return; }
    }
    rh.lastTs = ts;
    rh.raf = requestAnimationFrame(frame);
  }
  // 停顿标记自己倒数(和 App 一样): 宽度先固定, 底色随剩余时间减少
  function holdStart(stop, ts) {
    rh.holdUntil = ts + stop.sec * 1000;
    rh.holdStop = stop;
    stop.el.style.minWidth = stop.el.offsetWidth + 'px';
    stop.el.classList.add('is-counting');
    holdTick(ts);
  }
  function holdTick(ts) {
    var s = rh.holdStop;
    if (!s) return;
    var left = Math.max(0, (rh.holdUntil - ts) / 1000);
    var label = pauseLabel(Math.max(1, Math.ceil(left - 0.05)));
    if (s.el.textContent !== label) s.el.textContent = label;
    s.el.style.setProperty('--left', String(Math.min(1, left / s.sec)));
  }
  function holdEnd() {
    var s = rh.holdStop;
    rh.holdUntil = 0;
    rh.holdStop = null;
    if (!s) return;
    s.el.textContent = pauseLabel(s.sec);
    s.el.style.minWidth = '';
    s.el.style.removeProperty('--left');
    s.el.classList.remove('is-counting');
  }
  function setRunning(on) {
    rh.running = !!on && rh.max > 0;
    rh.lastTs = 0;
    holdEnd();
    if (rh.raf) cancelAnimationFrame(rh.raf);
    rh.raf = rh.running ? requestAnimationFrame(frame) : 0;
    applyOffset();
  }
  function jump(dir) {
    var o = rh.offset, eps = 2, target;
    if (dir < 0) {
      var before = rh.paras.filter(function (y) { return y < o - eps; });
      target = before.length ? before[before.length - 1] : 0;
    } else {
      var after = rh.paras.filter(function (y) { return y > o + eps; });
      if (!after.length) return;
      target = after[0];
    }
    rh.offset = target;
    rh.elapsed = rh.pxPerS ? target / rh.pxPerS + rh.stops.filter(function (x) { return x.y <= target; }).reduce(function (a, x) { return a + x.sec; }, 0) : 0;
    holdEnd();
    applyOffset();
  }
  function renderTune() {
    $('tSpeed').value = tune.sp; $('vSpeed').textContent = (tune.sp / 10).toFixed(1) + '×';
    $('tFont').value = tune.fs; $('vFont').textContent = tune.fs;
    $('tClear').value = tune.cl; $('vClear').textContent = tune.cl + '%';
    $('syncText').textContent = t('syncTune', { sp: (tune.sp / 10).toFixed(1), fs: tune.fs });
  }
  function onTune(k, el) {
    tune[k] = Number(el.value);
    if (k === 'ln' && ppos && ppos.h) { ppos.h = 0; savePpos(); }
    localStorage.setItem(TUNE, JSON.stringify(tune));
    rehearseReset(true);
    if ($('syncTune').checked) rebuild();
  }
  /** 手机按比例缩小放进右栏 */
  function fitPhone() {
    var pane = $('paneRehearse');
    if (pane.classList.contains('hidden')) return;
    var w = $('stage').clientWidth;
    var k = Math.min(1, (w - 24) / (PHONE_W + 22), (window.innerHeight * 0.62) / (PHONE_H + 22));
    $('phone').style.transform = 'scale(' + k + ')';
    $('stage').style.height = Math.round((PHONE_H + 22) * k) + 'px';
  }
  // 提词板手势(和 App 一样): 单击开始/暂停; 上下拖动回退或跳过; 按住半秒再拖动挪位置; 拖右下角调宽高
  var DRAG_PX = 8, LONG_PRESS_MS = 450, pd = null;
  function phoneScale() { return $('phone').getBoundingClientRect().width / PHONE_W || 1; }
  function playToggle() {
    if (!rh.running && rh.offset >= rh.max) { rh.offset = 0; rh.elapsed = 0; }
    setRunning(!rh.running);
  }
  function relayoutPrompter() { var was = rh.running; rehearseReset(true); if (was) setRunning(true); }
  function geoPos(keepH) { var g = rh.geo; return { cx: (g.x + g.w / 2) / PHONE_W, cy: (g.y + g.h / 2) / PHONE_H, w: g.w, h: keepH ? g.h : 0 }; }
  function bindPrompterGestures() {
    var panel = $('prompter');
    panel.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    panel.addEventListener('pointerdown', function (e) {
      if (pd || e.button > 0) return;
      e.preventDefault();
      try { panel.setPointerCapture(e.pointerId); } catch (err) { /* 收不到后续事件时按 pointercancel 处理 */ }
      var d = pd = { id: e.pointerId, x: e.clientX, y: e.clientY, off: rh.offset, mode: '', wasRunning: rh.running, timer: 0, k: phoneScale() };
      if ($('pGrip').contains(e.target)) {
        d.mode = 'resize';
        d.geo = { x: rh.geo.x, y: rh.geo.y, w: rh.geo.w, h: rh.geo.h };
        panel.classList.add('moving');
        return;
      }
      d.timer = setTimeout(function () {
        d.timer = 0;
        if (pd !== d || d.mode) return;
        d.mode = 'move';
        d.pos = geoPos(!!(ppos && ppos.h));
        panel.classList.add('moving');
      }, LONG_PRESS_MS);
    });
    panel.addEventListener('pointermove', function (e) {
      var d = pd;
      if (!d || e.pointerId !== d.id) return;
      var dx = (e.clientX - d.x) / d.k, dy = (e.clientY - d.y) / d.k;
      if (d.mode === 'resize') {
        d.changed = true;
        var w = clamp(d.geo.w + dx, MIN_W, PHONE_W - GAP - d.geo.x);
        var h = clamp(d.geo.h + dy, minPh(), Math.max(minPh(), REC_TOP - GAP - d.geo.y));
        ppos = { cx: (d.geo.x + w / 2) / PHONE_W, cy: (d.geo.y + h / 2) / PHONE_H, w: w, h: h };
        relayoutPrompter();
        return;
      }
      if (d.mode === 'move') {
        if (!d.changed && Math.abs(dx) + Math.abs(dy) <= DRAG_PX) return;
        d.changed = true;
        ppos = { cx: d.pos.cx + dx / PHONE_W, cy: d.pos.cy + dy / PHONE_H, w: d.pos.w, h: d.pos.h };
        relayoutPrompter();
        return;
      }
      if (!d.mode && Math.abs(dx) + Math.abs(dy) > DRAG_PX) {
        clearTimeout(d.timer); d.timer = 0;
        d.mode = 'scroll';
        setRunning(false);
        panel.classList.add('dragging');
      }
      if (d.mode !== 'scroll') return;
      // 往上推, 文字往上走
      rh.offset = clamp(d.off - dy, 0, rh.max);
      rh.elapsed = rh.pxPerS ? rh.offset / rh.pxPerS + rh.stops.filter(function (x) { return x.y <= rh.offset; }).reduce(function (a, x) { return a + x.sec; }, 0) : 0;
      applyOffset();
    });
    function release(e, cancelled) {
      var d = pd;
      if (!d || e.pointerId !== d.id) return;
      clearTimeout(d.timer);
      pd = null;
      panel.classList.remove('dragging');
      panel.classList.remove('moving');
      if (d.mode === 'resize' || d.mode === 'move') {
        // 记住实际摆放的位置(拖出界的部分不算); 长按了但没挪就什么都不做
        if (d.changed) { ppos = geoPos(d.mode === 'resize' || !!d.pos.h); savePpos(); }
        return;
      }
      if (d.mode === 'scroll') { if (d.wasRunning) setRunning(true); return; }
      if (!cancelled) playToggle();
    }
    panel.addEventListener('pointerup', function (e) { release(e, false); });
    panel.addEventListener('pointercancel', function (e) { release(e, true); });
  }

  var camStream = null;
  function toggleCam() {
    if (camStream) {
      camStream.getTracks().forEach(function (x) { x.stop(); });
      camStream = null;
      $('cam').srcObject = null;
      renderCam();
      return;
    }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 640 } }, audio: false }).then(function (s) {
      camStream = s;
      $('cam').srcObject = s;
      renderCam();
    }).catch(function (e) { alert(t('camFail') + (e && e.message || e)); });
  }
  function renderCam() {
    $('camBtn').textContent = t(camStream ? 'camOff' : 'camOn');
    $('pipLabel').style.display = camStream ? 'none' : '';
  }
  function showTab(rehearse) {
    $('tabScan').classList.toggle('on', !rehearse);
    $('tabRehearse').classList.toggle('on', rehearse);
    $('paneScan').classList.toggle('hidden', rehearse);
    $('paneRehearse').classList.toggle('hidden', !rehearse);
    if (rehearse) { fitPhone(); rehearseReset(true); } else { setRunning(false); paint(); }
  }

  // ============================================================ 图片(压缩后 ≤20K 字节、最长边 ≤1080, 扫码进手机当图片叠加素材)
  var ICONS = 'dcnweb.icons', ICUR = 'dcnweb.iconCur', IPICK = 'dcnweb.iconPick', MODE = 'dcnweb.mode';
  var ICON_BYTES = 20480, ICON_KEEP = 100;
  function loadIcons() { try { var a = JSON.parse(localStorage.getItem(ICONS) || '[]'); return Array.isArray(a) ? a.filter(function (c) { return c && /^data:image\//.test(c.data); }) : []; } catch (e) { return []; } }
  var icons = loadIcons();
  var iconCur = localStorage.getItem(ICUR) || '';
  var iconPicked = (function () { try { return JSON.parse(localStorage.getItem(IPICK) || '[]'); } catch (e) { return []; } }());
  function storeIcons() {
    try { localStorage.setItem(ICONS, JSON.stringify(icons)); return true; } catch (e) { alert(t('iconsFull', { n: icons.length - 1 })); return false; }
  }
  function findIcon(id) { return icons.filter(function (c) { return c.id === id; })[0] || null; }
  function saveIconPicked() {
    iconPicked = iconPicked.filter(function (id) { return !!findIcon(id); });
    localStorage.setItem(IPICK, JSON.stringify(iconPicked));
  }
  function kb(n) { return (n / 1024).toFixed(n < 10240 ? 1 : 0); }
  function fmtOf(c) { var m = /^data:image\/(\w+)/.exec(c.data); return m ? m[1].toUpperCase().replace('JPEG', 'JPG') : ''; }

  function blobToDataUrl(b) {
    return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = no; r.readAsDataURL(b); });
  }
  function toBlob(canvas, type, q) { return new Promise(function (ok) { canvas.toBlob(ok, type, q); }); }
  function loadImage(blob) {
    return new Promise(function (ok, no) {
      var url = URL.createObjectURL(blob), img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); ok(img); };
      img.onerror = function () { URL.revokeObjectURL(url); no(new Error('decode')); };
      img.src = url;
    });
  }
  /**
   * 一张图 → { data, w, h, size }。所有限制都在网页这边(手机只管收):
   * 最长边从 1080 开始(视频本身就 1080 宽), 先试 PNG(无损, 简单图标常常够小), 再试 WebP 由高到低几档画质
   * (浏览器不会出 WebP 且图片不透明时用 JPEG); 都超 20K 就缩小一成再试。展示证明、数据的截图更需要分辨率, 所以先降画质、后缩尺寸。
   */
  var ICON_MAX_SIDE = 1080, ICON_MIN_SIDE = 64, ICON_SHRINK = 0.85, ICON_QS = [0.8, 0.7, 0.6, 0.5, 0.45];
  var webpOk = (function () { try { var c = document.createElement('canvas'); c.width = c.height = 1; return c.toDataURL('image/webp').indexOf('data:image/webp') === 0; } catch (e) { return false; } }());
  function hasAlpha(c) {
    var d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    for (var i = 3; i < d.length; i += 4) if (d[i] < 255) return true;
    return false;
  }
  function compressIcon(blob) {
    return loadImage(blob).then(function (img) {
      var W = img.naturalWidth || 512, H = img.naturalHeight || 512;
      if (/svg/i.test(blob.type) || /\.svg$/i.test(blob.name || '')) { var k0 = 512 / Math.max(W, H); W *= k0; H *= k0; }   // 矢量图按 512 画
      var side = Math.min(ICON_MAX_SIDE, Math.max(W, H)), alpha = null, pngBig = false;
      function attempt() {
        var k = side / Math.max(W, H);
        var c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(W * k)); c.height = Math.max(1, Math.round(H * k));
        var g = c.getContext('2d');
        g.imageSmoothingQuality = 'high';
        g.drawImage(img, 0, 0, c.width, c.height);
        if (alpha === null) alpha = hasAlpha(c);
        var tries = [];
        if (!pngBig) tries.push(['image/png']);
        var lossy = webpOk ? 'image/webp' : (alpha ? '' : 'image/jpeg');
        if (lossy) ICON_QS.forEach(function (q) { tries.push([lossy, q]); });
        var i = 0;
        function next() {
          if (i >= tries.length) {
            if (side <= ICON_MIN_SIDE) return Promise.reject(new Error('big'));
            side = Math.max(ICON_MIN_SIDE, Math.round(side * ICON_SHRINK));
            return attempt();
          }
          var tr = tries[i++];
          return toBlob(c, tr[0], tr[1]).then(function (b) {
            if (b && tr[0] === 'image/png' && b.size > ICON_BYTES * 4) pngBig = true;   // 差得远, 缩小后也不用再试 PNG
            if (b && b.size <= ICON_BYTES) return blobToDataUrl(b).then(function (d) { return { data: d, w: c.width, h: c.height, size: b.size, ow: img.naturalWidth, oh: img.naturalHeight }; });
            return next();
          });
        }
        return next();
      }
      return attempt();
    });
  }
  /** 压缩结果给用户看: 原图和压缩后并排, 选"使用"返回 true, "放弃"(或按 Esc)返回 false */
  function askUse(file, r, i, n) {
    return new Promise(function (ok) {
      var dlg = $('cmpDlg'), url = URL.createObjectURL(file);
      dlg.classList.toggle('wide', r.w / r.h > 1.4);   // 宽图上下排, 每张占满宽度才看得清字
      $('cmpTitle').textContent = n > 1 ? t('cmpTitleN', { i: i, n: n }) : t('cmpTitle');
      $('cmpOrig').src = url;
      $('cmpNew').src = r.data;
      $('cmpOrigInfo').textContent = t('cmpInfo', { w: r.ow, h: r.oh, kb: kb(file.size) });
      $('cmpNewInfo').textContent = t('cmpInfo', { w: r.w, h: r.h, kb: kb(r.size) }) + ' · ' + fmtOf(r);
      function done(v) {
        $('cmpYes').onclick = $('cmpNo').onclick = null; dlg.oncancel = null;
        if (dlg.open) dlg.close();
        URL.revokeObjectURL(url);
        ok(v);
      }
      $('cmpYes').onclick = function () { done(true); };
      $('cmpNo').onclick = function () { done(false); };
      dlg.oncancel = function (e) { e.preventDefault(); done(false); };
      dlg.showModal();
      $('cmpYes').focus();
    });
  }
  /** 加几张图片(选文件 / 拖进来 / 粘贴) */
  function addIconFiles(files, opts) {
    opts = opts || {};
    var all = Array.prototype.slice.call(files || []);
    files = all.filter(function (f) { return /^image\//.test(f.type) || /\.(png|jpe?g|webp|gif|svg|bmp|ico)$/i.test(f.name || ''); });
    var skipped = all.filter(function (f) { return files.indexOf(f) < 0; }).map(function (f) { return f.name || '?'; });
    var added = [], fails = skipped.length ? [t('iconNotImage') + skipped.join(', ')] : [], seq = Promise.resolve();
    var drop = $('drop'), dropB = drop.querySelector('b');
    if (files.length) { drop.classList.add('busy'); dropB.textContent = t('compressing'); }
    files.forEach(function (f, idx) {
      seq = seq.then(function () {
        if (icons.length >= ICON_KEEP) { fails.push(t('iconsFull', { n: ICON_KEEP })); return; }
        var same = null;
        return compressIcon(f).then(function (r) {
          same = icons.filter(function (x) { return x.data === r.data; })[0];   // 同一张图已经在图片库里: 不再问, 直接用那张
          if (same) return null;
          return askUse(f, r, idx + 1, files.length).then(function (yes) { return yes ? r : null; });
        }).then(function (r) {
          if (same) { added.push(same); return; }
          if (!r) return;
          var name = (opts.name && opts.name(f)) || (f.name ? f.name.replace(/\.[a-z0-9]+$/i, '') : '') || t('pastedName');
          var c = { id: newId(), name: name.replace(/\s+/g, ' ').trim().slice(0, 40), data: r.data, w: r.w, h: r.h, size: r.size, updated: Date.now() };
          icons.unshift(c);
          if (!storeIcons()) { icons.shift(); return; }
          added.push(c);
        }).catch(function (e) { fails.push(t(e && e.message === 'big' ? 'iconTooBig' : 'iconReadFail') + (f.name || '')); });
      });
    });
    return seq.then(function () {
      drop.classList.remove('busy'); dropB.innerHTML = t('dropTitle');
      if (added.length && !opts.keep) openIcon(added[added.length - 1].id);
      if (fails.length) alert(fails.filter(function (x, k) { return fails.indexOf(x) === k; }).join('\n'));
      return added;
    });
  }

  // ------------------------------------------------------------ 看大图: 滚轮缩放, 拖动移动
  var ZOOM_MAX = 8, ZOOM_STEP = 1.0015, ZOOM_PAD = 24;   // 最大放大(相对原始像素); 滚轮每单位缩放; 适应窗口时四周留边
  var zm = { s: 1, x: 0, y: 0, fit: 1, w: 0, h: 0, drag: null };
  /** 看大图; action { label, run } 时多一个主按钮(选图时"插入这张"/"换成这张") */
  var zoomAction = null;
  function zoomView(src, name, action) {
    var dlg = $('zoomDlg'), img = $('zoomImg');
    zoomAction = action || null;
    $('zoomUse').hidden = !action;
    if (action) $('zoomUse').textContent = action.label;
    $('zoomName').textContent = name || '';
    img.onload = function () {
      zm.w = img.naturalWidth; zm.h = img.naturalHeight;
      zoomFit();
    };
    img.src = src;
    if (!dlg.open) dlg.showModal();
    (action ? $('zoomUse') : $('zoomClose')).focus();
  }
  function zoomStage() { var r = $('zoomStage').getBoundingClientRect(); return { w: r.width, h: r.height, l: r.left, t: r.top }; }
  function zoomFit() {
    var st = zoomStage();
    zm.fit = Math.min((st.w - ZOOM_PAD * 2) / zm.w, (st.h - ZOOM_PAD * 2) / zm.h, 4);
    zm.s = zm.fit; zm.x = (st.w - zm.w * zm.s) / 2; zm.y = (st.h - zm.h * zm.s) / 2;
    zoomApply();
  }
  function zoomMin() { return Math.min(zm.fit, 1) / 2; }
  /** 以 (px,py)(相对舞台) 为中心缩放到 s */
  function zoomTo(s, px, py) {
    s = Math.max(zoomMin(), Math.min(Math.max(ZOOM_MAX, zm.fit), s));
    zm.x = px - (px - zm.x) * s / zm.s; zm.y = py - (py - zm.y) * s / zm.s; zm.s = s;
    zoomApply();
  }
  /** 图片比舞台小就居中, 比舞台大就不让拖出边 */
  function zoomClamp() {
    var st = zoomStage(), w = zm.w * zm.s, h = zm.h * zm.s;
    zm.x = w <= st.w ? (st.w - w) / 2 : Math.min(0, Math.max(st.w - w, zm.x));
    zm.y = h <= st.h ? (st.h - h) / 2 : Math.min(0, Math.max(st.h - h, zm.y));
  }
  function zoomApply() {
    zoomClamp();
    var img = $('zoomImg');
    img.style.width = zm.w * zm.s + 'px'; img.style.height = zm.h * zm.s + 'px';
    img.style.transform = 'translate(' + zm.x + 'px,' + zm.y + 'px)';
    img.style.imageRendering = zm.s >= 3 ? 'pixelated' : '';
    $('zoomPct').textContent = Math.round(zm.s * 100) + '%';
    $('zoomStage').classList.toggle('grab', zm.w * zm.s > zoomStage().w || zm.h * zm.s > zoomStage().h);
  }
  function initZoom() {
    var dlg = $('zoomDlg'), stage = $('zoomStage');
    stage.addEventListener('wheel', function (e) {
      e.preventDefault();
      var st = zoomStage(), d = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
      zoomTo(zm.s * Math.pow(ZOOM_STEP, -d), e.clientX - st.l, e.clientY - st.t);
    }, { passive: false });
    stage.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      zm.drag = { x: e.clientX, y: e.clientY, ox: zm.x, oy: zm.y, moved: false, onImg: e.target === $('zoomImg') };
      stage.setPointerCapture(e.pointerId);
    });
    stage.addEventListener('pointermove', function (e) {
      var d = zm.drag; if (!d) return;
      if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) > 4) d.moved = true;
      if (!d.moved) return;
      zm.x = d.ox + e.clientX - d.x; zm.y = d.oy + e.clientY - d.y; zoomApply();
      stage.classList.add('dragging');
    });
    function up() {
      var d = zm.drag; zm.drag = null; stage.classList.remove('dragging');
      if (d && !d.moved && !d.onImg) dlg.close();   // 点图片外面的空白处关闭
    }
    stage.addEventListener('pointerup', up);
    stage.addEventListener('pointercancel', function () { zm.drag = null; stage.classList.remove('dragging'); });
    stage.addEventListener('dblclick', function (e) {
      var st = zoomStage();
      zoomTo(Math.abs(zm.s - 1) < 0.01 ? zm.fit : 1, e.clientX - st.l, e.clientY - st.t);
    });
    $('zoomClose').addEventListener('click', function () { dlg.close(); });
    $('zoomUse').addEventListener('click', function () { var a = zoomAction; dlg.close(); if (a) a.run(); });
    dlg.addEventListener('close', function () { zoomAction = null; });
    $('zoomFitBtn').addEventListener('click', zoomFit);
    window.addEventListener('resize', function () { if (dlg.open) zoomFit(); });
    $('iconBigBox').addEventListener('click', function () { var c = findIcon(iconCur); if (c) zoomView(c.data, c.name || t('untitled')); });
    $('iconBigBox').addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.click(); } });
    $('cmpOrig').parentNode.addEventListener('click', function () { zoomView($('cmpOrig').src, t('cmpOrig')); });
    $('cmpNew').parentNode.addEventListener('click', function () { zoomView($('cmpNew').src, t('cmpNew')); });
  }

  function renderIconList() {
    var box = $('iconList');
    box.textContent = '';
    icons.forEach(function (c) {
      var row = document.createElement('div');
      row.className = 'item icon-item' + (c.id === iconCur ? ' on' : '');
      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = iconPicked.indexOf(c.id) >= 0;
      cb.title = t('iconPickHint');
      cb.addEventListener('click', function (e) { e.stopPropagation(); });
      cb.addEventListener('change', function () {
        iconPicked = iconPicked.filter(function (id) { return id !== c.id; });
        if (cb.checked) iconPicked.push(c.id);
        saveIconPicked();
        rebuild();
      });
      var th = document.createElement('span');
      th.className = 'thumb';
      var im = document.createElement('img'); im.src = c.data; im.alt = '';
      th.appendChild(im);
      th.title = t('zoomTip');
      th.addEventListener('click', function (e) { e.stopPropagation(); if (c.id !== iconCur) openIcon(c.id); zoomView(c.data, c.name || t('untitled')); });
      var it = document.createElement('div');
      it.className = 'it';
      var h = document.createElement('b'); h.textContent = R.shownName(c.name) || t('untitled');
      var m = document.createElement('small'); m.textContent = c.w + '×' + c.h + ' · ' + kb(c.size) + ' KB';
      it.appendChild(h); it.appendChild(m);
      row.appendChild(cb); row.appendChild(th); row.appendChild(it);
      row.addEventListener('click', function () { openIcon(c.id); });
      box.appendChild(row);
    });
  }
  function openIcon(id) {
    var c = findIcon(id);
    iconCur = c ? c.id : '';
    localStorage.setItem(ICUR, iconCur);
    $('iconDetail').classList.toggle('hidden', !c);
    if (c) {
      $('iconBig').src = c.data;
      $('iconName').value = R.shownName(c.name);
      $('iconInfo').textContent = t('iconInfo', { w: c.w, h: c.h, kb: kb(c.size), fmt: fmtOf(c) });
    }
    renderIconList();
    rebuild();
  }
  /** 要扫的图标: 勾选了就是勾选的那几个, 否则是正在看的这个 */
  function iconScanList() {
    var ticked = icons.filter(function (c) { return iconPicked.indexOf(c.id) >= 0; });
    if (ticked.length) return ticked;
    var c = findIcon(iconCur);
    return c ? [c] : [];
  }
  function rebuildIcons() {
    var list = iconScanList();
    var seq = ++buildSeq;
    $('what').innerHTML = !list.length ? '' : list.length > 1 ? t('whatIcons', { n: list.length }) : t('whatIcon', { t: escHtml(list[0].name || t('untitled')) });
    if (!list.length) { setFrames([]); return; }
    encodeIcons(list).then(function (out) { if (seq === buildSeq) setFrames(out); });
  }

  var mode = localStorage.getItem(MODE) === 'icons' ? 'icons' : 'scripts';
  function setMode(m) {
    mode = m === 'icons' ? 'icons' : 'scripts';
    localStorage.setItem(MODE, mode);
    var ic = mode === 'icons';
    $('modeScripts').classList.toggle('on', !ic); $('modeScripts').setAttribute('aria-selected', String(!ic));
    $('modeIcons').classList.toggle('on', ic); $('modeIcons').setAttribute('aria-selected', String(ic));
    $('sideScripts').classList.toggle('hidden', ic);
    $('sideIcons').classList.toggle('hidden', !ic);
    $('scriptsFoot').classList.toggle('hidden', ic);
    $('scriptPane').classList.toggle('hidden', ic);
    $('iconPane').classList.toggle('hidden', !ic);
    $('tabRehearse').classList.toggle('hidden', ic);
    $('syncTune').parentNode.classList.toggle('hidden', ic);
    if (ic) showTab(false);
    $('step1').setAttribute('data-t', ic ? 'step1Icons' : 'step1');
    $('step2').setAttribute('data-t', ic ? 'step2Icons' : 'step2');
    $('localNote').setAttribute('data-t', ic ? 'localNoteIcons' : 'localNote');
    if (!ic) relabelImages($('text'));   // 图片页里删了图或改了名: 稿子里的标记马上跟着变
    ['step1', 'step2', 'localNote'].forEach(function (k) { $(k).innerHTML = t($(k).getAttribute('data-t')); });
    frameI = 0;
    if (ic) { closePzMenu(); openIcon(findIcon(iconCur) ? iconCur : (icons[0] ? icons[0].id : '')); } else rebuild();
  }

  // ============================================================ 导出 / 导入 .txt
  function exportAll() {
    scripts.forEach(function (s, i) {
      if (!s.text.trim()) return;
      setTimeout(function () {
        var blob = new Blob([(s.title ? s.title + '\n\n' : '') + s.text], { type: 'text/plain;charset=utf-8' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = (titleOf(s).replace(/[\\/:*?"<>|]/g, '_') || 'script') + '.txt';
        a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
      }, i * 300);
    });
  }
  function importFiles(files) {
    Array.prototype.forEach.call(files, function (f) {
      f.text().then(function (txt) {
        var s = { id: newId(), title: f.name.replace(/\.txt$/i, '').slice(0, 40), text: txt.slice(0, 20000), updated: Date.now() };
        scripts.unshift(s);
        store();
        open(s.id);
      }).catch(function () { alert(t('importFail') + f.name); });
    });
  }

  // ============================================================ 文案 / 事件
  function applyLang() {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    document.querySelectorAll('[data-t]').forEach(function (el) { el.innerHTML = t(el.getAttribute('data-t')); });
    document.querySelectorAll('[data-tip]').forEach(function (el) { el.title = t(el.getAttribute('data-tip')); el.setAttribute('aria-label', el.title); });
    $('lang').textContent = t('lang');
    $('webVer').textContent = 'v' + WEB_APP_VER + ' · ' + WEB_BUILD_TXT;
    $('webVer').title = t('webVer', { v: WEB_APP_VER, b: WEB_BUILD_TXT });
    $('saved').title = t('savedTip');
    applyFold();
    showSaved(false);
    $('title').placeholder = t('titlePh');
    $('text').setAttribute('data-ph', t('textPh'));
    $('iconName').placeholder = t('iconNamePh');
    renderIconList();
    if (iconCur && findIcon(iconCur)) $('iconInfo').textContent = t('iconInfo', { w: findIcon(iconCur).w, h: findIcon(iconCur).h, kb: kb(findIcon(iconCur).size), fmt: fmtOf(findIcon(iconCur)) });
    $('slowBtn').textContent = t(slow ? 'fast' : 'slow');
    // 停顿标签跟着语言
    [].forEach.call(document.querySelectorAll('.rz'), function (z) { z.textContent = pauseLabel(z.getAttribute('data-s')); });
    relabelImages($('text'));
    renderList();
    renderEditState();
    renderStatus();
    renderTune();
    renderCam();
    rebuild();
    rehearseReset(true);
  }

  // 已经有一篇空稿就直接打开它, 不再多建一篇
  $('new').addEventListener('click', function () {
    var empty = scripts.filter(function (s) { return !String(s.title || '').trim() && !String(s.text || '').trim(); })[0];
    open(empty ? empty.id : '');
    $('text').focus();
  });
  $('title').addEventListener('input', onEdit);
  $('text').addEventListener('input', onEdit);
  // 截图直接粘贴 / 图片文件拖进来: 压缩存进图片库, 在光标(或松手的位置)插入图片标记
  function imageFiles(dt) { return dt ? Array.prototype.filter.call(dt.files || [], function (f) { return /^image\//.test(f.type); }) : []; }
  function shotName(f) {
    // 剪贴板里的截图都叫 image.png 之类, 换成"截图 01:30"; 拖进来的文件用原文件名
    if (f.name && !/^image\.\w+$/i.test(f.name)) return '';
    return t('shotName', { t: new Date().toLocaleTimeString(lang === 'zh' ? 'zh-CN' : 'en', { hour: '2-digit', minute: '2-digit', hour12: false }) });
  }
  var pasting = false;
  function putImageFiles(files, range) {
    if (pasting || !find(cur)) return;
    pasting = true;
    var ed = $('text');
    ed.classList.add('busy');
    addIconFiles(files, { keep: true, name: shotName }).then(function (added) {
      ed.classList.remove('busy');
      pasting = false;
      if (!added.length) return;
      savedRange = range;
      var gs = added.map(function (c) { return insertImage(c); });
      renderIconList();
      // 粘贴/拖进一张图片并点了"使用": 接着直接设置位置、大小和时长(取消就是默认左上角、8 秒)
      if (files.length === 1 && added.length === 1) openPlace(gs[0], added[0]);
    }, function () { ed.classList.remove('busy'); pasting = false; });
  }
  $('text').addEventListener('dragover', function (e) {
    if (!e.dataTransfer || [].indexOf.call(e.dataTransfer.types || [], 'Files') < 0) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    $('text').classList.add('drop-over');
  });
  $('text').addEventListener('dragleave', function (e) { if (!$('text').contains(e.relatedTarget)) $('text').classList.remove('drop-over'); });
  $('text').addEventListener('drop', function (e) {
    $('text').classList.remove('drop-over');
    var files = imageFiles(e.dataTransfer);
    if (!e.dataTransfer || !e.dataTransfer.files || !e.dataTransfer.files.length) return;
    e.preventDefault();   // 不让浏览器打开这个文件
    if (!files.length) { toast(t('iconNotImage') + Array.prototype.map.call(e.dataTransfer.files, function (f) { return f.name; }).join(', ')); return; }
    var r = document.caretRangeFromPoint ? document.caretRangeFromPoint(e.clientX, e.clientY) : null;
    if (r && r.startContainer.parentNode && r.startContainer.parentNode.closest && r.startContainer.parentNode.closest('.ri, .rv, .rz')) r = null;
    putImageFiles(files, r && $('text').contains(r.startContainer) ? r : selRange());
  });
  $('text').addEventListener('paste', function (e) {
    var shots = imageFiles(e.clipboardData);
    if (shots.length) {
      e.preventDefault();
      var r = selRange();
      putImageFiles(shots, r ? r.cloneRange() : null);
      return;
    }
    var txt = e.clipboardData && e.clipboardData.getData('text/plain');
    if (txt == null) return;
    e.preventDefault();
    document.execCommand('insertText', false, txt);
  });
  // 图片和停顿标记可以拖到别处(鼠标按住拖; 触屏按住一会儿再拖)
  R.dragMarkers($('text'), { scroller: $('text'), onMoved: function () { closePzMenu(); onEdit(); } });
  $('text').addEventListener('click', function (e) {
    var z = e.target.closest && e.target.closest('.rz');
    if (z) { e.stopPropagation(); editPause(z); return; }
    var g = e.target.closest && e.target.closest('.ri');
    if (g) { e.stopPropagation(); editImage(g); return; }
    var vg = e.target.closest && e.target.closest('.rv');
    if (vg) { e.stopPropagation(); editVideo(vg); }
  });
  document.addEventListener('click', function (e) { if (pzMenu && !pzMenu.contains(e.target) && !$('zoomDlg').contains(e.target)) closePzMenu(); });
  document.addEventListener('selectionchange', renderEditState);
  document.querySelector('.tools').addEventListener('mousedown', function (e) { if (e.target.closest('.tb')) e.preventDefault(); });
  $('tBold').addEventListener('click', function () { exec('bold'); });
  [].forEach.call(document.querySelectorAll('.tb.color'), function (b) {
    b.addEventListener('click', function () { var c = b.getAttribute('data-color'); exec('foreColor', c ? R.COLORS[c] : textColor()); });
  });
  $('tImg').addEventListener('click', function (e) { e.stopPropagation(); if (pzMenu && pzMenu.classList.contains('img-menu')) closePzMenu(); else openImgMenu(); });
  [].forEach.call(document.querySelectorAll('.tb.pz'), function (b) {
    b.addEventListener('click', function () { insertPause(Number(b.getAttribute('data-sec'))); });
  });
  var listOpts = { editable: true, pauseLabel: pauseLabel, imageLabel: imageLabel };
  R.bindListKeys($('text'), onEdit, listOpts);
  [].forEach.call(document.querySelectorAll('.tb.lst'), function (b) {
    b.addEventListener('click', function () { R.toggleList($('text'), b.getAttribute('data-list'), listOpts); onEdit(); });
  });
  [].forEach.call(document.querySelectorAll('.tb.indent'), function (b) {
    b.addEventListener('click', function () { if (R.itemAtCaret($('text'))) { R.indentList($('text'), Number(b.getAttribute('data-dir')), listOpts); onEdit(); } });
  });
  $('del').addEventListener('click', function () {
    if (!find(cur) || !confirm(t('deleteAsk'))) return;
    scripts = scripts.filter(function (s) { return s.id !== cur; });
    store();
    savePicked();
    open(scripts[0] ? scripts[0].id : '');
  });
  // 昼夜模式: 跟随电脑 / 白天 / 夜间
  var THEME = 'dcnweb.theme';
  var themeMode = (function () { try { return localStorage.getItem(THEME) || 'auto'; } catch (e) { return 'auto'; } }());
  var mqLight = window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null;
  function applyTheme() {
    var dark = themeMode === 'dark' || (themeMode !== 'light' && !(mqLight && mqLight.matches));
    var was = document.documentElement.getAttribute('data-theme');
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    document.querySelectorAll('#theme button').forEach(function (b) {
      var on = b.getAttribute('data-theme') === themeMode;
      b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on));
    });
    // 稿子里"去掉颜色"留下的正文色是按旧模式写的: 换模式后按存好的稿子重画一遍
    if (was && was !== (dark ? 'dark' : 'light') && find(cur) && mode === 'scripts') {
      R.render(markupOf(find(cur)), $('text'), { editable: true, pauseLabel: pauseLabel, imageLabel: imageLabel, videoLabel: videoLabel });
      relabelVideos($('text'));
      relabelImages($('text'));
      renderEditState();
    }
  }
  document.querySelectorAll('#theme button').forEach(function (b) {
    b.addEventListener('click', function () {
      themeMode = b.getAttribute('data-theme');
      try { localStorage.setItem(THEME, themeMode); } catch (e) { /* 只对本次生效 */ }
      applyTheme();
    });
  });
  if (mqLight) (mqLight.addEventListener ? mqLight.addEventListener('change', applyTheme) : mqLight.addListener(applyTheme));
  applyTheme();
  $('lang').addEventListener('click', function () { lang = lang === 'zh' ? 'en' : 'zh'; localStorage.setItem(LANG_KEY, lang); applyLang(); });
  // 右栏(扫码/排练)收起成窄条: 写稿时编辑区更宽, 二维码也不再闪
  $('fold').addEventListener('click', function () { setFolded(true); });
  $('unfold').addEventListener('click', function () { setFolded(false); });
  $('slowBtn').addEventListener('click', function () { slow = !slow; $('slowBtn').textContent = t(slow ? 'fast' : 'slow'); setFrames(frames); });
  $('fullBtn').addEventListener('click', function () { $('full').classList.add('on'); paint(); });
  $('fclose').addEventListener('click', function () { $('full').classList.remove('on'); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { $('full').classList.remove('on'); closePzMenu(); } });
  // Ctrl+S / ⌘S: 不弹浏览器的"另存网页", 告诉用户已经自动保存了
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 's' || e.key === 'S')) {
      e.preventDefault();
      if (mode !== 'scripts' || !find(cur)) return;
      store();
      showSaved(true);
      if (storeOk) $('savedText').textContent = t('savedCtrlS');
    }
  });
  $('edgeFold').addEventListener('click', function () { setFolded(!folded); });
  window.addEventListener('resize', placeEdge);
  window.addEventListener('scroll', placeEdge, { passive: true });
  if (window.ResizeObserver) new ResizeObserver(placeEdge).observe($('right'));
  $('export').addEventListener('click', exportAll);
  $('import').addEventListener('click', function () { $('file').click(); });
  $('file').addEventListener('change', function (e) { importFiles(e.target.files); e.target.value = ''; });
  $('syncTune').checked = localStorage.getItem(SYNC) === '1';
  $('syncTune').addEventListener('change', function () { localStorage.setItem(SYNC, $('syncTune').checked ? '1' : '0'); rebuild(); });
  $('tabScan').addEventListener('click', function () { showTab(false); });
  $('tabRehearse').addEventListener('click', function () { showTab(true); });
  $('playBtn').addEventListener('click', playToggle);
  bindPrompterGestures();
  bindPlace();
  $('restartBtn').addEventListener('click', function () { rh.offset = 0; rh.elapsed = 0; setRunning(false); });
  $('prevBtn').addEventListener('click', function () { jump(-1); });
  $('nextBtn').addEventListener('click', function () { jump(1); });
  $('tSpeed').addEventListener('input', function (e) { onTune('sp', e.target); });
  $('tFont').addEventListener('input', function (e) { onTune('fs', e.target); });
  $('tClear').addEventListener('input', function (e) { onTune('cl', e.target); });
  $('camBtn').addEventListener('click', toggleCam);
  window.addEventListener('resize', fitPhone);
  window.addEventListener('storage', function (e) { if (e.key === KEY) { scripts = load(); renderList(); } if (e.key === ICONS) { icons = loadIcons(); renderIconList(); } });
  // 图标
  $('modeScripts').addEventListener('click', function () { setMode('scripts'); });
  $('modeIcons').addEventListener('click', function () { setMode('icons'); });
  $('iconAdd').addEventListener('click', function () { $('iconFile').click(); });
  $('drop').addEventListener('click', function () { $('iconFile').click(); });
  $('iconFile').addEventListener('change', function (e) { var f = Array.prototype.slice.call(e.target.files); e.target.value = ''; addIconFiles(f); });
  ['iconPane', 'sideIcons'].forEach(function (id) {
    var el = $(id);
    el.addEventListener('dragover', function (e) { if (mode !== 'icons') return; e.preventDefault(); $('drop').classList.add('over'); });
    el.addEventListener('dragleave', function (e) { if (!el.contains(e.relatedTarget)) $('drop').classList.remove('over'); });
    el.addEventListener('drop', function (e) { if (mode !== 'icons') return; e.preventDefault(); $('drop').classList.remove('over'); addIconFiles(e.dataTransfer.files); });
  });
  document.addEventListener('paste', function (e) {
    if (mode !== 'icons' || e.target === $('iconName')) return;
    var files = e.clipboardData ? Array.prototype.slice.call(e.clipboardData.files) : [];
    if (files.length) { e.preventDefault(); addIconFiles(files); }
  });
  var iconNameTimer = 0;
  $('iconName').addEventListener('input', function () {
    var c = findIcon(iconCur);
    if (!c) return;
    c.name = $('iconName').value.replace(/\s+/g, ' ').trim().slice(0, 40);
    c.named = 1;
    c.updated = Date.now();
    storeIcons();
    renderIconList();
    clearTimeout(iconNameTimer);
    iconNameTimer = setTimeout(rebuild, 350);
  });
  $('iconDel').addEventListener('click', function () {
    if (!findIcon(iconCur) || !confirm(t('iconDeleteAsk'))) return;
    var at = icons.indexOf(findIcon(iconCur));
    icons.splice(at, 1);
    storeIcons();
    saveIconPicked();
    var n = icons[Math.min(at, icons.length - 1)];
    openIcon(n ? n.id : '');
  });

  initZoom();
  applyFold();
  applyLang();
  // 网页有新版本时提示刷新(陛下 12-17 定): 每 5 分钟、以及切回这个标签页时, 取一次线上 index.html 对比发布号
  var verAsked = '';
  function fmtBuild(b) { return /^\d{14}$/.test(b) ? b.replace(/^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)$/, '$1-$2-$3 $4:$5:$6') : b; }
  function checkNewVer() {
    if (!/^\d{14}$/.test(WEB_BUILD) || !window.fetch || document.hidden) return;
    fetch('index.html?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (html) {
      var m = /app\.js\?v=(\d{14})/.exec(html || ''), nv = m && m[1];
      if (!nv || nv <= WEB_BUILD || nv === verAsked) return;
      verAsked = nv;
      var bar = $('newVer');
      if (!bar) {
        bar = document.createElement('div'); bar.id = 'newVer'; bar.className = 'new-ver'; bar.setAttribute('role', 'status');
        bar.innerHTML = '<span></span><div class="nv-btns"><button type="button" class="tb cur"></button><button type="button" class="tb"></button></div>';
        bar.querySelector('.cur').addEventListener('click', function () { onEdit(); location.reload(); });
        bar.querySelector('.tb:not(.cur)').addEventListener('click', function () { bar.hidden = true; });
        document.body.appendChild(bar);
      }
      bar.querySelector('span').textContent = t('newVer', { b: fmtBuild(nv) });
      bar.querySelector('.cur').textContent = t('newVerGo');
      bar.querySelector('.tb:not(.cur)').textContent = t('newVerLater');
      bar.hidden = false;
    }).catch(function () { /* 断网等: 下次再看 */ });
  }
  setInterval(checkNewVer, 5 * 60 * 1000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) checkNewVer(); });
  open(find(cur) ? cur : (scripts[0] ? scripts[0].id : ''));
  setMode(mode);
  // 自测用
  window.DcnWeb = {
    frames: function () { return frames.slice(); },
    encode: function (title, text, rich) { return encode([{ title: title, text: text, rich: rich }], null); },
    encodeList: encode,
    encodeIcons: encodeIcons,
    compressIcon: compressIcon,
    addIconFiles: addIconFiles,
    icons: function () { return icons.slice(); },
    zoom: function () { return { s: zm.s, x: zm.x, y: zm.y, fit: zm.fit, open: $('zoomDlg').open }; },
    setMode: setMode,
    prompterGeo: function () { return { geo: rh.geo, pos: ppos }; },
    rehearsal: function () { return { offset: rh.offset, max: rh.max, stops: rh.stops, paras: rh.paras, total: rh.total, running: rh.running, elapsed: rh.elapsed }; }
  };
}());
