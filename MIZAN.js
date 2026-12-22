javascript:(()=>{
'use strict';
const ID='mizan-history-v62';
document.getElementById(ID)?.remove();
const R={version:'6.2',url:location.href,pair:null,status:'STARTING',samples:[],changes:0,errors:[],sources:[]};
let timer=null,lastSignature='',lastPair='',running=true;
const P=document.createElement('div');
P.id=ID;
P.style.cssText='position:fixed;z-index:2147483647;top:60px;left:5px;width:300px;max-width:94vw;max-height:78vh;overflow:auto;background:rgba(10,17,27,.97);color:#eaf5ff;border:1px solid #36a5e8;border-radius:10px;padding:10px;font:12px Arial;box-shadow:0 4px 20px #0009';
P.innerHTML='<div style="font-size:14px;font-weight:bold;color:#55c8ff">MIZAN HISTORY DISCOVERY V6.2</div><div id="m62s" style="margin:8px 0;color:#ffe082">INITIALIZING...</div><pre id="m62o" style="white-space:pre-wrap;overflow-wrap:anywhere">Starting scanner...</pre><button id="m62c">COPY REPORT</button> <button id="m62r">RESCAN</button> <button id="m62x">CLOSE</button>';
(document.body||document.documentElement).appendChild(P);
const S=P.querySelector('#m62s'),O=P.querySelector('#m62o');
function render(){
S.textContent=R.status;
O.textContent=[
'Pair: '+(R.pair||'NOT FOUND'),
'Source: '+(R.sources[0]||'NONE'),
'Samples: '+R.samples.length,
'Changes: '+R.changes,
'',
...R.samples.slice(-12).map(x=>x.time+' | '+x.pair+' | '+x.length+' | '+x.last+' | '+x.changed),
'',
'Errors: '+R.errors.length,
...R.errors.slice(-4)
].join('\n');
}
function err(e){R.errors.push(String(e).slice(0,180));if(R.errors.length>10)R.errors.shift()}
function getRoots(){
const g=document.querySelector('#graph')||document.querySelector('.chart-container')||document.body;
const els=[g,...g.querySelectorAll('*')].slice(0,1600);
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
function findData(){
const roots=getRoots(),queue=[],visited=new WeakSet(),found=[];
for(const f of roots){
let n=f,d=0;
while(n&&d++<35){queue.push(n);n=n.return}
}
let count=0;
while(queue.length&&count<1500){
const f=queue.shift();
if(!f||typeof f!=='object'||visited.has(f))continue;
visited.add(f);count++;
if(f.child)queue.push(f.child);
if(f.sibling)queue.push(f.sibling);
const p=f.memoizedProps||f.pendingProps;
if(!p||typeof p!=='object')continue;
const pair=p.symbol||p.asset||p.pair||null;
for(const key of ['historyPoints','initialPoints','points']){
const a=p[key];
if(!Array.isArray(a)||a.length<10)continue;
const z=a[a.length-1];
if(!z||typeof z!=='object'||!('value'in z||'price'in z))continue;
found.push({pair,key,a,length:a.length,fiber:f});
}
}
found.sort((a,b)=>b.length-a.length);
return {found,count,roots:roots.length};
}
function scan(){
if(!running)return;
try{
const result=findData();
const list=result.found;
if(!list.length){
R.status='NO LIVE HISTORY ARRAY';
R.sources=[];
render();
return;
}
let chosen=list.find(x=>x.pair&&x.pair===R.pair);
if(!chosen)chosen=list.find(x=>x.key==='historyPoints')||list[0];
const pair=chosen.pair||R.pair||'UNKNOWN';
const a=chosen.a;
const last=a[a.length-1],prev=a[a.length-2];
const value=last.value??last.price??null;
const time=last.time??last.t??null;
const signature=pair+'|'+chosen.length+'|'+time+'|'+value+'|'+(prev?.value??prev?.price??'');
const changed=signature!==lastSignature;
if(lastPair&&pair!==lastPair){
R.samples=[];
lastSignature='';
R.changes=0;
}
if(changed&&lastSignature)R.changes++;
lastSignature=signature;
lastPair=pair;
R.pair=pair;
R.sources=[chosen.key];
R.status=changed?'LIVE SCAN OK':'DATA UNCHANGED';
R.samples.push({
time:new Date().toLocaleTimeString(),
pair,
length:chosen.length,
last:value,
changed:changed?'CHANGED':'SAME',
timestamp:time
});
if(R.samples.length>30)R.samples.shift();
render();
}catch(e){
R.status='SCAN ERROR';
err(e);
render();
}
}
function start(){
if(timer)clearInterval(timer);
lastSignature='';
R.status='SCANNING';
scan();
timer=setInterval(scan,1000);
}
P.querySelector('#m62c').onclick=()=>{
const data=JSON.stringify(R,null,2);
if(navigator.clipboard?.writeText){
navigator.clipboard.writeText(data).then(()=>S.textContent='REPORT COPIED').catch(()=>prompt('Copy report:',data));
}else prompt('Copy report:',data);
};
P.querySelector('#m62r').onclick=start;
P.querySelector('#m62x').onclick=()=>{
running=false;
if(timer)clearInterval(timer);
P.remove();
};
render();
setTimeout(start,100);
})();
