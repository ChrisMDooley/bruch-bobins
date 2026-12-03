/*
 * gens-diag.js — "Kurzdiagnose: Bin ich bereit für den Gelingensnachweis?" (sheet of 3.12.2026)
 * Five areas A–E with the sheet's task types (original numbers, same ideas):
 *   A Stellenwerte & Prozent   40,05 % = 0,4005 (Null nicht übersehen) · Ziffer an einer Stelle, runden, als gemischte Zahl
 *   B Darstellungen wechseln   Bruch → Dezimalzahl & Prozent · Prozent → Dezimalzahl & gekürzter Bruch · Fehler finden ("0,08 sind 0,8 %")
 *   C Vergleichen & ordnen     nah beieinander, verschiedene Formen (0,62 ▢ 61,9 %; 61 %, 0,605, 3/5)
 *   D Runden                   Runden auf eine Stelle (12,4967 → 12,497) · welche Zahlen werden zu 4,7 gerundet?
 *   E Begründen                drei Zahlen zwischen 0,37 und 0,38 · "genau in der Mitte liegt 3/8" prüfen
 * Same generator contract as gens-core.js. BB.diag: the areas, the sheet blueprint and the practice mixes.
 */
(function (root) {
  'use strict';
  var F = root.BB.frac, D = root.BB.dec, G = root.BB.gens, K = root.BB.k3;
  var reg = G.reg, opt = G.opt, checkChoice = G.checkChoice, rot = G.rot;

  function M(n, d) { return F.make(n, d); }
  function fq(f) { return '{' + f.n + '/' + f.d + '}'; }
  function ds(f) { return D.str(f); }
  function E(err, msg, extra) { var r = { ok: false, err: err, msg: msg }; for (var k in extra || {}) r[k] = extra[k]; return r; }
  function decAns(value, o) { o = o || {}; return { type: 'dec', value: value, key: D.key(value, o.round), post: o.post || null, pre: null, periodic: false, round: o.round == null ? null : o.round, wrongKey: o.wrongKey || null }; }
  function readDec(inp) { return inp ? D.parse(inp.s, inp.per) : null; }
  function incDec() { return { incomplete: true, msg: 'Trage eine Zahl ein.' }; }
  function eqAny(g, list) { return list.some(function (x) { return x && F.eq(g, x); }); }
  function times(f, k) { return M(f.n * k, f.d); }
  function over(f, k) { return M(f.n, f.d * k); }
  function tt(k) { return M(k, 10000); }                                     // value in ten-thousandths
  var PLACE = ['Ganze', 'Zehntel', 'Hundertstel', 'Tausendstel'];
  var PLACE_AUF = ['auf Ganze', 'auf Zehntel', 'auf Hundertstel', 'auf Tausendstel'];
  var NAMES = ['Mia', 'Tom', 'Lea', 'Ben', 'Nuka', 'Ella'];
  // the "Null übersehen" number: 0,4005 → 0,405 (first 0 after the comma inside the digits removed)
  function dropZero(f) { var s = ds(f).split(','), d = s[1] || '', i = d.indexOf('0'); if (i < 0) return null; var p = D.parse(s[0] + ',' + d.slice(0, i) + d.slice(i + 1)); return p && !F.eq(p.f, f) ? p.f : null; }

  // ================================================================ A – Stellenwerte und Prozent

  reg({ id: 'pct_genau', skill: 'prozent', tags: ['convert', 'short'],
    params: function (level, R, want) {
      var vs = ['wahl', 'p2d', 'd2p'], v = want && vs.indexOf(want) >= 0 ? want : R.pick(vs), P;
      var pat = R.int(0, 3);
      if (pat === 0) P = R.int(1, 9) * 1000 + R.int(0, 9) * 100 + R.int(1, 9);            // 40,05 %
      else if (pat === 1) P = R.int(1, 9) * 100 + R.int(1, 9);                             // 7,05 %
      else if (pat === 2) P = R.int(1, 9) * 1000 + R.int(0, 9) * 100 + R.int(1, 9) * 10;   // 61,9 %
      else P = R.int(1, 9) * 1000 + R.int(1, 9) * 10 + R.int(1, 9);                         // 30,45 %
      return { v: v, P: P, o: R.int(0, 2) };
    },
    build: function (p) {
      var X = tt(p.P), ps = D.pct(X), xs = ds(X), dz = dropZero(X);
      var why = [ps + ' % heißt ' + ps + ' Hundertstel.', 'Rechne ' + ps + ' : 100. Jede Ziffer wird 100-mal kleiner und rückt *zwei* Stellen weiter nach rechts.', 'Schreibe es in die Stellenwerttafel – Nullen nicht vergessen!', ps + ' : 100 = …'];
      var sol = [ps + ' % = ' + ps + ' : 100 = [' + xs + ']', 'Prozent bedeutet Hundertstel.'];
      if (p.v === 'wahl') {
        var cands = [X, dz || over(X, 10), times(X, 10), times(X, 100)], seen = {}, list = [];
        cands.forEach(function (f, i) { var s = ds(f); if (!seen[s]) { seen[s] = 1; list.push({ f: f, id: ['ok', 'null', 'zehn', 'gleich'][i] }); } });
        list.sort(function (a, b) { return F.cmp(a.f, b.f); });
        var opts = list.map(function (x) { return opt(x.id, ds(x.f)); }), wr = {
          null: { err: dz ? 'nullen' : 'stelle', msg: dz ? 'Da fehlt eine *Null*! Schreibe ' + ps + ' : 100 in die Stellenwerttafel – Stelle für Stelle.' : 'Durch 100 rückt jede Ziffer um *zwei* Stellen – nicht um drei.' },
          zehn: { err: 'prozent', msg: 'Das wäre nur durch 10. Prozent heißt Hundertstel: durch *100*.' },
          gleich: { err: 'prozent', msg: 'Das ist ja dieselbe Zahl ohne %-Zeichen. Prozent heißt Hundertstel: ' + ps + ' : 100.' } };
        var reasons = rot([opt('ok', 'Prozent heißt Hundertstel: ' + ps + ' % = ' + ps + ' : 100 = ' + xs + '.'), opt('weg', 'Man lässt einfach das %-Zeichen weg.'), opt('eins', 'Man rückt das Komma um eine Stelle nach links.')], p.o);
        return { prompt: 'Welche Dezimalzahl steckt hinter [' + ps + ' %]?',
          answer: { type: 'steps', steps: [
            { label: 'Kreuze an:', answer: { type: 'choice', options: opts, correct: 'ok' }, check: function (inp) { return checkChoice('ok', inp, wr); } },
            { label: 'Begründe:', answer: { type: 'choice', options: reasons, correct: 'ok', long: true }, check: function (inp) { return checkChoice('ok', inp, {
              weg: { err: 'prozent', msg: 'Ohne %-Zeichen wäre es eine 100-mal so große Zahl. Prozent = Hundertstel.' },
              eins: { err: 'stelle', msg: 'Durch 100 heißt: jede Ziffer *zwei* Stellen weiter. Besser: Stellenwerttafel benutzen.' } }); } }] },
          check: function () { return { ok: true }; }, hints: why, solution: sol, why: 'komma' };
      }
      if (p.v === 'p2d') return { prompt: '[' + ps + ' %] als Dezimalzahl:', answer: decAns(X),
        check: function (inp) {
          var g = readDec(inp); if (!g) return incDec();
          if (F.eq(g.f, X)) return { ok: true };
          if (dz && F.eq(g.f, dz)) return E('nullen', 'Fast – aber eine *Null* ist verloren gegangen. Schreibe ' + ps + ' : 100 Stelle für Stelle in die Stellenwerttafel.');
          if (F.eq(g.f, times(X, 100))) return E('prozent', 'Das ist noch die Prozentzahl. Prozent heißt Hundertstel: durch 100.');
          if (eqAny(g.f, [times(X, 10), over(X, 10)])) return E('stelle', 'Die Ziffern stimmen, aber nicht die Stellen: durch 100 heißt *zwei* Stellen.');
          return E('prozent', ps + ' % = ' + ps + ' Hundertstel. Rechne ' + ps + ' : 100.');
        }, hints: why, solution: sol, why: 'komma' };
      return { prompt: '[' + xs + '] = ? %', answer: decAns(times(X, 100), { post: '%' }),
        check: function (inp) {
          var g = readDec(inp); if (!g) return incDec();
          var dzp = dropZero(times(X, 100));
          if (dzp && F.eq(g.f, dzp)) return E('nullen', 'Eine *Null* ist verloren gegangen. Mal 100: jede Ziffer rückt zwei Stellen nach links – die Null bleibt dabei.');
          return K.pctCheck(inp, X);
        },
        hints: ['Prozent heißt Hundertstel: mal 100.', 'Jede Ziffer rückt *zwei* Stellen nach links.', 'Nullen zwischen den Ziffern bleiben stehen!', xs + ' · 100 = …'], solution: [xs + ' = ' + xs + ' · 100 % = [' + ps + ' %]'], why: 'komma' };
    }
  });

  // "Die Zahl 2,416 ist gegeben": Ziffer an einer Stelle, runden, als gemischte Zahl vollständig gekürzt
  reg({ id: 'zahl_ganz', skill: 'stellen', tags: ['concept'],
    params: function (level, R) {
      var d = R.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3);
      if (R.chance(0.5)) { d.sort(); }                               // sometimes a "round up" case on purpose
      return { int: R.int(1, 9), d: d, ask: R.pick([1, 2, 2, 3]), rk: R.pick([1, 2, 2]) };
    },
    build: function (p) {
      var digits = p.d.join(''), num = p.int + ',' + digits, X = D.parse(num).f, red = F.reduce(X), frac = M(red.n - p.int * red.d, red.d);
      var dig = p.d[p.ask - 1], R0 = D.round(X, p.rk), T0 = D.trunc(X, p.rk);
      var tafel = { type: 'placetab', int: p.int, digits: p.d };
      return { prompt: 'Die Zahl [' + num + '] ist gegeben.', visual: null,
        answer: { type: 'steps', steps: [
          { label: 'An der *' + PLACE[p.ask] + '*stelle steht die Ziffer:', answer: { type: 'num', value: dig },
            check: function (inp) { return G.checkNum(dig, inp, [function (x) { var k = p.d.indexOf(x); if (k >= 0) return E('stelle', 'Die ' + x + ' steht an der ' + PLACE[k + 1] + 'stelle. Zähle nach dem Komma: Zehntel, Hundertstel, Tausendstel.'); if (x === p.int) return E('stelle', 'Das sind die Einer – vor dem Komma.'); return null; }]); } },
          { label: 'Gerundet ' + PLACE_AUF[p.rk] + ':  ' + num + ' ≈', answer: decAns(X, { round: p.rk }),
            check: function (inp) {
              var g = readDec(inp); if (!g) return incDec();
              if (F.eq(g.f, R0)) return g.places < p.rk ? { ok: true, note: 'Richtig! Man schreibt ' + D.str(R0, p.rk) + ' – so sieht man, dass ' + PLACE_AUF[p.rk] + ' gerundet ist.' } : { ok: true };
              if (F.eq(g.f, T0)) return E('runden', 'Abgeschnitten statt gerundet! Schau auf die Ziffer *direkt rechts* von der Rundungsstelle: ' + p.d[p.rk] + (p.d[p.rk] >= 5 ? ' → aufrunden.' : ' → abrunden.'));
              if (eqAny(g.f, [0, 1, 2, 3].filter(function (k) { return k !== p.rk; }).map(function (k) { return D.round(X, k); }))) return E('runden', 'Falsche Rundungsstelle: ' + PLACE_AUF[p.rk] + ' heißt ' + (p.rk === 1 ? '1 Stelle' : p.rk + ' Stellen') + ' nach dem Komma.');
              return E('runden', 'Rundungsstelle: ' + PLACE[p.rk] + '. Die Ziffer rechts daneben entscheidet: 0–4 abrunden, 5–9 aufrunden.');
            } },
          { label: 'Als gemischte Zahl, vollständig gekürzt:  ' + num + ' =', answer: { type: 'frac', whole: 'required', value: red, lowest: true },
            check: function (inp) {
              var f = G.readFrac(inp); if (!f) return { incomplete: true, msg: 'Trage Ganze, Zähler und Nenner ein.' }; if (f === 'zero') return G.ZERO;
              var part = M(inp.n || 0, inp.d || 1);
              if (F.eq(f, X)) {
                if (!inp.w) return E('mixed', 'Der Wert stimmt – aber gefragt ist eine *gemischte Zahl*: ' + p.int + ' Ganze und ein Bruch.');
                return F.isLowest(part) ? { ok: true } : E('nichtvoll', 'Der Wert stimmt! Jetzt noch *vollständig kürzen*.');
              }
              if (inp.w === p.int && F.eq(part, M(+digits, 100))) return E('stelle', digits + ' sind ' + (digits.length === 3 ? 'Tausendstel' : 'Hundertstel') + ' – also Nenner ' + (digits.length === 3 ? 1000 : 100) + '.');
              return E('arith', 'Schreibe zuerst: ' + num + ' = ' + p.int + ' Ganze und ' + digits + ' Tausendstel. Dann kürzen.');
            } }] },
        check: function () { return { ok: true }; },
        hints: ['Stellenwerttafel: E , z h t.', 'Rundungsstelle: ' + PLACE[p.rk] + ' – die Ziffer rechts daneben entscheidet.', num + ' = ' + p.int + ' {' + digits + '/1000}', 'Kürze {' + digits + '/1000} vollständig (ggT ' + F.gcd(+digits, 1000) + ').'],
        solution: [num + ' = ' + p.int + ' Einer + ' + p.d.map(function (x, i) { return x + ' ' + PLACE[i + 1]; }).join(' + '), PLACE[p.ask] + 'stelle: [' + dig + ']', num + ' ≈ [' + D.str(R0, p.rk) + ']', num + ' = {' + p.int + ' ' + digits + '/1000} = [{' + p.int + ' ' + frac.n + '/' + frac.d + '}]'],
        solutionVisual: tafel };
    }
  });

  // ================================================================ B – Darstellungen wechseln

  var ZUR = [625, 375, 125, 875, 350, 450, 640, 25, 75, 225, 120, 40, 150, 850, 560, 5, 325];
  reg({ id: 'pct_zurueck', skill: 'prozent', tags: ['convert'],
    params: function (level, R) { return { k: R.pick(ZUR) }; },
    build: function (p) {
      var X = M(p.k, 1000), v = F.reduce(X), ps = D.pct(X), xs = ds(X), ten = M(p.k / (p.k % 10 ? 1 : 10), p.k % 10 ? 1000 : 100);
      return { prompt: 'Gegeben sind [' + ps + ' %]. Gib die Dezimalzahl und einen vollständig gekürzten Bruch an.',
        answer: { type: 'steps', steps: [
          { label: 'Dezimalzahl:', answer: decAns(X), check: function (inp) {
            var g = readDec(inp); if (!g) return incDec();
            if (F.eq(g.f, X)) return { ok: true };
            if (F.eq(g.f, times(X, 100))) return E('prozent', 'Das ist noch die Prozentzahl: durch 100.');
            if (eqAny(g.f, [times(X, 10), over(X, 10)])) return E(F.cmp(X, M(1, 10)) < 0 ? 'nullen' : 'stelle', 'Durch 100 heißt: jede Ziffer *zwei* Stellen weiter nach rechts.');
            return E('prozent', ps + ' % = ' + ps + ' : 100.');
          } },
          { label: 'Bruch (vollständig gekürzt):', answer: { type: 'frac', whole: 'none', value: v, lowest: true, before: xs + ' =' }, check: function (inp) {
            var f = G.readFrac(inp); if (!f) return { incomplete: true, msg: 'Trage Zähler und Nenner ein.' }; if (f === 'zero') return G.ZERO;
            if (F.eq(f, v)) return F.isLowest(f) ? { ok: true } : E('nichtvoll', 'Der Wert stimmt (' + fq(f) + ')! Jetzt noch *vollständig kürzen*.');
            if (v.n !== v.d && F.eq(f, M(v.d, v.n))) return E('swap', 'Zähler und Nenner sind vertauscht.');
            if (eqAny(f, [times(X, 10), over(X, 10)])) return E('stelle', xs + ' hat ' + D.places(X) + ' Stellen nach dem Komma → Nenner ' + D.tenDen(X) + '.');
            return E('arith', 'Schreibe ' + xs + ' als Zehnerbruch: ' + fq(ten) + '. Dann kürzen.');
          } }] },
        check: function () { return { ok: true }; },
        hints: ['Prozent heißt Hundertstel: ' + ps + ' : 100.', ps + ' % = ' + xs, xs + ' = ' + fq(ten), 'Kürze ' + fq(ten) + ' so lange, bis es nicht mehr geht (ggT ' + F.gcd(ten.n, ten.d) + ').'],
        solution: [ps + ' % = [' + xs + ']', xs + ' = ' + fq(ten) + ' = [' + fq(v) + ']'] };
    }
  });

  // "Mia schreibt: 0,08 sind 0,8 %." richtig oder falsch? verbessern / begründen
  var CLAIMS = [
    // [value in ten-thousandths, direction, kind]  kind: ok | eins (one place only) | null (zero lost) | gleich (no change)
    [800, 'd2p', 'eins'], [800, 'd2p', 'ok'], [5000, 'd2p', 'eins'], [1250, 'd2p', 'eins'], [1250, 'd2p', 'ok'], [700, 'd2p', 'eins'], [4005, 'd2p', 'null'],
    [300, 'p2d', 'eins'], [300, 'p2d', 'ok'], [4500, 'p2d', 'ok'], [600, 'p2d', 'eins'], [3750, 'p2d', 'ok'], [12000, 'd2p', 'ok'], [2000, 'p2d', 'gleich'], [500, 'p2d', 'eins']];
  reg({ id: 'fehler_finden', skill: 'dz_warum', tags: ['why', 'short'],
    params: function (level, R) { var c = R.pick(CLAIMS); return { x: c[0], dir: c[1], kind: c[2], who: R.int(0, NAMES.length - 1), o: R.int(0, 2) }; },
    build: function (p) {
      var X = tt(p.x), P = times(X, 100), xs = ds(X), ps = D.pct(X), wrongV;
      if (p.kind === 'ok') wrongV = null;
      else if (p.dir === 'd2p') wrongV = p.kind === 'eins' ? times(X, 10) : p.kind === 'null' ? dropZero(P) : X;
      else wrongV = p.kind === 'eins' ? over(P, 10) : P;                // "3 % = 0,3"  /  "20 % = 20"
      var claim = p.dir === 'd2p' ? xs + ' sind ' + (wrongV ? ds(wrongV) : ps) + ' %' : ps + ' % sind ' + (wrongV ? ds(wrongV) : xs);
      var who = NAMES[p.who], right = !wrongV;
      var s1 = { label: '„' + claim + '.“  Das ist …', answer: { type: 'choice', options: [opt('r', 'richtig'), opt('f', 'falsch')], correct: right ? 'r' : 'f' },
        check: function (inp) { return checkChoice(right ? 'r' : 'f', inp, right ? { f: { err: 'prozent', msg: 'Rechne nach: ' + xs + ' · 100 = ' + ps + '. Stimmt das mit ' + who + 's Zahl überein?' } } : { r: { err: p.kind === 'null' ? 'nullen' : 'prozent', msg: 'Rechne nach: Prozent heißt Hundertstel. ' + (p.dir === 'd2p' ? xs + ' · 100 = ?' : ps + ' : 100 = ?') } }); } };
      var s2 = right
        ? { label: 'Begründe:', answer: { type: 'choice', long: true, correct: 'ok', options: rot([opt('ok', 'Prozent heißt Hundertstel: ' + xs + ' = ' + ps + ' Hundertstel = ' + ps + ' %.'), opt('b0', 'Man muss nur das Komma weglassen.'), opt('b1', 'Weil Prozentzahlen immer größer sind.')], p.o) },
            check: function (inp) { return checkChoice('ok', inp, { b0: { err: 'reason', msg: 'Das klappt nur zufällig manchmal. Der Grund: Prozent = Hundertstel, also mal 100.' }, b1: { err: 'reason', msg: 'Die Zahl ist gleich groß, nur anders geschrieben. Grund: Prozent = Hundertstel.' } }); } }
        : { label: 'Verbessere:  ' + (p.dir === 'd2p' ? xs + ' = ? %' : ps + ' % = ?'), answer: p.dir === 'd2p' ? decAns(P, { post: '%' }) : decAns(X),
            check: p.dir === 'd2p' ? function (inp) { return K.pctCheck(inp, X); } : function (inp) {
              var g = readDec(inp); if (!g) return incDec();
              if (F.eq(g.f, X)) return { ok: true };
              if (wrongV && F.eq(g.f, wrongV)) return E('prozent', 'Das ist genau der Fehler von ' + who + '. Prozent heißt Hundertstel: ' + ps + ' : 100.');
              return E('prozent', ps + ' % = ' + ps + ' Hundertstel = ' + ps + ' : 100.');
            } };
      return { prompt: who + ' schreibt: „' + claim + '.“', answer: { type: 'steps', steps: [s1, s2] }, check: function () { return { ok: true }; },
        hints: ['Prozent heißt Hundertstel.', p.dir === 'd2p' ? 'Dezimalzahl → Prozent: mal 100.' : 'Prozent → Dezimalzahl: durch 100.', 'Jede Ziffer rückt *zwei* Stellen – nicht nur eine.', xs + ' = ' + ps + ' %'],
        solution: [right ? 'Richtig: ' + xs + ' = ' + ps + ' %. Prozent heißt Hundertstel.' : 'Falsch: ' + xs + ' = [' + ps + ' %]. ' + (p.kind === 'eins' ? who + ' hat nur eine Stelle statt zwei berücksichtigt.' : p.kind === 'null' ? 'Die Null ist verloren gegangen.' : 'Bei Prozent wird mal 100 (bzw. durch 100) gerechnet.')] };
    }
  });

  // ================================================================ C – Vergleichen und ordnen (nah beieinander)

  var TERM = [[7, 10], [3, 5], [5, 8], [3, 4], [2, 5], [9, 20], [13, 25], [3, 8], [7, 8], [1, 8], [17, 20], [1, 4], [4, 5], [11, 20], [31, 50], [3, 20], [1, 2], [9, 25]];
  function label(f, how) { return how === 'pct' ? D.pct(f) + ' %' : how === 'frac' ? fq(f) : ds(f); }
  reg({ id: 'nah_vergleich', skill: 'dvergleich', tags: ['convert', 'short'],
    params: function (level, R) {
      var f = R.pick(TERM), B = f[0] * 10000 / f[1], useFrac = R.chance(0.5);
      var delta = R.pick([-100, -10, 10, 100, 0, -50, 50]);
      if (B + delta <= 0) delta = -delta;
      var hA = useFrac ? 'frac' : R.pick(['dec', 'pct']), hB = hA === 'dec' ? 'pct' : hA === 'pct' ? 'dec' : R.pick(['dec', 'pct']);
      return { f: f, B: B, Y: B + delta, hA: hA, hB: hB, sw: R.int(0, 1) };
    },
    build: function (p) {
      var A = p.hA === 'frac' ? M(p.f[0], p.f[1]) : tt(p.B), Bv = tt(p.Y), la = label(A, p.hA), lb = label(Bv, p.hB);
      if (p.sw) { var t = A; A = Bv; Bv = t; var tl = la; la = lb; lb = tl; }
      var c = F.cmp(A, Bv), corr = c < 0 ? 'lt' : c > 0 ? 'gt' : 'eq', sym = c < 0 ? '<' : c > 0 ? '>' : '=';
      var L = Math.max(D.places(A), D.places(Bv), 1), da = D.str(A, L), db = D.str(Bv, L);
      var wr = {}; ['lt', 'gt', 'eq'].forEach(function (id) { if (id !== corr) wr[id] = { err: 'vergleich', msg: 'Bringe beide zuerst in *dieselbe Form*: ' + la + ' = ' + ds(A) + ' und ' + lb + ' = ' + ds(Bv) + '. Dann Stelle für Stelle vergleichen – nicht nur die sichtbaren Ziffern.' }; });
      return { prompt: 'Setze <, > oder = ein:   [' + la + ']  ▢  [' + lb + ']', answer: { type: 'choice', options: [opt('lt', '<'), opt('gt', '>'), opt('eq', '=')], correct: corr, signs: true },
        check: function (inp) { return checkChoice(corr, inp, wr); },
        hints: ['Vorsicht: Nicht die sichtbaren Ziffern vergleichen!', 'Wandle beide in Dezimalzahlen um.', la + ' = ' + ds(A) + ',  ' + lb + ' = ' + ds(Bv), 'Gleich viele Stellen: ' + da + ' und ' + db + '.'],
        solution: [la + ' = ' + da + ',  ' + lb + ' = ' + db, '[' + la + ' ' + sym + ' ' + lb + ']'],
        demo: { type: 'numline', max: 1, ticks: [10, 100], marks: [{ n: A.n, d: A.d, col: 0, text: la }, { n: Bv.n, d: Bv.d, col: 1, text: lb, below: true }] }, why: 'laenger' };
    }
  });
  reg({ id: 'nah_ordnen', skill: 'dvergleich', tags: ['concept', 'challenge'],
    params: function (level, R) {
      var f = R.pick(TERM), B = f[0] * 10000 / f[1], n = level >= 3 ? 4 : 3;
      var offs = R.shuffle([50, 100, -50, -100, 10, 150].filter(function (o) { return B + o > 0 && B + o < 10000; })).slice(0, n - 1);
      var forms = R.shuffle(['dec', 'pct', 'dec', 'pct']);
      var cards = [[f[0], f[1], 'frac']].concat(offs.map(function (o, i) { return [B + o, 10000, forms[i]]; }));
      return { cards: R.shuffle(cards), dir: R.chance(0.7) ? 'asc' : 'desc' };
    },
    build: function (p) { return G.byId.dez_ordnen.build({ cards: p.cards, dir: p.dir }); }
  });

  // ================================================================ D – Runden

  reg({ id: 'runden', skill: 'runden', tags: ['convert', 'short'],
    params: function (level, R) {
      var k = level === 1 ? R.pick([1, 2]) : R.pick([1, 2, 3, 3, 0]);
      var d = [R.int(0, 9), R.int(0, 9), R.int(0, 9), R.int(1, 9)], kind = R.pick(['up', 'down', 'carry', 'chain', 'up']);
      if (k === 0) { d[0] = kind === 'down' ? R.int(0, 4) : R.int(5, 9); }
      else if (kind === 'up') d[k] = R.int(5, 9);
      else if (kind === 'down') d[k] = R.int(0, 4);
      else if (kind === 'carry') { for (var i = 0; i < k; i++) d[i] = 9; d[k] = R.int(5, 9); }
      else if (kind === 'chain' && k < 3) { d[k] = 4; d[k + 1] = R.int(5, 9); }
      return { int: R.int(0, level >= 3 ? 19 : 9), d: d, k: k };
    },
    build: function (p) {
      var num = p.int + ',' + p.d.join(''), X = D.parse(num).f, k = p.k, R0 = D.round(X, k), T0 = D.trunc(X, k), next = p.d[k];
      var chain = X; for (var j = 3; j >= k; j--) chain = D.round(chain, j);
      var place = k === 0 ? 'Einerstelle' : PLACE[k] + 'stelle';
      return { prompt: 'Runde [' + num + '] ' + PLACE_AUF[k] + '.', answer: decAns(X, { round: k }),
        check: function (inp) {
          var g = readDec(inp); if (!g) return incDec();
          if (F.eq(g.f, R0)) return g.places < k ? { ok: true, note: 'Richtig! Man schreibt ' + D.str(R0, k) + ' – die Nullen zeigen, dass ' + PLACE_AUF[k] + ' gerundet ist.' } : { ok: true };
          if (!F.eq(chain, R0) && F.eq(g.f, chain)) return E('runden', 'Nicht von hinten Schritt für Schritt runden! Nur die Ziffer *direkt rechts* von der Rundungsstelle entscheidet: ' + next + ' → ' + (next >= 5 ? 'aufrunden.' : 'abrunden.'));
          if (F.eq(g.f, T0)) return E('runden', 'Abgeschnitten statt gerundet! Rechts neben der ' + place + ' steht eine ' + next + ' → aufrunden.');
          if (eqAny(g.f, [0, 1, 2, 3].filter(function (x) { return x !== k; }).map(function (x) { return D.round(X, x); }))) return E('runden', 'Falsche Rundungsstelle: ' + PLACE_AUF[k] + (k ? ' heißt ' + k + (k === 1 ? ' Stelle' : ' Stellen') + ' nach dem Komma.' : ' heißt: keine Stelle nach dem Komma.'));
          if (p.d.slice(0, k).every(function (x) { return x === 9; }) && next >= 5 && k > 0) return E('runden', 'Achtung beim Aufrunden über die 9: aus 9 + 1 wird 10 – die Stelle davor erhöht sich auch.');
          return E('runden', 'Rundungsstelle: ' + place + '. Schau nur auf die Ziffer rechts daneben: 0–4 abrunden, 5–9 aufrunden.');
        },
        hints: ['Markiere die Rundungsstelle: die ' + place + '.', 'Schau auf die Ziffer *direkt rechts* daneben: ' + next + '.', next >= 5 ? '5, 6, 7, 8, 9 → aufrunden: die Rundungsstelle wird um 1 größer.' : '0, 1, 2, 3, 4 → abrunden: die Rundungsstelle bleibt.', 'Alles rechts von der Rundungsstelle fällt weg.'],
        solution: [num + ' – Rundungsstelle: ' + place + ', rechts daneben eine ' + next + ' → ' + (next >= 5 ? 'aufrunden' : 'abrunden'), num + ' ≈ [' + D.str(R0, k) + ']'], why: 'runden' };
    }
  });
  reg({ id: 'rund_welche', skill: 'runden', tags: ['concept'],
    params: function (level, R) {
      var k = level === 1 ? 1 : R.pick([1, 1, 2, 0]);
      var T = k === 0 ? R.int(2, 9) : k === 1 ? R.int(11, 99) : R.int(101, 999);     // target in units of the place (4,7 → 47 Zehntel)
      if (T % 10 === 0) T += 3;
      var mid = R.pick([-4, -3, -2, -1, 1, 2, 3]), trap = k >= 1 && R.chance(0.35);
      return { k: k, T: T, mid: mid, trap: trap ? 1 : 0 };
    },
    build: function (p) {
      var k = p.k, u = D.pow10(k + 1), c = p.T * 10;                // candidates in units of the next place
      var vals = [c - 6, c - 5, c + p.mid, c + 4, c + 5];
      var target = M(p.T, D.pow10(k)), ts = D.str(target, k);
      var list = vals.map(function (v, i) { return { f: M(v, u), id: 'v' + i }; });
      if (p.trap) { var tv = D.parse(ts.replace(/,(\d)$/, ',0$1')); if (tv && !F.eq(D.round(tv.f, k), target) && !list.some(function (x) { return F.eq(x.f, tv.f); })) list[2] = { f: tv.f, id: 'v2' }; }
      list.sort(function (a, b) { return F.cmp(a.f, b.f); });
      var corr = list.filter(function (x) { return F.eq(D.round(x.f, k), target); }).map(function (x) { return x.id; });
      var opts = list.map(function (x) { return opt(x.id, D.str(x.f, k + 1)); });
      var byId = {}; list.forEach(function (x) { byId[x.id] = x; });
      return { prompt: 'Welche Zahlen werden ' + PLACE_AUF[k] + ' zu [' + ts + '] gerundet?', sub: 'Kreuze *alle* passenden an.',
        answer: { type: 'choice', multi: true, options: opts, correct: corr },
        check: function (inp) {
          var ids = (inp && inp.ids) || []; if (!ids.length) return { incomplete: true, msg: 'Tippe alle passenden Zahlen an.' };
          var extra = ids.filter(function (id) { return corr.indexOf(id) < 0; }), miss = corr.filter(function (id) { return ids.indexOf(id) < 0; });
          if (!extra.length && !miss.length) return { ok: true };
          var x = extra.length ? byId[extra[0]] : byId[miss[0]], r = D.round(x.f, k), last = D.str(x.f, k + 1).slice(-1);
          return E('runden', D.str(x.f, k + 1) + ' → ' + D.str(r, k) + ': rechts von der ' + (k ? PLACE[k] : 'Einer') + 'stelle steht eine ' + last + (+last >= 5 ? ' → aufrunden.' : ' → abrunden.') + (extra.length ? ' Diese Zahl passt also *nicht*.' : ' Diese Zahl *passt* also.'));
        },
        hints: ['Runde jede Zahl einzeln ' + PLACE_AUF[k] + '.', 'Schau jeweils nur auf die Ziffer *rechts* von der Rundungsstelle.', '0–4 → abrunden, 5–9 → aufrunden.', 'Zu ' + ts + ' werden alle Zahlen von ' + D.str(M(c - 5, u), k + 1) + ' bis knapp unter ' + D.str(M(c + 5, u), k + 1) + ' gerundet.'],
        solution: list.map(function (x) { return D.str(x.f, k + 1) + ' → ' + D.str(D.round(x.f, k), k) + (corr.indexOf(x.id) >= 0 ? ' ✓' : ' ✗'); }), why: 'runden' };
    }
  });

  // ================================================================ E – Erklären und begründen

  reg({ id: 'zwischen3', skill: 'nachbar', tags: ['concept'],
    params: function (level, R) {
      var step = level === 1 ? R.pick([1000, 100]) : level === 2 ? 100 : R.pick([100, 10]);
      var A = step === 1000 ? R.int(1, 39) * 1000 : step === 100 ? R.int(1, 98) * 100 : R.int(10, 998) * 10;
      return { A: A, s: step };
    },
    build: function (p) {
      var A = tt(p.A), B = tt(p.A + p.s), as = ds(A), bs = ds(B), got = [], pl = D.places(B) + 1;
      var keys = [p.A + p.s / 10, p.A + p.s / 2, p.A + p.s - 1].map(tt);
      function chk(i) {
        return function (inp) {
          var g = readDec(inp); if (!g) return incDec();
          if (F.eq(g.f, A) || F.eq(g.f, B)) return E('stelle', 'Das ist eine *Grenze*. Gesucht ist eine Zahl, die *dazwischen* liegt.');
          if (F.cmp(g.f, A) < 0 || F.cmp(g.f, B) > 0) return E('stelle', 'Die liegt nicht dazwischen. Hänge eine Null an: ' + D.str(A, pl) + ' und ' + D.str(B, pl) + ' – dazwischen ist Platz!');
          if (got.some(function (x, j) { return j !== i && x && F.eq(x, g.f); })) return E('arith', 'Diese Zahl hast du schon – nimm eine andere.');
          got[i] = g.f; return { ok: true };
        };
      }
      var steps = [0, 1, 2].map(function (i) { return { label: (i + 1) + '. Zahl:', answer: decAns(keys[i], { wrongKey: { s: bs, per: '' } }), check: chk(i) }; });
      return { prompt: 'Nenne *drei* Zahlen, die zwischen [' + as + '] und [' + bs + '] liegen.',
        answer: { type: 'steps', steps: steps }, check: function () { return { ok: true }; },
        hints: ['Zwischen ' + as + ' und ' + bs + ' scheint kein Platz – doch!', 'Hänge eine Null an: ' + D.str(A, pl) + ' und ' + D.str(B, pl) + '.', 'Jetzt siehst du Zahlen dazwischen: ' + D.str(tt(p.A + p.s / 10), pl) + ', …', 'Du kannst auch noch mehr Stellen anhängen: ' + ds(keys[2]) + ' liegt auch dazwischen.'],
        solution: ['Zum Beispiel: [' + keys.map(ds).join('; ') + ']', 'Mit einer Null mehr: ' + D.str(A, pl) + ' < … < ' + D.str(B, pl)],
        solutionVisual: { type: 'numline', max: 1, ticks: [10, 100], marks: [{ n: A.n, d: A.d, col: 0, text: as }, { n: B.n, d: B.d, col: 1, text: bs, below: true }] } };
    }
  });

  // "Genau in der Mitte zwischen 0,37 und 0,38 liegt der Bruch 3/8!" – prüfen
  var MITTE = [[3, 8, 370, 380], [1, 8, 120, 130], [5, 8, 620, 630], [7, 8, 870, 880], [1, 4, 200, 300], [3, 4, 700, 800], [1, 2, 400, 600], [3, 40, 70, 80], [9, 40, 220, 230], [3, 5, 550, 650],
               [3, 8, 370, 390], [3, 8, 380, 390], [5, 8, 600, 700], [1, 8, 100, 200], [3, 4, 700, 900], [7, 8, 870, 890], [2, 5, 350, 400], [1, 4, 240, 260], [5, 8, 610, 620]];
  reg({ id: 'mitte_pruefen', skill: 'dz_warum', tags: ['why'],
    params: function (level, R) { var m = R.pick(MITTE); return { n: m[0], d: m[1], a: m[2], b: m[3], o: R.int(0, 2) }; },
    build: function (p) {
      var f = M(p.n, p.d), A = M(p.a, 1000), B = M(p.b, 1000), mid = M(p.a + p.b, 2000), fs = ds(f), ok = F.eq(f, mid);
      var inside = F.cmp(f, A) > 0 && F.cmp(f, B) < 0, pl = Math.max(D.places(f), D.places(mid));
      var okText = ok ? 'Stimmt: ' + fq(f) + ' = ' + fs + ', und ' + fs + ' liegt genau in der Mitte zwischen ' + D.str(A, pl) + ' und ' + D.str(B, pl) + '.'
                      : 'Stimmt nicht: ' + fq(f) + ' = ' + fs + ', aber die Mitte zwischen ' + ds(A) + ' und ' + ds(B) + ' ist ' + ds(mid) + '.';
      var bad1 = ok ? ['Stimmt nicht: ' + fq(f) + ' = 0,' + p.n + p.d + ' – das liegt gar nicht dazwischen.', 'Zähler und Nenner darf man nicht hintereinander schreiben: ' + fq(f) + ' = ' + p.n + ' : ' + p.d + ' = ' + fs + '.']
                    : inside ? ['Stimmt: ' + fq(f) + ' liegt ja zwischen ' + ds(A) + ' und ' + ds(B) + '.', 'Dazwischen ist nicht dasselbe wie *genau in der Mitte*. Die Mitte ist ' + ds(mid) + '.']
                             : ['Stimmt: ' + fq(f) + ' liegt in der Nähe von ' + ds(A) + ' und ' + ds(B) + '.', fq(f) + ' = ' + fs + ' liegt nicht einmal zwischen ' + ds(A) + ' und ' + ds(B) + '.'];
      var bad2 = ['Das kann man nicht prüfen – Brüche und Dezimalzahlen kann man nicht vergleichen.', 'Doch: Wandle den Bruch in eine Dezimalzahl um. ' + fq(f) + ' = ' + fs + '.'];
      var opts = rot([opt('ok', okText), opt('b0', bad1[0]), opt('b1', bad2[0])], p.o), wr = { b0: { err: 'reason', msg: bad1[1] }, b1: { err: 'reason', msg: bad2[1] } };
      return { prompt: '🤔 Prüfe: „Genau in der Mitte zwischen [' + ds(A) + '] und [' + ds(B) + '] liegt der Bruch ' + fq(f) + '!“',
        answer: { type: 'choice', options: opts, correct: 'ok', long: true }, check: function (inp) { return checkChoice('ok', inp, wr); },
        hints: ['Wandle ' + fq(f) + ' in eine Dezimalzahl um.', fq(f) + ' = ' + fs + '.', 'Wo ist die Mitte? Hänge Nullen an: ' + D.str(A, pl) + ' … ' + D.str(B, pl) + '.', 'Die Mitte ist ' + ds(mid) + '. Ist das dieselbe Zahl wie ' + fs + '?'],
        solution: [fq(f) + ' = ' + fs + ';  Mitte von ' + ds(A) + ' und ' + ds(B) + ' = ' + ds(mid), ok ? '*Stimmt.*' : '*Stimmt nicht.*'],
        solutionVisual: { type: 'numline', max: 1, ticks: [10, 100], marks: [{ n: f.n, d: f.d, col: 0, text: fq(f).replace(/[{}]/g, '') + ' = ' + fs }, { n: mid.n, d: mid.d, col: 1, text: 'Mitte ' + ds(mid), below: true }] } };
    }
  });

  // ================================================================ the five areas, the sheet, the practice mixes
  var AREAS = [
    { id: 'A', title: 'Stellenwerte & Prozent', icon: '🔢', check: 'Ich erkenne z, h, t und verschiebe nicht nur das Komma.',
      practice: [['pct_genau', 'wahl'], ['pct_genau', 'p2d'], ['pct_genau', 'd2p'], ['zahl_ganz'], ['stellenwert', 'wert'], ['stellenwert', 'tafel'], ['prozent', 'p2d']] },
    { id: 'B', title: 'Darstellungen wechseln', icon: '🔁', check: 'Ich kann Bruch, Dezimalzahl und Prozent vernetzen.',
      practice: [['bruch2dez'], ['pct_zurueck'], ['fehler_finden'], ['dez2bruch'], ['merk', 'f2p'], ['prozent', 'b2p'], ['fehler_finden']] },
    { id: 'C', title: 'Vergleichen & ordnen', icon: '🆚', check: 'Ich bringe Zahlen zuerst in vergleichbare Formen.',
      practice: [['nah_vergleich'], ['nah_vergleich'], ['nah_ordnen'], ['dez_vergleich', 'mix'], ['dez_ordnen']] },
    { id: 'D', title: 'Runden', icon: '🎯', check: 'Ich kenne die Rundungsstelle und prüfe die nächste Ziffer.',
      practice: [['runden'], ['runden'], ['rund_welche'], ['runden'], ['rund_welche']] },
    { id: 'E', title: 'Erklären & begründen', icon: '💬', check: 'Ich kann Fehler erklären, nicht nur das Ergebnis nennen.',
      practice: [['zwischen3'], ['mitte_pruefen'], ['fehler_finden'], ['nachbar', 'mitte'], ['warum3']] }];
  // like the sheet: 1 · 2 | 3 · 4 · 5 | 6a · 6b · 7 | 8 · 9 | 10 (+ Mitte prüfen)
  var SHEET = [['pct_genau', 'A', 'wahl'], ['zahl_ganz', 'A'], ['bruch2dez', 'B', null, { lv: 3 }], ['pct_zurueck', 'B'], ['fehler_finden', 'B'],
               ['nah_vergleich', 'C'], ['nah_vergleich', 'C'], ['nah_ordnen', 'C'], ['rund_welche', 'D'], ['runden', 'D'], ['zwischen3', 'E'], ['mitte_pruefen', 'E']];
  root.BB.diag = { AREAS: AREAS, SHEET: SHEET, byId: AREAS.reduce(function (m, a) { m[a.id] = a; return m; }, {}) };
})(typeof window !== 'undefined' ? window : globalThis);
