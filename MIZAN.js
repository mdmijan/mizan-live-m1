(function(){
'use strict';

const ID='mizan-otc-v54';
const STYLE='mizan-otc-v54-style';
const PREFIX='MIZAN_OTC_V54_';
const OLD_PREFIX='MIZAN_OTC_V53_';
const OLD2_PREFIX='MIZAN_OTC_V52_';
const OLD3_PREFIX='MIZAN_OTC_V51_';
const LEGACY_PREFIX='MIZAN_OTC_V50_';
const SESSION_KEY='MIZAN_OTC_V53_GLOBAL_SESSION';

document.getElementById('mizan-v53')?.remove();
document.getElementById('mizan-otc-v53-style')?.remove();
document.getElementById('mizan-v52')?.remove();
document.getElementById('mizan-otc-v52-style')?.remove();
document.getElementById('mizan-v54')?.remove();
document.getElementById(STYLE)?.remove();

const css=document.createElement('style');
css.id=STYLE;
css.textContent=`
#mizan-v54{position:fixed;top:75px;left:5px;width:255px;max-width:calc(100vw - 10px);z-index:2147483647;background:linear-gradient(145deg,#101a30,#172d43);color:#fff;border:1px solid #315b78;border-radius:8px;box-shadow:0 5px 18px #0009;font:9px Arial,sans-serif;overflow:hidden;user-select:none}
#mizan-v54 *{box-sizing:border-box}
#mizan-v54 .head{padding:5px 6px;background:linear-gradient(90deg,#087f8c,#2455a4);display:flex;justify-content:space-between;align-items:center;cursor:move;touch-action:none}
#mizan-v54 .brand{font-size:9px;font-weight:bold}
#mizan-v54 button{border:0;border-radius:4px;background:#ffffff25;color:white;padding:3px 5px;font-size:9px;font-weight:bold}
#mizan-v54 .body{padding:5px 6px}
#mizan-v54 .top{display:flex;justify-content:space-between;gap:4px}
#mizan-v54 .asset{color:#9edaff;font-weight:bold;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#mizan-v54 .muted{color:#9fb4c8}
#mizan-v54 .price{font-size:15px;font-weight:bold;margin:2px 0}
#mizan-v54 .signal{font-size:12px;font-weight:bold;text-align:center;padding:4px;border-radius:4px;background:#ffffff12;margin:3px 0}
#mizan-v54 .green{color:#00ef9b}
#mizan-v54 .red{color:#ff657b}
#mizan-v54 .yellow{color:#ffd166}
#mizan-v54 .line{display:flex;justify-content:space-between;gap:4px;margin:3px 0}
#mizan-v54 .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:2px 5px;margin-top:3px}
#mizan-v54 .stat{display:flex;justify-content:space-between;gap:2px;padding:3px 2px;background:#ffffff0a;border-radius:3px;white-space:nowrap}
#mizan-v54 .stat b{font-size:9px}
#mizan-v54 .models{margin-top:4px;padding:4px;background:#ffffff0b;border-radius:4px}
#mizan-v54 .modelgrid{display:grid;grid-template-columns:repeat(2,1fr);gap:2px 5px}
#mizan-v54 .model{display:flex;justify-content:space-between;gap:3px;padding:2px 1px;border-bottom:1px solid #ffffff12}
#mizan-v54 .learning{color:#62e6bd;font-weight:bold}
#mizan-v54 .reason{font-size:8px;line-height:1.4;color:#d6e5f4;white-space:normal;overflow-wrap:anywhere}
#mizan-v54 .foot{display:flex;gap:3px;margin-top:4px}
#mizan-v54 .foot button{flex:1;padding:5px 1px;background:#245b78;font-size:8px}
#mizan-v54 .pulse{animation:mizanpulse54 1.5s infinite}
#mizan-v54.min .body{display:none}
@keyframes mizanpulse54{0%,100%{opacity:1}50%{opacity:.55}}
`;
document.head.appendChild(css);

const panel=document.createElement('div');
panel.id='mizan-v54';
panel.innerHTML=`
<div class="head" id="mizan-v54-drag">
<span class="brand">✦ MIZAN OTC V5.4</span>
<span><button id="m54-min">−</button> <button id="m54-close">×</button></span>
</div>
<div class="body">
<div class="top"><span class="asset" id="m54-asset">DETECTING</span><span class="muted" id="m54-conn">CONNECTING</span></div>
<div class="price" id="m54-price">---</div>
<div class="line"><span class="muted">M1 COUNTDOWN</span><b id="m54-time">--</b></div>
<div class="signal pulse" id="m54-signal">INITIALIZING...</div>
<div class="grid">
<div class="stat"><span class="muted">NEXT</span><b id="m54-next">WAIT</b></div>
<div class="stat"><span class="muted">CONF</span><b id="m54-conf">---</b></div>
<div class="stat"><span class="muted">WIN</span><b class="green" id="m54-win">0</b></div>
<div class="stat"><span class="muted">LOSS</span><b class="red" id="m54-loss">0</b></div>
<div class="stat"><span class="muted">DRAW</span><b id="m54-draw">0</b></div>
<div class="stat"><span class="muted">ACCURACY</span><b id="m54-accuracy">---</b></div>
<div class="stat"><span class="muted">MEM</span><b id="m54-memory">0</b></div>
<div class="stat"><span class="muted">PEND</span><b id="m54-pending">0</b></div>
<div class="stat"><span class="muted">MATCH</span><b id="m54-match">0</b></div>
</div>
<div class="models">
<div class="line"><b class="learning">REVERSAL DETECTOR</b><b id="m54-rev-score">0%</b></div>
<div class="signal" id="m54-reversal">NO REVERSAL</div>
<div class="reason" id="m54-reason">Waiting for candle data...</div>
<div class="line"><span class="muted">CONFIRMATION</span><b id="m54-confirm">WAITING</b></div>
<div class="line"><span class="muted">MODEL CONFLICT</span><b id="m54-conflict">NONE</b></div>
</div>
<div class="models">
<div class="line"><b class="learning">GLOBAL SESSION TRACKER</b><span class="muted" id="m54-session-total">0</span></div>
<div class="grid">
<div class="stat"><span>S.WIN</span><b class="green" id="m54-swin">0</b></div>
<div class="stat"><span>S.LOSS</span><b class="red" id="m54-sloss">0</b></div>
<div class="stat"><span>STREAK</span><b class="red" id="m54-streak">0</b></div>
<div class="stat"><span>MAX L</span><b id="m54-maxstreak">0</b></div>
<div class="stat"><span>S.DRAW</span><b id="m54-sdraw">0</b></div>
<div class="stat"><span>S.ACC</span><b id="m54-saccuracy">---</b></div>
</div>
</div>
<div class="models">
<div class="line"><b class="learning">MODEL PERFORMANCE</b><span class="muted" id="m54-model-total">0</span></div>
<div class="modelgrid">
<div class="model"><span>CANDLE</span><b id="m54-candle">--</b></div>
<div class="model"><span>MOMENTUM</span><b id="m54-momentum">--</b></div>
<div class="model"><span>PATTERN</span><b id="m54-pattern">--</b></div>
<div class="model"><span>MICRO</span><b id="m54-micro">--</b></div>
<div class="model"><span>ALTERNATE</span><b id="m54-alternate">--</b></div>
<div class="model"><span>REVERSAL</span><b id="m54-reversal-accuracy">--</b></div>
</div>
</div>
<div class="line"><span class="muted">LAST RESULT</span><b id="m54-result">---</b></div>
<div class="line"><span class="muted">ENGINE</span><b id="m54-engine" class="learning">STARTING</b></div>
<div class="foot">
<button id="m54-copy">COPY</button>
<button id="m54-reset-session">RESET SES</button>
<button id="m54-reset-memory">RESET MEM</button>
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
let lastReversal={status:'NO REVERSAL',direction:0,strength:0,reasons:[],confirmation:'WAITING',score:0};
let lastDecision={mode:'NONE',conflict:false};
let reversalHistory=[];

const MODEL_NAMES=['candle','momentum','pattern','micro','alternate','reversal'];
const BASE_WEIGHTS={candle:.22,momentum:.16,pattern:.19,micro:.10,alternate:.18,reversal:.15};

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
if(raw)sessionStats=cleanSession(JSON.parse(raw));
}catch(e){}
}

function saveGlobalSession(){
try{localStorage.setItem(SESSION_KEY,JSON.stringify(sessionStats));}catch(e){}
}

function storageKey(symbol){
return PREFIX+String(symbol).replace(/[^a-zA-Z0-9_-]/g,'_');
}
function oldStorageKey(symbol){
return OLD_PREFIX+String(symbol).replace(/[^a-zA-Z0-9_-]/g,'_');
}
function old2StorageKey(symbol){
return OLD2_PREFIX+String(symbol).replace(/[^a-zA-Z0-9_-]/g,'_');
}
function old3StorageKey(symbol){
return OLD3_PREFIX+String(symbol).replace(/[^a-zA-Z0-9_-]/g,'_');
}
function legacyStorageKey(symbol){
return LEGACY_PREFIX+String(symbol).replace(/[^a-zA-Z0-9_-]/g,'_');
}

function saveMemory(){
if(!lastAsset)return;
try{
localStorage.setItem(storageKey(lastAsset),JSON.stringify({
version:54,symbol:lastAsset,
examples:examples.slice(-400),
alternateExamples:alternateExamples.slice(-500),
learnedKeys:[...learnedKeys].slice(-3000),
stats,modelStats,pending,lastResult,
reversalHistory:reversalHistory.slice(-300)
}));
saveGlobalSession();
}catch(e){
try{
examples=examples.slice(-150);
alternateExamples=alternateExamples.slice(-200);
localStorage.setItem(storageKey(lastAsset),JSON.stringify({
version:54,symbol:lastAsset,examples,alternateExamples,
learnedKeys:[...learnedKeys].slice(-1000),
stats,modelStats,pending,lastResult,
reversalHistory:reversalHistory.slice(-100)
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
reversalHistory=[];
lastDecision={mode:'NONE',conflict:false};

try{
let raw=localStorage.getItem(storageKey(symbol));
let migrated=false;
if(!raw){raw=localStorage.getItem(oldStorageKey(symbol));migrated=!!raw;}
if(!raw){raw=localStorage.getItem(old2StorageKey(symbol));migrated=!!raw;}
if(!raw){raw=localStorage.getItem(old3StorageKey(symbol));migrated=!!raw;}
if(!raw){raw=localStorage.getItem(legacyStorageKey(symbol));migrated=!!raw;}
if(!raw)return;

const data=JSON.parse(raw);
if(![54,53,52,51,50,5].includes(Number(data.version)))return;
examples=Array.isArray(data.examples)?data.examples:[];
alternateExamples=Array.isArray(data.alternateExamples)?data.alternateExamples:[];
learnedKeys=new Set(data.learnedKeys||[]);
stats=data.stats||stats;
reversalHistory=Array.isArray(data.reversalHistory)?data.reversalHistory:[];
const oldModels=data.modelStats||{};
for(const m of MODEL_NAMES){
if(oldModels[m])modelStats[m]={
correct:Number(oldModels[m].correct)||0,
wrong:Number(oldModels[m].wrong)||0
};
}
pending=Array.isArray(data.pending)?data.pending:[];
lastResult=data.lastResult||'---';
if(migrated)saveMemory();
}catch(e){}
}

loadGlobalSession();

function findContext(){
const root=document.querySelector('#graph');
if(!root)return null;
let best=null,bestLength=-1,foundStore=null;
for(const el of [root,...root.querySelectorAll('*')]){
for(const k of Object.keys(el)){
if(!k.startsWith('__reactFiber$')&&!k.startsWith('__reactInternalInstance$'))continue;
for(let f=el[k];f;f=f.return){
const p=f.memoizedProps;
if(p&&typeof p.symbol==='string'&&p.symbol&&Array.isArray(p.historyPoints)){
if(p.historyPoints.length>bestLength){best={symbol:p.symbol,points:p.historyPoints};bestLength=p.historyPoints.length;}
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
t=Number(t);v=Number(v);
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
if(!s){s={time:sec,first:v,last:v,high:v,low:v,count:0};c.seconds.set(sec,s);}
s.last=v;s.high=Math.max(s.high,v);s.low=Math.min(s.low,v);s.count++;
if(t<c.firstTime){c.firstTime=t;c.open=v;}
if(t>=c.lastTime){c.lastTime=t;c.close=v;}
c.high=Math.max(c.high,v);c.low=Math.min(c.low,v);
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

function clamp(v,min=-1,max=1){
return Math.max(min,Math.min(max,v));
}

function makeMicro(c){
const bins=Array(12).fill(0),counts=Array(12).fill(0);
const secs=[...c.seconds.values()].sort((a,b)=>a.time-b.time);
const range=Math.max(c.high-c.low,Math.abs(c.close-c.open),1e-12);
for(const s of secs){
const index=Math.max(0,Math.min(11,Math.floor((s.time-c.time)/5)));
bins[index]+=(s.last-c.open)/range;
counts[index]++;
}
return bins.map((v,i)=>counts[i]?clamp(v/counts[i]):0);
}

function extractFeature(candles){
if(candles.length<4)return null;
const last=candles.slice(-4);
const directions=last.map(c=>{
const range=Math.max(c.high-c.low,1e-12);
return clamp((c.close-c.open)/range);
});
return{directions,micro:makeMicro(last[3])};
}

function similarity(a,b){
let d=0;
for(let i=0;i<4;i++)d+=Math.abs(a.directions[i]-b.directions[i])*.12;
for(let i=0;i<12;i++)d+=Math.abs(a.micro[i]-b.micro[i])*.04;
return Math.max(0,1-d);
}

function getModelWeights(){
const weights={};let sum=0;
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

/* STRICT ALT: চারটি সম্পূর্ণ ক্যান্ডেল, প্রতিটি আগেরটির বিপরীত। */
function getAlternateSequence(candles){
if(candles.length<4)return null;
const dirs=candles.slice(-4).map(c=>candleDirection(c));
if(dirs.some(d=>d===0))return null;
const alternating=dirs.every((d,i)=>i===0||d!==dirs[i-1]);
return{dirs,alternating,nextDirection:-dirs[3]};
}

function alternatePrediction(candles){
const seq=getAlternateSequence(candles);
if(!seq)return{score:0,matches:0,alternating:false,sequence:[],nextDirection:0};
let weighted=0,totalWeight=0,matches=0;
for(const ex of alternateExamples){
if(!Array.isArray(ex.dirs)||ex.dirs.length!==4)continue;
let exact=0;
for(let i=0;i<4;i++)if(ex.dirs[i]===seq.dirs[i])exact++;
if(exact<3)continue;
const w=exact===4?1:.35;
weighted+=ex.label*w;
totalWeight+=w;
matches++;
}
let score=totalWeight?clamp(weighted/totalWeight):0;
/* Strict alternation rule always overrides learned historical vote. */
if(seq.alternating)score=seq.nextDirection;
return{
score,matches,alternating:seq.alternating,
sequence:seq.dirs,nextDirection:seq.nextDirection
};
}

/* REVERSAL DETECTOR */
function analyzeReversal(candles){
if(candles.length<6)return{
status:'NO REVERSAL',direction:0,strength:0,score:0,
reasons:['NEED 6 CLOSED CANDLES'],confirmation:'WAITING'
};

const c=candles[candles.length-1];
const prev=candles.slice(-6,-1);
const range=Math.max(c.high-c.low,1e-12);
const body=Math.abs(c.close-c.open);
const upper=Math.max(0,c.high-Math.max(c.open,c.close));
const lower=Math.max(0,Math.min(c.open,c.close)-c.low);
const bodyRatio=body/range;
const upperRatio=upper/range;
const lowerRatio=lower/range;
const closePosition=(c.close-c.low)/range;

const priorHigh=Math.max(...prev.map(x=>x.high));
const priorLow=Math.min(...prev.map(x=>x.low));
const sweepHigh=c.high>priorHigh;
const sweepLow=c.low<priorLow;

const previousDirections=prev.map(candleDirection);
const priorDown=previousDirections.filter(x=>x<0).length;
const priorUp=previousDirections.filter(x=>x>0).length;
const downExhaustion=priorDown>=3;
const upExhaustion=priorUp>=3;

let bull=0,bear=0;
const bullReasons=[],bearReasons=[];

if(sweepLow){bull+=.32;bullReasons.push('LOW SWEEP');}
if(sweepHigh){bear+=.32;bearReasons.push('HIGH SWEEP');}
if(lowerRatio>=.35&&closePosition>=.65){
bull+=.28;bullReasons.push('LOWER WICK REJECTION');
}
if(upperRatio>=.35&&closePosition<=.35){
bear+=.28;bearReasons.push('UPPER WICK REJECTION');
}
if(bodyRatio>=.55&&closePosition>=.78&&candleDirection(c)>0){
bull+=.20;bullReasons.push('STRONG BULLISH CLOSE');
}
if(bodyRatio>=.55&&closePosition<=.22&&candleDirection(c)<0){
bear+=.20;bearReasons.push('STRONG BEARISH CLOSE');
}
if(downExhaustion&&candleDirection(c)>0){
bull+=.12;bullReasons.push('SELL MOMENTUM EXHAUSTION');
}
if(upExhaustion&&candleDirection(c)<0){
bear+=.12;bearReasons.push('BUY MOMENTUM EXHAUSTION');
}

bull=clamp(bull,0,1);
bear=clamp(bear,0,1);

let direction=0,strength=0,reasons=[];
if(bull>=.38&&bull>bear+.12){
direction=1;strength=bull;reasons=bullReasons;
}else if(bear>=.38&&bear>bull+.12){
direction=-1;strength=bear;reasons=bearReasons;
}

let status='NO REVERSAL';
if(direction===1)status='BULLISH REVERSAL';
if(direction===-1)status='BEARISH REVERSAL';

let confirmation='WAITING';
const previousSetup=reversalHistory.find(x=>x.time===candles[candles.length-2]?.time);
if(previousSetup&&previousSetup.direction){
const move=candleDirection(c);
if(move===previousSetup.direction)confirmation='REVERSAL CONFIRMED';
else if(move===-previousSetup.direction)confirmation='REVERSAL FAILED';
}

return{
status,direction,strength,score:direction*strength,
bullScore:bull,bearScore:bear,
sweepHigh,sweepLow,bodyRatio,upperRatio,lowerRatio,
closePosition,priorDown,priorUp,reasons,confirmation,
candleTime:c.time
};
}

function rememberReversal(result){
if(!result||!result.direction||!result.candleTime)return;
if(reversalHistory.some(x=>x.time===result.candleTime))return;
reversalHistory.push({
time:result.candleTime,direction:result.direction,
strength:result.strength,reasons:result.reasons
});
if(reversalHistory.length>300)reversalHistory.shift();
}

/* ENSEMBLE + OVERRIDE PRIORITY */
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

let memoryScore=0,memoryWeight=0,matches=0;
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
const reversal=analyzeReversal(candles);

const scores={
candle:clamp(candleScore),
momentum:clamp(momentumScore),
pattern:patternScore,
micro:microScore,
alternate:alternate.score,
reversal:reversal.score
};

const modelWeights=getModelWeights();
let ensembleScore=0;
for(const m of MODEL_NAMES)ensembleScore+=scores[m]*modelWeights[m];

let agreement=0;
for(const m of MODEL_NAMES){
if(Math.sign(scores[m])===Math.sign(ensembleScore)&&Math.abs(scores[m])>.08)agreement++;
}

let signal='WAIT';
let score=ensembleScore;
let confidence=0;
let mode='ENSEMBLE';
let alternateOverride=false;
let reversalOverride=false;

/*
PRIORITY 1: STRICT ALT
PRIORITY 2: STRONG REVERSAL
PRIORITY 3: NORMAL ENSEMBLE
*/
if(alternate.alternating){
signal=alternate.nextDirection===1?'GREEN':'RED';
score=alternate.nextDirection;
alternateOverride=true;
mode='ALT OVERRIDE';

/* Heuristic confidence: strict pattern evidence, not win probability. */
confidence=Math.min(70,55+Math.min(15,alternate.matches*2));

}else if(reversal.direction!==0&&reversal.strength>=.70){
signal=reversal.direction===1?'GREEN':'RED';
score=reversal.direction;
reversalOverride=true;
mode='REVERSAL OVERRIDE';
confidence=Math.min(75,50+Math.round(reversal.strength*25));

}else{
if(score>.12)signal='GREEN';
else if(score<-.12)signal='RED';
confidence=Math.min(85,Math.round(50+Math.abs(ensembleScore)*35+agreement*1.5));
}

const conflict=alternate.alternating&&
reversal.direction!==0&&
alternate.nextDirection!==reversal.direction;

return{
signal,score,confidence,feature,scores,modelWeights,
matches,agreement,alternate,alternateOverride,
reversal,reversalOverride,ensembleScore,
mode,conflict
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

/* প্রতিটি মডেলের নিজের forecast আলাদাভাবে যাচাই। */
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

function updateReversalUI(r,decision){
if(!r)return;
$('m54-reversal').textContent=r.status;
$('m54-rev-score').textContent=Math.round((r.strength||0)*100)+'%';
$('m54-reversal').className='signal '+(r.direction===1?'green':r.direction===-1?'red':'yellow');
$('m54-reason').textContent=(r.reasons||[]).join(' · ')||'NO STRONG REVERSAL EVIDENCE';
$('m54-confirm').textContent=r.confirmation||'WAITING';

if(decision?.conflict){
$('m54-conflict').textContent='ALT > REVERSAL';
$('m54-conflict').className='red';
}else{
$('m54-conflict').textContent='NONE';
$('m54-conflict').className='green';
}
}

function forecastNext(current,closedCandles){
if(lastForecastKey===current.time)return;
lastForecastKey=current.time;

const result=calculateForecast(closedCandles);
if(!result||!['GREEN','RED'].includes(result.signal)){
$('m54-signal').textContent='COLLECTING DATA';
$('m54-signal').className='signal pulse';
$('m54-next').textContent='WAIT';
$('m54-conf').textContent='---';
$('m54-conflict').textContent='NONE';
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
reversalMode:result.reversalOverride,
decisionMode:result.mode,
conflict:result.conflict,
createdAt:Date.now()
});

$('m54-signal').textContent=result.signal+
(result.alternateOverride?' · ALT OVERRIDE':
result.reversalOverride?' · REVERSAL':'');
$('m54-signal').className='signal pulse '+(result.signal==='GREEN'?'green':'red');
$('m54-next').textContent=result.signal;
$('m54-conf').textContent=result.confidence+'%';
$('m54-match').textContent=result.alternate.matches;

lastDecision={mode:result.mode,conflict:result.conflict};
updateReversalUI(result.reversal,lastDecision);
lastReversal=result.reversal;
rememberReversal(result.reversal);
saveMemory();
}

function modelAccuracy(m){
const s=modelStats[m]||{correct:0,wrong:0};
const total=s.correct+s.wrong;
return total?(s.correct/total*100).toFixed(0)+'%':'NEW';
}

function updateStats(){
const total=stats.win+stats.loss;
$('m54-win').textContent=stats.win;
$('m54-loss').textContent=stats.loss;
$('m54-draw').textContent=stats.draw;
$('m54-accuracy').textContent=total?(stats.win/total*100).toFixed(1)+'%':'---';
$('m54-pending').textContent=pending.length;
$('m54-memory').textContent=examples.length;
$('m54-result').textContent=lastResult;

$('m54-candle').textContent=modelAccuracy('candle');
$('m54-momentum').textContent=modelAccuracy('momentum');
$('m54-pattern').textContent=modelAccuracy('pattern');
$('m54-micro').textContent=modelAccuracy('micro');
$('m54-alternate').textContent=modelAccuracy('alternate');
$('m54-reversal-accuracy').textContent=modelAccuracy('reversal');

let tests=0;
for(const m of MODEL_NAMES){
tests+=modelStats[m].correct+modelStats[m].wrong;
}
$('m54-model-total').textContent=tests+' tests';

const st=sessionStats;
const sessionTotal=st.win+st.loss+st.draw;
$('m54-swin').textContent=st.win;
$('m54-sloss').textContent=st.loss;
$('m54-streak').textContent=st.streak;
$('m54-maxstreak').textContent=st.maxStreak;
$('m54-sdraw').textContent=st.draw;
$('m54-saccuracy').textContent=(st.win+st.loss)?(st.win/(st.win+st.loss)*100).toFixed(1)+'%':'---';
$('m54-session-total').textContent=sessionTotal+' trades';
}

function update(){
if(!running)return;
const d=findContext();
if(!d){
$('m54-conn').textContent='NO DATA';
$('m54-signal').textContent='WAITING FOR CHART';
return;
}

const {symbol,points,quote}=d;
const price=Number(quote.price);
const time=Number(quote.time);
if(!Number.isFinite(price)||!Number.isFinite(time))return;

if(symbol!==lastAsset){
if(lastAsset)saveMemory();
lastAsset=symbol;
sessionCandles=new Map();
loadMemory(symbol);
$('m54-asset').textContent=symbol;
$('m54-signal').textContent='PAIR MEMORY LOADED';
$('m54-next').textContent='WAIT';
$('m54-conf').textContent='---';
$('m54-conflict').textContent='NONE';
}

ingest(points,quote);
const candles=getCandles();
if(!candles.length)return;

const currentKey=Math.floor(time/60)*60;
const current=sessionCandles.get(currentKey);
if(!current)return;

const remaining=Math.max(0,60-(time%60));
$('m54-conn').textContent='LIVE';
$('m54-conn').style.color='#00ef9b';
$('m54-asset').textContent=symbol;
$('m54-price').textContent=price.toFixed(5);
$('m54-time').textContent='00:'+String(Math.ceil(remaining)).padStart(2,'0');

if(!seeded){
const closed=candles.filter(c=>c.time<currentKey);
for(let i=0;i<closed.length;i++){
if(!learnedKeys.has(closed[i].time))learnCandle(closed,i);
}
seeded=true;
saveMemory();
$('m54-signal').textContent='MEMORY READY';
$('m54-next').textContent='WAITING';
}else{
processClosedCandles(candles,currentKey);
if(lastForecastKey!==currentKey){
const closed=candles.filter(c=>c.time<currentKey);
forecastNext(current,closed);
}
}

const closed=candles.filter(c=>c.time<currentKey);
if(closed.length>=6){
const r=analyzeReversal(closed);
updateReversalUI(r,lastDecision);
lastReversal=r;
}

$('m54-engine').textContent='ALT PRIORITY + REVERSAL + LEARNING';
$('m54-engine').style.color='#62e6bd';
updateStats();

latest={
app:'MIZAN OTC INTELLIGENCE V5.4',
time:new Date().toISOString(),
symbol,price,
currentCandle:currentKey,
countdown:Math.ceil(remaining),
candles:candles.length,
historyPoints:points.length,
memorySamples:examples.length,
alternateMemory:alternateExamples.length,
stats:{...stats},
sessionStats:{...sessionStats},
modelStats,
reversal:lastReversal,
decision:lastDecision,
pending,
signal:$('m54-signal').textContent,
nextCandle:$('m54-next').textContent,
confidence:$('m54-conf').textContent,
weights:getModelWeights(),
priorityRule:'STRICT ALT > STRONG REVERSAL > ENSEMBLE',
alternateRule:'FOUR STRICTLY ALTERNATING CLOSED CANDLES; NEXT IS OPPOSITE OF LAST',
conflictRule:'ALT OVERRIDE IS KEPT WHEN REVERSAL DISAGREES',
confidenceNote:'Heuristic score, not calibrated probability',
learningStorage:'LOCAL STORAGE',
note:'No guaranteed prediction; broker OTC prices may be proprietary.'
};
}

timer=setInterval(update,500);
update();

$('m54-min').onclick=()=>panel.classList.toggle('min');

$('m54-close').onclick=()=>{
running=false;
clearInterval(timer);
saveMemory();
saveGlobalSession();
panel.remove();
document.getElementById(STYLE)?.remove();
};

$('m54-reset-session').onclick=()=>{
if(!confirm('সব পেয়ারের Global Session WIN/LOSS কাউন্টার রিসেট করবে?'))return;
sessionStats={win:0,loss:0,draw:0,streak:0,maxStreak:0};
saveGlobalSession();
saveMemory();
updateStats();
$('m54-result').textContent='SESSION RESET';
};

$('m54-reset-memory').onclick=()=>{
if(!confirm('এই Pair-এর Learning Memory, Model Stats ও Pending Signal মুছে ফেলবে? Global Session অপরিবর্তিত থাকবে.'))return;

try{
localStorage.removeItem(storageKey(lastAsset));
localStorage.removeItem(oldStorageKey(lastAsset));
localStorage.removeItem(old2StorageKey(lastAsset));
localStorage.removeItem(old3StorageKey(lastAsset));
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
reversalHistory=[];
lastDecision={mode:'NONE',conflict:false};

saveMemory();
updateStats();
$('m54-signal').textContent='MEMORY RESET';
$('m54-next').textContent='WAIT';
$('m54-conf').textContent='---';
$('m54-conflict').textContent='NONE';
};

$('m54-copy').onclick=()=>{
const report=JSON.stringify({
...latest,
stats,sessionStats,modelStats,
memoryExamples:examples,
alternateExamples,
reversalHistory,
pendingSignals:pending,
weights:getModelWeights()
},null,2);

if(navigator.clipboard?.writeText){
navigator.clipboard.writeText(report)
.then(()=>$('m54-copy').textContent='COPIED')
.catch(()=>fallbackCopy(report));
}else{
fallbackCopy(report);
}

function fallbackCopy(t){
const a=document.createElement('textarea');
a.value=t;
document.body.appendChild(a);
a.select();
document.execCommand('copy');
a.remove();
$('m54-copy').textContent='COPIED';
}
};

const drag=$('mizan-v54-drag');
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
