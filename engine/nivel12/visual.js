/* Mundo 12 · QUÉ SPRITE USA CADA DEFENSA Y CADA ENEMIGO (solo apariencia; las reglas están en logica.js).
   Los nombres de sprite son los de engine/nivel12/arte.js (ver assets/nivel12/LEEME.md).
   DEF_ARTE: sprite = imagen principal · icono = botón (nombre de sprite o emoji) · alto = altura en casillas · poses = {atk, hurt} · proy = estilo del proyectil.
   ENE_ARTE: a/b = pasos de caminata · atk = ataque · hit = golpeado · die = derrota · alto = altura en casillas · flota = vuela. FLIP = sprites que miran a la derecha. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else /** @type {any} */ (root).Nivel12Visual = factory();
})(typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const DEF_ARTE = {
    arquero:       { sprite: 'sakura_reposo',        icono: 'sakura_reposo',        alto: 1.12, poses: { atk: 'sakura_lanza', hurt: 'sakura_herida' }, proy: 'kunai' },
    estacas:       { sprite: 'estacas_bambu',        icono: 'estacas_bambu',        alto: 0.8 },
    troncos:       { sprite: 'barricada_troncos',    icono: 'barricada_troncos',    alto: 0.95 },
    humo:          { sprite: 'sakura_poder',         icono: 'sakura_poder',         alto: 1.12 },
    antarez:       { sprite: 'antarez_guardia',      icono: 'antarez_guardia',      alto: 1.12, poses: { atk: 'antarez_tajo', hurt: 'antarez_herido' } },
    piedra:        { sprite: 'muro_piedra',          icono: 'muro_piedra',          alto: 1.0 },
    pinchos:       { sprite: 'trampa_pinchos',       icono: 'trampa_pinchos',       alto: 0.7 },
    torre_arquera: { sprite: 'torre_arquera',        icono: 'torre_arquera',        alto: 1.15,  proy: 'flecha' },
    kunoichi:      { sprite: 'kunoichi_roja_katana', icono: 'kunoichi_roja_katana', alto: 1.12, poses: { atk: 'kunoichi_roja_tajo' } },
    trueno:        { sprite: 'antarez_raiden',       icono: 'antarez_raiden',       alto: 1.12 },
    canon:         { sprite: 'canon',                icono: 'canon',                alto: 1.0,  proy: 'bala' },
    takeo:         { sprite: 'arquero_verde',        icono: 'arquero_verde',        alto: 1.12, proy: 'flecha' },
    ninja_azul:    { sprite: 'ninja_azul_dagas',     icono: 'ninja_azul_dagas',     alto: 1.1 },
    escudo:        { sprite: 'ninja_azul_escudo',    icono: 'ninja_azul_escudo',    alto: 1.1 },
    cristal:       { sprite: 'cristal_chi',          icono: 'cristal_chi',          alto: 1.15 },
    barril:        { sprite: 'barril_puas',          icono: 'barril_puas',          alto: 0.85 },
    fuego:         { sprite: 'brasero',              icono: 'brasero',              alto: 1.1 },
    cohetes:       { sprite: 'lanzacohetes',         icono: 'lanzacohetes',         alto: 1.15, proy: 'cohete' },
    torre_rayo:    { sprite: 'torre_rayo',           icono: 'torre_rayo',           alto: 1.15,  proy: 'rayo' },
    maestro:       { sprite: 'maestro_pergamino',    icono: 'maestro_pergamino',    alto: 1.12 },
    ninja_fuego:   { sprite: 'ninja_fuego',          icono: 'ninja_fuego',          alto: 1.12 },
    sierra:        { sprite: 'sierra',               icono: 'sierra',               alto: 1.0 },
    hielo:         { sprite: 'kunoichi_roja_orbe',   icono: 'cristales_roca',       alto: 1.12 },
    samurai:       { sprite: 'torre_samurai',        icono: 'torre_samurai',        alto: 1.22,  proy: 'flecha' },
    kitsune:       { sprite: 'kitsune_guardian',     icono: 'kitsune_guardian',     alto: 1.1 },
    mazo:          { sprite: 'mazo_colgante',        icono: 'mazo_colgante',        alto: 1.1 },
    tormenta:      { sprite: 'maestro_pergamino',    icono: '⛈️',                    alto: 1.12 },
    espantapajaros:{ sprite: 'espantapajaros_senuelo', icono: 'espantapajaros_senuelo', alto: 1.1 },
    red_cuerdas:   { sprite: 'red_cuerdas_bambu',    icono: 'red_cuerdas_bambu',    alto: 0.7 },
    paraguas:      { sprite: 'paraguas_wagasa_escudo', icono: 'paraguas_wagasa_escudo', alto: 1.1 },
    taiko:         { sprite: 'tambor_taiko_aliado',  icono: 'tambor_taiko_aliado',  alto: 1.0 },
    campana:       { sprite: 'campana_templo',       icono: 'campana_templo',       alto: 1.1 },
    espejo:        { sprite: 'espejo_revelador',     icono: 'espejo_revelador',     alto: 1.1 },
    komainu:       { sprite: 'komainu_guardian',     icono: 'komainu_guardian',     alto: 1.15 },
    rueda:         { sprite: 'rueda_agua_empuje',    icono: 'rueda_agua_empuje',    alto: 1.1 }
  };
  const ENE_ARTE = {
    oni:      { cam: 'oni_cam_', camN: 10, camEsc: 1.024, a: 'oni_camina_a',       b: 'oni_camina_b',       atk: 'oni_ataca',       hit: 'oni_herido',      die: 'oni_derrota',      alto: 1.12 },
    veloz:    { cam: 'veloz_cam_', camN: 10, camEsc: 1.027, a: 'veloz_camina_a',     b: 'veloz_camina_b',     atk: 'veloz_ataca',     hit: 'veloz_herido',    die: 'veloz_espiritu',   alto: 1.12 },
    sombra:   { a: 'sombra_carrera',     b: 'sombra_salta',       atk: 'sombra_tajo',     hit: 'sombra_agachada',                           alto: 1.15 },
    arana:    { a: 'arana_oscura',       b: 'arana_lava',         atk: 'arana_lava',                                                         alto: 0.9 },
    ogro:     { cam: 'ogro_cam_', camN: 10, camEsc: 0.997, atkcam: 'ogro_ataque_', atkN: 10, a: 'ogro_rojo_camina',   b: 'ogro_rojo_camina_b', atk: 'ogro_rojo_ataca',                                                    alto: 1.35 },
    kitsune:  { a: 'kitsune_camina',     b: 'kitsune_vuela',      atk: 'kitsune_hechizo',                                                    alto: 1.1 },
    fantasma: { a: 'fantasma_a',         b: 'fantasma_b',         atk: 'fantasma_c',                                                         alto: 1.1, flota: true },
    gigante:  { cam: 'gigante_cam_', camN: 10, camEsc: 0.752, a: 'gigante_camina_a',   b: 'gigante_camina_b',   atk: 'gigante_ataca',   hit: 'gigante_herido',  die: 'gigante_derrota',  alto: 1.7 },
    golem:    { cam: 'golem_cam_', camN: 10, camEsc: 0.968, a: 'golem_camina',       b: 'golem_camina',       atk: 'golem_ataca',                              die: 'golem_derrota',    alto: 1.6 },
    sello:    { cam: 'oni_portasello_cam_', camN: 10, camEsc: 1.055, a: 'oni_portasello_camina', b: 'oni_portasello_camina', atk: 'oni_portasello_ataca',                                          alto: 1.15 },
    tambor:   { cam: 'oni_tambor_cam_', camN: 10, camEsc: 1.04, a: 'oni_tambor_camina',     b: 'oni_tambor_camina',     atk: 'oni_tambor_ataca',                                              alto: 1.15 },
    tanuki:   { cam: 'tanuki_niebla_cam_', camN: 10, camEsc: 1.085, a: 'tanuki_niebla_camina',  b: 'tanuki_niebla_camina',  atk: 'tanuki_niebla_ataca',                                           alto: 1.15 },
    kappa:    { cam: 'kappa_cascada_cam_', camN: 10, camEsc: 1.105, a: 'kappa_cascada_camina',  b: 'kappa_cascada_camina',  atk: 'kappa_cascada_ataca',                                           alto: 1.12 },
    jefe:     { a: 'jefe_entrada',       b: 'jefe_ataca',         atk: 'jefe_barrido',    hit: 'jefe_furia',      die: 'jefe_derrota',     alto: 2.2 }
  };
  const FLIP = ['kitsune_hechizo', 'kitsune_vuela', 'sombra_tajo'];
  /** Nombre corto de cada ambiente (suelo y horizonte), en el orden de los subniveles. */
  const AMBIENTES = ['puerta_pueblo', 'arrozal', 'puente_bambu', 'aldea_farolillos', 'bosque_niebla', 'cascada_sagrada', 'templo_ruinas', 'castillo_oni'];
  return { DEF_ARTE, ENE_ARTE, FLIP, AMBIENTES };
});
