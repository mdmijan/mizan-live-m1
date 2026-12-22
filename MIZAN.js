javascript:(()=>{
'use strict';

const ID='mizan-behaviour-v722';
const VERSION='7.2.2';
const POLL=1000;
const DISCOVERY=5000;
const HISTORY_SCAN=15000;
const RENDER=2500;
const MIN_LIVE=12;
const MIN_TRAIN=30;
const MIN_TEST=30;
const PAYOUT=.90;
const STAKE=1;
const MAX_TICKS=3000;
const MAX_HISTORY=2500;

document.getElementById(ID)?.remove();
document.getElementById(ID+'-style')?.remove();

const R={
pair:'UNKNOWN',
activePair:'UNKNOWN',
source:'NONE',
storeSource:'NONE',
candidateCount:0,
observations:0,
uniqueQuotes:0,
duplicates:0,
invalid:0,
outOfOrder:0,
lateQuotes:0,
errors:[],
ticks:[],
seen:new Set(),
historyCandles:[],
historySource:'NONE',
historyRawPoints:0,
historySignature:'',
quote:null,
quoteAge:null,
lastEventTime:0,
lastPrice:null,
lastDiscovery:0,
lastHistoryScan:0,
lastScan:0,
lastRender:0,
lastScanDuration:0,
maxScanDuration:0,
pollIntervals:[],
eventIntervals:[],
quoteAges:[],
historyResult:null,
patternCache:null,
prediction:null,
predictionHistory:[],
lastPredictionBucket:0,
session:{win:0,loss:0,draw:0},
started:Date.now(),
running:true,
report:null,
timers:[]
};

const $=id=>document.getElementById(ID+'-'+id);
const now=()=>Date.now();

function timeValue(v){
let n=Number(v);
if(!Number.isFinite(n)||n<=0)return 0;
if(n<1e11)n*=1000;
if(n>1e14)n/=1000;
return Math.floor(n);
}

function priceValue(v){
if(typeof v==='number')return Number.isFinite(v)?v:null;
if(typeof v==='string'){
const n=Number(v.replace(/,/g,''));
return Number.isFinite(n)?n:null;
}
return null;
}

function direction(c){
return c.close>c.open?1:c.close<c.open?-1:0;
}

function validCandle(c){
return c&&Number.isFinite(c.t)&&c.t>0&&Number.isFinite(c.open)&&Number.isFinite(c.high)&&Number.isFinite(c.low)&&Number.isFinite(c.close)&&c.high>=c.low;
}

function resetLive(){
R.ticks=[];
R.seen.clear();
R.observations=0;
R.uniqueQuotes=0;
R.duplicates=0;
R.invalid=0;
R.outOfOrder=0;
R.lateQuotes=0;
R.quoteAges=[];
R.eventIntervals=[];
R.pollIntervals=[];
R.lastEventTime=0;
R.lastPrice=null;
R.prediction=null;
R.predictionHistory=[];
R.lastPredictionBucket=0;
R.session={win:0,loss:0,draw:0};
}

function setPair(pair){
if(!pair||pair===R.pair)return;
const old=R.pair;
R.pair=pair;
resetLive();
status('Pair changed: '+old+' → '+pair);
}

function candleFromTicks(ticks){
const map=new Map();
const sorted=[...ticks].sort((a,b)=>a.t-b.t);
for(const x of sorted){
const t=Math.floor(x.t/60000)*60000;
let c=map.get(t);
if(!c){
c={t,open:x.p,high:x.p,low:x.p,close:x.p,count:0};
map.set(t,c);
}
c.high=Math.max(c.high,x.p);
c.low=Math.min(c.low,x.p);
c.close=x.p;
c.count++;
}
return [...map.values()].sort((a,b)=>a.t-b.t);
}

function normalizeCandle(o){
if(!o||typeof o!=='object')return null;
const t=timeValue(o.time??o.timestamp??o.t??o.date??o.x);
const open=priceValue(o.open??o.o);
const high=priceValue(o.high??o.h);
const low=priceValue(o.low??o.l);
const close=priceValue(o.close??o.c??o.value??o.price);
if(!t||open===null||high===null||low===null||close===null)return null;
const c={t:Math.floor(t/60000)*60000,open,high,low,close,count:1};
return validCandle(c)?c:null;
}

function parseHistory(arr){
if(!Array.isArray(arr)||arr.length<2)return [];
const direct=[];
const ticks=[];
for(const x of arr){
if(Array.isArray(x)&&x.length>=2){
const t=timeValue(x[0]),p=priceValue(x[1]);
if(t&&p!==null)ticks.push({t,p});
continue;
}
if(x&&typeof x==='object'){
const c=normalizeCandle(x);
if(c){direct.push(c);continue;}
const t=timeValue(x.time??x.timestamp??x.t);
const p=priceValue(x.price??x.value??x.close??x.rate);
if(t&&p!==null)ticks.push({t,p});
}
}
const fromTicks=candleFromTicks(ticks);
const result=direct.length>=fromTicks.length?direct:fromTicks;
const clean=new Map();
for(const c of result)if(validCandle(c))clean.set(c.t,c);
return [...clean.values()].sort((a,b)=>a.t-b.t).slice(-MAX_HISTORY);
}

function isPair(v){
return typeof v==='string'&&/^[A-Z0-9]{3,15}(?:_[A-Z0-9]{2,10})?$/.test(v);
}

function getReactRoots(){
const roots=[];
const elements=[];
const graph=document.querySelector('#graph');
if(graph){
elements.push(graph);
try{elements.push(...Array.from(graph.querySelectorAll('*')).slice(0,100));}catch(e){}
}
try{
const all=document.body.querySelectorAll('*');
for(let i=0;i<Math.min(all.length,70);i++)elements.push(all[i]);
}catch(e){}
const seen=new WeakSet();
for(const el of elements){
if(!el||seen.has(el))continue;
seen.add(el);
let keys=[];
try{keys=Object.keys(el);}catch(e){}
for(const k of keys){
if(k.startsWith('__reactFiber$')||k.startsWith('__reactInternalInstance$')){
try{if(el[k])roots.push(el[k]);}catch(e){}
}
}
}
return roots;
}

/* সীমিত Object Scan */
function inspectObject(root,found,limit=550){
const queue=[root];
const depths=[0];
const seen=new WeakSet();
let index=0,count=0;
while(index<queue.length&&count<limit){
const o=queue[index];
const depth=depths[index++];
if(!o||typeof o!=='object'||seen.has(o)||depth>6)continue;
seen.add(o);
count++;
let keys=[];
try{keys=Object.keys(o).slice(0,90);}catch(e){continue;}
for(const k of keys){
let v;
try{v=o[k];}catch(e){continue;}
if(k==='quoteBySymbol'&&v&&typeof v==='object'&&!Array.isArray(v)){
found.quoteMaps.push(v);
}
if(/historyPoints|initialPoints/i.test(k)&&Array.isArray(v)&&v.length>10){
found.histories.push({name:k,arr:v});
}
if(typeof v==='string'&&isPair(v)){
if(/symbol|asset|pair|instrument/i.test(k)){
found.pairs.push(v);
}
}
if(v&&typeof v==='object'&&depth<6){
if(Array.isArray(v)&&v.length>350)continue;
queue.push(v);
depths.push(depth+1);
}
}
}
}

/* Hook Snapshot + Fiber State */
function discover(){
if(!R.running)return;
const started=now();
const found={quoteMaps:[],histories:[],pairs:[]};
const roots=getReactRoots();

for(const root of roots){
let fiber=root;
for(let depth=0;fiber&&depth<14;depth++){
for(const source of [
fiber.memoizedProps,
fiber.pendingProps,
fiber.stateNode
]){
if(source&&typeof source==='object'){
inspectObject(source,found,400);
}
}

/* React Hook linked list */
let hook=fiber.memoizedState;
let hookCount=0;
while(hook&&typeof hook==='object'&&hookCount<90){
hookCount++;
const state=hook.memoizedState;
if(state&&typeof state==='object'){
inspectObject(state,found,500);
}
hook=hook.next;
}
fiber=fiber.return;
}
}

const activePair=found.pairs.find(p=>p===R.pair)||found.pairs.find(p=>p.includes('_otc'))||found.pairs[0];
if(activePair&&activePair!==R.pair){
R.activePair=activePair;
}

const candidates=[];
const seenMaps=new WeakSet();
for(const qm of found.quoteMaps){
if(seenMaps.has(qm))continue;
seenMaps.add(qm);
for(const pair of Object.keys(qm).slice(0,300)){
const q=qm[pair];
if(!q||typeof q!=='object')continue;
const p=priceValue(q.price??q.value??q.rate??q.close);
const t=timeValue(q.time??q.timestamp??q.t);
if(p===null||!t)continue;
const age=now()-t;
candidates.push({pair,qm,q,p,t,age});
}
}

R.candidateCount=candidates.length;
let selected=null;

if(R.activePair!=='UNKNOWN'){
const exact=candidates.filter(x=>x.pair===R.activePair);
exact.sort((a,b)=>Math.abs(a.age)-Math.abs(b.age));
if(exact.length)selected=exact[0];
}
if(!selected&&R.pair!=='UNKNOWN'){
const exact=candidates.filter(x=>x.pair===R.pair);
exact.sort((a,b)=>Math.abs(a.age)-Math.abs(b.age));
if(exact.length)selected=exact[0];
}
if(!selected){
const fresh=candidates.filter(x=>x.age>=-3000&&x.age<15000);
fresh.sort((a,b)=>Math.abs(a.age)-Math.abs(b.age));
selected=fresh[0]||null;
}

if(selected){
setPair(selected.pair);
R.quote=selected.q;
R.source='quoteBySymbol';
R.storeSource='HOOK SNAPSHOT / FIBER';
}else if(!R.quote){
R.source='SOURCE NOT FOUND';
R.storeSource='NO VALID QUOTE CANDIDATE';
}

/* Historical Data Discovery আলাদা বিরতিতে */
if(found.histories.length&&now()-R.lastHistoryScan>=HISTORY_SCAN){
found.histories.sort((a,b)=>b.arr.length-a.arr.length);
const best=found.histories[0];
const parsed=parseHistory(best.arr);
if(parsed.length){
const signature=parsed.length+'|'+parsed[0].t+'|'+parsed.at(-1).t+'|'+parsed.filter((x,i)=>i%20===0).map(x=>x.open+','+x.high+','+x.low+','+x.close).join(';');
if(signature!==R.historySignature){
R.historyCandles=parsed;
R.historySource=best.name;
R.historyRawPoints=best.arr.length;
R.historySignature=signature;
R.historyResult=null;
R.patternCache=null;
}
}
R.lastHistoryScan=now();
}
R.lastDiscovery=now();
R.lastScanDuration=now()-started;
R.maxScanDuration=Math.max(R.maxScanDuration,R.lastScanDuration);
}

function readCachedQuote(){
const q=R.quote;
if(!q)return null;
const p=priceValue(q.price??q.value??q.rate??q.close);
const t=timeValue(q.time??q.timestamp??q.t);
if(p===null||!t)return null;
return {p,t};
}

function addTick(q){
if(!q)return;
R.observations++;
const t=q.t,p=q.p;
if(!t||!Number.isFinite(p)||p<=0){R.invalid++;return;}
const age=now()-t;
R.quoteAges.push(age);
if(R.quoteAges.length>300)R.quoteAges.shift();
const sig=R.pair+'|'+t+'|'+p;
if(R.seen.has(sig)){R.duplicates++;return;}
R.seen.add(sig);
if(R.seen.size>8000)R.seen.clear();
if(R.lastEventTime&&t<R.lastEventTime){
R.outOfOrder++;
if(R.lastEventTime-t>60000)R.lateQuotes++;
}
if(R.lastEventTime&&t>R.lastEventTime){
R.eventIntervals.push(t-R.lastEventTime);
if(R.eventIntervals.length>300)R.eventIntervals.shift();
}
R.lastEventTime=Math.max(R.lastEventTime,t);
R.lastPrice=p;
R.uniqueQuotes++;
R.ticks.push({t,p});
if(R.ticks.length>MAX_TICKS)R.ticks.shift();
}

function makeLiveCandles(){
const rows=candleFromTicks(R.ticks);
const currentMinute=Math.floor(now()/60000)*60000;
return rows.filter(c=>c.t<currentMinute);
}

function segments(rows){
const result=[];
let current=[];
for(const c of rows){
if(current.length&&c.t-current[current.length-1].t!==60000){
result.push(current);
current=[];
}
current.push(c);
}
if(current.length)result.push(current);
return result;
}

function feature(rows){
if(rows.length<5)return null;
const a=rows.slice(-5);
const dirs=a.map(direction);
if(dirs.filter(Boolean).length<3)return null;
let score=dirs.slice(-3).reduce((s,d)=>s+d,0)*.19;
const last=a[4];
const range=Math.max(last.high-last.low,1e-12);
const body=(last.close-last.open)/range;
score+=Math.max(-1,Math.min(1,body))*.28;
const prev=a[3];
const prevRange=Math.max(prev.high-prev.low,1e-12);
const prevBody=(prev.close-prev.open)/prevRange;
score+=Math.max(-1,Math.min(1,prevBody))*.13;
const avgBody=a.reduce((s,c)=>s+Math.abs(c.close-c.open),0)/5;
if(Math.abs(last.close-last.open)>avgBody*1.25)score+=direction(last)*.12;
const highs=a.map(c=>c.high);
const lows=a.map(c=>c.low);
if(last.close>=Math.max(...highs.slice(0,4)))score+=.12;
if(last.close<=Math.min(...lows.slice(0,4)))score-=.12;
return Math.max(-1,Math.min(1,score));
}

function majority(rows){
let up=0,down=0;
for(const c of rows){
const d=direction(c);
if(d>0)up++;
if(d<0)down++;
}
return up>=down?1:-1;
}

/* Walk-forward: একই Segment-এর ডেটা */
function walkForward(rows){
let tested=0,signals=0,wins=0,losses=0,baseWins=0;
for(let i=MIN_TRAIN;i<rows.length;i++){
const train=rows.slice(0,i);
const f=feature(train);
if(f===null)continue;
const target=direction(rows[i]);
if(!target)continue;
const base=majority(train);
tested++;
if(base===target)baseWins++;
const pred=f>=.20?1:f<=-.20?-1:0;
if(pred){
signals++;
if(pred===target)wins++;
else losses++;
}
}
const accuracy=signals?wins/signals*100:null;
const baseline=tested?baseWins/tested*100:null;
const coverage=tested?signals/tested*100:0;
const expectancy=signals?(wins*PAYOUT-losses)*STAKE/signals:null;
const beats=signals>=MIN_TEST&&accuracy!==null&&baseline!==null&&accuracy>baseline+2&&expectancy>0;
return {tested,signals,wins,losses,accuracy,baseline,coverage,expectancy,beats};
}

function analyseHistory(){
if(R.historyResult)return R.historyResult;
const rows=R.historyCandles.filter(validCandle);
const segs=segments(rows);
let tested=0,signals=0,wins=0,losses=0,baseCorrect=0;
for(const s of segs){
if(s.length<MIN_TRAIN+1)continue;
const x=walkForward(s);
tested+=x.tested;
signals+=x.signals;
wins+=x.wins;
losses+=x.losses;
if(x.baseline!==null)baseCorrect+=x.baseline*x.tested/100;
}
const accuracy=signals?wins/signals*100:null;
const baseline=tested?baseCorrect/tested*100:null;
const coverage=tested?signals/tested*100:0;
const expectancy=signals?(wins*PAYOUT-losses)*STAKE/signals:null;
const beats=signals>=MIN_TEST&&accuracy!==null&&baseline!==null&&accuracy>baseline+2&&expectancy>0;
R.historyResult={
count:rows.length,
segments:segs.length,
gaps:Math.max(0,segs.length-1),
walkForward:{
status:tested>=MIN_TEST?'TESTED':'INSUFFICIENT DATA',
tested,signals,wins,losses,accuracy,baseline,coverage,expectancy,beats
}
};
return R.historyResult;
}

function patternStats(rows){
const out={BULL:0,BEAR:0,DOJI:0,BULL_REJECTION:0,BEAR_REJECTION:0};
const outcomes={
BULL:{up:0,down:0},
BEAR:{up:0,down:0},
DOJI:{up:0,down:0},
BULL_REJECTION:{up:0,down:0},
BEAR_REJECTION:{up:0,down:0}
};
for(const s of segments(rows)){
for(let i=0;i<s.length-1;i++){
const c=s[i],next=s[i+1];
const range=Math.max(c.high-c.low,1e-12);
const body=Math.abs(c.close-c.open)/range;
const upper=(c.high-Math.max(c.open,c.close))/range;
const lower=(Math.min(c.open,c.close)-c.low)/range;
let p='DOJI';
if(lower>.55&&lower>upper*1.35&&body<.45)p='BULL_REJECTION';
else if(upper>.55&&upper>lower*1.35&&body<.45)p='BEAR_REJECTION';
else if(body<.12)p='DOJI';
else if(direction(c)>0)p='BULL';
else if(direction(c)<0)p='BEAR';
out[p]++;
const d=direction(next);
if(d>0)outcomes[p].up++;
if(d<0)outcomes[p].down++;
}
}
return {count:out,followThrough:outcomes};
}

function liveFeature(rows){
const segs=segments(rows);
const latest=segs[segs.length-1]||[];
return {segments:segs.length,latest,score:feature(latest)};
}

function updateLivePrediction(liveRows,historyResult){
const info=liveFeature(liveRows);
const latest=info.latest;
if(R.prediction){
const target=liveRows.find(c=>c.t===R.prediction.targetTime);
if(target){
const d=direction(target);
if(d===R.prediction.direction)R.session.win++;
else if(d===0)R.session.draw++;
else R.session.loss++;
R.predictionHistory.push({
...R.prediction,
actual:d,
result:d===R.prediction.direction?'WIN':d===0?'DRAW':'LOSS'
});
if(R.predictionHistory.length>100)R.predictionHistory.shift();
R.prediction=null;
}
}
if(latest.length<MIN_LIVE||info.score===null){
return {signal:'NO SIGNAL',reason:'১২টি ধারাবাহিক Live Closed Candle প্রয়োজন',score:info.score,liveSegment:latest.length,segments:info.segments};
}
if(!historyResult.walkForward.beats){
return {signal:'NO SIGNAL',reason:'Historical Test Baseline-কে ছাড়াতে পারেনি',score:info.score,liveSegment:latest.length,segments:info.segments};
}
const score=info.score;
const dir=score>=.20?1:score<=-.20?-1:0;
if(!dir)return {signal:'NO SIGNAL',reason:'Live Directional Score যথেষ্ট নয়',score,liveSegment:latest.length,segments:info.segments};
const currentBucket=Math.floor(now()/60000)*60000;
if(R.lastPredictionBucket!==currentBucket){
R.lastPredictionBucket=currentBucket;
R.prediction={
direction:dir,
targetTime:currentBucket,
entryPrice:R.lastPrice,
created:now(),
score
};
}
return {signal:dir>0?'UP':'DOWN',reason:'Historical validation ও Live sample শর্ত পূরণ হয়েছে',score,liveSegment:latest.length,segments:info.segments};
}

function median(a){
if(!a.length)return null;
const s=[...a].sort((x,y)=>x-y);
return s[Math.floor(s.length/2)];
}

function avg(a){
return a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
}

function buildReport(){
const history=analyseHistory();
const liveRows=makeLiveCandles();
const live=updateLivePrediction(liveRows,history);
if(!R.patternCache)R.patternCache=patternStats(R.historyCandles);
const ages=R.quoteAges;
R.report={
diagnostic:'MIZAN BEHAVIOUR INTELLIGENCE V7.2.2',
version:VERSION,
pair:R.pair,
activePair:R.activePair,
source:R.source,
storeSource:R.storeSource,
runtimeMs:now()-R.started,
candidateCount:R.candidateCount,
observations:R.observations,
uniqueQuotes:R.uniqueQuotes,
duplicates:R.duplicates,
invalid:R.invalid,
outOfOrder:R.outOfOrder,
lateQuotes:R.lateQuotes,
quoteAgeCurrentMs:R.quote?now()-timeValue(R.quote.time??R.quote.timestamp??R.quote.t):null,
quoteAgeMedianMs:median(ages),
quoteAgeP95Ms:ages.length?[...ages].sort((a,b)=>a-b)[Math.floor((ages.length-1)*.95)]:null,
avgPollingIntervalMs:avg(R.pollIntervals),
avgEventIntervalMs:avg(R.eventIntervals),
historySource:R.historySource,
historyRawPoints:R.historyRawPoints,
historicalCandles:history.count,
historicalSegments:history.segments,
historicalGaps:history.gaps,
walkForward:history.walkForward,
patternStats:R.patternCache,
liveCandlesTotal:liveRows.length,
liveClosedCandles:liveRows.length,
liveSegments:live.segments,
latestLiveSegmentCandles:live.liveSegment,
livePrediction:live,
predictionHistory:R.predictionHistory,
session:R.session,
dataStatus:R.uniqueQuotes?'LIVE QUOTE OBSERVED':R.quote?'QUOTE FOUND / NO CHANGES':'SOURCE NOT FOUND',
performance:{
pollIntervalMs:POLL,
discoveryIntervalMs:DISCOVERY,
historyScanIntervalMs:HISTORY_SCAN,
renderIntervalMs:RENDER,
lastDiscoveryDurationMs:R.lastScanDuration,
maxDiscoveryDurationMs:R.maxScanDuration,
candidateCount:R.candidateCount
},
errors:R.errors,
limitations:[
'শুধু Browser-এ দৃশ্যমান ডেটা বিশ্লেষণ করে; Broker-এর Private Server Algorithm পড়ে না।',
'Polling প্রতিটি Server Tick ধরতে পারে না।',
'Historical Walk-forward ফলাফল ভবিষ্যৎ লাভের নিশ্চয়তা নয়।',
'Live Prediction-এর জন্য কমপক্ষে ১২টি ধারাবাহিক Live Closed Candle প্রয়োজন।',
'Historical ও Live Candle আলাদা রাখা হয়েছে।'
]
};
return R.report;
}

function fmt(v,d=2){
return v===null||v===undefined?'—':Number(v).toFixed(d);
}

function render(){
if(!R.running||!document.getElementById(ID))return;
const r=buildReport();
$('pair').textContent=r.pair;
$('data').textContent=r.dataStatus;
$('quote').textContent=r.uniqueQuotes+' / '+r.observations;
$('age').textContent=fmt(r.quoteAgeMedianMs,0)+' ms';
$('hist').textContent=r.historicalCandles+' candles';
$('live').textContent=r.liveClosedCandles+' candles';
$('wf').textContent=r.walkForward.status;
$('acc').textContent=fmt(r.walkForward.accuracy)+'%';
$('base').textContent=fmt(r.walkForward.baseline)+'%';
$('coverage').textContent=fmt(r.walkForward.coverage)+'%';
$('exp').textContent=fmt(r.walkForward.expectancy,3);
$('signal').textContent=r.livePrediction.signal;
$('signal').style.color=r.livePrediction.signal==='UP'?'#42df9a':r.livePrediction.signal==='DOWN'?'#ff7777':'#ffd166';
$('reason').textContent=r.livePrediction.reason;
$('segment').textContent=(r.latestLiveSegmentCandles??0)+' / '+MIN_LIVE;
$('session').textContent=r.session.win+'W / '+r.session.loss+'L / '+r.session.draw+'D';
$('runtime').textContent=Math.floor(r.runtimeMs/1000)+' sec';
R.lastRender=now();
}

function status(s){
if($('status'))$('status').textContent=s;
}

function copyReport(){
const data=JSON.stringify(R.report||buildReport(),null,2);
if(navigator.clipboard?.writeText){
navigator.clipboard.writeText(data).then(()=>status('Report copied')).catch(()=>fallbackCopy(data));
}else fallbackCopy(data);
}

function fallbackCopy(data){
const t=document.createElement('textarea');
t.value=data;
t.style.position='fixed';
t.style.opacity='0';
document.body.appendChild(t);
t.select();
try{document.execCommand('copy');status('Report copied');}catch(e){status('Copy failed');}
t.remove();
}

function resetPair(){
resetLive();
R.quote=null;
R.source='NONE';
R.lastDiscovery=0;
status('Live data reset — rediscovering source');
render();
}

function createPanel(){
const style=document.createElement('style');
style.id=ID+'-style';
style.textContent=`
#${ID}{position:fixed;z-index:2147483647;top:65px;left:5px;width:320px;max-width:calc(100vw - 12px);max-height:78vh;overflow:auto;background:rgba(12,19,30,.92);color:#eaf1fa;border:1px solid rgba(120,160,200,.45);border-radius:12px;box-shadow:0 8px 28px #0008;font:12px Arial,sans-serif;backdrop-filter:blur(10px)}
#${ID} *{box-sizing:border-box}
#${ID} .head{display:flex;align-items:center;justify-content:space-between;padding:9px 10px;background:#1a2a3e;border-radius:11px 11px 0 0;cursor:move;touch-action:none}
#${ID} .brand{font-weight:700;font-size:13px;color:#8ed1ff}
#${ID} button{border:1px solid #52677f;background:#26384c;color:#fff;border-radius:6px;padding:5px 8px;font-size:11px}
#${ID} .tools{display:flex;gap:5px}
#${ID} .body{padding:9px}
#${ID} .grid{display:grid;grid-template-columns:1fr 1fr;gap:6px}
#${ID} .cell{background:#1a2737;border:1px solid #2c4057;border-radius:7px;padding:7px;min-width:0}
#${ID} .k{font-size:10px;color:#9db0c4;margin-bottom:4px}
#${ID} .v{font-size:13px;font-weight:700;overflow-wrap:anywhere}
#${ID} .wide{grid-column:1/-1}
#${ID} .signal{font-size:19px;font-weight:800}
#${ID} .reason{font-size:10px;color:#c5d0dc;line-height:1.4;margin-top:5px}
#${ID} .foot{display:flex;gap:6px;margin-top:8px;flex-wrap:wrap}
#${ID} .foot button{flex:1}
#${ID} .status{font-size:10px;color:#91a7bc;margin-top:7px;min-height:14px}
#${ID}.min .body{display:none}
`;
document.head.appendChild(style);
const panel=document.createElement('div');
panel.id=ID;
panel.innerHTML=`
<div class="head" id="${ID}-drag">
<div class="brand">MIZAN BEHAVIOUR V7.2.2</div>
<div class="tools">
<button id="${ID}-min">—</button>
<button id="${ID}-close">×</button>
</div>
</div>
<div class="body">
<div class="grid">
<div class="cell"><div class="k">ACTIVE PAIR</div><div class="v" id="${ID}-pair">—</div></div>
<div class="cell"><div class="k">DATA STATUS</div><div class="v" id="${ID}-data">—</div></div>
<div class="cell"><div class="k">UNIQUE / SCANS</div><div class="v" id="${ID}-quote">—</div></div>
<div class="cell"><div class="k">QUOTE AGE MEDIAN</div><div class="v" id="${ID}-age">—</div></div>
<div class="cell"><div class="k">HISTORICAL DATA</div><div class="v" id="${ID}-hist">—</div></div>
<div class="cell"><div class="k">LIVE CLOSED</div><div class="v" id="${ID}-live">—</div></div>
<div class="cell"><div class="k">WALK-FORWARD</div><div class="v" id="${ID}-wf">—</div></div>
<div class="cell"><div class="k">MODEL ACCURACY</div><div class="v" id="${ID}-acc">—</div></div>
<div class="cell"><div class="k">BASELINE ACCURACY</div><div class="v" id="${ID}-base">—</div></div>
<div class="cell"><div class="k">SIGNAL COVERAGE</div><div class="v" id="${ID}-coverage">—</div></div>
<div class="cell"><div class="k">EXPECTANCY / $1</div><div class="v" id="${ID}-exp">—</div></div>
<div class="cell"><div class="k">LIVE SEGMENT</div><div class="v" id="${ID}-segment">—</div></div>
<div class="cell wide">
<div class="k">LIVE PREDICTION</div>
<div class="signal" id="${ID}-signal">NO SIGNAL</div>
<div class="reason" id="${ID}-reason">ডেটা সংগ্রহ হচ্ছে...</div>
</div>
<div class="cell"><div class="k">SESSION RESULT</div><div class="v" id="${ID}-session">0W / 0L / 0D</div></div>
<div class="cell"><div class="k">RUNTIME</div><div class="v" id="${ID}-runtime">—</div></div>
</div>
<div class="foot">
<button id="${ID}-copy">COPY REPORT</button>
<button id="${ID}-reset">RESET LIVE</button>
<button id="${ID}-refresh">SCAN NOW</button>
</div>
<div class="status" id="${ID}-status">Starting selective scanner...</div>
</div>`;
document.body.appendChild(panel);

$('min').onclick=()=>panel.classList.toggle('min');
$('close').onclick=()=>stop();
$('copy').onclick=()=>copyReport();
$('reset').onclick=()=>resetPair();
$('refresh').onclick=()=>{
R.lastDiscovery=0;
discover();
render();
status('Manual discovery completed');
};

const head=$('drag');
let drag=null;
head.addEventListener('pointerdown',e=>{
if(e.target.closest('button'))return;
drag={x:e.clientX-panel.offsetLeft,y:e.clientY-panel.offsetTop};
head.setPointerCapture(e.pointerId);
});
head.addEventListener('pointermove',e=>{
if(!drag)return;
panel.style.left=Math.max(0,Math.min(innerWidth-panel.offsetWidth,e.clientX-drag.x))+'px';
panel.style.top=Math.max(0,Math.min(innerHeight-40,e.clientY-drag.y))+'px';
});
head.addEventListener('pointerup',()=>drag=null);
head.addEventListener('pointercancel',()=>drag=null);
}

function scan(){
if(!R.running)return;
const t=now();
if(R.lastScan){
R.pollIntervals.push(t-R.lastScan);
if(R.pollIntervals.length>300)R.pollIntervals.shift();
}
R.lastScan=t;
if(!R.lastDiscovery||t-R.lastDiscovery>=DISCOVERY)discover();
const q=readCachedQuote();
if(q)addTick(q);
if(!R.lastRender||t-R.lastRender>=RENDER)render();
}

function stop(){
R.running=false;
for(const timer of R.timers)clearInterval(timer);
R.timers=[];
document.getElementById(ID)?.remove();
document.getElementById(ID+'-style')?.remove();
try{delete window.__MIZAN_BEHAVIOUR_V722__;}catch(e){}
}

createPanel();
discover();
scan();
R.timers.push(setInterval(scan,POLL));

window.__MIZAN_BEHAVIOUR_V722__={
report:()=>R.report||buildReport(),
analyse:()=>{R.lastDiscovery=0;discover();render();return R.report;},
stop,
reset:resetPair
};

status('V7.2.2 running — selective recovery mode');
})();
