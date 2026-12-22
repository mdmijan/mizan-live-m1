javascript:(()=>{
'use strict';

const ID='mizan-targeted-scanner-v5';
document.getElementById(ID)?.remove();

const box=document.createElement('div');
box.id=ID;
box.style.cssText='position:fixed;z-index:2147483647;top:60px;left:5px;width:320px;max-height:78vh;overflow:auto;background:rgba(8,17,29,.97);color:#eee;border:1px solid #3999d5;border-radius:10px;padding:11px;font:12px Arial;box-shadow:0 5px 25px #0009';
document.documentElement.appendChild(box);

let samples=[],report={},seconds=20,active=true;
const safe=(fn,d=null)=>{try{return fn()}catch(e){return d}};
const graph=()=>document.querySelector('#graph');

function getRoots(){
const g=graph();
if(!g)return [];
const roots=[],seen=new Set();
const els=[g,...g.querySelectorAll('*')].slice(0,3000);
for(const el of els){
for(const k of Object.keys(el)){
if(!k.startsWith('__react'))continue;
const f=safe(()=>el[k]);
if(f&&typeof f==='object'&&!seen.has(f)){
seen.add(f);
roots.push({fiber:f,element:el,key:k});
}
}
}
return roots;
}

function scanFiber(){
const roots=getRoots();
const queue=roots.map(x=>x.fiber);
const seen=new WeakSet();
const nodes=[];
let count=0;

while(queue.length&&count<5000){
const f=queue.shift();
if(!f||typeof f!=='object'||seen.has(f))continue;
seen.add(f);
count++;

const p=f.memoizedProps;
const s=f.memoizedState;
const arrays=[];

if(p&&typeof p==='object'){
for(const k of Object.keys(p).slice(0,200)){
const v=safe(()=>p[k]);
if(Array.isArray(v)){
arrays.push({
key:k,
length:v.length,
itemKeys:v.length&&v[0]&&typeof v[0]==='object'?safe(()=>Object.keys(v[0]),[]):[],
first:v.length?point(v[0]):null,
last:v.length?point(v[v.length-1]):null
});
}
}
}

const propsKeys=p&&typeof p==='object'?safe(()=>Object.keys(p),[]):[];

if(propsKeys.some(k=>/symbol|history|chart|quote|price|candle|tick|period|initial/i.test(k))||arrays.length){
nodes.push({
tag:f.tag,
type:safe(()=>typeof f.type==='string'?f.type:f.type?.displayName||f.type?.name||null),
propsKeys,
stateKeys:s&&typeof s==='object'?safe(()=>Object.keys(s),[]):[],
props:{
symbol:p?.symbol??null,
chartId:p?.chartId??null,
chartType:p?.chartType??null,
chartPeriod:p?.chartPeriod??null
},
arrays
});
}

if(f.child)queue.push(f.child);
if(f.sibling)queue.push(f.sibling);
if(f.alternate)queue.push(f.alternate);
}

return {rootCount:roots.length,fiberCount:count,nodes};
}

function point(x){
if(!x||typeof x!=='object')return x??null;
return {
time:x.time??x.t??null,
value:x.value??x.price??null,
tick:x.tick??null,
keys:safe(()=>Object.keys(x),[])
};
}

function inspectGlobals(){
const out=[];
for(const k of Object.keys(window)){
if(!/^q_chart_/i.test(k))continue;
const v=safe(()=>window[k]);
out.push({
name:k,
type:typeof v,
ownKeys:safe(()=>Object.getOwnPropertyNames(v),[]),
source:typeof v==='function'?safe(()=>Function.prototype.toString.call(v).slice(0,500),''):null
});
}
return out;
}

function inspect(){
const r=scanFiber();
const g=graph();
return {
time:new Date().toISOString(),
pairCandidates:r.nodes.filter(n=>n.props.symbol).map(n=>n.props.symbol),
chartIdCandidates:r.nodes.filter(n=>n.props.chartId).map(n=>n.props.chartId),
graphFound:!!g,
graphClass:g?.className??null,
graphSize:g?{width:g.clientWidth,height:g.clientHeight}:null,
rootCount:r.rootCount,
fiberCount:r.fiberCount,
candidateCount:r.nodes.length,
candidates:r.nodes.slice(0,100),
globals:inspectGlobals()
};
}

function close(){
active=false;
box.remove();
}

function render(){
if(!box.isConnected)return;
const last=samples.at(-1);
box.innerHTML=
'<div id="m5head" style="display:flex;justify-content:space-between;color:#68caff;font-weight:bold;cursor:move"><span>MIZAN TARGETED SCANNER V5</span><span id="m5x">✕</span></div>'+
'<p>STATUS: <b style="color:#75e5a4">'+(active?'SCANNING':'COMPLETED')+'</b></p>'+
'<p>TIME: '+seconds+'s | SAMPLES: '+samples.length+'</p>'+
'<hr style="border-color:#34516b">'+
'<p>GRAPH: '+(last?.graphFound?'FOUND':'NOT FOUND')+'</p>'+
'<p>REACT ROOTS: '+(last?.rootCount??0)+'</p>'+
'<p>FIBER NODES: '+(last?.fiberCount??0)+'</p>'+
'<p>CANDIDATES: '+(last?.candidateCount??0)+'</p>'+
'<p>PAIR: '+(last?.pairCandidates.join(', ')||'NOT FOUND')+'</p>'+
'<p>GLOBAL CHART FUNCTIONS: '+(last?.globals.length??0)+'</p>'+
'<button id="m5copy" style="background:#17608c;color:white;border:0;padding:9px;border-radius:5px">COPY FULL REPORT</button> '+
'<button id="m5close" style="background:#75404a;color:white;border:0;padding:9px;border-radius:5px">CLOSE</button>';

document.getElementById('m5x').onclick=close;
document.getElementById('m5close').onclick=close;

document.getElementById('m5copy').onclick=()=>{
const t=document.createElement('textarea');
t.value=JSON.stringify(report,null,2);
box.appendChild(t);
t.select();
const ok=safe(()=>document.execCommand('copy'),false);
t.remove();
alert(ok?'রিপোর্ট কপি হয়েছে।':'কপি হয়নি। আবার চেষ্টা করুন।');
};
}

let dragging=false,dx=0,dy=0;
box.addEventListener('pointerdown',e=>{
if(e.target.id!=='m5head')return;
dragging=true;
dx=e.clientX-box.offsetLeft;
dy=e.clientY-box.offsetTop;
box.setPointerCapture(e.pointerId);
});
box.addEventListener('pointermove',e=>{
if(!dragging)return;
box.style.left=Math.max(0,e.clientX-dx)+'px';
box.style.top=Math.max(0,e.clientY-dy)+'px';
});
box.addEventListener('pointerup',()=>dragging=false);

const start=Date.now();
samples.push(inspect());
render();

const timer=setInterval(()=>{
if(!box.isConnected){
clearInterval(timer);
return;
}

samples.push(inspect());
seconds=Math.max(0,20-Math.floor((Date.now()-start)/1000));

report={
diagnostic:'MIZAN TARGETED DATA SCANNER V5',
page:location.href,
durationSeconds:20,
sampleCount:samples.length,
initial:samples[0],
final:samples.at(-1),
samples
};

if(seconds===0){
active=false;
clearInterval(timer);
}
render();
},1000);

})();
