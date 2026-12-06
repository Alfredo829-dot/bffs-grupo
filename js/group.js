// Lógica pura del grupo (sin DOM): quién contesta, y cómo ve cada una la plática.
export const norm = s => String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');

// ids mencionados por nombre, en orden de aparición
export function mentions(text, girls){
  const t = norm(text), found = [];
  for(const g of Object.values(girls)){ const m = new RegExp('(^|[^a-z])'+esc(norm(g.name))+'(?![a-z])').exec(t); if(m) found.push([m.index, g.id]); }
  return found.sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
}
export const mentionsBoth = text => /\b(las dos|ambas|chicas|morras|amigas|ustedes)\b/.test(norm(text));
export const shuffle = (a, rnd=Math.random) => { a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(rnd()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };

// quién contesta en la primera ronda y en qué orden
export function planRound(text, girls, rnd=Math.random){
  const ids = Object.keys(girls), ment = mentions(text, girls);
  if(ment.length >= 2) return ment;                                    // las dos nombradas: en orden de aparición
  if(ment.length === 1){ const o = ids.find(i=>i!==ment[0]);          // la nombrada primero; la otra a veces se mete
    return (mentionsBoth(text) || rnd() < .55) ? [ment[0], o] : [ment[0]]; }
  const order = shuffle(ids, rnd);                                      // sin nombres: orden aleatorio
  return (mentionsBoth(text) || rnd() < .8) ? order : [order[0]];
}
export const otherOf = (id, girls) => Object.keys(girls).find(i=>i!==id);

// ¿habrá otro intercambio entre ellas? (límite max). Probabilidad baja con cada uno.
export function wantsExtra(n, max, rnd=Math.random){ return n < max && rnd() < (n === 0 ? .55 : .3); }

// Historial -> mensajes de la API desde el punto de vista de `me`.
// hist: [{role:'user'|'girl'|'sys', id?, content}]
export function buildMessages(me, hist, girls, userLabel, system, note, windowN=24){
  const log = hist.filter(m=>m.role==='user'||m.role==='girl').slice(-windowN);
  const msgs = [];
  const add = (role, content) => { const l = msgs[msgs.length-1]; if(l && l.role===role) l.content += '\n'+content; else msgs.push({role, content}); };
  for(const m of log){
    const c = String(m.content).length>700 ? String(m.content).slice(0,700)+'…' : m.content;
    if(m.role==='user') add('user', `${userLabel}: ${c}`);
    else if(m.id===me) add('assistant', c);
    else add('user', `${girls[m.id].name}: ${c}`);
  }
  if(note) add('user', note);
  if(!msgs.length || msgs[msgs.length-1].role!=='user') add('user', '[Sigue la plática.]');
  if(msgs[0].role!=='user') msgs.unshift({role:'user', content:'[Inicio del chat.]'});
  return [{role:'system', content:system}, ...msgs];
}

// limpia la salida: sin su nombre al inicio, sin hablar por otros
export function cleanReply(text, girls, userLabel){
  let t = String(text||'').trim();
  const names = [...Object.values(girls).map(g=>g.name), userLabel].map(esc).join('|');
  t = t.replace(new RegExp('^\\s*(\\[?('+names+')\\]?)\\s*:\\s*','i'),'');
  const cut = new RegExp('\\n\\s*('+names+')\\s*:').exec(t); if(cut) t = t.slice(0, cut.index);
  t = stripActions(t);
  return t.trim();
}
// quita acotaciones tipo *sonríe*, _se acerca_ o (suspira)
export function stripActions(t){
  return String(t||'').replace(/\*[^*\n]{1,160}\*/g,' ').replace(/(^|\s)_[^_\n]{1,160}_(?=\s|$|[.,!?])/g,' ').replace(/\([^()\n]{1,120}\)/g,' ').replace(/[ \t]{2,}/g,' ').replace(/\s+([,.!?])/g,'$1').replace(/^[ \t]+|[ \t]+$/gm,'').trim();
}
export const isSkip = t => /^\s*\[?\s*nada/i.test(t) || !t.trim();
