const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch(); const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{ if(m.type()==='error'&&!/fonts|ERR_TUNNEL/.test(m.text())) errs.push(m.text()); });
await p.goto('http://127.0.0.1:9912/off.html#nointro'); await p.waitForTimeout(1000);
await p.evaluate(()=>{ document.querySelector('#gSlots').click(); }); await p.waitForTimeout(1200);
await p.evaluate(()=>document.querySelector('#chRogue').click()); await p.waitForTimeout(1500);
await p.evaluate(()=>{ const s=window.RGU.state; s.turbo=true; });
const t0=Date.now(); const log=[]; let runs=0, spins=0, feats={};
const bal=()=>p.evaluate(()=>document.querySelector('#bal').textContent);
while(Date.now()-t0<230000){
  const st=await p.evaluate(()=>{ const s=window.RGU.state; return {modal:s.modal?s.modal.querySelector('h2')?.textContent:null,busy:s.busy,mode:s.mode,run:!!s.run,phase:s.run&&s.run.phase,left:s.run&&s.run.spinsLeft,mini:!!s.miniEl,prim:!!s.primary,floor:s.run&&s.run.floor}; });
  if(st.modal){ if(/ROGUE RUN$/.test(st.modal)){ if(runs>=6) break; await p.evaluate(()=>document.querySelector('#rgGo').click()); runs++; }
    else if(/CLEARED|DEFEATED/.test(st.modal)){ const f=st.floor; if(f>=3&&Math.random()<.6){ log.push('cash at floor '+f); await p.evaluate(()=>document.querySelector('#rgCash').click()); } else await p.evaluate(()=>document.querySelector('.pkK').click()); }
    else if(/EVICTED/.test(st.modal)){ log.push('evicted at '+st.floor); await p.evaluate(()=>document.querySelector('#rgOk').click()); }
    else if(/IN PROGRESS/.test(st.modal)) await p.evaluate(()=>document.querySelector('#rgRes').click()); await p.waitForTimeout(800); continue; }
  if(st.run&&st.phase==='play'){ await p.evaluate(()=>{ const s=window.RGU.state; if(!s.auto) s.auto=true; const bi=document.querySelector('.rgBossIn'); if(bi) bi.click(); }); await p.evaluate(()=>{ if(!window.RGU.state.busy&&window.RGU.state.mode==='idle'&&!window.RGU.state.modal) document.querySelector('#rgSpin').click(); }); }
  await p.waitForTimeout(700); }
console.log('runs started',runs,log.join(' | ')); console.log('bal',await bal()); console.log('stats',await p.evaluate(()=>JSON.stringify(ui&&0||0)));
console.log('errs',errs); await p.screenshot({path:'/tmp/rg_soak.png'}); await b.close();})();
