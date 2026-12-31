// CYCLE.js — SMA20 + Reverse Color Signal + 1-Step MTG
// Minimal UI: WIN RATE, MTG, Candle Chart, Right-side Timer
// Original candle / MA / price calculation preserved.
// Signal: RED candle + GREEN MA => RED next candle
//         GREEN candle + RED MA => GREEN next candle

(()=>{try{
const D=document,F=Math.floor,A=Math.max,Z=Math.min;
[
'qcycle','qcyclemin','qrsi','qrsimin','qrej','qrejmin',
'qopp','qoppmin','q15','q15min','qsh1','qsh1min',
'qsp','qtm','qspmin','qtmmin'
].forEach(i=>D.getElementById(i)?.remove());

let d=D.createElement('div');
d.id='qcycle';
d.style.cssText=
'position:fixed;top:8px;left:4px;z-index:99999;'+
'background:#000;color:#fff;border:2px solid #4fc3f7;'+
'border-radius:10px;font:14px Arial;touch-action:none;'+
'width:94vw;max-width:440px;padding:7px;box-sizing:border-box;'+
'user-select:none;-webkit-user-select:none';

d.innerHTML=
'<div style="display:flex;justify-content:space-between;align-items:center;gap:5px">'+
'<span><button id=qba>AUTO</button> <button id=qb1>1m</button> <button id=qb5>5m</button></span>'+
'<button id=qreset>↻</button>'+
'</div>'+
'<div style="display:flex;justify-content:space-between;align-items:center;margin:8px 2px 5px">'+
'<div id=qbig style="font-size:43px;font-weight:bold;color:#ffeb3b">—</div>'+
'<div id=qtimer style="font-size:31px;font-weight:bold;color:#4fc3f7;text-align:right">00:00</div>'+
'</div>'+
'<canvas id=qcanvas width=760 height=340 style="width:100%;height:170px;background:#000;display:block"></canvas>'+
'<div id=qcount style="display:flex;justify-content:space-around;align-items:center;'+
'font-size:27px;font-weight:bold;margin-top:8px;padding:5px 0;color:#fff">'+
'<span id=qwin>0%</span>'+
'<span id=qmtg>0.00</span>'+
'</div>';

D.body.appendChild(d);

let el=id=>D.getElementById(id),
BIG=el('qbig'),TIMER=el('qtimer'),
WIN=el('qwin'),MTG=el('qmtg');

[el('qba'),el('qb1'),el('qb5'),el('qreset')].forEach(b=>{
 b.style.cssText=
 'font-size:12px;padding:4px 8px;border-radius:6px;'+
 'border:1px solid #888;background:#222;color:#fff';
});

let minB=D.createElement('div');
minB.id='qcyclemin';
minB.textContent='•';
minB.style.cssText=
'position:fixed;top:8px;right:8px;z-index:99999;'+
'width:54px;height:54px;border-radius:50%;background:#333;'+
'color:#fff;font:bold 20px Arial;display:none;'+
'align-items:center;justify-content:center;touch-action:none;'+
'user-select:none;-webkit-user-select:none';

D.body.appendChild(minB);

let S=null,Y='',PF=0,MAN=0,TF=60,SYM='',NOW=0,LASTA=0,REALQ=0,K='';

let DBS={},SESS={},CURC={60:null,300:null},
LASTCOL={60:[],300:[]},DATA={},DATACAP=2000;

// Separate new statistics from old continuation/reversal records.
function key(m,tf){
 return 'qcycle-ma-v2:'+(tf==300?'5m:':'1m:')+m;
}

function newCounter(){
 return{w:0,t:0,seq:'',excl:0};
}

function newLog(){
 return{
  cont:newCounter(),
  signals:0,
  pending:null,
  last:null,
  values:[],
  skipped:0
 };
}

function loadDB(m,tf){
 let ck=tf+':'+m;
 if(DBS[ck])return DBS[ck];

 let db;
 try{db=JSON.parse(localStorage.getItem(key(m,tf)))}catch(_){}

 if(!db||!db.cont||!Array.isArray(db.cont.seq)){
  db=newLog();
  try{localStorage.setItem(key(m,tf),JSON.stringify(db))}catch(_){}
 }

 if(!Array.isArray(db.values))db.values=[];
 DBS[ck]=db;
 return db;
}

function saveDB(m,tf){
 try{
  localStorage.setItem(key(m,tf),JSON.stringify(DBS[tf+':'+m]));
 }catch(_){}
}

function addC(c,r){
 if(r===0){c.excl++;return}
 c.t++;
 c.seq+=r>0?'W':'L';
 if(c.seq.length>600)c.seq=c.seq.slice(-600);
 if(r>0)c.w++;
}

function money1(seq){
 let flat=0,mtg=0,stake=1;

 for(let ch of seq||[]){
  if(ch==='W'){
   flat+=0.9;
   mtg+=stake*0.9;
   stake=1;
  }else if(ch==='L'){
   flat-=1;
   mtg-=stake;
   stake=stake===1?2:1;
  }
 }
 return{
  flat,
  mtg,
  pending:!!seq&&seq.endsWith('L')
 };
}

function sign(v){
 return v>0?1:v<0?-1:0;
}

function fmtP(v){
 return v==null||!isFinite(v)?'—':String(+v);
}

function fmtDist(v){
 return v==null||!isFinite(v)?'—':
 (v>0?'+':'')+v.toFixed(3)+'%';
}

function fmtMA(v){
 return v==null||!isFinite(v)?'—':String(+v.toFixed(6));
}

function sideOf(ma){
 return ma?sign(ma.dist):0;
}

function colWord(c){
 return c>0?'green':c<0?'red':'doji';
}

function dataKey(m){
 return 'q15data:'+m;
}

function loadData(m){
 if(DATA[m])return DATA[m];
 let a;
 try{a=JSON.parse(localStorage.getItem(dataKey(m)))}catch(_){}
 if(!Array.isArray(a))a=[];
 DATA[m]=a;
 return a;
}

function saveData(m){
 try{localStorage.setItem(dataKey(m),JSON.stringify(DATA[m]||[]))}catch(_){}
}

// Original q15data collector preserved.
function collectorAdd(m,cur,close,closeCol){
 let seq=(cur.sec||[]).map(x=>x||'.').join('');
 let g=0,r=0,dj=0,un=0,changes=0,prev='';

 for(let ch of seq){
  if(ch==='G')g++;
  else if(ch==='R')r++;
  else if(ch==='D')dj++;
  else un++;

  if(ch==='G'||ch==='R'){
   if(prev&&prev!==ch)changes++;
   prev=ch;
  }
 }

 let seen=seq.replace(/[.D]/g,'');
 let rec={
  t:cur.ct,pair:m,
  green:g,red:r,doji:dj,unknown:un,
  sampled:60-un,changes,
  first:seen?colWord(seen[0]==='G'?1:-1):'doji',
  last:seen?colWord(seen[seen.length-1]==='G'?1:-1):'doji',
  final:colWord(closeCol),next:null,
  open:cur.open,close,seq
 };

 let a=loadData(m);
 let prevRec=a[a.length-1];

 if(prevRec&&prevRec.t===cur.ct-60&&prevRec.next==null)
  prevRec.next=rec.final;

 if(prevRec&&prevRec.t===cur.ct)
  a[a.length-1]=rec;
 else a.push(rec);

 if(a.length>DATACAP)a.splice(0,a.length-DATACAP);
 saveData(m);
 return rec;
}

function candlesFrom(points,tf){
 let by={};

 points.forEach(p=>{
  let t=p.time>1e11?p.time/1000:+p.time;
  let v=+p.value;

  if(!isFinite(t+v)||v<=0)return;

  let kk=F(t/tf)*tf;
  let c=by[kk]||(by[kk]={
   time:kk,o:v,c:v,h:v,l:v,ot:t,ct2:t
  });

  if(t<c.ot){c.ot=t;c.o=v}
  if(t>=c.ct2){c.ct2=t;c.c=v}
  if(v>c.h)c.h=v;
  if(v<c.l)c.l=v;
 });

 return by;
}

// Original SMA20 calculation preserved.
function maValue(closes){
 if(!closes||closes.length<20)return null;

 let a=closes.slice(-20),ma=0;
 for(let v of a)ma+=v;
 ma/=20;

 let price=a[a.length-1],dist=price-ma;

 if(!isFinite(ma+dist)||ma<=0)return null;

 return{
  ma,
  price,
  dist,
  distPct:dist/ma*100
 };
}

function sampleList(samples){
 return(samples||[]).filter(v=>v!=null&&isFinite(v));
}

function intraMA(samples){
 let a=sampleList(samples);
 if(a.length<20)return null;
 return maValue(a);
}

// Main candle processing.
function processTF(m,tf,estNow,price,points){
 let ct=F(estNow/tf)*tf;
 let age=estNow-ct;
 let db=loadDB(m,tf);
 let by=candlesFrom(points,tf);
 let cur=CURC[tf];

 if(!cur||cur.ct!==ct){

  if(cur&&cur.ct<ct){

   let c=by[cur.ct];
   let close=c?c.c:cur.lastPrice;
   let closeCol=sign(close-cur.open);

   if(tf===60&&cur.full)
    collectorAdd(m,cur,close,closeCol);

   LASTCOL[tf].push(closeCol);
   if(LASTCOL[tf].length>4)LASTCOL[tf].shift();

   // Judge previous signal using the completed next candle.
   if(db.pending&&db.pending.ct===cur.ct-tf){

    let p=db.pending;
    let prediction=p.side;

    let r=closeCol===0?0:
     (closeCol===prediction?1:-1);

    addC(db.cont,r);

    db.last={
     ct:p.ct,
     prediction,
     nextCol:closeCol
    };

    let ve=db.values.find(x=>x.ct===p.ct);
    if(ve)ve.nextCol=closeCol;

    db.pending=null;
    saveDB(m,tf);

   }else if(db.pending&&db.pending.ct<cur.ct-tf){

    db.pending=null;
    saveDB(m,tf);
   }

   // Original candle MA calculation preserved.
   if(cur.full){

    let n=sampleList(cur.samples).length;
    let ma=intraMA(cur.samples);

    if(ma!=null&&n>=Math.ceil(tf*0.8)){

     let side=sideOf(ma);

     db.values.push({
      ct:cur.ct,
      ma:ma.ma,
      distPct:ma.distPct,
      side,
      col:closeCol,
      nextCol:null,
      samples:n,
      o:cur.open,
      c:close,
      h:cur.hi,
      l:cur.lo
     });

     if(db.values.length>200)
      db.values=db.values.slice(-200);

     // NEW REVERSE COLOR SIGNAL:
     // Red candle + positive MA distance = predict RED.
     // Green candle + negative MA distance = predict GREEN.
     if(side!==0&&closeCol!==0&&closeCol===-side){

      db.pending={
       ct:cur.ct,
       ma:ma.ma,
       distPct:ma.distPct,
       side:closeCol,
       samples:n
      };

      db.signals++;
     }

     saveDB(m,tf);

    }else{
     db.skipped++;
     saveDB(m,tf);
    }
   }
  }

  let c=by[ct];
  let open=c?c.o:price;
  let full=ct>=(SESS[tf]||0)&&age<=tf*0.1;

  cur=CURC[tf]={
   ct,
   open,
   hi:price,
   lo:price,
   full,
   lastPrice:price,
   sec:Array(60).fill(''),
   samples:Array(tf).fill(null)
  };
 }

 cur.lastPrice=price;
 if(price>cur.hi)cur.hi=price;
 if(price<cur.lo)cur.lo=price;

 let col=sign(price-cur.open);

 if(cur.full){

  let idx=Z(59,A(0,F(age/tf*60)));
  cur.sec[idx]=col>0?'G':col<0?'R':'D';

  // Original per-second price sample preserved.
  cur.samples[Z(tf-1,A(0,F(age)))]=price;
 }

 let liveMA=cur.full?intraMA(cur.samples):null;
 let sampleCount=sampleList(cur.samples).length;

 return{
  cur,age,col,db,now:estNow,liveMA,price,
  lastMAs:db.values.slice(-10).reverse(),
  sampleCount
 };
}

// Timeframe detection preserved.
function parseTF(v){
 if(v==null)return 0;

 if(typeof v==='number'){
  if(v===60||v===1)return 60;
  if(v===300||v===5)return 300;
  return 0;
 }

 let s=String(v).trim().toLowerCase();

 if(['60','1','1m','m1','1min','60s'].includes(s))return 60;
 if(['300','5','5m','m5','5min','300s'].includes(s))return 300;

 return 0;
}

function findTF(o,depth){
 if(!o||typeof o!=='object'||depth<0)return 0;

 for(let k of Object.keys(o)){
  if(/period|interval|timeframe|time_frame|resolution|candle/i.test(k)){
   let v=parseTF(o[k]);
   if(v)return v;

   if(o[k]&&typeof o[k]==='object'){
    v=findTF(o[k],depth-1);
    if(v)return v;
   }
  }
 }

 if(depth>0){
  for(let k of Object.keys(o)){
   if(o[k]&&typeof o[k]==='object'&&!Array.isArray(o[k])){
    let v=findTF(o[k],depth-1);
    if(v)return v;
   }
  }
 }

 return 0;
}

function G(){
 let r=D.querySelector('#graph');
 if(!r)return;

 for(let e of[r,...r.querySelectorAll('*')]){
  for(let k of Object.keys(e)){
   if(k.startsWith('__react')){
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
  }
 }
}

function E(){
 BIG.textContent='—';
 BIG.style.color='#f44';
 TIMER.textContent='--:--';
 WIN.textContent='0%';
 MTG.textContent='0.00';
}

// Original candle drawing and MA value printing preserved.
function drawCandles(st){
 let cv=el('qcanvas');
 if(!cv||!cv.getContext)return;

 let x=cv.getContext('2d'),W=cv.width,H=cv.height;

 x.fillStyle='#000';
 x.fillRect(0,0,W,H);

 let vals=st.db.values.slice(-11).map(v=>({
  o:v.o,c:v.c,h:v.h,l:v.l,
  distPct:v.distPct,side:v.side
 }));

 vals.push({
  o:st.cur.open,
  c:st.price,
  h:st.cur.hi,
  l:st.cur.lo,
  distPct:st.liveMA?st.liveMA.distPct:null,
  side:st.liveMA?sideOf(st.liveMA):0,
  live:1
 });

 vals=vals.filter(v=>isFinite(v.o)&&isFinite(v.c));
 if(!vals.length)return;

 let hi=Math.max(...vals.map(v=>v.h??Math.max(v.o,v.c)));
 let lo=Math.min(...vals.map(v=>v.l??Math.min(v.o,v.c)));

 let pad=(hi-lo)*0.15||hi*0.001||1;
 hi+=pad;
 lo-=pad;

 let cw=W/12,bw=cw*0.55,top=34,bot=H-34;
 let Y=v=>top+(hi-v)/(hi-lo)*(bot-top);

 x.font='bold 21px Arial';
 x.textAlign='center';

 vals.forEach((v,i)=>{
  let cx=cw*i+cw/2;
  let up=v.c>=v.o;
  let col=up?'#0c6':'#e33';

  x.strokeStyle=col;
  x.lineWidth=3;
  x.beginPath();
  x.moveTo(cx,Y(v.h??Math.max(v.o,v.c)));
  x.lineTo(cx,Y(v.l??Math.min(v.o,v.c)));
  x.stroke();

  let y1=Y(Math.max(v.o,v.c));
  let y2=Y(Math.min(v.o,v.c));

  x.fillStyle=col;
  x.fillRect(cx-bw/2,y1,bw,Math.max(5,y2-y1));

  if(v.distPct!=null&&isFinite(v.distPct)){
   x.fillStyle=v.side>0?'#0f0':
    v.side<0?'#f66':'#ffeb3b';

   x.font='bold 17px Arial';

   let ty=up?Math.min(H-6,y2+26):Math.max(24,y1-10);

   x.fillText(
    (v.side>0?'▲':v.side<0?'▼':'=')+
    fmtDist(v.distPct),
    cx,ty
   );

   x.font='bold 21px Arial';
  }

  if(v.live){
   x.fillStyle='#4fc3f7';
   x.fillText('LIVE',cx,24);
  }
 });
}

// Minimal UI rendering.
function render(m,tf,price,st){
 let db=st.db;
 let remain=Math.max(0,Math.ceil(tf-st.age));

 let mm=F(remain/60);
 let ss=remain%60;

 TIMER.textContent=
  String(mm).padStart(2,'0')+':'+
  String(ss).padStart(2,'0');

 // Signal arrow.
 if(db.pending){
  let up=db.pending.side>0;
  BIG.textContent=up?'↑':'↓';
  BIG.style.color=up?'#0f0':'#f44';
 }else{
  BIG.textContent='—';
  BIG.style.color='#ffeb3b';
 }

 // WIN RATE numeric only.
 let rate=db.cont.t?
  Math.round(db.cont.w/db.cont.t*100):0;

 WIN.textContent=rate+'%';

 // MTG numeric only.
 let mo=money1(db.cont.seq);
 MTG.textContent=
  (mo.mtg>0?'+':'')+mo.mtg.toFixed(2);

 MTG.style.color=mo.mtg>=0?'#0f0':'#f44';

 drawCandles(st);
}

function processQuote(m,a,price,history){
 NOW=a;

 if(SYM!==m){
  SYM=m;
  K='';
  LASTA=0;
  SESS={};
  CURC={60:null,300:null};
  LASTCOL={60:[],300:[]};
 }

 if(!SESS[60]){
  SESS[60]=F(a/60)*60+60;
  SESS[300]=F(a/300)*300+300;
 }

 let k=a+'_'+price;

 if(k!==K&&a>=LASTA){
  K=k;
  LASTA=a;
  REALQ=Date.now()/1000;

  // Original price history collection preserved.
  // Only the newest samples are needed for candle creation.
  L.push({time:a,value:price});
  if(L.length>20000)L=L.slice(-10000);
 }

 let estNow=a+A(0,Z(5,
  Date.now()/1000-(REALQ||Date.now()/1000)
 ));

 let points=(history||[]).concat(L);
 let st=null;

 [60,300].forEach(f=>{
  let r=processTF(m,f,estNow,price,points);
  if(f===TF)st=r;
 });

 if(st)render(m,TF,price,st);
}

let L=[];
let n=0;

function U(){
 try{
  if(++n%4<1||!S)S=G()||S;
  if(!S)return E();

  let t=S.getState();
  let g=t.chartSettings.chartById.graph;
  let m=Y||g.symbol;
  let h=g.historyPoints;
  let q=t.quotes.quoteBySymbol[m];

  if(!m||!h||!q)return E();

  TF=MAN||findTF(g,2)||findTF(t.chartSettings,2)||PF||60;

  let a=q.time>1e11?q.time/1000:+q.time;
  let price=+q.price;

  if(!isFinite(a+price)||price<=0)return E();

  processQuote(m,a,price,h);

 }catch(e){
  E();
 }
}

// Controls.
el('qba').onclick=()=>{
 MAN=0;
 U();
};

el('qb1').onclick=()=>{
 MAN=60;
 TF=60;
 U();
};

el('qb5').onclick=()=>{
 MAN=300;
 TF=300;
 U();
};

el('qreset').onclick=()=>{
 if(!confirm('RESET?'))return;

 DBS[TF+':'+SYM]=newLog();
 saveDB(SYM,TF);

 if(CURC[TF])CURC[TF].full=0;

 U();
};

// Drag and minimize.
function clampPanel(x,y,w,h){
 return{
  x:A(-w+60,Z(innerWidth-60,x)),
  y:A(-h+46,Z(innerHeight-46,y))
 };
}

function makeDrag(elm,onTap){
 let sx=0,sy=0,ox=0,oy=0,drag=0,moved=0;

 elm.addEventListener('pointerdown',e=>{
  if(e.target.closest&&e.target.closest('button'))return;

  drag=1;
  moved=0;
  sx=e.clientX;
  sy=e.clientY;

  let r=elm.getBoundingClientRect();
  ox=r.left;
  oy=r.top;

  try{elm.setPointerCapture(e.pointerId)}catch(_){}
 });

 elm.addEventListener('pointermove',e=>{
  if(!drag)return;

  let dx=e.clientX-sx,dy=e.clientY-sy;

  if(Math.abs(dx)+Math.abs(dy)>6)moved=1;
  if(!moved)return;

  let r=elm.getBoundingClientRect();
  let p=clampPanel(ox+dx,oy+dy,r.width,r.height);

  elm.style.left=p.x+'px';
  elm.style.top=p.y+'px';
  elm.style.right='auto';

  try{
   localStorage.setItem('qcyclepos:'+elm.id,JSON.stringify(p));
  }catch(_){}
 });

 elm.addEventListener('pointerup',()=>{
  drag=0;
  if(!moved&&onTap)onTap();
 });

 elm.addEventListener('pointercancel',()=>{drag=0});

 try{
  let p=JSON.parse(localStorage.getItem('qcyclepos:'+elm.id));
  if(p){
   elm.style.left=p.x+'px';
   elm.style.top=p.y+'px';
   elm.style.right='auto';
  }
 }catch(_){}
}

makeDrag(d,null);

makeDrag(minB,()=>{
 minB.style.display='none';
 d.style.display='block';
});

el('qreset').title='RESET';

let minimize=D.createElement('button');
minimize.textContent='—';
minimize.style.cssText=
'position:absolute;right:6px;top:6px;opacity:0;'+
'pointer-events:none';

el('qba').title='AUTO';
el('qb1').title='1m';
el('qb5').title='5m';

U();
setInterval(U,500);

window.__qcycle={
 processQuote,
 money1,
 maValue,
 intraMA,
 getData:m=>loadData(m),
 getDB:(m,tf)=>loadDB(m,tf),
 setTF:tf=>{TF=tf;MAN=tf},
 getCur:tf=>CURC[tf]
};

}catch(e){
 try{
  let x=document.createElement('div');
  x.id='qcycle';
  x.style.cssText=
   'position:fixed;top:8px;left:4px;z-index:99999;'+
   'background:#300;color:#fff;border:2px solid red;'+
   'border-radius:10px;font:16px Arial;padding:12px';
  x.textContent='CYCLE ERROR';
  document.body.appendChild(x);
 }catch(_){}
}})();
