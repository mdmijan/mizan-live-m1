(function(){
'use strict';

const VERSION=65;
const ID='mizan-otc-v65';
const STYLE=ID+'-style';
const PREFIX='MIZAN_OTC_V65_';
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

for(const v of [64,63,62,61,60]){
document.getElementById('mizan-otc-v'+v)?.remove();
document.getElementById('mizan-otc-v'+v+'-style')?.remove();
}

const css=document.createElement('style');
css.id=STYLE;
css.textContent=`
#${ID}{position:fixed;z-index:2147483647;top:65px;left:6px;width:275px;max-width:calc(100vw - 12px);background:rgba(12,22,36,.96);color:#fff;border:1px solid #315b78;border-radius:10px;box-shadow:0 5px 22px #0009;font:11px Arial;user-select:none;overflow:hidden}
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
<div class="head" id="m65-drag">
<b>✦ MIZAN · ADAPTIVE MATCH V6.5</b>
<span><button id="m65-min">−</button> <button id="m65-close">×</button></span>
</div>
<div class="body">
<div class="top"><span class="asset" id="m65-asset">DETECTING</span><span id="m65-conn">CONNECTING</span></div>
<div class="price" id="m65-price">---</div>
<div class="line"><span class="muted">M1 COUNTDOWN</span><b id="m65-time">--</b></div>
<div class="signal yellow" id="m65-signal">LOADING HISTORY...</div>

<div class="section">
<div class="line"><b class="green">ROLLING REFERENCE</b><b id="m65-reference">WAIT</b></div>
<div class="line"><span class="muted">Reference Candles</span><b id="m65-refcount">0 / 5</b></div>
<div class="line"><span class="muted">Reference ID</span><b id="m65-refid">---</b></div>
<div class="line"><span class="muted">Reference Updated</span><b id="m65-refupdate">---</b></div>
<div class="line"><span class="muted">Historical GREEN</span><b class="green" id="m65-green">--</b></div>
<div class="line"><span class="muted">Historical RED</span><b class="red" id="m65-red">--</b></div>
<div class="line"><span class="muted">Pattern Matches</span><b id="m65-matches">0</b></div>
<div class="line"><span class="muted">Best Similarity</span><b id="m65-similarity">--</b></div>
<div class="reason" id="m65-detail">Waiting for rolling reference...</div>
</div>

<div class="stats">
<div class="stat"><span class="muted">WIN</span><b class="green" id="m65-win">0</b></div>
<div class="stat"><span class="muted">LOSS</span><b class="red" id="m65-loss">0</b></div>
<div class="stat"><span class="muted">WIN RATE</span><b id="m65-rate">--</b></div>
<div class="stat"><span class="muted">PENDING</span><b id="m65-pending">0</b></div>
</div>

<div class="section">
<div class="line"><b class="green">CHRONOLOGICAL BACKTEST</b><b id="m65-backtest">--</b></div>
<div class="line"><span class="muted">Correct / Wrong</span><b id="m65-correct">0 / 0</b></div>
<div class="line"><span class="muted">Test Signals</span><b id="m65-tests">0</b></div>
<div class="line"><span class="muted">Coverage</span><b id="m65-coverage">--</b></div>
<div class="line"><span class="muted">Historical Candles</span><b id="m65-history">0</b></div>
<div class="line"><span class="muted">Training Patterns</span><b id="m65-training">0</b></div>
</div>

<div class="line"><span class="muted">LAST RESULT</span><b id="m65-result">---</b></div>
<div class="line"><span class="muted">ENGINE</span><b class="green" id="m65-engine">STARTING</b></div>
<div class="foot">
<button id="m65-copy">COPY REPORT</button>
<button id="m65-reset">RESET PAIR</button>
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

let referenceFeature=null;
let referenceKey='';
let referenceUpdatedAt=null;
let referenceCount=0;
let referenceCandleTimes=[];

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
lastResult,
referenceKey,
referenceUpdatedAt,
referenceCount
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

referenceFeature=null;
referenceKey='';
referenceUpdatedAt=null;
referenceCount=0;
referenceCandleTimes=[];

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
open:v,
high:v,
low:v,
close:v,
firstTime:t,
lastTime:t,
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

function makeFeature(cs,start){
if(start<0||start+PATTERN_LENGTH>cs.length)return null;

const out=[];

for(let i=0;i<PATTERN_LENGTH;i++){
const c=cs[start+i];

const range=Math.max(
c.high-c.low,
Math.abs(c.close-c.open),
1e-12
);

const body=(c.close-c.open)/range;
const closePos=clamp((c.close-c.low)/range);
const upper=Math.max(0,c.high-Math.max(c.open,c.close))/range;
const lower=Math.max(0,Math.min(c.open,c.close)-c.low)/range;

out.push(body,closePos,clamp(upper),clamp(lower));
}

return out;
}

function featureKey(feature){
if(!feature)return '';

return feature.map((v,i)=>{
const n=Number(v).toFixed(3);
return n;
}).join('_');
}

function updateReference(closed){
if(closed.length<PATTERN_LENGTH)return false;

const start=closed.length-PATTERN_LENGTH;
const feature=makeFeature(closed,start);

if(!feature)return false;

const key=featureKey(feature);
const times=closed.slice(start).map(c=>c.time);

if(key===referenceKey&&
times.join(',')===referenceCandleTimes.join(',')){
return false;
}

referenceFeature=feature;
referenceKey=key;
referenceCandleTimes=times;
referenceUpdatedAt=Date.now();
referenceCount++;

return true;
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
time:sample.time,
index:sample.index
});
}

matches.sort((a,b)=>b.similarity-a.similarity);

const selected=matches.slice(0,MAX_NEIGHBORS);

let greenWeight=0;
let redWeight=0;
let greenCount=0;
let redCount=0;

for(const m of selected){
const weight=Math.pow(m.similarity,4);

if(m.label>0){
greenWeight+=weight;
greenCount++;
}else{
redWeight+=weight;
redCount++;
}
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
greenCount,
redCount,
greenRate,
redRate,
bestSimilarity,
selected,
confidence:Math.round(Math.max(greenRate,redRate)*100)
};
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

function runBacktest(cs,allSamples){
let correct=0;
let wrong=0;
let skipped=0;
let greenSignals=0;
let redSignals=0;

const start=Math.max(
PATTERN_LENGTH+MIN_MATCHES+5,
cs.length-BACKTEST_WINDOW
);

for(let i=start;i<cs.length;i++){
const feature=makeFeature(cs,i-PATTERN_LENGTH);

if(!feature)continue;

/*
Strict chronological rule:
প্রতিটি পরীক্ষার ক্ষেত্রে Query Pattern শুরু হওয়ার
আগে যেসব Sample-এর ফলাফল জানা ছিল শুধু সেগুলোই ব্যবহার হবে।
*/

const result=matchPattern(
feature,
allSamples,
i-PATTERN_LENGTH-1
);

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
const window=cs.length-start;

return{
correct,
wrong,
skipped,
tests,
greenSignals,
redSignals,
accuracy:tests?Number((correct/tests*100).toFixed(2)):0,
coverage:window>0?
Number((tests/window*100).toFixed(2)):0,
window,
totalCandles:cs.length,
method:'STRICT CHRONOLOGICAL ROLLING PATTERN MATCHING',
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

/*
Current Reference Pattern-এর পাঁচটি ক্যান্ডেলের
আগের পর্যন্ত থাকা Outcome-গুলোই Live Matching-এ থাকবে।
*/

const latestReferenceStart=cs.length-PATTERN_LENGTH;

examples=allSamples.filter(
s=>s.index<latestReferenceStart
);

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

function showWait(reason){
$('m65-signal').textContent='WAIT';
$('m65-signal').className='signal yellow';
$('m65-next')?.textContent='WAIT';

$('m65-green').textContent='--';
$('m65-red').textContent='--';
$('m65-matches').textContent='0';
$('m65-similarity').textContent='--';

$('m65-detail').textContent=reason;
}

function forecast(current,closed){
if(lastForecastKey===current.time)return;

lastForecastKey=current.time;

const updated=updateReference(closed);

if(updated){
updateHistory(closed);
}

if(!referenceFeature||examples.length<MIN_MATCHES){
showWait('NOT ENOUGH HISTORICAL PATTERNS');
return;
}

const result=matchPattern(referenceFeature,examples);

lastPrediction={
signal:result.signal,
greenRate:result.greenRate,
redRate:result.redRate,
greenCount:result.greenCount,
redCount:result.redCount,
matches:result.matches,
bestSimilarity:result.bestSimilarity,
confidence:result.confidence,
referenceKey,
referenceUpdatedAt,
time:current.time
};

$('m65-green').textContent=
(result.greenRate*100).toFixed(1)+'%';

$('m65-red').textContent=
(result.redRate*100).toFixed(1)+'%';

$('m65-matches').textContent=result.matches;

$('m65-similarity').textContent=
(result.bestSimilarity*100).toFixed(1)+'%';

$('m65-detail').textContent=
'Reference: latest '+PATTERN_LENGTH+' closed candles. '+
'Matched '+result.matches+' historical patterns. '+
'GREEN '+(result.greenRate*100).toFixed(1)+'% / '+
'RED '+(result.redRate*100).toFixed(1)+'%.';

if(result.signal==='WAIT'){
showWait('NO CLEAR HISTORICAL EDGE');
$('m65-detail').textContent=
'Reference updated. No sufficient directional edge. '+
'GREEN '+(result.greenRate*100).toFixed(1)+'% / '+
'RED '+(result.redRate*100).toFixed(1)+'%.';

safeSave();
return;
}

pending.push({
targetKey:current.time,
entryPrice:current.open,
signal:result.signal,
createdAt:Date.now(),
referenceKey
});

$('m65-signal').textContent=
result.signal+' · ADAPTIVE MATCH';

$('m65-signal').className=
'signal '+(result.signal==='GREEN'?'green':'red');

safeSave();
}

function updateUI(cs,ctx,remaining){
$('m65-asset').textContent=ctx.symbol;
$('m65-price').textContent=Number(ctx.quote.price).toFixed(5);

$('m65-time').textContent=
'00:'+String(Math.ceil(remaining)).padStart(2,'0');

$('m65-conn').textContent='LIVE';
$('m65-conn').style.color='#00ef9b';

$('m65-history').textContent=cs.length;
$('m65-training').textContent=examples.length;

$('m65-win').textContent=stats.win;
$('m65-loss').textContent=stats.loss;
$('m65-pending').textContent=pending.length;

const settled=stats.win+stats.loss;

$('m65-rate').textContent=settled?
(stats.win/settled*100).toFixed(1)+'%':'--';

$('m65-result').textContent=lastResult;

$('m65-backtest').textContent=backtestResult?
backtestResult.accuracy+'%':'--';

$('m65-correct').textContent=backtestResult?
backtestResult.correct+' / '+backtestResult.wrong:'0 / 0';

$('m65-tests').textContent=backtestResult?
backtestResult.tests:'0';

$('m65-coverage').textContent=backtestResult?
backtestResult.coverage+'%':'--';

$('m65-reference').textContent=
referenceFeature?'ACTIVE':'WAIT';

$('m65-refcount').textContent=
referenceFeature?'5 / 5':'0 / 5';

$('m65-refid').textContent=
referenceKey?referenceKey.slice(0,10):'---';

$('m65-refupdate').textContent=
referenceUpdatedAt?
new Date(referenceUpdatedAt).toLocaleTimeString():'---';

$('m65-engine').textContent='ADAPTIVE ROLLING MATCH';
$('m65-engine').style.color='#62e6bd';
}

function makeReport(ctx,cs,now){
return{
app:'MIZAN OTC V6.5 ADAPTIVE ROLLING PATTERN MATCHER',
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

adaptiveReference:{
type:'LATEST FIVE CLOSED CANDLES',
patternLength:PATTERN_LENGTH,
referenceKey,
referenceFeature,
referenceCandleTimes,
referenceUpdatedAt,
referenceUpdateCount:referenceCount,
pairSpecific:true,
rollingUpdate:true
},

patternSettings:{
patternLength:PATTERN_LENGTH,
minimumMatches:MIN_MATCHES,
minimumSimilarity:MIN_SIMILARITY,
minimumDirectionalEdge:MIN_EDGE,
maximumNeighbors:MAX_NEIGHBORS,
matchingMethod:'Weighted rolling historical similarity',
lookAheadBias:false
},

backtest:backtestResult,
liveStats:stats,
sessionStats:session,
pending,
lastResult,
prediction:lastPrediction,
dataTimestamp:now,

note:'Adaptive reference uses latest five completed candles. Historical similarity and backtest results are not guaranteed future probabilities.'
};
}

function update(){
if(!running)return;

const ctx=getReactData();

if(!ctx){
$('m65-conn').textContent='NO CHART DATA';
return;
}

if(!ctx.quote){
$('m65-conn').textContent='WAITING PRICE';
return;
}

if(ctx.symbol!==lastAsset){
if(lastAsset)safeSave();

lastAsset=ctx.symbol;
candlesMap=new Map();

loadPair(ctx.symbol);

$('m65-asset').textContent=ctx.symbol;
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
updateReference(closed);
showWait('ADAPTIVE REFERENCE MEMORY READY');
}

processClosed(cs,currentKey);

if(lastForecastKey!==currentKey){
forecast(current,closed);
}

}else{
showWait('COLLECTING HISTORICAL CANDLES');

$('m65-detail').textContent=
'Closed candles: '+closed.length+' / '+MIN_HISTORY+' required.';
}

updateUI(cs,ctx,remaining);

lastReport=makeReport(ctx,cs,now);
}

timer=setInterval(update,700);
update();

$('m65-min').onclick=()=>{
panel.classList.toggle('min');
};

$('m65-close').onclick=()=>{
running=false;
clearInterval(timer);
safeSave();
panel.remove();
document.getElementById(STYLE)?.remove();
};

$('m65-reset').onclick=()=>{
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

referenceFeature=null;
referenceKey='';
referenceUpdatedAt=null;
referenceCount=0;
referenceCandleTimes=[];

showWait('PAIR RESET');

$('m65-win').textContent='0';
$('m65-loss').textContent='0';
$('m65-rate').textContent='--';
$('m65-pending').textContent='0';
$('m65-training').textContent='0';

$('m65-reference').textContent='WAIT';
$('m65-refcount').textContent='0 / 5';
$('m65-refid').textContent='---';

safeSave();
};

$('m65-copy').onclick=()=>{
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

$('m65-copy').textContent='COPIED';

setTimeout(()=>{
if($('m65-copy'))$('m65-copy').textContent='COPY REPORT';
},1500);
};

if(navigator.clipboard?.writeText){
navigator.clipboard.writeText(report).then(()=>{
$('m65-copy').textContent='COPIED';

setTimeout(()=>{
if($('m65-copy'))$('m65-copy').textContent='COPY REPORT';
},1500);

}).catch(fallback);

}else{
fallback();
}
};

const drag=$('m65-drag');

let dragging=false;
let dx=0;
let dy=0;

drag.addEventListener('pointerdown',e=>{
if(e.target.tagName==='BUTTON')return;

dragging=true;

const r=panel.getBoundingClientRect();

dx=e.clientX-r.left;
dy=e.clientY-r.top;

try{
drag.setPointerCapture(e.pointerId);
}catch(e){}
});

drag.addEventListener('pointermove',e=>{
if(!dragging)return;

panel.style.left=
Math.max(0,Math.min(innerWidth-panel.offsetWidth,e.clientX-dx))+'px';

panel.style.top=
Math.max(0,Math.min(innerHeight-40,e.clientY-dy))+'px';
});

drag.addEventListener('pointerup',()=>{
dragging=false;
});

drag.addEventListener('pointercancel',()=>{
dragging=false;
});

window.addEventListener('pagehide',safeSave);

})();
