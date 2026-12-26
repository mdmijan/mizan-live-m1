// qsp2 — ক্যান্ডেল স্পিড: সর্বোচ্চ/সর্বনিম্ন গতি (2026-12-26)
// প্রতি ক্যান্ডেলের উপরে সর্বোচ্চ গতি, নিচে সর্বনিম্ন গতি, অন্য কিছু নয়।
// 1m: প্রতি ১ সেকেন্ডে টিক সংখ্যা = ওই সেকেন্ডের গতি (টিক/সে);
// সর্বোচ্চ = সবচেয়ে বেশি টিকের সেকেন্ড, সর্বনিম্ন = সবচেয়ে কম টিকের
// সম্পূর্ণ সেকেন্ড (টিক না এলে 0.00)। 5m: প্রতি ৫ সেকেন্ডের বালতি,
// টিক সংখ্যা ÷ ৫ = গতি। চলতি ক্যান্ডেলে এখন পর্যন্ত হিসাব, চলতি
// আংশিক বালতি সর্বনিম্নে ধরা হয় না।
// শুধু প্যানেল খোলা অবস্থায় পুরো দেখা লাইভ ক্যান্ডেলেই লেবেল;
// চালুর আগের sampled ক্যান্ডেলে কোনো সংখ্যা নয় (আগে 0.07-এর ভিড় হতো)।
// শেষ ১২টা ক্যান্ডেল, ফাঁক বেশি, বড় বোল্ড সংখ্যা হ্যালোসহ।
// শেষ হওয়া ক্যান্ডেলের সর্বোচ্চ/সর্বনিম্ন localStorage-এ থাকে,
// রিলোডের পরেও লেখা থাকে। লগ qsp2 (1m) / qsp2-5m (5m), ফ্রেশ।
// অর্ধেক সেকেন্ড পরপর দেখায় মাঝখানে উল্টে যাওয়া টিক মিস হতে পারে;
// ট্যাব পেছনে গেলে গণনা থামতে পারে, তখন সর্বনিম্ন কম দেখাতে পারে।
// ড্যাশবোর্ড যেকোনো জায়গা ধরে (বোতাম বাদে) ৪ দিকে টানা যায়,
// জায়গা মনে থাকে; মিনিমাইজে বৃত্ত, বৃত্তে ট্যাপ বনাম টানা আলাদা।
// ডেমো লাইভ টেস্টের জন্য, আসল টাকার সিগনাল নয়।
(()=>{try{
let{max:A,min:Z,abs:B,floor:F}=Math,D=document,W=innerWidth*.96-10|0,H=innerHeight*.44-20|0,d=D.createElement('div');
['qsp','qtm','qspmin','qtmmin','qspstyle','qtmstyle'].forEach(i=>D.getElementById(i)?.remove());d.id='qsp';
d.style.cssText='position:fixed;top:8px;left:4px;z-index:99999;background:#000;color:#fff;border:1px solid #9fd8a8;font:13px Arial;touch-action:none;width:'+(W+2)+'px';
d.innerHTML='<div id=tdrag style="background:#063;color:#fff;text-align:center;font-size:15px;font-weight:bold;padding:7px 0;touch-action:none;user-select:none;-webkit-user-select:none;cursor:move">✥ যেকোনো জায়গা ধরে ৪ দিকে টানো ← ↑ ↓ →</div>'
+'<b id=ti style="font-size:19px">ক্যান্ডেল স্পিড</b> <button id=tauto style="font-size:14px;padding:2px 8px">অটো</button> <button id=t1 style="font-size:14px;padding:2px 8px">1m</button> <button id=t5 style="font-size:14px;padding:2px 8px">5m</button>'
+'<span id=tt style="float:right;color:#ff0;font-size:16px;font-weight:bold">--</span><button id=tx style=float:right>x</button><button id=tr style="float:right;font-size:14px;padding:2px 8px">রিসেট</button><button id=tmin style="float:right;font-size:16px;padding:2px 9px" title="মিনিমাইজ">—</button>'
+'<div style="font-size:13px;padding:1px 0"><span id=tpair style="color:#8ef"></span><button id=trep style="float:right;font-size:13px;padding:2px 8px">রিপোর্ট কপি</button></div>'
+'<div style="font-size:13px;color:#ccc;padding:1px 0">ক্যান্ডেলের <b style="color:#fff">উপরে সর্বোচ্চ গতি</b> · <b style="color:#ff0">নিচে সর্বনিম্ন গতি</b> (টিক/সে)</div>'
+'<canvas id=tc width='+W+' height='+H+' style=display:block>';
D.body.append(d);
let q=id=>d.querySelector('#'+id),I=q('ti'),BA=q('tauto'),B1=q('t1'),B5=q('t5'),T=q('tt'),BX=q('tx'),BR=q('tr'),BM=q('tmin'),DR=q('tdrag'),PR8=q('tpair'),RP=q('trep'),x=q('tc').getContext('2d'),
S,Y,PF,j,K='',L=[],n=0,CM=0,NOW=0,PR='',TF=60,MAN=0,REP='qsp2 রিপোর্ট · এখনো ডাটা আসেনি',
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
function key(m,tf){return tf==300?'qsp2-5m:'+m:'qsp2:'+m}
function newLog(s,cm,tf){return{s:s,last:cm-tf,firstFull:cm+tf,labels:{}}}
// বালতি গতি: 1m-এ ১ সেকেন্ড, 5m-এ ৫ সেকেন্ডের বালতি।
// points=[[time,value]...], start=ক্যান্ডেল শুরু, upto=কত সেকেন্ড পর্যন্ত
// সম্পূর্ণ (শেষ ক্যান্ডেলে tf, চলতিতে কেটে যাওয়া সেকেন্ড)।
// max=সবচেয়ে দ্রুত বালতির গতি, min=সবচেয়ে ধীর সম্পূর্ণ বালতির গতি।
function bucketSpeeds(points,start,tf,upto){
 let bs=tf==300?5:1,nb=tf/bs,counts=new Array(nb).fill(0),tot=0;
 (points||[]).forEach(q=>{let t=Array.isArray(q)?q[0]:q,
  i=Math.floor((t-start)/bs);
  if(i>=0&&i<nb){counts[i]++;tot++}});
 let full=Math.min(nb,Math.floor(upto/bs)),speeds=[];
 for(let i=0;i<nb;i++){
  if(i<full)speeds.push(counts[i]/bs);
  else if(i==full&&upto>full*bs)
   speeds.push(counts[i]/Math.max(1,upto-full*bs));
  else break}
 let done=speeds.slice(0,full);
 return{max:speeds.length?Math.max(...speeds):0,
  min:done.length?Math.min(...done):(speeds.length?speeds[0]:0),
  total:tot,counts:counts}}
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
let f2=v=>(isFinite(+v)?+v:0).toFixed(2);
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
 if(!db||!db.labels){db=newLog(a,CM,tf);
  localStorage.setItem(key(m,tf),JSON.stringify(db))}
 // শেষ হওয়া ক্যান্ডেল একবারই প্রসেস: পুরো লাইভ দেখা হলে
 // সর্বোচ্চ/সর্বনিম্ন গতি লেবেল জমা থাকে, রিলোডের পরেও থাকে
 if(prev&&prev.time>db.last){
  let tot=prev.g+prev.r,full=prev.time>=A(db.firstFull,SESS[tf]);
  if(full&&tot>=minN){
   let bs2=bucketSpeeds(prev.p,prev.time,tf,tf);
   db.labels[prev.time]=[bs2.max,bs2.min,tot]}
  db.last=prev.time;
  let lk=Object.keys(db.labels).sort();
  while(lk.length>60)delete db.labels[lk.shift()];
  localStorage.setItem(key(m,tf),JSON.stringify(db))}
 // চলতি ক্যান্ডেল: এখন পর্যন্ত সর্বোচ্চ/সর্বনিম্ন গতি
 let elapsed=A(1,a-CM),
  ci=cur?bucketSpeeds(cur.p,CM,tf,elapsed):{max:0,min:0,total:0};
 E('ক্যান্ডেল স্পিড  '+tfName);
 PR8.textContent=PR+' · সর্বোচ্চ/সর্বনিম্ন গতি (টিক/সে)';
 let plab=prev?db.labels[prev.time]:null;
 REP='qsp2 রিপোর্ট · '+new Date().toLocaleString()+
  '\nপেয়ার: '+PR+' · timeframe: '+tfName+
  '\nচলতি ক্যান্ডেল · সর্বোচ্চ গতি '+f2(ci.max)+'/সে · সর্বনিম্ন গতি '+
  f2(ci.min)+'/সে · টিক '+ci.total+
  '\nআগের ক্যান্ডেল · '+(plab?'সর্বোচ্চ গতি '+f2(plab[0])+'/সে · সর্বনিম্ন গতি '+
   f2(plab[1])+'/সে · টিক '+plab[2]:'লেবেল নেই (প্যানেল চালুর আগের/sampled)')+
  '\nশেষ ক্যান্ডেলের রঙ: '+done.slice(-4).map(c=>colName(c.col)).join(' · ')+
  '\nনিয়ম: '+(tf==300?'প্রতি ৫ সেকেন্ডের বালতিতে টিক÷৫':'প্রতি ১ সেকেন্ডে টিক সংখ্যা')+
  ' = গতি; উপরে সর্বোচ্চ, নিচে সর্বনিম্ন। শুধু লাইভ দেখা ক্যান্ডেলে লেবেল।';
 let Q=b.slice(-12);if(!Q.length)return;
 x.clearRect(0,0,W,H);
 let u=A(...Q.map(c=>c.h)),v=Z(...Q.map(c=>c.l));if(u==v){u+=.0001;v-=.0001}
 let w=W-36,top=48,bot=H-48,y=s=>top+(u-s)/(u-v)*(bot-top),s=w/Q.length,
 J=(a,b,c,e)=>{x.beginPath();x.moveTo(a,b);x.lineTo(c,e);x.stroke()};
 x.strokeStyle='#555';x.setLineDash([4,4]);J(w-s/2,0,w-s/2,H);x.setLineDash([]);
 x.textAlign='center';
 Q.forEach((c,i)=>{let a=s*i+s/2,bw=A(7,Z(15,s*.4)),isCur=c.time==CM,
  lab=db.labels[c.time];
  x.lineWidth=2;x.strokeStyle=x.fillStyle=c.col>=0?'lime':'red';J(a,y(c.h),a,y(c.l));
  let t=y(A(c.o,c.c));x.fillRect(a-bw/2,t,bw,A(2,y(Z(c.o,c.c))-t));
  // শুধু লাইভ ক্যান্ডেলে লেবেল: উপরে সর্বোচ্চ, নিচে সর্বনিম্ন গতি।
  // চালুর আগের sampled ক্যান্ডেলে কোনো সংখ্যা নয়।
  if(!lab&&!isCur)return;
  let mx=isCur?ci.max:lab[0],mn=isCur?ci.min:lab[1];
  x.font='bold 16px Arial';x.lineWidth=4;x.strokeStyle='#000';
  x.strokeText(f2(mx),a,A(18,y(c.h)-8));
  x.fillStyle='#fff';x.fillText(f2(mx),a,A(18,y(c.h)-8));
  x.strokeText(f2(mn),a,Z(H-6,y(c.l)+24));
  x.fillStyle='#ff0';x.fillText(f2(mn),a,Z(H-6,y(c.l)+24))});
}catch(e){E(e.message)}}
window.__qsp={bucketSpeeds,newLog,clamp,clampPanel,clampMB};
U()}catch(e){alert('qsp2: '+e.message)}})();
