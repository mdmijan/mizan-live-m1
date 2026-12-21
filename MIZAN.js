javascript:(()=>{
'use strict';
const ID='mizan-store-discovery-v1';
document.getElementById(ID)?.remove();
const VERSION='1.0';
const started=Date.now();
const samples=[];
let timer=null,closed=false,minimized=false;
const root=document.createElement('div');
root.id=ID;
root.style.cssText='position:fixed;z-index:2147483647;top:55px;left:8px;width:min(350px,94vw);max-height:78vh;background:rgba(12,18,30,.96);color:#e8f1ff;border:1px solid #3985a8;border-radius:12px;box-shadow:0 5px 25px #0009;font:12px Arial;overflow:hidden;backdrop-filter:blur(12px)';
root.innerHTML=`
<div id="msd-head" style="padding:10px;background:#142b40;display:flex;justify-content:space-between;align-items:center;touch-action:none">
<b style="color:#58d5ff">MIZAN STORE DISCOVERY V1</b>
<span>
<button id="msd-min">−</button>
<button id="msd-close">×</button>
</span>
</div>
<div id="msd-body" style="padding:10px;overflow:auto;max-height:65vh">
<div id="msd-status" style="color:#ffd166">INITIALIZING...</div>
<div style="margin-top:8px;line-height:1.8">
<div>GRAPH: <b id="msd-graph">--</b></div>
<div>CANVAS: <b id="msd-canvas">--</b></div>
<div>REACT NODES: <b id="msd-react">0</b></div>
<div>DATA CANDIDATES: <b id="msd-candidates">0</b></div>
<div>CHANGED SAMPLES: <b id="msd-changes">0</b></div>
<div>ELAPSED: <b id="msd-time">0s</b></div>
</div>
<div style="margin-top:10px;color:#9bbbd0">২০ সেকেন্ড চার্ট পর্যবেক্ষণ চলছে...</div>
<div style="height:5px;background:#26384b;border-radius:5px;margin-top:8px;overflow:hidden">
<div id="msd-progress" style="height:100%;width:0%;background:#35c9ff"></div>
</div>
<div style="display:flex;gap:6px;margin-top:12px">
<button id="msd-copy" style="flex:1;background:#087d9e;color:white">COPY REPORT</button>
<button id="msd-rescan" style="flex:1;background:#34465c;color:white">RESCAN</button>
</div>
<div id="msd-message" style="margin-top:8px;color:#9bbbd0"></div>
</div>`;
document.body.appendChild(root);
const $=id=>root.querySelector('#msd-'+id);
root.querySelectorAll('button').forEach(b=>b.style.cssText+='border:0;border-radius:5px;padding:6px 9px;color:white;font-weight:bold');
function safeName(k){
return /history|initial|point|candle|quote|price|tick|chart|series|symbol|store|graph|time|ohlc|data/i.test(k);
}
function cleanUrl(url){
try{
const u=new URL(url,location.href);
return u.origin+u.pathname;
}catch(e){return String(url).split('?')[0].slice(0,180)}
}
function inspect(){
const graph=document.querySelector('#graph');
const canvases=graph?graph.querySelectorAll('canvas'):[];
const reactElements=[];
const candidateMap=new Map();
let nodeCount=0;
function inspectObject(obj,path,depth,seen){
if(!obj||typeof obj!=='object'||depth>8||seen.has(obj)||nodeCount>2500)return;
seen.add(obj);
nodeCount++;
let keys=[];
try{keys=Object.keys(obj).slice(0,100)}catch(e){}
const interesting=keys.filter(safeName);
if(interesting.length){
const key=path+' ['+interesting.slice(0,20).join(', ')+']';
if(!candidateMap.has(key))candidateMap.set(key,{path,keys:interesting.slice(0,30)});
}
if(Array.isArray(obj)&&obj.length>=5){
let good=0,example=null;
for(let i=Math.max(0,obj.length-5);i<obj.length;i++){
const item=obj[i];
if(item&&typeof item==='object'){
const ik=Object.keys(item).slice(0,30);
if(ik.some(k=>/time|price|value|open|close|high|low|timestamp|date|x|y/i.test(k))){
good++;
example=ik;
}
}
}
if(good>=2){
candidateMap.set(path,{path,arrayLength:obj.length,itemKeys:example||[]});
}
}
for(const k of keys){
if(!safeName(k)&&!Array.isArray(obj[k]))continue;
let value;
try{value=obj[k]}catch(e){continue}
if(value&&typeof value==='object'){
inspectObject(value,path+'.'+k,depth+1,seen);
}
}
if(Array.isArray(obj)){
for(let i=Math.max(0,obj.length-5);i<obj.length;i++){
const v=obj[i];
if(v&&typeof v==='object')inspectObject(v,path+'['+i+']',depth+1,seen);
}
}
}
if(graph){
const elements=[graph,...graph.querySelectorAll('*')].slice(0,500);
for(const el of elements){
let keys=[];
try{keys=Object.keys(el)}catch(e){}
const rk=keys.find(k=>k.startsWith('__reactFiber$')||k.startsWith('__reactInternalInstance$')||k.startsWith('__reactProps$'));
if(!rk)continue;
reactElements.push(el);
let fiber;
try{fiber=el[rk]}catch(e){}
let depth=0;
while(fiber&&depth<35){
const base='ReactFiber'+reactElements.length+'.'+depth;
try{
inspectObject(fiber.memoizedProps,base+'.props',0,new WeakSet());
inspectObject(fiber.memoizedState,base+'.state',0,new WeakSet());
inspectObject(fiber.pendingProps,base+'.pending',0,new WeakSet());
if(fiber.stateNode&&typeof fiber.stateNode==='object'){
inspectObject(fiber.stateNode,base+'.stateNode',0,new WeakSet());
}
}catch(e){}
fiber=fiber.return;
depth++;
}
}
}
let globalCandidates=[];
try{
globalCandidates=Object.keys(window).filter(k=>safeName(k)).slice(0,100);
}catch(e){}
let resources=[];
try{
resources=performance.getEntriesByType('resource')
.filter(x=>/chart|quote|history|candle|price|market|socket|feed|tick|graph/i.test(x.name))
.slice(-60)
.map(x=>cleanUrl(x.name));
}catch(e){}
const canvasInfo=[];
for(const c of canvases){
const r=c.getBoundingClientRect();
canvasInfo.push({
width:c.width,height:c.height,
cssWidth:Math.round(r.width),cssHeight:Math.round(r.height)
});
}
const result={
time:new Date().toISOString(),
pair:document.body.innerText.match(/\b[A-Z]{3,8}_otc\b/i)?.[0]||null,
graphFound:!!graph,
graphTag:graph?.tagName||null,
graphClass:graph?.className?.toString().slice(0,120)||null,
graphChildren:graph?.children.length||0,
canvasCount:canvases.length,
canvas:canvasInfo,
reactElements:reactElements.length,
reactNodes:nodeCount,
candidates:[...candidateMap.values()].slice(0,100),
globalCandidates,
resources:[...new Set(resources)]
};
return result;
}
function runSample(){
if(closed)return;
const data=inspect();
const fingerprint=JSON.stringify({
graph:data.graphFound,
canvas:data.canvas,
candidates:data.candidates,
globals:data.globalCandidates,
resources:data.resources
});
const changed=!samples.length||samples[samples.length-1].fingerprint!==fingerprint;
samples.push({time:data.time,fingerprint,data});
if(samples.length>25)samples.shift();
$('graph').textContent=data.graphFound?'FOUND':'NOT FOUND';
$('canvas').textContent=data.canvasCount+' ('+data.canvas.map(x=>x.width+'×'+x.height).join(', ')+')';
$('react').textContent=data.reactElements+'/'+data.reactNodes;
$('candidates').textContent=data.candidates.length;
$('changes').textContent=samples.filter((s,i)=>i>0&&s.fingerprint!==samples[i-1].fingerprint).length;
const elapsed=Math.round((Date.now()-started)/1000);
$('time').textContent=elapsed+'s';
$('progress').style.width=Math.min(100,elapsed/20*100)+'%';
$('status').textContent=data.candidates.length?'STRUCTURE DETECTED':'SEARCHING CHART DATA...';
if(elapsed>=20){
clearInterval(timer);
$('status').textContent='SCAN COMPLETE';
$('message').textContent='রিপোর্ট কপি করে আমাকে পাঠান।';
}
}
function buildReport(){
const last=samples[samples.length-1]?.data;
const changes=[];
for(let i=1;i<samples.length;i++){
if(samples[i].fingerprint!==samples[i-1].fingerprint){
changes.push({
time:samples[i].time,
candidates:samples[i].data.candidates,
canvas:samples[i].data.canvas,
reactElements:samples[i].data.reactElements
});
}
}
return JSON.stringify({
diagnostic:'MIZAN STORE DISCOVERY V1',
version:VERSION,
page:location.origin+location.pathname,
durationSeconds:Math.round((Date.now()-started)/1000),
sampleCount:samples.length,
final:last||null,
changes,
note:'Read-only passive inspection. No credentials, cookies, query strings or account balances collected. Existing WebSocket connections are not intercepted.'
},null,2);
}
function start(){
clearInterval(timer);
samples.length=0;
$('message').textContent='নতুন পর্যবেক্ষণ শুরু হয়েছে...';
runSample();
timer=setInterval(runSample,1000);
}
$('copy').onclick=async()=>{
try{
await navigator.clipboard.writeText(buildReport());
$('message').textContent='রিপোর্ট কপি হয়েছে। এখানে পেস্ট করুন।';
}catch(e){
const t=document.createElement('textarea');
t.value=buildReport();
root.appendChild(t);t.select();
try{document.execCommand('copy');$('message').textContent='রিপোর্ট কপি হয়েছে।'}
catch(err){$('message').textContent='Copy ব্যর্থ।'}
t.remove();
}
};
$('rescan').onclick=start;
$('close').onclick=()=>{
closed=true;clearInterval(timer);root.remove();
};
$('min').onclick=()=>{
minimized=!minimized;
$('body').style.display=minimized?'none':'block';
};
let drag=null;
const head=$('head');
head.addEventListener('pointerdown',e=>{
if(e.target.closest('button'))return;
drag={x:e.clientX-root.offsetLeft,y:e.clientY-root.offsetTop};
head.setPointerCapture(e.pointerId);
});
head.addEventListener('pointermove',e=>{
if(!drag)return;
root.style.left=Math.max(0,Math.min(innerWidth-root.offsetWidth,e.clientX-drag.x))+'px';
root.style.top=Math.max(0,Math.min(innerHeight-40,e.clientY-drag.y))+'px';
});
head.addEventListener('pointerup',()=>drag=null);
head.addEventListener('pointercancel',()=>drag=null);
start();
})();
