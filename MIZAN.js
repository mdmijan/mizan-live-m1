// qtick — সবুজ/লাল টিক + ৩ ক্যান্ডেল স্ট্র্যাটেজি + অতীত/লাইভ উইন রেট (2026-12-22)
// Timeframe: Quotex চার্টে 1m সিলেক্ট করলে ১ মিনিটের, 5m সিলেক্ট করলে ৫ মিনিটের ক্যান্ডেলের টিক।
// চার্টের timeframe অটো ধরার চেষ্টা হয়; না পারলে প্যানেলের [1m] [5m] বোতামে হাতে বদলানো যায়।
// উপরে সবুজ টিক (lime), নিচে লাল টিক (#f88)। সবুজ+লাল = মোট টিক।
// নিয়ম — শুধু ব্যবহারকারীর নিজের নিয়ম (শেষ ৩ শেষ-হওয়া, একটানা ক্যান্ডেল):
//  সবুজ টিক বাড়ছে (g1<g2<g3) + অন্তত ২ সবুজ ক্যান্ডেল -> UP
//  লাল টিক বাড়ছে (r1<r2<r3) + অন্তত ২ লাল ক্যান্ডেল -> DOWN
//  নইলে WAIT। টিক কমা (falling/DEC) দিয়ে কোনো সিগনাল নয়।
//  উদাহরণ: 30/52, 35/45, 44/40 -> UP। সবুজ 72,75,58 -> WAIT।
// ন্যূনতম টিক: 1m ক্যান্ডেলে >=30, 5m ক্যান্ডেলে >=50 (পুরনো sampled ডাটা বাদ দিতে)।
// অতীত = লোড হওয়া পুরনো ক্যান্ডেলের হিসাব (in-sample, প্রমাণ নয়)।
// লাইভ = সিগনালের আসল ফল (localStorage, পেয়ার + timeframe অনুযায়ী আলাদা)।
// পুরনো 1m লগ আগের জায়গাতেই থাকে; পুরনো DEC সিগনাল মোছা হয় না, হিসাবে গোনা হয় না।
// Doji জয় নয়, আলাদা গোনা। 80% পেআউটে ব্রেক-ইভেন 55.6%। ডেমো টেস্টের জন্য।
(()=>{try{
let{max:A,min:Z,abs:B,floor:F}=Math,D=document,W=innerWidth*.96-10|0,H=innerHeight*.55-34|0,d=D.createElement('div');
D.getElementById('qcp')?.remove();d.id='qcp';
d.style.cssText='position:fixed;top:8px;left:4px;z-index:99999;background:#000;color:#fff;border:1px solid lime;font:11px monospace;touch-action:none;width:'+(W+2)+'px';
d.innerHTML='<b id=qi style="font-size:15px">qtick</b><span id=qt style=float:right;color:#ff0>--</span><button id=qx style=float:right>x</button><button id=qr style=float:right>R</button>'
+'<div><button id=qauto>অটো</button> <button id=q1>1m</button> <button id=q5>5m</button> <span id=qsrc style="color:#bbb"></span></div>'
+'<div id=qs style="font-size:12px;color:#ff0"></div><div id=qd style="font-size:10px;color:#bbb;line-height:1.35"></div><canvas id=qc width='+W+' height='+H+' style=display:block>';
D.body.append(d);
let c=d.children,I=c[0],T=c[1],TFROW=c[4],ST=c[5],DT=c[6],x=c[7].getContext('2d'),
BA=TFROW.children[0],B1=TFROW.children[1],B5=TFROW.children[2],SRC=TFROW.children[3],
S,Y,PF,L=[],j,K='',n=0,R,CM=0,PR='',TF=60,MAN=0,DET=0,
E=s=>I.textContent=s,V=setInterval(U,500);
c[2].onclick=()=>{clearInterval(V);d.remove()};
c[3].onclick=()=>{if(PR&&confirm((TF==300?'5m':'1m')+' LIVE হিসাব মুছে নতুন করে শুরু করবে?')){
 localStorage.setItem(logKey(PR,TF),JSON.stringify({s:CM,l:[]}));U()}};
BA.onclick=()=>{MAN=0;U()};B1.onclick=()=>{MAN=60;U()};B5.onclick=()=>{MAN=300;U()};
d.ontouchstart=e=>{let t=e.touches[0],r=d.getBoundingClientRect();
 if(e.target.tagName!='BUTTON')R=[t.clientX-r.left,t.clientY-r.top]};
d.ontouchmove=e=>{if(R){let t=e.touches[0];d.style.left=t.clientX-R[0]+'px';
 d.style.top=t.clientY-R[1]+'px';e.preventDefault()}};
d.ontouchend=()=>R=0;
function logKey(m,tf){return tf==300?'qtick3-5m:'+m:'qtick3:'+m} // 1m = পুরনো key, লগ অক্ষত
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
// pattern on 3 candles -> {dir:1|-1|0, pats:[names]}
function PA(a,b,c,tf,minN){
 if(b.time-a.time!=tf||c.time-b.time!=tf||a.n<minN||b.n<minN||c.n<minN)return{dir:0,pats:[]};
 let gr=[a,b,c].filter(k=>k.c>k.o).length,rd=[a,b,c].filter(k=>k.c<k.o).length,p=[];
 if(a.g<b.g&&b.g<c.g&&gr>=2)p.push(['সবুজ-বাড়া',1]);
 if(a.r<b.r&&b.r<c.r&&rd>=2)p.push(['লাল-বাড়া',-1]);
 let up=p.some(k=>k[1]>0),dn=p.some(k=>k[1]<0);
 return{dir:up&&dn?0:up?1:dn?-1:0,pats:p,conf:up&&dn};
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
 SRC.textContent=tfName+(MAN?' (হাতে)':DET?' (অটো)':' (অটো পাওয়া যায়নি, 1m)');
 let a=q.time>1e11?q.time/1000:+q.time,rem=tf-(F(a)%tf),k=a+'_'+q.price,O={},e={};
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
 let done=b.filter(c=>c.time<CM),last3=done.slice(-3);
 // ---- অতীত (backtest) ----
 let bt={w:0,l:0,d:0},pp={};
 ['সবুজ-বাড়া','লাল-বাড়া'].forEach(s=>pp[s]={w:0,t:0});
 for(let i=2;i<done.length-1;i++){
  let r=PA(done[i-2],done[i-1],done[i],tf,minN),nx=done[i+1];
  if(!r.dir||nx.time-done[i].time!=tf)continue;
  let res=nx.c==nx.o?0:((nx.c>nx.o)==(r.dir>0)?1:-1);
  res>0?bt.w++:res<0?bt.l++:bt.d++;
  r.pats.forEach(s=>{pp[s[0]].t++;if(res>0)pp[s[0]].w++});
 }
 let btT=bt.w+bt.l+bt.d;
 // ---- এখনকার সিগনাল + লাইভ লগ (timeframe অনুযায়ী আলাদা) ----
 let sig=last3.length==3?PA(last3[0],last3[1],last3[2],tf,minN):{dir:0,pats:[]};
 if(last3.length==3&&last3[2].time+tf!=CM)sig={dir:0,pats:[]};
 let key=logKey(m,tf),db;
 try{db=JSON.parse(localStorage.getItem(key))}catch(_){}
 if(!db||!db.l){db={s:CM,l:[]};localStorage.setItem(key,JSON.stringify(db))}
 let dirty=0;
 if(sig.dir&&CM>=db.s&&!db.l.some(s=>s.t==CM)){
  db.l.push({t:CM,dir:sig.dir,p:sig.pats.map(s=>s[0]).join('+'),
   g:last3.map(c=>c.g),r:last3.map(c=>c.r),o:null});dirty=1}
 db.l.forEach(s=>{if(s.o==null&&s.t<CM){let cd=b.find(c=>c.time==s.t);
  if(cd){s.o=cd.c==cd.o?0:((cd.c>cd.o)==(s.dir>0)?1:-1);dirty=1}}});
 if(dirty)localStorage.setItem(key,JSON.stringify(db));
 let okLog=s=>{let p=String(s.p||'');
   if(p.includes('INC')||p.includes('বাড়া'))return 1;
   if(p.includes('DEC'))return 0;
   if(s.dir>0&&s.g&&s.g[0]<s.g[1]&&s.g[1]<s.g[2])return 1;
   if(s.dir<0&&s.r&&s.r[0]<s.r[1]&&s.r[1]<s.r[2])return 1;
   return 0};
 let live=db.l.filter(okLog),excl=db.l.length-live.length;
 let lw=live.filter(s=>s.o>0).length,ll=live.filter(s=>s.o<0).length,
     ld=live.filter(s=>s.o==0).length,lt=lw+ll+ld,pend=live.length-lt;
 // ---- header ----
 let nums=last3.length==3?' G '+last3.map(c=>c.g).join('/')+' R '+last3.map(c=>c.r).join('/'):'';
 E('['+tfName+'] '+(sig.dir>0?'UP ↑':sig.dir<0?'DOWN ↓':sig.conf?'WAIT (দুই দিক)':'WAIT')+
   (sig.pats.length?' '+sig.pats.map(s=>s[0]).join('+'):'')+nums);
 I.style.color=sig.dir>0?'lime':sig.dir<0?'#f88':'#fff';
 ST.textContent='অতীত '+bt.w+'/'+btT+' '+pc(bt.w,btT)+' · লাইভ '+lw+'/'+lt+' '+pc(lw,lt)+
  ' (হার '+ll+(ld?' doji '+ld:'')+(pend?' চলছে '+pend:'')+')'+
  (excl?' · পুরনো ভুল-নিয়মের '+excl+'টা বাদ':'');
 DT.textContent=Object.keys(pp).map(s=>s+' '+pp[s].w+'/'+pp[s].t+' '+pc(pp[s].w,pp[s].t)).join(' · ')+
  ' | '+tfName+' ক্যান্ডেল '+done.filter(c=>c.n>=minN).length+' (টিক>='+minN+')'+
  ' · চার্ট TF '+(DET?(DET==300?'5m':'1m'):'পাওয়া যায়নি')+
  ' · ব্রেক-ইভেন 55.6% (80% পেআউট)'+
  (btT<30?' · অতীতের নমুনা কম':'')+' · অতীত প্রমাণ নয়, ডেমো';
 // ---- chart ----
 let Q=b.slice(-30);m=Q.length;if(!m)return;
 x.clearRect(0,0,W,H);
 let u=A(...Q.map(c=>c.h)),v=Z(...Q.map(c=>c.l));if(u==v){u+=.0001;v-=.0001}
 let w=W-56,y=s=>42+(u-s)/(u-v)*(H-92),s=w/m,
 J=(a,b,c,e)=>{x.beginPath();x.moveTo(a,b);x.lineTo(c,e);x.stroke()};
 x.lineWidth=1;x.strokeStyle='orange';
 for(let a=1;a<m;a++){let c=Q[a-1],e=Q[a],g=c.c>=c.o;if(g==(e.c>=e.o))continue;
  let t=g?A(c.c,e.o):Z(c.c,e.o),r=w;
  for(let b=a+1;b<m;b++)if(g?A(Q[b].o,Q[b].c)>t:Z(Q[b].o,Q[b].c)<t){r=s*b+s/2;break}
  J(s*(a-1)+s/2,y(t),r,y(t))}
 x.strokeStyle='#666';x.setLineDash([4,4]);J(w-s/2,0,w-s/2,H);x.setLineDash([]);
 x.font='bold 10px Arial';x.textAlign='center';x.fillStyle='#ff0';x.fillText('LIVE',W-28,14);
 if(sig.dir){x.font='bold 20px Arial';x.fillStyle=sig.dir>0?'lime':'#f88';
  x.fillText(sig.dir>0?'↑':'↓',W-28,42);x.font='bold 10px Arial'}
 let N=(t,a,b,c)=>{x.lineWidth=3;x.strokeStyle='#000';x.strokeText(t,a,b);x.fillStyle=c;x.fillText(t,a,b)};
 Q.forEach((c,i)=>{let a=s*i+s/2,o=i%2*11;
  x.lineWidth=1;x.strokeStyle=x.fillStyle=c.c>=c.o?'lime':'red';J(a,y(c.h),a,y(c.l));
  let t=y(A(c.o,c.c));x.fillRect(a-2.5,t,5,A(2,y(Z(c.o,c.c))-t));
  N(c.g,a,A(10,y(c.h)-4-o),'lime');N(c.r,a,Z(H-3,y(c.l)+13+o),'#f88')});
}catch(e){E(e.message)}}
U()}catch(e){alert('qtick: '+e.message)}})();
