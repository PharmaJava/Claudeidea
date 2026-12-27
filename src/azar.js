// Azar con semilla: la misma palabra levanta siempre la misma isla.

export function semillaDe(texto) {
  let h = 2166136261;
  for (const c of String(texto)) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return h >>> 0;
}

export function crearAzar(semilla) {
  let s = semilla >>> 0;
  const r = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.entre = (a, b) => a + (b - a) * r();
  r.entero = n => Math.floor(r() * n);
  r.uno = lista => lista[Math.floor(r() * lista.length)];
  r.pesado = (lista, peso) => {
    const p = lista.map(peso);
    let x = r() * p.reduce((a, b) => a + b, 0);
    for (let i = 0; i < lista.length; i++) if ((x -= p[i]) <= 0) return lista[i];
    return lista.at(-1);
  };
  r.normal = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  return r;
}

// Ruido de valor suave, sumado en octavas. Devuelve aproximadamente [-1, 1].
export function crearRuido(azar) {
  const T = 256, tabla = Float32Array.from({ length: T * T }, () => azar() * 2 - 1);
  const v = (x, y) => tabla[(y & 255) * T + (x & 255)];
  const s = t => t * t * t * (t * (t * 6 - 15) + 10);
  const n = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), u = s(x - xi), w = s(y - yi);
    const a = v(xi, yi) + (v(xi + 1, yi) - v(xi, yi)) * u;
    const b = v(xi, yi + 1) + (v(xi + 1, yi + 1) - v(xi, yi + 1)) * u;
    return a + (b - a) * w;
  };
  return (x, y, octavas = 5) => {
    let suma = 0, amp = 1, total = 0;
    for (let o = 0; o < octavas; o++) {
      suma += amp * n(x + o * 17.3, y - o * 9.1);
      total += amp; amp *= 0.5; x *= 2; y *= 2;
    }
    return suma / total;
  };
}
