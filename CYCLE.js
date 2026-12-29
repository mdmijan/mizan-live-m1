// CYCLE.js — RSI চরম রিভার্সাল সিগনাল জেনারেটর (2026-12-29)
// শুধু দুই নিয়ম, আলাদা win rate কাউন্টার:
// ১) চরম রিভার্সাল: ক্যান্ডেল শেষে রিসেট-RSI <30 হলে পরের ক্যান্ডেল UP,
//    >70 হলে পরের ক্যান্ডেল DOWN।
// ২) RSI <30 → পরের আপ (আলাদা কাউন্টার)।
// প্রত্যেক ক্যান্ডেলের ভেতরে RSI শূন্য থেকে রিসেট; প্রতি সেকেন্ডের দামকে
// close ধরে শুধু ওই ক্যান্ডেলের নমুনায় Wilder RSI(14)। ক্যানভাসে
// ক্যান্ডেলের ছবি, প্রত্যেক শেষ ক্যান্ডেলের গায়ে তার চূড়ান্ত RSI মান প্রিন্ট।
// বড় সিগনাল পরের ক্যান্ডেলের জন্য। জয়/হার/ক্রম/ফ্ল্যাট ও 1-step MTG @90%।
// ফ্রেশ লগ qcycle-rsi:<pair> (5m আলাদা), পেয়ার অনুযায়ী সংরক্ষিত;
// পেয়ার বদলে ফিরে এলে আগের হিসাব থেকেই শুরু। কালেক্টর q15data চলবে।
// ভাইব্রেশন নেই, অটো ট্রেড নয়। ডেমো টেস্ট, প্রমাণিত নয়, লক্ষ্য ২০০।
(()=>{try{
let D=document,F=Math.floor,A=Math.max,Z=Math.min;
['qcycle','qcyclemin','qrsi','qrsimin','qrej','qrejmin','qopp','qoppmin','q15','q15min','qsh1','qsh1min','qsp','qtm','qspmin','qtmmin'].forEach(i=>D.getElementById(i)?.remove());
let d=D.createElement('div');d.id='qcycle';
d.style.cssText='position:fixed;top:8px;left:4px;z-index:99999;background:#000;color:#fff;border:2px solid #4fc3f7;border-radius:10px;font:14px Arial;touch-action:none;width:94vw;max-width:440px;padding:8px;box-sizing:border-box;user-select:none;-webkit-user-select:none';
d.innerHTML=
'<div style="display:flex;justify-content:space-between;align-items:center;gap:4px;flex-wrap:wrap">'+
'<b id=qhead style="font-size:15px">CYCLE · RSI রিভার্সাল সিগনাল</b>'+
'<span><button id=qba>অটো</button> <button id=qb1>1m</button> <button id=qb5>5m</button></span>'+
'<span><button id=qmin>—</button> <button id=qreset>রিসেট</button> <button id=qcopy>রিপোর্ট কপি</button></span>'+
'<span><button id=qcsv>ডাটা CSV</button> <button id=qjson>ডাটা JSON</button></span></div>'+
'<div id=qbig style="text-align:center;font-size:52px;font-weight:bold;line-height:1.15;margin:6px 0;color:#4fc3f7">RSI —</div>'+
'<canvas id=qcanvas width=760 height=340 style="width:100%;height:170px;background:#000;display:block"></canvas>'+
'<div id=qinfo style="text-align:center;font-size:15px;line-height:1.45">চালু হচ্ছে…</div>'+
'<div id=qcount style="font-size:15px;line-height:1.55;margin-top:6px;color:#cfc"></div>'+
'<div style="text-align:center;font-size:12px;color:#aaa;margin-top:4px">শুধু হিসাব, অটো ট্রেড নয় · ডেমো টেস্ট · প্রমাণিত নয় · লক্ষ্য ২০০ সিগনাল</div>';
D.body.appendChild(d);
let el=id=>D.getElementById(id),HEAD=el('qhead'),BIG=el('qbig'),INFO=el('qinfo'),COUNT=el('qcount'),
 BA=el('qba'),B1=el('qb1'),B5=el('qb5');
[BA,B1,B5,el('qmin'),el('qreset'),el('qcopy'),el('qcsv'),el('qjson')].forEach(b=>{b.style.cssText='font-size:13px;padding:4px 7px;border-radius:6px;border:1px solid #888;background:#222;color:#fff'});
let minB=D.createElement('div');minB.id='qcyclemin';minB.textContent='•';
minB.style.cssText='position:fixed;top:8px;right:8px;z-index:99999;width:54px;height:54px;border-radius:50%;background:#333;color:#fff;font:bold 20px Arial;display:none;align-items:center;justify-content:center;touch-action:none;user-select:none;-webkit-user-select:none;box-shadow:0 0 14px #4fc3f7;animation:qcyclepulse 1.2s infinite';
let sty=D.createElement('style');sty.textContent='@keyframes qcyclepulse{0%{transform:scale(1)}50%{transform:scale(1.12)}100%{transform:scale(1)}}';
D.head.appendChild(sty);D.body.appendChild(minB);

let S=null,Y='',PF=0,MAN=0,TF=60,SYM='',NOW=0,LASTA=0,REALQ=0,K='';
let L=[],DBS={},SESS={},CURC={60:null,300:null},LASTCOL={60:[],300:[]},DATA={},DATACAP=2000;
function colName(c){return c>0?'সবুজ':c<0?'লাল':'—'}
function fmtP(v){return v==null||!isFinite(v)?'—':String(+v)}
function fmtU(v){return (v>0?'+':'')+v.toFixed(2)}
function sign(v){return v>0?1:v<0?-1:0}
function newCounter(){return{w:0,t:0,seq:'',excl:0}}
function addC(c,r){if(r==0){c.excl++;return}c.t++;c.seq+=r>0?'W':'L';
 if(c.seq.length>600)c.seq=c.seq.slice(-600);if(r>0)c.w++}
function money1(seq){let flat=0,mtg=0,stake=1;
 for(let ch of seq||''){if(ch=='W'){flat+=0.9;mtg+=stake*0.9;stake=1}
  else if(ch=='L'){flat-=1;mtg-=stake;stake=stake==1?2:1}}
 return{flat:flat,mtg:mtg,pending:!!seq&&seq.endsWith('L')}}
function fc(c){return 'জয় '+c.w+' · হার '+(c.t-c.w)+' · মোট '+c.t+(c.t?' ('+Math.round(c.w/c.t*100)+'%)':'')}
function key(m,tf){return (tf==300?'qcycle-rsi-5m:':'qcycle-rsi:')+m}
let BUCKETS=['<30','30-50','50-70','>70'];
function bucketOf(rsi){return rsi<30?0:rsi<50?1:rsi<=70?2:3}
function zoneName(rsi){return rsi<30?'অতিরিক্ত বিক্রি (<30)':rsi>70?'অতিরিক্ত কেনা (>70)':rsi>=50?'মাঝারি-উপর (50-70)':'মাঝারি-নিচ (30-50)'}
function newLog(){return{rev:newCounter(),low:newCounter(),signals:0,pending:null,last:null,values:[],skipped:0}}
function loadDB(m,tf){
 let ck=tf+':'+m;
 if(DBS[ck])return DBS[ck];
 let db;try{db=JSON.parse(localStorage.getItem(key(m,tf)))}catch(_){}
 if(!db||!db.rev||!db.low){db=newLog();
  try{localStorage.setItem(key(m,tf),JSON.stringify(db))}catch(_){}}
 if(!Array.isArray(db.values))db.values=[];
 if(db.skipped==null)db.skipped=0;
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
// Wilder RSI(14): closes = শেষ দামের তালিকা (পুরনো থেকে নতুন)।
// ফেরত: প্রতিটা close-এর জন্য RSI বা null (প্রথম 14টা বদলের আগে)।
function rsiSeries(closes,period){
 period=period||14;
 let out=new Array(closes.length).fill(null);
 if(closes.length<period+1)return out;
 let gain=0,loss=0;
 for(let i=1;i<=period;i++){let ch=closes[i]-closes[i-1];
  if(ch>0)gain+=ch;else loss-=ch}
 gain/=period;loss/=period;
 out[period]=loss==0?(gain==0?50:100):100-100/(1+gain/loss);
 for(let i=period+1;i<closes.length;i++){
  let ch=closes[i]-closes[i-1];
  gain=(gain*(period-1)+(ch>0?ch:0))/period;
  loss=(loss*(period-1)+(ch<0?-ch:0))/period;
  out[i]=loss==0?(gain==0?50:100):100-100/(1+gain/loss)}
 return out}
// ক্যান্ডেলের ভেতরের সেকেন্ড-নমুনা (null = ওই সেকেন্ড দেখা হয়নি)।
// শুধু এই ক্যান্ডেলের নমুনা দিয়েই RSI(14); আগের ক্যান্ডেলের কিছু মেশে না।
function sampleList(samples){return (samples||[]).filter(v=>v!=null&&isFinite(v))}
function intraRsi(samples){
 let closes=sampleList(samples);
 if(closes.length<15)return null;
 let rs=rsiSeries(closes,14),r=rs[rs.length-1];
 return r!=null&&isFinite(r)?r:null}
function sortedCandles(by,uptoCt){
 return Object.values(by).filter(c=>c.time<uptoCt).sort((a,b)=>a.time-b.time)}
function processTF(m,tf,estNow,price,points){
 let ct=F(estNow/tf)*tf,age=estNow-ct,db=loadDB(m,tf);
 let by=candlesFrom(points,tf);
 let cur=CURC[tf];
 if(!cur||cur.ct!=ct){
  if(cur&&cur.ct<ct){
   let c=by[cur.ct],close=c?c.c:cur.lastPrice,closeCol=sign(close-cur.open);
   if(tf==60&&cur.full)collectorAdd(m,cur,close,closeCol);
   LASTCOL[tf].push(closeCol);if(LASTCOL[tf].length>4)LASTCOL[tf].shift();
   // আগের সিগনালের বিচার: এই শেষ হওয়া ক্যান্ডেলটাই ছিল "পরের ক্যান্ডেল"
   if(db.pending&&db.pending.ct==cur.ct-tf){
    let p=db.pending,revDir=p.rsi<30?1:-1;
    addC(db.rev,closeCol==0?0:(closeCol==revDir?1:-1));
    if(p.rsi<30)addC(db.low,closeCol); // জয় = পরের ক্যান্ডেল সবুজ
    db.last={ct:p.ct,rsi:p.rsi,bucket:p.bucket,nextCol:closeCol};
    let ve=db.values.find(x=>x.ct==p.ct);if(ve)ve.nextCol=closeCol;
    db.pending=null;saveDB(m,tf);
   }else if(db.pending&&db.pending.ct<cur.ct-tf){
    db.pending=null;saveDB(m,tf); // ফাঁক পড়েছে, বাতিল
   }
   // এই শেষ হওয়া ক্যান্ডেল নতুন সিগনাল হবে কি না:
   // চূড়ান্ত RSI শুধু এই ক্যান্ডেলের সেকেন্ড-নমুনা দিয়ে।
   if(cur.full){
    let n=sampleList(cur.samples).length,rsi=intraRsi(cur.samples);
    if(rsi!=null&&n>=Math.ceil(tf*0.8)){
     let rv=+rsi.toFixed(2);
     db.values.push({ct:cur.ct,rsi:rv,bucket:bucketOf(rv),
      col:closeCol,nextCol:null,samples:n,o:cur.open,c:close,h:cur.hi,l:cur.lo});
     if(db.values.length>200)db.values=db.values.slice(-200);
     if(rv<30||rv>70){db.pending={ct:cur.ct,rsi:rv,bucket:bucketOf(rv),samples:n};db.signals++}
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
 // লাইভ RSI: শুধু চলতি ক্যান্ডেলের নমুনা, প্রতি ক্যান্ডেলে রিসেট
 let liveRsi=cur.full?intraRsi(cur.samples):null;
 let sampleCount=sampleList(cur.samples).length;
 let lastRsis=db.values.slice(-10).reverse();
 return{cur:cur,age:age,col:col,db:db,now:estNow,liveRsi:liveRsi,price:price,
  lastRsis:lastRsis,sampleCount:sampleCount};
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
 let cv=el('qcanvas');if(!cv||!cv.getContext)return;
 let x=cv.getContext('2d'),W=cv.width,H=cv.height;
 x.fillStyle='#000';x.fillRect(0,0,W,H);
 let vals=st.db.values.slice(-11).map(v=>({o:v.o,c:v.c,h:v.h,l:v.l,rsi:v.rsi}));
 vals.push({o:st.cur.open,c:st.price,h:st.cur.hi,l:st.cur.lo,rsi:st.liveRsi,live:1});
 vals=vals.filter(v=>isFinite(v.o)&&isFinite(v.c));
 if(!vals.length)return;
 let hi=Math.max(...vals.map(v=>v.h??Math.max(v.o,v.c))),lo=Math.min(...vals.map(v=>v.l??Math.min(v.o,v.c)));
 let pad=(hi-lo)*0.15||hi*0.001||1;hi+=pad;lo-=pad;
 let cw=W/12,bw=cw*0.55,top=34,bot=H-34;
 let Y=v=>top+(hi-v)/(hi-lo)*(bot-top);
 x.font='bold 21px Arial';x.textAlign='center';
 vals.forEach((v,i)=>{
  let cx=cw*i+cw/2,up=v.c>=v.o,col=up?'#0c6':'#e33';
  x.strokeStyle=col;x.lineWidth=3;x.beginPath();
  x.moveTo(cx,Y(v.h??Math.max(v.o,v.c)));x.lineTo(cx,Y(v.l??Math.min(v.o,v.c)));x.stroke();
  let y1=Y(Math.max(v.o,v.c)),y2=Y(Math.min(v.o,v.c));
  x.fillStyle=col;x.fillRect(cx-bw/2,y1,bw,Math.max(5,y2-y1));
  if(v.rsi!=null&&isFinite(v.rsi)){
   x.fillStyle=v.rsi<30?'#0f0':v.rsi>70?'#f66':'#ffeb3b';
   let ty=up?Math.min(H-6,y2+26):Math.max(24,y1-10);
   x.fillText(String(Math.round(v.rsi)),cx,ty);
  }
  if(v.live){x.fillStyle='#4fc3f7';x.fillText('LIVE',cx,24)}
 });
}
function render(m,tf,price,st){
 let db=st.db,cur=st.cur,rsi=st.liveRsi;
 HEAD.textContent=m+' · CYCLE RSI '+(tf==300?'5m':'1m');
 [BA,B1,B5].forEach((b,i)=>{let on=(i==0&&!MAN)||(i==1&&MAN==60)||(i==2&&MAN==300);
  b.style.background=on?'lime':'#222';b.style.color=on?'#000':'#fff'});
 if(db.pending){
  let up=db.pending.rsi<30;
  BIG.textContent=up?'UP ↑':'DOWN ↓';BIG.style.color=up?'#0f0':'#f44';
  minB.textContent=up?'↑':'↓';minB.style.background=up?'#063':'#600';
 }else{
  BIG.textContent='WAIT';BIG.style.color='#ffeb3b';
  minB.textContent=rsi!=null&&isFinite(rsi)?String(Math.round(rsi)):'•';
  minB.style.background='#333';
 }
 drawCandles(st);
 let lastTxt=st.lastRsis.map(x=>
  (x.col>0?'🟩':x.col<0?'🟥':'⬜')+x.rsi.toFixed(0)+
  (x.nextCol==null?'→…':x.nextCol>0?'→🟩':x.nextCol<0?'→🟥':'→⬜')).join('  ');
 INFO.innerHTML='এই ক্যান্ডেল এখন '+colName(st.col)+' · বয়স '+F(st.age)+'সে · শেষ হতে '+Math.max(0,Math.ceil(tf-st.age))+'সে'+
  '<br>দাম '+fmtP(price)+' · এই ক্যান্ডেলের নমুনা '+st.sampleCount+'/'+tf+'সে'+
  (rsi!=null&&isFinite(rsi)?' · জোন: '+zoneName(rsi):' · RSI শুরু হতে এই ক্যান্ডেলের 15টা সেকেন্ড-নমুনা লাগবে')+
  '<br>শেষ চূড়ান্ত RSI → পরের ক্যান্ডেল: '+(lastTxt||'—')+
  (db.pending?'<br>চলতি সিগনাল: আগের ক্যান্ডেলের চূড়ান্ত RSI '+db.pending.rsi+' (রেঞ্জ '+BUCKETS[db.pending.bucket]+'), এই ক্যান্ডেল শেষে বিচার':'')+
  (cur.full?'':'<br>চালুর ক্যান্ডেল সিগনাল নয়, পরের পুরো ক্যান্ডেল থেকে');
 let rmo=money1(db.rev.seq),lmo=money1(db.low.seq);
 COUNT.innerHTML=
  '<b>১) চরম রিভার্সাল (&lt;30→UP, &gt;70→DOWN): '+fc(db.rev)+'</b>'+
  '<br>ক্রম ['+(db.rev.seq.slice(-40)||'—')+'] · ফ্ল্যাট '+fmtU(rmo.flat)+' · MTG '+fmtU(rmo.mtg)+(rmo.pending?' (MTG বাকি)':'')+
  '<br><b>২) RSI &lt;30 → পরের আপ: '+fc(db.low)+'</b>'+
  '<br>ক্রম ['+(db.low.seq.slice(-40)||'—')+'] · ফ্ল্যাট '+fmtU(lmo.flat)+' · MTG '+fmtU(lmo.mtg)+(lmo.pending?' (MTG বাকি)':'')+
  '<br>মোট সিগনাল '+db.signals+(db.skipped?' · নমুনা কমে বাদ '+db.skipped:'')+' · লক্ষ্য ২০০ · ডাটা জমেছে '+loadData(m).length+' ক্যান্ডেল';
}
function processQuote(m,a,price,history){
 NOW=a;
 if(SYM!=m){SYM=m;L=[];K='';LASTA=0;SESS={};CURC={60:null,300:null};LASTCOL={60:[],300:[]}}
 if(!SESS[60]){SESS[60]=F(a/60)*60+60;SESS[300]=F(a/300)*300+300}
 let k=a+'_'+price;
 if(k!=K&&a>=LASTA){K=k;LASTA=a;REALQ=Date.now()/1000;
  L.push({time:a,value:price});if(L.length>20000)L=L.slice(-10000)}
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
 if(!confirm('এই পেয়ার ও timeframe-এর RSI হিসাব মুছে ফ্রেশ শুরু হবে। ডাটা কালেক্টর মুছবে না। নিশ্চিত?'))return;
 DBS[TF+':'+SYM]=newLog();saveDB(SYM,TF);
 if(CURC[TF])CURC[TF].full=0;
 U()};
function line(name,c){let mo=money1(c.seq);
 return name+': '+fc(c)+' ক্রম['+(c.seq||'—')+'] ফ্ল্যাট '+fmtU(mo.flat)+
 ' · 1-step MTG '+fmtU(mo.mtg)+' ইউনিট @90%'+(mo.pending?' (শেষ হারে MTG বাকি)':'')+
 (c.excl?' · বাদ '+c.excl:'')}
function report(){
 let tf=TF,db=loadDB(SYM,tf),cur=CURC[tf];
 return 'CYCLE রিপোর্ট · '+new Date().toLocaleString()+
 '\nপেয়ার: '+SYM+' · timeframe: '+(tf==300?'5m':'1m')+
 '\nনিয়ম: প্রত্যেক ক্যান্ডেলের ভেতরে RSI শূন্য থেকে রিসেট, প্রতি সেকেন্ডের দামকে close ধরে শুধু ওই ক্যান্ডেলের নমুনায় Wilder RSI(14); ক্যান্ডেল শেষে আলাদা চূড়ান্ত RSI মান ক্যানভাসে ক্যান্ডেলের গায়ে প্রিন্ট। শুধু দুই নিয়ম, আলাদা কাউন্টার: ১) চরম রিভার্সাল (<30→পরের UP, >70→পরের DOWN) ২) RSI <30→পরের আপ। জয়/হার পরের ক্যান্ডেলের রঙে, doji বাদ। সিগনাল ক্যান্ডেল পুরো দেখা ও অন্তত 80% নমুনা থাকলেই গোনে। শুধু সিগনাল, অটো ট্রেড নয়।'+
 '\nএখন: বয়স '+(cur?F(NOW-cur.ct):'—')+'সে'+
 (db.pending?' · সিগনাল '+(db.pending.rsi<30?'UP ↑':'DOWN ↓')+' আগের শেষ RSI '+db.pending.rsi:' · সিগনাল নেই (WAIT)')+
 '\nশেষ ক্যান্ডেলের রঙ: '+(LASTCOL[tf].map(colName).join(' · ')||'—')+
 '\nমোট সিগনাল '+db.signals+(db.skipped?' · নমুনা কমে বাদ '+db.skipped:'')+
 '\nশেষ চূড়ান্ত RSI মান → পরের ক্যান্ডেল: '+(db.values.slice(-10).map(x=>x.rsi+'→'+(x.nextCol==null?'বাকি':colName(x.nextCol))).join(' · ')||'—')+
 '\n'+line('১) চরম রিভার্সাল (<30→UP, >70→DOWN)',db.rev)+
 '\n'+line('২) RSI <30 → পরের আপ',db.low)+
 '\nডাটা জমেছে '+loadData(SYM).length+' ক্যান্ডেল (এই পেয়ারের কালেক্টর; পেয়ার বদলে ফিরে এলে আগের হিসাব থেকেই শুরু)'+
 '\nলক্ষ্য প্রতি কাউন্টারে ২০০ সিগনাল: 118+ জয় শক্ত ইঙ্গিত, 106–117 প্রমাণ নয়, 105 বা কম বাদ। ব্রেক-ইভেন 90% পেআউটে 52.6%। ডেমো টেস্ট, প্রমাণিত নয়।'}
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
  try{localStorage.setItem('qcyclepos:'+elm.id,JSON.stringify(p))}catch(_){}});
 elm.addEventListener('pointerup',()=>{drag=0;if(!moved&&onTap)onTap()});
 elm.addEventListener('pointercancel',()=>{drag=0});
 try{let p=JSON.parse(localStorage.getItem('qcyclepos:'+elm.id));
  if(p){elm.style.left=p.x+'px';elm.style.top=p.y+'px';elm.style.right='auto'}}catch(_){}}
makeDrag(d,null);
makeDrag(minB,()=>{minB.style.display='none';d.style.display='block'});
el('qmin').onclick=()=>{d.style.display='none';minB.style.display='flex'};
window.__qcycle={processQuote,report,money1,clampPanel,rsiSeries,bucketOf,intraRsi,sampleList,
 getData:m=>loadData(m),exportCSV,exportJSON,
 getDB:(m,tf)=>loadDB(m,tf),setTF:tf=>{TF=tf;MAN=tf},
 getCur:tf=>CURC[tf]};
U();setInterval(U,500);
}catch(e){try{let x=document.createElement('div');x.id='qcycle';x.style.cssText='position:fixed;top:8px;left:4px;z-index:99999;background:#300;color:#fff;border:2px solid red;border-radius:10px;font:16px Arial;width:94vw;max-width:440px;padding:12px;box-sizing:border-box';x.textContent='CYCLE প্যানেল এরর: '+e.message;document.body.appendChild(x)}catch(_){alert('CYCLE: '+e.message)}}})();
