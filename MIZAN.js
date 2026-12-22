javascript:(()=>{
'use strict';

const ID='mizan-live-tick-v66';
document.getElementById(ID)?.remove();

const R={
version:'6.6',
status:'STARTING',
pair:null,
source:'',
ticks:0,
changes:0,
candles:[],
samples:[],
errors:[],
storeFound:false
};

let running=true,timer=null,uiTimer=null;
let lastPrice=null,lastPair=null,lastSignature='';
let currentCandle=null;
let tickLog=[];
let stateObjects=[];
let lastStateScan=0;

const MAX_TICKS=3000;
const MAX_CANDLES=300;
const P=document.createElement('div');

P.id=ID;
P.style.cssText='position:fixed;z-index:2147483647;top:55px;left:5px;width:320px;max-width:94vw;max-height:80vh;overflow:auto;background:rgba(8,15,26,.97);color:#eaf5ff;border:1px solid #38a9e8;border-radius:10px;padding:10px;font:12px Arial;box-shadow:0 4px 20px #0009';

P.innerHTML='<b style="font-size:14px;color:#55c8ff">MIZAN LIVE TICK ENGINE V6.6</b><div id="m66s" style="margin:8px 0;color:#ffe082">INITIALIZING...</div><pre id="m66o" style="white-space:pre-wrap;overflow-wrap:anywhere"></pre><button id="m66c">COPY REPORT</button> <button id="m66r">RESCAN</button> <button id="m66x">CLOSE</button>';

(document.body||document.documentElement).appendChild(P);

const S=P.querySelector('#m66s');
const O=P.querySelector('#m66o');

function error(e){
R.errors.push(String(e).slice(0,180));
if(R.errors.length>12)R.errors.shift();
}

function own(o,k){
try{
const d=Object.getOwnPropertyDescriptor(o,k);
return d&&'value'in d?d.value:undefined;
}catch(e){
return undefined;
}
}

function num(v){
if(typeof v==='number'&&Number.isFinite(v))return v;
if(typeof v==='string'&&v.trim()!==''){
const n=Number(v);
if(Number.isFinite(n))return n;
}
return null;
}

function getPair(){
return R.pair||null;
}

function roots(){
const g=document.querySelector('#graph')||document.querySelector('.chart-container')||document.body;
const els=[g,...g.querySelectorAll('*')].slice(0,1300);
const out=[],seen=new WeakSet();

for(const el of els){
for(const k of Object.keys(el)){
if(!k.startsWith('__reactFiber$')&&!k.startsWith('__reactInternalInstance$'))continue;
const f=el[k];
if(f&&typeof f==='object'&&!seen.has(f)){
seen.add(f);
out.push(f);
}
}
}
return out;
}

function findStateObjects(){
const q=[],seen=new WeakSet(),found=[];
for(const f of roots()){
let n=f,d=0;
while(n&&d++<30){
q.push(n);
n=n.return;
}
}

let count=0;

while(q.length&&count<1400){
const f=q.shift();
if(!f||typeof f!=='object'||seen.has(f))continue;
seen.add(f);
count++;

if(f.child)q.push(f.child);
if(f.sibling)q.push(f.sibling);

const p=f.memoizedProps||f.pendingProps;
if(p&&typeof p==='object'){
const pair=own(p,'symbol')||own(p,'asset')||own(p,'pair');
if(pair&&!R.pair)R.pair=String(pair);
inspectObject(p,found,'PROPS',0,new WeakSet());
}

let h=f.memoizedState,index=0;
const hs=new WeakSet();

while(h&&typeof h==='object'&&index++<40&&!hs.has(h)){
hs.add(h);
const v=own(h,'memoizedState');
if(v&&typeof v==='object'){
inspectObject(v,found,'HOOK',0,new WeakSet());
}
h=own(h,'next');
}
}

return found;
}

function inspectObject(obj,found,source,depth,seen){
if(!obj||typeof obj!=='object'||depth>4||seen.has(obj))return;
seen.add(obj);

const keys=Object.keys(obj).slice(0,100);

const hasQuote=keys.includes('quoteBySymbol');
const hasChart=keys.includes('chartSettings');
const hasGraph=keys.includes('currentAsset')||keys.includes('graph');
const hasCurrent=keys.includes('current');

if(hasQuote||hasChart||hasGraph||hasCurrent){
found.push({obj,source,keys});
}

for(const k of keys){
if(['__proto__','prototype','constructor'].includes(k))continue;
const v=own(obj,k);
if(v&&typeof v==='object'){
inspectObject(v,found,source+'.'+k,depth+1,seen);
}
}
}

function readStoreState(){
if(Date.now()-lastStateScan<2500&&stateObjects.length)return stateObjects;
lastStateScan=Date.now();

const found=findStateObjects();
stateObjects=found.slice(0,150);
return stateObjects;
}

function findStoreState(){
const candidates=readStoreState();
let best=null,bestScore=-1;

for(const c of candidates){
const o=c.obj;
let score=0;
const keys=c.keys||[];

if(keys.includes('quoteBySymbol'))score+=10;
if(keys.includes('chartSettings'))score+=8;
if(keys.includes('currentAsset'))score+=6;
if(keys.includes('graph'))score+=5;
if(keys.includes('assets'))score+=3;
if(keys.includes('marketForecasts'))score+=2;

if(score>bestScore){
bestScore=score;
best=c;
}
}

if(!best)return null;

let obj=best.obj;

if(obj.current&&typeof obj.current==='object'){
const c=obj.current;
if(c.quotes||c.chartSettings||c.graph)obj=c;
}

const store=best.obj;

if(
typeof own(store,'getState')==='function'&&
typeof own(store,'dispatch')==='function'&&
typeof own(store,'subscribe')==='function'
){
try{
const state=own(store,'getState').call(store);
if(state&&typeof state==='object'){
R.storeFound=true;
return {state,source:'REDUX getState'};
}
}catch(e){
error('getState: '+e);
}
}

R.storeFound=!!(obj.quotes||obj.chartSettings||obj.graph);
return {state:obj,source:best.source+' SNAPSHOT'};
}

function walkFind(root,fn,max=5){
const q=[{v:root,path:'state',d:0}];
const seen=new WeakSet();
let count=0;

while(q.length&&count++<900){
const x=q.shift();
const v=x.v;

if(!v||typeof v!=='object'||x.d>max||seen.has(v))continue;
seen.add(v);

if(fn(v,x.path))return {obj:v,path:x.path};

const keys=Object.keys(v).slice(0,100);

for(const k of keys){
if(['__proto__','prototype','constructor'].includes(k))continue;
const z=own(v,k);
if(z&&typeof z==='object'){
q.push({v:z,path:x.path+'.'+k,d:x.d+1});
}
}
}
return null;
}

function readMarket(){
const result=findStoreState();
if(!result)return null;

const state=result.state;
const pair=R.pair;

const quoteResult=walkFind(state,o=>{
return !!(o.quoteBySymbol&&typeof o.quoteBySymbol==='object');
});

let quote=null,quotePath='';

if(quoteResult){
const map=quoteResult.obj.quoteBySymbol;
if(pair&&map[pair]){
quote=map[pair];
quotePath=quoteResult.path+'.quoteBySymbol.'+pair;
}else{
const keys=Object.keys(map);
if(keys.length===1){
quote=map[keys[0]];
quotePath=quoteResult.path+'.quoteBySymbol.'+keys[0];
}
}
}

const graphResult=walkFind(state,o=>{
return !!(o.currentAsset&&typeof o.currentAsset==='object');
});

let asset=null;
if(graphResult){
asset=graphResult.obj.currentAsset;
if(!R.pair&&asset.symbol)R.pair=String(asset.symbol);
}

if(!R.pair){
const urlPair=location.href.match(/[A-Z]{3,8}[A-Z]{3,8}_otc/i);
if(urlPair)R.pair=urlPair[0];
}

const quotePrice=quote?(
num(own(quote,'price'))??
num(own(quote,'value'))??
num(own(quote,'rate'))??
num(own(quote,'close'))
):null;

const assetPrice=asset?(
num(own(asset,'price'))??
num(own(asset,'value'))
):null;

const price=quotePrice??assetPrice;

if(price===null)return {
price:null,
source:'NO PRICE FIELD',
storeSource:result.source,
quotePath
};

return {
price,
pair:R.pair,
quotePrice,
assetPrice,
source:quotePrice!==null?'QUOTE '+quotePath:'CURRENT ASSET',
storeSource:result.source,
time:quote?(
own(quote,'time')??own(quote,'timestamp')??own(quote,'t')
):null
};
}

function normalizeTime(t){
const n=num(t);
if(n===null)return Date.now();
return n>1e12?n:n*1000;
}

function addTick(data){
const price=data.price;
if(!Number.isFinite(price))return;

const pair=data.pair||R.pair||'UNKNOWN';

if(lastPair&&pair!==lastPair){
currentCandle=null;
tickLog=[];
R.candles=[];
R.ticks=0;
R.changes=0;
lastPrice=null;
}

lastPair=pair;
R.pair=pair;

const now=Date.now();
const minute=Math.floor(now/60000)*60000;

if(!currentCandle||currentCandle.time!==minute){
if(currentCandle){
R.candles.push(currentCandle);
if(R.candles.length>MAX_CANDLES)R.candles.shift();
}
currentCandle={
time:minute,
open:price,
high:price,
low:price,
close:price,
ticks:1
};
}else{
currentCandle.high=Math.max(currentCandle.high,price);
currentCandle.low=Math.min(currentCandle.low,price);
currentCandle.close=price;
currentCandle.ticks++;
}

if(lastPrice!==price){
R.changes++;
R.ticks++;
tickLog.push({
time:now,
pair,
price,
source:data.source
});
if(tickLog.length>MAX_TICKS)tickLog.shift();
}

lastPrice=price;
R.source=data.source;
}

function scan(){
if(!running)return;

try{
const data=readMarket();

if(!data||data.price===null){
R.status='WAITING FOR LIVE PRICE';
render();
return;
}

const sig=data.pair+'|'+data.price+'|'+data.source;

if(sig!==lastSignature){
addTick(data);
lastSignature=sig;
}

R.samples.push({
time:new Date().toLocaleTimeString(),
price:data.price,
pair:data.pair,
source:data.source,
store:data.storeSource
});

if(R.samples.length>20)R.samples.shift();

R.status=data.source.includes('QUOTE')?'LIVE QUOTE FOUND':'LIVE ASSET PRICE FOUND';

}catch(e){
R.status='SCAN ERROR';
error(e);
}
}

function render(){
S.textContent=R.status;
const c=currentCandle;
O.textContent=[
'PAIR: '+(R.pair||'NOT FOUND'),
'STORE: '+(R.storeFound?'FOUND':'SEARCHING'),
'SOURCE: '+(R.source||'NONE'),
'',
'LIVE PRICE: '+(lastPrice??'--'),
'TICKS: '+R.ticks,
'PRICE CHANGES: '+R.changes,
'',
'M1 CURRENT CANDLE:',
c?[
'OPEN: '+c.open,
'HIGH: '+c.high,
'LOW: '+c.low,
'CLOSE: '+c.close,
'TICKS: '+c.ticks
].join('\n'):'WAITING',
'',
'CLOSED CANDLES: '+R.candles.length,
...R.candles.slice(-5).map(x=>new Date(x.time).toLocaleTimeString()+' O:'+x.open+' H:'+x.high+' L:'+x.low+' C:'+x.close+' T:'+x.ticks),
'',
'RECENT SAMPLES:',
...R.samples.slice(-6).map(x=>x.time+' | '+x.price+' | '+x.source),
'',
'ERRORS: '+R.errors.length,
...R.errors.slice(-3)
].join('\n');
}

function report(){
const data={
...R,
currentCandle,
closedCandles:R.candles,
recentTicks:tickLog.slice(-100),
recentSamples:R.samples,
note:'Read-only browser-visible state collection. Not broker server algorithm data.'
};
return JSON.stringify(data,null,2);
}

function start(){
if(timer)clearInterval(timer);
if(uiTimer)clearInterval(uiTimer);
R.status='SEARCHING REDUX STATE';
scan();
timer=setInterval(scan,500);
uiTimer=setInterval(render,1000);
}

P.querySelector('#m66c').onclick=()=>{
const data=report();
if(navigator.clipboard?.writeText){
navigator.clipboard.writeText(data).then(()=>S.textContent='REPORT COPIED').catch(()=>prompt('Copy report:',data));
}else prompt('Copy report:',data);
};

P.querySelector('#m66r').onclick=()=>{
stateObjects=[];
lastStateScan=0;
lastSignature='';
start();
};

P.querySelector('#m66x').onclick=()=>{
running=false;
clearInterval(timer);
clearInterval(uiTimer);
P.remove();
};

render();
setTimeout(start,200);
})();
