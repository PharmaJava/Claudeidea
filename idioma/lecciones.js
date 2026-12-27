// De qué se habla en cada momento. No enseña nada: solo decide qué hay en la playa.
import { DIM, DIMS, igual } from './mente.js';

export class Camino {
  constructor(azar, datos) { Object.assign(this, { azar, etapa: 0, vuelta: 0, turno: 0, vistos: [] }, datos); }
  guardar() { const { etapa, vuelta, turno, vistos } = this; return { etapa, vuelta, turno, vistos }; }
  uno(l) { return l[Math.floor(this.azar() * l.length)]; }
  baraja(l) { return [...l].map(x => [this.azar(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]); }
  // mentes: las que ya hay; sirven para saber qué falta por nombrar.
  siguiente(mentes) {
    const sabe = (d, v) => Math.min(...mentes.map(m => m.nombrado(d, v)));
    const falta = d => DIM[d].filter(v => sabe(d, v) < 0.7);
    const D = ['cosa', 'color', null, 'num', null][this.etapa];
    const tope = [11, 10, 3, 8, 6][this.etapa], minimo = [5, 5, 3, 3, 4][this.etapa];
    if (this.vuelta >= tope || (this.vuelta >= minimo && (!D || !falta(D).length))) { this.etapa++; this.vuelta = 0; if (this.etapa > 4) return null; return this.siguiente(mentes); }
    const v = this.vuelta++, e = this.etapa; this.turno++;
    let meta, ctx;
    if (D) {
      const sin = falta(D), ya = DIM[D].filter(x => !sin.includes(x));
      // La segunda vez se repite lo recién aprendido: así el otro puede usar tu palabra.
      const x = (v % 3 === 1 && ya.length) || !sin.length ? (v === 1 && ya.includes(this.ultimo) ? this.ultimo : this.uno(ya)) : this.uno(sin);
      this.ultimo = x;
      const base = e === 0 ? { cosa: null, color: this.uno(DIM.color), num: 1 } : e === 1 ? { cosa: this.uno(DIM.cosa), color: null, num: 1 } : { cosa: this.uno(DIM.cosa), color: this.uno(DIM.color), num: null };
      meta = { ...base, [D]: x };
      ctx = [meta, ...this.baraja(DIM[D].filter(y => y !== x)).slice(0, 2).map(y => ({ ...base, [D]: y }))];
    } else {
      const op = []; for (const cosa of DIM.cosa) for (const color of DIM.color) for (const num of e === 2 ? [1] : DIM.num) op.push({ cosa, color, num });
      const nuevas = op.filter(o => !this.vistos.some(w => igual(w, o)));
      meta = this.uno(nuevas.length ? nuevas : op);
      const cambia = (o, d) => ({ ...o, [d]: this.uno(DIM[d].filter(y => y !== o[d])) });
      ctx = [meta, cambia(meta, 'cosa'), cambia(meta, 'color')];
      if (e === 4) ctx.push(cambia(meta, 'num')); else ctx.push({ ...meta, cosa: ctx[1].cosa, color: ctx[2].color });
    }
    const estreno = !D && !this.vistos.some(w => igual(w, meta));
    this.vistos.push(meta);
    return { meta, ctx: this.baraja(ctx), etapa: e, turno: this.turno % 2 ? 'cerca' : 'lejos', estreno };
  }
}
export const NOMBRE = { pez: ['pez', 'peces', 'm'], concha: ['concha', 'conchas', 'f'], estrella: ['estrella', 'estrellas', 'f'], barco: ['barco', 'barcos', 'm'] };
const COLOR = { rojo: ['rojo', 'roja'], azul: ['azul', 'azul'], amarillo: ['amarillo', 'amarilla'] };
export function frase(o, conColor = true, articulo = true) {
  const [s, p, g] = NOMBRE[o.cosa], n = o.num ?? 1, f = g === 'f' ? 1 : 0;
  const c = conColor && o.color ? ' ' + (n > 1 ? COLOR[o.color][f].replace(/l$/, 'le') + 's' : COLOR[o.color][f]) : '';
  if (n === 1) return `${articulo ? (f ? 'la' : 'el') : (f ? 'una' : 'un')} ${s}${c}`;
  return `${articulo ? (f ? 'las ' : 'los ') : ''}${['', '', 'dos', 'tres'][n]} ${p}${c}`;
}
