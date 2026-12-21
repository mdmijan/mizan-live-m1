// qtick — সবুজ/লাল টিক + ৩ ক্যান্ডেল স্ট্র্যাটেজি + ব্যাকটেস্ট + লাইভ উইন রেট (2026-12-21)
// উপরে সবুজ টিক (lime), নিচে লাল টিক (#f88)। সবুজ+লাল = মোট টিক।
// নিয়ম (শেষ ৩ শেষ-হওয়া, একটানা ক্যান্ডেল, প্রতিটায় টিক >=30):
//  UP-INC: সবুজ টিক বাড়ছে (g1<g2<g3) + অন্তত ২ সবুজ ক্যান্ডেল -> UP
//  DOWN-INC: লাল টিক বাড়ছে + অন্তত ২ লাল -> DOWN
//  UP-DEC: লাল টিক কমছে + অন্তত ২ সবুজ -> UP
//  DOWN-DEC: সবুজ টিক কমছে + অন্তত ২ লাল -> DOWN
//  দুই দিক একসঙ্গে মিললে WAIT। উদাহরণ: 30/52, 35/45, 44/40 -> UP (দুটো UP প্যাটার্নই)
// অতীত = লোড হওয়া পুরনো ক্যান্ডেলের ব্যাকটেস্ট (in-sample, প্রমাণ নয়)।
// লাইভ = এই কোড চালুর পর থেকে সিগনালের আসল ফল (localStorage, পেয়ার অনুযায়ী)।
// Doji জয় নয়, আলাদা গোনা। 80% পেআউটে ব্রেক-ইভেন 55.6%। ডেমো টেস্টের জন্য।
// আগের SG স্কোর হেডার বাদ — জায়গাটা এখন এই স্ট্র্যাটেজির।
(()=>{try{
let{max:A,min:Z,abs:B,floor:F}=Math,D=document,W=innerWidth*.96-10|0,H=innerHeight*.55-34|0,d=D.createElement('div');
D.getElementById('qcp')?.remove();d.id='qcp';
d.style.cssText='position:fixed;top:8px;left:4px;z-index:99999;background:#000;color:#fff;border:1px solid lime;font:11px monospace;touch-action:none;width:'+(W+2)+'px';
d.innerHTML='<b id=qi style="font-size:15px">qtick</b><span id=qt style=float:right;color:#ff0>--</span><button id=qx style=float:right>x</button><button id=qr style=float:right>R</button><div id=qs style="font-size:12px;color:#ff0"></div><div id=qd style="font-size:10px;color:#bbb;line-height:1.35"></div><canvas id=qc width='+W+' height='+H+' style=display:block>';
D.body.append(d);
let c=d.children,I=c[0],T=c[1],ST=c[4],DT=c[5],x=c[6].getContext('2d'),S,Y,L=[],j,K='',n=0,R,CM=0,PR='',
E=s=>I.textContent=s,V=setInterval(U,500);
c[2].onclick=()=>{clearInterval(V);d.remove()};
c[3].onclick=()=>{if(PR&&confirm('LIVE হিসাব মুছে নতুন করে শুরু করবে?')){localStorage.setItem('qtick3:'+PR,JSON.stringify({s:CM,l:[]}));U()}};
d.ontouchstart=e=>{let t=e.touches[0],r=d.getBoundingClientRect();if(e.target.id!='qx'&&e.target.id!='qr')R=[t.clientX-r.left,t.clientY-r.top]};
d.ontouchmove=e=>{if(R){let t=e.touches[0];d.style.left=t.clientX-R[0]+'px';d.style.top=t.clientY-R[1]+'px';e.preventDefault()}};
d.ontouchend=()=>R=0;
function G(){let r=D.querySelector('#graph');if(!r)return;for(let e of[r,...r.querySelectorAll('*')])for(let k of Object.keys(e))if(k.startsWith('__react'))for(let f=e[k];f;f=f.return){Y=f.memoizedProps?.symbol||Y;for(let h=f.memoizedState;h;h=h.next){let v=h.memoizedState,s=v?.[1]?.[0];if(s?.getState)return s;if(v?.getState)return v}}}
// pattern on 3 candles -> {dir:1|-1|0, pats:[names]} ; dir 0 = none/conflict
function PA(a,b,c){
 if(b.time-a.time!=60||c.time-b.time!=60||a.n<30||b.n<30||c.n<30)return{dir:0,pats:[]};
 let gr=[a,b,c].filter(k=>k.c>k.o).length,rd=[a,b,c].filter(k=>k.c<k.o).length,p=[];
 if(a.g<b.g&&b.g<c.g&&gr>=2)p.push(['UP-INC',1]);
 if(a.r<b.r&&b.r<c.r&&rd>=2)p.push(['DOWN-INC',-1]);
 if(a.r>b.r&&b.r>c.r&&gr>=2)p.push(['UP-DEC',1]);
 if(a.g>b.g&&b.g>c.g&&rd>=2)p.push(['DOWN-DEC',-1]);
 let up=p.some(k=>k[1]>0),dn=p.some(k=>k[1]<0);
 return{dir:up&&dn?0:up?1:dn?-1:0,pats:p,conf:up&&dn};
}
let pc=(w,t)=>t?Math.round(w/t*100)+'%':'-';
function U(){try{
 if(++n%4<1||!S)S=G()||S;if(!S)return E('NO STORE');
 let t=S.getState(),g=t.chartSettings.chartById.graph,m=Y||g.symbol,h=g.historyPoints,q=t.quotes.quoteBySymbol[m];
 if(!m||!h||!q)return E('NO DATA');
 if(j!=m){j=m;L=[];K=''}PR=m;
 let a=q.time>1e11?q.time/1000:+q.time,f=60-(a%60|0),k=a+'_'+q.price,O={},e={};
 CM=F(a/60)*60;
 T.textContent='0:'+(f<10?'0':'')+f;
 if(k!=K){K=k;L.push({time:a,value:+q.price})}
 h.concat(L).forEach(p=>{let t=p.time>1e11?p.time/1000:+p.time,v=+p.value;
  if(!isFinite(t+v)||v<=0||e[t+'_'+v])return;e[t+'_'+v]=1;
  let k=F(t/60)*60,c=O[k]||(O[k]={time:k,o:v,h:v,l:v,c:v,n:0,p:[],g:0,r:0});
  c.h=A(c.h,v);c.l=Z(c.l,v);c.n++;c.p.push([t,v])});
 let b=Object.values(O).sort((a,c)=>a.time-c.time);
 // sort ticks, real open/close, then open = previous close, tick colours carried across candles
 let p,z=1;
 b.forEach((c,i)=>{c.p.sort((a,b)=>a[0]-b[0]);c.c=c.p[c.p.length-1][1];
  c.o=i?b[i-1].c:c.p[0][1];c.h=A(c.h,c.o,c.c);c.l=Z(c.l,c.o,c.c);
  c.p.forEach(q=>{let v=q[1];if(p!=null)v>p?z=1:v<p&&(z=0);z?c.g++:c.r++;p=v})});
 let done=b.filter(c=>c.time<CM),last3=done.slice(-3);
 // ---- backtest on all loaded ----
 let bt={w:0,l:0,d:0},ts={w:0,t:0},pp={};
 ['UP-INC','DOWN-INC','UP-DEC','DOWN-DEC'].forEach(s=>pp[s]={w:0,t:0});
 for(let i=2;i<done.length-1;i++){
  let r=PA(done[i-2],done[i-1],done[i]),nx=done[i+1];
  if(!r.dir||nx.time-done[i].time!=60)continue;
  let res=nx.c==nx.o?0:((nx.c>nx.o)==(r.dir>0)?1:-1);
  res>0?bt.w++:res<0?bt.l++:bt.d++;
  r.pats.forEach(s=>{pp[s[0]].t++;if(res>0)pp[s[0]].w++});
  if(r.dir>0?done[i-2].c<done[i-2].o:done[i-2].c>done[i-2].o){ts.t++;if(res>0)ts.w++}
 }
 let btT=bt.w+bt.l+bt.d;
 // ---- current signal + live log ----
 let sig=last3.length==3?PA(last3[0],last3[1],last3[2]):{dir:0,pats:[]};
 if(last3.length&&last3[2].time+60!=CM)sig={dir:0,pats:[]};
 let key='qtick3:'+m,db;
 try{db=JSON.parse(localStorage.getItem(key))}catch(_){}
 if(!db||!db.l){db={s:CM,l:[]};localStorage.setItem(key,JSON.stringify(db))}
 let dirty=0;
 if(sig.dir&&CM>=db.s&&!db.l.some(s=>s.t==CM)){
  db.l.push({t:CM,dir:sig.dir,p:sig.pats.map(s=>s[0]).join('+'),
   g:last3.map(c=>c.g),r:last3.map(c=>c.r),o:null});dirty=1}
 db.l.forEach(s=>{if(s.o==null&&s.t<CM){let cd=b.find(c=>c.time==s.t);
  if(cd){s.o=cd.c==cd.o?0:((cd.c>cd.o)==(s.dir>0)?1:-1);dirty=1}}});
 if(dirty)localStorage.setItem(key,JSON.stringify(db));
 let lw=db.l.filter(s=>s.o>0).length,ll=db.l.filter(s=>s.o<0).length,
     ld=db.l.filter(s=>s.o==0).length,lt=lw+ll+ld,pend=db.l.length-lt;
 // ---- header ----
 let nums=last3.length==3?' G '+last3.map(c=>c.g).join('/')+' R '+last3.map(c=>c.r).join('/'):'';
 E((sig.dir>0?'UP ↑':sig.dir<0?'DOWN ↓':sig.conf?'WAIT (দুই দিক)':'WAIT')+
   (sig.pats.length?' '+sig.pats.map(s=>s[0]).join('+'):'')+nums);
 I.style.color=sig.dir>0?'lime':sig.dir<0?'#f88':'#fff';
 ST.textContent='অতীত '+bt.w+'/'+btT+' '+pc(bt.w,btT)+' · লাইভ '+lw+'/'+lt+' '+pc(lw,lt)+
  ' (হার '+ll+(ld?' doji '+ld:'')+(pend?' চলছে '+pend:'')+')';
 DT.textContent=Object.keys(pp).map(s=>s+' '+pp[s].w+'/'+pp[s].t+' '+pc(pp[s].w,pp[s].t)).join(' · ')+
  ' · ট্রেন্ড-শুরু '+ts.w+'/'+ts.t+' '+pc(ts.w,ts.t)+
  ' | ক্যান্ডেল '+done.filter(c=>c.n>=30).length+' · ব্রেক-ইভেন 55.6% (80% পেআউট)'+
  (btT<30?' · অতীতের নমুনা কম':'')+' · অতীত প্রমাণ নয়, ডেমো';
 // ---- chart (as before) ----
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
