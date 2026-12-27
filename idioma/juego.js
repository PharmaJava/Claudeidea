// Lo que pasa en la playa.
import { crearAzar } from './azar.js';
import { Mente, DIM, DIMS, igual, enmarcar } from './mente.js';
import { Camino, frase } from './lecciones.js';
import { caja, garabato, normal } from './trazo.js';
import { Criatura, Arena, dibujoDe, colorDe, garabatoSVG, espera, sonar, nota, alegria, duda } from './escena.js';

const $ = id => document.getElementById(id);
const azar = crearAzar((Math.random() * 2 ** 32) >>> 0);
const CLAVE = 'idioma-de-dos-1', TONO = { lejos: 294, cerca: 220 };
const cuerpo = { lejos: new Criatura('lejos'), cerca: new Criatura('cerca', true) };
const arena = new Arena($('pizarra'));
const TODO = DIM.cosa.flatMap(cosa => DIM.color.flatMap(color => DIM.num.map(num => ({ cosa, color, num }))));
const otra = q => q === 'lejos' ? 'cerca' : 'lejos';
const uno = l => l[Math.floor(azar() * l.length)];
const may = s => s[0].toUpperCase() + s.slice(1);
let S, vida = 0, mano = null, rapido = 1;

function nacer(d) {
  S = { fase: 'ronda', sentado: false, bien: 0, veces: 0, primeras: {}, notas: {}, palabra: null, turno: 0, contigo: 0, ...d };
  S.lejos = new Mente(azar, d?.lejos); S.cerca = new Mente(azar, d?.cerca); S.camino = new Camino(azar, d?.camino);
}
function guardar() {
  try { localStorage.setItem(CLAVE, JSON.stringify({ ...S, lejos: S.lejos.guardar(), cerca: S.cerca.guardar(), camino: S.camino.guardar() })); } catch { /* sin memoria también se vive */ }
}
const recordado = () => { try { return JSON.parse(localStorage.getItem(CLAVE)); } catch { return null; } };

// ---------- Tiempo que se puede interrumpir ----------
class Cambio extends Error {}
const sigue = v => { if (v !== vida) throw new Cambio(); };
async function pausa(ms, v = vida) { await espera(ms / rapido); while (document.hidden || $('carta').open) { await espera(300); sigue(v); } sigue(v); }
const decirTexto = t => { $('texto').textContent = t; };
const unaVez = (k, t) => { if (S.notas[k]) return null; S.notas[k] = 1; return t; };

// ---------- Cosas ----------
let botones = [];
function mostrar(ctx, conColor = true) {
  $('cosas').className = '';
  botones = ctx.map((o, i) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = dibujoDe(o); b.ariaLabel = may(frase(o, conColor, false)); b.disabled = true; b.onclick = () => mano?.elegir?.(i); return b; });
  $('cosas').replaceChildren(...botones);
}
const centro = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.7]; };
function marcarBien(k) { botones.forEach((b, i) => b.classList.add(i === k ? 'si' : 'fuera')); }
const desear = o => { $('deseo').innerHTML = o ? dibujoDe(o) : ''; };

// ---------- El diccionario ----------
const SILUETA = c => `<svg viewBox="30 0 160 225"><path d="M63 80C52 52 56 16 74 6 92 16 94 48 90 62h40C126 48 128 16 146 6c18 10 22 46 11 74 22 20 32 80 29 104-4 28-32 38-76 38s-72-10-76-38c-3-24 7-84 29-104z" fill="${colorDeQuien[c]}"/></svg>`;
const colorDeQuien = { lejos: '#17766f', cerca: '#9a3f7c', tu: '#2a2140' };
const QUIEN = { lejos: 'la de lejos', cerca: 'la de cerca', tu: 'tú' };
function creencia(s, de) {
  if (s?.quien) return [s.quien === 'tu' ? '<span style="border:0">tú</span>' : `<span style="border:0">${SILUETA(s.quien)}</span>`, `es ${QUIEN[s.quien]}`];
  const { h, p } = s ? S[de].sentido(s.p) : { p: 0 };
  const seguro = p > 0.4 && h.n > 0;
  const d = seguro ? (h.cosa ? dibujoDe({ cosa: h.cosa }, true) : '') + (h.color ? `<i style="background:${colorDe(h.color)}"></i>` : '') + (h.num ?? '') : '?';
  return [`<span style="--q:${colorDeQuien[de]};opacity:${seguro ? 0.45 + 0.55 * p : 0.6}">${d}</span>`, seguro ? `${QUIEN[de]} cree que es ${DIMS.map(k => h[k]).filter(x => x !== null).join(' ')}` : `${QUIEN[de]} no sabe qué es`];
}
function pintarDiccionario() {
  const ul = $('senas'), x = ul.scrollLeft;
  ul.replaceChildren(...S.lejos.signos.filter(s => S.sentado || !s.quien || s.quien !== 'tu').map(s => {
    const li = document.createElement('li'), b = document.createElement('button'), [a, ta] = creencia(s, 'lejos');
    const eco = !S.sentado && !s.quien ? creencia(S.cerca.reconocer(s.ejemplos[0], 100).signo, 'cerca') : ['', ''];
    b.type = 'button'; b.innerHTML = garabatoSVG(s.ejemplos[0]) + `<span class="cree">${a}${eco[0]}</span>`; b.ariaLabel = `Seña: ${ta}${eco[1] ? '; ' + eco[1] : ''}`; b.title = may(ta + (eco[1] ? '; ' + eco[1] : ''));
    b.onclick = () => mano?.sello?.(s); li.append(b); return li;
  }));
  ul.scrollLeft = x;
  $('cuentas').textContent = S.veces ? `${S.sentado ? 'Os habéis' : 'Se han'} entendido ${S.bien} de ${S.veces} veces.` : 'Todavía no tienen ninguna palabra.';
  document.body.dataset.hora = S.fase === 'libre' || S.camino.etapa >= 4 ? 2 : S.camino.etapa >= 2 ? 1 : 0;
}

// ---------- Dibujar con la caña ----------
async function trazar(q, garabatos, alAcabarUno) {
  const v = vida, c = cuerpo[q], puestos = arena.colocar(garabatos), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  arena.trazos = []; arena.marcas = [];
  for (const [n, g] of puestos.entries()) {
    for (const t of g) {
      c.destino = arena.aPagina(t[0]); await pausa(190, v);
      const largo = t.reduce((s, p, i) => i ? s + Math.hypot(p[0] - t[i - 1][0], p[1] - t[i - 1][1]) : 0, 0), dura = quieto ? 1 : Math.max(130, largo * 1.5) / rapido;
      const vivo = [t[0]]; arena.trazos.push(vivo); let i = 1, son = -1; const ini = performance.now();
      c.rapida = true;
      while (i < t.length) {
        await new Promise(r => document.hidden ? setTimeout(r, 40) : requestAnimationFrame(r)); sigue(v);
        const hasta = Math.min(t.length, Math.ceil((performance.now() - ini) / dura * t.length)); while (i < hasta) vivo.push(t[i++]);
        const p = vivo.at(-1); c.destino = arena.aPagina(p); arena.pintar();
        cuerpo[otra(q)].mirar(...c.destino); c.mirar(...c.destino);
        const k = Math.floor((performance.now() - ini) / 110); if (k !== son) { son = k; nota((1 - p[1] / arena.h) * 9, 0.16, TONO[q]); }
      }
      c.rapida = false; arena.pintar();
    }
    alAcabarUno?.(n); await pausa(160, v);
  }
  c.destino = null;
}
// La que escucha va pensando mientras la otra dibuja.
function pensar(q, ctx) {
  const m = S[q], u = m.leer(arena.trazos, arena.h), P = m.entender(u, ctx), p = Math.max(...P), k = P.indexOf(p);
  arena.marcas = u.filter(x => x.g).map(x => { const b = caja(x.g); return { x: b.x - 4, y: b.y + b.h + 16, w: b.w + 8, sabe: !!x.signo || !!x.palitos }; });
  arena.pintar();
  cuerpo[q].dudar(p, 1 / ctx.length); if (botones[k] && ctx.length <= 5) cuerpo[q].mirarA(botones[k]);
  return { u, P, p, k };
}

// ---------- Tu mano ----------
function abrirMano(opciones) {
  document.body.classList.add('miturno'); $('pizarra').classList.add('mia'); $('listo').hidden = $('borrar').hidden = false;
  arena.trazos = []; arena.marcas = []; arena.pintar();
  const v = vida;
  return new Promise((si, no) => {
    let reloj = null;
    const cierra = f => x => { clearTimeout(reloj); mano = null; document.body.classList.remove('miturno'); $('pizarra').classList.remove('mia'); $('listo').hidden = $('borrar').hidden = true; f(x); };
    mano = {
      trazo: null, no: cierra(() => no(new Cambio())),
      pide: () => { arena.trazos = []; arena.marcas = []; cierra(si)({ habla: true }); },
      acaba: (sola = false) => { if (v === vida && arena.trazos.length) cierra(si)({ sola }); },
      cambia() { clearTimeout(reloj); if (!arena.trazos.length) return; const r = opciones.pensar?.(); if (r) reloj = setTimeout(() => mano?.acaba(true), 1500); },
      sello(s) {
        const b = arena.trazos.length ? caja(arena.trazos) : null, T = Math.min(arena.h * 0.52, 130) / 100, g = S.lejos.dibujo(s), c = caja(g), hueco = Math.max(28, arena.h * 0.17);
        const x = b ? b.x + b.w + hueco : arena.w * 0.12;
        arena.trazos.push(...g.map(t => t.map(p => [x + (p[0] - c.x) * T, arena.h / 2 + (p[1] - c.cy) * T])));
        const n = caja(arena.trazos), tope = arena.w * 0.94; if (n.x + n.w > tope) { const e = Math.min(1, tope * 0.98 / n.w); arena.trazos = arena.trazos.map(t => t.map(p => [(p[0] - n.x) * e + (arena.w - n.w * e) / 2, (p[1] - n.cy) * e + n.cy])); }
        arena.pintar(); nota(4, 0.2, 262); this.cambia();
      },
    };
  });
}
const cv = $('pizarra');
cv.onpointerdown = e => { if (!mano?.cambia || !e.isPrimary) return; cv.setPointerCapture(e.pointerId); mano.trazo = [[e.offsetX, e.offsetY]]; arena.trazos.push(mano.trazo); arena.marcas = []; arena.pintar(); };
cv.onpointermove = e => {
  if (!mano?.trazo) return;
  const p = [e.offsetX, e.offsetY], a = mano.trazo.at(-1); if (Math.hypot(p[0] - a[0], p[1] - a[1]) < 2.5) return;
  mano.trazo.push(p); arena.pintar(); cuerpo.lejos.mirar(e.clientX, e.clientY); if (mano.trazo.length % 7 === 0) nota((1 - p[1] / arena.h) * 9, 0.15, 262);
};
cv.onpointerup = cv.onpointercancel = () => { if (mano?.trazo) { mano.trazo = null; mano.cambia(); } };
cv.onkeydown = e => {
  if (!mano?.cambia) return;
  if (e.key === 'Enter') mano.acaba();
  if (e.key.toLowerCase() === 'g') { const g = normal(garabato(azar), 100); mano.sello({ ejemplos: [g], quien: 'x' }); }
  if (e.key === 'Backspace') $('borrar').click();
};
$('listo').onclick = () => mano?.acaba?.();
$('borrar').onclick = () => { if (!mano) return; if (mano.nada) return mano.nada(); arena.trazos = []; arena.marcas = []; arena.pintar(); mano.cambia(); cuerpo.lejos.animo({ orejas: 0.3, boca: 0.3, lado: 0 }); };
function elegirCosa() {
  $('cosas').classList.add('elige'); botones.forEach(b => { b.disabled = false; });
  return new Promise((si, no) => { const fin = f => x => { mano = null; $('cosas').classList.remove('elige'); botones.forEach(b => { b.disabled = true; }); f(x); }; mano = { elegir: fin(si), no: fin(() => no(new Cambio())) }; });
}

// ---------- Una conversación ----------
async function ronda() {
  const r = S.camino.siguiente(S.sentado ? [S.lejos] : [S.lejos, S.cerca]);
  if (!r) { S.fase = 'nombres'; return; }
  const v = vida, { meta, ctx } = r, habla = r.turno, oye = otra(habla), conColor = r.etapa > 0, que = frase(meta, conColor), era = meta.num > 1 ? 'Eran' : 'Era', yo = S.sentado && habla === 'cerca', toca = S.sentado && habla === 'lejos';
  mostrar(ctx, conColor); desear(habla === 'cerca' ? meta : null);
  cuerpo.lejos.animo({ orejas: 0.4, boca: 0.35, lado: 0, ojos: 1 }); cuerpo.cerca.animo({ orejas: 0.4, lado: 0 });
  if (yo) decirTexto(unaVez('yo1', `Quieres ${que}. No habláis el mismo idioma: dibújaselo como se te ocurra.`) ?? unaVez('yo2', `Ahora quieres ${que}. Puedes dibujar o tocar una seña de abajo.`) ?? (r.etapa >= 2 ? `Quieres ${que}. Puedes juntar varias señas, separadas.` : r.etapa === 1 ? `Quieres ${que}. Son todos iguales salvo el color.` : `Quieres ${que}.`));
  else if (toca) decirTexto(unaVez('oye1', 'Ahora es ella la que quiere algo.') ?? 'Quiere algo.');
  else if (habla === 'cerca') decirTexto(unaVez('v1', `La de cerca quiere ${que}. No tienen ni una palabra en común.`) ?? `La de cerca quiere ${que}.`);
  else decirTexto(unaVez('v2', 'Ahora la de lejos quiere algo. ¿Lo adivinas tú?') ?? 'La de lejos quiere algo.');

  let u, nueva = null, ajena = false, sola = false, breve = false, d;
  if (yo) {
    ({ sola } = await abrirMano({ pensar: () => { const t = pensar('lejos', ctx); return S.bien > 0 && t.p > 0.88 && t.u.every(x => !x.g || x.palitos || (x.signo && S.lejos.sentido(x.p).p > 0.6)); } }));
    sigue(v); if (!S.primeras.tu) S.primeras.tu = normal(arena.trazos.map(t => [...t]), 1);
  } else {
    await pausa(r.etapa ? 700 : 1300, v);
    d = S[habla].decir(meta, ctx); nueva = d.nueva; ajena = d.u.some(x => x.signo.suya && x.signo.usos);
    const gs = d.u.flatMap(x => Array.from({ length: x.veces }, () => { const g = S[habla].dibujo(x.signo); breve ||= S[habla].breve; return g; }));
    if (!S.primeras[habla] && gs.length) S.primeras[habla] = normal(gs[0], 1);
    await trazar(habla, gs, () => { if (!toca) pensar(oye, ctx); });
  }

  // Adivinar.
  const t = ctx.findIndex(o => igual(o, meta)); let k;
  if (toca) {
    decirTexto(unaVez('oye2', '¿Qué crees que quiere? Tócalo.') ?? '¿Qué quiere?');
    k = await elegirCosa(); sigue(v);
  } else {
    const p = pensar(oye, ctx); u = p.u; k = p.k;
    if (sola) decirTexto('No te ha dejado terminar. Ya lo sabía.');
    await pausa(sola ? 250 : 350 + (1 - p.p) * 1500, v);
    cuerpo[oye].destino = centro(botones[k]); cuerpo[habla].mirarA(botones[k]); await pausa(850, v);
  }
  const ok = k === t; S.veces++; if (ok) S.bien++;
  if (S.sentado && ok) S.contigo++;

  // Las dos aprenden de lo que ha pasado, haya salido bien o mal.
  if (toca) { S.cerca.aprender(S.cerca.leer(arena.trazos, arena.h), ctx, meta); }
  else { S[oye].premiar(u, ok); S[oye].aprender(u, ctx, meta); }
  if (yo) S.cerca.aprender(S.cerca.leer(arena.trazos, arena.h), ctx, meta);
  else { S[habla].premiar(d.u, ok); S[habla].aprender(d.u, ctx, meta, true); }
  if (ok && !S.palabra) S.palabra = meta.cosa;
  marcarBien(t); desear(null); guardar();

  if (ok) {
    cuerpo.lejos.animo({ orejas: 1, boca: 1, lado: 0, ojos: 1.05 }); cuerpo.cerca.animo({ orejas: 1, lado: 0 }); cuerpo[habla].saltar(2); cuerpo[oye].saltar(S.bien === 1 ? 3 : 1); alegria(TONO[oye]);
    const tu = toca || yo;
    decirTexto((S.bien === 1 && unaVez('primera', `${tu ? 'Os habéis' : 'Se han'} entendido. Es la primera vez.`))
      || (sola && 'No te ha dejado terminar. Ya lo sabía.')
      || (ajena && !nueva && unaVez(toca ? 'tuya' : 'suya', toca ? 'Ha usado una palabra tuya.' : 'Ha usado una palabra de la otra. Ya no es de ninguna.'))
      || (r.estreno && `Nunca ${tu ? 'habíais' : 'habían'} hablado de ${frase(meta, true, false)}. Y se entiende.`)
      || (breve && unaVez('breve', 'Cada vez dibuja menos. Ya no hace falta más.'))
      || (nueva && unaVez('nueva', 'Esa seña no existía. Se la acaba de inventar.'))
      || uno(['Eso era.', 'Sí.', 'Lo tiene.', 'Eso mismo.']));
  } else {
    cuerpo[habla].animo({ orejas: -0.2, boca: 0.1, lado: 5 }); cuerpo[oye].animo({ orejas: -0.6, boca: -0.3, lado: 9 }); duda(TONO[oye]);
    decirTexto(unaVez('mal', `${era} ${que}. No pasa nada: ahora ${toca ? 'sabes' : 'sabe'} algo más de esa seña.`) ?? (toca ? `${era} ${que}.` : `Ha entendido ${frase(ctx[k], conColor)}. ${era} ${que}.`));
    await pausa(300, v); if (!yo) cuerpo[habla].destino = centro(botones[t]);
  }
  pintarDiccionario();
  await pausa(ok ? (r.estreno ? 2300 : 1700) : 2300, v);
  cuerpo.lejos.destino = cuerpo.cerca.destino = null;
  await arena.lavar(); sigue(v);
}

// ---------- Los nombres ----------
async function nombres() {
  const v = vida, tu = S.sentado, quien = tu ? 'tu' : 'cerca', M = tu ? [S.lejos] : [S.lejos, S.cerca];
  mostrar([]); desear(null);
  if (!S.lejos.signos.some(s => s.quien === quien)) {
    const g = enmarcar(S.primeras[quien] ?? S.lejos.signos[0].ejemplos[0]);
    decirTexto('La de lejos no mira a la playa. Mira hacia aquí.'); cuerpo.lejos.animo({ orejas: 0.7, boca: 0.5, lado: 4 });
    const e = $('orilla').getBoundingClientRect(); await pausa(1800, v);
    await trazar('lejos', [g]); cuerpo.lejos.destino = [e.left + (tu ? e.width / 2 : 60), e.top + 10]; cuerpo.lejos.mirar(...cuerpo.lejos.destino);
    decirTexto(tu ? 'Es lo primero que le dibujaste, dentro de un círculo. Es tu nombre.' : 'Es lo primero que la otra le dibujó, dentro de un círculo. Es su nombre.');
    for (const m of [S.lejos, S.cerca]) if (!m.signos.some(s => s.quien === quien)) m.ponerNombre(quien, g);
    cuerpo.cerca.saltar(2); alegria(TONO.lejos); pintarDiccionario(); guardar(); await pausa(4200, v); cuerpo.lejos.destino = null; await arena.lavar(); sigue(v);
  }
  if (tu || !S.lejos.signos.some(s => s.quien === 'lejos')) {
    let g;
    if (tu) {
      decirTexto('Ahora tú. Ponle un nombre.'); await abrirMano({}); sigue(v); g = normal(arena.trazos.map(t => [...t]), 1);
      if (S.lejos.reconocer(g, 100).signo) g = enmarcar(g);
      for (const m of [S.lejos, S.cerca]) m.signos = m.signos.filter(s => s.quien !== 'lejos');
    } else {
      g = enmarcar(S.primeras.lejos ?? S.cerca.signos.at(-1).ejemplos[0], 4); decirTexto('La de cerca lo ha entendido, y hace lo mismo.'); cuerpo.cerca.animo({ orejas: 0.9 }); await pausa(1300, v); await trazar('cerca', [g]); cuerpo.cerca.destino = centro($('lejos'));
    }
    for (const m of [S.lejos, S.cerca]) m.ponerNombre('lejos', g);
    cuerpo.lejos.animo({ orejas: 1, boca: 1, lado: 0 }); cuerpo.lejos.saltar(3); alegria(TONO.lejos); decirTexto('Ya tiene nombre. Lo mira un buen rato.'); cuerpo.lejos.mirar(...arena.aPagina([arena.w / 2, arena.h / 2]));
    pintarDiccionario(); guardar(); await pausa(3200, v); cuerpo.cerca.destino = null; await arena.lavar(); sigue(v);
  }
  const de = q => M[0].signos.find(s => s.quien === q), i = S.palabra, p = S.lejos.signos.filter(s => !s.quien).sort((a, b) => val(b) - val(a))[0];
  function val(s) { const { h, p } = S.lejos.sentido(s.p); return h.cosa === i && h.n === 1 ? p : 0; }
  decirTexto('Dibuja otra vez. Ya no hay nada que pedir.'); cuerpo.lejos.animo({ orejas: 0.8, boca: 0.8, lado: 3 }); await pausa(1200, v);
  await trazar('lejos', [de('lejos'), de(quien), p].filter(Boolean).map(s => S.lejos.dibujo(s)));
  await pausa(2200, v);
  decirTexto(`Su nombre, ${tu ? 'el tuyo' : 'el de la otra'} y «${i}», la primera cosa en la que ${tu ? 'os entendisteis' : 'se entendieron'}.`);
  cuerpo.cerca.saltar(1); alegria(TONO.cerca); S.fase = 'libre'; guardar(); await pausa(6000, v); await arena.lavar(); sigue(v);
}

// ---------- Después: lo que se dice, aparece ----------
function aparecer(o) {
  const M = $('mundo'), e = Math.max(innerWidth / 1600, innerHeight / 1000), W = innerWidth, lado = azar() < 0.5, x0 = lado ? azar() * 0.24 + 0.05 : azar() * 0.22 + 0.72;
  for (let k = 0; k < o.num; k++) {
    const n = document.createElement('div'), ancho = Math.max(34, Math.min(74, W * 0.06)) * (o.cosa === 'barco' ? 0.95 : 1); n.className = 'suelto ' + o.cosa; n.innerHTML = dibujoDe({ ...o, num: 1 });
    const y = { pez: 285 + k * 14, barco: 212 + k * 16, concha: 372 + azar() * 70, estrella: 372 + azar() * 70 }[o.cosa];
    n.style.cssText = `left:${x0 * W + (k - (o.num - 1) / 2) * ancho * 1.1}px;top:${y * e}px;--w:${ancho}px;--d:${k * 0.35}s`; M.append(n);
  }
  while (M.children.length > 16) M.firstChild.remove();
}
const nombreDe = (m, q) => m.signos.find(s => s.quien === q);
async function libreMirando() {
  const v = vida, habla = S.turno++ % 2 ? 'lejos' : 'cerca', oye = otra(habla), m = S[habla]; mostrar([]); desear(null);
  cuerpo.lejos.animo({ orejas: 0.5, boca: 0.5, lado: 0 }); await pausa(900, v);
  if (azar() < 0.14 && nombreDe(m, oye)) {
    decirTexto(''); await trazar(habla, [m.dibujo(nombreDe(m, oye))]); cuerpo[oye].animo({ orejas: 1, boca: 1 }); cuerpo[oye].saltar(2); alegria(TONO[oye]); decirTexto('La ha llamado por su nombre. No quería nada más.'); await pausa(3200, v); await arena.lavar(); return sigue(v);
  }
  const o = uno(TODO), d = m.decir(o, TODO); decirTexto(`La de ${habla} dice algo.`);
  await trazar(habla, d.u.flatMap(x => Array.from({ length: x.veces }, () => m.dibujo(x.signo))), () => pensar(oye, TODO));
  const { u, k } = pensar(oye, TODO), e = TODO[k], ok = igual(e, o); await pausa(900, v); aparecer(e); S.veces++; if (ok) S.bien++;
  S[oye].premiar(u, ok); S[oye].aprender(u, TODO, o); m.premiar(d.u, ok); m.aprender(d.u, TODO, o, true);
  cuerpo[oye].saltar(1); cuerpo.lejos.animo(ok ? { orejas: 1, boca: 1 } : { orejas: 0.3, boca: 0.7, lado: 7 }); (ok ? alegria : duda)(TONO[oye]);
  decirTexto(ok ? `${may(frase(o, true, false))}.` : `Quería decir ${frase(o, true, false)}. Ha salido ${frase(e, true, false)}.`); pintarDiccionario(); guardar();
  await pausa(3400, v); await arena.lavar(); sigue(v);
}
async function libreContigo() {
  const v = vida; mostrar([]); desear(null); cuerpo.lejos.animo({ orejas: 0.5, boca: 0.5, lado: 0 });
  if (!nombreDe(S.lejos, 'tu') && S.contigo >= 3) { S.fase = 'nombres'; return; }
  $('cuenta').hidden = false;
  decirTexto(unaVez('libre', 'La playa es vuestra. Lo que le digas y entienda, aparece.') ?? 'Dile algo.');
  let r; try { r = await abrirMano({ pensar: () => { const t = pensar('lejos', TODO); return t.u.length > 1 && t.u.every(x => !x.g || x.palitos || (x.signo && S.lejos.sentido(x.p).p > 0.6)); } }); } finally { $('cuenta').hidden = true; }
  sigue(v);
  if (r.habla) {
    const o = uno(TODO), d = S.lejos.decir(o, TODO); decirTexto('Quiere contarte algo.'); await trazar('lejos', d.u.flatMap(x => Array.from({ length: x.veces }, () => S.lejos.dibujo(x.signo)))); await pausa(2600, v);
    aparecer(o); alegria(TONO.lejos); cuerpo.lejos.saltar(1); decirTexto(`${may(frase(o, true, false))}.`); await pausa(2800, v); await arena.lavar(); return sigue(v);
  }
  if (!S.primeras.tu) S.primeras.tu = normal(arena.trazos.map(t => [...t]), 1);
  const u = S.lejos.leer(arena.trazos, arena.h), q = u.filter(x => x.signo?.quien).map(x => x.signo.quien);
  if (q.length) {
    cuerpo.lejos.animo({ orejas: 1, boca: 1, lado: 0 }); cuerpo.lejos.saltar(q.length + 1); alegria(TONO.lejos); if (q.includes('tu')) cuerpo.lejos.destino = [innerWidth / 2, innerHeight - 40];
    decirTexto(q.length > 1 ? 'Los dos nombres, juntos en la misma arena.' : q[0] === 'lejos' ? 'La has llamado por su nombre.' : q[0] === 'tu' ? 'Sabe que hablas de ti.' : 'Mira a su amiga.');
    await pausa(2800, v); cuerpo.lejos.destino = null; await arena.lavar(); return sigue(v);
  }
  const P = S.lejos.entender(u, TODO), max = Math.max(...P), nueva = u.some(x => x.g && !x.palitos && (!x.signo || S.lejos.sentido(x.p).p < 0.4)); let o;
  if (nueva) {
    const orden = TODO.map((x, i) => [P[i] * (0.6 + azar()), x]).sort((a, b) => b[0] - a[0]).map(x => x[1]), op = [];
    for (const x of orden) if (op.length < 4 && op.every(y => DIMS.filter(d => x[d] !== y[d]).length > 1)) op.push(x);
    mostrar(op); decirTexto('Esa seña no la conoce. ¿Se parece a alguna de estas cosas?'); cuerpo.lejos.animo({ orejas: -0.2, boca: 0, lado: 9 }); duda(TONO.lejos);
    const k = await elegirCosa(); sigue(v); o = op[k]; S.lejos.aprender(u, op, o); marcarBien(k); decirTexto('Ah.'); cuerpo.lejos.animo({ orejas: 1, boca: 0.9, lado: 0 });
  } else { const c = TODO.filter((_, i) => P[i] > max * 0.8), menos = Math.min(...c.map(x => x.num)); o = uno(c.filter(x => x.num === menos)); S.lejos.premiar(u, true); decirTexto(`${may(frase(o, true, false))}.`); S.contigo++; }
  aparecer(o); alegria(TONO.lejos); cuerpo.lejos.saltar(1); pintarDiccionario(); guardar(); await pausa(2400, v); await arena.lavar(); sigue(v);
}
$('cuenta').onclick = () => mano?.pide?.();

// ---------- Vivir ----------
async function vivir() {
  const v = ++vida; mano?.no?.(); mano = null;
  arena.trazos = []; arena.marcas = []; arena.pintar(); cuerpo.lejos.destino = cuerpo.cerca.destino = null; cuerpo.lejos.rapida = cuerpo.cerca.rapida = false;
  document.body.classList.toggle('sentado', S.sentado); cuerpo.cerca.oculta = S.sentado; $('sentarse').textContent = S.sentado ? 'Levantarme' : 'Sentarme yo'; $('sentarse').className = S.sentado ? '' : 'fuerte'; $('cuenta').hidden = true;
  pintarDiccionario();
  try {
    if (S.vuelve && S.sentado && nombreDe(S.lejos, 'tu')) { S.vuelve = false; mostrar([]); decirTexto('Te ha visto llegar.'); cuerpo.lejos.saltar(3); await pausa(900, v); await trazar('lejos', [S.lejos.dibujo(nombreDe(S.lejos, 'tu'))]); decirTexto('Se acuerda de ti.'); await pausa(2600, v); await arena.lavar(); sigue(v); }
    for (;;) { if (S.fase === 'ronda') await ronda(); else if (S.fase === 'nombres') await nombres(); else await (S.sentado ? libreContigo() : libreMirando()); sigue(v); }
  } catch (e) { if (!(e instanceof Cambio)) throw e; }
}
$('sentarse').onclick = () => { S.sentado = !S.sentado; if (S.sentado) { S.camino.turno += S.camino.turno % 2; if (S.fase === 'nombres') S.contigo = 9; } guardar(); vivir(); };
$('sonido').onclick = e => { const si = e.currentTarget.ariaPressed !== 'true'; e.currentTarget.ariaPressed = String(si); sonar(si); if (si) alegria(294); };
$('saber').onclick = () => $('carta').showModal();
$('cerrar').onclick = () => $('carta').close();
$('nueva').onclick = () => { $('carta').close(); $('mundo').replaceChildren(); nacer({ sentado: S.sentado }); guardar(); vivir(); };

let antes = performance.now();
(function latir(t) { const dt = Math.min(0.1, (t - antes) / 1000); antes = t; cuerpo.lejos.cuadro(t, dt); cuerpo.cerca.cuadro(t, dt); requestAnimationFrame(latir); })(antes);

const r = recordado(); nacer(r); if (r) S.vuelve = true;
// Para las pruebas: ?rapido=8 acelera el tiempo.
rapido = Math.max(1, +new URLSearchParams(location.search).get('rapido') || 1);
window.playa = { get S() { return S; } };
vivir();
