/* ============================== INTRO (scroll-driven landing) ============================== */
/* A full-screen story shown before the welcome screen. The wheel / swipe / arrow keys do not scroll, they change the scene.
   "Enter the casino" (top right, always visible) removes it and reveals the normal home page (#welcome) underneath. */
(function introInit(){
  const skip=(navigator.webdriver&&location.hash!=='#intro')||location.hash==='#nointro'; if(skip||document.getElementById('intro')) return;
  const sym=n=>`<svg viewBox="0 0 100 100" aria-hidden="true"><use href="#s-${n}"/></svg>`;
  const SYMS=['SEVEN','DIAMOND','BELL','BAR','LEMON','CHERRY','PLUM'], rnd=a=>a[Math.floor(Math.random()*a.length)];
  const cell=s=>`<b>${sym(s)}</b>`;
  const strip=(o)=>{ const a=[]; for(let i=0;i<7;i++) a.push(SYMS[(i*3+o)%7]); return a.concat(a).map(cell).join(''); };
  const wheelBg=(()=>{ const red=new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]); const seg=360/37; let g=['#0b7a3a 0 '+seg+'deg']; for(let i=1;i<37;i++) g.push((red.has(i)?'#c4232c':'#14100c')+' '+(i*seg)+'deg '+((i+1)*seg)+'deg'); return 'conic-gradient('+g.join(',')+')'; })();
  const lanes=[['#ff8a5c',3.6],['#7bd0ff',3.1],['#c79cff',3.9],['#ffd45e',3.3]].map((l,i)=>`<div class="inLane"><i style="--c:${l[0]};animation-duration:${l[1]}s;animation-delay:-${i*.7}s">&#x1F408;</i><u style="--c:${l[0]};animation-duration:${l[1]}s;animation-delay:-${i*.7}s"></u></div>`).join('');
  const cells=Array.from({length:520},(_,i)=>{ const c=i%20, r=Math.floor(i/20); return `<i style="--d:${((c+r)*.07).toFixed(2)}s;--h:${[48,48,48,330,200,12,285,160][Math.floor(Math.random()*8)]}"></i>`; }).join('');
  const words=t=>{ let k=0; return t.split(' ').map(w=>`<span class="pw" style="--k:${k++}">${w}</span>`).join(' '); };
  const luckyBg='conic-gradient('+['#c4232c','#e2bb62','#1d6b48','#6b3fb0','#c4232c','#e2bb62','#1d6b48','#6b3fb0','#c4232c','#e2bb62','#1d6b48','#d96a1c'].map((c,i)=>`${c} ${i*30}deg ${(i+1)*30}deg`).join(',')+')';
  const JPS=[['MINI',61248],['MINOR',210000],['MAJOR',824115],['MEGA',7400000],['GRAND',128490318]];
  const BOARD=[['LuckyLuke','#ff8a5c',912400000],['NinaSpins','#7bd0ff',731250000],['HighRoller99','#c79cff',588900000],['CatQueen','#ffd45e',402110000],['PlinkoPete','#7bffa8',255300000]];
  const split=t=>{ let k=0; return t.split(' ').map(w=>`<span class="w">${[...w].map(ch=>`<i style="--k:${k++}">${ch}</i>`).join('')}</span>`).join(' '); };
  const SC=[
   {id:'hero',t:'Play-money casino',h:'99G1C',p:'Slots, tables, cats, plinko and a few machines that should not exist. Every dollar is pretend. The thrill is not.',hero:1,
    v:`<div class="inHero"><div class="inHalo"></div><div class="inOrbit"><i></i><i></i><i></i></div><div class="inFloat a">${sym('SEVEN')}</div><div class="inFloat b">${sym('DIAMOND')}</div><div class="inFloat c">${sym('SEVEN')}</div><div class="inFloat d">${sym('BELL')}</div><div class="inFloat e">${sym('CHERRY')}</div><div class="inCoin"></div></div>`},
   {id:'slots',t:'Slots',h:'Five reels. Twenty lines.',p:'Wilds, scatters, free spins, a lucky wheel and a five tier progressive jackpot. Every spin starts with a coin in the slot and a big win ends in a tray full of them.',stat:[20,'','paylines on every spin'],
    v:`<div class="inSlots" id="inS1">${[0,1,2,3,4].map(()=>`<div class="inReel"><div class="inStrip rl"></div></div>`).join('')}<div class="inPayline"></div><div class="inWinTag">BIG WIN</div></div>`},
   {id:'wheel',t:'Jackpots and the lucky wheel',h:'Five jackpots. One wheel.',p:'Mini, minor, major, mega and grand jackpots tick up with every spin. Fill the meter and the lucky wheel decides what happens next.',stat:[5,'','progressive jackpots'],
    v:`<div class="inLuck"><div class="inLw" id="inLw"><div class="inLwPtr"></div><div class="inLwDisc" style="background:${luckyBg}"></div><div class="inLwHub">SPIN</div></div><div class="inJps">${JPS.map((j,i)=>`<div class="inJp j${i}"><span>${j[0]}</span><b data-v="${j[1]}">$${j[1].toLocaleString('en-US')}</b></div>`).join('')}</div></div>`},
   {id:'tables',t:'Blackjack and roulette',h:'Take a seat',p:'Blackjack with splits, doubles, insurance and surrender. European roulette with the full table, a real wheel and a ball you can watch settle.',stat:[37,'','pockets on the wheel'],
    v:`<div class="inTables"><div class="inCards"><div class="inCard c1"><b>A</b><span>&spades;</span></div><div class="inCard c2 red"><b>K</b><span>&hearts;</span></div><div class="inBadge">21</div><div class="inChips"><i></i><i></i><i></i><i></i></div></div><div class="inWheel" style="background:${wheelBg}"><i class="inBall"></i><u></u></div></div>`},
   {id:'cats',t:'Cats and plinko',h:'Back a cat. Drop a ball.',p:'Pick your cat and watch the race unfold. Or let a ball fall through the pegs and hope it lands on the big multipliers.',stat:[6,'','cats on the track'],
    v:`<div class="inTables"><div class="inTrack">${lanes}<div class="inFinish"></div></div><div class="inPlinko" id="inPl"></div></div>`},
   {id:'classic',t:'Classic 777',h:'Pull the lever',p:'One coin, one pull, three reels. It costs a fortune and pays like one: three sevens return 7,777 times your coin.',stat:[7777,'x','paid for three sevens'],
    v:`<div class="inCab" id="inS4"><div class="inCabWin">${[0,1,2].map(()=>`<div class="inReel s"><div class="inStrip rl"></div></div>`).join('')}<div class="inPayline"></div></div><div class="inLever"><i></i></div><div class="inSlotPlate"></div><div class="inWinTag">JACKPOT</div></div>`},
   {id:'mega',t:'The mega machine',h:'520 symbols per spin',p:'A twenty reel by twenty six row monster, handed out as a gift. Chains pay from the first reel and a single spin can change everything.',stat:[520,'','symbols in play'],
    v:`<div class="inMega">${cells}<div class="inMegaBeam"></div></div>`},
   {id:'coins',t:'Real coins',h:'Hear every coin',p:'A recorded coin clink the moment a coin drops into the slot, and trays that overflow when you win big. Tap the slot and feed it.',stat:[0,'','coins fed to the machine'],
    v:`<div class="inRig" id="inRig"><div class="inRigSlot"><i></i><div></div><span>INSERT COIN</span></div><div class="inRigTray" id="inTray"></div></div>`},
   {id:'board',t:'Online leaderboards',h:'Climb the ranks',p:'Players share live leaderboards. Beat your friends, overtake the high rollers and see who is on top right now. These names are samples.',
    v:`<div class="inBoard" id="inBoard">${BOARD.map((b,i)=>`<div class="inRow" data-n="${b[2]}" style="--c:${b[1]};top:${i*54}px"><em>${i+1}</em><u>${b[0][0]}</u><span>${b[0]}</span><b>$${b[2].toLocaleString('en-US')}</b></div>`).join('')}</div>`},
   {id:'cta',t:'Ready?',h:'The house is open',p:'Everything is play money and the bankroll is generous. Climb the leaderboard, chase the jackpots, and never pay a cent.',cta:1,
    v:`<div class="inBigCoin"><b>$</b></div><div class="inRays"></div>`}
  ];
  const touch=matchMedia('(pointer:coarse)').matches;
  const ov=document.createElement('div'); ov.id='intro'; ov.setAttribute('role','dialog'); ov.setAttribute('aria-label','Welcome to 99G1C'); ov.dataset.s=0; ov.style.setProperty('--sn',0);
  ov.innerHTML=`<div class="inBg"></div><div class="inBeams"><i></i></div><div class="inGlow"></div><div class="inLayers">${Array.from({length:16},(_,i)=>{ const z=[10,26,52][i%3]; return `<i style="left:${(i*61+7)%96}%;top:${(i*37+11)%92}%;--z:${z};--sz:${z===10?26:z===26?40:64}px;--b:${z===52?2.5:z===10?.5:0}px;animation-delay:-${(i*1.7)%8}s">${sym(SYMS[i%7])}</i>`; }).join('')}</div><div class="inMarq t"></div><div class="inMarq b"></div><div class="inDust">${Array.from({length:26},(_,i)=>`<i class="${i%5===0?'cn':''}" style="left:${(i*37)%100}%;animation-duration:${6+(i%7)*1.7}s;animation-delay:-${(i*1.3)%9}s;--s:${.4+(i%5)*.25}"></i>`).join('')}</div>
   <header class="inH"><div class="inLogo">99G1C</div><button type="button" class="inEnter" id="inEnterTop">Enter the casino <span>&rarr;</span></button></header>
   <div class="inScenes">${SC.map((s,i)=>`<section class="inSc${i===0?' cur':' after'}" data-i="${i}" id="inS${i}"><div class="inVis" data-a style="--i:0"><div class="inTilt">${s.v}</div></div><div class="inTxt"><small data-a style="--i:1">${String(i+1).padStart(2,'0')} / ${String(SC.length).padStart(2,'0')} &middot; ${s.t}</small>${s.hero?`<h1 data-a style="--i:2">${s.h}</h1>`:`<h2 class="inSplit">${split(s.h)}</h2>`}${s.stat?`<div class="inStat" data-a style="--i:3"><b data-n="${s.stat[0]}" data-x="${s.stat[1]}">0</b><span>${s.stat[2]}</span></div>`:''}<p class="inSplitP">${words(s.p)}</p>${s.cta?`<button type="button" class="inEnter big" data-a style="--i:5" id="inEnterBig">Enter the casino <span>&rarr;</span></button>`:''}</div></section>`).join('')}</div>
   <nav class="inDots" aria-label="Scenes">${SC.map((s,i)=>`<button type="button" data-i="${i}" aria-label="${s.t}" class="${i===0?'on':''}"></button>`).join('')}</nav>
   <div class="inWipe">${Array.from({length:7},(_,i)=>`<i style="--d:${i*45}ms"></i>`).join('')}</div><div class="inSweep"></div><div class="inHint" id="inHint"><span>${touch?'Swipe':'Scroll'}</span><i></i></div><div class="inProg"><b id="inProg"></b></div>`;
  document.body.appendChild(ov); document.body.classList.add('introOn');
  const pl=ov.querySelector('#inPl'); { let h=''; for(let r=0;r<7;r++){ for(let c=0;c<=r+1;c++) h+=`<i class="pg" style="left:${50+(c-(r+1)/2)*15}%;top:${12+r*11.5}%"></i>`; } pl.innerHTML=h; }
  const scenes=[...ov.querySelectorAll('.inSc')], dots=[...ov.querySelectorAll('.inDots button')], N=scenes.length, sweep=ov.querySelector('.inSweep');
  const I={}; SC.forEach((s,i)=>I[s.id]=i); let cur=0, unlock=0, ended=false, lastIn=performance.now(); const tok=new Array(N).fill(0), timers=new Set();
  const later=(f,ms)=>{ const t=setTimeout(()=>{ timers.delete(t); if(!ended) f(); },ms); timers.add(t); return t; };
  const snd=(f,...a)=>{ try{ if(typeof Snd!=='undefined'&&!ended) Snd[f](...a); }catch(_){} };
  const burst=(x,y,n,spread)=>{ for(let i=0;i<n;i++){ const c=document.createElement('i'); c.className='inSpark'; c.style.cssText=`left:${x}%;top:${y}%;--x:${(Math.random()-.5)*spread}vw;--y:${-Math.random()*spread*.9-6}vh;animation-delay:${i*18}ms`; ov.appendChild(c); setTimeout(()=>c.remove(),1400); } };
  /* count-up numbers */
  function countUp(sc){ const b=sc.querySelector('.inStat b'); if(!b||b.dataset.n==='0') return; const n=+b.dataset.n, x=b.dataset.x||'', t0=performance.now()+500, D=1500; cancelAnimationFrame(b._r); b.textContent='0'+x; const f=()=>{ const k=Math.max(0,Math.min(1,(performance.now()-t0)/D)); b.textContent=Math.round(n*(1-Math.pow(1-k,4))).toLocaleString('en-US')+x; if(k<1&&!ended) b._r=requestAnimationFrame(f); }; b._r=requestAnimationFrame(f); }
  /* reel loops: spin, land on the final symbols with a slight overshoot, flash, repeat */
  function reelLoop(idx,root,finals,gap,winCb,pre,down){ const my=++tok[idx]; const reels=[...root.querySelectorAll('.inStrip.rl')]; const alive=()=>tok[idx]===my&&cur===idx&&!ended;
    const round=()=>{ if(!alive()) return; root.classList.remove('hit'); pre&&pre();
      reels.forEach((st,i)=>{ const L=16+i*5, list=[]; for(let k=0;k<L;k++) list.push(rnd(SYMS)); list.push(rnd(SYMS),finals[i],rnd(SYMS)); let kf; if(down){ list.length=0; list.push(rnd(SYMS),finals[i],rnd(SYMS)); for(let k=0;k<L;k++) list.push(rnd(SYMS)); st.innerHTML=list.map(cell).join(''); const st0=-(list.length-3)/list.length*100; kf=[{transform:`translateY(${st0}%)`},{transform:'translateY(2.2%)',offset:.93},{transform:'translateY(0%)'}]; } else { st.innerHTML=list.map(cell).join(''); const end=-(list.length-3)/list.length*100; kf=[{transform:'translateY(0)'},{transform:`translateY(${end-2.2}%)`,offset:.93},{transform:`translateY(${end}%)`}]; }
        const rm=st.closest('.inReel'); rm.classList.add('mv');
        const a=st.animate(kf,{duration:1500+i*430,easing:'cubic-bezier(.3,.05,.25,1)',fill:'forwards',delay:i*60}); setTimeout(()=>rm.classList.remove('mv'),1200+i*430);
        setTimeout(()=>{ if(alive()) snd('tone',140,.12,'sine',.18); },1560+i*430+60); });
      const T=1500+(reels.length-1)*430+120; later(()=>{ if(!alive()) return; root.classList.add('hit'); winCb&&winCb(); },T); later(round,T+gap); };
    round(); }
  function startScene(i){ const sc=scenes[i], id=SC[i].id; countUp(sc);
    if(id==='slots') reelLoop(i,ov.querySelector('#inS1'),['SEVEN','SEVEN','SEVEN','SEVEN','SEVEN'],2300,()=>{ burst(50,48,16,70); snd('chaching',true); try{ Hap.go([20,40]); }catch(_){} });
    if(id==='classic'){ const lv=ov.querySelector('.inLever'); reelLoop(i,ov.querySelector('#inS4'),['SEVEN','SEVEN','SEVEN'],2500,()=>{ burst(50,48,22,90); snd('chaching',true); try{ Hap.go([24,40,24]); }catch(_){} },()=>{ lv.classList.remove('pull'); void lv.offsetWidth; lv.classList.add('pull'); snd('tone',90,.25,'sawtooth',.12); },true); }
    if(id==='wheel'){ const my=++tok[i]; const loop=()=>{ if(tok[i]!==my||cur!==i||ended) return; spinLucky(()=>later(loop,1500)); }; later(loop,700); }
    if(id==='coins'){ const my=++tok[i]; const loop=()=>{ if(tok[i]!==my||cur!==i||ended) return; dropCoin(); later(loop,1500); }; later(loop,900); }
    if(id==='board'){ const my=++tok[i]; const loop=()=>{ if(tok[i]!==my||cur!==i||ended) return; boardTick(); later(loop,1700); }; later(loop,1200); }
    if(id==='cta'){ burst(50,45,30,120); [523,659,784,1047,1319].forEach((f,k)=>setTimeout(()=>snd('tone',f,.35,'triangle',.05),k*90)); }
  }
  /* lucky wheel: eases to a random stop, flashes, repeats */
  let lwRot=0; function spinLucky(done){ const d=ov.querySelector('.inLwDisc'), box=ov.querySelector('#inLw'); if(!d||d._busy) return; d._busy=true; box.classList.remove('hit'); const to=lwRot+1440+Math.floor(Math.random()*360); const a=d.animate([{transform:`rotate(${lwRot}deg)`},{transform:`rotate(${to}deg)`}],{duration:3600,easing:'cubic-bezier(.12,.7,.1,1)',fill:'forwards'}); lwRot=to%360; for(let k=0;k<26;k++){ const t=3500*(1-Math.pow(1-k/26,1.9)); setTimeout(()=>{ if(!ended&&cur===I.wheel) snd('tone',1300+(k%2)*160,.02,'square',.02); },t); }
    a.onfinish=()=>{ d.style.transform=`rotate(${lwRot}deg)`; a.cancel(); d._busy=false; box.classList.add('hit'); burst(30,45,14,70); snd('chaching',true); try{ Hap.go([20,40]); }catch(_){} done&&done(); }; }
  /* coin slot: a coin drops, the recorded clink plays as it enters, the tray fills */
  let fed=0, trayN=0; function dropCoin(){ const rig=ov.querySelector('#inRig'), tray=ov.querySelector('#inTray'); if(!rig||ended) return; const c=document.createElement('i'); c.className='inDrop'; rig.appendChild(c); snd('coinIn',true);
    const a=c.animate([{transform:'translate(-50%,-150px) rotateY(0) scale(1.2)',opacity:0},{transform:'translate(-50%,-40px) rotateY(540deg) scale(1)',opacity:1,offset:.7},{transform:'translate(-50%,14px) rotateY(720deg) scaleX(.12)',opacity:1}],{duration:300,easing:'ease-in',fill:'forwards'});
    a.onfinish=()=>{ c.remove(); rig.classList.remove('ins'); void rig.offsetWidth; rig.classList.add('ins'); fed++; const b=ov.querySelector('#inS'+I.coins+' .inStat b'); if(b){ cancelAnimationFrame(b._r); b.textContent=fed.toLocaleString('en-US'); }
      later(()=>{ const t=document.createElement('i'); t.className='inTc'; t.style.cssText=`left:${8+Math.random()*80}%;--r:${(Math.random()*40-20).toFixed(0)}deg;--e:${Math.random()<.5?0:1}`; tray.appendChild(t); trayN++; snd('coinLand'); if(trayN>26){ [...tray.children].slice(0,10).forEach(x=>x.remove()); trayN-=10; } },260); }; }
  const boardTick=()=>{ const box=ov.querySelector('#inBoard'); if(!box||ended) return; const rows=[...box.children]; const r=rows[Math.floor(Math.random()*rows.length)]; r.dataset.n=+r.dataset.n+Math.round((60e6+Math.random()*220e6)/1e4)*1e4; const bb=r.querySelector('b'); const from=+bb._v||+r.dataset.n-100e6, to=+r.dataset.n, t0=performance.now(); bb._v=to; (function f(){ const k=Math.min(1,(performance.now()-t0)/900); bb.textContent='$'+Math.round(from+(to-from)*(1-Math.pow(1-k,3))).toLocaleString('en-US'); if(k<1&&!ended) requestAnimationFrame(f); })(); r.classList.remove('bump'); void r.offsetWidth; r.classList.add('bump');
    rows.sort((x,y)=>y.dataset.n-x.dataset.n).forEach((x,i)=>{ x.style.top=i*54+'px'; x.querySelector('em').textContent=i+1; }); snd('tone',880,.1,'triangle',.04); };
  const jpTick=setInterval(()=>{ if(document.hidden||ended||cur!==I.wheel) return; ov.querySelectorAll('.inJp b').forEach((b,i)=>{ b.dataset.v=+b.dataset.v+Math.random()*[20,55,130,420,1300][i]*3; b.textContent='$'+Math.floor(b.dataset.v).toLocaleString('en-US'); }); },120);
  function ball(){ if(cur!==I.cats||ended||document.hidden) return; const b=document.createElement('i'); b.className='pb'; pl.appendChild(b); let x=50, k=[{left:'50%',top:'-4%'}]; for(let r=0;r<7;r++){ x+=(Math.random()<.5?-1:1)*7.5; x=Math.max(14,Math.min(86,x)); k.push({left:x+'%',top:(12+r*11.5+6)+'%'}); } k.push({left:x+'%',top:'104%'}); const a=b.animate(k.map((f,i)=>Object.assign(f,{offset:i/(k.length-1)})),{duration:2300,easing:'linear'}); a.onfinish=()=>b.remove(); }
  const tm=setInterval(ball,650);
  function go(n){ n=Math.max(0,Math.min(N-1,n)); if(n===cur||ended) return; const dir=n>cur?1:-1; tok[cur]++; cur=n; scenes.forEach((s,i)=>{ s.classList.toggle('cur',i===n); s.classList.toggle('before',i<n); s.classList.toggle('after',i>n); s.style.removeProperty('--dy'); });
    dots.forEach((d,i)=>d.classList.toggle('on',i===n)); ov.querySelector('#inProg').style.transform='scaleX('+((n+1)/N)+')'; ov.classList.toggle('last',n===N-1); ov.dataset.s=n; ov.style.setProperty('--sn',n);
    const wp=ov.querySelector('.inWipe'); wp.classList.remove('go'); void wp.offsetWidth; wp.classList.add('go'); ov.querySelector('#inHint').classList.remove('nudge'); lastIn=performance.now(); sweep.className='inSweep'; void sweep.offsetWidth; sweep.className='inSweep go'+(dir>0?'':' rev'); ov.classList.remove('kick'); void ov.offsetWidth; ov.classList.add('kick');
    burst(50,50,8,50); snd('whoosh'); snd('tone',520+n*80,.16,'sine',.045); snd('tone',780+n*120,.28,'triangle',.028); try{ Hap.go(12); }catch(_){}
    later(()=>startScene(n),420); }
  ov.querySelector('#inProg').style.transform='scaleX('+(1/N)+')';
  const hintEl=ov.querySelector('#inHint'); const idleT=setInterval(()=>{ if(!ended&&performance.now()-lastIn>6500&&cur<N-1) hintEl.classList.add('nudge'); },1000);
  let lastTrail=0; const trail=(x,y)=>{ const n=performance.now(); if(n-lastTrail<34) return; lastTrail=n; const t=document.createElement('i'); t.className='inTrail'; t.style.cssText=`left:${x}px;top:${y}px;--x:${(Math.random()-.5)*26}px;--y:${8+Math.random()*22}px`; ov.appendChild(t); setTimeout(()=>t.remove(),700); };
  function tap(x,y,inVis){ const r=document.createElement('i'); r.className='inRip'; r.style.cssText=`left:${x}px;top:${y}px`; ov.appendChild(r); setTimeout(()=>r.remove(),800); snd('click'); try{ Hap.go(8); }catch(_){}
    if(!inVis) return; const id=SC[cur].id; const px_=x/innerWidth*100, py_=y/innerHeight*100; burst(px_,py_,10,40);
    if(id==='slots'||id==='classic') startScene(cur); else if(id==='wheel') spinLucky(); else if(id==='coins') dropCoin(); else if(id==='board') boardTick(); else if(id==='hero'||id==='cta'){ burst(px_,py_,24,90); snd('chaching',false); }
    else if(id==='tables'){ scenes[cur].querySelectorAll('.inCard,.inBadge,.inChips i').forEach(e=>{ e.style.animation='none'; void e.offsetWidth; e.style.animation=''; }); } }
  const step=d=>{ const now=performance.now(); if(now<unlock) return; unlock=now+950; go(cur+d); };
  ov.addEventListener('wheel',e=>{ e.preventDefault(); const now=performance.now(); if(now<unlock){ if(Math.abs(e.deltaY)>2) unlock=Math.max(unlock,now+140); return; } if(Math.abs(e.deltaY)<6) return; step(e.deltaY>0?1:-1); unlock=Math.max(unlock,now+950); },{passive:false});
  /* pointer parallax: the visual tilts, the beams and glow follow the finger or mouse */
  let raf=0, px=.5, py=.5; const par=(x,y)=>{ lastIn=performance.now(); hintEl&&hintEl.classList.remove('nudge'); trail(x,y); px=x/innerWidth; py=y/innerHeight; if(!raf) raf=requestAnimationFrame(()=>{ raf=0; ov.style.setProperty('--mx',px.toFixed(3)); ov.style.setProperty('--my',py.toFixed(3)); }); };
  ov.addEventListener('pointermove',e=>{ if(e.pointerType==='mouse') par(e.clientX,e.clientY); });
  let ty=null, dy=0, tx0=0, tgt=0; ov.addEventListener('touchstart',e=>{ if(e.target.closest('button')) return; ty=e.touches[0].clientY; dy=0; tx0=e.touches[0].clientX; tgt=e.target.closest('.inVis')?1:0; par(e.touches[0].clientX,ty); try{ Snd.init(); }catch(_){} },{passive:true});
  ov.addEventListener('touchmove',e=>{ if(ty==null) return; e.preventDefault(); dy=e.touches[0].clientY-ty; par(e.touches[0].clientX,e.touches[0].clientY); const s=scenes[cur]; s.classList.add('drag'); s.style.setProperty('--dy',Math.max(-80,Math.min(80,dy*.4))+'px'); s.style.setProperty('--ds',(1-Math.min(.06,Math.abs(dy)/2400)).toFixed(3)); },{passive:false});
  const tEnd=()=>{ if(ty==null) return; const ty0=ty; const s=scenes[cur]; s.classList.remove('drag'); s.style.removeProperty('--dy'); s.style.removeProperty('--ds'); const d=dy; ty=null; par(innerWidth/2,innerHeight/2); if(Math.abs(d)>38) step(d<0?1:-1); else if(Math.abs(d)<10) tap(tx0,ty0,tgt); };
  ov.addEventListener('touchend',tEnd); ov.addEventListener('touchcancel',tEnd);
  let mdy=null, mdx=0, mvis=0; ov.addEventListener('mousedown',e=>{ if(e.target.closest('button')) return; mdy=e.clientY; mdx=e.clientX; mvis=e.target.closest('.inVis')?1:0; try{ Snd.init(); }catch(_){} }); window.addEventListener('mouseup',e=>{ if(mdy==null) return; const d=e.clientY-mdy; mdy=null; if(Math.abs(d)>50) step(d<0?1:-1); else if(Math.abs(d)<6) tap(mdx,e.clientY,mvis); });
  const key=e=>{ if(ended) return; try{ Snd.init(); }catch(_){} if(['ArrowDown','PageDown',' ','ArrowRight'].includes(e.key)){ e.preventDefault(); step(1); } else if(['ArrowUp','PageUp','ArrowLeft'].includes(e.key)){ e.preventDefault(); step(-1); } else if(e.key==='Home') go(0); else if(e.key==='End') go(N-1); else if(e.key==='Enter'&&!e.target.closest('button')){ enter(); } };
  document.addEventListener('keydown',key);
  dots.forEach(d=>d.onclick=()=>{ unlock=performance.now()+700; go(+d.dataset.i); });
  function enter(){ if(ended) return; try{ Snd.init(); Snd.click(); Snd.chaching&&Snd.chaching(true); Snd.whoosh&&Snd.whoosh(); Hap.go([18,30,18]); }catch(_){}
    ended=true; clearInterval(tm); clearInterval(jpTick); clearInterval(idleT); timers.forEach(clearTimeout); document.removeEventListener('keydown',key); ov.classList.add('leaving');
    const ring=document.createElement('div'); ring.className='inRing'; ov.appendChild(ring);
    for(let i=0;i<28;i++){ const c=document.createElement('i'); c.className='inSpark'; c.style.cssText='left:'+(50+(Math.random()-.5)*20)+'%;top:'+(50+(Math.random()-.5)*10)+'%;--x:'+((Math.random()-.5)*160)+'vw;--y:'+((Math.random()-.5)*120)+'vh;animation-delay:'+(i*10)+'ms'; ov.appendChild(c); }
    setTimeout(()=>{ ov.remove(); document.body.classList.remove('introOn'); },1050); }
  ov.querySelectorAll('.inEnter').forEach(b=>b.onclick=e=>{ e.stopPropagation(); enter(); });
  window.__introEnter=enter; later(()=>startScene(0),500);
})();
