/*
 * Imagine City — เอฟเฟกต์ตามสไลด์คอนเซปต์ (67156349.pdf หน้า 4)
 * ---------------------------------------------------------------
 *  1) ฝุ่นละอองลอยอยู่ตลอดเวลา คลิก/แตะตรงไหนของจอก็ได้ ฝุ่นจะกระจายตัวออก
 *     ตั้งแต่บทที่ 3 เป็นต้นไป ฝุ่นจะจางหายไป (ไม่มีฝุ่นกระจายตัวแล้ว)
 *  2) Waking Up POV — ตอนเข้าบทที่ 1 ครั้งแรก (จากหน้า "ก่อนออกเดินทาง") เปลือกตาค่อย ๆ ลืม กะพริบ แล้วภาพชัดขึ้น
 *  3) Fade แบบ Soft — ทุกครั้งที่เปลี่ยนหน้า หน้าเดิมค่อย ๆ จางออกทับหน้าใหม่
 *
 * ไฟล์นี้ไม่มีเนื้อหา/ข้อความใด ๆ — อ่านอย่างเดียวจาก DOM ที่ app.js สร้าง ไม่แก้ app.js
 * ปรับค่าได้ผ่าน window.IC_LOOK (ตั้งใน index.html ก่อนโหลดไฟล์นี้)
 * ผู้ใช้ที่ตั้ง "ลดการเคลื่อนไหว" (prefers-reduced-motion) → ฝุ่นนิ่ง ไม่มีการลืมตา ไม่มีเฟด
 *
 * ตัวช่วยให้ CSS ใช้ (ตั้งบน <html>):
 *   data-look-ch      = 0 (หน้าปก/ก่อนออกเดินทาง) · 1–5 (บท) · 6 (ช่วงคืนสี/หน้าผล)
 *   data-look-screen  = cover | intro | chapter | scene | district | passport | reveal | result
 *   data-look-dust    = on | off
 *   data-look-result  = "DGA" หรือ "DGD,IGD" (เฉพาะหน้าผล)
 *   --look-end        = ไล่สีตอนจบของผลลัพธ์ (ตามสไลด์: Start White&Grey → End สีประจำสาขา)
 *   --look-end-1/2/3  = สีจุดไล่ทีละจุด
 *   .is-waking        = ระหว่างเล่นฉากลืมตา
 *
 * ธีมเกาะลอยฟ้า (ตั้งใน index.html):
 *   dust.color2 + dust.mix = ละอองเวทสีที่สองปนอยู่ (เช่น หิ่งห้อยสีอุ่นราว 20% ในละอองสีเงิน)
 *   wake.blur              = ความเบลอตอนลืมตา (px) — น้อยลง = เบาเครื่องขึ้น
 *   fade.drift             = หน้าเดิมลอยขึ้นแล้วจางเหมือนหมอก (px) แทนการเบลอทั้งจอ (ใช้แค่ transform/opacity)
 */
(function () {
  'use strict';

  var L = window.IC_LOOK || {};
  function pick(o, k, d) { return o && o[k] !== undefined ? o[k] : d; }
  var DUST = L.dust || {};
  var CFG = {
    dust: {
      enabled: pick(DUST, 'enabled', true),
      color: pick(DUST, 'color', '70,70,72'),          // "r,g,b"
      color2: pick(DUST, 'color2', ''),                 // สีที่สอง "r,g,b" — ว่าง = สีเดียว
      mix: pick(DUST, 'mix', 0),                        // สัดส่วนเม็ดที่ใช้สีที่สอง 0–1
      alpha: pick(DUST, 'alpha', 0.55),                 // ความทึบสูงสุดของเม็ดฝุ่น
      density: pick(DUST, 'density', 1),                // คูณจำนวนเม็ด
      size: pick(DUST, 'size', 1),                      // คูณขนาด
      glow: pick(DUST, 'glow', false),                  // true = ฝุ่นเรืองแสง (พื้นมืด)
      zIndex: pick(DUST, 'zIndex', 2),
      blend: pick(DUST, 'blend', ''),                   // mix-blend-mode ของแคนวาส
      offFrom: pick(DUST, 'offFrom', 3),                // บทที่เริ่มไม่มีฝุ่น
      puff: pick(DUST, 'puff', true)                    // คลิกแล้วมีฝุ่นฟุ้งออกจากจุดที่แตะ
    },
    wake: {
      enabled: pick(L.wake, 'enabled', true),
      lid: pick(L.wake, 'lid', '#0d0d0f'),
      ms: pick(L.wake, 'ms', 2600),
      blur: pick(L.wake, 'blur', 16)
    },
    fade: {
      enabled: pick(L.fade, 'enabled', true),
      ms: pick(L.fade, 'ms', 650),
      drift: pick(L.fade, 'drift', 0)                    // px: หน้าเดิมลอยขึ้นพร้อมจาง (0 = จาง + เบลอแบบเดิม)
    }
  };

  var root = document.documentElement;
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function reduced() { return !!(mq && mq.matches); }

  /* ---------------------------------------------------------------
   * สไตล์ที่ไฟล์นี้ต้องใช้ (ธีมแต่ละแบบเขียนทับได้)
   * --------------------------------------------------------------- */
  var css =
    '.look-dust{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:' + CFG.dust.zIndex + ';transition:opacity 1.2s ease}' +
    '.look-dust.is-off{opacity:0;visibility:hidden;transition:opacity 1.2s ease,visibility 0s linear 1.2s}' +
    '.look-ghost{position:fixed;pointer-events:none;z-index:6;will-change:opacity}' +
    '.look-wake{position:fixed;inset:0;z-index:200;pointer-events:none;overflow:hidden}' +
    '.look-wake__blur{position:absolute;inset:0;-webkit-backdrop-filter:blur(' + CFG.wake.blur + 'px) saturate(.6);backdrop-filter:blur(' + CFG.wake.blur + 'px) saturate(.6);background:rgb(0 0 0 / .08)}' +
    '.look-wake__lid{position:absolute;left:-14%;right:-14%;height:76%;background:var(--look-lid,' + CFG.wake.lid + ');will-change:transform}' +
    '.look-wake__lid--top{top:0;border-radius:0 0 50% 50% / 0 0 30% 30%;transform-origin:50% 0}' +
    '.look-wake__lid--bot{bottom:0;border-radius:50% 50% 0 0 / 30% 30% 0 0;transform-origin:50% 100%}' +
    '.look-wake__vig{position:absolute;inset:0;background:radial-gradient(120% 90% at 50% 50%,transparent 45%,rgb(0 0 0 / .55) 100%)}';
  var st = document.createElement('style');
  st.setAttribute('data-look', 'fx');
  st.textContent = css;
  (document.head || root).appendChild(st);

  /* ---------------------------------------------------------------
   * 1) ฝุ่นละออง
   * --------------------------------------------------------------- */
  var dust = null;
  function makeSprite(rgb, glow) {
    var s = document.createElement('canvas');
    var R = 32;
    s.width = s.height = R * 2;
    var g = s.getContext('2d');
    var grd = g.createRadialGradient(R, R, 0, R, R, R);
    if (glow) {
      grd.addColorStop(0, 'rgba(' + rgb + ',1)');
      grd.addColorStop(0.18, 'rgba(' + rgb + ',0.85)');
      grd.addColorStop(0.45, 'rgba(' + rgb + ',0.22)');
      grd.addColorStop(1, 'rgba(' + rgb + ',0)');
    } else {
      grd.addColorStop(0, 'rgba(' + rgb + ',1)');
      grd.addColorStop(0.35, 'rgba(' + rgb + ',0.75)');
      grd.addColorStop(0.7, 'rgba(' + rgb + ',0.18)');
      grd.addColorStop(1, 'rgba(' + rgb + ',0)');
    }
    g.fillStyle = grd;
    g.fillRect(0, 0, R * 2, R * 2);
    return s;
  }
  // สุ่มแบบกำหนดผลได้ (ไม่ใช้ Math.random ซ้ำ ๆ ทุกเฟรม) — seed จากเวลาโหลดหน้า
  var seed = (Date.now() % 2147483646) + 1;
  function rnd() { seed = seed * 16807 % 2147483647; return (seed - 1) / 2147483646; }

  function initDust() {
    if (!CFG.dust.enabled) return;
    var cv = document.createElement('canvas');
    cv.className = 'look-dust';
    cv.setAttribute('aria-hidden', 'true');
    if (CFG.dust.blend) cv.style.mixBlendMode = CFG.dust.blend;
    var sky = document.getElementById('skyline');
    if (sky && sky.parentNode) sky.parentNode.insertBefore(cv, sky.nextSibling);
    else document.body.insertBefore(cv, document.body.firstChild);
    var ctx = cv.getContext('2d');
    var sprite = makeSprite(CFG.dust.color, CFG.dust.glow);
    var sprite2 = CFG.dust.color2 ? makeSprite(CFG.dust.color2, CFG.dust.glow) : sprite;
    var W = 0, H = 0, dpr = 1;
    var P = [];
    var puffs = [];
    var on = true;          // อยู่ในช่วงที่มีฝุ่น
    var level = 1;          // ความทึบรวม (ค่อย ๆ ไป 0 เมื่อปิด)
    var raf = 0;
    var last = 0;
    var t0 = performance.now();

    function spawn(p, anywhere) {
      p.z = 0.35 + rnd() * 0.65;                          // ความลึก: ใกล้ = ใหญ่/เร็ว/ชัด
      p.x = rnd() * W;
      p.y = anywhere ? rnd() * H : H + 10;
      p.r = (0.7 + rnd() * 2.1) * p.z * CFG.dust.size;
      p.vx = 0; p.vy = 0;                                  // แรงผลักจากการแตะ
      p.dx = (rnd() - 0.5) * 6 * p.z;                       // ลอยไปข้าง ๆ (px/s)
      p.dy = -(2 + rnd() * 7) * p.z;                        // ลอยขึ้นช้า ๆ (px/s)
      p.ph = rnd() * Math.PI * 2;                           // เฟสการแกว่ง/กะพริบ
      p.sp = 0.25 + rnd() * 0.6;
      p.a = (0.25 + rnd() * 0.75) * p.z;
      p.s2 = rnd() < CFG.dust.mix;
      return p;
    }
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var want = Math.round(Math.min(W * H / 9000, W < 700 ? 110 : 190) * CFG.dust.density);
      while (P.length < want) P.push(spawn({}, true));
      if (P.length > want) P.length = want;
      if (reduced() || !raf) draw(0, performance.now());
    }
    function draw(dt, now) {
      ctx.clearRect(0, 0, W, H);
      var t = (now - t0) / 1000;
      var A = CFG.dust.alpha * level;
      if (A <= 0.002) return;
      for (var i = 0; i < P.length; i++) {
        var p = P[i];
        if (dt) {
          var sway = Math.sin(t * p.sp + p.ph) * 0.35;
          p.x += (p.dx + sway * 8 * p.z + p.vx) * dt;
          p.y += (p.dy + p.vy) * dt;
          var damp = Math.pow(0.12, dt);                     // แรงผลักจางลงเร็ว ๆ แล้วกลับไปลอยตามเดิม
          p.vx *= damp; p.vy *= damp;
          if (p.y < -12 || p.x < -24 || p.x > W + 24 || p.y > H + 24) spawn(p, false);
        }
        var tw = 0.65 + 0.35 * Math.sin(t * (p.sp * 2.2) + p.ph * 3);
        ctx.globalAlpha = Math.max(0, Math.min(1, p.a * tw * A));
        var d = p.r * (CFG.dust.glow ? 5 : 3);
        ctx.drawImage(p.s2 ? sprite2 : sprite, p.x - d / 2, p.y - d / 2, d, d);
      }
      // ฝุ่นที่ฟุ้งออกจากจุดที่แตะ
      for (var j = puffs.length - 1; j >= 0; j--) {
        var q = puffs[j];
        if (dt) {
          q.life -= dt;
          q.x += q.vx * dt; q.y += q.vy * dt;
          var dd = Math.pow(0.05, dt);
          q.vx *= dd; q.vy = q.vy * dd - 6 * dt;
        }
        if (q.life <= 0) { puffs.splice(j, 1); continue; }
        var k = q.life / q.max;
        ctx.globalAlpha = Math.max(0, Math.min(1, k * k * q.a * A * 1.6));
        var e = q.r * (CFG.dust.glow ? 5 : 3);
        ctx.drawImage(q.s2 ? sprite2 : sprite, q.x - e / 2, q.y - e / 2, e, e);
      }
      ctx.globalAlpha = 1;
    }
    function frame(now) {
      raf = 0;
      var dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      var target = on ? 1 : 0;
      if (level !== target) {
        level += (target - level) * Math.min(1, dt * 2.2);
        if (Math.abs(level - target) < 0.01) level = target;
      }
      draw(dt, now);
      if ((on || level > 0) && !document.hidden && !reduced()) raf = requestAnimationFrame(frame);
      else last = 0;
    }
    function start() {
      if (raf || reduced() || document.hidden) { if (reduced()) { level = on ? 1 : 0; draw(0, performance.now()); } return; }
      last = 0;
      raf = requestAnimationFrame(frame);
    }
    function scatter(x, y) {
      if (!on || reduced()) return;
      var R = Math.max(180, Math.min(W, H) * 0.42);
      for (var i = 0; i < P.length; i++) {
        var p = P[i];
        var dx = p.x - x, dy = p.y - y;
        var d = Math.sqrt(dx * dx + dy * dy) || 1;
        if (d > R) continue;
        var f = Math.pow(1 - d / R, 1.6) * 900 * (0.5 + p.z * 0.7);
        p.vx += dx / d * f; p.vy += dy / d * f;
      }
      if (CFG.dust.puff) {
        var n = W < 700 ? 14 : 20;
        for (var k = 0; k < n; k++) {
          var ang = rnd() * Math.PI * 2;
          var sp = 120 + rnd() * 380;
          var life = 0.7 + rnd() * 0.9;
          puffs.push({ x: x, y: y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, r: (0.8 + rnd() * 1.8) * CFG.dust.size, a: 0.5 + rnd() * 0.5, life: life, max: life, s2: rnd() < CFG.dust.mix * 2 });
        }
        if (puffs.length > 160) puffs.splice(0, puffs.length - 160);
      }
      start();
    }
    function set(nextOn) {
      if (nextOn === on) return;
      on = nextOn;
      root.setAttribute('data-look-dust', on ? 'on' : 'off');
      cv.classList.toggle('is-off', !on);
      start();
    }

    resize();
    window.addEventListener('resize', function () { resize(); }, { passive: true });
    window.addEventListener('pointerdown', function (e) { scatter(e.clientX, e.clientY); }, { passive: true, capture: true });
    // คีย์บอร์ด (Enter/Space/ตัวเลข 1–5) ก็ทำให้ฝุ่นกระจายจากปุ่มที่โฟกัสอยู่
    window.addEventListener('keydown', function (e) {
      if (e.repeat) return;
      if (!(e.key === 'Enter' || e.key === ' ' || /^[1-5]$/.test(e.key))) return;
      var el = document.activeElement;
      if (!el || el === document.body) { scatter(W / 2, H / 2); return; }
      var b = el.getBoundingClientRect();
      scatter(b.left + b.width / 2, b.top + b.height / 2);
    }, { capture: true });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) start(); });
    if (mq && mq.addEventListener) mq.addEventListener('change', function () { resize(); start(); });
    root.setAttribute('data-look-dust', 'on');
    start();
    dust = { set: set, scatter: scatter };
  }

  /* ---------------------------------------------------------------
   * อ่านว่าตอนนี้อยู่หน้าไหน/บทไหน จาก DOM ที่ app.js สร้าง
   * --------------------------------------------------------------- */
  var stage = document.getElementById('stage');
  var symbolToCode = null;
  function codeOfSymbol(sym) {
    if (!symbolToCode) {
      symbolToCode = {};
      var B = (window.IC_DATA && window.IC_DATA.branches) || {};
      Object.keys(B).forEach(function (c) { if (B[c].symbol) symbolToCode[B[c].symbol] = c; });
    }
    return symbolToCode[sym] || '';
  }
  function screenInfo() {
    var s = stage && stage.querySelector(':scope > .screen');
    if (!s) return { screen: '', ch: 0, el: null };
    var tid = (s.getAttribute('data-testid') || '').replace('screen-', '');
    var ch = 0;
    if (tid === 'chapter') ch = +s.getAttribute('data-chapter') || 0;
    else if (tid === 'scene') { var sc = s.getAttribute('data-scene') || ''; ch = sc === 'gate' ? 3 : (parseInt(sc, 10) || 0); }
    else if (tid === 'district') ch = 3;
    else if (tid === 'passport') ch = 4;
    else if (tid === 'reveal' || tid === 'result') ch = 6;
    return { screen: tid, ch: ch, el: s };
  }

  /* ---------------------------------------------------------------
   * สีตอนจบ (ตามสไลด์) → --look-end บน <html>
   * --------------------------------------------------------------- */
  function endStops(code) {
    var P = window.IC_LOOK_PALETTE && window.IC_LOOK_PALETTE[code];
    if (P && P.stops) return P.stops.slice();
    var b = window.IC_DATA && window.IC_DATA.branches[code];
    return b ? [b.color, b.color] : ['#ddd', '#bbb'];
  }
  function setEnd(codes) {
    if (!codes.length) {
      root.removeAttribute('data-look-result');
      ['--look-end', '--look-end-1', '--look-end-2', '--look-end-3'].forEach(function (k) { root.style.removeProperty(k); });
      return;
    }
    var a = endStops(codes[0]);
    var stops = codes[1] ? [a[0], endStops(codes[1])[1], a[1]] : [a[0], a[1], a[a.length - 1]];
    root.setAttribute('data-look-result', codes.join(','));
    root.style.setProperty('--look-end-1', stops[0]);
    root.style.setProperty('--look-end-2', stops[1]);
    root.style.setProperty('--look-end-3', stops[2]);
    root.style.setProperty('--look-end', 'linear-gradient(135deg,' + stops[0] + ' 0%,' + stops[1] + ' 55%,' + stops[2] + ' 100%)');
  }

  /* ---------------------------------------------------------------
   * 2) Waking Up POV
   * --------------------------------------------------------------- */
  var waking = null;
  function wake() {
    if (!CFG.wake.enabled || reduced() || waking) return;
    var ov = document.createElement('div');
    ov.className = 'look-wake';
    ov.setAttribute('aria-hidden', 'true');
    ov.innerHTML = '<div class="look-wake__blur"></div><div class="look-wake__vig"></div>' +
      '<div class="look-wake__lid look-wake__lid--top"></div><div class="look-wake__lid look-wake__lid--bot"></div>';
    document.body.appendChild(ov);
    root.classList.add('is-waking');
    waking = ov;
    var T = CFG.wake.ms;
    var top = ov.querySelector('.look-wake__lid--top');
    var bot = ov.querySelector('.look-wake__lid--bot');
    var blur = ov.querySelector('.look-wake__blur');
    var vig = ov.querySelector('.look-wake__vig');
    // ปิดสนิท → ลืมครึ่งหนึ่ง → กะพริบ → ลืมเต็มที่ (easing ต่อช่วง ไม่ใช่ทั้งเส้นเวลา)
    var OPEN = 'cubic-bezier(.33,0,.2,1)';
    var SHUT = 'cubic-bezier(.6,0,.8,.4)';
    var lidFrames = function (s) {
      return [
        { transform: 'translateY(0)', offset: 0, easing: OPEN },
        { transform: 'translateY(' + (s * -39) + 'vh)', offset: 0.26, easing: 'ease-in-out' },
        { transform: 'translateY(' + (s * -35) + 'vh)', offset: 0.33, easing: SHUT },
        { transform: 'translateY(0)', offset: 0.41, easing: 'linear' },
        { transform: 'translateY(0)', offset: 0.45, easing: OPEN },
        { transform: 'translateY(' + (s * -86) + 'vh)', offset: 0.86, easing: 'linear' },
        { transform: 'translateY(' + (s * -90) + 'vh)', offset: 1 }
      ];
    };
    if (!top.animate) { finish(); return; }
    var anims = [];
    ov._anims = anims;
    anims.push(top.animate(lidFrames(1), { duration: T, fill: 'both' }));
    anims.push(bot.animate(lidFrames(-1), { duration: T, fill: 'both' }));
    anims.push(vig.animate([{ opacity: 1 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }], { duration: T * 1.1, easing: 'ease-out', fill: 'both' }));
    var b = blur.animate([
      { opacity: 1 }, { opacity: 1, offset: 0.45 }, { opacity: 0.55, offset: 0.7 }, { opacity: 0 }
    ], { duration: T * 1.25, easing: 'ease-out', fill: 'both' });
    anims.push(b);
    b.onfinish = finish;
    setTimeout(finish, T * 1.5);
    function finish() {
      if (waking !== ov) return;
      waking = null;
      root.classList.remove('is-waking');
      if (ov.parentNode) ov.parentNode.removeChild(ov);
    }
  }

  /** ผู้เล่นกดผ่านบทที่ 1 ไปก่อนตาลืมเสร็จ → เร่งให้จบเร็ว ไม่ให้ม่านเบลอค้างทับฉากถัดไป */
  function hurryWake() {
    if (!waking || !waking._anims) return;
    waking._anims.forEach(function (a) {
      try { if (a.updatePlaybackRate) a.updatePlaybackRate(6); else a.playbackRate = 6; } catch (e) { /* ignore */ }
    });
  }

  /* ---------------------------------------------------------------
   * 3) Fade แบบ Soft — หน้าเดิมจางออกทับหน้าใหม่ (ไม่แก้ app.js)
   * --------------------------------------------------------------- */
  var lastScrollY = window.scrollY || 0;
  window.addEventListener('scroll', function () { lastScrollY = window.scrollY; }, { passive: true });
  var ghost = null;
  function dropGhost() {
    if (ghost && ghost.parentNode) ghost.parentNode.removeChild(ghost);
    ghost = null;
  }
  function crossfade(oldNode, scrollY) {
    dropGhost();
    if (!CFG.fade.enabled || reduced() || !oldNode || oldNode.nodeType !== 1) return;
    if (!oldNode.classList.contains('screen')) return;
    // ห้ามมีอะไรที่โปรแกรม/โปรแกรมอ่านหน้าจอ/สคริปต์ทดสอบหาเจอซ้ำ
    oldNode.querySelectorAll('[id],[data-testid],[data-action],[tabindex]').forEach(function (n) {
      n.removeAttribute('id'); n.removeAttribute('data-testid'); n.removeAttribute('data-action'); n.removeAttribute('tabindex');
    });
    oldNode.removeAttribute('data-testid');
    var r = stage.getBoundingClientRect();
    var top = r.top + (window.scrollY || 0) - scrollY;
    var g = document.createElement('div');
    g.className = 'stage look-ghost';
    g.setAttribute('aria-hidden', 'true');
    g.inert = true;
    var cs = getComputedStyle(stage);
    g.style.cssText = 'position:fixed;margin:0;left:' + r.left + 'px;top:' + top + 'px;width:' + r.width + 'px;' +
      'padding:' + cs.padding + ';min-height:' + cs.minHeight + ';';
    g.appendChild(oldNode);
    document.body.appendChild(g);
    ghost = g;
    // drift > 0: หน้าเดิมลอยขึ้นเล็กน้อยแล้วจาง (เหมือนหมอกที่ลอยหายไป ใช้แค่ transform/opacity) · drift = 0: จาง + เบลอแบบเดิม
    var dr = +CFG.fade.drift || 0;
    var frames = dr
      ? [{ opacity: 1, transform: 'translate3d(0,0,0)' }, { opacity: 0, transform: 'translate3d(0,' + (-dr) + 'px,0)', offset: 0.7 }, { opacity: 0, transform: 'translate3d(0,' + (-dr) + 'px,0)' }]
      : [{ opacity: 1, filter: 'blur(0)' }, { opacity: 0, filter: 'blur(4px)', offset: 0.62 }, { opacity: 0, filter: 'blur(4px)' }];
    var a = g.animate ? g.animate(frames, { duration: CFG.fade.ms, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both' }) : null;
    if (a) a.onfinish = function () { if (ghost === g) dropGhost(); else if (g.parentNode) g.parentNode.removeChild(g); };
    setTimeout(function () { if (g.parentNode) g.parentNode.removeChild(g); if (ghost === g) ghost = null; }, CFG.fade.ms + 400);
  }

  /* ---------------------------------------------------------------
   * เฝ้าดูการเปลี่ยนหน้า
   * --------------------------------------------------------------- */
  var prevScreen = '';
  function onScreen(removed, scrollY) {
    var info = screenInfo();
    root.setAttribute('data-look-ch', String(info.ch));
    if (info.screen) root.setAttribute('data-look-screen', info.screen); else root.removeAttribute('data-look-screen');
    if (dust) dust.set(info.ch < CFG.dust.offFrom || info.ch === 0);
    if (info.screen === 'result' && info.el) {
      var codes = [];
      info.el.querySelectorAll('.branch-card[data-symbol]').forEach(function (c) {
        var code = codeOfSymbol(c.getAttribute('data-symbol'));
        if (code && codes.indexOf(code) < 0) codes.push(code);
      });
      setEnd(codes);
    } else setEnd([]);
    if (waking && info.screen !== 'chapter') hurryWake();
    var changed = info.screen !== prevScreen || removed;
    if (removed && changed) crossfade(removed, scrollY);
    if (info.screen === 'chapter' && info.ch === 1 && (prevScreen === 'intro' || prevScreen === 'cover' || prevScreen === '')) {
      if (prevScreen === 'intro') wake();
    }
    prevScreen = info.screen;
  }

  function boot() {
    initDust();
    if (!stage) return;
    onScreen(null, 0);
    var mo = new MutationObserver(function (list) {
      var removed = null;
      var added = false;
      list.forEach(function (m) {
        if (m.type !== 'childList') return;
        for (var i = 0; i < m.removedNodes.length; i++) {
          var n = m.removedNodes[i];
          if (n.nodeType === 1 && n.classList.contains('screen')) removed = n;
        }
        if (m.addedNodes.length) added = true;
      });
      if (!added && !removed) return;
      // app.js เลื่อนจอขึ้นบนสุดหลังวาดหน้าใหม่ → ตำแหน่งหน้าเดิมคือค่าก่อนเลื่อน
      var y = (window.scrollY || 0) === 0 ? lastScrollY : (window.scrollY || 0);
      onScreen(removed, y);
    });
    mo.observe(stage, { childList: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.IC_FX = {
    wake: wake,
    scatter: function (x, y) { if (dust) dust.scatter(x, y); }
  };
})();
