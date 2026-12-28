// qopp — আগের ক্যান্ডেলের উল্টো রঙ সিগনাল (2026-12-28)
// নিয়ম: আগের সম্পূর্ণ ক্যান্ডেল সবুজ শেষ হলে এই ক্যান্ডেলে DOWN,
// লাল শেষ হলে UP। সিগনাল ক্যান্ডেল শুরুর মুহূর্তেই বড় করে দেখায়।
// জয়/হার এই ক্যান্ডেলের শেষ রঙে (সবুজ=UP জয়, লাল=DOWN জয়), doji বাদ।
// ফ্রেশ লগ qopp (5m: qopp-5m), পেয়ার/timeframe আলাদা, রিসেট লাগবে না।
// চালুর চলতি ক্যান্ডেল সিগনাল দেখালেও গোনা হয় না; পরের পুরো
// ক্যান্ডেল থেকে গণনা। ক্রম (W/L) ও ফ্ল্যাট/1-step MTG টাকা @90% পেআউট।
// ডাটা কালেক্টর আগের মতোই চলবে (q15data:<pair>, CSV/JSON কপি)।
// শুধু সিগনাল দেখায়, অটো ট্রেড নয়, ভাইব্রেশন নেই। ডেমো টেস্ট, প্রমাণিত নয়।
// ছায়া টেস্ট (ফ্রেশ লগ qoppshadow, মূল qopp অক্ষত): ★সবুজ→লাল আলাদা হাইলাইট;
// আগের ক্যান্ডেলে বেশিরভাগ সময়ের রঙ ≥40সে (5m: ≥200সে) হলে তার উল্টো দিকে;
// <40সে তুলনার বালতি; পেয়ার/ঘণ্টা অনুযায়ী মূল সিগনালের ভাগ রিপোর্টে।
// ভিত্তি: 100 ক্যান্ডেলের কালেক্টর ডাটায় উল্টো রঙ 60/97 (62%) —
// এক পেয়ার এক সেশন, তাই ফ্রেশ 200 সিগনালে যাচাই দরকার।
(()=>{try{
let D=document,F=Math.floor,A=Math.max,Z=Math.min;
['qopp','qoppmin','q15','q15min','qsh1','qsh1min','qsp','qtm','qspmin','qtmmin'].forEach(i=>D.getElementById(i)?.remove());
let d=D.createElement('div');d.id='qopp';
d.style.cssText='position:fixed;top:8px;left:4px;z-index:99999;background:#000;color:#fff;border:2px solid #9fd8a8;border-radius:10px;font:14px Arial;touch-action:none;width:94vw;max-width:440px;padding:8px;box-sizing:border-box;user-select:none;-webkit-user-select:none';
d.innerHTML=
'<div style="display:flex;justify-content:space-between;align-items:center;gap:4px;flex-wrap:wrap">'+
'<b id=qhead style="font-size:15px">উল্টো রঙ সিগনাল</b>'+
'<span><button id=qba>অটো</button> <button id=qb1>1m</button> <button id=qb5>5m</button></span>'+
'<span><button id=qmin>—</button> <button id=qreset>রিসেট</button> <button id=qcopy>রিপোর্ট কপি</button></span>'+
'<span><button id=qcsv>ডাটা CSV</button> <button id=qjson>ডাটা JSON</button></span></div>'+
'<div id=qbig style="text-align:center;font-size:52px;font-weight:bold;line-height:1.15;margin:6px 0;color:#ffeb3b">অপেক্ষা…</div>'+
'<div id=qinfo style="text-align:center;font-size:15px;line-height:1.45"></div>'+
'<div id=qcount style="font-size:15px;line-height:1.55;margin-top:6px;color:#cfc"></div>'+
'<div style="text-align:center;font-size:12px;color:#aaa;margin-top:4px">শুধু সিগনাল, অটো ট্রেড নয় · ডেমো টেস্ট · প্রমাণিত নয় · লক্ষ্য ২০০ সিগনাল</div>';
D.body.appendChild(d);
let el=id=>D.getElementById(id),HEAD=el('qhead'),BIG=el('qbig'),INFO=el('qinfo'),COUNT=el('qcount'),
 BA=el('qba'),B1=el('qb1'),B5=el('qb5');
[BA,B1,B5,el('qmin'),el('qreset'),el('qcopy'),el('qcsv'),el('qjson')].forEach(b=>{b.style.cssText='font-size:13px;padding:4px 7px;border-radius:6px;border:1px solid #888;background:#222;color:#fff'});
let minB=D.createElement('div');minB.id='qoppmin';minB.textContent='•';
minB.style.cssText='position:fixed;top:8px;right:8px;z-index:99999;width:54px;height:54px;border-radius:50%;background:#063;color:#fff;font:bold 26px Arial;display:none;align-items:center;justify-content:center;touch-action:none;user-select:none;-webkit-user-select:none;box-shadow:0 0 14px #0f0;animation:qopppulse 1.2s infinite';
let sty=D.createElement('style');sty.textContent='@keyframes qopppulse{0%{transform:scale(1)}50%{transform:scale(1.12)}100%{transform:scale(1)}}';
D.head.appendChild(sty);D.body.appendChild(minB);

let S=null,Y='',PF=0,MAN=0,TF=60,SYM='',NOW=0,LASTA=0,REALQ=0,K='';
let L=[],DBS={},SESS={},CURC={60:null,300:null},LASTCOL={60:[],300:[]},DATA={},DATACAP=2000,SHADOW={60:null,300:null};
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
function key(m,tf){return (tf==300?'qopp-5m:':'qopp:')+m}
function newLog(){return{main:newCounter(),afterGreen:newCounter(),afterRed:newCounter(),last:null}}
function loadDB(m,tf){
 if(DBS[tf])return DBS[tf];
 let db;try{db=JSON.parse(localStorage.getItem(key(m,tf)))}catch(_){}
 if(!db||!db.main||!db.afterGreen||!db.afterRed){db=newLog();
  try{localStorage.setItem(key(m,tf),JSON.stringify(db))}catch(_){}}
 DBS[tf]=db;return db}
function saveDB(m,tf){try{localStorage.setItem(key(m,tf),JSON.stringify(DBS[tf]))}catch(_){}}
function shadowKey(tf){return 'qoppshadow:'+tf}
function newShadow(){return{dur40:newCounter(),durLt40:newCounter(),byPair:{},byHour:{}}}
function loadShadow(tf){
 if(SHADOW[tf])return SHADOW[tf];
 let sh;try{sh=JSON.parse(localStorage.getItem(shadowKey(tf)))}catch(_){}
 if(!sh||!sh.dur40||!sh.durLt40)sh=newShadow();
 if(!sh.byPair)sh.byPair={};if(!sh.byHour)sh.byHour={};
 SHADOW[tf]=sh;return sh}
function saveShadow(tf){try{localStorage.setItem(shadowKey(tf),JSON.stringify(SHADOW[tf]))}catch(_){}}
function bucketC(obj,k){if(!obj[k])obj[k]=newCounter();return obj[k]}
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
  let kk=F(t/tf)*tf,c=by[kk]||(by[kk]={time:kk,o:v,c:v,ot:t,ct2:t});
  if(t<c.ot){c.ot=t;c.o=v} if(t>=c.ct2){c.ct2=t;c.c=v}});
 return by}
function durationOf(tf,cur){
 if(!cur.full)return{majCol:0,majSec:null};
 let g=0,r=0;for(let x of cur.sec||[]){if(x=='G')g++;else if(x=='R')r++}
 if(!g&&!r)return{majCol:0,majSec:null};
 let slot=tf/60;
 return g>=r?{majCol:1,majSec:g*slot}:{majCol:-1,majSec:r*slot}}
function finalizeCandle(m,tf,cur,by){
 let db=loadDB(m,tf);
 let c=by[cur.ct],close=c?c.c:cur.lastPrice,closeCol=sign(close-cur.open);
 if(cur.full&&cur.signalDir){
  let r=closeCol==0?0:(closeCol==cur.signalDir?1:-1);
  addC(db.main,r);
  addC(cur.prevCol>0?db.afterGreen:db.afterRed,r);
  db.last={ct:cur.ct,prevCol:cur.prevCol,dir:cur.signalDir,closeCol:closeCol};
  saveDB(m,tf);
  let sh=loadShadow(tf);
  addC(bucketC(sh.byPair,m),r);
  addC(bucketC(sh.byHour,String(new Date(cur.ct*1000).getHours())),r);
  if(cur.prevMajCol&&cur.prevDur!=null){
   let sr=closeCol==0?0:(closeCol==-cur.prevMajCol?1:-1);
   addC(cur.prevDur>=(tf==300?200:40)?sh.dur40:sh.durLt40,sr);
  }
  saveShadow(tf);
 }
 if(tf==60&&cur.full)collectorAdd(m,cur,close,closeCol);
 LASTCOL[tf].push(closeCol);if(LASTCOL[tf].length>4)LASTCOL[tf].shift();
 let dur=durationOf(tf,cur);
 return{col:closeCol,majCol:dur.majCol,majSec:dur.majSec}}
function processTF(m,tf,estNow,price,points){
 let ct=F(estNow/tf)*tf,age=estNow-ct,db=loadDB(m,tf);
 let by=candlesFrom(points,tf);
 let cur=CURC[tf];
 if(!cur||cur.ct!=ct){
  let prevCol=0,prevMajCol=0,prevDur=null;
  if(cur&&cur.ct<ct){
   let cc=finalizeCandle(m,tf,cur,by);
   if(cur.ct==ct-tf){prevCol=cc.col;prevMajCol=cc.majCol;prevDur=cc.majSec}
  }
  if(!prevCol){
   let pc=by[ct-tf];
   if(pc)prevCol=sign(pc.c-pc.o);
  }
  let c=by[ct],open=c?c.o:price;
  let full=ct>=(SESS[tf]||0)&&age<=tf*0.1;
  cur=CURC[tf]={ct:ct,open:open,full:full,prevCol:prevCol,
   signalDir:prevCol?-prevCol:0,prevMajCol:prevMajCol,prevDur:prevDur,lastPrice:price,sec:Array(60).fill('')};
 }
 cur.lastPrice=price;
 let col=sign(price-cur.open);
 if(cur.full){
  let idx=Z(59,A(0,F(age/tf*60)));
  cur.sec[idx]=col>0?'G':col<0?'R':'D'}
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
 let db=st.db,cur=st.cur,mo=money1(db.main.seq),sh=loadShadow(tf),gmo=money1(db.afterGreen.seq),dmo=money1(sh.dur40.seq);
 HEAD.textContent=m+' · উল্টো রঙ '+(tf==300?'5m':'1m');
 [BA,B1,B5].forEach((b,i)=>{let on=(i==0&&!MAN)||(i==1&&MAN==60)||(i==2&&MAN==300);
  b.style.background=on?'lime':'#222';b.style.color=on?'#000':'#fff'});
 if(cur.signalDir>0){BIG.textContent='UP ↑';BIG.style.color='#0f0'}
 else if(cur.signalDir<0){BIG.textContent='DOWN ↓';BIG.style.color='#f44'}
 else{BIG.textContent='WAIT';BIG.style.color='#ffeb3b'}
 minB.textContent=cur.signalDir>0?'↑':cur.signalDir<0?'↓':'•';
 minB.style.background=cur.signalDir>0?'#063':cur.signalDir<0?'#600':'#333';
 INFO.innerHTML='আগের ক্যান্ডেল <b>'+colName(cur.prevCol)+'</b> · এই ক্যান্ডেল এখন '+colName(st.col)+
  '<br>দাম '+fmtP(price)+' · বয়স '+F(st.age)+'সে · শেষ হতে '+Math.max(0,Math.ceil(tf-st.age))+'সে'+
  (cur.full?'':'<br>চালুর ক্যান্ডেল গোনা হচ্ছে না, পরেরটা থেকে');
 COUNT.innerHTML=
  '<b>জয় '+fc(db.main)+'</b> · লক্ষ্য ২০০'+
  '<br><span style="background:#123d1a;padding:1px 5px;border-radius:4px">★ সবুজের পর DOWN '+fc(db.afterGreen)+' · ফ্ল্যাট '+fmtU(gmo.flat)+' · MTG '+fmtU(gmo.mtg)+'</span> · লালের পর UP '+fc(db.afterRed)+
  '<br>ছায়া বেশিরভাগ রঙ ≥'+(tf==300?200:40)+'সে উল্টো '+fc(sh.dur40)+' · ফ্ল্যাট '+fmtU(dmo.flat)+' · MTG '+fmtU(dmo.mtg)+
  '<br>ছায়া <'+(tf==300?200:40)+'সে উল্টো '+fc(sh.durLt40)+
  '<br>ক্রম ['+(db.main.seq.slice(-40)||'—')+']'+
  '<br>ফ্ল্যাট '+fmtU(mo.flat)+' · 1-step MTG '+fmtU(mo.mtg)+' ইউনিট @90%'+
  (mo.pending?' (শেষ হারে MTG বাকি)':'')+
  '<br>ডাটা জমেছে '+loadData(m).length+' ক্যান্ডেল';
}
function processQuote(m,a,price,history){
 NOW=a;
 if(SYM!=m){SYM=m;L=[];K='';LASTA=0;DBS={};SESS={};CURC={60:null,300:null};LASTCOL={60:[],300:[]}}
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
 if(!confirm('এই পেয়ার ও timeframe-এর মূল উল্টো রঙ হিসাব মুছে ফ্রেশ শুরু হবে। ছায়া টেস্ট ও ডাটা কালেক্টর মুছবে না। নিশ্চিত?'))return;
 DBS[TF]=newLog();saveDB(SYM,TF);
 if(CURC[TF])CURC[TF].full=0;
 U()};
function line(name,c,money){let s=name+' '+fc(c)+' ক্রম['+(c.seq||'—')+']';
 if(money){let mo=money1(c.seq);
  s+=' ফ্ল্যাট '+fmtU(mo.flat)+' · 1-step MTG '+fmtU(mo.mtg)+' ইউনিট @90%'+
  (mo.pending?' (শেষ হারে MTG বাকি)':'')}
 return s+(c.excl?' · বাদ '+c.excl:'')}
function report(){
 let tf=TF,db=loadDB(SYM,tf),cur=CURC[tf],sh=loadShadow(tf);
 let pairLines=Object.keys(sh.byPair).sort().map(k=>line('  '+k,sh.byPair[k],1)).join('\n')||'  —';
 let hourLines=Object.keys(sh.byHour).sort((a,b)=>a-b).map(k=>line('  '+String(k).padStart(2,'0')+':00',sh.byHour[k],1)).join('\n')||'  —';
 return 'qopp রিপোর্ট · '+new Date().toLocaleString()+
 '\nপেয়ার: '+SYM+' · timeframe: '+(tf==300?'5m':'1m')+
 '\nনিয়ম: আগের সম্পূর্ণ ক্যান্ডেল সবুজ শেষ হলে এই ক্যান্ডেলে DOWN, লাল শেষ হলে UP। জয়/হার এই ক্যান্ডেলের শেষ রঙে, doji বাদ। চালুর চলতি ক্যান্ডেল গোনা হয় না। শুধু সিগনাল, অটো ট্রেড নয়।'+
 '\nএখন: সিগনাল '+(cur&&cur.signalDir>0?'UP ↑':cur&&cur.signalDir<0?'DOWN ↓':'WAIT')+
 ' · আগের ক্যান্ডেল '+(cur?colName(cur.prevCol):'—')+
 ' · বয়স '+(cur?F(NOW-cur.ct):'—')+'সে'+
 '\nশেষ ক্যান্ডেলের রঙ: '+(LASTCOL[tf].map(colName).join(' · ')||'—')+
 '\n'+line('মোট জয়',db.main,1)+
 '\n'+line('সবুজের পর DOWN',db.afterGreen,0)+
 '\n'+line('লালের পর UP',db.afterRed,0)+
 '\n★ সবুজের পর DOWN আলাদা টাকা: '+line('সবুজ→লাল',db.afterGreen,1)+
 '\nছায়া টেস্ট (ফ্রেশ qoppshadow লগ, মূল হিসাব বদলায় না; আগের ক্যান্ডেল পুরো দেখা হলেই গোনে):'+
 '\n'+line('বেশিরভাগ রঙ ≥'+(tf==300?200:40)+'সে, উল্টো দিকে',sh.dur40,1)+
 '\n'+line('বেশিরভাগ রঙ <'+(tf==300?200:40)+'সে, উল্টো দিকে',sh.durLt40,1)+
 '\nপেয়ার অনুযায়ী মূল সিগনাল (ছায়া শুরুর পর থেকে):\n'+pairLines+
 '\nঘণ্টা অনুযায়ী মূল সিগনাল (ফোনের সময়, ছায়া শুরুর পর থেকে):\n'+hourLines+
 '\nডাটা জমেছে '+loadData(SYM).length+' ক্যান্ডেল (কালেক্টর চলছে, CSV/JSON বোতামে কপি হয়)'+
 '\nলক্ষ্য ২০০ সিগনাল: 118+ জয় শক্ত ইঙ্গিত, 106–117 প্রমাণ নয়, 105 বা কম বাদ। ব্রেক-ইভেন 90% পেআউটে 52.6%। ডেমো টেস্ট, প্রমাণিত নয়।'}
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
  try{localStorage.setItem('qopppos:'+elm.id,JSON.stringify(p))}catch(_){}});
 elm.addEventListener('pointerup',()=>{drag=0;if(!moved&&onTap)onTap()});
 elm.addEventListener('pointercancel',()=>{drag=0});
 try{let p=JSON.parse(localStorage.getItem('qopppos:'+elm.id));
  if(p){elm.style.left=p.x+'px';elm.style.top=p.y+'px';elm.style.right='auto'}}catch(_){}}
makeDrag(d,null);
makeDrag(minB,()=>{minB.style.display='none';d.style.display='block'});
el('qmin').onclick=()=>{d.style.display='none';minB.style.display='flex'};
window.__qopp={processQuote,report,money1,clampPanel,
 getData:m=>loadData(m),exportCSV,exportJSON,
 getDB:(m,tf)=>loadDB(m,tf),getShadow:tf=>loadShadow(tf),setTF:tf=>{TF=tf;MAN=tf},
 getCur:tf=>CURC[tf]};
U();setInterval(U,500);
}catch(e){alert('qopp: '+e.message)}})();
