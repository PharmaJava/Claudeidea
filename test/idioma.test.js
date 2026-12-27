import test from 'node:test';
import assert from 'node:assert/strict';
import { crearAzar } from '../src/azar.js';
import { Mente, igual, DIMS } from '../idioma/mente.js';
import { Camino, frase } from '../idioma/lecciones.js';
import { ICONOS, aMano, caja, mover, normal, nube, parecido, separar, MISMO } from '../idioma/trazo.js';

const ALTO = 220;
const poner = gs => { let x = 0; const o = []; for (const g of gs) { const n = normal(g, 100), b = caja(n); o.push(...mover(n, (a, c) => [x + a - b.x, c + 110])); x += b.w + 45; } return o; };
const hablar = (m, meta, ctx) => { const { u } = m.decir(meta, ctx); return { u, arena: poner(u.flatMap(x => Array.from({ length: x.veces }, () => m.dibujo(x.signo)))) }; };
const O = (cosa, color = 'rojo', num = 1) => ({ cosa, color, num });

function convivir(semilla) {
  const r = crearAzar(semilla), M = { lejos: new Mente(r), cerca: new Mente(r) }, c = new Camino(r), final = [];
  for (;;) {
    const q = c.siguiente([M.lejos, M.cerca]); if (!q) return { M, final };
    const H = M[q.turno], E = M[q.turno === 'lejos' ? 'cerca' : 'lejos'], { u, arena } = hablar(H, q.meta, q.ctx), v = E.leer(arena, ALTO), P = E.entender(v, q.ctx);
    const ok = igual(q.ctx[P.indexOf(Math.max(...P))], q.meta); if (q.etapa === 4) final.push(ok);
    E.premiar(v, ok); E.aprender(v, q.ctx, q.meta); H.premiar(u, ok); H.aprender(u, q.ctx, q.meta, true);
  }
}

test('la misma seña con otro pulso sigue siendo la misma', () => {
  const r = crearAzar(1);
  for (const [k, l] of Object.entries(ICONOS)) for (let i = 0; i < 8; i++) assert.ok(parecido(nube(normal(aMano(l[0], r), 100)), nube(normal(aMano(l[0], r), 100))) < MISMO, k);
});
test('las señas separadas se leen por separado', () => {
  assert.equal(separar(poner([ICONOS.pez[0], ICONOS.azul[0], ICONOS.estrella[0]]), ALTO * 0.09).length, 3);
});
test('sin haber aprendido nada, no hay palabras', () => assert.equal(new Mente(crearAzar(1)).signos.length, 0));

test('dos desconocidas acaban entendiéndose sobre cosas nuevas', () => {
  let bien = 0, n = 0;
  for (let s = 0; s < 25; s++) { const { final } = convivir(500 + s); bien += final.filter(Boolean).length; n += final.length; }
  assert.ok(bien / n > 0.62, `${bien}/${n}`); // medido en 300 parejas: 0.78; al azar sería 0.25
});
test('aprende de un malentendido', () => {
  const m = new Mente(crearAzar(4)), raro = [[[0, 0], [60, 10], [5, 60], [70, 90]]], ctx = [O('pez'), O('barco'), O('concha')];
  for (let i = 0; i < 2; i++) m.aprender(m.leer(poner([raro]), ALTO), ctx, ctx[1]);
  const P = m.entender(m.leer(poner([raro]), ALTO), ctx);
  assert.ok(P[1] > 0.7, String(P));
});
test('sabe desdecirse', () => {
  const m = new Mente(crearAzar(4)), g = [ICONOS.pez[0]].flat(), ctx = [O('pez'), O('barco'), O('concha')];
  for (let i = 0; i < 6; i++) m.aprender(m.leer(poner([g]), ALTO), ctx, ctx[2]);
  assert.equal(m.sentido(m.signos[0].p).h.cosa, 'concha');
});
test('entiende que repetir es contar, y contar con palitos', () => {
  const m = new Mente(crearAzar(2)), pez = ICONOS.pez[0], palo = ICONOS[1][0], ctx = [O('pez', 'rojo', 1), O('pez', 'rojo', 2), O('pez', 'rojo', 3)];
  for (const s of [[pez, pez, pez], [palo, palo, palo]]) { const P = m.entender(m.leer(poner(s), ALTO), ctx); assert.equal(P.indexOf(Math.max(...P)), 2); }
});
test('recuerda entre visitas', () => {
  const { M } = convivir(9), b = new Mente(crearAzar(1), JSON.parse(JSON.stringify(M.lejos.guardar())));
  assert.equal(b.signos.length, M.lejos.signos.length);
  for (const s of b.signos) assert.deepEqual(b.sentido(s.p).h, M.lejos.sentido(M.lejos.signos.find(x => x.id === s.id).p).h);
});
test('las frases concuerdan', () => {
  assert.equal(frase(O('concha', 'azul', 3)), 'las tres conchas azules');
  assert.equal(frase(O('pez', 'rojo', 2), true, false), 'dos peces rojos');
  assert.equal(frase(O('estrella', 'amarillo', 1), true, false), 'una estrella amarilla');
  assert.ok(DIMS.length === 3);
});
