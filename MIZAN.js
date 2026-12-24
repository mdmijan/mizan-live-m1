javascript:(function(){
  const id='mizan-tp-panel';
  const old=document.getElementById(id);
  if(old)old.remove();

  const box=document.createElement('div');
  box.id=id;
  box.style.cssText='position:fixed;top:60px;right:15px;z-index:999999;background:rgba(15,23,42,0.95);color:#f8fafc;border:1px solid #334155;border-radius:10px;padding:12px 14px;font-family:monospace;font-size:12px;width:250px;box-shadow:0 10px 25px rgba(0,0,0,0.5);user-select:none;';
  box.innerHTML=`
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;border-bottom:1px solid #334155;padding-bottom:6px;">
      <strong style="color:#38bdf8;">MIZAN TIME-PSYCH</strong>
      <span id="mtp-close" style="cursor:pointer;color:#ef4444;font-weight:bold;padding:0 4px;">✕</span>
    </div>
    <div id="mtp-time" style="color:#94a3b8;margin-bottom:6px;">Time: --:-- UTC</div>
    <div id="mtp-status" style="font-size:16px;font-weight:bold;text-align:center;padding:8px;border-radius:6px;background:#1e293b;margin-bottom:8px;color:#eab308;">WAITING DATA...</div>
    <div id="mtp-detail" style="font-size:11px;color:#cbd5e1;line-height:1.5;">
      Same-Min Hist: Checking...<br>
      Psych Bias: Neutral
    </div>
    <button id="mtp-refresh" style="margin-top:8px;width:100%;padding:5px;background:#2563eb;color:#fff;border:none;border-radius:5px;cursor:pointer;font-size:11px;">REFRESH ANALYSIS</button>
    <div style="font-size:9px;color:#64748b;margin-top:6px;text-align:center;">Demo testing only. OTC is unpredictable.</div>
  `;
  document.body.appendChild(box);
  document.getElementById('mtp-close').onclick=()=>box.remove();

  function analyze(){
    const now=new Date();
    const hh=String(now.getUTCHours()).padStart(2,'0');
    const mm=String(now.getUTCMinutes()).padStart(2,'0');
    document.getElementById('mtp-time').textContent=`Target: ${hh}:${mm} UTC (Next M1)`;

    let candles=[];
    try{
      if(window.MIZAN_HISTORY && Array.isArray(window.MIZAN_HISTORY.candles)){
        candles=window.MIZAN_HISTORY.candles;
      }else if(window.candles && Array.isArray(window.candles)){
        candles=window.candles;
      }
    }catch(e){}

    let sameMinUp=0,sameMinDown=0;
    const targetKey=`T${hh}:${mm}:00`;
    candles.forEach(c=>{
      if(c.time_iso && c.time_iso.includes(targetKey)){
        if(c.close>c.open)sameMinUp++;
        else if(c.close<c.open)sameMinDown++;
      }
    });

    let psych='NEUTRAL',biasScore=0;
    if(candles.length>=4){
      const last=candles[candles.length-1];
      const prev=candles[candles.length-2];
      const prev2=candles[candles.length-3];
      const isUp=x=>x.close>x.open;
      const isDown=x=>x.close<x.open;

      // 1. Streak Exhaustion (Mean Reversion Psychology)
      if(isUp(last)&&isUp(prev)&&isUp(prev2)){biasScore-=1;psych='3x Green Exhaustion (Bearish Bias)';}
      else if(isDown(last)&&isDown(prev)&&isDown(prev2)){biasScore+=1;psych='3x Red Exhaustion (Bullish Bias)';}

      // 2. Wick Rejection Psychology
      const body=Math.abs(last.close-last.open)||0.0001;
      const uWick=last.high-Math.max(last.open,last.close);
      const lWick=Math.min(last.open,last.close)-last.low;
      if(uWick>body*2){biasScore-=1;psych='Upper Wick Rejection (Sell)';}
      else if(lWick>body*2){biasScore+=1;psych='Lower Wick Rejection (Buy)';}
    }

    const totalHist=sameMinUp+sameMinDown;
    let histScore=0;
    if(totalHist>0){
      if(sameMinUp>sameMinDown)histScore=1;
      else if(sameMinDown>sameMinUp)histScore=-1;
    }

    const finalScore=histScore+biasScore;
    const st=document.getElementById('mtp-status');
    if(finalScore>0){st.textContent='PREDICT: BUY (UP)';st.style.color='#22c55e';st.style.background='rgba(34,197,94,0.15)';}
    else if(finalScore<0){st.textContent='PREDICT: SELL (DOWN)';st.style.color='#ef4444';st.style.background='rgba(239,68,68,0.15)';}
    else{st.textContent='WAIT / NO EDGE';st.style.color='#eab308';st.style.background='rgba(234,179,8,0.15)';}

    document.getElementById('mtp-detail').innerHTML=
      `Loaded Candles: ${candles.length}<br>`+
      `Same-Min (${hh}:${mm}): ↑${sameMinUp} / ↓${sameMinDown}<br>`+
      `Psych: ${psych}`;
  }

  document.getElementById('mtp-refresh').onclick=analyze;
  analyze();
  setInterval(analyze,15000);
})();
