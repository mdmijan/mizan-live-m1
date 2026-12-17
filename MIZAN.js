(function(){
'use strict';

const ID='mizan-live-v42';
const STYLE='mizan-live-v42-style';

document.getElementById(ID)?.remove();
document.getElementById(STYLE)?.remove();

const css=document.createElement('style');
css.id=STYLE;
css.textContent=`
#mizan-v42{position:fixed;top:90px;left:10px;width:190px;z-index:2147483647;background:linear-gradient(145deg,#101a30,#172d43);color:#fff;border:1px solid #315b78;border-radius:11px;box-shadow:0 7px 25px #0009;font:11px Arial,sans-serif;overflow:hidden;user-select:none}
#mizan-v42 *{box-sizing:border-box}
#mizan-v42 .head{padding:7px 8px;background:linear-gradient(90deg,#087f8c,#2455a4);display:flex;justify-content:space-between;align-items:center;cursor:move;touch-action:none}
#mizan-v42 .brand{font-size:11px;font-weight:bold;letter-spacing:.3px}
#mizan-v42 button{border:0;border-radius:5px;background:#ffffff20;color:white;padding:3px 6px;font-weight:bold}
#mizan-v42 .body{padding:8px}
#mizan-v42 .asset{color:#9edaff;font-weight:bold;font-size:11px}
#mizan-v42 .price{font-size:19px;font-weight:bold;margin:4px 0;color:#fff}
#mizan-v42 .signal{font-size:15px;font-weight:bold;text-align:center;padding:6px;border-radius:6px;background:#ffffff12;margin:6px 0}
#mizan-v42 .green{color:#00ef9b}
#mizan-v42 .red{color:#ff657b}
#mizan-v42 .muted{color:#9fb4c8}
#mizan-v42 .line{display:flex;justify-content:space-between;margin:4px 0;gap:5px}
#mizan-v42 .foot{display:flex;gap:4px;margin-top:7px}
#mizan-v42 .foot button{flex:1;padding:6px 2px;background:#245b78;font-size:10px}
#mizan-v42 .pulse{animation:mizanpulse42 1.5s infinite}
@keyframes mizanpulse42{0%,100%{opacity:1}50%{opacity:.55}}
#mizan-v42.min .body{display:none}
`;
document.head.appendChild(css);

const panel=document.createElement('div');
panel.id='mizan-v42';
panel.innerHTML=`
<div class="head" id="mizan-v42-drag">
<span class="brand">✦ MIZAN LIVE M1 V4.2</span>
<span><button id="mizan-min">−</button> <button id="mizan-close">×</button></span>
</div>
<div class="body">
<div class="line"><span class="asset" id="mizan-asset">DETECTING</span><span class="muted" id="mizan-conn">CONNECTING</span></div>
<div class="price" id="mizan-price">---</div>
<div class="line"><span class="muted">M1 COUNTDOWN</span><b id="mizan-time">--</b></div>
<div class="signal pulse" id="mizan-signal">SCANNING</div>
<div class="line"><span class="muted">NEXT CANDLE</span><b id="mizan-next">WAITING</b></div>
<div class="line"><span class="muted">FORECAST SCORE</span><b id="mizan-score">---</b></div>
<div class="line"><span class="muted">HISTORY</span><b id="mizan-bars">0</b></div>
<hr style="border:0;border-top:1px solid #ffffff20">
<div class="line"><span>WIN</span><b id="mizan-win" class="green">0</b></div>
<div class="line"><span>LOSS</span><b id="mizan-loss" class="red">0</b></div>
<div class="line"><span>DRAW</span><b id="mizan-draw">0</b></div>
<div class="line"><span>ACCURACY</span><b id="mizan-accuracy">---</b></div>
<div class="line"><span class="muted">PENDING</span><b id="mizan-pending">0</b></div>
<div class="line"><span class="muted">LAST RESULT</span><b id="mizan-result">---</b></div>
<div class="foot"><button id="mizan-copy">COPY REPORT</button><button id="mizan-reset">RESET</button></div>
</div>`;
document.body.appendChild(panel);

const $=id=>document.getElementById(id);

let running=true;
let store=null;
let lastAsset='';
let lastSeenKey={};
let lockedSignals={};
let pending=[];
let statsBySymbol={};
let lastResultBySymbol={};
let latest={};

function findContext(){
const root=document.querySelector('#graph');
if(!root)return null;

let best=null;
let bestLength=-1;
let foundStore=null;

for(const el of [root,...root.querySelectorAll('*')]){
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

for(let h=f.memoizedState;h;h=h.next){
const v=h.memoizedState;
const s=v?.[1]?.[0];
if(s&&typeof s.getState==='function')foundStore=s;
if(v&&typeof v.getState==='function')foundStore=v;
}
}
}
}

if(foundStore)store=foundStore;
if(!store||!best)return null;

try{
const state=store.getState();
const quote=state.quotes?.quoteBySymbol?.[best.symbol];
if(!quote)return null;

return{
symbol:best.symbol,
points:best.points,
quote,
state
};
}catch(e){
return null;
}
}

function makeCandles(points,quote){
const map=new Map();
const all=points.slice();

if(quote&&Number.isFinite(Number(quote.time))&&Number.isFinite(Number(quote.price))){
all.push({time:Number(quote.time),value:Number(quote.price)});
}

for(const p of all){
const t=Number(p?.time);
const v=Number(p?.value);

if(!Number.isFinite(t)||!Number.isFinite(v)||v<=0)continue;

const key=Math.floor(t/60)*60;
let c=map.get(key);

if(!c){
c={time:key,open:v,high:v,low:v,close:v,count:0};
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

const target=candles.find(c=>c.time===p.targetKey);

if(!target||currentKey<=p.targetKey){
remaining.push(p);
continue;
}

const diff=target.close-p.entryPrice;
const stats=getStats(symbol);

if(Math.abs(diff)<0.00000001){
stats.draw++;
lastResultBySymbol[symbol]='DRAW';
}else if((p.signal==='GREEN'&&diff>0)||(p.signal==='RED'&&diff<0)){
stats.win++;
lastResultBySymbol[symbol]='WIN';
}else{
stats.loss++;
lastResultBySymbol[symbol]='LOSS';
}
}

pending=remaining;
}

function createForecast(symbol,current,closedCandles){
const key=current.time;

if(!lockedSignals[symbol])lockedSignals[symbol]={};
if(lockedSignals[symbol][key])return;

lockedSignals[symbol][key]=true;

const result=calculate(closedCandles);

if(!result||!['GREEN','RED'].includes(result.signal)){
$('mizan-signal').textContent='NO SIGNAL';
$('mizan-next').textContent='NO SIGNAL';
$('mizan-score').textContent=result?result.score.toFixed(7):'---';
return;
}

const entryPrice=current.open;

if(!Number.isFinite(entryPrice)||entryPrice<=0){
$('mizan-signal').textContent='WAIT PRICE';
$('mizan-next').textContent='WAITING';
return;
}

pending.push({
symbol,
signal:result.signal,
targetKey:key,
entryPrice,
createdAt:Date.now(),
score:result.score
});

$('mizan-signal').textContent=result.signal;
$('mizan-signal').className='signal pulse '+(result.signal==='GREEN'?'green':'red');
$('mizan-next').textContent=result.signal+' LOCKED';
$('mizan-score').textContent=result.score.toFixed(7);
}

function updateStats(symbol){
const s=getStats(symbol);
const total=s.win+s.loss;

$('mizan-win').textContent=s.win;
$('mizan-loss').textContent=s.loss;
$('mizan-draw').textContent=s.draw;
$('mizan-accuracy').textContent=total?((s.win/total)*100).toFixed(1)+'%':'---';
$('mizan-pending').textContent=pending.filter(p=>p.symbol===symbol).length;
$('mizan-result').textContent=lastResultBySymbol[symbol]||'---';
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
const price=Number(quote.price);
const time=Number(quote.time);

if(!Number.isFinite(price)||!Number.isFinite(time))return;

const candles=makeCandles(points,quote);
if(!candles.length)return;

const current=candles[candles.length-1];
const key=current.time;
const remaining=Math.max(0,60-(time%60));

$('mizan-conn').textContent='LIVE';
$('mizan-conn').style.color='#00ef9b';
$('mizan-asset').textContent=symbol;
$('mizan-price').textContent=price.toFixed(5);
$('mizan-time').textContent='00:'+String(Math.ceil(remaining)).padStart(2,'0');
$('mizan-bars').textContent=candles.length;

if(symbol!==lastAsset){
lastAsset=symbol;
$('mizan-signal').textContent='ASSET: '+symbol;
$('mizan-next').textContent='WAITING';
$('mizan-score').textContent='---';
}

validateSignals(symbol,candles);

if(lastSeenKey[symbol]===undefined){
lastSeenKey[symbol]=key;
$('mizan-signal').textContent='WAITING FOR CLOSE';
$('mizan-next').textContent='NEXT M1';
}else if(key!==lastSeenKey[symbol]){
lastSeenKey[symbol]=key;
const closedCandles=candles.slice(0,-1);
createForecast(symbol,current,closedCandles);
}else{
const existing=lockedSignals[symbol]?.[key];
if(existing){
$('mizan-next').textContent='LOCKED';
}
}

updateStats(symbol);

latest={
app:'MIZAN LIVE M1 V4.2',
time:new Date().toISOString(),
symbol,
price,
currentCandle:key,
countdown:Math.ceil(remaining),
candles:candles.length,
historyPoints:points.length,
signal:$('mizan-signal').textContent,
nextCandle:$('mizan-next').textContent,
stats:{...getStats(symbol)},
pending:pending.filter(p=>p.symbol===symbol).length,
pendingSignals:pending.filter(p=>p.symbol===symbol),
allPairStats:statsBySymbol,
allPending:pending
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
lastResultBySymbol={};
updateStats(lastAsset);
};

$('mizan-copy').onclick=()=>{
const txt=JSON.stringify({
...latest,
allPairStats:statsBySymbol,
allPending:pending
},null,2);

if(navigator.clipboard?.writeText){
navigator.clipboard.writeText(txt)
.then(()=>$('mizan-copy').textContent='COPIED')
.catch(()=>fallbackCopy(txt));
}else fallbackCopy(txt);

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

const drag=$('mizan-v42-drag');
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
panel.style.top=Math.max(0,Math.min(innerHeight-40,e.clientY-dy))+'px';
});

drag.addEventListener('pointerup',()=>dragging=false);
drag.addEventListener('pointercancel',()=>dragging=false);

})();
