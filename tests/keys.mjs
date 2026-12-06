// Prueba de persistencia de llaves FALSAS en todos los proveedores. Nunca imprime el valor de una llave.
import { chromium } from '/home/box/tools/rea/node_modules/playwright-core/index.mjs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const URL0=process.env.URL||'http://localhost:8766/';
const MODE=process.env.MODE||'grupo'; // grupo | bff | rosa
const PROV={ groq:{n:5,pre:'gsk_FAKE',url:'https://console.groq.com/keys'},
  openrouter:{n:2,pre:'sk-or-FAKE',url:'https://openrouter.ai/settings/keys'},
  cohere:{n:1,pre:'cohFAKE',url:'https://dashboard.cohere.com/api-keys'},
  aihubmix:{n:1,pre:'sk-hubFAKE',url:'https://console.aihubmix.com/workspaces/default/keys'},
  gemini:{n:4,pre:'AIzaFAKE',url:'https://aistudio.google.com/apikey'} };
const fake=(id,i)=>`${PROV[id].pre}${id}${i}AAAAAAAAAAAAAAAAAAAA`;
const OTHER_NS=MODE==='grupo'?'bff_':'bffs_';

const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
const ctx=await b.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true,locale:'es-MX'});
await ctx.addInitScript(([ns])=>{ if(!localStorage.getItem(ns+'groq')) localStorage.setItem(ns+'groq', JSON.stringify('gsk_OTHERSITEKEYDONOTTOUCH99999999')); },[OTHER_NS]);
const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto(URL0,{waitUntil:'load'}); await sleep(MODE==='grupo'?800:3500);
const hook=MODE==='grupo'?'__bffs':'__bff';
async function openSettings(){
  if(MODE==='grupo') await p.click('#gear');
  else { await p.evaluate(()=>{ const l=document.querySelector('#loader'); if(l) l.classList.add('out'); }); await p.click('#btnMore'); }
  await sleep(600);
}
await openSettings();
let fail=[];
// campos y enlaces
for(const [id,c] of Object.entries(PROV)){
  const n=await p.$$eval(`input[data-k="${id}"]`,e=>e.length); if(n!==c.n) fail.push(`campos ${id}=${n}`);
  const href=await p.$$eval(`input[data-k="${id}"]`,(els)=>els.map(e=>{const a=e.closest('.kb').querySelector('a.kget'); return a?[a.getAttribute('href'),a.target]:null;}));
  if(href.some(h=>!h||h[0]!==c.url||h[1]!=='_blank')) fail.push('enlace '+id);
}
console.log('campos+enlaces:', fail.length?fail.join(','):'OK (5 proveedores, enlace Sacar llave target=_blank en cada campo)');
// llenar 2 de groq (o el max), 2 openrouter, 1 cohere, 1 aihubmix, 2 gemini
const fill={groq:2,openrouter:2,cohere:1,aihubmix:1,gemini:2};
for(const [id,k] of Object.entries(fill)) for(let i=0;i<k;i++) await p.fill(`input[data-k="${id}"][data-i="${i}"]`, fake(id,i));
await p.click(MODE==='grupo'?'#kSave':'#sSave'); await sleep(500);
const msg=((await p.textContent('#kMsg'))||'').trim();
const st1=await p.evaluate(h=>window[h].keysStatus(),hook);
console.log('mensaje:', msg.includes('Guardado')?'Guardado ✓':'NO:'+msg.slice(0,60));
console.log('own tras guardar:', JSON.stringify(st1.own));
await p.reload({waitUntil:'load'}); await sleep(MODE==='grupo'?800:3500);
const st2=await p.evaluate(h=>window[h].keysStatus(),hook);
await openSettings();
const masked=await p.$$eval('input[data-k]',e=>e.filter(i=>i.value.startsWith('••')).length);
// el valor guardado coincide exactamente con lo pegado (comprobado sin imprimir)
const ns=MODE==='grupo'?'bffs_':MODE==='bff'?'bff_':'bffrosa_';
const match=await p.evaluate(([ns,fill,pre])=>{ for(const id of Object.keys(fill)){ const arr=JSON.parse(localStorage.getItem(ns+id+'_keys')||'[]'); if(arr.length!==fill[id]) return 'cuenta '+id; for(let i=0;i<arr.length;i++) if(arr[i]!==`${pre[id]}${id}${i}AAAAAAAAAAAAAAAAAAAA`) return 'valor '+id+i; } return 'ok'; },[ns,fill,Object.fromEntries(Object.entries(PROV).map(([k,v])=>[k,v.pre]))]);
const otherOk=await p.evaluate(([ns])=>{ const v=JSON.parse(localStorage.getItem(ns+'groq')||'null'); return typeof v==='string'&&v.startsWith('gsk_OTHER'); },[OTHER_NS]);
console.log('tras recargar own:', JSON.stringify(st2.own), '| campos enmascarados:', masked, '| valores iguales:', match, '| llave de otro sitio intacta:', MODE==='bff'?'n/a':otherOk);
const sameOwn=JSON.stringify(st1.own)===JSON.stringify(st2.own)&&Object.entries(fill).every(([k,v])=>st2.own[k]===v);
const ok=!fail.length && msg.includes('Guardado') && sameOwn && masked===8 && match==='ok' && (MODE==='bff'||otherOk);
console.log(errs.length?('PAGEERR '+errs.join('|')):'sin errores de pagina'); console.log(ok?'PASS':'FAIL');
await b.close(); process.exit(ok?0:1);
