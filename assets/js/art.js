/*
 * Imagine City — ภาพบุคลิกผลลัพธ์ 5 สาขา (ใช้ตอนที่ยังไม่มีรูป result-XXX.png จากเพื่อน)
 * ---------------------------------------------------------------
 * ฟีดแบ็กอาจารย์ (2026-11-21, T25): "หน้าผลลัพธ์ควรให้ภาพบุคลิกของผู้เล่นเด่นขึ้น"
 * นักเดินทางในผ้าคลุม ยืนบนเกาะลอย ถือเครื่องมือของสาขา มีแสงขอบเป็นสีของสาขา และของลอยเป็นรูปทรงของสาขา
 *   DGA = พู่กันกับสายสีที่วาดกลางอากาศ (วงกลม) · DGD = แผ่นป้ายเรืองแสงกับรูปทรง (สี่เหลี่ยม)
 *   IGD = จอยเกมกับบล็อกพิกเซล (สามเหลี่ยม) · AFX = กล้องฟิล์มกับลำแสงและแถบฟิล์ม (ข้าวหลามตัด)
 *   DEN = ไมโครโฟนใต้สปอตไลต์กับตัวโน้ต (บวก)
 * วาดจากข้อมูลชุดเดียวทั้งบนหน้าเว็บ (SVG) และการ์ดผลลัพธ์ที่บันทึก (canvas) → เปิดแบบ file:// แล้วบันทึกการ์ดได้
 * ถ้ามีรูป assets/img/result-XXX.png จากเพื่อน เว็บจะใช้รูปนั้นแทนอัตโนมัติ
 */
(function () {
  'use strict';
  function hex(c) { var h = String(c).replace('#', ''); if (h.length === 3) h = h.replace(/(.)/g, '$1$1'); var n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function mix(a, b, t) { var A = hex(a), B = hex(b); return '#' + [0, 1, 2].map(function (i) { return ('0' + Math.round(A[i] * t + B[i] * (1 - t)).toString(16)).slice(-2); }).join(''); }
  function rgba(c, a) { var A = hex(c); return 'rgba(' + A[0] + ',' + A[1] + ',' + A[2] + ',' + a + ')'; }

  /* รูปทรงที่ใช้ซ้ำ (viewBox 400 × 500) */
  var HOOD = 'M200 118 C224 118 240 136 240 160 C240 176 233 188 224 196 L176 196 C167 188 160 176 160 160 C160 136 176 118 200 118 Z';
  var FACE = 'M200 142 C214 142 222 154 222 168 C222 180 214 190 200 190 C186 190 178 180 178 168 C178 154 186 142 200 142 Z';
  var CLOAK = 'M172 190 C150 214 140 260 134 310 C128 360 118 396 104 428 C140 440 170 432 200 438 C230 432 260 440 296 428 C282 396 272 360 266 310 C260 260 250 214 228 190 Z';
  var MANTLE = 'M166 194 C184 216 216 216 234 194 L240 214 C216 236 184 236 160 214 Z';
  var ISLE = 'M70 432 C110 412 290 412 330 432 C318 458 280 480 236 492 L214 500 L200 486 L186 500 L166 492 C120 480 82 458 70 432 Z';
  var ISLE_TOP = 'M74 432 C110 418 290 418 326 432 C290 444 110 444 74 432 Z';
  var ARM_UP_R = 'M226 206 C246 196 268 176 284 150 L300 160 C286 190 262 216 238 230 Z';
  var ARM_UP_L = 'M174 206 C154 196 132 176 116 150 L100 160 C114 190 138 216 162 230 Z';
  var ARMS_FRONT = 'M176 212 C166 236 168 262 186 278 L200 268 C190 254 188 236 194 218 Z M224 212 C234 236 232 262 214 278 L200 268 C210 254 212 236 206 218 Z';
  var ARM_MIC = 'M226 206 C246 214 256 200 250 182 L236 178 C240 192 236 200 222 204 Z';

  function glyphShape(kind, x, y, s) {
    var h = s / 2;
    if (kind === 'circle') return { c: [x, y, h] };
    if (kind === 'square') return { d: 'M' + (x - h) + ' ' + (y - h) + 'h' + s + 'v' + s + 'h' + (-s) + 'z' };
    if (kind === 'triangle') return { d: 'M' + x + ' ' + (y - h) + 'L' + (x + h) + ' ' + (y + h * 0.8) + 'L' + (x - h) + ' ' + (y + h * 0.8) + 'Z' };
    if (kind === 'diamond') return { d: 'M' + x + ' ' + (y - h) + 'L' + (x + h) + ' ' + y + 'L' + x + ' ' + (y + h) + 'L' + (x - h) + ' ' + y + 'Z' };
    var t = s * 0.18;
    return { d: 'M' + (x - t) + ' ' + (y - h) + 'h' + (2 * t) + 'v' + (h - t) + 'h' + (h - t) + 'v' + (2 * t) + 'h' + (t - h) + 'v' + (h - t) + 'h' + (-2 * t) + 'v' + (t - h) + 'h' + (t - h) + 'v' + (-2 * t) + 'h' + (h - t) + 'z' };
  }
  var GLYPH = { DGA: 'circle', DGD: 'square', IGD: 'triangle', AFX: 'diamond', DEN: 'plus' };
  /** ไอคอนของสาขา (icons.js กรอบ 24×24) ย้ายมาวางกลางที่ (x, y) ขนาด s — เส้นทางมีแค่ M/L/Z จึงแปลงพิกัดตรง ๆ ได้ */
  function iconShape(code, x, y, s) {
    var I = window.IC_ICONS && window.IC_ICONS.fine && window.IC_ICONS.fine[code];
    if (!I) return glyphShape(GLYPH[code] || 'circle', x, y, s);
    var k = s / 24, i = 0;
    var d = I.replace(/-?\d+(?:\.\d+)?/g, function (n) { var v = +n; var r = (i++ % 2 === 0) ? x - s / 2 + v * k : y - s / 2 + v * k; return String(Math.round(r * 10) / 10); });
    return { d: d, evenodd: true };
  }

  /** รายการรูปทรงของภาพบุคลิก — แต่ละชิ้น { d | c:[cx,cy,r] , fill, stroke, sw, op, glow, grad } */
  function persona(code, color) {
    var C = color || '#9FB3E0';
    var light = mix(C, '#FFFFFF', 0.45);
    var pale = mix(C, '#FFFFFF', 0.2);
    var rim = { stroke: light, sw: 2.4, op: 1 };
    var body = { grad: { type: 'lin', x1: 0, y1: 120, x2: 0, y2: 440, stops: [[0, '#26315F', 1], [0.6, '#111833', 1], [1, '#070B1C', 1]] } };
    var S = [];
    function add(o) { S.push(o); return o; }
    function fig(d, extra) { var o = { d: d, grad: body.grad, stroke: rim.stroke, sw: rim.sw, sop: 0.75 }; for (var k in extra || {}) o[k] = extra[k]; return add(o); }
    // ออร่าและเกาะลอย
    add({ c: [200, 290, 200], grad: { type: 'rad', cx: 200, cy: 290, r: 200, stops: [[0, C, 0.34], [0.55, C, 0.1], [1, C, 0]] } });
    add({ d: ISLE, grad: { type: 'lin', x1: 0, y1: 420, x2: 0, y2: 500, stops: [[0, '#1E2850', 1], [1, '#080C1E', 1]] } });
    add({ d: ISLE_TOP, fill: pale, op: 0.22 });
    add({ d: 'M112 432 L118 404 L126 432 Z M126 432 L134 414 L140 432 Z M268 432 L276 408 L284 432 Z M284 432 L290 418 L296 432 Z', fill: pale, op: 0.75, glow: C });
    // ของประจำสาขา (ข้างหลังตัว)
    if (code === 'DEN') add({ d: 'M168 0 L232 0 L292 432 L108 432 Z', grad: { type: 'lin', x1: 0, y1: 0, x2: 0, y2: 432, stops: [[0, '#FFF6E2', 0], [0.3, '#FFF6E2', 0.26], [1, '#FFF6E2', 0.06]] } });
    if (code === 'AFX') {
      add({ d: 'M290 246 L404 196 L404 326 L290 270 Z', grad: { type: 'lin', x1: 290, y1: 0, x2: 404, y2: 0, stops: [[0, pale, 0.6], [1, pale, 0]] } });
      add({ d: 'M60 330 C90 250 170 240 200 230 C250 214 300 170 330 110', fill: 'none', stroke: C, sw: 16, sop: 0.85, glow: C });
      add({ d: 'M60 330 C90 250 170 240 200 230 C250 214 300 170 330 110', fill: 'none', stroke: '#0B1124', sw: 4, sop: 0.9, dash: '6 10' });
    }
    if (code === 'DGA') {
      add({ d: 'M338 84 C300 26 190 28 140 84 C108 120 110 168 134 186', fill: 'none', stroke: C, sw: 12, sop: 0.95, glow: C, cap: 'round' });
      add({ d: 'M338 84 C300 26 190 28 140 84 C108 120 110 168 134 186', fill: 'none', stroke: '#FFFFFF', sw: 3, sop: 0.45, cap: 'round' });
    }
    if (code === 'DGD') {
      add({ d: 'M52 66 H170 V184 H52 Z', fill: C, op: 0.16, stroke: light, sw: 3, sop: 1, glow: C });
      var g1 = glyphShape('square', 86, 100, 28); g1.fill = light; add(g1);
      var g2 = glyphShape('triangle', 136, 104, 30); g2.fill = C; add(g2);
      var g3 = glyphShape('circle', 111, 150, 26); g3.fill = '#FFFFFF'; g3.op = 0.85; add(g3);
    }
    // ตัวนักเดินทาง
    fig(CLOAK);
    fig(MANTLE, { grad: { type: 'lin', x1: 0, y1: 194, x2: 0, y2: 236, stops: [[0, mix(C, '#1A2350', 0.35), 1], [1, '#121A38', 1]] } });
    fig(HOOD);
    add({ d: FACE, fill: '#04060F' });
    add({ c: [192, 170, 2.6], fill: light, op: 0.9 }); add({ c: [208, 170, 2.6], fill: light, op: 0.9 });
    if (code === 'DGA') {
      fig(ARM_UP_R); add({ c: [293, 152, 9], fill: '#121A38', stroke: light, sw: 2, sop: 0.75 });
      add({ d: 'M290 156 L334 92', fill: 'none', stroke: '#3A2A20', sw: 8, cap: 'round' });
      add({ d: 'M328 98 L340 82', fill: 'none', stroke: light, sw: 9, cap: 'round' });
      add({ d: 'M338 84 C334 70 340 60 350 54 C350 68 346 78 338 84 Z', fill: C, glow: C });
    } else if (code === 'DGD') {
      fig(ARM_UP_L); add({ c: [107, 152, 9], fill: '#121A38', stroke: light, sw: 2, sop: 0.75 });
    } else if (code === 'IGD') {
      fig(ARMS_FRONT);
      add({ d: 'M160 252 C160 242 168 238 176 240 L224 240 C232 238 240 242 240 252 L244 278 C246 290 234 294 228 284 L220 272 H180 L172 284 C166 294 154 290 156 278 Z', fill: '#121A38', stroke: light, sw: 2.4, sop: 1, glow: C });
      add({ d: 'M176 252 h4 v-4 h4 v4 h4 v4 h-4 v4 h-4 v-4 h-4 z', fill: light });
      add({ c: [218, 252, 3.4], fill: C }); add({ c: [226, 258, 3.4], fill: pale });
    } else if (code === 'AFX') {
      fig(ARMS_FRONT);
      add({ d: 'M198 236 H266 V276 H198 Z', fill: '#121A38', stroke: light, sw: 2.4, sop: 1 });
      add({ c: [214, 224, 14], fill: '#121A38', stroke: light, sw: 2.4, sop: 1 }); add({ c: [246, 222, 15], fill: '#121A38', stroke: light, sw: 2.4, sop: 1 });
      add({ c: [214, 224, 4], fill: light }); add({ c: [246, 222, 4], fill: light });
      add({ d: 'M266 246 L288 240 V272 L266 266 Z', fill: '#121A38', stroke: light, sw: 2, sop: 1 });
      add({ c: [289, 256, 6], fill: pale, glow: C });
    } else if (code === 'DEN') {
      fig(ARM_MIC); add({ c: [240, 180, 8], fill: '#121A38', stroke: light, sw: 2, sop: 0.75 });
      add({ d: 'M236 178 L250 206', fill: 'none', stroke: '#1A1F33', sw: 6, cap: 'round' });
      add({ c: [232, 166, 9], fill: '#2A3156', stroke: light, sw: 2.4, sop: 1, glow: C });
    }
    // ของลอยเป็นรูปทรงของสาขา (สัญลักษณ์ไม่ใช่สีอย่างเดียว)
    var spots = [[78, 230, 18], [326, 300, 16], [96, 340, 12], [312, 196, 12], [140, 104, 10], [276, 380, 10]];
    if (code === 'DGD') spots = [[326, 300, 16], [96, 340, 12], [312, 196, 14], [276, 380, 10], [70, 250, 12]];
    if (code === 'IGD') spots = [[90, 220, 18], [312, 210, 18], [110, 330, 12], [300, 320, 14], [200, 92, 12], [150, 140, 10], [256, 128, 10]];
    if (code === 'DEN') spots = [[96, 240, 18], [312, 260, 16], [110, 350, 12], [294, 360, 12], [320, 160, 12]];
    spots.forEach(function (p, i) {
      var g = iconShape(code, p[0], p[1], p[2] * 2.2);
      g.fill = i % 2 ? pale : C; g.op = i % 2 ? 0.85 : 1; g.glow = C;
      add(g);
    });
    if (code === 'IGD') {
      [[60, 280], [76, 296], [330, 240], [346, 256], [340, 400], [60, 404]].forEach(function (p) { add({ d: 'M' + p[0] + ' ' + p[1] + 'h12v12h-12z', fill: C, op: 0.55 }); });
    }
    if (code === 'DEN') {
      [[70, 180], [334, 120]].forEach(function (p) {
        add({ d: 'M' + p[0] + ' ' + p[1] + 'v-30 l16 6 v24', fill: 'none', stroke: pale, sw: 3, cap: 'round' });
        add({ c: [p[0] - 5, p[1], 6], fill: pale }); add({ c: [p[0] + 11, p[1] - 6, 6], fill: pale });
      });
    }
    return S;
  }

  /* ---------- ออกเป็น SVG (หน้าเว็บ) ---------- */
  function toSVG(shapes, id) {
    var defs = '', body = '';
    shapes.forEach(function (s, i) {
      var fill = s.fill || 'none';
      if (s.grad) {
        var gid = id + '-g' + i, st = s.grad.stops.map(function (x) { return '<stop offset="' + x[0] + '" stop-color="' + x[1] + '" stop-opacity="' + x[2] + '"/>'; }).join('');
        defs += s.grad.type === 'rad'
          ? '<radialGradient id="' + gid + '" gradientUnits="userSpaceOnUse" cx="' + s.grad.cx + '" cy="' + s.grad.cy + '" r="' + s.grad.r + '">' + st + '</radialGradient>'
          : '<linearGradient id="' + gid + '" gradientUnits="userSpaceOnUse" x1="' + s.grad.x1 + '" y1="' + s.grad.y1 + '" x2="' + s.grad.x2 + '" y2="' + s.grad.y2 + '">' + st + '</linearGradient>';
        fill = 'url(#' + gid + ')';
      }
      var a = ' fill="' + fill + '"' + (s.op != null ? ' fill-opacity="' + s.op + '"' : '') +
        (s.stroke ? ' stroke="' + s.stroke + '" stroke-width="' + (s.sw || 1) + '"' + (s.sop != null ? ' stroke-opacity="' + s.sop + '"' : '') + ' stroke-linejoin="round"' + (s.cap ? ' stroke-linecap="' + s.cap + '"' : '') + (s.dash ? ' stroke-dasharray="' + s.dash + '"' : '') : '') +
        (s.glow ? ' style="filter:drop-shadow(0 0 6px ' + s.glow + ')"' : '');
      body += s.c ? '<circle cx="' + s.c[0] + '" cy="' + s.c[1] + '" r="' + s.c[2] + '"' + a + '/>' : '<path' + (s.evenodd ? ' fill-rule="evenodd"' : '') + ' d="' + s.d + '"' + a + '/>';
    });
    return '<svg class="persona" viewBox="0 0 400 500" aria-hidden="true" focusable="false"><defs>' + defs + '</defs>' + body + '</svg>';
  }

  /* ---------- วาดลง canvas (การ์ดผลลัพธ์) — x ถูก translate/scale ให้เป็นหน่วย 400 × 500 แล้ว ---------- */
  function toCanvas(x, shapes) {
    shapes.forEach(function (s) {
      var path;
      if (s.c) { path = new Path2D(); path.arc(s.c[0], s.c[1], s.c[2], 0, Math.PI * 2); } else path = new Path2D(s.d);
      x.save();
      if (s.glow) { x.shadowColor = s.glow; x.shadowBlur = 12; }
      var paint = null;
      if (s.grad) {
        var g = s.grad.type === 'rad' ? x.createRadialGradient(s.grad.cx, s.grad.cy, 0, s.grad.cx, s.grad.cy, s.grad.r) : x.createLinearGradient(s.grad.x1, s.grad.y1, s.grad.x2, s.grad.y2);
        s.grad.stops.forEach(function (st) { g.addColorStop(st[0], rgba(st[1], st[2])); });
        paint = g;
      } else if (s.fill && s.fill !== 'none') paint = rgba(s.fill, s.op != null ? s.op : 1);
      if (paint) { x.fillStyle = paint; if (s.evenodd) x.fill(path, 'evenodd'); else x.fill(path); }
      if (s.stroke) {
        x.shadowBlur = s.glow ? 12 : 0;
        x.strokeStyle = rgba(s.stroke, s.sop != null ? s.sop : 1);
        x.lineWidth = s.sw || 1; x.lineJoin = 'round'; x.lineCap = s.cap || 'butt';
        if (s.dash) x.setLineDash(s.dash.split(' ').map(Number));
        x.stroke(path);
      }
      x.restore();
    });
  }

  window.IC_ART = { persona: persona, toSVG: toSVG, toCanvas: toCanvas };
})();
