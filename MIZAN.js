javascript:(()=>{
'use strict';

const ID='mizan-deep-history-v6';
document.getElementById(ID)?.remove();

const box=document.createElement('div');
box.id=ID;
box.style.cssText='position:fixed;z-index:2147483647;top:60px;left:5px;width:320px;max-height:80vh;overflow:auto;background:rgba(8,17,29,.97);color:#eee;border:1px solid #3999d5;border-radius:10px;padding:11px;font:12px Arial;box-shadow:0 5px 25px #0009';
document.documentElement.appendChild(box);

let samples=[],snapshots=[],report={},seconds=30,active=true;
const safe=(f,d=null)=>{try{return f()}catch(e){return d}};
const type=v=>Array.isArray(v)?'array':v===null?'null':typeof v;

function keys(o){
return safe(()=>Object.keys(o).slice(0,100),[]);
}

function valueSummary(v){
if(v===null||v===undefined)return v??null;
if(typeof v!=='object')return String(v).slice(0,150);
if(Array.isArray(v)){
return {
type:'array',
length:v.length,
first:v.length?point(v[0]):null,
last:v.length?point(v[v.length-1]):null,
itemKeys:v.length&&v[0]&&typeof v[0]==='object'?keys(v[0]):[]
};
}
return {type:'object',keys:keys(v)};
}

function point(v){
if(!v||typeof v!=='object')return v??null;
return {
time:v.time??v.t??null,
value:v.value??v.price??null,
tick:v.tick??null,
keys:keys(v)
};
}

function fiberName(f){
return safe(()=>{
if(typeof f.type==='string')return f.type;
return f.type?.displayName||f.type?.name||f.elementType?.displayName||f.elementType?.name||null;
});
}

function getRoots(){
const g=document.querySelector('#graph');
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

function topFiber(f){
let n=f,seen=new Set(),depth=0;
while(n?.return&&depth++<40&&!seen.has(n.return)){
seen.add(n);
n=n.return;
}
return n;
}

function walkTree(start,limit=1500){
const queue=[start],seen=new WeakSet(),out=[];
while(queue.length&&out.length<limit){
const f=queue.shift();
if(!f||typeof f!=='object'||seen.has(f))continue;
seen.add(f);
out.push(f);
if(f.child)queue.push(f.child);
if(f.sibling)queue.push(f.sibling);
}
return out;
}

function inspectHooks(f){
let h=f?.memoizedState;
const out=[],seen=new Set();
let i=0;
while(h&&typeof h==='object'&&i<100&&!seen.has(h)){
seen.add(h);
const state=h.memoizedState;
const q=h.queue;
out.push({
index:i,
memoizedState:valueSummary(state),
baseState:valueSummary(h.baseState),
queueKeys:keys(q),
dispatchType:typeof q?.dispatch,
hasNext:!!h.next
});
h=h.next;
i++;
}
return out;
}

function inspectFiber(f){
const p=f?.memoizedProps||{};
const s=f?.memoizedState;
const arrays=[];
for(const k of keys(p)){
const v=safe(()=>p[k]);
if(Array.isArray(v)){
arrays.push({
key:k,
length:v.length,
itemKeys:v.length&&v[0]&&typeof v[0]==='object'?keys(v[0]):[],
first:v.length?point(v[0]):null,
last:v.length?point(v[v.length-1]):null,
tail:v.slice(-3).map(point)
});
}
}
return {
name:fiberName(f),
tag:f?.tag,
key:f?.key,
propsKeys:keys(p),
props:{
symbol:p.symbol??null,
chartId:p.chartId??null,
chartType:p.chartType??null,
chartPeriod:p.chartPeriod??null
},
arrays,
stateNodeType:type(f?.stateNode),
stateNodeKeys:keys(f?.stateNode),
hookCount:inspectHooks(f).length,
hooks:inspectHooks(f),
alternate:!!f?.alternate
};
}

function findChartTree(){
const roots=getRoots();
const topRoots=[...new Set(roots.map(x=>topFiber(x.fiber)))];
const all=[];
const seen=new WeakSet();
for(const root of topRoots){
for(const f of walkTree(root,3000)){
if(!seen.has(f)){
seen.add(f);
all.push(f);
}
}
}
const target=all.filter(f=>{
const p=f.memoizedProps||{};
const n=fiberName(f)||'';
return n.includes('_0x1a20a7')||
p.symbol||
p.chartId||
keys(p).some(k=>/historyPoints|initialPoints|chartPeriod/i.test(k));
});
const targetDetails=target.map(f=>{
const ancestors=[];
let p=f.return,d=0;
while(p&&d++<12){
ancestors.push(inspectFiber(p));
p=p.return;
}
const descendants=[];
for(const child of walkTree(f.child,350)){
descendants.push(inspectFiber(child));
}
return {
target:inspectFiber(f),
ancestors,
descendants
};
});
return {
rootCount:roots.length,
topRootCount:topRoots.length,
fiberCount:all.length,
candidateCount:target.length,
candidates:targetDetails.slice(0,50)
};
}

function inspectDOM(){
const selectors=[
'#graph',
'[class*="price"]',
'[class*="quote"]',
'[class*="asset"]',
'[class*="symbol"]'
];
const out={};
for(const sel of selectors){
out[sel]=[...document.querySelectorAll(sel)].slice(0,12).map(e=>({
tag:e.tagName,
className:String(e.className||'').slice(0,100),
text:(e.innerText||e.textContent||'').trim().slice(0,120)
}));
}
return out;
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
source:typeof v==='function'?safe(()=>Function.prototype.toString.call(v).slice(0,350),''):null
});
}
return out;
}

function scan(){
const tree=findChartTree();
const graph=document.querySelector('#graph');
return {
time:new Date().toISOString(),
pairCandidates:[...new Set(tree.candidates.map(x=>x.target.props.symbol).filter(Boolean))],
chartIds:[...new Set(tree.candidates.map(x=>x.target.props.chartId).filter(Boolean))],
graphFound:!!graph,
graphSize:graph?{width:graph.clientWidth,height:graph.clientHeight}:null,
rootCount:tree.rootCount,
topRootCount:tree.topRootCount,
fiberCount:tree.fiberCount,
candidateCount:tree.candidateCount,
candidates:tree.candidates,
dom:inspectDOM(),
globals:inspectGlobals()
};
}

function close(){
active=false;
box.remove();
}

function render(){
if(!box.isConnected)return;
const s=samples.at(-1);
box.innerHTML=
'<div id="v6head" style="display:flex;justify-content:space-between;color:#65caff;font-weight:bold;cursor:move"><span>MIZAN HISTORY DISCOVERY V6</span><span id="v6x">✕</span></div>'+
'<p>STATUS: <b style="color:#70e5a0">'+(active?'SCANNING':'COMPLETED')+'</b></p>'+
'<p>TIME: '+seconds+'s | SAMPLES: '+samples.length+'</p>'+
'<hr style="border-color:#34516b">'+
'<p>GRAPH: '+(s?.graphFound?'FOUND':'NOT FOUND')+'</p>'+
'<p>ROOTS: '+(s?.rootCount??0)+' | FIBERS: '+(s?.fiberCount??0)+'</p>'+
'<p>CANDIDATES: '+(s?.candidateCount??0)+'</p>'+
'<p>PAIR: '+(s?.pairCandidates.join(', ')||'NOT FOUND')+'</p>'+
'<p>CHART ID: '+(s?.chartIds.join(', ')||'NOT FOUND')+'</p>'+
'<button id="v6copy" style="background:#17608c;color:white;border:0;padding:9px;border-radius:5px">COPY FULL REPORT</button> '+
'<button id="v6close" style="background:#75404a;color:white;border:0;padding:9px;border-radius:5px">CLOSE</button>';

document.getElementById('v6x').onclick=close;
document.getElementById('v6close').onclick=close;
document.getElementById('v6copy').onclick=()=>{
const txt=JSON.stringify(report,null,2);
const t=document.createElement('textarea');
t.value=txt;
box.appendChild(t);
t.select();
const ok=safe(()=>document.execCommand('copy'),false);
t.remove();
alert(ok?'রিপোর্ট কপি হয়েছে।':'কপি হয়নি। আবার চেষ্টা করুন।');
};
}

let dragging=false,dx=0,dy=0;
box.addEventListener('pointerdown',e=>{
if(e.target.id!=='v6head')return;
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
const timer=setInterval(()=>{
if(!box.isConnected){
clearInterval(timer);
return;
}
const result=scan();
samples.push({
time:result.time,
pairCandidates:result.pairCandidates,
fiberCount:result.fiberCount,
candidateCount:result.candidateCount,
historyArrays:result.candidates.flatMap(c=>[
...c.target.arrays,
...c.ancestors.flatMap(a=>a.arrays),
...c.descendants.flatMap(a=>a.arrays)
])
});
snapshots.push(result);
seconds=Math.max(0,30-Math.floor((Date.now()-start)/1000));
report={
diagnostic:'MIZAN DEEP HISTORY DISCOVERY V6',
page:location.href,
durationSeconds:30,
sampleCount:samples.length,
initial:snapshots[0],
final:snapshots.at(-1),
samples,
snapshots
};
if(seconds===0){
active=false;
clearInterval(timer);
}
render();
},1000);

const first=scan();
snapshots.push(first);
samples.push({
time:first.time,
pairCandidates:first.pairCandidates,
fiberCount:first.fiberCount,
candidateCount:first.candidateCount,
historyArrays:first.candidates.flatMap(c=>[
...c.target.arrays,
...c.ancestors.flatMap(a=>a.arrays),
...c.descendants.flatMap(a=>a.arrays)
])
});
render();

})();
