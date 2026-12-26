// qsp3 — ক্যান্ডেল দামের গতি (2026-12-26)
// গতি = প্রতি সেকেন্ডে দাম কত পয়েন্ট নড়েছে (টিক সংখ্যা নয়)।
// ১ পয়েন্ট = দামের শেষ দশমিক ঘর (যেমন 0.59988-এ ১ পয়েন্ট = 0.00001)।
// প্রতি মুহূর্তে গতি মাপা হয় গত ১ সেকেন্ডে দাম কতটা বদলেছে তা দিয়ে;
// প্রতি ক্যান্ডেলের উপরে ওই ক্যান্ডেলের সর্বোচ্চ গতি, নিচে সর্বনিম্ন
// গতি (পয়েন্ট/সে), বড় বোল্ড সংখ্যায়। উপরে স্পিড মিটার: চলতি গতি
// বারসহ, দাম ওঠার দিকে সবুজ, নামার দিকে লাল।
// শুধু প্যানেল খোলা অবস্থায় পুরো দেখা লাইভ ক্যান্ডেলেই লেবেল;
// চালুর আগের ক্যান্ডেলে কোনো সংখ্যা নয়। শেষ হওয়া ক্যান্ডেলের
// সর্বোচ্চ/সর্বনিম্ন localStorage-এ থাকে, রিলোডের পরেও লেখা থাকে।
// লগ qsp3 (1m) / qsp3-5m (5m), ফ্রেশ — আগের টিক-গতির হিসাব মিশবে না।
// অর্ধেক সেকেন্ড পরপর দেখায় মাঝখানে উল্টে যাওয়া নড়াচড়া মিস হতে
// পারে; ট্যাব পেছনে গেলে নমুনা কম পড়বে, তখন ওই ক্যান্ডেলের লেবেল
// বসবে না (কভারেজ যাচাই আছে)।
// ড্যাশবোর্ড যেকোনো জায়গা ধরে (বোতাম বাদে) ৪ দিকে টানা যায়,
// জায়গা মনে থাকে; মিনিমাইজে বৃত্ত, বৃত্তে ট্যাপ বনাম টানা আলাদা।
// ডেমো লাইভ টেস্টের জন্য, আসল টাকার সিগনাল নয়।
(()=>{try{
let{max:A,min:Z,abs:B,floor:F}=Math,D=document,W=innerWidth*.96-10|0,H=innerHeight*.40-20|0,d=D.createElement('div');
['qsp','qtm','qspmin','qtmmin','qspstyle','qtmstyle'].forEach(i=>D.getElementById(i)?.remove());d.id='qsp';
d.style.cssText='position:fixed;top:8px;left:4px;z-index:99999;background:#000;color:#fff;border:1px solid #9fd8a8;font:13px Arial;touch-action:none;width:'+(W+2)+'px';
d.innerHTML='<div id=tdrag style="background:#063;color:#fff;text-align:center;font-size:15px;font-weight:bold;padding:7px 0;touch-action:none;user-select:none;-webkit-user-select:none;cursor:move">✥ যেকোনো জায়গা ধরে ৪ দিকে টানো ← ↑ ↓ →</div>'
+'<b id=ti style="font-size:19px">দামের গতি</b> <button id=tauto style="font-size:14px;padding:2px 8px">অটো</button> <button id=t1 style="font-size:14px;padding:2px 8px">1m</button> <button id=t5 style="font-size:14px;padding:2px 8px">5m</button>'
+'<span id=tt style="float:right;color:#ff0;font-size:16px;font-weight:bold">--</span><button id=tx style=float:right>x</button><button id=tr style="float:right;font-size:14px;padding:2px 8px">রিসেট</button><button id=tmin style="float:right;font-size:16px;padding:2px 9px" title="মিনিমাইজ">—</button>'
+'<div style="font-size:13px;padding:1px 0"><span id=tpair style="color:#8ef"></span><button id=trep style="float:right;font-size:13px;padding:2px 8px">রিপোর্ট কপি</button></div>'
+'<div id=tmeter style="font-size:16px;font-weight:bold;padding:2px 0">চলতি গতি -- পয়েন্ট/সে</div>'
+'<div style="background:#222;height:12px;margin:2px 0"><div id=tbar style="background:#888;height:12px;width:0%"></div></div>'
+'<div style="font-size:13px;color:#ccc;padding:1px 0">গতি = প্রতি সেকেন্ডে দাম কত পয়েন্ট নড়েছে · ক্যান্ডেলের <b style="color:#fff">উপরে সর্বোচ্চ</b> · <b style="color:#ff0">নিচে সর্বনিম্ন</b> (পয়েন্ট/সে)</div>'
+'<canvas id=tc width='+W+' height='+H+' style=display:block>';
D.body.append(d);
let q=id=>d.querySelector('#'+id),I=q('ti'),BA=q('tauto'),B1=q('t1'),B5=q('t5'),T=q('tt'),BX=q('tx'),BR=q('tr'),BM=q('tmin'),PR8=q('tpair'),RP=q('trep'),MT=q('tmeter'),MBAR=q('tbar'),x=q('tc').getContext('2d'),
S,Y,PF,j,K='',L=[],n=0,CM=0,NOW=0,PR='',TF=60,MAN=0,REP='qsp3 রিপোর্ট · এখনো ডাটা আসেনি',
SESS={},BUF=[],ST={60:{},300:{}},DBS={},DEC=0,CURSPD=0,CURDIR=0,LASTA=0,
E=s=>I.textContent=s,V=setInterval(U,500);
BX.onclick=()=>{clearInterval(V);d.remove();MB.remove()};
BR.onclick=()=>{if(PR&&confirm(PR+' '+(TF==300?'5m':'1m')+
 ' গতির লাইভ হিসাব মুছে এখন থেকে ফ্রেশ শুরু করবে?')){
 let db=newLog(NOW,CM,TF);DBS[TF]=db;
 localStorage.setItem(key(PR,TF),JSON.stringify(db));
 ST[TF]={};SESS[TF]=CM+TF;U()}};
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
function key(m,tf){return tf==300?'qsp3-5m:'+m:'qsp3:'+m}
function newLog(s,cm,tf){return{s:s,firstFull:cm+tf,labels:{}}}
// দামের দশমিক ঘর: 0.59988 -> 5, 132.298 -> 3। ১ পয়েন্ট = শেষ ঘর।
function decimalsOf(v){let s=String(Math.abs(+v));
 if(s.includes('e')||s.includes('E'))return 8;
 let i=s.indexOf('.');return i<0?0:Z(8,s.length-i-1)}
// গত ১ সেকেন্ডের দাম বদল থেকে গতি: buf=[[সময়,দাম]...] সাজানো,
// (t,p) এখনকার। ফেরত raw = দাম/সেকেন্ড, dir = ওঠা +1 / নামা -1 / স্থির 0।
// ১ সেকেন্ড আগের কাছাকাছি নমুনা না থাকলে বা ফাঁক বেশি হলে null।
function speedSample(buf,t,p){let ref=null;
 for(let i=0;i<buf.length;i++){if(buf[i][0]<=t-0.8)ref=buf[i];else break}
 if(!ref||t-ref[0]>2.5||t<=ref[0])return null;
 let dp=p-ref[1];
 return{raw:B(dp)/(t-ref[0]),dir:dp>0?1:dp<0?-1:0}}
function updState(st,raw,t){
 if(!st.n||raw>st.max)st.max=raw;
 if(!st.n||raw<st.min)st.min=raw;
 if(!st.n)st.first=t;
 st.last=t;st.n++;return st}
function fmtSpeed(pts){if(!isFinite(pts)||pts<0)pts=0;
 return pts>=100?pts.toFixed(0):pts.toFixed(1)}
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
function loadDB(m,tf,a,cm){if(DBS[tf])return DBS[tf];
 let db;try{db=JSON.parse(localStorage.getItem(key(m,tf)))}catch(_){}
 if(!db||!db.labels){db=newLog(a,cm,tf);
  localStorage.setItem(key(m,tf),JSON.stringify(db))}
 DBS[tf]=db;return db}
// শেষ হওয়া ক্যান্ডেলের লেবেল জমা: শুধু পুরো লাইভ দেখা ও
// যথেষ্ট নমুনা থাকলে। লেবেল raw দাম/সে-তে থাকে, দেখানোর সময়
// পয়েন্টে বদল হয়, তাই দশমিক ঘরের হিসাব পরে বদলালেও ঠিক থাকে।
function finalize(m,a){[60,300].forEach(tf=>{
 let cm=F(a/tf)*tf,db=loadDB(m,tf,a,cm),changed=0;
 Object.keys(ST[tf]).forEach(cts=>{let ct=+cts,st=ST[tf][cts];
  if(ct>=cm)return;
  let edge=tf==300?20:6,minN=tf==300?60:15;
  if(ct>=A(db.firstFull,SESS[tf]||0)&&st.n>=minN&&
   st.first<=ct+edge&&st.last>=ct+tf-edge&&!db.labels[ct]){
   db.labels[ct]=[st.max,st.min,st.n];changed=1}
  delete ST[tf][cts]});
 if(changed){let lk=Object.keys(db.labels).sort();
  while(lk.length>60)delete db.labels[lk.shift()];
  localStorage.setItem(key(m,tf),JSON.stringify(db))}})}
function U(){try{
 if(++n%4<1||!S)S=G()||S;if(!S)return E('NO STORE');
 let t=S.getState(),g=t.chartSettings.chartById.graph,m=Y||g.symbol,h=g.historyPoints,q=t.quotes.quoteBySymbol[m];
 if(!m||!h||!q)return E('NO DATA');
 if(j!=m){j=m;L=[];K='';BUF=[];ST={60:{},300:{}};DBS={};DEC=0;CURSPD=0;CURDIR=0;LASTA=0}PR=m;
 TF=MAN||findTF(g,2)||findTF(t.chartSettings,2)||PF||60;
 let tf=TF,tfName=tf==300?'5m':'1m';
 [BA,B1,B5].forEach((b,i)=>{let on=(i==0&&!MAN)||(i==1&&MAN==60)||(i==2&&MAN==300);
  b.style.background=on?'lime':'#222';b.style.color=on?'#000':'#fff'});
 let a=q.time>1e11?q.time/1000:+q.time,price=+q.price,
  rem=tf-(F(a)%tf),k=a+'_'+price,O={},e={};NOW=a;
 CM=F(a/tf)*tf;
 if(!SESS[60]){SESS[60]=F(a/60)*60+60;SESS[300]=F(a/300)*300+300}
 T.textContent=F(rem/60)+':'+((rem%60)<10?'0':'')+(rem%60);
 DEC=A(DEC,decimalsOf(price));
 if(k!=K&&a>=LASTA){K=k;LASTA=a;L.push({time:a,value:price});
  if(L.length>20000)L=L.slice(-10000);
  // দামের গতি: গত ১ সেকেন্ডে দাম কতটা বদলেছে
  let sp=speedSample(BUF,a,price);
  BUF.push([a,price]);
  while(BUF.length&&BUF[0][0]<a-10)BUF.shift();
  if(sp){CURSPD=sp.raw;CURDIR=sp.dir;
   [60,300].forEach(f=>{let ct=F(a/f)*f;
    updState(ST[f][ct]||(ST[f][ct]={max:0,min:0,n:0,first:0,last:0}),sp.raw,a)})}}
 finalize(m,a);
 let db=loadDB(m,tf,a,CM),pts=raw=>raw*Math.pow(10,DEC);
 h.concat(L).forEach(p=>{let t=p.time>1e11?p.time/1000:+p.time,v=+p.value;
  if(!isFinite(t+v)||v<=0||e[t+'_'+v])return;e[t+'_'+v]=1;
  let kk=F(t/tf)*tf,c=O[kk]||(O[kk]={time:kk,o:v,h:v,l:v,c:v,p:[]});
  c.h=A(c.h,v);c.l=Z(c.l,v);c.p.push([t,v])});
 let b=Object.values(O).sort((a,c)=>a.time-c.time);
 b.forEach((c,i)=>{c.p.sort((a,b)=>a[0]-b[0]);c.c=c.p[c.p.length-1][1];
  c.o=i?b[i-1].c:c.p[0][1];c.h=A(c.h,c.o,c.c);c.l=Z(c.l,c.o,c.c);
  c.col=c.c>c.o?1:c.c<c.o?-1:0});
 let done=b.filter(c=>c.time<CM),prev=done[done.length-1];
 let cst=ST[tf][CM],cmax=cst?cst.max:CURSPD,cmin=cst?cst.min:CURSPD;
 E('দামের গতি  '+tfName);
 PR8.textContent=PR+' · সর্বোচ্চ/সর্বনিম্ন গতি (পয়েন্ট/সে)';
 let arrow=CURDIR>0?' ↑':CURDIR<0?' ↓':' →',
  mcol=CURDIR>0?'lime':CURDIR<0?'#f66':'#888';
 MT.textContent='চলতি গতি '+fmtSpeed(pts(CURSPD))+' পয়েন্ট/সে'+arrow+
  ' · এই ক্যান্ডেলে সর্বোচ্চ '+fmtSpeed(pts(cmax))+
  ' · সর্বনিম্ন '+fmtSpeed(pts(cmin));
 MT.style.color=mcol;
 let Q=b.slice(-12),scale=A(5,pts(cmax),pts(CURSPD));
 Q.forEach(c=>{let lab=db.labels[c.time];if(lab)scale=A(scale,pts(lab[0]))});
 MBAR.style.width=Z(100,pts(CURSPD)/scale*100)+'%';
 MBAR.style.background=mcol;
 let plab=prev?db.labels[prev.time]:null;
 REP='qsp3 রিপোর্ট · '+new Date().toLocaleString()+
  '\nপেয়ার: '+PR+' · timeframe: '+tfName+
  '\nগতি = প্রতি সেকেন্ডে দাম কত পয়েন্ট নড়েছে (১ পয়েন্ট = '+
  Math.pow(10,-DEC).toFixed(DEC)+'), গত ১ সেকেন্ডের দাম বদল থেকে মাপা।'+
  '\nচলতি গতি '+fmtSpeed(pts(CURSPD))+' পয়েন্ট/সে'+arrow+
  ' · এই ক্যান্ডেলে সর্বোচ্চ '+fmtSpeed(pts(cmax))+
  ' · সর্বনিম্ন '+fmtSpeed(pts(cmin))+
  '\nআগের ক্যান্ডেল · '+(plab?'সর্বোচ্চ গতি '+fmtSpeed(pts(plab[0]))+
   ' পয়েন্ট/সে · সর্বনিম্ন গতি '+fmtSpeed(pts(plab[1]))+
   ' পয়েন্ট/সে · নমুনা '+plab[2]:'লেবেল নেই (প্যানেল চালুর আগের/আংশিক দেখা)')+
  '\nশেষ ক্যান্ডেলের রঙ: '+done.slice(-4).map(c=>colName(c.col)).join(' · ')+
  '\nনিয়ম: ক্যান্ডেলের উপরে সর্বোচ্চ গতি, নিচে সর্বনিম্ন গতি। শুধু পুরো লাইভ দেখা ক্যান্ডেলে লেবেল।';
 if(!Q.length)return;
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
  // চালুর আগের ক্যান্ডেলে কোনো সংখ্যা নয়।
  if(!lab&&!isCur)return;
  let mx=isCur?cmax:lab[0],mn=isCur?cmin:lab[1];
  x.font='bold 16px Arial';x.lineWidth=4;x.strokeStyle='#000';
  x.strokeText(fmtSpeed(pts(mx)),a,A(18,y(c.h)-8));
  x.fillStyle='#fff';x.fillText(fmtSpeed(pts(mx)),a,A(18,y(c.h)-8));
  x.strokeText(fmtSpeed(pts(mn)),a,Z(H-6,y(c.l)+24));
  x.fillStyle='#ff0';x.fillText(fmtSpeed(pts(mn)),a,Z(H-6,y(c.l)+24))});
}catch(e){E(e.message)}}
window.__qsp3={speedSample,updState,decimalsOf,fmtSpeed,newLog,U};
U()}catch(e){alert('qsp3: '+e.message)}})();
