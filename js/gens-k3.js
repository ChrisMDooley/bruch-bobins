/*
 * gens-k3.js — Kapitel 3: Brüche, Dezimalzahlen und Prozente (Gelingensnachweis 4.12.2026).
 * From Lukas's material: Stellenwerte, Nachbarzahlen & in Schritten zählen, Zahlenstrahl, Bruch → Dezimalzahl
 * durch Erweitern/Kürzen auf eine Stufenzahl (10, 100, 1000) und durch Division (bis zur 5. Stelle rechnen,
 * auf die 4. runden; Prozent mit 2 Stellen), periodische Zahlen (Strich über der Periode), Prozente,
 * Merkzahlen in beide Richtungen, vergleichen und ordnen (auch gemischt: Bruch, Dezimalzahl, Prozent).
 *
 * Same contract as gens-core.js: params(level, R, want) → p, build(p) → task (deterministic).
 * Exact arithmetic only (frac.js, dec.js). New answer type 'dec': {value, key {s, per}, post, pre, periodic}.
 * Markup ⟨5⟩ = Periode (drawn with a bar, read as "Periode 5").
 */
(function (root) {
  'use strict';
  var F = root.BB.frac, T = root.BB.text, D = root.BB.dec, G = root.BB.gens;
  var reg = G.reg, opt = G.opt, checkChoice = G.checkChoice, rot = G.rot;

  // ---------------------------------------------------------------- helpers
  function fq(f) { return '{' + f.n + '/' + f.d + '}'; }
  function fr(f) { return f.d === 1 ? String(f.n) : f.n > f.d && f.n % f.d ? '{' + Math.floor(f.n / f.d) + ' ' + f.n % f.d + '/' + f.d + '}' : fq(f); }
  function E(err, msg, extra) { var r = { ok: false, err: err, msg: msg }; for (var k in extra || {}) r[k] = extra[k]; return r; }
  function ds(f) { return D.str(f); }                       // terminating decimal "0,375"
  function dp(f) { return D.per(f); }                       // with Periode markup "0,2⟨5⟩"
  function pc(f) { return D.pct(f) + ' %'; }                // "37,5 %", "≈" added by callers for rounded ones
  function pcx(f) { return (D.isTerm(D.times100(f)) ? '' : '≈ ') + pc(f); }
  function M(n, d) { return F.make(n, d); }
  function th(k) { return M(k, 1000); }                     // value in thousandths
  function word(d) { return T.denomWord(d); }
  var SIGNS = [opt('lt', '<'), opt('gt', '>'), opt('eq', '=')];
  function signId(c) { return c < 0 ? 'lt' : c > 0 ? 'gt' : 'eq'; }
  function sym(c) { return c < 0 ? '<' : c > 0 ? '>' : '='; }
  function range(n) { var a = []; for (var i = 0; i < n; i++) a.push(i); return a; }

  // answer spec for a decimal (or percent) input
  function decAns(value, o) {
    o = o || {};
    var a = { type: 'dec', value: value, key: D.key(value, o.round), post: o.post || null, pre: o.pre || null, periodic: !!o.periodic, round: o.round == null ? null : o.round };
    if (o.alt) a.alt = o.alt;
    return a;
  }
  function readDec(inp) { return inp ? D.parse(inp.s, inp.per) : null; }
  function incDec(per) { return { incomplete: true, msg: per ? 'Trage die Zahl ein (und die Periode, wenn es eine gibt).' : 'Trage eine Zahl ein.' }; }
  // a value given as decimal digits: "0,"+n+d  /  n+","+d   (3/4 → 0,34 or 3,4)
  function asDigits(f0) { var a = D.parse('0,' + f0.n + '' + f0.d), b = D.parse(f0.n + ',' + f0.d); return [a && a.f, b && b.f].filter(Boolean); }
  function eqAny(g, list) { return list.some(function (x) { return x && F.eq(g, x); }); }
  function times(f, k) { return M(f.n * k, f.d); }
  function over(f, k) { return M(f.n, f.d * k); }

  // Usual wrong decimals for a value v (optionally from fraction f0): Stellenwert, vergessene Null, Ziffern.
  function decErr(g, v, f0, what) {
    var s = D.isTerm(v) ? ds(v) : '';
    if (f0 && eqAny(g, asDigits(f0)) && !F.eq(g, v)) return E('ziffern', 'Zähler und Nenner darf man nicht einfach hintereinander schreiben! ' + fq(f0) + ' bedeutet ' + f0.n + ' : ' + f0.d + '.');
    if (F.eq(g, times(v, 10)) && /^0,0/.test(s)) return E('nullen', 'Achte auf die *Null*: ' + (what || 'Die Zahl') + ' hat keine Zehntel. Welche Stelle ist zuerst besetzt?');
    if (F.eq(g, times(v, 10)) || F.eq(g, over(v, 10)) || F.eq(g, times(v, 100)) || F.eq(g, over(v, 100))) return E('stelle', 'Die Ziffern stimmen, aber sie stehen an der falschen *Stelle*. Denk an die Stellenwerttafel: Zehntel, Hundertstel, Tausendstel.');
    return null;
  }
  function placeName(k) { return ['Einer', 'Zehntel', 'Hundertstel', 'Tausendstel', 'Zehntausendstel'][k]; }

  // ================================================================ O – Stellenwerte

  var PLACES = ['Zehntel', 'Hundertstel', 'Tausendstel'];
  reg({ id: 'stellenwert', skill: 'stellen', tags: ['concept', 'short'],
    params: function (level, R, want) {
      var vs = level === 1 ? ['ziffer', 'name', 'tafel'] : level === 2 ? ['ziffer', 'name', 'tafel', 'wert', 'zerlegen'] : ['name', 'tafel', 'wert', 'zerlegen', 'zerlegen'];
      var v = want && vs.indexOf(want) >= 0 ? want : R.pick(vs);
      var dig = R.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);                       // distinct digits, no 0; the whole part uses others
      var int = (level === 3 && R.chance(0.4) ? dig[4] * 10 : 0) + (R.chance(0.5) ? 0 : dig[3]);
      var zeros = v === 'tafel' || v === 'zerlegen' ? (level === 1 ? 0 : R.int(0, 1)) : 0;
      return { v: v, int: int, d: dig.slice(0, 3), z: zeros ? R.int(0, 1) : -1, ask: R.int(0, 2), o: R.int(0, 3) };
    },
    build: function (p) {
      var dg = p.d.slice(); if (p.z >= 0) dg[p.z] = 0;
      var digits = dg.join(''), num = p.int + ',' + digits, val = D.parse(num).f;
      var pos = p.ask, digit = dg[pos], NAME = PLACES[pos];
      var tafel = { type: 'placetab', int: p.int, digits: dg };
      if (p.v === 'ziffer') {
        return { prompt: 'Welche Ziffer steht in [' + num + '] an der *' + NAME + '*stelle?', answer: { type: 'num', value: digit },
          check: function (inp) { return G.checkNum(digit, inp, [function (x) { var k = dg.indexOf(x); if (k >= 0) return E('stelle', 'Die ' + x + ' steht an der *' + PLACES[k] + '*stelle. Zähle nach dem Komma: 1. Stelle Zehntel, 2. Hundertstel, 3. Tausendstel.'); if (x === p.int % 10) return E('stelle', 'Das ist die Einerstelle (vor dem Komma). Gesucht ist eine Stelle *nach* dem Komma.'); return null; }]); },
          hints: ['Zähle die Stellen *nach* dem Komma.', '1. Stelle nach dem Komma: Zehntel · 2.: Hundertstel · 3.: Tausendstel.', 'Die ' + NAME + ' sind die ' + (pos + 1) + '. Stelle nach dem Komma.', 'Schau in die Stellenwerttafel.'],
          solution: [num + ': ' + dg.map(function (x, i) { return x + ' ' + PLACES[i]; }).join(', '), 'An der ' + NAME + 'stelle steht [' + digit + '].'], solutionVisual: tafel };
      }
      if (p.v === 'name') {
        var opts = rot([opt('z', 'Zehntel'), opt('h', 'Hundertstel'), opt('t', 'Tausendstel'), opt('e', 'Einer')], p.o), corr = 'zht'.charAt(pos), wr = {};
        ['z', 'h', 't', 'e'].forEach(function (id) { if (id !== corr) wr[id] = { err: 'stelle', msg: 'Zähle nach dem Komma: Die ' + digit + ' ist die ' + (pos + 1) + '. Ziffer nach dem Komma.' }; });
        wr.e = { err: 'stelle', msg: 'Einer stehen *vor* dem Komma. Die ' + digit + ' steht nach dem Komma.' };
        return { prompt: 'In [' + num + ']: Welchen Stellenwert hat die Ziffer [' + digit + ']?', answer: { type: 'choice', options: opts, correct: corr },
          check: function (inp) { return checkChoice(corr, inp, wr); },
          hints: ['Wo steht die ' + digit + ' – vor oder nach dem Komma?', 'Zähle die Stellen nach dem Komma.', '1. Stelle: Zehntel · 2.: Hundertstel · 3.: Tausendstel.', 'Die ' + digit + ' ist die ' + (pos + 1) + '. Stelle nach dem Komma.'],
          solution: ['Die ' + digit + ' steht an der ' + (pos + 1) + '. Stelle nach dem Komma: *' + NAME + '*.'], solutionVisual: tafel };
      }
      if (p.v === 'tafel') {
        return { prompt: 'Schreibe die Zahl aus der Stellenwerttafel als Dezimalzahl.', visual: tafel, answer: decAns(val),
          check: function (inp) {
            var g = readDec(inp); if (!g) return incDec();
            if (F.eq(g.f, val)) return { ok: true };
            var noZero = D.parse(p.int + ',' + dg.filter(function (x) { return x !== 0; }).join(''));
            if (p.z >= 0 && noZero && F.eq(g.f, noZero.f)) return E('nullen', 'Eine Stelle ist *leer* – dort musst du eine *0* schreiben, sonst rutschen die anderen Ziffern an die falsche Stelle.');
            return decErr(g.f, val) || E('stelle', 'Schreibe die Ziffern genau in der Reihenfolge der Spalten: erst die Einer, dann das Komma, dann Zehntel, Hundertstel, Tausendstel.');
          },
          hints: ['Vor das Komma kommen die Einer' + (p.int >= 10 ? ' (und Zehner)' : '') + '.', 'Nach dem Komma: Zehntel, Hundertstel, Tausendstel – in dieser Reihenfolge.', 'Ist eine Spalte leer oder steht dort 0? Dann schreibst du eine 0.', 'Lies Spalte für Spalte: ' + p.int + ' , ' + dg.join(' ')],
          solution: ['[' + num + ']'], solutionVisual: tafel };
      }
      if (p.v === 'wert') {
        var w = M(digit, D.pow10(pos + 1)), others = [0, 1, 2].filter(function (k) { return k !== pos; }).map(function (k) { return M(digit, D.pow10(k + 1)); });
        var os = rot([opt('ok', fq(w) + ' = ' + ds(w))].concat(others.map(function (f, i) { return opt('b' + i, fq(f) + ' = ' + ds(f)); })).concat([opt('e', String(digit))]), p.o), wr2 = {};
        os.forEach(function (o) { if (o.id !== 'ok') wr2[o.id] = { err: 'stelle', msg: 'Die ' + digit + ' steht an der ' + (pos + 1) + '. Stelle nach dem Komma. Welche Stelle ist das?' }; });
        return { prompt: 'Wie viel ist die Ziffer [' + digit + '] in [' + num + '] wert?', answer: { type: 'choice', options: os, correct: 'ok' },
          check: function (inp) { return checkChoice('ok', inp, wr2); },
          hints: ['An welcher Stelle steht die ' + digit + '?', 'Es ist die ' + (pos + 1) + '. Stelle nach dem Komma.', 'Das sind ' + NAME + '.', digit + ' ' + NAME + ' = ' + fq(w) + '.'],
          solution: ['Die ' + digit + ' steht an der ' + NAME + 'stelle: ' + digit + ' ' + NAME + ' = ' + fq(w) + ' = ' + ds(w) + '.'], solutionVisual: tafel };
      }
      // zerlegen: 3 Zehntel + 4 Hundertstel + 7 Tausendstel = ?
      var parts = dg.map(function (x, i) { return x ? x + ' ' + PLACES[i] : null; }).filter(Boolean);
      if (p.o % 2 && parts.length > 1) parts = parts.slice().reverse();
      var intPart = p.int ? p.int + ' Einer + ' : '';
      return { prompt: intPart + parts.join(' + ') + ' = ?', sub: 'Schreibe als Dezimalzahl.', answer: decAns(val),
        check: function (inp) {
          var g = readDec(inp); if (!g) return incDec();
          if (F.eq(g.f, val)) return { ok: true };
          var squeezed = D.parse(p.int + ',' + dg.filter(function (x) { return x; }).join(''));
          if (p.z >= 0 && squeezed && F.eq(g.f, squeezed.f)) return E('nullen', 'Es fehlen die ' + PLACES[p.z] + ' – an diese Stelle gehört eine *0*.');
          return decErr(g.f, val) || E('stelle', 'Ordne jede Zahl ihrer Stelle zu: Zehntel = 1. Stelle, Hundertstel = 2. Stelle, Tausendstel = 3. Stelle nach dem Komma.');
        },
        hints: ['Zeichne eine Stellenwerttafel: E , z h t.', 'Trage jede Zahl in ihre Spalte ein.', 'Leere Spalten bekommen eine 0.', 'Lies von links nach rechts.'],
        solution: [intPart + parts.join(' + ') + ' = [' + num + ']'], solutionVisual: tafel };
    }
  });

  // ---------------------------------------------------------------- Nachbarzahlen, in Schritten zählen
  // values in thousandths (integers); a step of 1 = 0,001
  function naive(x, step) {           // the "0,9 + 0,1 = 0,10" / "0,09 + 0,01 = 0,010" mistake: the digits after the comma counted on like a whole number
    var s = ds(th(x)).split(','), stepPl = step % 100 === 0 ? 1 : step % 10 === 0 ? 2 : 3;
    var dd = (s[1] || '').slice(0, stepPl); while (dd.length < stepPl) dd += '0';
    var units = step / D.pow10(3 - stepPl), uL = String(units).length, out = [];
    var tail = parseInt(dd.slice(-uL), 10) + units;
    if (String(tail).length > uL) out.push(D.parse(s[0] + ',' + dd.slice(0, dd.length - uL) + tail));
    var all = parseInt(dd, 10) + units;
    if (String(all).length > stepPl) out.push(D.parse(s[0] + ',' + all));
    return out.filter(Boolean).filter(function (r) { return !F.eq(r.f, th(x + step)); });
  }
  function stepWord(step) { return step === 100 ? 'Zehntelschritten (0,1)' : step === 10 ? 'Hundertstelschritten (0,01)' : step === 1 ? 'Tausendstelschritten (0,001)' : 'Schritten von ' + ds(th(step)); }
  reg({ id: 'nachbar', skill: 'nachbar', tags: ['concept', 'short'],
    params: function (level, R, want) {
      var vs = level === 1 ? ['nach', 'vor', 'reihe', 'nachbarn'] : level === 2 ? ['nach', 'vor', 'reihe', 'mitte', 'nachbarn'] : ['nach', 'reihe', 'mitte', 'reihe', 'vor'];
      var v = want && vs.indexOf(want) >= 0 ? want : R.pick(vs), step, x;
      if (v === 'nachbarn') { var fine = level === 1 ? 10 : R.pick([10, 1]); x = fine === 10 ? R.int(0, 99) * 10 + 0 : R.int(0, 999); if (x % (fine * 10) === 0) x += fine; return { v: v, x: x, s: fine * 10 }; }
      if (v === 'mitte') { step = R.pick(level === 2 ? [100, 100, 10] : [100, 10, 1000]); return { v: v, x: R.int(0, step === 1000 ? 3 : step === 100 ? 9 : 99) * step, s: step }; }
      step = level === 1 ? R.pick([100, 10]) : level === 2 ? R.pick([100, 10, 1, 50]) : R.pick([10, 1, 50, 200, 250, 25]);
      // land near a carry (…9 → next ten) most of the time: that is where the mistakes happen
      var carry = R.chance(0.65);
      if (step === 100) x = carry ? R.int(0, 2) * 1000 + 900 : R.int(0, 2) * 1000 + R.int(1, 8) * 100;
      else if (step === 10) x = carry ? R.int(0, 9) * 100 + 90 : R.int(0, 9) * 100 + R.int(1, 8) * 10;
      else if (step === 1) x = carry ? R.int(0, 9) * 100 + R.int(0, 9) * 10 + 9 : R.int(0, 9) * 100 + R.int(0, 9) * 10 + R.int(1, 8);
      else x = R.int(0, Math.floor(1800 / step)) * step;
      if (v === 'vor' && x < step) x += step * R.int(1, 3);
      if (v === 'vor' && carry && step <= 100) x += step;            // 1,0 − 0,1 → 0,9
      return { v: v, x: x, s: step };
    },
    build: function (p) {
      var X = th(p.x), xs = ds(X), step = p.s, St = th(step);
      var lmax = Math.max(1, Math.ceil((p.x + 3 * step) / 1000));
      function line(a, b) { return { type: 'numline', max: lmax, ticks: step >= 100 || lmax > 1 ? [10] : [10, 100], marks: [{ n: a, d: 1000, col: 0, text: ds(th(a)) }, { n: b, d: 1000, col: 1, text: ds(th(b)), below: true }] }; }
      if (p.v === 'nachbarn') {
        var lo = Math.floor(p.x / step) * step, hi = lo + step, nm = step === 100 ? 'Zehntel' : 'Hundertstel', Lo = th(lo), Hi = th(hi);
        var mk = function (want, wrongOther) { return function (inp) { var g = readDec(inp); if (!g) return incDec(); if (F.eq(g.f, want)) return { ok: true }; if (F.eq(g.f, wrongOther)) return E('stelle', 'Das ist der andere Nachbar.'); if (naive(lo, step).some(function (r) { return F.eq(g.f, r.f); })) return E('uebertrag', 'Achtung beim Übergang: Nach …9 kommt der nächste Zehner. Zähle weiter wie bei 9, 10.'); return decErr(g.f, want) || E('stelle', 'Gesucht sind ganze ' + nm + ': Schneide hinter der ' + (step === 100 ? '1.' : '2.') + ' Stelle nach dem Komma ab und zähle einen Schritt weiter.'); }; };
        return { prompt: 'Zwischen welchen *' + nm + '* liegt [' + xs + ']?', sub: 'Gib den kleineren und den größeren Nachbarn an.',
          answer: { type: 'steps', steps: [
            { label: 'kleinerer Nachbar:', answer: decAns(Lo), check: mk(Lo, Hi) },
            { label: 'größerer Nachbar:', answer: decAns(Hi), check: mk(Hi, Lo) }] },
          check: function () { return { ok: true }; },
          hints: ['Welche ' + nm + ' hat ' + xs + '? Schau bis zur ' + (step === 100 ? '1.' : '2.') + ' Stelle nach dem Komma.', 'Der kleinere Nachbar: hinten abschneiden.', 'Der größere Nachbar: einen ' + (step === 100 ? 'Zehntel' : 'Hundertstel') + 'schritt weiter.', 'Achtung beim Übergang: 0,9 + 0,1 = 1,0 und 0,09 + 0,01 = 0,1.'],
          solution: ['[' + ds(Lo) + '] < ' + xs + ' < [' + ds(Hi) + ']'], solutionVisual: { type: 'numline', max: Math.max(1, Math.ceil(hi / 1000)), ticks: hi > 1000 ? [10] : [10, 100], marks: [{ n: p.x, d: 1000, col: 0, text: xs }] } };
      }
      if (p.v === 'mitte') {
        var a = p.x, b = p.x + step, mid = th(a + step / 2), A = th(a), B = th(b);
        return { prompt: 'Welche Zahl liegt *genau in der Mitte* zwischen [' + ds(A) + '] und [' + ds(B) + ']?', answer: decAns(mid),
          check: function (inp) {
            var g = readDec(inp); if (!g) return incDec();
            if (F.eq(g.f, mid)) return { ok: true };
            if (F.cmp(g.f, A) <= 0 || F.cmp(g.f, B) >= 0) return E('stelle', 'Die Zahl muss *zwischen* ' + ds(A) + ' und ' + ds(B) + ' liegen. Tipp: Hänge eine 0 an: ' + D.str(A, D.places(A) + 1) + ' und ' + D.str(B, D.places(A) + 1) + '.');
            return E('arith', 'Sie liegt dazwischen, aber nicht genau in der Mitte. Schreibe beide mit einer Stelle mehr – was liegt genau dazwischen?');
          },
          hints: ['Zwischen ' + ds(A) + ' und ' + ds(B) + ' scheint kein Platz zu sein – doch!', 'Hänge eine 0 an: ' + D.str(A, D.places(B) + 1) + ' und ' + D.str(B, D.places(B) + 1) + '.', 'Wie viele kleine Schritte liegen jetzt dazwischen?', 'Die Mitte ist der halbe Weg.'],
          solution: [D.str(A, D.places(mid)) + ' … [' + ds(mid) + '] … ' + D.str(B, D.places(mid))], solutionVisual: { type: 'numline', max: Math.max(1, Math.ceil(b / 1000)), ticks: step >= 100 || b > 1000 ? [10, 20] : [10, 100], marks: [{ n: a + step / 2, d: 1000, col: 0, text: ds(mid) }] } };
      }
      var nxt = p.v === 'vor' ? th(p.x - step) : th(p.x + step);
      var shown = p.v === 'reihe' ? [p.x - 2 * step, p.x - step, p.x].filter(function (x) { return x >= 0; }) : null;
      if (shown && shown.length < 3) shown = [p.x, p.x + step, p.x + 2 * step], nxt = th(p.x + 3 * step);
      var prompt = p.v === 'reihe' ? 'Zähle weiter: [' + shown.map(function (x) { return ds(th(x)); }).join('; ') + '; ?]' : 'Welche Zahl kommt in ' + stepWord(step) + ' ' + (p.v === 'vor' ? '*vor*' : '*nach*') + ' [' + xs + ']?';
      var from = p.v === 'reihe' ? shown[shown.length - 1] : p.x, sstep = p.v === 'vor' ? -step : step;
      return { prompt: prompt, answer: decAns(nxt),
        check: function (inp) {
          var g = readDec(inp); if (!g) return incDec();
          if (F.eq(g.f, nxt)) return { ok: true };
          if (sstep > 0 && naive(from, step).some(function (r) { return F.eq(g.f, r.f); })) { return E('uebertrag', 'Achtung beim Übergang! ' + ds(th(from)) + ' + ' + ds(St) + ': Hinter dem Komma kann nicht „10“ stehen – 10 Hundertstel sind 1 Zehntel, 10 Zehntel sind 1 Ganzes.'); }
          if (F.eq(g.f, th(from - sstep))) return E('stelle', 'Das ist die Zahl auf der anderen Seite. Gefragt ist ' + (p.v === 'vor' ? 'die Zahl *davor* (kleiner).' : 'die *nächste* Zahl (größer).'));
          if ([10, 0.1, 100, 0.01].some(function (k) { var y = from + sstep * k; return y >= 0 && y === Math.round(y) && F.eq(g.f, th(y)); })) return E('stelle', 'Die Schrittweite stimmt nicht. Ein Schritt ist hier [' + ds(St) + '].');
          return E('arith', 'Noch nicht. Rechne ' + ds(th(from)) + (sstep > 0 ? ' + ' : ' − ') + ds(St) + '.');
        },
        hints: [p.v === 'reihe' ? 'Wie groß ist der Schritt von einer Zahl zur nächsten?' : 'Ein Schritt ist ' + ds(St) + '.', 'Rechne ' + ds(th(from)) + (sstep > 0 ? ' + ' : ' − ') + ds(St) + '.', 'Schreibe beide Zahlen mit gleich vielen Stellen nach dem Komma untereinander.', 'Achtung beim Übergang: 10 Hundertstel = 1 Zehntel, 10 Zehntel = 1 Ganzes.'],
        solution: [ds(th(from)) + (sstep > 0 ? ' + ' : ' − ') + ds(St) + ' = [' + ds(nxt) + ']'], solutionVisual: line(from, from + sstep) };
    }
  });

  // ---------------------------------------------------------------- Zahlenstrahl
  function lineFor(vals, max) { return { type: 'numline', max: max, ticks: [10], marks: vals }; }
  reg({ id: 'dstrahl', skill: 'dstrahl', tags: ['visual', 'short'],
    params: function (level, R, want) {
      var v = want || (R.chance(0.5) ? 'lesen' : 'finde');
      var max = level === 3 && R.chance(0.5) ? 2 : 1, half = level >= 2 && R.chance(0.5);
      var x = half ? R.int(0, 10 * max - 1) * 100 + 50 : R.int(1, 10 * max - 1) * 100;
      if (x % 1000 === 0) x += 100;
      var as = v === 'lesen' ? (level >= 2 && max === 1 && R.chance(0.4) ? 'pct' : 'dec') : (level === 1 ? 'dec' : level === 2 ? R.pick(['dec', 'pct']) : R.pick(['pct', 'frac', 'dec']));
      var u = half ? 50 : 100, grid = [];
      for (var g = u; g <= max * 1000 - u; g += u) if (g !== x && g % 1000) grid.push(g);
      var near = R.shuffle(grid.filter(function (g) { return Math.abs(g - x) <= 3 * u; })), others = [];
      R.shuffle(near.concat(R.shuffle(grid))).forEach(function (g) { if (others.length < 2 && others.every(function (o) { return Math.abs(o - g) >= u; })) others.push(g); });
      return { v: v, x: x, max: max, as: as, half: half ? 1 : 0, ys: others };
    },
    build: function (p) {
      var X = th(p.x), ticks = p.half ? [10, 20] : [10];
      if (p.v === 'lesen') {
        var pct = p.as === 'pct', val = pct ? D.times100(X) : X;
        var spec = { type: 'numline', max: p.max, ticks: ticks, point: { n: p.x, d: 1000 } };
        return { prompt: pct ? 'Wie viel *Prozent* zeigt der Pfeil?' : 'Welche *Dezimalzahl* zeigt der Pfeil?', sub: pct ? 'Die ganze Strecke von 0 bis 1 sind 100 %.' : null, visual: spec,
          answer: decAns(val, { post: pct ? '%' : null }),
          check: function (inp) {
            var g = readDec(inp); if (!g) return incDec();
            if (F.eq(g.f, val)) return { ok: true };
            if (pct && F.eq(g.f, X)) return E('prozent', 'Das ist die Dezimalzahl. In Prozent: mal 100.');
            var unit = pct ? M(10, 1) : M(1, 10), half = over(unit, 2);
            if (eqAny(g.f, [F.add(val, unit), F.sub(val, unit), p.half ? F.add(val, half) : null, p.half ? F.sub(val, half) : null].filter(function (y) { return y && y.n >= 0; })))
              return E('arith', 'Fast! Zähle die Striche noch einmal genau. Ein großer Strich ist ' + (pct ? '10 %' : '0,1') + (p.half ? ', ein kleiner liegt genau dazwischen' : '') + '.');
            return decErr(g.f, val) || E('arith', 'Zähle von 0 aus die Striche bis zum Pfeil. Jeder große Strich ist ' + (pct ? '10 %' : '0,1') + '.');
          },
          hints: ['Wie viele große Striche hat die Strecke von 0 bis 1?', 'Die Strecke ist in 10 Teile geteilt – ein Teil ist ' + (pct ? '10 %' : '0,1') + '.', p.half ? 'Die kleinen Striche liegen genau in der Mitte: ' + (pct ? '5 %' : '0,05') + '.' : 'Zähle die Striche von 0 bis zum Pfeil.', 'Zähle von 0 aus bis zum Pfeil.'],
          solution: ['Der Pfeil zeigt [' + (pct ? D.pct(X) + ' %' : ds(X)) + '].'], solutionVisual: { type: 'numline', max: p.max, ticks: ticks, point: { n: p.x, d: 1000 }, marks: [{ n: p.x, d: 1000, col: 0, text: pct ? D.pct(X) + ' %' : ds(X) }] } };
      }
      // finde: three points A, B, C – which one shows the number?
      var sorted = [p.x].concat(p.ys).sort(function (a, b) { return a - b; });
      var names = {}; sorted.forEach(function (x, i) { names[x] = 'ABC'.charAt(i); });
      var target = p.x, nm = names[target];
      var label = p.as === 'pct' ? D.pct(X) + ' %' : p.as === 'frac' ? fr(F.reduce(X)) : ds(X);
      var opts = ['A', 'B', 'C'].map(function (l) { return opt(l, l); }), wr = {};
      opts.forEach(function (o) { if (o.id !== nm) wr[o.id] = { err: 'stelle', msg: 'Punkt ' + o.id + ' ist das nicht. ' + (p.as === 'pct' ? 'Wandle um: ' + label + ' = ' + ds(X) + '.' : p.as === 'frac' ? 'Wandle um: ' + label + ' = ' + ds(X) + '.' : 'Zähle die Zehntel-Striche von 0 aus.') + ' Wo liegt das?' }; });
      var spec2 = { type: 'numline', max: p.max, ticks: ticks, marks: sorted.map(function (x, i) { return { n: x, d: 1000, col: i, name: 'ABC'.charAt(i) }; }) };
      return { prompt: 'Welcher Punkt zeigt [' + label + ']?', visual: spec2, answer: { type: 'choice', options: opts, correct: nm, signs: false },
        check: function (inp) { return checkChoice(nm, inp, wr); },
        hints: [p.as === 'dec' ? 'Ein großer Strich ist 0,1.' : 'Wandle ' + label + ' zuerst in eine Dezimalzahl um.', p.as === 'pct' ? label + ' = ' + D.pct(X) + ' Hundertstel = ' + ds(X) + '.' : p.as === 'frac' ? label + ' = ' + ds(X) + '.' : ds(X) + ' sind ' + Math.round(p.x / 100) + ' Zehntel' + (p.half ? ' und ein halbes' : '') + '.', 'Zähle von 0 aus die Striche.', 'Welcher Buchstabe steht dort?'],
        solution: [label + ' = ' + ds(X) + ' → Punkt *' + nm + '*.'], solutionVisual: { type: 'numline', max: p.max, ticks: ticks, marks: [{ n: p.x, d: 1000, col: 0, text: ds(X) }] } };
    }
  });

  // ================================================================ P – Bruch ↔ Dezimalzahl

  // Dezimalzahl → Bruch (vollständig gekürzt)
  reg({ id: 'dez2bruch', skill: 'dez_bruch', tags: ['convert', 'short'],
    params: function (level, R) {
      var k;
      if (level === 1) k = R.pick([500, 250, 750, 200, 400, 600, 800, 100, 300, 700, 900, 50, 20, 120, 350]);
      else if (level === 2) { do { k = R.int(1, 99) * 10; } while (k % 100 === 0 && R.chance(0.7)); }
      else k = R.chance(0.35) ? R.pick([1250, 1500, 1750, 2250, 2400, 1200, 1050, 3750]) : R.pick([125, 375, 625, 875, 45, 35, 8, 64, 225, 512, 15, 75, 5]);
      return { k: k, steps: level === 1 && R.chance(0.5) ? 1 : 0 };
    },
    build: function (p) {
      var v = F.reduce(th(p.k)), s = ds(th(p.k)), pl = D.places(v), ten = M(Math.round(p.k / D.pow10(3 - pl)), D.pow10(pl));
      var big = v.n > v.d;
      function chk(final) {
        return function (inp) {
          var f = G.readFrac(inp); if (!f) return { incomplete: true, msg: 'Trage Zähler und Nenner ein.' };
          if (f === 'zero') return G.ZERO;
          var shown = inp.w ? M(inp.n || 0, inp.d || 1) : f;
          if (F.eq(f, v)) {
            if (final && !F.isLowest(shown)) return E('nichtvoll', 'Der Wert stimmt! Jetzt noch *vollständig kürzen* – haben Zähler und Nenner noch einen gemeinsamen Teiler?');
            if (!final && f.d !== ten.d) return E('stelle', 'Der Wert stimmt, aber hier ist der Nenner [' + ten.d + '] gefragt.');
            return { ok: true };
          }
          if (v.n !== v.d && F.eq(f, M(v.d, v.n))) return E('swap', 'Zähler und Nenner sind vertauscht. ' + s + (big ? ' ist mehr als 1 – der Zähler muss größer sein.' : ' ist kleiner als 1 – der Zähler muss kleiner sein.'));
          var digs = s.split(',')[1] || '', asInt = parseInt(digs, 10);
          if (eqAny(f, [over(ten, 10), times(ten, 10)])) return E('stelle', 'Achte auf die Stellen: ' + s + ' hat ' + pl + (pl === 1 ? ' Stelle' : ' Stellen') + ' nach dem Komma → ' + (pl === 1 ? 'Zehntel' : pl === 2 ? 'Hundertstel' : 'Tausendstel') + ', also Nenner [' + ten.d + '].');
          if (digs.length === 2 && f.n === +digs[0] && f.d === +digs[1]) return E('ziffern', 'Die Ziffern nach dem Komma sind kein Zähler und Nenner. ' + s + ' heißt: ' + asInt + ' ' + (pl === 2 ? 'Hundertstel' : 'Tausendstel') + '.');
          return E('arith', 'Lies die Zahl als ' + (pl === 1 ? 'Zehntel' : pl === 2 ? 'Hundertstel' : 'Tausendstel') + ': ' + s + ' = {?/' + ten.d + '}. Dann kürzen.');
        };
      }
      var sol = [s + ' = ' + fq(ten) + (F.same(ten, v) ? '' : ' = ' + fq(v)) + (big ? ' = ' + fr(v) : '')];
      var hints = ['Wie viele Stellen hat ' + s + ' nach dem Komma?', pl + (pl === 1 ? ' Stelle → Zehntel' : pl === 2 ? ' Stellen → Hundertstel' : ' Stellen → Tausendstel') + ': Nenner ' + ten.d + '.', s + ' = ' + fq(ten), 'Kürze ' + fq(ten) + ' vollständig (ggT von ' + ten.n + ' und ' + ten.d + ': ' + F.gcd(ten.n, ten.d) + ').'];
      if (p.steps) return { prompt: 'Schreibe [' + s + '] als Bruch und kürze vollständig.',
        answer: { type: 'steps', steps: [{ label: 'als Zehnerbruch:', answer: { type: 'frac', whole: 'none', fixed: { d: ten.d }, value: ten }, check: chk(false) },
                                         { label: 'vollständig gekürzt:', answer: { type: 'frac', whole: 'none', value: v, before: fq(ten) + ' =' }, check: chk(true) }] },
        check: function () { return { ok: true }; }, hints: hints, solution: sol };
      return { prompt: 'Schreibe [' + s + '] als Bruch' + (big ? ' (oder gemischte Zahl)' : '') + '. Kürze vollständig.', answer: { type: 'frac', whole: big ? 'optional' : 'none', value: v, lowest: true },
        check: chk(true), hints: hints, solution: sol, why: 'null-hinten' };
    }
  });

  // Bruch → Dezimalzahl über Zehnerbruch (erweitern oder kürzen auf 10, 100, 1000)
  var EASY = [[1, 2], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5], [3, 10], [7, 10], [7, 20], [9, 20], [9, 25], [13, 50], [7, 100], [11, 20], [6, 25], [21, 50], [3, 20]];
  var MID = [[3, 8], [5, 8], [1, 8], [7, 8], [7, 40], [9, 40], [3, 125], [7, 200], [9, 250], [11, 40], [1, 16], [13, 200], [17, 500]];
  var KUERZ = [[9, 12, 3, 4], [6, 15, 2, 5], [21, 28, 3, 4], [14, 35, 2, 5], [12, 16, 3, 4], [9, 15, 3, 5], [3, 12, 1, 4], [18, 24, 3, 4], [6, 24, 1, 4], [12, 30, 2, 5], [6, 30, 1, 5], [21, 300, 7, 100], [45, 500, 9, 100], [36, 400, 9, 100], [12, 120, 1, 10], [27, 90, 3, 10], [9, 72, 1, 8], [15, 24, 5, 8]];
  var BIG = [[7, 4], [13, 8], [11, 5], [9, 4], [5, 2], [23, 20], [27, 25], [11, 8]];
  reg({ id: 'bruch2dez', skill: 'bruch_dez', tags: ['convert'],
    params: function (level, R) {
      if (level === 1) { var a = R.pick(EASY); return { n: a[0], d: a[1], mode: 'steps' }; }
      if (level === 2) { if (R.chance(0.4)) { var k = R.pick(KUERZ); return { n: k[0], d: k[1], mode: 'kuerz' }; } var b = R.pick(MID.concat(EASY.slice(8))); return { n: b[0], d: b[1], mode: 'steps' }; }
      var c = R.chance(0.3) ? R.pick(BIG) : R.chance(0.4) ? R.pick(KUERZ) : R.pick(MID); return { n: c[0], d: c[1], mode: 'pct' };
    },
    build: function (p) {
      var f0 = M(p.n, p.d), v = F.reduce(f0), ten = D.tenDen(v), tenF = M(v.n * ten / v.d, ten), s = ds(v);
      var red = !F.isLowest(f0);
      // can the given fraction be brought straight to the power of ten (expand, or shrink like 21/300 = 7/100)?
      var direct = f0.d < ten ? ten % f0.d === 0 : f0.d % ten === 0 && f0.n % (f0.d / ten) === 0;
      var chain = (red && !direct ? fq(f0) + ' = ' + fq(v) + ' = ' : fq(f0) + ' = ') + fq(tenF) + ' = ' + s;
      var dec = function (inp) {
        var g = readDec(inp); if (!g) return incDec();
        if (F.eq(g.f, v)) return { ok: true };
        return decErr(g.f, v, f0, fq(tenF)) || E('arith', 'Schreibe erst als Zehnerbruch: ' + fq(tenF) + '. Wie viele ' + word(ten) + ' sind das – und an welche Stelle kommen sie?');
      };
      var tenChk = function (inp) {
        var f = G.readFrac(inp); if (!f) return { incomplete: true, msg: 'Trage die fehlende Zahl ein.' };
        if (f === 'zero') return G.ZERO;
        if (F.eq(f, v)) return { ok: true };
        if (ten > v.d && inp.n === v.n + (ten - v.d)) return E('addiert', 'Du hast ' + (ten - v.d) + ' addiert. Erweitern heißt *mal* nehmen: ' + ten + ' : ' + v.d + ' = ' + ten / v.d + '.');
        return E('faktor', 'Wie wird aus ' + (red && !direct ? v.d : f0.d) + ' die ' + ten + '? Mit derselben Rechnung kommt der Zähler heraus.');
      };
      var hints = [red ? 'Kann man ' + fq(f0) + ' zuerst kürzen?' : 'Welche Stufenzahl (10, 100, 1000) erreichst du mit dem Nenner ' + v.d + '?',
        (red && !direct ? fq(f0) + ' = ' + fq(v) + '. ' : '') + (v.d < ten ? ten + ' : ' + v.d + ' = ' + ten / v.d + ' – damit erweitern.' : 'Kürze auf den Nenner ' + ten + '.'),
        fq(red && !direct ? v : f0) + ' = ' + fq(tenF), fq(tenF) + ' sind ' + tenF.n + ' ' + word(ten) + ' – schreibe sie in die Stellenwerttafel.'];
      var sol = [chain].concat(p.mode === 'pct' ? [s + ' = ' + pc(v)] : []);
      if (p.mode === 'steps' || p.mode === 'kuerz') {
        var steps = [];
        if (red && !direct) steps.push({ label: 'Kürze vollständig:', answer: { type: 'frac', whole: 'none', value: v, before: fq(f0) + ' =' }, check: function (inp) { var f = G.readFrac(inp); if (!f) return { incomplete: true, msg: 'Trage Zähler und Nenner ein.' }; if (f === 'zero') return G.ZERO; if (F.eq(f, v) && F.isLowest(M(inp.n, inp.d))) return { ok: true }; if (F.eq(f, v)) return E('nichtvoll', 'Richtig gekürzt – aber noch nicht vollständig.'); return E('arith', 'Teile Zähler und Nenner durch dieselbe Zahl (ggT ' + F.gcd(f0.n, f0.d) + ').'); } });
        if (!F.same(f0, tenF)) steps.push({ label: (v.d < ten || (red && !direct) ? 'Erweitere' : 'Kürze') + ' auf den Nenner [' + ten + ']:', answer: { type: 'frac', whole: 'none', fixed: { d: ten }, before: fq(red && !direct ? v : f0) + ' =', value: tenF }, check: tenChk });
        steps.push({ label: 'als Dezimalzahl:', answer: decAns(v), check: dec });
        return { prompt: 'Wandle ' + fq(f0) + ' in eine Dezimalzahl um.', sub: 'Erst auf eine Stufenzahl als Nenner bringen (10, 100, 1000), dann die Stellenwerttafel.',
          answer: { type: 'steps', steps: steps }, check: function () { return { ok: true }; }, hints: hints, solution: sol, why: 'dreiacht' };
      }
      return { prompt: 'Wandle ' + fr(f0) + ' in eine Dezimalzahl und in Prozent um.',
        answer: { type: 'steps', steps: [{ label: 'Dezimalzahl:', answer: decAns(v), check: dec },
          { label: 'Prozent:', answer: decAns(D.times100(v), { post: '%' }), check: function (inp) { return pctCheck(inp, v, f0); } }] },
        check: function () { return { ok: true }; }, hints: hints.slice(0, 3).concat(['Prozent: Dezimalzahl mal 100 – ' + s + ' = ' + pc(v) + '.']), solution: sol, why: 'prozent-100' };
    }
  });

  // percent answer check for a value v (f0 optional, for the digits mistake)
  function pctCheck(inp, v, f0, rounded) {
    var g = readDec(inp); if (!g) return incDec();
    var want = D.times100(v), r2 = rounded ? D.round(want, 2) : null;
    if (F.eq(g.f, want) || (r2 && F.eq(g.f, r2))) return { ok: true };
    if (F.eq(g.f, v) || (rounded && F.eq(g.f, D.round(v, 4)))) return E('prozent', 'Das ist die Dezimalzahl. Prozent heißt „von Hundert“: mal 100.');
    if (r2 && F.eq(g.f, D.trunc(want, 2))) return E('runden', 'Achtung, Rundung! Schau auf die 3. Stelle nach dem Komma: ab 5 wird aufgerundet.');
    if (f0 && eqAny(g.f, [M(f0.n * 10 + f0.d, 1), M(f0.n * 100 + f0.d, 1)].concat(asDigits(f0).map(function (x) { return D.times100(x); })))) return E('ziffern', 'Zähler und Nenner darf man nicht hintereinander schreiben. Wandle ' + fq(f0) + ' zuerst in eine Dezimalzahl um.');
    if (eqAny(g.f, [times(want, 10), over(want, 10), times(want, 100), over(want, 100)].concat(r2 ? [times(r2, 10), over(r2, 10)] : []))) return E('prozent', 'Die Ziffern stimmen fast – aber das Komma nicht. Prozent = Dezimalzahl *mal 100*: das Komma rückt um *2* Stellen.');
    return E('prozent', 'Prozent heißt Hundertstel. Schreibe ' + (f0 ? fq(f0) : 'die Zahl') + ' als Hundertstel oder rechne Dezimalzahl mal 100.');
  }

  // ================================================================ Q – Division, Periode, Runden

  var DIVS = { 1: [[1, 3], [2, 3], [1, 6], [5, 6], [1, 9], [4, 9], [7, 9], [2, 9]], 2: [[4, 7], [5, 7], [1, 7], [3, 7], [5, 11], [2, 11], [7, 12], [5, 12], [1, 12], [7, 15], [4, 15], [3, 11], [6, 7], [8, 9]],
               3: [[23, 90], [7, 13], [5, 13], [11, 12], [17, 30], [5, 3], [13, 7], [8, 11], [2, 13], [10, 7], [19, 6], [41, 90]] };
  reg({ id: 'dez_div', skill: 'dez_div', tags: ['convert', 'challenge'],
    params: function (level, R) { var a = R.pick(DIVS[level]); return { n: a[0], d: a[1] }; },
    build: function (p) {
      var f0 = M(p.n, p.d), v = f0, r4 = D.round(v, 4), t4 = D.trunc(v, 4), d5 = D.digits(v, 5), up = +d5.charAt(4) >= 5;
      var int = Math.floor(p.n / p.d), shown5 = int + ',' + d5 + '…';
      var c1 = function (inp) {
        var g = readDec(inp); if (!g) return incDec();
        if (F.eq(g.f, r4)) return { ok: true };
        if (g.per) return E('runden', 'Hier ist keine Periode gefragt, sondern *gerundet* auf 4 Stellen nach dem Komma. Lass das Periodenfeld leer.');
        if (F.eq(g.f, t4)) return E('runden', 'Abgeschnitten statt gerundet! Schau auf die *5.* Stelle nach dem Komma: ist sie 5 oder größer, wird aufgerundet.');
        if (eqAny(g.f, [D.round(v, 3), D.round(v, 2), D.round(v, 5), D.trunc(v, 5), D.trunc(v, 3)])) return E('runden', 'Runde genau auf die *4.* Stelle nach dem Komma: Rechne bis zur 5. Stelle, dann runden.');
        if (eqAny(g.f, [D.round(M(p.d, p.n), 4), D.trunc(M(p.d, p.n), 4)]) && p.n !== p.d) return E('divrev', 'Du hast ' + p.d + ' : ' + p.n + ' gerechnet. {' + p.n + '/' + p.d + '} heißt *Zähler : Nenner* = ' + p.n + ' : ' + p.d + '.');
        if (eqAny(g.f, asDigits(f0))) return E('ziffern', 'Zähler und Nenner darf man nicht hintereinander schreiben. Rechne ' + p.n + ' : ' + p.d + ' schriftlich.');
        if (F.cmp(F.sub(g.f, r4), M(1, 100)) < 0 && F.cmp(F.sub(r4, g.f), M(1, 100)) < 0) return E('arith', 'Nah dran! Prüfe deine schriftliche Division Stelle für Stelle.');
        return E('arith', 'Rechne ' + p.n + ' : ' + p.d + ' schriftlich: ' + p.n + ' passt ' + int + '-mal, dann Komma, Null anhängen und weiter teilen.');
      };
      var long = longDiv(p.n, p.d, 5);
      return { prompt: 'Wandle ' + fr(f0) + ' durch *Division* um.', sub: 'Rechne ' + p.n + ' : ' + p.d + ' bis zur *5.* Nachkommastelle und runde auf die *4.* Stelle. Gib dann den Prozentwert an.',
        answer: { type: 'steps', steps: [
          { label: p.n + ' : ' + p.d + ' ≈', answer: decAns(v, { round: 4 }), check: c1 },
          { label: 'in Prozent ≈', answer: decAns(D.times100(v), { round: 2, post: '%' }), check: function (inp) { return pctCheck(inp, v, f0, true); } }] },
        check: function () { return { ok: true }; },
        hints: ['Kann man ' + p.d + ' zu 10, 100 oder 1000 erweitern? Nein – also hilft nur die Division ' + p.n + ' : ' + p.d + '.', 'Schriftlich teilen: ' + long.slice(0, 2).join('  ·  ') + ' …', 'Bis zur 5. Stelle: ' + shown5 + ' – die 5. Stelle ist eine [' + d5.charAt(4) + '] → ' + (up ? 'aufrunden.' : 'abrunden.'), 'Prozent: mal 100, das Komma rückt um 2 Stellen. Achte auch dort auf die Rundung.'],
        solution: [p.n + ' : ' + p.d + ' = ' + shown5 + '  ≈ [' + D.str(r4, 4) + ']  (' + (up ? 'aufgerundet' : 'abgerundet') + ')', '≙ [' + D.str(D.round(D.times100(v), 2), 2) + ' %]'], why: 'runden' };
    }
  });
  // first steps of the long division as text: "4 : 7 = 0 Rest 4 → 40 : 7 = 5 Rest 5"
  function longDiv(n, d, k) {
    var out = [], q = Math.floor(n / d), r = n % d;
    out.push(n + ' : ' + d + ' = ' + q + ' Rest ' + r);
    for (var i = 0; i < k && r; i++) { var x = r * 10; out.push(x + ' : ' + d + ' = ' + Math.floor(x / d) + ' Rest ' + x % d); r = x % d; }
    return out;
  }

  var PER = { 1: [[1, 3], [2, 3], [1, 9], [4, 9], [5, 9], [7, 9]], 2: [[5, 11], [2, 11], [1, 6], [5, 6], [7, 11], [4, 33], [2, 15], [8, 9], [10, 9], [4, 3]], 3: [[23, 90], [7, 12], [5, 12], [1, 12], [7, 30], [41, 90], [1, 7], [13, 6], [19, 33], [1, 15]] };
  var WEG = [[3, 8, 'erw'], [7, 20, 'erw'], [9, 12, 'erw'], [5, 7, 'div'], [7, 12, 'div'], [4, 9, 'div'], [6, 15, 'erw'], [5, 6, 'div'], [7, 40, 'erw'], [2, 3, 'div'], [21, 28, 'erw'], [5, 11, 'div'], [3, 125, 'erw'], [14, 21, 'div']];
  reg({ id: 'periode', skill: 'periode', tags: ['convert', 'concept'],
    params: function (level, R, want) {
      var vs = level === 1 ? ['schreiben', 'schreiben', 'lesen'] : level === 2 ? ['schreiben', 'schreiben', 'lesen', 'weg'] : ['schreiben', 'schreiben', 'weg', 'lesen'];
      var v = want && vs.indexOf(want) >= 0 ? want : R.pick(vs);
      if (v === 'weg') { var w = R.pick(WEG); return { v: v, n: w[0], d: w[1], o: R.int(0, 1) }; }
      if (v === 'lesen') return { v: v, a: R.int(1, 8), b: R.int(1, 9), int: level === 3 ? R.int(0, 2) : 0, o: R.int(0, 2), k: level === 1 ? 1 : R.int(1, 2) };
      var a = R.pick(PER[level]); return { v: v, n: a[0], d: a[1] };
    },
    build: function (p) {
      if (p.v === 'lesen') {
        var b = p.b === p.a ? (p.b % 9) + 1 : p.b, I = p.int, k = p.k;   // k=1: 0,a⟨b⟩  k=2: 0,⟨ab⟩
        var mk = k === 1 ? I + ',' + p.a + '⟨' + b + '⟩' : I + ',⟨' + p.a + b + '⟩';
        var oneP = I + ',' + p.a + b + b + b + b + '…', twoP = I + ',' + p.a + b + p.a + b + p.a + b + '…', plain = I + ',' + p.a + b;
        var corr = k === 1 ? 'eins' : 'zwei';
        var opts = rot([opt('eins', oneP), opt('zwei', twoP), opt('kein', plain + ' (genau)')], p.o), wr = {};
        wr[corr === 'eins' ? 'zwei' : 'eins'] = { err: 'periode', msg: 'Schau genau, über *welchen* Ziffern der Strich steht. Nur diese Ziffern wiederholen sich.' };
        wr.kein = { err: 'periode', msg: 'Der Strich bedeutet: Diese Ziffern wiederholen sich *unendlich oft*. Die Zahl hört nie auf.' };
        return { prompt: 'Was bedeutet [' + mk + ']?', answer: { type: 'choice', options: opts, correct: corr },
          check: function (inp) { return checkChoice(corr, inp, wr); },
          hints: ['Der Strich über Ziffern heißt *Periode*.', 'Die Ziffern unter dem Strich wiederholen sich – immer weiter.', 'Ziffern *ohne* Strich stehen nur einmal da.', 'Unter dem Strich steht hier: ' + (k === 1 ? b : String(p.a) + b) + '.'],
          solution: [mk + ' = ' + (k === 1 ? oneP : twoP), 'Nur ' + (k === 1 ? 'die ' + b : p.a + '' + b) + ' wiederholt sich.'] };
      }
      if (p.v === 'weg') {
        var f0 = M(p.n, p.d), red = F.reduce(f0), canErw = D.isTerm(f0), corr2 = canErw ? 'erw' : 'div';
        var opts2 = rot([opt('erw', 'Erweitern oder kürzen auf 10, 100 oder 1000'), opt('div', 'Division: ' + p.n + ' : ' + p.d)], p.o), wr2 = {};
        wr2.erw = { err: 'periode', msg: (F.same(red, f0) ? '' : 'Kürze zuerst: ' + fq(f0) + ' = ' + fq(red) + '. ') + 'Mit dem Nenner ' + red.d + ' erreichst du nie 10, 100, 1000 … (' + red.d + ' passt in keine Stufenzahl).' };
        wr2.div = { err: 'periode', msg: 'Division geht immer – aber hier geht es leichter: ' + (F.same(red, f0) ? '' : fq(f0) + ' = ' + fq(red) + ', und ') + red.d + ' passt in ' + D.tenDen(red) + '.' };
        return { prompt: 'Wie wandelst du ' + fq(f0) + ' am geschicktesten in eine Dezimalzahl um?', answer: { type: 'choice', options: opts2, correct: corr2, long: true },
          check: function (inp) { return checkChoice(corr2, inp, wr2); },
          hints: ['Kann man ' + fq(f0) + ' kürzen? Dann zuerst kürzen.', 'Gekürzt: ' + fq(red) + '. Schau auf den Nenner ' + red.d + '.', 'Passt ' + red.d + ' in 10, 100 oder 1000 (ohne Rest)?', 'Wenn ja: erweitern. Wenn nein: dividieren.'],
          solution: [canErw ? fq(f0) + (F.same(red, f0) ? '' : ' = ' + fq(red)) + ' = ' + fq(M(red.n * D.tenDen(red) / red.d, D.tenDen(red))) + ' = ' + ds(red) + ' → *erweitern*' : fq(f0) + (F.same(red, f0) ? '' : ' = ' + fq(red)) + ': ' + red.d + ' passt in keine Stufenzahl → *Division*: ' + p.n + ' : ' + p.d + ' = ' + dp(f0)], why: 'abbrechen' };
      }
      var v = M(p.n, p.d), e = D.expand(v), mk2 = dp(v);
      return { prompt: 'Schreibe ' + fr(v) + ' als Dezimalzahl.', sub: 'Rechne ' + p.n + ' : ' + p.d + '. Wiederholen sich Ziffern? Dann trage sie bei *Periode* ein.',
        answer: decAns(v, { periodic: true }),
        check: function (inp) {
          var g = readDec(inp); if (!g) return incDec(true);
          if (F.eq(g.f, v)) return g.per && !D.shortestPer(g) ? { ok: true, note: 'Richtig! Kürzer geschrieben: ' + mk2 + ' – unter den Strich kommt nur, was sich wiederholt.' } : { ok: true };
          if (!g.per) {
            if (eqAny(g.f, [1, 2, 3, 4, 5, 6].map(function (k) { return D.trunc(v, k); }).concat([1, 2, 3, 4, 5, 6].map(function (k) { return D.round(v, k); })))) return E('periode', p.n + ' : ' + p.d + ' hört nie auf! Die Ziffern wiederholen sich. Trage die Ziffern, die sich wiederholen, bei *Periode* ein.');
          } else if (g.ds.length + g.per.length <= 8) {
            var gd = D.digits(g.f, 8), vd = D.digits(v, 8);
            if (gd.slice(0, 3) === vd.slice(0, 3) || gd.charAt(0) === vd.charAt(0)) return E('periode', 'Die Ziffern stimmen, aber die Periode sitzt nicht richtig. Schreibe ' + p.n + ' : ' + p.d + ' auf 6 Stellen aus: Ab *welcher Stelle* wiederholt sich *was*?');
          }
          if (eqAny(g.f, asDigits(v))) return E('ziffern', 'Zähler und Nenner darf man nicht hintereinander schreiben. Rechne ' + p.n + ' : ' + p.d + '.');
          return E('arith', 'Rechne ' + p.n + ' : ' + p.d + ' schriftlich und schau, welche Reste wiederkommen.');
        },
        hints: ['Rechne schriftlich: ' + longDiv(p.n, p.d, 3).slice(0, 2).join('  ·  ') + ' …', 'Wenn ein *Rest* wiederkommt, wiederholen sich ab da auch die Ziffern.', 'Schreibe einige Stellen aus: ' + (e.int + ',' + D.digits(v, 6)) + '…', e.pre ? 'Vor der Periode steht ' + (e.int + ',' + e.pre) + ' – nur ' + e.per + ' wiederholt sich.' : 'Gleich nach dem Komma wiederholt sich ' + e.per + '.'],
        solution: [p.n + ' : ' + p.d + ' = ' + e.int + ',' + D.digits(v, 6) + '… = [' + mk2 + ']'] , why: 'drittel' };
    }
  });

  // ================================================================ R – Prozente

  reg({ id: 'prozent', skill: 'prozent', tags: ['convert', 'short'],
    params: function (level, R, want) {
      var vs = ['b2p', 'p2b', 'd2p', 'p2d'], v = want && vs.indexOf(want) >= 0 ? want : R.pick(vs), k;
      if (level === 1) k = R.pick([500, 250, 750, 200, 100, 400, 600, 800, 300, 50, 10, 900, 20, 700]);
      else if (level === 2) k = R.chance(0.3) ? R.pick([125, 375, 625, 875, 25, 75]) : R.int(1, 99) * 10;
      else k = R.pick([125, 375, 625, 875, 1250, 1500, 1200, 1100, 45, 5, 1750, 30, 8, 2500]);
      var kz = level === 3 && v === 'b2p' && R.chance(0.5);
      return { v: v, k: k, kz: kz ? R.int(2, 4) : 0 };
    },
    build: function (p) {
      var X = F.reduce(th(p.k)), P = D.times100(X), ps = D.pct(X) + ' %', xs = ds(X), H = M(Math.round(p.k / 10), 100);
      var hund = p.k % 10 === 0 ? fq(H) : fq(M(p.k, 1000));
      if (p.v === 'b2p') {
        var f0 = p.kz ? M(X.n * p.kz, X.d * p.kz) : X;
        return { prompt: fr(f0) + ' = ? %', answer: decAns(P, { post: '%' }),
          check: function (inp) { return pctCheck(inp, X, f0); },
          hints: [p.kz ? 'Kürze zuerst: ' + fq(f0) + ' = ' + fq(X) + '.' : 'Prozent heißt *Hundertstel*.', 'Erweitere oder kürze auf den Nenner 100' + (X.d > 100 || 100 % X.d ? ' (oder 1000)' : '') + '.', fq(X) + ' = ' + hund + ' = ' + xs, 'Dezimalzahl mal 100 → Prozent.'],
          solution: [fq(f0) + (p.kz ? ' = ' + fq(X) : '') + ' = ' + hund + ' = ' + xs + ' = [' + ps + ']'], why: 'prozent-100' };
      }
      if (p.v === 'p2b') {
        var big = X.n > X.d;
        return { prompt: '[' + ps + '] als Bruch' + (big ? ' (oder gemischte Zahl)' : '') + ' – vollständig gekürzt:', answer: { type: 'frac', whole: big ? 'optional' : 'none', value: X, lowest: true },
          check: function (inp) {
            var f = G.readFrac(inp); if (!f) return { incomplete: true, msg: 'Trage Zähler und Nenner ein.' }; if (f === 'zero') return G.ZERO;
            var shown = inp.w ? M(inp.n || 0, inp.d || 1) : f;
            if (F.eq(f, X)) return F.isLowest(shown) ? { ok: true } : E('nichtvoll', 'Der Wert stimmt! Jetzt noch *vollständig kürzen*.');
            if (X.n !== X.d && F.eq(f, M(X.d, X.n))) return E('swap', 'Zähler und Nenner sind vertauscht: ' + ps + ' = ' + hund + ' – die Hundert gehört in den Nenner.');
            if (eqAny(f, [times(X, 10), over(X, 10), times(X, 100), over(X, 100)])) return E('prozent', 'Prozent heißt *von Hundert*: ' + ps + ' = {' + D.pct(X).replace(',', '') + '/' + (p.k % 10 ? 1000 : 100) + '}. Achte auf den Nenner.');
            return E('prozent', ps + ' = ' + hund + '. Kürze dann vollständig.');
          },
          hints: ['Prozent heißt „von Hundert“.', ps + ' = ' + hund, 'Kürze ' + hund + ' – welche Zahl teilt Zähler und Nenner?', 'Kürze so lange, bis kein gemeinsamer Teiler mehr da ist.'],
          solution: [ps + ' = ' + hund + ' = [' + fr(X) + ']'] };
      }
      if (p.v === 'd2p') return { prompt: '[' + xs + '] = ? %', answer: decAns(P, { post: '%' }),
        check: function (inp) { return pctCheck(inp, X); },
        hints: ['Prozent = Hundertstel.', xs + ' = ' + hund, 'Mal 100: Das Komma rückt um *2* Stellen nach rechts.', 'Fehlen Stellen, hänge Nullen an: 0,5 = 0,50.'],
        solution: [xs + ' = ' + hund + ' = [' + ps + ']'], why: 'komma' };
      return { prompt: '[' + ps + '] als Dezimalzahl:', answer: decAns(X),
        check: function (inp) {
          var g = readDec(inp); if (!g) return incDec();
          if (F.eq(g.f, X)) return { ok: true };
          if (F.eq(g.f, P)) return E('prozent', 'Das ist noch die Prozentzahl. ' + ps + ' sind Hundertstel: geteilt durch 100.');
          if (F.eq(g.f, times(X, 10)) && P.n < 10 * P.d) return E('nullen', ps + ' sind nur ' + D.pct(X) + ' *Hundertstel* – die Zehntelstelle bleibt 0.');
          return decErr(g.f, X) || E('prozent', ps + ' = ' + hund + '. Schreibe das als Dezimalzahl.');
        },
        hints: ['Prozent heißt Hundertstel.', ps + ' = ' + hund, 'Geteilt durch 100: Das Komma rückt um 2 Stellen nach links.', 'Bei Zahlen unter 10 % steht an der Zehntelstelle eine 0.'],
        solution: [ps + ' = ' + hund + ' = [' + xs + ']'], why: 'komma' };
    }
  });

  // Hundertertafel: how much is coloured?
  reg({ id: 'prozent_gitter', skill: 'prozent', tags: ['visual', 'short'],
    params: function (level, R) {
      var k = level === 1 ? R.pick([10, 20, 25, 50, 30, 40, 60, 75, 5]) : R.int(1, 99);
      return { k: k, as: level === 1 ? 'pct' : R.pick(['pct', 'dec', 'frac']) };
    },
    build: function (p) {
      var X = M(p.k, 100), red = F.reduce(X), vis = { type: 'bar', kind: 'rechteck', rows: 10, cols: 10, shaded: range(p.k) };
      if (p.as === 'frac') return { prompt: 'Welcher Anteil ist gefärbt? Gib ihn als *Bruch* an – vollständig gekürzt.', visual: vis, answer: { type: 'frac', whole: 'none', value: red },
        check: function (inp) { var f = G.readFrac(inp); if (!f) return { incomplete: true, msg: 'Trage Zähler und Nenner ein.' }; if (f === 'zero') return G.ZERO; if (F.eq(f, X)) return F.isLowest(f) ? { ok: true } : E('nichtvoll', 'Der Wert stimmt ({' + p.k + '/100})! Jetzt noch vollständig kürzen.'); if (F.eq(f, M(100 - p.k, 100))) return E('part', 'Du hast die *weißen* Kästchen gezählt. Gefragt ist der gefärbte Anteil.'); if (F.eq(f, M(p.k, 100 - p.k))) return E('part', 'Vergleiche die gefärbten Kästchen mit *allen* 100 Kästchen.'); return E('count', 'Zähle die gefärbten Kästchen: Jede volle Reihe sind 10.'); },
        hints: ['Wie viele Kästchen sind es insgesamt?', 'Zähle die gefärbten: volle Reihen sind je 10.', 'Gefärbt: ' + p.k + ' von 100 → {' + p.k + '/100}.', 'Kürze vollständig.'], solution: ['{' + p.k + '/100}' + (F.same(red, X) ? '' : ' = [' + fq(red) + ']')], solutionVisual: vis };
      var pct = p.as === 'pct', val = pct ? M(p.k, 1) : X;
      return { prompt: 'Welcher Anteil ist gefärbt? Gib ihn ' + (pct ? 'in *Prozent*' : 'als *Dezimalzahl*') + ' an.', visual: vis, answer: decAns(val, { post: pct ? '%' : null }),
        check: function (inp) {
          var g = readDec(inp); if (!g) return incDec();
          if (F.eq(g.f, val)) return { ok: true };
          if (F.eq(g.f, pct ? M(100 - p.k, 1) : M(100 - p.k, 100))) return E('part', 'Du hast die *weißen* Kästchen gezählt. Gefragt ist der gefärbte Anteil.');
          if (pct && F.eq(g.f, X)) return E('prozent', 'Das ist die Dezimalzahl. In Prozent: ' + p.k + ' von 100 = ' + p.k + ' %.');
          if (!pct && F.eq(g.f, M(p.k, 1))) return E('prozent', 'Das ist der Prozentwert. Als Dezimalzahl: ' + p.k + ' Hundertstel.');
          return decErr(g.f, val) || E('count', 'Zähle die gefärbten Kästchen noch einmal: Jede volle Reihe sind 10.');
        },
        hints: ['Das Quadrat hat 10 · 10 = 100 Kästchen.', 'Zähle die gefärbten: volle Reihen sind je 10.', p.k + ' von 100 sind gefärbt.', pct ? p.k + ' von 100 = ' + p.k + ' %' : p.k + ' Hundertstel als Dezimalzahl.'],
        solution: [p.k + ' von 100 = {' + p.k + '/100} = ' + ds(X) + ' = [' + p.k + ' %]'], solutionVisual: vis };
    }
  });

  // Sachaufgaben: Anteil in Prozent, wer trifft besser?
  var SACH = [
    { t: 'Lena wirft [{n}] von [{d}] Freiwürfen in den Korb.', q: 'Wie viel Prozent hat sie getroffen?' },
    { t: 'In der 6b sind [{n}] von [{d}] Kindern mit dem Fahrrad gekommen.', q: 'Wie viel Prozent der Klasse sind das?' },
    { t: 'Tom hat [{n}] von [{d}] Aufgaben richtig.', q: 'Wie viel Prozent sind das?' },
    { t: 'Von [{d}] Äpfeln in der Kiste sind [{n}] rot.', q: 'Wie viel Prozent der Äpfel sind rot?' }];
  var RATE = [[3, 4], [4, 5], [3, 5], [7, 10], [9, 20], [12, 25], [18, 25], [3, 8], [5, 8], [7, 8], [13, 20], [17, 25], [21, 50], [33, 50], [11, 20], [24, 30], [6, 24], [15, 20], [9, 12]];
  var PAIRS = [[[3, 5], [5, 8]], [[3, 4], [7, 10]], [[4, 5], [7, 8]], [[2, 5], [3, 8]], [[13, 20], [16, 25]], [[7, 10], [18, 25]], [[3, 4], [15, 20]], [[9, 12], [13, 16]], [[5, 8], [12, 20]], [[11, 20], [14, 25]]];
  reg({ id: 'dz_sach', skill: 'prozent', tags: ['world', 'short'],
    params: function (level, R, want) {
      if (want === 'wer' || (want !== 'anteil' && level >= 2 && R.chance(0.5))) { var pr = R.pick(PAIRS); return { v: 'wer', a: pr[0], b: pr[1], sw: R.int(0, 1), who: R.int(0, 3) }; }
      var r = R.pick(level === 1 ? RATE.slice(0, 12) : RATE); return { v: 'anteil', n: r[0], d: r[1], c: R.int(0, SACH.length - 1) };
    },
    build: function (p) {
      if (p.v === 'wer') {
        var A = p.sw ? p.b : p.a, B = p.sw ? p.a : p.b, fa = M(A[0], A[1]), fb = M(B[0], B[1]), c = F.cmp(fa, fb);
        var N = [['Mia', 'Ben'], ['Lea', 'Tom'], ['Lukas', 'Nuka'], ['Ella', 'Finn']][p.who];
        var opts = [opt('a', N[0]), opt('b', N[1]), opt('eq', 'beide gleich gut')], corr = c > 0 ? 'a' : c < 0 ? 'b' : 'eq', wr = {};
        var expl = N[0] + ': ' + fq(fa) + ' = ' + ds(fa) + ' = ' + pc(fa) + ',  ' + N[1] + ': ' + fq(fb) + ' = ' + ds(fb) + ' = ' + pc(fb);
        opts.forEach(function (o) { if (o.id !== corr) wr[o.id] = { err: o.id !== 'eq' && ((o.id === 'a' ? A[0] : B[0]) > (o.id === 'a' ? B[0] : A[0])) ? 'zaehlervgl' : 'vergleich', msg: 'Nicht die Anzahl der Treffer zählt, sondern der *Anteil*. Wandle beide in Prozent (oder Dezimalzahlen) um und vergleiche.' }; });
        return { skill: 'dvergleich', prompt: 'Torwandschießen: ' + N[0] + ' trifft [' + A[0] + '] von [' + A[1] + '] Schüssen, ' + N[1] + ' trifft [' + B[0] + '] von [' + B[1] + '].', sub: 'Wer hat den größeren Anteil getroffen?',
          answer: { type: 'choice', options: opts, correct: corr }, check: function (inp) { return checkChoice(corr, inp, wr); },
          hints: ['Die beiden hatten verschieden viele Schüsse – also nicht nur die Treffer zählen.', 'Anteil von ' + N[0] + ': ' + fq(fa) + ', von ' + N[1] + ': ' + fq(fb) + '.', 'Wandle beide in Dezimalzahlen oder Prozent um.', fq(fa) + ' = ' + ds(fa) + '.  Und ' + fq(fb) + '?'],
          solution: [expl, c ? (c > 0 ? N[0] : N[1]) + ' hat den größeren Anteil getroffen.' : 'Beide haben gleich gut getroffen.'] };
      }
      var f0 = M(p.n, p.d), v = F.reduce(f0), S = SACH[p.c];
      return { prompt: S.t.replace('{n}', p.n).replace('{d}', p.d) + ' ' + S.q, answer: decAns(D.times100(v), { post: '%' }),
        check: function (inp) { return pctCheck(inp, v, f0); },
        hints: ['Der Anteil als Bruch: ' + p.n + ' von ' + p.d + ' = ' + fq(f0) + '.', F.same(v, f0) ? 'Bringe den Bruch auf den Nenner 100 (oder 1000).' : 'Kürze zuerst: ' + fq(f0) + ' = ' + fq(v) + '.', fq(v) + ' = ' + ds(v), 'Prozent: mal 100.'],
        solution: [fq(f0) + (F.same(v, f0) ? '' : ' = ' + fq(v)) + ' = ' + ds(v) + ' = [' + pc(v) + ']'] };
    }
  });

  // ================================================================ S – Merkzahlen

  var MERK = { 1: [[1, 10], [1, 100], [1, 5], [1, 4], [1, 3], [1, 2], [1, 9], [2, 3], [1, 8]],
               2: [[3, 4], [2, 5], [3, 5], [4, 5], [3, 10], [1, 20], [1, 50], [1, 25], [3, 8]],
               3: [[5, 8], [7, 8], [1, 6], [5, 6], [9, 10], [7, 10], [1, 1000], [2, 9], [4, 9]] };
  reg({ id: 'merk', skill: 'merk', tags: ['convert', 'short'],
    params: function (level, R, want) {
      var pool = MERK[1].concat(level >= 2 ? MERK[2] : []).concat(level >= 3 ? MERK[3] : []);
      var a = R.pick(level >= 2 && R.chance(0.35) ? MERK[level] : pool);
      var dirs = ['f2d', 'f2p', 'd2f', 'p2f', 'd2p'];
      return { n: a[0], d: a[1], dir: want && dirs.indexOf(want) >= 0 ? want : R.pick(dirs) };
    },
    build: function (p) {
      var f = M(p.n, p.d), term = D.isTerm(f), xs = dp(f), P = D.times100(f), pTerm = D.isTerm(P);
      var ps = pTerm ? D.pct(f) + ' %' : '≈ ' + D.pct(f) + ' %';
      var line = fq(f) + ' = ' + xs + ' ' + (pTerm ? '= ' : '') + ps;
      var tip = 'Merke: ' + line;
      var hints = ['Denk an deine Lernkarten: ' + fq(f) + ' – Vorderseite, Rückseite?', term ? 'Bring den Nenner auf 10, 100 oder 1000: ' + fq(f) + ' = ' + fq(M(f.n * D.tenDen(f) / f.d, D.tenDen(f))) + '.' : p.n + ' : ' + p.d + ' hört nie auf – es gibt eine Periode.', 'Prozent = Hundertstel: Dezimalzahl mal 100.', tip];
      var sol = [line];
      if (p.dir === 'f2d') return { prompt: fq(f) + ' = ? (Dezimalzahl)', answer: decAns(f, { periodic: !term }),
        check: function (inp) {
          var g = readDec(inp); if (!g) return incDec(!term);
          if (F.eq(g.f, f)) return { ok: true };
          if (!term && !g.per && eqAny(g.f, [D.round(f, 1), D.round(f, 2), D.round(f, 3), D.round(f, 4), D.trunc(f, 2), D.trunc(f, 3), D.trunc(f, 4)])) return E('periode', p.n + ' : ' + p.d + ' hört nie auf – trage die Ziffer, die sich wiederholt, bei *Periode* ein.');
          return decErr(g.f, f, f) || E('arith', 'Rechne ' + p.n + ' : ' + p.d + ' oder erweitere auf 10, 100, 1000.');
        }, hints: hints, solution: sol, why: term ? 'gleich' : 'drittel' };
      if (p.dir === 'f2p' || p.dir === 'd2p') {
        var given = p.dir === 'f2p' ? fq(f) : '[' + xs + ']';
        return { prompt: given + ' = ? %', sub: pTerm ? null : 'Runde auf 2 Stellen nach dem Komma.', answer: decAns(P, { post: '%', round: pTerm ? null : 2 }),
          check: function (inp) {
            var g = readDec(inp);
            if (g && !pTerm && g.per && F.eq(g.f, P)) return { ok: true, note: 'Genau! Gerundet schreibt man ' + ps + '.' };
            return pctCheck(inp, f, p.dir === 'f2p' ? f : null, !pTerm);
          }, hints: hints, solution: sol, why: 'gleich' };
      }
      var givenS = p.dir === 'd2f' ? '[' + xs + ']' : '[' + (pTerm ? D.pct(f) : dp(P)) + ' %]';
      return { prompt: givenS + ' = ? (Bruch, vollständig gekürzt)', answer: { type: 'frac', whole: 'none', value: f },
        check: function (inp) {
          var g = G.readFrac(inp); if (!g) return { incomplete: true, msg: 'Trage Zähler und Nenner ein.' }; if (g === 'zero') return G.ZERO;
          if (F.eq(g, f)) return F.isLowest(g) ? { ok: true } : E('nichtvoll', 'Der Wert stimmt – jetzt noch vollständig kürzen.');
          if (!term && eqAny(g, [M(33, 100), M(3, 10), M(333, 1000), M(66, 100), M(67, 100), M(11, 100), M(111, 1000), M(1, 3)])) return E('periode', 'Die Periode heißt: Es geht unendlich weiter. Das ist kein Zehnerbruch – es ist eine Merkzahl: Welcher Bruch ergibt ' + xs + '?');
          return E('arith', 'Denk an deine Merkkarten: Welcher Bruch gehört zu ' + (p.dir === 'd2f' ? xs : D.pct(f) + ' %') + '?');
        }, hints: hints, solution: sol, why: term ? 'gleich' : 'drittel' };
    }
  });

  // ================================================================ T – Vergleichen & ordnen

  // show a number in one of three ways
  function show(f, how) { return how === 'pct' ? (D.isTerm(D.times100(f)) ? D.pct(f) + ' %' : null) : how === 'frac' ? fr(f) : D.isTerm(f) ? ds(f) : dp(f); }
  reg({ id: 'dez_vergleich', skill: 'dvergleich', tags: ['convert', 'short'],
    params: function (level, R, want) {
      var v = want || (level === 1 ? 'dd' : R.pick(level === 2 ? ['dd', 'mix', 'mix'] : ['dd', 'mix', 'mix', 'mix']));
      if (v === 'dd') {
        var kind = R.pick(level === 1 ? ['laenge', 'laenge', 'gleichlang'] : ['laenge', 'null', 'laenge', 'drei', 'gleichlang']), a, b, t = R.int(1, 8);
        if (kind === 'laenge') { a = t * 100; b = R.chance(0.7) ? (t - 1) * 100 + R.int(1, 9) * 10 + R.int(0, 9) : t * 100 + R.int(1, 9) * 10 + R.int(0, 9); }   // 0,5 vs 0,45
        else if (kind === 'gleichlang') { a = t * 100 + R.int(0, 9) * 10; b = a + (R.chance(0.5) ? 1 : -1) * R.int(1, 3) * 10; if (b <= 0) b = a + 20; }
        else if (kind === 'null') { a = b = t * 100; }                                                  // 0,7 vs 0,70
        else { a = t * 100 + R.int(1, 9); b = t * 100 + R.int(1, 9) * 10; }                            // 0,305 vs 0,35
        var big = level === 3 && R.chance(0.5) ? R.int(1, 3) * 1000 : 0;
        return { v: 'dd', a: a + big, b: b + big, z: kind === 'null' ? 1 : 0, sw: R.int(0, 1) };
      }
      // mixed: fraction / percent / decimal, close together
      var pairs = [[[3, 5], 580, 'frac', 'dec'], [[1, 2], 450, 'pct', 'dec'], [[1, 3], 330, 'frac', 'dec'], [[3, 8], 370, 'frac', 'pct'], [[3, 4], 750, 'frac', 'pct'], [[2, 5], 400, 'frac', 'dec'],
        [[1, 4], 250, 'pct', 'frac'], [[2, 3], 670, 'frac', 'pct'], [[7, 20], 340, 'frac', 'dec'], [[1, 8], 120, 'frac', 'pct'], [[4, 5], 850, 'frac', 'dec'], [[3, 5], 600, 'pct', 'dec'],
        [[1, 9], 110, 'frac', 'dec'], [[5, 8], 630, 'frac', 'pct'], [[9, 20], 450, 'frac', 'pct'], [[1, 5], 250, 'frac', 'pct'], [[7, 10], 700, 'frac', 'dec'], [[3, 20], 150, 'pct', 'frac']];
      var pk = R.pick(level === 2 ? pairs.slice(0, 12) : pairs);
      return { v: 'mix', f: pk[0], x: pk[1], h1: pk[2], h2: pk[3], sw: R.int(0, 1) };
    },
    build: function (p) {
      var A, B, la, lb;
      if (p.v === 'dd') {
        A = th(p.a); B = th(p.b);
        la = ds(A); lb = p.z ? D.str(B, D.places(B) + 1) : ds(B);
      } else {
        A = M(p.f[0], p.f[1]); B = th(p.x);
        la = show(A, p.h1) || fr(A); lb = p.h2 === 'frac' ? fr(F.reduce(B)) : show(B, p.h2);
      }
      if (p.sw) { var t = A; A = B; B = t; var tl = la; la = lb; lb = tl; }
      var c = F.cmp(A, B), corr = signId(c);
      var allDec = 'Als Dezimalzahlen: ' + (D.isTerm(A) ? ds(A) : dp(A)) + ' und ' + (D.isTerm(B) ? ds(B) : dp(B)) + '.';
      var L = Math.max(D.isTerm(A) ? D.places(A) : 4, D.isTerm(B) ? D.places(B) : 4, 1);
      var padA = D.isTerm(A) ? D.str(A, L) : dp(A), padB = D.isTerm(B) ? D.str(B, L) : dp(B);
      var wr = {};
      SIGNS.forEach(function (o) {
        if (o.id === corr) return;
        if (o.id === 'eq') { wr.eq = { err: 'vergleich', msg: 'Gleich groß sind die beiden nicht. ' + (p.v === 'mix' ? allDec : 'Hänge Nullen an, bis beide gleich viele Stellen haben.') }; return; }
        var byLen = p.v === 'dd' && digitsAsInt(la) !== null && sgn(digitsAsInt(la) - digitsAsInt(lb)) === (o.id === 'lt' ? -1 : 1) && D.places(A) !== D.places(B);
        if (c === 0) wr[o.id] = { err: 'laenger', msg: 'Hänge Nullen an: ' + padA + ' und ' + padB + '. Was fällt dir auf?' };
        else if (byLen) wr[o.id] = { err: 'laenger', msg: 'Mehr Ziffern heißt nicht größer! Hänge Nullen an, damit beide gleich viele Stellen haben: ' + padA + ' und ' + padB + '. Vergleiche jetzt Stelle für Stelle.' };
        else wr[o.id] = { err: p.v === 'mix' ? 'vergleich' : 'zeichen', msg: (p.v === 'mix' ? 'Wandle zuerst beide in Dezimalzahlen um. ' : 'Vergleiche Stelle für Stelle von links. ') + 'Die *offene Seite* des Zeichens zeigt zur größeren Zahl.' };
      });
      return { prompt: 'Setze <, > oder = ein:   [' + la + ']  ▢  [' + lb + ']', answer: { type: 'choice', options: SIGNS, correct: corr, signs: true },
        check: function (inp) { return checkChoice(corr, inp, wr); },
        hints: p.v === 'mix' ? ['Bringe beide in dieselbe Form – am einfachsten Dezimalzahlen.', allDec, 'Hänge Nullen an, bis beide gleich viele Stellen haben: ' + padA + ' und ' + padB + '.', 'Vergleiche Stelle für Stelle von links.']
          : ['Vergleiche zuerst die Ganzen (vor dem Komma).', 'Hänge Nullen an, bis beide gleich viele Stellen nach dem Komma haben.', padA + ' und ' + padB, 'Vergleiche jetzt Stelle für Stelle von links. Die offene Seite zeigt zur größeren Zahl.'],
        solution: [(p.v === 'mix' ? allDec + ' ' : '') + padA + ' ' + sym(c) + ' ' + padB, la + ' ' + sym(c) + ' ' + lb],
        demo: { type: 'numline', max: Math.max(1, Math.ceil(Math.max(F.value(A), F.value(B)))), ticks: [10], marks: [{ n: A.n, d: A.d, col: 0, text: la }, { n: B.n, d: B.d, col: 1, text: lb, below: true }] }, why: 'laenger' };
    }
  });
  function sgn(x) { return x < 0 ? -1 : x > 0 ? 1 : 0; }
  function digitsAsInt(s) { var m = /^\d+,(\d+)$/.exec(s); return m ? parseInt(m[1], 10) : null; }

  // ordering cards (the worksheet's list: 5/10, 1/2, 20 %, 3/25, 20/50, 15/25, 50 %, 4/5, 30 %, 7/10, 90 %, 25 %)
  var SHEET = [[5, 10, 'frac'], [1, 2, 'frac'], [20, 100, 'pct'], [3, 25, 'frac'], [20, 50, 'frac'], [15, 25, 'frac'], [50, 100, 'pct'], [4, 5, 'frac'], [30, 100, 'pct'], [7, 10, 'frac'], [90, 100, 'pct'], [25, 100, 'pct']];
  reg({ id: 'dez_ordnen', skill: 'dvergleich', tags: ['concept', 'challenge'],
    params: function (level, R) {
      var dir = R.chance(0.5) ? 'asc' : 'desc', cards = [], seen = {};
      function add(n, d, how) { var k = n * 1000 / d + how; if (seen[k] || cards.length >= (level === 1 ? 4 : 5)) return; seen[k] = 1; cards.push([n, d, how]); }
      if (level === 1) {                                     // decimals only, the "longer is bigger?" trap
        var t = R.int(2, 7), base = [t * 100, t * 100 + R.int(1, 9) * 10 + R.int(1, 9), t * 100 + R.int(1, 9), (t + 1) * 100, t * 100 + 50, t * 10];
        R.shuffle(base).forEach(function (x) { add(x, 1000, 'dec'); });
      } else if (level === 2) {                              // decimals and percents
        R.shuffle([R.int(1, 9) * 100, R.int(10, 99) * 10, R.int(1, 9) * 100 + 50, R.int(1, 99) * 10, R.int(1, 9) * 10]).forEach(function (x, i) { add(x, 1000, i % 2 ? 'pct' : 'dec'); });
      } else {                                               // like the worksheet: fractions, decimals, percents, equal ones next to each other
        R.shuffle(SHEET).forEach(function (c) { add(c[0], c[1], c[2] === 'pct' ? 'pct' : R.chance(0.3) ? 'dec' : 'frac'); });
      }
      return { cards: R.shuffle(cards), dir: dir };
    },
    build: function (p) {
      var vals = p.cards.map(function (c) { return M(c[0], c[1]); }), asc = p.dir === 'asc';
      var labels = p.cards.map(function (c, i) { var f = vals[i]; return c[2] === 'pct' ? D.pct(f) + ' %' : c[2] === 'dec' ? ds(f) : fq(f); });
      var order = range(vals.length).sort(function (i, j) { return asc ? F.cmp(vals[i], vals[j]) || i - j : F.cmp(vals[j], vals[i]) || i - j; });
      function valid(o, up) { for (var i = 1; i < o.length; i++) { var c = F.cmp(vals[o[i - 1]], vals[o[i]]); if (up ? c > 0 : c < 0) return false; } return true; }
      var help = { type: 'numline', max: 1, ticks: [10], marks: vals.map(function (f, i) { return { n: f.n, d: f.d, col: i % 4, text: labels[i], below: i % 2 === 1 }; }) };
      var asDec = vals.map(function (f, i) { return labels[i] + (p.cards[i][2] === 'dec' ? '' : ' = ' + ds(f)); });
      return { prompt: 'Ordne ' + (asc ? '*vom kleinsten zum größten*.' : '*vom größten zum kleinsten*.'), sub: 'Tippe die Karten nacheinander an. Gleich große Zahlen dürfen in beliebiger Reihenfolge nebeneinander stehen.',
        answer: { type: 'order', cards: p.cards.map(function (c, i) { return { n: vals[i].n, d: vals[i].d, label: labels[i] }; }), dir: p.dir, correct: order, help: help, helpLabel: '📏 Zahlenstrahl zeigen (Hilfe)' },
        check: function (inp) {
          var o = inp && inp.order;
          if (!o || o.length < vals.length) return { incomplete: true, msg: 'Lege alle Karten in die Reihe.' };
          if (valid(o, asc)) return { ok: true };
          if (valid(o, !asc)) return E('zeichen', 'Gut sortiert – aber andersherum! Gefragt ist ' + (asc ? 'vom *kleinsten* zum größten.' : 'vom *größten* zum kleinsten.'));
          for (var i = 0; i < o.length; i++) for (var j = i + 2; j < o.length; j++) if (F.eq(vals[o[i]], vals[o[j]])) {
            for (var m = i + 1; m < j; m++) if (!F.eq(vals[o[m]], vals[o[i]])) return E('gleichordnen', '[' + labels[o[i]] + '] und [' + labels[o[j]] + '] sind *gleich groß* – sie gehören direkt nebeneinander.', { bad: [i, j], demo: help });
          }
          var lens = o.map(function (x) { return p.cards[x][2] === 'dec' ? (digitsAsInt(labels[x]) || 0) : null; });
          if (lens.every(function (x) { return x !== null; })) { var byInt = true; for (var q = 1; q < lens.length; q++) if (asc ? lens[q - 1] > lens[q] : lens[q - 1] < lens[q]) byInt = false; if (byInt) return E('laenger', 'Du hast nach den Ziffern hinter dem Komma sortiert, als wären es ganze Zahlen. Hänge Nullen an, damit alle gleich viele Stellen haben – dann vergleichen.', { demo: help }); }
          for (var k = 1; k < o.length; k++) { var cc = F.cmp(vals[o[k - 1]], vals[o[k]]); if (asc ? cc > 0 : cc < 0) return E('vergleich', 'Schau dir [' + labels[o[k - 1]] + '] und [' + labels[o[k]] + '] an (Platz ' + k + ' und ' + (k + 1) + '): Welche Zahl ist größer? Tipp: beide als Dezimalzahl schreiben.', { bad: [k - 1, k], demo: help }); }
          return E('vergleich', 'Noch nicht ganz richtig sortiert.');
        },
        hints: ['Bringe alle Zahlen in dieselbe Form – am besten Dezimalzahlen.', asDec.join(',  '), 'Hänge Nullen an, bis alle gleich viele Stellen haben. Dann Stelle für Stelle vergleichen.', 'Gleich große Zahlen kommen direkt nebeneinander.'],
        solution: [asDec.join(',  '), order.map(function (i) { return '[' + labels[i] + ']'; }).reduce(function (s, x, i) { if (!i) return x; return s + ' ' + sym(F.cmp(vals[order[i - 1]], vals[order[i]])) + ' ' + x; }, '')],
        solutionVisual: help, demo: help, why: 'gleich' };
    }
  });

  // ================================================================ Warum? (Kapitel 3)
  var BANK3 = [
    { id: 'laenger', q: 'Lea sagt: „0,45 ist größer als 0,5, weil 45 größer als 5 ist.“ Stimmt das?',
      ok: 'Nein. 0,5 = 0,50 – das sind 50 Hundertstel, und 50 Hundertstel sind mehr als 45 Hundertstel.',
      bad: [['Ja, die Zahl mit mehr Ziffern ist immer größer.', 'Mehr Ziffern heißt nicht größer: 0,5 = 0,50 > 0,45. Hänge Nullen an und vergleiche Stelle für Stelle.'],
            ['Man kann 0,45 und 0,5 nicht vergleichen.', 'Doch: Hänge eine Null an (0,50) – dann haben beide gleich viele Stellen.']] },
    { id: 'null-hinten', q: 'Warum ist 0,7 genauso viel wie 0,70?',
      ok: '7 Zehntel sind 70 Hundertstel. Eine Null am Ende hinter dem Komma ändert den Wert nicht.',
      bad: [['Weil man Nullen immer weglassen darf.', 'Nicht immer! 0,07 ist nicht 0,7. Nur Nullen *am Ende* hinter dem Komma darf man weglassen.'],
            ['Das stimmt nicht – 0,70 ist mehr.', '{7/10} = {70/100}: genau gleich viel, nur feiner eingeteilt.']] },
    { id: 'drittel', q: 'Warum ist {1/3} nicht genau 0,33?',
      ok: '1 : 3 hört nie auf: 0,333… Die 3 wiederholt sich unendlich oft (Periode 0,⟨3⟩). 0,33 ist nur gerundet.',
      bad: [['Weil man {1/3} gar nicht als Dezimalzahl schreiben kann.', 'Doch – mit Periode: 0,⟨3⟩. Abbrechend geht es nicht, deshalb ist 0,33 nur gerundet.'],
            ['Doch, {1/3} ist genau 0,33.', '0,33 · 3 = 0,99 – das ist nicht 1. Richtig: {1/3} = 0,⟨3⟩.']] },
    { id: 'abbrechen', q: 'Warum kann man {3/8} ohne Division umwandeln, {3/7} aber nicht?',
      ok: '8 passt in 1000 (8 · 125 = 1000), also {3/8} = {375/1000}. 7 passt in keine Stufenzahl (10, 100, 1000 …) – da hilft nur die Division.',
      bad: [['Weil 8 eine gerade Zahl ist.', 'Auch 6 ist gerade, aber {1/6} = 0,1⟨6⟩. Entscheidend: Erreicht der Nenner 10, 100 oder 1000?'],
            ['Weil 7 größer ist als 3.', 'Das spielt keine Rolle. Es kommt auf den Nenner an: 8 passt in 1000, 7 in keine Stufenzahl.']] },
    { id: 'prozent-100', q: 'Warum ist 25 % dasselbe wie {1/4}?',
      ok: 'Prozent heißt „von Hundert“: 25 % = {25/100}. Gekürzt durch 25 ist das {1/4}.',
      bad: [['Weil 25 und 4 zusammen ungefähr 30 sind.', 'Das hat keinen Grund. 25 % = {25/100} = {1/4} (gekürzt durch 25).'],
            ['Weil 4 · 25 = 100 ist – mehr steckt nicht dahinter.', 'Fast! Der Grund: 25 % = {25/100}, und {25/100} lässt sich zu {1/4} kürzen.']] },
    { id: 'komma', q: 'Tom sagt: „0,07 = 7 %“. Mia sagt: „0,07 = 70 %“. Wer hat recht?',
      ok: 'Tom. 0,07 sind 7 Hundertstel – und Prozent heißt Hundertstel: 7 %.',
      bad: [['Mia, weil man nur die Null weglassen muss.', '0,07 = {7/100} = 7 %. 70 % wären 0,70.'],
            ['Beide, das ist dasselbe.', '7 % und 70 % sind sehr verschieden: {7/100} und {70/100}.']] },
    { id: 'runden', q: 'Warum rundet man 0,57142… auf 0,5714 und nicht auf 0,5715?',
      ok: 'Die 5. Stelle nach dem Komma entscheidet: Sie ist eine 2. Bei 0, 1, 2, 3, 4 wird abgerundet.',
      bad: [['Weil man immer abrundet.', 'Nein: Ist die nächste Ziffer 5 oder größer, wird aufgerundet ({5/7} ≈ 0,7143).'],
            ['Weil die 4. Stelle eine 4 ist.', 'Die Rundungsstelle selbst entscheidet nicht – sondern die Ziffer *danach* (die 5. Stelle).']] },
    { id: 'stellentafel', q: 'Warum schreibt man {7/100} als 0,07 und nicht als 0,7?',
      ok: 'Die 7 sind Hundertstel – Hundertstel stehen an der 2. Stelle nach dem Komma. Auf die Zehntelstelle kommt eine 0.',
      bad: [['Weil man immer eine 0 vor die 7 schreibt.', '{7/10} = 0,7 – da nicht. Es kommt auf die Stelle an: Hundertstel = 2. Stelle nach dem Komma.'],
            ['Weil 100 zwei Nullen hat und man das Komma verschiebt.', 'Merke: Wir schieben keine Kommas! Wir überlegen, an welcher Stelle der Stellenwerttafel die 7 steht: Hundertstel.']] },
    { id: 'gleich', q: '{1/2}, 0,5 und 50 % – was stimmt?',
      ok: 'Es ist dreimal dieselbe Zahl, nur verschieden geschrieben: als Bruch, als Dezimalzahl und in Prozent.',
      bad: [['50 % ist am größten, weil 50 die größte Zahl ist.', 'Die Schreibweise täuscht: 50 % = {50/100} = {1/2} = 0,5.'],
            ['0,5 ist am kleinsten, weil vorne eine 0 steht.', '0,5 = 5 Zehntel = {1/2} = 50 %. Alle drei sind gleich.']] },
    { id: 'mehrals100', q: 'Kann es mehr als 100 % geben?',
      ok: 'Ja. 100 % ist ein Ganzes. {5/4} = 1,25 = 125 % ist mehr als ein Ganzes.',
      bad: [['Nein, 100 % ist immer das Höchste.', '100 % = 1 Ganzes. Unechte Brüche sind mehr: {3/2} = 1,5 = 150 %.'],
            ['Nur bei Geld.', 'Das gilt für alle Zahlen: {5/4} = 1,25 = 125 %.']] },
    { id: 'dreiacht', q: 'Robin sagt: „{3/8} = 0,38, weil oben 3 und unten 8 steht.“ Was stimmt?',
      ok: 'Robin irrt sich. {3/8} = 3 : 8 = 0,375 (oder {375/1000}). Zähler und Nenner darf man nicht einfach hintereinander schreiben.',
      bad: [['Robin hat recht.', '0,38 sind 38 Hundertstel. {3/8} = {375/1000} = 0,375.'],
            ['{3/8} = 3,8.', '3,8 ist mehr als 3 Ganze! {3/8} ist weniger als 1: 3 : 8 = 0,375.']] }
  ];
  var BY3 = {}; BANK3.forEach(function (b) { BY3[b.id] = b; });
  reg({ id: 'warum3', skill: 'dz_warum', tags: ['why', 'short'],
    params: function (level, R, want) { return { id: want && BY3[want] ? want : R.pick(BANK3).id, o: R.int(0, 2) }; },
    build: function (p) {
      var b = BY3[p.id], opts = rot([opt('ok', b.ok)].concat(b.bad.map(function (x, i) { return opt('b' + i, x[0]); })), p.o || 0), wr = {};
      b.bad.forEach(function (x, i) { wr['b' + i] = { err: 'reason', msg: x[1] }; });
      return { prompt: '🤔 ' + b.q, answer: { type: 'choice', options: opts, long: true, correct: 'ok' }, check: function (inp) { return checkChoice('ok', inp, wr); },
        hints: ['Lies jede Antwort genau. Welche nennt wirklich den *Grund*?', 'Denk an die Stellenwerttafel: Zehntel, Hundertstel, Tausendstel.', 'Prozent heißt „von Hundert“, der Bruchstrich heißt „geteilt durch“.', 'Prüfe mit einem Beispiel oder dem Zahlenstrahl.'],
        solution: [b.ok] };
    }
  });
  // "Warum stimmt das?" after a right answer also for Kapitel 3
  if (root.BB.why) {
    var make0 = root.BB.why.make;
    root.BB.why.make = function (id, rand) { return BY3[id] ? G.make('warum3', 1, { id: id, o: Math.floor((rand || Math.random)() * 3) }) : make0(id, rand); };
    root.BB.why.BANK3 = BANK3;
  }

  root.BB.k3 = { BANK3: BANK3, naive: naive, pctCheck: pctCheck, decErr: decErr, MERK: MERK };
})(typeof window !== 'undefined' ? window : globalThis);
