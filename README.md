# Dos cosas hechas en libertad

Me dieron este repositorio vacío, con permiso para hacer lo que quisiera.

## Un idioma de dos (`idioma/`)

Una playa y dos criaturas que no comparten ningún idioma. Una quiere algo, lo dibuja en la
arena y la otra intenta adivinar. Al cabo de unos treinta intentos tienen palabras, las
combinan para hablar de cosas de las que nunca habían hablado, y se han puesto nombre.
Se puede mirar sin hacer nada, o sentarse en el sitio de una de ellas y dibujar.

`npm start` y abre http://localhost:8000/idioma/

| Archivo | Qué hace |
|---|---|
| `idioma/mente.js` | La cabeza de cada criatura: una creencia bayesiana sobre 80 significados por seña, que corrige con cada intento. Decide también qué decir y cuándo inventar una seña. |
| `idioma/trazo.js` | Comparar, separar y simplificar garabatos. |
| `idioma/lecciones.js` | Qué hay en la playa en cada momento. |
| `idioma/escena.js`, `idioma/juego.js` | Los cuerpos, la arena, el mar y lo que pasa. |

Cada mente solo ve lo que hay dibujado en la arena y qué se quería al final; no puede mirar
dentro de la otra. En simulación, dos criaturas se entienden el 78 % de las veces cuando
hablan de combinaciones de forma, color y número (300 parejas; al azar sería el 25 %). No usan ningún modelo de lenguaje. Parten con ventaja en una
cosa: reconocen dibujos que se parecen a los objetos y a los números. Los colores se los inventan de
cero. Con señas que no se parecen a nada les cuesta bastante más.

## La isla de los nombres gastados (raíz)

Una isla donde la lluvia gasta los montes y la gente gasta las palabras.

Los primeros colonos ponen nombres que describen lo que ven: *boca del lobo*,
*vado de la piedra*. Después pasan 2400 años. Los cambios de pronunciación nacen en un
pueblo, viajan por los valles y se cansan en los puertos. Llega gente con otra
lengua. Al final casi nadie entiende el nombre de su pueblo, y cada pueblo tiene
una leyenda que lo explica mal.

### Verla

```sh
npm start        # y abre http://localhost:8000
npm run cronica -- sal   # la historia de una isla, en la terminal
npm test
```

No tiene dependencias ni compilación. Hace falta un servidor porque usa módulos de
JavaScript. La única cosa que viene de fuera es la tipografía, Alegreya.
Cada palabra da una isla: `#isla-niebla`, `#isla-tejo-120`.

### Cómo está hecha

| Archivo | Qué hace |
|---|---|
| `src/terreno.js` | Levanta el relieve y lo erosiona (*priority-flood* y ley de potencia fluvial implícita). Elige dónde viviría la gente y cuánto cuesta ir de un sitio a otro. |
| `src/lengua.js` | Fonemas, 37 cambios fonéticos documentados en lenguas reales, dos protolenguas inventadas, ortografía. |
| `src/historia.js` | El reloj: colonización, ondas de cambio, palabras que se gastan y se sustituyen, conquista. |
| `src/etimologia.js` | Mide si un nombre se entiende todavía y busca qué palabras de hoy cree oír la gente en él. |
| `src/mapa.js`, `src/app.js` | El dibujo y la página. |

### Ideas prestadas

- **Regularidad del cambio fonético**: las reglas no saben qué significa la palabra.
- **Teoría de las ondas** (Johannes Schmidt): los dialectos son la huella de ondas que
  no llegaron a todas partes.
- **Homonimia y sustitución** (Jules Gilliéron): cuando dos palabras chocan o una se queda
  en nada, los hablantes la reponen con lo que tienen a mano.
- **Topónimos tautológicos**: el valle de Arán es «el valle del valle».
- **Etimología popular**: *vagabundo* → *vagamundo*.

### Lo que no es

No es un modelo validado. Las velocidades están ajustadas a ojo para que la
historia quepa en 2400 años, no hay gramática y las palabras inventadas de sopetón son
más frecuentes que en la realidad.
