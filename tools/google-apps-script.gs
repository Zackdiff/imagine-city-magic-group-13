/**
 * Imagine City — ตัวรับข้อมูล (บัตรผ่าน + ผลลัพธ์) เข้า Google Sheets
 * ------------------------------------------------------------------
 * ติดตั้งครั้งเดียว:
 *  1. สร้าง Google Sheet ใหม่ 1 ไฟล์ (แชร์ให้เฉพาะทีม เพราะมีข้อมูลของน้อง ๆ)
 *  2. เมนู ส่วนขยาย > Apps Script (Extensions > Apps Script)
 *  3. ลบโค้ดเดิมในไฟล์ Code.gs ให้หมด วางโค้ดไฟล์นี้ทั้งไฟล์ แล้วกดบันทึก (Ctrl+S)
 *  4. (แนะนำ) เลือกฟังก์ชัน testDoPost ในแถบด้านบน แล้วกด Run หนึ่งครั้ง
 *     Google จะขอสิทธิ์เข้าถึงชีต ให้กดอนุญาต ถ้าขึ้นว่าแอปยังไม่ได้รับการยืนยัน
 *     ให้กด Advanced > Go to ... (unsafe) ได้เลย เพราะเป็นสคริปต์ของทีมเอง
 *     จากนั้นจะมีชีต "responses" พร้อมแถวทดสอบ 1 แถว (ลบทิ้งได้)
 *  5. กดปุ่ม Deploy (มุมขวาบน) > New deployment > ไอคอนเฟือง > Web app
 *       Execute as:      Me
 *       Who has access:  Anyone      <- ต้องเป็น Anyone เท่านั้น ไม่อย่างนั้นข้อมูลจะหายเงียบ ๆ
 *     แล้วกด Deploy
 *  6. คัดลอก Web app URL (ลงท้ายด้วย /exec) ไปใส่ใน assets/js/config.js ที่ submitEndpoint
 *  7. ทดสอบ: เปิด URL นั้นในเบราว์เซอร์ ต้องเห็นคำว่า ok
 *     แล้วเล่นเว็บจนถึงหน้าผลลัพธ์ 1 รอบ ต้องมีแถวใหม่ในชีต "responses"
 *
 * แก้โค้ดนี้ภายหลัง ต้อง deploy ใหม่ทุกครั้ง โค้ดใหม่ถึงจะมีผล:
 *   Deploy > Manage deployments > ไอคอนดินสอ > Version: New version > Deploy
 *   (วิธีนี้ URL เดิมใช้ต่อได้ ถ้ากด New deployment จะได้ URL ใหม่ ต้องไปแก้ config.js ด้วย)
 *
 * การทำงาน:
 *  - เว็บส่ง JSON มาเป็น text/plain (เพื่อไม่ให้ติด CORS) 1 ครั้ง = 1 แถว
 *  - หัวคอลัมน์จัดการเอง: คงลำดับคอลัมน์เดิมไว้ ถ้ามีคีย์ใหม่จะเพิ่มเป็นคอลัมน์ใหม่ทางขวา
 *    (ย้ายลำดับคอลัมน์ในชีตเองได้ สคริปต์อ่านหัวคอลัมน์ทุกครั้งก่อนเขียน แต่อย่าแก้ชื่อหัวคอลัมน์)
 *  - คอลัมน์ received_at = เวลาที่ Google ได้รับข้อมูล (ตามโซนเวลาของสเปรดชีต)
 *  - ข้อความทุกช่องถูกเก็บเป็นข้อความล้วน (กันสูตร และกันเลขอย่าง 0812 กลายเป็น 812)
 */

var SHEET_NAME = 'responses';
var TIME_COLUMN = 'received_at';
var KEY_PATTERN = /^[A-Za-z0-9_]{1,64}$/; // รับเฉพาะชื่อคีย์ปกติ กันคีย์แปลก ๆ มาสร้างคอลัมน์ขยะ
var MAX_COLUMNS = 120;
var MAX_BODY_CHARS = 20000;
var MAX_CELL_CHARS = 2000;

function doPost(e) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) return json_({ ok: false, error: 'busy' });
  try {
    var body = (e && e.postData && e.postData.contents) || '';
    if (!body || body.length > MAX_BODY_CHARS) throw new Error('empty or too large');
    var data = JSON.parse(body);
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('payload must be a JSON object');

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);

    var header = readHeader_(sheet);
    var keys = [TIME_COLUMN].concat(Object.keys(data).filter(function (k) { return KEY_PATTERN.test(k); }));
    var changed = false;
    keys.forEach(function (k) {
      if (header.indexOf(k) === -1 && header.length < MAX_COLUMNS) {
        header.push(k);
        changed = true;
      }
    });
    if (changed) writeHeader_(sheet, header);

    var now = new Date();
    var row = header.map(function (k) {
      if (k === TIME_COLUMN) return now;
      return Object.prototype.hasOwnProperty.call(data, k) ? toCell_(data[k]) : '';
    });
    sheet.appendRow(row);
    SpreadsheetApp.flush();
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String((err && err.message) || err) });
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return ContentService.createTextOutput('ok').setMimeType(ContentService.MimeType.TEXT);
}

/** กด Run ฟังก์ชันนี้ใน editor เพื่อขอสิทธิ์ครั้งแรกและลองเขียนแถวทดสอบ */
function testDoPost() {
  var res = doPost({ postData: { contents: JSON.stringify({ session_id: 'test-from-editor', result_name: 'ทดสอบ' }) } });
  Logger.log(res.getContent());
}

function readHeader_(sheet) {
  var lastCol = sheet.getLastColumn();
  if (lastCol < 1) return [];
  return sheet.getRange(1, 1, 1, lastCol).getDisplayValues()[0].map(function (v) {
    return String(v).trim();
  });
}

function writeHeader_(sheet, header) {
  var missing = header.length - sheet.getMaxColumns();
  if (missing > 0) sheet.insertColumnsAfter(sheet.getMaxColumns(), missing);
  sheet.getRange(1, 1, 1, header.length).setValues([header]).setFontWeight('bold');
  if (sheet.getFrozenRows() < 1) sheet.setFrozenRows(1);
}

function toCell_(v) {
  if (v === null || v === undefined) return '';
  if (typeof v === 'number' || typeof v === 'boolean') return v;
  var s = typeof v === 'object' ? JSON.stringify(v) : String(v);
  if (s.length > MAX_CELL_CHARS) s = s.slice(0, MAX_CELL_CHARS);
  // ' นำหน้า = ให้ชีตเก็บเป็นข้อความตามที่พิมพ์ (ไม่แสดงเครื่องหมาย ' ในเซลล์)
  return s === '' ? '' : "'" + s;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
