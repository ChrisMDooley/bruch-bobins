/*
 * session.js — which tasks come next. No DOM.
 *
 *   var s = BB.session.create(progress, { mode: 'heute' | 'ueben' | 'schnell' | 'sach' | 'bild' | 'pruefung' | 'fehler' | 'skill', skill })
 *   s.next()              → task or null when the round is over
 *   s.done(task, result)  → records it, returns { coins, bonus, levelUp, mastered }
 *   s.finish()            → summary incl. coins for the round
 *
 * Adaptive: skills are chosen by need (low mastery, due for review, recent errors), the level per skill
 * follows the learner (progress.js). Heute üben follows the brief: 2 review, 2 visual, 2 conversion,
 * 2 real-world, 1 "Warum?", 1 challenge.
 */
(function (root) {
  'use strict';
  var G = root.BB.gens, M = root.BB.model;

  // skill → [generator, weight, want]
  var BY_SKILL = {
    zn:        [['zn_begriffe', 1]],
    erkennen:  [['erkennen', 2], ['erkennen_wahl', 1]],
    zeichnen:  [['zeichnen', 1]],
    echt:      [['echt_wahl', 2], ['natuerlich', 1]],
    u2g:       [['u2g', 2], ['gemischt_bild', 1]],
    g2u:       [['g2u', 1]],
    division:  [['div_bruch', 2], ['bruch_div', 1], ['div_begriffe', 1], ['div_kontext', 1]],
    verteilen: [['verteilen', 2], ['werkstatt', 1], ['verteilen_liter', 1]],
    einheiten: [['einheit_teilen', 1]],
    liter:     [['jug_mark', 1], ['jug_read', 1], ['umrechnen', 1, 'l']],
    kg:        [['umrechnen', 1, 'kg']],
    km:        [['umrechnen', 1, 'km'], ['umrechnen', 1, 'm']],
    geld:      [['anteil_von', 2], ['umrechnen', 1, '€']],
    zeit:      [['umrechnen', 1, 'h']],
    sach:      [['einkauf', 1], ['menge', 1], ['geschichte', 2]],
    warum:     [['warum', 1]],
    // Kapitel 2
    erweitern:    [['erw_mit', 1]],
    faktor:       [['faktor_bestimmen', 2], ['erw_oder_kuerz', 1]],
    kuerzen:      [['kuerzen_mit', 2], ['kuerzen_frei', 2]],
    vollstaendig: [['vollstaendig', 2], ['ggt', 1], ['anteil_kuerzen', 1]],
    zielnenner:   [['erw_luecke', 2], ['kuerz_luecke', 2]],
    tabelle:      [['tabelle_erw', 1], ['tabelle_kuerz', 1]],
    gleichwertig: [['gleichwertig_wahl', 2], ['gleichwertig_bild', 2], ['zahlenstrahl', 1]],
    gleichnamig:  [['gleichnamig', 2], ['kgv_nenner', 1]],
    vergleichen:  [['vergleich_wahl', 2], ['vergleich_schritte', 2], ['vergleich_sach', 1]],
    ordnen:       [['ordnen', 1]],
    vgl_warum:    [['vgl_fehler', 1], ['warum2', 1]],
    // Kapitel 3
    stellen:    [['stellenwert', 2], ['zahl_ganz', 1]],
    nachbar:    [['nachbar', 2], ['zwischen3', 1]],
    runden:     [['runden', 2], ['rund_welche', 1]],
    dstrahl:    [['dstrahl', 1]],
    dez_bruch:  [['dez2bruch', 1]],
    bruch_dez:  [['bruch2dez', 1]],
    dez_div:    [['dez_div', 1]],
    periode:    [['periode', 1]],
    prozent:    [['prozent', 2], ['prozent_gitter', 1], ['dz_sach', 1], ['pct_genau', 1], ['pct_zurueck', 1]],
    merk:       [['merk', 1]],
    dvergleich: [['dez_vergleich', 2], ['dez_ordnen', 1], ['dz_sach', 1, 'wer'], ['nah_vergleich', 1], ['nah_ordnen', 1]],
    dz_warum:   [['warum3', 1], ['fehler_finden', 1], ['mitte_pruefen', 1]]
  };
  function tagsOf(id) { return G.byId[id].tags; }
  function hasTag(id, tag) { return tagsOf(id).indexOf(tag) >= 0; }
  var HEAVY = { werkstatt: 1, einkauf: 1, einheit_teilen: 1, jug_mark: 1, jug_read: 1, gemischt_bild: 1, div_kontext: 1,
                tabelle_erw: 1, tabelle_kuerz: 1, gleichnamig: 1, vergleich_schritte: 1, ggt: 1, ordnen: 1, vgl_fehler: 1,
                bruch2dez: 1, dez_div: 1, dez_ordnen: 1, zahl_ganz: 1, nah_ordnen: 1 };   // not for Schnelltraining

  // Prüfungstraining blueprints: Kapitel 1 (as before), Kapitel 2 (the current Klassenarbeit topic), or both.
  var EXAM = {
    k1: ['erkennen', 'zeichnen', 'echt_wahl', 'u2g', 'g2u', 'div_bruch', 'verteilen', 'verteilen_liter', 'einheit_teilen', 'umrechnen', 'jug_read', 'warum'],
    k2: ['erw_luecke', 'kuerz_luecke', 'vollstaendig', 'faktor_bestimmen', 'tabelle_erw', 'gleichwertig_bild', 'gleichwertig_wahl', 'gleichnamig', 'vergleich_wahl', 'vergleich_schritte', 'ordnen', 'vgl_fehler']
  };
  // Kapitel 3 – like the Gelingensnachweis: every "Ich kann …" of the overview sheet once, conversions twice
  EXAM.k3 = ['stellenwert', 'nachbar', 'dstrahl', 'dez2bruch', 'bruch2dez', 'dez_div', 'periode', 'prozent', 'merk', 'dez_vergleich', 'dez_ordnen', 'runden'];
  EXAM.alle = ['erkennen', 'u2g', 'div_bruch', 'verteilen', 'einheit_teilen', 'jug_read', 'erw_luecke', 'vollstaendig', 'tabelle_kuerz', 'vergleich_wahl', 'vergleich_schritte', 'ordnen'];
  // Focus on the chapter that is taught at school now: its skills are chosen ×2 as often (the rest is still reviewed).
  var FOCUS_BOOST = 2;

  function create(pr, opts) {
    opts = opts || {};
    var mode = opts.mode || 'ueben', rand = opts.rand || Math.random, R = G.makeR(rand);
    var queue = [], done = [], lastGen = null, coins = 0, bonus = 0, streak = 0, extraWhy = 0, checkBacks = 0, mastered = [], started = Date.now();
    var focus = (pr.settings && pr.settings().focus) || 'k2';
    // Kapitel 3 is brand-new right before the Gelingensnachweis: it gets a stronger boost (old chapters still come now and then)
    // Chapters that come after the focus (not taught yet) are left out.
    var RANK = { k1: 1, k2: 2, k3: 3 };
    function need(id) {
      if (focus !== 'alle' && RANK[M.unitOf(id)] > (RANK[focus] || 3)) return 0;
      return pr.weight(id) * (focus !== 'alle' && M.unitOf(id) === focus ? (focus === 'k3' ? 5 : FOCUS_BOOST) : 1);
    }
    var limit = { heute: 10, ueben: 10, schnell: 8, sach: 6, bild: 6, pruefung: 12, fehler: 8, skill: 8 }[mode] || 10;

    function weighted(items, wfn) {
      var tot = 0, ws = items.map(function (x) { var w = Math.max(0, wfn(x)); tot += w; return w; });
      if (!tot) return items[Math.floor(rand() * items.length)];
      var r = rand() * tot;
      for (var i = 0; i < items.length; i++) { r -= ws[i]; if (r <= 0 && ws[i] > 0) return items[i]; }
      for (var j = items.length - 1; j >= 0; j--) if (ws[j] > 0) return items[j];     // rounding left a tiny rest
      return items[items.length - 1];
    }
    // choose a generator for a skill, optionally restricted by a filter on generator ids
    function genFor(skill, filter) {
      var list = BY_SKILL[skill].filter(function (x) { return !filter || filter(x[0]); });
      if (!list.length) return null;
      var alt = list.filter(function (x) { return x[0] !== lastGen; });
      return weighted(alt.length ? alt : list, function (x) { return x[1]; });
    }
    function skillsWith(filter) { return Object.keys(BY_SKILL).filter(function (sk) { return BY_SKILL[sk].some(function (x) { return !filter || filter(x[0]); }); }); }
    function task(skill, filter, levelShift) {
      var g = genFor(skill, filter); if (!g) return null;
      var lv = Math.max(1, Math.min(3, pr.level(skill) + (levelShift || 0)));
      if (mode === 'pruefung') lv = Math.max(2, lv);
      var t = G.make(g[0], lv, null, rand, g[2]);
      for (var k = 0; k < 6 && mode === 'schnell' && t.answer.type === 'steps'; k++) t = G.make(g[0], lv, null, rand, g[2]);
      if (mode === 'schnell' && t.answer.type === 'steps') return null;     // Schnelltraining: one answer per task
      lastGen = g[0];
      return t;
    }
    function pick(filter, levelShift, pool) {
      var sk = weighted(pool || skillsWith(filter), need);
      return task(sk, filter, levelShift);
    }

    // ---- build the plan
    if (mode === 'heute') {
      var due = pr.due().filter(function (id) { return need(id) > 0; }).sort(function (a, b) { return need(b) - need(a); });
      queue.push(function () { return due[0] ? task(due[0]) : pick(); });
      queue.push(function () { return due[1] ? task(due[1]) : pick(); });
      queue.push(function () { return pick(function (g) { return hasTag(g, 'visual'); }); });
      // Kapitel 3: one picture slot is always the number line or the Hundertertafel
      queue.push(function () { return focus === 'k3' ? pick(function (g) { return hasTag(g, 'visual'); }, 0, ['dstrahl', 'prozent']) : pick(function (g) { return hasTag(g, 'visual'); }); });
      queue.push(function () { return pick(function (g) { return hasTag(g, 'convert'); }); });
      // with Kapitel 2 in focus, one conversion slot always compares (the priority: gleichnamig machen & vergleichen)
      queue.push(function () { return focus === 'k2' ? pick(function (g) { return hasTag(g, 'convert'); }, 0, ['vergleichen', 'gleichnamig'])
        : focus === 'k3' ? pick(function (g) { return hasTag(g, 'convert'); }, 0, ['dez_div', 'periode', 'prozent', 'merk', 'dvergleich'])
        : pick(function (g) { return hasTag(g, 'convert'); }); });
      queue.push(function () { return pick(function (g) { return hasTag(g, 'world'); }); });
      queue.push(function () { return focus === 'k3' ? pick(function (g) { return hasTag(g, 'world'); }, 0, ['prozent', 'dvergleich']) : pick(function (g) { return hasTag(g, 'world'); }); });
      queue.push(function () { return task(focus === 'k1' ? 'warum' : focus === 'k2' ? (rand() < 0.65 ? 'vgl_warum' : 'warum') : focus === 'k3' ? (rand() < 0.75 ? 'dz_warum' : 'vgl_warum') : (rand() < 0.5 ? 'vgl_warum' : 'warum')); });
      queue.push(function () {   // challenge: a stronger skill one level up, or a multi-step task
        var seen = Object.keys(BY_SKILL).filter(function (id) { return (pr.doc.skills[id] || {}).n && (focus === 'alle' || M.unitOf(id) === focus); });
        var strong = seen.sort(function (a, b) { return pr.doc.skills[b].m - pr.doc.skills[a].m; })[0];
        return strong && rand() < 0.5 ? task(strong, null, 1) : pick(function (g) { return hasTag(g, 'challenge') || g === 'einheit_teilen' || g === 'werkstatt'; }, 1);
      });
    } else if (opts.blueprint) {   // Kurzdiagnose: the sheet's tasks in order, each tagged with its area (A–E)
      opts.blueprint.forEach(function (b) {
        queue.push(function () { var sk = G.byId[b[0]].skill; lastGen = b[0]; var t = G.make(b[0], Math.max((b[3] && b[3].lv) || 2, pr.level(sk)), null, rand, b[2] || null); t.area = b[1]; return t; });
      });
      limit = queue.length;
    } else if (opts.gens) {        // practice one area of the Kurzdiagnose: a mix of given generators
      for (var q = 0; q < 8; q++) queue.push(function () { var g = R.pick(opts.gens), sk = G.byId[g[0]].skill; lastGen = g[0]; return G.make(g[0], Math.max(2, pr.level(sk)), null, rand, g[1] || null); });
      limit = 8;
    } else if (mode === 'pruefung') {
      (EXAM[focus] || EXAM.k2).forEach(function (g) {
        queue.push(function () { var sk = G.byId[g].skill; lastGen = g; return G.make(g, Math.max(2, pr.level(sk)), null, rand, g === 'umrechnen' ? R.pick(['kg', 'l', 'km', '€']) : null); });
      });
    } else if (opts.tasks) {     // given tasks: "Fehler verbessern" after Prüfungstraining, or the tasks of a lesson
      opts.tasks.forEach(function (x) { queue.push(function () { var t = G.make(x.gen, x.level || 1, x.params || null, rand, x.want); if (mode === 'fehler') t.fromMistake = true; return t; }); });
      limit = queue.length;
    } else if (mode === 'fehler') {
      var wrong = pr.doc.wrong.slice().reverse().slice(0, 6);
      wrong.forEach(function (w) { queue.push(function () { var t = G.make(w.gen, w.level, w.params); t.fromMistake = true; lastGen = w.gen; return t; }); });
      var gens = wrong.map(function (w) { return w; });
      for (var i = queue.length; i < Math.min(limit, wrong.length * 2); i++) {
        (function (w) { queue.push(function () { lastGen = w.gen; return G.make(w.gen, w.level, null, rand); }); })(gens[i % gens.length]);
      }
      limit = queue.length;
    } else {
      var filter = { schnell: function (g) { return hasTag(g, 'short') && !HEAVY[g]; }, sach: function (g) { return hasTag(g, 'world'); }, bild: function (g) { return hasTag(g, 'visual'); } }[mode] || null;
      for (var k = 0; k < limit; k++) queue.push(mode === 'skill' ? function () { return task(opts.skill, null); } : function () { return pick(filter); });
    }

    var s = {
      mode: mode, limit: limit, started: started,
      get count() { return done.length; },
      next: function () {
        if (!queue.length) return null;
        var f = queue.shift(), t = null;
        for (var tries = 0; tries < 5 && !t; tries++) t = f();
        if (!t) return s.next();
        t.no = done.length + 1;
        s.current = t;
        return t;
      },
      // result: { firstTry, ok, tries, hint, solution, secs, err, corrected }
      done: function (t, r) {
        r.mode = mode;
        var rec = pr.record(t, r), out = { levelUp: rec.levelUp, mastered: false, coins: 0, bonus: 0 };
        out.coins = mode === 'pruefung' ? (r.firstTry && !r.hint ? pr.taskCoins(t, r) : 0) : pr.taskCoins(t, r);
        if (t.fromMistake && r.ok && !r.solution && !r.corrected) { out.coins += 1; }          // a former mistake, now solved
        if (r.firstTry && !r.hint) { streak++; if (streak % 5 === 0) { out.bonus += 1; out.streakBonus = streak; } } else streak = 0;
        // not right at once → a similar task a little later in the same round, to check it is understood now
        if (!(r.firstTry && !r.hint) && !t.followUp && !t.checkBack && checkBacks < 2 && (mode === 'heute' || mode === 'ueben' || mode === 'skill')) {
          checkBacks++; out.checkBack = true;
          var g0 = t.gen, lv0 = t.level, want0 = t.params && t.params.want;
          queue.splice(Math.min(2, queue.length), 0, function () { var x = G.make(g0, lv0, null, rand, want0); x.checkBack = true; return x; });
        }
        if (rec.mastered && pr.claimMastery(t.skill)) { out.bonus += 5; out.mastered = true; mastered.push(t.skill); }
        coins += out.coins; bonus += out.bonus;
        done.push({ t: t, r: r });
        // a "Warum stimmt das?" after a right answer, now and then (not in exam/Schnelltraining)
        if (t.why && r.ok && !r.solution && extraWhy < 1 && mode !== 'pruefung' && mode !== 'schnell' && mode !== 'heute' && mode !== 'fehler' && rand() < 0.35) {
          extraWhy++; queue.unshift(function () { var w = root.BB.why.make(t.why, rand); w.followUp = true; return w; });
        }
        return out;
      },
      finish: function () {
        var n = done.length, first = done.filter(function (d) { return d.r.firstTry && !d.r.hint; }).length;
        var end = 0;
        if (n >= Math.min(5, limit) && mode !== 'lernen') end = { heute: 5, fehler: 4, pruefung: 3 }[mode] || 3;
        var secs = Math.round((Date.now() - started) / 1000);
        var sum = { mode: mode, n: n, first: first, corrected: done.filter(function (d) { return d.r.corrected; }).length,
                    hints: done.filter(function (d) { return d.r.hint; }).length, coins: coins, bonus: bonus + end, endBonus: end, total: coins + bonus + end,
                    secs: secs, mastered: mastered.slice(), startedAt: started, endedAt: Date.now(), done: done };
        pr.addSession({ mode: mode, n: n, first: first, secs: secs, coins: sum.total, ts: started });
        return sum;
      }
    };
    return s;
  }

  root.BB.session = { create: create, BY_SKILL: BY_SKILL, HEAVY: HEAVY, EXAM: EXAM };
})(typeof window !== 'undefined' ? window : globalThis);
