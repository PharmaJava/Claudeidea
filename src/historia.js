// Dos mil cuatrocientos años en pasos de diez.
//
// Nada de lo que ocurre aquí mira el significado de los nombres: los cambios
// son ciegos, viajan de vecino en vecino y se cansan en los puertos de montaña.

import { CAMBIOS, LISTA, CONCEPTOS, aplicar, componer, crearLexico, adaptar, inventarioDe, distancia, glosar, escribir, mayuscula, abreviar, acunar } from './lengua.js';
import { desgaste, oirPalabras, ordenar, CLARO, OSCURO, CREIBLE } from './etimologia.js';
import { N } from './terreno.js';

export const FIN = 2400, PASO = 10;

const MODIFICA = {
  boca: ['río', 'grande', 'negro', 'sal', 'pez', 'viejo', 'lobo', 'sol'], 'dos ríos': [], cabo: ['viento', 'pájaro', 'negro', 'muerto', 'blanco', 'luna', 'sol'],
  'bahía': ['pez', 'luna', 'blanco', 'grande', 'viento', 'sal', 'pequeño'], valle: ['oveja', 'roble', 'sol', 'viejo', 'cabra', 'rey', 'abeja', 'noche'],
  vado: ['piedra', 'alto', 'perro', 'viejo', 'muerto', 'cabra'], fuente: ['blanco', 'lobo', 'madre', 'miel', 'rojo', 'luna'],
  monte: ['cabra', 'fuego', 'viento', 'alto', 'rojo', 'lobo', 'pájaro', 'hueso'], llano: ['viento', 'pan', 'grande', 'sol', 'oveja', 'rey'], bosque: ['negro', 'lobo', 'abeja', 'viejo', 'pájaro', 'muerto'],
};

export function vivir(isla, azar) {
  const { sitios, vec, rios, picos } = isla;
  const pueblos = sitios.map((s, id) => ({ id, ...s, desde: Infinity, lengua: null, lex: null, hist: null, peso: (s.tipo === 'boca' ? 1.7 : s.tipo === 'monte' ? 0.6 : 1) * azar.entre(0.6, 1.5), ultimo: {}, tonos: [] }));
  const lugares = [], ondas = [], anales = [], lenguas = {};
  let t = 0;

  const anota = (tipo, texto, extra = {}) => anales.push({ t, tipo, texto, ...extra });
  const pon = (p, c, f, causa) => { p.lex[c] = f; p.hist[c].push({ t, f, causa }); };
  const nombreDe = p => lugares[p.id].forma;
  const Nombre = p => mayuscula(escribir(nombreDe(p)));

  // ---- Poner nombres ----
  const usadas = new Map();
  const elegirSentido = (tipo, libre) => {
    const cabeza = tipo === 'dos ríos' ? 'río' : tipo;
    if (tipo === 'dos ríos' && azar() < 0.3) return [cabeza, 'dos'];
    const mods = tipo === 'dos ríos' ? ['grande', 'negro', 'rey', 'casa', 'piedra', 'pan'] : MODIFICA[tipo];
    if (azar() < 0.12) return [azar.uno(['casa', 'gente', 'piedra', 'pan']), azar.uno(['nuevo', 'viejo', 'grande', 'rey', 'madre', 'blanco'].filter(c => CONCEPTOS[c]))];
    const m = azar.pesado(mods, c => 1 / (1 + 6 * (usadas.get(cabeza + c) ?? 0)));
    return [cabeza, m];
  };
  const bautizar = (l, p, [nucleo, mod], causa) => {
    usadas.set(nucleo + mod, (usadas.get(nucleo + mod) ?? 0) + 1);
    const partes = ordenar(p.lengua, nucleo, mod);
    l.sentido = { glosa: glosar([nucleo, mod]), partes, formas: partes.map(c => p.lex[c]), lengua: p.lengua };
    l.forma = componer(l.sentido.formas);
    l.hist.push({ t, f: l.forma, causa, sentido: l.sentido });
  };
  const muda = (l, f, causa) => { if (f !== l.forma) { l.forma = f; l.hist.push({ t, f, causa }); } };

  sitios.forEach((s, id) => lugares.push({ id, clase: 'pueblo', dueno: id, x: s.x, y: s.y, hist: [], forma: null }));
  rios.forEach(r => lugares.push({ id: lugares.length, clase: 'río', dueno: -1, x: r.x, y: r.y, celdas: r.celdas, hist: [], forma: null }));
  picos.forEach(c => lugares.push({ id: lugares.length, clase: 'cumbre', dueno: -1, x: c.x, y: c.y, hist: [], forma: null }));
  // Ríos y cumbres viven en boca del pueblo que los nombra.
  const adoptarPaisaje = p => {
    for (const l of lugares) {
      if (l.clase === 'pueblo' || l.forma) continue;
      const cerca = l.clase === 'río' ? l.celdas.some(c => Math.hypot(c % N - p.x, ((c / N) | 0) - p.y) < 6) : Math.hypot(l.x - p.x, l.y - p.y) < 26;
      if (!cerca) continue;
      l.dueno = p.id;
      const mods = l.clase === 'río' ? ['negro', 'grande', 'rojo', 'pez', 'viejo', 'blanco', 'madre', 'rey'] : ['alto', 'viento', 'viejo', 'fuego', 'blanco', 'madre', 'muerto'];
      bautizar(l, p, [l.clase === 'río' ? 'río' : 'monte', azar.pesado(mods, c => 1 / (1 + 9 * (usadas.get((l.clase === 'río' ? 'río' : 'monte') + c) ?? 0)))], { tipo: 'fundación', de: p.id });
    }
  };

  // ---- Fundar ----
  const fundar = (p, madre, lengua, lexico) => {
    p.desde = t; p.lengua = lengua;
    p.lex = { ...(madre ? madre.lex : lexico) };
    p.hist = Object.fromEntries(LISTA.map(c => [c, [{ t, f: p.lex[c], causa: { tipo: 'herencia', de: madre?.id } }]]));
    p.ultimo = { ...madre?.ultimo };
    p.tonos.push({ t, lengua, v: madre ? madre.tonos.at(-1).v : [0, 0, 0] });
    for (const o of ondas) if (madre && o.toca.has(madre.id)) o.toca.set(p.id, t);
    bautizar(lugares[p.id], p, elegirSentido(p.tipo), { tipo: 'fundación', de: madre?.id });
    adoptarPaisaje(p);
  };
  const desembarcar = (lengua, p) => {
    const lexico = crearLexico(lengua, azar);
    lenguas[lengua] = { nombre: escribir(lexico.gente), desde: t, puerto: p.id };
    return lexico;
  };

  // ---- Cambios ----
  const tinta = o => { const k = azar.entre(0.7, 1.3), a = azar() * 6.283; return [Math.cos(a) * k, Math.sin(a) * k, azar.normal() * 0.35, o]; };
  const contagiar = (o, p) => {
    o.toca.set(p.id, t);
    if (o.tipo === 'sonido') {
      p.ultimo[o.regla] = t;
      const causa = { tipo: 'sonido', onda: o.id };
      for (const c of LISTA) { const f = aplicar(o.regla, p.lex[c]); if (f !== p.lex[c]) pon(p, c, f, causa); }
      for (const l of lugares) if (l.dueno === p.id && l.forma) muda(l, aplicar(o.regla, l.forma), causa);
    } else if (p.lex[o.concepto] !== o.forma) pon(p, o.concepto, o.forma, { tipo: 'palabra', onda: o.id });
    const v = p.tonos.at(-1).v, k = o.tipo === 'sonido' ? 1 : 0.3;
    p.tonos.push({ t, lengua: p.lengua, v: v.map((x, i) => x + o.tinta[i] * k) });
  };
  const nacer = (p, o) => {
    Object.assign(o, { id: ondas.length, t, origen: p.id, lengua: p.lengua, tinta: tinta(), toca: new Map(), aliento: 1 });
    ondas.push(o); contagiar(o, p);
    return o;
  };
  const CONTRA = { cierra: 'abre', abre: 'cierra' };
  const reciente = (p, r) => t - (p.ultimo[r] ?? -1e9) < 500 || t - (p.ultimo[CONTRA[r]] ?? -1e9) < 1100;
  const innovar = p => {
    const utiles = CAMBIOS.map(r => {
      if (reciente(p, r.id)) return null;
      let n = 0;
      for (const c of LISTA) if (aplicar(r.id, p.lex[c]) !== p.lex[c]) n++;
      return n >= 4 ? { r, w: r.p * Math.sqrt(Math.min(n, 16)) } : null;
    }).filter(Boolean);
    if (!utiles.length) return;
    const { r } = azar.pesado(utiles, u => u.w);
    const o = nacer(p, { tipo: 'sonido', regla: r.id, fuerza: azar.entre(0.35, 1.25) });
    anota('sonido', `En ${Nombre(p)} empieza un cambio. ${r.n}: ${r.q}.`, { onda: o.id });
  };

  // Una palabra gastada hasta ser un suspiro, o igual a otra, deja de servir.
  const remendar = p => {
    const c = azar.uno(LISTA), f = p.lex[c];
    const doble = LISTA.find(d => d !== c && p.lex[d] === f);
    if (f.length > 2 && !doble) return;
    if (azar() > (f.length < 3 && doble ? 0.9 : 0.4)) return;
    const { r, t: clase } = CONCEPTOS[c];
    let partes = r && clase === 'n' ? ordenar(p.lengua, r[0], r[1]) : r ? [r[0], c] : [c, c === 'pequeño' ? 'hijo' : 'pequeño'];
    const forma = componer(partes.map(d => p.lex[d]));
    if (forma.length < 4 || forma.length > 9 || LISTA.some(d => p.lex[d] === forma)) return;
    const o = nacer(p, { tipo: 'palabra', concepto: c, forma, partes, antes: f, fuerza: azar.entre(0.6, 1.1) });
    const porque = doble ? `«${escribir(f)}» ya significaba también ${CONCEPTOS[doble].s}` : `«${escribir(f)}» se había quedado en nada`;
    anota('palabra', `En ${Nombre(p)}, ${porque}. Para decir ${CONCEPTOS[c].s} juntan ${partes.map(d => CONCEPTOS[d].s).join(' y ')}: «${escribir(forma)}».`, { onda: o.id, concepto: c });
  };

  // Y otras veces no hay motivo: la palabra nueva gusta más. Puede venir del
  // otro lado de la frontera o de ninguna parte, como «perro» en castellano.
  const estrenar = p => {
    const c = azar.uno(LISTA.filter(c => c !== 'dos' && c !== 'gente')), antes = p.lex[c];
    const extranjero = vec[p.id].map(v => pueblos[v.a]).find(q => q.desde <= t && q.lengua !== p.lengua);
    const { r, s } = CONCEPTOS[c], k = azar();
    let forma, partes = null, via;
    if (extranjero && k < 0.6) { forma = adaptar(extranjero.lex[c], inventarioDe(p.lex)); via = `tomándola de sus vecinos de ${Nombre(extranjero)}`; }
    else if (r && k < 0.8) { partes = ordenar(p.lengua, r[0], r[1]); forma = componer(partes.map(d => p.lex[d])); via = `juntando ${partes.map(d => CONCEPTOS[d].s).join(' y ')}`; }
    else { forma = acunar(p.lengua, azar, p.lex); via = 'y nadie sabe de dónde ha salido'; }
    if (forma.length > 9 || LISTA.some(d => p.lex[d] === forma)) return;
    const o = nacer(p, { tipo: 'palabra', concepto: c, forma, partes, antes, fuerza: azar.entre(0.9, 1.6) });
    anota('palabra', `En ${Nombre(p)}, ${s} ya no se dice «${escribir(antes)}». Se dice «${escribir(forma)}», ${via}.`, { onda: o.id, concepto: c });
  };

  const conquistar = (p, de) => {
    const viejo = p.lex, inv = inventarioDe(de.lex), antes = Nombre(p);
    p.lengua = de.lengua; p.ultimo = { ...de.ultimo };
    // Las palabras de la tierra se pegan a los recién llegados.
    const quedan = new Set();
    while (quedan.size < 3) quedan.add(azar.uno(['roble', 'cabra', 'abeja', 'vado', 'oveja', 'llano', 'pan', 'miel', 'pájaro', 'viento', 'fuente']));
    for (const c of LISTA) pon(p, c, quedan.has(c) ? adaptar(viejo[c], inv) : de.lex[c], quedan.has(c) ? { tipo: 'sustrato' } : { tipo: 'conquista', de: de.id });
    p.tonos.push({ t, lengua: p.lengua, v: [...de.tonos.at(-1).v] });
    for (const o of ondas) if (o.toca.has(de.id) && !o.toca.has(p.id)) o.toca.set(p.id, t);
    for (const l of lugares) {
      if (l.dueno !== p.id || !l.forma) continue;
      const generico = l.clase === 'río' ? 'río' : l.clase === 'cumbre' ? 'monte' : l.sentido.partes.find(c => ['boca', 'río', 'cabo', 'bahía', 'valle', 'monte', 'fuente', 'vado', 'llano', 'bosque'].includes(c));
      const oido = adaptar(l.forma, inv), azarN = azar();
      if (l.clase === 'pueblo' && azarN < 0.12) {
        l.muerto = true; bautizar(l, p, elegirSentido(p.tipo), { tipo: 'rebautizo', de: de.id });
      } else if (generico && azarN < (l.clase === 'pueblo' ? 0.3 : 0.7) && oido.length < (l.clase === 'pueblo' ? 8 : 12)) {
        const f = componer([oido, p.lex[generico]]);
        muda(l, f, { tipo: 'tautología', generico, de: de.id });
        if (l.sentido.partes.includes(generico)) l.redunda = { t, generico };
      } else muda(l, oido, { tipo: 'oído', de: de.id });
    }
    anota('conquista', `${antes} cambia de lengua. Los nuevos vecinos la llaman ${antes === Nombre(p) ? 'igual, sin saber qué dicen' : Nombre(p)}.`, { pueblo: p.id });
  };

  // ---- El reloj ----
  const costeros = pueblos.filter(p => p.tipo === 'boca');
  const puertoA = azar.uno(costeros.length ? costeros : pueblos);
  const lexA = desembarcar('A', puertoA);
  fundar(puertoA, null, 'A', lexA);
  anota('desembarco', `Llegan los primeros. Se llaman a sí mismos «${lenguas.A.nombre}», que quiere decir gente. A la ${sitios[puertoA.id].tipo} del río le ponen ${Nombre(puertoA)}: ${lugares[puertoA.id].sentido.glosa}.`, { pueblo: puertoA.id });
  const llegadaB = Math.round(azar.entre(80, 105)) * 10;
  let vivaA = true, ultimaB = 0;

  for (t = PASO; t <= FIN; t += PASO) {
    // Colonos: cada pueblo asentado busca sitio en el valle de al lado.
    for (const p of pueblos) {
      if (p.desde > t - 40) continue;
      for (const { a, c } of vec[p.id]) {
        const q = pueblos[a];
        if (q.desde === Infinity && azar() < 0.16 * Math.exp(-c / 38)) fundar(q, p, p.lengua);
        else if (q.lengua === 'A' && p.lengua === 'B' && t < llegadaB + 900 && azar() < 0.1 * Math.exp(-c / 38)) { conquistar(q, p); ultimaB = t; }
      }
    }
    if (t === llegadaB) {
      const lejos = [...pueblos].filter(p => ['boca', 'bahía', 'cabo'].includes(p.tipo))
        .sort((a, b) => Math.hypot(b.x - puertoA.x, b.y - puertoA.y) - Math.hypot(a.x - puertoA.x, a.y - puertoA.y))[0];
      const lexB = desembarcar('B', lejos);
      const falso = { id: undefined, lengua: 'B', lex: lexB, ultimo: {}, tonos: [{ v: [0, 0, 0] }] };
      const antes = lejos.lengua ? Nombre(lejos) : null;
      anota('desembarco', `Velas en la costa opuesta. Son los «${lenguas.B.nombre}» y no se entienden con nadie. Desembarcan ${antes ? `en ${antes}` : 'en una playa vacía'}.`, { pueblo: lejos.id });
      if (antes) conquistar(lejos, falso); else fundar(lejos, falso, 'B');
    }
    const vivos = pueblos.filter(p => p.desde <= t);
    // Alguien, en algún sitio, empieza a decirlo de otra manera.
    if (azar() < 0.05 + 0.11 * vivos.length / pueblos.length) innovar(azar.pesado(vivos, p => p.peso));
    if (azar() < 0.32 * vivos.length / pueblos.length) estrenar(azar.pesado(vivos, p => p.peso));
    for (let k = 0; k < vivos.length / 2; k++) remendar(azar.uno(vivos));

    for (const o of ondas) {
      if (o.aliento < 0.06) continue;
      for (const id of [...o.toca.keys()]) {
        if (o.toca.get(id) === t) continue;
        for (const { a, c } of vec[id]) {
          const q = pueblos[a];
          if (q.desde > t || o.toca.has(a) || (o.tipo === 'sonido' && reciente(q, o.regla))) continue;
          const frontera = q.lengua === o.lengua ? 1 : o.tipo === 'sonido' ? 0.1 : 0.03;
          if (azar() < 0.5 * o.fuerza * o.aliento * frontera * Math.exp(-c / 34)) contagiar(o, q);
        }
      }
      o.aliento *= 0.93;
    }

    // Un nombre que ya no dice nada pide a gritos decir algo.
    for (const l of lugares) {
      if (!l.forma) continue;
      if (azar() < 0.0012 * Math.max(0, l.forma.length - 5)) muda(l, abreviar(l.forma, azar), { tipo: 'uso' });
      if (azar() > 0.012) continue;
      const p = pueblos[l.dueno];
      if (desgaste(l.forma, l.sentido.partes, p.lex) < OSCURO) continue;
      const oye = oirPalabras(l.forma, p.lex);
      if (oye.error > CREIBLE || oye.partes.some(c => l.sentido.partes.includes(c))) continue;
      const f = componer(oye.partes.map(c => p.lex[c]));
      if (f === l.forma || distancia(f, l.forma) < 0.3) continue;
      const antes = mayuscula(escribir(l.forma));
      muda(l, f, { tipo: 'popular', partes: oye.partes });
      anota('popular', `Nadie entiende ya ${antes}. Lo corrigen a ${mayuscula(escribir(f))}, porque así se oye «${oye.partes.map(c => CONCEPTOS[c].s).join('» y «')}».`, { lugar: l.id });
    }

    if (vivaA && t > llegadaB && !vivos.some(p => p.lengua === 'A')) {
      vivaA = false; lenguas.A.muere = t;
      anota('muerte', `Muere la última persona que hablaba la lengua de los «${lenguas.A.nombre}». Quedan los nombres.`);
    }
  }
  t = FIN;
  return { pueblos, lugares, ondas, anales, lenguas };
}

// ---------- Mirar hacia atrás ----------
export function enFecha(hist, t) {
  let a = 0, b = hist.length;
  while (a < b) { const m = (a + b) >> 1; if (hist[m].t <= t) a = m + 1; else b = m; }
  return hist[a - 1];
}
export const lexicoEn = (p, t) => p.desde > t ? null : Object.fromEntries(LISTA.map(c => [c, enFecha(p.hist[c], t).f]));
export const sentidoEn = (l, t) => { let s = null; for (const e of l.hist) if (e.t <= t && e.sentido) s = e.sentido; return s; };

export function estadoDeNombre(mundo, l, t) {
  const e = enFecha(l.hist, t);
  if (!e) return null;
  const p = mundo.pueblos[l.dueno], lex = lexicoEn(p, t), s = sentidoEn(l, t);
  const lengua = enFecha(p.tonos, t).lengua;
  const d = lengua === s.lengua ? desgaste(e.f, s.partes, lex) : 1;
  const oye = oirPalabras(e.f, lex);
  const popular = oye.error <= CREIBLE && !oye.partes.every(c => s.partes.includes(c)) ? oye.partes : null;
  return { forma: e.f, sentido: s, lengua, desgaste: d, grado: d <= CLARO ? 'claro' : d < OSCURO ? 'turbio' : 'oscuro', popular, lex, dueno: p };
}
