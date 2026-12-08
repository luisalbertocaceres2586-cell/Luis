/* Mundo 8 · Burbujas Ninja — DATOS de las 4 zonas y sus 8 subniveles. Solo datos: para agregar un subnivel copia un objeto.
   Mapa (de arriba hacia abajo; filas pares = 9 casillas, impares = 8): '0'-'5' burbuja de ese color · '?' color al azar · '.' vacío
   · 'c' capullo (florece al 4.º tiro) · 'O' o 'A'-'F' burbuja sombra (color oculto) · 'l' linterna · 'h' humo del Oni · 'k' kunai extra (+1 tiro)
   · 'n' nudo de soga (ancla: al romperlo cae lo que cuelga de él) · 'm' espejo de bronce (rebota el tiro)
   · 's' sello de piedra · 'S' sello doble · 'p' pergamino (cae cuando lo sueltas del techo; no lo pongas en la fila 0, que es el techo).
   Colores (t) = elementos: 0 agua · 1 cerezo · 2 bambú (equipo de Sakura) — 3 farolillo · 4 fuego · 5 shuriken (equipo de Antarez).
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
      mapa: ['000111222', '00111222', '33011k200', '33322111', '233300112', '22.0011.'],
      obj: [{ k: 'puntos', n: 3000 }], estrellas: [3000, 6500, 9500],
      dialogo: { sakura: 'Toca y arrastra para apuntar; suelta para lanzar. ¡Junta 3 del mismo color!', antarez: 'Rómpelo con un combo al lado: ¡el kunai extra regala un tiro!' } },
    { id: '8-2', zona: 0, nombre: 'Pétalos al Viento', tipos: 4, movs: 26, cada: 5, tablas: [2, 3, 5],
      mapa: ['001122330', '00c11223', '330cc2200', '30011223', '001122330', '3011222.'],
      obj: [{ k: 'gema', t: 0, mult: [3, 4] }], estrellas: [3500, 7500, 11000],
      dialogo: { sakura: 'Los capullos florecen a los 4 tiros. ¡Reviéntalos antes con un combo al lado!', antarez: 'Un capullo roto a tiempo regala una burbuja arcoíris.' } },
    // ---- Zona 2 · Mina de Cristal ----
    { id: '8-3', zona: 1, nombre: 'Sellos de Piedra', tipos: 5, movs: 28, cada: 5, tablas: [3, 4],
      mapa: ['001122334', '0s112s33', '40O122s34', '4s00s2l3', '112233344'],
      obj: [{ k: 'piedras' }], estrellas: [3500, 8000, 12000],
      dialogo: { sakura: 'Las burbujas sombra esconden su color. Revienta una vecina y se muestran.', antarez: 'La linterna ilumina las sombras de alrededor: ¡rómpela con un combo!' } },
    { id: '8-4', zona: 1, nombre: 'Doble Cristal', tipos: 5, movs: 32, cada: 5, tablas: [4, 6],
      mapa: ['001122334', '001O223.', '330l22O44', '1sO1SO22', '2233S1144', '0O22l11.'],
      obj: [{ k: 'piedras' }, { k: 'puntos', n: 5000 }], estrellas: [6000, 11000, 16000],
      dialogo: { sakura: 'Sombras, sellos y linternas juntos: piensa antes de lanzar.', antarez: 'Una burbuja bomba revienta todo su alrededor. ¡Gánatela con combos grandes!' } },
    // ---- Zona 3 · Islas del Cielo ----
    { id: '8-5', zona: 2, nombre: 'Pergaminos Colgantes', tipos: 5, movs: 28, cada: 5, tablas: [6, 7],
      mapa: ['?.?.?.?.?', '........', '1122n3322', '1p122p33', '223311223', '2233.112'],
      obj: [{ k: 'perg' }], estrellas: [3000, 7500, 11500],
      dialogo: { sakura: 'Los pergaminos cuelgan de nudos de soga: rompe el nudo y caen.', antarez: 'Un combo pegado al nudo lo suelta. ¡Apunta bien!' } },
    { id: '8-6', zona: 2, nombre: 'Puente de Nubes', tipos: 5, movs: 32, cada: 5, tablas: [7, 8],
      mapa: ['00112233?', '0m11m23.', '?.....?.?', '3n330011', '33p0p011.', '3300.112'],
      obj: [{ k: 'perg' }, { k: 'puntos', n: 6000 }], estrellas: [7000, 12500, 18500],
      dialogo: { sakura: 'El espejo de bronce desvía tu tiro: ¡úsalo para llegar detrás!', antarez: 'Los espejos no se rompen, pero sí rebotan. Rebota y rompe el nudo.' } },
    // ---- Zona 4 · Noche de Farolillos ----
    { id: '8-7', zona: 3, nombre: 'Farolillos Dorados', tipos: 5, movs: 36, cada: 5, tablas: [6, 7, 8, 9],
      mapa: ['0h1122hh3', '0h11223h', '3h0122h33', '3h01h223', '0122h3300', '011223h.'],
      obj: [{ k: 'gema', t: 3, mult: [3, 4] }, { k: 'puntos', n: 6000 }], estrellas: [7000, 13000, 19000],
      dialogo: { sakura: '3 × 4 burbujas de farolillo… ¿Ya sabes cuántas son?', antarez: 'El humo del Oni estorba: se disuelve al reventar una vecina.' } },
    { id: '8-8', zona: 3, nombre: 'Gran Festival', tipos: 5, movs: 38, cada: 5, tablas: [2, 3, 4, 5, 6, 7, 8, 9],
      mapa: ['0s1c22s33', '0S11O2S3', '3O0lO2233', '3n0cn223', '30p1p2233', '1122.331'],
      obj: [{ k: 'perg' }, { k: 'piedras' }], estrellas: [9000, 16000, 23000],
      dialogo: { sakura: '¡La última prueba! Pergaminos y sellos juntos.', antarez: 'Juntos somos imparables, Sakura. ¡A brillar!' } }
  ];

  function obtener(id) { return LISTA.filter(n => n.id === id)[0] || null; }
  function deZona(z) { return LISTA.filter(n => n.zona === z); }
  function siguiente(id) { const i = LISTA.findIndex(n => n.id === id); return i >= 0 && i + 1 < LISTA.length ? LISTA[i + 1] : null; }
  function imagenes() { return ZONAS.map(z => z.fondo); }

  return { ZONAS, LISTA, obtener, deZona, siguiente, imagenes };
});
