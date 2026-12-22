javascript:(()=>{
'use strict';
const ID='mizan-history-v61';
document.getElementById(ID)?.remove();
let report={version:'6.1',status:'STARTING',url:location.href,pair:null,roots:0,fibers:0,candidates:[],samples:[],errors:[]};
let selected=null,started=false,finished=false;
const panel=document.createElement('div');
panel.id=ID;
panel.style.cssText='position:fixed;z-index:2147483647;top:65px;left:5px;width:290px;max-width:92vw;max-height:75vh;overflow:auto;background:rgba(12,18,28,.96);color:#e8f3ff;border:1px solid #3997db;border-radius:10px;padding:10px;font:12px Arial;box-shadow:0 4px 20px #0008';
panel.innerHTML='<div style="font-weight:bold;color:#55c8ff;font-size:14px">MIZAN HISTORY DISCOVERY V6.1</div><div id="m61status" style="margin-top:8px;color:#ffe082">SCANNING...</div><pre id="m61out" style="white-space:pre-wrap;overflow-wrap:anywhere;margin:8px 0">প্যানেল চালু হয়েছে। ডেটা খোঁজা হচ্ছে...</pre><button id="m61copy" style="padding:7px;margin-right:5px">COPY REPORT</button><button id="m61close" style="padding:7px">CLOSE</button>';
(document.body||document.documentElement).appendChild(panel);
const status=panel.querySelector('#m61status');
const out=panel.querySelector('#m61out');
function render(){
status.textContent=report.status;
out.textContent=[
'Pair: '+(report.pair||'NOT FOUND'),
'React Roots: '+report.roots,
'Fiber Nodes: '+report.fibers,
'Candidates: '+report.candidates.length,
'Selected: '+(selected?selected.key:'NONE'),
'',
...report.candidates.slice(0,12).map((x,i)=>(i+1)+'. '+x.key+' | '+x.length+' | '+x.pair),
'',
'Samples: '+report.samples.length,
...report.samples.slice(-5).map(x=>x.time+' | '+x.length+' | '+x.last),
'',
report.errors.length?'ERRORS:\n'+report.errors.join('\n'):'No errors'
].join('\n');
}
function safe(fn){try{return fn()}catch(e){report.errors.push(String(e).slice(0,180));return null}}
function getReactKeys(el){
return Object.keys(el||{}).filter(k=>k.startsWith('__reactFiber$')||k.startsWith('__reactInternalInstance$')||k.startsWith('__reactProps$'));
}
function scan(){
if(started)return;
started=true;
report.status='SEARCHING REACT FIBER';
render();
try{
const graph=document.querySelector('#graph')||document.querySelector('.chart-container')||document.body;
const elements=[graph,...graph.querySelectorAll('*')].slice(0,1800);
const fibers=[];
const seen=new WeakSet();
for(const el of elements){
for(const key of getReactKeys(el)){
const f=el[key];
if(f&&typeof f==='object'&&!seen.has(f)){seen.add(f);fibers.push(f)}
}
}
report.roots=fibers.length;
const queue=[];
for(const f of fibers){
let n=f,depth=0;
while(n&&depth++<30){queue.push(n);n=n.return}
}
const visited=new WeakSet();
const candidates=[];
let count=0;
while(queue.length&&count<1200){
const f=queue.shift();
if(!f||typeof f!=='object'||visited.has(f))continue;
visited.add(f);count++;
if(f.child)queue.push(f.child);
if(f.sibling)queue.push(f.sibling);
const p=f.memoizedProps||f.pendingProps;
if(!p||typeof p!=='object')continue;
const pair=p.symbol||p.asset||p.pair||null;
if(pair&&!report.pair)report.pair=pair;
for(const key of ['historyPoints','initialPoints','points','loadedHistory']){
const a=p[key];
if(Array.isArray(a)&&a.length>5){
const item=a[a.length-1];
if(item&&typeof item==='object'&&('value'in item||'price'in item)){
candidates.push({key,length:a.length,pair:pair||'',array:a,fiber:f});
}
}
}
}
report.fibers=count;
const unique=[];
const signatures=new Set();
for(const c of candidates){
const sig=c.key+'|'+c.length+'|'+c.pair;
if(!signatures.has(sig)){signatures.add(sig);unique.push(c)}
}
unique.sort((a,b)=>b.length-a.length);
report.candidates=unique.map(c=>({key:c.key,length:c.length,pair:c.pair}));
selected=unique.find(c=>!report.pair||!c.pair||c.pair===report.pair)||unique[0]||null;
if(selected){
report.pair=selected.pair||report.pair;
report.status='DATA SOURCE FOUND';
}else{
report.status='NO HISTORY ARRAY FOUND';
}
render();
}catch(e){
report.status='SCAN ERROR';
report.errors.push(String(e));
render();
}
}
function sample(){
if(!selected||finished)return;
safe(()=>{
const a=selected.array;
const last=a[a.length-1];
const prev=a[a.length-2];
const item={
time:new Date().toLocaleTimeString(),
length:a.length,
last:last?(last.value??last.price??null):null,
previous:prev?(prev.value??prev.price??null):null
};
report.samples.push(item);
if(report.samples.length>20)report.samples.shift();
render();
});
}
panel.querySelector('#m61copy').onclick=()=>{
const txt=JSON.stringify({...report,candidates:report.candidates},null,2);
if(navigator.clipboard?.writeText){
navigator.clipboard.writeText(txt).then(()=>{status.textContent='REPORT COPIED'}).catch(()=>prompt('Copy report:',txt));
}else prompt('Copy report:',txt);
};
panel.querySelector('#m61close').onclick=()=>panel.remove();
setTimeout(()=>{
scan();
if(selected){
sample();
let n=0;
const timer=setInterval(()=>{
sample();
n++;
if(n>=15){clearInterval(timer);finished=true;report.status='MONITORING COMPLETE';render()}
},1000);
}
},150);
})();
