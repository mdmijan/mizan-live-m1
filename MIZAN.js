(function(){
'use strict';

const ID='mizan-otc-v52';
const STYLE='mizan-otc-v52-style';
const PREFIX='MIZAN_OTC_V52_';
const OLD_PREFIX='MIZAN_OTC_V51_';
const LEGACY_PREFIX='MIZAN_OTC_V50_';
const SESSION_KEY=PREFIX+'GLOBAL_SESSION';

document.getElementById(ID)?.remove();
document.getElementById(STYLE)?.remove();
document.getElementById('mizan-otc-v51')?.remove();
document.getElementById('mizan-otc-v51-style')?.remove();

const css=document.createElement('style');
css.id=STYLE;
css.textContent=`
#mizan-v52{position:fixed;top:75px;left:5px;width:224px;max-width:calc(100vw - 10px);z-index:2147483647;background:linear-gradient(145deg,#101a30,#172d43);color:#fff;border:1px solid #315b78;border-radius:8px;box-shadow:0 5px 18px #0009;font:9px Arial,sans-serif;overflow:hidden;user-select:none}
#mizan-v52 *{box-sizing:border-box}
#mizan-v52 .head{padding:5px 6px;background:linear-gradient(90deg,#087f8c,#2455a4);display:flex;justify-content:space-between;align-items:center;cursor:move;touch-action:none}
#mizan-v52 .brand{font-size:9px;font-weight:bold;letter-spacing:.2px}
#mizan-v52 button{border:0;border-radius:4px;background:#ffffff25;color:white;padding:3px 5px;font-size:9px;font-weight:bold}
#mizan-v52 .body{padding:5px 6px}
#mizan-v52 .top{display:flex;justify-content:space-between;gap:4px}
#mizan-v52 .asset{color:#9edaff;font-weight:bold;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#mizan-v52 .muted{color:#9fb4c8}
#mizan-v52 .price{font-size:15px;font-weight:bold;margin:2px 0}
#mizan-v52 .signal{font-size:12px;font-weight:bold;text-align:center;padding:4px;border-radius:4px;background:#ffffff12;margin:3px 0}
#mizan-v52 .green{color:#00ef9b}
#mizan-v52 .red{color:#ff657b}
#mizan-v52 .line{display:flex;justify-content:space-between;gap:4px;margin:3px 0}
#mizan-v52 .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:2px 5px;margin-top:3px}
#mizan-v52 .stat{display:flex;justify-content:space-between;gap:2px;padding:3px 2px;background:#ffffff0a;border-radius:3px;white-space:nowrap}
#mizan-v52 .stat b{font-size:9px}
#mizan-v52 .models{margin-top:4px;padding:4px;background:#ffffff0b;border-radius:4px}
#mizan-v52 .modelgrid{display:grid;grid-template-columns:repeat(2,1fr);gap:2px 5px}
#mizan-v52 .model{display:flex;justify-content:space-between;gap:3px;padding:2px 1px;border-bottom:1px solid #ffffff12}
#mizan-v52 .learning{color:#62e6bd;font-weight:bold}
#mizan-v52 .foot{display:flex;gap:3px;margin-top:4px}
#mizan-v52 .foot button{flex:1;padding:5px 1px;background:#245b78;font-size:8px}
#mizan-v52 .pulse{animation:mizanpulse52 1.5s infinite}
#mizan-v52.min .body{display:none}
@keyframes mizanpulse52{0%,100%{opacity:1}50%{opacity:.55}}
`;
document.head.appendChild(css);

const panel=document.createElement('div');
panel.id='mizan-v52';
panel.innerHTML=`
<div class="head" id="mizan-v52-drag">
<span class="brand">✦ MIZAN OTC V5.2</span>
<span><button id="m52-min">−</button> <button id="m52-close">×</button></span>
</div>
<div class="body">
<div class="top"><span class="asset" id="m52-asset">DETECTING</span><span class="muted" id="m52-conn">CONNECTING</span></div>
<div class="price" id="m52-price">---</div>
<div class="line"><span class="muted">M1 COUNTDOWN</span><b id="m52-time">--</b></div>
<div class="signal pulse" id="m52-signal">INITIALIZING...</div>
<div class="grid">
<div class="stat"><span class="muted">NEXT</span><b id="m52-next">WAIT</b></div>
<div class="stat"><span class="muted">CONF</span><b id="m52-conf">---</b></div>
<div class="stat"><span class="muted">WIN</span><b class="green" id="m52-win">0</b></div>
<div class="stat"><span class="muted">LOSS</span><b class="red" id="m52-loss">0</b></div>
<div class="stat"><span class="muted">DRAW</span><b id="m52-draw">0</b></div>
<div class="stat"><span class="muted">ACCURACY</span><b id="m52-accuracy">---</b></div>
<div class="stat"><span class="muted">MEM</span><b id="m52-memory">0</b></div>
<div class="stat"><span class="muted">PEND</span><b id="m52-pending">0</b></div>
<div class="stat"><span class="muted">MATCH</span><b id="m52-match">0</b></div>
</div>
<div class="models">
<div class="line"><b class="learning">GLOBAL SESSION TRACKER</b><span class="muted" id="m52-session-total">0</span></div>
<div class="grid">
<div class="stat"><span>S.WIN</span><b class="green" id="m52-swin">0</b></div>
<div class="stat"><span>S.LOSS</span><b class="red" id="m52-sloss">0</b></div>
<div class="stat"><span>STREAK</span><b class="red" id="m52-streak">0</b></div>
<div class="stat"><span>MAX L</span><b id="m52-maxstreak">0</b></div>
<div class="stat"><span>S.DRAW</span><b id="m52-sdraw">0</b></div>
<div class="stat"><span>S.ACC</span><b id="m52-saccuracy">---</b></div>
</div>
</div>
<div class="models">
<div class="line"><b class="learning">MODEL PERFORMANCE</b><span class="muted" id="m52-model-total">0</span></div>
<div class="modelgrid">
<div class="model"><span>CANDLE</span><b id="m52-candle">--</b></div>
<div class="model"><span>MOMENTUM</span><b id="m52-momentum">--</b></div>
<div class="model"><span>PATTERN</span><b id="m52-pattern">--</b></div>
<div class="model"><span>MICRO</span><b id="m52-micro">--</b></div>
<div class="model"><span>ALTERNATE</span><b id="m52-alternate">--</b></div>
</div>
</div>
<div class="line"><span class="muted">LAST RESULT</span><b id="m52-result">---</b></div>
<div class="line"><span class="muted">ENGINE</span><b id="m52-engine" class="learning">STARTING</b></div>
<div class="foot">
<button id="m52-copy">COPY</button>
<button id="m52-reset-session">RESET SES</button>
<button id="m52-reset-memory">RESET MEM</button>
</div>
</div>`;
document.body.appendChild(panel);

const $=id=>document.getElementById(id);

let running=true;
let store=null;
let lastAsset='';
let sessionCandles=new Map();
let examples=[];
let alternateExamples=[];
let learnedKeys=new Set();
let processedKeys=new Set();
let pending=[];
let stats={win:0,loss:0,draw:0};
let sessionStats={win:0,loss:0,draw:0,streak:0,maxStreak:0};
let modelStats={};
let lastResult='---';
let lastForecastKey=null;
let latest={};
let seeded=false;
let timer=null;
let globalSessionLoaded=false;

const MODEL_NAMES=['candle','momentum','pattern','micro','alternate'];
const BASE_WEIGHTS={candle:.25,momentum:.18,pattern:.22,micro:.12,alternate:.23};

function blankModels(){
const o={};
for(const m of MODEL_NAMES)o[m]={correct:0,wrong:0};
return o;
}

function cleanSession(s){
return{
win:Number(s?.win)||0,
loss:Number(s?.loss)||0,
draw:Number(s?.draw)||0,
streak:Number(s?.streak)||0,
maxStreak:Number(s?.maxStreak)||0
};
}

function loadGlobalSession(){
if(globalSessionLoaded)return;
globalSessionLoaded=true;
try{
const raw=localStorage.getItem(SESSION_KEY);
if(raw){
sessionStats=cleanSession(JSON.parse(raw));
return;
}
}catch(e){}
}

function saveGlobalSession(){
try{
localStorage.setItem(SESSION_KEY,JSON.stringify(sessionStats));
}catch(e){}
}

function storageKey(symbol){
return PREFIX+String(symbol).replace(/[^a-zA-Z0-9_-]/g,'_');
}

function oldStorageKey(symbol){
return OLD_PREFIX+String(symbol).replace(/[^a-zA-Z0-9_-]/g,'_');
}

function legacyStorageKey(symbol){
return LEGACY_PREFIX+String(symbol).replace(/[^a-zA-Z0-9_-]/g,'_');
}

function saveMemory(){
if(!lastAsset)return;
try{
localStorage.setItem(storageKey(lastAsset),JSON.stringify({
version:52,
symbol:lastAsset,
examples:examples.slice(-400),
alternateExamples:alternateExamples.slice(-500),
learnedKeys:[...learnedKeys].slice(-3000),
stats,
modelStats,
pending,
lastResult
}));
saveGlobalSession();
}catch(e){
try{
examples=examples.slice(-150);
alternateExamples=alternateExamples.slice(-200);
localStorage.setItem(storageKey(lastAsset),JSON.stringify({
version:52,
symbol:lastAsset,
examples,
alternateExamples,
learnedKeys:[...learnedKeys].slice(-1000),
stats,
modelStats,
pending,
lastResult
}));
saveGlobalSession();
}catch(e2){}
}
}

function loadMemory(symbol){
examples=[];
alternateExamples=[];
learnedKeys=new Set();
processedKeys=new Set();
pending=[];
stats={win:0,loss:0,draw:0};
modelStats=blankModels();
lastResult='---';
lastForecastKey=null;
seeded=false;

try{
let raw=localStorage.getItem(storageKey(symbol));
let migrated=false;

if(!raw){
raw=localStorage.getItem(oldStorageKey(symbol));
migrated=!!raw;
}
if(!raw){
raw=localStorage.getItem(legacyStorageKey(symbol));
migrated=!!raw;
}
if(!raw)return;

const data=JSON.parse(raw);
if(![52,51,50,5].includes(Number(data.version)))return;

examples=Array.isArray(data.examples)?data.examples:[];
alternateExamples=Array.isArray(data.alternateExamples)?data.alternateExamples:[];
learnedKeys=new Set(data.learnedKeys||[]);
stats=data.stats||stats;

const oldModels=data.modelStats||{};
for(const m of MODEL_NAMES){
if(oldModels[m])modelStats[m]={
correct:Number(oldModels[m].correct)||0,
wrong:Number(oldModels[m].wrong)||0
};
}

pending=Array.isArray(data.pending)?data.pending:[];
lastResult=data.lastResult||'---';

if(!globalSessionLoaded&&data.sessionStats){
sessionStats=cleanSession(data.sessionStats);
saveGlobalSession();
}
if(migrated)saveMemory();
}catch(e){}
}

loadGlobalSession();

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

/* V5.2: strict alternation means every one of the four candles
   must be the opposite colour of the candle before it. */
function getAlternateSequence(candles){
if(candles.length<4)return null;
const last=candles.slice(-4);
const dirs=last.map(c=>candleDirection(c));
if(dirs.some(d=>d===0))return null;

const strictAlternating=dirs.every((d,i)=>i===0||d!==dirs[i-1]);

return{
dirs,
alternating:strictAlternating,
nextDirection:-dirs[3]
};
}

function alternatePrediction(candles){
const seq=getAlternateSequence(candles);
if(!seq)return{score:0,matches:0,alternating:false,sequence:[]};

let weighted=0;
let totalWeight=0;
let matches=0;

for(const ex of alternateExamples){
if(!Array.isArray(ex.dirs)||ex.dirs.length!==4)continue;
let exact=0;
for(let i=0;i<4;i++){
if(ex.dirs[i]===seq.dirs[i])exact++;
}
if(exact<3)continue;
const w=exact===4?1:.35;
weighted+=ex.label*w;
totalWeight+=w;
matches++;
}

let score=totalWeight?clamp(weighted/totalWeight):0;

/* Hard rule: historical memory cannot reverse strict ALT direction. */
if(seq.alternating){
score=seq.nextDirection;
}

return{
score,
matches,
alternating:seq.alternating,
sequence:seq.dirs,
nextDirection:seq.nextDirection
};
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

const alternate=alternatePrediction(candles);

const scores={
candle:clamp(candleScore),
momentum:clamp(momentumScore),
pattern:patternScore,
micro:microScore,
alternate:alternate.score
};

const modelWeights=getModelWeights();
let ensembleScore=0;
for(const m of MODEL_NAMES){
ensembleScore+=scores[m]*modelWeights[m];
}

let agreement=0;
for(const m of MODEL_NAMES){
if(Math.sign(scores[m])===Math.sign(ensembleScore)&&Math.abs(scores[m])>.08)agreement++;
}

let signal='WAIT';
let score=ensembleScore;
let alternateOverride=false;

/* V5.2 FINAL SIGNAL OVERRIDE */
if(alternate.alternating){
signal=alternate.nextDirection===1?'GREEN':'RED';
score=alternate.nextDirection;
alternateOverride=true;
}else{
if(score>.12)signal='GREEN';
else if(score<-.12)signal='RED';
}

const confidence=Math.min(95,Math.round(50+Math.abs(ensembleScore)*42+agreement*1.5));

return{
signal,
score,
confidence,
feature,
scores,
modelWeights,
matches,
agreement,
alternate,
alternateOverride,
ensembleScore
};
}

function learnCandle(candles,index){
if(index<4)return;
const target=candles[index];
if(learnedKeys.has(target.time))return;

const previous=candles.slice(0,index);
const feature=extractFeature(previous);
if(!feature)return;

const label=candleDirection(target);
if(label===0)return;

examples.push({feature,label,time:target.time});
if(examples.length>400)examples.shift();

const seq=getAlternateSequence(previous);
if(seq){
alternateExamples.push({dirs:seq.dirs,label,time:target.time});
if(alternateExamples.length>500)alternateExamples.shift();
}

learnedKeys.add(target.time);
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

if(outcome==='WIN'){
stats.win++;
sessionStats.win++;
sessionStats.streak=0;
}else if(outcome==='LOSS'){
stats.loss++;
sessionStats.loss++;
sessionStats.streak++;
sessionStats.maxStreak=Math.max(sessionStats.maxStreak,sessionStats.streak);
}else{
stats.draw++;
sessionStats.draw++;
}

lastResult=outcome;

for(const m of MODEL_NAMES){
const vote=Number(p.modelScores?.[m]||0);
if(Math.abs(vote)<.05||outcome==='DRAW')continue;
if(Math.sign(vote)===Math.sign(diff))modelStats[m].correct++;
else modelStats[m].wrong++;
}
}

pending=remaining;
saveMemory();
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
$('m52-signal').textContent='COLLECTING DATA';
$('m52-signal').className='signal pulse';
$('m52-next').textContent='WAIT';
$('m52-conf').textContent='---';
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
alternateMode:result.alternateOverride,
createdAt:Date.now()
});

$('m52-signal').textContent=result.signal+(result.alternateOverride?' · ALT OVERRIDE':'');
$('m52-signal').className='signal pulse '+(result.signal==='GREEN'?'green':'red');
$('m52-next').textContent=result.signal;
$('m52-conf').textContent=result.confidence+'%';
$('m52-match').textContent=result.alternate.matches;
saveMemory();
}

function modelAccuracy(m){
const s=modelStats[m]||{correct:0,wrong:0};
const total=s.correct+s.wrong;
return total?(s.correct/total*100).toFixed(0)+'%':'NEW';
}

function updateStats(){
const total=stats.win+stats.loss;
$('m52-win').textContent=stats.win;
$('m52-loss').textContent=stats.loss;
$('m52-draw').textContent=stats.draw;
$('m52-accuracy').textContent=total?(stats.win/total*100).toFixed(1)+'%':'---';
$('m52-pending').textContent=pending.length;
$('m52-memory').textContent=examples.length;
$('m52-result').textContent=lastResult;

$('m52-candle').textContent=modelAccuracy('candle');
$('m52-momentum').textContent=modelAccuracy('momentum');
$('m52-pattern').textContent=modelAccuracy('pattern');
$('m52-micro').textContent=modelAccuracy('micro');
$('m52-alternate').textContent=modelAccuracy('alternate');

let tests=0;
for(const m of MODEL_NAMES){
tests+=modelStats[m].correct+modelStats[m].wrong;
}
$('m52-model-total').textContent=tests+' tests';

const st=sessionStats;
const sessionTotal=st.win+st.loss+st.draw;
$('m52-swin').textContent=st.win;
$('m52-sloss').textContent=st.loss;
$('m52-streak').textContent=st.streak;
$('m52-maxstreak').textContent=st.maxStreak;
$('m52-sdraw').textContent=st.draw;
$('m52-saccuracy').textContent=(st.win+st.loss)?(st.win/(st.win+st.loss)*100).toFixed(1)+'%':'---';
$('m52-session-total').textContent=sessionTotal+' trades';
}

function update(){
if(!running)return;

const d=findContext();
if(!d){
$('m52-conn').textContent='NO DATA';
$('m52-signal').textContent='WAITING FOR CHART';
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
$('m52-asset').textContent=symbol;
$('m52-signal').textContent='PAIR MEMORY LOADED';
$('m52-next').textContent='WAIT';
$('m52-conf').textContent='---';
}

ingest(points,quote);

const candles=getCandles();
if(!candles.length)return;

const currentKey=Math.floor(time/60)*60;
const current=sessionCandles.get(currentKey);
if(!current)return;

const remaining=Math.max(0,60-(time%60));

$('m52-conn').textContent='LIVE';
$('m52-conn').style.color='#00ef9b';
$('m52-asset').textContent=symbol;
$('m52-price').textContent=price.toFixed(5);
$('m52-time').textContent='00:'+String(Math.ceil(remaining)).padStart(2,'0');

if(!seeded){
const closed=candles.filter(c=>c.time<currentKey);
for(let i=0;i<closed.length;i++){
if(!learnedKeys.has(closed[i].time))learnCandle(closed,i);
}
seeded=true;
saveMemory();
$('m52-signal').textContent='MEMORY READY';
$('m52-next').textContent='WAITING';
}else{
processClosedCandles(candles,currentKey);
if(lastForecastKey!==currentKey){
const closed=candles.filter(c=>c.time<currentKey);
forecastNext(current,closed);
}
}

$('m52-engine').textContent='LEARNING ACTIVE';
$('m52-engine').style.color='#62e6bd';

updateStats();

latest={
app:'MIZAN OTC INTELLIGENCE V5.2',
time:new Date().toISOString(),
symbol,
price,
currentCandle:currentKey,
countdown:Math.ceil(remaining),
candles:candles.length,
historyPoints:points.length,
memorySamples:examples.length,
alternateMemory:alternateExamples.length,
stats:{...stats},
sessionStats:{...sessionStats},
modelStats,
pending,
signal:$('m52-signal').textContent,
nextCandle:$('m52-next').textContent,
confidence:$('m52-conf').textContent,
weights:getModelWeights(),
alternateRule:'STRICT FOUR CANDLE ALTERNATION - OPPOSITE OF LAST CLOSED CANDLE',
learningStorage:'LOCAL STORAGE',
note:'Heuristic model; not guaranteed prediction'
};
}

timer=setInterval(update,500);
update();

$('m52-min').onclick=()=>panel.classList.toggle('min');

$('m52-close').onclick=()=>{
running=false;
clearInterval(timer);
saveMemory();
panel.remove();
document.getElementById(STYLE)?.remove();
};

$('m52-reset-session').onclick=()=>{
if(!confirm('সব পেয়ারের Global Session WIN/LOSS এবং ধারাবাহিক LOSS কাউন্টার রিসেট করবে?'))return;
sessionStats={win:0,loss:0,draw:0,streak:0,maxStreak:0};
saveGlobalSession();
saveMemory();
updateStats();
$('m52-result').textContent='SESSION RESET';
};

$('m52-reset-memory').onclick=()=>{
if(!confirm('এই Pair-এর Learning Memory, Model Stats ও Pending Signal মুছে ফেলবে? Global Session অপরিবর্তিত থাকবে।'))return;
try{
localStorage.removeItem(storageKey(lastAsset));
localStorage.removeItem(oldStorageKey(lastAsset));
localStorage.removeItem(legacyStorageKey(lastAsset));
}catch(e){}

examples=[];
alternateExamples=[];
learnedKeys=new Set();
processedKeys=new Set();
pending=[];
stats={win:0,loss:0,draw:0};
modelStats=blankModels();
lastResult='---';
lastForecastKey=null;
seeded=false;
saveMemory();
updateStats();
$('m52-signal').textContent='MEMORY RESET';
$('m52-next').textContent='WAIT';
$('m52-conf').textContent='---';
};

$('m52-copy').onclick=()=>{
const report=JSON.stringify({
...latest,
stats,
sessionStats,
modelStats,
memoryExamples:examples,
alternateExamples,
pendingSignals:pending,
weights:getModelWeights()
},null,2);

if(navigator.clipboard?.writeText){
navigator.clipboard.writeText(report)
.then(()=>$('m52-copy').textContent='COPIED')
.catch(()=>fallbackCopy(report));
}else fallbackCopy(report);

function fallbackCopy(t){
const a=document.createElement('textarea');
a.value=t;
document.body.appendChild(a);
a.select();
document.execCommand('copy');
a.remove();
$('m52-copy').textContent='COPIED';
}
};

const drag=$('mizan-v52-drag');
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

window.addEventListener('pagehide',()=>{
saveMemory();
saveGlobalSession();
});
})();
