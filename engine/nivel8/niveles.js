/* Mundo 8 · Burbujas Ninja — DATOS de las 4 zonas y sus 8 subniveles. Solo datos: para agregar un subnivel copia un objeto.
   Mapa (de arriba hacia abajo; filas pares = 9 casillas, impares = 8): '0'-'5' burbuja de ese color · '?' color al azar · '.' vacío
   · 'c' capullo (florece al 4.º tiro) · 'O' o 'A'-'F' burbuja sombra (color oculto) · 'l' linterna · 'h' humo del Oni · 'k' kunai extra (+1 tiro)
   · 'n' nudo de soga (ancla: al romperlo cae lo que cuelga de él) · 'm' espejo de bronce (rebota el tiro)
   · 'e'/'f' aro de viento (portal: siempre por parejas del mismo carácter) · '6' '8' '9' 'T' sello numerado (6, 8, 9 o 10: solo se rompe con un combo de ese tamaño exacto)
   · 'J' cuerpo de la máscara del Oni · 'u'-'z' punto débil del Oni de 1 golpe y 'U'-'Z' de 2 golpes (la letra es el elemento 0-5) — ver 8-9
   · 'q' cofre escondido (se recoge cuando cae: +1 tiro). Un cofre/pergamino en la fila 0 nunca cae; un sello numerado necesita un grupo vecino de n-1 del mismo color con una casilla libre al lado.
   · 's' sello de piedra · 'S' sello doble · 'p' pergamino (cae cuando lo sueltas del techo; no lo pongas en la fila 0, que es el techo).
   Colores (t) = elementos: 0 agua · 1 cerezo · 2 bambú (equipo de Sakura) — 3 farolillo · 4 fuego · 5 shuriken (equipo de Antarez).
   Campos: tipos (colores en juego) · movs (lanzamientos) · cada (fallos seguidos antes de que baje el techo) · tablas (para el Pergamino)
   Misiones (estrellas): misiones:[{k:'techo'}|{k:'tiros',n}|{k:'cascada',n}|{k:'combo',n}|{k:'poder'}|{k:'cofre'}] — 1 estrella por ganar + 1 por cada misión cumplida.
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
      obj: [{ k: 'puntos', n: 3000 }], misiones: [{ k: 'techo' }, { k: 'combo', n: 8 }],
      dialogo: { sakura: 'Arrastra hacia atrás y suelta. ¡Junta 3 del mismo color!', antarez: 'Rómpelo con un combo al lado: ¡el kunai extra regala un tiro!' } },
    { id: '8-2', zona: 0, nombre: 'Pétalos al Viento', tipos: 4, movs: 26, cada: 5, tablas: [2, 3, 5],
      mapa: ['001122330', '00c11223', '330cc2200', '30011223', '001122330', '3011222.'],
      obj: [{ k: 'gema', t: 0, mult: [3, 4] }], misiones: [{ k: 'techo' }, { k: 'cascada', n: 6 }],
      dialogo: { sakura: 'Los capullos florecen a los 4 tiros. ¡Reviéntalos antes con un combo al lado!', antarez: 'Un capullo roto a tiempo regala una burbuja arcoíris.' } },
    // ---- Zona 2 · Mina de Cristal ----
    { id: '8-3', zona: 1, nombre: 'Sellos Numerados', tipos: 5, movs: 30, cada: 5, tablas: [2, 3, 4, 5],
      mapa: ['011030110', '1001s130', '010311s01', '06130813', '322044441', '222.444.'],
      obj: [{ k: 'piedras' }], misiones: [{ k: 'tiros', n: 8 }, { k: 'cascada', n: 4 }],
      dialogo: { sakura: 'El sello 2 × 3 solo se rompe con un combo de EXACTAMENTE 6. ¡Cuenta las burbujas!', antarez: 'Mira el número que aparece al apuntar: te dice de cuántas sería tu combo.' } },
    { id: '8-4', zona: 1, nombre: 'Doble Cristal', tipos: 5, movs: 36, cada: 5, tablas: [3, 4, 6],
      mapa: ['012012012', '1l2A01C2', '20B1S20S1', '12091S20', '013333210', '.133332.'],
      obj: [{ k: 'piedras' }, { k: 'puntos', n: 5000 }], misiones: [{ k: 'combo', n: 9 }, { k: 'tiros', n: 6 }],
      dialogo: { sakura: 'Las burbujas sombra esconden su color: revienta una vecina o enciende la linterna.', antarez: 'El sello 3 × 3 pide 9. ¡Ya hay 8 juntas, falta una!' } },
    // ---- Zona 3 · Islas del Cielo ----
    { id: '8-5', zona: 2, nombre: 'Portales del Viento', tipos: 5, movs: 30, cada: 5, tablas: [6, 7],
      mapa: ['1.2.0.1.2', '........', '112SnS322', '1p4..p33', '3114e1331', '23311223', '..2.e.3..'],
      obj: [{ k: 'perg' }], misiones: [{ k: 'techo' }, { k: 'tiros', n: 26 }],
      dialogo: { sakura: 'Los aros de viento van por parejas: entras por uno y sales por el otro.', antarez: 'El nudo está protegido por sellos: solo se alcanza por la cavidad del centro. Allí encaja muy bien una burbuja de FUEGO.' } },
    { id: '8-6', zona: 2, nombre: 'Puente de Nubes', tipos: 5, movs: 36, cada: 5, tablas: [7, 8],
      mapa: ['1.2.0.1.2', '........', '330SnS122', '3q4..p13', '1334e21p2', '22301m22', '.e..2.1m.'],
      obj: [{ k: 'perg' }, { k: 'puntos', n: 6000 }], misiones: [{ k: 'cascada', n: 12 }, { k: 'tiros', n: 30 }],
      dialogo: { sakura: 'El aro de la izquierda pide un tiro en diagonal. Dentro encaja una burbuja de FUEGO; ¡cuidado con los espejos!', antarez: 'Hay un cofre escondido en la isla: cae con ella y trae un tiro extra. ¡Cada tiro que sobre cuenta!' } },
    // ---- Zona 4 · Noche de Farolillos ----
    { id: '8-7', zona: 3, nombre: 'Farolillos Dorados', tipos: 5, movs: 38, cada: 5, tablas: [6, 7, 8, 9],
      mapa: ['313031303', '0h31h313', '33h013f.1', '10803131', '044441303', '.444213.', '......f..'],
      obj: [{ k: 'gema', t: 3, mult: [3, 4] }, { k: 'puntos', n: 6000 }], misiones: [{ k: 'poder' }, { k: 'techo' }],
      dialogo: { sakura: 'Hay farolillos encerrados a la derecha: solo se llega por el aro de viento.', antarez: 'El sello 2 × 4 pide 8. Cuenta: ya hay 7 juntas.' } },
    { id: '8-8', zona: 3, nombre: 'Gran Festival', tipos: 5, movs: 34, cada: 4, tablas: [2, 3, 4, 5, 6, 7, 8, 9],
      mapa: ['1.0.2.1.0', '........', '201SnS2O1', 'p21..1q2', '1321e2c30', '20612301', '014421321', '.444.2.l', '.e.......'],
      obj: [{ k: 'perg' }, { k: 'piedras' }, { k: 'puntos', n: 9000 }], misiones: [{ k: 'poder' }, { k: 'tiros', n: 8 }],
      dialogo: { sakura: '¡La última prueba! El nudo está protegido por sellos: entra por el aro del fondo.', antarez: 'Juntos somos imparables, Sakura. ¡A brillar!' } },
    { id: '8-9', zona: 3, nombre: 'El Oni del Festival', tipos: 5, movs: 46, cada: 6, jefeCada: 6, tablas: [2, 3, 4, 5, 6, 7, 8, 9],
      mapa: ['11JJJJJ22', '12JJJJ21', '120uJx312', '210YJ321', '120413212', '2..4..12'],
      obj: [{ k: 'jefe' }], misiones: [{ k: 'poder' }, { k: 'tiros', n: 6 }],
      dialogo: { sakura: '¡El Oni del Festival! Tiene 3 gemas débiles: agua y farolillo (1 golpe) y fuego (2 golpes).', antarez: 'Rompe una gema con un combo de SU elemento pegado a ella. Cada 6 tiros el Oni exhala humo: ¡cuenta los tiros!' } }
  ];

  function obtener(id) { return LISTA.filter(n => n.id === id)[0] || null; }
  function deZona(z) { return LISTA.filter(n => n.zona === z); }
  function siguiente(id) { const i = LISTA.findIndex(n => n.id === id); return i >= 0 && i + 1 < LISTA.length ? LISTA[i + 1] : null; }
  function imagenes() { return ZONAS.map(z => z.fondo); }

  return { ZONAS, LISTA, obtener, deZona, siguiente, imagenes };
});
