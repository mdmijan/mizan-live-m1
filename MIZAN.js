javascript:(()=>{
'use strict';

const ID='mizan-market-research-v10';
document.getElementById(ID)?.remove();
document.getElementById(ID+'-style')?.remove();

const VERSION='1.0';
const DISCOVERY_MS=10000;
const RENDER_MS=3000;
const MAX_ROWS=1200;
const MIN_SAMPLE=12;
const state={
pair:'UNKNOWN',
source:'NONE',
raw:0,
candles:[],
signature:'',
lastDiscovery:0,
lastRender:0,
lastAnalysis:0,
analysis:null,
errors:[],
running:true,
timer:null
};
const $=id=>document.getElementById(ID+'-'+id);
const now=()=>Date.now();

function pairName(v){
return typeof v==='string'&&/^[A-Z0-9]{3,15}(?:_[A-Z0-9]{2,10})?$/.test(v);
}
function num(v){
if(typeof v==='number')return Number.isFinite(v)?v:null;
if(typeof v==='string'){
const n=Number(v.replace(/,/g,''));
return Number.isFinite(n)?n:null;
}
return null;
}
function tm(v){
let n=Number(v);
if(!Number.isFinite(n)||n<=0)return 0;
if(n<1e11)n*=1000;
if(n>1e14)n/=1000;
return Math.floor(n);
}
function direction(c){
return c.close>c.open?1:c.close<c.open?-1:0;
}
function valid(c){
return c&&c.t>0&&Number.isFinite(c.open)&&Number.isFinite(c.high)&&Number.isFinite(c.low)&&Number.isFinite(c.close)&&c.high>=c.low;
}
function candle(o){
if(!o||typeof o!=='object')return null;
const t=tm(o.time??o.timestamp??o.t??o.date??o.x);
const open=num(o.open??o.o);
const high=num(o.high??o.h);
const low=num(o.low??o.l);
const close=num(o.close??o.c??o.value??o.price);
if(!t||open===null||high===null||low===null||close===null)return null;
const c={t:Math.floor(t/60000)*60000,open,high,low,close};
return valid(c)?c:null;
}
function ticksToCandles(ticks){
const map=new Map();
ticks.sort((a,b)=>a.t-b.t);
for(const x of ticks){
const t=Math.floor(x.t/60000)*60000;
let c=map.get(t);
if(!c){
c={t,open:x.p,high:x.p,low:x.p,close:x.p};
map.set(t,c);
}
c.high=Math.max(c.high,x.p);
c.low=Math.min(c.low,x.p);
c.close=x.p;
}
return [...map.values()].sort((a,b)=>a.t-b.t);
}
function parseArray(arr){
if(!Array.isArray(arr)||arr.length<2)return [];
const direct=[],ticks=[];
for(const x of arr){
if(Array.isArray(x)){
if(x.length>=5){
const t=tm(x[0]),o=num(x[1]),h=num(x[2]),l=num(x[3]),c=num(x[4]);
if(t&&o!==null&&h!==null&&l!==null&&c!==null){
const row={t:Math.floor(t/60000)*60000,open:o,high:h,low:l,close:c};
if(valid(row))direct.push(row);
}
}else if(x.length>=2){
const t=tm(x[0]),p=num(x[1]);
if(t&&p!==null)ticks.push({t,p});
}
}else if(x&&typeof x==='object'){
const c=candle(x);
if(c){direct.push(c);continue;}
const t=tm(x.time??x.timestamp??x.t);
const p=num(x.price??x.value??x.rate);
if(t&&p!==null)ticks.push({t,p});
}
}
const tickCandles=ticksToCandles(ticks);
const rows=direct.length>=tickCandles.length?direct:tickCandles;
const unique=new Map();
for(const c of rows)if(valid(c))unique.set(c.t,c);
return [...unique.values()].sort((a,b)=>a.t-b.t).slice(-MAX_ROWS);
}

/* React Fiber Discovery */
function roots(){
const out=[],els=[];
const graph=document.querySelector('#graph');
if(graph){
els.push(graph);
let p=graph.parentElement;
for(let i=0;p&&i<7;i++,p=p.parentElement)els.push(p);
try{els.push(...Array.from(graph.querySelectorAll('*')).slice(0,100));}catch(e){}
}
try{
const all=document.body.querySelectorAll('*');
for(let i=0;i<Math.min(all.length,70);i++)els.push(all[i]);
}catch(e){}
const seen=new WeakSet();
for(const el of els){
if(!el||seen.has(el))continue;
seen.add(el);
try{
for(const k of Object.keys(el)){
if(k.startsWith('__reactFiber$')||k.startsWith('__reactInternalInstance$')){
if(el[k])out.push(el[k]);
}
}
}catch(e){}
}
return out;
}
function discover(){
const start=now();
const found={histories:[],pairs:[]};
const seen=new WeakSet();
let total=0;
function inspect(root,ownerPair){
const queue=[{o:root,d:0,p:ownerPair}];
let index=0;
while(index<queue.length&&total<6000){
const item=queue[index++];
const o=item.o,d=item.d;
if(!o||typeof o!=='object'||seen.has(o)||d>7)continue;
seen.add(o);
total++;
let keys=[];
try{keys=Object.keys(o).slice(0,100);}catch(e){continue;}
let localPair=item.p;
for(const k of keys){
let v;
try{v=o[k];}catch(e){continue;}
if(typeof v==='string'&&pairName(v)&&/symbol|asset|pair|instrument/i.test(k)){
found.pairs.push(v);
localPair=v;
}
if(/historyPoints|initialPoints/i.test(k)&&Array.isArray(v)&&v.length>10){
found.histories.push({name:k,arr:v,pair:localPair});
}
if(v&&typeof v==='object'&&d<7){
if(Array.isArray(v)&&v.length>1500)continue;
queue.push({o:v,d:d+1,p:localPair});
}
}
}
}
for(const root of roots()){
let f=root;
for(let depth=0;f&&depth<14;depth++){
inspect(f.memoizedProps,null);
inspect(f.pendingProps,null);
inspect(f.stateNode,null);
let hook=f.memoizedState,guard=0;
while(hook&&typeof hook==='object'&&guard++<100){
if(hook.memoizedState&&typeof hook.memoizedState==='object'){
inspect(hook.memoizedState,null);
}
hook=hook.next;
}
f=f.return;
}
if(total>=6000)break;
}
const counts={};
for(const p of found.pairs)counts[p]=(counts[p]||0)+1;
const ranked=Object.keys(counts).sort((a,b)=>counts[b]-counts[a]);
const active=ranked[0]||'UNKNOWN';
if(found.histories.length){
found.histories.sort((a,b)=>{
const am=a.pair===active?1:0;
const bm=b.pair===active?1:0;
return bm-am||b.arr.length-a.arr.length;
});
const best=found.histories[0];
const parsed=parseArray(best.arr);
if(parsed.length){
const sig=parsed.length+'|'+parsed[0].t+'|'+parsed[parsed.length-1].t+'|'+parsed.filter((x,i)=>i%15===0).map(x=>[x.open,x.high,x.low,x.close].join(',')).join(';');
if(sig!==state.signature){
state.candles=parsed;
state.signature=sig;
state.analysis=null;
state.lastAnalysis=0;
}
state.raw=best.arr.length;
state.source=best.name;
state.pair=best.pair||active;
}
}
state.lastDiscovery=now();
return {duration:now()-start,candidates:found.histories.length,objects:total};
}

/* Market Behaviour Features */
function feature(rows,end){
if(end<6)return null;
const a=rows.slice(end-5,end);
const dirs=a.map(direction);
const last=a[4];
const range=Math.max(last.high-last.low,1e-12);
const body=Math.abs(last.close-last.open)/range;
const upper=(last.high-Math.max(last.open,last.close))/range;
const lower=(Math.min(last.open,last.close)-last.low)/range;
const avgRange=a.reduce((s,c)=>s+c.high-c.low,0)/5;
const priorRange=a.slice(0,4).reduce((s,c)=>s+c.high-c.low,0)/4;
const streak=(()=>{
let n=0,d=direction(last);
if(!d)return 0;
for(let i=4;i>=0;i--){
if(dirs[i]!==d)break;
n++;
}
return d*n;
})();
const momentum=dirs.reduce((s,d)=>s+d,0);
let rejection='NONE';
if(lower>.55&&lower>upper*1.3&&body<.5)rejection='LOWER';
else if(upper>.55&&upper>lower*1.3&&body<.5)rejection='UPPER';
const regime=avgRange>priorRange*1.25?'EXPANSION':avgRange<priorRange*.75?'COMPRESSION':'NORMAL';
const alternation=dirs.slice(1).every((d,i)=>d!==0&&dirs[i]!==0&&d!==dirs[i])?'ALT':'NOALT';
const lastDir=direction(last);
const key=[
regime,
streak>0?'UPSTREAK':streak<0?'DOWNSTREAK':'NO_STREAK',
Math.abs(streak)>=3?'LONG':'SHORT',
momentum>=3?'MOM_UP':momentum<=-3?'MOM_DOWN':'MOM_MIX',
rejection,
body>.7?'BIGBODY':body<.2?'SMALLBODY':'MIDBODY',
alternation,
lastDir>0?'LAST_UP':lastDir<0?'LAST_DOWN':'LAST_DOJI'
].join('|');
return {key,regime,streak,momentum,rejection,body,alternation,lastDir};
}
function resultDirection(base,future){
if(future.close>base.close)return 1;
if(future.close<base.close)return -1;
return 0;
}
function addCount(map,key,d){
if(!map[key])map[key]={n:0,up:0,down:0,draw:0};
const x=map[key];
x.n++;
if(d>0)x.up++;
else if(d<0)x.down++;
else x.draw++;
}
function rate(x){
return x&&x.n?(x.up/x.n)*100:0;
}
function analyse(rows){
const n=rows.length;
if(n<80)return {status:'INSUFFICIENT DATA',reason:'কমপক্ষে ৮০টি Candle প্রয়োজন',count:n};
const split=Math.max(40,Math.floor(n*.55));
const train={};
let trainUp=0,trainDown=0;
for(let i=5;i<split;i++){
const f=feature(rows,i);
if(!f)continue;
const d=direction(rows[i]);
if(!d)continue;
addCount(train,f.key,d);
if(d>0)trainUp++;
else trainDown++;
}
const baseDirection=trainUp>=trainDown?1:-1;
let tested=0,signals=0,wins=0,losses=0,baseWins=0;
const setupResults={};
for(let i=split;i<n;i++){
const f=feature(rows,i);
if(!f)continue;
const actual=direction(rows[i]);
if(!actual)continue;
tested++;
if(baseDirection===actual)baseWins++;
const learned=train[f.key];
if(learned&&learned.n>=MIN_SAMPLE){
const probability=learned.up/learned.n;
const pred=probability>=.60?1:probability<=.40?-1:0;
if(pred){
signals++;
if(pred===actual)wins++;
else losses++;
addCount(setupResults,f.key,actual);
}
}
}
const accuracy=signals?wins/signals*100:null;
const baseline=tested?baseWins/tested*100:null;
const coverage=tested?signals/tested*100:0;
const expectancy=signals?(wins*.90-losses)/signals:null;
const validEdge=signals>=30&&accuracy!==null&&baseline!==null&&accuracy>baseline+2&&expectancy>0;
const allPatterns={};
for(let i=5;i<n-3;i++){
const f=feature(rows,i);
if(!f)continue;
const base=rows[i-1];
const p=allPatterns[f.key]||(allPatterns[f.key]={n:0,h1:{up:0,down:0,draw:0},h2:{up:0,down:0,draw:0},h3:{up:0,down:0,draw:0},regime:f.regime,rejection:f.rejection});
p.n++;
for(let h=1;h<=3;h++){
const d=resultDirection(base,rows[i+h]);
const x=p['h'+h];
if(d>0)x.up++;
else if(d<0)x.down++;
else x.draw++;
}
}
const top=Object.entries(allPatterns).filter(x=>x[1].n>=MIN_SAMPLE).map(([key,p])=>{
const h=p.h1;
const total=h.up+h.down+h.draw;
const bias=total?(h.up-h.down)/total*100:0;
return {key,n:p.n,up1:h.up,down1:h.down,draw1:h.draw,upRate1:total?h.up/total*100:0,downRate1:total?h.down/total*100:0,bias,regime:p.regime,rejection:p.rejection,h2:p.h2,h3:p.h3};
}).sort((a,b)=>Math.abs(b.bias)-Math.abs(a.bias)).slice(0,12);
const lastFeature=feature(rows,n);
let current=null;
if(lastFeature){
const x={key:lastFeature.key,regime:lastFeature.regime,rejection:lastFeature.rejection};
const p=allPatterns[lastFeature.key];
if(p&&p.n>=MIN_SAMPLE){
const total=p.h1.up+p.h1.down+p.h1.draw;
x.samples=p.n;
x.up1=total?p.h1.up/total*100:0;
x.down1=total?p.h1.down/total*100:0;
x.up2=p.h2.up/(p.h2.up+p.h2.down+p.h2.draw||1)*100;
x.up3=p.h3.up/(p.h3.up+p.h3.down+p.h3.draw||1)*100;
}
current=x;
}
return {
status:'ANALYSED',
count:n,
trainingCandles:split,
testCandles:tested,
walkForward:{signals,wins,losses,accuracy,baseline,coverage,expectancy,validEdge},
patternCount:Object.keys(allPatterns).length,
topPatterns:top,
currentSetup:current,
warning:'Pattern statistics are historical associations, not guaranteed predictions.'
};
}
function fmt(v,d=1){
return v===null||v===undefined?'—':Number(v).toFixed(d)+'%';
}
function render(){
if(!state.running)return;
if(!state.candles.length){
$('status').textContent='HISTORY SOURCE NOT FOUND';
$('count').textContent='0';
$('source').textContent=state.source;
return;
}
if(!state.analysis||now()-state.lastAnalysis>10000){
state.analysis=analyse(state.candles);
state.lastAnalysis=now();
}
const a=state.analysis;
$('pair').textContent=state.pair;
$('source').textContent=state.source;
$('count').textContent=a.count||state.candles.length;
$('status').textContent=a.status;
if(a.walkForward){
$('accuracy').textContent=fmt(a.walkForward.accuracy);
$('baseline').textContent=fmt(a.walkForward.baseline);
$('coverage').textContent=fmt(a.walkForward.coverage);
$('expectancy').textContent=a.walkForward.expectancy===null?'—':a.walkForward.expectancy.toFixed(3);
$('signals').textContent=a.walkForward.signals;
$('valid').textContent=a.walkForward.validEdge?'EDGE DETECTED':'NO VERIFIED EDGE';
$('valid').style.color=a.walkForward.validEdge?'#41e2a0':'#ffca75';
}else{
$('accuracy').textContent='—';
$('baseline').textContent='—';
$('coverage').textContent='—';
$('expectancy').textContent='—';
$('signals').textContent='—';
$('valid').textContent=a.reason||'MORE DATA REQUIRED';
}
const current=a.currentSetup;
$('current').textContent=current?current.key:'Not enough data';
$('currentrate').textContent=current?'1 candle UP '+fmt(current.up1)+' | DOWN '+fmt(current.down1):'—';
$('top').innerHTML='';
if(a.topPatterns){
for(const p of a.topPatterns.slice(0,8)){
const row=document.createElement('div');
row.className='pattern';
row.innerHTML='<div class="pk"></div><div class="pv"></div>';
row.querySelector('.pk').textContent=p.key;
row.querySelector('.pv').textContent='N='+p.n+' | UP '+fmt(p.upRate1)+' | DOWN '+fmt(p.downRate1);
$('top').appendChild(row);
}
}
$('detail').textContent='Training '+(a.trainingCandles||0)+' | Test '+(a.testCandles||0)+' | Patterns '+(a.patternCount||0);
}
function report(){
return {
diagnostic:'MIZAN MARKET BEHAVIOUR RESEARCH ENGINE',
version:VERSION,
pair:state.pair,
source:state.source,
rawHistoryPoints:state.raw,
candleCount:state.candles.length,
firstCandle:state.candles[0]||null,
lastCandle:state.candles[state.candles.length-1]||null,
analysis:state.analysis,
createdAt:new Date().toISOString(),
limitations:[
'এটি দৃশ্যমান চার্ট ডেটার গবেষণা, ব্রোকারের সার্ভার অ্যালগরিদম নয়।',
'একই চার্টের ডেটা থেকে পাওয়া ফল স্বাধীন বাজার-পরীক্ষা নয়।',
'Pattern association লাভের নিশ্চয়তা দেয় না।',
'OHLC ডেটা অসম্পূর্ণ বা ভুলভাবে শনাক্ত হলে ফলও ভুল হবে।'
]
};
}
function copy(){
const text=JSON.stringify(report(),null,2);
const area=document.createElement('textarea');
area.value=text;
area.style.position='fixed';
area.style.opacity='0';
document.body.appendChild(area);
area.select();
try{
document.execCommand('copy');
$('status').textContent='REPORT COPIED';
}catch(e){
$('status').textContent='COPY FAILED';
}
area.remove();
}
function stop(){
state.running=false;
clearInterval(state.timer);
document.getElementById(ID)?.remove();
document.getElementById(ID+'-style')?.remove();
try{delete window.__MIZAN_RESEARCH_V10__;}catch(e){}
}
function ui(){
const style=document.createElement('style');
style.id=ID+'-style';
style.textContent=`
#${ID}{position:fixed;z-index:2147483647;top:65px;left:5px;width:340px;max-width:calc(100vw - 12px);max-height:80vh;overflow:auto;background:rgba(10,19,31,.94);color:#e9f2fc;border:1px solid #47617c;border-radius:12px;box-shadow:0 8px 25px #0009;font:12px Arial,sans-serif;backdrop-filter:blur(10px)}
#${ID} *{box-sizing:border-box}
#${ID} .head{padding:10px;background:#1b3047;display:flex;justify-content:space-between;align-items:center;cursor:move;touch-action:none}
#${ID} .brand{font-weight:bold;color:#8fd2ff;font-size:13px}
#${ID} button{background:#263d55;color:white;border:1px solid #536d88;border-radius:6px;padding:5px 8px;font-size:11px}
#${ID} .body{padding:9px}
#${ID} .grid{display:grid;grid-template-columns:1fr 1fr;gap:6px}
#${ID} .cell{background:#192a3d;border:1px solid #30475f;border-radius:7px;padding:7px;min-width:0}
#${ID} .k{font-size:10px;color:#9eb2c7;margin-bottom:4px}
#${ID} .v{font-size:13px;font-weight:bold;overflow-wrap:anywhere}
#${ID} .wide{grid-column:1/-1}
#${ID} .valid{font-size:16px;font-weight:bold}
#${ID} .pattern{padding:7px 5px;border-bottom:1px solid #30475f;overflow-wrap:anywhere}
#${ID} .pk{font-size:10px;color:#a9c9e7}
#${ID} .pv{font-size:11px;margin-top:3px}
#${ID} .foot{display:flex;gap:6px;margin-top:8px}
#${ID} .foot button{flex:1}
#${ID} .small{font-size:10px;color:#aabbd0;margin-top:7px}
#${ID}.min .body{display:none}
`;
document.head.appendChild(style);
const panel=document.createElement('div');
panel.id=ID;
panel.innerHTML=`
<div class="head" id="${ID}-drag">
<div class="brand">MIZAN MARKET RESEARCH V1.0</div>
<div><button id="${ID}-min">—</button> <button id="${ID}-close">×</button></div>
</div>
<div class="body">
<div class="grid">
<div class="cell"><div class="k">PAIR</div><div class="v" id="${ID}-pair">—</div></div>
<div class="cell"><div class="k">HISTORY SOURCE</div><div class="v" id="${ID}-source">—</div></div>
<div class="cell"><div class="k">CANDLE SAMPLE</div><div class="v" id="${ID}-count">0</div></div>
<div class="cell"><div class="k">RESEARCH STATUS</div><div class="v" id="${ID}-status">SCANNING</div></div>
<div class="cell"><div class="k">WALK-FORWARD ACCURACY</div><div class="v" id="${ID}-accuracy">—</div></div>
<div class="cell"><div class="k">BASELINE ACCURACY</div><div class="v" id="${ID}-baseline">—</div></div>
<div class="cell"><div class="k">SIGNAL COVERAGE</div><div class="v" id="${ID}-coverage">—</div></div>
<div class="cell"><div class="k">EXPECTANCY / STAKE</div><div class="v" id="${ID}-expectancy">—</div></div>
<div class="cell"><div class="k">TEST SIGNALS</div><div class="v" id="${ID}-signals">—</div></div>
<div class="cell"><div class="k">VALIDATION</div><div class="valid" id="${ID}-valid">WAITING</div></div>
<div class="cell wide"><div class="k">CURRENT MARKET SETUP</div><div class="v" id="${ID}-current">—</div><div class="small" id="${ID}-currentrate">—</div></div>
<div class="cell wide"><div class="k">TOP HISTORICAL PATTERNS — NEXT CANDLE</div><div id="${ID}-top"></div><div class="small" id="${ID}-detail"></div></div>
</div>
<div class="foot">
<button id="${ID}-copy">COPY RESEARCH</button>
<button id="${ID}-scan">SCAN NOW</button>
</div>
<div class="small">Read-only research. No automatic trading or guaranteed signals.</div>
</div>`;
document.body.appendChild(panel);
$('min').onclick=()=>panel.classList.toggle('min');
$('close').onclick=stop;
$('copy').onclick=copy;
$('scan').onclick=()=>{
state.lastDiscovery=0;
discover();
state.analysis=null;
render();
};
const head=$('drag');
let drag=null;
head.addEventListener('pointerdown',e=>{
if(e.target.closest('button'))return;
drag={x:e.clientX-panel.offsetLeft,y:e.clientY-panel.offsetTop};
head.setPointerCapture(e.pointerId);
});
head.addEventListener('pointermove',e=>{
if(!drag)return;
panel.style.left=Math.max(0,Math.min(innerWidth-panel.offsetWidth,e.clientX-drag.x))+'px';
panel.style.top=Math.max(0,Math.min(innerHeight-40,e.clientY-drag.y))+'px';
});
head.addEventListener('pointerup',()=>drag=null);
head.addEventListener('pointercancel',()=>drag=null);
}
ui();
discover();
render();
state.timer=setInterval(()=>{
if(!state.running)return;
if(now()-state.lastDiscovery>=DISCOVERY_MS)discover();
if(now()-state.lastRender>=RENDER_MS){
render();
state.lastRender=now();
}
},1000);
window.__MIZAN_RESEARCH_V10__={
report,
scan:()=>{state.lastDiscovery=0;discover();state.analysis=null;render();return report();},
stop
};
})();
