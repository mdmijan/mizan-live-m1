// qtm — টিক মেট্রিকস লাইভ টেস্ট প্যানেল (2026-12-26)
// Quotex ডেটায় আসল লট/ভলিউম নেই; এখানে সব সংখ্যা টিকের, লটের নয়।
// বায়ার টিক = আগের টিকের চেয়ে দাম উপরে, সেলার = নিচে, সমান হলে আগের রঙ।
// প্রতি ক্যান্ডেলের উপরে বায়ার সংখ্যা (সবুজ), নিচে সেলার সংখ্যা (লাল);
// শেষ হওয়া ক্যান্ডেলের সংখ্যা শেষ ২০টা পর্যন্ত লেখা থাকে, localStorage-এ
// জমা থাকে বলে রিলোডের পরেও থাকে। প্যানেল চালুর আগের ক্যান্ডেলের সংখ্যা
// sampled (আসল টিক নয়) — ধূসর রঙে দেখায়।
// প্রতিটা মেট্রিকের অনুপাত দেখায়: টিকের গতি ও গড়ের তুলনায় অনুপাত,
// বায়ার অনুপাত, শোষণ অনুপাত (টিক ÷ আগের মাঝারি টিক) ও বডি/রেঞ্জ,
// ডাইভারজেন্স অনুপাত (বায়ার-সেলার)÷মোট, প্রথম ১৫সে (5m-এ ৭৫সে) চাপের
// অনুপাত, টিক-গড় দামের বিচ্যুতির অনুপাত, বেশি টিকের দামের অংশ।
// আগে থেকে ঘোষিত ৪টা নিয়মের লাইভ কাউন্টার, পরের ক্যান্ডেলের রঙে জয়/হার,
// doji গোনা হয় না। প্রতিটার রায় ২০০ সিগনালে; তার আগে প্রমাণ নয়।
//  ১ অনুপাত: বায়ার অনুপাত >=60% হলে UP, <=40% হলে DOWN (একই দিকে)
//  ২ শোষণ: টিক আগের মাঝারির >=1.5 গুণ, বডি/রেঞ্জ <=30%, এক পক্ষ >=55%
//     হলে সেই পক্ষের উল্টো দিকে
//  ৩ প্রথম১৫: প্রথম অংশের বায়ার অনুপাত >=60% UP, <=40% DOWN
//  ৪ ডাইভারজেন্স: সবুজ ক্যান্ডেলে বায়ার অনুপাত <45% হলে DOWN,
//     লাল ক্যান্ডেলে >55% হলে UP
// ট্রিগার শুধু প্যানেল খোলা অবস্থায় পুরো দেখা, যথেষ্ট টিকওয়ালা
// (1m >=30, 5m >=50) শেষ-হওয়া ক্যান্ডেল থেকে। অর্ধেক সেকেন্ড পরপর
// দেখায় মাঝখানে উল্টে যাওয়া টিক মিস হতে পারে।
// লাইভ লগ qtm1 (1m) / qtm1-5m (5m), পেয়ার অনুযায়ী আলাদা।
// ড্যাশবোর্ড উপরের বার ধরে ডানে-বামে-উপরে-নিচে-কোণাকুণি টানা যায়,
// জায়গা মনে থাকে (qtm-pos); মিনিমাইজে অ্যানিমেশনসহ বৃত্ত হয়, বৃত্তটাও
// টানা যায় (qtm-minpos), ট্যাপে খোলে, গণনা চলতেই থাকে।
// ডেমো লাইভ টেস্টের জন্য, আসল টাকার সিগনাল নয়।
(()=>{try{
let{max:A,min:Z,abs:B,floor:F}=Math,D=document,W=innerWidth*.96-10|0,H=innerHeight*.40-20|0,d=D.createElement('div');
D.getElementById('qtm')?.remove();D.getElementById('qtmmin')?.remove();D.getElementById('qtmstyle')?.remove();d.id='qtm';
d.style.cssText='position:fixed;top:8px;left:4px;z-index:99999;background:#000;color:#fff;border:1px solid #9fd8a8;font:13px Arial;touch-action:none;width:'+(W+2)+'px';
d.innerHTML='<div id=tdrag style="background:#063;color:#fff;text-align:center;font-size:15px;font-weight:bold;padding:7px 0;touch-action:none;user-select:none;-webkit-user-select:none;cursor:move">✥ এখানে ধরে ৪ দিকে টানো ← ↑ ↓ →</div>'
+'<b id=ti style="font-size:19px">টিক মেট্রিকস</b> <button id=tauto style="font-size:14px;padding:2px 8px">অটো</button> <button id=t1 style="font-size:14px;padding:2px 8px">1m</button> <button id=t5 style="font-size:14px;padding:2px 8px">5m</button>'
+'<span id=tt style="float:right;color:#ff0;font-size:16px;font-weight:bold">--</span><button id=tx style=float:right>x</button><button id=tr style="float:right;font-size:14px;padding:2px 8px">রিসেট</button><button id=tmin style="float:right;font-size:16px;padding:2px 9px" title="মিনিমাইজ">—</button>'
+'<div id=tm1 style="font-size:15px;font-weight:bold;padding:2px 0;line-height:1.4"></div>'
+'<div id=tm2 style="font-size:15px;padding:1px 0;line-height:1.4;color:#cfe"></div>'
+'<div id=tverify style="font-size:14px;color:#ccc;padding:1px 0"></div>'
+'<div id=tcnt style="font-size:15px;color:#ff0;font-weight:bold;padding:2px 0;white-space:pre-line;line-height:1.4"></div>'
+'<div style="font-size:13px;padding:1px 0"><span id=tpair style="color:#8ef"></span><button id=trep style="float:right;font-size:13px;padding:2px 8px">রিপোর্ট কপি</button></div><canvas id=tc width='+W+' height='+H+' style=display:block>';
D.body.append(d);
let q=id=>d.querySelector('#'+id),I=q('ti'),BA=q('tauto'),B1=q('t1'),B5=q('t5'),T=q('tt'),BX=q('tx'),BR=q('tr'),BM=q('tmin'),DR=q('tdrag'),M1=q('tm1'),M2=q('tm2'),VF=q('tverify'),CNT=q('tcnt'),PR8=q('tpair'),RP=q('trep'),x=q('tc').getContext('2d'),
S,Y,PF,j,K='',L=[],n=0,R,CM=0,NOW=0,PR='',TF=60,MAN=0,REP='qtm রিপোর্ট · এখনো ডাটা আসেনি',
SESS={},E=s=>I.textContent=s,V=setInterval(U,500);
BX.onclick=()=>{clearInterval(V);d.remove();MB.remove()};
BR.onclick=()=>{if(PR&&confirm(PR+' '+(TF==300?'5m':'1m')+
 ' টিক মেট্রিকস লাইভ হিসাব মুছে এখন থেকে ফ্রেশ শুরু করবে?')){
 localStorage.setItem(key(PR,TF),JSON.stringify(newLog(NOW,CM,TF)));U()}};
let QS=D.createElement('style');QS.id='qtmstyle';
QS.textContent='@keyframes qtPulse{0%{box-shadow:0 0 0 0 currentColor;transform:scale(1)}'+
 '50%{box-shadow:0 0 18px 4px currentColor;transform:scale(1.07)}'+
 '100%{box-shadow:0 0 0 0 currentColor;transform:scale(1)}}'+
 '@keyframes qtPop{0%{transform:scale(.4);opacity:0}100%{transform:scale(1);opacity:1}}'+
 '@keyframes qtIn{0%{opacity:0;transform:scale(.96)}100%{opacity:1;transform:scale(1)}}';
D.body.append(QS);
let MB=D.createElement('div');MB.id='qtmmin';MB.textContent='টিক';
MB.style.cssText='position:fixed;right:14px;bottom:90px;width:56px;height:56px;border-radius:50%;'+
 'background:#000;color:#9fd8a8;border:2px solid #9fd8a8;font:bold 15px Arial;display:none;'+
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
loadPos('qtm-pos',d);clampPanel();loadPos('qtm-minpos',MB);clampMB();
// যেকোনো দিকে টানা: ড্র্যাগ বার ও বৃত্ত দুটোতেই, ট্যাপ আর টানা আলাদা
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
 d.style.animation='none';void d.offsetWidth;d.style.animation='qtIn .25s ease'};
makeDrag(DR,d,clampPanel,'qtm-pos',null);
makeDrag(MB,MB,clampMB,'qtm-minpos',reopen);
addEventListener('resize',()=>{clampPanel();clampMB()});
BM.onclick=()=>{d.style.display='none';MB.style.display='flex';
 if(!MB.style.left){let r=MB.getBoundingClientRect();
  MB.style.left=r.left+'px';MB.style.top=r.top+'px'}
 clampMB();savePos('qtm-minpos',MB);
 MB.style.animation='none';void MB.offsetWidth;
 MB.style.animation='qtPop .3s ease,qtPulse 1.6s ease-in-out .3s infinite'};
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
function key(m,tf){return tf==300?'qtm1-5m:'+m:'qtm1:'+m}
function newLog(s,cm,tf){return{s:s,last:cm-tf,firstFull:cm+tf,
 cnt:{ratio:[0,0],absorb:[0,0],first15:[0,0],diverg:[0,0]},
 pend:[],prevNs:[],labels:{},cancelled:0}}
let median=a=>{if(!a.length)return 0;let b=[...a].sort((p,q)=>p-q);
 return b.length%2?b[b.length>>1]:(b[b.length/2-1]+b[b.length/2])/2};
// একটা ক্যান্ডেলের মেট্রিক ও অনুপাত। c={time,o,h,l,c,col,g,r,p:[[t,v]..]}
// prevNs = আগের শেষ-হওয়া লাইভ ক্যান্ডেলগুলোর মোট টিক (শেষ ১০টা)
function metrics(c,prevNs,tf){
 let tot=c.g+c.r,ratio=tot?c.g/tot:0,range=c.h-c.l,body=B(c.c-c.o),
  win=tf/4,fg=0,fr=0,prev=null,z=1,sum=0,mode={},modeP=null,modeN=0;
 c.p.forEach(q=>{let v=q[1];sum+=v;
  if(prev!=null)v>prev?z=1:v<prev&&(z=0);
  if(q[0]<c.time+win)z?fg++:fr++;
  prev=v;let kk=v.toFixed(8);mode[kk]=(mode[kk]||0)+1;
  if(mode[kk]>modeN){modeN=mode[kk];modeP=v}});
 let ftot=fg+fr,med=median(prevNs),twap=c.p.length?sum/c.p.length:c.c;
 return{tot:tot,ratio:ratio,delta:tot?(c.g-c.r)/tot:0,
  speed:tot/tf,medN:med,absorbRatio:med?tot/med:0,
  bodyRatio:range?body/range:0,
  firstRatio:ftot?fg/ftot:null,firstN:ftot,
  twap:twap,twapDev:range?(twap-c.o)/range:0,
  modeP:modeP,modeShare:c.p.length?modeN/c.p.length:0,
  absorb:prevNs.length>=5&&med>0&&tot>=1.5*med&&range>0&&body/range<=0.3&&(ratio>=0.55||ratio<=0.45),
  diverg:(c.col>0&&tot&&ratio<0.45)||(c.col<0&&tot&&ratio>0.55)}}
// ঘোষিত নিয়ম: মেট্রিক থেকে পরের ক্যান্ডেলের দিকের সিগনাল তালিকা
function signals(m,col){
 let out=[];
 if(m.tot&&m.ratio>=0.60)out.push({rule:'ratio',dir:1});
 else if(m.tot&&m.ratio<=0.40)out.push({rule:'ratio',dir:-1});
 if(m.absorb)out.push({rule:'absorb',dir:m.ratio>=0.55?-1:1});
 if(m.firstRatio!=null&&m.firstN>=5&&m.firstRatio>=0.60)out.push({rule:'first15',dir:1});
 else if(m.firstRatio!=null&&m.firstN>=5&&m.firstRatio<=0.40)out.push({rule:'first15',dir:-1});
 if(m.diverg)out.push({rule:'diverg',dir:col>0?-1:1});
 return out}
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
let p1=v=>Math.round(v*100)+'%';
let colName=c=>c>0?'সবুজ':c<0?'লাল':'doji';
let RULES=[['ratio','অনুপাত৬০'],['absorb','শোষণ'],['first15','প্রথম১৫'],['diverg','ডাইভারজেন্স']];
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
 if(prev&&prev.time>db.last){
  let gap=prev.time-db.last>tf;
  if(gap){db.cancelled+=db.pend.length;db.pend=[]}
  else{
   db.pend=db.pend.filter(pd=>{
    if(pd.forTime!=prev.time)return true;
    if(prev.col){db.cnt[pd.rule][1]++;
     if(prev.col==pd.dir)db.cnt[pd.rule][0]++}
    return false});
   let pm=metrics(prev,db.prevNs,tf),full=prev.time>=A(db.firstFull,SESS[tf]);
   if(full&&pm.tot>=minN){
    db.labels[prev.time]=[prev.g,prev.r];
    signals(pm,prev.col).forEach(sg=>
     db.pend.push({rule:sg.rule,dir:sg.dir,forTime:prev.time+tf}));
    db.prevNs.push(pm.tot);if(db.prevNs.length>10)db.prevNs.shift()}
  }
  db.last=prev.time;
  let lk=Object.keys(db.labels).sort();
  while(lk.length>60)delete db.labels[lk.shift()];
  localStorage.setItem(key(m,tf),JSON.stringify(db))}
 let cm=cur?metrics(cur,db.prevNs,tf):null;
 let avgSpeed=db.prevNs.length?median(db.prevNs)/tf:0;
 let last10=L.filter(p=>p.time>a-10).length,curSpeed=last10/10;
 E('টিক মেট্রিকস  '+tfName);
 if(cm){
  M1.textContent='চলতি ক্যান্ডেল · বায়ার '+cur.g+' · সেলার '+cur.r+
   ' · বায়ার অনুপাত '+p1(cm.ratio)+
   '\nগতি '+curSpeed.toFixed(1)+'/সে · গড়ের অনুপাত '+
   (avgSpeed?(curSpeed/avgSpeed).toFixed(2)+'x':'-')+
   ' · ডেল্টা অনুপাত '+(cm.delta>=0?'+':'')+p1(cm.delta);
  M2.textContent='শোষণ অনুপাত '+(cm.medN?cm.absorbRatio.toFixed(2)+'x':'-')+
   ' · বডি/রেঞ্জ '+p1(cm.bodyRatio)+(cm.absorb?' · শোষণ হ্যাঁ':'')+
   (cm.diverg?' · ডাইভারজেন্স হ্যাঁ':'')+
   '\nপ্রথম '+(tf==300?'৭৫':'১৫')+'সে চাপ অনুপাত '+
   (cm.firstRatio==null?'-':p1(cm.firstRatio))+
   ' · টিক-গড় বিচ্যুতি '+(cm.twapDev>=0?'+':'')+p1(cm.twapDev)+
   ' · বেশি টিকের দাম '+(cm.modeP==null?'-':cm.modeP)+
   ' ('+p1(cm.modeShare)+')'}
 VF.textContent=prev?'আগের ক্যান্ডেল · বায়ার '+prev.g+' · সেলার '+prev.r+
  ' · পার্থক্য '+B(prev.g-prev.r)+' · বায়ার অনুপাত '+
  p1(prev.g+prev.r?prev.g/(prev.g+prev.r):0):'আগের ক্যান্ডেল -';
 CNT.textContent=RULES.map(r=>r[1]+' '+db.cnt[r[0]][0]+'/'+db.cnt[r[0]][1]+
  ' '+pc(db.cnt[r[0]][0],db.cnt[r[0]][1])).join(' · ')+
  '\nলক্ষ্য প্রতিটা ২০০ সিগনাল · ব্রেক-ইভেন 90% পেআউটে 52.6%'+
  (db.cancelled?' · বাতিল '+db.cancelled:'');
 PR8.textContent=PR+' · টিক মেট্রিকস (টিক, লট নয় · ডেমো টেস্ট)';
 REP='qtm রিপোর্ট · '+new Date().toLocaleString()+
  '\nপেয়ার: '+PR+' · timeframe: '+tfName+
  '\nনোট: সংখ্যাগুলো টিকের, আসল লট/ভলিউম Quotex ডেটায় নেই।'+
  '\n'+M1.textContent+'\n'+M2.textContent+'\n'+VF.textContent+
  '\nশেষ ক্যান্ডেলের রঙ: '+done.slice(-4).map(c=>colName(c.col)).join(' · ')+
  '\nকাউন্টার (পরের ক্যান্ডেলের রঙে, doji বাদ): '+
  RULES.map(r=>r[1]+' '+db.cnt[r[0]][0]+'/'+db.cnt[r[0]][1]+' '+
   pc(db.cnt[r[0]][0],db.cnt[r[0]][1])).join(' · ')+
  '\nনিয়ম: অনুপাত৬০ বায়ার>=60% UP / <=40% DOWN; শোষণ টিক>=1.5x মাঝারি ও বডি/রেঞ্জ<=30% হলে বেশি পক্ষের উল্টো; প্রথম১৫ চাপ>=60% UP / <=40% DOWN; ডাইভারজেন্স সবুজে বায়ার<45% DOWN / লালে >55% UP।'+
  '\nলক্ষ্য প্রতিটা ২০০ সিগনাল, তার আগে প্রমাণ নয়। ব্রেক-ইভেন 90% পেআউটে 52.6%, 93%-এ 51.8%।';
 let Q=b.slice(-20);if(!Q.length)return;
 x.clearRect(0,0,W,H);
 let u=A(...Q.map(c=>c.h)),v=Z(...Q.map(c=>c.l));if(u==v){u+=.0001;v-=.0001}
 let w=W-30,top=34,bot=H-34,y=s=>top+(u-s)/(u-v)*(bot-top),s=w/Q.length,
 J=(a,b,c,e)=>{x.beginPath();x.moveTo(a,b);x.lineTo(c,e);x.stroke()};
 x.strokeStyle='#555';x.setLineDash([4,4]);J(w-s/2,0,w-s/2,H);x.setLineDash([]);
 x.textAlign='center';
 Q.forEach((c,i)=>{let a=s*i+s/2,bw=A(5,Z(9,s*.42)),isCur=c.time==CM,
  lab=db.labels[c.time],g=lab?lab[0]:c.g,r=lab?lab[1]:c.r,sampled=!lab&&!isCur;
  x.lineWidth=1.5;x.strokeStyle=x.fillStyle=c.col>=0?'lime':'red';J(a,y(c.h),a,y(c.l));
  let t=y(A(c.o,c.c));x.fillRect(a-bw/2,t,bw,A(2,y(Z(c.o,c.c))-t));
  // বায়ার উপরে, সেলার নিচে — শেষ হওয়া ক্যান্ডেলের সংখ্যা থেকে যায়
  x.font='bold '+(sampled?10:13)+'px Arial';
  x.fillStyle=sampled?'#7a9a7a':'#7CFC00';
  x.fillText(g,a,A(13,y(c.h)-5));
  x.fillStyle=sampled?'#a07a7a':'#ff9a9a';
  x.fillText(r,a,Z(H-4,y(c.l)+16))});
}catch(e){E(e.message)}}
window.__qtm={metrics,signals,median,newLog,clamp,clampPanel,clampMB};
U()}catch(e){alert('qtm: '+e.message)}})();
