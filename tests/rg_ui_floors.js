const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch(); const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});
const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://127.0.0.1:9912/off.html#nointro'); await p.waitForTimeout(1000);
await p.evaluate(()=>{ document.querySelector('#gSlots').click(); }); await p.waitForTimeout(1200);
await p.evaluate(()=>document.querySelector('#chRogue').click()); await p.waitForTimeout(1500);
const bal0=await p.evaluate(()=>document.querySelector('#bal').textContent);
await p.evaluate(()=>document.querySelector('#rgGo').click()); await p.waitForTimeout(5500);
const st=()=>p.evaluate(()=>{ const r=window.RGU.state.run; return r&&{floor:r.floor,score:r.score,quota:r.quota,left:r.spinsLeft,bank:r.bank,phase:r.phase,perks:r.perks,boss:r.boss&&r.boss.id}; });
console.log('bal before',bal0,'after buy',await p.evaluate(()=>document.querySelector('#bal').textContent));
// pass floor 1
await p.evaluate(()=>{ const r=window.RGU.state.run; r.score=r.quota+3; r.spinsLeft=0; });
await p.evaluate(()=>document.querySelector('#rgSpin').click()); await p.waitForTimeout(4500); await p.screenshot({path:'/tmp/rgd_draft.png'});
console.log(await st());
await p.evaluate(()=>document.querySelector('.pkK').click()); await p.waitForTimeout(4000); console.log('after pick',await st());
// jump to floor 3 -> pass -> boss at 4
await p.evaluate(()=>{ const r=window.RGU.state.run; r.floor=3; r.score=999; r.spinsLeft=0; });
await p.evaluate(()=>document.querySelector('#rgSpin').click()); await p.waitForTimeout(4500);
await p.evaluate(()=>document.querySelector('.pkK').click()); await p.waitForTimeout(2500); await p.screenshot({path:'/tmp/rgd_boss.png'});
console.log('boss floor',await st());
await p.evaluate(()=>{ const t=document.querySelector('.rgBossIn'); if(t) t.click(); }); await p.waitForTimeout(800);
// fail boss -> evicted
await p.evaluate(()=>{ const r=window.RGU.state.run; r.score=0; r.spinsLeft=0; });
await p.evaluate(()=>document.querySelector('#rgSpin').click()); await p.waitForTimeout(5000); await p.screenshot({path:'/tmp/rgd_over.png'});
await p.evaluate(()=>document.querySelector('#rgOk').click()); await p.waitForTimeout(9000);
console.log('after evict bal',await p.evaluate(()=>document.querySelector('#bal').textContent), await st());
await p.screenshot({path:'/tmp/rgd_after.png'});
console.log('errs',errs); await b.close();})();
