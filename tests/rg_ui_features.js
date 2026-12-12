const {chromium}=require('playwright');
const kinds={free:['SCATTER','SCATTER','SCATTER'],hold:['COIN','COIN','BAR'],chest:['CHEST','CHEST','CHEST'],trail:['DICE','DICE','DICE'],wheel:['CLOVER','CLOVER','CLOVER'],drop:['HORSESHOE','HORSESHOE','HORSESHOE']};
(async()=>{const b=await chromium.launch(); const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});
const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://127.0.0.1:9912/off.html#nointro'); await p.waitForTimeout(1000);
await p.evaluate(()=>{ document.querySelector('#gSlots').click(); }); await p.waitForTimeout(1200);
await p.evaluate(()=>document.querySelector('#chRogue').click()); await p.waitForTimeout(1500);
await p.evaluate(()=>document.querySelector('#rgGo').click()); await p.waitForTimeout(5500);
await p.evaluate(()=>{ const t=document.querySelector('.rgBossIn'); if(t) t.click(); });
for(const [k,pat] of Object.entries(kinds)){
  const before=await p.evaluate(({pat})=>{ const r=window.RGU.state.run; const fill=['LEMON','PLUM','BAR','MELON','CHERRY']; r.strips=r.strips.map((s,c)=>{ const a=[]; for(let i=0;i<24;i++) a.push(i<3?pat[i]:fill[(i+c)%5]); return a; }); r.stops=[0,0,0,0,0]; r.spinsLeft=Math.max(r.spinsLeft,5); window.RGK.rng(()=>0); setTimeout(()=>window.RGK.rng(Math.random),50); window.RGU.state.auto=false; return r.score; },{pat});
  await p.evaluate(()=>document.querySelector('#rgSpin').click());
  await p.waitForTimeout(3600); await p.screenshot({path:`/tmp/rgf_${k}_a.png`});
  await p.evaluate(()=>{ window.RGU.state.auto=true; });
  await p.waitForTimeout(5000); await p.screenshot({path:`/tmp/rgf_${k}_b.png`});
  for(let i=0;i<40;i++){ const busy=await p.evaluate(()=>window.RGU.state.busy||!!window.RGU.state.miniEl); if(!busy) break; await p.waitForTimeout(1500); }
  const after=await p.evaluate(()=>({s:window.RGU.state.run.score,left:window.RGU.state.run.spinsLeft,busy:window.RGU.state.busy,mini:!!window.RGU.state.miniEl,phase:window.RGU.state.run.phase,modal:!!window.RGU.state.modal}));
  console.log(k,'score',before,'->',after.s,after); await p.evaluate(()=>{ window.RGU.state.auto=false; });
  if(after.modal) break; }
console.log('errs',errs); await b.close();})();
