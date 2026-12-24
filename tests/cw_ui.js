/* claw machine: play it in a real browser. usage: node tests/cw_ui.js [width height] */
const {chromium}=require('playwright');
const W=+process.argv[2]||390, H=+process.argv[3]||844, D='/tmp/cw';
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:W,height:H},hasTouch:false});
  const errs=[]; p.on('pageerror',e=>errs.push(e.message+' @'+(e.stack||'').split('\n')[1])); p.on('console',m=>{ if(m.type()==='error') errs.push(m.text()); });
  await p.goto('http://127.0.0.1:9912/off.html#nointro'); await p.waitForTimeout(1500);
  const shot=n=>p.screenshot({path:`${D}/${n}_${W}.png`});
  const st=()=>p.evaluate(()=>{ const c=CWU.state; return {phase:c.phase,busy:c.busy,msg:document.querySelector('#cwMsg')?.textContent,bal:document.querySelector('#cwBalB')?.textContent,wins:c.u&&c.u.wins,m:c.u&&c.u.m.join(),pile:c.pile.length,d:c.u&&c.u.d}; });
  await p.evaluate(()=>document.querySelector('#gCw').scrollIntoView({block:'center'})); await p.waitForTimeout(400); await shot('0lobby');
  await p.click('#gCw',{force:true}); await p.waitForTimeout(350); await shot('1opening'); await p.waitForTimeout(2200); await shot('2open'); console.log('open',await st());
  await p.click('#cwDrop',{force:true}); await p.waitForTimeout(500); await shot('3coin'); await p.waitForTimeout(2800); console.log('aim',await st());
  await p.keyboard.down('ArrowRight'); await p.keyboard.down('ArrowUp'); await p.waitForTimeout(900); await shot('4move'); await p.keyboard.up('ArrowRight'); await p.keyboard.up('ArrowUp'); await p.waitForTimeout(900);
  await p.keyboard.press('Space'); await p.waitForTimeout(1500); await shot('5grab'); await p.waitForTimeout(1500); await shot('6lift'); await p.waitForTimeout(6000); await shot('7after'); console.log('after',await st());
  /* forced good aim with the strong grip, to see a win */
  await p.evaluate(()=>{ const k=document.querySelector('#cwTake'); if(k) k.click(); }); await p.waitForTimeout(1500);
  for(let i=0;i<4;i++){ if((await st()).phase!=='idle'){ await p.waitForTimeout(3000); continue; }
    await p.evaluate(()=>{ CWU.state.u.m[CWU.state.u.d]=5; }); await p.click('#cwDrop',{force:true}); await p.waitForTimeout(3300);
    await p.evaluate(()=>{ const c=CWU.state; const t=c.pile.filter(q=>CW_X(q)).sort((a,b)=>b.y-a.y)[0]; function CW_X(q){ return q.k!=='golden'; } c.g.x=t.x; c.g.z=t.z; c.g.vx=c.g.vz=c.g.sx=c.g.sz=c.g.svx=c.g.svz=0; });
    await p.waitForTimeout(200); await shot('8aim'); await p.click('#cwDrop',{force:true}); await p.waitForTimeout(3000); await shot('9carry');
    let won=false; for(let j=0;j<20;j++){ await p.waitForTimeout(500); if(await p.$('#cwTake')){ won=true; break; } if((await st()).phase==='idle') break; }
    console.log('try',i,won,await st()); if(won){ await p.waitForTimeout(1400); await shot('10reveal'); await p.click('#cwTake',{force:true}); await p.waitForTimeout(700); await shot('11payout'); await p.waitForTimeout(3500); break; } }
  console.log('end',await st());
  await p.click('#cwCol',{force:true}); await p.waitForTimeout(1200); await shot('12col'); await p.click('#cwX',{force:true}); await p.waitForTimeout(600);
  await p.click('#cwRules',{force:true}); await p.waitForTimeout(1200); await shot('13rules'); await p.keyboard.press('Escape'); await p.waitForTimeout(600);
  await p.click('#cwView',{force:true}); await p.waitForTimeout(1200); await shot('14view');
  for(let i=0;i<6;i++){ await p.mouse.click(W/2,H*0.38); await p.waitForTimeout(150); } await p.waitForTimeout(250); await shot('15tilt'); await p.waitForTimeout(1800);
  /* leave during a paid play and come back */
  await p.click('#cwDrop',{force:true}); await p.waitForTimeout(3200); await p.click('#cwExit',{force:true}); await p.waitForTimeout(1400); await shot('16left'); console.log('left',await p.evaluate(()=>({active:CWU.state.active,on:document.body.classList.contains('cwOn')})));
  await p.click('#gCw',{force:true}); await p.waitForTimeout(2200); await shot('17back'); console.log('back',await st(),await p.evaluate(()=>document.querySelector('#cwDrop').textContent));
  console.log('UNTRANSLATED',JSON.stringify(await p.evaluate(()=>[...I18N.seen].filter(s=>/[A-Za-z]{3}/.test(s))))); console.log('errs',errs.slice(0,8)); await b.close(); })();
