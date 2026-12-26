// qsp — ক্যান্ডেল স্পিড মিটার (2026-12-26)
// সরল সংস্করণ: বাকি সব মেট্রিক বাদ, শুধু ক্যান্ডেলের গতি।
// গতি = মোট টিক ÷ ক্যান্ডেলের সময় (টিক/সেকেন্ড)। চলতি ক্যান্ডেলে
// এখন পর্যন্ত টিক ÷ কেটে যাওয়া সেকেন্ড।
// প্রতি ক্যান্ডেলের উপরে ওই ক্যান্ডেলের গতি (সাদা, বড়), নিচে গড় গতি
// (হলুদ) = আগের ১০টা শেষ-হওয়া লাইভ ক্যান্ডেলের গতির গড়।
// শেষ হওয়া ক্যান্ডেলের দুই সংখ্যাই শেষ ২০টা পর্যন্ত লেখা থাকে,
// localStorage-এ জমা থাকে বলে রিলোডের পরেও থাকে। প্যানেল চালুর
// আগের ক্যান্ডেলের টিক sampled (আসল টিক নয়) — ধূসর রঙে দেখায়,
// তার নিচের গড়ও sampled ক্যান্ডেলগুলোরই গড়।
// উপরে স্পিড মিটার: চলতি গতি, গড় গতি, অনুপাত (গতি ÷ গড়) ও বার।
// একটাই কাউন্টার, আগে থেকে ঘোষিত: শেষ-হওয়া ক্যান্ডেলের গতি গড়ের
// >=1.5 গুণ হলে পরের ক্যান্ডেল একই দিকে যাবে কি না, doji বাদ।
// রায় ২০০ সিগনালে; তার আগে প্রমাণ নয়। ট্রিগার শুধু প্যানেল খোলা
// অবস্থায় পুরো দেখা, যথেষ্ট টিকওয়ালা (1m >=30, 5m >=50) ক্যান্ডেল
// থেকে, গড়ের জন্য আগের অন্তত ৫টা লাইভ ক্যান্ডেল লাগবে।
// অর্ধেক সেকেন্ড পরপর দেখায় মাঝখানে উল্টে যাওয়া টিক মিস হতে পারে।
// লাইভ লগ qsp1 (1m) / qsp1-5m (5m), পেয়ার অনুযায়ী আলাদা, ফ্রেশ।
// ড্যাশবোর্ড উপরের বার ধরে ডানে-বামে-উপরে-নিচে-কোণাকুণি টানা যায়,
// জায়গা মনে থাকে (qsp-pos); মিনিমাইজে অ্যানিমেশনসহ বৃত্ত হয়, বৃত্তটাও
// টানা যায় (qsp-minpos), ট্যাপে খোলে, গণনা চলতেই থাকে।
// ডেমো লাইভ টেস্টের জন্য, আসল টাকার সিগনাল নয়।
(()=>{try{
let{max:A,min:Z,abs:B,floor:F}=Math,D=document,W=innerWidth*.96-10|0,H=innerHeight*.40-20|0,d=D.createElement('div');
['qsp','qtm','qspmin','qtmmin','qspstyle','qtmstyle'].forEach(i=>D.getElementById(i)?.remove());d.id='qsp';
d.style.cssText='position:fixed;top:8px;left:4px;z-index:99999;background:#000;color:#fff;border:1px solid #9fd8a8;font:13px Arial;touch-action:none;width:'+(W+2)+'px';
d.innerHTML='<div id=tdrag style="background:#063;color:#fff;text-align:center;font-size:15px;font-weight:bold;padding:7px 0;touch-action:none;user-select:none;-webkit-user-select:none;cursor:move">✥ এখানে ধরে ৪ দিকে টানো ← ↑ ↓ →</div>'
+'<b id=ti style="font-size:19px">ক্যান্ডেল স্পিড</b> <button id=tauto style="font-size:14px;padding:2px 8px">অটো</button> <button id=t1 style="font-size:14px;padding:2px 8px">1m</button> <button id=t5 style="font-size:14px;padding:2px 8px">5m</button>'
+'<span id=tt style="float:right;color:#ff0;font-size:16px;font-weight:bold">--</span><button id=tx style=float:right>x</button><button id=tr style="float:right;font-size:14px;padding:2px 8px">রিসেট</button><button id=tmin style="float:right;font-size:16px;padding:2px 9px" title="মিনিমাইজ">—</button>'
+'<div id=tm1 style="font-size:17px;font-weight:bold;padding:2px 0;line-height:1.4"></div>'
+'<div style="height:14px;background:#222;border:1px solid #555;margin:2px 0"><div id=tbar style="height:100%;width:0%;background:#7CFC00"></div></div>'
+'<div id=tverify style="font-size:14px;color:#ccc;padding:1px 0"></div>'
+'<div id=tcnt style="font-size:15px;color:#ff0;font-weight:bold;padding:2px 0;line-height:1.4"></div>'
+'<div style="font-size:13px;padding:1px 0"><span id=tpair style="color:#8ef"></span><button id=trep style="float:right;font-size:13px;padding:2px 8px">রিপোর্ট কপি</button></div>'
+'<div style="font-size:13px;color:#ccc;padding:1px 0">ক্যান্ডেলের <b style="color:#fff">উপরে গতি</b> · <b style="color:#ff0">নিচে গড় গতি</b> (টিক/সে)</div>'
+'<canvas id=tc width='+W+' height='+H+' style=display:block>';
D.body.append(d);
let q=id=>d.querySelector('#'+id),I=q('ti'),BA=q('tauto'),B1=q('t1'),B5=q('t5'),T=q('tt'),BX=q('tx'),BR=q('tr'),BM=q('tmin'),DR=q('tdrag'),M1=q('tm1'),BAR=q('tbar'),VF=q('tverify'),CNT=q('tcnt'),PR8=q('tpair'),RP=q('trep'),x=q('tc').getContext('2d'),
S,Y,PF,j,K='',L=[],n=0,CM=0,NOW=0,PR='',TF=60,MAN=0,REP='qsp রিপোর্ট · এখনো ডাটা আসেনি',
SESS={},E=s=>I.textContent=s,V=setInterval(U,500);
BX.onclick=()=>{clearInterval(V);d.remove();MB.remove()};
BR.onclick=()=>{if(PR&&confirm(PR+' '+(TF==300?'5m':'1m')+
 ' স্পিড লাইভ হিসাব মুছে এখন থেকে ফ্রেশ শুরু করবে?')){
 localStorage.setItem(key(PR,TF),JSON.stringify(newLog(NOW,CM,TF)));U()}};
let QS=D.createElement('style');QS.id='qspstyle';
QS.textContent='@keyframes qsPulse{0%{box-shadow:0 0 0 0 currentColor;transform:scale(1)}'+
 '50%{box-shadow:0 0 18px 4px currentColor;transform:scale(1.07)}'+
 '100%{box-shadow:0 0 0 0 currentColor;transform:scale(1)}}'+
 '@keyframes qsPop{0%{transform:scale(.4);opacity:0}100%{transform:scale(1);opacity:1}}'+
 '@keyframes qsIn{0%{opacity:0;transform:scale(.96)}100%{opacity:1;transform:scale(1)}}';
D.body.append(QS);
let MB=D.createElement('div');MB.id='qspmin';MB.textContent='স্পিড';
MB.style.cssText='position:fixed;right:14px;bottom:90px;width:56px;height:56px;border-radius:50%;'+
 'background:#000;color:#9fd8a8;border:2px solid #9fd8a8;font:bold 14px Arial;display:none;'+
 'align-items:center;justify-content:center;z-index:100000;touch-action:none;text-align:center;line-height:56px';
D.body.append(MB);
let clamp=(v,a,b)=>A(a,Z(b,v));
function clampPanel(){let w=d.getBoundingClientRect().width||W+2,
 lv=parseFloat(d.style.left),tv=parseFloat(d.style.top);
 d.style.left=clamp(isFinite(lv)?lv:4,-(w-80),innerWidth-80)+'px';
 d.style.top=clamp(isFinite(tv)?tv:8,0,A(0,innerHeight-46))+'px'}
function clampMB(){if(!MB.style.left)return;
 let lv=parseFloat(MB.style.left),tv=parseFloat(MB.style.top);
 MB.style.left=clamp(isFinite(lv)?lv:4,4,A(4,innerWidth-60))+'px';
 MB.style.top=clamp(isFinite(tv)?tv:4,4,A(4,innerHeight-60))+'px';
 MB.style.right='auto';MB.style.bottom='auto'}
function savePos(k,el){try{localStorage.setItem(k,JSON.stringify(
 [parseFloat(el.style.left)||4,parseFloat(el.style.top)||8]))}catch(_){}}
function loadPos(k,el){try{let v=JSON.parse(localStorage.getItem(k));
 if(v&&isFinite(v[0])&&isFinite(v[1])){el.style.left=v[0]+'px';el.style.top=v[1]+'px';
  el.style.right='auto';el.style.bottom='auto'}}catch(_){}}
loadPos('qsp-pos',d);clampPanel();loadPos('qsp-minpos',MB);clampMB();
function makeDrag(el,tgt,clampFn,saveKey,onTap){let dg=null;
 el.addEventListener('pointerdown',e=>{let r=tgt.getBoundingClientRect();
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
makeDrag(DR,d,clampPanel,'qsp-pos',null);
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
function key(m,tf){return tf==300?'qsp1-5m:'+m:'qsp1:'+m}
function newLog(s,cm,tf){return{s:s,last:cm-tf,firstFull:cm+tf,
 cnt:[0,0],pend:null,prevSpeeds:[],labels:{},cancelled:0}}
let mean=a=>a.length?a.reduce((p,q)=>p+q,0)/a.length:0;
let f2=v=>v==null||!isFinite(v)?'-':v.toFixed(2);
// গতি ও গড়: speed=টিক/সে, avg=আগের গতি-তালিকার গড়, ratio=speed/avg
function speedInfo(tot,dur,prevSpeeds){
 let speed=dur>0?tot/dur:0,avg=mean(prevSpeeds.slice(-10));
 return{speed:speed,avg:avg,ratio:avg?speed/avg:null,
  fast:prevSpeeds.length>=5&&avg>0&&speed>=1.5*avg}}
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
let pc=(w,t)=>t?Math.round(w/t*100)+'%':'-';
let colName=c=>c>0?'সবুজ':c<0?'লাল':'doji';
function U(){try{
 if(++n%4<1||!S)S=G()||S;if(!S)return E('NO STORE');
 let t=S.getState(),g=t.chartSettings.chartById.graph,m=Y||g.symbol,h=g.historyPoints,q=t.quotes.quoteBySymbol[m];
 if(!m||!h||!q)return E('NO DATA');
 if(j!=m){j=m;L=[];K=''}PR=m;
 TF=MAN||findTF(g,2)||findTF(t.chartSettings,2)||PF||60;
 let tf=TF,tfName=tf==300?'5m':'1m',minN=tf==300?50:30;
 [BA,B1,B5].forEach((b,i)=>{let on=(i==0&&!MAN)||(i==1&&MAN==60)||(i==2&&MAN==300);
  b.style.background=on?'lime':'#222';b.style.color=on?'#000':'#fff'});
 let a=q.time>1e11?q.time/1000:+q.time,rem=tf-(F(a)%tf),k=a+'_'+q.price,O={},e={};NOW=a;
 CM=F(a/tf)*tf;
 if(!SESS[tf])SESS[tf]=CM+tf;
 T.textContent=F(rem/60)+':'+((rem%60)<10?'0':'')+(rem%60);
 if(k!=K){K=k;L.push({time:a,value:+q.price});
  if(L.length>20000)L=L.slice(-10000)}
 h.concat(L).forEach(p=>{let t=p.time>1e11?p.time/1000:+p.time,v=+p.value;
  if(!isFinite(t+v)||v<=0||e[t+'_'+v])return;e[t+'_'+v]=1;
  let kk=F(t/tf)*tf,c=O[kk]||(O[kk]={time:kk,o:v,h:v,l:v,c:v,p:[],g:0,r:0});
  c.h=A(c.h,v);c.l=Z(c.l,v);c.p.push([t,v])});
 let b=Object.values(O).sort((a,c)=>a.time-c.time),pPrev=null,z=1;
 b.forEach((c,i)=>{c.p.sort((a,b)=>a[0]-b[0]);c.c=c.p[c.p.length-1][1];
  c.o=i?b[i-1].c:c.p[0][1];c.h=A(c.h,c.o,c.c);c.l=Z(c.l,c.o,c.c);
  c.col=c.c>c.o?1:c.c<c.o?-1:0;
  c.p.forEach(q=>{let v=q[1];if(pPrev!=null)v>pPrev?z=1:v<pPrev&&(z=0);
   z?c.g++:c.r++;pPrev=v})});
 let done=b.filter(c=>c.time<CM),prev=done[done.length-1],
  cur=b.find(c=>c.time==CM)||b[b.length-1];
 let db;try{db=JSON.parse(localStorage.getItem(key(m,tf)))}catch(_){}
 if(!db||!db.cnt||!db.labels){db=newLog(a,CM,tf);
  localStorage.setItem(key(m,tf),JSON.stringify(db))}
 // শেষ হওয়া ক্যান্ডেল একবারই প্রসেস: ঝুলন্ত সিগনালের ফল, লেবেল জমা, নতুন ট্রিগার
 // লেবেল = [মোট টিক, ওই সময়ের গড় গতি] — দুটোই থেকে যায়
 if(prev&&prev.time>db.last){
  let gap=prev.time-db.last>tf;
  if(gap){if(db.pend)db.cancelled++;db.pend=null}
  else{
   if(db.pend&&db.pend.forTime==prev.time){
    if(prev.col){db.cnt[1]++;if(prev.col==db.pend.dir)db.cnt[0]++}
    db.pend=null}
   let tot=prev.g+prev.r,full=prev.time>=A(db.firstFull,SESS[tf]);
   if(full&&tot>=minN){
    let si=speedInfo(tot,tf,db.prevSpeeds);
    db.labels[prev.time]=[tot,si.avg];
    if(si.fast&&prev.col)db.pend={dir:prev.col,forTime:prev.time+tf};
    db.prevSpeeds.push(si.speed);
    if(db.prevSpeeds.length>10)db.prevSpeeds.shift()}
  }
  db.last=prev.time;
  let lk=Object.keys(db.labels).sort();
  while(lk.length>60)delete db.labels[lk.shift()];
  localStorage.setItem(key(m,tf),JSON.stringify(db))}
 // চলতি ক্যান্ডেলের গতি: এখন পর্যন্ত টিক ÷ কেটে যাওয়া সেকেন্ড
 let elapsed=A(1,a-CM),curTot=cur?cur.g+cur.r:0,
  ci=speedInfo(curTot,elapsed,db.prevSpeeds);
 E('ক্যান্ডেল স্পিড  '+tfName);
 M1.textContent='চলতি গতি '+f2(ci.speed)+'/সে · গড় গতি '+
  (ci.avg?f2(ci.avg)+'/সে':'-')+' · অনুপাত '+
  (ci.ratio==null?'-':ci.ratio.toFixed(2)+'x')+
  (ci.fast?' · দ্রুত ⚡':'');
 BAR.style.width=(ci.ratio==null?0:Z(100,ci.ratio/2*100))+'%';
 BAR.style.background=ci.ratio!=null&&ci.ratio>=1.5?'#ff5252':
  ci.ratio!=null&&ci.ratio>=1?'#7CFC00':'#4fc3f7';
 let plab=prev?db.labels[prev.time]:null;
 VF.textContent=prev?'আগের ক্যান্ডেল · গতি '+
  f2((plab?plab[0]:prev.g+prev.r)/tf)+'/সে · গড় গতি '+
  (plab&&plab[1]?f2(plab[1])+'/সে':'-')+
  ' · টিক '+(plab?plab[0]:prev.g+prev.r):'আগের ক্যান্ডেল -';
 CNT.textContent='দ্রুত গতি (গড়ের ১.৫ গুণ+) একই দিকে: '+
  db.cnt[0]+'/'+db.cnt[1]+' '+pc(db.cnt[0],db.cnt[1])+
  ' · লক্ষ্য ২০০ · ব্রেক-ইভেন 52.6%'+
  (db.cancelled?' · বাতিল '+db.cancelled:'');
 PR8.textContent=PR+' · স্পিড মিটার (টিক/সে · ডেমো টেস্ট)';
 REP='qsp রিপোর্ট · '+new Date().toLocaleString()+
  '\nপেয়ার: '+PR+' · timeframe: '+tfName+
  '\n'+M1.textContent+'\n'+VF.textContent+
  '\nশেষ ক্যান্ডেলের রঙ: '+done.slice(-4).map(c=>colName(c.col)).join(' · ')+
  '\nকাউন্টার (পরের ক্যান্ডেলের রঙে, doji বাদ): দ্রুত গতি একই দিকে '+
  db.cnt[0]+'/'+db.cnt[1]+' '+pc(db.cnt[0],db.cnt[1])+
  '\nনিয়ম: শেষ-হওয়া ক্যান্ডেলের গতি আগের ১০ লাইভ ক্যান্ডেলের গড় গতির >=1.5 গুণ হলে পরের ক্যান্ডেল একই দিকে।'+
  '\nলক্ষ্য ২০০ সিগনাল, তার আগে প্রমাণ নয়। ব্রেক-ইভেন 90% পেআউটে 52.6%, 93%-এ 51.8%।';
 let Q=b.slice(-20);if(!Q.length)return;
 x.clearRect(0,0,W,H);
 let u=A(...Q.map(c=>c.h)),v=Z(...Q.map(c=>c.l));if(u==v){u+=.0001;v-=.0001}
 let w=W-30,top=40,bot=H-40,y=s=>top+(u-s)/(u-v)*(bot-top),s=w/Q.length,
 J=(a,b,c,e)=>{x.beginPath();x.moveTo(a,b);x.lineTo(c,e);x.stroke()};
 x.strokeStyle='#555';x.setLineDash([4,4]);J(w-s/2,0,w-s/2,H);x.setLineDash([]);
 x.textAlign='center';
 // sampled ক্যান্ডেলের গড়: আগের sampled ক্যান্ডেলগুলোর গতির গড়
 let sampSpeeds=b.map(c=>(c.g+c.r)/tf),bIdx={};
 b.forEach((c,i)=>bIdx[c.time]=i);
 Q.forEach((c,i)=>{let a=s*i+s/2,bw=A(5,Z(9,s*.42)),isCur=c.time==CM,
  lab=db.labels[c.time],sampled=!lab&&!isCur,
  speed=isCur?ci.speed:(lab?lab[0]:c.g+c.r)/tf,
  avg=isCur?ci.avg:lab?lab[1]:
   mean(sampSpeeds.slice(A(0,bIdx[c.time]-10),bIdx[c.time]));
  x.lineWidth=1.5;x.strokeStyle=x.fillStyle=c.col>=0?'lime':'red';J(a,y(c.h),a,y(c.l));
  let t=y(A(c.o,c.c));x.fillRect(a-bw/2,t,bw,A(2,y(Z(c.o,c.c))-t));
  // উপরে ওই ক্যান্ডেলের গতি, নিচে গড় গতি — শেষ হলেও লেখা থাকে
  x.font='bold '+(sampled?10:13)+'px Arial';
  x.fillStyle=sampled?'#999':'#fff';
  x.fillText(f2(speed),a,A(14,y(c.h)-6));
  x.fillStyle=sampled?'#8a8a5a':'#ff0';
  x.fillText(avg?f2(avg):'-',a,Z(H-4,y(c.l)+18))});
}catch(e){E(e.message)}}
window.__qsp={speedInfo,mean,newLog,clamp,clampPanel,clampMB};
U()}catch(e){alert('qsp: '+e.message)}})();
