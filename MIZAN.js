javascript:(()=>{
'use strict';

const ID='mizan-pattern-signal-v10';
document.getElementById(ID)?.remove();

const VERSION='1.0';
const MAX_NODES=6500;
const MAX_POINTS=200000;
const MAX_PATTERN=10;
const MIN_SAMPLE=20;
const MIN_CONFIDENCE=60;
const PREFIX='MIZAN_PATTERN_V10_';

let stopped=false;
let running=false;
let lastSignature='';
let lastReport=null;
let lastPair='UNKNOWN';
let lastCandles=[];
let timer=null;
let minimized=false;
let scanCount=0;

const $=id=>document.getElementById(ID+'-'+id);

function pairName(v){
if(typeof v!=='string')return '';
const s=v.trim().toUpperCase().replace(/\s+/g,'');
return /^[A-Z0-9]{3,20}(_OTC)?$/.test(s)?s:'';
}

function getPair(o){
if(!o||typeof o!=='object')return '';
for(const k of ['symbol','pair','asset','symbolName','assetName','currentSymbol','selectedSymbol','instrument']){
const p=pairName(o[k]);
if(p)return p;
}
return '';
}

function getFiber(el){
for(const k of Object.keys(el)){
if(k.startsWith('__reactFiber$')||k.startsWith('__reactProps$')||k.startsWith('__reactInternalInstance$')){
try{return el[k]}catch(e){}
}
}
return null;
}

function discover(){
const candidates=[];
const seen=new WeakSet();
const roots=[];
let nodes=0;

function add(o){
if(o&&typeof o==='object'&&!seen.has(o)){
seen.add(o);
roots.push(o);
}
}

const graph=document.querySelector('#graph')||document.body;
const elements=[graph,...Array.from(graph.querySelectorAll('*')).slice(0,500)];

for(const el of elements){
const f=getFiber(el);
if(f){
add(f.memoizedProps);
add(f.memoizedState);
add(f.stateNode?.state);
let x=f;
let depth=0;
while(x&&depth++<15){
add(x.memoizedProps);
add(x.memoizedState);
x=x.return;
}
}
}

for(const k of Object.keys(window)){
if(!/store|redux|state/i.test(k))continue;
try{
const x=window[k];
add(x&&typeof x.getState==='function'?x.getState():x);
}catch(e){}
}

const queue=roots.map(o=>({o,d:0,p:''}));
const visited=new WeakSet();

while(queue.length&&nodes<MAX_NODES){
const item=queue.shift();
const o=item.o;
if(!o||typeof o!=='object'||visited.has(o))continue;
visited.add(o);
nodes++;

let currentPair=item.p||getPair(o);

if(Array.isArray(o)){
if(o.length>20){
let valid=0;
for(let i=0;i<Math.min(30,o.length);i++){
const x=o[i];
if(x&&typeof x==='object'&&
(x.time!==undefined||x.timestamp!==undefined)&&
(x.value!==undefined||x.price!==undefined)){
valid++;
}
}
if(valid>=3){
candidates.push({
array:o,
pair:currentPair,
length:o.length,
score:valid+Math.min(o.length/100,1000)
});
}
}
for(let i=0;i<Math.min(5,o.length);i++){
const x=o[i];
if(x&&typeof x==='object'&&!visited.has(x)){
queue.push({o:x,d:item.d+1,p:currentPair});
}
}
continue;
}

if(item.d>=9)continue;

let keys;
try{keys=Object.keys(o).slice(0,100)}catch(e){continue}

for(const k of keys){
let v;
try{v=o[k]}catch(e){continue}
if(!v||typeof v!=='object'||visited.has(v))continue;
if(Array.isArray(v)&&v.length>MAX_POINTS)continue;
queue.push({o:v,d:item.d+1,p:currentPair});
}
}

candidates.sort((a,b)=>b.score-a.score||b.length-a.length);
return {candidates,nodes};
}

function readTicks(arr){
const out=[];
const n=Math.min(arr.length,MAX_POINTS);
let invalid=0;

for(let i=0;i<n;i++){
const x=arr[i];
if(!x||typeof x!=='object')continue;

let t=Number(x.time??x.timestamp??x.t);
let p=Number(x.value??x.price);

if(!Number.isFinite(t)||!Number.isFinite(p)){
invalid++;
continue;
}

if(t<100000000000)t*=1000;
if(t>10000000000000)t/=1000;

out.push({t,p});
}

out.sort((a,b)=>a.t-b.t);
return {ticks:out,invalid,truncated:arr.length>MAX_POINTS};
}

function makeCandles(ticks){
const map=new Map();

for(const x of ticks){
const t=Math.floor(x.t/60000)*60000;
let c=map.get(t);

if(!c){
c={time:t,open:x.p,high:x.p,low:x.p,close:x.p,ticks:0};
map.set(t,c);
}else{
c.high=Math.max(c.high,x.p);
c.low=Math.min(c.low,x.p);
c.close=x.p;
}
c.ticks++;
}

return [...map.values()].sort((a,b)=>a.time-b.time);
}

function color(c){
if(c.close>c.open)return 'G';
if(c.close<c.open)return 'R';
return 'D';
}

function continuous(rows,a,b){
if(a<0||b>=rows.length||a>b)return false;
for(let i=a+1;i<=b;i++){
const gap=rows[i].time-rows[i-1].time;
if(gap<=0||gap>90000)return false;
}
return true;
}

function pattern(rows,end,length){
const start=end-length+1;
if(start<0||!continuous(rows,start,end))return '';
let key='';
for(let i=start;i<=end;i++){
const c=color(rows[i]);
if(c==='D')return '';
key+=c;
}
return key;
}

function newStat(){
return {n:0,g:0,r:0,d:0};
}

function analyse(rows){
const stats={};
const patternCounts={};
let totalPatterns=0;
let validSequences=0;

for(let length=1;length<=MAX_PATTERN;length++){
stats[length]={};
for(let i=length;i<rows.length;i++){
if(!continuous(rows,i-length,i))continue;

const key=pattern(rows,i-1,length);
if(!key)continue;

const outcome=color(rows[i]);
const id=length+'|'+key;
const s=stats[length][key]||(stats[length][key]=newStat());

s.n++;
if(outcome==='G')s.g++;
else if(outcome==='R')s.r++;
else s.d++;

validSequences++;
}
}

const current={};

for(let length=1;length<=MAX_PATTERN;length++){
const key=pattern(rows,rows.length-1,length);
if(!key)continue;

const s=stats[length][key];
if(s){
current[length]={
key,
n:s.n,
green:s.g,
red:s.r,
draw:s.d,
greenRate:s.n?100*s.g/s.n:0,
redRate:s.n?100*s.r/s.n:0
};
}
}

let candidates=[];

for(const length of Object.keys(current)){
const p=current[length];
if(p.n<MIN_SAMPLE)continue;

const confidence=Math.max(p.greenRate,p.redRate);
const direction=p.greenRate>p.redRate?'GREEN':'RED';

candidates.push({
length:Number(length),
pattern:p.key,
samples:p.n,
greenRate:p.greenRate,
redRate:p.redRate,
confidence,
direction
});
}

const extra=extraPatterns(rows);
for(const p of extra){
if(p.samples<MIN_SAMPLE)continue;
candidates.push({length:p.length,pattern:p.name+': '+p.key,samples:p.samples,greenRate:p.greenRate,redRate:p.redRate,confidence:Math.max(p.greenRate,p.redRate),direction:p.greenRate>p.redRate?'GREEN':'RED'});
}

candidates.sort((a,b)=>
b.confidence-a.confidence||
b.samples-a.samples||
b.length-a.length
);

const best=candidates[0]||null;

let greenVotes=0;
let redVotes=0;
let agreement=0;

for(const p of candidates){
if(p.direction==='GREEN')greenVotes++;
else redVotes++;
}

if(best){
agreement=candidates.filter(x=>x.direction===best.direction).length;
}

let signal='WAIT';
let reason='পর্যাপ্ত নমুনা নেই';

if(best){
if(best.confidence<MIN_CONFIDENCE){
reason='প্যাটার্নের সম্ভাবনা কম';
}else if(agreement<2){
reason='একাধিক প্যাটার্নের সমর্থন নেই';
}else{
signal=best.direction==='GREEN'?'SELL':'BUY'; /* উল্টো মোড */
reason='উল্টো মোড: প্যাটার্ন যা বলছে তার বিপরীত সিগন্যাল';
}
}

const top=[];

for(let length=1;length<=MAX_PATTERN;length++){
const list=Object.entries(stats[length])
.map(([key,s])=>({
length:Number(length),
key,
samples:s.n,
green:s.g,
red:s.r,
draw:s.d,
greenRate:s.n?100*s.g/s.n:0,
redRate:s.n?100*s.r/s.n:0
}))
.filter(x=>x.samples>=MIN_SAMPLE)
.sort((a,b)=>b.samples-a.samples);

top.push(...list.slice(0,15));
}

top.sort((a,b)=>b.samples-a.samples);

return {
candleCount:rows.length,
validSequences,
patternCount:top.length,
current,
extra,
candidates,
best,
signal,
reason,
greenVotes,
redVotes,
top:top.slice(0,100)
};
}

/* ===== নতুন ১০টি ভিন্ন প্যাটার্ন ===== */
function avgOf(rows,i,fn){
let s=0;
for(let j=i-10;j<i;j++)s+=fn(rows[j]);
return s/10;
}
function bodyOf(c){return Math.abs(c.close-c.open);}
function rangeOf(c){return c.high-c.low;}

const EXTRA_PATTERNS=[
{name:'বডি সাইজ',length:2,key:(r,i)=>{
const a=avgOf(r,i,bodyOf);
return [i-1,i].map(j=>color(r[j])+(bodyOf(r[j])>a?'বড়':'ছোট')).join('-');
}},
{name:'উইক রিজেকশন',length:2,key:(r,i)=>[i-1,i].map(j=>{
const c=r[j];
const up=c.high-Math.max(c.open,c.close);
const down=Math.min(c.open,c.close)-c.low;
return color(c)+(up>bodyOf(c)&&up>down?'↑':down>bodyOf(c)&&down>up?'↓':'•');
}).join('-')},
{name:'ক্লোজ পজিশন',length:2,key:(r,i)=>[i-1,i].map(j=>{
const c=r[j];
const x=rangeOf(c)?(c.close-c.low)/rangeOf(c):0.5;
return color(c)+(x>0.67?'উপরে':x<0.33?'নিচে':'মাঝে');
}).join('-')},
{name:'এনগালফিং/হারামি',length:2,key:(r,i)=>{
const a=r[i-1],b=r[i];
const ah=Math.max(a.open,a.close),al=Math.min(a.open,a.close);
const bh=Math.max(b.open,b.close),bl=Math.min(b.open,b.close);
const type=bh>=ah&&bl<=al&&bh-bl>ah-al?'এনগালফ':bh<=ah&&bl>=al?'হারামি':'সাধারণ';
return color(a)+color(b)+' '+type;
}},
{name:'ইনসাইড/আউটসাইড বার',length:2,key:(r,i)=>{
const a=r[i-1],b=r[i];
const h=b.high>a.high,l=b.low<a.low;
return color(b)+' '+(h&&l?'আউটসাইড':h?'হায়ার-হাই':l?'লোয়ার-লো':'ইনসাইড');
}},
{name:'ব্রেকআউট',length:6,key:(r,i)=>{
const prev=r.slice(i-5,i);
const c=r[i];
const type=c.close>Math.max(...prev.map(x=>x.high))?'উপরে ব্রেক':c.close<Math.min(...prev.map(x=>x.low))?'নিচে ব্রেক':'রেঞ্জে';
return color(c)+' '+type;
}},
{name:'ট্রেন্ড অবস্থান',length:11,key:(r,i)=>{
const now=avgOf(r,i+1,x=>x.close);
const old=avgOf(r,i,x=>x.close);
return color(r[i])+' '+(r[i].close>now?'গড়ের উপরে':'গড়ের নিচে')+' '+(now>old?'ঊর্ধ্বমুখী':'নিম্নমুখী');
}},
{name:'ভোলাটিলিটি',length:11,key:(r,i)=>{
const x=rangeOf(r[i]),a=avgOf(r,i,rangeOf);
return color(r[i])+' '+(x>a*1.5?'বিস্তৃত':x<a*0.7?'সংকুচিত':'স্বাভাবিক');
}},
{name:'টানা রঙ (স্ট্রিক)',length:5,key:(r,i)=>{
const col=color(r[i]);
let n=1;
while(n<5&&color(r[i-n])===col)n++;
return col+' x'+n;
}},
{name:'টিক অ্যাক্টিভিটি',length:11,key:(r,i)=>color(r[i])+' '+(r[i].ticks>avgOf(r,i,x=>x.ticks)?'বেশি টিক':'কম টিক')}
];

/* ===== আরো ১০০টি কম্বিনেশন প্যাটার্ন: ৪৫ + ১০ + ৪৫ ===== */
const BASE=EXTRA_PATTERNS.slice(0,10);
let memoRows=null;
let memo=[];
function feature(r,i,k){
if(memoRows!==r){memoRows=r;memo=BASE.map(()=>[]);}
return memo[k][i]||(memo[k][i]=BASE[k].key(r,i));
}
for(let a=0;a<10;a++){
for(let b=a+1;b<10;b++){
EXTRA_PATTERNS.push({name:BASE[a].name+' + '+BASE[b].name,length:Math.max(BASE[a].length,BASE[b].length),lag:0,key:(r,i)=>feature(r,i,a)+' | '+feature(r,i,b)});
EXTRA_PATTERNS.push({name:'আগের '+BASE[a].name+' → এখন '+BASE[b].name,length:Math.max(BASE[a].length+1,BASE[b].length),lag:1,key:(r,i)=>feature(r,i-1,a)+' → '+feature(r,i,b)});
}
}
for(let a=0;a<10;a++){
EXTRA_PATTERNS.push({name:'৩ ধাপ '+BASE[a].name,length:BASE[a].length+2,lag:2,key:(r,i)=>[i-2,i-1,i].map(j=>feature(r,j,a)).join(' → ')});
}

function extraPatterns(rows){
const out=[];
const last=rows.length-1;
const usable=(i,lag)=>i>=10+lag&&continuous(rows,i-10-lag,i)&&color(rows[i])!=='D';
for(const def of EXTRA_PATTERNS){
const lag=def.lag||0;
if(!usable(last,lag))continue;
const key=def.key(rows,last);
const s=newStat();
for(let i=11;i<rows.length;i++){
if(!continuous(rows,i-1,i)||!usable(i-1,lag))continue;
if(def.key(rows,i-1)!==key)continue;
const o=color(rows[i]);
s.n++;
if(o==='G')s.g++;
else if(o==='R')s.r++;
else s.d++;
}
if(!s.n)continue;
out.push({name:def.name,length:def.length,key,samples:s.n,green:s.g,red:s.r,draw:s.d,greenRate:100*s.g/s.n,redRate:100*s.r/s.n});
}
return out;
}

/* ===== ব্যাকটেস্ট: প্রতিটা ক্যান্ডেলে শুধু আগের ডেটা দিয়ে সিগন্যাল যাচাই ===== */
function backtest(rows){
const stats=new Map();
const res={signals:0,win:0,loss:0,draw:0,maxLossStreak:0};
let streak=0;

for(let i=1;i<rows.length;i++){
const end=i-1;
const active=[];

for(let length=1;length<=MAX_PATTERN;length++){
const key=pattern(rows,end,length);
if(key)active.push({id:'L'+length+'|'+key,length,learn:continuous(rows,i-length,i)});
}

EXTRA_PATTERNS.forEach((def,k)=>{
const lag=def.lag||0;
if(end<10+lag||!continuous(rows,end-10-lag,end)||color(rows[end])==='D')return;
active.push({id:'E'+k+'|'+def.key(rows,end),length:def.length,learn:end>=10&&continuous(rows,end,i)});
});

let best=null;
let green=0;
let red=0;
for(const a of active){
const s=stats.get(a.id);
if(!s||s.n<MIN_SAMPLE)continue;
const confidence=100*Math.max(s.g,s.r)/s.n;
const up=s.g>s.r;
if(up)green++;else red++;
if(!best||confidence>best.confidence||(confidence===best.confidence&&(s.n>best.n||(s.n===best.n&&a.length>best.length)))){
best={confidence,n:s.n,length:a.length,up};
}
}

const out=color(rows[i]);

if(best&&continuous(rows,end,i)&&best.confidence>=MIN_CONFIDENCE&&(best.up?green:red)>=2){
res.signals++;
best.up=!best.up; /* উল্টো মোড */
if(out==='D')res.draw++;
else if((out==='G')===best.up){res.win++;streak=0;}
else{res.loss++;streak++;res.maxLossStreak=Math.max(res.maxLossStreak,streak);}
}

for(const a of active){
if(!a.learn)continue;
let s=stats.get(a.id);
if(!s){s=newStat();stats.set(a.id,s);}
s.n++;
if(out==='G')s.g++;
else if(out==='R')s.r++;
else s.d++;
}
}

const decided=res.win+res.loss;
res.winRate=decided?100*res.win/decided:0;
return res;
}

function backtestHtml(b){
const decided=b.win+b.loss;
let verdict='এখনো যথেষ্ট সিগন্যাল নেই (কমপক্ষে ১০০ দরকার)';
if(decided>=100)verdict=b.winRate>58?'অতীতে ৫৮% এর ওপরে, তবু ডেমোতে যাচাই করুন':'লাভ করার মতো সুবিধা দেখা যাচ্ছে না, টাকা লাগাবেন না';
return `
<div class="tile" style="margin-top:7px;border:1px solid #d99a00">
<b>আসল যাচাই (BACKTEST)</b><br>
সিগন্যাল: ${b.signals} · জিত: ${b.win} · হার: ${b.loss} · ড্র: ${b.draw}<br>
<b>জয়ের হার: ${decided?pct(b.winRate):'—'}</b><br>
টানা সর্বোচ্চ হার: ${b.maxLossStreak}<br>
৮০% পেআউটে সমান থাকতে লাগে: 55.6%<br>
<span class="muted">${verdict}. RANDOM সিগন্যাল এই হিসাবে নেই।</span>
</div>`;
}

function signature(ticks){
if(!ticks.length)return '';
const a=ticks[0];
const b=ticks[ticks.length-1];
const m=ticks[Math.floor(ticks.length/2)];
return [
ticks.length,
a.t,a.p,
m.t,m.p,
b.t,b.p
].join('|');
}

function esc(s){
return String(s??'').replace(/[&<>"']/g,c=>({
'&':'&amp;',
'<':'&lt;',
'>':'&gt;',
'"':'&quot;',
"'":'&#39;'
}[c]));
}

function pct(n){
return Number(n||0).toFixed(1)+'%';
}

function timeText(t){
try{return new Date(t).toLocaleString('en-GB',{hour12:false})}catch(e){return '—'}
}

function ui(){
const box=document.createElement('div');
box.id=ID;
box.style.cssText='position:fixed;z-index:2147483647;top:55px;left:7px;width:345px;max-width:calc(100vw - 14px);max-height:82vh;overflow:hidden;background:rgba(10,17,28,.95);color:#eaf1ff;border:1px solid #536982;border-radius:12px;box-shadow:0 5px 25px #0009;font:12px Arial,sans-serif;backdrop-filter:blur(9px)';
box.innerHTML=`
<div id="${ID}-head" style="padding:9px;background:#1c3049;display:flex;justify-content:space-between;align-items:center;cursor:move;touch-action:none">
<b>MIZAN PATTERN ENGINE V${VERSION}</b>
<div>
<button id="${ID}-min">−</button>
<button id="${ID}-close">×</button>
</div>
</div>
<div id="${ID}-body" style="padding:9px;overflow:auto;max-height:72vh">
<div id="${ID}-status">ডেটা সংগ্রহ হচ্ছে...</div>
<div id="${ID}-signal" style="margin-top:9px"></div>
<div id="${ID}-stats" style="margin-top:9px"></div>
<div id="${ID}-patterns" style="margin-top:9px"></div>
<div style="display:flex;gap:6px;margin-top:10px">
<button id="${ID}-copy">COPY REPORT</button>
<button id="${ID}-refresh">REFRESH</button>
</div>
<div style="font-size:10px;color:#9eacc0;margin-top:8px">Historical pattern learning · 1 minute · Read only</div>
</div>`;
document.body.appendChild(box);

const style=document.createElement('style');
style.id=ID+'-style';
style.textContent=`
#${ID} button{background:#293e58;color:white;border:1px solid #607791;border-radius:5px;padding:6px 8px;font-size:10px}
#${ID} button:active{opacity:.7}
#${ID} .tile{background:#1a293d;padding:8px;border-radius:7px}
#${ID} .muted{color:#9eacc0;font-size:10px}
`;
document.head.appendChild(style);

$('min').onclick=()=>{
minimized=!minimized;
$('body').style.display=minimized?'none':'block';
};

$('close').onclick=()=>{
stopped=true;
clearTimeout(timer);
box.remove();
document.getElementById(ID+'-style')?.remove();
};

$('refresh').onclick=()=>{
lastSignature='';
run();
};

$('copy').onclick=()=>{
if(!lastReport){
alert('এখনো রিপোর্ট তৈরি হয়নি');
return;
}
const text=JSON.stringify(lastReport,null,2);
if(navigator.clipboard?.writeText){
navigator.clipboard.writeText(text).then(()=>{
alert('REPORT COPIED');
}).catch(()=>prompt('Copy report',text));
}else{
prompt('Copy report',text);
}
};

let drag=false,dx=0,dy=0;
$('head').addEventListener('pointerdown',e=>{
if(e.target.tagName==='BUTTON')return;
drag=true;
dx=e.clientX-box.offsetLeft;
dy=e.clientY-box.offsetTop;
$('head').setPointerCapture(e.pointerId);
});
$('head').addEventListener('pointermove',e=>{
if(!drag)return;
box.style.left=Math.max(0,Math.min(innerWidth-box.offsetWidth,e.clientX-dx))+'px';
box.style.top=Math.max(0,Math.min(innerHeight-60,e.clientY-dy))+'px';
});
$('head').addEventListener('pointerup',()=>drag=false);
$('head').addEventListener('pointercancel',()=>drag=false);
}

let randomTime=0;
let randomPick='';

function render(pair,source,tickCount,candles,analysis,truncated){
$('status').innerHTML=`
<b>PAIR:</b> ${esc(pair)}<br>
<span class="muted">Source: ${esc(source)} · Ticks: ${tickCount.toLocaleString()} · Candles: ${candles.length}</span>
`;

const best=analysis.best;
let signalColor='#7b8797';
let signalText='WAIT';

if(analysis.signal==='BUY'){
signalColor='#00a86b';
signalText='BUY · GREEN';
}
if(analysis.signal==='SELL'){
signalColor='#e34e5c';
signalText='SELL · RED';
}

/* প্যাটার্ন থেকে সিগন্যাল না এলে র‍্যান্ডম অনুমান, প্রতি ক্যান্ডেলে একবার */
const isRandom=analysis.signal==='WAIT';
if(isRandom){
const t=candles[candles.length-1].time;
if(t!==randomTime){
randomTime=t;
randomPick=Math.random()<0.5?'BUY':'SELL';
}
signalColor='#d99a00';
signalText='RANDOM: '+randomPick;
}

$('signal').innerHTML=`
<div style="background:#1a293d;border:1px solid ${signalColor};border-radius:9px;padding:12px;text-align:center">
<div style="font-size:10px;color:#aab8ca">NEXT 1-MINUTE CANDLE</div>
<div style="font-size:23px;font-weight:bold;color:${signalColor};margin:5px">${signalText}</div>
${isRandom?'<div><b>এটি প্যাটার্ন নয়, শুধু টস করার মতো অনুমান (৫০/৫০)</b></div>':''}
${best?`
<div>Pattern: <b>${esc(best.pattern)}</b> · Length ${best.length}</div>
<div>Historical samples: <b>${best.samples}</b></div>
<div>Green: ${pct(best.greenRate)} · Red: ${pct(best.redRate)}</div>
<div>Matching patterns agreeing: ${analysis.candidates.filter(x=>x.direction===best.direction).length}</div>
`:'পর্যাপ্ত ঐতিহাসিক প্যাটার্ন পাওয়া যায়নি'}
<div class="muted" style="margin-top:5px">${esc(isRandom?'র‍্যান্ডম অনুমান: '+analysis.reason:analysis.reason)}</div>
</div>
`;

$('stats').innerHTML=`
<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
<div class="tile">Loaded candles<br><b>${analysis.candleCount}</b></div>
<div class="tile">Pattern matches<br><b>${analysis.validSequences}</b></div>
<div class="tile">Learned patterns<br><b>${analysis.patternCount}</b></div>
<div class="tile">Eligible matches<br><b>${analysis.candidates.length}</b></div>
</div>
<div class="muted" style="margin-top:7px">
Green votes: ${analysis.greenVotes} · Red votes: ${analysis.redVotes}
<br>Last completed candle: ${candles.length?timeText(candles[candles.length-1].time):'—'}
${truncated?'<br>Warning: Data limit reached; some points were not processed.':''}
</div>
`;

let html='<b>LEARNED PATTERN MATCHES</b>';

for(const length of Object.keys(analysis.current)){
const p=analysis.current[length];
html+=`
<div class="tile" style="margin-top:5px">
<b>${length} Candle Pattern: ${esc(p.key)}</b><br>
Samples: ${p.n} · Green: ${p.green} · Red: ${p.red} · Draw: ${p.draw}<br>
Green rate: ${pct(p.greenRate)} · Red rate: ${pct(p.redRate)}
</div>`;
}

html+='<div style="margin-top:10px"><b>অতিরিক্ত প্যাটার্ন</b></div>';
for(const p of analysis.extra){
html+=`
<div class="tile" style="margin-top:5px">
<b>${esc(p.name)}: ${esc(p.key)}</b><br>
Samples: ${p.samples} · Green: ${p.green} · Red: ${p.red} · Draw: ${p.draw}<br>
Green rate: ${pct(p.greenRate)} · Red rate: ${pct(p.redRate)}
</div>`;
}

html+='<div style="margin-top:10px"><b>TOP 100 HISTORICAL PATTERNS</b></div>';

for(const p of analysis.top.slice(0,30)){
html+=`
<div class="tile" style="margin-top:5px">
<b>${esc(p.key)}</b> · ${p.length} candles<br>
Samples: ${p.samples} · Green: ${p.green} · Red: ${p.red} · Draw: ${p.draw}<br>
Green: ${pct(p.greenRate)} · Red: ${pct(p.redRate)}
</div>`;
}

$('patterns').innerHTML=html;
$('stats').innerHTML+=backtestHtml(analysis.backtest);
}

function run(){
if(stopped||running)return;
running=true;

try{
const result=discover();
const selected=result.candidates[0];

if(!selected){
$('status').textContent='HISTORY POINTS NOT FOUND';
$('signal').innerHTML='চার্টে ইতিহাস লোড করুন, তারপর REFRESH চাপুন।';
$('stats').innerHTML='React chart data বা time/value array শনাক্ত করা যায়নি।';
return;
}

const data=readTicks(selected.array);
if(data.ticks.length<20){
$('status').textContent='পর্যাপ্ত Tick Data পাওয়া যায়নি';
return;
}

const sig=signature(data.ticks);
if(sig===lastSignature)return;
lastSignature=sig;

const allCandles=makeCandles(data.ticks);

if(allCandles.length<15){
$('status').textContent='ক্যান্ডেল কম পাওয়া গেছে: '+allCandles.length;
return;
}

/* সর্বশেষ মিনিটটি চলমান হতে পারে, তাই শেখার জন্য বাদ */
const candles=allCandles.slice(0,-1);

if(candles.length<12){
$('status').textContent='Closed candle কম পাওয়া গেছে';
return;
}

const analysis=analyse(candles);
analysis.backtest=backtest(candles);
const pair=selected.pair||'AUTO DETECTED';
lastPair=pair;
lastCandles=candles;

lastReport={
app:'MIZAN PATTERN LEARNING SIGNAL ENGINE',
version:VERSION,
pair,
source:'React time/value Tick History',
sourcePoints:data.ticks.length,
invalidPoints:data.invalid,
truncated:data.truncated,
candleCount:candles.length,
firstCandle:candles[0],
lastCandle:candles.at(-1),
signal:analysis.signal,
analysis,
generatedAt:new Date().toISOString()
};

render(pair,'time/value history',data.ticks.length,candles,analysis,data.truncated);

}catch(e){
$('status').textContent='ERROR: '+e.message;
console.error('MIZAN ENGINE',e);
}finally{
running=false;
}
}

ui();
run();

function loop(){
if(stopped)return;
run();
timer=setTimeout(loop,5000);
}
timer=setTimeout(loop,5000);

})();
