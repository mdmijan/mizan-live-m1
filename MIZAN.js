javascript:(()=>{
'use strict';

const ID='mizan-server-v15';
document.getElementById(ID)?.remove();

const VERSION='1.5';
const PREFIX='MIZAN_SERVER_V15_';
const GLOBAL_KEY=PREFIX+'GLOBAL';
const MAX_LOG=1000;
const MAX_TICKS=3000;
const MAX_SAMPLES=1500;
const MODEL_WINDOW=120;
const MIN_CANDLES=60;
const MIN_GLOBAL_TESTS=100;
const MIN_PAIR_TESTS=40;
const MIN_BIN_TESTS=25;

const MODEL_NAMES=['pattern2','pattern3','momentum','alternate','regime'];

const S={
running:true,pair:'UNKNOWN',store:false,eventDriven:false,
ws:0,msg:0,fetch:0,xhr:0,
points:0,closedCandles:0,goodPointCount:0,
lastPrice:null,lastTime:null,lastInterval:null,
lastSpeed:null,lastAcceleration:null,
ticks:[],candles:[],analysis:null,
logs:[],socketUrls:[],resources:[],
profiles:{},global:null,
lastQuoteKey:'',lastSignature:'',
unsubscribe:null,subscribedStore:null,
scanQueued:false,timer:null,uiTimer:null,resourceTimer:null,
dataStatus:'WAITING',gapCount:0
};

const NativeWS=window.WebSocket;
const NativeFetch=window.fetch;
const NativeOpen=XMLHttpRequest.prototype.open;
const NativeSend=XMLHttpRequest.prototype.send;

const now=()=>new Date().toISOString();
const safe=(v,n=150)=>String(v??'').slice(0,n);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

function log(type,data){
if(!S.running)return;
S.logs.push({time:now(),type,data});
if(S.logs.length>MAX_LOG)S.logs.shift();
}

function cleanUrl(u){
try{
const x=new URL(u,location.href);
return x.origin+x.pathname;
}catch(e){return safe(u,200);}
}

function blankModelStats(){
const o={};
for(const n of MODEL_NAMES)o[n]={correct:0,wrong:0};
return o;
}

function blankProfile(pair){
return {
pair,version:VERSION,seeded:false,
lastClosedTime:null,
samples:[],models:blankModelStats(),
correct:0,wrong:0,
lastPrediction:null,lastResult:null,
regime:'INITIAL',lastRegime:'',
modelEpoch:1
};
}

function loadJSON(key,fallback){
try{
const x=JSON.parse(localStorage.getItem(key)||'null');
return x&&typeof x==='object'?x:fallback;
}catch(e){return fallback;}
}

function saveJSON(key,value){
try{localStorage.setItem(key,JSON.stringify(value));}catch(e){
log('STORAGE ERROR',safe(e));
}
}

function loadMemory(){
S.global=loadJSON(GLOBAL_KEY,{
samples:[],models:blankModelStats(),correct:0,wrong:0
});
if(!Array.isArray(S.global.samples))S.global.samples=[];
if(!S.global.models)S.global.models=blankModelStats();
}

function profileFor(pair){
if(!S.profiles[pair]){
const p=loadJSON(PREFIX+'PAIR_'+pair,blankProfile(pair));
if(!p.models)p.models=blankModelStats();
if(!Array.isArray(p.samples))p.samples=[];
S.profiles[pair]=p;
}
return S.profiles[pair];
}

function saveProfile(p){
saveJSON(PREFIX+'PAIR_'+p.pair,p);
saveJSON(GLOBAL_KEY,S.global);
}

function allowedData(v){
const out={};
const keys=['price','value','rate','quote','symbol','asset','time','timestamp','volume','open','close','high','low'];
const blocked=/password|token|secret|auth|cookie|session|credential|account/i;
function walk(o,d){
if(!o||typeof o!=='object'||d>4)return;
for(const k of Object.keys(o).slice(0,80)){
if(blocked.test(k))continue;
const val=o[k];
if(keys.includes(k.toLowerCase())&&(typeof val==='string'||typeof val==='number'))out[k]=val;
else if(val&&typeof val==='object')walk(val,d+1);
if(Object.keys(out).length>=35)return;
}
}
walk(v,0);
return out;
}

function inspectMessage(data){
try{
if(typeof data!=='string'||data.length>200000)return;
const obj=JSON.parse(data);
const found=allowedData(obj);
if(Object.keys(found).length){
S.msg++;
log('WS DATA',found);
}
}catch(e){}
}

function observeSocket(ws,url){
S.ws++;
const u=cleanUrl(url);
if(!S.socketUrls.includes(u))S.socketUrls.push(u);
log('WS CONNECT',u);
ws.addEventListener('open',()=>log('WS OPEN',u));
ws.addEventListener('message',e=>inspectMessage(e.data));
ws.addEventListener('close',e=>log('WS CLOSE',{url:u,code:e.code}));
ws.addEventListener('error',()=>log('WS ERROR',u));
}

const WSProxy=new Proxy(NativeWS,{
construct(target,args){
const ws=Reflect.construct(target,args,target);
try{observeSocket(ws,args[0]);}catch(e){}
return ws;
}
});

try{window.WebSocket=WSProxy;}catch(e){}

async function fetchHook(...args){
const url=typeof args[0]==='string'?args[0]:args[0]?.url;
const start=Date.now();
try{
const r=await NativeFetch.apply(this,args);
S.fetch++;
log('FETCH',{url:cleanUrl(url),status:r.status,ms:Date.now()-start});
return r;
}catch(e){
log('FETCH ERROR',{url:cleanUrl(url),error:safe(e)});
throw e;
}
}

try{window.fetch=fetchHook;}catch(e){}

function openHook(method,url,...rest){
this.__mizan15={method:safe(method),url:cleanUrl(url),start:Date.now()};
return NativeOpen.call(this,method,url,...rest);
}

function sendHook(...args){
const info=this.__mizan15;
if(info){
this.addEventListener('loadend',()=>{
S.xhr++;
log('XHR',{method:info.method,url:info.url,status:this.status,ms:Date.now()-info.start});
},{once:true});
}
return NativeSend.apply(this,args);
}

try{
XMLHttpRequest.prototype.open=openHook;
XMLHttpRequest.prototype.send=sendHook;
}catch(e){}

function findStore(){
const root=document.querySelector('#graph');
if(!root)return null;
for(const el of [root,...root.querySelectorAll('*')]){
for(const k of Object.keys(el)){
if(!k.startsWith('__react'))continue;
for(let f=el[k];f;f=f.return){
if(f.memoizedProps?.symbol)S.pair=f.memoizedProps.symbol;
for(let h=f.memoizedState;h;h=h.next){
const v=h.memoizedState;
const candidate=v&&v[1]&&v[1][0];
if(candidate&&typeof candidate.getState==='function')return candidate;
if(v&&typeof v.getState==='function')return v;
}
}
}
}
return null;
}

function scheduleScan(){
if(!S.running||S.scanQueued)return;
S.scanQueued=true;
setTimeout(()=>{
S.scanQueued=false;
scan();
},120);
}

function attachStore(store){
if(!store||typeof store.subscribe!=='function'||S.subscribedStore===store)return;
try{
if(typeof S.unsubscribe==='function')S.unsubscribe();
const unsub=store.subscribe(()=>scheduleScan());
if(typeof unsub==='function'){
S.unsubscribe=unsub;
S.subscribedStore=store;
S.eventDriven=true;
log('STORE SUBSCRIBE','Event-driven updates enabled');
}
}catch(e){
S.eventDriven=false;
log('SUBSCRIBE ERROR',safe(e));
}
}

function getTime(v){
let n=Number(v);
if(!Number.isFinite(n))return null;
if(n>1e12)n/=1000;
return n;
}

function pointValue(p){
if(Array.isArray(p)){
const t=getTime(p[0]),v=Number(p[1]);
return t!==null&&Number.isFinite(v)?{t,v}:null;
}
if(!p||typeof p!=='object')return null;
const t=getTime(p.time??p.timestamp??p.date??p.x);
const v=Number(p.value??p.price??p.close??p.y);
return t!==null&&Number.isFinite(v)?{t,v}:null;
}

function makeCandles(graph,q){
let all=[];
const sources=[graph?.plot?.initialPoints,graph?.initialPoints,graph?.historyPoints];
for(const src of sources){
if(!Array.isArray(src))continue;
for(const p of src){
const z=pointValue(p);
if(z)all.push(z);
}
}
if(q){
const t=getTime(q.time),v=Number(q.price);
if(t!==null&&Number.isFinite(v))all.push({t,v});
}
const unique=new Map();
for(const p of all)unique.set(Math.round(p.t*1000)+'_'+p.v,p);
all=[...unique.values()].sort((a,b)=>a.t-b.t);

const map=new Map();
for(const p of all){
const minute=Math.floor(p.t/60)*60;
let c=map.get(minute);
if(!c){
map.set(minute,{t:minute,o:p.v,h:p.v,l:p.v,c:p.v,n:1});
}else{
c.h=Math.max(c.h,p.v);
c.l=Math.min(c.l,p.v);
c.c=p.v;
c.n++;
}
}

const candles=[...map.values()].sort((a,b)=>a.t-b.t);
const lastTime=all.length?all[all.length-1].t:null;
const quoteTime=q?getTime(q.time):null;
const activeTime=quoteTime??lastTime;
const activeMinute=activeTime===null?null:Math.floor(activeTime/60)*60;

const closed=activeMinute===null?
candles.slice(0,-1):
candles.filter(c=>c.t<activeMinute);

return {points:all,candles,closed,activeMinute};
}

function direction(c){
if(c.c>c.o)return 'G';
if(c.c<c.o)return 'R';
return 'D';
}

function validRecords(candles){
return candles.filter(c=>c.n>=2&&direction(c)!=='D')
.map(c=>({t:c.t,dir:direction(c),candle:c}));
}

function countNext(seq,keyLength,windowSize){
const counts={G:0,R:0};
const key=seq.slice(-keyLength).join('');
const start=Math.max(keyLength,seq.length-windowSize);
for(let i=start;i<seq.length;i++){
if(seq.slice(i-keyLength,i).join('')===key)counts[seq[i]]++;
}
return counts;
}

function probabilityPrediction(counts,prior=1){
const total=counts.G+counts.R;
if(!total)return null;
const g=(counts.G+prior)/(total+prior*2);
const r=(counts.R+prior)/(total+prior*2);
return {
direction:g>=r?'G':'R',
confidence:Math.max(g,r)*100,
samples:total
};
}

function majority(seq,n){
const a=seq.slice(-n);
const g=a.filter(x=>x==='G').length;
const r=a.filter(x=>x==='R').length;
if(!a.length||g===r)return null;
return {direction:g>r?'G':'R',confidence:Math.max(g,r)/a.length*100,samples:a.length};
}

function modelPredictions(seq){
const out={};
if(seq.length<30)return out;

const c2=countNext(seq,2,MODEL_WINDOW);
const p2=probabilityPrediction(c2,1);
if(p2)out.pattern2=p2;

const c3=countNext(seq,3,MODEL_WINDOW);
const p3=probabilityPrediction(c3,1);
if(p3)out.pattern3=p3;

const m=majority(seq,5);
if(m)out.momentum={...m,confidence:50+(m.confidence-50)*.8};

const last=seq.slice(-9);
let changes=0;
for(let i=1;i<last.length;i++)if(last[i]!==last[i-1])changes++;
const altRate=last.length>1?changes/(last.length-1):0;
if(last.length>=5){
if(altRate>=.65){
out.alternate={
direction:last[last.length-1]==='G'?'R':'G',
confidence:50+Math.abs(altRate-.5)*65,
samples:last.length-1
};
}else if(m){
out.alternate={...m,confidence:50+Math.abs(altRate-.5)*45};
}
}

const recent=seq.slice(-20);
if(recent.length>=10){
const g=recent.filter(x=>x==='G').length/recent.length;
if(g>=.60||g<=.40){
out.regime={
direction:g>=.60?'G':'R',
confidence:50+Math.abs(g-.5)*100,
samples:recent.length
};
}else if(m){
out.regime={...m,confidence:50+Math.abs(g-.5)*60};
}
}
return out;
}

function modelAccuracy(stats,name,globalStats){
const a=stats?.[name]||{correct:0,wrong:0};
const b=globalStats?.[name]||{correct:0,wrong:0};
const n=a.correct+a.wrong;
const gn=b.correct+b.wrong;
if(n>=20)return (a.correct+5)/(n+10);
if(gn>=40)return (b.correct+5)/(gn+10);
return .5;
}

function predictEnsemble(seq,p,global){
const models=modelPredictions(seq);
const names=Object.keys(models);
if(names.length<3)return null;

let g=0,r=0,total=0;
const votes=[];
for(const name of names){
const m=models[name];
const reliability=modelAccuracy(p.models,name,global.models);
const weight=clamp(reliability,.35,.75)*clamp(.65+m.confidence/250,.75,1.05);
if(m.direction==='G')g+=weight;
else r+=weight;
total+=weight;
votes.push({name,direction:m.direction,confidence:+m.confidence.toFixed(1),reliability:+(reliability*100).toFixed(1),weight:+weight.toFixed(3)});
}
if(!total)return null;
const share=Math.max(g,r)/total;
const dir=g>=r?'G':'R';
return {
direction:dir,
rawConfidence:+(50+(share-.5)*100).toFixed(2),
agreement:+(share*100).toFixed(2),
votes:votes.filter(v=>v.direction===dir).length,
modelCount:votes.length,
models:votes,
pattern:seq.slice(-3).join(''),
greenWeight:+g.toFixed(3),
redWeight:+r.toFixed(3)
};
}

function addSample(target,sample){
target.samples.push(sample);
if(target.samples.length>MAX_SAMPLES)target.samples.shift();
}

function calibration(target,raw){
if(!target||!Array.isArray(target.samples)||target.samples.length<MIN_BIN_TESTS)return null;
const near=target.samples.filter(s=>Math.abs(s.raw-raw)<=5);
if(near.length<MIN_BIN_TESTS)return null;
const correct=near.filter(s=>s.correct).length;
const prior=12;
const value=(correct+raw/100*prior)/(near.length+prior)*100;
return {value:+value.toFixed(2),samples:near.length,accuracy:+(correct/near.length*100).toFixed(2)};
}

function calibratedConfidence(raw,p,global){
const pc=calibration(p,raw);
const gc=calibration(global,raw);
let value=raw,source='RAW ONLY';
if(pc&&gc){
value=pc.value*.65+gc.value*.35;
source='PAIR + GLOBAL';
}else if(pc){
value=pc.value;
source='PAIR';
}else if(gc){
value=gc.value;
source='GLOBAL';
}
return {
value:+value.toFixed(2),
source,
pair:pc,
global:gc,
ready:!!(pc||gc)
};
}

function updateModelStats(target,predictions,actual){
for(const name of Object.keys(predictions)){
const m=predictions[name];
if(!target.models[name])target.models[name]={correct:0,wrong:0};
if(m.direction===actual)target.models[name].correct++;
else target.models[name].wrong++;
}
}

function recordOutcome(p,global,pred,actual,time,regime){
const correct=pred.direction===actual;
const sample={
raw:pred.rawConfidence,
correct,
pair:p.pair,
time,
regime:regime||'UNKNOWN'
};
addSample(p,sample);
addSample(global,sample);
if(correct){p.correct++;global.correct++;}
else{p.wrong++;global.wrong++;}
p.lastResult={predicted:pred.direction,actual,correct,time};
updateModelStats(p,pred.modelPredictions||{},actual);
log('PREDICTION RESULT',{
pair:p.pair,predicted:pred.direction,actual,correct,
rawConfidence:pred.rawConfidence,
calibratedConfidence:pred.calibratedConfidence,
targetTime:time
});
}

function getRegime(seq){
if(seq.length<40)return 'INSUFFICIENT DATA';
const split=seq.length-20;
const old=seq.slice(Math.max(0,split-20),split);
const recent=seq.slice(split);
if(old.length<15||recent.length<15)return 'INSUFFICIENT DATA';
function metrics(a){
const green=a.filter(x=>x==='G').length/a.length;
let alt=0;
for(let i=1;i<a.length;i++)if(a[i]!==a[i-1])alt++;
return {green,alt:a.length>1?alt/(a.length-1):0};
}
const x=metrics(old),y=metrics(recent);
const gd=y.green-x.green,ad=y.alt-x.alt;
if(gd>=.20)return 'GREEN SHIFT';
if(gd<=-.20)return 'RED SHIFT';
if(ad>=.25)return 'HIGH ALTERNATION';
if(ad<=-.25)return 'LOW ALTERNATION';
return 'STABLE';
}

function seedHistory(records,p,global){
if(p.seeded)return;
const seq=records.map(x=>x.dir);
for(let i=40;i<seq.length;i++){
const prefix=seq.slice(0,i);
const raw=predictEnsemble(prefix,p,global);
if(!raw)continue;
const models=modelPredictions(prefix);
raw.modelPredictions=models;
const actual=seq[i];
const regime=getRegime(prefix);
recordOutcome(p,global,raw,actual,records[i].t,regime);
}
p.seeded=true;
p.lastClosedTime=records.length?records[records.length-1].t:null;
log('HISTORICAL TRAINING',{
pair:p.pair,samples:p.samples.length,
correct:p.correct,wrong:p.wrong
});
saveProfile(p);
}

function processNewCandles(records,p,global){
if(!p.seeded){
seedHistory(records,p,global);
return;
}
let start=0;
if(p.lastClosedTime!==null){
start=records.findIndex(x=>x.t>p.lastClosedTime);
if(start<0)return;
}
const seq=records.map(x=>x.dir);
for(let i=start;i<records.length;i++){
if(i<40)continue;
const prefix=seq.slice(0,i);
const pred=predictEnsemble(prefix,p,global);
if(!pred)continue;
pred.modelPredictions=modelPredictions(prefix);
const regime=getRegime(prefix);
const cal=calibratedConfidence(pred.rawConfidence,p,global);
pred.calibratedConfidence=cal.value;
recordOutcome(p,global,pred,seq[i],records[i].t,regime);
}
p.lastClosedTime=records.length?records[records.length-1].t:p.lastClosedTime;
saveProfile(p);
}

function tickAnalysis(ticks){
const a=ticks.slice(-MAX_TICKS);
let up=0,down=0,flat=0,reversals=0,totalMove=0,maxMove=0;
let intervals=[],speeds=[],previousDirection=0,previousSpeed=null,lastAcceleration=null;
for(let i=1;i<a.length;i++){
const delta=a[i].price-a[i-1].price;
const dt=a[i].time-a[i-1].time;
const abs=Math.abs(delta);
totalMove+=abs;
maxMove=Math.max(maxMove,abs);
const d=delta>0?1:delta<0?-1:0;
if(d>0)up++;else if(d<0)down++;else flat++;
if(d!==0&&previousDirection!==0&&d!==previousDirection)reversals++;
if(d!==0)previousDirection=d;
if(dt>0&&dt<60){
intervals.push(dt);
const speed=delta/dt;
speeds.push(speed);
if(previousSpeed!==null)lastAcceleration=(speed-previousSpeed)/dt;
previousSpeed=speed;
}
}
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
return {
samples:a.length,up,down,flat,reversals,
averageAbsoluteMove:a.length>1?totalMove/(a.length-1):0,
maximumMove:maxMove,
averageInterval:avg(intervals),
minInterval:intervals.length?Math.min(...intervals):null,
maxInterval:intervals.length?Math.max(...intervals):null,
averageSpeed:avg(speeds),
lastSpeed:speeds.length?speeds[speeds.length-1]:null,
lastAcceleration
};
}

function candleAnalysis(records,p,global){
const seq=records.map(x=>x.dir);
const prediction=predictEnsemble(seq,p,global);
const regime=getRegime(seq);
if(regime!=='INSUFFICIENT DATA'&&regime!==p.lastRegime){
if(p.lastRegime){
p.modelEpoch++;
log('REGIME CHANGE',{pair:p.pair,old:p.lastRegime,new:regime,epoch:p.modelEpoch});
}
p.lastRegime=regime;
}
p.regime=regime;

let predictionView=null;
if(prediction){
const cal=calibratedConfidence(prediction.rawConfidence,p,global);
const total=p.samples.length;
const accuracy=total?(p.correct/total*100):null;
const globalN=global.samples.length;
const enough=records.length>=MIN_CANDLES&&
total>=MIN_PAIR_TESTS&&globalN>=MIN_GLOBAL_TESTS&&
prediction.modelCount>=4&&prediction.agreement>=70&&
cal.ready;

let status='NO TRADE';
if(enough&&cal.value>=80)status='STRONG SIGNAL';
else if(enough&&cal.value>=75)status='SIGNAL';
else if(enough&&cal.value>=70)status='WATCH';

predictionView={
...prediction,
calibratedConfidence:cal.value,
calibrationSource:cal.source,
pairCalibration:cal.pair,
globalCalibration:cal.global,
pairTests:total,
globalTests:globalN,
pairAccuracy:accuracy===null?null:+accuracy.toFixed(2),
status,
ready:enough
};
}
return {
sample:records.length,
green:seq.filter(x=>x==='G').length,
red:seq.filter(x=>x==='R').length,
latestSequence:seq.slice(-20).join(''),
prediction:predictionView,
regime,
modelEpoch:p.modelEpoch,
pairTests:p.samples.length,
globalTests:global.samples.length,
pairAccuracy:p.samples.length?+(p.correct/p.samples.length*100).toFixed(2):null,
globalAccuracy:global.samples.length?+(global.correct/global.samples.length*100).toFixed(2):null
};
}

function scan(){
if(!S.running)return;
try{
const store=findStore();
if(!store)return;
attachStore(store);
const st=store.getState();
const graph=st?.chartSettings?.chartById?.graph;
if(!graph)return;
S.store=true;

const pair=graph.symbol||S.pair;
if(pair&&pair!==S.pair){
S.pair=pair;
S.lastQuoteKey='';
S.lastSignature='';
S.lastTime=null;
S.lastPrice=null;
S.lastInterval=null;
S.lastSpeed=null;
S.lastAcceleration=null;
S.ticks=[];
S.goodPointCount=0;
S.dataStatus='PAIR CHANGED';
log('PAIR CHANGE',pair);
}

const p=profileFor(S.pair);
const q=st?.quotes?.quoteBySymbol?.[S.pair];
const data=makeCandles(graph,q);
S.points=data.points.length;

if(S.goodPointCount>100&&S.points<Math.max(30,S.goodPointCount*.5)){
S.dataStatus='RESET SUSPECT';
log('HISTORY RESET BLOCKED',{
pair:S.pair,previous:S.goodPointCount,current:S.points
});
updateUI();
return;
}

if(S.points>S.goodPointCount)S.goodPointCount=S.points;
S.dataStatus='DATA OK';

S.closedCandles=data.closed.length;
const records=validRecords(data.closed);
S.candles=data.closed;

if(q&&q.price!==undefined){
const key=String(q.time)+'_'+String(q.price);
if(key!==S.lastQuoteKey){
const tm=getTime(q.time),price=Number(q.price);
if(Number.isFinite(price)){
let interval=null,speed=null,acceleration=null;
if(S.lastTime!==null&&tm!==null){
interval=+(tm-S.lastTime).toFixed(4);
if(interval>0&&interval<60){
S.lastInterval=interval;
if(S.lastPrice!==null){
speed=(price-S.lastPrice)/interval;
if(S.lastSpeed!==null)acceleration=(speed-S.lastSpeed)/interval;
S.lastSpeed=speed;
}
}else if(interval>=3){
S.gapCount++;
S.dataStatus='TICK GAP';
log('TICK GAP',{seconds:interval,count:S.gapCount});
}
}
S.ticks.push({time:tm??Date.now()/1000,price,interval,speed,acceleration});
if(S.ticks.length>MAX_TICKS)S.ticks.shift();
S.lastPrice=price;
S.lastTime=tm;
S.lastAcceleration=acceleration;
log('PRICE TICK',{pair:S.pair,price,interval,speed,acceleration});
S.lastQuoteKey=key;
}
}
}

processNewCandles(records,p,S.global);

const signature=[
S.pair,data.points.length,records.length,
records[records.length-1]?.t,
records[records.length-1]?.dir,
S.lastQuoteKey,p.samples.length,S.global.samples.length
].join('|');

if(signature!==S.lastSignature){
S.lastSignature=signature;
S.analysis={
candle:candleAnalysis(records,p,S.global),
tick:tickAnalysis(S.ticks)
};
log('INTELLIGENCE UPDATE',{
pair:S.pair,status:S.dataStatus,
historyPoints:S.points,
closedCandles:S.closedCandles,
prediction:S.analysis.candle.prediction
});
}else if(S.analysis){
S.analysis.tick=tickAnalysis(S.ticks);
}
}catch(e){
log('SCAN ERROR',safe(e));
}
}

function scanResources(){
try{
const entries=performance.getEntriesByType('resource');
const urls=[];
for(const e of entries){
if(/wss?:|socket|quote|price|history|candle|market/i.test(e.name)){
const u=cleanUrl(e.name);
if(!urls.includes(u))urls.push(u);
}
}
S.resources=urls.slice(-100);
}catch(e){}
}

loadMemory();

const panel=document.createElement('div');
panel.id=ID;
panel.innerHTML=`
<div id="mh">
<b>MIZAN INTELLIGENCE <small>V1.5</small></b>
<span id="min">−</span><span id="close">×</span>
</div>
<div id="body">
<div class="line"><span>PAIR</span><b id="pair">--</b></div>
<div class="grid">
<div><small>HISTORY POINTS</small><b id="points">0</b></div>
<div><small>CLOSED CANDLES</small><b id="candles">0</b></div>
<div><small>WS / MSG</small><b id="ws">0 / 0</b></div>
<div><small>FETCH / XHR</small><b id="net">0 / 0</b></div>
</div>
<div class="section">LIVE PRICE BEHAVIOUR</div>
<div class="line"><span>PRICE</span><b id="price">--</b></div>
<div class="line"><span>TICK INTERVAL</span><b id="interval">--</b></div>
<div class="line"><span>AVERAGE SPEED</span><b id="speed">--</b></div>
<div class="line"><span>ACCELERATION</span><b id="accel">--</b></div>
<div class="line"><span>UP / DOWN / FLAT</span><b id="ticks">--</b></div>
<div class="line"><span>REVERSALS</span><b id="reversals">--</b></div>
<div class="section">BEHAVIOUR INTELLIGENCE</div>
<div class="line"><span>MARKET REGIME</span><b id="regime">--</b></div>
<div class="line"><span>MODEL EPOCH</span><b id="epoch">--</b></div>
<div class="line"><span>LAST PATTERN</span><b id="pattern">--</b></div>
<div class="line"><span>RAW CONFIDENCE</span><b id="raw">--</b></div>
<div class="line"><span>CALIBRATED CONF.</span><b id="confidence">--</b></div>
<div class="line"><span>MODEL AGREEMENT</span><b id="agreement">--</b></div>
<div class="line"><span>MODEL VOTES</span><b id="votes">--</b></div>
<div class="line"><span>PREDICTION</span><b id="prediction">--</b></div>
<div class="line"><span>PAIR ACCURACY</span><b id="pairAccuracy">--</b></div>
<div class="line"><span>GLOBAL ACCURACY</span><b id="globalAccuracy">--</b></div>
<div class="line"><span>PAIR / GLOBAL TESTS</span><b id="tests">--</b></div>
<div class="line"><span>CALIBRATION</span><b id="calibration">--</b></div>
<div class="line"><span>DATA STATUS</span><b id="dataStatus">--</b></div>
<div class="line"><span>STORE MODE</span><b id="source">--</b></div>
<div class="buttons">
<button id="copy">COPY REPORT</button>
<button id="pause">PAUSE</button>
<button id="clear">CLEAR LOG</button>
</div>
<div class="note">Self-learning · Pair + Global · Read-only</div>
</div>`;

const style=document.createElement('style');
style.textContent=`
#${ID}{
position:fixed;z-index:2147483647;top:65px;left:7px;
width:300px;max-width:92vw;max-height:82vh;overflow:auto;
background:rgba(10,19,30,.94);color:#eaf2ff;
border:1px solid #526b85;border-radius:12px;
box-shadow:0 5px 25px #0009;font:12px Arial,sans-serif;
backdrop-filter:blur(12px)
}
#${ID} #mh{
height:35px;padding:0 9px;display:flex;align-items:center;
gap:10px;background:#1b3047;touch-action:none;cursor:move;
position:sticky;top:0
}
#${ID} #mh b{font-size:11px;flex:1}
#${ID} #mh small{color:#7fe3bc}
#${ID} #mh span{font-size:20px;cursor:pointer;padding:0 4px}
#${ID} #body{padding:9px}
#${ID} .line{
display:flex;justify-content:space-between;gap:8px;
padding:5px 2px;border-bottom:1px solid #ffffff18
}
#${ID} .line span,#${ID} .grid small{color:#9eb2c9}
#${ID} .line b{color:#7fe3bc;text-align:right;overflow-wrap:anywhere}
#${ID} .grid{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:8px 0}
#${ID} .grid div{background:#ffffff0d;border-radius:7px;padding:7px}
#${ID} .grid small{display:block;font-size:9px}
#${ID} .grid b{font-size:16px;display:block;margin-top:3px}
#${ID} .section{color:#83b9ed;font-weight:bold;font-size:10px;margin-top:9px}
#${ID} .buttons{display:grid;grid-template-columns:1fr 1fr 1fr;gap:5px;margin-top:10px}
#${ID} button{
background:#29445e;color:white;border:1px solid #57738e;
border-radius:6px;padding:8px 2px;font-size:9px
}
#${ID} .note{text-align:center;color:#91a4b9;font-size:9px;margin-top:8px
}
`;

document.head.appendChild(style);
document.body.appendChild(panel);

const $=id=>panel.querySelector('#'+id);
let minimized=false,drag=null;

$('min').onclick=()=>{
minimized=!minimized;
$('body').style.display=minimized?'none':'block';
$('min').textContent=minimized?'+':'−';
};

function shutdown(){
S.running=false;
clearInterval(S.timer);
clearInterval(S.uiTimer);
clearInterval(S.resourceTimer);
try{if(typeof S.unsubscribe==='function')S.unsubscribe();}catch(e){}
try{if(window.WebSocket===WSProxy)window.WebSocket=NativeWS;}catch(e){}
try{if(window.fetch===fetchHook)window.fetch=NativeFetch;}catch(e){}
try{
if(XMLHttpRequest.prototype.open===openHook)XMLHttpRequest.prototype.open=NativeOpen;
if(XMLHttpRequest.prototype.send===sendHook)XMLHttpRequest.prototype.send=NativeSend;
}catch(e){}
panel.remove();
style.remove();
}

$('close').onclick=shutdown;

$('pause').onclick=()=>{
S.running=!S.running;
$('pause').textContent=S.running?'PAUSE':'RESUME';
};

$('clear').onclick=()=>{
S.logs=[];
log('LOG CLEARED','User cleared logs');
};

function report(){
return JSON.stringify({
app:'MIZAN SERVER BEHAVIOUR INTELLIGENCE',
version:VERSION,time:now(),pair:S.pair,
summary:{
storeFound:S.store,eventDriven:S.eventDriven,
historyPoints:S.points,closedCandles:S.closedCandles,
webSocketConnections:S.ws,webSocketMessages:S.msg,
fetchRequests:S.fetch,xhrRequests:S.xhr,
lastPrice:S.lastPrice,lastInterval:S.lastInterval,
dataStatus:S.dataStatus,gapCount:S.gapCount,
resources:S.resources
},
pairProfile:S.profiles[S.pair]||null,
globalProfile:S.global,
candleAnalysis:S.analysis?.candle,
tickAnalysis:S.analysis?.tick,
closedCandleHistory:S.candles.slice(-200),
recentTicks:S.ticks.slice(-1000),
logs:S.logs
},null,2);
}

$('copy').onclick=async()=>{
try{
await navigator.clipboard.writeText(report());
$('copy').textContent='COPIED ✓';
}catch(e){
const ta=document.createElement('textarea');
ta.value=report();
panel.appendChild(ta);
ta.select();
document.execCommand('copy');
ta.remove();
$('copy').textContent='COPIED ✓';
}
setTimeout(()=>$('copy').textContent='COPY REPORT',1500);
};

$('mh').addEventListener('pointerdown',e=>{
if(e.target.tagName==='SPAN')return;
drag={x:e.clientX-panel.offsetLeft,y:e.clientY-panel.offsetTop};
$('mh').setPointerCapture(e.pointerId);
});
$('mh').addEventListener('pointermove',e=>{
if(!drag)return;
panel.style.left=Math.max(0,Math.min(innerWidth-panel.offsetWidth,e.clientX-drag.x))+'px';
panel.style.top=Math.max(0,Math.min(innerHeight-35,e.clientY-drag.y))+'px';
});
$('mh').addEventListener('pointerup',()=>drag=null);
$('mh').addEventListener('pointercancel',()=>drag=null);

function updateUI(){
if(!panel.isConnected)return;
const a=S.analysis?.candle;
const t=S.analysis?.tick;
const p=a?.prediction;

$('pair').textContent=S.pair;
$('points').textContent=S.points;
$('candles').textContent=S.closedCandles;
$('ws').textContent=S.ws+' / '+S.msg;
$('net').textContent=S.fetch+' / '+S.xhr;
$('price').textContent=S.lastPrice??'--';
$('interval').textContent=S.lastInterval===null?'--':S.lastInterval+' s';
$('speed').textContent=t?.averageSpeed==null?'--':t.averageSpeed.toExponential(3);
$('accel').textContent=S.lastAcceleration==null?'--':S.lastAcceleration.toExponential(3);
$('ticks').textContent=t?t.up+' / '+t.down+' / '+t.flat:'--';
$('reversals').textContent=t?t.reversals:'--';
$('regime').textContent=a?.regime||'--';
$('epoch').textContent=a?.modelEpoch??'--';
$('pattern').textContent=p?.pattern||'--';
$('raw').textContent=p?p.rawConfidence+'%':'--';
$('confidence').textContent=p?p.calibratedConfidence+'%':'--';
$('agreement').textContent=p?p.agreement+'%':'--';
$('votes').textContent=p?p.votes+'/'+p.modelCount:'--';
$('prediction').textContent=p?
(p.direction==='G'?'GREEN':'RED')+' · '+p.status:'NO TRADE';
$('pairAccuracy').textContent=a?.pairAccuracy==null?'--':a.pairAccuracy+'%';
$('globalAccuracy').textContent=a?.globalAccuracy==null?'--':a.globalAccuracy+'%';
$('tests').textContent=p?p.pairTests+' / '+p.globalTests:'--';
$('calibration').textContent=p?p.calibrationSource:'--';
$('dataStatus').textContent=S.dataStatus;
$('source').textContent=S.eventDriven?'EVENT + POLLING':'POLLING FALLBACK';
}

log('ANALYZER STARTED',{
version:VERSION,page:location.hostname,mode:'READ ONLY',
calibration:'PAIR + GLOBAL'
});

scan();
scanResources();
S.timer=setInterval(scan,1000);
S.uiTimer=setInterval(updateUI,1000);
S.resourceTimer=setInterval(scanResources,10000);
updateUI();

})();
