/* ============================== CLASSIC 777 ============================== */
/* A classic one arm bandit: three reels, one payline, a real lever. One coin costs a lot and the payouts are absurd (about 600% return, a win on ~78% of pulls). */
const CL_W={SEVEN:4,DIAMOND:6,BELL:9,BAR:12,LEMON:15,CHERRY:20,PLUM:20}, CL_S=Object.keys(CL_W), CL_TW=CL_S.reduce((a,s)=>a+CL_W[s],0);
const CL_T3={SEVEN:7777,DIAMOND:1200,BELL:350,BAR:160,LEMON:80,CHERRY:40,PLUM:25};
const CL_COINS=[250000,1000000,5000000,25000000], CL_NAME={SEVEN:'Seven',DIAMOND:'Diamond',BELL:'Bell',BAR:'Bar',LEMON:'Lemon',CHERRY:'Cherry',PLUM:'Plum'};
function clRnd(){ let x=Math.random()*CL_TW; for(const s of CL_S){ x-=CL_W[s]; if(x<0) return s; } return 'PLUM'; }
function clEval(a){ const [x,y,z]=a, ch=a.filter(s=>s==='CHERRY').length, all=[1,1,1];
  if(x===y&&y===z) return {mult:CL_T3[x],name:'Three '+CL_NAME[x]+'s',cells:all,triple:true};
  if(ch===2) return {mult:8,name:'Two cherries',cells:a.map(s=>s==='CHERRY'?1:0)};
  if(x===y||y===z){ const s=x===y?x:y; return {mult:s==='SEVEN'?20:4,name:'Pair of '+CL_NAME[s]+'s',cells:a.map((q,i)=>(x===y?i<2:i>0)?1:0)}; }
  if(ch===1) return {mult:2,name:'A cherry',cells:a.map(s=>s==='CHERRY'?1:0)};
  if(a.includes('SEVEN')) return {mult:1,name:'A lucky seven',cells:a.map(s=>s==='SEVEN'?1:0)};
  return {mult:0,name:'',cells:[0,0,0]}; }
const cl={active:false,busy:false,d:0,pulls:0,won:0,reels:[],built:false};
const clC=n=>{ n=Math.round(n); if(n<1e6) return fmt(n); const u=[[1e15,'Q'],[1e12,'T'],[1e9,'B'],[1e6,'M']].find(x=>n>=x[0]); return '$'+(n/u[0]).toFixed(n/u[0]>=100?0:2).replace(/\.?0+$/,'')+u[1]; };
const clK=v=>v>=1e6?'$'+(v/1e6)+'M':'$'+(v/1e3)+'K';
const clU=()=>{ if(!ui.cl||typeof ui.cl!=='object') ui.cl={}; const u=ui.cl; if(!(u.d>=0&&u.d<CL_COINS.length)) u.d=0; if(!(u.pulls>0)) u.pulls=0; if(!(u.won>0)) u.won=0; if(!(u.best>0)) u.best=0; return u; };
const clSym=s=>`<svg class="clSym" viewBox="0 0 100 100"><use href="#s-${s}"/></svg>`;
const clEx=()=>({slot:$('#clSlot'),tray:$('#clTray'),cab:$('#clCab'),frame:$('#clWin'),from:$('#clPull'),bal:$('#clBalB')});
function clMount(){ if(cl.built) return; cl.built=true; const w=document.createElement('div');
  w.innerHTML=`<div id="classic" hidden><div class="clBg"></div><div class="clRays"></div>
   <header class="clH"><div class="clT"><b>CLASSIC 777</b><small>ONE ARM BANDIT</small></div><div class="clS"><span id="clPulls">0</span><small>pulls</small></div><div class="clS"><span id="clWon">$0</span><small>won</small></div><div class="clS"><span id="clBest">$0</span><small>best</small></div><button class="ibtn" id="clExit" type="button" aria-label="Leave">&#x2715;</button></header>
   <div class="clMain"><div class="clRig"><div id="clCab"><div class="clBulbs t"></div><div class="clBulbs b"></div>
     <div id="clLever" role="button" aria-label="Pull the lever"><div class="clMount"></div><div class="clRod"><div class="clBall"></div></div></div>
     <div id="clSlot" aria-hidden="true"><span class="csL">Insert coin</span><div class="csPlate"><i class="csLed"></i><div class="csBezel"><div class="csSlit"></div></div><b class="csEng" id="clEng">1 coin = 1 pull</b></div><span class="csL r">Insert coin</span><div class="csCoin"></div></div>
     <div id="clWin"><div class="clReels">${[0,1,2].map(i=>`<div class="clReel" data-i="${i}"><div class="clStrip"></div></div>`).join('')}</div><div class="clLine"></div><i class="clArr l"></i><i class="clArr r"></i><div class="clGlass"></div><div class="clAmt" id="clAmt"></div></div>
     <div id="clTray" aria-hidden="true"><div class="ctDish"><div class="ctChute"></div></div></div>
   </div>
   </div></div>
   <div class="mgMsg" id="clMsg"></div>
   <button type="button" class="clPT" id="clPT" aria-expanded="false">Paytable &amp; prizes <i></i></button><div class="clPay" id="clPay"></div>
   <footer class="clF"><div class="clCap">Choose your coin <b>(each coin is the cost of one pull)</b></div><div class="mgBal"><small>Balance</small><b class="gbal" id="clBalB"></b></div><div class="clCoins" id="clCoins"></div><button class="chip" id="clAuto" type="button" aria-pressed="false">AUTO</button><button class="chip gold" id="clPull" type="button">PULL</button></footer></div>`;
  document.body.appendChild(w.firstChild);
  clPayPaint();
  $$('.clReel').forEach((el,i)=>{ const st=$('.clStrip',el), rows=[clRnd(),clRnd(),clRnd()]; st.innerHTML=rows.map(clSym).map(s=>`<div class="clCell">${s}</div>`).join(''); cl.reels[i]={el,st,cur:rows}; });
  $('#clPT').onclick=()=>{ wake(); Snd.click(); clPayToggle(); }; addEventListener('resize',()=>{ if(cl.active) clFit(); }); $('#clExit').onclick=()=>{ wake(); clClose(); }; $('#clPull').onclick=()=>{ wake(); clAuto(false); clPull(); }; $('#clAuto').onclick=()=>{ wake(); Snd.click(); clAuto(); };
  const lv=$('#clLever'); let dy0=null; lv.onpointerdown=e=>{ dy0=e.clientY; try{ lv.setPointerCapture(e.pointerId); }catch(_){} };
  lv.onpointermove=e=>{ if(dy0==null||cl.busy) return; const d=Math.max(0,e.clientY-dy0); lv.style.setProperty('--lp',Math.min(70,d*1.8)+'deg'); lv.classList.add('drag'); if(d>38){ dy0=null; lv.classList.remove('drag'); lv.style.removeProperty('--lp'); wake(); clPull(); } }; lv.onpointerup=lv.onpointercancel=()=>{ lv.classList.remove('drag'); lv.style.removeProperty('--lp'); if(dy0!=null){ const was=dy0; dy0=null; wake(); clPull(); } };
  clCoinChips(); }
function clFit(){ const cab=$('#clCab'), main=$('.clMain'), root=$('#classic'); if(!cab||!main||!root||root.hidden) return; const max=Math.max(150,Math.min(330,innerWidth-72)); let W=max; cab.style.setProperty('--cabw',W+'px');
  for(let k=0;k<4;k++){ const over=cab.offsetHeight-(main.clientHeight-6); if(over<=1&&(W>=max||over>-3)) break; W=Math.max(150,Math.min(max,W-over)); cab.style.setProperty('--cabw',W+'px'); } }
function clPayToggle(open){ const box=$('#clPay'), b=$('#clPT'); if(!box||!b) return; const on=open===undefined?!box.classList.contains('open'):!!open; box.classList.toggle('open',on); b.classList.toggle('on',on); b.setAttribute('aria-expanded',on); requestAnimationFrame(clFit); setTimeout(clFit,350); }
function clPayPaint(){ const c=CL_COINS[clU().d], m=x=>clC(x*c);
  $('#clPay').innerHTML=Object.entries(CL_T3).map(([s,x])=>`<div class="clPR"><span>${clSym(s)}${clSym(s)}${clSym(s)}</span><b>x${x.toLocaleString('en-US')}</b><em>${m(x)}</em></div>`).join('')+`<div class="clPR wide"><span>Two cherries <b>x8</b> (${m(8)}) &middot; pair <b>x4</b> (${m(4)}) &middot; pair of 7s <b>x20</b> (${m(20)}) &middot; one cherry <b>x2</b> &middot; any 7 <b>x1</b></span></div>`; }
function clCoinChips(){ const u=clU(), box=$('#clCoins'); box.innerHTML=''; CL_COINS.forEach((v,i)=>{ const b=document.createElement('button'); b.type='button'; b.className='clChip'+(u.d===i?' on':'')+(state.bal<v?' dim':''); b.innerHTML=`<i></i><span>${clK(v)}</span><small>${fmt(v)}</small>`; b.onclick=()=>{ if(cl.busy){ Snd.err(); return; } wake(); Snd.click(); u.d=i; save(); clCoinChips(); }; box.appendChild(b); }); const p=$('#clPull'); if(p) p.dataset.cost=fmt(CL_COINS[u.d]); clPayPaint(); const pb=$('#clPull'); if(pb) pb.innerHTML='PULL<small>costs '+fmt(CL_COINS[u.d])+'</small>'; const e=$('#clEng'); if(e) e.textContent='1 coin = '+clK(CL_COINS[u.d]); const m=$('#clMsg'); if(m&&!cl.busy&&cl.active) m.textContent='Each pull costs '+fmt(CL_COINS[u.d])+'. Jackpot pays '+clC(CL_T3.SEVEN*CL_COINS[u.d]); }
function clPaint(){ const u=clU(); $('#clPulls').textContent=u.pulls.toLocaleString('en-US'); $('#clWon').textContent=clC(cl.won); $('#clBest').textContent=clC(u.best||0); clCoinChips(); const p=$('#clPull'); p.disabled=cl.busy; p.innerHTML='PULL<small>costs '+fmt(CL_COINS[u.d])+'</small>'; const g=$('#gClStat'); if(g) g.textContent=u.pulls?u.pulls.toLocaleString('en-US')+' pulls played':'$250,000 a pull'; }
function clOpen(){ if(cl.active) return; clMount(); if(typeof gmBusy==='function'&&gmBusy()){ toast('Finish the round first'); Snd.err(); return; } if(state.busy||state.fs){ toast('Finish the spin first'); Snd.err(); return; }
  cl.active=true; cl.won=0; const el=$('#classic'); el.hidden=false; el.className='opening'; document.body.classList.add('clOn'); setTimeout(()=>{ el.className='on'; },900); wake(); Snd.click(); renderHUD(); clPaint(); try{ Snd.setMode&&Snd.setMode('fs'); }catch(_){}
  for(let i=0;i<6;i++) setTimeout(()=>Snd.tone(220*Math.pow(2,i/6),.18,'triangle',.05),200+i*90); clPayToggle(innerHeight>=900); clCoinChips(); setTimeout(clFit,60); setTimeout(clFit,1000); }
function clClose(){ if(!cl.active) return; cl.auto=false; if(cl.busy){ toast('Wait for the reels to stop'); Snd.err(); return; } const el=$('#classic'); el.className='closing'; Snd.click(); setTimeout(()=>{ el.hidden=true; el.className=''; cl.active=false; document.body.classList.remove('clOn'); try{ Snd.setMode&&Snd.setMode('base'); }catch(_){} state.balShown=state.bal; renderHUD(); lobbyStats&&lobbyStats(); clPaint(); save(); },800); }
function clSpinReel(i,rows,dur,tense){ return new Promise(res=>{ const r=cl.reels[i], H=r.el.clientHeight/3, N=16+i*7+(tense?9:0); const fill=Array.from({length:N},clRnd), list=[...rows,...fill,...r.cur], start=-(list.length-3)*H;
    /* symbols travel DOWN the window: the strip starts at the bottom of a long column and slides to the top, landing on the new rows */
    r.st.innerHTML=list.map(s=>`<div class="clCell">${clSym(s)}</div>`).join(''); r.el.classList.add('mv'); const tk=[]; const n=Math.round(dur/85); for(let k=0;k<n;k++) tk.push(dur*(1-Math.pow(1-k/n,1.7)));
    tk.forEach((t,k)=>setTimeout(()=>{ Snd.tone(900+(k%3)*120,.02,'square',.018); },t));
    const a=r.st.animate([{transform:`translateY(${start}px)`,easing:'ease-out'},{transform:`translateY(${start-12}px)`,offset:.07,easing:'cubic-bezier(.4,0,.3,1)'},{transform:'translateY(16px)',offset:.93,easing:'ease-out'},{transform:'translateY(0px)'}],{duration:dur,fill:'forwards'});
    setTimeout(()=>r.el.classList.remove('mv'),dur*.8);
    a.onfinish=()=>{ r.st.innerHTML=rows.map(s=>`<div class="clCell">${clSym(s)}</div>`).join(''); a.cancel(); r.cur=rows; Snd.tone(130,.14,'sine',.26); Snd.nb(.05,.2,600,1,0,'lowpass'); jelly(r.el,'jig'); Hap.go(14); res(); }; }); }
async function clPull(){ if(cl.busy) return; const u=clU(), cost=CL_COINS[u.d];
  if(state.bal<cost){ Snd.err(); toast('One coin costs '+fmt(cost)); const s=$('#clSlot'); jelly(s,'jig'); s.classList.add('deny'); setTimeout(()=>s.classList.remove('deny'),500); return; }
  cl.busy=true; state.bal-=cost; u.pulls++; tweenBal(state.bal,300); renderHUD(); clPaint(); const ex=clEx(); $('#clMsg').textContent='Coin in...'; $$('.clCell.win').forEach(c=>c.classList.remove('win')); $('#clWin').classList.remove('hit');
  await coinInsert(false,ex);
  const lv=$('#clLever'); lv.classList.remove('pull'); void lv.offsetWidth; lv.classList.add('pull'); Snd.tone(70,.3,'sawtooth',.2,0,.5); Snd.nb(.14,.26,300,.9,0,'lowpass'); setTimeout(()=>{ Snd.tone(1500,.04,'square',.05); Snd.tone(95,.2,'sine',.35,.02); Hap.go([18,30,22]); shake(.35); },230);
  const rows=[0,1,2].map(()=>[clRnd(),clRnd(),clRnd()]), mid=rows.map(r=>r[1]);
  const tense=mid[0]===mid[1]&&['SEVEN','DIAMOND','BELL'].includes(mid[0]);
  $('#clMsg').textContent='Come on...'; Snd.spinUp&&Snd.spinUp();
  const base=1500; const ps=[clSpinReel(0,rows[0],base,false),clSpinReel(1,rows[1],base+520,false)];
  let third; if(tense){ setTimeout(()=>{ $('#clCab').classList.add('tense'); $('#clMsg').textContent='Hold your breath...'; for(let k=0;k<14;k++) setTimeout(()=>Snd.tone(300+k*60,.12,'sawtooth',.03),k*95); },base+520-200); third=clSpinReel(2,rows[2],base+520+1500,true); } else third=clSpinReel(2,rows[2],base+1040,false);
  ps.push(third); await Promise.all(ps); $('#clCab').classList.remove('tense');
  const ev=clEval(mid), pay=Math.min(ev.mult*cost,9e17-state.bal); u.pulls+=0;
  if(pay>0){ state.bal+=pay; cl.won+=pay; const tier=tierOf(pay,cost); u.won=(u.won||0)+pay; if(pay>(u.best||0)) u.best=pay; cl.tier=tier;
    ev.cells.forEach((on,i)=>{ if(on){ const c=$$('.clCell',cl.reels[i].st)[1]; c&&c.classList.add('win'); } }); $('#clWin').classList.add('hit');
    $('#clMsg').textContent=ev.name+' pays x'+ev.mult.toLocaleString('en-US'); Snd.win(tier); flash(); shake(TIERS[tier][1]*.8); burst(Math.round(10+TIERS[tier][1]*14),innerWidth/2,innerHeight*.4,6+TIERS[tier][1]*3,'spark'); jelly($('#clCab'),'jig');
    const amt=$('#clAmt'); amt.textContent=TIERS[tier][0]+'\n'+fmt(0); amt.className='clAmt on t-'+tier; const t0=performance.now(), D=Math.min(2600,700+TIERS[tier][1]*900); (function cu(){ const k=Math.min(1,(performance.now()-t0)/D); amt.textContent=TIERS[tier][0]+'\n'+fmt(Math.round(pay*(1-Math.pow(1-k,3)))); if(k<1) requestAnimationFrame(cu); })();
    coinPayout(pay,cost,false,ex); tweenBal(state.bal,1400); clPaint();
    await sleep({win:2200,nice:3200,big:5000,super:6800,mega:8200,jackpot:10500}[tier]); $('#clAmt').className='clAmt'; $('#clWin').classList.remove('hit');
  } else { $('#clMsg').textContent='No luck. Pull again'; await sleep(500); }
  cl.busy=false; save(); clPaint(); renderHUD(); if(!cl.active) return;
  if(cl.auto){ if(!cl.active||state.bal<cost||cl.tier==='mega'||cl.tier==='jackpot'){ clAuto(false); if(state.bal<cost) toast('Auto stopped: not enough for another coin'); } else setTimeout(()=>{ if(cl.auto&&cl.active&&!cl.busy) clPull(); },500); } cl.tier=null; }
function clAuto(on){ cl.auto=on===undefined?!cl.auto:!!on; const b=$('#clAuto'); if(!b) return; b.textContent=cl.auto?'STOP':'AUTO'; b.classList.toggle('on',cl.auto); b.setAttribute('aria-pressed',cl.auto); if(cl.auto&&!cl.busy) clPull(); }
{ const g=$('.games'); if(g&&!$('#gCl')){ const a=document.createElement('button'); a.className='gtile gwide'; a.id='gCl'; a.innerHTML='<div class="gart"><svg viewBox="0 0 120 70" width="120" height="70"><rect x="2" y="2" width="116" height="66" rx="10" fill="#2a0a12" stroke="#e2bb62" stroke-width="3"/><g transform="translate(8 12) scale(.34)">'+['SEVEN','SEVEN','SEVEN'].map((s,i)=>`<use href="#s-${s}" x="${i*105}" width="100" height="100"/>`).join('')+'</g></svg></div><div class="gtxt"><b>Classic 777</b><span>One arm bandit. Pricey, huge payouts</span><em id="gClStat"></em></div>'; g.appendChild(a); a.onclick=()=>{ if(!window.__olGate(()=>clOpen())) return; clOpen(); }; clPaint&&0; setTimeout(()=>{ const u=clU(); const e=$('#gClStat'); if(e) e.textContent=u.pulls?u.pulls.toLocaleString('en-US')+' pulls played':'$250,000 a pull'; },0); } }
window.CLK={eval:clEval,open:clOpen,pull:clPull,state:cl,rnd:clRnd};
