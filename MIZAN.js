javascript:(()=>{
'use strict';

const ID='mizan-live-tick-v671';
document.getElementById(ID)?.remove();

const VERSION='6.7.1';
const MAX_TICKS=5000;
const MAX_CANDLES=500;
const MAX_SAMPLES=30;
const MAX_SEEN=10000;
const MAX_BUCKETS=1000;

const R={
version:VERSION,
status:'INITIALIZING',
pair:null,
source:'',
storeSource:'',
storeFound:false,
observations:0,
uniqueQuotes:0,
priceChanges:0,
duplicates:0,
invalidTimes:0,
fallbackTimes:0,
outOfOrder:0,
lateQuotes:0,
candles:[],
samples:[],
errors:[],
quality:0
};

let running=true;
let timer=null;
let uiTimer=null;
let lastStateScan=0;
let stateObjects=[];
let lastPrice=null;
let lastPair=null;
let lastSignature='';
let seen=new Set();
let seenQueue=[];
let tickLog=[];
let buckets=new Map();
let currentCandle=null;
let activeEventTime=0;

const P=document.createElement('div');
P.id=ID;
P.style.cssText='position:fixed;z-index:2147483647;top:55px;left:5px;width:345px;max-width:94vw;max-height:80vh;overflow:auto;background:rgba(8,15,26,.97);color:#eaf5ff;border:1px solid #38a9e8;border-radius:10px;padding:10px;font:12px Arial;box-shadow:0 4px 20px #0009';

P.innerHTML='<div id="m671head" style="font-size:14px;font-weight:bold;color:#55c8ff">MIZAN DATA INTEGRITY V6.7.1</div><div id="m671s" style="margin:8px 0;color:#ffe082">INITIALIZING...</div><pre id="m671o" style="white-space:pre-wrap;overflow-wrap:anywhere"></pre><button id="m671c">COPY REPORT</button> <button id="m671r">RESCAN</button> <button id="m671x">CLOSE</button>';

(document.body||document.documentElement).appendChild(P);

const S=P.querySelector('#m671s');
const O=P.querySelector('#m671o');

function err(e){
R.errors.push(String(e).slice(0,180));
if(R.errors.length>15)R.errors.shift();
}

function read(o,k){
try{return o?.[k]}catch(e){return undefined}
}

function num(v){
if(typeof v==='number'&&Number.isFinite(v))return v;
if(typeof v==='string'&&v.trim()!==''){
const n=Number(v);
if(Number.isFinite(n))return n;
}
return null;
}

function roots(){
const g=document.querySelector('#graph')||document.querySelector('.chart-container')||document.body;
const els=[g,...g.querySelectorAll('*')].slice(0,1300);
const out=[];
const seen=new WeakSet();

for(const el of els){
for(const k of Object.keys(el)){
if(!k.startsWith('__reactFiber$')&&!k.startsWith('__reactInternalInstance$'))continue;
const f=read(el,k);
if(f&&typeof f==='object'&&!seen.has(f)){
seen.add(f);
out.push(f);
}
}
}
return out;
}

function inspectObject(obj,found,source,depth,seen){
if(!obj||typeof obj!=='object'||depth>5||seen.has(obj))return;
seen.add(obj);

let keys;
try{keys=Object.keys(obj).slice(0,100)}catch(e){return}

if(
keys.includes('quoteBySymbol')||
keys.includes('chartSettings')||
keys.includes('currentAsset')||
keys.includes('marketForecasts')||
keys.includes('quotes')||
keys.includes('graph')
){
found.push({obj,source,keys});
}

for(const k of keys){
if(['__proto__','prototype','constructor'].includes(k))continue;
const v=read(obj,k);
if(v&&typeof v==='object'){
inspectObject(v,found,source+'.'+k,depth+1,seen);
}
}
}

function findStateObjects(){
const queue=[];
const seen=new WeakSet();
const found=[];

for(const f of roots()){
let n=f,d=0;
while(n&&d++<30){
queue.push(n);
n=read(n,'return');
}
}

let count=0;

while(queue.length&&count++<1600){
const f=queue.shift();
if(!f||typeof f!=='object'||seen.has(f))continue;
seen.add(f);

const child=read(f,'child');
const sibling=read(f,'sibling');
if(child)queue.push(child);
if(sibling)queue.push(sibling);

const props=read(f,'memoizedProps')||read(f,'pendingProps');

if(props&&typeof props==='object'){
const pair=read(props,'symbol')||read(props,'asset')||read(props,'pair');
if(typeof pair==='string'&&/[A-Z]{3,8}[A-Z]{3,8}/i.test(pair)){
R.pair=pair;
}
inspectObject(props,found,'PROPS',0,new WeakSet());
}

let h=read(f,'memoizedState');
let index=0;
const hookSeen=new WeakSet();

while(h&&typeof h==='object'&&index++<45&&!hookSeen.has(h)){
hookSeen.add(h);
const value=read(h,'memoizedState');
if(value&&typeof value==='object'){
inspectObject(value,found,'HOOK',0,new WeakSet());
}
h=read(h,'next');
}
}

return found;
}

function getCandidates(){
if(Date.now()-lastStateScan<2000&&stateObjects.length)return stateObjects;
lastStateScan=Date.now();
stateObjects=findStateObjects().slice(0,200);
return stateObjects;
}

function walkFind(root,fn,maxDepth=6){
const queue=[{v:root,path:'state',d:0}];
const seen=new WeakSet();
let count=0;

while(queue.length&&count++<1200){
const x=queue.shift();
const v=x.v;

if(!v||typeof v!=='object'||x.d>maxDepth||seen.has(v))continue;
seen.add(v);

try{if(fn(v,x.path))return {obj:v,path:x.path}}catch(e){}

let keys;
try{keys=Object.keys(v).slice(0,100)}catch(e){continue}

for(const k of keys){
if(['__proto__','prototype','constructor'].includes(k))continue;
const z=read(v,k);
if(z&&typeof z==='object'){
queue.push({v:z,path:x.path+'.'+k,d:x.d+1});
}
}
}
return null;
}

function findStoreState(){
const candidates=getCandidates();
let best=null;
let bestScore=-1;

for(const c of candidates){
const keys=c.keys||[];
let score=0;
if(keys.includes('quoteBySymbol'))score+=12;
if(keys.includes('chartSettings'))score+=8;
if(keys.includes('currentAsset'))score+=7;
if(keys.includes('quotes'))score+=5;
if(keys.includes('graph'))score+=4;
if(keys.includes('assets'))score+=3;

if(score>bestScore){
bestScore=score;
best=c;
}
}

if(!best)return null;

let obj=best.obj;
const current=read(obj,'current');

if(current&&typeof current==='object'){
if(read(current,'quotes')||read(current,'chartSettings')||read(current,'graph'))obj=current;
}

try{
const getState=read(best.obj,'getState');
const dispatch=read(best.obj,'dispatch');
const subscribe=read(best.obj,'subscribe');

if(typeof getState==='function'&&typeof dispatch==='function'&&typeof subscribe==='function'){
const state=getState.call(best.obj);
if(state&&typeof state==='object'){
R.storeFound=true;
return {state,source:'REDUX getState'};
}
}
}catch(e){err('Store read: '+e)}

R.storeFound=!!(
read(obj,'quotes')||
read(obj,'chartSettings')||
read(obj,'graph')||
read(obj,'quoteBySymbol')
);

return {state:obj,source:best.source+' SNAPSHOT'};
}

function getChartPair(state){
const found=walkFind(state,o=>{
const symbol=read(o,'symbol');
return typeof symbol==='string'&&/[A-Z]{3,8}[A-Z]{3,8}/i.test(symbol);
});
if(found)return read(found.obj,'symbol');

const url=location.href.match(/[A-Z]{3,8}[A-Z]{3,8}_otc/i);
return url?url[0]:null;
}

function readMarket(){
const result=findStoreState();
if(!result)return null;

const state=result.state;
const chartPair=getChartPair(state);
if(chartPair)R.pair=chartPair;

const quoteResult=walkFind(state,o=>{
const map=read(o,'quoteBySymbol');
return !!(map&&typeof map==='object');
});

let quote=null;
let quotePath='';
let quotePair=R.pair;

if(quoteResult){
const map=read(quoteResult.obj,'quoteBySymbol');

if(quotePair&&read(map,quotePair)){
quote=read(map,quotePair);
quotePath=quoteResult.path+'.quoteBySymbol.'+quotePair;
}else{
const keys=Object.keys(map);
if(keys.length===1){
quotePair=keys[0];
quote=read(map,quotePair);
quotePath=quoteResult.path+'.quoteBySymbol.'+quotePair;
}
}
}

if(quotePair)R.pair=quotePair;

const assetResult=walkFind(state,o=>{
const a=read(o,'currentAsset');
return !!(a&&typeof a==='object');
});

const asset=assetResult?read(assetResult.obj,'currentAsset'):null;

const quotePrice=quote?(
num(read(quote,'price'))??
num(read(quote,'value'))??
num(read(quote,'rate'))??
num(read(quote,'close'))
):null;

const assetPrice=asset?(
num(read(asset,'price'))??
num(read(asset,'value'))
):null;

const price=quotePrice??assetPrice;
if(price===null)return {
price:null,
source:'NO PRICE FIELD',
storeSource:result.source
};

const rawTime=quote?(
read(quote,'time')??
read(quote,'timestamp')??
read(quote,'t')
):null;

return {
price,
pair:R.pair||'UNKNOWN',
rawTime,
source:quotePrice!==null?'QUOTE '+quotePath:'CURRENT ASSET',
storeSource:result.source
};
}

function normalizeTime(raw){
const n=num(raw);
if(n===null)return null;
if(n>1e12&&n<1e14)return {time:n,unit:'ms'};
if(n>1e9&&n<1e11)return {time:n*1000,unit:'seconds'};
return null;
}

function validPrice(p){
return Number.isFinite(p)&&p>0&&p<1e12;
}

function addSeen(key){
if(seen.has(key))return false;
seen.add(key);
seenQueue.push(key);
if(seenQueue.length>MAX_SEEN){
seen.delete(seenQueue.shift());
}
return true;
}

function getBucket(minute,pair){
const key=pair+'|'+minute;
let b=buckets.get(key);

if(!b){
b={
pair,
time:minute,
open:null,
high:-Infinity,
low:Infinity,
close:null,
firstTime:Infinity,
lastTime:-Infinity,
observations:0,
priceChanges:0,
timeSource:'QUOTE',
lastObservedPrice:null
};
buckets.set(key,b);
}

return b;
}

function updateCandle(price,eventTime,pair,timeSource){
const minute=Math.floor(eventTime/60000)*60000;
const b=getBucket(minute,pair);

b.observations++;

if(price>b.high)b.high=price;
if(price<b.low)b.low=price;

if(eventTime<b.firstTime){
b.firstTime=eventTime;
b.open=price;
}

if(eventTime>b.lastTime){
b.lastTime=eventTime;
b.close=price;
}

if(b.lastObservedPrice!==null&&b.lastObservedPrice!==price){
b.priceChanges++;
}
b.lastObservedPrice=price;

if(timeSource!=='QUOTE')b.timeSource='BROWSER FALLBACK';

if(buckets.size>MAX_BUCKETS){
const first=buckets.keys().next().value;
buckets.delete(first);
}

const list=[...buckets.values()]
.filter(x=>x.pair===pair)
.sort((a,b)=>a.time-b.time);

currentCandle=list[list.length-1]||null;
R.candles=list.filter(x=>x!==currentCandle).slice(-MAX_CANDLES);
}

function resetPair(pair){
lastPrice=null;
lastSignature='';
seen.clear();
seenQueue=[];
tickLog=[];
buckets.clear();
R.observations=0;
R.uniqueQuotes=0;
R.priceChanges=0;
R.duplicates=0;
R.invalidTimes=0;
R.fallbackTimes=0;
R.outOfOrder=0;
R.lateQuotes=0;
R.candles=[];
R.samples=[];
currentCandle=null;
activeEventTime=0;
lastPair=pair;
}

function addTick(data){
if(!validPrice(data.price)){
err('Invalid price');
return;
}

const pair=data.pair||'UNKNOWN';
const receiveTime=Date.now();
const normalized=normalizeTime(data.rawTime);
const eventTime=normalized?normalized.time:receiveTime;
const timeSource=normalized?'QUOTE':'BROWSER FALLBACK';

if(!normalized){
R.fallbackTimes++;
R.invalidTimes++;
}

if(eventTime>receiveTime+300000||eventTime<receiveTime-86400000){
R.invalidTimes++;
R.status='TIMESTAMP OUT OF RANGE';
return;
}

if(lastPair&&pair!==lastPair){
resetPair(pair);
}

lastPair=pair;
R.pair=pair;
R.observations++;

const signature=pair+'|'+eventTime+'|'+data.price;

if(!addSeen(signature)){
R.duplicates++;
return;
}

R.uniqueQuotes++;

if(lastPrice!==null&&data.price!==lastPrice){
R.priceChanges++;
}

if(activeEventTime&&eventTime<activeEventTime){
R.outOfOrder++;
R.lateQuotes++;
}

activeEventTime=Math.max(activeEventTime,eventTime);

updateCandle(data.price,eventTime,pair,timeSource);

tickLog.push({
eventTime,
receiveTime,
price:data.price,
pair,
timeSource
});

if(tickLog.length>MAX_TICKS)tickLog.shift();

lastPrice=data.price;
R.source=data.source;
R.storeSource=data.storeSource;
R.status=timeSource==='QUOTE'?'LIVE QUOTE VALIDATED':'LIVE PRICE - FALLBACK TIME';
lastSignature=signature;
}

function calculateQuality(){
let score=0;
if(R.storeFound)score+=10;
if(R.pair&&R.pair!=='UNKNOWN')score+=10;
if(R.source.includes('QUOTE'))score+=15;
if(R.uniqueQuotes>=20)score+=10;
if(R.priceChanges>=10)score+=10;
if(R.candles.length>=3)score+=10;
if(R.fallbackTimes===0&&R.uniqueQuotes>0)score+=15;
if(R.outOfOrder===0&&R.uniqueQuotes>0)score+=10;
if(R.invalidTimes===0&&R.uniqueQuotes>0)score+=10;
return Math.min(100,score);
}

function scan(){
if(!running)return;

try{
const data=readMarket();

if(!data||data.price===null){
R.status='WAITING FOR LIVE PRICE';
return;
}

if(!data.pair)data.pair=R.pair||'UNKNOWN';

const signature=data.pair+'|'+String(data.rawTime)+'|'+data.price;

if(signature!==lastSignature){
addTick(data);
}else{
R.observations++;
R.duplicates++;
}

R.samples.push({
receiveTime:Date.now(),
pair:data.pair,
price:data.price,
rawTime:data.rawTime,
source:data.source,
store:data.storeSource
});

if(R.samples.length>MAX_SAMPLES)R.samples.shift();

R.quality=calculateQuality();

}catch(e){
R.status='SCAN ERROR';
err(e);
}
}

function candleText(c){
return new Date(c.time).toLocaleTimeString()+
' O:'+c.open+
' H:'+c.high+
' L:'+c.low+
' C:'+c.close+
' Q:'+c.observations+
' Δ:'+c.priceChanges+
' '+c.timeSource;
}

function render(){
S.textContent=R.status;
const c=currentCandle;

O.textContent=[
'PAIR: '+(R.pair||'NOT FOUND'),
'STORE: '+(R.storeFound?'FOUND':'SEARCHING'),
'STORE SOURCE: '+(R.storeSource||'NONE'),
'QUOTE SOURCE: '+(R.source||'NONE'),
'',
'LIVE PRICE: '+(lastPrice??'--'),
'OBSERVATIONS: '+R.observations,
'UNIQUE QUOTES: '+R.uniqueQuotes,
'PRICE CHANGES: '+R.priceChanges,
'DUPLICATES: '+R.duplicates,
'OUT OF ORDER: '+R.outOfOrder,
'LATE QUOTES: '+R.lateQuotes,
'',
'FALLBACK TIMES: '+R.fallbackTimes,
'INVALID TIMES: '+R.invalidTimes,
'',
'DATA QUALITY: '+R.quality+' / 100',
'',
'M1 CURRENT CANDLE:',
c?[
'OPEN: '+c.open,
'HIGH: '+c.high,
'LOW: '+c.low,
'CLOSE: '+c.close,
'OBSERVATIONS: '+c.observations,
'PRICE CHANGES: '+c.priceChanges,
'TIME SOURCE: '+c.timeSource
].join('\n'):'WAITING',
'',
'CLOSED CANDLES: '+R.candles.length,
...R.candles.slice(-5).map(candleText),
'',
'RECENT QUOTES:',
...R.samples.slice(-6).map(x=>
new Date(x.receiveTime).toLocaleTimeString()+
' | '+x.price+' | '+x.pair
),
'',
'ERRORS: '+R.errors.length,
...R.errors.slice(-3)
].join('\n');
}

function report(){
return JSON.stringify({
...R,
currentCandle,
closedCandles:R.candles,
recentTicks:tickLog.slice(-100),
recentSamples:R.samples,
timestampPolicy:'Valid quote event timestamp is preferred; browser receive time is fallback.',
duplicatePolicy:'Identical pair+eventTime+price signatures are duplicates.',
candlePolicy:'OHLC sorted by event time; priceChanges count distinct consecutive observed prices.',
lateQuotePolicy:'Older event timestamps are counted separately and update their original minute bucket.',
warning:'Observed browser-visible quotes only. Not all server ticks. Not broker private algorithm.'
},null,2);
}

function start(){
clearInterval(timer);
clearInterval(uiTimer);
R.status='SEARCHING REACT STATE';
scan();
timer=setInterval(scan,500);
uiTimer=setInterval(()=>{
R.quality=calculateQuality();
render();
},1000);
}

P.querySelector('#m671c').onclick=()=>{
const data=report();
if(navigator.clipboard?.writeText){
navigator.clipboard.writeText(data)
.then(()=>S.textContent='REPORT COPIED')
.catch(()=>prompt('Copy report:',data));
}else{
prompt('Copy report:',data);
}
};

P.querySelector('#m671r').onclick=()=>{
stateObjects=[];
lastStateScan=0;
lastSignature='';
start();
};

P.querySelector('#m671x').onclick=()=>{
running=false;
clearInterval(timer);
clearInterval(uiTimer);
P.remove();
};

let drag=false,dx=0,dy=0;
const head=P.querySelector('#m671head');
head.style.cursor='move';

head.addEventListener('touchstart',e=>{
const t=e.touches[0];
drag=true;
dx=t.clientX-P.offsetLeft;
dy=t.clientY-P.offsetTop;
},{passive:true});

document.addEventListener('touchmove',e=>{
if(!drag||!P.isConnected)return;
const t=e.touches[0];
P.style.left=Math.max(0,t.clientX-dx)+'px';
P.style.top=Math.max(0,t.clientY-dy)+'px';
},{passive:true});

document.addEventListener('touchend',()=>drag=false);

render();
setTimeout(start,250);

})();
