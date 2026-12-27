// La isla: un levantamiento lento contra una lluvia paciente.
//
// Cada paso inunda el relieve desde el mar (priority-flood). Esa inundación da
// gratis tres cosas: por dónde sale el agua de cada celda, un orden de aguas
// abajo a aguas arriba, y la garantía de que ningún río muere en un hoyo.
// Después se resuelve de forma implícita la ley de potencia fluvial,
//   dh/dt = U - K·A^m·S,  con m = 1/2 (Braun y Willett, 2013).

import { crearRuido } from './azar.js';
import { Monticulo } from './monticulo.js';

export const N = 224;
const DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1];
const DL = [1, 1, 1, 1, Math.SQRT2, Math.SQRT2, Math.SQRT2, Math.SQRT2];

export function vecinas(i, f) {
  const x = i % N, y = (i / N) | 0;
  for (let d = 0; d < 8; d++) {
    const a = x + DX[d], b = y + DY[d];
    if (a >= 0 && b >= 0 && a < N && b < N) f(b * N + a, DL[d]);
  }
}

// Generador: cede el relieve de vez en cuando para poder verlo nacer.
export function* levantar(azar, pasos = 70) {
  const ruido = crearRuido(azar), T = N * N;
  const h = new Float32Array(T), sube = new Float32Array(T), dureza = new Float32Array(T);
  const ox = azar.entre(0, 99), oy = azar.entre(0, 99), giro = azar.entre(0, Math.PI), alarga = azar.entre(1, 1.4);
  const c = Math.cos(giro), s = Math.sin(giro);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, u = x / N * 2 - 1, v = y / N * 2 - 1;
    const a = (u * c + v * s) * 1.12, b = (-u * s + v * c) * alarga * 1.12;
    const borde = Math.max(Math.abs(u), Math.abs(v));
    const m = 0.8 - Math.hypot(a, b) + 0.62 * ruido(ox + u * 2.1, oy + v * 2.1, 6) - Math.max(0, borde - 0.8) * 5;
    const sierra = 1 - Math.abs(ruido(ox + 40 + u * 1.5, oy + v * 1.5, 3)) * 2.2;
    sube[i] = m > 0 ? Math.min(1, 0.18 + m * 1.5) * (0.35 + Math.max(0, sierra)) : 0;
    dureza[i] = 1 + 0.45 * ruido(ox + u * 5, oy + 70 + v * 5, 3);
    h[i] = m > 0 ? 0.02 + 0.03 * azar() + m * 0.1 : Math.max(-1, m * 1.6) - 0.004;
  }
  const rec = new Int32Array(T), orden = new Int32Array(T), area = new Float32Array(T), visto = new Uint8Array(T);
  const mon = new Monticulo(T);

  const drenar = () => {
    visto.fill(0); mon.n = 0; let n = 0;
    for (let i = 0; i < T; i++) if (h[i] <= 0) {
      visto[i] = 1; rec[i] = -1; let costa = false;
      vecinas(i, j => { if (h[j] > 0) costa = true; });
      if (costa) mon.mete(i, h[i]);
    }
    while (mon.n) {
      const i = mon.saca();
      if (h[i] > 0) orden[n++] = i;
      vecinas(i, j => {
        if (visto[j]) return;
        visto[j] = 1; rec[j] = i;
        const base = Math.max(h[i], 0) + 1e-5;
        if (h[j] < base) h[j] = base;
        mon.mete(j, h[j]);
      });
    }
    area.fill(0);
    for (let k = n - 1; k >= 0; k--) { const i = orden[k]; area[i] += 1; area[rec[i]] += area[i]; }
    return n;
  };

  const K = 0.055, DT = 1;
  for (let p = 0; p < pasos; p++) {
    const n = drenar();
    for (let k = 0; k < n; k++) {
      const i = orden[k], r = rec[i];
      const f = K * DT * dureza[i] * Math.sqrt(area[i]);
      h[i] = (h[i] + sube[i] * 0.03 * DT + f * Math.max(h[r], 0)) / (1 + f);
    }
    // Las laderas también se deslizan un poco.
    const antes = h.slice();
    for (let k = 0; k < n; k++) {
      const i = orden[k];
      const media = (antes[i - 1] + antes[i + 1] + antes[i - N] + antes[i + N]) / 4;
      if (antes[i - 1] > 0 && antes[i + 1] > 0 && antes[i - N] > 0 && antes[i + N] > 0) h[i] += 0.12 * (media - antes[i]);
      if (h[i] <= 0) h[i] = 1e-4;
    }
    if (p % 5 === 4) yield { h, avance: (p + 1) / pasos };
  }
  drenar();
  let max = 0;
  for (const v of h) if (v > max) max = v;
  for (let i = 0; i < T; i++) if (h[i] > 0) h[i] /= max;
  return { h, rec, area };
}

export const CAUDAL = 55; // celdas de cuenca a partir de las cuales hay río

// Radiografía del relieve: qué clase de sitio es cada celda.
export function leerSitios({ h, rec, area }, azar) {
  const T = N * N, entra = new Uint8Array(T), sitios = [];
  for (let i = 0; i < T; i++) if (h[i] > 0 && area[i] >= CAUDAL && rec[i] >= 0) entra[rec[i]]++;
  const marCerca = (i, R) => {
    const x = i % N, y = (i / N) | 0; let m = 0, t = 0;
    for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) {
      if (a * a + b * b > R * R || x + a < 0 || y + b < 0 || x + a >= N || y + b >= N) continue;
      t++; if (h[(y + b) * N + x + a] <= 0) m++;
    }
    return m / t;
  };
  const altoCerca = (i, R) => {
    const x = i % N, y = (i / N) | 0; let m = 0;
    for (let b = -R; b <= R; b += 2) for (let a = -R; a <= R; a += 2)
      if (x + a >= 0 && y + b >= 0 && x + a < N && y + b < N) m = Math.max(m, h[(y + b) * N + x + a]);
    return m;
  };
  for (let i = 0; i < T; i++) {
    if (h[i] <= 0 || h[i] > 0.72) continue;
    let costa = false; vecinas(i, j => { if (h[j] <= 0) costa = true; });
    const rio = area[i] >= CAUDAL;
    let tipo, v;
    if (costa && area[i] > CAUDAL * 3) { tipo = 'boca'; v = 3 + Math.log(area[i]) / 4; }
    else if (costa) {
      const m = marCerca(i, 9);
      if (m > 0.63) { tipo = 'cabo'; v = 1.4 + m; } else if (m < 0.4) { tipo = 'bahía'; v = 2.1 - m; } else continue;
    } else if (entra[i] > 1) { tipo = 'dos ríos'; v = 1.9 + Math.log(area[i]) / 9; }
    else if (rio && area[i] < CAUDAL * 1.15 && h[i] > 0.15) { tipo = 'fuente'; v = 1.45; }
    else if (rio) { const a = altoCerca(i, 7) - h[i]; tipo = a > 0.22 ? 'valle' : 'vado'; v = 1.35 + Math.min(a, 0.5); }
    else if (area[i] < 4 && h[i] > 0.3) { tipo = 'monte'; v = 1.2; }
    else if (h[i] < 0.12) { tipo = 'llano'; v = 1.15; }
    else if (area[i] < 12) { tipo = 'bosque'; v = 1.05; }
    else continue;
    sitios.push({ i, x: i % N, y: (i / N) | 0, tipo, v: v + azar() * 0.9 });
  }
  sitios.sort((a, b) => b.v - a.v);
  const elegidos = [];
  for (const s of sitios) {
    if (elegidos.length >= 64) break;
    const hueco = s.tipo === 'llano' || s.tipo === 'bosque' ? 14 : 11.5;
    if (elegidos.every(e => Math.hypot(e.x - s.x, e.y - s.y) > hueco)) elegidos.push(s);
  }
  return elegidos;
}

// De quién es cada celda y cuánto cuesta ir de un pueblo al de al lado.
export function caminos({ h, area }, sitios) {
  const T = N * N, coste = new Float32Array(T).fill(Infinity), dueno = new Int16Array(T).fill(-1);
  const mon = new Monticulo(T);
  sitios.forEach((s, k) => { coste[s.i] = 0; dueno[s.i] = k; mon.mete(s.i, 0); });
  const paso = (i, j, d) => {
    if (h[j] <= 0) return d * 2.2;
    const cuesta = Math.abs(h[j] - Math.max(h[i], 0));
    return d * (1 + 22 * cuesta + 3.5 * h[j] + (area[j] > CAUDAL * 8 ? 1.2 : 0));
  };
  while (mon.n) {
    const i = mon.saca();
    if (mon.clave > coste[i]) continue;
    vecinas(i, (j, d) => {
      const c = coste[i] + paso(i, j, d);
      if (c < coste[j]) { coste[j] = Math.fround(c); dueno[j] = dueno[i]; mon.mete(j, coste[j]); }
    });
  }
  const lazos = new Map();
  for (let i = 0; i < T; i++) vecinas(i, (j, d) => {
    const a = dueno[i], b = dueno[j];
    if (a >= b) return;
    const c = coste[i] + coste[j] + paso(i, j, d), k = a * 1000 + b;
    if (!(lazos.get(k) <= c)) lazos.set(k, c);
  });
  const vec = sitios.map(() => []);
  for (const [k, c] of lazos) {
    const a = (k / 1000) | 0, b = k % 1000;
    vec[a].push({ a: b, c }); vec[b].push({ a, c });
  }
  return { dueno, vec };
}

// Ríos como cadenas de puntos, del nacimiento al mar o a un río mayor.
export function trazarRios({ h, rec, area }) {
  const T = N * N, mayor = new Int32Array(T).fill(-1), cabezas = [];
  for (let i = 0; i < T; i++) {
    if (h[i] <= 0 || area[i] < CAUDAL) continue;
    const r = rec[i];
    if (mayor[r] < 0 || area[i] > area[mayor[r]]) mayor[r] = i;
  }
  for (let i = 0; i < T; i++) if (h[i] > 0 && area[i] >= CAUDAL && mayor[i] < 0) cabezas.push(i);
  return cabezas.map(i => {
    const p = [i];
    for (;;) {
      const r = rec[i];
      p.push(r);
      if (h[r] <= 0 || mayor[r] !== i) break;
      i = r;
    }
    return { celdas: p, caudal: area[p.at(-2)], alMar: h[p.at(-1)] <= 0 };
  }).sort((a, b) => b.celdas.length - a.celdas.length);
}
