// Imagine City — how often does each result appear? (information for the team, not a test)
//
//   node tests/simulate.mjs                 every possible play: 5^11 = 48,828,125 answer sets (~10–20 s)
//   node tests/simulate.mjs --sample 200000 a seeded random sample, run through the real engine
//
// Every answer set is weighted equally, i.e. "a player who picks at random". Real players are not
// random (people tend to stick to one branch), so expect MORE single results in real life.
// The exhaustive mode uses a fast re-statement of rules 1–4 and cross-checks it against
// IC_ENGINE.computeResult on ~1 in 97 answer sets; any disagreement aborts the run.
import { createRequire } from 'node:module';

// picked up by a glob like `node --test "tests/**/*.{js,mjs}"` → do nothing (this is not a test)
if (process.env.NODE_TEST_CONTEXT) {
  console.log('simulate.mjs is a report, not a test — run it with: node tests/simulate.mjs');
  process.exit(0);
}

const require = createRequire(import.meta.url);
const E = require('../assets/js/engine.js');
const D = require('../assets/js/data.js');

const B = E.BRANCHES;
const S = E.SCORED;
const N_SCENES = S.length;
const TIE = S.indexOf(D.rules.tieBreakScene);
const argi = process.argv.indexOf('--sample');
const SAMPLE = argi > -1 ? Number(process.argv[argi + 1] || 200000) : 0;

const tally = {
  plays: 0, mixed: 0, exactTie: 0, threeWayTie: 0,
  primary: Object.fromEntries(B.map((b) => [b, 0])),
  single: Object.fromEntries(B.map((b) => [b, 0])),
  pair: {}
};
function add(primary, secondary, gap, tiedAtTop) {
  tally.plays++;
  tally.primary[primary]++;
  if (gap === 0) tally.exactTie++;
  if (tiedAtTop >= 3) tally.threeWayTie++;
  if (secondary) {
    tally.mixed++;
    const k = [primary, secondary].sort((x, y) => B.indexOf(x) - B.indexOf(y)).join('+');
    tally.pair[k] = (tally.pair[k] || 0) + 1;
  } else {
    tally.single[primary]++;
  }
}

const answersOf = (d) => Object.fromEntries(S.map((id, i) => [id, B[d[i]]]));
const t0 = Date.now();

if (SAMPLE) {
  let a = 20261110 >>> 0;
  const rnd = () => { // mulberry32
    a = (a + 0x6D2B79F5) >>> 0; let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let n = 0; n < SAMPLE; n++) {
    const r = E.computeResult(answersOf(S.map(() => Math.floor(rnd() * 5))));
    add(r.primary, r.secondary, r.gap, B.filter((b) => r.scores[b] === r.scores[r.primary]).length);
  }
} else {
  const d = new Int8Array(N_SCENES);
  const cnt = new Int8Array(5);
  const last = new Int8Array(5);
  // larger key wins: score, then "answered 5.2", then picked more recently, then canonical order
  const key = (b) => cnt[b] * 4096 + (d[TIE] === b ? 2048 : 0) + (last[b] + 1) * 16 + (15 - b);
  const total = 5 ** N_SCENES;
  for (let n = 0; n < total; n++) {
    cnt.fill(0); last.fill(-1);
    for (let i = 0; i < N_SCENES; i++) { cnt[d[i]]++; last[d[i]] = i; }
    let p = 0;
    for (let b = 1; b < 5; b++) if (key(b) > key(p)) p = b;
    let q = p === 0 ? 1 : 0;
    for (let b = 0; b < 5; b++) if (b !== p && key(b) > key(q)) q = b;
    const gap = cnt[p] - cnt[q];
    let tied = 0;
    for (let b = 0; b < 5; b++) if (cnt[b] === cnt[p]) tied++;
    // rules.tieMode 'single': an exact tie (gap 0) is a single result of the leader
    const mixed = gap <= D.rules.mixedGap && !(D.rules.tieMode === 'single' && gap === 0);
    add(B[p], mixed ? B[q] : null, gap, tied);

    if (n % 97 === 0) { // cross-check against the real engine
      const r = E.computeResult(answersOf(d));
      if (r.primary !== B[p] || r.secondary !== (mixed ? B[q] : null) || r.gap !== gap) {
        console.error('MISMATCH with engine', answersOf(d), r.primary, r.secondary, B[p], B[q]);
        process.exit(1);
      }
    }
    for (let i = N_SCENES - 1; i >= 0; i--) { if (++d[i] < 5) break; d[i] = 0; } // odometer
  }
}

// chapter-3 districts depend on 1.1–2.3 only: 5^6 = 15,625 combinations, through the real engine
const basis = D.rules.districtBasis;
const dist = { two: 0, all: 0, first: Object.fromEntries(B.map((b) => [b, 0])) };
const db = new Array(basis.length).fill(0);
for (let n = 0; n < 5 ** basis.length; n++) {
  const v = E.districtsFor(Object.fromEntries(basis.map((id, i) => [id, B[db[i]]])));
  dist.all++; dist.first[v[0]]++; if (v.length === 2) dist.two++;
  for (let i = basis.length - 1; i >= 0; i--) { if (++db[i] < 5) break; db[i] = 0; }
}

/* ------------------------------------------------------------------ report */
const pct = (x, of = tally.plays) => (100 * x / of).toFixed(2).padStart(6) + '%';
const name = (b) => `${b}  ${E.resultNameOf(b)}`;
console.log(SAMPLE ? `Random sample through the engine: ${tally.plays.toLocaleString()} plays`
                   : `Exhaustive: all ${tally.plays.toLocaleString()} possible answer sets (5^${N_SCENES})`);
console.log(`(${((Date.now() - t0) / 1000).toFixed(1)} s)  rules: mixedGap ${D.rules.mixedGap} · tieMode ${D.rules.tieMode} · nameSet ${D.rules.nameSet}\n`);
console.log(`Mixed result (top two within 1 point): ${pct(tally.mixed)}`);
console.log(`Single result:                         ${pct(tally.plays - tally.mixed)}`);
console.log(`Exact tie at the top (rule 4 decides):  ${pct(tally.exactTie)}   of which 3+ branches tied: ${pct(tally.threeWayTie)}\n`);
console.log('Leading branch (primary) — single results — share of all plays:');
for (const b of B) console.log(`  ${name(b).padEnd(34)} leads ${pct(tally.primary[b])}   single ${pct(tally.single[b])}`);
console.log('\nMixed pairs (same name whichever leads):');
for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) {
  const k = B[i] + '+' + B[j];
  console.log(`  ${k.padEnd(8)} ${pct(tally.pair[k] || 0)}   ${E.mixedNameOf(B[i], B[j])}`);
}
console.log(`\nChapter 3 (all ${dist.all.toLocaleString()} ways to answer 1.1–2.3): two districts ${pct(dist.two, dist.all)}, one district ${pct(dist.all - dist.two, dist.all)}`);
console.log('  first district: ' + B.map((b) => `${b} ${pct(dist.first[b], dist.all).trim()}`).join(' · '));
