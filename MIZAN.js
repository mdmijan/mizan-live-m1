javascript:(()=>{
'use strict';

const ID='mizan-server-v154';
document.getElementById(ID)?.remove();

const VERSION='1.5.4';
const PREFIX='MIZAN_SERVER_V154_';
const LIVE_KEY=PREFIX+'LIVE';
const GLOBAL_KEY=PREFIX+'GLOBAL';
const MAX_POINTS=30000;
const MAX_LOG=500;
const MODELS=['pattern2','pattern3','momentum','alternate','regime'];

const S={
run:true,pair:'UNKNOWN',store:null,unsubscribe:null,
points:[],candles:[],ticks:[],logs:[],
price:null,quoteTime:null,lastQuoteKey:'',
activeMinute:null,lastPredictionTarget:null,
prediction:null,status:'SEARCHING',
scanCount:0,updateCount:0,lastUpdate:0,
ws:0,msg:0,fetch:0,xhr:0,
live:null,global:null,profiles:{},
historyCount:0,error:'',drag:null
};

const $=(id)=>panel.querySelector('#'+id);
const now=()=>Date.now();
const iso=()=>new Date().toISOString();
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const pct=n=>Number.isFinite(n)?n.toFixed(2)+'%':'--';

function log(type,data){
S.logs.push({time:iso(),type,data});
if(S.logs.length>MAX_LOG)S.logs.shift();
}

function load(key,fallback){
try{
const x=JSON.parse(localStorage.getItem(key)||'null');
return x&&typeof x==='object'?x:fallback;
}catch(e){return fallback;}
}

function save(key,value){
try{localStorage.setItem(key,JSON.stringify(value));}catch(e){}
}

function blankLive(){
return {
started:iso(),win:0,loss:0,draw:0,
pending:[],settled:[],pairs:{},
streak:0,maxWin:0,maxLoss:0,lastResult:null
};
}

function blankGlobal(){
return {correct:0,wrong:0,samples:[],models:{}};
}

function blankProfile(pair){
return {
pair,seeded:false,lastClosed:null,
correct:0,wrong:0,samples:[],models:{}
};
}

function profile(){
const key=S.pair;
if(!S.profiles[key]){
const p=load(PREFIX+'PAIR_'+encodeURIComponent(key),blankProfile(key));
if(!Array.isArray(p.samples))p.samples=[];
if(!p.models)p.models={};
S.profiles[key]=p;
}
return S.profiles[key];
}

function saveProfile(p){
save(PREFIX+'PAIR_'+encodeURIComponent(p.pair),p);
save(GLOBAL_KEY,S.global);
save(LIVE_KEY,S.live);
}

function pairLive(pair){
if(!S.live.pairs[pair]){
S.live.pairs[pair]={win:0,loss:0,draw:0,pending:0,streak:0};
}
return S.live.pairs[pair];
}

function winRate(x){
const n=(x.win||0)+(x.loss||0);
return n?x.win/n*100:null;
}

function getTime(v){
let n=Number(v);
if(!Number.isFinite(n))return null;
if(n>1e12)n/=1000;
return n;
}

function normalizePoint(p){
if(Array.isArray(p)){
const t=getTime(p[0]),v=Number(p[1]);
return t!==null&&Number.isFinite(v)?{t,v}:null;
}
if(!p||typeof p!=='object')return null;
const t=getTime(p.time??p.timestamp??p.date??p.x);
const v=Number(p.value??p.price??p.close??p.y);
return t!==null&&Number.isFinite(v)?{t,v}:null;
}

function findStore(){
const root=document.querySelector('#graph');
if(!root)return null;
const nodes=[root,...root.querySelectorAll('*')];
for(const el of nodes){
for(const k of Object.keys(el)){
if(!k.startsWith('__react'))continue;
let f=el[k];
for(let depth=0;f&&depth<100;depth++,f=f.return){
const props=f.memoizedProps;
if(props?.symbol)S.pair=String(props.symbol);
let h=f.memoizedState;
for(let j=0;h&&j<100;j++,h=h.next){
const v=h.memoizedState;
if(v&&typeof v.getState==='function')return v;
if(Array.isArray(v)){
for(const x of v){
if(x&&typeof x.getState==='function')return x;
}
}
}
}
}
}
return null;
}

function readChart(){
let store=S.store;
try{
if(!store||typeof store.getState!=='function'){
store=findStore();
if(store){
S.store=store;
S.status='STORE CONNECTED';
log('STORE FOUND','React store detected');
}
}
if(!store)return null;
const st=store.getState();
const graph=st?.chartSettings?.chartById?.graph;
if(!graph)return null;
if(graph.symbol)S.pair=String(graph.symbol);
const quote=st?.quotes?.quoteBySymbol?.[S.pair]||null;
return {graph,quote,state:st};
}catch(e){
S.error=String(e);
S.store=null;
return null;
}
}

function buildCandles(graph,quote){
const raw=[];
const sources=[
graph?.plot?.initialPoints,
graph?.initialPoints,
graph?.historyPoints
];
for(const src of sources){
if(!Array.isArray(src))continue;
for(const p of src){
const z=normalizePoint(p);
if(z)raw.push(z);
}
}
if(quote){
const t=getTime(quote.time);
const v=Number(quote.price);
if(t!==null&&Number.isFinite(v))raw.push({t,v});
}
const map=new Map();
for(const p of raw){
map.set(Math.round(p.t*1000)+'_'+p.v,p);
}
const points=[...map.values()].sort((a,b)=>a.t-b.t);
if(points.length>MAX_POINTS)points.splice(0,points.length-MAX_POINTS);
const candles=new Map();
for(const p of points){
const t=Math.floor(p.t/60)*60;
let c=candles.get(t);
if(!c)candles.set(t,{t,o:p.v,h:p.v,l:p.v,c:p.v,n:1});
else{
c.h=Math.max(c.h,p.v);
c.l=Math.min(c.l,p.v);
c.c=p.v;
c.n++;
}
}
const all=[...candles.values()].sort((a,b)=>a.t-b.t);
const qt=quote?getTime(quote.time):null;
const last=points.length?points[points.length-1].t:null;
const active=qt??last;
const minute=active===null?null:Math.floor(active/60)*60;
const closed=minute===null?[]:all.filter(c=>c.t<minute);
return {points,all,closed,activeMinute:minute};
}

function dir(c){
return c.c>c.o?'G':c.c<c.o?'R':'D';
}

function recordsOf(candles){
return candles.map((c,i)=>({
t:c.t,dir:dir(c),c,n:c.n,
reliable:c.n>=2,
gapBefore:i===0||c.t-candles[i-1].t>90||c.n<2
}));
}

function segment(records){
let start=0;
for(let i=records.length-1;i>=0;i--){
if(records[i].gapBefore){start=i;break;}
}
return records.slice(start);
}

function countPattern(seq,n){
const out={G:0,R:0};
if(seq.length<=n)return out;
const key=seq.slice(-n).join('');
const start=Math.max(n,seq.length-140);
for(let i=start;i<seq.length;i++){
if(seq.slice(i-n,i).join('')===key){
if(seq[i]==='G'||seq[i]==='R')out[seq[i]]++;
}
}
return out;
}

function predFromCounts(c){
const n=c.G+c.R;
if(!n)return null;
const g=(c.G+2)/(n+4);
const r=(c.R+2)/(n+4);
return {direction:g>=r?'G':'R',confidence:Math.max(g,r)*100,samples:n};
}

function majority(seq,n){
const a=seq.slice(-n).filter(x=>x==='G'||x==='R');
if(!a.length)return null;
const g=a.filter(x=>x==='G').length;
const r=a.length-g;
return {
direction:g>=r?'G':'R',
confidence:Math.max(g,r)/a.length*100,
samples:a.length
};
}

function modelPredictions(seq){
const out={};
const a=predFromCounts(countPattern(seq,2));
const b=predFromCounts(countPattern(seq,3));
if(a)out.pattern2=a;
if(b)out.pattern3=b;
const m=majority(seq,5);
if(m)out.momentum=m;
const recent=seq.slice(-9).filter(x=>x==='G'||x==='R');
if(recent.length>=5){
let changes=0;
for(let i=1;i<recent.length;i++){
if(recent[i]!==recent[i-1])changes++;
}
const alt=changes/(recent.length-1);
out.alternate={
direction:alt>=.7?(recent.at(-1)==='G'?'R':'G'):m?.direction||recent.at(-1),
confidence:50+Math.abs(alt-.5)*80,
samples:recent.length
};
}
const last=seq.slice(-20).filter(x=>x==='G'||x==='R');
if(last.length>=8){
const g=last.filter(x=>x==='G').length/last.length;
out.regime={
direction:g>=.5?'G':'R',
confidence:50+Math.abs(g-.5)*80,
samples:last.length
};
}
return out;
}

function ensemble(seq,p){
const models=modelPredictions(seq);
const names=Object.keys(models);
if(names.length<2)return null;
let g=0,r=0;
const votes=[];
for(const name of names){
const m=models[name];
const st=p.models[name]||{correct:0,wrong:0};
const n=st.correct+st.wrong;
const reliability=n>=10?(st.correct+3)/(n+6):.5;
const weight=clamp(reliability,.3,.8)*clamp(.8+m.confidence/300,.8,1.1);
if(m.direction==='G')g+=weight;else r+=weight;
votes.push({name,direction:m.direction,weight});
}
const total=g+r;
return {
direction:g>=r?'G':'R',
agreement:total?Math.max(g,r)/total*100:50,
votes:votes.filter(x=>x.direction===(g>=r?'G':'R')).length,
modelCount:votes.length,models,pattern:seq.slice(-3).join('')
};
}

function addHistorical(p,pred,actual,time){
if(actual!=='G'&&actual!=='R')return;
const correct=pred.direction===actual;
p.samples.push({
raw:pred.agreement,correct,time,
direction:pred.direction,actual
});
if(p.samples.length>1800)p.samples.shift();
if(correct)p.correct++;else p.wrong++;
for(const name of Object.keys(pred.models||{})){
if(!p.models[name])p.models[name]={correct:0,wrong:0};
if(pred.models[name].direction===actual)p.models[name].correct++;
else p.models[name].wrong++;
}
S.global.samples.push({
raw:pred.agreement,correct,pair:p.pair,time
});
if(S.global.samples.length>1800)S.global.samples.shift();
if(correct)S.global.correct++;else S.global.wrong++;
for(const name of Object.keys(pred.models||{})){
if(!S.global.models[name])S.global.models[name]={correct:0,wrong:0};
if(pred.models[name].direction===actual)S.global.models[name].correct++;
else S.global.models[name].wrong++;
}
}

function calibrate(raw,p){
const a=p.samples.filter(x=>Math.abs(x.raw-raw)<=5);
if(a.length<20)return null;
const correct=a.filter(x=>x.correct).length;
return (correct+raw/100*10)/(a.length+10)*100;
}

function createLivePrediction(pair,pred,target){
const key=pair+'_'+target;
if(S.live.pending.some(x=>x.key===key)||
S.live.settled.some(x=>x.key===key))return;
S.live.pending.push({
key,pair,target,direction:pred.direction,
agreement:pred.agreement,
created:iso()
});
pairLive(pair).pending++;
log('LIVE PREDICTION',{
pair,target,direction:pred.direction,
agreement:pred.agreement
});
save(LIVE_KEY,S.live);
}

function settleLive(pair,time,actual){
const key=pair+'_'+time;
const i=S.live.pending.findIndex(x=>x.key===key);
if(i<0)return;
const pred=S.live.pending.splice(i,1)[0];
const pp=pairLive(pair);
pp.pending=Math.max(0,pp.pending-1);
let result='DRAW';
if(actual==='G'||actual==='R'){
if(pred.direction===actual){
result='WIN';
S.live.win++;
pp.win++;
S.live.streak=S.live.streak>=0?S.live.streak+1:1;
pp.streak=pp.streak>=0?pp.streak+1:1;
S.live.maxWin=Math.max(S.live.maxWin,S.live.streak);
}else{
result='LOSS';
S.live.loss++;
pp.loss++;
S.live.streak=S.live.streak<=0?S.live.streak-1:-1;
pp.streak=pp.streak<=0?pp.streak-1:-1;
S.live.maxLoss=Math.max(S.live.maxLoss,Math.abs(S.live.streak));
}
}else{
S.live.draw++;
pp.draw++;
S.live.streak=0;
pp.streak=0;
}
const item={
...pred,actual,result,settled:iso()
};
S.live.settled.push(item);
if(S.live.settled.length>500)S.live.settled.shift();
S.live.lastResult=item;
log('LIVE RESULT',item);
save(LIVE_KEY,S.live);
}

function analyze(records,active){
const p=profile();
const usable=segment(records);
const seq=usable.map(x=>x.dir);
if(seq.length<5||usable.some(x=>!x.reliable)){
S.prediction=null;
return;
}
const pred=ensemble(seq,p)||majority(seq,9);
if(!pred)return;
const raw=pred.agreement??pred.confidence;
const cal=calibrate(raw,p);
S.prediction={
direction:pred.direction,
agreement:+raw.toFixed(2),
calibrated:cal,
target:active,
votes:pred.votes??0,
modelCount:pred.modelCount??0,
pattern:pred.pattern??seq.slice(-3).join(''),
status:seq.length<60?'LOW DATA':
cal===null?'LOW CONFIDENCE':
cal>=80?'HIGH CONFIDENCE':
cal>=70?'MODERATE CONFIDENCE':'LOW CONFIDENCE'
};
if(active!==null&&active!==S.lastPredictionTarget){
S.lastPredictionTarget=active;
createLivePrediction(S.pair,S.prediction,active);
log('NEW PREDICTION',{
pair:S.pair,target:active,
direction:pred.direction,agreement:raw
});
}
}

function processClosed(records){
const p=profile();
if(!records.length)return;
if(p.lastClosed!==null&&records.at(-1).t<p.lastClosed){
S.status='HISTORY RESET DETECTED';
return;
}
if(!p.seeded){
if(records.length>=60){
p.lastClosed=records.at(-1).t;
p.seeded=true;
log('HISTORY READY',{pair:S.pair,candles:records.length});
saveProfile(p);
}
return;
}
const newer=records.filter(x=>p.lastClosed===null||x.t>p.lastClosed);
for(const item of newer){
settleLive(S.pair,item.t,item.dir);
const index=records.findIndex(x=>x.t===item.t);
const before=segment(records.slice(0,index));
if(before.length>=30&&before.every(x=>x.reliable)&&item.reliable){
const pred=ensemble(before.map(x=>x.dir),p);
if(pred)addHistorical(p,pred,item.dir,item.t);
}
p.lastClosed=item.t;
}
if(newer.length)saveProfile(p);
}

function addTick(q){
if(!q)return;
const t=getTime(q.time);
const price=Number(q.price);
if(t===null||!Number.isFinite(price))return;
const key=t+'_'+price;
if(key===S.lastQuoteKey)return;
S.lastQuoteKey=key;
S.price=price;
S.quoteTime=t;
S.ticks.push({t,price});
if(S.ticks.length>2000)S.ticks.shift();
S.updateCount++;
}

function scan(){
if(!S.run)return;
S.scanCount++;
try{
const data=readChart();
if(data){
const pair=S.pair;
if(pair!==S._lastPair){
S._lastPair=pair;
S.lastPredictionTarget=null;
S.activeMinute=null;
S.prediction=null;
log('PAIR CHANGE',pair);
}
addTick(data.quote);
const chart=buildCandles(data.graph,data.quote);
S.points=chart.points;
S.candles=chart.closed;
S.historyCount=chart.closed.length;
const records=recordsOf(chart.closed);
processClosed(records);
if(chart.activeMinute!==null){
if(chart.activeMinute!==S.activeMinute){
S.activeMinute=chart.activeMinute;
S.lastPredictionTarget=null;
}
analyze(records,chart.activeMinute);
}
S.status='DATA OK';
S.error='';
}else{
S.status='WAITING FOR STORE';
}
}catch(e){
S.error=String(e);
S.status='SCAN ERROR';
log('SCAN ERROR',S.error);
}
S.lastUpdate=now();
updateUI();
}

function updateUI(){
if(!panel.isConnected)return;
const p=S.prediction;
const pp=pairLive(S.pair);
const rate=winRate(S.live);
const pairRate=winRate(pp);
$('pair').textContent=S.pair;
$('status').textContent=S.status;
$('price').textContent=S.price??'--';
$('points').textContent=S.points.length;
$('candles').textContent=S.historyCount;
$('scans').textContent=S.scanCount;
$('updates').textContent=S.updateCount;
$('rate').textContent=rate===null?'--':pct(rate);
$('wins').textContent=S.live.win;
$('losses').textContent=S.live.loss;
$('draws').textContent=S.live.draw;
$('pending').textContent=S.live.pending.length;
$('streak').textContent=S.live.streak>0?'WIN '+S.live.streak:
S.live.streak<0?'LOSS '+Math.abs(S.live.streak):'0';
$('pairrate').textContent=pairRate===null?'--':pct(pairRate);
$('prediction').textContent=p?
(p.direction==='G'?'GREEN':'RED'):'WAITING';
$('confidence').textContent=p?p.agreement+'%':'--';
$('calibration').textContent=p&&p.calibrated!==null?p.calibrated.toFixed(2)+'%':'NOT READY';
$('confidenceStatus').textContent=p?p.status:'WAITING FOR DATA';
$('votes').textContent=p?p.votes+'/'+p.modelCount:'--';
$('target').textContent=p?.target?new Date(p.target*1000).toLocaleTimeString():'--';
$('pattern').textContent=p?.pattern||'--';
$('last').textContent=S.live.lastResult?
S.live.lastResult.result+' · '+S.live.lastResult.pair:'--';
$('error').textContent=S.error||'--';
$('updated').textContent=new Date(S.lastUpdate).toLocaleTimeString();
}

function report(){
return JSON.stringify({
app:'MIZAN SERVER V1.5.4',
time:iso(),pair:S.pair,status:S.status,
scanCount:S.scanCount,updateCount:S.updateCount,
price:S.price,historyPoints:S.points.length,
closedCandles:S.historyCount,
prediction:S.prediction,
live:S.live,
pairProfile:profile(),
global:S.global,
recentCandles:S.candles.slice(-200),
recentTicks:S.ticks.slice(-300),
logs:S.logs,error:S.error
},null,2);
}

const panel=document.createElement('div');
panel.id=ID;
panel.innerHTML=`
<div id="head">
<b>MIZAN SERVER <small>V1.5.4</small></b>
<span id="min">−</span><span id="close">×</span>
</div>
<div id="body">
<div class="line"><span>PAIR</span><b id="pair">--</b></div>
<div class="line"><span>DATA STATUS</span><b id="status">SEARCHING</b></div>
<div class="line"><span>PRICE</span><b id="price">--</b></div>
<div class="grid">
<div><small>HISTORY POINTS</small><b id="points">0</b></div>
<div><small>CLOSED M1</small><b id="candles">0</b></div>
<div><small>SCAN COUNT</small><b id="scans">0</b></div>
<div><small>LIVE UPDATES</small><b id="updates">0</b></div>
</div>
<div class="live">
<strong>LIVE WIN RATE</strong>
<div class="rate" id="rate">--</div>
<div class="grid">
<div><small>WIN</small><b id="wins">0</b></div>
<div><small>LOSS</small><b id="losses">0</b></div>
<div><small>DRAW</small><b id="draws">0</b></div>
<div><small>PENDING</small><b id="pending">0</b></div>
</div>
<div class="line"><span>LIVE STREAK</span><b id="streak">0</b></div>
<div class="line"><span>PAIR LIVE RATE</span><b id="pairrate">--</b></div>
<div class="line"><span>LAST RESULT</span><b id="last">--</b></div>
</div>
<div class="section">AI PREDICTION</div>
<div class="line"><span>PREDICTION</span><b id="prediction">WAITING</b></div>
<div class="line"><span>RAW AGREEMENT</span><b id="confidence">--</b></div>
<div class="line"><span>CALIBRATED</span><b id="calibration">--</b></div>
<div class="line"><span>CONFIDENCE STATUS</span><b id="confidenceStatus">--</b></div>
<div class="line"><span>MODEL VOTES</span><b id="votes">--</b></div>
<div class="line"><span>TARGET M1</span><b id="target">--</b></div>
<div class="line"><span>PATTERN</span><b id="pattern">--</b></div>
<div class="line"><span>LAST UPDATE</span><b id="updated">--</b></div>
<div class="line"><span>ERROR</span><b id="error">--</b></div>
<div class="buttons">
<button id="copy">COPY REPORT</button>
<button id="pause">PAUSE</button>
<button id="reset">RESET LIVE</button>
</div>
<div class="note">AUTO SCAN · LIVE LEARNING · READ ONLY</div>
</div>`;

const style=document.createElement('style');
style.textContent=`
#${ID}{
position:fixed;z-index:2147483647;top:60px;left:6px;
width:310px;max-width:94vw;max-height:78vh;overflow:auto;
background:rgba(9,18,30,.95);color:#e8f1ff;
border:1px solid #49647e;border-radius:12px;
box-shadow:0 5px 24px #0009;
font:12px Arial,sans-serif;backdrop-filter:blur(12px)
}
#${ID} #head{
position:sticky;top:0;display:flex;align-items:center;
height:36px;padding:0 10px;background:#1c3047;
touch-action:none;cursor:move
}
#${ID} #head b{flex:1;font-size:11px}
#${ID} #head small{color:#78e7b5}
#${ID} #head span{font-size:20px;padding:0 5px;cursor:pointer}
#${ID} #body{padding:9px}
#${ID} .line{display:flex;justify-content:space-between;gap:8px;
padding:5px 2px;border-bottom:1px solid #ffffff17}
#${ID} .line span,#${ID} small{color:#9fb2c8}
#${ID} .line b{text-align:right;color:#79e7b5;overflow-wrap:anywhere}
#${ID} .grid{display:grid;grid-template-columns:1fr 1fr;gap:5px;margin:7px 0}
#${ID} .grid div{background:#ffffff0c;border-radius:6px;padding:7px}
#${ID} small{display:block;font-size:9px}
#${ID} .grid b{display:block;font-size:16px;margin-top:3px;color:#e7f2ff}
#${ID} .live{border:1px solid #43866d;background:#20443855;
padding:8px;border-radius:8px;margin:8px 0}
#${ID} .live strong{font-size:10px;color:#80eabc}
#${ID} .rate{font-size:27px;font-weight:bold;color:#80ffc0;margin:5px 0}
#${ID} .section{font-weight:bold;color:#83b9ed;margin-top:10px}
#${ID} .buttons{display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-top:10px}
#${ID} button{background:#29445e;color:white;border:1px solid #57738e;
border-radius:6px;padding:9px 2px;font-size:10px}
#${ID} .note{text-align:center;font-size:9px;color:#90a5bb;margin-top:8px}
`;
document.head.appendChild(style);
document.body.appendChild(panel);

let minimized=false;
$('min').onclick=()=>{
minimized=!minimized;
$('body').style.display=minimized?'none':'block';
$('min').textContent=minimized?'+':'−';
};

function stop(){
S.run=false;
clearInterval(S.timer);
clearInterval(S.uiTimer);
try{if(typeof S.unsubscribe==='function')S.unsubscribe();}catch(e){}
panel.remove();
style.remove();
}
$('close').onclick=stop;

$('pause').onclick=()=>{
S.run=!S.run;
$('pause').textContent=S.run?'PAUSE':'RESUME';
if(S.run)scan();
};

$('reset').onclick=()=>{
if(!confirm('LIVE WIN RATE এবং Pending Reset করবেন?'))return;
S.live=blankLive();
S.lastPredictionTarget=null;
save(LIVE_KEY,S.live);
log('LIVE RESET','User reset');
updateUI();
};

$('copy').onclick=async()=>{
const text=report();
try{
await navigator.clipboard.writeText(text);
$('copy').textContent='COPIED ✓';
}catch(e){
const ta=document.createElement('textarea');
ta.value=text;
panel.appendChild(ta);
ta.select();
document.execCommand('copy');
ta.remove();
$('copy').textContent='COPIED ✓';
}
setTimeout(()=>$('copy').textContent='COPY REPORT',1500);
};

$('head').addEventListener('pointerdown',e=>{
if(e.target.tagName==='SPAN')return;
S.drag={x:e.clientX-panel.offsetLeft,y:e.clientY-panel.offsetTop};
$('head').setPointerCapture(e.pointerId);
});
$('head').addEventListener('pointermove',e=>{
if(!S.drag)return;
panel.style.left=clamp(e.clientX-S.drag.x,0,innerWidth-panel.offsetWidth)+'px';
panel.style.top=clamp(e.clientY-S.drag.y,0,innerHeight-40)+'px';
});
$('head').addEventListener('pointerup',()=>S.drag=null);
$('head').addEventListener('pointercancel',()=>S.drag=null);

S.live=load(LIVE_KEY,blankLive());
S.global=load(GLOBAL_KEY,blankGlobal());
if(!Array.isArray(S.live.pending))S.live.pending=[];
if(!Array.isArray(S.live.settled))S.live.settled=[];
if(!S.live.pairs)S.live.pairs={};
if(!Array.isArray(S.global.samples))S.global.samples=[];
if(!S.global.models)S.global.models={};

log('START',{
version:VERSION,
method:'STORE + 1 SECOND POLLING',
liveLearning:true
});

scan();
S.timer=setInterval(scan,1000);
S.uiTimer=setInterval(updateUI,500);
updateUI();

})();
