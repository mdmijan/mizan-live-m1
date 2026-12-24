javascript:(function(){
  const id='mizan-tp-panel',orbId='mizan-tp-orb',styleId='mizan-tp-style',timerKey='__mtpTimer';
  if(window[timerKey])clearInterval(window[timerKey]);
  [id,orbId,styleId].forEach(k=>{const el=document.getElementById(k);if(el)el.remove();});

  const style=document.createElement('style');
  style.id=styleId;
  style.textContent=`
    @keyframes mtpPulse{0%{box-shadow:0 0 0 0 rgba(56,189,248,.65),0 10px 24px rgba(0,0,0,.45);transform:scale(1)}50%{box-shadow:0 0 0 12px rgba(56,189,248,0),0 12px 28px rgba(14,165,233,.45);transform:scale(1.06)}100%{box-shadow:0 0 0 0 rgba(56,189,248,0),0 10px 24px rgba(0,0,0,.45);transform:scale(1)}}
    @keyframes mtpSpin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
    #${orbId}{position:fixed;top:70px;right:16px;width:60px;height:60px;border-radius:50%;z-index:999999;display:none;align-items:center;justify-content:center;background:radial-gradient(circle at 30% 30%,#38bdf8,#0284c7 65%,#0f172a);border:2px solid rgba(224,242,254,.9);cursor:pointer;user-select:none;touch-action:none;animation:mtpPulse 2.2s infinite ease-in-out}
    #${orbId}::before{content:'';position:absolute;inset:-4px;border-radius:50%;border:2px dashed rgba(125,211,252,.85);animation:mtpSpin 6s linear infinite}
    #${orbId} span{position:relative;color:#f8fafc;font-family:monospace;font-size:11px;font-weight:bold;text-align:center;line-height:1.15}
  `;
  document.head.appendChild(style);

  const box=document.createElement('div');
  box.id=id;
  box.style.cssText='position:fixed;top:60px;right:12px;z-index:999999;background:rgba(15,23,42,.96);color:#f8fafc;border:1px solid #334155;border-radius:12px;padding:12px;font-family:monospace;font-size:12px;width:252px;box-shadow:0 12px 28px rgba(0,0,0,.55);user-select:none;';
  box.innerHTML=`
    <div id="mtp-drag" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;border-bottom:1px solid #334155;padding-bottom:6px;cursor:grab;touch-action:none;">
      <strong style="color:#38bdf8;">MIZAN TIME-PSYCH</strong>
      <div style="display:flex;gap:6px;align-items:center;">
        <span id="mtp-min" style="cursor:pointer;color:#38bdf8;font-weight:bold;padding:0 5px;font-size:15px;">−</span>
        <span id="mtp-close" style="cursor:pointer;color:#ef4444;font-weight:bold;padding:0 4px;">✕</span>
      </div>
    </div>
    <div id="mtp-time" style="color:#94a3b8;margin-bottom:6px;font-size:11px;">UTC+6: --:--:-- | Target: --:--</div>
    <div id="mtp-status" style="font-size:15px;font-weight:bold;text-align:center;padding:8px;border-radius:6px;background:#1e293b;margin-bottom:8px;color:#eab308;">NO JSON LOADED</div>
    <div id="mtp-detail" style="font-size:11px;color:#cbd5e1;line-height:1.5;">Loaded Candles: 0<br>Same-Min: ↑0 / ↓0<br>Wick: None<br>Psych: NEUTRAL</div>
    <input type="file" id="mtp-file" accept=".json,application/json" style="display:none;">
    <button id="mtp-load" style="margin-top:8px;width:100%;padding:6px;background:#0ea5e9;color:#0f172a;font-weight:bold;border:none;border-radius:5px;cursor:pointer;font-size:11px;">LOAD MIZAN JSON</button>
    <button id="mtp-refresh" style="margin-top:6px;width:100%;padding:6px;background:#2563eb;color:#fff;border:none;border-radius:5px;cursor:pointer;font-size:11px;">REFRESH ANALYSIS</button>
  `;
  const orb=document.createElement('div');
  orb.id=orbId;
  orb.innerHTML='<span>MIZAN<br>WAIT</span>';
  document.body.appendChild(box);
  document.body.appendChild(orb);

  function makeDraggable(handle,target,onTap){
    let dragging=false,moved=false,sx=0,sy=0,ox=0,oy=0;
    const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
    const down=(e)=>{
      if(e.target.id==='mtp-min'||e.target.id==='mtp-close')return;
      const pt=e.touches?e.touches[0]:e;
      const r=target.getBoundingClientRect();
      dragging=true;moved=false;sx=pt.clientX;sy=pt.clientY;ox=r.left;oy=r.top;
      target.style.left=ox+'px';target.style.top=oy+'px';target.style.right='auto';
    };
    const move=(e)=>{
      if(!dragging)return;
      const pt=e.touches?e.touches[0]:e;
      const dx=pt.clientX-sx,dy=pt.clientY-sy;
      if(Math.abs(dx)>5||Math.abs(dy)>5)moved=true;
      if(!moved)return;
      if(e.cancelable)e.preventDefault();
      target.style.left=clamp(ox+dx,6,Math.max(6,window.innerWidth-target.offsetWidth-6))+'px';
      target.style.top=clamp(oy+dy,6,Math.max(6,window.innerHeight-target.offsetHeight-6))+'px';
    };
    const up=()=>{if(!dragging)return;dragging=false;if(!moved&&onTap)onTap();};
    handle.addEventListener('mousedown',down);window.addEventListener('mousemove',move);window.addEventListener('mouseup',up);
    handle.addEventListener('touchstart',down,{passive:false});window.addEventListener('touchmove',move,{passive:false});window.addEventListener('touchend',up);
  }
  makeDraggable(document.getElementById('mtp-drag'),box);
  makeDraggable(orb,orb,()=>{const r=orb.getBoundingClientRect();box.style.left=Math.max(6,Math.min(window.innerWidth-264,r.left))+'px';box.style.top=Math.max(6,Math.min(window.innerHeight-280,r.top))+'px';box.style.right='auto';orb.style.display='none';box.style.display='block';});
  document.getElementById('mtp-min').onclick=()=>{const r=box.getBoundingClientRect();orb.style.left=Math.max(6,Math.min(window.innerWidth-70,r.right-64))+'px';orb.style.top=Math.max(6,Math.min(window.innerHeight-70,r.top))+'px';orb.style.right='auto';box.style.display='none';orb.style.display='flex';};
  document.getElementById('mtp-close').onclick=()=>{clearInterval(window[timerKey]);box.remove();orb.remove();style.remove();};

  const fileInput=document.getElementById('mtp-file');
  document.getElementById('mtp-load').onclick=()=>fileInput.click();
  fileInput.onchange=(e)=>{
    const f=e.target.files[0];if(!f)return;
    const r=new FileReader();
    r.onload=()=>{try{const p=JSON.parse(r.result);window.MIZAN_HISTORY=Array.isArray(p)?{candles:p}:p;analyze();}catch(err){alert('Invalid JSON');}};
    r.readAsText(f);
  };

  function getCandleTime(c){
    const raw=c.time_iso||c.time||c.timestamp||c.datetime||'';
    if(typeof raw==='number'){const d=new Date(raw>1e12?raw:raw*1000);return {hh:String(d.getUTCHours()).padStart(2,'0'),mm:String(d.getUTCMinutes()).padStart(2,'0')};}
    const m=String(raw).match(/(\d{2}):(\d{2})/);
    return m?{hh:m[1],mm:m[2]}:{hh:'',mm:''};
  }

  let lastMin='';
  function analyze(){
    const now=new Date();
    const utcMs=now.getTime();
    const bd=new Date(utcMs+6*3600*1000);
    const bdStr=`${String(bd.getUTCHours()).padStart(2,'0')}:${String(bd.getUTCMinutes()).padStart(2,'0')}:${String(bd.getUTCSeconds()).padStart(2,'0')}`;
    const next=new Date(utcMs+60000);
    const hh=String(next.getUTCMinutes()===now.getUTCMinutes()?now.getUTCHours():next.getUTCHours()).padStart(2,'0');
    const mm=String(now.getUTCMinutes()).padStart(2,'0');
    const curKey=`${hh}:${mm}`;

    document.getElementById('mtp-time').textContent=`UTC+6: ${bdStr} | UTC: ${String(now.getUTCHours()).padStart(2,'0')}:${mm}`;

    const src=window.MIZAN_HISTORY;
    const candles=(src&&Array.isArray(src.candles))?src.candles:(Array.isArray(window.candles)?window.candles:[]);

    let up=0,dn=0;
    candles.forEach(c=>{
      const t=getCandleTime(c);
      if(t.hh===String(now.getUTCHours()).padStart(2,'0')&&t.mm===mm){
        if(Number(c.close)>Number(c.open))up++;
        else if(Number(c.close)<Number(c.open))dn++;
      }
    });

    let score=(up>dn?1:(dn>up?-1:0)),wickText='None',psych='NEUTRAL';
    if(candles.length>=3){
      const a=candles[candles.length-1],b=candles[candles.length-2],d=candles[candles.length-3];
      const o=+a.open,c=+a.close,h=+a.high,l=+a.low;
      const body=Math.max(Math.abs(c-o),1e-6);
      const uWick=h-Math.max(o,c),lWick=Math.min(o,c)-l;
      if(uWick>body*1.8){score-=1;wickText=`Upper (${(uWick/body).toFixed(1)}x Sell)`;}
      else if(lWick>body*1.8){score+=1;wickText=`Lower (${(lWick/body).toFixed(1)}x Buy)`;}
      if(c>o&&+b.close>+b.open&&+d.close>+d.open){score-=1;psych='3x Green (Sell Bias)';}
      else if(c<o&&+b.close<+b.open&&+d.close<+d.open){score++;psych='3x Red (Buy Bias)';}
    }

    const st=document.getElementById('mtp-status');
    let label='WAIT',color='#eab308';
    if(!candles.length){label='NO JSON';}
    else if(score>0){label='BUY (UP)';color='#22c55e';}
    else if(score<0){label='SELL (DOWN)';color='#ef4444';}
    else{label='WAIT / NO EDGE';}

    st.textContent=label;st.style.color=color;
    orb.innerHTML=`<span>MIZAN<br><b style="color:${color}">${label.split(' ')[0]}</b></span>`;
    document.getElementById('mtp-detail').innerHTML=`Loaded Candles: ${candles.length}<br>Same-Min (${curKey}): ↑${up} / ↓${dn}<br>Wick: ${wickText}<br>Psych: ${psych}`;
    lastMin=curKey;
  }

  document.getElementById('mtp-refresh').onclick=analyze;
  analyze();
  window[timerKey]=setInterval(analyze,1000);
})();
