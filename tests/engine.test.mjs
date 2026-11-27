// Imagine City — automated tests for assets/js/engine.js (+ the scoring tables in data.js)
// Run from the site root:   npm test     (or just: node --test — not "node --test tests/")
// Rules under test: "กติกาการให้คะแนน" (PDF p.7) and the tables on PDF pp.7–10,
// plus the three switches the lecturer's slides 11–12 ask the team to decide (rules.passportPosition,
// rules.tieMode, rules.nameSet) and the colour + symbol rule of slide 13 (branches[].symbol).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const E = require('../assets/js/engine.js');
const D = require('../assets/js/data.js');

// The three switches in data.js › rules are for the lecturer to decide (DECISIONS.md §0). The team may change them at any
// time, so the suite must not depend on the shipped values: remember them, check they are valid (see the
// "shipped value" tests), then run everything against the reference values below. Tests that need another value use
// withRules(). Result: `npm test` passes whatever the switches are set to.
const SHIPPED = { passportPosition: D.rules.passportPosition, tieMode: D.rules.tieMode, nameSet: D.rules.nameSet };
const REFERENCE = { passportPosition: 'beforeStage', tieMode: 'mixed', nameSet: 'story' };
Object.assign(D.rules, REFERENCE);

const B = ['DGA', 'DGD', 'IGD', 'AFX', 'DEN'];
const S = ['1.1', '1.2', '1.3', '2.1', '2.2', '2.3', 'gate', '4.1', '4.2', '5.1', '5.2'];
const BASIS = S.slice(0, 6);
const LATE = S.slice(6);

/* ------------------------------------------------------------------ helpers */

/** answers from a list of branch codes in play order (S[0], S[1], ...) plus extra keys */
function play(codes, extra = {}) {
  const list = typeof codes === 'string' ? codes.trim().split(/\s+/) : codes;
  const a = {};
  list.forEach((c, i) => { if (c && c !== '-') a[S[i]] = c; });
  return Object.assign(a, extra);
}

function mulberry32(a) {
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** a district answer for every district in the current flow (index 0..3) */
function answerDistricts(a, pick = () => 0) {
  E.districtsFor(a).forEach((b) => { a['district:' + b] = pick(b); });
  return a;
}

/** independent re-statement of rules 1–4 (written differently from the engine on purpose) */
function oracle(answers) {
  const score = Object.fromEntries(B.map((b) => [b, 0]));
  const last = Object.fromEntries(B.map((b) => [b, -1]));
  S.forEach((id, i) => {
    const v = answers[id];
    if (B.includes(v)) { score[v] += 1; last[v] = i; }
  });
  const decider = answers['5.2'];
  const key = (b) => [score[b], b === decider ? 1 : 0, last[b], -B.indexOf(b)];
  const ranked = [...B].sort((x, y) => {
    const kx = key(x); const ky = key(y);
    for (let i = 0; i < kx.length; i++) if (kx[i] !== ky[i]) return ky[i] - kx[i];
    return 0;
  });
  const gap = score[ranked[0]] - score[ranked[1]];
  return { score, ranked, gap, mixed: gap <= 1, primary: ranked[0], secondary: gap <= 1 ? ranked[1] : null };
}

/** temporarily mutate the shared data object (engine holds a live reference to it) */
function withData(mutate, fn) {
  const restore = mutate();
  try { return fn(); } finally { restore(); }
}

/** run fn with some data.rules switched (restored afterwards, even if fn throws) */
function withRules(patch, fn) {
  return withData(() => {
    const before = {};
    for (const k of Object.keys(patch)) { before[k] = [Object.prototype.hasOwnProperty.call(D.rules, k), D.rules[k]]; D.rules[k] = patch[k]; }
    return () => {
      for (const [k, [had, v]] of Object.entries(before)) { if (had) D.rules[k] = v; else delete D.rules[k]; }
    };
  }, fn);
}

const HEAD = ['intro', 'chapter:1', '1.1', '1.2', '1.3', 'chapter:2', '2.1', '2.2', '2.3', 'chapter:3'];
const MID = ['gate', 'chapter:4', '4.1', '4.2', 'chapter:5'];

const EXPECTED_SUBMISSION_KEYS = [
  'submitted_at', 'session_id', 'duration_sec',
  'p_nickname', 'p_grade', 'p_track', 'p_province', 'p_source', 'p_factors', 'p_stage', 'p_experience', 'p_channel',
  'ans_1_1', 'ans_1_2', 'ans_1_3', 'ans_2_1', 'ans_2_2', 'ans_2_3', 'ans_gate', 'ans_4_1', 'ans_4_2', 'ans_5_1', 'ans_5_2',
  'district1', 'district1_career', 'district2', 'district2_career',
  'score_DGA', 'score_DGD', 'score_IGD', 'score_AFX', 'score_DEN',
  'result_primary', 'result_secondary', 'result_mixed', 'result_name'
];

/* ===================================================== data ↔ PDF tables */

describe('data.js matches the brief (PDF pp.7–10, team-only tables)', () => {
  it('has exactly the 5 branch codes, canonical order DGA, DGD, IGD, AFX, DEN', () => {
    assert.deepEqual(D.branchOrder, B);
    assert.deepEqual(E.BRANCHES, B);
    assert.deepEqual(Object.keys(D.branches).sort(), [...B].sort());
  });

  it('rule constants: 11 scored scenes, mixed gap 1, tie-break 5.2, districts from 1.1–2.3 with gap 1, shuffle on', () => {
    assert.deepEqual(D.rules.scoredSceneIds, S);
    assert.deepEqual(E.SCORED, S);
    assert.equal(D.rules.mixedGap, 1);
    assert.equal(D.rules.tieBreakScene, '5.2');
    assert.deepEqual(D.rules.districtBasis, BASIS);
    assert.equal(D.rules.districtGap, 1);
    assert.equal(D.rules.shuffleOptions, true);
  });

  // short labels from the table "ฉากไหน ตอบอะไร ได้สาขาอะไร" (PDF p.7–8) → a keyword that
  // must appear in exactly one option of the scene, and that option must carry this branch
  const SCENE_TABLE = {
    '1.1': { DGA: 'ชอล์ก', DGD: 'ป้าย', IGD: 'กติกา', AFX: 'ดัน', DEN: 'รวม' },
    '1.2': { DGA: 'สเก็ตช์', DGD: 'ตัวอักษร', IGD: 'ตลับเกม', AFX: 'กล้องฟิล์ม', DEN: 'ไมโครโฟน' },
    '1.3': { DGA: 'ภาพวาด', DGD: 'โลโก้', IGD: 'เกม', AFX: 'เครื่องฉาย', DEN: 'เพลง' },
    '2.1': { DGA: 'วาดสะพาน', DGD: 'ป้าย', IGD: 'กลไก', AFX: 'ประกอบตัวเอง', DEN: 'ฉลอง' },
    '2.2': { DGA: 'วาดตัวการ์ตูน', DGD: 'สติกเกอร์', IGD: 'เกม', AFX: 'เดินและพูด', DEN: 'ฟังเรื่อง' },
    '2.3': { DGA: 'วาดภาพ', DGD: 'แบรนด์', IGD: 'เกม', AFX: 'คลิป', DEN: 'โปรโมต' },
    gate: { DGA: 'สังเกต', DGD: 'องค์ประกอบ', IGD: 'ระบบ', AFX: 'เคลื่อนไหว', DEN: 'เล่าเรื่อง' },
    '4.1': { DGA: 'วาดภาพ', DGD: 'ไกด์', IGD: 'สนุก', AFX: 'ตัวอย่าง', DEN: 'คนกลาง' },
    '4.2': { DGA: 'แผนที่', DGD: 'ตาราง', IGD: 'ทั้งสองทาง', AFX: 'ภาพจำลอง', DEN: 'ฟังทุกคน' },
    '5.1': { DGA: 'ภาพวาดขนาดยักษ์', DGD: 'ภาพลักษณ์', IGD: 'เกม', AFX: 'เอฟเฟกต์', DEN: 'การแสดงสด' },
    '5.2': { DGA: 'ตัวละคร', DGD: 'เอกลักษณ์', IGD: 'สร้างโลก', AFX: 'เป็นไปไม่ได้', DEN: 'มารวมกัน' }
  };
  it('every scored scene maps each option to the branch given in the PDF scoring table', () => {
    for (const id of S) {
      const opts = D.scenes[id].options;
      assert.equal(opts.length, 5, `scene ${id} option count`);
      for (const [branch, kw] of Object.entries(SCENE_TABLE[id])) {
        const hits = opts.filter((o) => o.text.includes(kw)).map((o) => o.branch);
        assert.deepEqual(hits, [branch], `scene ${id}: "${kw}" should be the ${branch} option`);
      }
    }
  });

  it('mixed-result names match the table "ถ้าสองสาขาห่างกันไม่เกิน 1 คะแนน" (all 10 pairs, both orders)', () => {
    const table = {
      'DGD+DGA': 'นักออกแบบที่เล่าเรื่องด้วยภาพวาด',
      'DGD+AFX': 'นักออกแบบที่ทำให้ภาพขยับ',
      'DGD+IGD': 'นักออกแบบประสบการณ์',
      'DGD+DEN': 'นักออกแบบที่เล่าเรื่องเก่ง',
      'DGA+AFX': 'นักวาดที่ทำให้ภาพมีชีวิต',
      'DGA+IGD': 'นักวาดโลกของเกม',
      'DGA+DEN': 'ครีเอเตอร์สายวาด',
      'AFX+IGD': 'นักสร้างโลกเสมือนจริง',
      'AFX+DEN': 'นักเล่าเรื่องด้วยภาพยนตร์',
      'IGD+DEN': 'นักสร้างสนามเล่นให้คนมารวมกัน'
    };
    for (const [pair, name] of Object.entries(table)) {
      const [x, y] = pair.split('+');
      assert.equal(E.mixedNameOf(x, y), name, pair);
      assert.equal(E.mixedNameOf(y, x), name, `${y}+${x}`);
    }
  });

  it('chapter-3 district options give the "อาชีพที่ขึ้นก่อน" from the PDF table (pp.9–10), in order', () => {
    const table = {
      DGD: ['Brand Identity Designer', 'UI Designer', 'Packaging Designer', 'Art Director / Key Visual Designer'],
      DGA: ['Character Designer', 'Concept Artist / Background Artist', 'Webtoon / Comic / Storyboard Artist', 'Illustrator / Art Toy / Sticker Creator'],
      AFX: ['3D Animator / Rigging Artist', '3D Modeler / Texture Artist', 'VFX Artist', 'Compositor'],
      IGD: ['Game Designer / Level Designer', 'Game Artist', 'VR / AR Designer', 'Game Producer'],
      DEN: ['Content Creator / Scriptwriter', 'Event / Show Producer', 'Virtual Talent / Streaming Producer', 'Entertainment Marketer / Community Manager']
    };
    for (const b of B) assert.deepEqual(D.districts[b].options.map((o) => o.career), table[b], b);
  });

  it('each branch lists the 10 related careers from "ฉากจบ" (PDF pp.5–6)', () => {
    const table = {
      DGA: ['Illustrator', 'Concept Artist', 'Character Designer', 'Webtoon / Comic Artist', 'Storyboard Artist', 'Background Artist', 'Art Toy Designer', 'Sticker / LINE Creator', "Children's Book Illustrator", 'Visual Development Artist'],
      DGD: ['Graphic Designer', 'Brand Identity Designer', 'Art Director', 'UI Designer', 'Packaging Designer', 'Editorial Designer', 'Social Media Designer', 'Motion Graphic Designer', 'Poster / Key Visual Designer', 'Creative Director'],
      IGD: ['Game Designer', 'Level Designer', 'Game Artist', 'UI/UX Designer for Games', 'VR / AR Designer', 'Game Producer', 'Narrative Designer', 'Technical Artist', 'Playtest Designer', 'Esports Content Producer'],
      AFX: ['3D Animator', '3D Modeler', 'VFX Artist', 'Compositor', 'Rigging Artist', 'Lighting Artist', 'Texture Artist', 'Motion Capture Artist', 'Layout / Previs Artist', 'Visual Effects Supervisor'],
      DEN: ['Content Creator', 'Event / Show Producer', 'Streaming Producer', 'VTuber / Virtual Talent Producer', 'Entertainment Marketer', 'Social Media Manager', 'Video Producer', 'Community Manager', 'Scriptwriter', 'Brand Experience Designer']
    };
    for (const b of B) assert.deepEqual(D.branches[b].careers, table[b], b);
  });

  it('ending texts shown on the result page are the brief\'s words, complete (PDF "ฉากจบ" / "ถ้าเธอเป็นสองแบบพอ ๆ กัน" / "ปุ่มสุดท้าย")', () => {
    assert.equal(D.ending.title, 'ฉากจบ: เธอคือนักเดินทางแบบไหน');
    assert.equal(D.ending.intro, 'ตอนจบของเรื่องมี 5 แบบ ขึ้นอยู่กับทางที่เธอเลือกมาตลอดเส้นทาง แต่ละแบบจะบอกอาชีพที่ใกล้ตัวเธอ และสาขาที่เรียนเรื่องนั้นโดยตรงที่ School of Digital Media (SDM)');
    assert.equal(D.ending.careersLabel, 'อาชีพที่เกี่ยวข้อง');
    // บรีฟเขียน "เรียนได้ที่" — ทีมขอ (2026-11-18) ให้บอกครั้งเดียวต่อหน้าเป็น "สามารถเรียนได้ที่ … สาขา … และ …"
    assert.equal(D.ending.studyLabel, 'สามารถเรียนได้ที่');
    assert.equal(D.ending.mixedTitle, 'ถ้าเธอเป็นสองแบบพอ ๆ กัน');
    assert.equal(D.ending.mixedText, 'บางคนเดินมาตลอดทางโดยเลือกสลับไปมาระหว่างสองแบบ นั่นไม่ใช่เรื่องแปลก ตอนจบจะเล่าถึงทั้งสองแบบ และโชว์อาชีพจากทั้งสองสาขาให้เลือกดู');
    assert.equal(D.ending.finalText, 'ไม่ว่าเธอจะเป็นนักเดินทางแบบไหน เมืองนี้ยังมีที่ว่างรออยู่');
    assert.equal(D.ending.ctaLabel, 'สมัครสมาชิก');
    assert.equal(D.ending.ctaText, 'เพื่อรับข่าวกิจกรรมของ SDM และข้อมูลทุนการศึกษาก่อนใคร');
  });

  it('each district option only covers careers its own career text contains word for word (whole, or one " / " part)', () => {
    for (const b of B) {
      D.districts[b].options.forEach((o, i) => {
        for (const c of o.covers) {
          assert.ok(o.career === c || o.career.split(' / ').includes(c), `${b}#${i} "${o.career}" must not hide "${c}"`);
        }
      });
    }
  });

  it('each district option covers ≥ 1 known career of its branch, and no career is covered by two options', () => {
    for (const b of B) {
      const seen = new Map();
      for (const [i, o] of D.districts[b].options.entries()) {
        assert.ok(o.covers.length >= 1, `${b}#${i} covers something`);
        for (const c of o.covers) {
          assert.ok(D.branches[b].careers.includes(c), `${b}#${i} covers known career ${c}`);
          assert.ok(!seen.has(c), `${b}: "${c}" covered by #${seen.get(c)} and #${i}`);
          seen.set(c, i);
        }
      }
    }
  });
});

/* ============================================================ rule 1 */

describe('rule 1 — 11 scored scenes, 1 point each, district answers never score', () => {
  it('a complete play gives exactly 11 points, one per scene, to the tagged branch', () => {
    const a = play('DGA DGD IGD AFX DEN DGA DGD IGD AFX DEN DGA');
    assert.deepEqual(E.scoreOf(a), { DGA: 3, DGD: 2, IGD: 2, AFX: 2, DEN: 2 });
    const r = E.computeResult(a);
    assert.equal(Object.values(r.scores).reduce((x, y) => x + y, 0), 11);
    assert.equal(r.total, 11);
    assert.equal(r.answered, 11);
  });

  it('the gate scene counts (it is one of the 11)', () => {
    const without = E.scoreOf(play('DGA DGA DGA DGA DGA DGA - DGA DGA DGA DGA'));
    const withGate = E.scoreOf(play('DGA DGA DGA DGA DGA DGA IGD DGA DGA DGA DGA'));
    assert.equal(without.IGD, 0);
    assert.equal(withGate.IGD, 1);
  });

  it('district answers (any value) never change any score', () => {
    const base = play('DEN DEN AFX IGD DGD DGA DEN AFX IGD DGD DGA');
    const before = E.scoreOf(base);
    for (const b of B) {
      for (const v of [0, 1, 2, 3, 99, 'DGA', b]) {
        const a = { ...base, ['district:' + b]: v };
        assert.deepEqual(E.scoreOf(a), before, `district:${b}=${v}`);
        assert.deepEqual(E.computeResult(a).scores, before);
      }
    }
  });

  it('unknown / malformed answers score nothing and do not count as answered', () => {
    const a = { '1.1': 'XYZ', '1.2': 'dga', '1.3': '', '2.1': null, '2.2': 0, '2.3': 'DGA', foo: 'DGA', 'district:DGA': 'DGA' };
    assert.deepEqual(E.scoreOf(a), { DGA: 1, DGD: 0, IGD: 0, AFX: 0, DEN: 0 });
    assert.equal(E.progress(a), 1);
    assert.equal(E.computeResult(a).answered, 1);
  });

  it('scoreOf accepts an explicit scene subset and handles missing answers', () => {
    const a = play('DGA DGD DGD - - - AFX AFX AFX AFX AFX');
    assert.deepEqual(E.scoreOf(a, BASIS), { DGA: 1, DGD: 2, IGD: 0, AFX: 0, DEN: 0 });
    assert.deepEqual(E.scoreOf(a, []), { DGA: 0, DGD: 0, IGD: 0, AFX: 0, DEN: 0 });
    assert.deepEqual(E.scoreOf(null), { DGA: 0, DGD: 0, IGD: 0, AFX: 0, DEN: 0 });
    assert.deepEqual(E.scoreOf(undefined), { DGA: 0, DGD: 0, IGD: 0, AFX: 0, DEN: 0 });
  });
});

/* ============================================================ rule 2 */

describe('rule 2 — the highest-scoring branch is the result', () => {
  it('a clear leader (gap ≥ 2) is the single result with the branch result name', () => {
    for (const x of B) {
      const others = B.filter((b) => b !== x);
      // x gets 5, the others 2/2/1/1 → gap 3
      const a = play([x, others[0], x, others[1], x, others[2], others[3], x, others[0], others[1], x]);
      const r = E.computeResult(a);
      assert.equal(r.primary, x);
      assert.equal(r.mixed, false);
      assert.equal(r.secondary, null);
      assert.deepEqual(r.branches, [x]);
      assert.equal(r.name, D.branches[x].resultName);
      assert.deepEqual(Object.keys(r.careers), [x]);
    }
  });

  it('all 11 answers on one branch → that branch, gap 11', () => {
    const r = E.computeResult(play(Array(11).fill('AFX')));
    assert.equal(r.primary, 'AFX');
    assert.equal(r.gap, 11);
    assert.equal(r.mixed, false);
    // ranks of the zero-score branches fall back to canonical order
    assert.deepEqual(r.ranked, ['AFX', 'DGA', 'DGD', 'IGD', 'DEN']);
  });
});

/* ============================================================ rule 3 */

describe('rule 3 — gap 0 or 1 → mixed result of those two; gap ≥ 2 → single', () => {
  it('gap 1 → mixed with the right pair and the mixed name, for all 20 ordered pairs', () => {
    for (const x of B) {
      for (const y of B) {
        if (x === y) continue;
        const [p, q, s] = B.filter((b) => b !== x && b !== y);
        // x 4, y 3, p 2, q 1, s 1 — 5.2 = x so nothing is tied at the top
        const a = play([y, p, q, y, s, p, y, x, x, x, x]);
        const r = E.computeResult(a);
        assert.equal(r.scores[x], 4);
        assert.equal(r.scores[y], 3);
        assert.equal(r.primary, x, `${x}>${y}`);
        assert.equal(r.secondary, y);
        assert.equal(r.mixed, true);
        assert.equal(r.gap, 1);
        assert.deepEqual(r.branches, [x, y]);
        assert.deepEqual(Object.keys(r.careers).sort(), [x, y].sort());
        assert.equal(r.name, E.mixedNameOf(x, y));
        assert.ok(r.name && r.name !== D.branches[x].resultName);
      }
    }
  });

  it('the mixed name is found whichever way the pair key is written in data.js', () => {
    // 'DGD+DGA' is stored with DGD first: test DGA leading and DGD leading
    const dgaLeads = E.computeResult(play('DGD IGD DGD AFX DEN IGD DGD DGA DGA DGA DGA'));
    const dgdLeads = E.computeResult(play('DGA IGD DGA AFX DEN IGD DGA DGD DGD DGD DGD'));
    assert.deepEqual([dgaLeads.primary, dgaLeads.secondary], ['DGA', 'DGD']);
    assert.deepEqual([dgdLeads.primary, dgdLeads.secondary], ['DGD', 'DGA']);
    assert.equal(dgaLeads.name, 'นักออกแบบที่เล่าเรื่องด้วยภาพวาด');
    assert.equal(dgdLeads.name, 'นักออกแบบที่เล่าเรื่องด้วยภาพวาด');
  });

  it('gap 0 (exact tie) is also mixed', () => {
    const r = E.computeResult(play('DGA DGA DGA DGA IGD AFX DEN DGD DGD DGD DGD'));
    assert.equal(r.scores.DGA, 4);
    assert.equal(r.scores.DGD, 4);
    assert.equal(r.gap, 0);
    assert.equal(r.mixed, true);
  });

  it('gap exactly 2 → single result (boundary)', () => {
    const r = E.computeResult(play('IGD IGD IGD DEN DEN DEN DGA AFX IGD IGD DGD'));
    assert.deepEqual([r.scores.IGD, r.scores.DEN], [5, 3]);
    assert.equal(r.gap, 2);
    assert.equal(r.mixed, false);
    assert.equal(r.secondary, null);
    assert.equal(r.name, D.branches.IGD.resultName);
  });

  it('mixed is decided by the top two only — a close third place is not shown', () => {
    // 4 / 3 / 3 / 1 / 0 → mixed of leader + one runner-up (picked by the tie-break), third ignored
    const r = E.computeResult(play('AFX AFX AFX DGA DEN IGD IGD DEN DEN DEN IGD'));
    assert.deepEqual(r.scores, { DGA: 1, DGD: 0, IGD: 3, AFX: 3, DEN: 4 });
    assert.equal(r.primary, 'DEN');
    assert.equal(r.secondary, 'IGD'); // IGD answered 5.2, so it wins the tie with AFX for 2nd place
    assert.equal(r.branches.length, 2);
  });

  it('mixedNameOf returns null for the same branch or an unknown code', () => {
    assert.equal(E.mixedNameOf('DGA', 'DGA'), null);
    assert.equal(E.mixedNameOf('DGA', 'XYZ'), null);
  });
});

/* ============================================================ rule 4 */

describe('rule 4 — exact tie → the 5.2 answer decides who leads', () => {
  it('2-way tie: whichever tied branch answered 5.2 is primary (both directions)', () => {
    // DGA 4, IGD 4, others 1 each
    const igd = E.computeResult(play('DGA IGD DGA IGD DGA IGD DGD AFX DEN DGA IGD'));
    assert.deepEqual([igd.scores.DGA, igd.scores.IGD], [4, 4]);
    assert.deepEqual([igd.primary, igd.secondary, igd.gap], ['IGD', 'DGA', 0]);
    const dga = E.computeResult(play('DGA IGD DGA IGD DGA IGD DGD AFX DEN IGD DGA'));
    assert.deepEqual([dga.primary, dga.secondary, dga.gap], ['DGA', 'IGD', 0]);
    assert.equal(igd.name, dga.name); // same pair → same mixed name
  });

  it('5.2 beats "picked more often recently": the 5.2 branch leads even if the other was picked in 4.1–5.1', () => {
    // AFX 4 (incl. 5.2), DEN 4 (gate, 4.1, 4.2, 5.1)
    const r = E.computeResult(play('AFX AFX AFX DGA DGD IGD DEN DEN DEN DEN AFX'));
    assert.deepEqual([r.scores.AFX, r.scores.DEN], [4, 4]);
    assert.equal(r.primary, 'AFX');
    assert.equal(r.secondary, 'DEN');
  });

  it('3-way tie at the top: 5.2 branch leads, the most recently picked other tied branch is second, the third is dropped', () => {
    // DGA 3, DGD 3, IGD 3, AFX 1, DEN 1 — 5.2 = DGD; among DGA/IGD, IGD was picked later (5.1)
    const r = E.computeResult(play('DGA DGD IGD DGA AFX DEN DGA DGD IGD IGD DGD'));
    assert.deepEqual([r.scores.DGA, r.scores.DGD, r.scores.IGD], [3, 3, 3]);
    assert.equal(r.primary, 'DGD');
    assert.equal(r.secondary, 'IGD');
    assert.equal(r.mixed, true);
    assert.equal(r.gap, 0);
    assert.deepEqual(r.ranked.slice(0, 3), ['DGD', 'IGD', 'DGA']);
    assert.deepEqual(r.branches, ['DGD', 'IGD']);
    assert.equal(r.name, E.mixedNameOf('DGD', 'IGD'));
  });

  it('5.2 branch not among the tied → the more recently picked tied branch leads', () => {
    // AFX answered 5.2 but is not tied at the top → fall back to "picked most recently"
    // DGA 1.1,1.3,2.2,4.1 = 4 ; DEN 1.2,2.1,2.3,4.2 = 4 ; AFX gate,5.1,5.2 = 3
    const a = play('DGA DEN DGA DEN DGA DEN AFX DGA DEN AFX AFX');
    const r = E.computeResult(a);
    assert.deepEqual([r.scores.DGA, r.scores.DEN, r.scores.AFX], [4, 4, 3]);
    assert.equal(r.primary, 'DEN');
    assert.equal(r.secondary, 'DGA');
    // swap who was picked last (4.1 ↔ 4.2): counts stay 4/4, DGA is now the more recent
    const b = { ...a, '4.1': 'DEN', '4.2': 'DGA' };
    const rb = E.computeResult(b);
    assert.deepEqual([rb.scores.DGA, rb.scores.DEN], [4, 4]);
    assert.equal(rb.primary, 'DGA');
    assert.equal(rb.secondary, 'DEN');
  });

  it('nothing to tell apart → canonical order DGA, DGD, IGD, AFX, DEN', () => {
    assert.deepEqual(E.rank({ DGA: 0, DGD: 0, IGD: 0, AFX: 0, DEN: 0 }, {}, S, '5.2'), B);
    assert.deepEqual(E.rank({ DGA: 1, DGD: 2, IGD: 2, AFX: 2, DEN: 1 }, {}, S, null), ['DGD', 'IGD', 'AFX', 'DGA', 'DEN']);
    const empty = E.computeResult({});
    assert.deepEqual([empty.primary, empty.secondary, empty.mixed], ['DGA', 'DGD', true]);
  });

  it('rank(): tieScene answer first among equals, then recency, then canonical; sceneIds defaults to the 11 scenes', () => {
    const scores = { DGA: 2, DGD: 2, IGD: 2, AFX: 0, DEN: 0 };
    const answers = { '1.1': 'IGD', '1.2': 'DGA', '5.2': 'DGD' };
    assert.deepEqual(E.rank(scores, answers, S, '5.2'), ['DGD', 'DGA', 'IGD', 'AFX', 'DEN']);
    assert.deepEqual(E.rank(scores, answers, ['1.1', '1.2'], null), ['DGA', 'IGD', 'DGD', 'AFX', 'DEN']);
    assert.deepEqual(E.rank(scores, answers), ['DGD', 'DGA', 'IGD', 'AFX', 'DEN']); // recency over all 11
    assert.deepEqual(E.rank(scores, null, S, '5.2'), ['DGA', 'DGD', 'IGD', 'AFX', 'DEN']);
  });
});

/* ============================================================ rule 5 */

describe('rule 5 — chapter-3 districts from scores after 2.3', () => {
  it('only scenes 1.1–2.3 matter (gate, 4.x, 5.x and district answers do not)', () => {
    const early = 'DEN DEN DEN DGA IGD AFX';
    const a = play(early + ' DGA DGA DGA DGA DGA');
    const b = play(early + ' AFX IGD DGD DGA AFX', { 'district:DEN': 2, 'district:DGA': 1 });
    assert.deepEqual(E.districtsFor(a), ['DEN']);
    assert.deepEqual(E.districtsFor(b), ['DEN']);
    assert.deepEqual(E.districtsFor(play(early)), ['DEN']);
  });

  it('gap ≥ 2 after 2.3 → one district', () => {
    assert.deepEqual(E.districtsFor(play('IGD IGD IGD DGA DGD AFX')), ['IGD']); // 3 vs 1
    assert.deepEqual(E.districtsFor(play('AFX AFX AFX AFX DGA DEN')), ['AFX']); // 4 vs 1
    assert.deepEqual(E.districtsFor(play('DGD DGD DGD DGD DGD DGD')), ['DGD']); // 6 vs 0
  });

  it('gap ≤ 1 after 2.3 → two districts, leader first', () => {
    assert.deepEqual(E.districtsFor(play('AFX IGD AFX IGD AFX DGA')), ['AFX', 'IGD']); // 3 vs 2
    assert.deepEqual(E.districtsFor(play('DEN DGD DEN DGD DEN DGD')), ['DGD', 'DEN']); // 3 vs 3, DGD picked later
    assert.deepEqual(E.districtsFor(play('DGD DEN DGD DEN DGD DEN')), ['DEN', 'DGD']); // 3 vs 3, DEN picked later
    assert.deepEqual(E.districtsFor(play('IGD IGD DGA DGD AFX DEN')), ['IGD', 'DEN']); // 2 vs 1,1,1,1 → most recent 1-pointer
  });

  it('ties are broken by recency (not by the 5.2 answer, which comes later)', () => {
    const a = play('DGA DEN DGA DEN IGD AFX - - - - DGA');
    assert.deepEqual(E.districtsFor(a), ['DEN', 'DGA']);
    assert.deepEqual(E.districtsFor({ ...a, '5.2': 'DEN' }), ['DEN', 'DGA']);
  });

  it('no answers yet → the two first branches in canonical order (flow is recomputed as answers arrive)', () => {
    assert.deepEqual(E.districtsFor({}), ['DGA', 'DGD']);
    assert.deepEqual(E.districtsFor(null), ['DGA', 'DGD']);
  });
});

/* ============================================================ rule 6 */

describe('rule 6 — careers: district pick first, then the rest of the branch', () => {
  it('featured career only when that district was visited AND answered; covered careers removed', () => {
    // early: DGA 3, DEN 1, IGD 1, AFX 1 → only district DGA; late: DGA wins overall
    const a = play('DGA DGA DGA DEN IGD AFX DGA DGD DGA DGA DGA', { 'district:DGA': 1 });
    const r = E.computeResult(a);
    assert.deepEqual(r.districts, ['DGA']);
    assert.equal(r.primary, 'DGA');
    const c = r.careers.DGA;
    assert.deepEqual(c.featured, { text: D.districts.DGA.options[1].text, career: 'Concept Artist / Background Artist', index: 1 });
    assert.ok(!c.others.includes('Concept Artist'));
    assert.ok(!c.others.includes('Background Artist'));
    assert.equal(c.others.length, 8);
    assert.deepEqual(c.others, D.branches.DGA.careers.filter((x) => x !== 'Concept Artist' && x !== 'Background Artist'));

    const unanswered = E.computeResult(play('DGA DGA DGA DEN IGD AFX DGA DGD DGA DGA DGA'));
    assert.equal(unanswered.careers.DGA.featured, null);
    assert.deepEqual(unanswered.careers.DGA.others, D.branches.DGA.careers);
  });

  it('every district option removes exactly its covers from the remaining list', () => {
    for (const b of B) {
      D.districts[b].options.forEach((o, i) => {
        const c = E.careersFor(b, { ['district:' + b]: i }, [b]);
        assert.equal(c.featured.career, o.career);
        assert.equal(c.featured.index, i);
        assert.equal(c.others.length, D.branches[b].careers.length - o.covers.length, `${b}#${i}`);
        for (const cov of o.covers) assert.ok(!c.others.includes(cov));
      });
    }
  });

  it('all 10 brief careers stay on the page for every district pick: as a chip, or word for word inside the featured career', () => {
    for (const b of B) {
      D.districts[b].options.forEach((o, i) => {
        const c = E.careersFor(b, { ['district:' + b]: i }, [b]);
        const parts = c.featured.career.split(' / ');
        for (const name of D.branches[b].careers) {
          const shown = c.others.includes(name) || c.featured.career === name || parts.includes(name);
          assert.ok(shown, `${b}#${i}: brief career "${name}" disappears behind "${c.featured.career}"`);
        }
        // no word of the brief career names may vanish (round-2 audit: LINE, Poster, VTuber, Designer did)
        const visible = [c.featured.career, ...c.others].join(' | ');
        for (const word of D.branches[b].careers.join(' ').split(/[\s/]+/).filter(Boolean)) {
          assert.ok(visible.includes(word), `${b}#${i}: word "${word}" from the brief careers is not shown`);
        }
      });
    }
    // examples
    assert.ok(E.careersFor('DGA', { 'district:DGA': 3 }, ['DGA']).others.includes('Sticker / LINE Creator'));
    assert.ok(E.careersFor('DGA', { 'district:DGA': 3 }, ['DGA']).others.includes('Art Toy Designer'));
    assert.ok(!E.careersFor('DGA', { 'district:DGA': 3 }, ['DGA']).others.includes('Illustrator'));
    assert.ok(E.careersFor('DGD', { 'district:DGD': 3 }, ['DGD']).others.includes('Poster / Key Visual Designer'));
    assert.ok(E.careersFor('DEN', { 'district:DEN': 2 }, ['DEN']).others.includes('VTuber / Virtual Talent Producer'));
    assert.ok(!E.careersFor('DEN', { 'district:DEN': 2 }, ['DEN']).others.includes('Streaming Producer'));
  });

  it('result branch whose district was NOT visited → no featured career, full list, even with a stale answer', () => {
    // early: DEN 4 → only district DEN; late: DGA ×5 → DGA 6 vs DEN 4 → single DGA
    const a = play('DEN DEN DEN DEN DGA IGD DGA DGA DGA DGA DGA', { 'district:DEN': 3, 'district:DGA': 2 });
    const r = E.computeResult(a);
    assert.deepEqual(r.districts, ['DEN']);
    assert.equal(r.primary, 'DGA');
    assert.equal(r.mixed, false);
    assert.equal(r.careers.DGA.featured, null, 'stale district:DGA answer must be ignored');
    assert.deepEqual(r.careers.DGA.others, D.branches.DGA.careers);
    // the visited, non-result district shows up as "explored"
    assert.deepEqual(r.explored, [{ branch: 'DEN', career: 'Entertainment Marketer / Community Manager', text: D.districts.DEN.options[3].text }]);
  });

  it('mixed result with both districts visited → both branches get their featured career', () => {
    const a = play('IGD AFX IGD AFX IGD AFX IGD AFX DGA DGD IGD', { 'district:IGD': 2, 'district:AFX': 0 });
    const r = E.computeResult(a);
    assert.deepEqual(r.districts, ['AFX', 'IGD']);
    assert.deepEqual(r.branches, ['IGD', 'AFX']);
    assert.equal(r.careers.IGD.featured.career, 'VR / AR Designer');
    assert.equal(r.careers.AFX.featured.career, '3D Animator / Rigging Artist');
    assert.deepEqual(r.explored, []);
  });

  it('explored lists visited districts outside the result that were answered (not unanswered ones)', () => {
    // early: AFX 2, DEN 2 → districts [DEN, AFX]; late: IGD dominates → single IGD
    const base = play('AFX DEN AFX DEN DGA DGD IGD IGD IGD IGD IGD');
    const r1 = E.computeResult({ ...base, 'district:DEN': 1, 'district:AFX': 2 });
    assert.deepEqual(r1.districts, ['DEN', 'AFX']);
    assert.deepEqual(r1.branches, ['IGD']);
    assert.deepEqual(r1.explored.map((x) => [x.branch, x.career]), [['DEN', 'Event / Show Producer'], ['AFX', 'VFX Artist']]);
    const r2 = E.computeResult({ ...base, 'district:DEN': 1 });
    assert.deepEqual(r2.explored.map((x) => x.branch), ['DEN']);
  });

  it('stale district answers are ignored after earlier answers change the route', () => {
    // first route: early DGA-heavy → visit DGA, answer it
    const first = play('DGA DGA DGA DGD IGD AFX');
    assert.deepEqual(E.districtsFor(first), ['DGA']);
    first['district:DGA'] = 0;
    // player goes back and changes 1.1–1.3 → now DEN leads, DGA no longer visited
    const changed = { ...first, '1.1': 'DEN', '1.2': 'DEN', '1.3': 'DEN' };
    Object.assign(changed, play('- - - - - - DEN DEN DEN DGA DGA'));
    changed['district:DEN'] = 1;
    assert.deepEqual(E.districtsFor(changed), ['DEN']);
    assert.ok(!E.flow(changed).includes('district:DGA'));
    const r = E.computeResult(changed);
    assert.equal(r.primary, 'DEN');
    assert.ok(r.explored.every((x) => x.branch !== 'DGA'));
    assert.ok(Object.values(r.careers).every((c) => !c.featured || c.featured.career !== 'Character Designer'));
    const row = E.buildSubmission({ answers: changed });
    assert.equal(row.district1, 'DEN');
    assert.equal(row.district1_career, 'Event / Show Producer');
    assert.equal(row.district2, '');
    assert.equal(row.district2_career, '');
  });

  it('careersFor ignores out-of-range / non-numeric district answers', () => {
    for (const v of [-1, 4, 1.5, '1', null, undefined, NaN]) {
      const c = E.careersFor('IGD', { 'district:IGD': v }, ['IGD']);
      assert.equal(c.featured, null, String(v));
      assert.deepEqual(c.others, D.branches.IGD.careers);
    }
  });

  it('careersFor without the visited argument uses the current route (districtsFor)', () => {
    const a = play('IGD IGD IGD DGA DGD AFX', { 'district:IGD': 3, 'district:DGA': 0 });
    assert.equal(E.careersFor('IGD', a).featured.career, 'Game Producer');
    assert.equal(E.careersFor('DGA', a).featured, null); // DGA not visited on this route
  });
});

/* ============================================================ rule 7 */

describe('rule 7 — option order shuffled per play (shuffledOrder)', () => {
  const isPerm = (arr, n) => arr.length === n && [...arr].sort((x, y) => x - y).every((v, i) => v === i);

  it('always returns a permutation of 0..n-1', () => {
    for (let n = 0; n <= 9; n++) {
      for (let s = 0; s < 200; s++) assert.ok(isPerm(E.shuffledOrder(n, 'seed' + s, '1.1'), n), `n=${n} s=${s}`);
    }
  });

  it('is deterministic for the same seed + key (back/refresh keeps the same order)', () => {
    for (const key of [...S, 'district:DGA', 'district:DEN']) {
      assert.deepEqual(E.shuffledOrder(5, 'k3x9-play', key), E.shuffledOrder(5, 'k3x9-play', key));
      assert.deepEqual(E.shuffledOrder(4, 123456789, key), E.shuffledOrder(4, 123456789, key));
    }
  });

  it('differs across seeds (new play → new order) and across scenes within one play', () => {
    const perms = new Set();
    for (let s = 0; s < 1000; s++) perms.add(E.shuffledOrder(5, 'play-' + s, '2.2').join(''));
    assert.ok(perms.size >= 110, `only ${perms.size}/120 orders seen`);
    let identicalAcrossScenes = 0;
    for (let s = 0; s < 300; s++) {
      const orders = new Set(S.map((id) => E.shuffledOrder(5, 'play-' + s, id).join('')));
      if (orders.size === 1) identicalAcrossScenes++;
      assert.ok(orders.size >= 4, `seed ${s}: scenes share too few orders (${orders.size})`);
    }
    assert.equal(identicalAcrossScenes, 0);
  });

  it('is close to uniform (every option lands in every slot ~1/5 of the time; all 120 orders appear)', () => {
    const N = 60000;
    const slot = Array.from({ length: 5 }, () => Array(5).fill(0));
    const perm = new Map();
    for (let s = 0; s < N; s++) {
      const o = E.shuffledOrder(5, s, '5.1');
      o.forEach((opt, pos) => { slot[pos][opt]++; });
      const k = o.join('');
      perm.set(k, (perm.get(k) || 0) + 1);
    }
    for (const row of slot) for (const c of row) assert.ok(Math.abs(c - N / 5) < N / 50, `slot count ${c}`);
    assert.equal(perm.size, 120);
    for (const c of perm.values()) assert.ok(c > 330 && c < 670, `perm count ${c}`);
  });

  it('respects rules.shuffleOptions = false (identity order)', () => {
    withData(() => { D.rules.shuffleOptions = false; return () => { D.rules.shuffleOptions = true; }; }, () => {
      assert.deepEqual(E.shuffledOrder(5, 'any', '1.1'), [0, 1, 2, 3, 4]);
    });
    assert.notDeepEqual(
      Array.from({ length: 20 }, (_, s) => E.shuffledOrder(5, s, '1.1').join('')).filter((k) => k !== '01234'),
      []
    );
  });
});

/* ============================================================ flow / stepKind / progress */

describe('flow(), stepKind(), progress()', () => {
  // default rules.passportPosition = 'beforeStage' (slide 11): chapter:5 › passport › 5.1 › 5.2 › result
  it('flow with ONE district has the documented shape (passport before the stage, the default)', () => {
    const a = play('IGD IGD IGD DGA DGD AFX');
    assert.deepEqual(E.flow(a), [
      'intro', 'chapter:1', '1.1', '1.2', '1.3', 'chapter:2', '2.1', '2.2', '2.3',
      'chapter:3', 'district:IGD', 'gate', 'chapter:4', '4.1', '4.2', 'chapter:5', 'passport', '5.1', '5.2', 'result'
    ]);
  });

  it('flow with TWO districts inserts both, leader first, before the gate', () => {
    const a = play('AFX DEN AFX DEN AFX DEN');
    assert.deepEqual(E.flow(a), [
      'intro', 'chapter:1', '1.1', '1.2', '1.3', 'chapter:2', '2.1', '2.2', '2.3',
      'chapter:3', 'district:DEN', 'district:AFX', 'gate', 'chapter:4', '4.1', '4.2', 'chapter:5', 'passport', '5.1', '5.2', 'result'
    ]);
  });

  it('flow never includes a cover step, and its scenes are the 11 scored scenes in order', () => {
    const f = E.flow({});
    assert.equal(f[0], 'intro');
    assert.ok(!f.includes('cover'));
    assert.deepEqual(f.filter((s) => E.stepKind(s) === 'scene'), S);
    assert.equal(f[f.length - 1], 'result');
    assert.equal(f.filter((s) => s === 'passport').length, 1);
    assert.equal(f.filter((s) => s === 'result').length, 1);
  });

  it('stepKind classifies every step', () => {
    assert.equal(E.stepKind('intro'), 'intro');
    assert.equal(E.stepKind('passport'), 'passport');
    assert.equal(E.stepKind('result'), 'result');
    assert.equal(E.stepKind('chapter:3'), 'chapter');
    assert.equal(E.stepKind('district:AFX'), 'district');
    assert.equal(E.stepKind('gate'), 'scene');
    assert.equal(E.stepKind('4.2'), 'scene');
  });

  it('progress counts answered scored scenes only (0–11)', () => {
    assert.equal(E.progress({}), 0);
    assert.equal(E.progress(null), 0);
    assert.equal(E.progress(undefined), 0);
    assert.equal(E.progress(play('DGA DGD IGD')), 3);
    assert.equal(E.progress(play('DGA DGD IGD', { 'district:DGA': 0, 'district:DGD': 1 })), 3);
    assert.equal(E.progress(play('DGA - IGD - - - DEN')), 3);
    assert.equal(E.progress(play(Array(11).fill('DEN'))), 11);
  });
});

/* ============================================================ computeResult shape */

describe('computeResult() shape', () => {
  it('returns the documented keys', () => {
    const r = E.computeResult(answerDistricts(play('DGA DGD IGD AFX DEN DGA DGD IGD AFX DEN DGA')));
    assert.deepEqual(Object.keys(r).sort(), [
      'answered', 'branches', 'careers', 'districts', 'explored', 'gap', 'mixed', 'name',
      'primary', 'ranked', 'scores', 'secondary', 'total'
    ]);
    assert.deepEqual(Object.keys(r.careers[r.primary]).sort(), ['featured', 'others']);
  });

  it('does not throw on empty, null or partial answers', () => {
    for (const a of [{}, null, undefined, play('DGA'), play('- - - - - - - - - - DEN')]) {
      const r = E.computeResult(a);
      assert.ok(B.includes(r.primary));
      assert.ok(typeof r.name === 'string' && r.name.length > 0);
    }
  });
});

/* ============================================================ buildSubmission */

describe('buildSubmission() — one sheet row with fixed columns', () => {
  const one = answerDistricts(play('IGD IGD IGD DGA DGD AFX IGD IGD DEN DEN IGD'), () => 1);
  const two = answerDistricts(play('AFX DEN AFX DEN AFX DEN AFX DEN DGA DGD AFX'), () => 3);

  it('has an identical key set (same order) with 1 district, 2 districts, or nothing at all', () => {
    assert.deepEqual(E.districtsFor(one).length, 1);
    assert.deepEqual(E.districtsFor(two).length, 2);
    for (const answers of [one, two, {}]) {
      assert.deepEqual(Object.keys(E.buildSubmission({ answers })), EXPECTED_SUBMISSION_KEYS);
    }
    assert.deepEqual(Object.keys(E.buildSubmission({})), EXPECTED_SUBMISSION_KEYS);
    // a result object with no districts (defensive) still yields the same columns
    const r = { ...E.computeResult(one), districts: [] };
    assert.deepEqual(Object.keys(E.buildSubmission({ answers: one, result: r })), EXPECTED_SUBMISSION_KEYS);
  });

  it('fills answers, district columns, scores and result fields', () => {
    const row1 = E.buildSubmission({ answers: one, sessionId: 'abc', submittedAt: '2026-11-10T12:00:00Z', durationSec: 0 });
    assert.equal(row1.session_id, 'abc');
    assert.equal(row1.submitted_at, '2026-11-10T12:00:00Z');
    assert.equal(row1.duration_sec, 0);
    assert.equal(row1.ans_1_1, 'IGD');
    assert.equal(row1.ans_gate, 'IGD');
    assert.equal(row1.district1, 'IGD');
    assert.equal(row1.district1_career, 'Game Artist');
    assert.equal(row1.district2, '');
    assert.equal(row1.district2_career, '');
    assert.equal(row1.result_primary, 'IGD');
    assert.equal(row1.result_mixed, 'no');
    assert.equal(row1.result_secondary, '');
    assert.equal(row1.result_name, D.branches.IGD.resultName);
    assert.equal(B.reduce((n, b) => n + row1['score_' + b], 0), 11);

    const row2 = E.buildSubmission({ answers: two });
    assert.equal(row2.duration_sec, '');
    assert.deepEqual([row2.district1, row2.district2], ['DEN', 'AFX']);
    assert.deepEqual([row2.district1_career, row2.district2_career], ['Entertainment Marketer / Community Manager', 'Compositor']);
    assert.equal(row2.result_primary, 'AFX');
    assert.equal(row2.result_secondary, 'DEN');
    assert.equal(row2.result_mixed, 'yes');
    assert.equal(row2.result_name, E.mixedNameOf('AFX', 'DEN'));
    assert.equal(E.buildSubmission({ answers: {} }).ans_5_2, '');
  });

  it('passport: arrays are joined, "_other" text appended only while "อื่น ๆ" is chosen', () => {
    const row = E.buildSubmission({
      answers: one,
      passport: {
        nickname: '  มิว  ',
        grade: 'อื่น ๆ', grade_other: ' กศน. ',
        track: 'วิทย์-คณิต', track_other: 'stale text from an earlier pick',
        source: '', source_other: 'ป้ายหน้าโรงเรียน',
        province: 'เชียงใหม่',
        factors: ['ค่าเทอม', 'ทุนการศึกษา'],
        stage: 'ตั้งใจสมัครแล้ว',
        experience: ['วาดรูป', 'ทำเกม'],
        channel: ['LINE', 'อีเมล'],
        channel_other: 'ignored: this field has no "other" option'
      }
    });
    assert.equal(row.p_nickname, 'มิว');
    assert.equal(row.p_grade, 'อื่น ๆ (กศน.)');
    assert.equal(row.p_track, 'วิทย์-คณิต');
    assert.equal(row.p_source, 'ป้ายหน้าโรงเรียน');
    assert.equal(row.p_province, 'เชียงใหม่');
    assert.equal(row.p_factors, 'ค่าเทอม, ทุนการศึกษา');
    assert.equal(row.p_stage, 'ตั้งใจสมัครแล้ว');
    assert.equal(row.p_experience, 'วาดรูป, ทำเกม');
    assert.equal(row.p_channel, 'LINE, อีเมล');
  });

  it('passport: skipped fields and empty arrays become empty strings; "อื่น ๆ" with no text stays as is', () => {
    const row = E.buildSubmission({ answers: {}, passport: { grade: 'อื่น ๆ', grade_other: '   ', factors: [], channel: null } });
    assert.equal(row.p_grade, 'อื่น ๆ');
    assert.equal(row.p_factors, '');
    assert.equal(row.p_channel, '');
    assert.equal(row.p_nickname, '');
    assert.equal(row.p_province, '');
  });

  it('uses the result object it is given (does not recompute)', () => {
    const r = E.computeResult(two);
    const fake = { ...r, name: 'ชื่อทดสอบ' };
    assert.equal(E.buildSubmission({ answers: two, result: fake }).result_name, 'ชื่อทดสอบ');
  });

  it('player-facing texts (options, result names, mixed names, careers) never contain a raw branch code', () => {
    // names, career labels and story text are what the UI shows; none may contain a raw code
    const codeRe = /\b(DGA|DGD|IGD|AFX|DEN)\b/;
    for (const b of B) assert.ok(!codeRe.test(D.branches[b].resultName));
    for (const x of B) for (const y of B) if (x !== y) assert.ok(!codeRe.test(E.mixedNameOf(x, y)));
    for (const id of S) for (const o of D.scenes[id].options) assert.ok(!codeRe.test(o.text), `${id}: ${o.text}`);
    for (const b of B) for (const o of D.districts[b].options) assert.ok(!codeRe.test(o.text + o.career));
  });
});

/* ============================================================ round 2 — slide 11: passport position */

describe('rules.passportPosition — where the passport sits (slide 11 "ก่อนขึ้นเวที")', () => {
  const ONE = play('IGD IGD IGD DGA DGD AFX'); // gap 3 after 2.3 → one district
  const TWO = play('AFX DEN AFX DEN AFX DEN'); // tie after 2.3 → two districts

  it("the shipped value is 'beforeStage' or 'afterStory'", () => {
    assert.ok(E.RULE_VALUES.passportPosition.includes(SHIPPED.passportPosition), String(SHIPPED.passportPosition));
    assert.deepEqual(E.RULE_VALUES.passportPosition, ['beforeStage', 'afterStory']);
  });

  it("'beforeStage' × 1 district: chapter:5 › passport › 5.1 › 5.2 › result", () => {
    withRules({ passportPosition: 'beforeStage' }, () => {
      assert.deepEqual(E.flow(ONE), [...HEAD, 'district:IGD', ...MID, 'passport', '5.1', '5.2', 'result']);
    });
  });

  it("'beforeStage' × 2 districts: chapter:5 › passport › 5.1 › 5.2 › result", () => {
    withRules({ passportPosition: 'beforeStage' }, () => {
      assert.deepEqual(E.flow(TWO), [...HEAD, 'district:DEN', 'district:AFX', ...MID, 'passport', '5.1', '5.2', 'result']);
    });
  });

  it("'afterStory' × 1 district: chapter:5 › 5.1 › 5.2 › passport › result (page order of the brief)", () => {
    withRules({ passportPosition: 'afterStory' }, () => {
      assert.deepEqual(E.flow(ONE), [...HEAD, 'district:IGD', ...MID, '5.1', '5.2', 'passport', 'result']);
    });
  });

  it("'afterStory' × 2 districts: chapter:5 › 5.1 › 5.2 › passport › result", () => {
    withRules({ passportPosition: 'afterStory' }, () => {
      assert.deepEqual(E.flow(TWO), [...HEAD, 'district:DEN', 'district:AFX', ...MID, '5.1', '5.2', 'passport', 'result']);
    });
  });

  it('both positions: same steps (only the passport moves), result last, the step before result is the last story step', () => {
    for (const a of [ONE, TWO, {}, play(Array(11).fill('DEN'))]) {
      const before = withRules({ passportPosition: 'beforeStage' }, () => E.flow(a));
      const after = withRules({ passportPosition: 'afterStory' }, () => E.flow(a));
      assert.equal(before.length, after.length);
      assert.deepEqual([...before].sort(), [...after].sort());
      assert.deepEqual(before.filter((x) => x !== 'passport'), after.filter((x) => x !== 'passport'));
      assert.equal(before.at(-1), 'result');
      assert.equal(after.at(-1), 'result');
      assert.equal(before.at(-2), '5.2'); // reveal plays when 5.2 leads into the result
      assert.equal(after.at(-2), 'passport'); // reveal plays when the passport leads into the result
      assert.equal(before[before.indexOf('passport') - 1], 'chapter:5');
      assert.equal(before[before.indexOf('passport') + 1], '5.1');
    }
  });

  it('passport position never changes scoring, districts or the submission row', () => {
    const a = answerDistricts(play('DGA IGD DGA IGD DGA IGD DGD AFX DEN DGA IGD'));
    const r1 = withRules({ passportPosition: 'beforeStage' }, () => E.computeResult(a));
    const r2 = withRules({ passportPosition: 'afterStory' }, () => E.computeResult(a));
    assert.deepEqual(r1, r2);
    const row1 = withRules({ passportPosition: 'beforeStage' }, () => E.buildSubmission({ answers: a, sessionId: 'x' }));
    const row2 = withRules({ passportPosition: 'afterStory' }, () => E.buildSubmission({ answers: a, sessionId: 'x' }));
    assert.deepEqual(row1, row2);
  });
});

/* ============================================================ round 2 — slide 12 case B: tie mode */

describe('rules.tieMode — exact tie at the top: mixed (default) or single', () => {
  // case A 4–3–2–1–1 · case B 4–4–1–1–1 · case C 3–3–3–1–1 (slide 12)
  const CASE_A = play('IGD IGD IGD DGA DGA DGA AFX AFX DEN DGD IGD'); // IGD 4, DGA 3, AFX 2, DEN 1, DGD 1
  const CASE_B = play('DGA IGD DGA IGD DGA IGD DGD AFX DEN DGA IGD'); // DGA 4, IGD 4 (5.2 = IGD), 1-1-1
  const CASE_B2 = play('DGA IGD DGA IGD DGA IGD DGD AFX DEN IGD DGA'); // same counts, 5.2 = DGA
  const CASE_C = play('DGA DGD IGD DGA AFX DEN DGA DGD IGD IGD DGD'); // DGA 3, DGD 3, IGD 3 (5.2 = DGD)
  const CASE_C_OUT = play('DGA DGD IGD DGA DGD IGD DGA DGD IGD AFX DEN'); // 3-3-3, 5.2 = DEN (not tied) → recency decides

  it("the shipped value is 'mixed' or 'single'", () => {
    assert.ok(E.RULE_VALUES.tieMode.includes(SHIPPED.tieMode), String(SHIPPED.tieMode));
    assert.deepEqual(E.RULE_VALUES.tieMode, ['mixed', 'single']);
  });

  it('the fixtures have the scores slide 12 talks about', () => {
    const sorted = (a) => Object.values(E.scoreOf(a)).sort((x, y) => y - x).join('-');
    assert.equal(sorted(CASE_A), '4-3-2-1-1');
    assert.equal(sorted(CASE_B), '4-4-1-1-1');
    assert.equal(sorted(CASE_B2), '4-4-1-1-1');
    assert.equal(sorted(CASE_C), '3-3-3-1-1');
    assert.equal(sorted(CASE_C_OUT), '3-3-3-1-1');
  });

  it("case B 4–4–1–1–1, 'mixed': mixed result, the 5.2 branch leads", () => {
    withRules({ tieMode: 'mixed' }, () => {
      const r = E.computeResult(CASE_B);
      assert.deepEqual([r.mixed, r.primary, r.secondary, r.gap], [true, 'IGD', 'DGA', 0]);
      assert.equal(r.name, E.mixedNameOf('IGD', 'DGA'));
      assert.deepEqual(r.branches, ['IGD', 'DGA']);
    });
  });

  it("case B 4–4–1–1–1, 'single': ONE result decided by 5.2 (both directions), same return shape", () => {
    withRules({ tieMode: 'single' }, () => {
      const r = E.computeResult(CASE_B);
      assert.deepEqual([r.mixed, r.primary, r.secondary, r.gap], [false, 'IGD', null, 0]);
      assert.deepEqual(r.branches, ['IGD']);
      assert.deepEqual(Object.keys(r.careers), ['IGD']);
      assert.equal(r.name, E.resultNameOf('IGD'));
      assert.deepEqual(r.ranked.slice(0, 2), ['IGD', 'DGA']);
      const r2 = E.computeResult(CASE_B2);
      assert.deepEqual([r2.mixed, r2.primary, r2.secondary], [false, 'DGA', null]);
      assert.equal(r2.name, E.resultNameOf('DGA'));
      const mixedShape = withRules({ tieMode: 'mixed' }, () => Object.keys(E.computeResult(CASE_B)).sort());
      assert.deepEqual(Object.keys(r).sort(), mixedShape);
    });
  });

  it('case A 4–3–2–1–1 (gap exactly 1) is mixed in BOTH modes', () => {
    for (const mode of ['mixed', 'single']) {
      withRules({ tieMode: mode }, () => {
        const r = E.computeResult(CASE_A);
        assert.deepEqual([r.mixed, r.primary, r.secondary, r.gap], [true, 'IGD', 'DGA', 1], mode);
        assert.equal(r.name, E.mixedNameOf('IGD', 'DGA'), mode);
      });
    }
  });

  it("case C 3–3–3–1–1: 'mixed' → 5.2 branch + most recent other; 'single' → the 5.2 branch alone", () => {
    const m = withRules({ tieMode: 'mixed' }, () => E.computeResult(CASE_C));
    assert.deepEqual([m.mixed, m.primary, m.secondary], [true, 'DGD', 'IGD']);
    const s1 = withRules({ tieMode: 'single' }, () => E.computeResult(CASE_C));
    assert.deepEqual([s1.mixed, s1.primary, s1.secondary, s1.gap], [false, 'DGD', null, 0]);
    assert.equal(s1.name, E.resultNameOf('DGD'));
  });

  it("case C with 5.2 outside the tied group: 'single' falls back to the most recently picked tied branch", () => {
    // DGA 1.1,2.1,gate · DGD 1.2,2.2,4.1 · IGD 1.3,2.3,4.2 → IGD picked last (4.2); 5.2 = DEN is not tied
    const sc = E.scoreOf(CASE_C_OUT);
    assert.deepEqual([sc.DGA, sc.DGD, sc.IGD, sc.AFX, sc.DEN], [3, 3, 3, 1, 1]);
    const s1 = withRules({ tieMode: 'single' }, () => E.computeResult(CASE_C_OUT));
    assert.deepEqual([s1.mixed, s1.primary, s1.secondary], [false, 'IGD', null]);
    const m = withRules({ tieMode: 'mixed' }, () => E.computeResult(CASE_C_OUT));
    assert.deepEqual([m.mixed, m.primary, m.secondary], [true, 'IGD', 'DGD']);
  });

  it("'single' with nothing to tell apart (no answers) → canonical order, single DGA", () => {
    const r = withRules({ tieMode: 'single' }, () => E.computeResult({}));
    assert.deepEqual([r.primary, r.secondary, r.mixed], ['DGA', null, false]);
  });

  it("'single' never changes the ranking or the leader, only whether a gap-0 result is mixed (5,000 random plays)", () => {
    const rnd = mulberry32(42);
    let ties = 0;
    for (let n = 0; n < 5000; n++) {
      const a = {};
      S.forEach((id) => { a[id] = B[Math.floor(rnd() * 5)]; });
      const m = withRules({ tieMode: 'mixed' }, () => E.computeResult(a));
      const s1 = withRules({ tieMode: 'single' }, () => E.computeResult(a));
      assert.deepEqual(s1.ranked, m.ranked);
      assert.equal(s1.primary, m.primary);
      assert.equal(s1.gap, m.gap);
      assert.equal(s1.mixed, m.gap === 1, JSON.stringify(a));
      assert.equal(s1.secondary, s1.mixed ? m.secondary : null);
      if (m.gap === 0) ties++;
    }
    assert.ok(ties > 500, `exact ties sampled: ${ties}`);
  });

  it("buildSubmission follows the mode ('single' → result_mixed no, no secondary)", () => {
    const a = answerDistricts(CASE_B);
    const row = withRules({ tieMode: 'single' }, () => E.buildSubmission({ answers: a }));
    assert.deepEqual([row.result_primary, row.result_secondary, row.result_mixed, row.result_name], ['IGD', '', 'no', D.branches.IGD.resultName]);
    const rowM = withRules({ tieMode: 'mixed' }, () => E.buildSubmission({ answers: a }));
    assert.deepEqual([rowM.result_primary, rowM.result_secondary, rowM.result_mixed], ['IGD', 'DGA', 'yes']);
  });
});

/* ============================================================ round 2 — slide 12: name set */

describe('rules.nameSet — story names (default) or the team-table names', () => {
  // "คะแนนสูงสุดอยู่สาขาไหน ได้ผลลัพธ์อะไร" (PDF p.8) vs "ฉากจบ" (PDF pp.5–6) and the chapter-3 headings (PDF pp.2–3)
  const STORY = {
    DGA: ['นักรังสรรค์จินตนาการ', 'ย่านศิลป์', 'ตรอกจินตนาการ'],
    DGD: ['นักสร้างอัตลักษณ์แห่งธานี', 'ย่านดีไซน์', 'ถนนเอกลักษณ์'],
    IGD: ['นักสร้างเป้าหมายแห่งเกม', 'ย่านเกม', 'สนามแห่งการเล่น'],
    AFX: ['ผู้มอบชีวิตแด่ภาพ', 'ย่านภาพยนตร์', 'กำแพงแห่งเรื่องราว'],
    DEN: ['ผู้รวมใจให้เป็นหนึ่ง', 'ย่านบันเทิง', 'เวทีแห่งตัวตน']
  };
  const TABLE = {
    DGA: ['นักเสกจินตนาการ', 'ย่านศิลป์', 'ตรอกจินตนาการ'],
    DGD: ['นักออกแบบประจำเมือง', 'ย่านดีไซน์', 'ถนนแบรนด์'],
    IGD: ['นักสร้างสนามเล่น', 'ย่านเกม', 'สนามเล่น'],
    AFX: ['นักปั้นภาพให้มีชีวิต', 'ย่านภาพยนตร์', 'สตูดิโอหลังกำแพง'],
    DEN: ['นักรวมใจคนทั้งเมือง', 'ย่านบันเทิง', 'ลานเวที']
  };
  const single = (x) => { const o = B.filter((b) => b !== x); return play([x, o[0], x, o[1], x, o[2], o[3], x, o[0], o[1], x]); };

  it("the shipped value is 'story' or 'table'", () => {
    assert.ok(E.RULE_VALUES.nameSet.includes(SHIPPED.nameSet), String(SHIPPED.nameSet));
    assert.deepEqual(E.RULE_VALUES.nameSet, ['story', 'table']);
  });

  it("'story': helpers and computeResult().name use the story names", () => {
    withRules({ nameSet: 'story' }, () => {
      for (const b of B) {
        const [name, dName, place] = STORY[b];
        assert.equal(E.resultNameOf(b), name, b);
        assert.equal(E.resultNameOf(b), D.branches[b].resultName, b);
        assert.deepEqual(E.districtLabelOf(b), { name: dName, place, title: dName + ': ' + place }, b);
        assert.deepEqual(E.districtLabelOf(b), { name: D.districts[b].name, place: D.districts[b].place, title: D.districts[b].title }, b);
        const r = E.computeResult(single(b));
        assert.equal(r.mixed, false);
        assert.equal(r.name, name, b);
      }
    });
  });

  it("'table': helpers and computeResult().name use the table names (tableTitle split on \": \")", () => {
    withRules({ nameSet: 'table' }, () => {
      for (const b of B) {
        const [name, dName, place] = TABLE[b];
        assert.equal(E.resultNameOf(b), name, b);
        assert.equal(E.resultNameOf(b), D.branches[b].tableName, b);
        assert.deepEqual(E.districtLabelOf(b), { name: dName, place, title: dName + ': ' + place }, b);
        assert.equal(E.districtLabelOf(b).title, D.districts[b].tableTitle, b);
        const r = E.computeResult(single(b));
        assert.equal(r.name, name, b);
        assert.equal(E.buildSubmission({ answers: single(b) }).result_name, name, b);
      }
    });
  });

  it('mixed names come from mixedNames in both sets', () => {
    const a = play('DGA IGD DGA IGD DGA IGD DGD AFX DEN DGA IGD');
    for (const set of ['story', 'table']) {
      withRules({ nameSet: set }, () => assert.equal(E.computeResult(a).name, 'นักวาดโลกของเกม', set));
    }
  });

  it("'single' tie + 'table' names combine", () => {
    const r = withRules({ tieMode: 'single', nameSet: 'table' }, () => E.computeResult(play('DGA IGD DGA IGD DGA IGD DGD AFX DEN DGA IGD')));
    assert.deepEqual([r.mixed, r.primary, r.name], [false, 'IGD', 'นักสร้างสนามเล่น']);
  });

  it('unknown codes give empty labels instead of throwing', () => {
    for (const set of ['story', 'table']) {
      withRules({ nameSet: set }, () => {
        assert.equal(E.resultNameOf('XYZ'), '');
        assert.deepEqual(E.districtLabelOf('XYZ'), { name: '', place: '', title: '' });
      });
    }
  });

  it('table names never contain a raw branch code either', () => {
    const codeRe = /\b(DGA|DGD|IGD|AFX|DEN)\b/;
    withRules({ nameSet: 'table' }, () => {
      for (const b of B) {
        assert.ok(!codeRe.test(E.resultNameOf(b)), b);
        assert.ok(!codeRe.test(Object.values(E.districtLabelOf(b)).join(' ')), b);
      }
    });
  });
});

/* ============================================================ round 2 — slide 13: symbol + colour */

describe('branches[].symbol — colour is never the only signal (slide 13)', () => {
  it('every branch has one of the drawable symbols, all different', () => {
    const syms = B.map((b) => D.branches[b].symbol);
    for (const x of syms) assert.ok(E.SYMBOLS.includes(x), x);
    assert.equal(new Set(syms).size, B.length);
  });
});

/* ============================================================ validate */

describe('previewAnswers() — the team\'s ?r= result previews', () => {
  const MODES = ['mixed', 'single'];

  it('?r=A gives the single result of A in both tie modes, with its district answered', () => {
    for (const tieMode of MODES) {
      withRules({ tieMode }, () => {
        for (const a of B) {
          const ans = E.previewAnswers([a]);
          const r = E.computeResult(ans);
          assert.equal(r.mixed, false, `${tieMode} ${a}`);
          assert.equal(r.primary, a);
          assert.ok(r.gap >= 2);
          assert.equal(r.answered, 11);
          for (const d of r.districts) assert.equal(typeof ans['district:' + d], 'number');
          assert.equal(E.flow(ans).at(-1), 'result');
        }
      });
    }
  });

  it('?r=A,B gives the mixed result "A × B" (gap exactly 1) for all 20 ordered pairs in BOTH tie modes', () => {
    for (const tieMode of MODES) {
      withRules({ tieMode }, () => {
        for (const a of B) {
          for (const b of B) {
            if (a === b) continue;
            const ans = E.previewAnswers([a, b]);
            const r = E.computeResult(ans);
            assert.equal(r.mixed, true, `${tieMode} ${a},${b}`);
            assert.equal(r.gap, 1, `${tieMode} ${a},${b}`);
            assert.deepEqual([r.primary, r.secondary], [a, b]);
            assert.equal(r.name, E.mixedNameOf(a, b));
            assert.deepEqual([...r.districts].sort(), [a, b].sort(), 'both districts visited');
            for (const c of [a, b]) assert.ok(r.careers[c].featured, `${a},${b}: ${c} has its district pick`);
          }
        }
      });
    }
  });

  it('the old 5–5 preview would have turned single under tieMode "single" (why the gap is 1)', () => {
    withRules({ tieMode: 'single' }, () => {
      const ans = E.previewAnswers(['DGA', 'AFX']);
      assert.equal(E.computeResult({ ...ans, '4.1': 'AFX' }).mixed, false);
      assert.equal(E.computeResult(ans).mixed, true);
    });
  });

  it('bad input gives no answers; a repeated or unknown second code falls back to the single preview', () => {
    assert.deepEqual(E.previewAnswers([]), {});
    assert.deepEqual(E.previewAnswers(['XXX']), {});
    assert.deepEqual(E.previewAnswers(null), {});
    assert.deepEqual(E.previewAnswers(['IGD', 'IGD']), E.previewAnswers(['IGD']));
    assert.deepEqual(E.previewAnswers(['IGD', 'XXX']), E.previewAnswers(['IGD']));
  });
});

describe('validate()', () => {
  it('returns [] for the shipped data', () => {
    assert.deepEqual(E.validate(), []);
  });

  it('catches a missing mixed name', () => {
    const errs = withData(() => {
      const v = D.mixedNames['IGD+DEN']; delete D.mixedNames['IGD+DEN'];
      return () => { D.mixedNames['IGD+DEN'] = v; };
    }, () => E.validate());
    assert.ok(errs.some((e) => e.includes('IGD+DEN')), errs.join('\n'));
    assert.deepEqual(E.validate(), []);
  });

  it('catches a scene with a duplicated branch tag', () => {
    const errs = withData(() => {
      const o = D.scenes['2.2'].options[0]; const v = o.branch; o.branch = 'DEN';
      return () => { o.branch = v; };
    }, () => E.validate());
    assert.ok(errs.some((e) => e.startsWith('scene 2.2')), errs.join('\n'));
  });

  it('catches chapters played in a different order than rules.scoredSceneIds (recency tie-break depends on it)', () => {
    const errs = withData(() => {
      const st = D.chapters[3].steps; const v = st.slice(); st.reverse();
      return () => { D.chapters[3].steps = v; };
    }, () => E.validate());
    assert.ok(errs.some((e) => e.includes('scoredSceneIds')), errs.join('\n'));
  });

  it('catches a covers entry that is not one of the branch careers', () => {
    const errs = withData(() => {
      const o = D.districts.AFX.options[2]; const v = o.covers; o.covers = ['VFX Artis'];
      return () => { o.covers = v; };
    }, () => E.validate());
    assert.ok(errs.some((e) => e.includes('VFX Artis')), errs.join('\n'));
  });

  it('catches a covers entry that its career text does not contain word for word (the brief name would vanish)', () => {
    const errs = withData(() => {
      const o = D.districts.DGA.options[3]; const v = o.covers; o.covers = ['Illustrator', 'Art Toy Designer'];
      return () => { o.covers = v; };
    }, () => E.validate());
    assert.equal(errs.length, 1, errs.join('\n'));
    assert.ok(errs[0].includes('Art Toy Designer') && errs[0].includes('word for word'), errs[0]);
  });

  it('accepts every valid value of the three switches', () => {
    for (const passportPosition of E.RULE_VALUES.passportPosition) {
      for (const tieMode of E.RULE_VALUES.tieMode) {
        for (const nameSet of E.RULE_VALUES.nameSet) {
          const errs = withRules({ passportPosition, tieMode, nameSet }, () => E.validate());
          assert.deepEqual(errs, [], `${passportPosition}/${tieMode}/${nameSet}`);
        }
      }
    }
  });

  it('rejects invalid or missing values of passportPosition, tieMode and nameSet', () => {
    const bad = { passportPosition: ['after', 'BEFORESTAGE', '', undefined, 1], tieMode: ['single ', 'tie', null, undefined], nameSet: ['Table', 'both', undefined] };
    for (const [key, values] of Object.entries(bad)) {
      for (const v of values) {
        const errs = withRules({ [key]: v }, () => E.validate());
        assert.ok(errs.some((e) => e.startsWith('rules.' + key)), `${key}=${JSON.stringify(v)} → ${errs.join(' | ')}`);
        assert.equal(errs.length, 1, errs.join('\n'));
      }
    }
    assert.deepEqual(E.validate(), []);
  });

  it('an invalid switch value falls back to the default at run time (flow / result / names keep working)', () => {
    const a = play('DGA IGD DGA IGD DGA IGD DGD AFX DEN DGA IGD');
    const def = { flow: E.flow(a), result: E.computeResult(a), name: E.resultNameOf('DGD') };
    withRules({ passportPosition: 'x', tieMode: 'x', nameSet: 'x' }, () => {
      assert.deepEqual(E.flow(a), def.flow);
      assert.deepEqual(E.computeResult(a), def.result);
      assert.equal(E.resultNameOf('DGD'), def.name);
    });
  });

  it('catches a duplicated or unknown branch symbol', () => {
    const dup = withData(() => { const v = D.branches.DEN.symbol; D.branches.DEN.symbol = 'circle'; return () => { D.branches.DEN.symbol = v; }; }, () => E.validate());
    assert.ok(dup.some((e) => e.includes('DEN') && e.includes('circle')), dup.join('\n'));
    const unk = withData(() => { const v = D.branches.IGD.symbol; D.branches.IGD.symbol = 'star'; return () => { D.branches.IGD.symbol = v; }; }, () => E.validate());
    assert.ok(unk.some((e) => e.includes('IGD') && e.includes('star')), unk.join('\n'));
  });

  it('catches a table district title that cannot be split into name and place', () => {
    const errs = withData(() => { const v = D.districts.AFX.tableTitle; D.districts.AFX.tableTitle = 'ย่านภาพยนตร์ สตูดิโอหลังกำแพง'; return () => { D.districts.AFX.tableTitle = v; }; }, () => E.validate());
    assert.ok(errs.some((e) => e.includes('district AFX tableTitle')), errs.join('\n'));
  });

  it('catches a district basis that is not the scenes before chapter 3', () => {
    const errs = withData(() => {
      const v = D.rules.districtBasis; D.rules.districtBasis = ['1.1', '1.2', '1.3'];
      return () => { D.rules.districtBasis = v; };
    }, () => E.validate());
    assert.ok(errs.some((e) => e.includes('districtBasis')), errs.join('\n'));
  });
});

/* ============================================================ randomized property test */

describe('property: 20,000 random complete plays (seeded)', () => {
  it('every invariant holds and the engine agrees with an independent oracle', () => {
    const rnd = mulberry32(20261110);
    const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
    const N = 20000;
    let mixedCount = 0;
    let twoDistricts = 0;
    for (let n = 0; n < N; n++) {
      const a = {};
      S.forEach((id) => { a[id] = pick(B); });
      // district answers: usually for the visited ones, sometimes missing, sometimes stale extras
      E.districtsFor(a).forEach((b) => { if (rnd() < 0.9) a['district:' + b] = Math.floor(rnd() * 4); });
      if (rnd() < 0.3) a['district:' + pick(B)] = Math.floor(rnd() * 4);

      const r = E.computeResult(a);
      const o = oracle(a);
      const ctx = JSON.stringify(a);

      // scores
      assert.deepEqual(r.scores, o.score, ctx);
      assert.equal(Object.values(r.scores).reduce((x, y) => x + y, 0), 11, ctx);
      assert.equal(r.answered, 11);
      // ranking: permutation, non-increasing scores
      assert.deepEqual([...r.ranked].sort(), [...B].sort(), ctx);
      for (let i = 1; i < 5; i++) assert.ok(r.scores[r.ranked[i - 1]] >= r.scores[r.ranked[i]], ctx);
      assert.deepEqual(r.ranked, o.ranked, ctx);
      // rule 2: primary has the max score
      assert.equal(r.scores[r.primary], Math.max(...Object.values(r.scores)), ctx);
      // rule 4: exact tie at the top and 5.2 among the tied → 5.2 leads
      const top = B.filter((b) => r.scores[b] === r.scores[r.primary]);
      if (top.length > 1 && top.includes(a['5.2'])) assert.equal(r.primary, a['5.2'], ctx);
      // rule 3: mixed iff top-two gap ≤ 1, secondary is the runner-up
      assert.equal(r.gap, r.scores[r.ranked[0]] - r.scores[r.ranked[1]], ctx);
      assert.equal(r.mixed, r.gap <= 1, ctx);
      assert.equal(r.secondary, r.mixed ? r.ranked[1] : null, ctx);
      assert.deepEqual(r.branches, r.mixed ? [r.primary, r.secondary] : [r.primary], ctx);
      assert.equal(r.primary, o.primary, ctx);
      assert.equal(r.secondary, o.secondary, ctx);
      // name
      assert.ok(typeof r.name === 'string' && r.name.trim().length > 0, ctx);
      assert.equal(r.name, r.mixed ? E.mixedNameOf(r.primary, r.secondary) : D.branches[r.primary].resultName, ctx);
      // rule 5: districts
      const bs = E.scoreOf(a, BASIS);
      const br = E.rank(bs, a, BASIS, null);
      assert.equal(r.districts[0], br[0], ctx);
      assert.equal(r.districts.length, bs[br[0]] - bs[br[1]] <= 1 ? 2 : 1, ctx);
      assert.equal(new Set(r.districts).size, r.districts.length, ctx);
      // rule 6: careers
      assert.deepEqual(Object.keys(r.careers).sort(), [...r.branches].sort(), ctx);
      for (const b of r.branches) {
        const c = r.careers[b];
        const idx = a['district:' + b];
        const shouldFeature = r.districts.includes(b) && Number.isInteger(idx) && idx >= 0 && idx < 4;
        assert.equal(c.featured !== null, shouldFeature, ctx);
        const covered = c.featured ? D.districts[b].options[c.featured.index].covers : [];
        assert.equal(new Set(c.others).size, c.others.length, 'duplicate career ' + ctx);
        for (const x of c.others) {
          assert.ok(D.branches[b].careers.includes(x), ctx);
          assert.ok(!covered.includes(x), 'covered career listed again ' + ctx);
        }
        assert.equal(c.others.length + covered.length, D.branches[b].careers.length, ctx);
      }
      // no career shown twice across a mixed result
      const all = r.branches.flatMap((b) => r.careers[b].others);
      assert.equal(new Set(all).size, all.length, ctx);
      for (const x of r.explored) {
        assert.ok(r.districts.includes(x.branch) && !r.branches.includes(x.branch), ctx);
        assert.equal(x.career, D.districts[x.branch].options[a['district:' + x.branch]].career, ctx);
      }
      // flow + submission
      const f = E.flow(a);
      assert.equal(f.length, 19 + r.districts.length, ctx);
      assert.deepEqual(f.filter((s) => s.startsWith('district:')), r.districts.map((b) => 'district:' + b), ctx);
      assert.deepEqual(Object.keys(E.buildSubmission({ answers: a, result: r })), EXPECTED_SUBMISSION_KEYS);

      if (r.mixed) mixedCount++;
      if (r.districts.length === 2) twoDistricts++;
    }
    // sanity: both outcomes actually occur in a uniform random sample
    assert.ok(mixedCount > N * 0.2 && mixedCount < N * 0.9, `mixed ${mixedCount}`);
    assert.ok(twoDistricts > N * 0.2 && twoDistricts < N * 0.95, `two districts ${twoDistricts}`);
  });

  it('partial answer sets never throw and keep progress == answered == score total', () => {
    const rnd = mulberry32(7);
    for (let n = 0; n < 3000; n++) {
      const a = {};
      S.forEach((id) => { if (rnd() < 0.6) a[id] = rnd() < 0.05 ? 'BAD' : B[Math.floor(rnd() * 5)]; });
      const r = E.computeResult(a);
      const total = Object.values(r.scores).reduce((x, y) => x + y, 0);
      assert.equal(E.progress(a), total);
      assert.equal(r.answered, total);
      assert.ok([1, 2].includes(E.districtsFor(a).length));
      assert.deepEqual(Object.keys(E.buildSubmission({ answers: a })), EXPECTED_SUBMISSION_KEYS);
    }
  });
});
