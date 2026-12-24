// CYCLE.js — সাইকেল সিগন্যাল লাইভ টেস্ট প্যানেল (আলাদা প্যানেল, qtick/MIZAN ছোঁবে না) (2026-12-24)
// গেট পাস না করলে WAIT। লাইভ হিসাব শুধু চালুর পরের সিগন্যাল থেকে। লুকাও বোতামে প্যানেল ছোট বৃত্ত হয়, গোনা চলতে থাকে।
// Cycle Signal Algorithm — honest gated version
// It searches many cycle/pattern candidates, scores each one ONLY on
// walk-forward predictions (data available before each candle), and
// gives UP/DOWN only if a candidate passes strict gates.
// Otherwise it says WAIT. It never invents a signal.

function signOf(c) {
  if (!c || c.close === c.open) return 0;
  return c.close > c.open ? 1 : -1;
}

function wilsonLower(wins, n, z = 1.96) {
  if (!n) return 0;
  const p = wins / n;
  const d = 1 + (z * z) / n;
  const centre = p + (z * z) / (2 * n);
  const margin = z * Math.sqrt((p * (1 - p) + (z * z) / (4 * n)) / n);
  return (centre - margin) / d;
}

// Build candidate predictors. Each predictor(i, signs) may only use
// signs[< i]. Sequence predictors are handled separately below.
function cycleCandidates() {
  const lags = [];
  for (let l = 1; l <= 120; l++) lags.push(l);
  lags.push(180, 240, 300, 360, 480, 600, 720, 900, 1080, 1260, 1440, 2160, 2880, 4320);
  const out = [];
  for (const lag of lags) {
    out.push({ name: `cycle-${lag}m-same`, predict: (i, s) => (i - lag >= 0 ? s[i - lag] : 0) });
    out.push({ name: `cycle-${lag}m-opposite`, predict: (i, s) => (i - lag >= 0 ? -s[i - lag] : 0) });
  }
  // Previous-days same-minute vote, shifted -3..+3 minutes.
  for (let days = 1; days <= 5; days++) {
    for (let shift = -3; shift <= 3; shift++) {
      out.push({
        name: `prev-${days}day-vote-shift${shift >= 0 ? '+' : ''}${shift}`,
        predict: (i, s) => {
          let sum = 0, used = 0;
          for (let d = 1; d <= days; d++) {
            const j = i - d * 1440 + shift;
            if (j < 0 || !s[j]) return 0;
            sum += s[j]; used++;
          }
          return used === days ? Math.sign(sum) : 0;
        },
      });
    }
  }
  return out;
}

// Walk-forward score for sequence-pattern candidates (last N colours).
function sequenceScores(signs, start, end) {
  const results = [];
  for (let N = 3; N <= 8; N++) {
    for (const minCount of [30, 50]) {
      for (const thresh of [0.55, 0.6]) {
        const counts = new Map(); // pattern -> [greenNext, total]
        const key = (i) => signs.slice(i - N, i).join(',');
        for (let i = N; i < start; i++) {
          const pat = signs.slice(i - N, i);
          if (pat.includes(0) || !signs[i]) continue;
          const k = pat.join(',');
          const e = counts.get(k) || [0, 0];
          e[1]++; if (signs[i] === 1) e[0]++;
          counts.set(k, e);
        }
        let wins = 0, n = 0, winsA = 0, nA = 0, winsB = 0, nB = 0;
        const mid = Math.floor((start + end) / 2);
        let nextPred = 0;
        for (let i = start; i < end; i++) {
          const pat = signs.slice(i - N, i);
          let pred = 0;
          if (!pat.includes(0)) {
            const e = counts.get(pat.join(','));
            if (e && e[1] >= minCount) {
              const p = e[0] / e[1];
              pred = p >= thresh ? 1 : p <= 1 - thresh ? -1 : 0;
            }
          }
          if (pred && signs[i]) {
            n++; if (pred === signs[i]) wins++;
            if (i < mid) { nA++; if (pred === signs[i]) winsA++; }
            else { nB++; if (pred === signs[i]) winsB++; }
          }
          if (!pat.includes(0) && signs[i]) {
            const k = pat.join(',');
            const e = counts.get(k) || [0, 0];
            e[1]++; if (signs[i] === 1) e[0]++;
            counts.set(k, e);
          }
          if (i === end - 1) nextPred = pred;
        }
        // Prediction for the NEXT candle after the data ends:
        const lastPat = signs.slice(end - N, end);
        let livePred = 0;
        if (!lastPat.includes(0)) {
          const e = counts.get(lastPat.join(','));
          if (e && e[1] >= minCount) {
            const p = e[0] / e[1];
            livePred = p >= thresh ? 1 : p <= 1 - thresh ? -1 : 0;
          }
        }
        results.push({
          name: `sequence-N${N}-min${minCount}-t${thresh}`,
          wins, n, winsA, nA, winsB, nB, livePred,
        });
      }
    }
  }
  return results;
}

function evaluate(candles, options = {}) {
  const payout = options.payout ?? 0.82;          // 82% payout
  const breakEven = 1 / (1 + payout);              // ~54.95%
  const windowSize = options.windowSize ?? 9000;   // score on last N candles
  const signs = candles.map(signOf);
  const end = signs.length;
  const start = Math.max(0, end - windowSize);
  const mid = Math.floor((start + end) / 2);

  const scored = [];
  for (const cand of cycleCandidates()) {
    let wins = 0, n = 0, winsA = 0, nA = 0, winsB = 0, nB = 0;
    for (let i = start; i < end; i++) {
      const pred = cand.predict(i, signs);
      if (!pred || !signs[i]) continue;
      n++; if (pred === signs[i]) wins++;
      if (i < mid) { nA++; if (pred === signs[i]) winsA++; }
      else { nB++; if (pred === signs[i]) winsB++; }
    }
    scored.push({ name: cand.name, wins, n, winsA, nA, winsB, nB, livePred: cand.predict(end, signs) });
  }
  scored.push(...sequenceScores(signs, start, end));

  for (const r of scored) {
    r.rate = r.n ? r.wins / r.n : 0;
    r.rateA = r.nA ? r.winsA / r.nA : 0;
    r.rateB = r.nB ? r.winsB / r.nB : 0;
    r.lower = wilsonLower(r.wins, r.n);
    // Strict gates: enough signals, clearly above break-even,
    // statistical lower bound above break-even, stable in both halves.
    r.passes =
      r.n >= 200 &&
      r.rate >= breakEven + 0.03 &&
      r.lower > breakEven &&
      r.nA >= 80 && r.nB >= 80 &&
      r.rateA >= breakEven + 0.03 && r.rateB >= breakEven + 0.03;
  }
  scored.sort((a, b) => b.lower - a.lower || b.rate - a.rate);
  const eligible = scored.filter((r) => r.n >= 200 && r.nA >= 80 && r.nB >= 80);
  const best = eligible[0] || scored[0] || null;
  const passing = scored.filter((r) => r.passes && r.livePred !== 0);

  if (passing.length) {
    const top = passing[0];
    return {
      signal: top.livePred === 1 ? 'UP' : 'DOWN',
      reason: top.name,
      forwardWins: top.wins, forwardTotal: top.n,
      forwardRate: +(top.rate * 100).toFixed(2),
      breakEven: +(breakEven * 100).toFixed(2),
      best,
    };
  }
  return {
    signal: 'WAIT',
    reason: 'no candidate passed the strict gates',
    breakEven: +(breakEven * 100).toFixed(2),
    best: best && {
      name: best.name, wins: best.wins, n: best.n,
      rate: +(best.rate * 100).toFixed(2),
      firstHalf: +(best.rateA * 100).toFixed(2),
      secondHalf: +(best.rateB * 100).toFixed(2),
      lowerBound: +(best.lower * 100).toFixed(2),
      livePred: best.livePred,
    },
    top5: eligible.slice(0, 5).map((r) => ({
      name: r.name, wins: r.wins, n: r.n, rate: +(r.rate * 100).toFixed(2),
      firstHalf: +(r.rateA * 100).toFixed(2), secondHalf: +(r.rateB * 100).toFixed(2),
    })),
  };
}


// ---- CYCLE panel (separate from qtick/MIZAN panels) ----
(function () {
  const D = document;
  const old = D.getElementById('cycle-panel');
  if (old) old.remove();
  const oldMini = D.getElementById('cycle-mini');
  if (oldMini) oldMini.remove();
  const F = Math.floor;
  let S = null, Y = null, L = [], lastQuoteKey = '', lastEvalCM = 0, result = null;

  const box = D.createElement('div');
  box.id = 'cycle-panel';
  box.style.cssText = 'position:fixed;left:4vw;top:12vh;width:92vw;max-width:430px;z-index:999999;background:#000;color:#fff;border:2px solid #2e7d32;border-radius:14px;font-family:sans-serif;padding:10px;box-sizing:border-box';
  box.innerHTML =
    '<div id="cy-drag" style="background:#123d1a;color:#b9f6ca;text-align:center;padding:8px;border-radius:8px;font-weight:bold;touch-action:none">✥ সাইকেল টেস্ট · এখানে ধরে টানো</div>' +
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px">' +
    '<div id="cy-sig" style="font-size:34px;font-weight:900">WAIT</div>' +
    '<div style="text-align:right"><div id="cy-sym" style="font-size:14px;color:#ccc">-</div>' +
    '<div id="cy-timer" style="font-size:20px;font-weight:bold">--</div></div></div>' +
    '<div id="cy-best" style="font-size:15px;line-height:1.5;margin-top:6px">ডাটা খুঁজছি…</div>' +
    '<div id="cy-live" style="font-size:16px;line-height:1.5;margin-top:6px;font-weight:bold"></div>' +
    '<div id="cy-note" style="font-size:13px;color:#bbb;line-height:1.4;margin-top:6px"></div>' +
    '<div style="display:flex;gap:8px;margin-top:10px">' +
    '<button id="cy-hide" style="flex:1;padding:10px;font-size:15px;border-radius:8px;border:0;background:#2e7d32;color:#fff">লুকাও ●</button>' +
    '<button id="cy-reset" style="flex:1;padding:10px;font-size:15px;border-radius:8px;border:0;background:#333;color:#fff">লাইভ রিসেট</button>' +
    '<button id="cy-close" style="flex:1;padding:10px;font-size:15px;border-radius:8px;border:0;background:#333;color:#fff">বন্ধ ✕</button></div>';
  D.body.appendChild(box);
  const $ = (id) => D.getElementById(id);
  $('cy-close').onclick = () => { box.remove(); clearInterval(timer); mini.remove(); };
  // minimize circle: panel hides so the chart can be scrolled back,
  // counting/accumulation keeps running underneath.
  const mini = D.createElement('div');
  mini.id = 'cycle-mini';
  mini.textContent = 'সাইকেল';
  mini.style.cssText = 'position:fixed;right:14px;bottom:90px;width:64px;height:64px;border-radius:50%;background:#000;color:#9fd8a8;border:2px solid #2e7d32;z-index:999999;display:none;align-items:center;justify-content:center;font-family:sans-serif;font-weight:bold;font-size:14px';
  D.body.appendChild(mini);
  $('cy-hide').onclick = () => { box.style.display = 'none'; mini.style.display = 'flex'; };
  mini.onclick = () => { box.style.display = 'block'; mini.style.display = 'none'; };
  $('cy-reset').onclick = () => {
    if (!confirm('লাইভ টেস্টের হিসাব মুছে নতুন করে শুরু করবে?')) return;
    if (Y) localStorage.removeItem('cycle-live:' + Y);
    lastEvalCM = 0; result = null;
  };
  // drag
  let drag = null;
  $('cy-drag').addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX - box.offsetLeft, y: e.clientY - box.offsetTop };
    e.target.setPointerCapture(e.pointerId);
  });
  $('cy-drag').addEventListener('pointermove', (e) => {
    if (!drag) return;
    box.style.left = Math.max(-box.offsetWidth + 90, Math.min(innerWidth - 90, e.clientX - drag.x)) + 'px';
    box.style.top = Math.max(0, Math.min(innerHeight - 60, e.clientY - drag.y)) + 'px';
  });
  $('cy-drag').addEventListener('pointerup', () => (drag = null));

  function getStore() {
    const r = D.querySelector('#graph');
    if (!r) return null;
    for (const e of [r, ...r.querySelectorAll('*')])
      for (const k of Object.keys(e))
        if (k.startsWith('__react'))
          for (let f = e[k]; f; f = f.return) {
            Y = (f.memoizedProps && f.memoizedProps.symbol) || Y;
            for (let h = f.memoizedState; h; h = h.next) {
              const v = h.memoizedState, s = v && v[1] && v[1][0];
              if (s && s.getState) return s;
              if (v && v.getState) return v;
            }
          }
    return null;
  }

  function loadStored(sym) {
    try { return JSON.parse(localStorage.getItem('cycle-candles:' + sym)) || {}; }
    catch (_) { return {}; }
  }
  function saveStored(sym, map) {
    const keys = Object.keys(map).sort((a, b) => a - b);
    while (keys.length > 12000) delete map[keys.shift()];
    try { localStorage.setItem('cycle-candles:' + sym, JSON.stringify(map)); } catch (_) {}
  }
  function loadLive(sym) {
    try {
      const db = JSON.parse(localStorage.getItem('cycle-live:' + sym));
      if (db && db.start) return db;
    } catch (_) {}
    return { start: Date.now(), wins: 0, total: 0, sWins: 0, sTotal: 0, pending: null, sPending: null, lastJudged: 0 };
  }
  function saveLive(sym, db) {
    try { localStorage.setItem('cycle-live:' + sym, JSON.stringify(db)); } catch (_) {}
  }
  const pct = (w, t) => (t ? Math.round((w / t) * 100) + '%' : '-');

  function tick() {
    try {
      if (!S) S = getStore();
      if (!S) { $('cy-best').textContent = 'NO STORE — Quotex চার্ট খুলে আবার চালাও'; return; }
      const t = S.getState();
      const g = t.chartSettings.chartById.graph;
      const sym = Y || g.symbol;
      const h = g.historyPoints;
      const q = t.quotes.quoteBySymbol[sym];
      if (!sym || !h || !q) { $('cy-best').textContent = 'NO DATA'; return; }
      if (Y !== sym) { Y = sym; L = []; lastEvalCM = 0; result = null; }
      const now = q.time > 1e11 ? q.time / 1000 : +q.time;
      const CM = F(now / 60) * 60;
      const rem = 60 - F(now % 60);
      $('cy-sym').textContent = sym + ' · 1m';
      $('cy-timer').textContent = '0:' + (rem < 10 ? '0' : '') + rem;
      const qk = now + '_' + q.price;
      if (qk !== lastQuoteKey) { lastQuoteKey = qk; L.push({ time: now, value: +q.price }); if (L.length > 5000) L.shift(); }

      // Build 1m candles from history points + live quote points.
      const seen = {}, byTime = {};
      h.concat(L).forEach((p) => {
        const pt = p.time > 1e11 ? p.time / 1000 : +p.time;
        const v = +p.value;
        if (!isFinite(pt + v) || v <= 0 || seen[pt + '_' + v]) return;
        seen[pt + '_' + v] = 1;
        const k = F(pt / 60) * 60;
        const c = byTime[k] || (byTime[k] = { time: k, pts: [] });
        c.pts.push([pt, v]);
      });
      const fresh = Object.values(byTime).sort((a, b) => a.time - b.time);
      fresh.forEach((c, i) => {
        c.pts.sort((a, b) => a[0] - b[0]);
        c.close = c.pts[c.pts.length - 1][1];
        c.open = i ? fresh[i - 1].close : c.pts[0][1];
      });
      // Merge finished candles into per-symbol storage.
      const stored = loadStored(sym);
      fresh.filter((c) => c.time < CM).forEach((c) => { stored[c.time] = [c.open, c.close]; });
      saveStored(sym, stored);
      const candles = Object.keys(stored).sort((a, b) => a - b)
        .map((k) => ({ time: +k, open: stored[k][0], close: stored[k][1] }));
      const db = loadLive(sym);

      // Judge pending signals with the candle that just finished.
      const prev = candles[candles.length - 1];
      if (prev && prev.time === CM - 60 && db.lastJudged < prev.time) {
        const col = prev.close > prev.open ? 1 : prev.close < prev.open ? -1 : 0;
        if (col) {
          if (db.pending && db.pending.time === prev.time) {
            db.total++; if (db.pending.dir === col) db.wins++; db.pending = null;
          }
          if (db.sPending && db.sPending.time === prev.time) {
            db.sTotal++; if (db.sPending.dir === col) db.sWins++; db.sPending = null;
          }
        } else { db.pending = null; db.sPending = null; }
        db.lastJudged = prev.time;
        saveLive(sym, db);
      }

      // Evaluate once per new candle, signal applies to current candle.
      if (CM !== lastEvalCM && candles.length >= 1500) {
        lastEvalCM = CM;
        result = evaluate(candles, { payout: 0.82 });
        const elapsed = now - CM;
        if (elapsed <= 10) { // launch guard: late start = not counted
          if (result.signal === 'UP' || result.signal === 'DOWN') {
            db.pending = { time: CM, dir: result.signal === 'UP' ? 1 : -1 };
          }
          if (result.best && result.best.livePred) {
            db.sPending = { time: CM, dir: result.best.livePred };
          }
          saveLive(sym, db);
        }
      }

      if (candles.length < 1500) {
        $('cy-sig').textContent = 'WAIT';
        $('cy-best').textContent = 'ক্যান্ডেল মাত্র ' + candles.length + 'টা। চার্ট পেছনে স্ক্রল করে আরও ডাটা লোড করো, কমপক্ষে ১৫০০ লাগবে।';
      } else if (result) {
        const sig = result.signal;
        $('cy-sig').textContent = sig === 'UP' ? 'UP ↑' : sig === 'DOWN' ? 'DOWN ↓' : 'WAIT';
        $('cy-sig').style.color = sig === 'UP' ? 'lime' : sig === 'DOWN' ? '#f88' : '#fff';
        if (result.best) {
          $('cy-best').innerHTML =
            'সেরা নিয়ম: ' + result.best.name + '<br>ফরওয়ার্ড ' +
            result.best.wins + '/' + result.best.n + ' = ' + result.best.rate + '%' +
            ' · ১ম অর্ধেক ' + result.best.firstHalf + '% · ২য় অর্ধেক ' + result.best.secondHalf + '%';
        }
        $('cy-note').textContent = sig === 'WAIT'
          ? 'গেট পাস করেনি, তাই সিগন্যাল নেই। ব্রেক-ইভেন ' + result.breakEven + '% (82% পেআউট)। ক্যান্ডেল ' + candles.length + 'টা।'
          : 'গেট পাস করেছে: ' + (result.reason || '') + ' · ব্রেক-ইভেন ' + result.breakEven + '%। ডেমোতে যাচাই করো।';
      }
      $('cy-live').innerHTML =
        'লাইভ টেস্ট: ' + db.wins + '/' + db.total + ' ' + pct(db.wins, db.total) +
        '<br>ছায়া (সেরা নিয়ম): ' + db.sWins + '/' + db.sTotal + ' ' + pct(db.sWins, db.sTotal);
    } catch (err) {
      $('cy-best').textContent = 'ERROR: ' + (err && err.message ? err.message : err);
    }
  }
  tick();
  const timer = setInterval(tick, 1000);
})();
