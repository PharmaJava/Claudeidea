// node cronica.js [semilla]  — la historia de una isla, contada en la terminal.
import { crearIslaDeUnaVez } from './src/isla.js';
import { estadoDeNombre, FIN } from './src/historia.js';
import { escribir, mayuscula, CONCEPTOS } from './src/lengua.js';
import { leyenda } from './src/etimologia.js';

const M = crearIslaDeUnaVez(process.argv[2] ?? 'deriva');
console.log(`\nLA ISLA «${M.nombre}»\n`);
for (const a of M.anales) console.log(String(a.t).padStart(5), ' ', a.texto);
console.log(`\nLOS NOMBRES, EN EL AÑO ${FIN}\n`);
for (const l of M.lugares) {
  const e = estadoDeNombre(M, l, FIN);
  if (!e) continue;
  const f = l.hist.map(h => mayuscula(escribir(h.f))).filter((x, i, a) => x !== a[i - 1]);
  console.log(`${f.at(-1).padEnd(14)} ${l.clase.padEnd(7)} ${e.lengua} ${e.grado.padEnd(7)} «${e.sentido.glosa}»  ${f.join(' > ')}`);
  if (e.grado === 'oscuro' && e.popular) console.log(`${' '.repeat(15)}${leyenda(e.popular, l.id)}`);
}
