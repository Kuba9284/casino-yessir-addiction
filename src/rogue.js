/* ============================== ROGUE RUN: CABINET + RUN LOOP ============================== */
/* The roguelike layer of the Slots game. A skeuomorphic cabinet (SVG seven segment displays, lit arcade buttons, a dot matrix strip, a coin slot and a tray) is built at a fixed 360x760 size and scaled to fit the phone.
   Rules live in rogue_core.js, the bonus screens in rogue_mini.js. */
const rg={active:false,built:false,run:null,busy:false,held:[0,0,0,0,0],auto:false,turbo:false,lastWin:0,mode:'idle',primary:null,reels:[],scale:1,nb:null,nudgeRes:null,miniEl:null,sesWon:0};
const RG_BETS=[100,500,2500,10000,50000];
const RG_ALL=[...RG_PAYSYM,'WILD','SCATTER','COIN','CHEST','DICE','CLOVER','HORSESHOE'];
const rgUI=()=>{ if(!ui.rg||typeof ui.rg!=='object') ui.rg={}; const u=ui.rg; for(const k of ['runs','best','paid','bestPay','evicted','bosses']) if(!(u[k]>=0)) u[k]=0; if(!RG_BETS.includes(u.bet)) u.bet=500; return u; };
const rgC=n=>{ n=Math.round(n); if(n<1e4) return fmt(n); const u=[[1e15,'Q'],[1e12,'T'],[1e9,'B'],[1e6,'M'],[1e3,'K']].find(x=>n>=x[0]); const v=n/u[0]; return '$'+(v>=100?v.toFixed(0):v>=10?v.toFixed(1):v.toFixed(2)).replace(/\.?0+$/,'')+u[1]; };
const rgMoney=x=>Math.round(x*rg.run.u), rgSleep=ms=>sleep(rg.turbo?ms*.5:ms), rgSym=s=>`<svg viewBox="0 0 100 100"><use href="#s-${s}"/></svg>`;
const rgUn=x=>{ const v=Math.abs(x); return (v>=100?v.toFixed(0):v>=10?v.toFixed(1):v.toFixed(2)).replace(/\.?0+$/,''); };
/* a saved run is untrusted input: check every field before using it */
function rgSane(r){ try{ if(!r||typeof r!=='object'||r.v!==1) return null; const n=(x,a,b)=>typeof x==='number'&&isFinite(x)&&x>=a&&x<=b; if(!RG_BETS.includes(r.u)||!n(r.floor,1,500)||!n(r.bank,0,25000+r.floor*4000)||!n(r.piggy,0,5000+r.floor*500)||!n(r.score,-1,25000+r.floor*4000)||!n(r.spinsLeft,0,500)||!n(r.quota,0,1e9)||!n(r.spinNo,0,1e6)) return null;
  if(!['play','draft','over'].includes(r.phase)) return null; if(!Array.isArray(r.strips)||r.strips.length!==5||!r.strips.every(s=>Array.isArray(s)&&s.length>=20&&s.length<=90&&s.every(x=>RG_ALL.includes(x)))) return null; if(!Array.isArray(r.stops)||r.stops.length!==5) return null;
  const pk={}; for(const k in (r.perks||{})){ if(!RG_PK[k]) return null; pk[k]=Math.max(0,Math.min(RG_PK[k].max,Math.floor(+r.perks[k]||0))); } r.perks=pk; r.tokens=r.tokens||{nudge:0,hold:0,mull:0}; for(const k of ['nudge','hold','mull']) r.tokens[k]=Math.max(0,Math.min(99,Math.floor(+r.tokens[k]||0)));
  r.used=r.used||{net:0}; r.stats=r.stats||{spins:0,wins:0,best:0,feat:{}}; r.stats.feat=r.stats.feat||{}; r.glue=Array.isArray(r.glue)?r.glue.filter(g=>Array.isArray(g)&&g[0]>=0&&g[0]<5&&g[1]>=0&&g[1]<3):[]; r.drafts=(Array.isArray(r.drafts)?r.drafts:[]).filter(id=>RG_PK[id]); r.boss=r.floor%4===0?RG_BOSSES[(r.floor/4-1)%RG_BOSSES.length]:null; r.cfg=rgFloorCfg(r.floor,r); r.streak=Math.max(0,Math.floor(+r.streak||0)); r.dead=Math.max(0,Math.floor(+r.dead||0)); return r; }catch(e){ return null; } }
const rgSave=()=>{ try{ rgUI().run=rg.run; save(); }catch(_){} };

/* ---------- sprites for the symbols the old reels never had ---------- */
function rgSprites(){ if($('#rgSpr')) return; const d=document.createElement('div');
  d.innerHTML=`<svg id="rgSpr" width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="rgG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".45" stop-color="#f0b020"/><stop offset="1" stop-color="#8a5a00"/></linearGradient><linearGradient id="rgW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8661f"/><stop offset="1" stop-color="#6a3410"/></linearGradient></defs>
  <symbol id="s-COIN" viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="url(#rgG)" stroke="#5b3a06" stroke-width="5"/><circle cx="50" cy="50" r="29" fill="none" stroke="#fff3b0" stroke-opacity=".75" stroke-width="3"/><path d="M50 28v44M41 38c0-6 18-6 18 1s-18 5-18 12 18 7 18 1" fill="none" stroke="#5b3a06" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></symbol>
  <symbol id="s-CHEST" viewBox="0 0 100 100"><rect x="12" y="44" width="76" height="42" rx="6" fill="url(#rgW)" stroke="#2a1204" stroke-width="4"/><path d="M12 48C12 18 88 18 88 48Z" fill="#c07a2a" stroke="#2a1204" stroke-width="4"/><rect x="24" y="24" width="9" height="62" fill="#f0b020" stroke="#5b3a06" stroke-width="2"/><rect x="67" y="24" width="9" height="62" fill="#f0b020" stroke="#5b3a06" stroke-width="2"/><rect x="42" y="40" width="16" height="22" rx="4" fill="url(#rgG)" stroke="#5b3a06" stroke-width="3"/><circle cx="50" cy="50" r="3" fill="#2a1204"/></symbol>
  <symbol id="s-B-tax" viewBox="0 0 100 100"><circle cx="50" cy="60" r="30" fill="#a9e27e" stroke="#2c4a14" stroke-width="4"/><rect x="30" y="12" width="40" height="30" rx="3" fill="#15151c" stroke="#000" stroke-width="3"/><rect x="30" y="30" width="40" height="7" fill="#e0453a"/><rect x="20" y="40" width="60" height="8" rx="3" fill="#15151c"/><circle cx="40" cy="58" r="5" fill="#fff" stroke="#000" stroke-width="2"/><circle cx="60" cy="58" r="8" fill="#fff" stroke="#c8a030" stroke-width="3"/><circle cx="60" cy="58" r="3" fill="#000"/><circle cx="40" cy="58" r="2" fill="#000"/><path d="M32 74q18 8 36 0q-10 -6 -18 -2q-8 -4 -18 2z" fill="#15151c"/></symbol>
  <symbol id="s-B-ice" viewBox="0 0 100 100"><path d="M18 40L26 10 38 32 50 6 62 32 74 10 82 40Z" fill="#bfe9ff" stroke="#2a6a9a" stroke-width="3" stroke-linejoin="round"/><ellipse cx="50" cy="62" rx="28" ry="30" fill="#e4f6ff" stroke="#2a6a9a" stroke-width="4"/><path d="M36 58l9 3M64 58l-9 3" stroke="#1a4a7a" stroke-width="4" stroke-linecap="round"/><circle cx="40" cy="62" r="3" fill="#2a9aff"/><circle cx="60" cy="62" r="3" fill="#2a9aff"/><path d="M42 78q8 5 16 0" stroke="#4a8ac8" stroke-width="4" fill="none" stroke-linecap="round"/></symbol>
  <symbol id="s-B-vault" viewBox="0 0 100 100"><rect x="12" y="12" width="76" height="76" rx="9" fill="#8a9099" stroke="#2a2f35" stroke-width="5"/><rect x="20" y="20" width="60" height="60" rx="5" fill="#b8bec6" stroke="#4a5058" stroke-width="3"/><circle cx="50" cy="50" r="19" fill="#5a6068" stroke="#e0b558" stroke-width="4"/><circle cx="50" cy="50" r="6" fill="#e0b558"/><path d="M50 31v8M50 61v8M31 50h8M61 50h8" stroke="#e0b558" stroke-width="3"/><path d="M26 30l10 4M74 30l-10 4" stroke="#ff4030" stroke-width="5" stroke-linecap="round"/></symbol>
  <symbol id="s-B-drag" viewBox="0 0 100 100"><path d="M14 30L30 8l6 24M86 30L70 8l-6 24" fill="#ffe9a0" stroke="#5a3a00" stroke-width="3" stroke-linejoin="round"/><path d="M22 34C22 20 78 20 78 34L82 62C82 82 66 92 50 92S18 82 18 62Z" fill="#e0453a" stroke="#4a0a05" stroke-width="4"/><path d="M30 46l14 6-14 4zM70 46l-14 6 14 4z" fill="#ffd84a" stroke="#000" stroke-width="2"/><circle cx="42" cy="76" r="4" fill="#4a0a05"/><circle cx="58" cy="76" r="4" fill="#4a0a05"/><path d="M34 86l4-8 4 8M58 86l4-8 4 8" fill="#fff" stroke="#000" stroke-width="1.5"/></symbol></svg>`; document.body.appendChild(d.firstChild); }

/* ---------- seven segment displays ---------- */
const RG_SEG={0:'abcdef',1:'bc',2:'abdeg',3:'abcdg',4:'bcfg',5:'acdfg',6:'acdefg',7:'abc',8:'abcdefg',9:'abcdfg','-':'g'};
const RG_SP={a:'M3 1L4 0H8L9 1L8 2H4Z',g:'M3 11L4 10H8L9 11L8 12H4Z',d:'M3 21L4 20H8L9 21L8 22H4Z',f:'M1 3L2 2L3 3V9L2 10L1 9Z',b:'M9 3L10 2L11 3V9L10 10L9 9Z',e:'M1 13L2 12L3 13V19L2 20L1 19Z',c:'M9 13L10 12L11 13V19L10 20L9 19Z'};
function rgSeg(txt){ let x=0, out=''; for(const ch of String(txt)){ if(RG_SEG[ch]){ const on=RG_SEG[ch]; for(const k in RG_SP) out+=`<path class="${on.includes(k)?'on':'off'}" d="${RG_SP[k]}" transform="translate(${x} 0)"/>`; x+=14; } else if(ch===','||ch==='.'){ out+=`<circle class="on" cx="${x+2}" cy="20.5" r="1.7" transform="translate(0 0)"/>`; x+=6; } else x+=8; }
  return `<svg viewBox="-1 0 ${Math.max(16,x+1)} 22" preserveAspectRatio="xMaxYMid meet"><g transform="skewX(-5)">${out}</g></svg>`; }
function rgDisp(id,v,win){ const el=$('#'+id); if(!el) return; const t=String(v); if(el.dataset.v===t) return; el.dataset.v=t; $('.sv',el).innerHTML=rgSeg(Number(v).toLocaleString('en-US')); el.classList.toggle('win',!!win); el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse'); }

/* ---------- sound ---------- */
const rgSnd={
  clack(){ Snd.tone(1500,.03,'square',.05); Snd.tone(180,.07,'sine',.2,.01); Snd.nb(.03,.1,2400,1,0,'highpass'); },
  stop(i){ Snd.tone(120+i*6,.12,'sine',.3); Snd.nb(.05,.18,700,1,0,'lowpass'); },
  lever(){ Snd.tone(70,.3,'sawtooth',.14,0,.5); Snd.nb(.16,.18,320,.9,0,'lowpass'); },
  feat(){ [0,4,7,12,16,19].forEach((s,i)=>Snd.tone(262*Math.pow(2,s/12),.22,'triangle',.07,i*.08)); Snd.tone(65,.9,'sawtooth',.1,0,1.5); },
  perk(){ [0,7,12,19].forEach((s,i)=>Snd.tone(392*Math.pow(2,s/12),.3,'sine',.09,i*.07)); },
  hit(){ Snd.tone(110,.18,'sawtooth',.2,0,.5); Snd.nb(.1,.3,500,1,0,'bandpass'); },
  boss(){ Snd.tone(55,1.2,'sawtooth',.22,0,.6); Snd.tone(58,1.2,'square',.1); for(let i=0;i<5;i++) Snd.tone(82,.14,'square',.12,.3+i*.2); },
  lose(){ [0,-3,-7,-12].forEach((s,i)=>Snd.tone(330*Math.pow(2,s/12),.34,'sawtooth',.07,i*.2)); },
  tick(k){ Snd.tone(1400+k*30,.02,'square',.04); },
  pick(){ Snd.tone(660,.08,'triangle',.1); Snd.tone(990,.14,'triangle',.08,.06); },
  cash(){ Snd.tone(1318,.1,'square',.05); Snd.tone(1760,.18,'square',.05,.07); Snd.nb(.06,.12,5000,2,0,'highpass'); }
};

/* ---------- build ---------- */
function rgMount(){ if(rg.built) return; rg.built=true; rgSprites(); const w=document.createElement('div');
  const bulbs=n=>Array.from({length:n},(_,i)=>`<i style="animation-delay:${(i%6)*.16}s"></i>`).join('');
  w.innerHTML=`<div id="rogue" hidden><div class="rgBg"></div>
   <header class="rgH"><div class="rgT"><b>ROGUE RUN</b><small>Slot-O-Matic 5000</small></div><div class="rgS"><span id="rgHFloor">1</span><small>floor</small></div><div class="rgS"><span id="rgHBank">$0</span><small>bank</small></div><div class="rgS"><span id="rgHBest">0</span><small>best floor</small></div><button class="ibtn" id="rgExit" type="button" aria-label="Leave the machine">&#x2715;</button></header>
   <div class="rgStage"><div id="rgFit"><div id="rgCab">
    <i class="rgSide l"></i><i class="rgSide r"></i>
    <div class="rgTop"><div class="rgBulbs t">${bulbs(15)}</div><div class="nm"><b>ROGUE RUN</b><small>CLIMB &middot; SPIN &middot; SURVIVE</small></div><div class="rgBulbs b">${bulbs(15)}</div></div>
    <div class="rgLcd" id="rgLcd"><div class="fl"><small>FLOOR</small><b id="rgLF">1</b><em id="rgLB">LOBBY</em></div>
      <div class="qb"><small><span id="rgLQt">RENT</span><span id="rgLQp">0%</span></small><div class="qbar" id="rgQbar"><i id="rgQi"></i></div><div class="qn" id="rgQn">$0 / $0</div></div>
      <div class="sp"><small>SPINS</small><b id="rgLS">0</b></div><svg class="rgBossSm" id="rgBossSm" viewBox="0 0 100 100" hidden><use href="#s-B-tax"/></svg>
      <div class="rgPerks" id="rgPerks"></div></div>
    <div class="rgWin"><div class="rgGlass" id="rgGlass"><div class="rgReels" id="rgReels">${[0,1,2,3,4].map(i=>`<div class="rgReel" data-i="${i}"><div class="rgStrip"></div></div>`).join('')}</div><div class="rgAmt" id="rgAmt"></div><div class="rgGlassShine"></div></div></div>
    <div class="rgMsg" id="rgMsg"><span>INSERT COIN</span></div>
    <div class="rgDeck" id="rgDeck">
      <i class="rv" style="left:5px;top:5px"></i><i class="rv" style="right:5px;top:5px"></i><i class="rv" style="left:5px;bottom:5px"></i><i class="rv" style="right:5px;bottom:5px"></i>
      <div class="rgDisp" id="rgDCr" style="left:8px"><span class="dl">CREDIT</span><span class="sv"></span></div><div class="rgDisp" id="rgDBet" style="left:118px"><span class="dl">BET</span><span class="sv"></span></div><div class="rgDisp" id="rgDWin" style="left:228px"><span class="dl">WIN</span><span class="sv"></span></div>
      <div class="rgHI" id="rgHI"></div>
      ${[0,1,2,3,4].map(i=>`<button class="rgBtn hold" type="button" data-h="${i}" style="left:${[42.8,106.4,170,233.6,297.2][i]-28}px"><span>HOLD</span><i class="lamp"></i></button>`).join('')}
      <button class="rgBtn fn" id="rgBNudge" type="button" style="left:5px"><span>NUDGE</span><i class="lamp"></i><b class="bd" id="rgNb">0</b></button>
      <button class="rgBtn fn" id="rgBGamble" type="button" style="left:89px"><span>GAMBLE</span><i class="lamp"></i></button>
      <button class="rgBtn fn" id="rgBPerks" type="button" style="left:173px"><span>PERKS</span><i class="lamp"></i><b class="bd" id="rgPb">0</b></button>
      <button class="rgBtn fn" id="rgBTable" type="button" style="left:257px"><span>TABLE</span><i class="lamp"></i></button>
      <button class="rgBtn sd blue" id="rgBAuto" type="button" style="left:8px"><span>AUTO</span><small>off</small></button>
      <button class="rgBtn" id="rgSpin" type="button" aria-label="Spin"><span id="rgSpinL">SPIN</span><small id="rgSpinS"></small></button>
      <button class="rgBtn sd red" id="rgBTurbo" type="button" style="left:252px"><span>TURBO</span><small>off</small></button>
    </div>
    <div class="rgCoin"><div id="rgSlot" aria-hidden="true"><span class="csL">Insert coin</span><div class="csPlate"><i class="csLed"></i><div class="csBezel"><div class="csSlit"></div></div><b class="csEng">BUY IN</b></div><span class="csL r">Insert coin</span><div class="csCoin"></div></div><div id="rgTray" aria-hidden="true"><div class="ctDish"><div class="ctChute"></div></div></div></div>
   </div></div></div><div class="mgMsg" id="rgToastHost"></div></div>`;
  document.body.appendChild(w.firstChild);
  $$('.rgReel').forEach((el,i)=>{ const st=$('.rgStrip',el); rg.reels[i]={el,st,cur:[rgFill(),rgFill(),rgFill()]}; st.innerHTML=rg.reels[i].cur.map(rgCell).join(''); });
  $('#rgExit').onclick=()=>{ wake(); rgClose(); };
  $('#rgSpin').onclick=()=>{ wake(); rgPress(); };
  $$('.rgBtn.hold').forEach(b=>b.onclick=()=>{ wake(); rgHold(+b.dataset.h); });
  $('#rgBNudge').onclick=()=>{ wake(); rgNudgeBtn(); }; $('#rgBGamble').onclick=()=>{ wake(); rgGambleBtn(); }; $('#rgBPerks').onclick=()=>{ wake(); Snd.click(); rgPerksModal(); }; $('#rgBTable').onclick=()=>{ wake(); Snd.click(); rgTableModal(); }; $('#rgPerks').onclick=()=>{ wake(); Snd.click(); rgPerksModal(); };
  $('#rgBAuto').onclick=()=>{ wake(); rgAuto(); }; $('#rgBTurbo').onclick=()=>{ wake(); rg.turbo=!rg.turbo; rgSnd.clack(); const b=$('#rgBTurbo'); b.classList.toggle('on',rg.turbo); $('small',b).textContent=rg.turbo?'on':'off'; };
  addEventListener('resize',()=>{ if(rg.active) rgFit(); }); document.addEventListener('keydown',e=>{ if(rg.active&&(e.key===' '||e.key==='Enter')&&!e.target.closest('button,input,select')){ e.preventDefault(); rgPress(); } });
}
const rgFill=()=>RG_ALL[Math.floor(Math.random()*RG_ALL.length)];
const rgCell=s=>`<div class="rgCell" data-s="${s}">${rgSym(s)}</div>`;
function rgFit(){ const st=$('.rgStage'), fit=$('#rgFit'), cab=$('#rgCab'); if(!st||!fit) return; const s=Math.max(.3,Math.min((st.clientWidth-12)/376,(st.clientHeight-8)/772,1.45)); rg.scale=s; fit.style.width=(376*s)+'px'; fit.style.height=(772*s)+'px'; cab.style.transform=`translate(${8*s}px,${6*s}px) scale(${s})`; cab.style.setProperty('--s',1); }

/* ---------- open / close ---------- */
function rgOpen(){ if(rg.active) return; if(typeof gmBusy==='function'&&gmBusy()){ toast('Finish the round first'); Snd.err(); return; } if(state.busy||state.fs||(typeof bj!=='undefined'&&bj.active)){ toast('Finish the spin first'); Snd.err(); return; }
  rgMount(); rg.active=true; rg.busy=false; const el=$('#rogue'); el.hidden=false; el.className='opening'; document.body.classList.add('rgOn'); setTimeout(()=>{ el.className='on'; },900); wake(); Snd.click(); renderHUD(); try{ Snd.setMode&&Snd.setMode('fs'); }catch(_){}
  for(let i=0;i<7;i++) setTimeout(()=>Snd.tone(196*Math.pow(2,i/5),.2,'triangle',.05),200+i*80);
  rgFit(); setTimeout(rgFit,60); setTimeout(rgFit,1000);
  const saved=rgSane(rgUI().run); if(saved&&saved.phase!=='over') rg.run=saved; else { rg.run=null; rgUI().run=null; }
  rgPaintAll(true); setTimeout(()=>{ if(rg.active) rgEnter(); },700); }
function rgEnter(){ if(rg.run){ if(rg.run.phase==='draft') rgDraftModal(rg.run._last||null); else rgResumeModal(); } else rgStartModal(); }
function rgClose(force){ if(!rg.active) return; if(rg.busy&&!force){ toast('Wait for the reels to stop'); Snd.err(); return; } rg.auto=false; rgModalClose(true); const el=$('#rogue'); el.className='closing'; Snd.click(); rgSave();
  setTimeout(()=>{ el.hidden=true; el.className=''; rg.active=false; document.body.classList.remove('rgOn'); try{ Snd.setMode&&Snd.setMode('base'); }catch(_){} state.balShown=state.bal; renderHUD(); try{ lobbyStats&&lobbyStats(); }catch(_){} rgTile(); save(); },800); }

/* ---------- painting ---------- */
function rgPaintAll(first){ const run=rg.run, u=rgUI(); rgDisp('rgDCr',Math.max(0,Math.round(state.bal))); rgDisp('rgDBet',run?run.u:u.bet); rgDisp('rgDWin',0);
  $('#rgHBest').textContent=u.best||0; if(!run){ $('#rgLF').textContent='-'; $('#rgLB').textContent='NO RUN'; $('#rgLS').textContent='0'; $('#rgQi').style.width='0'; $('#rgQn').textContent='INSERT COIN'; $('#rgHFloor').textContent='-'; $('#rgHBank').textContent='$0'; $('#rgPerks').innerHTML='<em>NO PERKS YET</em>'; $('#rgLcd').classList.remove('boss'); $('#rgCab').classList.remove('boss'); $('#rgBossSm').hidden=true; rgBtns(); return; }
  rgPaintRun(first); }
function rgPaintRun(){ const run=rg.run; if(!run) return; const boss=run.boss; $('#rgLF').textContent=run.floor; $('#rgHFloor').textContent=run.floor; $('#rgHBank').textContent=rgC(run.bank*run.u);
  $('#rgLB').textContent=boss?boss.name.toUpperCase():(run.floor<4?'WARM UP':'THE CLIMB'); $('#rgLcd').classList.toggle('boss',!!boss); $('#rgCab').classList.toggle('boss',!!boss);
  const bs=$('#rgBossSm'); bs.hidden=!boss; if(boss){ $('use',bs).setAttribute('href','#s-B-'+boss.id); bs.style.setProperty('--bc',boss.col); }
  $('#rgLQt').textContent=boss?'BOSS HP':'RENT'; const p=Math.max(0,Math.min(1,run.score/run.quota)); $('#rgQi').style.width=(p*100)+'%'; $('#rgQbar').classList.toggle('ok',run.score>=run.quota); $('#rgLQp').textContent=Math.round(p*100)+'%';
  $('#rgQn').textContent=(run.score>=run.quota?'COVERED ':'')+rgC(run.score*run.u)+' / '+rgC(run.quota*run.u); const sp=$('#rgLS'); sp.textContent=run.spinsLeft; sp.classList.toggle('low',run.spinsLeft<=3&&run.spinsLeft>0);
  const ps=Object.keys(run.perks).filter(k=>run.perks[k]>0); const shown=ps.slice(0,9); $('#rgPerks').innerHTML=ps.length?shown.map(k=>`<i title="${RG_PK[k].name}">${rgSym(RG_PK[k].sym)}${run.perks[k]>1?`<b>${run.perks[k]}</b>`:''}</i>`).join('')+(ps.length>9?`<em>+${ps.length-9}</em>`:''):'<em>NO PERKS YET</em>'; $('#rgPb').textContent=ps.length;
  rgDisp('rgDCr',Math.max(0,Math.round(state.bal))); rgDisp('rgDBet',run.u); rgBtns(); }
function rgBtns(){ const run=rg.run, play=run&&run.phase==='play', idle=play&&!rg.busy&&rg.mode==='idle'; const sp=$('#rgSpin'), L=$('#rgSpinL'), S=$('#rgSpinS');
  sp.classList.remove('gold','red'); let lab='SPIN', sub='', dis=false;
  if(rg.primary){ lab=rg.primary.label; sub=rg.primary.sub||''; dis=false; sp.classList.add('gold'); sp.classList.remove('idle'); }
  else if(rg.mode==='nudge'){ lab='NO NUDGE'; sub='keep these reels'; sp.classList.add('red'); }
  else if(!run){ lab='START'; sub='buy in'; }
  else if(!play){ lab='...'; dis=true; }
  else if(run.spinsLeft<=0&&!rg.busy){ lab='RENT'; sub='floor is over'; sp.classList.add('gold'); }
  else { sub=run.spinsLeft+' left'; dis=rg.busy; }
  L.textContent=lab; S.textContent=sub; sp.disabled=dis&&!rg.primary; sp.classList.toggle('idle',!dis&&!rg.primary&&rg.mode==='idle'&&!rg.busy);
  const t=run?run.tokens:{nudge:0,hold:0}; $$('.rgBtn.hold').forEach((b,i)=>{ b.disabled=!idle||t.hold<=0; b.classList.toggle('lit',idle&&t.hold>0&&!rg.held[i]); b.classList.toggle('held',!!rg.held[i]); });
  $('#rgHI').innerHTML=run?`HOLDS <b>${t.hold}</b> &middot; NUDGES <b>${t.nudge}</b>${run.tokens.mull?` &middot; FREE SPIN <b>${run.tokens.mull}</b>`:''}`:''; $('#rgNb').textContent=t.nudge; $('#rgNb').style.display=t.nudge?'':'none';
  const bn=$('#rgBNudge'); bn.classList.toggle('lit',rg.mode==='nudge'); bn.disabled=!(rg.mode==='nudge'); const bg=$('#rgBGamble'); const gOk=idle&&rg.lastWin>=1.5; bg.classList.toggle('lit',gOk); bg.disabled=!gOk;
  $('#rgBPerks').disabled=!run; $('#rgBAuto').disabled=!play; $('#rgBAuto').classList.toggle('on',rg.auto); $('small',$('#rgBAuto')).textContent=rg.auto?'on':'off'; }
function rgMsg(t,flash){ const m=$('#rgMsg'); if(!m) return; m.className='rgMsg'; m.innerHTML=`<span>${t}</span>`; const s=$('span',m); requestAnimationFrame(()=>{ const over=s.scrollWidth-m.clientWidth+14; if(over>0){ m.classList.add('long'); m.style.setProperty('--sx',(-over)+'px'); } }); if(flash) m.animate([{filter:'brightness(2.2)'},{filter:'none'}],{duration:500}); }
function rgFloat(text,x,y,col){ const f=document.createElement('div'); f.className='rgFlt'; f.textContent=text; f.style.left=x+'px'; f.style.top=y+'px'; if(col) f.style.color=col; $('#rgCab').appendChild(f); setTimeout(()=>f.remove(),1400); }
function rgBanner(text,sub,ms){ const g=$('#rgGlass'), b=document.createElement('div'); b.className='rgBan'; b.innerHTML=`<div>${text}${sub?`<small>${sub}</small>`:''}</div>`; g.appendChild(b); if(ms) b.style.animationDuration=ms+'ms'; setTimeout(()=>b.remove(),(ms||2100)+100); }
function rgAmount(text,tier){ const a=$('#rgAmt'); a.innerHTML=text; a.className='rgAmt on'; if(tier) a.dataset.t=tier; }
const rgAmountOff=()=>{ const a=$('#rgAmt'); a.className='rgAmt'; };
function rgCount(el,to,ms,fmtf){ const t0=performance.now(); return new Promise(res=>{ (function f(){ const k=Math.min(1,(performance.now()-t0)/ms); el(fmtf(to*(1-Math.pow(1-k,3)))); if(k<1) requestAnimationFrame(f); else res(); })(); }); }

/* ---------- reels ---------- */
function rgSetReel(c,rows){ const r=rg.reels[c]; r.st.innerHTML=rows.map(rgCell).join(''); r.cur=rows.slice(); r.st.style.transform=''; }
function rgSpinReel(c,rows,dur,tense){ return new Promise(res=>{ const r=rg.reels[c], H=r.el.clientHeight/3, N=14+c*6+(tense?9:0); const list=[...rows,...Array.from({length:N},rgFill),...r.cur], start=-(list.length-3)*H;
  r.st.innerHTML=list.map(rgCell).join(''); r.el.classList.add('mv'); const a=r.st.animate([{transform:`translateY(${start}px)`,easing:'ease-out'},{transform:`translateY(${start-14}px)`,offset:.07,easing:'cubic-bezier(.4,0,.3,1)'},{transform:'translateY(16px)',offset:.93,easing:'ease-out'},{transform:'translateY(0px)'}],{duration:dur,fill:'forwards'});
  if(c===0) for(let k=0;k<Math.round(dur/110);k++) setTimeout(()=>rgSnd.tick(k%5),k*110); setTimeout(()=>r.el.classList.remove('mv'),dur*.8);
  a.onfinish=()=>{ rgSetReel(c,rows); a.cancel(); rgSnd.stop(c); jelly(r.el,'jig'); Hap.go(12); res(); }; }); }
function rgSlide(c,rows,dir){ return new Promise(res=>{ const r=rg.reels[c], H=r.el.clientHeight/3, old=r.cur; const list=dir>0?[...old,rows[2]]:[rows[0],...old]; r.st.innerHTML=list.map(rgCell).join(''); const a=r.st.animate(dir>0?[{transform:'translateY(0)'},{transform:`translateY(${-H}px)`}]:[{transform:`translateY(${-H}px)`},{transform:'translateY(0)'}],{duration:rg.turbo?180:340,easing:'cubic-bezier(.3,1.5,.5,1)',fill:'forwards'}); Snd.tone(300,.06,'square',.06); a.onfinish=()=>{ rgSetReel(c,rows); a.cancel(); res(); }; }); }
function rgClearHi(){ $$('.rgCell.win,.rgCell.trig,.rgCell.wildhold').forEach(c=>c.classList.remove('win','trig','wildhold')); $$('.rgReel').forEach(r=>r.classList.remove('held')); }
function rgMark(c,r,cls){ const cell=rg.reels[c].st.children[r]; cell&&cell.classList.add(cls); }
/* anticipation: if the first reels already show two of a trigger symbol the last reels crawl */
function rgTenseAt(grid){ const need={SCATTER:3,COIN:4,CHEST:3,DICE:3,CLOVER:3,HORSESHOE:3}; for(const s in need){ let n=0; for(let c=0;c<3;c++) for(let r=0;r<3;r++) if(grid[c][r]===s) n++; if(n>=need[s]-2&&n>=2) return s; } return null; }
async function rgReelsTo(grid,held){ const tense=rgTenseAt(grid); const base=rg.turbo?560:1000, gap=rg.turbo?130:230; const ps=[];
  for(let c=0;c<5;c++){ if(held&&held[c]) continue; const t=tense&&c>=3; if(t&&c===3){ setTimeout(()=>{ rgMsg(RG_NAME[tense]+' ... COME ON'); $('#rgCab').classList.add('tense'); for(let k=0;k<12;k++) setTimeout(()=>Snd.tone(300+k*55,.12,'sawtooth',.03),k*85); },base+gap*3-200); } ps.push(rgSpinReel(c,grid[c],base+c*gap+(t?(c-2)*(rg.turbo?300:820):0),t)); }
  await Promise.all(ps); $('#rgCab').classList.remove('tense'); }

/* ---------- the spin ---------- */
function rgAuto(on){ rg.auto=on===undefined?!rg.auto:!!on; rgSnd.clack(); rgBtns(); if(rg.auto&&!rg.busy&&rg.mode==='idle') setTimeout(()=>{ if(rg.auto) rgPress(); },300); }
function rgHold(i){ const run=rg.run; if(!run||rg.busy||rg.mode!=='idle'||run.phase!=='play') return; if(run.tokens.hold<=0){ Snd.err(); rgMsg('NO HOLDS LEFT'); return; } rg.held[i]=rg.held[i]?0:1; rgSnd.clack(); rg.reels[i].el.classList.toggle('held',!!rg.held[i]); rgBtns(); }
function rgPress(){ if(!rg.active) return; if(rg.primary){ const p=rg.primary; rg.primary=null; rgBtns(); p.fn(); return; } if(rg.mode==='nudge'){ if(rg.nudgeRes) rg.nudgeRes(null); return; }
  if(!rg.run){ rgStartModal(); return; } if(rg.busy||rg.modal) return; if(rg.run.phase!=='play') return; if(rg.run.spinsLeft<=0){ rgFloorEnd(); return; } rgSpinOnce(); }
async function rgSpinOnce(){ const run=rg.run; rg.busy=true; rg.lastWin=0; rgAmountOff(); rgClearHi(); $('#rgDWin').classList.remove('win'); rgDisp('rgDWin',0); $('#rgSpin').classList.add('press'); setTimeout(()=>$('#rgSpin').classList.remove('press'),160);
  const usedHold=rg.held.some(x=>x), held=usedHold?rg.held.slice():null; if(usedHold){ run.tokens.hold--; } rg.held=[0,0,0,0,0]; rgBtns(); wake(); rgSnd.lever(); Hap.go(15);
  rgMsg(usedHold?'HOLDING... SPIN!':'GOOD LUCK'); let grid=rgSpin(run,held); rgSave(); await rgReelsTo(grid,held);
  /* nudge: if one step on a reel would improve things and you still have a nudge, the machine lights NUDGE */
  while(run.tokens.nudge>0){ const nb=rgNudgeBest(run,grid); if(!nb) break; if(rg.auto){ grid=rgNudgeApply(run,nb.c,nb.d); await rgSlide(nb.c,grid[nb.c],nb.d); rgMsg('AUTO NUDGE'); await rgSleep(300); continue; }
    const pick=await rgNudgePhase(nb); if(!pick) break; grid=rgNudgeApply(run,pick.c,pick.d); await rgSlide(pick.c,grid[pick.c],pick.d); await rgSleep(250); }
  const out=rgSettle(run,grid); await rgPresent(out,grid); }
function rgNudgePhase(nb){ return new Promise(res=>{ rg.mode='nudge'; rg.nb=nb; rgBtns(); rgMsg('NUDGE AVAILABLE &mdash; TAP AN ARROW',true); Snd.tone(880,.1,'square',.06); Snd.tone(1320,.12,'square',.06,.1);
  const arrows=[]; const done=v=>{ rg.mode='idle'; rg.nb=null; rg.nudgeRes=null; arrows.forEach(a=>a.remove()); clearTimeout(hint); rgBtns(); res(v); };
  rg.nudgeRes=done; rg.reels.forEach((r,c)=>{ for(const d of [1,-1]){ const b=document.createElement('button'); b.type='button'; b.className='rgNdg '+(d>0?'u':'d'); b.textContent=d>0?'▲':'▼'; b.setAttribute('aria-label','Nudge reel '+(c+1)+(d>0?' up':' down')); b.onclick=e=>{ e.stopPropagation(); wake(); rgSnd.clack(); done({c,d}); }; r.el.appendChild(b); arrows.push(b); } });
  const hint=setTimeout(()=>{ if(rg.mode!=='nudge') return; const dir=nb.d; arrows.forEach(a=>{ const [c,d]=[arrows.indexOf(a)>>1,(arrows.indexOf(a)&1)?-1:1]; if(c===nb.c&&d===nb.d) a.classList.add('best'); }); rgMsg('LOOK CLOSER...'); },3500);
  $('#rgBNudge').onclick=()=>{ wake(); if(rg.mode==='nudge') done({c:nb.c,d:nb.d}); }; }); }
function rgNudgeBtn(){ if(rg.mode==='nudge'&&rg.nudgeRes&&rg.nb){ rg.nudgeRes({c:rg.nb.c,d:rg.nb.d}); } }
const RG_WAIT={win:900,nice:1400,big:2400,super:3400,mega:4400,jackpot:5600};
async function rgPresent(out,grid){ const run=rg.run, u=run.u; const hasFeat=out.trig.length>0;
  if(out.win>0){ const tier=tierOf(out.win*u,u); const best=out.ev.wins.slice().sort((a,b)=>b.pay-a.pay)[0];
    out.ev.wins.forEach(w=>w.cells.forEach((rows,c)=>rows.forEach(r=>rgMark(c,r,'win')))); rgDisp('rgDWin',rgMoney(out.win),true); Snd.win(tier); Hap.go(tier==='win'?[20]:[20,30,20]); if(tier!=='win') { flash(); shake(TIERS[tier][1]*.7); }
    rgMsg(`${RG_NAME[best.sym]} x${best.L} &middot; ${best.ways} way${best.ways>1?'s':''}${out.ev.wins.length>1?' +'+(out.ev.wins.length-1)+' more':''}`); const amt=TIERS[tier][0];
    rgAmount(`<small>${amt}</small><span id="rgAmN">$0</span>`,tier); rgCount(v=>{ const e=$('#rgAmN'); if(e) e.textContent=fmt(Math.round(v)); },rgMoney(out.win),Math.min(1600,500+TIERS[tier][1]*500),x=>x); if(run.streak>=2&&rgP(run,'streak')) rgFloat('STREAK x'+run.streak,180,230,'#7bffa7');
    if(tier!=='win') burst(Math.round(8+TIERS[tier][1]*10),innerWidth/2,innerHeight*.4,5+TIERS[tier][1]*3,'spark'); if(run.boss){ const b=$('#rgBossSm'); b.classList.remove('hurt'); void b.getBoundingClientRect(); b.classList.add('hurt'); rgSnd.hit(); rgFloat('-'+rgC(out.win*u),308,100,'#ff8a7a'); } $('#rgCab').classList.remove('hit'); void $('#rgCab').offsetWidth; $('#rgCab').classList.add('hit');
    rgPaintRun(); if(run.score>=run.quota&&run.score-out.win<run.quota){ rgFloat('RENT COVERED!',180,100,'#ffe066'); Snd.tone(1046,.2,'triangle',.1); Snd.tone(1568,.3,'triangle',.1,.12); }
    await rgSleep(hasFeat?1100:RG_WAIT[tier]*.75); }
  else { rgMsg(out.free?'MULLIGAN! THAT SPIN IS FREE':out.tax?'THE TAXMAN TAKES AN EXTRA SPIN':'NO WIN &middot; '+(out.token?'':'TRY AGAIN')); if(out.tax){ rgSnd.lose(); rgFloat('-1 SPIN',308,100,'#ff8a7a'); } if(out.free) rgFloat('FREE SPIN',180,100,'#7bffa7'); await rgSleep(450); }
  if(out.token){ rgMsg(out.token==='nudge'?'THE REELS TWITCH... +1 NUDGE':'LUCKY LAMP... +1 HOLD',true); rgFloat('+1 '+out.token.toUpperCase(),180,260,'#7be0ff'); Snd.tone(1200,.08,'square',.07); Snd.tone(1800,.12,'square',.07,.09); await rgSleep(500); }
  rgAmountOff(); rgPaintRun();
  for(const kind of out.trig){ rgAmountOff(); await rgFeature(kind,grid); }
  rg.lastWin=out.win; rg.busy=false; rgSave(); rgPaintRun(); if(!rg.active) return;
  if(run.spinsLeft<=0){ await rgSleep(300); rgFloorEnd(); return; }
  if(rg.auto) setTimeout(()=>{ if(rg.auto&&rg.active&&!rg.busy&&rg.mode==='idle'&&!rg.modal) rgPress(); },rg.turbo?250:650); }
const RG_FNAME={free:['FREE SPINS','STICKY WILDS &middot; MULTIPLIER CLIMBS'],hold:['HOLD &amp; SPIN','LOCK THE COINS &middot; 3 RESPINS'],chest:['TREASURE PICK','OPEN THE CHESTS'],trail:['LUCKY TRAIL','ROLL TO THE FINISH'],wheel:['LUCKY WHEEL','ROUND AND ROUND'],drop:['LUCKY DROP','MIND THE PEGS']};
async function rgFeature(kind,grid){ const run=rg.run; const sym={free:'SCATTER',hold:'COIN',chest:'CHEST',trail:'DICE',wheel:'CLOVER',drop:'HORSESHOE'}[kind];
  grid.forEach((col,c)=>col.forEach((s,r)=>{ if(s===sym) rgMark(c,r,'trig'); })); rgSnd.feat(); flash(); shake(.8); Hap.go([30,40,30,40]); $('#rgCab').classList.add('fs'); rgBanner(RG_FNAME[kind][0],RG_FNAME[kind][1]); rgMsg(RG_FNAME[kind][0]+'!',true); burst(26,innerWidth/2,innerHeight*.4,8,'spark'); await sleep(2100); rgClearHi();
  run.stats.feat[kind]=(run.stats.feat[kind]||0)+1; let amt=0; try{ amt=await rgMini[kind](run,grid); }catch(e){ console.error(e); amt=0; } $('#rgCab').classList.remove('fs'); rgMiniClose(); rgClearHi();
  amt=Math.max(0,+amt||0); if(amt>0){ rgAdd(run,amt); const tier=tierOf(amt*run.u,run.u); rgDisp('rgDWin',rgMoney(amt),true); rgMsg(RG_FNAME[kind][0]+' PAID '+rgC(amt*run.u),true); Snd.win(tier); flash(); rgAmount(`<small>${RG_FNAME[kind][0]}</small><span>${fmt(rgMoney(amt))}</span>`,tier); rgPaintRun(); rgFloat('+'+rgC(amt*run.u),180,230,'#ffe066'); await rgSleep(1500); rgAmountOff(); }
  else { rgMsg(RG_FNAME[kind][0]+' ... NOTHING THIS TIME'); await rgSleep(700); } rgSave(); }
async function rgGambleBtn(){ const run=rg.run; if(!run||rg.busy||rg.mode!=='idle'||rg.lastWin<1.5) return; const w=rg.lastWin; rg.lastWin=0; rg.busy=true; rgBtns(); rgAmountOff(); rgClearHi(); Snd.click();
  let res=w; try{ res=await rgMini.gamble(run,w); }catch(e){ console.error(e); } rgMiniClose(); res=Math.max(0,+res||0); const d=res-w; if(d!==0) rgAdd(run,d); run.stats.feat.gamble=(run.stats.feat.gamble||0)+1; rgDisp('rgDWin',rgMoney(res),res>0); rgMsg(res>0?'GAMBLE COLLECTED '+rgC(res*run.u):'GAMBLE LOST'); rgPaintRun(); rg.busy=false; rgSave(); rgBtns(); if(run.spinsLeft<=0) setTimeout(rgFloorEnd,500); }

/* ---------- floors, rent, perks ---------- */
async function rgFloorEnd(){ const run=rg.run; if(!run||run.phase!=='play'||rg.busy&&rg.mode!=='idle') return; rg.busy=true; rg.auto=false; rgBtns(); rgMsg('RENT IS DUE...',true); Snd.tone(220,.4,'sawtooth',.08,0,.5); await sleep(900);
  const o=rgEndFloor(run); o.floor=run.floor; if(o.saved){ rgBanner('SAFETY NET','YOU SURVIVE &middot; REPLAY THE FLOOR'); rgSnd.perk(); await sleep(2300); rg.busy=false; rgPaintAll(); rgSave(); rgMsg('FLOOR '+run.floor+' AGAIN'); return; }
  if(o.pass){ rg._last=o; run._last=o; rgUI().best=Math.max(rgUI().best,run.floor); if(run.boss) rgUI().bosses=(rgUI().bosses||0)+1; rgBanner(run.boss?'BOSS DEFEATED':'RENT PAID','FLOOR '+run.floor+' CLEARED'); Snd.win(run.boss?'super':'big'); flash(); shake(1); burst(40,innerWidth/2,innerHeight*.4,9,'spark'); if(run.boss) coinRain&&coinRain(40); rgPaintRun(); rgSave(); await sleep(2200); rg.busy=false; rgDraftModal(o); }
  else { rgSnd.lose(); rgBanner('EVICTED','YOU COULD NOT PAY THE RENT'); shake(1.2); await sleep(2200); rg.busy=false; rgOverModal(o); } }
function rgPerkCard(id,lv){ const p=RG_PK[id]; const have=lv||0; return `<button class="pkK r${p.r}" type="button" data-p="${id}"><span class="ic">${rgSym(p.sym)}</span><span><b>${p.name}</b><small>${p.desc}</small>${have?`<span class="lv">you have x${have}</span>`:''}</span><em>${['common','uncommon','rare'][p.r]}</em></button>`; }
function rgDraftModal(o){ const run=rg.run; if(!run||run.phase!=='draft') return; const bank=rgMoney(run.bank); o=o||run._last||{};
  const el=rgModal(`<h2>${run.boss?'BOSS DEFEATED':'FLOOR '+run.floor+' CLEARED'}</h2><div class="st"><span>Score</span><b>${rgC(rgMoney(o.score??run.quota))}</b><span>Rent</span><b>-${rgC(rgMoney(o.quota??run.quota))}</b><span>Surplus</span><b>${rgC(rgMoney(o.surplus||0))}</b>${o.bounty?`<span>Boss bounty</span><b>+${rgC(rgMoney(o.bounty))}</b>`:''}${o.interest?`<span>Interest</span><b>+${rgC(rgMoney(o.interest))}</b>`:''}<span>Bank</span><b>${rgC(bank)}</b></div>
   <p>Take a perk and climb to floor ${run.floor+1} (rent ${rgC(rgMoney(rgFloorCfg(run.floor+1,run).quota))}) or cash out your bank.</p><div class="pkG" id="rgPk">${run.drafts.map(id=>rgPerkCard(id,rgP(run,id))).join('')}</div>
   <div class="row"><button class="rbtn alt" id="rgCash" type="button">CASH OUT ${fmt(bank)}</button></div><p style="font-size:10.5px;opacity:.75">Evicted later: you keep only ${Math.round(RG_CONSOL*100)}% of the bank${run.piggy?' plus your piggy bank':''}.</p>`);
  rgSnd.perk(); $$('.pkK',el).forEach(b=>b.onclick=()=>{ if(el.dataset.done) return; el.dataset.done=1; wake(); const id=b.dataset.p; b.classList.add('pick'); rgSnd.perk(); burst(18,innerWidth/2,innerHeight*.5,7,'spark'); Hap.go([20,30]); setTimeout(()=>{ rgTake(run,id); delete run._last; rgStartFloor(run); rgSave(); rgModalClose(); rgPaintAll(); rgFloorIntro(); },520); });
  $('#rgCash',el).onclick=()=>{ if(el.dataset.done) return; el.dataset.done=1; wake(); Snd.click(); rgModalClose(); rgCashOut(true); }; }
async function rgFloorIntro(){ const run=rg.run; if(!run) return; rgClearHi(); for(let c=0;c<5;c++) rgSetReel(c,[rgFill(),rgFill(),rgFill()]); rgMsg('FLOOR '+run.floor+' &middot; RENT '+rgC(run.quota*run.u)+' &middot; '+run.spinsLeft+' SPINS',true);
  if(run.boss){ rg.busy=true; rgBtns(); rgSnd.boss(); shake(1.4); const b=run.boss; const d=document.createElement('div'); d.className='rgBossIn'; d.style.setProperty('--bc',b.col); d.innerHTML=`<svg viewBox="0 0 100 100"><use href="#s-B-${b.id}"/></svg><b>${b.name.toUpperCase()}</b><small>${b.sub}</small><small style="margin-top:4px;color:#ffd35c">HP ${rgC(run.quota*run.u)} &middot; ${run.spinsLeft} SPINS</small><em>TAP TO FIGHT</em>`; $('#rgGlass').appendChild(d);
    await new Promise(res=>{ const go=()=>{ d.style.transition='opacity .4s'; d.style.opacity=0; setTimeout(()=>{ d.remove(); res(); },400); }; d.onclick=()=>{ wake(); go(); }; setTimeout(go,6500); }); rg.busy=false; }
  else rgBanner('FLOOR '+run.floor,'RENT '+rgC(run.quota*run.u)+' &middot; '+run.spinsLeft+' SPINS'); rgBtns(); if(rg.auto) setTimeout(()=>rgPress(),700); }
function rgOverModal(o){ const run=rg.run; const pay=rgMoney(o.payout), u=rgUI(); const el=rgModal(`<h2>EVICTED</h2><p>Floor ${run.floor}: you scored ${rgC(rgMoney(o.score))} but the rent was ${rgC(rgMoney(o.quota))}.</p><div class="st"><span>Bank</span><b>${rgC(rgMoney(run.bank))}</b><span>Kept (${Math.round(RG_CONSOL*100)}%${run.piggy?' + piggy':''})</span><b>${fmt(pay)}</b><span>Floors cleared</span><b>${run.floor-1}</b><span>Spins played</span><b>${run.stats.spins}</b></div><div class="big">${fmt(pay)}</div><div class="row"><button class="rbtn" id="rgOk" type="button">${pay>0?'COLLECT':'OK'}</button></div>`);
  $('#rgOk',el).onclick=()=>{ if(el.dataset.done) return; el.dataset.done=1; wake(); Snd.click(); rgModalClose(); u.evicted++; rgFinish(pay,false); }; }
async function rgCashOut(){ const run=rg.run; if(!run) return; const pay=rgMoney(rgPayout(run,true)); rgUI().best=Math.max(rgUI().best,run.floor-1); await rgFinish(pay,true); }
async function rgFinish(pay,cash){ const run=rg.run, u=rgUI(); rg.busy=true; rgBtns(); const bet=run.u; pay=Math.max(0,Math.min(pay,9e17-state.bal)); u.runs++; u.paid+=pay; if(pay>u.bestPay) u.bestPay=pay; const fl=run.floor-(cash?0:1); u.best=Math.max(u.best,fl); rg.run=null; u.run=null; rgSave();
  if(pay>0){ state.bal+=pay; rg.sesWon+=pay; const tier=tierOf(pay,bet*RGK.BUYIN); rgMsg((cash?'CASHED OUT ':'KEPT ')+fmt(pay),true); rgAmount(`<small>${cash?'CASH OUT':'LEFTOVERS'}</small><span>${fmt(pay)}</span>`,tier); Snd.win(tier); flash(); tweenBal(state.bal,1600); coinPayout(pay,bet*RGK.BUYIN,false,rgEx()); await sleep({win:2400,nice:3300,big:5200,super:7000,mega:8400,jackpot:10500}[tier]); rgAmountOff(); }
  else { rgMsg('BETTER LUCK NEXT RUN'); await sleep(800); }
  rg.busy=false; rg.lastWin=0; rgClearHi(); rgPaintAll(); renderHUD(); rgStartModal(); }

/* ---------- start / resume ---------- */
const rgEx=()=>({slot:$('#rgSlot'),tray:$('#rgTray'),cab:$('#rgCab'),frame:$('#rgGlass'),from:$('#rgSpin'),bal:$('#rgDCr')});
function rgStartModal(){ const u=rgUI(); const el=rgModal(`<h2>ROGUE RUN</h2><p>Buy in and climb. Every floor gives you spins and a rent to beat. Pay it, bank the rest, draft a perk, then cash out or push your luck. Miss the rent and you keep only ${Math.round(RG_CONSOL*100)}% of your bank.</p>
  <div class="bets" id="rgBets">${RG_BETS.map(b=>`<button type="button" data-b="${b}" class="${u.bet===b?'on':''}${state.bal<b*RGK.BUYIN?' dim':''}">${rgC(b)}</button>`).join('')}</div><p style="margin:0">Choose your bet unit. Everything on this machine is counted in it.</p><div class="big" id="rgBuy"></div>
  <div class="row"><button class="rbtn alt" id="rgGo" type="button">INSERT COIN</button><button class="rbtn ghost" id="rgTb" type="button">PAYTABLE</button></div>
  <div class="st"><span>Runs played</span><b>${u.runs}</b><span>Best floor</span><b>${u.best}</b><span>Bosses beaten</span><b>${u.bosses||0}</b><span>Biggest payout</span><b>${rgC(u.bestPay)}</b><span>Total paid out</span><b>${rgC(u.paid)}</b></div>`);
  const paint=()=>{ const cost=u.bet*RGK.BUYIN; $('#rgBuy',el).textContent='Buy-in '+fmt(cost); $('#rgGo',el).disabled=state.bal<cost; $$('#rgBets button',el).forEach(b=>b.classList.toggle('on',+b.dataset.b===u.bet)); }; paint();
  $$('#rgBets button',el).forEach(b=>b.onclick=()=>{ wake(); Snd.click(); u.bet=+b.dataset.b; paint(); rgDisp('rgDBet',u.bet); jelly(b,'jig'); });
  $('#rgTb',el).onclick=()=>{ wake(); Snd.click(); rgTableModal(true); }; $('#rgGo',el).onclick=()=>{ if(el.dataset.done) return; const cost=u.bet*RGK.BUYIN; if(state.bal<cost){ Snd.err(); toast('You need '+fmt(cost)+' to buy in'); jelly($('#rgGo',el),'jig'); return; } el.dataset.done=1; wake(); rgModalClose(); rgBegin(u.bet); }; }
async function rgBegin(bet){ const cost=bet*RGK.BUYIN; if(state.bal<cost){ rgStartModal(); return; } rg.busy=true; rgBtns(); state.bal-=cost; tweenBal(state.bal,400); renderHUD(); rgDisp('rgDCr',Math.max(0,Math.round(state.bal))); rgMsg('INSERTING COIN...'); await coinInsert(false,rgEx());
  rg.run=RGK.newRun(bet); rg.sesWon=0; rg.lastWin=0; rg.held=[0,0,0,0,0]; rgUI().bet=bet; save(); rgSave(); rg.busy=false; rgPaintAll(); rgSnd.feat(); await rgFloorIntro(); }
function rgResumeModal(){ const run=rg.run, el=rgModal(`<h2>RUN IN PROGRESS</h2><div class="st"><span>Floor</span><b>${run.floor}</b><span>Spins left</span><b>${run.spinsLeft}</b><span>Score / rent</span><b>${rgC(rgMoney(run.score))} / ${rgC(rgMoney(run.quota))}</b><span>Bank</span><b>${rgC(rgMoney(run.bank))}</b><span>Perks</span><b>${Object.values(run.perks).reduce((a,b)=>a+b,0)}</b></div><div class="row"><button class="rbtn alt" id="rgRes" type="button">RESUME</button><button class="rbtn dng" id="rgFor" type="button">FORFEIT</button></div><p style="font-size:10.5px;opacity:.75">Forfeiting counts as an eviction: you keep ${Math.round(RG_CONSOL*100)}% of the bank.</p>`);
  $('#rgRes',el).onclick=()=>{ wake(); Snd.click(); rgModalClose(); rgMsg('WELCOME BACK &middot; FLOOR '+run.floor); rgPaintAll(); }; $('#rgFor',el).onclick=()=>{ if(el.dataset.done) return; el.dataset.done=1; wake(); Snd.click(); rgModalClose(); rgUI().evicted++; rgFinish(rgMoney(rgPayout(run,false)),false); }; }
function rgModal(html){ rgModalClose(true); const m=document.createElement('div'); m.className='rgM'; m.innerHTML=`<div class="box">${html}</div>`; $('#rogue').appendChild(m); rg.modal=m; rgBtns(); return m; }
function rgModalClose(now){ const m=rg.modal; if(!m) return; rg.modal=null; if(now){ m.remove(); } else { m.style.transition='opacity .3s'; m.style.opacity=0; setTimeout(()=>m.remove(),320); } if(rg.active) rgBtns(); }
function rgPerksModal(){ const run=rg.run; if(!run) return; const ps=Object.keys(run.perks).filter(k=>run.perks[k]>0); const el=rgModal(`<h2>YOUR PERKS</h2>${ps.length?`<div class="pkG">${ps.map(id=>rgPerkCard(id,run.perks[id]).replace('<em>','<em hidden>')).join('')}</div>`:'<p>You have no perks yet. Clear a floor to draft one.</p>'}<div class="row"><button class="rbtn" id="rgPk" type="button">CLOSE</button></div>`); $$('.pkK',el).forEach(b=>b.style.animation='none'); $('#rgPk',el).onclick=()=>{ Snd.click(); rgModalClose(); if(!run) return; if(run.phase==='draft'&&rg.active) rgDraftModal(run._last); }; }
function rgTableModal(fromStart){ const u=rg.run?rg.run.u:rgUI().bet; const rows=RG_PAYSYM.map(s=>`<span class="sy">${rgSym(s)}</span><span>${RG_PAY[s].map((x,i)=>`<b>${i+3}</b> ${rgC(x*RG_K.base*u)}`).join(' &middot; ')}</span>`).join('');
  const el=rgModal(`<h2>PAYTABLE</h2><p>243 ways: matching symbols on neighbouring reels from the left, any row. Wild (reels 2-4) replaces any fruit. Amounts are per way at your bet unit of ${fmt(u)}.</p><div class="rgPT">${rows}</div>
  <div class="rgPT"><span class="sy">${rgSym('SCATTER')}</span><span><b>3+ Scatter</b>: Free Spins, sticky wilds, multiplier climbs</span><span class="sy">${rgSym('COIN')}</span><span><b>4+ Coin</b>: Hold &amp; Spin, 3 respins, jackpots, fill the grid for the Grand</span><span class="sy">${rgSym('CHEST')}</span><span><b>3+ Chest</b>: Treasure Pick</span><span class="sy">${rgSym('DICE')}</span><span><b>3+ Dice</b>: Lucky Trail</span><span class="sy">${rgSym('CLOVER')}</span><span><b>3+ Clover</b>: Lucky Wheel</span><span class="sy">${rgSym('HORSESHOE')}</span><span><b>3+ Horseshoe</b>: Lucky Drop</span></div>
  <p>Hold keeps reels for the next spin. Nudge shifts one reel by a step when it would help. After a win you can gamble it (red or black). Every 4th floor is a boss with a rule of its own.</p><div class="row"><button class="rbtn" id="rgPk" type="button">CLOSE</button></div>`); $('#rgPk',el).onclick=()=>{ Snd.click(); rgModalClose(); if(fromStart) rgStartModal(); }; }

/* ---------- entry from the Slots screen ---------- */
function rgTile(){ const b=$('#chRogue'); if(!b) return; const r=rgSane(rgUI().run); b.classList.toggle('run',!!(r&&r.phase!=='over')); b.textContent=(r&&r.phase!=='over')?'ROGUE RUN ▶ floor '+r.floor:'ROGUE RUN'; }
{ const gt=$('#gSlots'); if(gt&&!$('.rgNew',gt)){ const n=document.createElement('i'); n.className='rgNew'; n.textContent='NEW: ROGUE RUN'; gt.appendChild(n); } }
{ const ch=$('.chips'); if(ch&&!$('#chRogue')){ const b=document.createElement('button'); b.className='chip gold rgchip'; b.id='chRogue'; b.type='button'; b.textContent='ROGUE RUN'; b.onclick=()=>{ wake(); Snd.click(); rgOpen(); }; ch.appendChild(b); setTimeout(rgTile,0); } }
const rgApplyOn=()=>document.body.classList.toggle('rgOff',ui.rgOn!==true); rgApplyOn();
window.RGU={open:rgOpen,state:rg,seg:rgSeg};
