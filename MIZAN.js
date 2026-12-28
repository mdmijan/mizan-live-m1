// q15 — প্রথম ১৫ সেকেন্ডের রঙ মনিটর (2026-12-28)
// আগের সব বাদ। 1m: ১৫সে-তে ক্যান্ডেল সবুজ/লাল হলে শেষ রঙ একই কি না,
// এন্ট্রি দাম (১৫সে) থেকে শেষ দাম, পরের ক্যান্ডেলের রঙ ও পরের ক্যান্ডেলের
// শুরু থেকে শেষ দাম, আর ৪৫–৫০সে জানালায় রঙ ১৫সে-র মতো থাকে কি না।
// 5m-এ সময় আনুপাতিক: ৭৫সে, জানালা ২২৫–২৫০সে।
// আরও: শুরুর রঙ প্রথমবার উল্টাতে কত সেকেন্ড লাগল (বালতি: <=১৫, ১৬-৩০,
// ৩১-৪৫, ৪৬-৬০/উল্টায়নি; 5m-এ চার ভাগ আনুপাতিক) — বালতি অনুযায়ী শেষ
// রঙ ও পরের ক্যান্ডেলের রঙ; পরের ক্যান্ডেলে ১৫সে-তে ও উল্টানোর সেকেন্ডে
// একই রঙ থাকে কি না। ফ্রেশ লগ q15, পেয়ার/timeframe আলাদা। চালুর চলতি
// ক্যান্ডেল গোনা হয় না। শুধু মনিটর, অটো ট্রেড নয়। ডেমো টেস্ট, প্রমাণিত নয়।
// যোগ (2026-12-28): ৫সে ট্রেড পরীক্ষা — 45সে-তে এন্ট্রি, দিক 15সে-র রঙের
// দিকে, 50সে-র দামে বিচার (5m: 225সে→230সে)। পুরনো q15 লগ অক্ষত,
// এই কাউন্টার ফ্রেশ 0/0 থেকে। ক্রম ও ফ্ল্যাট/1-step MTG টাকা @90%।
// যোগ (2026-12-28): ডাটা কালেক্টর — টিক নয়, প্রতি সম্পূর্ণ 1m ক্যান্ডেলের
// প্রতি সেকেন্ডে ওপেনের তুলনায় ক্যান্ডেলের বাইরের রঙ (দাম ওপেনের উপরে
// সবুজ G, নিচে লাল R, সমান D, না দেখা সেকেন্ড '.'), সবুজ/লাল সেকেন্ড, রঙ বদলের
// সংখ্যা, প্রথম/শেষ/চূড়ান্ত রঙ, পরের ক্যান্ডেলের চূড়ান্ত রঙ (পরে বসে)।
// আলাদা লগ q15data:<pair>, সর্বোচ্চ ২০০০ ক্যান্ডেল, CSV/JSON কপি বোতাম।
// পুরনো q15 লগ অক্ষত; রিসেট কালেক্টরের ডাটা মোছে না।
// যোগ (2026-12-28): প্যানেলের উপরে বড় করে জমা ক্যান্ডেলের সংখ্যা ও
// লক্ষ্য ১০০-এর অগ্রগতি (কতটা জমেছে, কত বাকি)। লগের key বদলায়নি,
// পুরনো q15 ও কালেক্টর ডাটা দুটোই অক্ষত, রিসেট লাগবে না।
(()=>{try{
let D=document,F=Math.floor,A=Math.max,Z=Math.min;
['q15','q15min','qsh1','qsh1min','qsp','qtm','qspmin','qtmmin'].forEach(i=>D.getElementById(i)?.remove());
let d=D.createElement('div');d.id='q15';
d.style.cssText='position:fixed;top:8px;left:4px;z-index:99999;background:#000;color:#fff;border:2px solid #9fd8a8;border-radius:10px;font:14px Arial;touch-action:none;width:94vw;max-width:440px;padding:8px;box-sizing:border-box;user-select:none;-webkit-user-select:none';
d.innerHTML=
'<div style="display:flex;justify-content:space-between;align-items:center;gap:4px;flex-wrap:wrap">'+
'<b id=qhead style="font-size:15px">প্রথম ১৫সে মনিটর</b>'+
'<span><button id=qba>অটো</button> <button id=qb1>1m</button> <button id=qb5>5m</button></span>'+
'<span><button id=qmin>—</button> <button id=qreset>রিসেট</button> <button id=qcopy>রিপোর্ট কপি</button></span>'+
'<span><button id=qcsv>ডাটা CSV</button> <button id=qjson>ডাটা JSON</button></span></div>'+
'<div id=qbig style="text-align:center;font-size:40px;font-weight:bold;line-height:1.15;margin:6px 0;color:#ffeb3b">অপেক্ষা…</div>'+
'<div id=qprog style="text-align:center;font-size:19px;font-weight:bold;line-height:1.35;color:#ffeb3b;background:#222;border:1px solid #665;border-radius:8px;padding:5px 4px;margin:4px 0"></div>'+
'<div id=qinfo style="text-align:center;font-size:15px;line-height:1.45"></div>'+
'<div id=qcount style="font-size:14px;line-height:1.5;margin-top:6px;color:#cfc"></div>'+
'<div style="text-align:center;font-size:12px;color:#aaa;margin-top:4px">শুধু মনিটর, অটো ট্রেড নয় · ডেমো টেস্ট · প্রমাণিত নয় · লক্ষ্য প্রতিটা ২০০</div>';
D.body.appendChild(d);
let el=id=>D.getElementById(id),HEAD=el('qhead'),BIG=el('qbig'),PROG=el('qprog'),INFO=el('qinfo'),COUNT=el('qcount'),
 BA=el('qba'),B1=el('qb1'),B5=el('qb5');
[BA,B1,B5,el('qmin'),el('qreset'),el('qcopy'),el('qcsv'),el('qjson')].forEach(b=>{b.style.cssText='font-size:13px;padding:4px 7px;border-radius:6px;border:1px solid #888;background:#222;color:#fff'});
let minB=D.createElement('div');minB.id='q15min';minB.textContent='•';
minB.style.cssText='position:fixed;top:8px;right:8px;z-index:99999;width:54px;height:54px;border-radius:50%;background:#063;color:#fff;font:bold 26px Arial;display:none;align-items:center;justify-content:center;touch-action:none;user-select:none;-webkit-user-select:none;box-shadow:0 0 14px #0f0;animation:q15pulse 1.2s infinite';
let sty=D.createElement('style');sty.textContent='@keyframes q15pulse{0%{transform:scale(1)}50%{transform:scale(1.12)}100%{transform:scale(1)}}';
D.head.appendChild(sty);D.body.appendChild(minB);

let S=null,Y='',PF=0,MAN=0,TF=60,SYM='',NOW=0,LASTA=0,LASTPRICE=0,REALQ=0,K='';
let L=[],DBS={},SESS={},CURC={60:null,300:null},LASTCOL={60:[],300:[]},DATA={},DATACAP=2000,DATATARGET=100;
function snapT(tf){return tf/4}              // 15s / 75s
function winA(tf){return tf*0.75}            // 45s / 225s
function winB(tf){return tf*0.75+tf/12}      // 50s / 250s
function trade5A(tf){return winA(tf)}        // entry 45s / 225s
function trade5B(tf){return winA(tf)+5}      // outcome +5s: 50s / 230s
function bucketOf(age,tf){if(age==null)return 3;
 let q=tf/4;return age<=q?0:age<=2*q?1:age<=3*q?2:3}
function bucketName(b,tf){let q=tf/4;
 return ['≤'+q+'সে',(q+1)+'-'+(2*q)+'সে',(2*q+1)+'-'+(3*q)+'সে',(3*q+1)+'-'+tf+'সে/উল্টায়নি'][b]}
function colName(c){return c>0?'সবুজ':c<0?'লাল':'—'}
function fmtP(v){return v==null||!isFinite(v)?'—':String(+v)}
function fmtU(v){return (v>0?'+':'')+v.toFixed(2)}
function sign(v){return v>0?1:v<0?-1:0}
function newCounter(){return{w:0,t:0,seq:'',excl:0}}
function addC(c,r){if(r==0){c.excl++;return}c.t++;c.seq+=r>0?'W':'L';
 if(c.seq.length>600)c.seq=c.seq.slice(-600);if(r>0)c.w++}
function money1(seq){let flat=0,mtg=0,stake=1,w=0,l=0;
 for(let ch of seq||''){if(ch=='W'){w++;flat+=0.9;mtg+=stake*0.9;stake=1}
  else if(ch=='L'){l++;flat-=1;mtg-=stake;stake=stake==1?2:1}}
 return{flat:flat,mtg:mtg,w:w,l:l,pending:!!seq&&seq.endsWith('L')}}
function fc(c){return c.w+'/'+c.t+(c.t?' ('+Math.round(c.w/c.t*100)+'%)':'')}
function key(m,tf){return (tf==300?'q15-5m:':'q15:')+m}
function newLog(a,cm,tf){let b=()=>({close:newCounter(),next:newCounter()});
 return{s:a,firstFull:cm+tf,pending:[],
  c15close:newCounter(),c15entry:newCounter(),c15next:newCounter(),c15nextEntry:newCounter(),
  win:newCounter(),trade5:newCounter(),trade5Green:newCounter(),trade5Red:newCounter(),
  greenClose:newCounter(),redClose:newCounter(),
  greenNext:newCounter(),redNext:newCounter(),
  next15:newCounter(),nextFlip:newCounter(),
  buckets:[b(),b(),b(),b()],last:null}}
function loadDB(m,tf,a,cm){
 if(DBS[tf])return DBS[tf];
 let db;try{db=JSON.parse(localStorage.getItem(key(m,tf)))}catch(_){}
 if(!db||!db.c15close||!db.buckets){db=newLog(a,cm,tf);
  try{localStorage.setItem(key(m,tf),JSON.stringify(db))}catch(_){}}
 else if(!db.trade5){db.trade5=newCounter();db.trade5Green=newCounter();db.trade5Red=newCounter();
  try{localStorage.setItem(key(m,tf),JSON.stringify(db))}catch(_){}}
 DBS[tf]=db;return db}
function saveDB(m,tf){try{localStorage.setItem(key(m,tf),JSON.stringify(DBS[tf]))}catch(_){}}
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
function dataSummary(m){
 let a=loadData(m),out={n:a.length,green:null,red:null,last:a[a.length-1]||null};
 [1,-1].forEach(c=>{
  let rows=a.filter(x=>x.final==colWord(c)),nx=rows.filter(x=>x.next);
  if(!rows.length)return;
  let avg=k=>rows.reduce((t,x)=>t+x[k],0)/rows.length;
  out[c>0?'green':'red']={n:rows.length,green:avg('green'),red:avg('red'),
   changes:avg('changes'),nextN:nx.length,
   nextSame:nx.length?nx.filter(x=>x.next==x.final).length/nx.length*100:null}});
 return out}
function progressText(m){
 let n=loadData(m).length,pct=Math.min(100,Math.round(n/DATATARGET*100));
 return n>=DATATARGET?'ডাটা জমেছে '+n+'/'+DATATARGET+' ক্যান্ডেল ✓ লক্ষ্য পূর্ণ':
  'ডাটা জমেছে '+n+'/'+DATATARGET+' ক্যান্ডেল ('+pct+'%) · আর '+(DATATARGET-n)+'টা বাকি'}
function summaryText(m){
 let s=dataSummary(m),f=(name,x)=>x?name+' শেষ '+x.n+'টা · গড় সবুজ '+x.green.toFixed(1)+'সে লাল '+x.red.toFixed(1)+'সে বদল '+x.changes.toFixed(1)+
  (x.nextSame==null?'':' · পরের একই '+Math.round(x.nextSame)+'% ('+x.nextN+')'):name+' শেষ 0টা';
 return progressText(m)+'\nডাটা কালেক্টর (টিক নয়, প্রতি সেকেন্ডে ওপেনের তুলনায় ক্যান্ডেলের রঙ) '+s.n+' ক্যান্ডেল (সর্বোচ্চ '+DATACAP+')\n'+
  f('সবুজ',s.green)+'\n'+f('লাল',s.red)+
  (s.last?'\nশেষ রেকর্ড: সবুজ '+s.last.green+'সে লাল '+s.last.red+'সে বদল '+s.last.changes+
   ' · প্রথম '+({green:'সবুজ',red:'লাল',doji:'সমান'})[s.last.first]+' শেষ '+({green:'সবুজ',red:'লাল',doji:'সমান'})[s.last.last]+' চূড়ান্ত '+({green:'সবুজ',red:'লাল',doji:'সমান'})[s.last.final]+
   ' পরের '+(s.last.next?({green:'সবুজ',red:'লাল',doji:'সমান'})[s.last.next]:'বাকি')+' · নমুনা '+s.last.sampled+'/60':'')}
function exportCSV(m){
 let rows=[['start_iso','pair','green_sec','red_sec','doji_sec','unknown_sec','sampled_sec','changes','first','last','final','next','open','close','seq60']];
 loadData(m).forEach(x=>rows.push([new Date(x.t*1000).toISOString(),x.pair,x.green,x.red,x.doji,x.unknown,x.sampled,x.changes,x.first,x.last,x.final,x.next||'',x.open,x.close,x.seq]));
 return rows.map(r=>r.join(',')).join('\n')}
function exportJSON(m){return JSON.stringify(loadData(m),null,1)}
function candlesFrom(points,tf){let by={};
 points.forEach(p=>{let t=p.time>1e11?p.time/1000:+p.time,v=+p.value;
  if(!isFinite(t+v)||v<=0)return;
  let kk=F(t/tf)*tf,c=by[kk]||(by[kk]={time:kk,o:v,c:v,ot:t,ct2:t});
  if(t<c.ot){c.ot=t;c.o=v} if(t>=c.ct2){c.ct2=t;c.c=v}});
 return by}
function newCandle(ct,open,full){return{ct:ct,open:open,full:full,init:0,initAge:null,
 flipAge:null,color15:0,price15:null,snap15Done:0,winG:0,winR:0,winDone:0,
 entry45:null,entry45Age:null,trade5Done:0,lastPrice:open,
 sec:Array(60).fill('')}}
// pending record stages: close -> nextSnap -> nextClose
function finalizeCandle(m,tf,cur,by){
 let db=loadDB(m,tf,NOW,cur.ct);
 if(!cur.full)return;
 let c=by[cur.ct],close=c?c.c:cur.lastPrice,closeCol=sign(close-cur.open);
 let rec={ct:cur.ct,dir15:cur.color15,price15:cur.price15,init:cur.init,
  flipAge:cur.flipAge,bucket:bucketOf(cur.flipAge,tf),stage:'next',nextOpen:null,
  snap15Done:0,flipSnapDone:cur.flipAge==null?1:0};
 if(cur.color15){
  addC(db.c15close,closeCol==0?0:(closeCol==cur.color15?1:-1));
  addC(cur.color15>0?db.greenClose:db.redClose,closeCol==0?0:(closeCol==cur.color15?1:-1));
  addC(db.c15entry,close==cur.price15?0:((close>cur.price15)==(cur.color15>0)?1:-1));
 }else{db.c15close.excl++;db.c15entry.excl++}
 if(cur.init){
  addC(db.buckets[rec.bucket].close,closeCol==0?0:(closeCol==cur.init?1:-1));
 }
 if(tf==60)collectorAdd(m,cur,close,closeCol);
 db.last={ct:cur.ct,dir15:cur.color15,closeCol:closeCol,flipAge:cur.flipAge,bucket:rec.bucket};
 db.pending.push(rec);saveDB(m,tf);
 LASTCOL[tf].push(closeCol);if(LASTCOL[tf].length>4)LASTCOL[tf].shift();
}
function resolveNext(m,tf,cur,price,estNow,by){
 let db=loadDB(m,tf,NOW,cur.ct),changed=0,age=estNow-cur.ct;
 db.pending=db.pending.filter(rec=>{
  if(rec.ct>=cur.ct)return true;
  if(rec.ct<cur.ct-tf){ // missed whole next candle
   if(rec.dir15){db.c15next.excl++;db.c15nextEntry.excl++;db.next15.excl++}
   if(rec.init)db.buckets[rec.bucket].next.excl++;
   if(!rec.flipSnapDone)db.nextFlip.excl++;
   changed=1;return false}
  if(rec.nextOpen==null){rec.nextOpen=cur.open;changed=1}
  let ncol=sign(price-cur.open);
  if(!rec.snap15Done&&age>=snapT(tf)){
   rec.snap15Done=1;changed=1;
   if(rec.dir15)addC(db.next15,ncol==0?0:(ncol==rec.dir15?1:-1))}
  if(!rec.flipSnapDone&&rec.flipAge!=null&&age>=rec.flipAge){
   rec.flipSnapDone=1;changed=1;
   if(rec.init)addC(db.nextFlip,ncol==0?0:(ncol==rec.init?1:-1))}
  return true});
 // next candle closed? handled when candle rolls: see rollover below
 if(changed)saveDB(m,tf);
}
function closeNext(m,tf,prevCur,by){
 // prevCur is the candle that just ended; resolve pendings whose next candle it was
 let db=loadDB(m,tf,NOW,prevCur.ct),changed=0;
 let c=by[prevCur.ct],close=c?c.c:prevCur.lastPrice,ncol=sign(close-prevCur.open);
 db.pending=db.pending.filter(rec=>{
  if(rec.ct!=prevCur.ct-tf)return true;
  if(rec.dir15){
   addC(db.c15next,ncol==0?0:(ncol==rec.dir15?1:-1));
   addC(rec.dir15>0?db.greenNext:db.redNext,ncol==0?0:(ncol==rec.dir15?1:-1));
   addC(db.c15nextEntry,close==prevCur.open?0:((close>prevCur.open)==(rec.dir15>0)?1:-1));
   if(!rec.snap15Done)db.next15.excl++;
  }
  if(rec.init){
   addC(db.buckets[rec.bucket].next,ncol==0?0:(ncol==rec.init?1:-1));
   if(!rec.flipSnapDone&&rec.flipAge!=null)db.nextFlip.excl++;
  }
  changed=1;return false});
 if(changed)saveDB(m,tf);
}
function processTF(m,tf,estNow,price,points){
 let ct=F(estNow/tf)*tf,age=estNow-ct,db=loadDB(m,tf,estNow,ct);
 let by=candlesFrom(points,tf);
 let cur=CURC[tf];
 if(!cur||cur.ct!=ct){
  if(cur&&cur.ct==ct-tf){closeNext(m,tf,cur,by);finalizeCandle(m,tf,cur,by)}
  else if(cur&&cur.ct<ct-tf){closeNext(m,tf,cur,by)}
  let c=by[ct],open=c?c.o:price;
  let full=ct>=(SESS[tf]||0)&&age<=tf*0.1;
  cur=CURC[tf]=newCandle(ct,open,full);
 }
 cur.lastPrice=price;
 let col=sign(price-cur.open);
 if(cur.full&&tf==60){
  let idx=Z(59,A(0,F(age)));
  cur.sec[idx]=col>0?'G':col<0?'R':'D'}
 if(cur.full){
  if(col&&!cur.init){cur.init=col;cur.initAge=age}
  else if(col&&cur.init&&col!=cur.init&&cur.flipAge==null)cur.flipAge=age;
  if(!cur.snap15Done&&age>=snapT(tf)){
   cur.snap15Done=1;cur.color15=col;cur.price15=price}
  if(cur.entry45==null&&age>=trade5A(tf)&&age<=trade5A(tf)+2){
   cur.entry45=price;cur.entry45Age=age}
  if(!cur.trade5Done&&age>=trade5B(tf)){
   cur.trade5Done=1;
   if(cur.color15&&cur.entry45!=null&&age<=trade5B(tf)+2){
    let r=price==cur.entry45?0:((price>cur.entry45)==(cur.color15>0)?1:-1);
    addC(db.trade5,r);
    addC(cur.color15>0?db.trade5Green:db.trade5Red,r);
   }else{db.trade5.excl++;
    if(cur.color15)(cur.color15>0?db.trade5Green:db.trade5Red).excl++}
   saveDB(m,tf)}
  if(age>=winA(tf)&&age<=winB(tf)&&col){if(col>0)cur.winG++;else cur.winR++}
  if(!cur.winDone&&age>winB(tf)){
   cur.winDone=1;
   if(cur.color15&&(cur.winG||cur.winR)&&cur.winG!=cur.winR){
    let wcol=cur.winG>cur.winR?1:-1;
    addC(db.win,wcol==cur.color15?1:-1);
   }else db.win.excl++;
   saveDB(m,tf)}
 }
 resolveNext(m,tf,cur,price,estNow,by);
 return{cur:cur,age:age,col:col,db:db};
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
function render(m,tf,price,st){
 let db=st.db,cur=st.cur;
 HEAD.textContent=m+' · প্রথম '+(tf==300?'৭৫':'১৫')+'সে '+(tf==300?'5m':'1m');
 [BA,B1,B5].forEach((b,i)=>{let on=(i==0&&!MAN)||(i==1&&MAN==60)||(i==2&&MAN==300);
  b.style.background=on?'lime':'#222';b.style.color=on?'#000':'#fff'});
 let c15txt=cur.snap15Done?colName(cur.color15):'অপেক্ষা';
 BIG.textContent=st.col>0?'সবুজ':st.col<0?'লাল':'—';
 BIG.style.color=st.col>0?'#0f0':st.col<0?'#f44':'#ffeb3b';
 minB.textContent=st.col>0?'↑':st.col<0?'↓':'•';
 minB.style.background=st.col>0?'#063':st.col<0?'#600':'#333';
 PROG.textContent=progressText(m);
 PROG.style.color=loadData(m).length>=DATATARGET?'#0f0':'#ffeb3b';
 INFO.innerHTML='দাম '+fmtP(price)+' · বয়স '+F(st.age)+'সে · শেষ হতে '+Math.max(0,Math.ceil(tf-st.age))+'সে<br>'+
  (tf==300?'৭৫':'১৫')+'সে-র রঙ: <b>'+c15txt+'</b> · শুরুর রঙ '+colName(cur.init)+
  ' · উল্টেছে '+(cur.flipAge==null?'এখনো না':F(cur.flipAge)+'সে-তে')+
  (cur.full?'':'<br>চালুর ক্যান্ডেল গোনা হচ্ছে না, পরেরটা থেকে');
 COUNT.innerHTML=
  'শেষ রঙ একই '+fc(db.c15close)+' · এন্ট্রি দামে '+fc(db.c15entry)+'<br>'+
  'পরের ক্যান্ডেল একই '+fc(db.c15next)+' · পরের শুরু-শেষ '+fc(db.c15nextEntry)+'<br>'+
  '<b>৫সে ট্রেড ('+(tf==300?'২২৫→২৩০':'৪৫→৫০')+'সে) '+fc(db.trade5)+'</b>'+
  ' · সবুজ '+fc(db.trade5Green)+' · লাল '+fc(db.trade5Red)+'<br>'+
  (tf==300?'২২৫–২৫০':'৪৫–৫০')+'সে জানালা একই '+fc(db.win)+
  ' · পরের '+(tf==300?'৭৫':'১৫')+'সে একই '+fc(db.next15)+'<br>'+
  'বালতি শেষ/পরের: '+db.buckets.map((b,i)=>bucketName(i,tf)+' '+fc(b.close)+'/'+fc(b.next)).join(' · ')+
  '<br>'+summaryText(m).replace(/\n/g,'<br>');
}
function processQuote(m,a,price,history){
 NOW=a;
 if(SYM!=m){SYM=m;L=[];K='';LASTA=0;LASTPRICE=0;DBS={};SESS={};CURC={60:null,300:null};LASTCOL={60:[],300:[]}}
 if(!SESS[60]){SESS[60]=F(a/60)*60+60;SESS[300]=F(a/300)*300+300}
 let k=a+'_'+price;
 if(k!=K&&a>=LASTA){K=k;LASTA=a;REALQ=Date.now()/1000;
  L.push({time:a,value:price});if(L.length>20000)L=L.slice(-10000)}
 LASTPRICE=price;
 let estNow=a+A(0,Z(5,Date.now()/1000-(REALQ||Date.now()/1000))),
  points=(history||[]).concat(L),st=null;
 [60,300].forEach(f=>{let r=processTF(m,f,estNow,price,points);if(f==TF)st=r});
 render(m,TF,price,st);
}
let n=0;
function U(){try{
 if(++n%4<1||!S)S=G()||S;if(!S)return E('NO STORE');
 let t=S.getState(),g=t.chartSettings.chartById.graph,m=Y||g.symbol,
  h=g.historyPoints,q=t.quotes.quoteBySymbol[m];
 if(!m||!h||!q)return E('NO DATA');
 TF=MAN||findTF(g,2)||findTF(t.chartSettings,2)||PF||60;
 let a=q.time>1e11?q.time/1000:+q.time,price=+q.price;
 if(!isFinite(a+price)||price<=0)return E('NO DATA');
 processQuote(m,a,price,h);
}catch(e){E('ভুল: '+e.message)}}
BA.onclick=()=>{MAN=0;U()};B1.onclick=()=>{MAN=60;TF=60;U()};B5.onclick=()=>{MAN=300;TF=300;U()};
el('qreset').onclick=()=>{
 if(!confirm('এই পেয়ার ও timeframe-এর q15 হিসাব মুছে ফ্রেশ শুরু হবে। নিশ্চিত?'))return;
 let tf=TF,cm=F(NOW/tf)*tf;
 DBS[tf]=newLog(NOW,cm,tf);saveDB(SYM,tf);
 if(CURC[tf])CURC[tf].full=0;
 U()};
function line(name,c,money){let s=name+' '+fc(c)+' ক্রম['+(c.seq||'—')+']';
 if(money){let mo=money1(c.seq);
  s+=' ফ্ল্যাট '+fmtU(mo.flat)+' · 1-step MTG '+fmtU(mo.mtg)+' ইউনিট @90%'+
  (mo.pending?' (শেষ হারে MTG বাকি)':'')}
 return s+(c.excl?' · বাদ '+c.excl:'')}
function report(){
 let tf=TF,db=loadDB(SYM,tf,NOW,F(NOW/tf)*tf),cur=CURC[tf];
 let s='q15 রিপোর্ট · '+new Date().toLocaleString()+
 '\nপেয়ার: '+SYM+' · timeframe: '+(tf==300?'5m':'1m')+
 '\nনিয়ম: '+(tf==300?'৭৫':'১৫')+'সে-তে ক্যান্ডেলের রঙ (দাম ওপেনের উপরে সবুজ, নিচে লাল)। শেষ রঙ/পরের রঙ রঙের বিচারে; এন্ট্রি দামে মানে '+(tf==300?'৭৫':'১৫')+'সে-র দাম থেকে শেষ দামে; পরের শুরু-শেষ মানে পরের ক্যান্ডেলের শুরুর দাম থেকে শেষ দামে, দিক '+(tf==300?'৭৫':'১৫')+'সে-র রঙের দিকে। জানালা '+(tf==300?'২২৫–২৫০':'৪৫–৫০')+'সে-তে বেশিরভাগ নমুনার রঙ। ৫সে ট্রেড: '+(tf==300?'২২৫':'৪৫')+'সে-তে এন্ট্রি, দিক '+(tf==300?'৭৫':'১৫')+'সে-র রঙের দিকে, '+(tf==300?'২৩০':'৫০')+'সে-র দামে বিচার; সমান দাম বা দেরিতে নমুনা বাদ। শুধু মনিটর, অটো ট্রেড নয়।'+
 '\nএখন: বয়স '+(cur?F(NOW-cur.ct):'—')+'সে · '+(tf==300?'৭৫':'১৫')+'সে-র রঙ '+(cur&&cur.snap15Done?colName(cur.color15):'অপেক্ষা')+
 ' · শুরুর রঙ '+(cur?colName(cur.init):'—')+' · উল্টেছে '+(cur&&cur.flipAge!=null?F(cur.flipAge)+'সে-তে':'এখনো না')+
 '\nশেষ ক্যান্ডেলের রঙ: '+(LASTCOL[tf].map(colName).join(' · ')||'—')+
 '\n'+line('শেষ রঙ একই',db.c15close,0)+
 '\n'+line('এন্ট্রি দামে ('+(tf==300?'৭৫':'১৫')+'সে→শেষ)',db.c15entry,1)+
 '\n'+line('পরের ক্যান্ডেলের রঙ একই',db.c15next,0)+
 '\n'+line('পরের শুরু→শেষ দামে',db.c15nextEntry,1)+
 '\n'+line('সবুজ হলে শেষ একই',db.greenClose,0)+
 '\n'+line('লাল হলে শেষ একই',db.redClose,0)+
 '\n'+line('সবুজ হলে পরের একই',db.greenNext,0)+
 '\n'+line('লাল হলে পরের একই',db.redNext,0)+
 '\n'+line('৫সে ট্রেড ('+(tf==300?'২২৫→২৩০':'৪৫→৫০')+'সে, দিক '+(tf==300?'৭৫':'১৫')+'সে-র রঙ)',db.trade5,1)+
 '\n'+line('৫সে ট্রেড সবুজ হলে',db.trade5Green,0)+
 '\n'+line('৫সে ট্রেড লাল হলে',db.trade5Red,0)+
 '\n'+line((tf==300?'২২৫–২৫০':'৪৫–৫০')+'সে জানালা একই',db.win,0)+
 '\n'+line('পরের ক্যান্ডেলে '+(tf==300?'৭৫':'১৫')+'সে-তে একই রঙ',db.next15,0)+
 '\n'+line('পরের ক্যান্ডেলে উল্টানোর সেকেন্ডে শুরুর রঙ',db.nextFlip,0);
 db.buckets.forEach((b,i)=>{
  s+='\nবালতি '+bucketName(i,tf)+':\n'+line('  শেষ রঙ শুরুর মতো',b.close,0)+
     '\n'+line('  পরের রঙ শুরুর মতো',b.next,0)});
 s+='\n'+summaryText(SYM)+
 '\nডাটা: টিক নয় — প্রতি সেকেন্ডে ওপেনের তুলনায় ক্যান্ডেলের রঙ, G=সবুজ R=লাল D=সমান .=না দেখা; CSV/JSON বোতামে পুরো ডাটা কপি হয়। রিসেট কালেক্টরের ডাটা মোছে না।'+
 '\nলক্ষ্য প্রতিটা ২০০, তার আগে প্রমাণ নয়। ব্রেক-ইভেন 90% পেআউটে 52.6%। ডেমো টেস্ট।';
 return s}
async function copyText(txt,btn,label){
 try{await navigator.clipboard.writeText(txt)}
 catch(_){let ta=D.createElement('textarea');ta.value=txt;D.body.appendChild(ta);
  ta.select();try{D.execCommand('copy')}catch(__){}ta.remove()}
 btn.textContent='কপি হয়েছে ✓';setTimeout(()=>btn.textContent=label,1500)}
el('qcopy').onclick=()=>copyText(report(),el('qcopy'),'রিপোর্ট কপি');
el('qcsv').onclick=()=>copyText(exportCSV(SYM),el('qcsv'),'ডাটা CSV');
el('qjson').onclick=()=>copyText(exportJSON(SYM),el('qjson'),'ডাটা JSON');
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
  try{localStorage.setItem('q15pos:'+elm.id,JSON.stringify(p))}catch(_){}});
 elm.addEventListener('pointerup',()=>{drag=0;if(!moved&&onTap)onTap()});
 elm.addEventListener('pointercancel',()=>{drag=0});
 try{let p=JSON.parse(localStorage.getItem('q15pos:'+elm.id));
  if(p){elm.style.left=p.x+'px';elm.style.top=p.y+'px';elm.style.right='auto'}}catch(_){}}
makeDrag(d,null);
makeDrag(minB,()=>{minB.style.display='none';d.style.display='block'});
el('qmin').onclick=()=>{d.style.display='none';minB.style.display='flex'};
window.__q15={processQuote,report,bucketOf,money1,clampPanel,snapT,winA,winB,trade5A,trade5B,
 getData:m=>loadData(m),dataSummary,summaryText,progressText,exportCSV,exportJSON,collectorAdd,
 getDB:(m,tf)=>loadDB(m,tf,NOW,F(NOW/tf)*tf),setTF:tf=>{TF=tf;MAN=tf},
 getCur:tf=>CURC[tf]};
U();setInterval(U,500);
}catch(e){alert('q15: '+e.message)}})();
