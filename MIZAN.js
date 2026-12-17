(function(){
'use strict';

const ID='mizan-live-remote';
const old=document.getElementById(ID);
if(old){old.remove();return;}

const SYMBOL='EURNZD_otc';
const VERSION='2.0';
const $id=id=>document.getElementById(id);

const d=document.createElement('div');
d.id=ID;
d.style='position:fixed;top:48px;left:7px;width:265px;max-width:calc(100vw - 24px);background:#101820;color:#fff;padding:11px;border:2px solid #00d68f;border-radius:10px;z-index:2147483647;font:13px Arial;box-shadow:0 4px 20px #000;box-sizing:border-box';
d.innerHTML=`
<div style="display:flex;justify-content:space-between;align-items:center">
<b style="color:#00e6a0">MIZAN LIVE M1 v${VERSION}</b>
<button id="mzclose" style="background:#e44;color:white;border:0;border-radius:4px;padding:5px 8px">CLOSE</button>
</div>
<hr>
<div>ASSET: <b>${SYMBOL}</b></div>
<div>PRICE: <b id="mzprice">--</b></div>
<div>COUNTDOWN: <b id="mztimer">--</b></div>
<div>CONNECTION: <b id="mzstatus">SEARCHING</b></div>
<hr>
<div>SIGNAL: <b id="mzsignal" style="font-size:19px;color:#ffd166">WAITING</b></div>
<div>SCORE: <b id="mzscore">--</b></div>
<div>LOCK: <b id="mzlock">WAITING</b></div>
<div>DATA: <b id="mzdata">0 / 15 MIN</b></div>
<hr>
<div style="display:flex;justify-content:space-between">
<span>WIN: <b id="mzwins" style="color:#00e6a0">0</b></span>
<span>LOSS: <b id="mzloss" style="color:#ff6565">0</b></span>
<span>DRAW: <b id="mzdraw">0</b></span>
</div>
<div>ACCURACY: <b id="mzaccuracy">--</b></div>
<div id="mzhistory" style="max-height:100px;overflow:auto;font-size:11px;margin-top:7px;color:#ccc">No results</div>
<button id="mzcopy" style="width:100%;margin-top:8px;background:#087f5b;color:white;border:0;padding:7px;border-radius:5px">COPY REPORT</button>
<div style="font-size:10px;color:#aaa;margin-top:7px">V13 FORMULA | READ ONLY</div>`;
document.body.appendChild(d);

const $=id=>$id(id);
let store=null;
let ticks=[];
let candles={};
let currentMinute=null;
let lockedMinute=null;
let lockedSignal='WAITING';
let lockedScore=0;
let pending=null;
let wins=0,losses=0,draws=0;
let results=[];
let lastQuoteKey='';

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

function getCandle(minute){
if(!candles[minute])candles[minute]={minute,open:null,high:-Infinity,low:Infinity,close:null};
return candles[minute];
}

function addTick(time,price){
if(!Number.isFinite(time)||!Number.isFinite(price)||price<=0)return;
const minute=Math.floor(time/60)*60;
const c=getCandle(minute);
if(c.open===null)c.open=price;
c.high=Math.max(c.high,price);
c.low=Math.min(c.low,price);
c.close=price;
ticks.push({time,price});
const cutoff=time-21*60;
ticks=ticks.filter(t=>t.time>=cutoff);
for(const key of Object.keys(candles)){
if(Number(key)<Math.floor(cutoff/60)*60-60)delete candles[key];
}
}

function priceAt(target){
let best=null,diff=Infinity;
for(const t of ticks){
const delta=Math.abs(t.time-target);
if(delta<diff){diff=delta;best=t;}
}
return best&&diff<=90?best.price:null;
}

function calcSignal(minute,now){
const c=candles[minute];
if(!c||c.open===null||c.close===null)return null;
const p5=priceAt(now-300);
const p15=priceAt(now-900);
if(p5===null||p15===null)return null;

const body=c.close-c.open;
const m5=c.close-p5;
const m15=c.close-p15;
const score=body*0.35+m5*0.25+m15*0.40;
const range=Math.max(c.high-c.low,0);
const threshold=Math.max(range*0.08,0.000015);

let signal='NO SIGNAL';
if(score>threshold)signal='GREEN';
else if(score< -threshold)signal='RED';

return {signal,score,threshold,body,m5,m15};
}

function validatePending(c){
if(!pending||!c||c.open===null||c.close===null)return;
const delta=c.close-c.open;
let result='DRAW';
if(delta>0)result=pending.signal==='GREEN'?'WIN':'LOSS';
if(delta<0)result=pending.signal==='RED'?'WIN':'LOSS';

if(result==='WIN')wins++;
else if(result==='LOSS')losses++;
else draws++;

results.unshift({
minute:pending.minute,
signal:pending.signal,
result,
score:pending.score
});
results=results.slice(0,12);
pending=null;
renderStats();
}

function renderStats(){
$('mzwins').textContent=wins;
$('mzloss').textContent=losses;
$('mzdraw').textContent=draws;
const total=wins+losses;
$('mzaccuracy').textContent=total?((wins/total)*100).toFixed(2)+'%':'--';
$('mzhistory').innerHTML=results.length?results.map(r=>
'<div style="padding:3px;border-bottom:1px solid #344">'+
new Date(r.minute*1000).toLocaleTimeString()+' | '+r.signal+' | '+
'<b style="color:'+(r.result==='WIN'?'#00e6a0':r.result==='LOSS'?'#ff6565':'#ffd166')+'">'+r.result+'</b></div>'
).join(''):'No results';
}

function update(){
try{
if(!store)store=findStore();
if(!store){
$('mzstatus').textContent='SEARCHING STORE';
return;
}
const q=store.getState()?.quotes?.quoteBySymbol?.[SYMBOL];
if(!q||q.price==null){
$('mzstatus').textContent='QUOTE WAITING';
return;
}
const price=Number(q.price);
const time=Number(q.time);
if(!Number.isFinite(price)||!Number.isFinite(time))return;

const key=time+':'+price;
if(key!==lastQuoteKey){
lastQuoteKey=key;
addTick(time,price);
}

$('mzprice').textContent=price.toFixed(5);
$('mzstatus').textContent='CONNECTED';

const minute=Math.floor(time/60)*60;
const seconds=Math.max(0,60-(time-minute));
$('mztimer').textContent='00:'+String(seconds).padStart(2,'0');
$('mzdata').textContent=Math.min(15,Math.floor((time-ticks[0].time)/60))+' / 15 MIN';

if(currentMinute===null)currentMinute=minute;

if(minute!==currentMinute){
const previous=candles[currentMinute];
if(previous)validatePending(previous);
currentMinute=minute;
lockedMinute=null;
lockedSignal='WAITING';
lockedScore=0;
$('mzsignal').textContent='WAITING';
$('mzsignal').style.color='#ffd166';
$('mzlock').textContent='WAITING';
}

if(seconds<=15&&lockedMinute!==minute){
lockedMinute=minute;
const prediction=calcSignal(minute,time);
if(!prediction){
lockedSignal='WARMING UP';
$('mzsignal').textContent='WARMING UP';
$('mzscore').textContent='--';
$('mzlock').textContent='INSUFFICIENT DATA';
}else{
lockedSignal=prediction.signal;
lockedScore=prediction.score;
$('mzsignal').textContent=prediction.signal;
$('mzsignal').style.color=prediction.signal==='GREEN'?'#00e6a0':prediction.signal==='RED'?'#ff6565':'#ffd166';
$('mzscore').textContent=prediction.score.toFixed(8);
$('mzlock').textContent='LOCKED';
if(prediction.signal==='GREEN'||prediction.signal==='RED'){
pending={minute,signal:prediction.signal,score:prediction.score};
}
}
}
}catch(e){
$('mzstatus').textContent='READ ERROR';
}
}

function copyReport(){
const total=wins+losses;
const report=[
'MIZAN LIVE M1 v'+VERSION,
'ASSET: '+SYMBOL,
'WINS: '+wins,
'LOSSES: '+losses,
'DRAWS: '+draws,
'ACCURACY: '+(total?(wins/total*100).toFixed(2)+'%':'--'),
'RESULTS:',
...results.map(r=>new Date(r.minute*1000).toISOString()+' '+r.signal+' '+r.result+' SCORE '+r.score)
].join('\n');
if(navigator.clipboard&&navigator.clipboard.writeText){
navigator.clipboard.writeText(report).then(()=>{$('mzcopy').textContent='COPIED';}).catch(()=>{$('mzcopy').textContent='COPY FAILED';});
}else{
const ta=document.createElement('textarea');
ta.value=report;
document.body.appendChild(ta);
ta.select();
try{document.execCommand('copy');$('mzcopy').textContent='COPIED';}
catch(e){$('mzcopy').textContent='COPY FAILED';}
ta.remove();
}
}

$('mzcopy').onclick=copyReport;
$('mzclose').onclick=()=>{clearInterval(d._timer);d.remove();};
update();
d._timer=setInterval(()=>{
if(!d.isConnected){clearInterval(d._timer);return;}
update();
},500);

})();
