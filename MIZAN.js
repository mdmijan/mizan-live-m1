javascript:(()=>{
'use strict';

const ID='mizan-pattern-intelligence-v12';
document.getElementById(ID)?.remove();

const VERSION='1.2';
const PREFIX='MIZAN_PATTERN_V12_';
const MAX_NODES=30000;
const MAX_POINTS=350000;
const MAX_PATTERN=20;
const MIN_SAMPLE=20;
const MIN_MATCHES=2;
const MIN_CONFIDENCE=56;
const MIN_EDGE=8;
const MIN_OOS=50;
const MIN_OOS_ACCURACY=54;
const PAYOUT=0.90;

let running=false;
let timer=null;
let scanCache=null;
let scanAt=0;
let lastReport=null;
let memory=null;
let activePair='PAIR UNKNOWN';

const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const pct=(a,b)=>b?(100*a/b).toFixed(2)+'%':'—';
const safe=(fn,def=null)=>{try{return fn();}catch(e){return def;}};

function validPair(v){
if(typeof v!=='string')return false;
const s=v.trim().toUpperCase();
if(!/^[A-Z0-9]{6,15}(?:_OTC)?$/.test(s))return false;
if(['MARKET','UNKNOWN','DEFAULT','GRAPH','QUOTE','SYMBOL','ASSET'].includes(s))return false;
return s;
}

function getRoots(){
const roots=[];
const add=(o,p)=>{if(o&&typeof o==='object')roots.push({o,p});};

try{
const graph=document.querySelector('#graph');
let el=graph||document.body;
for(let i=0;i<10&&el;i++,el=el.parentElement){
for(const k of Object.getOwnPropertyNames(el)){
if(!k.startsWith('__reactFiber')&&!k.startsWith('__reactProps')&&!k.startsWith('_reactRoot'))continue;
add(el[k],'DOM.'+k);
}
}
}catch(e){}

try{
for(const k of Object.keys(window)){
if(!/store|redux|state|chart|graph|app|quote/i.test(k))continue;
add(window[k],'window.'+k);
}
}catch(e){}

return roots;
}

function discover(){
const roots=getRoots();
const stack=roots.map(x=>({o:x.o,p:x.p,d:0}));
const seen=new WeakSet();
const arrays=new WeakSet();
const candidates=[];
const pairs=[];
let nodes=0;

function inspectPair(key,value,path){
if(!/symbol|asset|pair|instrument|ticker/i.test(key))return;
const p=validPair(value);
if(!p)return;
let score=1;
if(/graph|chart|active|selected|current/i.test(path))score+=5;
if(/symbol|asset|pair|instrument/i.test(key))score+=4;
if(/quoteBySymbol/i.test(path))score+=1;
pairs.push({pair:p,score,path});
}

function inspectArray(a,path){
if(!Array.isArray(a)||a.length<80||arrays.has(a))return;
arrays.add(a);
let valid=0,ordered=0,prev=-Infinity;
const sample=Math.min(a.length,2000);
for(let i=0;i<sample;i++){
const x=a[i];
if(!x||typeof x!=='object')continue;
const t=Number(x.time??x.timestamp??x.t);
const v=Number(x.value??x.price??x.close);
if(!Number.isFinite(t)||!Number.isFinite(v)||v<=0)continue;
valid++;
if(prev!==-Infinity&&t>=prev)ordered++;
prev=t;
}
if(valid<70)return;
const quality=valid>1?ordered/(valid-1):0;
let priority=0;
if(/initialPoints/i.test(path))priority=4;
else if(/historyPoints/i.test(path))priority=3;
else if(/candles|history|ticks/i.test(path))priority=2;
candidates.push({a,path,valid,quality,priority,score:valid*quality+priority*100});
}

while(stack.length&&nodes<MAX_NODES){
const item=stack.pop();
const o=item.o;
if(!o||typeof o!=='object'||seen.has(o)||item.d>13)continue;
seen.add(o);
nodes++;

try{
if(Array.isArray(o)){
inspectArray(o,item.p);
if(o.length>MAX_POINTS)continue;
for(let i=0;i<Math.min(o.length,MAX_POINTS);i++){
const x=o[i];
if(x&&typeof x==='object'&&!seen.has(x))stack.push({o:x,p:item.p+'[]',d:item.d+1});
}
}else{
for(const k of Object.keys(o).slice(0,300)){
let v;
try{v=o[k];}catch(e){continue;}
const path=item.p+'.'+k;
if(typeof v==='string')inspectPair(k,v,path);
if(v&&typeof v==='object'){
if(Array.isArray(v))inspectArray(v,path);
if(!seen.has(v))stack.push({o:v,p:path,d:item.d+1});
}
}
}
}catch(e){}
}

const urlMatch=location.href.match(/[A-Z0-9]{6,15}(?:_OTC)?/i);
if(urlMatch){
const p=validPair(urlMatch[0]);
if(p)pairs.push({pair:p,score:3,path:'URL'});
}

pairs.sort((a,b)=>b.score-a.score);
candidates.sort((a,b)=>b.score-a.score);

if(!candidates.length)return {error:'Tick History পাওয়া যায়নি',nodes,pair:'PAIR UNKNOWN'};

const best=candidates[0];
const points=[];
for(const x of best.a){
if(!x||typeof x!=='object')continue;
let t=Number(x.time??x.timestamp??x.t);
const v=Number(x.value??x.price??x.close);
if(!Number.isFinite(t)||!Number.isFinite(v)||v<=0)continue;
if(t<100000000000)t*=1000;
if(t>10000000000000)t/=1000;
points.push({t,v});
}
points.sort((a,b)=>a.t-b.t);

const pair=pairs.length?pairs[0].pair:'PAIR UNKNOWN';
return {
points,
pair,
source:best.path,
sourcePoints:points.length,
nodes,
candidateArrays:candidates.length,
quality:clamp(best.quality*100,0,100),
sourcePriority:best.priority,
pairCandidates:pairs.slice(0,8)
};
}

function getData(force=false){
if(!force&&scanCache&&Date.now()-scanAt<15000)return scanCache;
scanCache=discover();
scanAt=Date.now();
return scanCache;
}

function makeCandles(points){
const map=new Map();
for(const p of points){
const t=Math.floor(p.t/60000)*60000;
let c=map.get(t);
if(!c){
c={time:t,open:p.v,high:p.v,low:p.v,close:p.v,ticks:0};
map.set(t,c);
}
c.high=Math.max(c.high,p.v);
c.low=Math.min(c.low,p.v);
c.close=p.v;
c.ticks++;
}
return [...map.values()].sort((a,b)=>a.time-b.time);
}

function color(c){
if(c.close>c.open)return 'G';
if(c.close<c.open)return 'R';
return 'D';
}

function continuous(candles,start,end){
if(start<0||end>=candles.length)return false;
for(let i=start+1;i<=end;i++){
if(candles[i].time-candles[i-1].time!==60000)return false;
}
return true;
}

function newStats(){
return {n:0,g:0,r:0,d:0};
}

function addOutcome(maps,candles,index,maxLen){
const result=color(candles[index]);
for(let len=1;len<=maxLen;len++){
const start=index-len;
if(start<0||!continuous(candles,start,index-1))continue;
let key='',ok=true;
for(let j=start;j<index;j++){
const ch=color(candles[j]);
if(ch==='D'){ok=false;break;}
key+=ch;
}
if(!ok)continue;
const m=maps.get(len);
let s=m.get(key);
if(!s){s=newStats();m.set(key,s);}
s.n++;
if(result==='G')s.g++;
else if(result==='R')s.r++;
else s.d++;
}
}

function createMaps(){
const m=new Map();
for(let n=1;n<=MAX_PATTERN;n++)m.set(n,new Map());
return m;
}

function trainAll(candles,maxLen){
const maps=createMaps();
for(let i=1;i<candles.length;i++)addOutcome(maps,candles,i,maxLen);
return maps;
}

function wilsonLower(wins,total){
if(!total)return 0;
const z=1.96;
const p=wins/total;
const den=1+z*z/total;
const center=p+z*z/(2*total);
const spread=z*Math.sqrt((p*(1-p)+z*z/(4*total))/total);
return (center-spread)/den;
}

function predict(candles,index,maps,maxLen){
const matches=[];
for(let len=1;len<=maxLen;len++){
const start=index-len;
if(start<0||!continuous(candles,start,index-1))continue;
let key='',ok=true;
for(let j=start;j<index;j++){
const ch=color(candles[j]);
if(ch==='D'){ok=false;break;}
key+=ch;
}
if(!ok)continue;
const s=maps.get(len)?.get(key);
if(!s||s.n<MIN_SAMPLE)continue;
const decided=s.g+s.r;
if(decided<MIN_SAMPLE)continue;

const pG=(s.g+1)/(decided+2);
const pR=(s.r+1)/(decided+2);
const edge=Math.abs(pG-pR);
const direction=pG>=pR?'GREEN':'RED';
const dominant=direction==='GREEN'?s.g:s.r;
const lower=wilsonLower(dominant,decided);
const drawRate=s.d/s.n;
const weight=Math.sqrt(s.n)*Math.pow(edge,0.65)/(1+len*0.10);
matches.push({
length:len,
pattern:key,
n:s.n,
g:s.g,
r:s.r,
d:s.d,
pGreen:pG,
pRed:pR,
edge,
direction,
lower,
drawRate,
weight
});
}

if(!matches.length)return null;

let green=0,red=0,totalWeight=0,greenWeight=0,redWeight=0,draw=0;
for(const x of matches){
green+=x.pGreen*x.weight;
red+=x.pRed*x.weight;
draw+=x.drawRate*x.weight;
totalWeight+=x.weight;
if(x.direction==='GREEN')greenWeight+=x.weight;
else redWeight+=x.weight;
}
if(!totalWeight)return null;

const pGreen=green/totalWeight;
const pRed=red/totalWeight;
const drawRate=draw/totalWeight;
const direction=pGreen>=pRed?'GREEN':'RED';
const confidence=Math.max(pGreen,pRed)*100;
const edge=Math.abs(pGreen-pRed)*100;
const agreement=Math.max(greenWeight,redWeight)/totalWeight*100;
const sorted=[...matches].sort((a,b)=>b.weight-a.weight);
const best=sorted[0];

return {
direction,
pGreen:pGreen*100,
pRed:pRed*100,
drawRate:drawRate*100,
confidence,
edge,
agreement,
matches:matches.length,
bestPattern:best.pattern,
bestLength:best.length,
bestSample:best.n,
bestWinRate:Math.max(best.pGreen,best.pRed)*100,
bestLower:best.lower*100,
top:sorted.slice(0,30)
};
}

function walkForward(candles,maxLen){
const maps=createMaps();
const start=Math.max(150,Math.floor(candles.length*0.55));
let correct=0,wrong=0,draw=0,signals=0;
let greenSignals=0,redSignals=0;

for(let i=1;i<start;i++)addOutcome(maps,candles,i,maxLen);

for(let i=start;i<candles.length;i++){
const pred=predict(candles,i,maps,maxLen);
const actual=color(candles[i]);
if(pred&&pred.confidence>=54&&pred.edge>=6&&pred.matches>=1){
signals++;
if(actual==='D')draw++;
else{
if(pred.direction===actual)correct++;
else wrong++;
if(pred.direction==='GREEN')greenSignals++;
else redSignals++;
}
}
addOutcome(maps,candles,i,maxLen);
}

const decided=correct+wrong;
return {
startIndex:start,
signals,
correct,
wrong,
draw,
tested:decided,
hitRate:decided?correct/decided*100:0,
greenSignals,
redSignals,
lowerBound:wilsonLower(correct,decided)*100,
payout:PAYOUT,
breakEven:100/(1+PAYOUT)
};
}

function summarize(maps){
let unique=0,qualified=0;
const top=[];
for(let len=1;len<=MAX_PATTERN;len++){
for(const [key,s] of maps.get(len)){
unique++;
if(s.n>=MIN_SAMPLE)qualified++;
top.push({length:len,pattern:key,n:s.n,g:s.g,r:s.r,d:s.d,greenRate:pct(s.g,s.g+s.r),redRate:pct(s.r,s.g+s.r),drawRate:pct(s.d,s.n)});
}
}
top.sort((a,b)=>b.n-a.n);
return {unique,qualified,top:top.slice(0,50)};
}

function loadMemory(pair){
const key=PREFIX+pair;
let m=safe(()=>JSON.parse(localStorage.getItem(key)),null);
if(!m||typeof m!=='object')m={};
m.pending=m.pending||null;
m.history=Array.isArray(m.history)?m.history:[];
m.wins=Number(m.wins)||0;
m.losses=Number(m.losses)||0;
m.draws=Number(m.draws)||0;
m.skipped=Number(m.skipped)||0;
m.lastTarget=Number(m.lastTarget)||0;
return m;
}

function saveMemory(pair,m){
safe(()=>localStorage.setItem(PREFIX+pair,JSON.stringify(m)));
}

function settlePending(m,candles,currentMinute){
const p=m.pending;
if(!p)return null;
if(currentMinute<=p.targetTime)return null;
const candle=candles.find(c=>c.time===p.targetTime);
if(candle){
const actual=color(candle);
let result='SKIPPED';
if(p.signal==='BUY'||p.signal==='SELL'){
if(actual==='D'){m.draws++;result='DRAW';}
else if((p.signal==='BUY'&&actual==='G')||(p.signal==='SELL'&&actual==='R')){
m.wins++;result='WIN';
}else{
m.losses++;result='LOSS';
}
}else{
result='WAIT';
}
m.history.push({
targetTime:p.targetTime,
signal:p.signal,
actual,
result,
confidence:p.confidence,
edge:p.edge,
pattern:p.pattern
});
m.history=m.history.slice(-500);
m.pending=null;
saveMemory(activePair,m);
return result;
}
if(currentMinute>p.targetTime+60000){
m.skipped++;
m.history.push({targetTime:p.targetTime,signal:p.signal,result:'MISSING CANDLE'});
m.history=m.history.slice(-500);
m.pending=null;
saveMemory(activePair,m);
return 'MISSING CANDLE';
}
return null;
}

function makeReport(force=false){
const data=getData(force);
if(!data||data.error)return {error:data?.error||'ডেটা পাওয়া যায়নি',pair:'PAIR UNKNOWN',data};

const pair=data.pair||'PAIR UNKNOWN';
activePair=pair;
const currentMinute=Math.floor(Date.now()/60000)*60000;
const allCandles=makeCandles(data.points);
const candles=allCandles.filter(c=>c.time<currentMinute);

if(candles.length<150)return {error:'কমপক্ষে ১৫০টি সম্পূর্ণ ক্যান্ডেল প্রয়োজন',pair,data,candleCount:candles.length};

const gapCount=candles.reduce((n,c,i)=>i&&c.time-candles[i-1].time!==60000?n+1:n,0);
const last=candles[candles.length-1];
const maxLen=Math.min(MAX_PATTERN,Math.max(1,candles.length-2));

const maps=trainAll(candles,maxLen);
const summary=summarize(maps);
const validation=walkForward(candles,maxLen);
const prediction=predict(candles,candles.length,maps,maxLen);

const memory=pair!=='PAIR UNKNOWN'?loadMemory(pair):null;
let settled=null;
if(memory){
settled=settlePending(memory,candles,currentMinute);
}

const targetTime=last.time+60000;
const targetIsNext=targetTime===currentMinute;
let signal='WAIT';
let reason='পর্যাপ্ত প্রমাণ নেই';
let checks={
pair:pair!=='PAIR UNKNOWN',
source:data.quality>=90,
gap:gapCount===0,
nextCandle:targetIsNext,
oos:validation.tested>=MIN_OOS,
oosAccuracy:validation.hitRate>=MIN_OOS_ACCURACY,
pattern:!!prediction,
confidence:!!prediction&&prediction.confidence>=MIN_CONFIDENCE,
edge:!!prediction&&prediction.edge>=MIN_EDGE,
agreement:!!prediction&&prediction.agreement>=60,
matches:!!prediction&&prediction.matches>=MIN_MATCHES
};

if(!checks.pair)reason='সক্রিয় পেয়ার শনাক্ত হয়নি';
else if(!checks.source)reason='Tick Source-এর মান অপর্যাপ্ত';
else if(!checks.gap)reason='ইতিহাসে Missing Candle আছে';
else if(!checks.nextCandle)reason='পরবর্তী ক্যান্ডেলের জন্য ধারাবাহিক ডেটা নেই';
else if(!checks.oos)reason='Walk-forward নমুনা অপর্যাপ্ত';
else if(!checks.oosAccuracy)reason='Walk-forward ফলাফল দুর্বল';
else if(!checks.pattern)reason='মিল পাওয়া প্যাটার্ন নেই';
else if(!checks.confidence)reason='সম্মিলিত সম্ভাবনা কম';
else if(!checks.edge)reason='Green/Red পার্থক্য কম';
else if(!checks.agreement)reason='প্যাটার্নগুলোর মতৈক্য কম';
else if(!checks.matches)reason='একাধিক প্যাটার্ন সমর্থন করছে না';
else{
signal=prediction.direction==='GREEN'?'BUY':'SELL';
reason='সব নির্ধারিত শর্ত পূরণ হয়েছে';
}

if(memory&&memory.history.length>=30){
const onlineTotal=memory.wins+memory.losses;
const onlineRate=onlineTotal?memory.wins/onlineTotal*100:0;
if(onlineTotal>=30&&onlineRate<52){
signal='WAIT';
reason='এই পেয়ার-এর লাইভ শেখার ফলাফল দুর্বল';
}
}

if(pair!=='PAIR UNKNOWN'&&targetIsNext&&memory){
if(memory.pending&&memory.pending.targetTime===targetTime){
signal=memory.pending.signal;
reason=memory.pending.reason;
}else if(memory.lastTarget!==targetTime){
memory.pending={
targetTime,
signal,
reason,
confidence:prediction?.confidence||0,
edge:prediction?.edge||0,
pattern:prediction?.bestPattern||''
};
memory.lastTarget=targetTime;
saveMemory(pair,memory);
}
}

return {
app:'MIZAN PATTERN INTELLIGENCE',
version:VERSION,
time:new Date().toISOString(),
pair,
source:data.source,
sourcePoints:data.sourcePoints,
candidateArrays:data.candidateArrays,
scanNodes:data.nodes,
sourceQuality:data.quality,
candleCount:candles.length,
gapCount,
firstCandle:new Date(candles[0].time).toISOString(),
lastClosed:new Date(last.time).toISOString(),
targetCandle:new Date(targetTime).toISOString(),
maxPatternLength:maxLen,
uniquePatterns:summary.unique,
qualifiedPatterns:summary.qualified,
validation,
prediction,
signal,
reason,
checks,
settled,
pairMemory:memory?{
wins:memory.wins,
losses:memory.losses,
draws:memory.draws,
skipped:memory.skipped,
resolved:memory.wins+memory.losses+memory.draws,
winRate:pct(memory.wins,memory.wins+memory.losses),
pending:memory.pending
}:null,
topPatterns:summary.top
};
}

function render(r){
lastReport=r;
if(r.error){
$('mpi-pair').textContent=r.pair||'PAIR UNKNOWN';
$('mpi-signal').textContent='WAIT';
$('mpi-reason').textContent=r.error;
$('mpi-details').textContent=JSON.stringify(r,null,2);
return;
}

$('mpi-pair').textContent=r.pair;
$('mpi-signal').textContent=r.signal;
$('mpi-signal').style.color=r.signal==='BUY'?'#38e58b':r.signal==='SELL'?'#ff626e':'#ffd166';

const p=r.prediction;
const m=r.pairMemory;
$('mpi-main').textContent=
`Ticks ${r.sourcePoints} | Candles ${r.candleCount}\n`+
`Patterns ${r.uniquePatterns} | Qualified ${r.qualifiedPatterns}\n`+
`Max Pattern ${r.maxPatternLength} candles | Gaps ${r.gapCount}\n`+
`OOS ${r.validation.hitRate.toFixed(2)}% (${r.validation.tested})\n`+
`Signals ${r.validation.signals} | Correct ${r.validation.correct} | Wrong ${r.validation.wrong}\n`+
`Next: ${new Date(r.targetCandle).toLocaleTimeString()}`;

$('mpi-pred').textContent=p?
`GREEN ${p.pGreen.toFixed(2)}% | RED ${p.pRed.toFixed(2)}%\n`+
`Confidence ${p.confidence.toFixed(2)}% | Edge ${p.edge.toFixed(2)}%\n`+
`Agreement ${p.agreement.toFixed(2)}% | Matches ${p.matches}\n`+
`Best ${p.bestPattern} (${p.bestLength} candles) | N=${p.bestSample}\n`+
`Best Pattern Rate ${p.bestWinRate.toFixed(2)}%`
:'কোনো পর্যাপ্ত প্যাটার্ন পাওয়া যায়নি';

$('mpi-memory').textContent=m?
`PAIR MEMORY: W ${m.wins} / L ${m.losses} / D ${m.draws}\n`+
`Resolved ${m.resolved} | Win Rate ${m.winRate}\n`+
`Pending: ${m.pending?m.pending.signal:'NONE'}`
:'PAIR MEMORY UNAVAILABLE';

$('mpi-reason').textContent=r.reason;
$('mpi-details').textContent=JSON.stringify(r,null,2);
}

function refresh(force=false){
if(running)return;
running=true;
$('mpi-refresh').textContent='ANALYZING';
try{
render(makeReport(force));
}catch(e){
render({error:String(e),pair:activePair});
}
running=false;
$('mpi-refresh').textContent='REFRESH';
}

const panel=document.createElement('div');
panel.id=ID;
panel.style.cssText='position:fixed;z-index:2147483647;top:62px;left:5px;width:340px;max-width:calc(100vw - 12px);max-height:82vh;background:rgba(9,17,28,.94);color:#eaf2ff;border:1px solid #52657c;border-radius:10px;box-shadow:0 5px 24px #0009;font:12px Arial,sans-serif;overflow:hidden;backdrop-filter:blur(9px)';
panel.innerHTML=`
<div id="mpi-head" style="padding:9px;background:#172638;display:flex;align-items:center;justify-content:space-between;gap:5px;touch-action:none;cursor:move">
<b>MIZAN PATTERN INTELLIGENCE V1.2</b>
<div style="display:flex;gap:9px">
<span id="mpi-min" style="cursor:pointer">－</span>
<span id="mpi-close" style="cursor:pointer">✕</span>
</div>
</div>
<div id="mpi-body" style="padding:9px;overflow:auto;max-height:73vh">
<div style="display:flex;justify-content:space-between;align-items:center">
<b id="mpi-pair">SCANNING...</b>
<b id="mpi-signal" style="font-size:21px;color:#ffd166">WAIT</b>
</div>
<pre id="mpi-main" style="white-space:pre-wrap;line-height:1.5;margin:8px 0;color:#d5e2f2"></pre>
<div style="border-top:1px solid #39495c;padding-top:7px">
<b>ENSEMBLE PREDICTION</b>
<pre id="mpi-pred" style="white-space:pre-wrap;line-height:1.5;margin:5px 0;color:#d5e2f2"></pre>
</div>
<div style="border-top:1px solid #39495c;padding-top:7px">
<b>PAIR LEARNING MEMORY</b>
<pre id="mpi-memory" style="white-space:pre-wrap;line-height:1.5;margin:5px 0;color:#d5e2f2"></pre>
</div>
<div style="border-top:1px solid #39495c;padding-top:7px">
<b>DECISION</b>
<div id="mpi-reason" style="padding:6px 0;color:#ffd166"></div>
</div>
<div style="display:flex;gap:5px;margin:7px 0">
<button id="mpi-refresh" style="flex:1">REFRESH</button>
<button id="mpi-copy" style="flex:1">COPY REPORT</button>
</div>
<details>
<summary style="cursor:pointer;padding:5px">সম্পূর্ণ JSON রিপোর্ট</summary>
<pre id="mpi-details" style="white-space:pre-wrap;overflow-wrap:anywhere;font-size:10px;max-height:280px;overflow:auto"></pre>
</details>
<div style="font-size:10px;color:#9eafc4;margin-top:7px">১ মিনিট | প্রতি ক্যান্ডেলে এক পূর্বাভাস | Pair-wise learning | No auto trade</div>
</div>`;

document.body.appendChild(panel);
for(const b of panel.querySelectorAll('button')){
b.style.cssText='background:#263c54;color:white;border:1px solid #637b94;border-radius:5px;padding:7px;font-size:11px';
}

$('mpi-refresh').onclick=()=>refresh(true);
$('mpi-copy').onclick=()=>{
const txt=JSON.stringify(lastReport||{},null,2);
const ta=document.createElement('textarea');
ta.value=txt;
document.body.appendChild(ta);
ta.select();
safe(()=>document.execCommand('copy'));
ta.remove();
$('mpi-copy').textContent='COPIED';
setTimeout(()=>$('mpi-copy').textContent='COPY REPORT',1200);
};

$('mpi-close').onclick=()=>{
clearInterval(timer);
panel.remove();
};

$('mpi-min').onclick=()=>{
const b=$('mpi-body');
b.style.display=b.style.display==='none'?'block':'none';
$('mpi-min').textContent=b.style.display==='none'?'+':'－';
};

let drag=null;
$('mpi-head').addEventListener('touchstart',e=>{
const t=e.touches[0];
drag={x:t.clientX-panel.offsetLeft,y:t.clientY-panel.offsetTop};
},{passive:true});
$('mpi-head').addEventListener('touchmove',e=>{
if(!drag)return;
const t=e.touches[0];
panel.style.left=clamp(t.clientX-drag.x,0,innerWidth-panel.offsetWidth)+'px';
panel.style.top=clamp(t.clientY-drag.y,0,innerHeight-50)+'px';
e.preventDefault();
},{passive:false});
$('mpi-head').addEventListener('touchend',()=>drag=null);

$('mpi-head').addEventListener('mousedown',e=>{
if(e.target.id==='mpi-min'||e.target.id==='mpi-close')return;
drag={x:e.clientX-panel.offsetLeft,y:e.clientY-panel.offsetTop};
});
document.addEventListener('mousemove',e=>{
if(!drag||!document.getElementById(ID))return;
panel.style.left=clamp(e.clientX-drag.x,0,innerWidth-panel.offsetWidth)+'px';
panel.style.top=clamp(e.clientY-drag.y,0,innerHeight-50)+'px';
});
document.addEventListener('mouseup',()=>drag=null);

refresh(true);
timer=setInterval(()=>refresh(false),5000);
})();
