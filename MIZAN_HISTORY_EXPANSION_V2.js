(function(){
'use strict';

const ID='mizan-history-expansion-v2';
const STYLE=ID+'-style';
document.getElementById(ID)?.remove();
document.getElementById(STYLE)?.remove();

const state={
started:false,
timer:null,
initialLength:0,
samples:[],
lastLength:0,
startedAt:0
};

const $=(tag,style,text)=>{
const e=document.createElement(tag);
if(style)e.style.cssText=style;
if(text!==undefined)e.textContent=text;
return e;
};

const panel=$('div','position:fixed;z-index:2147483647;top:12%;left:5%;width:90%;max-width:520px;max-height:75vh;overflow:auto;background:rgba(12,18,28,.96);color:#e8f1ff;border:1px solid #52657e;border-radius:12px;padding:12px;font:12px Arial,sans-serif;box-shadow:0 8px 35px #0009;backdrop-filter:blur(12px)');
panel.id=ID;

const heading=$('div','font-size:14px;font-weight:bold;margin-bottom:8px','MIZAN HISTORY EXPANSION V2');
panel.appendChild(heading);

const status=$('div','color:#8fd8ff;margin:6px 0','Status: READY');
panel.appendChild(status);

const info=$('div','color:#aebdd0;margin:6px 0','প্রথমে Refresh Report চাপুন। এরপর চার্টে বামদিকে স্ক্রল করে আবার Refresh Report চাপুন।');
panel.appendChild(info);

const output=$('pre','white-space:pre-wrap;overflow-wrap:anywhere;background:#101722;padding:9px;border-radius:8px;max-height:38vh;overflow:auto;margin:8px 0');
output.textContent='Waiting for diagnostic...';
panel.appendChild(output);

const buttons=$('div','display:flex;flex-wrap:wrap;gap:6px;margin-top:8px');
panel.appendChild(buttons);

function button(label,fn,color){
const b=$('button','border:0;border-radius:7px;padding:9px 11px;background:'+(color||'#244c70')+';color:white;font-weight:bold',label);
b.onclick=fn;
buttons.appendChild(b);
return b;
}

function getGraph(){
return document.querySelector('#graph')||document.querySelector('[id*="graph"]');
}

function getReactObjects(){
const found=[];
const seen=new WeakSet();
const graph=getGraph();
if(!graph)return found;

const nodes=[graph,...graph.querySelectorAll('*')].slice(0,1800);

for(const node of nodes){
for(const key of Object.keys(node)){
if(!key.startsWith('__react'))continue;
try{
const value=node[key];
if(value&&typeof value==='object'&&!seen.has(value)){
seen.add(value);
found.push(value);
}
}catch(e){}
}
}
return found;
}

function getReduxStore(){
const roots=[];
for(const key of Object.keys(window)){
if(/store/i.test(key)){
try{
const v=window[key];
if(v&&typeof v.getState==='function')roots.push(v);
}catch(e){}
}
}
for(const obj of getReactObjects()){
let current=obj;
for(let i=0;i<5&&current;i++){
try{
const props=current.memoizedProps||current.pendingProps||current;
if(props&&props.store&&typeof props.store.getState==='function')roots.push(props.store);
current=current.return;
}catch(e){break;}
}
}
return roots[0]||null;
}

function getHistoryInfo(){
const graph=getGraph();
const candidates=[];
const seen=new WeakSet();

function addArray(name,array,source){
if(!Array.isArray(array)||array.length===0)return;
if(seen.has(array))return;
seen.add(array);

const sample=array.slice(0,Math.min(3,array.length));
const last=array[array.length-1];

candidates.push({
name,
source,
length:array.length,
sampleKeys:last&&typeof last==='object'?Object.keys(last).slice(0,15):[],
firstType:typeof array[0],
lastType:typeof last
});
}

function walk(obj,path,depth){
if(!obj||typeof obj!=='object'||depth>5)return;
if(seen.has(obj))return;
seen.add(obj);

if(Array.isArray(obj)){
if(/history|candle|point|tick|quote|ohlc|chart|data/i.test(path)){
addArray(path,obj,'object tree');
}
return;
}

let keys;
try{keys=Object.keys(obj).slice(0,250)}catch(e){return}

for(const key of keys){
let value;
try{value=obj[key]}catch(e){continue}
if(!value||typeof value!=='object')continue;
const next=path+'.'+key;
if(Array.isArray(value)){
if(/history|candle|point|tick|quote|ohlc|chart|data/i.test(key)){
addArray(next,value,'object tree');
}
}else{
walk(value,next,depth+1);
}
}
}

const react=getReactObjects();
for(let i=0;i<react.length;i++){
const obj=react[i];
walk(obj,'react['+i+']',0);
let current=obj;
for(let j=0;j<8&&current;j++){
try{
walk(current.memoizedProps,'fiber.memoizedProps',0);
walk(current.pendingProps,'fiber.pendingProps',0);
current=current.return;
}catch(e){break;}
}
}

const store=getReduxStore();
let reduxKeys=[];
let reduxAvailable=false;

if(store){
try{
const redux=store.getState();
reduxAvailable=true;
reduxKeys=Object.keys(redux||{});
walk(redux,'redux',0);
}catch(e){}
}

const best=candidates.slice().sort((a,b)=>b.length-a.length)[0]||null;

return{
graphFound:!!graph,
reactObjects:react.length,
reduxStoreFound:!!store,
reduxKeys,
best,
candidates:candidates.slice(0,50)
};
}

function getResources(){
let entries=[];
try{
entries=performance.getEntriesByType('resource');
}catch(e){}

const matched=entries.filter(x=>/history|candle|chart|quote|tick|socket|websocket|ohlc/i.test(x.name));

return matched.slice(-100).map(x=>{
let url=x.name;
try{
const u=new URL(url);
url=u.origin+u.pathname+'? [QUERY REDACTED]';
}catch(e){
url=url.split('?')[0];
}
return{
url,
type:x.initiatorType,
duration:Math.round(x.duration),
size:x.transferSize||0
};
});
}

function makeReport(){
const history=getHistoryInfo();
const now=new Date().toISOString();
const currentLength=history.best?history.best.length:0;

if(!state.initialLength)state.initialLength=currentLength;
state.lastLength=currentLength;

return{
diagnostic:'MIZAN HISTORY EXPANSION V2',
time:now,
chartFound:history.graphFound,
reactObjectsFound:history.reactObjects,
reduxStoreFound:history.reduxStoreFound,
reduxStateKeys:history.reduxKeys,
bestHistoryCandidate:history.best,
allHistoryCandidates:history.candidates,
resourceEntries: getResources(),
monitor:{
started:state.started,
initialLength:state.initialLength,
currentLength,
lengthChange:currentLength-state.initialLength,
samples:state.samples.slice(-60)
},
note:'Passive inspection only. No network requests, API calls, trading actions, or broker restrictions bypassed.'
};
}

function refresh(){
const report=makeReport();
output.textContent=JSON.stringify(report,null,2);
status.textContent='Status: REPORT UPDATED | History length: '+(report.monitor.currentLength||0);
return report;
}

function startMonitor(){
if(state.started)return;
const first=makeReport();
state.initialLength=first.monitor.currentLength;
state.lastLength=state.initialLength;
state.samples=[];
state.started=true;
state.startedAt=Date.now();

state.timer=setInterval(()=>{
const report=makeReport();
const len=report.monitor.currentLength;
state.samples.push({
time:new Date().toISOString(),
length:len,
change:len-state.initialLength
});
if(state.samples.length>100)state.samples.shift();

output.textContent=JSON.stringify(report,null,2);
status.textContent='MONITORING | Current history: '+len+' | Change: '+(len-state.initialLength);
},1000);

status.textContent='MONITORING STARTED';
}

function stopMonitor(){
if(state.timer)clearInterval(state.timer);
state.timer=null;
state.started=false;
refresh();
status.textContent='MONITOR STOPPED';
}

button('Refresh Report',refresh,'#245b88');
button('Start Monitor',startMonitor,'#176b55');
button('Stop Monitor',stopMonitor,'#80552a');
button('Copy Report',()=>{
const report=makeReport();
const data=JSON.stringify(report,null,2);
if(navigator.clipboard&&navigator.clipboard.writeText){
navigator.clipboard.writeText(data).then(()=>{
status.textContent='REPORT COPIED';
}).catch(()=>{
output.textContent=data;
status.textContent='Copy failed: select report manually';
});
}else{
output.textContent=data;
status.textContent='Clipboard unavailable: select report manually';
}
},'#59458c');
button('Close',()=>{
stopMonitor();
panel.remove();
document.getElementById(STYLE)?.remove();
},'#7b3038');

const style=$('style','');
style.id=STYLE;
style.textContent='#'+ID+' button{cursor:pointer;font-size:11px}';
document.documentElement.appendChild(style);
document.documentElement.appendChild(panel);

refresh();

})();
