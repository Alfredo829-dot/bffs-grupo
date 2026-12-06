import { LS, complete, guard, minorSignal, INTENSE_RULES, provKey, groqKeys, geminiKeys, ownGroqKeys, ownGeminiKeys, setGroqKeys, setGeminiKeys, cleanKey, provErrText, MAX_GROQ, MAX_GEMINI } from './ai.js';
import { GIRLS, IDS, GROUP_NAME, USER_LABEL, AUTO, MAX_EXTRA } from './config.js';
import { planRound, otherOf, wantsExtra, buildMessages, cleanReply, isSkip, mentions, shuffle } from './group.js';

const $ = s => document.querySelector(s);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const pick = a => a[Math.floor(Math.random() * a.length)];
const VERSION = '1.0.1';
let keySaveMsg='';

// ---------- config guardada (solo en este dispositivo) ----------
let cfg = Object.assign({ adult:false, intense:false, auto:AUTO.enabled, names:{} }, LS.get('bffs_cfg', {}));
for (const id of IDS) { GIRLS[id].defName = GIRLS[id].name; if (cfg.names[id]) GIRLS[id].name = cfg.names[id]; }
const saveCfg = () => LS.set('bffs_cfg', cfg);
let hist = LS.get('bffs_hist', []);
const saveHist = () => LS.set('bffs_hist', hist.filter(m => m.role !== 'sys').slice(-60));
const summaries = id => LS.get('bffs_sum_' + id, '');
let userCount = LS.get('bffs_ucount', 0);

// ---------- pantalla / teclado ----------
// Capa de personajes: alto fijo = el mayor alto visto (no se encoge con el teclado).
let maxH = 0, lastW = 0;
function fixBgHeight() { const h = window.innerHeight, w = window.innerWidth; if (w !== lastW) { maxH = 0; lastW = w; } if (h > maxH) { maxH = h; document.documentElement.style.setProperty('--appH', maxH + 'px'); } }
// Barra: con interactive-widget=resizes-content el viewport ya se encoge y fixed bottom:0 queda arriba del teclado.
// Si el navegador (Custom Tab) NO lo respeta y el teclado se superpone, visualViewport dice cuánto taparon: --kb.
function fixKb() {
  const vv = window.visualViewport; if (!vv) return;
  const layoutH = document.documentElement.clientHeight;
  const covered = Math.max(0, Math.round(layoutH - (vv.height + vv.offsetTop)));
  document.documentElement.style.setProperty('--kb', (covered > 40 ? covered : 0) + 'px');
}
const onResize = () => { fixBgHeight(); fixKb(); const b = $('#msgs'); b.scrollTop = b.scrollHeight; };
fixBgHeight(); fixKb();
window.addEventListener('resize', onResize); window.addEventListener('orientationchange', () => setTimeout(onResize, 300));
if (window.visualViewport) { visualViewport.addEventListener('resize', onResize); visualViewport.addEventListener('scroll', fixKb); }
window.addEventListener('scroll', () => window.scrollTo(0, 0));

// ---------- render ----------
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;' }[c]));
const hhmm = t => new Date(t).toLocaleTimeString('es-MX', { hour:'2-digit', minute:'2-digit' });
function bubbleEl(m) {
  const el = document.createElement('div');
  if (m.role === 'user') { el.className = 'm me'; el.innerHTML = `${esc(m.content)}<span class="meta">${hhmm(m.ts)} <span style="color:#22f0ff">✓✓</span></span>`; }
  else if (m.role === 'girl') { const g = GIRLS[m.id]; el.className = `m her ${m.id}`; el.innerHTML = `<span class="nm">${esc(g.name)}</span>${esc(m.content)}<span class="meta">${hhmm(m.ts)}</span>`; }
  else { el.className = 'm sys'; el.textContent = m.content; }
  return el;
}
function push(m) { m.ts = m.ts || Date.now(); hist.push(m); if (m.role !== 'sys') saveHist(); const box = $('#msgs'); const t = box.querySelector('.typing'); const el = bubbleEl(m); box.insertBefore(el, t); requestAnimationFrame(() => box.scrollTop = box.scrollHeight); return m; }
function render() { const box = $('#msgs'); box.innerHTML = ''; for (const m of hist) box.appendChild(bubbleEl(m)); box.scrollTop = box.scrollHeight; }
function setTyping(id) {
  const box = $('#msgs'); let t = box.querySelector('.typing');
  $('#cstatus').textContent = id ? `${GIRLS[id].name} está escribiendo…` : 'en línea •';
  if (id) { if (!t) { t = document.createElement('div'); t.className = 'typing'; box.appendChild(t); } t.innerHTML = `<b style="color:${GIRLS[id].color}">${esc(GIRLS[id].name)}</b><i></i><i></i><i></i>`; box.scrollTop = box.scrollHeight; }
  else if (t) t.remove();
}
function syncHeader() { $('#gname').textContent = GROUP_NAME; $('#btnAuto').classList.toggle('on', !!cfg.auto); }

// ---------- prompts por chica ----------
function renamed(text) { let t = text; for (const id of IDS) { const g = GIRLS[id]; if (g.name !== g.defName) t = t.split(g.defName).join(g.name); } return t; }
function systemFor(id) {
  const g = GIRLS[id], o = GIRLS[otherOf(id, GIRLS)];
  const group = `\nCHAT DE GRUPO: estás en el grupo de WhatsApp «${GROUP_NAME}» con ${USER_LABEL} (el usuario) y tu amiga ${o.name} (${o.short}). Tú eres ${g.name}. Los mensajes de los demás te llegan con su nombre al inicio («${USER_LABEL}: …», «${o.name}: …»); TÚ escribes SOLO tu mensaje, sin poner tu nombre al inicio, sin hablar por los demás y sin inventar lo que dicen. Un solo mensaje por turno. Puedes contestarle a ${USER_LABEL === 'Él' ? 'él' : USER_LABEL}, reaccionar a lo que dijo ${o.name}, picarla, darle la razón o llevarle la contraria. No repitas lo que ya dijo ella. Tienes TU propia opinión y TU propia forma de hablar, distinta a la de ${o.name}.`;
  const mem = summaries(id);
  const ctx = `\nAhora: ${new Date().toLocaleString('es-MX', { weekday:'long', hour:'2-digit', minute:'2-digit' })}. Escriben por WhatsApp desde el cel.` + (mem ? `\nLo que recuerdas de la plática (tu propia memoria):\n${mem}` : '');
  const sys = g.persona(g.name) + (cfg.adult ? g.adultRules(g.name) : '') + (cfg.adult && cfg.intense ? INTENSE_RULES : '') + group + ctx + '\nRECORDATORIO DE ESTILO: ' + g.reminder;
  return renamed(sys);
}
const gOpts = id => { const g = GIRLS[id], mode = cfg.adult ? 'adult' : 'normal'; return { adult:!!cfg.adult, order:g.order[mode], prefs:g.prefs[mode], max:260, temperature:1, timeout:8000 }; };

// una llamada separada por mensaje de cada chica
const warned = new Set();
function warnErrs(errs) { for (const e of errs || []) { const k = e.prov + ':' + e.status; if (warned.has(k)) continue; warned.add(k); push({ role:'sys', content:'⚠️ ' + provErrText(e) }); } }
async function girlSpeak(id, note, extra = false) {
  setTyping(id); await sleep(500 + Math.random() * 700);
  const msgs = buildMessages(id, hist, GIRLS, USER_LABEL, systemFor(id), note);
  let out = null;
  try {
    const r = await complete(msgs, gOpts(id)); warnErrs(r.errs);
    if (r.refused) out = { text:pick(GIRLS[id].deflect), via:r.via }; else out = { text:cleanReply(r.text, GIRLS, USER_LABEL), via:r.via, model:r.model };
  } catch (e) { warnErrs(e.errs); if (e.wait || e.status===429) { const err=e; err.rate=true; throw err; } out = null; }
  setTyping(null);
  if (!out || (extra && isSkip(out.text)) || !out.text) return null;
  const m = push({ role:'girl', id, content:out.text, via:out.via, model:out.model });
  speak(out.text, id);
  lastModel[id] = (out.via || '') + ':' + (out.model || ''); return m;
}
export const lastModel = {};

// ---------- turno de Alfredo ----------
let busy = false, pending = false, lastUserAt = Date.now(), autoStop = false;
let autoBursts = 0, autoMsgs = 0;
const lastUserText = () => { const u = []; for (let i = hist.length - 1; i >= 0 && hist[i].role !== 'girl'; i--) if (hist[i].role === 'user') u.unshift(hist[i].content); return u.join('\n'); };

async function send(text) {
  text = text.trim(); if (!text) return;
  lastUserAt = Date.now(); autoStop = true; if (window.speechSynthesis) speechSynthesis.cancel();
  push({ role:'user', content:text }); userCount++; LS.set('bffs_ucount', userCount);
  if (busy) { pending = true; return; }
  busy = true;
  try { await turn(); while (pending) { pending = false; await turn(); } } catch(e){ if(e&& (e.rate||e.wait||e.status===429)){ const w=Math.min(60,Math.max(20,+e.wait||20)); if(!warned.has('rate')){ warned.add('rate'); push({role:'sys',content:'⏳ Límite de la IA por ahora; en '+w+'s reintento sola si siguen platicando.'}); } } }
  finally { busy = false; autoStop = false; lastUserAt = Date.now(); }
  if (userCount % 6 === 0) updateSummaries();
}
async function turn() {
  const text = lastUserText(); if (!text) return;
  const minorInAdult = cfg.adult && minorSignal(text, true);
  if (minorInAdult) { cfg.adult = false; saveCfg(); push({ role:'sys', content:'🔞 Modo +18 desactivado: hubo señal de que podrías ser menor de edad. Si fue un error, vuelve a activarlo en ⚙.' }); }
  const g = guard(text, minorInAdult || !!cfg.adult);
  if (g) { const ment = mentions(text, GIRLS); const id = ment[0] || pick(IDS); setTyping(id); await sleep(900); setTyping(null); push({ role:'girl', id, content:g }); return; }
  const order = planRound(text, GIRLS);
  let last = order[0];
  for (const id of order) { const m = await girlSpeak(id, null); if (m) last = id; if (pending) return; }
  // dinámica entre ellas: máx MAX_EXTRA mensajes extra (cada una ve lo que dijo la otra)
  for (let n = 0; wantsExtra(n, MAX_EXTRA); n++) {
    const nxt = otherOf(last, GIRLS), prev = GIRLS[last].name;
    const m = await girlSpeak(nxt, `[Acabas de leer lo que dijo ${prev}. Si quieres, contéstale a ella: reacciona, píquela o llévale la contraria, en 1-2 frases y a tu manera. Si no tienes nada que agregar, responde solo: [nada]]`, true);
    if (!m) break; last = nxt; if (pending) return;
  }
}

// ---------- conversaciones automáticas ----------
function autoPossible() { return cfg.auto && !busy && document.visibilityState === 'visible' && $('#sheet').classList.contains('hide') && !$('#txt').value.trim() && autoMsgs < AUTO.maxMsgsPerSession && Date.now() >= backoffUntil; }
let backoffUntil = 0, nextAutoIn = 0;
const rollAuto = () => { nextAutoIn = (AUTO.idleMin + Math.random() * (AUTO.idleMax - AUTO.idleMin)) * 1000; };
rollAuto();
setInterval(() => { if (!autoPossible()) { if (busy) lastUserAt = Date.now(); return; } if (Date.now() - lastUserAt >= nextAutoIn) autoBurst(); }, 1000);
async function waitBackoff(sec){
  const w=Math.min(60, Math.max(20, +sec|| (20+Math.floor(Math.random()*41))));
  backoffUntil=Date.now()+w*1000;
  if(!warned.has('rate')){ warned.add('rate'); push({role:'sys',content:'⏳ Llegamos al límite gratis; pauso '+w+'s y sigo con otra llave o proveedor.'}); }
  const end=backoffUntil;
  while(Date.now()<end){ if(autoStop||!cfg.auto||document.visibilityState!=='visible') return false; await sleep(400); }
  return autoPossible()|| (cfg.auto && !autoStop && document.visibilityState==='visible' && !$('#txt').value.trim());
}
async function autoBurst() {
  busy = true; autoStop = false; autoBursts++;
  const total = AUTO.msgsMin + Math.floor(Math.random() * (AUTO.msgsMax - AUTO.msgsMin + 1));
  const starter = pick(IDS); let cur = starter;
  try {
    for (let i = 0; i < total; i++) {
      if (autoStop || pending || !cfg.auto || document.visibilityState !== 'visible' || autoMsgs >= AUTO.maxMsgsPerSession) break;
      const o = GIRLS[otherOf(cur, GIRLS)].name;
      const note = i === 0
        ? `[${USER_LABEL} lleva un rato sin escribir. Saca TÚ un tema (algo que traes en la cabeza, un chisme, una pregunta o una carrilla) dirigido a ${o}, a tu manera, en 1-2 frases. Nada sexual entre ustedes dos.]`
        : `[Sigue la plática con ${o} a tu manera: contéstale a lo que dijo, en 1-2 frases. Si ya no hay más que decir, saca otro tema liviano en vez de cortar.]`;
      try {
        const m = await girlSpeak(cur, note, false); if (!m) break; autoMsgs++;
      } catch(e) {
        if (e && (e.rate || e.wait || e.status===429)) { if(!(await waitBackoff(e.wait))) break; i--; continue; }
        break;
      }
      cur = otherOf(cur, GIRLS);
      const gap=(AUTO.gapMin + Math.random() * (AUTO.gapMax - AUTO.gapMin)) * 1000;
      const t0=Date.now();
      while(Date.now()-t0<gap){ if(autoStop||!cfg.auto||document.visibilityState!=='visible') break; await sleep(200); }
    }
  } finally { busy = false; lastUserAt = Date.now(); rollAuto(); }
  if (pending) { busy = true; try { while (pending) { pending = false; await turn(); } } catch(e){} finally { busy = false; } }
}

// ---------- memoria resumida por chica ----------
async function updateSummaries() {
  for (const id of IDS) {
    const log = hist.filter(m => m.role === 'user' || m.role === 'girl').slice(-30).map(m => `${m.role === 'user' ? USER_LABEL : GIRLS[m.id].name}: ${m.content}`).join('\n');
    if (!log) continue;
    const sys = renamed(`Eres ${GIRLS[id].name}. Resume en máx. 6 renglones cortos, en primera persona y a tu manera, lo que sabes de él (gustos, datos, cómo está) y lo importante que pasó en el grupo. Sin inventar nada.`);
    const user = `Resumen anterior:\n${summaries(id) || '(ninguno)'}\n\nPlática reciente:\n${log}\n\nEscribe el resumen nuevo.`;
    try { const r = await complete([{ role:'system', content:sys }, { role:'user', content:user }], { ...gOpts(id), max:260, temperature:.3 }); if (r.text && !r.refused) LS.set('bffs_sum_' + id, r.text.slice(0, 900)); } catch {}
  }
}

// ---------- ajustes ----------
// voz del sistema (Web Speech): cada una con tono distinto
const voices = () => (window.speechSynthesis ? speechSynthesis.getVoices() : []).filter(v => /^es/i.test(v.lang));
const PITCH = { nieve:1.12, rosa:0.92 };
function speak(text, id) {
  if (!cfg.voiceOn || !window.speechSynthesis) return;
  const t = String(text).replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '').replace(/\s+/g, ' ').trim(); if (!t) return;
  const u = new SpeechSynthesisUtterance(t); u.lang = 'es-MX'; u.rate = cfg.voiceRate || 1; u.pitch = PITCH[id] || 1;
  const v = voices().find(x => x.name === cfg.voiceName) || voices().find(x => /MX/i.test(x.lang)) || voices()[0]; if (v) { u.voice = v; u.lang = v.lang; }
  speechSynthesis.speak(u);
}
function openSheet() {
  const b = $('#shBody');
  const vs = voices();
  b.innerHTML = `
   <div class="row"><label>💬 Que platiquen solas</label><input type="checkbox" id="sAuto" ${cfg.auto ? 'checked' : ''}></div>
   <p class="note">Si no escribes ~3 s (y la pestaña está abierta), empiezan a platicar solas: mensajes cada ~3 s, ráfagas de 8–12. Se paran cuando escribes o cambias de pestaña. Tope por sesión: ${AUTO.maxMsgsPerSession} mensajes (si hay límite 429, pausan 20–60 s y siguen).</p>
   <h4>Voz</h4>
   <div class="row"><label>🔊 Leer en voz alta</label><input type="checkbox" id="sVoice" ${cfg.voiceOn ? 'checked' : ''}></div>
   <select id="sVName" aria-label="Voz">${vs.length ? vs.map(v => `<option value="${esc(v.name)}" ${v.name === cfg.voiceName ? 'selected' : ''}>${esc(v.name)} (${esc(v.lang)})</option>`).join('') : '<option value="">Voz por defecto del sistema</option>'}</select>
   <div class="row"><label>Velocidad</label><input type="range" id="sVRate" min="0.75" max="1.5" step="0.05" value="${cfg.voiceRate || 1}"></div>
   <button type="button" class="btn" id="vTest">Probar voz</button>
   <h4>Modo +18</h4>
   <div class="row"><label>🔞 Modo +18 (solo texto)</label><input type="checkbox" id="sAdult" ${cfg.adult ? 'checked' : ''}></div>
   <p class="note">Plática coqueta/subida de tono entre adultos, solo texto. Apagado por defecto. Las dos son siempre adultas.</p>
   <div class="row" id="intBox" style="display:${cfg.adult ? 'flex' : 'none'}"><label>🔥 Modo intenso</label><input type="checkbox" id="sIntense" ${cfg.intense ? 'checked' : ''}></div>
   <h4>APIs (gratis)</h4>
   <p class="note">Se guardan solo en este dispositivo (prefijo propio; no pisa las de Mi BFF AI). Si aquí no pones, se pueden usar las de los otros sitios del mismo dominio. Hasta 5 de Groq (se rotan solas) y 4 de Gemini.</p>
   ${[0,1,2,3,4].map(i=>`<div class="kb"><span class="kn">Groq ${i+1}${i===0?'':' (respaldo)'}</span><input type="password" data-groq="${i}" placeholder="gsk_…" autocomplete="off" autocapitalize="off" spellcheck="false" value="${ownGroqKeys()[i]?'••••••••':''}"></div>`).join('')}
   ${[0,1,2,3].map(i=>`<div class="kb"><span class="kn">Gemini ${i+1}${i===0?'':' (respaldo)'}</span><input type="password" data-gem="${i}" placeholder="AIza…" autocomplete="off" autocapitalize="off" spellcheck="false" value="${ownGeminiKeys()[i]?'••••••••':''}"></div>`).join('')}
   <p class="note" id="kStat">${ownGroqKeys().length?'✅ Groq: '+ownGroqKeys().length+' llave(s) aquí.':'❌ Sin Groq aquí.'}${groqKeys().length>ownGroqKeys().length?' (+'+ (groqKeys().length-ownGroqKeys().length)+' de otros sitios)':''} · ${ownGeminiKeys().length?'✅ Gemini: '+ownGeminiKeys().length+' llave(s) aquí.':'❌ Sin Gemini aquí.'}</p>
   <p class="note" id="kMsg"></p>
   <button type="button" class="btn" id="kSave">Guardar</button>
   <button type="button" class="btn" id="clr">Reiniciar conversación</button>
   <p class="note">v${VERSION}</p>`;
  $('#sheet').classList.remove('hide');
  if (window.speechSynthesis && !vs.length) speechSynthesis.onvoiceschanged = () => { if (!$('#sheet').classList.contains('hide') && voices().length) openSheet(); };
  b.querySelector('#sAuto').onchange = e => { cfg.auto = e.target.checked; saveCfg(); syncHeader(); };
  b.querySelector('#sVoice').onchange = e => { cfg.voiceOn = e.target.checked; saveCfg(); };
  b.querySelector('#sVName').onchange = e => { cfg.voiceName = e.target.value; saveCfg(); };
  b.querySelector('#sVRate').onchange = e => { cfg.voiceRate = +e.target.value; saveCfg(); };
  b.querySelector('#vTest').onclick = () => { const on = cfg.voiceOn; cfg.voiceOn = true; speak('Holi, soy Nieve, ¿me escuchas bien?', 'nieve'); speak('Y yo soy Rosa, guapo.', 'rosa'); cfg.voiceOn = on; };
  b.querySelector('#sAdult').onchange = e => {
    if (e.target.checked) { if (!confirm('🔞 Modo +18 (solo texto)\n\nConfirmo que tengo 18 años o más y quiero pláticas para adultos. Nada con menores, todo con consentimiento.\n\n¿Tengo 18 años o más?')) { e.target.checked = false; return; } cfg.adult = true; cfg.adultAt = Date.now(); }
    else { cfg.adult = false; cfg.intense = false; }
    saveCfg(); b.querySelector('#intBox').style.display = cfg.adult ? 'flex' : 'none'; };
  b.querySelector('#sIntense').onchange = e => { cfg.intense = e.target.checked; saveCfg(); };
  const maskOn = (inp, has) => { if(!inp) return; inp.onfocus=()=>{ if(inp.value.startsWith('••')) inp.value=''; }; inp.onblur=()=>{ if(!inp.value && has) inp.value='••••••••'; }; };
  for(const inp of b.querySelectorAll('[data-groq]')) maskOn(inp, !!ownGroqKeys()[+inp.dataset.groq]);
  for(const inp of b.querySelectorAll('[data-gem]')) maskOn(inp, !!ownGeminiKeys()[+inp.dataset.gem]);
  const slots=(attr, existing)=>{ const out=[]; for(const inp of b.querySelectorAll(`[data-${attr}]`)){ const raw=inp.value.trim(); const i=+inp.dataset[attr]; if(raw.startsWith('••')) out[i]=existing[i]||''; else out[i]=cleanKey(raw); } return out.filter(Boolean); };
  const flushKeys=()=>{
    const g=setGroqKeys(slots('groq', ownGroqKeys()));
    const m=setGeminiKeys(slots('gem', ownGeminiKeys()));
    return !!(g.ok&&m.ok);
  };
  b.querySelector('#kSave').onclick = () => {
    const ok=flushKeys();
    keySaveMsg = ok ? 'ok' : 'fail';
    openSheet();
  };
  if(keySaveMsg){ const msg=b.querySelector('#kMsg'); if(msg){ msg.textContent = keySaveMsg==='ok' ? 'Guardado ✓' : 'No se pudieron guardar las llaves (el navegador bloqueó el almacenamiento). Prueba en Chrome, no en modo incógnito.'; msg.style.color = keySaveMsg==='ok' ? '#7dffb0' : '#ffd27a'; } keySaveMsg=''; }

  let sure = 0; b.querySelector('#clr').onclick = e => { if (!sure) { sure = 1; e.target.textContent = 'Toca otra vez para reiniciar'; setTimeout(() => { sure = 0; e.target.textContent = 'Reiniciar conversación'; }, 4000); return; } hist = []; saveHist(); IDS.forEach(i => LS.del('bffs_sum_' + i)); userCount = 0; LS.set('bffs_ucount', 0); if (window.speechSynthesis) speechSynthesis.cancel(); closeSheet(); render(); intro(); };
}
function closeSheet() { $('#sheet').classList.add('hide'); }
$('#gear').onclick = openSheet; document.querySelector('[data-close]').onclick = closeSheet;
$('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') closeSheet(); });
$('#btnAuto').onclick = () => { cfg.auto = !cfg.auto; saveCfg(); syncHeader(); push({ role:'sys', content: cfg.auto ? '💬 Ahora platican solas cuando no escribes.' : '🔇 Ya no platican solas.' }); };

// ---------- entrada ----------
const txt = $('#txt');
const grow = () => { txt.style.height = 'auto'; txt.style.height = Math.min(120, txt.scrollHeight) + 'px'; };
txt.addEventListener('input', () => { grow(); lastUserAt = Date.now(); });
$('#bar').addEventListener('submit', e => { e.preventDefault(); const v = txt.value; txt.value = ''; grow(); if (v.trim()) send(v); txt.focus(); });
txt.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#bar').requestSubmit(); } });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') lastUserAt = Date.now(); });

function intro() { if (hist.length) return; push({ role:'girl', id:'nieve', content:'Holiii 🥺💕 ya llegó, ya llegó ✨ ¿cómo estás?' }); push({ role:'girl', id:'rosa', content:'Hola, guapo 😏 ya, Nieve, respira.' }); }
syncHeader(); render(); intro();
window.__bffs = { send, get hist() { return hist; }, cfg, lastModel, autoBurst, GIRLS, keysStatus:()=>({groqOwn:ownGroqKeys().length,gemOwn:ownGeminiKeys().length,groqAll:groqKeys().length,gemAll:geminiKeys().length,groqOk:ownGroqKeys().every(k=>k.startsWith('gsk_')),gemOk:ownGeminiKeys().every(k=>k.startsWith('AIza'))}) };
