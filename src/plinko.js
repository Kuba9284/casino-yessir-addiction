/* ============================== PLINKO ============================== */
/* The result is decided when the ball is dropped (fair binomial path, or a debug-forced slot); the animation then follows that path. */
const PL_ROWS=[8,10,12,14,16], PL_RISKS=[['low','Low'],['med','Medium'],['high','High']], PL_RTP=.97;
const PL_EDGE={low:{8:5.6,10:8.9,12:10,14:15,16:17},med:{8:13,10:22,12:33,14:58,16:110},high:{8:26,10:76,12:170,14:420,16:1000}};
const PL_C0={low:.5,med:.4,high:.2};
const plT={};
function plProbs(n){ const p=[]; let c=1; for(let k=0;k<=n;k++){ p.push(c/Math.pow(2,n)); c=c*(n-k)/(k+1); } return p; }
function plRaw(risk,n,g){ const E=PL_EDGE[risk][n], c=PL_C0[risk], a=[]; for(let k=0;k<=n;k++){ const x=Math.abs(k-n/2)/(n/2); a.push(c*Math.pow(E/c,Math.pow(x,g))); } return a; }
function plRtp(a,n){ const p=plProbs(n); return a.reduce((s,m,k)=>s+m*p[k],0); }
function plTable(risk,n){ const key=risk+n; if(plT[key]) return plT[key]; const rd=v=>v>=100?Math.round(v):Math.round(v*10)/10; let best=null,bd=9;
  for(let i=0;i<3000;i++){ const g=.15+i*.0046, m=plRaw(risk,n,g).map(rd), d=Math.abs(plRtp(m,n)-PL_RTP); if(d<bd){ bd=d; best=m; } }
  return plT[key]=best; }
const plPay=(bet,mult)=>Math.floor(bet*mult);
const plFmtM=(m,short)=>{ if(m>=1000) return (m/1000).toFixed(m%1000?1:0).replace(/\.0$/,'')+'K'+(short?'':'x'); return (m>=100?String(Math.round(m)):String(m).replace(/\.0$/,''))+(short?'':'x'); };
const plCol=(m,a)=>{ const u=Math.min(1,Math.max(0,(Math.log10(m)+.7)/3.7)); return `hsla(${Math.round(195-195*u)},92%,${Math.round(54+(u>.5?0:4))}%,${a==null?1:a})`; };
function plRandPath(n,k){ if(k==null){ const a=[]; for(let i=0;i<n;i++) a.push(Math.random()<.5?1:0); return a; }
  const a=[]; for(let i=0;i<n;i++) a.push(i<k?1:0); for(let i=n-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
function plSim(risk,n,count){ const T=plTable(risk,n); let pay=0,hit=0,best=0; for(let i=0;i<count;i++){ const k=plRandPath(n).reduce((a,b)=>a+b,0), m=T[k]; pay+=m; if(m>=1) hit++; if(m>best) best=m; } return {rtp:pay/count,hit:hit/count,best}; }
window.PLK={tilt:plTilt,table:plTable,probs:plProbs,rtp:plRtp,sim:plSim,path:plRandPath};

const pl={risk:'med',rows:12,sel:5000,speed:1,balls:[],parts:[],rings:[],floats:[],pulse:new Map(),dip:[],heat:0,streak:0,built:false,raf:0,auto:false,autoT:0,bn:0,q:Promise.resolve(),W:0,H:0,dpr:1,g:null,hist:[],spawnAt:0,lastTone:0,showIds:false,lastT:0,queue:0,cdUntil:0,cdLen:1,combo:0,lastLand:0,beams:[],stars:null,luck:1.45};
const plU=()=>{ ui.pl=Object.assign({r:'med',n:12,s:5000,sp:1,lk:1.45},ui.pl||{}); return ui.pl; };
const plCd=()=>Math.round(560/pl.speed);
/* luck: the slot is drawn from the fair binomial odds tilted towards big multipliers so the long-run return hits the target (default 145%) */
const plLK={};
function plTilt(risk,n,target){ const key=risk+n+':'+target; if(plLK[key]) return plLK[key]; const T=plTable(risk,n), p=plProbs(n); const f=a=>{ let s=0,w=0; for(let k=0;k<=n;k++){ const q=p[k]*Math.pow(T[k],a); s+=q*T[k]; w+=q; } return s/w; }; let lo=-8,hi=16; for(let i=0;i<70;i++){ const m=(lo+hi)/2; if(f(m)<target) lo=m; else hi=m; } const a=(lo+hi)/2; const w=p.map((q,k)=>q*Math.pow(T[k],a)), sum=w.reduce((x,y)=>x+y,0); return plLK[key]={a,w:w.map(x=>x/sum),rtp:f(a)}; }
function plLuckSlot(risk,n,target){ const L=plTilt(risk,n,target); let x=Math.random(); for(let k=0;k<=n;k++){ x-=L.w[k]; if(x<0) return k; } return n; }
function plGeom(){ const W=pl.W,H=pl.H,n=pl.rows, padX=14, sp=(W-padX*2)/n, top=30, slotH=Math.min(34,Math.max(24,H*.085)), gap=7, rh=(H-top-slotH-gap-10)/n;
  const pr=Math.max(1.8,Math.min(4.2,Math.min(sp,rh)*.14)), br=Math.max(3.4,Math.min(7.5,Math.min(sp,rh)*.3));
  pl.g={n,sp,top,slotH,gap,rh,pr,br,peg:(i,j)=>({x:W/2+(j-i/2)*sp,y:top+i*rh+rh*.55}),anchor:(i,j)=>{ const p=pl.g.peg(i,j); return {x:p.x,y:p.y-pr-br}; },slot:k=>({x:W/2+(k-n/2)*sp,y:H-slotH-4,w:sp-3,h:slotH})}; }
function plSize(){ const cv=$('#plCv'); if(!cv) return; const r=cv.getBoundingClientRect(); if(r.width<10||r.height<10) return; pl.dpr=Math.min(LITE?1:2,devicePixelRatio||1); pl.W=r.width; pl.H=r.height; cv.width=Math.round(r.width*pl.dpr); cv.height=Math.round(r.height*pl.dpr); plGeom(); }

function plBuild(){ pl.built=true; const U=plU(); pl.risk=U.r; pl.rows=PL_ROWS.includes(U.n)?U.n:12; pl.sel=U.s; pl.speed=U.sp||1; pl.luck=U.lk>0?U.lk:1.45; if(!PL_CHIP_OK(pl.sel)) pl.sel=5000;
  gmChips($('#plChips'),()=>pl.sel,v=>{ pl.sel=v; plU().s=v; save(); plPaint(); });
  const seg=(host,items,get,set)=>{ host.innerHTML=''; items.forEach(([v,t])=>{ const b=document.createElement('button'); b.type='button'; b.textContent=t; b.dataset.v=v; b.className=get()===v?'on':''; b.onclick=()=>{ if(pl.balls.length){ toast('Wait for the balls to land'); Snd.err(); return; } wake(); Snd.click(); set(v); $$('button',host).forEach(x=>x.classList.toggle('on',x.dataset.v===String(v))); plPaint(); }; host.appendChild(b); }); };
  seg($('#plRisk'),PL_RISKS,()=>pl.risk,v=>{ pl.risk=v; plU().r=v; save(); });
  seg($('#plRows'),PL_ROWS.map(n=>[String(n),String(n)]),()=>String(pl.rows),v=>{ pl.rows=+v; plU().n=+v; save(); plGeom(); plLabelsFlash(); });
  const sp=$('#plSpeed'); sp.innerHTML=''; [1,2,3].forEach(v=>{ const b=document.createElement('button'); b.type='button'; b.textContent=v+'x'; b.className=pl.speed===v?'on':''; b.onclick=()=>{ wake(); Snd.click(); pl.speed=v; plU().sp=v; save(); $$('button',sp).forEach(x=>x.classList.toggle('on',x===b)); }; sp.appendChild(b); });
  $('#plDrop').onclick=()=>{ wake(); plPress(1); };
  $('#plX5').onclick=()=>{ wake(); Snd.click(); pl.queue=Math.min(10,pl.queue+5); };
  $('#plAuto').onclick=()=>{ wake(); Snd.click(); pl.auto=!pl.auto; plPaint(); if(pl.auto) plAutoTick(); else pl.queue=0; };
  $('#plCv').addEventListener('click',()=>{ if(game==='pl'){ wake(); plPress(1); } });
  if(window.ResizeObserver) new ResizeObserver(()=>{ plSize(); }).observe($('#plCv')); addEventListener('resize',plSize);
  document.addEventListener('keydown',e=>{ if(game!=='pl'||$('#modal').classList.contains('open')||document.body.classList.contains('dbg')) return; const tg=document.activeElement&&document.activeElement.tagName; if(/INPUT|SELECT|TEXTAREA|BUTTON/.test(tg||'')) return; if(e.code==='Space'||e.code==='Enter'){ e.preventDefault(); wake(); plPress(1); } });
}
function plPress(n){ const now=performance.now(); if(now>=pl.cdUntil&&!pl.queue){ plDrop(); } else if(pl.queue<3) pl.queue+=n; }
function plPump(now){ if(pl.queue>0&&now>=pl.cdUntil&&game==='pl'){ if(plDrop(true)) pl.queue--; else pl.queue=0; } const cv=$('#plDrop'); const k=pl.cdUntil>now?(pl.cdUntil-now)/pl.cdLen:0; if(cv){ cv.style.setProperty('--cd',k.toFixed(3)); cv.classList.toggle('cd',k>0); } }
const PL_CHIP_OK=v=>GM_CHIPS.some(c=>c[0]===v);
function plSetRisk(v){ if(pl.balls.length){ toast('Wait for the balls to land'); return; } pl.risk=v; plU().r=v; save(); if(pl.built){ $$('#plRisk button').forEach(x=>x.classList.toggle('on',x.dataset.v===v)); plPaint(); } }
function plSetRows(n){ if(pl.balls.length){ toast('Wait for the balls to land'); return; } pl.rows=n; plU().n=n; save(); if(pl.built){ $$('#plRows button').forEach(x=>x.classList.toggle('on',x.dataset.v===String(n))); plGeom(); plLabelsFlash(); plPaint(); } }
function plLabelsFlash(){ pl.labelT=performance.now(); }
function plShow(){ if(!pl.built) plBuild(); plSize(); plPaint(); plLoop(); setTimeout(plSize,120); setTimeout(plSize,700); }
function plPaint(){ const busy=pl.balls.length>0; $('#plBet').textContent=fmt(pl.sel); $('#plAuto').classList.toggle('on',pl.auto); $('#plAuto').textContent=pl.auto?'Stop':'Auto';
  $('#plDrop').disabled=false; $('#plX5').disabled=false; $$('#plRisk button,#plRows button').forEach(b=>b.classList.toggle('lock',busy));
  const T=plTable(pl.risk,pl.rows); $('#plInfo').textContent='Top '+Math.max(...T).toLocaleString('en-US')+'x top win'; }
function plHistPaint(){ const h=$('#plHist'); h.innerHTML=''; pl.hist.slice(-12).forEach(m=>{ const i=document.createElement('i'); i.textContent=plFmtM(m,1); i.style.background=plCol(m,.9); i.style.boxShadow='0 0 8px '+plCol(m,.7); h.appendChild(i); }); }

function plPickSlot(n,T){ let f=GMF.pl; if(f==null) return null; if(!GMF.plSticky){ GMF.pl=null; window.__dbgRefresh&&__dbgRefresh(); }
  if(f==='max'){ const mx=Math.max(...T); const c=T.map((m,k)=>m===mx?k:-1).filter(k=>k>=0); return c[Math.floor(Math.random()*c.length)]; }
  if(f==='min'){ const mn=Math.min(...T); const c=T.map((m,k)=>m===mn?k:-1).filter(k=>k>=0); return c[Math.floor(Math.random()*c.length)]; }
  if(f==='mid') return Math.round(n/2);
  if(f==='edge') return Math.random()<.5?0:n;
  if(f==='win'){ const c=T.map((m,k)=>m>1?k:-1).filter(k=>k>=0); return c[Math.floor(Math.random()*c.length)]; }
  if(f==='lose'){ const c=T.map((m,k)=>m<1?k:-1).filter(k=>k>=0); return c[Math.floor(Math.random()*c.length)]; }
  if(typeof f==='number') return Math.max(0,Math.min(n,Math.round(f))); return null; }
function plDrop(quiet,free){ if(!pl.built||!pl.g) return false; const bet=pl.sel; if(pl.balls.length>=48) return false; if(!free&&performance.now()<pl.cdUntil) return false;
  if(!free&&bet>state.bal){ pl.auto=false; plPaint(); toast('Not enough balance'); Snd.err(); return false; }
  const n=pl.rows, T=plTable(pl.risk,n), forced=plPickSlot(n,T), path=plRandPath(n,forced==null&&!free?plLuckSlot(pl.risk,n,pl.luck):forced), k=path.reduce((a,b)=>a+b,0), mult=T[k], pay=plPay(bet,mult);
  if(!free){ state.bal-=bet; S.plWag=(S.plWag||0)+bet; } if(!pl.bn) state.balShown=state.bal; S.plBalls=(S.plBalls||0)+1; renderHUD();
  const g=pl.g, pts=[]; let r=0, spawn={x:pl.W/2+(Math.random()-.5)*g.sp*.12,y:-g.br*2};
  const hopS=1/pl.speed; const segs=[]; let t=0; const first=g.anchor(0,0);
  segs.push({a:spawn,b:first,d:.3*hopS,row:0,kind:'fall'}); t+=.3*hopS;
  const tense=mult>=10; for(let i=0;i<n;i++){ const ra=g.anchor(i,r), nb=path[i]; r+=nb; const last=i===n-1; const tb=last?g.slot(r):g.anchor(i+1,r); const tgt=last?{x:tb.x,y:tb.y-g.br}:tb; const slow=tense&&i>=n-3?1.55:1;
    segs.push({a:ra,b:tgt,d:(last?.2:.17)*hopS*slow,row:i,dir:nb?1:-1,kind:last?'slot':'hop',wob:(Math.random()-.5)*g.sp*.26,hb:g.rh*(.28+Math.random()*.16)}); }
  const ball={free:!!free,path,k,mult,pay,bet,segs,si:0,s0:performance.now(),trail:[],x:spawn.x,y:spawn.y,tense,hue:plCol(mult),done:false,spin:Math.random()*6};
  pl.balls.push(ball); if(!free){ pl.cdLen=plCd(); pl.cdUntil=performance.now()+pl.cdLen; } plWhoosh(); Hap.go([6]); plPaint(); return true; }
function plAutoTick(){ clearTimeout(pl.autoT); if(!pl.auto||game!=='pl') return; if(pl.balls.length<4&&pl.queue<1) pl.queue=1; if(pl.auto) pl.autoT=setTimeout(plAutoTick,300); }
function plWhoosh(){ if(Snd.tone) { Snd.tone(220,.16,'sine',.03); setTimeout(()=>Snd.tone&&Snd.tone(520,.1,'sine',.025),60); } }

function plTone(f,d,type,v){ const n=performance.now(); if(n-pl.lastTone<26||!Snd.tone) return; pl.lastTone=n; Snd.tone(f,d,type||'triangle',v||.03); }
function plPegHit(b,row){ const g=pl.g, j=b.path.slice(0,row).reduce((a,c)=>a+c,0); pl.pulse.set(row*40+j,{t:performance.now(),c:b.hue}); const p=g.peg(row,j);
  pl.rings.push({x:p.x,y:p.y,t:performance.now(),c:b.hue,r0:g.pr,r1:g.sp*.7,life:420});
  if(!LITE) for(let q=0;q<3;q++) pl.parts.push({x:p.x,y:p.y-g.pr,vx:(Math.random()-.5)*70,vy:-30-Math.random()*50,l:1,d:2.4,c:b.hue,r:1.2+Math.random()*1.3});
  b.hitT=performance.now(); const sc=[0,2,4,7,9,12,14,16,19,21,24]; plTone(300*Math.pow(2,sc[(row+j)%sc.length]/12),.07,'triangle',.034); Hap.go([3]);
  [[row-1,j-1],[row-1,j],[row+1,j],[row+1,j+1],[row,j-1],[row,j+1]].forEach(([r,q],i)=>{ if(r>=0&&r<pl.rows&&q>=0&&q<=r&&!pl.pulse.has(r*40+q)) pl.pulse.set(r*40+q,{t:performance.now()+70+i*12,c:b.hue,soft:1}); }); }
function plLand(b){ b.done=true; const g=pl.g, n=pl.rows, bet=b.bet, pay=b.pay, m=b.mult, sl=g.slot(b.k), before=state.bal; state.bal+=pay; if(!b.free) S.plPaid=(S.plPaid||0)+pay; if(pay>S.best) S.best=pay; if(m>(S.plBest||0)) S.plBest=m;
  const win=pay>bet; pl.hist.push(m); if(pl.hist.length>40) pl.hist.shift(); plHistPaint(); pl.dip[b.k]={t:performance.now(),m};
  const tier=tierOf(pay,bet), lvl=win?TIERS[tier][1]:0, col=b.hue;
  pl.rings.push({x:sl.x,y:sl.y,t:performance.now(),c:col,r0:4,r1:g.sp*(2+lvl),life:650}); if(win) pl.rings.push({x:sl.x,y:sl.y,t:performance.now()+120,c:col,r0:2,r1:g.sp*(3.4+lvl*1.4),life:900});
  const np=win?Math.round((LITE?10:22)+lvl*(LITE?14:34)):8; for(let q=0;q<np;q++){ const a=-Math.PI/2+(Math.random()-.5)*2.4, sp=(60+Math.random()*190)*(1+lvl*.45); pl.parts.push({x:sl.x,y:sl.y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,l:1,d:.9+Math.random()*.7,c:col,r:1.4+Math.random()*2.4}); }
  pl.floats.push({x:sl.x,y:sl.y-8,t:performance.now(),txt:pay>0?(win?'+':'')+fmt(pay).replace(/\.00$/,''):'$0',c:win?'#fff6c8':'#9fb2b8',big:win?1+lvl*.25:.85});
  pl.heat=win?Math.min(1,pl.heat+.16+lvl*.1):Math.max(0,pl.heat-.12); pl.streak=win?pl.streak+1:0;
  if(m>=2) pl.beams.push({x:sl.x,y:sl.y,c:col,t:performance.now(),life:900+lvl*350,l:lvl});
  const nowT=performance.now(); pl.combo=nowT-pl.lastLand<1700?pl.combo+1:1; pl.lastLand=nowT; if(pl.combo>=3) pl.floats.push({x:pl.W/2,y:pl.H*.42,t:nowT,txt:'COMBO x'+pl.combo,c:'#ffd978',big:1.5+Math.min(1,pl.combo*.08)});
  { const bd=$('.plBoard'); bd.style.setProperty('--lc',col); bd.classList.toggle('hot',pl.streak>=3); if(lvl>=1||m>=10){ bd.classList.remove('punch'); void bd.offsetWidth; bd.classList.add('punch'); } }
  if(pl.streak>=3) pl.floats.push({x:pl.W/2,y:pl.H*.3,t:nowT,txt:'HOT STREAK x'+pl.streak,c:'#ff9a4a',big:1.25});
  const msg=$('#plMsg'); msg.className='gmmsg '+(win?'win':'lose'); msg.textContent=plFmtM(m)+' · '+(win?'You win '+fmt(pay):pay?'You get back '+fmt(pay):'No win')+(pl.streak>=3?'  ·  streak '+pl.streak:''); $('#plWin').textContent=pay?fmt(pay):'$0';
  if(!win){ plTone(240-Math.min(80,(1-m)*120),.16,'sine',.05); Hap.go([10]); } else if(tier==='win'||tier==='nice'){ if(Snd.coin) Snd.coin(); plTone(900+m*40,.1,'triangle',.06); Hap.go(Hap.winP(tier)); }
  if(win&&(m>=5||pay>=bet*3&&lvl>=.65)||m>=25){ pl.bn++; const from=before; pl.q=pl.q.then(()=>gmWin(pay,bet,from)).catch(()=>{}).then(()=>{ pl.bn--; if(!pl.bn){ state.balShown=state.bal; renderHUD(); } }); }
  else if(!pl.bn) tweenBal(state.bal,420);
  if(lvl>=1){ flash(); const rc=$('#plCv').getBoundingClientRect(); burst(Math.round(10+lvl*14),rc.left+sl.x,rc.top+sl.y,8+lvl*3,lvl>=1.4?'conf':'coin'); if(lvl<1.9) shake(lvl*.55); }
  pl.balls=pl.balls.filter(x=>x!==b); renderHUD(); lobbyStats(); save(); plPaint(); if(!pl.balls.length&&Snd.tensionStop) Snd.tensionStop(); }

function plBallPos(b,now){ const segs=b.segs; let t=(now-b.s0)/1000, i=0; while(i<segs.length&&t>=segs[i].d){ t-=segs[i].d; i++; }
  if(i!==b.si){ for(let s=b.si;s<i&&s<segs.length;s++){ const sg=segs[s]; if(sg.kind==='fall'||sg.kind==='hop') plPegHit(b,sg.kind==='fall'?0:sg.row+1>=pl.rows?pl.rows-1:sg.row+1); } b.si=i; if(i>=segs.length-3&&b.tense&&!b.hb){ b.hb=1; if(Snd.tensionStart) Snd.tensionStart(1.3,1); } }
  if(i>=segs.length){ plLand(b); return null; } const sg=segs[i], u=Math.min(1,t/sg.d);
  if(sg.kind==='fall'){ return {x:sg.a.x+(sg.b.x-sg.a.x)*u,y:sg.a.y+(sg.b.y-sg.a.y)*u*u}; }
  const hb=sg.hb||pl.g.rh*.3, wob=sg.wob||0; return {x:sg.a.x+(sg.b.x-sg.a.x)*u+Math.sin(u*Math.PI)*wob*.4,y:sg.a.y+(sg.b.y-sg.a.y)*u*u-hb*4*u*(1-u)}; }

function plDraw(now){ const cv=$('#plCv'); if(!cv||!pl.g||!pl.W) return; const x=cv.getContext('2d'), g=pl.g, W=pl.W, H=pl.H, n=pl.rows, T=plTable(pl.risk,n); x.setTransform(pl.dpr,0,0,pl.dpr,0,0); x.clearRect(0,0,W,H);
  const heat=pl.heat; const host=$('#pl'); host.style.setProperty('--heat',heat.toFixed(3));
  /* aurora glow behind the pegs */
  { const gr=x.createRadialGradient(W/2,H*.38,10,W/2,H*.38,W*.75); gr.addColorStop(0,`rgba(255,214,120,${.05+heat*.16})`); gr.addColorStop(.6,`rgba(120,90,255,${.03+heat*.08})`); gr.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=gr; x.fillRect(0,0,W,H); }
  /* drifting stars */
  if(!pl.stars||pl.stars.w!==W){ pl.stars={w:W,a:Array.from({length:LITE?14:36},()=>({x:Math.random()*W,y:Math.random()*H,s:.4+Math.random()*1.2,v:3+Math.random()*9,p:Math.random()*6}))}; }
  x.save(); pl.stars.a.forEach(s=>{ s.y-=s.v*.016; if(s.y<-3){ s.y=H+3; s.x=Math.random()*W; } x.globalAlpha=.25+.45*Math.abs(Math.sin(now/900+s.p)); x.fillStyle='#cfe3ff'; x.beginPath(); x.arc(s.x,s.y,s.s,0,6.283); x.fill(); }); x.restore();
  /* pegs */
  const sweep=((now/2600)%1.6)*(n+3)-1.5; const base='240,248,255';
  for(let i=0;i<n;i++) for(let j=0;j<=i;j++){ const p=g.peg(i,j), pu=pl.pulse.get(i*40+j); let a=.62+.2*Math.sin(now/760-i*.55+j*.35)+Math.max(0,.5-Math.abs(i-sweep)*.4)*.5; let rad=g.pr; let col=`rgba(${base},${Math.min(1,a)})`;
    if(pu&&now>=pu.t){ const k=(now-pu.t)/(pu.soft?600:900); if(k>=1) pl.pulse.delete(i*40+j); else { const e=(1-k)*(pu.soft?.55:1); x.save(); x.shadowColor=pu.c; x.shadowBlur=18*e; x.fillStyle=pu.c.replace(/[\d.]+\)$/,(.35+.65*e)+')'); x.beginPath(); x.arc(p.x,p.y,rad*(1+.9*e),0,6.283); x.fill(); x.restore(); continue; } }
    x.fillStyle=col; x.beginPath(); x.arc(p.x,p.y,rad,0,6.283); x.fill(); if(pl.showIds&&n<=12){ x.fillStyle='#ff0'; x.font='7px monospace'; x.textAlign='center'; x.fillText(i+','+j,p.x,p.y-g.pr-1); } }
  /* rings */
  pl.rings=pl.rings.filter(r=>now-r.t<r.life); pl.rings.forEach(r=>{ const k=(now-r.t)/r.life; if(k<0) return; x.save(); x.globalAlpha=(1-k)*.85; x.strokeStyle=r.c; x.lineWidth=2.2*(1-k)+.6; x.shadowColor=r.c; x.shadowBlur=10; x.beginPath(); x.arc(r.x,r.y,r.r0+(r.r1-r.r0)*(1-Math.pow(1-k,2)),0,6.283); x.stroke(); x.restore(); });
  /* slots */
  const lab=Math.max(7,Math.min(11,g.sp*.42)); x.textAlign='center'; x.textBaseline='middle'; x.font='800 '+lab+'px Barlow Condensed,Arial Narrow,system-ui,sans-serif';
  const labFlash=pl.labelT&&now-pl.labelT<500?1-(now-pl.labelT)/500:0;
  for(let k=0;k<=n;k++){ const s=g.slot(k), m=T[k], c=plCol(m,1), dp=pl.dip[k]; let dy=0, glow=0; if(dp){ const q=(now-dp.t)/700; if(q>=1) pl.dip[k]=null; else { dy=Math.sin(q*Math.PI)*5*Math.min(1,.5+Math.log10(Math.max(1,dp.m))); glow=1-q; } }
    const pulse=.5+.5*Math.sin(now/520+k*.6); x.save(); x.translate(0,dy); x.shadowColor=c; x.shadowBlur=6+pulse*4+glow*22+labFlash*14; x.fillStyle=plCol(m,.30+glow*.5+labFlash*.2); rr(x,s.x-s.w/2,s.y,s.w,s.h,5); x.fill(); x.shadowBlur=0; x.lineWidth=1.3; x.strokeStyle=plCol(m,.55+glow*.45); x.stroke();
    x.fillStyle='#fff'; x.globalAlpha=.9; x.fillText(plFmtM(m,g.sp<27),s.x,s.y+s.h/2+.5); x.restore(); }
  /* light beams from big landings */
  pl.beams=pl.beams.filter(b=>now-b.t<b.life); pl.beams.forEach(b=>{ const k=(now-b.t)/b.life, hh=H*(.35+b.l*.18)*(1-k*.3); const gr=x.createLinearGradient(0,b.y,0,b.y-hh); gr.addColorStop(0,b.c.replace(/[\d.]+\)$/,(.55*(1-k))+')')); gr.addColorStop(1,'rgba(255,255,255,0)'); x.save(); x.globalCompositeOperation='lighter'; x.fillStyle=gr; const w=g.sp*(.5+b.l*.25)*(1-k*.4); x.fillRect(b.x-w/2,b.y-hh,w,hh); x.restore(); });
  /* balls */
  const live=[]; for(const b of pl.balls.slice()){ const p=plBallPos(b,now); if(!p) continue; live.push([b,p]); b.trail.push({x:p.x,y:p.y}); if(b.trail.length>(LITE?6:14)) b.trail.shift(); }
  x.save(); x.globalCompositeOperation='lighter'; live.forEach(([b,p])=>{ b.trail.forEach((q,i)=>{ const k=(i+1)/b.trail.length; x.fillStyle=b.hue.replace(/[\d.]+\)$/,(.32*k)+')'); x.beginPath(); x.arc(q.x,q.y,g.br*(.4+.7*k),0,6.283); x.fill(); }); }); x.restore();
  live.forEach(([b,p])=>{ const big=b.tense&&b.si>=b.segs.length-4; x.save(); x.shadowColor=b.hue; x.shadowBlur=(big?30:15)+(big?8*Math.sin(now/90):0); const gr=x.createRadialGradient(p.x-g.br*.35,p.y-g.br*.35,g.br*.1,p.x,p.y,g.br); gr.addColorStop(0,'#fff'); gr.addColorStop(.55,b.hue); gr.addColorStop(1,'rgba(255,255,255,.35)'); x.fillStyle=gr; const sq=b.hitT?Math.max(0,1-(now-b.hitT)/120):0; x.translate(p.x,p.y); x.scale(1+.28*sq,1-.28*sq); x.beginPath(); x.arc(0,0,g.br*(big?1.12:1),0,6.283); x.fill(); x.restore();
    if(big){ const s=g.slot(b.k); x.save(); x.globalAlpha=.55+.4*Math.sin(now/110); x.strokeStyle=b.hue; x.lineWidth=2; x.shadowColor=b.hue; x.shadowBlur=18; rr(x,s.x-s.w/2-2,s.y-2,s.w+4,s.h+4,6); x.stroke(); x.restore(); } });
  /* idle ball preview */
  if(!pl.balls.length){ const bob=Math.sin(now/520)*2.5, px=W/2, py=g.top*.55+bob; x.save(); x.shadowColor='rgba(255,214,120,.9)'; x.shadowBlur=14+Math.sin(now/400)*5; const gr=x.createRadialGradient(px-2,py-2,1,px,py,g.br); gr.addColorStop(0,'#fff'); gr.addColorStop(.6,'#ffd978'); gr.addColorStop(1,'rgba(255,214,120,.35)'); x.fillStyle=gr; x.beginPath(); x.arc(px,py,g.br,0,6.283); x.fill(); x.restore(); }
  /* particles */
  const dt=Math.min(.05,(now-(pl.lastT||now))/1000); pl.lastT=now; pl.parts=pl.parts.filter(q=>q.l>0); x.save(); x.globalCompositeOperation='lighter'; pl.parts.forEach(q=>{ q.x+=q.vx*dt; q.y+=q.vy*dt; q.vy+=420*dt; q.l-=q.d*dt; x.fillStyle=q.c.replace(/[\d.]+\)$/,Math.max(0,q.l)*.9+')'); x.beginPath(); x.arc(q.x,q.y,q.r,0,6.283); x.fill(); }); x.restore(); if(pl.parts.length>420) pl.parts.splice(0,pl.parts.length-420);
  /* floating payouts */
  pl.floats=pl.floats.filter(f=>now-f.t<1300); pl.floats.forEach(f=>{ const k=(now-f.t)/1300; x.save(); x.globalAlpha=1-Math.pow(k,2.4); x.fillStyle=f.c; x.shadowColor=f.c; x.shadowBlur=10; x.font='800 '+Math.round(13*f.big)+'px Barlow Condensed,Arial Narrow,system-ui,sans-serif'; x.textAlign='center'; x.fillText(f.txt,Math.max(26,Math.min(W-26,f.x)),f.y-18-k*46); x.restore(); });
}
function rr(x,a,b,w,h,r){ x.beginPath(); x.moveTo(a+r,b); x.arcTo(a+w,b,a+w,b+h,r); x.arcTo(a+w,b+h,a,b+h,r); x.arcTo(a,b+h,a,b,r); x.arcTo(a,b,a+w,b,r); x.closePath(); }
function plLoop(){ if(pl.raf) return; const f=now=>{ if(game!=='pl'||$('#pl').hidden||!$('#welcome').classList.contains('gone')){ pl.raf=0; return; } plDraw(now); plPump(now); pl.heat=Math.max(0,pl.heat-.0006); pl.raf=requestAnimationFrame(f); }; pl.raf=requestAnimationFrame(f); }
function plEnterCleanup(){ pl.auto=false; clearTimeout(pl.autoT); }

function plIcon(){ let d=''; for(let i=0;i<4;i++) for(let j=0;j<=i;j++) d+=`<circle cx="${60+(j-i/2)*18}" cy="${22+i*15}" r="2.6" fill="#e9f4ff"/>`; return `<svg viewBox="0 0 120 80" width="120" height="80"><defs><radialGradient id="plb" cx=".35" cy=".35"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#ffd978"/><stop offset="1" stop-color="#e2a02a"/></radialGradient></defs><rect x="2" y="4" width="116" height="72" rx="10" fill="#101a3a" stroke="#e2bb62" stroke-width="3"/>${d}<circle cx="68" cy="30" r="5.4" fill="url(#plb)"/><g>${[['#2ec4b6',12],['#6fd34f',30],['#e8d23c',48],['#f08a2c',66],['#ee3b3b',84]].map(([c,x],k)=>`<rect x="${14+k*18.4}" y="64" width="15" height="9" rx="2.5" fill="${c}" opacity=".85"/>`).join('')}</g></svg>`; }
function plMount(){ const w=document.createElement('div');
  w.innerHTML=`<div class="gm" id="pl" hidden><div class="gmfx" id="plfx"></div>${gmHead('pl','Plinko')}
   <main class="gmm" data-scroll><div class="plBoard"><canvas id="plCv"></canvas></div><div id="plHist"></div><div class="gmmsg" id="plMsg">Pick a risk level and drop a ball</div>
    <div class="plCtl"><div class="plRow"><span>Risk</span><div class="seg" id="plRisk"></div></div><div class="plRow"><span>Rows</span><div class="seg" id="plRows"></div></div><div class="plRow"><span>Speed</span><div class="seg" id="plSpeed"></div><em id="plInfo"></em></div></div></main>
   <footer class="gmf"><div class="gmi"><div><div class="lbl">Balance</div><div class="val gbal"></div></div><div><div class="lbl">Bet per ball</div><div class="val" id="plBet">$0</div></div><div><div class="lbl">Last win</div><div class="val win" id="plWin">&mdash;</div></div></div>
   <div class="gmc" id="plChips"></div>
   <div class="gmact"><button class="chip" id="plAuto">Auto</button><button class="chip" id="plX5">Drop x5</button><button class="chip gold" id="plDrop">Drop</button></div></footer></div>`;
  while(w.firstChild) document.body.appendChild(w.firstChild);
  const g=$('.games'); if(g&&!$('#gPl')){ const a=document.createElement('button'); a.className='gtile gwide'; a.id='gPl'; a.innerHTML='<div class="gart">'+plIcon()+'</div><div class="gtxt"><b>Plinko</b><span>Drop a ball, pick your risk</span><em id="gPlStat"></em></div>'; g.appendChild(a); a.onclick=()=>gmEnter('pl'); }
  $('#plLobby').onclick=()=>{ if(pl.balls.length||pl.bn){ pl.auto=false; plPaint(); toast('Wait for the balls to land'); Snd.err(); return; } gmLobby(); };
  $('#plSound').onclick=()=>$('#btnSound').click(); $('#plMusic').onclick=()=>$('#btnMusic').click(); $('#plMenu').onclick=()=>{ wake(); Snd.click(); openMenu(); };
}
plMount();
setInterval(()=>{ if(game!=='pl'||document.hidden||!Snd.nb||ui.sfx<=0) return; if(Math.random()<.5) Snd.nb(1.2,.010,520+Math.random()*300,.5); },2600);

/* ============================== DEBUG TAB: PLINKO ============================== */
(function plDebug(){ const D=window.DBG; if(!D) return; const el=D.el;
  const st=D.status('Plinko'); D.note('Plinko','Choose which slot the next ball lands in. The ball is then animated along a path that ends there. Used for the next ball only unless "keep forcing" is on.');
  el('h3',null,D.pane('Plinko'),'1. Pick a slot'); const slots=el('div','dpl',D.pane('Plinko'));
  { const h=D.grp('Plinko','2. Quick picks'); [['Max (edge)','max'],['Min (centre)','min'],['Any win','win'],['Any loss','lose'],['Centre','mid']].forEach(([l,v])=>D.btn(h,l,()=>{ GMF.pl=v; dbg(); toast('Next ball: '+l); })); D.btn(h,'Random',()=>{ GMF.pl=null; dbg(); },'dwarn'); }
  D.chk('Plinko','Keep forcing every ball',v=>{ GMF.plSticky=v; dbg(); });
  { const h=D.grp('Plinko','3. Board'); [['low','Low'],['med','Medium'],['high','High']].forEach(([v,l])=>D.btn(h,l,()=>{ plSetRisk(v); dbg(); })); PL_ROWS.forEach(n=>D.btn(h,n+' rows',()=>{ plSetRows(n); dbg(); })); }
  { const h=D.grp('Plinko','4. Drop balls'); D.btn(h,'Free ball',()=>{ if(game!=='pl'){ toast('Open Plinko first'); return; } plDrop(true,true); },'');
    D.btn(h,'10 balls',()=>{ if(game!=='pl'){ toast('Open Plinko first'); return; } pl.queue=Math.min(10,pl.queue+10); });
    D.btn(h,'Slow motion',()=>{ pl.speed=pl.speed===.3?1:.3; toast(pl.speed===.3?'Slow motion on':'Normal speed'); }); }
  { const h=D.grp('Plinko','5. Effects preview','Plays the win banner without paying anything'); ['win','nice','big','super','mega','jackpot'].forEach((t,i)=>D.btn(h,t,()=>{ if(game!=='pl'){ toast('Open Plinko first'); return; } const bet=pl.sel, mult=[1.5,3,6,16,45,120][i]; pl.bn++; pl.q=pl.q.then(()=>gmWin(Math.floor(bet*mult),bet,state.bal)).catch(()=>{}).then(()=>{ pl.bn--; state.balShown=state.bal; renderHUD(); }); }));
    D.btn(h,'Heat to max',()=>{ pl.heat=1; }); D.btn(h,'Cool down',()=>{ pl.heat=0; }); }
  D.chk('Plinko','Show peg numbers (row,peg)',v=>{ pl.showIds=v; });
  { const h=D.grp('Plinko','6. Luck preset','Long-run return of the balls. Default is Fun 145%. Forced slots ignore it.'); [['Cold',.7],['Fair',.97],['Fun',1.45],['Hot',2],['Insane',4]].forEach(([l,v])=>D.btn(h,l+' '+Math.round(v*100)+'%',()=>{ pl.luck=v; plU().lk=v; save(); dbg(); toast('Plinko luck '+Math.round(v*100)+'%'); }));
    const row=D.el('div','dg',D.pane('Plinko')); const lab=D.el('span','dhint',row,'Custom %'); const inp=D.el('input',null,row); inp.type='number'; inp.min=30; inp.max=800; inp.value=Math.round(pl.luck*100); inp.id='dPlLk'; inp.style.cssText='width:80px;margin:0 6px'; D.btn(row,'Set',()=>{ const v=Math.max(30,Math.min(800,+inp.value||145))/100; pl.luck=v; plU().lk=v; save(); dbg(); toast('Plinko luck '+Math.round(v*100)+'%'); }); }
  { const h=D.grp('Plinko','6. Maths'); D.btn(h,'Simulate 20000 balls',()=>{ const n=pl.rows,T=plTable(pl.risk,n); let pay=0,hit=0,best=0; for(let i=0;i<20000;i++){ const m=T[plLuckSlot(pl.risk,n,pl.luck)]; pay+=m; if(m>=1) hit++; if(m>best) best=m; } sim.textContent='20000 balls on '+pl.risk+'/'+n+' with luck '+Math.round(pl.luck*100)+'%: RTP '+(pay/200).toFixed(1)+'%, hit rate '+(hit/200).toFixed(1)+'%, best '+plFmtM(best)+' (no balance change)'; }); }
  const sim=D.note('Plinko',''); el('h3',null,D.pane('Plinko'),'Slot table'); const tbl=el('div','dtbl',D.pane('Plinko'));
  D.kv('Plinko',[['Balls dropped','dPlN'],['Wagered','dPlW'],['Paid out','dPlP'],['Real RTP','dPlR'],['Best multiplier','dPlB'],['Table RTP (fair)','dPlT'],['Luck target','dPlK']]);
  function dbg(){ const n=pl.rows, T=plTable(pl.risk,n), f=GMF.pl, pr=plProbs(n);
    st.textContent='NEXT BALL: '+(f==null?'random':typeof f==='number'?'slot '+(Math.min(n,f)+1)+' ('+plFmtM(T[Math.min(n,f)])+')':f)+(GMF.plSticky?' (every ball)':'')+'  \u00b7  '+pl.risk+' / '+n+' rows';
    slots.innerHTML=''; T.forEach((m,k)=>{ const b=el('button',typeof f==='number'&&Math.min(n,f)===k?'act':null,slots); b.type='button'; b.style.background=plCol(m,.55); b.onclick=()=>{ GMF.pl=k; dbg(); toast('Next ball: slot '+(k+1)+' ('+plFmtM(m)+')'); }; el('span',null,b,plFmtM(m)); el('small',null,b,(pr[k]*100).toFixed(pr[k]<.01?3:1)+'%'); });
    tbl.innerHTML=''; const th=el('div','dtr dth',tbl); th.style.gridTemplateColumns='30px 1fr 1fr 1fr'; ['#','Mult','Chance','1 in'].forEach(t=>el('span',null,th,t)); for(let k=0;k<=Math.floor(n/2);k++){ const r=el('div','dtr',tbl); r.style.gridTemplateColumns='30px 1fr 1fr 1fr'; [k+1,plFmtM(T[k]),(pr[k]*(k===n-k?1:2)*100).toFixed(2)+'%',Math.round(1/(pr[k]*(k===n-k?1:2))).toLocaleString('en-US')].forEach(t=>el('span',null,r,String(t))); }
    $('#dPlN').textContent=(S.plBalls||0); $('#dPlW').textContent=fmt(S.plWag||0); $('#dPlP').textContent=fmt(S.plPaid||0); $('#dPlR').textContent=S.plWag?((S.plPaid||0)/S.plWag*100).toFixed(1)+'%':'\u2014'; $('#dPlB').textContent=S.plBest?plFmtM(S.plBest):'\u2014'; $('#dPlT').textContent=(plRtp(T,n)*100).toFixed(2)+'%'; $('#dPlK').textContent=Math.round(pl.luck*100)+'% (tilt '+plTilt(pl.risk,n,pl.luck).a.toFixed(2)+')'; }
  window.__plDbg=dbg; dbg();
})();
