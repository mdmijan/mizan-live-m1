// qgrid — গ্রিড প্যাটার্ন লাইভ টেস্ট প্যানেল (2026-12-25)
// নিয়ম (ব্যবহারকারীর সংশোধিত নিয়ম):
//  সিঙ্গেল ক্যান্ডেল থেকে শুরু: রেড-গ্রিন-রেড ধরতে হলে প্রথম রেডের
//  আগের ক্যান্ডেল গ্রিন হতে হবে (গ্রিন-রেড-গ্রিন-রেড); আগে রেড থাকলে
//  প্যাটার্ন নয়। প্যাটার্ন হলে পরের ক্যান্ডেলেই ১ম ধাপ UP ট্রেড।
//  হারলে এরপর প্রথম গ্রিন ক্যান্ডেল খোঁজা হয়; সেই গ্রিনের ৩ ক্যান্ডেল পরে
//  ২য় ধাপ UP ট্রেড। আবার হারলে একইভাবে, সর্বোচ্চ ৫ ধাপ।
//  উল্টো: গ্রিন-রেড-গ্রিন ধরতে হলে প্রথম গ্রিনের আগের ক্যান্ডেল রেড হতে
//  হবে (রেড-গ্রিন-রেড-গ্রিন); আগে গ্রিন থাকলে প্যাটার্ন নয়। প্যাটার্ন হলে
//  পরের ক্যান্ডেলে ১ম ধাপ DOWN, হারলে পরের
//  প্রথম রেডের ৩ ক্যান্ডেল পরে আবার DOWN, সর্বোচ্চ ৫ ধাপ।
//  জয়/হার ট্রেড ক্যান্ডেলের রঙে (সবুজ=UP জয়, লাল=DOWN জয়); doji জয় নয়,
// ধাপ খরচ হয়। ৫ম ধাপও হারলে চক্র ১টা হার।
// Overlapping: আগের চক্র চলার সময় নতুন প্যাটার্ন তৈরি হলেও সেটা আলাদা
// স্বতন্ত্র চক্র হিসেবে গোনা হয়; একসাথে একাধিক চক্র চলতে পারে, একই
// ক্যান্ডেলে একাধিক ট্রেডও হতে পারে (দুই দিকেই)।
// Overlapping ব্যাকটেস্টে (OTC, 94% payout) চক্র জয় 97.0% হলেও টাকায় লস
// (flat -159, doubling -289 একক) — edge পাওয়া যায়নি।
// এই প্যানেল শুধু ডেমো লাইভ টেস্ট/গোনার জন্য, আসল টাকার সিগনাল নয়।
// লাইভ লগ qgrid3 (overlapping নিয়মে ফ্রেশ, পুরনো লগ মেশে না)।
// লাইভ হিসাব স্ক্রিপ্ট চালু/রিসেটের পরে শেষ-হওয়া ক্যান্ডেল থেকে; অতীত
// লোড হওয়া ক্যান্ডেলে একই নিয়ম চালিয়ে। রিসেটে অতীত মোছে না।
// আলাদা ফাইল/বুকমার্কে রাখলে qtick চেইন প্যানেল অক্ষত থাকে।
(()=>{try{
let{max:A,min:Z,abs:B,floor:F}=Math,D=document,W=innerWidth*.96-10|0,H=innerHeight*.42-20|0,d=D.createElement('div');
D.getElementById('qgrid')?.remove();D.getElementById('qgridmin')?.remove();D.getElementById('qgridstyle')?.remove();d.id='qgrid';
d.style.cssText='position:fixed;top:8px;left:4px;z-index:99999;background:#000;color:#fff;border:1px solid #fc8;font:13px Arial;touch-action:none;width:'+(W+2)+'px';
d.innerHTML='<b id=gi style="font-size:19px">WAIT</b> <button id=gauto style="font-size:14px;padding:2px 8px">অটো</button> <button id=g1 style="font-size:14px;padding:2px 8px">1m</button> <button id=g5 style="font-size:14px;padding:2px 8px">5m</button>'
+'<span id=gt style="float:right;color:#ff0;font-size:16px;font-weight:bold">--</span><button id=gx style=float:right>x</button><button id=gr style="float:right;font-size:14px;padding:2px 8px">রিসেট</button><button id=gmin style="float:right;font-size:16px;padding:2px 9px" title="মিনিমাইজ">—</button>'
+'<div id=gstate style="font-size:16px;font-weight:bold;padding:2px 0"></div>'
+'<div id=gverify style="font-size:14px;color:#ccc;padding:1px 0"></div>'
+'<div id=gs style="font-size:14px;color:#ff0;font-weight:bold;padding:2px 0;white-space:pre-line;line-height:1.35"></div>'
+'<div style="font-size:13px;padding:1px 0"><span id=gpair style="color:#8ef"></span><button id=grep style="float:right;font-size:13px;padding:2px 8px">রিপোর্ট কপি</button></div><canvas id=gc width='+W+' height='+H+' style=display:block>';
D.body.append(d);
let c=d.children,I=c[0],BA=c[1],B1=c[2],B5=c[3],T=c[4],ST8=c[8],VF=c[9],ST=c[10],PR8=c[11].children[0],RP=c[11].children[1],x=c[12].getContext('2d'),
S,Y,PF,j,K='',L=[],n=0,R,CM=0,NOW=0,PR='',TF=60,MAN=0,REP='qgrid রিপোর্ট · এখনো ডাটা আসেনি',
E=s=>I.textContent=s,V=setInterval(U,500);
c[5].onclick=()=>{clearInterval(V);d.remove();MB.remove()};
c[6].onclick=()=>{if(PR&&confirm(PR+' '+(TF==300?'5m':'1m')+
 ' গ্রিড লাইভ হিসাব মুছে এখন থেকে ফ্রেশ শুরু করবে?')){
 localStorage.setItem(key(PR,TF),JSON.stringify(newLog(NOW,CM-TF)));U()}};
let QS=D.createElement('style');QS.id='qgridstyle';
QS.textContent='@keyframes qgPulse{0%{box-shadow:0 0 0 0 currentColor;transform:scale(1)}'+
 '50%{box-shadow:0 0 18px 4px currentColor;transform:scale(1.07)}'+
 '100%{box-shadow:0 0 0 0 currentColor;transform:scale(1)}}'+
 '@keyframes qgPop{0%{transform:scale(.4);opacity:0}100%{transform:scale(1);opacity:1}}'+
 '@keyframes qgIn{0%{opacity:0;transform:scale(.96)}100%{opacity:1;transform:scale(1)}}';
D.body.append(QS);
let MB=D.createElement('div');MB.id='qgridmin';MB.textContent='গ্রিড';
MB.style.cssText='position:fixed;right:14px;bottom:90px;width:56px;height:56px;border-radius:50%;'+
 'background:#000;color:#fc8;border:2px solid #fc8;font:bold 15px Arial;display:none;'+
 'align-items:center;justify-content:center;z-index:100000;touch-action:none;text-align:center;line-height:56px;transition:color .3s,border-color .3s';
D.body.append(MB);
let mDrag=null,mMoved=0;
MB.ontouchstart=e=>{let t=e.touches[0],r=MB.getBoundingClientRect();
 mDrag=[t.clientX-r.left,t.clientY-r.top,t.clientX,t.clientY];mMoved=0};
MB.ontouchmove=e=>{if(mDrag){let t=e.touches[0];
 MB.style.left=(t.clientX-mDrag[0])+'px';MB.style.top=(t.clientY-mDrag[1])+'px';
 MB.style.right='auto';MB.style.bottom='auto';
 mMoved=Math.max(mMoved,Math.abs(t.clientX-mDrag[2])+Math.abs(t.clientY-mDrag[3]));e.preventDefault()}};
let reopen=()=>{MB.style.display='none';d.style.display='block';
 d.style.animation='none';void d.offsetWidth;d.style.animation='qgIn .25s ease'};
MB.ontouchend=()=>{if(mDrag&&mMoved<10)reopen();mDrag=null};
MB.onclick=()=>{if(mMoved<10)reopen()};
c[7].onclick=()=>{d.style.display='none';MB.style.display='flex';
 MB.style.animation='none';void MB.offsetWidth;
 MB.style.animation='qgPop .3s ease,qgPulse 1.6s ease-in-out .3s infinite'};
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
d.ontouchstart=e=>{let t=e.touches[0],r=d.getBoundingClientRect();
 if(e.target.tagName!='BUTTON')R=[t.clientX-r.left,t.clientY-r.top]};
d.ontouchmove=e=>{if(R){let t=e.touches[0];d.style.left=t.clientX-R[0]+'px';
 d.style.top=t.clientY-R[1]+'px';e.preventDefault()}};
d.ontouchend=()=>R=0;
function key(m,tf){return tf==300?'qgrid3-5m:'+m:'qgrid3:'+m}
function newState(){return{buf:[],active:[],lastT:0,maxEver:0}}
function newLog(s,last){return{s:s,last:last,cycles:[],state:newState(),cancelled:0,maxStep:0}}
// একটা শেষ-হওয়া ক্যান্ডেল {t,col} খাওয়াও; শেষ হওয়া চক্র out-এ {win,steps,dir}
// ফেরত: gap-এ বাতিল হওয়া চলতি চক্রের সংখ্যা। Overlapping: প্রতিটা
// সিঙ্গেল-শুরু প্যাটার্ন আলাদা চক্র, আগের চক্র চললেও নতুনটা শুরু হয়।
function feed(st,ci,tf,out){
 if(st.lastT&&ci.t-st.lastT!=tf){let n=st.active.length,me=st.maxEver;
  Object.assign(st,newState());st.lastT=ci.t;st.maxEver=me;
  if(ci.col)st.buf=[ci.col];return n}
 st.lastT=ci.t;
 let keep=[];
 for(let a of st.active){
  if(a.phase=='search'){
   if(ci.col==a.dir){a.phase='wait';a.tradeAt=ci.t+3*tf}
   keep.push(a)}
  else if(ci.t>=a.tradeAt){
   if(ci.col==a.dir)out.push({win:1,steps:a.step,dir:a.dir});
   else if(a.step>=5)out.push({win:0,steps:5,dir:a.dir});
   else{a.step++;if(a.step>st.maxEver)st.maxEver=a.step;
    a.phase='search';a.tradeAt=0;keep.push(a)}}
  else keep.push(a)}
 st.active=keep;
 if(!ci.col){st.buf=[];return 0}
 st.buf.push(ci.col);if(st.buf.length>4)st.buf.shift();
 let b=st.buf;
 // সিঙ্গেল শুরু: আগের ক্যান্ডেলসহ ৪টা একটানা উল্টোপাল্টা হতে হবে
 // গ্রিন-রেড-গ্রিন-রেড -> UP; রেড-গ্রিন-রেড-গ্রিন -> DOWN
 if(b.length==4&&b[0]==-b[1]&&b[1]==-b[2]&&b[2]==-b[3]&&st.active.length<100){
  st.active.push({dir:b[2],step:1,phase:'wait',tradeAt:ci.t+tf});
  if(st.maxEver<1)st.maxEver=1}
 return 0}
function stats(cycles){let s={w:0,l:0,dist:[0,0,0,0,0,0],loss5:0,maxStep:0};
 cycles.forEach(cy=>{if(cy.win){s.w++;s.dist[cy.steps]++}else{s.l++;s.loss5++}
  if(cy.steps>s.maxStep)s.maxStep=cy.steps});s.t=s.w+s.l;return s}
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
 let tf=TF,tfName=tf==300?'5m':'1m';
 [BA,B1,B5].forEach((b,i)=>{let on=(i==0&&!MAN)||(i==1&&MAN==60)||(i==2&&MAN==300);
  b.style.background=on?'lime':'#222';b.style.color=on?'#000':'#fff'});
 let a=q.time>1e11?q.time/1000:+q.time,rem=tf-(F(a)%tf),k=a+'_'+q.price,O={},e={};NOW=a;
 CM=F(a/tf)*tf;
 T.textContent=F(rem/60)+':'+((rem%60)<10?'0':'')+(rem%60);
 if(k!=K){K=k;L.push({time:a,value:+q.price})}
 h.concat(L).forEach(p=>{let t=p.time>1e11?p.time/1000:+p.time,v=+p.value;
  if(!isFinite(t+v)||v<=0||e[t+'_'+v])return;e[t+'_'+v]=1;
  let kk=F(t/tf)*tf,c=O[kk]||(O[kk]={time:kk,o:v,h:v,l:v,c:v,p:[]});
  c.h=A(c.h,v);c.l=Z(c.l,v);c.p.push([t,v])});
 let b=Object.values(O).sort((a,c)=>a.time-c.time);
 b.forEach((c,i)=>{c.p.sort((a,b)=>a[0]-b[0]);c.c=c.p[c.p.length-1][1];
  c.o=i?b[i-1].c:c.p[0][1];c.h=A(c.h,c.o,c.c);c.l=Z(c.l,c.o,c.c);
  c.col=c.c>c.o?1:c.c<c.o?-1:0});
 let done=b.filter(c=>c.time<CM),prev=done[done.length-1];
 // অতীত: লোড হওয়া ক্যান্ডেলে একই নিয়ম
 let pastState=newState(),pastCycles=[],pastCancel=0;
 done.forEach(c=>{pastCancel+=feed(pastState,{t:c.time,col:c.col},tf,pastCycles)});
 let bt=stats(pastCycles);
 // লাইভ: আলাদা লগ, চালু/রিসেটের পরের ক্যান্ডেল থেকে
 let db;try{db=JSON.parse(localStorage.getItem(key(m,tf)))}catch(_){}
 if(!db||!db.cycles||!db.state||!Array.isArray(db.state.active)){db=newLog(a,CM-tf);
  localStorage.setItem(key(m,tf),JSON.stringify(db))}
 if(prev&&prev.time>db.last){
  if(prev.time-db.last>tf){
   db.cancelled+=db.state.active.length;
   let me=db.state.maxEver;db.state=newState();db.state.maxEver=me;db.state.lastT=prev.time;
   if(prev.col)db.state.buf=[prev.col];
  }else db.cancelled+=feed(db.state,{t:prev.time,col:prev.col},tf,db.cycles);
  db.last=prev.time;
  if(db.state.maxEver>db.maxStep)db.maxStep=db.state.maxEver;
  localStorage.setItem(key(m,tf),JSON.stringify(db))}
 let lv=stats(db.cycles),st=db.state,act=st.active||[];
 let liveMax=A(db.maxStep||0,lv.maxStep,st.maxEver||0,...act.map(a=>a.step));
 let waits=act.filter(a=>a.phase=='wait')
  .map(a=>({dir:a.dir,step:a.step,in:A(0,Math.round((a.tradeAt-CM)/tf))}))
  .sort((p,q)=>p.in-q.in||q.dir-p.dir);
 let nowTrades=waits.filter(a=>a.in==0),searching=act.filter(a=>a.phase=='search');
 let hasUp=nowTrades.some(a=>a.dir>0),hasDown=nowTrades.some(a=>a.dir<0);
 let tradeList=list=>list.map(a=>(a.dir>0?'UP ↑':'DOWN ↓')+' ধাপ'+a.step).join(', ');
 E((nowTrades.length?(hasUp&&hasDown?'UP↑ DOWN↓':hasUp?'UP ↑':'DOWN ↓'):'WAIT')+'  '+tfName);
 I.style.color=hasUp&&hasDown?'#ff0':hasUp?'lime':hasDown?'#f88':'#fff';
 let mbState=nowTrades.length?(hasUp&&hasDown?'UP+DOWN':hasUp?'UP ↑':'DOWN ↓'):'গ্রিড';
 if(MB.textContent!=mbState){MB.textContent=mbState;
  MB.style.color=hasUp&&hasDown?'#ff0':hasUp?'lime':hasDown?'#f66':'#fc8';
  MB.style.borderColor=MB.style.color}
 ST8.textContent=!act.length?'প্যাটার্ন খুঁজছে (রেড-গ্রিন-রেড / গ্রিন-রেড-গ্রিন)':
  'চলতি চক্র '+act.length+'টা · '+(nowTrades.length?
   'এই ক্যান্ডেলে ট্রেড: '+tradeList(nowTrades):
   waits.length?'পরের ট্রেড '+waits[0].in+' ক্যান্ডেল পরে: '+
    tradeList(waits.filter(a=>a.in==waits[0].in)):
   'রঙ খুঁজছে '+searching.length+'টা')+
  (searching.length&&(nowTrades.length||waits.length)?
   ' · রঙ খুঁজছে '+searching.length+'টা':'');
 ST8.style.color=hasUp&&hasDown?'#ff0':hasUp?'lime':hasDown?'#f88':'#fff';
 VF.textContent='শেষ ৪ ক্যান্ডেল: '+done.slice(-4).map(c=>colName(c.col)).join(' · ');
 let distLine=s=>'1:'+s.dist[1]+' 2:'+s.dist[2]+' 3:'+s.dist[3]+
  ' 4:'+s.dist[4]+' 5:'+s.dist[5]+' · হার5:'+s.loss5;
 ST.textContent='উইন রেট · অতীত '+bt.w+'/'+bt.t+' '+pc(bt.w,bt.t)+
  ' · লাইভ '+lv.w+'/'+lv.t+' '+pc(lv.w,lv.t)+
  '\nঅতীত ধাপ '+distLine(bt)+
  '\nলাইভ ধাপ '+distLine(lv)+' · সর্বোচ্চ ধাপ '+liveMax+
  (db.cancelled?' · বাতিল '+db.cancelled:'');
 PR8.textContent=PR+' · গ্রিড প্যাটার্ন (ডেমো টেস্ট)';
 REP='qgrid রিপোর্ট · '+new Date().toLocaleString()+
  '\nপেয়ার: '+PR+' · timeframe: '+tfName+
  '\nনিয়ম: সিঙ্গেল শুরু — গ্রিন-রেড-গ্রিন-রেড হলে পরের ক্যান্ডেলে UP, হারলে পরের গ্রিনের ৩ ক্যান্ডেল পরে আবার, ৫ ধাপ। উল্টো রেড-গ্রিন-রেড-গ্রিন হলে DOWN। প্যাটার্নের আগে একই রঙ থাকলে প্যাটার্ন নয়। আগের চক্র চললেও নতুন প্যাটার্ন আলাদা চক্রে গোনা হয় (overlapping)।'+
  '\nঅবস্থা: '+ST8.textContent+
  (act.length?'\nচলতি চক্র: '+act.map(a=>(a.dir>0?'UP':'DOWN')+' ধাপ'+a.step+' '+
   (a.phase=='search'?(a.dir>0?'গ্রিন':'রেড')+' খুঁজছে':
    Math.round((a.tradeAt-CM)/tf)<=0?'এই ক্যান্ডেলে ট্রেড':
    'ট্রেড আরো '+Math.round((a.tradeAt-CM)/tf)+' ক্যান্ডেল পরে')).join(' · '):'')+
  '\nলাইভ: '+lv.w+'/'+lv.t+' '+pc(lv.w,lv.t)+' · ধাপ '+distLine(lv)+
  ' · সর্বোচ্চ ধাপ '+liveMax+(db.cancelled?' · বাতিল '+db.cancelled:'')+
  '\nঅতীত: '+bt.w+'/'+bt.t+' '+pc(bt.w,bt.t)+' · ধাপ '+distLine(bt)+
  '\nনোট: ব্যাকটেস্টে edge পাওয়া যায়নি; ৫ ধাপে ভাগ্যেও চক্র জয় প্রায় 97% হয়, ধাপের বণ্টন আর টাকার হিসাবই আসল।';
 let Q=b.slice(-20);if(!Q.length)return;
 x.clearRect(0,0,W,H);
 let u=A(...Q.map(c=>c.h)),v=Z(...Q.map(c=>c.l));if(u==v){u+=.0001;v-=.0001}
 let w=W-44,y=s=>30+(u-s)/(u-v)*(H-50),s=w/Q.length,
 J=(a,b,c,e)=>{x.beginPath();x.moveTo(a,b);x.lineTo(c,e);x.stroke()};
 x.strokeStyle='#555';x.setLineDash([4,4]);J(w-s/2,0,w-s/2,H);x.setLineDash([]);
 if(nowTrades.length){x.font='bold 26px Arial';x.textAlign='center';
  if(hasUp){x.fillStyle='lime';x.fillText('↑',W-(hasDown?34:22),34)}
  if(hasDown){x.fillStyle='#f88';x.fillText('↓',W-(hasUp?12:22),34)}}
 Q.forEach((c,i)=>{let a=s*i+s/2,bw=A(5,Z(9,s*.42));
  x.lineWidth=1.5;x.strokeStyle=x.fillStyle=c.col>=0?'lime':'red';J(a,y(c.h),a,y(c.l));
  let t=y(A(c.o,c.c));x.fillRect(a-bw/2,t,bw,A(2,y(Z(c.o,c.c))-t))});
}catch(e){E(e.message)}}
window.__qgrid={feed,newState,stats};
U()}catch(e){alert('qgrid: '+e.message)}})();
