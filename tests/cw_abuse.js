/* claw machine: double taps, reloads, leaving mid-play, tampered saves */
const {chromium}=require('playwright');
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:390,height:844}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  const load=async()=>{ await p.goto('about:blank'); await p.goto('http://127.0.0.1:9912/off.html#nointro'); await p.waitForTimeout(1200); };
  const open=async()=>{ await p.evaluate(()=>document.querySelector('#gCw').click()); await p.waitForTimeout(2400); };
  const bal=()=>p.evaluate(()=>{ const t=document.querySelector('#cwBalB').textContent; return +t.replace(/[^\d.]/g,''); });
  const tap=(s,n=1)=>p.evaluate(([s,n])=>{ for(let i=0;i<n;i++) document.querySelector(s).click(); },[s,n]);
  let fail=0; const ok=(c,n)=>{ console.log(c?'PASS':'FAIL',n); if(!c) fail++; };
  await load(); await open(); const b0=await bal();
  await tap('#cwDrop',8); await p.keyboard.press('Space'); await p.keyboard.press('Enter'); await p.waitForTimeout(600);
  await p.waitForTimeout(2800); let st=await p.evaluate(()=>({phase:CWU.state.phase,plays:CWU.state.u.plays}));
  ok(st.plays===1,'eight taps while paying charge one play (plays '+st.plays+')');
  if(st.phase!=='aim'){ console.log('phase',st.phase); await p.waitForTimeout(4000); }
  await load(); await open(); const b1=await bal(); ok(b1===b0-50000,'reload during aim keeps the charge once: '+b0+' -> '+b1);
  ok(await p.evaluate(()=>!!CWU.state.u.cred),'paid play survives a reload');
  await tap('#cwDrop'); await p.waitForTimeout(900); ok(await bal()===b1,'resuming a paid play costs nothing');
  /* force a sure win, then reload in the middle of the carry */
  await p.waitForTimeout(300);
  let tries=0, pend=null, before=0;
  while(!pend&&tries++<8){ const s=await p.evaluate(()=>CWU.state.phase); if(s==='idle'){ await p.evaluate(()=>{ CWU.state.u.m[CWU.state.u.d]=5; }); await tap('#cwDrop'); await p.waitForTimeout(3300); }
    await p.evaluate(()=>{ const c=CWU.state; const t=[...c.pile].filter(q=>q.k!=='golden'&&q.k!=='capsule').sort((a,b)=>b.y-a.y)[0]; c.g.x=t.x; c.g.z=t.z; c.g.vx=c.g.vz=c.g.sx=c.g.sz=c.g.svx=c.g.svz=0; });
    before=await bal(); await tap('#cwDrop',5); await p.waitForTimeout(500); pend=await p.evaluate(()=>CWU.state.u.pend); if(!pend) await p.waitForTimeout(8000); }
  ok(!!pend,'got a winning drop to interrupt');
  if(pend){ const owed=Math.round(50000*pend.mult); await load(); await open(); await p.waitForTimeout(1500); const after=await bal(); await p.evaluate(()=>document.querySelector('#cwTake')&&document.querySelector('#cwTake').click()); await p.waitForTimeout(3500);
    const a2=await bal(); ok(a2===before+owed,'interrupted win is paid exactly once: '+before+' + '+owed+' = '+a2);
    await load(); await open(); await p.waitForTimeout(2500); ok(await bal()===a2,'another reload pays nothing more'); }
  /* leaving while the claw is moving is refused */
  await tap('#cwDrop'); await p.waitForTimeout(3300); await tap('#cwDrop'); await p.waitForTimeout(700); await tap('#cwExit'); await p.waitForTimeout(900);
  ok(await p.evaluate(()=>CWU.state.active),'cannot leave mid-drop'); await p.waitForTimeout(9000);
  /* not enough money */
  await p.evaluate(()=>{ const t=document.querySelector('#cwTake'); if(t) t.click(); }); await p.waitForTimeout(4000);
  /* junk in the saved game */
  const key=await p.evaluate(()=>Object.keys(localStorage).find(k=>{ try{ return JSON.stringify(JSON.parse(localStorage[k])).includes('"cw"'); }catch(e){ return false; } }));
  ok(!!key,'claw progress is in the save ('+key+')');
  if(key){ await p.goto('about:blank'); await p.goto('http://127.0.0.1:9912/off.html#nointro'); await p.waitForTimeout(600);
    await p.evaluate(key=>{ const o=JSON.parse(localStorage[key]); const walk=v=>{ if(v&&typeof v==='object'){ if(v.cw){ v.cw={d:'<img src=x onerror=alert(1)>',m:'zz',col:{golden:'<b>',__proto__:{a:1}},pile:'no',pend:{k:'__proto__',mult:1e99},cred:{d:-9,strong:'yes'}}; return true; } return Object.values(v).some(walk); } return false; }; walk(o); window.__j=JSON.stringify(o); window.addEventListener('beforeunload',()=>localStorage.setItem(key,window.__j)); window.addEventListener('pagehide',()=>localStorage.setItem(key,window.__j)); localStorage.setItem(key,window.__j); },key);
    await load(); await open(); const j=await p.evaluate(()=>({d:CWU.state.u.d,pile:CWU.state.pile.length,pend:CWU.state.u.pend,cred:CWU.state.u.cred,img:!!document.querySelector('#claw img')}));
    ok(j.d===1&&j.pile===16&&!j.pend&&!j.img&&(!j.cred||(j.cred.d===0&&j.cred.strong===false)),'junk save is cleaned: '+JSON.stringify(j)); }
  console.log('failures',fail,'errs',errs); await b.close(); })();
