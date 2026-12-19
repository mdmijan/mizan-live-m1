
(function(){
'use strict';
const ID='mizan-history-diagnostic';
document.getElementById(ID)?.remove();
const root=document.querySelector('#graph');
if(!root){alert('CHART NOT FOUND');return;}

const candidates=[];
const seen=new Set();
let foundStore=null;

function validPoint(p){
if(!p||typeof p!=='object')return false;
const t=Number(p.time??p.timestamp??p.t);
const v=Number(p.value??p.price??p.close??p.y);
return Number.isFinite(t)&&Number.isFinite(v);
}

function addCandidate(name,arr){
if(!Array.isArray(arr)||seen.has(arr))return;
seen.add(arr);
const valid=arr.filter(validPoint);
if(valid.length)candidates.push({name,array:arr,valid});
}

for(const el of [root,...root.querySelectorAll('*')]){
for(const key of Object.keys(el)){
if(!key.startsWith('__reactFiber$')&&!key.startsWith('__reactInternalInstance$'))continue;
for(let f=el[key];f;f=f.return){
const p=f.memoizedProps;
if(p&&typeof p==='object'){
for(const [k,v] of Object.entries(p)){
if(Array.isArray(v)&&/history|candle|point|tick|quote|data/i.test(k))addCandidate(k,v);
}
if(typeof p.symbol==='string'&&Array.isArray(p.historyPoints))addCandidate(p.symbol+'.historyPoints',p.historyPoints);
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

let redux={available:false,symbols:[],quote:null,stateKeys:[]};
if(foundStore){
try{
const state=foundStore.getState();
redux.available=true;
redux.stateKeys=Object.keys(state||{});
const quotes=state?.quotes?.quoteBySymbol||{};
redux.symbols=Object.keys(quotes).slice(0,100);
}catch(e){}
}

candidates.sort((a,b)=>b.valid.length-a.valid.length);
const best=candidates[0];
if(!best){alert('NO USABLE HISTORY ARRAY FOUND');return;}

const points=best.valid.map(p=>{
let t=Number(p.time??p.timestamp??p.t);
if(t>1e12)t/=1000;
return{time:t,value:Number(p.value??p.price??p.close??p.y)};
}).filter(p=>p.time>0&&p.value>0).sort((a,b)=>a.time-b.time);

const unique=new Map();
for(const p of points)unique.set(p.time.toFixed(4)+'_'+p.value,p);

const data=[...unique.values()];
const buckets=new Map();
for(const p of data){
const minute=Math.floor(p.time/60)*60;
let c=buckets.get(minute);
if(!c)c={time:minute,open:p.value,high:p.value,low:p.value,close:p.value};
c.high=Math.max(c.high,p.value);
c.low=Math.min(c.low,p.value);
c.close=p.value;
buckets.set(minute,c);
}

const minutes=[...buckets.keys()].sort((a,b)=>a-b);
const nowMinute=Math.floor(Date.now()/60000)*60;
const closed=minutes.filter(t=>t<nowMinute);
let gaps=0,maxGap=0;
for(let i=1;i<minutes.length;i++){
const gap=Math.round((minutes[i]-minutes[i-1])/60)-1;
if(gap>0){gaps+=gap;maxGap=Math.max(maxGap,gap);}
}

const first=data[0]?.time||0;
const last=data[data.length-1]?.time||0;
const span=first&&last?(last-first)/60:0;
const hours=span/60;
const days=hours/24;

const report={
diagnostic:'MIZAN HISTORY DIAGNOSTIC',
version:'1.0',
time:new Date().toISOString(),
chartFound:!!root,
bestSource:best.name,
sourceArrayLength:best.array.length,
validPoints:points.length,
uniquePoints:data.length,
duplicatePoints:points.length-data.length,
minuteBuckets:minutes.length,
closedM1Buckets:closed.length,
historyMinutes:Math.round(span),
historyHours:Number(hours.toFixed(2)),
historyDays:Number(days.toFixed(2)),
firstPoint:first?new Date(first*1000).toISOString():null,
lastPoint:last?new Date(last*1000).toISOString():null,
firstMinute:minutes[0]?new Date(minutes[0]*1000).toISOString():null,
lastMinute:minutes.length?new Date(minutes[minutes.length-1]*1000).toISOString():null,
missingMinuteGaps:gaps,
largestGapMinutes:maxGap,
otherSources:candidates.map(x=>({name:x.name,arrayLength:x.array.length,validPoints:x.valid.length})),
reduxStoreFound:redux.available,
reduxStateKeys:redux.stateKeys,
availableSymbols:redux.symbols,
note:'Loaded chart history only. This does not prove the broker server maximum.'
};

const panel=document.createElement('div');
panel.id=ID;
panel.style.cssText='position:fixed;z-index:2147483647;top:70px;left:8px;width:270px;max-width:calc(100vw - 16px);max-height:78vh;overflow:auto;background:#101d30;color:#fff;border:1px solid #3284a8;border-radius:9px;padding:9px;font:11px Arial;box-shadow:0 5px 20px #000b;';
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
panel.innerHTML=`
<div style="display:flex;justify-content:space-between;align-items:center;background:#176b91;padding:7px;border-radius:5px">
<b>MIZAN HISTORY DIAGNOSTIC</b>
<button id="mhd-close" style="background:#ffffff30;color:white;border:0;padding:4px 8px">×</button>
</div>
<div style="margin-top:8px;line-height:1.8">
<div>BEST SOURCE: <b>${esc(best.name)}</b></div>
<div>RAW ARRAY: <b>${best.array.length}</b></div>
<div>VALID POINTS: <b>${points.length}</b></div>
<div>UNIQUE POINTS: <b>${data.length}</b></div>
<div>MINUTE BUCKETS: <b>${minutes.length}</b></div>
<div>CLOSED M1: <b style="color:#00e6a0">${closed.length}</b></div>
<div>HISTORY: <b>${hours.toFixed(2)} hours / ${days.toFixed(2)} days</b></div>
<div>GAP MINUTES: <b>${gaps}</b></div>
<div>MAX GAP: <b>${maxGap}</b></div>
<div>REDUX STORE: <b>${redux.available?'FOUND':'NOT FOUND'}</b></div>
</div>
<div style="margin-top:7px;color:#9fdcff">FIRST POINT</div>
<div style="overflow-wrap:anywhere">${esc(report.firstPoint)}</div>
<div style="margin-top:5px;color:#9fdcff">LAST POINT</div>
<div style="overflow-wrap:anywhere">${esc(report.lastPoint)}</div>
<div style="margin-top:8px;color:#9fdcff">OTHER SOURCES</div>
<div>${candidates.map(x=>esc(x.name)+': '+x.valid.length).join('<br>')}</div>
<div style="display:flex;gap:5px;margin-top:10px">
<button id="mhd-copy" style="flex:1;background:#167c9e;color:white;border:0;padding:8px">COPY REPORT</button>
<button id="mhd-refresh" style="flex:1;background:#285779;color:white;border:0;padding:8px">REFRESH</button>
</div>
</div>`;
document.body.appendChild(panel);

document.getElementById('mhd-close').onclick=()=>panel.remove();
document.getElementById('mhd-refresh').onclick=()=>location.reload();
document.getElementById('mhd-copy').onclick=async()=>{
const btn=document.getElementById('mhd-copy');
const txt=JSON.stringify(report,null,2);
try{
await navigator.clipboard.writeText(txt);
btn.textContent='COPIED';
}catch(e){
const ta=document.createElement('textarea');
ta.value=txt;document.body.appendChild(ta);ta.select();
document.execCommand('copy');ta.remove();
btn.textContent='COPIED';
}
};
window.MIZAN_HISTORY_REPORT=report;
})();
