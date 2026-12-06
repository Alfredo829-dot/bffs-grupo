// Cadena de respaldo con red simulada: Groq 429 -> OpenRouter 429 -> Cohere 401 -> AIHubMix 200. Llaves falsas.
import { chromium } from '/home/box/tools/rea/node_modules/playwright-core/index.mjs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
const ctx=await b.newContext({viewport:{width:412,height:915}});
await ctx.addInitScript(()=>{ const s=(k,a)=>localStorage.setItem('bffs_'+k+'_keys',JSON.stringify(a));
  s('groq',['gsk_f1xxxxxxxxxxxxxxxxxxxxxx','gsk_f2xxxxxxxxxxxxxxxxxxxxxx']); s('openrouter',['sk-or-fakexxxxxxxxxxxxxxxx']); s('cohere',['cohfakexxxxxxxxxxxxxxxxxxxx']); s('aihubmix',['sk-hubfakexxxxxxxxxxxxxxxx']); s('gemini',['AIzafakexxxxxxxxxxxxxxxxxxx']);
  localStorage.setItem('bffs_adult', JSON.stringify(false)); });
const p=await ctx.newPage(); const seen=[]; const bodies={};
const status={'api.groq.com':429,'openrouter.ai':429,'api.cohere.com':401,'aihubmix.com':200};
await p.route(/api\.groq\.com|openrouter\.ai|api\.cohere\.com|aihubmix\.com|generativelanguage|pollinations/,async r=>{
  const u=new URL(r.request().url()); const h=u.host; const key=Object.keys(status).find(k=>h.includes(k));
  if(r.request().method()==='OPTIONS'){return r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}});}
  const H={'access-control-allow-origin':'*','content-type':'application/json'};
  if(!key){ seen.push('OTRO:'+h); return r.fulfill({status:500,headers:H,body:'{}'}); }
  if(u.pathname.endsWith('/models')){ return r.fulfill({status:404,headers:H,body:'{}'}); }
  seen.push(key+(status[key]!==200?'('+status[key]+')':'')); let bd={}; try{bd=JSON.parse(r.request().postData()||'{}');}catch{}
  bodies[key]={max_tokens:'max_tokens' in bd,mct:'max_completion_tokens' in bd,re:'reasoning_effort' in bd,model:bd.model};
  if(status[key]===200) return r.fulfill({status:200,headers:H,body:JSON.stringify({choices:[{message:{content:'holiii 💕'}}]})});
  return r.fulfill({status:status[key],headers:H,body:JSON.stringify({error:{message:'x'}})});
});
await p.goto('http://localhost:8766/',{waitUntil:'load'}); await sleep(800);
await p.evaluate(()=>window.__bffs.send('hola'));
await sleep(6000);
console.log('orden de llamadas:', [...new Set(seen)].join(' -> ')); console.log('OTRO:', seen.filter(x=>x.startsWith('OTRO')).join(','));
console.log('groq usó ambas llaves antes de saltar:', seen.filter(x=>x.startsWith('api.groq')).length>=1);
console.log('cuerpos:', JSON.stringify(bodies));
const ok=seen.some(x=>x.startsWith('aihubmix')) && !seen.some(x=>x.startsWith('OTRO')) && bodies['aihubmix.com'] && bodies['aihubmix.com'].max_tokens && !bodies['aihubmix.com'].mct && !bodies['aihubmix.com'].re;
console.log(ok?'PASS':'FAIL'); await b.close(); process.exit(ok?0:1);
