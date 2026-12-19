(function(){
'use strict';

const VERSION=60;
const ID='mizan-otc-v60';
const STYLE=ID+'-style';
const PREFIX='MIZAN_OTC_V60_';
const OLD_PREFIX='MIZAN_OTC_V54_';
const SESSION_KEY='MIZAN_OTC_V60_GLOBAL_SESSION';

document.getElementById(ID)?.remove();
document.getElementById(STYLE)?.remove();
document.getElementById('mizan-v54')?.remove();
document.getElementById('mizan-otc-v54-style')?.remove();

const css=document.createElement('style');
css.id=STYLE;
css.textContent=`
#${ID}{position:fixed;z-index:2147483647;top:65px;left:5px;width:290px;max-width:calc(100vw - 10px);max-height:80vh;overflow:auto;background:linear-gradient(145deg,#101a30,#172d43);color:#fff;border:1px solid #315b78;border-radius:9px;box-shadow:0 5px 22px #0009;font:10px Arial;user-select:none}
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
<div class="head" id="m60-drag">
<b>✦ MIZAN OTC V6.0 · ADVANCED AI</b>
<span><button id="m60-min">−</button> <button id="m60-close">×</button></span>
</div>
<div class="body">
<div class="top"><span class="asset" id="m60-asset">DETECTING</span><span id="m60-conn">CONNECTING</span></div>
<div class="price" id="m60-price">---</div>
<div class="line"><span class="muted">M1 COUNTDOWN</span><b id="m60-time">--</b></div>
<div class="signal yellow" id="m60-signal">LOADING HISTORY...</div>
<div class="grid">
<div class="stat"><span>Next</span><b id="m60-next">WAIT</b></div>
<div class="stat"><span>Conf</span><b id="m60-conf">--</b></div>
<div class="stat"><span>Match</span><b id="m60-match">0</b></div>
<div class="stat"><span>Win</span><b class="green" id="m60-win">0</b></div>
<div class="stat"><span>Loss</span><b class="red" id="m60-loss">0</b></div>
<div class="stat"><span>Acc</span><b id="m60-accuracy">--</b></div>
<div class="stat"><span>History</span><b id="m60-history">0</b></div>
<div class="stat"><span>Train</span><b id="m60-train">0</b></div>
<div class="stat"><span>Pending</span><b id="m60-pending">0</b></div>
</div>
<div class="models">
<div class="line"><b class="green">HISTORICAL VALIDATION</b><b id="m60-backtest">--</b></div>
<div class="line"><span class="muted">Test Samples</span><b id="m60-tests">0</b></div>
<div class="line"><span class="muted">Data Span</span><b id="m60-span">--</b></div>
<div class="line"><span class="muted">Data Source</span><b id="m60-source">--</b></div>
<div class="reason" id="m60-hstatus">Waiting for historical data...</div>
</div>
<div class="models">
<div class="line"><b class="green">AI MODEL CONSENSUS</b><b id="m60-consensus">--</b></div>
<div class="modelgrid">
<div class="model"><span>CANDLE</span><b id="m60-candle">--</b></div>
<div class="model"><span>MOMENTUM</span><b id="m60-momentum">--</b></div>
<div class="model"><span>PATTERN</span><b id="m60-pattern">--</b></div>
<div class="model"><span>MICRO</span><b id="m60-micro">--</b></div>
<div class="model"><span>ALTERNATE</span><b id="m60-alternate">--</b></div>
<div class="model"><span>REVERSAL</span><b id="m60-reversal">--</b></div>
</div>
</div>
<div class="models">
<div class="line"><b class="green">REVERSAL ANALYSIS</b><b id="m60-revscore">0%</b></div>
<div class="reason" id="m60-reason">Waiting...</div>
<div class="line"><span class="muted">Decision Mode</span><b id="m60-mode">--</b></div>
<div class="line"><span class="muted">Global Session</span><b id="m60-session">0W / 0L</b></div>
</div>
<div class="line"><span class="muted">LAST RESULT</span><b id="m60-result">---</b></div>
<div class="line"><span class="muted">ENGINE</span><b class="green" id="m60-engine">STARTING</b></div>
<div class="foot">
<button id="m60-copy">COPY REPORT</button>
<button id="m60-reset">RESET PAIR</button>
<button id="m60-session-reset">RESET SES</button>
</div>
</div>`;
document.body.appendChild(panel);

const $=id=>document.getElementById(id);
const MODEL_NAMES=['candle','momentum','pattern','micro','alternate','reversal'];
const BASE={candle:.22,momentum:.16,pattern:.19,micro:.10,alternate:.18,reversal:.15};

let running=true,timer=null,store=null;
let lastAsset='';
let candlesMap=new Map();
let examples=[];
let learnedKeys=new Set();
let processedKeys=new Set();
let pending=[];
let modelStats={};
let stats={win:0,loss:0,draw:0};
let session={win:0,loss:0,draw:0,streak:0,maxStreak:0};
let lastForecastKey=null;
let lastResult='---';
let lastReport={};
let historicalCount=0;
let backtestResult=null;
let backtestCount=0;
let lastSource='--';
let lastSpan=0;
let lastReversal={};
let lastMode='--';
let lastDataSignature='';
let seeded=false;

function blankModels(){
const o={};
for(const m of MODEL_NAMES)o[m]={correct:0,wrong:0};
return o;
}

modelStats=blankModels();

function key(symbol){
return PREFIX+String(symbol).replace(/[^a-zA-Z0-9_-]/g,'_');
}

function save(){
if(!lastAsset)return;
try{
localStorage.setItem(key(lastAsset),JSON.stringify({
version:VERSION,symbol:lastAsset,
examples:examples.slice(-700),
learnedKeys:[...learnedKeys].slice(-5000),
stats,modelStats,pending,lastResult,
backtestResult,backtestCount
}));
}catch(e){}
try{
localStorage.setItem(SESSION_KEY,JSON.stringify(session));
}catch(e){}
}

function load(symbol){
examples=[];
learnedKeys=new Set();
processedKeys=new Set();
pending=[];
stats={win:0,loss:0,draw:0};
modelStats=blankModels();
lastResult='---';
lastForecastKey=null;
seeded=false;
backtestResult=null;
backtestCount=0;

try{
let raw=localStorage.getItem(key(symbol));
if(!raw)raw=localStorage.getItem(OLD_PREFIX+String(symbol).replace(/[^a-zA-Z0-9_-]/g,'_'));
if(raw){
const d=JSON.parse(raw);
examples=Array.isArray(d.examples)?d.examples:[];
learnedKeys=new Set(d.learnedKeys||[]);
stats=d.stats||stats;
pending=Array.isArray(d.pending)?d.pending:[];
lastResult=d.lastResult||'---';
backtestResult=d.backtestResult||null;
backtestCount=Number(d.backtestCount)||0;
for(const m of MODEL_NAMES){
if(d.modelStats?.[m])modelStats[m]={
correct:Number(d.modelStats[m].correct)||0,
wrong:Number(d.modelStats[m].wrong)||0
};
}
}
}catch(e){}

try{
const s=JSON.parse(localStorage.getItem(SESSION_KEY)||'null');
if(s)session={...session,...s};
}catch(e){}
}

function getReactData(){
const root=document.querySelector('#graph');
if(!root)return null;

let best=null;
let storeFound=null;
let initialPoints=[];
let initialName='not found';
let propsSymbol='';

for(const el of [root,...root.querySelectorAll('*')].slice(0,1800)){
for(const k of Object.keys(el)){
if(!k.startsWith('__reactFiber$')&&!k.startsWith('__reactInternalInstance$'))continue;
let f=el[k];
for(let depth=0;f&&depth<20;depth++,f=f.return){
const p=f.memoizedProps||f.pendingProps;
if(p){
if(typeof p.symbol==='string'&&p.symbol){
propsSymbol=p.symbol;
if(Array.isArray(p.historyPoints)){
if(!best||p.historyPoints.length>best.points.length){
best={symbol:p.symbol,points:p.historyPoints};
}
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
if(!best&&propsSymbol)best={symbol:propsSymbol,points:[]};
if(!best)return null;

let quote=null;
if(store){
try{
const state=store.getState();
quote=state.quotes?.quoteBySymbol?.[best.symbol]||null;
}catch(e){}
}

const combined=[];
const seen=new Set();

function add(arr){
if(!Array.isArray(arr))return;
for(const p of arr){
const t=Number(p?.time);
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
t=Number(t);v=Number(v);
if(!Number.isFinite(t)||!Number.isFinite(v)||v<=0)return;
const minute=Math.floor(t/60)*60;
const sec=Math.floor(t);
let c=candlesMap.get(minute);

if(!c){
c={time:minute,open:v,high:v,low:v,close:v,firstTime:t,lastTime:t,seen:new Set(),seconds:new Map()};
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

if(t<c.firstTime){c.firstTime=t;c.open=v;}
if(t>=c.lastTime){c.lastTime=t;c.close=v;}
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
const body=Math.abs(c.close-c.open);
const upper=Math.max(0,c.high-Math.max(c.open,c.close));
const lower=Math.max(0,Math.min(c.open,c.close)-c.low);
const pos=(c.close-c.low)/range;
const priorHigh=Math.max(...prev.map(x=>x.high));
const priorLow=Math.min(...prev.map(x=>x.low));
const dirs=prev.map(direction);
let bull=0,bear=0;
const reasons=[];

if(c.low<priorLow&&lower/range>.25&&pos>.6){bull+=.4;reasons.push('LOW SWEEP');}
if(c.high>priorHigh&&upper/range>.25&&pos<.4){bear+=.4;reasons.push('HIGH SWEEP');}
if(lower/range>.4&&pos>.65){bull+=.3;reasons.push('LOWER WICK');}
if(upper/range>.4&&pos<.35){bear+=.3;reasons.push('UPPER WICK');}
if(dirs.filter(x=>x<0).length>=3&&direction(c)>0){bull+=.2;reasons.push('SELL EXHAUSTION');}
if(dirs.filter(x=>x>0).length>=3&&direction(c)<0){bear+=.2;reasons.push('BUY EXHAUSTION');}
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
for(const ex of mem){
const sim=similarity(f,ex.feature);
if(sim<.35)continue;
const w=sim*sim;
ps+=ex.label*w;
pw+=w;
matches++;
}
const pattern=pw?clamp(ps/pw):0;
const micro=clamp((f.micro.slice(8).reduce((a,b)=>a+b,0)/4-
f.micro.slice(0,4).reduce((a,b)=>a+b,0)/4)*1.5);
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
matches,alt,rev
};
}

function weightsFor(ms){
const out={};
let total=0;
for(const m of MODEL_NAMES){
const s=ms[m]||{correct:0,wrong:0};
const n=s.correct+s.wrong;
const acc=n?(s.correct+2)/(n+4):.5;
out[m]=BASE[m]*(1+(n?clamp((acc-.5)*1.4,-.25,.25):0));
total+=out[m];
}
for(const m of MODEL_NAMES)out[m]/=total||1;
return out;
}

function decide(cs,mem,ms){
const r=scores(cs,mem);
if(!r)return null;
const w=weightsFor(ms);
let ensemble=0,agree=0;
for(const m of MODEL_NAMES){
ensemble+=r.scores[m]*w[m];
if(Math.sign(r.scores[m])===Math.sign(ensemble)&&Math.abs(r.scores[m])>.08)agree++;
}
let signal=ensemble>.12?'GREEN':ensemble<-.12?'RED':'WAIT';
let mode='ENSEMBLE';
let score=ensemble;
let confidence=Math.min(85,Math.round(50+Math.abs(ensemble)*35+agree*1.5));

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
}
return{...r,signal,score,confidence,mode,weights:w,ensemble};
}

function addExample(target,previous,mem){
const f=feature(previous);
const label=direction(target);
if(!f||!label)return;
if(mem.some(x=>x.time===target.time))return;
mem.push({feature:f,label,time:target.time});
if(mem.length>700)mem.shift();
}

function runWalkForward(cs){
const mem=[];
const ms=blankModels();
let correct=0,wrong=0,draw=0,tests=0;
const start=Math.max(30,Math.floor(cs.length*.1));

for(let i=start;i<cs.length;i++){
const history=cs.slice(0,i);
const target=cs[i];
const result=decide(history,mem,ms);
const actual=direction(target);

if(result&&['GREEN','RED'].includes(result.signal)&&actual){
tests++;
const predicted=result.signal==='GREEN'?1:-1;
if(predicted===actual)correct++;
else wrong++;

for(const m of MODEL_NAMES){
const vote=Math.sign(result.scores[m]);
if(!vote)continue;
if(vote===actual)ms[m].correct++;
else ms[m].wrong++;
}
}else if(!actual){
draw++;
}

addExample(target,history,mem);
}

return{
correct,wrong,draw,tests,
accuracy:tests?Number((correct/tests*100).toFixed(2)):0,
examples:mem,
modelStats:ms,
startIndex:start,
totalCandles:cs.length,
validationMethod:'CHRONOLOGICAL WALK-FORWARD'
};
}

function updateBacktest(cs){
if(cs.length<40)return;
if(backtestCount===cs.length&&backtestResult)return;

backtestResult=runWalkForward(cs);
backtestCount=cs.length;
examples=backtestResult.examples.slice(-700);
modelStats=backtestResult.modelStats;
historicalCount=cs.length;
save();
}

function learnLive(c,history){
if(learnedKeys.has(c.time))return;
addExample(c,history,examples);
learnedKeys.add(c.time);
save();
}

function validatePending(c){
const keep=[];
for(const p of pending){
if(p.targetKey!==c.time){keep.push(p);continue;}
const d=c.close-p.entryPrice;
const actual=Math.abs(d)<1e-12?0:d>0?1:-1;
const predicted=p.signal==='GREEN'?1:-1;
let outcome='DRAW';
if(actual)outcome=actual===predicted?'WIN':'LOSS';

if(outcome==='WIN'){stats.win++;session.win++;session.streak=0;}
if(outcome==='LOSS'){
stats.loss++;session.loss++;session.streak++;
session.maxStreak=Math.max(session.maxStreak,session.streak);
}
if(outcome==='DRAW'){stats.draw++;session.draw++;}
lastResult=outcome;

for(const m of MODEL_NAMES){
const vote=Math.sign(p.modelScores?.[m]||0);
if(!vote||!actual)continue;
if(vote===actual)modelStats[m].correct++;
else modelStats[m].wrong++;
}
}
pending=keep;
save();
}

function processClosed(cs,currentKey){
for(let i=0;i<cs.length;i++){
const c=cs[i];
if(c.time>=currentKey)continue;
if(!processedKeys.has(c.time)){
validatePending(c);
processedKeys.add(c.time);
}
if(!learnedKeys.has(c.time))learnLive(c,cs.slice(0,i));
}
}

function forecast(current,closed){
if(lastForecastKey===current.time)return;
lastForecastKey=current.time;
const d=decide(closed,examples,modelStats);
if(!d||!['GREEN','RED'].includes(d.signal)){
$('m60-signal').textContent='ANALYZING / WAIT';
$('m60-next').textContent='WAIT';
$('m60-conf').textContent='--';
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
$('m60-signal').textContent=d.signal+' · '+d.mode;
$('m60-signal').className='signal '+(d.signal==='GREEN'?'green':'red');
$('m60-next').textContent=d.signal;
$('m60-conf').textContent=d.confidence+'%';
$('m60-match').textContent=d.matches;
$('m60-consensus').textContent=Math.round(Math.abs(d.ensemble)*100)+'%';
$('m60-mode').textContent=d.mode;
$('m60-revscore').textContent=Math.round(d.rev.strength*100)+'%';
$('m60-reason').textContent=d.rev.reasons.join(' · ')||'No strong reversal evidence';
for(const m of MODEL_NAMES){
const v=d.scores[m];
$( 'm60-'+m).textContent=v>.08?'GREEN':v<-.08?'RED':'WAIT';
}
save();
}

function accuracy(s){
const n=s.correct+s.wrong;
return n?(s.correct/n*100).toFixed(0)+'%':'NEW';
}

function updateUI(cs,ctx,current,remaining){
$('m60-asset').textContent=ctx.symbol;
$('m60-price').textContent=Number(ctx.quote.price).toFixed(5);
$('m60-time').textContent='00:'+String(Math.ceil(remaining)).padStart(2,'0');
$('m60-conn').textContent='LIVE';
$('m60-conn').style.color='#00ef9b';
$('m60-history').textContent=cs.length;
$('m60-train').textContent=examples.length;
$('m60-pending').textContent=pending.length;
$('m60-win').textContent=stats.win;
$('m60-loss').textContent=stats.loss;
$('m60-accuracy').textContent=(stats.win+stats.loss)?(stats.win/(stats.win+stats.loss)*100).toFixed(1)+'%':'--';
$('m60-result').textContent=lastResult;
$('m60-backtest').textContent=backtestResult?backtestResult.accuracy+'%':'--';
$('m60-tests').textContent=backtestResult?.tests||0;
$('m60-span').textContent=lastSpan.toFixed(1)+'h';
$('m60-source').textContent=lastSource;
$('m60-hstatus').textContent=backtestResult?
'Walk-forward: '+backtestResult.correct+' correct / '+backtestResult.wrong+' wrong. Historical result is not a guarantee.':
'Collecting at least 40 M1 candles...';
$('m60-session').textContent=session.win+'W / '+session.loss+'L';
$('m60-engine').textContent='HISTORICAL + LIVE LEARNING';
$('m60-engine').style.color='#62e6bd';
$('m60-candle').textContent=accuracy(modelStats.candle);
$('m60-momentum').textContent=accuracy(modelStats.momentum);
$('m60-pattern').textContent=accuracy(modelStats.pattern);
$('m60-micro').textContent=accuracy(modelStats.micro);
$('m60-alternate').textContent=accuracy(modelStats.alternate);
$('m60-reversal').textContent=accuracy(modelStats.reversal);
}

function update(){
if(!running)return;
const ctx=getReactData();
if(!ctx){
$('m60-conn').textContent='NO CHART DATA';
return;
}

if(ctx.symbol!==lastAsset){
if(lastAsset)save();
lastAsset=ctx.symbol;
candlesMap=new Map();
load(ctx.symbol);
$('m60-asset').textContent=ctx.symbol;
$('m60-signal').textContent='PAIR MEMORY LOADING';
$('m60-next').textContent='WAIT';
}

ingest(ctx.points,ctx.quote);
const cs=getCandles();
if(!cs.length)return;

const now=Number(ctx.quote.time);
const price=Number(ctx.quote.price);
if(!Number.isFinite(now)||!Number.isFinite(price))return;

const currentKey=Math.floor(now/60)*60;
const current=candlesMap.get(currentKey);
if(!current)return;

const remaining=Math.max(0,60-(now%60));
lastSource=ctx.source+' + historyPoints';
lastSpan=cs.length>1?(cs[cs.length-1].time-cs[0].time)/3600:0;

if(!seeded){
const closed=cs.filter(c=>c.time<currentKey);
updateBacktest(closed);
for(let i=0;i<closed.length;i++){
if(!learnedKeys.has(closed[i].time)){
learnLive(closed[i],closed.slice(0,i));
}
}
seeded=true;
$('m60-signal').textContent='HISTORICAL MEMORY READY';
$('m60-next').textContent='WAIT';
}else{
processClosed(cs,currentKey);
if(lastForecastKey!==currentKey){
const closed=cs.filter(c=>c.time<currentKey);
if(closed.length>=30)forecast(current,closed);
}
}

const closed=cs.filter(c=>c.time<currentKey);
if(closed.length>backtestCount+1&&closed.length>=40)updateBacktest(closed);

updateUI(cs,ctx,current,remaining);

lastReport={
app:'MIZAN OTC V6.0 ADVANCED AI LEARNING',
time:new Date().toISOString(),
symbol:ctx.symbol,
price,
historyPoints:ctx.points.length,
historySource:ctx.source,
totalCandles:cs.length,
closedCandles:closed.length,
historyHours:lastSpan,
trainingSamples:examples.length,
backtest:backtestResult,
liveStats:stats,
sessionStats:session,
modelStats,
pending,
lastResult,
lastDecision:lastMode,
lastReversal,
prediction:$('m60-next').textContent,
confidence:$('m60-conf').textContent,
confidenceNote:'Heuristic confidence, not calibrated probability',
validation:'Chronological walk-forward',
note:'Read-only analysis. No guaranteed prediction.'
};
}

timer=setInterval(update,700);
update();

$('m60-min').onclick=()=>panel.classList.toggle('min');

$('m60-close').onclick=()=>{
running=false;
clearInterval(timer);
save();
panel.remove();
document.getElementById(STYLE)?.remove();
};

$('m60-reset').onclick=()=>{
if(!confirm('এই Pair-এর Learning Memory, Historical Training ও Stats Reset করবেন?'))return;
try{localStorage.removeItem(key(lastAsset));}catch(e){}
examples=[];
learnedKeys=new Set();
processedKeys=new Set();
pending=[];
stats={win:0,loss:0,draw:0};
modelStats=blankModels();
lastForecastKey=null;
backtestResult=null;
backtestCount=0;
seeded=false;
lastResult='RESET';
save();
$('m60-signal').textContent='PAIR MEMORY RESET';
$('m60-next').textContent='WAIT';
};

$('m60-session-reset').onclick=()=>{
if(!confirm('Global Session Stats Reset করবেন?'))return;
session={win:0,loss:0,draw:0,streak:0,maxStreak:0};
save();
$('m60-session').textContent='0W / 0L';
};

$('m60-copy').onclick=()=>{
const report=JSON.stringify(lastReport,null,2);
const fallback=()=>{
const t=document.createElement('textarea');
t.value=report;
document.body.appendChild(t);
t.select();
document.execCommand('copy');
t.remove();
$('m60-copy').textContent='COPIED';
};
if(navigator.clipboard?.writeText){
navigator.clipboard.writeText(report).then(()=>{
$('m60-copy').textContent='COPIED';
}).catch(fallback);
}else fallback();
};

const drag=$('m60-drag');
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

window.addEventListener('pagehide',save);

})();
