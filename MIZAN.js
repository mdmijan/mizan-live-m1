javascript:(function(){
  const id='mizan-tp-panel';
  const old=document.getElementById(id);
  if(old)old.remove();

  const box=document.createElement('div');
  box.id=id;
  box.style.cssText='position:fixed;top:60px;right:12px;z-index:999999;background:rgba(15,23,42,0.96);color:#f8fafc;border:1px solid #334155;border-radius:10px;padding:12px;font-family:monospace;font-size:12px;width:240px;box-shadow:0 10px 25px rgba(0,0,0,0.5);';
  box.innerHTML=`
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;border-bottom:1px solid #334155;padding-bottom:6px;">
      <strong style="color:#38bdf8;">MIZAN TIME-PSYCH</strong>
      <span id="mtp-close" style="cursor:pointer;color:#ef4444;font-weight:bold;padding:0 4px;">✕</span>
    </div>
    <div id="mtp-time" style="color:#94a3b8;margin-bottom:6px;">Target: --:-- UTC</div>
    <div id="mtp-status" style="font-size:15px;font-weight:bold;text-align:center;padding:8px;border-radius:6px;background:#1e293b;margin-bottom:8px;color:#eab308;">NO JSON LOADED</div>
    <div id="mtp-detail" style="font-size:11px;color:#cbd5e1;line-height:1.5;">Loaded Candles: 0<br>Same-Min: ↑0 / ↓0<br>Psych: NEUTRAL</div>
    <input type="file" id="mtp-file" accept=".json,application/json" style="display:none;">
    <button id="mtp-load" style="margin-top:8px;width:100%;padding:6px;background:#0ea5e9;color:#0f172a;font-weight:bold;border:none;border-radius:5px;cursor:pointer;font-size:11px;">LOAD MIZAN JSON</button>
    <button id="mtp-refresh" style="margin-top:6px;width:100%;padding:6px;background:#2563eb;color:#fff;border:none;border-radius:5px;cursor:pointer;font-size:11px;">REFRESH ANALYSIS</button>
  `;
  document.body.appendChild(box);
  document.getElementById('mtp-close').onclick=()=>box.remove();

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
