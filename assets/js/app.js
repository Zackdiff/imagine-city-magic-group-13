/*
 * Imagine City: คืนสุดท้ายก่อนสีจะหายไป — หน้าเว็บ (UI)
 * ---------------------------------------------------------------
 * อ่านเนื้อหาจาก window.IC_DATA (data.js), คำนวณด้วย window.IC_ENGINE (engine.js)
 * และอ่านค่าตั้งจาก window.IC_CONFIG (config.js) — ไฟล์นี้ไม่มีเนื้อเรื่องของตัวเอง
 *
 * โหมดพิเศษทาง URL
 *   ?assets=1        รายการรูปทั้งหมด + สถานะ มีแล้ว/ยังไม่มี (ให้เพื่อนที่ทำรูปเช็ก)
 *   ?slots=1         โชว์กรอบบอกชื่อไฟล์/ขนาด/คำอธิบาย ตรงที่รูปยังไม่มา (ทีมเท่านั้น)
 *   ?debug=1         แผงทดสอบของทีม (คะแนนสด, สุ่มตอบ, ข้ามไปผลลัพธ์)
 *   ?r=DGA           พรีวิวหน้าผลลัพธ์ (ไม่บันทึก ไม่ส่งข้อมูล)
 *   ?r=DGA,AFX       พรีวิวผลลัพธ์ผสม
 *
 * ข้อความบนจอที่ไม่มีใน IC_DATA อยู่ใน UI_EXTRA ด้านล่างทั้งหมด (ป้ายใช้งานสั้น ๆ เท่านั้น — ห้ามแต่งเนื้อเรื่องที่บรีฟไม่มี)
 */
(function () {
  'use strict';

  /* ===================================================================
   * ข้อความ UI ที่เพิ่มเอง (ไม่มีในเอกสาร) — แก้ได้ตามชอบ
   * =================================================================== */
  var UI_EXTRA = {
    sep: ' · ',
    viewResult: 'ดูผลลัพธ์ของเธออีกครั้ง',
    bootError: 'โหลดเนื้อหาไม่สำเร็จ ลองรีเฟรชหน้านี้อีกครั้งนะ',
    selectedCount: 'เลือกแล้ว {n}/{max}',
    provincePlaceholder: 'เลือกจังหวัด',
    nicknamePlaceholder: 'พิมพ์ชื่อเล่น',
    otherPlaceholder: 'พิมพ์เพิ่มเติม (ไม่บังคับ)',
    otherLabel: '{label}: อื่น ๆ',
    characterAlt: 'ภาพตัวละคร {name}',
    newTab: '(เปิดในแท็บใหม่)',
    mixAnd: 'และ',
    signupSoon: 'ลิงก์สมัครสมาชิกยังไม่พร้อมใช้งาน',
    // ข้อความแชร์ = ชื่อผลลัพธ์ + ชื่อเรื่อง เท่านั้น (ไม่แต่งสโลแกนที่บรีฟไม่มี)
    shareText: 'ผลลัพธ์ของฉัน: {name} · {title}',
    shareFailed: 'คัดลอกไม่สำเร็จ ลองคัดลอกลิงก์จากแถบที่อยู่แทนนะ',
    shareFailedNoLink: 'คัดลอกไม่สำเร็จ',
    copiedText: 'คัดลอกข้อความแล้ว (ไม่มีลิงก์)',
    // หน้าปก: บอกว่าความคืบหน้าอยู่ในเครื่องนี้ + ยืนยันสองจังหวะก่อนล้างคำตอบ (สไลด์ 11)
    savedProgress: 'บันทึกความคืบหน้าไว้ในเครื่องนี้แล้ว',
    savedResult: 'บันทึกผลลัพธ์ไว้ในเครื่องนี้แล้ว',
    // เบราว์เซอร์ไม่ยอมให้เก็บข้อมูล (บางแอปหรือโหมดส่วนตัว) → บอกตรง ๆ ว่ารีเฟรชแล้วต้องเริ่มใหม่ (สไลด์ 11)
    noStorage: 'เบราว์เซอร์นี้บันทึกความคืบหน้าไม่ได้ ถ้าปิดหรือรีเฟรชหน้านี้ต้องเริ่มใหม่',
    confirmClear: 'กดอีกครั้งเพื่อล้างคำตอบเดิม',
    cleared: 'ล้างคำตอบเดิมแล้ว', // แจ้งหลังกดยืนยันครั้งที่สอง (ป้ายแจ้งเตือน role="status" โปรแกรมอ่านหน้าจออ่านให้ด้วย)
    // "ข้ามบัตรผ่าน" หลังกรอกไปแล้วบางข้อ = ล้างที่กรอก → ต้องกดสองจังหวะเหมือนกัน (สไลด์ 11)
    confirmSkip: 'กดอีกครั้งเพื่อล้างข้อมูลที่กรอก',
    passportCleared: 'ล้างข้อมูลที่กรอกแล้ว',
    cardSaving: 'กำลังสร้างการ์ด…',
    cardSaved: 'บันทึกการ์ดแล้ว',
    cardFailed: 'สร้างการ์ดไม่สำเร็จ ลองใหม่อีกครั้งนะ',
    cardFile: 'imagine-city-result.png',
    previewBar: 'พรีวิวหน้าผลลัพธ์สำหรับทีม · ไม่บันทึกและไม่ส่งข้อมูล',
    previewExit: 'ออกจากพรีวิว',
    // หน้า ?assets=1
    assetsTitle: 'รูปที่หน้าเว็บต้องใช้',
    assetsIntro: 'วางไฟล์ไว้ในโฟลเดอร์ assets/img/ ให้ชื่อไฟล์ตรงตามรายการนี้ แล้วรีเฟรชหน้านี้ ระบบจะเช็กให้เองว่ามีไฟล์แล้วหรือยัง',
    assetsCount: 'มีแล้ว {ok} จาก {total} ไฟล์',
    assetsTierCount: '{name} {ok}/{total}',
    tierHeading: '{n} · {name}',
    tierNames: { 1: 'ต้องมี', 2: 'ควรมี', 3: 'เสริม' },
    tierNotes: {
      1: 'ต้องมีก่อนเปิดใช้จริง',
      2: 'ถ้ายังไม่มี หน้าเว็บจะใช้ท้องฟ้ากลางคืนเป็นพื้นหลังสำรองให้',
      3: 'มีแล้วจะสวยขึ้น ไม่มีก็ใช้งานได้'
    },
    assetSize: '{w} × {h} px',
    assetUse: 'ใช้ที่',
    statusOk: 'มีแล้ว',
    statusMissing: 'ยังไม่มี',
    statusChecking: 'กำลังเช็ก…',
    assetsBack: 'กลับไปหน้าควิซ',
    slotsLink: 'ดูตำแหน่งรูปบนหน้าจริง',
    overlayGuide: 'จอใหญ่ตัดขอบบน-ล่างนี้ออก',
    // แผงทดสอบ ?debug=1
    debugTitle: 'แผงทดสอบของทีม',
    debugStep: 'ขั้นตอนตอนนี้',
    debugScores: 'คะแนน (ตอบแล้ว {n}/{total})',
    debugDistricts: 'ย่านบทที่ 3',
    debugResult: 'ผลลัพธ์ถ้าจบตอนนี้',
    debugSeed: 'seed / session',
    debugRandom: 'สุ่มตอบถึงบัตรผ่าน',
    debugToResult: 'ไปหน้าผลลัพธ์',
    debugMixed: 'ผสม',
    debugNone: '—'
  };

  var D = window.IC_DATA;
  var E = window.IC_ENGINE;
  var C = window.IC_CONFIG || {};
  var stage = document.getElementById('stage');
  var topbar = document.getElementById('topbar');
  if (!stage) return;
  if (!D || !E) {
    stage.innerHTML = '<p class="noscript">' + UI_EXTRA.bootError + '</p>';
    return;
  }

  /* ===================================================================
   * ค่าคงที่ + ตัวช่วย
   * =================================================================== */
  var SCORED = E.SCORED;
  var TOTAL = SCORED.length;
  var WINDOWS = TOTAL * 3;
  var IMG_DIR = 'assets/img/';
  var STORE_KEY = C.storageKey || 'imagine-city-v1';
  var OUTBOX_KEY = STORE_KEY + ':outbox';
  var SWEEP_MS = 820;      // สีปาดเต็มปุ่มแล้วค้างไว้ราว 300ms ก่อนไปฉากถัดไป
  var INPUT_GUARD_MS = 500; // กันแตะ/คลิกซ้ำที่ไปโดนปุ่มของหน้าจอใหม่ (เท่ากับแอนิเมชันการ์ดลอยขึ้น)
  var REVEAL_MS = 2300;
  // หน้าคั่นบท: ชื่อบทขึ้นก่อน → เรื่องเล่าตามมา → ให้เวลาอ่าน แล้วป้าย "แตะเพื่อไปต่อ" จึงขึ้น
  var CHAPTER_STORY_DELAY_MS = 900;
  var CHAPTER_READ_MIN_MS = 1200;
  var CHAPTER_READ_PER_CHAR_MS = 22;
  var CHAPTER_READ_MAX_MS = 3200;
  var LOAD_ID = Math.random().toString(36).slice(2, 9);
  var mqReduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var root = document.documentElement;

  var params = (function () {
    try { return new URLSearchParams(window.location.search); } catch (e) { return { get: function () { return null; } }; }
  })();
  var DEBUG = params.get('debug') === '1';
  var ASSETS_MODE = params.get('assets') === '1';
  var PREVIEW = ASSETS_MODE ? null : parsePreview(params.get('r'));
  // กรอบบอกชื่อไฟล์เป็นของทีม: เปิดด้วย ?slots=1 (หรือ showImagePlaceholders: true ใน config.js)
  var SHOW_SLOTS = params.get('slots') === '1' || !!C.showImagePlaceholders;

  function reduced() { return !!(mqReduce && mqReduce.matches); }
  /** ไม้ยมก (ๆ) ห้ามขึ้นต้นบรรทัด: เว้นวรรคหน้า ๆ ให้เป็นช่องว่างแบบไม่ตัดบรรทัด */
  function thai(s) { return String(s == null ? '' : s).replace(/ ๆ/g, '\u00A0ๆ'); }
  function escAttr(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  /** ข้อความที่แสดงบนจอ (ค่าใน value/data-value ใช้ escAttr เพื่อให้ตรงกับข้อมูลเดิม) */
  function esc(s) { return escAttr(thai(s)); }
  /**
   * คำที่ตัวตัดบรรทัดภาษาไทยของเบราว์เซอร์ (พจนานุกรม ICU) ชอบตัดกลางคำ เช่น "เป้า|หมาย", "นัก|เดินทาง", "ค|รีเอเตอร์"
   * ข้อความตัวใหญ่ (ชื่อผลลัพธ์ ข้อความท้ายเรื่อง) และการ์ดผลลัพธ์จะไม่ตัดบรรทัดกลางคำเหล่านี้
   * สไลด์ 13: "ทดสอบข้อความไทย ปุ่ม และความยาวของฉาก" — ถ้าเจอคำที่ตัดแปลก ๆ อีก เพิ่มในรายการนี้ได้เลย
   */
  var KEEP_WORDS = ['นักเดินทาง', 'เป้าหมาย', 'อัตลักษณ์', 'จินตนาการ', 'รังสรรค์', 'ครีเอเตอร์', 'ประสบการณ์', 'ภาพยนตร์',
    'เสมือนจริง', 'ทุนการศึกษา', 'กิจกรรม', 'ระหว่าง', 'เส้นทาง', 'สนามเล่น', 'ภาพวาด', 'ออกแบบ', 'ชีวิต', 'ข้อมูล', 'สมาชิก',
    'เล่าเรื่อง', 'เรื่องแปลก', 'สาขา', 'ทั้งสอง', 'สองแบบ', 'ตัวเอง', 'ตัวอักษร', 'รอบตัว', 'แฟนคลับ', 'หนูน้อย', 'กระซิบ', 'ยังไง',
    'ผู้เล่น', 'ทุกคน', 'รวมกัน'];
  var KEEP_RE = new RegExp('(' + KEEP_WORDS.slice().sort(function (a, b) { return b.length - a.length; }).join('|') + ')', 'g');
  /** HTML ที่ escape แล้ว → ห่อคำใน KEEP_WORDS ด้วย span ที่ไม่ตัดบรรทัด */
  function keepWords(html) { return html.replace(KEEP_RE, '<span class="nw">$1</span>'); }
  /** ข้อความตัวใหญ่ (ชื่อผลลัพธ์): escape + ไม่ตัดบรรทัดกลางคำใน KEEP_WORDS */
  function display(s) { return keepWords(esc(s)); }
  /**
   * ข้อความตัวใหญ่สั้น ๆ: ตัดบรรทัดที่ช่องว่างระหว่างวลีก่อน (แบบการจัดหน้าภาษาไทย)
   * แต่ละวลีอยู่ด้วยกันถ้าพอดีบรรทัด ถ้ายาวเกินจึงค่อยตัดในวลี (แต่ไม่ตัดกลางคำใน KEEP_WORDS)
   */
  function phrases(s) {
    return thai(s).replace(/Imagine City/g, 'Imagine\u00A0City').split(/ +/).filter(Boolean).map(function (p) { return '<span class="ph">' + keepWords(escAttr(p)) + '</span>'; }).join(' ');
  }
  function fmt(t, v) {
    return String(t).replace(/\{(\w+)\}/g, function (m, k) { return v && v[k] != null ? v[k] : m; });
  }
  function iso() { return new Date().toISOString(); }
  function uid() {
    try { if (window.crypto && crypto.randomUUID) return crypto.randomUUID(); } catch (e) { /* ignore */ }
    return 'ic-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  }
  function newSeed() {
    try {
      if (window.crypto && crypto.getRandomValues) return crypto.getRandomValues(new Uint32Array(1))[0];
    } catch (e) { /* ignore */ }
    return Math.floor(Math.random() * 4294967296);
  }
  function rgba(hex, a) {
    var h = String(hex).replace('#', '');
    if (h.length === 3) h = h.replace(/(.)/g, '$1$1');
    var n = parseInt(h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  /** สีของสาขา → CSS custom properties (ห้ามใช้ชื่อคลาสแบบ dynamic) */
  function branchVars(code) {
    var b = D.branches[code];
    if (!b) return '';
    return '--c:' + b.color + ';--ci:' + b.colorInk + ';--c-soft:' + rgba(b.color, 0.14) + ';--c-line:' + rgba(b.color, 0.42);
  }
  function chapterById(id) {
    for (var i = 0; i < D.chapters.length; i++) if (D.chapters[i].id === id) return D.chapters[i];
    return null;
  }
  function districtChapterId() {
    for (var i = 0; i < D.chapters.length; i++) if (D.chapters[i].steps.indexOf('@districts') !== -1) return D.chapters[i].id;
    return null;
  }
  function chapterIdOf(step) {
    var kind = E.stepKind(step);
    if (kind === 'chapter') return +step.split(':')[1];
    if (kind === 'scene') return D.scenes[step] ? D.scenes[step].chapter : null;
    if (kind === 'district') return districtChapterId();
    return null;
  }
  function codeOfDistrict(step) { return step.split(':')[1]; }
  function prng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  /* ---------- ไอคอนเส้น (inline SVG) ---------- */
  var ICON = {
    back: '<path d="M15 18l-6-6 6-6"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    download: '<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>',
    share: '<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="M8.2 10.8l7.6-4.1M8.2 13.2l7.6 4.1"/>',
    replay: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9"/><path d="M4.5 4.5V9H9"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    external: '<path d="M14 5h5v5M19 5l-8 8"/><path d="M17 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h4"/>',
    cap: '<path d="M2.5 9.5L12 5l9.5 4.5L12 14z"/><path d="M6.5 11.6v4.2c0 1.4 2.5 2.7 5.5 2.7s5.5-1.3 5.5-2.7v-4.2"/><path d="M21.5 9.5v5"/>',
    lock: '<rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>'
  };
  function icon(name, cls) {
    return '<svg class="icon' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + ICON[name] + '</svg>';
  }
  /* ---------- สัญลักษณ์ของสาขา ----------
   * สไลด์ 13: "แสดงชื่อหรือสัญลักษณ์ร่วมกับสีเสมอ" — ทุกที่ที่สีของสาขามีความหมาย จะมีรูปทรงนี้อยู่ด้วย
   * รูปทรงเรขาคณิตทึบในกรอบ 24×24 — ตั้งแต่ T26 ใช้เป็นตัวสำรองเท่านั้น (ไอคอนจริงอยู่ใน icons.js ดู glyphOf ด้านล่าง)
   * ขนาดถ่วงด้วยสายตา (พื้นที่ใกล้กัน): สี่เหลี่ยม 15 หน่วย วงกลม 17 สามเหลี่ยม/บวก 18 ข้าวหลามตัด 19
   * สาขาไหนใช้รูปไหน: data.js › branches.XXX.symbol (ตัวเลือกก่อนตอบไม่มีสีและไม่มีสัญลักษณ์) */
  var GLYPH = {
    circle: 'M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 1 0 0-17Z',
    square: 'M4.5 4.5h15v15h-15Z',
    triangle: 'M12 3L21 19H3Z',
    diamond: 'M12 2.5L21.5 12L12 21.5L2.5 12Z',
    plus: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z'
  };
  /* T26 (ทีม 2026-11-21): สัญลักษณ์ของสาขาเป็นไอคอนที่ทีมออกแบบ (assets/js/icons.js จาก assets/icons/*.png)
   * DGA คทา · DGD แผนที่สมบัติ · IGD จอยกับดาบ · AFX เปลวไฟ · DEN หมวกแม่มด — ถ้าโหลด icons.js ไม่ได้ ใช้รูปทรงเรขาคณิตด้านบน
   * weight: 'bold' (ค่าเริ่มต้น เส้นหนา สำหรับไอคอนเล็ก) | 'fine' (เส้นละเอียด สำหรับไอคอนใหญ่) · ต้องวาดแบบ fill-rule evenodd */
  function glyphOf(code, weight) {
    var b = code && D.branches[code];
    if (!b) return null;
    var I = window.IC_ICONS && window.IC_ICONS[weight || 'bold'];
    return (I && I[code]) || GLYPH[b.symbol] || null;
  }
  /** ไอคอนสัญลักษณ์ของสาขา (สีของสาขา / cls 'glyph--ink' = สีเข้มสำหรับวางบนพื้นสีของสาขา) */
  function glyphSVG(code, cls) {
    var d = glyphOf(code);
    if (!d) return '';
    var b = D.branches[code];
    return '<svg class="glyph' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false"' +
      ' data-symbol="' + b.symbol + '" style="--c:' + b.color + ';--ci:' + b.colorInk + '"><path fill-rule="evenodd" d="' + d + '"/></svg>';
  }
  var DROP_PATH = 'M6 1.2C6 1.2 1.5 6.8 1.5 10.4a4.5 4.5 0 0 0 9 0C10.5 6.8 6 1.2 6 1.2Z';
  // สัญลักษณ์ในหยดสี: กรอบ 24 หน่วย × 0.36 = 8.6 หน่วย (หยดกว้าง 12) วางกลางกระเปาะที่ (6, 10.4)
  // ทุกมุมของทุกรูปทรงอยู่ในหยด (ค่าเดียวกับตราใหญ่บนหน้าผลและการ์ด PNG)
  // ดีไซน์ (ผู้ใช้ขอ 2026-11-20): สัญลักษณ์เป็นคริสตัลสีอ่อนขอบเข้ม + ประกายแสงที่ขอบซ้ายของหยด ไม่ใช่รูสีเข้มกลางหยด
  var DROP_SHINE = 'M3.7 6.5C3 7.6 2.7 8.7 2.75 9.9';
  var DROP_GLYPH = { x: 1.68, y: 6.08, s: 0.36 };
  var DROP_GLYPH_T = 'translate(' + DROP_GLYPH.x + ' ' + DROP_GLYPH.y + ') scale(' + DROP_GLYPH.s + ')';
  function dropSVG(code, cls, extraStyle) {
    var b = code && D.branches[code];
    var g = b ? glyphOf(code) : null;
    var style = (b ? '--c:' + b.color + ';--ci:' + b.colorInk + ';' : '') + (extraStyle || '');
    return '<svg class="drop' + (b ? ' is-filled' : '') + (cls ? ' ' + cls : '') + '" viewBox="0 0 12 16" aria-hidden="true" focusable="false"' +
      (b ? ' data-symbol="' + b.symbol + '"' : '') +
      (style ? ' style="' + style + '"' : '') + '><path d="' + DROP_PATH + '"/>' +
      (b ? '<path class="drop-shine" d="' + DROP_SHINE + '"/>' : '') +
      (g ? '<path class="drop-glyph" fill-rule="evenodd" transform="' + DROP_GLYPH_T + '" d="' + g + '"/>' : '') + '</svg>';
  }

  /* ===================================================================
   * เก็บความคืบหน้าในเครื่อง (localStorage)
   * =================================================================== */
  var storageOK = (function () {
    try { var k = '__ic_t'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return true; } catch (e) { return false; }
  })();
  function readJSON(k) {
    if (!storageOK) return null;
    try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; }
  }
  function writeJSON(k, v) {
    if (!storageOK) return;
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* เต็ม/ถูกบล็อก — เล่นต่อได้ */ }
  }

  var S = null; // สถานะการเล่นรอบปัจจุบัน
  function freshState() {
    return { seed: newSeed(), sessionId: uid(), startedAt: iso(), answers: {}, history: ['intro'], passport: {}, finishedAt: null, submitted: false };
  }
  function sanitize(s) {
    if (!s || typeof s !== 'object') return null;
    if (!Array.isArray(s.history) || !s.history.length || !s.answers || typeof s.answers !== 'object') return null;
    var f;
    try { f = E.flow(s.answers); } catch (e) { return null; }
    var hist = s.history;
    // เล่นจบแล้ว (ประวัติจบที่ผลลัพธ์) และทุกฉาก/ย่านในลำดับปัจจุบันมีคำตอบครบ → ยังถือว่าจบ
    // กันกรณีทีมสลับ rules.passportPosition หลังมีคนเล่นจบ: ตำแหน่งบัตรผ่านไม่กระทบคะแนน
    // ผลลัพธ์จึงยังเป็นตอนจบเดิม ไม่ถูกตัดกลับไปเล่น 5.1/5.2 ใหม่แล้วได้ผลที่ไม่ตรงกับแถวในชีต
    if (hist[hist.length - 1] === 'result' && f.every(function (st) {
      var k = E.stepKind(st);
      return (k !== 'scene' && k !== 'district') || s.answers[st] != null;
    })) hist = f.slice();
    // ประวัติต้องเป็นช่วงต้นของเส้นทางตามลำดับ และทุกฉาก/ย่านที่ผ่านมาแล้วต้องมีคำตอบ
    // ถ้าไม่ตรง ตัดประวัติให้เหลือถึงขั้นสุดท้ายที่ยังสอดคล้องกัน
    var keep = 0;
    for (var i = 0; i < hist.length; i++) {
      var st = hist[i];
      if (st !== f[i]) break;
      keep = i + 1;
      var kind = E.stepKind(st);
      if ((kind === 'scene' || kind === 'district') && s.answers[st] == null) break; // ขั้นที่ยังไม่ได้ตอบต้องเป็นขั้นบนสุด
    }
    if (!keep) return null;
    var history = hist.slice(0, keep);
    var answers = {};
    Object.keys(s.answers).forEach(function (k) { if (history.indexOf(k) !== -1) answers[k] = s.answers[k]; });
    var finished = history[history.length - 1] === 'result';
    return {
      seed: s.seed != null ? s.seed : newSeed(),
      sessionId: s.sessionId || uid(),
      startedAt: s.startedAt || iso(),
      answers: answers,
      history: history,
      passport: s.passport && typeof s.passport === 'object' ? s.passport : {},
      finishedAt: finished ? (s.finishedAt || iso()) : null,
      submitted: !!s.submitted
    };
  }
  function save() {
    if (PREVIEW || ASSETS_MODE || !S) return;
    writeJSON(STORE_KEY, {
      seed: S.seed, sessionId: S.sessionId, startedAt: S.startedAt, answers: S.answers,
      history: S.history, passport: S.passport, finishedAt: S.finishedAt, submitted: S.submitted
    });
  }
  function topStep() { return S.history[S.history.length - 1]; }
  function runInProgress() { return S.history.length > 1 || Object.keys(S.answers).length > 0; }
  function nickname() { return String((S.passport && S.passport.nickname) || '').trim().slice(0, 30); }

  /* ===================================================================
   * รูปภาพ: <img> + พื้นหลังสำรอง/กรอบบอกชื่อไฟล์เมื่อรูปยังไม่มา
   * =================================================================== */
  var assetStatus = {}; // key → 'ok' | 'missing' | 'pending'
  function assetUrl(key) { var a = D.assets[key]; return a ? IMG_DIR + a.file : ''; }

  /** ตำแหน่งแสงขอบฟ้าของพื้นหลังสำรอง (สีมาจากคำตอบล่าสุดของผู้เล่น ผ่าน --last-c) */
  function tintFor(key) {
    var h = 0;
    for (var i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
    return '--fx:' + (24 + (h % 52)) + '%';
  }
  function slotHTML(key) {
    var a = D.assets[key];
    if (!a) return '';
    return '<div class="slot" data-testid="img-slot"><div class="slot-info">' +
      '<span class="slot-file">' + esc(IMG_DIR + a.file) + '</span>' +
      '<span class="slot-size">' + esc(fmt(UI_EXTRA.assetSize, { w: a.w, h: a.h })) + '</span>' +
      '<span class="slot-brief">' + esc(a.brief) + '</span></div></div>';
  }
  function emblemSVG(code) {
    var g = glyphOf(code);
    return '<svg viewBox="0 0 200 240" aria-hidden="true" focusable="false">' +
      '<circle cx="100" cy="132" r="94" style="fill:none;stroke:var(--c);stroke-opacity:.16;stroke-width:1.5"/>' +
      '<circle cx="100" cy="132" r="72" style="fill:none;stroke:var(--c);stroke-opacity:.32;stroke-width:1.5;stroke-dasharray:2 8;stroke-linecap:round"/>' +
      '<path transform="translate(61 70) scale(6.5)" d="' + DROP_PATH + '" style="fill:var(--c)"/>' +
      (g ? '<path fill-rule="evenodd" transform="translate(61 70) scale(6.5) ' + DROP_GLYPH_T + '" d="' + g + '" style="fill:var(--ci)"/>'
         : '<ellipse cx="86" cy="150" rx="7" ry="11" style="fill:#fff;opacity:.28"/>') +
      '</svg>';
  }
  /** รูปฉาก → บทของภาพประจำบท (scene-1-x → 1 · scene-2-x → 2 · ย่าน/ด่าน → 3 · scene-4-x → 4 · scene-5-x/บัตรผ่าน → 5 · ภาพปก → 1) */
  function chapterArtOf(key) {
    var k = String(key);
    var m = k.match(/^scene-(\d)-/);
    if (m) return +m[1];
    if (/^district-|^scene-gate/.test(k)) return 3;
    if (/passport/.test(k)) return 5;
    return 1;
  }
  function fallbackHTML(key, variant, tone, silent) {
    var slot = SHOW_SLOTS && !silent ? slotHTML(key) : '';
    if (variant === 'logo' || variant === 'logo-sm') return slot;
    if (variant === 'character') {
      // T25: ภาพบุคลิกของผลลัพธ์ (art.js) แทนตราหยดสี — ถ้าโหลด art.js ไม่ได้ ใช้ตราหยดสีเหมือนเดิม
      var code = String(key).replace(/^result-/, '');
      if (window.IC_ART && D.branches[code]) return '<div class="mf mf--persona">' + window.IC_ART.toSVG(window.IC_ART.persona(code, D.branches[code].color), 'pa-' + code) + '</div>' + slot;
      return '<div class="mf mf--char">' + emblemSVG(code) + '</div>' + slot;
    }
    var cls = 'mf' + (tone === 'color' ? ' mf--color' : tone === 'gray' ? ' mf--gray' : '');
    // ฉากที่รูปยังไม่มา: ภาพประจำบท (theme.css --theme-ch1 … --theme-ch5) — T25 ฟีดแบ็กอาจารย์ "เพิ่มภาพฉากเฉพาะแต่ละบท"
    if (variant === 'scene') return '<div class="mf mf--art is-ch' + chapterArtOf(key) + '"></div>' + slot;
    return '<div class="' + cls + '" style="' + tintFor(key) + '"></div>' + slot;
  }
  /**
   * กล่องรูป — key = รูปหลัก, o.alts = รูปที่ลองต่อถ้าตัวแรกไม่มี (ตัวสุดท้ายคือรูปที่ใช้บอกในกรอบ)
   * o.variant: scene | backdrop | character | logo | logo-sm
   * o.tone: gray | color | (ว่าง = ตาม --drain)
   */
  function mediaHTML(key, o) {
    o = o || {};
    if (!D.assets[key]) return '';
    var chain = [key].concat(o.alts || []);
    var last = chain[chain.length - 1];
    var variant = o.variant || 'scene';
    var cls = 'media media--' + variant + (o.tone === 'gray' ? ' media--gray' : o.tone === 'color' ? ' media--color' : '') + (o.cls ? ' ' + o.cls : '');
    var attrs = ' data-asset="' + esc(chain.join(',')) + '" data-variant="' + variant + '" data-tone="' + (o.tone || '') + '"' + (o.silent ? ' data-silent="1"' : '');
    var first = null;
    for (var i = 0; i < chain.length; i++) { if (assetStatus[chain[i]] !== 'missing') { first = chain[i]; break; } }
    if (!first) {
      var fb = fallbackHTML(last, variant, o.tone, o.silent);
      return '<div class="' + cls + ' is-fallback' + (fb ? '' : ' is-empty') + '"' + attrs + '>' + fb + '</div>';
    }
    var a = D.assets[first];
    return '<div class="' + cls + '"' + attrs + '><img src="' + esc(assetUrl(first)) + '" data-key="' + esc(first) + '"' +
      ' width="' + a.w + '" height="' + a.h + '" alt="' + esc(o.alt || '') + '"' +
      ' loading="' + (o.eager ? 'eager' : 'lazy') + '" decoding="async"' + (o.eager ? ' fetchpriority="high"' : '') + '></div>';
  }

  function onImgError(img) {
    var key = img.getAttribute('data-key');
    if (key) assetStatus[key] = 'missing';
    var check = img.getAttribute('data-check');
    if (check) { assetStatus[check] = 'missing'; assetCardStatus(img, 'missing'); return; }
    var box = img.closest('.media');
    if (!box) return;
    var chain = (box.getAttribute('data-asset') || '').split(',');
    var idx = chain.indexOf(key);
    for (var i = idx + 1; i < chain.length; i++) {
      if (assetStatus[chain[i]] !== 'missing') {
        img.setAttribute('data-key', chain[i]);
        img.src = assetUrl(chain[i]);
        return;
      }
    }
    var fb = fallbackHTML(chain[chain.length - 1], box.getAttribute('data-variant'), box.getAttribute('data-tone'), box.getAttribute('data-silent') === '1');
    img.remove();
    box.classList.add('is-fallback');
    if (fb) box.insertAdjacentHTML('beforeend', fb); else box.classList.add('is-empty');
    updateSkyline();
  }
  function onImgLoad(img) {
    var key = img.getAttribute('data-key') || img.getAttribute('data-check');
    if (key) assetStatus[key] = 'ok';
    if (img.getAttribute('data-check')) assetCardStatus(img, 'ok');
  }
  document.addEventListener('error', function (e) {
    var t = e.target;
    if (t && t.tagName === 'IMG' && (t.hasAttribute('data-key') || t.hasAttribute('data-check'))) onImgError(t);
  }, true);
  document.addEventListener('load', function (e) {
    var t = e.target;
    if (t && t.tagName === 'IMG' && (t.hasAttribute('data-key') || t.hasAttribute('data-check'))) onImgLoad(t);
  }, true);

  /** โหลดรูปล่วงหน้า (ใช้กับการ์ดและฉากถัดไป) — คืน Image หรือ null */
  function loadImg(key) {
    return new Promise(function (resolve) {
      if (!D.assets[key] || assetStatus[key] === 'missing') { resolve(null); return; }
      var im = new Image();
      im.decoding = 'async';
      if (assetStatus[key] !== 'ok') assetStatus[key] = 'pending';
      im.onload = function () { assetStatus[key] = 'ok'; resolve(im); };
      im.onerror = function () { assetStatus[key] = 'missing'; resolve(null); };
      im.src = assetUrl(key);
    });
  }
  function imageKeyOf(step) {
    if (!step) return null;
    var kind = E.stepKind(step);
    if (kind === 'intro') return 'city-cover';
    if (kind === 'chapter') { var ch = chapterById(+step.split(':')[1]); return ch && ch.image; }
    if (kind === 'scene') return D.scenes[step] && D.scenes[step].image;
    if (kind === 'district') return D.districts[codeOfDistrict(step)].image;
    if (kind === 'passport') return D.passport.image;
    return null;
  }
  function preloadNext(step) {
    if (!step || step === 'result') return;
    var k = imageKeyOf(nextOf(step));
    if (k && !assetStatus[k]) loadImg(k);
  }

  /* ===================================================================
   * เส้นขอบฟ้าเมือง: 33 หน้าต่าง ตอบ 1 ข้อ = ไฟติด 3 บานเป็นสีของทางที่เลือก
   * =================================================================== */
  var sky = { el: document.getElementById('skyline'), key: '' };

  // ขนาดตึก/หน้าต่าง (หน่วยใน viewBox) — TALL = จอใหญ่/แถบสูง/การ์ด, SHORT = แถบเตี้ยบนมือถือ (หน้าต่างใหญ่ขึ้น ตึกเตี้ยลง)
  var CITY_TALL = { hMin: 72, hVar: 84, ww: 8, wh: 11, sx: 15, sy: 19, top: 18, bottom: 12, pad: 12, stH: 60, minW: 420 };
  var CITY_SHORT = { hMin: 46, hVar: 66, ww: 10, wh: 13, sx: 16, sy: 18, top: 12, bottom: 8, pad: 12, stH: 44, minW: 500 };

  /* เมืองเวทมนตร์ (ผู้ใช้เลือก 2026-11-21, วาดใหม่ทั้งหมด): ภาพเงาซ้อน 3 ชั้น ไม่มีเส้นขอบ
   *   ไกล  = ยอดหอคอยจาง ๆ กลืนกับฟ้า
   *   กลาง = หอคอยยอดแหลมเรียว ปราการมีป้อม โดมหัวหอม หอหลังคาชัน หอยอดคริสตัล (มีหน้าต่าง 33 บาน) ไล่สีสว่างด้านบน → เข้มด้านล่าง
   *   คริสตัลยักษ์เรืองแสงพุ่งขึ้นจากกลางเมือง (รับสีคำตอบล่าสุดจาง ๆ) + เวทีใหญ่กลางเมืองเป็นโดมมีโคมยอดแหลม
   * หน้าต่างบานที่ i ใช้สีของคำตอบตาม windowColors() เหมือนเดิม */
  function cityLayout(W, count, H, P) {
    H = H || 200;
    P = P || CITY_TALL;
    var rnd = prng(20261121);
    var bl = [];
    var stW = Math.min(200, Math.round(W * 0.16));
    var stX = Math.round(W / 2 - stW / 2);
    function fill(from, to) {
      var cx = from;
      while (cx < to) {
        var r = rnd(), kind, w;
        if (r < 0.3) { kind = 'needle'; w = 15 + rnd() * 8; }
        else if (r < 0.5) { kind = 'dome'; w = 26 + rnd() * 12; }
        else if (r < 0.68) { kind = 'keep'; w = 38 + rnd() * 16; }
        else if (r < 0.86) { kind = 'hall'; w = 28 + rnd() * 14; }
        else { kind = 'crown'; w = 20 + rnd() * 10; }
        w = Math.round(w);
        if (cx + w > to) { w = to - cx; if (w < 15) break; if (w < 26) kind = 'needle'; }
        var h = Math.round(P.hMin * (kind === 'needle' ? 0.9 : kind === 'keep' ? 0.8 : 1) + rnd() * P.hVar * (kind === 'keep' ? 0.55 : 0.8));
        bl.push({ x: cx, w: w, h: Math.min(h, H - 30), kind: kind, lean: rnd() < 0.5 ? -1 : 1 });
        cx += w + Math.round(rnd() * 3);
      }
    }
    fill(-4, stX - 3);
    fill(stX + stW + 3, W + 4);
    // หน้าต่าง: ตึกแคบ 1 แถวตั้ง ตึกกว้าง 2 แถวตั้ง อยู่ใต้หลังคาเสมอ
    var cand = [];
    bl.forEach(function (b) {
      if (b.w < P.ww + 6) return;
      var cols = b.w >= 34 ? [0.3, 0.7] : [0.5];
      var rows = Math.floor((b.h - P.top - P.bottom) / P.sy);
      for (var rr = 0; rr < rows; rr++) {
        cols.forEach(function (f) {
          var wx = b.x + b.w * f - P.ww / 2;
          if (wx < 16 || wx > W - 24) return;
          cand.push({ x: Math.round(wx), y: Math.round(H - b.h + P.top + rr * P.sy), w: P.ww, h: P.wh });
        });
      }
    });
    cand.sort(function (a, b) { return a.x - b.x || a.y - b.y; });
    var wins = [];
    if (cand.length <= count) wins = cand;
    else {
      var stepW = cand.length / count;
      for (var i = 0; i < count; i++) wins.push(cand[Math.min(cand.length - 1, Math.floor(i * stepW + rnd() * stepW))]);
    }
    // ชั้นไกล
    var rf = prng(4242);
    var far = [];
    for (var fx = -10 + rf() * 20; fx < W + 10; fx += 22 + rf() * 46) {
      far.push({ x: fx, w: 9 + rf() * 13, h: H * (0.42 + rf() * 0.28), kind: rf() < 0.7 ? 'needle' : 'dome' });
    }
    // คริสตัลยักษ์ (หลบกลางเมืองที่เป็นเวที)
    var nCl = Math.max(2, Math.min(4, Math.round(W / 650)));
    var cl = [];
    for (var c = 0; c < nCl; c++) {
      var seg = W / nCl;
      var cxp = seg * c + seg * (0.3 + rf() * 0.4);
      if (Math.abs(cxp - W / 2) < stW * 0.9) cxp += (cxp < W / 2 ? -1 : 1) * stW;
      var shards = [];
      var n = 3 + Math.floor(rf() * 2);
      for (var q = 0; q < n; q++) {
        var main = q === 1;
        shards.push({ dx: (q - 1) * (8 + rf() * 5), w: main ? 15 + rf() * 6 : 8 + rf() * 6, h: H * (main ? 0.78 + rf() * 0.12 : 0.45 + rf() * 0.22), tilt: (q - 1) * (3 + rf() * 4) });
      }
      cl.push({ x: cxp, shards: shards });
    }
    return { W: W, H: H, buildings: bl, stage: { x: stX, w: stW, h: P.stH }, windows: wins, far: far, crystals: cl };
  }
  /** วางเมืองให้มีหน้าต่างครบ 33 บานเสมอ (ถ้ากว้างไม่พอ ขยายทั้งกว้างและสูงตามสัดส่วนเดิม) */
  function fitLayout(W, H, P) {
    var L = cityLayout(W, WINDOWS, H, P);
    for (var t = 0; t < 6 && L.windows.length < WINDOWS; t++) {
      W = Math.round(W * 1.15); H = Math.round(H * 1.15);
      L = cityLayout(W, WINDOWS, H, P);
    }
    return L;
  }
  function f1(n) { return Math.round(n * 10) / 10; }
  function cone(x0, x1, base, tip) { return 'M' + f1(x0) + ' ' + f1(base) + 'L' + f1((x0 + x1) / 2) + ' ' + f1(tip) + 'L' + f1(x1) + ' ' + f1(base) + 'Z'; }
  function box(x, y, w, h) { return 'M' + f1(x) + ' ' + f1(y + h) + 'V' + f1(y) + 'H' + f1(x + w) + 'V' + f1(y + h) + 'Z'; }
  function onion(xa, xb, base, dh) {
    var cx = (xa + xb) / 2, w = xb - xa;
    return 'M' + f1(xa) + ' ' + f1(base) + 'C' + f1(xa - w * 0.06) + ' ' + f1(base - dh * 0.5) + ' ' + f1(cx - w * 0.12) + ' ' + f1(base - dh * 0.72) + ' ' + f1(cx) + ' ' + f1(base - dh) +
      'C' + f1(cx + w * 0.12) + ' ' + f1(base - dh * 0.72) + ' ' + f1(xb + w * 0.06) + ' ' + f1(base - dh * 0.5) + ' ' + f1(xb) + ' ' + f1(base) + 'Z';
  }
  /* เส้นทาง SVG ของเมือง — ใช้ทั้งบนหน้าเว็บ (citySVG) และการ์ดผลลัพธ์ (drawCardSkyline) ให้หน้าตาเหมือนกัน */
  function cityShapes(L) {
    var H = L.H;
    var S = { far: [], glow: [], cry: [], cryFacet: [], mid: [], crown: [], crownFacet: [], orbs: [], door: '', win: [] };
    function room(top, want, pad) { return Math.max(0, Math.min(want, top - (pad || 6))); }
    L.far.forEach(function (o) {
      var top = H - o.h;
      S.far.push(box(o.x, top, o.w, o.h + 2));
      if (o.kind === 'needle') { var rh = room(top, o.w * 2.6); if (rh > 4) S.far.push(cone(o.x - 1, o.x + o.w + 1, top, top - rh)); }
      else { var dh = room(top, o.w * 0.9); if (dh > 3) S.far.push(onion(o.x - 1, o.x + o.w + 1, top, dh)); }
    });
    L.crystals.forEach(function (c) {
      var big = c.shards[1] || c.shards[0];
      S.glow.push({ cx: f1(c.x), cy: f1(H - big.h * 0.55), rx: f1(big.w * 3.2), ry: f1(big.h * 0.6) });
      c.shards.forEach(function (s) {
        var x0 = c.x + s.dx - s.w / 2, x1 = x0 + s.w, top = Math.max(4, H - s.h), ax = (x0 + x1) / 2 + s.tilt;
        S.cry.push({ d: 'M' + f1(x0) + ' ' + H + 'L' + f1(x0 + s.tilt * 0.6) + ' ' + f1(top + s.w * 1.1) + 'L' + f1(ax) + ' ' + f1(top) + 'L' + f1(x1 + s.tilt * 0.6) + ' ' + f1(top + s.w * 0.9) + 'L' + f1(x1) + ' ' + H + 'Z', top: top });
        S.cryFacet.push('M' + f1(ax) + ' ' + f1(top) + 'L' + f1((x0 + x1) / 2 + s.tilt * 0.2) + ' ' + f1(H));
      });
    });
    L.buildings.forEach(function (o) {
      var x = o.x, w = o.w, top = H - o.h, cx = x + w / 2, rh;
      S.mid.push(box(x, top, w, o.h + 2));
      if (o.kind === 'needle') {
        S.mid.push(box(x - 2, top - 3, w + 4, 3));
        rh = room(top - 3, w * 2.7, 10);
        if (rh > 6) { S.mid.push(cone(x - 1.5, x + w + 1.5, top - 3, top - 3 - rh)); S.mid.push(box(cx - 0.5, top - 3 - rh - 7, 1, 8)); S.orbs.push({ x: f1(cx), y: f1(top - 3 - rh - 8), r: 1.5 }); }
      } else if (o.kind === 'dome') {
        S.mid.push(box(x + w * 0.16, top - 6, w * 0.68, 6));
        var dh = room(top - 6, w * 0.95, 12);
        if (dh > 6) { S.mid.push(onion(x + w * 0.08, x + w * 0.92, top - 6, dh)); S.mid.push(cone(cx - 1, cx + 1, top - 6 - dh + 1, top - 6 - dh - 9)); }
      } else if (o.kind === 'keep') {
        var m = 4, d = 'M' + f1(x) + ' ' + f1(top + 1);
        for (var px = x, i = 0; px < x + w - 0.5; px += m, i++) { var nx = Math.min(px + m, x + w); d += i % 2 === 0 ? 'V' + f1(top - 5) + 'H' + f1(nx) + 'V' + f1(top) : 'H' + f1(nx); }
        S.mid.push(d + 'V' + f1(top + 1) + 'Z');
        var tw = Math.max(8, w * 0.22), th = Math.min(18, room(top, 18, 20)), crh;
        [x - 2, x + w - tw + 2].forEach(function (tx) {
          S.mid.push(box(tx, top - th, tw, th + 2));
          crh = room(top - th, tw * 2.1, 6);
          if (crh > 4) S.mid.push(cone(tx - 1.5, tx + tw + 1.5, top - th, top - th - crh));
        });
      } else if (o.kind === 'hall') {
        rh = room(top, w * 0.95, 14);
        if (rh > 6) { S.mid.push(cone(x - 1, x + w + 1, top, top - rh)); S.mid.push(box(cx - 0.5, top - rh - 8, 1, 9)); S.orbs.push({ x: f1(cx), y: f1(top - rh - 9), r: 1.4 }); }
      } else {
        rh = room(top, w * 1.7, 6);
        if (rh > 8) {
          var ax = cx + o.lean * w * 0.12;
          S.crown.push('M' + f1(x) + ' ' + f1(top + 1) + 'L' + f1(x + w * 0.16) + ' ' + f1(top - rh * 0.55) + 'L' + f1(ax) + ' ' + f1(top - rh) + 'L' + f1(x + w * 0.84) + ' ' + f1(top - rh * 0.5) + 'L' + f1(x + w) + ' ' + f1(top + 1) + 'Z');
          S.crownFacet.push('M' + f1(ax) + ' ' + f1(top - rh) + 'L' + f1(cx - o.lean * w * 0.06) + ' ' + f1(top));
        }
      }
    });
    // เวทีใหญ่: กลองฐานมีซุ้มโค้งเรืองแสงอุ่นรอบวง + โดม + โคมยอดแหลมสูง (เวทีใหญ่ในเทศกาลของบทที่ 5)
    var s = { x: L.stage.x, w: L.stage.w, h: Math.min(L.stage.h * 1.45, H * 0.5) }, mid = s.x + s.w / 2, drumTop = H - s.h * 0.7, apex = drumTop - s.h * 0.48;
    S.mid.push(box(s.x, drumTop, s.w, s.h * 0.7 + 2));
    S.mid.push(box(s.x - 3, drumTop - 3, s.w + 6, 4));
    S.mid.push('M' + f1(s.x + s.w * 0.07) + ' ' + f1(drumTop - 2) + 'C' + f1(s.x + s.w * 0.1) + ' ' + f1(apex + s.h * 0.1) + ' ' + f1(mid - s.w * 0.24) + ' ' + f1(apex) + ' ' + f1(mid) + ' ' + f1(apex) +
      'C' + f1(mid + s.w * 0.24) + ' ' + f1(apex) + ' ' + f1(s.x + s.w * 0.9) + ' ' + f1(apex + s.h * 0.1) + ' ' + f1(s.x + s.w * 0.93) + ' ' + f1(drumTop - 2) + 'Z');
    var lh = Math.min(12, s.h * 0.2), spire = Math.max(6, apex - lh - s.h * 0.75);
    S.mid.push(box(mid - 4, apex - lh, 8, lh + 1));
    S.mid.push(cone(mid - 6, mid + 6, apex - lh, spire));
    S.orbs.push({ x: f1(mid), y: f1(spire - 3), r: 2.2 });
    var nA = 7, aw = s.w / (nA * 2.3), gap = (s.w - nA * aw) / (nA + 1), ah = s.h * 0.24, aTop = H - s.h * 0.6;
    var door = '';
    for (var k = 0; k < nA; k++) {
      var axl = s.x + gap + k * (aw + gap);
      door += 'M' + f1(axl) + ' ' + f1(aTop + ah) + 'V' + f1(aTop + aw / 2) + 'A' + f1(aw / 2) + ' ' + f1(aw / 2) + ' 0 0 1 ' + f1(axl + aw) + ' ' + f1(aTop + aw / 2) + 'V' + f1(aTop + ah) + 'Z';
    }
    S.door = door;
    L.windows.forEach(function (o) {
      var r = o.w / 2;
      S.win.push('M' + o.x + ' ' + (o.y + o.h) + 'V' + (o.y + r) + 'A' + r + ' ' + r + ' 0 0 1 ' + (o.x + o.w) + ' ' + (o.y + r) + 'V' + (o.y + o.h) + 'Z');
    });
    return S;
  }
  function citySVG(L, glowId) {
    var S = cityShapes(L);
    var H = L.H;
    var P = function (cls, d, extra) { return '<path class="' + cls + '" d="' + d + '"' + (extra || '') + '/>'; };
    var defs = '<filter id="' + glowId + '" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3.5"/></filter>' +
      '<linearGradient id="' + glowId + '-m" gradientUnits="userSpaceOnUse" x1="0" y1="' + f1(H * 0.12) + '" x2="0" y2="' + H + '"><stop offset="0" class="sk-m0"/><stop offset="0.55" class="sk-m1"/><stop offset="1" class="sk-m2"/></linearGradient>' +
      '<linearGradient id="' + glowId + '-c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="sk-c0"/><stop offset="0.5" class="sk-c1"/><stop offset="1" class="sk-c2"/></linearGradient>' +
      '<radialGradient id="' + glowId + '-g"><stop offset="0" class="sk-g0"/><stop offset="1" class="sk-g1"/></radialGradient>';
    var far = S.far.map(function (d) { return P('sk-far', d); }).join('');
    var glow = S.glow.map(function (g) { return '<ellipse class="sk-cglow" cx="' + g.cx + '" cy="' + g.cy + '" rx="' + g.rx + '" ry="' + g.ry + '" fill="url(#' + glowId + '-g)"/>'; }).join('');
    var cry = S.cry.map(function (c) { return P('sk-cry', c.d, ' fill="url(#' + glowId + '-c)"'); }).join('') + S.cryFacet.map(function (d) { return P('sk-facet', d); }).join('');
    var mid = S.mid.map(function (d) { return P('sk-mid', d, ' fill="url(#' + glowId + '-m)"'); }).join('') +
      S.crown.map(function (d) { return P('sk-cry', d, ' fill="url(#' + glowId + '-c)"'); }).join('') + S.crownFacet.map(function (d) { return P('sk-facet', d); }).join('') +
      P('sk-door', S.door) + S.orbs.map(function (o) { return '<circle class="sk-orb" cx="' + o.x + '" cy="' + o.y + '" r="' + o.r + '"/>'; }).join('');
    var g = '', w = '';
    L.windows.forEach(function (o, i) {
      g += '<rect class="sk-g" data-i="' + i + '" x="' + (o.x - 5) + '" y="' + (o.y - 5) + '" width="' + (o.w + 10) + '" height="' + (o.h + 10) + '" rx="4" filter="url(#' + glowId + ')"/>';
      w += '<path class="sk-w" data-i="' + i + '" d="' + S.win[i] + '"/>';
    });
    return '<svg viewBox="0 0 ' + L.W + ' ' + H + '" preserveAspectRatio="xMidYMax slice" focusable="false" aria-hidden="true"><defs>' + defs + '</defs>' +
      '<g>' + far + '</g><g>' + glow + cry + '</g><g>' + mid + '</g><g>' + g + '</g><g>' + w + '</g></svg>';
  }
  /** เมืองมุมใกล้สำหรับรูปฉากที่ยังไม่มา — หน้าต่างบานที่ i ใช้สีเดียวกับเส้นขอบฟ้าด้านล่าง */
  var closeCity = null;
  function cityCloseHTML() {
    if (!closeCity) closeCity = citySVG(fitLayout(520, 260, CITY_TALL), 'skglow-close');
    return '<div class="mf-city">' + closeCity + '</div>';
  }

  function buildSkyline(force) {
    if (!sky.el) return;
    var r = sky.el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    // แถบเตี้ยบนมือถือใช้ตึกเตี้ย/หน้าต่างใหญ่ ไม่งั้นหน้าต่างจะเหลือแค่ 3–4px
    var P = r.height < 120 && r.width < 640 ? CITY_SHORT : CITY_TALL;
    var H = P === CITY_SHORT ? 130 : 200;
    var W = Math.round(H * r.width / r.height);
    if (W < P.minW) { H = Math.round(P.minW * r.height / r.width); W = P.minW; }
    // แถบสูง (หน้าปก/หน้าคั่นบทบนมือถือ): ตึกสูงขึ้นตามไปด้วย ไม่ให้เหลือท้องฟ้าว่างครึ่งแถบ
    if (P === CITY_TALL && H > 200) {
      var k = Math.min(H / 200, 1.6);
      P = { hMin: Math.round(72 * k), hVar: Math.round(84 * k), ww: 8, wh: 11, sx: 15, sy: 19, top: 18, bottom: 12, pad: 12, stH: Math.round(60 * k), minW: 420 };
    }
    var key = W + 'x' + H + ':' + P.hMin;
    if (!force && key === sky.key) return;
    sky.key = key;
    sky.el.innerHTML = citySVG(fitLayout(W, H, P), 'skglow');
    updateSkyline();
  }
  /** ไฟหน้าต่างตามคำตอบ: ฉากที่ i (0–10) จุดไฟหน้าต่าง perm[3i..3i+2] */
  function windowColors() {
    var perm = E.shuffledOrder(WINDOWS, S.seed, 'skyline');
    var colors = [];
    for (var j = 0; j < WINDOWS; j++) {
      var code = S.answers[SCORED[Math.floor(j / 3)]];
      colors[perm[j]] = code && D.branches[code] ? D.branches[code].color : null;
    }
    return colors;
  }
  /** ระบายสีหน้าต่างทุกชุดบนหน้า (เส้นขอบฟ้าด้านล่าง + เมืองมุมใกล้ในฉากที่ยังไม่มีรูป) */
  function updateSkyline() {
    if (!S) return;
    var colors = windowColors();
    var last = lastAnswerColor();
    if (last) root.style.setProperty('--last-c', last); else root.style.removeProperty('--last-c');
    document.querySelectorAll('.sk-w').forEach(function (win) {
      var i = +win.getAttribute('data-i');
      var c = colors[i];
      win.style.transitionDelay = (i % 3) * 140 + 'ms';
      if (c) { win.style.fill = c; win.classList.add('is-lit'); } else { win.style.fill = ''; win.classList.remove('is-lit'); }
    });
    document.querySelectorAll('.sk-g').forEach(function (glow) {
      var c = colors[+glow.getAttribute('data-i')];
      if (c) { glow.style.fill = c; glow.classList.add('is-lit'); } else glow.classList.remove('is-lit');
    });
  }
  /** สีของคำตอบล่าสุด (ใช้กับแสงขอบฟ้าของพื้นหลังสำรอง) */
  function lastAnswerColor() {
    for (var i = SCORED.length - 1; i >= 0; i--) {
      var c = S.answers[SCORED[i]];
      if (c && D.branches[c]) return D.branches[c].color;
    }
    return null;
  }
  var resizeTimer = null;
  function queueSkyline() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { buildSkyline(false); }, 120);
  }
  // ความสูงของแถบเมืองเปลี่ยนตามหน้าจอ (หน้าคั่นบท/หน้าปกขยายใหญ่ขึ้น) → วาดใหม่ก่อนเฟรมถัดไป
  var skyRO = null;
  if (sky.el && window.ResizeObserver) {
    try { skyRO = new ResizeObserver(function () { buildSkyline(false); }); skyRO.observe(sky.el); } catch (e) { skyRO = null; }
  }
  if (!skyRO) window.addEventListener('resize', queueSkyline);

  /* ===================================================================
   * แถบบน + จานสี + ค่า --drain
   * =================================================================== */
  var tb = {};
  function buildTopbar() {
    if (!topbar) return;
    topbar.innerHTML = '<div class="topbar-inner">' +
      '<button type="button" class="back-btn" data-action="back" data-testid="btn-back">' + icon('back') + '<span class="back-label">' + esc(D.ui.back) + '</span></button>' +
      '<p class="topbar-chapter" data-testid="chapter-label"></p>' +
      '<span class="drops" data-testid="palette" aria-hidden="true"></span>' +
      '<span class="palette-count"><span class="palette-label">' + esc(D.ui.colorsReturned) + '</span> <b data-testid="progress-count">0</b>/' + TOTAL + '</span>' +
      '</div>';
    tb.chapter = topbar.querySelector('.topbar-chapter');
    tb.drops = topbar.querySelector('.drops');
    tb.count = topbar.querySelector('[data-testid="progress-count"]');
  }
  var lastFilled = null;
  function renderDrops() {
    if (!tb.drops) return;
    var html = '';
    var filled = {};
    SCORED.forEach(function (id) {
      var c = S.answers[id];
      filled[id] = c || '';
      var isNew = c && lastFilled && lastFilled[id] !== c;
      html += dropSVG(c, isNew ? 'is-new' : '');
    });
    lastFilled = filled;
    tb.drops.innerHTML = html;
    tb.count.textContent = String(E.progress(S.answers));
  }
  function updateTopbar(step) {
    if (!tb.chapter) return;
    var kind = E.stepKind(step);
    var label = '';
    if (kind === 'intro') label = D.intro.heading;
    else if (kind === 'passport') label = D.passport.title.split(':')[0];
    else {
      var ch = chapterById(chapterIdOf(step));
      // ผู้ใช้ขอ (2026-11-20, T21): ไม่แสดง "บทที่ N" ที่ไหนเลย — แถบบนบอกแค่ชื่อบท
      if (ch) label = ch.title;
    }
    tb.chapter.textContent = thai(label);
  }
  function updateProgress(full) {
    var n = E.progress(S.answers);
    root.style.setProperty('--drain', full ? '0' : (1 - n / TOTAL).toFixed(3));
    renderDrops();
    updateSkyline();
  }
  function setView(v, kind) {
    ['v-cover', 'v-step', 'v-reveal', 'v-result', 'v-assets', 'v-chapter'].forEach(function (c) { root.classList.remove(c); });
    root.classList.add('v-' + v);
    if (kind === 'chapter') root.classList.add('v-chapter');
    if (topbar) topbar.hidden = v !== 'step';
  }
  var announcer = document.getElementById('announcer');
  var announceTimer = null;
  var announced = '';
  function announce(msg) {
    if (!announcer) return;
    clearTimeout(announceTimer);
    announcer.textContent = '';
    announced = msg;
    announceTimer = setTimeout(function () { announcer.textContent = msg; }, 60);
  }
  /** ลบข้อความที่ประกาศไว้ ถ้ายังเป็นข้อความนั้นอยู่ (เช่น "กดอีกครั้งเพื่อ…" หลังปุ่มกลับเป็นปุ่มเดิม) */
  function unannounce(msg) {
    if (!announcer || announced !== msg) return;
    clearTimeout(announceTimer);
    announcer.textContent = '';
    announced = '';
  }

  /* ===================================================================
   * การนำทาง: ประวัติภายใน (S.history) + ปุ่มย้อนกลับของเบราว์เซอร์/มือถือ
   * แต่ละรายการใน history ของเบราว์เซอร์เก็บ n = ความยาว S.history ณ ตอนนั้น (0 = หน้าปก)
   * =================================================================== */
  var view = 'cover';
  var navStack = [];
  var navPos = 0;
  var bouncing = false;
  var lock = false;
  var revealTimer = null;
  var renderedAt = 0;
  var armTimer = null;

  /** แตะ/คลิกที่มาเร็วเกินไปหลังเปลี่ยนหน้าจอ = นิ้วที่แตะซ้ำจากหน้าก่อน ไม่ใช่การเลือกจริง */
  function tooSoon() { return performance.now() - renderedAt < INPUT_GUARD_MS; }

  function navState(n) { return { ic: 1, load: LOAD_ID, k: navPos, n: n, run: S.sessionId }; }
  function navInit() {
    navStack = [{ n: 0, run: S.sessionId }];
    navPos = 0;
    try { history.replaceState(navState(0), ''); } catch (e) { /* ignore */ }
  }
  function navPush(n) {
    navStack = navStack.slice(0, navPos + 1);
    navStack.push({ n: n, run: S.sessionId });
    navPos = navStack.length - 1;
    try { history.pushState(navState(n), ''); } catch (e) { /* ignore */ }
  }
  function navReplace(n) {
    navStack[navPos] = { n: n, run: S.sessionId };
    try { history.replaceState(navState(n), ''); } catch (e) { /* ignore */ }
  }
  /**
   * กด "เล่นต่อจากเดิม" (มักเป็นหลังรีเฟรช): สร้างประวัติของเบราว์เซอร์ใหม่ หน้าปก › ขั้นที่ 1 › … › ขั้นปัจจุบัน
   * ปัดย้อนจึงถอยทีละขั้นเหมือนไม่เคยรีเฟรช — ถ้าเล่นจบแล้ว เหลือแค่ หน้าปก › ผลลัพธ์
   */
  function navRebuild() {
    var L = S.history.length;
    navReplace(0);
    if (topStep() === 'result') { navPush(L); return; }
    for (var n = 1; n <= L; n++) navPush(n);
  }
  /**
   * ถึงผลลัพธ์ = ตอนจบของเรื่อง: ประวัติของเบราว์เซอร์เหลือ หน้าปก › ผลลัพธ์
   * ปัดย้อนจากผลลัพธ์จึงกลับหน้าปก ไม่ย้อนไปแก้คำตอบ (ผลลัพธ์ตรงกับข้อมูลที่ส่งเข้าชีตเสมอ)
   */
  function navFinish() {
    var L = S.history.length;
    if (navPos <= 0) { navPush(L); return; }
    if (navPos === 1) { navReplace(L); return; }
    bouncing = true;
    afterBounce = function () { navStack = navStack.slice(0, 2); navPos = 1; navReplace(L); };
    try { history.go(-(navPos - 1)); } catch (e) { bouncing = false; afterBounce = null; navPush(L); }
  }
  function cancelPending() {
    clearTimeout(revealTimer);
    revealTimer = null;
    clearSeq();
    lock = false;
  }

  var afterBounce = null;
  window.addEventListener('popstate', function (e) {
    if (PREVIEW || ASSETS_MODE || !S) return;
    var st = e.state;
    if (bouncing) {
      bouncing = false;
      if (st && st.load === LOAD_ID && typeof st.k === 'number') navPos = st.k;
      if (afterBounce) { var fn = afterBounce; afterBounce = null; fn(); }
      return;
    }
    cancelPending();
    // รายการจากการเปิดหน้าครั้งก่อน (ก่อนรีเฟรช) หรือไม่ใช่ของควิซ → หน้าปก โดยไม่แตะคำตอบ
    if (!st || !st.ic || st.load !== LOAD_ID || typeof st.k !== 'number') { showCover(); return; }
    if (st.n === 0 || st.run !== S.sessionId) { navPos = st.k; showCover(); return; }
    var L = S.history.length;
    if (st.k > navPos && st.n > L) {
      // ปุ่มไปข้างหน้าของเบราว์เซอร์: คำตอบหลังจุดที่ย้อนมาถูกล้างแล้ว จึงพากลับมาที่เดิม
      // (ไปข้างหน้าจากหน้าปกกลับเข้าขั้นที่ยังมีคำตอบอยู่ครบ ทำได้ตามปกติ)
      bouncing = true;
      history.go(-(st.k - navPos));
      return;
    }
    navPos = st.k;
    // เล่นจบแล้ว ผลลัพธ์คือตอนจบ: ไม่ย้อนไปล้างคำตอบ
    if (topStep() === 'result' && st.n < L) { showCover(); return; }
    if (st.n < L) popTo(st.n);
    else if (st.n > L) navReplace(L);
    renderCurrent();
  });

  /** ย้อนประวัติให้เหลือ n ขั้น และลบคำตอบของขั้นที่ย้อนผ่าน (ขั้นที่กลับมายังจำคำตอบเดิมไว้) */
  function popTo(n) {
    if (n < 1) n = 1;
    var removed = S.history.splice(n);
    removed.forEach(function (st) {
      var kind = E.stepKind(st);
      if (kind === 'scene' || kind === 'district') delete S.answers[st];
    });
    save();
  }
  function nextOf(step) {
    var f = E.flow(S.answers);
    var i = f.indexOf(step);
    return i === -1 ? null : (f[i + 1] || null);
  }
  function advance() {
    var nxt = nextOf(topStep());
    if (!nxt) return;
    S.history.push(nxt);
    if (nxt === 'result' && !S.finishedAt) S.finishedAt = iso();
    save();
    if (nxt === 'result') navFinish(); else navPush(S.history.length);
    track('step', { step: nxt });
    if (nxt === 'result') runReveal();
    else renderStep();
  }
  function goBack() {
    if (lock) return;
    var L = S.history.length;
    var target = L - 1;
    var below = navStack[navPos - 1];
    if (navPos > 0 && below && below.n === target && (target === 0 || below.run === S.sessionId)) {
      history.back();
      return;
    }
    cancelPending();
    if (target <= 0) { navReplace(0); showCover(); return; }
    popTo(target);
    navReplace(target);
    renderStep();
  }
  function renderCurrent() {
    if (topStep() === 'result') renderResult();
    else renderStep();
  }

  /* ===================================================================
   * หน้าจอ
   * =================================================================== */
  function afterRender(focusSel, msg) {
    disarm();
    try { window.scrollTo(0, 0); } catch (e) { /* ignore */ }
    // กันแตะซ้ำ: ช่วงแรกหลังเปลี่ยนหน้าจอ ปุ่มของหน้าใหม่ยังไม่รับการแตะ (ดู tooSoon)
    renderedAt = performance.now();
    stage.classList.add('is-arming');
    clearTimeout(armTimer);
    armTimer = setTimeout(function () { stage.classList.remove('is-arming'); }, INPUT_GUARD_MS + 20);
    buildSkyline(false);
    var h = stage.querySelector(focusSel || 'h1');
    if (h) {
      h.setAttribute('tabindex', '-1');
      try { h.focus({ preventScroll: true }); } catch (e) { h.focus(); }
    }
    if (msg) announce(msg);
    updateDebug();
  }
  function narrationHTML(text, cls) {
    return '<div class="narration' + (cls ? ' ' + cls : '') + '"><span class="orb" aria-hidden="true"></span><p>' + display(text) + '</p></div>';
  }
  function sceneShell(o) {
    return '<section class="screen screen--scene" data-testid="' + o.testid + '" data-kind="' + o.kind + '"' + (o.extra || '') + '>' +
      '<div class="scene-media" aria-hidden="true">' + o.media + '</div>' +
      '<div class="scene-body"><div class="scene-card">' + o.body + '</div></div></section>';
  }
  function primaryBtn(label, action, testid) {
    return '<button type="button" class="btn btn-primary" data-action="' + action + '" data-testid="' + testid + '">' + esc(label) + icon('arrow') + '</button>';
  }
  /**
   * ปุ่มที่ต้องกดสองจังหวะ (ดู confirmPress) — ข้อความปกติกับข้อความยืนยันซ้อนอยู่ในช่องเดียวกัน
   * ปุ่มจึงกว้างเท่าข้อความที่ยาวกว่าตั้งแต่แรก กดครั้งแรกแล้วปุ่มไม่ขยาย/ไม่กระโดดไปแถวอื่น
   * (แตะซ้ำที่จุดเดิมโดนปุ่มเดิมเสมอ) สลับข้อความด้วย visibility ผ่านคลาส .is-armed
   */
  function confirmBtnHTML(cls, action, testid, label, confirmLabel, iconName) {
    // ไอคอนอยู่ในข้อความทั้งสองชุด → ไอคอนติดกับข้อความและอยู่กลางปุ่มเสมอ (ไม่ค้างชิดซ้ายห่างจากข้อความสั้น)
    var ic = iconName ? icon(iconName) : '';
    return '<button type="button" class="btn ' + cls + '" data-action="' + action + '" data-testid="' + testid + '">' +
      '<span class="btn-labels"><span class="btn-label">' + ic + '<span>' + esc(label) + '</span></span>' +
      '<span class="btn-label-armed">' + ic + '<span>' + esc(confirmLabel) + '</span></span></span></button>';
  }

  /* ---------- หน้าปก ---------- */
  function coverHTML() {
    var finished = !!S.finishedAt && topStep() === 'result';
    var inProg = runInProgress();
    var actions;
    // "เริ่มใหม่ตั้งแต่ต้น" ต้องกดสองจังหวะ (ครั้งแรกปุ่มบอกว่าจะล้างคำตอบเดิม) — ดู confirmPress()
    var restartBtn = confirmBtnHTML('btn-ghost', 'restart', 'cta-restart', D.ui.restart, UI_EXTRA.confirmClear);
    // บอกว่าความคืบหน้ายังอยู่ในเครื่องนี้ (เฉพาะเมื่อเก็บลงเครื่องได้จริง) — วางใต้ปุ่มเล่นต่อ/ดูผลลัพธ์ ก่อนปุ่มเริ่มใหม่
    // จะได้อ่านคู่กับปุ่มที่พากลับไปที่เดิม และเห็นก่อนถึงปุ่มที่ล้างคำตอบ
    var savedNote = storageOK && (finished || inProg) ? (finished ? UI_EXTRA.savedResult : UI_EXTRA.savedProgress) : '';
    var note = savedNote ? '<p class="cover-note" data-testid="cover-saved-note"><span>' + icon('check') + '<span>' + esc(savedNote) + '</span></span></p>' : '';
    if (!storageOK) note = '<p class="cover-note cover-note--plain" data-testid="cover-nostorage-note"><span><span>' + phrases(UI_EXTRA.noStorage) + '</span></span></p>';
    if (finished) {
      actions = primaryBtn(UI_EXTRA.viewResult, 'resume', 'cta-view-result') + note + restartBtn;
    } else if (inProg) {
      actions = primaryBtn(D.ui.resume, 'resume', 'cta-resume') + note + restartBtn;
    } else {
      actions = primaryBtn(D.ui.start, 'start', 'cta-start') + note;
    }
    return '<section class="screen screen--cover" data-testid="screen-cover">' +
      '<div class="cover-media" aria-hidden="true">' + mediaHTML('city-cover-gray', { alts: ['city-cover'], variant: 'backdrop', tone: 'gray', eager: true }) + '</div>' +
      '<div class="cover-body">' +
        '<div class="cover-brand">' + mediaHTML('logo-sdm', { variant: 'logo', alt: D.meta.faculty, eager: true }) + '</div>' +
        '<div class="cover-main">' +
          '<span class="orb orb--lg cover-orb" aria-hidden="true"></span>' +
          '<h1 class="cover-title">' + esc(D.meta.cityName) + '<span class="cover-tagline">' + esc(D.meta.tagline) + '</span></h1>' +
          '<p class="cover-lead">' + phrases(D.intro.lead) + '</p>' +
          '<div class="cover-actions">' + actions + '</div>' +
          '<div class="cover-event">' + mediaHTML('logo-event', { variant: 'logo-sm', alt: D.meta.eventName }) + '</div>' +
        '</div>' +
      '</div></section>';
  }
  function showCover() {
    cancelPending();
    view = 'cover';
    setView('cover');
    stage.innerHTML = coverHTML();
    updateProgress(false);
    afterRender('h1', D.meta.title);
  }

  /* ---------- ก่อนออกเดินทาง ---------- */
  function introHTML() {
    var I = D.intro;
    // ลำดับตามบรีฟหัวข้อ "ก่อนออกเดินทาง": ประโยคเปิด (intro.lead — หน้าปกก็ใช้) → ย่อหน้าเรื่อง → วิธีเล่น
    var paras = '<p class="prose">' + esc(I.lead) + '</p>' + I.paragraphs.map(function (p, i) {
      return i === I.paragraphs.length - 1 ? narrationHTML(p) : '<p class="prose">' + esc(p) + '</p>';
    }).join('');
    // บรีฟเขียนวิธีเล่นเป็นรายการจุด (•) ไม่ใช่ขั้นตอนเรียงเลข
    var how = '<div class="howto"><h2 class="howto-title">' + esc(I.howToTitle) + '</h2><ul class="howto-list">' +
      I.howTo.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>';
    return sceneShell({
      testid: 'screen-intro', kind: 'intro',
      media: mediaHTML('city-cover', { variant: 'scene', eager: true }),
      body: '<h1 class="scene-title" id="step-title">' + esc(I.heading) + '</h1>' + paras + how +
        '<div class="step-actions">' + primaryBtn(D.ui.beginStory, 'next', 'btn-next') + '</div>'
    });
  }

  /* ---------- หน้าคั่นบท ---------- */
  /*
   * ทีมขอ (2026-11-18): หน้าคั่นบทเล่าทีละจังหวะ — ชื่อบทขึ้นก่อน (ไม่มี "บทที่ N" ตั้งแต่ T21) แล้วเรื่องเล่าสั้นของบทค่อย ๆ ขึ้นมาให้อ่าน
   * จากนั้นจึงมีป้าย "แตะเพื่อไปต่อ" และแตะที่ว่างตรงไหนของจอก็ไปต่อได้ (ดู startChapterSeq / chapterContinue)
   * ผู้ที่ตั้งค่าลดการเคลื่อนไหว เห็นทุกอย่างพร้อมกันทันที
   */
  function chapterHTML(id) {
    var ch = chapterById(id);
    var track = D.chapters.map(function (c) {
      return '<span class="' + (c.id === id ? 'is-now' : c.id < id ? 'is-done' : '') + '"></span>';
    }).join('');
    return '<section class="screen screen--chapter' + (reduced() ? '' : ' is-seq') + '" data-testid="screen-chapter" data-kind="chapter" data-chapter="' + id + '">' +
      '<div class="chapter-media" aria-hidden="true">' + mediaHTML(ch.image, { variant: 'backdrop', eager: true }) + '</div>' +
      '<div class="chapter-body">' +
        '<div class="chapter-track" aria-hidden="true">' + track + '</div>' +
        '<h1 class="chapter-title" id="step-title">' + esc(ch.title) + '</h1>' +
        narrationHTML(ch.intro, 'narration--lg chapter-story') +
        '<div class="step-actions"><button type="button" class="btn chapter-next" data-action="next" data-testid="btn-next">' +
          '<span>' + esc(D.ui.next) + '</span>' + icon('arrow') + '</button></div>' +
      '</div></section>';
  }
  var seqTimers = [];
  var seqObserver = null;
  function clearSeq() {
    seqTimers.forEach(clearTimeout);
    seqTimers = [];
    if (seqObserver) { seqObserver.disconnect(); seqObserver = null; }
  }
  /** แสดงเรื่องเล่าของบท + ป้าย "แตะเพื่อไปต่อ" ทันที (แตะระหว่างที่เรื่องกำลังขึ้น) */
  function tellChapter(sec) {
    clearSeq();
    sec.classList.add('is-story', 'is-told');
  }
  function startChapterSeq(sec) {
    clearSeq();
    if (!sec || !sec.classList.contains('is-seq')) return;
    var story = sec.querySelector('.chapter-story');
    var readMs = Math.min(CHAPTER_READ_MAX_MS, CHAPTER_READ_MIN_MS + (story ? story.textContent.length * CHAPTER_READ_PER_CHAR_MS : 0));
    var started = false;
    function go(afterWake) {
      if (started || !sec.isConnected) return;
      started = true;
      if (seqObserver) { seqObserver.disconnect(); seqObserver = null; }
      var delay = afterWake ? CHAPTER_STORY_DELAY_MS / 2 : CHAPTER_STORY_DELAY_MS; // ลืมตาเสร็จ = ชื่อบทอยู่บนจอมาพักหนึ่งแล้ว
      seqTimers.push(setTimeout(function () { if (sec.isConnected) sec.classList.add('is-story'); }, delay));
      seqTimers.push(setTimeout(function () { if (sec.isConnected) sec.classList.add('is-told'); }, delay + readMs));
    }
    // บทที่ 1 มีฉากลืมตา (fx.js ใส่คลาส is-waking ที่ <html>) → รอลืมตาเสร็จก่อนค่อยเล่า
    seqTimers.push(setTimeout(function () {
      if (!root.classList.contains('is-waking') || !window.MutationObserver) { go(false); return; }
      seqObserver = new MutationObserver(function () { if (!root.classList.contains('is-waking')) go(true); });
      seqObserver.observe(root, { attributes: true, attributeFilter: ['class'] });
      seqTimers.push(setTimeout(function () { go(true); }, 8000)); // กันค้าง ถ้าคลาสลืมตาไม่ถูกเอาออก
    }, 0));
  }
  /** แตะที่ว่าง / Enter / ลูกศรขวา บนหน้าคั่นบท: ครั้งแรกระหว่างเรื่องกำลังขึ้น = แสดงทั้งหมด, หลังจากนั้น = ไปต่อ */
  function chapterContinue(sec) {
    if (lock || tooSoon()) return;
    if (sec.classList.contains('is-seq') && !sec.classList.contains('is-told')) { tellChapter(sec); return; }
    advance();
  }

  /* ---------- ฉาก / ย่าน ---------- */
  /** ป้ายหน้าตัวเลือก: ก่อนเลือก = ว่าง (ทีมขอ 2026-11-18: ตัวเลือกห้ามมี A B C หรือ 1 2 3) / เลือกแล้ว = สัญลักษณ์ของสาขา (สีไม่ใช่สัญญาณเดียว)
   *  ปุ่มเลข 1–5 บนคีย์บอร์ดยังเลือกได้เหมือนเดิม (aria-keyshortcuts) แค่ไม่แสดงเลขบนจอ */
  function optionNumHTML(pos, code) {
    return '<span class="option-num" aria-hidden="true">' + (code ? glyphSVG(code) : '') + '</span>';
  }
  function optionHTML(pos, orig, text, sub, selectedCode) {
    return '<li><button type="button" class="option' + (selectedCode ? ' is-selected' : '') + '" data-action="choose" data-testid="option"' +
      ' data-pos="' + (pos + 1) + '" data-orig="' + orig + '" aria-pressed="' + (selectedCode ? 'true' : 'false') + '" aria-keyshortcuts="' + (pos + 1) + '"' +
      (selectedCode ? ' style="' + branchVars(selectedCode) + '"' : '') + '>' +
      optionNumHTML(pos, selectedCode) +
      '<span class="option-body"><span class="option-text">' + display(text) + '</span>' +
      (sub ? '<span class="option-sub">' + display(sub) + '</span>' : '') + '</span></button></li>';
  }
  function sceneHTML(id) {
    var sc = D.scenes[id];
    var order = E.shuffledOrder(sc.options.length, S.seed, id);
    var chosen = S.answers[id];
    var opts = order.map(function (orig, pos) {
      var o = sc.options[orig];
      return optionHTML(pos, orig, o.text, null, chosen && chosen === o.branch ? o.branch : null);
    }).join('');
    return sceneShell({
      testid: 'screen-scene', kind: 'scene', extra: ' data-scene="' + esc(id) + '"',
      media: mediaHTML(sc.image, { variant: 'scene', eager: true }),
      // hideTitle (data.js): ชื่อฉากที่ซ้ำกับชื่อบทที่เพิ่งขึ้นจอ (ฉาก 1.1 "ตื่นขึ้นมา" ต่อจาก "ตื่นขึ้นในเมืองไร้สี") ซ่อนจากจอ แต่โปรแกรมอ่านหน้าจอยังอ่าน
      // ผู้ใช้ขอ (2026-11-20, T22): ไม่มีป้ายเลขฉาก ("ฉาก 1.1" ฯลฯ) เหนือชื่อฉาก — data.js › scenes[].label ยังอยู่แต่ไม่ได้แสดง
      body: '<h1 class="scene-title' + (sc.hideTitle ? ' sr-only' : '') + '" id="step-title">' + esc(sc.title) + '</h1>' +
        narrationHTML(sc.prompt) +
        '<ol class="options" aria-labelledby="step-title">' + opts + '</ol>'
    });
  }
  function districtHTML(step) {
    var code = codeOfDistrict(step);
    var d = D.districts[code];
    var label = E.districtLabelOf(code); // ชื่อย่านตาม rules.nameSet
    var list = E.districtsFor(S.answers);
    var nth = list.indexOf(code);
    var order = E.shuffledOrder(d.options.length, S.seed, step);
    var chosen = S.answers[step];
    var opts = order.map(function (orig, pos) {
      var o = d.options[orig];
      return optionHTML(pos, orig, o.text, o.career, chosen === orig ? code : null);
    }).join('');
    return sceneShell({
      testid: 'screen-district', kind: 'district', extra: ' data-district-index="' + nth + '"',
      media: mediaHTML(d.image, { variant: 'scene', eager: true }),
      body: '<p class="kicker">' + esc(label.name) + '</p>' +
        '<h1 class="scene-title" id="step-title">' + esc(label.place) + '</h1>' +
        narrationHTML(d.prompt) +
        '<ol class="options" aria-labelledby="step-title">' + opts + '</ol>'
    });
  }

  /* ---------- บัตรผ่านนักเดินทาง ---------- */
  function fieldById(id) {
    var f = D.passport.fields;
    for (var i = 0; i < f.length; i++) if (f[i].id === id) return f[i];
    return null;
  }
  function otherValueOf(f) { return f.other ? f.options[f.options.length - 1] : null; }
  function isOn(f, val) {
    var v = S.passport[f.id];
    return f.type === 'single' ? v === val : Array.isArray(v) && v.indexOf(val) !== -1;
  }
  function fieldHTML(f) {
    var P = S.passport;
    var lblId = 'pp-lbl-' + f.id;
    var hint = f.hint ? ' <span class="field-hint">' + esc(f.hint) + '</span>' : '';
    if (f.type === 'text') {
      return '<div class="field" data-field="' + f.id + '">' +
        '<label class="field-label" for="pp-' + f.id + '">' + esc(f.label) + hint + '</label>' +
        '<div class="field-control"><input class="input" type="text" id="pp-' + f.id + '" name="' + f.id + '" data-input="' + f.id + '"' +
        ' maxlength="' + (f.maxLength || 60) + '" autocomplete="' + (f.autocomplete || 'off') + '" enterkeyhint="next"' +
        ' placeholder="' + esc(UI_EXTRA.nicknamePlaceholder) + '" value="' + escAttr(P[f.id] || '') + '" data-testid="pp-' + f.id + '"></div></div>';
    }
    if (f.type === 'province') {
      var opts = '<option value="">' + esc(UI_EXTRA.provincePlaceholder) + '</option>' + D.passport.provinces.map(function (p) {
        return '<option value="' + escAttr(p) + '"' + (P[f.id] === p ? ' selected' : '') + '>' + esc(p) + '</option>';
      }).join('');
      return '<div class="field" data-field="' + f.id + '">' +
        '<label class="field-label" for="pp-' + f.id + '">' + esc(f.label) + hint + '</label>' +
        '<div class="field-control"><select class="select" id="pp-' + f.id + '" name="' + f.id + '" data-input="' + f.id + '" autocomplete="address-level1" data-testid="pp-' + f.id + '">' + opts + '</select></div></div>';
    }
    var chips = f.options.map(function (opt) {
      return '<button type="button" class="chip" data-action="chip" data-testid="chip" data-field="' + f.id + '" data-value="' + escAttr(opt) + '" aria-pressed="' + (isOn(f, opt) ? 'true' : 'false') + '">' +
        icon('check', 'chip-check') + '<span>' + esc(opt) + '</span></button>';
    }).join('');
    var counter = f.max ? '<p class="counter" data-testid="' + f.id + '-counter" aria-live="polite"></p>' : '';
    var other = '';
    if (f.other) {
      other = '<div class="other-wrap" data-other-wrap="' + f.id + '"' + (isOn(f, otherValueOf(f)) ? '' : ' hidden') + '>' +
        '<label class="sr-only" for="pp-' + f.id + '-other">' + esc(fmt(UI_EXTRA.otherLabel, { label: f.label })) + '</label>' +
        '<input class="input" type="text" id="pp-' + f.id + '-other" data-input="' + f.id + '_other" maxlength="60" autocomplete="off"' +
        ' placeholder="' + esc(UI_EXTRA.otherPlaceholder) + '" value="' + escAttr(P[f.id + '_other'] || '') + '" data-testid="pp-' + f.id + '-other"></div>';
    }
    return '<div class="field" data-field="' + f.id + '" data-type="' + f.type + '">' +
      '<p class="field-label" id="' + lblId + '">' + esc(f.label) + hint + '</p>' +
      '<div class="field-control"><div class="chips" role="group" aria-labelledby="' + lblId + '">' + chips + '</div>' + counter + other + '</div></div>';
  }
  // แบ่งบัตรผ่านเป็น 3 ช่วง (เกี่ยวกับเธอ / เกี่ยวกับการเลือกคณะ / ผลงานและการติดต่อ) — ข้อที่เกินจะรวมในช่วงสุดท้าย
  var PASS_GROUPS = [4, 3];
  function passGroupsHTML(fields) {
    var out = '';
    var i = 0;
    PASS_GROUPS.concat([Infinity]).forEach(function (size) {
      if (i >= fields.length) return;
      var part = fields.slice(i, i + size);
      i += part.length;
      out += '<div class="pass-group">' + part.map(fieldHTML).join('') + '</div>';
    });
    return out;
  }
  function passportHTML() {
    var P = D.passport;
    var parts = P.title.split(':');
    var kicker = parts.length > 1 ? parts[0].trim() : '';
    var title = parts.length > 1 ? parts.slice(1).join(':').trim() : P.title;
    // ตราประทับบนบัตร = หยดสีของคำตอบที่ตอบแล้ว (ตกแต่ง — aria-hidden)
    var stamps = SCORED.map(function (id) { return dropSVG(S.answers[id], 'drop--sm'); }).join('');
    return sceneShell({
      testid: 'screen-passport', kind: 'passport',
      media: mediaHTML(P.image, { variant: 'scene', eager: true }),
      body: (kicker ? '<p class="kicker">' + esc(kicker) + '</p>' : '') +
        '<h1 class="scene-title" id="step-title">' + esc(title) + '</h1>' +
        narrationHTML(P.intro) +
        '<form class="pass" id="passport-form" novalidate autocomplete="on" data-testid="passport-form">' +
          '<div class="pass-stub" aria-hidden="true">' +
            '<div class="pass-stub-row"><span class="pass-city">' + esc(D.meta.cityName) + '</span></div>' +
            '<div class="pass-stub-row"><span class="pass-stamps">' + stamps + '</span>' +
              '<span class="pass-stamp"><span class="orb"></span></span></div>' +
          '</div>' +
          '<div class="pass-perf" aria-hidden="true"></div>' +
          passGroupsHTML(P.fields) +
          // บรีฟไม่มีข้อความแจ้งการใช้ข้อมูล → แสดงเฉพาะเมื่อคณะใส่ถ้อยคำที่อนุมัติแล้วใน config.js
          (privacyNote() ? '<p class="privacy" data-testid="privacy-note">' + icon('lock') + '<span>' + esc(privacyNote()) + '</span></p>' : '') +
        '</form>' +
        '<div class="passport-actions">' +
          '<button type="button" class="btn btn-primary" data-action="passport-submit" data-testid="passport-submit">' + esc(D.ui.passportSubmit) + icon('arrow') + '</button>' +
          // ข้ามหลังกรอกไปแล้ว = ล้างที่กรอก → กดสองจังหวะ (ยังไม่กรอกอะไร กดครั้งเดียวก็ข้าม) สไลด์ 11
          confirmBtnHTML('btn-text', 'passport-skip', 'passport-skip', D.ui.passportSkip, UI_EXTRA.confirmSkip) +
        '</div>'
    });
  }
  function privacyNote() { return String(C.privacyNote || '').trim(); }
  function syncField(id) {
    var f = fieldById(id);
    var box = stage.querySelector('.field[data-field="' + id + '"]');
    if (!f || !box) return;
    var count = Array.isArray(S.passport[id]) ? S.passport[id].length : 0;
    box.querySelectorAll('.chip').forEach(function (ch) {
      var on = isOn(f, ch.getAttribute('data-value'));
      ch.setAttribute('aria-pressed', on ? 'true' : 'false');
      ch.disabled = !!(f.max && !on && count >= f.max);
    });
    var counter = box.querySelector('.counter');
    if (counter) counter.textContent = fmt(UI_EXTRA.selectedCount, { n: count, max: f.max });
    var wrap = box.querySelector('[data-other-wrap]');
    if (wrap) wrap.hidden = !isOn(f, otherValueOf(f));
  }
  function toggleChip(btn) {
    var id = btn.getAttribute('data-field');
    var val = btn.getAttribute('data-value');
    var f = fieldById(id);
    if (!f) return;
    var P = S.passport;
    if (f.type === 'single') {
      if (P[id] === val) delete P[id]; else P[id] = val;
    } else {
      var arr = Array.isArray(P[id]) ? P[id].slice() : [];
      var i = arr.indexOf(val);
      if (i !== -1) arr.splice(i, 1);
      else {
        if (f.exclusive) {
          if (val === f.exclusive) arr = [];
          else arr = arr.filter(function (x) { return x !== f.exclusive; });
        }
        if (f.max && arr.length >= f.max) return;
        arr.push(val);
      }
      if (arr.length) P[id] = arr; else delete P[id];
    }
    if (f.other && !isOn(f, otherValueOf(f))) delete P[id + '_other'];
    save();
    syncField(id);
  }
  function onPassportInput(el) {
    var key = el.getAttribute('data-input');
    var v = el.value;
    if (v && String(v).trim()) S.passport[key] = v; else delete S.passport[key];
    save();
  }
  /** กรอก/เลือกอะไรในบัตรผ่านไปแล้วหรือยัง (ข้ามตอนนี้จะล้างข้อมูลเหล่านี้) */
  function passportHasData() {
    return Object.keys(S.passport || {}).some(function (k) {
      var v = S.passport[k];
      return Array.isArray(v) ? v.length > 0 : v != null && String(v).trim() !== '';
    });
  }
  function submitPassport(skip) {
    if (lock) return;
    var filled = 0;
    var cleared = false;
    if (skip) {
      cleared = passportHasData();
      S.passport = {};
    } else {
      Object.keys(S.passport).forEach(function (k) {
        var v = S.passport[k];
        if (typeof v === 'string') {
          v = v.trim();
          if (v) S.passport[k] = v; else delete S.passport[k];
        }
      });
      D.passport.fields.forEach(function (f) { if (S.passport[f.id] != null) filled++; });
    }
    save();
    track('passport', { action: skip ? 'skip' : 'submit', fields_filled: filled });
    if (cleared) toast(UI_EXTRA.passportCleared);
    var stamp = !skip && stage.querySelector('.pass-stamp');
    if (!stamp || reduced()) { advance(); return; }
    lock = true;
    // ประทับตราแล้วค่อยไปขั้นถัดไป — ใช้สี + สัญลักษณ์ของสาขาที่นำ เฉพาะเมื่อบัตรผ่านเป็นขั้นสุดท้ายของเรื่อง
    // (passportPosition 'afterStory' ตอบครบ 11 ฉากแล้ว ตราตรงกับผลลัพธ์) ถ้าบัตรผ่านมาก่อนขึ้นเวที ('beforeStage')
    // ฉาก 5.1/5.2 ยังเปลี่ยนผลได้ → ตราเป็นดวงไฟกลาง ๆ ไม่บอกใบ้สาขาที่อาจไม่ตรงกับผลจริง
    var f = E.flow(S.answers);
    if (f[f.length - 2] === 'passport') {
      var lead = E.computeResult(S.answers).primary;
      stamp.setAttribute('style', branchVars(lead));
      stamp.insertAdjacentHTML('beforeend', glyphSVG(lead, 'glyph--ink'));
      stamp.classList.add('is-stamped');
    } else {
      stamp.classList.add('is-stamped', 'is-stamped--plain');
    }
    var at = topStep();
    revealTimer = setTimeout(function () {
      revealTimer = null;
      lock = false;
      if (topStep() === at) advance();
    }, 320);
  }

  /* ---------- วาดขั้นปัจจุบัน ---------- */
  function renderStep() {
    cancelPending();
    var step = topStep();
    var kind = E.stepKind(step);
    if (kind === 'result') { renderResult(); return; }
    view = 'step';
    setView('step', kind);
    var html = '';
    var msg = '';
    if (kind === 'intro') { html = introHTML(); msg = D.intro.heading; }
    else if (kind === 'chapter') { var ch = chapterById(+step.split(':')[1]); html = chapterHTML(ch.id); msg = ch.title; }
    else if (kind === 'scene') { var sc = D.scenes[step]; html = sceneHTML(step); msg = sc.title; }
    else if (kind === 'district') { html = districtHTML(step); msg = E.districtLabelOf(codeOfDistrict(step)).title; }
    else if (kind === 'passport') { html = passportHTML(); msg = D.passport.title; }
    stage.innerHTML = html;
    if (kind === 'passport') D.passport.fields.forEach(function (f) { if (f.type === 'single' || f.type === 'multi') syncField(f.id); });
    updateTopbar(step);
    updateProgress(false);
    afterRender('h1', msg + UI_EXTRA.sep + D.ui.colorsReturned + ' ' + E.progress(S.answers) + '/' + TOTAL);
    if (kind === 'chapter') startChapterSeq(stage.querySelector('.screen--chapter'));
    preloadNext(step);
  }

  /* ---------- เลือกคำตอบ ---------- */
  function choose(btn) {
    if (lock || view !== 'step' || btn.disabled) return;
    var step = topStep();
    var kind = E.stepKind(step);
    if (kind !== 'scene' && kind !== 'district') return;
    var orig = parseInt(btn.getAttribute('data-orig'), 10);
    var code;
    if (kind === 'scene') {
      var opt = D.scenes[step].options[orig];
      if (!opt) return;
      code = opt.branch;
      S.answers[step] = code;
    } else {
      code = codeOfDistrict(step);
      if (!D.districts[code].options[orig]) return;
      S.answers[step] = orig;
    }
    lock = true;
    save();
    var list = btn.closest('.options');
    if (list) {
      list.classList.add('is-locked');
      list.querySelectorAll('.option').forEach(function (o) {
        o.classList.remove('is-selected');
        if (o !== btn) {
          o.removeAttribute('style'); o.setAttribute('aria-pressed', 'false'); o.disabled = true;
          var n = o.querySelector('.option-num');
          if (n) n.textContent = '';
        }
      });
    }
    var num = btn.querySelector('.option-num');
    if (num) num.innerHTML = glyphSVG(code);
    btn.setAttribute('style', branchVars(code));
    btn.setAttribute('aria-pressed', 'true');
    btn.classList.add('is-chosen');
    updateProgress(false);
    updateDebug();
    track('answer', { step: kind === 'district' ? 'district' : step });
    var thisStep = step;
    setTimeout(function () {
      if (!lock || topStep() !== thisStep) return;
      lock = false;
      advance();
    }, reduced() ? 140 : SWEEP_MS);
  }

  /* ---------- สีกลับคืนสู่เมือง ---------- */
  /** แสงขอบฟ้า 5 จุดตอนเปิดผล/หน้าผลลัพธ์ = สีที่ผู้เล่นคืนให้เมืองตามสัดส่วนคะแนน (ไม่ใช่สีรุ้งเหมือนกันทุกคน) */
  function setPlayerGlow() {
    var R = E.computeResult(S.answers);
    var slots = [];
    R.ranked.forEach(function (c) { for (var k = 0; k < R.scores[c]; k++) slots.push(c); });
    if (!slots.length) slots = [R.primary];
    var at = [3, 2, 4, 1, 5]; // สีที่มากที่สุดอยู่กลาง แล้วกระจายออกด้านข้าง
    for (var i = 0; i < 5; i++) {
      var code = slots[Math.floor(i * slots.length / 5)];
      root.style.setProperty('--b' + at[i] + '-soft', rgba(D.branches[code].color, 0.5));
    }
  }
  function runReveal() {
    cancelPending();
    view = 'reveal';
    setView('reveal');
    setPlayerGlow();
    lock = true;
    stage.innerHTML = '<section class="screen screen--reveal" data-testid="screen-reveal">' +
      '<div class="reveal-media" aria-hidden="true">' +
        '<div class="reveal-layer reveal-gray">' + mediaHTML('city-cover', { variant: 'backdrop', tone: 'gray', silent: true, eager: true }) + '</div>' +
        '<div class="reveal-layer reveal-color">' + mediaHTML('city-cover', { variant: 'backdrop', tone: 'color', silent: true, eager: true }) + '</div>' +
      '</div>' +
      '<div class="reveal-body"><span class="orb orb--xl" aria-hidden="true"></span>' +
        '<p class="reveal-text" id="reveal-text">' + esc(D.ui.revealing) + '</p>' +
        '<div class="reveal-drops" aria-hidden="true">' + SCORED.map(function (id, i) {
          return dropSVG(S.answers[id], 'drop--lg', 'animation-delay:' + (500 + i * 90) + 'ms');
        }).join('') + '</div></div></section>';
    updateProgress(true);
    afterRender('#reveal-text', D.ui.revealing);
    var el = stage.querySelector('.screen--reveal');
    requestAnimationFrame(function () { requestAnimationFrame(function () { if (el) el.classList.add('is-on'); }); });
    revealTimer = setTimeout(function () {
      revealTimer = null;
      lock = false;
      if (topStep() === 'result') renderResult();
    }, reduced() ? 700 : REVEAL_MS);
  }

  /* ---------- ฉากจบ ---------- */
  /**
   * "อาชีพที่เกี่ยวข้อง" (หัวข้อเดียวตามบรีฟ) — กติกาข้อ 6: อาชีพจากคำตอบในย่านบทที่ 3 ขึ้นก่อน (เน้น + ข้อความตัวเลือกที่เลือก)
   * ตามด้วยอาชีพอื่นของสาขาเดียวกัน (engine.careersFor ตัดออกเฉพาะชื่อที่อยู่ในอาชีพที่ขึ้นก่อนคำต่อคำ)
   */
  function careersHTML(cr) {
    var out = '<p class="sub-title">' + esc(D.ending.careersLabel) + '</p>';
    if (cr.featured) {
      out += '<div class="featured" data-testid="featured-career"><p class="featured-career">' + esc(cr.featured.career) + '</p>' +
        '<p class="featured-quote">' + display(cr.featured.text) + '</p></div>';
    }
    if (cr.others.length) {
      out += '<ul class="career-chips" data-testid="career-list">' + cr.others.map(function (c) {
        return '<li class="career-chip">' + esc(c) + '</li>';
      }).join('') + '</ul>';
    }
    return out;
  }
  /**
   * "สามารถเรียนได้ที่" ครั้งเดียวต่อหน้า (ทีมขอ 2026-11-18: ผลผสมไม่เล่าซ้ำการ์ดละรอบ)
   * = คณะ + "สาขา" + ทุกสาขาในผลลัพธ์ต่อกันด้วย "และ" เช่น สามารถเรียนได้ที่ School of Digital Media (SDM) สาขา Digital Arts และ Digital Entertainment
   */
  function studyHTML(codes) {
    var majors = codes.map(function (code) {
      var b = D.branches[code];
      var mUrl = C.majorUrls && C.majorUrls[code];
      // สัญลักษณ์สาขาติดกับคำแรกของชื่อสาขาเสมอ (ไม่ค้างท้ายบรรทัดแยกจากชื่อ) — จัดกลุ่ม markup เท่านั้น ข้อความเหมือนเดิม
      var sp = b.major.indexOf(' ');
      var label = '<span class="nw">' + glyphSVG(code) + esc(sp > 0 ? b.major.slice(0, sp) : b.major) + '</span>' + (sp > 0 ? esc(b.major.slice(sp)) : '');
      return mUrl
        ? '<a class="study-major" style="' + branchVars(code) + '" href="' + esc(mUrl) + '" target="_blank" rel="noopener">' + label + '<span class="sr-only"> ' + esc(UI_EXTRA.newTab) + '</span></a>'
        : '<span class="study-major" style="' + branchVars(code) + '">' + label + '</span>';
    }).join(' <span class="study-and">' + esc(UI_EXTRA.mixAnd) + '</span> ');
    var faculty = C.facultyUrl
      ? '<a class="study-faculty" href="' + esc(C.facultyUrl) + '" target="_blank" rel="noopener">' + esc(D.meta.faculty) + '<span class="sr-only"> ' + esc(UI_EXTRA.newTab) + '</span></a>'
      : '<span class="study-faculty">' + esc(D.meta.faculty) + '</span>';
    return '<div class="study" data-testid="study" style="' + branchVars(codes[0]) + '">' + icon('cap') +
      '<p class="study-line"><span class="study-label">' + esc(D.ending.studyLabel) + '</span> ' + faculty + ' ' +
      '<span class="study-majors"><span class="study-prefix">' + esc(D.ending.studyPrefix) + '</span> ' + majors + '</span></p></div>';
  }
  function resultHTML(R) {
    var codes = R.branches;
    var P = D.branches[R.primary];
    var nick = nickname();
    var youAre = nick ? nick + ' ' + D.ui.youAre : D.ui.youAre;
    var chars = codes.map(function (c) {
      return '<div class="result-char" style="' + branchVars(c) + '">' +
        mediaHTML('result-' + c, { variant: 'character', alt: fmt(UI_EXTRA.characterAlt, { name: E.resultNameOf(c) }), eager: true }) + '</div>';
    }).join('');
    var mix = '';
    if (R.mixed) {
      var A = D.branches[R.primary];
      var B = D.branches[R.secondary];
      mix = '<p class="result-mixof" data-testid="result-mixof">' + esc(D.ui.mixedOf) + ' ' +
        '<span class="mix-a" style="color:' + A.color + '">' + glyphSVG(R.primary) + esc(E.resultNameOf(R.primary)) + '</span>' +
        ' <span aria-hidden="true">×</span><span class="sr-only">' + esc(UI_EXTRA.mixAnd) + '</span> ' +
        '<span class="mix-b" style="color:' + B.color + '">' + glyphSVG(R.secondary) + esc(E.resultNameOf(R.secondary)) + '</span></p>' +
        '<div class="mix-rule" aria-hidden="true"><span style="--c:' + A.color + '"></span><span style="--c:' + B.color + '"></span></div>';
    }
    // ผลผสม: หัวข้อ + ย่อหน้าเต็มจากบรีฟ ("ถ้าเธอเป็นสองแบบพอ ๆ กัน") เหนือการ์ดสองใบ
    var mixNote = R.mixed ? '<div class="result-mixnote" data-testid="result-mixnote">' +
      '<h2 class="result-mixnote-title">' + display(D.ending.mixedTitle) + '</h2>' +
      '<p>' + phrases(D.ending.mixedText) + '</p></div>' : '';
    var hero = '<header class="result-hero" style="' + branchVars(R.primary) + '">' +
      '<div class="result-hero-bg" aria-hidden="true">' + mediaHTML('city-cover', { variant: 'backdrop', tone: 'color', silent: true }) + '</div>' +
      '<p class="result-kicker">' + esc(D.ending.title) + '</p>' +
      // T25 ฟีดแบ็กอาจารย์: ภาพบุคลิกของผู้เล่นขึ้นก่อนและเด่นที่สุด แล้วค่อยตามด้วยชื่อผล บทนำฉากจบ และรายละเอียดสาขา
      '<div class="result-chars' + (R.mixed ? ' is-pair' : '') + '">' + chars + '</div>' +
      '<p class="result-youare" data-testid="result-youare">' + esc(youAre) + '</p>' +
      '<h1 class="result-name" id="result-name" data-testid="result-name">' + display(R.name) + '</h1>' +
      mix +
      // จานสี 11 หยด = สีที่คืนให้เมืองทีละฉาก (สไลด์ 13) หยดละสี + สัญลักษณ์ ไม่มีคะแนน/ชื่อสาขา (บรีฟ: ส่วนคะแนน "ไม่ต้องโชว์ให้น้อง ๆ เห็น")
      // มีที่นี่ที่เดียว (เคยมีหัวข้อ "สรุปคำตอบของเธอ" ซ้ำอีกชุดท้ายหน้า ตัดออกเพราะบรีฟไม่มีหัวข้อนี้) + ปุ่มบันทึก/แชร์ อยู่ในจอแรก
      '<div class="result-hero-drops" aria-hidden="true">' + SCORED.map(function (id) { return dropSVG(S.answers[id], 'drop--lg'); }).join('') + '</div>' +
      '<div class="result-hero-actions">' +
        '<button type="button" class="btn btn-ghost btn-sm" data-action="save-card" data-testid="btn-save-card-top">' + icon('download') + esc(D.ui.saveCard) + '</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-action="share" data-testid="btn-share-top">' + icon('share') + esc(D.ui.share) + '</button>' +
      '</div></header>' +
      // บทนำฉากจบจากบรีฟ (คำต่อคำ) — ย้ายมาอยู่ใต้ภาพบุคลิก ก่อนการ์ดรายละเอียดสาขา
      '<p class="result-intro" data-testid="result-intro">' + phrases(D.ending.intro) + '</p>';
    var cards = codes.map(function (c) {
      var b = D.branches[c];
      return '<article class="branch-card" style="' + branchVars(c) + '" data-testid="branch-card" data-symbol="' + b.symbol + '">' +
        (R.mixed ? '<h2 class="branch-name">' + glyphSVG(c) + display(E.resultNameOf(c)) + '</h2>' : '') +
        '<p class="branch-story">' + display(b.story) + '</p>' +
        careersHTML(R.careers[c]) + '</article>';
    }).join('');
    // อาชีพบนหน้าผลมาจากสาขาในผลลัพธ์เท่านั้น (บรีฟกติกาข้อ 6) — ย่านที่แวะแต่ไม่ใช่สาขาในผลลัพธ์ (R.explored)
    // ไม่แสดงบนหน้าผล ข้อมูลยังเข้าชีต (district1/2 + อาชีพที่เลือก) และดูได้ในแผงทดสอบ ?debug=1
    var signup = C.signupUrl
      ? '<a class="btn btn-primary btn-xl" data-action="signup" data-testid="btn-signup" href="' + esc(C.signupUrl) + '" target="_blank" rel="noopener">' + esc(D.ending.ctaLabel) + icon('external') + '<span class="sr-only"> ' + esc(UI_EXTRA.newTab) + '</span></a>'
      : '<a class="btn btn-primary btn-xl" data-action="signup" data-testid="btn-signup" href="#">' + esc(D.ending.ctaLabel) + icon('arrow') + '</a>';
    var final = '<section class="final" data-testid="final">' +
      '<span class="orb orb--lg" aria-hidden="true"></span>' +
      '<p class="final-text">' + phrases(D.ending.finalText) + '</p>' + signup +
      '<p class="final-cta-text">' + phrases(D.ending.ctaText) + '</p></section>';
    var actions = '<div class="result-actions">' +
      '<button type="button" class="btn btn-text" data-action="save-card" data-testid="btn-save-card">' + icon('download') + esc(D.ui.saveCard) + '</button>' +
      '<button type="button" class="btn btn-text" data-action="share" data-testid="btn-share">' + icon('share') + esc(D.ui.share) + '</button>' +
      '<span class="row-break" aria-hidden="true"></span>' +
      confirmBtnHTML('btn-text', 'play-again', 'btn-play-again', D.ui.playAgain, UI_EXTRA.confirmClear, 'replay') + '</div>';
    var preview = PREVIEW ? '<div class="preview-bar" data-testid="preview-bar"><span>' + esc(UI_EXTRA.previewBar) + '</span><a href="' + esc(baseHref()) + '">' + esc(UI_EXTRA.previewExit) + '</a></div>' : '';
    return preview + '<section class="screen result" data-testid="screen-result" data-mixed="' + (R.mixed ? '1' : '0') + '">' + hero +
      '<div class="result-wrap' + (R.mixed ? ' result-wrap--pair' : '') + '">' + mixNote + '<div class="branch-grid">' + cards + '</div>' + studyHTML(codes) + '</div>' +
      '<div class="result-wrap">' + final + actions + '</div></section>';
  }
  function renderResult() {
    cancelPending();
    view = 'result';
    setView('result');
    setPlayerGlow();
    var R = E.computeResult(S.answers);
    stage.innerHTML = resultHTML(R);
    updateProgress(true);
    var nick = nickname();
    afterRender('#result-name', (nick ? nick + ' ' : '') + D.ui.youAre + ' ' + R.name);
    if (!PREVIEW) {
      maybeSubmit(R);
      track('result', { result_primary: R.primary, result_secondary: R.secondary || '', result_mixed: R.mixed ? 'yes' : 'no' });
    }
  }

  /* ===================================================================
   * ส่งข้อมูล (Google Apps Script ฯลฯ) — ไม่บล็อกหน้าผลลัพธ์
   * =================================================================== */
  function endpoint() { return String(C.submitEndpoint || '').trim(); }
  function post(row) {
    if (!window.fetch) return Promise.reject(new Error('no fetch'));
    return fetch(endpoint(), {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(row),
      keepalive: true
    });
  }
  function queueOutbox(row) {
    var box = readJSON(OUTBOX_KEY);
    if (!Array.isArray(box)) box = [];
    if (!box.some(function (r) { return r && r.session_id === row.session_id; })) box.push(row);
    writeJSON(OUTBOX_KEY, box.slice(-20));
  }
  function maybeSubmit(R) {
    if (S.submitted || !endpoint()) return;
    var start = Date.parse(S.startedAt);
    var end = Date.parse(S.finishedAt || iso());
    var row;
    try {
      row = E.buildSubmission({
        answers: S.answers,
        passport: S.passport,
        result: R,
        sessionId: (DEBUG ? 'debug-' : '') + S.sessionId,
        submittedAt: iso(),
        durationSec: isFinite(start) && isFinite(end) ? Math.max(0, Math.round((end - start) / 1000)) : ''
      });
    } catch (e) { return; }
    S.submitted = true;
    save();
    post(row).then(function () { track('submit', { status: 'sent' }); }, function () {
      queueOutbox(row);
      track('submit', { status: 'queued' });
    });
  }
  function flushOutbox() {
    if (!endpoint()) return;
    var box = readJSON(OUTBOX_KEY);
    if (!Array.isArray(box) || !box.length) return;
    writeJSON(OUTBOX_KEY, []);
    var failed = [];
    box.reduce(function (p, row) {
      return p.then(function () { return post(row).catch(function () { failed.push(row); }); });
    }, Promise.resolve()).then(function () {
      if (failed.length) failed.forEach(queueOutbox);
    });
  }
  function track(ev, data) {
    try {
      if (!window.dataLayer || typeof window.dataLayer.push !== 'function') return;
      var o = { event: 'ic_' + ev };
      if (data) Object.keys(data).forEach(function (k) { o[k] = data[k]; });
      window.dataLayer.push(o);
    } catch (e) { /* ignore */ }
  }

  /* ===================================================================
   * การ์ดผลลัพธ์ 1080×1920 (สตอรี่ IG / LINE)
   * =================================================================== */
  var cardBusy = false;
  var FONT_SANS = '"IBM Plex Sans Thai", "Noto Sans Thai", "Leelawadee UI", "Thonburi", sans-serif';
  var FONT_DISPLAY = '"Trirong", ' + FONT_SANS;
  var FONT_BRAND = '"Cormorant Garamond", ' + FONT_DISPLAY;

  function fontsReady() {
    var jobs = [];
    if (document.fonts && document.fonts.load) {
      ['400 96px "Trirong"', '500 56px "Cormorant Garamond"', '400 32px "IBM Plex Sans Thai"', '500 32px "IBM Plex Sans Thai"', '600 32px "IBM Plex Sans Thai"'].forEach(function (f) {
        jobs.push(document.fonts.load(f, 'กขค Aa').catch(function () { return null; }));
      });
      jobs.push(document.fonts.ready);
    }
    return Promise.race([Promise.all(jobs), wait(3500)]);
  }
  /** คำสำหรับตัดบรรทัดบนการ์ด: คำใน KEEP_WORDS เป็นก้อนเดียว ที่เหลือแบ่งด้วย Intl.Segmenter (ถ้ามี) */
  function segments(text) {
    var out = [];
    String(text).split(KEEP_RE).forEach(function (part, i) {
      if (!part) return;
      if (i % 2 === 1) out.push(part); else out.push.apply(out, segmentsRaw(part));
    });
    return out;
  }
  function segmentsRaw(text) {
    try {
      if (window.Intl && Intl.Segmenter) {
        var seg = new Intl.Segmenter('th', { granularity: 'word' });
        var out = [];
        var it = seg.segment(text)[Symbol.iterator]();
        for (var s = it.next(); !s.done; s = it.next()) out.push(s.value.segment);
        return out;
      }
    } catch (e) { /* ignore */ }
    return text.split(/(\s+)/);
  }
  function wrapText(x, text, maxW) {
    // ไม้ยมก (ๆ) ต้องติดกับคำหน้าเสมอ ไม่ขึ้นต้นบรรทัดใหม่
    var words = [];
    segments(thai(text)).forEach(function (w) {
      if (words.length && /^[\u00A0ๆ]/.test(w)) words[words.length - 1] += w; else words.push(w);
    });
    var lines = [];
    var line = '';
    words.forEach(function (w) {
      var test = line + w;
      if (line && x.measureText(test).width > maxW) {
        lines.push(line.trim());
        line = w.replace(/^\s+/, '');
      } else line = test;
    });
    if (line.trim()) lines.push(line.trim());
    return lines;
  }
  /**
   * ตัดบรรทัดแบบถ่วงความยาว (ชื่อผลลัพธ์บนการ์ด): จำนวนบรรทัดเท่าเดิม แต่หาความกว้างที่แคบที่สุดที่ยังได้จำนวนนั้น
   * บรรทัดจึงยาวใกล้กัน ไม่เหลือคำเดียวค้างบรรทัดสุดท้าย (เช่น "นักวาดโลก / ของเกม" ไม่ใช่ "นักวาดโลกของ / เกม") ตรงกับหน้าเว็บ
   */
  function balancedWrap(x, text, maxW) {
    var lines = wrapText(x, text, maxW);
    if (lines.length < 2) return lines;
    var lo = 0;
    var hi = maxW;
    for (var i = 0; i < 14; i++) {
      var mid = (lo + hi) / 2;
      if (wrapText(x, text, mid).length <= lines.length) hi = mid; else lo = mid;
    }
    return wrapText(x, text, Math.ceil(hi) + 1);
  }
  function drawContain(x, im, cx, top, w, h) {
    var r = Math.min(w / im.naturalWidth, h / im.naturalHeight);
    var dw = im.naturalWidth * r;
    var dh = im.naturalHeight * r;
    x.drawImage(im, cx - dw / 2, top + (h - dh), dw, dh);
  }
  function drawCoverImg(x, im, w, h) {
    var r = Math.max(w / im.naturalWidth, h / im.naturalHeight);
    var dw = im.naturalWidth * r;
    var dh = im.naturalHeight * r;
    x.drawImage(im, (w - dw) / 2, (h - dh) / 2, dw, dh);
  }
  /** หยดสีบนการ์ด — code = สาขา (หยดเต็ม + สัญลักษณ์สีเข้มข้างใน) / ไม่มี = หยดเส้นว่าง
   *  lit = ตราใหญ่กลางการ์ด: หยดมีแสงเรือง สัญลักษณ์สีอ่อนขอบสีเข้ม (แบบตราบนหน้าผล) */
  var DROP_GLYPH_LIT = { x: 1.68, y: 6.08, s: 0.36 };
  function mixHex(a, b, t) {
    var A = parseInt(String(a).replace('#', ''), 16);
    var B = parseInt(String(b).replace('#', ''), 16);
    var ch = function (n, sh) { return Math.round(((n >> sh) & 255) * t + ((B >> sh) & 255) * (1 - t)); };
    return 'rgb(' + ch(A, 16) + ',' + ch(A, 8) + ',' + ch(A, 0) + ')';
  }
  function drawDrop(x, cx, cy, s, code, lit) {
    var b = code && D.branches[code];
    x.save();
    x.translate(cx - 6 * s, cy - 8 * s);
    x.scale(s, s);
    var p = new Path2D(DROP_PATH);
    if (b) {
      if (lit) { x.save(); x.shadowColor = rgba(b.color, 0.55); x.shadowBlur = s * 2.4; }
      x.fillStyle = b.color;
      x.fill(p);
      if (lit) x.restore();
      if (!lit) { x.save(); x.lineCap = 'round'; x.lineWidth = 0.7; x.strokeStyle = 'rgba(255,255,255,0.55)'; x.stroke(new Path2D(DROP_SHINE)); x.restore(); }
      var g = glyphOf(code);
      if (g) {
        // ตราใหญ่: สัญลักษณ์เล็กลงและอยู่กลางกระเปาะ (6, 10.4) ทุกมุมอยู่ในหยด ไม่ล้นขอบหยดเหมือนหยดเล็ก
        var G = lit ? DROP_GLYPH_LIT : DROP_GLYPH;
        x.translate(G.x, G.y); x.scale(G.s, G.s);
        var gp = new Path2D(g);
        if (lit) {
          // ตราใหญ่: เหลี่ยมคริสตัลสีอ่อน + ขอบสีเข้มของสาขา (ขอบ ≥ 4.8:1 กับหยด) ไม่ใช่รูดำกลางหยด
          x.lineJoin = 'round'; x.lineWidth = 1.5; x.strokeStyle = b.colorInk; x.stroke(gp);
          x.fillStyle = mixHex(b.color, '#FFFFFF', 0.52); x.fill(gp, 'evenodd');
        } else {
          // หยดเล็ก: แบบเดียวกับหยดบนหน้าเว็บ — คริสตัลสีอ่อนขอบเข้ม
          // T26: ไอคอนของสาขาสีขาว ขอบเข้มบาง ๆ (แบบเดียวกับหยดบนหน้าเว็บ)
          x.lineJoin = 'round'; x.lineWidth = 1.2; x.strokeStyle = b.colorInk; x.stroke(gp);
          x.fillStyle = 'rgba(255,255,255,0.96)'; x.fill(gp, 'evenodd');
        }
      }
    } else { x.lineWidth = 1.2 / s * 2; x.strokeStyle = 'rgba(220,230,250,0.4)'; x.stroke(p); }
    x.restore();
  }
  /** สัญลักษณ์ของสาขาบนการ์ด ขนาด size px กึ่งกลางที่ (cx, cy) */
  function drawGlyph(x, code, cx, cy, size, color) {
    var g = glyphOf(code, size >= 28 ? 'fine' : 'bold');
    if (!g) return;
    x.save();
    x.translate(cx - size / 2, cy - size / 2);
    x.scale(size / 24, size / 24);
    x.fillStyle = color || D.branches[code].color;
    x.fill(new Path2D(g), 'evenodd');
    x.restore();
  }
  /* มงกุฎคริสตัลหลังตรา — รูปทรงเดียวกับ assets/theme/crystal-halo.svg (กรอบ 240 รัศมีใน 74) วาดด้วยโค้ด
   * (วาดไฟล์ SVG ลง canvas ตอนเปิดแบบ file:// จะทำให้บันทึกรูปไม่ได้) */
  var CROWN = { len: [44, 18, 30, 18], w0: [4.1, 2.3, 3.3, 2.3], w1: [7.5, 4.2, 6, 4.2], a: [0.62, 0.4, 0.48, 0.4] };
  function drawCrown(x, cx, cy, r, color) {
    var k = r / 120;
    x.save();
    x.translate(cx, cy);
    x.scale(k, k);
    var glow = x.createRadialGradient(0, 0, 0, 0, 0, 118);
    glow.addColorStop(0, rgba(color, 0.34)); glow.addColorStop(0.62, rgba(color, 0.1)); glow.addColorStop(1, rgba(color, 0));
    x.fillStyle = glow;
    x.beginPath(); x.arc(0, 0, 118, 0, Math.PI * 2); x.fill();
    x.lineWidth = 0.8; x.strokeStyle = 'rgba(255,255,255,0.26)';
    x.beginPath(); x.arc(0, 0, 76, 0, Math.PI * 2); x.stroke();
    x.lineWidth = 0.6; x.strokeStyle = 'rgba(255,255,255,0.12)';
    x.beginPath(); x.arc(0, 0, 70, 0, Math.PI * 2); x.stroke();
    for (var i = 0; i < 16; i++) {
      var j = i % 4;
      var L = CROWN.len[j];
      var m = 74 + L * 0.68;
      x.save();
      x.rotate(i * Math.PI / 8);
      x.fillStyle = 'rgba(255,255,255,' + CROWN.a[j] + ')';
      x.beginPath(); x.moveTo(-CROWN.w0[j], -74); x.lineTo(-CROWN.w1[j], -m); x.lineTo(0, -74 - L); x.lineTo(0, -74); x.closePath(); x.fill();
      x.fillStyle = 'rgba(201,214,242,' + (CROWN.a[j] / 2) + ')';
      x.beginPath(); x.moveTo(0, -74); x.lineTo(0, -74 - L); x.lineTo(CROWN.w1[j], -m); x.lineTo(CROWN.w0[j], -74); x.closePath(); x.fill();
      x.lineWidth = 0.6; x.strokeStyle = 'rgba(255,255,255,0.8)';
      x.beginPath(); x.moveTo(0, -74); x.lineTo(0, -74 - L); x.stroke();
      x.restore();
    }
    for (var d = 0; d < 32; d++) {
      if (d % 2 === 0) continue;
      var an = d * Math.PI / 16;
      x.fillStyle = 'rgba(255,255,255,0.35)';
      x.beginPath(); x.arc(Math.sin(an) * 82, -Math.cos(an) * 82, 1.1, 0, Math.PI * 2); x.fill();
    }
    x.restore();
  }
  function drawEmblem(x, cx, cy, size, code, pair) {
    // คู่: มงกุฎเล็กลงเล็กน้อย คริสตัลสองวงไม่ทับกันตรงกลาง (ระยะห่างศูนย์กลาง 450)
    drawCrown(x, cx, cy, size * (pair ? 0.52 : 0.6), D.branches[code].color);
    if (window.IC_ART) {
      // T25: ภาพบุคลิกของผลลัพธ์ (ชุดเดียวกับหน้าเว็บ) กลางมงกุฎคริสตัล
      var h = size * 1.12, k = h / 500;
      x.save(); x.translate(cx - 200 * k, cy - h * 0.56); x.scale(k, k);
      window.IC_ART.toCanvas(x, window.IC_ART.persona(code, D.branches[code].color));
      x.restore();
      return;
    }
    drawDrop(x, cx, cy - size * 0.02, size / 26, code, true);
  }
  /* ม่านออโรราสีตอนจบ (สีเดียวกับหน้าผล: IC_LOOK_PALETTE stops) — ม่านแนวตั้งตามเส้นคลื่น วาดแบบ screen */
  function drawCardAurora(x, W, top, codes) {
    var P = window.IC_LOOK_PALETTE || {};
    var st = function (c) { return (P[c] && P[c].stops) || [D.branches[c].color, D.branches[c].color]; };
    var a = st(codes[0]);
    var cols = codes[1] ? [a[1], st(codes[1])[1], a[0]] : [a[1], a[0], a[1]];
    var bands = [
      { y: top + 330, amp: 60, f: 1.3, ph: 0.4, h: 300, c: cols[0], al: 0.5 },
      { y: top + 430, amp: 46, f: 1.9, ph: 2.1, h: 230, c: cols[1], al: 0.42 },
      { y: top + 250, amp: 40, f: 2.4, ph: 4.0, h: 200, c: cols[2], al: 0.3 }
    ];
    var rnd = prng(23);
    x.save();
    x.globalCompositeOperation = 'screen';
    bands.forEach(function (bd) {
      for (var px = -4; px < W + 4; px += 4) {
        var t = px / W;
        var yb = bd.y + Math.sin(t * Math.PI * bd.f + bd.ph) * bd.amp + Math.sin(t * Math.PI * bd.f * 2.7 + bd.ph * 1.7) * bd.amp * 0.35;
        var hh = bd.h * (0.55 + 0.45 * Math.abs(Math.sin(t * 23 + bd.ph))) * (0.85 + rnd() * 0.3);
        var g = x.createLinearGradient(0, yb, 0, yb - hh);
        g.addColorStop(0, rgba(bd.c, 0));
        g.addColorStop(0.06, rgba(bd.c, bd.al));
        g.addColorStop(0.35, rgba(bd.c, bd.al * 0.55));
        g.addColorStop(1, rgba(bd.c, 0));
        x.fillStyle = g;
        x.fillRect(px, yb - hh, 4, hh);
      }
    });
    x.restore();
  }
  /** ผสมสีแบบ hex → hex (a × t + b × (1 − t)) สำหรับใช้กับ rgba() */
  function mixToHex(a, b, t) {
    var A = parseInt(String(a).replace('#', ''), 16), B = parseInt(String(b).replace('#', ''), 16);
    var ch = function (sh) { return Math.round(((A >> sh) & 255) * t + ((B >> sh) & 255) * (1 - t)); };
    return '#' + ((1 << 24) + (ch(16) << 16) + (ch(8) << 8) + ch(0)).toString(16).slice(1);
  }
  function drawCardSkyline(x, W, H, bandH) {
    var vbW = Math.round(200 * W / bandH);
    var L = cityLayout(vbW, WINDOWS);
    var S = cityShapes(L);
    var s = bandH / L.H;
    var ox = (W - vbW * s) / 2;
    var oy = H - bandH;
    var colors = windowColors();
    var last = lastAnswerColor() || '#CFE0FF';
    x.save();
    x.translate(ox, oy);
    x.scale(s, s);
    x.fillStyle = 'rgba(27,37,82,0.75)';
    S.far.forEach(function (d) { x.fill(new Path2D(d)); });
    S.glow.forEach(function (g) {
      x.save(); x.translate(g.cx, g.cy); x.scale(1, g.ry / g.rx);
      var rg = x.createRadialGradient(0, 0, 0, 0, 0, g.rx);
      rg.addColorStop(0, rgba(mixToHex(last, '#BFD3FF', 0.3), 0.32)); rg.addColorStop(1, rgba('#BFD3FF', 0));
      x.fillStyle = rg; x.beginPath(); x.arc(0, 0, g.rx, 0, Math.PI * 2); x.fill(); x.restore();
    });
    var cryFill = function (top, bottom) {
      var lg = x.createLinearGradient(0, top, 0, bottom);
      lg.addColorStop(0, rgba(mixToHex(last, '#EEF4FF', 0.22), 0.95)); lg.addColorStop(0.5, rgba(mixToHex(last, '#A9C0F2', 0.3), 0.5)); lg.addColorStop(1, rgba('#7F9BDB', 0.06));
      return lg;
    };
    S.cry.forEach(function (c) { x.fillStyle = cryFill(c.top, L.H); x.fill(new Path2D(c.d)); });
    x.strokeStyle = 'rgba(240,246,255,0.5)'; x.lineWidth = 0.8;
    S.cryFacet.forEach(function (d) { x.stroke(new Path2D(d)); });
    var mg = x.createLinearGradient(0, L.H * 0.12, 0, L.H);
    mg.addColorStop(0, '#19214A'); mg.addColorStop(0.55, '#0A0F26'); mg.addColorStop(1, '#05081A');
    x.fillStyle = mg;
    S.mid.forEach(function (d) { x.fill(new Path2D(d)); });
    S.crown.forEach(function (d) { var p2 = new Path2D(d); x.fillStyle = cryFill(0, L.H * 0.6); x.fill(p2); });
    S.crownFacet.forEach(function (d) { x.stroke(new Path2D(d)); });
    x.save(); x.shadowColor = 'rgba(255,205,130,0.6)'; x.shadowBlur = 6; x.fillStyle = 'rgba(255,214,150,0.42)'; x.fill(new Path2D(S.door)); x.restore();
    S.orbs.forEach(function (o) {
      x.save(); x.shadowColor = '#FFD99C'; x.shadowBlur = 6; x.fillStyle = '#FFE7BD';
      x.beginPath(); x.arc(o.x, o.y, o.r, 0, Math.PI * 2); x.fill(); x.restore();
    });
    L.windows.forEach(function (o, i) {
      var c = colors[i];
      var wp = new Path2D(S.win[i]);
      if (c) { x.save(); x.shadowColor = c; x.shadowBlur = 10; x.fillStyle = c; x.fill(wp); x.restore(); }
      else { x.fillStyle = '#141C3D'; x.fill(wp); }
    });
    x.restore();
  }
  function drawCard(cv, R, imgs) {
    var x = cv.getContext('2d');
    var W = cv.width;
    var H = cv.height;
    var prim = D.branches[R.primary];
    var codes = R.branches;
    var nick = nickname();
    var skyH = 250;

    x.fillStyle = '#05070F';
    x.fillRect(0, 0, W, H);

    // ฉากเมืองสีเต็มด้านบน (หรือท้องฟ้าสำรอง)
    var topH = 1150;
    if (imgs['city-cover']) {
      x.save(); x.globalAlpha = 0.7; drawCoverImg(x, imgs['city-cover'], W, topH); x.restore();
    } else {
      var sg = x.createLinearGradient(0, 0, 0, topH);
      sg.addColorStop(0, '#05070F'); sg.addColorStop(1, '#18213F');
      x.fillStyle = sg; x.fillRect(0, 0, W, topH);
      var rnd = prng(7);
      for (var i = 0; i < 70; i++) {
        x.fillStyle = 'rgba(220,230,250,' + (0.2 + rnd() * 0.5).toFixed(2) + ')';
        x.beginPath(); x.arc(rnd() * W, rnd() * topH * 0.7, 0.8 + rnd() * 1.6, 0, Math.PI * 2); x.fill();
      }
    }
    drawCardAurora(x, W, 0, codes);
    var fade = x.createLinearGradient(0, 0, 0, topH);
    fade.addColorStop(0, 'rgba(5,7,15,0.6)');
    fade.addColorStop(0.3, 'rgba(5,7,15,0.15)');
    fade.addColorStop(0.72, 'rgba(5,7,15,0.7)');
    fade.addColorStop(1, 'rgba(5,7,15,1)');
    x.fillStyle = fade;
    x.fillRect(0, 0, W, topH);

    x.textAlign = 'center';
    x.textBaseline = 'alphabetic';
    x.fillStyle = '#ECF0F8';
    x.font = '500 64px ' + FONT_BRAND;
    x.fillText(D.meta.cityName, W / 2, 140);
    x.fillStyle = 'rgba(236,240,248,0.84)';
    x.font = '400 34px ' + FONT_SANS;
    x.fillText(D.meta.tagline, W / 2, 196);

    // ข้อความด้านล่าง — วัดความสูงก่อนเพื่อจัดพื้นที่ตัวละคร
    x.font = '400 104px ' + FONT_DISPLAY;
    var nameSize = 104;
    var nameLines = balancedWrap(x, R.name, 940);
    if (nameLines.length > 2) {
      nameSize = 84;
      x.font = '400 84px ' + FONT_DISPLAY;
      nameLines = balancedWrap(x, R.name, 960);
    }
    var nameLH = Math.round(nameSize * 1.32);
    var majors = codes.map(function (c) { return D.ending.studyPrefix + ' ' + D.branches[c].major; });
    var blockH = 56 + nameLines.length * nameLH + (R.mixed ? 64 : 0) + 96 + 44 + majors.length * 52 + 46;
    var textTop = H - skyH - 40 - blockH;
    var charTop = 240;
    var charH = Math.max(380, textTop - charTop - 30);

    // แสงสีของสาขาด้านหลังตัวละคร
    var hx = W / 2;
    var hy = charTop + charH * 0.58;
    var halo = x.createRadialGradient(hx, hy, 10, hx, hy, Math.min(520, charH * 0.75));
    halo.addColorStop(0, rgba(prim.color, 0.2));
    halo.addColorStop(1, rgba(prim.color, 0));
    x.fillStyle = halo;
    x.fillRect(0, 0, W, H);

    if (codes.length === 1) {
      var im = imgs['result-' + codes[0]];
      if (im) drawContain(x, im, W / 2, charTop, Math.round(charH * 0.8), charH);
      else drawEmblem(x, W / 2, charTop + charH / 2, Math.min(charH * 0.82, 620), codes[0]);
    } else {
      codes.forEach(function (c, k) {
        var im2 = imgs['result-' + c];
        var cx = W / 2 + (k === 0 ? -225 : 225);
        var h2 = Math.round(charH * 0.86);
        if (im2) drawContain(x, im2, cx, charTop + (charH - h2), Math.round(h2 * 0.8), h2);
        else drawEmblem(x, cx, charTop + charH * 0.55, Math.min(h2 * 0.8, 420), c, true);
      });
    }

    var y = textTop + 44;
    x.fillStyle = '#ECF0F8';
    x.font = '500 42px ' + FONT_SANS;
    x.fillText(nick ? nick + ' ' + D.ui.youAre : D.ui.youAre, W / 2, y);
    y += 12;
    x.fillStyle = prim.color;
    x.font = '400 ' + nameSize + 'px ' + FONT_DISPLAY;
    nameLines.forEach(function (ln) { y += nameLH; x.fillText(ln, W / 2, y - Math.round(nameSize * 0.18)); });

    if (R.mixed) {
      y += 60;
      var A = D.branches[R.primary];
      var B = D.branches[R.secondary];
      var nameA = E.resultNameOf(R.primary);
      var nameB = E.resultNameOf(R.secondary);
      var fs = 34;
      var pre = D.ui.mixedOf + ' ';
      var sepX = ' × ';
      var wPre, wA, wS, wB, gw, total;
      var measure = function () {
        x.font = '500 ' + fs + 'px ' + FONT_SANS;
        gw = Math.round(fs * 0.78) + 10; // สัญลักษณ์ + ช่องว่างหน้าชื่อ
        wPre = x.measureText(pre).width; wA = x.measureText(nameA).width; wS = x.measureText(sepX).width; wB = x.measureText(nameB).width;
        total = wPre + gw + wA + wS + gw + wB;
      };
      measure();
      if (total > W - 80) { fs = 32; measure(); }
      var gy = y - Math.round(fs * 0.36);
      var gs = gw - 10;
      var sx = (W - total) / 2;
      x.textAlign = 'left';
      x.fillStyle = '#ECF0F8'; x.fillText(pre, sx, y); sx += wPre;
      drawGlyph(x, R.primary, sx + gs / 2, gy, gs); sx += gw;
      x.fillStyle = A.color; x.fillText(nameA, sx, y); sx += wA;
      x.fillStyle = 'rgba(236,240,248,0.7)'; x.fillText(sepX, sx, y); sx += wS;
      drawGlyph(x, R.secondary, sx + gs / 2, gy, gs); sx += gw;
      x.fillStyle = B.color; x.fillText(nameB, sx, y);
      x.textAlign = 'center';
    }

    // จานสี 11 หยด
    y += 76;
    var ds = 3.2;
    var gap = 50;
    var startX = W / 2 - (gap * (TOTAL - 1)) / 2;
    SCORED.forEach(function (id, k) {
      var c = S.answers[id];
      drawDrop(x, startX + k * gap, y - 20, ds, c && D.branches[c] ? c : null);
    });

    // เรียนได้ที่
    y += 74;
    x.fillStyle = 'rgba(167,178,202,1)';
    x.font = '400 34px ' + FONT_SANS;
    x.fillText(D.ending.studyLabel, W / 2, y);
    x.fillStyle = '#ECF0F8';
    x.font = '600 38px ' + FONT_SANS;
    // สัญลักษณ์ + ชื่อสาขา (ตรงกับหยดสีด้านบน)
    majors.forEach(function (m, k) {
      y += 52;
      var gsz = 28;
      var tw = x.measureText(m).width;
      var left = W / 2 - (gsz + 14 + tw) / 2;
      drawGlyph(x, codes[k], left + gsz / 2, y - 13, gsz);
      x.textAlign = 'left';
      x.fillStyle = '#ECF0F8';
      x.fillText(m, left + gsz + 14, y);
      x.textAlign = 'center';
    });
    y += 46;
    x.fillStyle = 'rgba(236,240,248,0.8)';
    x.font = '400 34px ' + FONT_SANS;
    x.fillText(D.meta.faculty, W / 2, y);

    // เส้นขอบฟ้าเมืองที่ไฟติดตามคำตอบ
    var gb = x.createLinearGradient(0, H - skyH - 60, 0, H);
    gb.addColorStop(0, 'rgba(120,140,200,0)');
    gb.addColorStop(1, 'rgba(120,140,200,0.16)');
    x.fillStyle = gb;
    x.fillRect(0, H - skyH - 60, W, skyH + 60);
    drawCardSkyline(x, W, H, skyH);

    // โลโก้ หรือที่อยู่เว็บด้านล่างสุด
    var logo = imgs['logo-sdm'];
    if (logo) {
      var lh = 60;
      var lw = lh * logo.naturalWidth / logo.naturalHeight;
      x.drawImage(logo, (W - lw) / 2, H - 92, lw, lh);
    } else {
      var host = shareHost();
      if (host) {
        x.fillStyle = 'rgba(236,240,248,0.8)';
        x.font = '500 32px ' + FONT_SANS;
        x.fillText(host, W / 2, H - 40);
      }
    }
  }
  function toBlob(cv) {
    return new Promise(function (resolve, reject) {
      try {
        cv.toBlob(function (b) { if (b) resolve(b); else reject(new Error('empty')); }, 'image/png');
      } catch (e) { reject(e); }
    });
  }
  function downloadBlob(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
  }
  function saveCard() {
    if (cardBusy) return;
    cardBusy = true;
    toast(UI_EXTRA.cardSaving);
    var R = E.computeResult(S.answers);
    var keys = ['city-cover', 'logo-sdm'].concat(R.branches.map(function (c) { return 'result-' + c; }));
    var make = function (imgs) {
      var cv = document.createElement('canvas');
      cv.width = 1080;
      cv.height = 1920;
      drawCard(cv, R, imgs);
      return toBlob(cv);
    };
    fontsReady().then(function () {
      return Promise.all(keys.map(loadImg));
    }).then(function (list) {
      var imgs = {};
      keys.forEach(function (k, i) { if (list[i]) imgs[k] = list[i]; });
      // file:// ทำให้ canvas "ปนเปื้อน" ถ้าวาดรูปลงไป → ลองใหม่แบบไม่ใส่รูป
      return make(imgs).catch(function () { return make({}); });
    }).then(function (blob) {
      downloadBlob(blob, UI_EXTRA.cardFile);
      toast(UI_EXTRA.cardSaved);
      track('save_card');
    }).catch(function () {
      toast(UI_EXTRA.cardFailed);
    }).then(function () { cardBusy = false; });
  }

  /* ===================================================================
   * แชร์ / ป้ายแจ้งเตือน
   * =================================================================== */
  function baseHref() { return window.location.pathname.split('/').pop() || './'; }
  function shareLink() {
    if (C.shareUrl) return C.shareUrl;
    var p = window.location.protocol;
    if (p === 'http:' || p === 'https:') return window.location.origin + window.location.pathname;
    return '';
  }
  function shareHost() {
    var u = shareLink();
    return u ? u.replace(/^https?:\/\//, '').replace(/\/(index\.html)?$/, '') : '';
  }
  function share() {
    var R = E.computeResult(S.answers);
    var text = fmt(UI_EXTRA.shareText, { name: R.name, title: D.meta.title });
    var url = shareLink();
    track('share', { method: navigator.share ? 'native' : 'copy' });
    if (navigator.share) {
      var data = { title: D.meta.title, text: text };
      if (url) data.url = url;
      navigator.share(data).catch(function (err) {
        if (!err || err.name !== 'AbortError') copyText(text + (url ? ' ' + url : ''), !!url);
      });
      return;
    }
    copyText(text + (url ? ' ' + url : ''), !!url);
  }
  /** hasUrl = ข้อความที่คัดลอกมีลิงก์ด้วยไหม (เปิดจากไฟล์ในเครื่องและยังไม่ตั้ง shareUrl จะไม่มีลิงก์) */
  function copyText(t, hasUrl) {
    // ป้ายแจ้งต้องตรงกับของที่คัดลอกจริง: มีลิงก์ / ข้อความอย่างเดียว (เปิดจาก file:// และยังไม่ตั้ง shareUrl)
    var okMsg = hasUrl ? D.ui.copied : UI_EXTRA.copiedText;
    var failMsg = hasUrl ? UI_EXTRA.shareFailed : UI_EXTRA.shareFailedNoLink;
    var done = function () { toast(okMsg); };
    var fallback = function () {
      try {
        var ta = document.createElement('textarea');
        ta.value = t;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand('copy');
        ta.remove();
        toast(ok ? okMsg : failMsg);
      } catch (e) { toast(failMsg); }
    };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(done, fallback);
    else fallback();
  }
  var toastTimer = null;
  function toast(msg) {
    var t = document.getElementById('toast');
    if (!t) return;
    t.textContent = thai(msg);
    t.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('is-on'); }, 2600);
  }

  /* ===================================================================
   * พรีวิวผลลัพธ์ ?r=DGA หรือ ?r=DGA,AFX (คำตอบสังเคราะห์ ไม่บันทึก)
   * =================================================================== */
  function parsePreview(v) {
    if (!v) return null;
    var codes = String(v).toUpperCase().split(',').map(function (s) { return s.trim(); }).filter(function (c) { return !!D.branches[c]; });
    if (!codes.length) return null;
    if (codes.length > 1 && codes[1] === codes[0]) codes = [codes[0]];
    return codes.slice(0, 2);
  }
  /** ?r=A → ผลเดี่ยวของ A / ?r=A,B → ผลผสม A นำ B (ห่างพอดี 1 คะแนน จึงเป็นผลผสมทั้ง tieMode 'mixed' และ 'single') */
  function previewState(codes) {
    var a = E.previewAnswers(codes);
    return { seed: 20261110, sessionId: 'preview', startedAt: iso(), answers: a, history: E.flow(a), passport: {}, finishedAt: iso(), submitted: true };
  }

  /* ===================================================================
   * หน้า ?assets=1 — รายการรูปให้เพื่อนที่ทำรูป
   * =================================================================== */
  function assetCardStatus(img, status) {
    var card = img.closest('.asset-item');
    if (!card) return;
    card.setAttribute('data-status', status);
    var badge = card.querySelector('.badge');
    badge.setAttribute('data-status', status);
    badge.textContent = status === 'ok' ? UI_EXTRA.statusOk : UI_EXTRA.statusMissing;
    if (status === 'missing') {
      img.hidden = true;
      var empty = card.querySelector('.asset-empty');
      if (empty) empty.hidden = false;
    }
    updateAssetCounts();
  }
  function updateAssetCounts() {
    var cards = stage.querySelectorAll('.asset-item');
    var ok = 0;
    var per = {};
    cards.forEach(function (c) {
      var t = c.getAttribute('data-tier');
      per[t] = per[t] || { ok: 0, total: 0 };
      per[t].total++;
      if (c.getAttribute('data-status') === 'ok') { ok++; per[t].ok++; }
    });
    var all = stage.querySelector('[data-testid="assets-count"]');
    if (all) all.textContent = fmt(UI_EXTRA.assetsCount, { ok: ok, total: cards.length });
    Object.keys(per).forEach(function (t) {
      var el = stage.querySelector('[data-testid="assets-count-' + t + '"]');
      if (el) el.textContent = fmt(UI_EXTRA.assetsTierCount, { name: UI_EXTRA.tierNames[t], ok: per[t].ok, total: per[t].total });
    });
  }
  function renderAssets() {
    view = 'assets';
    setView('assets');
    document.title = UI_EXTRA.assetsTitle + UI_EXTRA.sep + D.meta.title;
    var keys = Object.keys(D.assets);
    var tiers = [1, 2, 3];
    var pills = tiers.map(function (t) { return '<span class="pill" data-testid="assets-count-' + t + '"></span>'; }).join('');
    var sections = tiers.map(function (t) {
      var list = keys.filter(function (k) { return D.assets[k].tier === t; });
      if (!list.length) return '';
      return '<section class="assets-tier" data-testid="assets-tier-' + t + '">' +
        '<div class="assets-tier-head"><h2>' + esc(fmt(UI_EXTRA.tierHeading, { n: t, name: UI_EXTRA.tierNames[t] })) + '</h2><p>' + esc(UI_EXTRA.tierNotes[t]) + '</p></div>' +
        '<div class="assets-grid">' + list.map(function (k) {
          var a = D.assets[k];
          // รูปฉาก/ย่านบนจอใหญ่: การ์ดข้อความวางทับฝั่งซ้ายราว 45% → บอกคนวาดให้วางของสำคัญไว้ฝั่งขวา
          var guide = /^(scene|district)-/.test(k) ? '<span class="asset-guide' + (k === 'scene-passport' ? ' is-pass' : '') + '" aria-hidden="true"><span>' + esc(UI_EXTRA.overlayGuide) + '</span></span>' : '';
          return '<article class="asset-item" data-testid="asset-item" data-key="' + esc(k) + '" data-tier="' + t + '" data-status="loading">' +
            '<div class="asset-frame"><div class="asset-preview" style="--ar:' + a.w + ' / ' + a.h + ';--arw:' + a.w + ';--arh:' + a.h + '"><img data-check="' + esc(k) + '" src="' + esc(assetUrl(k)) + '" alt="" width="' + a.w + '" height="' + a.h + '" decoding="async">' +
            '<span class="asset-empty" hidden>' + esc(a.file) + '</span>' + guide + '</div></div>' +
            '<div class="asset-meta">' +
              '<div class="asset-row"><span class="asset-file">' + esc(a.file) + '</span>' +
              '<span class="badge" data-status="loading" data-testid="asset-status">' + esc(UI_EXTRA.statusChecking) + '</span></div>' +
              '<div class="asset-row"><span>' + esc(fmt(UI_EXTRA.assetSize, { w: a.w, h: a.h })) + '</span><span class="pill">' + esc(a.group) + '</span></div>' +
              '<p class="asset-use">' + esc(UI_EXTRA.assetUse) + ': ' + esc(a.use) + '</p>' +
              '<p class="asset-brief">' + esc(a.brief) + '</p>' +
            '</div></article>';
        }).join('') + '</div></section>';
    }).join('');
    stage.innerHTML = '<section class="assets-page" data-testid="screen-assets">' +
      '<h1 class="assets-title">' + esc(UI_EXTRA.assetsTitle) + '</h1>' +
      '<p class="assets-intro">' + esc(UI_EXTRA.assetsIntro) + '</p>' +
      '<p class="assets-links"><a class="btn btn-ghost btn-sm" href="' + esc(baseHref() + '?slots=1') + '" data-testid="assets-slots-link">' + esc(UI_EXTRA.slotsLink) + icon('arrow') + '</a></p>' +
      '<div class="assets-summary"><span class="pill" data-testid="assets-count"></span>' + pills + '</div>' +
      sections +
      '<p class="step-actions"><a class="btn btn-ghost" href="' + esc(baseHref()) + '">' + icon('back') + esc(UI_EXTRA.assetsBack) + '</a></p></section>';
    updateAssetCounts();
    afterRender('h1', UI_EXTRA.assetsTitle);
  }

  /* ===================================================================
   * แผงทดสอบ ?debug=1 (ทีมเท่านั้น — โชว์รหัสสาขาได้)
   * =================================================================== */
  var debugEl = null;
  function mountDebug() {
    debugEl = document.createElement('aside');
    debugEl.className = 'debug';
    debugEl.setAttribute('data-testid', 'debug-panel');
    // จอเล็ก/แท็บเล็ตเริ่มแบบพับไว้ จะได้ไม่บังปุ่มของหน้าเว็บ (จอ ≥ 64rem มีที่ว่างด้านขวาเผื่อแผงไว้แล้ว)
    var open = window.innerWidth >= 1024 ? ' open' : '';
    debugEl.innerHTML = '<details' + open + '><summary data-testid="debug-toggle">' + esc(UI_EXTRA.debugTitle) + '</summary>' +
      '<dl class="debug-body" data-testid="debug-body"></dl>' +
      '<div class="debug-actions">' +
        '<button type="button" data-action="debug-random" data-testid="debug-random">' + esc(UI_EXTRA.debugRandom) + '</button>' +
        '<button type="button" data-action="debug-result" data-testid="debug-result">' + esc(UI_EXTRA.debugToResult) + '</button>' +
      '</div></details>';
    document.body.appendChild(debugEl);
    updateDebug();
  }
  function updateDebug() {
    if (!debugEl || !S) return;
    var body = debugEl.querySelector('.debug-body');
    var sc = E.scoreOf(S.answers);
    var n = E.progress(S.answers);
    var scores = D.branchOrder.map(function (c) {
      return '<div style="--c:' + D.branches[c].color + '"><span>' + c + '</span><i style="width:' + Math.max(2, sc[c] / TOTAL * 100) + '%"></i><span>' + sc[c] + '</span></div>';
    }).join('');
    var basisDone = D.rules.districtBasis.every(function (id) { return !!S.answers[id]; });
    var districts = basisDone ? E.districtsFor(S.answers).map(function (c) {
      var idx = S.answers['district:' + c];
      return c + ' ' + esc(E.districtLabelOf(c).name) + (typeof idx === 'number' ? ' → ' + esc(D.districts[c].options[idx].career) : '');
    }).join('<br>') : UI_EXTRA.debugNone;
    var res = UI_EXTRA.debugNone;
    if (n > 0) {
      var R = E.computeResult(S.answers);
      res = esc(R.name) + '<br>' + R.primary + (R.mixed ? ' + ' + R.secondary + ' (' + UI_EXTRA.debugMixed + ')' : '') + ' · gap ' + R.gap;
    }
    body.innerHTML =
      '<dt>' + esc(UI_EXTRA.debugStep) + '</dt><dd data-testid="debug-step">' + esc(view === 'cover' ? 'cover' : topStep()) + ' (' + view + ')</dd>' +
      '<dt>' + esc(fmt(UI_EXTRA.debugScores, { n: n, total: TOTAL })) + '</dt><dd class="debug-scores" data-testid="debug-scores">' + scores + '</dd>' +
      '<dt>' + esc(UI_EXTRA.debugDistricts) + '</dt><dd data-testid="debug-districts">' + districts + '</dd>' +
      '<dt>' + esc(UI_EXTRA.debugResult) + '</dt><dd data-testid="debug-result-value">' + res + '</dd>' +
      '<dt>' + esc(UI_EXTRA.debugSeed) + '</dt><dd>' + esc(String(S.seed)) + ' / ' + esc(String(S.sessionId).slice(0, 8)) + '</dd>';
  }
  function randomFill(keepExisting) {
    var a = keepExisting ? S.answers : {};
    SCORED.forEach(function (id) {
      if (keepExisting && a[id]) return;
      var opts = D.scenes[id].options;
      a[id] = opts[Math.floor(Math.random() * opts.length)].branch;
    });
    Object.keys(a).forEach(function (k) { if (k.indexOf('district:') === 0) delete a[k]; });
    E.districtsFor(a).forEach(function (c) {
      a['district:' + c] = Math.floor(Math.random() * D.districts[c].options.length);
    });
    S.answers = a;
  }
  function debugJump(target) {
    if (PREVIEW) return;
    cancelPending();
    if (debugEl && window.innerWidth < 1024) debugEl.querySelector('details').open = false;
    randomFill(target === 'result');
    var f = E.flow(S.answers);
    S.history = f.slice(0, f.indexOf(target) + 1);
    // บัตรผ่านก่อนขึ้นเวที (passportPosition 'beforeStage'): ฉาก 5.1/5.2 อยู่หลังบัตรผ่าน → ยังไม่มีคำตอบ
    if (target !== 'result') {
      Object.keys(S.answers).forEach(function (k) { if (S.history.indexOf(k) === -1) delete S.answers[k]; });
    }
    if (target === 'result' && !S.finishedAt) S.finishedAt = iso();
    save();
    if (target === 'result') { navFinish(); renderResult(); } else { navPush(S.history.length); renderStep(); }
  }

  /* ===================================================================
   * ยืนยันสองจังหวะก่อนล้างข้อมูล ("เริ่มใหม่ตั้งแต่ต้น" / "เล่นอีกครั้ง" / "ข้ามบัตรผ่าน" หลังกรอกแล้ว) — สไลด์ 11:
   * "เริ่มใหม่ / หยุดกลางทาง: ผู้เล่นต้องรู้ว่าข้อมูลยังอยู่หรือถูกล้าง"
   * กดครั้งแรก ปุ่มเปลี่ยนเป็นข้อความยืนยัน (เช่น "กดอีกครั้งเพื่อล้างคำตอบเดิม") · กดซ้ำภายใน 4 วินาที = ล้างจริง · ไม่กด = กลับเป็นปุ่มเดิม
   * ปุ่มสร้างด้วย confirmBtnHTML(): ข้อความทั้งสองซ้อนกันอยู่แล้ว สลับแค่คลาส .is-armed ขนาดปุ่มจึงไม่เปลี่ยน
   * =================================================================== */
  var CONFIRM_MS = 4000;
  var CONFIRM_MIN_MS = 350; // แตะเบิ้ลเร็ว ๆ ไม่นับเป็นการยืนยัน
  var armed = { el: null, at: 0, timer: null, msg: '' };
  function disarm() {
    clearTimeout(armed.timer);
    var el = armed.el;
    var msg = armed.msg;
    armed = { el: null, at: 0, timer: null, msg: '' };
    if (!el) return;
    el.classList.remove('is-armed');
    el.removeAttribute('data-armed');
    // ปุ่มกลับเป็นข้อความเดิมแล้ว → ไม่ทิ้งคำว่า "กดอีกครั้ง…" ค้างไว้ให้โปรแกรมอ่านหน้าจอ
    unannounce(msg);
  }
  /** true = กดครั้งที่สอง (ทำต่อได้) / false = กดครั้งแรก (ปุ่มเปลี่ยนเป็นข้อความยืนยัน) */
  function confirmPress(el) {
    if (armed.el === el && el.isConnected) {
      if (performance.now() - armed.at < CONFIRM_MIN_MS) return false;
      disarm();
      return true;
    }
    disarm();
    var lbl = el.querySelector('.btn-label-armed');
    var msg = lbl ? lbl.textContent : UI_EXTRA.confirmClear;
    el.classList.add('is-armed');
    el.setAttribute('data-armed', '1');
    armed = { el: el, at: performance.now(), timer: setTimeout(disarm, CONFIRM_MS), msg: msg };
    announce(msg);
    return false;
  }

  /* ===================================================================
   * อีเวนต์
   * =================================================================== */
  var GUARDED = { start: 1, resume: 1, restart: 1, next: 1, choose: 1, chip: 1, 'passport-submit': 1, 'passport-skip': 1, 'play-again': 1 };
  document.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('[data-action]') : null;
    if (!el) {
      // หน้าคั่นบท: แตะที่ว่างตรงไหนของจอก็ได้ = ไปต่อ (ยกเว้นแถบบน แผงทดสอบ และปุ่ม/ช่องกรอกอื่น ๆ)
      var chap = view === 'step' ? stage.querySelector('.screen--chapter') : null;
      if (chap && e.button === 0 && e.detail <= 1 &&
          !(e.target.closest && e.target.closest('#topbar, [data-testid="debug-panel"], #toast, a, button, input, select, textarea, label')) &&
          !(window.getSelection && String(window.getSelection()))) {
        chapterContinue(chap);
      }
      return;
    }
    var a = el.getAttribute('data-action');
    // แตะ/คลิกเบิ้ล หรือแตะซ้ำทันทีหลังเปลี่ยนหน้าจอ → ไม่นับ (ไม่งั้นนิ้วที่แตะซ้ำจะไปเลือกคำตอบของฉากใหม่แทน)
    // e.detail === 0 คือกดด้วยคีย์บอร์ด (Enter/Space) ไม่ต้องกัน
    // ยกเว้น: แตะครั้งที่สองบนปุ่มที่รอยืนยันอยู่ (เกิน CONFIRM_MIN_MS แล้ว) เบราว์เซอร์อาจนับเป็นดับเบิลคลิก (detail 2) แต่ตั้งใจกดจริง
    var confirmRepeat = armed.el === el && performance.now() - armed.at >= CONFIRM_MIN_MS;
    if (GUARDED[a] && e.detail !== 0 && ((e.detail > 1 && !confirmRepeat) || tooSoon())) {
      e.preventDefault();
      return;
    }
    switch (a) {
      case 'start':
        if (!runInProgress()) S.startedAt = iso();
        save();
        track('start');
        navPush(S.history.length);
        renderCurrent();
        break;
      case 'resume':
        track('resume');
        navRebuild();
        renderCurrent();
        break;
      case 'restart':
        if (!confirmPress(el)) break;
        S = freshState();
        lastFilled = null;
        save();
        track('restart');
        navPush(1);
        renderStep();
        toast(UI_EXTRA.cleared);
        break;
      case 'next':
        if (!lock) advance();
        break;
      case 'back':
        goBack();
        break;
      case 'choose':
        choose(el);
        break;
      case 'chip':
        toggleChip(el);
        break;
      case 'passport-submit':
        submitPassport(false);
        break;
      case 'passport-skip':
        if (passportHasData() && !confirmPress(el)) break; // ยังไม่กรอกอะไร = ไม่มีอะไรให้ล้าง กดครั้งเดียวก็ข้าม
        submitPassport(true);
        break;
      case 'save-card':
        saveCard();
        break;
      case 'share':
        share();
        break;
      case 'signup':
        if (!C.signupUrl) { e.preventDefault(); toast(UI_EXTRA.signupSoon); }
        track('signup_click', { has_url: C.signupUrl ? 'yes' : 'no' });
        break;
      case 'play-again':
        if (!PREVIEW && !confirmPress(el)) break; // พรีวิวไม่มีคำตอบให้ล้าง
        playAgain();
        break;
      case 'debug-random':
        debugJump('passport');
        break;
      case 'debug-result':
        debugJump('result');
        break;
    }
  });
  stage.addEventListener('input', function (e) {
    if (e.target && e.target.hasAttribute && e.target.hasAttribute('data-input')) onPassportInput(e.target);
  });
  stage.addEventListener('change', function (e) {
    if (e.target && e.target.hasAttribute && e.target.hasAttribute('data-input')) onPassportInput(e.target);
  });
  stage.addEventListener('submit', function (e) { e.preventDefault(); });
  stage.addEventListener('keydown', function (e) {
    // Enter ในช่องพิมพ์ = ไปช่องถัดไป (ไม่ส่งบัตรผ่านก่อนเวลา)
    if (e.key === 'Enter' && e.target && e.target.tagName === 'INPUT') {
      e.preventDefault();
      var focusables = Array.prototype.slice.call(stage.querySelectorAll('#passport-form input:not([hidden]), #passport-form select, #passport-form .chip:not(:disabled)'))
        .filter(function (el) { return el.offsetParent !== null; });
      var i = focusables.indexOf(e.target);
      if (i !== -1 && focusables[i + 1]) focusables[i + 1].focus();
    }
  });
  // กด Enter/Space ค้าง → เบราว์เซอร์ส่ง keydown ซ้ำ (repeat) ซึ่งกดปุ่มซ้ำได้ เช่น ปุ่มยืนยันล้างคำตอบ
  // ไม่นับการกดซ้ำอัตโนมัติ: ต้องปล่อยแล้วกดใหม่เองเท่านั้น (สไลด์ 11: ล้างข้อมูลต้องตั้งใจ)
  document.addEventListener('keydown', function (e) {
    if (!e.repeat || (e.key !== 'Enter' && e.key !== ' ')) return;
    var t = e.target;
    if (t && t.closest && t.closest('[data-action], button, a[href]')) e.preventDefault();
  }, true);
  document.addEventListener('keydown', function (e) {
    if (view !== 'step' || e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
    var t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') {
      // หน้าคั่นบท: Enter / Space / ลูกศรขวา = แตะเพื่อไปต่อ (เมื่อโฟกัสไม่ได้อยู่ที่ปุ่มหรือลิงก์)
      var chap = stage.querySelector('.screen--chapter');
      if (chap && !(t && t.closest && t.closest('a, button, summary, [contenteditable="true"]'))) {
        e.preventDefault();
        chapterContinue(chap);
      }
      return;
    }
    if (!/^[1-9]$/.test(e.key)) return;
    var btn = stage.querySelector('.option[data-pos="' + e.key + '"]');
    if (btn && !btn.disabled) {
      e.preventDefault();
      try { btn.focus({ preventScroll: true }); } catch (err) { btn.focus(); }
      choose(btn);
    }
  });

  function playAgain() {
    track('play_again');
    if (PREVIEW) { window.location.href = baseHref(); return; }
    S = freshState();
    lastFilled = null;
    save();
    // กลับไปหน้าปก (รายการแรกของหน้านี้) แล้วเริ่มรอบใหม่จากปุ่ม "ออกเดินทาง"
    var back = navPos;
    cancelPending();
    if (back > 0) {
      bouncing = true;
      afterBounce = function () { navStack = navStack.slice(0, 1); navPos = 0; navReplace(0); };
      try { history.go(-back); } catch (err) { bouncing = false; afterBounce = null; navReplace(0); }
    } else navReplace(0);
    showCover();
    toast(UI_EXTRA.cleared);
  }

  /* ===================================================================
   * เริ่มทำงาน
   * =================================================================== */
  function boot() {
    root.classList.add('js');
    try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) { /* ignore */ }
    D.branchOrder.forEach(function (c, i) {
      root.style.setProperty('--b' + (i + 1) + '-soft', rgba(D.branches[c].color, 0.5));
    });
    buildTopbar();
    loadImg('guide-orb').then(function (im) {
      if (!im) return;
      // ต้องเป็น URL เต็ม: url() แบบ relative ในตัวแปร CSS จะถูกอ่านเทียบกับ assets/css/app.css → หารูปไม่เจอ
      // (ดวงไฟข้างข้อความเลยเหลือแต่ช่องว่าง)
      root.style.setProperty('--orb-img', 'url("' + im.src.replace(/"/g, '%22') + '")');
      root.classList.add('has-orb-img');
    });

    if (ASSETS_MODE) {
      S = freshState();
      renderAssets();
      return;
    }
    if (PREVIEW) {
      S = previewState(PREVIEW);
      buildSkyline(true);
      renderResult();
      if (DEBUG) mountDebug();
      return;
    }
    S = sanitize(readJSON(STORE_KEY)) || freshState();
    buildSkyline(true);
    navInit();
    if (DEBUG) mountDebug();
    showCover();
    flushOutbox();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
