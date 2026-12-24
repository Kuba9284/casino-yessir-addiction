/* ============================== CLAW MACHINE: rules and physics (pure, no DOM) ============================== */
/* World: x -1..1 (left..right), z -1..1 (front..back), y up from the pit floor. */
const CW_COINS=[10000,50000,250000,1000000];
const CW_CHUTE={x:-.56,z:-.56,half:.4};              /* square hole in the front left corner */
const CW_HOME={x:CW_CHUTE.x,z:CW_CHUTE.z};
const CW_LIM={x:.82,z:.82};
const CW_STEPS=6;                                    /* every 6th play on a coin size gets the strong grip */
const CW_EV_WEAK=.60, CW_EV_STRONG=1.55;              /* return at perfect aim, per grip */
const CW_PILE=16, CW_REFILL=7;
/* kind: name, rarity, multiplier of the coin, radius, fur colours, pattern */
const CW_KINDS={
  biscuit:{n:'Mr. Biscuit',       r:'common',  x:2,  s:.202, a:'#e9b06a', b:'#b9743a', p:'stripes', e:'#3b2614'},
  duchess:{n:'Duchess Whiskerton',r:'common',  x:2,  s:.202, a:'#f4efe6', b:'#cbbfae', p:'plain',   e:'#2b6bb0', acc:'crown'},
  naps:   {n:'Sir Naps-a-Lot',    r:'common',  x:1.5,s:.211, a:'#a9aeb9', b:'#6e7482', p:'stripes', e:'#2a2a33', acc:'cap'},
  pounce: {n:'Pounce de Leon',    r:'common',  x:2,  s:.192,  a:'#f08a3c', b:'#c25a1c', p:'stripes', e:'#14502e'},
  bisq:   {n:'Whisker Bisquick',  r:'common',  x:1.5,s:.198, a:'#f2d7a6', b:'#d5a964', p:'patch',   e:'#3b2614'},
  fluff:  {n:'Captain Fluff',     r:'uncommon',x:3,  s:.218,  a:'#dfe9f7', b:'#9db4d6', p:'fluff',   e:'#1d3a63', acc:'sailor'},
  tom:    {n:'Tuxedo Tom',        r:'uncommon',x:3.5,s:.207, a:'#2b2b33', b:'#f3f1ea', p:'tux',     e:'#d8b64a', acc:'bow'},
  mittens:{n:'Lady Mittens',      r:'uncommon',x:3,  s:.198, a:'#f6e7d2', b:'#c96f2d', p:'calico',  e:'#2e6f4e', acc:'flower'},
  prof:   {n:'Professor Purrington',r:'uncommon',x:4,s:.207, a:'#8d6a55', b:'#5d4334', p:'stripes', e:'#222',    acc:'glasses'},
  mozart: {n:'Meowzart',          r:'rare',    x:6,  s:.202, a:'#cda8ef', b:'#8a5cc4', p:'plain',   e:'#3a1563', acc:'wig'},
  furrari:{n:'Furrari',           r:'rare',    x:8,  s:.198, a:'#e2413f', b:'#8e1718', p:'racing',  e:'#1a1a1a', acc:'goggles'},
  chonk:  {n:'Count Chonkula',    r:'rare',    x:10, s:.243,  a:'#5a4a86', b:'#2d2250', p:'patch',   e:'#ff5050', acc:'cape'},
  capsule:{n:'Mystery capsule',   r:'mystery', x:4,  s:.160, a:'#57d6ff', b:'#ff6fb5', p:'capsule', e:'#000'},
  golden: {n:'Golden Maneki',     r:'legendary',x:25,s:.224, a:'#ffd95e', b:'#c08a12', p:'gold',    e:'#4a2b00', acc:'bell'}
};
const CW_CAPSULE=[[1,34],[2,28],[4,22],[6,10],[10,5],[20,1]];   /* mystery capsule: multiplier, weight (average about 3.2) */
const CW_SPAWN={common:56,uncommon:29,rare:10,mystery:4,legendary:1};
const cwClamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const cwH=k=>CW_KINDS[k].s*1.75;                     /* body height */
const cwInChute=(x,z,pad)=>x<CW_CHUTE.x+CW_CHUTE.half-(pad||0)&&z<CW_CHUTE.z+CW_CHUTE.half-(pad||0);
const cwNearChute=(x,z)=>x<CW_CHUTE.x+CW_CHUTE.half+.16&&z<CW_CHUTE.z+CW_CHUTE.half+.16;

function cwPickKind(rng,hasGold){ const tot=Object.values(CW_SPAWN).reduce((a,b)=>a+b,0); let v=rng()*tot, rar='common';
  for(const [k,w] of Object.entries(CW_SPAWN)){ v-=w; if(v<0){ rar=k; break; } }
  if(rar==='legendary'&&hasGold) rar='rare';
  const list=Object.keys(CW_KINDS).filter(k=>CW_KINDS[k].r===rar); return list[Math.floor(rng()*list.length)%list.length]; }

/* rest heights: lowest first, a prize sits on whatever it overlaps enough */
function cwSettle(pile){ const order=[...pile].sort((a,b)=>a.y-b.y), done=[];
  for(const p of order){ let y=0; const r=CW_KINDS[p.k].s; for(const q of done){ const d=Math.hypot(p.x-q.x,p.z-q.z); if(d<(r+CW_KINDS[q.k].s)*.62) y=Math.max(y,q.y+cwH(q.k)*.52); } p.y=Math.min(y,.52); done.push(p); }
  return pile; }

function cwSpot(rng,k,pile){ const r=CW_KINDS[k].s; let best=null, bs=-1;
  for(let i=0;i<14;i++){ const x=(rng()*2-1)*CW_LIM.x, z=(rng()*2-1)*CW_LIM.z; if(cwNearChute(x,z)) continue;
    let near=9; for(const q of pile){ near=Math.min(near,Math.hypot(x-q.x,z-q.z)/(r+CW_KINDS[q.k].s)); }
    if(k==='golden'){ const s=x+z+Math.min(near,1); if(s>bs){ bs=s; best={x,z}; } } else if(near>bs){ bs=near; best={x,z}; } }
  return best||{x:.4,z:.4}; }
let cwUid=1;
function cwAdd(rng,pile,k){ k=k||cwPickKind(rng,pile.some(p=>p.k==='golden')); const s=cwSpot(rng,k,pile); const p={id:cwUid++,k,x:s.x,z:s.z,y:9,rot:(rng()-.5)*.5}; pile.push(p); return p; }
function cwFill(rng,pile,n){ const added=[]; while(pile.length<n){ const p=cwAdd(rng,pile); added.push(p); p.y=1; cwSettle(pile); } return added; }

/* gantry with inertia, and a claw that swings on its cable */
function cwGantry(){ return {x:CW_HOME.x,z:CW_HOME.z,vx:0,vz:0,sx:0,sz:0,svx:0,svz:0}; }
function cwStep(g,dt,ix,iz){ dt=Math.min(dt,.05); const V=.78, A=3.2;
  const m=Math.hypot(ix,iz); if(m>1){ ix/=m; iz/=m; }
  const ovx=g.vx, ovz=g.vz; g.vx+=cwClamp(ix*V-g.vx,-A*dt,A*dt); g.vz+=cwClamp(iz*V-g.vz,-A*dt,A*dt);
  g.x+=g.vx*dt; g.z+=g.vz*dt;
  if(Math.abs(g.x)>CW_LIM.x){ g.x=cwClamp(g.x,-CW_LIM.x,CW_LIM.x); g.vx=0; }
  if(Math.abs(g.z)>CW_LIM.z){ g.z=cwClamp(g.z,-CW_LIM.z,CW_LIM.z); g.vz=0; }
  const ax=(g.vx-ovx)/dt||0, az=(g.vz-ovz)/dt||0, W=6.2, Z=.13;
  g.svx+=(-W*W*g.sx-2*Z*W*g.svx-ax*.55)*dt; g.svz+=(-W*W*g.sz-2*Z*W*g.svz-az*.55)*dt;
  g.sx=cwClamp(g.sx+g.svx*dt,-.14,.14); g.sz=cwClamp(g.sz+g.svz*dt,-.14,.14);
  return g; }

/* what is under the claw */
function cwTarget(pile,x,z){ let best=null, bs=-1e9;
  for(const p of pile){ const r=CW_KINDS[p.k].s, d=Math.hypot(p.x-x,p.z-z); if(d>r*1.25) continue; const s=(p.y+cwH(p.k))-d*1.4; if(s>bs){ bs=s; best={p,d}; } }
  return best; }
const cwAim=(d,k)=>cwClamp(1-Math.max(0,d-CW_KINDS[k].s*.12)/(CW_KINDS[k].s*.95),0,1);
function cwChance(k,aim,strong){ const mult=CW_KINDS[k].x; const base=Math.min(.95,(strong?CW_EV_STRONG:CW_EV_WEAK*.9)/mult); return cwClamp(base*Math.pow(aim,1.5),0,.95); }

/* decide one grab. Money is never decided here, only what happens to the prize. */
function cwGrab(rng,pile,x,z,strong){
  const t=cwTarget(pile,x,z); if(!t) return {type:'miss',y:0};
  const p=t.p, aim=cwAim(t.d,p.k), top=p.y+cwH(p.k);
  if(aim<.18){ const a=Math.atan2(p.z-z,p.x-x)+(rng()-.5)*.6, amt=(p.k==='golden'?.02:.06+rng()*.05);
    return {type:'nudge',id:p.id,y:top*.8,aim,dx:Math.cos(a)*amt,dz:Math.sin(a)*amt}; }
  const ok=rng()<cwChance(p.k,aim,strong);
  let slip=null;
  if(!ok){ const v=rng(); slip=v<.34?{phase:'lift',t:.15+rng()*.55}:v<.68?{phase:'top',t:0}:{phase:'travel',t:.08+rng()*.55}; }
  return {type:'grab',id:p.id,y:top,aim,strong,slip}; }

/* a prize that falls at (x,z): inside the hole it is yours, otherwise it stays in the pit */
function cwLand(p,x,z){ p.x=cwClamp(x,-CW_LIM.x,CW_LIM.x); p.z=cwClamp(z,-CW_LIM.z,CW_LIM.z); return cwInChute(p.x,p.z,.03); }

function cwPrizeMult(rng,k){ if(k!=='capsule') return CW_KINDS[k].x;
  const tot=CW_CAPSULE.reduce((a,b)=>a+b[1],0); let v=rng()*tot; for(const [m,w] of CW_CAPSULE){ v-=w; if(v<0) return m; } return 1; }

/* saved data is untrusted: keep only what is valid */
function cwSane(o){
  const u=(o&&typeof o==='object'&&!Array.isArray(o))?o:{}; const num=(v,a,b,d)=>(typeof v==='number'&&Number.isFinite(v))?cwClamp(v,a,b):d;
  const out={d:Math.floor(num(u.d,0,CW_COINS.length-1,1)),plays:Math.floor(num(u.plays,0,1e9,0)),wins:Math.floor(num(u.wins,0,1e9,0)),best:num(u.best,0,CW_COINS[3]*25,0),
    m:CW_COINS.map((c,i)=>Math.floor(num(Array.isArray(u.m)?u.m[i]:0,0,CW_STEPS-1,0))),col:{},pile:[],pend:null,cred:null};
  /* a paid play that was not used yet */
  if(u.cred&&typeof u.cred==='object') out.cred={d:Math.floor(num(u.cred.d,0,CW_COINS.length-1,0)),strong:u.cred.strong===true};
  if(u.col&&typeof u.col==='object') for(const k of Object.keys(CW_KINDS)) if(Object.prototype.hasOwnProperty.call(u.col,k)){ const n=Math.floor(num(u.col[k],0,1e6,0)); if(n) out.col[k]=n; }
  if(Array.isArray(u.pile)){ let gold=0; for(const p of u.pile.slice(0,CW_PILE+4)){ if(!p||typeof p.k!=='string'||!Object.prototype.hasOwnProperty.call(CW_KINDS,p.k)) continue; if(p.k==='golden'&&gold++) continue;
    const x=num(p.x,-CW_LIM.x,CW_LIM.x,0), z=num(p.z,-CW_LIM.z,CW_LIM.z,0); if(cwInChute(x,z,0)) continue; out.pile.push({id:cwUid++,k:p.k,x,z,y:num(p.y,0,.52,0),rot:num(p.rot,-.3,.3,0)}); } cwSettle(out.pile); }
  /* a prize that was won but not yet paid (page closed during the drop) */
  if(u.pend&&typeof u.pend==='object'&&Object.prototype.hasOwnProperty.call(CW_KINDS,u.pend.k)){ const d=Math.floor(num(u.pend.d,0,CW_COINS.length-1,0)); const max=u.pend.k==='capsule'?20:CW_KINDS[u.pend.k].x;
    out.pend={k:u.pend.k,d,mult:num(u.pend.mult,0,max,1)}; }
  return out; }
if(typeof module!=='undefined'&&module.exports) module.exports={CW_COINS,CW_KINDS,CW_CHUTE,CW_HOME,CW_STEPS,CW_PILE,CW_REFILL,CW_CAPSULE,cwSettle,cwFill,cwGantry,cwStep,cwTarget,cwAim,cwChance,cwGrab,cwLand,cwPrizeMult,cwSane,cwInChute,cwH};

