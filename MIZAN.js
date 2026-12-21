javascript:(()=>{
'use strict';
const ID='mizan-server-behaviour-v1';
document.getElementById(ID)?.remove();

const MAX=500;
let logs=[],paused=false,wsCount=0,msgCount=0,reqCount=0;
let store=null,pair='UNKNOWN',historyCount=0,observer=null;
const NativeWS=window.WebSocket;
const NativeFetch=window.fetch;
const NativeXHR=window.XMLHttpRequest;
const started=new Date().toISOString();

const d=document.createElement('div');
d.id=ID;
d.style.cssText='position:fixed;top:8px;left:5px;width:min(365px,94vw);max-height:82vh;overflow:auto;z-index:2147483647;background:rgba(7,13,20,.96);color:#e9f4ff;border:1px solid #16d9a4;border-radius:9px;font:11px monospace;box-shadow:0 4px 20px #0009';

d.innerHTML=`
<div id="mbHead" style="padding:9px;background:#14262e;touch-action:none">
<b style="color:#27e7ae">MIZAN SERVER BEHAVIOUR V1.0</b>
<button id="mbClose" style="float:right;background:#713;color:white;border:0">×</button>
</div>
<div style="padding:9px">
<div id="mbStatus">STARTING...</div>
<hr style="border-color:#345">
<div id="mbPair">PAIR: --</div>
<div id="mbHistory">HISTORY: --</div>
<div id="mbWS">WEBSOCKET: --</div>
<div id="mbMsg">INCOMING MESSAGES: --</div>
<div id="mbReq">NETWORK REQUESTS: --</div>
<div id="mbPattern" style="margin-top:8px;color:#ffd66e">BEHAVIOUR: COLLECTING</div>
<hr style="border-color:#345">
<div style="display:flex;gap:5px;flex-wrap:wrap">
<button id="mbPause">PAUSE</button>
<button id="mbCopy">COPY REPORT</button>
<button id="mbClear">CLEAR LOG</button>
</div>
<div id="mbLog" style="margin-top:8px;max-height:220px;overflow:auto;white-space:pre-wrap;color:#a9c6d5"></div>
<div style="margin-top:8px;color:#91a4b5">READ ONLY · INCOMING DATA ONLY · NO TRADING</div>
</div>`;
document.body.append(d);

const $=id=>document.getElementById(id);
const css='background:#263b43;color:white;border:1px solid #587;border-radius:4px;padding:5px;font:10px monospace';
['mbPause','mbCopy','mbClear'].forEach(id=>$(id).style.cssText=css);

function add(type,data){
if(paused)return;
let item={time:new Date().toISOString(),type,data};
logs.push(item);
if(logs.length>MAX)logs.shift();
renderLogs();
}

function renderLogs(){
$('mbLog').textContent=logs.slice(-35).reverse().map(v=>{
return '['+v.type+'] '+v.time.slice(11,19)+' '+JSON.stringify(v.data);
}).join('\n');
}

function safeURL(url){
try{
let u=new URL(String(url),location.href);
return u.origin+u.pathname;
}catch(e){return String(url).split('?')[0].slice(0,180)}
}

function extract(obj,out,depth=0){
if(depth>5||out.length>=12||obj==null)return;
if(typeof obj==='string'){
if(obj.length>150000)return;
try{extract(JSON.parse(obj),out,depth+1)}catch(e){}
return;
}
if(Array.isArray(obj)){
for(let v of obj.slice(0,30))extract(v,out,depth+1);
return;
}
if(typeof obj!=='object')return;
for(let [k,v] of Object.entries(obj).slice(0,80)){
let key=k.toLowerCase();
if(/password|token|secret|auth|cookie|session|credential|user|account/.test(key))continue;
if(/price|value|rate|quote|symbol|asset|time|timestamp|volume|open|close|high|low/.test(key)){
if(typeof v==='string'||typeof v==='number'||typeof v==='boolean'){
out.push({field:k,value:String(v).slice(0,80)});
}
}
if(typeof v==='object')extract(v,out,depth+1);
}
}

function observeSocket(ws,url){
wsCount++;
add('WS OPEN',{url:safeURL(url),state:'OPEN'});
ws.addEventListener('message',e=>{
if(paused)return;
msgCount++;
let fields=[];
extract(e.data,fields);
add('WS IN',{url:safeURL(url),bytes:typeof e.data==='string'?e.data.length:e.data?.size||0,fields});
});
ws.addEventListener('close',e=>{
add('WS CLOSE',{url:safeURL(url),code:e.code,reason:String(e.reason||'').slice(0,80)});
});
ws.addEventListener('error',()=>{
add('WS ERROR',{url:safeURL(url)});
});
}

try{
class MizanWebSocket extends NativeWS{
constructor(url,protocols){
if(protocols===undefined)super(url);
else super(url,protocols);
observeSocket(this,url);
}
}
Object.setPrototypeOf(MizanWebSocket,NativeWS);
MizanWebSocket.prototype=NativeWS.prototype;
window.WebSocket=MizanWebSocket;
}catch(e){
add('WS HOOK ERROR',{message:String(e)});
}

try{
window.fetch=function(...args){
let url=safeURL(args[0]?.url||args[0]);
reqCount++;
add('FETCH',{url});
return NativeFetch.apply(this,args).then(response=>{
add('FETCH RESPONSE',{url,status:response.status,ok:response.ok});
return response;
},error=>{
add('FETCH ERROR',{url,message:String(error).slice(0,100)});
throw error;
});
};
}catch(e){}

try{
NativeXHR.prototype.open=function(method,url,...args){
this.__mizanURL=safeURL(url);
this.__mizanMethod=String(method);
return this.__mizanOpen.call(this,method,url,...args);
};
if(!NativeXHR.prototype.__mizanOpen){
NativeXHR.prototype.__mizanOpen=NativeXHR.prototype.open;
NativeXHR.prototype.open=function(method,url,...args){
this.__mizanURL=safeURL(url);
this.__mizanMethod=String(method);
return this.__mizanOpen.call(this,method,url,...args);
};
}
NativeXHR.prototype.send=function(...args){
reqCount++;
add('XHR',{method:this.__mizanMethod||'?',url:this.__mizanURL||'?'});
this.addEventListener('load',()=>{
add('XHR RESPONSE',{url:this.__mizanURL,status:this.status});
},{once:true});
return this.__mizanSend.apply(this,args);
};
if(!NativeXHR.prototype.__mizanSend)
NativeXHR.prototype.__mizanSend=NativeXHR.prototype.send;
}catch(e){}

function findStore(){
let root=document.querySelector('#graph');
if(!root)return null;
for(let el of[root,...root.querySelectorAll('*')]){
for(let key of Object.keys(el)){
if(!key.startsWith('__react'))continue;
for(let f=el[key];f;f=f.return){
if(f.memoizedProps?.symbol)pair=f.memoizedProps.symbol;
let plot=f.stateNode?.plot;
if(plot?.initialPoints){
historyCount=plot.initialPoints.length;
}
for(let h=f.memoizedState;h;h=h.next){
let v=h.memoizedState;
let s=v&&v[1]&&v[1][0];
if(s?.getState)return s;
if(v?.getState)return v;
}
}
}
}
return null;
}

function scanStore(){
try{
store=findStore()||store;
if(!store)return;
let st=store.getState();
let g=st?.chartSettings?.chartById?.graph;
if(!g)return;
pair=g.symbol||pair;
let pts=g.historyPoints||[];
historyCount=pts.length;
let q=st?.quotes?.quoteBySymbol?.[pair];
let price=q?.price;
let time=q?.time;
$('mbPair').textContent='PAIR: '+pair;
$('mbHistory').textContent='HISTORY POINTS: '+historyCount;
add('STORE SNAPSHOT',{
pair,
historyPoints:historyCount,
quote:price==null?null:{price,time}
});
}catch(e){}
}

function scanResources(){
let entries=performance.getEntriesByType('resource');
let relevant=entries.filter(e=>/wss?:|socket|quote|history|candle|chart/i.test(e.name));
$('mbWS').textContent='WEBSOCKET RESOURCES: '+entries.filter(e=>e.name.startsWith('ws')).length;
return relevant.slice(-80).map(e=>({
name:safeURL(e.name),
type:e.initiatorType,
duration:Math.round(e.duration)
}));
}

function report(){
return{
app:'MIZAN SERVER BEHAVIOUR ANALYZER V1.0',
started,
reportTime:new Date().toISOString(),
page:location.origin+location.pathname,
pair,
historyPoints:historyCount,
websocketConnectionsObserved:wsCount,
incomingMessagesObserved:msgCount,
networkRequestsObserved:reqCount,
resourceEntries:scanResources(),
logs
};
}

$('mbPause').onclick=()=>{
paused=!paused;
$('mbPause').textContent=paused?'RESUME':'PAUSE';
$('mbStatus').textContent=paused?'PAUSED':'MONITORING';
};

$('mbCopy').onclick=async()=>{
let txt=JSON.stringify(report(),null,2);
try{
await navigator.clipboard.writeText(txt);
$('mbStatus').textContent='REPORT COPIED';
}catch(e){
let t=document.createElement('textarea');
t.value=txt;
document.body.append(t);
t.select();
document.execCommand('copy');
t.remove();
$('mbStatus').textContent='REPORT COPIED';
}
};

$('mbClear').onclick=()=>{
logs=[];
renderLogs();
$('mbStatus').textContent='LOG CLEARED';
};

let drag=null;
$('mbHead').addEventListener('pointerdown',e=>{
if(e.target.id==='mbClose')return;
drag={x:e.clientX-d.offsetLeft,y:e.clientY-d.offsetTop};
$('mbHead').setPointerCapture(e.pointerId);
});
$('mbHead').addEventListener('pointermove',e=>{
if(!drag)return;
d.style.left=Math.max(0,e.clientX-drag.x)+'px';
d.style.top=Math.max(0,e.clientY-drag.y)+'px';
});
$('mbHead').addEventListener('pointerup',()=>drag=null);
$('mbHead').addEventListener('pointercancel',()=>drag=null);

let timer=setInterval(()=>{
scanStore();
let resources=scanResources();
$('mbWS').textContent='WS CONNECTIONS: '+wsCount+' | RESOURCES: '+resources.length;
$('mbMsg').textContent='INCOMING MESSAGES: '+msgCount;
$('mbReq').textContent='NETWORK EVENTS: '+reqCount;
$('mbPattern').textContent='OBSERVED EVENTS: '+logs.length+' | '+(paused?'PAUSED':'MONITORING');
$('mbStatus').textContent=store?'STORE CONNECTED':'WAITING FOR STORE';
},2000);

$('mbClose').onclick=()=>{
clearInterval(timer);
if(window.WebSocket===MizanWebSocket)window.WebSocket=NativeWS;
if(window.fetch!==NativeFetch)window.fetch=NativeFetch;
d.remove();
};

scanStore();
add('START',{page:location.origin+location.pathname});
})();
