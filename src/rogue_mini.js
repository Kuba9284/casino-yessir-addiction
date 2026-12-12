/* ============================== ROGUE RUN: BONUS SCREENS ============================== */
/* Each one takes the run (and the spin that triggered it), plays out on the machine's glass and resolves with the winnings in units. Rules and prizes come from rogue_core.js (so the bot can play them too). */
const rgMini={};
function rgMiniOpen(title,right){ rgMiniClose(true); const d=document.createElement('div'); d.className='rgMini'; d.innerHTML=`<div class="rgMi"><div class="mh"><b>${title}</b><span id="rgMiR">${right||''}</span></div><div class="mb" id="rgMiB"></div></div>`; $('#rgCab').appendChild(d); rg.miniEl=d; return $('#rgMiB'); }
function rgMiniClose(now){ const d=rg.miniEl; if(!d) return; rg.miniEl=null; rg.primary=null; if(now) d.remove(); else { d.classList.add('out'); setTimeout(()=>d.remove(),450); } if(rg.built) rgBtns(); }
const rgMiR=t=>{ const e=$('#rgMiR'); if(e) e.innerHTML=t; };
const rgHint=(b,t)=>{ let h=$('.hint',b); if(!h){ h=document.createElement('div'); h.className='hint'; b.appendChild(h); } h.textContent=t||''; h.style.display=t?'':'none'; };
/* wait for a tap on the big button (or on an element); in AUTO mode it presses itself */
function rgTapWait(label,el,autoMs){ return new Promise(res=>{ let done=false; const fin=v=>{ if(done) return; done=true; if(el) el.onclick=null; rg.primary=null; rgBtns(); res(v); }; if(el) el.onclick=()=>{ wake(); fin(true); }; if(label){ rg.primary={label,sub:'',fn:()=>fin(true)}; rgBtns(); } if(rg.auto) setTimeout(()=>fin(true),autoMs||800); }); }
const rgU0=(run,x)=>rgC(x*run.u);

/* ---------- FREE SPINS: runs on the real reels ---------- */
rgMini.free=async(run)=>{ const plan=rgFreePlan(run,8); const g=$('#rgGlass'); const was=rg.turbo; rg.turbo=true; const badge=document.createElement('div'); badge.className='rgFsB'; badge.innerHTML='<small>MULTIPLIER</small><b>x1</b><em></em>'; g.appendChild(badge); let total=0; const n=plan.spins.length;
  for(let i=0;i<n;i++){ const sp=plan.spins[i]; $('b',badge).textContent='x'+sp.mult; $('em',badge).textContent='SPIN '+(i+1)+' OF '+(i+1+sp.left); rgMsg('FREE SPIN '+(i+1)+' &middot; MULTIPLIER x'+sp.mult); rgClearHi(); await rgReelsTo(sp.grid,null);
    sp.sticky.forEach(k=>rgMark(Math.floor(k/3),k%3,'wildhold')); sp.ev.wins.forEach(w=>w.cells.forEach((rows,c)=>rows.forEach(r=>rgMark(c,r,'win'))));
    if(sp.pay>0){ total+=sp.pay; Snd.win(tierOf(sp.pay*run.u,run.u)); rgDisp('rgDWin',rgMoney(total),true); rgFloat('+'+rgU0(run,sp.pay),180,200,'#ffe066'); badge.classList.remove('up'); void badge.offsetWidth; badge.classList.add('up'); rgMsg('FREE SPIN PAYS '+rgU0(run,sp.pay)+' &middot; TOTAL '+rgU0(run,total)); await sleep(900); } else await sleep(350);
    if(sp.re){ rgBanner('+'+sp.re+' SPINS','RETRIGGER'); rgSnd.feat(); await sleep(1400); } }
  rgClearHi(); badge.remove(); rg.turbo=was; return plan.total; };

/* ---------- HOLD & SPIN ---------- */
rgMini.hold=async(run,grid)=>{ const plan=rgHoldPlan(run,grid), u=run.u; const b=rgMiniOpen('HOLD &amp; SPIN','TOTAL $0');
  const jp=['mini','minor','major','grand'].map(k=>`<span data-k="${k}">${k.toUpperCase()} ${rgC(RG_JP[k]*(rgP(run,'seed')?2:1)*rgFM(run)*RG_K.coin*u)}</span>`).join('');
  b.innerHTML=`<div class="hsJ">${jp}</div><div class="hsG">${Array.from({length:15},(_,i)=>`<div class="hsC" data-i="${i}"></div>`).join('')}</div><div class="hsR"><span>RESPINS</span><i></i><i></i><i></i></div>`;
  const cells=$$('.hsC',b), lamps=$$('.hsR i',b); const setL=n=>lamps.forEach((l,i)=>l.classList.toggle('on',i<n)); setL(3); let total=0;
  const put=(i,c)=>{ const d=document.createElement('div'); d.className='co'+(c.jp?' jp':''); d.innerHTML=c.jp?`${c.jp.toUpperCase()}<small>${rgC(c.v*u)}</small>`:rgC(c.v*u); cells[i].innerHTML=''; cells[i].appendChild(d); total+=c.v; rgMiR('TOTAL '+rgC(total*u)); rgSnd.cash(); Hap.go(14); if(c.jp){ const t=$(`.hsJ [data-k="${c.jp}"]`,b); t&&t.classList.add('hit'); flash(); shake(.6); } };
  await sleep(500); for(let i=0;i<15;i++) if(plan.start[i]){ put(i,plan.start[i]); await sleep(rg.turbo?90:200); }
  rgHint(b,'LOCKED '+plan.start.filter(Boolean).length+' COINS'); await sleep(800);
  for(const f of plan.frames){ const empty=cells.filter(c=>!c.firstChild); empty.forEach(c=>c.classList.add('spin')); Snd.tone(500,.5,'sawtooth',.03,0,1.5); await sleep(rg.turbo?350:700); empty.forEach(c=>c.classList.remove('spin'));
    for(const n of f.nw){ put(n.i,n.coin); await sleep(rg.turbo?80:200); } setL(f.left); if(f.nw.length){ rgHint(b,'NEW COIN! RESPINS RESET'); } else rgHint(b,f.left?'NO LUCK... '+f.left+' LEFT':'LAST RESPIN OVER'); await sleep(rg.turbo?250:500); }
  if(plan.full){ $('.hsJ [data-k="grand"]',b).classList.add('hit'); rgBanner('GRAND JACKPOT','GRID FULL',3200); rgSnd.feat(); flash(); shake(2); burst(60,innerWidth/2,innerHeight*.4,10,'spark'); rgMiR('TOTAL '+rgC(plan.total*u)); await sleep(3300); }
  rgHint(b,'HOLD & SPIN PAYS '+rgC(plan.total*u)); await sleep(1100); return plan.total; };

/* ---------- TREASURE PICK ---------- */
rgMini.chest=async(run)=>{ const plan=rgChestPlan(run), u=run.u; const b=rgMiniOpen('TREASURE PICK','PICKS '+plan.picks); let picks=plan.picks, mult=1, total=0, done=false;
  b.innerHTML=`<div class="trG">${plan.chests.map((c,i)=>`<button class="trC" type="button" data-i="${i}" aria-label="Chest ${i+1}"><svg viewBox="0 0 100 100"><use href="#s-CHEST"/></svg><span class="pz"></span></button>`).join('')}</div>`; rgHint(b,'TAP A CHEST');
  const btn=$$('.trC',b); const show=(i,dim)=>{ const c=plan.chests[i], el=btn[i], pz=$('.pz',el); const v=c.t==='cash'?c.v*(dim?1:mult):0; pz.innerHTML=c.t==='cash'?rgC(v*u)+(mult>1&&!dim?`<small>x${mult}</small>`:''):c.t==='x2'?'x2<small>NEXT</small>':'+1<small>PICK</small>'; el.classList.add('open'); if(c.t==='x2') el.classList.add('x2'); if(c.t==='pick') el.classList.add('pk'); if(dim) el.classList.add('dim'); return c; };
  await new Promise(res=>{ const open=i=>{ if(done||btn[i].classList.contains('open')) return; picks--; const c=show(i,false); rgSnd.pick(); Hap.go(16); jelly(btn[i],'jig'); if(c.t==='cash'){ total+=c.v*mult; rgFloat('+'+rgC(c.v*mult*u),180,200,'#ffe066'); rgSnd.cash(); } else if(c.t==='x2'){ mult*=2; rgFloat('NEXT PRIZE x'+mult,180,200,'#7bffa7'); Snd.tone(880,.2,'triangle',.1); } else { picks++; rgFloat('+1 PICK',180,200,'#7bffa7'); Snd.tone(1046,.2,'triangle',.1); }
      rgMiR('PICKS '+picks+' &middot; '+rgC(total*u)); rgHint(b,picks>0?'PICK AGAIN':''); if(picks<=0){ done=true; setTimeout(async()=>{ btn.forEach((el,k)=>{ if(!el.classList.contains('open')) setTimeout(()=>show(k,true),k*50); }); await sleep(1400); res(); },700); } };
    btn.forEach((el,i)=>el.onclick=()=>{ wake(); open(i); }); if(rg.auto){ const t=setInterval(()=>{ if(done){ clearInterval(t); return; } const left=btn.map((e,i)=>i).filter(i=>!btn[i].classList.contains('open')); if(left.length) open(left[Math.floor(Math.random()*left.length)]); },750); } });
  return total; };

/* ---------- LUCKY TRAIL ---------- */
const RG_PIPS=[[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]];
const RG_DICE_ROT={1:[0,0],2:[0,-90],3:[0,180],4:[0,90],5:[-90,0],6:[90,0]};
rgMini.trail=async(run)=>{ const bd=rgTrailBoard(run), u=run.u; const b=rgMiniOpen('LUCKY TRAIL','ROLLS '+bd.rolls); let rolls=bd.rolls, pos=0, mult=1, total=0;
  const tiles=[{t:'start'},...bd.sq]; const XY=i=>{ const row=Math.floor(i/4), col=i%4, c=row%2?3-col:col; return [48+c*78,34+row*58]; };
  b.innerHTML=`<div class="tlB">${tiles.map((q,i)=>{ const [x,y]=XY(i); const lab=q.t==='start'?'START':q.t==='cash'?rgC(q.v*u):q.t==='x2'?'x2':q.t==='roll'?'+ROLL':'FINISH<small>'+rgC(q.v*u)+'</small>'; return `<div class="tlS ${q.t}" data-i="${i}" style="left:${x}px;top:${y}px">${lab}</div>`; }).join('')}<svg class="tlP" id="tlP" viewBox="0 0 100 100"><use href="#s-CROWN"/></svg></div>
   <div class="tlD"><div class="cu" id="tlCu">${[1,2,3,4,5,6].map(n=>`<div class="f">${Array.from({length:9},(_,k)=>`<i class="${RG_PIPS[n-1].includes(k)?'':'h'}"></i>`).join('')}</div>`).join('')}</div></div>`;
  const P=$('#tlP',b), tl=$$('.tlS',b); const place=i=>{ const [x,y]=XY(i); P.style.left=x+'px'; P.style.top=(y+8)+'px'; }; place(0);
  while(rolls>0&&pos<tiles.length-1){ rgHint(b,'ROLL THE DICE'); await rgTapWait('ROLL',$('.tlD',b),900); rolls--; rgMiR('ROLLS '+rolls); rgHint(b,''); const d=1+Math.floor(Math.random()*6); const [rx,ry]=RG_DICE_ROT[d]; const cu=$('#tlCu',b); cu.style.transition='transform 1.1s cubic-bezier(.2,.8,.2,1)'; cu.style.transform=`rotateX(${rx+720}deg) rotateY(${ry+720}deg)`; for(let k=0;k<8;k++) setTimeout(()=>Snd.tone(300+Math.random()*400,.04,'square',.05),k*120); await sleep(1250); rgFloat('ROLLED '+d,180,330,'#fff');
    for(let s=0;s<d&&pos<tiles.length-1;s++){ pos++; place(pos); Snd.tone(520+pos*20,.08,'triangle',.1); tl.forEach(t=>t.classList.remove('hit')); tl[pos].classList.add('hit'); await sleep(rg.turbo?120:240); tl[pos-1].classList.add('past'); }
    const q=tiles[pos]; tl[pos].classList.add('hit'); if(q.t==='end'){ total+=q.v*mult; rgBanner('FINISH!','TRAIL COMPLETE'); rgSnd.feat(); flash(); rgFloat('+'+rgC(q.v*mult*u),180,200,'#ffe066'); await sleep(1600); break; }
    if(q.t==='cash'){ total+=q.v*mult; rgSnd.cash(); rgFloat('+'+rgC(q.v*mult*u),180,200,'#ffe066'); } else if(q.t==='x2'){ mult*=2; Snd.tone(880,.2,'triangle',.1); rgFloat('x'+mult+' ON PRIZES',180,200,'#7bffa7'); } else if(q.t==='roll'){ rolls++; rgMiR('ROLLS '+rolls); Snd.tone(1046,.2,'triangle',.1); rgFloat('+1 ROLL',180,200,'#7be0ff'); }
    rgMiR('ROLLS '+rolls+' &middot; '+rgC(total*u)); await sleep(700); }
  rgHint(b,'TRAIL PAYS '+rgC(total*u)); await sleep(1000); return total; };

/* ---------- LUCKY WHEEL ---------- */
rgMini.wheel=async(run)=>{ const segs=rgWheelSegs(run), idx=rgWheelPick(run,segs), u=run.u, N=segs.length, A=360/N; const b=rgMiniOpen('LUCKY WHEEL','');
  const col=['#d9263f','#2a6ad9','#18a85a','#e0a020','#8a3ad9','#e0602a']; const grad=segs.map((s,i)=>`${col[i%col.length]} ${i*A}deg ${(i+1)*A}deg`).join(',');
  const lab=s=>s.v?(s.v*u>=1e12?rgC(s.v*u):rgC(s.v*u)):s.spins?'+'+s.spins+' SPINS':'TOKENS'; b.innerHTML=`<div class="whW"><div class="whD" id="whD" style="background:conic-gradient(${grad})">${segs.map((s,i)=>`<div class="whL" style="transform:rotate(${i*A+A/2}deg)"><span style="${s.w<1?'color:#ffe066;':''}">${lab(s)}</span></div>`).join('')}<div class="whH"></div></div><svg class="whP" id="whP" viewBox="0 0 28 40"><path d="M14 40L2 12C-2 2 8 -2 14 2C20 -2 30 2 26 12Z" fill="#fff" stroke="#222" stroke-width="2"/><circle cx="14" cy="12" r="4" fill="#d9263f"/></svg></div>`;
  const D=$('#whD',b), Pt=$('#whP',b); rgHint(b,'SPIN THE WHEEL'); await rgTapWait('SPIN WHEEL',$('.whH',b),700); rgHint(b,'');
  const target=360*7-(idx*A+A/2)+(Math.random()-.5)*A*.7; D.style.transition='transform 6s cubic-bezier(.08,.7,.12,1)'; D.style.transform=`rotate(${target}deg)`; let last=0; const t0=performance.now(); await new Promise(res=>{ (function f(){ const m=new DOMMatrix(getComputedStyle(D).transform), ang=((Math.atan2(m.b,m.a)*180/Math.PI)+360)%360, seg=Math.floor(ang/A); if(seg!==last){ last=seg; Snd.tone(1200,.025,'square',.06); Pt.classList.remove('tick'); void Pt.getBoundingClientRect(); Pt.classList.add('tick'); } if(performance.now()-t0<6150) requestAnimationFrame(f); else res(); })(); });
  const s=segs[idx]; let amt=0; Hap.go([30,40,30]); if(s.v){ amt=s.v; rgFloat('+'+rgC(amt*u),180,200,'#ffe066'); rgBanner(rgC(amt*u),'THE WHEEL PAYS',1800); Snd.win(tierOf(amt*u,u)); } else if(s.spins){ run.spinsLeft+=s.spins; rgBanner('+'+s.spins+' SPINS','ADDED TO THIS FLOOR',1800); rgSnd.feat(); rgPaintRun(); } else { run.tokens.nudge++; run.tokens.hold++; rgBanner('+1 NUDGE +1 HOLD','TOKENS',1800); rgSnd.perk(); rgPaintRun(); }
  await sleep(2000); return amt; };

/* ---------- LUCKY DROP (plinko) ---------- */
rgMini.drop=async(run)=>{ const plan=rgDropPlan(run), u=run.u; const b=rgMiniOpen('LUCKY DROP','BALLS '+plan.balls.length); b.innerHTML='<canvas class="dpC" id="dpC"></canvas>'; const cv=$('#dpC',b); const W=cv.clientWidth||320, H=cv.clientHeight||250, dpr=Math.min(2,devicePixelRatio||1); cv.width=W*dpr; cv.height=H*dpr; const x=cv.getContext('2d'); x.scale(dpr,dpr);
  const dx=Math.min(34,(W-24)/8), cx=W/2, y0=18, dy=(H-62)/8, slotY=y0+8*dy+10; let lit=-1, ball=null, total=0; const mcol=m=>m>=30?'#ff4ad0':m>=6?'#ffb62a':m>=2.5?'#7be0ff':m>=1?'#7bffa7':'#8a8aa0';
  const draw=()=>{ x.clearRect(0,0,W,H); for(let r=0;r<8;r++) for(let j=0;j<=r;j++){ const px=cx+(j-r/2)*dx, py=y0+r*dy; x.beginPath(); x.arc(px,py,3.2,0,7); x.fillStyle='#e9dcff'; x.shadowColor='#b69bff'; x.shadowBlur=6; x.fill(); } x.shadowBlur=0;
    for(let k=0;k<9;k++){ const px=cx+(k-4)*dx, m=plan.mult[k]; x.fillStyle=k===lit?mcol(m):'rgba(255,255,255,.08)'; x.strokeStyle=mcol(m); x.lineWidth=2; x.beginPath(); x.roundRect(px-dx/2+2,slotY,dx-4,26,5); x.fill(); x.stroke(); x.fillStyle=k===lit?'#000':mcol(m); x.font='800 10px ui-sans-serif,system-ui'; x.textAlign='center'; x.fillText('x'+m,px,slotY+16); }
    if(ball){ x.beginPath(); x.arc(ball.x,ball.y,6.5,0,7); const g=x.createRadialGradient(ball.x-2,ball.y-2,1,ball.x,ball.y,7); g.addColorStop(0,'#fff'); g.addColorStop(1,'#e0a020'); x.fillStyle=g; x.shadowColor='#ffb62a'; x.shadowBlur=12; x.fill(); x.shadowBlur=0; } };
  draw(); let n=plan.balls.length;
  for(const bl of plan.balls){ rgHint(b,'DROP BALL'); await rgTapWait('DROP',null,700); rgHint(b,''); lit=-1; let k=0; const pts=[[cx,y0-14]]; for(let r=0;r<8;r++){ k+=bl.path[r]; pts.push([cx+(k-(r+1)/2)*dx,y0+(r+1)*dy-(r<7?0:0)]); } pts[8]=[cx+(k-4)*dx,slotY+8];
    const steps=pts.length-1; for(let s=0;s<steps;s++){ const [ax,ay]=pts[s],[bx,by]=pts[s+1], T=rg.turbo?150:260, t0=performance.now(); await new Promise(res=>{ (function f(){ const q=Math.min(1,(performance.now()-t0)/T); ball={x:ax+(bx-ax)*q,y:ay+(by-ay)*q-Math.sin(q*Math.PI)*8}; draw(); if(q<1) requestAnimationFrame(f); else res(); })(); }); if(s<steps-1) Snd.tone(700+s*60+Math.random()*60,.04,'triangle',.08); Hap.go(6); }
    ball=null; lit=bl.slot; draw(); total+=bl.pay; n--; rgMiR('BALLS '+n+' &middot; '+rgC(total*u)); rgSnd.cash(); rgFloat('+'+rgC(bl.pay*u),180,200,mcol(plan.mult[bl.slot])); if(plan.mult[bl.slot]>=6){ flash(); shake(.8); } await sleep(700); }
  rgHint(b,'DROP PAYS '+rgC(total*u)); await sleep(1000); return total; };

/* ---------- GAMBLE (red or black double up) ---------- */
rgMini.gamble=async(run,w)=>{ const u=run.u, p=rgGambleP(run); const b=rgMiniOpen('GAMBLE','DOUBLE OR NOTHING'); let amt=w, step=0, hist=[]; const MAX=3;
  b.innerHTML=`<div class="gbBox"><div class="gbL" id="gbL"></div><div class="gbCard" id="gbCard"><div class="in"><div class="fc bk"></div><div class="fc fr" id="gbFr"></div></div></div><div style="font:900 22px ui-sans-serif,system-ui;color:#ffe9a0;text-shadow:0 0 10px #ff9d2e" id="gbAmt"></div><div style="font-size:9px;letter-spacing:.12em;color:#c9b8ff">PICK A COLOUR &middot; ${Math.round(p*100)}% TO DOUBLE</div><div class="gbBt"><button class="r" id="gbR" type="button">RED</button><button class="k" id="gbK" type="button">BLACK</button></div><div class="gbBt"><button class="k" id="gbC" type="button" style="width:204px;height:38px;background:linear-gradient(#5be08a,#12803a)">COLLECT</button></div></div>`;
  const card=$('#gbCard',b), fr=$('#gbFr',b), la=$('#gbAmt',b); const ladder=()=>{ $('#gbL',b).innerHTML=[0,1,2,3].map(i=>`<i class="${i===step?'on':''}">${rgC(w*Math.pow(2,i)*u)}</i>`).join(''); la.textContent=rgC(amt*u); }; ladder();
  while(true){ const pick=await new Promise(res=>{ $('#gbR',b).onclick=()=>{ wake(); res('r'); }; $('#gbK',b).onclick=()=>{ wake(); res('k'); }; $('#gbC',b).onclick=()=>{ wake(); res('c'); }; if(step>=MAX) res('c'); });
    if(pick==='c') break; $('#gbR',b).disabled=$('#gbK',b).disabled=$('#gbC',b).disabled=true; const win=rgGambleStep(run), col=win?pick:(pick==='r'?'k':'r'); fr.className='fc fr'+(col==='r'?' r':''); const suits=col==='r'?['♥','♦']:['♠','♣']; fr.textContent=suits[Math.floor(Math.random()*2)];
    card.classList.remove('flip'); void card.offsetWidth; Snd.tone(300,.3,'sine',.1,0,2); for(let k=0;k<6;k++) Snd.tone(500+k*80,.05,'square',.04,k*.05); card.classList.add('flip'); await sleep(900);
    if(win){ step++; amt*=2; Snd.win('nice'); Hap.go([20,30]); rgFloat('x2!',180,200,'#7bffa7'); ladder(); $('#gbR',b).disabled=$('#gbK',b).disabled=$('#gbC',b).disabled=false; if(step>=MAX){ await sleep(500); break; } card.classList.remove('flip'); await sleep(350); }
    else { amt=0; rgSnd.lose(); shake(.8); rgFloat('LOST',180,200,'#ff8a7a'); la.textContent='$0'; await sleep(1200); break; } }
  if(amt>0){ rgSnd.cash(); await sleep(400); } return amt; };
