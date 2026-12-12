const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch(); const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});
const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://127.0.0.1:9912/off.html#nointro'); await p.waitForTimeout(1000);
await p.evaluate(()=>{ document.querySelector('#gSlots').click(); }); await p.waitForTimeout(1200);
await p.evaluate(()=>document.querySelector('#chRogue').click()); await p.waitForTimeout(1500);
await p.evaluate(()=>document.querySelector('#rgGo').click()); await p.waitForTimeout(5500);
// nudge setup
await p.evaluate(()=>{ const r=window.RGU.state.run; r.strips=r.strips.map((s,c)=>c===2?Array.from({length:24},(_,i)=>i===3?'LEMON':'BAR'):Array.from({length:24},()=>c<2?'LEMON':'PLUM')); r.stops=[0,0,0,0,0]; r.tokens.nudge=2; r.tokens.hold=1; window.RGK.rng(()=>0); setTimeout(()=>window.RGK.rng(Math.random),50); });
await p.evaluate(()=>document.querySelector('#rgSpin').click()); await p.waitForTimeout(4200);
console.log('mode',await p.evaluate(()=>window.RGU.state.mode)); await p.screenshot({path:'/tmp/rgn_a.png'});
await p.evaluate(()=>document.querySelectorAll('.rgReel')[2].querySelector('.rgNdg.u').click()); await p.waitForTimeout(2500); await p.screenshot({path:'/tmp/rgn_b.png'});
console.log('score',await p.evaluate(()=>window.RGU.state.run.score),'nudges',await p.evaluate(()=>window.RGU.state.run.tokens.nudge));
// hold: hold reel 0 and spin
await p.waitForTimeout(1500);
await p.evaluate(()=>document.querySelectorAll('.rgBtn.hold')[0].click()); await p.waitForTimeout(300); await p.screenshot({path:'/tmp/rgn_c.png'});
console.log('held',await p.evaluate(()=>window.RGU.state.held));
await p.evaluate(()=>{ window.RGU.state.auto=true; }); await p.waitForTimeout(500);
// gamble
await p.evaluate(()=>{ const s=window.RGU.state; s.auto=false; });
await p.waitForTimeout(6000);
await p.evaluate(()=>{ const s=window.RGU.state; while(s.busy){} });
console.log('busy',await p.evaluate(()=>window.RGU.state.busy));
await p.evaluate(()=>{ const s=window.RGU.state; s.lastWin=6; s.run.score+=6; });
await p.evaluate(()=>{ window.RGU.state; const b=document.querySelector('#rgBGamble'); b.disabled=false; b.click(); }); await p.waitForTimeout(1200); await p.screenshot({path:'/tmp/rgn_d.png'});
for(let i=0;i<3;i++){ const ok=await p.evaluate(()=>{ const r=document.querySelector('#gbR'); if(!r||r.disabled) return false; r.click(); return true; }); await p.waitForTimeout(2200); if(!ok) break; }
await p.screenshot({path:'/tmp/rgn_e.png'}); await p.evaluate(()=>{ const c=document.querySelector('#gbC'); if(c&&!c.disabled) c.click(); }); await p.waitForTimeout(2500);
console.log('after gamble busy',await p.evaluate(()=>window.RGU.state.busy),'mini',await p.evaluate(()=>!!window.RGU.state.miniEl));
console.log('errs',errs); await b.close();})();
