javascript:(()=>{
'use strict';
const ID='mizan-live-source-v63';
document.getElementById(ID)?.remove();
const R={version:'6.3',pair:null,status:'STARTING',samples:[],sources:[],globals:[],errors:[],changes:0};
let running=true,timer=null,last={},lastDOM='';
const P=document.createElement('div');
P.id=ID;
P.style.cssText='position:fixed;z-index:2147483647;top:55px;left:5px;width:310px;max-width:94vw;max-height:80vh;overflow:auto;background:rgba(9,16,27,.97);color:#eaf5ff;border:1px solid #39a9e8;border-radius:10px;padding:10px;font:12px Arial;box-shadow:0 4px 20px #0009';
P.innerHTML='<b style="font-size:14px;color:#55c8ff">MIZAN LIVE SOURCE DISCOVERY V6.3</b><div id="m63s" style="margin:8px 0;color:#ffe082">INITIALIZING</div><pre id="m63o" style="white-space:pre-wrap;overflow-wrap:anywhere"></pre><button id="m63c">COPY REPORT</button> <button id="m63r">RESCAN</button> <button id="m63x">CLOSE</button>';
(document.body||document.documentElement).appendChild(P);
const S=P.querySelector('#m63s'),O=P.querySelector('#m63o');
function error(e){R.errors.push(String(e).slice(0,160));if(R.errors.length>12)R.errors.shift()}
function render(){
S.textContent=R.status;
O.textContent=[
'PAIR: '+(R.pair||'NOT FOUND'),
'',
'SAMPLES: '+R.samples.length,
'CHANGES: '+R.changes,
'',
'SOURCE CHANGES:',
...R.sources.slice(-15),
'',
'GLOBAL OBJECTS:',
...R.globals.slice(0,20),
'',
'LATEST SAMPLES:',
...R.samples.slice(-8).map(x=>x.time+' | '+x.dom+' | '+x.fiber+' | '+x.globals),
'',
'ERRORS: '+R.errors.length,
...R.errors.slice(-4)
].join('\n');
}
function reactRoots(){
const g=document.querySelector('#graph')||document.querySelector('.chart-container')||document.body;
const els=[g,...g.querySelectorAll('*')].slice(0,1400);
const out=[],seen=new WeakSet();
for(const el of els){
for(const k of Object.keys(el)){
if(!k.startsWith('__reactFiber$')&&!k.startsWith('__reactInternalInstance$'))continue;
const f=el[k];
if(f&&typeof f==='object'&&!seen.has(f)){seen.add(f);out.push(f)}
}
}
return out;
}
function valueOf(x){
if(!x||typeof x!=='object')return null;
return x.value??x.price??x.close??x.last??x.rate??null;
}
function inspectHooks(f,add){
let h=f.memoizedState,n=0;
const seen=new WeakSet();
while(h&&typeof h==='object'&&n++<35&&!seen.has(h)){
seen.add(h);
const v=h.memoizedState;
if(Array.isArray(v)&&v.length>8){
const z=v[v.length-1],val=valueOf(z);
if(val!==null)add('HOOK_ARRAY',v.length,val,z.time??z.t??null);
}else if(v&&typeof v==='object'){
const val=valueOf(v);
if(val!==null)add('HOOK_OBJECT',1,val,v.time??v.t??null);
}
h=h.next;
}
}
function inspectFiber(){
const roots=reactRoots(),q=[],seen=new WeakSet(),found=[];
for(const f of roots){
let n=f,d=0;
while(n&&d++<30){q.push(n);n=n.return}
}
let count=0;
function add(type,len,val,time,pair){
found.push({type,len,val,time,pair:pair||''});
}
while(q.length&&count<1300){
const f=q.shift();
if(!f||typeof f!=='object'||seen.has(f))continue;
seen.add(f);count++;
if(f.child)q.push(f.child);
if(f.sibling)q.push(f.sibling);
const p=f.memoizedProps||f.pendingProps;
if(p&&typeof p==='object'){
const pair=p.symbol||p.asset||p.pair;
if(pair&&!R.pair)R.pair=pair;
for(const k of ['historyPoints','initialPoints','points','quotes','quote','currentQuote','price','lastPrice']){
const v=p[k];
if(Array.isArray(v)&&v.length>3){
const z=v[v.length-1],val=valueOf(z);
if(val!==null)add(k,v.length,val,z.time??z.t??null,pair);
}else if(v&&typeof v==='object'){
const val=valueOf(v);
if(val!==null)add(k,1,val,v.time??v.t??null,pair);
}else if(typeof v==='number'&&/price|quote/i.test(k))add(k,1,v,null,pair);
}
}
inspectHooks(f,add);
}
return {count,roots:roots.length,found};
}
function globalScan(){
const names=Object.keys(window).filter(k=>/store|redux|chart|quote|price|market|socket|ws|candle/i.test(k)).slice(0,100);
const out=[];
for(const name of names){
try{
const d=Object.getOwnPropertyDescriptor(window,name);
if(!d||!('value'in d))continue;
const v=d.value;
if(!v||typeof v!=='object')continue;
const keys=Object.keys(v).slice(0,30);
if(keys.length)out.push(name+' ['+keys.join(', ')+']');
}catch(e){}
}
return out;
}
function domScan(){
const g=document.querySelector('#graph')||document.querySelector('.chart-container');
const canvas=g?.querySelectorAll('canvas')||[];
const text=(g?.innerText||'').slice(0,700).replace(/\s+/g,' ').trim();
const info='CANVAS '+canvas.length+' | '+[...canvas].map(c=>c.width+'x'+c.height).join(',')+' | '+text;
return info;
}
function scan(){
if(!running)return;
try{
const f=inspectFiber();
const gs=globalScan();
const dom=domScan();
const fiber=f.found.slice(0,35).map(x=>x.type+':'+x.len+':'+x.val+':'+x.time).join('|');
const globals=gs.join('|');
const fp={fiber,globals,dom};
let changed=[];
for(const k of Object.keys(fp)){
if(last[k]!==fp[k])changed.push(k);
}
if(changed.length&&R.samples.length)R.changes++;
last=fp;
R.globals=gs;
R.sources=f.found.slice(0,35).map(x=>x.type+' length='+x.len+' value='+x.val+' time='+x.time+(x.pair?' pair='+x.pair:''));
R.samples.push({
time:new Date().toLocaleTimeString(),
dom:dom!==lastDOM?'CHANGED':'SAME',
fiber:changed.includes('fiber')?'CHANGED':'SAME',
globals:changed.includes('globals')?'CHANGED':'SAME'
});
lastDOM=dom;
if(R.samples.length>30)R.samples.shift();
R.status=f.found.length?'MONITORING LIVE SOURCES':'SEARCHING LIVE SOURCES';
if(!R.pair){
const m=location.href.match(/[A-Z]{3,8}[A-Z]{3,8}_otc/i);
if(m)R.pair=m[0];
}
render();
}catch(e){
R.status='SCAN ERROR';
error(e);
render();
}
}
function start(){
if(timer)clearInterval(timer);
R.status='SCANNING';
scan();
timer=setInterval(scan,1000);
}
P.querySelector('#m63c').onclick=()=>{
const data=JSON.stringify(R,null,2);
if(navigator.clipboard?.writeText)navigator.clipboard.writeText(data).then(()=>S.textContent='REPORT COPIED').catch(()=>prompt('Copy report:',data));
else prompt('Copy report:',data);
};
P.querySelector('#m63r').onclick=start;
P.querySelector('#m63x').onclick=()=>{
running=false;
if(timer)clearInterval(timer);
P.remove();
};
render();
setTimeout(start,150);
})();
