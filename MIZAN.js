javascript:(()=>{
'use strict';

const ID='mizan-behaviour-v72';
const PREFIX='MIZAN_BI_V72_';
const VERSION='7.2';
const POLL=500;
const MIN_LIVE=12;
const MIN_TRAIN=30;
const MIN_TEST=30;
const PAYOUT=.90;
const STAKE=1;
const MAX_TICKS=5000;
const MAX_HISTORY=3000;

document.getElementById(ID)?.remove();
document.getElementById(ID+'-style')?.remove();

const R={
pair:'UNKNOWN',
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
liveCandles:[],
lastEventTime:0,
lastPrice:null,
lastScan:0,
pollIntervals:[],
eventIntervals:[],
quoteAges:[],
prediction:null,
predictionHistory:[],
session:{win:0,loss:0,draw:0},
lastPredictionBucket:0,
started:Date.now(),
running:true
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
if(!c)return 0;
if(c.close>c.open)return 1;
if(c.close<c.open)return -1;
return 0;
}

function validCandle(c){
return c&&Number.isFinite(c.t)&&c.t>0&&Number.isFinite(c.open)&&Number.isFinite(c.high)&&Number.isFinite(c.low)&&Number.isFinite(c.close)&&c.high>=c.low;
}

function candleFromTicks(ticks){
const map=new Map();
for(const x of ticks){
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

function walk(root,fn,limit=16000){
const seen=new WeakSet();
let count=0;
function visit(o,d){
if(!o||typeof o!=='object'||d>12||count>=limit||seen.has(o))return;
seen.add(o);
count++;
try{fn(o)}catch(e){}
let keys;
try{keys=Object.keys(o)}catch(e){return}
for(const k of keys){
if(k==='__proto__'||k==='constructor'||k==='prototype')continue;
try{visit(o[k],d+1)}catch(e){}
if(count>=limit)break;
}
}
visit(root,0);
}

function getReactRoots(){
const roots=[];
const els=[document.documentElement,...document.querySelectorAll('body *')].slice(0,220);
for(const el of els){
if(!el)continue;
let keys=[];
try{keys=Object.keys(el)}catch(e){}
for(const k of keys){
if(k.startsWith('__reactFiber$')||k.startsWith('__reactInternalInstance$')){
try{roots.push(el[k])}catch(e){}
}
}
}
return roots;
}

function findData(){
const candidates=[];
const histories=[];
const roots=getReactRoots();
for(const root of roots){
let fiber=root;
for(let depth=0;fiber&&depth<14;depth++){
const sources=[fiber.memoizedProps,fiber.memoizedState,fiber.pendingProps,fiber.stateNode];
for(const source of sources){
if(!source||typeof source!=='object')continue;
walk(source,o=>{
let qm=null;
try{qm=o.quoteBySymbol}catch(e){}
if(qm&&typeof qm==='object'&&!Array.isArray(qm)){
for(const pair of Object.keys(qm)){
const q=qm[pair];
if(!q||typeof q!=='object')continue;
const p=priceValue(q.price??q.value??q.rate??q.close);
const t=timeValue(q.time??q.timestamp??q.t);
if(p===null||!t)continue;
candidates.push({pair,qm,q,p,t,age:now()-t,source:'quoteBySymbol'});
}
}
let sym=null;
try{sym=o.symbol??o.activeSymbol??o.currentSymbol}catch(e){}
if(typeof sym==='string'&&sym.length>2&&sym.length<40){
R.detectedSymbol=sym;
}
for(const k of Object.keys(o)){
if(/historyPoints|initialPoints/i.test(k)&&Array.isArray(o[k])&&o[k].length>10){
histories.push({name:k,arr:o[k]});
}
}
});
}
fiber=fiber.return;
}
}
R.candidateCount=candidates.length;
let selected=null;
const wanted=R.detectedSymbol;
if(wanted){
const exact=candidates.filter(x=>x.pair===wanted).sort((a,b)=>a.age-b.age);
if(exact.length)selected=exact[0];
}
if(!selected&&candidates.length){
selected=candidates.filter(x=>x.age>=-3000&&x.age<15000).sort((a,b)=>a.age-b.age)[0]||null;
}
if(selected){
R.pair=selected.pair;
R.source=selected.source;
R.storeSource='REACT FIBER SCAN';
R.currentQuote=selected;
}
if(histories.length){
histories.sort((a,b)=>b.arr.length-a.arr.length);
const best=histories[0];
const parsed=parseHistory(best.arr);
if(parsed.length){
R.historyCandles=parsed;
R.historySource=best.name;
R.historyRawPoints=best.arr.length;
}
}
return selected;
}

function addTick(q){
if(!q)return;
R.observations++;
const t=q.t,p=q.p;
if(!t||!Number.isFinite(p)||p<=0){R.invalid++;return;}
const age=now()-t;
R.quoteAges.push(age);
if(R.quoteAges.length>500)R.quoteAges.shift();
const sig=R.pair+'|'+t+'|'+p;
if(R.seen.has(sig)){R.duplicates++;return;}
R.seen.add(sig);
if(R.seen.size>12000)R.seen.clear();
if(R.lastEventTime&&t<R.lastEventTime){
R.outOfOrder++;
if(R.lastEventTime-t>60000)R.lateQuotes++;
}
if(R.lastEventTime&&t>R.lastEventTime){
R.eventIntervals.push(t-R.lastEventTime);
if(R.eventIntervals.length>500)R.eventIntervals.shift();
}
R.lastEventTime=Math.max(R.lastEventTime,t);
R.lastPrice=p;
R.uniqueQuotes++;
R.ticks.push({t,p,received:now()});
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
const valid=dirs.filter(Boolean);
if(valid.length<3)return null;
let score=0;
score+=dirs.slice(-3).reduce((s,d)=>s+d,0)*.19;
const last=a[4];
const range=Math.max(last.high-last.low,1e-12);
const body=(last.close-last.open)/range;
score+=Math.max(-1,Math.min(1,body))*.28;
const prev=a[3];
const prevRange=Math.max(prev.high-prev.low,1e-12);
const prevBody=(prev.close-prev.open)/prevRange;
score+=Math.max(-1,Math.min(1,prevBody))*.13;
const avg=a.reduce((s,c)=>s+Math.abs(c.close-c.open),0)/5;
const lastBody=Math.abs(last.close-last.open);
if(lastBody>avg*1.25)score+=direction(last)*.12;
const highs=a.map(c=>c.high),lows=a.map(c=>c.low);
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

function walkForward(rows){
let tested=0,signals=0,wins=0,losses=0,draws=0,baseWins=0;
let upTrain=0,downTrain=0;
const records=[];
for(let i=MIN_TRAIN;i<rows.length;i++){
const train=rows.slice(0,i);
if(train.length<MIN_TRAIN)continue;
const f=feature(train);
if(f===null)continue;
const target=direction(rows[i]);
if(!target)continue;
const base=majority(train);
tested++;
if(base===target)baseWins++;
let pred=0;
if(f>=.20)pred=1;
if(f<=-.20)pred=-1;
if(pred){
signals++;
if(pred===target)wins++;
else losses++;
records.push({t:rows[i].t,pred,target,score:f});
}
if(direction(rows[i-1])>0)upTrain++;
if(direction(rows[i-1])<0)downTrain++;
}
const accuracy=signals?(wins/signals)*100:null;
const baseline=tested?(baseWins/tested)*100:null;
const coverage=tested?(signals/tested)*100:0;
const expectancy=signals?((wins*PAYOUT-losses)*STAKE/signals):null;
const eligible=signals>=MIN_TEST;
const beats=eligible&&accuracy!==null&&baseline!==null&&accuracy>baseline+2&&expectancy>0;
return {status:tested>=MIN_TEST?'TESTED':'INSUFFICIENT DATA',tested,signals,wins,losses,draws,accuracy,baseline,coverage,expectancy,eligible,beats};
}

function analyseHistory(){
const all=R.historyCandles.filter(validCandle);
const segs=segments(all);
const wf=[];
for(const s of segs)if(s.length>=MIN_TRAIN+1)wf.push(walkForward(s));
let tested=0,signals=0,wins=0,losses=0,baseCorrect=0;
for(const x of wf){
tested+=x.tested;signals+=x.signals;wins+=x.wins;losses+=x.losses;
if(x.baseline!==null)baseCorrect+=x.baseline*x.tested/100;
}
const accuracy=signals?wins/signals*100:null;
const baseline=tested?baseCorrect/tested*100:null;
const coverage=tested?signals/tested*100:0;
const expectancy=signals?(wins*PAYOUT-losses)*STAKE/signals:null;
const beats=signals>=MIN_TEST&&accuracy!==null&&baseline!==null&&accuracy>baseline+2&&expectancy>0;
return {count:all.length,segments:segs.length,gaps:Math.max(0,segs.length-1),walkForward:{status:tested>=MIN_TEST?'TESTED':'INSUFFICIENT DATA',tested,signals,wins,losses,accuracy,baseline,coverage,expectancy,beats}};
}

function patternStats(rows){
const out={BULL:0,BEAR:0,DOJI:0,BULL_REJECTION:0,BEAR_REJECTION:0};
const outcomes={BULL:{up:0,down:0},BEAR:{up:0,down:0},DOJI:{up:0,down:0},BULL_REJECTION:{up:0,down:0},BEAR_REJECTION:{up:0,down:0}};
const segs=segments(rows);
for(const s of segs){
for(let i=0;i<s.length-1;i++){
const c=s[i],next=s[i+1],range=Math.max(c.high-c.low,1e-12);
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
if(R.prediction&&liveRows.length){
const target=liveRows.find(c=>c.t===R.prediction.targetTime);
if(target){
const d=direction(target);
if(d===R.prediction.direction)R.session.win++;
else if(d===0)R.session.draw++;
else R.session.loss++;
R.predictionHistory.push({...R.prediction,actual:d,result:d===R.prediction.direction?'WIN':d===0?'DRAW':'LOSS'});
if(R.predictionHistory.length>100)R.predictionHistory.shift();
R.prediction=null;
}
}
if(latest.length<MIN_LIVE||info.score===null)return {signal:'NO SIGNAL',reason:'১২টি ধারাবাহিক Live Closed Candle প্রয়োজন',score:info.score,liveSegment:latest.length};
if(!historyResult.walkForward.beats)return {signal:'NO SIGNAL',reason:'Historical Walk-forward Test Baseline-কে ছাড়াতে পারেনি',score:info.score,liveSegment:latest.length};
const score=info.score;
const dir=score>=.20?1:score<=-.20?-1:0;
if(!dir)return {signal:'NO SIGNAL',reason:'Live Model-এর Directional Score যথেষ্ট নয়',score,liveSegment:latest.length};
const currentBucket=Math.floor(now()/60000)*60000;
if(R.lastPredictionBucket!==currentBucket){
R.lastPredictionBucket=currentBucket;
R.prediction={direction:dir,targetTime:currentBucket,entryPrice:R.lastPrice,created:now(),score};
}
return {signal:dir>0?'UP':'DOWN',reason:'Historical validation এবং Live sample শর্ত পূরণ হয়েছে',score,liveSegment:latest.length};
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
R.liveCandles=liveRows;
const live=updateLivePrediction(liveRows,history);
const p=patternStats(R.historyCandles);
const ages=R.quoteAges;
const report={
diagnostic:'MIZAN BEHAVIOUR INTELLIGENCE V7.2',
version:VERSION,
pair:R.pair,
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
quoteAgeMedianMs:median(ages),
quoteAgeP95Ms:ages.length?([...ages].sort((a,b)=>a-b)[Math.floor((ages.length-1)*.95)]):null,
avgPollingIntervalMs:avg(R.pollIntervals),
avgEventIntervalMs:avg(R.eventIntervals),
historySource:R.historySource,
historyRawPoints:R.historyRawPoints,
historicalCandles:history.count,
historicalSegments:history.segments,
historicalGaps:history.gaps,
walkForward:history.walkForward,
patternStats:p,
liveCandlesTotal:liveRows.length,
liveClosedCandles:liveRows.length,
liveSegments:live.segments??segments(liveRows).length,
latestLiveSegmentCandles:live.liveSegment??(segments(liveRows).at(-1)||[]).length,
livePrediction:live,
predictionHistory:R.predictionHistory,
session:R.session,
dataStatus:R.uniqueQuotes>0?'LIVE QUOTE OBSERVED':'NO LIVE QUOTE',
errors:R.errors,
limitations:[
'শুধু Browser-এ দৃশ্যমান ডেটা বিশ্লেষণ করে; Broker-এর Private Server Algorithm পড়ে না।',
'500ms polling প্রতিটি Server Tick ধরতে পারে না।',
'Historical Walk-forward ফলাফল ভবিষ্যৎ লাভের নিশ্চয়তা নয়।',
'Live Prediction-এর জন্য কমপক্ষে ১২টি ধারাবাহিক Live Closed Candle প্রয়োজন।',
'Historical ও Live Candle আলাদা রাখা হয়েছে।'
]
};
R.report=report;
return report;
}

function fmt(v,d=2){
return v===null||v===undefined?'—':Number(v).toFixed(d);
}

function render(){
if(!document.getElementById(ID))return;
const r=buildReport();
$('pair').textContent=r.pair;
$('data').textContent=r.dataStatus;
$('quote').textContent=r.uniqueQuotes+' / '+r.observations;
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
$('segment').textContent=r.latestLiveSegmentCandles+' / '+MIN_LIVE;
$('session').textContent=r.session.win+'W / '+r.session.loss+'L / '+r.session.draw+'D';
$('age').textContent=fmt(r.quoteAgeMedianMs,0)+' ms';
$('runtime').textContent=Math.floor(r.runtimeMs/1000)+' sec';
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

function status(s){
$('status').textContent=s;
}

function resetPair(){
R.ticks=[];
R.seen.clear();
R.uniqueQuotes=0;
R.observations=0;
R.duplicates=0;
R.invalid=0;
R.outOfOrder=0;
R.lateQuotes=0;
R.quoteAges=[];
R.eventIntervals=[];
R.pollIntervals=[];
R.prediction=null;
R.predictionHistory=[];
R.lastPredictionBucket=0;
R.session={win:0,loss:0,draw:0};
R.lastEventTime=0;
R.lastPrice=null;
status('Pair live data reset');
render();
}

function createPanel(){
const style=document.createElement('style');
style.id=ID+'-style';
style.textContent=`
#${ID}{position:fixed;z-index:2147483647;top:65px;left:5px;width:320px;max-width:calc(100vw - 12px);max-height:82vh;overflow:auto;background:rgba(12,19,30,.94);color:#eaf1fa;border:1px solid rgba(120,160,200,.45);border-radius:12px;box-shadow:0 8px 28px #0008;font:12px Arial,sans-serif;backdrop-filter:blur(12px)}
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
<div class="brand">MIZAN BEHAVIOUR V7.2</div>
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
<button id="${ID}-reset">RESET PAIR</button>
<button id="${ID}-refresh">ANALYZE</button>
</div>
<div class="status" id="${ID}-status">Starting data scanner...</div>
</div>`;
document.body.appendChild(panel);
$( 'min').onclick=()=>panel.classList.toggle('min');
$('close').onclick=()=>stop();
$('copy').onclick=()=>copyReport();
$('reset').onclick=()=>resetPair();
$('refresh').onclick=()=>render();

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
try{
const selected=findData();
if(selected)addTick(selected);
const t=now();
if(R.lastScan)R.pollIntervals.push(t-R.lastScan);
if(R.pollIntervals.length>500)R.pollIntervals.shift();
R.lastScan=t;
render();
}catch(e){
R.errors.push(String(e?.message||e));
if(R.errors.length>20)R.errors.shift();
}
}

function stop(){
R.running=false;
if(R.timer)clearInterval(R.timer);
document.getElementById(ID)?.remove();
document.getElementById(ID+'-style')?.remove();
}

createPanel();
scan();
R.timer=setInterval(scan,POLL);
window.__MIZAN_BEHAVIOUR_V72__={
report:()=>R.report||buildReport(),
analyse:()=>render(),
stop,
reset:resetPair
};
status('V7.2 running — read-only scanner');
})();
