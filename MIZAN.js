// qsp8 — টিক গতি বদল লাইভ টেস্ট (2026-12-27)
// টিক গতি = এই ক্যান্ডেলের ভেতরে গত ৫ সেকেন্ডে কয়টা টিক এসেছে / ৫
// (টিক/সে), দশমিকসহ। প্রথম ৫ সেকেন্ডের অসম্পূর্ণ জানালা বাদ।
// প্রতি ক্যান্ডেলের উপরে শুধু সর্বোচ্চ টিক গতি (সাদা)। নিচে কিছু নয়।
// নিয়ম: ক্যান্ডেলের উপরে ছাপা (২ দশমিকে দেখানো) সর্বোচ্চ গতির
// সংখ্যাটাই শুধু গোনা হয়। ছাপা সংখ্যা না বদলালে ভেতরের ছোট
// ওঠানামা বদল নয়। প্রথম ছাপা গতি আলাদা দেখানো, গোনা হয় না।
// দ্বিতীয়বার ছাপা সংখ্যা বদলে নতুন সর্বোচ্চ উঠলে, ওই মুহূর্তে ক্যান্ডেল সবুজ থাকলে
// UP, লাল থাকলে DOWN — জয়/হার ওই ক্যান্ডেলের শেষ রঙে। তৃতীয়বার
// ছাপা সংখ্যা বদলালে একই নিয়মে আলাদা কাউন্টার। 1m-এ ৩০ সেকেন্ডের
// মধ্যে হতে হবে, 5m-এ ১৫০ সেকেন্ডের মধ্যে; পার হলে বাতিল, গোনা নয়।
// doji অবস্থায় বদল হলে সিগনাল নয়; শেষ রঙ doji হলে গোনা নয়।
// ছায়া-কাউন্টার (মূল হিসাব অক্ষত, আলাদা ফ্রেশ লগ qsp8shadow):
// ছায়া১ গতি+দিক: ২য়/পরের ছাপা নতুন সর্বোচ্চ ৩০সে-র মধ্যে ও শেষ
// ৫সে-তে বায়ার টিক >=60% হলে UP, সেলার >=60% হলে DOWN। প্রতি
// ক্যান্ডেলে একবার। জয়/হার এন্ট্রি দাম থেকে ক্যান্ডেলের শেষ দামে।
// নতুন ৩ ছায়া-পরীক্ষা (ফ্রেশ লগ qsp8tests, মূল/ছায়া অক্ষত):
// পরীক্ষা১ মূল ২য়/৩য় এন্ট্রি দামে, পরীক্ষা২ ছায়া১/২-এর উল্টো দিক
// এন্ট্রি দামে, পরীক্ষা৩ মূল ২য়/৩য় পরের ক্যান্ডেলের রঙে।
// ছায়া২ ক্লান্তি: টিক গতি সর্বোচ্চ থেকে >=40% কমে গেলে ৩০সে-র
// মধ্যে ক্যান্ডেলের রঙের উল্টো দিকে, প্রতি ক্যান্ডেলে একবার,
// জয়/হার এন্ট্রি দাম থেকে শেষ দামে। মূল কাউন্টার শেষ রঙে, ছায়া
// এন্ট্রি দামে — দুটো আলাদা বিচার, রিপোর্টে লেখা থাকবে।
// লাফ পরীক্ষা (ফ্রেশ লগ qsp8jump): প্রতি টিকে দামের লাফ পয়েন্টে,
// গত ৫সে গড় লাফের ছাপা সর্বোচ্চ ক্যান্ডেলের নিচে (আকাশি)।
// ২য়/৩য় ছাপা নতুন সর্বোচ্চ ৩০সে-র মধ্যে, দিক ক্যান্ডেলের রঙে;
// বিচার পরের ক্যান্ডেলের রঙে ও এন্ট্রি দামে আলাদা কাউন্টার।
// শুধু পুরো লাইভ দেখা ক্যান্ডেলে লেবেল ও গণনা। লগ qsp8/qsp8-5m ফ্রেশ।
// প্রতিটা কাউন্টারে জয়/হারের ক্রম (W/L) এই আপডেট থেকে রেকর্ড হয়;
// আগের হিসাবের ক্রম জানা নেই বলে ক্রম শুরুর আগের জয়/মোট আলাদা লেখা থাকে।
// রিপোর্টে ক্রম থেকে 90% পেআউটে ফ্ল্যাট ও 1-step MTG ইউনিট হিসাব হয়।
// ড্যাশবোর্ড যেকোনো জায়গা ধরে ৪ দিকে, উপরে আংশিক স্ক্রিনের বাইরেও টানা যায়, মিনিমাইজে বৃত্ত।
// অর্ধেক সেকেন্ড পরপর দেখায় মাঝের টিক মিস হতে পারে। ডেমো টেস্ট, সিগনাল নয়।
(()=>{try{
let{max:A,min:Z,abs:B,floor:F}=Math,D=document,W=innerWidth*.96-10|0,H=innerHeight*.40-20|0,d=D.createElement('div');
['qsp','qtm','qspmin','qtmmin','qspstyle','qtmstyle'].forEach(i=>D.getElementById(i)?.remove());d.id='qsp';
d.style.cssText='position:fixed;top:8px;left:4px;z-index:99999;background:#000;color:#fff;border:1px solid #9fd8a8;font:13px Arial;touch-action:none;width:'+(W+2)+'px';
d.innerHTML='<div id=tdrag style="background:#063;color:#fff;text-align:center;font-size:15px;font-weight:bold;padding:7px 0;touch-action:none;user-select:none;-webkit-user-select:none;cursor:move">✥ যেকোনো জায়গা ধরে ৪ দিকে টানো ← ↑ ↓ →</div>'
+'<b id=ti style="font-size:19px">টিক গতি বদল টেস্ট</b> <button id=tauto style="font-size:14px;padding:2px 8px">অটো</button> <button id=t1 style="font-size:14px;padding:2px 8px">1m</button> <button id=t5 style="font-size:14px;padding:2px 8px">5m</button>'
+'<span id=tt style="float:right;color:#ff0;font-size:16px;font-weight:bold">--</span><button id=tx style=float:right>x</button><button id=tr style="float:right;font-size:14px;padding:2px 8px">রিসেট</button><button id=tmin style="float:right;font-size:16px;padding:2px 9px" title="মিনিমাইজ">—</button>'
+'<div style="font-size:13px;padding:1px 0"><span id=tpair style="color:#8ef"></span><button id=trep style="float:right;font-size:13px;padding:2px 8px">রিপোর্ট কপি</button></div>'
+'<div id=tmeter style="font-size:16px;font-weight:bold;padding:2px 0">চলতি টিক গতি --/সে</div>'
+'<div style="background:#222;height:12px;margin:2px 0"><div id=tbar style="background:#888;height:12px;width:0%"></div></div>'
+'<div id=tcount style="font-size:15px;font-weight:bold;color:#ff0;padding:1px 0">২য় বদল 0/0 · ৩য় বদল 0/0</div>'
+'<div id=tshadow style="font-size:14px;font-weight:bold;color:#8ef;padding:1px 0">ছায়া১ গতি+দিক 0/0 · ছায়া২ ক্লান্তি 0/0</div>'
+'<div id=tseq style="font-size:13px;font-weight:bold;color:#9f9;padding:1px 0;word-break:break-all">ছায়া১ ক্রম (এই আপডেট থেকে): —</div>'
+'<div id=tjump style="font-size:14px;font-weight:bold;color:#8ef;padding:1px 0;white-space:pre-line">লাফ পরীক্ষা ২য় 0/0 · ৩য় 0/0</div>'
+'<div id=ttest style="font-size:14px;font-weight:bold;color:#fc8;padding:1px 0;white-space:pre-line">পরীক্ষা১ এন্ট্রি দামে ২য় 0/0 · ৩য় 0/0</div>'
+'<div style="font-size:13px;color:#ccc;padding:1px 0"><b style="color:#fff">ক্যান্ডেলের উপরে সাদা = সর্বোচ্চ টিক গতি (/সে) · নিচে আকাশি = সর্বোচ্চ গড় লাফ (পয়েন্ট)</b></div>'
+'<canvas id=tc width='+W+' height='+H+' style=display:block>';
D.body.append(d);
let q=id=>d.querySelector('#'+id),I=q('ti'),BA=q('tauto'),B1=q('t1'),B5=q('t5'),T=q('tt'),BX=q('tx'),BR=q('tr'),BM=q('tmin'),PR8=q('tpair'),RP=q('trep'),MT=q('tmeter'),MBAR=q('tbar'),CT=q('tcount'),SH=q('tshadow'),SQ=q('tseq'),TS=q('ttest'),JM=q('tjump'),x=q('tc').getContext('2d'),
S,Y,PF,j,K='',L=[],n=0,CM=0,NOW=0,PR='',TF=60,MAN=0,REP='qsp8 রিপোর্ট · এখনো ডাটা আসেনি',
SESS={},TBUF=[],DBUF=[],JBUF=[],LASTTDIR=0,FIRSTOBS=0,REALQ=0,ST={60:{},300:{}},DBS={},SHDBS={},TSDBS={},JDBS={},CURTSPD=0,CURDIR=0,LASTA=0,LASTPRICE=0,CURJUMP=0,CURJMAX1=0,DEC=5,
OPEN={60:{ct:-1,p:0},300:{ct:-1,p:0}},LASTEV={60:null,300:null},LASTJEV={60:null,300:null},
E=s=>I.textContent=s,V=setInterval(U,500);
BX.onclick=()=>{clearInterval(V);d.remove();MB.remove()};
BR.onclick=()=>{if(PR&&confirm(PR+' '+(TF==300?'5m':'1m')+
 ' মূল ২য়/৩য়, ছায়া১/২, পরীক্ষা১/২/৩ ও লাফ পরীক্ষা সব হিসাব মুছে ফ্রেশ শুরু করবে? চলতি ক্যান্ডেল গোনা হবে না।')){
 let db=newLog(NOW,CM,TF);DBS[TF]=db;
 localStorage.setItem(key(PR,TF),JSON.stringify(db));
 let sdb=newShadowLog(NOW,CM,TF);SHDBS[TF]=sdb;
 localStorage.setItem(shadowKey(PR,TF),JSON.stringify(sdb));
 let tdb=newTestLog(NOW,CM,TF);TSDBS[TF]=tdb;
 localStorage.setItem(testKey(PR,TF),JSON.stringify(tdb));
 let jdb=newJumpLog(NOW,CM,TF);JDBS[TF]=jdb;
 localStorage.setItem(jumpKey(PR,TF),JSON.stringify(jdb));
 ST[TF]={};SESS[TF]=CM+TF;LASTEV[TF]=null;LASTJEV[TF]=null;U()}};
let QS=D.createElement('style');QS.id='qspstyle';
QS.textContent='@keyframes qsPulse{0%{box-shadow:0 0 0 0 currentColor;transform:scale(1)}'+
 '50%{box-shadow:0 0 18px 4px currentColor;transform:scale(1.07)}'+
 '100%{box-shadow:0 0 0 0 currentColor;transform:scale(1)}}'+
 '@keyframes qsPop{0%{transform:scale(.4);opacity:0}100%{transform:scale(1);opacity:1}}'+
 '@keyframes qsIn{0%{opacity:0;transform:scale(.96)}100%{opacity:1;transform:scale(1)}}';
D.body.append(QS);
let MB=D.createElement('div');MB.id='qspmin';MB.textContent='গতি';
MB.style.cssText='position:fixed;right:14px;bottom:90px;width:56px;height:56px;border-radius:50%;'+
 'background:#000;color:#9fd8a8;border:2px solid #9fd8a8;font:bold 14px Arial;display:none;'+
 'align-items:center;justify-content:center;z-index:100000;touch-action:none;text-align:center;line-height:56px';
D.body.append(MB);
let clamp=(v,a,b)=>A(a,Z(b,v));
function clampPanel(){let r=d.getBoundingClientRect(),w=r.width||W+2,h=r.height||200,
 lv=parseFloat(d.style.left),tv=parseFloat(d.style.top);
 d.style.left=clamp(isFinite(lv)?lv:4,-(w-80),innerWidth-80)+'px';
 d.style.top=clamp(isFinite(tv)?tv:8,-(h-46),A(-(h-46),innerHeight-46))+'px'}
function clampMB(){if(!MB.style.left)return;
 let lv=parseFloat(MB.style.left),tv=parseFloat(MB.style.top);
 MB.style.left=clamp(isFinite(lv)?lv:4,-40,A(-40,innerWidth-16))+'px';
 MB.style.top=clamp(isFinite(tv)?tv:4,-40,A(-40,innerHeight-16))+'px';
 MB.style.right='auto';MB.style.bottom='auto'}
function savePos(k,el){try{localStorage.setItem(k,JSON.stringify(
 [isFinite(parseFloat(el.style.left))?parseFloat(el.style.left):4,isFinite(parseFloat(el.style.top))?parseFloat(el.style.top):8]))}catch(_){}}
function loadPos(k,el){try{let v=JSON.parse(localStorage.getItem(k));
 if(v&&isFinite(v[0])&&isFinite(v[1])){el.style.left=v[0]+'px';el.style.top=v[1]+'px';
  el.style.right='auto';el.style.bottom='auto'}}catch(_){}}
loadPos('qsp-pos',d);clampPanel();loadPos('qsp-minpos',MB);clampMB();
function makeDrag(el,tgt,clampFn,saveKey,onTap){let dg=null;
 el.addEventListener('pointerdown',e=>{if(e.target.closest&&e.target.closest('button'))return;
  let r=tgt.getBoundingClientRect();
  if(!tgt.style.left){tgt.style.left=r.left+'px';tgt.style.top=r.top+'px';
   tgt.style.right='auto';tgt.style.bottom='auto'}
  dg={id:e.pointerId,x:e.clientX,y:e.clientY,
   l:parseFloat(tgt.style.left)||r.left,t:parseFloat(tgt.style.top)||r.top,moved:0};
  try{el.setPointerCapture(e.pointerId)}catch(_){}
  e.preventDefault()});
 el.addEventListener('pointermove',e=>{if(!dg||e.pointerId!=dg.id)return;
  let dx=e.clientX-dg.x,dy=e.clientY-dg.y;
  dg.moved=A(dg.moved,B(dx)+B(dy));
  tgt.style.left=(dg.l+dx)+'px';tgt.style.top=(dg.t+dy)+'px';clampFn();
  e.preventDefault()});
 let end=e=>{if(!dg||e.pointerId!=dg.id)return;
  let tap=dg.moved<10;dg=null;clampFn();savePos(saveKey,tgt);
  if(tap&&onTap)onTap()};
 el.addEventListener('pointerup',end);
 el.addEventListener('pointercancel',end)}
let reopen=()=>{MB.style.display='none';d.style.display='block';clampPanel();
 d.style.animation='none';void d.offsetWidth;d.style.animation='qsIn .25s ease'};
makeDrag(d,d,clampPanel,'qsp-pos',null); // যেকোনো জায়গা ধরে টানা, বোতাম বাদে
makeDrag(MB,MB,clampMB,'qsp-minpos',reopen);
addEventListener('resize',()=>{clampPanel();clampMB()});
BM.onclick=()=>{d.style.display='none';MB.style.display='flex';
 if(!MB.style.left){let r=MB.getBoundingClientRect();
  MB.style.left=r.left+'px';MB.style.top=r.top+'px'}
 clampMB();savePos('qsp-minpos',MB);
 MB.style.animation='none';void MB.offsetWidth;
 MB.style.animation='qsPop .3s ease,qsPulse 1.6s ease-in-out .3s infinite'};
BA.onclick=()=>{MAN=0;U()};B1.onclick=()=>{MAN=60;U()};B5.onclick=()=>{MAN=300;U()};
RP.onclick=()=>{
 let done=()=>{RP.textContent='কপি হয়েছে ✓';
  setTimeout(()=>RP.textContent='রিপোর্ট কপি',2000)};
 let fallback=()=>{let ta=D.createElement('textarea');ta.value=REP;
  ta.style.cssText='position:fixed;top:0;left:0;opacity:0';D.body.append(ta);
  ta.select();try{D.execCommand('copy');done()}catch(_){RP.textContent='কপি হয়নি'}ta.remove()};
 if(navigator.clipboard&&navigator.clipboard.writeText)
  navigator.clipboard.writeText(REP).then(done,fallback);
 else fallback()};
function key(m,tf){return tf==300?'qsp8-5m:'+m:'qsp8:'+m}
function newLog(s,cm,tf){return{s:s,firstFull:cm+tf,labels:{},pending:[],seen:[],
 c2:{w:0,t:0,seq:'',seqBaseW:0,seqBaseT:0},c3:{w:0,t:0,seq:'',seqBaseW:0,seqBaseT:0},excl:0}}
function validity(tf){return tf==300?150:30}
// ক্রম: এই আপডেটের আগের ফলের ক্রম জানা নেই, তাই পুরনো কাউন্টারে
// seq ফাঁকা থেকে শুরু, seqBase-এ শুরুর আগের জয়/মোট ধরা থাকে।
function ensureSeq(ctr){if(ctr&&ctr.seq===undefined){ctr.seq='';
 ctr.seqBaseW=ctr.w||0;ctr.seqBaseT=ctr.t||0}return ctr}
function ensureAllSeq(db,keys){keys.forEach(k=>ensureSeq(db[k]));return db}
function record(ctr,r){ensureSeq(ctr);ctr.t++;if(r>0)ctr.w++;
 ctr.seq=(ctr.seq+(r>0?'W':'L')).slice(-1000)}
// 90% পেআউটে টাকা: ফ্ল্যাট ১ ইউনিট; 1-step MTG-তে হারলে পরের
// সিগনালে ২ ইউনিট, জিতলে আবার ১। শেষে হার থাকলে MTG বাকি (pending)।
function moneySeq(seq){seq=seq||'';let w=0,l=0,flat=0,mtg=0,stake=1;
 for(let ch of seq){if(ch=='W'){w++;flat+=0.9;mtg+=stake*0.9;stake=1}
  else{l++;flat-=1;mtg-=stake;stake=stake==1?2:1}}
 let r2=v=>Math.round(v*100)/100;
 return{w:w,l:l,n:seq.length,flat:r2(flat),mtg:r2(mtg),pending:stake==2}}
function fmtUnits(v){return (v>0?'+':'')+v.toFixed(2)}
function seqLine(name,ctr){ensureSeq(ctr);let m=moneySeq(ctr.seq);
 return name+' ক্রম['+(ctr.seq||'—')+'] (ক্রম শুরুর আগে '+ctr.seqBaseW+'/'+ctr.seqBaseT+
  ', ক্রমে '+m.w+'W/'+m.l+'L) ফ্ল্যাট '+fmtUnits(m.flat)+' ইউনিট · 1-step MTG '+
  fmtUnits(m.mtg)+' ইউনিট'+(m.pending?' (শেষ হারে MTG বাকি)':'')+' @90% পেআউট'}
// টিক গতি শুধু এই ক্যান্ডেলের ভেতরের টিক দিয়ে: গত ৫ সেকেন্ডের
// টিক সংখ্যা / ৫। ক্যান্ডেল শুরুর ৫ সেকেন্ড আগে বা প্যানেল চালুর
// ৫ সেকেন্ড আগে অসম্পূর্ণ জানালা, তাই null।
function tickSpeed(buf,t,ct,firstObs){
 if(t-ct<5||(firstObs!=null&&t-firstObs<5))return null;
 let c=0;for(let i=buf.length-1;i>=0;i--){
  if(buf[i]>=ct&&buf[i]>t-5&&buf[i]<=t)c++;
  else if(buf[i]<=t-5)break}
 return c/5}
function newState(){return{tmax:0,printed:0,tn:0,n:0,first:0,last:0,changes:0,firstSpeed:0,sh1:0,sh2:0,jmax:0,jprinted:0,jchanges:0,jn:0}}
function printedSpeed(v){return Math.round(v*100)/100}
// একটা গতির নমুনা বসানো। প্রথম গতি = বদল ১, গোনা নয়। আগের
// সর্বোচ্চ ছাড়িয়ে নতুন সর্বোচ্চ উঠলেই বদল বাড়ে। বদল ২/৩ হলে,
// সময়সীমার মধ্যে ও ক্যান্ডেলের রঙ থাকলে সিগনালের ঘটনা ফেরত দেয়।
function updSpeed(st,speed,t,ct,tf,dir){
 if(!st.n)st.first=t;
 st.last=t;st.n++;st.tn++;
 let printed=printedSpeed(speed);
 if(st.changes==0){st.changes=1;st.tmax=printed;st.printed=printed;st.firstSpeed=printed;
  return{change:1,counted:false,reason:'first',speed:printed,elapsed:t-ct,dir:dir}}
 if(printed<=st.printed+1e-9)return null;
 st.changes++;st.tmax=printed;st.printed=printed;speed=printed;
 let ev={change:st.changes,counted:false,speed:speed,elapsed:t-ct,dir:dir};
 if(st.changes!=2&&st.changes!=3){ev.reason='extra';return ev}
 if(t-ct>validity(tf)){ev.reason='late';return ev}
 if(!dir){ev.reason='doji';return ev}
 ev.counted=true;ev.reason='signal';return ev}
// জয়/হার ওই ক্যান্ডেলের শেষ রঙে: দিক মিললে জয়, উল্টো হলে হার,
// শেষ রঙ doji হলে গোনা নয় (0)।
function resolveSignal(dir,closeCol){
 if(!closeCol)return 0;return closeCol==dir?1:-1}
// শেষ ৫ সেকেন্ডে (এই ক্যান্ডেলের ভেতরে) বায়ার টিকের অনুপাত।
// বায়ার = আগের টিকের চেয়ে দাম বেড়েছে, সেলার = কমেছে, সমান হলে
// আগের রঙ। কমপক্ষে ৫টা দিকওয়ালা টিক না থাকলে null।
function buyerRatio(dbuf,t,ct){
 let b=0,n=0;
 for(let i=dbuf.length-1;i>=0;i--){let e=dbuf[i];
  if(e.t<=t-5)break;
  if(e.t>=ct&&e.t<=t&&e.d){n++;if(e.d>0)b++}}
 return n>=5?b/n:null}
function shadow1Dir(ratio){
 if(ratio==null)return 0;
 if(ratio>=0.60)return 1;
 if(ratio<=0.40)return -1;
 return 0}
function isExhaustion(speed,tmax){
 return tmax>0&&speed<=tmax*0.60+1e-9}
// ছায়া জয়/হার এন্ট্রি দাম থেকে শেষ দামে: UP হলে শেষ>এন্ট্রি জয়,
// DOWN হলে শেষ<এন্ট্রি জয়, সমান হলে গোনা নয় (0)।
function resolveEntry(dir,entry,close){
 if(close==entry)return 0;
 return (close>entry)==(dir>0)?1:-1}
function decimalsOf(v){let s=String(v);if(s.includes('e')||s.includes('E'))return 5;
 let i=s.indexOf('.');return i<0?0:Math.min(8,s.length-i-1)}
function jumpPoints(prev,price,dec){return Math.abs(price-prev)*Math.pow(10,dec)}
// গত ৫সে লাফ: গড় ও সবচেয়ে বড় একক লাফ। জানালা অসম্পূর্ণ হলে null।
function jumpStats(buf,t,ct,firstObs){
 if(t-ct<5||(firstObs!=null&&t-firstObs<5))return null;
 let sum=0,n=0,mx=0;
 for(let i=buf.length-1;i>=0;i--){let e=buf[i];
  if(e.t<=t-5)break;
  if(e.t>=ct&&e.t<=t){sum+=e.j;n++;if(e.j>mx)mx=e.j}}
 return n?{avg:sum/n,max:mx,n:n}:null}
function updJump(st,avg,t,ct,tf,dir){
 st.jn++;
 let printed=printedSpeed(avg);
 if(st.jchanges==0){st.jchanges=1;st.jmax=printed;st.jprinted=printed;
  return{change:1,counted:false,reason:'first',speed:printed,elapsed:t-ct,dir:dir}}
 if(printed<=st.jprinted+1e-9)return null;
 st.jchanges++;st.jmax=printed;st.jprinted=printed;
 let ev={change:st.jchanges,counted:false,speed:printed,elapsed:t-ct,dir:dir};
 if(st.jchanges!=2&&st.jchanges!=3){ev.reason='extra';return ev}
 if(t-ct>validity(tf)){ev.reason='late';return ev}
 if(!dir){ev.reason='doji';return ev}
 ev.counted=true;ev.reason='signal';return ev}
function jumpKey(m,tf){return tf==300?'qsp8jump-5m:'+m:'qsp8jump:'+m}
function newJumpLog(s,cm,tf){return{s:s,firstFull:cm+tf,pending:[],seen:[],labels:{},
 n2:{w:0,t:0,seq:'',seqBaseW:0,seqBaseT:0},n3:{w:0,t:0,seq:'',seqBaseW:0,seqBaseT:0},e2:{w:0,t:0,seq:'',seqBaseW:0,seqBaseT:0},e3:{w:0,t:0,seq:'',seqBaseW:0,seqBaseT:0},excl:0}}
function loadJump(m,tf,a,cm){if(JDBS[tf])return JDBS[tf];
 let db;try{db=JSON.parse(localStorage.getItem(jumpKey(m,tf)))}catch(_){}
 if(!db||!db.n2||!db.e2){db=newJumpLog(a,cm,tf);
  localStorage.setItem(jumpKey(m,tf),JSON.stringify(db))}
 ensureAllSeq(db,['n2','n3','e2','e3']);JDBS[tf]=db;return db}
function saveJump(m,tf){localStorage.setItem(jumpKey(m,tf),JSON.stringify(JDBS[tf]))}
function resolveJumpPending(m,tf,candles,cm){
 let db=loadJump(m,tf,NOW,cm),changed=0,byTime={};
 candles.forEach(c=>byTime[c.time]=c);
 db.pending=db.pending.filter(p=>{
  let target=p.kind[0]=='n'?p.ct+tf:p.ct;
  if(target>=cm)return true;
  let c=byTime[target];if(!c)return true;
  let r=p.kind[0]=='n'?resolveSignal(p.dir,c.col):resolveEntry(p.dir,p.entry,c.c),
   ctr=db[p.kind];
  if(r==0)db.excl++;else record(ctr,r)
  changed=1;return false});
 if(changed)saveJump(m,tf)}
function shadowKey(m,tf){return tf==300?'qsp8shadow-5m:'+m:'qsp8shadow:'+m}
function newShadowLog(s,cm,tf){return{s:s,firstFull:cm+tf,pending:[],seen:[],
 sh1:{w:0,t:0,seq:'',seqBaseW:0,seqBaseT:0},sh2:{w:0,t:0,seq:'',seqBaseW:0,seqBaseT:0},excl:0}}
function loadShadow(m,tf,a,cm){if(SHDBS[tf])return SHDBS[tf];
 let db;try{db=JSON.parse(localStorage.getItem(shadowKey(m,tf)))}catch(_){}
 if(!db||!db.sh1||!db.sh2){db=newShadowLog(a,cm,tf);
  localStorage.setItem(shadowKey(m,tf),JSON.stringify(db))}
 ensureAllSeq(db,['sh1','sh2']);SHDBS[tf]=db;return db}
function saveShadow(m,tf){localStorage.setItem(shadowKey(m,tf),JSON.stringify(SHDBS[tf]))}
// ছায়া বাকি সিগনালের ফল এন্ট্রি দাম বনাম শেষ দামে।
function resolveShadowPending(m,tf,candles,cm){
 let db=loadShadow(m,tf,NOW,cm),changed=0,byTime={};
 candles.forEach(c=>byTime[c.time]=c);
 db.pending=db.pending.filter(p=>{
  if(p.ct>=cm)return true;
  let c=byTime[p.ct];if(!c)return true;
  let r=resolveEntry(p.dir,p.entry,c.c),ctr=p.kind==1?db.sh1:db.sh2;
  if(r==0)db.excl++;else record(ctr,r)
  changed=1;return false});
 if(changed)saveShadow(m,tf)}
function testKey(m,tf){return tf==300?'qsp8tests-5m:'+m:'qsp8tests:'+m}
function newTestLog(s,cm,tf){return{s:s,firstFull:cm+tf,pending:[],seen:[],
 e2:{w:0,t:0,seq:'',seqBaseW:0,seqBaseT:0},e3:{w:0,t:0,seq:'',seqBaseW:0,seqBaseT:0},o1:{w:0,t:0,seq:'',seqBaseW:0,seqBaseT:0},o2:{w:0,t:0,seq:'',seqBaseW:0,seqBaseT:0},n2:{w:0,t:0,seq:'',seqBaseW:0,seqBaseT:0},n3:{w:0,t:0,seq:'',seqBaseW:0,seqBaseT:0},excl:0}}
function loadTest(m,tf,a,cm){if(TSDBS[tf])return TSDBS[tf];
 let db;try{db=JSON.parse(localStorage.getItem(testKey(m,tf)))}catch(_){}
 if(!db||!db.e2||!db.o1||!db.n2){db=newTestLog(a,cm,tf);
  localStorage.setItem(testKey(m,tf),JSON.stringify(db))}
 ensureAllSeq(db,['e2','e3','o1','o2','n2','n3']);TSDBS[tf]=db;return db}
function saveTest(m,tf){localStorage.setItem(testKey(m,tf),JSON.stringify(TSDBS[tf]))}
function addTest(m,tf,ct,kind,dir,entry){
 let db=loadTest(m,tf,NOW,ct),sk=ct+'_'+kind;
 if(db.seen.includes(sk))return false;
 db.seen.push(sk);while(db.seen.length>600)db.seen.shift();
 db.pending.push({ct:ct,kind:kind,dir:dir,entry:entry});saveTest(m,tf);return true}
// পরীক্ষা: e2/e3 এন্ট্রি দাম বনাম একই ক্যান্ডেল শেষ দাম, o1/o2 ছায়ার
// উল্টো দিক এন্ট্রি দামে, n2/n3 পরের ক্যান্ডেলের রঙে।
function resolveTestPending(m,tf,candles,cm){
 let db=loadTest(m,tf,NOW,cm),changed=0,byTime={};
 candles.forEach(c=>byTime[c.time]=c);
 db.pending=db.pending.filter(p=>{
  let target=p.kind[0]=='n'?p.ct+tf:p.ct;
  if(target>=cm)return true;
  let c=byTime[target];if(!c)return true;
  let r=p.kind[0]=='n'?resolveSignal(p.dir,c.col):resolveEntry(p.dir,p.entry,c.c),
   ctr=db[p.kind];
  if(r==0)db.excl++;else record(ctr,r)
  changed=1;return false});
 if(changed)saveTest(m,tf)}
function fmtTick(v){if(!isFinite(v)||v<0)v=0;return v.toFixed(2)}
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
let colName=c=>c>0?'সবুজ':c<0?'লাল':'doji';
let dirName=c=>c>0?'UP ↑':c<0?'DOWN ↓':'doji';
function loadDB(m,tf,a,cm){if(DBS[tf])return DBS[tf];
 let db;try{db=JSON.parse(localStorage.getItem(key(m,tf)))}catch(_){}
 if(!db||!db.labels||!db.c2){db=newLog(a,cm,tf);
  localStorage.setItem(key(m,tf),JSON.stringify(db))}
 ensureAllSeq(db,['c2','c3']);DBS[tf]=db;return db}
function saveDB(m,tf){localStorage.setItem(key(m,tf),JSON.stringify(DBS[tf]))}
// শেষ হওয়া ক্যান্ডেলের লেবেল জমা: শুধু পুরো লাইভ দেখা ও
// যথেষ্ট নমুনা থাকলে।
function finalize(m,a){[60,300].forEach(tf=>{
 let cm=F(a/tf)*tf,db=loadDB(m,tf,a,cm),changed=0;
 Object.keys(ST[tf]).forEach(cts=>{let ct=+cts,st=ST[tf][cts];
  if(ct>=cm)return;
  let edge=tf==300?20:6,minN=tf==300?60:15;
  if(ct>=A(db.firstFull,SESS[tf]||0)&&st.n>=minN&&
   st.first<=ct+edge&&st.last>=ct+tf-edge&&!db.labels[ct]){
   db.labels[ct]=[st.tmax,st.n,st.changes];changed=1}
  let jdb=loadJump(m,tf,a,cm);
  if(ct>=A(jdb.firstFull,SESS[tf]||0)&&st.jn>=15&&st.first<=ct+edge&&st.last>=ct+tf-edge&&!jdb.labels[ct]){
   jdb.labels[ct]=[st.jmax,st.jchanges];let jk2=Object.keys(jdb.labels).sort();
   while(jk2.length>60)delete jdb.labels[jk2.shift()];saveJump(m,tf)}
  delete ST[tf][cts]});
 if(changed){let lk=Object.keys(db.labels).sort();
  while(lk.length>60)delete db.labels[lk.shift()];
  saveDB(m,tf)}})}
// বাকি সিগনালের ফল: শেষ হওয়া ক্যান্ডেলের রঙ দিয়ে।
function resolvePending(m,tf,candles,cm){
 let db=loadDB(m,tf,NOW,cm),changed=0,byTime={};
 candles.forEach(c=>byTime[c.time]=c);
 db.pending=db.pending.filter(p=>{
  if(p.ct>=cm)return true;
  let c=byTime[p.ct];if(!c)return true; // ডাটা এখনো আসেনি, বাকি থাক
  let r=resolveSignal(p.dir,c.col),ctr=p.change==2?db.c2:db.c3;
  if(r==0)db.excl++;else record(ctr,r)
  changed=1;return false});
 if(changed)saveDB(m,tf)}
function U(){try{
 if(++n%4<1||!S)S=G()||S;if(!S)return E('NO STORE');
 let t=S.getState(),g=t.chartSettings.chartById.graph,m=Y||g.symbol,h=g.historyPoints,q=t.quotes.quoteBySymbol[m];
 if(!m||!h||!q)return E('NO DATA');
 if(j!=m){j=m;L=[];K='';TBUF=[];DBUF=[];JBUF=[];LASTTDIR=0;FIRSTOBS=0;ST={60:{},300:{}};DBS={};SHDBS={};TSDBS={};JDBS={};SESS={};
  OPEN={60:{ct:-1,p:0},300:{ct:-1,p:0}};LASTEV={60:null,300:null};LASTJEV={60:null,300:null};
  CURTSPD=0;CURDIR=0;LASTA=0;LASTPRICE=0;CURJUMP=0;CURJMAX1=0;DEC=5}PR=m;
 TF=MAN||findTF(g,2)||findTF(t.chartSettings,2)||PF||60;
 let tf=TF,tfName=tf==300?'5m':'1m';
 [BA,B1,B5].forEach((b,i)=>{let on=(i==0&&!MAN)||(i==1&&MAN==60)||(i==2&&MAN==300);
  b.style.background=on?'lime':'#222';b.style.color=on?'#000':'#fff'});
 let a=q.time>1e11?q.time/1000:+q.time,price=+q.price,
  rem=tf-(F(a)%tf),k=a+'_'+price,O={},e={};NOW=a;
 CM=F(a/tf)*tf;
 if(!SESS[60]){SESS[60]=F(a/60)*60+60;SESS[300]=F(a/300)*300+300}
 T.textContent=F(rem/60)+':'+((rem%60)<10?'0':'')+(rem%60);
 if(!FIRSTOBS)FIRSTOBS=a;
 [60,300].forEach(f=>{let ct=F(a/f)*f;
  if(OPEN[f].ct!=ct){OPEN[f]={ct:ct,p:LASTPRICE||price}}});
 if(k!=K&&a>=LASTA){K=k;LASTA=a;REALQ=Date.now()/1000;
  L.push({time:a,value:price});
  if(L.length>20000)L=L.slice(-10000);
  TBUF.push(a);while(TBUF.length&&TBUF[0]<a-400)TBUF.shift();
  DEC=price>=50?3:5; // ১ পয়েন্ট = শেষ দশমিক: বড় দামে ৩ দশমিক, বাকিতে ৫
  if(LASTPRICE&&price!=LASTPRICE)JBUF.push({t:a,j:jumpPoints(LASTPRICE,price,DEC)});
  while(JBUF.length&&JBUF[0].t<a-400)JBUF.shift();
  let td=LASTPRICE?(price>LASTPRICE?1:price<LASTPRICE?-1:LASTTDIR):0;
  if(td)LASTTDIR=td;
  DBUF.push({t:a,d:td});while(DBUF.length&&DBUF[0].t<a-400)DBUF.shift()}
 LASTPRICE=price;
 // টিক গতি প্রতি পোলে, দুই timeframe-এর জন্যই আলাদা ক্যান্ডেল ধরে
 let estNow=a+Math.max(0,Math.min(5,Date.now()/1000-(REALQ||Date.now()/1000)));
 [60,300].forEach(f=>{
  let ct=F(estNow/f)*f,db=loadDB(m,f,a,ct),
   ts=tickSpeed(TBUF,estNow,ct,FIRSTOBS);
  if(ts==null)return;
  let open=OPEN[f].ct==ct?OPEN[f].p:price,
   dir=price>open?1:price<open?-1:0,
   st=ST[f][ct]||(ST[f][ct]=newState()),
   ev=updSpeed(st,ts,estNow,ct,f,dir);
  if(f==tf){CURTSPD=ts;CURDIR=dir}
  if(ev){ev.ct=ct;ev.tf=f}
  let eligible=ct>=A(db.firstFull,SESS[f]||0);
  if(ev&&ev.counted&&!eligible){ev.counted=false;ev.reason='partial'}
  if(ev&&ev.counted){
   let seenKey=ct+'_'+ev.change;
   if(db.seen.includes(seenKey)){ev.counted=false;ev.reason='duplicate'}
   else{db.seen.push(seenKey);while(db.seen.length>400)db.seen.shift();
    db.pending.push({ct:ct,change:ev.change,dir:dir,t:estNow,speed:ts});
    saveDB(m,f);
    let tdb0=loadTest(m,f,estNow,ct);
    if(ct>=A(tdb0.firstFull,SESS[f]||0)){
     addTest(m,f,ct,'e'+ev.change,dir,price);
     addTest(m,f,ct,'n'+ev.change,dir,price)}}}
  // লাফ পরীক্ষা: গড় লাফের ছাপা নতুন সর্বোচ্চ, আলাদা ফ্রেশ লগে
  let js=jumpStats(JBUF,estNow,ct,FIRSTOBS);
  if(js){if(f==tf){CURJUMP=js.avg;CURJMAX1=js.max}
   let jev=updJump(st,js.avg,estNow,ct,f,dir);
   if(jev){jev.ct=ct;jev.tf=f;
    let jdb=loadJump(m,f,estNow,ct);
    if(jev.counted&&ct<A(jdb.firstFull,SESS[f]||0)){jev.counted=false;jev.reason='partial'}
    if(jev.counted){let jk=ct+'_'+jev.change;
     if(jdb.seen.includes(jk)){jev.counted=false;jev.reason='duplicate'}
     else{jdb.seen.push(jk);while(jdb.seen.length>400)jdb.seen.shift();
      jdb.pending.push({ct:ct,kind:'n'+jev.change,dir:dir,entry:price});
      jdb.pending.push({ct:ct,kind:'e'+jev.change,dir:dir,entry:price});
      saveJump(m,f)}}
    LASTJEV[f]=jev}}
  // ছায়া-কাউন্টার: মূল হিসাবের বাইরে, আলাদা লগে, প্রতি ক্যান্ডেলে একবার করে
  let sdb=loadShadow(m,f,a,ct),
   shEligible=ct>=A(sdb.firstFull,SESS[f]||0)&&estNow-ct<=validity(f);
  if(shEligible&&ev&&ev.change>=2&&!st.sh1){
   let ratio=buyerRatio(DBUF,estNow,ct),sd=shadow1Dir(ratio);
   if(sd){let sk=ct+'_1';
    if(!sdb.seen.includes(sk)){sdb.seen.push(sk);
     while(sdb.seen.length>400)sdb.seen.shift();
     sdb.pending.push({ct:ct,kind:1,dir:sd,entry:price,t:estNow,ratio:ratio});
     saveShadow(m,f);
     let tdb1=loadTest(m,f,estNow,ct);
     if(ct>=A(tdb1.firstFull,SESS[f]||0))addTest(m,f,ct,'o1',-sd,price)}
    st.sh1=1}}
  if(shEligible&&!st.sh2&&st.changes>=2&&dir&&isExhaustion(ts,st.tmax)){
   let sk2=ct+'_2';
   if(!sdb.seen.includes(sk2)){sdb.seen.push(sk2);
    while(sdb.seen.length>400)sdb.seen.shift();
    sdb.pending.push({ct:ct,kind:2,dir:-dir,entry:price,t:estNow,speed:ts,tmax:st.tmax});
    saveShadow(m,f);
    let tdb2=loadTest(m,f,estNow,ct);
    if(ct>=A(tdb2.firstFull,SESS[f]||0))addTest(m,f,ct,'o2',dir,price)}
   st.sh2=1}
  if(ev)LASTEV[f]=ev});
 finalize(m,a);
 h.concat(L).forEach(p=>{let t=p.time>1e11?p.time/1000:+p.time,v=+p.value;
  if(!isFinite(t+v)||v<=0||e[t+'_'+v])return;e[t+'_'+v]=1;
  let kk=F(t/tf)*tf,c=O[kk]||(O[kk]={time:kk,o:v,h:v,l:v,c:v,p:[]});
  c.h=A(c.h,v);c.l=Z(c.l,v);c.p.push([t,v])});
 let b=Object.values(O).sort((a,c)=>a.time-c.time);
 b.forEach((c,i)=>{c.p.sort((a,b)=>a[0]-b[0]);c.c=c.p[c.p.length-1][1];
  c.o=i?b[i-1].c:c.p[0][1];c.h=A(c.h,c.o,c.c);c.l=Z(c.l,c.o,c.c);
  c.col=c.c>c.o?1:c.c<c.o?-1:0});
 // বাকি সিগনাল দুই timeframe-এরই মেলানো, নিজ নিজ ক্যান্ডেল দিয়ে
 [60,300].forEach(f=>{
  if(f==tf){resolvePending(m,f,b,CM);resolveShadowPending(m,f,b,CM);resolveTestPending(m,f,b,CM);resolveJumpPending(m,f,b,CM);return}
  let odb=loadDB(m,f,a,F(a/f)*f),osdb=loadShadow(m,f,a,F(a/f)*f),otdb=loadTest(m,f,a,F(a/f)*f),ojdb=loadJump(m,f,a,F(a/f)*f);
  if(!odb.pending.some(p=>p.ct<F(a/f)*f)&&
     !osdb.pending.some(p=>p.ct+f<F(a/f)*f)&&!otdb.pending.length&&!ojdb.pending.length)return;
  let O2={},e2={};
  h.concat(L).forEach(p=>{let t=p.time>1e11?p.time/1000:+p.time,v=+p.value;
   if(!isFinite(t+v)||v<=0||e2[t+'_'+v])return;e2[t+'_'+v]=1;
   let kk=F(t/f)*f,c=O2[kk]||(O2[kk]={time:kk,o:v,c:v,p:[]});
   c.p.push([t,v])});
  let b2=Object.values(O2).sort((a,c)=>a.time-c.time);
  b2.forEach((c,i)=>{c.p.sort((a,b)=>a[0]-b[0]);c.c=c.p[c.p.length-1][1];
   c.o=i?b2[i-1].c:c.p[0][1];c.col=c.c>c.o?1:c.c<c.o?-1:0});
  resolvePending(m,f,b2,F(a/f)*f);resolveShadowPending(m,f,b2,F(a/f)*f);resolveTestPending(m,f,b2,F(a/f)*f);resolveJumpPending(m,f,b2,F(a/f)*f)});
 let db=loadDB(m,tf,a,CM);
 let done=b.filter(c=>c.time<CM),prev=done[done.length-1];
 let cst=ST[tf][CM],ctmax=cst?cst.tmax:CURTSPD,
  changes=cst?cst.changes:0,elapsed=a-CM,valid=validity(tf),
  ev=LASTEV[tf];
 E('টিক গতি বদল টেস্ট  '+tfName);
 PR8.textContent=PR+' · উপরে সর্বোচ্চ টিক গতি · সীমা '+valid+'সে';
 let evText='';
 if(ev&&ev.ct==CM){
  if(ev.reason=='first')evText='প্রথম গতি '+fmtTick(ev.speed)+'/সে (গোনা নয়)';
  else if(ev.reason=='signal')evText=ev.change+'য় বদল '+F(ev.elapsed)+'সে-তে '+
   colName(ev.dir)+' → '+dirName(ev.dir)+' গোনা হয়েছে';
  else if(ev.reason=='late')evText=ev.change+'য় বদল '+F(ev.elapsed)+'সে-তে, সীমা পার — বাতিল';
  else if(ev.reason=='doji')evText=ev.change+'য় বদল doji অবস্থায় — সিগনাল নয়';
  else if(ev.reason=='partial')evText='চলতি ক্যান্ডেল আংশিক দেখা — গণনা পরেরটা থেকে';
  else if(ev.reason=='extra')evText=ev.change+'য় বদল — কাউন্টার শুধু ২য়/৩য়';
  else evText=ev.change+'য় বদল — গোনা হয়নি'}
 MT.textContent='চলতি টিক গতি '+fmtTick(CURTSPD)+'/সে · এই ক্যান্ডেলে সর্বোচ্চ '+fmtTick(ctmax)+
  ' · গতি বদল '+changes+' বার · ক্যান্ডেল '+colName(CURDIR)+
  (elapsed<=valid?' · সীমার মধ্যে '+F(valid-elapsed)+'সে বাকি':' · সীমা পার')+
  (evText?'\n'+evText:'');
 MT.style.whiteSpace='pre-line';
 MT.style.color=CURDIR>0?'lime':CURDIR<0?'#f66':'#ccc';
 let pct=c=>c.t?' '+(c.w/c.t*100).toFixed(0)+'%':'';
 CT.textContent='২য় বদল '+db.c2.w+'/'+db.c2.t+pct(db.c2)+
  ' · ৩য় বদল '+db.c3.w+'/'+db.c3.t+pct(db.c3)+
  ' · বাকি '+db.pending.length+' · লক্ষ্য ২০০';
 let sdb=loadShadow(m,tf,a,CM);
 SH.textContent='ছায়া১ গতি+দিক '+sdb.sh1.w+'/'+sdb.sh1.t+pct(sdb.sh1)+
  ' · ছায়া২ ক্লান্তি '+sdb.sh2.w+'/'+sdb.sh2.t+pct(sdb.sh2)+
  ' · বাকি '+sdb.pending.length+' (এন্ট্রি দামে বিচার)';
 let sh1m=moneySeq(sdb.sh1.seq);
 SQ.textContent='ছায়া১ ক্রম (এই আপডেট থেকে, শুরুর আগে '+sdb.sh1.seqBaseW+'/'+sdb.sh1.seqBaseT+'): '+
  (sdb.sh1.seq?sdb.sh1.seq.slice(-60):'—')+
  ' · ফ্ল্যাট '+fmtUnits(sh1m.flat)+' · MTG '+fmtUnits(sh1m.mtg)+' ইউনিট @90%';
 let tdb=loadTest(m,tf,a,CM);
 TS.textContent='পরীক্ষা১ এন্ট্রি দামে ২য় '+tdb.e2.w+'/'+tdb.e2.t+pct(tdb.e2)+' · ৩য় '+tdb.e3.w+'/'+tdb.e3.t+pct(tdb.e3)+
  '\nপরীক্ষা২ ছায়ার উল্টো ১ '+tdb.o1.w+'/'+tdb.o1.t+pct(tdb.o1)+' · ২ '+tdb.o2.w+'/'+tdb.o2.t+pct(tdb.o2)+
  '\nপরীক্ষা৩ পরের ক্যান্ডেল ২য় '+tdb.n2.w+'/'+tdb.n2.t+pct(tdb.n2)+' · ৩য় '+tdb.n3.w+'/'+tdb.n3.t+pct(tdb.n3)+' · বাকি '+tdb.pending.length;
 let jdb=loadJump(m,tf,a,CM),jev=LASTJEV[tf],jchanges=cst?cst.jchanges:0,jmax=cst?cst.jmax:0;
 JM.textContent='লাফ পরের ক্যান্ডেলে ২য় '+jdb.n2.w+'/'+jdb.n2.t+pct(jdb.n2)+' · ৩য় '+jdb.n3.w+'/'+jdb.n3.t+pct(jdb.n3)+
  ' · এন্ট্রি দামে ২য় '+jdb.e2.w+'/'+jdb.e2.t+pct(jdb.e2)+' · ৩য় '+jdb.e3.w+'/'+jdb.e3.t+pct(jdb.e3)+' · বাকি '+jdb.pending.length+
  '\nচলতি গড় লাফ '+fmtTick(CURJUMP)+' পয়েন্ট · বড় একক লাফ '+fmtTick(CURJMAX1)+' · এই ক্যান্ডেলে সর্বোচ্চ গড় '+fmtTick(jmax)+' · লাফ বদল '+jchanges+' বার';
 MBAR.style.width=(ctmax>0?Z(100,CURTSPD/ctmax*100):0)+'%';
 MBAR.style.background=CURDIR>0?'lime':CURDIR<0?'#f66':'#888';
 let plab=prev?db.labels[prev.time]:null;
 REP='qsp8 রিপোর্ট · '+new Date().toLocaleString()+
  '\nপেয়ার: '+PR+' · timeframe: '+tfName+
  '\nটিক গতি = এই ক্যান্ডেলের ভেতরে গত ৫ সেকেন্ডের টিক সংখ্যা / ৫ (টিক/সে)।'+
  '\nচলতি টিক গতি '+fmtTick(CURTSPD)+'/সে · এই ক্যান্ডেলে সর্বোচ্চ '+fmtTick(ctmax)+
  ' · গতি বদল '+changes+' বার · ক্যান্ডেল '+colName(CURDIR)+
  ' · ক্যান্ডেলের বয়স '+F(elapsed)+'সে (সীমা '+valid+'সে)'+
  (evText?'\nশেষ ঘটনা: '+evText:'')+
  '\nআগের ক্যান্ডেল · '+(plab?'সর্বোচ্চ টিক গতি '+fmtTick(plab[0])+'/সে · ছাপা গতি বদল '+plab[2]+' বার · নমুনা '+plab[1]:'লেবেল নেই (প্যানেল চালুর আগের/আংশিক দেখা)')+
  '\nকাউন্টার: ২য় বদল '+db.c2.w+'/'+db.c2.t+pct(db.c2)+
  ' · ৩য় বদল '+db.c3.w+'/'+db.c3.t+pct(db.c3)+
  ' · বাকি '+db.pending.length+' · doji বাদ '+db.excl+
  '\nছায়া কাউন্টার (এন্ট্রি দাম থেকে শেষ দামে বিচার): ছায়া১ গতি+দিক '+sdb.sh1.w+'/'+sdb.sh1.t+pct(sdb.sh1)+
  ' · ছায়া২ ক্লান্তি '+sdb.sh2.w+'/'+sdb.sh2.t+pct(sdb.sh2)+
  ' · বাকি '+sdb.pending.length+' · সমান বাদ '+sdb.excl+
  '\nনতুন পরীক্ষা (ফ্রেশ qsp8tests): পরীক্ষা১ মূল ২য় এন্ট্রি দামে '+tdb.e2.w+'/'+tdb.e2.t+pct(tdb.e2)+' · ৩য় '+tdb.e3.w+'/'+tdb.e3.t+pct(tdb.e3)+
  ' · পরীক্ষা২ ছায়া১-এর উল্টো '+tdb.o1.w+'/'+tdb.o1.t+pct(tdb.o1)+' · ছায়া২-এর উল্টো '+tdb.o2.w+'/'+tdb.o2.t+pct(tdb.o2)+
  ' · পরীক্ষা৩ পরের ক্যান্ডেলের রঙে ২য় '+tdb.n2.w+'/'+tdb.n2.t+pct(tdb.n2)+' · ৩য় '+tdb.n3.w+'/'+tdb.n3.t+pct(tdb.n3)+
  ' · বাকি '+tdb.pending.length+' · বাদ '+tdb.excl+
  '\nলাফ পরীক্ষা (ফ্রেশ qsp8jump): পরের ক্যান্ডেলের রঙে ২য় '+jdb.n2.w+'/'+jdb.n2.t+pct(jdb.n2)+' · ৩য় '+jdb.n3.w+'/'+jdb.n3.t+pct(jdb.n3)+
  ' · এন্ট্রি দামে একই ক্যান্ডেলে ২য় '+jdb.e2.w+'/'+jdb.e2.t+pct(jdb.e2)+' · ৩য় '+jdb.e3.w+'/'+jdb.e3.t+pct(jdb.e3)+
  ' · বাকি '+jdb.pending.length+' · বাদ '+jdb.excl+
  '\nক্রম ও টাকা (W=জয় L=হার; ক্রম এই আপডেট থেকে শুরু, আগের ফলের ক্রম জানা নেই):'+
  '\n'+seqLine('মূল ২য়',db.c2)+'\n'+seqLine('মূল ৩য়',db.c3)+
  '\n'+seqLine('ছায়া১',sdb.sh1)+'\n'+seqLine('ছায়া২',sdb.sh2)+
  '\n'+seqLine('পরীক্ষা১ ২য়',tdb.e2)+'\n'+seqLine('পরীক্ষা১ ৩য়',tdb.e3)+
  '\n'+seqLine('পরীক্ষা২ ছায়া১-উল্টো',tdb.o1)+'\n'+seqLine('পরীক্ষা২ ছায়া২-উল্টো',tdb.o2)+
  '\n'+seqLine('পরীক্ষা৩ ২য়',tdb.n2)+'\n'+seqLine('পরীক্ষা৩ ৩য়',tdb.n3)+
  '\n'+seqLine('লাফ পরের ২য়',jdb.n2)+'\n'+seqLine('লাফ পরের ৩য়',jdb.n3)+
  '\n'+seqLine('লাফ এন্ট্রি ২য়',jdb.e2)+'\n'+seqLine('লাফ এন্ট্রি ৩য়',jdb.e3)+
  '\nলাফ নিয়ম: প্রতি টিকে |দাম বদল| পয়েন্টে (১ পয়েন্ট = শেষ দশমিক, এই পেয়ারে '+DEC+' দশমিক)। গত ৫সে গড় লাফের ছাপা সংখ্যা বদলে ২য়/৩য় নতুন সর্বোচ্চ '+valid+'সে-র মধ্যে উঠলে ওই মুহূর্তের ক্যান্ডেলের রঙের দিকে। চলতি গড় লাফ '+fmtTick(CURJUMP)+' পয়েন্ট, বড় একক লাফ '+fmtTick(CURJMAX1)+' পয়েন্ট, এই ক্যান্ডেলে সর্বোচ্চ গড় '+fmtTick(jmax)+', লাফ বদল '+jchanges+' বার।'+
  '\nপরীক্ষার বিচার: পরীক্ষা১/২ এন্ট্রি দাম থেকে একই ক্যান্ডেলের শেষ দামে, পরীক্ষা৩ পরের ক্যান্ডেলের রঙে। মূল শেষ রঙে, ছায়া এন্ট্রি দামে।'+
  '\nছায়া নিয়ম: ছায়া১ = ২য়/পরের ছাপা নতুন সর্বোচ্চ '+valid+'সে-র মধ্যে ও শেষ ৫সে-তে বায়ার টিক >=60% UP / সেলার >=60% DOWN, প্রতি ক্যান্ডেলে একবার। ছায়া২ = টিক গতি সর্বোচ্চ থেকে >=40% কমলে '+valid+'সে-র মধ্যে ক্যান্ডেলের রঙের উল্টো দিকে, প্রতি ক্যান্ডেলে একবার।'+
  '\nশেষ ক্যান্ডেলের রঙ: '+done.slice(-4).map(c=>colName(c.col)).join(' · ')+
  '\nনিয়ম: শুধু ক্যান্ডেলের উপরে ছাপা গতির সংখ্যা বদলালেই গোনা হয়, ছাপা সংখ্যা না বদলালে ভেতরের ওঠানামা নয়। প্রথম ছাপা গতি গোনা নয়। ২য়/৩য়বার ছাপা সংখ্যা বদলে নতুন সর্বোচ্চ গতি '+valid+'সে-র মধ্যে উঠলে ওই মুহূর্তের ক্যান্ডেলের রঙের দিকে ট্রেড, জয়/হার ওই ক্যান্ডেলের শেষ রঙে। সীমা পার হলে বাতিল।'+
  '\nলক্ষ্য প্রতিটা ২০০ সিগনাল, তার আগে প্রমাণ নয়। ব্রেক-ইভেন 90% পেআউটে 52.6%, 93%-এ 51.8%। ডেমো টেস্ট।';
 let Q=b.slice(-8);
 if(!Q.length)return;
 x.clearRect(0,0,W,H);
 let u=A(...Q.map(c=>c.h)),v=Z(...Q.map(c=>c.l));if(u==v){u+=.0001;v-=.0001}
 let pad=(u-v)*.18;u+=pad;v-=pad;
 let w=W-36,top=38,bot=H-34,y=s=>top+(u-s)/(u-v)*(bot-top),s=w/Q.length,
 J=(a,b,c,e)=>{x.beginPath();x.moveTo(a,b);x.lineTo(c,e);x.stroke()};
 x.strokeStyle='#555';x.setLineDash([4,4]);J(w-s/2,0,w-s/2,H);x.setLineDash([]);
 x.textAlign='center';
 Q.forEach((c,i)=>{let a=s*i+s/2,bw=A(7,Z(15,s*.4)),isCur=c.time==CM,
  lab=db.labels[c.time];
  x.lineWidth=2;x.strokeStyle=x.fillStyle=c.col>=0?'lime':'red';J(a,y(c.h),a,y(c.l));
  let t=y(A(c.o,c.c)),bh=A(5,y(Z(c.o,c.c))-t);x.fillRect(a-bw/2,Z(t,bot-5),bw,bh);
  // শুধু লাইভ ক্যান্ডেলে লেবেল: উপরে সর্বোচ্চ টিক গতি, নিচে কিছু নয়।
  if(!lab&&(!isCur||!cst||!cst.tn))return;
  let tmx=isCur?ctmax:lab[0];
  x.font='bold 17px Arial';x.lineWidth=4;x.strokeStyle='#000';
  let y1=A(20,y(c.h)-10);
  x.strokeText(fmtTick(tmx),a,y1);x.fillStyle='#fff';x.fillText(fmtTick(tmx),a,y1);
  let jlab=isCur?(cst&&cst.jn?cst.jmax:null):(jdb.labels[c.time]?jdb.labels[c.time][0]:null);
  if(jlab!=null){let y2=Z(H-4,y(c.l)+24);
   x.strokeText(fmtTick(jlab),a,y2);x.fillStyle='#8ef';x.fillText(fmtTick(jlab),a,y2)}
});
}catch(e){E(e.message)}}
window.__qsp8={moneySeq,record,ensureSeq,seqLine,clampPanel,tickSpeed,updSpeed,newState,resolveSignal,validity,fmtTick,printedSpeed,newLog,buyerRatio,shadow1Dir,isExhaustion,resolveEntry,newShadowLog,newTestLog,decimalsOf,jumpPoints,jumpStats,updJump,newJumpLog,U};
U()}catch(e){alert('qsp8: '+e.message)}})();
