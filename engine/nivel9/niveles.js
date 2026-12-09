/* Mundo 9 · Lluvia de Shurikens — DATOS de las 4 zonas y sus 8 subniveles (cada subnivel tiene 2–3 rondas). Solo datos.
   Una RONDA = una pregunta + un castillo de piezas + los tiros que tienes (en este orden).
     piezas   : [nombre, x, {y?}] en el orden en que «caen» una sobre otra (ver fisica.js: caja, tabla, poste, roca, losa, pilar, hielo, cristal, tnt, guardia…)
                'P0' 'P1' 'P2' = los tres pergaminos con las respuestas (cuál lleva la correcta cambia en cada partida)
     colgantes: [{x, y, largo, p}]  una pieza o pergamino que cuelga de una cuerda (el tiro que cruza la cuerda la corta)
     estaticos: [{x, y, w, h, img}] plataformas fijas (islas)
     viento   : fuerza de la ráfaga (0 = sin viento)
     tiros    : orden de los tiros: azul · dorado · acero · kunai · sakura · antarez
   Meta de cada ronda: que se CAIGA el pergamino con la respuesta correcta. Si cae uno equivocado cuenta como «tropiezo» (resta estrellas, no vidas).
   Estrellas del subnivel (según puntos):  ★ terminar · ★★ al menos estrellas[0] y máx. 1 tropiezo · ★★★ al menos estrellas[1] y 0 tropiezos. */
(/** @param {any} root @param {(...deps: any[]) => any} factory */ function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Nivel9Niveles = factory();
})(typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const A = 'assets/', EN = A + 'environment/', N1 = A + 'nivel1/', N2 = A + 'nivel2/', N7 = A + 'nivel7/', N4 = A + 'nivel4/';

  /** clave → imagen (todas salen del repo). La pantalla las carga una vez y las reutiliza. */
  const ARTE = {
    caja: EN + 'props/objects/crate_c.png', caja2: EN + 'props/objects/crate_wood_e.png', barril: EN + 'props/objects/barrel_c.png',
    bambu: N1 + 'terreno/plataforma_bambu.png', roca: N7 + 'obstaculos/roca_musgo.png', losa: N1 + 'terreno_extra/losa_runas.png', muro: N1 + 'muros/muro_piedra.png',
    hielo: N7 + 'objetos/obj_a_cubo_hielo.png', cristal: N7 + 'obstaculos/cristal_1_intacto.png', cristal2: N7 + 'obstaculos/cristal_2_fisurado.png', cristal3: N7 + 'obstaculos/cristal_3_por_romperse.png',
    tnt: N7 + 'objetos/obj_a_barril_bomba.png', ninja_sombra: N1 + 'enemigos/ninja_sombra.png', ninja_arquero: N1 + 'enemigos_extra/ninja_arquero.png', placa: N1 + 'items_jefe/pergamino.png',
    shu_azul: N7 + 'objetos/obj_a_shuriken_azul.png', shu_dorado: N7 + 'objetos/obj_b_shuriken_dorado.png', shu_acero: N7 + 'objetos/obj_c_shuriken_acero.png', kunai: N7 + 'objetos/obj_d_kunai_rojos.png',
    orbe_sakura: N7 + 'poderes/orbe_antarez.png', orbe_antarez: N2 + 'extras/bola_fuego.png',
    explosion: N7 + 'poderes/explosion_zona.png', estallido: N7 + 'poderes/estallido_carga.png', fragmentos: N7 + 'especiales/fragmentos_cristal.png', destello: N7 + 'especiales/destello_estrella.png', bomba: N7 + 'especiales/bomba.png',
    rafaga: N7 + 'poderes/rafaga_sakura.png', tajo: N7 + 'poderes/tajo_fuego_antarez.png', combo: N7 + 'feedback/estrella_combo.png', fuegos: N7 + 'feedback/fuegos_artificiales.png', petalos: N7 + 'feedback/petalos.png',
    mano: N7 + 'feedback/mano_tactil.png', farolillo: N7 + 'feedback/farolillo.png', nubeA: N2 + 'ambientes/nube_a.png', nubeB: N2 + 'ambientes/nube_b.png',
    estL: A + 'ui/habilidades/estrella_llena.webp', estV: A + 'ui/habilidades/estrella_vacia.webp', cofre: N7 + 'objetos/obj_d_cofre_monedas.png', campanas: N7 + 'objetos/obj_c_campanas_sakura.png',
    cerezo: N1 + 'decorado_extra/cerezo_sakura.png', farol: N1 + 'decorado/farol_templo.png', torii: N1 + 'decorado/torii_activo.png', bambuFondo: EN + 'props/nature/bamboo_a.png', cristalFondo: EN + 'props/crystals/crystal_blue_d.png', cristalFondo2: EN + 'props/crystals/crystal_purple_b.png',
    islaCristal: N2 + 'extras/isla_cristal.png', islaHielo: N2 + 'extras/isla_hielo.png', plataforma: N1 + 'terreno/plataforma_piedra_toro.png',
    sakura: N4 + 'heroe/sakura/pensando.png', sakuraFeliz: N4 + 'heroe/sakura/celebrar_1.png', sakuraMal: N4 + 'heroe/sakura/asustada.png', antarez: N4 + 'heroe/antarez/celebrar_1.png', antarezFeliz: N4 + 'heroe/antarez/celebrar_2.png', antarezPiensa: N4 + 'heroe/antarez/pensando.png'
  };

  const ZONAS = [
    { id: 'bosque', nombre: 'Bosque de Cerezos', lema: 'Cajas y bambú: derriba la torre del pergamino correcto.', fondo: EN + 'backgrounds/scenery/floating_islands_sakura.png', lejos: EN + 'backgrounds/themes/montanas_jungle.png', suelo: N1 + 'terreno/suelo_bosque.png', cielo: ['#2b2468', '#ff9fb8'], acento: '#ff8fc0', particulas: 'petalos' },
    { id: 'mina', nombre: 'Mina de Cristal', lema: 'Hielo que se astilla, cristales que se agrietan y barriles de dinamita.', fondo: N2 + 'ambientes/fondo_mina.jpg', lejos: null, suelo: N1 + 'terreno/suelo_cueva.png', cielo: ['#0a0f33', '#2a2f7a'], acento: '#5fd4ff', particulas: 'chispas' },
    { id: 'cielo', nombre: 'Islas del Cielo', lema: 'Pergaminos colgados de cuerdas: ¡córtalas! Cuidado con el viento.', fondo: N2 + 'ambientes/fondo_cielo.jpg', lejos: null, suelo: null, cielo: ['#3a1f6e', '#f59a52'], acento: '#ffe27a', particulas: 'motas' },
    { id: 'templo', nombre: 'Templo del Sol', lema: 'Piedra pesada y guardianes sombra. ¡El gran castillo te espera!', fondo: N2 + 'ambientes/fondo_templo.jpg', lejos: null, suelo: N1 + 'terreno/suelo_azotea.png', cielo: ['#3a1a14', '#e0752d'], acento: '#ffb44a', particulas: 'brasas' }
  ];

  /** Torre: T(x,'caja','caja','P0') → piezas apiladas en x. */
  const T = (x, ...nombres) => nombres.map(n => [n, x]);
  const cat = (...a) => [].concat(...a);

  const LISTA = [
    // ===================================== Zona 1 · Bosque de Cerezos =====================================
    // Regla de diseño: las torres de ATRÁS son más altas que las de adelante, así todas se ven desde la honda y se alcanzan con un tiro en arco.
    { id: '9-1', zona: 0, nombre: 'Primer Lanzamiento', tablas: [2, 3], estrellas: [9000, 14000],
      dialogo: { sakura: 'Jala la liga hacia atrás y suelta. ¡Derriba la torre cuyo pergamino tenga la respuesta!', antarez: 'Si tiras la que no es, solo pierdes una estrellita. ¡Sin prisa!' },
      rondas: [
        { tiros: ['azul', 'azul', 'azul', 'azul'], piezas: cat(T(980, 'caja', 'P0'), T(1170, 'caja', 'caja', 'P1'), T(1360, 'caja', 'caja', 'caja', 'P2')) },
        { tiros: ['azul', 'azul', 'azul', 'azul', 'azul'], piezas: cat([['poste', 960], ['poste', 1080], ['tabla', 1020], ['P0', 1020]], [['poste', 1230], ['poste', 1350], ['tabla', 1290], ['caja', 1290], ['P1', 1290]], T(1480, 'barril', 'caja', 'caja', 'P2')) }
      ] },
    { id: '9-2', zona: 0, nombre: 'Torres de Bambú', tablas: [2, 3, 5], estrellas: [11000, 17000],
      dialogo: { sakura: 'El shuriken dorado se parte en tres si tocas la pantalla en el aire.', antarez: 'Úsalo para alcanzar dos torres a la vez… ¡pero que no sean las equivocadas!' },
      rondas: [
        { tiros: ['azul', 'dorado', 'azul', 'dorado'], piezas: cat([['poste', 940], ['poste', 1060], ['tabla', 1000], ['P0', 1000]], [['poste', 1200], ['poste', 1320], ['tabla', 1260], ['caja2', 1260], ['P1', 1260]], T(1470, 'caja', 'caja', 'caja', 'caja', 'P2')) },
        { tiros: ['azul', 'dorado', 'dorado', 'azul'], piezas: cat([['posteL', 930], ['posteL', 1050], ['tabla', 990], ['P0', 990]], [['poste', 1180], ['poste', 1300], ['tabla', 1240], ['poste', 1180], ['poste', 1300], ['tabla', 1240], ['P1', 1240]], T(1450, 'barril', 'barril', 'caja', 'caja', 'P2')) }
      ] },
    // ===================================== Zona 2 · Mina de Cristal =====================================
    { id: '9-3', zona: 1, nombre: 'Cristales Frágiles', tablas: [3, 4], estrellas: [11000, 17000],
      dialogo: { sakura: 'El hielo se astilla al primer golpe; los cristales se agrietan antes de romperse.', antarez: 'El kunai explota al tocar la pantalla en el aire: ¡úsalo cerca de la torre!' },
      rondas: [
        { tiros: ['azul', 'kunai', 'azul', 'dorado'], piezas: cat(T(980, 'hielo', 'P0'), T(1180, 'hielo', 'cristal', 'P1'), T(1380, 'hielo', 'hielo', 'cristal', 'cristal', 'P2')) },
        { tiros: ['azul', 'kunai', 'dorado', 'azul'], piezas: cat([['cristal', 950], ['cristal', 1080], ['tablaC', 1015], ['P0', 1015]], [['pilarC', 1250], ['cristal', 1250], ['P1', 1250]], [['hielo', 1420], ['hielo', 1420], ['cristal', 1420], ['hielo', 1420], ['P2', 1420]]) }
      ] },
    { id: '9-4', zona: 1, nombre: 'Mina de Dinamita', tablas: [4, 6], estrellas: [13000, 20000],
      dialogo: { sakura: 'Los barriles con mecha explotan y empujan todo lo que está cerca.', antarez: 'Una buena explosión puede tumbar dos torres… ¡mira cuál es cuál!' },
      rondas: [
        { tiros: ['kunai', 'azul', 'acero', 'azul', 'dorado'], piezas: cat(T(990, 'tnt', 'P0'), T(1200, 'caja', 'hielo', 'P1'), T(1400, 'roca', 'tnt', 'caja', 'P2')) },
        { tiros: ['kunai', 'azul', 'acero', 'dorado', 'azul'], piezas: cat(T(990, 'caja', 'tnt', 'P0'), T(1220, 'pilarC', 'cristal', 'P1'), T(1420, 'pilar', 'tnt', 'caja', 'P2')) }
      ] },
    // ===================================== Zona 3 · Islas del Cielo =====================================
    // Los pergaminos cuelgan de una viga fija (isla) con una cuerda; el tiro que cruza la cuerda la corta. Atrás: más abajo y con cuerda más larga.
    { id: '9-5', zona: 2, nombre: 'Pergaminos Colgantes', tablas: [6, 7], estrellas: [11000, 17000],
      dialogo: { sakura: 'Estos pergaminos cuelgan de cuerdas: si el shuriken cruza la cuerda, ¡la corta!', antarez: 'Tocar la pantalla con el dorado lanza tres tiros: perfecto para cuerdas.' },
      rondas: [
        { tiros: ['azul', 'azul', 'dorado', 'azul'], estaticos: [{ x: 1000, y: 330, w: 110, h: 26, img: 'plataforma' }, { x: 1210, y: 290, w: 110, h: 26, img: 'plataforma' }, { x: 1420, y: 250, w: 110, h: 26, img: 'plataforma' }],
          piezas: [], colgantes: [{ x: 1000, y: 343, largo: 70, p: 'P0' }, { x: 1210, y: 303, largo: 120, p: 'P1' }, { x: 1420, y: 263, largo: 170, p: 'P2' }] },
        { tiros: ['azul', 'dorado', 'azul', 'dorado'], estaticos: [{ x: 1020, y: 330, w: 110, h: 26, img: 'plataforma' }, { x: 1250, y: 260, w: 110, h: 26, img: 'plataforma' }],
          piezas: cat(T(1450, 'caja', 'caja', 'caja', 'P2')), colgantes: [{ x: 1020, y: 343, largo: 90, p: 'P0' }, { x: 1250, y: 273, largo: 150, p: 'P1' }] }
      ] },
    { id: '9-6', zona: 2, nombre: 'Viento de Altura', tablas: [7, 8], estrellas: [12000, 19000], viento: 1,
      dialogo: { sakura: 'Hay viento: empuja el shuriken y los pergaminos. ¡Calcula la ráfaga!', antarez: 'Con el orbe de Sakura haces tu propia ráfaga al tocar la pantalla.' },
      rondas: [
        { tiros: ['sakura', 'azul', 'dorado', 'azul'], viento: 0.03, vientoPer: 150, estaticos: [{ x: 1000, y: 540, w: 100, h: 26, img: 'plataforma' }, { x: 1230, y: 480, w: 100, h: 26, img: 'plataforma' }, { x: 1450, y: 420, w: 100, h: 26, img: 'plataforma' }],
          piezas: cat(T(1000, 'hielo', 'P0'), T(1230, 'hielo', 'caja', 'P1'), T(1450, 'hielo', 'caja', 'P2')) },
        { tiros: ['azul', 'sakura', 'dorado', 'acero'], viento: 0.035, vientoPer: 120, estaticos: [{ x: 1030, y: 540, w: 100, h: 26, img: 'plataforma' }, { x: 1300, y: 470, w: 100, h: 26, img: 'plataforma' }],
          piezas: cat(T(1030, 'hielo', 'P0'), T(1300, 'hielo', 'caja', 'P1'), T(1470, 'hielo', 'hielo', 'hielo', 'caja', 'P2')) }
      ] },
    // ===================================== Zona 4 · Templo del Sol =====================================
    { id: '9-7', zona: 3, nombre: 'Guardianes de Piedra', tablas: [8, 9], estrellas: [14000, 22000],
      dialogo: { sakura: 'La piedra pesa mucho: el shuriken pesado (acero) cae en picada si tocas en el aire.', antarez: 'Los guardianes sombra dan puntos de más. ¡Pero no son la meta!' },
      rondas: [
        { tiros: ['acero', 'azul', 'acero', 'dorado', 'kunai'], piezas: cat(T(990, 'roca', 'guardia', 'P0'), T(1200, 'roca', 'roca', 'P1'), [['pilar', 1390], ['pilar', 1480], ['losa', 1435], ['arquero', 1435], ['P2', 1435]]) },
        { tiros: ['acero', 'dorado', 'kunai', 'azul', 'acero'], piezas: cat([['pilarC', 950], ['pilarC', 1060], ['losa', 1005], ['P0', 1005]], T(1230, 'caja', 'roca', 'guardia', 'P1'), T(1420, 'pilar', 'tnt', 'losa', 'P2')) }
      ] },
    { id: '9-8', zona: 3, nombre: 'El Gran Castillo', tablas: [2, 3, 4, 5, 6, 7, 8, 9], estrellas: [20000, 32000],
      dialogo: { sakura: '¡El castillo final! Combina todo lo aprendido: cuerdas, dinamita, hielo y piedra.', antarez: 'Tres rondas, todas las tablas. ¡Tú puedes, ninja!' },
      rondas: [
        { tiros: ['azul', 'dorado', 'kunai', 'acero', 'azul'], piezas: cat([['poste', 940], ['poste', 1060], ['tabla', 1000], ['hielo', 1000], ['P0', 1000]], T(1230, 'pilarC', 'cristal', 'guardia', 'P1'), T(1420, 'caja', 'tnt', 'caja', 'caja', 'P2')) },
        { tiros: ['sakura', 'acero', 'dorado', 'kunai', 'azul'], viento: 0.03, vientoPer: 160, estaticos: [{ x: 1230, y: 290, w: 110, h: 26, img: 'plataforma' }],
          piezas: cat(T(990, 'roca', 'caja', 'P0'), T(1440, 'caja', 'tablaC', 'arquero', 'P2')), colgantes: [{ x: 1230, y: 303, largo: 130, p: 'P1' }] },
        { tiros: ['kunai', 'acero', 'dorado', 'azul', 'sakura', 'antarez'], piezas: cat([['poste', 930], ['poste', 1050], ['tabla', 990], ['tnt', 990], ['P0', 990]], [['poste', 1190], ['poste', 1310], ['tabla', 1250], ['cristal', 1250], ['hielo', 1250], ['guardia', 1250], ['P1', 1250]], [['pilarC', 1440], ['pilarC', 1530], ['losa', 1485], ['arquero', 1485], ['roca', 1485], ['P2', 1485]]) }
      ] }
  ];

  const obtener = id => LISTA.find(l => l.id === id) || null;
  const deZona = z => LISTA.filter(l => l.zona === z);
  const siguiente = id => { const i = LISTA.findIndex(l => l.id === id); return i >= 0 && i < LISTA.length - 1 ? LISTA[i + 1] : null; };

  return { ZONAS, LISTA, ARTE, obtener, deZona, siguiente };
});
