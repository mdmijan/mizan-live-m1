(function(){
'use strict';

const VERSION='1.0.0';
const ID='mizan-candle-power-ai';
const STYLE_ID=ID+'-style';
const PREFIX='MIZAN_CANDLE_POWER_V1_';
const MAX_CANDLES=3000;
const MAX_SAMPLES=2200;
const MIN_SAMPLES=35;
const K_NEIGHBORS=45;
const POLL_MS=2500;

const old=document.getElementById(ID);
if(old)old.remove();
const oldStyle=document.getElementById(STYLE_ID);
if(oldStyle)oldStyle.remove();

let timer=null;
let lastSignature='';
let currentPair='UNKNOWN';
let isMin=false;
let drag=null;
let lastCandles=[];

const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const num=v=>Number.isFinite(Number(v))?Number(v):0;
const median=a=>{
if(!a.length)return 1;
const b=a.slice().sort((x,y)=>x-y);
return b[Math.floor(b.length/2)]||1;
};
const fmt=(v,d=2)=>Number.isFinite(v)?v.toFixed(d):'--';
const nowMinute=()=>Math.floor(Date.now()/60000)*60;

function pairName(){
let candidates=[];
try{
const txt=(document.body?.innerText||'').slice(0,12000);
const m=txt.match(/\b[A-Z]{6}(?:_otc)?\b/g);
if(m)candidates.push(...m);
}catch(e){}
try{
for(const el of document.querySelectorAll('[class*=symbol],[class*=asset],[data-symbol]')){
const t=(el.getAttribute('data-symbol')||el.innerText||'').trim().toUpperCase();
if(/^[A-Z]{6}(?:_OTC)?$/.test(t))candidates.push(t);
}
}catch(e){}
const uniq=[...new Set(candidates)];
return uniq.find(x=>x.endsWith('_OTC'))||uniq[0]||'UNKNOWN';
}

function findHistory(){
const roots=[];
const graph=document.querySelector('#graph')||document.querySelector('[id*=graph]')||document.body;
const seen=new Set();
const queue=[graph];
let inspected=0;

while(queue.length&&inspected<550){
const el=queue.shift();
if(!el||seen.has(el))continue;
seen.add(el);
inspected++;
try{
for(const k of Object.keys(el)){
if(k.startsWith('__reactProps$')){
const p=el[k];
if(p)roots.push(p);
}
if(k.startsWith('__reactFiber$')||k.startsWith('__reactInternalInstance$')){
let f=el[k],guard=0;
while(f&&guard++<18){
if(f.memoizedProps)roots.push(f.memoizedProps);
if(f.pendingProps)roots.push(f.pendingProps);
if(f.stateNode)roots.push(f.stateNode);
f=f.return;
}
}
}
}catch(e){}
if(el.children){
for(let i=0;i<Math.min(el.children.length,30);i++)queue.push(el.children[i]);
}
}

let best=null;
let bestLen=0;

function scan(o,depth,visited){
if(!o||depth>5||typeof o!=='object'||visited.has(o))return;
visited.add(o);

if(Array.isArray(o)){
if(o.length>bestLen&&o.length>=30){
const p=o.slice(Math.max(0,o.length-4));
if(p.every(x=>x&&typeof x==='object'&&('time'in x||'timestamp'in x)&&('value'in x||'price'in x||'close'in x))){
best=o;
bestLen=o.length;
}
}
return;
}

for(const k of Object.keys(o).slice(0,100)){
let v;
try{v=o[k];}catch(e){continue;}
if(k==='initialPoints'||k==='historyPoints'||k==='points'||k==='data'){
scan(v,depth+1,visited);
}else if(depth<3&&v&&typeof v==='object'){
scan(v,depth+1,visited);
}
}
}

for(const r of roots)scan(r,0,new Set());
return best;
}

function pointTime(p){
let t=num(p.time??p.timestamp??p.t);
if(t>1e12)t/=1000;
return t;
}

function pointValue(p){
return num(p.value??p.price??p.close??p.y);
}

function makeCandles(points){
if(!Array.isArray(points)||points.length<20)return [];

const rows=[];
for(const p of points){
if(!p||typeof p!=='object')continue;
const t=pointTime(p);
const v=pointValue(p);
if(t>0&&v>0)rows.push({t,v});
}

rows.sort((a,b)=>a.t-b.t);
const map=new Map();

for(const p of rows){
const start=Math.floor(p.t/60)*60;
let c=map.get(start);
if(!c){
c={
time:start,
open:p.v,
high:p.v,
low:p.v,
close:p.v,
ticks:1
};
map.set(start,c);
}else{
c.high=Math.max(c.high,p.v);
c.low=Math.min(c.low,p.v);
c.close=p.v;
c.ticks++;
}
}

let out=[...map.values()].sort((a,b)=>a.time-b.time);
if(out.length>MAX_CANDLES)out=out.slice(-MAX_CANDLES);

// সর্বশেষ চলমান M1 ক্যান্ডেল বাদ
const current=nowMinute();
if(out.length&&out[out.length-1].time>=current)out.pop();

return out.filter(c=>
c.high>=Math.max(c.open,c.close)&&
c.low<=Math.min(c.open,c.close)&&
c.high>=c.low
);
}

function candlePower(c,prev){
const range=Math.max(c.high-c.low,1e-10);
const body=c.close-c.open;
const absBody=Math.abs(body);

const bodyRatio=clamp(absBody/range,0,1);
const upper=clamp((c.high-Math.max(c.open,c.close))/range,0,1);
const lower=clamp((Math.min(c.open,c.close)-c.low)/range,0,1);
const closeLoc=clamp((c.close-c.low)/range,0,1);

const base=prev&&prev.length?
median(prev.slice(-20).map(x=>Math.max(x.high-x.low,1e-10))):range;

const expansion=clamp(range/Math.max(base,1e-10),0,3);
const direction=body>0?1:body<0?-1:0;

const directionalClose=
direction===1?closeLoc:
direction===-1?1-closeLoc:.5;

const power=clamp(
100*(
.48*bodyRatio+
.22*expansion/3+
.30*Math.abs(directionalClose-.5)*2
),0,100);

return{
direction,
bodyRatio,
upper,
lower,
closeLoc,
expansion,
power,
signedPower:power*direction,
range,
body
};
}

function features(candles,end){
if(end<3)return null;

const c0=candles[end];
const c1=candles[end-1];
const c2=candles[end-2];
const c3=candles[end-3];

const p0=candlePower(c0,candles.slice(0,end));
const p1=candlePower(c1,candles.slice(0,end-1));
const p2=candlePower(c2,candles.slice(0,end-2));
const p3=candlePower(c3,candles.slice(0,end-3));

const avgDir=(p0.direction+p1.direction+p2.direction)/3;
const avgBody=(p0.bodyRatio+p1.bodyRatio+p2.bodyRatio)/3;
const avgExpansion=(p0.expansion+p1.expansion+p2.expansion)/3;
const consistency=Math.abs(p0.direction+p1.direction+p2.direction)/3;
const momentum=(p0.signedPower-p1.signedPower)/100;
const wickPressure=p0.lower-p0.upper;

return{
x:[
p0.direction*p0.bodyRatio,
p0.upper,
p0.lower,
p0.closeLoc*2-1,
p0.expansion/3,
avgDir,
avgBody,
avgExpansion/3,
consistency,
momentum,
wickPressure,
p1.direction*p1.bodyRatio
],
power:p0.power,
dir:p0.direction,
details:p0
};
}

function buildSamples(candles){
const samples=[];

for(let target=4;target<candles.length;target++){
const f=features(candles,target-1);
if(!f)continue;

const y=
candles[target].close>candles[target].open?1:
candles[target].close<candles[target].open?-1:0;

if(y!==0){
samples.push({
x:f.x,
y,
target:candles[target].time,
power:f.power
});
}
}
return samples.slice(-MAX_SAMPLES);
}

function predict(f,samples,excludeBefore){
const pool=samples.filter(s=>
excludeBefore==null||s.target<excludeBefore
);

if(pool.length<MIN_SAMPLES){
return{
signal:'WAIT',
confidence:0,
up:0,
down:0,
count:pool.length,
neighbors:[]
};
}

const near=pool.map(s=>{
let d=0;
for(let i=0;i<f.x.length;i++){
const z=f.x[i]-s.x[i];
d+=z*z;
}
d=Math.sqrt(d/f.x.length);
return{s,d,w:Math.exp(-2.1*d)};
}).filter(o=>o.d<1.05)
.sort((a,b)=>a.d-b.d)
.slice(0,K_NEIGHBORS);

if(near.length<MIN_SAMPLES){
return{
signal:'WAIT',
confidence:0,
up:0,
down:0,
count:near.length,
neighbors:near
};
}

let up=0,down=0,total=0;
for(const n of near){
const w=n.w;
total+=w;
if(n.s.y===1)up+=w;
else down+=w;
}

const prob=up/Math.max(total,1e-9);
const edge=Math.abs(prob-.5)*2;
const confidence=Math.round(edge*100);

const signal=
prob>=.565?'GREEN':
prob<=.435?'RED':'WAIT';

return{
signal,
confidence,
up:Math.round(up/total*100),
down:Math.round(down/total*100),
count:near.length,
neighbors:near
};
}

function walkForward(candles,samples){
const start=Math.max(45,candles.length-75);
let wins=0,loss=0,tests=0,correct=0,covered=0;

for(let target=start;target<candles.length;target++){
const f=features(candles,target-1);
if(!f)continue;

const p=predict(f,samples,candles[target].time);
if(p.signal==='WAIT')continue;

tests++;
covered++;

const actual=
candles[target].close>candles[target].open?'GREEN':'RED';

if(p.signal===actual){
wins++;
correct++;
}else{
loss++;
}
}

return{
wins,
loss,
tests,
accuracy:tests?correct/tests*100:0
};
}

function storageKey(pair){
return PREFIX+'PAIR_'+pair;
}

function readStore(pair){
try{
return JSON.parse(localStorage.getItem(storageKey(pair))||'{}')||{};
}catch(e){
return{};
}
}

function writeStore(pair,data){
try{
localStorage.setItem(storageKey(pair),JSON.stringify(data));
}catch(e){}
}

function resolvePending(pair,candles){
const s=readStore(pair);
if(!s.pending||!Array.isArray(candles))return s;

const c=candles.find(x=>x.time===s.pending.targetTime);
if(!c)return s;

const actual=
c.close>c.open?'GREEN':
c.close<c.open?'RED':'DRAW';

s.stats=s.stats||{win:0,loss:0,draw:0};

if(actual==='DRAW')s.stats.draw++;
else if(actual===s.pending.signal)s.stats.win++;
else s.stats.loss++;

s.lastResult={
actual,
predicted:s.pending.signal,
time:c.time
};

s.pending=null;
writeStore(pair,s);
return s;
}

function savePending(pair,pred,lastTime){
if(pred.signal==='WAIT')return;

const s=readStore(pair);
const targetTime=lastTime+60;

if(s.pending&&s.pending.targetTime===targetTime)return;

s.pending={
signal:pred.signal,
targetTime,
created:Date.now(),
confidence:pred.confidence
};

writeStore(pair,s);
}

function reportText(){
const s=readStore(currentPair);
const st=s.stats||{win:0,loss:0,draw:0};
const total=st.win+st.loss;

return[
'MIZAN CANDLE POWER AI V1.0',
'PAIR: '+currentPair,
'CANDLES: '+lastCandles.length,
'WIN: '+st.win,
'LOSS: '+st.loss,
'DRAW: '+st.draw,
'WIN RATE: '+(total?(st.win/total*100).toFixed(2):'0.00')+'%',
'LAST RESULT: '+(s.lastResult?JSON.stringify(s.lastResult):'N/A'),
'MODE: ADAPTIVE HISTORICAL POWER MATCHING'
].join('\n');
}

const style=document.createElement('style');
style.id=STYLE_ID;
style.textContent=`
#${ID}{
position:fixed;
z-index:2147483646;
top:70px;
right:12px;
width:310px;
max-width:calc(100vw - 20px);
background:rgba(12,18,29,.94);
color:#eaf1ff;
border:1px solid rgba(123,158,210,.38);
border-radius:14px;
box-shadow:0 12px 40px #0008;
font:12px/1.4 Arial,sans-serif;
backdrop-filter:blur(14px);
overflow:hidden;
touch-action:pan-y
}
#${ID} *{box-sizing:border-box}
#${ID} .hd{
display:flex;
align-items:center;
justify-content:space-between;
padding:9px 10px;
background:linear-gradient(100deg,#162b45,#172033);
cursor:move;
user-select:none
}
#${ID} .brand{font-weight:800;letter-spacing:.35px;font-size:12px}
#${ID} .sub{font-size:9px;color:#91a8c8}
#${ID} button{
border:1px solid #ffffff24;
background:#ffffff0d;
color:#eaf1ff;
border-radius:7px;
padding:4px 7px;
font-size:10px
}
#${ID} .body{padding:10px}
#${ID} .pair{
display:flex;
justify-content:space-between;
color:#9eb2d0;
margin-bottom:7px
}
#${ID} .signal{
border:1px solid #ffffff20;
border-radius:10px;
padding:10px;
text-align:center;
margin-bottom:8px;
background:#ffffff08
}
#${ID} .signal strong{
display:block;
font-size:22px;
letter-spacing:1px
}
#${ID} .green{color:#32e6a1}
#${ID} .red{color:#ff637d}
#${ID} .wait{color:#ffd36b}
#${ID} .grid{
display:grid;
grid-template-columns:1fr 1fr;
gap:6px
}
#${ID} .tile{
background:#ffffff09;
border:1px solid #ffffff12;
border-radius:8px;
padding:7px
}
#${ID} .tile small{
display:block;
color:#91a8c8;
font-size:9px
}
#${ID} .tile b{font-size:14px}
#${ID} .bar{
height:6px;
background:#29364b;
border-radius:8px;
overflow:hidden;
margin-top:5px
}
#${ID} .bar i{
display:block;
height:100%;
background:linear-gradient(90deg,#2be0a0,#4b9dff)
}
#${ID} .stats{
margin-top:8px;
padding:7px;
border-radius:8px;
background:#ffffff08;
color:#b7c7df;
font-size:10px
}
#${ID} .actions{
display:flex;
gap:5px;
flex-wrap:wrap;
margin-top:8px
}
#${ID} .foot{
font-size:9px;
color:#8296b3;
margin-top:7px;
text-align:center
}
#${ID}.mini{width:190px}
#${ID}.mini .body{display:none}
#${ID} .x{color:#ff9ba9}
`;
document.head.appendChild(style);

const panel=document.createElement('div');
panel.id=ID;
panel.innerHTML=`
<div class="hd" id="${ID}-drag">
<div>
<div class="brand">MIZAN CANDLE POWER AI</div>
<div class="sub">ADAPTIVE POWER ENGINE · V${VERSION}</div>
</div>
<div>
<button id="${ID}-min">−</button>
<button class="x" id="${ID}-close">×</button>
</div>
</div>
<div class="body">
<div class="pair">
<span id="${ID}-pair">PAIR: DETECTING</span>
<span id="${ID}-data">DATA: --</span>
</div>
<div class="signal">
<div class="sub">NEXT CANDLE PREDICTION</div>
<strong id="${ID}-signal" class="wait">WAIT</strong>
<span id="${ID}-conf">Confidence: --</span>
</div>
<div class="grid">
<div class="tile">
<small>LAST CANDLE POWER</small>
<b id="${ID}-power">--</b>
<div class="bar"><i id="${ID}-powerbar" style="width:0%"></i></div>
</div>
<div class="tile">
<small>BODY STRENGTH</small>
<b id="${ID}-body">--</b>
</div>
<div class="tile">
<small>UPPER / LOWER WICK</small>
<b id="${ID}-wick">--</b>
</div>
<div class="tile">
<small>RANGE EXPANSION</small>
<b id="${ID}-range">--</b>
</div>
<div class="tile">
<small>HISTORICAL MATCHES</small>
<b id="${ID}-matches">--</b>
</div>
<div class="tile">
<small>UP / DOWN PROBABILITY</small>
<b id="${ID}-prob">--</b>
</div>
</div>
<div class="stats" id="${ID}-stats">
WIN 0 · LOSS 0 · DRAW 0 · WIN RATE 0%
</div>
<div class="actions">
<button id="${ID}-copy">COPY REPORT</button>
<button id="${ID}-reset">RESET PAIR</button>
<button id="${ID}-resetall">RESET ALL</button>
</div>
<div class="foot" id="${ID}-status">
Waiting for chart history…
</div>
</div>
`;
document.body.appendChild(panel);

function renderError(msg){
$(ID+'-status').textContent=msg;
}

function render(){
const pair=pairName();

if(pair!==currentPair){
currentPair=pair;
lastSignature='';
}

const points=findHistory();

if(!points){
$(ID+'-pair').textContent='PAIR: '+pair;
renderError('HISTORY NOT FOUND · chart data unavailable');
return;
}

const candles=makeCandles(points);
lastCandles=candles;

$(ID+'-pair').textContent='PAIR: '+pair;
$(ID+'-data').textContent='DATA: '+candles.length;

if(candles.length<55){
renderError('Need at least 55 closed M1 candles');
return;
}

const signature=
pair+'|'+candles.length+'|'+
candles[candles.length-1].time+'|'+
candles[candles.length-1].close;

if(signature===lastSignature)return;
lastSignature=signature;

const samples=buildSamples(candles);
const lastIndex=candles.length-1;
const f=features(candles,lastIndex);

if(!f){
renderError('Feature calculation pending');
return;
}

const pred=predict(f,samples);
const stats=resolvePending(pair,candles);

savePending(pair,pred,candles[lastIndex].time);

const sig=$(ID+'-signal');
sig.textContent=pred.signal;
sig.className=
pred.signal==='GREEN'?'green':
pred.signal==='RED'?'red':'wait';

$(ID+'-conf').textContent='Confidence: '+pred.confidence+'%';
$(ID+'-power').textContent=fmt(f.power,1)+'/100';
$(ID+'-powerbar').style.width=clamp(f.power,0,100)+'%';
$(ID+'-body').textContent=fmt(f.details.bodyRatio*100,1)+'%';

$(ID+'-wick').textContent=
fmt(f.details.upper*100,0)+'% / '+
fmt(f.details.lower*100,0)+'%';

$(ID+'-range').textContent=fmt(f.details.expansion,2)+'×';
$(ID+'-matches').textContent=pred.count+' / '+samples.length;
$(ID+'-prob').textContent=pred.up+'% / '+pred.down+'%';

const st=stats.stats||{win:0,loss:0,draw:0};
const total=st.win+st.loss;

$(ID+'-stats').textContent=
'WIN '+st.win+
' · LOSS '+st.loss+
' · DRAW '+st.draw+
' · WIN RATE '+(total?(st.win/total*100).toFixed(1):'0.0')+'%'+
(stats.pending?' · PENDING':'');

const wf=walkForward(candles,samples);

$(ID+'-status').textContent=
'Walk-forward: '+wf.accuracy.toFixed(1)+'%'+
' · '+wf.tests+' tests'+
' · Samples '+samples.length+
' · '+new Date().toLocaleTimeString();
}

function resetPair(){
localStorage.removeItem(storageKey(currentPair));
lastSignature='';
renderError('Pair memory and stats reset');
}

function resetAll(){
for(let i=localStorage.length-1;i>=0;i--){
const k=localStorage.key(i);
if(k&&k.startsWith(PREFIX))localStorage.removeItem(k);
}
lastSignature='';
renderError('All MIZAN Candle Power data reset');
}

$(ID+'-min').onclick=()=>{
isMin=!isMin;
panel.classList.toggle('mini',isMin);
$(ID+'-min').textContent=isMin?'+':'−';
};

$(ID+'-close').onclick=()=>{
if(timer)clearInterval(timer);
panel.remove();
style.remove();
};

$(ID+'-copy').onclick=()=>{
const t=reportText();
if(navigator.clipboard?.writeText){
navigator.clipboard.writeText(t)
.then(()=>renderError('Report copied'))
.catch(()=>prompt('Copy report',t));
}else{
prompt('Copy report',t);
}
};

$(ID+'-reset').onclick=()=>{
if(confirm('Reset memory and statistics for '+currentPair+'?')){
resetPair();
}
};

$(ID+'-resetall').onclick=()=>{
if(confirm('Reset ALL MIZAN Candle Power pair memories and statistics?')){
resetAll();
}
};

const head=$(ID+'-drag');

head.addEventListener('pointerdown',e=>{
if(e.target.closest('button'))return;
const r=panel.getBoundingClientRect();
drag={x:e.clientX-r.left,y:e.clientY-r.top};
head.setPointerCapture(e.pointerId);
});

head.addEventListener('pointermove',e=>{
if(!drag)return;
panel.style.left=clamp(e.clientX-drag.x,0,innerWidth-panel.offsetWidth)+'px';
panel.style.top=clamp(e.clientY-drag.y,0,innerHeight-45)+'px';
panel.style.right='auto';
});

head.addEventListener('pointerup',()=>drag=null);
head.addEventListener('pointercancel',()=>drag=null);

render();

timer=setInterval(()=>{
try{
render();
}catch(e){
renderError('ENGINE ERROR: '+(e?.message||String(e)));
}
},POLL_MS);

})();
