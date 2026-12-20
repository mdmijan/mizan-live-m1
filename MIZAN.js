(function(){
'use strict';

const VERSION=71;
const ID='mizan-otc-v71';
const STYLE=ID+'-style';
const PREFIX='MIZAN_OTC_V71_';
const SESSION_KEY=PREFIX+'SESSION';
const POSITION_KEY=PREFIX+'DASHBOARD_POSITION';
const MIN_HISTORY=60;
const MAX_SAMPLES=2500;
const MIN_VALIDATION=12;
const MIN_EDGE=.53;
const MIN_VOTES=2;
const MAX_MODELS=5;

document.getElementById(ID)?.remove();
document.getElementById(STYLE)?.remove();

for(const v of [70,69,68,67,66,65,64,63,62,61,60]){
document.getElementById('mizan-otc-v'+v)?.remove();
document.getElementById('mizan-otc-v'+v+'-style')?.remove();
}

const css=document.createElement('style');
css.id=STYLE;
css.textContent=`
#${ID}{
position:fixed;z-index:2147483647;
top:65px;left:6px;
width:320px;max-width:calc(100vw - 12px);
max-height:85vh;overflow:auto;
background:rgba(10,20,34,.97);color:#fff;
border:1px solid #315b78;border-radius:11px;
box-shadow:0 5px 25px #000b;
font:11px Arial;user-select:none;
-webkit-user-select:none;
}
#${ID} *{box-sizing:border-box}
#${ID} .head{
position:sticky;top:0;z-index:5;
padding:10px;
background:linear-gradient(90deg,#087f8c,#2455a4);
display:flex;justify-content:space-between;
align-items:center;cursor:grab;
touch-action:none;
-webkit-user-select:none;
}
#${ID} .head:active{cursor:grabbing}
#${ID} button{
border:0;border-radius:5px;
background:#ffffff25;color:white;
padding:5px 8px;font-size:10px;font-weight:bold;
touch-action:manipulation;
}
#${ID} .body{padding:8px}
#${ID} .top,#${ID} .line{
display:flex;justify-content:space-between;
align-items:center;gap:5px;margin:5px 0;
}
#${ID} .asset{color:#9edaff;font-weight:bold}
#${ID} .muted{color:#9fb4c8}
#${ID} .price{font-size:19px;font-weight:bold;margin:6px 0}
#${ID} .signal{
text-align:center;font-size:17px;font-weight:bold;
padding:10px 5px;border-radius:6px;
background:#ffffff12;margin:8px 0;
}
#${ID} .green{color:#00ef9b}
#${ID} .red{color:#ff657b}
#${ID} .yellow{color:#ffd166}
#${ID} .section{
background:#ffffff0b;border-radius:6px;
padding:7px;margin-top:7px;
}
#${ID} .stats{
display:grid;grid-template-columns:repeat(2,1fr);
gap:5px;margin-top:7px;
}
#${ID} .stat{
background:#ffffff0b;border-radius:5px;
padding:7px;display:flex;justify-content:space-between;
}
#${ID} .reason{
font-size:10px;line-height:1.5;color:#d6e5f4;
overflow-wrap:anywhere;
}
#${ID} .foot{
display:grid;grid-template-columns:1fr 1fr;
gap:5px;margin-top:8px;
}
#${ID} .foot button{
padding:8px 3px;background:#245b78;font-size:9px;
}
#${ID} .danger{background:#9b3549!important}
#${ID}.min .body{display:none}
#${ID}.min{width:205px;max-height:none;overflow:visible}
`;
document.head.appendChild(css);

const panel=document.createElement('div');
panel.id=ID;
panel.innerHTML=`
<div class="head" id="m71-drag">
<b>✦ MIZAN · INDEPENDENT AI V7.1</b>
<span>
<button id="m71-min">−</button>
<button id="m71-close">×</button>
</span>
</div>
<div class="body">
<div class="top">
<span class="asset" id="m71-asset">DETECTING</span>
<span id="m71-conn">CONNECTING</span>
</div>
<div class="price" id="m71-price">---</div>
<div class="line">
<span class="muted">M1 COUNTDOWN</span>
<b id="m71-time">--</b>
</div>
<div class="signal yellow" id="m71-signal">LEARNING HISTORY...</div>

<div class="section">
<div class="line">
<b class="green">AI MARKET DISCOVERY</b>
<b id="m71-regime">ANALYZING</b>
</div>
<div class="line">
<span class="muted">Market Behaviour</span>
<b id="m71-behaviour">--</b>
</div>
<div class="line">
<span class="muted">Active Hypotheses</span>
<b id="m71-active">0</b>
</div>
<div class="line">
<span class="muted">Strategy Votes</span>
<b id="m71-votes">0</b>
</div>
<div class="line">
<span class="muted">GREEN Vote Share</span>
<b class="green" id="m71-green">--</b>
</div>
<div class="line">
<span class="muted">RED Vote Share</span>
<b class="red" id="m71-red">--</b>
</div>
<div class="line">
<span class="muted">AI Edge</span>
<b id="m71-edge">--</b>
</div>
<div class="reason" id="m71-detail">
Discovering market behaviour...
</div>
</div>

<div class="stats">
<div class="stat">
<span class="muted">WIN</span>
<b class="green" id="m71-win">0</b>
</div>
<div class="stat">
<span class="muted">LOSS</span>
<b class="red" id="m71-loss">0</b>
</div>
<div class="stat">
<span class="muted">WIN RATE</span>
<b id="m71-rate">--</b>
</div>
<div class="stat">
<span class="muted">PENDING</span>
<b id="m71-pending">0</b>
</div>
</div>

<div class="section">
<div class="line">
<b class="green">WALK-FORWARD TEST</b>
<b id="m71-accuracy">--</b>
</div>
<div class="line">
<span class="muted">Correct / Wrong</span>
<b id="m71-correct">0 / 0</b>
</div>
<div class="line">
<span class="muted">Test Signals</span>
<b id="m71-tests">0</b>
</div>
<div class="line">
<span class="muted">Coverage</span>
<b id="m71-coverage">--</b>
</div>
<div class="line">
<span class="muted">Historical Candles</span>
<b id="m71-history">0</b>
</div>
<div class="line">
<span class="muted">Learning Samples</span>
<b id="m71-samples">0</b>
</div>
<div class="line">
<span class="muted">Memory Status</span>
<b class="green" id="m71-memory">SAVED</b>
</div>
</div>

<div class="line">
<span class="muted">LAST RESULT</span>
<b id="m71-result">---</b>
</div>
<div class="line">
<span class="muted">ENGINE</span>
<b class="green" id="m71-engine">STARTING</b>
</div>

<div class="foot">
<button id="m71-copy">COPY REPORT</button>
<button id="m71-reset" class="danger">RESET PAIR</button>
<button id="m71-resetall" class="danger">RESET ALL AI</button>
<button id="m71-save">SAVE MEMORY</button>
</div>
<div class="reason" style="margin-top:7px">
Independent statistical learning. No guaranteed prediction or access to the broker's private algorithm.
</div>
</div>`;
document.body.appendChild(panel);

const $=id=>document.getElementById(id);

let running=true;
let timer=null;
let store=null;
let lastAsset='';
let candlesMap=new Map();
let samples=[];
let pending=[];
let processedKeys=new Set();
let stats={win:0,loss:0,draw:0};
let session={win:0,loss:0,draw:0};
let lastForecastKey=null;
let lastResult='---';
let lastPrediction=null;
let modelResult=null;
let lastReport={};
let lastSampleCount=0;
let lastClosedCount=0;
let memoryRevision=0;
let savedHypotheses=[];
let lastPosition={left:6,top:65};

const STRATEGIES=[];

function addStrategy(type,parameter,name){
STRATEGIES.push({
id:type+'_'+parameter,
name,type,parameter
});
}

for(const p of [.12,.20,.30,.40])
addStrategy('momentum',p,'Momentum '+p);

for(const p of [.15,.25,.35])
addStrategy('reversal',p,'Wick Reversal '+p);

for(const p of [2,3,4])
addStrategy('streak',p,'Candle Streak '+p);

for(const p of [.15,.25,.35])
addStrategy('breakout',p,'Directional Pressure '+p);

for(const p of [2,3,4])
addStrategy('alternation',p,'Alternating Behaviour '+p);

for(const p of [.12,.20,.28])
addStrategy('bodypower',p,'Body Dominance '+p);

function pairKey(symbol){
return PREFIX+'PAIR_'+String(symbol).replace(/[^a-zA-Z0-9_-]/g,'_');
}

function clamp(v,min,max){
return Math.max(min,Math.min(max,v));
}

function savePosition(){
try{
const r=panel.getBoundingClientRect();
lastPosition={
left:Math.round(r.left),
top:Math.round(r.top)
};
localStorage.setItem(POSITION_KEY,JSON.stringify(lastPosition));
}catch(e){}
}

function loadPosition(){
try{
const p=JSON.parse(localStorage.getItem(POSITION_KEY)||'null');
if(p&&Number.isFinite(p.left)&&Number.isFinite(p.top)){
lastPosition=p;
}
}catch(e){}
applyPosition();
}

function applyPosition(){
const w=panel.offsetWidth||320;
const h=panel.offsetHeight||300;
const left=clamp(Number(lastPosition.left)||6,0,Math.max(0,innerWidth-w));
const top=clamp(Number(lastPosition.top)||65,0,Math.max(0,innerHeight-Math.min(h,80)));
panel.style.left=left+'px';
panel.style.top=top+'px';
}

function safeSave(){
if(!lastAsset)return;

try{
const memory={
version:VERSION,
symbol:lastAsset,
stats,
pending,
lastResult,
memoryRevision,
hypotheses:savedHypotheses,
modelSummary:modelResult?{
accuracy:modelResult.accuracy,
coverage:modelResult.coverage,
correct:modelResult.correct,
wrong:modelResult.wrong,
tests:modelResult.tests,
selected:modelResult.models.map(m=>({
id:m.id,
weight:m.weight,
accuracy:m.validation.accuracy,
tests:m.validation.tests
}))
}:null,
savedAt:Date.now()
};

localStorage.setItem(pairKey(lastAsset),JSON.stringify(memory));
localStorage.setItem(SESSION_KEY,JSON.stringify(session));
$('m71-memory').textContent='SAVED';

}catch(e){
$('m71-memory').textContent='SAVE ERROR';
}
}

function clearPairMemory(symbol){
try{
localStorage.removeItem(pairKey(symbol));
}catch(e){}
}

function resetState(){
samples=[];
pending=[];
processedKeys=new Set();
stats={win:0,loss:0,draw:0};
lastForecastKey=null;
lastResult='RESET';
lastPrediction=null;
modelResult=null;
lastSampleCount=0;
lastClosedCount=0;
memoryRevision=0;
savedHypotheses=[];
}

function loadPair(symbol){
resetState();

try{
const raw=localStorage.getItem(pairKey(symbol));

if(raw){
const d=JSON.parse(raw);

if(d.version===VERSION&&d.symbol===symbol){
stats=d.stats||stats;
pending=Array.isArray(d.pending)?d.pending:[];
lastResult=d.lastResult||'---';
memoryRevision=Number(d.memoryRevision)||0;
savedHypotheses=Array.isArray(d.hypotheses)?d.hypotheses:[];
}
}
}catch(e){}

try{
const raw=localStorage.getItem(SESSION_KEY);
if(raw)session={...session,...JSON.parse(raw)};
}catch(e){}
}

function normalizeTime(t){
t=Number(t);
if(!Number.isFinite(t))return NaN;
if(t>1e12)t/=1000;
return t;
}

function getReactData(){
const root=document.querySelector('#graph');
if(!root)return null;

let best=null;
let initialPoints=[];
let initialName='not found';
let symbol='';
let storeFound=null;

const elements=[root,...root.querySelectorAll('*')].slice(0,1800);

for(const el of elements){
for(const k of Object.keys(el)){
if(!k.startsWith('__reactFiber$')&&!k.startsWith('__reactInternalInstance$'))continue;

let f=el[k];

for(let depth=0;f&&depth<22;depth++,f=f.return){
const p=f.memoizedProps||f.pendingProps;

if(p){
const candidate=p.symbol||p.asset||p.activeSymbol;

if(typeof candidate==='string'&&candidate.length>2){
symbol=candidate;
}

if(Array.isArray(p.historyPoints)){
if(!best||p.historyPoints.length>best.points.length){
best={
symbol:candidate||symbol,
points:p.historyPoints
};
}
}
}

const sn=f.stateNode;

if(sn?.plot&&Array.isArray(sn.plot.initialPoints)){
if(sn.plot.initialPoints.length>initialPoints.length){
initialPoints=sn.plot.initialPoints;
initialName='plot.initialPoints';
}
}

for(let h=f.memoizedState;h;h=h.next){
const v=h.memoizedState;
const candidate=v?.[1]?.[0];

if(candidate&&typeof candidate.getState==='function'){
storeFound=candidate;
}

if(v&&typeof v.getState==='function'){
storeFound=v;
}
}
}
}
}

if(storeFound)store=storeFound;
if(!best&&symbol)best={symbol,points:[]};
if(!best||!best.symbol)return null;

let quote=null;

if(store){
try{
const state=store.getState();
quote=state?.quotes?.quoteBySymbol?.[best.symbol]||null;
}catch(e){}
}

const combined=[];
const seen=new Set();

function add(arr){
if(!Array.isArray(arr))return;

for(const p of arr){
const t=normalizeTime(p?.time);
const v=Number(p?.value);

if(!Number.isFinite(t)||!Number.isFinite(v)||v<=0)continue;

const key=t.toFixed(4)+'_'+v;
if(seen.has(key))continue;

seen.add(key);
combined.push({time:t,value:v});
}
}

add(initialPoints);
add(best.points);
combined.sort((a,b)=>a.time-b.time);

if(quote){
const qt=normalizeTime(quote.time);
const qp=Number(quote.price??quote.value);

if(Number.isFinite(qt)&&Number.isFinite(qp)&&qp>0){
quote={time:qt,price:qp,live:true};
}else{
quote=null;
}
}

if(!quote&&combined.length){
const p=combined[combined.length-1];
quote={time:p.time,price:p.value,live:false};
}

return{
symbol:best.symbol,
points:combined,
historyLength:best.points.length,
initialLength:initialPoints.length,
source:initialName,
quote
};
}

function addTick(t,v){
t=normalizeTime(t);
v=Number(v);

if(!Number.isFinite(t)||!Number.isFinite(v)||v<=0)return;

const minute=Math.floor(t/60)*60;
let c=candlesMap.get(minute);

if(!c){
c={
time:minute,
open:v,high:v,low:v,close:v,
firstTime:t,lastTime:t,
seen:new Set()
};
candlesMap.set(minute,c);
}

const id=t.toFixed(4)+'_'+v;
if(c.seen.has(id))return;

c.seen.add(id);

if(t<c.firstTime){
c.firstTime=t;
c.open=v;
}

if(t>=c.lastTime){
c.lastTime=t;
c.close=v;
}

c.high=Math.max(c.high,v);
c.low=Math.min(c.low,v);
}

function ingest(points,quote){
for(const p of points)addTick(p.time,p.value);
if(quote)addTick(quote.time,quote.price);
}

function getCandles(){
return [...candlesMap.values()].sort((a,b)=>a.time-b.time);
}

function direction(c){
const d=c.close-c.open;
return Math.abs(d)<1e-12?0:d>0?1:-1;
}

function makeFeature(cs,start){
if(start<0||start+5>cs.length)return null;

const out=[];

for(let i=0;i<5;i++){
const c=cs[start+i];
const range=Math.max(
c.high-c.low,
Math.abs(c.close-c.open),
1e-12
);

const body=(c.close-c.open)/range;
const closePos=clamp((c.close-c.low)/range,0,1);
const upper=Math.max(0,c.high-Math.max(c.open,c.close))/range;
const lower=Math.max(0,Math.min(c.open,c.close)-c.low)/range;

out.push(body,closePos,clamp(upper,0,1),clamp(lower,0,1));
}

return out;
}

function getCandleFeature(x,i){
const n=i*4;

return{
body:x[n],
close:x[n+1],
upper:x[n+2],
lower:x[n+3]
};
}

function ruleSignal(strategy,x){
const p=strategy.parameter;
const f=Array.from({length:5},(_,i)=>getCandleFeature(x,i));
const bodies=f.map(c=>c.body);
const signs=bodies.map(v=>Math.abs(v)<.03?0:v>0?1:-1);
const total=bodies.reduce((a,b)=>a+b,0);
const last=f[4];

if(strategy.type==='momentum'){
if(total>=p)return 1;
if(total<=-p)return -1;
}

if(strategy.type==='reversal'){
if(last.upper-last.lower>=p&&last.close<.55)return -1;
if(last.lower-last.upper>=p&&last.close>.45)return 1;
}

if(strategy.type==='streak'){
let count=0;
const d=signs[4];

if(!d)return 0;

for(let i=4;i>=0;i--){
if(signs[i]===d)count++;
else break;
}

if(count>=p)return d;
}

if(strategy.type==='breakout'){
const pressure=(bodies[3]+bodies[4])/2;

if(pressure>=p)return 1;
if(pressure<=-p)return -1;
}

if(strategy.type==='alternation'){
let count=0;

for(let i=1;i<5;i++){
if(signs[i]&&signs[i-1]&&signs[i]!==signs[i-1]){
count++;
}
}

if(count>=p&&signs[4])return -signs[4];
}

if(strategy.type==='bodypower'){
const body=Math.abs(total)/5;

if(body>=p)return total>0?1:-1;
}

return 0;
}

function buildSamples(cs){
const out=[];

for(let i=5;i<cs.length;i++){
const y=direction(cs[i]);
const x=makeFeature(cs,i-5);

if(!y||!x)continue;

out.push({
x,y,
time:cs[i].time
});
}

return out.slice(-MAX_SAMPLES);
}

function evaluateStrategy(strategy,data){
let correct=0;
let wrong=0;
let green=0;
let red=0;

for(const s of data){
const pred=ruleSignal(strategy,s.x);
if(!pred)continue;

if(pred>0)green++;
else red++;

if(pred===s.y)correct++;
else wrong++;
}

const tests=correct+wrong;

return{
correct,
wrong,
tests,
green,
red,
accuracy:tests?correct/tests:0,
coverage:data.length?tests/data.length:0
};
}

function ensemblePrediction(models,sample){
let up=0;
let down=0;
let votes=0;

for(const m of models){
const vote=ruleSignal(m,sample.x);
if(!vote)continue;

if(vote>0)up+=m.weight;
else down+=m.weight;

votes++;
}

if(!votes||up===down)return null;

return{
signal:up>down?1:-1,
votes,
greenRate:up/(up+down),
redRate:down/(up+down),
edge:Math.abs(up-down)/(up+down)
};
}

function buildModel(data){
const n=data.length;

if(n<MIN_HISTORY-5){
return{
models:[],
accuracy:0,
coverage:0,
correct:0,
wrong:0,
tests:0,
validationSamples:0,
trainingSamples:n,
totalSamples:n
};
}

/*
Chronological split:
60% earlier training history
20% strategy selection history
20% untouched final test history
*/

const trainEnd=Math.max(1,Math.floor(n*.60));
const validationEnd=Math.max(trainEnd+1,Math.floor(n*.80));

const train=data.slice(0,trainEnd);
const validation=data.slice(trainEnd,validationEnd);
const test=data.slice(validationEnd);

const candidates=[];

for(const strategy of STRATEGIES){
const a=evaluateStrategy(strategy,train);
const b=evaluateStrategy(strategy,validation);

if(a.tests<8||b.tests<MIN_VALIDATION)continue;
if(b.accuracy<MIN_EDGE)continue;

const weight=Math.max(.01,b.accuracy-.5)*Math.sqrt(b.tests);

candidates.push({
...strategy,
train:a,
validation:b,
weight
});
}

candidates.sort((a,b)=>b.weight-a.weight);

const selected=candidates.slice(0,MAX_MODELS);

let correct=0;
let wrong=0;
let tests=0;
let skipped=0;

for(const s of test){
const result=ensemblePrediction(selected,s);

if(!result||result.edge<.12||result.votes<MIN_VOTES){
skipped++;
continue;
}

tests++;

if(result.signal===s.y)correct++;
else wrong++;
}

const accuracy=tests?correct/tests*100:0;
const coverage=test.length?tests/test.length*100:0;

return{
models:selected,
correct,
wrong,
tests,
skipped,
accuracy,
coverage,
validationSamples:validation.length,
trainingSamples:train.length,
testSamples:test.length,
totalSamples:n
};
}

function marketRegime(cs){
const last=cs.slice(-10);

if(last.length<10){
return{
regime:'COLLECTING',
behaviour:'NOT ENOUGH DATA'
};
}

const ranges=last.map(c=>Math.max(c.high-c.low,1e-12));
const avgRange=ranges.reduce((a,b)=>a+b,0)/ranges.length;

const bodies=last.map(c=>
(c.close-c.open)/Math.max(c.high-c.low,1e-12)
);

const momentum=bodies.reduce((a,b)=>a+b,0)/bodies.length;
const volatility=avgRange/Math.max(Math.abs(last[9].close),1e-12);
const up=bodies.filter(v=>v>.15).length;
const down=bodies.filter(v<-.15).length;

let regime='SIDEWAYS';
let behaviour='MIXED CANDLES';

if(Math.abs(momentum)>.25){
regime='TRENDING';
behaviour=momentum>0?'BUY PRESSURE':'SELL PRESSURE';
}else if(up>=4&&down>=4){
regime='VOLATILE';
behaviour='HIGH DIRECTION CHANGE';
}else if(up>=6){
regime='BULLISH BIAS';
behaviour='GREEN DOMINANCE';
}else if(down>=6){
regime='BEARISH BIAS';
behaviour='RED DOMINANCE';
}else if(volatility<.00001){
regime='LOW VOLATILITY';
behaviour='NARROW RANGE';
}

return{
regime,
behaviour,
momentum,
volatility
};
}

function predict(feature,model){
if(!model||!model.models.length)return null;

let green=0;
let red=0;
let votes=0;
const active=[];

for(const m of model.models){
const vote=ruleSignal(m,feature);
if(!vote)continue;

if(vote>0)green+=m.weight;
else red+=m.weight;

votes++;

active.push({
name:m.name,
vote:vote>0?'GREEN':'RED',
accuracy:m.validation.accuracy,
tests:m.validation.tests
});
}

const total=green+red;

if(!total){
return{
signal:'WAIT',
greenRate:0,
redRate:0,
votes:0,
active,
edge:0
};
}

const greenRate=green/total;
const redRate=red/total;
const edge=Math.abs(greenRate-redRate);

let signal='WAIT';

if(votes>=MIN_VOTES&&edge>=.12){
signal=greenRate>redRate?'GREEN':'RED';
}

return{
signal,
greenRate,
redRate,
votes,
active,
edge,
confidence:Math.max(greenRate,redRate)
};
}

function rebuildAI(cs){
if(cs.length<MIN_HISTORY)return;

const next=buildSamples(cs);

if(next.length===lastSampleCount&&modelResult)return;

samples=next;
modelResult=buildModel(samples);
lastSampleCount=samples.length;
lastClosedCount=cs.length;

savedHypotheses=modelResult.models.map(m=>({
id:m.id,
name:m.name,
weight:m.weight,
accuracy:m.validation.accuracy,
tests:m.validation.tests,
updatedAt:Date.now()
}));

memoryRevision++;
safeSave();
}

function validatePending(c){
const keep=[];

for(const p of pending){
if(p.targetKey!==c.time){
keep.push(p);
continue;
}

const delta=c.close-p.entryPrice;
const actual=Math.abs(delta)<1e-12?0:delta>0?1:-1;
const predicted=p.signal==='GREEN'?1:-1;

let outcome='DRAW';

if(actual){
outcome=actual===predicted?'WIN':'LOSS';
}

if(outcome==='WIN'){
stats.win++;
session.win++;
}

if(outcome==='LOSS'){
stats.loss++;
session.loss++;
}

if(outcome==='DRAW'){
stats.draw++;
session.draw++;
}

lastResult=outcome;
}

pending=keep;
safeSave();
}

function processClosed(cs,currentKey){
for(const c of cs){
if(c.time>=currentKey)continue;

if(!processedKeys.has(c.time)){
validatePending(c);
processedKeys.add(c.time);
}
}
}

function showWait(reason){
$('m71-signal').textContent='WAIT';
$('m71-signal').className='signal yellow';
$('m71-detail').textContent=reason;
}

function forecast(current,closed){
if(lastForecastKey===current.time)return;

lastForecastKey=current.time;

const feature=makeFeature(closed,closed.length-5);

if(!feature||!modelResult){
showWait('AI IS STILL LEARNING');
return;
}

const result=predict(feature,modelResult);

if(!result){
showWait('NO VALID STRATEGIES');
return;
}

lastPrediction={
...result,
time:current.time,
regime:marketRegime(closed),
modelCount:modelResult.models.length,
validationAccuracy:modelResult.accuracy
};

$('m71-green').textContent=(result.greenRate*100).toFixed(1)+'%';
$('m71-red').textContent=(result.redRate*100).toFixed(1)+'%';
$('m71-votes').textContent=result.votes;
$('m71-edge').textContent=(result.edge*100).toFixed(1)+'%';

$('m71-detail').textContent=
'Active hypotheses: '+result.votes+
' | GREEN '+(result.greenRate*100).toFixed(1)+'%'+
' | RED '+(result.redRate*100).toFixed(1)+'%'+
' | Evidence-based decision.';

if(result.signal==='WAIT'){
showWait('INSUFFICIENT CONSENSUS OR EDGE');
safeSave();
return;
}

pending.push({
targetKey:current.time,
entryPrice:current.open,
signal:result.signal,
createdAt:Date.now(),
votes:result.votes
});

$('m71-signal').textContent=result.signal+' · NEW AI';
$('m71-signal').className=
'signal '+(result.signal==='GREEN'?'green':'red');

safeSave();
}

function updateUI(cs,ctx,remaining){
$('m71-asset').textContent=ctx.symbol;
$('m71-price').textContent=Number(ctx.quote.price).toFixed(5);
$('m71-time').textContent='00:'+String(Math.ceil(remaining)).padStart(2,'0');

$('m71-conn').textContent=ctx.quote.live?'LIVE':'HISTORY TICK';
$('m71-conn').style.color=ctx.quote.live?'#00ef9b':'#ffd166';

$('m71-history').textContent=cs.length;
$('m71-samples').textContent=samples.length;
$('m71-win').textContent=stats.win;
$('m71-loss').textContent=stats.loss;
$('m71-pending').textContent=pending.length;

const settled=stats.win+stats.loss;

$('m71-rate').textContent=settled?
(stats.win/settled*100).toFixed(1)+'%':'--';

$('m71-result').textContent=lastResult;

if(modelResult){
$('m71-accuracy').textContent=modelResult.accuracy.toFixed(1)+'%';
$('m71-correct').textContent=modelResult.correct+' / '+modelResult.wrong;
$('m71-tests').textContent=modelResult.tests;
$('m71-coverage').textContent=modelResult.coverage.toFixed(1)+'%';
$('m71-active').textContent=modelResult.models.length;
}else{
$('m71-accuracy').textContent='--';
$('m71-active').textContent='0';
}

const regime=marketRegime(cs);

$('m71-regime').textContent=regime.regime;
$('m71-behaviour').textContent=regime.behaviour;

$('m71-engine').textContent='INDEPENDENT AI LEARNING';
$('m71-engine').style.color='#62e6bd';
}

function makeReport(ctx,cs,now){
return{
app:'MIZAN OTC V7.1 INDEPENDENT AI ENGINE',
time:new Date().toISOString(),
symbol:ctx.symbol,
price:ctx.quote.price,
quoteLive:ctx.quote.live,
historyPoints:ctx.points.length,
historySource:ctx.source,
initialPoints:ctx.initialLength,
propsHistoryPoints:ctx.historyLength,
totalCandles:cs.length,
learningSamples:samples.length,
memoryRevision,
savedHypotheses,
marketRegime:marketRegime(cs),
aiModel:{
type:'INDEPENDENT SELF-EVOLUTION HYPOTHESIS ENGINE',
strategyCandidates:STRATEGIES.length,
models:modelResult?.models||[],
walkForwardTest:modelResult
},
liveStats:stats,
sessionStats:session,
pending,
lastResult,
prediction:lastPrediction,
dataTimestamp:now,
note:'The final test segment is separate from the strategy-selection segment. Results are historical statistical measurements, not guaranteed future accuracy.'
};
}

function update(){
if(!running)return;

try{
const ctx=getReactData();

if(!ctx){
$('m71-conn').textContent='NO CHART DATA';
return;
}

if(!ctx.quote){
$('m71-conn').textContent='WAITING PRICE';
return;
}

if(ctx.symbol!==lastAsset){
if(lastAsset)safeSave();

lastAsset=ctx.symbol;
candlesMap=new Map();
loadPair(ctx.symbol);

$('m71-asset').textContent=ctx.symbol;
showWait('LOADING PAIR MEMORY');
}

ingest(ctx.points,ctx.quote);

const cs=getCandles();
if(!cs.length)return;

const now=normalizeTime(ctx.quote.time);
const price=Number(ctx.quote.price);

if(!Number.isFinite(now)||!Number.isFinite(price))return;

const currentKey=Math.floor(now/60)*60;
const current=candlesMap.get(currentKey);

if(!current)return;

const remaining=Math.max(0,60-(now%60));
const closed=cs.filter(c=>c.time<currentKey);

if(closed.length>=MIN_HISTORY){

if(!modelResult||lastClosedCount!==closed.length){
rebuildAI(closed);
}

processClosed(cs,currentKey);

if(lastForecastKey!==currentKey){
forecast(current,closed);
}

}else{
showWait('COLLECTING HISTORICAL DATA: '+closed.length+'/'+MIN_HISTORY);
}

updateUI(cs,ctx,remaining);
lastReport=makeReport(ctx,cs,now);

}catch(error){
$('m71-conn').textContent='ENGINE ERROR';
$('m71-conn').style.color='#ff657b';
$('m71-engine').textContent=String(error?.message||error).slice(0,80);
$('m71-engine').style.color='#ff657b';
}
}

/* FULL MOBILE DRAG SYSTEM */

function startDrag(){
const drag=$('m71-drag');

let dragging=false;
let pointerId=null;
let dx=0;
let dy=0;

function clampPosition(x,y){
const w=panel.offsetWidth;
const h=panel.offsetHeight;

return{
left:clamp(x,0,Math.max(0,innerWidth-w)),
top:clamp(y,0,Math.max(0,innerHeight-Math.min(h,80)))
};
}

drag.addEventListener('pointerdown',e=>{
if(e.target.closest('button'))return;
if(e.pointerType==='mouse'&&e.button!==0)return;

dragging=true;
pointerId=e.pointerId;

const r=panel.getBoundingClientRect();

dx=e.clientX-r.left;
dy=e.clientY-r.top;

try{
drag.setPointerCapture(pointerId);
}catch(err){}

e.preventDefault();
});

drag.addEventListener('pointermove',e=>{
if(!dragging||e.pointerId!==pointerId)return;

const pos=clampPosition(
e.clientX-dx,
e.clientY-dy
);

panel.style.left=pos.left+'px';
panel.style.top=pos.top+'px';
});

function stopDrag(e){
if(!dragging)return;
if(e&&pointerId!==null&&e.pointerId!==pointerId)return;

dragging=false;

try{
if(pointerId!==null&&drag.hasPointerCapture(pointerId)){
drag.releasePointerCapture(pointerId);
}
}catch(err){}

pointerId=null;
savePosition();
}

drag.addEventListener('pointerup',stopDrag);
drag.addEventListener('pointercancel',stopDrag);
drag.addEventListener('lostpointercapture',()=>{
if(dragging){
dragging=false;
pointerId=null;
savePosition();
}
});

window.addEventListener('resize',()=>{
const r=panel.getBoundingClientRect();
const pos=clampPosition(r.left,r.top);

panel.style.left=pos.left+'px';
panel.style.top=pos.top+'px';
savePosition();
});
}

$('m71-min').onclick=()=>{
panel.classList.toggle('min');
requestAnimationFrame(()=>{
const r=panel.getBoundingClientRect();

panel.style.left=
clamp(r.left,0,Math.max(0,innerWidth-panel.offsetWidth))+'px';

panel.style.top=
clamp(r.top,0,Math.max(0,innerHeight-60))+'px';

savePosition();
});
};

$('m71-close').onclick=()=>{
running=false;
clearInterval(timer);
safeSave();
savePosition();
panel.remove();
document.getElementById(STYLE)?.remove();
};

$('m71-reset').onclick=()=>{
if(!lastAsset){
alert('কোনো Pair শনাক্ত হয়নি।');
return;
}

if(!confirm('শুধু '+lastAsset+' পেয়ারের V7.1 AI Memory, Win/Loss ও Pending Reset করবেন?'))return;

clearPairMemory(lastAsset);
resetState();

showWait('PAIR AI MEMORY RESET');

$('m71-win').textContent='0';
$('m71-loss').textContent='0';
$('m71-rate').textContent='--';
$('m71-pending').textContent='0';
$('m71-samples').textContent='0';
$('m71-active').textContent='0';
$('m71-accuracy').textContent='--';
$('m71-correct').textContent='0 / 0';
$('m71-tests').textContent='0';
$('m71-coverage').textContent='--';
$('m71-memory').textContent='RESET';

safeSave();
};

$('m71-resetall').onclick=()=>{
if(!confirm('সতর্কতা: V7.1-এর সব পেয়ারের AI Memory, Win/Loss ও Pending মুছে যাবে। নিশ্চিত?'))return;

try{
const keys=[];

for(let i=0;i<localStorage.length;i++){
const key=localStorage.key(i);

if(key&&key.startsWith(PREFIX)){
keys.push(key);
}
}

for(const key of keys){
localStorage.removeItem(key);
}
}catch(e){}

session={win:0,loss:0,draw:0};
resetState();

showWait('ALL AI MEMORY RESET');

$('m71-win').textContent='0';
$('m71-loss').textContent='0';
$('m71-rate').textContent='--';
$('m71-pending').textContent='0';
$('m71-samples').textContent='0';
$('m71-active').textContent='0';
$('m71-accuracy').textContent='--';
$('m71-correct').textContent='0 / 0';
$('m71-tests').textContent='0';
$('m71-coverage').textContent='--';
$('m71-memory').textContent='ALL RESET';
};

$('m71-save').onclick=()=>{
safeSave();
$('m71-save').textContent='SAVED';

setTimeout(()=>{
if($('m71-save')){
$('m71-save').textContent='SAVE MEMORY';
}
},1200);
};

$('m71-copy').onclick=()=>{
const report=JSON.stringify(lastReport,null,2);

const fallback=()=>{
const t=document.createElement('textarea');

t.value=report;
t.style.position='fixed';
t.style.opacity='0';

document.body.appendChild(t);
t.select();

try{
document.execCommand('copy');
}catch(e){}

t.remove();

$('m71-copy').textContent='COPIED';

setTimeout(()=>{
if($('m71-copy')){
$('m71-copy').textContent='COPY REPORT';
}
},1500);
};

if(navigator.clipboard?.writeText){
navigator.clipboard.writeText(report).then(()=>{
$('m71-copy').textContent='COPIED';

setTimeout(()=>{
if($('m71-copy')){
$('m71-copy').textContent='COPY REPORT';
}
},1500);

}).catch(fallback);
}else{
fallback();
}
};

loadPosition();
startDrag();

timer=setInterval(update,700);
update();

window.addEventListener('pagehide',()=>{
safeSave();
savePosition();
});

})();
