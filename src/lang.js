/* ============================== LANGUAGE (Russian by default) ============================== */
/* The game's texts are written in English all over the code. Instead of touching every string, this layer translates the DOM as it changes: exact phrases and {1}-{2} patterns come from lang_ru.tsv. The English original of every node is remembered, so switching back to English restores it exactly. */
const i18nCur=()=>{ try{ return ui.lang==='en'?'en':'ru'; }catch(e){ return 'ru'; } };
const I18N={lang:'ru',exact:new Map(),lower:new Map(),pats:[],cache:new Map(),orig:new WeakMap(),mine:new WeakMap(),aOrig:new WeakMap(),aMine:new WeakMap(),seen:new Set(),on:false};
const I18N_ATTR=['title','aria-label','placeholder','alt'];
(function(){ for(const [k,v] of RU_PAIRS){ if(k.indexOf('{')>=0){ const ix=[]; const re=k.replace(/[.*+?^$()|[\]\\]/g,'\\$&').replace(/\{(\d+)\}/g,(m,d)=>{ ix.push(+d); return '(.+?)'; }); try{ I18N.pats.push({re:new RegExp('^'+re+'$','s'),reI:new RegExp('^'+re+'$','si'),ix,to:v,w:k.replace(/\{\d+\}/g,'').length}); }catch(e){} } else { I18N.exact.set(k,v); I18N.lower.set(k.toLowerCase(),v); } } })();
const i18nHasWords=s=>/[A-Za-z]{2}/.test(s);
const i18nCaps=s=>s===s.toUpperCase()&&s!==s.toLowerCase();
function i18nTrCore(k,depth){ let r=I18N.exact.get(k); if(r!==undefined) return r; const caps=i18nCaps(k);
  if(caps||/^[A-Z]/.test(k)){ const lk=k.toLowerCase(); const l=I18N.lower.get(lk); if(l!==undefined) return caps?l.toUpperCase():l; }
  for(const p of I18N.pats){ const m=k.match(caps?p.reI:p.re); if(!m) continue; const parts=m.slice(1); let ok=true; const tr=parts.map(g=>{ if(!i18nHasWords(g)) return g; const t=depth>3?undefined:i18nTrCore(g.trim(),depth+1); if(t===undefined){ if(/\s/.test(g.trim())){ ok=false; } return g; } const lead=g.match(/^\s*/)[0], trail=g.match(/\s*$/)[0]; return lead+(i18nCaps(g.trim())&&!i18nCaps(t)?t.toUpperCase():t)+trail; });
    if(!ok) continue; return p.to.replace(/\{(\d+)\}/g,(x,d)=>{ const g=tr[p.ix.indexOf(+d)]; return g===undefined?'':g; }); }
  return undefined; }
function i18nTr(s,depth){ depth=depth||0; if(!s||!i18nHasWords(s)) return s; const c=I18N.cache.get(s); if(c!==undefined) return c; if(s.indexOf('\n')>=0&&s.trim().indexOf('\n')>=0){ const r=s.split('\n').map(x=>i18nTr(x,depth)).join('\n'); I18N.cache.set(s,r); return r; } const lead=s.match(/^\s*/)[0], trail=s.match(/\s*$/)[0], k=s.trim(); let r=i18nTrCore(k,depth);
  if(r===undefined){ if(I18N.seen.size<6000&&i18nHasWords(k)) I18N.seen.add(k); r=s; } else { r=(lead+r+trail); const caps=i18nCaps(k); if(caps&&!i18nCaps(r.trim())) r=lead+r.trim().toUpperCase()+trail; }
  if(I18N.cache.size>8000) I18N.cache.clear(); I18N.cache.set(s,r); return r; }
function i18nText(n){ if(n.parentNode&&(n.parentNode.nodeName==='SCRIPT'||n.parentNode.nodeName==='STYLE'||n.parentNode.nodeName==='TEXTAREA')) return; let o=I18N.orig.get(n); const cur=n.data; if(o===undefined||cur!==I18N.mine.get(n)){ o=cur; I18N.orig.set(n,o); }
  const out=I18N.lang==='ru'?i18nTr(o):o; I18N.mine.set(n,out); if(out!==cur) n.data=out; }
function i18nAttrs(el){ for(const a of I18N_ATTR){ if(!el.hasAttribute||!el.hasAttribute(a)) continue; let o=I18N.aOrig.get(el); if(!o){ o={}; I18N.aOrig.set(el,o); } let m=I18N.aMine.get(el); if(!m){ m={}; I18N.aMine.set(el,m); } const cur=el.getAttribute(a); if(o[a]===undefined||cur!==m[a]) o[a]=cur; const out=I18N.lang==='ru'?i18nTr(o[a]):o[a]; m[a]=out; if(out!==cur) el.setAttribute(a,out); } }
function i18nWalk(root){ if(!root) return; if(root.nodeType===3){ i18nText(root); return; } if(root.nodeType!==1&&root.nodeType!==11) return; if(root.nodeType===1) i18nAttrs(root); const tw=document.createTreeWalker(root,5); let n; while((n=tw.nextNode())){ if(n.nodeType===3) i18nText(n); else i18nAttrs(n); } }
let I18N_OB=null;
function i18nApply(){ I18N.lang=(typeof ui!=='undefined'&&ui.lang==='en')?'en':'ru'; document.documentElement.lang=I18N.lang; I18N.cache.clear(); i18nWalk(document.body); i18nTitle();
  if(!I18N_OB){ I18N_OB=new MutationObserver(ms=>{ for(const m of ms){ if(m.type==='childList'){ m.addedNodes.forEach(n=>i18nWalk(n)); } else if(m.type==='characterData'){ i18nText(m.target); } else if(m.type==='attributes'){ i18nAttrs(m.target); } } }); I18N_OB.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:I18N_ATTR}); } }
function i18nTitle(){ if(!I18N.t0) I18N.t0=document.title; document.title=I18N.lang==='ru'?(i18nTr(I18N.t0)):I18N.t0; }
/* for text that is drawn on a canvas or built outside the DOM */
const trx=s=>i18nCur()==='ru'?i18nTr(s):s;
I18N.pats.sort((a,b)=>b.w-a.w);
window.I18N=I18N; window.i18nApply=i18nApply;
