import { chromium } from '/home/box/tools/rea/node_modules/playwright-core/index.mjs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
const ctx=await b.newContext({viewport:{width:412,height:915},isMobile:true,locale:'es-MX'});
const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(([g,m,adult])=>{ localStorage.setItem('bffs_groq',JSON.stringify(g)); localStorage.setItem('bffs_gemini',JSON.stringify(m)); localStorage.setItem('bffs_cfg',JSON.stringify({auto:true,adult})); },[process.env.GROQ_API_KEY||'',process.env.GEMINI_API_KEY||'',process.env.ADULT==='1']);
await p.goto('http://localhost:8766/'); await sleep(600);
if(process.env.MODE==='auto'){ p.evaluate(()=>window.__bffs.autoBurst()); await sleep(1000); await p.fill('#txt','x'); await p.fill('#txt',''); await sleep(34000); }
else { await p.fill('#txt',process.env.Q); await p.click('#send'); await sleep(40000); }
console.log((await p.$$eval('.m',e=>e.slice(2).map(x=>x.className.replace('m ','')+' | '+x.innerText.replace(/\n/g,' ')))).join('\n')); console.log(errs.join('\n')||'sin errores'); await b.close();
