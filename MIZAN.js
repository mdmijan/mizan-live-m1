(function(){
'use strict';

const ID='mizan-live-v41';
const STYLE='mizan-live-v41-style';

document.getElementById(ID)?.remove();
document.getElementById(STYLE)?.remove();

const css=document.createElement('style');
css.id=STYLE;
css.textContent=`
#mizan-v41{position:fixed;top:100px;left:12px;width:218px;z-index:2147483647;background:linear-gradient(145deg,#101a30,#172d43);color:#fff;border:1px solid #315b78;border-radius:13px;box-shadow:0 8px 30px #0009;font:12px Arial,sans-serif;overflow:hidden;user-select:none}
#mizan-v41 *{box-sizing:border-box}
#mizan-v41 .head{padding:9px 10px;background:linear-gradient(90deg,#087f8c,#2455a4);display:flex;justify-content:space-between;align-items:center;cursor:move;touch-action:none}
#mizan-v41 .brand{font-size:12px;font-weight:bold;letter-spacing:.5px}
#mizan-v41 button{border:0;border-radius:5px;background:#ffffff20;color:white;padding:4px 7px;font-weight:bold}
#mizan-v41 .body{padding:10px}
#mizan-v41 .asset{color:#9edaff;font-weight:bold;font-size:12px}
#mizan-v41 .price{font-size:22px;font-weight:bold;margin:5px 0;color:#fff}
#mizan-v41 .signal{font-size:17px;font-weight:bold;text-align:center;padding:8px;border-radius:7px;background:#ffffff12;margin:8px 0}
#mizan-v41 .green{color:#00ef9b}
#mizan-v41 .red{color:#ff657b}
#mizan-v41 .muted{color:#9fb4c8}
#mizan-v41 .line{display:flex;justify-content:space-between;margin:5px 0;gap:6px}
#mizan-v41 .foot{display:flex;gap:5px;margin-top:9px}
#mizan-v41 .foot button{flex:1;padding:7px 3px;background:#245b78}
#mizan-v41 .pulse{animation:mizanpulse41 1.5s infinite}
@keyframes mizanpulse41{0%,100%{opacity:1}50%{opacity:.55}}
#mizan-v41.min .body{display:none}
`;
document.head.appendChild(css);

const panel=document.createElement('div');
panel.id='mizan-v41';
panel.innerHTML=`
<div class="head" id="mizan-v41-drag">
<span class="brand">✦ MIZAN LIVE M1 <small>V4.1</small></span>
<span><button id="mizan-min">−</button> <button id="mizan-close">×</button></span>
</div>
<div class="body">
<div class="line"><span class="asset" id="mizan-asset">DETECTING ASSET</span><span class="muted" id="mizan-conn">CONNECTING</span></div>
<div class="price" id="mizan-price">---</div>
<div class="line"><span class="muted">COUNTDOWN</span><b id="mizan-time">--</b></div>
<div class="signal pulse" id="mizan-signal">SCANNING</div>
<div class="line"><span class="muted">SCORE</span><b id="mizan-score">---</b></div>
<div class="line"><span class="muted">HISTORY</span><b id="mizan-bars">0 candles</b></div>
<div class="line"><span class="muted">LOCK</span><b id="mizan-lock">WAITING</b></div>
<div class="line"><span class="muted">PENDING</span><b id="mizan-pending">0</b></div>
<hr style="border:0;border-top:1px solid #ffffff20">
<div class="line"><span>WIN</span><b id="mizan-win" class="green">0</b></div>
<div class="line"><span>LOSS</span><b id="mizan-loss" class="red">0</b></div>
<div class="line"><span>DRAW</span><b id="mizan-draw">0</b></div>
<div class="line"><span>ACCURACY</span><b id="mizan-accuracy">---</b></div>
<div class="line"><span class="muted">DATA</span><b id="mizan-data">WAITING</b></div>
<div class="line"><span class="muted">LAST RESULT</span><b id="mizan-result">---</b></div>
<div class="foot"><button id="mizan-copy">COPY REPORT</button><button id="mizan-reset">RESET STATS</button></div>
</div>`;
document.body.appendChild(panel);

const $=id=>document.getElementById(id);

let running=true;
let chartInfo=null;
let store=null;
let lastAsset='';
let lockedSignals={};
let pending=[];
let statsBySymbol={};
let lastResult='---';
let latest={};

function getStoreFromFiber(f){
for(let h=f.memoizedState;h;h=h.next){
const v=h.memoizedState;
const s=v?.[1]?.[0];
if(s&&typeof s.getState==='function')return s;
if(v&&typeof v.getState==='function')return v;
}
return null;
}

function findContext(){
const root=document.querySelector('#graph');
if(!root)return null;

let best=null;
let bestLength=-1;
let foundStore=null;

const elements=[root,...root.querySelectorAll('*')];

for(const el of elements){
for(const k of Object.keys(el)){
if(!k.startsWith('__reactFiber$')&&!k.startsWith('__reactInternalInstance$'))continue;

for(let f=el[k];f;f=f.return){
const p=f.memoizedProps;

if(p&&typeof p.symbol==='string'&&p.symbol&&Array.isArray(p.historyPoints)){
if(p.historyPoints.length>bestLength){
best={symbol:p.symbol,points:p.historyPoints};
bestLength=p.historyPoints.length;
}
}

const s=getStoreFromFiber(f);
if(s)foundStore=s;
}
}
}

if(foundStore)store=foundStore;

if(!store||!best){
return null;
}

try{
const state=store.getState();
const quote=state.quotes?.quoteBySymbol?.[best.symbol];

if(!quote)return null;

return{
state,
symbol:best.symbol,
points:best.points,
quote
};
}catch(e){
return null;
}
}

function makeCandles(points,quote){
const map=new Map();

const all=points.slice();

if(quote&&Number.isFinite(Number(quote.time))&&Number.isFinite(Number(quote.price))){
all.push({
time:Number(quote.time),
value:Number(quote.price)
});
}

for(const p of all){
const t=Number(p?.time);
const v=Number(p?.value);

if(!Number.isFinite(t)||!Number.isFinite(v)||v<=0)continue;

const key=Math.floor(t/60)*60;
let c=map.get(key);

if(!c){
c={
time:key,
open:v,
high:v,
low:v,
close:v,
count:0
};
map.set(key,c);
}

c.high=Math.max(c.high,v);
c.low=Math.min(c.low,v);
c.close=v;
c.count++;
}

return [...map.values()].sort((a,b)=>a.time-b.time);
}

function calculate(candles){
if(candles.length<16)return null;

const n=candles.length;
const cur=candles[n-1];

const body=cur.close-cur.open;
const m5=cur.close-candles[n-6].close;
const m15=cur.close-candles[n-16].close;

const score=body*.35+m5*.25+m15*.40;
const range=Math.max(cur.high-cur.low,0);
const threshold=Math.max(range*.08,.000015);

let signal='WAIT';

if(score>threshold)signal='GREEN';
else if(score< -threshold)signal='RED';

return{signal,score,threshold};
}

function getStats(symbol){
if(!statsBySymbol[symbol]){
statsBySymbol[symbol]={win:0,loss:0,draw:0};
}
return statsBySymbol[symbol];
}

function validateSignals(symbol,candles){
const currentKey=candles[candles.length-1]?.time;

if(!Number.isFinite(currentKey))return;

const remaining=[];

for(const p of pending){

if(p.symbol!==symbol){
remaining.push(p);
continue;
}

const targetKey=p.key+60;
const target=candles.find(c=>c.time===targetKey);

if(!target||currentKey<=targetKey){
remaining.push(p);
continue;
}

const diff=target.close-p.entryPrice;
const stats=getStats(p.symbol);

if(Math.abs(diff)<0.00000001){
stats.draw++;
lastResult='DRAW';
}else if(
(p.signal==='GREEN'&&diff>0)||
(p.signal==='RED'&&diff<0)
){
stats.win++;
lastResult='WIN';
}else{
stats.loss++;
lastResult='LOSS';
}

p.validated=true;
}

pending=remaining;
}

function updateStats(symbol){
const stats=getStats(symbol);

$('mizan-win').textContent=stats.win;
$('mizan-loss').textContent=stats.loss;
$('mizan-draw').textContent=stats.draw;

const total=stats.win+stats.loss;

$('mizan-accuracy').textContent=
total?((stats.win/total)*100).toFixed(1)+'%':'---';

$('mizan-pending').textContent=
pending.filter(p=>p.symbol===symbol).length;

$('mizan-result').textContent=lastResult;
}

function update(){
if(!running)return;

const d=findContext();

if(!d){
$('mizan-conn').textContent='NO DATA';
$('mizan-signal').textContent='WAITING FOR CHART';
return;
}

const {symbol,points,quote}=d;

if(symbol!==lastAsset){
lastAsset=symbol;
$('mizan-asset').textContent=symbol;
$('mizan-signal').textContent='NEW ASSET';
$('mizan-lock').textContent='WAITING';
$('mizan-score').textContent='---';
}

const price=Number(quote.price);
const time=Number(quote.time);

if(!Number.isFinite(price)||!Number.isFinite(time))return;

const candles=makeCandles(points,quote);

if(!candles.length)return;

const current=candles[candles.length-1];
const remaining=Math.max(0,60-(time%60));
const seconds=Math.ceil(remaining);

$('mizan-conn').textContent='CONNECTED';
$('mizan-conn').style.color='#00ef9b';
$('mizan-price').textContent=price.toFixed(5);
$('mizan-time').textContent='00:'+String(seconds).padStart(2,'0');
$('mizan-bars').textContent=candles.length+' candles';
$('mizan-data').textContent=points.length+' ticks';

validateSignals(symbol,candles);

const result=calculate(candles);

if(!result){
$('mizan-signal').textContent='COLLECTING HISTORY';
$('mizan-score').textContent='---';
$('mizan-lock').textContent='WAITING';
updateStats(symbol);
return;
}

$('mizan-score').textContent=result.score.toFixed(7);

const key=current.time;

if(!lockedSignals[symbol]){
lockedSignals[symbol]={};
}

if(remaining<=15&&remaining>0&&!lockedSignals[symbol][key]){
lockedSignals[symbol][key]=true;

if(result.signal==='GREEN'||result.signal==='RED'){

pending.push({
symbol,
key,
signal:result.signal,
entryPrice:price,
createdAt:time
});

$('mizan-lock').textContent='LOCKED';
$('mizan-signal').textContent=result.signal;
$('mizan-signal').className='signal pulse '+(result.signal==='GREEN'?'green':'red');

}else{
$('mizan-lock').textContent='NO SIGNAL';
$('mizan-signal').textContent='NO SIGNAL';
$('mizan-signal').className='signal';
}

}else if(lockedSignals[symbol][key]){
$('mizan-lock').textContent='LOCKED';
}else{
$('mizan-lock').textContent='WAITING';

$('mizan-signal').textContent=
result.signal==='WAIT'?'NO SIGNAL':result.signal+' (ANALYSIS)';

$('mizan-signal').className=
'signal '+(result.signal==='GREEN'?'green':result.signal==='RED'?'red':'');
}

updateStats(symbol);

latest={
app:'MIZAN LIVE M1 V4.1',
time:new Date().toISOString(),
symbol,
price,
candles:candles.length,
signal:$('mizan-signal').textContent,
score:result.score,
historyPoints:points.length,
stats:{...getStats(symbol)},
pending:pending.filter(p=>p.symbol===symbol).length,
pendingSignals:pending.filter(p=>p.symbol===symbol),
lastResult
};
}

const timer=setInterval(update,500);
update();

$('mizan-min').onclick=()=>panel.classList.toggle('min');

$('mizan-close').onclick=()=>{
running=false;
clearInterval(timer);
panel.remove();
document.getElementById(STYLE)?.remove();
};

$('mizan-reset').onclick=()=>{
statsBySymbol={};
pending=[];
lockedSignals={};
lastResult='---';
if(lastAsset)updateStats(lastAsset);
};

$('mizan-copy').onclick=()=>{
const report={
...latest,
allPairStats:statsBySymbol,
allPending:pending
};

const txt=JSON.stringify(report,null,2);

if(navigator.clipboard?.writeText){
navigator.clipboard.writeText(txt)
.then(()=>$('mizan-copy').textContent='COPIED')
.catch(()=>fallbackCopy(txt));
}else{
fallbackCopy(txt);
}

function fallbackCopy(t){
const a=document.createElement('textarea');
a.value=t;
document.body.appendChild(a);
a.select();
document.execCommand('copy');
a.remove();
$('mizan-copy').textContent='COPIED';
}
};

const drag=$('mizan-v41-drag');
let dragging=false;
let dx=0;
let dy=0;

drag.addEventListener('pointerdown',e=>{
if(e.target.tagName==='BUTTON')return;

dragging=true;

const r=panel.getBoundingClientRect();
dx=e.clientX-r.left;
dy=e.clientY-r.top;

drag.setPointerCapture(e.pointerId);
});

drag.addEventListener('pointermove',e=>{
if(!dragging)return;

panel.style.left=Math.max(0,Math.min(innerWidth-panel.offsetWidth,e.clientX-dx))+'px';
panel.style.top=Math.max(0,Math.min(innerHeight-45,e.clientY-dy))+'px';
});

drag.addEventListener('pointerup',()=>dragging=false);
drag.addEventListener('pointercancel',()=>dragging=false);

})();
