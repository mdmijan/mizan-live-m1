javascript:(()=>{
'use strict';

const ID='mizan-server-v14';
document.getElementById(ID)?.remove();

const VERSION='1.4';
const MAX_LOG=1200;
const MAX_TICKS=3000;
const MODEL_WINDOW=120;

const S={
running:true,
pair:'UNKNOWN',
store:false,
eventDriven:false,
ws:0,msg:0,fetch:0,xhr:0,
points:0,closedCandles:0,
lastPrice:null,lastTime:null,lastInterval:null,
lastSpeed:null,lastAcceleration:null,
ticks:[],
candles:[],
analysis:null,
logs:[],
socketUrls:[],
resources:[],
profiles:{},
lastQuoteKey:'',
lastSignature:'',
lastRegimeLog:'',
unsubscribe:null,
subscribedStore:null,
scanQueued:false,
lastScan:0,
timer:null,
uiTimer:null,
resourceTimer:null
};

const NativeWS=window.WebSocket;
const NativeFetch=window.fetch;
const NativeOpen=XMLHttpRequest.prototype.open;
const NativeSend=XMLHttpRequest.prototype.send;

const now=()=>new Date().toISOString();
const safe=(v,n=150)=>String(v??'').slice(0,n);

function log(type,data){
if(!S.running)return;
S.logs.push({time:now(),type,data});
if(S.logs.length>MAX_LOG)S.logs.shift();
}

function cleanUrl(u){
try{
const x=new URL(u,location.href);
return x.origin+x.pathname;
}catch(e){
return safe(u,200);
}
}

function profileFor(pair){
if(!S.profiles[pair]){
S.profiles[pair]={
pair,
modelEpoch:1,
regime:'INITIAL',
lastRegime:'',
lastClosedTime:null,
trained:0,
correct:0,
wrong:0,
lastPrediction:null,
lastResult:null
};
}
return S.profiles[pair];
}

function allowedData(v){
const out={};
const keys=[
'price','value','rate','quote','symbol','asset',
'time','timestamp','volume','open','close','high','low'
];
const blocked=/password|token|secret|auth|cookie|session|credential|account/i;

function walk(o,d){
if(!o||typeof o!=='object'||d>4)return;
for(const k of Object.keys(o).slice(0,80)){
if(blocked.test(k))continue;
const val=o[k];
if(keys.includes(k.toLowerCase())&&
(typeof val==='string'||typeof val==='number')){
out[k]=val;
}else if(val&&typeof val==='object'){
walk(val,d+1);
}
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

try{window.WebSocket=WSProxy;}catch(e){log('WS HOOK ERROR',safe(e));}

async function fetchHook(...args){
const url=typeof args[0]==='string'?args[0]:args[0]?.url;
const start=Date.now();
try{
const r=await NativeFetch.apply(this,args);
S.fetch++;
log('FETCH',{
url:cleanUrl(url),
status:r.status,
ms:Date.now()-start
});
return r;
}catch(e){
log('FETCH ERROR',{url:cleanUrl(url),error:safe(e)});
throw e;
}
}

try{window.fetch=fetchHook;}catch(e){}

function openHook(method,url,...rest){
this.__mizan14={
method:safe(method),
url:cleanUrl(url),
start:Date.now()
};
return NativeOpen.call(this,method,url,...rest);
}

function sendHook(...args){
const info=this.__mizan14;
if(info){
this.addEventListener('loadend',()=>{
S.xhr++;
log('XHR',{
method:info.method,
url:info.url,
status:this.status,
ms:Date.now()-info.start
});
},{once:true});
}
return NativeSend.apply(this,args);
}

try{
XMLHttpRequest.prototype.open=openHook;
XMLHttpRequest.prototype.send=sendHook;
}catch(e){log('XHR HOOK ERROR',safe(e));}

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
if(!store||typeof store.subscribe!=='function')return;
if(S.subscribedStore===store)return;

try{
if(typeof S.unsubscribe==='function')S.unsubscribe();

const unsub=store.subscribe(()=>{
scheduleScan();
});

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
const t=getTime(p[0]);
const v=Number(p[1]);
return t!==null&&Number.isFinite(v)?{t,v}:null;
}

if(!p||typeof p!=='object')return null;

const t=getTime(p.time??p.timestamp??p.date??p.x);
const v=Number(p.value??p.price??p.close??p.y);

return t!==null&&Number.isFinite(v)?{t,v}:null;
}

function makeCandles(graph,q){
let all=[];

const sources=[
graph?.plot?.initialPoints,
graph?.initialPoints,
graph?.historyPoints
];

for(const src of sources){
if(!Array.isArray(src))continue;
for(const p of src){
const z=pointValue(p);
if(z)all.push(z);
}
}

if(q){
const t=getTime(q.time);
const v=Number(q.price);
if(t!==null&&Number.isFinite(v))all.push({t,v});
}

const unique=new Map();
for(const p of all){
unique.set(Math.round(p.t*1000)+'_'+p.v,p);
}

all=[...unique.values()].sort((a,b)=>a.t-b.t);

const map=new Map();

for(const p of all){
const minute=Math.floor(p.t/60)*60;
let c=map.get(minute);

if(!c){
map.set(minute,{
t:minute,o:p.v,h:p.v,l:p.v,c:p.v,n:1
});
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

return {
points:all,
candles,
closed,
activeMinute
};
}

function direction(c){
return c.c>=c.o?'G':'R';
}

function countPattern(seq,end,windowSize){
const counts={GG:{G:0,R:0},GR:{G:0,R:0},RG:{G:0,R:0},RR:{G:0,R:0}};
const start=Math.max(2,end-windowSize);

for(let i=start;i<end;i++){
const key=seq[i-2]+seq[i-1];
counts[key][seq[i]]++;
}
return counts;
}

function predictFrom(seq,end,windowSize){
if(end<3)return null;

const key=seq[end-2]+seq[end-1];
const counts=countPattern(seq,end,windowSize);
const c=counts[key];
const total=c.G+c.R;

if(!total)return null;

const g=(c.G+1)/(total+2);
const r=(c.R+1)/(total+2);

return {
pattern:key,
prediction:g>=r?'G':'R',
green:+(g*100).toFixed(2),
red:+(r*100).toFixed(2),
samples:total,
confidence:+(Math.max(g,r)*100).toFixed(2)
};
}

function getWalkForward(seq){
let correct=0,wrong=0,skipped=0;

for(let i=30;i<seq.length;i++){
const p=predictFrom(seq,i,MODEL_WINDOW);
if(!p||p.confidence<50.1){
skipped++;
continue;
}
if(p.prediction===seq[i])correct++;
else wrong++;
}

const total=correct+wrong;

return {
predictions:total,
correct,
wrong,
skipped,
accuracy:total?+(correct/total*100).toFixed(2):null
};
}

function getRegime(seq){
if(seq.length<40)return 'INSUFFICIENT DATA';

const split=seq.length-20;
const old=seq.slice(Math.max(0,split-20),split);
const recent=seq.slice(split);

if(old.length<15||recent.length<15)return 'INSUFFICIENT DATA';

function metrics(a){
let green=a.filter(x=>x==='G').length/a.length;
let alt=0;
for(let i=1;i<a.length;i++)if(a[i]!==a[i-1])alt++;
return {green,alt:a.length>1?alt/(a.length-1):0};
}

const x=metrics(old);
const y=metrics(recent);

const gd=y.green-x.green;
const ad=y.alt-x.alt;

let regime='STABLE';

if(gd>=.20)regime='GREEN SHIFT';
else if(gd<=-.20)regime='RED SHIFT';
else if(ad>=.25)regime='HIGH ALTERNATION';
else if(ad<=-.25)regime='LOW ALTERNATION';

return regime;
}

function candleAnalysis(candles,profile){
const seq=candles.map(direction);

const transitions={GG:0,GR:0,RG:0,RR:0};
for(let i=1;i<seq.length;i++){
transitions[seq[i-1]+seq[i]]++;
}

let alternations=0;
for(let i=1;i<seq.length;i++){
if(seq[i]!==seq[i-1])alternations++;
}

const prediction=predictFrom(seq,seq.length,MODEL_WINDOW);
const walk=getWalkForward(seq);
const regime=getRegime(seq);

if(regime!=='INSUFFICIENT DATA'&&regime!==profile.lastRegime){
if(profile.lastRegime){
profile.modelEpoch++;
log('MODEL REGIME CHANGE',{
pair:profile.pair,
old:profile.lastRegime,
new:regime,
modelEpoch:profile.modelEpoch
});
}
profile.lastRegime=regime;
}

profile.regime=regime;

return {
sample:candles.length,
green:seq.filter(x=>x==='G').length,
red:seq.filter(x=>x==='R').length,
alternationRate:seq.length>1?+(alternations/(seq.length-1)*100).toFixed(2):0,
transitions,
latestSequence:seq.slice(-20).join(''),
prediction,
walkForward:walk,
regime,
modelEpoch:profile.modelEpoch
};
}

function tickAnalysis(ticks){
const a=ticks.slice(-MAX_TICKS);
let up=0,down=0,flat=0,reversals=0;
let totalMove=0,maxMove=0;
let speeds=[],intervals=[];
let previousDirection=0;
let previousSpeed=null;
let lastAcceleration=null;

for(let i=1;i<a.length;i++){
const delta=a[i].price-a[i-1].price;
const dt=a[i].time-a[i-1].time;
const abs=Math.abs(delta);

totalMove+=abs;
maxMove=Math.max(maxMove,abs);

let d=delta>0?1:delta<0?-1:0;

if(d>0)up++;
else if(d<0)down++;
else flat++;

if(d!==0&&previousDirection!==0&&d!==previousDirection)reversals++;
if(d!==0)previousDirection=d;

if(dt>0&&dt<60){
intervals.push(dt);
const speed=delta/dt;
speeds.push(speed);

if(previousSpeed!==null){
lastAcceleration=(speed-previousSpeed)/dt;
}
previousSpeed=speed;
}
}

const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;

return {
samples:a.length,
up,down,flat,
reversals,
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
S.ticks=[];
log('PAIR CHANGE',pair);
}

const profile=profileFor(S.pair);
const q=st?.quotes?.quoteBySymbol?.[S.pair];
const data=makeCandles(graph,q);

S.points=data.points.length;
S.closedCandles=data.closed.length;
S.candles=data.closed;

if(q&&q.price!==undefined){
const key=String(q.time)+'_'+String(q.price);

if(key!==S.lastQuoteKey){
const tm=getTime(q.time);
const price=Number(q.price);

if(Number.isFinite(price)){
let interval=null;
let speed=null;
let acceleration=null;

if(S.lastTime!==null&&tm!==null){
interval=+(tm-S.lastTime).toFixed(4);

if(interval>0&&interval<60){
S.lastInterval=interval;
if(S.lastPrice!==null){
speed=(price-S.lastPrice)/interval;
if(S.lastSpeed!==null){
acceleration=(speed-S.lastSpeed)/interval;
}
S.lastSpeed=speed;
}
}
}

const tick={
time:tm??Date.now()/1000,
price,
interval,
speed,
acceleration
};

S.ticks.push(tick);
if(S.ticks.length>MAX_TICKS)S.ticks.shift();

S.lastPrice=price;
S.lastTime=tm;

log('PRICE TICK',{
pair:S.pair,
price,
interval,
speed,
acceleration
});

S.lastQuoteKey=key;
}
}
}

const closed=data.closed;
const seq=closed.map(direction);
const signature=[
S.pair,
data.points.length,
closed.length,
closed[closed.length-1]?.t,
closed[closed.length-1]?.c,
S.lastQuoteKey
].join('|');

if(signature!==S.lastSignature){
S.lastSignature=signature;

S.analysis={
candle:candleAnalysis(closed,profile),
tick:tickAnalysis(S.ticks)
};

log('BEHAVIOUR UPDATE',{
pair:S.pair,
historyPoints:S.points,
closedCandles:S.closedCandles,
analysis:S.analysis
});
}

const newest=closed[closed.length-1];

if(newest&&profile.lastClosedTime!==newest.t){
if(profile.lastClosedTime!==null&&profile.lastPrediction){
const actual=direction(newest);
const correct=profile.lastPrediction===actual;

profile.trained++;
if(correct)profile.correct++;
else profile.wrong++;

profile.lastResult={
predicted:profile.lastPrediction,
actual,
correct
};

log('MODEL RESULT',{
pair:S.pair,
predicted:profile.lastPrediction,
actual,
correct,
trained:profile.trained
});
}

const p=predictFrom(seq,seq.length,MODEL_WINDOW);
profile.lastPrediction=p?.prediction??null;
profile.lastClosedTime=newest.t;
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

const panel=document.createElement('div');
panel.id=ID;

panel.innerHTML=`
<div id="mh">
<b>MIZAN ADAPTIVE INTELLIGENCE <small>V1.4</small></b>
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
<div class="section">ADAPTIVE CANDLE MODEL</div>
<div class="line"><span>MARKET REGIME</span><b id="regime">--</b></div>
<div class="line"><span>MODEL EPOCH</span><b id="epoch">--</b></div>
<div class="line"><span>LAST PATTERN</span><b id="pattern">--</b></div>
<div class="line"><span>MODEL PREDICTION</span><b id="prediction">--</b></div>
<div class="line"><span>WALK-FORWARD</span><b id="walk">--</b></div>
<div class="line"><span>LIVE LEARNING</span><b id="learning">--</b></div>
<div class="line"><span>STORE MODE</span><b id="source">--</b></div>
<div class="buttons">
<button id="copy">COPY REPORT</button>
<button id="pause">PAUSE</button>
<button id="clear">CLEAR LOG</button>
</div>
<div class="note">Adaptive statistics · Read-only · No trade execution</div>
</div>`;

const style=document.createElement('style');
style.textContent=`
#${ID}{
position:fixed;z-index:2147483647;top:65px;left:7px;
width:292px;max-width:92vw;
max-height:82vh;overflow:auto;
background:rgba(10,19,30,.94);color:#eaf2ff;
border:1px solid #526b85;border-radius:12px;
box-shadow:0 5px 25px #0009;
font:12px Arial,sans-serif;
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
#${ID} .note{text-align:center;color:#91a4b9;font-size:9px;margin-top:8px}
`;

document.head.appendChild(style);
document.body.appendChild(panel);

const $=id=>panel.querySelector('#'+id);
let minimized=false;
let drag=null;

$('min').onclick=()=>{
minimized=!minimized;
$('body').style.display=minimized?'none':'block';
$('min').textContent=minimized?'+':'−';
};

$('close').onclick=()=>{
S.running=false;

clearInterval(S.timer);
clearInterval(S.uiTimer);
clearInterval(S.resourceTimer);

try{
if(typeof S.unsubscribe==='function')S.unsubscribe();
}catch(e){}

try{if(window.WebSocket===WSProxy)window.WebSocket=NativeWS;}catch(e){}
try{if(window.fetch===fetchHook)window.fetch=NativeFetch;}catch(e){}

try{
if(XMLHttpRequest.prototype.open===openHook)XMLHttpRequest.prototype.open=NativeOpen;
if(XMLHttpRequest.prototype.send===sendHook)XMLHttpRequest.prototype.send=NativeSend;
}catch(e){}

panel.remove();
style.remove();
};

$('pause').onclick=()=>{
S.running=!S.running;
$('pause').textContent=S.running?'PAUSE':'RESUME';
};

$('clear').onclick=()=>{
S.logs=[];
log('LOG CLEARED','User cleared logs');
};

function report(){
const profile=S.profiles[S.pair]||null;

return JSON.stringify({
app:'MIZAN SERVER BEHAVIOUR ANALYZER',
version:VERSION,
time:now(),
pair:S.pair,
summary:{
storeFound:S.store,
eventDriven:S.eventDriven,
historyPoints:S.points,
closedCandles:S.closedCandles,
webSocketConnections:S.ws,
webSocketMessages:S.msg,
fetchRequests:S.fetch,
xhrRequests:S.xhr,
lastPrice:S.lastPrice,
lastInterval:S.lastInterval,
resources:S.resources
},
adaptiveProfile:profile,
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
drag={
x:e.clientX-panel.offsetLeft,
y:e.clientY-panel.offsetTop
};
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
const p=S.profiles[S.pair];

$('pair').textContent=S.pair;
$('points').textContent=S.points;
$('candles').textContent=S.closedCandles;
$('ws').textContent=S.ws+' / '+S.msg;
$('net').textContent=S.fetch+' / '+S.xhr;
$('price').textContent=S.lastPrice??'--';

$('interval').textContent=S.lastInterval===null?
'--':S.lastInterval+' s';

$('speed').textContent=t?.averageSpeed===null||t?.averageSpeed===undefined?
'--':t.averageSpeed.toExponential(3);

$('accel').textContent=S.lastAcceleration===null?
'--':S.lastAcceleration.toExponential(3);

$('ticks').textContent=t?t.up+' / '+t.down+' / '+t.flat:'--';
$('reversals').textContent=t?t.reversals:'--';

$('regime').textContent=a?.regime||'--';
$('epoch').textContent=a?.modelEpoch??'--';
$('pattern').textContent=a?.prediction?.pattern||'--';

$('prediction').textContent=a?.prediction?
a.prediction.prediction+' · '+a.prediction.confidence+'%':'INSUFFICIENT DATA';

$('walk').textContent=a?.walkForward?.accuracy===null||
a?.walkForward?.accuracy===undefined?
'--':a.walkForward.accuracy+'% ('+a.walkForward.predictions+')';

$('learning').textContent=p?
p.correct+' W / '+p.wrong+' L / '+p.trained+' N':'--';

$('source').textContent=S.eventDriven?
'EVENT + POLLING':'POLLING FALLBACK';
}

log('ANALYZER STARTED',{
version:VERSION,
page:location.hostname,
mode:'READ ONLY'
});

scan();
scanResources();

S.timer=setInterval(scan,1000);
S.uiTimer=setInterval(updateUI,1000);
S.resourceTimer=setInterval(scanResources,10000);

updateUI();

})();
