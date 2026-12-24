(()=>{
'use strict';

const ID='mizan-history-tracker';
const STYLE=ID+'-style';
document.getElementById(ID)?.remove();
document.getElementById(STYLE)?.remove();

const S={
symbol:'',
points:new Map(),
candles:[],
scans:0,
added:0,
lastAdded:0,
scrolls:0,
source:'Waiting',
running:true,
timer:null,
store:null,
touchX:null
};

const css=document.createElement('style');
css.id=STYLE;
css.textContent=`
#${ID}{
position:fixed;
z-index:2147483647;
top:68px;
left:6px;
width:330px;
max-width:calc(100vw - 12px);
max-height:78vh;
overflow:auto;
background:rgba(5,15,25,.96);
color:#e9f5ff;
border:1px solid #32849a;
border-radius:10px;
box-shadow:0 5px 24px #0009;
font:11px Arial,sans-serif;
user-select:none
}
#${ID} *{box-sizing:border-box}
#${ID} .head{
display:flex;
justify-content:space-between;
align-items:center;
padding:9px;
background:linear-gradient(90deg,#087f8c,#2455a4);
font-weight:bold;
cursor:move;
touch-action:none
}
#${ID} button{
border:1px solid #467b91;
border-radius:5px;
background:#17435b;
color:#fff;
padding:6px 7px;
font-size:10px;
font-weight:bold
}
#${ID} button:active{background:#087f8c}
#${ID} .body{padding:8px}
#${ID} .row{
display:flex;
justify-content:space-between;
gap:7px;
margin:6px 0;
align-items:center
}
#${ID} .muted{color:#9fb4c8}
#${ID} .value{
font-weight:bold;
color:#8fffc0;
text-align:right
}
#${ID} .grid{
display:grid;
grid-template-columns:1fr 1fr;
gap:5px;
margin:8px 0
}
#${ID} .stat{
background:#ffffff0d;
border:1px solid #ffffff12;
border-radius:6px;
padding:7px
}
#${ID} .stat b{
display:block;
font-size:16px;
color:#8fffc0;
margin-top:3px
}
#${ID} .actions{
display:grid;
grid-template-columns:1fr 1fr;
gap:5px;
margin-top:9px
}
#${ID} .actions button{width:100%}
#${ID} .status{
padding:7px;
background:#ffffff0d;
border-radius:5px;
color:#a9d9e8;
line-height:1.45;
overflow-wrap:anywhere;
margin-top:7px
}
#${ID}.min .body{display:none}
`;
document.head.appendChild(css);

const panel=document.createElement('div');
panel.id=ID;
panel.innerHTML=`
<div class="head" id="mht-drag">
<span>◷ MIZAN HISTORY TRACKER</span>
<span>
<button id="mht-min">−</button>
<button id="mht-close">×</button>
</span>
</div>
<div class="body">

<div class="row">
<span class="muted">ASSET</span>
<b class="value" id="mht-symbol">DETECTING</b>
</div>

<div class="grid">
<div class="stat">
<span class="muted">M1 CANDLES</span>
<b id="mht-candles">0</b>
</div>
<div class="stat">
<span class="muted">DATA SPAN</span>
<b id="mht-span">0d 0h</b>
</div>
<div class="stat">
<span class="muted">UNIQUE TICKS</span>
<b id="mht-points">0</b>
</div>
<div class="stat">
<span class="muted">NEW DATA ADDED</span>
<b id="mht-added">0</b>
</div>
</div>

<div class="row">
<span class="muted">OLDEST CANDLE</span>
<b class="value" id="mht-oldest">--</b>
</div>

<div class="row">
<span class="muted">LATEST CANDLE</span>
<b class="value" id="mht-latest">--</b>
</div>

<div class="row">
<span class="muted">BACK-SCROLL EVENTS</span>
<b class="value" id="mht-scrolls">0</b>
</div>

<div class="row">
<span class="muted">SCAN / SOURCE</span>
<b class="value" id="mht-source">0 / Waiting</b>
</div>

<div class="actions">
<button id="mht-json">COPY DATA JSON</button>
<button id="mht-csv">COPY DATA CSV</button>
<button id="mht-report">COPY REPORT</button>
<button id="mht-download">DOWNLOAD JSON</button>
<button id="mht-pause">PAUSE</button>
<button id="mht-reset">RESET DATA</button>
</div>

<div class="status" id="mht-status">
চার্টের বাম দিকে টানুন। লোড হওয়া ডেটা থেকে M1 ক্যান্ডেল তৈরি হবে।
</div>
</div>
`;
document.body.appendChild(panel);

const $=id=>document.getElementById(id);

function timeSec(v){
let t=Number(v);
if(!Number.isFinite(t)||t<=0)return NaN;
if(t>1e12)t/=1000;
return t;
}

function dateText(t){
if(!t)return '--';
try{
return new Date(t*1000).toLocaleString();
}catch(e){
return '--';
}
}

function getChartData(){

const root=document.querySelector('#graph');
if(!root)return null;

let foundStore=null;
let symbol='';
let history=[];
let initial=[];

const nodes=[
root,
...root.querySelectorAll('*')
].slice(0,2500);

for(const el of nodes){

for(const key of Object.keys(el)){

if(
!key.startsWith('__reactFiber$')&&
!key.startsWith('__reactInternalInstance$')
)continue;

for(
let f=el[key],depth=0;
f&&depth<28;
f=f.return,depth++
){

const props=f.memoizedProps||f.pendingProps;

if(props){

const sym=
props.symbol||
props.asset||
props.activeSymbol;

if(typeof sym==='string'&&sym.length>2){
symbol=sym;
}

if(
Array.isArray(props.historyPoints)&&
props.historyPoints.length>history.length
){
history=props.historyPoints;
}

if(
Array.isArray(props.initialPoints)&&
props.initialPoints.length>initial.length
){
initial=props.initialPoints;
}

}

const node=f.stateNode;

if(node?.plot){

if(
Array.isArray(node.plot.initialPoints)&&
node.plot.initialPoints.length>initial.length
){
initial=node.plot.initialPoints;
}

if(
Array.isArray(node.plot.historyPoints)&&
node.plot.historyPoints.length>history.length
){
history=node.plot.historyPoints;
}

}

for(
let h=f.memoizedState;
h;
h=h.next
){

const v=h.memoizedState;
const candidate=v?.[1]?.[0];

if(
candidate&&
typeof candidate.getState==='function'
){
foundStore=candidate;
}

if(
v&&
typeof v.getState==='function'
){
foundStore=v;
}

}

}

}

}

if(foundStore){
S.store=foundStore;
}

let storePoints=[];

if(S.store){

try{

const st=S.store.getState();

const g=
st?.chartSettings?.chartById?.graph;

if(g){

symbol=g.symbol||symbol;

if(Array.isArray(g.historyPoints)){
storePoints=g.historyPoints;
}

if(
Array.isArray(g.initialPoints)&&
g.initialPoints.length>initial.length
){
initial=g.initialPoints;
}

}

}catch(e){}

}

const unique=new Map();

const add=arr=>{

if(!Array.isArray(arr))return;

for(const p of arr){

const t=timeSec(
p?.time??
p?.timestamp??
p?.t
);

const v=Number(
p?.value??
p?.price??
p?.close??
p?.y
);

if(
!Number.isFinite(t)||
!Number.isFinite(v)||
v<=0
)continue;

unique.set(
t.toFixed(4)+'_'+v,
{time:t,value:v}
);

}

};

add(initial);
add(history);
add(storePoints);

return{
symbol:symbol||'UNKNOWN',
points:[...unique.values()].sort(
(a,b)=>a.time-b.time
),
source:[
initial.length?'initialPoints':'',
history.length?'historyPoints':'',
storePoints.length?'store':''
].filter(Boolean).join('+')||'React chart'
};

}

function makeCandles(){

const map=new Map();

const points=[
...S.points.values()
].sort((a,b)=>a.time-b.time);

for(const p of points){

const t=Math.floor(p.time/60)*60;

let c=map.get(t);

if(!c){

map.set(
t,
c={
time:t,
open:p.value,
high:p.value,
low:p.value,
close:p.value,
ticks:0,
first:p.time,
last:p.time
}
);

c=map.get(t);

}

if(p.time<c.first){
c.first=p.time;
c.open=p.value;
}

if(p.time>=c.last){
c.last=p.time;
c.close=p.value;
}

c.high=Math.max(c.high,p.value);
c.low=Math.min(c.low,p.value);
c.ticks++;

}

S.candles=[
...map.values()
].sort((a,b)=>a.time-b.time);

}

function render(){

makeCandles();

const c=S.candles;
const first=c[0];
const last=c.at(-1);

const span=
first&&last?
Math.max(0,last.time-first.time):
0;

$('mht-symbol').textContent=S.symbol||'--';

$('mht-candles').textContent=
c.length.toLocaleString();

$('mht-span').textContent=
Math.floor(span/86400)+'d '+
Math.floor(span%86400/3600)+'h';

$('mht-points').textContent=
S.points.size.toLocaleString();

$('mht-added').textContent=
S.lastAdded.toLocaleString();

$('mht-oldest').textContent=
dateText(first?.time);

$('mht-latest').textContent=
dateText(last?.time);

$('mht-scrolls').textContent=S.scrolls;

$('mht-source').textContent=
S.scans+' / '+S.source;

$('mht-status').textContent=
first&&last?
'M1 ক্যান্ডেল: '+c.length+
' | ডেটা সময়সীমা: '+
(span/3600).toFixed(2)+
' ঘণ্টা | এই স্ক্যানে নতুন ডেটা: '+
S.lastAdded:
'চার্ট ডেটা পাওয়া যায়নি। #graph ও চার্ট লোড হয়েছে কি না পরীক্ষা করুন।';

}

function scan(){

if(!S.running)return;

S.scans++;

const data=getChartData();

if(data){

if(
S.symbol&&
S.symbol!==data.symbol
){

S.points.clear();
S.candles=[];
S.added=0;
S.lastAdded=0;
S.scrolls=0;

}

S.symbol=data.symbol;
S.source=data.source;

let n=0;

for(const p of data.points){

const k=
p.time.toFixed(4)+'_'+p.value;

if(!S.points.has(k)){
S.points.set(k,p);
n++;
}

}

S.lastAdded=n;
S.added+=n;

if(S.points.size>300000){

const a=[
...S.points.entries()
].sort((x,y)=>x[1].time-y[1].time);

for(
let i=0;
i<a.length-250000;
i++
){
S.points.delete(a[i][0]);
}

}

}else{

S.lastAdded=0;
S.source='chart data not found';

}

render();

}

function csvData(){

const rows=[
[
'time_iso',
'unix_seconds',
'open',
'high',
'low',
'close',
'tick_count'
]
];

for(const c of S.candles){

rows.push([
new Date(c.time*1000).toISOString(),
c.time,
c.open,
c.high,
c.low,
c.close,
c.ticks
]);

}

return rows.map(r=>
r.map(v=>
'"'+String(v).replace(/"/g,'""')+'"'
).join(',')
).join('\n');

}

function jsonData(){

return JSON.stringify({

project:'MIZAN.js',
tool:'MIZAN HISTORY TRACKER',
symbol:S.symbol,
timeframe:'M1',
exported_at:new Date().toISOString(),

summary:{
candle_count:S.candles.length,
unique_tick_count:S.points.size,
oldest:S.candles[0]?.time||null,
latest:S.candles.at(-1)?.time||null,
backscroll_events:S.scrolls,
scans:S.scans,
source:S.source
},

candles:S.candles.map(c=>({

time:c.time,
time_iso:new Date(c.time*1000).toISOString(),
open:c.open,
high:c.high,
low:c.low,
close:c.close,
tick_count:c.ticks

})),

ticks:[
...S.points.values()
].sort((a,b)=>a.time-b.time).map(p=>({

time:p.time,
value:p.value

}))

},null,2);

}

async function copyText(text,success){

try{

if(navigator.clipboard?.writeText){

await navigator.clipboard.writeText(text);

}else{

const ta=document.createElement('textarea');

ta.value=text;

ta.style.cssText=
'position:fixed;left:-9999px;top:0';

document.body.appendChild(ta);
ta.select();

const ok=document.execCommand('copy');

ta.remove();

if(!ok){
throw Error('Copy not available');
}

}

$('mht-status').textContent=success;

}catch(e){

const ta=document.createElement('textarea');

ta.value=text;

ta.style.cssText=
'position:fixed;inset:10px;width:90vw;height:60vh;z-index:2147483647';

document.body.appendChild(ta);
ta.focus();
ta.select();

$('mht-status').textContent=
'স্বয়ংক্রিয় কপি হয়নি—খোলা বক্স থেকে Select All করে Copy করুন।';

}

}

function report(){

const c=S.candles;
const a=c[0];
const b=c.at(-1);

return[
'MIZAN HISTORY TRACKER',
'Asset: '+S.symbol,
'Timeframe: M1',
'M1 Candles: '+c.length,
'Unique Ticks: '+S.points.size,
'Data Span Hours: '+
(a&&b?((b.time-a.time)/3600).toFixed(2):0),
'Oldest: '+dateText(a?.time),
'Latest: '+dateText(b?.time),
'Back-scroll Events: '+S.scrolls,
'Scans: '+S.scans,
'Source: '+S.source
].join('\n');

}

$('mht-json').onclick=()=>{
copyText(
jsonData(),
'সম্পূর্ণ JSON ডেটা কপি হয়েছে।'
);
};

$('mht-csv').onclick=()=>{
copyText(
csvData(),
'M1 ক্যান্ডেলের CSV ডেটা কপি হয়েছে।'
);
};

$('mht-report').onclick=()=>{
copyText(
report(),
'রিপোর্ট কপি হয়েছে।'
);
};

$('mht-download').onclick=()=>{

const blob=new Blob(
[jsonData()],
{type:'application/json'}
);

const url=URL.createObjectURL(blob);

const a=document.createElement('a');

a.href=url;
a.download=
'MIZAN_HISTORY_'+
(S.symbol||'DATA')+
'.json';

document.body.appendChild(a);
a.click();
a.remove();

setTimeout(
()=>URL.revokeObjectURL(url),
1500
);

};

$('mht-pause').onclick=()=>{

S.running=!S.running;

$('mht-pause').textContent=
S.running?'PAUSE':'RESUME';

if(S.running){
scan();
}

};

$('mht-reset').onclick=()=>{

if(confirm(
'এই সেশনের সব সংগৃহীত ডেটা মুছে ফেলবেন?'
)){

S.points.clear();
S.candles=[];
S.added=0;
S.lastAdded=0;
S.scrolls=0;
S.scans=0;

render();

}

};

$('mht-min').onclick=()=>{
panel.classList.toggle('min');
};

$('mht-close').onclick=()=>{

clearInterval(S.timer);

panel.remove();

document.getElementById(STYLE)?.remove();

};

let dragging=false;
let dx=0;
let dy=0;

$('mht-drag').addEventListener(
'pointerdown',
e=>{

if(e.target.tagName==='BUTTON')return;

dragging=true;

dx=e.clientX-panel.offsetLeft;
dy=e.clientY-panel.offsetTop;

$('mht-drag').setPointerCapture(e.pointerId);

}
);

$('mht-drag').addEventListener(
'pointermove',
e=>{

if(!dragging)return;

panel.style.left=
Math.max(0,e.clientX-dx)+'px';

panel.style.top=
Math.max(0,e.clientY-dy)+'px';

}
);

$('mht-drag').addEventListener(
'pointerup',
()=>dragging=false
);

$('mht-drag').addEventListener(
'pointercancel',
()=>dragging=false
);

let wheelAt=0;

document.addEventListener(
'wheel',
e=>{

if(panel.contains(e.target))return;

if(e.deltaX<0||e.deltaY<0){

const now=Date.now();

if(now-wheelAt>600){

S.scrolls++;
wheelAt=now;

$('mht-scrolls').textContent=
S.scrolls;

}

}

},
{passive:true,capture:true}
);

document.addEventListener(
'touchstart',
e=>{

if(panel.contains(e.target))return;

const t=e.touches?.[0];

if(t)S.touchX=t.clientX;

},
{passive:true,capture:true}
);

document.addEventListener(
'touchend',
e=>{

if(panel.contains(e.target))return;

const t=e.changedTouches?.[0];

if(
t&&
S.touchX!==null&&
t.clientX-S.touchX>40
){

S.scrolls++;

$('mht-scrolls').textContent=
S.scrolls;

}

S.touchX=null;

},
{passive:true,capture:true}
);

scan();

S.timer=setInterval(scan,1000);

})();
