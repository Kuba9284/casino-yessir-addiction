// Headless bot: plays Rogue Run with the real core rules to measure the return to player.
const fs=require('fs'); const src=fs.readFileSync('/home/claude/rogue_core.js','utf8');
const RGK=new Function(src+';return RGK;')();
function mulberry(a){ return ()=>{ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
const PRI=['time','rent','interest','hiroller','streak','wild','magnet','mull','piggy','seven','gems','sharp','net','fire','glue','cherry','nudge','hold','seed','scatter','chestk','dicel','clover','shoe','gamble','midas'];
function feature(run,kind,grid,st){ const K=RGK; st[kind]=(st[kind]||0)+1; let t=0;
  if(kind==='hold') t=K.holdPlan(run,grid).total;
  else if(kind==='free') t=K.freePlan(run,8).total;
  else if(kind==='chest'){ const p=K.chestPlan(run); let picks=p.picks,mult=1,i=0; const pool=p.chests.slice(); while(picks-->0&&i<pool.length){ const c=pool[i++]; if(c.t==='cash') t+=c.v*mult; else if(c.t==='x2') mult*=2; else if(c.t==='pick') picks+=1; } }
  else if(kind==='trail'){ const b=K.trailBoard(run); let pos=0,rolls=b.rolls,mult=1; while(rolls-->0){ pos+=1+Math.floor(Math.random()*6); if(pos>=b.sq.length-1){ t+=b.sq[b.sq.length-1].v*mult; break; } const q=b.sq[pos]; if(q.t==='cash') t+=q.v*mult; else if(q.t==='x2') mult*=2; else if(q.t==='roll') rolls++; } }
  else if(kind==='wheel'){ const s=K.wheelSegs(run), i=K.wheelPick(run,s), x=s[i]; if(x.v) t=x.v; else if(x.spins) run.spinsLeft+=x.spins; else { run.tokens.nudge++; run.tokens.hold++; } }
  else if(kind==='drop'){ t=K.dropPlan(run).balls.reduce((a,b)=>a+b.pay,0); }
  K.add(run,t); st[kind+'$']=(st[kind+'$']||0)+t; }
function playRun(cashAt,st){ const K=RGK; const run=K.newRun(1); let floors=0;
  while(true){ while(run.spinsLeft>0){ let g=K.spin(run); const nb=K.nudgeBest(run,g); if(nb){ g=K.nudgeApply(run,nb.c,nb.d); }
      const before=run.score; const o=K.settle(run,g); st.spinWin=(st.spinWin||0)+o.win; st.spins=(st.spins||0)+1; for(const t of o.trig) feature(run,t,g,st); }
    const e=K.endFloor(run); if(e.saved) continue; if(e.pass){ floors++; if(floors>=cashAt) return {pay:K.payout(run,true),floors}; const pick=run.drafts.slice().sort((a,b)=>PRI.indexOf(a)-PRI.indexOf(b))[0]; K.take(run,pick); K.startFloor(run); } else return {pay:e.payout,floors,evicted:1}; } }
const N=+process.argv[2]||4000; K=RGK.K; for(const a of process.argv.slice(3)){ const [k,v]=a.split('='); RGK.K[k]=+v; }
for(const cashAt of [1,2,3,4,5,6,8,12]){ RGK.rng(mulberry(7+cashAt)); const st={}; let tot=0,ev=0,fl=0,pays=[]; for(let i=0;i<N;i++){ const r=playRun(cashAt,st); tot+=r.pay; ev+=r.evicted||0; fl+=r.floors; pays.push(r.pay); }
  pays.sort((a,b)=>a-b); console.log(`cash after ${String(cashAt).padStart(2)} floors: RTP ${(tot/N/RGK.BUYIN*100).toFixed(1)}%  evicted ${(ev/N*100).toFixed(0)}%  avg floors ${(fl/N).toFixed(2)}  median ${pays[N>>1].toFixed(1)}u  p99 ${pays[Math.floor(N*.99)].toFixed(0)}u`); if(cashAt===1||cashAt===4){ const sp=st.spins; console.log('   base win/spin '+(st.spinWin/sp).toFixed(3)+'u; per spin feature $: '+['free','hold','chest','trail','wheel','drop'].map(k=>k+' '+((st[k+'$']||0)/sp).toFixed(3)+' (hit '+(((st[k]||0)/sp)*100).toFixed(2)+'%)').join(', ')); } }
{ RGK.rng(mulberry(99)); const d={}; for(let i=0;i<N;i++){ const r=playRun(99,{}); d[r.floors]=(d[r.floors]||0)+1; } console.log('floors cleared when pushing on:',Object.entries(d).map(([k,v])=>k+': '+(v/N*100).toFixed(1)+'%').join('  ')); }
