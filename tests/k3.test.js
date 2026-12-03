// Kapitel 3 (Brüche, Dezimalzahlen und Prozente): the worksheet's numbers, the input rules and the typical mistakes.
// Run: node tests/k3.test.js
const load = require('./load');
const W = load(), BB = W.BB, F = BB.frac, D = BB.dec, G = BB.gens;
let pass = 0, fail = 0;
function ok(c, msg, info) { if (c) pass++; else { fail++; console.log('FAIL', msg, info !== undefined ? JSON.stringify(info).slice(0, 300) : ''); } }
const M = (n, d) => F.make(n, d);
const RIGHT = { firstTry: true, ok: true, tries: 1, hint: 0, secs: 20 };

// ---- the worksheet's numbers (Bruch in Dezimalzahl umwandeln, Merkzahlen)
ok(D.str(M(1, 4)) === '0,25' && D.pct(M(1, 4)) === '25', '1/4 = 0,25 = 25 %');
ok(D.str(M(3, 8)) === '0,375' && D.pct(M(3, 8)) === '37,5', '3/8 = 0,375 = 37,5 %');
ok(D.str(M(7, 100)) === '0,07' && D.pct(M(7, 100)) === '7', '7/100 = 0,07 = 7 %');
ok(D.str(D.round(M(4, 7), 4), 4) === '0,5714' && D.pct(M(4, 7)) === '57,14', '4/7 ≈ 0,5714 ≙ 57,14 %');
ok(D.str(D.round(M(5, 7), 4), 4) === '0,7143' && D.pct(M(5, 7)) === '71,43', '5/7 ≈ 0,7143 ≙ 71,43 % (aufrunden)');
ok(D.per(M(1, 9)) === '0,⟨1⟩' && D.pct(M(1, 9)) === '11,11', '1/9 = 0,1̅ ≙ 11,11 %');
ok(D.per(M(5, 11)) === '0,⟨45⟩' && D.pct(M(5, 11)) === '45,45', '5/11 = 0,4̅5̅ ≙ 45,45 %');
ok(D.per(M(23, 90)) === '0,2⟨5⟩' && D.pct(M(23, 90)) === '25,56', '23/90 = 0,25̅ ≙ 25,56 % (Achtung Rundung)');
ok(D.per(M(1, 3)) === '0,⟨3⟩' && D.pct(M(1, 3)) === '33,33' && D.per(M(2, 3)) === '0,⟨6⟩' && D.pct(M(2, 3)) === '66,67', '1/3, 2/3');
ok(D.str(M(1, 8)) === '0,125' && D.pct(M(1, 8)) === '12,5' && D.str(M(1, 100)) === '0,01' && D.str(M(1, 5)) === '0,2', '1/8, 1/100, 1/5');
ok(F.eq(D.parse('0,2', '5').f, M(23, 90)) && F.eq(D.parse('0,', '45').f, M(5, 11)) && F.eq(D.parse('0', '1').f, M(1, 9)) && F.eq(D.parse('0.25').f, M(1, 4)), 'parsing (comma, point, Periode)');
ok(D.parse('') === null && D.parse('1,2,3') === null && D.parse('abc') === null, 'nonsense is not a number');
ok(BB.text.say('0,2⟨5⟩') === '0,2 Periode 5' && BB.text.plain('0,⟨45⟩') === '0,4̅5̅', 'Periode read aloud and as plain text');

// ---- Division: bis zur 5. Stelle, auf die 4. runden; Prozent mit Rundung
const dv = G.make('dez_div', 2, { n: 4, d: 7 }), s0 = dv.answer.steps[0], s1 = dv.answer.steps[1];
ok(s0.check({ s: '0,5714' }).ok && s1.check({ s: '57,14' }).ok, '4 : 7 ≈ 0,5714 ≙ 57,14 %');
ok(s1.check({ s: '0,5714' }).err === 'prozent', 'percent: forgot ·100');
ok(s0.check({ s: '0,57142' }).err === 'runden', 'not rounded to 4 places');
const dv5 = G.make('dez_div', 2, { n: 5, d: 7 });
ok(dv5.answer.steps[0].check({ s: '0,7142' }).err === 'runden' && /5\./.test(dv5.answer.steps[0].check({ s: '0,7142' }).msg), '5/7: cut off instead of rounded up → explained with the 5th place');
ok(dv5.answer.steps[1].check({ s: '71,42' }).err === 'runden', '5/7 in percent: rounding again');
ok(dv5.answer.steps[0].check({ s: '1,4' }).err === 'divrev', '7 : 5 instead of 5 : 7');
const dv23 = G.make('dez_div', 3, { n: 23, d: 90 });
ok(dv23.answer.steps[0].check({ s: '0,2556' }).ok && dv23.answer.steps[1].check({ s: '25,56' }).ok && dv23.answer.steps[1].check({ s: '25,55' }).err === 'runden', '23/90 ≈ 0,2556 ≙ 25,56 % (not 25,55)');

// ---- Periode
const p19 = G.make('periode', 1, { v: 'schreiben', n: 1, d: 9 });
ok(p19.check({ s: '0,', per: '1' }).ok && p19.check({ s: '0', per: '1' }).ok, '1/9 = 0,1̅ (with or without the comma)');
ok(p19.check({ s: '0,1', per: '1' }).ok && /Kürzer/.test(p19.check({ s: '0,1', per: '1' }).note || ''), '0,1 + Periode 1 is the same value → right, with a note');
ok(p19.check({ s: '0,11' }).err === 'periode' && p19.check({ s: '0,1111' }).err === 'periode', 'cut off → "hört nie auf, Periode"');
const p23 = G.make('periode', 3, { v: 'schreiben', n: 23, d: 90 });
ok(p23.check({ s: '0,2', per: '5' }).ok, '23/90 = 0,25̅');
ok(p23.check({ s: '0,', per: '25' }).err === 'periode', '0,2̅5̅ is a different number → Periode in the wrong place');
const p511 = G.make('periode', 2, { v: 'schreiben', n: 5, d: 11 });
ok(p511.check({ s: '0,', per: '45' }).ok && p511.check({ s: '0,', per: '4545' }).ok && p511.check({ s: '0,4', per: '5' }).err === 'periode', '5/11 = 0,4̅5̅; 0,45̅ is wrong');
const lesen = G.make('periode', 1, { v: 'lesen', a: 4, b: 5, int: 0, o: 0, k: 1 });
ok(/0,4⟨5⟩/.test(lesen.prompt) && lesen.check({ id: 'eins' }).ok && lesen.check({ id: 'zwei' }).err === 'periode', 'reading 0,45̅ = 0,4555…');
const weg = G.make('periode', 3, { v: 'weg', n: 9, d: 12, o: 0 });
ok(weg.check({ id: 'erw' }).ok && /3\/4|\{3\/4\}/.test(weg.check({ id: 'div' }).msg), '9/12: kürzen → 3/4 → erweitern');
ok(G.make('periode', 3, { v: 'weg', n: 14, d: 21, o: 0 }).check({ id: 'div' }).ok, '14/21 = 2/3 → Division');

// ---- Bruch ↔ Dezimalzahl: the classic mistakes
const b34 = G.make('bruch2dez', 1, { n: 3, d: 4, mode: 'steps' }), st = b34.answer.steps;
ok(st.length === 2 && st[0].check({ n: 75, d: 100 }).ok && st[1].check({ s: '0,75' }).ok, '3/4 = 75/100 = 0,75');
ok(st[1].check({ s: '0,34' }).err === 'ziffern' && st[1].check({ s: '3,4' }).err === 'ziffern', '3/4 → 0,34 / 3,4: digits written one after another');
ok(st[0].check({ n: 99, d: 100 }).err === 'addiert', '3/4 → 99/100: added instead of multiplied');
const b7 = G.make('bruch2dez', 1, { n: 7, d: 100, mode: 'steps' });
ok(b7.answer.steps.length === 1 && b7.answer.steps[0].check({ s: '0,7' }).err === 'nullen', '7/100 → 0,7: forgotten zero');
const b912 = G.make('bruch2dez', 2, { n: 9, d: 12, mode: 'kuerz' });
ok(b912.answer.steps.length === 3 && b912.answer.steps[0].check({ n: 3, d: 4 }).ok && b912.answer.steps[1].check({ n: 75, d: 100 }).ok && b912.answer.steps[2].check({ s: '0,75' }).ok, '9/12 → kürzen 3/4 → 75/100 → 0,75');
const b21 = G.make('bruch2dez', 2, { n: 21, d: 300, mode: 'kuerz' });
ok(b21.answer.steps.length === 2 && /Kürze/.test(b21.answer.steps[0].label) && b21.answer.steps[1].check({ s: '0,07' }).ok, '21/300 → kürzen direkt auf 7/100 → 0,07');
const d35 = G.make('dez2bruch', 2, { k: 350, steps: 0 });
ok(d35.check({ n: 7, d: 20 }).ok && d35.check({ n: 35, d: 100 }).err === 'nichtvoll' && d35.check({ n: 35, d: 10 }).err === 'stelle' && d35.check({ n: 3, d: 5 }).err === 'ziffern', '0,35 = 7/20; 35/100 not reduced; 35/10 wrong place; 3/5 digits');
ok(d35.check({ n: 20, d: 7 }).err === 'swap', '0,35 → 20/7 swapped');

// ---- Prozente
const pz = (v, k) => G.make('prozent', 1, { v, k, kz: 0 });
ok(pz('d2p', 70).check({ s: '7' }).ok && pz('d2p', 70).check({ s: '70' }).err === 'prozent' && pz('d2p', 70).check({ s: '0,07' }).err === 'prozent', '0,07 = 7 % (not 70 %, not 0,07 %)');
ok(pz('p2d', 80).check({ s: '0,08' }).ok && pz('p2d', 80).check({ s: '0,8' }).err === 'nullen' && pz('p2d', 80).check({ s: '8' }).err === 'prozent', '8 % = 0,08');
ok(pz('b2p', 750).check({ s: '75' }).ok && pz('b2p', 750).check({ s: '34' }).err === 'ziffern', '3/4 = 75 % (34 % = digits)');
ok(G.make('prozent', 2, { v: 'p2b', k: 350, kz: 0 }).check({ n: 7, d: 20 }).ok && G.make('prozent', 2, { v: 'p2b', k: 350, kz: 0 }).check({ n: 35, d: 100 }).err === 'nichtvoll', '35 % = 7/20');
ok(G.make('prozent_gitter', 1, { k: 30, as: 'pct' }).check({ s: '70' }).err === 'part', 'Hundertertafel: counted the white squares');
const sach = G.make('dz_sach', 2, { v: 'wer', a: [3, 5], b: [5, 8], sw: 0, who: 0 });
ok(sach.check({ id: 'b' }).ok && sach.check({ id: 'a' }).ok === false && sach.skill === 'dvergleich', '3 of 5 (60 %) < 5 of 8 (62,5 %)');

// ---- Merkzahlen
const m13 = G.make('merk', 1, { n: 1, d: 3, dir: 'f2d' });
ok(m13.answer.periodic && m13.check({ s: '0,', per: '3' }).ok && m13.check({ s: '0,33' }).err === 'periode', '1/3 = 0,3̅ (0,33 is only rounded)');
const m13p = G.make('merk', 1, { n: 1, d: 3, dir: 'f2p' });
ok(m13p.check({ s: '33,33' }).ok && m13p.check({ s: '33,', per: '3' }).ok && m13p.check({ s: '0,33' }).err === 'prozent', '1/3 ≈ 33,33 % (also 33,3̅ %)');
const m23p = G.make('merk', 1, { n: 2, d: 3, dir: 'f2p' });
ok(m23p.check({ s: '66,67' }).ok && m23p.check({ s: '66,66' }).err === 'runden', '2/3 ≈ 66,67 % (66,66 is cut off)');
ok(G.make('merk', 1, { n: 1, d: 8, dir: 'd2f' }).check({ n: 1, d: 8 }).ok && /0,125/.test(G.make('merk', 1, { n: 1, d: 8, dir: 'd2f' }).prompt), '0,125 = 1/8');
ok(/33,⟨3⟩ %/.test(G.make('merk', 1, { n: 1, d: 3, dir: 'p2f' }).prompt) && G.make('merk', 1, { n: 1, d: 3, dir: 'p2f' }).check({ n: 1, d: 3 }).ok, '33,3̅ % = 1/3');

// ---- Stellenwerte, Nachbarzahlen, Zahlenstrahl
const tf = G.make('stellenwert', 2, { v: 'tafel', int: 0, d: [3, 7, 5], z: 0, ask: 0, o: 0 });
ok(tf.check({ s: '0,075' }).ok && tf.check({ s: '0,75' }).err === 'nullen', 'Stellenwerttafel with an empty Zehntel column → 0,075');
const nb = G.make('nachbar', 1, { v: 'nach', x: 900, s: 100 });
ok(nb.check({ s: '1' }).ok && nb.check({ s: '1,0' }).ok && nb.check({ s: '0,10' }).err === 'uebertrag', '0,9 + 0,1 = 1 (not 0,10)');
const nb2 = G.make('nachbar', 2, { v: 'nach', x: 90, s: 10 });
ok(nb2.check({ s: '0,1' }).ok && nb2.check({ s: '0,010' }).err === 'uebertrag', '0,09 + 0,01 = 0,1 (not 0,010)');
const nbn = G.make('nachbar', 1, { v: 'nachbarn', x: 370, s: 100 });
ok(nbn.answer.steps[0].check({ s: '0,3' }).ok && nbn.answer.steps[1].check({ s: '0,4' }).ok, '0,37 between 0,3 and 0,4');
const mi = G.make('nachbar', 2, { v: 'mitte', x: 300, s: 100 });
ok(mi.check({ s: '0,35' }).ok && mi.check({ s: '0,5' }).ok === false, 'middle of 0,3 and 0,4 = 0,35');
const zs = G.make('dstrahl', 1, { v: 'lesen', x: 700, max: 1, as: 'dec', half: 0, ys: [] });
ok(zs.check({ s: '0,7' }).ok && zs.check({ s: '0,6' }).ok === false && zs.visual.point.n === 700, 'number line: arrow at 0,7');
for (let i = 0; i < 300; i++) { const t = G.make('dstrahl', 1 + (i % 3), null, null, 'finde'); ok(t.visual.marks.length === 3 && new Set(t.visual.marks.map(m => m.n)).size === 3 && t.visual.marks.every(m => m.n > 0 && m.n < t.visual.max * 1000), 'three different points inside the line', t.params); }

// ---- Vergleichen & ordnen
const v1 = G.make('dez_vergleich', 1, { v: 'dd', a: 500, b: 450, z: 0, sw: 0 });
ok(v1.check({ id: 'gt' }).ok && v1.check({ id: 'lt' }).err === 'laenger', '0,5 > 0,45 – "45 > 5" is the longer-is-bigger mistake');
const v2 = G.make('dez_vergleich', 2, { v: 'dd', a: 700, b: 700, z: 1, sw: 0 });
ok(/0,7\b/.test(v2.prompt) && /0,70/.test(v2.prompt) && v2.check({ id: 'eq' }).ok, '0,7 = 0,70');
const v3 = G.make('dez_vergleich', 2, { v: 'mix', f: [3, 5], x: 580, h1: 'frac', h2: 'dec', sw: 0 });
ok(v3.check({ id: 'gt' }).ok && /0,6/.test(v3.hints[1]), '3/5 > 0,58');
const ord = G.make('dez_ordnen', 3, { cards: [[5, 10, 'frac'], [1, 2, 'frac'], [50, 100, 'pct'], [3, 25, 'frac'], [90, 100, 'pct']], dir: 'asc' });
ok(ord.check({ order: [3, 0, 1, 2, 4] }).ok && ord.check({ order: [3, 2, 1, 0, 4] }).ok, 'equal values (5/10, 1/2, 50 %) next to each other in any order');
ok(ord.check({ order: [3, 0, 4, 1, 2] }).err === 'gleichordnen', 'equal values separated → explained');
ok(ord.answer.cards.every(c => c.label) && ord.answer.cards[2].label === '50 %', 'cards carry their own labels');

// ---- sessions: Kapitel 3 in focus
{
  const pr = new BB.Progress('lukas', W.localStorage);
  ok(pr.settings().focus === 'k3', 'new learner: focus Kapitel 3');
  // like Lukas: Kapitel 1 and 2 practised before, Kapitel 3 new
  const day = 86400000, t0 = Date.now() - 20 * day;
  BB.model.SKILLS.filter(sk => sk.unit !== 'k3').forEach(sk => { const g = BB.session.BY_SKILL[sk.id][0][0]; for (let i = 0; i < 10; i++) pr.record(G.make(g, 2), i % 4 ? RIGHT : { firstTry: false, ok: true, tries: 2, hint: 1, secs: 40, err: 'arith' }, t0 + i * day); });
  let n = 0, k3 = 0, k2 = 0;
  for (let d = 0; d < 15; d++) { const s = BB.session.create(pr, { mode: 'heute' }); let t; while ((t = s.next())) { n++; const u = BB.model.unitOf(t.skill); if (u === 'k3') k3++; if (u === 'k2') k2++; s.done(t, RIGHT); } s.finish(); }
  ok(k3 / n >= 0.6, 'Heute üben: mostly Kapitel 3', [k3, n]);
  ok(k3 / n <= 0.97, 'Heute üben: older chapters still come now and then', [k3, n]);
  const ex = BB.session.create(pr, { mode: 'pruefung' }); let t, gens = [];
  while ((t = ex.next())) { gens.push(t.gen); ok(BB.model.unitOf(t.skill) === 'k3' && t.level >= 2, 'exam: Kapitel 3 at level ≥ 2', [t.gen, t.level]); ex.done(t, RIGHT); }
  ok(gens.length === 12 && new Set(gens).size === 12 && gens.indexOf('dez_div') >= 0 && gens.indexOf('periode') >= 0, 'exam: 12 different Kapitel-3 tasks incl. Division and Periode', gens);
  BB.model.skillsOf('k3').forEach(id => ok(BB.session.BY_SKILL[id] && BB.session.BY_SKILL[id].length, 'every Kapitel-3 skill has generators', id));
  pr.setSetting('focus', 'k2');
  let k3in2 = 0; for (let d = 0; d < 5; d++) { const s = BB.session.create(pr, { mode: 'heute' }); let tt; while ((tt = s.next())) { if (BB.model.unitOf(tt.skill) === 'k3') k3in2++; s.done(tt, RIGHT); } }
  ok(k3in2 === 0, 'with Kapitel 2 in focus, Kapitel 3 (not taught yet then) stays out', k3in2);
}
// ---- lessons O–T only use known generators and parameters that build
{
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'js/lessons.js'), 'utf8');
  ok(['O', 'P', 'Q', 'R', 'S', 'T'].every(m => new RegExp('\\n    ' + m + ': \\[').test(src)), 'lessons O–T exist');
  ok(BB.model.MODULES.filter(m => m.unit === 'k3').map(m => m.id).join('') === 'OPQRST', 'modules O–T in Kapitel 3');
  const re = /gen: '([a-z0-9_]+)', level: (\d)(?:, params: (\{[^}]*\}))?(?:, want: '([a-z]+)')?/g; let m, n = 0;
  const part = src.slice(src.indexOf('    O: ['));
  while ((m = re.exec(part))) { n++; let t; try { t = G.make(m[1], +m[2], m[3] ? eval('(' + m[3] + ')') : null, null, m[4]); } catch (e) { t = null; } ok(t && t.prompt, 'lesson task builds', m[0]); }
  ok(n >= 30, 'lesson tasks found', n);
}

// ---- Kurzdiagnose (sheet of 3.12.): the sheet's own numbers
{
  const g1 = G.make('pct_genau', 2, { v: 'wahl', P: 4005, o: 0 });
  ok(g1.answer.steps[0].answer.options.map(o => o.label).join(' ') === '0,4005 0,405 4,005 40,05' && g1.answer.steps[0].check({ id: 'ok' }).ok, '1) 40,05 % → options 0,4005 / 0,405 / 4,005 / 40,05 like the sheet', g1.answer.steps[0].answer.options);
  ok(g1.answer.steps[0].check({ id: 'null' }).err === 'nullen' && g1.answer.steps[1].check({ id: 'ok' }).ok, '0,405: the zero at the Tausendstel place overlooked');
  ok(G.make('pct_genau', 2, { v: 'p2d', P: 4005 }).check({ s: '0,405' }).err === 'nullen', '40,05 % → 0,405 = zero lost');
  const z = G.make('zahl_ganz', 2, { int: 2, d: [4, 1, 6], ask: 2, rk: 2 }), zs = z.answer.steps;
  ok(zs[0].check({ x: 1 }).ok && zs[0].check({ x: 6 }).err === 'stelle', '2) 2,416: Hundertstelstelle 1 (6 is Tausendstel)');
  ok(zs[1].check({ s: '2,42' }).ok && zs[1].check({ s: '2,41' }).err === 'runden', '2,416 ≈ 2,42 (not cut off)');
  ok(zs[2].check({ w: 2, n: 52, d: 125 }).ok && zs[2].check({ w: 2, n: 416, d: 1000 }).err === 'nichtvoll' && zs[2].check({ w: null, n: 302, d: 125 }).err === 'mixed', '2,416 = 2 52/125');
  const b3 = G.make('bruch2dez', 3, { n: 9, d: 20, mode: 'pct' });
  ok(b3.answer.steps[0].check({ s: '0,45' }).ok && b3.answer.steps[1].check({ s: '45' }).ok, '3) 9/20 = 0,45 = 45 %');
  const b4 = G.make('pct_zurueck', 2, { k: 625 });
  ok(b4.answer.steps[0].check({ s: '0,625' }).ok && b4.answer.steps[1].check({ n: 5, d: 8 }).ok && b4.answer.steps[1].check({ n: 625, d: 1000 }).err === 'nichtvoll', '4) 62,5 % = 0,625 = 5/8');
  const m5 = G.make('fehler_finden', 2, { x: 800, dir: 'd2p', kind: 'eins', who: 0, o: 0 });
  ok(/0,08 sind 0,8 %/.test(m5.prompt) && m5.answer.steps[0].check({ id: 'f' }).ok && m5.answer.steps[1].check({ s: '8' }).ok && m5.answer.steps[1].check({ s: '0,8' }).ok === false, '5) Mia: „0,08 sind 0,8 %“ → falsch, 8 %');
  const c6 = G.make('nah_vergleich', 2, { f: [31, 50], B: 6200, Y: 6190, hA: 'dec', hB: 'pct', sw: 0 });
  ok(/0,62/.test(c6.prompt) && /61,9 %/.test(c6.prompt) && c6.check({ id: 'gt' }).ok && c6.check({ id: 'lt' }).err === 'vergleich', '6a) 0,62 > 61,9 %');
  const c7 = G.make('nah_ordnen', 2, { cards: [[61, 100, 'pct'], [6050, 10000, 'dec'], [3, 5, 'frac']], dir: 'asc' });
  ok(c7.answer.cards.map(c => c.label).join(' ') === '61 % 0,605 {3/5}' && c7.check({ order: [2, 1, 0] }).ok && c7.check({ order: [1, 0, 2] }).ok === false, '7) 3/5 < 0,605 < 61 %', c7.answer.cards);
  const d8 = G.make('rund_welche', 2, { k: 1, T: 47, mid: 3, trap: 0 });
  ok(d8.answer.options.map(o => o.label).join(' ') === '4,64 4,65 4,70 4,74 4,75' || d8.answer.options.map(o => o.label).join(' ') === '4,64 4,65 4,73 4,74 4,75', '8) options around 4,7', d8.answer.options);
  const d8b = G.make('rund_welche', 2, { k: 1, T: 47, mid: -1, trap: 0 }), lab = id => d8b.answer.options.find(o => o.id === id).label;
  ok(d8b.answer.correct.map(lab).join(' ') === '4,65 4,69 4,74' && d8b.check({ ids: d8b.answer.correct.slice() }).ok, '8) 4,65; 4,69; 4,74 round to 4,7', d8b.answer.correct.map(lab));
  const wrong8 = d8b.check({ ids: d8b.answer.correct.concat(['v4']) });
  ok(wrong8.err === 'runden' && /4,75/.test(wrong8.msg), '4,75 ticked → explained (→ 4,8)', wrong8.msg);
  const d9 = G.make('runden', 3, { int: 12, d: [4, 9, 6, 7], k: 3 });
  ok(d9.check({ s: '12,497' }).ok && d9.check({ s: '12,496' }).err === 'runden', '9) 12,4967 ≈ 12,497');
  const ch = G.make('runden', 2, { int: 4, d: [6, 4, 4, 9], k: 2 });
  ok(ch.check({ s: '4,64' }).ok && /direkt rechts/.test(ch.check({ s: '4,65' }).msg), 'chain rounding 4,6449 → 4,65 is explained');
  const cy = G.make('runden', 2, { int: 3, d: [9, 9, 6, 1], k: 2 });
  ok(cy.check({ s: '4,00' }).ok && cy.check({ s: '4' }).ok && /4,00/.test(cy.check({ s: '4' }).note || ''), '3,9961 ≈ 4,00 (4 accepted with a note)');
  const e10 = G.make('zwischen3', 2, { A: 3700, s: 100 }), es = e10.answer.steps;
  ok(es[0].check({ s: '0,371' }).ok && es[1].check({ s: '0,375' }).ok && es[2].check({ s: '0,3799' }).ok, '10) 0,371; 0,375; 0,3799 lie between 0,37 and 0,38');
  ok(es[2].check({ s: '0,375' }).err === 'arith' && es[2].check({ s: '0,38' }).err === 'stelle' && es[2].check({ s: '0,4' }).err === 'stelle', 'same number twice / border / outside');
  const mp = G.make('mitte_pruefen', 2, { n: 3, d: 8, a: 370, b: 380, o: 0 });
  ok(mp.check({ id: 'ok' }).ok && /Stimmt:/.test(mp.answer.options.find(o => o.id === 'ok').label), '„Genau in der Mitte zwischen 0,37 und 0,38 liegt 3/8“ – stimmt');
  ok(/Stimmt nicht/.test(G.make('mitte_pruefen', 2, { n: 3, d: 8, a: 370, b: 390, o: 0 }).answer.options.find(o => o.id === 'ok').label), 'between 0,37 and 0,39 the middle is 0,38 → stimmt nicht');
  // the whole sheet as a session, and one area
  const pr = new BB.Progress('lukas', W.localStorage);
  const s = BB.session.create(pr, { mode: 'pruefung', blueprint: BB.diag.SHEET }); let t, areas = '';
  while ((t = s.next())) { areas += t.area; ok(t.level >= 2, 'diagnosis at level ≥ 2', [t.gen, t.level]); s.done(t, RIGHT); }
  ok(areas === 'AABBBCCCDDEE', 'Kurzdiagnose: 12 tasks in the sheet order A A B B B C C C D D E E', areas);
  BB.diag.AREAS.forEach(a => { const q = BB.session.create(pr, { mode: 'ueben', gens: a.practice }); let n = 0, x; while ((x = q.next())) { n++; ok(a.practice.some(g => g[0] === x.gen) || x.followUp, 'area ' + a.id + ' practises its own task types', x.gen); q.done(x, RIGHT); } ok(n >= 8, 'area ' + a.id + ': 8 tasks', n); });
  ok(BB.session.BY_SKILL.runden && BB.model.skill('runden').unit === 'k3', 'new skill "runden" in Kapitel 3');
}

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
