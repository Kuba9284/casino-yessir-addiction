/* ============================== ROGUE RUN: CORE RULES (pure logic, no DOM) ============================== */
/* A roguelike layer on top of the slots. You buy in, climb floors, each floor gives you a few spins and a quota (the rent). Pay the rent, bank the score, draft a perk and decide: cash out or climb. Fail the rent and you are evicted with a fraction of your bank.
   Everything is counted in "units" (u): one unit is the bet you chose when the run started. This file has no DOM so a headless bot can play thousands of runs to tune the maths (tests/rg_sim.js). */
let RG_R=Math.random;
const rgRi=n=>Math.floor(RG_R()*n), rgPick=a=>a[rgRi(a.length)];
const rgShuf=a=>{ for(let i=a.length-1;i>0;i--){ const j=rgRi(i+1); [a[i],a[j]]=[a[j],a[i]]; } return a; };
const rgWPick=(items,wf)=>{ let t=0; for(const x of items) t+=wf(x); let r=RG_R()*t; for(const x of items){ r-=wf(x); if(r<0) return x; } return items[items.length-1]; };
const rgR2=x=>Math.round(x*100)/100;

const RG_PAYSYM=['SEVEN','DIAMOND','CROWN','BELL','STAR','BAR','MELON','PLUM','LEMON','CHERRY'];
const RG_NAME={SEVEN:'Seven',DIAMOND:'Diamond',CROWN:'Crown',BELL:'Bell',STAR:'Star',BAR:'Bar',MELON:'Melon',PLUM:'Plum',LEMON:'Lemon',CHERRY:'Cherry',WILD:'Wild',SCATTER:'Scatter',COIN:'Coin',CHEST:'Chest',DICE:'Dice',CLOVER:'Clover',HORSESHOE:'Horseshoe'};
/* pay per winning way, in units, for 3 / 4 / 5 symbols from the left */
const RG_PAY={SEVEN:[2.5,10,50],DIAMOND:[1.8,7,30],CROWN:[1.3,5,20],BELL:[1,3.5,14],STAR:[.8,3,10],BAR:[.6,2.2,8],MELON:[.45,1.5,5],PLUM:[.35,1.2,4],LEMON:[.3,1,3.4],CHERRY:[.25,.8,2.8]};
let RG_K={ base:.5, coin:.04, free:.05, chest:.1, trail:.04, wheel:.3, plinko:.22 };   /* tuning knobs (set by the simulation) */
const RG_JP={mini:15,minor:50,major:250,grand:2000};
const RG_CONSOL=.25, RG_Q0=4.5, RG_QG=1.31, RG_SPINS=12, RG_BUYIN=14;

const RG_BOSSES=[{id:'tax',name:'The Taxman',sub:'Every 3rd dead spin costs you a spin',col:'#9bd06b'},{id:'ice',name:'The Ice Queen',sub:'Reel 3 is frozen: no wilds land there',col:'#79d3ff'},{id:'vault',name:'The Vault Guard',sub:'Fruit symbols pay half',col:'#e0b558'},{id:'drag',name:'The Slot Dragon',sub:'Bonus features pay 75%',col:'#ff6a5c'}];
/* perks. r = rarity (0 common, 1 uncommon, 2 rare), max = how many times it can be taken */
const RG_PERKS=[
 {id:'time',name:'Extra Time',desc:'+2 spins on every floor',r:0,max:3,sym:'BELL'},
 {id:'rent',name:'Rent Control',desc:'Rent is 10% lower',r:0,max:3,sym:'CROWN'},
 {id:'seven',name:'Lucky Seven',desc:'Sevens pay double',r:0,max:2,sym:'SEVEN'},
 {id:'cherry',name:'Cherry Picker',desc:'Cherries pay x3 and appear more',r:0,max:2,sym:'CHERRY'},
 {id:'gems',name:'Gem Cutter',desc:'Diamonds and Crowns pay x1.7',r:0,max:2,sym:'DIAMOND'},
 {id:'wild',name:'Wild Card',desc:'Extra wilds on every reel strip',r:0,max:3,sym:'WILD'},
 {id:'scatter',name:'Star Charm',desc:'Scatters land more: more free spins',r:0,max:2,sym:'SCATTER'},
 {id:'magnet',name:'Coin Magnet',desc:'More coins land and Hold & Spin fills faster',r:0,max:3,sym:'COIN'},
 {id:'chestk',name:'Skeleton Key',desc:'More chests, +1 pick in Treasure Pick',r:0,max:2,sym:'CHEST'},
 {id:'dicel',name:'Loaded Dice',desc:'More dice, +2 rolls on the Trail',r:0,max:2,sym:'DICE'},
 {id:'clover',name:'Four Leaf Clover',desc:'More clovers, better Lucky Wheel',r:0,max:2,sym:'CLOVER'},
 {id:'shoe',name:'Horseshoe',desc:'More horseshoes, +1 ball in the Drop',r:0,max:2,sym:'HORSESHOE'},
 {id:'nudge',name:'Twitchy Reels',desc:'+2 nudges on every floor',r:0,max:3,sym:'STAR'},
 {id:'hold',name:'Hold Pass',desc:'+1 hold on every floor',r:0,max:3,sym:'BAR'},
 {id:'streak',name:'Streak Engine',desc:'Each winning spin in a row adds +8% (max +40%)',r:1,max:2,sym:'STAR'},
 {id:'glue',name:'Glue Gun',desc:'Wilds stay for the next spin',r:1,max:1,sym:'WILD'},
 {id:'fire',name:'Wildfire',desc:'Every 6th spin drops 2 wilds',r:1,max:2,sym:'WILD'},
 {id:'mull',name:'Mulligan',desc:'The first dead spin on a floor is free',r:1,max:2,sym:'LEMON'},
 {id:'gamble',name:'Card Sharp',desc:'Gamble wins 8% more often',r:1,max:2,sym:'DICE'},
 {id:'interest',name:'Interest',desc:'Your bank grows 6% after every floor',r:1,max:3,sym:'DIAMOND'},
 {id:'piggy',name:'Piggy Bank',desc:'4% of every win is kept safe even if you are evicted',r:1,max:3,sym:'PLUM'},
 {id:'sharp',name:'Boss Slayer',desc:'Boss floors need 25% less',r:1,max:2,sym:'CROWN'},
 {id:'hiroller',name:'High Roller',desc:'Everything pays +25%, rent +8%',r:2,max:2,sym:'SEVEN'},
 {id:'net',name:'Safety Net',desc:'Survive one failed floor: replay it',r:2,max:1,sym:'HORSESHOE'},
 {id:'seed',name:'Jackpot Seed',desc:'Hold & Spin jackpots pay double',r:2,max:1,sym:'COIN'},
 {id:'midas',name:'Midas Touch',desc:'Every floor starts with a free +2u score',r:2,max:2,sym:'DIAMOND'}
];
const RG_PK=Object.fromEntries(RG_PERKS.map(p=>[p.id,p]));
const rgP=(run,id)=>(run.perks&&run.perks[id])||0;

/* ---------- floors ---------- */
function rgFloorCfg(f,run){ const boss=f%4===0; let q=RG_Q0*Math.pow(RG_QG,f-1)*(boss?1.28:1); if(run){ q*=Math.pow(.9,rgP(run,'rent'))*(1+.08*rgP(run,'hiroller')); if(boss) q*=Math.pow(.75,rgP(run,'sharp')); } return {boss,spins:RG_SPINS+(boss?2:0)+(run?2*rgP(run,'time'):0),quota:Math.max(2,Math.round(q*10)/10),bossDef:boss?RG_BOSSES[(f/4-1)%RG_BOSSES.length]:null}; }

/* ---------- reel strips ---------- */
function rgCounts(run,c){ const k={SEVEN:2,DIAMOND:3,CROWN:3,BELL:4,STAR:4,BAR:4,MELON:5,PLUM:5,LEMON:5,CHERRY:5,SCATTER:2,COIN:3,CHEST:2,DICE:2,CLOVER:2,HORSESHOE:2,WILD:0};
  if(c>=1&&c<=3) k.WILD=3+rgP(run,'wild'); k.CHERRY+=2*rgP(run,'cherry'); k.SCATTER+=rgP(run,'scatter')*.8; k.COIN+=rgP(run,'magnet')*.8; k.CHEST+=rgP(run,'chestk')*.7; k.DICE+=rgP(run,'dicel')*.7; k.CLOVER+=rgP(run,'clover')*.7; k.HORSESHOE+=rgP(run,'shoe')*.7;
  if(run.boss&&run.boss.id==='ice'&&c===2) k.WILD=0; return k; }
function rgStrip(run,c){ const k=rgCounts(run,c), a=[]; for(const s in k){ let n=Math.floor(k[s]); if(RG_R()<k[s]-n) n++; for(let i=0;i<n;i++) a.push(s); } rgShuf(a);
  for(let t=0;t<3;t++) for(let i=0;i<a.length;i++){ const j=(i+1)%a.length; if(a[i]===a[j]&&RG_SPEC.has(a[i])){ const m=rgRi(a.length); [a[j],a[m]]=[a[m],a[j]]; } } return a; }
const RG_SPEC=new Set(['WILD','SCATTER','COIN','CHEST','DICE','CLOVER','HORSESHOE']);
function rgBuildStrips(run){ run.strips=[0,1,2,3,4].map(c=>rgStrip(run,c)); run.stops=run.strips.map(s=>rgRi(s.length)); }
function rgGrid(run,stops){ return run.strips.map((s,c)=>[0,1,2].map(r=>s[(stops[c]+r)%s.length])); }

/* ---------- evaluation (243 ways, wilds on reels 2-4 substitute for every paying symbol) ---------- */
function rgSymMult(run,s){ let m=1; if(s==='SEVEN') m*=Math.pow(2,rgP(run,'seven')); if(s==='CHERRY') m*=1+2*rgP(run,'cherry'); if(s==='DIAMOND'||s==='CROWN') m*=Math.pow(1.7,rgP(run,'gems')); if(run.boss&&run.boss.id==='vault'&&['CHERRY','LEMON','PLUM','MELON'].includes(s)) m*=.5; return m; }
function rgEval(run,grid){ let total=0; const wins=[];
  for(const s of RG_PAYSYM){ let ways=1,L=0; const cells=[]; for(let c=0;c<5;c++){ const hit=[]; for(let r=0;r<3;r++){ const g=grid[c][r]; if(g===s||g==='WILD') hit.push(r); } if(!hit.length) break; ways*=hit.length; L++; cells.push(hit); }
    if(L>=3){ const pay=RG_PAY[s][L-3]*ways*rgSymMult(run,s)*RG_K.base; wins.push({sym:s,L,ways,pay,cells}); total+=pay; } }
  const n={}; for(const col of grid) for(const g of col) n[g]=(n[g]||0)+1; return {total,wins,n}; }
function rgTriggers(n){ const t=[]; if((n.SCATTER||0)>=3) t.push('free'); if((n.COIN||0)>=4) t.push('hold'); if((n.CHEST||0)>=3) t.push('chest'); if((n.DICE||0)>=3) t.push('trail'); if((n.CLOVER||0)>=3) t.push('wheel'); if((n.HORSESHOE||0)>=3) t.push('drop'); return t; }
/* the multiplier that every spin and every feature gets */
const rgFM=run=>(1+.25*rgP(run,'hiroller'));
const rgStreakM=run=>1+Math.min(.4,.08*rgP(run,'streak')*(run.streak||0))*(rgP(run,'streak')?1:0);

/* ---------- a run ---------- */
function rgNewRun(u){ const run={v:1,u,floor:0,bank:0,piggy:0,perks:{},tokens:{nudge:0,hold:0,mull:0},used:{net:0},phase:'play',stats:{spins:0,wins:0,best:0,feat:{free:0,hold:0,chest:0,trail:0,wheel:0,drop:0,gamble:0}},boss:null,drafts:[],log:[]};
  rgStartFloor(run); return run; }
function rgStartFloor(run,replay){ if(!replay) run.floor++; const cfg=rgFloorCfg(run.floor,run); run.cfg=cfg; run.boss=cfg.bossDef; run.spinsLeft=cfg.spins; run.quota=cfg.quota; run.score=1.5+2*rgP(run,"midas"); run.streak=0; run.dead=0; run.spinNo=0; run.glue=[]; run.fx=null;
  run.tokens={nudge:1+2*rgP(run,'nudge'),hold:1+rgP(run,'hold'),mull:rgP(run,'mull')}; run.phase='play'; rgBuildStrips(run); return run; }
function rgAdd(run,x){ run.score+=x; run.piggy+=x*.04*rgP(run,'piggy'); }

/* spin: held[c] keeps the reel where it is. Returns the grid BEFORE settling, so the UI can offer a nudge. */
function rgSpin(run,held){ run.spinNo++; run.stops=run.stops.map((s,c)=>held&&held[c]?s:rgRi(run.strips[c].length)); let grid=rgGrid(run,run.stops);
  for(const [c,r] of run.glue||[]) grid[c][r]='WILD'; run.glue=[];
  const fire=rgP(run,'fire'); if(fire&&run.spinNo%6===0){ for(let k=0;k<2;k++){ const c=1+rgRi(3), r=rgRi(3); grid[c][r]='WILD'; } }
  if(run.boss&&run.boss.id==='ice') for(let r=0;r<3;r++) if(grid[2][r]==='WILD') grid[2][r]='BAR';
  return grid; }
function rgNudgeTry(run,c,d){ const st=run.stops.slice(); st[c]=(st[c]+d+run.strips[c].length)%run.strips[c].length; return st; }
function rgNudgeBest(run,grid){ if(!(run.tokens.nudge>0)) return null; const base=rgEval(run,grid); const bt=rgTriggers(base.n).length; let best=null;
  for(let c=0;c<5;c++) for(const d of [-1,1]){ const st=rgNudgeTry(run,c,d), g=rgGrid(run,st); for(const [cc,rr] of run.glue||[]) g[cc][rr]='WILD'; const ev=rgEval(run,g), tr=rgTriggers(ev.n).length; const gain=ev.total-base.total+(tr>bt?9:0); if(gain>.5&&(!best||gain>best.gain)) best={c,d,gain,stops:st}; }
  return best; }
function rgNudgeApply(run,c,d){ run.tokens.nudge--; run.stops=rgNudgeTry(run,c,d); let grid=rgGrid(run,run.stops); for(const [cc,rr] of run.glue||[]) grid[cc][rr]='WILD'; return grid; }
/* settle the spin: score, streak, tokens, glue, boss rules. Returns what happened. */
function rgSettle(run,grid){ const ev=rgEval(run,grid), trig=rgTriggers(ev.n); let win=ev.total*rgFM(run)*rgStreakM(run); const out={ev,trig,win:0,free:false,tax:false,token:null};
  run.stats.spins++;
  if(win>0){ run.streak=(run.streak||0)+1; run.dead=0; out.win=win; rgAdd(run,win); run.stats.wins++; if(win>run.stats.best) run.stats.best=win; }
  else { run.streak=0; run.dead=(run.dead||0)+1; }
  if(rgP(run,'glue')) run.glue=[]; if(rgP(run,'glue')) for(let c=0;c<5;c++) for(let r=0;r<3;r++) if(grid[c][r]==='WILD') run.glue.push([c,r]);
  let cost=1; if(win<=0&&!trig.length&&run.tokens.mull>0){ run.tokens.mull--; cost=0; out.free=true; }
  if(run.boss&&run.boss.id==='tax'&&win<=0&&run.dead%3===0){ cost=2; out.tax=true; }
  run.spinsLeft=Math.max(0,run.spinsLeft-cost);
  if(win<=0&&!trig.length){ const r=RG_R(); if(r<.11){ run.tokens.nudge++; out.token='nudge'; } else if(r<.18){ run.tokens.hold++; out.token='hold'; } }
  return out; }

/* ---------- end of a floor ---------- */
function rgEndFloor(run){ const pass=run.score>=run.quota-1e-9; const o={pass,score:run.score,quota:run.quota,boss:!!run.boss};
  if(pass){ const gain=run.score-run.quota; o.surplus=gain; run.bank+=gain; const it=rgP(run,'interest'); if(it){ o.interest=run.bank*.06*it; run.bank+=o.interest; } if(run.boss){ o.bounty=run.quota*.25; run.bank+=o.bounty; } run.stats.floors=(run.stats.floors||0)+1; run.drafts=rgDraft(run); run.phase='draft'; o.bank=run.bank; }
  else if(rgP(run,'net')&&!run.used.net){ run.used.net=1; o.saved=true; rgStartFloor(run,true); }
  else { o.payout=rgPayout(run,false); run.phase='over'; }
  return o; }
const rgPayout=(run,cash)=>rgR2(cash?run.bank+run.piggy:run.bank*RG_CONSOL+run.piggy);
function rgDraft(run){ const pool=RG_PERKS.filter(p=>rgP(run,p.id)<p.max), out=[]; const bossRound=run.boss;
  while(out.length<3&&pool.length){ const p=rgWPick(pool,p=>(p.r===0?60:p.r===1?30:10)*(bossRound&&p.r>=1?2.2:1)); out.push(p.id); pool.splice(pool.indexOf(p),1); } return out; }
function rgTake(run,id){ run.perks[id]=(run.perks[id]||0)+1; run.drafts=[]; }

/* ---------- features ---------- */
const rgCoinVal=run=>{ const e=rgWPick([{v:1,w:30},{v:2,w:26},{v:3,w:16},{v:5,w:12},{v:8,w:6},{v:12,w:4},{jp:'mini',w:3.2},{jp:'minor',w:1},{jp:'major',w:.22}],x=>x.w);
  const jm=rgP(run,'seed')?2:1, m=rgFM(run)*(run.boss&&run.boss.id==='drag'?.75:1)*RG_K.coin; return e.jp?{jp:e.jp,v:RG_JP[e.jp]*jm*m}:{v:e.v*m}; };
/* HOLD & SPIN: coins lock, 3 respins that reset when a new coin lands, a full grid pays the GRAND */
function rgHoldPlan(run,grid){ const cells=Array(15).fill(null); for(let c=0;c<5;c++) for(let r=0;r<3;r++) if(grid[c][r]==='COIN') cells[c*3+r]=rgCoinVal(run);
  const start=cells.map(x=>x&&{...x}); let left=3; const frames=[]; const p=.12+.03*rgP(run,'magnet');
  while(left>0&&cells.some(x=>!x)){ const nw=[]; cells.forEach((x,i)=>{ if(!x&&RG_R()<p){ const cv=rgCoinVal(run); cells[i]=cv; nw.push({i,coin:cv}); } }); left=nw.length?3:left-1; frames.push({nw,left}); }
  const full=cells.every(x=>x); let total=cells.reduce((a,x)=>a+(x?x.v:0),0); let grand=0; if(full){ grand=RG_JP.grand*(rgP(run,'seed')?2:1)*rgFM(run)*(run.boss&&run.boss.id==='drag'?.75:1)*RG_K.coin; total+=grand; }
  return {start,frames,cells,full,grand,total}; }
/* FREE SPINS: sticky wilds, the multiplier climbs with every winning spin */
function rgFreePlan(run,n0){ let n=n0||8, mult=1; const sticky=new Set(), spins=[]; let total=0, guard=0; const fm=rgFM(run)*(run.boss&&run.boss.id==='drag'?.75:1)*RG_K.free;
  while(n>0&&guard++<40){ n--; const stops=run.strips.map(s=>rgRi(s.length)); let g=rgGrid(run,stops); if(sticky.size<5&&RG_R()<.35){ sticky.add((1+rgRi(3))*3+rgRi(3)); }
    for(const i of sticky){ g[Math.floor(i/3)][i%3]='WILD'; } const ev=rgEval(run,g); const pay=ev.total*mult*fm; let re=0; if((ev.n.SCATTER||0)>=3){ re=4; n+=4; }
    spins.push({grid:g.map(c=>c.slice()),ev,mult,pay,left:n,re,sticky:[...sticky]}); total+=pay; if(ev.total>0) mult=Math.min(15,mult+(rgP(run,'streak')?2:1)); }
  return {spins,total}; }
/* TREASURE PICK: 12 chests; prizes, multipliers and extra picks */
function rgChestPlan(run){ const m=rgFM(run)*(run.boss&&run.boss.id==='drag'?.75:1)*RG_K.chest; const pool=[]; [2,2,3,3,4,5,6,8,12,20].forEach(v=>pool.push({t:'cash',v:v*m})); pool.push({t:'x2'}); pool.push({t:'pick'}); const chests=rgShuf(pool); return {chests,picks:3+rgP(run,'chestk')}; }
/* TRAIL: roll the dice around the board */
function rgTrailBoard(run){ const m=rgFM(run)*(run.boss&&run.boss.id==='drag'?.75:1)*RG_K.trail; const sq=[]; const a=[{t:'cash',v:1},{t:'cash',v:2},{t:'cash',v:2},{t:'roll'},{t:'cash',v:3},{t:'cash',v:4},{t:'x2'},{t:'cash',v:3},{t:'roll'},{t:'cash',v:5},{t:'cash',v:6},{t:'cash',v:8},{t:'x2'},{t:'cash',v:10}];
  a.forEach(x=>sq.push(x.v?{...x,v:x.v*m}:x)); sq.push({t:'end',v:40*m}); return {sq,rolls:4+2*rgP(run,'dicel')}; }
/* LUCKY WHEEL */
function rgWheelSegs(run){ const m=rgFM(run)*(run.boss&&run.boss.id==='drag'?.75:1)*RG_K.wheel*(1+.18*rgP(run,'clover')); const s=[{v:2,w:20},{v:3,w:17},{v:5,w:14},{v:8,w:11},{v:12,w:8},{v:20,w:6},{v:35,w:3.5},{v:60,w:2},{v:120,w:1},{spins:3,w:10},{tok:1,w:7},{v:400,w:.3}]; return s.map(x=>x.v?{...x,v:x.v*m}:x); }
const rgWheelPick=(run,segs)=>{ const i=segs.indexOf(rgWPick(segs,x=>x.w)); return i; };
/* LUCKY DROP (plinko): balls fall through 8 rows of pegs */
const RG_DROPM=[60,8,3,1.2,.6,1.2,3,8,60];
function rgDropPlan(run){ const m=rgFM(run)*(run.boss&&run.boss.id==='drag'?.75:1)*RG_K.plinko; const balls=[]; const n=3+rgP(run,'shoe'); for(let b=0;b<n;b++){ const path=Array.from({length:8},()=>RG_R()<.5?1:0); const k=path.reduce((a,x)=>a+x,0); balls.push({path,slot:k,pay:RG_DROPM[k]*1.5*m}); } return {balls,mult:RG_DROPM}; }
/* GAMBLE ladder: pick red or black, up to 3 doubles */
const rgGambleP=run=>Math.min(.7,.52+.08*rgP(run,'gamble'));
function rgGambleStep(run){ return RG_R()<rgGambleP(run); }

const RGK={rng:f=>{ RG_R=f||Math.random; },K:RG_K,PERKS:RG_PERKS,BOSSES:RG_BOSSES,PAY:RG_PAY,newRun:rgNewRun,startFloor:rgStartFloor,spin:rgSpin,settle:rgSettle,nudgeBest:rgNudgeBest,nudgeApply:rgNudgeApply,endFloor:rgEndFloor,payout:rgPayout,take:rgTake,holdPlan:rgHoldPlan,freePlan:rgFreePlan,chestPlan:rgChestPlan,trailBoard:rgTrailBoard,wheelSegs:rgWheelSegs,wheelPick:rgWheelPick,dropPlan:rgDropPlan,gambleStep:rgGambleStep,gambleP:rgGambleP,add:rgAdd,eval:rgEval,floorCfg:rgFloorCfg,BUYIN:RG_BUYIN,CONSOL:RG_CONSOL};
if(typeof window!=='undefined') window.RGK=RGK;
