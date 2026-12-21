javascript:(()=>{
'use strict';
const ID='mizan-live-data-probe-v2';
document.getElementById(ID)?.remove();
let samples=[],timer=null,closed=false,min=false;
const start=Date.now();
const root=document.createElement('div');
root.id=ID;
root.style.cssText='position:fixed;z-index:2147483647;top:60px;left:7px;width:min(355px,95vw);max-height:78vh;background:rgba(10,18,30,.97);color:#e9f5ff;border:1px solid #28a9d1;border-radius:12px;box-shadow:0 5px 25px #0009;font:12px Arial;overflow:hidden';
root.innerHTML=`
<div id="head" style="padding:10px;background:#142d43;display:flex;justify-content:space-between;touch-action:none">
<b style="color:#50d5ff">MIZAN LIVE DATA PROBE V2</b>
<span><button id="min">−</button><button id="close">×</button></span>
</div>
<div id="body" style="padding:10px;overflow:auto;max-height:65vh">
<div id="status" style="color:#ffd166">SCANNING...</div>
<div style="line-height:1.9;margin-top:8px">
<div>PAIR: <b id="pair">--</b></div>
<div>HISTORY: <b id="history">0</b></div>
<div>LAST VALUE: <b id="value">--</b></div>
<div>LAST TIME: <b id="time">--</b></div>
<div>LAST TICK: <b id="tick">--</b></div>
<div>NEW POINTS: <b id="new">0</b></div>
<div>CHANGED VALUE: <b id="changed">0</b></div>
<div>LOADED HISTORY: <b id="loaded">--</b></div>
<div>STATE NODE: <b id="state">--</b></div>
<div>WS METHODS: <b id="methods">--</b></div>
<div>ELAPSED: <b id="elapsed">0s</b></div>
</div>
<div style="height:5px;background:#293b4d;border-radius:5px;margin:8px 0">
<div id="progress" style="height:100%;width:0;background:#29c6ed"></div>
</div>
<div style="display:flex;gap:6px">
<button id="copy" style="flex:1;background:#087d9e;color:white">COPY REPORT</button>
<button id="again" style="flex:1;background:#34465c;color:white">RESCAN</button>
</div>
<div id="message" style="margin-top:8px;color:#9bbbd0">২০ সেকেন্ড পর্যবেক্ষণ চলছে...</div>
</div>`;
document.body.appendChild(root);
const $=id=>root.querySelector('#'+id);
root.querySelectorAll('button').forEach(b=>b.style.cssText+=';border:0;border-radius:5px;padding:7px;color:white;font-weight:bold');
function findFiber(){
const graph=document.querySelector('#graph');
if(!graph)return null;
const els=[graph,...graph.querySelectorAll('*')].slice(0,500);
for(const el of els){
let keys=[];
try{keys=Object.keys(el)}catch(e){}
const k=keys.find(x=>x.startsWith('__reactFiber$'));
if(k){
let f=el[k],depth=0;
while(f&&depth<40){
const p=f.memoizedProps||f.pendingProps;
if(p&&Array.isArray(p.historyPoints))return {fiber:f,props:p,depth};
f=f.return;
depth++;
}
}
}
return null;
}
function safeValue(v){
if(v===null||v===undefined)return null;
if(typeof v==='number'||typeof v==='string'||typeof v==='boolean')return v;
return '[object]';
}
function inspect(){
const found=findFiber();
if(!found)return {found:false};
const p=found.props;
const f=found.fiber;
const arr=p.historyPoints||[];
const last=arr[arr.length-1]||null;
const previous=arr[arr.length-2]||null;
const sn=f.stateNode;
const state=f.memoizedState;
const loaded=state?.loadedHistory??null;
const methods={};
for(const k of ['wsUpdateQuotes','wsUpdateHistory','wsLoadHistory','wsLoadHistoryArr']){
methods[k]=!!(sn&&typeof sn[k]==='function');
}
const points=arr.slice(-10).map(x=>({
value:safeValue(x?.value),
time:safeValue(x?.time),
tick:safeValue(x?.tick)
}));
return {
found:true,
pair:safeValue(p.symbol),
chartId:safeValue(p.chartId),
chartType:safeValue(p.chartType),
chartPeriod:safeValue(p.chartPeriod),
historyLength:arr.length,
last:last?{value:safeValue(last.value),time:safeValue(last.time),tick:safeValue(last.tick)}:null,
previous:previous?{value:safeValue(previous.value),time:safeValue(previous.time),tick:safeValue(previous.tick)}:null,
loadedHistory:typeof loaded==='object'?Object.keys(loaded).slice(0,30):safeValue(loaded),
stateNode:!!sn,
methods,
last10:points
};
}
function run(){
if(closed)return;
const d=inspect();
const prev=samples[samples.length-1]?.data;
let added=0,changed=false;
if(d.found&&prev?.found){
added=Math.max(0,d.historyLength-prev.historyLength);
changed=JSON.stringify(d.last)!==JSON.stringify(prev.last);
}
samples.push({time:new Date().toISOString(),data:d,added,changed});
if(samples.length>30)samples.shift();
$('status').textContent=!d.found?'REACT HISTORY NOT FOUND':d.historyLength?'LIVE HISTORY FOUND':'HISTORY EMPTY';
$('pair').textContent=d.pair??'--';
$('history').textContent=d.historyLength??0;
$('value').textContent=d.last?.value??'--';
$('time').textContent=d.last?.time??'--';
$('tick').textContent=d.last?.tick??'--';
$('new').textContent=samples.reduce((a,x)=>a+x.added,0);
$('changed').textContent=samples.filter(x=>x.changed).length;
$('loaded').textContent=JSON.stringify(d.loadedHistory??'--').slice(0,100);
$('state').textContent=d.stateNode?'FOUND':'NOT FOUND';
$('methods').textContent=d.methods?Object.entries(d.methods).filter(x=>x[1]).map(x=>x[0]).join(', ')||'NONE':'--';
const sec=Math.round((Date.now()-start)/1000);
$('elapsed').textContent=sec+'s';
$('progress').style.width=Math.min(100,sec/20*100)+'%';
if(sec>=20){
clearInterval(timer);
$('status').textContent='PROBE COMPLETE';
$('message').textContent='COPY REPORT চাপুন এবং সম্পূর্ণ রিপোর্ট পাঠান।';
}
}
function report(){
return JSON.stringify({
diagnostic:'MIZAN LIVE DATA PROBE V2',
version:'2.0',
page:location.origin+location.pathname,
durationSeconds:Math.round((Date.now()-start)/1000),
sampleCount:samples.length,
summary:{
historyFound:samples.some(x=>x.data.found),
pairs:[...new Set(samples.map(x=>x.data.pair).filter(Boolean))],
historyLengths:samples.map(x=>x.data.historyLength??0),
newPoints:samples.reduce((a,x)=>a+x.added,0),
changedLastValueCount:samples.filter(x=>x.changed).length
},
samples,
note:'Read-only inspection. No chart methods invoked. No trading, requests, storage writes or reloads.'
},null,2);
}
function scan(){
clearInterval(timer);
samples=[];
$('message').textContent='নতুন স্ক্যান চলছে...';
run();
timer=setInterval(run,1000);
}
$('copy').onclick=async()=>{
const s=report();
try{
await navigator.clipboard.writeText(s);
$('message').textContent='রিপোর্ট কপি হয়েছে। এখানে পেস্ট করুন।';
}catch(e){
const t=document.createElement('textarea');
t.value=s;root.appendChild(t);t.select();
try{document.execCommand('copy');$('message').textContent='রিপোর্ট কপি হয়েছে।'}
catch(x){$('message').textContent='Copy ব্যর্থ হয়েছে।'}
t.remove();
}
};
$('again').onclick=scan;
$('close').onclick=()=>{closed=true;clearInterval(timer);root.remove()};
$('min').onclick=()=>{min=!min;$('body').style.display=min?'none':'block'};
let drag=null;
$('head').addEventListener('pointerdown',e=>{
if(e.target.closest('button'))return;
drag={x:e.clientX-root.offsetLeft,y:e.clientY-root.offsetTop};
$('head').setPointerCapture(e.pointerId);
});
$('head').addEventListener('pointermove',e=>{
if(!drag)return;
root.style.left=Math.max(0,Math.min(innerWidth-root.offsetWidth,e.clientX-drag.x))+'px';
root.style.top=Math.max(0,Math.min(innerHeight-40,e.clientY-drag.y))+'px';
});
$('head').addEventListener('pointerup',()=>drag=null);
$('head').addEventListener('pointercancel',()=>drag=null);
scan();
})();
