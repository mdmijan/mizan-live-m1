(function(){
'use strict';
const ID='mizan-live-remote';
const old=document.getElementById(ID);
if(old){old.remove();return;}
const d=document.createElement('div');
d.id=ID;
d.style='position:fixed;top:48px;left:7px;width:255px;background:#101820;color:white;padding:12px;border:2px solid #00d68f;border-radius:10px;z-index:2147483647;font:13px Arial;box-shadow:0 4px 20px #000';
d.innerHTML=`
<div style="display:flex;justify-content:space-between">
<b style="color:#00e6a0">MIZAN LIVE M1</b>
<button id="mzclose" style="background:#e44;color:white;border:0;padding:4px 8px">CLOSE</button>
</div>
<hr>
<div>ASSET: <b>EURNZD_otc</b></div>
<div>PRICE: <b id="mzprice">CONNECTING...</b></div>
<div>COUNTDOWN: <b id="mztimer">--</b></div>
<div>CONNECTION: <b id="mzstatus">SEARCHING</b></div>
<hr>
<div>SIGNAL: <b id="mzsignal" style="font-size:18px">WAITING</b></div>
<div>SCORE: <b id="mzscore">--</b></div>
<div style="font-size:10px;color:#aaa;margin-top:8px">REMOTE VERSION 1.0 | READ ONLY</div>`;
document.body.appendChild(d);
const $=id=>document.getElementById(id);
let store=null;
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
function update(){
try{
if(!store)store=findStore();
if(!store){$('mzstatus').textContent='SEARCHING STORE';return;}
const q=store.getState()?.quotes?.quoteBySymbol?.EURNZD_otc;
if(!q||q.price==null){$('mzstatus').textContent='QUOTE WAITING';return;}
$('mzprice').textContent=Number(q.price).toFixed(5);
$('mzstatus').textContent='CONNECTED';
$('mztimer').textContent='00:'+String(60-new Date().getSeconds()).padStart(2,'0');
}catch(e){$('mzstatus').textContent='READ ERROR';}
}
$('mzclose').onclick=()=>{clearInterval(d._timer);d.remove();};
update();
d._timer=setInterval(()=>{if(!d.isConnected){clearInterval(d._timer);return;}update();},500);
})();
