javascript:(()=>{
'use strict';

const ID='mizan-behaviour-v71';
document.getElementById(ID)?.remove();
window.__MIZAN_V71__?.stop?.();

const VERSION='7.1';
const PREFIX='MIZAN_BI_V71_';
const MAX_TICKS=12000;
const MAX_CANDLES=3000;
const SCAN_MS=500;
const MIN_WF=30;
const MIN_LIVE=12;
const $=id=>document.getElementById(ID+'-'+id);
const now=()=>Date.now();
const num=v=>v!==null&&v!==undefined&&v!==''&&Number.isFinite(Number(v))?Number(v):null;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const pct=(a,b)=>b?+(100*a/b).toFixed(2):null;
const safe=(v,n=160)=>String(v??'').slice(0,n);

const R={
running:true,start:now(),pair:'UNKNOWN',
source:'',storeSource:'',
ticks:[],seen:new Set(),candles:[],closed:[],
historyCandles:[],liveCandles:[],
observations:0,duplicates:0,invalid:0,
outOfOrder:0,late:0,errors:[],
lastEvent:0,lastPrice:null,lastQuoteTime:0,
predictions:[],session:{win:0,loss:0,draw:0},
lastScan:0,scanIntervals:[],eventIntervals:[],
quoteAges:[],current:null,report:null,
historyLoaded:0,historySource:'',
candidateCount:0,selectedCandidate:'',
staleScans:0,sourceChanges:0,
lastSignature:'',lastHistorySignature:'',
dataStatus:'SEARCHING'
};

function addError(e){
R.errors.push(safe(e,180));
if(R.errors.length>30)R.errors.shift();
}

function walk(root,visit,max=12000){
const stack=[root],seen=new WeakSet();
let count=0;
while(stack.length&&count<max){
const o=stack.pop();
if(!o||typeof o!=='object'||seen.has(o))continue;
seen.add(o);count++;
try{visit(o)}catch{}
if(Array.isArray(o)){
for(let i=0;i<Math.min(o.length,2000);i++){
if(o[i]&&typeof o[i]==='object')stack.push(o[i]);
}
}else{
let keys=[];
try{keys=Object.keys(o).slice(0,120)}catch{}
for(const k of keys){
if(['parent','return','alternate','stateNode','__proto__','_owner'].includes(k))continue;
try{
const v=o[k];
if(v&&typeof v==='object')stack.push(v);
}catch{}
}
}
}
}

function pairName(v){
return typeof v==='string'&&/^[A-Z0-9]{3,24}_otc$/i.test(v)?v:null;
}

function eventTime(v){
let t=num(v);
if(t===null)return null;
if(t<1e11)t*=1000;
if(t<1e12||t>now()+60000)return null;
return t;
}

function readQuote(o){
if(!o||typeof o!=='object')return null;
const p=num(o.price??o.value??o.rate??o.close??o.quote??o.last);
const t=eventTime(o.time??o.timestamp??o.t??o.date??o.updatedAt);
if(p===null||p<=0||t===null)return null;
return {time:t,price:p};
}

function getActivePair(root){
let pair=null;
walk(root,o=>{
if(pair)return;
for(const k of ['symbol','activeSymbol','currentSymbol','asset','currentAsset','pair','selectedSymbol']){
const p=pairName(o[k]);
if(p){pair=p;return}
}
},7000);
return pair;
}

function collectCandidates(root){
const found=[];
const seenMaps=new WeakSet();
function addMap(map,source){
if(!map||typeof map!=='object'||seenMaps.has(map))return;
seenMaps.add(map);
let keys=[];
try{keys=Object.keys(map).filter(k=>pairName(k))}catch{}
if(!keys.length)return;
for(const pair of keys.slice(0,150)){
const q=readQuote(map[pair]);
if(!q)continue;
found.push({map,pair,quote:q,source,signature:q.time+'|'+q.price});
}
}
walk(root,o=>{
if(o.quoteBySymbol&&typeof o.quoteBySymbol==='object')
addMap(o.quoteBySymbol,'quoteBySymbol');
if(o.quotes&&typeof o.quotes==='object')
addMap(o.quotes,'quotes');
},10000);

const fibers=[];
walk(root,o=>{
try{
for(const k of Object.keys(o)){
if(k.startsWith('__reactFiber$')||k.startsWith('__reactContainer$'))
if(o[k])fibers.push(o[k]);
}
}catch{}
},3500);

for(const fiber of fibers){
let f=fiber,depth=0;
while(f&&depth++<80){
let h=f.memoizedState,guard=0;
while(h&&guard++<120){
const s=h.memoizedState;
if(s&&typeof s==='object'){
walk(s,o=>{
if(o.quoteBySymbol&&typeof o.quoteBySymbol==='object')
addMap(o.quoteBySymbol,'HOOK quoteBySymbol');
if(o.quotes&&typeof o.quotes==='object')
addMap(o.quotes,'HOOK quotes');
},1800);
}
h=h.next;
}
f=f.return;
}
}
return found;
}

function pointTime(o){
if(Array.isArray(o))return eventTime(o[0]);
return eventTime(o?.time??o?.timestamp??o?.t??o?.date??o?.x);
}

function pointPrice(o){
if(Array.isArray(o))return num(o[1]);
return num(o?.price??o?.value??o?.rate??o?.close??o?.y);
}

function parseHistoryPoint(o){
const t=pointTime(o);
if(t===null)return null;
if(Array.isArray(o)){
const p=pointPrice(o);
return p!==null&&p>0?{kind:'tick',time:t,price:p}:null;
}
const open=num(o.open??o.o);
const high=num(o.high??o.h);
const low=num(o.low??o.l);
const close=num(o.close??o.c);
if(open!==null&&high!==null&&low!==null&&close!==null&&
open>0&&high>0&&low>0&&close>0&&
high>=Math.max(open,close)&&low<=Math.min(open,close)){
return {kind:'candle',time:Math.floor(t/60000)*60000,open,high,low,close,ticks:num(o.ticks??o.volume)??0,origin:'HISTORICAL'};
}
const p=pointPrice(o);
return p!==null&&p>0?{kind:'tick',time:t,price:p}:null;
}

function makeCandlesFromPoints(points){
if(!Array.isArray(points)||points.length<2)return [];
const parsed=[];
for(const p of points){
const x=parseHistoryPoint(p);
if(x)parsed.push(x);
}
if(!parsed.length)return [];
const direct=parsed.filter(x=>x.kind==='candle');
const ticks=parsed.filter(x=>x.kind==='tick');
const map=new Map();

for(const c of direct){
const old=map.get(c.time);
if(!old)map.set(c.time,{...c});
else{
old.high=Math.max(old.high,c.high);
old.low=Math.min(old.low,c.low);
old.close=c.close;
old.ticks+=c.ticks;
}
}
for(const t of ticks){
const tm=Math.floor(t.time/60000)*60000;
let c=map.get(tm);
if(!c){
c={time:tm,open:t.price,high:t.price,low:t.price,close:t.price,ticks:0,origin:'HISTORICAL'};
map.set(tm,c);
}else{
c.high=Math.max(c.high,t.price);
c.low=Math.min(c.low,t.price);
c.close=t.price;
}
c.ticks++;
}
return [...map.values()].sort((a,b)=>a.time-b.time);
}

function extractHistory(root){
let best=null,bestScore=0;
const visited=new WeakSet();
function consider(arr,source){
if(!Array.isArray(arr)||arr.length<10||visited.has(arr))return;
visited.add(arr);
const rows=makeCandlesFromPoints(arr);
if(!rows.length)return;
const score=Math.min(arr.length,5000)+Math.min(rows.length,3000)*3;
if(score>bestScore){
bestScore=score;
best={rows,source,rawCount:arr.length};
}
}
walk(root,o=>{
consider(o.historyPoints,'historyPoints');
consider(o.initialPoints,'initialPoints');
consider(o.plot?.initialPoints,'plot.initialPoints');
},12000);

const fibers=[];
walk(root,o=>{
try{
for(const k of Object.keys(o)){
if(k.startsWith('__reactFiber$')||k.startsWith('__reactContainer$'))
if(o[k])fibers.push(o[k]);
}
}catch{}
},3500);
for(const fiber of fibers){
let f=fiber,depth=0;
while(f&&depth++<80){
let h=f.memoizedState,guard=0;
while(h&&guard++<120){
const s=h.memoizedState;
if(s&&typeof s==='object'){
walk(s,o=>{
consider(o.historyPoints,'HOOK historyPoints');
consider(o.initialPoints,'HOOK initialPoints');
consider(o.plot?.initialPoints,'HOOK plot.initialPoints');
},2000);
}
h=h.next;
}
f=f.return;
}
}
return best;
}

function findData(){
const root=document.querySelector('#graph')||document.body;
const active=getActivePair(root);
const candidates=collectCandidates(root);
R.candidateCount=candidates.length;
if(!candidates.length)return null;

const target=active||R.pair;
const ranked=candidates.map(c=>{
const age=now()-c.quote.time;
const pairMatch=target!=='UNKNOWN'&&c.pair===target?1:0;
const fresh=age>=-1000&&age<=5000?1:0;
const ageScore=clamp(1-Math.max(0,age)/30000,0,1);
const change=c.signature!==R.lastSignature?1:0;
const score=pairMatch*100+fresh*30+ageScore*20+change*8;
return {...c,age,score,pairMatch,fresh};
}).sort((a,b)=>b.score-a.score);

let chosen=ranked[0];
if(active){
const exact=ranked.find(x=>x.pair===active);
if(exact)chosen=exact;
}
const history=extractHistory(root);
return {
pair:chosen.pair,quote:chosen.quote,
source:chosen.source,storeSource:'VALIDATED CANDIDATE SCAN',
history,candidates:ranked.length,
candidateScore:+chosen.score.toFixed(2),
quoteAge:chosen.age
};
}

function resetPair(pair){
R.pair=pair;
R.ticks=[];R.seen.clear();
R.candles=[];R.closed=[];
R.historyCandles=[];R.liveCandles=[];
R.predictions=[];
R.observations=0;R.duplicates=0;
R.invalid=0;R.outOfOrder=0;R.late=0;
R.errors=[];R.lastEvent=0;R.lastPrice=null;
R.lastQuoteTime=0;R.lastSignature='';
R.quoteAges=[];R.eventIntervals=[];
R.scanIntervals=[];R.start=now();
R.session={win:0,loss:0,draw:0};
R.historyLoaded=0;R.historySource='';
R.lastHistorySignature='';
R.dataStatus='PAIR RESET';
}

function addTick(q){
if(!q||!q.time||!q.price){R.invalid++;return false}
const sig=q.time+'|'+q.price;
if(R.seen.has(sig)){R.duplicates++;return false}
R.seen.add(sig);
if(R.seen.size>MAX_TICKS*2)
R.seen.delete(R.seen.values().next().value);

if(R.lastEvent&&q.time<R.lastEvent)R.outOfOrder++;
if(R.lastEvent&&q.time<R.lastEvent-3000)R.late++;
if(R.lastEvent&&q.time>R.lastEvent)
R.eventIntervals.push(q.time-R.lastEvent);
if(R.eventIntervals.length>1000)R.eventIntervals.shift();

R.lastEvent=Math.max(R.lastEvent,q.time);
R.ticks.push(q);
if(R.ticks.length>MAX_TICKS)R.ticks.shift();
R.lastPrice=q.price;
R.lastQuoteTime=q.time;
R.lastSignature=sig;
R.quoteAges.push(now()-q.time);
if(R.quoteAges.length>1000)R.quoteAges.shift();
return true;
}

function buildLiveCandles(){
const ticks=R.ticks.slice().sort((a,b)=>a.time-b.time);
const map=new Map();
for(const t of ticks){
const tm=Math.floor(t.time/60000)*60000;
let c=map.get(tm);
if(!c){
c={time:tm,open:t.price,high:t.price,low:t.price,close:t.price,ticks:0,changes:0,origin:'LIVE'};
map.set(tm,c);
}else{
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
R.liveCandles=rows.map(c=>{
const full=c.time>=firstFullMinute&&c.time<currentMinute;
return {...c,full,status:full?'CLOSED':'PARTIAL'};
});
}

function mergeCandles(){
const live=R.liveCandles;
const firstLive=live.length?live[0].time:Infinity;
const hist=R.historyCandles.filter(c=>c.time<firstLive);
const map=new Map();
for(const c of hist)map.set(c.time,{...c,full:true,status:'CLOSED'});
for(const c of live)map.set(c.time,{...c});
R.candles=[...map.values()].sort((a,b)=>a.time-b.time).slice(-MAX_CANDLES);
R.closed=R.candles.filter(c=>c.full);
R.current=live.find(c=>c.time===Math.floor(now()/60000)*60000)||null;
}

function buildCandles(){
buildLiveCandles();
mergeCandles();
}

function classify(c){
const range=Math.max(c.high-c.low,1e-12);
const body=Math.abs(c.close-c.open);
const upper=(c.high-Math.max(c.open,c.close))/range;
const lower=(Math.min(c.open,c.close)-c.low)/range;
const br=body/range;
const dir=Math.sign(c.close-c.open);
if(lower>.55&&lower>upper*1.35&&br<.45)return 'BULL_REJECTION';
if(upper>.55&&upper>lower*1.35&&br<.45)return 'BEAR_REJECTION';
if(br<.12)return 'DOJI';
if(dir>0&&br>.7)return 'STRONG_BULL';
if(dir<0&&br>.7)return 'STRONG_BEAR';
if(dir>0)return 'BULL';
if(dir<0)return 'BEAR';
return 'NEUTRAL';
}

function segmentRows(rows){
const segments=[];
let current=[];
for(const c of rows){
if(current.length&&c.time-current[current.length-1].time!==60000){
segments.push(current);current=[];
}
current.push(c);
}
if(current.length)segments.push(current);
return segments;
}

function regime(rows){
if(rows.length<12)return 'INSUFFICIENT';
const a=rows.slice(-12);
const dirs=a.map(c=>Math.sign(c.close-c.open));
let changes=0;
for(let i=1;i<dirs.length;i++)
if(dirs[i]&&dirs[i-1]&&dirs[i]!==dirs[i-1])changes++;
const ranges=a.map(c=>c.high-c.low);
const avg=ranges.reduce((x,y)=>x+y,0)/ranges.length;
const recent=ranges.slice(-4).reduce((x,y)=>x+y,0)/4;
const net=Math.abs(a.at(-1).close-a[0].open);
const total=ranges.reduce((x,y)=>x+y,0);
if(total&&net/total>.48)return 'TRENDING';
if(changes>=7)return 'ALTERNATING';
if(avg&&recent/avg>1.6)return 'HIGH VOLATILITY';
if(avg&&recent/avg<.45)return 'LOW VOLATILITY';
return 'RANGE';
}

function metrics(rows){
const out={count:rows.length,up:0,down:0,doji:0,
reversals:0,alternations:0,patterns:{},gaps:0,
largestGapMs:0,bullReject:{attempts:0,success:0},
bearReject:{attempts:0,success:0},segments:0};
for(let i=0;i<rows.length;i++){
const c=rows[i],dir=Math.sign(c.close-c.open);
const type=classify(c);
out.patterns[type]=(out.patterns[type]||0)+1;
if(dir>0)out.up++;else if(dir<0)out.down++;else out.doji++;
if(i){
const prev=rows[i-1],gap=c.time-prev.time;
if(gap!==60000){
out.gaps++;
out.largestGapMs=Math.max(out.largestGapMs,gap);
}else{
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
out.segments=segmentRows(rows).length;
out.reversalRate=pct(out.reversals,out.alternations);
out.directionalRate=pct(Math.max(out.up,out.down),out.up+out.down);
out.regime=regime(rows);
return out;
}

function feature(rows,i){
const c=rows[i];
const prev=rows.slice(Math.max(0,i-5),i);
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
return {
direction:value>.12?'UP':value<-.12?'DOWN':'NONE',
score:+value.toFixed(4),
confidence:+(Math.abs(value)*100).toFixed(1),
regime:regime(rows.slice(Math.max(0,i-11),i+1)),
feature:f
};
}

function walkForward(rows){
const results=[];
if(rows.length<MIN_WF+5)
return {status:'INSUFFICIENT DATA',count:0,accuracy:null,baseline:null,results};
for(let i=MIN_WF;i<rows.length-1;i++){
const train=rows.slice(0,i+1);
const p=makePrediction(train,train.length-1);
const next=rows[i+1];
const actual=next.close>next.open?'UP':next.close<next.open?'DOWN':'DRAW';
if(p.direction==='NONE')continue;
results.push({
time:next.time,predicted:p.direction,actual,
correct:p.direction===actual,
confidence:p.confidence
});
}
const wins=results.filter(x=>x.correct).length;
const nonDraw=results.filter(x=>x.actual!=='DRAW');
const up=nonDraw.filter(x=>x.actual==='UP').length;
const down=nonDraw.filter(x=>x.actual==='DOWN').length;
const baseline=nonDraw.length?Math.max(up,down)/nonDraw.length:null;
return {
status:results.length>=20?'TESTED':'SMALL SAMPLE',
count:results.length,wins,losses:results.length-wins,
accuracy:pct(wins,results.length),
baseline:baseline===null?null:+(baseline*100).toFixed(2),
results:results.slice(-100)
};
}

function learnPatterns(rows){
const db={};
for(let i=0;i<rows.length-1;i++){
if(rows[i+1].time-rows[i].time!==60000)continue;
const type=classify(rows[i]);
if(!db[type])db[type]={n:0,up:0,down:0,draw:0};
const d=Math.sign(rows[i+1].close-rows[i+1].open);
db[type].n++;
if(d>0)db[type].up++;
else if(d<0)db[type].down++;
else db[type].draw++;
}
return db;
}

function livePrediction(rows){
if(rows.length<MIN_LIVE)
return {signal:'NO SIGNAL',reason:'কমপক্ষে ১২টি পূর্ণ Candle প্রয়োজন'};
const p=makePrediction(rows,rows.length-1);
const db=learnPatterns(rows);
const type=p.feature.type;
const pat=db[type]||{n:0,up:0,down:0};
const n=pat.up+pat.down;
const patternBias=n>=8?(pat.up-pat.down)/n:0;
const combined=p.score*.65+patternBias*.35;
const signal=combined>.22?'UP':combined<-.22?'DOWN':'NO SIGNAL';
return {
signal,score:+combined.toFixed(3),
confidence:+(Math.abs(combined)*100).toFixed(1),
regime:p.regime,pattern:type,
patternSamples:pat.n,
reason:signal==='NO SIGNAL'?
'মডেলগুলোর ঐকমত্য বা নমুনা যথেষ্ট নয়':
'পরীক্ষাযোগ্য পর্যবেক্ষণ; নিশ্চিত পূর্বাভাস নয়'
};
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

function median(a){
if(!a.length)return null;
const x=a.slice().sort((p,q)=>p-q);
return x[Math.floor(x.length/2)];
}

function runAnalysis(){
buildCandles();
const rows=R.closed;
const m=metrics(rows);
const wf=walkForward(rows);
const patterns=learnPatterns(rows);
const live=livePrediction(rows);
resolveOutcomes();

const age=R.quoteAges;
const poll=R.scanIntervals;
const event=R.eventIntervals;
const currentAge=R.lastQuoteTime?now()-R.lastQuoteTime:null;
const segments=segmentRows(rows);
const latestSegment=segments.at(-1)||[];
const liveClosed=R.liveCandles.filter(c=>c.full);
const sufficient=R.ticks.length>=100&&liveClosed.length>=12;

let stale=currentAge===null||currentAge>5000;
R.dataStatus=stale?'STALE QUOTE':
R.ticks.length<2?'WAITING FOR PRICE CHANGE':'LIVE DATA';

const report={
diagnostic:'MIZAN BEHAVIOUR INTELLIGENCE V7.1',
version:VERSION,pair:R.pair,
source:R.source,storeSource:R.storeSource,
runtimeMs:now()-R.start,
candidateCount:R.candidateCount,
selectedCandidate:R.selectedCandidate,
observations:R.observations,
uniqueQuotes:R.ticks.length,duplicates:R.duplicates,
invalid:R.invalid,outOfOrder:R.outOfOrder,
lateQuotes:R.late,errors:R.errors,
quoteAgeCurrentMs:currentAge,
quoteAgeMedianMs:median(age),
quoteAgeP95Ms:age.length?+age.slice().sort((a,b)=>a-b)[Math.floor((age.length-1)*.95)]:null,
avgPollingIntervalMs:poll.length?+(poll.reduce((a,b)=>a+b,0)/poll.length).toFixed(2):null,
avgEventIntervalMs:event.length?+(event.reduce((a,b)=>a+b,0)/event.length).toFixed(2):null,
historySource:R.historySource,
historyRawPoints:R.historyLoaded,
historicalCandles:R.historyCandles.length,
liveCandlesTotal:R.liveCandles.length,
liveClosedCandles:liveClosed.length,
candlesTotal:R.candles.length,
closedCandles:rows.length,
partialCandles:R.liveCandles.filter(c=>!c.full).length,
segments:segments.length,
latestSegmentCandles:latestSegment.length,
gaps:m.gaps,metrics:m,patterns,
regime:m.regime,walkForward:wf,
livePrediction:live,session:R.session,
dataStatus:R.dataStatus,
dataSufficiency:sufficient?'SUFFICIENT FOR INITIAL TEST':'INSUFFICIENT DATA',
predictionHistory:R.predictions.slice(-100),
limitations:[
'শুধু ব্রাউজারে দৃশ্যমান ডেটা ব্যবহার করা হয়েছে',
'ব্রোকারের ব্যক্তিগত সার্ভার অ্যালগরিদম পড়া হয় না',
'৫০০ms polling প্রতিটি server tick ধরতে পারে না',
'Historical data format শনাক্ত না হলে বাদ দেওয়া হয়',
'Historical backtest ভবিষ্যৎ লাভের নিশ্চয়তা নয়',
'Quote event timestamp-এর নির্ভুলতা ব্রাউজার থেকে স্বাধীনভাবে যাচাই করা যায় না'
]
};
R.report=report;
render(report);
return report;
}

function scan(){
if(!R.running)return;
try{
const d=findData();
if(!d){
R.staleScans++;
R.dataStatus='QUOTE SOURCE NOT FOUND';
return;
}
if(R.pair!=='UNKNOWN'&&R.pair!==d.pair)resetPair(d.pair);
else R.pair=d.pair;

if(R.source&&R.source!==d.source)R.sourceChanges++;
R.source=d.source||'UNKNOWN';
R.storeSource=d.storeSource;
R.candidateCount=d.candidates;
R.selectedCandidate=d.pair+' / '+d.source;

if(R.lastScan)R.scanIntervals.push(now()-R.lastScan);
R.lastScan=now();
if(R.scanIntervals.length>1000)R.scanIntervals.shift();

if(d.quote){
R.observations++;
const age=now()-d.quote.time;
if(age>5000)R.staleScans++;
const added=addTick(d.quote);
if(added)R.dataStatus='LIVE DATA';
else if(age>5000)R.dataStatus='STALE QUOTE';
}

if(d.history){
const signature=d.history.rows.length+'|'+
d.history.rows[0]?.time+'|'+
d.history.rows.at(-1)?.time;
if(signature!==R.lastHistorySignature){
R.historyCandles=d.history.rows;
R.historyLoaded=d.history.rawCount;
R.historySource=d.history.source;
R.lastHistorySignature=signature;
}
}
}catch(e){addError(e)}
}

function recordPrediction(){
buildCandles();
const rows=R.closed;
const liveClosed=R.liveCandles.filter(c=>c.full);
if(liveClosed.length<MIN_LIVE)return;
const p=livePrediction(rows);
if(p.signal==='NO SIGNAL')return;
const last=liveClosed.at(-1);
if(R.predictions.some(x=>x.time===last.time))return;
R.predictions.push({
time:last.time,expiry:last.time+60000,
entry:last.close,direction:p.signal,
confidence:p.confidence,resolved:false
});
if(R.predictions.length>1000)R.predictions.shift();
}

function render(r){
if(!$('body'))return;
const m=r.metrics,w=r.walkForward,l=r.livePrediction;
$('pair').textContent=r.pair;
$('state').textContent=r.dataStatus+' / '+r.dataSufficiency;
$('candles').textContent=r.liveClosedCandles;
$('quotes').textContent=r.uniqueQuotes;
$('bias').textContent=l.signal;
$('regime').textContent=r.regime;
$('wf').textContent=w.status+' / '+(w.accuracy??'—')+'%';
$('wr').textContent=r.session.win+'W / '+r.session.loss+'L / '+r.session.draw+'D';
$('data').textContent='Obs '+r.observations+' · Dup '+r.duplicates+' · Gap '+r.gaps;

$('details').textContent=
'DATA STATUS: '+r.dataStatus+'\n'+
'Pair: '+r.pair+'\n'+
'Source: '+r.source+' / '+r.storeSource+'\n'+
'Candidate count: '+r.candidateCount+'\n'+
'Selected: '+r.selectedCandidate+'\n'+
'Runtime: '+Math.round(r.runtimeMs/1000)+'s\n'+
'Unique quotes: '+r.uniqueQuotes+'\n'+
'Observations: '+r.observations+'\n'+
'Duplicates: '+r.duplicates+'\n'+
'Invalid: '+r.invalid+'\n'+
'Out of order: '+r.outOfOrder+'\n'+
'Late: '+r.lateQuotes+'\n'+
'Current quote age: '+r.quoteAgeCurrentMs+'ms\n'+
'Median/P95 age: '+r.quoteAgeMedianMs+'/'+r.quoteAgeP95Ms+'ms\n'+
'Polling interval: '+r.avgPollingIntervalMs+'ms\n'+
'Event interval: '+r.avgEventIntervalMs+'ms\n'+
'History source: '+r.historySource+'\n'+
'History points: '+r.historyRawPoints+'\n'+
'Historical candles: '+r.historicalCandles+'\n'+
'Live closed: '+r.liveClosedCandles+'\n'+
'All closed: '+r.closedCandles+'\n'+
'Partial: '+r.partialCandles+'\n'+
'Segments: '+r.segments+'\n'+
'Latest segment: '+r.latestSegmentCandles+'\n'+
'Gaps: '+r.gaps+'\n'+
'Up/Down/Doji: '+m.up+'/'+m.down+'/'+m.doji+'\n'+
'Reversal pairs: '+m.reversals+'/'+m.alternations+'\n'+
'Patterns: '+JSON.stringify(r.patterns)+'\n'+
'Walk Forward: '+w.status+' n='+w.count+
' accuracy='+w.accuracy+' baseline='+w.baseline+'\n'+
'Prediction: '+l.signal+' confidence='+l.confidence+'\n'+
'Reason: '+l.reason+'\n'+
'Session: '+JSON.stringify(r.session)+'\n'+
'Errors: '+JSON.stringify(r.errors)+'\n'+
'Limitations: '+r.limitations.join('; ');
}

const panel=document.createElement('div');
panel.id=ID;
panel.style.cssText='position:fixed;z-index:2147483647;top:65px;left:5px;width:min(360px,94vw);max-height:82vh;overflow:auto;background:rgba(9,18,31,.94);color:#e8f1ff;border:1px solid #3b526c;border-radius:12px;box-shadow:0 8px 30px #0008;font:12px Arial,sans-serif;padding:10px;backdrop-filter:blur(12px)';
panel.innerHTML=`
<div id="${ID}-head" style="display:flex;justify-content:space-between;align-items:center;gap:8px;cursor:move;touch-action:none">
<b style="font-size:14px">MIZAN BI V7.1</b>
<div><button id="${ID}-min">—</button> <button id="${ID}-close">×</button></div>
</div>
<div id="${ID}-body">
<div style="margin:8px 0;padding:8px;background:#17283b;border-radius:8px">
<div>PAIR: <b id="${ID}-pair">—</b></div>
<div>DATA: <span id="${ID}-state">SEARCHING</span></div>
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
<pre id="${ID}-details" style="white-space:pre-wrap;overflow-wrap:anywhere;background:#101d2b;padding:8px;border-radius:7px;max-height:300px;overflow:auto">Searching for valid quote source...</pre>
<div style="color:#9bb0c5;font-size:10px">READ ONLY · No orders · No guaranteed prediction</div>
</div>`;
document.body.appendChild(panel);

let minimized=false;
$('min').onclick=()=>{
minimized=!minimized;
$('body').style.display=minimized?'none':'block';
};
$('close').onclick=()=>{stop();panel.remove()};
$('analyse').onclick=()=>{
recordPrediction();
runAnalysis();
};
function fallbackCopy(t){
const a=document.createElement('textarea');
a.value=t;
a.style.position='fixed';
a.style.opacity='0';
document.body.appendChild(a);
a.select();
try{document.execCommand('copy');alert('Report copied')}
catch{alert('Copy failed')}
a.remove();
}
$('copy').onclick=()=>{
const r=runAnalysis();
const txt=JSON.stringify(r,null,2);
if(navigator.clipboard?.writeText)
navigator.clipboard.writeText(txt).then(()=>alert('Report copied')).catch(()=>fallbackCopy(txt));
else fallbackCopy(txt);
};
$('reset').onclick=()=>{
if(!confirm('এই Pair-এর V7.1 session data reset করবেন?'))return;
resetPair(R.pair);
R.historyCandles=[];
R.historyLoaded=0;
R.historySource='';
R.lastHistorySignature='';
runAnalysis();
alert('Pair session reset');
};
$('export').onclick=()=>{
const r=runAnalysis();
const blob=new Blob([JSON.stringify(r,null,2)],{type:'application/json'});
const url=URL.createObjectURL(blob);
const a=document.createElement('a');
a.href=url;
a.download='MIZAN_V71_'+R.pair+'.json';
a.click();
setTimeout(()=>URL.revokeObjectURL(url),1500);
};

let drag=null;
$('head').addEventListener('pointerdown',e=>{
if(e.target.tagName==='BUTTON')return;
drag={x:e.clientX-panel.offsetLeft,y:e.clientY-panel.offsetTop};
try{$('head').setPointerCapture(e.pointerId)}catch{}
});
$('head').addEventListener('pointermove',e=>{
if(!drag)return;
panel.style.left=clamp(e.clientX-drag.x,0,innerWidth-panel.offsetWidth)+'px';
panel.style.top=clamp(e.clientY-drag.y,0,innerHeight-45)+'px';
});
$('head').addEventListener('pointerup',()=>drag=null);
$('head').addEventListener('pointercancel',()=>drag=null);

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
if(window.__MIZAN_V71__)window.__MIZAN_V71__=null;
}

window.__MIZAN_V71__={
version:VERSION,
report:()=>runAnalysis(),
stop,
state:R
};

scan();
runAnalysis();
})();
