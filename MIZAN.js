javascript:(()=>{
'use strict';

let old=document.getElementById('qcp');
if(old)old.remove();

const W=Math.max(280,Math.min(innerWidth*.8-16,650))|0;
const H=Math.max(220,Math.min(innerHeight*.58,420))|0;
const d=document.createElement('div');
d.id='qcp';
d.style.cssText='position:fixed;top:8px;left:8px;z-index:2147483647;background:rgba(0,0,0,.88);color:#fff;border:1px solid lime;font:11px monospace;touch-action:none;border-radius:5px;overflow:hidden;box-shadow:0 2px 14px #0008';

d.innerHTML='<div id="qh" style="padding:5px 7px;background:#151515;min-height:17px"><b id="qi">MIZAN POWER LINE V1.0</b><span id="qt" style="float:right;color:yellow;margin-right:8px">--</span><button id="qx" style="float:right;background:#333;color:white;border:0">×</button></div><canvas id="qc" width="'+W+'" height="'+H+'" style="display:block;max-width:100%"></canvas><div id="qf" style="padding:4px 7px;color:#aaa">WAITING FOR CHART DATA</div>';

document.body.append(d);

const I=document.getElementById('qi');
const T=document.getElementById('qt');
const F=document.getElementById('qf');
const C=document.getElementById('qc');
const x=C.getContext('2d');

let S=null,sym=null,lastSym='',live=[],lastTick='',count=0,drag=null;
let IV=setInterval(up,500);

document.getElementById('qx').onclick=()=>{
clearInterval(IV);
d.remove();
};

const head=document.getElementById('qh');

head.addEventListener('pointerdown',e=>{
if(e.target.id==='qx')return;
drag={x:e.clientX-d.offsetLeft,y:e.clientY-d.offsetTop};
head.setPointerCapture(e.pointerId);
});

head.addEventListener('pointermove',e=>{
if(!drag)return;
d.style.left=Math.max(0,e.clientX-drag.x)+'px';
d.style.top=Math.max(0,e.clientY-drag.y)+'px';
});

head.addEventListener('pointerup',()=>drag=null);
head.addEventListener('pointercancel',()=>drag=null);

function fs(){
let r=document.querySelector('#graph');
if(!r)return;

for(let e of[r,...r.querySelectorAll('*')]){
for(let k of Object.keys(e)){
if(!k.startsWith('__react'))continue;

for(let f=e[k];f;f=f.return){
if(f.memoizedProps&&f.memoizedProps.symbol)
sym=f.memoizedProps.symbol;

for(let h=f.memoizedState;h;h=h.next){
let v=h.memoizedState;
let s=v&&v[1]&&v[1][0];

if(s&&s.getState)return s;
if(v&&v.getState)return v;
}
}
}
}
}

function SG(cds){
if(cds.length<15)return 0;

let cl=cds.map(c=>c.c);

let em=p=>{
let k=2/(p+1),v=cl[0];
for(let i=1;i<cl.length;i++)
v=cl[i]*k+v*(1-k);
return v;
};

let ar=cds.slice(-10).reduce((a,c)=>a+c.h-c.l,0)/Math.min(10,cds.length)||1;
let sep=(em(5)-em(13))/ar;
let sc=0;

if(Math.abs(sep)>.25)sc+=sep>0?2:-2;
sc+=cl.at(-1)>cl.at(-4)?1:-1;

let gn=0,ls2=0;

for(let i=cl.length-14;i<cl.length;i++){
let df=cl[i]-cl[i-1];
df>0?gn+=df:ls2-=df;
}

let rsi=ls2?100-100/(1+gn/ls2):100;

if(rsi>72)sc-=2;
else if(rsi<28)sc+=2;
else if(Math.abs(sep)>.25)sc+=rsi>55?1:rsi<45?-1:0;

let lc=cds.at(-1);
let lg=lc.c>=lc.o;
let st=0;

for(let i=cds.length-1;i>=0;i--){
if((cds[i].c>=cds[i].o)===lg)st++;
else break;
}

if(st>=4)sc+=lg?-2:2;
else if(Math.abs(lc.c-lc.o)/((lc.h-lc.l)||1)>.6)sc+=lg?1:-1;

let pn=cds.slice(-10).filter(c=>c.n>20);
let an=pn.reduce((a,c)=>a+c.n,0)/(pn.length||1);
let bd2=Math.abs(lc.c-lc.o)/((lc.h-lc.l)||1);

if(an&&lc.n>an*1.4){
if(bd2>.5)sc+=lg?1:-1;
else if(bd2<.3)sc=0;
}

return sc;
}

function getActiveLines(list){
let events=[];

for(let a=1;a<list.length;a++){
let pc=list[a-1],cc=list[a];
let pg=pc.c>=pc.o;
let cg=cc.c>=cc.o;

if(pg===cg)continue;

let level=pg?Math.max(pc.c,cc.o):Math.min(pc.c,cc.o);
let brokenAt=-1;

for(let b=a+1;b<list.length;b++){
let bodyHigh=Math.max(list[b].o,list[b].c);
let bodyLow=Math.min(list[b].o,list[b].c);

if(pg?bodyHigh>level:bodyLow<level){
brokenAt=b;
break;
}
}

if(brokenAt===-1){
events.push({
index:a,
level:level,
type:pg?'RESISTANCE':'SUPPORT'
});
}
}

return events.slice(-4);
}

function up(){
count++;

if(count%25===0)S=fs()||S;
if(!S)S=fs();

if(!S){
I.textContent='NO STORE';
F.textContent='Chart React Store not found';
return;
}

try{
let st=S.getState();
let g=st.chartSettings.chartById.graph;
let sm=sym||g.symbol;
let pts=g.historyPoints;
let q=st.quotes.quoteBySymbol[sm];

if(!sm||!pts||!q){
I.textContent='NO DATA';
F.textContent='Waiting for history / live quote';
return;
}

if(lastSym!==sm){
lastSym=sm;
live=[];
lastTick='';
}

let qt2=q.time>1e11?q.time/1000:+q.time;
let price=+q.price;

if(!isFinite(qt2+price)||price<=0)return;

let lf=60-(qt2%60|0);
T.textContent='0:'+(lf<10?'0':'')+lf;

let tk=qt2+'_'+price;

if(tk!==lastTick){
lastTick=tk;
live.push({time:qt2,value:price});
}

if(live.length>3000)live=live.slice(-2000);

let map={},seen={};

pts.concat(live).forEach(p=>{
let t=p.time>1e11?p.time/1000:+p.time;
let v=+p.value;

if(!isFinite(t+v)||v<=0)return;

let keyTick=t+'_'+v;
if(seen[keyTick])return;
seen[keyTick]=1;

let key=Math.floor(t/60)*60;
let c=map[key]||(map[key]={
time:key,o:v,h:v,l:v,c:v,n:0
});

c.h=Math.max(c.h,v);
c.l=Math.min(c.l,v);
c.c=v;
c.n++;
});

let list=Object.values(map)
.sort((a,b)=>a.time-b.time)
.slice(-30);

if(list.length<3){
I.textContent='COLLECTING DATA';
F.textContent='Candles: '+list.length;
return;
}

for(let i=1;i<list.length;i++){
list[i].o=list[i-1].c;
list[i].h=Math.max(list[i].h,list[i].o,list[i].c);
list[i].l=Math.min(list[i].l,list[i].o,list[i].c);
}

x.clearRect(0,0,W,H);

let hi=Math.max(...list.map(c=>c.h));
let lo=Math.min(...list.map(c=>c.l));

if(hi===lo){
hi+=.0001;
lo-=.0001;
}

let y=v=>34+(hi-v)/(hi-lo)*(H-80);
let sp=W/list.length;
let bw=Math.max(3,sp*.45);

let sc=SG(list.slice(0,-1));
let w=0,l=0;

for(let i=16;i<list.length-1;i++){
let s2=SG(list.slice(0,i));

if(Math.abs(s2)>=4){
if((s2>0)===(list[i].c>=list[i].o))w++;
else l++;
}
}

let th=w>l?3:4;
let signal=sc>=th?'UP':sc<=-th?'DOWN':'WAIT';

if(w+l>=4&&w<l)signal='WAIT';

I.textContent=signal+' '+(50+Math.min(Math.abs(sc),5)*5)+'% BT '+w+'-'+l;
I.style.color=signal==='UP'?'lime':signal==='DOWN'?'yellow':'white';

F.textContent='PAIR: '+sm+' | CANDLES: '+list.length+' | ACTIVE LINES: '+getActiveLines(list).length+' | BODY BREAK';

let lines=getActiveLines(list);

lines.forEach(line=>{
let a=line.index;
let level=line.level;

let resistance=line.type==='RESISTANCE';

x.beginPath();
x.strokeStyle=resistance?'#ff9b36':'#00e5ff';
x.lineWidth=1.5;
x.setLineDash([]);
x.moveTo(sp*(a-1)+sp/2,y(level));
x.lineTo(W,y(level));
x.stroke();
});

list.forEach((c,i)=>{
let cx=sp*i+sp/2;
let gr=c.c>=c.o;
let col=gr?'lime':'red';

x.strokeStyle=col;
x.fillStyle=col;
x.lineWidth=1;

x.beginPath();
x.moveTo(cx,y(c.h));
x.lineTo(cx,y(c.l));
x.stroke();

let tp=y(Math.max(c.o,c.c));
let bottom=y(Math.min(c.o,c.c));

x.fillRect(cx-bw/2,tp,bw,Math.max(2,bottom-tp));

x.font='9px monospace';
x.textAlign='center';
x.fillStyle=gr?'lime':'yellow';

let label=c.n>=100?(c.n/100).toFixed(2)+'M':c.n*10+'k';
let offset=i%3*11;

x.fillText(label,cx,gr?Math.max(10,tp-4-offset):Math.min(H-5,bottom+12+offset));
});

}catch(e){
I.textContent='DATA ERROR';
F.textContent=String(e.message||e);
}
}

up();

})();
