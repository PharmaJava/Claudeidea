// Los garabatos: compararlos, separarlos, simplificarlos.
// Un trazo es [[x, y], ...]; un garabato es una lista de trazos.

const PUNTOS = 36;
const largo = t => t.reduce((s, p, i) => i ? s + Math.hypot(p[0] - t[i - 1][0], p[1] - t[i - 1][1]) : 0, 0);
export function caja(g) {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (const t of g) for (const [x, y] of t) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }
  return { x: a, y: b, w: c - a, h: d - b, cx: (a + c) / 2, cy: (b + d) / 2 };
}
export const mover = (g, f) => g.map(t => t.map(p => f(p[0], p[1])));
// Lleva un garabato a una caja de lado 100 centrada en 0 (un punto sigue siendo un punto).
export function normal(g, ref = 0) {
  const b = caja(g), e = 100 / Math.max(b.w, b.h, ref * 0.22, 1e-6);
  return mover(g, (x, y) => [(x - b.cx) * e, (y - b.cy) * e]);
}

// Nube de puntos repartidos por igual a lo largo de la tinta.
export function nube(g) {
  const L = g.map(largo), total = L.reduce((a, b) => a + b, 0), pts = [];
  if (total < 1) { const p = g[0][0]; for (let i = 0; i < PUNTOS; i++) pts.push([p[0], p[1]]); return Object.assign(pts, { tinta: 0 }); }
  const paso = total / PUNTOS; let falta = paso / 2;
  for (const t of g) for (let i = 1; i < t.length; i++) {
    let [ax, ay] = t[i - 1]; const [bx, by] = t[i]; let d = Math.hypot(bx - ax, by - ay);
    while (d >= falta && pts.length < PUNTOS) { const u = falta / d; ax += (bx - ax) * u; ay += (by - ay) * u; pts.push([ax, ay]); d -= falta; falta = paso; }
    falta -= d;
  }
  while (pts.length < PUNTOS) pts.push([...pts.at(-1)]);
  let mx = 0, my = 0; for (const p of pts) { mx += p[0] / PUNTOS; my += p[1] / PUNTOS; }
  for (const p of pts) { p[0] -= mx; p[1] -= my; }
  return Object.assign(pts, { tinta: total });
}
// Emparejamiento voraz de nubes, al estilo de $P (Vatavu, Anthony y Wobbrock, 2012).
function empareja(a, b, ini) {
  const usado = new Uint8Array(PUNTOS); let s = 0, W = 0;
  for (let k = 0; k < PUNTOS; k++) {
    const p = a[(ini + k) % PUNTOS]; let m = Infinity, j = 0;
    for (let q = 0; q < PUNTOS; q++) if (!usado[q]) { const dx = p[0] - b[q][0], dy = p[1] - b[q][1], d = dx * dx + dy * dy; if (d < m) { m = d; j = q; } }
    usado[j] = 1; const w = 1 - k / PUNTOS; s += w * Math.sqrt(m); W += w;
  }
  return s / W;
}
export function parecido(a, b) { // 0 = iguales; por encima de ~9 ya son otra cosa
  let m = Infinity;
  for (let i = 0; i < PUNTOS; i += 6) m = Math.min(m, empareja(a, b, i), empareja(b, a, i));
  return m + 5 * Math.abs(Math.log((a.tinta + 25) / (b.tinta + 25)));
}
export const MISMO = 8.6;

// Trazos que se tocan o casi son una seña; un hueco claro las separa.
export function separar(trazos, hueco) {
  const G = [];
  for (const t of trazos) {
    const c = caja([t]); let g = { t: [t], c };
    for (let i = G.length - 1; i >= 0; i--) {
      const o = G[i].c;
      if (c.x - hueco < o.x + o.w && o.x - hueco < c.x + c.w && c.y - hueco < o.y + o.h && o.y - hueco < c.y + c.h) { g = { t: [...G[i].t, ...g.t] }; g.c = caja(g.t); Object.assign(c, g.c); G.splice(i, 1); i = G.length; }
    }
    G.push(g);
  }
  return G.sort((a, b) => a.c.cx - b.c.cx).map(g => g.t);
}

// Ramer-Douglas-Peucker: quitar lo que no hace falta.
export function podar(t, tol) {
  if (t.length < 3) return t;
  const [a, b] = [t[0], t.at(-1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let m = 0, k = 0;
  for (let i = 1; i < t.length - 1; i++) {
    const d = L < 1e-6 ? Math.hypot(t[i][0] - a[0], t[i][1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - t[i][1]) - (a[0] - t[i][0]) * (b[1] - a[1])) / L;
    if (d > m) { m = d; k = i; }
  }
  return m <= tol ? [a, b] : [...podar(t.slice(0, k + 1), tol).slice(0, -1), ...podar(t.slice(k), tol)];
}
export function curva(t, n = 6) { // Catmull-Rom
  if (t.length < 3) return t;
  const r = [t[0]];
  for (let i = 0; i < t.length - 1; i++) {
    const p = [t[Math.max(0, i - 1)], t[i], t[i + 1], t[Math.min(t.length - 1, i + 2)]];
    for (let k = 1; k <= n; k++) { const u = k / n, f = d => 0.5 * (2 * p[1][d] + (p[2][d] - p[0][d]) * u + (2 * p[0][d] - 5 * p[1][d] + 4 * p[2][d] - p[3][d]) * u * u + (3 * p[1][d] - p[0][d] - 3 * p[2][d] + p[3][d]) * u ** 3); r.push([f(0), f(1)]); }
  }
  return r;
}

// Lo que cualquiera con ojos reconocería: así ve una criatura las cosas de la playa.
const arco = (cx, cy, rx, ry, a, b, n = 18) => Array.from({ length: n + 1 }, (_, i) => { const u = a + (b - a) * i / n; return [cx + rx * Math.cos(u), cy + ry * Math.sin(u)]; });
const P = Math.PI;
const punta = (n, r, R, g = -P / 2) => Array.from({ length: n * 2 + 1 }, (_, i) => { const q = i % 2 ? r : R, u = g + i * P / n; return [q * Math.cos(u), q * Math.sin(u)]; });
const pentagrama = [0, 2, 4, 1, 3, 0].map(i => [50 * Math.cos(-P / 2 + i * 0.4 * P), 50 * Math.sin(-P / 2 + i * 0.4 * P)]);
const rayos = (n, r, R) => Array.from({ length: n }, (_, i) => { const u = i * 2 * P / n; return [[r * Math.cos(u), r * Math.sin(u)], [R * Math.cos(u), R * Math.sin(u)]]; });
const ola = (y, a = 9, n = 2.5) => Array.from({ length: 25 }, (_, i) => [-50 + i * 100 / 24, y - a * Math.sin(i / 24 * n * 2 * P)]);
const lineas = n => Array.from({ length: n }, (_, i) => [[(i - (n - 1) / 2) * 24, -40], [(i - (n - 1) / 2) * 24, 40]]);
const puntos = n => Array.from({ length: n }, (_, i) => arco((i - (n - 1) / 2) * 32, 0, 5, 5, 0, 2 * P, 8));
const corazon = [Array.from({ length: 29 }, (_, i) => { const u = i / 28 * 2 * P; return [2.9 * 16 * Math.sin(u) ** 3, -2.9 * (13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u))]; })];
export const ICONOS = {
  pez: [
    [[...arco(-8, 0, 36, 21, 0.45, 2 * P - 0.45, 24), [48, 20], [48, -20], [-8 + 36 * Math.cos(0.45), 21 * Math.sin(0.45)]]],
    [arco(-10, 0, 34, 20, 0, 2 * P, 26), [[24, 0], [48, -18], [48, 18], [24, 0]]],
    [arco(-10, 0, 34, 20, 0, 2 * P, 26), [[24, 0], [48, -18], [48, 18], [24, 0]], arco(-28, -5, 2, 2, 0, 2 * P, 6)],
    [arco(10, 0, 36, 21, 0.45 + P, 3 * P - 0.45, 24).concat([[-48, 20], [-48, -20], [10 - 36 * Math.cos(0.45), 21 * Math.sin(-0.45)]])],
  ],
  concha: [
    [[...arco(0, 14, 48, 50, P, 2 * P, 22), [0, 44], [-48, 14]], [[0, 42], [-22, -26]], [[0, 42], [0, -34]], [[0, 42], [22, -26]]],
    [[...arco(0, 10, 46, 46, P, 2 * P, 22), [0, 44], [-46, 10]]],
    [Array.from({ length: 46 }, (_, i) => { const u = i / 45 * 5 * P, r = 3 + 45 * i / 45; return [r * Math.cos(u), r * Math.sin(u)]; })],
    [[...arco(0, 10, 48, 44, P, 2 * P, 22), [-48, 10]], [[-24, 8], [-16, -26]], [[0, 8], [0, -32]], [[24, 8], [16, -26]]],
  ],
  estrella: [[pentagrama], [punta(5, 21, 50)], [[[0, -46], [0, 46]], [[-42, -22], [42, 22]], [[-42, 22], [42, -22]]]],
  barco: [
    [[[-48, 14], [48, 14], [28, 40], [-28, 40], [-48, 14]], [[0, 14], [0, -46], [34, 4], [0, 4]]],
    [[[-48, 14], [48, 14], [28, 40], [-28, 40], [-48, 14]], [[0, 14], [0, -46]], [[0, -46], [34, 4], [0, 4]]],
    [arco(0, 8, 46, 32, 0, P, 16).concat([[46, 8]]), [[0, 8], [0, -46], [32, -4], [0, -4]]],
    [[[-48, 8], [-28, 36], [28, 36], [48, 8], [-48, 8]], [[-24, 8], [0, -36], [24, 8]]],
  ],
  // Los colores no los usa ninguna criatura: son los que dibuja la persona simulada de las pruebas.
  rojo: [corazon],
  azul: [[ola(0)], [ola(-14), ola(14)], [[[0, -48], ...arco(0, 14, 28, 30, -0.9, P + 0.9, 18), [0, -48]]]],
  amarillo: [[arco(0, 0, 24, 24, 0, 2 * P, 20), ...rayos(8, 33, 50)], [arco(0, 0, 30, 30, 0, 2 * P, 22), ...rayos(6, 36, 50)]],
  1: [lineas(1), puntos(1)],
  2: [lineas(2), puntos(2), [[...arco(0, -22, 24, 22, -P, 0.5, 14), [-26, 44], [28, 44]]]],
  3: [lineas(3), puntos(3), [[...arco(0, -22, 24, 21, -P * 0.85, P * 0.45, 12), ...arco(0, 22, 27, 23, -P * 0.45, P * 0.85, 12)]]],
};
export const NUBES = Object.fromEntries(Object.entries(ICONOS).map(([k, v]) => [k, v.map(g => nube(normal(g, 100)))]));

export function garabato(azar) { // una seña que no se parece a nada
  const n = 1 + (azar() < 0.55 ? 1 : 0);
  return Array.from({ length: n }, () => {
    let x = (azar() - 0.5) * 60, y = (azar() - 0.5) * 60, a = azar() * 7; const giro = (azar() - 0.5) * 1.6, t = [];
    const quiebros = 3 + Math.floor(azar() * 4);
    for (let i = 0; i < quiebros; i++) { t.push([x, y]); a += giro + (azar() - 0.5) * 2.4; const d = 25 + azar() * 40; x += d * Math.cos(a); y += d * Math.sin(a); }
    return azar() < 0.6 ? curva(t, 7) : t;
  });
}
// La misma idea con otra mano: tiembla, se estira y se inclina.
export function aMano(g, azar, temblor = 1) {
  const n = () => (azar() + azar() + azar() - 1.5) * 1.2, ex = 1 + n() * 0.1 * temblor, ey = 1 + n() * 0.1 * temblor, r = n() * 0.1 * temblor, c = Math.cos(r), s = Math.sin(r);
  return g.map(t => { const dx = n() * 2.2 * temblor, dy = n() * 2.2 * temblor; let ox = 0, oy = 0; return t.map(([x, y]) => { ox = ox * 0.8 + n() * 0.7 * temblor; oy = oy * 0.8 + n() * 0.7 * temblor; x = x * ex + dx + ox; y = y * ey + dy + oy; return [x * c - y * s, x * s + y * c]; }); });
}
