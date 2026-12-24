javascript:(function(){
  const id='mizan-tp-panel', orbId='mizan-tp-orb', styleId='mizan-tp-style';
  [id,orbId,styleId].forEach(k=>{const el=document.getElementById(k);if(el)el.remove();});

  const style=document.createElement('style');
  style.id=styleId;
  style.textContent=`
    @keyframes mtpPulse{
      0%{box-shadow:0 0 0 0 rgba(56,189,248,0.65),0 10px 24px rgba(0,0,0,0.45);transform:scale(1);}
      50%{box-shadow:0 0 0 12px rgba(56,189,248,0),0 12px 28px rgba(14,165,233,0.45);transform:scale(1.06);}
      100%{box-shadow:0 0 0 0 rgba(56,189,248,0),0 10px 24px rgba(0,0,0,0.45);transform:scale(1);}
    }
    @keyframes mtpSpin{
      from{transform:rotate(0deg);}
      to{transform:rotate(360deg);}
    }
    #${orbId}{
      position:fixed;top:70px;right:16px;width:58px;height:58px;border-radius:50%;
      z-index:999999;display:none;align-items:center;justify-content:center;
      background:radial-gradient(circle at 30% 30%,#38bdf8,#0284c7 65%,#0f172a);
      border:2px solid rgba(224,242,254,0.85);cursor:pointer;user-select:none;
      touch-action:none;animation:mtpPulse 2.2s infinite ease-in-out;
    }
    #${orbId}::before{
      content:'';position:absolute;inset:-4px;border-radius:50%;
      border:2px dashed rgba(125,211,252,0.8);animation:mtpSpin 6s linear infinite;
    }
    #${orbId} span{position:relative;color:#f8fafc;font-family:monospace;font-size:10px;font-weight:bold;letter-spacing:0.5px;}
  `;
  document.head.appendChild(style);

  const box=document.createElement('div');
  box.id=id;
  box.style.cssText='position:fixed;top:60px;right:12px;z-index:999999;background:rgba(15,23,42,0.96);color:#f8fafc;border:1px solid #334155;border-radius:12px;padding:12px;font-family:monospace;font-size:12px;width:244px;box-shadow:0 12px 28px rgba(0,0,0,0.55);user-select:none;transition:opacity .18s ease,transform .18s ease;';
  box.innerHTML=`
    <div id="mtp-drag" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;border-bottom:1px solid #334155;padding-bottom:6px;cursor:grab;touch-action:none;">
      <strong style="color:#38bdf8;">MIZAN TIME-PSYCH</strong>
      <div style="display:flex;gap:6px;align-items:center;">
        <span id="mtp-min" title="Minimize" style="cursor:pointer;color:#38bdf8;font-weight:bold;padding:0 5px;font-size:15px;line-height:1;">−</span>
        <span id="mtp-close" title="Close" style="cursor:pointer;color:#ef4444;font-weight:bold;padding:0 4px;">✕</span>
      </div>
    </div>
    <div id="mtp-time" style="color:#94a3b8;margin-bottom:6px;">Target: --:-- UTC</div>
    <div id="mtp-status" style="font-size:15px;font-weight:bold;text-align:center;padding:8px;border-radius:6px;background:#1e293b;margin-bottom:8px;color:#eab308;">NO JSON LOADED</div>
    <div id="mtp-detail" style="font-size:11px;color:#cbd5e1;line-height:1.5;">Loaded Candles: 0<br>Same-Min: ↑0 / ↓0<br>Psych: NEUTRAL</div>
    <input type="file" id="mtp-file" accept=".json,application/json" style="display:none;">
    <button id="mtp-load" style="margin-top:8px;width:100%;padding:6px;background:#0ea5e9;color:#0f172a;font-weight:bold;border:none;border-radius:5px;cursor:pointer;font-size:11px;">LOAD MIZAN JSON</button>
    <button id="mtp-refresh" style="margin-top:6px;width:100%;padding:6px;background:#2563eb;color:#fff;border:none;border-radius:5px;cursor:pointer;font-size:11px;">REFRESH ANALYSIS</button>
  `;

  const orb=document.createElement('div');
  orb.id=orbId;
  orb.innerHTML='<span>MIZAN</span>';

  document.body.appendChild(box);
  document.body.appendChild(orb);

  function makeDraggable(handle,target,onTap){
    let dragging=false,moved=false,startX=0,startY=0,origX=0,origY=0;
    const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
    const down=(e)=>{
      if(e.target.id==='mtp-min'||e.target.id==='mtp-close')return;
      const pt=e.touches?e.touches[0]:e;
      const rect=target.getBoundingClientRect();
      dragging=true;moved=false;
      startX=pt.clientX;startY=pt.clientY;
      origX=rect.left;origY=rect.top;
      target.style.left=origX+'px';target.style.top=origY+'px';target.style.right='auto';
      if(handle.style)handle.style.cursor='grabbing';
    };
    const move=(e)=>{
      if(!dragging)return;
      const pt=e.touches?e.touches[0]:e;
      const dx=pt.clientX-startX,dy=pt.clientY-startY;
      if(Math.abs(dx)>5||Math.abs(dy)>5)moved=true;
      if(!moved)return;
      if(e.cancelable)e.preventDefault();
      const maxX=window.innerWidth-target.offsetWidth-6;
      const maxY=window.innerHeight-target.offsetHeight-6;
      target.style.left=clamp(origX+dx,6,Math.max(6,maxX))+'px';
      target.style.top=clamp(origY+dy,6,Math.max(6,maxY))+'px';
    };
    const up=()=>{
      if(!dragging)return;
      dragging=false;
      if(handle.style)handle.style.cursor='grab';
      if(!moved&&onTap)onTap();
    };
    handle.addEventListener('mousedown',down);
    window.addEventListener('mousemove',move);
    window.addEventListener('mouseup',up);
    handle.addEventListener('touchstart',down,{passive:false});
    window.addEventListener('touchmove',move,{passive:false});
    window.addEventListener('touchend',up);
  }

  makeDraggable(document.getElementById('mtp-drag'),box);
  makeDraggable(orb,orb,()=>{
    const r=orb.getBoundingClientRect();
    box.style.left=Math.max(6,Math.min(window.innerWidth-256,r.left))+'px';
    box.style.top=Math.max(6,Math.min(window.innerHeight-260,r.top))+'px';
    box.style.right='auto';
    orb.style.display='none';
    box.style.display='block';
  });

  document.getElementById('mtp-min').onclick=()=>{
    const r=box.getBoundingClientRect();
    orb.style.left=Math.max(6,Math.min(window.innerWidth-68,r.right-62))+'px';
    orb.style.top=Math.max(6,Math.min(window.innerHeight-68,r.top))+'px';
    orb.style.right='auto';
    box.style.display='none';
    orb.style.display='flex';
  };
  document.getElementById('mtp-close').onclick=()=>{box.remove();orb.remove();style.remove();};

  const fileInput=document.getElementById('mtp-file');
  document.getElementById('mtp-load').onclick=()=>fileInput.click();
  fileInput.onchange=(e)=>{
    const f=e.target.files[0];
    if(!f)return;
    const r=new FileReader();
    r.onload=()=>{
      try{
        const parsed=JSON.parse(r.result);
        window.MIZAN_HISTORY=Array.isArray(parsed)?{candles:parsed}:parsed;
        analyze();
      }catch(err){alert('Invalid JSON');}
    };
    r.readAsText(f);
  };

  function analyze(){
    const now=new Date();
    const hh=String(now.getUTCHours()).padStart(2,'0');
    const mm=String(now.getUTCMinutes()).padStart(2,'0');
    document.getElementById('mtp-time').textContent=`Target: ${hh}:${mm} UTC (Next M1)`;

    const src=window.MIZAN_HISTORY;
    const candles=(src && Array.isArray(src.candles))?src.candles:(Array.isArray(window.candles)?window.candles:[]);

    let up=0,dn=0;
    const key=`T${hh}:${mm}:00`;
    candles.forEach(c=>{
      if(c.time_iso && c.time_iso.includes(key)){
        if(c.close>c.open)up++;
        else if(c.close<c.open)dn++;
      }
    });

    let score=(up>dn?1:(dn>up?-1:0)), psych='NEUTRAL';
    if(candles.length>=3){
      const a=candles[candles.length-1],b=candles[candles.length-2],d=candles[candles.length-3];
      if(a.close>a.open&&b.close>b.open&&d.close>d.open){score--;psych='3x Green (Sell Bias)';}
      else if(a.close<a.open&&b.close<b.open&&d.close<d.open){score++;psych='3x Red (Buy Bias)';}
    }

    const st=document.getElementById('mtp-status');
    if(!candles.length){st.textContent='NO JSON LOADED';st.style.color='#eab308';}
    else if(score>0){st.textContent='BUY (UP)';st.style.color='#22c55e';}
    else if(score<0){st.textContent='SELL (DOWN)';st.style.color='#ef4444';}
    else{st.textContent='WAIT / NO EDGE';st.style.color='#eab308';}

    document.getElementById('mtp-detail').innerHTML=`Loaded Candles: ${candles.length}<br>Same-Min (${hh}:${mm}): ↑${up} / ↓${dn}<br>Psych: ${psych}`;
  }

  document.getElementById('mtp-refresh').onclick=analyze;
  analyze();
})();
