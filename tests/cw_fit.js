/* claw machine: every control must stay on screen at common sizes */
const {chromium}=require('playwright');
(async()=>{ const b=await chromium.launch(); let bad=0; const errs=[];
  for(const [W,H] of [[320,568],[360,640],[375,667],[390,844],[430,932],[844,390],[667,375],[768,1024],[1280,800]]){ const p=await b.newPage({viewport:{width:W,height:H}}); p.on('pageerror',e=>errs.push(W+'x'+H+' '+e.message));
    await p.goto('http://127.0.0.1:9912/off.html#nointro'); await p.waitForTimeout(1200); await p.evaluate(()=>document.querySelector('#gCw').click()); await p.waitForTimeout(2200);
    await p.evaluate(()=>document.querySelector('#cwDrop').click()); await p.waitForTimeout(3000);
    const r=await p.evaluate(()=>{ const out=[]; for(const s of ['#cwExit','#cwBalB','#cwWin','#cwStick','#cwDrop','#cwSlot','#cwMeter','#cwCoins','#cwCol','#cwRules','#cwMsg','#cwView','#cwTimer']){ const r=document.querySelector(s).getBoundingClientRect(); if(r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1||r.width<8||r.height<4) out.push(s+' '+[r.left,r.top,r.right,r.bottom].map(Math.round)); }
      const hit=(a,b)=>{ const x=document.querySelector(a).getBoundingClientRect(), y=document.querySelector(b).getBoundingClientRect(); return x.left<y.right-2&&y.left<x.right-2&&x.top<y.bottom-2&&y.top<x.bottom-2; };
      for(const [a,b] of [['#cwStick','#cwSlot'],['#cwSlot','#cwDrop'],['#cwDrop','#cwCoins'],['#cwWin','#cwDrop'],['#cwWin','#cwStick'],['#cwCoins','#cwCol']]) if(hit(a,b)) out.push('overlap '+a+' '+b);
      const w=document.querySelector('#cwWin').getBoundingClientRect(); return {out,win:[Math.round(w.width),Math.round(w.height)]}; });
    if(r.out.length) bad++; console.log(W+'x'+H,'window',r.win.join('x'),r.out.length?r.out.join(' | '):'ok'); await p.screenshot({path:`/tmp/cw/fit_${W}x${H}.png`}); await p.close(); }
  console.log('bad sizes',bad,'errs',errs); await b.close(); })();
