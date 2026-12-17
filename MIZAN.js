(function(){
'use strict';

const ID='mizan-live-v43';
const STYLE='mizan-live-v43-style';

document.getElementById(ID)?.remove();
document.getElementById(STYLE)?.remove();

const css=document.createElement('style');
css.id=STYLE;
css.textContent=`
#mizan-v43{position:fixed;top:90px;left:10px;width:270px;max-width:calc(100vw - 20px);z-index:2147483647;background:linear-gradient(145deg,#101a30,#172d43);color:#fff;border:1px solid #315b78;border-radius:11px;box-shadow:0 7px 25px #0009;font:11px Arial,sans-serif;overflow:hidden;user-select:none}
#mizan-v43 *{box-sizing:border-box}
#mizan-v43 .head{padding:7px 9px;background:linear-gradient(90deg,#087f8c,#2455a4);display:flex;justify-content:space-between;align-items:center;cursor:move;touch-action:none}
#mizan-v43 .brand{font-size:11px;font-weight:bold;letter-spacing:.3px}
#mizan-v43 button{border:0;border-radius:5px;background:#ffffff20;color:white;padding:3px 7px;font-weight:bold}
#mizan-v43 .body{padding:7px 9px}
#mizan-v43 .top{display:flex;justify-content:space-between;align-items:center;gap:6px}
#mizan-v43 .asset{color:#9edaff;font-weight:bold;font-size:11px;overflow:hidden;text-overflow:ellipsis}
#mizan-v43 .muted{color:#9fb4c8}
#mizan-v43 .price{font-size:20px;font-weight:bold;margin:3px 0;color:#fff}
#mizan-v43 .signal{font-size:15px;font-weight:bold;text-align:center;padding:6px;border-radius:6px;background:#ffffff12;margin:5px 0}
#mizan-v43 .green{color:#00ef9b}
#mizan-v43 .red{color:#ff657b}
#mizan-v43 .line{display:flex;justify-content:space-between;align-items:center;gap:5px;margin:4px 0}
#mizan-v43 .grid{display:grid;grid-template-columns:1fr 1fr;gap:3px 12px;margin-top:5px}
#mizan-v43 .stat{display:flex;justify-content:space-between;gap:5px;padding:3px 0;border-bottom:1px solid #ffffff12}
#mizan-v43 .foot{display:flex;gap:5px;margin-top:6px}
#mizan-v43 .foot button{flex:1;padding:6px 2px;background:#245b78;font-size:10px}
#mizan-v43 .pulse{animation:mizanpulse43 1.5s infinite}
#mizan-v43 .learning{color:#62e6bd;font-weight:bold}
#mizan-v43.min .body{display:none}
@keyframes mizanpulse43{0%,100%{opacity:1}50%{opacity:.55}}
`;
document.head.appendChild(css);

const panel=document.createElement('div');
panel.id='mizan-v43';
panel.innerHTML=`
<div class="head" id="mizan-v43-drag">
<span class="brand">✦ MIZAN LIVE M1 V4.3</span>
<span><button id="mizan-min">−</button> <button id="mizan-close">×</button></span>
</div>
<div class="body">
<div class="top"><span class="asset" id="mizan-asset">DETECTING</span><span class="muted" id="mizan-conn">CONNECTING</span></div>
<div class="price" id="mizan-price">---</div>
<div class="line"><span class="muted">M1 COUNTDOWN</span><b id="mizan-time">--</b></div>
<div class="signal pulse" id="mizan-signal">LEARNING...</div>
<div class="grid">
<div class="stat"><span class="muted">NEXT M1</span><b id="mizan-next">WAITING</b></div>
<div class="stat"><span class="muted">CONFIDENCE</span><b id="mizan-confidence">---</b></div>
<div class="stat"><span class="muted">CANDLES</span><b id="mizan-bars">0</b></div>
<div class="stat"><span class="muted">MEMORY</span><b id="mizan-memory" class="learning">0</b></div>
<div class="stat"><span class="muted">WIN</span><b id="mizan-win" class="green">0</b></div>
<div class="stat"><span class="muted">LOSS</span><b id="mizan-loss" class="red">0</b></div>
<div class="stat"><span class="muted">DRAW</span><b id="mizan-draw">0</b></div>
<div class="stat"><span class="muted">ACCURACY</span><b id="mizan-accuracy">---</b></div>
<div class="stat"><span class="muted">PENDING</span><b id="mizan-pending">0</b></div>
<div class="stat"><span class="muted">LAST RESULT</span><b id="mizan-result">---</b></div>
</div>
<div class="line"><span class="muted">LEARNING ENGINE</span><b id="mizan-engine" class="learning">STARTING</b></div>
<div class="foot"><button id="mizan-copy">COPY REPORT</button><button id="mizan-reset">RESET</button></div>
</div>`;
document.body.appendChild(panel);

const $=id=>document.getElementById(id);

let running=true;
let store=null;
let lastAsset='';
let lastQuoteTime=0;
let sessionCandles=new Map();
let learnedKeys=new Set();
let examples=[];
let pending=[];
let stats={win:0,loss:0,draw:0};
let lastResult='---';
let lastForecastKey=null;
let latest={};
let seeded=false;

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
}catch(e){
return null;
}
}

function resetPairMemory(){
sessionCandles=new Map();
learnedKeys=new Set();
examples=[];
pending=[];
stats={win:0,loss:0,draw:0};
lastResult='---';
lastForecastKey=null;
lastQuoteTime=0;
seeded=false;
}

function addTick(t,v){
t=Number(t);
v=Number(v);
if(!Number.isFinite(t)||!Number.isFinite(v)||v<=0)return;

const key=Math.floor(t/60)*60;
const sec=Math.floor(t);
let c=sessionCandles.get(key);

if(!c){
c={time:key,seconds:new Map(),open:v,high:v,low:v,close:v,firstTime:t,lastTime:t};
sessionCandles.set(key,c);
}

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
}else if(t===c.firstTime){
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
const secs=[...c.seconds.values()].sort((a,b)=>a.time-b.time);
const range=Math.max(c.high-c.low,Math.abs(c.close-c.open),1e-12);
const bins=Array(12).fill(0);
const counts=Array(12).fill(0);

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

const micro=makeMicro(last[3]);

return{directions,micro};
}

function similarity(a,b){
let d=0;
for(let i=0;i<4;i++)d+=Math.abs(a.directions[i]-b.directions[i])*.12;
for(let i=0;i<12;i++)d+=Math.abs(a.micro[i]-b.micro[i])*.04;
return Math.max(0,1-d/1.0);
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

for(let i=0;i<4;i++){
candleScore+=feature.directions[i]*weights[i];
}

const m5=(last.close-candles[n-6].close)/avgRange;
const m15=(last.close-candles[n-16].close)/avgRange;
const momentum=Math.tanh(m5*.25+m15*.12);

let trendScore=candleScore*.65+momentum*.35;

let memoryScore=0;
let memoryWeight=0;

for(const ex of examples){
const sim=similarity(feature,ex.feature);
if(sim<.35)continue;
const w=sim*sim;
memoryScore+=ex.label*w;
memoryWeight+=w;
}

const learnedScore=memoryWeight?memoryScore/memoryWeight:0;
const memoryStrength=memoryWeight?Math.min(.45,examples.length/30)*Math.min(1,memoryWeight/3):0;

const score=trendScore*(1-memoryStrength)+learnedScore*memoryStrength;

let signal='WAIT';
if(score>.12)signal='GREEN';
else if(score<-.12)signal='RED';

const confidence=Math.min(99,Math.round(Math.abs(score)*100));

return{signal,score,confidence,feature,memoryMatches:examples.length};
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
time:target.time,
range:target.high-target.low
});

learnedKeys.add(target.time);

if(examples.length>500)examples.shift();
}

function validatePending(closedCandle){
const remaining=[];

for(const p of pending){
if(p.targetKey!==closedCandle.time){
remaining.push(p);
continue;
}

const diff=closedCandle.close-p.entryPrice;

if(Math.abs(diff)<1e-12){
stats.draw++;
lastResult='DRAW';
}else if((p.signal==='GREEN'&&diff>0)||(p.signal==='RED'&&diff<0)){
stats.win++;
lastResult='WIN';
}else{
stats.loss++;
lastResult='LOSS';
}

}

pending=remaining;
}

function processClosedCandles(candles,currentKey){
const closed=candles.filter(c=>c.time<currentKey);

for(let i=0;i<closed.length;i++){
const c=closed[i];

if(!learnedKeys.has(c.time)){
learnCandle(closed,i);
}

validatePending(c);
}
}

function forecastNext(current,closedCandles){
if(lastForecastKey===current.time)return;
lastForecastKey=current.time;

const result=calculateForecast(closedCandles);

if(!result||!['GREEN','RED'].includes(result.signal)){
$('mizan-signal').textContent='COLLECTING DATA';
$('mizan-signal').className='signal pulse';
$('mizan-next').textContent='WAIT';
$('mizan-confidence').textContent='---';
return;
}

const entryPrice=current.open;

if(!Number.isFinite(entryPrice)||entryPrice<=0){
$('mizan-signal').textContent='WAIT PRICE';
return;
}

pending.push({
symbol:lastAsset,
signal:result.signal,
targetKey:current.time,
entryPrice,
score:result.score,
confidence:result.confidence,
createdAt:Date.now()
});

$('mizan-signal').textContent=result.signal;
$('mizan-signal').className='signal pulse '+(result.signal==='GREEN'?'green':'red');
$('mizan-next').textContent=result.signal+' LOCKED';
$('mizan-confidence').textContent=result.confidence+'%';
}

function updateStats(){
const total=stats.win+stats.loss;
$('mizan-win').textContent=stats.win;
$('mizan-loss').textContent=stats.loss;
$('mizan-draw').textContent=stats.draw;
$('mizan-accuracy').textContent=total?((stats.win/total)*100).toFixed(1)+'%':'---';
$('mizan-pending').textContent=pending.length;
$('mizan-result').textContent=lastResult;
$('mizan-memory').textContent=examples.length;
}

function update(){
if(!running)return;

const d=findContext();

if(!d){
$('mizan-conn').textContent='NO DATA';
$('mizan-signal').textContent='WAITING FOR CHART';
return;
}

const {symbol,points,quote}=d;
const price=Number(quote.price);
const time=Number(quote.time);

if(!Number.isFinite(price)||!Number.isFinite(time))return;

if(symbol!==lastAsset){
lastAsset=symbol;
resetPairMemory();
$('mizan-asset').textContent=symbol;
$('mizan-signal').textContent='NEW PAIR LEARNING';
$('mizan-next').textContent='WAITING';
$('mizan-confidence').textContent='---';
}

ingest(points,quote);

const candles=getCandles();
if(!candles.length)return;

const currentKey=Math.floor(time/60)*60;
const current=sessionCandles.get(currentKey);
if(!current)return;

const remaining=Math.max(0,60-(time%60));

$('mizan-conn').textContent='LIVE';
$('mizan-conn').style.color='#00ef9b';
$('mizan-asset').textContent=symbol;
$('mizan-price').textContent=price.toFixed(5);
$('mizan-time').textContent='00:'+String(Math.ceil(remaining)).padStart(2,'0');
$('mizan-bars').textContent=candles.length;

if(!seeded){
seeded=true;
const closed=candles.filter(c=>c.time<currentKey);
for(let i=0;i<closed.length;i++)learnCandle(closed,i);
$('mizan-signal').textContent='MEMORY INITIALIZED';
$('mizan-next').textContent='WAITING FOR CLOSE';
}else{
processClosedCandles(candles,currentKey);

if(lastForecastKey!==currentKey){
const closed=candles.filter(c=>c.time<currentKey);
forecastNext(current,closed);
}
}

$('mizan-engine').textContent='ACTIVE LEARNING';
$('mizan-engine').style.color='#62e6bd';

updateStats();

latest={
app:'MIZAN LIVE M1 V4.3',
time:new Date().toISOString(),
symbol,
price,
currentCandle:currentKey,
countdown:Math.ceil(remaining),
candles:candles.length,
historyPoints:points.length,
secondsObserved:current.seconds.size,
signal:$('mizan-signal').textContent,
nextCandle:$('mizan-next').textContent,
confidence:$('mizan-confidence').textContent,
memoryCandles:examples.length,
memorySamples:examples.length,
stats:{...stats},
pending:pending.length,
pendingSignals:pending,
learningMode:'SESSION RAM',
pairResetOnChange:true
};
}

const timer=setInterval(update,500);
update();

$('mizan-min').onclick=()=>panel.classList.toggle('min');

$('mizan-close').onclick=()=>{
running=false;
clearInterval(timer);
panel.remove();
document.getElementById(STYLE)?.remove();
};

$('mizan-reset').onclick=()=>{
resetPairMemory();
$('mizan-signal').textContent='MEMORY RESET';
$('mizan-next').textContent='WAITING';
$('mizan-confidence').textContent='---';
updateStats();
};

$('mizan-copy').onclick=()=>{
const txt=JSON.stringify({
...latest,
stats,
memoryExamples:examples,
pendingSignals:pending
},null,2);

if(navigator.clipboard?.writeText){
navigator.clipboard.writeText(txt)
.then(()=>$('mizan-copy').textContent='COPIED')
.catch(()=>fallbackCopy(txt));
}else fallbackCopy(txt);

function fallbackCopy(t){
const a=document.createElement('textarea');
a.value=t;
document.body.appendChild(a);
a.select();
document.execCommand('copy');
a.remove();
$('mizan-copy').textContent='COPIED';
}
};

const drag=$('mizan-v43-drag');
let dragging=false;
let dx=0;
let dy=0;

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

})();
