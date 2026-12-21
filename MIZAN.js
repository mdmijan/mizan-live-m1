javascript:(()=>{
'use strict';

const ID='mizan-server-v153';
document.getElementById(ID)?.remove();

const VERSION='1.5.3';
const PREFIX='MIZAN_SERVER_V153_';
const GLOBAL_KEY=PREFIX+'GLOBAL';
const LIVE_KEY=PREFIX+'LIVE_SESSION';
const MAX_LOG=700;
const MAX_TICKS=2000;
const MAX_SAMPLES=1800;
const MODEL_WINDOW=140;
const MIN_CANDLES=60;
const MIN_BIN_TESTS=30;
const MODEL_NAMES=['pattern2','pattern3','momentum','alternate','regime'];

const S={
running:true,pair:'UNKNOWN',store:false,eventDriven:false,
ws:0,msg:0,fetch:0,xhr:0,
points:0,closedCandles:0,lastPrice:null,lastTime:null,
lastInterval:null,lastSpeed:null,lastAcceleration:null,
ticks:[],candles:[],analysis:null,logs:[],
socketUrls:[],resources:[],profiles:{},global:null,
lastQuoteKey:'',lastSignature:'',lastPredictionTarget:null,
unsubscribe:null,subscribedStore:null,
scanQueued:false,timer:null,uiTimer:null,resourceTimer:null,
dataStatus:'WAITING',gapCount:0,gapUntil:0,
historyReset:false,
live:null
};

const NativeWS=window.WebSocket;
const NativeFetch=window.fetch;
const NativeOpen=XMLHttpRequest.prototype.open;
const NativeSend=XMLHttpRequest.prototype.send;

const now=()=>new Date().toISOString();
const safe=(v,n=180)=>String(v??'').slice(0,n);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const pct=v=>Number.isFinite(v)?v.toFixed(2)+'%':'--';

function log(type,data){
if(!S.running)return;
S.logs.push({time:now(),type,data});
if(S.logs.length>MAX_LOG)S.logs.shift();
}

function blankModelStats(){
const o={};
for(const n of MODEL_NAMES)o[n]={correct:0,wrong:0};
return o;
}

function blankProfile(pair){
return {
pair,version:VERSION,seeded:false,lastClosedTime:null,
samples:[],models:blankModelStats(),
correct:0,wrong:0,lastPrediction:null,lastResult:null,
regime:'INITIAL',lastRegime:'',modelEpoch:1,processed:0
};
}

function blankGlobal(){
return {version:VERSION,samples:[],models:blankModelStats(),correct:0,wrong:0};
}

function blankLive(){
return {
started:now(),win:0,loss:0,draw:0,
pending:[],settled:[],pairs:{},
streak:0,maxWinStreak:0,maxLossStreak:0,
lastResult:null
};
}

function loadJSON(key,fallback){
try{
const x=JSON.parse(localStorage.getItem(key)||'null');
return x&&typeof x==='object'?x:fallback;
}catch(e){return fallback;}
}

function saveJSON(key,value){
try{localStorage.setItem(key,JSON.stringify(value));}
catch(e){log('STORAGE ERROR',safe(e));}
}

function loadMemory(){
S.global=loadJSON(GLOBAL_KEY,blankGlobal());
if(!Array.isArray(S.global.samples))S.global.samples=[];
if(!S.global.models)S.global.models=blankModelStats();
for(const n of MODEL_NAMES){
if(!S.global.models[n])S.global.models[n]={correct:0,wrong:0};
}
S.live=loadJSON(LIVE_KEY,blankLive());
if(!Array.isArray(S.live.pending))S.live.pending=[];
if(!Array.isArray(S.live.settled))S.live.settled=[];
if(!S.live.pairs)S.live.pairs={};
}

function profileFor(pair){
const key=PREFIX+'PAIR_'+encodeURIComponent(pair);
if(!S.profiles[pair]){
const p=loadJSON(key,blankProfile(pair));
if(!Array.isArray(p.samples))p.samples=[];
if(!p.models)p.models=blankModelStats();
for(const n of MODEL_NAMES){
if(!p.models[n])p.models[n]={correct:0,wrong:0};
}
if(!Number.isFinite(p.correct))p.correct=0;
if(!Number.isFinite(p.wrong))p.wrong=0;
S.profiles[pair]=p;
}
return S.profiles[pair];
}

function saveProfile(p){
saveJSON(PREFIX+'PAIR_'+encodeURIComponent(p.pair),p);
saveJSON(GLOBAL_KEY,S.global);
saveJSON(LIVE_KEY,S.live);
}

function cleanUrl(u){
try{
const x=new URL(u,location.href);
return x.origin+x.pathname;
}catch(e){return safe(u,200);}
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
const found=allowedData(JSON.parse(data));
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
this.__mizan153={method:safe(method),url:cleanUrl(url),start:Date.now()};
return NativeOpen.call(this,method,url,...rest);
}

function sendHook(...args){
const info=this.__mizan153;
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
if(!c)map.set(minute,{t:minute,o:p.v,h:p.v,l:p.v,c:p.v,n:1});
else{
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
const closed=activeMinute===null?candles.slice(0,-1):candles.filter(c=>c.t<activeMinute);
return {points:all,candles,closed,activeMinute};
}

function direction(c){
if(c.c>c.o)return 'G';
if(c.c<c.o)return 'R';
return 'D';
}

function validRecords(candles){
const out=[];
for(const c of candles){
const prev=out[out.length-1];
const gap=!prev||c.t-prev.t>90;
out.push({
t:c.t,dir:direction(c),candle:c,
reliable:c.n>=2,gapBefore:gap||c.n<2
});
}
return out;
}

function segmentBefore(records,end){
let start=0;
for(let i=end-1;i>=0;i--){
if(records[i].gapBefore){start=i;break;}
}
return records.slice(start,end);
}

function countNext(seq,keyLength,windowSize){
const counts={G:0,R:0};
if(seq.length<=keyLength)return counts;
const key=seq.slice(-keyLength).join('');
const start=Math.max(keyLength,seq.length-windowSize);
for(let i=start;i<seq.length;i++){
if(seq.slice(i-keyLength,i).join('')===key&&
(seq[i]==='G'||seq[i]==='R'))counts[seq[i]]++;
}
return counts;
}

function probabilityPrediction(counts,prior=2){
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
const a=seq.slice(-n).filter(x=>x==='G'||x==='R');
const g=a.filter(x=>x==='G').length;
const r=a.filter(x=>x==='R').length;
if(!a.length||g===r)return null;
return {
direction:g>r?'G':'R',
confidence:Math.max(g,r)/a.length*100,
samples:a.length
};
}

function modelPredictions(seq){
const out={};
if(seq.length<30)return out;

const p2=probabilityPrediction(countNext(seq,2,MODEL_WINDOW));
if(p2)out.pattern2=p2;
const p3=probabilityPrediction(countNext(seq,3,MODEL_WINDOW));
if(p3)out.pattern3=p3;

const m=majority(seq,5);
if(m)out.momentum={...m,confidence:50+(m.confidence-50)*.8};

const last=seq.slice(-9).filter(x=>x==='G'||x==='R');
let changes=0;
for(let i=1;i<last.length;i++)if(last[i]!==last[i-1])changes++;
const altRate=last.length>1?changes/(last.length-1):0;

if(last.length>=5){
if(altRate>=.70){
out.alternate={
direction:last[last.length-1]==='G'?'R':'G',
confidence:50+(altRate-.5)*70,samples:last.length-1
};
}else if(m){
out.alternate={...m,confidence:50+Math.abs(altRate-.5)*40};
}
}

const recent=seq.slice(-20).filter(x=>x==='G'||x==='R');
if(recent.length>=10){
const g=recent.filter(x=>x==='G').length/recent.length;
if(g>=.60||g<=.40){
out.regime={
direction:g>=.60?'G':'R',
confidence:50+Math.abs(g-.5)*90,samples:recent.length
};
}else if(m){
out.regime={...m,confidence:50+Math.abs(g-.5)*50};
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
const weight=clamp(reliability,.30,.80)*
clamp(.70+m.confidence/300,.75,1.05);
if(m.direction==='G')g+=weight;
else r+=weight;
total+=weight;
votes.push({
name,direction:m.direction,
confidence:+m.confidence.toFixed(1),
reliability:+(reliability*100).toFixed(1),
weight:+weight.toFixed(3)
});
}
if(!total)return null;
const share=Math.max(g,r)/total;
const dir=g>=r?'G':'R';
return {
direction:dir,
rawConfidence:+(share*100).toFixed(2),
agreement:+(share*100).toFixed(2),
votes:votes.filter(v=>v.direction===dir).length,
modelCount:votes.length,models:votes,
modelPredictions:models,
pattern:seq.slice(-3).join(''),
greenWeight:+g.toFixed(3),redWeight:+r.toFixed(3)
};
}

function fallbackPrediction(seq){
const m=majority(seq,Math.min(9,seq.length));
if(!m)return null;
return {
direction:m.direction,
rawConfidence:+m.confidence.toFixed(2),
agreement:+m.confidence.toFixed(2),
votes:0,modelCount:0,models:[],
modelPredictions:{},pattern:seq.slice(-3).join(''),
greenWeight:0,redWeight:0,
fallback:true,fallbackSamples:m.samples
};
}

function addSample(target,sample){
target.samples.push(sample);
if(target.samples.length>MAX_SAMPLES)target.samples.shift();
}

function addGlobalSample(sample){
S.global.samples.push(sample);
if(S.global.samples.length>MAX_SAMPLES)S.global.samples.shift();
const same=S.global.samples.filter(x=>x.pair===sample.pair);
if(same.length>220){
const remove=same.length-220;
let removed=0;
S.global.samples=S.global.samples.filter(x=>{
if(x.pair===sample.pair&&removed<remove){removed++;return false;}
return true;
});
}
}

function calibration(target,raw){
if(!target||!Array.isArray(target.samples))return null;
const near=target.samples.filter(s=>Number.isFinite(s.raw)&&Math.abs(s.raw-raw)<=4);
if(near.length<MIN_BIN_TESTS)return null;
const correct=near.filter(s=>s.correct).length;
const prior=15;
const value=(correct+raw/100*prior)/(near.length+prior)*100;
return {
value:+value.toFixed(2),samples:near.length,
accuracy:+(correct/near.length*100).toFixed(2)
};
}

function calibratedConfidence(raw,p,global){
const pc=calibration(p,raw);
const gc=calibration(global,raw);
let value=0,source='NOT READY';
if(pc&&gc){value=pc.value*.65+gc.value*.35;source='PAIR + GLOBAL';}
else if(pc){value=pc.value;source='PAIR';}
else if(gc){value=gc.value;source='GLOBAL';}
return {value:+value.toFixed(2),source,pair:pc,global:gc,ready:!!(pc||gc)};
}

function updateModelStats(target,predictions,actual){
if(!target.models)target.models=blankModelStats();
for(const name of Object.keys(predictions||{})){
const m=predictions[name];
if(!target.models[name])target.models[name]={correct:0,wrong:0};
if(m.direction===actual)target.models[name].correct++;
else target.models[name].wrong++;
}
}

function recordOutcome(p,global,pred,actual,time,regime){
if(actual!=='G'&&actual!=='R')return;
const correct=pred.direction===actual;
const sample={
raw:pred.rawConfidence,correct,pair:p.pair,time,
regime:regime||'UNKNOWN',
direction:pred.direction,actual
};
addSample(p,sample);
addGlobalSample(sample);
if(correct){p.correct++;global.correct++;}
else{p.wrong++;global.wrong++;}
p.lastResult={predicted:pred.direction,actual,correct,time};
updateModelStats(p,pred.modelPredictions,actual);
updateModelStats(global,pred.modelPredictions,actual);
p.processed=(p.processed||0)+1;
log('LEARNING RESULT',{
pair:p.pair,predicted:pred.direction,actual,correct,targetTime:time
});
}

function livePair(pair){
if(!S.live.pairs[pair]){
S.live.pairs[pair]={
win:0,loss:0,draw:0,pending:0,
streak:0,maxWinStreak:0,maxLossStreak:0
};
}
return S.live.pairs[pair];
}

function liveWinRate(obj){
const n=(obj?.win||0)+(obj?.loss||0);
return n?obj.win/n*100:null;
}

function addLivePrediction(pair,pred){
const key=pair+'_'+pred.targetTime;
if(S.live.pending.some(x=>x.key===key)||
S.live.settled.some(x=>x.key===key))return;

const item={
key,pair,targetTime:pred.targetTime,
direction:pred.direction,
rawAgreement:pred.agreement,
calibratedConfidence:pred.calibratedConfidence,
created:now()
};
S.live.pending.push(item);
const pp=livePair(pair);
pp.pending++;
log('LIVE PREDICTION CREATED',item);
saveJSON(LIVE_KEY,S.live);
}

function settleLivePrediction(pair,time,actual){
const key=pair+'_'+time;
const index=S.live.pending.findIndex(x=>x.key===key);
if(index<0)return;

const pred=S.live.pending.splice(index,1)[0];
const correct=pred.direction===actual;
const pp=livePair(pair);
pp.pending=Math.max(0,pp.pending-1);

if(actual==='D'){
S.live.draw++;
pp.draw++;
S.live.streak=0;
pp.streak=0;
}else if(correct){
S.live.win++;
pp.win++;
S.live.streak=S.live.streak>=0?S.live.streak+1:1;
pp.streak=pp.streak>=0?pp.streak+1:1;
S.live.maxWinStreak=Math.max(S.live.maxWinStreak,S.live.streak);
pp.maxWinStreak=Math.max(pp.maxWinStreak,pp.streak);
}else{
S.live.loss++;
pp.loss++;
S.live.streak=S.live.streak<=0?S.live.streak-1:-1;
pp.streak=pp.streak<=0?pp.streak-1:-1;
S.live.maxLossStreak=Math.max(S.live.maxLossStreak,Math.abs(S.live.streak));
pp.maxLossStreak=Math.max(pp.maxLossStreak,Math.abs(pp.streak));
}

const result={
pair,targetTime:time,
predicted:pred.direction,actual,
result:actual==='D'?'DRAW':correct?'WIN':'LOSS',
liveWinRate:liveWinRate(S.live)
};
S.live.lastResult=result;
S.live.settled.push({...pred,...result,settled:now()});
if(S.live.settled.length>500)S.live.settled.shift();

log('LIVE RESULT',result);
saveJSON(LIVE_KEY,S.live);
}

function getRegime(seq){
const a=seq.filter(x=>x==='G'||x==='R');
if(a.length<40)return 'INSUFFICIENT DATA';
const split=a.length-20;
const old=a.slice(Math.max(0,split-20),split);
const recent=a.slice(split);
if(old.length<15||recent.length<15)return 'INSUFFICIENT DATA';
function metrics(x){
const green=x.filter(v=>v==='G').length/x.length;
let alt=0;
for(let i=1;i<x.length;i++)if(x[i]!==x[i-1])alt++;
return {green,alt:x.length>1?alt/(x.length-1):0};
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
if(records.length<MIN_CANDLES)return;
let trained=0;
for(let i=40;i<records.length;i++){
if(!records[i].reliable||records[i].gapBefore)continue;
const prefixRecords=segmentBefore(records,i);
if(prefixRecords.length<40)continue;
if(prefixRecords.some(x=>!x.reliable))continue;
const seq=prefixRecords.map(x=>x.dir);
const pred=predictEnsemble(seq,p,global);
if(!pred)continue;
const actual=records[i].dir;
if(actual!=='G'&&actual!=='R')continue;
recordOutcome(p,global,pred,actual,records[i].t,getRegime(seq));
trained++;
}
p.seeded=true;
p.lastClosedTime=records.length?records[records.length-1].t:null;
log('WALK FORWARD SEED',{
pair:p.pair,trained,
pairSamples:p.samples.length,
globalSamples:global.samples.length
});
saveProfile(p);
}

function processNewCandles(records,p,global){
if(!records.length)return;

if(p.seeded&&p.lastClosedTime!==null&&
records[records.length-1].t<p.lastClosedTime){
S.historyReset=true;
S.dataStatus='HISTORY RESET';
log('HISTORY RESET BLOCKED',{
pair:p.pair,last:p.lastClosedTime,
current:records[records.length-1].t
});
return;
}

if(!p.seeded){
seedHistory(records,p,global);
return;
}

const newItems=records.filter(x=>p.lastClosedTime===null||x.t>p.lastClosedTime);
if(!newItems.length)return;

for(const item of newItems){
const index=records.findIndex(x=>x.t===item.t);
if(index<0)continue;

/* LIVE RESULT: only settle the exact target minute */
settleLivePrediction(p.pair,item.t,item.dir);

const prefixRecords=segmentBefore(records,index);
if(prefixRecords.length>=40&&item.reliable&&!item.gapBefore&&
prefixRecords.every(x=>x.reliable)){
const seq=prefixRecords.map(x=>x.dir);
const pred=predictEnsemble(seq,p,global);
if(pred)recordOutcome(p,global,pred,item.dir,item.t,getRegime(seq));
}
p.lastClosedTime=item.t;
}
saveProfile(p);
}

function tickAnalysis(ticks){
const a=ticks.slice(-MAX_TICKS);
let up=0,down=0,flat=0,reversals=0,totalMove=0,maxMove=0;
const intervals=[],speeds=[];
let previousDirection=0,previousSpeed=null,lastAcceleration=null;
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

function candleAnalysis(records,p,global,activeMinute){
const regime=getRegime(records.slice(-50).map(x=>x.dir));
if(regime!=='INSUFFICIENT DATA'&&regime!==p.lastRegime){
if(p.lastRegime){
p.modelEpoch++;
log('REGIME CHANGE',{pair:p.pair,old:p.lastRegime,new:regime,epoch:p.modelEpoch});
}
p.lastRegime=regime;
}
p.regime=regime;

let predictionView=null;
const prefixRecords=segmentBefore(records,records.length);
const seq=prefixRecords.map(x=>x.dir);
const enoughData=seq.length>=MIN_CANDLES;
const reliableContext=prefixRecords.every(x=>x.reliable);

if(seq.length>=5&&reliableContext&&activeMinute!==null){
let pred=predictEnsemble(seq,p,global);
if(!pred)pred=fallbackPrediction(seq);

if(pred){
const cal=calibratedConfidence(pred.rawConfidence,p,global);
let confidenceLabel='LOW CONFIDENCE';
if(!enoughData)confidenceLabel='LOW DATA';
else if(cal.ready&&cal.value>=80)confidenceLabel='HIGH CONFIDENCE';
else if(cal.ready&&cal.value>=70)confidenceLabel='MODERATE CONFIDENCE';

predictionView={
...pred,modelPredictions:undefined,
targetTime:activeMinute,
calibratedConfidence:cal.value,
calibrationSource:cal.source,
pairCalibration:cal.pair,
globalCalibration:cal.global,
pairTests:p.samples.length,
globalTests:global.samples.length,
pairAccuracy:p.samples.length?+(p.correct/p.samples.length*100).toFixed(2):null,
status:confidenceLabel,
confidenceLabel,
ready:enoughData&&cal.ready&&cal.value>=70,
reason:!enoughData?'SHORT HISTORY':
!cal.ready?'CALIBRATION NOT READY':
cal.value<70?'LOW CALIBRATED CONFIDENCE':'READY',
predictionType:pred.fallback?'FALLBACK':'ENSEMBLE'
};
}
}

return {
sample:records.length,
green:records.filter(x=>x.dir==='G').length,
red:records.filter(x=>x.dir==='R').length,
doji:records.filter(x=>x.dir==='D').length,
latestSequence:records.slice(-20).map(x=>x.dir).join(''),
prediction:predictionView,regime,modelEpoch:p.modelEpoch,
pairTests:p.samples.length,globalTests:global.samples.length,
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
S.lastPredictionTarget=null;
S.lastTime=null;
S.lastPrice=null;
S.lastInterval=null;
S.lastSpeed=null;
S.lastAcceleration=null;
S.ticks=[];
S.historyReset=false;
S.dataStatus='PAIR CHANGED';
log('PAIR CHANGE',pair);
}

const p=profileFor(S.pair);
const q=st?.quotes?.quoteBySymbol?.[S.pair];
const data=makeCandles(graph,q);
S.points=data.points.length;
S.closedCandles=data.closed.length;
S.candles=data.closed;

if(!data.points.length){
S.dataStatus='NO PRICE DATA';
updateUI();
return;
}

const records=validRecords(data.closed);
if(S.historyReset&&records.length&&records[records.length-1].t>=p.lastClosedTime){
S.historyReset=false;
S.dataStatus='DATA RECOVERED';
}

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
S.gapUntil=Date.now()+10000;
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

if(Date.now()>S.gapUntil&&!S.historyReset&&S.dataStatus==='TICK GAP')S.dataStatus='DATA OK';

const signature=[
S.pair,records.length,
records[records.length-1]?.t,
records[records.length-1]?.dir,
data.activeMinute,p.samples.length,
S.global.samples.length
].join('|');

if(signature!==S.lastSignature){
S.lastSignature=signature;
S.analysis={
candle:candleAnalysis(records,p,S.global,data.activeMinute),
tick:tickAnalysis(S.ticks)
};
const prediction=S.analysis.candle.prediction;
if(prediction&&prediction.targetTime!==S.lastPredictionTarget){
S.lastPredictionTarget=prediction.targetTime;
p.lastPrediction={
targetTime:prediction.targetTime,
direction:prediction.direction,
rawAgreement:prediction.agreement,
calibratedConfidence:prediction.calibratedConfidence,
confidenceLabel:prediction.confidenceLabel
};
addLivePrediction(S.pair,prediction);
log('NEW CANDLE PREDICTION',{
pair:S.pair,targetTime:prediction.targetTime,
direction:prediction.direction,
rawAgreement:prediction.agreement,
calibratedConfidence:prediction.calibratedConfidence,
confidenceLabel:prediction.confidenceLabel
});
saveProfile(p);
}
log('INTELLIGENCE UPDATE',{
pair:S.pair,status:S.dataStatus,
historyPoints:S.points,
closedCandles:S.closedCandles,prediction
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
S.resources=urls.slice(-80);
}catch(e){}
}

loadMemory();

const panel=document.createElement('div');
panel.id=ID;
panel.innerHTML=`
<div id="mh">
<b>MIZAN INTELLIGENCE <small>V1.5.3</small></b>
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

<div class="livebox">
<div class="livehead">LIVE PERFORMANCE</div>
<div class="livebig"><span id="liveRate">--</span><small>LIVE WIN RATE</small></div>
<div class="livegrid">
<div><small>LIVE WIN</small><b id="liveWin">0</b></div>
<div><small>LIVE LOSS</small><b id="liveLoss">0</b></div>
<div><small>LIVE DRAW</small><b id="liveDraw">0</b></div>
<div><small>LIVE PENDING</small><b id="livePending">0</b></div>
</div>
<div class="line"><span>LIVE STREAK</span><b id="liveStreak">0</b></div>
<div class="line"><span>MAX WIN / LOSS STREAK</span><b id="liveMax">0 / 0</b></div>
<div class="line"><span>PAIR LIVE WIN RATE</span><b id="pairLiveRate">--</b></div>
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
<div class="line"><span>RAW AGREEMENT</span><b id="raw">--</b></div>
<div class="line"><span>CALIBRATED ACCURACY</span><b id="confidence">--</b></div>
<div class="line"><span>CONFIDENCE STATUS</span><b id="confidenceStatus">--</b></div>
<div class="line"><span>MODEL VOTES</span><b id="votes">--</b></div>
<div class="line"><span>TARGET CANDLE</span><b id="target">--</b></div>
<div class="line"><span>PREDICTION</span><b id="prediction">WAITING</b></div>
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
<button id="resetLive">RESET LIVE</button>
</div>
<div class="note">Live W/L is separate from historical learning · Read-only</div>
</div>`;

const style=document.createElement('style');
style.textContent=`
#${ID}{
position:fixed;z-index:2147483647;top:65px;left:7px;
width:310px;max-width:92vw;max-height:78vh;overflow:auto;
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
#${ID} .section{color:#83b9ed;font-weight:bold;font-size:10px;margin-top:10px}
#${ID} .livebox{
background:rgba(36,75,67,.28);border:1px solid #4e8d79;
border-radius:9px;padding:8px;margin:8px 0
}
#${ID} .livehead{font-size:10px;font-weight:bold;color:#7fe3bc}
#${ID} .livebig{display:flex;align-items:center;justify-content:space-between;padding:7px 2px}
#${ID} .livebig span{font-size:27px;font-weight:bold;color:#7fffc1}
#${ID} .livebig small{font-size:9px;color:#a8cbbb}
#${ID} .livegrid{display:grid;grid-template-columns:1fr 1fr;gap:5px}
#${ID} .livegrid div{background:#ffffff0d;padding:6px;border-radius:6px}
#${ID} .livegrid small{display:block;font-size:9px;color:#9eb2c9}
#${ID} .livegrid b{display:block;font-size:15px;color:#7fe3bc;margin-top:3px}
#${ID} .buttons{display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-top:10px}
#${ID} button{
background:#29445e;color:white;border:1px solid #57738e;
border-radius:6px;padding:8px 2px;font-size:9px
}
#${ID} .note{text-align:center;color:#91a4b9;font-size:9px;margin-top:8px}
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
if(S.running)scan();
};

$('clear').onclick=()=>{
S.logs=[];
log('LOG CLEARED','User cleared logs');
};

$('resetLive').onclick=()=>{
if(!confirm('Reset LIVE WIN RATE, W/L, streak and pending predictions?'))return;
S.live=blankLive();
saveJSON(LIVE_KEY,S.live);
S.lastPredictionTarget=null;
log('LIVE SESSION RESET','User reset live statistics');
updateUI();
};

function report(){
const p=S.profiles[S.pair]||null;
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
resources:S.resources,historyReset:S.historyReset
},
liveSession:S.live,
currentPairLive:S.live.pairs[S.pair]||null,
pairProfile:p,globalProfile:S.global,
candleAnalysis:S.analysis?.candle,
tickAnalysis:S.analysis?.tick,
closedCandleHistory:S.candles.slice(-200),
recentTicks:S.ticks.slice(-800),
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
const live=S.live;
const pair=livePair(S.pair);
const rate=liveWinRate(live);
const pairRate=liveWinRate(pair);

$('pair').textContent=S.pair;
$('points').textContent=S.points;
$('candles').textContent=S.closedCandles;
$('ws').textContent=S.ws+' / '+S.msg;
$('net').textContent=S.fetch+' / '+S.xhr;

$('liveRate').textContent=rate===null?'--':pct(rate);
$('liveWin').textContent=live.win;
$('liveLoss').textContent=live.loss;
$('liveDraw').textContent=live.draw;
$('livePending').textContent=live.pending.length;
$('liveStreak').textContent=live.streak>0?'WIN +'+live.streak:
live.streak<0?'LOSS '+Math.abs(live.streak):'0';
$('liveMax').textContent=live.maxWinStreak+' / '+live.maxLossStreak;
$('pairLiveRate').textContent=pairRate===null?'--':pct(pairRate);

$('price').textContent=S.lastPrice??'--';
$('interval').textContent=S.lastInterval===null?'--':S.lastInterval+' s';
$('speed').textContent=t?.averageSpeed==null?'--':t.averageSpeed.toExponential(3);
$('accel').textContent=S.lastAcceleration==null?'--':S.lastAcceleration.toExponential(3);
$('ticks').textContent=t?t.up+' / '+t.down+' / '+t.flat:'--';
$('reversals').textContent=t?t.reversals:'--';
$('regime').textContent=a?.regime||'--';
$('epoch').textContent=a?.modelEpoch??'--';
$('pattern').textContent=p?.pattern||'--';
$('raw').textContent=p?p.agreement+'%':'--';
$('confidence').textContent=p&&p.calibrationSource!=='NOT READY'?
pct(p.calibratedConfidence):p?'NOT CALIBRATED':'--';
$('confidenceStatus').textContent=p?p.confidenceLabel:'WAITING FOR DATA';
$('votes').textContent=p?p.votes+'/'+p.modelCount:'--';
$('target').textContent=p?.targetTime!==undefined?
new Date(p.targetTime*1000).toLocaleTimeString():'--';
$('prediction').textContent=p?
(p.direction==='G'?'GREEN':'RED')+' · '+p.status:'WAITING FOR DATA';
$('pairAccuracy').textContent=a?.pairAccuracy==null?'--':a.pairAccuracy+'%';
$('globalAccuracy').textContent=a?.globalAccuracy==null?'--':a.globalAccuracy+'%';
$('tests').textContent=p?p.pairTests+' / '+p.globalTests:'--';
$('calibration').textContent=p?p.calibrationSource:'--';
$('dataStatus').textContent=S.dataStatus;
$('source').textContent=S.eventDriven?'EVENT + POLLING':'POLLING FALLBACK';
}

log('ANALYZER STARTED',{
version:VERSION,page:location.hostname,
mode:'READ ONLY',
learning:'WALK FORWARD',
prediction:'MANDATORY GREEN OR RED',
liveStats:'SEPARATE LIVE W/L'
});

scan();
scanResources();
S.timer=setInterval(scan,1000);
S.uiTimer=setInterval(updateUI,1000);
S.resourceTimer=setInterval(scanResources,10000);
updateUI();

})();
