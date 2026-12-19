(function(){
'use strict';

const VERSION=61;
const ID='mizan-otc-v61';
const STYLE=ID+'-style';
const PREFIX='MIZAN_OTC_V61_';
const SESSION_KEY=PREFIX+'GLOBAL_SESSION';
const MODEL_NAMES=['candle','momentum','pattern','micro','alternate','reversal'];
const BASE={candle:.22,momentum:.16,pattern:.19,micro:.10,alternate:.18,reversal:.15};
const MAX_MEMORY=700;
const MIN_HISTORY=40;

document.getElementById(ID)?.remove();
document.getElementById(STYLE)?.remove();
document.getElementById('mizan-otc-v60')?.remove();
document.getElementById('mizan-otc-v60-style')?.remove();

const css=document.createElement('style');
css.id=STYLE;
css.textContent=`
#${ID}{position:fixed;z-index:2147483647;top:65px;left:5px;width:310px;max-width:calc(100vw - 10px);max-height:80vh;overflow:auto;background:linear-gradient(145deg,#101a30,#172d43);color:#fff;border:1px solid #315b78;border-radius:9px;box-shadow:0 5px 22px #0009;font:10px Arial;user-select:none}
#${ID} *{box-sizing:border-box}
#${ID} .head{padding:7px;background:linear-gradient(90deg,#087f8c,#2455a4);display:flex;justify-content:space-between;align-items:center;cursor:move;touch-action:none}
#${ID} button{border:0;border-radius:4px;background:#ffffff25;color:white;padding:4px 6px;font-size:9px;font-weight:bold}
#${ID} .body{padding:7px}
#${ID} .top,#${ID} .line{display:flex;justify-content:space-between;gap:5px;margin:4px 0}
#${ID} .asset{color:#9edaff;font-weight:bold}
#${ID} .muted{color:#9fb4c8}
#${ID} .price{font-size:17px;font-weight:bold;margin:4px 0}
#${ID} .signal{text-align:center;font-size:13px;font-weight:bold;padding:6px;border-radius:5px;background:#ffffff12;margin:5px 0}
#${ID} .green{color:#00ef9b}
#${ID} .red{color:#ff657b}
#${ID} .yellow{color:#ffd166}
#${ID} .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:3px;margin-top:5px}
#${ID} .stat{display:flex;justify-content:space-between;gap:2px;padding:5px 3px;background:#ffffff0b;border-radius:4px;white-space:nowrap}
#${ID} .models{margin-top:6px;padding:6px;background:#ffffff0b;border-radius:5px}
#${ID} .modelgrid{display:grid;grid-template-columns:repeat(2,1fr);gap:4px}
#${ID} .model{display:flex;justify-content:space-between;border-bottom:1px solid #ffffff12;padding:3px}
#${ID} .foot{display:flex;gap:4px;margin-top:7px}
#${ID} .foot button{flex:1;padding:6px 2px;background:#245b78}
#${ID} .reason{font-size:9px;line-height:1.4;color:#d6e5f4;overflow-wrap:anywhere}
#${ID}.min .body{display:none}
`;
document.head.appendChild(css);

const panel=document.createElement('div');
panel.id=ID;
panel.innerHTML=`
<div class="head" id="m61-drag">
<b>✦ MIZAN OTC V6.1 · AI LEARNING</b>
<span><button id="m61-min">−</button> <button id="m61-close">×</button></span>
</div>
<div class="body">
<div class="top"><span class="asset" id="m61-asset">DETECTING</span><span id="m61-conn">CONNECTING</span></div>
<div class="price" id="m61-price">---</div>
<div class="line"><span class="muted">M1 COUNTDOWN</span><b id="m61-time">--</b></div>
<div class="signal yellow" id="m61-signal">LOADING HISTORY...</div>
<div class="grid">
<div class="stat"><span>Next</span><b id="m61-next">WAIT</b></div>
<div class="stat"><span>Conf</span><b id="m61-conf">--</b></div>
<div class="stat"><span>Match</span><b id="m61-match">0</b></div>
<div class="stat"><span>Win</span><b class="green" id="m61-win">0</b></div>
<div class="stat"><span>Loss</span><b class="red" id="m61-loss">0</b></div>
<div class="stat"><span>Acc</span><b id="m61-accuracy">--</b></div>
<div class="stat"><span>History</span><b id="m61-history">0</b></div>
<div class="stat"><span>Train</span><b id="m61-train">0</b></div>
<div class="stat"><span>Pending</span><b id="m61-pending">0</b></div>
</div>
<div class="models">
<div class="line"><b class="green">HISTORICAL WALK-FORWARD</b><b id="m61-backtest">--</b></div>
<div class="line"><span class="muted">Tests / Draw</span><b id="m61-tests">0 / 0</b></div>
<div class="line"><span class="muted">Historical Samples</span><b id="m61-hsamples">0</b></div>
<div class="line"><span class="muted">Data Span</span><b id="m61-span">--</b></div>
<div class="line"><span class="muted">Data Source</span><b id="m61-source">--</b></div>
<div class="reason" id="m61-hstatus">Waiting for historical data...</div>
</div>
<div class="models">
<div class="line"><b class="green">ADAPTIVE MODEL CONSENSUS</b><b id="m61-consensus">--</b></div>
<div class="modelgrid">
<div class="model"><span>CANDLE</span><b id="m61-candle">--</b></div>
<div class="model"><span>MOMENTUM</span><b id="m61-momentum">--</b></div>
<div class="model"><span>PATTERN</span><b id="m61-pattern">--</b></div>
<div class="model"><span>MICRO</span><b id="m61-micro">--</b></div>
<div class="model"><span>ALTERNATE</span><b id="m61-alternate">--</b></div>
<div class="model"><span>REVERSAL</span><b id="m61-reversal">--</b></div>
</div>
<div class="reason" id="m61-weights">Weights: waiting...</div>
</div>
<div class="models">
<div class="line"><b class="green">REVERSAL ANALYSIS</b><b id="m61-revscore">0%</b></div>
<div class="reason" id="m61-reason">Waiting...</div>
<div class="line"><span class="muted">Decision Mode</span><b id="m61-mode">--</b></div>
<div class="line"><span class="muted">Pattern Matches</span><b id="m61-patterns">0</b></div>
<div class="line"><span class="muted">Global Session</span><b id="m61-session">0W / 0L</b></div>
</div>
<div class="line"><span class="muted">LAST RESULT</span><b id="m61-result">---</b></div>
<div class="line"><span class="muted">ENGINE</span><b class="green" id="m61-engine">STARTING</b></div>
<div class="foot">
<button id="m61-copy">COPY REPORT</button>
<button id="m61-reset">RESET PAIR</button>
<button id="m61-session-reset">RESET SES</button>
</div>
</div>`;
document.body.appendChild(panel);

const $=id=>document.getElementById(id);

let running=true,timer=null,store=null;
let lastAsset='';
let candlesMap=new Map();
let examples=[];
let learnedKeys=new Set();
let processedKeys=new Set();
let pending=[];
let historicalModelStats=blankModels();
let liveModelStats=blankModels();
let stats={win:0,loss:0,draw:0};
let session={win:0,loss:0,draw:0,streak:0,maxStreak:0};
let lastForecastKey=null;
let lastResult='---';
let lastReport={};
let backtestResult=null;
let backtestCount=0;
let lastSource='--';
let lastSpan=0;
let lastReversal={};
let lastMode='--';
let seeded=false;
let lastPrediction=null;
let lastWeights={...BASE};
let lastDataSignature='';
let lastHistoryPoints=0;
let lastInitialPoints=0;

function blankModels(){
const o={};
for(const m of MODEL_NAMES)o[m]={correct:0,wrong:0};
return o;
}

function pairKey(symbol){
return PREFIX+String(symbol).replace(/[^a-zA-Z0-9_-]/g,'_');
}

function safeSave(){
if(!lastAsset)return;
try{
localStorage.setItem(pairKey(lastAsset),JSON.stringify({
version:VERSION,
symbol:lastAsset,
examples:examples.slice(-MAX_MEMORY),
learnedKeys:[...learnedKeys].slice(-5000),
stats,
liveModelStats,
pending,
lastResult,
backtestResult,
backtestCount
}));
localStorage.setItem(SESSION_KEY,JSON.stringify(session));
}catch(e){}
}

function loadPair(symbol){
examples=[];
learnedKeys=new Set();
processedKeys=new Set();
pending=[];
stats={win:0,loss:0,draw:0};
liveModelStats=blankModels();
historicalModelStats=blankModels();
lastResult='---';
lastForecastKey=null;
lastPrediction=null;
seeded=false;
backtestResult=null;
backtestCount=0;

try{
let raw=localStorage.getItem(pairKey(symbol));
if(!raw){
raw=localStorage.getItem('MIZAN_OTC_V60_'+String(symbol).replace(/[^a-zA-Z0-9_-]/g,'_'));
}
if(!raw){
raw=localStorage.getItem('MIZAN_OTC_V54_'+String(symbol).replace(/[^a-zA-Z0-9_-]/g,'_'));
}
if(raw){
const d=JSON.parse(raw);
examples=Array.isArray(d.examples)?d.examples.slice(-MAX_MEMORY):[];
learnedKeys=new Set(d.learnedKeys||[]);
stats=d.stats||stats;
pending=Array.isArray(d.pending)?d.pending:[];
lastResult=d.lastResult||'---';
backtestResult=d.backtestResult||null;
backtestCount=Number(d.backtestCount)||0;
if(d.liveModelStats){
for(const m of MODEL_NAMES){
liveModelStats[m]={
correct:Number(d.liveModelStats[m]?.correct)||0,
wrong:Number(d.liveModelStats[m]?.wrong)||0
};
}
}
}
}catch(e){}

try{
const s=JSON.parse(localStorage.getItem(SESSION_KEY)||'null');
if(s)session={...session,...s};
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
let storeFound=null;
let initialPoints=[];
let initialName='not found';
let symbol='';

const elements=[root,...root.querySelectorAll('*')].slice(0,1800);

for(const el of elements){
for(const k of Object.keys(el)){
if(!k.startsWith('__reactFiber$')&&!k.startsWith('__reactInternalInstance$'))continue;
let f=el[k];
for(let depth=0;f&&depth<22;depth++,f=f.return){
const p=f.memoizedProps||f.pendingProps;
if(p){
const candidateSymbol=p.symbol||p.asset||p.activeSymbol;
if(typeof candidateSymbol==='string'&&candidateSymbol.length>2){
symbol=candidateSymbol;
}
if(Array.isArray(p.historyPoints)){
if(!best||p.historyPoints.length>best.points.length){
best={symbol:candidateSymbol||symbol,points:p.historyPoints};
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
const k=t.toFixed(4)+'_'+v;
if(seen.has(k))continue;
seen.add(k);
combined.push({time:t,value:v,tick:Number(p.tick)||0});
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
seen:new Set(),
seconds:new Map()
};
candlesMap.set(minute,c);
}

const id=t.toFixed(4)+'_'+v;
if(c.seen.has(id))return;
c.seen.add(id);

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

function clamp(v,min=-1,max=1){
return Math.max(min,Math.min(max,v));
}

function microFeature(c){
const bins=Array(12).fill(0);
const counts=Array(12).fill(0);
const secs=[...c.seconds.values()].sort((a,b)=>a.time-b.time);
const range=Math.max(c.high-c.low,Math.abs(c.close-c.open),1e-12);

for(const s of secs){
const i=Math.max(0,Math.min(11,Math.floor((s.time-c.time)/5)));
bins[i]+=(s.last-c.open)/range;
counts[i]++;
}
return bins.map((v,i)=>counts[i]?clamp(v/counts[i]):0);
}

function feature(cs){
if(cs.length<4)return null;
const last=cs.slice(-4);
return{
directions:last.map(c=>{
const r=Math.max(c.high-c.low,1e-12);
return clamp((c.close-c.open)/r);
}),
micro:microFeature(last[3])
};
}

function similarity(a,b){
if(!a||!b)return 0;
let d=0;
for(let i=0;i<4;i++)d+=Math.abs(a.directions[i]-b.directions[i])*.12;
for(let i=0;i<12;i++)d+=Math.abs(a.micro[i]-b.micro[i])*.04;
return Math.max(0,1-d);
}

function reversal(cs){
if(cs.length<6)return{direction:0,strength:0,reasons:[]};

const c=cs[cs.length-1];
const prev=cs.slice(-6,-1);
const range=Math.max(c.high-c.low,1e-12);
const upper=Math.max(0,c.high-Math.max(c.open,c.close));
const lower=Math.max(0,Math.min(c.open,c.close)-c.low);
const pos=(c.close-c.low)/range;
const priorHigh=Math.max(...prev.map(x=>x.high));
const priorLow=Math.min(...prev.map(x=>x.low));
const dirs=prev.map(direction);
let bull=0,bear=0;
const reasons=[];

if(c.low<priorLow&&lower/range>.25&&pos>.6){
bull+=.4;
reasons.push('LOW SWEEP');
}
if(c.high>priorHigh&&upper/range>.25&&pos<.4){
bear+=.4;
reasons.push('HIGH SWEEP');
}
if(lower/range>.4&&pos>.65){
bull+=.3;
reasons.push('LOWER WICK');
}
if(upper/range>.4&&pos<.35){
bear+=.3;
reasons.push('UPPER WICK');
}
if(dirs.filter(x=>x<0).length>=3&&direction(c)>0){
bull+=.2;
reasons.push('SELL EXHAUSTION');
}
if(dirs.filter(x=>x>0).length>=3&&direction(c)<0){
bear+=.2;
reasons.push('BUY EXHAUSTION');
}

const dir=bull>bear+.12&&bull>=.4?1:bear>bull+.12&&bear>=.4?-1:0;
return{direction:dir,strength:Math.max(bull,bear),reasons};
}

function altCheck(cs){
if(cs.length<4)return{active:false,direction:0};
const ds=cs.slice(-4).map(direction);
if(ds.some(x=>!x))return{active:false,direction:0};
const active=ds.every((d,i)=>i===0||d!==ds[i-1]);
return{active,direction:active?-ds[3]:0,sequence:ds};
}

function scores(cs,mem){
const f=feature(cs);
if(!f)return null;

const n=cs.length;
const last=cs[n-1];
const ranges=cs.slice(-15).map(c=>Math.max(c.high-c.low,1e-12));
const avg=ranges.reduce((a,b)=>a+b,0)/ranges.length;

const candle=f.directions.reduce((a,b,i)=>a+b*[.1,.15,.25,.5][i],0);

const momentum=Math.tanh(
((last.close-cs[n-6].close)/avg)*.25+
((last.close-cs[n-16].close)/avg)*.12
);

let ps=0,pw=0,matches=0;
let patternWins=0,patternLosses=0;

for(const ex of mem){
const sim=similarity(f,ex.feature);
if(sim<.45)continue;
const w=Math.pow(sim,3);
ps+=ex.label*w;
pw+=w;
matches++;
if(ex.label>0)patternWins++;
else patternLosses++;
}

const pattern=pw?clamp(ps/pw):0;

const micro=clamp(
(f.micro.slice(8).reduce((a,b)=>a+b,0)/4-
f.micro.slice(0,4).reduce((a,b)=>a+b,0)/4)*1.5
);

const alt=altCheck(cs);
const rev=reversal(cs);

return{
feature:f,
scores:{
candle:clamp(candle),
momentum:clamp(momentum),
pattern,
micro,
alternate:alt.direction,
reversal:rev.direction*rev.strength
},
matches,
patternWins,
patternLosses,
alt,
rev
};
}

function modelAccuracy(s){
const n=(s?.correct||0)+(s?.wrong||0);
return n?(s.correct+2)/(n+4):.5;
}

function weightsFor(historical,live){
const out={};
let total=0;

for(const m of MODEL_NAMES){
const h=historical[m]||{correct:0,wrong:0};
const l=live[m]||{correct:0,wrong:0};
const hn=h.correct+h.wrong;
const ln=l.correct+l.wrong;

const ha=modelAccuracy(h);
const la=modelAccuracy(l);
const combinedAcc=hn+ln?
(ha*Math.min(hn,500)+la*Math.min(ln,250))/(Math.min(hn,500)+Math.min(ln,250)||1):.5;

const sample=hn+ln;
const calibration=sample>=20?
clamp((combinedAcc-.5)*2,-.45,.45):0;

out[m]=BASE[m]*(1+calibration);
total+=out[m];
}

for(const m of MODEL_NAMES)out[m]/=total||1;
return out;
}

function decide(cs,mem,historical,live){
const r=scores(cs,mem);
if(!r)return null;

const w=weightsFor(historical,live);
let ensemble=0;
let totalStrength=0;
let green=0,red=0;

for(const m of MODEL_NAMES){
const v=r.scores[m];
ensemble+=v*w[m];
totalStrength+=Math.abs(v)*w[m];
if(v>.08)green+=w[m];
if(v<-.08)red+=w[m];
}

let signal=ensemble>.13?'GREEN':ensemble<-.13?'RED':'WAIT';
let mode='ENSEMBLE';
let score=ensemble;

const agreement=Math.max(green,red);
let confidence=Math.min(85,Math.round(50+Math.abs(ensemble)*30+agreement*15));

if(r.alt.active){
signal=r.alt.direction>0?'GREEN':'RED';
score=r.alt.direction;
confidence=60;
mode='STRICT ALT';
}else if(r.rev.direction&&r.rev.strength>=.70){
signal=r.rev.direction>0?'GREEN':'RED';
score=r.rev.direction;
confidence=Math.min(75,Math.round(50+r.rev.strength*25));
mode='REVERSAL';
}else if(agreement<.58||totalStrength<.12){
signal='WAIT';
mode='LOW CONSENSUS';
confidence=Math.min(55,confidence);
}

return{
...r,
signal,score,confidence,mode,
weights:w,ensemble,
agreement,
totalStrength
};
}

function addExample(target,previous,mem){
const f=feature(previous);
const label=direction(target);
if(!f||!label)return;
if(mem.some(x=>x.time===target.time))return;

mem.push({
feature:f,
label,
time:target.time
});
if(mem.length>MAX_MEMORY)mem.shift();
}

function runWalkForward(cs){
const mem=[];
const ms=blankModels();
let correct=0,wrong=0,draw=0,tests=0;
let skipped=0;
const start=Math.max(30,Math.floor(cs.length*.1));

for(let i=start;i<cs.length;i++){
const history=cs.slice(0,i);
const target=cs[i];
const result=decide(history,mem,ms,blankModels());
const actual=direction(target);

if(!actual){
draw++;
}else{
if(result){
for(const m of MODEL_NAMES){
const vote=Math.sign(result.scores[m]);
if(!vote)continue;
if(vote===actual)ms[m].correct++;
else ms[m].wrong++;
}
}

if(result&&['GREEN','RED'].includes(result.signal)){
tests++;
const predicted=result.signal==='GREEN'?1:-1;
if(predicted===actual)correct++;
else wrong++;
}else skipped++;
}

addExample(target,history,mem);
}

return{
correct,wrong,draw,tests,skipped,
accuracy:tests?Number((correct/tests*100).toFixed(2)):0,
examples:mem.slice(-MAX_MEMORY),
modelStats:ms,
startIndex:start,
totalCandles:cs.length,
validationMethod:'CHRONOLOGICAL WALK-FORWARD',
lookAhead:false
};
}

function updateBacktest(cs){
if(cs.length<MIN_HISTORY)return;
if(backtestCount===cs.length&&backtestResult)return;

backtestResult=runWalkForward(cs);
backtestCount=cs.length;
historicalModelStats=backtestResult.modelStats;
examples=backtestResult.examples.slice(-MAX_MEMORY);
safeSave();
}

function learnLive(c,history){
if(learnedKeys.has(c.time))return;
addExample(c,history,examples);
learnedKeys.add(c.time);
}

function validatePending(c){
const keep=[];

for(const p of pending){
if(p.targetKey!==c.time){
keep.push(p);
continue;
}

const d=c.close-p.entryPrice;
const actual=Math.abs(d)<1e-12?0:d>0?1:-1;
const predicted=p.signal==='GREEN'?1:-1;
let outcome='DRAW';

if(actual)outcome=actual===predicted?'WIN':'LOSS';

if(outcome==='WIN'){
stats.win++;
session.win++;
session.streak=0;
}
if(outcome==='LOSS'){
stats.loss++;
session.loss++;
session.streak++;
session.maxStreak=Math.max(session.maxStreak,session.streak);
}
if(outcome==='DRAW'){
stats.draw++;
session.draw++;
}

lastResult=outcome;

for(const m of MODEL_NAMES){
const vote=Math.sign(p.modelScores?.[m]||0);
if(!vote||!actual)continue;
if(vote===actual)liveModelStats[m].correct++;
else liveModelStats[m].wrong++;
}
}

pending=keep;
safeSave();
}

function processClosed(cs,currentKey){
for(let i=0;i<cs.length;i++){
const c=cs[i];
if(c.time>=currentKey)continue;

if(!processedKeys.has(c.time)){
validatePending(c);
processedKeys.add(c.time);
}
if(!learnedKeys.has(c.time)){
learnLive(c,cs.slice(0,i));
}
}
}

function forecast(current,closed){
if(lastForecastKey===current.time)return;
lastForecastKey=current.time;

const d=decide(closed,examples,historicalModelStats,liveModelStats);
if(!d||!['GREEN','RED'].includes(d.signal)){
lastPrediction={
signal:'WAIT',
mode:d?.mode||'INSUFFICIENT DATA',
confidence:0,
time:current.time
};
$('m61-signal').textContent='ANALYZING / WAIT';
$('m61-signal').className='signal yellow';
$('m61-next').textContent='WAIT';
$('m61-conf').textContent='--';
$('m61-match').textContent=d?.matches||0;
return;
}

pending.push({
targetKey:current.time,
entryPrice:current.open,
signal:d.signal,
modelScores:d.scores,
mode:d.mode,
createdAt:Date.now()
});

lastMode=d.mode;
lastReversal=d.rev;

lastPrediction={
signal:d.signal,
mode:d.mode,
confidence:d.confidence,
score:d.score,
ensemble:d.ensemble,
agreement:d.agreement,
matches:d.matches,
weights:d.weights,
modelScores:d.scores,
reversal:d.rev,
time:current.time
};

$('m61-signal').textContent=d.signal+' · '+d.mode;
$('m61-signal').className='signal '+(d.signal==='GREEN'?'green':'red');
$('m61-next').textContent=d.signal;
$('m61-conf').textContent=d.confidence+'%';
$('m61-match').textContent=d.matches;
$('m61-consensus').textContent=Math.round(d.agreement*100)+'%';
$('m61-mode').textContent=d.mode;
$('m61-revscore').textContent=Math.round(d.rev.strength*100)+'%';
$('m61-reason').textContent=d.rev.reasons.join(' · ')||'No strong reversal evidence';
$('m61-patterns').textContent=d.matches;

for(const m of MODEL_NAMES){
const v=d.scores[m];
$( 'm61-'+m).textContent=v>.08?'GREEN':v<-.08?'RED':'WAIT';
}

lastWeights=d.weights;
$('m61-weights').textContent='Weights: '+MODEL_NAMES.map(m=>m.toUpperCase()+' '+(d.weights[m]*100).toFixed(1)+'%').join(' · ');
safeSave();
}

function accuracy(s){
const n=(s?.correct||0)+(s?.wrong||0);
return n?(s.correct/n*100).toFixed(1)+'%':'NEW';
}

function updateUI(cs,ctx,current,remaining){
$('m61-asset').textContent=ctx.symbol;
$('m61-price').textContent=Number(ctx.quote.price).toFixed(5);
$('m61-time').textContent='00:'+String(Math.ceil(remaining)).padStart(2,'0');
$('m61-conn').textContent='LIVE';
$('m61-conn').style.color='#00ef9b';

$('m61-history').textContent=cs.length;
$('m61-train').textContent=examples.length;
$('m61-pending').textContent=pending.length;
$('m61-win').textContent=stats.win;
$('m61-loss').textContent=stats.loss;
$('m61-accuracy').textContent=(stats.win+stats.loss)?
(stats.win/(stats.win+stats.loss)*100).toFixed(1)+'%':'--';

$('m61-result').textContent=lastResult;
$('m61-backtest').textContent=backtestResult?backtestResult.accuracy+'%':'--';
$('m61-tests').textContent=backtestResult?
backtestResult.tests+' / '+backtestResult.draw: '0 / 0';
$('m61-hsamples').textContent=backtestResult?.totalCandles||0;
$('m61-span').textContent=lastSpan.toFixed(1)+'h';
$('m61-source').textContent=lastSource;

$('m61-hstatus').textContent=backtestResult?
'Walk-forward: '+backtestResult.correct+' correct / '+backtestResult.wrong+' wrong / '+backtestResult.skipped+' WAIT. Not a guarantee.':
'Collecting at least '+MIN_HISTORY+' M1 candles...';

$('m61-session').textContent=session.win+'W / '+session.loss+'L';
$('m61-engine').textContent='ADAPTIVE HISTORICAL + LIVE';
$('m61-engine').style.color='#62e6bd';

for(const m of MODEL_NAMES){
const hs=historicalModelStats[m];
const ls=liveModelStats[m];
const hn=hs.correct+hs.wrong;
const ln=ls.correct+ls.wrong;
$( 'm61-'+m).title='Historical '+accuracy(hs)+' ('+hn+') | Live '+accuracy(ls)+' ('+ln+')';
}

$('m61-candle').textContent=accuracy(historicalModelStats.candle);
$('m61-momentum').textContent=accuracy(historicalModelStats.momentum);
$('m61-pattern').textContent=accuracy(historicalModelStats.pattern);
$('m61-micro').textContent=accuracy(historicalModelStats.micro);
$('m61-alternate').textContent=accuracy(historicalModelStats.alternate);
$('m61-reversal').textContent=accuracy(historicalModelStats.reversal);
}

function makeReport(ctx,cs,closed,now,price){
return{
app:'MIZAN OTC V6.1 ADVANCED AI LEARNING',
time:new Date().toISOString(),
symbol:ctx.symbol,
price,
historyPoints:ctx.points.length,
historySource:ctx.source,
initialPoints:ctx.initialLength,
propsHistoryPoints:ctx.historyLength,
totalCandles:cs.length,
closedCandles:closed.length,
historyHours:lastSpan,
trainingSamples:examples.length,
backtest:backtestResult,
historicalModelStats,
liveModelStats,
adaptiveWeights:lastWeights,
liveStats:stats,
sessionStats:session,
pending,
lastResult,
lastDecision:lastMode,
lastReversal,
prediction:lastPrediction,
confidenceNote:'Heuristic confidence, not calibrated probability.',
validation:'Chronological walk-forward. Each target is scored before its outcome is added to memory.',
lookAheadBias:false,
dataTimestamp:now,
drawRule:'Entry equals close is DRAW.',
note:'Read-only analysis. OTC direction is not guaranteed.'
};
}

function update(){
if(!running)return;

const ctx=getReactData();
if(!ctx){
$('m61-conn').textContent='NO CHART DATA';
return;
}
if(!ctx.quote){
$('m61-conn').textContent='WAITING PRICE';
return;
}

if(ctx.symbol!==lastAsset){
if(lastAsset)safeSave();
lastAsset=ctx.symbol;
candlesMap=new Map();
loadPair(ctx.symbol);
$('m61-asset').textContent=ctx.symbol;
$('m61-signal').textContent='PAIR MEMORY LOADING';
$('m61-signal').className='signal yellow';
$('m61-next').textContent='WAIT';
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
lastSource=ctx.source+' + historyPoints';
lastSpan=cs.length>1?(cs[cs.length-1].time-cs[0].time)/3600:0;
lastHistoryPoints=ctx.historyLength;
lastInitialPoints=ctx.initialLength;

const closed=cs.filter(c=>c.time<currentKey);

if(!seeded){
if(closed.length<MIN_HISTORY){
$('m61-signal').textContent='COLLECTING HISTORY';
$('m61-hstatus').textContent='Closed candles: '+closed.length;
updateUI(cs,ctx,current,remaining);
return;
}

updateBacktest(closed);

for(let i=0;i<closed.length;i++){
if(!learnedKeys.has(closed[i].time)){
learnLive(closed[i],closed.slice(0,i));
}
}
seeded=true;
$('m61-signal').textContent='HISTORICAL MEMORY READY';
$('m61-next').textContent='WAIT';
}else{
processClosed(cs,currentKey);

if(lastForecastKey!==currentKey&&closed.length>=30){
forecast(current,closed);
}
}

if(backtestCount!==closed.length&&closed.length>=MIN_HISTORY){
updateBacktest(closed);
}

updateUI(cs,ctx,current,remaining);
lastReport=makeReport(ctx,cs,closed,now,price);
}

timer=setInterval(update,700);
update();

$('m61-min').onclick=()=>panel.classList.toggle('min');

$('m61-close').onclick=()=>{
running=false;
clearInterval(timer);
safeSave();
panel.remove();
document.getElementById(STYLE)?.remove();
};

$('m61-reset').onclick=()=>{
if(!confirm('এই Pair-এর Learning Memory, Historical Training ও Stats Reset করবেন?'))return;
try{localStorage.removeItem(pairKey(lastAsset));}catch(e){}
examples=[];
learnedKeys=new Set();
processedKeys=new Set();
pending=[];
stats={win:0,loss:0,draw:0};
liveModelStats=blankModels();
historicalModelStats=blankModels();
lastForecastKey=null;
lastPrediction=null;
backtestResult=null;
backtestCount=0;
seeded=false;
lastResult='RESET';
safeSave();
$('m61-signal').textContent='PAIR MEMORY RESET';
$('m61-next').textContent='WAIT';
$('m61-train').textContent='0';
};

$('m61-session-reset').onclick=()=>{
if(!confirm('Global Session Stats Reset করবেন?'))return;
session={win:0,loss:0,draw:0,streak:0,maxStreak:0};
safeSave();
$('m61-session').textContent='0W / 0L';
};

$('m61-copy').onclick=()=>{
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
$('m61-copy').textContent='COPIED';
setTimeout(()=>$('m61-copy')&&($('m61-copy').textContent='COPY REPORT'),1500);
};

if(navigator.clipboard?.writeText){
navigator.clipboard.writeText(report).then(()=>{
$('m61-copy').textContent='COPIED';
setTimeout(()=>$('m61-copy')&&($('m61-copy').textContent='COPY REPORT'),1500);
}).catch(fallback);
}else fallback();
};

const drag=$('m61-drag');
let dragging=false,dx=0,dy=0;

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
