// La cabeza de una criatura.
//
// No trae ningún idioma. Trae ojos (reconoce si un garabato se parece a algo),
// y una manera de dudar: para cada seña guarda la probabilidad de las 80 cosas
// que podría querer decir, y la corrige con cada malentendido.

import { nube, normal, parecido, separar, podar, curva, aMano, garabato, caja, mover, MISMO, NUBES, ICONOS } from './trazo.js';

export const DIM = { cosa: ['pez', 'concha', 'estrella', 'barco'], color: ['rojo', 'azul', 'amarillo'], num: [1, 2, 3] };
export const DIMS = Object.keys(DIM);
export const RASGOS = DIMS.flatMap(d => DIM[d].map(v => ({ d, v })));

// Hipótesis: un valor o «me da igual» en cada dimensión.
export const HIP = [];
for (const cosa of [null, ...DIM.cosa]) for (const color of [null, ...DIM.color]) for (const num of [null, ...DIM.num])
  HIP.push({ cosa, color, num, n: (cosa !== null) + (color !== null) + (num !== null) });
const cabe = (h, o) => (h.cosa === null || h.cosa === o.cosa) && (h.color === null || h.color === o.color) && (h.num === null || h.num === o.num);
const simple = (d, v) => HIP.findIndex(h => h.n === 1 && h[d] === v);
const ruido = ctx => 0.05 * (3 / Math.max(3, ctx.length)) ** 1.5; // cuanto más hay donde elegir, menos vale señalar de más
const normaliza = p => { let s = 0; for (const x of p) s += x; return p.map(x => x / s); };
export const igual = (a, b) => DIMS.every(d => a[d] === b[d]);

export class Mente {
  constructor(azar, datos) {
    this.azar = azar; this.signos = []; this.orden = {}; this.sig = 1; this.repite = 0; this.estilo = Math.floor(azar() * 4);
    if (datos) { Object.assign(this, datos); for (const s of this.signos) s.nubes = s.ejemplos.map(nube); }
  }
  guardar() {
    const { signos, orden, sig, repite, estilo } = this, red = x => Math.round(x * 10) / 10;
    return { orden, sig, repite, estilo, signos: signos.map(({ nubes, ...s }) => ({ ...s, p: s.p.map(x => +x.toPrecision(4)), ejemplos: s.ejemplos.map(g => mover(g, (x, y) => [red(x), red(y)])) })) };
  }

  // ---- Ver ----
  reconocer(g, ref) {
    const n = nube(normal(g, ref)); let mejor = null, d = MISMO;
    for (const s of this.signos) for (const e of s.nubes) { const q = parecido(n, e); if (q < d) { d = q; mejor = s; } }
    return { signo: mejor, d, n };
  }
  // Primera impresión de una seña nueva: lo sencillo antes que lo rebuscado, lo
  // que se parece antes que lo que no. Y si ya tienes una palabra para algo, la nueva
  // será para otra cosa; si la palabra era solo mía, puede que tú prefieras la tuya.
  impresion(n) {
    const p = HIP.map(h => [0.03, 1, 0.035, 0.006][h.n]);
    for (const { d, v } of RASGOS) {
      if (d === 'color') continue; // ningún garabato se parece a «azul»
      const i = simple(d, v), q = Math.min(...NUBES[v].map(t => parecido(n, t)));
      p[i] *= 1 + 60 * Math.exp(-((q / 9) ** 2));
    }
    return normaliza(p.map((x, i) => x * (1 - Math.max(0, ...this.signos.filter(s => !s.quien).map(s => s.p[i] * (s.suya ? 0.92 : 0.45))))));
  }
  // De los trazos en la arena a una lista de señas.
  leer(trazos, ref) {
    if (!trazos.length) return [];
    const grupos = separar(trazos, ref * 0.09), u = [];
    if (grupos.length > 1) { const t = this.reconocer(trazos, ref); if (t.signo?.quien) return [{ ...t, g: trazos, p: t.signo.p }]; }
    for (const g of grupos) {
      const r = this.reconocer(g, ref), ant = u.at(-1);
      if (ant && (r.signo ? ant.signo === r.signo : !ant.signo && parecido(ant.n, r.n) < MISMO)) { ant.veces++; ant.g = [...ant.g, ...g]; continue; }
      u.push({ ...r, g, una: g, veces: 1, p: r.signo ? r.signo.p : this.impresion(r.n) });
    }
    for (const x of [...u]) if (x.veces > 1) {
      const rep = Math.min(3, x.veces), r = { rep, g: x.g, p: this.deVeces(rep) };
      // Repetir un pez es decir cuántos peces. Repetir un palito es contar con palitos.
      const cuenta = HIP.reduce((a, h, i) => a + (h.num !== null && h.n === 1 ? x.p[i] : 0), 0) > 0.4;
      if (cuenta) u[u.indexOf(x)] = { ...r, palitos: true }; else u.push(r);
    }
    return this.conSilencio(u);
  }
  deVeces(n) { const p = HIP.map(() => 0.002); p[simple('num', n)] = 1; return normaliza(p); }
  // Si para decir «dos» se repite, no repetir también dice algo.
  conSilencio(u) {
    if (this.repite < 1 || !u.length || u.some(x => x.rep || this.sentido(x.p).h.num !== null)) return u;
    const p = this.deVeces(1).map(x => x * 0.7); p[0] += 0.3;
    return [...u, { callado: true, p }];
  }
  sentido(p) { let k = 0; for (let i = 1; i < p.length; i++) if (p[i] > p[k]) k = i; return { h: HIP[k], p: p[k] }; }

  // ---- Entender ----
  // Quien habla elige señas que distinguen; una seña vale más cuantas menos cosas señala.
  encaje(p, ctx) {
    const w = ctx.map(() => 0), RUIDO = ruido(ctx);
    HIP.forEach((h, i) => {
      if (p[i] < 1e-5) return;
      const si = ctx.map(o => cabe(h, o)), n = si.filter(Boolean).length;
      ctx.forEach((_, k) => { w[k] += p[i] * (si[k] ? n ** -1.5 : RUIDO); });
    });
    return w;
  }
  entender(u, ctx) {
    let w = ctx.map(() => 1);
    for (const x of u) if (!x.signo?.quien) { const e = this.encaje(x.p, ctx); w = w.map((v, k) => v * e[k]); }
    return normaliza(w);
  }

  // ---- Aprender ----
  aprender(u, ctx, meta, mia = false) {
    const t = ctx.findIndex(o => igual(o, meta)), us = u.filter(x => !x.signo?.quien);
    const RUIDO = ruido(ctx), E = us.map(x => this.encaje(x.p, ctx));
    const nuevas = us.map((x, i) => {
      if (x.rep || x.callado) return null;
      const otras = ctx.map((_, k) => E.reduce((a, e, j) => j === i ? a : a * e[k], 1));
      return normaliza(HIP.map((h, q) => {
        const si = ctx.map(o => cabe(h, o)), n = si.filter(Boolean).length; let s = 0, vt = 0;
        ctx.forEach((_, k) => { const v = (si[k] ? n ** -1.5 : RUIDO) * otras[k]; s += v; if (k === t) vt = v; });
        return Math.pow(x.p[q], 0.98) * (vt / s) * (si[t] ? 1 : 0.2) + 1e-7;
      }));
    });
    us.forEach((x, i) => {
      if (x.rep) { if (meta.num === x.rep && !x.palitos) this.repite++; return; }
      if (x.callado) return;
      let s = x.signo;
      if (!s) { s = { id: this.sig++, ejemplos: [], nubes: [], usos: 0, bien: 0, mal: 0, mia, p: x.p }; this.signos.push(s); x.signo = s; }
      // Si estaba muy segura y era justo lo contrario, vuelve a mirar la seña con ojos nuevos.
      const seguro = this.sentido(s.p);
      if (seguro.p > 0.5 && !cabe(seguro.h, meta)) { const f = this.impresion(s.nubes[0] ?? x.n); nuevas[i] = normaliza(nuevas[i].map((v, q) => 0.35 * v + 0.65 * f[q] * (cabe(HIP[q], meta) ? 1 : 0.05))); }
      s.p = nuevas[i]; s.usos++;
      if (!mia && x.una) this.recordar(s, x);
    });
    if (!mia) { // El orden también se pega.
      const ds = us.map(x => x.callado || x.rep ? null : DIMS.filter(d => this.sentido(x.p).h[d] !== null)).filter(d => d?.length === 1).map(d => d[0]);
      ds.forEach((a, i) => ds.slice(i + 1).forEach(b => { if (a !== b) { this.orden[a + b] = (this.orden[a + b] ?? 0) + 1; } }));
    }
    // Una seña que no ha servido nunca se abandona.
    this.signos = this.signos.filter(s => s.quien || !(s.mal >= 2 && s.bien === 0));
    return us.map(x => x.signo).filter(Boolean);
  }
  recordar(s, { una: g }) {
    const e = normal(g, caja(g).w || 1);
    s.ejemplos.unshift(e); s.nubes.unshift(nube(e)); s.suya = true;
    if (s.ejemplos.length > 4) { s.ejemplos.pop(); s.nubes.pop(); }
  }
  premiar(u, ok) { for (const x of u) if (x.signo) ok ? x.signo.bien++ : x.signo.mal++; }
  nombrado(d, v) {
    if (d === 'num' && this.repite > 0) return 1;
    const i = simple(d, v); return Math.max(0, ...this.signos.filter(s => !s.quien).map(s => s.p[i]));
  }

  // ---- Hablar ----
  // Busca lo más corto que cree que el otro entenderá. Si no le alcanza, inventa.
  decir(meta, ctx) {
    const t = ctx.findIndex(o => igual(o, meta));
    const caben = this.signos.filter(s => !s.quien && this.sentido(s.p).p > 0.42 && cabe(this.sentido(s.p).h, meta) && this.sentido(s.p).h.n > 0)
      .map(s => ({ signo: s, p: s.p, veces: 1 }));
    const reps = this.repite > 0 && meta.num > 1 ? [null, { rep: meta.num, p: this.deVeces(meta.num) }] : [null];
    const lados = [[]];
    caben.forEach((a, i) => { lados.push([a]); caben.slice(i + 1).forEach((b, j) => { lados.push([a, b]); caben.slice(i + j + 2).forEach(c => lados.push([a, b, c])); }); });
    let mejor = null;
    for (const l of lados) for (const r of reps) {
      if (!l.length) continue;
      const u = this.conSilencio(r ? [...l, r] : l), P = this.entender(u, ctx)[t];
      const v = P - 0.035 * l.length + l.reduce((s, x) => s + (x.signo.suya ? 0.02 : 0) + Math.min(x.signo.bien, 5) * 0.004, 0);
      if (!mejor || v > mejor.v) mejor = { u, P, v };
    }
    let u = mejor?.u ?? [], nueva = null;
    if (!mejor || mejor.P < 0.72) {
      let R = null;
      for (const d of DIMS) {
        if (this.nombrado(d, meta[d]) > 0.42 || ctx.every(o => o[d] === meta[d])) continue;
        const p = HIP.map(() => 0.1 / HIP.length); p[simple(d, meta[d])] += 0.9;
        const base = (mejor?.u ?? []).filter(x => !x.callado);
        for (const l of base.length ? [[], base] : [[]]) { const P = this.entender([...l, { p }], ctx)[t] - 0.035 * l.length; if (!R || P > R.P + 0.02) R = { P, d, p, l }; }
      }
      if (R && R.P > (mejor?.P ?? 0) + 0.08) { nueva = this.inventar(R.d, meta[R.d], R.p); u = [...R.l, { signo: nueva, p: nueva.p, veces: 1 }]; }
    }
    if (!u.length) u = caben.slice(0, 1);
    const rep = u.find(x => x.rep), dim = x => DIMS.find(d => this.sentido(x.p).h[d] !== null) ?? 'cosa';
    u = u.filter(x => !x.rep && !x.callado).sort((a, b) => this.antes(dim(a), dim(b)));
    if (rep) (u.find(x => dim(x) === 'cosa') ?? u[0]).veces = rep.rep;
    return { u, nueva };
  }
  antes(a, b) { const d = (this.orden[b + a] ?? 0) - (this.orden[a + b] ?? 0); return d || DIMS.indexOf(a) - DIMS.indexOf(b); }
  inventar(d, v, p) {
    const op = d === 'color' ? [garabato(this.azar)] : ICONOS[v]; let g = op[this.estilo % op.length];
    for (let k = 0; k < 40; k++) { if (!this.reconocer(g, 100).signo) break; g = k < op.length ? op[k] : garabato(this.azar); }
    return this.adoptar(g, p, {});
  }
  adoptar(g, p, extra) {
    const e = normal(g, caja(g).w || 1), s = { id: this.sig++, ejemplos: [e], nubes: [nube(e)], p, usos: 0, bien: 0, mal: 0, mia: true, ...extra };
    this.signos.push(s); return s;
  }
  ponerNombre(quien, g) { return this.adoptar(g, HIP.map((_, i) => i ? 0 : 1), { quien }); }

  // Cuanto más se entienden, menos hace falta dibujar (Garrod y otros, 2007).
  dibujo(s) {
    let g = s.ejemplos[0]; this.breve = false;
    if (!s.quien) for (let q = Math.min(s.bien, 9); q > 1; q--) {
      let h = g.map(t => { const r = podar(t, q * 1.1); return r.length > 4 ? curva(r, 5) : r; });
      if (q > 3 && h.length > 2) { const m = h.map(t => t.reduce((a, p, i) => i ? a + Math.hypot(p[0] - t[i - 1][0], p[1] - t[i - 1][1]) : 0, 0)); h = h.filter((_, i) => m[i] > Math.min(...m) + 1e-6 || m.indexOf(Math.min(...m)) !== i); }
      const r = this.reconocer(h, 100);
      if (r.signo === s && r.d < MISMO * 0.55) { g = h; this.breve = q > 3; break; }
    }
    return aMano(g, this.azar, 0.5);
  }
}

// Marco para los nombres propios: lo primero que me dibujaste, dentro de un círculo.
export function enmarcar(g, lados = 0) {
  const n = lados || 30, R = lados ? 62 : 54;
  const aro = Array.from({ length: n + 1 }, (_, i) => [R * Math.cos(-Math.PI / 2 + i * 2 * Math.PI / n), R * Math.sin(-Math.PI / 2 + i * 2 * Math.PI / n)]);
  return [aro, ...mover(normal(g, 100), (x, y) => [x * 0.55, y * 0.55 + (lados === 3 ? 10 : 0)])];
}
