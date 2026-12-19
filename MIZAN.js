// ==UserScript==
// @name         MIZAN OTC V6.6 - Historical Match + Locked Forward Test (auto-feed)
// @namespace    mizan-tools
// @version      6.6.0
// @description  Historical 5-candle pattern matcher with an immutable forward-test logger (honest hit rate, payout aware)
// @match        *://*.quotex.io/*
// @match        *://*.qxbroker.com/*
// @match        *://*.market-qx.info/*
// @match        *://*.qxbroker.xyz/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  'use strict';

  const VERSION = '6.6.0';
  const ID = 'mizan-otc-v65';
  const STYLE = ID + '-style';
  const PREFIX = 'MIZAN_OTC_V65_';
  const SESSION_KEY = PREFIX + 'GLOBAL_SESSION';

  const PATTERN_LENGTH = 5;
  const MIN_HISTORY = 45;
  const MIN_MATCHES = 5;
  const MIN_SIMILARITY = 0.65;
  const MIN_EDGE = 0.58;
  const MAX_NEIGHBORS = 30;
  const MAX_MEMORY = 5000;
  const BACKTEST_WINDOW = 350;
  const PURGE_GAP = 1;
  const MAX_CANDLES = 8000;
  const MAX_FWD = 2000;

  const PAYOUT = 0.8;
  const BREAKEVEN = 1 / (1 + PAYOUT);
  const VOID_AFTER_SEC = 600;

  document.getElementById(ID)?.remove();
  document.getElementById(STYLE)?.remove();
  for (const v of [64, 63, 62, 61, 60]) {
    document.getElementById('mizan-otc-v' + v)?.remove();
    document.getElementById('mizan-otc-v' + v + '-style')?.remove();
  }

  const css = document.createElement('style');
  css.id = STYLE;
  css.textContent = `
#${ID}{position:fixed;z-index:2147483647;top:65px;left:6px;width:268px;max-width:calc(100vw - 12px);background:rgba(12,22,36,.96);color:#fff;border:1px solid #315b78;border-radius:10px;box-shadow:0 5px 22px #0009;font:11px Arial;user-select:none;overflow:hidden}
#${ID} *{box-sizing:border-box}
#${ID} .head{padding:8px;background:linear-gradient(90deg,#087f8c,#2455a4);display:flex;justify-content:space-between;align-items:center;cursor:move;touch-action:none}
#${ID} button{border:0;border-radius:4px;background:#ffffff25;color:white;padding:4px 7px;font-size:11px;font-weight:bold}
#${ID} .body{padding:8px;max-height:calc(100vh - 110px);overflow-y:auto}
#${ID} .top,#${ID} .line{display:flex;justify-content:space-between;align-items:center;gap:5px;margin:5px 0}
#${ID} .asset{color:#9edaff;font-weight:bold}
#${ID} .muted{color:#9fb4c8}
#${ID} .price{font-size:18px;font-weight:bold;margin:5px 0}
#${ID} .signal{text-align:center;font-size:16px;font-weight:bold;padding:9px 5px;border-radius:6px;background:#ffffff12;margin:7px 0}
#${ID} .green{color:#00ef9b}
#${ID} .red{color:#ff657b}
#${ID} .yellow{color:#ffd166}
#${ID} .stats{display:grid;grid-template-columns:repeat(2,1fr);gap:5px;margin-top:7px}
#${ID} .stat{background:#ffffff0b;border-radius:5px;padding:7px 6px;display:flex;justify-content:space-between;gap:4px}
#${ID} .section{background:#ffffff0b;border-radius:6px;padding:7px;margin-top:7px}
#${ID} .reason{font-size:10px;line-height:1.5;color:#d6e5f4;overflow-wrap:anywhere}
#${ID} .foot{display:flex;gap:5px;margin-top:8px}
#${ID} .foot button{flex:1;padding:7px 2px;background:#245b78;font-size:9px}
#${ID} .note{font-size:9px;color:#8fa6bb;margin-top:6px;text-align:center}
#${ID}.min .body{display:none}
`;
document.head.appendChild(css);

  const panel = document.createElement('div');
  panel.id = ID;
  panel.innerHTML = `
<div class="head" id="m65-drag">
  <b>✦ MIZAN · PATTERN MATCH V6.6</b>
  <span><button id="m65-min">−</button> <button id="m65-close">×</button></span>
</div>
<div class="body">
  <div class="top"><span class="asset" id="m65-asset">DETECTING</span><span id="m65-conn">CONNECTING</span></div>
  <div class="price" id="m65-price">---</div>
  <div class="line"><span class="muted">M1 COUNTDOWN</span><b id="m65-time">--</b></div>
  <div class="signal yellow" id="m65-signal">LOADING HISTORY...</div>

  <div class="section">
    <div class="line"><b class="green">NEXT CANDLE</b><b id="m65-next">WAIT</b></div>
    <div class="line"><span class="muted">Historical GREEN</span><b class="green" id="m65-green">--</b></div>
    <div class="line"><span class="muted">Historical RED</span><b class="red" id="m65-red">--</b></div>
    <div class="line"><span class="muted">Pattern Matches</span><b id="m65-matches">0</b></div>
    <div class="line"><span class="muted">Best Similarity</span><b id="m65-similarity">--</b></div>
    <div class="reason" id="m65-detail">Waiting for historical patterns...</div>
  </div>

  <div class="stats">
    <div class="stat"><span class="muted">WIN</span><b class="green" id="m65-win">0</b></div>
    <div class="stat"><span class="muted">LOSS</span><b class="red" id="m65-loss">0</b></div>
    <div class="stat"><span class="muted">WIN RATE</span><b id="m65-rate">--</b></div>
    <div class="stat"><span class="muted">PENDING</span><b id="m65-pending">0</b></div>
  </div>

  <div class="section">
    <div class="line"><b class="green">BACKTEST</b><b id="m65-backtest">--</b></div>
    <div class="line"><span class="muted">Correct / Wrong</span><b id="m65-correct">0 / 0</b></div>
    <div class="line"><span class="muted">Test Signals</span><b id="m65-tests">0</b></div>
    <div class="line"><span class="muted">Historical Candles</span><b id="m65-history">0</b></div>
    <div class="line"><span class="muted">Training Patterns</span><b id="m65-training">0</b></div>
  </div>

  <div class="section">
    <div class="line"><b class="yellow">FORWARD TEST · LOCKED</b><b id="m65-fwd-verdict">--</b></div>
    <div class="line"><span class="muted">Signals</span><b id="m65-fwd-n">0</b></div>
    <div class="line"><span class="muted">Win / Loss / Draw</span><b id="m65-fwd-wld">0 / 0 / 0</b></div>
    <div class="line"><span class="muted">Real hit rate</span><b id="m65-fwd-rate">--</b></div>
    <div class="line"><span class="muted">Wilson lower 95%</span><b id="m65-fwd-lbr">--</b></div>
    <div class="line"><span class="muted">Need @ 80% payout</span><b id="m65-fwd-need">55.6%</b></div>
    <div class="line"><span class="muted">Late / Void / Drift</span><b id="m65-fwd-diag">0 / 0 / --</b></div>
  </div>

  <div class="line"><span class="muted">LAST RESULT</span><b id="m65-result">---</b></div>
  <div class="line"><span class="muted">FUEL</span><b class="green" id="m65-engine">STARTING</b></div>
  <div class="line"><span class="muted">FEED</span><b id="m65-feed">SCANNING</b></div>

  <div class="foot">
    <button id="m65-copy">COPY</button>
    <button id="m65-export">EXPORT</button>
    <button id="m65-reset">RESET</button>
    <button id="m65-probe">PROBE</button>
  </div>
  <div class="note">Read-only. No orders. History ≠ guarantee.</div>
</div>`;
  document.body.appendChild(panel);

  const $ = (id) => document.getElementById(id);

  let running = true;
  let timer = null;
  let store = null;
  let lastAsset = '';
  let candlesMap = new Map();
  let examples = [];
  let pending = [];
  let processedKeys = new Set();
  let stats = { win: 0, loss: 0, draw: 0 };
  let session = { win: 0, loss: 0, draw: 0 };
  let lastForecastKey = null;
  let lastResult = '---';
  let lastPrediction = null;
  let backtestResult = null;
  let backtestCount = 0;
  let lastReport = {};
  let lastSource = '--';
  let lastSpan = 0;
  let seeded = false;
  let revisions = 0;
  let maxSeenTime = 0;
  let fwd = { records: [], version: VERSION };
  let fwdCache = { key: '', settled: -1, out: null };

  function normSymbol(s) {
    return String(s || '').toUpperCase().replace(/[^A-Z0-9_]/g, '_');
  }

  function pairKey(symbol) {
    return PREFIX + normSymbol(symbol);
  }

  function fwdKey(symbol) {
    return PREFIX + 'FWD_' + normSymbol(symbol);
  }

  function safeSave() {
    if (!lastAsset) return;
    try {
      localStorage.setItem(pairKey(lastAsset), JSON.stringify({
        version: VERSION,
        symbol: lastAsset,
        stats,
        pending,
        lastResult,
        revisions
      }));
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } catch (e) {}
  }

  function saveForward() {
    if (!lastAsset) return;
    try {
      localStorage.setItem(fwdKey(lastAsset), JSON.stringify({
        version: VERSION,
        symbol: lastAsset,
        payout: PAYOUT,
        records: fwd.records.slice(-MAX_FWD)
      }));
    } catch (e) {}
  }

  function loadPair(symbol) {
    examples = [];
    pending = [];
    processedKeys = new Set();
    stats = { win: 0, loss: 0, draw: 0 };
    lastForecastKey = null;
    lastResult = '---';
    lastPrediction = null;
    backtestResult = null;
    backtestCount = 0;
    seeded = false;
    revisions = 0;

    try {
      const raw = localStorage.getItem(pairKey(symbol));
      if (raw) {
        const d = JSON.parse(raw);
        stats = d.stats || stats;
        pending = Array.isArray(d.pending) ? d.pending : [];
        lastResult = d.lastResult || '---';
      }
    } catch (e) {}

    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (raw) session = { ...session, ...JSON.parse(raw) };
    } catch (e) {}

    fwd = { records: [], version: VERSION };
    try {
      const raw = localStorage.getItem(fwdKey(symbol));
      if (raw) {
        const d = JSON.parse(raw);
        if (Array.isArray(d.records)) fwd.records = d.records;
      }
    } catch (e) {}
    fwdCache = { key: '', settled: -1, out: null };
  }

  function normalizeTime(t) {
    t = Number(t);
    if (!Number.isFinite(t)) return NaN;
    if (t > 1e12) t /= 1000;
    return t;
  }

  // ---------------------------------------------------------------- data feed
  //
  // V6.6 · multi-strategy feed discovery.
  // The old build assumed ONE broker build's prop name (historyPoints). This one
  // walks the live React tree (element props + hook state + stateNode) of
  // whatever platform the panel is running on, and locks onto any array that is
  // structurally a time series. Structure beats naming: field names differ
  // between broker builds, shapes do not.

  const TIME_KEYS = ['time', 't', 'timestamp', 'ts', 'date', 'startTime', 'openTime', 'from', 'timeMs', 'createdAt'];
  const VALUE_KEYS = ['value', 'price', 'p', 'close', 'c', 'last', 'rate', 'quote', 'bid', 'mid'];

  const MAX_VISITS = 55000;
  const SCAN_GAP = 2500;
  const STALE_MS = 30000;

  let feedArray = null;
  let feedSource = '';
  let feedBest = null;
  let candidates = [];
  let lastFull = 0;
  let lastProgress = 0;
  let lastCount = 0;
  let scanInfo = { elements: 0, arrays: 0, note: 'not scanned' };

  let symbolRaw = '';
  let symbolStable = '';
  let symbolSeen = 0;
  let symbolAt = 0;

  function numOf(v) {
    if (typeof v === 'number') return v;
    if (typeof v === 'string' && v.trim() !== '') return Number(v);
    return NaN;
  }

  function asPoint(o) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
    let t = NaN;
    let v = NaN;
    for (const k of TIME_KEYS) {
      if (k in o) {
        const x = numOf(o[k]);
        if (isFinite(x)) { t = x; break; }
      }
    }
    for (const k of VALUE_KEYS) {
      if (k in o) {
        const x = numOf(o[k]);
        if (isFinite(x)) { v = x; break; }
      }
    }
    if (!isFinite(t) || !isFinite(v) || v <= 0) return null;
    t = normalizeTime(t);
    if (!isFinite(t) || t < 1e9 || t > 4e9) return null;
    return { time: t, value: v };
  }

  function seriesScore(arr) {
    if (!Array.isArray(arr) || arr.length < 12) return 0;
    const idx = [0, 1, 2, arr.length >> 1, arr.length - 2, arr.length - 1];
    let hit = 0;
    let tried = 0;
    for (const i of idx) {
      if (i < 0 || i >= arr.length) continue;
      tried++;
      if (asPoint(arr[i])) hit++;
    }
    return tried && hit / tried >= 0.8 ? arr.length : 0;
  }

  function harvest(arr, label) {
    if (!seriesScore(arr)) return null;
    const points = [];
    for (let i = 0; i < arr.length && points.length < 20000; i++) {
      const p = asPoint(arr[i]);
      if (p) points.push(p);
    }
    if (points.length < 12) return null;
    points.sort((a, b) => a.time - b.time);
    return { arr, points, source: label };
  }

  let seenWalk = new WeakSet();
  let walkBudget = 0;

  function pushCandidate(h) {
    if (!h || !h.points.length) return;
    candidates.push(h);
    candidates.sort((a, b) => b.points.length - a.points.length);
    if (candidates.length > 6) candidates.length = 6;
  }

  function walkLabelled(root, label, depth, bag) {
    if (!root || typeof root !== 'object' || depth > 4 || walkBudget <= 0) return;
    if (seenWalk.has(root)) return;
    seenWalk.add(root);
    walkBudget--;

    if (Array.isArray(root)) {
      bag.arrays++;
      const h = harvest(root, label);
      if (h) pushCandidate(h);
      return;
    }

    let keys;
    try { keys = Object.keys(root); } catch (e) { return; }
    if (keys.length > 150) keys = keys.slice(0, 150);

    for (const k of keys) {
      if (k === 'return' || k === 'child' || k === 'sibling' || k === 'alternate' || k === 'stateNode' || k === '_owner' || k === 'ref') continue;
      let val;
      try { val = root[k]; } catch (e) { continue; }
      if (!val || typeof val !== 'object') continue;
      walkLabelled(val, label + '.' + k, depth + 1, bag);
    }
  }

  function reactKeysOf(el) {
    const out = [];
    try {
      for (const k of Object.keys(el)) {
        if (k.indexOf('__reactFiber$') === 0 || k.indexOf('__reactInternalInstance$') === 0 || k.indexOf('__reactProps$') === 0) out.push(k);
      }
    } catch (e) {}
    return out;
  }

  function scanTree() {
    const bag = { arrays: 0 };
    candidates = [];
    seenWalk = new WeakSet();
    walkBudget = MAX_VISITS;
    lastFull = Date.now();
    scanInfo = { elements: 0, arrays: 0, note: 'no react tree found' };

    const tol = [];
    try {
      for (const el of document.querySelectorAll('canvas, #graph, [data-test*="chart"], [class*="chart"], [class*="graph"], [class*="tv-"]')) tol.push(el);
      const every = document.querySelectorAll('body *');
      for (let i = 0; i < every.length && tol.length < 6000; i++) tol.push(every[i]);
    } catch (e) {}

    for (const el of tol) {
      if (walkBudget <= 0) break;
      const ks = reactKeysOf(el);
      if (!ks.length) continue;
      scanInfo.elements++;

      for (const k of ks) {
        if (k.indexOf('__reactProps$') === 0) {
          let props;
          try { props = el[k]; } catch (e) { continue; }
          walkLabelled(props, 'props', 0, bag);
          continue;
        }

        let f;
        try { f = el[k]; } catch (e) { continue; }

        for (let up = 0; f && up < 3; up++, f = f.return) {
          if (walkBudget <= 0) break;
          if (f.memoizedProps) walkLabelled(f.memoizedProps, 'fiber.props', 0, bag);

          let h = f.memoizedState;
          for (let i = 0; h && i < 40 && walkBudget > 0; i++, h = h.next) {
            if (h.memoizedState) walkLabelled(h.memoizedState, 'hook', 0, bag);
          }

          try {
            if (f.stateNode && typeof f.stateNode === 'object') walkLabelled(f.stateNode, 'stateNode', 0, bag);
          } catch (e) {}
        }
      }
    }

    scanInfo.arrays = bag.arrays;
    scanInfo.note = candidates.length ? 'locked' : 'no time-series array found';

    if (candidates.length) {
      const best = candidates[0];
      feedArray = best.arr;
      feedSource = best.source;
      feedBest = best;
      lastCount = best.points.length;
      lastProgress = Date.now();
    } else {
      feedArray = null;
      feedSource = '';
      feedBest = null;
    }
  }

  function refreshFeed() {
    if (!feedArray) return;
    const h = harvest(feedArray, feedSource);
    if (h && h.points.length) {
      feedBest = h;
      if (h.points.length !== lastCount) {
        lastCount = h.points.length;
        lastProgress = Date.now();
      }
    }
  }

  function detectSymbol() {
    if (Date.now() - symbolAt < 1500) return symbolStable || symbolRaw || 'PAIR';
    symbolAt = Date.now();

    let found = '';
    const sels = ['[data-test*="asset"]', '[data-test*="symbol"]', '[class*="asset-name"]', '[class*="assetName"]', '[class*="symbol"]', '[class*="pair"]', '[class*="instrument"]'];
    for (const s of sels) {
      let els;
      try { els = document.querySelectorAll(s); } catch (e) { continue; }
      for (let i = 0; i < els.length && i < 20; i++) {
        const txt = (els[i].textContent || '').trim().replace(/\s+/g, '');
        if (txt.length >= 5 && txt.length <= 14 && /^[A-Za-z]{2,8}[\/\-_]?[A-Za-z]{0,8}(_otc)?$/i.test(txt) && /[A-Za-z]/.test(txt.slice(2))) {
          found = txt.toUpperCase();
          break;
        }
      }
      if (found) break;
    }

    if (!found) {
      try {
        for (const k of Object.keys(localStorage)) {
          if (!/symbol|asset|pair/i.test(k)) continue;
          const v = String(localStorage.getItem(k) || '').replace(/[^A-Za-z0-9_\-\/]/g, '');
          if (v.length >= 5 && v.length <= 14) { found = v.toUpperCase(); break; }
        }
      } catch (e) {}
    }

    if (found && found === symbolRaw) symbolSeen++;
    else { symbolRaw = found; symbolSeen = found ? 1 : 0; }

    if (symbolSeen >= 2 && symbolRaw) symbolStable = symbolRaw;
    return symbolStable || 'PAIR';
  }

  function getReactData() {
    const now = Date.now();

    if (!feedArray) {
      if (now - lastFull > SCAN_GAP) scanTree();
    } else {
      refreshFeed();
      if (now - lastProgress > STALE_MS && now - lastFull > SCAN_GAP) scanTree();
    }

    if (!feedBest || !feedBest.points.length) return null;

    const pts = feedBest.points;
    const last = pts[pts.length - 1];

    return {
      symbol: detectSymbol(),
      points: pts,
      historyLength: pts.length,
      initialLength: pts.length,
      source: feedSource,
      quote: { time: last.time, price: last.value }
    };
  }

  function feedLabel() {
    if (!feedArray || !feedBest) return 'NO FEED · TAP PROBE';
    const short = feedSource.split('.').slice(-2).join('.').replace(/^\./, '');
    return feedBest.points.length + ' pts · ' + short;
  }

  function probe() {
    const pts = feedBest ? feedBest.points : [];
    const last = pts.length ? pts[pts.length - 1] : null;

    const dump = {
      app: 'MIZAN PROBE · panel v' + VERSION,
      url: location.href,
      isoTime: new Date().toISOString(),
      feed: {
        found: !!feedArray,
        source: feedSource,
        points: pts.length,
        first: pts.length ? pts[0] : null,
        last
      },
      skewMinutes: last ? Math.round((last.time - Date.now() / 1000) / 60) : null,
      candidates: candidates.map((c) => ({
        source: c.source,
        length: c.points.length,
        first: c.points[0],
        last: c.points[c.points.length - 1],
        itemKeys: (() => {
          try { return Object.keys(c.arr[0]); } catch (e) { return []; }
        })()
      })),
      scan: scanInfo,
      symbol: detectSymbol(),
      canvases: (() => {
        try {
          return Array.from(document.querySelectorAll('canvas')).slice(0, 6).map((c) => ({ w: c.width, h: c.height, cls: String(c.className || '').slice(0, 60) }));
        } catch (e) { return []; }
      })(),
      iframes: (() => {
        try { return Array.from(document.querySelectorAll('iframe')).slice(0, 5).map((f) => f.src); } catch (e) { return []; }
      })(),
      globals: (() => {
        try { return Object.keys(window).filter((k) => /chart|quote|store|socket|trade|candle|feed|tv/i.test(k)).slice(0, 60); } catch (e) { return []; }
      })(),
      storage: (() => {
        const out = {};
        try {
          for (const k of Object.keys(localStorage)) out[k] = String(localStorage.getItem(k) || '').slice(0, 60);
        } catch (e) {}
        return out;
      })()
    };

    showProbe(JSON.stringify(dump, null, 2));
  }

  function showProbe(txt) {
    const old = document.getElementById(ID + '-probe');
    if (old) old.remove();

    const box = document.createElement('div');
    box.id = ID + '-probe';
    box.style.cssText = 'position:fixed;z-index:2147483647;top:8px;left:8px;right:8px;bottom:8px;background:#08111d;color:#cfe6ff;border:1px solid #2b6a8f;border-radius:8px;padding:8px;display:flex;flex-direction:column;gap:6px';

    const ta = document.createElement('textarea');
    ta.value = txt;
    ta.style.cssText = 'flex:1;width:100%;background:#0b1725;color:#bfe0ff;border:1px solid #234;border-radius:6px;padding:6px;font:10px monospace';

    const bar = document.createElement('div');
    bar.style.cssText = 'display:flex;gap:6px';

    const cp = document.createElement('button');
    cp.textContent = 'COPY ALL';
    const cl = document.createElement('button');
    cl.textContent = 'CLOSE';
    cp.style.cssText = cl.style.cssText = 'flex:1;padding:9px;border:0;border-radius:6px;background:#245b78;color:#fff;font:bold 11px Arial';

    cp.onclick = () => {
      ta.focus();
      ta.select();
      try {
        document.execCommand('copy');
        cp.textContent = 'COPIED ✓';
      } catch (e) {
        cp.textContent = 'SELECT + COPY';
      }
    };
    cl.onclick = () => box.remove();

    bar.append(cp, cl);
    box.append(ta, bar);
    document.body.appendChild(box);

    ta.focus();
    ta.select();
    try {
      document.execCommand('copy');
      cp.textContent = 'COPIED ✓';
    } catch (e) {}
  }

  // ------------------------------------------------------- candle aggregation

  function addTick(t, v) {
    t = normalizeTime(t);
    v = Number(v);
    if (!Number.isFinite(t) || !Number.isFinite(v) || v <= 0) return;

    const minute = Math.floor(t / 60) * 60;
    if (t > maxSeenTime) maxSeenTime = t;
    const closedBefore = Math.floor(maxSeenTime / 60) * 60;

    let c = candlesMap.get(minute);

    if (!c) {
      if (minute < closedBefore) return;
      c = {
        time: minute,
        open: v, high: v, low: v, close: v,
        firstTime: t, lastTime: t,
        seen: new Set()
      };
      candlesMap.set(minute, c);
      if (candlesMap.size > MAX_CANDLES) {
        const oldest = [...candlesMap.keys()].sort((a, b) => a - b).slice(0, candlesMap.size - MAX_CANDLES);
        for (const k of oldest) candlesMap.delete(k);
      }
    }

    const id = t.toFixed(4) + '_' + v;
    if (c.seen.has(id)) return;
    c.seen.add(id);

    // A closed candle must never be rewritten by a late tick: that is exactly
    // what makes historical backtests look better than live results.
    if (minute < closedBefore) {
      revisions++;
      return;
    }

    if (t < c.firstTime) {
      c.firstTime = t;
      c.open = v;
    }

    if (t >= c.lastTime) {
      c.lastTime = t;
      c.close = v;
    }

    c.high = Math.max(c.high, v);
    c.low = Math.min(c.low, v);
  }

  function ingest(points, quote) {
    for (const p of points) addTick(p.time, p.value);
    if (quote) addTick(quote.time, quote.price);
  }

  function getCandles() {
    return [...candlesMap.values()].sort((a, b) => a.time - b.time);
  }

  function direction(c) {
    const d = c.close - c.open;
    return Math.abs(d) < 1e-12 ? 0 : d > 0 ? 1 : -1;
  }

  function clamp(v, min = 0, max = 1) {
    return Math.max(min, Math.min(max, v));
  }

  // --------------------------------------------------------------- pattern math

  function makeFeature(cs, start) {
    if (start < 0 || start + PATTERN_LENGTH > cs.length) return null;

    const out = [];

    for (let i = 0; i < PATTERN_LENGTH; i++) {
      const c = cs[start + i];
      const range = Math.max(c.high - c.low, Math.abs(c.close - c.open), 1e-12);
      const body = (c.close - c.open) / range;
      const closePos = clamp((c.close - c.low) / range);
      const upper = Math.max(0, c.high - Math.max(c.open, c.close)) / range;
      const lower = Math.max(0, Math.min(c.open, c.close) - c.low) / range;

      out.push(body, closePos, clamp(upper), clamp(lower));
    }

    return out;
  }

  function similarity(a, b) {
    if (!a || !b || a.length !== b.length) return 0;

    let distance = 0;

    for (let i = 0; i < a.length; i++) {
      let d = Math.abs(a[i] - b[i]);
      if (i % 4 === 0) d *= 0.5;
      distance += d;
    }

    distance /= a.length;
    return clamp(1 - distance);
  }

  function buildSamples(cs) {
    const samples = [];

    for (let target = PATTERN_LENGTH; target < cs.length; target++) {
      const label = direction(cs[target]);
      if (!label) continue;

      const feature = makeFeature(cs, target - PATTERN_LENGTH);
      if (!feature) continue;

      samples.push({ feature, label, time: cs[target].time, index: target });
    }

    return samples.slice(-MAX_MEMORY);
  }

  function matchPattern(feature, samples, maxIndex = Infinity) {
    const matches = [];

    for (const sample of samples) {
      if (sample.index > maxIndex) continue;

      const sim = similarity(feature, sample.feature);
      if (sim < MIN_SIMILARITY) continue;

      matches.push({ similarity: sim, label: sample.label, time: sample.time });
    }

    matches.sort((a, b) => b.similarity - a.similarity);
    const selected = matches.slice(0, MAX_NEIGHBORS);

    let greenWeight = 0;
    let redWeight = 0;

    for (const m of selected) {
      const weight = Math.pow(m.similarity, 4);
      if (m.label > 0) greenWeight += weight;
      else redWeight += weight;
    }

    const total = greenWeight + redWeight;
    const greenRate = total ? greenWeight / total : 0;
    const redRate = total ? redWeight / total : 0;
    const bestSimilarity = selected[0]?.similarity || 0;

    let signal = 'WAIT';

    if (selected.length >= MIN_MATCHES && bestSimilarity >= MIN_SIMILARITY) {
      if (greenRate >= MIN_EDGE) signal = 'GREEN';
      else if (redRate >= MIN_EDGE) signal = 'RED';
    }

    return {
      signal,
      matches: selected.length,
      greenRate,
      redRate,
      bestSimilarity,
      selected,
      confidence: Math.round(Math.max(greenRate, redRate) * 100)
    };
  }

  // ------------------------------------------------------------------ backtest

  function runBacktest(cs, allSamples) {
    let correct = 0;
    let wrong = 0;
    let skipped = 0;
    let greenSignals = 0;
    let redSignals = 0;

    const start = Math.max(PATTERN_LENGTH + MIN_MATCHES + 5, cs.length - BACKTEST_WINDOW);

    for (let i = start; i < cs.length; i++) {
      const feature = makeFeature(cs, i - PATTERN_LENGTH);
      if (!feature) continue;

      // purge gap: never let the outcome candle sit inside the neighbour set
      const result = matchPattern(feature, allSamples, i - PATTERN_LENGTH - 1 - PURGE_GAP);
      const actual = direction(cs[i]);

      if (!actual || result.signal === 'WAIT') {
        skipped++;
        continue;
      }

      if (result.signal === 'GREEN') greenSignals++;
      if (result.signal === 'RED') redSignals++;

      const predicted = result.signal === 'GREEN' ? 1 : -1;
      if (predicted === actual) correct++;
      else wrong++;
    }

    const tests = correct + wrong;

    return {
      correct,
      wrong,
      skipped,
      tests,
      greenSignals,
      redSignals,
      accuracy: tests ? Number((correct / tests * 100).toFixed(2)) : 0,
      coverage: (cs.length - start) > 0 ? Number((tests / (cs.length - start) * 100).toFixed(2)) : 0,
      window: cs.length - start,
      totalCandles: cs.length,
      method: 'CHRONOLOGICAL HISTORICAL PATTERN MATCHING',
      patternLength: PATTERN_LENGTH,
      minimumMatches: MIN_MATCHES,
      minimumSimilarity: MIN_SIMILARITY,
      minimumEdge: MIN_EDGE,
      purgeGap: PURGE_GAP,
      lookAhead: false
    };
  }

  function updateHistory(cs) {
    if (cs.length < MIN_HISTORY) return;
    if (backtestCount === cs.length && backtestResult) return;

    const allSamples = buildSamples(cs);
    examples = allSamples.filter((s) => s.index < cs.length - PATTERN_LENGTH);
    backtestResult = runBacktest(cs, allSamples);
    backtestCount = cs.length;
    safeSave();
  }

  // ------------------------------------------------------- live pending results

  function validatePending(c) {
    const keep = [];

    for (const p of pending) {
      if (p.targetKey !== c.time) {
        keep.push(p);
        continue;
      }

      const delta = c.close - p.entryPrice;
      const actual = Math.abs(delta) < 1e-12 ? 0 : delta > 0 ? 1 : -1;
      const predicted = p.signal === 'GREEN' ? 1 : -1;

      let outcome = 'DRAW';
      if (actual) outcome = actual === predicted ? 'WIN' : 'LOSS';

      if (outcome === 'WIN') { stats.win++; session.win++; }
      if (outcome === 'LOSS') { stats.loss++; session.loss++; }
      if (outcome === 'DRAW') { stats.draw++; session.draw++; }

      lastResult = outcome;
    }

    pending = keep;
    safeSave();
  }

  // ------------------------------------------------- forward test (the honest part)

  function wilsonLower(wins, n, z = 1.96) {
    if (!n) return 0;
    const phat = wins / n;
    const denom = 1 + (z * z) / n;
    const center = phat + (z * z) / (2 * n);
    const margin = z * Math.sqrt((phat * (1 - phat)) / n + (z * z) / (4 * n * n));
    return Math.max(0, (center - margin) / denom);
  }

  function forwardStats() {
    const settleCount = fwd.records.filter((r) => r.outcome).length;
    const cacheKey = fwd.records.length + ':' + settleCount;
    if (fwdCache.key === cacheKey && fwdCache.out) return fwdCache.out;

    let win = 0, loss = 0, draw = 0, pendingCount = 0, voided = 0, late = 0;
    let driftSum = 0, driftN = 0;

    for (const r of fwd.records) {
      if (r.late) late++;
      if (!r.outcome) {
        if (r.void) voided++;
        else pendingCount++;
        continue;
      }
      if (r.outcome === 'WIN') win++;
      else if (r.outcome === 'LOSS') loss++;
      else draw++;
      if (Number.isFinite(r.openDrift)) {
        driftSum += Math.abs(r.openDrift);
        driftN++;
      }
    }

    const settled = win + loss;
    const rate = settled ? win / settled : 0;
    const lbr = wilsonLower(win, settled);

    let verdict = 'NEED MORE';
    if (settled >= 30) {
      if (lbr >= BREAKEVEN) verdict = 'EDGE';
      else if (rate < BREAKEVEN) verdict = 'NO EDGE';
      else verdict = 'UNPROVEN';
    }

    const out = {
      total: fwd.records.length,
      win, loss, draw, pending: pendingCount, voided, late,
      settled,
      rate,
      wilson: lbr,
      breakeven: BREAKEVEN,
      payout: PAYOUT,
      drift: driftN ? driftSum / driftN : 0,
      driftN,
      verdict
    };

    fwdCache = { key: cacheKey, out };
    return out;
  }

  function resolveForward(closed) {
    if (!fwd.records.length) return false;

    const byKey = new Map();
    for (const c of closed) byKey.set(c.time, c);

    let changed = false;
    const nowSec = Date.now() / 1000;

    for (const r of fwd.records) {
      if (r.outcome || r.void) continue;

      const c = byKey.get(r.targetKey);

      if (!c) {
        if (nowSec > r.targetKey + VOID_AFTER_SEC) {
          r.void = true;
          r.voidReason = 'no closed candle captured';
          changed = true;
        }
        continue;
      }

      const delta = c.close - r.entryPrice;
      const actual = Math.abs(delta) < 1e-12 ? 0 : delta > 0 ? 1 : -1;
      const predicted = r.signal === 'GREEN' ? 1 : -1;

      r.outcome = actual === 0 ? 'DRAW' : actual === predicted ? 'WIN' : 'LOSS';
      r.closeAtResolve = Number(c.close.toFixed(6));
      r.openDrift = Number((c.open - r.entryPrice).toFixed(6));
      r.resolvedAt = Date.now();
      r.resolveLagSec = Math.round(nowSec - (r.targetKey + 60));
      changed = true;
    }

    if (changed) saveForward();
    return changed;
  }

  function logForward(current, closed, result, secInto) {
    const key = current.time + '-' + result.signal;
    if (fwd.records.some((r) => r.id === key)) return;

    const feature = makeFeature(closed, closed.length - PATTERN_LENGTH);

    fwd.records.push({
      id: key,
      symbol: normSymbol(lastAsset),
      targetKey: current.time,
      signal: result.signal,
      entryPrice: Number(current.open.toFixed(6)),
      openAtFire: Number(current.open.toFixed(6)),
      highAtFire: Number(current.high.toFixed(6)),
      lowAtFire: Number(current.low.toFixed(6)),
      firedAt: Date.now(),
      secInto: Math.round(secInto),
      late: secInto > 30,
      greenRate: Number(result.greenRate.toFixed(4)),
      redRate: Number(result.redRate.toFixed(4)),
      matches: result.matches,
      bestSimilarity: Number(result.bestSimilarity.toFixed(4)),
      confidence: result.confidence,
      feature: feature ? feature.slice() : null,
      payout: PAYOUT,
      breakeven: Number(BREAKEVEN.toFixed(4)),
      version: VERSION
    });

    if (fwd.records.length > MAX_FWD) fwd.records = fwd.records.slice(-MAX_FWD);
    saveForward();
  }

  // ------------------------------------------------------------------ forecast

  function forecast(current, closed) {
    if (lastForecastKey === current.time) return;
    lastForecastKey = current.time;

    const feature = makeFeature(closed, closed.length - PATTERN_LENGTH);

    if (!feature || examples.length < MIN_MATCHES) {
      showWait('NOT ENOUGH HISTORICAL PATTERNS');
      return;
    }

    const result = matchPattern(feature, examples);

    lastPrediction = {
      signal: result.signal,
      greenRate: result.greenRate,
      redRate: result.redRate,
      matches: result.matches,
      bestSimilarity: result.bestSimilarity,
      confidence: result.confidence,
      time: current.time
    };

    $('m65-green').textContent = (result.greenRate * 100).toFixed(1) + '%';
    $('m65-red').textContent = (result.redRate * 100).toFixed(1) + '%';
    $('m65-matches').textContent = result.matches;
    $('m65-similarity').textContent = (result.bestSimilarity * 100).toFixed(1) + '%';

    $('m65-detail').textContent =
      'Matched ' + result.matches + ' similar historical patterns. ' +
      'GREEN ' + (result.greenRate * 100).toFixed(1) + '% / ' +
      'RED ' + (result.redRate * 100).toFixed(1) + '%.';

    if (result.signal === 'WAIT') {
      showWait('NO CLEAR HISTORICAL EDGE');
      safeSave();
      return;
    }

    // seconds elapsed inside the forming candle, taken from the feed itself
    const secInto = Math.max(0, Math.min(60, Math.round(current.lastTime - current.time)));

    pending.push({
      targetKey: current.time,
      entryPrice: current.open,
      signal: result.signal,
      createdAt: Date.now()
    });

    logForward(current, closed, result, secInto);

    $('m65-signal').textContent = result.signal + ' · HISTORICAL MATCH';
    $('m65-signal').className = 'signal ' + (result.signal === 'GREEN' ? 'green' : 'red');
    $('m65-next').textContent = result.signal;
    safeSave();
  }

  function showWait(reason) {
    $('m65-signal').textContent = 'WAIT';
    $('m65-signal').className = 'signal yellow';
    $('m65-next').textContent = 'WAIT';
    $('m65-green').textContent = '--';
    $('m65-red').textContent = '--';
    $('m65-matches').textContent = '0';
    $('m65-similarity').textContent = '--';
    $('m65-detail').textContent = reason;
  }

  // ---------------------------------------------------------------------- ui

  function updateUI(cs, ctx, remaining) {
    $('m65-asset').textContent = ctx.symbol;
    $('m65-price').textContent = Number(ctx.quote.price).toFixed(5);
    $('m65-time').textContent = '00:' + String(Math.ceil(remaining)).padStart(2, '0');
    $('m65-conn').textContent = 'LIVE';
    $('m65-conn').style.color = '#00ef9b';
    $('m65-history').textContent = cs.length;
    $('m65-training').textContent = examples.length;
    $('m65-win').textContent = stats.win;
    $('m65-loss').textContent = stats.loss;
    $('m65-pending').textContent = pending.length;

    const settled = stats.win + stats.loss;
    $('m65-rate').textContent = settled ? (stats.win / settled * 100).toFixed(1) + '%' : '--';

    $('m65-result').textContent = lastResult;
    $('m65-backtest').textContent = backtestResult ? backtestResult.accuracy + '%' : '--';
    $('m65-correct').textContent = backtestResult ? backtestResult.correct + ' / ' + backtestResult.wrong : '0 / 0';
    $('m65-tests').textContent = backtestResult ? backtestResult.tests : '0';
    $('m65-engine').textContent = 'V' + VERSION + ' · REVISIONS BLOCKED ' + revisions;

    const f = forwardStats();
    $('m65-fwd-n').textContent = f.total + ' (settled ' + f.settled + ')';
    $('m65-fwd-wld').textContent = f.win + ' / ' + f.loss + ' / ' + f.draw;
    $('m65-fwd-rate').textContent = f.settled ? (f.rate * 100).toFixed(1) + '%' : '--';
    $('m65-fwd-lbr').textContent = f.settled ? (f.wilson * 100).toFixed(1) + '%' : '--';
    $('m65-fwd-need').textContent = (f.breakeven * 100).toFixed(1) + '%';
    $('m65-fwd-diag').textContent = f.late + ' / ' + f.voided + ' / ' + (f.driftN ? (f.drift * 1e5).toFixed(0) + 'p' : '--');

    const vEl = $('m65-fwd-verdict');
    vEl.textContent = f.settled < 30 ? 'NEED MORE' : f.verdict;
    vEl.className = f.verdict === 'EDGE' ? 'green' : f.verdict === 'NO EDGE' ? 'red' : 'yellow';
  }

  function makeReport(ctx, cs, now) {
    const f = forwardStats();

    return {
      app: 'MIZAN OTC V' + VERSION + ' HISTORICAL PATTERN MATCH + FORWARD TEST',
      time: new Date().toISOString(),
      symbol: ctx.symbol,
      price: ctx.quote.price,
      historyPoints: ctx.points.length,
      historySource: ctx.source,
      initialPoints: ctx.initialLength,
      propsHistoryPoints: ctx.historyLength,
      totalCandles: cs.length,
      historyHours: lastSpan,
      laterTicksBlocked: revisions,
      trainingPatterns: examples.length,
      patternSettings: {
        patternLength: PATTERN_LENGTH,
        minimumMatches: MIN_MATCHES,
        minimumSimilarity: MIN_SIMILARITY,
        minimumDirectionalEdge: MIN_EDGE,
        maximumNeighbors: MAX_NEIGHBORS,
        purgeGap: PURGE_GAP,
        matchingMethod: 'Weighted historical similarity',
        lookAheadBias: false
      },
      backtest: backtestResult,
      liveStats: stats,
      sessionStats: session,
      pending,
      lastResult,
      prediction: lastPrediction,
      forwardTest: {
        payout: PAYOUT,
        breakeven: Number(BREAKEVEN.toFixed(4)),
        entryLockedAtSignal: true,
        settledCandlesOnly: true,
        summary: {
          total: f.total,
          settled: f.settled,
          win: f.win,
          loss: f.loss,
          draw: f.draw,
          pending: f.pending,
          voided: f.voided,
          late: f.late,
          hitRate: Number((f.rate * 100).toFixed(2)),
          wilsonLower95: Number((f.wilson * 100).toFixed(2)),
          averageOpenDrift: Number(f.drift.toFixed(6)),
          verdict: f.settled < 30 ? 'NEED MORE SAMPLES' : f.verdict
        },
        records: fwd.records.slice(-500)
      },
      dataTimestamp: now,
      note: 'Historical pattern frequency is not a future probability. Entry price is locked the moment the signal fires; closed-candle revisions are rejected.'
    };
  }

  function update() {
    if (!running) return;

    const ctx = getReactData();

    $('m65-feed').textContent = feedLabel();

    if (!ctx) {
      $('m65-conn').textContent = feedArray ? 'NO CHART DATA' : 'NO FEED · PROBE';
      $('m65-signal').textContent = feedArray ? 'FEED FOUND, NO POINTS' : 'NO CANDLE ARRAY FOUND — TAP PROBE';
      return;
    }

    if (!ctx.quote) {
      $('m65-conn').textContent = 'WAITING PRICE';
      return;
    }

    if (ctx.symbol !== lastAsset) {
      if (lastAsset) safeSave();

      lastAsset = ctx.symbol;
      candlesMap = new Map();
      maxSeenTime = 0;
      loadPair(ctx.symbol);

      $('m65-asset').textContent = ctx.symbol;
      showWait('LOADING PAIR HISTORY');
    }

    ingest(ctx.points, ctx.quote);

    const cs = getCandles();
    if (!cs.length) return;

    const now = normalizeTime(ctx.quote.time);
    const price = Number(ctx.quote.price);

    if (!Number.isFinite(now) || !Number.isFinite(price)) return;

    const currentKey = Math.floor(now / 60) * 60;
    const current = candlesMap.get(currentKey);
    if (!current) return;

    const remaining = Math.max(0, 60 - (now % 60));
    const closed = cs.filter((c) => c.time < currentKey);

    lastSource = ctx.source + ' + historyPoints';
    lastSpan = cs.length > 1 ? (cs[cs.length - 1].time - cs[0].time) / 3600 : 0;

    if (closed.length >= MIN_HISTORY) {
      if (backtestCount !== closed.length || !backtestResult) updateHistory(closed);

      if (!seeded) {
        seeded = true;
        showWait('HISTORICAL PATTERN MEMORY READY');
      }

      resolveForward(closed);
      processClosed(cs, currentKey);

      if (lastForecastKey !== currentKey) forecast(current, closed);
    } else {
      showWait('COLLECTING HISTORICAL CANDLES');
      $('m65-detail').textContent = 'Closed candles: ' + closed.length + ' / ' + MIN_HISTORY + ' required.';
    }

    updateUI(cs, ctx, remaining);
    lastReport = makeReport(ctx, cs, now);
  }

  function processClosed(cs, currentKey) {
    for (const c of cs) {
      if (c.time >= currentKey) continue;

      if (!processedKeys.has(c.time)) {
        validatePending(c);
        processedKeys.add(c.time);
      }
    }
  }

  timer = setInterval(update, 700);
  update();

  // ------------------------------------------------------------------ buttons

  $('m65-min').onclick = () => panel.classList.toggle('min');

  $('m65-close').onclick = () => {
    running = false;
    clearInterval(timer);
    safeSave();
    saveForward();
    panel.remove();
    document.getElementById(STYLE)?.remove();
  };

  $('m65-reset').onclick = () => {
    if (!confirm('এই pair-এর Live stats, Pending, Forward-test log আর learning state reset করবেন?')) return;

    try {
      localStorage.removeItem(pairKey(lastAsset));
      localStorage.removeItem(fwdKey(lastAsset));
    } catch (e) {}

    examples = [];
    pending = [];
    processedKeys = new Set();
    stats = { win: 0, loss: 0, draw: 0 };
    lastForecastKey = null;
    lastResult = 'RESET';
    lastPrediction = null;
    backtestResult = null;
    backtestCount = 0;
    seeded = false;
    revisions = 0;
    fwd = { records: [], version: VERSION };
    fwdCache = { key: '', settled: -1, out: null };

    showWait('PAIR RESET');
    $('m65-win').textContent = '0';
    $('m65-loss').textContent = '0';
    $('m65-rate').textContent = '--';
    $('m65-pending').textContent = '0';
    $('m65-training').textContent = '0';

    safeSave();
    saveForward();
  };

  $('m65-probe').onclick = () => {
    try {
      probe();
    } catch (e) {
      showProbe('PROBE FAILED: ' + (e && e.message ? e.message : String(e)));
    }
  };

  function flash(btn, label) {
    btn.textContent = label;
    setTimeout(() => {
      const el = $(btn.id);
      if (el) el.textContent = btn.id === 'm65-copy' ? 'COPY' : 'EXPORT';
    }, 1500);
  }

  $('m65-copy').onclick = () => {
    const btn = $('m65-copy');
    const report = JSON.stringify(lastReport, null, 2);

    const fallback = () => {
      const ta = document.createElement('textarea');
      ta.value = report;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      ta.remove();
      flash(btn, 'COPIED');
    };

    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(report).then(() => flash(btn, 'COPIED')).catch(fallback);
    } else {
      fallback();
    }
  };

  $('m65-export').onclick = () => {
    const btn = $('m65-export');
    const blob = new Blob([JSON.stringify(lastReport, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mizan-v65-' + normSymbol(lastAsset || 'log') + '-' + Date.now() + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    flash(btn, 'SAVED');
  };

  const drag = $('m65-drag');
  let dragging = false;
  let dx = 0;
  let dy = 0;

  drag.addEventListener('pointerdown', (e) => {
    if (e.target.tagName === 'BUTTON') return;
    dragging = true;
    const r = panel.getBoundingClientRect();
    dx = e.clientX - r.left;
    dy = e.clientY - r.top;
    try { drag.setPointerCapture(e.pointerId); } catch (e) {}
  });

  drag.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    panel.style.left = Math.max(0, Math.min(innerWidth - panel.offsetWidth, e.clientX - dx)) + 'px';
    panel.style.top = Math.max(0, Math.min(innerHeight - 40, e.clientY - dy)) + 'px';
  });

  drag.addEventListener('pointerup', () => { dragging = false; });
  drag.addEventListener('pointercancel', () => { dragging = false; });

  window.addEventListener('pagehide', () => {
    safeSave();
    saveForward();
  });
})();
