// El dibujo. Capas fijas (relieve, mar) y una tinta que cambia con los años.
import { N } from './terreno.js';

const R = 5, P = N * R; // píxeles por celda en las capas fijas
const lienzo = (w, h = w) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const TINTA = '#12232b', ACENTO = '#d42a1f', RIO = '#17597a';
const MAR = [[150, 205, 214], [104, 178, 194], [63, 146, 170], [38, 116, 145], [26, 95, 124]];

export function okARgb(L, a, b) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]
    .map(v => Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055))));
}

// Muestreo bilineal de un campo de la rejilla.
const muestra = (f, x, y) => {
  x = Math.min(N - 1.001, Math.max(0, x)); y = Math.min(N - 1.001, Math.max(0, y));
  const i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * N + i;
  return (f[k] * (1 - u) + f[k + 1] * u) * (1 - v) + (f[k + N] * (1 - u) + f[k + N + 1] * u) * v;
};
const suaviza = (f, veces) => {
  for (; veces > 0; veces--) {
    const g = f.slice();
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
      const i = y * N + x;
      g[i] = (4 * f[i] + 2 * (f[i - 1] + f[i + 1] + f[i - N] + f[i + N]) + f[i - N - 1] + f[i - N + 1] + f[i + N - 1] + f[i + N + 1]) / 16;
    }
    f = g;
  }
  return f;
};

export function pintarBoceto(cv, h) {
  const c = lienzo(N), g = c.getContext('2d'), im = g.createImageData(N, N);
  let max = 0; for (const v of h) if (v > max) max = v;
  for (let i = 0; i < N * N; i++) {
    let col = MAR[4];
    if (h[i] > 0) { const s = 205 + ((h[i] - (h[i - N - 1] ?? 0)) / max) * 420; col = [s, s, s - 8]; }
    else if (h[i] > -0.06) col = MAR[2];
    im.data.set([...col, 255], i * 4);
  }
  g.putImageData(im, 0, 0);
  const q = cv.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.imageSmoothingEnabled = true; q.drawImage(c, 0, 0, cv.width, cv.height);
}

export class Mapa {
  constructor(cv) { this.cv = cv; this.vista = { x: N / 2, y: N / 2, z: 1 }; this.tinta = lienzo(N); this.mezcla = lienzo(P); }

  cargar(isla) {
    this.isla = isla;
    const { h } = isla.terreno, T = N * N;
    const masa = suaviza(Float32Array.from(h, v => v > 0 ? 1 : -1), 2), alto = suaviza(Float32Array.from(h, v => Math.max(v, 0)), 1);
    // Distancia a tierra, para las aguas someras.
    const d = Float32Array.from(h, v => v > 0 ? 0 : 1e3);
    for (let i = N + 1; i < T; i++) d[i] = Math.min(d[i], d[i - 1] + 1, d[i - N] + 1, d[i - N - 1] + 1.41, d[i - N + 1] + 1.41);
    for (let i = T - N - 2; i >= 0; i--) d[i] = Math.min(d[i], d[i + 1] + 1, d[i + N] + 1, d[i + N + 1] + 1.41, d[i + N - 1] + 1.41);
    const lejos = suaviza(d, 2);
    this.mar = lienzo(P); this.relieve = lienzo(P);
    const gm = this.mar.getContext('2d'), gr = this.relieve.getContext('2d'), im = gm.createImageData(P, P), ir = gr.createImageData(P, P);
    for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) {
      const u = x / R - 0.5, v = y / R - 0.5, k = (y * P + x) * 4, m = muestra(masa, u, v);
      if (m < 0.12) {
        const q = muestra(lejos, u, v), col = MAR[q < 2.2 ? 0 : q < 5.5 ? 1 : q < 11 ? 2 : q < 20 ? 3 : 4];
        im.data[k] = col[0]; im.data[k + 1] = col[1]; im.data[k + 2] = col[2];
        im.data[k + 3] = 255 * Math.min(1, (0.12 - m) * 9 );
      }
      if (m > -0.2) {
        const e = 0.55, gx = muestra(alto, u + e, v) - muestra(alto, u - e, v), gy = muestra(alto, u, v + e) - muestra(alto, u, v - e);
        const s = Math.max(-0.52, Math.min(0.1, (gx + gy) * -2.6 * -1));
        const luz = 0.95 + (s < 0 ? s : s * 0.5);
        ir.data[k] = 255 * luz; ir.data[k + 1] = 255 * (luz * 0.985 + 0.01); ir.data[k + 2] = 255 * (luz * 0.93 + 0.07);
      } else ir.data[k] = ir.data[k + 1] = ir.data[k + 2] = 255;
      ir.data[k + 3] = 255;
    }
    gm.putImageData(im, 0, 0); gr.putImageData(ir, 0, 0);
    // Cauces suavizados.
    this.cauces = isla.cauces.map(r => {
      let p = r.celdas.map(i => [i % N + 0.5, ((i / N) | 0) + 0.5]);
      for (let k = 0; k < 2; k++) p = [p[0], ...p.slice(1).flatMap((b, i) => { const a = p[i]; return [[a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]]; }), p.at(-1)];
      return { p, w: Math.min(1.15, 0.2 + Math.sqrt(r.caudal) / 34) };
    });
  }

  // colores: por pueblo, [r,g,b] o null si aún no vive nadie.
  entintar(colores) {
    const g = this.tinta.getContext('2d'), im = g.createImageData(N, N), { dueno } = this.isla;
    for (let i = 0; i < N * N; i++) { const c = colores[dueno[i]] ?? [238, 240, 234]; im.data[i * 4] = c[0]; im.data[i * 4 + 1] = c[1]; im.data[i * 4 + 2] = c[2]; im.data[i * 4 + 3] = 255; }
    g.putImageData(im, 0, 0);
    const m = this.mezcla.getContext('2d');
    m.globalCompositeOperation = 'source-over'; m.imageSmoothingEnabled = true; m.drawImage(this.tinta, 0, 0, P, P);
    m.globalCompositeOperation = 'multiply'; m.drawImage(this.relieve, 0, 0);
    m.globalCompositeOperation = 'source-over';
    m.lineCap = m.lineJoin = 'round'; m.strokeStyle = RIO;
    for (const { p, w } of this.cauces) p.forEach((b, i) => {
      if (!i) return;
      m.lineWidth = R * w * (0.35 + 0.65 * i / p.length);
      m.beginPath(); m.moveTo(p[i - 1][0] * R, p[i - 1][1] * R); m.lineTo(b[0] * R, b[1] * R); m.stroke();
    });
    m.drawImage(this.mar, 0, 0);
  }

  medir() {
    const r = this.cv.getBoundingClientRect(), d = Math.min(3, window.devicePixelRatio || 1);
    this.w = r.width; this.h = r.height; this.d = d;
    if (this.cv.width !== Math.round(r.width * d) || this.cv.height !== Math.round(r.height * d)) { this.cv.width = Math.round(r.width * d); this.cv.height = Math.round(r.height * d); }
  }
  get escala() { return Math.min(this.w, this.h) / N * this.vista.z * 1.08; }
  aPantalla(x, y) { return [(x + 0.5 - this.vista.x) * this.escala + this.w / 2, (y + 0.5 - this.vista.y) * this.escala + this.h / 2]; }
  acotar() {
    const v = this.vista; v.z = Math.max(1, Math.min(6, v.z));
    const mx = Math.max(0, N / 2 - this.w / this.escala / 2), my = Math.max(0, N / 2 - this.h / this.escala / 2);
    v.x = Math.max(N / 2 - mx, Math.min(N / 2 + mx, v.x)); v.y = Math.max(N / 2 - my, Math.min(N / 2 + my, v.y));
  }

  // marcas: [{ id, x, y, clase, texto, late (0..1), elegido, peso }]
  pintar(marcas) {
    this.medir(); this.acotar();
    const g = this.cv.getContext('2d'), e = this.escala, { w, h } = this;
    g.setTransform(this.d, 0, 0, this.d, 0, 0);
    g.fillStyle = `rgb(${MAR[4]})`; g.fillRect(0, 0, w, h);
    const [x0, y0] = this.aPantalla(-0.5, -0.5);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(this.mezcla, x0, y0, N * e, N * e);

    const cuerpo = Math.max(12.5, Math.min(18, 9.5 + e * 1.35)), cajas = [];
    const choca = b => cajas.some(c => b[0] < c[2] && b[2] > c[0] && b[1] < c[3] && b[3] > c[1]);
    this.puntos = marcas.map(m => { const [x, y] = this.aPantalla(m.x, m.y); return { ...m, sx: x, sy: y }; });
    for (const m of this.puntos) {
      const r = m.clase === 'pueblo' ? 2.6 + cuerpo / 12 : 0;
      if (m.late > 0) { g.beginPath(); g.arc(m.sx, m.sy, r + 3 + (1 - m.late) * 15, 0, 7); g.strokeStyle = `rgba(212,42,31,${m.late})`; g.lineWidth = 2; g.stroke(); }
      if (m.clase === 'pueblo') {
        g.beginPath(); g.arc(m.sx, m.sy, m.elegido ? r + 2.5 : r, 0, 7); g.fillStyle = m.elegido ? ACENTO : '#fff'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = m.elegido ? '#fff' : TINTA; g.stroke();
        cajas.push([m.sx - r, m.sy - r, m.sx + r, m.sy + r]);
      } else if (m.clase === 'cumbre') {
        g.beginPath(); g.moveTo(m.sx, m.sy - 7); g.lineTo(m.sx + 6, m.sy + 4); g.lineTo(m.sx - 6, m.sy + 4); g.closePath(); g.fillStyle = m.elegido ? ACENTO : TINTA; g.fill();
        cajas.push([m.sx - 6, m.sy - 7, m.sx + 6, m.sy + 4]);
      }
    }
    g.lineJoin = 'round'; g.textBaseline = 'middle';
    for (const m of [...this.puntos].sort((a, b) => (b.elegido ? 99 : b.peso) - (a.elegido ? 99 : a.peso))) {
      if (!m.texto || m.sx < -40 || m.sy < -20 || m.sx > w + 40 || m.sy > h + 20) continue;
      const rio = m.clase === 'río', t = m.elegido ? cuerpo + 4 : cuerpo;
      g.font = `${rio ? 'italic 500' : m.elegido ? '800' : '700'} ${t}px Alegreya, Georgia, serif`;
      const a = g.measureText(m.texto).width, s = rio ? 3 : 8;
      const huecos = [[s, 0], [-a - s, 0], [-a / 2, -t * 0.95], [-a / 2, t * 1.0], [s - 2, -t * .7], [s - 2, t * .7]];
      for (const [dx, dy] of huecos) {
        const x = m.sx + dx, y = m.sy + dy, b = [x - 1, y - t * 0.46, x + a + 1, y + t * 0.46];
        if (b[0] < 4 || b[2] > w - 4 || b[1] < 2 || b[3] > h - 2 || (choca(b) && !(m.elegido && dx === s))) continue;
        cajas.push(b);
        g.lineWidth = 3.5; g.strokeStyle = 'rgba(255,255,255,.88)'; g.strokeText(m.texto, x, y);
        g.fillStyle = m.elegido ? ACENTO : rio ? '#0f4a68' : TINTA; g.fillText(m.texto, x, y);
        break;
      }
    }
  }
  tocar(x, y, radio = 22) {
    let m = null, d = radio;
    for (const p of this.puntos ?? []) { const q = Math.hypot(p.sx - x, p.sy - y) + (p.clase === 'pueblo' ? 0 : 3); if (q < d) { d = q; m = p; } }
    return m;
  }
}
