/*
  MIZAN.js — ৫ দিনের ভোট (শুধু ভোটিং সিস্টেম)
  ----------------------------------------------
  ক্যান্ডেল পাওয়ার, চার্ট, Test নিয়ম — সব বাদ। প্যানেল খুললেই সরাসরি ভোট।
  টিক বোতামে প্রত্যেক ক্যান্ডেলে আমরা কয়টা আলাদা পয়েন্ট/টিক পেয়েছি
  তাও দেখা যায়। সতর্কতা: লাইভ দেখা ক্যান্ডেলে এটা আসল টিকের কাছাকাছি,
  কিন্তু পেছনে টেনে আনা পুরনো ক্যান্ডেলে Quotex সাধারণত শুধু কয়েকটা
  sampled/OHLC পয়েন্ট রাখে — তখন ৪-৮ দেখালেও আসল টিক তত কম ছিল না।

  পরের মিনিটটায় গত ৫ দিনে ঠিক এই সময়ে কী ক্যান্ডেল হয়েছিল,
  ভোটে সবুজ/লাল কোনটা বেশি — আর একই স্ক্রিনে এই পদ্ধতিটাই
  অতীতের সব মিনিটে চালিয়ে সত্যি কতবার ঠিক হয়েছিল (ব্যাকটেস্ট)।
  সর্বোচ্চ ৫টা ক্যান্ডেলের ভোট খুবই ছোট নমুনা; ভোট মানেই সিগন্যাল
  নয়, প্রমাণটা ব্যাকটেস্টের শতাংশেই। Buy/Sell নির্দেশ নেই।

  ডাটা Quotex-এর আসল জায়গা থেকে (তোমার নিজের খুঁজে বের করা পথ):
    state.chartSettings.chartById.*.historyPoints   (Redux)
    stateNode.props.historyPoints                     (React কম্পোনেন্ট)
    stateNode.plot.initialPoints                      (চার্টের plot)
  না পেলে সাধারণ time/value খোঁজা fallback। চার্ট পেছনে টেনে
  পুরনো ক্যান্ডেল লোড করলে সেগুলো ধরে, পেয়ার অনুযায়ী ফোনে
  জমিয়ে রাখে। ৫ দিন = ৭২০০ ক্যান্ডেল। যেকোনো পেয়ারেই চলে,
  অন্য পেয়ারের পয়েন্ট আটকানোর পাহারা আছে, Reset-এ এই পেয়ার ফ্রেশ।

  মিনিট ঠিক করা হয় ডাটার শেষ টিক থেকে, শুধু ফোনের ঘড়ি থেকে নয় —
  তাই Quotex-এর সময় আর ফোনের সময়ে ফারাক থাকলেও ভোট ঠিক মিনিটে
  পড়ে। ডাটা পুরনো হয়ে গেলে প্যানেলেই সতর্ক করে লিখে দেয়।

  গবেষণা বোতামে জমানো ডাটার ওপর জটিল সূত্র (লজিস্টিক, শত শত নিয়ম,
  kNN আকার মেলানো, ভোট) চালানো হয়, কিন্তু সৎ পরীক্ষায়: প্রথম ৭০%
  দিয়ে শেখা, শেষ ৩০% দিয়ে পরীক্ষা। কেউ কড়া শর্তে পাস না করলে
  সিগন্যাল দেওয়া হয় না, সোজা লিখে দেওয়া হয়।

  এটা শুধু পড়ে আর দেখায়। ট্রেড করে না, কোথাও ডাটা পাঠায় না,
  পাসওয়ার্ড বা অ্যাকাউন্টের কিছু ছোঁয় না। আবার চালালে বন্ধ।
*/
(() => {
  if (window.QP) { window.QP(); return; }

  let points = null, pointsSig = '';
  let nextScan = 0, timer = null, testKey = '';
  let pair = '';
  let store = new Map();
  let dirty = false, lastSave = 0, saveNote = '';
  let targets = [], srcInfo = { hist: 0, init: 0 };
  let purged = 0, nextPairCheck = 0;
  let clockOffset = null, lastSeenTick = 0;   // Quotex-এর সময় - ফোনের সময়
  let btCache = { key: '', val: null };
  let view = 'vote', curTickKey = '';
  let resCache = null, resVer = 0;   // গবেষণার ফল ক্যাশে, প্রতি সেকেন্ডে হিসাব নয়
  // এই সেশনে প্রতি মিনিটে পাওয়া আলাদা পয়েন্টের চাবি (সময়|দাম)।
  // localStorage-এ শুধু সংখ্যাটা থাকে, হাজার হাজার চাবি নয়।
  let tickSets = new Map();
  const MAX_CANDLES = 12000;
  // AUD/USD আর AUD/USD (OTC) লেখা পেজে দুই রকম দেখাতে পারে;
  // নামের এই ছোট ফারাকে যেন ডাটার ঘর বদলে না যায়
  const basePair = n => (n || '').replace(' (OTC)', '');

  // ---------- প্যানেল: খুললেই ভোট ----------
  const panel = document.createElement('div');
  panel.className = 'q';
  panel.style =
    'position:fixed;z-index:999999;left:5vw;top:13vh;width:90vw;max-width:440px;height:70vh;' +
    'background:black;border:2px solid lime;border-radius:10px;overflow:hidden;' +
    'display:flex;flex-direction:column;font-family:arial';
  panel.innerHTML =
    '<style>.q button{padding:9px 10px;font-size:14px}</style>' +
    // আলাদা, বড়, স্পষ্ট টানার বার। এখানে কোনো বোতাম নেই,
    // তাই পুরো বারটাই ধরা যায়। touch-action:none মানে আঙুল
    // টানলে পেজ স্ক্রল হবে না, প্যানেলটাই নড়বে।
    '<div id="qh" style="flex:0 0 54px;height:54px;background:#063d1e;color:lime;' +
      'display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:bold;' +
      'touch-action:none;user-select:none;-webkit-user-select:none;cursor:move;' +
      'border-bottom:2px solid lime;text-align:center">✥&nbsp; এখানে ধরে ৪ দিকে টানো &nbsp;← ↑ ↓ →</div>' +
    '<div style="display:flex;gap:3px;padding:5px;align-items:center;flex-wrap:wrap">' +
      '<b id="qs" style="flex:1;color:lime;font-size:15px">ভোট</b>' +
      '<button id="qtick">টিক</button><button id="qres">গবেষণা</button><button id="qf">↻ Data</button><button id="qreset">Reset</button>' +
      '<button id="qd">Hide</button><button id="qx">X</button></div>' +
    '<div id="qr" style="flex:1;overflow-y:auto;touch-action:pan-y;-webkit-overflow-scrolling:touch;' +
      'color:#eee;font-size:15px;line-height:1.6;padding:6px 12px">ডাটা খুঁজছি…</div>';
  const ball = document.createElement('div');
  ball.textContent = 'P';
  ball.style =
    'position:fixed;z-index:999999;left:8px;top:80px;width:56px;height:56px;' +
    'line-height:52px;text-align:center;box-sizing:border-box;border-radius:50%;' +
    'background:black;color:lime;border:2px solid lime;display:none;font-weight:bold;' +
    'font-size:20px;touch-action:none;user-select:none;-webkit-user-select:none';
  document.body.append(panel, ball);
  const $ = id => document.getElementById(id);
  const status = $('qs'), results = $('qr');
  window.QP = () => { clearInterval(timer); panel.remove(); ball.remove(); window.QP = 0; };
  $('qx').onclick = () => window.QP();
  $('qd').onclick = () => {
    const r = panel.getBoundingClientRect();
    panel.style.display = 'none'; ball.style.display = 'block';
    place(ball, r.left, r.top);   // P সবসময় চোখে পড়ার মতো জায়গায়
  };
  $('qf').onclick = () => { collect(true); testKey = ''; draw(); };
  $('qreset').onclick = () => resetPair();
  function setView(v) {
    view = view == v ? 'vote' : v;
    $('qtick').textContent = view == 'ticks' ? 'ভোট' : 'টিক';
    $('qres').textContent = view == 'research' ? 'ভোট' : 'গবেষণা';
    testKey = ''; curTickKey = ''; results.scrollTop = 0; draw();
  }
  $('qtick').onclick = () => setView('ticks');
  $('qres').onclick = () => setView('research');

  // ---------- আঙুল দিয়ে ৪ দিকে টানা (drag) ----------
  // আগের ভুল: প্যানেল ৯৪vw চওড়া, বাঁ/উপরের সীমা ছিল ০ — তাই
  // বাঁয়ে মাত্র ~১১px আর উপরে সামান্যই যেত, কার্যত ৪ দিকে নড়ত না।
  // ধরার জায়গাটাও ছিল বোতামের সারির ফাঁকটুকু, বাকি পুরোটা স্ক্রল।
  // এখন: আলাদা ৫৪px টানার বার, পাশে আংশিক স্ক্রিনের বাইরেও
  // ঠেলা যায় (চার্ট দেখার জন্য), কিন্তু ধরার মতো অংশ সবসময় থাকে।
  function place(el, x, y) {
    const w = el.offsetWidth || 320, h = el.offsetHeight || 56;
    if (el == ball) {
      x = Math.min(innerWidth - 38, Math.max(38 - w, x));
      y = Math.min(innerHeight - 38, Math.max(38 - h, y));
    } else {
      // ডানে-বাঁয়ে: কমপক্ষে ৮০px স্ক্রিনে থাকবে, বাকিটা বাইরে যেতে পারে
      x = Math.min(innerWidth - 80, Math.max(80 - w, x));
      // উপরে-নিচে: টানার বারটা পুরোটা চোখে থাকবে, নইলে ফেরত আনা যাবে না
      y = Math.min(innerHeight - 56, Math.max(0, y));
    }
    el.style.left = Math.round(x) + 'px';
    el.style.top = Math.round(y) + 'px';
    return [x, y];
  }
  function makeDrag(handle, el, onTap) {
    let id = null, sx, sy, ox, oy, moved;
    handle.addEventListener('pointerdown', e => {
      if (e.target && e.target.tagName == 'BUTTON') return;
      if (id != null) return;                    // একটা আঙুলই টানবে
      id = e.pointerId != null ? e.pointerId : 1;
      sx = e.clientX; sy = e.clientY; moved = 0;
      const r = el.getBoundingClientRect();      // offsetLeft নয়: fixed-এ এটাই ঠিক
      ox = r.left; oy = r.top;
      el.style.left = ox + 'px'; el.style.top = oy + 'px';
      // আঙুল দ্রুত সরে প্যানেলের বাইরে গেলেও টানা ছুটবে না
      try { handle.setPointerCapture(id); } catch (err) {}
      if (e.preventDefault) e.preventDefault();
    });
    handle.addEventListener('pointermove', e => {
      if (id == null || (e.pointerId != null && e.pointerId != id)) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      moved = Math.max(moved, Math.abs(dx), Math.abs(dy));
      place(el, ox + dx, oy + dy);               // আঙুল যেখানে, প্যানেল সেখানে
      if (e.preventDefault) e.preventDefault();
    });
    const end = e => {
      if (id == null || (e && e.pointerId != null && e.pointerId != id)) return;
      id = null;
      if (el == panel) try {
        localStorage.setItem('mizan-vote-pos',
          JSON.stringify([parseFloat(panel.style.left), parseFloat(panel.style.top)]));
      } catch (err) {}
      if (onTap && moved < 8) onTap();           // ট্যাপ, টানা নয়
    };
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
  }
  makeDrag($('qh'), panel);                      // শুধু উপরের বার; ভেতরটা স্ক্রলই থাকবে
  makeDrag(ball, ball, () => {                   // P-তে ট্যাপ = প্যানেল ফেরত
    const r = ball.getBoundingClientRect();
    ball.style.display = 'none';
    panel.style.display = 'flex';
    // P কিনারায় থাকলেও প্যানেলটা চোখে পড়ার মতো করে খুলবে
    place(panel, Math.min(Math.max(0, r.left), Math.max(0, innerWidth - panel.offsetWidth)),
                 Math.min(Math.max(0, r.top), Math.max(0, innerHeight - 260)));
    draw();
  });
  // আগের জায়গা মনে রাখা, তবে স্ক্রিন বদলে গেলে ভেতরে টেনে আনা
  try {
    const p = JSON.parse(localStorage.getItem('mizan-vote-pos') || 'null');
    if (p && isFinite(p[0]) && isFinite(p[1]))
      place(panel, Math.min(Math.max(0, p[0]), Math.max(0, innerWidth - panel.offsetWidth)),
                   Math.min(Math.max(0, p[1]), Math.max(0, innerHeight - 260)));
  } catch (e) {}
  addEventListener('resize', () => {
    const r = panel.getBoundingClientRect();
    if (panel.style.display != 'none') place(panel, r.left, r.top);
    const b = ball.getBoundingClientRect();
    if (ball.style.display != 'none') place(ball, b.left, b.top);
  });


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
    // পয়েন্টের সংখ্যা শুধু ডাটা বদলালেই আবার গুনি (প্রতি সেকেন্ডে
    // হাজার হাজার পয়েন্ট গোনা ফোনকে ধীর করে দিচ্ছিল)
    const anyFresh = prepared.some(tg => tg.fresh);
    const uniq = { hist: new Set(), init: new Set() };
    prepared.forEach(tg => {
      const med = medianPrice(tg.pts);
      if (mainMed && (!med || Math.abs(med - mainMed) / mainMed > .08)) return;
      if (anyFresh) tg.pts.forEach(p => uniq[tg.kind].add(secOf(p.time) + '|' + p.value));
      if (tg.fresh) { tg.fresh = false; candlesFrom(tg.pts).forEach(mergeCandle); }
    });
    if (anyFresh) srcInfo = { hist: uniq.hist.size, init: uniq.init.size };
  }

  // প্যানেলের উৎসের লাইনটা (স্ক্রিনশট দেখলেই বোঝা যাবে পথ মিলেছে কি না)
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
    const keys = new Map();   // মিনিট -> এই অ্যারের আলাদা পয়েন্ট
    [...arr].sort((a, b) => num(a.time) - num(b.time)).forEach(x => {
      const t = secOf(num(x && x.time)), p = goodPrice(x && x.value);
      if (!isFinite(t) || !isFinite(p)) return;
      if (med && Math.abs(p - med) / med > .30) return;
      if (t < 1577836800 || t > Date.now() / 1000 + 86400) return;
      const m = Math.floor(t / 60) * 60;
      // একই সময়+দাম আবার এলে নতুন টিক নয়। একই সেকেন্ডে হুবহু
      // একই দামের আসল পুনরাবৃত্তি থাকলে তা আলাদা করা যায় না —
      // সেটা এই ডাটারই সীমা, সংখ্যা ফুলিয়ে দেখানোর চেয়ে এটা সৎ।
      let ks = keys.get(m);
      if (!ks) keys.set(m, ks = new Set());
      const key = t + '|' + p;
      if (ks.has(key)) return;
      ks.add(key);
      let c = byMinute.get(m);
      if (!c) byMinute.set(m, c = [m, p, p, p, p, 0, t, t]);
      c[2] = Math.max(c[2], p);
      c[3] = Math.min(c[3], p);
      c[4] = p; c[5] = ks.size; c[7] = t;
    });
    const sane = saneCandles([...byMinute.values()]);
    // historyPoints + initialPoints + সাধারণ অ্যারে — তিন জায়গায়
    // একই পয়েন্ট থাকলেও সেশনের union-এ একবারই গোনা হবে। খারাপ
    // ক্যান্ডেল sane-এ বাদ গেলে তার পয়েন্টও এখানে ঢোকে না।
    sane.forEach(c => {
      let g = tickSets.get(c[0]);
      if (!g) tickSets.set(c[0], g = new Set());
      (keys.get(c[0]) || []).forEach(k => g.add(k));
      c[5] = g.size;
    });
    if (tickSets.size > 13000)   // সংখ্যা ক্যান্ডেলেই সেভ আছে, পুরনো চাবি ছাড়া যায়
      [...tickSets.keys()].slice(0, tickSets.size - 13000).forEach(k => tickSets.delete(k));
    return sane;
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
    pair = name; points = null; targets = []; tickSets = new Map(); srcInfo = { hist: 0, init: 0 };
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
    // আগের সেশনের সংখ্যা আর এই সেশনের union — বড়টাই থাকে। দুটো
    // যোগ করলে একই টিক দুইবার গোনা হতো। পুরনো রেকর্ডে সংখ্যা না
    // থাকলে (undefined) এখনকার স্ক্যানেই ভরে যাবে, NaN হবে না।
    old[5] = Math.max(isFinite(old[5]) ? old[5] : 0, c[5] || 0);
    old[6] = Math.min(isFinite(old[6]) ? old[6] : c[6], c[6]);
    old[7] = Math.max(isFinite(old[7]) ? old[7] : c[7], c[7]);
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
    store.clear(); points = null; targets = []; tickSets = new Map();
    srcInfo = { hist: 0, init: 0 }; purged = 0;
    dirty = false; testKey = ''; nextScan = 0;
    collect(true); draw();
  }

  // ডাটা সংগ্রহ: মাঝে মাঝে পুরো পেজ খোঁজা (১৫ সেকেন্ডে একবার, — পেছনে স্ক্রল করলে নতুন পুরনো ক্যান্ডেল তাড়াতাড়ি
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
      if (p && basePair(p) != basePair(pair)) { setPair(p); force = true; }
    }
    if (force || now > nextScan) {   // ডাটা না পেলেও প্রতি সেকেন্ডে পুরো পেজ খুঁজব না, ফোন আটকে যায়
      const domPair = detectPair();
      if (domPair && basePair(domPair) != basePair(pair)) setPair(domPair);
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
      nextScan = now + 15000;   // ভারী খোঁজা ১৫ সেকেন্ডে একবারই; সস্তা পুনঃপাঠ প্রতি সেকেন্ডে
      saveStore();
    } else if (pair) {
      readTargets(0);       // সস্তা পুনঃপাঠ: historyPoints বাড়লেই ধরা পড়বে
      if (points) { const sig = rawSig(points);
        if (sig != pointsSig) { pointsSig = sig; candlesFrom(points).forEach(mergeCandle); } }
      if (now - lastSave > 10000) saveStore();
    }
  }

  function getCandles() {
    collect(false);
    const all = [...store.values()].sort((a, b) => a[0] - b[0]);
    return all.length ? all : null;
  }


  const tickOf = price => price < 10 ? 1e-5 : price < 1000 ? 1e-3 : 0.01;
  const colorOf = c => c[4] > c[1] ? 1 : c[4] < c[1] ? -1 : 0;
  const hhmm = t => { const d = new Date(t * 1000);
    return d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2); };
  const dateOf = t => { const d = new Date(t * 1000);
    return d.getDate() + '/' + (d.getMonth() + 1); };

  // ---------- কোন মিনিট চলছে: ডাটা থেকে, শুধু ফোনের ঘড়ি থেকে নয় ----------
  // আগের সংস্করণের বড় দুর্বলতা ছিল এটাই: পরের মিনিট ধরা হতো শুধু
  // ফোনের ঘড়ি দিয়ে। Quotex-এর ক্যান্ডেলের সময়ের সঙ্গে ফোনের ফারাক
  // থাকলে, বা ডাটা পেছনে পড়ে থাকলে, ভোট ভুল মিনিটে পড়ত — আর
  // প্যানেল কিছু বলতও না। এখন শেষ টিক দেখে দুই ঘড়ির ফারাক মাপা হয়,
  // ডাটা ১০ মিনিটের বেশি পুরনো হলে প্যানেলেই সতর্কতা লেখে।
  function timeState(all) {
    const phone = Date.now() / 1000;
    const last = all[all.length - 1];
    const lastTick = last[7] || last[0];
    const age = phone - lastTick;
    const stale = Math.abs(age) > 600;
    if (!stale && lastTick != lastSeenTick) {
      lastSeenTick = lastTick;
      // ১৫ সেকেন্ডের কম ফারাক মানে টিক আসার দেরি, ঘড়ির ফারাক নয়
      clockOffset = Math.abs(lastTick - phone) < 15 ? 0 : lastTick - phone;
    }
    const serverNow = stale ? phone : phone + (clockOffset || 0);
    let current = Math.floor(serverNow / 60) * 60;
    if (!stale && last[0] > current) current = last[0];
    return { current, next: current + 60, stale, last,
             lag: current - last[0],
             remain: Math.max(0, Math.min(60, Math.ceil(current + 60 - serverNow))) };
  }

  // ---------- ৫ দিনের ভোট ----------
  // একই মিনিট = ঠিক ৮৬৪০০ সেকেন্ড আগের ক্যান্ডেল (বাংলাদেশে DST নেই)।
  // অতীতের doji ভোট দেয় না, টাই হলে দিক নেই, ফল doji হলে ঠিক নয়।
  // ব্যাকটেস্ট: কমপক্ষে ২ ভোট; জোরালো = ৩+ ভোট আর ব্যবধান ২+।
  const DAY = 86400, VOTE_DAYS = 5;
  const votesFor = (map, t) => {
    const rows = [];
    for (let k = 1; k <= VOTE_DAYS; k++) rows.push(map.get(t - k * DAY) || null);
    return rows;
  };
  function tally(rows) {
    let g = 0, r = 0;
    rows.forEach(c => { if (c && colorOf(c) > 0) g++; else if (c && colorOf(c) < 0) r++; });
    return { g, r, n: g + r, dir: g > r ? 1 : r > g ? -1 : 0 };
  }
  function backtest(done, map) {
    const key = pair + ':' + done.length + ':' + (done.length ? done[done.length - 1][0] : 0);
    if (btCache.key == key) return btCache.val;   // ডাটা না বদলালে আবার হিসাব নয়
    let n = 0, ok = 0, sn = 0, sok = 0;
    done.forEach(c => {
      const t = tally(votesFor(map, c[0]));        // শুধু আগের দিন, ভবিষ্যৎ নয়
      if (t.n < 2 || !t.dir) return;
      n++;
      const right = colorOf(c) == t.dir;
      if (right) ok++;
      if (t.n >= 3 && Math.abs(t.g - t.r) >= 2) { sn++; if (right) sok++; }
    });
    btCache = { key, val: { n, ok, sn, sok } };
    return btCache.val;
  }

  function renderVote(all, ts) {
    const done = all.filter(c => c[0] < ts.current);
    const map = new Map(done.map(c => [c[0], c]));
    const colorName = c => colorOf(c) > 0 ? 'সবুজ' : colorOf(c) < 0 ? 'লাল' : 'doji';
    const colorCss = c => colorOf(c) > 0 ? 'lime' : colorOf(c) < 0 ? '#f66' : '#999';
    const rows = votesFor(map, ts.next), v = tally(rows);
    const spanDays = all.length > 1
      ? ((all[all.length - 1][0] - all[0][0]) / DAY).toFixed(1) : '0';
    const need = Math.max(0, 7200 - all.length);
    let html = '<b style="color:lime">৫ দিনের ভোট — অতীতের হিসাব, সিগন্যাল নয়</b><br>' +
      '<b>' + pair + ' — মোট ' + all.length + ' ক্যান্ডেল</b> (' + spanDays + ' দিন জুড়ে)<br>' +
      '<span style="font-size:12px;color:#9c9">' + srcLine(all.length) + '<br>' +
      (need ? '৫ দিনের জন্য 7200 লাগবে, আর প্রায় ' + need + ' পেছনে টেনে লোড করতে হবে।'
            : '৫ দিনের ডাটা হয়ে গেছে (7200+)।') +
      ' প্যানেল Hide করে চার্ট পেছনে টানলেও ডাটা জমবে।</span><br>' +
      (saveNote ? saveNote + '<br>' : '') +
      (ts.stale ? '<b style="color:#fc3">⚠️ ডাটা পুরনো: শেষ ক্যান্ডেল ' +
          dateOf(ts.last[0]) + ' ' + hhmm(ts.last[0]) +
          '। চার্টটা সামনে (লাইভে) এনে ↻ Data চাপো। নিচের ভোট ফোনের ঘড়ি ধরে।</b><br>'
        : ts.lag > 120 ? '<b style="color:#fc3">⚠️ লাইভ ডাটা ' + Math.round(ts.lag / 60) +
          ' মিনিট পেছনে আছে। ↻ Data চাপো।</b><br>' : '') +
      '<hr><b style="font-size:19px">পরের মিনিট ' + hhmm(ts.next) + '</b><br>';
    rows.forEach((c, i) => {
      const t = ts.next - (i + 1) * DAY;
      html += c
        ? '• ' + dateOf(t) + ' ' + hhmm(t) + ' — <b style="color:' + colorCss(c) +
          '">' + colorName(c) + '</b><br>'
        : '• <span style="color:#777">' + dateOf(t) + ' ' + hhmm(t) + ' — ডাটা নেই</span><br>';
    });
    html += '<div style="font-size:19px;margin:10px 0">ভোট: <b style="color:lime">সবুজ ' +
      v.g + '</b> — <b style="color:#f66">লাল ' + v.r + '</b><br>' +
      (!v.n ? 'এই মিনিটের আগের দিনের ডাটা নেই — পেছনে টেনে লোড করো।'
        : !v.dir ? 'সমান ভোট (টাই) — কোনো দিক নেই।'
        : 'বেশি ভোট: <b>' + (v.dir > 0 ? 'সবুজ' : 'লাল') + '</b>' +
          (v.n < 5 ? ' <span style="font-size:12px;color:#999">(মাত্র ' + v.n +
                     'টা ভোট, ৫ দিন পুরো হয়নি)</span>' : '')) + '</div>';
    const cv = tally(votesFor(map, ts.current));
    const forming = all.find(c => c[0] == ts.current);
    html += '<span style="font-size:13px;color:#bbb">চলতি মিনিট ' + hhmm(ts.current) +
      ': ভোট ছিল সবুজ ' + cv.g + ' — লাল ' + cv.r +
      (forming ? ', এখন পর্যন্ত ' + colorName(forming) + ' (বদলাতে পারে)'
                : ', লাইভ ক্যান্ডেল এখনো ডাটায় নেই') + '</span><hr>';
    const b = backtest(done, map);
    const line = (label, a, ok) => label + ': ' + (a
      ? a + ' বারের মধ্যে ' + ok + ' বার ঠিক — <b>' + Math.round(ok / a * 100) + '%</b>' +
        (a < 100 ? ' ⚠️ নমুনা ছোট' : '')
      : 'এখনো একবারও হয়নি (আরও দিনের ডাটা লাগবে)') + '<br>';
    html += '<b style="color:lime">এই পদ্ধতিটা অতীতে কতবার ঠিক ছিল</b><br>' +
      '<span style="font-size:12px;color:#888">প্রতিটা পুরনো মিনিটে শুধু আগের দিনগুলোর ' +
      'একই মিনিট দিয়ে ভোট, কমপক্ষে ২ ভোট, টাই বাদ</span><br>' +
      line('সব ভোটে', b.n, b.ok) +
      line('শুধু জোরালো ভোটে (৩+ ভোট, ব্যবধান ২+)', b.sn, b.sok) +
      '<hr><span style="font-size:12px;color:#999">' +
      'সর্বোচ্চ ৫টা ক্যান্ডেলের ভোট খুবই ছোট নমুনা — উপরের ব্যাকটেস্টের শতাংশটাই আসল প্রমাণ। ' +
      'পেআউট 80% হলে লাভে থাকতে প্রায় 56%-এর বেশি, 93% হলে প্রায় 52%-এর বেশি জিততে হয়। ' +
      'অতীতের doji ভোট দেয়নি, ফল doji হলে ঠিক ধরা হয়নি। ' +
      'অতীতে যা হয়েছে, পরের মিনিটে তাই হবে এমন নিশ্চয়তা নেই।</span>';
    const scroll = results.scrollTop;
    results.innerHTML = html;
    results.scrollTop = scroll;
  }

  // ---------- প্রতি ক্যান্ডেলের টিক সংখ্যা ----------
  // সংখ্যাটা হলো ওই মিনিটে আমরা সত্যিই কয়টা আলাদা পয়েন্ট পেয়েছি।
  // লাইভ ক্যান্ডেলে এটা আসল টিকের কাছাকাছি (সাধারণত ১০০+)। কিন্তু
  // পেছনে টেনে আনা পুরনো ক্যান্ডেলে Quotex পুরো টিক ইতিহাস রাখে না,
  // কয়েকটা sampled/OHLC পয়েন্ট রাখে — তাই ৪-৮ দেখাতে পারে। ওই
  // মিনিটে আসলে কত টিক এসেছিল, সেই তথ্য ডাটাতেই নেই; বানিয়ে বলা হয় না।
  const tickCount = c => c && isFinite(c[5]) && c[5] > 0 ? Math.round(c[5]) : null;
  const nameOf = c => colorOf(c) > 0 ? 'সবুজ' : colorOf(c) < 0 ? 'লাল' : 'doji';
  const cssOf = c => colorOf(c) > 0 ? 'lime' : colorOf(c) < 0 ? '#f66' : '#999';

  function currentTickHtml(forming, ts) {
    if (!forming)
      return '<b>চলতি মিনিট ' + hhmm(ts.current) + '</b> — লাইভ ক্যান্ডেল এখনো ডাটায় নেই';
    const n = tickCount(forming);
    return '<b>চলতি মিনিট ' + hhmm(ts.current) + '</b> — <b style="color:' +
      cssOf(forming) + '">' + nameOf(forming) + '</b> · <b style="font-size:20px">' +
      (n == null ? '—' : n) + ' টিক</b> <span style="font-size:12px;color:#999">(এখনো বাড়ছে)</span>';
  }
  function updateCurrentTick(all, ts) {
    const el = $('qcur');
    if (!el) return;
    const forming = all.find(c => c[0] == ts.current);
    const key = ts.current + ':' + (forming ? tickCount(forming) + ':' + colorOf(forming) : 'x');
    if (key == curTickKey) return;
    curTickKey = key;
    el.innerHTML = currentTickHtml(forming, ts);   // পুরো লিস্ট নয়, স্ক্রল লাফাবে না
  }

  async function copyTicks(all) {
    const lines = [pair + ' — প্রতি ক্যান্ডেলের টিক (পাওয়া আলাদা পয়েন্ট)',
      'লাইভ ক্যান্ডেলে আসল টিকের কাছাকাছি; পেছনে টেনে আনা পুরনো ক্যান্ডেলে Quotex কয়েকটা পয়েন্টই রাখে, তাই কম দেখাতে পারে।',
      'মোট ' + all.length + ' ক্যান্ডেল', ''];
    all.forEach(c => {
      const d = new Date(c[0] * 1000), n = tickCount(c);
      lines.push(d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate() + ' ' +
        hhmm(c[0]) + ' ' + nameOf(c) + ' ' + (n == null ? '—' : n) + ' টিক');
    });
    const text = lines.join('\n');
    const msg = $('qcopym');
    try {
      await navigator.clipboard.writeText(text);
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text; document.body.append(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e2) {}
      ta.remove();
      if (!ok) { if (msg) msg.textContent = ' ⚠️ কপি হলো না'; return; }
    }
    if (msg) msg.textContent = ' ✅ ' + all.length + ' ক্যান্ডেল কপি হয়েছে';
  }

  function renderTicks(all, ts) {
    const done = all.filter(c => c[0] < ts.current);
    const recent = done.slice(-120).reverse();   // নতুন আগে; সবটা কপিতে
    const known60 = done.slice(-60).map(tickCount).filter(n => n != null);
    const max = Math.max(1, ...recent.map(c => tickCount(c) || 0));
    const forming = all.find(c => c[0] == ts.current);
    let html = '<b style="color:lime">প্রতি ক্যান্ডেলের টিক সংখ্যা</b><br>' +
      '<b>' + pair + ' — মোট ' + all.length + ' ক্যান্ডেল</b><br>' +
      '<span style="font-size:12px;color:#fc3">⚠️ লাইভ দেখা ক্যান্ডেলে টিক বেশি আসবে ' +
      '(সাধারণত ১০০+)। পেছনে টেনে আনা পুরনো ক্যান্ডেলে Quotex পুরো টিক রাখে না, ' +
      'কয়েকটা পয়েন্ট রাখে — তাই ৪-৮ দেখালেও আসল টিক তত কম ছিল না। ' +
      'সংখ্যাটা হলো আমরা কয়টা আলাদা পয়েন্ট পেয়েছি।</span><br>' +
      '<span style="font-size:12px;color:#9c9">' + srcLine(all.length) + '</span>' +
      (saveNote ? '<br>' + saveNote : '') +
      (ts.stale ? '<br><b style="color:#fc3">⚠️ ডাটা পুরনো: শেষ ক্যান্ডেল ' +
        dateOf(ts.last[0]) + ' ' + hhmm(ts.last[0]) + '। লাইভে এনে ↻ Data চাপো।</b>' : '') +
      '<hr><div id="qcur">' + currentTickHtml(forming, ts) + '</div>' +
      (known60.length
        ? '<span style="font-size:13px;color:#bbb">শেষ ' + known60.length +
          ' ক্যান্ডেলে গড় ' + Math.round(known60.reduce((a, b) => a + b, 0) / known60.length) +
          ' · সবচেয়ে বেশি ' + Math.max(...known60) +
          ' · সবচেয়ে কম ' + Math.min(...known60) +
          ' (পুরনো sampled ডাটা থাকলে গড় কম দেখাবে)</span><br>'
        : '') +
      '<button id="qcopy">📋 সব ' + all.length + ' ক্যান্ডেলের টিক কপি করো</button>' +
      '<span id="qcopym" style="font-size:13px;color:lime"></span><hr>' +
      '<b>শেষ ' + recent.length + ' ক্যান্ডেল (নতুন আগে)</b><br>';
    if (!recent.length) html += 'শেষ হওয়া ক্যান্ডেল এখনো নেই।<br>';
    recent.forEach(c => {
      const n = tickCount(c);
      html += '<div style="margin:5px 0">' + dateOf(c[0]) + ' ' + hhmm(c[0]) +
        ' <b style="color:' + cssOf(c) + '">' + nameOf(c) + '</b> · ' +
        '<b style="font-size:17px">' + (n == null ? '—' : n) + ' টিক</b>' +
        (n == null ? ' <span style="font-size:11px;color:#888">(জানা নেই, আবার স্ক্যানে পেলে ভরবে)</span>' : '') +
        '<div style="height:6px;background:#222;margin-top:2px"><div style="height:6px;width:' +
        (n ? Math.max(2, Math.round(n / max * 100)) : 0) + '%;background:' + cssOf(c) +
        '"></div></div></div>';
    });
    html += '<hr><span style="font-size:12px;color:#999">স্ক্রিনে শেষ ১২০টা, যাতে ফোন আটকে না যায়। ' +
      'কপি বোতামে জমানো সব ক্যান্ডেলই যাবে। টিক বেশি মানেই পরের ক্যান্ডেল জানা যায় না।</span>';
    const scroll = results.scrollTop;
    results.innerHTML = html;
    results.scrollTop = scroll;
    curTickKey = '';
    const cb = $('qcopy');
    if (cb) cb.onclick = () => copyTicks(all);
  }

  // ---------- গবেষণা: জটিল সূত্র, কিন্তু সৎ পরীক্ষা ----------
  // অতীতের ডাটায় অনেক সূত্র চালালে কয়েকটা কাকতালীয়ভাবেই ভালো
  // দেখাবে — এটাই সবচেয়ে বড় ফাঁদ (overfitting)। তাই এখানে নিয়ম কড়া:
  //  - সময় অনুযায়ী প্রথম ৭০% দিয়ে শেখা, শেষ ৩০% দিয়ে পরীক্ষা।
  //    পরীক্ষার ডাটা শেখার সময় একবারও দেখা হয় না। বিচার শুধু পরীক্ষায়।
  //  - ক্যান্ডেল t-এর সব হিসাব শুধু t পর্যন্ত ডাটা দিয়ে, ফল হলো t+1-এর
  //    রঙ। ভবিষ্যৎ উঁকি দেওয়া (lookahead) কোথাও নেই।
  //  - পরের ক্যান্ডেল ঠিক পরের মিনিটে না হলে (ফাঁক) বাদ, ফল doji হলে বাদ।
  //  - টিক সংখ্যা ব্যবহার করা হয়নি: পুরনো ক্যান্ডেলে Quotex কয়েকটা
  //    sampled পয়েন্টই রাখে, ওই সংখ্যা দিয়ে শেখালে মিথ্যা শেখা হতো।
  //  - পাসের শর্ত: পরীক্ষায় কমপক্ষে ২০০ ভবিষ্যদ্বাণী, 80% পেআউটের
  //    ব্রেক-ইভেন 55.6%-এর বেশি, সবচেয়ে ভালো সরল নিয়মের (baseline)
  //    চেয়েও ভালো, আর কাকতালীয় হওয়ার সম্ভাবনা কম (z >= 1.96)।
  //    কেউ পাস না করলে সিগন্যাল দেওয়া হয় না — সোজা লিখে দেওয়া হয়।
  const RES_NAMES = ['শেষ ক্যান্ডেলের বডি/রেঞ্জ', 'ক্লোজ কোথায় (উপরে/নিচে)',
    'উপরের উইক', 'নিচের উইক', 'রেঞ্জ বড় না ছোট (ATR-এর তুলনায়)',
    '১ মিনিটের ওঠানামা', '৩ মিনিটের ওঠানামা', '৫ মিনিটের ওঠানামা',
    '১০ মিনিটের ওঠানামা', 'EMA5 - EMA13 (ট্রেন্ড)', 'RSI 14',
    'একই রঙের ধারা (streak)', '২০ মিনিটের রেঞ্জে অবস্থান',
    'অস্থিরতা বদল (৫ বনাম ১৪)', 'আগের ক্যান্ডেলের বডি',
    'তার আগের ক্যান্ডেলের বডি', '৩ ক্যান্ডেলের গড় বডি',
    'EMA13 থেকে দূরত্ব', 'দিনের সময় (sin)', 'দিনের সময় (cos)'];

  // ক্যান্ডেল i পর্যন্ত ডাটা দিয়ে সব হিসাব। শেষ ২৫টা ক্যান্ডেল একটানা
  // (ফাঁক ছাড়া) না হলে null — ফাঁক পেরিয়ে EMA/RSI বানানো হয় না।
  function resFeatures(done, i) {
    if (i < 24 || done[i][0] - done[i - 24][0] != 24 * 60) return null;
    const c = done[i], range = (c[2] - c[3]) || 1e-12;
    const rng = k => done[k][2] - done[k][3];
    const mean = (a, b, f) => { let s = 0; for (let k = a; k <= b; k++) s += f(k);
      return s / (b - a + 1); };
    const atr = mean(i - 13, i, rng) || 1e-12;
    const ema = p => { const k = 2 / (p + 1); let v = done[i - 24][4];
      for (let j = i - 23; j <= i; j++) v = done[j][4] * k + v * (1 - k);
      return v; };
    const e5 = ema(5), e13 = ema(13);
    let up = 0, dn = 0;
    for (let j = i - 13; j <= i; j++) { const d = done[j][4] - done[j - 1][4];
      if (d > 0) up += d; else dn -= d; }
    const rsi = dn ? 100 - 100 / (1 + up / dn) : up ? 100 : 50;
    let streak = 0; const col = colorOf(c);
    if (col) for (let j = i; j > i - 10 && colorOf(done[j]) == col; j--) streak++;
    streak *= col;
    let hi = -Infinity, lo = Infinity;
    for (let j = i - 19; j <= i; j++) { hi = Math.max(hi, done[j][2]);
      lo = Math.min(lo, done[j][3]); }
    const br = k => (done[k][4] - done[k][1]) / ((done[k][2] - done[k][3]) || 1e-12);
    const pos = hi > lo ? (c[4] - lo) / (hi - lo) : .5;
    const d = new Date(c[0] * 1000);
    const ang = (d.getHours() * 60 + d.getMinutes()) / 1440 * 2 * Math.PI;
    const aux = { br: br(i), uw: (c[2] - Math.max(c[1], c[4])) / range,
      lw: (Math.min(c[1], c[4]) - c[3]) / range, rsi, streak, pos,
      emaD: (e5 - e13) / atr, rangeAtr: range / atr,
      ret5: (c[4] - done[i - 5][4]) / atr, closeLoc: (c[4] - c[3]) / range };
    const x = [aux.br, aux.closeLoc - .5, aux.uw, aux.lw, aux.rangeAtr - 1,
      (c[4] - done[i - 1][4]) / atr, (c[4] - done[i - 3][4]) / atr, aux.ret5,
      (c[4] - done[i - 10][4]) / atr, aux.emaD, (rsi - 50) / 50,
      Math.max(-6, Math.min(6, streak)) / 3, pos - .5,
      mean(i - 4, i, rng) / atr - 1, br(i - 1), br(i - 2),
      mean(i - 2, i, k => Math.abs(br(k))), (c[4] - e13) / atr,
      Math.sin(ang), Math.cos(ang)];
    // শেষ ৩ ক্যান্ডেলের আকার (kNN-এর জন্য): বডি, দুই উইক, মাপ
    const shape = [];
    for (let j = i - 2; j <= i; j++) { const k = done[j],
      r = (k[2] - k[3]) || 1e-12;
      shape.push(br(j), (k[2] - Math.max(k[1], k[4])) / r,
        (Math.min(k[1], k[4]) - k[3]) / r, r / atr); }
    return { x, aux, shape, lastColor: col };
  }

  const RES_CONDS = [
    ['শক্ত সবুজ', s => s.aux.br > .6], ['শক্ত লাল', s => s.aux.br < -.6],
    ['সবুজ', s => s.lastColor > 0], ['লাল', s => s.lastColor < 0],
    ['doji-মতো', s => Math.abs(s.aux.br) < .15],
    ['বড় উপরের উইক', s => s.aux.uw > .4], ['বড় নিচের উইক', s => s.aux.lw > .4],
    ['RSI 65+', s => s.aux.rsi > 65], ['RSI 35-', s => s.aux.rsi < 35],
    ['RSI 55+', s => s.aux.rsi > 55], ['RSI 45-', s => s.aux.rsi < 45],
    ['EMA ট্রেন্ড উপরে', s => s.aux.emaD > 0], ['EMA ট্রেন্ড নিচে', s => s.aux.emaD < 0],
    ['৩+ সবুজ ধারা', s => s.aux.streak >= 3], ['৩+ লাল ধারা', s => s.aux.streak <= -3],
    ['২+ সবুজ ধারা', s => s.aux.streak >= 2], ['২+ লাল ধারা', s => s.aux.streak <= -2],
    ['২০ মিনিটের চূড়ায়', s => s.aux.pos > .8], ['২০ মিনিটের তলায়', s => s.aux.pos < .2],
    ['বড় রেঞ্জ', s => s.aux.rangeAtr > 1.4], ['ছোট রেঞ্জ', s => s.aux.rangeAtr < .7],
    ['৫ মিনিটে জোরে উঠেছে', s => s.aux.ret5 > 1],
    ['৫ মিনিটে জোরে নেমেছে', s => s.aux.ret5 < -1],
    ['ক্লোজ চূড়ার কাছে', s => s.aux.closeLoc > .8],
    ['ক্লোজ তলার কাছে', s => s.aux.closeLoc < .2]];

  function runResearch(all, ts) {
    const t0 = Date.now();
    const done = all.filter(c => c[0] < ts.current);
    const map = new Map(done.map(c => [c[0], c]));
    const pct = a => a && a.n ? (a.ok / a.n * 100).toFixed(1) + '%' : '—';
    const fmt = t => dateOf(t) + ' ' + hhmm(t);
    if (done.length < 500)
      return { small: true, html: '<b style="color:#fc3">ডাটা কম: মাত্র ' +
        done.length + ' শেষ-হওয়া ক্যান্ডেল।</b><br>গবেষণার জন্য কমপক্ষে ৫০০, ' +
        'ভালো হয় ৩০০০+ ক্যান্ডেল লাগবে। প্যানেল Hide করে চার্ট পেছনে টেনে ' +
        'পুরনো ডাটা লোড করো, তারপর আবার গবেষণা চালাও।<br>' +
        '<button id="qresagain">↻ আবার হিসাব করো</button>',
        text: pair + ' গবেষণা: ডাটা কম (' + done.length + ' ক্যান্ডেল)' };

    // নমুনা: t পর্যন্ত হিসাব, ফল t+1। ফাঁক আর doji ফল বাদ, গোনা থাকে।
    const samples = []; let gapSkip = 0, dojiSkip = 0;
    for (let i = 24; i < done.length - 1; i++) {
      if (done[i + 1][0] - done[i][0] != 60) { gapSkip++; continue; }
      const f = resFeatures(done, i);
      if (!f) { gapSkip++; continue; }
      const y = colorOf(done[i + 1]);
      if (!y) { dojiSkip++; continue; }
      samples.push(Object.assign(f, { t: done[i][0], labelT: done[i + 1][0], y }));
    }
    if (samples.length < 400)
      return { small: true, html: '<b style="color:#fc3">ব্যবহারের মতো নমুনা কম: ' +
        samples.length + '।</b><br>ডাটায় ফাঁক বেশি হলে এমন হয় (ফাঁকে বাদ ' + gapSkip +
        ')। চার্ট পেছনে টেনে একটানা আরও ডাটা লোড করো।<br>' +
        '<button id="qresagain">↻ আবার হিসাব করো</button>',
        text: pair + ' গবেষণা: নমুনা কম (' + samples.length + ')' };

    const cut = Math.floor(samples.length * .7);
    const train = samples.slice(0, cut), test = samples.slice(cut);
    const score = (list, pred) => { let n = 0, ok = 0;
      list.forEach(s => { const p = pred(s); if (!p) return;
        n++; if (p == s.y) ok++; });
      return { n, ok, acc: n ? ok / n : 0 }; };

    // সরল নিয়ম (baseline): জটিল সূত্রকে অন্তত এদের হারাতে হবে
    const baselines = [
      ['সবসময় সবুজ', score(test, () => 1)],
      ['সবসময় লাল', score(test, () => -1)],
      ['আগের রঙই চলবে', score(test, s => s.lastColor)],
      ['আগের রঙ উল্টাবে', score(test, s => -s.lastColor)]];
    const bestBase = baselines.reduce((a, b) => b[1].acc > a[1].acc ? b : a);

    // --- ১) লজিস্টিক রিগ্রেশন: ২০টা হিসাব একসঙ্গে, ওজন শুধু train থেকে
    const D = RES_NAMES.length, mu = [], sd = [];
    for (let j = 0; j < D; j++) {
      mu[j] = train.reduce((a, s) => a + s.x[j], 0) / train.length;
      sd[j] = Math.sqrt(train.reduce((a, s) => a + (s.x[j] - mu[j]) ** 2, 0) /
        train.length) || 1;
    }
    const zx = s => s.x.map((v, j) => (v - mu[j]) / sd[j]);
    const trZ = train.map(zx);
    let w = new Array(D).fill(0), bias = 0;
    for (let it = 0; it < 200; it++) {
      const g = new Array(D).fill(0); let gb = 0;
      trZ.forEach((z, k) => {
        let v = bias; for (let j = 0; j < D; j++) v += w[j] * z[j];
        const e = 1 / (1 + Math.exp(-v)) - (train[k].y > 0 ? 1 : 0);
        gb += e; for (let j = 0; j < D; j++) g[j] += e * z[j];
      });
      // L2 শাস্তি: ওজন বড় হয়ে train মুখস্থ করা আটকায়
      for (let j = 0; j < D; j++) w[j] -= .6 * (g[j] / train.length + .02 * w[j]);
      bias -= .6 * gb / train.length;
    }
    const logPred = s => { const z = zx(s); let v = bias;
      for (let j = 0; j < D; j++) v += w[j] * z[j];
      return v >= 0 ? 1 : -1; };
    const topFeat = w.map((v, j) => [Math.abs(v), RES_NAMES[j], v])
      .sort((a, b) => b[0] - a[0]).slice(0, 6);

    // --- ২) নিয়ম খোঁজা: একক + জোড়া শর্ত, দুই দিকই। বাছা শুধু train-এ,
    // নমুনা-সহ শক্তি (Wilson নিচের সীমা) দিয়ে, যাতে ৮০ বারের কাকতালীয়
    // ৬৫% বড় নমুনার আসল নিয়মকে হারাতে না পারে। ফল দেখা test-এ।
    const condMatrix = s => RES_CONDS.map(c => !!c[1](s));
    train.forEach(s => s.cm = condMatrix(s));
    const combos = [];
    for (let a = 0; a < RES_CONDS.length; a++) {
      combos.push([a]);
      for (let b = a + 1; b < RES_CONDS.length; b++) combos.push([a, b]);
    }
    let bestRule = null;
    combos.forEach(combo => {
      let n = 0, green = 0;
      train.forEach(s => { if (combo.every(k => s.cm[k])) {
        n++; if (s.y > 0) green++; } });
      if (n < 80) return;
      const dir = green * 2 >= n ? 1 : -1, ok = dir > 0 ? green : n - green;
      const p = ok / n, z = 1.96;
      const lb = (p + z * z / (2 * n) -
        z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))) / (1 + z * z / n);
      if (!bestRule || lb > bestRule.lb)
        bestRule = { combo, dir, lb, trainScore: { n, ok, acc: p } };
    });
    const rulesTried = combos.length * 2;
    const rulePred = s => bestRule &&
      bestRule.combo.every(k => RES_CONDS[k][1](s)) ? bestRule.dir : 0;
    const ruleName = bestRule
      ? bestRule.combo.map(k => RES_CONDS[k][0]).join(' + ') +
        ' → ' + (bestRule.dir > 0 ? 'সবুজ' : 'লাল')
      : 'কোনো নিয়মই train-এ ৮০ বার হয়নি';

    // --- ৩) kNN: শেষ ৩ ক্যান্ডেলের আকার মিলিয়ে train-এর সবচেয়ে কাছের
    // ৫১টা মুহূর্ত, তাদের পরের ক্যান্ডেল যা বেশি হয়েছিল তাই। test-এর
    // মুহূর্ত শুধু train-এর সঙ্গেই মেলানো হয়, নিজের সময়ের সঙ্গে নয়।
    const shapeSd = [];
    for (let j = 0; j < 12; j++) {
      const m = train.reduce((a, s) => a + s.shape[j], 0) / train.length;
      shapeSd[j] = Math.sqrt(train.reduce((a, s) =>
        a + (s.shape[j] - m) ** 2, 0) / train.length) || 1;
    }
    const trShape = train.map(s => s.shape.map((v, j) => v / shapeSd[j]));
    const knnPred = s => {
      const q = s.shape.map((v, j) => v / shapeSd[j]);
      const best = []; let worst = Infinity;
      trShape.forEach((z, k) => {
        let d = 0;
        for (let j = 0; j < 12; j++) { const e = z[j] - q[j]; d += e * e;
          if (best.length >= 51 && d > worst) break; }
        if (best.length < 51 || d < worst) {
          best.push([d, train[k].y]);
          if (best.length > 51) {
            let mi = 0; best.forEach((b, i) => { if (b[0] > best[mi][0]) mi = i; });
            best.splice(mi, 1);
          }
          worst = Math.max(...best.map(b => b[0]));
        }
      });
      return best.reduce((a, b) => a + b[1], 0) >= 0 ? 1 : -1;
    };

    // --- ৪) ৫ দিনের ভোট, একই পরীক্ষার সময়ে (শুধু আগের দিন, ভবিষ্যৎ নয়)
    const votePred = s => { const v = tally(votesFor(map, s.labelT));
      return v.n >= 2 ? v.dir : 0; };

    // এখনকার মুহূর্ত: শেষ শেষ-হওয়া ক্যান্ডেল পর্যন্ত হিসাব, লক্ষ্য তার
    // পরের মিনিট। চলতি অর্ধেক ক্যান্ডেল দিয়ে হিসাব হয় না, কারণ
    // শেখা হয়েছে পুরো ক্যান্ডেল দিয়ে।
    const lastI = done.length - 1;
    const curF = resFeatures(done, lastI);
    const cur = curF ? Object.assign(curF,
      { t: done[lastI][0], labelT: done[lastI][0] + 60, y: 0 }) : null;

    const methods = [
      { name: 'লজিস্টিক সূত্র (২০ হিসাব)', train: score(train, logPred),
        test: score(test, logPred), current: cur ? logPred(cur) : 0,
        note: 'EMA, RSI, উইক, বডি, ট্রেন্ড, অস্থিরতা, সময় — সব একসঙ্গে ওজন দিয়ে' },
      { name: 'সেরা নিয়ম (train-এ বাছা)', train: bestRule ? bestRule.trainScore : null,
        test: score(test, rulePred), current: cur ? rulePred(cur) : 0,
        note: ruleName },
      { name: 'আকার মেলানো kNN (৫১ কাছের)', train: null,
        test: score(test, knnPred), current: cur ? knnPred(cur) : 0,
        note: 'শেষ ৩ ক্যান্ডেলের আকার অতীতের সঙ্গে মিলিয়ে' },
      { name: '৫ দিনের ভোট', train: score(train, votePred),
        test: score(test, votePred), current: cur ? votePred(cur) : 0,
        note: 'আগের দিনগুলোর একই মিনিট, কমপক্ষে ২ ভোট' }];

    const passes = m => m.test.n >= 200 && m.test.acc > 1 / 1.8 &&
      m.test.acc > bestBase[1].acc &&
      (m.test.acc - .5) / Math.sqrt(.25 / m.test.n) >= 1.96;
    methods.forEach(m => m.pass = passes(m));
    const winners = methods.filter(m => m.pass);
    const tried = rulesTried + 3;
    const secs = ((Date.now() - t0) / 1000).toFixed(1);

    // ---------- রিপোর্ট ----------
    const L = [];
    L.push(pair + ' — গবেষণা (সৎ ব্যাকটেস্ট)');
    L.push('ক্যান্ডেল ' + done.length + ', নমুনা ' + samples.length +
      ' (ফাঁকে বাদ ' + gapSkip + ', doji ফল বাদ ' + dojiSkip + ')');
    L.push('শেখা (train) ' + train.length + ': ' + fmt(train[0].labelT) +
      ' — ' + fmt(train[train.length - 1].labelT));
    L.push('পরীক্ষা (test) ' + test.length + ': ' + fmt(test[0].labelT) +
      ' — ' + fmt(test[test.length - 1].labelT));
    L.push('চেষ্টা করা সূত্র/নিয়ম: ' + tried + 'টা (' + rulesTried +
      'টা নিয়ম + লজিস্টিক + kNN + ভোট)');
    L.push('ব্রেক-ইভেন: 80% পেআউটে 55.6%-এর বেশি, 93% পেআউটে 51.8%-এর বেশি');
    L.push('');
    L.push('সরল নিয়ম (পরীক্ষায়):');
    baselines.forEach(([n, a]) =>
      L.push('  ' + n + ': ' + a.ok + '/' + a.n + ' = ' + pct(a)));
    L.push('  সেরা সরল: ' + bestBase[0] + ' ' + pct(bestBase[1]));
    L.push('');
    methods.forEach(m => {
      L.push(m.name + (m.pass ? ' ✅ পাস' : ' ❌ পাস নয়'));
      L.push('  ' + m.note);
      L.push('  শেখায়: ' + (m.train && m.train.n
          ? m.train.ok + '/' + m.train.n + ' = ' + pct(m.train) : '—') +
        ' | পরীক্ষায়: ' + (m.test.n
          ? m.test.ok + '/' + m.test.n + ' = ' + pct(m.test)
          : 'একবারও হয়নি (ডাটা/দিন কম)'));
    });
    L.push('');
    L.push('লজিস্টিক সূত্রে সবচেয়ে বেশি ওজন (train থেকে, প্রমাণ নয়):');
    topFeat.forEach(f => L.push('  ' + f[1] + ' — বাড়লে ' +
      (f[2] > 0 ? 'সবুজের' : 'লালের') + ' দিকে টানে (ওজন ' + f[2].toFixed(2) + ')'));
    L.push('');
    if (!winners.length)
      L.push('রায়: কোনো সূত্রই পাস করেনি — সিগন্যাল দেওয়া যাবে না।');
    else {
      L.push('রায়: পাস করেছে ' + winners.map(m => m.name).join(', '));
      winners.forEach(m => L.push('  ' + m.name + ': পরীক্ষায় ' + pct(m.test) +
        ' (' + m.test.ok + '/' + m.test.n + '), ' +
        (cur ? fmt(cur.labelT) + ' মিনিটের জন্য ' +
          (m.current > 0 ? 'সবুজ/UP' : m.current < 0 ? 'লাল/DOWN'
            : 'এখন শর্ত মেলেনি, সিগন্যাল নেই')
          : 'এখনকার ডাটায় ফাঁক, সিগন্যাল নেই')));
    }
    L.push('হিসাবে লেগেছে ' + secs + ' সেকেন্ড। টিক সংখ্যা ব্যবহার হয়নি ' +
      '(পুরনো ক্যান্ডেলে sampled)।');

    let html = '<b style="color:lime;font-size:17px">গবেষণা — জটিল সূত্র, সৎ পরীক্ষা</b><br>' +
      '<b>' + pair + '</b> · ' + done.length + ' ক্যান্ডেল · নমুনা ' + samples.length + '<br>' +
      '<span style="font-size:13px;color:#bbb">প্রথম ৭০% দিয়ে শেখা, শেষ ৩০% দিয়ে পরীক্ষা — ' +
      'পরীক্ষার ডাটা শেখার সময় দেখেনি। অনেক সূত্র চালালে কয়েকটা কাকতালীয় ভালো দেখায়ই, ' +
      'তাই বিচার শুধু পরীক্ষার অংশে।</span><br>' +
      '<span style="font-size:12px;color:#888">শেখা ' + train.length + ' (' +
      fmt(train[0].labelT) + ' — ' + fmt(train[train.length - 1].labelT) + ')<br>' +
      'পরীক্ষা ' + test.length + ' (' + fmt(test[0].labelT) + ' — ' +
      fmt(test[test.length - 1].labelT) + ')<br>' +
      'চেষ্টা করা সূত্র/নিয়ম <b>' + tried + 'টা</b> · ফাঁকে বাদ ' + gapSkip +
      ' · doji ফল বাদ ' + dojiSkip + ' · টিক ব্যবহার হয়নি (পুরনো ডাটায় sampled)</span><hr>' +
      '<b>ব্রেক-ইভেন:</b> 80% পেআউটে <b>55.6%</b>-এর বেশি, 93% পেআউটে <b>51.8%</b>-এর বেশি<br>' +
      '<b>সরল নিয়ম (পরীক্ষায়):</b><br>' +
      baselines.map(([n, a]) => '• ' + n + ': ' + a.ok + '/' + a.n +
        ' = <b>' + pct(a) + '</b>').join('<br>') +
      '<br><span style="font-size:12px;color:#888">জটিল সূত্রকে সেরা সরল নিয়ম (' +
      bestBase[0] + ' ' + pct(bestBase[1]) + ')-কেও হারাতে হবে।</span><hr>';
    methods.forEach(m => {
      html += '<div style="margin:8px 0"><b>' + m.name + '</b> ' +
        (m.pass ? '<b style="color:lime">✅ পাস</b>'
                : '<span style="color:#f66">❌ পাস নয়</span>') + '<br>' +
        '<span style="font-size:12px;color:#888">' + m.note + '</span><br>' +
        'শেখায়: ' + (m.train && m.train.n ? pct(m.train) + ' (' + m.train.ok +
          '/' + m.train.n + ')' : '—') +
        ' → <b>পরীক্ষায়: ' + (m.test.n ? pct(m.test) + ' (' + m.test.ok + '/' +
          m.test.n + ')' : 'একবারও হয়নি') + '</b></div>';
    });
    html += '<hr><b>লজিস্টিক সূত্রে বেশি ওজন</b> ' +
      '<span style="font-size:12px;color:#888">(train থেকে — ওজন মানেই কারণ নয়)</span><br>' +
      topFeat.map(f => '• ' + f[1] + ' — বাড়লে ' +
        (f[2] > 0 ? '<span style="color:lime">সবুজের</span>'
                  : '<span style="color:#f66">লালের</span>') +
        ' দিকে (' + f[2].toFixed(2) + ')').join('<br>') + '<hr>';
    if (!winners.length)
      html += '<div style="font-size:18px;color:#fc3"><b>রায়: কোনো সূত্রই পাস করেনি — ' +
        'সিগন্যাল দেওয়া যাবে না।</b></div>' +
        '<span style="font-size:13px;color:#bbb">পাসের শর্ত ছিল: পরীক্ষায় কমপক্ষে ২০০ বার, ' +
        '55.6%-এর বেশি, সেরা সরল নিয়মের চেয়েও ভালো, আর কাকতালীয় হওয়ার সম্ভাবনা কম। ' +
        'শেখার অংশে কোনোটা ভালো দেখালেও সেটা মুখস্থ করা হতে পারে — পরীক্ষায় টেকেনি মানেই ' +
        'এই ডাটায় ভরসার মতো নিয়ম পাওয়া যায়নি। আরও দিনের ডাটা জমলে আবার চালানো যায়।</span><br>';
    else {
      html += '<div style="font-size:18px;color:lime"><b>রায়: ' +
        winners.map(m => m.name).join(', ') + ' — পাস করেছে।</b></div>';
      winners.forEach(m => {
        html += '<b>' + m.name + '</b>: পরীক্ষায় ' + pct(m.test) + ' (' +
          m.test.ok + '/' + m.test.n + ')<br>' +
          (cur && m.current
            ? '<span style="font-size:19px">' + fmt(cur.labelT) + ' মিনিট: <b style="color:' +
              (m.current > 0 ? 'lime' : '#f66') + '">' +
              (m.current > 0 ? 'সবুজ / UP' : 'লাল / DOWN') + '</b></span><br>'
            : '<span style="color:#fc3">এখন শর্ত মেলেনি / ডাটায় ফাঁক — এই মুহূর্তে সিগন্যাল নেই।</span><br>');
      });
      if (winners.length > 1 &&
          new Set(winners.map(m => m.current).filter(Boolean)).size > 1)
        html += '<b style="color:#fc3">⚠️ পাস করা সূত্রগুলো নিজেরাই একমত নয় — ' +
          'এমন সময় সিগন্যাল ধরা যাবে না।</b><br>';
      html += '<span style="font-size:13px;color:#fc3">⚠️ পাস মানেই নিশ্চিত নয়। ' +
        tried + 'টা সূত্র চেষ্টা করা হয়েছে, তার একটা কাকতালীয়ভাবেও পাস করতে পারে। ' +
        'OTC-র দাম ব্রোকারের বানানো, নিয়ম যেকোনো সময় ভেঙে যেতে পারে। ' +
        'সিগন্যালটা শেষ শেষ-হওয়া ক্যান্ডেলের পরের মিনিটের জন্য — মিনিটের শুরুতে ' +
        'না হলে, বা ডাটা পুরনো হলে, ব্যবহার কোরো না। আগে ডেমোতে অনেকবার দেখো।</span><br>';
    }
    html += '<hr><button id="qrescopy">📋 ফলাফল কপি করো</button> ' +
      '<button id="qresagain">↻ আবার হিসাব করো</button>' +
      '<span id="qresm" style="font-size:13px;color:lime"></span><br>' +
      '<span style="font-size:12px;color:#888">হিসাবে ' + secs + ' সেকেন্ড। ' +
      'নতুন ক্যান্ডেল এলেই নিজে থেকে আবার হিসাব করে না — দরকার হলে ↻ চাপো। ' +
      'কপি করে ফলাফলটা পাঠিয়ে দিলে আমি সংখ্যাগুলো পড়ে বলতে পারব।</span>';
    return { html, text: L.join('\n') };
  }

  async function copyPlain(text, msgId) {
    const msg = $(msgId);
    try { await navigator.clipboard.writeText(text); }
    catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text; document.body.append(ta); ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e2) {}
      ta.remove();
      if (!ok) { if (msg) msg.textContent = ' ⚠️ কপি হলো না'; return; }
    }
    if (msg) msg.textContent = ' ✅ কপি হয়েছে';
  }

  function renderResearch(all, ts) {
    if (resCache && resCache.pair == pair && resCache.state == 'done') {
      results.innerHTML = resCache.html;
      const cb = $('qrescopy'), ab = $('qresagain');
      if (cb) cb.onclick = () => copyPlain(resCache.text, 'qresm');
      if (ab) ab.onclick = () => { resCache = null; resVer++; testKey = ''; draw(); };
      return;
    }
    if (resCache && resCache.pair == pair && resCache.state == 'loading') return;
    const id = Date.now() + ':' + pair;
    resCache = { pair, id, state: 'loading' };
    results.innerHTML = '<b style="color:lime">গবেষণা চলছে…</b><br>' +
      'শত শত নিয়ম, লজিস্টিক সূত্র আর আকার মেলানো — ফোনে কয়েক সেকেন্ড ' +
      'লাগতে পারে, প্যানেলটা একটু আটকে থাকতে পারে। অপেক্ষা করো।';
    // আগে "চলছে" লেখাটা স্ক্রিনে আসুক, তারপর ভারী হিসাব
    setTimeout(() => {
      if (!resCache || resCache.id != id) return;
      try {
        const r = runResearch(all, ts);
        resCache = { pair, id, state: 'done', html: r.html, text: r.text };
      } catch (e) {
        resCache = { pair, id, state: 'done',
          html: '<b style="color:#f66">গবেষণায় ভুল: ' + e.message + '</b><br>' +
            'এই স্ক্রিনটার স্ক্রিনশট পাঠিও।<br><button id="qresagain">↻ আবার হিসাব করো</button>',
          text: 'গবেষণায় ভুল: ' + e.message };
      }
      resVer++; testKey = '';
      if (view == 'research') draw();
    }, 60);
  }

  function draw() {
    try {
      const all = getCandles();          // Hide থাকলেও সংগ্রহ চলবে
      if (panel.style.display == 'none') return;
      if (!all || !all.length) {
        status.textContent = 'ভোট — ডাটা নেই';
        if (testKey != 'nodata') { testKey = 'nodata';
          results.innerHTML = '<b>ডাটা পাইনি।</b><br>' + srcLine(0) +
            '<br>Quotex চার্টটা পুরো লোড হতে দিয়ে ↻ Data চাপো। ' +
            'তবু না এলে এই স্ক্রিনটার স্ক্রিনশট পাঠিও।'; }
        return;
      }
      const ts = timeState(all);
      status.textContent = (view == 'ticks' ? 'টিক ' : view == 'research' ? 'গবেষণা ' : 'ভোট ') + pair + ' ' + all.length +
        '  0:' + (ts.remain < 10 ? '0' : '') + ts.remain;
      // আবার আঁকা শুধু মিনিট/ডাটা/চলতি রঙ বদলালে। আগের সংস্করণে
      // পয়েন্টের সংখ্যা এই চাবিতে ছিল, লাইভ টিকে সেটা প্রতি সেকেন্ডে
      // বদলাত — তাই পুরো ভিউ আর ব্যাকটেস্ট প্রতি সেকেন্ডে আবার
      // বানানো হতো, ফোন আটকে/লাফিয়ে যেত।
      const forming = all.find(c => c[0] == ts.current);
      const done = all.filter(c => c[0] < ts.current);
      const lastDone = done[done.length - 1];
      // টিক ভিউতে চলতি সংখ্যাটা কাঠামোর চাবিতে নেই — ওটা আলাদা
      // লাইনে আপডেট হয়, তাই প্রতি টিকে পুরো লিস্ট আবার বানায় না
      // গবেষণা ভারী হিসাব: নতুন ক্যান্ডেল/মিনিট বদলালে নিজে থেকে
      // আবার চলে না, ফল ক্যাশেই থাকে। ↻ চাপলেই আবার হিসাব।
      const key = view == 'research'
        ? ['research', pair, resVer].join(':')
        : [view, pair, all.length, ts.current, ts.stale, ts.last[0], purged,
           view == 'ticks'
             ? (lastDone ? lastDone[0] + '/' + tickCount(lastDone) : 'x')
             : (forming ? colorOf(forming) : 'x')].join(':');
      if (key != testKey) {
        testKey = key;
        if (view == 'ticks') renderTicks(all, ts);
        else if (view == 'research') renderResearch(all, ts);
        else renderVote(all, ts);
      } else if (view == 'ticks') updateCurrentTick(all, ts);
    } catch (e) { status.textContent = 'Err ' + e.message; }
  }
  draw();
  timer = setInterval(draw, 1000);
})();
