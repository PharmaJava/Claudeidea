import test from 'node:test';
import assert from 'node:assert/strict';
import { aplicar, componer, escribir, fonetica, distancia, abreviar, CAMBIOS, LISTA } from '../src/lengua.js';
import { crearIslaDeUnaVez } from '../src/isla.js';
import { estadoDeNombre, enFecha, FIN } from '../src/historia.js';
import { leyenda } from '../src/etimologia.js';
import { crearAzar } from '../src/azar.js';

const deriva = (w, ...ids) => escribir(ids.reduce((x, id) => aplicar(id, x), w));

test('las reglas reproducen historias reales', () => {
  assert.equal(deriva('lúpu', 'sonoriza', 'abre'), 'lubo');
  assert.equal(deriva('térra', 'diptonga'), 'tiera');
  assert.equal(deriva('nókte', 'noche'), 'noche');
  assert.equal(deriva('kláβe', 'lloro'), 'llave');
  assert.equal(deriva('ómine', 'sincopa'), 'omne');
  assert.equal(deriva('ómre', 'epentesis'), 'ombre');
  assert.equal(deriva('skóla', 'protesis', 'diptonga'), 'escuela');
  assert.equal(deriva('áltro', 'vocaliza', 'monoptonga'), 'otro');
  assert.equal(deriva('flósis', 'rotacismo'), 'floris');
  assert.equal(deriva('sóle', 'apocope'), 'sol');
});

test('el orden de los cambios importa', () => {
  // Si cae la vocal antes de que se ablande la consonante, ya no hay «entre vocales».
  assert.notEqual(deriva('sakiráto', 'apocope', 'sonoriza'), deriva('sakiráto', 'sonoriza', 'apocope'));
});

test('ningún cambio deja una palabra sin vocal o sin acento', () => {
  for (const w of ['á', 'pá', 'tóka', 'sakiráto', 'brám', 'kwéri']) for (const c of CAMBIOS) assert.match(aplicar(c.id, w), /[áéíóú]/);
});

test('componer deja un solo acento y escribir pone las tildes debidas', () => {
  assert.equal(componer(['móko', 'áli']), 'mokáli');
  assert.equal(escribir('nosebí'), 'nosebí');
  assert.equal(escribir('kéma'), 'quema');
  assert.equal(escribir('rákar'), 'rácar');
  assert.equal(fonetica('skóla'), 'ˈskola');
});

test('la distancia es simétrica y nula consigo misma', () => {
  assert.equal(distancia('lóbo', 'lóbo'), 0);
  assert.ok(Math.abs(distancia('lóbo', 'lúpo') - distancia('lúpo', 'lóbo')) < 1e-9);
});

test('abreviar acorta y conserva el acento', () => {
  const r = crearAzar(3);
  for (let i = 0; i < 50; i++) { const x = abreviar('sakirukitúeki', r); assert.ok(x.length < 13); assert.match(x, /ú/); }
});

for (const nombre of ['sal', 'niebla', 'junco-314']) test(`la isla «${nombre}» es coherente`, () => {
  const M = crearIslaDeUnaVez(nombre), { h } = M.terreno;
  assert.ok(M.sitios.length >= 25);
  for (const r of M.cauces.filter(r => r.alMar)) assert.ok(h[r.celdas.at(-1)] <= 0);
  for (const r of M.rios) assert.ok(r.celdas.slice(1).every((c, i) => h[c] <= h[r.celdas[i]] + 1e-3), 'los ríos no suben');
  for (const p of M.pueblos.filter(p => p.desde <= FIN)) for (const c of LISTA) {
    const H = p.hist[c];
    assert.equal(enFecha(H, FIN).f, p.lex[c]);
    H.forEach((e, i) => { assert.match(e.f, /^[^áéíóú]*[áéíóú][^áéíóú]*$/, e.f); if (i) assert.ok(e.t >= H[i - 1].t); });
  }
  for (const l of M.lugares) for (const t of [0, 900, 1700, FIN]) {
    const e = estadoDeNombre(M, l, t);
    if (e?.popular) assert.doesNotMatch(leyenda(e.popular, l.id), /undefined|\b(a|de) el /);
  }
  assert.ok(M.anales.every(a => !/undefined|null/.test(a.texto)));
});

test('la misma palabra da siempre la misma isla', () => {
  const f = n => JSON.stringify(crearIslaDeUnaVez(n).lugares.map(l => l.hist.map(h => h.f)));
  assert.equal(f('tejo'), f('tejo'));
  assert.notEqual(f('tejo'), f('texo'));
});
