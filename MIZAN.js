// qtick — পরিষ্কার প্যানেল: টিকের পার্থক্য + রঙ-বদল চেইন (সর্বোচ্চ ৫ ধাপ) (2026-12-25)
// Timeframe: Quotex চার্টে 1m সিলেক্ট করলে ১ মিনিটের, 5m সিলেক্ট করলে ৫ মিনিটের ক্যান্ডেলের টিক।
// চার্টের timeframe অটো ধরার চেষ্টা হয়; না পারলে প্যানেলের [1m] [5m] বোতামে হাতে বদলানো যায়।
// বায়ার টিক = সবুজ টিক, সেলার টিক = লাল টিক (ভেতরে দুটোই গোনা হয়)।
// প্যানেলে প্রতি ক্যান্ডেলে শুধু একটা সংখ্যা: বড়টা থেকে ছোটটা বাদ = |সবুজ − লাল|।
// যেমন সবুজ 44, লাল 40 -> 4; সবুজ 30, লাল 52 -> 22।
// সবুজ ক্যান্ডেলে সংখ্যাটা নিচে (lime), লাল ক্যান্ডেলে উপরে (#f88)।
// Doji হলে বায়ার টিক বেশি/সমান হলে নিচে, সেলার টিক বেশি হলে উপরে।
// চেইন নিয়ম (ব্যবহারকারীর নিশ্চিত নিয়ম, রেস/MTG/৩০ সেকেন্ডের নিয়ম বাদ):
//  শুরু রঙ-বদল প্যাটার্ন থেকে: ক্যান্ডেল A-র পরের ক্যান্ডেল B উল্টো রঙের এবং
//  B-র পার্থক্য A-র পার্থক্যের চেয়ে বড় হলে পরের ক্যান্ডেলে ১ম ধাপের ট্রেড,
//  দিক B-র রঙের দিকে (সবুজ হলে UP, লাল হলে DOWN)।
//  যেমন সবুজ 5 -> লাল 15 (15>5) হলে ১ম ট্রেড DOWN; ওই ক্যান্ডেল সবুজ 16 হয়ে
//  হারলে 16>15 বলে ২য় ট্রেড UP; ওই ক্যান্ডেল লাল 27 হয়ে হারলে 27>16 বলে
//  ৩য় ট্রেড DOWN; ওই ক্যান্ডেল লাল হলে চক্রটা ১টা জয়, জয় এসেছে ৩ ধাপে।
//  ধাপ হারলে শেষ দুটো মান (আগের ক্যান্ডেল বনাম ট্রেডের ক্যান্ডেল) দেখে যার
//  মান বড়, পরের ধাপের ট্রেড সেই রঙের দিকে। সর্বোচ্চ ৫ ধাপ; ৫ম ধাপও হারলে
//  চক্রটা ১টা হার, শেষ। তারপর নতুন প্যাটার্ন খোঁজা শুরু।
//  জয়/হার ট্রেডের ক্যান্ডেলের রঙে: সবুজ হলে UP জয়, লাল হলে DOWN জয়
//  (ওপেন থেকে ক্লোজ)। Doji হলে জয়ও নয় হারও নয় — একই ধাপ একই দিকে
//  পরের ক্যান্ডেলে আবার, doji-র মান তুলনায় ধরা হয় না।
//  হারার পর দুটো মান সমান হলে কোনো পরিষ্কার দিক নেই — চক্র বাতিল,
//  উইন রেটে গোনা হয় না (প্যানেলে বাতিলের সংখ্যা থাকলে দেখায়)।
//  চক্র চলার সময় নতুন প্যাটার্ন ধরা হয় না (non-overlapping)।
// ন্যূনতম টিক: 1m ক্যান্ডেলে >=30, 5m ক্যান্ডেলে >=50 (পুরনো sampled ডাটা বাদ দিতে)।
// অতীত = লোড হওয়া ক্যান্ডেলে একই চেইন চালিয়ে হিসাব (প্রমাণ নয়; পুরনো
//  ক্যান্ডেলের টিক sampled হতে পারে)।
// লাইভ = স্ক্রিপ্ট চালু/রিসেটের পরে শেষ-হওয়া ক্যান্ডেল থেকে নতুন চক্রের হিসাব
//  (নতুন লগ, রেসের পুরনো হিসাব মেশে না; আগের প্যাটার্ন ধরে সিগনাল আসে না)।
// প্যানেলে অতীত ও লাইভ উইন রেট, কোন ধাপে কত জয় (1-5), ৫ ধাপে হার কত,
// আর সর্বোচ্চ কত ধাপ পর্যন্ত গেছে।
// যাচাই লাইন: আগের ক্যান্ডেলের বায়ার, সেলার ও পার্থক্য আলাদা করে দেখায়।
// ছায়া-পরীক্ষা (শুধু গোনা, আসল ট্রেড নয়; মূল লাইভ লগ একদম অক্ষত):
//  শুধু ধাপ১ জয়/মোট; মান৫+ (শুরুর B মান >=5) ধাপ১ জয়/মোট;
//  ১.৫গুণ (B মান >= A মানের ১.৫ গুণ, A>0) ধাপ১ জয়/মোট;
//  ৩ ধাপে থামা: ৩ ধাপের মধ্যে জয়/মোট ও ৩ ধাপে হার।
//  ছায়া হিসাব আলাদা লগে, এই আপডেট চালুর পর শুরু হওয়া চক্র থেকেই গোনা —
//  তাই সংখ্যা মূল লাইভের চেয়ে পিছিয়ে থাকবে, সেটাই স্বাভাবিক।
// লাইভ পরীক্ষা১/২ (বডি-রেশিও ব্যাকটেস্টের প্রার্থী, শুধু গোনা, আসল ট্রেড নয়;
//  মূল লাইভ ও ছায়া লগ একদম অক্ষত, আলাদা নতুন লগ):
//  পরীক্ষা১: লাল A -> সবুজ B, বডি রেশিও B/A 1.25 থেকে 2.0-এর মধ্যে
//   (দুই প্রান্তই ধরা হয়: 1.25<=রেশিও<=2.0) হলে পরের ক্যান্ডেলে UP,
//   পরের ক্যান্ডেল সবুজ হলে জয়, লাল হলে হার, doji হলে হিসাবে নয়।
//  পরীক্ষা২: ক্যান্ডেলের বডি আগের ১৪টা শেষ-হওয়া ক্যান্ডেলের গড় বডির
//   1.5 থেকে 2.5 গুণের মধ্যে (দুই প্রান্তই ধরা হয়) হলে পরের ক্যান্ডেলে
//   একই দিক, পরের ক্যান্ডেল একই রঙ হলে জয়, উল্টো হলে হার, doji হিসাবে নয়।
//  ট্রিগার ক্যান্ডেলটা স্ক্রিপ্ট চালু/রিসেটের পরে শেষ হলেই কেবল গোনা হয়;
//  A ও আগের ১৪ ক্যান্ডেল শুধু তুলনার প্রসঙ্গ। প্রতিটার লক্ষ্য ২০০ সিগনাল।
// রিপোর্ট কপি বোতাম: তারিখ, পেয়ার, timeframe, মূল লাইভ, ধাপের হিসাব,
//  ছায়া ও পরীক্ষা১/২-এর সংখ্যা কপি করে (clipboard না হলে textarea fallback)।
// রিসেট বোতাম: ওই পেয়ার + timeframe-এর লাইভ, ছায়া ও পরীক্ষা১/২ হিসাব
//  মুছে এখন থেকে ফ্রেশ।
// মিনিমাইজ (—) বোতাম: প্যানেল অ্যানিমেশনসহ গোল বৃত্ত হয়ে থাকে (পালস রিং,
// UP সবুজ/DOWN লাল/WAIT শান্ত রঙ), টাচে আবার খোলে, হিসাব চলতেই থাকে।
// অতীত Quotex-এর লোড হওয়া ক্যান্ডেল থেকে আবার গোনা হয়, রিসেটে মোছে না।
// ডেমো টেস্টের জন্য। ধাপ বাড়লে বাজিও বাড়ে — সর্বোচ্চ ধাপের সংখ্যাটাই আসল পরীক্ষা।
(()=>{try{
let{max:A,min:Z,abs:B,floor:F}=Math,D=document,W=innerWidth*.96-10|0,H=innerHeight*.58-30|0,d=D.createElement('div');
D.getElementById('qcp')?.remove();D.getElementById('qcpmin')?.remove();D.getElementById('qcpstyle')?.remove();d.id='qcp';
d.style.cssText='position:fixed;top:8px;left:4px;z-index:99999;background:#000;color:#fff;border:1px solid lime;font:13px Arial;touch-action:none;width:'+(W+2)+'px';
d.innerHTML='<b id=qi style="font-size:19px">WAIT</b> <button id=qauto style="font-size:14px;padding:2px 8px">অটো</button> <button id=q1 style="font-size:14px;padding:2px 8px">1m</button> <button id=q5 style="font-size:14px;padding:2px 8px">5m</button>'
+'<span id=qt style="float:right;color:#ff0;font-size:16px;font-weight:bold">--</span><button id=qx style=float:right>x</button><button id=qr style="float:right;font-size:14px;padding:2px 8px">রিসেট</button><button id=qmin style="float:right;font-size:16px;padding:2px 9px" title="মিনিমাইজ">—</button>'
+'<div id=qchain style="font-size:16px;color:#fff;font-weight:bold;padding:2px 0"></div>'
+'<div id=qverify style="font-size:14px;color:#ccc;padding:1px 0"></div>'
+'<div id=qs style="font-size:14px;color:#ff0;font-weight:bold;padding:2px 0;white-space:pre-line;line-height:1.35"></div>'
+'<div id=qshadow style="font-size:13px;color:#8ef;font-weight:bold;padding:1px 0;white-space:pre-line;line-height:1.35"></div>'
+'<div style="font-size:13px;color:#fc8;font-weight:bold;padding:1px 0;line-height:1.35"><span id=qtest></span><button id=qrep style="float:right;font-size:13px;padding:2px 8px">রিপোর্ট কপি</button></div><canvas id=qc width='+W+' height='+H+' style=display:block>';
D.body.append(d);
let c=d.children,I=c[0],BA=c[1],B1=c[2],B5=c[3],T=c[4],RC=c[8],VF=c[9],ST=c[10],SH=c[11],TS=c[12].children[0],RP=c[12].children[1],x=c[13].getContext('2d'),
S,Y,PF,L=[],j,K='',n=0,R,CM=0,NOW=0,PR='',TF=60,MAN=0,DET=0,REP='qtick রিপোর্ট · এখনো ডাটা আসেনি',
E=s=>I.textContent=s,V=setInterval(U,500);
c[5].onclick=()=>{clearInterval(V);d.remove();MB.remove()};
c[6].onclick=()=>{if(PR&&confirm(PR+' '+(TF==300?'5m':'1m')+
 ' লাইভ চেইন, ছায়া আর পরীক্ষা১/২-এর হিসাব মুছে এখন থেকে ফ্রেশ শুরু করবে?')){
 localStorage.setItem(logKey(PR,TF),JSON.stringify(
  {s:NOW,last:CM-TF,cycles:[],state:newState(),cancelled:0,maxStep:0}));
 localStorage.setItem(shadowKey(PR,TF),JSON.stringify(newShadow(NOW,CM-TF)));
 localStorage.setItem(bodyKey(PR,TF),JSON.stringify(newBodyTest(NOW,CM-TF)));U()}};

// মিনিমাইজ: প্যানেল লুকিয়ে গোল বৃত্ত থাকে, টাচ করলে আবার খোলে। হিসাব চলতেই থাকে।

let QS=D.createElement('style');QS.id='qcpstyle';
QS.textContent='@keyframes qcpPulse{0%{box-shadow:0 0 0 0 currentColor;transform:scale(1)}'+
 '50%{box-shadow:0 0 18px 4px currentColor;transform:scale(1.07)}'+
 '100%{box-shadow:0 0 0 0 currentColor;transform:scale(1)}}'+
 '@keyframes qcpPop{0%{transform:scale(.4);opacity:0}100%{transform:scale(1);opacity:1}}'+
 '@keyframes qcpIn{0%{opacity:0;transform:scale(.96)}100%{opacity:1;transform:scale(1)}}';
D.body.append(QS);
let MB=D.createElement('div');MB.id='qcpmin';MB.textContent='টিক';
MB.style.cssText='position:fixed;right:14px;bottom:90px;width:56px;height:56px;border-radius:50%;'+
 'background:#000;color:lime;border:2px solid lime;font:bold 16px Arial;display:none;'+
 'align-items:center;justify-content:center;z-index:100000;touch-action:none;text-align:center;line-height:56px;transition:color .3s,border-color .3s';
D.body.append(MB);
let mDrag=null,mMoved=0;
MB.ontouchstart=e=>{let t=e.touches[0],r=MB.getBoundingClientRect();
 mDrag=[t.clientX-r.left,t.clientY-r.top,t.clientX,t.clientY];mMoved=0};
MB.ontouchmove=e=>{if(mDrag){let t=e.touches[0];
 MB.style.left=(t.clientX-mDrag[0])+'px';MB.style.top=(t.clientY-mDrag[1])+'px';
 MB.style.right='auto';MB.style.bottom='auto';
 mMoved=Math.max(mMoved,Math.abs(t.clientX-mDrag[2])+Math.abs(t.clientY-mDrag[3]));e.preventDefault()}};
MB.ontouchend=()=>{if(mDrag&&mMoved<10){MB.style.display='none';d.style.display='block';
 d.style.animation='none';void d.offsetWidth;d.style.animation='qcpIn .25s ease'}mDrag=null};
MB.onclick=()=>{if(mMoved<10){MB.style.display='none';d.style.display='block';
 d.style.animation='none';void d.offsetWidth;d.style.animation='qcpIn .25s ease'}};
c[7].onclick=()=>{d.style.display='none';MB.style.display='flex';
 MB.style.animation='none';void MB.offsetWidth;
 MB.style.animation='qcpPop .3s ease,qcpPulse 1.6s ease-in-out .3s infinite'};
BA.onclick=()=>{MAN=0;U()};B1.onclick=()=>{MAN=60;U()};B5.onclick=()=>{MAN=300;U()};
// রিপোর্ট কপি: clipboard API, না হলে textarea fallback; কপি হলে বোতামে জানায়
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
function logKey(m,tf){return tf==300?'qtick-chain-5m:'+m:'qtick-chain:'+m} // মূল লাইভ লগ — এই আপডেটে একদম বদলানো হয়নি
function shadowKey(m,tf){return tf==300?'qtick-shadow-5m:'+m:'qtick-shadow:'+m} // ছায়া-পরীক্ষার আলাদা লগ
function bodyKey(m,tf){return tf==300?'qtick-bodytest-5m:'+m:'qtick-bodytest:'+m} // পরীক্ষা১/২-এর আলাদা লগ
function newBodyTest(s,last){return{s:s,last:last,p1:null,p2:null,
 cnt:{t1w:0,t1t:0,t2w:0,t2t:0}}}
function bodyOf(c){return B(c.c-c.o)}
function colOf(c){return c.c>c.o?1:c.c<c.o?-1:0}
// পরীক্ষা১/২: একটা নতুন শেষ-হওয়া ক্যান্ডেল (prev) এলে আগে ঝুলন্ত
// সিগনালের ফল মেলাও, তারপর ওই ক্যান্ডেল থেকে নতুন ট্রিগার দেখো।
// done = শেষ-হওয়া ক্যান্ডেলের তালিকা (প্রসঙ্গের জন্য), prev তার শেষটা।
function bodyTestFeed(bt,done,prev,tf){
 let col=colOf(prev);
 [['p1','t1'],['p2','t2']].forEach(([pk,ck])=>{
  let pend=bt[pk];if(!pend)return;
  if(prev.time==pend.t+tf){
   if(col){bt.cnt[ck+'t']++;if(col==pend.dir)bt.cnt[ck+'w']++} // doji হিসাবে নয়
   bt[pk]=null;
  }else if(prev.time>pend.t+tf)bt[pk]=null}); // ফাঁক: ফল মিস, হিসাবে নয়
 let i=done.length-1;
 if(i<0||done[i].time!=prev.time)return;
 let bBody=bodyOf(prev);
 // পরীক্ষা১: লাল A -> সবুজ B, 1.25<=বডি রেশিও<=2.0, পরের ক্যান্ডেলে UP
 let A=done[i-1];
 if(A&&prev.time-A.time==tf&&colOf(A)==-1&&col==1){
  let aBody=bodyOf(A);
  if(aBody>0){let ratio=bBody/aBody;
   if(ratio>=1.25&&ratio<=2)bt.p1={t:prev.time,dir:1}}}
 // পরীক্ষা২: বডি আগের ১৪ ক্যান্ডেলের গড় বডির 1.5-2.5 গুণ, একই দিক
 if(col&&i>=14){
  let ok=1,sum=0;
  for(let k=i-14;k<i;k++){
   if(done[k+1].time-done[k].time!=tf){ok=0;break}
   sum+=bodyOf(done[k])}
  if(ok&&prev.time-done[i-1].time==tf){
   let avg=sum/14;
   if(avg>0){let ratio=bBody/avg;
    if(ratio>=1.5&&ratio<=2.5)bt.p2={t:prev.time,dir:col}}}}}
function newShadow(s,last){return{s:s,last:last,state:newState(),pend:null,
 cnt:{s1w:0,s1t:0,f5w:0,f5t:0,rw:0,rt:0,st3w:0,st3t:0,st3l:0}}}
// ---- চেইন state machine (অতীত ও লাইভ দুটোতেই একই) ----
function newState(){return{phase:'seek',prev:null,lastT:0,step:0,dir:0,comp:null,maxEver:0}}
function cinfo(c){return{t:c.time,col:c.c>c.o?1:c.c<c.o?-1:0,dif:B(c.g-c.r),n:c.n}}
// একটা শেষ-হওয়া ক্যান্ডেল খাওয়াও; চক্র শেষ হলে out-এ {win,steps} যায়।
// ফেরত: 'win'/'loss'/'cancel'/'' (cancel = সমান মান বা ডাটা ফাঁক, হিসাবে নয়)
function feed(st,c,tf,minN,out){
 let ci=cinfo(c);
 if(st.lastT&&ci.t-st.lastT!=tf){ // ফাঁক: চলতি চক্র বাতিল, নতুন করে খোঁজা
  let was=st.phase=='trade';
  st.phase='seek';st.step=0;st.dir=0;st.comp=null;st.prev=null;st.lastT=ci.t;
  if(ci.col&&ci.n>=minN)st.prev=ci;
  return was?'cancel':''}
 st.lastT=ci.t;
 if(st.phase=='seek'){
  let a=st.prev;
  if(a&&ci.t-a.t==tf&&a.col&&ci.col==-a.col&&ci.dif>a.dif&&a.n>=minN&&ci.n>=minN){
   st.phase='trade';st.step=1;st.dir=ci.col;st.comp=ci;st.prev=ci;
   if(st.maxEver<1)st.maxEver=1;
   return ''}
  st.prev=(ci.col&&ci.n>=minN)?ci:null;
  return ''}
 // trade ধাপের ক্যান্ডেল
 if(ci.n<minN){st.phase='seek';st.step=0;st.dir=0;st.comp=null;st.prev=null;return 'cancel'}
 if(ci.col==0){st.prev=ci;return ''} // doji: একই ধাপ একই দিকে আবার
 if(ci.col==st.dir){out.push({win:1,steps:st.step});
  st.phase='seek';st.step=0;st.dir=0;st.comp=null;st.prev=ci;return 'win'}
 if(st.step>=5){out.push({win:0,steps:5});
  st.phase='seek';st.step=0;st.dir=0;st.comp=null;st.prev=ci;return 'loss'}
 if(ci.dif==st.comp.dif){st.phase='seek';st.step=0;st.dir=0;st.comp=null;st.prev=ci;return 'cancel'}
 st.dir=ci.dif>st.comp.dif?ci.col:st.comp.col;
 st.step++;if(st.step>st.maxEver)st.maxEver=st.step;
 st.comp=ci;st.prev=ci;return ''}
function stats(cycles){
 let s={w:0,l:0,dist:[0,0,0,0,0,0],loss5:0,maxStep:0};
 cycles.forEach(cy=>{if(cy.win){s.w++;s.dist[cy.steps]++}else{s.l++;s.loss5++}
  if(cy.steps>s.maxStep)s.maxStep=cy.steps});
 s.t=s.w+s.l;return s}
// ছায়া-পরীক্ষা: মূল চেইনের হুবহু একই state machine, আলাদা state-এ চালানো হয়
// যাতে মূল লাইভ লগে হাত না পড়ে। শুধু গোনা হয়, কোনো সিগনাল বদলায় না।
function shadowFeed(sh,c,tf,minN){
 let st=sh.state,ci=cinfo(c),cnt=sh.cnt;
 let wasPhase=st.phase,wasStep=st.step,wasDir=st.dir,wasPrev=st.prev;
 let gap=st.lastT&&ci.t-st.lastT!=tf,out=[];
 let res=feed(st,c,tf,minN,out);
 if(gap){sh.pend=null;return res}
 if(wasPhase=='seek'){
  if(st.phase=='trade'&&st.step==1)
   sh.pend={a:wasPrev?wasPrev.dif:0,b:ci.dif}; // শুরুর A ও B-র মান
  return res}
 if(ci.n<minN){sh.pend=null;return res} // ডাটা কম: চক্র বাতিল, ছায়ায়ও নয়
 if(ci.col==0)return res; // doji: একই ধাপ আবার, এখনো ফল নয়
 let win=ci.col==wasDir;
 if(wasStep==1&&sh.pend){
  cnt.s1t++;if(win)cnt.s1w++; // শুধু ধাপ১
  if(sh.pend.b>=5){cnt.f5t++;if(win)cnt.f5w++} // মান৫+
  if(sh.pend.a>0&&sh.pend.b>=1.5*sh.pend.a){cnt.rt++;if(win)cnt.rw++}} // ১.৫গুণ
 if(win&&wasStep<=3){cnt.st3t++;cnt.st3w++} // ৩ ধাপে থামা: জয়
 else if(!win&&wasStep==3){cnt.st3t++;cnt.st3l++} // ৩ ধাপে থামা: হার
 if(res)sh.pend=null; // চক্র শেষ/বাতিল
 return res}
// timeframe মান পড়া: 60/300 সেকেন্ড, 1/5 মিনিট, '1m'/'5m'/'M1'/'M5'/'300' ইত্যাদি
function parseTF(v){
 if(v==null)return 0;
 if(typeof v=='number'){if(v==60||v==1)return 60;if(v==300||v==5)return 300;return 0}
 let s=String(v).trim().toLowerCase();
 if(s=='60'||s=='1'||s=='1m'||s=='m1'||s=='1min'||s=='60s')return 60;
 if(s=='300'||s=='5'||s=='5m'||s=='m5'||s=='5min'||s=='300s')return 300;
 return 0;
}
// কোনো object-এর timeframe-জাতীয় ঘর খোঁজা (এক স্তর ভেতর পর্যন্ত)
function findTF(o,depth){
 if(!o||typeof o!='object'||depth<0)return 0;
 for(let k of Object.keys(o)){
  if(/period|interval|timeframe|time_frame|resolution|candle/i.test(k)){
   let v=parseTF(o[k]);if(v)return v;
   if(o[k]&&typeof o[k]=='object'){v=findTF(o[k],depth-1);if(v)return v}
  }
 }
 if(depth>0)for(let k of Object.keys(o)){
  if(o[k]&&typeof o[k]=='object'&&!Array.isArray(o[k])){
   let v=findTF(o[k],depth-1);if(v)return v}}
 return 0;
}
function G(){let r=D.querySelector('#graph');if(!r)return;
 for(let e of[r,...r.querySelectorAll('*')])
  for(let k of Object.keys(e))
   if(k.startsWith('__react'))
    for(let f=e[k];f;f=f.return){
     Y=f.memoizedProps?.symbol||Y;
     PF=findTF(f.memoizedProps,1)||PF;
     for(let h=f.memoizedState;h;h=h.next){
      let v=h.memoizedState,s=v?.[1]?.[0];
      if(s?.getState)return s;
      if(v?.getState)return v;
     }
    }
}
let pc=(w,t)=>t?Math.round(w/t*100)+'%':'-';
function U(){try{
 if(++n%4<1||!S)S=G()||S;if(!S)return E('NO STORE');
 let t=S.getState(),g=t.chartSettings.chartById.graph,m=Y||g.symbol,h=g.historyPoints,q=t.quotes.quoteBySymbol[m];
 if(!m||!h||!q)return E('NO DATA');
 if(j!=m){j=m;L=[];K=''}PR=m;
 // timeframe: হাতে বাছা থাকলে সেটা, নইলে চার্ট থেকে অটো, নইলে 1m
 DET=findTF(g,2)||findTF(t.chartSettings,2)||PF||0;
 TF=MAN||DET||60;
 let tf=TF,minN=tf==300?50:30,tfName=tf==300?'5m':'1m';
 [BA,B1,B5].forEach((b,i)=>{let on=(i==0&&!MAN)||(i==1&&MAN==60)||(i==2&&MAN==300);
  b.style.background=on?'lime':'#222';b.style.color=on?'#000':'#fff'});
 let a=q.time>1e11?q.time/1000:+q.time,rem=tf-(F(a)%tf),k=a+'_'+q.price,O={},e={};NOW=a;
 CM=F(a/tf)*tf;
 T.textContent=F(rem/60)+':'+((rem%60)<10?'0':'')+(rem%60);
 if(k!=K){K=k;L.push({time:a,value:+q.price})}
 h.concat(L).forEach(p=>{let t=p.time>1e11?p.time/1000:+p.time,v=+p.value;
  if(!isFinite(t+v)||v<=0||e[t+'_'+v])return;e[t+'_'+v]=1;
  let k=F(t/tf)*tf,c=O[k]||(O[k]={time:k,o:v,h:v,l:v,c:v,n:0,p:[],g:0,r:0});
  c.h=A(c.h,v);c.l=Z(c.l,v);c.n++;c.p.push([t,v])});
 let b=Object.values(O).sort((a,c)=>a.time-c.time);
 let p,z=1;
 b.forEach((c,i)=>{c.p.sort((a,b)=>a[0]-b[0]);c.c=c.p[c.p.length-1][1];
  c.o=i?b[i-1].c:c.p[0][1];c.h=A(c.h,c.o,c.c);c.l=Z(c.l,c.o,c.c);
  c.p.forEach(q=>{let v=q[1];if(p!=null)v>p?z=1:v<p&&(z=0);z?c.g++:c.r++;p=v})});
 let done=b.filter(c=>c.time<CM),prev=done[done.length-1];
 // ---- অতীত: লোড হওয়া ক্যান্ডেলে একই চেইন, non-overlapping ----
 let pastState=newState(),pastCycles=[],pastCancel=0;
 done.forEach(c=>{if(feed(pastState,c,tf,minN,pastCycles)=='cancel')pastCancel++});
 let bt=stats(pastCycles);
 // ---- লাইভ: নতুন লগ, শুধু চালু/রিসেটের পরে শেষ-হওয়া ক্যান্ডেল ----
 let key=logKey(m,tf),db;
 try{db=JSON.parse(localStorage.getItem(key))}catch(_){}
 if(!db||!db.cycles||!db.state){
  db={s:a,last:CM-tf,cycles:[],state:newState(),cancelled:0,maxStep:0};
  localStorage.setItem(key,JSON.stringify(db))}
 if(prev&&prev.time>db.last){
  if(prev.time-db.last>tf){
   // প্যানেল বন্ধ থাকায় একাধিক ক্যান্ডেল মিস: পুরনো চক্র বাতিল, হিসাব নয়,
   // সদ্য শেষ-হওয়া ক্যান্ডেল থেকে নতুন প্যাটার্ন খোঁজা শুরু।
   if(db.state.phase=='trade')db.cancelled++;
   db.state=newState();db.state.lastT=prev.time;
   let ci=cinfo(prev);if(ci.col&&ci.n>=minN)db.state.prev=ci;
  }else{
   if(feed(db.state,prev,tf,minN,db.cycles)=='cancel')db.cancelled++;
  }
  db.last=prev.time;
  if(db.state.maxEver>db.maxStep)db.maxStep=db.state.maxEver;
  localStorage.setItem(key,JSON.stringify(db))}
 // ---- ছায়া-পরীক্ষা: আলাদা লগ, এই আপডেট চালুর পরের চক্র থেকেই গোনা ----
 let skey=shadowKey(m,tf),sh;
 try{sh=JSON.parse(localStorage.getItem(skey))}catch(_){}
 if(!sh||!sh.state||!sh.cnt){
  sh=newShadow(a,CM-tf);
  localStorage.setItem(skey,JSON.stringify(sh))}
 if(prev&&prev.time>sh.last){
  if(prev.time-sh.last>tf){
   sh.state=newState();sh.state.lastT=prev.time;sh.pend=null;
   let ci=cinfo(prev);if(ci.col&&ci.n>=minN)sh.state.prev=ci;
  }else shadowFeed(sh,prev,tf,minN);
  sh.last=prev.time;
  localStorage.setItem(skey,JSON.stringify(sh))}
 // ---- পরীক্ষা১/২: আলাদা লগ, ট্রিগার ক্যান্ডেল চালু/রিসেটের পরে শেষ হলেই গোনা ----
 let bkey=bodyKey(m,tf),btst;
 try{btst=JSON.parse(localStorage.getItem(bkey))}catch(_){}
 if(!btst||!btst.cnt){
  btst=newBodyTest(a,CM-tf);
  localStorage.setItem(bkey,JSON.stringify(btst))}
 if(prev&&prev.time>btst.last){
  if(prev.time-btst.last>tf){btst.p1=null;btst.p2=null} // ফাঁক: ঝুলন্ত সিগনাল বাতিল, নতুন ট্রিগারও নয়
  else bodyTestFeed(btst,done,prev,tf);
  btst.last=prev.time;
  localStorage.setItem(bkey,JSON.stringify(btst))}
 let lv=stats(db.cycles);
 let liveMax=A(db.maxStep||0,lv.maxStep,db.state.phase=='trade'?db.state.step:0);
 let sigDir=db.state.phase=='trade'?db.state.dir:0;
 // ---- header ----
 E((sigDir>0?'UP ↑':sigDir<0?'DOWN ↓':'WAIT')+'  '+tfName);
 I.style.color=sigDir>0?'lime':sigDir<0?'#f88':'#fff';
 // মিনিমাইজ বৃত্তের রঙ দিক অনুযায়ী: UP সবুজ, DOWN লাল, WAIT শান্ত
 let mbState=sigDir>0?'UP ↑':sigDir<0?'DOWN ↓':'টিক';
 if(MB.textContent!=mbState){MB.textContent=mbState;
  MB.style.color=sigDir>0?'lime':sigDir<0?'#f66':'#9fd8a8';
  MB.style.borderColor=MB.style.color}
 RC.textContent=db.state.phase=='trade'?
  'ধাপ '+db.state.step+'/5 · '+(sigDir>0?'UP ↑':'DOWN ↓')+' · তুলনা মান '+db.state.comp.dif:
  'প্যাটার্ন খুঁজছে'+(db.state.prev?
   ' · আগের '+(db.state.prev.col>0?'সবুজ':'লাল')+' '+db.state.prev.dif:'');
 RC.style.color=sigDir>0?'lime':sigDir<0?'#f88':'#fff';
 VF.textContent=(prev&&prev.time+tf==CM)?
  'আগের ক্যান্ডেল · বায়ার '+prev.g+' · সেলার '+prev.r+' · পার্থক্য '+B(prev.g-prev.r):
  'আগের ক্যান্ডেল · বায়ার - · সেলার - · পার্থক্য -';
 let distLine=s=>'1:'+s.dist[1]+' 2:'+s.dist[2]+' 3:'+s.dist[3]+
  ' 4:'+s.dist[4]+' 5:'+s.dist[5]+' · হার5:'+s.loss5;
 ST.textContent='উইন রেট · অতীত '+bt.w+'/'+bt.t+' '+pc(bt.w,bt.t)+
  ' · লাইভ '+lv.w+'/'+lv.t+' '+pc(lv.w,lv.t)+
  '\nঅতীত ধাপ '+distLine(bt)+
  '\nলাইভ ধাপ '+distLine(lv)+' · সর্বোচ্চ ধাপ '+liveMax+
  (db.cancelled?' · বাতিল '+db.cancelled:'');
 let sc=sh.cnt;
 SH.textContent='ছায়া · ধাপ১ '+sc.s1w+'/'+sc.s1t+' '+pc(sc.s1w,sc.s1t)+
  ' · মান৫+ '+sc.f5w+'/'+sc.f5t+' '+pc(sc.f5w,sc.f5t)+
  ' · ১.৫গুণ '+sc.rw+'/'+sc.rt+' '+pc(sc.rw,sc.rt)+
  '\nছায়া · ৩ধাপে থামা '+sc.st3w+'/'+sc.st3t+' '+pc(sc.st3w,sc.st3t)+
  ' · হার '+sc.st3l;
 let bc=btst.cnt;
 TS.textContent='পরীক্ষা১ লাল→সবুজ '+bc.t1w+'/'+bc.t1t+' '+pc(bc.t1w,bc.t1t)+
  ' · পরীক্ষা২ বড় বডি '+bc.t2w+'/'+bc.t2t+' '+pc(bc.t2w,bc.t2t);
 REP='qtick রিপোর্ট · '+new Date().toLocaleString()+
  '\nপেয়ার: '+PR+' · timeframe: '+tfName+
  '\nমূল লাইভ: '+lv.w+'/'+lv.t+' '+pc(lv.w,lv.t)+
  ' · ধাপ '+distLine(lv)+' · সর্বোচ্চ ধাপ '+liveMax+
  (db.cancelled?' · বাতিল '+db.cancelled:'')+
  '\nঅতীত: '+bt.w+'/'+bt.t+' '+pc(bt.w,bt.t)+' · ধাপ '+distLine(bt)+
  '\nছায়া ধাপ১: '+sc.s1w+'/'+sc.s1t+' '+pc(sc.s1w,sc.s1t)+
  ' · মান৫+: '+sc.f5w+'/'+sc.f5t+' '+pc(sc.f5w,sc.f5t)+
  ' · ১.৫গুণ: '+sc.rw+'/'+sc.rt+' '+pc(sc.rw,sc.rt)+
  '\nছায়া ৩ধাপে থামা: '+sc.st3w+'/'+sc.st3t+' '+pc(sc.st3w,sc.st3t)+' · হার '+sc.st3l+
  '\nপরীক্ষা১ লাল→সবুজ (বডি রেশিও 1.25-2.0, UP): '+bc.t1w+'/'+bc.t1t+' '+pc(bc.t1w,bc.t1t)+
  '\nপরীক্ষা২ বড় বডি (আগের ১৪ গড়ের 1.5-2.5 গুণ, একই দিক): '+bc.t2w+'/'+bc.t2t+' '+pc(bc.t2w,bc.t2t)+
  '\nলক্ষ্য: প্রতিটা পরীক্ষায় ২০০ সিগনাল। ব্রেক-ইভেন: 90% পেআউটে 52.6%, 93% পেআউটে 51.8%।';
 // ---- chart ----
 let Q=b.slice(-20);m=Q.length;if(!m)return;
 x.clearRect(0,0,W,H);
 let u=A(...Q.map(c=>c.h)),v=Z(...Q.map(c=>c.l));if(u==v){u+=.0001;v-=.0001}
 let w=W-44,y=s=>46+(u-s)/(u-v)*(H-96),s=w/m,
 J=(a,b,c,e)=>{x.beginPath();x.moveTo(a,b);x.lineTo(c,e);x.stroke()};
 x.strokeStyle='#555';x.setLineDash([4,4]);J(w-s/2,0,w-s/2,H);x.setLineDash([]);
 if(sigDir){x.font='bold 26px Arial';x.textAlign='center';x.fillStyle=sigDir>0?'lime':'#f88';
  x.fillText(sigDir>0?'↑':'↓',W-22,34)}
 x.font='bold 14px Arial';x.textAlign='center';
 let N=(t,a,b,c)=>{x.lineWidth=4;x.strokeStyle='#000';x.strokeText(t,a,b);x.fillStyle=c;x.fillText(t,a,b)};
 Q.forEach((c,i)=>{let a=s*i+s/2,o=i%2*15,bw=A(5,Z(9,s*.42));
  x.lineWidth=1.5;x.strokeStyle=x.fillStyle=c.c>=c.o?'lime':'red';J(a,y(c.h),a,y(c.l));
  let t=y(A(c.o,c.c));x.fillRect(a-bw/2,t,bw,A(2,y(Z(c.o,c.c))-t));
  // শুধু পার্থক্য: সবুজ ক্যান্ডেলে নিচে, লাল ক্যান্ডেলে উপরে
  let dif=B(c.g-c.r),gr=c.c>c.o||(c.c==c.o&&c.g>=c.r);
  if(gr)N(dif,a,Z(H-4,y(c.l)+18+o),'lime');
  else N(dif,a,A(15,y(c.h)-6-o),'#f88')});
}catch(e){E(e.message)}}
U()}catch(e){alert('qtick: '+e.message)}})();
