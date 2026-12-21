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

  নিয়ম টেস্ট বোতাম: গবেষণায় EUR/NZD ডাটা থেকে বাছা একটা অপ্রমাণিত
  নিয়ম (EMA ট্রেন্ড নিচে + টানা ৩+ সবুজ -> পরের মিনিট লাল) ফ্রিজ করে
  শুধু ট্র্যাকার চালু হওয়ার পরের নতুন ডাটায় পরীক্ষা করা হয়। আগের
  ৬২% ছিল ৬৫০টা নিয়ম থেকে বাছা, মাত্র ৫০ বারের — কাকতালীয় হতেই
  পারে। এটা সিগন্যাল নয়, ডেমোতে সামনে-টেস্ট (forward test) মাত্র।

  টিক চাপ বোতাম: লাইভ টিক (Redux quote, তোমার qtick-এর পথ) জমিয়ে
  আগে-ঘোষণা করা ১৪টা শর্তের সৎ পরীক্ষা। চেকপয়েন্টের লক্ষ্য ওপেন
  থেকে নয়, চেকপয়েন্টের দাম থেকে মিনিটের ক্লোজ — কারণ তখন ঢুকলে
  এন্ট্রি ওই দামেই হতো। ট্যাব খোলা না থাকলে টিক জমে না।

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
  let ruleKey = '', ruleText = '', lastTs = null;  // নিয়ম টেস্ট: নতুন ক্যান্ডেলেই চেক
  let tpTimer = null, tpData = null, tpPairLoaded = '', tpStoreRef = null;
  let tpSymbol = '', tpSymHint = '', tpSymWait = 0, tpNextFind = 0;
  let tpLastSrc = 'এখনো পাইনি', tpLastT = 0, tpSaveAt = 0;
  let tpText = '', tpLiveKey = '', tpErr = '';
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
      '<button id="qtick">টিক</button><button id="qtp">টিক চাপ</button><button id="qres">গবেষণা</button><button id="qrule">নিয়ম টেস্ট</button><button id="qf">↻ Data</button><button id="qreset">Reset</button>' +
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
  window.QP = () => { clearInterval(timer); clearInterval(tpTimer); tpSave(true); panel.remove(); ball.remove(); window.QP = 0; };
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
    $('qrule').textContent = view == 'rule' ? 'ভোট' : 'নিয়ম টেস্ট';
    $('qtp').textContent = view == 'tp' ? 'ভোট' : 'টিক চাপ';
    testKey = ''; curTickKey = ''; results.scrollTop = 0; draw();
  }
  $('qtick').onclick = () => setView('ticks');
  $('qres').onclick = () => setView('research');
  $('qrule').onclick = () => setView('rule');
  $('qtp').onclick = () => setView('tp');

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
    tpSave(true); tpData = null; tpPairLoaded = ''; tpSymbol = ''; tpSymWait = 0; lastTs = null;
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

  // ---------- নিয়ম টেস্ট: ফ্রিজ করা একটা নিয়ম, শুধু নতুন ডাটায় ----------
  // ২১/১২/২০২৬-এ EUR/NZD (OTC)-র ৭,৪৫৪ ক্যান্ডেলের গবেষণায় ৬৫০টা
  // নিয়ম থেকে train-এ সেরা ছিল: EMA ট্রেন্ড নিচে + ৩+ সবুজ ধারা -> লাল।
  // শেখায় 87/133 = 65.4%, পরীক্ষায় 31/50 = 62.0%। এটা পাস করেনি:
  // পরীক্ষায় মাত্র ৫০ বার, আর ৬৫০টা থেকে বাছা বলে ভাগ্য হতেই পারে।
  // তাই নিয়মটা এখন ফ্রিজ — শর্ত এক অক্ষরও বদলানো হয়নি, গবেষণার
  // RES_CONDS থেকেই শর্ত দুটো নেওয়া হয় — আর পরীক্ষা হবে শুধু
  // ট্র্যাকার চালু হওয়ার পরের ডাটায়, যেটা নিয়ম বাছার সময় ছিলই না।
  //
  // শর্ত হুবহু গবেষণার মতো (resFeatures):
  //  - শেষ ২৫টা শেষ-হওয়া ক্যান্ডেল একটানা হতে হবে (ফাঁক থাকলে নয়)
  //  - EMA5 < EMA13। EMA ধরা হয় ২৪ মিনিট আগের ক্লোজ থেকে শুরু করে,
  //    k = 2/(p+1); emaD = (EMA5-EMA13)/ATR(১৪ মিনিটের গড় রেঞ্জ) < 0
  //  - শেষ ক্যান্ডেল সবুজ এবং টানা কমপক্ষে ৩টা সবুজ (streak >= 3)
  //  -> ঠিক পরের মিনিটটা লাল হবে বলে নিয়মটা।
  //
  // শুরুর সময়: এই পেয়ারে ট্র্যাকার প্রথম চলার মুহূর্তে যে মিনিট চলছিল,
  // সেটাই। ওই মিনিটের আগের কোনো ক্যান্ডেল কখনো গোনা হয় না, শুরুর
  // সময় নিজে থেকে বদলায়ও না। প্যানেল বন্ধ থাকার পর চার্ট থেকে শুরুর
  // পরের ক্যান্ডেল পরে লোড হলেও সেগুলো গোনা হয় — কারণ ওগুলো নিয়ম
  // বাছার সময় ছিল না, সামনের ডাটাই। প্রতি মিনিট একবারই লেখা হয়।
  const RULE_CONDS = ['EMA ট্রেন্ড নিচে', '৩+ সবুজ ধারা']
    .map(n => RES_CONDS.find(c => c[0] == n)[1]);
  const ruleStoreKey = () => 'MIZAN1-RULE:' + pair;
  function loadRule() {
    try {
      const r = JSON.parse(localStorage.getItem(ruleStoreKey()) || 'null');
      if (r && isFinite(r.start) && Array.isArray(r.log)) return r;
    } catch (e) {}
    return null;
  }
  function saveRule(r) {
    try { localStorage.setItem(ruleStoreKey(), JSON.stringify(r)); } catch (e) {}
  }
  // ফল: 1 = সঠিক (লাল), -1 = ভুল (সবুজ), 0 = doji, 9 = ডাটা নেই (ফাঁক),
  // null = এখনো শেষ হয়নি
  function updateRule(all, ts) {
    lastTs = ts;
    const done = all.filter(c => c[0] < ts.current);
    const last = done[done.length - 1];
    const key = [pair, done.length, last ? last[0] + '/' + last[4] : 'x', ts.current].join(':');
    let r = loadRule();
    if (!r) {                       // এই পেয়ারে প্রথম চলা: এখন থেকে শুরু
      r = { v: 1, start: ts.current, log: [] };
      saveRule(r);
    }
    if (key == ruleKey) return r;   // নতুন ক্যান্ডেল/ডাটা না বদলালে আবার নয়
    ruleKey = key;
    const byT = new Map(done.map(c => [c[0], c]));
    const seen = new Map(r.log.map(e => [e[0], e]));
    let changed = false;
    for (let i = 24; i < done.length; i++) {
      const t = done[i][0];
      if (t < r.start || seen.has(t)) continue;   // শুরুর আগে কখনো নয়, ডুপ্লিকেট নয়
      const f = resFeatures(done, i);
      if (!f || !RULE_CONDS.every(fn => fn(f))) continue;
      const e = [t, null];
      r.log.push(e); seen.set(t, e); changed = true;
    }
    r.log.sort((a, b) => a[0] - b[0]);
    r.log.forEach(e => {
      const target = byT.get(e[0] + 60);
      const out = target ? (colorOf(target) < 0 ? 1 : colorOf(target) > 0 ? -1 : 0)
        : (last && last[0] > e[0] + 60 ? 9 : null);
      if (e[1] !== out) { e[1] = out; changed = true; }
    });
    if (changed) saveRule(r);
    return r;
  }

  function renderRule(all, ts) {
    const r = updateRule(all, ts);
    const done = all.filter(c => c[0] < ts.current);
    const fmt = t => dateOf(t) + ' ' + hhmm(t);
    const ok = r.log.filter(e => e[1] == 1).length;
    const bad = r.log.filter(e => e[1] == -1).length;
    const doji = r.log.filter(e => e[1] == 0).length;
    const miss = r.log.filter(e => e[1] == 9).length;
    const pend = r.log.filter(e => e[1] == null).length;
    const n = ok + bad;                       // রায়ের নমুনা: doji/ফাঁক বাদ
    const acc = n ? ok / n * 100 : null;
    const left = Math.max(0, 200 - n);

    // এখনকার অবস্থা: শেষ শেষ-হওয়া ক্যান্ডেল ধরে
    const i = done.length - 1, last = done[i];
    const f = i >= 24 ? resFeatures(done, i) : null;
    let nowLine, nowText;
    if (!last || !f) {
      nowText = 'এখন হিসাব করা যাচ্ছে না (ডাটা কম বা শেষ ২৫ ক্যান্ডেলে ফাঁক)।';
      nowLine = '<span style="color:#fc3">' + nowText + '</span>';
    } else {
      const st = f.aux.streak;
      const streakTxt = st > 0 ? 'টানা ' + st + ' সবুজ'
        : st < 0 ? 'টানা ' + (-st) + ' লাল' : 'শেষটা doji';
      const trendTxt = f.aux.emaD < 0 ? 'নিচে' : f.aux.emaD > 0 ? 'উপরে' : 'সমান';
      const hit = RULE_CONDS.every(fn => fn(f));
      nowText = 'শেষ শেষ-হওয়া ক্যান্ডেল ' + fmt(last[0]) + ': ' + streakTxt +
        ', EMA ট্রেন্ড ' + trendTxt + ' (EMA5-EMA13 = ' + f.aux.emaD.toFixed(3) +
        ' ATR)। শর্ত ' + (hit ? 'মিলেছে' : 'মেলেনি') + '।' +
        (hit ? ' নিয়মটা বলছে ' + hhmm(last[0] + 60) + ' মিনিটটা লাল — অপ্রমাণিত, শুধু ডেমো টেস্ট।' : '') +
        (hit && last[0] < r.start ? ' তবে এটা টেস্ট শুরুর আগের ক্যান্ডেল, গোনা হবে না।' : '');
      nowLine = (hit ? '<b style="color:#fc3;font-size:17px">শর্ত মিলেছে</b><br>'
                     : '<b>শর্ত মেলেনি</b><br>') + nowText;
    }

    const outName = o => o == 1 ? 'সঠিক ✅' : o == -1 ? 'ভুল ❌'
      : o == 0 ? 'doji' : o == 9 ? 'ডাটা নেই (ফাঁক)' : 'চলছে…';
    const verdict = n < 200
      ? 'রায় এখনো নয়: ফল জানা ' + n + '/২০০, আরও ' + left + 'টা লাগবে। অল্প বারে বেশি % দেখালেও ওটা ভাগ্য হতে পারে।'
      : acc > 55.6
        ? '২০০+ বারে 80% পেআউটের ব্রেক-ইভেনের (55.6%) উপরে আছে — তবু এটা প্রমাণ শেষ নয়, OTC-র দাম ব্রোকারের বানানো, বদলে যেতে পারে। ফলাফলটা কপি করে পাঠিও, একসঙ্গে দেখব।'
        : '২০০+ বারে 80% পেআউটের ব্রেক-ইভেন (55.6%) পেরোয়নি — নিয়মটায় লাভের মতো কিছু নেই বলেই ধরা হবে।';
    const rows = r.log.slice(-20).reverse();

    const L = [pair + ' — নিয়ম টেস্ট (সামনে-টেস্ট, অপ্রমাণিত)',
      'নিয়ম: EMA5 < EMA13 (ট্রেন্ড নিচে) + টানা ৩+ সবুজ -> পরের মিনিট লাল',
      'উৎস: EUR/NZD গবেষণায় ৬৫০ নিয়ম থেকে বাছা, শেখায় 87/133=65.4%, পরীক্ষায় 31/50=62.0% — পাস করেনি',
      'টেস্ট শুরু: ' + fmt(r.start) + ' (এর আগের কিছু গোনা হয়নি)',
      'শর্ত মিলেছে মোট ' + r.log.length + ' বার; ফল জানা ' + n + ' (সঠিক ' + ok +
        ', ভুল ' + bad + '), doji ' + doji + ', ডাটা নেই ' + miss + ', চলছে ' + pend,
      'সঠিক: ' + (acc == null ? '—' : ok + '/' + n + ' = ' + acc.toFixed(1) + '%') +
        ' | ব্রেক-ইভেন 80% পেআউটে 55.6%, 93% পেআউটে 51.8%',
      verdict, nowText, 'শেষ ' + rows.length + ' বার:'];
    rows.forEach(e => L.push('  ' + fmt(e[0]) + ' শর্ত -> ' + hhmm(e[0] + 60) +
      ' লাল? ' + outName(e[1])));
    ruleText = L.join('\n');

    let h = '<b style="color:lime;font-size:17px">নিয়ম টেস্ট — ফ্রিজ করা নিয়ম, শুধু নতুন ডাটায়</b><br>' +
      '<b>নিয়ম:</b> EMA ট্রেন্ড নিচে (EMA5 &lt; EMA13) + টানা ৩+ সবুজ ক্যান্ডেল ' +
      '→ পরের মিনিট <b style="color:#f66">লাল</b> বলে নিয়মটা।<br>' +
      '<span style="font-size:12px;color:#999">শেষ ২৫ ক্যান্ডেল একটানা হতে হবে। ' +
      'শর্ত গবেষণার কোডের হুবহু এক, কিছু বদলানো হয়নি।</span><br>' +
      '<span style="color:#fc3">⚠️ এটা সিগন্যাল নয়। EUR/NZD গবেষণায় ৬৫০টা নিয়ম থেকে ' +
      'বাছা, পরীক্ষায় 31/50 = 62% — মাত্র ৫০ বার, ভাগ্য হতেই পারে, পাস করেনি। ' +
      'আসল টাকা দিয়ে এটা খেলো না, শুধু ডেমোতে দেখো।</span><br>' +
      (basePair(pair) != 'EUR/NZD'
        ? '<span style="font-size:12px;color:#999">নিয়মটা EUR/NZD ডাটা থেকে বাছা; ' +
          'এই পেয়ারে আলাদা টেস্ট চলছে, হিসাবও আলাদা।</span><br>' : '') +
      '<hr>' + nowLine + '<hr>' +
      'টেস্ট শুরু: <b>' + fmt(r.start) + '</b> <span style="font-size:12px;color:#999">' +
      '(এর আগের কোনো ক্যান্ডেল গোনা হয়নি; প্যানেল বন্ধ থাকলেও শুরুর পরের ডাটা ' +
      'পরে লোড হলে গোনা হবে)</span><br>' +
      '<div style="font-size:19px;margin:8px 0">শর্ত মিলেছে <b>' + r.log.length +
      '</b> বার<br>সঠিক <b>' + (acc == null ? '—' : ok + '/' + n + ' = ' + acc.toFixed(1) + '%') +
      '</b></div>' +
      'ভুল ' + bad + ' · doji ' + doji + ' · ডাটা নেই ' + miss + ' · চলছে ' + pend + '<br>' +
      'ব্রেক-ইভেন: 80% পেআউটে <b>55.6%</b>-এর বেশি, 93% পেআউটে <b>51.8%</b>-এর বেশি লাগবে।<br>' +
      '<div style="background:#222;height:14px;border-radius:7px;margin:8px 0;overflow:hidden">' +
      '<div style="background:lime;height:14px;width:' + Math.min(100, n / 2) + '%"></div></div>' +
      '<b>' + verdict + '</b><hr><b>শেষ ' + rows.length + ' বার</b> ' +
      '<span style="font-size:12px;color:#999">(নতুন আগে)</span><br>' +
      (rows.length ? rows.map(e => fmt(e[0]) + ' শর্ত → ' + hhmm(e[0] + 60) +
        ' লাল? <b>' + outName(e[1]) + '</b>').join('<br>')
        : '<span style="color:#999">এখনো একবারও শর্ত মেলেনি। গবেষণায় এই শর্ত ' +
          'দিনে প্রায় ৩০-৩৫ বার এসেছিল, তাই ফল জানা ২০০ বার হতে প্রায় ' +
          'সপ্তাহখানেকের ডাটা লাগতে পারে। প্যানেল রোজ একবার খুলে চার্টের ' +
          'ডাটা লোড হলেই হিসাব এগোবে।</span>') +
      '<hr><button id="qrulecopy">📋 ফলাফল কপি করো</button> ' +
      '<span id="qrulem" style="font-size:13px;color:lime"></span><br><br>' +
      '<button id="qrulereset">নিয়ম টেস্ট রিসেট (শুধু এই টেস্ট)</button><br>' +
      '<span style="font-size:12px;color:#999">উপরের Reset ক্যান্ডেলের ডাটা মোছে, ' +
      'এই বোতাম শুধু এই পেয়ারের নিয়ম টেস্টটা আজ থেকে আবার শুরু করে। ' +
      'রিসেট করলে জমানো সামনের প্রমাণ হারিয়ে যাবে — দরকার না হলে চেপো না।</span>';
    const scroll = results.scrollTop;
    results.innerHTML = h;
    results.scrollTop = scroll;
    const cb = $('qrulecopy'), rb = $('qrulereset');
    if (cb) cb.onclick = () => copyPlain(ruleText, 'qrulem');
    if (rb) rb.onclick = () => {
      if (!confirm(pair + ' নিয়ম টেস্ট রিসেট করবে? জমানো ' + r.log.length +
        ' বারের হিসাব মুছে আজ থেকে আবার শুরু হবে।')) return;
      saveRule({ v: 1, start: (lastTs || ts).current, log: [] });
      ruleKey = ''; testKey = ''; draw();
    };
  }


  // ---------- টিক চাপ: লাইভ সংগ্রহ + সৎ সামনে-পরীক্ষা ----------
  // পুরনো ডাটায় টিকের ইতিহাস নেই (Quotex sampled পয়েন্ট রাখে), তাই
  // এই পরীক্ষার ডাটা জমবে শুধু এখন থেকে, প্যানেল খোলা থাকা অবস্থায়।
  // নিয়মগুলো ডাটা জমার আগেই এখানে ঘোষণা করা, মাত্র ১৪টা শর্ত
  // (প্রতিটা চাপের দিকে + উল্টো দিকে = ২৮টা দিক) — হাজার হাজার
  // নিয়ম ঘেঁটে ভাগ্যবানটা বাছা হয়নি।
  //
  // সবচেয়ে জরুরি সৎ কথা: "৪৫ সেকেন্ডে সবুজ থাকলে সবুজেই বন্ধ হয়"
  // এটা লাভের প্রমাণ নয়। ৪৫ সেকেন্ডে ঢুকলে এন্ট্রি ওপেনে নয়, তখনকার
  // দামে। তাই চেকপয়েন্টের পরীক্ষা হলো: চেকপয়েন্টের দাম থেকে মিনিট
  // শেষ পর্যন্ত দাম উপরে গেল না নিচে। সঙ্গে পুরো মিনিটের চাপ থেকে
  // পরের ক্যান্ডেলের রঙ। চেকপয়েন্টের হিসাবে শুধু ওই সেকেন্ডের আগের
  // টিক — ভবিষ্যতের টিক একটাও নয় (no lookahead)।
  //
  // ডাটা পথ: তোমার qtick কোডের পথটাই — Redux
  // state.quotes.quoteBySymbol[symbol] {time, price}, ২৫০ms পরপর
  // শুধু এই ছোট quote-টাই পড়া হয় (পুরো পেজ খোঁজা নয়)। না পেলে
  // historyPoints-এর শেষ পয়েন্ট fallback। উৎস স্ক্রিনেই লেখা থাকে।
  //
  // সম্পূর্ণ মিনিটের শর্ত: প্রথম টিক ৫ সেকেন্ডের মধ্যে, শেষ টিক
  // ৫৫ সেকেন্ডে বা পরে, কমপক্ষে ৩০ টিক, ১০ সেকেন্ডের বেশি ফাঁক নয়,
  // প্রতি ১৫ সেকেন্ডের অংশে কমপক্ষে ৪ টিক। না হলে মিনিটটা বাদ,
  // কারণসহ গোনা থাকে। ট্যাব বন্ধ/ব্যাকগ্রাউন্ডে থাকলে টিক আসে না —
  // সেই মিনিট সম্পূর্ণ হবে না, বানিয়ে ভরা হয় না।
  const TP_CAP = 6000;          // পেয়ারপ্রতি মিনিটের সারাংশ (~১০০ ঘণ্টা খোলা)
  const TP_DIR_CAP = 2500;      // টিক-দিকের লেখা (+-0) শেষ এত মিনিটের
  const TP_Z = 1.96;            // ১০০-এ প্রাথমিক রায়ের z (১০০-এ ~৬০%+ লাগে)
  const TP_Z_STRONG = 2.91;     // ২০০-এ শক্ত প্রমাণ: ২৮টা দিকের কড়া z (Bonferroni)
  // [নাম, সারাংশে চেকপয়েন্টের ঘর, ধরন, সীমা, কমপক্ষে টিক-চলাচল, লক্ষ্য]
  // ধরন: p=টিকের চাপ (উপরে-নিচে)/(উপরে+নিচে), s=শেষ ১৫ সেকেন্ডের চাপ,
  //       v=দামের চলাচলের ভার, pos=রেঞ্জে দামের জায়গা
  const TP_RULES = [
    ['১৫s চাপ |P|≥0.15 → বাকি সময়', 8, 'p', .15, 8, 'rem'],
    ['১৫s জোরালো চাপ |P|≥0.30 → বাকি সময়', 8, 'p', .30, 8, 'rem'],
    ['৩০s চাপ |P|≥0.15 → বাকি সময়', 9, 'p', .15, 15, 'rem'],
    ['৩০s জোরালো চাপ |P|≥0.30 → বাকি সময়', 9, 'p', .30, 15, 'rem'],
    ['৪৫s চাপ |P|≥0.15 → বাকি সময়', 10, 'p', .15, 20, 'rem'],
    ['৪৫s জোরালো চাপ |P|≥0.30 → বাকি সময়', 10, 'p', .30, 20, 'rem'],
    ['৩০s-এ শেষ ১৫s চাপ |P|≥0.20 → বাকি সময়', 9, 's', .20, 6, 'rem'],
    ['৪৫s-এ শেষ ১৫s চাপ |P|≥0.20 → বাকি সময়', 10, 's', .20, 6, 'rem'],
    ['৩০s দামের চলাচলের ভার |V|≥0.20 → বাকি সময়', 9, 'v', .20, 15, 'rem'],
    ['৪৫s দামের চলাচলের ভার |V|≥0.20 → বাকি সময়', 10, 'v', .20, 20, 'rem'],
    ['৩০s দাম রেঞ্জের কিনারায় (উপরে ৮০%+/নিচে ২০%-) → বাকি সময়', 9, 'pos', .8, 15, 'rem'],
    ['৪৫s দাম রেঞ্জের কিনারায় (উপরে ৮০%+/নিচে ২০%-) → বাকি সময়', 10, 'pos', .8, 20, 'rem'],
    ['পুরো মিনিট চাপ |P|≥0.15 → পরের ক্যান্ডেল', 11, 'p', .15, 25, 'next'],
    ['পুরো মিনিট জোরালো চাপ |P|≥0.30 → পরের ক্যান্ডেল', 11, 'p', .30, 25, 'next']];
  const tpKey = () => 'MIZAN1-TP:' + pair;
  const tpNow = () => Date.now() / 1000 + (clockOffset || 0);

  function tpLoad() {
    if (!pair) return null;
    if (tpData && tpPairLoaded == pair) return tpData;
    tpPairLoaded = pair; tpData = null;
    try {
      const d = JSON.parse(localStorage.getItem(tpKey()) || 'null');
      if (d && Array.isArray(d.mins) && isFinite(d.start)) tpData = d;
    } catch (e) {}
    if (!tpData) {
      tpData = { v: 1, start: Math.floor(tpNow() / 60) * 60, mins: [],
                 cur: null, pend: null, trimmed: 0 };
      tpSave(true);
    }
    return tpData;
  }
  function tpSave(force) {
    if (!tpData || !tpPairLoaded) return;
    if (!force && Date.now() - tpSaveAt < 2000) return;
    tpSaveAt = Date.now();
    try {
      localStorage.setItem('MIZAN1-TP:' + tpPairLoaded, JSON.stringify(tpData));
      tpErr = '';
    } catch (e) {
      // জায়গা ভরে গেলে আগে পুরনো টিক-দিকের লেখা ছাড়ি, সারাংশ নয়
      tpData.mins.forEach(s => { if (s[1]) s[7] = ''; });
      try {
        localStorage.setItem('MIZAN1-TP:' + tpPairLoaded, JSON.stringify(tpData));
        tpErr = '⚠️ জায়গা কম বলে টিক-দিকের লেখা বাদ দেওয়া হয়েছে, সারাংশ আছে।';
      } catch (e2) {
        tpErr = '⚠️ ফোনের জমানো জায়গা ভরে গেছে — টিক চাপের ডাটা সেভ হচ্ছে না। কোনো পেয়ারে Reset চাপো।';
      }
    }
  }

  // qtick-এর পদ্ধতি: #graph-এর React fiber ধরে উপরে উঠে Redux store
  // আর symbol খোঁজা। পাওয়া store মনে থাকে; না পেলে ৫ সেকেন্ড পরপর
  // আবার চেষ্টা, প্রতি ২৫০ms-এ ভারী খোঁজা নয়।
  function tpFindStore() {
    const ok = s => {
      try { const st = s && s.getState && s.getState();
        return st && st.quotes && st.quotes.quoteBySymbol ? s : null; }
      catch (e) { return null; }
    };
    try {
      const r = document.getElementById('graph');
      if (r) for (const el of [r, ...r.querySelectorAll('*')].slice(0, 300))
        for (const k of Object.keys(el)) if (k.startsWith('__react'))
          for (let f = el[k]; f; f = f.return) {
            if (f.memoizedProps && f.memoizedProps.symbol)
              tpSymHint = f.memoizedProps.symbol;
            for (let h = f.memoizedState; h; h = h.next) {
              const v = h.memoizedState;
              const s = ok(v && v[1] && v[1][0]) || ok(v);
              if (s) return s;
            }
          }
    } catch (e) {}
    try {
      for (const k of Object.keys(window))
        if (/store|redux/i.test(k)) { const s = ok(window[k]); if (s) return s; }
    } catch (e) {}
    return null;
  }
  function tpReadQuote() {
    // ৫ সেকেন্ড পরপর store/symbol আবার দেখি (qtick-ও এমনই করত) —
    // নইলে পেয়ার বদলালে পুরনো symbol-এর quote-ই আসতে থাকত
    if (Date.now() > tpNextFind) {
      tpNextFind = Date.now() + 5000;
      const found = tpFindStore();
      if (found) tpStoreRef = found;
    }
    if (tpStoreRef) try {
      const st = tpStoreRef.getState();
      const g = st.chartSettings && st.chartSettings.chartById &&
                st.chartSettings.chartById.graph;
      const bySym = st.quotes && st.quotes.quoteBySymbol;
      const sm = (g && g.symbol && bySym && bySym[g.symbol]) ? g.symbol
        : (tpSymHint && bySym && bySym[tpSymHint]) ? tpSymHint
        : (g && g.symbol);
      const q = sm && bySym && bySym[sm];
      if (q) {
        const t = secOf(num(q.time)), p = goodPrice(q.price ?? q.value);
        if (isFinite(t) && isFinite(p) && Math.abs(t - tpNow()) < 86400)
          return { t, p, src: 'Redux quote', sym: sm };
      }
    } catch (e) { tpStoreRef = null; }
    // fallback: জানা historyPoints/লাইভ অ্যারের শেষ পয়েন্টটাই
    let best = null;
    const consider = raw => {
      if (!Array.isArray(raw) || !raw.length) return;
      toPoints(raw.slice(-5)).forEach(x => {
        const t = secOf(x.time);
        if (!best || t > best.t) best = { t, p: x.value, src: 'historyPoints (fallback)', sym: '' };
      });
    };
    targets.forEach(tg => { try { consider(tg.read()); } catch (e) {} });
    consider(points);
    // চার্ট পেছনে টানা থাকলে পুরনো পয়েন্টকে লাইভ টিক বলে জমাব না
    return best && tpNow() - best.t < 90 && best.t - tpNow() < 90 ? best : null;
  }

  function tpIngest(t, p, src, sym) {
    const d = tpLoad();
    if (!d || !isFinite(t) || !(p > 0)) return false;
    t = Math.round(t * 1000) / 1000;
    const m = Math.floor(t / 60) * 60;
    if (d.cur && m < d.cur.m) return false;            // পুরনো টিক
    if (d.cur && m > d.cur.m) {
      if (d.pend) tpFinalize(d.pend);
      d.pend = d.cur; d.cur = null;
    }
    if (!d.cur) {
      if (d.mins.some(s => s[0] == m)) return false;  // এই মিনিট লেখা হয়ে গেছে
      d.cur = { m, src, sym: sym || '', t: [] };
    }
    if (d.cur.t.some(x => x[0] == t && x[1] == p)) return false;  // একই টিক আবার নয়
    if (d.cur.src != src) d.cur.src = 'মেশানো';
    d.cur.t.push([t, p]);
    d.cur.t.sort((a, b) => a[0] - b[0]);
    tpLastSrc = src; tpLastT = t;
    tpSave(false);
    return true;
  }
  function tpMaybeFinalize(nowT) {
    const d = tpData;
    // মিনিট শেষের ৩ সেকেন্ড পর লেখা, যাতে ক্যান্ডেলের আসল ক্লোজটা
    // historyPoints-এ এসে যায়
    if (d && d.pend && nowT >= d.pend.m + 63) {
      tpFinalize(d.pend); d.pend = null; tpSave(true);
      if (view == 'tp') testKey = '';
    }
  }
  function tpFinalize(cur) {
    const d = tpData;
    if (!d || !cur || d.mins.some(s => s[0] == cur.m)) return;
    d.mins.push(tpSummarize(cur, store.get(cur.m)));
    d.mins.sort((a, b) => a[0] - b[0]);
    while (d.mins.length > TP_CAP) { d.mins.shift(); d.trimmed = (d.trimmed || 0) + 1; }
    const withDir = d.mins.filter(s => s[1] && s[7]);
    withDir.slice(0, Math.max(0, withDir.length - TP_DIR_CAP))
      .forEach(s => s[7] = '');
  }

  // একটা চেকপয়েন্টের হিসাব, শুধু ওই সেকেন্ডের আগের টিক দিয়ে:
  // [দাম, উপরে টিক, নিচে টিক, চাপ, চলাচলের ভার, শেষ ১৫s চাপ,
  //  রেঞ্জে জায়গা, উপরে চলাচল (টিক-ঘরে), নিচে চলাচল, শেষ ১৫s চলাচল সংখ্যা]
  function tpFeatures(ticks, m, x, open) {
    const sub = ticks.filter(tk => tk[0] < m + x);
    if (sub.length < 2) return null;
    let up = 0, dn = 0, upMove = 0, dnMove = 0, sUp = 0, sDn = 0;
    let h = -Infinity, l = Infinity;
    sub.forEach(tk => { h = Math.max(h, tk[1]); l = Math.min(l, tk[1]); });
    for (let i = 1; i < sub.length; i++) {
      const diff = sub[i][1] - sub[i - 1][1];
      const seg = sub[i][0] - m >= x - 15;
      if (diff > 0) { up++; upMove += diff; if (seg) sUp++; }
      else if (diff < 0) { dn++; dnMove -= diff; if (seg) sDn++; }
    }
    const p = sub[sub.length - 1][1], r3 = v => Math.round(v * 1000) / 1000;
    const tick = tickOf(open) || 1e-5;
    return [p, up, dn,
      r3(up + dn ? (up - dn) / (up + dn) : 0),
      r3(upMove + dnMove ? (upMove - dnMove) / (upMove + dnMove) : 0),
      r3(sUp + sDn ? (sUp - sDn) / (sUp + sDn) : 0),
      r3(h > l ? (p - l) / (h - l) : .5),
      Math.round(upMove / tick), Math.round(dnMove / tick), sUp + sDn];
  }
  // সম্পূর্ণ: [মিনিট, 1, টিক, ওপেন, ক্লোজ, হাই, লো, টিক-দিক "+-0",
  //           ১৫s, ৩০s, ৪৫s, পুরো, উৎস]
  // অসম্পূর্ণ: [মিনিট, 0, টিক, কারণ, উৎস] — পরীক্ষায় কখনো ঢোকে না
  function tpSummarize(cur, candle) {
    const ticks = cur.t.slice().sort((a, b) => a[0] - b[0]);
    const m = cur.m, n = ticks.length;
    const why = [];
    if (!n) return [m, 0, 0, 'টিক নেই', cur.src];
    const first = ticks[0][0] - m, last = ticks[n - 1][0] - m;
    let maxGap = 0;
    for (let i = 1; i < n; i++) maxGap = Math.max(maxGap, ticks[i][0] - ticks[i - 1][0]);
    const quarters = [0, 0, 0, 0];
    ticks.forEach(tk => quarters[Math.min(3, Math.floor((tk[0] - m) / 15))]++);
    if (first > 5) why.push('দেরিতে শুরু (' + Math.round(first) + 's)');
    if (last < 55) why.push('শেষের টিক নেই (' + Math.round(last) + 's)');
    if (n < 30) why.push('টিক কম (' + n + ')');
    if (maxGap > 10) why.push('বড় ফাঁক (' + Math.round(maxGap) + 's)');
    if (quarters.some(q => q < 4)) why.push('কোনো ১৫s অংশে টিক কম');
    if (why.length) return [m, 0, n, why.join(', '), cur.src];
    const o = ticks[0][1];
    let close = ticks[n - 1][1], h = -Infinity, l = Infinity, dirs = '';
    ticks.forEach(tk => { h = Math.max(h, tk[1]); l = Math.min(l, tk[1]); });
    for (let i = 1; i < n; i++)
      dirs += ticks[i][1] > ticks[i - 1][1] ? '+' : ticks[i][1] < ticks[i - 1][1] ? '-' : '0';
    // ক্যান্ডেলের ক্লোজে আমাদের শেষ ধরা টিকের পরের টিক থাকলে সেটাই আসল ক্লোজ
    if (candle && candle[7] >= ticks[n - 1][0] && candle[7] < m + 60 &&
        Math.abs(candle[4] - close) / close < .02) close = candle[4];
    return [m, 1, n, o, close, h, l, dirs,
      tpFeatures(ticks, m, 15, o), tpFeatures(ticks, m, 30, o),
      tpFeatures(ticks, m, 45, o), tpFeatures(ticks, m, 60, o), cur.src];
  }

  function tpRuleDir(rule, cp) {
    if (!cp) return 0;
    const diffs = cp[1] + cp[2];
    if (rule[2] == 'pos') {
      if (diffs < rule[4]) return 0;
      return cp[6] >= .8 ? 1 : cp[6] <= .2 ? -1 : 0;
    }
    const val = rule[2] == 's' ? cp[5] : rule[2] == 'v' ? cp[4] : cp[3];
    if ((rule[2] == 's' ? cp[9] : diffs) < rule[4]) return 0;
    return Math.abs(val) >= rule[3] ? Math.sign(val) : 0;
  }
  function tpAnalyze(d, all, current) {
    const mins = (d ? d.mins : []).filter(s => s[1]);
    const bad = (d ? d.mins : []).filter(s => !s[1]);
    const byM = new Map(mins.map(s => [s[0], s]));
    const candles = new Map((all || []).map(c => [c[0], c]));
    const nextColor = m => {
      const c = candles.get(m + 60);
      if (c && (current == null || m + 60 < current)) return colorOf(c);
      const s = byM.get(m + 60);
      return s ? Math.sign(s[4] - s[3]) : null;      // জানা নেই
    };
    const rules = TP_RULES.map(rule => {
      let n = 0, ok = 0, tie = 0, pending = 0;
      mins.forEach(s => {
        const cp = s[rule[1]], dir = tpRuleDir(rule, cp);
        if (!dir) return;
        // বাকি সময়: চেকপয়েন্টের দাম থেকে ক্লোজ। ওপেন থেকে নয়!
        const target = rule[5] == 'next' ? nextColor(s[0])
                                         : Math.sign(s[4] - cp[0]);
        if (target == null) pending++;
        else if (!target) tie++;
        else { n++; if (dir == target) ok++; }
      });
      return { name: rule[0], n, ok, tie, pending };
    });
    // সরল মাপকাঠি: সবসময় উপরে বললে কতবার ঠিক হতো
    const base = [[8, '১৫s থেকে সবসময় উপরে'], [9, '৩০s থেকে সবসময় উপরে'],
                  [10, '৪৫s থেকে সবসময় উপরে']].map(([i, name]) => {
      let n = 0, ok = 0, tie = 0;
      mins.forEach(s => { if (!s[i]) return;
        const t = Math.sign(s[4] - s[i][0]);
        if (!t) tie++; else { n++; if (t > 0) ok++; } });
      return { name, n, ok, tie };
    });
    let bn = 0, bok = 0, btie = 0;
    mins.forEach(s => { const t = nextColor(s[0]);
      if (t == null) return; if (!t) btie++; else { bn++; if (t > 0) bok++; } });
    base.push({ name: 'পরের ক্যান্ডেল সবসময় সবুজ', n: bn, ok: bok, tie: btie });
    // বর্ণনা মাত্র: পাশাপাশি দুই টিক একই দিকে গেছে কতবার
    let same = 0, pairs = 0;
    mins.forEach(s => { const g = s[7] || '';
      for (let i = 1; i < g.length; i++)
        if (g[i] != '0' && g[i - 1] != '0') { pairs++; if (g[i] == g[i - 1]) same++; } });
    return { mins, bad, rules, base, same, pairs,
      avgTicks: mins.length ? mins.reduce((a, s) => a + s[2], 0) / mins.length : 0 };
  }
  const tpZ = (ok, n) => n ? (ok / n - .5) / Math.sqrt(.25 / n) : 0;
  // প্রথম রায় ১০০-এ, কিন্তু ছোট নমুনা বলে শতাংশ বেশি লাগে:
  // ১০০-এ z >= 1.96 মানে প্রায় ৬০% বা তার বেশি। ২০০ হলো শক্ত
  // নিশ্চিতকরণ, সেখানে ২৮টা দিক দেখার জন্য কড়া z >= 2.91।
  function tpVerdict(n, ok) {
    if (n < 100) return 'এখনো ডাটা কম (' + n + '/১০০)';
    const b = [['চাপের দিকে', ok], ['উল্টো দিকে', n - ok]]
      .map(([name, k]) => ({ name, k, acc: k / n * 100, z: tpZ(k, n) }))
      .sort((x, y) => y.acc - x.acc)[0];
    if (n >= 200 && b.acc > 55.6 && b.z >= TP_Z_STRONG)
      return '✅ শক্ত প্রমাণের কাছাকাছি: ' + b.name + ' ' + b.acc.toFixed(1) +
        '% (n=' + n + ', z=' + b.z.toFixed(2) + ') — তবু ডেমোতে আরও দেখো, সিগন্যাল ধরে নিও না';
    if (b.acc > 55.6 && b.z >= TP_Z)
      return '🟡 প্রাথমিকভাবে পাস: ' + b.name + ' ' + b.acc.toFixed(1) + '% (z=' +
        b.z.toFixed(2) + ')' + (n < 200
          ? ' — ২০০ না হলে শক্ত প্রমাণ নয়, জমতে দাও'
          : ' — কিন্তু ২৮টা দিকের কড়া z (' + TP_Z_STRONG + ') পেরোয়নি, শক্ত প্রমাণ নয়');
    if (b.acc > 55.6)
      return b.name + ' ব্রেক-ইভেনের উপরে, কিন্তু z=' + b.z.toFixed(2) +
        ' (< ' + TP_Z + ') — কাকতালীয় হতে পারে, প্রমাণ নয়';
    if (b.acc > 51.8)
      return 'শুধু 93% পেআউটের ব্রেক-ইভেনের উপরে, 80%-এ লাভের প্রমাণ নেই';
    return 'প্রমাণ নেই — মুদ্রা ছোড়ার কাছাকাছি';
  }

  function tpPoll() {
    try {
      if (!pair) return;
      const q = tpReadQuote();
      if (!q) { if (view == 'tp') tpUpdateLive(); return; }
      if (q.sym && tpSymbol && q.sym != tpSymbol) {
        // symbol বদলেছে: পেয়ারের নাম না বদলানো পর্যন্ত টিক জমাব না,
        // নইলে এক পেয়ারের টিক অন্য পেয়ারে ঢুকবে
        tpSave(true);
        const p = detectPair();
        if (p && basePair(p) != basePair(pair)) { setPair(p); tpSymbol = q.sym; }
        else if (p && basePair(p) == basePair(pair) &&
                 Date.now() - (tpSymWait || Date.now()) > 4000) {
          tpSymbol = q.sym; tpSymWait = 0;   // একই পেয়ার, symbol-এর লেখাই বদলেছে
          if (tpData && tpData.cur) { tpFinalize(tpData.cur); tpData.cur = null; }
        } else {
          if (!tpSymWait) tpSymWait = Date.now();
          nextPairCheck = 0; tpLastSrc = 'পেয়ার বদলাচ্ছে, অপেক্ষা করছি';
          if (view == 'tp') tpUpdateLive();
          return;
        }
      }
      if (q.sym) { tpSymbol = q.sym; tpSymWait = 0; }
      // দামের পাহারা: শেষ ক্যান্ডেল থেকে ১০%-এর বেশি দূরে হলে এই পেয়ারের নয়
      const ref = lastTs && lastTs.last && lastTs.last[4];
      if (ref && Math.abs(q.p - ref) / ref > .10) return;
      tpIngest(q.t, q.p, q.src, q.sym);
      tpMaybeFinalize(q.t);
      if (view == 'tp') tpUpdateLive();
    } catch (e) { tpErr = 'টিক সংগ্রহে ভুল: ' + e.message; }
  }

  function tpLiveHtml() {
    const d = tpLoad();
    const cur = d && d.cur;
    let h = '<span style="font-size:12px;color:#9c9">টিকের উৎস: <b>' + tpLastSrc +
      '</b>' + (tpSymbol ? ' · symbol: ' + tpSymbol : '') +
      ' · ২৫০ms পরপর পড়া হয়</span><br>';
    if (!cur || !cur.t.length)
      return h + '<b>চলতি মিনিটের টিকের অপেক্ষায়…</b><br>' +
        '<span style="font-size:12px;color:#999">Quotex ট্যাবটা সামনে রাখো। ' +
        '১ মিনিটেও টিক না এলে ↻ Data চেপে এই স্ক্রিনের স্ক্রিনশট পাঠিও।</span>';
    const ticks = cur.t, n = ticks.length;
    const sec = Math.max(0, Math.min(60, Math.floor((tpLastT || ticks[n - 1][0]) - cur.m)));
    let up = 0, dn = 0;
    for (let i = 1; i < n; i++)
      ticks[i][1] > ticks[i - 1][1] ? up++ : ticks[i][1] < ticks[i - 1][1] ? dn++ : 0;
    const p = up + dn ? (up - dn) / (up + dn) : 0;
    const open = ticks[0][1], price = ticks[n - 1][1];
    const vsOpen = Math.round((price - open) / (tickOf(open) || 1e-5));
    const upPct = up + dn ? Math.round(up / (up + dn) * 100) : 50;
    const projected = sec >= 10 ? Math.round(n / sec * 60) : null;
    h += '<b>চলতি মিনিট ' + hhmm(cur.m) + '</b> · <b style="font-size:19px">' + sec +
      ' সেকেন্ড</b> · <b style="font-size:19px">' + n + ' টিক</b> ধরা পড়েছে<br>' +
      'উপরে টিক <b style="color:lime">' + up + '</b> · নিচে টিক <b style="color:#f66">' +
      dn + '</b> · চাপ <b>' + (p >= 0 ? '+' : '') + p.toFixed(3) + '</b><br>' +
      '<div style="display:flex;height:14px;border-radius:7px;overflow:hidden;margin:6px 0">' +
      '<div style="background:lime;width:' + upPct + '%"></div>' +
      '<div style="background:#e33;flex:1"></div></div>' +
      'দাম <b>' + price + '</b> · ওপেন ' + open + ' থেকে <b style="color:' +
      (vsOpen > 0 ? 'lime' : vsOpen < 0 ? '#f66' : '#999') + '">' +
      (vsOpen > 0 ? '+' : '') + vsOpen + ' টিক-ঘর</b><br>';
    if (projected != null && projected < 30)
      h += '<b style="color:#fc3">⚠️ টিক কম আসছে — এই হারে মিনিটে প্রায় ' + projected +
        ' টিক, মিনিটটা বাদ যাবে। ট্যাব সামনে রাখো, ফোনের স্ক্রিন বন্ধ কোরো না, ' +
        'নেট ধীর হলেও এমন হয়।</b><br>';
    if (ticks[0][0] - cur.m > 5)
      h += '<span style="font-size:12px;color:#fc3">এই মিনিটটা দেরিতে শুরু হয়েছে (' +
        Math.round(ticks[0][0] - cur.m) + 's), তাই এটা বাদ যাবে — পরের মিনিট থেকে ঠিক হবে।</span><br>';
    return h;
  }
  function tpUpdateLive() {
    const el = $('qtplive');
    if (!el) return;
    const d = tpData, cur = d && d.cur;
    const key = [pair, tpLastSrc, cur ? cur.m + ':' + cur.t.length + ':' +
      (cur.t.length ? cur.t[cur.t.length - 1][0] : 0) : 'x'].join('|');
    if (key == tpLiveKey) return;
    tpLiveKey = key;
    el.innerHTML = tpLiveHtml();
  }

  function renderTp(all, ts) {
    const d = tpLoad();
    const a = tpAnalyze(d, all, ts.current);
    const fmt = t => dateOf(t) + ' ' + hhmm(t);
    const pc = (ok, n) => n ? ok + '/' + n + ' = ' + (ok / n * 100).toFixed(1) + '%' : '—';
    const eta = r => {
      if (a.mins.length < 30)
        return 'আসল হার জানতে ৩০টা সম্পূর্ণ মিনিট লাগবে (এখন ' + a.mins.length + ')';
      if (!r.n) return 'এখনো একবারও শর্ত মেলেনি';
      const rate = r.n / a.mins.length;
      const target = r.n < 100 ? 100 : r.n < 200 ? 200 : null;
      const base = 'শর্ত মিলেছে ' + Math.round(rate * 100) + '% মিনিটে';
      if (!target) return base + ' · ২০০ হয়েছে';
      const candles = Math.ceil((target - r.n) / rate);
      return base + ' · ' + target + ' হতে আরও প্রায় ' + candles +
        ' ক্যান্ডেল (~' + (candles / 60 < 10 ? (candles / 60).toFixed(1)
          : Math.round(candles / 60)) + ' ঘণ্টা প্যানেল-খোলা)';
    };
    const L = [pair + ' — টিক চাপ (লাইভ সংগ্রহ, সামনে-পরীক্ষা, সিগন্যাল নয়)',
      'নিয়ম আগে ঘোষণা করা: ১৪টা শর্ত x ২ দিক = ২৮টা। চেকপয়েন্টের লক্ষ্য ওপেন থেকে নয়, চেকপয়েন্টের দাম থেকে মিনিটের ক্লোজ।',
      'শুরু: ' + fmt(d.start) + ' | সম্পূর্ণ মিনিট ' + a.mins.length +
        ' | অসম্পূর্ণ বাদ ' + a.bad.length +
        (a.mins.length ? ' | গড় টিক/মিনিট ' + a.avgTicks.toFixed(1) : '') +
        ' | উৎস: ' + tpLastSrc,
      'ব্রেক-ইভেন 80% পেআউটে 55.6%, 93% পেআউটে 51.8%। প্রথম রায় n>=100 (z>=1.96, মানে ১০০-এ প্রায় ৬০%+ লাগবে), ২০০ = শক্ত নিশ্চিতকরণ (z>=2.91, ২৮টা দিক)। ১ সম্পূর্ণ মিনিট = ১ ক্যান্ডেল, কিন্তু সব ক্যান্ডেলে শর্ত মেলে না।', ''];
    a.rules.forEach(r => L.push(r.name + '\n  n=' + r.n + ' চাপের দিকে ' + pc(r.ok, r.n) +
      ' | উল্টো ' + pc(r.n - r.ok, r.n) + ' | টাই ' + r.tie +
      (r.pending ? ' | ফল বাকি ' + r.pending : '') +
      '\n  ' + tpVerdict(r.n, r.ok) + ' · ' + eta(r)));
    L.push('', 'সরল মাপকাঠি (baseline):');
    a.base.forEach(b => L.push('  ' + b.name + ': ' + pc(b.ok, b.n) + ' (টাই ' + b.tie + ')'));
    if (a.pairs) L.push('বর্ণনা: পাশাপাশি টিক একই দিকে ' + a.same + '/' + a.pairs +
      ' = ' + (a.same / a.pairs * 100).toFixed(1) + '% (পরের টিকে ট্রেড করা যায় না, এটা শুধু বর্ণনা)');
    tpText = L.join('\n');

    let h = '<b style="color:lime;font-size:17px">টিক চাপ — লাইভ টিক জমিয়ে সৎ পরীক্ষা</b><br>' +
      '<div id="qtplive">' + tpLiveHtml() + '</div>' +
      (tpErr ? '<span style="color:#fc3">' + tpErr + '</span><br>' : '') +
      '<hr><b>' + pair + '</b> · সংগ্রহ শুরু <b>' + fmt(d.start) + '</b><br>' +
      '<div style="font-size:18px;margin:6px 0">সম্পূর্ণ মিনিট <b>' + a.mins.length +
      '</b> · অসম্পূর্ণ বাদ <b>' + a.bad.length + '</b></div>' +
      (a.mins.length ? 'গড় টিক/মিনিট <b>' + a.avgTicks.toFixed(1) + '</b><br>' : '') +
      (a.bad.length ? '<span style="font-size:12px;color:#999">শেষ বাদ যাওয়া: ' +
        fmt(a.bad[a.bad.length - 1][0]) + ' — ' + a.bad[a.bad.length - 1][3] + '</span><br>' : '') +
      '<span style="color:#fc3">⚠️ Quotex ট্যাবটা খোলা আর সামনে রাখতে হবে। ট্যাব বন্ধ, ' +
      'ব্যাকগ্রাউন্ডে, বা ফোনের স্ক্রিন বন্ধ থাকলে টিক আসে না, সেই মিনিট জমে না। ' +
      'Hide করলে চলবে, কিন্তু ট্যাবটা সামনেই থাকতে হবে।</span><hr>' +
      '<b>কেন এই পরীক্ষাটা এভাবে:</b> ৪৫ সেকেন্ডে সবুজ থাকলে প্রায়ই সবুজেই বন্ধ হয় — ' +
      'কিন্তু সেটা লাভ নয়, কারণ তখন ঢুকলে এন্ট্রি ওপেনে নয়, <b>৪৫ সেকেন্ডের দামে</b>। ' +
      'তাই এখানে দেখা হচ্ছে ওই দাম থেকে মিনিট শেষে উপরে গেল না নিচে। চাপ = ' +
      '(উপরে টিক − নিচে টিক) ÷ মোট। নিয়ম মাত্র <b>১৪টা শর্ত × ২ দিক = ২৮টা</b>, ' +
      'ডাটা জমার আগেই ঘোষণা করা। <b>প্রথম রায় ১০০-এ</b>, কিন্তু নমুনা ছোট বলে ' +
      '১০০-এ পাস করতে <b>প্রায় ৬০% বা তার বেশি</b> লাগবে (z ≥ 1.96)। ' +
      '<b>২০০ হলো শক্ত নিশ্চিতকরণ</b> (z ≥ 2.91, কারণ ২৮টা দিক দেখা হচ্ছে)। ' +
      'ব্রেক-ইভেন 80% পেআউটে <b>55.6%</b>, 93% পেআউটে <b>51.8%</b>।<br>' +
      '<b>১ সম্পূর্ণ মিনিট = ১ ক্যান্ডেল</b>, কিন্তু সব ক্যান্ডেলে শর্ত মেলে না — ' +
      'শুধু চাপ সীমা পেরোলেই ওই নিয়মে ১ বার জমে। প্রতিটা নিয়মের নিচে তোমার ' +
      'আসল হারে হিসাব করা বাকি ক্যান্ডেল আর ঘণ্টা দেখাবে।<hr>' +
      '<table style="width:100%;border-collapse:collapse;font-size:12.5px;line-height:1.45">' +
      '<tr style="color:#9c9"><td><b>নিয়ম</b></td><td><b>n</b></td>' +
      '<td><b>চাপের দিকে</b></td><td><b>উল্টো</b></td></tr>';
    a.rules.forEach(r => {
      h += '<tr style="border-top:1px solid #333"><td style="padding:6px 4px 6px 0">' +
        r.name + '<div style="background:#222;height:7px;border-radius:4px;margin:3px 0;overflow:hidden">' +
        '<div style="background:lime;height:7px;width:' + Math.min(100, r.n) + '%"></div></div>' +
        '<span style="color:#999;font-size:11.5px">' + Math.min(r.n, 100) + '/১০০ · ' + tpVerdict(r.n, r.ok) +
        '<br>' + eta(r) + (r.tie ? ' · টাই ' + r.tie : '') + '</span></td>' +
        '<td><b>' + r.n + '</b></td><td>' + pc(r.ok, r.n) + '</td>' +
        '<td>' + pc(r.n - r.ok, r.n) + '</td></tr>';
    });
    h += '</table><hr><b>সরল মাপকাঠি (baseline)</b><br>' +
      a.base.map(b => b.name + ': <b>' + pc(b.ok, b.n) + '</b>' +
        (b.tie ? ' <span style="color:#999">(টাই ' + b.tie + ')</span>' : '')).join('<br>') +
      (a.pairs ? '<br><span style="font-size:12px;color:#999">বর্ণনা মাত্র: পাশাপাশি দুই টিক ' +
        'একই দিকে ' + a.same + '/' + a.pairs + ' = ' + (a.same / a.pairs * 100).toFixed(1) +
        '%। পরের টিকে ট্রেড করা যায় না, তাই এটা দিয়ে লাভের হিসাব হয় না।</span>' : '') +
      '<hr><b>কত ক্যান্ডেল লাগবে:</b> সাধারণ (মাঝারি চাপের) নিয়মে শর্ত অনেক ' +
      'মিনিটেই মিলতে পারে, তাই ১০০ বার কয়েক ঘণ্টা প্যানেল খোলা রাখলেই পৌঁছানো ' +
      'সম্ভব। জোরালো চাপের নিয়মে শর্ত কম মিনিটে মেলে, তাই ওগুলোতে অনেক বেশি ' +
      'ক্যান্ডেল লাগবে। আসল হার আগে থেকে জানা নেই — ৩০টা সম্পূর্ণ মিনিট জমলেই ' +
      'প্রতিটা নিয়মের নিচে তোমার ডাটা দিয়েই বাকি ক্যান্ডেল আর ঘণ্টা হিসাব করে ' +
      'দেখাবে। এক বসায় না হলে রোজ কিছু ঘণ্টা করে জমবে, ডাটা থেকে যাবে।<br>' +
      '<span style="font-size:12px;color:#999">আরেকটা যাচাই বাকি থাকবে: Quotex-এ ঠিক ' +
      'চেকপয়েন্টের মুহূর্তে ওই মিনিটের শেষ পর্যন্ত ট্রেড খোলা যায় কি না, আর তখন পেআউট ' +
      'কত থাকে। এটা আগে চলাচলটা আছে কি না তার পরীক্ষা। এটা সিগন্যাল নয়, আসল টাকা ' +
      'দিয়ে এটা খেলো না। পেয়ারপ্রতি সর্বোচ্চ ' + TP_CAP + ' মিনিটের সারাংশ থাকে' +
      (d.trimmed ? ' (পুরনো ' + d.trimmed + 'টা ছাঁটা হয়েছে)' : '') + '।</span>' +
      '<hr><button id="qtpcopy">📋 ফলাফল কপি করো</button> ' +
      '<span id="qtpm" style="font-size:13px;color:lime"></span><br><br>' +
      '<button id="qtpreset">টিক চাপ রিসেট (শুধু এই টেস্ট)</button><br>' +
      '<span style="font-size:12px;color:#999">এই বোতাম শুধু এই পেয়ারের টিক চাপের ডাটা ' +
      'মোছে। ঘণ্টার পর ঘণ্টা জমানো টিক আবার ফিরে আসবে না — দরকার না হলে চেপো না।</span>';
    const scroll = results.scrollTop;
    results.innerHTML = h;
    results.scrollTop = scroll;
    tpLiveKey = '';
    const cb = $('qtpcopy'), rb = $('qtpreset');
    if (cb) cb.onclick = () => copyPlain(tpText, 'qtpm');
    if (rb) rb.onclick = () => {
      if (!confirm(pair + ' টিক চাপের জমানো ' + d.mins.length +
        ' মিনিটের ডাটা মুছে আবার শুরু করবে? এই টিক আর ফিরে আসবে না।')) return;
      tpData = { v: 1, start: ts.current, mins: [], cur: null, pend: null, trimmed: 0 };
      tpSave(true); testKey = ''; draw();
    };
  }

  function draw() {
    try {
      const all = getCandles();          // Hide থাকলেও সংগ্রহ চলবে
      if (all && all.length) updateRule(all, timeState(all));  // Hide থাকলেও নিয়ম টেস্ট চলবে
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
      status.textContent = (view == 'ticks' ? 'টিক ' : view == 'research' ? 'গবেষণা ' : view == 'rule' ? 'নিয়ম টেস্ট ' : view == 'tp' ? 'টিক চাপ ' : 'ভোট ') + pair + ' ' + all.length +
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
        : view == 'tp'   // লাইভ অংশ আলাদা আপডেট হয়, টেবিল মিনিট শেষ হলেই
        ? ['tp', pair, ts.current, (tpLoad() || { mins: [] }).mins.length].join(':')
        : [view, pair, all.length, ts.current, ts.stale, ts.last[0], purged,
           view == 'ticks'
             ? (lastDone ? lastDone[0] + '/' + tickCount(lastDone) : 'x')
             : (forming ? colorOf(forming) : 'x')].join(':');
      if (key != testKey) {
        testKey = key;
        if (view == 'ticks') renderTicks(all, ts);
        else if (view == 'research') renderResearch(all, ts);
        else if (view == 'rule') renderRule(all, ts);
        else if (view == 'tp') renderTp(all, ts);
        else renderVote(all, ts);
      } else if (view == 'ticks') updateCurrentTick(all, ts);
      else if (view == 'tp') tpUpdateLive();
    } catch (e) { status.textContent = 'Err ' + e.message; }
  }
  // পরীক্ষা/রোগনির্ণয়ের জন্য (প্যানেলের বাইরে কিছু পাঠায় না)
  window.QP.tp = { ingest: tpIngest, poll: tpPoll, analyze: tpAnalyze,
    summarize: tpSummarize, features: tpFeatures, rules: TP_RULES,
    load: tpLoad, maybeFinalize: tpMaybeFinalize, finalize: tpFinalize, verdict: tpVerdict,
    save: tpSave, state: () => ({ pair, view, src: tpLastSrc, symbol: tpSymbol }) };
  draw();
  timer = setInterval(draw, 1000);
  tpTimer = setInterval(tpPoll, 250);   // শুধু ছোট quote-টা; Hide থাকলেও চলবে
})();
