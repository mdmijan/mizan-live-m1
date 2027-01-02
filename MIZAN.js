// MIZAN.js — Epic স্টাইল বডির মাপ প্যানেল (2027-01-02)
// ছবির মতো প্রত্যেক ক্যান্ডেলে বডির মাপ পয়েন্টে লেখা —
// সবুজ ক্যান্ডেলে উপরে সবুজ, লাল ক্যান্ডেলে নিচে লাল, বড়
// extra-bold ফন্টে। বডি = |ক্লোজ - ওপেন|, ১ পয়েন্ট = দামের
// শেষ দশমিক ঘর (যেমন EUR/USD 1.16364 থেকে 1.16704 হলে
// বডি 0.00340 = 340 পয়েন্ট, লেখা থাকবে 340)। ইতিহাসের
// ক্যান্ডেলের বডিও আসল ওপেন/ক্লোজ থেকে, sampled নয়।
// সঙ্গে MA রিবন (SMA 5,8,11,14,17,20 ক্যান্ডেল ক্লোজে) আর
// শেষ ১৫ ক্যান্ডেলের সাপোর্ট (সবুজ) / রেজিস্ট্যান্স (লাল) লাইন।
// সিগনাল মিসম্যাচে: সবুজ ক্যান্ডেল রিবনের (SMA20) নিচে বন্ধ
// ▼ -> পরের UP; লাল ক্যান্ডেল রিবনের উপরে বন্ধ ▲ -> পরের
// DOWN; মিলে গেলে WAIT। হারলে 1-step MTG, MTG চলাকালে উল্টো
// সিগনাল নয়। মোট/সবুজ▼/লাল▲ কাউন্টার, প্রথম চেষ্টা, ক্রম,
// ফ্ল্যাট ও MTG টাকা @90% রিপোর্টে। ফ্রেশ লগ
// qbodyepic-mismatch:<pair> (5m আলাদা), পেয়ার অনুযায়ী সংরক্ষিত।
// MIZAN.js-এ বসালে অনলাইনের Epic টিক প্যানেল বদলে যাবে (তার
// কাউন্ট নিজের লগে থাকবে, install-epic.html থেকে ফেরত বসানো
// যাবে); CYCLE.js-এর MA আলাদা থাকবে, ওখানে হাত দেবে না।
// কালেক্টর q15data চলবে। ভাইব্রেশন নেই, অটো ট্রেড নয়। ডেমো
// টেস্ট, প্রমাণিত নয়, লক্ষ্য প্রতি কাউন্টারে ২০০ সিগনাল।
(()=>{try{
let D=document,F=Math.floor,A=Math.max,Z=Math.min;
['qbepic','qbepicmin','qbepic','qbepicmin'].forEach(i=>D.getElementById(i)?.remove());
let d=D.createElement('div');d.id='qbepic';
d.style.cssText='position:fixed;top:8px;left:4px;z-index:99999;background:#000;color:#fff;border:2px solid #4fc3f7;border-radius:10px;font:15px Arial;touch-action:none;width:98vw;max-width:480px;padding:8px;box-sizing:border-box;user-select:none;-webkit-user-select:none';
d.innerHTML=
'<div style="display:flex;justify-content:space-between;align-items:center;gap:3px">'+
'<b id=qbehead style="font-size:16px;white-space:nowrap;overflow:hidden">MIZAN · Epic বডি</b>'+
'<span style="white-space:nowrap"><button id=qbeba>অটো</button> <button id=qbeb1>1m</button> <button id=qbeb5>5m</button> <button id=qbemin>—</button></span></div>'+
'<div style="display:flex;align-items:center;gap:5px;margin:4px 0">'+
'<div id=qbebig style="flex:1;text-align:center;font-size:54px;font-weight:bold;line-height:1.1;color:#4fc3f7">WAIT</div>'+
'<div id=qbetimer style="min-width:92px;text-align:center;font-size:28px;font-weight:bold;line-height:1.1;color:#ffeb3b;border:2px solid #ffeb3b;border-radius:10px;padding:5px 4px">⏱ --</div></div>'+
'<canvas id=qbecanvas width=1013 height=620 style="width:100%;height:350px;background:#000;display:block"></canvas>'+
'<div id=qbepicnfo style="display:none"></div>'+
'<div id=qbecount style="font-size:17px;line-height:1.5;margin-top:6px;color:#cfc;white-space:nowrap"></div>'+
'<div style="display:flex;gap:3px;margin-top:4px;align-items:center"><button id=qbereset>রিসেট</button><span style="flex:1"></span><button id=qbecopy>রিপোর্ট কপি</button><button id=qbecsv>CSV</button><button id=qbejson>JSON</button></div>';
D.body.appendChild(d);
let el=id=>D.getElementById(id),HEAD=el('qbehead'),BIG=el('qbebig'),TIMER=el('qbetimer'),INFO=el('qbepicnfo'),COUNT=el('qbecount'),
 BA=el('qbeba'),B1=el('qbeb1'),B5=el('qbeb5');
[BA,B1,B5,el('qbemin'),el('qbereset'),el('qbecopy'),el('qbecsv'),el('qbejson')].forEach(b=>{b.style.cssText='font-size:14px;padding:5px 8px;border-radius:6px;border:1px solid #888;background:#222;color:#fff'});
let minB=D.createElement('div');minB.id='qbepicmin';minB.textContent='•';
minB.style.cssText='position:fixed;top:8px;right:8px;z-index:99999;width:54px;height:54px;border-radius:50%;background:#333;color:#fff;font:bold 20px Arial;display:none;align-items:center;justify-content:center;touch-action:none;user-select:none;-webkit-user-select:none;box-shadow:0 0 14px #4fc3f7;animation:qbepicpulse 1.2s infinite';
let sty=D.createElement('style');sty.textContent='@keyframes qbepicpulse{0%{transform:scale(1)}50%{transform:scale(1.12)}100%{transform:scale(1)}}';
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
function key(m,tf){return (tf==300?'qbodyepic-mismatch-5m:':'qbodyepic-mismatch:')+m}
function sideOf(ind){return ind?ind.side:0}
function sideName(side){return side>0?'রিবনের উপরে ▲':side<0?'রিবনের নিচে ▼':'রিবনে ='}
function fmtDMA(v){if(v==null||!isFinite(v))return '—';let r=Math.round(v*1000)/1000;return (r>0?'+':'')+r.toFixed(3)+'%'}
// বডির মাপ পয়েন্টে: |ক্লোজ-ওপেন| ভাগ ১ পয়েন্ট (দামের শেষ
// দশমিক ঘর)। দশমিক ঘর দেখা দামগুলো থেকে ধরা হয়, যাতে
// 1.16364 ধরনের দামে ৫ ঘর, 132.334 ধরনের দামে ৩ ঘর হয়।
function decimalsOf(vals){let dec=2;
 // দামের মাত্রা অনুযায়ী কমপক্ষে ঘর: 10-এর নিচে ৫ (EUR/USD),
 // 1000-এর নিচে ৩ (USD/BDT, USD/JPY), তার উপরে ২।
 let ref=vals.length?Math.abs(vals[vals.length-1].c||0):0;
 if(ref>0&&ref<10)dec=5;else if(ref<1000)dec=3;
 vals.forEach(v=>{[v.o,v.c,v.h,v.l].forEach(p=>{
  if(p==null||!isFinite(p))return;
  let t=(+p).toFixed(6).replace(/0+$/,'').replace(/\.$/,'');
  let d=t.includes('.')?t.split('.')[1].length:0;
  if(d>dec)dec=d})});
 return Math.min(6,dec)}
function bodyPts(o,c,dec){if(o==null||c==null||!isFinite(o+c))return null;
 return Math.round(Math.abs(c-o)*Math.pow(10,dec))}
function fmtBody(o,c,dec){let b=bodyPts(o,c,dec);return b==null?'':String(b)}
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
  let kk=F(t/tf)*tf,c=by[kk]||(by[kk]={time:kk,o:v,c:v,h:v,l:v,ot:t,ct2:t,n:0});c.n++;
  if(t<c.ot){c.ot=t;c.o=v} if(t>=c.ct2){c.ct2=t;c.c=v}
  if(v>c.h)c.h=v; if(v<c.l)c.l=v});
 return by}
// Epic রিবনের দিক: ক্লোজ SMA20 (আগের ১৯ ক্যান্ডেল ক্লোজ +
// এই ক্লোজ) উপরে ▲, নিচে ▼। অন্তত ২০ ক্যান্ডেল লাগবে।
function epicInd(by,ct,price){
 let cs=sortedCandles(by,ct).slice(-19).map(c=>c.c);
 if(cs.length<19||!isFinite(price))return null;
 let a=cs.concat([price]),sma=a.reduce((x,y)=>x+y,0)/20;
 if(!(sma>0))return null;
 return{value:(price-sma)/sma*100,side:sign(price-sma),sma:sma}}
function sampleList(samples){return (samples||[]).filter(v=>v!=null&&isFinite(v))}
function sortedCandles(by,uptoCt){
 return Object.values(by).filter(c=>c.time<uptoCt).sort((a,b)=>a.time-b.time)}
function processTF(m,tf,estNow,price,points,tickKey){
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
    let n=sampleList(cur.samples).length,ind=epicInd(by,cur.ct,close);
    if(ind!=null&&n>=Math.ceil(tf*0.8)){
     let side=sideOf(ind);
     db.values.push({ct:cur.ct,distPct:ind.value,sma:ind.sma,body:Math.abs(close-cur.open),side:side,
      col:closeCol,nextCol:null,samples:n,o:cur.open,c:close,h:cur.hi,l:cur.lo});
     if(db.values.length>200)db.values=db.values.slice(-200);
     let mm=suppressNew?null:mismatchKind(closeCol,side);
     if(mm){db.pending={ct:cur.ct,tradeCt:cur.ct+tf,distPct:ind.value,sma:ind.sma,body:Math.abs(close-cur.open),
       side:side,col:closeCol,dir:mm.dir,
       kind:mm.kind,step:1,samples:n};db.signals++}
     saveDB(m,tf);
    }else{db.skipped++;saveDB(m,tf)}
   }
  }
  let c=by[ct],open=c?c.o:price;
  let full=ct>=(SESS[tf]||0)&&age<=tf*0.1;
  cur=CURC[tf]={ct:ct,open:open,hi:price,lo:price,full:full,lastPrice:price,ticks:0,lastTick:'',sec:Array(60).fill(''),samples:Array(tf).fill(null)};
 }
 if(tickKey&&cur.lastTick!==tickKey){cur.lastTick=tickKey;cur.ticks=(cur.ticks||0)+1}
 cur.lastPrice=price;if(price>cur.hi)cur.hi=price;if(price<cur.lo)cur.lo=price;
 let col=sign(price-cur.open);
 if(cur.full){
  let idx=Z(59,A(0,F(age/tf*60)));
  cur.sec[idx]=col>0?'G':col<0?'R':'D';
  // প্রতি সেকেন্ডে একটা নমুনা: ওই সেকেন্ডে শেষ দেখা দামটাই থাকে
  cur.samples[Z(tf-1,A(0,F(age)))]=price;
 }
 // লাইভ ডাবল MA: শুধু চলতি ক্যান্ডেলের সেকেন্ড-নমুনা
 let liveDMA=epicInd(by,ct,price);
 let sampleCount=sampleList(cur.samples).length;
 let lastMAs=db.values.slice(-10).reverse();
 return{cur:cur,age:age,col:col,db:db,now:estNow,liveDMA:liveDMA,price:price,
  lastMAs:lastMAs,sampleCount:sampleCount,histAll:sortedCandles(by,ct).slice(-40)};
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
 let cv=el('qbecanvas');if(!cv||!cv.getContext)return;
 let x=cv.getContext('2d'),W=cv.width,H=cv.height;
 x.fillStyle='#000';x.fillRect(0,0,W,H);
 let hist=st.histAll||[],disp=hist.slice(-15);
 let vals=disp.map(c=>({ct:c.time,o:c.o,c:c.c,h:c.h,l:c.l}));
 vals.push({o:st.cur.open,c:st.price,h:st.cur.hi,l:st.cur.lo,live:1});
 vals=vals.filter(v=>isFinite(v.o)&&isFinite(v.c));
 if(!vals.length)return;
 let dec=decimalsOf(vals);
 let hi=Math.max(...vals.map(v=>v.h??Math.max(v.o,v.c))),lo=Math.min(...vals.map(v=>v.l??Math.min(v.o,v.c)));
 let pad=(hi-lo)*0.18||hi*0.001||1;hi+=pad;lo-=pad;
 let cw=W/16,bw=cw*0.55,top=118,bot=H-118;
 let Y=v=>top+(hi-v)/(hi-lo)*(bot-top);
 let cxOf=i=>W-cw*(vals.length-i)+cw/2;
 // সাপোর্ট / রেজিস্ট্যান্স: শেষ ১৫ ক্যান্ডেলের সর্বোচ্চ হাই ও সর্বনিম্ন লো
 if(disp.length){
  let res=Math.max(...disp.map(c=>c.h)),sup=Math.min(...disp.map(c=>c.l));
  x.lineWidth=3;x.textAlign='left';x.font='bold 24px Arial';
  x.strokeStyle='#e33';x.beginPath();x.moveTo(0,Y(res));x.lineTo(W,Y(res));x.stroke();
  x.fillStyle='#f66';x.fillText('রেজিস্ট্যান্স '+fmtP(res),8,Math.max(28,Y(res)-10));
  x.strokeStyle='#0c6';x.beginPath();x.moveTo(0,Y(sup));x.lineTo(W,Y(sup));x.stroke();
  x.fillStyle='#0f0';x.fillText('সাপোর্ট '+fmtP(sup),8,Math.min(H-10,Y(sup)+32));
 }
 // MA রিবন: SMA 5,8,11,14,17,20 ক্যান্ডেল ক্লোজে
 let closes=hist.map(c=>c.c).concat([st.price]);
 let startIdx=closes.length-vals.length;
 [5,8,11,14,17,20].forEach(p=>{
  x.beginPath();let started=false;
  vals.forEach((v,i)=>{
   let end=startIdx+i;if(end-p+1<0)return;
   let sma=0;for(let j=end-p+1;j<=end;j++)sma+=closes[j];sma/=p;
   let px=cxOf(i),py=Y(sma);
   if(!started){x.moveTo(px,py);started=true}else x.lineTo(px,py)});
  let upR=st.liveDMA&&st.liveDMA.side>=0;
  x.strokeStyle=upR?'rgba(0,255,120,0.55)':'rgba(255,60,60,0.55)';
  x.lineWidth=2;x.stroke()});
 x.textAlign='center';
 vals.forEach((v,i)=>{
  let cx=cxOf(i),up=v.c>=v.o,col=up?'#0f0':'#f22';
  x.strokeStyle=col;x.lineWidth=3;x.beginPath();
  x.moveTo(cx,Y(v.h??Math.max(v.o,v.c)));x.lineTo(cx,Y(v.l??Math.min(v.o,v.c)));x.stroke();
  let y1=Y(Math.max(v.o,v.c)),y2=Y(Math.min(v.o,v.c));
  x.fillStyle=col;x.fillRect(cx-bw/2,y1,bw,Math.max(5,y2-y1));
  {
   // মানের সংখ্যা বড় ও extra-bold, পেছনে কালো ছায়া-বাক্স;
   // পাশাপাশি ক্যান্ডেলের লেখা যাতে গায়ে না লাগে, একটা করে
   // বাদ দিয়ে লেখা এক ধাপ উপরে/নিচে সরানো (stagger)।
   x.font='900 58px "Arial Narrow",Arial,sans-serif';
   let label=fmtBody(v.o,v.c,dec),off=(i%2)*66;
   let ty=up?Math.max(60,Y(v.h??v.c)-24-off):Math.min(H-14,Y(v.l??v.c)+74+off);
   let tw=x.measureText(label).width;
   x.fillStyle='rgba(0,0,0,0.78)';
   x.fillRect(cx-tw/2-6,ty-54,tw+12,66);
   x.fillStyle=col;
   x.strokeStyle='#000';x.lineWidth=9;x.strokeText(label,cx,ty);
   x.fillText(label,cx,ty);
  }
  if(v.live){x.fillStyle='#4fc3f7';x.font='bold 26px Arial';x.fillText('LIVE',cx,32)}
 });
}
function render(m,tf,price,st){
 let db=st.db,cur=st.cur,ind=st.liveDMA;
 HEAD.textContent=m+' · Epic বডি '+(tf==300?'5m':'1m');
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
 [60,300].forEach(f=>{let r=processTF(m,f,estNow,price,points,a+'_'+price);if(f==TF)st=r});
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
el('qbereset').onclick=()=>{
 if(!confirm('এই পেয়ার ও timeframe-এর Epic বডি হিসাব মুছে ফ্রেশ শুরু হবে। ডাটা কালেক্টর মুছবে না। নিশ্চিত?'))return;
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
 return 'Epic বডি রিপোর্ট · '+new Date().toLocaleString()+
 '\nপেয়ার: '+SYM+' · timeframe: '+(tf==300?'5m':'1m')+
 '\nনিয়ম: প্রত্যেক ক্যান্ডেলে বডির মাপ পয়েন্টে (|ক্লোজ-ওপেন|, ১ পয়েন্ট = দামের শেষ দশমিক ঘর; যেমন 1.16364 থেকে 1.16704 = 340 পয়েন্ট), সবুজে উপরে সবুজ, লালে নিচে লাল, বড় ফন্টে; ইতিহাসের ক্যান্ডেলের বডিও আসল ওপেন/ক্লোজ থেকে। MA রিবন SMA 5,8,11,14,17,20; সাপোর্ট/রেজিস্ট্যান্স শেষ ১৫ ক্যান্ডেলের সর্বনিম্ন লো/সর্বোচ্চ হাই। সিগনাল মিসম্যাচে: সবুজ ক্যান্ডেল SMA20 রিবনের নিচে বন্ধ ▼ → পরের UP; লাল ক্যান্ডেল রিবনের উপরে বন্ধ ▲ → পরের DOWN; মিলে গেলে WAIT। হারলে 1-step MTG (স্টেক ২), MTG চলাকালে উল্টো সিগনাল নয়। জয়/হার ট্রেডের ক্যান্ডেলের রঙে, doji বাদ। শুধু সিগনাল, অটো ট্রেড নয়।'+
 '\nএখন: বয়স '+(cur?F(NOW-cur.ct):'—')+'সে · শেষ হতে '+(cur?Math.max(0,Math.ceil(tf-(NOW-cur.ct))):'—')+'সে'+
 (db.pending?' · সিগনাল '+(db.pending.step==2?'MTG ':'')+(db.pending.dir>0?'UP ↑':'DOWN ↓')+' ধাপ '+db.pending.step+'/2 আগের ক্যান্ডেল '+colName(db.pending.col)+' '+sideName(db.pending.side):' · সিগনাল নেই (WAIT)')+
 '\nশেষ ক্যান্ডেলের রঙ: '+(LASTCOL[tf].map(colName).join(' · ')||'—')+
 '\nমোট সিগনাল '+db.signals+' · MTG '+db.mtg+(db.skipped?' · নমুনা কমে বাদ '+db.skipped:'')+
 '\nশেষ ক্যান্ডেলের বডি (দামে) ও রিবন → পরের ক্যান্ডেল: '+(db.values.slice(-10).map(x=>colName(x.col)+' বডি '+(x.body!=null?x.body.toFixed(5):'—')+' '+(x.side>0?'▲ রিবনের উপরে ':x.side<0?'▼ রিবনের নিচে ':'= রিবনে ')+'→'+(x.nextCol==null?'বাকি':colName(x.nextCol))).join(' · ')||'—')+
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
el('qbecopy').onclick=()=>copyText(report(),el('qbecopy'),'রিপোর্ট কপি');
el('qbecsv').onclick=()=>copyText(exportCSV(SYM),el('qbecsv'),'CSV');
el('qbejson').onclick=()=>copyText(exportJSON(SYM),el('qbejson'),'JSON');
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
  try{localStorage.setItem('qbepicpos:'+elm.id,JSON.stringify(p))}catch(_){}});
 elm.addEventListener('pointerup',()=>{drag=0;if(!moved&&onTap)onTap()});
 elm.addEventListener('pointercancel',()=>{drag=0});
 try{let p=JSON.parse(localStorage.getItem('qbepicpos:'+elm.id));
  if(p){elm.style.left=p.x+'px';elm.style.top=p.y+'px';elm.style.right='auto'}}catch(_){}}
makeDrag(d,null);
makeDrag(minB,()=>{minB.style.display='none';d.style.display='block'});
el('qbemin').onclick=()=>{d.style.display='none';minB.style.display='flex'};
window.__qbepic={processQuote,report,money1,clampPanel,epicInd,sideOf,sideName,fmtDMA,fmtBody,bodyPts,decimalsOf,drawCandles,sampleList,mismatchKind,fmtTimer,addCycle,newCounter,
 getData:m=>loadData(m),exportCSV,exportJSON,
 getDB:(m,tf)=>loadDB(m,tf),setTF:tf=>{TF=tf;MAN=tf},
 getCur:tf=>CURC[tf]};
U();setInterval(U,500);
}catch(e){try{let x=document.createElement('div');x.id='qbepic';x.style.cssText='position:fixed;top:8px;left:4px;z-index:99999;background:#300;color:#fff;border:2px solid red;border-radius:10px;font:16px Arial;width:94vw;max-width:440px;padding:12px;box-sizing:border-box';x.textContent='Epic বডি প্যানেল এরর: '+e.message;document.body.appendChild(x)}catch(_){alert('Epic বডি: '+e.message)}}})();
