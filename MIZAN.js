(function(){
'use strict';
var old=document.getElementById('qhist'); if(old)old.remove();
var points=new Map(), scans=0, backscroll=0, lastOldest=null, symbol='UNKNOWN', targets=[];
function num(v){var n=Number(v);return isFinite(n)?n:NaN;}
function sec(t){return t>1e11?Math.floor(t/1000):Math.floor(t);}
function toPoints(raw){
 var items=[];
 try{
  if(!raw||typeof raw!=='object')return[];
  if(!Array.isArray(raw)){
   if(Array.isArray(raw.points))raw=raw.points;
   else if(Array.isArray(raw.data))raw=raw.data;
   else items=Object.keys(raw).map(function(k){var v=raw[k];return v&&typeof v==='object'?Object.assign({time:num(k)},v):{time:num(k),value:v};});
  }
  if(Array.isArray(raw))items=raw;
 }catch(e){return[];}
 var out=[];
 items.forEach(function(x){
  if(Array.isArray(x)){if(x.length>=2)out.push({time:num(x[0]),value:num(x[1])});return;}
  if(!x||typeof x!=='object')return;
  var t=num(x.time!=null?x.time:(x.x!=null?x.x:(x.t!=null?x.t:x.timestamp)));
  if(x.open!=null&&x.close!=null){[x.open,x.high,x.low,x.close].forEach(function(v){out.push({time:t,value:num(v)});});return;}
  out.push({time:t,value:num(x.value!=null?x.value:(x.y!=null?x.y:(x.p!=null?x.p:(x.price!=null?x.price:x.close))))});
 });
 return out.filter(function(p){var s=sec(p.time);return isFinite(s)&&isFinite(p.value)&&p.value>0&&s>=1577836800&&s<=Date.now()/1000+86400;});
}
function median(a){if(!a.length)return 0;var v=a.map(function(p){return p.value;}).sort(function(x,y){return x-y;});return v[Math.floor(v.length/2)];}
function findTargets(){
 var list=[],seen=new Set(),stores=new Set();
 function add(read){var raw;try{raw=read();}catch(e){} if(!raw||typeof raw!=='object'||seen.has(raw))return; if(toPoints(raw).length<3)return; seen.add(raw);list.push(read);}
 function addStore(obj){
  if(!obj||typeof obj!=='object'||stores.has(obj))return;stores.add(obj);
  var stateOf=function(){try{return typeof obj.getState==='function'?obj.getState():obj;}catch(e){return null;}};
  var byIdOf=function(st){return st&&((st.chartSettings&&st.chartSettings.chartById)||st.chartById);};
  var st=stateOf(),byId=byIdOf(st);
  try{if(st&&st.quotes&&st.quotes.quoteBySymbol){var ks=Object.keys(st.quotes.quoteBySymbol);if(ks.length)symbol=ks[0];}}catch(e){}
  if(!byId||typeof byId!=='object')return;
  Object.keys(byId).sort(function(a,b){return a==='graph'?-1:(b==='graph'?1:0);}).forEach(function(id){
   var chart=function(){return (byIdOf(stateOf())||{})[id];};
   ['historyPoints','history','points','initialPoints'].forEach(function(k){add(function(){var c=chart();return c&&c[k];});});
  });
 }
 try{Object.keys(window).forEach(function(k){if(/store|redux/i.test(k)){try{addStore(window[k]);}catch(e){}}});}catch(e){}
 function check(f){
  var sn=f.stateNode;
  if(sn&&typeof sn==='object'&&!sn.nodeType){
   add(function(){return sn.props&&sn.props.historyPoints;});
   add(function(){return sn.plot&&sn.plot.initialPoints;});
   add(function(){return sn.plot&&sn.plot.historyPoints;});
   add(function(){return sn.props&&sn.props.initialPoints;});
   add(function(){return sn.historyPoints;});
   add(function(){return sn.initialPoints;});
   if(sn.props)addStore(sn.props.store); addStore(sn.store);
  }
  add(function(){return f.memoizedProps&&f.memoizedProps.historyPoints;});
  add(function(){return f.memoizedProps&&f.memoizedProps.initialPoints;});
  if(f.memoizedProps){addStore(f.memoizedProps.store);addStore(f.memoizedProps.value);}
 }
 try{
  var graph=document.getElementById('graph')||document.body,fiber=null;
  var els=[graph].concat(Array.prototype.slice.call(graph.querySelectorAll('*'),0,60));
  for(var i=0;i<els.length;i++){var k=Object.keys(els[i]).find(function(x){return x.indexOf('__reactFiber$')===0||x.indexOf('__reactContainer$')===0;});if(k){fiber=els[i][k];break;}}
  if(fiber&&fiber.current)fiber=fiber.current;
  if(fiber){var root=fiber,g=0;while(root.return&&g++<200)root=root.return;
   var seenF=new Set(),stack=[root],nodes=0;
   while(stack.length&&nodes<4000){var f=stack.pop();if(!f||typeof f!=='object'||seenF.has(f))continue;seenF.add(f);nodes++;if(f.sibling)stack.push(f.sibling);if(f.child)stack.push(f.child);try{check(f);}catch(e){}}}
 }catch(e){}
 return list;
}
var panel=document.createElement('div');panel.id='qhist';
panel.style.cssText='position:fixed;left:4vw;top:70px;width:92vw;max-width:460px;z-index:2147483647;background:#000;color:#fff;border:2px solid #00c853;border-radius:14px;padding:14px;font-family:sans-serif;touch-action:none';
panel.innerHTML='<div style="font-size:22px;font-weight:900">MIZAN HISTORY TRACKER</div>'+
'<div id="qh-info" style="font-size:18px;line-height:1.5;margin:10px 0">খুঁজছি…</div>'+
'<div style="font-size:15px;color:#ffeb3b">চার্ট পেছনে স্ক্রল করো, ডাটা জমবে। মাঝখানে পেয়ার বদলাবে না।</div>'+
'<div style="display:flex;gap:8px;margin-top:12px"><button id="qh-dl" style="flex:1;font-size:18px;font-weight:800;padding:12px;border-radius:10px;background:#00c853;color:#000;border:0">JSON ডাউনলোড</button>'+
'<button id="qh-x" style="font-size:18px;padding:12px 16px;border-radius:10px;background:#333;color:#fff;border:0">✕</button></div>';
document.body.appendChild(panel);
var drag=null;
panel.addEventListener('pointerdown',function(e){if(e.target.tagName==='BUTTON')return;drag={x:e.clientX-panel.offsetLeft,y:e.clientY-panel.offsetTop};panel.setPointerCapture(e.pointerId);});
panel.addEventListener('pointermove',function(e){if(!drag)return;panel.style.left=(e.clientX-drag.x)+'px';panel.style.top=Math.max(-panel.offsetHeight+60,e.clientY-drag.y)+'px';});
panel.addEventListener('pointerup',function(){drag=null;});
document.getElementById('qh-x').onclick=function(){panel.remove();clearInterval(timer);};
function candles(){
 var by=new Map();
 Array.from(points.values()).sort(function(a,b){return a.time-b.time;}).forEach(function(p){
  var m=Math.floor(p.time/60)*60,c=by.get(m);
  if(!c)by.set(m,c={time:m,time_iso:new Date(m*1000).toISOString(),open:p.value,high:p.value,low:p.value,close:p.value,tick_count:0});
  c.high=Math.max(c.high,p.value);c.low=Math.min(c.low,p.value);c.close=p.value;c.tick_count++;
 });
 return Array.from(by.values()).sort(function(a,b){return a.time-b.time;});
}
function scan(){
 scans++;
 if(!targets.length||scans%15===0)targets=findTargets();
 var arrays=[];
 targets.forEach(function(read){var raw;try{raw=read();}catch(e){} var pts=toPoints(raw);if(pts.length>=3)arrays.push(pts);});
 if(arrays.length){
  var main=median(arrays[0]);
  arrays.forEach(function(pts){
   var med=median(pts);if(main&&(!med||Math.abs(med-main)/main>0.08))return;
   pts.forEach(function(p){var s=sec(p.time);if(main&&Math.abs(p.value-main)/main>0.30)return;points.set(s+'|'+p.value,{time:s,value:p.value});});
  });
 }
 var cs=candles();
 if(cs.length){if(lastOldest!==null&&cs[0].time<lastOldest)backscroll++;lastOldest=cs[0].time;}
 var info=document.getElementById('qh-info');
 if(info)info.innerHTML='পেয়ার: <b>'+symbol+'</b><br>ক্যান্ডেল: <b>'+cs.length+'</b> · পয়েন্ট: <b>'+points.size+'</b>'+
  (cs.length?'<br>সবচেয়ে পুরনো: '+new Date(cs[0].time*1000).toLocaleString()+'<br>সবচেয়ে নতুন: '+new Date(cs[cs.length-1].time*1000).toLocaleString():'<br>ডাটা পাইনি, চার্ট খুলে আবার চালাও');
}
document.getElementById('qh-dl').onclick=function(){
 var cs=candles();if(!cs.length){alert('ডাটা নেই');return;}
 var data={project:'MIZAN.js',tool:'MIZAN HISTORY TRACKER',symbol:symbol,timeframe:'M1',exported_at:new Date().toISOString(),
  summary:{candle_count:cs.length,unique_tick_count:points.size,oldest:cs[0].time,latest:cs[cs.length-1].time,backscroll_events:backscroll,scans:scans,source:'initialPoints+historyPoints+store'},
  candles:cs,ticks:Array.from(points.values()).sort(function(a,b){return a.time-b.time;})};
 var blob=new Blob([JSON.stringify(data)],{type:'application/json'});
 var a=document.createElement('a');a.href=URL.createObjectURL(blob);
 a.download='MIZAN_HISTORY_'+symbol+'_'+Date.now()+'.json';document.body.appendChild(a);a.click();a.remove();
};
scan();
var timer=setInterval(scan,1000);
})();
