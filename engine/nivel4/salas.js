/* Mundo 4 · salas (solo DATOS). Cada mapa fue creado con tools/n4-generar.js y verificado con el solucionador
   (tests/nivel4.test.js comprueba que TODAS tienen solución).
   Leyenda: # pared · . aire · H héroe · X portal de salida · ^ pinchos · E sombra de piedra · S interruptor
            1 2 3 casillas fantasma (se vuelven sólidas al restaurar ese cristal) · a b c losas de respuesta · p q r losas de secuencia
   Piezas nuevas (salas 5-11):  B caja empujable · K llave dorada + D puerta dorada · T placa de peso + P puerta de placa
            W Z portales gemelos · M N pincho móvil (horizontal / vertical)
   Piezas nuevas (salas 10-12): F cristal frágil (se agrieta al ATERRIZAR encima; a la 2ª caída se rompe) · * gema de cielo (bonus opcional)
   Opciones de sala: maxGiros (límite de giros) · fases:[{mapa,retos},…] (sala de jefe que se reordena) */
(/** @param {any} root @param {(...deps: any[]) => any} factory */ function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Nivel4Salas = factory();
})(typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const mult = c => ({ tipo: 'mult', cristal: c, pads: { a: { ok: 1 }, b: {}, c: {} } });
  const sec = c => ({ tipo: 'sec', cristal: c, orden: ['q', 'p', 'r'], pads: {} });
  const sombra = c => ({ tipo: 'sombra', cristal: c });
  const salas = [
    { id: 1, nombre: 'Aprende a girar', tinte0: 0, tablas: [2, 3, 4, 5],
      aviso: 'Gira la sala con ⟲ ⟳ y camina con ← →. Pisa la losa con la respuesta correcta.',
      mapa: ['#########', '#H..###.#', '#.c###..#', '#..##..##', '##....###', '##a...b##', '##.######', '#X.######', '#########'],
      retos: [mult(1)] },
    { id: 2, nombre: 'Casillas fantasma', tinte0: 0.25, tablas: [3, 4, 6],
      aviso: 'Lo gris es un fantasma: lo atraviesas. Restaura un cristal y sus casillas se vuelven sólidas.',
      mapa: ['#########', '##H.p2b##', '##.######', '##.....##', '#.a##2###', '##.###..#', '#c2#2*2.#', '#q.r..X.#', '#########'],
      retos: [mult(1), sec(2)] },
    { id: 3, nombre: 'La sombra cae', tinte0: 0.5, tablas: [6, 7, 8],
      aviso: 'La sombra de piedra también cae con la gravedad. Déjala caer sobre el interruptor ◎. Cuidado con los pinchos.',
      mapa: ['#########', '##E....X#', '##..a22.#', '######..#', '###.21H##', '####*.S1#', '##c#^..##', '##.##b###', '#########'],
      retos: [mult(1), sombra(2)] },
    { id: 4, nombre: 'Las tres preguntas', tinte0: 0.7, tablas: [6, 7, 8, 9],
      aviso: 'Tres cristales: una respuesta, una secuencia y una sombra. ¡Devuélvele el color al mundo!',
      mapa: ['#########', '#.###.cS#', '#..p#^..#', '#.3##*13#', '#.####b1#', '#X2.#.H##', '#a.....##', '#qrE3.###', '#########'],
      retos: [mult(1), sec(2), sombra(3)] },
    { id: 5, nombre: 'La caja tapa-pinchos', tinte0: 0.74, tablas: [6, 7, 8],
      aviso: 'Camina contra la caja 📦 para EMPUJARLA. Cae con la gravedad: úsala para tapar los pinchos.',
      mapa: ['#########', '##..^*..#', '##.B.#..#', '##...#.H#', '#c.....##', '#.....###', '###X#b###', '#..a..^##', '#########'],
      retos: [mult(1)] },
    { id: 6, nombre: 'Escalones de caja', tinte0: 0.78, tablas: [6, 7, 8, 9],
      aviso: 'Las cajas caen cuando giras la sala. Déjalas caer donde te sirvan de escalón.',
      mapa: ['#########', '#....####', '##a...###', '#.cH..b##', '#.......#', '#B.X....#', '#.....#.#', '##.#..#B#', '#########'],
      retos: [mult(1)] },
    { id: 7, nombre: 'Llaves y puertas', tinte0: 0.82, tablas: [6, 7, 8, 9],
      aviso: 'La llave 🗝️ abre para siempre la puerta dorada. ¡Búscala antes de ir al portal!',
      mapa: ['#########', '#.bKc...#', '#H###.###', '#.#.....#', '#D#a#.#*#', '#X#.#.###', '######..#', '#...##.##', '#########'],
      retos: [mult(1)] },
    { id: 8, nombre: 'La placa de peso', tinte0: 0.86, tablas: [6, 7, 8, 9],
      aviso: 'La puerta de placa solo está abierta mientras algo pesa sobre la placa. ¿Qué podría quedarse ahí?',
      mapa: ['#########', '#XP##*c.#', '##.H###.#', '#....#.a#', '#bB.....#', '####...##', '#..#...T#', '#..##.###', '#########'],
      retos: [mult(1)] },
    { id: 9, nombre: 'Portales gemelos', tinte0: 0.9, tablas: [6, 7, 8, 9],
      aviso: 'Entra por un portal 🌀 y saldrás por su gemelo. Después, ¡vuelves a caer!',
      mapa: ['#########', '#..rW#*b#', '#.#qa#..#', '#.#.....#', '#p###H..#', '#########', '####..#Z#', '#####c#X#', '#########'],
      retos: [mult(1), sec(2)] },
    { id: 10, nombre: 'Suelo de cristal', tinte0: 0.91, tablas: [6, 7, 8, 9],
      aviso: 'El cristal 💠 aguanta DOS aterrizajes: a la segunda caída se rompe. ¡Rómpelo para bajar y vuelve a subir! Las ⭐ son opcionales.',
      mapa: ['#########', '#H......#', '#*......#', '#.....X.#', '#FFFFFFF#', '#......*#', '#.......#', '#.a.b.c.#', '#########'],
      retos: [mult(1)] },
    { id: 11, nombre: 'El martillo de caja', tinte0: 0.92, tablas: [6, 7, 8, 9],
      aviso: 'Una caja que cae sobre el cristal también lo golpea. ¡Rompe el suelo con ella… y mucho ojo con los pinchos!',
      mapa: ['#########', '#*.H.bX^#', '##B###..#', '#.##.F..#', '#...c.FF#', '##a.###F#', '##..*.###', '##......#', '#########'],
      retos: [mult(1)] },
    { id: 12, nombre: 'El jardín quebradizo', tinte0: 0.93, tablas: [6, 7, 8, 9],
      aviso: 'Cristales que se rompen, un fuego fatuo que patrulla y una secuencia. ¡Piensa cada giro!',
      mapa: ['#########', '#.#.b*^.#', '###.##.##', '###.*..##', '##.aNBrc#', '###.FFFF#', '####F.qH#', '##X....p#', '#########'],
      retos: [mult(1), sec(2)] },
    { id: 13, nombre: 'Pinchos que patrullan', tinte0: 0.95, tablas: [6, 7, 8, 9], maxGiros: 6,
      aviso: 'Los pinchos móviles dan un paso cada vez que tú haces algo. ¡Y tienes pocos giros!',
      mapa: ['#########', '#...###.#', '#H..##..#', '#.X.cE.##', '####..*^#', '##.a.M..#', '##..#.NS#', '#.##b####', '#########'],
      retos: [mult(1), sombra(2)] },
    { id: 14, nombre: 'El Guardián del Color', tinte0: 0.97, tablas: [6, 7, 8, 9], jefe: true,
      aviso: 'El Guardián REORDENA la sala cada vez que restauras un cristal. ¡Son 3 fases!',
      fases: [
        { mapa: ['#########', '#...^..c#', '#.......#', '#^.X.b..#', '#B##.#.##', '#..#...H#', '#####.###', '#a....###', '#########'], retos: [mult(1)] },
        { mapa: ['#########', '#...#..##', '#H..##..#', '#q..###.#', '#W....#.#', '#.###...#', '#.#XZ#r.#', '#..####p#', '#########'], retos: [sec(2)] },
        { mapa: ['#########', '#......##', '#.#S.N..#', '##X..#..#', '#.##.#..#', '###.##.H#', '#.###...#', '#...#.E.#', '#########'], retos: [sombra(3)] }
      ] }
  ];
  /** copia fresca de una sala (los retos se modifican al rellenar números) */
  function copia(i) { return JSON.parse(JSON.stringify(salas[i])); }
  return { salas, copia };
});
