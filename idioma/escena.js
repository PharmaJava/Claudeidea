// Cuerpos, cosas, arena y ruido de mar. Todo lo que se ve.
import { caja } from './trazo.js';

const COLOR = { rojo: ['#e5382b', '#b01f1c'], azul: ['#2f5bd8', '#1b3a9a'], amarillo: ['#ffd21f', '#d99a00'], nada: ['#8f7f8f', '#6d5f70'] };
const TINTA = '#2a2140';
const FORMA = {
  pez: (a, b) => `<path d="M12 0C4-17-26-20-38 0-26 20 4 17 12 0z" fill="${a}"/><path d="M8 0 34-16Q27 0 34 16z" fill="${b}"/><path d="M-34 7C-22 19 2 15 11 2-4 9-20 11-34 7z" fill="${b}"/><path d="M-10-14q8-12 18-8-4 8-6 14z" fill="${b}"/><circle cx="-25" cy="-4" r="4.6" fill="#fff"/><circle cx="-26" cy="-4" r="2.4" fill="${TINTA}"/>`,
  concha: (a, b) => `<path d="M-34 0C-34-40 34-40 34 0 30 14 14 20 8 26H-8C-14 20-30 14-34 0z" fill="${a}"/><path d="M34 0C30 14 14 20 8 26H-8C-12 22-20 18-26 13-4 18 22 8 30-14 33-9 34-5 34 0z" fill="${b}"/><path d="M-5 24-23-17M-2 24-9-27M2 24 9-27M5 24 23-17" stroke="#fff" stroke-opacity=".75" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M-13 22h26l-4 9h-18z" fill="${b}"/>`,
  estrella: (a, b) => `<path d="M0-34C5-32 8-14 11-12S33-11 34-6 18 8 17 12 25 32 20 34 4 24 0 24-16 36-20 34-16 16-17 12-35-1-34-6-14-10-11-12-5-32 0-34z" fill="${a}"/><path d="M34-6C33 0 18 8 17 12S25 32 20 34 4 24 0 24-16 36-20 34C-10 22 14 20 34-6z" fill="${b}"/><g fill="#fff" fill-opacity=".8"><circle cy="-18" r="2.6"/><circle cx="-14" cy="-3" r="2.6"/><circle cx="14" cy="-3" r="2.6"/><circle cx="-8" cy="13" r="2.6"/><circle cx="8" cy="13" r="2.6"/><circle r="3.4"/></g>`,
  barco: (a, b) => `<path d="M-2-36V12" stroke="${TINTA}" stroke-width="3.5" stroke-linecap="round"/><path d="M2-34C22-24 28-6 26 6H2z" fill="#fff"/><path d="M-5-26C-16-16-22-4-22 6h17z" fill="${a}"/><path d="M-36 10H36C32 24 24 30 18 30H-18C-26 30-34 22-36 10z" fill="${a}"/><path d="M36 10C32 24 24 30 18 30H-18C-22 30-26 27-30 23-4 26 18 22 24 10z" fill="${b}"/>`,
};
const SITIO = { 1: [[0, 0, 1]], 2: [[-23, -9, 0.7], [23, 11, 0.7]], 3: [[-25, 13, 0.6], [25, 13, 0.6], [0, -18, 0.6]] };
export function dibujoDe(o, sinColor) {
  const [a, b] = COLOR[sinColor ? 'nada' : o.color ?? 'nada'];
  return `<svg viewBox="-50 -42 100 84" aria-hidden="true">${SITIO[o.num ?? 1].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})">${FORMA[o.cosa](a, b)}</g>`).join('')}</svg>`;
}
export const colorDe = c => COLOR[c][0];
export const camino = g => g.map(t => 'M' + t.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L')).join('');
export function garabatoSVG(g, clase = 'g') {
  const b = caja(g), m = Math.max(b.w, b.h, 40) / 2 + 8;
  return `<svg class="${clase}" viewBox="${b.cx - m} ${b.cy - m} ${2 * m} ${2 * m}" aria-hidden="true"><path d="${camino(g)}" fill="none" stroke="${TINTA}" stroke-width="${m / 7}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const espera = ms => new Promise(r => setTimeout(r, ms));

// ---------- Una criatura ----------
// animo: orejas (-1 gachas, 1 tiesas), ojos (apertura), boca (-1 a 1), lado (cabeza ladeada).
const PIEL = { lejos: ['#17766f', '#0f5853', '#c9ece0'], cerca: ['#9a3f7c', '#7a2f63', '#f6d3e4'] };
export class Criatura {
  constructor(id, deEspaldas) {
    this.el = document.getElementById(id); this.id = id; this.espaldas = deEspaldas;
    const [a, b, c] = PIEL[id];
    const oreja = (x, k) => `<g data-o="${k}" transform="translate(${x} 74)"><path d="M-11 6C-22-22-18-58 0-68 18-58 20-20 11 6z" fill="${a}"/><path d="M-5 2C-11-18-9-42 0-50 9-42 10-18 5 2z" fill="${deEspaldas ? b : c}"/></g>`;
    this.el.innerHTML = `<svg viewBox="0 0 220 235"><ellipse cx="110" cy="222" rx="82" ry="11" fill="#b4693d" opacity=".55"/><g data-todo>${oreja(74, 'i')}${oreja(146, 'd')}
      <path d="M110 58C160 58 176 100 184 150 192 200 170 222 110 222S28 200 36 150C44 100 60 58 110 58z" fill="${a}"/>
      <path d="M184 150C192 200 170 222 110 222 74 222 49 214 39 196 90 212 158 190 170 104 177 118 181 133 184 150z" fill="${b}"/>
      ${deEspaldas ? `<path d="M96 210c0-14 28-14 28 0 0 12-28 12-28 0z" fill="${c}"/>` : `<path d="M110 146c32 0 44 22 42 44-1 17-18 25-42 25s-41-8-42-25c-2-22 10-44 42-44z" fill="${c}"/>
      <g data-cara><g fill="#fff"><ellipse data-b cx="82" cy="108" rx="19" ry="21"/><ellipse data-b cx="138" cy="108" rx="19" ry="21"/></g>
      <g data-p fill="${TINTA}"><circle cx="82" cy="108" r="10"/><circle cx="138" cy="108" r="10"/><g fill="#fff"><circle cx="86" cy="103" r="3.6"/><circle cx="142" cy="103" r="3.6"/></g></g>
      <clipPath id="ojos-${id}"><ellipse cx="82" cy="108" rx="20" ry="22"/><ellipse cx="138" cy="108" rx="20" ry="22"/></clipPath><g clip-path="url(#ojos-${id})"><g data-t fill="${a}"><ellipse cx="82" cy="58" rx="34" ry="28"/><ellipse cx="138" cy="58" rx="34" ry="28"/></g></g>
      <g fill="#ff8a73" opacity=".75" data-m><ellipse cx="58" cy="134" rx="11" ry="7"/><ellipse cx="162" cy="134" rx="11" ry="7"/></g>
      <path data-boca stroke="${TINTA}" stroke-width="4.5" stroke-linecap="round" fill="none"/></g>`}
      <path data-mano fill="none" stroke="${b}" stroke-width="17" stroke-linecap="round"/></g></svg>`;
    const q = s => this.el.querySelector(s);
    this.n = { todo: q('[data-todo]'), i: q('[data-o=i]'), d: q('[data-o=d]'), p: q('[data-p]'), t: q('[data-t]'), boca: q('[data-boca]'), mano: q('[data-mano]'), m: q('[data-m]') };
    this.cana = document.getElementById('cana-' + id);
    this.v = { orejas: 0.3, ojos: 1, boca: 0.4, lado: 0, mx: 0, my: 0, salto: 0 }; this.w = { ...this.v };
    this.punta = null; this.destino = null; this.fase = Math.random() * 9; this.saltos = 0; this.parpadeo = 2;
  }
  animo(o) { Object.assign(this.w, o); }
  mirar(x, y) {
    const r = this.el.getBoundingClientRect(), dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height * 0.46), d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 90);
    this.w.mx = dx / d * 9 * k; this.w.my = dy / d * 10 * k;
  }
  mirarA(el) { const r = el.getBoundingClientRect(); this.mirar(r.left + r.width / 2, r.top + r.height / 2); }
  saltar(n = 2) { this.saltos = quieto ? 0 : n; this.t0 = performance.now(); }
  // La cara es lo que sabe: p es la probabilidad de lo que cree más probable.
  dudar(p, base = 1 / 3) { const s = Math.max(0, Math.min(1, (p - base) / (1 - base))); this.animo({ orejas: -0.5 + 1.5 * s, boca: -0.25 + 1.1 * s, lado: (1 - s) * 9, ojos: 0.9 + 0.15 * s }); }
  cuadro(t, dt) {
    const k = quieto ? 1 : 1 - Math.exp(-dt * 9), v = this.v, w = this.w, n = this.n;
    for (const c in w) v[c] += (w[c] - v[c]) * k;
    const s = t / 1000 + this.fase, resp = quieto ? 0 : Math.sin(s * 1.8);
    let y = 0; if (this.saltos) { const u = (t - this.t0) / 380; if (u >= this.saltos) this.saltos = 0; else y = -Math.abs(Math.sin(u * Math.PI)) * 34; }
    n.todo.setAttribute('transform', `translate(0 ${y}) rotate(${v.lado} 110 220) translate(110 222) scale(${1 - resp * 0.008} ${1 + resp * 0.012}) translate(-110 -222)`);
    const g = (1 - v.orejas) * 38 + resp * 2;
    n.i.setAttribute('transform', `translate(74 74) rotate(${-8 - g})`); n.d.setAttribute('transform', `translate(146 74) rotate(${8 + g * (v.lado > 4 ? 0.35 : 1)})`);
    if (n.p) {
      n.p.setAttribute('transform', `translate(${v.mx} ${v.my})`);
      this.parpadeo -= dt; const cierra = this.parpadeo < 0.13 ? 1 : 0; if (this.parpadeo < 0) this.parpadeo = 2 + Math.random() * 4;
      const caido = cierra ? 46 : Math.max(0, (1 - v.ojos) * 50);
      for (const r of n.t.children) r.setAttribute('ry', 28 + caido);
      const b = v.boca; n.boca.setAttribute('d', `M${110 - 13 - b * 5} ${141 - b * 3}Q110 ${141 + b * 17} ${110 + 13 + b * 5} ${141 - b * 3}`);
      n.m.setAttribute('opacity', 0.35 + 0.5 * Math.max(0, b));
    }
    // El brazo y la caña, que llega hasta donde haga falta.
    const r = this.el.firstChild.getBoundingClientRect(), e = r.height / 235, lado = this.espaldas ? 1 : -1;
    const hx = r.left + (110 + lado * 88) * e, hy = r.top + (166 + y) * e, rep = [hx + lado * 16 * e, hy - 104 * e], D = this.destino ?? rep;
    if (!this.punta) this.punta = [...rep];
    const kk = this.rapida || quieto ? 1 : 1 - Math.exp(-dt * 11);
    this.punta[0] += (D[0] - this.punta[0]) * kk; this.punta[1] += (D[1] - this.punta[1]) * kk;
    const [px, py] = this.punta, L = Math.hypot(px - hx, py - hy) || 1, ux = (hx - px) / L, uy = (hy - py) / L;
    this.cana.setAttribute('d', r.height ? `M${px} ${py}L${hx + ux * 30 * e} ${hy + uy * 30 * e}` : '');
    n.mano.setAttribute('d', `M${110 + lado * 58} 158Q${110 + lado * 80} 184 ${110 + lado * 88} 168`);
    this.cana.style.display = this.oculta ? 'none' : '';
  }
}

// ---------- La arena ----------
export class Arena {
  constructor(cv) { this.cv = cv; this.trazos = []; this.ola = 0; this.marcas = []; new ResizeObserver(() => this.medir()).observe(cv); this.medir(); }
  medir() {
    const r = this.cv.getBoundingClientRect(), d = Math.min(2.5, devicePixelRatio || 1); if (!r.width) return;
    if (this.w) { const e = r.height / this.h, dx = (r.width - this.w * e) / 2; this.trazos = this.trazos.map(t => t.map(([x, y]) => [x * e + dx, y * e])); }
    this.w = r.width; this.h = r.height; this.cv.width = r.width * d; this.cv.height = r.height * d; this.d = d; this.pintar();
  }
  aPagina([x, y]) { const r = this.cv.getBoundingClientRect(); return [x + r.left, y + r.top]; }
  pintar() {
    const g = this.cv.getContext('2d'), { w, h } = this; g.setTransform(this.d, 0, 0, this.d, 0, 0); g.clearRect(0, 0, w, h);
    const gr = Math.max(6, Math.min(10, h / 26)); g.lineCap = g.lineJoin = 'round';
    const raya = (dx, dy, an, c) => { g.lineWidth = an; g.strokeStyle = c; for (const t of this.trazos) { g.beginPath(); g.moveTo(t[0][0] + dx, t[0][1] + dy); for (const p of t) g.lineTo(p[0] + dx, p[1] + dy); if (t.length === 1) g.lineTo(t[0][0] + dx + 0.1, t[0][1] + dy); g.stroke(); } };
    raya(1.5, 3, gr + 3, '#fcd6a8'); raya(0, 0, gr, '#b2663a'); raya(0, -1, gr * 0.55, '#8d4a2b');
    for (const m of this.marcas) { g.beginPath(); g.moveTo(m.x, m.y); g.quadraticCurveTo(m.x + m.w / 2, m.y + 9, m.x + m.w, m.y); g.lineWidth = 3; g.setLineDash(m.sabe ? [] : [2, 8]); g.strokeStyle = m.sabe ? '#12645f' : '#fff6e9'; g.stroke(); g.setLineDash([]); }
    if (this.ola > 0) {
      const f = this.ola * (h + 40), borde = k => { g.beginPath(); g.moveTo(-10, -10); g.lineTo(-10, f - k); for (let x = 0; x <= w + 20; x += 20) g.lineTo(x, f - k + Math.sin(x / 47 + this.ola * 4) * 9 + Math.sin(x / 19) * 3); g.lineTo(w + 10, -10); g.closePath(); };
      g.save(); borde(0); g.fillStyle = '#fff8ec'; g.fill(); borde(14); g.fillStyle = '#5fc0bf'; g.fill(); borde(44); g.fillStyle = '#3aa9ac'; g.fill(); g.restore();
    }
  }
  async lavar() {
    if (!this.trazos.length && !this.marcas.length) return;
    if (quieto) { this.trazos = []; this.marcas = []; this.pintar(); return; }
    let ini = performance.now(), limpio = false;
    await new Promise(fin => { const f = t => { const u = Math.min(1, (t - ini) / 1100); this.ola = Math.sin(u * Math.PI); if (u > 0.5 && !limpio) { limpio = true; this.trazos = []; this.marcas = []; } this.pintar(); u < 1 ? requestAnimationFrame(f) : fin(); }; requestAnimationFrame(f); });
    this.ola = 0; this.pintar();
  }
  // Coloca varias señas centradas, con hueco de sobra entre ellas.
  colocar(garabatos) {
    const T = Math.min(this.h * 0.58, 150), cajas = garabatos.map(caja), e0 = T / 100, hueco = Math.max(26, this.h * 0.17);
    const ancho = e => cajas.reduce((s, b) => s + Math.max(b.w * e, 14), 0) + hueco * (cajas.length - 1);
    const e = Math.min(e0, e0 * (this.w * 0.9 - hueco * (cajas.length - 1)) / (ancho(e0) - hueco * (cajas.length - 1)));
    let x = (this.w - ancho(e)) / 2;
    return garabatos.map((g, i) => { const b = cajas[i], w = Math.max(b.w * e, 14), ox = x + w / 2; x += w + hueco; return g.map(t => t.map(p => [ox + (p[0] - b.cx) * e, this.h / 2 + (p[1] - b.cy) * e])); });
  }
}

// ---------- Sonido: cada trazo se tararea con su propia forma ----------
let ac = null, volumen = null;
export function sonar(si) { if (si && !ac) { ac = new AudioContext(); volumen = ac.createGain(); volumen.connect(ac.destination); } if (ac) { volumen.gain.value = si ? 0.13 : 0; if (si) ac.resume(); } }
const ESCALA = [0, 2, 4, 7, 9, 12, 14, 16, 19];
export function nota(k, dur = 0.2, base = 294, cuando = 0) {
  if (!ac || !volumen.gain.value) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + cuando;
  o.type = 'triangle'; o.frequency.value = base * 2 ** (ESCALA[Math.max(0, Math.min(8, Math.round(k)))] / 12);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g).connect(volumen); o.start(t); o.stop(t + dur);
}
export const alegria = b => [2, 4, 5].forEach((k, i) => nota(k, 0.28, b, i * 0.1));
export const duda = b => [3, 1].forEach((k, i) => nota(k, 0.3, b, i * 0.16));
