(function(){
'use strict';

/* MIZAN POWER MAP AI V1.0 */

const VERSION='1.0';
const ID='mizan-power-map-v10';
const PREFIX='MIZAN_POWER_MAP_V10_';
const MAX_CANDLES=2500;
const MIN_MATCHES=20;
const MAX_NEIGHBORS=60;
const REFRESH=2500;

document.getElementById(ID)?.remove();
document.getElementById(ID+'-style')?.remove();
document.getElementById(ID+'-svg')?.remove();

let candles=[];
let samples=[];
let pair='UNKNOWN';
let lastKey='';
let timer=null;
let minimized=false;
let drag=null;
let lastPrediction=null;

const el=id=>document.getElementById(ID+'-'+id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const avg=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:0;
const median=a=>{
if(!a.length)return 1;
const b=a.slice().sort((x,y)=>x-y);
return b[Math.floor(b.length/2)]||1;
};
const fmt=(n,d=2)=>Number.isFinite(n)?n.toFixed(d):'--';

function getPair(){
const text=(document.body?.innerText||'').slice(0,10000);
const found=text.match(/\b[A-Z]{6}(?:_otc)?\b/gi)||[];
return found.find(x=>x.toLowerCase().endsWith('_otc'))||
found[0]||'UNKNOWN';
}

function findHistory(){
const graph=document.querySelector('#graph')||
document.querySelector('[id*=graph]');

if(!graph)return null;

const queue=[graph];
const visited=new Set();
const roots=[];
let count=0;

while(queue.length&&count<700){
const node=queue.shift();
if(!node||visited.has(node))continue;
visited.add(node);
count++;

try{
for(const key of Object.keys(node)){
if(key.startsWith('__reactProps$')){
roots.push(node[key]);
}
if(key.startsWith('__reactFiber$')||
key.startsWith('__reactInternalInstance$')){
let f=node[key];
let guard=0;
while(f&&guard++<20){
if(f.memoizedProps)roots.push(f.memoizedProps);
if(f.pendingProps)roots.push(f.pendingProps);
if(f.stateNode)roots.push(f.stateNode);
f=f.return;
}
}
}
}catch(e){}

if(node.children){
for(let i=0;i<Math.min(node.children.length,35);i++){
queue.push(node.children[i]);
}
}
}

let best=null;
let bestLength=0;
const scanned=new Set();

function scan(obj,depth){
if(!obj||typeof obj!=='object'||depth>6||scanned.has(obj))return;
scanned.add(obj);

if(Array.isArray(obj)){
if(obj.length>bestLength&&obj.length>=30){
const test=obj.slice(-5);
const valid=test.every(p=>p&&typeof p==='object'&&
('time'in p||'timestamp'in p)&&
('value'in p||'price'in p||'close'in p));

if(valid){
best=obj;
bestLength=obj.length;
}
}
return;
}

let keys;
try{keys=Object.keys(obj).slice(0,120)}catch(e){return}

for(const key of keys){
let v;
try{v=obj[key]}catch(e){continue}
if(v&&typeof v==='object')scan(v,depth+1);
}
}

roots.forEach(r=>scan(r,0));
return best;
}

function makeCandles(points){
const rows=[];

for(const p of points||[]){
let t=Number(p.time??p.timestamp??p.t);
let v=Number(p.value??p.price??p.close??p.y);

if(t>1e12)t/=1000;
if(t>0&&v>0&&Number.isFinite(v)){
rows.push({t,v});
}
}

rows.sort((a,b)=>a.t-b.t);
const map=new Map();

for(const p of rows){
const time=Math.floor(p.t/60)*60;
let c=map.get(time);

if(!c){
c={time,open:p.v,high:p.v,low:p.v,close:p.v,ticks:1};
map.set(time,c);
}else{
c.high=Math.max(c.high,p.v);
c.low=Math.min(c.low,p.v);
c.close=p.v;
c.ticks++;
}
}

let out=[...map.values()].sort((a,b)=>a.time-b.time);
const current=Math.floor(Date.now()/60000)*60;

if(out.length&&out[out.length-1].time>=current)out.pop();

return out.slice(-MAX_CANDLES).filter(c=>
c.high>=c.low&&c.open>0&&c.close>0
);
}

/* POWER CALCULATION */

function powerOf(c,previous){
const range=Math.max(c.high-c.low,1e-10);
const body=c.close-c.open;
const direction=body>0?1:body<0?-1:0;

const bodyRatio=Math.abs(body)/range;
const upper=(c.high-Math.max(c.open,c.close))/range;
const lower=(Math.min(c.open,c.close)-c.low)/range;
const closePosition=(c.close-c.low)/range;

const oldRanges=previous.slice(-20).map(x=>x.high-x.low);
const averageRange=median(oldRanges);
const expansion=range/Math.max(averageRange,1e-10);

const tickValues=previous.slice(-20).map(x=>x.ticks||1);
const averageTicks=avg(tickValues)||1;
const activity=(c.ticks||1)/averageTicks;

const closeStrength=direction===1?
closePosition:
direction===-1?1-closePosition:.5;

const bodyPower=bodyRatio*350000;
const rangePower=clamp(expansion/2,0,1)*200000;
const closePower=clamp(closeStrength,0,1)*200000;
const activityPower=clamp(activity/2,0,1)*150000;
const wickPower=clamp(1-Math.abs(upper-lower),0,1)*100000;

const power=Math.round(clamp(
bodyPower+rangePower+closePower+activityPower+wickPower,
0,1000000
));

return{
power,
direction,
bodyRatio,
upper,
lower,
closePosition,
expansion,
activity,
range,
body
};
}

/* MARKET CONDITION FEATURES */

function getFeatures(data,index){
if(index<4)return null;

const a=powerOf(data[index],data.slice(0,index));
const b=powerOf(data[index-1],data.slice(0,index-1));
const c=powerOf(data[index-2],data.slice(0,index-2));
const d=powerOf(data[index-3],data.slice(0,index-3));

const trend=(a.direction+b.direction+c.direction)/3;
const powerMomentum=(a.power-b.power)/1000000;
const powerAverage=(a.power+b.power+c.power)/3000000;
const wickPressure=a.lower-a.upper;
const bodyAverage=(a.bodyRatio+b.bodyRatio+c.bodyRatio)/3;

return{
power:a.power,
details:a,
x:[
a.power/1000000,
a.direction,
a.bodyRatio,
a.upper,
a.lower,
a.closePosition,
clamp(a.expansion/3,0,1),
clamp(a.activity/3,0,1),
b.power/1000000,
b.direction,
c.power/1000000,
c.direction,
trend,
powerMomentum,
powerAverage,
wickPressure,
bodyAverage,
d.direction
]
};
}

/* TRAINING: CONDITION BEFORE TARGET CANDLE */

function buildSamples(data){
const result=[];

for(let i=4;i<data.length;i++){
const f=getFeatures(data,i-1);
if(!f)continue;

const target=data[i];
const outcome=target.close>target.open?1:
target.close<target.open?-1:0;

if(!outcome)continue;

result.push({
x:f.x,
power:f.power,
y:outcome,
targetTime:target.time
});
}

return result;
}

/* HISTORICAL SIMILARITY SEARCH */

function predict(feature,history,excludeTarget){
const pool=history.filter(s=>
excludeTarget==null||s.targetTime<excludeTarget
);

if(pool.length<MIN_MATCHES){
return{
signal:'WAIT',confidence:0,
up:0,down:0,count:pool.length
};
}

const distances=pool.map(s=>{
let distance=0;

for(let i=0;i<feature.x.length;i++){
let weight=1;

if(i===0||i===8||i===10)weight=1.5;
if(i===1||i===9||i===11||i===17)weight=1.3;
if(i===2||i===3||i===4||i===5)weight=1.2;

const diff=feature.x[i]-s.x[i];
distance+=diff*diff*weight;
}

return{s,d:Math.sqrt(distance/feature.x.length)};
}).sort((a,b)=>a.d-b.d).slice(0,MAX_NEIGHBORS);

const matches=distances.filter(x=>x.d<0.85);
if(matches.length<MIN_MATCHES){
return{
signal:'WAIT',confidence:0,
up:0,down:0,count:matches.length
};
}

let up=0,down=0,total=0;

for(const item of matches){
const weight=Math.exp(-2.5*item.d);
total+=weight;
if(item.s.y===1)up+=weight;
else down+=weight;
}

const upPercent=up/total*100;
const downPercent=down/total*100;
const confidence=Math.round(Math.abs(upPercent-downPercent));

let signal='WAIT';
if(upPercent>=58)signal='GREEN';
if(downPercent>=58)signal='RED';

return{
signal,
confidence,
up:Math.round(upPercent),
down:Math.round(downPercent),
count:matches.length
};
}

/* WALK-FORWARD VALIDATION */

function validate(data){
let win=0,loss=0,test=0;

const start=Math.max(65,data.length-100);

for(let i=start;i<data.length;i++){
const f=getFeatures(data,i-1);
if(!f)continue;

const training=buildSamples(data.slice(0,i));
const p=predict(f,training,data[i].time);

if(p.signal==='WAIT')continue;

const actual=data[i].close>data[i].open?'GREEN':'RED';
test++;

if(p.signal===actual)win++;
else loss++;
}

return{
win,loss,test,
accuracy:test?win/test*100:0
};
}

/* SESSION STATISTICS */

function key(){
return PREFIX+pair;
}

function readStats(){
try{
return JSON.parse(localStorage.getItem(key())||'{}')||
{};
}catch(e){return{}}
}

function writeStats(s){
try{localStorage.setItem(key(),JSON.stringify(s))}catch(e){}
}

function resolvePending(){
const s=readStats();
if(!s.pending)return s;

const target=candles.find(c=>c.time===s.pending.time);
if(!target)return s;

s.stats=s.stats||{win:0,loss:0,draw:0};

const actual=target.close>target.open?'GREEN':
target.close<target.open?'RED':'DRAW';

if(actual==='DRAW')s.stats.draw++;
else if(actual===s.pending.signal)s.stats.win++;
else s.stats.loss++;

s.lastResult={
prediction:s.pending.signal,
actual,
time:target.time
};

s.pending=null;
writeStats(s);
return s;
}

function savePending(p){
if(p.signal==='WAIT'||!candles.length)return;

const s=readStats();
const targetTime=candles[candles.length-1].time+60;

if(s.pending&&s.pending.time===targetTime)return;

s.pending={
signal:p.signal,
time:targetTime,
confidence:p.confidence
};

writeStats(s);
}

/* CHART VISUALIZATION */

function getChartRoot(){
const graph=document.querySelector('#graph')||
document.querySelector('[id*=graph]');

if(!graph)return null;
return graph.tagName==='CANVAS'?graph.parentElement:graph;
}

function drawChart(){
const root=getChartRoot();
if(!root||candles.length<5)return;

let svg=document.getElementById(ID+'-svg');

if(!svg){
svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
svg.id=ID+'-svg';
svg.style.cssText=
'position:absolute;inset:0;width:100%;height:100%;' +
'pointer-events:none;z-index:20;overflow:hidden;';
root.style.position=root.style.position==='static'?'relative':root.style.position;
root.appendChild(svg);
}

const width=root.clientWidth||600;
const height=root.clientHeight||400;
svg.setAttribute('viewBox',`0 0 ${width} ${height}`);
svg.setAttribute('width',width);
svg.setAttribute('height',height);
svg.innerHTML='';

const visible=candles.slice(-48);
const highs=visible.map(c=>c.high);
const lows=visible.map(c=>c.low);
const max=Math.max(...highs);
const min=Math.min(...lows);
const spread=Math.max(max-min,1e-10);

const left=12;
const right=width-12;
const top=24;
const bottom=height-35;
const xStep=(right-left)/Math.max(visible.length-1,1);

const y=value=>bottom-(value-min)/spread*(bottom-top);
const make=(tag,attrs,text)=>{
const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
Object.entries(attrs||{}).forEach(([k,v])=>node.setAttribute(k,v));
if(text!==undefined)node.textContent=text;
svg.appendChild(node);
return node;
};

const ribbon=[];
const powers=[];

visible.forEach((c,i)=>{
const index=candles.length-visible.length+i;
const f=getFeatures(candles,index);
if(!f)return;

const x=left+i*xStep;
const py=y(c.high)-9;
const color=f.details.direction===1?'#19e879':
f.details.direction===-1?'#ff4d65':'#e6c85c';

powers.push(f.power);

make('circle',{
cx:x,cy:py,r:2.7,
fill:color,
opacity:.9
});

if(i%2===0){
make('text',{
x:x,
y:clamp(py-8,12,height-12),
fill:color,
'font-size':Math.max(8,Math.min(10,width/65)),
'text-anchor':'middle',
'font-weight':'bold',
opacity:.95
},String(f.power));
}

ribbon.push(`${x},${y(c.close)-12}`);
});

if(ribbon.length>1){
make('polyline',{
points:ribbon.join(' '),
fill:'none',
stroke:'#47e88b',
'stroke-width':2,
'stroke-opacity':.65
});
}

/* SUPPORT AND RESISTANCE */

const support=median(lows.slice(-20));
const resistance=median(highs.slice(-20));

make('line',{
x1:left,y1:y(support),x2:right,y2:y(support),
stroke:'#269bff','stroke-width':1.5,
'stroke-dasharray':'5 4','stroke-opacity':.85
});

make('line',{
x1:left,y1:y(resistance),x2:right,y2:y(resistance),
stroke:'#ff7777','stroke-width':1.5,
'stroke-dasharray':'5 4','stroke-opacity':.85
});

make('text',{
x:width-8,y:y(resistance)-5,
fill:'#ff9999','font-size':9,
'text-anchor':'end'
},'RESISTANCE');

make('text',{
x:width-8,y:y(support)-5,
fill:'#55adff','font-size':9,
'text-anchor':'end'
},'SUPPORT');
}

/* PANEL */

const style=document.createElement('style');
style.id=ID+'-style';
style.textContent=`
#${ID}{
position:fixed;z-index:2147483646;
top:65px;right:10px;width:300px;
max-width:calc(100vw - 20px);
color:#eaf4ff;background:rgba(8,15,25,.95);
border:1px solid #41617d;border-radius:13px;
box-shadow:0 10px 35px #0009;
font:12px Arial,sans-serif;
backdrop-filter:blur(12px);overflow:hidden
}
#${ID} *{box-sizing:border-box}
#${ID} .head{
display:flex;justify-content:space-between;
align-items:center;padding:9px;
background:linear-gradient(100deg,#153b2b,#172b43);
cursor:move;user-select:none
}
#${ID} .name{font-weight:bold;font-size:12px}
#${ID} .small{font-size:9px;color:#9db6ca}
#${ID} button{
background:#ffffff12;color:#eaf4ff;
border:1px solid #ffffff2a;border-radius:6px;
padding:5px 7px;font-size:10px
}
#${ID} .body{padding:9px}
#${ID} .signal{
text-align:center;padding:9px;
border-radius:9px;background:#ffffff09;
margin-bottom:8px
}
#${ID} .signal strong{
display:block;font-size:23px;margin:3px
}
#${ID} .green{color:#25e993}
#${ID} .red{color:#ff647d}
#${ID} .wait{color:#ffd36b}
#${ID} .grid{
display:grid;grid-template-columns:1fr 1fr;gap:6px
}
#${ID} .tile{
padding:7px;border:1px solid #ffffff15;
border-radius:7px;background:#ffffff08
}
#${ID} .tile small{
display:block;color:#91abc2;font-size:9px
}
#${ID} .tile b{font-size:14px}
#${ID} .stats{
margin-top:8px;padding:7px;
background:#ffffff09;border-radius:7px;
font-size:10px;color:#b7cce0
}
#${ID} .actions{
display:flex;gap:5px;flex-wrap:wrap;margin-top:8px
}
#${ID} .foot{
margin-top:7px;color:#91abc2;
font-size:9px;text-align:center
}
#${ID}.mini{width:190px}
#${ID}.mini .body{display:none}
`;
document.head.appendChild(style);

const panel=document.createElement('div');
panel.id=ID;
panel.innerHTML=`
<div class="head" id="${ID}-head">
<div>
<div class="name">MIZAN POWER MAP AI</div>
<div class="small">POWER CONDITION LEARNING · V${VERSION}</div>
</div>
<div>
<button id="${ID}-min">−</button>
<button id="${ID}-close">×</button>
</div>
</div>
<div class="body">
<div class="small" id="${ID}-pair">PAIR: --</div>
<div class="signal">
<div class="small">NEXT CANDLE</div>
<strong id="${ID}-signal" class="wait">WAIT</strong>
<div id="${ID}-confidence">Confidence: --</div>
</div>
<div class="grid">
<div class="tile">
<small>CANDLE POWER</small>
<b id="${ID}-power">--</b>
</div>
<div class="tile">
<small>POWER DIRECTION</small>
<b id="${ID}-direction">--</b>
</div>
<div class="tile">
<small>BODY POWER</small>
<b id="${ID}-body">--</b>
</div>
<div class="tile">
<small>WICK PRESSURE</small>
<b id="${ID}-wick">--</b>
</div>
<div class="tile">
<small>HISTORICAL MATCH</small>
<b id="${ID}-matches">--</b>
</div>
<div class="tile">
<small>GREEN / RED</small>
<b id="${ID}-prob">--</b>
</div>
</div>
<div class="stats" id="${ID}-stats">WIN 0 · LOSS 0 · DRAW 0</div>
<div class="actions">
<button id="${ID}-copy">COPY REPORT</button>
<button id="${ID}-reset">RESET PAIR</button>
<button id="${ID}-all">RESET ALL</button>
</div>
<div class="foot" id="${ID}-status">Waiting for chart history…</div>
</div>
`;
document.body.appendChild(panel);

/* REPORT */

function makeReport(){
const s=readStats();
const st=s.stats||{win:0,loss:0,draw:0};
const total=st.win+st.loss;

return[
'MIZAN POWER MAP AI V1.0',
'PAIR: '+pair,
'CANDLES: '+candles.length,
'TRAINING SAMPLES: '+samples.length,
'POWER: '+(lastPrediction?.power??'--'),
'SIGNAL: '+(lastPrediction?.signal??'WAIT'),
'CONFIDENCE: '+(lastPrediction?.confidence??0)+'%',
'WIN: '+st.win,
'LOSS: '+st.loss,
'DRAW: '+st.draw,
'WIN RATE: '+(total?fmt(st.win/total*100,2):'0')+'%',
'LAST RESULT: '+JSON.stringify(s.lastResult||null)
].join('\n');
}

async function copyReport(){
const text=makeReport();
try{
await navigator.clipboard.writeText(text);
el('status').textContent='Report copied';
}catch(e){
prompt('Copy report:',text);
}
}

/* MAIN ENGINE */

function run(){
const detected=getPair();

if(detected!==pair){
pair=detected;
lastKey='';
}

el('pair').textContent='PAIR: '+pair;

const points=findHistory();
if(!points){
el('status').textContent='Chart history not found';
return;
}

candles=makeCandles(points);

if(candles.length<55){
el('status').textContent='Waiting for 55 closed candles · '+candles.length;
return;
}

const last=candles[candles.length-1];
const signature=pair+'|'+last.time+'|'+last.close+'|'+candles.length;

if(signature===lastKey)return;
lastKey=signature;

samples=buildSamples(candles);

const f=getFeatures(candles,candles.length-1);
if(!f)return;

const prediction=predict(f,samples);
lastPrediction={...prediction,power:f.power};

const st=resolvePending();
savePending(prediction);

const signal=el('signal');
signal.textContent=prediction.signal;
signal.className=
prediction.signal==='GREEN'?'green':
prediction.signal==='RED'?'red':'wait';

el('confidence').textContent='Confidence: '+prediction.confidence+'%';
el('power').textContent=f.power.toLocaleString('en-US');
el('direction').textContent=
f.details.direction===1?'BULLISH':
f.details.direction===-1?'BEARISH':'NEUTRAL';

el('body').textContent=fmt(f.details.bodyRatio*100,1)+'%';
el('wick').textContent=
fmt(f.details.upper*100,0)+'% / '+fmt(f.details.lower*100,0)+'%';

el('matches').textContent=prediction.count+' / '+samples.length;
el('prob').textContent=prediction.up+'% / '+prediction.down+'%';

const stats=st.stats||{win:0,loss:0,draw:0};
const total=stats.win+stats.loss;

el('stats').textContent=
'WIN '+stats.win+' · LOSS '+stats.loss+
' · DRAW '+stats.draw+
' · RATE '+(total?fmt(stats.win/total*100,1):'0.0')+'%';

const validation=validate(candles);

el('status').textContent=
'Walk-forward '+fmt(validation.accuracy,1)+'% · '+
validation.test+' tests · '+candles.length+' candles';

drawChart();
}

el('min').onclick=()=>{
minimized=!minimized;
panel.classList.toggle('mini',minimized);
el('min').textContent=minimized?'+':'−';
};

el('close').onclick=()=>{
if(timer)clearInterval(timer);
document.getElementById(ID+'-svg')?.remove();
panel.remove();
style.remove();
};

el('copy').onclick=copyReport;

el('reset').onclick=()=>{
if(!confirm('Reset this pair memory and statistics?'))return;
localStorage.removeItem(key());
lastKey='';
el('status').textContent='Pair data reset';
};

el('all').onclick=()=>{
if(!confirm('Reset all MIZAN Power Map data?'))return;
for(let i=localStorage.length-1;i>=0;i--){
const k=localStorage.key(i);
if(k&&k.startsWith(PREFIX))localStorage.removeItem(k);
}
lastKey='';
el('status').textContent='All pair data reset';
};

const head=el('head');

head.addEventListener('pointerdown',e=>{
if(e.target.closest('button'))return;
const r=panel.getBoundingClientRect();
drag={x:e.clientX-r.left,y:e.clientY-r.top};
head.setPointerCapture(e.pointerId);
});

head.addEventListener('pointermove',e=>{
if(!drag)return;
panel.style.left=clamp(e.clientX-drag.x,0,innerWidth-panel.offsetWidth)+'px';
panel.style.top=clamp(e.clientY-drag.y,0,innerHeight-40)+'px';
panel.style.right='auto';
});

head.addEventListener('pointerup',()=>drag=null);
head.addEventListener('pointercancel',()=>drag=null);

try{run()}catch(e){
el('status').textContent='ENGINE ERROR: '+e.message;
}

timer=setInterval(()=>{
try{run()}catch(e){
el('status').textContent='ENGINE ERROR: '+e.message;
}
},REFRESH);

})();
