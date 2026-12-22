javascript:(()=>{
'use strict';

const ID='mizan-pattern-signal-v11';
document.getElementById(ID)?.remove();

const VERSION='1.1';
const MAX_NODES=12000;
const MAX_POINTS=250000;
const MAX_PATTERN=12;
const MIN_SAMPLE=30;
const MIN_CONFIDENCE=56;
const MIN_EDGE=6;
const TEST_RATIO=0.30;

let running=false;
let lastReport=null;
let refreshTimer=null;

const $=(id)=>document.getElementById(id);
const esc=(s)=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pct=(n,d)=>d?(100*n/d).toFixed(2)+'%':'—';

function pairName(){
let found=[];
try{
const url=location.href;
const matches=url.match(/[A-Z0-9]{3,12}(?:_OTC)?/gi)||[];
for(const x of matches){
if(/^[A-Z]{6}(?:_OTC)?$/i.test(x)&&!found.includes(x.toUpperCase()))found.push(x.toUpperCase());
}
}catch(e){}
const seen=new WeakSet();
let stack=[];
try{
const keys=Object.keys(window);
for(const k of keys){
if(!/store|redux|state|chart|app/i.test(k))continue;
try{const v=window[k];if(v&&typeof v==='object')stack.push(v);}catch(e){}
}
}catch(e){}
let nodes=0;
while(stack.length&&nodes<3000){
const o=stack.pop();
if(!o||typeof o!=='object'||seen.has(o))continue;
seen.add(o);nodes++;
try{
if(typeof o.symbol==='string'&&/^[A-Z0-9]{3,12}(?:_OTC)?$/i.test(o.symbol))found.unshift(o.symbol.toUpperCase());
if(typeof o.activeSymbol==='string'&&/^[A-Z0-9]{3,12}(?:_OTC)?$/i.test(o.activeSymbol))found.unshift(o.activeSymbol.toUpperCase());
if(typeof o.asset==='string'&&/^[A-Z0-9]{3,12}(?:_OTC)?$/i.test(o.asset))found.unshift(o.asset.toUpperCase());
for(const k of Object.keys(o)){
if(/symbol|asset|pair/i.test(k)&&typeof o[k]==='string'&&/^[A-Z0-9]{3,12}(?:_OTC)?$/i.test(o[k]))found.unshift(o[k].toUpperCase());
const v=o[k];
if(v&&typeof v==='object'&&!seen.has(v))stack.push(v);
}
}catch(e){}
}
return found.length?found[0]:'PAIR UNKNOWN';
}

function scanData(){
const roots=[];
try{
const keys=Object.keys(window);
for(const k of keys){
if(!/store|redux|state|chart|app|graph/i.test(k))continue;
try{const v=window[k];if(v&&typeof v==='object')roots.push(v);}catch(e){}
}
}catch(e){}
try{
let el=document.querySelector('#graph')||document.body;
for(let i=0;i<8&&el;i++,el=el.parentElement){
const props=Object.keys(el);
for(const p of props){
if(!p.startsWith('__reactProps')&&!p.startsWith('__reactFiber')&&!p.startsWith('_reactRoot'))continue;
try{if(el[p])roots.push(el[p]);}catch(e){}
}
}
}catch(e){}

const seen=new WeakSet();
const arrays=new WeakSet();
const stack=roots.map(x=>({o:x,d:0}));
const candidates=[];
let nodes=0;

function inspectArray(a,path){
if(!Array.isArray(a)||a.length<100||arrays.has(a))return;
arrays.add(a);
let valid=0,mono=0,prev=-Infinity;
const sample=Math.min(a.length,1500);
for(let i=0;i<sample;i++){
const x=a[i];
if(!x||typeof x!=='object')continue;
const t=Number(x.time??x.timestamp??x.t);
const v=Number(x.value??x.price??x.close);
if(Number.isFinite(t)&&Number.isFinite(v)&&v>0){
valid++;
if(t>=prev)mono++;
prev=t;
}
}
if(valid<80)return;
const ratio=mono/Math.max(1,valid-1);
const score=valid*ratio;
candidates.push({a,path,valid,ratio,score});
}

while(stack.length&&nodes<MAX_NODES){
const {o,d}=stack.pop();
if(!o||typeof o!=='object'||seen.has(o)||d>12)continue;
seen.add(o);nodes++;
try{
if(Array.isArray(o)){
inspectArray(o,'array');
if(o.length>MAX_POINTS)continue;
for(let i=0;i<Math.min(o.length,MAX_POINTS);i++){
const x=o[i];
if(x&&typeof x==='object'&&!seen.has(x))stack.push({o:x,d:d+1});
}
}else{
for(const k of Object.keys(o).slice(0,250)){
let v;
try{v=o[k];}catch(e){continue;}
if(!v||typeof v!=='object')continue;
if(Array.isArray(v))inspectArray(v,k);
if(!seen.has(v))stack.push({o:v,d:d+1});
}
}
}catch(e){}
}

candidates.sort((a,b)=>b.score-a.score);
if(!candidates.length)return {error:'যোগ্য Tick History পাওয়া যায়নি',nodes,candidates:0};

const best=candidates[0];
const points=[];
for(const x of best.a){
if(!x||typeof x!=='object')continue;
let t=Number(x.time??x.timestamp??x.t);
let v=Number(x.value??x.price??x.close);
if(!Number.isFinite(t)||!Number.isFinite(v)||v<=0)continue;
if(t<100000000000)t*=1000;
if(t>10000000000000)t/=1000;
points.push({t,v});
}
points.sort((a,b)=>a.t-b.t);
const unique=[];
let lastT=-1;
for(const p of points){
if(p.t===lastT)unique[unique.length-1]=p;
else unique.push(p);
lastT=p.t;
}
return {
points:unique,
source:best.path,
sourcePoints:unique.length,
nodes,
candidateCount:candidates.length,
quality:best.ratio
};
}

function makeCandles(points){
const map=new Map();
for(const p of points){
const minute=Math.floor(p.t/60000)*60000;
let c=map.get(minute);
if(!c){c={time:minute,open:p.v,high:p.v,low:p.v,close:p.v,ticks:0};map.set(minute,c);}
c.high=Math.max(c.high,p.v);
c.low=Math.min(c.low,p.v);
c.close=p.v;
c.ticks++;
}
const out=[...map.values()].sort((a,b)=>a.time-b.time);
return out.filter(c=>c.ticks>0);
}

function color(c){
if(c.close>c.open)return 'G';
if(c.close<c.open)return 'R';
return 'D';
}

function buildModel(candles){
const maps=new Map();
for(let n=1;n<=MAX_PATTERN;n++)maps.set(n,new Map());

function addOutcome(index){
const outcome=color(candles[index]);
for(let n=1;n<=MAX_PATTERN;n++){
const start=index-n;
if(start<0)continue;
let key='',valid=true;
for(let j=start;j<index;j++){
const ch=color(candles[j]);
if(ch==='D'){valid=false;break;}
key+=ch;
}
if(!valid)continue;
const m=maps.get(n);
let s=m.get(key);
if(!s){s={n:0,g:0,r:0,d:0};m.set(key,s);}
s.n++;
if(outcome==='G')s.g++;
else if(outcome==='R')s.r++;
else s.d++;
}
}
for(let i=1;i<candles.length;i++)addOutcome(i);
return maps;
}

function currentKeys(candles,index){
const result=[];
for(let n=1;n<=MAX_PATTERN;n++){
if(index-n<0)continue;
let key='',valid=true;
for(let j=index-n;j<index;j++){
const ch=color(candles[j]);
if(ch==='D'){valid=false;break;}
key+=ch;
}
if(valid)result.push({length:n,key});
}
return result;
}

function choosePrediction(candles,index,maps,minSample=MIN_SAMPLE){
const keys=currentKeys(candles,index);
let best=null;
for(const item of keys){
const s=maps.get(item.length)?.get(item.key);
if(!s||s.n<minSample)continue;
const decided=s.g+s.r;
if(!decided)continue;
const green=s.g/decided;
const red=s.r/decided;
const direction=green>=red?'GREEN':'RED';
const confidence=Math.max(green,red)*100;
const edge=Math.abs(green-red)*100;
const score=edge*Math.sqrt(s.n);
const candidate={
pattern:item.key,
length:item.length,
sample:s.n,
green:s.g,
red:s.r,
draw:s.d,
confidence,
edge,
direction,
score
};
if(!best||candidate.score>best.score)best=candidate;
}
return best;
}

function walkForward(candles){
const n=candles.length;
const start=Math.max(100,Math.floor(n*(1-TEST_RATIO)));
if(start>=n-10)return {tested:0,correct:0,hitRate:0,signals:0};

const maps=new Map();
for(let l=1;l<=MAX_PATTERN;l++)maps.set(l,new Map());

function addOne(index){
const outcome=color(candles[index]);
for(let l=1;l<=MAX_PATTERN;l++){
const startAt=index-l;
if(startAt<0)continue;
let key='',ok=true;
for(let j=startAt;j<index;j++){
const ch=color(candles[j]);
if(ch==='D'){ok=false;break;}
key+=ch;
}
if(!ok)continue;
const m=maps.get(l);
let s=m.get(key);
if(!s){s={n:0,g:0,r:0,d:0};m.set(key,s);}
s.n++;
if(outcome==='G')s.g++;
else if(outcome==='R')s.r++;
else s.d++;
}
}

for(let i=1;i<start;i++)addOne(i);
let tested=0,correct=0,signals=0;
for(let i=start;i<n;i++){
const pred=choosePrediction(candles,i,maps,20);
if(pred&&pred.confidence>=54&&pred.edge>=4){
signals++;
tested++;
if((pred.direction==='GREEN'&&color(candles[i])==='G')||
(pred.direction==='RED'&&color(candles[i])==='R'))correct++;
}
addOne(i);
}
return {tested,correct,hitRate:tested?correct/tested*100:0,signals,startIndex:start};
}

function summarize(candles,maps){
let unique=0,qualified=0;
const all=[];
for(let l=1;l<=MAX_PATTERN;l++){
for(const [key,s] of maps.get(l)){
unique++;
if(s.n>=MIN_SAMPLE)qualified++;
all.push({length:l,key,...s});
}
}
all.sort((a,b)=>b.n-a.n);
const lastIndex=candles.length-1;
const current=currentKeys(candles,lastIndex).map(x=>{
const s=maps.get(x.length)?.get(x.key);
return {length:x.length,pattern:x.key,...(s||{n:0,g:0,r:0,d:0})};
});
const best=choosePrediction(candles,lastIndex,maps,MIN_SAMPLE);
return {unique,qualified,top:all.slice(0,25),current,best};
}

function makeReport(){
const pair=pairName();
const data=scanData();
if(data.error)return {error:data.error,pair,nodes:data.nodes};

const candles=makeCandles(data.points);
if(candles.length<150)return {error:'পর্যাপ্ত ক্যান্ডেল নেই; অন্তত ১৫০টি প্রয়োজন',pair,data,candleCount:candles.length};

const nowMinute=Math.floor(Date.now()/60000)*60000;
let completed=candles.filter(c=>c.time<nowMinute);
if(completed.length<100)completed=candles.slice(0,-1);
if(completed.length<100)return {error:'সম্পূর্ণ ক্যান্ডেল পাওয়া যায়নি',pair,data,candleCount:candles.length};

const maps=buildModel(completed);
const summary=summarize(completed,maps);
const validation=walkForward(completed);
const best=summary.best;

let signal='WAIT',reason='পর্যাপ্ত পরিসংখ্যানগত প্রমাণ নেই';
if(pair==='PAIR UNKNOWN'){
reason='সক্রিয় পেয়ার নিশ্চিতভাবে শনাক্ত হয়নি';
}else if(!best){
reason='বর্তমান প্যাটার্নের নমুনা কম';
}else if(validation.tested<30){
reason='Walk-forward পরীক্ষায় পর্যাপ্ত সিগন্যাল নেই';
}else if(validation.hitRate<53){
reason='Walk-forward পরীক্ষায় নির্ভরযোগ্য ফল পাওয়া যায়নি';
}else if(best.confidence<MIN_CONFIDENCE||best.edge<MIN_EDGE){
reason='প্যাটার্নের ঐতিহাসিক পার্থক্য দুর্বল';
}else{
signal=best.direction==='GREEN'?'BUY':'SELL';
reason='প্যাটার্ন ও Walk-forward শর্ত পূরণ হয়েছে';
}

return {
app:'MIZAN PATTERN LEARNING SIGNAL ENGINE',
version:VERSION,
time:new Date().toISOString(),
pair,
source:data.source,
sourcePoints:data.sourcePoints,
candidateArrays:data.candidateCount,
scanNodes:data.nodes,
sourceQuality:Number((data.quality*100).toFixed(2)),
candleCount:completed.length,
firstCandle:new Date(completed[0].time).toISOString(),
lastCandle:new Date(completed.at(-1).time).toISOString(),
spanHours:Number((completed.length/60).toFixed(2)),
uniquePatterns:summary.unique,
qualifiedPatterns:summary.qualified,
maxPatternLength:MAX_PATTERN,
validation,
currentPatterns:summary.current,
bestPattern:best,
signal,
reason,
topPatterns:summary.top
};
}

function render(r){
lastReport=r;
if(r.error){
$('mps-status').textContent='DATA ERROR';
$('mps-signal').textContent='WAIT';
$('mps-info').textContent=r.error;
$('mps-data').textContent=JSON.stringify(r,null,2);
return;
}
$('mps-status').textContent=r.pair;
$('mps-signal').textContent=r.signal;
$('mps-signal').style.color=r.signal==='BUY'?'#39e58c':r.signal==='SELL'?'#ff626e':'#ffd166';
$('mps-info').textContent=
`Candles ${r.candleCount} | Ticks ${r.sourcePoints}\n`+
`Patterns ${r.uniquePatterns} | Qualified ${r.qualifiedPatterns}\n`+
`Test ${r.validation.tested} | Hit ${r.validation.hitRate.toFixed(2)}%\n`+
`Best ${r.bestPattern?r.bestPattern.pattern+' / '+r.bestPattern.length+'C':'NONE'}\n`+
`Sample ${r.bestPattern?.sample??0} | Confidence ${r.bestPattern?.confidence.toFixed(2)??'—'}%\n`+
`Reason: ${r.reason}`;
$('mps-data').textContent=JSON.stringify(r,null,2);
}

function refresh(){
if(running)return;
running=true;
$('mps-refresh').textContent='ANALYZING...';
try{render(makeReport());}
catch(e){render({error:String(e)});}
running=false;
$('mps-refresh').textContent='REFRESH';
}

const panel=document.createElement('div');
panel.id=ID;
panel.style.cssText='position:fixed;z-index:2147483647;top:65px;left:5px;width:310px;max-width:calc(100vw - 12px);max-height:78vh;background:rgba(10,17,27,.94);color:#eaf2ff;border:1px solid #52657c;border-radius:10px;box-shadow:0 5px 24px #0009;font:12px Arial,sans-serif;overflow:hidden;backdrop-filter:blur(9px);';
panel.innerHTML=`
<div id="mps-head" style="padding:9px;background:#172638;display:flex;align-items:center;justify-content:space-between;gap:5px;touch-action:none;cursor:move">
<b style="font-size:12px">MIZAN PATTERN ENGINE V1.1</b>
<div style="display:flex;gap:7px">
<span id="mps-min" style="cursor:pointer;padding:2px 5px">－</span>
<span id="mps-close" style="cursor:pointer;padding:2px 5px">✕</span>
</div>
</div>
<div id="mps-body" style="padding:9px;overflow:auto;max-height:68vh">
<div style="display:flex;justify-content:space-between;align-items:center">
<b id="mps-status">SCANNING...</b>
<b id="mps-signal" style="font-size:18px;color:#ffd166">WAIT</b>
</div>
<pre id="mps-info" style="white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.55;margin:8px 0;color:#d5e2f2">ডেটা বিশ্লেষণ হচ্ছে...</pre>
<div style="display:flex;gap:5px;margin:7px 0">
<button id="mps-refresh" style="flex:1">REFRESH</button>
<button id="mps-copy" style="flex:1">COPY REPORT</button>
</div>
<details>
<summary style="cursor:pointer;padding:5px">পূর্ণ JSON রিপোর্ট</summary>
<pre id="mps-data" style="white-space:pre-wrap;overflow-wrap:anywhere;font-size:10px;max-height:260px;overflow:auto"></pre>
</details>
<div style="font-size:10px;color:#9eafc4;margin-top:7px">শুধু বিশ্লেষণ | কোনো অটো ট্রেড নয় | ৫ সেকেন্ডে রিফ্রেশ</div>
</div>`;
document.body.appendChild(panel);

for(const b of panel.querySelectorAll('button')){
b.style.cssText='background:#263c54;color:white;border:1px solid #637b94;border-radius:5px;padding:7px;font-size:11px';
}
$('mps-refresh').onclick=refresh;
$('mps-copy').onclick=()=>{
const text=JSON.stringify(lastReport||{},null,2);
if(navigator.clipboard?.writeText)navigator.clipboard.writeText(text).then(()=>{$('mps-copy').textContent='COPIED';setTimeout(()=>$('mps-copy').textContent='COPY REPORT',1200);}).catch(()=>fallbackCopy(text));
else fallbackCopy(text);
};
function fallbackCopy(text){
const t=document.createElement('textarea');
t.value=text;document.body.appendChild(t);t.select();
try{document.execCommand('copy');$('mps-copy').textContent='COPIED';}catch(e){$('mps-copy').textContent='COPY FAILED';}
t.remove();
}
$('mps-close').onclick=()=>{clearInterval(refreshTimer);panel.remove();};
$('mps-min').onclick=()=>{
const body=$('mps-body');
body.style.display=body.style.display==='none'?'block':'none';
$('mps-min').textContent=body.style.display==='none'?'+':'－';
};

let drag=null;
$('mps-head').addEventListener('touchstart',e=>{
const t=e.touches[0];drag={x:t.clientX-panel.offsetLeft,y:t.clientY-panel.offsetTop};
},{passive:true});
$('mps-head').addEventListener('touchmove',e=>{
if(!drag)return;
const t=e.touches[0];
panel.style.left=Math.max(0,Math.min(innerWidth-panel.offsetWidth,t.clientX-drag.x))+'px';
panel.style.top=Math.max(0,Math.min(innerHeight-50,t.clientY-drag.y))+'px';
e.preventDefault();
},{passive:false});
$('mps-head').addEventListener('touchend',()=>drag=null);
$('mps-head').addEventListener('mousedown',e=>{
if(e.target.id==='mps-min'||e.target.id==='mps-close')return;
drag={x:e.clientX-panel.offsetLeft,y:e.clientY-panel.offsetTop};
});
document.addEventListener('mousemove',e=>{
if(!drag||!document.getElementById(ID))return;
panel.style.left=Math.max(0,Math.min(innerWidth-panel.offsetWidth,e.clientX-drag.x))+'px';
panel.style.top=Math.max(0,Math.min(innerHeight-50,e.clientY-drag.y))+'px';
});
document.addEventListener('mouseup',()=>drag=null);

refresh();
refreshTimer=setInterval(refresh,5000);
})();
