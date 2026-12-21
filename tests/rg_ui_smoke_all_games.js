const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch(); const p=await b.newPage({viewport:{width:390,height:844}});
const errs=[]; p.on('pageerror',e=>errs.push(e.message+' @'+(e.stack||'').split('\n')[1])); 
await p.goto('http://127.0.0.1:9912/off.html#nointro'); await p.waitForTimeout(1500);
const click=s=>p.evaluate(s=>{ const e=[...document.querySelectorAll(s)].find(x=>x.offsetParent!==null)||document.querySelector(s); if(!e) return false; e.click(); return true; },s);
const txt=t=>p.evaluate(t=>{ const e=[...document.querySelectorAll('button')].find(x=>x.offsetParent&&(x.textContent.trim()===t||x.textContent.trim()===({Settings:'Настройки',Display:'Экран',Play:'Игра',Sound:'Звук'}[t]))); if(e){ e.click(); return true;} return false; },t);
const bal=()=>p.evaluate(()=>document.querySelector('#bal')?.textContent);
await click('#gSlots'); await p.waitForTimeout(1500);
await click('#btnMenu'); await p.waitForTimeout(800); console.log('menu:',await p.evaluate(()=>[...document.querySelectorAll('button')].filter(b=>b.offsetParent).map(b=>b.textContent.trim()).filter(Boolean).join(' | ')));
await p.screenshot({path:'/tmp/smoke_menu.png'});
for(const t of ['Settings']) console.log('click',t,await txt(t)); await p.waitForTimeout(800);
console.log('settings tabs:',await p.evaluate(()=>[...document.querySelectorAll('.sTabs button')].map(b=>b.textContent).join(',')));
for(const t of ['Display','Play','Sound']){ console.log('tab',t,await txt(t)); await p.waitForTimeout(300); }
await p.screenshot({path:'/tmp/smoke_set.png'}); await click('.modal .close, #modalClose, [aria-label=Close]'); await p.waitForTimeout(500);
// auto
await txt('Auto'); await p.waitForTimeout(600); await txt('10'); await txt('Start'); const seen=new Set(); for(let i=0;i<20;i++){ await p.waitForTimeout(1500); seen.add(await bal()); } console.log('auto balances',seen.size,[...seen].slice(0,6));
await click('#btnLobby'); await p.waitForTimeout(1500);
for(const [g,acts] of [['#gBj',['#bjDeal','#bjDealBtn']],['#gRl',['#rlSpin']],['#gCr',['#crStart','#crGo']],['#gPl',['#plDrop']]]){ await click(g); await p.waitForTimeout(1800); for(const a of acts) if(await click(a)) break; await p.waitForTimeout(4000); await click('header:not([hidden]) .ibtn[id$=Lobby]'); await p.waitForTimeout(1200); }
await click('#gCl'); await p.waitForTimeout(1500); await click('#clPull'); await p.waitForTimeout(6000);
console.log('final bal',await bal()); console.log('errs',errs); await b.close();})();
