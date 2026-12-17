(function(){
'use strict';

const ID='mizan-live-remote';
const old=document.getElementById(ID);
if(old){old.remove();return;}

const SYMBOL='EURNZD_otc';
const $=id=>document.getElementById(id);

const d=document.createElement('div');
d.id=ID;
d.style.cssText='position:fixed;top:65px;left:12px;width:218px;max-width:calc(100vw - 24px);background:linear-gradient(145deg,#101c2b,#172d38);color:#fff;border:1px solid #00d68f;border-radius:13px;padding:10px;z-index:2147483647;font:12px Arial;box-shadow:0 8px 28px #0009;box-sizing:border-box;animation:mzEnter .4s ease;touch-action:pan-y;';

const style=document.createElement('style');
style.textContent=`
@keyframes mzEnter{from{opacity:0;transform:translateY(-15px) scale(.94)}to{opacity:1;transform:translateY(0) scale(1)}}
@keyframes mzPulse{0%,100%{opacity:1}50%{opacity:.55}}
@keyframes mzGlow{0%,100%{box-shadow:0 0 5px #00d68f44}50%{box-shadow:0 0 15px #00d68f99}}
#mizan-live-remote .mz-head{cursor:grab;touch-action:none;user-select:none}
#mizan-live-remote .mz-live{color:#00e6a0;animation:mzPulse 1.5s infinite}
#mizan-live-remote .mz-signal{animation:mzGlow 2s infinite;border-radius:7px;padding:5px}
#mizan-live-remote button{cursor:pointer}
`;
document.head.appendChild(style);

d.innerHTML=`
<div class="mz-head" id="mzhead" style="display:flex;align-items:center;justify-content:space-between">
<b style="color:#00e6a0;letter-spacing:.5px">MIZAN LIVE <small style="color:#aaa">3.0</small></b>
<div style="display:flex;gap:5px">
<button id="mzmin" style="background:#34495e;color:white;border:0;border-radius:4px;padding:4px 7px">−</button>
<button id="mzclose" style="background:#c0392b;color:white;border:0;border-radius:4px;padding:4px 7px">×</button>
</div>
</div>
<div id="mzbody">
<div style="display:flex;justify-content:space-between;margin-top:8px">
<span style="color:#aab"> ${SYMBOL}</span>
<b id="mzlive" class="mz-live">● LIVE</b>
</div>
<div style="display:flex;justify-content:space-between;margin-top:7px">
<span style="color:#aab">PRICE</span><b id="mzprice">--</b>
</div>
<div style="display:flex;justify-content:space-between;margin-top:5px">
<span style="color:#aab">TIME</span><b id="mztimer">--</b>
</div>
<div style="display:flex;justify-content:space-between;margin-top:5px">
<span style="color:#aab">CONNECTION</span><b id="mzstatus">SEARCHING</b>
</div>
<hr style="border:0;border-top:1px solid #ffffff22;margin:8px 0">
<div class="mz-signal" style="background:#ffffff0b;text-align:center">
<div style="font-size:10px;color:#9ab">SIGNAL</div>
<b id="mzsignal" style="font-size:18px;color:#ffd166">SCANNING</b>
<div style="font-size:10px;margin-top:3px">SCORE: <span id="mzscore">--</span></div>
</div>
<div style="display:flex;justify-content:space-between;margin-top:8px">
<span style="color:#aab">HISTORY</span><b id="mzhistory">SEARCHING</b>
</div>
<div style="display:flex;justify-content:space-between;margin-top:5px">
<span style="color:#aab">LOCK</span><b id="mzlock">WAITING</b>
</div>
<hr style="border:0;border-top:1px solid #ffffff22;margin:8px 0">
<div style="display:flex;justify-content:space-between">
<span>W <b id="mzwins" style="color:#00e6a0">0</b></span>
<span>L <b id="mzloss" style="color:#ff6565">0</b></span>
<span>D <b id="mzdraw">0</b></span>
<span><b id="mzaccuracy">--</b></span>
</div>
<div id="mzmsg" style="font-size:10px;color:#aab;margin-top:7px">Searching historical candles...</div>
<button id="mzcopy" style="width:100%;margin-top:8px;background:#087f5b;color:white;border:0;border-radius:5px;padding:7px">COPY REPORT</button>
<div style="font-size:9px;color:#82949d;text-align:center;margin-top:6px">DRAG HEADER TO MOVE | READ ONLY</div>
</div>
<div id="mzrestore" style="display:none;text-align:center;padding:4px;cursor:pointer;color:#00e6a0">MIZAN LIVE ▲</div>
`;
document.body.appendChild(d);

let store=null;
let historyCandles=[];
let historyPath='';
let wins=0,losses=0,draws=0;
let pending=null;
let lockedMinute=null;
let lastTick='';
let scanTime=0;

function findStore(){
const root=document.querySelector('#graph');
if(!root)return null;
for(const el of [root,...root.querySelectorAll('*')]){
for(const k of Object.keys(el)){
if(k.startsWith('__reactFiber$')||k.startsWith('__reactInternalInstance$')){
for(let f=el[k];f;f=f.return){
for(let h=f.memoizedState;h;h=h.next){
const s=h.memoizedState?.[1]?.[0];
if(s&&typeof s.getState==='function')return s;
}
}
}
}
}
return null;
}

function number(v){
if(typeof v==='number'&&Number.isFinite(v))return v;
if(typeof v==='string'&&v.trim()!==''&&Number.isFinite(Number(v)))return Number(v);
return null;
}

function normalize(o){
if(!o||typeof o!=='object')return null;
const keys=Object.keys(o);
const get=names=>{
const k=keys.find(x=>names.includes(x.toLowerCase()));
return k===undefined?null:number(o[k]);
};
const open=get(['open','o']);
const high=get(['high','h']);
const low=get(['low','l']);
const close=get(['close','c']);
if(open===null||high===null||low===null||close===null)return null;
if(high<low||high<open||high<close||low>open||low>close)return null;
const time=get(['time','timestamp','t','date']);
return {open,high,low,close,time};
}

function findHistory(root){
let best=null;
let bestScore=-1;
let visited=new WeakSet();
let count=0;

function walk(obj,path,depth){
if(!obj||typeof obj!=='object'||depth>7||count>7000)return;
if(visited.has(obj))return;
visited.add(obj);
count++;

if(Array.isArray(obj)&&obj.length>=16){
const sample=obj.slice(-Math.min(obj.length,100));
const valid=sample.map(normalize).filter(Boolean);
if(valid.length>=16){
let score=valid.length;
const p=path.toLowerCase();
if(/candle|ohlc|history|series|bar|chart/.test(p))score+=500;
if(/quote|trade|order|user|balance/.test(p))score-=1000;
if(score>bestScore){
bestScore=score;
best=valid;
historyPath=path;
}
}
}
if(depth===7)return;
const keys=Object.keys(obj).slice(0,500);
for(const k of keys){
try{walk(obj[k],path+'.'+k,depth+1);}catch(e){}
}
}
walk(root,'state',0);
return best;
}

function scan(){
if(!store)store=findStore();
if(!store)return false;
try{
const state=store.getState();
if(!state)return false;
const result=findHistory(state);
if(result&&result.length>=16){
historyCandles=result;
return true;
}
}catch(e){}
return false;
}

function calculate(time){
if(historyCandles.length<16)return null;
const bars=historyCandles.slice(-16);
const current=bars[bars.length-1];
const five=bars[bars.length-6];
const fifteen=bars[0];
if(!current||!five||!fifteen)return null;

const body=current.close-current.open;
const m5=current.close-five.close;
const m15=current.close-fifteen.close;
const score=body*.35+m5*.25+m15*.40;
const range=Math.max(0,current.high-current.low);
const threshold=Math.max(range*.08,.000015);

let signal='NO SIGNAL';
if(score>threshold)signal='GREEN';
if(score< -threshold)signal='RED';

return {signal,score,threshold};
}

function stats(){
$('mzwins').textContent=wins;
$('mzloss').textContent=losses;
$('mzdraw').textContent=draws;
const total=wins+losses;
$('mzaccuracy').textContent=total?(wins/total*100).toFixed(1)+'%':'--';
}

function update(){
try{
if(!store)store=findStore();
if(!store){
$('mzstatus').textContent='STORE SEARCH';
$('mzmsg').textContent='Chart store not found';
return;
}
const q=store.getState()?.quotes?.quoteBySymbol?.[SYMBOL];
if(!q||q.price==null){
$('mzstatus').textContent='QUOTE WAIT';
return;
}
const price=Number(q.price);
const time=Number(q.time);
if(!Number.isFinite(price)||!Number.isFinite(time))return;

$('mzstatus').textContent='CONNECTED';
$('mzprice').textContent=price.toFixed(5);
const minute=Math.floor(time/60)*60;
const seconds=Math.max(0,60-(time-minute));
$('mztimer').textContent='00:'+String(seconds).padStart(2,'0');

const tickKey=time+':'+price;
if(tickKey!==lastTick)lastTick=tickKey;

if(Date.now()-scanTime>2000||historyCandles.length<16){
scanTime=Date.now();
scan();
}

$('mzhistory').textContent=historyCandles.length>=16?historyCandles.length+' BARS':'NOT FOUND';

if(historyCandles.length<16){
$('mzsignal').textContent='SCANNING';
$('mzmsg').textContent='Historical OHLC not found yet';
return;
}

$('mzmsg').textContent='Source: '+historyPath.slice(-38);

if(lockedMinute!==minute&&seconds<=15){
const result=calculate(time);
lockedMinute=minute;
if(result){
$('mzsignal').textContent=result.signal;
$('mzsignal').style.color=result.signal==='GREEN'?'#00e6a0':result.signal==='RED'?'#ff6565':'#ffd166';
$('mzscore').textContent=result.score.toFixed(8);
$('mzlock').textContent='LOCKED';
if(result.signal==='GREEN'||result.signal==='RED'){
pending={minute,signal:result.signal,score:result.score};
}
}else{
$('mzsignal').textContent='WAITING';
$('mzlock').textContent='INSUFFICIENT';
}
}

if(seconds>15&&lockedMinute!==minute){
const result=calculate(time);
$('mzsignal').textContent=result?result.signal:'SCANNING';
$('mzscore').textContent=result?result.score.toFixed(8):'--';
$('mzsignal').style.color=result&&result.signal==='GREEN'?'#00e6a0':result&&result.signal==='RED'?'#ff6565':'#ffd166';
$('mzlock').textContent='WAITING';
}

if(pending&&minute>pending.minute){
const last=historyCandles[historyCandles.length-1];
if(last){
const direction=last.close-last.open;
let result='DRAW';
if(direction>0)result=pending.signal==='GREEN'?'WIN':'LOSS';
if(direction<0)result=pending.signal==='RED'?'WIN':'LOSS';
if(result==='WIN')wins++;
if(result==='LOSS')losses++;
if(result==='DRAW')draws++;
pending=null;
stats();
}
}
}catch(e){
$('mzstatus').textContent='READ ERROR';
$('mzmsg').textContent=String(e).slice(0,70);
}
}

function copyReport(){
const report=[
'MIZAN LIVE M1 V3.0',
'ASSET: '+SYMBOL,
'CONNECTION: '+$('mzstatus').textContent,
'HISTORICAL BARS: '+historyCandles.length,
'HISTORY PATH: '+historyPath,
'SIGNAL: '+$('mzsignal').textContent,
'SCORE: '+$('mzscore').textContent,
'WIN: '+wins,
'LOSS: '+losses,
'DRAW: '+draws,
'ACCURACY: '+$('mzaccuracy').textContent
].join('\n');
const ta=document.createElement('textarea');
ta.value=report;
document.body.appendChild(ta);
ta.select();
try{
document.execCommand('copy');
$('mzcopy').textContent='COPIED';
}catch(e){$('mzcopy').textContent='COPY FAILED';}
ta.remove();
}

$('mzcopy').onclick=copyReport;

$('mzclose').onclick=()=>{
clearInterval(d._timer);
d.remove();
style.remove();
};

$('mzmin').onclick=()=>{
$('mzbody').style.display='none';
$('mzrestore').style.display='block';
};

$('mzrestore').onclick=()=>{
$('mzbody').style.display='block';
$('mzrestore').style.display='none';
};

let dragging=false,startX=0,startY=0,left=0,top=0;
const head=$('mzhead');

head.addEventListener('pointerdown',e=>{
if(e.target.closest('button'))return;
dragging=true;
startX=e.clientX;
startY=e.clientY;
const r=d.getBoundingClientRect();
left=r.left;
top=r.top;
head.setPointerCapture(e.pointerId);
});

head.addEventListener('pointermove',e=>{
if(!dragging)return;
const x=Math.max(0,Math.min(innerWidth-d.offsetWidth,left+e.clientX-startX));
const y=Math.max(0,Math.min(innerHeight-45,top+e.clientY-startY));
d.style.left=x+'px';
d.style.top=y+'px';
});

head.addEventListener('pointerup',()=>dragging=false);
head.addEventListener('pointercancel',()=>dragging=false);

update();
d._timer=setInterval(()=>{
if(!d.isConnected){
clearInterval(d._timer);
style.remove();
return;
}
update();
},500);

})();
