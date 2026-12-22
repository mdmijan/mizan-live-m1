javascript:(()=>{
'use strict';

const ID='mizan-behaviour-v68';
document.getElementById(ID)?.remove();

const VERSION='6.8';
const DURATION=5*60*1000;
const POLL=500;
const MAX_TICKS=2500;
const TARGET_PAIR='USDBDT_otc';

const SEED=[
[1797909900000,132.044,132.047,132.028,132.032,22],
[1797909960000,132.030,132.035,131.955,131.957,68],
[1797910020000,131.965,132.001,131.951,131.999,55],
[1797910080000,132.004,132.009,131.983,131.991,47],
[1797910140000,131.999,131.999,131.957,131.966,46],
[1797910200000,131.962,132.006,131.949,132.006,50],
[1797910260000,132.003,132.018,131.978,132.016,53],
[1797910320000,132.031,132.049,132.007,132.036,60],
[1797910380000,132.038,132.046,132.011,132.011,56],
[1797910440000,132.013,132.017,131.999,132.007,54],
[1797910500000,132.004,132.073,132.004,132.048,68]
];

const R={
pair:TARGET_PAIR,
source:'',
store:'',
start:Date.now(),
end:Date.now()+DURATION,
running:true,
finished:false,
ticks:[],
seen:new Set(),
observations:0,
duplicates:0,
errors:[],
liveCandles:[],
allCandles:[],
lastEvent:0,
lastPrice:null,
lastScan:0,
timer:null,
drag:null
};

function seedCandles(){
return SEED.map(x=>({
pair:TARGET_PAIR,
time:x[0],
open:x[1],
high:x[2],
low:x[3],
close:x[4],
observations:x[5],
priceChanges:null,
origin:'HISTORICAL GIST',
status:'CLOSED'
}));
}

R.allCandles=seedCandles();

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

function walk(o,fn,depth=0,seen=new WeakSet()){
if(!o||typeof o!=='object'||depth>8||seen.has(o))return;
seen.add(o);
try{fn(o)}catch(e){}
let keys;
try{keys=Object.keys(o)}catch(e){return}
for(const k of keys){
let v;
try{v=o[k]}catch(e){continue}
if(v&&typeof v==='object')walk(v,fn,depth+1,seen);
}
}

function findData(){
const bases=[document.querySelector('#graph'),document.body];
const roots=[];
const used=new Set();

for(const base of bases){
if(!base)continue;
let el=base;
for(let i=0;el&&i<8;i++,el=el.parentElement){
for(const k of Object.keys(el)){
if(k.startsWith('__reactFiber$')||k.startsWith('__reactInternalInstance$')){
const f=el[k];
if(f&&!used.has(f)){used.add(f);roots.push(f)}
}
}
}
}

let quoteMap=null;
let activePair='';

for(const root of roots){
let f=root;
for(let d=0;f&&d<30;d++,f=f.return){
let h=f.memoizedState;
let guard=0;
while(h&&typeof h==='object'&&guard++<100){
const obj=h.memoizedState;
if(obj&&typeof obj==='object'){
walk(obj,o=>{
if(!quoteMap&&o.quotes?.quoteBySymbol){
quoteMap=o.quotes.quoteBySymbol;
R.source='state.quotes.quoteBySymbol';
R.store='HOOK SNAPSHOT';
}
if(!quoteMap&&o.quoteBySymbol){
quoteMap=o.quoteBySymbol;
R.source='quoteBySymbol';
R.store='HOOK SNAPSHOT';
}
if(!activePair){
for(const k of ['symbol','asset','activeSymbol','currentSymbol','pair']){
if(typeof o[k]==='string'&&/_otc$/i.test(o[k])){
activePair=o[k];
break;
}
}
}
});
}
h=h.next;
}
}
if(quoteMap)break;
}

if(!quoteMap)return null;

const keys=Object.keys(quoteMap);
let pair=activePair&&quoteMap[activePair]?activePair:'';

if(!pair){
const match=location.href.match(/[A-Z0-9]+_[A-Z0-9]+/i);
if(match&&quoteMap[match[0]])pair=match[0];
}
if(!pair&&keys.length===1)pair=keys[0];

if(!pair||!quoteMap[pair])return null;
return {pair,quote:quoteMap[pair]};
}

function addQuote(pair,q){
const price=priceOf(q);
if(price===null)return;

const eventTime=timeOf(q);
if(!eventTime)return;

const key=pair+'|'+eventTime+'|'+price;
R.observations++;

if(R.seen.has(key)){
R.duplicates++;
return;
}

R.seen.add(key);
R.ticks.push({pair,eventTime,price});
if(R.ticks.length>MAX_TICKS){
const old=R.ticks.shift();
R.seen.delete(old.pair+'|'+old.eventTime+'|'+old.price);
}

R.lastEvent=Math.max(R.lastEvent,eventTime);
R.lastPrice=price;
rebuildLive();
}

function rebuildLive(){
const groups=new Map();

for(const t of R.ticks){
const minute=Math.floor(t.eventTime/60000)*60000;
if(!groups.has(minute))groups.set(minute,[]);
groups.get(minute).push(t);
}

const minutes=Array.from(groups.keys()).sort((a,b)=>a-b);
const out=[];

for(const minute of minutes){
const list=groups.get(minute).sort((a,b)=>a.eventTime-b.eventTime);
let high=-Infinity,low=Infinity,changes=0,prev=null;

for(const t of list){
high=Math.max(high,t.price);
low=Math.min(low,t.price);
if(prev!==null&&prev!==t.price)changes++;
prev=t.price;
}

out.push({
pair:R.pair,
time:minute,
open:list[0].price,
high,
low,
close:list[list.length-1].price,
observations:list.length,
priceChanges:changes,
origin:'LIVE',
status:'LIVE / VERIFY'
});
}

R.liveCandles=out;
const currentMinute=out.length?out[out.length-1].time:0;

const closed=out.filter(c=>c.time<currentMinute).map(c=>({
...c,
status:'CLOSED'
}));

R.allCandles=[
...seedCandles(),
...closed
].sort((a,b)=>a.time-b.time);
}

function direction(c){
if(c.close>c.open)return 1;
if(c.close<c.open)return -1;
return 0;
}

function features(c){
const range=Math.max(c.high-c.low,0.0000001);
const body=Math.abs(c.close-c.open);
const upper=c.high-Math.max(c.open,c.close);
const lower=Math.min(c.open,c.close)-c.low;

return {
direction:direction(c),
body,
range,
bodyRatio:body/range,
upperRatio:upper/range,
lowerRatio:lower/range,
wickRatio:(upper+lower)/range,
closePosition:(c.close-c.low)/range,
range
};
}

function classify(c){
const f=features(c);
if(f.bodyRatio<0.12)return 'DOJI';
if(f.lowerRatio>0.55&&f.bodyRatio<0.45)return 'BULLISH REJECTION';
if(f.upperRatio>0.55&&f.bodyRatio<0.45)return 'BEARISH REJECTION';
if(f.bodyRatio>0.72&&f.direction>0)return 'STRONG BULL';
if(f.bodyRatio>0.72&&f.direction<0)return 'STRONG BEAR';
if(f.direction>0)return 'BULLISH';
if(f.direction<0)return 'BEARISH';
return 'NEUTRAL';
}

function analyse(){
const candles=R.allCandles.slice();
const n=candles.length;
const rows=candles.map((c,i)=>({...c,...features(c),pattern:classify(c),index:i}));

const ups=rows.filter(x=>x.direction>0).length;
const downs=rows.filter(x=>x.direction<0).length;
const dojis=rows.filter(x=>x.pattern==='DOJI').length;

let reversals=0;
let alternations=0;
let followUp=0;
let followDown=0;
let patternStats={};

for(let i=0;i<rows.length;i++){
const r=rows[i];
patternStats[r.pattern]=(patternStats[r.pattern]||0)+1;

if(i>0&&r.direction!==0&&rows[i-1].direction!==0){
if(r.direction!==rows[i-1].direction)reversals++;
if(r.direction===-rows[i-1].direction)alternations++;
}

if(i>0&&rows[i-1].pattern==='BULLISH REJECTION'&&r.direction>0)followUp++;
if(i>0&&rows[i-1].pattern==='BEARISH REJECTION'&&r.direction<0)followDown++;
}

const last=rows.slice(-5);
const momentum=last.reduce((s,x)=>s+x.direction,0);
const lastThree=rows.slice(-3);
const lastThreeMove=lastThree.reduce((s,x)=>s+x.direction,0);
const avgBody=rows.length?rows.reduce((s,x)=>s+x.body,0)/rows.length:0;
const recentBody=last.length?last.reduce((s,x)=>s+x.body,0)/last.length:0;
const bodyExpansion=avgBody>0?recentBody/avgBody:1;

const lastC=rows[rows.length-1];
const lastF=lastC?features(lastC):null;

let bullishPoints=0;
let bearishPoints=0;

if(momentum>=2)bullishPoints+=2;
if(momentum<=-2)bearishPoints+=2;
if(lastThreeMove>=2)bullishPoints+=2;
if(lastThreeMove<=-2)bearishPoints+=2;

if(lastF){
if(lastF.lowerRatio>0.55)bullishPoints+=1;
if(lastF.upperRatio>0.55)bearishPoints+=1;
if(lastF.direction>0)bullishPoints+=1;
if(lastF.direction<0)bearishPoints+=1;
}

if(bodyExpansion>1.25){
if(momentum>0)bullishPoints++;
if(momentum<0)bearishPoints++;
}

const total=bullishPoints+bearishPoints;
const bias=bullishPoints>bearishPoints?'UP':
bearishPoints>bullishPoints?'DOWN':'NEUTRAL';
const confidence=total?Math.round(100*Math.max(bullishPoints,bearishPoints)/total):50;

const historicalCount=rows.filter(x=>x.origin==='HISTORICAL GIST').length;
const liveCount=rows.filter(x=>x.origin==='LIVE').length;

const reversalRate=n>1?reversals/(n-1):0;
const alternatingRate=n>1?alternations/(n-1):0;

let signal='NO SIGNAL';
let reason='পর্যাপ্ত স্বাধীন Pattern Sample নেই।';
if(n>=20&&confidence>=75&&Math.abs(bullishPoints-bearishPoints)>=3){
signal=bias;
reason='প্রাথমিক নিয়মভিত্তিক শর্ত পূরণ হয়েছে; এটি নিশ্চিত Prediction নয়।';
}

return {
pair:R.pair,
candles:rows,
summary:{
totalCandles:n,
historicalCandles:historicalCount,
liveClosedCandles:liveCount,
up:ups,
down:downs,
doji:dojis,
reversals,
reversalRate:Math.round(reversalRate*100),
alternatingRate:Math.round(alternatingRate*100),
momentum5:momentum,
bodyExpansion:Number(bodyExpansion.toFixed(2)),
patternStats
},
bias,
confidence,
bullishPoints,
bearishPoints,
signal,
reason,
lastCandle:lastC||null
};
}

function report(){
const a=analyse();
return {
version:VERSION,
pair:R.pair,
collectionDurationMs:Date.now()-R.start,
collectionFinished:R.finished,
observations:R.observations,
uniqueQuotes:R.ticks.length,
duplicates:R.duplicates,
source:R.source,
storeSource:R.store,
historicalSource:'Embedded previous V6.7.3 Gist dataset',
historicalCandles:seedCandles(),
liveTicks:R.ticks,
liveCandles:R.liveCandles,
analysis:a,
errors:R.errors,
warning:'Behaviour analysis is exploratory. It does not reveal the broker private algorithm or guarantee future direction.'
};
}

function esc(v){
return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

const panel=document.createElement('div');
panel.id=ID;
panel.style.cssText='position:fixed;z-index:2147483647;top:62px;left:6px;width:310px;max-width:calc(100vw - 12px);max-height:80vh;overflow:auto;background:rgba(12,18,29,.95);color:#eaf2ff;border:1px solid #53657c;border-radius:12px;padding:10px;font:12px Arial,sans-serif;box-shadow:0 5px 25px #0008;backdrop-filter:blur(10px)';

panel.innerHTML=`
<div id="${ID}-head" style="display:flex;justify-content:space-between;align-items:center;cursor:move">
<b>MIZAN BEHAVIOUR V6.8</b>
<div><button id="${ID}-min">−</button><button id="${ID}-close">×</button></div>
</div>
<div id="${ID}-body">
<div id="${ID}-status" style="margin:8px 0;color:#8de0ad">STARTING...</div>
<div id="${ID}-timer" style="font-size:20px;font-weight:bold;margin:8px 0">05:00</div>
<div id="${ID}-stats" style="line-height:1.8"></div>
<div id="${ID}-analysis" style="margin-top:8px;padding:8px;background:#ffffff10;border-radius:8px;line-height:1.8"></div>
<div style="display:flex;gap:5px;margin-top:9px;flex-wrap:wrap">
<button id="${ID}-copy">COPY REPORT</button>
<button id="${ID}-analyse">ANALYSE NOW</button>
</div>
<div style="margin-top:7px;color:#9eacbf;font-size:10px">5-minute collector · Historical + live analysis · Read only</div>
</div>`;

document.body.appendChild(panel);

const style=document.createElement('style');
style.textContent='#'+ID+' button{background:#26384e;color:#fff;border:1px solid #60748e;border-radius:5px;padding:5px 8px;font-size:10px}';
document.head.appendChild(style);

function finish(){
if(R.finished)return;
R.finished=true;
R.running=false;
if(R.timer)clearInterval(R.timer);
rebuildLive();
render();
$('status').textContent='5 MINUTES COMPLETE · ANALYSIS READY';
}

function render(){
if(!document.getElementById(ID))return;

const remaining=Math.max(0,R.end-Date.now());
const mm=String(Math.floor(remaining/60000)).padStart(2,'0');
const ss=String(Math.floor((remaining%60000)/1000)).padStart(2,'0');
$('timer').textContent=R.finished?'COMPLETE':mm+':'+ss;

const a=analyse();
const s=a.summary;

$('stats').innerHTML=
`Pair: ${esc(R.pair)}<br>`+
`Source: ${esc(R.source||'Searching...')}<br>`+
`Historical candles: ${s.historicalCandles}<br>`+
`Live unique quotes: ${R.ticks.length}<br>`+
`Live closed candles: ${s.liveClosedCandles}<br>`+
`Duplicates: ${R.duplicates}<br>`+
`Observations: ${R.observations}`;

$('analysis').innerHTML=
`<b>BEHAVIOUR ANALYSIS</b><br>`+
`Up candles: ${s.up} | Down: ${s.down} | Doji: ${s.doji}<br>`+
`Reversals: ${s.reversals} (${s.reversalRate}%)<br>`+
`Alternation rate: ${s.alternatingRate}%<br>`+
`5-candle momentum: ${s.momentum5}<br>`+
`Body expansion: ${s.bodyExpansion}x<br>`+
`Pattern types: ${Object.keys(s.patternStats).length}<br><br>`+
`<b>Directional bias: ${a.bias}</b><br>`+
`Rule confidence: ${a.confidence}%<br>`+
`UP points: ${a.bullishPoints} | DOWN points: ${a.bearishPoints}<br>`+
`<b>Signal: ${a.signal}</b><br>`+
`${esc(a.reason)}<br><br>`+
`<b>Pattern Counts</b><br>`+
Object.entries(s.patternStats).map(([k,v])=>esc(k)+': '+v).join('<br>');

if(!R.finished){
$('status').textContent='COLLECTING LIVE DATA · '+R.pair;
}
}

function scan(){
if(!R.running)return;
if(Date.now()>=R.end){finish();return;}

try{
const data=findData();
if(!data){
$('status').textContent='QUOTE SOURCE NOT FOUND';
return;
}

if(data.pair!==TARGET_PAIR){
R.pair=data.pair;
$('status').textContent='PAIR CHANGED · '+data.pair;
return;
}

R.pair=data.pair;
addQuote(data.pair,data.quote);
render();
}catch(e){
R.errors.push(String(e));
if(R.errors.length>20)R.errors.shift();
$('status').textContent='SCAN ERROR';
}
}

$('close').onclick=()=>{
R.running=false;
if(R.timer)clearInterval(R.timer);
panel.remove();
style.remove();
};

$('min').onclick=()=>{
const body=$('body');
body.style.display=body.style.display==='none'?'block':'none';
$('min').textContent=body.style.display==='none'?'+':'−';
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
$('status').textContent='COPY ATTEMPTED';
}
};

$('analyse').onclick=()=>{
rebuildLive();
render();
$('status').textContent='CURRENT DATA ANALYSED';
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

scan();
render();
R.timer=setInterval(()=>{
scan();
if(R.running)render();
},POLL);

window.__MIZAN_BEHAVIOUR_V68__={
report,
analyse,
stop:finish,
version:VERSION
};

})();
