javascript:(()=>{
'use strict';

const ID='mizan-market-research-v11';
document.getElementById(ID)?.remove();

const VERSION='1.1';
const MAX_NODES=12000;
const MAX_POINTS=12000;
const MIN_PATTERN=30;
const MIN_TRAIN=100;
const TEST_RATIO=.45;
const PAYOUT=.90;
const PREFIX='MIZAN_RESEARCH_V11_';

let stopped=false;
let timer=null;
let activePair='';
let activeGraph=null;
let pairCache={};
let lastScan=0;

const $=id=>document.getElementById(ID+'-'+id);
const num=v=>Number.isFinite(Number(v))?Number(v):null;

function validPair(v){
if(typeof v!=='string')return '';
let s=v.trim().toUpperCase().replace(/\s+/g,'');
if(!/^[A-Z0-9]{3,20}(_OTC)?$/.test(s))return '';
return s;
}

function pairFromObject(o){
if(!o||typeof o!=='object')return '';
const keys=['symbol','pair','asset','symbolName','assetName','currentSymbol','selectedSymbol','instrument'];
for(const k of keys){
const p=validPair(o[k]);
if(p)return p;
}
return '';
}

function getFiber(el){
if(!el)return null;
for(const k of Object.keys(el)){
if(k.startsWith('__reactFiber$')||k.startsWith('__reactInternalInstance$'))return el[k];
}
return null;
}

function scanObjects(){
const roots=[];
const seen=new WeakSet();
let count=0;

function add(v){
if(v&&typeof v==='object'&&!seen.has(v)){
seen.add(v);
roots.push(v);
}
}

for(const k of ['store','__store','reduxStore','appStore','__REDUX_STORE__']){
try{add(window[k]?.getState?.());}catch(e){}
try{add(window[k]?.state);}catch(e){}
}

const graph=document.querySelector('#graph');
const start=graph||document.body;
const elements=[start,...Array.from(start.querySelectorAll('*')).slice(0,1800)];

for(const el of elements){
let f=getFiber(el);
let depth=0;
while(f&&depth++<35){
add(f.memoizedProps);
add(f.memoizedState);
add(f.stateNode?.state);
f=f.return;
}
}

const results=[];
const queue=roots.map(o=>({o,d:0}));
const visited=new WeakSet();

while(queue.length&&count<MAX_NODES){
const {o,d}=queue.shift();
if(!o||typeof o!=='object'||visited.has(o))continue;
visited.add(o);
count++;

if(Array.isArray(o)){
if(o.length>20){
let sample=o[Math.min(o.length-1,2)];
if(sample&&typeof sample==='object'){}
}
}else{
const pair=pairFromObject(o);
const hp=Array.isArray(o.historyPoints)?o.historyPoints:null;
const plot=o.plot&&typeof o.plot==='object'?o.plot:null;
const ip=Array.isArray(plot?.initialPoints)?plot.initialPoints:
Array.isArray(o.initialPoints)?o.initialPoints:null;

if(pair&&(hp?.length||ip?.length)){
results.push({
pair,
graph:o,
history:hp,
initial:ip,
score:(ip?.length||0)+(hp?.length||0)
});
}
}

if(d>=8)continue;

let keys;
try{keys=Object.keys(o).slice(0,180);}catch(e){continue;}

for(const k of keys){
let v;
try{v=o[k];}catch(e){continue;}
if(!v||typeof v!=='object'||visited.has(v))continue;
if(Array.isArray(v)&&v.length>MAX_POINTS)continue;
queue.push({o:v,d:d+1});
}
}

return results.sort((a,b)=>b.score-a.score);
}

function findActiveGraph(found){
if(!found.length)return null;

let activeId='';
const stateRoots=[];

for(const k of ['store','__store','reduxStore','appStore','__REDUX_STORE__']){
try{stateRoots.push(window[k]?.getState?.());}catch(e){}
try{stateRoots.push(window[k]?.state);}catch(e){}
}

function findActive(o,d=0,seen=new WeakSet()){
if(!o||typeof o!=='object'||d>7||seen.has(o))return '';
seen.add(o);
for(const k of ['activeChartId','selectedChartId','currentChartId','chartId']){
if(o[k]!=null){activeId=String(o[k]);return activeId;}
}
for(const k of Object.keys(o).slice(0,120)){
let v;
try{v=o[k];}catch(e){continue;}
if(v&&typeof v==='object'){
let r=findActive(v,d+1,seen);
if(r)return r;
}
}
return '';
}

for(const s of stateRoots)findActive(s);

if(activeId){
const match=found.find(x=>
String(x.graph.id??x.graph.chartId??'')===activeId
);
if(match)return match;
}

const graphSymbol=validPair(found[0]?.graph?.symbol);
if(graphSymbol){
const match=found.find(x=>x.pair===graphSymbol);
if(match)return match;
}

return found[0];
}

function pointTime(p){
let t=num(p?.time??p?.timestamp??p?.t??p?.x??p?.[0]);
if(t==null)return null;
if(t<100000000000)t*=1000;
if(t>10000000000000)t/=1000;
return Math.floor(t/60000)*60000;
}

function parseOHLC(p){
if(!p||typeof p!=='object')return null;
let o=num(p.open??p.o??p[1]);
let h=num(p.high??p.h??p[2]);
let l=num(p.low??p.l??p[3]);
let c=num(p.close??p.c??p.value??p.price??p[4]);
const t=pointTime(p);
if(t==null||o==null||h==null||l==null||c==null)return null;
if(![o,h,l,c].every(Number.isFinite))return null;
if(h<Math.max(o,c)||l>Math.min(o,c)||h<l)return null;
return {t,o,h,l,c};
}

function parseTick(p){
if(!p||typeof p!=='object')return null;
let t=num(p.time??p.timestamp??p.t??p[0]);
let price=num(p.value??p.price??p.close??p[1]);
if(t==null||price==null)return null;
if(t<100000000000)t*=1000;
if(t>10000000000000)t/=1000;
return {t,price};
}

function buildCandles(source){
if(!Array.isArray(source))return [];
const arr=source.slice(-MAX_POINTS);
const ohlc=[];
const ticks=[];

for(const p of arr){
const c=parseOHLC(p);
if(c)ohlc.push(c);
else{
const t=parseTick(p);
if(t)ticks.push(t);
}
}

if(ohlc.length>=Math.min(10,ticks.length)){
const map=new Map();
for(const c of ohlc)map.set(c.t,c);
return [...map.values()].sort((a,b)=>a.t-b.t);
}

ticks.sort((a,b)=>a.t-b.t);
const map=new Map();

for(const p of ticks){
const t=Math.floor(p.t/60000)*60000;
let c=map.get(t);
if(!c){
c={t,o:p.price,h:p.price,l:p.price,c:p.price};
map.set(t,c);
}else{
c.h=Math.max(c.h,p.price);
c.l=Math.min(c.l,p.price);
c.c=p.price;
}
}

return [...map.values()].sort((a,b)=>a.t-b.t);
}

function getCandles(item){
const a=buildCandles(item.initial||[]);
const b=buildCandles(item.history||[]);
let source='';

if(a.length>=b.length&&a.length){
source='initialPoints';
return {candles:a,source};
}
if(b.length){
source='historyPoints';
return {candles:b,source};
}
return {candles:[],source:'none'};
}

function direction(c){
if(!c)return 0;
return c.c>c.o?1:c.c<c.o?-1:0;
}

function closeDirection(a,b){
if(!a||!b)return 0;
return b.c>a.c?1:b.c<a.c?-1:0;
}

function sameSegment(rows,a,b){
if(a<0||b>=rows.length||a>b)return false;
for(let i=a+1;i<=b;i++){
const gap=rows[i].t-rows[i-1].t;
if(gap>90000||gap<=0)return false;
}
return true;
}

function feature(rows,i){
if(i<5||i>=rows.length||!sameSegment(rows,i-5,i-1))return null;

const w=rows.slice(i-5,i);
const last=w[4];
const dirs=w.map(direction);
const nonzero=dirs.filter(Boolean);
if(nonzero.length<3)return null;

let streak=1;
for(let j=3;j>=0;j--){
if(dirs[j]===dirs[4]&&dirs[j]!==0)streak++;
else break;
}

const momentum=w[4].c-w[0].o;
const mom=momentum>0?'MOM_UP':momentum<0?'MOM_DOWN':'MOM_FLAT';
const body=Math.abs(last.c-last.o);
const range=Math.max(last.h-last.l,1e-10);
const bodyRatio=body/range;
const bodyClass=bodyRatio<.3?'SMALL':bodyRatio>.7?'BIG':'MID';

const upper=last.h-Math.max(last.o,last.c);
const lower=Math.min(last.o,last.c)-last.l;
const rejection=upper>body*1.5&&upper>lower*1.2?'UPPER':
lower>body*1.5&&lower>upper*1.2?'LOWER':'NONE';

let alt=true;
for(let j=1;j<5;j++){
if(!dirs[j]||!dirs[j-1]||dirs[j]===dirs[j-1])alt=false;
}

const regime=Math.abs(momentum)/Math.max(
w.reduce((s,c)=>s+(c.h-c.l),0),1e-10
)>.45?'TREND':'RANGE';

const streakClass=streak>=3?'LONG':streak===2?'MED':'SHORT';
const key=[regime,streakClass,mom,rejection,bodyClass,alt?'ALT':'NOALT',dirs[4]>0?'LAST_UP':'LAST_DOWN'].join('|');

return {
key,
lastDirection:dirs[4],
regime,
streak:streakClass,
momentum:mom,
rejection,
bodyClass,
alternating:alt,
baseClose:last.c
};
}

function blank(){
return {n:0,up:0,down:0,draw:0,continuation:0,reversal:0};
}

function addOutcome(bucket,rows,i){
const f=feature(rows,i);
if(!f||i>=rows.length||!sameSegment(rows,i-5,i))return;
const actual=direction(rows[i]);
const previous=direction(rows[i-1]);
if(!actual||!previous)return;

bucket.n++;
if(actual>0)bucket.up++;
else bucket.down++;

if(actual===previous)bucket.continuation++;
else bucket.reversal++;
}

function rate(n,total){
return total?100*n/total:0;
}

function analyze(rows){
const n=rows.length;
if(n<MIN_TRAIN+20)return {
status:'INSUFFICIENT DATA',
candles:n
};

const split=Math.max(MIN_TRAIN,Math.floor(n*(1-TEST_RATIO)));
const patterns={};
const regimeStats={};
const testResults=[];
let baselineUp=0,baselineDown=0;
let correct=0,signals=0,wins=0,losses=0,draws=0;

for(let i=5;i<split;i++){
if(!sameSegment(rows,i-5,i))continue;
const f=feature(rows,i);
if(!f)continue;
const b=patterns[f.key]||(patterns[f.key]=blank());
addOutcome(b,rows,i);
}

for(let i=split;i<n;i++){
if(!sameSegment(rows,i-5,i))continue;
const f=feature(rows,i);
if(!f)continue;

let train=patterns[f.key];
if(!train||train.n<MIN_PATTERN)continue;

const actual=direction(rows[i]);
const prev=direction(rows[i-1]);
if(!actual||!prev)continue;

const upRate=rate(train.up,train.n);
const downRate=rate(train.down,train.n);
const predicted=upRate>downRate?1:-1;
const confidence=Math.max(upRate,downRate);

baselineUp+=actual>0?1:0;
baselineDown+=actual<0?1:0;

signals++;
if(predicted===actual)correct++;
if(predicted===actual)wins++;
else losses++;

const cont=actual===prev;
const rs=regimeStats[f.regime]||(regimeStats[f.regime]={n:0,continuation:0,reversal:0});
rs.n++;
if(cont)rs.continuation++;
else rs.reversal++;

testResults.push({
t:rows[i].t,
predicted,
actual,
confidence,
key:f.key,
continuation:cont
});
}

const total=signals;
const accuracy=rate(correct,total);
const baseline=total?100*Math.max(baselineUp,baselineDown)/total:0;
const expectancy=total?(accuracy/100*PAYOUT-(1-accuracy/100)):0;

const top=Object.entries(patterns)
.filter(([k,v])=>v.n>=MIN_PATTERN)
.map(([key,v])=>({
key,
n:v.n,
up:rate(v.up,v.n),
down:rate(v.down,v.n),
continuation:rate(v.continuation,v.n),
reversal:rate(v.reversal,v.n),
edge:Math.abs(rate(v.up,v.n)-50)*2
}))
.sort((a,b)=>b.n-a.n)
.slice(0,30);

const current=feature(rows,n);
let currentPattern=null;

if(current){
const p=patterns[current.key];
if(p){
currentPattern={
key:current.key,
samples:p.n,
up:rate(p.up,p.n),
down:rate(p.down,p.n),
continuation:rate(p.continuation,p.n),
reversal:rate(p.reversal,p.n),
eligible:p.n>=MIN_PATTERN
};
}
}

return {
status:'ANALYSED',
candles:n,
trainingCandles:split,
testCandles:n-split,
signals,
accuracy,
baseline,
expectancy,
validEdge:signals>=30&&accuracy>baseline+2&&expectancy>0,
top,
current,
currentPattern,
regimeStats,
testResults:testResults.slice(-100)
};
}

function esc(s){
return String(s??'').replace(/[&<>"']/g,c=>({
'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
}[c]));
}

function pct(v){
return Number.isFinite(v)?v.toFixed(1)+'%':'—';
}

function makeUI(){
const box=document.createElement('div');
box.id=ID;
box.style.cssText='position:fixed;z-index:2147483647;top:65px;left:8px;width:330px;max-width:calc(100vw - 16px);max-height:78vh;overflow:hidden;background:rgba(12,18,28,.94);color:#eaf1ff;border:1px solid #52647c;border-radius:12px;box-shadow:0 5px 25px #0008;font:12px Arial,sans-serif;backdrop-filter:blur(8px);';
box.innerHTML=`
<div id="${ID}-head" style="padding:9px;background:#1d2b40;display:flex;justify-content:space-between;align-items:center;cursor:move">
<b>MIZAN RESEARCH V${VERSION}</b>
<div>
<button id="${ID}-min">−</button>
<button id="${ID}-close">×</button>
</div>
</div>
<div id="${ID}-body" style="padding:9px;overflow:auto;max-height:65vh">
<div id="${ID}-status">ডেটা খোঁজা হচ্ছে...</div>
<div id="${ID}-content" style="margin-top:8px"></div>
<div style="display:flex;gap:5px;margin-top:9px">
<button id="${ID}-copy">COPY REPORT</button>
<button id="${ID}-refresh">REFRESH</button>
</div>
<div style="font-size:10px;color:#9eacc0;margin-top:7px">Read-only research · No auto trading</div>
</div>`;
document.body.appendChild(box);

const style=document.createElement('style');
style.id=ID+'-style';
style.textContent=`#${ID} button{background:#293b53;color:#fff;border:1px solid #657993;border-radius:5px;padding:5px 8px;font-size:10px}#${ID} button:active{opacity:.7}`;
document.head.appendChild(style);

let minimized=false;
$( 'min').onclick=()=>{
minimized=!minimized;
$('body').style.display=minimized?'none':'block';
};
$('close').onclick=()=>{
stopped=true;
clearInterval(timer);
box.remove();
document.getElementById(ID+'-style')?.remove();
};
$('refresh').onclick=update;
$('copy').onclick=()=>{
const data=pairCache[activePair];
if(!data)return;
const report={
diagnostic:'MIZAN MARKET BEHAVIOUR RESEARCH ENGINE',
version:VERSION,
pair:activePair,
source:data.source,
candleCount:data.candles.length,
firstCandle:data.candles[0],
lastCandle:data.candles[data.candles.length-1],
analysis:data.analysis,
createdAt:new Date().toISOString()
};
const text=JSON.stringify(report,null,2);
if(navigator.clipboard?.writeText){
navigator.clipboard.writeText(text).then(()=>alert('Research report copied')).catch(()=>prompt('Copy report',text));
}else prompt('Copy report',text);
};

let drag=false,dx=0,dy=0;
$('head').addEventListener('pointerdown',e=>{
if(e.target.tagName==='BUTTON')return;
drag=true;
dx=e.clientX-box.offsetLeft;
dy=e.clientY-box.offsetTop;
box.setPointerCapture?.(e.pointerId);
});
$('head').addEventListener('pointermove',e=>{
if(!drag)return;
box.style.left=Math.max(0,Math.min(innerWidth-box.offsetWidth,e.clientX-dx))+'px';
box.style.top=Math.max(0,Math.min(innerHeight-50,e.clientY-dy))+'px';
});
$('head').addEventListener('pointerup',()=>drag=false);
$('head').addEventListener('pointercancel',()=>drag=false);
}

function update(){
if(stopped)return;
const now=Date.now();
if(now-lastScan<1200)return;
lastScan=now;

const found=scanObjects();
const selected=findActiveGraph(found);

if(!selected){
$('status').textContent='চার্ট ডেটা পাওয়া যায়নি';
$('content').innerHTML='গ্রাফ লোড আছে কি না এবং পেয়ার সিলেক্ট করা আছে কি না পরীক্ষা করুন।';
return;
}

const pair=selected.pair;
const result=getCandles(selected);

if(!result.candles.length){
$('status').textContent='পেয়ার: '+pair+' · Candle data unavailable';
return;
}

if(pair!==activePair){
activePair=pair;
activeGraph=selected;
}

const old=pairCache[pair];
const changed=!old||old.candles.length!==result.candles.length||
old.candles.at(-1)?.c!==result.candles.at(-1)?.c;

if(changed){
const analysis=analyze(result.candles);
pairCache[pair]={
source:result.source,
candles:result.candles,
analysis
};
}

const data=pairCache[pair];
const a=data.analysis;
const cp=a.currentPattern;

$('status').innerHTML=`<b>ACTIVE PAIR:</b> ${esc(pair)}<br><span style="color:#9eacc0">Source: ${esc(data.source)} · Candles: ${data.candles.length}</span>`;

let html=`
<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
<div style="background:#1b293b;padding:8px;border-radius:7px">Accuracy<br><b>${pct(a.accuracy)}</b></div>
<div style="background:#1b293b;padding:8px;border-radius:7px">Baseline<br><b>${pct(a.baseline)}</b></div>
<div style="background:#1b293b;padding:8px;border-radius:7px">Test signals<br><b>${a.signals||0}</b></div>
<div style="background:#1b293b;padding:8px;border-radius:7px">Expectancy<br><b>${Number(a.expectancy||0).toFixed(3)}</b></div>
</div>
<div style="margin-top:8px;padding:8px;background:#1b293b;border-radius:7px">
<b>CONTINUATION / REVERSAL</b><br>
${cp?`Samples: ${cp.samples}<br>Continuation: ${pct(cp.continuation)}<br>Reversal: ${pct(cp.reversal)}<br>UP: ${pct(cp.up)} · DOWN: ${pct(cp.down)}`:'বর্তমান প্যাটার্নের পর্যাপ্ত নমুনা নেই'}
</div>
<div style="margin-top:8px"><b>OUT-OF-SAMPLE RESULT</b><br>
Training: ${a.trainingCandles||0} · Test: ${a.testCandles||0}<br>
${a.validEdge?'EDGE NOTICED — আরও যাচাই প্রয়োজন':'এখনো নির্ভরযোগ্য Edge পাওয়া যায়নি'}
</div>
<div style="margin-top:9px"><b>TOP PATTERNS (TRAINING DATA)</b></div>
`;

for(const p of (a.top||[]).slice(0,8)){
html+=`<div style="padding:7px;margin-top:5px;background:#1b293b;border-radius:6px;overflow-wrap:anywhere">
<b>${p.n} samples</b> · UP ${pct(p.up)} / DOWN ${pct(p.down)}<br>
Continuation ${pct(p.continuation)} · Reversal ${pct(p.reversal)}<br>
<span style="color:#9eacc0;font-size:9px">${esc(p.key)}</span>
</div>`;
}

html+=`<div style="font-size:10px;color:#aab7c9;margin-top:8px">
${a.status==='INSUFFICIENT DATA'?'পর্যাপ্ত ক্যান্ডেল নেই।':'ফলাফল ঐতিহাসিক ডেটার পরিসংখ্যান; ভবিষ্যৎ ফল নিশ্চিত করে না।'}
</div>`;

$('content').innerHTML=html;
}

makeUI();
update();
timer=setInterval(update,2500);

})();
