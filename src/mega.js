/* ============================== MEGA MACHINE 20 x 26 ============================== */
/* An admin gift: N free spins on a 20 reel x 50 row machine (portrait, made for phones: 520 symbols per spin). Wins are chains of the same symbol that start on reel 1 (any row) and may step one row up/down per reel. */
const MG_C=20, MG_R=26, MG_ASP=1, MG_SCAT=14, MG_K=450;
/* The icons are the exact artwork of the normal machine: the page's own SVG sprite, drawn once per symbol into a small canvas and stamped with drawImage. */
const MG_SPR={}; let mgSprBusy=false;
function mgSprites(){
  if(mgSprBusy) return; mgSprBusy=true;
  try{ const sp=[...document.querySelectorAll('svg')].find(e=>e.querySelector('symbol')); if(!sp){ mgSprBusy=false; return; } const inner=sp.innerHTML, N=256;
    MG_SYMS.forEach(s=>{ const svg='<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="'+N+'" height="'+N+'" viewBox="0 0 100 100">'+inner+'<use href="#s-'+s+'" xlink:href="#s-'+s+'" width="100" height="100"/></svg>';
      const img=new Image(); img.onload=()=>{ try{ const c=document.createElement('canvas'); c.width=c.height=N; c.getContext('2d').drawImage(img,0,0,N,N); MG_SPR[s]=c; }catch(e){} }; img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg); });
  }catch(e){ mgSprBusy=false; } }
const MG_SYMS=['SEVEN','DIAMOND','CROWN','BAR','BELL','LEMON','CHERRY','WILD','SCATTER'];
const MG_W={SEVEN:3,DIAMOND:5,CROWN:6.5,BAR:8.5,BELL:11,LEMON:15,CHERRY:17,WILD:2.4,SCATTER:1.5};
const MG_B={SEVEN:60,DIAMOND:30,CROWN:18,BAR:11,BELL:7,LEMON:3.5,CHERRY:2};
const MG_COL={SEVEN:'#ff3b3b',DIAMOND:'#5fe3ff',CROWN:'#ffd34d',BAR:'#e8e8f0',BELL:'#ffb02e',LEMON:'#f6ef4a',CHERRY:'#ff5577',WILD:'#c05bff',SCATTER:'#fff2a8'};
const mgWT=Object.values(MG_W).reduce((a,b)=>a+b,0);
function mgRnd(){ let x=Math.random()*mgWT; for(const s of MG_SYMS){ x-=MG_W[s]; if(x<0) return s; } return 'CHERRY'; }
function mgGridN(){ return Array.from({length:MG_C},()=>Array.from({length:MG_R},mgRnd)); }
/* FRENZY: the gift machine is rigged to be absurd. Symbols are weighted towards the rich ones plus lots of wilds, so every reel keeps extending several chains at once, and a spin is re-rolled until it pays at least MG_FLOOR x bet. */
const MG_WF={SEVEN:12,DIAMOND:12,CROWN:12,BAR:11,BELL:10,LEMON:9,CHERRY:9,WILD:32,SCATTER:2}, MG_FLOOR=2500;
const mgWFT=Object.values(MG_WF).reduce((a,b)=>a+b,0);
function mgRndF(){ let x=Math.random()*mgWFT; for(const s of MG_SYMS){ x-=MG_WF[s]; if(x<0) return s; } return 'CHERRY'; }
function mgGrid(){ let g,best=null,bt=-1; for(let i=0;i<30;i++){ g=Array.from({length:MG_C},()=>Array.from({length:MG_R},mgRndF)); const t=mgEval(g,1).total; if(t>=MG_FLOOR) return g; if(t>bt){ bt=t; best=g; } } return best; }
const mgPay=(sym,L,starts)=>MG_B[sym]*Math.pow(L-2,3.8)*Math.pow(starts,.3)/MG_K;
function mgEval(g,bet){
  const wins=[]; let total=0;
  for(const sym of Object.keys(MG_B)){
    let set=[]; for(let r=0;r<MG_R;r++) if(g[0][r]===sym) set.push(r); if(!set.length) continue;
    const starts=set.length, path=[set]; let L=1;
    while(L<MG_C){ const nx=[]; for(let r=0;r<MG_R;r++){ const c=g[L][r]; if(c!==sym&&c!=='WILD') continue; if(set.some(q=>Math.abs(q-r)<=1)) nx.push(r); } if(!nx.length) break; path.push(nx); set=nx; L++; }
    if(L<3) continue;
    const amount=Math.floor(Math.min(sym==='SEVEN'&&L>=MG_C?bet*20000:bet*mgPay(sym,L,starts),bet*20000)); wins.push({sym,L,starts,amount,path}); total+=amount;
  }
  let scat=0; for(const c of g) for(const s of c) if(s==='SCATTER') scat++;
  const sp=scat>=MG_SCAT?Math.floor(bet*(scat-MG_SCAT+10)*6):0, extra=scat>=MG_SCAT?8+Math.floor((scat-MG_SCAT)/2)*3:0;
  wins.sort((a,b)=>b.amount-a.amount);
  return {wins,total:total+sp,lineTotal:total,scat,scatPay:sp,extra};
}
function mgForced(mode){
  const g=mgGridN(), row=4+Math.floor(Math.random()*(MG_R-8));
  const lay=(sym,len)=>{ for(let c=0;c<MG_C;c++) for(let r=0;r<MG_R;r++) if(g[c][r]===sym||g[c][r]==='WILD'||g[c][r]==='SCATTER') g[c][r]=['LEMON','CHERRY','BELL','BAR'][(c+r)%4]; for(let c=0;c<len;c++) g[c][row]=sym; if(len<MG_C) for(let r=0;r<MG_R;r++) if(g[len][r]===sym||Math.abs(r-row)<=1) g[len][r]='CHERRY'===sym?'LEMON':'CHERRY'; };
  switch(mode){
    case 'jackpot': lay('SEVEN',MG_C); break;
    case 'big': lay('DIAMOND',14); break;
    case 'medium': lay('CROWN',11); break;
    case 'scatter': { let n=0; for(const c of g) for(const q of c) if(q==='SCATTER') n++; while(n<MG_SCAT+3){ const c=Math.floor(Math.random()*MG_C), r=Math.floor(Math.random()*MG_R); if(g[c][r]!=='SCATTER'){ g[c][r]='SCATTER'; n++; } } break; }
    case 'dud': for(let c=0;c<MG_C;c++) for(let r=0;r<MG_R;r++){ g[c][r]=['LEMON','CHERRY','BELL','BAR','CROWN'][(c*2+r)%5]; } break;
  }
  return g;
}
window.MGK={eval:mgEval,grid:mgGrid,gridN:mgGridN,forced:mgForced};
setTimeout(()=>{ MGK.offer=megaOffer; MGK.open=megaOpen; MGK.state=mg; },0);

const mg={active:false,offering:false,left:0,bet:0,total:0,done:0,grid:null,busy:false,auto:false,turbo:false,z:1,zt:1,cx:0,cy:0,W:0,H:0,dpr:1,raf:0,cols:[],hl:null,intro:null,drag:null,floats:[],prev:'slots',parents:null,ending:false,stars:null,lastStop:0,follow:true,zi:0,plan:null,t0:0,seed:0,landed:0,scN:0};
const MG_ZOOMS=[0,2.5,5];   /* 0 = whole machine */
const mgFitZ=()=>Math.min(1,(mg.H*.97)/(MG_R*(mg.W/MG_C)*MG_ASP));
const mgZT=()=>MG_ZOOMS[mg.zi]||mgFitZ();
const mgZLabel=()=>MG_ZOOMS[mg.zi]?MG_ZOOMS[mg.zi]+'x':'All';

/* ---------- mount ---------- */
function mgMount(){ mgSprites(); const w=document.createElement('div');
  w.innerHTML=`<div id="mega" hidden><div id="megafx"></div><div class="mgBg"></div>
   <header class="mgH"><div class="mgT"><b>20 &times; 26</b><small>MEGA MACHINE</small></div><div class="mgS"><span id="mgLeft">0</span><small>spins left</small></div><div class="mgS"><span id="mgTot">$0</span><small>won</small></div><button class="ibtn" id="mgExit" type="button" aria-label="Leave">&#x2715;</button></header>
   <div class="mgBoard"><canvas id="mgCv"></canvas><div class="mgHint" id="mgHint">Drag to look around &middot; tap the mini map to jump</div></div>
   <div class="mgMsg" id="mgMsg">Drag the board to look around</div>
   <div class="mgFeed" id="mgFeed"></div>
   <footer class="mgF"><div class="mgBal"><small>Balance</small><b class="gbal"></b></div><div class="mgBtns"><button class="chip" id="mgZoom" type="button">Zoom x1</button><button class="chip" id="mgAuto" type="button">Auto</button><button class="chip gold" id="mgSpin" type="button">Spin</button></div></footer>
   <div class="mgEnd" id="mgEnd"><div class="mgCard"><small>MEGA MACHINE COMPLETE</small><b id="mgEndAmt">$0</b><span id="mgEndSub"></span><button class="chip gold" id="mgEndBtn" type="button">Back to the game</button></div></div></div>`;
  document.body.appendChild(w.firstChild);
  $('#mgSpin').onclick=()=>{ wake(); mgSpin(); };
  $('#mgAuto').onclick=()=>{ wake(); Snd.click(); mg.auto=!mg.auto; mgPaint(); if(mg.auto) mgSpin(); };
  $('#mgZoom').onclick=()=>{ wake(); Snd.click(); mg.zi=(mg.zi+1)%MG_ZOOMS.length; mg.zt=mgZT(); mg.follow=true; mgPaint(); };
  let sure=0; $('#mgExit').onclick=()=>{ wake(); if(mg.busy||mg.ending) return; const n=Date.now(); if(n-sure<2500){ mgFinish(true); } else { sure=n; toast('Tap again to leave. Spins left will be lost'); } };
  $('#mgEndBtn').onclick=()=>mgClose();
  const cv=$('#mgCv'), mmHit=e=>{ const r=cv.getBoundingClientRect(), m=mgMM(), x=e.clientX-r.left, y=e.clientY-r.top; return mg.mmOn&&x>=m.x-6&&x<=m.x+m.w+6&&y>=m.y-6&&y<=m.y+m.h+6?{c:(x-m.x)/m.w*MG_C,r:(y-m.y)/m.h*MG_R}:null; };
  const jump=h=>{ mg.cx=h.c; mg.cy=h.r; mgClamp(); };
  cv.addEventListener('pointerdown',e=>{ if(mg.intro) return; mg.follow=false; const h=mmHit(e); if(h){ mg.drag={mm:1}; jump(h); } else mg.drag={x:e.clientX,y:e.clientY,cx:mg.cx,cy:mg.cy}; try{ cv.setPointerCapture(e.pointerId); }catch(_){} const hint=$('#mgHint'); if(hint) hint.classList.add('off'); });
  cv.addEventListener('pointermove',e=>{ const d=mg.drag; if(!d) return; if(d.mm){ const r=cv.getBoundingClientRect(), m=mgMM(); jump({c:(e.clientX-r.left-m.x)/m.w*MG_C,r:(e.clientY-r.top-m.y)/m.h*MG_R}); return; } const {cw,ch}=mgDims(); mg.cx=d.cx-(e.clientX-d.x)/cw; mg.cy=d.cy-(e.clientY-d.y)/ch; mgClamp(); });
  const up=()=>{ mg.drag=null; }; cv.addEventListener('pointerup',up); cv.addEventListener('pointercancel',up);
  if(window.ResizeObserver) new ResizeObserver(()=>mgSize()).observe(cv); addEventListener('resize',mgSize);
  const g=$('.games'); void g; }
mgMount();
function mgSize(){ const cv=$('#mgCv'); if(!cv) return; const r=cv.getBoundingClientRect(); if(r.width<10||r.height<10) return; mg.dpr=Math.min(LITE?1:2,devicePixelRatio||1); mg.W=r.width; mg.H=r.height; cv.width=Math.round(r.width*mg.dpr); cv.height=Math.round(r.height*mg.dpr); }
function mgDims(){ const cw=(mg.W/MG_C)*mg.z, ch=cw*MG_ASP; return {cw,ch}; }
/* camera centre (mg.cx, mg.cy) is in cell units; the board is centred when it is smaller than the view */
function mgClamp(){ const {cw,ch}=mgDims(), vc=mg.W/cw, vr=mg.H/ch; mg.cx=vc>=MG_C?MG_C/2:Math.max(vc/2,Math.min(MG_C-vc/2,mg.cx)); mg.cy=vr>=MG_R?MG_R/2:Math.max(vr/2,Math.min(MG_R-vr/2,mg.cy)); }
function mgMM(){ const w=MG_C*2.3, h=MG_R*2.3; return {x:mg.W-w-8,y:8,w,h}; }
function mgPaint(){ $('#mgLeft').textContent=mg.left; $('#mgTot').textContent=fmt(mg.total); $('#mgAuto').classList.toggle('on',mg.auto); $('#mgAuto').textContent=mg.auto?'Stop':'Auto'; $('#mgZoom').textContent='Zoom '+mgZLabel(); const b=$('#mgSpin'); b.disabled=mg.busy||mg.left<=0||!!mg.intro||mg.ending; $('#mgZoom').disabled=$('#mgAuto').disabled=!!mg.intro; b.textContent=mg.busy?'...':'Spin'; }

/* ---------- offer ("Are you crazy?") ---------- */
function mgIdle(){ return !state.busy&&!state.fs&&!mg.active&&!mg.offering&&!(typeof gmBusy==='function'&&gmBusy())&&!(typeof bj!=='undefined'&&bj.busy)&&!document.body.classList.contains('dbg'); }
function megaOffer(n,resume){ n=Math.max(1,Math.min(500,Math.floor(n)||0)); if(!n||mg.offering||mg.active) return;
  let tries=0; const go=()=>{ if(!mgIdle()){ if(++tries<90) setTimeout(go,1500); return; } mg.offering=true; wake(); Snd.click(); Hap.go([30,40,30]);
    let yes=false; openModal({title:'Are you crazy?',html:`<p>${resume?'You still have':'You got'} <b>${n}</b> free spin${n===1?'':'s'} on the <b>20 &times; 26</b> machine.</p><p class="big" style="text-align:center">Are you crazy enough?</p>`,
      actions:[{id:'mgyes',label:'Yes, I am crazy',cls:'btn gold',fn:()=>{ yes=true; closeModal(); }}],
      onClose:()=>{ mg.offering=false; if(yes){ megaOpen(n); } else { try{ ui.mg=null; save(); }catch(_){} toast('Maybe next time'); } } });
    ui.mg={left:n,bet:state.bet}; save(); }; go(); }

/* ---------- open / run / close ---------- */
function megaOpen(n){ if(mg.active) return; mg.active=true; mg.prev=game; mg.left=n; mg.bet=Math.max(1,state.bet); mg.total=0; mg.done=0; mg.busy=false; mg.auto=false; mg.ending=false; mg.zi=0; mg.zt=1; mg.hl=null; mg.mmOn=false; mg.cx=MG_C/2; mg.cy=MG_R/2; mg.floats=[]; mg.cols=Array.from({length:MG_C},(_,i)=>({i,mode:'idle',u:null,old:null,fin:null}));
  mg.grid=mgGridN(); ui.mg={left:n,bet:mg.bet}; save();
  const el=$('#mega'); el.hidden=false; el.className='opening'; $('#mgEnd').classList.remove('on'); $('#mgFeed').innerHTML=''; $('#mgMsg').textContent='Hold on tight...';
  const host=$('#megafx'); mg.parents=['banner','flash','ring','rays'].map(id=>{ const e=$('#'+id); const p=e.parentNode, nx=e.nextSibling; host.appendChild(e); return [e,p,nx]; });
  game='mega'; document.body.classList.add('mgOn'); mgSize(); mgPaint(); renderHUD();
  const T=performance.now(); mg.z=14; mg.intro={t0:T+450,dur:4200}; mgPaint(); $('#mgHint').classList.add('off'); mgClamp(); mgLoop();
  Snd.setMode&&Snd.setMode('fs'); for(let i=0;i<9;i++) setTimeout(()=>{ Snd.tone&&Snd.tone(110*Math.pow(2,i/4),.5,'sawtooth',.03); },500+i*330); Hap.go(Array.from({length:14},(_,i)=>[12+i*4,60]).flat()); setTimeout(()=>{ flash(); shake(1.4); Snd.win&&Snd.win('big'); },500+3300);
  setTimeout(()=>{ el.className='on'; mg.intro=null; mg.z=1; mg.zt=1; mgClamp(); $('#mgHint').classList.remove('off'); $('#mgMsg').textContent='Press Spin. Drag to look around, Zoom to get closer'; mgPaint(); if(mg.left>0) {} },450+4200+500); }
function mgClose(){ if(!mg.active) return; const el=$('#mega'); el.className='closing'; Snd.click(); setTimeout(()=>{ el.hidden=true; el.className=''; mg.active=false; mg.auto=false; document.body.classList.remove('mgOn'); (mg.parents||[]).forEach(([e,p,nx])=>{ if(nx&&nx.parentNode===p) p.insertBefore(e,nx); else p.appendChild(e); }); mg.parents=null; game=mg.prev||'slots'; Snd.setMode&&Snd.setMode('base'); state.balShown=state.bal; renderHUD(); lobbyStats&&lobbyStats(); save(); },900); }
async function mgFinish(early){ if(mg.ending) return; mg.ending=true; mg.auto=false; ui.mg=null; save();
  const el=$('#mgEnd'); $('#mgEndSub').textContent=(early?'You left early. ':'')+mg.done+' spin'+(mg.done===1?'':'s')+' played'+(mg.left>0?', '+mg.left+' unused':''); $('#mgEndAmt').textContent=fmt(0); el.classList.add('on'); Snd.win&&Snd.win(mg.total>mg.bet*mg.done*10?'mega':'big'); flash(); burst(50,innerWidth/2,innerHeight/2,12,'conf'); coinRain(2200);
  const t0=performance.now(), tot=mg.total; (function s(n){ const k=Math.min(1,(n-t0)/2200); $('#mgEndAmt').textContent=fmt(Math.floor(tot*easeOut3(k))); if(k<1) requestAnimationFrame(s); else $('#mgEndAmt').textContent=fmt(tot); })(t0); mgPaint(); }
const mgWait=ms=>new Promise(r=>setTimeout(r,ms));
async function mgSpin(){ if(!mg.active||mg.busy||mg.left<=0||mg.ending||mg.intro) return; mg.busy=true; mg.left--; mg.done++; { const h=$('#mgHint'); if(h) h.classList.add('off'); } ui.mg={left:mg.left,bet:mg.bet}; mg.hl=null; $('#mgFeed').innerHTML=''; mgPaint();
  const mode=GMF.mg; if(mode&&!GMF.mgSticky){ GMF.mg=null; window.__dbgRefresh&&__dbgRefresh(); }
  const grid=mode?mgForced(mode):mgGrid(), ev=mgEval(grid,mg.bet), old=mg.grid; mg.grid=grid; mg.seed++; mg.landed=0; mg.scN=0; mg.plan=mgPlan(grid); mg.t0=performance.now()+60; mg.follow=true;
  mg.cols.forEach((c,i)=>{ c.mode='spin'; c.u=mg.plan[i]; c.old=old[i]; c.fin=grid[i]; });
  $('#mgMsg').textContent='Spinning 520 symbols...'; Snd.spinStart&&Snd.spinStart(); Hap.go([22,40,32,40,22]);
  const total=Math.max(...mg.plan.map(u=>u.start+u.T))+MG_SETTLE+260; await mgWait(total+60); Snd.whirrStop&&Snd.whirrStop(); Snd.tensionStop&&Snd.tensionStop();
  const bet=mg.bet, before=state.bal, pay=Math.max(0,Math.min(ev.total,9e17-state.bal)); mg.hl={ev,t:performance.now()};
  if(pay>0){ state.bal+=pay; S.paid=(S.paid||0)+pay; if(pay>S.best) S.best=pay; S.mgWon=(S.mgWon||0)+pay; }
  S.mgSpins=(S.mgSpins||0)+1; mg.total+=pay; if(ev.extra) mg.left+=ev.extra;
  mgFeed(ev); mgPaint(); renderHUD(); save();
  const tier=tierOf(pay,bet), lvl=pay>0?TIERS[tier][1]:0;
  $('#mgMsg').textContent=pay>0?ev.wins.length+' win'+(ev.wins.length===1?'':'s')+(ev.scat>=MG_SCAT?' + '+ev.scat+' scatters (+'+ev.extra+' spins)':'')+'  ·  '+fmt(pay):'No chain this time';
  if(pay>0){ mg.floats.push({t:performance.now(),txt:'+'+fmt(pay),big:1+lvl*.3}); const c=frameCenter(); burst(Math.round(6+lvl*14),c.x,c.y,7+lvl*3,lvl>=1?'coin':'spark'); Snd.win&&Snd.win(tier); Hap.go(Hap.winP(tier)); if(lvl>=.65) shake(lvl*.6); }
  if(pay>=bet*80){ await gmWin(pay,bet,before); } else if(pay>0) tweenBal(state.bal,500);
  await mgWait(pay>0?(mg.auto?500:900):200);
  mg.busy=false; mgPaint();
  if(mg.left<=0){ await mgWait(500); mgFinish(); } else if(mg.auto&&mg.active&&!mg.ending) setTimeout(mgSpin,300); }
function mgFeed(ev){ const f=$('#mgFeed'); f.innerHTML=''; ev.wins.slice(0,5).forEach(w=>{ const d=document.createElement('div'); const i=document.createElement('i'); i.style.background=MG_COL[w.sym]; const a=document.createElement('span'); a.textContent=w.sym.charAt(0)+w.sym.slice(1).toLowerCase()+' ×'+w.L+(w.starts>1?'  ('+w.starts+' starts)':''); const b=document.createElement('b'); b.textContent='+'+fmt(w.amount); d.append(i,a,b); f.appendChild(d); }); if(ev.wins.length>5){ const d=document.createElement('div'); d.className='more'; d.textContent='+ '+(ev.wins.length-5)+' more chains'; f.appendChild(d); } if(ev.scatPay){ const d=document.createElement('div'); const i=document.createElement('i'); i.style.background=MG_COL.SCATTER; const a=document.createElement('span'); a.textContent=ev.scat+' scatters'; const b=document.createElement('b'); b.textContent='+'+fmt(ev.scatPay); d.append(i,a,b); f.appendChild(d); } }


/* ---------- reel physics: the same motion as the normal machine (pull-back, acceleration, cruise, ease-out landing, overshoot, anticipation) ---------- */
const MG_TP=120, MG_TA=260, MG_SETTLE=260;
function mgPlan(grid){
  const scat=grid.map(c=>c.filter(s=>s==='SCATTER').length), tot=scat.reduce((a,b)=>a+b,0), near=tot>=MG_SCAT-4, plan=[]; let prev=0;
  for(let c=0;c<MG_C;c++){
    const start=c*55; let stop=Math.max(1150+c*85,prev+85), dB=680, p=3, hot=null;
    if(near&&c>=MG_C-6){ const ext=560; stop=Math.max(stop,prev+ext); dB=ext; p=5; hot={ext,strong:c>=MG_C-3}; }
    stop=Math.max(stop,start+MG_TP+MG_TA+dB+80);
    const T=stop-start, dAc=T-MG_TP-MG_TA-dB, pull=.2, sum=MG_TA/2+dAc+dB/p, N=Math.max(MG_R+10,Math.round(.028*sum-pull)), v=(N+pull)/sum;
    plan.push({c,start,stop,T,dAc,dB,p,hot,N,v,pull,landed:false,landT:0,lastD:0,d:0,lv:0,hotOn:false});
    prev=stop; }
  return plan;
}
function mgD(u,t){
  if(t<=0) return 0; if(t<MG_TP) return -u.pull*easeOut2(t/MG_TP);
  let yb=-u.pull, tt=t-MG_TP; if(tt<MG_TA){ const k=tt/MG_TA; return yb+u.v*MG_TA*k*k/2; }
  yb+=u.v*MG_TA/2; tt-=MG_TA; if(tt<u.dAc) return yb+u.v*tt;
  yb+=u.v*u.dAc; tt-=u.dAc; const k=Math.min(1,tt/u.dB); return yb+(u.v*u.dB/u.p)*(1-Math.pow(1-k,u.p));
}
/* what symbol sits at strip index j of a spinning column: the old board, filler, then the new board */
function mgStripSym(col,j){ const u=col.u; if(j>=u.N&&j<u.N+MG_R) return col.old[j-u.N]; if(j>=0&&j<MG_R) return col.fin[j]; return mgHash(col.i,j+mg.seed*977); }
function mgLand(c,now){
  const col=mg.cols[c], u=col.u; u.landed=true; u.landT=now; col.mode='settle'; mg.landed++;
  Snd.reelStop&&Snd.reelStop(c%5); Hap.go([10]);
  const n=col.fin.filter(s=>s==='SCATTER').length; if(n){ mg.scN+=n; Snd.scatter&&Snd.scatter(Math.min(12,Math.round(mg.scN/3))); }
  if(col.fin.includes('WILD')) Snd.wildLand&&Snd.wildLand();
  if(u.hot){ u.hotOn=false; Snd.tensionStop&&Snd.tensionStop(); }
  const nx=mg.plan[c+1]; if(nx&&nx.hot){ nx.hotOn=true; Snd.tensionStart&&Snd.tensionStart(nx.hot.ext/1000,nx.hot.strong); }
  if(mg.landed===MG_C){ Snd.whirrStop&&Snd.whirrStop(); }
}

/* ---------- drawing ---------- */
function mgSym(x,s,cx,cy,w,h,a){ const r=Math.min(w,h*1.25)*.4; x.globalAlpha=a; const col=MG_COL[s]; x.fillStyle=col; x.strokeStyle=col;
  const spr=MG_SPR[s]; if(spr&&w>=5){ const z=Math.min(w,h)*.94; x.drawImage(spr,cx-z/2,cy-z/2,z,z); x.globalAlpha=1; return; }
  if(w<9){ x.fillRect(cx-r*.85,cy-r*.85,r*1.7,r*1.7); x.globalAlpha=1; return; }
  switch(s){
    case 'SEVEN': if(r>5){ x.font='900 '+(r*2.3)+'px Georgia,serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText('7',cx,cy+r*.1); } else x.fillRect(cx-r,cy-r*1.1,r*2,r*2.2); break;
    case 'DIAMOND': x.beginPath(); x.moveTo(cx,cy-r*1.15); x.lineTo(cx+r,cy); x.lineTo(cx,cy+r*1.15); x.lineTo(cx-r,cy); x.closePath(); x.fill(); break;
    case 'CROWN': x.beginPath(); x.moveTo(cx-r,cy+r*.8); x.lineTo(cx-r,cy-r*.5); x.lineTo(cx-r*.5,cy+r*.1); x.lineTo(cx,cy-r*.8); x.lineTo(cx+r*.5,cy+r*.1); x.lineTo(cx+r,cy-r*.5); x.lineTo(cx+r,cy+r*.8); x.closePath(); x.fill(); break;
    case 'BAR': x.fillRect(cx-r,cy-r*.55,r*2,r*1.1); if(r>6){ x.fillStyle='#1a1a22'; x.font='800 '+(r*.9)+'px sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText('BAR',cx,cy+r*.04); } break;
    case 'BELL': x.beginPath(); x.moveTo(cx-r,cy+r*.7); x.quadraticCurveTo(cx-r*.9,cy-r*.2,cx,cy-r*.95); x.quadraticCurveTo(cx+r*.9,cy-r*.2,cx+r,cy+r*.7); x.closePath(); x.fill(); x.beginPath(); x.arc(cx,cy+r*.85,r*.22,0,6.283); x.fill(); break;
    case 'LEMON': x.beginPath(); x.ellipse(cx,cy,r*1.05,r*.72,-.5,0,6.283); x.fill(); break;
    case 'CHERRY': x.beginPath(); x.arc(cx-r*.5,cy+r*.45,r*.5,0,6.283); x.arc(cx+r*.5,cy+r*.55,r*.5,0,6.283); x.fill(); x.strokeStyle='#5fd16a'; x.lineWidth=Math.max(1,r*.18); x.beginPath(); x.moveTo(cx-r*.5,cy+r*.2); x.quadraticCurveTo(cx,cy-r,cx+r*.15,cy-r*.9); x.moveTo(cx+r*.5,cy+r*.3); x.quadraticCurveTo(cx+r*.4,cy-r*.5,cx+r*.15,cy-r*.9); x.stroke(); break;
    case 'WILD': x.beginPath(); x.arc(cx,cy,r,0,6.283); x.fill(); if(r>6){ x.fillStyle='#fff'; x.font='900 '+(r*1.2)+'px sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText('W',cx,cy+r*.06); } break;
    case 'SCATTER': x.beginPath(); for(let i=0;i<10;i++){ const rr=i%2?r*.45:r*1.15, an=-Math.PI/2+i*Math.PI/5; x.lineTo(cx+Math.cos(an)*rr,cy+Math.sin(an)*rr); } x.closePath(); x.fill(); break;
  } x.globalAlpha=1; }
const mgHash=(c,k)=>{ let h=(c*374761393+k*668265263)>>>0; h=(h^(h>>>13))*1274126177>>>0; return MG_SYMS[(h^(h>>>16))%MG_SYMS.length]; };
function mgDraw(now,dt){ const cv=$('#mgCv'); if(!cv||!mg.W) return; const x=cv.getContext('2d'), W=mg.W, H=mg.H; x.setTransform(mg.dpr,0,0,mg.dpr,0,0); x.clearRect(0,0,W,H);
  const fit=mgFitZ(); mg.zt=mgZT();
  /* camera */
  if(mg.intro){ const k=Math.max(0,Math.min(1,(now-mg.intro.t0)/mg.intro.dur)), ease=q=>q<.5?4*q*q*q:1-Math.pow(-2*q+2,3)/2;
    if(k<.78){ const q=ease(k/.78); mg.z=fit*Math.pow(14/fit,1-q); mg.introK=q; } else { const q=ease((k-.78)/.22); mg.z=fit+(1-fit)*q; mg.introK=1; }
    mg.cx=MG_C/2; mg.cy=MG_R/2; }
  else { mg.introK=1; mg.z+=(mg.zt-mg.z)*Math.min(1,dt*6); if(Math.abs(mg.zt-mg.z)<.003) mg.z=mg.zt; const {cw,ch}=mgDims(), vc=W/cw, vr=H/ch;
    if(mg.follow&&mg.z>fit*1.25&&!mg.drag){ let tx=null, ty=null;
      if(mg.busy){ let col=0; for(let c=0;c<MG_C;c++) if(mg.cols[c].mode==='spin'){ col=c; break; } tx=col+vc*.1; }
      else if(mg.hl){ const w0=mg.hl.ev.wins[0]; if(w0){ tx=w0.L/2; let a=0,n=0; w0.path.forEach(rows=>rows.forEach(r=>{ a+=r; n++; })); ty=a/n; } }
      const sp=Math.min(1,dt*(mg.busy?3:1.7)); if(tx!=null) mg.cx+=(tx-mg.cx)*sp; if(ty!=null) mg.cy+=(ty-mg.cy)*sp; } }
  mgClamp(); const {cw,ch}=mgDims(), k=mg.introK, bx=W/2+(0-mg.cx)*cw, oy=H/2-mg.cy*ch, rowY=r=>oy+r*ch;
  mg.mmOn=!mg.intro&&mg.z>fit*1.25;
  /* backdrop stars */
  if(!mg.stars||mg.stars.w!==W){ mg.stars={w:W,a:Array.from({length:LITE?20:50},()=>({x:Math.random()*W,y:Math.random()*H,s:.5+Math.random()*1.4,p:Math.random()*6}))}; }
  x.save(); mg.stars.a.forEach(s=>{ x.globalAlpha=.2+.5*Math.abs(Math.sin(now/1100+s.p)); x.fillStyle='#d9e6ff'; x.beginPath(); x.arc(s.x,s.y,s.s,0,6.283); x.fill(); }); x.restore();
  /* board glow */
  { const bw=cw*MG_C, bh=ch*MG_R, gr=x.createLinearGradient(0,oy,0,oy+bh); gr.addColorStop(0,'rgba(160,110,255,.18)'); gr.addColorStop(.5,'rgba(255,90,200,.10)'); gr.addColorStop(1,'rgba(80,200,255,.14)'); x.fillStyle=gr; x.fillRect(bx-3,oy-3,bw+6,bh+6); x.strokeStyle='rgba(255,214,120,.6)'; x.lineWidth=1.5; x.shadowColor='rgba(255,214,120,.9)'; x.shadowBlur=14; x.strokeRect(bx-3,oy-3,bw+6,bh+6); x.shadowBlur=0; }
  const c0=Math.max(0,Math.floor(mg.cx-W/2/cw)-1), c1=Math.min(MG_C-1,Math.ceil(mg.cx+W/2/cw)+1), r0=Math.max(0,Math.floor(mg.cy-H/2/ch)-1), r1=Math.min(MG_R-1,Math.ceil(mg.cy+H/2/ch)+1), gap=Math.max(.4,cw*.06);
  const win=mg.hl?mg.hl.ev:null, wset=new Set(); if(win) win.wins.forEach(w=>w.path.forEach((rows,c)=>rows.forEach(r=>wset.add(c*64+r))));
  const hlA=win?.55+.45*Math.sin(now/170):0, small=cw<9;
  for(let c=c0;c<=c1;c++){ const col=mg.cols[c], px=bx+c*cw;
    if(col&&(col.mode==='spin'||col.mode==='settle')){ x.globalAlpha=1; const u=col.u, t=now-mg.t0-u.start; let d;
      if(col.mode==='settle'){ const q=Math.min(1,(now-u.landT)/MG_SETTLE); d=u.N+.1*Math.sin(q*Math.PI)*(1-q); if(q>=1){ col.mode='stop'; } }
      else { d=mgD(u,t); if(t>=u.T) mgLand(c,now); }
      const rem=u.N-d, sp=Math.abs(d-u.lastD)/Math.max(.001,dt); u.lastD=d; u.lv=col.mode==='spin'?(sp>22?3:sp>11?2:sp>4.5?1:0):0; const lv=u.lv, ghost=lv>=2&&!LITE&&cw>=9;
      x.save(); x.beginPath(); x.rect(px,oy,cw,ch*MG_R); x.clip(); const j0=Math.floor(r0+rem)-1, j1=Math.ceil(r1+rem)+1;
      for(let j=j0;j<=j1;j++){ const sy=oy+(j-rem)*ch, sym=mgStripSym(col,j), pop=col.mode==='settle'||col.mode==='stop'?Math.max(0,1-(now-u.landT)/320):0, special=pop>0&&(sym==='WILD'||sym==='SCATTER'||sym==='SEVEN');
        x.fillStyle=lv?'rgba(30,22,60,.6)':'rgba(14,12,34,.72)'; x.fillRect(px+gap/2,sy+gap/2,cw-gap,ch-gap);
        if(special){ x.save(); x.translate(px+cw/2,sy+ch/2); x.scale(1+.28*pop,1-.2*pop); x.shadowColor='#fff3b8'; x.shadowBlur=14*pop; mgSym(x,sym,0,0,cw,ch,1); x.restore(); }
        else if(ghost){ const off=lv*.16*ch; mgSym(x,sym,px+cw/2,sy+ch/2-off,cw,ch,.2); mgSym(x,sym,px+cw/2,sy+ch/2+off,cw,ch,.2); mgSym(x,sym,px+cw/2,sy+ch/2,cw,ch,.62); }
        else mgSym(x,sym,px+cw/2,sy+ch/2,cw,ch,lv?[.92,.8,.66,.55][lv]:.95); }
      if(lv){ const lg=x.createLinearGradient(0,oy,0,oy+ch*MG_R); lg.addColorStop(0,'rgba(180,140,255,.20)'); lg.addColorStop(.5,'rgba(255,255,255,'+(.03*lv)+')'); lg.addColorStop(1,'rgba(180,140,255,.20)'); x.fillStyle=lg; x.fillRect(px,oy,cw,ch*MG_R); }
      if(u.hotOn&&col.mode==='spin'){ x.strokeStyle='rgba(255,226,140,'+(.5+.5*Math.sin(now/90))+')'; x.lineWidth=2; x.shadowColor='#ffd34d'; x.shadowBlur=16; x.strokeRect(px+1,oy+1,cw-2,ch*MG_R-2); }
      x.restore(); continue; }
    const bounce=0, by=0;
    for(let r=r0;r<=r1;r++){ let alpha=1; if(mg.intro){ const dx=(c-(MG_C-1)/2)/(MG_C/2), dy=(r-(MG_R-1)/2)/(MG_R/2); alpha=Math.max(0,Math.min(1,(k*1.7-Math.hypot(dx,dy))/.4)); if(alpha<=0) continue; }
      const py=rowY(r)+by, s=mg.grid?mg.grid[c][r]:mgHash(c,r), inWin=wset.has(c*64+r); x.globalAlpha=alpha;
      x.fillStyle=inWin?`rgba(255,226,140,${.18+.3*hlA})`:'rgba(14,12,34,.72)'; x.fillRect(px+gap/2,py+gap/2,cw-gap,ch-gap);
      if(inWin&&!small){ x.save(); x.shadowColor='#ffd978'; x.shadowBlur=8; x.strokeStyle='rgba(255,226,140,.85)'; x.lineWidth=Math.max(.8,cw*.05); x.strokeRect(px+gap/2,py+gap/2,cw-gap,ch-gap); x.restore(); }
      mgSym(x,s,px+cw/2,py+ch/2,cw,ch,(inWin?1:.92)*alpha); }
  }
  x.globalAlpha=1;
  /* win lines */
  if(win){ win.wins.slice(0,12).forEach((w,wi)=>{ const pts=[]; let prev=null; w.path.forEach((rows,c)=>{ let r=rows[0]; if(prev!=null) r=rows.reduce((b,q)=>Math.abs(q-prev)<Math.abs(b-prev)?q:b,rows[0]); prev=r; pts.push([bx+c*cw+cw/2,rowY(r)+ch/2]); }); x.save(); x.strokeStyle=MG_COL[w.sym]; x.lineWidth=Math.max(1.3,cw*.13); x.lineJoin='round'; x.shadowColor=MG_COL[w.sym]; x.shadowBlur=10; x.globalAlpha=.5+.4*Math.sin(now/200+wi); x.beginPath(); pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])); x.stroke(); x.restore(); }); }
  /* mini map: the whole 20 x 26 board at a glance, wins in gold, the camera as a frame; tap or drag it to jump */
  if(mg.mmOn){ const m=mgMM(), u=m.w/MG_C, v=m.h/MG_R; x.save(); x.globalAlpha=.9; x.fillStyle='rgba(6,3,20,.78)'; x.fillRect(m.x-3,m.y-3,m.w+6,m.h+6); x.strokeStyle='rgba(255,214,120,.55)'; x.lineWidth=1; x.strokeRect(m.x-3,m.y-3,m.w+6,m.h+6);
    for(let c=0;c<MG_C;c++) for(let r=0;r<MG_R;r++){ const w=wset.has(c*64+r); x.fillStyle=w?'#ffd34d':(mg.grid&&mg.cols[c].mode==='stop'||mg.cols[c].mode==='idle'?MG_COL[mg.grid[c][r]]:'#4a3f7a'); x.globalAlpha=w?1:.42; x.fillRect(m.x+c*u,m.y+r*v,u-.4,v-.4); }
    x.globalAlpha=1; x.strokeStyle='#fff'; x.lineWidth=1.2; x.strokeRect(m.x+(mg.cx-W/cw/2)*u,m.y+(mg.cy-H/ch/2)*v,Math.min(MG_C,W/cw)*u,Math.min(MG_R,H/ch)*v); x.restore(); }
  /* floating win text */
  mg.floats=mg.floats.filter(f=>now-f.t<1800); mg.floats.forEach(f=>{ const q=(now-f.t)/1800; x.save(); x.globalAlpha=1-q*q; x.fillStyle='#fff3b8'; x.shadowColor='#ffcf5a'; x.shadowBlur=14; x.font='900 '+Math.round(26*f.big)+'px Barlow Condensed,Arial Narrow,sans-serif'; x.textAlign='center'; x.fillText(f.txt,W/2,H*.5-q*50); x.restore(); });
}
function mgLoop(){ if(mg.raf) return; let last=performance.now(); const f=now=>{ if(!mg.active){ mg.raf=0; return; } const dt=Math.min(.05,(now-last)/1000); last=now; mgDraw(now,dt); mg.raf=requestAnimationFrame(f); }; mg.raf=requestAnimationFrame(f); }

/* ---------- debug tab (slots) + resume ---------- */
(function mgDebug(){ const D=window.DBG; if(!D) return; const el=D.el;
  const h=D.grp('Slots','20 x 26 mega machine','Gives yourself the mega machine. Spins are free and wins are paid out.');
  const row=el('div',null,h); row.style.cssText='display:flex;gap:6px;align-items:center;flex:1 1 100%'; el('span','dhint',row,'Spins'); const n=el('input',null,row); n.type='number'; n.min=1; n.max=500; n.value=20; n.style.cssText='width:70px';
  D.btn(h,'Ask me (Are you crazy?)',()=>{ closeDbgForMega(); megaOffer(+n.value||20); }); D.btn(h,'Open now',()=>{ closeDbgForMega(); megaOpen(Math.max(1,Math.min(500,+n.value||20))); },'dwarn');
  const h2=D.grp('Slots','Next mega spin','Used for the next spin on the 20 x 26 machine'); [['Jackpot (20 sevens)','jackpot'],['Big chain','big'],['Medium chain','medium'],['17 scatters','scatter'],['Dud','dud']].forEach(([l,m])=>D.btn(h2,l,()=>{ GMF.mg=m; toast('Next mega spin: '+l); })); D.btn(h2,'Random',()=>{ GMF.mg=null; GMF.mgSticky=false; toast('Random'); },'dwarn'); D.chk('Slots','Keep forcing every mega spin',v=>{ GMF.mgSticky=v; });
  const h3=D.grp('Slots','Mega maths'); const out=D.note('Slots',''); D.btn(h3,'Simulate 5000 spins',()=>{ let s=0,hit=0,mx=0; for(let i=0;i<5000;i++){ const e=mgEval(mgGrid(),1); s+=e.total; if(e.total>0) hit++; if(e.total>mx) mx=e.total; } out.textContent='5000 mega spins: average win '+(s/5000).toFixed(2)+'x bet, hit rate '+(hit/50).toFixed(1)+'%, best '+mx.toFixed(0)+'x'; });
  function closeDbgForMega(){ try{ toggleDebug(); }catch(_){} } })();
setTimeout(()=>{ try{ const m=ui.mg; if(m&&m.left>0&&!mg.active&&!mg.offering) megaOffer(m.left,true); }catch(_){} },6000);
