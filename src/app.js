import { crearIsla } from './isla.js';
import { Mapa, pintarBoceto, okARgb } from './mapa.js';
import { FIN, PASO, enFecha, estadoDeNombre, sentidoEn, lexicoEn } from './historia.js';
import { desgaste, leyenda, CLARO, OSCURO } from './etimologia.js';
import { CAMBIOS, CAMBIO, CONCEPTOS, LISTA, escribir, fonetica, mayuscula } from './lengua.js';

const $ = id => document.getElementById(id);
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mapa = new Mapa($('mapa'));
const S = { isla: 'sal', t: FIN, lugar: null, modo: 'nombres', palabra: 'agua', onda: null };
let M = null, reloj = null, turno = 0;

const propio = f => mayuscula(escribir(f));
const nombre = (l, t = S.t) => { const e = enFecha(l.hist, t); return e ? propio(e.f) : null; };
const limpio = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30);
const el = (etiqueta, props = {}, ...hijos) => { const e = Object.assign(document.createElement(etiqueta), props); e.append(...hijos.filter(h => h != null)); return e; };

// ---------- Colores: cada innovación empuja un poco el tono de quien la adopta ----------
const BASE = { A: [0.875, 0.005, 0.125], B: [0.76, 0.125, 0.045] };
function colorBase(l) { return okARgb(...BASE[l]); }
function coloresDialecto() {
  const est = M.pueblos.map(p => p.desde > S.t ? null : enFecha(p.tonos, S.t)), media = {};
  for (const l of 'AB') { const g = est.filter(e => e?.lengua === l); media[l] = [0, 1, 2].map(i => g.reduce((s, e) => s + e.v[i], 0) / (g.length || 1)); }
  return est.map(e => {
    if (!e) return null;
    const d = e.v.map((v, i) => Math.tanh((v - media[e.lengua][i]) / 3.2)), b = BASE[e.lengua];
    return okARgb(b[0] + d[2] * 0.06 - Math.abs(d[0]) * 0.02, b[1] + d[0] * 0.085, b[2] + d[1] * 0.085);
  });
}
function formasDe(c) {
  const g = new Map();
  M.pueblos.forEach((p, i) => { if (p.desde > S.t) return; const f = enFecha(p.hist[c], S.t).f; g.has(f) ? g.get(f).push(i) : g.set(f, [i]); });
  const tonos = coloresDialecto();
  const lista = [...g].sort((a, b) => b[1].length - a[1].length).map(([f, ids], k) => {
    const m = [0, 1, 2].map(i => ids.reduce((s, id) => s + tonos[id][i], 0) / ids.length), giro = [1, 0.9, 1.06, 0.82][k % 4];
    return { f, ids, color: m.map(v => Math.min(255, Math.round(v * giro))) };
  });
  return lista;
}

// ---------- Pintar ----------
let pedido = 0;
const pintar = () => { if (!pedido) pedido = requestAnimationFrame(() => { pedido = 0; dibujar(); }); };
function dibujar() {
  if (!M) return;
  let col, texto = l => nombre(l), marcas = M.lugares;
  if (S.modo === 'palabras') {
    const F = formasDe(S.palabra); col = M.pueblos.map(() => null);
    F.forEach(f => f.ids.forEach(i => { col[i] = f.color; }));
    marcas = M.lugares.filter(l => l.clase === 'pueblo');
    texto = l => escribir(enFecha(M.pueblos[l.id].hist[S.palabra], S.t).f);
  } else {
    col = coloresDialecto();
    if (S.modo === 'anales' && S.onda != null) {
      const o = M.ondas[S.onda];
      col = col.map((c, i) => !c ? null : (o.toca.get(i) ?? Infinity) <= S.t ? [246, 120, 96] : c.map(v => Math.round(v * 0.25 + 178)));
    }
  }
  mapa.entintar(col);
  repintar(marcas, texto);
}
let ultimas = [];
function repintar(marcas, texto) {
  if (marcas) ultimas = marcas.filter(l => l.hist.length && l.hist[0].t <= S.t).map(l => {
    const e = enFecha(l.hist, S.t);
    return { id: l.id, x: l.x, y: l.y, clase: l.clase, texto: texto(l), elegido: S.modo !== 'palabras' && l.id === S.lugar,
      late: reloj && S.t - e.t < 40 ? 1 - (S.t - e.t) / 40 : 0, peso: l.clase === 'cumbre' ? 3 : l.clase === 'río' ? 2 : M.pueblos[l.id].peso };
  });
  mapa.pintar(ultimas);
}

// ---------- Texto ----------
function saldo() {
  const n = { claro: 0, turbio: 0, oscuro: 0 };
  for (const l of M.lugares) {
    const e = enFecha(l.hist, S.t); if (!e) continue;
    const s = sentidoEn(l, S.t), p = M.pueblos[l.dueno], lex = {};
    for (const c of s.partes) lex[c] = enFecha(p.hist[c], S.t).f;
    const d = enFecha(p.tonos, S.t).lengua === s.lengua ? desgaste(e.f, s.partes, lex) : 1;
    n[d <= CLARO ? 'claro' : d < OSCURO ? 'turbio' : 'oscuro']++;
  }
  const total = n.claro + n.turbio + n.oscuro;
  $('saldo').replaceChildren(`De ${total} nombres, `, el('b', { textContent: `${n.claro} se ${n.claro === 1 ? 'entiende' : 'entienden'}` }), `, ${n.turbio} se ${n.turbio === 1 ? 'adivina' : 'adivinan'} y ${n.oscuro} ya no ${n.oscuro === 1 ? 'dice' : 'dicen'} nada.`);
  [...$('barra').children].forEach((b, i) => { b.style.flexGrow = Object.values(n)[i]; });
  const L = $('lenguas'); L.replaceChildren();
  for (const l of 'AB') {
    const k = M.pueblos.filter(p => p.desde <= S.t && enFecha(p.tonos, S.t).lengua === l).length;
    if (!M.lenguas[l] || M.lenguas[l].desde > S.t) continue;
    const i = el('i'); i.style.background = `rgb(${colorBase(l)})`;
    L.append(el('span', {}, i, k ? `Lengua de los ${M.lenguas[l].nombre}: ${k} ${k === 1 ? 'pueblo' : 'pueblos'}` : `Lengua de los ${M.lenguas[l].nombre}: extinta`));
  }
}

const EXPLICA = {
  herencia: () => ['Heredada del pueblo madre.'],
  uso: () => ['De tanto usarlo, se acorta.', 'Como Caesaraugusta → Zaragoza.'],
  'oído': () => ['Llega gente de otra lengua y lo repite como puede.', 'Como Hispalis → Ishbiliya → Sevilla.'],
  'tautología': c => [`Los recién llegados le añaden su palabra para «${c.generico}», sin saber que ya había otra dentro.`, 'Como el valle de Arán: «haran» ya es valle en vasco.'],
  popular: c => [`Nadie lo entendía y lo retocan para que suene a «${c.partes.map(d => CONCEPTOS[d].s).join('» y «')}».`, 'Como vagabundo → vagamundo.'],
  sonido: c => { const o = M.ondas[c.onda], r = CAMBIO[o.regla]; return [`${r.n}: ${r.q}. Moda venida de ${nombre(M.lugares[o.origen], o.t)}.`, `Como ${r.e}.`]; },
};
function fichaLugar() {
  const P = $('panel'), vis = M.lugares.filter(l => l.hist.length && l.hist[0].t <= S.t);
  let l = M.lugares[S.lugar];
  if (!l || !vis.includes(l)) { l = vis[0]; }
  const sel = el('select', { id: 'lugar', ariaLabel: 'Elegir un lugar' });
  for (const x of [...vis].sort((a, b) => nombre(a).localeCompare(nombre(b), 'es'))) sel.append(el('option', { value: x.id, textContent: `${nombre(x)} (${x.clase})`, selected: x === l }));
  sel.onchange = () => elegir(+sel.value);
  const e = estadoDeNombre(M, l, S.t), voz = vozEspanola();
  const cab = el('div', { className: 'fila' }, el('div', {}, el('div', { className: 'nombre', textContent: propio(e.forma) }), el('span', { className: 'ipa', textContent: `[${fonetica(e.forma)}]` })),
    voz && el('button', { className: 'oir', textContent: 'Oír', onclick: () => decir(escribir(e.forma)) }));
  const lee = el('div', { className: 'lee' });
  if (e.grado === 'claro') lee.append(el('strong', { textContent: mayuscula(e.sentido.glosa) }), el('span', { className: 'glosa', textContent: 'Cualquiera de aquí lo entiende todavía.' }));
  else if (e.grado === 'turbio') lee.append(el('strong', { textContent: mayuscula(e.sentido.glosa) }), el('span', { className: 'glosa', textContent: `Los viejos lo adivinan. ${e.popular ? 'Los jóvenes oyen otra cosa: ' + leyenda(e.popular, l.id) : 'Los jóvenes no se lo han preguntado nunca.'}` }));
  else {
    lee.append(el('strong', { textContent: e.popular ? leyenda(e.popular, l.id) : 'Aquí nadie sabe qué significa.' }));
    lee.append(el('span', { className: 'glosa', textContent: `${!e.popular ? 'Quiso decir' : e.popular.some(c => e.sentido.partes.includes(c)) ? 'Es media verdad: quiso decir' : 'No es verdad: quiso decir'} «${e.sentido.glosa}»${e.lengua !== e.sentido.lengua ? `, en la lengua de los ${M.lenguas[e.sentido.lengua].nombre}` : ''}.` }));
  }
  const vida = el('ol', { className: 'vida' });
  let antes = null;
  for (const h of l.hist) {
    if (h.t > S.t) break;
    const f = propio(h.f);
    if (f === antes && !h.sentido) continue;
    antes = f;
    let q, como;
    if (h.sentido) {
      q = `${h.causa.tipo === 'rebautizo' ? 'Los nuevos lo rebautizan' : 'Le ponen nombre'}: «${h.sentido.glosa}», de ${h.sentido.partes.map((c, i) => `${escribir(h.sentido.formas[i])} (${CONCEPTOS[c].s})`).join(' y ')}.`;
    } else [q, como] = EXPLICA[h.causa.tipo](h.causa);
    vida.append(el('li', {}, el('time', { textContent: h.t }), el('b', { textContent: f }), el('span', {}, q + ' ', como && el('em', { textContent: como }))));
  }
  P.replaceChildren(sel, cab, lee, el('h3', { textContent: 'Vida del nombre' }), vida);
}
function fichaPalabra() {
  const sel = el('select', { id: 'palabra', ariaLabel: 'Elegir una palabra' });
  for (const c of [...LISTA].sort((a, b) => a.localeCompare(b, 'es'))) sel.append(el('option', { value: c, textContent: CONCEPTOS[c].s, selected: c === S.palabra }));
  sel.onchange = () => { S.palabra = sel.value; refrescar(); $('palabra').focus(); };
  const F = formasDe(S.palabra), total = F.reduce((s, f) => s + f.ids.length, 0), max = F[0].ids.length;
  const ul = el('ul', { className: 'formas' });
  for (const f of F) { const li = el('li', {}, el('span', { textContent: escribir(f.f) }), el('span', { textContent: f.ids.length })); li.style.setProperty('--c', `rgb(${f.color})`); li.style.setProperty('--p', f.ids.length / max); ul.append(li); }
  $('panel').replaceChildren(sel, el('p', { textContent: `En ${total} ${total === 1 ? 'pueblo' : 'pueblos'} se dice de ${F.length} ${F.length === 1 ? 'manera' : 'maneras'}. Cada franja lleva el número de pueblos y el color que tiene en el mapa.` }), ul);
}
function fichaAnales() {
  const lista = el('div', { className: 'largo' });
  const hasta = M.anales.filter(a => a.t <= S.t).reverse();
  for (const a of hasta) {
    const b = el('button', { className: 'anal' + (a.onda == null ? ' hito' : '') }, el('time', { textContent: a.t }), el('span', { textContent: a.texto }));
    b.ariaCurrent = a.onda != null && a.onda === S.onda;
    b.onclick = () => {
      if (a.onda != null) { S.onda = S.onda === a.onda ? null : a.onda; const y = $('panel').scrollTop, z = lista.scrollTop; refrescar(); $('panel').scrollTop = y; $('panel').querySelector('.largo').scrollTop = z; }
      else { S.onda = null; const id = a.lugar ?? a.pueblo; if (id != null) { S.modo = 'nombres'; elegir(id); } }
    };
    lista.append(b);
  }
  $('panel').replaceChildren(el('p', { textContent: 'Lo último, arriba. Toca un cambio y verás en rojo hasta dónde había llegado.' }), lista);
}
function vozEspanola() { try { return speechSynthesis.getVoices().find(v => v.lang.startsWith('es')); } catch { return null; } }
function decir(s) { const u = new SpeechSynthesisUtterance(s); u.voice = vozEspanola(); u.lang = u.voice.lang; u.rate = 0.8; speechSynthesis.cancel(); speechSynthesis.speak(u); }

function refrescar(soloMapa) {
  if (!M) return;
  $('ano').textContent = `Año ${S.t}`; $('reloj').value = S.t;
  document.querySelectorAll('#modos button').forEach(b => { b.ariaPressed = b.dataset.m === S.modo; });
  saldo(); pintar();
  if (!soloMapa) ({ nombres: fichaLugar, palabras: fichaPalabra, anales: fichaAnales })[S.modo]();
}
function elegir(id) { S.lugar = id; refrescar(); }

// ---------- El tiempo ----------
function parar() { clearInterval(reloj); reloj = null; $('icono').setAttribute('d', 'M7 4l13 8-13 8z'); $('play').ariaLabel = 'Ver pasar los años'; }
function andar() {
  if (S.t >= FIN) S.t = 0;
  reloj = setInterval(() => { S.t += PASO; if (S.t >= FIN) { S.t = FIN; parar(); } refrescar(); }, quieto ? 400 : 170);
  $('icono').setAttribute('d', 'M6 4h4v16H6zM14 4h4v16h-4z'); $('play').ariaLabel = 'Parar';
  refrescar();
}
$('play').onclick = () => { if (!M) return; reloj ? (parar(), refrescar()) : andar(); };
$('reloj').oninput = e => { parar(); S.t = +e.target.value; refrescar(); };
$('modos').onclick = e => { const m = e.target.dataset.m; if (m) { S.modo = m; S.onda = null; refrescar(); $('panel').scrollTop = 0; } };

// ---------- Tocar, arrastrar, acercar ----------
const cv = $('mapa'); let agarre = null;
const zoom = k => { mapa.vista.z *= k; repintar(); cv.style.touchAction = mapa.vista.z > 1.01 ? 'none' : 'pan-y'; };
$('mas').onclick = () => { if (M?.lugares[S.lugar] && mapa.vista.z < 1.05) Object.assign(mapa.vista, { x: M.lugares[S.lugar].x, y: M.lugares[S.lugar].y }); zoom(1.5); };
$('menos').onclick = () => zoom(1 / 1.5);
cv.onpointerdown = e => { agarre = { x: e.clientX, y: e.clientY, vx: mapa.vista.x, vy: mapa.vista.y, lejos: false }; if (mapa.vista.z > 1.01) cv.setPointerCapture(e.pointerId); };
cv.onpointermove = e => {
  if (!agarre || !M) return;
  const dx = e.clientX - agarre.x, dy = e.clientY - agarre.y;
  if (Math.hypot(dx, dy) > 6) agarre.lejos = true;
  if (agarre.lejos && mapa.vista.z > 1.01) { mapa.vista.x = agarre.vx - dx / mapa.escala; mapa.vista.y = agarre.vy - dy / mapa.escala; repintar(); }
};
cv.onpointerup = e => {
  const a = agarre; agarre = null;
  if (!a || a.lejos || !M) return;
  const r = cv.getBoundingClientRect(), m = mapa.tocar(e.clientX - r.left, e.clientY - r.top);
  if (m) { if (S.modo !== 'nombres') S.modo = 'nombres'; S.onda = null; elegir(m.id); $('panel').scrollTop = 0; }
};
cv.onpointercancel = () => { agarre = null; };
cv.addEventListener('wheel', e => { if (!e.ctrlKey || !M) return; e.preventDefault(); zoom(Math.exp(-e.deltaY / 200)); }, { passive: false });
const ojo = new ResizeObserver(() => { if (M) repintar(); });
ojo.observe(cv);

// ---------- Hacer una isla ----------
const cuadro = () => new Promise(r => { const f = setTimeout(r, 120); requestAnimationFrame(() => { clearTimeout(f); setTimeout(r, 0); }); });
async function llover(n, previo = {}) {
  const mio = ++turno;
  parar(); M = null; mapa.vista.z = 1; mapa.puntos = null;
  Object.assign(S, { isla: n, t: FIN, lugar: null, onda: null }, previo);
  $('semilla').value = n; $('aviso').hidden = false; $('aviso').textContent = 'Llueve…';
  document.querySelector('main').ariaBusy = 'true';
  mapa.medir();
  const g = crearIsla(n), boceto = document.createElement('canvas');
  const lado = Math.round(mapa.escala * 224 * mapa.d); boceto.width = boceto.height = lado;
  for (;;) {
    const r = g.next();
    if (mio !== turno) return;
    if (r.done) { M = r.value; break; }
    pintarBoceto(boceto, r.value.h);
    const q = cv.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.fillStyle = '#1a5f7c'; q.fillRect(0, 0, cv.width, cv.height);
    q.drawImage(boceto, (cv.width - lado) / 2, (cv.height - lado) / 2);
    if (r.value.avance >= 1) $('aviso').textContent = 'Pasan dos mil cuatrocientos años…';
    await cuadro(); if (mio !== turno) return;
  }
  mapa.cargar(M);
  if (!M.lugares[S.lugar]) S.lugar = lugarCurioso();
  $('aviso').hidden = true; document.querySelector('main').ariaBusy = 'false';
  refrescar();
}
// Para empezar, un nombre con mucha vida y una buena mentira.
function lugarCurioso() {
  let mejor = 0, v = -1;
  for (const l of M.lugares) {
    const e = estadoDeNombre(M, l, FIN); if (!e || l.clase !== 'pueblo') continue;
    const k = (e.grado === 'oscuro' ? 3 : 0) + (e.popular?.length === 2 ? 3 : 0) + (e.popular?.some(c => e.sentido.partes.includes(c)) ? -2 : 0) + Math.min(8, new Set(l.hist.map(h => propio(h.f))).size) - Math.max(0, e.forma.length - 7);
    if (k > v) { v = k; mejor = l.id; }
  }
  return mejor;
}
const deHash = () => location.hash.startsWith('#isla-') ? limpio(location.hash.slice(6)) : '';
const ir = n => { if (!n) return; if (deHash() === n) llover(n); else location.hash = `isla-${n}`; scrollTo({ top: 0, behavior: quieto ? 'auto' : 'smooth' }); };
$('nueva').onsubmit = e => { e.preventDefault(); ir(limpio($('semilla').value)); };
const POR_SI = ['niebla', 'tejo', 'umbral', 'arcilla', 'grajo', 'ceniza', 'marea', 'liquen', 'musgo', 'cobre', 'retama', 'lana', 'lluvia', 'erizo', 'pizarra', 'junco'];
$('azar').onclick = () => ir(`${POR_SI[Math.floor(Math.random() * POR_SI.length)]}-${Math.floor(Math.random() * 900 + 100)}`);
addEventListener('hashchange', () => { const n = deHash(); if (n && n !== S.isla) llover(n); });

$('reglas').append(...CAMBIOS.map(r => el('li', {}, el('b', { textContent: r.n }), el('span', { textContent: mayuscula(r.q) + '. ' }), el('small', { textContent: mayuscula(r.e) }))));
document.fonts?.ready.then(() => { if (M) repintar(); });
document.fonts?.load('700 14px Alegreya').then(() => { if (M) repintar(); }).catch(() => {});

const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ ...S }));
const empezar = d => { const n = deHash(); d?.isla && (!n || n === d.isla) ? llover(d.isla, d) : llover(n || 'sal'); };
hot?.ready ? hot.ready(empezar) : empezar(hot?.data);
