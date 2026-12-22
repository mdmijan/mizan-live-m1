javascript:(()=>{
'use strict';
const ID='mizan-live-hook-v65';
document.getElementById(ID)?.remove();
const R={version:'6.5',pair:null,status:'STARTING',targets:[],samples:[],dom:[],errors:[],changes:0};
let timer=null,running=true,previous={};
const TARGETS=['_0x5d6678','_0x26894b'];
const P=document.createElement('div');
P.id=ID;
P.style.cssText='position:fixed;z-index:2147483647;top:55px;left:5px;width:320px;max-width:94vw;max-height:80vh;overflow:auto;background:rgba(8,15,26,.97);color:#eaf5ff;border:1px solid #38a9e8;border-radius:10px;padding:10px;font:12px Arial;box-shadow:0 4px 20px #0009';
P.innerHTML='<b style="font-size:14px;color:#55c8ff">MIZAN LIVE HOOK VALIDATOR V6.5</b><div id="m65s" style="margin:8px 0;color:#ffe082">INITIALIZING...</div><pre id="m65o" style="white-space:pre-wrap;overflow-wrap:anywhere"></pre><button id="m65c">COPY REPORT</button> <button id="m65r">RESCAN</button> <button id="m65x">CLOSE</button>';
(document.body||document.documentElement).appendChild(P);
const S=P.querySelector('#m65s'),O=P.querySelector('#m65o');
function err(e){R.errors.push(String(e).slice(0,180));if(R.errors.length>10)R.errors.shift()}
function own(o,k){
try{const d=Object.getOwnPropertyDescriptor(o,k);return d&&'value'in d?d.value:undefined}catch(e){return undefined}
}
function scalar(v){
if(v===null)return 'null';
if(v===undefined)return 'undefined';
if(typeof v==='string')return v.slice(0,90);
if(typeof v==='number'||typeof v==='boolean')return String(v);
return null;
}
function inspectValue(root){
const out=[],seen=new WeakSet(),q=[{v:root,path:'state',d:0}];
while(q.length&&out.length<35){
const x=q.shift(),v=x.v;
if(v===null||v===undefined)continue;
const s=scalar(v);
if(s!==null){out.push(x.path+'='+s);continue}
if(typeof v!=='object'||x.d>3||seen.has(v))continue;
seen.add(v);
if(Array.isArray(v)){
out.push(x.path+' [ARRAY '+v.length+']');
for(let i=0;i<Math.min(v.length,12);i++)q.push({v:v[i],path:x.path+'['+i+']',d:x.d+1});
}else{
const keys=Object.keys(v).slice(0,18);
out.push(x.path+' [OBJECT '+keys.join(',')+']');
for(const k of keys)q.push({v:own(v,k),path:x.path+'.'+k,d:x.d+1});
}
}
return out;
}
function componentName(f){
const t=f.type||f.elementType;
if(typeof t==='function')return t.displayName||t.name||'AnonymousFunction';
if(t&&typeof t==='object')return t.displayName||t.name||t.render?.name||'ObjectComponent';
return typeof t==='string'?t:'UnknownComponent';
}
function roots(){
const g=document.querySelector('#graph')||document.querySelector('.chart-container')||document.body;
const els=[g,...g.querySelectorAll('*')].slice(0,1600);
const a=[],seen=new WeakSet();
for(const el of els){
for(const k of Object.keys(el)){
if(!k.startsWith('__reactFiber$')&&!k.startsWith('__reactInternalInstance$'))continue;
const f=el[k];
if(f&&typeof f==='object'&&!seen.has(f)){seen.add(f);a.push(f)}
}
}
return a;
}
function scanHooks(){
const q=[],seen=new WeakSet(),found=[];
for(const f of roots()){
let n=f,d=0;
while(n&&d++<35){q.push(n);n=n.return}
}
let count=0;
while(q.length&&count<1700){
const f=q.shift();
if(!f||typeof f!=='object'||seen.has(f))continue;
seen.add(f);count++;
if(f.child)q.push(f.child);
if(f.sibling)q.push(f.sibling);
const name=componentName(f);
const p=f.memoizedProps||f.pendingProps;
const pair=p&&(p.symbol||p.asset||p.pair);
if(pair&&!R.pair)R.pair=pair;
if(!TARGETS.includes(name))continue;
let h=f.memoizedState,index=0;
const hs=new WeakSet();
while(h&&typeof h==='object'&&index<45&&!hs.has(h)){
hs.add(h);
const state=own(h,'memoizedState');
if(state!==undefined){
found.push({
component:name,
hook:index,
kind:Array.isArray(state)?'ARRAY':state===null?'NULL':typeof state,
details:inspectValue(state),
state
});
}
h=own(h,'next');
index++;
}
}
return found;
}
function visibleDOM(){
const g=document.querySelector('#graph')||document.querySelector('.chart-container');
if(!g)return {text:'GRAPH NOT FOUND',numbers:[],canvas:[]};
const text=(g.innerText||'').slice(0,1200).replace(/\s+/g,' ').trim();
const nodes=[...g.querySelectorAll('[class*="price"],[class*="quote"],[class*="rate"],[id*="price"],[id*="quote"],[id*="rate"]')].slice(0,25);
const extra=nodes.map(n=>(n.innerText||n.textContent||'').trim().slice(0,80)).filter(Boolean);
const all=(text+' '+extra.join(' ')).match(/-?\d+(?:[.,]\d+)?/g)||[];
const numbers=[...new Set(all.map(x=>Number(x.replace(',','.'))).filter(Number.isFinite))].slice(0,50);
const canvases=[...g.querySelectorAll('canvas')].slice(0,8).map(c=>c.width+'x'+c.height);
return {text,extra,numbers,canvas:canvases};
}
function render(){
S.textContent=R.status;
O.textContent=[
'PAIR: '+(R.pair||'NOT FOUND'),
'TARGET COMPONENTS: '+R.targets.length,
'HOOK CHANGES: '+R.changes,
'',
...R.targets.map(x=>x.component+' | HOOK '+x.hook+' | '+x.kind+'\n'+x.details.join('\n')),
'',
'VISIBLE CHART:',
...(R.dom.slice(-2).map(x=>x.text)),
'',
'RECENT CHANGES:',
...R.samples.slice(-10).map(x=>x.time+' | '+x.component+' H'+x.hook+'\n'+x.before+'\n=> '+x.after),
'',
'ERRORS: '+R.errors.length,
...R.errors.slice(-4)
].join('\n');
}
function scan(){
if(!running)return;
try{
const found=scanHooks(),dom=visibleDOM(),now={},changes=[];
R.targets=found.map(x=>({
component:x.component,
hook:x.hook,
kind:x.kind,
details:x.details
}));
for(const x of found){
const id=x.component+'#'+x.hook;
const sig=x.details.join('|');
now[id]=sig;
if(previous[id]!==undefined&&previous[id]!==sig){
changes.push({time:new Date().toLocaleTimeString(),component:x.component,hook:x.hook,before:previous[id],after:sig});
}
}
for(const x of changes){
R.samples.push(x);
R.changes++;
}
if(R.samples.length>35)R.samples=R.samples.slice(-35);
previous=now;
R.dom.push({
time:new Date().toLocaleTimeString(),
text:dom.text,
extra:dom.extra,
numbers:dom.numbers,
canvas:dom.canvas
});
if(R.dom.length>5)R.dom.shift();
R.status=found.length?'TARGET HOOKS FOUND':'TARGET COMPONENTS NOT FOUND';
render();
}catch(e){
R.status='SCAN ERROR';
err(e);
render();
}
}
function start(){
if(timer)clearInterval(timer);
previous={};
R.status='SCANNING TARGET HOOKS';
scan();
timer=setInterval(scan,1000);
}
P.querySelector('#m65c').onclick=()=>{
const data=JSON.stringify(R,null,2);
if(navigator.clipboard?.writeText)navigator.clipboard.writeText(data).then(()=>S.textContent='REPORT COPIED').catch(()=>prompt('Copy report:',data));
else prompt('Copy report:',data);
};
P.querySelector('#m65r').onclick=start;
P.querySelector('#m65x').onclick=()=>{
running=false;
if(timer)clearInterval(timer);
P.remove();
};
render();
setTimeout(start,150);
})();
