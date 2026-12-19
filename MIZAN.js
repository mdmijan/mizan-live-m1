(function(){
'use strict';

const VERSION=64;
const ID='mizan-otc-v64';
const STYLE=ID+'-style';
const PREFIX='MIZAN_OTC_V64_';
const SESSION_KEY=PREFIX+'GLOBAL_SESSION';
const PATTERN_LENGTH=5;
const MIN_HISTORY=45;
const MIN_MATCHES=5;
const MIN_SIMILARITY=.65;
const MIN_EDGE=.58;
const MAX_NEIGHBORS=30;
const MAX_MEMORY=5000;
const BACKTEST_WINDOW=350;

document.getElementById(ID)?.remove();
document.getElementById(STYLE)?.remove();
for(const v of [63,62,61,60]){
document.getElementById('mizan-otc-v'+v)?.remove();
document.getElementById('mizan-otc-v'+v+'-style')?.remove();
}

const css=document.createElement('style');
css.id=STYLE;
css.textContent=`
#${ID}{position:fixed;z-index:2147483647;top:65px;left:6px;width:265px;max-width:calc(100vw - 12px);background:rgba(12,22,36,.96);color:#fff;border:1px solid #315b78;border-radius:10px;box-shadow:0 5px 22px #0009;font:11px Arial;user-select:none;overflow:hidden}
#${ID} *{box-sizing:border-box}
#${ID} .head{padding:8px;background:linear-gradient(90deg,#087f8c,#2455a4);display:flex;justify-content:space-between;align-items:center;cursor:move;touch-action:none}
#${ID} button{border:0;border-radius:4px;background:#ffffff25;color:white;padding:4px 7px;font-size:11px;font-weight:bold}
#${ID} .body{padding:8px}
#${ID} .top,#${ID} .line{display:flex;justify-content:space-between;align-items:center;gap:5px;margin:5px 0}
#${ID} .asset{color:#9edaff;font-weight:bold}
#${ID} .muted{color:#9fb4c8}
#${ID} .price{font-size:18px;font-weight:bold;margin:5px 0}
#${ID} .signal{text-align:center;font-size:16px;font-weight:bold;padding:9px 5px;border-radius:6px;background:#ffffff12;margin:7px 0}
#${ID} .green{color:#00ef9b}
#${ID} .red{color:#ff657b}
#${ID} .yellow{color:#ffd166}
#${ID} .stats{display:grid;grid-template-columns:repeat(2,1fr);gap:5px;margin-top:7px}
#${ID} .stat{background:#ffffff0b;border-radius:5px;padding:7px 6px;display:flex;justify-content:space-between;gap:4px}
#${ID} .section{background:#ffffff0b;border-radius:6px;padding:7px;margin-top:7px}
#${ID} .big{font-size:14px;font-weight:bold}
#${ID} .reason{font-size:10px;line-height:1.5;color:#d6e5f4;overflow-wrap:anywhere}
#${ID} .foot{display:flex;gap:5px;margin-top:8px}
#${ID} .foot button{flex:1;padding:7px 2px;background:#245b78;font-size:9px}
#${ID}.min .body{display:none}
`;
document.head.appendChild(css);

const panel=document.createElement('div');
panel.id=ID;
panel.innerHTML=`
<div class="head" id="m64-drag">
<b>✦ MIZAN · HISTORICAL MATCH V6.4</b>
<span><button id="m64-min">−</button> <button id="m64-close">×</button></span>
</div>
<div class="body">
<div class="top"><span class="asset" id="m64-asset">DETECTING</span><span id="m64-conn">CONNECTING</span></div>
<div class="price" id="m64-price">---</div>
<div class="line"><span class="muted">M1 COUNTDOWN</span><b id="m64-time">--</b></div>
<div class="signal yellow" id="m64-signal">LOADING HISTORY...</div>

<div class="section">
<div class="line"><b class="green">NEXT CANDLE</b><b id="m64-next">WAIT</b></div>
<div class="line"><span class="muted">Historical GREEN</span><b class="green" id="m64-green">--</b></div>
<div class="line"><span class="muted">Historical RED</span><b class="red" id="m64-red">--</b></div>
<div class="line"><span class="muted">Pattern Matches</span><b id="m64-matches">0</b></div>
<div class="line"><span class="muted">Best Similarity</span><b id="m64-similarity">--</b></div>
<div class="reason" id="m64-detail">Waiting for historical patterns...</div>
</div>

<div class="stats">
<div class="stat"><span class="muted">WIN</span><b class="green" id="m64-win">0</b></div>
<div class="stat"><span class="muted">LOSS</span><b class="red" id="m64-loss">0</b></div>
<div class="stat"><span class="muted">WIN RATE</span><b id="m64-rate">--</b></div>
<div class="stat"><span class="muted">PENDING</span><b id="m64-pending">0</b></div>
</div>

<div class="section">
<div class="line"><b class="green">HISTORICAL BACKTEST</b><b id="m64-backtest">--</b></div>
<div class="line"><span class="muted">Correct / Wrong</span><b id="m64-correct">0 / 0</b></div>
<div class="line"><span class="muted">Test Signals</span><b id="m64-tests">0</b></div>
<div class="line"><span class="muted">Historical Candles</span><b id="m64-history">0</b></div>
<div class="line"><span class="muted">Training Patterns</span><b id="m64-training">0</b></div>
</div>

<div class="line"><span class="muted">LAST RESULT</span><b id="m64-result">---</b></div>
<div class="line"><span class="muted">ENGINE</span><b class="green" id="m64-engine">STARTING</b></div>
<div class="foot">
<button id="m64-copy">COPY REPORT</button>
<button id="m64-reset">RESET PAIR</button>
</div>
</div>`;
document.body.appendChild(panel);

const $=id=>document.getElementById(id);

let running=true;
let timer=null;
let store=null;
let lastAsset='';
let candlesMap=new Map();
let examples=[];
let pending=[];
let processedKeys=new Set();
let stats={win:0,loss:0,draw:0};
let session={win:0,loss:0,draw:0};
let lastForecastKey=null;
let lastResult='---';
let lastPrediction=null;
let backtestResult=null;
let backtestCount=0;
let lastReport={};
let lastSource='--';
let lastSpan=0;
let seeded=false;

function pairKey(symbol){
return PREFIX+String(symbol).replace(/[^a-zA-Z0-9_-]/g,'_');
}

function safeSave(){
if(!lastAsset)return;
try{
localStorage.setItem(pairKey(lastAsset),JSON.stringify({
version:VERSION,
symbol:lastAsset,
stats,
pending,
lastResult
}));
localStorage.setItem(SESSION_KEY,JSON.stringify(session));
}catch(e){}
}

function loadPair(symbol){
examples=[];
pending=[];
processedKeys=new Set();
stats={win:0,loss:0,draw:0};
lastForecastKey=null;
lastResult='---';
lastPrediction=null;
backtestResult=null;
backtestCount=0;
seeded=false;

try{
const raw=localStorage.getItem(pairKey(symbol));
if(raw){
const d=JSON.parse(raw);
stats=d.stats||stats;
pending=Array.isArray(d.pending)?d.pending:[];
lastResult=d.lastResult||'---';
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
if(typeof candidate==='string'&&candidate.length>2)symbol=candidate;

if(Array.isArray(p.historyPoints)){
if(!best||p.historyPoints.length>best.points.length){
best={symbol:candidate||symbol,points:p.historyPoints};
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
if(candidate&&typeof candidate.getState==='function')storeFound=candidate;
if(v&&typeof v.getState==='function')storeFound=v;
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
quote={time:qt,price:qp};
}else quote=null;
}

if(!quote&&combined.length){
const p=combined[combined.length-1];
quote={time:p.time,price:p.value};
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
const sec=Math.floor(t);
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

function clamp(v,min=0,max=1){
return Math.max(min,Math.min(max,v));
}

/*
প্রতি ক্যান্ডেলের চারটি বৈশিষ্ট্য:
1. Signed body / range
2. Close position
3. Upper wick / range
4. Lower wick / range
শেষ পাঁচটি ক্যান্ডেল মিলে একটি Pattern Feature।
*/
function makeFeature(cs,start){
if(start<0||start+PATTERN_LENGTH>cs.length)return null;

const out=[];

for(let i=0;i<PATTERN_LENGTH;i++){
const c=cs[start+i];
const range=Math.max(c.high-c.low,Math.abs(c.close-c.open),1e-12);
const body=(c.close-c.open)/range;
const closePos=clamp((c.close-c.low)/range);
const upper=Math.max(0,c.high-Math.max(c.open,c.close))/range;
const lower=Math.max(0,Math.min(c.open,c.close)-c.low)/range;

out.push(body,closePos,clamp(upper),clamp(lower));
}

return out;
}

function similarity(a,b){
if(!a||!b||a.length!==b.length)return 0;

let distance=0;

for(let i=0;i<a.length;i++){
let d=Math.abs(a[i]-b[i]);

if(i%4===0)d*=.5;
distance+=d;
}

distance/=a.length;
return clamp(1-distance);
}

function buildSamples(cs){
const samples=[];

for(let target=PATTERN_LENGTH;target<cs.length;target++){
const label=direction(cs[target]);
if(!label)continue;

const feature=makeFeature(cs,target-PATTERN_LENGTH);
if(!feature)continue;

samples.push({
feature,
label,
time:cs[target].time,
index:target
});
}

return samples.slice(-MAX_MEMORY);
}

function matchPattern(feature,samples,maxIndex=Infinity){
const matches=[];

for(const sample of samples){
if(sample.index>maxIndex)continue;

const sim=similarity(feature,sample.feature);
if(sim<MIN_SIMILARITY)continue;

matches.push({
similarity:sim,
label:sample.label,
time:sample.time
});
}

matches.sort((a,b)=>b.similarity-a.similarity);
const selected=matches.slice(0,MAX_NEIGHBORS);

let greenWeight=0;
let redWeight=0;

for(const m of selected){
const weight=Math.pow(m.similarity,4);
if(m.label>0)greenWeight+=weight;
else redWeight+=weight;
}

const total=greenWeight+redWeight;
const greenRate=total?greenWeight/total:0;
const redRate=total?redWeight/total:0;
const bestSimilarity=selected[0]?.similarity||0;

let signal='WAIT';

if(selected.length>=MIN_MATCHES&&bestSimilarity>=MIN_SIMILARITY){
if(greenRate>=MIN_EDGE)signal='GREEN';
else if(redRate>=MIN_EDGE)signal='RED';
}

return{
signal,
matches:selected.length,
greenRate,
redRate,
bestSimilarity,
selected,
confidence:Math.round(Math.max(greenRate,redRate)*100)
};
}

function runBacktest(cs,allSamples){
let correct=0;
let wrong=0;
let skipped=0;
let greenSignals=0;
let redSignals=0;

const start=Math.max(PATTERN_LENGTH+MIN_MATCHES+5,cs.length-BACKTEST_WINDOW);

for(let i=start;i<cs.length;i++){
const feature=makeFeature(cs,i-PATTERN_LENGTH);
if(!feature)continue;

const result=matchPattern(feature,allSamples,i-PATTERN_LENGTH-1);
const actual=direction(cs[i]);

if(!actual){
skipped++;
continue;
}

if(result.signal==='WAIT'){
skipped++;
continue;
}

if(result.signal==='GREEN')greenSignals++;
if(result.signal==='RED')redSignals++;

const predicted=result.signal==='GREEN'?1:-1;

if(predicted===actual)correct++;
else wrong++;
}

const tests=correct+wrong;

return{
correct,
wrong,
skipped,
tests,
greenSignals,
redSignals,
accuracy:tests?Number((correct/tests*100).toFixed(2)):0,
coverage:(cs.length-start)>0?
Number((tests/(cs.length-start)*100).toFixed(2)):0,
window:cs.length-start,
totalCandles:cs.length,
method:'CHRONOLOGICAL HISTORICAL PATTERN MATCHING',
patternLength:PATTERN_LENGTH,
minimumMatches:MIN_MATCHES,
minimumSimilarity:MIN_SIMILARITY,
minimumEdge:MIN_EDGE,
lookAhead:false
};
}

function updateHistory(cs){
if(cs.length<MIN_HISTORY)return;
if(backtestCount===cs.length&&backtestResult)return;

const allSamples=buildSamples(cs);
examples=allSamples.filter(s=>s.index<cs.length-PATTERN_LENGTH);
backtestResult=runBacktest(cs,allSamples);
backtestCount=cs.length;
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

if(actual)outcome=actual===predicted?'WIN':'LOSS';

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

function forecast(current,closed){
if(lastForecastKey===current.time)return;
lastForecastKey=current.time;

const feature=makeFeature(closed,closed.length-PATTERN_LENGTH);

if(!feature||examples.length<MIN_MATCHES){
showWait('NOT ENOUGH HISTORICAL PATTERNS');
return;
}

const result=matchPattern(feature,examples);

lastPrediction={
signal:result.signal,
greenRate:result.greenRate,
redRate:result.redRate,
matches:result.matches,
bestSimilarity:result.bestSimilarity,
confidence:result.confidence,
time:current.time
};

$('m64-green').textContent=(result.greenRate*100).toFixed(1)+'%';
$('m64-red').textContent=(result.redRate*100).toFixed(1)+'%';
$('m64-matches').textContent=result.matches;
$('m64-similarity').textContent=(result.bestSimilarity*100).toFixed(1)+'%';

$('m64-detail').textContent=
'Matched '+result.matches+' similar historical patterns. '+
'GREEN '+(result.greenRate*100).toFixed(1)+'% / '+
'RED '+(result.redRate*100).toFixed(1)+'%.';

if(result.signal==='WAIT'){
showWait('NO CLEAR HISTORICAL EDGE');
safeSave();
return;
}

pending.push({
targetKey:current.time,
entryPrice:current.open,
signal:result.signal,
createdAt:Date.now()
});

$('m64-signal').textContent=result.signal+' · HISTORICAL MATCH';
$('m64-signal').className='signal '+(result.signal==='GREEN'?'green':'red');
$('m64-next').textContent=result.signal;
safeSave();
}

function showWait(reason){
$('m64-signal').textContent='WAIT';
$('m64-signal').className='signal yellow';
$('m64-next').textContent='WAIT';
$('m64-green').textContent='--';
$('m64-red').textContent='--';
$('m64-matches').textContent='0';
$('m64-similarity').textContent='--';
$('m64-detail').textContent=reason;
}

function updateUI(cs,ctx,remaining){
$('m64-asset').textContent=ctx.symbol;
$('m64-price').textContent=Number(ctx.quote.price).toFixed(5);
$('m64-time').textContent='00:'+String(Math.ceil(remaining)).padStart(2,'0');
$('m64-conn').textContent='LIVE';
$('m64-conn').style.color='#00ef9b';

$('m64-history').textContent=cs.length;
$('m64-training').textContent=examples.length;
$('m64-win').textContent=stats.win;
$('m64-loss').textContent=stats.loss;
$('m64-pending').textContent=pending.length;

const settled=stats.win+stats.loss;
$('m64-rate').textContent=settled?
(stats.win/settled*100).toFixed(1)+'%':'--';

$('m64-result').textContent=lastResult;
$('m64-backtest').textContent=backtestResult?
backtestResult.accuracy+'%':'--';

$('m64-correct').textContent=backtestResult?
backtestResult.correct+' / '+backtestResult.wrong:'0 / 0';

$('m64-tests').textContent=backtestResult?
backtestResult.tests:'0';

$('m64-engine').textContent='HISTORICAL PATTERN MATCH';
$('m64-engine').style.color='#62e6bd';
}

function makeReport(ctx,cs,now){
return{
app:'MIZAN OTC V6.4 HISTORICAL PATTERN MATCHER',
time:new Date().toISOString(),
symbol:ctx.symbol,
price:ctx.quote.price,
historyPoints:ctx.points.length,
historySource:ctx.source,
initialPoints:ctx.initialLength,
propsHistoryPoints:ctx.historyLength,
totalCandles:cs.length,
historyHours:lastSpan,
trainingPatterns:examples.length,
patternSettings:{
patternLength:PATTERN_LENGTH,
minimumMatches:MIN_MATCHES,
minimumSimilarity:MIN_SIMILARITY,
minimumDirectionalEdge:MIN_EDGE,
maximumNeighbors:MAX_NEIGHBORS,
matchingMethod:'Weighted historical similarity',
lookAheadBias:false
},
backtest:backtestResult,
liveStats:stats,
sessionStats:session,
pending,
lastResult,
prediction:lastPrediction,
dataTimestamp:now,
note:'Historical pattern frequency is not a guaranteed future probability. Read-only analysis.'
};
}

function update(){
if(!running)return;

const ctx=getReactData();

if(!ctx){
$('m64-conn').textContent='NO CHART DATA';
return;
}

if(!ctx.quote){
$('m64-conn').textContent='WAITING PRICE';
return;
}

if(ctx.symbol!==lastAsset){
if(lastAsset)safeSave();

lastAsset=ctx.symbol;
candlesMap=new Map();
loadPair(ctx.symbol);

$('m64-asset').textContent=ctx.symbol;
showWait('LOADING PAIR HISTORY');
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

lastSource=ctx.source+' + historyPoints';
lastSpan=cs.length>1?
(cs[cs.length-1].time-cs[0].time)/3600:0;

if(closed.length>=MIN_HISTORY){
if(backtestCount!==closed.length||!backtestResult){
updateHistory(closed);
}

if(!seeded){
seeded=true;
showWait('HISTORICAL PATTERN MEMORY READY');
}

processClosed(cs,currentKey);

if(lastForecastKey!==currentKey){
forecast(current,closed);
}
}else{
showWait('COLLECTING HISTORICAL CANDLES');
$('m64-detail').textContent=
'Closed candles: '+closed.length+' / '+MIN_HISTORY+' required.';
}

updateUI(cs,ctx,remaining);
lastReport=makeReport(ctx,cs,now);
}

timer=setInterval(update,700);
update();

$('m64-min').onclick=()=>panel.classList.toggle('min');

$('m64-close').onclick=()=>{
running=false;
clearInterval(timer);
safeSave();
panel.remove();
document.getElementById(STYLE)?.remove();
};

$('m64-reset').onclick=()=>{
if(!confirm('এই Pair-এর Win/Loss, Pending এবং Learning State Reset করবেন?'))return;

try{
localStorage.removeItem(pairKey(lastAsset));
}catch(e){}

examples=[];
pending=[];
processedKeys=new Set();
stats={win:0,loss:0,draw:0};
lastForecastKey=null;
lastResult='RESET';
lastPrediction=null;
backtestResult=null;
backtestCount=0;
seeded=false;

showWait('PAIR RESET');
$('m64-win').textContent='0';
$('m64-loss').textContent='0';
$('m64-rate').textContent='--';
$('m64-pending').textContent='0';
$('m64-training').textContent='0';

safeSave();
};

$('m64-copy').onclick=()=>{
const report=JSON.stringify(lastReport,null,2);

const fallback=()=>{
const t=document.createElement('textarea');
t.value=report;
t.style.position='fixed';
t.style.opacity='0';
document.body.appendChild(t);
t.select();

try{document.execCommand('copy');}catch(e){}

t.remove();
$('m64-copy').textContent='COPIED';
setTimeout(()=>{
if($('m64-copy'))$('m64-copy').textContent='COPY REPORT';
},1500);
};

if(navigator.clipboard?.writeText){
navigator.clipboard.writeText(report).then(()=>{
$('m64-copy').textContent='COPIED';
setTimeout(()=>{
if($('m64-copy'))$('m64-copy').textContent='COPY REPORT';
},1500);
}).catch(fallback);
}else{
fallback();
}
};

const drag=$('m64-drag');
let dragging=false;
let dx=0;
let dy=0;

drag.addEventListener('pointerdown',e=>{
if(e.target.tagName==='BUTTON')return;

dragging=true;
const r=panel.getBoundingClientRect();
dx=e.clientX-r.left;
dy=e.clientY-r.top;

try{drag.setPointerCapture(e.pointerId);}catch(e){}
});

drag.addEventListener('pointermove',e=>{
if(!dragging)return;

panel.style.left=Math.max(0,Math.min(innerWidth-panel.offsetWidth,e.clientX-dx))+'px';
panel.style.top=Math.max(0,Math.min(innerHeight-40,e.clientY-dy))+'px';
});

drag.addEventListener('pointerup',()=>dragging=false);
drag.addEventListener('pointercancel',()=>dragging=false);

window.addEventListener('pagehide',safeSave);

})();
