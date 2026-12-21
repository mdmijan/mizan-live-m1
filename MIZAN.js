javascript:(()=>{
'use strict';
const ID='mizan-server-v12';
document.getElementById(ID)?.remove();
const VERSION='1.2';
const MAX_LOG=1000;
const S={
running:true,pair:'UNKNOWN',store:false,ws:0,msg:0,fetch:0,xhr:0,
points:0,candles:0,lastPrice:null,lastTime:null,lastInterval:null,
logs:[],history:[],patterns:{},lastSignature:'',lastQuoteKey:'',
socketUrls:[],resourceUrls:[],analysis:null
};
const NativeWS=window.WebSocket;
const NativeFetch=window.fetch;
const NativeOpen=XMLHttpRequest.prototype.open;
const NativeSend=XMLHttpRequest.prototype.send;
const safe=(v,n=120)=>String(v??'').slice(0,n);
const now=()=>new Date().toISOString();
function log(type,data){
if(!S.running)return;
S.logs.push({time:now(),type,data});
if(S.logs.length>MAX_LOG)S.logs.shift();
}
function cleanUrl(u){
try{
let x=new URL(u,location.href);
return x.origin+x.pathname;
}catch(e){return safe(u,200)}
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
if(keys.includes(k.toLowerCase())&&(typeof val==='string'||typeof val==='number'))
out[k]=val;
else if(val&&typeof val==='object')walk(val,d+1);
if(Object.keys(out).length>=35)return;
}
}
walk(v,0);
return out;
}
function inspectMessage(data){
try{
let str=typeof data==='string'?data:'';
if(!str||str.length>200000)return;
let obj=JSON.parse(str);
let found=allowedData(obj);
if(Object.keys(found).length){
S.msg++;
log('WS DATA',found);
}
}catch(e){}
}
function observeSocket(ws,url){
S.ws++;
let u=cleanUrl(url);
if(!S.socketUrls.includes(u))S.socketUrls.push(u);
log('WS CONNECT',u);
ws.addEventListener('open',()=>log('WS OPEN',u));
ws.addEventListener('message',e=>inspectMessage(e.data));
ws.addEventListener('close',e=>log('WS CLOSE',{url:u,code:e.code}));
ws.addEventListener('error',()=>log('WS ERROR',u));
}
let WSProxy=new Proxy(NativeWS,{
construct(target,args){
let ws=Reflect.construct(target,args,target);
try{observeSocket(ws,args[0])}catch(e){}
return ws;
}
});
try{window.WebSocket=WSProxy}catch(e){log('WS HOOK ERROR',String(e))}
async function fetchHook(...args){
let url=typeof args[0]==='string'?args[0]:args[0]?.url;
let start=Date.now();
try{
let r=await NativeFetch.apply(this,args);
S.fetch++;
log('FETCH',{url:cleanUrl(url),status:r.status,ms:Date.now()-start});
return r;
}catch(e){
log('FETCH ERROR',{url:cleanUrl(url),error:safe(e)});
throw e;
}
}
try{window.fetch=fetchHook}catch(e){}
function openHook(method,url,...rest){
this.__mizan={method:safe(method),url:cleanUrl(url),start:Date.now()};
return NativeOpen.call(this,method,url,...rest);
}
function sendHook(...args){
let info=this.__mizan;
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
}catch(e){log('XHR HOOK ERROR',String(e))}
function findStore(){
let root=document.querySelector('#graph');
if(!root)return null;
for(let el of [root,...root.querySelectorAll('*')]){
for(let k of Object.keys(el)){
if(!k.startsWith('__react'))continue;
for(let f=el[k];f;f=f.return){
if(f.memoizedProps?.symbol)S.pair=f.memoizedProps.symbol;
for(let h=f.memoizedState;h;h=h.next){
let v=h.memoizedState;
let candidate=v&&v[1]&&v[1][0];
if(candidate&&typeof candidate.getState==='function')return candidate;
if(v&&typeof v.getState==='function')return v;
}
}
}
}
return null;
}
function getTime(v){
let n=Number(v);
if(!Number.isFinite(n))return null;
if(n>1e12)n/=1000;
return n;
}
function pointValue(p){
if(Array.isArray(p)){
let t=getTime(p[0]),v=Number(p[1]);
return t!==null&&Number.isFinite(v)?{t,v}:null;
}
if(!p||typeof p!=='object')return null;
let t=getTime(p.time??p.timestamp??p.date??p.x);
let v=Number(p.value??p.price??p.close??p.y);
return t!==null&&Number.isFinite(v)?{t,v}:null;
}
function getCandles(g,q){
let all=[];
let sources=[g?.plot?.initialPoints,g?.initialPoints,g?.historyPoints];
for(let src of sources){
if(Array.isArray(src)){
for(let p of src){
let z=pointValue(p);
if(z)all.push(z);
}
}
}
if(q){
let t=getTime(q.time),v=Number(q.price);
if(t!==null&&Number.isFinite(v))all.push({t,v});
}
let seen=new Map();
for(let p of all)seen.set(Math.round(p.t*1000)+'_'+p.v,p);
all=[...seen.values()].sort((a,b)=>a.t-b.t);
let map=new Map();
for(let p of all){
let minute=Math.floor(p.t/60)*60;
let c=map.get(minute);
if(!c)map.set(minute,{t:minute,o:p.v,h:p.v,l:p.v,c:p.v,n:1});
else{
c.h=Math.max(c.h,p.v);
c.l=Math.min(c.l,p.v);
c.c=p.v;
c.n++;
}
}
return {points:all,candles:[...map.values()].sort((a,b)=>a.t-b.t)};
}
function analyze(candles){
let a=candles.slice(-300);
let seq=a.map(c=>c.c>=c.o?'G':'R');
let transitions={GG:0,GR:0,RG:0,RR:0};
for(let i=1;i<seq.length;i++)transitions[seq[i-1]+seq[i]]++;
let alternations=0,runs=0;
for(let i=1;i<seq.length;i++){
if(seq[i]!==seq[i-1])alternations++;
else runs++;
}
let triples={};
for(let i=2;i<seq.length;i++){
let p=seq.slice(i-2,i).join('');
if(!triples[p])triples[p]={total:0,nextG:0,nextR:0};
triples[p].total++;
triples[p][seq[i]==='G'?'nextG':'nextR']++;
}
let current=seq.slice(-2).join('');
let t=triples[current];
let probability=t?{
pattern:current,total:t.total,
green:(t.nextG/t.total*100).toFixed(1),
red:(t.nextR/t.total*100).toFixed(1)
}:null;
let last=seq.slice(-12).join('');
return {
sample:a.length,green:seq.filter(x=>x==='G').length,
red:seq.filter(x=>x==='R').length,
alternationRate:seq.length>1?(alternations/(seq.length-1)*100).toFixed(1):'0',
transitions,triples,latestSequence:last,
currentPattern:probability
};
}
function scan(){
if(!S.running)return;
try{
let store=findStore();
if(!store)return;
let st=store.getState();
let graph=st?.chartSettings?.chartById?.graph;
if(!graph)return;
S.store=true;
let pair=graph.symbol||S.pair;
if(pair&&pair!==S.pair){
S.pair=pair;
S.lastSignature='';
S.lastQuoteKey='';
log('PAIR CHANGE',pair);
}
let q=st?.quotes?.quoteBySymbol?.[pair];
let data=getCandles(graph,q);
S.points=data.points.length;
S.candles=data.candles.length;
let last=data.points[data.points.length-1];
let quote=q?{time:q.time,price:q.price}:null;
if(quote&&quote.price!==undefined){
let key=String(quote.time)+'_'+String(quote.price);
if(key!==S.lastQuoteKey){
let tm=getTime(quote.time);
if(S.lastPrice!==null&&tm!==null&&S.lastTime!==null){
S.lastInterval=+(tm-S.lastTime).toFixed(3);
}
S.history.push({time:now(),quoteTime:quote.time,price:quote.price,interval:S.lastInterval});
if(S.history.length>MAX_LOG)S.history.shift();
log('LIVE QUOTE',{pair,price:quote.price,time:quote.time,interval:S.lastInterval});
S.lastPrice=quote.price;
S.lastTime=tm;
S.lastQuoteKey=key;
}
}
let sig=[pair,data.points.length,last?.t,last?.v,data.candles.length].join('|');
if(sig!==S.lastSignature){
S.lastSignature=sig;
S.analysis=analyze(data.candles);
log('CHART UPDATE',{
pair,points:S.points,candles:S.candles,
last:last?{time:last.t,price:last.v}:null,
analysis:S.analysis
});
}
}catch(e){
log('SCAN ERROR',safe(e));
}
}
function scanResources(){
try{
let entries=performance.getEntriesByType('resource');
let urls=[];
for(let e of entries){
if(/wss?:|socket|quote|price|history|candle|market/i.test(e.name)){
let u=cleanUrl(e.name);
if(!urls.includes(u))urls.push(u);
}
}
S.resourceUrls=urls.slice(-100);
}catch(e){}
}
const panel=document.createElement('div');
panel.id=ID;
panel.innerHTML=`
<div id="mh">
<b>MIZAN SERVER ANALYZER <small>V1.2</small></b>
<span id="mmin">−</span><span id="mclose">×</span>
</div>
<div id="mbody">
<div class="line"><span>PAIR</span><b id="pair">--</b></div>
<div class="grid">
<div><small>HISTORY</small><b id="points">0</b></div>
<div><small>CANDLES</small><b id="candles">0</b></div>
<div><small>WS / MSG</small><b id="ws">0 / 0</b></div>
<div><small>FETCH / XHR</small><b id="net">0 / 0</b></div>
</div>
<div class="line"><span>LIVE PRICE</span><b id="price">--</b></div>
<div class="line"><span>QUOTE INTERVAL</span><b id="interval">--</b></div>
<div class="line"><span>ALTERNATION</span><b id="alt">--</b></div>
<div class="line"><span>LAST PATTERN</span><b id="pattern">--</b></div>
<div class="line"><span>HISTORICAL NEXT G / R</span><b id="prob">--</b></div>
<div class="line"><span>DATA SOURCE</span><b id="source">WAITING</b></div>
<div class="buttons">
<button id="copy">COPY REPORT</button>
<button id="pause">PAUSE</button>
<button id="clear">CLEAR LOG</button>
</div>
<div class="note">Read-only analysis · No trade execution</div>
</div>`;
const style=document.createElement('style');
style.textContent=`
#${ID}{position:fixed;z-index:2147483647;top:70px;left:8px;width:285px;
max-width:90vw;background:rgba(12,19,29,.91);color:#e8f1ff;
border:1px solid #52677e;border-radius:12px;box-shadow:0 5px 25px #0008;
font:12px Arial,sans-serif;backdrop-filter:blur(12px);overflow:hidden}
#${ID} #mh{height:34px;padding:0 9px;display:flex;align-items:center;
gap:10px;background:#1b2c40;touch-action:none;cursor:move}
#${ID} #mh b{font-size:12px;flex:1}
#${ID} #mh small{color:#7fe3bc}
#${ID} #mh span{font-size:20px;cursor:pointer;padding:0 4px}
#${ID} #mbody{padding:10px}
#${ID} .line{display:flex;justify-content:space-between;gap:8px;
padding:5px 2px;border-bottom:1px solid #ffffff18}
#${ID} .line span,#${ID} .grid small{color:#9eb2c9}
#${ID} .line b{color:#7fe3bc;text-align:right;overflow-wrap:anywhere}
#${ID} .grid{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin:9px 0}
#${ID} .grid div{background:#ffffff0d;border-radius:7px;padding:7px}
#${ID} .grid small{display:block;font-size:9px}
#${ID} .grid b{font-size:17px;display:block;margin-top:3px}
#${ID} .buttons{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:10px}
#${ID} button{background:#29445e;color:white;border:1px solid #57738e;
border-radius:6px;padding:8px 3px;font-size:10px}
#${ID} .note{text-align:center;color:#91a4b9;font-size:9px;margin-top:8px}
`;
document.head.appendChild(style);
document.body.appendChild(panel);
const $=id=>panel.querySelector('#'+id);
let minimized=false;
$('mmin').onclick=()=>{
minimized=!minimized;
$('mbody').style.display=minimized?'none':'block';
$('mmin').textContent=minimized?'+':'−';
};
$('mclose').onclick=()=>{
S.running=false;
try{if(window.WebSocket===WSProxy)window.WebSocket=NativeWS}catch(e){}
try{if(window.fetch===fetchHook)window.fetch=NativeFetch}catch(e){}
try{if(XMLHttpRequest.prototype.open===openHook)XMLHttpRequest.prototype.open=NativeOpen;
if(XMLHttpRequest.prototype.send===sendHook)XMLHttpRequest.prototype.send=NativeSend}catch(e){}
panel.remove();style.remove();
};
$('pause').onclick=()=>{
S.running=!S.running;
$('pause').textContent=S.running?'PAUSE':'RESUME';
};
$('clear').onclick=()=>{
S.logs=[];S.history=[];log('LOG CLEARED','User cleared logs');
};
function report(){
return JSON.stringify({
app:'MIZAN SERVER BEHAVIOUR ANALYZER',
version:VERSION,time:now(),pair:S.pair,
summary:{
storeFound:S.store,historyPoints:S.points,candles:S.candles,
webSocketConnections:S.ws,webSocketMessages:S.msg,
fetchRequests:S.fetch,xhrRequests:S.xhr,
lastPrice:S.lastPrice,lastQuoteInterval:S.lastInterval,
resourceUrls:S.resourceUrls
},
analysis:S.analysis,
quoteHistory:S.history,
logs:S.logs
},null,2);
}
$('copy').onclick=async()=>{
try{
await navigator.clipboard.writeText(report());
$('copy').textContent='COPIED ✓';
setTimeout(()=>$('copy').textContent='COPY REPORT',1500);
}catch(e){
let ta=document.createElement('textarea');
ta.value=report();panel.appendChild(ta);ta.select();
document.execCommand('copy');ta.remove();
$('copy').textContent='COPIED ✓';
}
};
let drag=null;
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
$('pair').textContent=S.pair;
$('points').textContent=S.points;
$('candles').textContent=S.candles;
$('ws').textContent=S.ws+' / '+S.msg;
$('net').textContent=S.fetch+' / '+S.xhr;
$('price').textContent=S.lastPrice??'--';
$('interval').textContent=S.lastInterval===null?'--':S.lastInterval+' sec';
let a=S.analysis;
$('alt').textContent=a?a.alternationRate+'%':'--';
$('pattern').textContent=a?.currentPattern?.pattern||'--';
$('prob').textContent=a?.currentPattern?
a.currentPattern.green+'% / '+a.currentPattern.red+'%':'INSUFFICIENT DATA';
$('source').textContent=S.store?'REACT STORE + QUOTE':'SEARCHING';
}
scan();
scanResources();
let scanTimer=setInterval(scan,1000);
let uiTimer=setInterval(updateUI,1000);
let resourceTimer=setInterval(scanResources,10000);
log('ANALYZER STARTED',{version:VERSION,page:location.hostname});
updateUI();
})();
