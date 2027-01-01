// MIZAN.js — ডাবল MA ক্রস (SMA5 × SMA20) রিসেট মিসম্যাচ সিগনাল, বড় ড্যাশবোর্ডে ক্যান্ডেল-প্রধান (2027-01-01)
// একই ক্যান্ডেলের ভেতরে দুই পিরিয়ডের MA: দ্রুত SMA(5) আর
// ধীর SMA(20), দুটোই শূন্য থেকে রিসেট; আগের ক্যান্ডেলের নমুনা
// মেশে না। প্রতি সেকেন্ডের দাম নমুনা; ক্রস ধরা শুরু ধীর MA পূর্ণ
// ২০ নমুনা হওয়ার পর থেকে, আর ক্রসের পর দূরত্ব অন্তত 0.003%
// না হলে ক্রস গোনা হয় না। দ্রুত MA ধীর MA-কে নিচ থেকে উপরে ক্রস করলে
// ▲ সবুজ (উপরের দিকে ক্রস), উপর থেকে নিচে ক্রস করলে ▼ লাল
// (নিচের দিকে ক্রস)। ক্যান্ডেলে একাধিক ক্রস হলে শেষ ক্রসের
// দিকই দেখাবে; ক্রস না হলে = নিরপেক্ষ। প্রত্যেক ক্যান্ডেলের
// গায়ে সংখ্যা নয়, শুধু ক্রসের অবস্থা লেখা থাকবে: উপরে ক্রস
// হলে ▲ক্রস, নিচে ক্রস হলে ▼ক্রস, ক্রস না হলে ✕নেই।
// অন্তত ২০ নমুনা লাগবে।
// সিগনাল শুধু মিসম্যাচে: সবুজ ক্যান্ডেলে ▼ লাল লেখা
// → পরের ক্যান্ডেল UP; লাল ক্যান্ডেলে ▲ সবুজ লেখা → পরের
// ক্যান্ডেল DOWN। মিলে গেলে বা = হলে WAIT।
// হারলে পরের ক্যান্ডেলে একই দিকে 1-step MTG (স্টেক ২), MTG
// চলাকালে উল্টো নতুন সিগনাল নয়। দুই ধরন আলাদা কাউন্টারে, সঙ্গে
// মোট; প্রথম চেষ্টা, ধাপে জয়, ক্রম, ফ্ল্যাট ও MTG টাকা @90%।
// ফ্রেশ লগ qdoublema2-mismatch:<pair> (ক্রসের নিয়ম বদলেছে বলে নতুন লগ, আগের হিসাবের সঙ্গে মিশবে না) (5m আলাদা), পেয়ার অনুযায়ী
// সংরক্ষিত। এইটা MIZAN.js-এ বসালে অনলাইনের টিকের ছন্দ প্যানেল
// বদলে যাবে (তার কাউন্ট নিজের লগে থাকবে, install-rhythm.html
// থেকে ফেরত বসানো যাবে); CYCLE.js-এর MA প্যানেল আলাদা থাকবে।
// কালেক্টর q15data চলবে। ভাইব্রেশন নেই, অটো ট্রেড নয়। ডেমো
// টেস্ট, প্রমাণিত নয়, লক্ষ্য প্রতি কাউন্টারে ২০০ সিগনাল।
(()=>{try{
let D=document,F=Math.floor,A=Math.max,Z=Math.min;
['qdma','qdmamin'].forEach(i=>D.getElementById(i)?.remove());
let d=D.createElement('div');d.id='qdma';
d.style.cssText='position:fixed;top:8px;left:4px;z-index:99999;background:#000;color:#fff;border:2px solid #4fc3f7;border-radius:10px;font:15px Arial;touch-action:none;width:98vw;max-width:480px;padding:8px;box-sizing:border-box;user-select:none;-webkit-user-select:none';
d.innerHTML=
'<div style="display:flex;justify-content:space-between;align-items:center;gap:3px">'+
'<b id=qdmhead style="font-size:16px;white-space:nowrap;overflow:hidden">MIZAN · ডাবল MA</b>'+
'<span style="white-space:nowrap"><button id=qdmba>অটো</button> <button id=qdmb1>1m</button> <button id=qdmb5>5m</button> <button id=qdmmin>—</button></span></div>'+
'<div style="display:flex;align-items:center;gap:5px;margin:4px 0">'+
'<div id=qdmbig style="flex:1;text-align:center;font-size:54px;font-weight:bold;line-height:1.1;color:#4fc3f7">ক্রস —</div>'+
'<div id=qdmtimer style="min-width:92px;text-align:center;font-size:28px;font-weight:bold;line-height:1.1;color:#ffeb3b;border:2px solid #ffeb3b;border-radius:10px;padding:5px 4px">⏱ --</div></div>'+
'<canvas id=qdmcanvas width=1013 height=340 style="width:100%;height:225px;background:#000;display:block"></canvas>'+
'<div id=qdmanfo style="display:none"></div>'+
'<div id=qdmcount style="font-size:17px;line-height:1.5;margin-top:6px;color:#cfc;white-space:nowrap"></div>'+
'<div style="display:flex;gap:3px;margin-top:4px;align-items:center"><button id=qdmreset>রিসেট</button><span style="flex:1"></span><button id=qdmcopy>রিপোর্ট কপি</button><button id=qdmcsv>CSV</button><button id=qdmjson>JSON</button></div>';
D.body.appendChild(d);
let el=id=>D.getElementById(id),HEAD=el('qdmhead'),BIG=el('qdmbig'),TIMER=el('qdmtimer'),INFO=el('qdmanfo'),COUNT=el('qdmcount'),
 BA=el('qdmba'),B1=el('qdmb1'),B5=el('qdmb5');
[BA,B1,B5,el('qdmmin'),el('qdmreset'),el('qdmcopy'),el('qdmcsv'),el('qdmjson')].forEach(b=>{b.style.cssText='font-size:14px;padding:5px 8px;border-radius:6px;border:1px solid #888;background:#222;color:#fff'});
let minB=D.createElement('div');minB.id='qdmamin';minB.textContent='•';
minB.style.cssText='position:fixed;top:8px;right:8px;z-index:99999;width:54px;height:54px;border-radius:50%;background:#333;color:#fff;font:bold 20px Arial;display:none;align-items:center;justify-content:center;touch-action:none;user-select:none;-webkit-user-select:none;box-shadow:0 0 14px #4fc3f7;animation:qdmapulse 1.2s infinite';
let sty=D.createElement('style');sty.textContent='@keyframes qdmapulse{0%{transform:scale(1)}50%{transform:scale(1.12)}100%{transform:scale(1)}}';
D.head.appendChild(sty);D.body.appendChild(minB);

let S=null,Y='',PF=0,MAN=0,TF=60,SYM='',NOW=0,LASTA=0,REALQ=0,K='';
let L=[],DBS={},SESS={},CURC={60:null,300:null},LASTCOL={60:[],300:[]},DATA={},DATACAP=2000;
function colName(c){return c>0?'সবুজ':c<0?'লাল':'—'}
function fmtP(v){return v==null||!isFinite(v)?'—':String(+v)}
function fmtU(v){return (v>0?'+':'')+v.toFixed(2)}
function sign(v){return v>0?1:v<0?-1:0}
function newCounter(){return{w:0,t:0,seq:'',excl:0,firstW:0,firstT:0,
 step1W:0,step2W:0,fullL:0,flat:0,mtgMoney:0}}
// একটা সাইকেল শেষ হলে হিসাব: stepWin 1 = প্রথম চেষ্টায় জয়,
// 2 = MTG-তে জয়, 0 = দুই ধাপেই হার। ফ্ল্যাট শুধু প্রথম চেষ্টা
// (জয় +0.9 / হার -1); MTG টাকা আসল স্টেকে (1, হারলে 2):
// ধাপ১ জয় +0.9, MTG জয় -1+1.8=+0.8, দুই হার -3 (@90%)।
function addCycle(c,stepWin){
 c.t++;c.firstT++;
 if(stepWin==1){c.w++;c.firstW++;c.step1W++;c.seq+='W';c.flat+=0.9;c.mtgMoney+=0.9}
 else if(stepWin==2){c.w++;c.step2W++;c.seq+='W';c.flat-=1;c.mtgMoney+=0.8}
 else{c.fullL++;c.seq+='L';c.flat-=1;c.mtgMoney-=3}
 if(c.seq.length>600)c.seq=c.seq.slice(-600)}
function money1(seq){let flat=0,mtg=0,stake=1;
 for(let ch of seq||''){if(ch=='W'){flat+=0.9;mtg+=stake*0.9;stake=1}
  else if(ch=='L'){flat-=1;mtg-=stake;stake=stake==1?2:1}}
 return{flat:flat,mtg:mtg,pending:!!seq&&seq.endsWith('L')}}
// মিসম্যাচ ধরন: সবুজ ক্যান্ডেলে ▼ (side<0) → UP;
// লাল ক্যান্ডেলে ▲ (side>0) → DOWN। মিলে গেলে null (WAIT)।
function mismatchKind(col,side){
 if(col>0&&side<0)return{kind:'greenDown',dir:1};
 if(col<0&&side>0)return{kind:'redUp',dir:-1};
 return null}
function fmtTimer(sec){sec=Math.max(0,Math.ceil(sec));
 if(sec>=60)return '⏱ '+F(sec/60)+':'+String(sec%60).padStart(2,'0');
 return '⏱ '+sec+'সে'}
function fc(c){return 'জয় '+c.w+' · হার '+(c.t-c.w)+' · মোট '+c.t+(c.t?' ('+Math.round(c.w/c.t*100)+'%)':'')}
function key(m,tf){return (tf==300?'qdoublema2-mismatch-5m:':'qdoublema2-mismatch:')+m}
function sideOf(ind){return ind?ind.side:0}
function sideName(side){return side>0?'উপরের দিকে ক্রস ▲':side<0?'নিচের দিকে ক্রস ▼':'ক্রস হয়নি ='}
function fmtDMA(v){if(v==null||!isFinite(v))return '—';let r=Math.round(v*1000)/1000;return (r>0?'+':'')+r.toFixed(3)+'%'}
 // ক্যানভাসের লেখা: সংখ্যা নয়, শুধু ক্রস হয়েছে কি না আর
 // কোন দিকে ক্রস হয়েছে।
function fmtCanvasDMA(side){return side>0?'▲ক্রস':side<0?'▼ক্রস':'✕নেই'}
function newLog(){return{total:newCounter(),greenDown:newCounter(),redUp:newCounter(),signals:0,mtg:0,pending:null,last:null,values:[],skipped:0}}
function loadDB(m,tf){
 let ck=tf+':'+m;
 if(DBS[ck])return DBS[ck];
 let db;try{db=JSON.parse(localStorage.getItem(key(m,tf)))}catch(_){}
 if(!db||!db.total||!db.greenDown||!db.redUp){db=newLog();
  try{localStorage.setItem(key(m,tf),JSON.stringify(db))}catch(_){}}
 if(!Array.isArray(db.values))db.values=[];
 if(db.skipped==null)db.skipped=0;
 if(db.mtg==null)db.mtg=0;
 DBS[ck]=db;return db}
function saveDB(m,tf){try{localStorage.setItem(key(m,tf),JSON.stringify(DBS[tf+':'+m]))}catch(_){}}
function dataKey(m){return 'q15data:'+m}
function loadData(m){
 if(DATA[m])return DATA[m];
 let a;try{a=JSON.parse(localStorage.getItem(dataKey(m)))}catch(_){}
 if(!Array.isArray(a))a=[];
 DATA[m]=a;return a}
function saveData(m){try{localStorage.setItem(dataKey(m),JSON.stringify(DATA[m]||[]))}catch(_){}}
function colWord(c){return c>0?'green':c<0?'red':'doji'}
function collectorAdd(m,cur,close,closeCol){
 let seq=(cur.sec||[]).map(x=>x||'.').join('');
 let g=0,r=0,dj=0,un=0,changes=0,prev='';
 for(let ch of seq){
  if(ch=='G')g++;else if(ch=='R')r++;else if(ch=='D')dj++;else un++;
  if((ch=='G'||ch=='R')){if(prev&&prev!=ch)changes++;prev=ch}}
 let seen=seq.replace(/[.D]/g,'');
 let rec={t:cur.ct,pair:m,green:g,red:r,doji:dj,unknown:un,sampled:60-un,
  changes:changes,first:seen?colWord(seen[0]=='G'?1:-1):'doji',
  last:seen?colWord(seen[seen.length-1]=='G'?1:-1):'doji',
  final:colWord(closeCol),next:null,open:cur.open,close:close,seq:seq};
 let a=loadData(m);
 let prevRec=a[a.length-1];
 if(prevRec&&prevRec.t==cur.ct-60&&prevRec.next==null)prevRec.next=rec.final;
 if(prevRec&&prevRec.t==cur.ct)a[a.length-1]=rec;else a.push(rec);
 if(a.length>DATACAP)a.splice(0,a.length-DATACAP);
 saveData(m);return rec}
function exportCSV(m){
 let rows=[['start_iso','pair','green_sec','red_sec','doji_sec','unknown_sec','sampled_sec','changes','first','last','final','next','open','close','seq60']];
 loadData(m).forEach(x=>rows.push([new Date(x.t*1000).toISOString(),x.pair,x.green,x.red,x.doji,x.unknown,x.sampled,x.changes,x.first,x.last,x.final,x.next||'',x.open,x.close,x.seq]));
 return rows.map(r=>r.join(',')).join('\n')}
function exportJSON(m){return JSON.stringify(loadData(m),null,1)}
function candlesFrom(points,tf){let by={};
 points.forEach(p=>{let t=p.time>1e11?p.time/1000:+p.time,v=+p.value;
  if(!isFinite(t+v)||v<=0)return;
  let kk=F(t/tf)*tf,c=by[kk]||(by[kk]={time:kk,o:v,c:v,h:v,l:v,ot:t,ct2:t});
  if(t<c.ot){c.ot=t;c.o=v} if(t>=c.ct2){c.ct2=t;c.c=v}
  if(v>c.h)c.h=v; if(v<c.l)c.l=v});
 return by}
// ডাবল MA ক্রস (SMA5 × SMA20) রিসেট: শুধু ওই ক্যান্ডেলের প্রতি
// সেকেন্ডের দাম-নমুনা। ক্রস ধরা শুরু শুধু ধীর MA পূর্ণ ২০ নমুনা
// হওয়ার পর থেকে (i>=19); তার আগের আংশিক গড়ে ক্রস গোনা হয়
// না — আগের সংস্করণে ওই কারণেই প্রায় প্রত্যেক ক্যান্ডেলে ক্রস
// দেখাত। পূর্ণ হওয়ার মুহূর্তে দ্রুত উপরে/নিচে থাকাটা শুধু
// শুরুর অবস্থা, ক্রস নয়। তারপর দ্রুত ধীরকে নিচ→উপরে ক্রস
// করে দূরত্ব অন্তত 0.003% (ছোট সংখ্যায় 3) হলে side=+1,
// উপর→নিচে ক্রস করে দূরত্ব অন্তত 0.003% হলে side=-1; এর
// কম দূরত্বের ছোট নড়াচড়া ক্রস নয়। ক্রস না হলে side=0।
// একাধিক ক্রসে শেষটা। মান=(দ্রুত−ধীর)/ধীর×100 (%);
// অন্তত ২০ নমুনা লাগবে।
function dmaValue(samples,close){
 let a=sampleList(samples);
 if(close!=null&&isFinite(close)&&a.length)a=a.slice(0,-1).concat([close]);
 if(a.length<20)return null;
 let cross=0,crossAt=-1,state=0,fast=null,slow=null;
 for(let i=19;i<a.length;i++){
  let f=0,sl=0;
  for(let j=i-4;j<=i;j++)f+=a[j];f/=5;
  for(let j=i-19;j<=i;j++)sl+=a[j];sl/=20;
  fast=f;slow=sl;
  let gapPct=(f-sl)/sl*100;
  if(state==0){
   if(gapPct>=0.003)state=1;else if(gapPct<=-0.003)state=-1;
  }else if(state<0&&gapPct>=0.003){cross=1;crossAt=i;state=1}
  else if(state>0&&gapPct<=-0.003){cross=-1;crossAt=i;state=-1}
 }
 if(!isFinite(fast+slow)||slow<=0)return null;
 let distPct=(fast-slow)/slow*100;
 return{value:distPct,fast:fast,slow:slow,side:cross,crossAt:crossAt,price:a[a.length-1]}}
function sampleList(samples){return (samples||[]).filter(v=>v!=null&&isFinite(v))}
function intraDMA(cur,close){
 if(!cur)return null;
 return dmaValue(cur.samples,close)}
function sortedCandles(by,uptoCt){
 return Object.values(by).filter(c=>c.time<uptoCt).sort((a,b)=>a.time-b.time)}
function processTF(m,tf,estNow,price,points){
 let ct=F(estNow/tf)*tf,age=estNow-ct,db=loadDB(m,tf);
 // পেয়ার বদলে/রিলোডে ফিরে ট্রেডের ক্যান্ডেল পেরিয়ে গেলে পুরনো
 // সিগনাল দেখানো/গোনা হবে না।
 if(db.pending&&db.pending.tradeCt<ct-tf){db.pending=null;saveDB(m,tf)}
 let by=candlesFrom(points,tf);
 let cur=CURC[tf];
 if(!cur||cur.ct!=ct){
  if(cur&&cur.ct<ct){
   let c=by[cur.ct],close=c?c.c:cur.lastPrice,closeCol=sign(close-cur.open);
   if(tf==60&&cur.full)collectorAdd(m,cur,close,closeCol);
   LASTCOL[tf].push(closeCol);if(LASTCOL[tf].length>4)LASTCOL[tf].shift();
   // আগের সিগনালের বিচার: এই শেষ হওয়া ক্যান্ডেলটাই ট্রেডের ক্যান্ডেল।
   // ধাপ১ হারলে একই দিকে পরের ক্যান্ডেলে 1-step MTG, আর সেই
   // ক্যান্ডেল থেকে নতুন (উল্টো) সিগনাল নেওয়া হয় না।
   let suppressNew=false;
   if(db.pending&&db.pending.tradeCt==cur.ct){
    let p=db.pending;
    let ve=db.values.find(x=>x.ct==p.ct);if(ve&&p.step==1)ve.nextCol=closeCol;
    if(closeCol==0){ // doji: বাদ, সাইকেল বাতিল
     db.total.excl++;if(db[p.kind])db[p.kind].excl++;
     db.last={ct:p.ct,distPct:p.distPct,side:p.side,col:p.col,
      dir:p.dir,kind:p.kind,step:p.step,nextCol:closeCol};
     db.pending=null;
    }else if(closeCol==p.dir){ // জয়, যে ধাপেই হোক
     addCycle(db.total,p.step);addCycle(db[p.kind],p.step);
     db.last={ct:p.ct,distPct:p.distPct,side:p.side,col:p.col,
      dir:p.dir,kind:p.kind,step:p.step,nextCol:closeCol};
     db.pending=null;
    }else if(p.step==1){ // হার → MTG একই দিকে পরের ক্যান্ডেলে
     p.step=2;p.tradeCt=cur.ct+tf;db.mtg++;suppressNew=true;
    }else{ // MTG-ও হার, সাইকেল শেষ
     addCycle(db.total,0);addCycle(db[p.kind],0);
     db.last={ct:p.ct,distPct:p.distPct,side:p.side,col:p.col,
      dir:p.dir,kind:p.kind,step:p.step,nextCol:closeCol};
     db.pending=null;
    }
    saveDB(m,tf);
   }else if(db.pending&&db.pending.tradeCt<cur.ct){
    db.pending=null;saveDB(m,tf); // ফাঁক পড়েছে, বাতিল
   }
   // এই শেষ হওয়া ক্যান্ডেল নতুন সিগনাল দেবে কি না: চূড়ান্ত ডাবল MA ক্রস
   // শুধু এই ক্যান্ডেলের সেকেন্ড-নমুনা দিয়ে (▲ ধনাত্মক / ▼ ঋণাত্মক),
   // সিগনাল শুধু মিসম্যাচে।
   if(cur.full){
    let n=sampleList(cur.samples).length,ind=intraDMA(cur,close);
    if(ind!=null&&n>=Math.ceil(tf*0.8)){
     let side=sideOf(ind);
     db.values.push({ct:cur.ct,distPct:ind.value,fast:ind.fast,slow:ind.slow,crossAt:ind.crossAt,side:side,
      col:closeCol,nextCol:null,samples:n,o:cur.open,c:close,h:cur.hi,l:cur.lo});
     if(db.values.length>200)db.values=db.values.slice(-200);
     let mm=suppressNew?null:mismatchKind(closeCol,side);
     if(mm){db.pending={ct:cur.ct,tradeCt:cur.ct+tf,distPct:ind.value,fast:ind.fast,slow:ind.slow,crossAt:ind.crossAt,
       side:side,col:closeCol,dir:mm.dir,
       kind:mm.kind,step:1,samples:n};db.signals++}
     saveDB(m,tf);
    }else{db.skipped++;saveDB(m,tf)}
   }
  }
  let c=by[ct],open=c?c.o:price;
  let full=ct>=(SESS[tf]||0)&&age<=tf*0.1;
  cur=CURC[tf]={ct:ct,open:open,hi:price,lo:price,full:full,lastPrice:price,sec:Array(60).fill(''),samples:Array(tf).fill(null)};
 }
 cur.lastPrice=price;if(price>cur.hi)cur.hi=price;if(price<cur.lo)cur.lo=price;
 let col=sign(price-cur.open);
 if(cur.full){
  let idx=Z(59,A(0,F(age/tf*60)));
  cur.sec[idx]=col>0?'G':col<0?'R':'D';
  // প্রতি সেকেন্ডে একটা নমুনা: ওই সেকেন্ডে শেষ দেখা দামটাই থাকে
  cur.samples[Z(tf-1,A(0,F(age)))]=price;
 }
 // লাইভ ডাবল MA: শুধু চলতি ক্যান্ডেলের সেকেন্ড-নমুনা
 let liveDMA=cur.full?intraDMA(cur):null;
 let sampleCount=sampleList(cur.samples).length;
 let lastMAs=db.values.slice(-10).reverse();
 return{cur:cur,age:age,col:col,db:db,now:estNow,liveDMA:liveDMA,price:price,
  lastMAs:lastMAs,sampleCount:sampleCount};
}
function parseTF(v){if(v==null)return 0;
 if(typeof v=='number'){if(v==60||v==1)return 60;if(v==300||v==5)return 300;return 0}
 let s=String(v).trim().toLowerCase();
 if(s=='60'||s=='1'||s=='1m'||s=='m1'||s=='1min'||s=='60s')return 60;
 if(s=='300'||s=='5'||s=='5m'||s=='m5'||s=='5min'||s=='300s')return 300;return 0}
function findTF(o,depth){if(!o||typeof o!='object'||depth<0)return 0;
 for(let k of Object.keys(o)){
  if(/period|interval|timeframe|time_frame|resolution|candle/i.test(k)){
   let v=parseTF(o[k]);if(v)return v;
   if(o[k]&&typeof o[k]=='object'){v=findTF(o[k],depth-1);if(v)return v}}}
 if(depth>0)for(let k of Object.keys(o)){
  if(o[k]&&typeof o[k]=='object'&&!Array.isArray(o[k])){
   let v=findTF(o[k],depth-1);if(v)return v}}
 return 0}
function G(){let r=D.querySelector('#graph');if(!r)return;
 for(let e of[r,...r.querySelectorAll('*')]){
  for(let k of Object.keys(e)){
   if(k.startsWith('__react')){
    for(let f=e[k];f;f=f.return){
     Y=f.memoizedProps?.symbol||Y;
     PF=findTF(f.memoizedProps,1)||PF;
     for(let h=f.memoizedState;h;h=h.next){
      let v=h.memoizedState,s=v?.[1]?.[0];
      if(s?.getState)return s;
      if(v?.getState)return v}}}}}}
function E(msg){BIG.textContent=msg;BIG.style.color='#f66';INFO.textContent='ডাটা পাওয়া যাচ্ছে না, Quotex চার্ট খোলা আছে কি না দেখো'}
function drawCandles(st){
 let cv=el('qdmcanvas');if(!cv||!cv.getContext)return;
 let x=cv.getContext('2d'),W=cv.width,H=cv.height;
 x.fillStyle='#000';x.fillRect(0,0,W,H);
 // পুরনো কোডের আঁকার ধরন হুবহু, শুধু ১৫টা শেষ + LIVE (১৬ ঘর)।
 let vals=st.db.values.slice(-15).map(v=>({o:v.o,c:v.c,h:v.h,l:v.l,distPct:v.distPct,side:v.side}));
 vals.push({o:st.cur.open,c:st.price,h:st.cur.hi,l:st.cur.lo,distPct:st.liveDMA?st.liveDMA.value:null,side:st.liveDMA?sideOf(st.liveDMA):0,live:1});
 vals=vals.filter(v=>isFinite(v.o)&&isFinite(v.c));
 if(!vals.length)return;
 let hi=Math.max(...vals.map(v=>v.h??Math.max(v.o,v.c))),lo=Math.min(...vals.map(v=>v.l??Math.min(v.o,v.c)));
 let pad=(hi-lo)*0.15||hi*0.001||1;hi+=pad;lo-=pad;
 let cw=W/16,bw=cw*0.55,top=34,bot=H-34;
 let Y=v=>top+(hi-v)/(hi-lo)*(bot-top);
 x.font='bold 21px Arial';x.textAlign='center';
 vals.forEach((v,i)=>{
  let cx=W-cw*(vals.length-i)+cw/2,up=v.c>=v.o,col=up?'#0c6':'#e33';
  x.strokeStyle=col;x.lineWidth=3;x.beginPath();
  x.moveTo(cx,Y(v.h??Math.max(v.o,v.c)));x.lineTo(cx,Y(v.l??Math.min(v.o,v.c)));x.stroke();
  let y1=Y(Math.max(v.o,v.c)),y2=Y(Math.min(v.o,v.c));
  x.fillStyle=col;x.fillRect(cx-bw/2,y1,bw,Math.max(5,y2-y1));
  if(v.distPct!=null&&isFinite(v.distPct)){
   x.fillStyle=v.side>0?'#0f0':v.side<0?'#f66':'#ffeb3b';
   x.font='900 23px Arial';
   let ty=up?Math.min(H-6,y2+34):Math.max(28,y1-12);
   let label=fmtCanvasDMA(v.side);
   x.strokeStyle='#000';x.lineWidth=4;x.strokeText(label,cx,ty);
   x.fillText(label,cx,ty);
   x.font='bold 21px Arial';
  }
  if(v.live){x.fillStyle='#4fc3f7';x.fillText('LIVE',cx,24)}
 });
}
function render(m,tf,price,st){
 let db=st.db,cur=st.cur,ind=st.liveDMA;
 HEAD.textContent=m+' · ডাবল MA '+(tf==300?'5m':'1m');
 [BA,B1,B5].forEach((b,i)=>{let on=(i==0&&!MAN)||(i==1&&MAN==60)||(i==2&&MAN==300);
  b.style.background=on?'lime':'#222';b.style.color=on?'#000':'#fff'});
 if(db.pending){
  let up=db.pending.dir>0;
  BIG.textContent=(db.pending.step==2?'MTG ':'')+(up?'UP ↑':'DOWN ↓');
  BIG.style.fontSize=db.pending.step==2?'42px':'54px';
  BIG.style.color=up?'#0f0':'#f44';
  minB.textContent=up?'↑':'↓';minB.style.fontSize='20px';minB.style.background=up?'#063':'#600';
 }else{
  BIG.textContent='WAIT';BIG.style.fontSize='54px';BIG.style.color='#ffeb3b';
  minB.textContent=ind?(sideOf(ind)>0?'▲':sideOf(ind)<0?'▼':'='):'•';minB.style.fontSize='20px';
  minB.style.background='#333';
 }
 // ক্যান্ডেল টাইমার: timeframe অনুযায়ী বাকি সময়, বড় করে।
 let remain=tf-st.age;
 TIMER.textContent=fmtTimer(remain);
 TIMER.style.color=remain<=5?'#f44':'#ffeb3b';
 TIMER.style.borderColor=remain<=5?'#f44':'#ffeb3b';
 drawCandles(st);
 // আগের বড় ড্যাশবোর্ড: শুধু সিগনাল, টাইমার, ক্যানভাস আর সংখ্যায়
 // কাউন্টার/MTG টাকা। ক্রম ও ইতিহাস প্যানেলে নয়, রিপোর্টে পুরো।
 INFO.textContent=cur.full?'':'পরের পুরো ক্যান্ডেল থেকে গণনা';
 let pct=c=>c.t?Math.round(c.w/c.t*100)+'%':'—';
 COUNT.innerHTML=
  '<b>মোট '+db.total.w+'/'+db.total.t+' '+pct(db.total)+'</b> · ১ম '+db.total.firstW+'/'+db.total.firstT+' · MTG '+fmtU(db.total.mtgMoney)+
  '<br>সবুজ▼→UP '+db.greenDown.w+'/'+db.greenDown.t+' '+pct(db.greenDown)+' · MTG '+fmtU(db.greenDown.mtgMoney)+
  '<br>লাল▲→DOWN '+db.redUp.w+'/'+db.redUp.t+' '+pct(db.redUp)+' · MTG '+fmtU(db.redUp.mtgMoney);
}
function processQuote(m,a,price,history){
 NOW=a;
 if(SYM!=m){SYM=m;L=[];K='';LASTA=0;SESS={};CURC={60:null,300:null};LASTCOL={60:[],300:[]}}
 if(!SESS[60]){SESS[60]=F(a/60)*60+60;SESS[300]=F(a/300)*300+300}
 let k=a+'_'+price;
 if(k!=K&&a>=LASTA){K=k;LASTA=a;REALQ=Date.now()/1000;
  L.push({time:a,value:price});if(L.length>20000)L=L.slice(-10000)}
 // টাইমার সার্ভারের কোট-সময় থেকে: শেষ কোট পাওয়ার পর যত সময়
 // গেছে যোগ করে বর্তমান ক্যান্ডেল-সময়, তাই কোট থামলেও টাইমার
 // timeframe অনুযায়ী ঠিকমতো কমতে থাকে।
 let estNow=a+A(0,Date.now()/1000-(REALQ||Date.now()/1000)),
  points=(history||[]).concat(L),st=null;
 NOW=estNow;
 [60,300].forEach(f=>{let r=processTF(m,f,estNow,price,points);if(f==TF)st=r});
 render(m,TF,price,st);
}
let n=0;
function U(){try{
 if(++n%4<1||!S)S=G()||S;if(!S)return E('NO STORE');
 let t=S.getState(),g=t.chartSettings.chartById.graph,
  h=Array.isArray(g.historyPoints)?g.historyPoints:[],
  quotes=(t.quotes&&t.quotes.quoteBySymbol)||{},
  cand=[g.symbol,Y].filter(Boolean),m='',q=null;
 // চার্টের symbol-ই আগে; পুরনো React props-এর symbol থাকলে সেটা
 // পরে। নামের ধরন আলাদা হলেও (USD/COP, USDCOP_otc) মিলিয়ে নেওয়া।
 let norm=v=>String(v||'').toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/OTC$/,'');
 for(let c of cand){if(quotes[c]){m=c;q=quotes[c];break}}
 if(!q)for(let c of cand){let k=Object.keys(quotes).find(k=>norm(k)==norm(c));
  if(k){m=k;q=quotes[k];break}}
 if(!m)m=cand[0]||'';
 if(!q&&h.length){let last=h[h.length-1];
  if(last&&isFinite(+last.time)&&isFinite(+last.value))q={time:last.time,price:last.value}}
 if(!m||!q)return E('NO DATA');
 TF=MAN||findTF(g,2)||findTF(t.chartSettings,2)||PF||60;
 let a=q.time>1e11?q.time/1000:+q.time,price=+q.price;
 if(!isFinite(a+price)||price<=0)return E('NO DATA');
 processQuote(m,a,price,h);
}catch(e){E('ভুল: '+e.message)}}
BA.onclick=()=>{MAN=0;U()};B1.onclick=()=>{MAN=60;TF=60;U()};B5.onclick=()=>{MAN=300;TF=300;U()};
el('qdmreset').onclick=()=>{
 if(!confirm('এই পেয়ার ও timeframe-এর ডাবল MA হিসাব মুছে ফ্রেশ শুরু হবে। ডাটা কালেক্টর মুছবে না। নিশ্চিত?'))return;
 DBS[TF+':'+SYM]=newLog();saveDB(SYM,TF);
 if(CURC[TF])CURC[TF].full=0;
 U()};
function line(name,c){
 return name+': সাইকেল '+fc(c)+' · প্রথম চেষ্টা '+c.firstW+'/'+c.firstT+
 (c.firstT?' ('+Math.round(c.firstW/c.firstT*100)+'%)':'')+
 ' · ধাপ১ জয় '+c.step1W+' · MTG জয় '+c.step2W+' · পুরো হার '+c.fullL+
 ' ক্রম['+(c.seq||'—')+'] ফ্ল্যাট '+fmtU(c.flat)+
 ' · 1-step MTG '+fmtU(c.mtgMoney)+' ইউনিট @90%'+
 (c.excl?' · বাদ '+c.excl:'')}
function report(){
 let tf=TF,db=loadDB(SYM,tf),cur=CURC[tf];
 return 'ডাবল MA রিপোর্ট · '+new Date().toLocaleString()+
 '\nপেয়ার: '+SYM+' · timeframe: '+(tf==300?'5m':'1m')+
 '\nনিয়ম: একই ক্যান্ডেলের ভেতরে ডাবল MA শূন্য থেকে রিসেট, প্রতি সেকেন্ডের দাম নমুনা ধরে দ্রুত SMA(5) ও ধীর SMA(20); ক্রস ধরা শুরু ধীর MA পূর্ণ ২০ নমুনা হওয়ার পর থেকে, পূর্ণ হওয়ার মুহূর্তের অবস্থা ক্রস নয়, আর ক্রসের পর দুই MA-এর দূরত্ব অন্তত 0.003% না হলে ক্রস গোনা হয় না; দ্রুত ধীরকে নিচ থেকে উপরে ক্রস করলে ▲ সবুজ, উপর থেকে নিচে ক্রস করলে ▼ লাল, ক্রস না হলে = নিরপেক্ষ, একাধিক ক্রসে শেষ ক্রসের দিক; প্রত্যেক ক্যান্ডেলের গায়ে সংখ্যা নয়, শুধু ▲ক্রস/▼ক্রস/✕নেই লেখা প্রিন্ট। সিগনাল শুধু মিসম্যাচে: সবুজ ক্যান্ডেলে ▼ → পরের UP; লাল ক্যান্ডেলে ▲ → পরের DOWN; মিলে গেলে বা = হলে WAIT। হারলে পরের ক্যান্ডেলে একই দিকে 1-step MTG (স্টেক ২), MTG চলাকালে উল্টো নতুন সিগনাল নয়। জয়/হার ট্রেডের ক্যান্ডেলের রঙে, doji বাদ। সিগনাল ক্যান্ডেল পুরো দেখা ও অন্তত 80% নমুনা থাকলেই গোনে। শুধু সিগনাল, অটো ট্রেড নয়।'+
 '\nএখন: বয়স '+(cur?F(NOW-cur.ct):'—')+'সে · শেষ হতে '+(cur?Math.max(0,Math.ceil(tf-(NOW-cur.ct))):'—')+'সে'+
 (db.pending?' · সিগনাল '+(db.pending.step==2?'MTG ':'')+(db.pending.dir>0?'UP ↑':'DOWN ↓')+' ধাপ '+db.pending.step+'/2 আগের ক্যান্ডেল '+colName(db.pending.col)+' '+sideName(db.pending.side):' · সিগনাল নেই (WAIT)')+
 '\nশেষ ক্যান্ডেলের রঙ: '+(LASTCOL[tf].map(colName).join(' · ')||'—')+
 '\nমোট সিগনাল '+db.signals+' · MTG '+db.mtg+(db.skipped?' · নমুনা কমে বাদ '+db.skipped:'')+
 '\nশেষ ক্যান্ডেলের ক্রস → পরের ক্যান্ডেল: '+(db.values.slice(-10).map(x=>colName(x.col)+' '+(x.side>0?'▲ উপরে ক্রস ':x.side<0?'▼ নিচে ক্রস ':'= ক্রস নেই ')+'→'+(x.nextCol==null?'বাকি':colName(x.nextCol))).join(' · ')||'—')+
 '\n'+line('১) সব মিসম্যাচ',db.total)+
 '\n'+line('২) সবুজ ক্যান্ডেল ▼ → UP',db.greenDown)+
 '\n'+line('৩) লাল ক্যান্ডেল ▲ → DOWN',db.redUp)+
 '\nডাটা জমেছে '+loadData(SYM).length+' ক্যান্ডেল (এই পেয়ারের কালেক্টর; পেয়ার বদলে ফিরে এলে আগের হিসাব থেকেই শুরু)'+
 '\nলক্ষ্য প্রতি কাউন্টারে ২০০ সিগনাল: 118+ জয় শক্ত ইঙ্গিত, 106–117 প্রমাণ নয়, 105 বা কম বাদ। ব্রেক-ইভেন 90% পেআউটে 52.6%। ডেমো টেস্ট, প্রমাণিত নয়।'}
async function copyText(txt,btn,label){
 try{await navigator.clipboard.writeText(txt)}
 catch(_){let ta=D.createElement('textarea');ta.value=txt;D.body.appendChild(ta);
  ta.select();try{D.execCommand('copy')}catch(__){}ta.remove()}
 btn.textContent='কপি হয়েছে ✓';setTimeout(()=>btn.textContent=label,1500)}
el('qdmcopy').onclick=()=>copyText(report(),el('qdmcopy'),'রিপোর্ট কপি');
el('qdmcsv').onclick=()=>copyText(exportCSV(SYM),el('qdmcsv'),'CSV');
el('qdmjson').onclick=()=>copyText(exportJSON(SYM),el('qdmjson'),'JSON');
function clampPanel(x,y,w,h){
 return{x:A(-w+60,Z(innerWidth-60,x)),y:A(-h+46,Z(innerHeight-46,y))}}
function makeDrag(elm,onTap){
 let sx=0,sy=0,ox=0,oy=0,drag=0,moved=0;
 elm.addEventListener('pointerdown',e=>{
  if(e.target.closest&&e.target.closest('button'))return;
  drag=1;moved=0;sx=e.clientX;sy=e.clientY;
  let r=elm.getBoundingClientRect();ox=r.left;oy=r.top;
  try{elm.setPointerCapture(e.pointerId)}catch(_){}});
 elm.addEventListener('pointermove',e=>{
  if(!drag)return;
  let dx=e.clientX-sx,dy=e.clientY-sy;
  if(Math.abs(dx)+Math.abs(dy)>6)moved=1;
  if(!moved)return;
  let r=elm.getBoundingClientRect(),p=clampPanel(ox+dx,oy+dy,r.width,r.height);
  elm.style.left=p.x+'px';elm.style.top=p.y+'px';elm.style.right='auto';
  try{localStorage.setItem('qdmapos:'+elm.id,JSON.stringify(p))}catch(_){}});
 elm.addEventListener('pointerup',()=>{drag=0;if(!moved&&onTap)onTap()});
 elm.addEventListener('pointercancel',()=>{drag=0});
 try{let p=JSON.parse(localStorage.getItem('qdmapos:'+elm.id));
  if(p){elm.style.left=p.x+'px';elm.style.top=p.y+'px';elm.style.right='auto'}}catch(_){}}
makeDrag(d,null);
makeDrag(minB,()=>{minB.style.display='none';d.style.display='block'});
el('qdmmin').onclick=()=>{d.style.display='none';minB.style.display='flex'};
window.__qdma={processQuote,report,money1,clampPanel,dmaValue,intraDMA,sideOf,sideName,fmtDMA,fmtCanvasDMA,drawCandles,sampleList,mismatchKind,fmtTimer,addCycle,newCounter,
 getData:m=>loadData(m),exportCSV,exportJSON,
 getDB:(m,tf)=>loadDB(m,tf),setTF:tf=>{TF=tf;MAN=tf},
 getCur:tf=>CURC[tf]};
U();setInterval(U,500);
}catch(e){try{let x=document.createElement('div');x.id='qdma';x.style.cssText='position:fixed;top:8px;left:4px;z-index:99999;background:#300;color:#fff;border:2px solid red;border-radius:10px;font:16px Arial;width:94vw;max-width:440px;padding:12px;box-sizing:border-box';x.textContent='ডাবল MA প্যানেল এরর: '+e.message;document.body.appendChild(x)}catch(_){alert('ডাবল MA: '+e.message)}}})();
