(function(){
'use strict';

const ID='mizan-history-expansion-v2';
const STYLE=ID+'-style';

document.getElementById(ID)?.remove();
document.getElementById(STYLE)?.remove();

const panel=document.createElement('div');
panel.id=ID;
panel.style.cssText='position:fixed;z-index:2147483647;top:12%;left:4%;width:92%;max-width:540px;max-height:76vh;overflow:auto;background:rgba(12,18,28,.97);color:#eaf2ff;border:1px solid #52657e;border-radius:12px;padding:12px;font:12px Arial;box-shadow:0 8px 35px #0009;backdrop-filter:blur(12px)';

const title=document.createElement('div');
title.textContent='MIZAN HISTORY ANALYZER V3';
title.style.cssText='font-size:15px;font-weight:bold;margin-bottom:8px';
panel.appendChild(title);

const status=document.createElement('div');
status.style.cssText='color:#8fd8ff;margin:7px 0';
panel.appendChild(status);

const output=document.createElement('pre');
output.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;background:#101722;padding:9px;border-radius:8px;max-height:48vh;overflow:auto';
panel.appendChild(output);

const controls=document.createElement('div');
controls.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin-top:9px';
panel.appendChild(controls);

let timer=null;
let historySnapshots=[];
let initialLength=null;

function addButton(label,fn,color){
const b=document.createElement('button');
b.textContent=label;
b.style.cssText='border:0;border-radius:7px;padding:9px 11px;background:'+color+';color:white;font-weight:bold;font-size:11px';
b.onclick=fn;
controls.appendChild(b);
}

function getGraph(){
return document.querySelector('#graph')||document.querySelector('[id*="graph"]');
}

function getReactObjects(){
const result=[];
const seen=new WeakSet();
const graph=getGraph();
if(!graph)return result;

const nodes=[graph,...graph.querySelectorAll('*')].slice(0,1800);

for(const node of nodes){
for(const key of Object.keys(node)){
if(!key.startsWith('__react'))continue;
try{
const v=node[key];
if(v&&typeof v==='object'&&!seen.has(v)){
seen.add(v);
result.push(v);
}
}catch(e){}
}
}
return result;
}

function getPlotData(){
const objects=getReactObjects();
for(const obj of objects){
let current=obj;
for(let i=0;i<12&&current;i++){
try{
const sn=current.stateNode;
if(sn&&sn.plot&&Array.isArray(sn.plot.initialPoints)){
return{
points:sn.plot.initialPoints,
path:'stateNode.plot.initialPoints'
};
}
current=current.return;
}catch(e){break;}
}
}
return{points:[],path:null};
}

function timestamp(value){
if(value===null||value===undefined)return null;

let n=Number(value);
if(!Number.isFinite(n))return null;

if(n>1e14)n=n/1000;
else if(n<1e11)n=n*1000;

const d=new Date(n);
return Number.isFinite(d.getTime())?d.getTime():null;
}

function getPointTime(point){
if(!point||typeof point!=='object')return null;
return timestamp(point.time);
}

function analyze(){
const data=getPlotData();
const points=data.points||[];

const times=[];
const unique=new Set();
let invalid=0;

for(const p of points){
const t=getPointTime(p);
if(t===null){
invalid++;
continue;
}
times.push(t);
unique.add(t);
}

const sorted=[...unique].sort((a,b)=>a-b);
const first=sorted[0]||null;
const last=sorted[sorted.length-1]||null;

const buckets=new Map();

for(const t of sorted){
const minute=Math.floor(t/60000)*60000;
buckets.set(minute,(buckets.get(minute)||0)+1);
}

const minutes=[...buckets.keys()].sort((a,b)=>a-b);
let missing=0;
let largestGap=0;

for(let i=1;i<minutes.length;i++){
const gap=Math.round((minutes[i]-minutes[i-1])/60000);
if(gap>1){
missing+=gap-1;
largestGap=Math.max(largestGap,gap-1);
}
}

const now=Date.now();
const oldPoints=sorted.filter(t=>t<now-60000).length;
const recentPoints=sorted.filter(t=>t>=now-60000).length;

const result={
diagnostic:'MIZAN HISTORY ANALYZER V3',
time:new Date().toISOString(),
chartFound:!!getGraph(),
source:data.path,
totalPoints:points.length,
validPoints:times.length,
invalidPoints:invalid,
uniqueTimestamps:unique.size,
duplicateTimestamps:times.length-unique.size,
firstTimestamp:first?new Date(first).toISOString():null,
lastTimestamp:last?new Date(last).toISOString():null,
historySpanMinutes:first&&last?Math.round((last-first)/60000):0,
historySpanHours:first&&last?Number(((last-first)/3600000).toFixed(3)):0,
historySpanDays:first&&last?Number(((last-first)/86400000).toFixed(3)):0,
minuteBuckets:minutes.length,
closedMinuteBuckets:minutes.filter(t=>t+60000<=now).length,
missingMinuteGaps:missing,
largestGapMinutes:largestGap,
pointsOlderThanCurrentMinute:oldPoints,
pointsInCurrentMinute:recentPoints,
firstFivePoints:points.slice(0,5),
lastFivePoints:points.slice(-5),
minuteSamples:minutes.length?{
first:new Date(minutes[0]).toISOString(),
last:new Date(minutes[minutes.length-1]).toISOString()
}:null,
note:'Timestamp analysis only. Points are not automatically assumed to be candles.'
};

return result;
}

function refresh(){
const report=analyze();
output.textContent=JSON.stringify(report,null,2);
status.textContent='UPDATED | Points: '+report.totalPoints+' | M1 buckets: '+report.minuteBuckets;
return report;
}

function startMonitor(){
if(timer)return;
const first=analyze();
initialLength=first.totalPoints;
historySnapshots=[];

timer=setInterval(()=>{
const r=analyze();
historySnapshots.push({
time:r.time,
length:r.totalPoints,
first:r.firstTimestamp,
last:r.lastTimestamp,
spanHours:r.historySpanHours
});
if(historySnapshots.length>100)historySnapshots.shift();

output.textContent=JSON.stringify({
diagnostic:'MIZAN HISTORY ANALYZER V3 LIVE',
initialLength,
current:r,
growth:r.totalPoints-initialLength,
snapshots:historySnapshots
},null,2);

status.textContent='MONITORING | '+r.totalPoints+' POINTS | GROWTH '+(r.totalPoints-initialLength);
},1500);

status.textContent='MONITORING STARTED';
}

function stopMonitor(){
if(timer)clearInterval(timer);
timer=null;
refresh();
status.textContent='MONITOR STOPPED';
}

addButton('REFRESH REPORT',refresh,'#245b88');
addButton('START MONITOR',startMonitor,'#176b55');
addButton('STOP MONITOR',stopMonitor,'#80552a');

addButton('COPY REPORT',()=>{
const text=output.textContent;
if(navigator.clipboard&&navigator.clipboard.writeText){
navigator.clipboard.writeText(text).then(()=>{
status.textContent='REPORT COPIED';
}).catch(()=>{status.textContent='COPY FAILED'});
}else{
status.textContent='Clipboard unavailable';
}
},'#59458c');

addButton('CLOSE',()=>{
stopMonitor();
panel.remove();
document.getElementById(STYLE)?.remove();
},'#7b3038');

const style=document.createElement('style');
style.id=STYLE;
style.textContent='#'+ID+' button{cursor:pointer}';
document.documentElement.appendChild(style);
document.documentElement.appendChild(panel);

refresh();

})();
