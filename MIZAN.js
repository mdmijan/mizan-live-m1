(function(){
'use strict';

const ID='mizan-otc-v50';
const STYLE='mizan-otc-v50-style';
const PREFIX='MIZAN_OTC_V50_';

document.getElementById(ID)?.remove();
document.getElementById(STYLE)?.remove();

const css=document.createElement('style');
css.id=STYLE;
css.textContent=`
#mizan-v50{position:fixed;top:75px;left:8px;width:250px;max-width:calc(100vw - 16px);z-index:2147483647;background:linear-gradient(145deg,#101a30,#172d43);color:#fff;border:1px solid #315b78;border-radius:11px;box-shadow:0 7px 25px #0009;font:11px Arial,sans-serif;overflow:hidden;user-select:none}
#mizan-v50 *{box-sizing:border-box}
#mizan-v50 .head{padding:7px 9px;background:linear-gradient(90deg,#087f8c,#2455a4);display:flex;justify-content:space-between;align-items:center;cursor:move;touch-action:none}
#mizan-v50 .brand{font-size:11px;font-weight:bold}
#mizan-v50 button{border:0;border-radius:5px;background:#ffffff20;color:white;padding:4px 7px;font-weight:bold}
#mizan-v50 .body{padding:7px 9px}
#mizan-v50 .top{display:flex;justify-content:space-between;gap:5px}
#mizan-v50 .asset{color:#9edaff;font-weight:bold;overflow:hidden;text-overflow:ellipsis}
#mizan-v50 .muted{color:#9fb4c8}
#mizan-v50 .price{font-size:19px;font-weight:bold;margin:3px 0}
#mizan-v50 .signal{font-size:15px;font-weight:bold;text-align:center;padding:6px;border-radius:6px;background:#ffffff12;margin:5px 0}
#mizan-v50 .green{color:#00ef9b}
#mizan-v50 .red{color:#ff657b}
#mizan-v50 .line{display:flex;justify-content:space-between;gap:5px;margin:4px 0}
#mizan-v50 .grid{display:grid;grid-template-columns:1fr 1fr;gap:3px 10px;margin-top:5px}
#mizan-v50 .stat{display:flex;justify-content:space-between;gap:4px;padding:3px 0;border-bottom:1px solid #ffffff12}
#mizan-v50 .models{margin-top:6px;padding:5px;background:#ffffff0b;border-radius:6px}
#mizan-v50 .model{display:flex;justify-content:space-between;padding:3px 0;border-bottom:1px solid #ffffff12}
#mizan-v50 .foot{display:flex;gap:5px;margin-top:6px}
#mizan-v50 .foot button{flex:1;padding:6px 2px;background:#245b78;font-size:10px}
#mizan-v50 .learning{color:#62e6bd;font-weight:bold}
#mizan-v50 .pulse{animation:mizanpulse50 1.5s infinite}
#mizan-v50.min .body{display:none}
@keyframes mizanpulse50{0%,100%{opacity:1}50%{opacity:.55}}
`;
document.head.appendChild(css);

const panel=document.createElement('div');
panel.id='mizan-v50';
panel.innerHTML=`
<div class="head" id="mizan-v50-drag">
<span class="brand">✦ MIZAN OTC INTELLIGENCE V5</span>
<span><button id="mizan50-min">−</button> <button id="mizan50-close">×</button></span>
</div>
<div class="body">
<div class="top"><span class="asset" id="m50-asset">DETECTING</span><span class="muted" id="m50-conn">CONNECTING</span></div>
<div class="price" id="m50-price">---</div>
<div class="line"><span class="muted">M1 COUNTDOWN</span><b id="m50-time">--</b></div>
<div class="signal pulse" id="m50-signal">INITIALIZING...</div>
<div class="grid">
<div class="stat"><span class="muted">NEXT M1</span><b id="m50-next">WAIT</b></div>
<div class="stat"><span class="muted">CONFIDENCE</span><b id="m50-conf">---</b></div>
<div class="stat"><span class="muted">WIN</span><b class="green" id="m50-win">0</b></div>
<div class="stat"><span class="muted">LOSS</span><b class="red" id="m50-loss">0</b></div>
<div class="stat"><span class="muted">DRAW</span><b id="m50-draw">0</b></div>
<div class="stat"><span class="muted">ACCURACY</span><b id="m50-accuracy">---</b></div>
<div class="stat"><span class="muted">MEMORY</span><b id="m50-memory">0</b></div>
<div class="stat"><span class="muted">PENDING</span><b id="m50-pending">0</b></div>
</div>
<div class="models">
<div class="line"><b class="learning">MODEL PERFORMANCE</b><span class="muted" id="m50-model-total">0 tests</span></div>
<div class="model"><span>CANDLE</span><b id="m50-candle">--</b></div>
<div class="model"><span>MOMENTUM</span><b id="m50-momentum">--</b></div>
<div class="model"><span>PATTERN</span><b id="m50-pattern">--</b></div>
<div class="model"><span>MICRO TICK</span><b id="m50-micro">--</b></div>
</div>
<div class="line"><span class="muted">LAST RESULT</span><b id="m50-result">---</b></div>
<div class="line"><span class="muted">LEARNING ENGINE</span><b id="m50-engine" class="learning">STARTING</b></div>
<div class="foot"><button id="m50-copy">COPY REPORT</button><button id="m50-reset">RESET MEMORY</button></div>
</div>`;
document.body.appendChild(panel);

const $=id=>document.getElementById(id);

let running=true;
let store=null;
let lastAsset='';
let sessionCandles=new Map();
let examples=[];
let learnedKeys=new Set();
let processedKeys=new Set();
let pending=[];
let stats={win:0,loss:0,draw:0};
let modelStats={};
let lastResult='---';
let lastForecastKey=null;
let latest={};
let seeded=false;
let timer=null;

const MODEL_NAMES=['candle','momentum','pattern','micro'];
const BASE_WEIGHTS={candle:.30,momentum:.25,pattern:.30,micro:.15};

function blankModels(){
const o={};
for(const m of MODEL_NAMES)o[m]={correct:0,wrong:0};
return o;
}

function storageKey(symbol){
return PREFIX+String(symbol).replace(/[^a-zA-Z0-9_-]/g,'_');
}

function saveMemory(){
if(!lastAsset)return;
try{
localStorage.setItem(storageKey(lastAsset),JSON.stringify({
version:5,
symbol:lastAsset,
examples:examples.slice(-400),
learnedKeys:[...learnedKeys].slice(-3000),
stats,
modelStats,
pending,
lastResult
}));
}catch(e){
try{
examples=examples.slice(-150);
localStorage.setItem(storageKey(lastAsset),JSON.stringify({
version:5,symbol:lastAsset,examples,learnedKeys:[...learnedKeys].slice(-1000),stats,modelStats,pending,lastResult
}));
}catch(e2){}
}
}

function loadMemory(symbol){
examples=[];
learnedKeys=new Set();
processedKeys=new Set();
pending=[];
stats={win:0,loss:0,draw:0};
modelStats=blankModels();
lastResult='---';
lastForecastKey=null;
seeded=false;

try{
const raw=localStorage.getItem(storageKey(symbol));
if(!raw)return;
const data=JSON.parse(raw);
if(data.version!==5)return;
examples=Array.isArray(data.examples)?data.examples:[];
learnedKeys=new Set(data.learnedKeys||[]);
stats=data.stats||stats;
modelStats=data.modelStats||blankModels();
pending=Array.isArray(data.pending)?data.pending:[];
lastResult=data.lastResult||'---';
}catch(e){}
}

function findContext(){
const root=document.querySelector('#graph');
if(!root)return null;

let best=null;
let bestLength=-1;
let foundStore=null;

for(const el of [root,...root.querySelectorAll('*')]){
for(const k of Object.keys(el)){
if(!k.startsWith('__reactFiber$')&&!k.startsWith('__reactInternalInstance$'))continue;

for(let f=el[k];f;f=f.return){
const p=f.memoizedProps;
if(p&&typeof p.symbol==='string'&&p.symbol&&Array.isArray(p.historyPoints)){
if(p.historyPoints.length>bestLength){
best={symbol:p.symbol,points:p.historyPoints};
bestLength=p.historyPoints.length;
}
}
for(let h=f.memoizedState;h;h=h.next){
const v=h.memoizedState;
const s=v?.[1]?.[0];
if(s&&typeof s.getState==='function')foundStore=s;
if(v&&typeof v.getState==='function')foundStore=v;
}
}
}
}

if(foundStore)store=foundStore;
if(!store||!best)return null;

try{
const state=store.getState();
const quote=state.quotes?.quoteBySymbol?.[best.symbol];
if(!quote)return null;
return{symbol:best.symbol,points:best.points,quote};
}catch(e){return null;}
}

function addTick(t,v){
t=Number(t);
v=Number(v);
if(!Number.isFinite(t)||!Number.isFinite(v)||v<=0)return;

const key=Math.floor(t/60)*60;
const sec=Math.floor(t);
let c=sessionCandles.get(key);

if(!c){
c={time:key,seconds:new Map(),seen:new Set(),open:v,high:v,low:v,close:v,firstTime:t,lastTime:t};
sessionCandles.set(key,c);
}

const tickKey=t.toFixed(4)+'_'+v;
if(c.seen.has(tickKey))return;
c.seen.add(tickKey);

let s=c.seconds.get(sec);
if(!s){
s={time:sec,first:v,last:v,high:v,low:v,count:0};
c.seconds.set(sec,s);
}
s.last=v;
s.high=Math.max(s.high,v);
s.low=Math.min(s.low,v);
s.count++;

if(t<c.firstTime||(t===c.firstTime&&c.seen.size===1)){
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
const sorted=points.slice().filter(p=>Number.isFinite(Number(p?.time))&&Number.isFinite(Number(p?.value))).sort((a,b)=>Number(a.time)-Number(b.time));
for(const p of sorted)addTick(p.time,p.value);
if(quote)addTick(quote.time,quote.price);
}

function getCandles(){
return [...sessionCandles.values()].sort((a,b)=>a.time-b.time);
}

function candleDirection(c){
const diff=c.close-c.open;
if(Math.abs(diff)<1e-12)return 0;
return diff>0?1:-1;
}

function makeMicro(c){
const bins=Array(12).fill(0);
const counts=Array(12).fill(0);
const secs=[...c.seconds.values()].sort((a,b)=>a.time-b.time);
const range=Math.max(c.high-c.low,Math.abs(c.close-c.open),1e-12);

for(const s of secs){
const index=Math.max(0,Math.min(11,Math.floor((s.time-c.time)/5)));
bins[index]+=(s.last-c.open)/range;
counts[index]++;
}
return bins.map((v,i)=>counts[i]?Math.max(-1,Math.min(1,v/counts[i])):0);
}

function extractFeature(candles){
if(candles.length<4)return null;
const last=candles.slice(-4);
const directions=last.map(c=>{
const range=Math.max(c.high-c.low,1e-12);
return Math.max(-1,Math.min(1,(c.close-c.open)/range));
});
return{directions,micro:makeMicro(last[3])};
}

function similarity(a,b){
let d=0;
for(let i=0;i<4;i++)d+=Math.abs(a.directions[i]-b.directions[i])*.12;
for(let i=0;i<12;i++)d+=Math.abs(a.micro[i]-b.micro[i])*.04;
return Math.max(0,1-d);
}

function clamp(v,min=-1,max=1){
return Math.max(min,Math.min(max,v));
}

function getModelWeights(){
const weights={};
let sum=0;
for(const m of MODEL_NAMES){
const s=modelStats[m]||{correct:0,wrong:0};
const total=s.correct+s.wrong;
const accuracy=total?(s.correct+2)/(total+4):.5;
const adjustment=total?clamp((accuracy-.5)*1.4,-.25,.25):0;
weights[m]=BASE_WEIGHTS[m]*(1+adjustment);
sum+=weights[m];
}
for(const m of MODEL_NAMES)weights[m]/=sum||1;
return weights;
}

function calculateForecast(candles){
if(candles.length<16)return null;

const feature=extractFeature(candles);
if(!feature)return null;

const last=candles[candles.length-1];
const n=candles.length;
const ranges=candles.slice(-15).map(c=>Math.max(c.high-c.low,1e-12));
const avgRange=ranges.reduce((a,b)=>a+b,0)/ranges.length;

const weights=[.1,.15,.25,.5];
let candleScore=0;
for(let i=0;i<4;i++)candleScore+=feature.directions[i]*weights[i];

const m5=(last.close-candles[n-6].close)/avgRange;
const m15=(last.close-candles[n-16].close)/avgRange;
const momentumScore=Math.tanh(m5*.25+m15*.12);

let memoryScore=0;
let memoryWeight=0;
let matches=0;

for(const ex of examples){
const sim=similarity(feature,ex.feature);
if(sim<.35)continue;
const w=sim*sim;
memoryScore+=ex.label*w;
memoryWeight+=w;
matches++;
}

const patternScore=memoryWeight?clamp(memoryScore/memoryWeight):0;

const micro=feature.micro;
const early=micro.slice(0,4).reduce((a,b)=>a+b,0)/4;
const late=micro.slice(8,12).reduce((a,b)=>a+b,0)/4;
const microScore=clamp((late-early)*1.5);

const scores={
candle:clamp(candleScore),
momentum:clamp(momentumScore),
pattern:patternScore,
micro:microScore
};

const modelWeights=getModelWeights();
let score=0;
for(const m of MODEL_NAMES)score+=scores[m]*modelWeights[m];

let agreement=0;
for(const m of MODEL_NAMES){
if(Math.sign(scores[m])===Math.sign(score)&&Math.abs(scores[m])>.08)agreement++;
}

let signal='WAIT';
if(score>.12)signal='GREEN';
else if(score<-.12)signal='RED';

const confidence=Math.min(95,Math.round(50+Math.abs(score)*42+agreement*1.5));

return{signal,score,confidence,feature,scores,modelWeights,matches,agreement};
}

function learnCandle(candles,index){
if(index<4)return;
const target=candles[index];
if(learnedKeys.has(target.time))return;

const feature=extractFeature(candles.slice(0,index));
if(!feature)return;

const label=candleDirection(target);
if(label===0)return;

examples.push({
feature,
label,
time:target.time
});
learnedKeys.add(target.time);
if(examples.length>400)examples.shift();
}

function validatePending(closedCandle){
const remaining=[];

for(const p of pending){
if(p.targetKey!==closedCandle.time){
remaining.push(p);
continue;
}

const diff=closedCandle.close-p.entryPrice;
let outcome='DRAW';

if(Math.abs(diff)>1e-12){
outcome=((p.signal==='GREEN'&&diff>0)||(p.signal==='RED'&&diff<0))?'WIN':'LOSS';
}

if(outcome==='WIN')stats.win++;
else if(outcome==='LOSS')stats.loss++;
else stats.draw++;

lastResult=outcome;

for(const m of MODEL_NAMES){
const vote=Number(p.modelScores?.[m]||0);
if(Math.abs(vote)<.05)continue;
if(Math.sign(vote)===Math.sign(diff)&&outcome!=='DRAW')modelStats[m].correct++;
else if(outcome!=='DRAW')modelStats[m].wrong++;
}

}
pending=remaining;
}

function processClosedCandles(candles,currentKey){
const closed=candles.filter(c=>c.time<currentKey);

for(let i=0;i<closed.length;i++){
const c=closed[i];
if(!processedKeys.has(c.time)){
validatePending(c);
processedKeys.add(c.time);
}
if(!learnedKeys.has(c.time))learnCandle(closed,i);
}
}

function forecastNext(current,closedCandles){
if(lastForecastKey===current.time)return;
lastForecastKey=current.time;

const result=calculateForecast(closedCandles);

if(!result||!['GREEN','RED'].includes(result.signal)){
$('m50-signal').textContent='COLLECTING DATA';
$('m50-signal').className='signal pulse';
$('m50-next').textContent='WAIT';
$('m50-conf').textContent='---';
return;
}

const entryPrice=Number(current.open);
if(!Number.isFinite(entryPrice)||entryPrice<=0)return;

pending.push({
symbol:lastAsset,
signal:result.signal,
targetKey:current.time,
entryPrice,
score:result.score,
confidence:result.confidence,
modelScores:result.scores,
createdAt:Date.now()
});

$('m50-signal').textContent=result.signal;
$('m50-signal').className='signal pulse '+(result.signal==='GREEN'?'green':'red');
$('m50-next').textContent=result.signal+' LOCKED';
$('m50-conf').textContent=result.confidence+'%';
saveMemory();
}

function modelAccuracy(m){
const s=modelStats[m]||{correct:0,wrong:0};
const total=s.correct+s.wrong;
return total?(s.correct/total*100).toFixed(0)+'%':'NEW';
}

function updateStats(){
const total=stats.win+stats.loss;
$('m50-win').textContent=stats.win;
$('m50-loss').textContent=stats.loss;
$('m50-draw').textContent=stats.draw;
$('m50-accuracy').textContent=total?(stats.win/total*100).toFixed(1)+'%':'---';
$('m50-pending').textContent=pending.length;
$('m50-memory').textContent=examples.length;
$('m50-result').textContent=lastResult;

$('m50-candle').textContent=modelAccuracy('candle');
$('m50-momentum').textContent=modelAccuracy('momentum');
$('m50-pattern').textContent=modelAccuracy('pattern');
$('m50-micro').textContent=modelAccuracy('micro');

let tests=0;
for(const m of MODEL_NAMES)tests+=modelStats[m].correct+modelStats[m].wrong;
$('m50-model-total').textContent=tests+' tests';
}

function update(){
if(!running)return;

const d=findContext();
if(!d){
$('m50-conn').textContent='NO DATA';
$('m50-signal').textContent='WAITING FOR CHART';
return;
}

const {symbol,points,quote}=d;
const price=Number(quote.price);
const time=Number(quote.time);
if(!Number.isFinite(price)||!Number.isFinite(time))return;

if(symbol!==lastAsset){
lastAsset=symbol;
sessionCandles=new Map();
loadMemory(symbol);
$('m50-asset').textContent=symbol;
$('m50-signal').textContent='PAIR MEMORY LOADED';
$('m50-next').textContent='WAITING';
$('m50-conf').textContent='---';
}

ingest(points,quote);

const candles=getCandles();
if(!candles.length)return;

const currentKey=Math.floor(time/60)*60;
const current=sessionCandles.get(currentKey);
if(!current)return;

const remaining=Math.max(0,60-(time%60));

$('m50-conn').textContent='LIVE';
$('m50-conn').style.color='#00ef9b';
$('m50-asset').textContent=symbol;
$('m50-price').textContent=price.toFixed(5);
$('m50-time').textContent='00:'+String(Math.ceil(remaining)).padStart(2,'0');

if(!seeded){
const closed=candles.filter(c=>c.time<currentKey);
for(let i=0;i<closed.length;i++){
if(!learnedKeys.has(closed[i].time))learnCandle(closed,i);
}
seeded=true;
saveMemory();
$('m50-signal').textContent='MEMORY INITIALIZED';
$('m50-next').textContent='WAITING FOR CLOSE';
}else{
processClosedCandles(candles,currentKey);
if(lastForecastKey!==currentKey){
const closed=candles.filter(c=>c.time<currentKey);
forecastNext(current,closed);
}
}

$('m50-engine').textContent='SELF LEARNING ACTIVE';
$('m50-engine').style.color='#62e6bd';

updateStats();

latest={
app:'MIZAN OTC INTELLIGENCE V5.0',
time:new Date().toISOString(),
symbol,
price,
currentCandle:currentKey,
countdown:Math.ceil(remaining),
candles:candles.length,
historyPoints:points.length,
memorySamples:examples.length,
stats:{...stats},
modelStats,
pending,
signal:$('m50-signal').textContent,
nextCandle:$('m50-next').textContent,
confidence:$('m50-conf').textContent,
learningStorage:'LOCAL STORAGE',
note:'Probability model, not guaranteed prediction'
};
}

timer=setInterval(update,500);
update();

$('mizan50-min').onclick=()=>panel.classList.toggle('min');

$('mizan50-close').onclick=()=>{
running=false;
clearInterval(timer);
saveMemory();
panel.remove();
document.getElementById(STYLE)?.remove();
};

$('m50-reset').onclick=()=>{
if(!confirm('এই Pair-এর সব V5 Learning Memory মুছে ফেলবে?'))return;
try{localStorage.removeItem(storageKey(lastAsset));}catch(e){}
loadMemory(lastAsset);
sessionCandles=new Map();
$('m50-signal').textContent='MEMORY RESET';
$('m50-next').textContent='WAITING';
$('m50-conf').textContent='---';
updateStats();
};

$('m50-copy').onclick=()=>{
const report=JSON.stringify({
...latest,
stats,
modelStats,
memoryExamples:examples,
pendingSignals:pending,
weights:getModelWeights()
},null,2);

if(navigator.clipboard?.writeText){
navigator.clipboard.writeText(report)
.then(()=>$('m50-copy').textContent='COPIED')
.catch(()=>fallbackCopy(report));
}else fallbackCopy(report);

function fallbackCopy(t){
const a=document.createElement('textarea');
a.value=t;
document.body.appendChild(a);
a.select();
document.execCommand('copy');
a.remove();
$('m50-copy').textContent='COPIED';
}
};

const drag=$('mizan-v50-drag');
let dragging=false,dx=0,dy=0;

drag.addEventListener('pointerdown',e=>{
if(e.target.tagName==='BUTTON')return;
dragging=true;
const r=panel.getBoundingClientRect();
dx=e.clientX-r.left;
dy=e.clientY-r.top;
drag.setPointerCapture(e.pointerId);
});

drag.addEventListener('pointermove',e=>{
if(!dragging)return;
panel.style.left=Math.max(0,Math.min(innerWidth-panel.offsetWidth,e.clientX-dx))+'px';
panel.style.top=Math.max(0,Math.min(innerHeight-40,e.clientY-dy))+'px';
});

drag.addEventListener('pointerup',()=>dragging=false);
drag.addEventListener('pointercancel',()=>dragging=false);

window.addEventListener('pagehide',saveMemory);
})();
