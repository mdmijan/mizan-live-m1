// qrej — বড় রিজেকশন ৫ সেকেন্ডের এন্ট্রি টেস্ট (2026-12-28)
// নিয়ম: একই চলতি ক্যান্ডেলের ভেতরে বড় রিজেকশন হলেই তখনই এন্ট্রি,
// রিজেকশন না হলে কোনো এন্ট্রি নেই। পরের ক্যান্ডেলে নয়।
// বড় রিজেকশনের সংজ্ঞা: উইক >= বডি এবং উইক >= পুরো রেঞ্জের 40%,
// আর ক্যান্ডেলের রেঞ্জ আগের 14 ক্যান্ডেলের মাঝারি রেঞ্জের অন্তত 30%
// (শুরুর ছোট নড়াচড়ায় ভুয়া রিজেকশন ঠেকাতে)। ক্যান্ডেলে একবারই,
// প্রথম রিজেকশনটাই গোনা হয়।
// উপরের বড় উইক = রিজেকশনের দিক DOWN; নিচের বড় উইক = UP।
// এন্ট্রি রিজেকশন ধরা পড়ার মুহূর্তের দামে, বিচার ঠিক ৫ সেকেন্ড পরের দামে।
// দুইটা হিসাব একসাথে: (১) রিজেকশনের দিকে, (২) রিজেকশনের উল্টো দিকে।
// জয়, হার (লসের সংখ্যা), ক্রম (W/L), ফ্ল্যাট ও 1-step MTG টাকা @90%।
// সমান দাম বাদ; মেয়াদের ৩ সেকেন্ডের বেশি দেরিতে দাম এলে বাদ।
// ফ্রেশ লগ qrej (5m: qrej-5m), পেয়ার/timeframe আলাদা, রিসেট লাগবে না।
// যোগ (2026-12-28): চলতি ক্যান্ডেলের নিজের সাপোর্ট/রেজিস্ট্যান্স ব্রেক টেস্ট।
// রেজিস্ট্যান্স = ক্যান্ডেলের হাই অন্তত ৫ সেকেন্ড না বদলে থাকা, তারপর দাম
// হাইয়ের উপরে উঠলে ব্রেক, দিক UP। সাপোর্ট = লো অন্তত ৫ সেকেন্ড না বদলে
// থাকা, তারপর দাম লো-র নিচে নামলে ব্রেক, দিক DOWN। ৫ সেকেন্ড পূর্ণ হওয়ার
// আগেই নতুন হাই/লো হলে ঘড়ি আবার শুরু, এন্ট্রি নয়। এক ক্যান্ডেলে নতুন
// লেভেল আবার ৫ সেকেন্ড তৈরি হলে আবার ব্রেক গুনতে পারে।
// এন্ট্রি ব্রেকের দামে, বিচার ৫ সেকেন্ড পরের দামে: ব্রেকের দিকে ও উল্টো
// দিকে দুই হিসাব, রেজিস্ট্যান্স/সাপোর্ট আলাদা, জয়-হার-ক্রম-টাকা @90%।
// ফ্রেশ লগ qrejsr (5m: qrejsr-5m); রিজেকশনের qrej হিসাব অক্ষত।
// চালুর চলতি ক্যান্ডেলে এন্ট্রি নয় (আংশিক উইক দেখা), পরের পুরো ক্যান্ডেল থেকে।
// ডাটা কালেক্টর আগের মতোই চলবে (q15data:<pair>, CSV/JSON কপি)।
// শুধু সিগনাল/হিসাব, অটো ট্রেড নয়, ভাইব্রেশন নেই। ডেমো টেস্ট, প্রমাণিত নয়।
(()=>{try{
let D=document,F=Math.floor,A=Math.max,Z=Math.min;
['qrej','qrejmin','qopp','qoppmin','q15','q15min','qsh1','qsh1min','qsp','qtm','qspmin','qtmmin'].forEach(i=>D.getElementById(i)?.remove());
let d=D.createElement('div');d.id='qrej';
d.style.cssText='position:fixed;top:8px;left:4px;z-index:99999;background:#000;color:#fff;border:2px solid #f0c040;border-radius:10px;font:14px Arial;touch-action:none;width:94vw;max-width:440px;padding:8px;box-sizing:border-box;user-select:none;-webkit-user-select:none';
d.innerHTML=
'<div style="display:flex;justify-content:space-between;align-items:center;gap:4px;flex-wrap:wrap">'+
'<b id=qhead style="font-size:15px">রিজেকশন + S/R ব্রেক ৫সে</b>'+
'<span><button id=qba>অটো</button> <button id=qb1>1m</button> <button id=qb5>5m</button></span>'+
'<span><button id=qmin>—</button> <button id=qreset>রিসেট</button> <button id=qcopy>রিপোর্ট কপি</button></span>'+
'<span><button id=qcsv>ডাটা CSV</button> <button id=qjson>ডাটা JSON</button></span></div>'+
'<div id=qbig style="text-align:center;font-size:44px;font-weight:bold;line-height:1.15;margin:6px 0;color:#ffeb3b">রিজেকশন / ব্রেক নেই</div>'+
'<div id=qinfo style="text-align:center;font-size:15px;line-height:1.45"></div>'+
'<div id=qcount style="font-size:15px;line-height:1.55;margin-top:6px;color:#cfc"></div>'+
'<div style="text-align:center;font-size:12px;color:#aaa;margin-top:4px">শুধু সিগনাল, অটো ট্রেড নয় · ডেমো টেস্ট · প্রমাণিত নয় · লক্ষ্য ২০০ এন্ট্রি</div>';
D.body.appendChild(d);
let el=id=>D.getElementById(id),HEAD=el('qhead'),BIG=el('qbig'),INFO=el('qinfo'),COUNT=el('qcount'),
 BA=el('qba'),B1=el('qb1'),B5=el('qb5');
[BA,B1,B5,el('qmin'),el('qreset'),el('qcopy'),el('qcsv'),el('qjson')].forEach(b=>{b.style.cssText='font-size:13px;padding:4px 7px;border-radius:6px;border:1px solid #888;background:#222;color:#fff'});
let minB=D.createElement('div');minB.id='qrejmin';minB.textContent='•';
minB.style.cssText='position:fixed;top:8px;right:8px;z-index:99999;width:54px;height:54px;border-radius:50%;background:#333;color:#fff;font:bold 26px Arial;display:none;align-items:center;justify-content:center;touch-action:none;user-select:none;-webkit-user-select:none;box-shadow:0 0 14px #f0c040;animation:qrejpulse 1.2s infinite';
let sty=D.createElement('style');sty.textContent='@keyframes qrejpulse{0%{transform:scale(1)}50%{transform:scale(1.12)}100%{transform:scale(1)}}';
D.head.appendChild(sty);D.body.appendChild(minB);

let S=null,Y='',PF=0,MAN=0,TF=60,SYM='',NOW=0,LASTA=0,REALQ=0,K='';
let L=[],DBS={},DBSR={},SESS={},CURC={60:null,300:null},PEND={60:[],300:[]},PENDSR={60:[],300:[]},LASTCOL={60:[],300:[]},DATA={},DATACAP=2000;
function colName(c){return c>0?'সবুজ':c<0?'লাল':'—'}
function dirName(v){return v>0?'UP ↑':v<0?'DOWN ↓':'—'}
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
function key(m,tf){return (tf==300?'qrej-5m:':'qrej:')+m}
function newLog(){return{rej:newCounter(),opp:newCounter(),upper:newCounter(),lower:newCounter(),entries:0,last:null}}
function loadDB(m,tf){
 if(DBS[tf])return DBS[tf];
 let db;try{db=JSON.parse(localStorage.getItem(key(m,tf)))}catch(_){}
 if(!db||!db.rej||!db.opp){db=newLog();
  try{localStorage.setItem(key(m,tf),JSON.stringify(db))}catch(_){}}
 DBS[tf]=db;return db}
function saveDB(m,tf){try{localStorage.setItem(key(m,tf),JSON.stringify(DBS[tf]))}catch(_){}}
function srKey(m,tf){return (tf==300?'qrejsr-5m:':'qrejsr:')+m}
function newSRLog(){return{brk:newCounter(),opp:newCounter(),res:newCounter(),sup:newCounter(),entries:0,last:null}}
function loadSR(m,tf){
 if(DBSR[tf])return DBSR[tf];
 let db;try{db=JSON.parse(localStorage.getItem(srKey(m,tf)))}catch(_){}
 if(!db||!db.brk||!db.opp||!db.res||!db.sup){db=newSRLog();
  try{localStorage.setItem(srKey(m,tf),JSON.stringify(db))}catch(_){}}
 DBSR[tf]=db;return db}
function saveSR(m,tf){try{localStorage.setItem(srKey(m,tf),JSON.stringify(DBSR[tf]))}catch(_){}}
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
function medianRange(by,ct,tf){
 let rs=[];
 for(let i=1;i<=14;i++){let c=by[ct-i*tf];if(c&&c.h>c.l)rs.push(c.h-c.l)}
 if(rs.length<3)return 0;
 rs.sort((a,b)=>a-b);return rs[F(rs.length/2)]}
function detectRejection(cur,price,med){
 let range=cur.high-cur.low;
 if(range<=0)return 0;
 if(med>0&&range<med*0.3)return 0;
 let body=Math.abs(price-cur.open);
 let upper=cur.high-A(cur.open,price);
 let lower=Z(cur.open,price)-cur.low;
 let upOK=upper>0&&upper>=body&&upper>=range*0.4;
 let loOK=lower>0&&lower>=body&&lower>=range*0.4;
 if(upOK&&loOK)return upper==lower?0:(upper>lower?-1:1);
 if(upOK)return -1;
 if(loOK)return 1;
 return 0}
function settlePending(m,tf,now,price){
 let db=loadDB(m,tf),changed=0;
 PEND[tf]=PEND[tf].filter(p=>{
  if(now<p.expiry)return true;
  let late=now-p.expiry;
  let move=sign(price-p.entry);
  let r=(late>3||move==0)?0:(move==p.dir?1:-1);
  addC(db.rej,r);
  addC(db.opp,r==0?0:-r);
  addC(p.dir<0?db.upper:db.lower,r);
  db.last={ct:p.ct,dir:p.dir,entry:p.entry,exit:price,age:p.age,result:r};
  changed=1;return false});
 if(changed)saveDB(m,tf)}
function settleSR(m,tf,now,price){
 let db=loadSR(m,tf),changed=0;
 PENDSR[tf]=PENDSR[tf].filter(p=>{
  if(now<p.expiry)return true;
  let late=now-p.expiry;
  let move=sign(price-p.entry);
  let r=(late>3||move==0)?0:(move==p.dir?1:-1);
  addC(db.brk,r);
  addC(db.opp,r==0?0:-r);
  addC(p.type=='res'?db.res:db.sup,r);
  db.last={ct:p.ct,type:p.type,dir:p.dir,level:p.level,entry:p.entry,exit:price,age:p.age,result:r};
  changed=1;return false});
 if(changed)saveSR(m,tf)}
function processTF(m,tf,estNow,price,points){
 let ct=F(estNow/tf)*tf,age=estNow-ct,db=loadDB(m,tf),sr=loadSR(m,tf);
 let by=candlesFrom(points,tf);
 settlePending(m,tf,estNow,price);
 settleSR(m,tf,estNow,price);
 let cur=CURC[tf];
 if(!cur||cur.ct!=ct){
  if(cur&&cur.ct<ct){
   let c=by[cur.ct],close=c?c.c:cur.lastPrice,closeCol=sign(close-cur.open);
   if(tf==60&&cur.full)collectorAdd(m,cur,close,closeCol);
   LASTCOL[tf].push(closeCol);if(LASTCOL[tf].length>4)LASTCOL[tf].shift();
  }
  let c=by[ct],open=c?c.o:price;
  let full=ct>=(SESS[tf]||0)&&age<=tf*0.1;
  cur=CURC[tf]={ct:ct,open:open,high:A(open,price),low:Z(open,price),
   highSince:estNow,lowSince:estNow,srLast:null,srCount:0,
   full:full,rejDir:0,entryPrice:null,entryAge:null,lastPrice:price,sec:Array(60).fill('')};
 }
 cur.lastPrice=price;
 if(cur.full){
  let brk=null;
  if(price>cur.high&&estNow-cur.highSince>=5)
   brk={type:'res',dir:1,level:cur.high,formed:estNow-cur.highSince};
  else if(price<cur.low&&estNow-cur.lowSince>=5)
   brk={type:'sup',dir:-1,level:cur.low,formed:estNow-cur.lowSince};
  if(brk){
   brk.entry=price;brk.age=F(age);brk.ct=ct;
   cur.srLast=brk;cur.srCount++;
   sr.entries++;saveSR(m,tf);
   PENDSR[tf].push({ct:ct,type:brk.type,dir:brk.dir,level:brk.level,
    entry:price,expiry:estNow+5,age:F(age)});
  }
 }
 if(price>cur.high){cur.high=price;cur.highSince=estNow}
 if(price<cur.low){cur.low=price;cur.lowSince=estNow}
 let col=sign(price-cur.open);
 if(cur.full){
  let idx=Z(59,A(0,F(age/tf*60)));
  cur.sec[idx]=col>0?'G':col<0?'R':'D';
  if(!cur.rejDir&&age>=2){
   let dir=detectRejection(cur,price,medianRange(by,ct,tf));
   if(dir){
    cur.rejDir=dir;cur.entryPrice=price;cur.entryAge=F(age);
    db.entries++;saveDB(m,tf);
    PEND[tf].push({ct:ct,dir:dir,entry:price,expiry:estNow+5,age:F(age)});
   }
  }
 }
 return{cur:cur,age:age,col:col,db:db,sr:sr,now:estNow};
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
 let db=st.db,sr=st.sr,cur=st.cur,rmo=money1(db.rej.seq),omo=money1(db.opp.seq),bmo=money1(sr.brk.seq),somo=money1(sr.opp.seq);
 HEAD.textContent=m+' · রিজেকশন + S/R ব্রেক ৫সে '+(tf==300?'5m':'1m');
 [BA,B1,B5].forEach((b,i)=>{let on=(i==0&&!MAN)||(i==1&&MAN==60)||(i==2&&MAN==300);
  b.style.background=on?'lime':'#222';b.style.color=on?'#000':'#fff'});
 if(cur.rejDir){
  BIG.textContent='রিজেকশন '+dirName(cur.rejDir);
  BIG.style.color=cur.rejDir>0?'#0f0':'#f44';
 }else if(cur.srLast){
  BIG.textContent=(cur.srLast.type=='res'?'রেজিস্ট্যান্স ব্রেক ':'সাপোর্ট ব্রেক ')+dirName(cur.srLast.dir);
  BIG.style.color=cur.srLast.dir>0?'#0f0':'#f44';
 }else{BIG.textContent='রিজেকশন / ব্রেক নেই';BIG.style.color='#ffeb3b'}
 let mdir=cur.rejDir||(cur.srLast?cur.srLast.dir:0);
 minB.textContent=mdir>0?'↑':mdir<0?'↓':'•';
 minB.style.background=mdir>0?'#063':mdir<0?'#600':'#333';
 let range=cur.high-cur.low,body=Math.abs(price-cur.open),
  upper=cur.high-A(cur.open,price),lower=Z(cur.open,price)-cur.low;
 INFO.innerHTML='এই ক্যান্ডেল এখন '+colName(st.col)+' · বয়স '+F(st.age)+'সে · শেষ হতে '+Math.max(0,Math.ceil(tf-st.age))+'সে'+
  '<br>দাম '+fmtP(price)+' · উপরের উইক '+fmtP(+upper.toFixed(6))+' · নিচের উইক '+fmtP(+lower.toFixed(6))+
  '<br>বডি '+fmtP(+body.toFixed(6))+' · রেঞ্জ '+fmtP(+range.toFixed(6))+
  (cur.rejDir?'<br>রিজেকশন এন্ট্রি '+cur.entryAge+'সে-তে দাম '+fmtP(cur.entryPrice)+' · বিচার ৫ সেকেন্ড পরে':'')+
  '<br>হাই '+fmtP(cur.high)+' ('+F(st.now-cur.highSince)+'সে স্থির) · লো '+fmtP(cur.low)+' ('+F(st.now-cur.lowSince)+'সে স্থির)'+
  (cur.srLast?'<br>'+(cur.srLast.type=='res'?'রেজিস্ট্যান্স':'সাপোর্ট')+' ব্রেক '+cur.srLast.age+'সে-তে · লেভেল '+fmtP(cur.srLast.level)+' · এন্ট্রি '+fmtP(cur.srLast.entry)+' · বিচার ৫ সেকেন্ড পরে':'')+
  (cur.full?'':'<br>চালুর ক্যান্ডেলে এন্ট্রি নয়, পরের পুরো ক্যান্ডেল থেকে');
 COUNT.innerHTML=
  '<b>রিজেকশনের দিকে: '+fc(db.rej)+'</b>'+
  '<br>ক্রম ['+(db.rej.seq.slice(-40)||'—')+'] · ফ্ল্যাট '+fmtU(rmo.flat)+' · MTG '+fmtU(rmo.mtg)+(rmo.pending?' (MTG বাকি)':'')+
  '<br><b>রিজেকশনের উল্টো দিকে: '+fc(db.opp)+'</b>'+
  '<br>ক্রম ['+(db.opp.seq.slice(-40)||'—')+'] · ফ্ল্যাট '+fmtU(omo.flat)+' · MTG '+fmtU(omo.mtg)+(omo.pending?' (MTG বাকি)':'')+
  '<br>উপরের উইক→DOWN '+fc(db.upper)+' · নিচের উইক→UP '+fc(db.lower)+
  '<br>মোট রিজেকশন এন্ট্রি '+db.entries+
  '<br><b>ব্রেকের দিকে: '+fc(sr.brk)+'</b>'+
  '<br>ক্রম ['+(sr.brk.seq.slice(-40)||'—')+'] · ফ্ল্যাট '+fmtU(bmo.flat)+' · MTG '+fmtU(bmo.mtg)+(bmo.pending?' (MTG বাকি)':'')+
  '<br><b>ব্রেকের উল্টো দিকে: '+fc(sr.opp)+'</b>'+
  '<br>ক্রম ['+(sr.opp.seq.slice(-40)||'—')+'] · ফ্ল্যাট '+fmtU(somo.flat)+' · MTG '+fmtU(somo.mtg)+(somo.pending?' (MTG বাকি)':'')+
  '<br>রেজিস্ট্যান্স ব্রেক→UP '+fc(sr.res)+' · সাপোর্ট ব্রেক→DOWN '+fc(sr.sup)+
  '<br>মোট ব্রেক এন্ট্রি '+sr.entries+' · লক্ষ্য ২০০ · ডাটা জমেছে '+loadData(m).length+' ক্যান্ডেল';
}
function processQuote(m,a,price,history){
 NOW=a;
 if(SYM!=m){SYM=m;L=[];K='';LASTA=0;DBS={};DBSR={};SESS={};CURC={60:null,300:null};PEND={60:[],300:[]};PENDSR={60:[],300:[]};LASTCOL={60:[],300:[]}}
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
 if(!confirm('এই পেয়ার ও timeframe-এর রিজেকশন ও S/R ব্রেক হিসাব মুছে ফ্রেশ শুরু হবে। ডাটা কালেক্টর মুছবে না। নিশ্চিত?'))return;
 DBS[TF]=newLog();saveDB(SYM,TF);PEND[TF]=[];
 DBSR[TF]=newSRLog();saveSR(SYM,TF);PENDSR[TF]=[];
 if(CURC[TF])CURC[TF].full=0;
 U()};
function line(name,c){let mo=money1(c.seq);
 return name+': '+fc(c)+' ক্রম['+(c.seq||'—')+'] ফ্ল্যাট '+fmtU(mo.flat)+
 ' · 1-step MTG '+fmtU(mo.mtg)+' ইউনিট @90%'+(mo.pending?' (শেষ হারে MTG বাকি)':'')+
 (c.excl?' · বাদ '+c.excl:'')}
function report(){
 let tf=TF,db=loadDB(SYM,tf),sr=loadSR(SYM,tf),cur=CURC[tf];
 return 'qrej রিপোর্ট · '+new Date().toLocaleString()+
 '\nপেয়ার: '+SYM+' · timeframe: '+(tf==300?'5m':'1m')+
 '\nনিয়ম: একই চলতি ক্যান্ডেলে বড় রিজেকশন হলেই তখনই ৫ সেকেন্ডের এন্ট্রি, রিজেকশন না হলে এন্ট্রি নেই। বড় রিজেকশন মানে উইক >= বডি এবং উইক >= রেঞ্জের 40%, রেঞ্জ আগের 14 ক্যান্ডেলের মাঝারি রেঞ্জের অন্তত 30%। ক্যান্ডেলে একবারই, প্রথমটা। উপরের উইক রিজেকশন DOWN, নিচের উইক UP। এন্ট্রি ধরা পড়ার দামে, বিচার ৫ সেকেন্ড পরের দামে, সমান বা ৩ সেকেন্ডের বেশি দেরি বাদ। চালুর ক্যান্ডেলে এন্ট্রি নয়। শুধু সিগনাল, অটো ট্রেড নয়।'+
 '\nS/R নিয়ম: চলতি ক্যান্ডেলের হাই অন্তত ৫ সেকেন্ড না বদলে থাকলে রেজিস্ট্যান্স, দাম হাইয়ের উপরে উঠলে ব্রেক UP; লো অন্তত ৫ সেকেন্ড না বদলে থাকলে সাপোর্ট, দাম লো-র নিচে নামলে ব্রেক DOWN। ৫ সেকেন্ডের আগেই নতুন হাই/লো হলে ঘড়ি আবার শুরু, এন্ট্রি নয়। এন্ট্রি ব্রেকের দামে, বিচার ৫ সেকেন্ড পরের দামে, সমান বা ৩ সেকেন্ডের বেশি দেরি বাদ। এক ক্যান্ডেলে নতুন লেভেল আবার তৈরি হলে আবার গুনতে পারে।'+
 '\nএখন: '+(cur&&cur.rejDir?'রিজেকশন '+dirName(cur.rejDir)+' · এন্ট্রি '+cur.entryAge+'সে-তে '+fmtP(cur.entryPrice):'রিজেকশন নেই')+
 (cur&&cur.srLast?' · '+(cur.srLast.type=='res'?'রেজিস্ট্যান্স':'সাপোর্ট')+' ব্রেক '+dirName(cur.srLast.dir)+' '+cur.srLast.age+'সে-তে লেভেল '+fmtP(cur.srLast.level)+' এন্ট্রি '+fmtP(cur.srLast.entry):' · ব্রেক নেই')+
 ' · বয়স '+(cur?F(NOW-cur.ct):'—')+'সে'+
 '\nশেষ ক্যান্ডেলের রঙ: '+(LASTCOL[tf].map(colName).join(' · ')||'—')+
 '\nমোট এন্ট্রি '+db.entries+
 '\n'+line('রিজেকশনের দিকে',db.rej)+
 '\n'+line('রিজেকশনের উল্টো দিকে',db.opp)+
 '\n'+line('উপরের উইক→DOWN (রিজেকশনের দিকে)',db.upper)+
 '\n'+line('নিচের উইক→UP (রিজেকশনের দিকে)',db.lower)+
 '\nমোট ব্রেক এন্ট্রি '+sr.entries+
 '\n'+line('ব্রেকের দিকে',sr.brk)+
 '\n'+line('ব্রেকের উল্টো দিকে',sr.opp)+
 '\n'+line('রেজিস্ট্যান্স ব্রেক→UP (ব্রেকের দিকে)',sr.res)+
 '\n'+line('সাপোর্ট ব্রেক→DOWN (ব্রেকের দিকে)',sr.sup)+
 '\nডাটা জমেছে '+loadData(SYM).length+' ক্যান্ডেল (কালেক্টর চলছে, CSV/JSON বোতামে কপি হয়)'+
 '\nলক্ষ্য ২০০ এন্ট্রি: 118+ জয় শক্ত ইঙ্গিত, 106–117 প্রমাণ নয়, 105 বা কম বাদ। ব্রেক-ইভেন 90% পেআউটে 52.6%। ডেমো টেস্ট, প্রমাণিত নয়।'}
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
  try{localStorage.setItem('qrejpos:'+elm.id,JSON.stringify(p))}catch(_){}});
 elm.addEventListener('pointerup',()=>{drag=0;if(!moved&&onTap)onTap()});
 elm.addEventListener('pointercancel',()=>{drag=0});
 try{let p=JSON.parse(localStorage.getItem('qrejpos:'+elm.id));
  if(p){elm.style.left=p.x+'px';elm.style.top=p.y+'px';elm.style.right='auto'}}catch(_){}}
makeDrag(d,null);
makeDrag(minB,()=>{minB.style.display='none';d.style.display='block'});
el('qmin').onclick=()=>{d.style.display='none';minB.style.display='flex'};
window.__qrej={processQuote,report,money1,clampPanel,detectRejection,
 getData:m=>loadData(m),exportCSV,exportJSON,
 getDB:(m,tf)=>loadDB(m,tf),getSR:(m,tf)=>loadSR(m,tf),getPendSR:tf=>PENDSR[tf],setTF:tf=>{TF=tf;MAN=tf},
 getCur:tf=>CURC[tf],getPend:tf=>PEND[tf]};
U();setInterval(U,500);
}catch(e){alert('qrej: '+e.message)}})();
