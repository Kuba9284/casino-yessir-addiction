/* ============================== CLAW MACHINE: cabinet, art, animation ============================== */
const cw={active:false,built:false,busy:false,phase:'idle',u:null,pile:[],g:cwGantry(),hub:1.55,open:.55,held:null,off:0,yaw:0,yawT:0,zoom:1,zoomT:1,fx:0,fxT:0,
  input:{x:0,z:0},keys:{},tw:[],parts:[],raf:0,last:0,t:0,time:0,taps:[],sprites:{},view:0,W:0,H:0,dpr:1,cam:null,drag:null,motorT:0,beep:0,drop:null};
const CW_REST=1.28, CW_RAIL=1.68, CW_TOP=1.76, CW_CLAW=.32, CW_AIMTIME=20;
const CW_RAR={common:['Common','#cfd8e6'],uncommon:['Uncommon','#6fe39a'],rare:['Rare','#6fb8ff'],mystery:['Mystery','#ff8fd0'],legendary:['Legendary','#ffd35a']};
const cwC=n=>clC(n), cwCost=()=>CW_COINS[cw.u.d];
const cwT=s=>typeof trx==='function'?trx(s):s;
const cwEase={io:k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2, o:k=>1-Math.pow(1-k,3), i:k=>k*k*k, l:k=>k, back:k=>1+2.7*Math.pow(k-1,3)+1.7*Math.pow(k-1,2)};
/* all timing runs inside the frame loop, so pausing the game pauses the machine */
const cwTw=(ms,fn,ease)=>new Promise(res=>cw.tw.push({t:0,ms:Math.max(1,ms),fn,ease:ease||cwEase.io,res}));
const cwWait=ms=>cwTw(ms,()=>{},cwEase.l);

/* ---------- sound ---------- */
const cwSnd={
  motor(){ Snd.tone(96+Math.random()*10,.09,'sawtooth',.035); Snd.tone(192,.05,'square',.012); },
  drop(){ Snd.tone(520,1.0,'sine',.07,0,.35); Snd.nb(.9,.05,1400,.8,0); },
  clank(){ Snd.tone(1100,.05,'square',.07); Snd.tone(760,.1,'triangle',.09,.03); Snd.nb(.06,.2,3200,2,0); },
  lift(){ Snd.tone(240,1.1,'triangle',.05,0,2); },
  thud(v){ Snd.tone(90,.18,'sine',.3*v); Snd.nb(.07,.22*v,500,1,0,'lowpass'); },
  slip(){ Snd.tone(620,.45,'sawtooth',.06,0,.35); Snd.tone(300,.3,'square',.03,.18,.5); },
  tink(){ Snd.tone(2300,.08,'sine',.08); Snd.tone(3100,.05,'sine',.05,.02); },
  jingle(){ [523,659,784,1047,784,1047].forEach((f,i)=>Snd.tone(f,.16,'triangle',.07,i*.08)); },
  refill(i){ Snd.tone(300+i*28,.1,'triangle',.05); }
};

/* ---------- plush art (drawn once per kind, then reused) ---------- */
function cwRound(x,X,Y,w,h,r){ x.beginPath(); x.moveTo(X+r,Y); x.arcTo(X+w,Y,X+w,Y+h,r); x.arcTo(X+w,Y+h,X,Y+h,r); x.arcTo(X,Y+h,X,Y,r); x.arcTo(X,Y,X+w,Y,r); x.closePath(); }
function cwStar(x,cx,cy,r,col){ if(!(r>0)) return; x.fillStyle=col; x.beginPath(); for(let i=0;i<8;i++){ const a=i*.7854, d=i%2?r*.34:r; i?x.lineTo(cx+Math.cos(a)*d,cy+Math.sin(a)*d):x.moveTo(cx+d,cy); } x.closePath(); x.fill(); }
const cwShade=(hex,f)=>{ const n=parseInt(hex.slice(1),16); let r=n>>16, g=n>>8&255, b=n&255; const m=v=>Math.round(f>0?v+(255-v)*f:v*(1+f)); return `rgb(${m(r)},${m(g)},${m(b)})`; };
/* a soft blob of plush: shaded fill, then short fibres around the edge */
function cwBlob(x,cx,cy,rx,ry,col,rot){ rot=rot||0; const g=x.createRadialGradient(cx-rx*.35,cy-ry*.45,4,cx,cy,Math.max(rx,ry)*1.12); g.addColorStop(0,cwShade(col,.35)); g.addColorStop(.55,col); g.addColorStop(1,cwShade(col,-.34));
  x.fillStyle=g; x.beginPath(); x.ellipse(cx,cy,rx,ry,rot,0,7); x.fill(); x.strokeStyle=cwShade(col,-.08); x.lineWidth=2; const n=Math.round((rx+ry)/3.2), c=Math.cos(rot), s=Math.sin(rot);
  for(let i=0;i<n;i++){ const a=i/n*6.283, px=Math.cos(a)*rx, py=Math.sin(a)*ry, X=cx+px*c-py*s, Y=cy+px*s+py*c, o=4+((i*7)%5); x.beginPath(); x.moveTo(X,Y); x.lineTo(X+(X-cx)/rx*o*.8+((i%3)-1)*2,Y+(Y-cy)/ry*o*.8); x.stroke(); } }
function cwEar(x,dir,col){ const X=160+dir*66; x.fillStyle=cwShade(col,-.1); x.beginPath(); x.moveTo(X-dir*40,70); x.quadraticCurveTo(X+dir*8,14,X+dir*22,24); x.quadraticCurveTo(X+dir*36,60,X+dir*24,112); x.closePath(); x.fill();
  x.fillStyle='#ffb3c4'; x.beginPath(); x.moveTo(X-dir*18,68); x.quadraticCurveTo(X+dir*8,34,X+dir*16,40); x.quadraticCurveTo(X+dir*22,62,X+dir*16,90); x.closePath(); x.fill(); }
function cwEye(x,cx,cy,col,blink){ if(blink){ x.strokeStyle='#241409'; x.lineWidth=5; x.lineCap='round'; x.beginPath(); x.arc(cx,cy-6,17,.35,2.8); x.stroke(); return; }
  x.fillStyle='#fff'; x.beginPath(); x.ellipse(cx,cy,20,23,0,0,7); x.fill(); x.fillStyle=col; x.beginPath(); x.ellipse(cx,cy+2,16,19,0,0,7); x.fill(); x.fillStyle='#0c0704'; x.beginPath(); x.ellipse(cx,cy+3,9,13,0,0,7); x.fill();
  x.fillStyle='#fff'; x.beginPath(); x.arc(cx-6,cy-7,6,0,7); x.arc(cx+6,cy+9,2.8,0,7); x.fill(); }
function cwPattern(x,K){ x.save(); x.lineCap='round';
  if(K.p==='stripes'){ x.strokeStyle=K.b; x.lineWidth=11; for(const [a,b,c,d] of [[160,56,160,88],[133,60,140,86],[187,60,180,86],[68,140,96,142],[72,166,96,160],[252,140,224,142],[248,166,224,160],[84,246,112,252],[236,246,208,252],[90,276,116,276],[230,276,204,276]]){ x.beginPath(); x.moveTo(a,b); x.lineTo(c,d); x.stroke(); } }
  if(K.p==='patch'){ cwBlob(x,112,98,40,34,K.b,-.4); cwBlob(x,212,256,32,38,K.b,.3); }
  if(K.p==='calico'){ cwBlob(x,110,96,42,36,K.b,-.3); cwBlob(x,214,108,34,30,'#3a2a24',.4); cwBlob(x,104,262,28,34,'#3a2a24'); cwBlob(x,214,240,30,28,K.b); }
  if(K.p==='tux'){ cwBlob(x,160,264,46,60,K.b); cwBlob(x,160,170,46,34,K.b); x.fillStyle=K.b; x.beginPath(); x.moveTo(148,70); x.lineTo(160,120); x.lineTo(172,70); x.closePath(); x.fill(); }
  if(K.p==='fluff'){ for(const [a,b,r] of [[82,160,24],[238,160,24],[132,212,26],[188,212,26],[160,224,28]]) cwBlob(x,a,b,r,r*.8,K.a); }
  if(K.p==='racing'){ x.fillStyle='#fff'; cwRound(x,142,56,36,44,10); x.fill(); cwRound(x,140,214,40,100,14); x.fill(); x.fillStyle='#1a1a1a'; for(let i=0;i<4;i++) for(let j=0;j<2;j++) if((i+j)%2) x.fillRect(140+j*20,228+i*18,20,18); }
  x.restore(); }
function cwAccessory(x,K){ const a=K.acc; if(!a) return; x.save(); x.lineJoin='round'; x.lineCap='round';
  if(a==='crown'){ x.fillStyle='#ffd35a'; x.strokeStyle='#8a5b07'; x.lineWidth=4; x.beginPath(); [[118,62],[112,18],[138,40],[160,6],[182,40],[208,18],[202,62]].forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])); x.closePath(); x.fill(); x.stroke(); x.fillStyle='#e5396b'; x.beginPath(); x.arc(160,46,8,0,7); x.fill(); }
  if(a==='cap'){ cwBlob(x,160,58,70,30,'#4a63c8'); x.fillStyle='#2f418f'; cwRound(x,92,64,136,16,8); x.fill(); cwBlob(x,230,44,15,15,'#f4f4ff'); }
  if(a==='sailor'){ x.fillStyle='#fdfdff'; x.strokeStyle='#22408f'; x.lineWidth=5; x.beginPath(); x.ellipse(160,48,56,26,0,0,7); x.fill(); x.stroke(); x.fillStyle='#22408f'; cwRound(x,108,58,104,13,6); x.fill(); }
  if(a==='bow'){ x.fillStyle='#d8243f'; x.strokeStyle='#7c0d1f'; x.lineWidth=3; for(const d of [-1,1]){ x.beginPath(); x.moveTo(160,208); x.lineTo(160+d*44,188); x.lineTo(160+d*44,230); x.closePath(); x.fill(); x.stroke(); } x.beginPath(); x.arc(160,209,11,0,7); x.fill(); x.stroke(); }
  if(a==='flower'){ for(let i=0;i<5;i++){ const t=i*1.257; x.fillStyle='#ff7fb8'; x.beginPath(); x.arc(94+Math.cos(t)*17,66+Math.sin(t)*17,13,0,7); x.fill(); } x.fillStyle='#ffe27a'; x.beginPath(); x.arc(94,66,11,0,7); x.fill(); }
  if(a==='glasses'){ x.strokeStyle='#2b2016'; x.lineWidth=6; for(const d of [-1,1]){ x.beginPath(); x.arc(160+d*39,128,31,0,7); x.stroke(); x.fillStyle='rgba(190,230,255,.18)'; x.fill(); } x.beginPath(); x.moveTo(152,124); x.quadraticCurveTo(160,116,168,124); x.stroke(); }
  if(a==='wig'){ for(const [a1,b,r] of [[108,66,26],[138,48,28],[174,46,30],[208,62,27],[72,108,23],[248,108,23],[70,146,20],[250,146,20]]) cwBlob(x,a1,b,r,r,'#f1eef8'); }
  if(a==='goggles'){ x.strokeStyle='#222'; x.lineWidth=10; x.beginPath(); x.moveTo(78,88); x.quadraticCurveTo(160,56,242,88); x.stroke(); for(const d of [-1,1]){ x.fillStyle='#8fe9ff'; x.strokeStyle='#e9c257'; x.lineWidth=6; x.beginPath(); x.ellipse(160+d*32,72,23,18,0,0,7); x.fill(); x.stroke(); } }
  if(a==='bell'){ x.strokeStyle='#c81f36'; x.lineWidth=13; x.beginPath(); x.moveTo(104,200); x.quadraticCurveTo(160,226,216,200); x.stroke(); x.fillStyle='#ffd95e'; x.strokeStyle='#7a5200'; x.lineWidth=3; x.beginPath(); x.arc(160,232,19,0,7); x.fill(); x.stroke(); x.fillStyle='#7a5200'; x.fillRect(150,234,20,4); x.beginPath(); x.arc(160,242,4,0,7); x.fill(); }
  x.restore(); }
function cwTag(x,text,col){ x.save(); x.translate(248,262); x.rotate(.18); x.strokeStyle='#d9c9a0'; x.lineWidth=3; x.beginPath(); x.moveTo(-34,-30); x.quadraticCurveTo(-6,-34,0,-16); x.stroke();
  x.fillStyle=col; x.strokeStyle='rgba(0,0,0,.45)'; x.lineWidth=3; cwRound(x,-30,-17,66,36,8); x.fill(); x.stroke(); x.fillStyle='#161018'; x.font='900 27px "Barlow Condensed","Roboto Condensed",sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText(text,4,2); x.restore(); }
function cwCapsuleArt(x,K){ const g=(c)=>{ const r=x.createRadialGradient(118,160,8,160,215,128); r.addColorStop(0,cwShade(c,.6)); r.addColorStop(.6,c); r.addColorStop(1,cwShade(c,-.4)); return r; };
  x.fillStyle=g(K.a); x.beginPath(); x.arc(160,215,120,Math.PI,0); x.closePath(); x.fill(); x.fillStyle=g(K.b); x.beginPath(); x.arc(160,215,120,0,Math.PI); x.closePath(); x.fill();
  x.fillStyle='#e9edf8'; x.fillRect(40,207,240,16); x.strokeStyle='rgba(30,20,60,.45)'; x.lineWidth=4; x.beginPath(); x.arc(160,215,120,0,7); x.stroke(); x.fillStyle='rgba(255,255,255,.55)'; x.beginPath(); x.ellipse(112,154,30,18,-.7,0,7); x.fill();
  x.fillStyle='#fff'; x.strokeStyle='#3b1152'; x.lineWidth=12; x.font='900 138px "Barlow Condensed","Roboto Condensed",sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.strokeText('?',160,222); x.fillText('?',160,222); }
function cwSprite(k,blink){ const key=k+(blink?'*':''); if(cw.sprites[key]) return cw.sprites[key];
  const K=CW_KINDS[k], c=document.createElement('canvas'); c.width=320; c.height=350; const x=c.getContext('2d');
  if(k==='capsule'){ cwCapsuleArt(x,K); return cw.sprites[key]=c; }
  const fur=K.a, paw=K.p==='tux'?K.b:K.a;
  /* tail */
  x.lineCap='round'; for(const [w,col] of [[40,cwShade(fur,-.3)],[31,K.p==='stripes'?K.b:fur]]){ x.strokeStyle=col; x.lineWidth=w; x.beginPath(); x.moveTo(214,306); x.bezierCurveTo(292,316,296,250,264,226); x.stroke(); }
  cwEar(x,-1,fur); cwEar(x,1,fur);
  cwBlob(x,160,252,78,72,fur);                                   /* body */
  cwBlob(x,104,306,36,27,fur,-.2); cwBlob(x,216,306,36,27,fur,.2);  /* hind feet */
  cwBlob(x,160,132,98,84,fur);                                   /* head */
  cwPattern(x,K);
  if(k!=='golden'){ cwBlob(x,132,304,25,31,paw); }
  cwBlob(x,188,304,25,31,paw);
  if(k==='golden'){ cwBlob(x,82,196,24,48,fur,.5); cwBlob(x,66,158,29,27,fur); x.fillStyle='#ffb3c4'; x.beginPath(); x.arc(66,164,11,0,7); x.fill(); x.fillStyle='#fff1b0'; x.strokeStyle='#8a5b07'; x.lineWidth=5; x.beginPath(); x.ellipse(132,282,30,40,-.15,0,7); x.fill(); x.stroke(); x.fillStyle='#8a5b07'; x.font='900 34px serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText('$',132,283); }
  x.strokeStyle=cwShade(paw,-.45); x.lineWidth=3; for(const px of [132,188]) if(!(k==='golden'&&px===132)) for(const d of [-9,0,9]){ x.beginPath(); x.moveTo(px+d,322); x.lineTo(px+d,332); x.stroke(); }
  /* face */
  x.fillStyle='rgba(255,250,240,.92)'; x.beginPath(); x.ellipse(160,172,42,28,0,0,7); x.fill();
  cwEye(x,121,128,K.e,blink); cwEye(x,199,128,K.e,blink);
  x.fillStyle='rgba(255,110,140,.34)'; x.beginPath(); x.ellipse(92,166,17,10,0,0,7); x.ellipse(228,166,17,10,0,0,7); x.fill();
  x.fillStyle='#e96a86'; x.beginPath(); x.moveTo(149,160); x.quadraticCurveTo(160,155,171,160); x.quadraticCurveTo(166,172,160,173); x.quadraticCurveTo(154,172,149,160); x.fill();
  x.strokeStyle='#5a3326'; x.lineWidth=3.5; x.beginPath(); x.moveTo(160,173); x.lineTo(160,182); x.moveTo(160,182); x.quadraticCurveTo(150,194,139,184); x.moveTo(160,182); x.quadraticCurveTo(170,194,181,184); x.stroke();
  x.strokeStyle='rgba(255,255,255,.85)'; x.lineWidth=2.6; for(const d of [-1,1]) for(const [y0,y1] of [[166,152],[174,174],[182,194]]){ x.beginPath(); x.moveTo(160+d*40,y0); x.quadraticCurveTo(160+d*80,y0-4,160+d*116,y1); x.stroke(); }
  /* stitched seam: it is a plush toy */
  x.setLineDash([6,7]); x.strokeStyle='rgba(60,30,20,.28)'; x.lineWidth=2.5; x.beginPath(); x.moveTo(160,212); x.quadraticCurveTo(164,246,160,280); x.stroke(); x.setLineDash([]);
  cwAccessory(x,K);
  const col={common:'#e8eef8',uncommon:'#8ff0b0',rare:'#8fc8ff',legendary:'#ffd95e'}[K.r]; cwTag(x,'×'+K.x,col);
  return cw.sprites[key]=c; }

function cwRot(x,y,z){ const c=cw.cam, dx=x, dy=y-.72, dz=z, X=dx*c.cy-dz*c.sy, Z=dx*c.sy+dz*c.cy; return [X, dy*c.cp+Z*c.sp, 5.4+Z*c.cp-dy*c.sp]; }
function cwP(x,y,z){ const c=cw.cam, r=cwRot(x,y,z), s=c.F/r[2]; return {x:c.ox+r[0]*s,y:c.oy-r[1]*s,s,d:r[2]}; }
function cwCamera(){ const c=cw.cam={cy:Math.cos(cw.yaw),sy:Math.sin(cw.yaw),cp:Math.cos(.47),sp:Math.sin(.47),F:1,ox:0,oy:0};
  let a=1e9,b=-1e9,d=1e9,e=-1e9; for(const x of [-1.04,1.04]) for(const y of [-.14,CW_TOP]) for(const z of [-1.04,1.04]){ const p=cwP(x,y,z); a=Math.min(a,p.x); b=Math.max(b,p.x); d=Math.min(d,p.y); e=Math.max(e,p.y); }
  const H=cw.H-34; /* the message bar sits in the bottom strip */ c.F=Math.min((cw.W-8)/(b-a),(H-6)/(e-d)); c.ox=cw.W/2-(a+b)/2*c.F; c.oy=H/2-(d+e)/2*c.F;
  if(cw.zoom>1.001){ const p=cwP(cw.fx,.55,cw.fz||0), k=cw.zoom, w=(cw.zoom-1)*3.2; c.F*=k; const q=cwP(cw.fx,.55,cw.fz||0); c.ox+=p.x-q.x+(cw.W/2-p.x)*Math.min(.6,w); c.oy+=p.y-q.y+(cw.H*.55-p.y)*Math.min(.6,w); } }

/* ---------- drawing ---------- */
const cwPoly=(x,pts,fill,stroke,lw)=>{ x.beginPath(); pts.forEach((p,i)=>{ const q=cwP(p[0],p[1],p[2]); i?x.lineTo(q.x,q.y):x.moveTo(q.x,q.y); }); x.closePath(); if(fill){ x.fillStyle=fill; x.fill(); } if(stroke){ x.strokeStyle=stroke; x.lineWidth=lw||1; x.stroke(); } };
const cwLine=(x,pts,col,lw)=>{ x.beginPath(); pts.forEach((p,i)=>{ const q=cwP(p[0],p[1],p[2]); i?x.lineTo(q.x,q.y):x.moveTo(q.x,q.y); }); x.strokeStyle=col; x.lineWidth=lw; x.stroke(); };
function cwDrawRoom(x){ const t=cw.time, B=1.04;
  /* back wall with a moving light show */
  const tl=cwP(0,CW_TOP,B), bl=cwP(0,0,B); let g=x.createLinearGradient(0,tl.y,0,bl.y); g.addColorStop(0,'#1b0f4a'); g.addColorStop(.55,'#43146a'); g.addColorStop(1,'#8a2470');
  cwPoly(x,[[-B,0,B],[B,0,B],[B,CW_TOP,B],[-B,CW_TOP,B]],g);
  x.save(); x.beginPath(); [[-B,0,B],[B,0,B],[B,CW_TOP,B],[-B,CW_TOP,B]].forEach((p,i)=>{ const q=cwP(...p); i?x.lineTo(q.x,q.y):x.moveTo(q.x,q.y); }); x.clip();
  const hub=cwP(0,.9,B); for(let i=0;i<14;i++){ const a=t*.12+i*6.283/14; x.beginPath(); x.moveTo(hub.x,hub.y); x.lineTo(hub.x+Math.cos(a)*900,hub.y+Math.sin(a)*900); x.lineTo(hub.x+Math.cos(a+.17)*900,hub.y+Math.sin(a+.17)*900); x.closePath(); x.fillStyle='rgba(255,190,240,.07)'; x.fill(); }
  for(let i=0;i<34;i++){ const q=cwP(((i*.618)%1)*2-1,.12+((i*.377)%1)*1.5,B-.001), tw=.35+.65*Math.abs(Math.sin(t*1.7+i*2.3)); cwStar(x,q.x,q.y,q.s*.028*tw+1,`rgba(255,${200+(i%3)*25},${120+(i%4)*40},${tw*.8})`); }
  x.restore();
  /* side walls: mirrors */
  for(const sx of [-B,B]){ const facing=sx<0?cw.yaw>-.02:cw.yaw<.02; if(!facing&&Math.abs(cw.yaw)>.12) continue; cwPoly(x,[[sx,0,-B],[sx,0,B],[sx,CW_TOP,B],[sx,CW_TOP,-B]],'rgba(120,160,255,.13)','rgba(190,220,255,.35)',1.4);
    cwLine(x,[[sx,.15,-.5],[sx,1.6,.35]],'rgba(255,255,255,.11)',10); cwLine(x,[[sx,.15,-.2],[sx,1.6,.65]],'rgba(255,255,255,.07)',4); }
  /* floor */
  const f0=cwP(0,0,B), f1=cwP(0,0,-B); g=x.createLinearGradient(0,f0.y,0,f1.y); g.addColorStop(0,'#3b0f4c'); g.addColorStop(1,'#a93577'); cwPoly(x,[[-B,0,-B],[B,0,-B],[B,0,B],[-B,0,B]],g,'rgba(255,190,230,.5)',1.5);
  for(let i=-4;i<=4;i++){ cwLine(x,[[i*.23,0,-B],[i*.23,0,B]],'rgba(255,200,235,.09)',1); cwLine(x,[[-B,0,i*.23],[B,0,i*.23]],'rgba(255,200,235,.09)',1); }
  /* floor front lip */
  cwPoly(x,[[-B,0,-B],[B,0,-B],[B,-.14,-B],[-B,-.14,-B]],'#2a0b33','#d9a441',2);
  /* the prize hole */
  const h=CW_CHUTE.half-.02, cx=CW_CHUTE.x, cz=CW_CHUTE.z, sq=[[cx-h,0,cz-h],[cx+h,0,cz-h],[cx+h,0,cz+h],[cx-h,0,cz+h]];
  const c0=cwP(cx,0,cz); g=x.createRadialGradient(c0.x,c0.y,2,c0.x,c0.y,c0.s*h*1.4); g.addColorStop(0,'#000'); g.addColorStop(1,'#25082c'); cwPoly(x,sq,g,`rgba(255,215,90,${.65+.35*Math.sin(t*4)})`,3);
  x.save(); x.fillStyle='#ffe27a'; x.font=`900 ${Math.max(9,c0.s*.085)}px "Barlow Condensed","Roboto Condensed",sans-serif`; x.textAlign='center'; x.textBaseline='middle'; x.globalAlpha=.75+.25*Math.sin(t*4); x.fillText(cwT('PRIZE'),c0.x,c0.y); x.restore(); }
function cwDrawPrize(x,p){ const K=CW_KINDS[p.k], q=cwP(p.dx,p.dy,p.dz), u=K.s/125*q.s*1.0, w=320*u*.8, h=350*u*.8;
  if(q.d<=0) return;
  const sq=p.sq||0, wob=(p.wob||0)*Math.sin(cw.time*17+p.id), breathe=Math.sin(cw.time*1.6+p.id*2.1)*.008, blink=((cw.time+p.id*1.37)%4.3)<.13;
  x.save(); x.translate(q.x,q.y); x.rotate((p.rot||0)*.55+wob); x.scale(1+sq*.14-breathe,1-sq*.18+breathe); x.drawImage(cwSprite(p.k,blink),-w/2,-h*(268/280),w,h);
  if(p.k==='golden'){ for(let i=0;i<5;i++){ const a=cw.time*1.3+i*1.257, s=Math.max(0,Math.sin(cw.time*3+i*2))*q.s*.035; cwStar(x,Math.cos(a)*w*.42,-h*.5+Math.sin(a*1.3)*h*.34,s,'#fffbe0'); } }
  x.restore(); }
function cwShadow(x,px,pz,r,a,col){ const q=cwP(px,.004,pz), rx=q.s*r, ry=rx*.42; const g=x.createRadialGradient(q.x,q.y,0,q.x,q.y,rx); g.addColorStop(0,col||`rgba(8,0,14,${a})`); g.addColorStop(1,'rgba(8,0,14,0)'); x.save(); x.translate(q.x,q.y); x.scale(1,.42); x.translate(-q.x,-q.y); x.fillStyle=g; x.beginPath(); x.arc(q.x,q.y,rx,0,7); x.fill(); x.restore(); }
const cwClawPos=()=>({x:cw.g.x+cw.g.sx,z:cw.g.z+cw.g.sz,y:cw.hub});
function cwProng(x,c,a,front){ const o=cw.open, ca=Math.cos(a), sa=Math.sin(a), pt=(r,y)=>[c.x+ca*r,y,c.z+sa*r];
  const pts=[pt(.046,c.y-.04),pt(.145+o*.11,c.y-.135),pt(.125+o*.13,c.y-.243),pt(.029+o*.122,c.y-CW_CLAW)], q=cwP(c.x,c.y,c.z), lw=Math.max(2,q.s*.028);
  x.lineCap='round'; x.lineJoin='round'; cwLine(x,pts,'#3c4256',lw*1.45); cwLine(x,pts,front?'#dfe6f5':'#9aa2b8',lw); if(front) cwLine(x,pts,'rgba(255,255,255,.85)',lw*.28);
  const e=cwP(...pts[1]); x.fillStyle='#e9c257'; x.beginPath(); x.arc(e.x,e.y,lw*.62,0,7); x.fill(); const tip=cwP(...pts[3]); x.fillStyle='#2a2f40'; x.beginPath(); x.arc(tip.x,tip.y,lw*.5,0,7); x.fill(); }
function cwDrawClaw(x){ const c=cwClawPos(), ang=[0,1,2].map(i=>i*2.094+cw.yaw*0+.5), back=[], front=[];
  ang.forEach(a=>{ (Math.sin(a+cw.yaw)>0?back:front).push(a); });
  back.forEach(a=>cwProng(x,c,a,false));
  if(cw.held) cwDrawPrize(x,cw.held);
  front.forEach(a=>cwProng(x,c,a,true));
  const h=cwP(c.x,c.y,c.z), t=cwP(c.x,c.y+.11,c.z), r=h.s*.078;
  const g=x.createLinearGradient(h.x-r,0,h.x+r,0); g.addColorStop(0,'#59607a'); g.addColorStop(.35,'#f4f7ff'); g.addColorStop(.6,'#aab2c8'); g.addColorStop(1,'#454b62');
  x.fillStyle=g; cwRound(x,t.x-r,t.y,r*2,h.y-t.y+r*.5,r*.45); x.fill(); x.fillStyle='#e9c257'; x.fillRect(t.x-r,t.y+r*.5,r*2,r*.28);
  x.fillStyle=`hsl(${cw.busy?0:130},95%,${55+15*Math.sin(cw.time*8)}%)`; x.beginPath(); x.arc(h.x,h.y-r*.15,r*.2,0,7); x.fill(); }
function cwDrawRig(x){ const g=cw.g, B=1.04, Y=CW_RAIL;
  /* two side rails, a moving bridge, the trolley and the cable */
  for(const sx of [-.97,.97]){ cwLine(x,[[sx,Y,-B],[sx,Y,B]],'#4a5068',7); cwLine(x,[[sx,Y+.012,-B],[sx,Y+.012,B]],'#c9d0e4',2.4); }
  cwLine(x,[[-.97,Y,g.z],[.97,Y,g.z]],'#596078',9); cwLine(x,[[-.97,Y+.02,g.z],[.97,Y+.02,g.z]],'#e8ecfa',3);
  const tr=cwP(g.x,Y-.02,g.z), r=tr.s*.11; const gr=x.createLinearGradient(0,tr.y-r*.6,0,tr.y+r*.6); gr.addColorStop(0,'#ffe9a0'); gr.addColorStop(1,'#a8791c');
  x.fillStyle=gr; cwRound(x,tr.x-r,tr.y-r*.55,r*2,r*1.1,r*.35); x.fill(); x.strokeStyle='#5a3d08'; x.lineWidth=1.5; x.stroke();
  const c=cwClawPos(), top=cwP(c.x,c.y+.11,c.z), mid=cwP((g.x+c.x)/2-g.sx*.18,(Y+c.y)/2,(g.z+c.z)/2-g.sz*.18);
  x.lineCap='round'; x.beginPath(); x.moveTo(tr.x,tr.y+r*.4); x.quadraticCurveTo(mid.x,mid.y,top.x,top.y); x.strokeStyle='#14161f'; x.lineWidth=Math.max(2,tr.s*.02); x.stroke(); x.strokeStyle='rgba(235,240,255,.55)'; x.lineWidth=1; x.stroke(); }
function cwDrawFront(x){ const B=1.04, t=cw.time;
  /* frame posts and a glare that slides over the glass */
  for(const [px,pz] of [[-B,-B],[B,-B],[-B,B],[B,B]]){ cwLine(x,[[px,0,pz],[px,CW_TOP,pz]],pz<0?'#d9a441':'rgba(217,164,65,.5)',pz<0?5:3); if(pz<0) cwLine(x,[[px,0,pz],[px,CW_TOP,pz]],'rgba(255,240,190,.8)',1.4); }
  cwPoly(x,[[-B,CW_TOP,-B],[B,CW_TOP,-B],[B,CW_TOP,B],[-B,CW_TOP,B]],null,'rgba(217,164,65,.8)',3);
  const a=cwP(-B,CW_TOP,-B), b=cwP(B,0,-B), w=b.x-a.x, off=((t*.09)%1.8-.4)*w;
  x.save(); x.beginPath(); x.rect(a.x,a.y,w,b.y-a.y); x.clip(); const g=x.createLinearGradient(a.x+off,a.y,a.x+off+w*.35,a.y+w*.2); g.addColorStop(0,'rgba(255,255,255,0)'); g.addColorStop(.5,'rgba(255,255,255,.09)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(a.x,a.y,w,b.y-a.y); x.restore(); }
function cwDraw(){ const cv=$('#cwCv'); if(!cv) return; const x=cv.getContext('2d'); x.setTransform(cw.dpr,0,0,cw.dpr,0,0); x.clearRect(0,0,cw.W,cw.H); if(cw.W<20||cw.H<20) return;
  cwCamera(); cwDrawRoom(x);
  const c=cwClawPos();
  /* floor shadows, rare glows and the aim ring */
  for(const p of cw.pile){ if(p===cw.held) continue; const K=CW_KINDS[p.k]; cwShadow(x,p.dx,p.dz,K.s*1.5,.55/(1+Math.max(0,p.dy)*2)); if(K.r==='rare'||K.r==='legendary'||K.r==='mystery') cwShadow(x,p.dx,p.dz,K.s*(1.9+.25*Math.sin(cw.time*3+p.id)),0,K.r==='legendary'?'rgba(255,210,70,.55)':K.r==='rare'?'rgba(90,170,255,.34)':'rgba(255,120,200,.32)'); }
  cwShadow(x,c.x,c.z,.26,.6);
  if(cw.phase==='aim'){ const hit=cwTarget(cw.pile,c.x,c.z), y=hit?hit.p.y+cwH(hit.p.k)*.9:.012, ring=Array.from({length:28},(_,i)=>[c.x+Math.cos(i/28*6.283)*.17,y,c.z+Math.sin(i/28*6.283)*.17]), col=hit&&cwAim(hit.d,hit.p.k)>.75?'#8dffb0':hit?'#ffe27a':'rgba(255,255,255,.75)';
    x.setLineDash([6,5]); x.lineDashOffset=-cw.time*24; cwPoly(x,ring,null,col,2.2); x.setLineDash([]); cwLine(x,[[c.x,c.y-CW_CLAW,c.z],[c.x,y,c.z]],'rgba(255,255,255,.22)',1); }
  /* everything that stands in the pit, far to near */
  const list=cw.pile.filter(p=>p!==cw.held).map(p=>({d:cwRot(p.dx,p.dy+cwH(p.k)*.4,p.dz)[2],f:()=>cwDrawPrize(x,p)}));
  list.push({d:cwRot(c.x,c.y-.15,c.z)[2],f:()=>cwDrawClaw(x)});
  const ex=CW_CHUTE.x+CW_CHUTE.half, ez=CW_CHUTE.z+CW_CHUTE.half, H=.26, wall=(pts)=>{ cwPoly(x,pts,'rgba(160,215,255,.17)','rgba(215,240,255,.7)',1.4); cwLine(x,[pts[3],pts[2]],'#e9f8ff',2.6); };
  list.push({d:cwRot(ex,H/2,CW_CHUTE.z)[2],f:()=>wall([[ex,0,-1.04],[ex,0,ez],[ex,H,ez],[ex,H,-1.04]])});
  list.push({d:cwRot(CW_CHUTE.x,H/2,ez)[2],f:()=>wall([[-1.04,0,ez],[ex,0,ez],[ex,H,ez],[-1.04,H,ez]])});
  list.sort((a,b)=>b.d-a.d).forEach(o=>o.f());
  cwDrawRig(x); cwDrawFront(x);
  /* sparks */
  for(const s of cw.parts){ const q=cwP(s.x,s.y,s.z); cwStar(x,q.x,q.y,Math.max(1,q.s*s.r*s.life),s.col); }
}

/* ---------- simulation step ---------- */
function cwSpark(px,py,pz,n,col){ for(let i=0;i<n;i++){ const a=Math.random()*6.283, v=.25+Math.random()*.7; cw.parts.push({x:px,y:py,z:pz,vx:Math.cos(a)*v,vz:Math.sin(a)*v,vy:.3+Math.random()*1.1,life:1,r:.02+Math.random()*.035,col:col||['#ffe27a','#fff','#ff8fd0','#8fe9ff'][i%4]}); } }

function cwPrep(p){ p.dx=p.x; p.dy=p.y; p.dz=p.z; p.vy=0; p.sq=0; p.wob=0; return p; }

/* ---------- one frame of the machine ---------- */
function cwUpdate(dt){ cw.time+=dt;
  for(let i=0;i<cw.tw.length;i++){ const w=cw.tw[i]; w.t+=dt*1000; const raw=Math.min(1,w.t/w.ms); w.fn(w.ease(raw),raw); if(raw>=1){ cw.tw.splice(i--,1); w.res(); } }
  const g=cw.g;
  if(cw.phase==='aim'){ const K=cw.keys; let ix=((K.ArrowRight||K.d)?1:0)-((K.ArrowLeft||K.a)?1:0), iz=((K.ArrowUp||K.w)?1:0)-((K.ArrowDown||K.s)?1:0);
    if(ix||iz) cwStickShow(ix,iz); else { ix=cw.input.x; iz=cw.input.z; cwStickShow(ix,iz); }
    cwStep(g,dt,ix,iz);
    if(Math.hypot(g.vx,g.vz)>.08){ cw.motorT-=dt; if(cw.motorT<=0){ cwSnd.motor(); cw.motorT=.11; } }
    cw.left-=dt; const sec=Math.max(0,Math.ceil(cw.left));
    if(sec!==cw.sec){ cw.sec=sec; const el=$('#cwTimer'); el.textContent=sec; el.classList.toggle('low',sec<=5); el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick'); if(sec<=5&&sec>0) Snd.tone(1250,.07,'square',.05); }
    if(cw.left<=0) cwDrop(); }
  else if(cw.phase!=='drop') cwStep(g,dt,0,0);
  const e=1-Math.pow(.02,dt); cw.yaw+=(cw.yawT-cw.yaw)*e; cw.zoom+=(cw.zoomT-cw.zoom)*e; const c=cwClawPos(); cw.fx+=(c.x-cw.fx)*e; cw.fz=(cw.fz||0)+(c.z-(cw.fz||0))*e;
  for(let i=cw.pile.length-1;i>=0;i--){ const p=cw.pile[i]; if(p===cw.held) continue;
    p.dx+=(p.x-p.dx)*(1-Math.pow(.0006,dt)); p.dz+=(p.z-p.dz)*(1-Math.pow(.0006,dt));
    if(p.dy>p.y+.0005||p.vy>0){ p.vy-=6.5*dt; p.dy+=p.vy*dt; if(p.dy<=p.y){ const v=-p.vy; p.dy=p.y; if(v>.5){ p.sq=Math.min(1,v*.38); p.wob=Math.min(.16,v*.05); cwSnd.thud(Math.min(1,v/2.4)); if(v>1.4) cwSpark(p.dx,p.y+.02,p.dz,5,'#ffc9ea'); } p.vy=v>1.1?v*.22:0; } }
    else if(p.dy<p.y){ p.dy=Math.min(p.y,p.dy+dt); }
    p.sq*=Math.pow(.004,dt); p.wob*=Math.pow(.06,dt);
    if(p.gone&&p.dy<-.55) cw.pile.splice(i,1); }
  if(cw.held){ const h=cw.held, c=cwClawPos(); h.dx=c.x; h.dz=c.z; h.dy=c.y+cw.off; h.wob*=Math.pow(.2,dt); h.sq*=Math.pow(.004,dt); }
  for(let i=cw.parts.length-1;i>=0;i--){ const s=cw.parts[i]; s.life-=dt*1.25; s.vy-=2.4*dt; s.x+=s.vx*dt; s.y=Math.max(0,s.y+s.vy*dt); s.z+=s.vz*dt; if(s.life<=0) cw.parts.splice(i,1); }
  if(cw.pile.some(p=>p.k==='golden')&&Math.random()<dt*3){ const p=cw.pile.find(q=>q.k==='golden'); cw.parts.push({x:p.dx+(Math.random()-.5)*.3,y:p.dy+Math.random()*.35,z:p.dz,vx:0,vz:0,vy:.55,life:.9,r:.03,col:'#fff3b0'}); } }
function cwLoop(ts){ if(!cw.active){ cw.raf=0; return; } const dt=Math.min(.05,(ts-(cw.last||ts))/1000); cw.last=ts; if(!state.paused){ cwUpdate(dt); } cwDraw(); cw.raf=requestAnimationFrame(cwLoop); }
function cwSize(){ const cv=$('#cwCv'); if(!cv) return; const r=cv.parentElement.getBoundingClientRect(); if(r.width<20||r.height<20) return; cw.dpr=Math.min(LITE?1:2,devicePixelRatio||1); cw.W=cv.parentElement.clientWidth; cw.H=cv.parentElement.clientHeight; cv.width=Math.round(cw.W*cw.dpr); cv.height=Math.round(cw.H*cw.dpr); }

/* ---------- panel ---------- */
function cwMsg(t){ const el=$('#cwMsg'); if(!el) return; el.textContent=t; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); }
function cwStickShow(x,z){ const s=$('#cwStick'); if(!s) return; s.style.setProperty('--jx',x.toFixed(3)); s.style.setProperty('--jz',z.toFixed(3)); }
function cwPersist(){ const u=cw.u; u.pile=cw.pile.filter(p=>!p.gone).map(p=>({k:p.k,x:+p.x.toFixed(3),z:+p.z.toFixed(3),y:+p.y.toFixed(3),rot:+(p.rot||0).toFixed(2)})); ui.cw=u; save(); }
function cwPaint(){ const u=cw.u, b=$('#cwDrop'); if(!b) return;
  const aim=cw.phase==='aim', cred=!!u.cred;
  b.classList.toggle('aim',aim); b.disabled=cw.busy&&!aim;
  const label=aim?['DROP','']:cred?['PLAY','paid']:['PLAY',cwC(cwCost())];
  b.innerHTML=`<span>${label[0]}</span>${label[1]?`<small>${label[1]}</small>`:''}`;
  $('#cwStick').classList.toggle('off',!aim); $('#cwEng').textContent='1 coin = 1 play';
  /* meter: plays since the last strong grip, or all lit while a strong play is running */
  const running=!!u.cred||(cw.busy&&cw.phase!=='idle'), strong=running&&!!cw.strong, lit=strong?CW_STEPS:u.m[u.d];
  $$('#cwMeter i').forEach((el,i)=>el.classList.toggle('on',i<lit));
  const next=!running&&u.m[u.d]===CW_STEPS-1; $('#cwMeter').classList.toggle('strong',strong||next);
  $('#cwGripTx').textContent=strong?'STRONG GRIP!':next?'NEXT: STRONG GRIP':'GRIP METER';
  const box=$('#cwCoins'); if(box.childElementCount!==CW_COINS.length){ box.innerHTML=''; CW_COINS.forEach((v,i)=>{ const c=document.createElement('button'); c.type='button'; c.className='cwChip'; c.innerHTML=`<i></i><span>${v>=1e6?'$'+v/1e6+'M':'$'+v/1e3+'K'}</span>`; c.onclick=()=>{ wake(); if(cw.busy||cw.u.cred){ Snd.err(); return; } cw.u.d=i; Snd.chip(); cwPersist(); cwPaint(); }; box.appendChild(c); }); }
  Array.from(box.children).forEach((c,i)=>{ c.classList.toggle('on',i===u.d); c.classList.toggle('dim',state.bal<CW_COINS[i]); c.disabled=cw.busy||!!u.cred; });
  $('#cwWins').textContent=u.wins.toLocaleString('en-US'); }

/* ---------- a play ---------- */
const cwEx=()=>({slot:$('#cwSlot'),tray:$('#cwTray'),cab:$('#cwCab'),frame:$('#cwWin'),from:$('#cwDrop'),bal:$('#cwBalB')});
async function cwStart(){ if(cw.busy||cw.phase!=='idle'||!cw.active) return; const u=cw.u;
  if(!u.cred){ const cost=cwCost(); if(state.bal<cost){ Snd.err(); toast('One play costs '+fmt(cost)); const s=$('#cwSlot'); s.classList.add('deny'); jelly(s,'jig'); setTimeout(()=>s.classList.remove('deny'),500); return; }
    cw.busy=true; cw.phase='paying'; const strong=u.m[u.d]===CW_STEPS-1;
    state.bal-=cost; u.plays++; u.cred={d:u.d,strong}; cw.strong=strong; if(!strong) u.m[u.d]++; else u.m[u.d]=0; cwPersist(); tweenBal(state.bal,300); renderHUD(); cwPaint(); cwMsg('Coin in...');
    await coinInsert(false,cwEx()); }
  else { cw.busy=true; u.d=u.cred.d; cw.strong=u.cred.strong; }
  if(!cw.active){ cw.busy=false; cw.phase='idle'; return; }
  cw.left=CW_AIMTIME; cw.sec=-1; cw.phase='aim'; cw.g.svx=cw.g.svz=0; $('#cwTimer').classList.add('on'); $('#cwWin').classList.add('play'); cwSnd.jingle(); Hap.go(20);
  cwMsg(cw.strong?'STRONG GRIP! Move the stick, then DROP':'Move the stick, then DROP'); if(cw.strong) flash(); cwPaint(); }

function cwRelease(p,fx,fz){ const c=cwClawPos(); cw.held=null; const won=cwLand(p,fx===undefined?c.x:fx,fz===undefined?c.z:fz); p.dx=c.x; p.dz=c.z; p.dy=c.y+cw.off; p.vy=0; p.wob=.14; return won; }
async function cwDrop(){ if(cw.phase!=='aim') return; cw.phase='drop'; const u=cw.u, g=cw.g;
  const d=u.cred?u.cred.d:u.d, cost=CW_COINS[d], strong=cw.strong; u.cred=null;
  $('#cwTimer').classList.remove('on','low'); $('#cwWin').classList.remove('play'); cwStickShow(0,0); cw.input={x:0,z:0}; cw.keys={};
  const b=$('#cwDrop'); b.classList.add('press'); setTimeout(()=>b.classList.remove('press'),220); Snd.click(); Hap.go(25); cwPaint();
  /* the claw goes down from wherever the swing has carried it */
  const X=cwClamp(g.x+g.sx,-CW_LIM.x,CW_LIM.x), Z=cwClamp(g.z+g.sz,-CW_LIM.z,CW_LIM.z);
  const out=cwGrab(Math.random,cw.pile,X,Z,strong), p=out.id?cw.pile.find(q=>q.id===out.id):null;
  /* decide what is owed before animating, so closing the page cannot lose or repeat a prize */
  let final=null, won=false, mult=0;
  if(p){ if(out.type==='nudge'){ final={x:p.x+out.dx,z:p.z+out.dz}; }
    else if(!out.slip){ final={x:CW_HOME.x,z:CW_HOME.z}; }
    else { const f=out.slip.phase==='travel'?out.slip.t:0; final={x:X+(CW_HOME.x-X)*f,z:Z+(CW_HOME.z-Z)*f}; }
    won=cwInChute(cwClamp(final.x,-CW_LIM.x,CW_LIM.x),cwClamp(final.z,-CW_LIM.z,CW_LIM.z),.03);
    if(won){ mult=cwPrizeMult(Math.random,p.k); u.pend={k:p.k,d,mult}; p.gone=true; cwPersist(); p.gone=false; }
    else { const keep={x:p.x,z:p.z,y:p.y}; p.x=cwClamp(final.x,-CW_LIM.x,CW_LIM.x); p.z=cwClamp(final.z,-CW_LIM.z,CW_LIM.z); cwPersist(); p.x=keep.x; p.z=keep.z; p.y=keep.y; } }
  else cwPersist();
  cwMsg('Going down...'); cwSnd.drop(); cw.zoomT=1.17; const x0=g.x+g.sx, z0=g.z+g.sz; g.sx=g.sz=g.svx=g.svz=g.vx=g.vz=0; g.x=x0; g.z=z0;
  await cwTw(220,k=>{ cw.open=.55+.45*k; },cwEase.o);
  const bottom=p?Math.max(.03,out.y-(out.type==='nudge'?.04:cwH(p.k)*.62)):.03, down=bottom+CW_CLAW, from=cw.hub;
  await cwTw(1150,(k,raw)=>{ cw.hub=from+(down-from)*k; g.x=x0+(X-x0)*k; g.z=z0+(Z-z0)*k; g.sx=Math.sin(raw*14)*.012*(1-raw); });
  g.sx=0; await cwWait(160);
  if(p&&out.type==='grab'){ cw.held=p; cw.off=Math.min(-CW_CLAW*.55,p.y-cw.hub); }
  cwSnd.clank(); Hap.go([18,30,18]);
  await cwTw(330,k=>{ cw.open=1-(p&&out.type==='grab'?.72:1)*k; if(cw.held){ cw.held.sq=Math.sin(k*3.14)*.55; cw.off+=(-CW_CLAW*.9-cwH(p.k)*.25-cw.off)*k*.12; } },cwEase.i);
  if(p&&out.type==='nudge'){ p.x=cwClamp(p.x+out.dx,-CW_LIM.x,CW_LIM.x); p.z=cwClamp(p.z+out.dz,-CW_LIM.z,CW_LIM.z); p.wob=.22; p.sq=.4; p.vy=.7; cwSpark(p.dx,p.dy+cwH(p.k),p.dz,6); }
  if(cw.held) cwSpark(cw.held.dx,cw.held.dy+cwH(p.k),cw.held.dz,9);
  cwMsg(cw.held?'Got one! Hold on...':p?'Just a nudge':'Nothing there'); await cwWait(220);
  cwSnd.lift(); const y0=cw.hub; let slipped=false; const slip=()=>{ if(slipped||!cw.held) return; slipped=true; cwRelease(p); cwSnd.slip(); cwMsg('It slipped!'); Hap.go([40,40,60]); cwShake(); };
  await cwTw(1150,(k,raw)=>{ cw.hub=y0+(CW_REST-y0)*k; g.sx=Math.sin(raw*9)*.016*raw; if(out.slip&&out.slip.phase==='lift'&&raw>=out.slip.t) slip(); });
  if(out.slip&&out.slip.phase==='top'){ await cwTw(360,(k,raw)=>{ g.sx=Math.sin(raw*38)*.045*(1-raw); if(cw.held) cw.held.wob=.16; },cwEase.l); slip(); await cwWait(120); }
  g.sx=0; cwMsg(cw.held?'Carrying it home...':slipped?'It slipped!':'Returning...');
  /* ride back to the hole */
  const ax=g.x, az=g.z, dist=Math.hypot(CW_HOME.x-ax,CW_HOME.z-az), ms=500+dist*850; cw.zoomT=cw.held?1.22:1.05; let mt=0;
  await cwTw(ms,(k,raw)=>{ g.x=ax+(CW_HOME.x-ax)*k; g.z=az+(CW_HOME.z-az)*k; const sw=Math.sin(raw*11)*.05*(1-raw*.5); g.sx=sw*(CW_HOME.x<ax?1:-1); g.sz=sw*.5;
    if(raw*ms>mt){ cwSnd.motor(); mt+=110; } if(out.slip&&out.slip.phase==='travel'&&raw>=out.slip.t&&cw.held){ slipped=true; cwRelease(p,final.x,final.z); cwSnd.slip(); cwMsg('It slipped!'); cwShake(); } });
  await cwTw(260,()=>{ g.sx*=.7; g.sz*=.7; });
  await cwTw(280,k=>{ cw.open=(cw.open)+(1-cw.open)*k; },cwEase.o); Snd.tone(540,.09,'triangle',.07);
  if(cw.held) cwRelease(p,CW_HOME.x,CW_HOME.z);
  if(p&&won){ p.x=cwClamp(p.x,-.95,CW_CHUTE.x+CW_CHUTE.half-.1); p.z=cwClamp(p.z,-.95,CW_CHUTE.z+CW_CHUTE.half-.1); p.y=-.7; p.gone=true; await cwWait(520); cwSnd.thud(1); const w=$('#cwWin'); w.classList.remove('flap'); void w.offsetWidth; w.classList.add('flap'); }
  cwSettle(cw.pile.filter(q=>!q.gone));
  await cwWait(250); cw.zoomT=1;
  await cwTw(420,k=>{ cw.open+=(0.55-cw.open)*k; });
  if(won){ await cwAward(); }
  else { cwMsg(slipped?'So close! It slipped out':out.type==='nudge'?'You nudged it closer':out.type==='grab'?'So close!':'No luck this time'); if(out.type==='grab') Snd.lose&&Snd.lose(); }
  if(cw.pile.filter(q=>!q.gone).length<CW_REFILL) await cwRefill();
  cw.pile=cw.pile.filter(q=>!q.gone); cwSettle(cw.pile); cw.busy=false; cw.phase='idle'; cw.strong=false; cwPersist(); cwPaint(); renderHUD(); }
function cwShake(){ const c=$('#cwCab'); if(!c) return; c.classList.remove('jolt'); void c.offsetWidth; c.classList.add('jolt'); }
async function cwRefill(){ cwMsg('Restocking the machine...'); const added=cwFill(Math.random,cw.pile,CW_PILE);
  added.forEach((p,i)=>{ cwPrep(p); p.dy=1.6+i*.14; cwSnd.refill(i%10); }); await cwWait(1500); }

/* ---------- winning ---------- */
function cwPay(){ const u=cw.u, w=u.pend; if(!w) return 0; const cost=CW_COINS[w.d], pay=Math.max(0,Math.min(Math.round(cost*w.mult),9e17-state.bal));
  u.pend=null; state.bal+=pay; u.wins++; u.col[w.k]=(u.col[w.k]||0)+1; if(pay>u.best) u.best=pay; ui.cw=u; save(); return pay; }
function cwThumb(k,size){ const c=document.createElement('canvas'); c.width=320; c.height=350; c.getContext('2d').drawImage(cwSprite(k),0,0); c.style.width=size+'px'; c.className='cwThumb'; return c; }
async function cwAward(){ const u=cw.u, w=u.pend; if(!w) return; const K=CW_KINDS[w.k], cost=CW_COINS[w.d], first=!u.col[w.k], pay=cwPay(), tier=tierOf(pay,cost), rar=CW_RAR[K.r];
  cw.pile=cw.pile.filter(q=>!q.gone); cwMsg('YOU WON A PRIZE!'); Snd.win(tier==='win'&&K.r!=='common'?'nice':tier); flash(); Hap.go([30,40,30,40,80]); cwSpark(CW_HOME.x,.4,CW_HOME.z,40);
  burst(Math.round(18+TIERS[tier][1]*14),innerWidth/2,innerHeight*.42,7+TIERS[tier][1]*3,'conf');
  const o=$('#cwOver'); o.innerHTML=`<div class="cwCard cwReveal" style="--rar:${rar[1]}"><div class="cwRaysB"></div><div class="cwRib">${rar[0]}</div><div class="cwHero"></div><b class="cwName">${K.n}</b>${first?'<em class="cwNewP">NEW IN YOUR COLLECTION</em>':''}<div class="cwMul">×${w.mult}</div><div class="cwAmt" id="cwAmt">$0</div><button type="button" class="cwGo" id="cwTake">Collect</button></div>`;
  $('.cwHero',o).appendChild(cwThumb(w.k,190)); o.className='cwOver on';
  const t0=performance.now(); (function up(){ const el=$('#cwAmt'); if(!el) return; const k=Math.min(1,(performance.now()-t0)/1100); el.textContent='+'+fmt(Math.round(pay*cwEase.o(k))); if(k<1){ if(Math.random()<.35) Snd.tone(900+k*700,.04,'square',.03); requestAnimationFrame(up); } })();
  await new Promise(res=>{ let done=false; const go=()=>{ if(done) return; done=true; res(); }; $('#cwTake').onclick=()=>{ wake(); Snd.click(); go(); }; setTimeout(go,9000); cw.skip=go; }); cw.skip=null;
  const card=$('.cwCard',o), btn=$('#cwCol'); if(card&&btn){ const a=card.getBoundingClientRect(), z=btn.getBoundingClientRect(); card.animate([{transform:'none',opacity:1},{transform:`translate(${z.left+z.width/2-a.left-a.width/2}px,${z.top+z.height/2-a.top-a.height/2}px) scale(.08) rotate(24deg)`,opacity:.3}],{duration:520,easing:'cubic-bezier(.5,0,.7,.4)',fill:'forwards'}); }
  o.classList.add('out'); await new Promise(r=>setTimeout(r,520)); o.className='cwOver'; o.innerHTML=''; if(btn){ jelly(btn,'jig'); }
  if(cw.active){ coinPayout(pay,cost,false,cwEx()); } tweenBal(state.bal,1300); renderHUD(); cwPaint();
  try{ if(u.wins===1) toastAch('First plush','You won your first claw prize'); else if(first&&Object.keys(u.col).length===Object.keys(CW_KINDS).length) toastAch('Cat collector','You collected every prize'); }catch(e){}
  cwMsg('Nice catch!'); }

/* ---------- collection and rules ---------- */
function cwOverClose(){ const o=$('#cwOver'); if(!o.classList.contains('on')||cw.skip) return; o.classList.add('out'); Snd.click(); setTimeout(()=>{ o.className='cwOver'; o.innerHTML=''; },320); }
function cwSheet(title,body){ const o=$('#cwOver'); o.innerHTML=`<div class="cwCard cwSheet"><header><b>${title}</b><button type="button" class="cwX" id="cwX" aria-label="Close">✕</button></header><div class="cwBody">${body}</div></div>`; o.className='cwOver on'; $('#cwX').onclick=cwOverClose; o.onclick=e=>{ if(e.target===o) cwOverClose(); }; }
function cwCollection(){ if(cw.busy) return; const u=cw.u, keys=Object.keys(CW_KINDS), have=keys.filter(k=>u.col[k]).length; Snd.click();
  cwSheet('Collection',`<p class="cwSum">${have} / ${keys.length} collected</p><div class="cwBar"><i style="width:${have/keys.length*100}%"></i></div><div class="cwShelf">${keys.map((k,i)=>`<div class="cwSlotC${u.col[k]?' own':''}" data-k="${k}" style="--i:${i};--rar:${CW_RAR[CW_KINDS[k].r][1]}"><div class="cwPic"></div><b>${u.col[k]?CW_KINDS[k].n:'???'}</b><small>${CW_RAR[CW_KINDS[k].r][0]}</small>${u.col[k]?`<em>×${u.col[k]}</em>`:''}</div>`).join('')}</div>`);
  $$('.cwSlotC').forEach(el=>{ $('.cwPic',el).appendChild(cwThumb(el.dataset.k,74)); el.onclick=()=>{ Snd.chip(); jelly(el,'jig'); }; }); }
function cwRulesSheet(){ if(cw.busy&&cw.phase!=='idle') return; Snd.click();
  const rows=Object.entries(CW_KINDS).map(([k,K],i)=>`<div class="cwRow" style="--i:${i}" data-k="${k}"><div class="cwPic"></div><b>${K.n}</b><span>${k==='capsule'?'×1 to ×20':'×'+K.x}</span><em>${Math.round(cwChance(k,1,false)*100)}% / ${Math.round(cwChance(k,1,true)*100)}%</em></div>`).join('');
  cwSheet('Rules & prizes',`<ul class="cwUl"><li>Pay one coin, steer with the stick, press DROP before the timer ends.</li><li>The claw swings on its cable. Wait for it to settle before you drop.</li><li>The closer to the middle of a plush, the better the grab. A green ring means a great aim.</li><li>Every 6th play at the same coin size has a strong grip. The grip meter shows it.</li><li>A prize that slips may land closer to the hole. Anything that falls into the hole is yours.</li><li>Every prize is paid at once as coins and added to your collection.</li></ul><div class="cwRow head"><div></div><b>Prize</b><span>Pays</span><em>Perfect aim: weak / strong</em></div>${rows}`);
  $$('.cwRow[data-k]').forEach(el=>$('.cwPic',el).appendChild(cwThumb(el.dataset.k,34))); }

/* ---------- glass: drag to look around, tap to knock ---------- */
function cwKnock(){ if(cw.phase!=='idle') return; const now=performance.now(); cw.taps=cw.taps.filter(t=>now-t<2600); cw.taps.push(now); cwSnd.tink(); Hap.go(12);
  cw.pile.forEach(p=>{ p.wob=Math.max(p.wob,.05+Math.random()*.05); });
  if(cw.taps.length>=6){ cw.taps=[]; const w=$('#cwWin'); w.classList.remove('tilt'); void w.offsetWidth; w.classList.add('tilt'); for(let i=0;i<6;i++) Snd.tone(i%2?620:880,.14,'square',.07,i*.14); cwShake(); Hap.go([80,40,80,40,80]); cw.pile.forEach(p=>{ p.vy=.6+Math.random()*.5; p.wob=.2; }); cwMsg('TILT! Easy on the glass'); setTimeout(()=>w.classList.remove('tilt'),1500); } }

/* ---------- mount, open, close ---------- */
function cwMount(){ if(cw.built) return; cw.built=true; const w=document.createElement('div');
  w.innerHTML=`<div id="claw" hidden><div class="cwBg"></div><div class="cwBokeh">${Array.from({length:14},(_,i)=>`<i style="--i:${i}"></i>`).join('')}</div>
   <header class="cwH"><button type="button" class="cwIc" id="cwExit" aria-label="Back to the lobby">‹</button><div class="cwTt"><b>CLAW MACHINE</b><small>CAT PLUSH EDITION</small></div><div class="cwStat"><span id="cwWins">0</span><small>prizes</small></div><div class="cwStat"><b class="gbal" id="cwBalB"></b><small>Balance</small></div></header>
   <div id="cwCab">
     <div class="cwMarq"><div class="cwBulbs">${Array.from({length:18},(_,i)=>`<i style="--i:${i}"></i>`).join('')}</div><span>PLUSH PARADISE</span><div class="cwBulbs">${Array.from({length:18},(_,i)=>`<i style="--i:${17-i}"></i>`).join('')}</div></div>
     <div id="cwWin"><canvas id="cwCv" aria-label="Claw machine"></canvas><div class="cwLed" id="cwMsg">Insert a coin to play</div><div id="cwTimer">20</div><button type="button" id="cwView" class="cwIc" aria-label="Change view"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 5C6 5 2 12 2 12s4 7 10 7 10-7 10-7-4-7-10-7zm0 11a4 4 0 110-8 4 4 0 010 8z" fill="currentColor"/></svg></button><div class="cwTilt">TILT</div><div class="cwFlap"></div></div>
     <div class="cwDeck">
       <div id="cwStick" class="off" role="application" aria-label="Joystick"><div class="cwGate"></div><div class="cwRod"></div><div class="cwKnob"></div></div>
       <div class="cwMid"><div id="cwSlot" aria-hidden="true"><span class="csL">Insert coin</span><div class="csPlate"><i class="csLed"></i><div class="csBezel"><div class="csSlit"></div></div><b class="csEng" id="cwEng">1 coin = 1 play</b></div><span class="csL r">Insert coin</span><div class="csCoin"></div></div>
         <div id="cwMeter">${'<i></i>'.repeat(CW_STEPS)}</div><small id="cwGripTx">GRIP METER</small></div>
       <button type="button" id="cwDrop"></button>
     </div>
     <div id="cwTray" aria-hidden="true"><div class="ctDish"><div class="ctChute"></div></div></div>
   </div>
   <footer class="cwF"><div class="cwCoins" id="cwCoins"></div><div class="cwBtns"><button type="button" class="chip" id="cwCol">Collection</button><button type="button" class="chip" id="cwRules">Rules &amp; prizes</button></div></footer>
   <div id="cwOver" class="cwOver"></div></div>`;
  document.body.appendChild(w.firstChild);
  $('#cwExit').onclick=()=>{ wake(); cwClose(); };
  $('#cwDrop').onclick=()=>{ wake(); if(cw.phase==='aim') cwDrop(); else cwStart(); };
  $('#cwCol').onclick=()=>{ wake(); cwCollection(); }; $('#cwRules').onclick=()=>{ wake(); cwRulesSheet(); };
  $('#cwView').onclick=()=>{ wake(); Snd.click(); Snd.whoosh(); cw.view=(cw.view+1)%3; cw.yawT=[0,.62,-.62][cw.view]; };
  /* joystick */
  const st=$('#cwStick'); let sid=null;
  const move=e=>{ const r=st.getBoundingClientRect(), R=r.width*.34; let x=(e.clientX-r.left-r.width/2)/R, z=-(e.clientY-r.top-r.height/2)/R; const m=Math.hypot(x,z); if(m>1){ x/=m; z/=m; } if(m<.14){ x=z=0; } cw.input={x,z}; };
  st.onpointerdown=e=>{ e.preventDefault(); wake(); if(cw.phase!=='aim'){ Snd.err(); jelly(st,'jig'); if(cw.phase==='idle') cwMsg('Insert a coin first'); return; } sid=e.pointerId; try{ st.setPointerCapture(sid); }catch(_){} st.classList.add('grab'); Snd.chip(); move(e); };
  st.onpointermove=e=>{ if(e.pointerId===sid&&cw.phase==='aim') move(e); };
  const end=e=>{ if(e.pointerId!==sid) return; sid=null; st.classList.remove('grab'); cw.input={x:0,z:0}; cwStickShow(0,0); }; st.onpointerup=end; st.onpointercancel=end; st.onlostpointercapture=end;
  /* glass */
  const cv=$('#cwCv'); let dg=null;
  cv.onpointerdown=e=>{ wake(); dg={x:e.clientX,y:e.clientY,yaw:cw.yawT,moved:false,id:e.pointerId}; try{ cv.setPointerCapture(e.pointerId); }catch(_){} };
  cv.onpointermove=e=>{ if(!dg||e.pointerId!==dg.id) return; const dx=e.clientX-dg.x; if(Math.abs(dx)>8) dg.moved=true; if(dg.moved) cw.yawT=cwClamp(dg.yaw-dx/170,-.72,.72); };
  cv.onpointerup=e=>{ if(!dg||e.pointerId!==dg.id) return; if(!dg.moved) cwKnock(); dg=null; }; cv.onpointercancel=()=>{ dg=null; };
  addEventListener('resize',()=>{ if(cw.active) cwSize(); });
  if(window.ResizeObserver) new ResizeObserver(()=>{ if(cw.active) cwSize(); }).observe($('#cwWin'));
  addEventListener('keydown',e=>{ if(!cw.active) return; if($('#modal')&&$('#modal').classList.contains('open')) return; const k=e.key.length===1?e.key.toLowerCase():e.key;
    if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d',' ','Enter','Escape'].includes(k)){ e.preventDefault(); e.stopImmediatePropagation(); } else return;
    if(k==='Escape'){ if($('#cwOver').classList.contains('on')) cwOverClose(); else cwClose(); return; }
    if(k===' '||k==='Enter'){ if(e.repeat) return; if(cw.skip){ cw.skip(); return; } if($('#cwOver').classList.contains('on')) return; if(cw.phase==='aim') cwDrop(); else cwStart(); return; }
    cw.keys[k]=true; },true);
  addEventListener('keyup',e=>{ const k=e.key.length===1?e.key.toLowerCase():e.key; cw.keys[k]=false; },true); }
function cwLoad(){ cw.u=cwSane(ui.cw); ui.cw=cw.u; cw.pile=cw.u.pile.map(p=>cwPrep({id:cwUid++,k:p.k,x:p.x,z:p.z,y:p.y,rot:p.rot})); if(cw.pile.length<CW_REFILL){ cwFill(Math.random,cw.pile,CW_PILE); cw.pile.forEach(cwPrep); } cwSettle(cw.pile); }
function cwOpen(){ if(cw.active) return; if(typeof gmBusy==='function'&&gmBusy()){ toast('Finish the round first'); Snd.err(); return; } if(state.busy||state.fs||(typeof bj!=='undefined'&&bj.active)){ toast('Finish the spin first'); Snd.err(); return; }
  cwMount(); cwLoad(); cw.active=true; cw.busy=false; cw.phase='idle'; cw.g=cwGantry(); cw.hub=CW_RAIL-.02; cw.open=.55; cw.held=null; cw.yaw=-.7; cw.yawT=0; cw.view=0; cw.zoom=cw.zoomT=1; cw.tw=[]; cw.parts=[]; cw.last=0; cw.input={x:0,z:0}; cw.keys={}; cw.strong=cw.u.cred?cw.u.cred.strong:false;
  const el=$('#claw'); el.hidden=false; el.className='opening'; document.body.classList.add('cwOn'); setTimeout(()=>{ if(cw.active) el.className='on'; },950); wake(); Snd.click(); Snd.whoosh(); renderHUD();
  cw.pile.forEach((p,i)=>{ p.dy=1.1+((i*.37)%1)*.9; });
  cwSize(); setTimeout(cwSize,80); setTimeout(cwSize,1000); cw.raf=cw.raf||requestAnimationFrame(cwLoop); cwPaint(); cwMsg(cw.u.cred?'Your paid play is waiting. Press PLAY':'Insert a coin to play');
  cwTw(1000,k=>{ cw.hub=CW_RAIL-.02+(CW_REST-CW_RAIL+.02)*k; },cwEase.back);
  if(cw.u.pend) setTimeout(()=>{ if(cw.active&&!cw.busy&&cw.u.pend){ cw.busy=true; cwAward().then(()=>{ cw.busy=false; cwPaint(); }); } },1100);
  for(let i=0;i<6;i++) setTimeout(()=>Snd.tone(330*Math.pow(2,i/6),.16,'triangle',.05),150+i*80); }
function cwClose(){ if(!cw.active) return; if(cw.busy&&cw.phase!=='aim'){ toast('Wait for the claw to finish'); Snd.err(); return; }
  if(cw.phase==='aim'){ toast('Your play is saved for later'); cw.busy=false; cw.phase='idle'; $('#cwTimer').classList.remove('on','low'); $('#cwWin').classList.remove('play'); }
  cwPersist(); const el=$('#claw'); el.className='closing'; Snd.click(); Snd.whoosh(); setTimeout(()=>{ el.hidden=true; el.className=''; cw.active=false; cw.tw=[]; document.body.classList.remove('cwOn'); $('#cwOver').className='cwOver'; $('#cwOver').innerHTML=''; renderHUD(); cwTile(); },700); }
function cwTile(){ const e=$('#gCwStat'); if(!e) return; const u=cwSane(ui.cw); e.textContent=u.wins.toLocaleString('en-US')+' prizes won'; }
{ const g=$('.games'); if(g&&!$('#gCw')){ const a=document.createElement('button'); a.className='gtile gwide'; a.id='gCw';
  a.innerHTML='<div class="gart"><svg viewBox="0 0 120 70" width="120" height="70" aria-hidden="true"><rect x="3" y="2" width="114" height="66" rx="9" fill="#3b1152" stroke="#ff8fd0" stroke-width="3"/><path d="M8 11H112" stroke="#d9a441" stroke-width="3"/><g class="cwIco"><path d="M60 11V27" stroke="#cfd6ea" stroke-width="2"/><rect x="54" y="25" width="12" height="8" rx="3" fill="#e9ecf8"/><path d="M55 32q-11 6-6 17M65 32q11 6 6 17M60 33v10" fill="none" stroke="#e9ecf8" stroke-width="3" stroke-linecap="round"/></g><g fill="#e9b06a"><path d="M24 50l3-12 8 7zM46 50l-3-12-8 7z"/><circle cx="35" cy="55" r="12"/></g><g fill="#a9aeb9"><path d="M75 52l3-12 8 7zM97 52l-3-12-8 7z"/><circle cx="86" cy="57" r="12"/></g><g fill="#2a1a10"><circle cx="31" cy="53" r="2"/><circle cx="39" cy="53" r="2"/><circle cx="82" cy="55" r="2"/><circle cx="90" cy="55" r="2"/></g></svg></div><div class="gtxt"><b>Claw Machine</b><span>Grab a plush cat, get paid</span><em id="gCwStat"></em></div>';
  g.appendChild(a); a.onclick=()=>cwOpen(); cwTile(); } }
window.CWU={open:cwOpen,state:cw};
