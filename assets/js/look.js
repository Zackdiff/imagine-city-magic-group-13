/*
 * Imagine City — สีของ 5 สาขา (ผู้ใช้ขอ 2026-11-20, T23: กลับไปใช้ชุดสีเดิมของเว็บ = ตาราง ASSETS.md ข้อ 1.4)
 *   DGA ส้มแดง #FF6A4D · DGD เหลืองทอง #FFC53D · IGD เขียว #3DD68C · AFX ฟ้า #5B8CFF · DEN ชมพู #FF5CA8
 *   (ก่อนหน้านี้ใช้สีตอนจบตามสไลด์คอนเซปต์หน้า 4: DGA ชมพู · DGD ชมพู-เหลือง · IGD เขียว · AFX ม่วง · DEN เขียวอ่อน)
 *
 * โหลดต่อจาก data.js (ก่อน engine.js/app.js) แล้วเขียนทับเฉพาะ "สี" ของแต่ละสาขา ไม่แตะข้อความหรือคะแนนใด ๆ
 *   color    = สีหลัก · colorInk = สีเข้มคู่กัน (ขอบสัญลักษณ์ในหยดสี)
 *   stops    = [สีอ่อน, สีหลัก] ใช้ไล่สีท้องฟ้าตอนจบ ออโรรา และการ์ดผลลัพธ์ (สีอ่อน = สีหลักผสมขาวครึ่งหนึ่ง)
 * ทุกที่ที่สีสื่อความหมายยังมีรูปทรงกำกับเหมือนเดิม (วงกลม/สี่เหลี่ยม/สามเหลี่ยม/ข้าวหลามตัด/บวก)
 */
(function () {
  'use strict';
  var PALETTE = {
    DGA: { color: '#FF6A4D', colorInk: '#2A0D06', stops: ['#FFB4A6', '#FF6A4D'] },          // ส้มแดง
    DGD: { color: '#FFC53D', colorInk: '#2B1E00', stops: ['#FFE29E', '#FFC53D'] },          // เหลืองทอง
    IGD: { color: '#3DD68C', colorInk: '#03261A', stops: ['#9EEAC6', '#3DD68C'] },          // เขียว
    AFX: { color: '#5B8CFF', colorInk: '#06143A', stops: ['#ADC6FF', '#5B8CFF'] },          // ฟ้า
    DEN: { color: '#FF5CA8', colorInk: '#3A0620', stops: ['#FFAED4', '#FF5CA8'] }           // ชมพู
  };
  window.IC_LOOK_PALETTE = PALETTE;
  var D = window.IC_DATA;
  if (!D || !D.branches || window.IC_LOOK_KEEP_COLORS) return;
  Object.keys(PALETTE).forEach(function (code) {
    var b = D.branches[code];
    if (!b) return;
    b.color = PALETTE[code].color;
    b.colorInk = PALETTE[code].colorInk;
  });
})();
