// qtick — পরিষ্কার প্যানেল: টিকের পার্থক্য + রেস সিগনাল + অতীত/লাইভ উইন রেট (2026-12-23)
// Timeframe: Quotex চার্টে 1m সিলেক্ট করলে ১ মিনিটের, 5m সিলেক্ট করলে ৫ মিনিটের ক্যান্ডেলের টিক।
// চার্টের timeframe অটো ধরার চেষ্টা হয়; না পারলে প্যানেলের [1m] [5m] বোতামে হাতে বদলানো যায়।
// বায়ার টিক = সবুজ টিক, সেলার টিক = লাল টিক (ভেতরে দুটোই গোনা হয়)।
// প্যানেলে প্রতি ক্যান্ডেলে শুধু একটা সংখ্যা: বড়টা থেকে ছোটটা বাদ = |সবুজ − লাল|।
// যেমন সবুজ 44, লাল 40 -> 4; সবুজ 30, লাল 52 -> 22।
// সবুজ ক্যান্ডেলে সংখ্যাটা নিচে (lime), লাল ক্যান্ডেলে উপরে (#f88)।
// Doji হলে বায়ার টিক বেশি/সমান হলে নিচে, সেলার টিক বেশি হলে উপরে।
// রেস সিগনাল (ব্যবহারকারীর নিশ্চিত নিয়ম):
//  আগের শেষ-হওয়া ক্যান্ডেলের পার্থক্য D = |বায়ার − সেলার| হলো লক্ষ্য।
//  যেমন বায়ার 30, সেলার 52 -> লক্ষ্য 22।
//  চলতি ক্যান্ডেলে বায়ার টিক আগে 22 ছুঁলে UP, সেলার টিক আগে 22 ছুঁলে DOWN।
//  D=0 হলে কোনো রেস নেই, WAIT। ছোট D (1-2) প্রায় সঙ্গে সঙ্গে ছুঁয়ে যাবে।
//  বৈধতা: 1m-এ প্রথম ৩০ সেকেন্ডের মধ্যে ছুঁলে সিগনাল, পরে ছুঁলে বাতিল।
//  5m-এ অর্ধেক সময়, অর্থাৎ প্রথম ১৫০ সেকেন্ডের মধ্যে ছুঁতে হবে।
//  শুরুর গার্ড: স্ক্রিপ্ট চালু বা রিসেটের সময় চলতি ক্যান্ডেলের ৩০ সেকেন্ড
//  (5m-এ ১৫০ সেকেন্ড) ইতিমধ্যে পার হয়ে গেলে ওই ক্যান্ডেল পুরো বাতিল —
//  সিগনালও নয়, লাইভ হিসাবেও নয়, পরের ক্যান্ডেল থেকে শুরু। চালু/রিসেটের
//  আগেই ছুঁয়ে ফেলা সিগনালও লাইভে গোনা হয় না; চালুর পরে সীমার মধ্যে
//  ছুঁলেই কেবল বৈধ। রিসেটে MTG অবস্থাও মুছে যায়।
//  এক ধাপ MTG: সিগনাল হারলে পরের ক্যান্ডেলে একই দিকে আবার। MTG জিতলে
//  পুরো সিগনাল জয়, MTG হারলে হার। MTG ক্যান্ডেলে উল্টো রেস সিগনাল বাতিল।
//  MTG-র ফল ওই ক্যান্ডেলের ওপেন থেকে ক্লোজ পর্যন্ত। Doji হলে MTG নয়।
//  সিগনাল মাঝ-ক্যান্ডেলে আসে, তাই জয়/হার ছোঁয়ার মুহূর্তের দাম থেকে ক্যান্ডেলের
//  ক্লোজ পর্যন্ত: UP জিতবে ক্লোজ > ছোঁয়ার দাম হলে, DOWN জিতবে ক্লোজ < হলে, সমান হলে doji।
// ন্যূনতম টিক: 1m ক্যান্ডেলে >=30, 5m ক্যান্ডেলে >=50 (পুরনো sampled ডাটা বাদ দিতে)।
// অতীত = লোড হওয়া পুরনো ক্যান্ডেলে টিক-ধরে-টিক রেস চালিয়ে হিসাব (প্রমাণ নয়)।
// লাইভ = নতুন নিয়মে এখন থেকে আসল সিগনালের ফল (নতুন লগ, আগের 64/134 মেশে না)।
// প্যানেলে অতীত ও লাইভ উইন রেট, MTG কতবার, সর্বোচ্চ একটানা লস।
// যাচাই লাইন: আগের ক্যান্ডেলের বায়ার, সেলার ও পার্থক্য আলাদা করে দেখায়,
// যাতে লক্ষ্য = পার্থক্য নিজে মিলিয়ে দেখা যায়।
// রিসেট বোতাম: ওই পেয়ার + timeframe-এর লাইভ হিসাব মুছে এখন থেকে ফ্রেশ।
// মিনিমাইজ (—) বোতাম: প্যানেল অ্যানিমেশনসহ গোল বৃত্ত হয়ে থাকে (পালস রিং,
// UP সবুজ/DOWN লাল/WAIT শান্ত রঙ), টাচে আবার খোলে, হিসাব চলতেই থাকে।
// অতীত Quotex-এর লোড হওয়া ক্যান্ডেল থেকে আবার গোনা হয়, রিসেটে মোছে না।
// 80% পেআউটে ব্রেক-ইভেন 55.6%। ডেমো টেস্টের জন্য।
(()=>{try{
let{max:A,min:Z,abs:B,floor:F}=Math,D=document,W=innerWidth*.96-10|0,H=innerHeight*.58-30|0,d=D.createElement('div');
D.getElementById('qcp')?.remove();D.getElementById('qcpmin')?.remove();D.getElementById('qcpstyle')?.remove();d.id='qcp';
d.style.cssText='position:fixed;top:8px;left:4px;z-index:99999;background:#000;color:#fff;border:1px solid lime;font:13px Arial;touch-action:none;width:'+(W+2)+'px';
d.innerHTML='<b id=qi style="font-size:19px">WAIT</b> <button id=qauto style="font-size:14px;padding:2px 8px">অটো</button> <button id=q1 style="font-size:14px;padding:2px 8px">1m</button> <button id=q5 style="font-size:14px;padding:2px 8px">5m</button>'
+'<span id=qt style="float:right;color:#ff0;font-size:16px;font-weight:bold">--</span><button id=qx style=float:right>x</button><button id=qr style="float:right;font-size:14px;padding:2px 8px">রিসেট</button><button id=qmin style="float:right;font-size:16px;padding:2px 9px" title="মিনিমাইজ">—</button>'
+'<div id=qrace style="font-size:16px;color:#fff;font-weight:bold;padding:2px 0"></div>'
+'<div id=qverify style="font-size:14px;color:#ccc;padding:1px 0"></div>'
+'<div id=qs style="font-size:15px;color:#ff0;font-weight:bold;padding:2px 0;white-space:pre-line;line-height:1.35"></div><canvas id=qc width='+W+' height='+H+' style=display:block>';
D.body.append(d);
let c=d.children,I=c[0],BA=c[1],B1=c[2],B5=c[3],T=c[4],RC=c[8],VF=c[9],ST=c[10],x=c[11].getContext('2d'),
S,Y,PF,L=[],j,K='',n=0,R,CM=0,NOW=0,PR='',TF=60,MAN=0,DET=0,START={},
E=s=>I.textContent=s,V=setInterval(U,500);
c[5].onclick=()=>{clearInterval(V);d.remove();MB.remove()};
c[6].onclick=()=>{if(PR&&confirm(PR+' '+(TF==300?'5m':'1m')+
 ' লাইভ উইন রেট, MTG আর একটানা লসের হিসাব মুছে এখন থেকে ফ্রেশ শুরু করবে?')){
 START[PR+'|'+TF]={t:NOW,candle:F(NOW/TF)*TF};
 localStorage.setItem(logKey(PR,TF),JSON.stringify({s:NOW||CM,l:[]}));U()}};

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
d.ontouchstart=e=>{let t=e.touches[0],r=d.getBoundingClientRect();
 if(e.target.tagName!='BUTTON')R=[t.clientX-r.left,t.clientY-r.top]};
d.ontouchmove=e=>{if(R){let t=e.touches[0];d.style.left=t.clientX-R[0]+'px';
 d.style.top=t.clientY-R[1]+'px';e.preventDefault()}};
d.ontouchend=()=>R=0;
function logKey(m,tf){return tf==300?'qtick-race2-5m:'+m:'qtick-race2:'+m} // রেসের নতুন লগ, পুরনো নিয়মের সঙ্গে মেশে না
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
 let tf=TF,minN=tf==300?50:30,tfName=tf==300?'5m':'1m',limit=tf/2; // 1m-এ ৩০s, 5m-এ ১৫০s
 [BA,B1,B5].forEach((b,i)=>{let on=(i==0&&!MAN)||(i==1&&MAN==60)||(i==2&&MAN==300);
  b.style.background=on?'lime':'#222';b.style.color=on?'#000':'#fff'});
 let a=q.time>1e11?q.time/1000:+q.time,rem=tf-(F(a)%tf),k=a+'_'+q.price,O={},e={};NOW=a;
 CM=F(a/tf)*tf;
 // শুরুর গার্ড: এই পেয়ার+timeframe এই স্ক্রিপ্টে প্রথম দেখা মুহূর্ত (Quotex সময়)
 let skey=m+'|'+tf;
 if(!START[skey])START[skey]={t:a,candle:CM};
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
  let pv=i?b[i-1]:null,D=pv&&c.time-pv.time==tf?B(pv.g-pv.r):0;
  c.target=D;c.prevN=pv?pv.n:0;c.touch=null;
  c.p.forEach(q=>{let v=q[1];if(p!=null)v>p?z=1:v<p&&(z=0);z?c.g++:c.r++;p=v;
   if(D>0&&!c.touch&&(c.g>=D||c.r>=D))c.touch={dir:c.g>=D?1:-1,price:v,t:q[0],g:c.g,r:c.r}})});
 let done=b.filter(c=>c.time<CM),prev=done[done.length-1],curr=b.find(c=>c.time==CM);
 // ---- অতীত: টিক-ধরে-টিক রেস + ৩০s বৈধতা + এক ধাপ MTG ----
 let bt={w:0,l:0,d:0,mtg:0,maxLoss:0},btStreak=0,pending=0;
 let recordBt=res=>{if(res>0){bt.w++;btStreak=0}else if(res<0){bt.l++;btStreak++;
   if(btStreak>bt.maxLoss)bt.maxLoss=btStreak}else{bt.d++;btStreak=0}};
 for(let i=0;i<done.length;i++){let c=done[i];
  if(pending){ // এই ক্যান্ডেল MTG, রেস সিগনাল ধরা হয় না
   bt.mtg++;
   recordBt(c.c==c.o?0:((c.c>c.o)==(pending>0)?1:-1));
   pending=0;continue}
  if(!c.touch||c.touch.t-c.time>limit||c.prevN<minN||c.n<minN)continue;
  let res=c.c==c.touch.price?0:((c.c>c.touch.price)==(c.touch.dir>0)?1:-1);
  if(res<0){
   let nx=done[i+1];
   if(nx&&nx.time-c.time==tf)pending=c.touch.dir; // পরের ক্যান্ডেল MTG
   else if(!nx&&c.time+tf==CM)pending=c.touch.dir; // চলতি ক্যান্ডেল MTG
   else recordBt(-1); // MTG ক্যান্ডেল নেই/ফাঁক, হারই থাকে
  }else recordBt(res);
 }
 let btT=bt.w+bt.l+bt.d;
 // ---- এখনকার রেস ----
 let validPrev=prev&&prev.time+tf==CM&&prev.n>=minN;
 let D=validPrev?B(prev.g-prev.r):0;
 let cg=curr?curr.g:0,cr=curr?curr.r:0;
 let touch=(validPrev&&D>0&&curr)?curr.touch:null;
 let touchValid=touch&&touch.t-CM<=limit;
 // ---- লাইভ লগ (নতুন key, আগের হিসাব মেশে না, timeframe আলাদা) ----
 let key=logKey(m,tf),db;
 try{db=JSON.parse(localStorage.getItem(key))}catch(_){}
 if(!db||!db.l){db={s:a,l:[]};localStorage.setItem(key,JSON.stringify(db))}
 // লাইভ MTG শুধু লাইভ লগের সিগনাল থেকে; অতীত সিমুলেশনের pending দিয়ে নয়।
 // তাই রিসেটে লগ মুছলেই MTG অবস্থাও মুছে যায়, শুরুর আগের সিগনাল MTG আনে না।
 let mtgEntry=db.l.find(s=>s.o==null&&s.t+tf==CM&&(s.mtg||(()=>{
  let cd=b.find(c=>c.time==s.t);
  return cd&&cd.c!=s.entry&&((cd.c>s.entry)!==(s.dir>0))})()));
 let mtgDir=mtgEntry?mtgEntry.dir:0;
 // শুরুর গার্ড: চালু/রিসেটের ক্যান্ডেলে সীমা পার হয়ে গেলে, বা ছোঁয়া চালু/
 // রিসেটের আগেই হয়ে গেলে, ওই ক্যান্ডেল বাতিল — সিগনালও নয়, লগেও নয়।
 let st0=START[skey];
 let startSkip=st0&&st0.candle==CM&&(st0.t-CM>limit||(touch&&touch.t<st0.t));
 let sigDir=mtgDir||(!startSkip&&touchValid?touch.dir:0);
 let dirty=0;
 if(!mtgDir&&!startSkip&&touchValid&&touch.t>=db.s&&touch.t>=st0.t&&!db.l.some(s=>s.t==CM)){
  db.l.push({t:CM,dir:touch.dir,D:D,entry:touch.price,tt:touch.t,o:null,mtg:0});dirty=1}
 db.l.forEach(s=>{if(s.o!=null)return;
  let cd=b.find(c=>c.time==s.t);
  if(!cd||cd.time>=CM)return;
  let res=cd.c==s.entry?0:((cd.c>s.entry)==(s.dir>0)?1:-1);
  if(res>=0){s.o=res;dirty=1;return}
  // প্রথমটা হার, এবার MTG ক্যান্ডেল
  let mc=b.find(c=>c.time==s.t+tf);
  if(mc&&mc.time<CM){s.mtg=1;
   s.o=mc.c==mc.o?0:((mc.c>mc.o)==(s.dir>0)?1:-1);dirty=1}
  else if(CM==s.t+tf){if(!s.mtg){s.mtg=1;dirty=1}}
  else if(CM>s.t+tf){s.o=-1;dirty=1} // MTG ক্যান্ডেল পাওয়া যায়নি
 });
 if(dirty)localStorage.setItem(key,JSON.stringify(db));
 let lw=db.l.filter(s=>s.o>0).length,ll=db.l.filter(s=>s.o<0).length,
     ld=db.l.filter(s=>s.o==0).length,lt=lw+ll+ld;
 let liveMtg=db.l.filter(s=>s.mtg).length;
 let maxLoss=0,curStreak=0;
 db.l.filter(s=>s.o!=null).sort((x,y)=>x.t-y.t).forEach(s=>{
  if(s.o<0){curStreak++;if(curStreak>maxLoss)maxLoss=curStreak}
  else curStreak=0});
 // ---- header ----
 E((sigDir>0?'UP ↑':sigDir<0?'DOWN ↓':'WAIT')+'  '+tfName);
 I.style.color=sigDir>0?'lime':sigDir<0?'#f88':'#fff';
 // মিনিমাইজ বৃত্তের রঙ সিগনাল অনুযায়ী: UP সবুজ, DOWN লাল, WAIT শান্ত
 let mbState=sigDir>0?'UP ↑':sigDir<0?'DOWN ↓':'টিক';
 if(MB.textContent!=mbState){MB.textContent=mbState;
  MB.style.color=sigDir>0?'lime':sigDir<0?'#f66':'#9fd8a8';
  MB.style.borderColor=MB.style.color}

 RC.textContent=mtgDir?'MTG · '+(mtgDir>0?'UP ↑':'DOWN ↓')+' · উল্টো সিগনাল বাতিল':
  startSkip?'এই ক্যান্ডেল বাতিল, পরেরটা থেকে শুরু':
  !validPrev?'লক্ষ্য নেই':D==0?'লক্ষ্য 0 · রেস নেই':
  'লক্ষ্য '+D+' · বায়ার '+cg+' · সেলার '+cr+
  (touch?(touchValid?' · '+F(touch.t-CM)+'s এ সিগনাল':' · দেরি, বাতিল'):
   (a-CM>limit?' · সময় পার, বাতিল':''));
 RC.style.color=sigDir>0?'lime':sigDir<0?'#f88':'#fff';
 VF.textContent=(prev&&prev.time+tf==CM)?
  'আগের ক্যান্ডেল · বায়ার '+prev.g+' · সেলার '+prev.r+' · পার্থক্য '+B(prev.g-prev.r):
  'আগের ক্যান্ডেল · বায়ার - · সেলার - · পার্থক্য -';
 ST.textContent='উইন রেট · অতীত '+bt.w+'/'+btT+' '+pc(bt.w,btT)+
  ' · লাইভ '+lw+'/'+lt+' '+pc(lw,lt)+
  '\nMTG লাইভ '+liveMtg+' · সর্বোচ্চ একটানা লস '+maxLoss+
  (curStreak?' · এখন একটানা লস '+curStreak:'');
 let sig={dir:sigDir};
 // ---- chart ----
 let Q=b.slice(-20);m=Q.length;if(!m)return;
 x.clearRect(0,0,W,H);
 let u=A(...Q.map(c=>c.h)),v=Z(...Q.map(c=>c.l));if(u==v){u+=.0001;v-=.0001}
 let w=W-44,y=s=>46+(u-s)/(u-v)*(H-96),s=w/m,
 J=(a,b,c,e)=>{x.beginPath();x.moveTo(a,b);x.lineTo(c,e);x.stroke()};
 x.strokeStyle='#555';x.setLineDash([4,4]);J(w-s/2,0,w-s/2,H);x.setLineDash([]);
 if(sig.dir){x.font='bold 26px Arial';x.textAlign='center';x.fillStyle=sig.dir>0?'lime':'#f88';
  x.fillText(sig.dir>0?'↑':'↓',W-22,34)}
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
