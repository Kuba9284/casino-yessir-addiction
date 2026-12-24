// Economy and safety checks for the claw machine rules
const C=require('../claw_core.js');
let seed=12345; const rng=()=>((seed=(seed*1103515245+12345)%2147483648)/2147483648);
function play(N,err,pick){ const pile=[]; C.cwFill(rng,pile,C.CW_PILE); let paid=0,won=0,wins=0,nudge=0,miss=0; let m=0;
  for(let i=0;i<N;i++){ paid+=1; const strong=m===C.CW_STEPS-1; m=(m+1)%C.CW_STEPS;
    const t=pick(pile,strong); const a=rng()*6.283, e=err*Math.sqrt(rng()); const x=t.x+Math.cos(a)*e, z=t.z+Math.sin(a)*e;
    const o=C.cwGrab(rng,pile,x,z,strong);
    if(o.type==='miss'){ miss++; }
    else { const p=pile.find(q=>q.id===o.id); let got=false;
      if(o.type==='nudge'){ nudge++; got=C.cwLand(p,p.x+o.dx,p.z+o.dz); }
      else if(!o.slip) got=true;
      else { const H=C.CW_HOME, f=o.slip.phase==='travel'?o.slip.t:0; got=C.cwLand(p,p.x+(H.x-p.x)*f,p.z+(H.z-p.z)*f); }
      if(got){ won+=C.cwPrizeMult(rng,p.k); wins++; pile.splice(pile.indexOf(p),1); } C.cwSettle(pile); }
    if(pile.length<C.CW_REFILL) C.cwFill(rng,pile,C.CW_PILE); }
  return {rtp:(100*won/paid).toFixed(1)+'%',winRate:(100*wins/N).toFixed(1)+'%',nudge,miss}; }
const top=pile=>[...pile].sort((a,b)=>b.y-a.y);
const bestCommon=pile=>top(pile).find(p=>C.CW_KINDS[p.k].x<=2)||pile[0];
const bestValue=(pile,strong)=>[...pile].sort((a,b)=>(C.CW_KINDS[b.k].x-C.CW_KINDS[a.k].x)||(b.y-a.y))[0];
const greedy=(pile,strong)=>strong?bestValue(pile):bestCommon(pile);
const nearChute=pile=>[...pile].sort((a,b)=>Math.hypot(a.x+.56,a.z+.56)-Math.hypot(b.x+.56,b.z+.56))[0];
for(const [n,e] of [['perfect',0],['good',.04],['average',.09],['sloppy',.18]])
  for(const [s,f] of [['commons',bestCommon],['greedy',greedy],['nearChute',nearChute],['richest',bestValue]]) console.log(n.padEnd(8),s.padEnd(10),JSON.stringify(play(200000,e,f)));
// tampered save
const bad=C.cwSane({d:99,plays:-5,best:1e30,m:[99,'x'],col:{__proto__:5,golden:1e12,fake:3},pile:Array.from({length:500},()=>({k:'golden',x:-.9,z:-.9,y:99})).concat([{k:'constructor',x:0,z:0}]),pend:{k:'golden',d:9,mult:1e9}});
console.log('sane',JSON.stringify(bad));
