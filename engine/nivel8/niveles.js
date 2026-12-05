/* Mundo 8 · Burbujas Ninja — DATOS de las 4 zonas y sus 8 subniveles. Solo datos: para agregar un subnivel copia un objeto.
   Mapa (de arriba hacia abajo; filas pares = 9 casillas, impares = 8): '0'-'5' burbuja de ese color · '?' color al azar · '.' vacío
   · 's' sello de piedra · 'S' sello doble · 'p' pergamino (cae cuando lo sueltas del techo; no lo pongas en la fila 0, que es el techo).
   Colores (t): 0 cian · 1 magenta · 2 verde (Sakura) — 3 dorada · 4 roja · 5 blanca (Antarez).
   Campos: tipos (colores en juego) · movs (lanzamientos) · cada (fallos seguidos antes de que baje el techo) · tablas (para el Pergamino)
   Metas: {k:'puntos',n} · {k:'gema',t,mult:[a,b]} (a × b burbujas) · {k:'piedras'} · {k:'perg'} · {k:'limpiar'} */
(/** @param {any} root @param {(...deps: any[]) => any} factory */ function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Nivel8Niveles = factory();
})(typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const A = 'assets/', EN = A + 'environment/', N2 = A + 'nivel2/';

  const ZONAS = [
    { id: 'bosque', nombre: 'Bosque de Cerezos', lema: 'Apunta, rebota y junta tres del mismo color.', fondo: EN + 'backgrounds/scenery/floating_islands_sakura.png', acento: '#ff8fc0' },
    { id: 'mina', nombre: 'Mina de Cristal', lema: 'Rompe los sellos de piedra con combos a su lado.', fondo: N2 + 'ambientes/fondo_mina.jpg', acento: '#5fd4ff' },
    { id: 'cielo', nombre: 'Islas del Cielo', lema: 'Suelta los pergaminos del techo y hazlos caer.', fondo: N2 + 'ambientes/fondo_cielo.jpg', acento: '#ffe27a' },
    { id: 'noche', nombre: 'Noche de Farolillos', lema: 'El gran festival: ¡todo lo aprendido a la vez!', fondo: EN + 'backgrounds/themes/montanas_night.png', acento: '#ffd24a' }
  ];

  const LISTA = [
    // ---- Zona 1 · Bosque de Cerezos ----
    { id: '8-1', zona: 0, nombre: 'Primer Disparo', tipos: 4, movs: 26, cada: 6, tablas: [2, 3],
      mapa: ['?????????', '????????', '?????????', '????????', '?????????'],
      obj: [{ k: 'puntos', n: 3000 }], estrellas: [3000, 6500, 9500],
      dialogo: { sakura: 'Toca y arrastra para apuntar; suelta para lanzar. ¡Junta 3 del mismo color!', antarez: 'Rebota en las paredes para llegar a los rincones difíciles.' } },
    { id: '8-2', zona: 0, nombre: 'Pétalos al Viento', tipos: 4, movs: 26, cada: 5, tablas: [2, 3, 5],
      mapa: ['?????????', '????????', '?????????', '????????', '?????????', '????????'],
      obj: [{ k: 'gema', t: 0, mult: [3, 4] }], estrellas: [3500, 7500, 11000],
      dialogo: { sakura: 'Hay que reventar 3 × 4 burbujas cian. ¡Toca la meta y descubre cuántas son!', antarez: 'Si tiras una pieza que cuelga sola, cae y vale doble.' } },
    // ---- Zona 2 · Mina de Cristal ----
    { id: '8-3', zona: 1, nombre: 'Sellos de Piedra', tipos: 5, movs: 28, cada: 5, tablas: [3, 4],
      mapa: ['?????????', '?s??s??s', '?????????', '??s???s?', '?????????', '????????'],
      obj: [{ k: 'piedras' }], estrellas: [3500, 8000, 12000],
      dialogo: { sakura: 'Los sellos se rompen con combos justo a su lado.', antarez: 'Mi tajo de fuego rompe todo lo que toca. ¡Carga mis burbujas doradas, rojas y blancas!' } },
    { id: '8-4', zona: 1, nombre: 'Doble Cristal', tipos: 5, movs: 32, cada: 5, tablas: [4, 6],
      mapa: ['?????????', '?SS??SS?', '?????????', '??S???S?', '?????????', '?s????s?', '?????????'],
      obj: [{ k: 'piedras' }, { k: 'puntos', n: 5000 }], estrellas: [6000, 11000, 16000],
      dialogo: { sakura: 'Los sellos gruesos piden dos golpes. ¡Paciencia, ninja!', antarez: 'Una burbuja bomba revienta todo su alrededor. ¡Gánatela con combos grandes!' } },
    // ---- Zona 3 · Islas del Cielo ----
    { id: '8-5', zona: 2, nombre: 'Pergaminos Colgantes', tipos: 5, movs: 28, cada: 5, tablas: [6, 7],
      mapa: ['?????????', '?????????'.slice(1), '??p???p??', '????????', '?????????', '????????'],
      obj: [{ k: 'perg' }], estrellas: [3000, 7500, 11500],
      dialogo: { sakura: 'Los pergaminos no se revientan: ¡suéltalos del techo para que caigan!', antarez: 'Revienta lo que los sostiene y bajarán solos.' } },
    { id: '8-6', zona: 2, nombre: 'Puente de Nubes', tipos: 5, movs: 32, cada: 5, tablas: [7, 8],
      mapa: ['?????????', '?p???p??', '?????????', '?????p??', '?????????', '????????', '?????????'],
      obj: [{ k: 'perg' }, { k: 'puntos', n: 6000 }], estrellas: [7000, 12500, 18500],
      dialogo: { sakura: 'Tres pergaminos y poco techo. ¡Apunta a las columnas!', antarez: 'Un poder de Sakura limpia una fila completa. ¡Úsalo!' } },
    // ---- Zona 4 · Noche de Farolillos ----
    { id: '8-7', zona: 3, nombre: 'Farolillos Dorados', tipos: 5, movs: 36, cada: 5, tablas: [6, 7, 8, 9],
      mapa: ['?????????', '????????', '?????????', '????????', '?????????', '????????', '?????????'],
      obj: [{ k: 'gema', t: 3, mult: [3, 4] }, { k: 'puntos', n: 6000 }], estrellas: [7000, 13000, 19000],
      dialogo: { sakura: '3 × 4 burbujas doradas… ¿Ya sabes cuántas son?', antarez: 'El dorado es mi color: ¡cada una me carga el tajo!' } },
    { id: '8-8', zona: 3, nombre: 'Gran Festival', tipos: 6, movs: 38, cada: 5, tablas: [2, 3, 4, 5, 6, 7, 8, 9],
      mapa: ['?????s???', '?S??p??S', '???p?????', '?s??S??s', '?????????', '??s???s?', '?????????'],
      obj: [{ k: 'perg' }, { k: 'piedras' }], estrellas: [9000, 16000, 23000],
      dialogo: { sakura: '¡La última prueba! Pergaminos y sellos juntos.', antarez: 'Juntos somos imparables, Sakura. ¡A brillar!' } }
  ];

  function obtener(id) { return LISTA.filter(n => n.id === id)[0] || null; }
  function deZona(z) { return LISTA.filter(n => n.zona === z); }
  function siguiente(id) { const i = LISTA.findIndex(n => n.id === id); return i >= 0 && i + 1 < LISTA.length ? LISTA[i + 1] : null; }
  function imagenes() { return ZONAS.map(z => z.fondo); }

  return { ZONAS, LISTA, obtener, deZona, siguiente, imagenes };
});
