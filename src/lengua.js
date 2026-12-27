// Las lenguas. Una palabra es una cadena con un signo por fonema; la vocal
// tónica lleva tilde. Un cambio fonético es una función de palabra a palabra:
// regular y sin memoria, como en los neogramáticos. La historia la pone el orden.

export const ATONAS = 'aeiou', TONICAS = 'áéíóú', V = ATONAS + TONICAS;
export const C = 'ptkbdgfθxsšžčhβðɣmnñŋlrʎwj';
const re = (s, f = 'g') => new RegExp(s.replaceAll('<V>', `[${V}]`).replaceAll('<C>', `[${C}]`)
  .replaceAll('<K>', '[ptkbdgfθxsšžčhβðɣmnñŋlrʎ]').replaceAll('<a>', `[${ATONAS}]`), f);
const cambia = (patron, por, f) => { const r = re(patron, f); return w => w.replace(r, por); };
const tabla = (de, a) => c => a[de.indexOf(c)] ?? c;

export const sinTilde = w => w.replace(/[áéíóú]/g, tabla(TONICAS, ATONAS));
export const esVocal = c => V.includes(c);
const silabas = w => [...w].filter(esVocal).length;

// Nada de aa, ss ni palabras sin acento.
export function limpiar(w) {
  w = w.replace(/([^áéíóú])\1+/g, '$1').replace(/a?áa?/g, 'á').replace(/e?ée?/g, 'é')
    .replace(/i?íi?/g, 'í').replace(/o?óo?/g, 'ó').replace(/u?úu?/g, 'ú')
    .replace(/j[ij]/g, 'i').replace(/w[uw]/g, 'u').replace(/jí/g, 'í').replace(/wú/g, 'ú');
  return /[áéíóú]/.test(w) ? w : acentuar(w);
}
export function acentuar(w, desdeElFinal = 2) {
  w = sinTilde(w);
  const pos = [...w].flatMap((c, i) => esVocal(c) ? [i] : []);
  if (!pos.length) return w;
  const p = pos[Math.max(0, pos.length - desdeElFinal)];
  return w.slice(0, p) + TONICAS[ATONAS.indexOf(w[p])] + w.slice(p + 1);
}

// n: nombre; q: qué hace; e: un caso real, para que conste que no me lo invento.
export const CAMBIOS = [
  { id: 'sonoriza', p: 3, n: 'Se ablandan p, t, k', q: 'entre vocales pasan a b, d, g', e: 'latín lupum, vita → lobo, vida',
    f: cambia('(?<=<V>)[ptk](?=[lrwj]?<V>)', tabla('ptk', 'bdg')) },
  { id: 'aspira', p: 0.8, n: 'Las oclusivas se vuelven soplo', q: 'p, t, k pasan a f, z, j', e: 'indoeuropeo *pətér → inglés father',
    f: cambia('(?<!s)[ptk]', tabla('ptk', 'fθx')) },
  { id: 'afloja', p: 2.5, n: 'Se aflojan b, d, g', q: 'entre vocales dejan de cerrarse del todo', e: 'la d de «cada» en español',
    f: cambia('(?<=<V>)[bdg](?=[lrwj]?<V>)', tabla('bdg', 'βðɣ')) },
  { id: 'pierde', p: 3, n: 'Caen las consonantes flojas', q: 'v, d, g suaves desaparecen entre vocales', e: 'latín credere, regina → creer, reina',
    f: cambia('(?<=<V>)[βðɣ](?=<V>)', '') },
  { id: 'palataliza', p: 3, n: 'K se adelanta', q: 'ante e, i suena ch', e: 'latín centum → italiano cento',
    f: cambia('k(?=[eiéíj])', 'č') },
  { id: 'asibila', p: 1.6, n: 'T se moja', q: 'ante i suena ch', e: '«tia» en el portugués de Río',
    f: cambia('t(?=[iíj])', 'č') },
  { id: 'desafrica', p: 1.8, n: 'Ch se deshace en sh', q: 'pierde el golpe inicial', e: 'francés antiguo chanter → chanter con sh',
    f: cambia('č', 'š') },
  { id: 'velariza', p: 1.6, n: 'Sh se va al fondo', q: 'acaba sonando como la jota', e: 'castellano dixo → dijo',
    f: cambia('[šž]', 'x') },
  { id: 'eseaspirada', p: 2.2, n: 'La s se aspira', q: 'a final de sílaba queda en un soplo', e: '«loh amigoh» en Andalucía',
    f: cambia('s(?=<K>|$)', 'h') },
  { id: 'rotacismo', p: 1.8, n: 'La s se hace r', q: 'entre vocales', e: 'latín *flosis → floris',
    f: cambia('(?<=<V>)s(?=<V>)', 'r') },
  { id: 'mudah', p: 2.4, n: 'La h enmudece', q: 'el soplo se pierde del todo', e: 'castellano humo, hacer',
    f: cambia('h', '') },
  { id: 'fahache', p: 2, n: 'F se queda en soplo', q: 'al principio, ante vocal', e: 'latín filum, farina → hilo, harina',
    f: cambia('^f(?=<V>)', 'h') },
  { id: 'jotasuave', p: 1.4, n: 'La jota se ablanda', q: 'x pasa a h', e: 'la jota del Caribe',
    f: cambia('x', 'h') },
  { id: 'apocope', p: 3, n: 'Cae la vocal final', q: 'si es átona y la sostiene una sola consonante', e: 'latín pane, sole → pan, sol',
    f: cambia('(?<=<V><C>)<a>$', '') },
  { id: 'sincopa', p: 3, n: 'Cae la vocal de en medio', q: 'la átona entre dos consonantes sueltas', e: 'latín oculum → oclum → ojo',
    f: w => w.replace(re('(?<=<V><K>)<a>(?=<K><V>)', ''), '') },
  { id: 'aferesis', p: 0.8, n: 'Se come el principio', q: 'cae la vocal átona inicial', e: 'apotheca → bodega',
    f: cambia('^<a>(?=<C><V>)', '') },
  { id: 'finales', p: 2, n: 'Caen las consonantes finales', q: 'las oclusivas y soplos del final', e: 'francés petit, trop',
    f: cambia('(?<=<V>)[ptkbdgfθxhβðɣ]$', '') },
  { id: 'diptonga', p: 2.6, n: 'Se parten e, o tónicas', q: 'dan ie, ue', e: 'latín terra, porta → tierra, puerta',
    f: w => w.replace(re('(?<![jw])é'), 'jé').replace(re('(?<![jw])ó'), 'wé') },
  { id: 'monoptonga', p: 1.8, n: 'Se funden los diptongos', q: 'au da o, ai da e', e: 'latín aurum → oro',
    f: w => w.replace(/a[wu]/g, 'o').replace(/á[wu]/g, 'ó').replace(/a[ij]/g, 'e').replace(/á[ij]/g, 'é') },
  { id: 'cierra', p: 2, n: 'Se cierran las átonas', q: 'e, o sin acento pasan a i, u', e: 'portugués menino, gato [gatu]',
    f: cambia('[eo]', tabla('eo', 'iu')) },
  { id: 'abre', p: 1.2, n: 'Se abren las átonas', q: 'i, u sin acento pasan a e, o', e: 'latín lupum → lobo',
    f: cambia('[iu]', tabla('iu', 'eo')) },
  { id: 'palidece', p: 1.4, n: 'La a tónica palidece', q: 'pasa a e', e: 'latín mare → francés mer',
    f: cambia('á', 'é') },
  { id: 'metafonia', p: 1.8, n: 'La i tiñe de lejos', q: 'la a se acerca a la i de la sílaba siguiente', e: 'germánico *gasti → alemán Gäste',
    f: w => w.replace(re('[aá](?=<C>{1,2}[iíj])'), c => c === 'a' ? 'e' : 'é') },
  { id: 'itacismo', p: 1.1, n: 'La u se afina', q: 'u tónica pasa a i', e: 'griego antiguo ý → moderno í',
    f: cambia('ú', 'í') },
  { id: 'vocaliza', p: 2, n: 'La l se vuelve u', q: 'a final de sílaba', e: 'latín alterum → autro → otro',
    f: cambia('(?<=<V>)l(?=<K>|$)', 'w') },
  { id: 'lloro', p: 1.8, n: 'Los grupos con l se mojan', q: 'pl, kl, fl dan ll', e: 'latín clavem, pluvia → llave, lluvia',
    f: cambia('^[pkfbg]l', 'ʎ') },
  { id: 'yeismo', p: 1.5, n: 'La ll se confunde con y', q: 'pierde el lado', e: 'casi todo el español de hoy',
    f: cambia('ʎ', 'ž') },
  { id: 'refuerza', p: 1.6, n: 'La w se refuerza', q: 'al principio se apoya en una g', e: 'germánico *werra → guerra',
    f: cambia('^w', 'gw') },
  { id: 'labializa', p: 1.3, n: 'La w se vuelve v', q: 'entre vocales y al principio', e: 'latín vinum [winum] → vino',
    f: cambia('(?<=^|<V>)w(?=<V>)', 'β') },
  { id: 'epentesis', p: 1.6, n: 'Nace una consonante puente', q: 'mr da mbr, nr da ndr, ml da mbl', e: 'latín hominem → homre → hombre',
    f: w => w.replace(/m(?=[rl])/g, 'mb').replace(/n(?=r)/g, 'nd') },
  { id: 'grupos', p: 2.2, n: 'Se deshacen los grupos', q: 'de dos oclusivas seguidas sobrevive la segunda', e: 'latín septem → siete',
    f: cambia('(?<=<V>)[ptkbdgfθxβðɣ](?=[ptkbdgčfθxsšmn])', '') },
  { id: 'noche', p: 1.2, n: 'Kt se ablanda en ch', q: 'los dos golpes se funden', e: 'latín noctem → noche',
    f: cambia('(?<=<V>)[kgxɣ][td]', 'č') },
  { id: 'asimila', p: 2, n: 'La nasal se acomoda', q: 'n ante p, b da m; m ante t, d da n', e: 'in + posible → imposible',
    f: w => w.replace(/n(?=[pbfβ])/g, 'm').replace(/m(?=[tdkgsθčx])/g, 'n') },
  { id: 'protesis', p: 1, n: 'Se antepone una e', q: 'ante s más consonante', e: 'latín schola → escuela',
    f: cambia('^s(?=<K>)', 'es') },
  { id: 'ensordece', p: 1.3, n: 'Las finales se endurecen', q: 'b, d, g finales pasan a p, t, k', e: 'alemán Tag [tak]',
    f: cambia('[bdgβðɣ]$', tabla('bdgβðɣ', 'ptkfθx')) },
  { id: 'nasal', p: 1.3, n: 'Se pierde la n suelta', q: 'entre vocales', e: 'latín luna → portugués lua',
    f: cambia('(?<=<V>)n(?=<V>)', '') },
  { id: 'betacismo', p: 1.2, n: 'V y b se confunden', q: 'la v vuelve a cerrarse al principio', e: 'castellano vaca = baca',
    f: cambia('^β', 'b') },
];
export const CAMBIO = Object.fromEntries(CAMBIOS.map(c => [c.id, c]));

const impronunciable = re('<K>{4}|^<K>{3}|<K>{3}$|^[lrmnñŋʎ]<K>|<V>{4}|^[xhšžčɣðʎβ]<K>', '');

// Aplica un cambio, salvo que deje la palabra en los huesos.
export function aplicar(id, w) {
  const x = limpiar(CAMBIO[id].f(w));
  if (x === w || x.length < 2 || !silabas(x) || impronunciable.test(x)) return w;
  return x;
}

// Al componer, solo la última parte conserva el acento.
export function componer(partes) {
  let w = '';
  partes.forEach((p, k) => {
    if (k < partes.length - 1) p = sinTilde(p);
    if (w && esVocal(w.at(-1)) && esVocal(p[0])) w = w.slice(0, -1);
    w += p;
  });
  return limpiar(w);
}

// ---------- Conceptos ----------
// g: género de la glosa. t: 'n' nombre, 'a' adjetivo. r: con qué se rehace la
// palabra si se gasta tanto que ya no sirve.
const X = (t, g, s, r, f) => ({ t, g, s, r, f });
export const CONCEPTOS = {
  agua: X('n', 'f', 'agua'), 'río': X('n', 'm', 'río', ['agua', 'grande']), boca: X('n', 'f', 'boca', ['casa', 'pan']),
  piedra: X('n', 'f', 'piedra'), monte: X('n', 'm', 'monte', ['piedra', 'alto']), bosque: X('n', 'm', 'bosque', ['roble', 'gente']),
  mar: X('n', 'm', 'mar', ['agua', 'sal']), sal: X('n', 'f', 'sal', ['piedra', 'mar']), fuente: X('n', 'f', 'fuente', ['ojo', 'agua']),
  valle: X('n', 'm', 'valle', ['mano', 'monte']), llano: X('n', 'm', 'llano', ['mano', 'grande']), cabo: X('n', 'm', 'cabo', ['cabeza', 'mar']),
  'bahía': X('n', 'f', 'bahía', ['boca', 'mar']), vado: X('n', 'm', 'vado', ['piedra', 'río']), cabeza: X('n', 'f', 'cabeza', ['piedra', 'hueso']),
  hueso: X('n', 'm', 'hueso', ['piedra', 'mano']), lobo: X('n', 'm', 'lobo', ['perro', 'bosque']), perro: X('n', 'm', 'perro'),
  cabra: X('n', 'f', 'cabra', ['oveja', 'monte']), oveja: X('n', 'f', 'oveja'), pez: X('n', 'm', 'pez', ['hijo', 'agua']),
  pájaro: X('n', 'm', 'pájaro', ['hijo', 'viento']), abeja: X('n', 'f', 'abeja', ['madre', 'miel']), miel: X('n', 'f', 'miel', ['pan', 'abeja']),
  roble: X('n', 'm', 'roble', ['madre', 'bosque']), sol: X('n', 'm', 'sol', ['ojo', 'fuego']), luna: X('n', 'f', 'luna', ['sol', 'noche']),
  viento: X('n', 'm', 'viento'), fuego: X('n', 'm', 'fuego'), noche: X('n', 'f', 'noche', ['madre', 'negro']),
  casa: X('n', 'f', 'casa'), gente: X('n', 'f', 'gente', ['hijo', 'casa']), pan: X('n', 'm', 'pan'),
  mano: X('n', 'f', 'mano'), ojo: X('n', 'm', 'ojo'), hijo: X('n', 'm', 'hijo'),
  madre: X('n', 'f', 'madre'), rey: X('n', 'm', 'rey', ['cabeza', 'gente']), muerto: X('n', 'm', 'muerto', ['gente', 'noche']),
  grande: X('a', '', 'grande', null, 'grande'), 'pequeño': X('a', '', 'pequeño', null, 'pequeña'), negro: X('a', '', 'negro', ['noche', 'ojo'], 'negra'),
  blanco: X('a', '', 'blanco', ['luna', 'piedra'], 'blanca'), rojo: X('a', '', 'rojo', ['fuego', 'piedra'], 'roja'), viejo: X('a', '', 'viejo', null, 'vieja'),
  alto: X('a', '', 'alto', null, 'alta'), dos: X('a', '', 'dos', null, 'dos'),
};
export const LISTA = Object.keys(CONCEPTOS);

export const conArticulo = c => {
  const { g, s, t } = CONCEPTOS[c];
  if (t === 'a') return `lo ${s}`;
  return s === 'agua' ? 'el agua' : (g === 'm' ? 'el ' : 'la ') + s;
};
export const deArticulo = c => ('de ' + conArticulo(c)).replace('de el ', 'del ');
// Glosa en español de [núcleo, modificador?].
export function glosar([a, b]) {
  if (!b) return CONCEPTOS[a].s;
  if (b === 'dos') return a === 'río' ? 'dos ríos' : `dos ${CONCEPTOS[a].s}s`;
  const B = CONCEPTOS[b];
  if (B.t === 'a') return `${CONCEPTOS[a].s} ${CONCEPTOS[a].g === 'f' ? B.f : B.s}`;
  return `${CONCEPTOS[a].s} ${deArticulo(b)}`;
}

// ---------- Protolenguas ----------
// Dos pueblos sin parentesco: uno de sílabas abiertas, otro de sílabas trabadas.
export const TIPOS = {
  A: { cons: 'ppttkkkmmnnslrrwj', voc: 'aaaeeiioou', cabezaPrimero: true,
    forma: (r, s) => { const n = r() < 0.68 ? 2 : 3; let w = ''; for (let i = 0; i < n; i++) w += (i || r() < 0.86 ? s('c') : '') + s('v') + (i < n - 1 && r() < 0.16 ? r.uno('nsl') : ''); return acentuar(w); } },
  B: { cons: 'bbddggfsšhkttmnlrxβ', voc: 'aaeeiouu', cabezaPrimero: false,
    forma: (r, s) => { const g = r() < 0.32 ? r.uno(['br', 'gr', 'st', 'dr', 'fl', 'kl', 'bl', 'gl', 'sk']) : s('c'); return acentuar(g + s('v') + r.uno('rnlmsdgk') + (r() < 0.72 ? (r() < 0.3 ? s('c') : '') + s('v') + (r() < 0.45 ? r.uno('nrsldk') : '') : ''), 9); } },
};

export function crearLexico(tipo, azar) {
  const T = TIPOS[tipo], s = q => azar.uno(q === 'c' ? T.cons : T.voc), lex = {}, usadas = [];
  for (const c of LISTA) {
    let w, n = 0;
    do w = limpiar(T.forma(azar, s));
    while (n++ < 200 && (impronunciable.test(w) || w.length < 3 || usadas.some(u => distancia(u, w) < 1.1)));
    usadas.push(w); lex[c] = w;
  }
  return lex;
}

// ---------- Oído ajeno ----------
// Cuando un pueblo adopta un nombre extranjero lo pronuncia con lo que tiene.
const REEMPLAZO = { p: 'bf', t: 'd', k: 'gx', b: 'pβ', d: 'tð', g: 'kɣ', f: 'ph', θ: 'ts', x: 'hk', s: 'šθ', š: 'sč', ž: 'jš', č: 'št', h: 'x',
  β: 'bw', ð: 'd', ɣ: 'g', m: 'n', n: 'm', ñ: 'n', ŋ: 'n', l: 'r', r: 'l', ʎ: 'l', w: 'β', j: 'ž' };
export function adaptar(w, inventario) {
  const oido = [...w].map((c, i) => {
    if (esVocal(c) || inventario.has(c)) return c;
    if ((c === 'w' || c === 'j') && i && !esVocal(w[i - 1])) return c === 'w' ? 'u' : 'i';
    for (const x of REEMPLAZO[c] ?? '') if (inventario.has(x)) return x;
    return c === 'h' || c === 'x' ? '' : c;
  }).join('');
  const x = limpiar(oido);
  return x.length < 2 ? w : x;
}
// El uso acorta lo largo: Caesaraugusta → Zaragoza, Emerita → Mérida.
// Se pierde una sílaba átona anterior al acento, o la vocal que la sostiene.
export function abreviar(w, azar) {
  if (silabas(w) < 4) return w;
  const ton = [...w].findIndex(c => TONICAS.includes(c)), op = [];
  for (let i = 0; i < w.length; i++) {
    if (!ATONAS.includes(w[i])) continue;
    const fuera = [[i, i + 1]];
    if (i < ton && i > 0 && !esVocal(w[i - 1])) fuera.push([i - 1, i + 1], [i - 1, i + 1]);
    for (const [a, b] of fuera) {
      const x = limpiar(w.slice(0, a) + w.slice(b));
      if (!impronunciable.test(x) && !/[^aeiouáéíóú]{3}/.test(x) && silabas(x) < silabas(w)) op.push(x);
    }
  }
  return op.length ? azar.uno(op) : w;
}
export function acunar(tipo, azar, lex) {
  const T = TIPOS[tipo];
  for (;;) {
    const w = limpiar(T.forma(azar, q => azar.uno(q === 'c' ? T.cons : T.voc)));
    if (w.length > 3 && !impronunciable.test(w) && Object.values(lex).every(u => distancia(u, w) > 1)) return w;
  }
}
export const inventarioDe = lex => new Set(Object.values(lex).join(''));

// ---------- Parecido ----------
const CLASES = ['pbfβhw', 'tdθðsčr', 'kgxɣh', 'sšžčθ', 'mnñŋ', 'lrʎ', 'jžʎi', 'wβu'];
const costes = new Map();
function sustituir(a, b) {
  if (a === b) return 0;
  const k = a + b;
  let c = costes.get(k);
  if (c === undefined) {
    const va = esVocal(a), vb = esVocal(b);
    if (va && vb) c = sinTilde(a) === sinTilde(b) ? 0.12 : 0.55;
    else c = CLASES.some(s => s.includes(a) && s.includes(b)) ? 0.4 : va !== vb ? 1.4 : 1;
    costes.set(k, c);
  }
  return c;
}
export function distancia(a, b) {
  const m = b.length, f = new Float64Array(m + 1);
  const hueco = c => esVocal(c) ? 0.6 : 0.8;
  for (let j = 1; j <= m; j++) f[j] = f[j - 1] + hueco(b[j - 1]);
  for (let i = 1; i <= a.length; i++) {
    let diag = f[0]; f[0] += hueco(a[i - 1]);
    for (let j = 1; j <= m; j++) {
      const t = f[j];
      f[j] = Math.min(diag + sustituir(a[i - 1], b[j - 1]), t + hueco(a[i - 1]), f[j - 1] + hueco(b[j - 1]));
      diag = t;
    }
  }
  return f[m];
}

// ---------- Escritura ----------
// Ortografía a la española, para poder leerlo en voz alta sin manual.
export function escribir(w) {
  const L = [...w], nucleos = L.flatMap((c, i) => esVocal(c) ? [i] : []);
  const ton = L.findIndex(c => TONICAS.includes(c));
  let s = '', marca = -1;
  L.forEach((c, i) => {
    const sig = sinTilde(L[i + 1] ?? ''), suave = 'eij'.includes(sig) && sig !== '', ant = L[i - 1];
    const enNucleo = esVocal(L[i + 1] ?? '');
    let o;
    if (c === 'k') o = suave ? 'qu' : 'c';
    else if (c === 'g' || c === 'ɣ') o = suave ? 'gu' : 'g';
    else if (c === 'θ') o = suave ? 'c' : 'z';
    else if (c === 'w') o = !i || (ant && esVocal(ant) && enNucleo) ? 'hu' : (ant === 'g' || ant === 'ɣ') && suave ? 'ü' : 'u';
    else if (c === 'j') o = (!i || esVocal(ant)) && enNucleo ? 'y' : i === L.length - 1 ? 'y' : 'i';
    else if (c === 'r') o = i && ant && esVocal(ant) || !i || 'ptkbdgfβθðxɣ'.includes(ant) ? 'r' : 'r';
    else o = { č: 'ch', š: 'sh', ž: 'y', x: 'j', β: 'v', ð: 'd', ŋ: 'n', ʎ: 'll' }[c] ?? sinTilde(c);
    if (i === ton) marca = s.length;
    s += o;
  });
  // Tilde solo donde la pondría un maestro de escuela.
  const orden = nucleos.length - nucleos.indexOf(ton);
  const llana = /[aeiouns]$/.test(s);
  const hiato = (c => c !== undefined && 'íú'.includes(L[ton]) && 'aeoáéó'.includes(c));
  const pide = nucleos.length > 1 && (orden > 2 || (orden === 2) !== llana || hiato(L[ton + 1]) || hiato(L[ton - 1]));
  if (pide) s = s.slice(0, marca) + TONICAS[ATONAS.indexOf(s[marca])] + s.slice(marca + 1);
  return s;
}
export const mayuscula = s => s[0].toUpperCase() + s.slice(1);
export function fonetica(w) {
  const ton = [...w].findIndex(c => TONICAS.includes(c));
  let p = ton;
  while (p > 0 && 'wj'.includes(w[p - 1])) p--;
  if (p > 0 && !esVocal(w[p - 1])) { p--; if ('lr'.includes(w[p]) && p > 0 && 'ptkbdgfβ'.includes(w[p - 1])) p--; }
  if (p > 0 && !/[aeiouáéíóú]/.test(w.slice(0, p))) p = 0;
  const m = { č: 'tʃ', š: 'ʃ', ž: 'ʒ', ñ: 'ɲ' };
  return [...w].map((c, i) => (i === p && silabas(w) > 1 ? 'ˈ' : '') + (m[c] ?? sinTilde(c))).join('');
}
