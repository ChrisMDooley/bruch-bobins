/*
 * dec.js — Dezimalzahlen and Prozente, exactly. No floating point for equality: a decimal is a fraction
 * whose denominator is a power of ten; periodic decimals are exact fractions too.
 *
 *   var D = BB.dec;
 *   D.str(F.make(3, 8))          → "0,375"
 *   D.per(F.make(23, 90))        → "0,2⟨5⟩"        (markup: ⟨…⟩ = Periode, drawn with a bar)
 *   D.round(F.make(4, 7), 4)     → {n: 5714, d: 10000}
 *   D.parse('0,375')             → {f: 3/8 (as 375/1000), places: 3}
 *   D.parse('0,2', '5')          → 0,2 with Periode 5 = 23/90
 *   D.pct(F.make(3, 8))          → "37,5"
 */
(function (root) {
  'use strict';
  var F = root.BB.frac;

  function pow10(e) { var x = 1; for (var i = 0; i < e; i++) x *= 10; return x; }
  // abbrechend? (after reducing, the denominator has only the prime factors 2 and 5)
  function isTerm(f) { var d = F.reduce(f).d; while (d % 2 === 0) d /= 2; while (d % 5 === 0) d /= 5; return d === 1; }
  // number of decimal places of a terminating fraction (3/8 → 3)
  function places(f) { var d = F.reduce(f).d, e = 0; while (pow10(e) % d && e < 12) e++; return e; }
  // the power of ten a terminating fraction can be expanded to (3/8 → 1000, 3/4 → 100)
  function tenDen(f) { return pow10(places(f)); }

  // Decimal expansion by long division: {int, pre, per} – "pre" before the Periode, "per" the Periode
  function expand(f) {
    var r = F.reduce(f), d = r.d, int = Math.floor(r.n / d), rem = r.n % d, digits = '', seen = {}, i = 0;
    while (rem && !(rem in seen) && i < 80) { seen[rem] = i; rem *= 10; digits += Math.floor(rem / d); rem %= d; i++; }
    if (!rem) return { int: int, pre: digits, per: '' };
    return { int: int, pre: digits.slice(0, seen[rem]), per: digits.slice(seen[rem]) };
  }
  // first k digits after the comma (long division, not rounded): 4/7, 5 → "57142"
  function digits(f, k) {
    var r = F.reduce(f), d = r.d, rem = r.n % d, s = '';
    for (var i = 0; i < k; i++) { rem *= 10; s += Math.floor(rem / d); rem %= d; }
    return s;
  }
  function join(int, ds) { return String(int) + (ds ? ',' + ds : ''); }
  // terminating fraction → "0,375" (minPlaces pads with zeros: 0,5 → "0,50")
  function str(f, minPlaces) {
    var e = expand(f), ds = e.pre;
    if (e.per) throw new Error('nicht abbrechend: ' + F.str(f));
    while (minPlaces && ds.length < minPlaces) ds += '0';
    return join(e.int, ds);
  }
  // any fraction → markup with Periode: "0,⟨3⟩", "0,2⟨5⟩", "0,375"
  // (the comma stays even with no digits before the Periode: 0,⟨3⟩)
  function perMarkup(f) { var e = expand(f); return e.per ? String(e.int) + ',' + e.pre + '⟨' + e.per + '⟩' : join(e.int, e.pre); }

  // rounding (kaufmännisch, half up) and cutting off, exact
  function round(f, k) { var p = pow10(k), r = F.reduce(f); return F.make(Math.floor((2 * r.n * p + r.d) / (2 * r.d)), p); }
  function trunc(f, k) { var p = pow10(k), r = F.reduce(f); return F.make(Math.floor(r.n * p / r.d), p); }
  // a value with at most k places → string with exactly k places: round(4/7, 4) → "0,5714"
  function strK(f, k) { return str(f, k); }

  // percent: f · 100
  function times100(f) { return F.make(f.n * 100, f.d); }
  function pct(f, k) { var x = times100(f); return isTerm(x) ? str(x) : str(round(x, k == null ? 2 : k), k == null ? 2 : k); }

  // Parse what was typed: "0,375", "0.375", ",5", "12", "3," (+ optional Periode digits). Returns {f, places, int, ds, per} or null.
  function parse(s, perDigits) {
    s = String(s == null ? '' : s).replace(/\s|%/g, '').replace('.', ',');
    perDigits = String(perDigits == null ? '' : perDigits).replace(/\s/g, '');
    if (perDigits && !/^\d{1,8}$/.test(perDigits)) return null;
    var m = /^(\d{0,7})(?:,(\d{0,9}))?$/.exec(s);
    if (!m || (!m[1] && !m[2] && !perDigits)) return null;
    var int = m[1] ? parseInt(m[1], 10) : 0, ds = m[2] || '', p = pow10(ds.length);
    var f = F.make(int * p + (ds ? parseInt(ds, 10) : 0), p);
    if (perDigits) {
      var k = perDigits.length, q = pow10(k) - 1;            // 0,ds + per / (10^len(ds) · (10^k − 1))
      f = F.make(f.n * q + parseInt(perDigits, 10), p * q);
    }
    return { f: f, places: ds.length, int: int, ds: ds, per: perDigits, hasComma: /,/.test(s) };
  }
  // the canonical key to type for a value (for "Lösung zeigen" and tests)
  function key(f, k) {
    if (k != null) return { s: str(round(f, k), k), per: '' };
    var e = expand(f); return { s: e.per ? String(e.int) + ',' + e.pre : join(e.int, e.pre), per: e.per };
  }
  // Is the Periode written in its shortest form? (0,⟨45⟩ yes, 0,⟨4545⟩ / 0,4⟨54⟩ no)
  function shortestPer(inp) { var e = expand(inp.f); return inp.per.length === e.per.length && inp.ds.length === e.pre.length; }

  // spoken: "0,2⟨5⟩" → "0,2 Periode 5"
  function words(s) { return String(s).replace(/⟨(\d+)⟩/g, function (_, d) { return ' Periode ' + d.split('').join(' '); }); }

  root.BB = root.BB || {};
  root.BB.dec = { pow10: pow10, isTerm: isTerm, places: places, tenDen: tenDen, expand: expand, digits: digits, str: str, strK: strK, per: perMarkup, perMarkup: perMarkup,
                  round: round, trunc: trunc, times100: times100, pct: pct, parse: parse, key: key, shortestPer: shortestPer, words: words };
})(typeof window !== 'undefined' ? window : globalThis);
