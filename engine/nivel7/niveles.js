/* Mundo 7 · Festival de Gemas Ninja — DATOS de las 4 zonas y sus 12 subniveles. Solo datos: para agregar un subnivel copia un objeto.
   Mapa: '.' casilla · '#' hueco · 'j' losa · 'J' losa doble · 's' sello de piedra · 'S' sello doble · 'p' pergamino (baja hasta abajo del todo) · 'i' gema con 1 capa de hielo · 'I' con 2 capas.
   Gemas (t): 0 azul · 1 rosa · 2 verde (Sakura) — 3 amarilla · 4 roja · 5 morada (Antarez).
   Metas: {k:'puntos',n} · {k:'gema',t,mult:[a,b]} (a × b gemas) · {k:'losas'} · {k:'piedras'} · {k:'perg'} · {k:'hielos'} · {k:'especiales',n} · {k:'cascada',n} */
(/** @param {any} root @param {(...deps: any[]) => any} factory */ function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Nivel7Niveles = factory();
})(typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const A = 'assets/', EN = A + 'environment/', N2 = A + 'nivel2/';

  const ZONAS = [
    { id: 'bosque', nombre: 'Bosque de Cerezos', lema: 'Aquí empieza el festival. ¡Junta tres o más!', fondo: EN + 'backgrounds/scenery/floating_islands_sakura.png',
      cielo: ['#2b2468', '#ff8f6b'], acento: '#ff8fc0', particulas: 'petalos' },
    { id: 'mina', nombre: 'Mina de Cristal', lema: 'Apaga las losas dormidas y rompe los sellos de piedra.', fondo: N2 + 'ambientes/fondo_mina.jpg', completo: true,
      cielo: ['#171a4f', '#2a2f7a'], acento: '#5fd4ff', particulas: 'cristales' },
    { id: 'cielo', nombre: 'Islas del Cielo', lema: 'Haz bajar los pergaminos hasta el templo.', fondo: N2 + 'ambientes/fondo_cielo.jpg', completo: true,
      cielo: ['#3f5fd0', '#9fd0ff'], acento: '#ffe27a', particulas: 'nubes' },
    { id: 'noche', nombre: 'Noche de Farolillos', lema: 'El gran festival: ¡todo lo aprendido a la vez!', fondo: EN + 'backgrounds/themes/montanas_night.png',
      cielo: ['#07041f', '#3b2a7a'], acento: '#ffd24a', particulas: 'farolillos' }
  ];

  const LISTA = [
    // ---- Zona 1 · Bosque de Cerezos: aprender lo básico ----
    { id: '7-1', zona: 0, nombre: 'Primer Brote', tipos: 4, movs: 18, tablas: [2, 3], tema: 'Aprende a juntar',
      mapa: ['##....##', '........', '........', '........', '........', '........', '........', '##....##'],
      obj: [{ k: 'puntos', n: 9000 }], estrellas: [14500, 16000, 18500],
      dialogo: { sakura: '¡Toca una gema y luego su vecina para cambiarlas! Junta 3 del mismo color.', antarez: 'Con 4 o más haces gemas especiales. ¡Guárdalas para los apuros!' } },
    { id: '7-2', zona: 0, nombre: 'Jardín de Gemas', tipos: 5, movs: 20, tablas: [2, 3, 5], tema: 'Cuenta gemas azules',
      mapa: ['#......#', '........', '........', '........', '........', '........', '........', '#......#'],
      obj: [{ k: 'gema', t: 0, mult: [5, 6] }], estrellas: [15500, 19000, 21500],
      dialogo: { sakura: 'Hay que juntar 5 × 6 gemas azules. ¡Toca la meta y descubre cuántas son!', antarez: 'Cada gema azul que rompas cuenta, aunque la rompa una cadena.' } },
    { id: '7-3', zona: 0, nombre: 'Pétalos y Sellos', tipos: 5, movs: 20, tablas: [3, 4, 5], tema: 'Rompe los sellos',
      mapa: ['........', '........', '.s....s.', '..s..s..', '...ss...', '........', '........', '........'],
      obj: [{ k: 'piedras' }], estrellas: [8000, 10500, 13000],
      dialogo: { sakura: 'Esos sellos de piedra se rompen si juntas gemas justo a su lado.', antarez: 'Los especiales los golpean de frente. ¡Mi tajo de fuego los parte de un solo golpe!' } },

    // ---- Zona 2 · Mina de Cristal: losas y hielo ----
    { id: '7-4', zona: 1, nombre: 'Losas Dormidas', tipos: 5, movs: 20, tablas: [4, 6], tema: 'Enciende las losas',
      mapa: ['........', '........', '..jjjj..', '..jjjj..', '..jjjj..', '..jjjj..', '........', '........'],
      obj: [{ k: 'losas' }], estrellas: [12000, 16500, 20500],
      dialogo: { sakura: 'Cada losa se enciende cuando rompes una gema encima de ella.', antarez: 'Apunta a las esquinas: ¡ahí cuesta más!' } },
    { id: '7-5', zona: 1, nombre: 'Cristal Helado', tipos: 5, movs: 22, tablas: [4, 6, 7], tema: '¡Gemas congeladas!',
      mapa: ['........', '..i..i..', '........', '.i.II.i.', '.i.II.i.', '........', '..i..i..', '........'],
      obj: [{ k: 'hielos' }], estrellas: [17500, 25500, 35500],
      dialogo: { sakura: '¡Gemas congeladas! No se pueden mover, pero sí juntar. Cada combinación les quita una capa de hielo.', antarez: 'Las de doble hielo piden dos combinaciones. ¡Paciencia, ninja!' } },
    { id: '7-6', zona: 1, nombre: 'Mina Sellada', tipos: 5, movs: 24, tablas: [6, 7], tema: 'Losas y sellos',
      mapa: ['##....##', '.j.SS.j.', '.jj..jj.', '..s..s..', '.jj..jj.', '.j.SS.j.', '........', '##....##'],
      obj: [{ k: 'losas' }, { k: 'piedras' }], estrellas: [14000, 18000, 22000],
      dialogo: { sakura: 'Losas y sellos a la vez. ¡Elige primero lo que te estorba más!', antarez: 'Carga mi poder rompiendo gemas amarillas, rojas y moradas.' } },

    // ---- Zona 3 · Islas del Cielo: pergaminos ----
    { id: '7-7', zona: 2, nombre: 'Pergaminos Perdidos', tipos: 5, movs: 20, tablas: [6, 7], tema: 'Baja los pergaminos',
      mapa: ['.p..p..p', '........', '........', '........', '........', '........', '........', '........', '........'],
      obj: [{ k: 'perg' }], estrellas: [25000, 37500, 52500],
      dialogo: { sakura: 'Los pergaminos no se combinan: ¡hay que hacerlos caer hasta abajo!', antarez: 'Rompe las gemas que tienen debajo y bajarán solos.' } },
    { id: '7-8', zona: 2, nombre: 'Puente de Nubes', tipos: 5, movs: 24, tablas: [7, 8], tema: 'Pasillos y especiales',
      mapa: ['p..##..p', '........', '.##..##.', '........', '...##...', '........', '........'],
      obj: [{ k: 'perg' }, { k: 'especiales', n: 3 }], estrellas: [13500, 20000, 25000],
      dialogo: { sakura: 'El camino se estrecha. ¡Haz 3 gemas especiales (juntando 4 o más) para ayudarte!', antarez: 'Las rayas verticales limpian toda una columna y los dejan caer.' } },
    { id: '7-9', zona: 2, nombre: 'Templo del Sol', tipos: 6, movs: 28, tablas: [7, 8, 9], tema: 'Hielo en el camino',
      mapa: ['.p.##.p.', '........', '.i.ii.i.', '........', '.i....i.', '........', '........', '.#....#.'],
      obj: [{ k: 'perg' }, { k: 'hielos' }], estrellas: [22500, 29500, 44000],
      dialogo: { sakura: 'Seis colores esta vez. ¡El hielo frena a los pergaminos: descongélalo!', antarez: 'Protege los pergaminos: ¡el sol los espera!' } },

    // ---- Zona 4 · Noche de Farolillos: el gran festival ----
    { id: '7-10', zona: 3, nombre: 'Farolillos Rojos', tipos: 6, movs: 24, tablas: [6, 7, 8, 9], tema: 'Cadenas y rojas',
      mapa: ['........', '........', '........', '........', '........', '........', '........', '........'],
      obj: [{ k: 'gema', t: 4, mult: [7, 5] }, { k: 'cascada', n: 3 }], estrellas: [18500, 21500, 25000],
      dialogo: { sakura: '7 × 5 gemas rojas… ¿Sabes ya cuántas son? Y haz una cadena de 3 combos.', antarez: 'Mi color es el rojo: ¡cada una me carga el tajo!' } },
    { id: '7-11', zona: 3, nombre: 'Tormenta de Sellos', tipos: 6, movs: 30, tablas: [8, 9, 6], tema: 'Losas, sellos y hielo',
      mapa: ['.#....#.', '.JJ..JJ.', '.JSjjSJ.', '..jSSj..', '..jSSj..', '.JSjjSJ.', '.JJ..JJ.', '.#....#.'],
      obj: [{ k: 'losas' }, { k: 'piedras' }], estrellas: [24000, 30000, 36500],
      dialogo: { sakura: 'Este es duro. ¡Usa los dos poderes y el Pergamino del Sensei!', antarez: 'Un tajo en el centro rompe muchos sellos juntos.' } },
    { id: '7-12', zona: 3, nombre: 'Gran Festival', tipos: 6, movs: 34, tablas: [2, 3, 4, 5, 6, 7, 8, 9], tema: 'Jefe del festival',
      mapa: ['.p.##.p.', '..J..J..', '.jjSSjj.', '.jJssJj.', '.jJssJj.', '.jjSSjj.', '..J..J..', '.#....#.'],
      obj: [{ k: 'perg' }, { k: 'losas' }, { k: 'piedras' }], estrellas: [23500, 30500, 41000],
      dialogo: { sakura: '¡La última prueba! Pergaminos, losas y sellos juntos.', antarez: 'Juntos somos imparables, Sakura. ¡A brillar!' } }
  ];

  function obtener(id) { return LISTA.filter(n => n.id === id)[0] || null; }
  function deZona(z) { return LISTA.filter(n => n.zona === z); }
  function siguiente(id) { const i = LISTA.findIndex(n => n.id === id); return i >= 0 && i + 1 < LISTA.length ? LISTA[i + 1] : null; }
  /** Todas las imágenes de fondo de las zonas (para precargar). */
  function imagenes() { return ZONAS.map(z => z.fondo); }

  return { ZONAS, LISTA, obtener, deZona, siguiente, imagenes };
});
