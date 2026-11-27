/*
 * Imagine City — ระบบคำนวณผลลัพธ์ (pure functions, ไม่แตะ DOM)
 * ใช้ได้ทั้งในเบราว์เซอร์ (window.IC_ENGINE) และใน Node (require) สำหรับเทสต์
 *
 * รูปแบบ answers (object เดียวเก็บทุกคำตอบ):
 *   ฉากที่นับคะแนน  → answers['1.1'] = 'DGA'      (รหัสสาขาของข้อที่เลือก)
 *   ย่านบทที่ 3       → answers['district:DGA'] = 2 (index ของตัวเลือกในย่านนั้น)
 *
 * กติกา (จาก "กติกาการให้คะแนน" ในเอกสาร):
 *   1. 11 ฉาก ข้อละ 1 คะแนนให้สาขาที่ติดป้าย
 *   2. สาขาที่ได้คะแนนสูงสุด = ผลลัพธ์
 *   3. ถ้าสองสาขาห่างกันไม่เกิน 1 คะแนน → ผลลัพธ์ผสมของสองสาขานั้น
 *   4. ถ้าคะแนนเสมอกันพอดี → ดูคำตอบฉาก 5.2 เป็นตัวตัดสิน (ใช้เลือกว่าสาขาไหน "นำ")
 *   5. ย่านในบทที่ 3 ดูจากคะแนนหลังฉาก 2.3 (อันดับ 2 ห่างไม่เกิน 1 → ไปย่านนั้นด้วย)
 *   6. อาชีพในผลลัพธ์: คำตอบในย่านบทที่ 3 ก่อน แล้วตามด้วยอาชีพอื่นของสาขาเดียวกัน
 *      (ตัดออกจากรายการเฉพาะชื่อที่อยู่ในอาชีพที่ขึ้นก่อนแบบตัวอักษรต่อตัวอักษร — ชื่ออาชีพในบรีฟไม่หายสักชื่อ)
 *   7. สุ่มลำดับตัวเลือกทุกครั้ง
 *
 * การตัดสินเสมอที่เอกสารไม่ได้ระบุ (ตีความเพิ่ม):
 *   - หลังกติกาข้อ 4 ถ้ายังเสมอ → สาขาที่ถูกเลือก "ล่าสุด" ชนะ แล้วจึงใช้ลำดับ DGA, DGD, IGD, AFX, DEN
 *   - การเลือกย่าน (ยังไม่มีฉาก 5.2) → ใช้ "เลือกล่าสุด" แล้วจึงใช้ลำดับมาตรฐาน
 *   - 5.2 เป็นฉากที่นับคะแนนฉากสุดท้าย กติกาข้อ 4 จึงให้ผลเหมือน "เลือกล่าสุดชนะ" ทุกกรณี
 *     และใช้ตัดสินอันดับ 2 ที่เสมอกันด้วย (เช่น 4/3/3 → อันดับ 2 คือสาขาที่ตอบ 5.2 ถ้าอยู่ในกลุ่มที่เสมอ)
 *   - เสมอกันที่อันดับ 1 ตั้งแต่ 3 สาขาขึ้นไป → ผลผสมโชว์แค่ 2 สาขาแรกตามลำดับข้างบน
 *
 * สวิตช์ใน data.js › rules สำหรับจุดที่บรีฟยังไม่ชัด (ค่าอื่นนอกจากที่ระบุ validate() จะแจ้ง error):
 *   passportPosition 'beforeStage' | 'afterStory'  ตำแหน่งบัตรผ่าน (สไลด์ 11)                     → flow()
 *   tieMode          'mixed' | 'single'           เสมอพอดี = ผลผสม หรือผลเดี่ยว (สไลด์ 12 กรณี B) → computeResult()
 *   nameSet          'story' | 'table'            ชื่อผลลัพธ์/ชื่อย่านชุดไหน (สไลด์ 12)           → resultNameOf(), districtLabelOf()
 * หน้าเว็บต้องใช้ resultNameOf() / districtLabelOf() ทุกที่ที่โชว์ชื่อ ห้ามอ่าน resultName / title ตรง ๆ
 * เทสต์: npm test (หรือ node --test)  ·  สถิติผลลัพธ์: node tests/simulate.mjs
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./data.js'));
  } else {
    root.IC_ENGINE = factory(root.IC_DATA);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (DATA) {
  'use strict';

  var BRANCHES = DATA.branchOrder.slice();
  var RULES = DATA.rules; // อ้างถึง object เดิม: สวิตช์ด้านล่างอ่านค่าตอนเรียกใช้ทุกครั้ง
  var SCORED = RULES.scoredSceneIds.slice();

  // ค่าที่ใช้ได้ของสวิตช์ใน rules (ตัวแรก = ค่าเริ่มต้น ใช้แทนถ้าค่าผิด — validate() แจ้ง error ไว้แล้ว)
  var RULE_VALUES = {
    passportPosition: ['beforeStage', 'afterStory'],
    tieMode: ['mixed', 'single'],
    nameSet: ['story', 'table']
  };
  // รูปทรงสัญลักษณ์ของสาขาที่หน้าเว็บวาดได้ (เส้นวาดอยู่ใน app.js › GLYPH)
  var SYMBOLS = ['circle', 'square', 'triangle', 'diamond', 'plus'];
  function ruleValue(key) {
    var v = RULES[key];
    return RULE_VALUES[key].indexOf(v) !== -1 ? v : RULE_VALUES[key][0];
  }

  function emptyScores() {
    var s = {};
    BRANCHES.forEach(function (b) { s[b] = 0; });
    return s;
  }

  /** คะแนนของแต่ละสาขาจากชุดฉากที่กำหนด (ค่าเริ่มต้น = 11 ฉากที่นับคะแนน) */
  function scoreOf(answers, sceneIds) {
    var s = emptyScores();
    (sceneIds || SCORED).forEach(function (id) {
      var b = answers ? answers[id] : null;
      if (b && Object.prototype.hasOwnProperty.call(s, b)) s[b] += 1;
    });
    return s;
  }

  /** index ล่าสุดใน sceneIds ที่เลือกสาขา b (-1 ถ้าไม่เคยเลือก) */
  function lastPickIndex(answers, sceneIds, b) {
    for (var i = sceneIds.length - 1; i >= 0; i--) {
      if (answers && answers[sceneIds[i]] === b) return i;
    }
    return -1;
  }

  /**
   * เรียงสาขาจากคะแนนมากไปน้อย
   * เสมอ → (ถ้ามี tieScene) สาขาของคำตอบฉากนั้นชนะ → เลือกล่าสุดชนะ → ลำดับมาตรฐาน
   */
  function rank(scores, answers, sceneIds, tieScene) {
    sceneIds = sceneIds || SCORED;
    var tieBranch = tieScene && answers ? answers[tieScene] : null;
    return BRANCHES.slice().sort(function (a, b) {
      if (scores[b] !== scores[a]) return scores[b] - scores[a];
      if (tieBranch) {
        if (a === tieBranch) return -1;
        if (b === tieBranch) return 1;
      }
      var ra = lastPickIndex(answers, sceneIds, a);
      var rb = lastPickIndex(answers, sceneIds, b);
      if (rb !== ra) return rb - ra;
      return BRANCHES.indexOf(a) - BRANCHES.indexOf(b);
    });
  }

  /** ย่านที่จะพาไปในบทที่ 3 (1 หรือ 2 ย่าน) — กติกาข้อ 5 */
  function districtsFor(answers) {
    var basis = RULES.districtBasis;
    var s = scoreOf(answers, basis);
    var r = rank(s, answers, basis, null);
    var out = [r[0]];
    if (s[r[0]] - s[r[1]] <= RULES.districtGap) out.push(r[1]);
    return out;
  }

  /** บทคืนเทศกาล = บทสุดท้าย (ฉากแรกของบทคือ 5.1 "ขึ้นเวที") */
  function stageChapterId() {
    var last = DATA.chapters[DATA.chapters.length - 1];
    return last ? last.id : null;
  }

  /**
   * ลำดับขั้นทั้งหมดของการเล่น (คำนวณใหม่ทุกครั้ง เพราะย่านขึ้นกับคำตอบ)
   * ขั้นมีรูปแบบ: 'intro' | 'chapter:N' | '<sceneId>' | 'district:<BR>' | 'passport' | 'result'
   * ตำแหน่งบัตรผ่านตาม rules.passportPosition (สไลด์ 11):
   *   'beforeStage' → … chapter:5 › passport › 5.1 › 5.2 › result
   *   'afterStory'  → … chapter:5 › 5.1 › 5.2 › passport › result
   * 'result' อยู่ท้ายสุดเสมอ
   */
  function flow(answers) {
    var before = ruleValue('passportPosition') === 'beforeStage';
    var stageId = stageChapterId();
    var steps = ['intro'];
    DATA.chapters.forEach(function (ch) {
      steps.push('chapter:' + ch.id);
      if (before && ch.id === stageId) steps.push('passport');
      ch.steps.forEach(function (st) {
        if (st === '@districts') {
          districtsFor(answers).forEach(function (b) { steps.push('district:' + b); });
        } else {
          steps.push(st);
        }
      });
    });
    if (!before) steps.push('passport');
    steps.push('result');
    return steps;
  }

  /** ชนิดของขั้น */
  function stepKind(step) {
    if (step === 'intro' || step === 'passport' || step === 'result') return step;
    if (step.indexOf('chapter:') === 0) return 'chapter';
    if (step.indexOf('district:') === 0) return 'district';
    return 'scene';
  }

  /** จำนวนฉากที่นับคะแนนที่ตอบแล้ว (0–11) — นับเฉพาะคำตอบที่เป็นรหัสสาขาจริง ให้ตรงกับ scoreOf */
  function progress(answers) {
    var n = 0;
    SCORED.forEach(function (id) {
      if (answers && BRANCHES.indexOf(answers[id]) !== -1) n++;
    });
    return n;
  }

  /** ชื่อผลลัพธ์ผสมของคู่สาขา (หาได้ทั้งสองทิศ) */
  function mixedNameOf(a, b) {
    return DATA.mixedNames[a + '+' + b] || DATA.mixedNames[b + '+' + a] || null;
  }

  /** ชื่อผลลัพธ์ของสาขา ตามชุดชื่อที่เลือก (rules.nameSet: story = resultName, table = tableName) */
  function resultNameOf(code) {
    var b = DATA.branches[code];
    if (!b) return '';
    return ruleValue('nameSet') === 'table' && b.tableName ? b.tableName : b.resultName;
  }

  /**
   * ชื่อย่านของสาขา ตามชุดชื่อที่เลือก → { name, place, title }
   *   story: districts.XXX.name / place / title
   *   table: districts.XXX.tableTitle แยกที่ ": " เช่น "ย่านดีไซน์: ถนนแบรนด์" → name "ย่านดีไซน์", place "ถนนแบรนด์"
   */
  function districtLabelOf(code) {
    var d = DATA.districts[code];
    if (!d) return { name: '', place: '', title: '' };
    if (ruleValue('nameSet') === 'table' && d.tableTitle) {
      var t = String(d.tableTitle);
      var i = t.indexOf(': ');
      if (i > 0) return { name: t.slice(0, i).trim(), place: t.slice(i + 2).trim(), title: t };
    }
    return { name: d.name, place: d.place, title: d.title };
  }

  /** อาชีพของสาขา b: อาชีพที่เลือกในย่าน (ถ้าแวะย่านนั้น) + อาชีพที่เหลือของสาขา
   *  visited ไม่ใส่ก็ได้ → ใช้ย่านที่คำนวณจากคำตอบปัจจุบัน (districtsFor) */
  function careersFor(b, answers, visited) {
    if (!Array.isArray(visited)) visited = districtsFor(answers);
    var branch = DATA.branches[b];
    var district = DATA.districts[b];
    var featured = null;
    var covered = [];
    var idx = answers ? answers['district:' + b] : undefined;
    if (visited.indexOf(b) !== -1 && typeof idx === 'number' && district.options[idx]) {
      var opt = district.options[idx];
      featured = { text: opt.text, career: opt.career, index: idx };
      covered = opt.covers || [];
    }
    return {
      featured: featured,
      others: branch.careers.filter(function (c) { return covered.indexOf(c) === -1; })
    };
  }

  /** covers ของตัวเลือกย่านต้องอยู่ใน career ของตัวเลือกนั้นคำต่อคำ (ทั้งก้อน หรือช่วงที่คั่นด้วย " / ") */
  function careerContains(career, name) {
    var s = String(career || '');
    return s === name || s.split(' / ').indexOf(name) !== -1;
  }

  /** ผลลัพธ์สุดท้าย */
  function computeResult(answers) {
    var scores = scoreOf(answers, SCORED);
    var ranked = rank(scores, answers, SCORED, RULES.tieBreakScene);
    var primary = ranked[0];
    var runnerUp = ranked[1];
    var gap = scores[primary] - scores[runnerUp];
    // rules.tieMode 'single': เสมอกันพอดี (ห่าง 0) → ผลเดี่ยวของอันดับ 1 (ตัดสินด้วย 5.2 → เลือกล่าสุด → ลำดับมาตรฐาน)
    // ห่างกันพอดี 1 คะแนนยังเป็นผลผสมตามข้อ 3 ทั้งสองโหมด
    var tieSingle = ruleValue('tieMode') === 'single' && gap === 0;
    var mixed = gap <= RULES.mixedGap && !tieSingle;
    var secondary = mixed ? runnerUp : null;
    var branches = mixed ? [primary, secondary] : [primary];
    var visited = districtsFor(answers);

    var careers = {};
    branches.forEach(function (b) { careers[b] = careersFor(b, answers, visited); });

    // ย่านที่แวะแล้วเลือกอาชีพไว้ แต่ไม่ใช่สาขาในผลลัพธ์ — ไม่แสดงบนหน้าผล (อาชีพในผลลัพธ์ต้องมาจากสาขาในผลลัพธ์ตามบรีฟข้อ 6)
    // เก็บไว้ให้เทสต์และทีมตรวจ ข้อมูลเดียวกันเข้าชีตผ่าน district1/district2 อยู่แล้ว
    var explored = visited
      .filter(function (b) { return branches.indexOf(b) === -1; })
      .filter(function (b) { return typeof answers['district:' + b] === 'number'; })
      .map(function (b) {
        var opt = DATA.districts[b].options[answers['district:' + b]];
        return opt ? { branch: b, career: opt.career, text: opt.text } : null;
      })
      .filter(Boolean);

    var name = mixed ? (mixedNameOf(primary, secondary) || resultNameOf(primary))
                     : resultNameOf(primary);

    return {
      scores: scores,
      ranked: ranked,
      primary: primary,
      secondary: secondary,
      mixed: mixed,
      gap: gap,
      name: name,
      branches: branches,
      careers: careers,
      districts: visited,
      explored: explored,
      answered: progress(answers),
      total: SCORED.length
    };
  }

  /**
   * คำตอบจำลองสำหรับพรีวิวหน้าผลลัพธ์ของทีม (app.js: ?r=A หรือ ?r=A,B) — ไม่ใช้ตอนเล่นจริง
   *   [A]    → A 8 คะแนน สาขาอื่น 0–1 = ผลเดี่ยวของ A
   *   [A, B] → A 5 / B 4 (ห่างพอดี 1 ตามกติกาข้อ 3) = ผลผสม A นำ B ทั้ง tieMode 'mixed' และ 'single'
   *            (ห้ามให้เสมอพอดี เพราะ tieMode 'single' จะกลายเป็นผลเดี่ยว แล้วทีมพรีวิวผลผสมไม่ได้)
   * ตอบทุกย่านที่ได้แวะ (ย่านแรกตัวเลือกที่ 1, ย่านที่สองตัวเลือกที่ 2)
   */
  function previewAnswers(codes) {
    var A = codes && codes[0];
    var B = codes && codes[1];
    if (BRANCHES.indexOf(A) === -1) return {};
    if (B === A || BRANCHES.indexOf(B) === -1) B = null;
    var others = BRANCHES.filter(function (c) { return c !== A && c !== B; });
    var pat;
    if (!B) {
      pat = { '4.1': others[0], '4.2': others[1], '5.1': others[2] };
    } else {
      pat = { '1.1': A, '1.2': B, '1.3': A, '2.1': B, '2.2': A, '2.3': B, 'gate': A, '4.1': others[1], '4.2': others[0], '5.1': B, '5.2': A };
    }
    var a = {};
    SCORED.forEach(function (id) { a[id] = pat[id] || A; });
    districtsFor(a).forEach(function (c, i) { a['district:' + c] = i % DATA.districts[c].options.length; });
    return a;
  }

  /* ---------------- สุ่มลำดับตัวเลือก (กติกาข้อ 7) ----------------
   * ใช้ seed ต่อรอบการเล่น เพื่อให้ย้อนกลับ/รีเฟรชแล้วลำดับเดิม แต่เล่นรอบใหม่ได้ลำดับใหม่ */
  function hashString(str) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  /** คืน array ของ index [0..n-1] ที่สุ่มแล้ว (คงที่สำหรับ seed + key เดียวกัน) */
  function shuffledOrder(n, seed, key) {
    var order = [];
    for (var i = 0; i < n; i++) order.push(i);
    if (!RULES.shuffleOptions) return order;
    var rnd = mulberry32(hashString(String(seed) + '|' + String(key)));
    for (var j = n - 1; j > 0; j--) {
      var k = Math.floor(rnd() * (j + 1));
      var tmp = order[j]; order[j] = order[k]; order[k] = tmp;
    }
    return order;
  }

  /* ---------------- ข้อมูลส่งเข้าชีต (แถวเดียว คอลัมน์คงที่) ---------------- */
  function joinVal(v) {
    if (v == null) return '';
    if (Array.isArray(v)) {
      return v.map(function (x) { return x == null ? '' : String(x).trim(); })
              .filter(function (x) { return x !== ''; })
              .join(', ');
    }
    return String(v).trim();
  }
  function isBlank(v) {
    return v == null || (Array.isArray(v) ? v.length === 0 : String(v).trim() === '');
  }
  function hasChoice(v, choice) {
    return Array.isArray(v) ? v.indexOf(choice) !== -1 : v === choice;
  }
  function buildSubmission(opts) {
    opts = opts || {};
    var answers = opts.answers || {};
    var passport = opts.passport || {};
    var result = opts.result || computeResult(answers);
    var row = {
      submitted_at: opts.submittedAt || '',
      session_id: opts.sessionId || '',
      duration_sec: opts.durationSec == null ? '' : opts.durationSec
    };
    DATA.passport.fields.forEach(function (f) {
      var v = passport[f.id];
      var s = joinVal(v);
      if (f.other) {
        // ข้อความที่พิมพ์ในช่อง "อื่น ๆ" ใช้เฉพาะตอนที่ยังเลือกข้อ "อื่น ๆ" (ข้อสุดท้าย) อยู่
        // หรือไม่ได้เลือกข้อไหนเลย — กันข้อความค้างจากตอนที่เคยเลือก "อื่น ๆ" แล้วเปลี่ยนใจ
        var other = joinVal(passport[f.id + '_other']);
        var otherChoice = f.options ? f.options[f.options.length - 1] : null;
        if (other && (isBlank(v) || hasChoice(v, otherChoice))) {
          s = s ? s + ' (' + other + ')' : other;
        }
      }
      row['p_' + f.id] = s;
    });
    SCORED.forEach(function (id) {
      row['ans_' + id.replace('.', '_')] = answers[id] || '';
    });
    // คอลัมน์ย่านคงที่ 2 ชุดเสมอ (แวะย่านเดียว → ชุดที่ 2 ว่าง)
    var ds = result.districts || [];
    for (var di = 0; di < 2; di++) {
      var b = ds[di] || '';
      var idx = b ? answers['district:' + b] : undefined;
      var opt = b && typeof idx === 'number' && DATA.districts[b] ? DATA.districts[b].options[idx] : null;
      row['district' + (di + 1)] = b;
      row['district' + (di + 1) + '_career'] = opt ? opt.career : '';
    }
    BRANCHES.forEach(function (b) { row['score_' + b] = result.scores[b]; });
    row.result_primary = result.primary;
    row.result_secondary = result.secondary || '';
    row.result_mixed = result.mixed ? 'yes' : 'no';
    row.result_name = result.name;
    return row;
  }

  /* ---------------- ตรวจความถูกต้องของ data.js ---------------- */
  function validate() {
    var errors = [];
    SCORED.forEach(function (id) {
      var sc = DATA.scenes[id];
      if (!sc) { errors.push('missing scene ' + id); return; }
      var seen = {};
      sc.options.forEach(function (o) { seen[o.branch] = (seen[o.branch] || 0) + 1; });
      BRANCHES.forEach(function (b) {
        if (seen[b] !== 1) errors.push('scene ' + id + ' must have exactly one option for ' + b);
      });
      if (sc.options.length !== BRANCHES.length) errors.push('scene ' + id + ' must have ' + BRANCHES.length + ' options');
    });
    // ลำดับฉากในบทต้องตรงกับ rules.scoredSceneIds เพราะการตัดสินเสมอแบบ "เลือกล่าสุด" อาศัยลำดับนี้
    var played = [];
    var beforeDistricts = null;
    DATA.chapters.forEach(function (ch) {
      ch.steps.forEach(function (st) {
        if (st === '@districts') { beforeDistricts = played.slice(); return; }
        if (!DATA.scenes[st]) errors.push('chapter ' + ch.id + ' step "' + st + '" is not a scene');
        played.push(st);
      });
      if (ch.image && !DATA.assets[ch.image]) errors.push('chapter ' + ch.id + ' image "' + ch.image + '" not in assets');
    });
    if (played.join(',') !== SCORED.join(',')) {
      errors.push('scenes in chapters (' + played.join(',') + ') must match rules.scoredSceneIds in the same order');
    }
    if (!beforeDistricts) errors.push('chapters have no @districts step');
    else if (beforeDistricts.join(',') !== RULES.districtBasis.join(',')) {
      errors.push('rules.districtBasis must equal the scenes played before @districts (' + beforeDistricts.join(',') + ')');
    }
    if (SCORED.indexOf(RULES.tieBreakScene) === -1) errors.push('rules.tieBreakScene "' + RULES.tieBreakScene + '" is not a scored scene');
    Object.keys(RULE_VALUES).forEach(function (key) {
      if (RULE_VALUES[key].indexOf(RULES[key]) === -1) {
        errors.push('rules.' + key + ' must be one of ' + RULE_VALUES[key].map(function (v) { return "'" + v + "'"; }).join(' | ') +
          ' (got ' + JSON.stringify(RULES[key]) + ')');
      }
    });
    var stageCh = DATA.chapters[DATA.chapters.length - 1];
    if (!stageCh || !stageCh.steps.length || !DATA.scenes[stageCh.steps[0]]) {
      errors.push('the last chapter must start with a scene (passportPosition "beforeStage" puts the passport right before it)');
    }
    var symbolSeen = {};
    BRANCHES.forEach(function (b) {
      var d = DATA.districts[b];
      var br = DATA.branches[b];
      if (!br) { errors.push('missing branch ' + b); return; }
      if (!d) { errors.push('missing district ' + b); return; }
      if (SYMBOLS.indexOf(br.symbol) === -1) {
        errors.push('branch ' + b + ' symbol must be one of ' + SYMBOLS.join(', ') + ' (got ' + JSON.stringify(br.symbol) + ')');
      } else if (symbolSeen[br.symbol]) {
        errors.push('branch ' + b + ' symbol "' + br.symbol + '" is already used by ' + symbolSeen[br.symbol]);
      } else symbolSeen[br.symbol] = b;
      // ชื่อทั้งสองชุดต้องครบ จะได้สลับ rules.nameSet ได้ทันที
      if (!br.resultName || !String(br.resultName).trim()) errors.push('branch ' + b + ' has no resultName');
      if (!br.tableName || !String(br.tableName).trim()) errors.push('branch ' + b + ' has no tableName');
      if (!d.name || !d.place || !d.title) errors.push('district ' + b + ' needs name, place and title');
      var tt = String(d.tableTitle || '');
      var cut = tt.indexOf(': ');
      if (cut <= 0 || !tt.slice(cut + 2).trim()) {
        errors.push('district ' + b + ' tableTitle must look like "ชื่อย่าน: ชื่อสถานที่" (got ' + JSON.stringify(d.tableTitle) + ')');
      }
      br.careers.forEach(function (c, i) {
        if (br.careers.indexOf(c) !== i) errors.push('branch ' + b + ' lists career "' + c + '" twice');
      });
      if (!d.options || !d.options.length) { errors.push('district ' + b + ' has no options'); return; }
      d.options.forEach(function (o, i) {
        if (!o.career) errors.push('district ' + b + ' option ' + i + ' has no career');
        (o.covers || []).forEach(function (c) {
          if (br.careers.indexOf(c) === -1) errors.push('district ' + b + ' option ' + i + ' covers unknown career "' + c + '"');
          else if (!careerContains(o.career, c)) {
            errors.push('district ' + b + ' option ' + i + ' covers "' + c + '" but its career "' + o.career +
              '" does not contain that name word for word (the brief career would vanish from the result)');
          }
        });
      });
    });
    for (var i = 0; i < BRANCHES.length; i++) {
      for (var j = i + 1; j < BRANCHES.length; j++) {
        if (!mixedNameOf(BRANCHES[i], BRANCHES[j])) errors.push('missing mixed name ' + BRANCHES[i] + '+' + BRANCHES[j]);
      }
    }
    Object.keys(DATA.mixedNames).forEach(function (k) {
      var p = k.split('+');
      if (p.length !== 2 || p[0] === p[1] || BRANCHES.indexOf(p[0]) === -1 || BRANCHES.indexOf(p[1]) === -1) {
        errors.push('mixed name key "' + k + '" is not a pair of two different branch codes');
      } else if (DATA.mixedNames[p[1] + '+' + p[0]] !== undefined) {
        errors.push('mixed name for ' + k + ' is defined in both key orders');
      }
    });
    Object.keys(DATA.scenes).forEach(function (id) {
      var img = DATA.scenes[id].image;
      if (img && !DATA.assets[img]) errors.push('scene ' + id + ' image "' + img + '" not in assets');
    });
    Object.keys(DATA.districts).forEach(function (b) {
      var img = DATA.districts[b].image;
      if (img && !DATA.assets[img]) errors.push('district ' + b + ' image "' + img + '" not in assets');
    });
    return errors;
  }

  return {
    BRANCHES: BRANCHES,
    SCORED: SCORED,
    scoreOf: scoreOf,
    rank: rank,
    districtsFor: districtsFor,
    flow: flow,
    stepKind: stepKind,
    progress: progress,
    mixedNameOf: mixedNameOf,
    resultNameOf: resultNameOf,
    districtLabelOf: districtLabelOf,
    RULE_VALUES: RULE_VALUES,
    SYMBOLS: SYMBOLS,
    careersFor: careersFor,
    computeResult: computeResult,
    previewAnswers: previewAnswers,
    shuffledOrder: shuffledOrder,
    buildSubmission: buildSubmission,
    validate: validate
  };
});
