/* ============================== OFFLINE BUILD ============================== */
/* The test build has no network code at all: no accounts, no leaderboards, no Firebase. These stubs keep the shared game code happy and give the admin-only Mega machine a lobby tile so every game can be tested. */
window.__olGate=cb=>true;
function olSchedule(){} function acctSchedule(){} function livePush(){} function olLocked(){ return false; } const olNick=()=>'Player';
{ const b=$('#olBtn'); if(b) b.remove(); const s=$('#olStat'); if(s){ s.textContent='Offline test build'; s.className='olstat'; } }
{ const g=$('.games'); if(g&&!$('#gMg')){ const a=document.createElement('button'); a.className='gtile gwide'; a.id='gMg';
  a.innerHTML='<div class="gart"><svg viewBox="0 0 120 70" width="120" height="70"><rect x="2" y="2" width="116" height="66" rx="10" fill="#10122a" stroke="#7fd0ff" stroke-width="3"/>'+Array.from({length:12},(_,i)=>`<use href="#s-${['SEVEN','DIAMOND','CROWN','BELL'][i%4]}" x="${8+(i%6)*17}" y="${i<6?10:36}" width="15" height="24"/>`).join('')+'</svg></div><div class="gtxt"><b>Mega machine</b><span>20 &times; 50 reels, free spin gift</span><em id="gMgStat">Test build: 50 free spins</em></div>';
  g.appendChild(a); a.onclick=()=>{ wake(); Snd.click(); if(typeof gmBusy==='function'&&gmBusy()) return; megaOffer(50); }; } }
/* the shared slot code reads a few admin and online globals: neutral versions so nothing throws */
const ADM={t0:Date.now(),q:[],pj:null,lock:false,cine:null,roster:new Map(),sel:null,discreet:true,seen:new Set(),peer:null,cmdSig:'',view:null,fxBusy:false}; let CINE_MS=0;
function olAdmin(){ return false; } function olFeed(){} function olRetire(){} function admTakeForce(){ return null; } function admCineSpin(){} function openOnline(){ toast('Leaderboards are not in the offline test build'); }
function acctLogin(){ toast('Accounts are not in the offline test build'); } function acctConfirm(){ toast('There is no account in the offline test build'); }
