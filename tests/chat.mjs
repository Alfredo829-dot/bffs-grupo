// Prueba headless: ronda de chat real. Las llaves salen del entorno (nunca se imprimen).
import { chromium } from '/home/box/tools/rea/node_modules/playwright-core/index.mjs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const URL0=process.env.URL||'http://localhost:8766/';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
const ctx=await b.newContext({viewport:{width:412,height:915},deviceScaleFactor:2,isMobile:true,hasTouch:true,locale:'es-MX'});
const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
const net=[]; p.on('response',r=>{ const u=r.url(); if(/groq|googleapis/.test(u)) net.push(r.status()+' '+(u.includes('groq')?'groq':'gemini')+' '+(u.match(/models\/([^:?]+)/)?.[1]||'')); });
await p.addInitScript(([g,m,adult])=>{ if(g) localStorage.setItem('bffs_groq',JSON.stringify(g)); if(m) localStorage.setItem('bffs_gemini',JSON.stringify(m)); if(adult) localStorage.setItem('bffs_cfg',JSON.stringify({adult:true,auto:false})); else localStorage.setItem('bffs_cfg',JSON.stringify({auto:false})); },[process.env.GROQ_API_KEY||'',process.env.GEMINI_API_KEY||'',process.env.ADULT==='1']);
await p.goto(URL0,{waitUntil:'load'}); await sleep(800);
const msgs=process.env.MSGS?JSON.parse(process.env.MSGS):['qué onda chicas, se me descompuso la moto otra vez','Nieve tú qué piensas, le echo ganas o la vendo?'];
for(const q of msgs){ console.error('send',q); const n0=await p.$$eval('.m',e=>e.length); await p.fill('#txt',q); await p.click('#send');
  for(let i=0;i<90;i++){ await sleep(1000); const busy=await p.evaluate(()=>!!document.querySelector('.typing')); const n=await p.$$eval('.m',e=>e.length); if(n>n0+1 && !busy){ await sleep(2500); if(!(await p.evaluate(()=>!!document.querySelector('.typing')))) break; } } }
console.error('done sending'); const out=await p.$$eval('.m',e=>e.map(x=>x.className.replace('m ','')+' | '+x.innerText.replace(/\n/g,' ')));
console.log(out.join('\n')); console.log('models:',JSON.stringify(await p.evaluate(()=>window.__bffs.lastModel)));
console.log('net:',net.join(', ')); console.log(errs.join('\n')||'sin errores');
await p.screenshot({path:process.env.SHOT||'screens/grupo.png'}); await b.close();
