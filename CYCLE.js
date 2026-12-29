// q3030 — প্রথম ৩০ সেকেন্ড মার্জ, বাকি ৩০ সেকেন্ড অনুমান (2026-12-29)
// নিয়ম: 1m ক্যান্ডেলের প্রথম 30 সেকেন্ডকে 5 সেকেন্ডের 6টা ছোট ক্যান্ডেল
// ধরে মার্জ করা হয় (মার্জ ক্যান্ডেল: open = ক্যান্ডেলের open,
// close = 30 সেকেন্ডের দাম)। 30 সেকেন্ডে এন্ট্রি, বিচার ক্যান্ডেল ক্লোজে
// এন্ট্রি দাম থেকে। দুই হিসাব আলাদা কাউন্টারে:
//  ১) কন্টিনিউয়েশন: মার্জ সবুজ হলে UP, লাল হলে DOWN
//  ২) রিভার্সাল: মার্জ সবুজ হলে DOWN, লাল হলে UP
// জয়/হার, ক্রম ও ফ্ল্যাট/1-step MTG টাকা @90%। মার্জ সমান (doji) হলে
// সিগনাল নেই; ক্লোজ এন্ট্রির সমান হলে বাদ। চালুর ক্যান্ডেল সিগনাল নয়;
// প্রথম 30 সেকেন্ডের অন্তত 80% সেকেন্ড-নমুনা ও 30 সেকেন্ডের 3 সেকেন্ডের
// মধ্যে এন্ট্রি ধরা পড়লেই গোনে। 5m মোডে একই নিয়ম বড় আকারে
// (প্রথম 150 সেকেন্ড = 25 সেকেন্ডের 6টা, এন্ট্রি 150 সেকেন্ডে)।
// ফ্রেশ লগ q3030 (5m: q3030-5m), পেয়ার অনুযায়ী আলাদা; পেয়ার বদলে
// ফিরে এলে আগের হিসাব থেকেই আবার শুরু, রিসেট হবে না। ডাটা কালেক্টর
// (q15data:<pair>) আগের মতোই চলবে, রিসেট কালেক্টর মোছে না।
// ক্যানভাসে 6টা ছোট ক্যান্ডেল + মার্জ ক্যান্ডেল আঁকা হয়।
// শুধু সিগনাল/হিসাব, অটো ট্রেড নয়, ভাইব্রেশন নেই।
// ডেমো টেস্ট, প্রমাণিত নয়; লক্ষ্য প্রতি কাউন্টারে ২০০ সিগনাল।
(()=>{try{
let D=document,F=Math.floor,A=Math.max,Z=Math.min;
['q3030','q3030min','qrsi','qrsimin','qrej','qrejmin','qopp','qoppmin','q15','q15min','qsh1','qsh1min','qsp','qtm','qspmin','qtmmin'].forEach(i=>D.getElementById(i)?.remove());
let d=D.createElement('div');d.id='q3030';
d.style.cssText='position:fixed;top:8px;left:4px;z-index:99999;background:#000;color:#fff;border:2px solid #ffb300;border-radius:10px;font:14px Arial;touch-action:none;width:94vw;max-width:440px;padding:8px;box-sizing:border-box;user-select:none;-webkit-user-select:none';
d.innerHTML=
'<div style="display:flex;justify-content:space-between;align-items:center;gap:4px;flex-wrap:wrap">'+
'<b id=qhead style="font-size:15px">প্রথম ৩০সে মার্জ → বাকি ৩০সে</b>'+
'<span><button id=qba>অটো</button> <button id=qb1>1m</button> <button id=qb5>5m</button></span>'+
'<span><button id=qmin>—</button> <button id=qreset>রিসেট</button> <button id=qcopy>রিপোর্ট কপি</button></span>'+
'<span><button id=qcsv>ডাটা CSV</button> <button id=qjson>ডাটা JSON</button></span></div>'+
'<div id=qbig style="text-align:center;font-size:44px;font-weight:bold;line-height:1.15;margin:6px 0;color:#ffb300">অপেক্ষা…</div>'+
'<canvas id=qcv width="400" height="130" style="width:100%;height:130px;background:#0a0a0a;border-radius:6px"></canvas>'+
'<div id=qinfo style="text-align:center;font-size:15px;line-height:1.45;margin-top:4px">চালু হচ্ছে…</div>'+
'<div id=qcount style="font-size:15px;line-height:1.55;margin-top:6px;color:#cfc"></div>'+
'<div style="text-align:center;font-size:12px;color:#aaa;margin-top:4px">শুধু সিগনাল, অটো ট্রেড নয় · ডেমো টেস্ট · প্রমাণিত নয় · লক্ষ্য ২০০ সিগনাল</div>';
D.body.appendChild(d);
let el=id=>D.getElementById(id),HEAD=el('qhead'),BIG=el('qbig'),INFO=el('qinfo'),COUNT=el('qcount'),
 BA=el('qba'),B1=el('qb1'),B5=el('qb5'),CV=el('qcv');
[BA,B1,B5,el('qmin'),el('qreset'),el('qcopy'),el('qcsv'),el('qjson')].forEach(b=>{b.style.cssText='font-size:13px;padding:4px 7px;border-radius:6px;border:1px solid #888;background:#222;color:#fff'});
let minB=D.createElement('div');minB.id='q3030min';minB.textContent='•';
minB.style.cssText='position:fixed;top:8px;right:8px;z-index:99999;width:54px;height:54px;border-radius:50%;background:#333;color:#fff;font:bold 22px Arial;display:none;align-items:center;justify-content:center;touch-action:none;user-select:none;-webkit-user-select:none;box-shadow:0 0 14px #ffb300;animation:q3030pulse 1.2s infinite';
let sty=D.createElement('style');sty.textContent='@keyframes q3030pulse{0%{transform:scale(1)}50%{transform:scale(1.12)}100%{transform:scale(1)}}';
D.head.appendChild(sty);D.body.appendChild(minB);

let S=null,Y='',PF=0,MAN=0,TF=60,SYM='',NOW=0,LASTA=0,REALQ=0,K='';
let L=[],DBS={},SESS={},CURC={60:null,300:null},LASTCOL={60:[],300:[]},DATA={},DATACAP=2000;
function colName(c){return c>0?'সবুজ':c<0?'লাল':'—'}
function dirName(c){return c>0?'UP ↑':c<0?'DOWN ↓':'WAIT'}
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
function key(m,tf){return (tf==300?'q3030-5m:':'q3030:')+m}
function newLog(){return{cont:newCounter(),rev:newCounter(),
 contUp:newCounter(),contDown:newCounter(),
 signals:0,pending:null,last:[],skipped:0}}
function loadDB(m,tf){
 let ck=tf+':'+m;
 if(DBS[ck])return DBS[ck];
 let db;try{db=JSON.parse(localStorage.getItem(key(m,tf)))}catch(_){}
 if(!db||!db.cont||!db.rev){db=newLog();
  try{localStorage.setItem(key(m,tf),JSON.stringify(db))}catch(_){}}
 if(!db.contUp)db.contUp=newCounter();
 if(!db.contDown)db.contDown=newCounter();
 if(!Array.isArray(db.last))db.last=[];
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
// 6টা ছোট ক্যান্ডেল (প্রথম অর্ধেক) + মার্জ: samples = প্রতি সেকেন্ডের দাম,
// open = ক্যান্ডেলের open, entry = অর্ধেক সময়ের দাম (না থাকলে শেষ নমুনা)।
function mergeInfo(samples,open,entry,tf){
 let half=tf/2,sub=tf/12,subs=[],seen=0;
 for(let i=0;i<6;i++){
  let vals=[];
  for(let s=F(i*sub);s<F((i+1)*sub);s++){
   let v=samples&&samples[s];if(v!=null&&isFinite(v))vals.push(v)}
  seen+=vals.length;
  if(vals.length)subs.push({o:i==0?open:vals[0],h:A(...vals),l:Z(...vals),c:vals[vals.length-1]});
  else subs.push(null)}
 let close=entry;
 if(close==null){let v=(samples||[]).filter(x=>x!=null&&isFinite(x));
  close=v.length?v[v.length-1]:open}
 let hi=open,lo=open;
 subs.forEach(s=>{if(s){hi=A(hi,s.h);lo=Z(lo,s.l)}});
 hi=A(hi,close);lo=Z(lo,close);
 return{subs:subs,seen:seen,merged:{o:open,h:hi,l:lo,c:close},
  dir:sign(close-open),body:close-open,half:half}}
function judgePending(m,tf,db,by,ct){
 let p=db.pending;if(!p||p.ct>=ct)return;
 let c=by[p.ct];
 if(c&&c.c!=null&&isFinite(c.c)){
  let out=sign(c.c-p.entry);
  addC(db.cont,out==0?0:(out==p.dir?1:-1));
  addC(db.rev,out==0?0:(out==-p.dir?1:-1));
  addC(p.dir>0?db.contUp:db.contDown,out==0?0:(out==p.dir?1:-1));
  let le=db.last.find(x=>x.ct==p.ct);
  if(le){le.out=out;le.close=c.c}
 } // ডাটা না পেলে বাতিল, গোনা হবে না
 db.pending=null;saveDB(m,tf)}
function processTF(m,tf,estNow,price,points){
 let ct=F(estNow/tf)*tf,age=estNow-ct,db=loadDB(m,tf),half=tf/2;
 let by=candlesFrom(points,tf);
 let cur=CURC[tf];
 if(!cur||cur.ct!=ct){
  if(cur&&cur.ct<ct){
   let c=by[cur.ct],close=c?c.c:cur.lastPrice,closeCol=sign(close-cur.open);
   if(tf==60&&cur.full)collectorAdd(m,cur,close,closeCol);
   LASTCOL[tf].push(closeCol);if(LASTCOL[tf].length>4)LASTCOL[tf].shift();
  }
  // আগের সিগনালের বিচার (এই ক্যান্ডেল শুরুর আগেরটা)
  judgePending(m,tf,db,by,ct);
  let c=by[ct],open=c?c.o:price;
  let full=ct>=(SESS[tf]||0)&&age<=tf*0.1;
  cur=CURC[tf]={ct:ct,open:open,full:full,lastPrice:price,
   sec:Array(60).fill(''),samples:Array(tf).fill(null),
   entry:null,entryAge:null,dir:0,body:0,excluded:0};
 }
 cur.lastPrice=price;
 let col=sign(price-cur.open);
 if(cur.full){
  let idx=Z(59,A(0,F(age/tf*60)));
  cur.sec[idx]=col>0?'G':col<0?'R':'D';
  cur.samples[Z(tf-1,A(0,F(age)))]=price;
  // অর্ধেক সময়ে এন্ট্রি: প্রথম যে দাম অর্ধেক পার হয়ে আসে
  if(age>=half&&cur.entry==null){
   cur.entry=price;cur.entryAge=age;
   let mi=mergeInfo(cur.samples,cur.open,price,tf);
   cur.dir=mi.dir;cur.body=mi.body;
   let late=age-half>(tf==300?15:3);
   if(mi.dir!=0&&mi.seen>=Math.ceil(half*0.8)&&!late&&!db.pending){
    db.pending={ct:cur.ct,entry:price,dir:mi.dir,body:mi.body,open:cur.open};
    db.last.push({ct:cur.ct,dir:mi.dir,body:mi.body,entry:price,out:null,close:null});
    if(db.last.length>200)db.last=db.last.slice(-200);
    db.signals++;saveDB(m,tf);
   }else{cur.excluded=1;db.skipped++;saveDB(m,tf)}
  }
 }
 let mi=mergeInfo(cur.samples,cur.open,cur.entry!=null?cur.entry:(age<half?price:null),tf);
 return{cur:cur,age:age,col:col,db:db,now:estNow,mi:mi,half:half};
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
function drawCanvas(st,price,tf){
 let ctx=null;try{ctx=CV.getContext('2d')}catch(_){}
 if(!ctx)return;
 let W=CV.width,H=CV.height,mi=st.mi;
 ctx.fillStyle='#0a0a0a';ctx.fillRect(0,0,W,H);
 let items=mi.subs.map((s,i)=>({c:s,label:String(i+1)}));
 items.push({c:mi.merged,label:'মার্জ'});
 let hi=-1e99,lo=1e99;
 items.forEach(it=>{if(it.c){hi=A(hi,it.c.h);lo=Z(lo,it.c.l)}});
 hi=A(hi,price);lo=Z(lo,price);
 if(!isFinite(hi-lo)||hi<=lo){hi+=1e-9;lo-=1e-9}
 let pad=(hi-lo)*0.15;hi+=pad;lo-=pad;
 let Y2=v=>8+(hi-v)/(hi-lo)*(H-34);
 let slot=W/8;
 items.forEach((it,i)=>{
  let x=slot*(i+0.5)+(i==6?slot*0.5:0);
  ctx.fillStyle='#aaa';ctx.font='bold 13px Arial';ctx.textAlign='center';
  ctx.fillText(it.label,x,H-6);
  if(!it.c){ctx.fillStyle='#555';ctx.fillText('—',x,H/2);return}
  let c=it.c,up=c.c>=c.o,col=up?'#0f0':'#f44';
  ctx.strokeStyle=col;ctx.lineWidth=i==6?3:2;
  ctx.beginPath();ctx.moveTo(x,Y2(c.h));ctx.lineTo(x,Y2(c.l));ctx.stroke();
  let bw=i==6?34:24,y1=Y2(A(c.o,c.c)),y2=Y2(Z(c.o,c.c));
  ctx.fillStyle=col;
  ctx.fillRect(x-bw/2,y1,bw,A(4,y2-y1));
 });
 // এন্ট্রি/চলতি দামের লাইন
 let ly=Y2(st.cur.entry!=null?st.cur.entry:price);
 ctx.strokeStyle='#ffb300';ctx.lineWidth=1;ctx.setLineDash([5,4]);
 ctx.beginPath();ctx.moveTo(0,ly);ctx.lineTo(W,ly);ctx.stroke();ctx.setLineDash([]);
}
function render(m,tf,price,st){
 let db=st.db,cur=st.cur,half=st.half,mi=st.mi;
 HEAD.textContent=m+' · প্রথম '+(half)+'সে মার্জ '+(tf==300?'5m':'1m');
 [BA,B1,B5].forEach((b,i)=>{let on=(i==0&&!MAN)||(i==1&&MAN==60)||(i==2&&MAN==300);
  b.style.background=on?'lime':'#222';b.style.color=on?'#000':'#fff'});
 let entered=cur.entry!=null&&cur.dir!=0&&!cur.excluded;
 if(!cur.full){
  BIG.textContent='WAIT';BIG.style.color='#ffeb3b';
  minB.textContent='•';minB.style.background='#333';
 }else if(st.age<half){
  BIG.textContent='মার্জ হচ্ছে '+(mi.dir>0?'🟩':mi.dir<0?'🟥':'⬜');
  BIG.style.color=mi.dir>0?'#0f0':mi.dir<0?'#f44':'#ffeb3b';
  minB.textContent=mi.dir>0?'↑':mi.dir<0?'↓':'•';
  minB.style.background=mi.dir>0?'#063':mi.dir<0?'#600':'#333';
 }else if(entered){
  BIG.textContent=dirName(cur.dir)+' বাকি '+A(0,Math.ceil(tf-st.age))+'সে';
  BIG.style.color=cur.dir>0?'#0f0':'#f44';
  minB.textContent=cur.dir>0?'↑':'↓';
  minB.style.background=cur.dir>0?'#063':'#600';
 }else{
  BIG.textContent='WAIT';BIG.style.color='#ffeb3b';
  minB.textContent='•';minB.style.background='#333';
 }
 drawCanvas(st,price,tf);
 let lastTxt=db.last.slice(-8).reverse().map(x=>
  (x.dir>0?'🟩মার্জ→UP':'🟥মার্জ→DOWN')+
  (x.out==null?'→…':x.out==0?'→বাদ':x.out==x.dir?'→জয়':'→হার')).join('  ');
 INFO.innerHTML='বয়স '+F(st.age)+'সে · শেষ হতে '+A(0,Math.ceil(tf-st.age))+'সে · দাম '+fmtP(price)+
  '<br>প্রথম '+half+'সে নমুনা '+mi.seen+'/'+half+' · মার্জ '+(mi.dir>0?'সবুজ':mi.dir<0?'লাল':'সমান')+
  ' বডি '+fmtP(+mi.body.toFixed(8))+
  (cur.entry!=null?'<br>এন্ট্রি '+fmtP(cur.entry)+' ('+F(cur.entryAge)+'সে) · কন্টিনিউয়েশন '+dirName(cur.dir)+' · রিভার্সাল '+dirName(-cur.dir):'')+
  (cur.excluded?'<br>এই ক্যান্ডেল বাদ (মার্জ সমান/নমুনা কম/দেরি)':'')+
  (cur.full?'':'<br>চালুর ক্যান্ডেল সিগনাল নয়, পরের পুরো ক্যান্ডেল থেকে')+
  '<br>শেষ সিগনাল: '+(lastTxt||'—');
 let cmo=money1(db.cont.seq),rmo=money1(db.rev.seq);
 COUNT.innerHTML=
  '<b>১) কন্টিনিউয়েশন (মার্জের দিকে): '+fc(db.cont)+'</b>'+
  '<br>ক্রম ['+(db.cont.seq.slice(-40)||'—')+'] · ফ্ল্যাট '+fmtU(cmo.flat)+' · MTG '+fmtU(cmo.mtg)+(cmo.pending?' (MTG বাকি)':'')+
  '<br>মার্জ সবুজ→UP: '+fc(db.contUp)+' · মার্জ লাল→DOWN: '+fc(db.contDown)+
  '<br><b>২) রিভার্সাল (মার্জের উল্টো): '+fc(db.rev)+'</b>'+
  '<br>ক্রম ['+(db.rev.seq.slice(-40)||'—')+'] · ফ্ল্যাট '+fmtU(rmo.flat)+' · MTG '+fmtU(rmo.mtg)+(rmo.pending?' (MTG বাকি)':'')+
  '<br>মোট সিগনাল '+db.signals+(db.skipped?' · বাদ '+db.skipped:'')+' · লক্ষ্য ২০০ · ডাটা জমেছে '+loadData(m).length+' ক্যান্ডেল';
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
 if(!confirm('এই পেয়ার ও timeframe-এর ৩০+৩০ হিসাব মুছে ফ্রেশ শুরু হবে। ডাটা কালেক্টর মুছবে না। নিশ্চিত?'))return;
 DBS[TF+':'+SYM]=newLog();saveDB(SYM,TF);
 if(CURC[TF])CURC[TF].full=0;
 U()};
function line(name,c){let mo=money1(c.seq);
 return name+': '+fc(c)+' ক্রম['+(c.seq||'—')+'] ফ্ল্যাট '+fmtU(mo.flat)+
 ' · 1-step MTG '+fmtU(mo.mtg)+' ইউনিট @90%'+(mo.pending?' (শেষ হারে MTG বাকি)':'')+
 (c.excl?' · বাদ '+c.excl:'')}
function report(){
 let tf=TF,db=loadDB(SYM,tf),cur=CURC[tf],half=tf/2;
 return 'q3030 রিপোর্ট · '+new Date().toLocaleString()+
 '\nপেয়ার: '+SYM+' · timeframe: '+(tf==300?'5m':'1m')+
 '\nনিয়ম: ক্যান্ডেলের প্রথম '+half+' সেকেন্ডকে '+(tf/12)+' সেকেন্ডের 6টা ছোট ক্যান্ডেল ধরে মার্জ (open = ক্যান্ডেলের open, close = '+half+' সেকেন্ডের দাম)। '+half+' সেকেন্ডে এন্ট্রি, বিচার ক্যান্ডেল ক্লোজে এন্ট্রি দাম থেকে। দুই হিসাব আলাদা: ১) কন্টিনিউয়েশন (মার্জ সবুজ→UP, লাল→DOWN) ২) রিভার্সাল (মার্জ সবুজ→DOWN, লাল→UP)। মার্জ সমান হলে সিগনাল নেই, ক্লোজ এন্ট্রির সমান হলে বাদ। চালুর ক্যান্ডেল সিগনাল নয়, প্রথম অর্ধেকের অন্তত 80% নমুনা লাগে। শুধু সিগনাল, অটো ট্রেড নয়।'+
 '\nএখন: বয়স '+(cur?F(NOW-cur.ct):'—')+'সে'+
 (db.pending?' · চলতি সিগনাল মার্জ '+(db.pending.dir>0?'সবুজ→UP':'লাল→DOWN')+' এন্ট্রি '+fmtP(db.pending.entry):' · চলতি সিগনাল নেই')+
 '\nশেষ ক্যান্ডেলের রঙ: '+(LASTCOL[tf].map(colName).join(' · ')||'—')+
 '\nমোট সিগনাল '+db.signals+(db.skipped?' · বাদ '+db.skipped:'')+
 '\nশেষ সিগনাল: '+(db.last.slice(-10).map(x=>(x.dir>0?'মার্জ সবুজ':'মার্জ লাল')+'→'+(x.out==null?'বাকি':x.out==0?'বাদ':x.out==x.dir?'কন্টিনিউয়েশন জয়':'রিভার্সাল জয়')).join(' · ')||'—')+
 '\n'+line('১) কন্টিনিউয়েশন (মার্জের দিকে)',db.cont)+
 '\n'+line('মার্জ সবুজ→UP',db.contUp)+
 '\n'+line('মার্জ লাল→DOWN',db.contDown)+
 '\n'+line('২) রিভার্সাল (মার্জের উল্টো)',db.rev)+
 '\nডাটা জমেছে '+loadData(SYM).length+' ক্যান্ডেল (এই পেয়ারের কালেক্টর, CSV/JSON বোতামে কপি হয়; পেয়ার বদলে ফিরে এলে এই পেয়ারের আগের হিসাব ও ডাটা থেকেই আবার শুরু হবে)'+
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
  try{localStorage.setItem('q3030pos:'+elm.id,JSON.stringify(p))}catch(_){}});
 elm.addEventListener('pointerup',()=>{drag=0;if(!moved&&onTap)onTap()});
 elm.addEventListener('pointercancel',()=>{drag=0});
 try{let p=JSON.parse(localStorage.getItem('q3030pos:'+elm.id));
  if(p){elm.style.left=p.x+'px';elm.style.top=p.y+'px';elm.style.right='auto'}}catch(_){}}
makeDrag(d,null);
makeDrag(minB,()=>{minB.style.display='none';d.style.display='block'});
el('qmin').onclick=()=>{d.style.display='none';minB.style.display='flex'};
window.__q3030={processQuote,report,money1,clampPanel,mergeInfo,
 getData:m=>loadData(m),exportCSV,exportJSON,
 getDB:(m,tf)=>loadDB(m,tf),setTF:tf=>{TF=tf;MAN=tf},
 getCur:tf=>CURC[tf]};
U();setInterval(U,500);
}catch(e){try{let x=document.createElement('div');x.id='q3030';x.style.cssText='position:fixed;top:8px;left:4px;z-index:99999;background:#300;color:#fff;border:2px solid red;border-radius:10px;font:16px Arial;width:94vw;max-width:440px;padding:12px;box-sizing:border-box';x.textContent='৩০+৩০ প্যানেল এরর: '+e.message;document.body.appendChild(x)}catch(_){alert('q3030: '+e.message)}}})();
