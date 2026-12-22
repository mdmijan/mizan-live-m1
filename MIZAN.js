javascript:(()=>{
'use strict';
const ID='mizan-live-hook-v64';
document.getElementById(ID)?.remove();
const R={version:'6.4',pair:null,status:'STARTING',samples:[],candidates:[],changes:0,errors:[]};
let timer=null,running=true,last={},lastSeen={};
const P=document.createElement('div');
P.id=ID;
P.style.cssText='position:fixed;z-index:2147483647;top:55px;left:5px;width:320px;max-width:94vw;max-height:80vh;overflow:auto;background:rgba(8,15,26,.97);color:#eaf5ff;border:1px solid #38a9e8;border-radius:10px;padding:10px;font:12px Arial;box-shadow:0 4px 20px #0009';
P.innerHTML='<b style="font-size:14px;color:#55c8ff">MIZAN LIVE HOOK INTELLIGENCE V6.4</b><div id="m64s" style="margin:8px 0;color:#ffe082">INITIALIZING...</div><pre id="m64o" style="white-space:pre-wrap;overflow-wrap:anywhere"></pre><button id="m64c">COPY REPORT</button> <button id="m64r">RESCAN</button> <button id="m64x">CLOSE</button>';
(document.body||document.documentElement).appendChild(P);
const S=P.querySelector('#m64s'),O=P.querySelector('#m64o');
function error(e){R.errors.push(String(e).slice(0,180));if(R.errors.length>10)R.errors.shift()}
function own(o,k){
try{
const d=Object.getOwnPropertyDescriptor(o,k);
return d&&'value'in d?d.value:undefined;
}catch(e){return undefined}
}
function scalar(v){
if(v===null)return 'null';
if(v===undefined)return 'undefined';
if(typeof v==='string')return v.slice(0,70);
if(typeof v==='number'||typeof v==='boolean')return String(v);
return null;
}
function summarize(v){
const s=scalar(v);
if(s!==null)return s;
if(Array.isArray(v)){
const n=v.length;
const a=n?v[n-1]:null;
const val=a&&typeof a==='object'?(own(a,'value')??own(a,'price')??own(a,'close')):a;
const tm=a&&typeof a==='object'?(own(a,'time')??own(a,'t')):null;
return 'ARRAY len='+n+' last='+String(val??'')+' time='+String(tm??'');
}
if(v&&typeof v==='object'){
const keys=Object.keys(v).slice(0,14);
const parts=[];
for(const k of keys){
const x=own(v,k);
const z=scalar(x);
if(z!==null)parts.push(k+'='+z);
}
return 'OBJECT keys='+keys.join(',')+(parts.length?' | '+parts.join(';'):'');
}
return typeof v;
}
function componentName(f){
const t=f.type||f.elementType;
if(typeof t==='function')return t.displayName||t.name||'AnonymousFunction';
if(t&&typeof t==='object')return t.displayName||t.name||t.render?.name||'ObjectComponent';
return typeof t==='string'?t:'UnknownComponent';
}
function getRoots(){
const g=document.querySelector('#graph')||document.querySelector('.chart-container')||document.body;
const els=[g,...g.querySelectorAll('*')].slice(0,1500);
const roots=[],seen=new WeakSet();
for(const el of els){
for(const k of Object.keys(el)){
if(!k.startsWith('__reactFiber$')&&!k.startsWith('__reactInternalInstance$'))continue;
const f=el[k];
if(f&&typeof f==='object'&&!seen.has(f)){seen.add(f);roots.push(f)}
}
}
return roots;
}
function scanHooks(){
const roots=getRoots(),queue=[],visited=new WeakSet(),found=[];
for(const f of roots){
let n=f,d=0;
while(n&&d++<35){queue.push(n);n=n.return}
}
let count=0;
while(queue.length&&count<1600){
const f=queue.shift();
if(!f||typeof f!=='object'||visited.has(f))continue;
visited.add(f);count++;
if(f.child)queue.push(f.child);
if(f.sibling)queue.push(f.sibling);
const p=f.memoizedProps||f.pendingProps;
const pair=p&&(p.symbol||p.asset||p.pair);
if(pair&&!R.pair)R.pair=pair;
let h=f.memoizedState,index=0;
const hookSeen=new WeakSet();
while(h&&typeof h==='object'&&index<45&&!hookSeen.has(h)){
hookSeen.add(h);
const state=own(h,'memoizedState');
if(state!==undefined&&state!==null){
const summary=summarize(state);
const keys=state&&typeof state==='object'?Object.keys(state).slice(0,14):[];
const candidate={
component:componentName(f),
hook:index,
kind:Array.isArray(state)?'ARRAY':typeof state,
summary,
keys,
pair:pair||'',
state
};
found.push(candidate);
}
h=own(h,'next');
index++;
}
}
return {found,count,roots:roots.length};
}
function render(){
S.textContent=R.status;
O.textContent=[
'PAIR: '+(R.pair||'NOT FOUND'),
'HOOK CANDIDATES: '+R.candidates.length,
'CHANGES: '+R.changes,
'SAMPLES: '+R.samples.length,
'',
'HOOK SOURCES:',
...R.candidates.slice(0,18).map((x,i)=>
(i+1)+'. '+x.component+' | H'+x.hook+' | '+x.kind+'\n   '+x.summary
),
'',
'RECENT CHANGES:',
...R.samples.slice(-12).map(x=>x.time+' | '+x.component+' H'+x.hook+'\n   '+x.before+' => '+x.after),
'',
'ERRORS: '+R.errors.length,
...R.errors.slice(-4)
].join('\n');
}
function scan(){
if(!running)return;
try{
const result=scanHooks();
const now={},changes=[];
const list=result.found.slice(0,300);
R.candidates=list.map(x=>({
component:x.component,
hook:x.hook,
kind:x.kind,
summary:x.summary,
keys:x.keys,
pair:x.pair
}));
for(const x of list){
const id=x.component+'#'+x.hook+'#'+x.kind;
const sig=x.summary;
now[id]=sig;
if(last[id]!==undefined&&last[id]!==sig){
changes.push({time:new Date().toLocaleTimeString(),component:x.component,hook:x.hook,before:last[id],after:sig});
}
}
for(const x of changes){
R.samples.push(x);
R.changes++;
}
if(R.samples.length>40)R.samples=R.samples.slice(-40);
last=now;
R.status=changes.length?'HOOK STATE CHANGED':list.length?'HOOKS MONITORED':'NO HOOK STATE FOUND';
render();
}catch(e){
R.status='SCAN ERROR';
error(e);
render();
}
}
function start(){
if(timer)clearInterval(timer);
last={};
R.status='SCANNING HOOK STATE';
scan();
timer=setInterval(scan,1000);
}
P.querySelector('#m64c').onclick=()=>{
const data=JSON.stringify({
...R,
candidates:R.candidates,
samples:R.samples
},null,2);
if(navigator.clipboard?.writeText){
navigator.clipboard.writeText(data).then(()=>S.textContent='REPORT COPIED').catch(()=>prompt('Copy report:',data));
}else prompt('Copy report:',data);
};
P.querySelector('#m64r').onclick=start;
P.querySelector('#m64x').onclick=()=>{
running=false;
if(timer)clearInterval(timer);
P.remove();
};
render();
setTimeout(start,150);
})();
