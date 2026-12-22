javascript:(()=>{
'use strict';

const ID='mizan-server-v672';
document.getElementById(ID)?.remove();

const VERSION='6.7.2';
const MAX_TICKS=12000;
const MAX_SAMPLES=500;
const POLL=500;

const R={
pair:'',
source:'',
store:'',
observations:0,
uniqueQuotes:0,
duplicates:0,
invalidTimes:0,
fallbackTimes:0,
outOfOrder:0,
lateQuotes:0,
sameTimeConflicts:0,
errors:[],
ticks:[],
samples:[],
seen:new Set(),
lastArrivalTime:0,
lastObservedPrice:null,
currentCandle:null,
candles:[],
quoteAge:{min:null,max:null,avg:null,count:0},
running:true,
minimized:false
};

const $=id=>document.getElementById(ID+'-'+id);

function normTime(v){
let n=Number(v);
if(!Number.isFinite(n)||n<=0)return null;
if(n<1e12)n*=1000;
if(n<1e11||n>1e14)return null;
return Math.round(n);
}

function priceOf(q){
if(!q||typeof q!=='object')return null;
for(const k of ['price','value','rate','close','quote']){
const n=Number(q[k]);
if(Number.isFinite(n)&&n>0)return n;
}
return null;
}

function timeOf(q){
if(!q||typeof q!=='object')return null;
for(const k of ['time','timestamp','t','createdAt','date']){
const t=normTime(q[k]);
if(t)return t;
}
return null;
}

function safeWalk(root,fn,maxDepth=9,maxNodes=12000){
const seen=new WeakSet();
let count=0;
function walk(o,d){
if(!o||typeof o!=='object'||d>maxDepth||count>=maxNodes)return;
if(seen.has(o))return;
seen.add(o);
count++;
try{fn(o,d)}catch(e){}
let keys;
try{keys=Object.keys(o)}catch(e){return}
for(let i=0;i<keys.length&&count<maxNodes;i++){
let v;
try{v=o[keys[i]]}catch(e){continue}
if(v&&typeof v==='object')walk(v,d+1);
}
}
walk(root,0);
}

function getReactRoots(){
const roots=[];
const nodes=[document.querySelector('#graph'),document.body];
const used=new Set();
for(const base of nodes){
if(!base)continue;
let el=base;
for(let i=0;el&&i<8;i++,el=el.parentElement){
const keys=Object.keys(el);
for(const k of keys){
if(k.startsWith('__reactFiber$')||k.startsWith('__reactInternalInstance$')){
const f=el[k];
if(f&&!used.has(f)){used.add(f);roots.push(f)}
}
}
}
}
return roots;
}

function getHookObjects(fiber){
const out=[];
const visited=new Set();
let f=fiber;
for(let depth=0;f&&depth<30;depth++,f=f.return){
let h=f.memoizedState;
let guard=0;
while(h&&typeof h==='object'&&guard++<100){
if(h.memoizedState&&typeof h.memoizedState==='object')out.push(h.memoizedState);
h=h.next;
}
if(f.memoizedProps)out.push(f.memoizedProps);
if(f.stateNode&&typeof f.stateNode==='object')out.push(f.stateNode);
}
return out;
}

function findData(){
const roots=getReactRoots();
let quoteMap=null;
let graphSymbol='';
let source='';
let storeName='';

for(const root of roots){
const objects=getHookObjects(root);
for(const obj of objects){
safeWalk(obj,o=>{
if(!quoteMap&&o.quotes&&o.quotes.quoteBySymbol&&typeof o.quotes.quoteBySymbol==='object'){
quoteMap=o.quotes.quoteBySymbol;
source='state.quotes.quoteBySymbol';
storeName='HOOK SNAPSHOT';
}
if(!quoteMap&&o.quoteBySymbol&&typeof o.quoteBySymbol==='object'){
quoteMap=o.quoteBySymbol;
source='quoteBySymbol';
storeName='HOOK SNAPSHOT';
}
if(!graphSymbol){
safeWalk(o,x=>{
if(graphSymbol)return;
for(const k of ['symbol','asset','activeSymbol','currentSymbol','pair']){
const v=x[k];
if(typeof v==='string'&&/_otc$/i.test(v)){
graphSymbol=v;
break;
}
}
},5,2500);
}
},8,8000);
if(quoteMap&&graphSymbol)break;
}
if(quoteMap)break;
}

if(!quoteMap)return null;

const keys=Object.keys(quoteMap).filter(k=>quoteMap[k]&&typeof quoteMap[k]==='object');
let pair=graphSymbol&&quoteMap[graphSymbol]?graphSymbol:'';

if(!pair){
const urlPair=location.href.match(/[A-Z0-9]+_[A-Z0-9]+/i);
if(urlPair&&quoteMap[urlPair[0]])pair=urlPair[0];
}
if(!pair&&keys.length===1)pair=keys[0];

if(!pair)return {quoteMap,pair:'',source,storeName,keys};
return {quoteMap,pair,quote:quoteMap[pair],source,storeName,keys};
}

function addAge(age){
if(!Number.isFinite(age))return;
const a=R.quoteAge;
a.count++;
a.min=a.min===null?age:Math.min(a.min,age);
a.max=a.max===null?age:Math.max(a.max,age);
a.avg=a.avg===null?age:a.avg+(age-a.avg)/a.count;
}

function resetPair(pair){
R.pair=pair;
R.source='';
R.store='';
R.observations=0;
R.uniqueQuotes=0;
R.duplicates=0;
R.invalidTimes=0;
R.fallbackTimes=0;
R.outOfOrder=0;
R.lateQuotes=0;
R.sameTimeConflicts=0;
R.errors=[];
R.ticks=[];
R.samples=[];
R.seen.clear();
R.lastArrivalTime=0;
R.lastObservedPrice=null;
R.currentCandle=null;
R.candles=[];
R.quoteAge={min:null,max:null,avg:null,count:0};
}

function addQuote(pair,q,source,store){
const p=priceOf(q);
if(p===null)return;

const receiveTime=Date.now();
let eventTime=timeOf(q);
let timeSource='QUOTE';

if(!eventTime){
R.invalidTimes++;
eventTime=receiveTime;
timeSource='RECEIVE_FALLBACK';
R.fallbackTimes++;
}

R.observations++;
R.source=source;
R.store=store;

const signature=pair+'|'+eventTime+'|'+p;
if(R.seen.has(signature)){
R.duplicates++;
return;
}

R.seen.add(signature);

if(eventTime<R.lastArrivalTime)R.outOfOrder++;
if(R.lastArrivalTime&&Math.floor(eventTime/60000)<Math.floor(R.lastArrivalTime/60000))R.lateQuotes++;
R.lastArrivalTime=Math.max(R.lastArrivalTime,eventTime);

if(R.lastObservedPrice!==null&&R.lastObservedPrice!==p){}
R.lastObservedPrice=p;

const age=receiveTime-eventTime;
addAge(age);

const tick={
pair,
eventTime,
receiveTime,
price:p,
timeSource,
age
};

R.ticks.push(tick);
R.uniqueQuotes++;

if(R.ticks.length>MAX_TICKS){
const removed=R.ticks.shift();
R.seen.delete(removed.pair+'|'+removed.eventTime+'|'+removed.price);
}

if(R.samples.length>=MAX_SAMPLES)R.samples.shift();
R.samples.push({
receiveTime,
eventTime,
price:p,
pair,
timeSource,
age
});

rebuildCandles();
}

function rebuildCandles(){
const groups=new Map();

for(const t of R.ticks){
const minute=Math.floor(t.eventTime/60000)*60000;
if(!groups.has(minute))groups.set(minute,[]);
groups.get(minute).push(t);
}

const result=[];
const minutes=Array.from(groups.keys()).sort((a,b)=>a-b);

for(const minute of minutes){
const list=groups.get(minute);
list.sort((a,b)=>a.eventTime-b.eventTime||a.receiveTime-b.receiveTime);

let high=-Infinity;
let low=Infinity;
let changes=0;
let previous=null;
let conflicts=0;
const timestamps=new Map();

for(const t of list){
high=Math.max(high,t.price);
low=Math.min(low,t.price);
if(previous!==null&&previous!==t.price)changes++;
previous=t.price;
timestamps.set(t.eventTime,(timestamps.get(t.eventTime)||0)+1);
}

for(const n of timestamps.values())if(n>1)conflicts+=n-1;

const first=list[0];
const last=list[list.length-1];

result.push({
pair:R.pair,
time:minute,
open:first.price,
high,
low,
close:last.price,
firstTime:first.eventTime,
lastTime:last.eventTime,
observations:list.length,
priceChanges:changes,
sameTimestampConflicts:conflicts,
timeSource:first.timeSource==='QUOTE'?'QUOTE':'MIXED'
});
}

R.candles=result;
R.currentCandle=result.length?result[result.length-1]:null;
R.sameTimeConflicts=result.reduce((n,c)=>n+c.sameTimestampConflicts,0);
}

function qualityScore(){
let score=100;
if(!R.uniqueQuotes)score-=50;
if(R.fallbackTimes)score-=Math.min(25,R.fallbackTimes*2);
if(R.invalidTimes)score-=Math.min(20,R.invalidTimes*2);
if(R.outOfOrder)score-=Math.min(20,R.outOfOrder);
if(R.sameTimeConflicts)score-=Math.min(15,R.sameTimeConflicts);
return Math.max(0,Math.min(100,score));
}

function report(){
return {
version:VERSION,
status:R.pair?'LIVE QUOTE MONITORING':'WAITING FOR ACTIVE PAIR',
pair:R.pair,
source:R.source,
storeSource:R.store,
observations:R.observations,
uniqueQuotes:R.uniqueQuotes,
duplicates:R.duplicates,
invalidTimes:R.invalidTimes,
fallbackTimes:R.fallbackTimes,
outOfOrder:R.outOfOrder,
lateQuotes:R.lateQuotes,
sameTimestampConflicts:R.sameTimeConflicts,
quoteAge:R.quoteAge,
candles:R.candles.slice(-120),
currentCandle:R.currentCandle,
recentTicks:R.ticks.slice(-100),
recentSamples:R.samples.slice(-80),
diagnosticScore:qualityScore(),
scoreNote:'Rule-based diagnostic score, not prediction accuracy or win rate.',
errors:R.errors
};
}

function esc(v){
return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

const panel=document.createElement('div');
panel.id=ID;
panel.style.cssText='position:fixed;z-index:2147483647;top:65px;left:6px;width:300px;max-width:calc(100vw - 12px);max-height:78vh;overflow:auto;background:rgba(12,18,29,.94);color:#eaf2ff;border:1px solid #53657c;border-radius:12px;padding:10px;font:12px Arial,sans-serif;box-shadow:0 5px 25px #0008;backdrop-filter:blur(10px);';
panel.innerHTML=`
<div id="${ID}-head" style="display:flex;justify-content:space-between;align-items:center;gap:6px;cursor:move">
<b style="font-size:13px">MIZAN SERVER V6.7.2</b>
<div>
<button id="${ID}-min">−</button>
<button id="${ID}-close">×</button>
</div>
</div>
<div id="${ID}-body">
<div id="${ID}-status" style="margin:8px 0;color:#8de0ad">CONNECTING...</div>
<div id="${ID}-stats" style="line-height:1.8"></div>
<div id="${ID}-candle" style="margin-top:8px;padding:7px;background:#ffffff10;border-radius:7px"></div>
<div style="display:flex;gap:5px;margin-top:9px;flex-wrap:wrap">
<button id="${ID}-copy">COPY REPORT</button>
<button id="${ID}-reset">RESET PAIR</button>
</div>
<div style="margin-top:7px;color:#9eacbf;font-size:10px">Read-only monitor · Event-time reconstruction · No trade execution</div>
</div>`;

document.body.appendChild(panel);

const style=document.createElement('style');
style.textContent='#'+ID+' button{background:#26384e;color:#fff;border:1px solid #60748e;border-radius:5px;padding:5px 8px;font-size:10px}';
document.head.appendChild(style);

$('close').onclick=()=>{R.running=false;panel.remove();style.remove();clearInterval(timer)};
$('min').onclick=()=>{
R.minimized=!R.minimized;
$('body').style.display=R.minimized?'none':'block';
$('min').textContent=R.minimized?'+':'−';
};

$('copy').onclick=async()=>{
const data=JSON.stringify(report(),null,2);
try{
await navigator.clipboard.writeText(data);
$('status').textContent='REPORT COPIED';
}catch(e){
const ta=document.createElement('textarea');
ta.value=data;
panel.appendChild(ta);
ta.select();
document.execCommand('copy');
ta.remove();
$('status').textContent='REPORT COPY ATTEMPTED';
}
};

$('reset').onclick=()=>{
if(R.pair)resetPair(R.pair);
render();
};

let drag=null;
$('head').addEventListener('pointerdown',e=>{
if(e.target.tagName==='BUTTON')return;
drag={x:e.clientX-panel.offsetLeft,y:e.clientY-panel.offsetTop};
$('head').setPointerCapture(e.pointerId);
});
$('head').addEventListener('pointermove',e=>{
if(!drag)return;
panel.style.left=Math.max(0,Math.min(innerWidth-panel.offsetWidth,e.clientX-drag.x))+'px';
panel.style.top=Math.max(0,Math.min(innerHeight-40,e.clientY-drag.y))+'px';
});
$('head').addEventListener('pointerup',()=>drag=null);
$('head').addEventListener('pointercancel',()=>drag=null);

function render(){
if(!document.getElementById(ID))return;
const c=R.currentCandle;
$('status').textContent=R.pair?'LIVE · '+R.pair:'PAIR NOT DETECTED';
$('stats').innerHTML=
`Source: ${esc(R.source||'Searching...')}<br>`+
`Store: ${esc(R.store||'—')}<br>`+
`Observations: ${R.observations} | Unique: ${R.uniqueQuotes}<br>`+
`Duplicates: ${R.duplicates} | Changes: ${R.candles.reduce((n,x)=>n+x.priceChanges,0)}<br>`+
`Out of order: ${R.outOfOrder} | Late: ${R.lateQuotes}<br>`+
`Invalid time: ${R.invalidTimes} | Fallback: ${R.fallbackTimes}<br>`+
`Same-time conflicts: ${R.sameTimeConflicts}<br>`+
`Quote delay avg: ${R.quoteAge.avg===null?'—':Math.round(R.quoteAge.avg)+' ms'}<br>`+
`Diagnostic score: ${qualityScore()}/100`;

$('candle').innerHTML=c?
`<b>EVENT-TIME CANDLE</b><br>`+
`Time: ${new Date(c.time).toLocaleTimeString()}<br>`+
`O: ${c.open} | H: ${c.high}<br>`+
`L: ${c.low} | C: ${c.close}<br>`+
`Ticks: ${c.observations} | Changes: ${c.priceChanges}<br>`+
`Timestamp conflicts: ${c.sameTimestampConflicts}`:
'Waiting for quote data...';
}

function scan(){
if(!R.running||!document.getElementById(ID))return;
try{
const data=findData();
if(!data){
$('status').textContent='REACT QUOTE SOURCE NOT FOUND';
return;
}
if(!data.pair){
$('status').textContent='QUOTE MAP FOUND · ACTIVE PAIR UNKNOWN';
R.source=data.source;
R.store=data.storeName;
return;
}
if(R.pair!==data.pair)resetPair(data.pair);
addQuote(data.pair,data.quote,data.source,data.storeName);
render();
}catch(e){
R.errors.push(String(e));
if(R.errors.length>20)R.errors.shift();
$('status').textContent='SCAN ERROR · '+String(e).slice(0,70);
}
}

scan();
const timer=setInterval(scan,POLL);
window.__MIZAN_SERVER_V672__={
report,
stop:()=>{
R.running=false;
clearInterval(timer);
},
version:VERSION
};

})();
