javascript:(()=>{
'use strict';
const ID='mizan-behaviour-v70';
document.getElementById(ID)?.remove();
window.__MIZAN_V70__?.stop?.();

const VERSION='7.0';
const PREFIX='MIZAN_BI_V70_';
const MAX_TICKS=12000;
const MAX_CANDLES=3000;
const SCAN_MS=500;
const MIN_WF=30;
const PAYOUT=.90;
const STAKE=1;

const $=id=>document.getElementById(ID+'-'+id);
const now=()=>Date.now();
const num=v=>Number.isFinite(Number(v))?Number(v):null;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const pct=(a,b)=>b?+(100*a/b).toFixed(2):null;
const safe=(v,n=100)=>String(v??'').slice(0,n);
const store={
get(k,d){try{return JSON.parse(localStorage.getItem(PREFIX+k))??d}catch{return d}},
set(k,v){try{localStorage.setItem(PREFIX+k,JSON.stringify(v));return true}catch{return false}}
};

const R={
running:true,start:now(),pair:'UNKNOWN',source:'',storeSource:'',
ticks:[],seen:new Set(),candles:[],closed:[],
observations:0,duplicates:0,invalid:0,outOfOrder:0,
late:0,errors:[],lastEvent:0,lastPrice:null,
predictions:[],outcomes:[],patterns:{},models:{},
session:{win:0,loss:0,draw:0},
lastScan:0,quoteAge:[],pollIntervals:[],
current:null,report:null,historyLoaded:0
};

function walk(root,visit,max=9000){
const stack=[root],seen=new WeakSet();let count=0;
while(stack.length&&count<max){
const o=stack.pop();
if(!o||typeof o!=='object'||seen.has(o))continue;
seen.add(o);count++;
try{visit(o)}catch{}
if(Array.isArray(o)){
for(let i=0;i<Math.min(o.length,1500);i++)if(o[i]&&typeof o[i]==='object')stack.push(o[i]);
}else{
let keys=[];
try{keys=Object.keys(o).slice(0,100)}catch{}
for(const k of keys){
if(k==='parent'||k==='return'||k==='alternate'||k==='stateNode'||k==='__proto__')continue;
try{const v=o[k];if(v&&typeof v==='object')stack.push(v)}catch{}
}
}
}
}

function pairName(v){
return typeof v==='string'&&/^[A-Z0-9]{3,20}_otc$/i.test(v)?v:null;
}

function readQuote(o){
if(!o||typeof o!=='object')return null;
const p=num(o.price??o.value??o.rate??o.close??o.quote);
const t=num(o.time??o.timestamp??o.t??o.date);
if(p===null||p<=0||t===null)return null;
const ms=t<1e11?t*1000:t;
if(!Number.isFinite(ms)||ms<1e12||ms>now()+60000)return null;
return {time:ms,price:p};
}

function findData(){
const root=document.querySelector('#graph')||document.body;
let best=null,quoteMap=null,activePair=null,source='';
walk(root,o=>{
if(!activePair){
for(const k of ['symbol','activeSymbol','currentSymbol','asset','currentAsset','pair']){
const p=pairName(o[k]);if(p){activePair=p;break}
}
}
if(!quoteMap&&o.quoteBySymbol&&typeof o.quoteBySymbol==='object'){
quoteMap=o.quoteBySymbol;source='quoteBySymbol';
}
if(!quoteMap&&o.quotes&&typeof o.quotes==='object'){
for(const k of Object.keys(o.quotes).slice(0,5)){
const p=pairName(k);
if(p&&readQuote(o.quotes[k])){quoteMap=o.quotes;source='quotes';break}
}
}
if(!best&&Array.isArray(o.historyPoints)&&o.historyPoints.length>10){
best={history:o.historyPoints,initial:o.plot?.initialPoints||[]};
}
if(!best&&Array.isArray(o.initialPoints)&&o.initialPoints.length>10){
best={history:[],initial:o.initialPoints};
}
});
if(!quoteMap){
const fibers=[];
walk(root,o=>{
try{
for(const k of Object.keys(o)){
if(k.startsWith('__reactFiber$')||k.startsWith('__reactContainer$'))fibers.push(o[k]);
}
}catch{}
},3000);
for(const fiber of fibers){
let f=fiber,depth=0;
while(f&&depth++<80){
let h=f.memoizedState,guard=0;
while(h&&guard++<100){
const s=h.memoizedState;
if(s&&typeof s==='object'){
walk(s,o=>{
if(!quoteMap&&o.quoteBySymbol){quoteMap=o.quoteBySymbol;source='HOOK SNAPSHOT'}
if(!activePair){
for(const k of ['symbol','activeSymbol','currentSymbol','asset','currentAsset','pair']){
const p=pairName(o[k]);if(p){activePair=p;break}
}
}
if(!best&&Array.isArray(o.historyPoints)&&o.historyPoints.length>10)
best={history:o.historyPoints,initial:o.plot?.initialPoints||[]};
},1200);
}
h=h.next;
}
f=f.return;
}
}
}
if(!quoteMap)return null;
let pair=activePair;
if(!pair||!quoteMap[pair]){
const keys=Object.keys(quoteMap).filter(k=>pairName(k)&&readQuote(quoteMap[k]));
if(keys.length===1)pair=keys[0];
else if(keys.length)pair=keys[0];
}
if(!pair||!quoteMap[pair])return null;
return {pair,quote:readQuote(quoteMap[pair]),source,storeSource:'REACT STATE SCAN',history:best};
}

function addTick(q){
if(!q||!q.time||!q.price){R.invalid++;return}
const sig=q.time+'|'+q.price;
if(R.seen.has(sig)){R.duplicates++;return}
R.seen.add(sig);
if(R.seen.size>MAX_TICKS*2)R.seen.delete(R.seen.values().next().value);
if(R.lastEvent&&q.time<R.lastEvent)R.outOfOrder++;
if(R.lastEvent&&q.time<R.lastEvent-3000)R.late++;
if(R.lastEvent&&q.time>R.lastEvent)R.pollIntervals.push(q.time-R.lastEvent);
if(R.pollIntervals.length>500)R.pollIntervals.shift();
R.lastEvent=Math.max(R.lastEvent,q.time);
R.ticks.push(q);
if(R.ticks.length>MAX_TICKS)R.ticks.shift();
R.lastPrice=q.price;
R.quoteAge.push(now()-q.time);
if(R.quoteAge.length>500)R.quoteAge.shift();
}

function buildCandles(){
const ticks=R.ticks.slice().sort((a,b)=>a.time-b.time);
const map=new Map();
for(const t of ticks){
const tm=Math.floor(t.time/60000)*60000;
let c=map.get(tm);
if(!c){c={time:tm,open:t.price,high:t.price,low:t.price,close:t.price,ticks:0,changes:0,origin:'LIVE'};map.set(tm,c)}
else{
if(t.price!==c.close)c.changes++;
c.high=Math.max(c.high,t.price);
c.low=Math.min(c.low,t.price);
c.close=t.price;
}
c.ticks++;
}
const rows=[...map.values()].sort((a,b)=>a.time-b.time);
const currentMinute=Math.floor(now()/60000)*60000;
const firstFullMinute=Math.ceil(R.start/60000)*60000;
R.candles=rows.map(c=>{
const full=c.time>=firstFullMinute&&c.time<currentMinute;
return {...c,full,status:full?'CLOSED':'PARTIAL'};
});
R.closed=R.candles.filter(c=>c.full);
R.current=R.candles.find(c=>c.time===currentMinute)||null;
}

function classify(c,avgRange){
const range=Math.max(c.high-c.low,1e-12);
const body=Math.abs(c.close-c.open);
const upper=(c.high-Math.max(c.open,c.close))/range;
const lower=(Math.min(c.open,c.close)-c.low)/range;
const br=body/range;
const dir=c.close>c.open?1:c.close<c.open?-1:0;
if(lower>.55&&lower>upper*1.35&&br<.45)return 'BULL_REJECTION';
if(upper>.55&&upper>lower*1.35&&br<.45)return 'BEAR_REJECTION';
if(br<.12)return 'DOJI';
if(dir>0&&br>.7)return 'STRONG_BULL';
if(dir<0&&br>.7)return 'STRONG_BEAR';
if(dir>0)return 'BULL';
if(dir<0)return 'BEAR';
return 'NEUTRAL';
}

function regime(rows){
if(rows.length<12)return 'INSUFFICIENT';
const a=rows.slice(-12),dirs=a.map(c=>Math.sign(c.close-c.open));
const changes=dirs.slice(1).filter((d,i)=>d&&dirs[i]&&d!==dirs[i]).length;
const ranges=a.map(c=>c.high-c.low);
const avg=ranges.reduce((x,y)=>x+y,0)/ranges.length;
const recent=ranges.slice(-4).reduce((x,y)=>x+y,0)/4;
const net=Math.abs(a.at(-1).close-a[0].open);
const total=a.reduce((s,c)=>s+(c.high-c.low),0);
if(total&&net/total>.48)return 'TRENDING';
if(changes>=7)return 'ALTERNATING';
if(avg&&recent/avg>1.6)return 'HIGH VOLATILITY';
if(avg&&recent/avg<.45)return 'LOW VOLATILITY';
return 'RANGE';
}

function metrics(rows){
const out={count:rows.length,up:0,down:0,doji:0,reversals:0,
alternations:0,patterns:{},gaps:0,largestGapMs:0,
bullReject:{attempts:0,success:0},bearReject:{attempts:0,success:0}};
for(let i=0;i<rows.length;i++){
const c=rows[i],dir=Math.sign(c.close-c.open);
const type=classify(c);
out.patterns[type]=(out.patterns[type]||0)+1;
if(dir>0)out.up++;else if(dir<0)out.down++;else out.doji++;
if(i){
const prev=rows[i-1],gap=c.time-prev.time;
if(gap>60000){out.gaps++;out.largestGapMs=Math.max(out.largestGapMs,gap)}
else{
const pd=Math.sign(prev.close-prev.open);
if(dir&&pd&&dir!==pd)out.reversals++;
if(dir&&pd)out.alternations++;
}
}
if(type==='BULL_REJECTION'){
out.bullReject.attempts++;
const n=rows[i+1];
if(n&&n.time-c.time===60000&&n.close>n.open)out.bullReject.success++;
}
if(type==='BEAR_REJECTION'){
out.bearReject.attempts++;
const n=rows[i+1];
if(n&&n.time-c.time===60000&&n.close<n.open)out.bearReject.success++;
}
}
out.reversalRate=pct(out.reversals,out.alternations);
out.directionalRate=pct(Math.max(out.up,out.down),out.up+out.down);
out.regime=regime(rows);
return out;
}

function feature(rows,i){
const c=rows[i],prev=rows.slice(Math.max(0,i-5),i);
const dir=Math.sign(c.close-c.open);
const mom=prev.length?c.close-prev[0].open:0;
const ranges=prev.map(x=>x.high-x.low);
const avg=ranges.length?ranges.reduce((a,b)=>a+b,0)/ranges.length:0;
const range=c.high-c.low;
return {
dir,mom,range,avg,
body:Math.abs(c.close-c.open),
type:classify(c),
expansion:avg?range/avg:1,
recent:prev.slice(-3).reduce((s,x)=>s+Math.sign(x.close-x.open),0)
};
}

function makePrediction(rows,i){
const f=feature(rows,i);
let score=0,votes=0;
const add=(v,w)=>{score+=v*w;votes+=w};
if(f.dir)add(f.dir*.25,.25);
if(f.recent)add(Math.sign(f.recent)*.2,.2);
if(f.mom)add(Math.sign(f.mom)*.2,.2);
if(f.type==='BULL_REJECTION')add(.3,.2);
if(f.type==='BEAR_REJECTION')add(-.3,.2);
if(f.expansion>1.5&&f.dir)add(f.dir*.15,.15);
const value=votes?score/votes:0;
return {direction:value>.12?'UP':value<-.12?'DOWN':'NONE',
score:+value.toFixed(4),confidence:+(Math.abs(value)*100).toFixed(1),
regime:regime(rows.slice(Math.max(0,i-11),i+1)),feature:f};
}

function walkForward(rows){
const results=[];
if(rows.length<MIN_WF+5)return {status:'INSUFFICIENT DATA',count:0,accuracy:null,baseline:null,results};
for(let i=MIN_WF;i<rows.length-1;i++){
const p=makePrediction(rows.slice(0,i+1),i);
const next=rows[i+1],actual=next.close>next.open?'UP':next.close<next.open?'DOWN':'DRAW';
if(p.direction==='NONE')continue;
results.push({time:next.time,predicted:p.direction,actual,correct:p.direction===actual,confidence:p.confidence});
}
const wins=results.filter(x=>x.correct).length;
const base=results.length?Math.max(results.filter(x=>x.actual==='UP').length,results.filter(x=>x.actual==='DOWN').length)/results.length:null;
return {status:results.length>=20?'TESTED':'SMALL SAMPLE',count:results.length,
wins,losses:results.length-wins,accuracy:pct(wins,results.length),
baseline:base===null?null:+(base*100).toFixed(2),results:results.slice(-100)};
}

function learnPatterns(rows){
const db={};
for(let i=0;i<rows.length-1;i++){
if(rows[i+1].time-rows[i].time!==60000)continue;
const type=classify(rows[i]);
if(!db[type])db[type]={n:0,up:0,down:0,draw:0};
const d=Math.sign(rows[i+1].close-rows[i+1].open);
db[type].n++;
if(d>0)db[type].up++;else if(d<0)db[type].down++;else db[type].draw++;
}
return db;
}

function livePrediction(rows){
if(rows.length<12)return {signal:'NO SIGNAL',reason:'কমপক্ষে ১২টি পূর্ণ Live Candle প্রয়োজন'};
const p=makePrediction(rows,rows.length-1);
const db=learnPatterns(rows);
const type=p.feature.type,pat=db[type]||{n:0,up:0,down:0};
const n=pat.up+pat.down;
const patternBias=n>=8?(pat.up-pat.down)/n:0;
const combined=p.score*.65+patternBias*.35;
const signal=combined>.22?'UP':combined<-.22?'DOWN':'NO SIGNAL';
return {signal,score:+combined.toFixed(3),confidence:+(Math.abs(combined)*100).toFixed(1),
regime:p.regime,pattern:type,patternSamples:pat.n,reason:signal==='NO SIGNAL'?'মডেলগুলোর ঐকমত্য বা নমুনা যথেষ্ট নয়':'পরীক্ষাযোগ্য পর্যবেক্ষণ; নিশ্চিত পূর্বাভাস নয়'};
}

function resolveOutcomes(){
const rows=R.closed;
for(const p of R.predictions){
if(p.resolved)continue;
const next=rows.find(c=>c.time===p.expiry);
if(!next)continue;
const actual=next.close>p.entry?'UP':next.close<p.entry?'DOWN':'DRAW';
p.actual=actual;p.resolved=true;p.correct=p.direction===actual;
if(actual==='DRAW')R.session.draw++;
else if(p.direction===actual)R.session.win++;
else R.session.loss++;
}
}

function runAnalysis(){
buildCandles();
const rows=R.closed;
const m=metrics(rows);
const wf=walkForward(rows);
const patterns=learnPatterns(rows);
const live=livePrediction(rows);
resolveOutcomes();
const quoteAge=R.quoteAge.slice().sort((a,b)=>a-b);
const median=quoteAge.length?quoteAge[Math.floor(quoteAge.length/2)]:null;
const p95=quoteAge.length?quoteAge[Math.floor((quoteAge.length-1)*.95)]:null;
const poll=R.pollIntervals.length?R.pollIntervals.reduce((a,b)=>a+b,0)/R.pollIntervals.length:null;
const gaps=R.candles.slice(1).filter((c,i)=>c.time-R.candles[i].time>60000).length;
const sufficient=R.ticks.length>=100&&rows.length>=30;
const report={
diagnostic:'MIZAN BEHAVIOUR INTELLIGENCE V7.0',
version:VERSION,pair:R.pair,source:R.source,storeSource:R.storeSource,
runtimeMs:now()-R.start,observations:R.observations,
uniqueQuotes:R.ticks.length,duplicates:R.duplicates,invalid:R.invalid,
outOfOrder:R.outOfOrder,lateQuotes:R.late,errors:R.errors,
quoteAgeMedianMs:median,quoteAgeP95Ms:p95,avgEventIntervalMs:poll,
candlesTotal:R.candles.length,liveClosedCandles:rows.length,
partialCandles:R.candles.filter(c=>!c.full).length,gaps,
metrics:m,patterns,regime:m.regime,walkForward:wf,
livePrediction:live,session:R.session,
predictionHistory:R.predictions.slice(-100),
dataSufficiency:sufficient?'SUFFICIENT FOR INITIAL TEST':'INSUFFICIENT DATA',
limitations:['Browser-visible data only','Not broker server algorithm','Polling is not guaranteed to capture every server tick','Historical validation is not live profitability']
};
R.report=report;
store.set('REPORT',report);
render(report);
return report;
}

function scan(){
if(!R.running)return;
try{
const d=findData();
if(!d){R.errors.push('QUOTE SOURCE NOT FOUND');if(R.errors.length>30)R.errors.shift();return}
if(R.pair!=='UNKNOWN'&&R.pair!==d.pair){
R.pair=d.pair;R.ticks=[];R.seen.clear();R.candles=[];R.closed=[];
R.predictions=[];R.start=now();R.lastEvent=0;R.lastPrice=null;
}else R.pair=d.pair;
R.source=d.source||'UNKNOWN';
R.storeSource=d.storeSource;
if(d.quote){
R.observations++;
if(R.lastScan)R.pollIntervals.push(now()-R.lastScan);
R.lastScan=now();
addTick(d.quote);
}
if(d.history){
const arr=[...(d.history.initial||[]),...(d.history.history||[])];
if(arr.length&&!R.historyLoaded){
R.historyLoaded=arr.length;
}
}
}catch(e){R.errors.push(String(e).slice(0,180));if(R.errors.length>30)R.errors.shift()}
}

function recordPrediction(){
buildCandles();
const rows=R.closed;
if(rows.length<12)return;
const p=livePrediction(rows);
if(p.signal==='NO SIGNAL')return;
const last=rows.at(-1);
if(R.predictions.some(x=>x.time===last.time))return;
R.predictions.push({time:last.time,expiry:last.time+60000,
entry:last.close,direction:p.signal,confidence:p.confidence,resolved:false});
if(R.predictions.length>1000)R.predictions.shift();
}

function esc(s){return safe(s,200).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function render(r){
if(!$('body'))return;
const m=r.metrics,w=r.walkForward,l=r.livePrediction;
$('pair').textContent=r.pair;
$('state').textContent=r.dataSufficiency;
$('candles').textContent=r.liveClosedCandles;
$('quotes').textContent=r.uniqueQuotes;
$('bias').textContent=l.signal;
$('regime').textContent=r.regime;
$('wf').textContent=w.status+' / '+(w.accuracy??'—')+'%';
$('wr').textContent=r.session.win+'W / '+r.session.loss+'L / '+r.session.draw+'D';
$('data').textContent='Obs '+r.observations+' · Dup '+r.duplicates+' · Gap '+r.gaps;
$('details').textContent=
'Data: '+r.dataSufficiency+'\n'+
'Source: '+r.source+' / '+r.storeSource+'\n'+
'Runtime: '+Math.round(r.runtimeMs/1000)+'s\n'+
'Unique quotes: '+r.uniqueQuotes+'\n'+
'Observations: '+r.observations+'\n'+
'Duplicates: '+r.duplicates+'\n'+
'Invalid: '+r.invalid+'\nOut of order: '+r.outOfOrder+'\nLate: '+r.lateQuotes+
'\nCandles: '+r.liveClosedCandles+' closed / '+r.partialCandles+' partial'+
'\nGaps: '+r.gaps+'\nRegime: '+r.regime+
'\nUp/Down/Doji: '+m.up+'/'+m.down+'/'+m.doji+
'\nReversal pairs: '+m.reversals+'/'+m.alternations+
'\nPatterns: '+JSON.stringify(r.patterns)+
'\nWalk Forward: '+w.status+' n='+w.count+' accuracy='+w.accuracy+' baseline='+w.baseline+
'\nPrediction: '+l.signal+' confidence='+l.confidence+
'\nReason: '+l.reason+
'\nSession: '+JSON.stringify(r.session)+
'\nErrors: '+JSON.stringify(r.errors)+
'\nLimitations: '+r.limitations.join('; ');
}

const panel=document.createElement('div');
panel.id=ID;
panel.style.cssText='position:fixed;z-index:2147483647;top:65px;left:5px;width:min(340px,94vw);max-height:82vh;overflow:auto;background:rgba(9,18,31,.94);color:#e8f1ff;border:1px solid #3b526c;border-radius:12px;box-shadow:0 8px 30px #0008;font:12px Arial,sans-serif;padding:10px;backdrop-filter:blur(12px)';
panel.innerHTML=`
<div id="${ID}-head" style="display:flex;justify-content:space-between;align-items:center;gap:8px;cursor:move">
<b style="font-size:14px">MIZAN BI V7.0</b>
<div><button id="${ID}-min">—</button> <button id="${ID}-close">×</button></div></div>
<div id="${ID}-body">
<div style="margin:8px 0;padding:8px;background:#17283b;border-radius:8px">
<div>PAIR: <b id="${ID}-pair">—</b></div>
<div>DATA: <span id="${ID}-state">COLLECTING</span></div>
<div>LIVE CLOSED: <b id="${ID}-candles">0</b> · QUOTES: <b id="${ID}-quotes">0</b></div>
<div>BIAS: <b id="${ID}-bias">NO SIGNAL</b> · REGIME: <b id="${ID}-regime">—</b></div>
<div>WALK FORWARD: <b id="${ID}-wf">—</b></div>
<div>LIVE OUTCOME: <b id="${ID}-wr">0W / 0L / 0D</b></div>
<div id="${ID}-data" style="margin-top:4px;color:#9db6d1">—</div>
</div>
<div style="display:flex;flex-wrap:wrap;gap:5px">
<button id="${ID}-analyse">ANALYSE NOW</button>
<button id="${ID}-copy">COPY REPORT</button>
<button id="${ID}-reset">RESET PAIR</button>
<button id="${ID}-export">EXPORT JSON</button>
</div>
<pre id="${ID}-details" style="white-space:pre-wrap;overflow-wrap:anywhere;background:#101d2b;padding:8px;border-radius:7px;max-height:260px;overflow:auto">Collecting visible quote data...</pre>
<div style="color:#9bb0c5;font-size:10px">READ ONLY · No orders · No guaranteed prediction</div>
</div>`;
document.body.appendChild(panel);

let minimized=false;
$( 'min').onclick=()=>{
minimized=!minimized;
$('body').style.display=minimized?'none':'block';
};
$('close').onclick=()=>{stop();panel.remove()};
$('analyse').onclick=()=>{const r=runAnalysis();recordPrediction();render(r)};
$('copy').onclick=()=>{
const r=runAnalysis();
const txt=JSON.stringify(r,null,2);
if(navigator.clipboard?.writeText)navigator.clipboard.writeText(txt).then(()=>alert('Report copied')).catch(()=>fallbackCopy(txt));
else fallbackCopy(txt);
};
function fallbackCopy(t){
const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();
try{document.execCommand('copy');alert('Report copied')}catch{alert('Copy failed')}
a.remove();
}
$('reset').onclick=()=>{
if(!confirm('এই Pair-এর V7.0 session data reset করবেন?'))return;
R.ticks=[];R.seen.clear();R.candles=[];R.closed=[];R.predictions=[];
R.observations=0;R.duplicates=0;R.invalid=0;R.outOfOrder=0;R.late=0;
R.errors=[];R.start=now();R.lastEvent=0;R.session={win:0,loss:0,draw:0};
R.report=null;alert('Pair session reset');
};
$('export').onclick=()=>{
const r=runAnalysis();
const blob=new Blob([JSON.stringify(r,null,2)],{type:'application/json'});
const url=URL.createObjectURL(blob),a=document.createElement('a');
a.href=url;a.download='MIZAN_V70_'+R.pair+'.json';a.click();
setTimeout(()=>URL.revokeObjectURL(url),1500);
};

let drag=null;
$( 'head').addEventListener('pointerdown',e=>{
if(e.target.tagName==='BUTTON')return;
drag={x:e.clientX-panel.offsetLeft,y:e.clientY-panel.offsetTop};
panel.setPointerCapture?.(e.pointerId);
});
$( 'head').addEventListener('pointermove',e=>{
if(!drag)return;
panel.style.left=clamp(e.clientX-drag.x,0,innerWidth-panel.offsetWidth)+'px';
panel.style.top=clamp(e.clientY-drag.y,0,innerHeight-45)+'px';
});
$( 'head').addEventListener('pointerup',()=>drag=null);
$( 'head').addEventListener('pointercancel',()=>drag=null);

let scanTimer=setInterval(scan,SCAN_MS);
let analysisTimer=setInterval(()=>{
if(!R.running)return;
recordPrediction();
runAnalysis();
},5000);

function stop(){
R.running=false;
clearInterval(scanTimer);
clearInterval(analysisTimer);
window.__MIZAN_V70__=null;
}
window.__MIZAN_V70__={version:VERSION,report:()=>runAnalysis(),stop, state:R};
scan();
runAnalysis();
})();
