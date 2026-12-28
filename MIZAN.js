// qsh1 — ছায়া১ সিগনাল অ্যালার্ট (2026-12-28)
// শুধু সিগনাল দেখায়, অটো ট্রেড/ক্লিক করে না। ট্রেড নিজে বসাতে হবে।
// নিয়ম: একই ক্যান্ডেলে ছাপা (২ দশমিকে দেখানো) সর্বোচ্চ টিক গতির
// সংখ্যা ২য় বা তার পরেরবার বদলে নতুন সর্বোচ্চ উঠলে, 1m-এ ৩০সে /
// 5m-এ ১৫০সে-র মধ্যে, শেষ ৫সে-তে বায়ার টিক >=60% হলে UP,
// সেলার টিক >=60% হলে DOWN। প্রতি ক্যান্ডেলে একবার। প্রথম ছাপা গতি
// গোনা নয়; ছাপা সংখ্যা না বদলালে ভেতরের ওঠানামা বদল নয়।
// টিক গতি = এই ক্যান্ডেলের ভেতরে গত ৫সে-র টিক / ৫ (টিক/সে)।
// বায়ার টিক = আগের টিকের চেয়ে দাম বেড়েছে, সেলার = কমেছে,
// সমান হলে আগের রঙ। জয়/হার এন্ট্রি দাম থেকে ক্যান্ডেলের শেষ দামে;
// সমান হলে গোনা নয়, একই স্টেপ আবার।
// ৪-স্টেপ MTG স্টেক শুধু দেখানো হয়: 1-2-4-8। জিতলে সাইকেল জয়,
// পরের সিগনাল আবার স্টেপ১। স্টেপ৪ হারলে সাইকেল হার, আবার স্টেপ১।
// ফ্রেশ লগ qsh1 / qsh1-5m, পেয়ার অনুযায়ী আলাদা। চালুর চলতি
// ক্যান্ডেল গোনা হয় না। ডেমো টেস্ট; ছায়া১ আগের ২০০-তে 106 (53%),
// প্রমাণিত নয়। অর্ধেক সেকেন্ড পরপর দেখায় মাঝের টিক মিস হতে পারে।
(()=>{try{
let D=document,F=Math.floor,A=Math.max,Z=Math.min;
['qsh1','qsh1min','qsp','qtm','qspmin','qtmmin'].forEach(i=>D.getElementById(i)?.remove());
let d=D.createElement('div');d.id='qsh1';
d.style.cssText='position:fixed;top:8px;left:4px;z-index:99999;background:#000;color:#fff;border:2px solid #9fd8a8;border-radius:10px;font:14px Arial;touch-action:none;width:94vw;max-width:430px;padding:8px;box-sizing:border-box;user-select:none;-webkit-user-select:none';
d.innerHTML=
'<div style="display:flex;justify-content:space-between;align-items:center;gap:4px;flex-wrap:wrap">'+
'<b id=qhead style="font-size:15px">ছায়া১ অ্যালার্ট</b>'+
'<span><button id=qba>অটো</button> <button id=qb1>1m</button> <button id=qb5>5m</button></span>'+
'<span><button id=qmin>—</button> <button id=qreset>রিসেট</button> <button id=qcopy>রিপোর্ট কপি</button></span></div>'+
'<div id=qbig style="text-align:center;font-size:54px;font-weight:bold;line-height:1.15;margin:6px 0;color:#ffeb3b">অপেক্ষা…</div>'+
'<div id=qstake style="text-align:center;font-size:22px;font-weight:bold;color:#8ef"></div>'+
'<div id=qinfo style="text-align:center;font-size:16px;line-height:1.45;margin-top:4px"></div>'+
'<div id=qcount style="text-align:center;font-size:15px;line-height:1.45;margin-top:4px;color:#cfc"></div>'+
'<div style="text-align:center;font-size:12px;color:#aaa;margin-top:4px">শুধু সিগনাল, অটো ট্রেড নয় · ডেমো টেস্ট · প্রমাণিত নয় (আগে 106/200, 53%)</div>';
D.body.appendChild(d);
let el=id=>D.getElementById(id),
 HEAD=el('qhead'),BIG=el('qbig'),STAKE=el('qstake'),INFO=el('qinfo'),COUNT=el('qcount'),
 BA=el('qba'),B1=el('qb1'),B5=el('qb5');
[BA,B1,B5,el('qmin'),el('qreset'),el('qcopy')].forEach(b=>{b.style.cssText='font-size:13px;padding:4px 7px;border-radius:6px;border:1px solid #888;background:#222;color:#fff'});
let minB=D.createElement('div');minB.id='qsh1min';minB.textContent='•';
minB.style.cssText='position:fixed;top:8px;right:8px;z-index:99999;width:54px;height:54px;border-radius:50%;background:#063;color:#fff;font:bold 26px Arial;display:none;align-items:center;justify-content:center;touch-action:none;user-select:none;-webkit-user-select:none;box-shadow:0 0 14px #0f0;animation:qsh1pulse 1.2s infinite';
let sty=D.createElement('style');sty.textContent='@keyframes qsh1pulse{0%{transform:scale(1)}50%{transform:scale(1.12)}100%{transform:scale(1)}}';
D.head.appendChild(sty);D.body.appendChild(minB);

let S=null,Y='',PF=0,MAN=0,TF=60,SYM='',NOW=0,LASTA=0,LASTPRICE=0,LASTTDIR=0,FIRSTOBS=0,REALQ=0,K='';
let L=[],TBUF=[],DBUF=[],ST={60:{},300:{}},DBS={},SESS={},LASTSIG=null,CUR={speed:null,ratio:null,age:0,rem:0,changes:0};
let STAKES=[1,2,4,8];
function validity(tf){return tf==300?150:30}
function printedSpeed(v){return Math.round(v*100)/100}
function fmt(v){return v==null||!isFinite(v)?'—':(+v).toFixed(2)}
function fmtP(v){return v==null||!isFinite(v)?'—':String(+v)}
function fmtU(v){return (v>0?'+':'')+v.toFixed(2)}
function tickSpeed(buf,t,ct,firstObs){
 if(t-ct<5||(firstObs!=null&&t-firstObs<5))return null;
 let c=0;for(let i=buf.length-1;i>=0;i--){
  if(buf[i]>=ct&&buf[i]>t-5&&buf[i]<=t)c++;
  else if(buf[i]<=t-5)break}
 return c/5}
function buyerRatio(dbuf,t,ct){
 let b=0,n=0;
 for(let i=dbuf.length-1;i>=0;i--){let e=dbuf[i];
  if(e.t<=t-5)break;
  if(e.t>=ct&&e.t<=t&&e.d){n++;if(e.d>0)b++}}
 return n>=5?{ratio:b/n,buyer:b,total:n}:null}
function shadow1Dir(ratio){
 if(ratio==null)return 0;
 if(ratio>=0.60)return 1;
 if(ratio<=0.40)return -1;
 return 0}
function resolveEntry(dir,entry,close){
 if(close==entry)return 0;
 return (close>entry)==(dir>0)?1:-1}
function newState(){return{printed:0,changes:0,signalled:0,n:0}}
function updSpeed(st,speed,t,ct,tf){
 st.n++;
 let printed=printedSpeed(speed);
 if(st.changes==0){st.changes=1;st.printed=printed;
  return{change:1,speed:printed,elapsed:t-ct,reason:'first'}}
 if(printed<=st.printed+1e-9)return null;
 st.changes++;st.printed=printed;
 return{change:st.changes,speed:printed,elapsed:t-ct,
  reason:t-ct>validity(tf)?'late':'newmax'}}
function moneySeq(seq){
 let flat=0,mtg=0,step=1,w=0,l=0,cycleW=0,cycleL=0,stepWins=[0,0,0,0];
 for(let ch of seq||''){
  let stake=STAKES[step-1];
  if(ch=='W'){w++;flat+=0.9;mtg+=stake*0.9;cycleW++;stepWins[step-1]++;step=1}
  else if(ch=='L'){l++;flat-=1;mtg-=stake;
   if(step>=4){cycleL++;step=1}else step++}}
 return{flat:flat,mtg:mtg,w:w,l:l,cycleW:cycleW,cycleL:cycleL,stepWins:stepWins,nextStep:step}}
function key(m,tf){return (tf==300?'qsh1-5m:':'qsh1:')+m}
function newLog(a,cm,tf){return{s:a,firstFull:cm+tf,pending:[],seen:[],seq:'',w:0,t:0,excl:0,cycleW:0,cycleL:0,stepWins:[0,0,0,0],curStep:1,last:null}}
function loadDB(m,tf,a,cm){
 if(DBS[tf])return DBS[tf];
 let db;try{db=JSON.parse(localStorage.getItem(key(m,tf)))}catch(_){}
 if(!db||!db.pending||!db.stepWins){db=newLog(a,cm,tf);
  try{localStorage.setItem(key(m,tf),JSON.stringify(db))}catch(_){}}
 DBS[tf]=db;return db}
function saveDB(m,tf){try{localStorage.setItem(key(m,tf),JSON.stringify(DBS[tf]))}catch(_){}}
function applyResult(db,p,r){
 if(r==0){db.excl++;return}
 db.t++;db.seq+=r>0?'W':'L';if(db.seq.length>600)db.seq=db.seq.slice(-600);
 if(r>0){db.w++;db.cycleW++;db.stepWins[p.step-1]++;db.curStep=1}
 else if(p.step>=4){db.cycleL++;db.curStep=1}
 else db.curStep=p.step+1;
 db.last={dir:p.dir,entry:p.entry,step:p.step,result:r,ct:p.ct}}
function resolvePending(m,tf,points,cm){
 let db=loadDB(m,tf,NOW,cm),changed=0,by={};
 points.forEach(p=>{let t=p.time>1e11?p.time/1000:+p.time,v=+p.value;
  if(!isFinite(t+v)||v<=0)return;
  let kk=F(t/tf)*tf,c=by[kk]||(by[kk]={time:kk,o:v,c:v,ot:t,ct2:t});
  if(t<c.ot){c.ot=t;c.o=v} if(t>=c.ct2){c.ct2=t;c.c=v}});
 db.pending=db.pending.filter(p=>{
  if(p.ct>=cm)return true;
  let c=by[p.ct];if(!c)return true;
  applyResult(db,p,resolveEntry(p.dir,p.entry,c.c));
  changed=1;return false});
 if(changed)saveDB(m,tf);
 return by}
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
function render(m,tf,price){
 let db=loadDB(m,tf,NOW,F(NOW/tf)*tf),money=moneySeq(db.seq);
 HEAD.textContent=m+' · ছায়া১ '+(tf==300?'5m':'1m');
 [BA,B1,B5].forEach((b,i)=>{let on=(i==0&&!MAN)||(i==1&&MAN==60)||(i==2&&MAN==300);
  b.style.background=on?'lime':'#222';b.style.color=on?'#000':'#fff'});
 let pend=db.pending[db.pending.length-1];
 if(pend){
  BIG.textContent=pend.dir>0?'UP ↑':'DOWN ↓';
  BIG.style.color=pend.dir>0?'#0f0':'#f44';
  STAKE.textContent='স্টেপ '+pend.step+'/4 · স্টেক '+STAKES[pend.step-1]+' ইউনিট · এন্ট্রি '+fmtP(pend.entry);
  minB.textContent=pend.dir>0?'↑':'↓';
  minB.style.background=pend.dir>0?'#063':'#600';
 }else{
  BIG.textContent='অপেক্ষা…';BIG.style.color='#ffeb3b';
  STAKE.textContent='পরের সিগনাল: স্টেপ '+db.curStep+'/4 · স্টেক '+STAKES[db.curStep-1]+' ইউনিট';
  minB.textContent='•';minB.style.background='#063';
 }
 let rem=Z(0,Math.ceil(CUR.rem)),age=F(CUR.age);
 INFO.innerHTML='দাম '+fmtP(price)+' · ক্যান্ডেল শেষ হতে '+rem+'সে · বয়স '+age+'সে (সীমা '+validity(tf)+'সে)<br>'+
  'টিক গতি '+fmt(CUR.speed)+'/সে · ছাপা বদল '+CUR.changes+' বার · বায়ার '+
  (CUR.ratio==null?'—':Math.round(CUR.ratio*100)+'%')+' (UP ≥60%, DOWN ≤40%)';
 COUNT.innerHTML='সিগনাল '+db.w+'/'+db.t+(db.t?' ('+Math.round(db.w/db.t*100)+'%)':'')+
  ' · সাইকেল জয় '+db.cycleW+' · সাইকেল হার '+db.cycleL+
  ' · ধাপে জয় '+db.stepWins.join('/')+'<br>'+
  'ক্রম['+(db.seq.slice(-40)||'—')+'] ফ্ল্যাট '+fmtU(money.flat)+' · 4-স্টেপ MTG '+fmtU(money.mtg)+' ইউনিট @90%'+
  (db.excl?' · সমান বাদ '+db.excl:'');
}
function processQuote(m,a,price,history){
 NOW=a;
 if(SYM!=m){SYM=m;L=[];K='';TBUF=[];DBUF=[];LASTTDIR=0;FIRSTOBS=0;LASTA=0;LASTPRICE=0;
  ST={60:{},300:{}};DBS={};SESS={};LASTSIG=null}
 if(!SESS[60]){SESS[60]=F(a/60)*60+60;SESS[300]=F(a/300)*300+300}
 if(!FIRSTOBS)FIRSTOBS=a;
 let k=a+'_'+price;
 if(k!=K&&a>=LASTA){K=k;LASTA=a;REALQ=Date.now()/1000;
  L.push({time:a,value:price});if(L.length>20000)L=L.slice(-10000);
  TBUF.push(a);while(TBUF.length&&TBUF[0]<a-400)TBUF.shift();
  let td=LASTPRICE?(price>LASTPRICE?1:price<LASTPRICE?-1:LASTTDIR):0;
  if(td)LASTTDIR=td;
  DBUF.push({t:a,d:td});while(DBUF.length&&DBUF[0].t<a-400)DBUF.shift()}
 LASTPRICE=price;
 let estNow=a+A(0,Z(5,Date.now()/1000-(REALQ||Date.now()/1000))),
  points=(history||[]).concat(L);
 [60,300].forEach(f=>{
  let ct=F(estNow/f)*f,db=loadDB(m,f,a,ct);
  resolvePending(m,f,points,ct);
  Object.keys(ST[f]).forEach(c=>{if(+c<ct-f)delete ST[f][c]});
  let ts=tickSpeed(TBUF,estNow,ct,FIRSTOBS);
  if(f==TF){CUR.rem=ct+f-estNow;CUR.age=estNow-ct;CUR.speed=ts;
   let br=buyerRatio(DBUF,estNow,ct);CUR.ratio=br?br.ratio:null;
   CUR.changes=ST[f][ct]?ST[f][ct].changes:0}
  if(ts==null)return;
  let st=ST[f][ct]||(ST[f][ct]=newState()),
   ev=updSpeed(st,ts,estNow,ct,f);
  if(f==TF)CUR.changes=st.changes;
  if(!ev||ev.change<2||ev.reason!='newmax'||st.signalled)return;
  if(ct<A(db.firstFull,SESS[f]||0))return;
  let br=buyerRatio(DBUF,estNow,ct),sd=br?shadow1Dir(br.ratio):0;
  if(!sd)return;
  let sk=ct+'_sh1';
  if(db.seen.includes(sk)){st.signalled=1;return}
  db.seen.push(sk);while(db.seen.length>400)db.seen.shift();
  let sig={ct:ct,dir:sd,entry:price,t:estNow,ratio:br.ratio,speed:ev.speed,change:ev.change,step:db.curStep};
  db.pending.push(sig);st.signalled=1;saveDB(m,f);
  if(f==TF){LASTSIG=sig;try{navigator.vibrate&&navigator.vibrate(200)}catch(_){}}
 });
 render(m,TF,price);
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
 if(!confirm('ছায়া১-এর এই পেয়ার ও timeframe-এর হিসাব মুছে ফ্রেশ শুরু হবে। নিশ্চিত?'))return;
 let tf=TF,cm=F(NOW/tf)*tf;
 DBS[tf]=newLog(NOW,cm,tf);saveDB(SYM,tf);
 if(ST[tf][cm])ST[tf][cm].signalled=1;
 render(SYM,tf,LASTPRICE)};
function report(){
 let tf=TF,db=loadDB(SYM,tf,NOW,F(NOW/tf)*tf),money=moneySeq(db.seq),
  pend=db.pending[db.pending.length-1];
 return 'ছায়া১ অ্যালার্ট রিপোর্ট · '+new Date().toLocaleString()+
 '\nপেয়ার: '+SYM+' · timeframe: '+(tf==300?'5m':'1m')+
 '\nনিয়ম: ছাপা সর্বোচ্চ টিক গতির ২য়/পরের বদল '+validity(tf)+'সে-র মধ্যে ও শেষ ৫সে-তে বায়ার >=60% UP / সেলার >=60% DOWN, প্রতি ক্যান্ডেলে একবার। জয়/হার এন্ট্রি দাম থেকে শেষ দামে। শুধু সিগনাল, অটো ট্রেড নয়।'+
 '\nএখন: '+(pend?((pend.dir>0?'UP ↑':'DOWN ↓')+' স্টেপ '+pend.step+'/4 স্টেক '+STAKES[pend.step-1]+' এন্ট্রি '+fmtP(pend.entry)):'অপেক্ষা, পরের স্টেপ '+db.curStep+'/4 স্টেক '+STAKES[db.curStep-1])+
 '\nসিগনাল '+db.w+'/'+db.t+(db.t?' ('+Math.round(db.w/db.t*100)+'%)':'')+
 ' · সাইকেল জয় '+db.cycleW+' · সাইকেল হার '+db.cycleL+' · ধাপে জয় '+db.stepWins.join('/')+' · সমান বাদ '+db.excl+
 '\nক্রম['+(db.seq||'—')+'] ফ্ল্যাট '+fmtU(money.flat)+' ইউনিট · 4-স্টেপ MTG (1-2-4-8) '+fmtU(money.mtg)+' ইউনিট @90% পেআউট'+
 '\nব্রেক-ইভেন 90% পেআউটে 52.6%। ডেমো টেস্ট, প্রমাণিত নয় (আগের ছায়া১ 106/200, 53%)।'}
el('qcopy').onclick=async()=>{
 let txt=report(),btn=el('qcopy');
 try{await navigator.clipboard.writeText(txt)}
 catch(_){let ta=D.createElement('textarea');ta.value=txt;D.body.appendChild(ta);
  ta.select();try{D.execCommand('copy')}catch(__){}ta.remove()}
 btn.textContent='কপি হয়েছে ✓';setTimeout(()=>btn.textContent='রিপোর্ট কপি',1500)};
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
  try{localStorage.setItem('qsh1pos:'+elm.id,JSON.stringify(p))}catch(_){}});
 elm.addEventListener('pointerup',()=>{drag=0;if(!moved&&onTap)onTap()});
 elm.addEventListener('pointercancel',()=>{drag=0});
 try{let p=JSON.parse(localStorage.getItem('qsh1pos:'+elm.id));
  if(p){elm.style.left=p.x+'px';elm.style.top=p.y+'px';elm.style.right='auto'}}catch(_){}}
makeDrag(d,null);
makeDrag(minB,()=>{minB.style.display='none';d.style.display='block'});
el('qmin').onclick=()=>{d.style.display='none';minB.style.display='flex'};
window.__qsh1={tickSpeed,buyerRatio,shadow1Dir,updSpeed,newState,resolveEntry,moneySeq,clampPanel,processQuote,report,validity,printedSpeed,
 getDB:(m,tf)=>loadDB(m,tf,NOW,F(NOW/tf)*tf),setTF:tf=>{TF=tf;MAN=tf}};
U();setInterval(U,500);
}catch(e){alert('qsh1: '+e.message)}})();
