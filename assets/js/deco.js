/*
 * Imagine City — ธีมเกาะลอยฟ้า: ของตกแต่งที่ต้องใช้สคริปต์ (ไม่มีข้อความ ไม่สร้างปุ่ม ไม่แตะ #stage)
 * ---------------------------------------------------------------
 * 1) สีของแสงออโรรา: เริ่มเป็นสีเงิน แล้วค่อย ๆ ได้สีของทางที่ผู้เล่นเลือก (สีเดียวกับไฟหน้าต่างเมืองด้านล่าง)
 *    อ่านอย่างเดียวจากหน้าต่างที่ app.js จุดไฟแล้ว (#skyline .sk-w.is-lit) → ตั้ง --au-c1/2/3 บน <html>
 *    --au-c1 = สีที่เลือกมากที่สุด · --au-c2 = อันดับสอง · --au-c3 = อันดับสาม (ถ้ามีน้อยกว่าก็ใช้สีก่อนหน้าซ้ำ)
 *    ความเข้มของสีคุมด้วย --drain ใน CSS
 * 2) ตกผ่านประตูมิติ: กดเริ่มจากหน้าปก (หน้าปก → ก่อนออกเดินทาง) → ใส่ html.is-crossing ราว 1.3 วินาที
 *    CSS ทำให้จันทร์สว่างวาบ เกาะพุ่งผ่าน ทั้งจอขาวนวลแล้วค่อยเห็นอีกโลก (แล้ว fx.js ลืมตาในบทที่ 1)
 *    ผู้ใช้ที่ตั้ง "ลดการเคลื่อนไหว" → ไม่มีแสงวาบ
 */
(function () {
  'use strict';
  var root = document.documentElement;
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function reduced() { return !!(mq && mq.matches); }

  /* ---------- 1) สีออโรรา ---------- */
  var skyline = document.getElementById('skyline');
  var raf = 0;
  var lastKey = '';
  function update() {
    raf = 0;
    var count = {};
    var order = [];
    var wins = skyline.querySelectorAll('.sk-w.is-lit');
    for (var i = 0; i < wins.length; i++) {
      var c = wins[i].style.fill;
      if (!c) continue;
      if (!count[c]) { count[c] = 0; order.push(c); }
      count[c]++;
    }
    order.sort(function (a, b) { return count[b] - count[a]; });
    var key = order.join('|');
    if (key === lastKey) return;
    lastKey = key;
    if (!order.length) {
      ['--au-c1', '--au-c2', '--au-c3'].forEach(function (k) { root.style.removeProperty(k); });
      return;
    }
    root.style.setProperty('--au-c1', order[0]);
    root.style.setProperty('--au-c2', order[1] || order[0]);
    root.style.setProperty('--au-c3', order[2] || order[1] || order[0]);
  }
  function queue() { if (!raf) raf = requestAnimationFrame(update); }
  if (skyline) {
    new MutationObserver(queue).observe(skyline, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'style'] });
    queue();
  }

  /* ---------- 2) ตกผ่านประตูมิติ ---------- */
  var prev = root.getAttribute('data-look-screen') || '';
  var crossTimer = 0;
  function cross() {
    if (reduced()) return;
    clearTimeout(crossTimer);
    root.classList.remove('is-crossing');
    void root.offsetWidth; // เริ่มแอนิเมชันใหม่ทุกครั้ง
    root.classList.add('is-crossing');
    crossTimer = setTimeout(function () { root.classList.remove('is-crossing'); }, 1400);
  }
  function onScreen() {
    var s = root.getAttribute('data-look-screen') || '';
    if (s === prev) return;
    if (prev === 'cover' && s === 'intro') cross();
    else if (s !== 'intro' && root.classList.contains('is-crossing')) { clearTimeout(crossTimer); root.classList.remove('is-crossing'); }
    prev = s;
  }
  new MutationObserver(onScreen).observe(root, { attributes: true, attributeFilter: ['data-look-screen'] });
})();
