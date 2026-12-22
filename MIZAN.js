javascript:(async()=>{
'use strict';
const ID='mizan-deep-fiber-v4';
document.getElementById(ID)?.remove();
const box=document.createElement('div');
box.id=ID;
box.style.cssText='position:fixed;z-index:2147483647;top:55px;left:5px;width:320px;max-height:80vh;overflow:auto;background:rgba(8,17,29,.97);color:#eee;border:1px solid #3999d5;border-radius:10px;padding:11px;font:12px Arial;box-shadow:0 5px 25px #0009';
document.documentElement.appendChild(box);
let report={},samples=[],seconds=30,active=true;
const safe=(f,d=null)=>{try{return f()}catch(e){return d}};
const add=(o,k)=>{if(o&&!o[k])return;};
const type=v=>Array.isArray(v)?'array':v===null?'null':typeof v;
const summary=o=>{
if(!o||typeof o!=='object')return null;
const keys=safe(()=>Object.keys(o),[]);
const arrays=[];
for(const k of keys.slice(0,300)){
const v=safe(()=>o[k]);
if(Array.isArray(v))arrays.push({key:k,length:v.length,itemKeys:v.length&&v[0]&&typeof v[0]==='object'?safe(()=>Object.keys(v[0]),[]):[]});
}
return {type:type(o),keys:keys.slice(0,150),arrays};
};
const reactScan=()=>{
const roots=[];
const els=[...document.querySelectorAll('*')].slice(0,12000);
const seen=new WeakSet();
let count=0;
for(const el of els){
for(const k of Object.keys(el)){
if(!k.startsWith('__react'))continue;
const f=safe(()=>el[k]);
if(!f||typeof f!=='object'||seen.has(f))continue;
seen.add(f);
roots.push({fiber:f,element:el,source:k});
}
}
const nodes=[],visited=new WeakSet();
const queue=roots.map(x=>x.fiber);
while(queue.length&&nodes.length<10000){
const f=queue.shift();
if(!f||typeof f!=='object'||visited.has(f))continue;
visited.add(f);count++;
const p=f.memoizedProps;
const s=f.memoizedState;
const item={
tag:f.tag,
key:f.key,
typeName:safe(()=>typeof f.type==='string'?f.type:f.type?.displayName||f.type?.name||null),
elementName:safe(()=>f.stateNode?.nodeName||null),
propsKeys:p&&typeof p==='object'?safe(()=>Object.keys(p).slice(0,100),[]):[],
stateKeys:s&&typeof s==='object'?safe(()=>Object.keys(s).slice(0,60),[]):[],
arrays:[]
};
if(p&&typeof p==='object'){
for(const k of Object.keys(p).slice(0,150)){
const v=safe(()=>p[k]);
if(Array.isArray(v)){
item.arrays.push({key:k,length:v.length,itemKeys:v.length&&v[0]&&typeof v[0]==='object'?safe(()=>Object.keys(v[0]),[]):[],tail:v.slice(-2).map(x=>x&&typeof x==='object'?{time:x.time,value:x.value,tick:x.tick}:x)});
}
}
}
if(item.propsKeys.length||item.arrays.length)nodes.push(item);
if(f.child)queue.push(f.child);
if(f.sibling)queue.push(f.sibling);
if(f.return&&roots.length===0)queue.push(f.return);
}
return {rootCount:roots.length,fiberCount:count,nodes:nodes.slice(0,1500)};
};
const globals=()=>{
const out=[];
for(const k of Object.keys(window)){
if(/^q_chart_/i.test(k)){
const v=safe(()=>window[k]);
out.push({name:k,type:type(v),summary:typeof v==='function'?{
name:safe(()=>v.name),
length:safe(()=>v.length),
ownKeys:safe(()=>Object.getOwnPropertyNames(v),[]),
sourcePreview:safe(()=>Function.prototype.toString.call(v).slice(0,300),'')
}:summary(v)});
}
}
return out;
};
const domInfo=()=>{
const selectors=['#graph','[class*="price"]','[class*="quote"]','[class*="asset"]','[class*="symbol"]'];
const out={};
for(const sel of selectors){
out[sel]=[...document.querySelectorAll(sel)].slice(0,15).map(e=>({
tag:e.tagName,
className:String(e.className||'').slice(0,150),
text:(e.innerText||e.textContent||'').trim().slice(0,180)
}));
}
return out;
};
const scan=()=>{
const r=reactScan();
const chart=r.nodes.filter(n=>n.propsKeys.some(k=>/symbol|history|chart|quote|price|candle|tick/i.test(k))||n.arrays.length);
return {
time:new Date().toISOString(),
url:location.href,
reactRoots:r.rootCount,
fiberCount:r.fiberCount,
candidateCount:chart.length,
candidates:chart.slice(0,80),
dom:domInfo(),
globals:globals()
};
};
const render=()=>{
if(!box.isConnected)return;
box.innerHTML='<div style="display:flex;justify-content:space-between;color:#65c9ff;font-weight:bold"><span>MIZAN DEEP SCANNER V4</span><span id="m4x">✕</span></div><p>STATUS: <b style="color:#70e5a0">'+(active?'SCANNING':'COMPLETED')+'</b></p><p>TIME: '+seconds+'s | SAMPLES: '+samples.length+'</p><p>REACT ROOTS: '+(samples.at(-1)?.reactRoots??0)+'</p><p>FIBER NODES: '+(samples.at(-1)?.fiberCount??0)+'</p><p>CANDIDATES: '+(samples.at(-1)?.candidateCount??0)+'</p><button id="m4copy" style="background:#174c72;color:white;padding:8px;border:0;border-radius:5px">COPY FULL REPORT</button> <button id="m4close" style="background:#713c45;color:white;padding:8px;border:0;border-radius:5px">CLOSE</button>';
document.getElementById('m4x').onclick=close;
document.getElementById('m4close').onclick=close;
document.getElementById('m4copy').onclick=()=>{
const t=document.createElement('textarea');
t.value=JSON.stringify(report,null,2);
box.appendChild(t);t.select();
safe(()=>document.execCommand('copy'));
t.remove();
alert('রিপোর্ট কপি করার চেষ্টা করা হয়েছে।');
};
};
const close=()=>{active=false;box.remove();};
let start=Date.now();
samples.push(scan());
render();
const timer=setInterval(()=>{
if(!box.isConnected){clearInterval(timer);return;}
samples.push(scan());
seconds=Math.max(0,30-Math.floor((Date.now()-start)/1000));
report={
diagnostic:'MIZAN DEEP FIBER SCANNER V4',
durationSeconds:30,
sampleCount:samples.length,
page:location.href,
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
