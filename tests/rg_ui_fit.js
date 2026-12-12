const {chromium}=require('playwright');
const VPS=[[320,568],[360,640],[375,667],[390,740],[390,844],[412,915],[430,932],[768,1024],[1280,720]];
(async()=>{ const b=await chromium.launch();
for(const [w,h] of VPS){ const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:1,hasTouch:true}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://127.0.0.1:9912/off.html#nointro'); await p.waitForTimeout(700);
await p.evaluate(()=>document.querySelector('#gSlots').click()); await p.waitForTimeout(1000);
const chip=await p.evaluate(()=>{ const c=document.querySelector('#chRogue').getBoundingClientRect(); return [Math.round(c.left),Math.round(c.top),Math.round(c.right),Math.round(c.bottom),innerWidth,innerHeight]; });
await p.evaluate(()=>document.querySelector('#chRogue').click()); await p.waitForTimeout(1800);
await p.evaluate(()=>document.querySelector('#rgGo').click()); await p.waitForTimeout(5200);
const r=await p.evaluate(()=>{ const cab=document.querySelector('#rgCab').getBoundingClientRect(), st=document.querySelector('.rgStage').getBoundingClientRect(); return {cab:[cab.left,cab.top,cab.right,cab.bottom].map(Math.round),stage:[st.left,st.top,st.right,st.bottom].map(Math.round),scale:window.RGU.state.scale.toFixed(2),ovx:document.documentElement.scrollWidth>innerWidth}; });
const ok=r.cab[0]>=r.stage[0]-1&&r.cab[2]<=r.stage[2]+1&&r.cab[1]>=r.stage[1]-1&&r.cab[3]<=r.stage[3]+1;
console.log(w+'x'+h,ok?'fits':'OVERFLOW',JSON.stringify(r),'chip',chip.join(','),errs.length?errs:'');
await p.screenshot({path:`/tmp/rgfit_${w}x${h}.png`}); await p.close(); }
await b.close();})();
