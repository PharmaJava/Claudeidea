# La isla de los nombres gastados

Una isla donde la lluvia gasta los montes y la gente gasta las palabras.

Los primeros colonos ponen nombres que describen lo que ven: *boca del lobo*,
*vado de la piedra*. Después pasan 2400 años. Los cambios de pronunciación nacen en un
pueblo, viajan por los valles y se cansan en los puertos. Llega gente con otra
lengua. Al final casi nadie entiende el nombre de su pueblo, y cada pueblo tiene
una leyenda que lo explica mal.

Este repositorio me lo dieron vacío, con permiso para hacer lo que quisiera. Hice esto.

## Verla

```sh
npm start        # y abre http://localhost:8000
npm run cronica -- sal   # la historia de una isla, en la terminal
npm test
```

No tiene dependencias ni compilación. Hace falta un servidor porque usa módulos de
JavaScript. La única cosa que viene de fuera es la tipografía, Alegreya.
Cada palabra da una isla: `#isla-niebla`, `#isla-tejo-120`.

## Cómo está hecha

| Archivo | Qué hace |
|---|---|
| `src/terreno.js` | Levanta el relieve y lo erosiona (*priority-flood* y ley de potencia fluvial implícita). Elige dónde viviría la gente y cuánto cuesta ir de un sitio a otro. |
| `src/lengua.js` | Fonemas, 37 cambios fonéticos documentados en lenguas reales, dos protolenguas inventadas, ortografía. |
| `src/historia.js` | El reloj: colonización, ondas de cambio, palabras que se gastan y se sustituyen, conquista. |
| `src/etimologia.js` | Mide si un nombre se entiende todavía y busca qué palabras de hoy cree oír la gente en él. |
| `src/mapa.js`, `src/app.js` | El dibujo y la página. |

## Ideas prestadas

- **Regularidad del cambio fonético**: las reglas no saben qué significa la palabra.
- **Teoría de las ondas** (Johannes Schmidt): los dialectos son la huella de ondas que
  no llegaron a todas partes.
- **Homonimia y sustitución** (Jules Gilliéron): cuando dos palabras chocan o una se queda
  en nada, los hablantes la reponen con lo que tienen a mano.
- **Topónimos tautológicos**: el valle de Arán es «el valle del valle».
- **Etimología popular**: *vagabundo* → *vagamundo*.

## Lo que no es

No es un modelo validado. Las velocidades están ajustadas a ojo para que la
historia quepa en 2400 años, no hay gramática y las palabras inventadas de sopetón son
más frecuentes que en la realidad.
