javascript:(async()=>{
'use strict';
const ID='mizan-live-probe-v3';
document.getElementById(ID)?.remove();
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const safe=(fn,def=null)=>{try{return fn()}catch(e){return def}};
const graph=document.querySelector('#graph');
const samples=[];
const sources=[];
const getFibers=()=>{
const out=[],seen=new Set();
if(!graph)return out;
const nodes=[graph,...graph.querySelectorAll('*')].slice(0,2500);
for(const el of nodes){
for(const k of Object.keys(el)){
if(!k.startsWith('__react'))continue;
let f=safe(()=>el[k]);
if(!f||seen.has(f))continue;
seen.add(f);
if(f.memoizedProps||f.memoizedState)out.push(f);
if(f.memoizedProps?.historyPoints)out.push(f);
}
}
return [...new Set(out)];
};
const inspectFiber=()=>{
const fs=getFibers();
let best=null;
for(const f of fs){
const p=f.memoizedProps||{};
const h=p.historyPoints;
if(Array.isArray(h)&&(!best||h.length>best.h.length)){
best={fiber:f,props:p,h};
}
}
return best;
};
const protoInfo=o=>{
const out=[];
let p=safe(()=>Object.getPrototypeOf(o));
let depth=0;
while(p&&depth<5){
out.push({
level:depth+1,
names:safe(()=>Object.getOwnPropertyNames(p).slice(0,100),[])
});
p=safe(()=>Object.getPrototypeOf(p));
depth++;
}
return out;
};
const objectInfo=o=>{
if(!o)return null;
return {
type:typeof o,
keys:safe(()=>Object.keys(o).slice(0,100),[]),
prototype:protoInfo(o)
};
};
const pointInfo=p=>{
if(!p)return null;
return {
time:p.time??p.t??null,
value:p.value??p.price??null,
tick:p.tick??null,
keys:safe(()=>Object.keys(p),[])
};
};
const chartGlobals=()=>{
const out=[];
for(const k of Object.keys(window)){
if(!/^q_chart_/i.test(k))continue;
const o=safe(()=>window[k]);
out.push({name:k,info:objectInfo(o)});
}
return out.slice(0,30);
};
const take=()=>{
const found=inspectFiber();
const h=found?.h||[];
const tail=h.slice(-5).map(pointInfo);
const sn=found?.fiber?.stateNode;
const cr=safe(()=>sn?.chartRef?.current);
const props=found?.props||{};
return {
time:new Date().toISOString(),
pair:props.symbol||null,
chartId:props.chartId??null,
historyLength:h.length,
historyArrayId:h.length?String(h.length)+'_'+String(h[0]?.time)+'_'+String(h.at(-1)?.time):null,
last:pointInfo(h.at(-1)),
previous:pointInfo(h.at(-2)),
tail,
stateNodeKeys:safe(()=>Object.keys(sn||{}),[]),
chartRefCurrent:objectInfo(cr),
loadedHistory:found?.fiber?.memoizedState?.loadedHistory??null,
historyArrayReference:!!h,
historyArrayType:Array.isArray(h)?'array':typeof h
};
};
const initial=take();
for(let i=0;i<21;i++){
samples.push(take());
await sleep(1000);
}
const found=inspectFiber();
const sn=found?.fiber?.stateNode;
const report={
diagnostic:'MIZAN LIVE DATA PROBE V3',
page:location.href,
durationSeconds:20,
sampleCount:samples.length,
initial,
final:take(),
historyChangedCount:samples.filter((x,i)=>i&&(
x.historyLength!==samples[i-1].historyLength||
JSON.stringify(x.tail)!==JSON.stringify(samples[i-1].tail)
)).length,
lastValueChangedCount:samples.filter((x,i)=>i&&
JSON.stringify(x.last)!==JSON.stringify(samples[i-1].last)
).length,
pairChanges:[...new Set(samples.map(x=>x.pair).filter(Boolean))],
stateNodePrototype:objectInfo(sn),
chartRefPrototype:objectInfo(safe(()=>sn?.chartRef?.current)),
globalChartObjects:chartGlobals(),
samples
};
const output=JSON.stringify(report,null,2);
console.log(output);
try{
await navigator.clipboard.writeText(output);
alert('MIZAN PROBE V3 সম্পন্ন। রিপোর্ট Clipboard-এ কপি হয়েছে।');
}catch(e){
prompt('রিপোর্ট কপি করুন:',output);
}
})();
