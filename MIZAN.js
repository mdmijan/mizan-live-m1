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
  // time/value ওয়ালা সবচেয়ে বড় অ্যারেটা খোঁজা।
  function findPoints() {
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
    return found.sort((a, b) => b.length - a.length)[0];
  }

  // time/value পয়েন্টগুলোকে ১ মিনিটের ক্যান্ডেলে সাজানো
  // প্রতিটা ক্যান্ডেল: [সময়, Open, High, Low, Close]
  function getCandles() {
    if (!points || Date.now() > nextScan) {
      points = findPoints() || points;
      nextScan = Date.now() + 15000;          // প্রতি ১৫ সেকেন্ডে আবার খোঁজা
    }
    if (!points) return null;
    const byMinute = {};
    [...points].sort((a, b) => a.time - b.time).forEach(x => {
      const t = Math.floor(x.time / (x.time > 1e12 ? 1000 : 1) / 60) * 60;
      const p = +x.value;
      const c = byMinute[t] || (byMinute[t] = [t, p, p, p, p]);
      c[2] = Math.max(c[2], p);               // High
      c[3] = Math.min(c[3], p);               // Low
      c[4] = p;                               // Close (শেষ দাম)
    });
    return Object.values(byMinute);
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
      results.innerHTML = '<b>অতীতের পরীক্ষা</b><br>এখনো যথেষ্ট ক্যান্ডেলের ডাটা নেই (' +
        done.length + 'টা)। চার্টটা কিছুক্ষণ খোলা রাখো।';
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

    let html = '<b style="color:lime">অতীতের পরীক্ষা — ভবিষ্যদ্বাণী নয়</b><br>' +
      'মোট ' + done.length + 'টা শেষ হওয়া ক্যান্ডেল, ' +
      hhmm(done[0][0]) + '–' + hhmm(done[done.length - 1][0]) + '<br>' +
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
      '93% পেআউটে লাভে থাকতে প্রায় 52%-এর বেশি জিততে হয়। ' +
      '৩০-এর কম নমুনায় শতাংশ বিশ্বাস করা যাবে না। ' +
      'পরের ক্যান্ডেল doji হলে ঠিক ধরা হয়নি, সময়ের ফাঁক থাকলে সেই জোড়া বাদ। ' +
      'অতীতে যা হয়েছে, ভবিষ্যতে তাই হবে এমন নিশ্চয়তা নেই।</span>';
    results.innerHTML = html;
  }

  // ---------- আঁকা ----------
  function draw() {
    try {
      const sec = 59 - Math.floor(Date.now() / 1000) % 60;
      const clock = ' 0:' + (sec < 10 ? '0' : '') + sec;
      if (panel.style.display == 'none') return;

      const all = getCandles();
      if (!all || all.length < 3) { status.textContent = 'No data' + clock; return; }
      if (testOn) {
        status.textContent = 'Test' + clock;
        // নতুন ক্যান্ডেল শেষ হলেই শুধু আবার হিসাব (স্ক্রল যেন লাফ না দেয়)
        const key = all.length + ':' + Math.floor(Date.now() / 60000);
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
        'O ' + last[1].toFixed(decimals) + ' H ' + last[2].toFixed(decimals) +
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
