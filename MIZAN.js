/*
  MIZAN.js — Candle Power All-in-One প্যানেল
  --------------------------------------------
  Quotex-এর পেজের ভেতরে থাকা আসল দামের ডাটা (time/value) থেকে
  ১ মিনিটের ক্যান্ডেল বানিয়ে আলাদা প্যানেলে আঁকে।

  মোড ৪টা:
    Body = |Close - Open|                          (বডির পাওয়ার, পয়েন্টে)
    %    = Body / (High - Low) x 100               (বডি রেঞ্জের কত শতাংশ)
    Wick = উপরে উপরের উইক, নিচে নিচের উইক       (দুটোই পয়েন্টে)
    ATR  = Body / আগের ১৪টা ক্যান্ডেলের গড় রেঞ্জ  (যেমন 2.1x)

  Test বোতাম: পেজে যত ক্যান্ডেল আছে, তার ওপর কয়েকটা নিয়ম চালিয়ে
  অতীতে সত্যি কতবার ঠিক হয়েছিল তা দেখায় (নমুনার সংখ্যাসহ)।
  এটা ভবিষ্যদ্বাণী বা সিগন্যাল নয়।

  চার্ট পেছনে টেনে পুরনো ক্যান্ডেল লোড করলে সেগুলোও ধরে ফেলে,
  আগেরগুলোর সঙ্গে মিলিয়ে (merge) পেয়ার অনুযায়ী ফোনের
  localStorage-এ জমিয়ে রাখে। তাই একবার পেছনে স্ক্রল করলেই
  Test-এর নমুনা বড় হয়ে যায়, দিনের পর দিন বসে থাকতে হয় না।
  পেজ বন্ধ/রিলোড করলেও জমানো ডাটা থাকে (Test-এ "মুছো" বোতাম আছে)।

  এটা শুধু পড়ে আর আঁকে। কোনো ট্রেড করে না, সিগন্যাল দেয় না,
  কোথাও ডাটা পাঠায় না, পাসওয়ার্ড বা অ্যাকাউন্টের কিছু ছোঁয় না।
  বুকমার্কটা আবার চালালে প্যানেল বন্ধ হয়ে যাবে।
*/
(() => {
  // আগে থেকে চালু থাকলে বন্ধ করো (টগল)
  if (window.QP) { window.QP(); return; }

  const MODES = ['Body', '%', 'Wick', 'ATR'];
  const SIZES = [[94, 58], [94, 80], [72, 44]];   // প্যানেলের মাপ: [চওড়া vw, লম্বা vh]
  let mode = 0;          // কোন মোডে আছি
  let count = 22;        // কয়টা ক্যান্ডেল দেখাব
  let size = 0;          // SIZES-এর কোনটা
  let points = null;     // পেজ থেকে পাওয়া time/value অ্যারে (ক্যাশ)
  let nextScan = 0;      // আবার কখন খুঁজব
  let timer = null;
  let testOn = false;    // Test ফলাফল দেখাচ্ছি কি না
  let testKey = '';      // ফলাফল আবার হিসাব করা লাগবে কি না বুঝতে
  let pair = '';         // এখন কোন পেয়ার (যেমন AUD/USD (OTC))
  let store = new Map(); // মিনিট -> [সময়,O,H,L,C, টিক, প্রথম টিকের সময়, শেষ টিকের সময়]
  let dirty = false;     // জমানো ডাটা বদলেছে, সেভ করা লাগবে
  let lastSave = 0;
  let saveNote = '';     // localStorage ভরে গেলে সতর্কতা
  const MAX_CANDLES = 8000;   // পেয়ারপ্রতি সর্বোচ্চ (localStorage-এর সীমার জন্য)

  // ---------- প্যানেল বানানো ----------
  const panel = document.createElement('div');
  panel.className = 'q';
  panel.style =
    'position:fixed;z-index:999;left:3vw;top:10vh;width:94vw;height:58vh;' +
    'background:black;border:2px solid lime;border-radius:10px;' +
    'display:flex;flex-direction:column;touch-action:none;font-family:arial';
  panel.innerHTML =
    '<style>.q button{padding:7px 8px;font-size:13px}</style>' +
    '<div style="display:flex;gap:3px;padding:4px;align-items:center">' +
      '<b id="qs" style="flex:1;color:lime"></b>' +
      '<button id="qf">↻ Data</button>' +
      '<button id="qd">Hide</button><button id="qx">X</button></div>' +
    '<div style="display:flex;gap:3px;padding:0 4px 4px">' +
      '<button id="q0">Body</button><button id="q1">%</button>' +
      '<button id="q2">Wick</button><button id="q3">ATR</button>' +
      '<button id="qm">-</button><button id="qn">+</button>' +
      '<button id="qz">Size</button><button id="qe">Test</button></div>' +
    '<div id="qi" style="color:#ccc;font-size:11px;padding:0 6px 3px"></div>' +
    '<div id="qr" style="display:none;flex:1;overflow-y:auto;touch-action:pan-y;' +
      'color:#eee;font-size:13px;line-height:1.5;padding:6px 10px"></div>';

  const canvas = document.createElement('canvas');
  canvas.style = 'flex:1;width:100%';
  panel.append(canvas);

  // Hide করলে এই গোল P বোতামটা থাকে
  const ball = document.createElement('div');
  ball.textContent = 'P';
  ball.style =
    'position:fixed;z-index:999;left:8px;top:80px;padding:15px;border-radius:50%;' +
    'background:black;color:lime;border:2px solid lime;display:none;' +
    'font-size:20px;touch-action:none';
  document.body.append(panel, ball);

  const $ = id => document.getElementById(id);
  const status = $('qs'), info = $('qi'), results = $('qr');
  const modeButtons = [$('q0'), $('q1'), $('q2'), $('q3')];

  window.QP = () => { clearInterval(timer); panel.remove(); ball.remove(); window.QP = 0; };
  $('qx').onclick = () => window.QP();
  $('qd').onclick = () => {
    ball.style.left = panel.style.left;
    ball.style.top = panel.style.top;
    panel.style.display = 'none';
    ball.style.display = 'block';
  };
  $('qm').onclick = () => { count = Math.max(10, count - 6); draw(); };
  $('qn').onclick = () => { count = Math.min(40, count + 6); draw(); };
  $('qz').onclick = () => {
    size = (size + 1) % SIZES.length;
    panel.style.width = SIZES[size][0] + 'vw';
    panel.style.height = SIZES[size][1] + 'vh';
    draw();
  };
  modeButtons.forEach((b, i) => b.onclick = () => { mode = i; setTest(false); draw(); });

  // Test <-> Back: চার্ট লুকিয়ে ফলাফল, বা ফলাফল লুকিয়ে চার্ট
  function setTest(on) {
    testOn = on;
    $('qe').textContent = on ? 'Back' : 'Test';
    results.style.display = on ? 'block' : 'none';
    canvas.style.display = on ? 'none' : '';
    info.style.display = on ? 'none' : '';
    if (on) testKey = '';                 // ঢোকার সময় নতুন করে হিসাব
  }
  $('qe').onclick = () => { setTest(!testOn); draw(); };
  // ↻ Data: এখনই আবার পুরো পেজ খুঁজে দেখো (পেছনে স্ক্রল করার পর কাজের)
  $('qf').onclick = () => { collect(true); testKey = ''; draw(); };

  // ---------- আঙুল দিয়ে টানা (drag) ----------
  function draggable(el) {
    let sx, sy, ox, oy, moved;
    el.onpointerdown = e => {
      if (e.target.tagName == 'BUTTON') return;   // বোতামে ট্যাপ মানে টানা নয়
      if (results.contains(e.target)) return;     // ফলাফল স্ক্রল করা মানে টানা নয়
      sx = e.clientX; sy = e.clientY;
      ox = el.offsetLeft; oy = el.offsetTop; moved = 0;
    };
    el.onpointermove = e => {
      if (sx == null) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      moved = Math.max(moved, Math.abs(dx), Math.abs(dy));
      // স্ক্রিনের বাইরে পুরো হারিয়ে যেতে দিও না
      el.style.left = Math.min(innerWidth - 60, Math.max(0, ox + dx)) + 'px';
      el.style.top = Math.min(innerHeight - 50, Math.max(0, oy + dy)) + 'px';
    };
    el.onpointerup = () => {
      if (el == ball && moved < 8) {          // P-তে ট্যাপ (টানা নয়) = প্যানেল ফেরত
        panel.style.display = 'flex';
        ball.style.display = 'none';
        draw();
      }
      sx = null;
    };
  }
  draggable(panel);
  draggable(ball);

  // ---------- পেজের ভেতর থেকে আসল ডাটা খোঁজা ----------
  // তোমার MIZAN স্ক্রিপ্টের পদ্ধতিই: #graph-এর React props/fiber-এর ভেতরে
  // time/value ওয়ালা অ্যারে খোঁজা। তবে এখন শুধু সবচেয়ে বড়টা নয়,
  // পাওয়া সবগুলোই দেখা হয় — পেছনে স্ক্রল করলে Quotex পুরনো ডাটা
  // আলাদা অ্যারেতে আনতে পারে, আবার সাম্প্রতিক ডাটা মেমোরি থেকে
  // ফেলেও দিতে পারে। তাই যা-ই পাই, আগের জমানো ডাটার সঙ্গে
  // মিলিয়ে রাখি; একবার দেখা ক্যান্ডেল কখনো হারায় না।
  function findArrays() {
    const graph = document.getElementById('graph') || document.body;
    const found = [], seen = new WeakSet();
    function scan(o, depth) {
      if (!o || typeof o != 'object' || depth > 9 || seen.has(o)) return;
      seen.add(o);
      if (Array.isArray(o)) {
        if (o[10] && o.some(x => x && x.time && x.value)) found.push(o);
        o.slice(0, 5).forEach(x => scan(x, depth + 1));
        return;
      }
      Object.keys(o).slice(0, 100).forEach(k => {
        try { scan(o[k], depth + 1); } catch (e) {}
      });
    }
    [graph, ...graph.querySelectorAll('*')].slice(0, 300).forEach(el =>
      Object.keys(el).forEach(k => {
        if (k.startsWith('__r')) { try { scan(el[k], 0); } catch (e) {} }
      }));
    return found.sort((a, b) => b.length - a.length).slice(0, 12);
  }

  const secOf = t => t > 1e12 ? t / 1000 : t;   // ms হলে সেকেন্ডে
  function medianPrice(arr) {
    const step = Math.max(1, Math.floor(arr.length / 50)), vals = [];
    for (let i = 0; i < arr.length; i += step) {
      const p = +arr[i].value;
      if (isFinite(p) && p > 0) vals.push(p);
    }
    vals.sort((a, b) => a - b);
    return vals.length ? vals[vals.length >> 1] : 0;
  }

  // সব অ্যারে অন্ধভাবে মেলানো যাবে না: ইন্ডিকেটর (MA ইত্যাদি) বা অন্য
  // পেয়ারের অ্যারেও time/value আকারের হতে পারে। তাই দুটো পাহারা:
  //  (১) দামের মাঝামাঝি মান মূল অ্যারের ৮%-এর মধ্যে থাকতে হবে,
  //  (২) দামগুলো আসল টিকের ঘরে পড়তে হবে (0.64575-এর মতো) —
  //      MA-র হিসাব করা লম্বা দশমিক (0.64581234) এতে আটকে যায়।
  function priceArrays(found) {
    if (!found.length) return [];
    const main = medianPrice(found[0]);
    if (!main) return [];
    const tick = tickOf(main);
    return found.filter(arr => {
      const med = medianPrice(arr);
      if (!med || Math.abs(med - main) / main > .08) return false;
      let n = 0, ok = 0;
      const step = Math.max(1, Math.floor(arr.length / 60));
      for (let i = 0; i < arr.length; i += step) {
        const p = +arr[i].value, t = secOf(+arr[i].time);
        if (!isFinite(p) || p <= 0) continue;
        if (t < 1577836800 || t > Date.now() / 1000 + 86400) continue;
        n++;
        if (Math.abs(p / tick - Math.round(p / tick)) < .05) ok++;
      }
      return n >= 5 && ok / n >= .9;
    });
  }

  // একটা অ্যারের পয়েন্ট থেকে ১ মিনিটের ক্যান্ডেল
  // [সময়, O, H, L, C, কয়টা টিক, প্রথম টিকের সময়, শেষ টিকের সময়]
  // প্রথম/শেষ টিকের সময় রাখা হয় যাতে পরে অন্য অ্যারের সঙ্গে
  // মেলানোর সময় আসল Open/Close কোনটা তা বোঝা যায়।
  function candlesFrom(arr) {
    const byMinute = new Map();
    [...arr].sort((a, b) => a.time - b.time).forEach(x => {
      const t = secOf(+x.time), p = +x.value;
      if (!isFinite(t) || !isFinite(p) || p <= 0) return;
      if (t < 1577836800 || t > Date.now() / 1000 + 86400) return;
      const m = Math.floor(t / 60) * 60;
      let c = byMinute.get(m);
      if (!c) byMinute.set(m, c = [m, p, p, p, p, 0, t, t]);
      c[2] = Math.max(c[2], p);
      c[3] = Math.min(c[3], p);
      c[4] = p; c[5]++; c[7] = t;
    });
    return [...byMinute.values()];
  }

  // ---------- পেয়ার চেনা ----------
  // ডাটা পেয়ার অনুযায়ী আলাদা রাখা জরুরি, নইলে AUD/USD আর EUR/USD
  // মিশে হিসাব নষ্ট হবে। পেজে দেখা যাচ্ছে এমন ছোট লেখা থেকে
  // AUD/USD জাতীয় নাম খুঁজি; পাশে পেআউটের % থাকলে সেটাই বাছা
  // পেয়ার হওয়ার সম্ভাবনা বেশি। অনেক পেয়ার একসঙ্গে দেখা গেলে
  // (ড্রপডাউন খোলা) আগের পেয়ারই ধরে রাখি।
  function detectPair() {
    try {
      const cands = new Map();
      document.body.querySelectorAll('div,span,button,a').forEach(el => {
        if (el.children && el.children.length) return;
        const text = (el.textContent || '').trim();
        if (!text || text.length > 30) return;
        const m = text.match(/\b[A-Z]{3}\/[A-Z]{3}\b/) ||
                  text.match(/^(Gold|Silver|Bitcoin|Ethereum|Brent|WTI)\b/);
        if (!m) return;
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) return;            // লুকানো জিনিস নয়
        const name = m[0] + (/OTC/i.test(text) ? ' (OTC)' : '');
        let score = 1;
        const near = el.parentElement && el.parentElement.parentElement;
        if (near && /\d+%/.test(near.textContent || '')) score += 3;  // পেআউটের পাশে
        if (r.top > innerHeight * .4) score += 2;     // বাছা পেয়ার সাধারণত নিচে
        cands.set(name, Math.max(cands.get(name) || 0, score));
      });
      if (!cands.size || cands.size > 6) return '';   // ড্রপডাউন খোলা হলে অপেক্ষা
      return [...cands.entries()].sort((a, b) => b[1] - a[1])[0][0];
    } catch (e) { return ''; }
  }

  // ---------- জমানো ডাটা (localStorage, পেয়ার অনুযায়ী) ----------
  const storeKey = () => 'MIZAN1:' + pair;
  function loadStore() {
    store = new Map();
    try {
      (JSON.parse(localStorage.getItem(storeKey()) || '[]') || [])
        .forEach(c => { if (c && c[0]) store.set(c[0], c); });
    } catch (e) {}
  }
  function saveStore() {
    if (!pair || !dirty) return;
    dirty = false; lastSave = Date.now();
    try {
      localStorage.setItem(storeKey(),
        JSON.stringify([...store.values()].sort((a, b) => a[0] - b[0])));
      saveNote = '';
    } catch (e) {
      // জায়গা ভরে গেলে ক্র্যাশ নয়: ডাটা এই সেশনের মেমোরিতে থাকবে
      saveNote = '⚠️ ফোনের জমানো জায়গা ভরে গেছে, ডাটা শুধু এখনকার সেশনেই থাকবে।';
    }
  }
  function setPair(name) {
    if (name == pair) return;
    saveStore();
    const carried = pair.startsWith('অজানা') ? store : null;
    pair = name; points = null;
    loadStore();
    if (carried && !store.size) { store = carried; dirty = true; }
    testKey = '';
  }

  // একটা ক্যান্ডেল জমানো ডাটায় মেলানো। High/Low সবসময় বড়টা/ছোটটা,
  // Open আসে সবচেয়ে আগের টিক থেকে, Close সবচেয়ে শেষ টিক থেকে —
  // তাই আংশিক অ্যারে এলেও ক্যান্ডেল খারাপ হয় না, আর লাইভ ক্যান্ডেল
  // নতুন টিক এলেই আপডেট হতে থাকে।
  function mergeCandle(c) {
    const old = store.get(c[0]);
    if (!old) { store.set(c[0], c.slice()); dirty = true; return; }
    const before = old.join(',');
    old[2] = Math.max(old[2], c[2]);
    old[3] = Math.min(old[3], c[3]);
    if (c[6] < old[6] || (c[6] == old[6] && c[5] > old[5])) old[1] = c[1];
    const live = c[0] >= Math.floor(Date.now() / 60000) * 60;
    if (c[7] > old[7] || (c[7] == old[7] && (live || c[5] >= old[5]))) old[4] = c[4];
    old[5] = Math.max(old[5], c[5]);
    old[6] = Math.min(old[6], c[6]);
    old[7] = Math.max(old[7], c[7]);
    if (old.join(',') != before) dirty = true;
  }
  function trimStore() {
    if (store.size <= MAX_CANDLES) return;
    [...store.keys()].sort((a, b) => a - b)
      .slice(0, store.size - MAX_CANDLES).forEach(t => store.delete(t));
    dirty = true;
  }

  // ডাটা সংগ্রহ: মাঝে মাঝে পুরো পেজ খোঁজা (Test খোলা থাকলে ৪ সেকেন্ডে,
  // নইলে ১২ সেকেন্ডে — পেছনে স্ক্রল করলে নতুন পুরনো ক্যান্ডেল তাড়াতাড়ি
  // ধরা পড়ে, কিন্তু ফোনও আটকায় না), আর প্রতি সেকেন্ডে লাইভ অ্যারেটা।
  // প্যানেল Hide করা থাকলেও সংগ্রহ চলতে থাকে, যাতে প্যানেল লুকিয়ে
  // চার্ট পেছনে টানলেও ডাটা জমে।
  function collect(force) {
    const now = Date.now();
    if (force || !points || now > nextScan) {
      const found = priceArrays(findArrays());
      const name = detectPair() ||
        (pair || (found.length
          ? 'অজানা ~' + medianPrice(found[0]).toPrecision(2) : ''));
      if (name) setPair(name);
      if (found.length && pair) {
        found.forEach(arr => candlesFrom(arr).forEach(mergeCandle));
        // লাইভ আপডেটের জন্য যে অ্যারেতে সবচেয়ে নতুন টিক আছে সেটা রাখি
        points = found.slice().sort((a, b) =>
          Math.max(...b.slice(-5).map(x => secOf(+x.time))) -
          Math.max(...a.slice(-5).map(x => secOf(+x.time))))[0];
        trimStore();
      }
      nextScan = now + (testOn ? 4000 : 12000);
      saveStore();
    } else if (points && pair) {
      candlesFrom(points).forEach(mergeCandle);
      if (now - lastSave > 10000) saveStore();
    }
  }

  function getCandles() {
    collect(false);
    const all = [...store.values()].sort((a, b) => a[0] - b[0]);
    return all.length ? all : null;
  }

  // ---------- হিসাব ----------
  const bodyOf = c => Math.abs(c[4] - c[1]);
  const rangeOf = c => c[2] - c[3];
  const upperWick = c => c[2] - Math.max(c[1], c[4]);
  const lowerWick = c => Math.min(c[1], c[4]) - c[3];
  // ATR = আগের ১৪টা শেষ হওয়া ক্যান্ডেলের গড় রেঞ্জ (নিজেকে ধরা হয় না,
  // তাই লাইভ ক্যান্ডেলের ক্ষেত্রেও আগের ১৪টাই)। ১৪টার কম থাকলে যতটা আছে।
  function atrOf(all, i) {
    const prev = all.slice(Math.max(0, i - 14), i);
    if (!prev.length) return rangeOf(all[i]) || 1e-9;
    return prev.reduce((s, c) => s + rangeOf(c), 0) / prev.length || 1e-9;
  }
  // সবচেয়ে ছোট টিক = ১০ পয়েন্ট (AUD/USD-তে 0.00001 = 10, তাই 0.00083 = 830)
  const tickOf = price => price < 10 ? 1e-5 : price < 1000 ? 1e-3 : 0.01;

  // ---------- অতীতের পরীক্ষা (backtest) ----------
  // গুরুত্বপূর্ণ: এটা ভবিষ্যদ্বাণী নয়। প্রতিটা নিয়ম অতীতে কতবার
  // মিলেছিল আর তার পরের ক্যান্ডেল কতবার নিয়মের দিকে গিয়েছিল,
  // শুধু সেই সত্যি হিসাবটা দেখায়। পরের ক্যান্ডেল doji (Open=Close)
  // হলে "ঠিক" ধরা হয় না। সময়ের ফাঁক থাকলে (পরেরটা ঠিক +৬০ সেকেন্ড
  // না হলে) সেই জোড়া বাদ। চলতি (তৈরি হতে থাকা) ক্যান্ডেল হিসাবে নেই।
  const colorOf = c => c[4] > c[1] ? 1 : c[4] < c[1] ? -1 : 0;  // 1 সবুজ, -1 লাল, 0 doji
  const adjacent = (all, i, j) => all[j] && all[i][0] - all[j][0] == (i - j) * 60;

  // প্রতিটা নিয়ম: মিললে পরের ক্যান্ডেলের দিক (1 সবুজ / -1 লাল), না মিললে 0
  const RULES = [
    { name: 'শক্ত ক্যান্ডেলের পর উল্টো',
      desc: 'বডি ৮০%+ আর ATR-এর ১.২ গুণ+ হলে রিভার্সাল। উল্টো না গেলে বাকিটাই একই দিকে (doji বাদে)',
      fn: (all, i) => {
        const c = all[i];
        return i >= 5 && colorOf(c) && rangeOf(c) &&
          bodyOf(c) / rangeOf(c) >= .8 && bodyOf(c) >= 1.2 * atrOf(all, i)
          ? -colorOf(c) : 0;
      } },
    { name: 'বড় নিচের উইকের পর সবুজ',
      desc: 'নিচের উইক রেঞ্জের ৫০%+ আর রেঞ্জ ATR-এর ০.৮ গুণ+',
      fn: (all, i) => {
        const c = all[i];
        return i >= 5 && rangeOf(c) && lowerWick(c) >= .5 * rangeOf(c) &&
          rangeOf(c) >= .8 * atrOf(all, i) ? 1 : 0;
      } },
    { name: 'বড় উপরের উইকের পর লাল',
      desc: 'উপরের উইক রেঞ্জের ৫০%+ আর রেঞ্জ ATR-এর ০.৮ গুণ+',
      fn: (all, i) => {
        const c = all[i];
        return i >= 5 && rangeOf(c) && upperWick(c) >= .5 * rangeOf(c) &&
          rangeOf(c) >= .8 * atrOf(all, i) ? -1 : 0;
      } },
    { name: 'টানা ৩টা একই রঙের পর উল্টো',
      desc: 'পরপর ৩টা সবুজ বা ৩টা লাল হলে রিভার্সাল',
      fn: (all, i) => i >= 2 && adjacent(all, i, i - 2) && colorOf(all[i]) &&
        colorOf(all[i - 1]) == colorOf(all[i]) && colorOf(all[i - 2]) == colorOf(all[i])
        ? -colorOf(all[i]) : 0 },
    { name: 'Doji-র পর আগের রঙ',
      desc: 'বডি ১৫% বা কম হলে doji-র আগের ক্যান্ডেলের রঙেই আবার যাবে',
      fn: (all, i) => {
        const c = all[i];
        return i >= 1 && adjacent(all, i, i - 1) && rangeOf(c) &&
          bodyOf(c) / rangeOf(c) <= .15 ? colorOf(all[i - 1]) : 0;
      } },
    { name: 'এনগালফিং-এর পর একই দিকে',
      desc: 'আগেরটার উল্টো রঙ আর বডি আগের বডির ১.৫ গুণের বেশি হলে চলতে থাকবে',
      fn: (all, i) => i >= 1 && adjacent(all, i, i - 1) && colorOf(all[i]) &&
        colorOf(all[i - 1]) == -colorOf(all[i]) && bodyOf(all[i - 1]) &&
        bodyOf(all[i]) > 1.5 * bodyOf(all[i - 1]) ? colorOf(all[i]) : 0 },
  ];

  const hhmm = t => {
    const d = new Date(t * 1000);
    return d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2);
  };

  function renderTest(all) {
    const nowMinute = Math.floor(Date.now() / 60000) * 60;
    const done = all.filter(c => c[0] < nowMinute);   // চলতিটা বাদ
    if (done.length < 10) {
      results.innerHTML = '<b>অতীতের পরীক্ষা</b><br>' + pair +
        ' — মোট জমানো ' + all.length + ' ক্যান্ডেল।<br>' +
        'এখনো যথেষ্ট ডাটা নেই। চার্টটা পেছনে টেনে পুরনো ক্যান্ডেল লোড করো, ' +
        'তারপর ↻ Data চাপো।';
      return;
    }
    const green = done.filter(c => colorOf(c) > 0).length;
    const red = done.filter(c => colorOf(c) < 0).length;

    // প্রতিটা নিয়ম পুরো অতীতে চালানো
    const stats = RULES.map(rule => {
      let n = 0, ok = 0;
      for (let i = 0; i < done.length - 1; i++) {
        if (done[i + 1][0] - done[i][0] != 60) continue;   // সময়ের ফাঁক বাদ
        const dir = rule.fn(done, i);
        if (!dir) continue;
        n++;
        if (colorOf(done[i + 1]) == dir) ok++;               // doji হলে ঠিক নয়
      }
      return { rule, n, ok };
    });

    const day = t => { const d = new Date(t * 1000);
      return d.getDate() + '/' + (d.getMonth() + 1) + ' ' + hhmm(t); };
    let html = '<b style="color:lime">অতীতের পরীক্ষা — ভবিষ্যদ্বাণী নয়</b><br>' +
      '<b>' + pair + ' — মোট ' + all.length + ' ক্যান্ডেল</b> ' +
      '<button id="qclear">জমানো ডাটা মুছো</button><br>' +
      '<span style="font-size:11px;color:#9c9">চার্ট পেছনে টেনে পুরনো ক্যান্ডেল ' +
      'লোড করলে এই সংখ্যাটা বাড়বে। প্রতিবার টেনে কয়েক সেকেন্ড অপেক্ষা করো, ' +
      'বা ↻ Data চাপো। প্যানেল Hide করে টানলেও ডাটা জমবে।</span><br>' +
      (saveNote ? saveNote + '<br>' : '') +
      'মোট ' + done.length + 'টা শেষ হওয়া ক্যান্ডেল, ' +
      day(done[0][0]) + ' – ' + day(done[done.length - 1][0]) + '<br>' +
      'এমনিতেই সবুজ ' + Math.round(green / done.length * 100) + '%, লাল ' +
      Math.round(red / done.length * 100) + '% (তুলনার জন্য)<hr>';

    stats.forEach((s, i) => {
      const small = s.n < 30;
      html += '<div style="margin:8px 0;' + (small ? 'color:#999' : '') + '">' +
        '<b>' + (i + 1) + '. ' + s.rule.name + '</b><br>' +
        '<span style="font-size:11px;color:#888">' + s.rule.desc + '</span><br>' +
        (s.n
          ? s.n + ' বারের মধ্যে ' + s.ok + ' বার ঠিক — <b>' +
            Math.round(s.ok / s.n * 100) + '%</b>' +
            (small ? ' ⚠️ নমুনা ছোট' : '')
          : 'কখনো মেলেনি (০ বার)') +
        '</div>';
    });

    // এখন: শেষ শেষ-হওয়া ক্যান্ডেলে কোন নিয়ম মিলেছে
    const lastI = done.length - 1;
    const now = stats
      .map(s => ({ s, dir: s.rule.fn(done, lastI) }))
      .filter(x => x.dir);
    html += '<hr><b style="color:lime">এখন</b> (শেষ শেষ-হওয়া ক্যান্ডেল ' +
      hhmm(done[lastI][0]) + ')<br>';
    html += now.length
      ? now.map(x => '• ' + x.s.rule.name + ' — এই নিয়মের দিক ' +
          (x.dir > 0 ? 'সবুজ' : 'লাল') + '। আগে ' + x.s.n + ' বারের মধ্যে ' +
          x.s.ok + ' বার নিয়মের দিকেই গিয়েছিল' +
          (x.s.n ? ' (' + Math.round(x.s.ok / x.s.n * 100) + '%)' : '') +
          (x.s.n < 30 ? ' ⚠️ নমুনা ছোট' : '')).join('<br>')
      : 'কোনো নিয়মই মেলেনি।';

    html += '<hr><span style="font-size:11px;color:#999">' +
      'পেআউট 80% হলে লাভে থাকতে প্রায় 56%-এর বেশি, 93% হলে প্রায় 52%-এর বেশি জিততে হয়। ' +
      'পুরনো ক্যান্ডেলের ডাটা Quotex যেভাবে রেখেছে সেভাবেই নেওয়া — উইক একটু কম দেখাতেও পারে। ' +
      '৩০-এর কম নমুনায় শতাংশ বিশ্বাস করা যাবে না। ' +
      'পরের ক্যান্ডেল doji হলে ঠিক ধরা হয়নি, সময়ের ফাঁক থাকলে সেই জোড়া বাদ। ' +
      'অতীতে যা হয়েছে, ভবিষ্যতে তাই হবে এমন নিশ্চয়তা নেই।</span>';
    const scroll = results.scrollTop;
    results.innerHTML = html;
    results.scrollTop = scroll;          // সংখ্যা বাড়লেও স্ক্রল লাফ দেবে না
    const clear = $('qclear');
    if (clear) clear.onclick = () => {
      // এই পেয়ারের জমানো ইতিহাস মোছা; পেজে এখন যা আছে তা আবার আসবে
      store.clear(); dirty = false;
      try { localStorage.removeItem(storeKey()); } catch (e) {}
      points = null; testKey = ''; draw();
    };
  }

  // ---------- আঁকা ----------
  function draw() {
    try {
      const sec = 59 - Math.floor(Date.now() / 1000) % 60;
      const clock = ' 0:' + (sec < 10 ? '0' : '') + sec;
      const all = getCandles();          // Hide থাকলেও ডাটা জমতে থাকুক
      if (panel.style.display == 'none') return;

      if (!all || all.length < 3) { status.textContent = 'No data' + clock; return; }
      if (testOn) {
        status.textContent = 'Test মোট ' + all.length + ' ক্যান্ডেল' + clock;
        // ক্যান্ডেল বাড়লে বা নতুন ক্যান্ডেল শেষ হলে আবার হিসাব
        const key = pair + ':' + all.length + ':' + Math.floor(Date.now() / 60000);
        if (key != testKey) { testKey = key; renderTest(all); }
        return;
      }
      const view = all.slice(-count);
      const offset = all.length - view.length;
      const tick = tickOf(view[0][1]);
      const decimals = tick == 1e-5 ? 5 : tick == 1e-3 ? 3 : 2;
      const pts = v => Math.round(v / tick) * 10;
      const last = view[view.length - 1];

      status.textContent =
        MODES[mode] + ' ' + view.length + clock + '  ' + last[4].toFixed(decimals);
      modeButtons.forEach((b, i) => {
        b.style.background = i == mode ? 'lime' : '';
        b.style.color = i == mode ? 'black' : '';
      });

      // শেষ ক্যান্ডেলের পুরো তথ্য এক লাইনে
      const li = all.length - 1;
      info.textContent =
        pair + ' মোট ' + all.length + ' | O ' + last[1].toFixed(decimals) + ' H ' + last[2].toFixed(decimals) +
        ' L ' + last[3].toFixed(decimals) + ' C ' + last[4].toFixed(decimals) +
        ' | Body ' + pts(bodyOf(last)) +
        ' ' + Math.round(rangeOf(last) ? bodyOf(last) / rangeOf(last) * 100 : 0) + '%' +
        ' Wick ' + pts(upperWick(last)) + '/' + pts(lowerWick(last)) +
        ' ATR ' + (bodyOf(last) / atrOf(all, li)).toFixed(1) + 'x';

      const w = canvas.clientWidth, h = canvas.clientHeight;
      const dpr = Math.min(2, devicePixelRatio || 1);
      canvas.width = w * dpr; canvas.height = h * dpr;
      const x = canvas.getContext('2d');
      x.setTransform(dpr, 0, 0, dpr, 0, 0);

      const hi = Math.max(...view.map(c => c[2]));
      const lo = Math.min(...view.map(c => c[3]));
      const top = 32, bottom = h - 48;         // লেবেল আর সময়ের জন্য জায়গা
      const Y = p => top + (hi - p) / ((hi - lo) || 1e-9) * (bottom - top);
      const step = w / view.length;

      x.fillStyle = '#333';                    // চলতি দামের লাইন
      x.fillRect(0, Y(last[4]), w, 1);
      x.font = 'bold 10px arial';
      x.textAlign = 'center';

      view.forEach((c, i) => {
        const green = c[4] >= c[1];
        const cx = step * (i + .5);
        const above = Y(c[2]) - 4 - i % 2 * 9;   // পাশাপাশি লেবেল যেন না লাগে
        const below = Y(c[3]) + 13 + i % 2 * 9;

        x.fillStyle = green ? 'lime' : 'red';
        x.fillRect(cx - .5, Y(c[2]), 1, Math.max(1, Y(c[3]) - Y(c[2])));        // উইক
        x.fillRect(cx - step * .31, Y(Math.max(c[1], c[4])),                    // বডি
                   Math.max(3, step * .62),
                   Math.max(2, Math.abs(Y(c[1]) - Y(c[4]))));

        if (mode == 2) {                       // Wick: উপরে উপরেরটা, নিচে নিচেরটা
          x.fillStyle = '#ff0';
          x.fillText(pts(upperWick(c)), cx, above);
          x.fillText(pts(lowerWick(c)), cx, below);
        } else {
          const text =
            mode == 0 ? pts(bodyOf(c)) :
            mode == 1 ? Math.round(rangeOf(c) ? bodyOf(c) / rangeOf(c) * 100 : 0) + '%' :
                        (bodyOf(c) / atrOf(all, offset + i)).toFixed(1) + 'x';
          x.fillStyle = green ? 'lime' : '#f66';
          x.fillText(text, cx, green ? above : below);
        }

        if (i % Math.ceil(view.length / 6) == 0) {   // নিচে সময়
          const d = new Date(c[0] * 1000);
          x.fillStyle = '#888';
          x.fillText(d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2), cx, h - 4);
        }
      });
    } catch (e) {
      status.textContent = 'Err ' + e.message;
    }
  }

  draw();
  timer = setInterval(draw, 1000);            // প্রতি সেকেন্ডে লাইভ আপডেট
})();
