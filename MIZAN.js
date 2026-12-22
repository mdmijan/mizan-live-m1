javascript:(()=>{
'use strict';

const ID='mizan-server-v673';
document.getElementById(ID)?.remove();

const VERSION='6.7.3';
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
ageValues:[],
pollIntervals:[],
lastPollTime:0,
quoteAge:{min:null,max:null,avg:null,median:null,p95:null,count:0},
relativeDelay:{min:null,max:null,avg:null,median:null,p95:null},
gapMinutes:[],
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
for(const k of ['symbol','asset','activeSymbol','currentSymbol','pair']){
const v=o[k];
if(typeof v==='string'&&/_otc$/i.test(v)){
graphSymbol=v;
break;
}
}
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

function percentile(values,p){
if(!values.length)return null;
const a=values.slice().sort((x,y)=>x-y);
const index=Math.min(a.length-1,Math.max(0,Math.ceil(p*a.length)-1));
return a[index];
}

function stats(values){
if(!values.length)return {min:null,max:null,avg:null,median:null,p95:null};
return {
min:Math.min(...values),
max:Math.max(...values),
avg:values.reduce((a,b)=>a+b,0)/values.length,
median:percentile(values,.5),
p95:percentile(values,.95)
};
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
R.ageValues=[];
R.pollIntervals=[];
R.lastPollTime=0;
R.quoteAge={min:null,max:null,avg:null,median:null,p95:null,count:0};
R.relativeDelay={min:null,max:null,avg:null,median:null,p95:null};
R.gapMinutes=[];
}

function updateTimeStats(){
const raw=stats(R.ageValues);
R.quoteAge={...raw,count:R.ageValues.length};

if(R.ageValues.length){
const baseline=raw.min;
const relative=R.ageValues.map(x=>Math.max(0,x-baseline));
R.relativeDelay=stats(relative);
}else{
R.relativeDelay=stats([]);
}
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

R.lastObservedPrice=p;

const age=receiveTime-eventTime;
R.ageValues.push(age);
if(R.ageValues.length>MAX_TICKS)R.ageValues.shift();
updateTimeStats();

const tick={
pair,
eventTime,
receiveTime,
price:p,
timeSource,
signedAge:age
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
signedAge:age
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
const latestMinute=minutes.length?minutes[minutes.length-1]:0;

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
timeSource:first.timeSource==='QUOTE'?'QUOTE':'MIXED',
candleStatus:minute<latestMinute?'OBSERVED CLOSED':'CURRENT / INCOMPLETE'
});
}

R.candles=result;
R.currentCandle=result.length?result[result.length-1]:null;

R.sameTimeConflicts=result.reduce((n,c)=>n+c.sameTimestampConflicts,0);

R.gapMinutes=[];
for(let i=1;i<minutes.length;i++){
const gap=(minutes[i]-minutes[i-1])/60000;
if(gap>1)R.gapMinutes.push({
from:minutes[i-1],
to:minutes[i],
missingMinutes:gap-1
});
}
}

function poll(){
const now=Date.now();
if(R.lastPollTime){
const interval=now-R.lastPollTime;
R.pollIntervals.push(interval);
if(R.pollIntervals.length>MAX_SAMPLES)R.pollIntervals.shift();
}
R.lastPollTime=now;
}

function dataSufficiency(){
const span=R.candles.length>1?
(R.candles[R.candles.length-1].time-R.candles[0].time)/60000:0;

const closed=R.candles.filter(c=>c.candleStatus==='OBSERVED CLOSED').length;

const enough=
R.uniqueQuotes>=100&&
closed>=10&&
span>=10;

return {
status:enough?'DATA SUFFICIENT FOR NEXT VALIDATION':'INSUFFICIENT DATA',
uniqueQuotes:R.uniqueQuotes,
closedObservedCandles:closed,
candleCount:R.candles.length,
spanMinutes:span,
minimumQuotes:100,
minimumClosedCandles:10,
minimumSpanMinutes:10
};
}

function qualityScore(){
const suff=dataSufficiency();
if(suff.status!=='DATA SUFFICIENT FOR NEXT VALIDATION')return null;

let score=100;
score-=Math.min(25,R.fallbackTimes*2);
score-=Math.min(20,R.invalidTimes*2);
score-=Math.min(15,R.outOfOrder);
score-=Math.min(15,R.sameTimeConflicts);
score-=Math.min(20,R.gapMinutes.length*3);

const pollStats=stats(R.pollIntervals);
if(pollStats.max!==null&&pollStats.max>1500)score-=Math.min(10,Math.floor(pollStats.max/1000));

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
quoteAgeSigned:R.quoteAge,
relativeDelay:R.relativeDelay,
relativeDelayNote:'Relative to the minimum observed signed age. Not actual network latency.',
pollingInterval:stats(R.pollIntervals),
candles:R.candles.slice(-120),
currentCandle:R.currentCandle,
minuteGaps:R.gapMinutes,
dataSufficiency:dataSufficiency(),
diagnosticScore:qualityScore(),
scoreNote:'Score is available only after minimum data requirements. It is not prediction accuracy or win rate.',
recentTicks:R.ticks.slice(-100),
recentSamples:R.samples.slice(-80),
errors:R.errors
};
}

function esc(v){
return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

const panel=document.createElement('div');
panel.id=ID;
panel.style.cssText='position:fixed;z-index:2147483647;top:65px;left:6px;width:310px;max-width:calc(100vw - 12px);max-height:78vh;overflow:auto;background:rgba(12,18,29,.94);color:#eaf2ff;border:1px solid #53657c;border-radius:12px;padding:10px;font:12px Arial,sans-serif;box-shadow:0 5px 25px #0008;backdrop-filter:blur(10px);';

panel.innerHTML=`
<div id="${ID}-head" style="display:flex;justify-content:space-between;align-items:center;gap:6px;cursor:move">
<b style="font-size:13px">MIZAN SERVER V6.7.3</b>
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

let timer=null;

$('close').onclick=()=>{
R.running=false;
if(timer)clearInterval(timer);
panel.remove();
style.remove();
};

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
const suff=dataSufficiency();
const score=qualityScore();
const delay=R.relativeDelay;
const pollStats=stats(R.pollIntervals);

$('status').textContent=R.pair?'LIVE · '+R.pair:'PAIR NOT DETECTED';

$('stats').innerHTML=
`Source: ${esc(R.source||'Searching...')}<br>`+
`Store: ${esc(R.store||'—')}<br>`+
`Observations: ${R.observations} | Unique: ${R.uniqueQuotes}<br>`+
`Duplicates: ${R.duplicates} | Changes: ${R.candles.reduce((n,x)=>n+x.priceChanges,0)}<br>`+
`Out of order: ${R.outOfOrder} | Late: ${R.lateQuotes}<br>`+
`Invalid: ${R.invalidTimes} | Fallback: ${R.fallbackTimes}<br>`+
`Timestamp conflicts: ${R.sameTimeConflicts}<br>`+
`Signed age avg: ${R.quoteAge.avg===null?'—':Math.round(R.quoteAge.avg)+' ms'}<br>`+
`Relative delay median: ${delay.median===null?'—':Math.round(delay.median)+' ms'}<br>`+
`Relative delay P95: ${delay.p95===null?'—':Math.round(delay.p95)+' ms'}<br>`+
`Polling max: ${pollStats.max===null?'—':Math.round(pollStats.max)+' ms'}<br>`+
`Missing minutes: ${R.gapMinutes.reduce((n,x)=>n+x.missingMinutes,0)}`;

$('candle').innerHTML=
`<b>DATA VALIDATION</b><br>`+
`Status: ${esc(suff.status)}<br>`+
`Quotes: ${suff.uniqueQuotes}/${suff.minimumQuotes}<br>`+
`Closed observed candles: ${suff.closedObservedCandles}/${suff.minimumClosedCandles}<br>`+
`Time span: ${suff.spanMinutes.toFixed(1)}/${suff.minimumSpanMinutes} min<br>`+
`Diagnostic score: ${score===null?'INSUFFICIENT DATA':score+'/100'}<br><br>`+
(c?
`<b>EVENT-TIME CANDLE</b><br>`+
`Time: ${new Date(c.time).toLocaleTimeString()}<br>`+
`O: ${c.open} | H: ${c.high}<br>`+
`L: ${c.low} | C: ${c.close}<br>`+
`Ticks: ${c.observations} | Changes: ${c.priceChanges}<br>`+
`Status: ${c.candleStatus}`:
'Waiting for quote data...');
}

function scan(){
if(!R.running||!document.getElementById(ID))return;
poll();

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
timer=setInterval(scan,POLL);

window.__MIZAN_SERVER_V673__={
report,
stop:()=>{
R.running=false;
clearInterval(timer);
},
version:VERSION
};

})();
