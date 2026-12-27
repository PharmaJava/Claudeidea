// Lo que un nombre fue, lo que se oye hoy en él y lo que la gente cuenta.

import { distancia, sinTilde, componer, conArticulo, CONCEPTOS, TIPOS } from './lengua.js';

export const ordenar = (tipo, nucleo, mod) =>
  !mod ? [nucleo] : TIPOS[tipo].cabezaPrimero && mod !== 'dos' ? [nucleo, mod] : [mod, nucleo];

// ¿Se reconoce todavía el sentido original en la lengua viva?
// 0 = transparente; 1 = irreconocible.
export function desgaste(nombre, partes, lex) {
  const vivo = componer(partes.map(c => lex[c]));
  return Math.min(1, distancia(nombre, vivo) / (0.75 * Math.max(nombre.length, vivo.length)));
}
export const CLARO = 0.24, OSCURO = 0.5;

// Etimología popular: partir el nombre en palabras de hoy que casi suenen igual.
export function oirPalabras(nombre, lex) {
  const w = sinTilde(nombre), voces = Object.entries(lex).map(([c, f]) => [c, sinTilde(f)]);
  const mejor = trozo => {
    let r = { d: Infinity };
    for (const [c, f] of voces) {
      if (Math.abs(f.length - trozo.length) > 2) continue;
      const d = distancia(trozo, f);
      if (d < r.d) r = { d, c };
    }
    return r;
  };
  const entera = mejor(w);
  let sol = { d: entera.d + 0.15, partes: [entera.c] };
  for (let k = 2; k <= w.length - 2; k++) {
    const a = mejor(w.slice(0, k)), b = mejor(w.slice(k));
    if (a.c !== b.c && a.d + b.d + 0.2 < sol.d) sol = { d: a.d + b.d + 0.2, partes: [a.c, b.c] };
  }
  return { partes: sol.partes, error: sol.d / w.length };
}
export const CREIBLE = 0.27;

const may = s => s[0].toUpperCase() + s.slice(1);
const un = c => (CONCEPTOS[c].g === 'f' ? 'una ' : 'un ') + CONCEPTOS[c].s;
const CON_DOS = [
  (a, b) => `Dicen que aquí se vieron juntos, una sola vez, ${a} y ${b}.`,
  (a, b) => `Cuentan que los primeros en llegar discutieron tres días por ${a} y ${b}, y que el nombre es lo que quedó de la discusión.`,
  (a, b) => `En la plaza te enseñan el lugar exacto donde ${a} se cruzó con ${b}. Cada familia señala uno distinto.`,
  (a, b) => `Lo explican con una canción de cuna que habla de ${a} y de ${b}. La canción es más joven que el nombre.`,
  (a, b) => `Hay quien jura que su abuela conoció a quien le puso el nombre, por ${a} y ${b}.`,
];
const CON_UNA = [
  a => `Dicen que es por ${a}, y que no hay más que hablar.`,
  a => `Todos saben que viene de ${a}. Nadie recuerda por qué.`,
  a => `En las fiestas sacan ${a} en procesión, convencidos de que de ahí viene el nombre.`,
];
export const leyenda = (partes, n) => contar(partes, n).replace(/\b(a|de) el /g, '$1l ');
function contar(partes, n) {
  if (partes.length === 1) return CON_UNA[n % CON_UNA.length](conArticulo(partes[0]));
  const [a, b] = partes, adj = partes.find(c => CONCEPTOS[c].t === 'a'), nom = partes.find(c => CONCEPTOS[c].t === 'n');
  if (adj && nom) {
    if (adj === 'dos') return `Dicen que hubo aquí dos ${plural(CONCEPTOS[nom].s)}, y que solo se recuerda el número.`;
    const A = CONCEPTOS[adj], g = CONCEPTOS[nom].g === 'f' ? A.f : A.s;
    return [`Dicen que hubo aquí ${un(nom)} ${g}, y que quien no lo cree no es del pueblo.`,
      `${may(un(nom))} ${g}: eso oyen en el nombre, y han pintado el escudo a juego.`][n % 2];
  }
  if (adj) return `Oyen «${CONCEPTOS[a].s}» y «${CONCEPTOS[b].s}», y cada cual lo aplica a quien quiere.`;
  return CON_DOS[n % CON_DOS.length](conArticulo(a), conArticulo(b));
}
export const plural = s => ({ pez: 'peces', rey: 'reyes', sol: 'soles', sal: 'sales', mar: 'mares', pan: 'panes', miel: 'mieles' })[s] ?? s + 's';
