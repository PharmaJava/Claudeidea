// De una palabra a una isla entera.
import { semillaDe, crearAzar } from './azar.js';
import { levantar, leerSitios, caminos, trazarRios, N } from './terreno.js';
import { vivir } from './historia.js';

export function* crearIsla(nombre) {
  const s = semillaDe(nombre);
  const terreno = yield* levantar(crearAzar(s));
  const sitios = leerSitios(terreno, crearAzar(s ^ 0x51ab));
  const { dueno, vec } = caminos(terreno, sitios);
  const cauces = trazarRios(terreno);
  const rios = cauces.filter(r => r.celdas.length > 22).slice(0, 8).map(r => {
    const m = r.celdas[(r.celdas.length * 0.55) | 0];
    return { celdas: r.celdas, x: m % N, y: (m / N) | 0 };
  });
  const picos = [], orden = [...terreno.h.keys()].filter(i => terreno.h[i] > 0.5).sort((a, b) => terreno.h[b] - terreno.h[a]);
  for (const i of orden) {
    const x = i % N, y = (i / N) | 0;
    if (picos.length < 3 && picos.every(p => Math.hypot(p.x - x, p.y - y) > 26)) picos.push({ x, y, h: terreno.h[i] });
  }
  const isla = { nombre, terreno, sitios, dueno, vec, cauces, rios, picos };
  return { ...isla, ...vivir(isla, crearAzar(s ^ 0x9e37)) };
}
export function crearIslaDeUnaVez(nombre) {
  const g = crearIsla(nombre);
  let r; do r = g.next(); while (!r.done);
  return r.value;
}
