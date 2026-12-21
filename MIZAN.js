javascript:(()=>{
'use strict';
const ID='mizan-algorithm-observer-v2';
document.getElementById(ID)?.remove();
const KEY='MIZAN_ALGO_OBSERVER_V2_';
const MAX=5000;
let S=null,sym='',lastSym='',ticks=[],lastTick='',lastMinute=0,db={},pending=null,drag=null;
try{db=JSON.parse(localStorage.getItem(KEY+'DB')||'{}')}catch(e){db={}}
const d=document.createElement('div');
d.id=ID;
d.style.cssText='position:fixed;top:8px;left:5px;width:min(350px,94vw);max-height:82vh;overflow:auto;z-index:2147483647;background:rgba(8,13,20,.94);color:#e8f2ff;border:1px solid #19d7a2;border-radius:9px;font:11px monospace;box-shadow:0 4px 20px #0009;touch-action:pan-y';
d.innerHTML='<div id="maHead" style="padding:9px;background:#14252c;touch-action:none"><b style="color:#29e8b0">MIZAN ALGORITHM OBSERVER V2</b><button id="maClose" style="float:right;background:#713;color:white;border:0;border-radius:4px">×</button></div><div style="padding:9px"><div id="maStatus">CONNECTING...</div><hr style="border-color:#345"><div id="maData">DATA: --</div><div id="maPattern" style="margin-top:6px">PATTERN: --</div><div id="maPrediction" style="margin-top:8px;color:#ffdf70;font-size:15px">PREDICTION: WAIT</div><div id="maConfidence" style="margin-top:5px">CONFIDENCE: --</div><div id="maLearning" style="margin-top:7px">LEARNING: --</div><div id="maStats" style="margin-top:7px">RESULTS: --</div><hr style="border-color:#345"><div style="display:flex;gap:5px;flex-wrap:wrap"><button id="maCopy">COPY REPORT</button><button id="maReset">RESET PAIR</button><button id="maAll">RESET ALL</button></div><div id="maFoot" style="margin-top:7px;color:#91a4b5">Read-only observer · No trading</div></div>';
document.body.append(d);
const $=id=>document.getElementById(id);
const style='background:#263b43;color:#fff;border:1px solid #587;border-radius:4px;padding:5px;font:10px monospace';
['maCopy','maReset','maAll'].forEach(id=>$(id).style.cssText=style);
$('maClose').onclick=()=>{clearInterval(timer);d.remove()};
$('maHead').addEventListener('pointerdown',e=>{if(e.target.id==='maClose')return;drag={x:e.clientX-d.offsetLeft,y:e.clientY-d.offsetTop};$('maHead').setPointerCapture(e.pointerId)});
$('maHead').addEventListener('pointermove',e=>{if(drag){d.style.left=Math.max(0,e.clientX-drag.x)+'px';d.style.top=Math.max(0,e.clientY-drag.y)+'px'}});
$('maHead').addEventListener('pointerup',()=>drag=null);
$('maHead').addEventListener('pointercancel',()=>drag=null);

function save(){try{localStorage.setItem(KEY+'DB',JSON.stringify(db))}catch(e){}}
function fs(){
let r=document.querySelector('#graph');
if(!r)return null;
for(let e of[r,...r.querySelectorAll('*')]){
for(let k of Object.keys(e)){
if(!k.startsWith('__react'))continue;
for(let f=e[k];f;f=f.return){
if(f.memoizedProps?.symbol)sym=f.memoizedProps.symbol;
for(let h=f.memoizedState;h;h=h.next){
let v=h.memoizedState,s=v&&v[1]&&v[1][0];
if(s&&s.getState)return s;
if(v&&v.getState)return v;
}
}
}
}
return null;
}
function addPoints(arr,out){
if(!Array.isArray(arr))return;
for(let p of arr){
if(!p)continue;
let t=+(p.time??p.timestamp),v=+(p.value??p.price);
if(!isFinite(t+v)||v<=0)continue;
if(t>1e11)t/=1000;
out.push({time:t,value:v});
}
}
function getData(){
let out=[];
try{
let st=S.getState();
let g=st?.chartSettings?.chartById?.graph;
if(!g)return null;
let pair=g.symbol||sym||'UNKNOWN';
let q=st?.quotes?.quoteBySymbol?.[pair];
let roots=[g.historyPoints,g.initialPoints];
for(let e of[document.querySelector('#graph'),...document.querySelectorAll('#graph *')]){
if(!e)continue;
for(let k of Object.keys(e)){
if(!k.startsWith('__react'))continue;
for(let f=e[k];f;f=f.return){
let p=f.stateNode?.plot;
if(p?.initialPoints)roots.push(p.initialPoints);
if(f.memoizedProps?.historyPoints)roots.push(f.memoizedProps.historyPoints);
}
}
}
roots.forEach(a=>addPoints(a,out));
if(q){
let t=+q.time,v=+q.price;
if(t>1e11)t/=1000;
if(isFinite(t+v)&&v>0)out.push({time:t,value:v});
}
return{pair,points:out};
}catch(e){return null}
}
function candles(points){
let m=new Map(),seen=new Set();
points.sort((a,b)=>a.time-b.time);
for(let p of points){
let k=p.time+'_'+p.value;
if(seen.has(k))continue;
seen.add(k);
let tm=Math.floor(p.time/60)*60;
let c=m.get(tm);
if(!c){c={time:tm,o:p.value,h:p.value,l:p.value,c:p.value,n:0};m.set(tm,c)}
c.h=Math.max(c.h,p.value);
c.l=Math.min(c.l,p.value);
c.c=p.value;
c.n++;
}
return [...m.values()].sort((a,b)=>a.time-b.time);
}
function color(c){return c.c>=c.o?'G':'R'}
function feature(a){
if(a.length<5)return null;
let z=a.slice(-5),colors=z.map(color).join('');
let last=z.at(-1),prev=z.at(-2);
let range=z.reduce((s,c)=>s+c.h-c.l,0)/5||1;
let body=Math.abs(last.c-last.o)/((last.h-last.l)||range);
let move=(last.c-z[0].c)/range;
let streak=1;
for(let i=z.length-2;i>=0;i--){if(color(z[i])===color(last))streak++;else break}
let activity=z.reduce((s,c)=>s+c.n,0)/5;
let vol=activity<5?'L':activity<20?'M':'H';
let momentum=move>.35?'U':move<-.35?'D':'N';
let bodyBand=body>.65?'B':body<.25?'S':'M';
let alternation=/^(GRGRG|RGRGR)$/.test(colors)?'ALT':'OTHER';
return{key:colors+'_'+momentum+'_'+bodyBand+'_'+vol+'_'+(streak>=3?'STREAK':'NORMAL'),colors,momentum,bodyBand,vol,alternation,streak};
}
function model(f){
let item=db[f.key]||{up:0,down:0,n:0};
let total=item.up+item.down;
let learned=total>=3?(item.up-item.down)/total:0;
let h=0;
if(f.alternation==='ALT')h=colorDirection(f.colors)==='G'?-0.35:0.35;
if(f.streak>=3)h+=f.momentum==='U'?-0.15:f.momentum==='D'?0.15:0;
if(f.momentum==='U')h+=0.15;
if(f.momentum==='D')h-=0.15;
let score=learned*.75+h*.25;
let direction=score>.12?'UP':score<-.12?'DOWN':'WAIT';
let confidence=Math.round(50+Math.min(45,Math.abs(score)*45));
return{direction,confidence,learned,total,score};
}
function colorDirection(s){return s.endsWith('G')?'G':'R'}
function train(target){
if(!pending||target.time!==pending.target)return;
let result=color(target)==='G'?'UP':'DOWN';
let p=pending;
let item=db[p.key]||(db[p.key]={up:0,down:0,n:0});
if(p.direction!=='WAIT'){
if(result==='UP')item.up++;
else item.down++;
item.n++;
}
let total=item.up+item.down;
if(total>MAX){item.up=Math.round(item.up*.8);item.down=Math.round(item.down*.8)}
db[p.key]=item;
let st=stats();
st.n++;
if(p.direction!=='WAIT'){
if(p.direction===result)st.w++;
else st.l++;
}
db['_stats']=st;
pending=null;
save();
}
function stats(){return db['_stats']||{n:0,w:0,l:0}}
function report(pair,list,f,pred){
let s=stats(),total=s.w+s.l;
return{
app:'MIZAN ALGORITHM OBSERVER V2',
time:new Date().toISOString(),
pair,
candles:list.length,
ticks:list.reduce((a,c)=>a+c.n,0),
pattern:f,
prediction:pred,
learning:db,
results:{resolved:s.n,wins:s.w,losses:s.l,accuracy:total?+(s.w/total*100).toFixed(2):0}
};
}
function update(){
if(!S)S=fs();
if(!S){$('maStatus').textContent='NO REACT STORE';return}
let data=getData();
if(!data||!data.points.length){$('maStatus').textContent='NO HISTORY DATA';return}
let pair=data.pair;
if(pair!==lastSym){
lastSym=pair;
ticks=[];
lastTick='';
pending=null;
}
let list=candles(data.points);
if(list.length<7){$('maStatus').textContent='COLLECTING HISTORY';return}
let current=list.at(-1);
let currentMinute=current.time;
if(lastMinute&&currentMinute>lastMinute){
let completed=list.find(c=>c.time===lastMinute);
if(completed)train(completed);
}
lastMinute=currentMinute;
let closed=list.slice(0,-1);
let f=feature(closed);
if(!f){$('maStatus').textContent='LEARNING DATA';return}
let pred=model(f);
if(!pending||pending.target!==currentMinute){
pending={target:currentMinute,key:f.key,direction:pred.direction};
}
let s=stats(),total=s.w+s.l;
$('maStatus').textContent='CONNECTED | '+pair;
$('maData').textContent='HISTORY: '+list.length+' CANDLES | TICKS: '+list.reduce((a,c)=>a+c.n,0);
$('maPattern').textContent='PATTERN: '+f.colors+' | MOMENTUM: '+f.momentum+' | '+f.alternation+' | '+f.vol+' ACTIVITY';
$('maPrediction').textContent='NEXT CANDLE: '+pred.direction+' | '+pred.confidence+'%';
$('maPrediction').style.color=pred.direction==='UP'?'#50f5a2':pred.direction==='DOWN'?'#ffcf56':'#fff';
$('maConfidence').textContent='MATCHED PATTERN: '+pred.total+' TIMES | LEARNED EDGE: '+(pred.learned*100).toFixed(1)+'%';
$('maLearning').textContent='PATTERN DATABASE: '+Object.keys(db).filter(k=>k!=='_stats').length+' | TRAINED: '+s.n;
$('maStats').textContent='WINS: '+s.w+' | LOSSES: '+s.l+' | ACCURACY: '+(total?(s.w/total*100).toFixed(1):'0')+'%';
window.__MIZAN_ALGO_REPORT=report(pair,list,f,pred);
}
$('maCopy').onclick=async()=>{
let txt=JSON.stringify(window.__MIZAN_ALGO_REPORT||{error:'No report'},null,2);
try{await navigator.clipboard.writeText(txt);$('maFoot').textContent='REPORT COPIED'}
catch(e){
let t=document.createElement('textarea');t.value=txt;document.body.append(t);t.select();document.execCommand('copy');t.remove();$('maFoot').textContent='REPORT COPIED';
}
};
$('maReset').onclick=()=>{
delete db['_stats'];
Object.keys(db).forEach(k=>delete db[k]);
pending=null;save();$('maFoot').textContent='LEARNING DATABASE RESET';
};
$('maAll').onclick=()=>{
if(!confirm('সব Pair-এর Learning Database মুছবে?'))return;
db={};pending=null;save();$('maFoot').textContent='ALL LEARNING DATA RESET';
};
let timer=setInterval(update,1000);
update();
})();
