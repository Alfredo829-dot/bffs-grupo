// Prueba de persistencia de llaves FALSAS. Nunca imprime el valor de una llave.
import { chromium } from '/home/box/tools/rea/node_modules/playwright-core/index.mjs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const URL0=process.env.URL||'http://localhost:8766/';
const MODE=process.env.MODE||'grupo'; // grupo | bff | rosa
const FAKE_G=['gsk_FAKEKEYTESTAAA1111111111111111','gsk_FAKEKEYTESTBBB2222222222222222'];
const FAKE_M=['AIzaSyFakeTestKeyAAA11111111111111','AIzaSyFakeTestKeyBBB22222222222222'];
const OTHER='gsk_OTHERSITEKEYDONOTTOUCH99999999';

const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
const ctx=await b.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true,locale:'es-MX'});
await ctx.addInitScript((other)=>{
  // llave de OTRO sitio: no se debe pisar al guardar aquí
  if(!localStorage.getItem('bff_groq')) localStorage.setItem('bff_groq', JSON.stringify(other));
}, OTHER);
const p=await ctx.newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto(URL0,{waitUntil:'load'}); await sleep(MODE==='grupo'?800:3500);

async function openSettings(){
  if(MODE==='grupo'){ await p.click('#gear'); await sleep(400); }
  else {
    // cerrar loader si sigue
    await p.evaluate(()=>{ const l=document.querySelector('#loader'); if(l) l.classList.add('out'); });
    await sleep(200);
    await p.click('#btnMore'); await sleep(600);
  }
}
await openSettings();
const nG=await p.$$eval('input[data-groq]',e=>e.length);
const nM=await p.$$eval('input[data-gem]',e=>e.length);
if(nG!==5||nM!==4) { console.log('FAIL campos',nG,nM); await b.close(); process.exit(1); }

for(let i=0;i<FAKE_G.length;i++){ await p.fill(`input[data-groq="${i}"]`, FAKE_G[i]); }
for(let i=0;i<FAKE_M.length;i++){ await p.fill(`input[data-gem="${i}"]`, FAKE_M[i]); }
const btn=MODE==='grupo'?'#kSave':'#sSave';
await p.click(btn); await sleep(500);
const msg=(await p.textContent('#kMsg')||'').trim();
const hook=MODE==='grupo'?'__bffs':'__bff';
const st1=await p.evaluate(h=>window[h]&&window[h].keysStatus&&window[h].keysStatus(), hook);
const otherStill=await p.evaluate(()=>JSON.parse(localStorage.getItem('bff_groq')||'null')==='gsk_OTHERSITEKEYDONOTTOUCH99999999' || (JSON.parse(localStorage.getItem('bff_groq')||'null')||'').startsWith('gsk_OTHER'));
// after grupo save, other prefix must remain. For MODE=bff, we just saved into bff_groq so it WILL change — skip that check.
const expectKeepOther=MODE!=='bff';

console.log('msg:', msg.includes('Guardado')?'Guardado ✓':'NO_MSG:'+msg.slice(0,80));
console.log('after save:', JSON.stringify(st1));
console.log('other prefix intact:', expectKeepOther? otherStill : 'n/a (this IS the bff site)');

await p.reload({waitUntil:'load'}); await sleep(MODE==='grupo'?800:3500);
const st2=await p.evaluate(h=>window[h]&&window[h].keysStatus&&window[h].keysStatus(), hook);
await openSettings();
const maskedG=await p.$$eval('input[data-groq]',e=>e.filter(i=>i.value.startsWith('••')).length);
const maskedM=await p.$$eval('input[data-gem]',e=>e.filter(i=>i.value.startsWith('••')).length);
const msg2=(await p.textContent('#kMsg')||'').trim();
const other2=await p.evaluate(()=>{ const v=JSON.parse(localStorage.getItem('bff_groq')||'null'); return typeof v==='string' && v.startsWith('gsk_'); });

console.log('after reload:', JSON.stringify(st2));
console.log('masked groq/gemini:', maskedG, maskedM);
console.log(errs.length?('PAGEERR '+errs.join(' | ')):'sin errores de pagina');

const ok= msg.includes('Guardado') && st1 && st1.groqOwn>=2 && st1.gemOwn>=2 && st1.groqOk && st1.gemOk
  && st2 && st2.groqOwn===st1.groqOwn && st2.gemOwn===st1.gemOwn && st2.groqOk && st2.gemOk
  && maskedG>=2 && maskedM>=2
  && (!expectKeepOther || otherStill);
console.log(ok?'PASS':'FAIL');
await b.close();
process.exit(ok?0:1);
