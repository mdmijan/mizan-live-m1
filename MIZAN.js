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

  পুরনো ডাটার জন্য সবার আগে Quotex-এর আসল জায়গাগুলোই দেখে:
    state.chartSettings.chartById.*.historyPoints   (Redux)
    stateNode.props.historyPoints                     (React কম্পোনেন্ট)
    stateNode.plot.initialPoints                      (চার্টের plot)
  এগুলো না পেলে আগের সাধারণ খোঁজা (time/value অ্যারে) তো আছেই।
  Test-এর উপরে লিখে দেয় কোন উৎস থেকে কত পয়েন্ট পেয়েছে।

  চার্ট পেছনে টেনে পুরনো ক্যান্ডেল লোড করলে সেগুলোও ধরে ফেলে,
  আগেরগুলোর সঙ্গে মিলিয়ে (merge) পেয়ার অনুযায়ী ফোনের
  localStorage-এ জমিয়ে রাখে। তাই একবার পেছনে স্ক্রল করলেই
  Test-এর নমুনা বড় হয়ে যায়, দিনের পর দিন বসে থাকতে হয় না।
  পেজ বন্ধ/রিলোড করলেও জমানো ডাটা থাকে (Test-এ "মুছো" বোতাম আছে)।

  ভোট বোতাম: পরের মিনিটটায় গত ৫ দিনে ঠিক এই সময়ে কী ক্যান্ডেল
  হয়েছিল (সবুজ/লাল, বডিসহ), ভোটে কোনটা বেশি — আর একই স্ক্রিনে
  এই পদ্ধতিটাই অতীতের সব মিনিটে চালিয়ে সত্যি কতবার ঠিক হয়েছিল।
  সর্বোচ্চ ৫টা ক্যান্ডেলের ভোট খুবই ছোট নমুনা; ভোট দেখানো মানেই
  সিগন্যাল নয়, প্রমাণটা ব্যাকটেস্টের শতাংশেই।

  এটা শুধু পড়ে আর আঁকে। কোনো ট্রেড করে না, সিগন্যাল দেয় না,
  কোথাও ডাটা পাঠায় না, পাসওয়ার্ড বা অ্যাকাউন্টের কিছু ছোঁয় না।
  যেকোনো পেয়ারেই চলে (ফরেক্স, সোনা, ক্রিপ্টো, ইনডেক্স, স্টক):
  পেয়ার বদলালে ২ সেকেন্ডে ধরে সেই পেয়ারের আলাদা ডাটা নেয়,
  পয়েন্ট হিসাব হয় ডাটার আসল দশমিক থেকে। খারাপ/অন্য সিরিজের
  পয়েন্ট আটকানোর পাহারা আছে, জমা খারাপ ক্যান্ডেল লোডেই পরিষ্কার
  হয়, আর Reset বোতামে এই পেয়ারের ডাটা মুছে ফ্রেশ শুরু করা যায়।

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
  let voteOn = false;    // ৫ দিনের ভোট দেখাচ্ছি কি না
  let testKey = '';      // ফলাফল আবার হিসাব করা লাগবে কি না বুঝতে
  let pair = '';         // এখন কোন পেয়ার (যেমন AUD/USD (OTC))
  let store = new Map(); // মিনিট -> [সময়,O,H,L,C, টিক, প্রথম টিকের সময়, শেষ টিকের সময়]
  let dirty = false;     // জমানো ডাটা বদলেছে, সেভ করা লাগবে
  let lastSave = 0;
  let saveNote = '';     // localStorage ভরে গেলে সতর্কতা
  let targets = [];      // আসল জায়গার রেফারেন্স (historyPoints/initialPoints)
  let srcInfo = { hist: 0, init: 0 };   // কোন উৎস থেকে কত পয়েন্ট (Test-এ দেখাই)
  let purged = 0;        // খারাপ/অন্য সিরিজের ক্যান্ডেল কয়টা বাদ গেল
  let nextPairCheck = 0; // পেয়ার বদলেছে কি না আবার কখন দেখব
  const MAX_CANDLES = 12000;  // পেয়ারপ্রতি সর্বোচ্চ: ৮ দিনের বেশি ১m (৫ দিন = ৭২০০)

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
    '<div style="display:flex;flex-wrap:wrap;gap:3px;padding:0 4px 4px">' +
      '<button id="q0">Body</button><button id="q1">%</button>' +
      '<button id="q2">Wick</button><button id="q3">ATR</button>' +
      '<button id="qm">-</button><button id="qn">+</button>' +
      '<button id="qz">Size</button><button id="qe">Test</button>' +
      '<button id="qv">ভোট</button><button id="qreset">Reset</button></div>' +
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
  modeButtons.forEach((b, i) => b.onclick = () => { mode = i; setView(''); draw(); });

  // চার্ট / Test / ভোট — একবারে একটা ভিউ
  function setView(name) {
    testOn = name == 'test';
    voteOn = name == 'vote';
    $('qe').textContent = testOn ? 'Back' : 'Test';
    $('qv').textContent = voteOn ? 'Back' : 'ভোট';
    const on = testOn || voteOn;
    results.style.display = on ? 'block' : 'none';
    canvas.style.display = on ? 'none' : '';
    info.style.display = on ? 'none' : '';
    if (on) testKey = '';                 // ঢোকার সময় নতুন করে হিসাব
  }
  $('qe').onclick = () => { setView(testOn ? '' : 'test'); draw(); };
  $('qv').onclick = () => { setView(voteOn ? '' : 'vote'); draw(); };
  // ↻ Data: এখনই আবার পুরো পেজ খুঁজে দেখো (পেছনে স্ক্রল করার পর কাজের)
  $('qf').onclick = () => { collect(true); testKey = ''; draw(); };
  $('qreset').onclick = () => resetPair();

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

  // কড়া যাচাই: null, '', false, [] — এগুলোকে Number() 0 বানিয়ে ফেলে,
  // আর সেই 0 বা অন্য পেয়ার/সিরিজের একটা পয়েন্ট ক্যান্ডেলে ঢুকলেই
  // বিশাল বার হয়ে বাকি চার্ট চেপে যায় (ঠিক এই বাগটাই হয়েছিল)।
  // তাই দাম হতে হবে সত্যিকারের সংখ্যা (বা সংখ্যা-লেখা), 0-র বেশি।
  function num(v) {
    if (typeof v == 'number') return isFinite(v) ? v : NaN;
    if (typeof v == 'string' && v.trim() != '') {
      const n = Number(v); return isFinite(n) ? n : NaN;
    }
    return NaN;
  }
  const goodPrice = v => { const p = num(v); return p > 0 ? p : NaN; };
  const medianOf = a => {
    const b = a.filter(isFinite).sort((x, y) => x - y);
    return b.length ? b[b.length >> 1] : 0;
  };

  // ক্যান্ডেলের বিবেক-পরীক্ষা, সবই আপেক্ষিক (শতাংশ + মাঝামাঝি রেঞ্জ),
  // তাই ফরেক্স, সোনা, ক্রিপ্টো — সবার জন্যই এক নিয়ম চলে:
  //  - OHLC সব 0-র বেশি, High সবার উপরে, Low সবার নিচে হতে হবে
  //  - ১ মিনিটে রেঞ্জ দামের ১০%-এর বেশি হলে সেটা বাজার নয়, ভুল ডাটা
  //  - রেঞ্জ স্বাভাবিক (মাঝামাঝি) রেঞ্জের ৬০ গুণের বেশি আর দামের
  //    ০.৮%-এর বেশি হলে বাদ। আসল অস্থির ক্রিপ্টো ক্যান্ডেল (১-৩%,
  //    স্বাভাবিকের ২০-৪০ গুণ) এতে আটকায় না, কিন্তু AUD-এর ক্যান্ডেলে
  //    অন্য পেয়ারের দাম ঢুকলে রেঞ্জ হয় শত শত গুণ — সেটা আটকে যায়।
  function saneCandles(list, countPurged) {
    const valid = (list || []).filter(c => c && c[0] &&
      [1, 2, 3, 4].every(i => isFinite(c[i]) && c[i] > 0) &&
      c[2] >= Math.max(c[1], c[3], c[4]) && c[3] <= Math.min(c[1], c[2], c[4]));
    const medRange = medianOf(valid.map(c => c[2] - c[3]).filter(r => r > 0));
    const medClose = medianOf(valid.map(c => c[4]));
    const out = valid.filter(c => {
      const range = c[2] - c[3], price = c[4];
      if (range > .10 * price) return false;
      if (valid.length >= 8 && medRange && range > 60 * medRange &&
          range > .008 * price) return false;
      if (valid.length >= 8 && medClose &&
          Math.abs(price - medClose) / medClose > .45) return false;
      return true;
    });
    if (countPurged) purged += (list || []).length - out.length;
    return out;
  }
  function medianPrice(arr) {
    const step = Math.max(1, Math.floor(arr.length / 50)), vals = [];
    for (let i = 0; i < arr.length; i += step) {
      const p = goodPrice(arr[i] && arr[i].value);
      if (isFinite(p)) vals.push(p);
    }
    vals.sort((a, b) => a - b);
    return vals.length ? vals[vals.length >> 1] : 0;
  }


  // ---------- আসল জায়গা থেকে পুরনো ডাটা ----------
  // Quotex পুরনো ডাটা যেখানে রাখে, সবার আগে সরাসরি সেখানেই দেখি:
  //   state.chartSettings.chartById.graph.historyPoints  (Redux store)
  //   stateNode.props.historyPoints                      (React কম্পোনেন্ট)
  //   stateNode.plot.initialPoints                       (চার্টের plot)
  // সাধারণ খোঁজা গভীরতা/চাবির সীমায় এগুলো মিস করতে পারে, তাই
  // এগুলো আলাদা করে, আগে। পাওয়া রেফারেন্স মনে রাখা হয়, তাই পেছনে
  // স্ক্রল করে historyPoints বাড়লে প্রতি সেকেন্ডের সস্তা পুনঃপাঠেই
  // নতুন পুরনো ক্যান্ডেল ধরা পড়ে, পুরো পেজ আবার খুঁজতে হয় না।

  // historyPoints/initialPoints নানা আকারের হতে পারে, সবগুলোই
  // {time, value} পয়েন্টে বদলে নিই:
  //   [{time,value}], [{x,y}], [{t,p}], [{timestamp,price}],
  //   [[সময়, দাম], ...], {সময়: দাম, ...}, {সময়: {value}}, 
  //   [{time, open, high, low, close}], {points:[...]} / {data:[...]}
  // সময় সেকেন্ড বা মিলিসেকেন্ড, দুটোই চলে।
  function toPoints(raw) {
    let items = [];
    try {
      if (!raw || typeof raw != 'object') return [];
      if (!Array.isArray(raw)) {
        if (Array.isArray(raw.points)) raw = raw.points;
        else if (Array.isArray(raw.data)) raw = raw.data;
        else items = Object.entries(raw).map(([k, v]) =>
          v && typeof v == 'object' ? Object.assign({ time: num(k) }, v)
                                     : { time: num(k), value: v });
      }
      if (Array.isArray(raw)) items = raw;
    } catch (e) { return []; }
    const out = [];
    items.forEach(x => {
      if (Array.isArray(x)) {                 // [সময়, দাম]
        if (x.length >= 2) out.push({ time: num(x[0]), value: goodPrice(x[1]) });
        return;
      }
      if (!x || typeof x != 'object') return;
      const t = num(x.time ?? x.x ?? x.t ?? x.timestamp);
      if (x.open != null && x.close != null) {   // OHLC ক্যান্ডেল
        [x.open, x.high, x.low, x.close].forEach(v => {
          if (isFinite(goodPrice(v))) out.push({ time: t, value: goodPrice(v) });
        });
        return;
      }
      out.push({ time: t, value: goodPrice(x.value ?? x.y ?? x.p ?? x.price ?? x.close) });
    });
    return out.filter(x => isFinite(x.time) && isFinite(x.value) && x.value > 0 &&
      secOf(x.time) >= 1577836800 && secOf(x.time) <= Date.now() / 1000 + 86400);
  }

  // আসল জায়গাগুলোর রেফারেন্স খোঁজা। প্রতিটা রেফারেন্স একটা read()
  // ফাংশন, যাতে পরে অ্যারেটা বদলে/বেড়ে গেলেও নতুনটাই পাই
  // (store-এর ক্ষেত্রে প্রতিবার getState() করে সেই পথেই যাই)।
  function findTargets() {
    const list = [], rawSeen = new Set(), storesSeen = new Set();
    function add(kind, read) {
      let raw;
      try { raw = read(); } catch (e) {}
      if (!raw || typeof raw != 'object' || rawSeen.has(raw)) return;
      if (toPoints(raw).length < 3) return;   // ডাটা নয়, অন্য কিছু
      rawSeen.add(raw);
      list.push({ kind, read, sig: '', pts: null });
    }
    // Redux: state.chartSettings.chartById-এর সব chart id-ই দেখি
    // (শুধু graph নয়, তবে graph সবার আগে — ওটাই চলতি চার্ট)।
    // পাশাপাশি history/points/initialPoints চাবি থাকলে সেগুলোও।
    function addStore(obj) {
      if (!obj || typeof obj != 'object' || storesSeen.has(obj)) return;
      storesSeen.add(obj);
      const stateOf = () => {
        try { return typeof obj.getState == 'function' ? obj.getState() : obj; }
        catch (e) { return null; }
      };
      const byIdOf = st => st &&
        ((st.chartSettings && st.chartSettings.chartById) || st.chartById);
      const byId = byIdOf(stateOf());
      if (!byId || typeof byId != 'object') return;
      Object.keys(byId)
        .sort((a, b) => (a == 'graph' ? -1 : b == 'graph' ? 1 : 0))
        .forEach(id => {
          const chart = () => (byIdOf(stateOf()) || {})[id];
          ['historyPoints', 'history', 'points'].forEach(k =>
            add('hist', () => chart() && chart()[k]));
          add('init', () => chart() && chart().initialPoints);
        });
    }
    try {
      Object.keys(window).forEach(k => {
        if (/store|redux/i.test(k)) { try { addStore(window[k]); } catch (e) {} }
      });
    } catch (e) {}

    // React fiber গাছ ধরে হাঁটা: #graph থেকে শুরু করে উপরে root পর্যন্ত,
    // তারপর child/sibling ধরে নিচে। ফোন আটকে না যায় তাই নোডের সীমা।
    function checkFiber(f) {
      const sn = f.stateNode;
      if (sn && typeof sn == 'object' && !sn.nodeType) {
        add('hist', () => sn.props && sn.props.historyPoints);
        add('init', () => sn.plot && sn.plot.initialPoints);
        add('hist', () => sn.plot && sn.plot.historyPoints);
        add('init', () => sn.props && sn.props.initialPoints);
        add('hist', () => sn.historyPoints);
        add('init', () => sn.initialPoints);
        if (sn.props) addStore(sn.props.store);
        addStore(sn.store);
      }
      add('hist', () => f.memoizedProps && f.memoizedProps.historyPoints);
      add('init', () => f.memoizedProps && f.memoizedProps.initialPoints);
      if (f.memoizedProps) { addStore(f.memoizedProps.store); addStore(f.memoizedProps.value); }  // Provider-এর value-তেও store থাকতে পারে
    }
    try {
      const graph = document.getElementById('graph') || document.body;
      let fiber = null;
      [graph, ...graph.querySelectorAll('*')].slice(0, 60).some(el => {
        const k = Object.keys(el).find(k =>
          k.startsWith('__reactFiber$') || k.startsWith('__reactContainer$'));
        if (k) { fiber = el[k]; return true; }
        return false;
      });
      if (fiber && fiber.current) fiber = fiber.current;   // container হলে
      if (fiber) {
        let root = fiber, guard = 0;
        while (root.return && guard++ < 200) root = root.return;
        const seen = new Set(), stack = [root];
        let nodes = 0;
        while (stack.length && nodes < 4000) {
          const f = stack.pop();
          if (!f || typeof f != 'object' || seen.has(f)) continue;
          seen.add(f); nodes++;
          if (f.sibling) stack.push(f.sibling);
          if (f.child) stack.push(f.child);
          try { checkFiber(f); } catch (e) {}
        }
      }
    } catch (e) {}
    return list;
  }

  // অ্যারেটা বদলেছে কি না সস্তায় বোঝা: লম্বা + প্রথম + শেষ পয়েন্ট।
  // পেছনে স্ক্রলে সামনে ডাটা যোগ হলে লম্বা/প্রথম বদলায়, লাইভ টিকে
  // শেষটা বদলায়। না বদলালে আবার হিসাব করার দরকার নেই।
  function rawSig(raw) {
    try {
      if (Array.isArray(raw))
        return raw.length + ':' + JSON.stringify(raw[0]) + ':' +
               JSON.stringify(raw[raw.length - 1]);
      const k = Object.keys(raw);
      return k.length + ':' + k[0] + ':' + k[k.length - 1];
    } catch (e) { return 'x' + Date.now(); }
  }

  // মনে রাখা আসল জায়গাগুলো পড়ে জমানো ডাটায় মেলানো।
  // এগুলো বিশ্বস্ত উৎস, তাই সাধারণ খোঁজার দশমিক-টিকের পাহারাটা
  // এখানে নেই (পুরনো ডাটার দশমিক একটু আলাদা হলেও বাদ যাবে না)।
  // শুধু দামের ঘরের পাহারাটা থাকে, যাতে chartById-তে অন্য পেয়ারের
  // চার্ট থাকলে সেটা এই পেয়ারে না মেশে। মূল অ্যারে না থাকলে
  // প্রথম আসল উৎসটাই (graph-এর historyPoints) প্রধান ধরা হয়।
  function readTargets(mainMed) {
    const prepared = [];
    targets.forEach(tg => {
      let raw;
      try { raw = tg.read(); } catch (e) {}
      if (!raw || typeof raw != 'object') return;
      const sig = rawSig(raw);
      if (sig != tg.sig) { tg.sig = sig; tg.pts = toPoints(raw); tg.fresh = true; }
      if (tg.pts && tg.pts.length >= 3) prepared.push(tg);
    });
    if (!mainMed && store.size)   // সস্তা পুনঃপাঠে নিজের জমানো দামই মাপকাঠি
      mainMed = [...store.values()].sort((a, b) => a[0] - b[0]).slice(-1)[0][4];
    if (!mainMed && prepared.length) mainMed = medianPrice(prepared[0].pts);
    const uniq = { hist: new Set(), init: new Set() };
    prepared.forEach(tg => {
      const med = medianPrice(tg.pts);
      if (mainMed && (!med || Math.abs(med - mainMed) / mainMed > .08)) return;
      tg.pts.forEach(p => uniq[tg.kind].add(secOf(p.time) + '|' + p.value));
      if (tg.fresh) { tg.fresh = false; candlesFrom(tg.pts).forEach(mergeCandle); }
    });
    srcInfo = { hist: uniq.hist.size, init: uniq.init.size };
  }

  // Test-এর উপরের উৎসের লাইনটা (স্ক্রিনশট দেখলেই বোঝা যাবে পথ মিলেছে কি না)
  const srcLine = total => 'ডাটার উৎস: ' +
    (srcInfo.hist ? 'historyPoints: ' + srcInfo.hist + ' পয়েন্ট' : 'historyPoints পাইনি') +
    ' · ' +
    (srcInfo.init ? 'initialPoints: ' + srcInfo.init + ' পয়েন্ট' : 'initialPoints পাইনি') +
    ' · মোট ' + total + ' ক্যান্ডেল' + (purged ? ' · খারাপ ' + purged + 'টা বাদ' : '');

  // সব অ্যারে অন্ধভাবে মেলানো যাবে না: ইন্ডিকেটর (MA ইত্যাদি) বা অন্য
  // পেয়ারের অ্যারেও time/value আকারের হতে পারে। তাই দুটো পাহারা:
  //  (১) দামের মাঝামাঝি মান মূল অ্যারের ৮%-এর মধ্যে থাকতে হবে,
  //  (২) দামগুলো আসল টিকের ঘরে পড়তে হবে (0.64575-এর মতো) —
  //      MA-র হিসাব করা লম্বা দশমিক (0.64581234) এতে আটকে যায়।
  function priceArrays(found, mainMed) {
    if (!found.length) return [];
    const main = mainMed || medianPrice(found[0]);
    if (!main) return [];
    const tick = tickOf(main);
    return found.filter(arr => {
      const med = medianPrice(arr);
      if (!med || Math.abs(med - main) / main > .08) return false;
      let n = 0, ok = 0;
      const step = Math.max(1, Math.floor(arr.length / 60));
      for (let i = 0; i < arr.length; i += step) {
        const p = goodPrice(arr[i] && arr[i].value), t = secOf(num(arr[i] && arr[i].time));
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
    // প্রতি পয়েন্টের পাহারা: এই অ্যারের মাঝামাঝি দামের ৩০%-এর বেশি
    // দূরের পয়েন্ট এই পেয়ারের নয় (৫-৮ দিনে ক্রিপ্টোর আসল ওঠানামা
    // এর ভেতরেই থাকে, কিন্তু AUD-তে EUR-এর দাম ~৭০% দূরে — বাদ)।
    const med = medianPrice(arr);
    [...arr].sort((a, b) => num(a.time) - num(b.time)).forEach(x => {
      const t = secOf(num(x && x.time)), p = goodPrice(x && x.value);
      if (!isFinite(t) || !isFinite(p)) return;
      if (med && Math.abs(p - med) / med > .30) return;
      if (t < 1577836800 || t > Date.now() / 1000 + 86400) return;
      const m = Math.floor(t / 60) * 60;
      let c = byMinute.get(m);
      if (!c) byMinute.set(m, c = [m, p, p, p, p, 0, t, t]);
      c[2] = Math.max(c[2], p);
      c[3] = Math.min(c[3], p);
      c[4] = p; c[5]++; c[7] = t;
    });
    return saneCandles([...byMinute.values()]);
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
        if (!text || text.length > 34) return;
        // XXX/YYY-তে ফরেক্স, XAU/USD, BTC/USD সবই আসে; বাকিগুলো নাম ধরে
        const m = text.match(/\b[A-Z]{3,4}\/[A-Z]{3}\b/) ||
                  text.match(/^(Gold|Silver|Bitcoin|Ethereum|Litecoin|Ripple|Cardano|Solana|Dogecoin|Binance Coin|Brent( Oil)?|WTI( Crude Oil)?|S&P 500|NASDAQ( 100)?|Dow Jones|FTSE( 100)?|DAX( 40)?|Nikkei( 225)?|Apple|Tesla|Amazon|Meta|Microsoft|Netflix|NVIDIA|Nvidia|Google|Alphabet|McDonald's|Boeing|Coca-Cola|Intel|Pfizer|Visa|Walmart|Disney|PayPal|Uber|Airbnb)\b/);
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
      // আগের সংস্করণে জমা খারাপ ক্যান্ডেল থাকলে লোডের সময়ই পরিষ্কার,
      // যাতে Reset না চাপলেও চার্ট ঠিক হয়ে যায়
      const before = purged;
      saneCandles(JSON.parse(localStorage.getItem(storeKey()) || '[]') || [], true)
        .forEach(c => store.set(c[0], c));
      if (purged > before) dirty = true;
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
      saveNote = '⚠️ ফোনের জমানো জায়গা ভরে গেছে (অনেক পেয়ারের ডাটা থাকলে হতে পারে), ডাটা শুধু এখনকার সেশনেই থাকবে। দরকার হলে কোনো পেয়ারে Reset চাপো।';
    }
  }
  function setPair(name) {
    if (name == pair) return;
    saveStore();
    const carried = pair.startsWith('অজানা') ? store : null;
    pair = name; points = null; targets = []; srcInfo = { hist: 0, init: 0 };
    loadStore();
    if (carried && !store.size) { store = carried; dirty = true; }
    testKey = '';
  }

  // একটা ক্যান্ডেল জমানো ডাটায় মেলানো। High/Low সবসময় বড়টা/ছোটটা,
  // Open আসে সবচেয়ে আগের টিক থেকে, Close সবচেয়ে শেষ টিক থেকে —
  // তাই আংশিক অ্যারে এলেও ক্যান্ডেল খারাপ হয় না, আর লাইভ ক্যান্ডেল
  // নতুন টিক এলেই আপডেট হতে থাকে।
  function mergeCandle(c) {
    if (!saneCandles([c]).length) return;
    const old = store.get(c[0]);
    // দুই উৎস মিলিয়ে রেঞ্জ হাস্যকর হয়ে গেলে নতুনটা নিই না
    if (old && Math.max(old[2], c[2]) - Math.min(old[3], c[3]) > .10 * old[4]) return;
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

  // Reset: শুধু এই পেয়ারের জমানো ডাটা মুছে ফ্রেশ শুরু।
  // অন্য পেয়ারের ডাটা যেমন ছিল তেমনই থাকে। মেমোরি, ক্যাশ করা
  // historyPoints রেফারেন্স — সব ফেলে পেজ থেকে নতুন করে খোঁজা হয়।
  function resetPair() {
    if (!confirm((pair || 'এই পেয়ারের') +
        ' সব জমানো ডাটা মুছে ফ্রেশ শুরু করবে? অন্য পেয়ারের ডাটা থাকবে।')) return;
    try { localStorage.removeItem(storeKey()); } catch (e) {}
    store.clear(); points = null; targets = [];
    srcInfo = { hist: 0, init: 0 }; purged = 0;
    dirty = false; testKey = ''; nextScan = 0;
    collect(true); draw();
  }

  // ডাটা সংগ্রহ: মাঝে মাঝে পুরো পেজ খোঁজা (Test খোলা থাকলে ৪ সেকেন্ডে,
  // নইলে ১২ সেকেন্ডে — পেছনে স্ক্রল করলে নতুন পুরনো ক্যান্ডেল তাড়াতাড়ি
  // ধরা পড়ে, কিন্তু ফোনও আটকায় না), আর প্রতি সেকেন্ডে লাইভ অ্যারেটা।
  // প্যানেল Hide করা থাকলেও সংগ্রহ চলতে থাকে, যাতে প্যানেল লুকিয়ে
  // চার্ট পেছনে টানলেও ডাটা জমে।
  function collect(force) {
    const now = Date.now();
    // পেয়ার বদলালে ২ সেকেন্ডের মধ্যে ধরা: পুরনো রেফারেন্স ফেলে,
    // নতুন পেয়ারের জমানো ডাটা নিয়ে, সঙ্গে সঙ্গে নতুন করে খোঁজা।
    // তাই এক পেয়ারের ক্যান্ডেল অন্য পেয়ারে মেশে না।
    if (now > nextPairCheck) {
      nextPairCheck = now + 2000;
      const p = detectPair();
      if (p && p != pair) { setPair(p); force = true; }
    }
    if (force || (!points && !targets.length) || now > nextScan) {
      const domPair = detectPair();
      if (domPair) setPair(domPair);          // পেয়ার বদলালে পুরনো রেফারেন্স ফেলা
      const fresh = findTargets();            // সবার আগে আসল জায়গাগুলো
      if (fresh.length) targets = fresh;
      const generic = findArrays();           // তারপর সাধারণ খোঁজা (fallback + লাইভ)
      let mainMed = generic.length ? medianPrice(generic[0]) : 0;
      if (!mainMed && targets.length) {
        try { mainMed = medianPrice(toPoints(targets[0].read())); } catch (e) {}
      }
      const found = priceArrays(generic, mainMed);
      if (!pair && mainMed) {
        const keep = targets;
        setPair('অজানা ~' + mainMed.toPrecision(3));
        targets = keep;
      }
      if (pair) {
        readTargets(mainMed);
        found.forEach(arr => candlesFrom(arr).forEach(mergeCandle));
        if (found.length) {
          // লাইভ আপডেটের জন্য যে অ্যারেতে সবচেয়ে নতুন টিক আছে সেটা রাখি
          points = found.slice().sort((a, b) =>
            Math.max(...b.slice(-5).map(x => secOf(+x.time))) -
            Math.max(...a.slice(-5).map(x => secOf(+x.time))))[0];
        }
        trimStore();
      }
      nextScan = now + (testOn || voteOn ? 4000 : 12000);
      saveStore();
    } else if (pair) {
      readTargets(0);       // সস্তা পুনঃপাঠ: historyPoints বাড়লেই ধরা পড়বে
      if (points) candlesFrom(points).forEach(mergeCandle);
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
  // পয়েন্টের হিসাব দামের আকার আন্দাজে নয়, ডাটার আসল দশমিক থেকে:
  // ফরেক্স ৫ ঘর, JPY ৩, সোনা/ক্রিপ্টো ২ — সবচেয়ে ছোট ঘরটাই ১০ পয়েন্ট।
  // তাই যেকোনো পেয়ারেই সংখ্যা পরিষ্কার পূর্ণসংখ্যা আসে।
  function decimalsOf(all) {
    const counts = {}; let total = 0;
    all.slice(-300).forEach(c => [1, 2, 3, 4].forEach(i => {
      const t = String(c[i]);
      if (t.includes('e') || t.includes('E')) return;
      const d = (t.split('.')[1] || '').length;
      if (d <= 8) { counts[d] = (counts[d] || 0) + 1; total++; }
    }));
    if (!total) return 5;
    let seen = 0;
    for (let d = 8; d >= 1; d--) {
      seen += counts[d] || 0;
      if (seen / total >= .10) return d;   // দু-একটা লম্বা দশমিকে ভুল হবে না
    }
    return 0;
  }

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
        srcLine(all.length) + '<br>' +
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
      '<span style="font-size:11px;color:#9c9">' + srcLine(all.length) + '</span><br>' +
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
    if (clear) clear.onclick = () => resetPair();
  }


  // ---------- ৫ দিনের ভোট (একই মিনিট, গত ৫ দিন) ----------
  // পরের মিনিটটায় গত ৫ দিনে ঠিক এই সময়ে কী হয়েছিল, তার ভোট।
  // সৎ কথা: সর্বোচ্চ ৫টা ক্যান্ডেলের ভোট পরিসংখ্যানে খুবই ছোট —
  // ৩-২ ভোট কয়েন ছোড়ার চেয়ে বেশি কিছু প্রমাণ করে না। তাই একই
  // স্ক্রিনে এই পদ্ধতির নিজের ব্যাকটেস্টও থাকে: অতীতের প্রতিটা
  // মিনিটে, শুধু আগের দিনগুলোর ডাটা দিয়ে (ভবিষ্যৎ না দেখে) ভোট
  // দিলে কতবার ঠিক হতো। ভোটের ভাষা তথ্যের, Buy/Sell নির্দেশ নয়।
  //
  // একই মিনিট = ঠিক ৮৬৪০০ সেকেন্ড আগের ক্যান্ডেল (বাংলাদেশে DST নেই,
  // তাই এটাই ঘড়ির একই সময়)। অতীতের doji ভোট দেয় না, টাই হলে
  // ভোট নেই (ব্যাকটেস্টে বাদ), ফল doji হলে ঠিক ধরা হয় না।
  // ব্যাকটেস্টের শর্ত: কমপক্ষে ২টা ভোট (doji ছাড়া) থাকতে হবে।
  // "জোরালো ভোট" = কমপক্ষে ৩ ভোট আর ব্যবধান কমপক্ষে ২ (৩-০, ৪-১, ৫-০)।
  const DAY = 86400, VOTE_DAYS = 5;
  function votesFor(map, t) {
    // t মিনিটের জন্য আগের ৫ দিনের একই মিনিট: [ক্যান্ডেল বা null, ...]
    const rows = [];
    for (let k = 1; k <= VOTE_DAYS; k++) rows.push(map.get(t - k * DAY) || null);
    return rows;
  }
  function tally(rows) {
    let g = 0, r = 0;
    rows.forEach(c => { if (c && colorOf(c) > 0) g++; else if (c && colorOf(c) < 0) r++; });
    return { g, r, n: g + r, dir: g > r ? 1 : r > g ? -1 : 0 };
  }

  function renderVote(all) {
    const nowMinute = Math.floor(Date.now() / 60000) * 60;
    const nextT = nowMinute + 60;
    const done = all.filter(c => c[0] < nowMinute);
    const map = new Map(done.map(c => [c[0], c]));
    const tick = Math.pow(10, -decimalsOf(all));
    const pts = v => Math.round(v / tick) * 10;
    const dateOf = t => { const d = new Date(t * 1000);
      return d.getDate() + '/' + (d.getMonth() + 1); };
    const colorName = c => colorOf(c) > 0 ? 'সবুজ' : colorOf(c) < 0 ? 'লাল' : 'doji';
    const colorCss = c => colorOf(c) > 0 ? 'lime' : colorOf(c) < 0 ? '#f66' : '#999';

    const rows = votesFor(map, nextT);
    const v = tally(rows);
    const spanDays = all.length > 1
      ? ((all[all.length - 1][0] - all[0][0]) / DAY).toFixed(1) : '0';
    const need = Math.max(0, 7200 - all.length);

    let html = '<b style="color:lime">৫ দিনের ভোট — অতীতের হিসাব, সিগন্যাল নয়</b><br>' +
      '<b>' + pair + ' — মোট ' + all.length + ' ক্যান্ডেল</b> (' + spanDays + ' দিন জুড়ে)<br>' +
      '<span style="font-size:11px;color:#9c9">' +
      (need ? '৫ দিনের জন্য 7200 ক্যান্ডেল লাগবে, এখন ' + all.length +
              ', আর প্রায় ' + need + ' পেছনে টেনে লোড করতে হবে।'
            : '৫ দিনের ডাটা হয়ে গেছে (7200+)।') +
      ' প্যানেল Hide করে চার্ট পেছনে টানলেও ডাটা জমবে।</span><hr>' +
      '<b style="font-size:16px">পরের মিনিট ' + hhmm(nextT) + '</b> ' +
      '<span style="color:#999">(টাইমার উপরে)</span><br>';

    rows.forEach((c, i) => {
      const t = nextT - (i + 1) * DAY;
      html += c
        ? '• ' + dateOf(t) + ' ' + hhmm(t) + ' — <b style="color:' + colorCss(c) +
          '">' + colorName(c) + '</b> · Body ' + pts(bodyOf(c)) + '<br>'
        : '• <span style="color:#777">' + dateOf(t) + ' ' + hhmm(t) + ' — ডাটা নেই</span><br>';
    });
    html += '<div style="font-size:16px;margin:8px 0">ভোট: <b style="color:lime">সবুজ ' +
      v.g + '</b> — <b style="color:#f66">লাল ' + v.r + '</b><br>' +
      (!v.n ? 'আগের দিনের ডাটা নেই — পেছনে টেনে লোড করো।'
        : !v.dir ? 'সমান ভোট (টাই) — কোনো দিক নেই।'
        : 'বেশি ভোট: <b>' + (v.dir > 0 ? 'সবুজ' : 'লাল') + '</b>' +
          (v.n < 5 ? ' <span style="font-size:11px;color:#999">(মাত্র ' + v.n +
                     'টা ভোট, ৫ দিনের ডাটা এখনো পুরো হয়নি)</span>' : '')) +
      '</div>';

    // চলতি মিনিট: ভোট কী ছিল, এখন পর্যন্ত কী হচ্ছে
    const cv = tally(votesFor(map, nowMinute));
    const forming = all.find(c => c[0] == nowMinute);
    html += '<span style="font-size:12px;color:#bbb">চলতি মিনিট ' + hhmm(nowMinute) +
      ': ভোট ছিল সবুজ ' + cv.g + ' — লাল ' + cv.r +
      (forming ? ', এখন পর্যন্ত ' + colorName(forming) + ' (বদলাতে পারে)' : '') +
      '</span><hr>';

    // পদ্ধতির নিজের ব্যাকটেস্ট: শুধু আগের দিন, ভবিষ্যৎ না দেখে
    let n = 0, ok = 0, sn = 0, sok = 0;
    done.forEach(c => {
      const t = tally(votesFor(map, c[0]));
      if (t.n < 2 || !t.dir) return;            // ২টার কম ভোট বা টাই = ভোট নেই
      n++;
      const right = colorOf(c) == t.dir;        // ফল doji হলে ঠিক নয়
      if (right) ok++;
      if (t.n >= 3 && Math.abs(t.g - t.r) >= 2) { sn++; if (right) sok++; }
    });
    const line = (label, a, b) => label + ': ' + (a
      ? a + ' বারের মধ্যে ' + b + ' বার ঠিক — <b>' + Math.round(b / a * 100) + '%</b>' +
        (a < 100 ? ' ⚠️ নমুনা ছোট' : '')
      : 'এখনো একবারও হয়নি (আরও দিনের ডাটা লাগবে)') + '<br>';
    html += '<b style="color:lime">এই পদ্ধতিটা অতীতে কতবার ঠিক ছিল</b><br>' +
      '<span style="font-size:11px;color:#888">প্রতিটা পুরনো মিনিটে শুধু আগের ' +
      'দিনগুলোর একই মিনিট দিয়ে ভোট, কমপক্ষে ২ ভোট, টাই বাদ</span><br>' +
      line('সব ভোটে', n, ok) +
      line('শুধু জোরালো ভোটে (৩+ ভোট, ব্যবধান ২+)', sn, sok) +
      '<hr><span style="font-size:11px;color:#999">' +
      'সর্বোচ্চ ৫টা ক্যান্ডেলের ভোট খুবই ছোট নমুনা — ৩-২ বা ৪-১ ভোট দেখলেই ' +
      'সেটা নির্ভরযোগ্য হয়ে যায় না, উপরের ব্যাকটেস্টের শতাংশটাই আসল প্রমাণ। ' +
      'পেআউট 80% হলে লাভে থাকতে প্রায় 56%-এর বেশি, 93% হলে প্রায় 52%-এর বেশি ' +
      'জিততে হয়। অতীতের doji ভোট দেয়নি, ফল doji হলে ঠিক ধরা হয়নি। ' +
      'অতীতে যা হয়েছে, পরের মিনিটে তাই হবে এমন নিশ্চয়তা নেই।</span>';
    const scroll = results.scrollTop;
    results.innerHTML = html;
    results.scrollTop = scroll;
  }

  // ---------- আঁকা ----------
  function draw() {
    try {
      const sec = 59 - Math.floor(Date.now() / 1000) % 60;
      const clock = ' 0:' + (sec < 10 ? '0' : '') + sec;
      const all = getCandles();          // Hide থাকলেও ডাটা জমতে থাকুক
      if (panel.style.display == 'none') return;

      if (!all || all.length < 3) { status.textContent = 'No data' + clock; return; }
      if (testOn || voteOn) {
        status.textContent = (testOn ? 'Test' : 'ভোট') + ' মোট ' + all.length +
          ' ক্যান্ডেল' + clock;
        // ক্যান্ডেল বাড়লে বা মিনিট বদলালে আবার হিসাব (টাইমার উপরে প্রতি সেকেন্ডে)
        const key = (testOn ? 'T' : 'V') + pair + ':' + all.length + ':' +
          srcInfo.hist + ':' + srcInfo.init + ':' + Math.floor(Date.now() / 60000);
        if (key != testKey) { testKey = key; testOn ? renderTest(all) : renderVote(all); }
        return;
      }
      const view = all.slice(-count);
      const offset = all.length - view.length;
      const decimals = decimalsOf(all);
      const tick = Math.pow(10, -decimals);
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

      // একটা অদ্ভুত ক্যান্ডেল থাকলেও বাকি সব যেন চেপে না যায়:
      // মাপ ঠিক করা হয় স্বাভাবিক ক্যান্ডেলগুলো দিয়ে
      const medR = medianOf(view.map(rangeOf).filter(r => r > 0));
      const scaleSet = view.filter(c => !(medR && rangeOf(c) > 60 * medR &&
        rangeOf(c) > .008 * c[4]));
      const use = scaleSet.length ? scaleSet : view;
      const hi = Math.max(...use.map(c => c[2]));
      const lo = Math.min(...use.map(c => c[3]));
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
