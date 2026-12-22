/* Nivel 3 · Carrera de los Farolillos — corredor VERTICAL en perspectiva (estilo "corre hacia el fondo")
   Diferente al Nivel 1 (plataformas) y al Nivel 2 (surf lateral con puertas):
   · Pantalla en VERTICAL (celular) o columna centrada (PC). El ninja corre hacia el fondo de la pantalla.
   · Dos tipos de etapa que se alternan para no ser monótono:
       CADENA  → farolillos con números: recoge el que sigue en la tabla (7 · 14 · 21 · ?). Cadena de 10 pasos.
       CAZA    → "recoge SOLO los múltiplos del 7": reconocer múltiplos entre números parecidos.
   · Sin castigo duro: equivocarse solo rompe la racha (y la respuesta se repite más adelante, "repaso del zorro").
     Los obstáculos quitan corazones, pero si se acaban solo se repite la etapa con los corazones llenos.
   · Racha → aura dorada y monedas ×2. (Las copias del personaje ya no salen solas: eso se veía como un "doble"; ahora solo hay estela en el dash.)
   · v10: nubes-plataforma para subirse, portales de poder con pregunta (dash ninja / imán / escudo), vallas, muros con hueco, shurikens y vigas,
     eventos por tramo (lluvia de monedas, viento, carriles invertidos, tramo oscuro), combo de monedas ×2…×5 y jefe final (Rey del Caos).
   v12 · RETOS SIN PARAR (la pista NO se detiene): ⚡ relámpago («¿qué operación da 56?»), 🔗 cadena (7 · 14 · 21 · ? en 4 puertas seguidas) y
     🧠 memoria (los números de los farolillos se apagan y hay que recordar el carril), huecos en el puente (¡salta!), cielo vivo con farolillos
     flotantes y siluetas con parallax, y una cámara que se enfoca en el reto y da un tirón al cambiar de mundo. El fondo ya no «salta».
   Tablas 7, 8 y 9. Todo lo ajustable está en CFG. Sprites provisionales: los héroes se ven de lado (faltan los de espalda). */
(function () {
  'use strict';

  const W = 540, H = 960, HOR = 268, PY = 800, Z0 = 18, ZMAX = 84, LW = 150, RW = 258;
  const CFG = { VEL0: 9, VEL_SUBE: 0.25, VEL_MAX: 11.5, VIDAS: 3, INV: 1.8, ALTURA_HEROE: 215, RAMPA: 46, ESPERA: 9, VPLAZA: 3.2, PREG_TABLA: 6, PREG_MUNDO: 3 };
  const TABLAS = [7, 8, 9], PLAT_H = 105;
  const MEM_VISTA = 60, MEM_OCULTA = 28;   // reto de memoria: los números se ven desde 60 m y se apagan a 28 m
  const PALR = { rel: { g: '120,230,255', a: '#e6fbff', b: '#4fc3f7', c: '#14639a' }, serie: { g: '130,255,170', a: '#eaffe9', b: '#4fd98a', c: '#157a45' }, mem: { g: '255,150,225', a: '#ffeaf8', b: '#e463c2', c: '#7a1d66' }, guard: { g: '255,205,110', a: '#fff2cc', b: '#ffb347', c: '#b8521a' } };
  const FUENTE = 'Lilita One,Trebuchet MS,Verdana,sans-serif';
  const R = (a, b) => a + Math.random() * (b - a), RI = (a, b) => Math.floor(R(a, b + 1));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mez = a => { for (let i = a.length - 1; i > 0; i--) { const j = RI(0, i); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  // geometría del sprite torii_lanterns_a.png (371×328): centro de la escalera, corte suelo/alto, borde frontal y punto de apoyo de cada peldaño (de delante hacia atrás)
  const PORT = { w: 371, h: 328, cx: 224, corte: 272, medio: 54, frentes: [323, 315, 303, 289, 276], apoyos: [319.5, 312, 299.5, 286, 274], tope: 270.5 };
  const pz = z => 1 / (1 + z / Z0);
  const yz = z => HOR + (PY - HOR) * pz(z);
  const tactil = () => { try { return matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window; } catch (e) { return false; } };

  // ───────────────────────── farolillos dorados (coleccionables escondidos) ─────────────────────────
  // Cada mundo esconde farolillos que se guardan en el perfil entre partidas: 'c' sobre las nubes del tramo de tabla voladora,
  // 'n' en lo alto de una nube-plataforma, 'm' justo detrás de un muro. Identificador = número de mundo + letra (p. ej. '2m').
  const FAR_SLOTS = [['c'], ['c', 'n'], ['c', 'm'], ['c', 'n'], ['c', 'm'], ['c', 'n']];
  const FAR_TOTAL = FAR_SLOTS.reduce((a, s) => a + s.length, 0);
  const FAR_PISTA = { c: 'entre las nubes del tramo de tabla voladora, en un carril de la orilla', n: 'en lo alto de una nube-plataforma: salta y sube', m: 'justo detrás de un muro: pasa por el hueco y vuelve a un carril bloqueado' };

  // ───────────────────────── imágenes (todas ya existen en el repositorio) ─────────────────────────
  const NA = 'assets/nivel3/arte/';
  const NT = 'assets/nivel3/arte-templo-nocturno/';
  const FAROL_ANIM = []; for (let i = 1; i <= 8; i++) FAROL_ANIM.push(NT + 'animados/animado_farol_piedra_mini_' + i + '.png');   // farol de piedra que late (8 cuadros)
  const esLuz = s => s.indexOf('/lights/') >= 0 || s.indexOf('farol') >= 0;   // decorado que da luz (halo en el suelo y brillo)   // banco de arte nuevo (dic 2026): obstáculos con volumen, decorado, efectos y señales; ver su LEEME.md
  const P = 'assets/environment/props/';
  const ART = {
    bambu: [P + 'nature/bamboo_a.png', P + 'nature/bamboo_b.png', P + 'nature/bamboo_c.png', P + 'nature/bamboo_d.png'],
    sakura: [P + 'nature/sakura_tree_a.png', P + 'nature/sakura_tree_b.png', P + 'nature/sakura_tree_c.png'],
    farolPiedra: [P + 'lights/stone_lantern_a.png', P + 'lights/stone_lantern_b.png', P + 'lights/stone_lantern_c.png', P + 'lights/fire_brazier_c.png'],
    torii: P + 'structures/torii_gate_f.png', portal: P + 'structures/torii_lanterns_a.png',
    barril: P + 'objects/barrel_c.png', caja: P + 'objects/crate_c.png',
    fuego: [NA + 'mundos/lava/roca_lava.png', NA + 'mundos/lava/lights/farol.png', NA + 'mundos/lava/roca_plantas.png', NA + 'mundos/lava/bandera.png'],
    cristal: [P + 'crystals/crystal_blue_d.png', P + 'crystals/crystal_purple_a.png', P + 'crystals/crystal_purple_b.png', P + 'crystals/crystal_purple_c.png'],
    trueno: [P + 'crystals/crystal_spire_c.png', P + 'decor/rock_pillar_e.png', P + 'crystals/crystal_purple_b.png'],
    corazon: 'assets/ui/hud/animados/corazon_latido.png'
  };
  Object.assign(ART, {   // v12 · guardianes de mundo (de frente) y tablones rotos del puente
    guard: [NA + 'guardianes/g0_panda.png', NA + 'guardianes/g1_cerezo.png', NA + 'guardianes/g2_farolillo.png', NA + 'guardianes/g3_dragon.png', NA + 'guardianes/g4_golem.png', NA + 'guardianes/g5_raijin.png'],
  });
  const GNOMBRE = ['Panda del Bambú', 'Espíritu del Cerezo', 'Gran Farolillo', 'Dragón de Lava', 'Golem de Cristal', 'Raijin del Trueno'];
  const UI0 = 'assets/ui/hud/';
  Object.assign(ART, { medallon: UI0 + 'marcos/medallon_marco.png', insignia: UI0 + 'marcos/insignia_nivel.png', barra: UI0 + 'extras/barra_ornamental_azul_dorada.png', moneda: UI0 + 'animados/moneda_girando.png', clon: 'assets/ui/poderes/clone.png',
    esqSI: UI0 + 'pantalla/esquina_roja_sup_izq.png', esqSD: UI0 + 'pantalla/esquina_roja_sup_der.png', esqII: UI0 + 'pantalla/esquina_roja_inf_izq.png', esqID: UI0 + 'pantalla/esquina_roja_inf_der.png',
    retratos: ['sakura', 'antarez'].reduce((a, n) => a.concat(['normal', 'herido', 'radiante'].map(e => UI0 + 'retratos/' + n + '_' + e + '.png')), []) });
  Object.assign(ART, {
    coin: [1, 2, 3, 4].map(i => NA + 'monedas/coin_' + i + '.png'), coinRacha: NA + 'monedas/coin_racha.png', gema: NA + 'monedas/gema.png', shuriken: NA + 'monedas/shuriken.png', bolsa: NA + 'monedas/bolsa.png',
    pu_caja: NA + 'potenciadores/caja.png', pu_cajaAb: NA + 'potenciadores/caja_abierta.png', pu_cofre: NA + 'potenciadores/cofre.png', pu_cofreAb: NA + 'potenciadores/cofre_abierto.png',
    pu_iman: NA + 'potenciadores/iman.png', pu_escudo: NA + 'potenciadores/escudo.png', pu_vida: NA + 'potenciadores/corazon_alas.png', pu_reloj: NA + 'potenciadores/reloj.png',
    ob_barril: NA + 'obstaculos/barril.png', ob_caja: NA + 'obstaculos/caja.png', ob_valla: NA + 'obstaculos/valla.png', ob_roca: NA + 'obstaculos/roca.png', ob_torii: NT + 'obstaculos/obstaculo_torii_cuerda_base.png', ob_puente: NT + 'obstaculos/obstaculo_puente_arco_desde_abajo.png',
    ob_viga: NT + 'obstaculos/obstaculo_viga_colgante_farol.png', ob_tramp: NA + 'obstaculos/trampolin.png', ob_farol: NA + 'obstaculos/farol_roto.png',
    lv_barril: NA + 'mundos/lava/barril.png', lv_caja: NA + 'mundos/lava/caja.png', lv_valla: NA + 'mundos/lava/valla.png', lv_torii: NA + 'mundos/lava/torii.png',
    fx_vel: NA + 'efectos/velocidad.png', fx_polvo: NA + 'efectos/polvo.png', fx_dest: NA + 'efectos/destello.png', fx_burb: NA + 'efectos/burbuja.png', fx_remo: NA + 'efectos/remolino.png',
    farolillo: [NT + 'decorado/decorado_farolillo_volador_a.png', NT + 'decorado/decorado_farolillo_volador_b.png', NT + 'decorado/decorado_farolillo_chispas_a.png', NT + 'decorado/decorado_farolillo_chispas_c.png'],   // farolillos de papel que suben por el cielo (arte del banco)
    hud_patin: NT + 'interfaz/interfaz_icono_patineta.png', marca_aterriza: NT + 'interfaz/interfaz_marca_aterrizaje_flor.png', fx_dash: NT + 'efectos/efecto_flecha_velocidad_dash.png', fx_tabl: NT + 'efectos/efecto_estallido_tablones.png', fx_humo: NT + 'efectos/efecto_humo_petalos.png', fx_onda: NT + 'efectos/efecto_onda_aterrizaje_cristal.png', fx_estr: NA + 'efectos/estrellas.png', fx_iman: NA + 'efectos/iman.png', fx_choque: NA + 'efectos/choque.png',
    zo_run: [1, 2, 3, 4].map(i => NA + 'zorro/run_' + i + '.png'), zo_salto: NA + 'zorro/salto.png', zo_senala: NA + 'zorro/senala.png', zo_celebra: NA + 'zorro/celebra.png', zo_espera: NA + 'zorro/espera.png'
  });
  // Decorado de los costados con el arte propio de los niveles 1 y 2 (mismo estilo que el resto del juego)
  const D1 = 'assets/nivel1/decorado/', D2 = 'assets/nivel2/extras/', DL = NA + 'mundos/lights/';
  Object.assign(ART, {
    bambuN: [D1 + 'bambu_primer_plano.png', D1 + 'bambu_roca.png', D1 + 'bambu_primer_plano.png', D1 + 'bambu_roca.png', D1 + 'estatua_kitsune.png', FAROL_ANIM[0], D1 + 'santuario_jizo.png', NT + 'decorado/decorado_farol_piedra_flores.png', NT + 'decorado/decorado_farol_piedra_flores.png', NT + 'decorado/decorado_estatua_jizo.png'],
    aldeaN: [FAROL_ANIM[0], D1 + 'estandarte_colgante.png', D1 + 'carreta_madera.png', D2 + 'tambor_taiko.png', NT + 'decorado/decorado_farol_piedra_flores.png', D1 + 'pilar_rojo.png', D1 + 'estandarte_emblema.png', FAROL_ANIM[0], NT + 'decorado/decorado_casa_templo_nocturna.png', NT + 'decorado/decorado_pagoda_corta.png', NT + 'decorado/decorado_estandarte_morado_a.png', NT + 'decorado/decorado_pilar_farol_piedra.png'],
    hieloN: [D2 + 'cristales_azules.png', D2 + 'cristales_azules.png', D2 + 'piedra_agrietada.png', D2 + 'cristales_azules.png', D1 + 'santuario_jizo.png', D1 + 'estatua_kitsune.png'],
    truenoN: [D2 + 'tambor_taiko.png', D1 + 'pilar_rojo.png', D1 + 'estandarte_emblema.png', D2 + 'piedra_agrietada.png', NT + 'decorado/decorado_farol_piedra_flores.png', D1 + 'estatua_kitsune.png', D1 + 'pilar_rojo.png', D2 + 'piedra_agrietada.png', NT + 'decorado/decorado_cristal_violeta.png']
  });
  // v11 · parallax: islas flotantes y nubes reales del catálogo de entorno (se precargan con el resto del arte)
  const SKYC = 'assets/environment/sky/clouds/';
  Object.assign(ART, {
    par_islas: [P + 'islands/floating_island_d.png', P + 'islands/floating_island_grass_b.png', P + 'islands/island_small_c.png', P + 'islands/island_waterfall_c.png', P + 'islands/island_waterfall_flowers_c.png'],
    par_nubes: [SKYC + 'cloud_h02.png', SKYC + 'cloud_h03.png', SKYC + 'cloud_h04.png', SKYC + 'cloud_h05.png']
  });
  const cache = {};
  function IMG(src) { let i = cache[src]; if (!i) { i = new Image(); i.src = src; cache[src] = i; } return i; }
  const listo = i => i && i.complete && i.naturalWidth > 0;
  // Carga por etapas: al abrir solo baja lo esencial y el arte del mundo 1; el de los otros 5 mundos (≈ 3 MB) baja en segundo plano mientras juegas
  // (IMG pide la imagen en el acto si hiciera falta antes, así que no cambia nada de lo que se ve).
  const GRUPO_MUNDO = [['bambu', 'bambuN'], ['sakura'], ['farolPiedra', 'aldeaN'], ['fuego', 'lv_barril', 'lv_caja', 'lv_valla', 'lv_torii'], ['cristal', 'hieloN'], ['trueno', 'truenoN']];
  function cargarMundo(i) { (GRUPO_MUNDO[i] || []).forEach(k => [].concat(ART[k] || []).forEach(IMG)); const t = TEMAS[i]; if (t) { IMG(BG + t.bg + '.png'); if (t.pano) IMG(t.pano); } }
  function precargar() {
    const aparte = new Set(); GRUPO_MUNDO.forEach((g, i) => { if (i > 0) g.forEach(k => aparte.add(k)); });
    const tardios = ['fx_dash', 'fx_tabl', 'fx_onda', 'fx_humo', 'fx_iman', 'fx_remo', 'fx_burb', 'fx_estr', 'hud_patin', 'marca_aterriza'];   // efectos y avisos que no se ven en el primer segundo
    Object.keys(ART).forEach(k => { if (!aparte.has(k) && tardios.indexOf(k) < 0) [].concat(ART[k]).forEach(IMG); });
    setTimeout(() => tardios.forEach(k => [].concat(ART[k] || []).forEach(IMG)), 2500);
    cargarMundo(0);
    for (let i = 1; i < GRUPO_MUNDO.length; i++) setTimeout(() => cargarMundo(i), 4000 + 2500 * (i - 1));
  }
  const BG = 'assets/environment/backgrounds/themes/';

  // ───────────────────────── temas por tabla ─────────────────────────
  const TEMAS = [
    { nombre: 'Bosque de Bambú', cielo: ['#120a2e', '#3b2a6d'], pasto: ['#0b2a2a', '#12413b'], c1: '#3d3560', c2: '#463e6c', borde: '#7fe3c4', niebla: '#4b5a9c', deco: 'bambu', amb: 0, bg: 'montanas_jungle', dh: [300, 420] },
    { nombre: 'Jardín de Sakura', cielo: ['#2a0c3a', '#8a3d7a'], pasto: ['#35193d', '#5a2a5c'], c1: '#5a3a63', c2: '#664270', borde: '#ffb3d9', niebla: '#b9609f', deco: 'sakura', amb: 1, bg: 'montanas_water', dh: [300, 420] },
    { nombre: 'Aldea de Farolillos', cielo: ['#0a0a2a', '#1d2a6b'], pasto: ['#10142e', '#1a2550'], c1: '#2f3558', c2: '#38406a', borde: '#ffd27a', niebla: '#33458a', deco: 'farolPiedra', amb: 0, bg: 'montanas_night', dh: [190, 250] },
    { nombre: 'Camino de Fuego', cielo: ['#2a0a0a', '#a8431f'], pasto: ['#2d1410', '#4d2316'], c1: '#5b3a32', c2: '#684239', borde: '#ffc36b', niebla: '#d9692f', deco: 'fuego', amb: 2, bg: 'montanas_lava', dh: [190, 250] },
    { nombre: 'Cristales de Hielo', cielo: ['#0b1740', '#2f7fbf'], pasto: ['#0d2a4a', '#16507a'], c1: '#3e5f88', c2: '#486c98', borde: '#9ee8ff', niebla: '#6fb4e6', deco: 'cristal', amb: 0, bg: 'montanas_ice', dh: [200, 300] },
    { nombre: 'Cumbres del Trueno', cielo: ['#0e0a22', '#4a3a7a'], pasto: ['#1a1230', '#2f2150'], c1: '#4a3f6e', c2: '#554a7c', borde: '#ffe27a', niebla: '#6b5aa8', deco: 'trueno', amb: 2, bg: 'montanas_storm', dh: [200, 300] }
  ];
  const hexA = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const rgb = (c, a) => a == null ? 'rgb(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ')' : 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + a + ')';
  TEMAS.forEach(t => { t.rc1 = hexA(t.c1); t.rc2 = hexA(t.c2); t.rb = hexA(t.borde); t.rn = hexA(t.niebla); });
  TEMAS[1].pano = NA + 'mundos/pano_sakura_loop.jpg'; TEMAS[3].pano = NA + 'mundos/pano_lava_loop.jpg'; TEMAS[0].pano = NA + 'mundos/pano_bambu_loop.jpg'; TEMAS[2].pano = NA + 'mundos/pano_aldea_loop.jpg'; TEMAS[4].pano = NA + 'mundos/pano_hielo_loop.jpg'; TEMAS[5].pano = NA + 'mundos/pano_trueno_loop.jpg'; // fondos completos (reemplazan la franja de montañas)
  /** @type {[number, string, number[]][]} */
  const DECO_N = [[0, 'bambuN', [230, 340]], [2, 'aldeaN', [200, 280]], [4, 'hieloN', [190, 270]], [5, 'truenoN', [200, 290]]];
  DECO_N.forEach(c => { TEMAS[c[0]].deco = c[1]; TEMAS[c[0]].dh = c[2]; });

  // ───────────────────────── sonido (sencillo, se puede silenciar) ─────────────────────────
  let AC = null, mudo = false;
  function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = false; } } return AC || null; }
  function tono(f, d, tipo, vol, ini) {
    if (mudo) return; const a = ac(); if (!a) return;
    try { const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + (ini || 0); o.type = tipo || 'sine'; o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.12, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + d + 0.05); } catch (e) {}
  }
  const ESC = [523, 587, 659, 784, 880, 1047, 1175, 1319];
  const sfx = {
    bien(r) { tono(ESC[Math.min(ESC.length - 1, r)], 0.22, 'triangle', 0.14); tono(ESC[Math.min(ESC.length - 1, r)] * 1.5, 0.2, 'sine', 0.06, 0.06); },
    casi() { tono(262, 0.25, 'triangle', 0.1); tono(220, 0.3, 'triangle', 0.08, 0.1); },
    golpe() { tono(140, 0.25, 'sawtooth', 0.12); tono(90, 0.3, 'square', 0.08, 0.05); },
    salto() { tono(380, 0.16, 'sine', 0.08); tono(560, 0.14, 'sine', 0.06, 0.07); },
    aterriza(f) { tono(95, 0.14, 'triangle', 0.05 + 0.05 * f); tono(60, 0.18, 'sine', 0.05 * f, 0.02); },
    desliza() { tono(300, 0.18, 'sawtooth', 0.04); },
    moneda(r) { tono(988 + (r % 6) * 90, 0.09, 'triangle', 0.07); },
    plaza() { tono(660, 0.25, 'sine', 0.08); tono(880, 0.3, 'sine', 0.06, 0.1); },
    portal() { [523, 659, 784, 1047].forEach((f, i) => tono(f, 0.3, 'triangle', 0.12, i * 0.09)); },
    gana() { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tono(f, 0.4, 'triangle', 0.13, i * 0.12)); },
    poder() { [392, 523, 659, 784, 1047].forEach((f, i) => tono(f, 0.22, 'square', 0.06, i * 0.05)); },
    viento() { tono(180, 0.5, 'sawtooth', 0.035); tono(240, 0.5, 'sawtooth', 0.025, 0.1); },
    alerta() { tono(880, 0.12, 'square', 0.04); tono(660, 0.14, 'square', 0.04, 0.14); },
    jefe() { tono(110, 0.5, 'sawtooth', 0.11); tono(82, 0.7, 'square', 0.08, 0.1); },
    farAviso() { [1319, 1760, 2093].forEach((f, i) => tono(f, 0.25, 'sine', 0.05, i * 0.09)); },
    golpeJefe() { [784, 659, 523, 392].forEach((f, i) => tono(f, 0.18, 'sawtooth', 0.09, i * 0.06)); }
  };

  // ───────────────────────── preguntas ─────────────────────────
  function distractores(c, T, n) {
    const cand = [c + T, c - T, c + 1, c - 1, c + 2, c - 2, c + 10, c - 10, (T + 1) * n, (T - 1) * n, T * (n + 1), T * (n - 1)];
    if (c > 9) cand.push(+String(c).split('').reverse().join(''));
    const out = [];
    mez(cand).forEach(v => { if (out.length < 2 && v > 0 && v !== c && out.indexOf(v) < 0) out.push(v); });
    while (out.length < 2) { const v = c + RI(-12, 12); if (v > 0 && v !== c && out.indexOf(v) < 0) out.push(v); }
    return out;
  }
  function textoCadena(T, n) {
    if (n <= 2 || Math.random() < 0.35) return T + ' × ' + n + ' = ?';
    const ini = Math.max(1, n - 3), s = []; for (let k = ini; k < n; k++) s.push(T * k);
    return s.join(' · ') + ' · ?';
  }

  // preguntas del nivel: 6 por tabla, de fácil a difícil, con 3 formatos (sin tiempo límite)
  // las multiplicaciones que al niño le cuestan salen con más probabilidad (pesos 1 + 3·fallos del nivel 3 + 1.5·fallos del nivel 2),
  // siempre ordenadas de fácil a difícil dentro de cada tabla; si no hay historial, es al azar como antes
  // largo del nivel: nivel3.html?n=4 (de 3 a 9 preguntas por tabla; por defecto 6)
  function construir(m3, m2) {
    const np = +(new URLSearchParams(location.search).get('n')); if (np >= 3 && np <= 9) CFG.PREG_TABLA = np;
    const out = [], tipos = ['mult', 'mult', 'sigue', 'mult', 'multiplo', 'sigue'];
    TABLAS.forEach(T => {
      const pool = [2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => ({ n, w: 1 + 3 * ((m3 && m3[T + 'x' + n]) || 0) + 1.5 * ((m2 && m2[T + 'x' + n]) || 0) })), ns = [];
      for (let k = 0; k < CFG.PREG_TABLA && pool.length; k++) { let r = Math.random() * pool.reduce((a, x) => a + x.w, 0), idx = 0; while (idx < pool.length - 1 && (r -= pool[idx].w) > 0) idx++; ns.push(pool.splice(idx, 1)[0].n); }
      ns.sort((a, b) => a - b).forEach((n, i) => out.push({ T, n, tipo: tipos[i % tipos.length], inv: Math.random() < 0.4 }));
    });
    return out;
  }
  function textoPregunta(q) {
    const T = q.T, n = q.n;
    if (q.tipo === 'sigue') return T * (n - 3) + ' · ' + T * (n - 2) + ' · ' + T * (n - 1) + ' · ?';
    if (q.tipo === 'multiplo') return '¿Cuál es múltiplo de ' + T + '?';
    return '¿Cuánto es ' + (q.inv ? n + ' × ' + T : T + ' × ' + n) + '?';
  }
  function secuencia(T, n) { const a = []; for (let k = Math.max(1, n - 4); k <= n; k++) a.push(T * k); return a.join(' · '); }
  function distMult(c, T) { const o = []; mez([c + 1, c - 1, c + 2, c - 2, c + 3, c - 3, c + 4, c - 4]).forEach(v => { if (o.length < 2 && v > 0 && v % T !== 0 && o.indexOf(v) < 0) o.push(v); }); return o; }

  // ───────────────────────── juego ─────────────────────────
  function iniciar(o) {
    o = o || {};
    precargar();
    let m3 = Object.assign({}, (o.perfil && o.perfil.nivel3 && o.perfil.nivel3.fallos) || {}); const m2 = (o.perfil && o.perfil.nivel2 && o.perfil.nivel2.fallos) || {};
    let PREGS = construir(m3, m2);
    // voz opcional: nivel3.html?voz=1 (o tecla V). Lee la pregunta al llegar a la plaza.
    let voz = /[?&]voz=1/.test(location.search || '');
    function textoVoz(r) { const T = r.T, n = r.n; return r.tipo === 'sigue' ? 'Qué número sigue. ' + [T * (n - 3), T * (n - 2), T * (n - 1)].join(', ') : r.tipo === 'multiplo' ? 'Cuál es múltiplo de ' + T : 'Cuánto es ' + (r.q0.inv ? n + ' por ' + T : T + ' por ' + n); }
    function hablar(r) { try { if (!voz || !window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(textoVoz(r)); u.lang = 'es-CO'; u.rate = 0.9; speechSynthesis.speak(u); } catch (e) { } }
    const marco = document.getElementById('marco'), cv = document.getElementById('cv'), ctx = cv.getContext('2d');
    const heroe = o.heroe === 'kage' ? 'kage' : 'sakura';
    const HM = heroe === 'kage' ? window.ANTAREZ_MANIFEST : window.SAKURA_EVE_MANIFEST;
    const fr = n => (HM && HM.animations && HM.animations[n] && HM.animations[n].frames) || [];
    if (HM) ['run', 'jump', 'slide', 'hurt', 'win'].forEach(n => fr(n).forEach(f => IMG(HM.base + (HM.rutaJuego ? HM.rutaJuego(f.file) : f.file))));
    // Sakura se dibuja DE ESPALDA (cuadros nuevos); Kage conserva los cuadros de lado hasta tener los suyos
    const HB = (heroe === 'sakura' && window.NIVEL3_SAKURA_ESPALDA) || null;
    const fb = n => (HB && HB.animations[n] && HB.animations[n].frames) || [];
    FAROL_ANIM.forEach(f => IMG(f)); ART.farolillo.forEach(f => IMG(f));
    if (HB) {   // héroe: correr, saltar y cambio de carril al abrir; patineta, deslizarse, tropiezo y festejo (≈ 1,5 MB) 2,5 s después (IMG los pide en el acto si hicieran falta antes)
      const ya = ['run', 'run_b', 'jump', 'carril'];
      Object.keys(HB.animations).forEach(n => { if (ya.indexOf(n) >= 0) fb(n).forEach(f => IMG(HB.base + f.file)); });
      setTimeout(() => Object.keys(HB.animations).forEach(n => { if (ya.indexOf(n) < 0) fb(n).forEach(f => IMG(HB.base + f.file)); }), 2500);
    }
    const kHeroe = HB ? CFG.ALTURA_HEROE / HB.refH : (fr('run')[0] ? CFG.ALTURA_HEROE / fr('run')[0].h : 1);

    let S = null, raf = 0, ultimo = 0, vivo = true;
    // farolillos dorados ya encontrados (persisten entre partidas: en el perfil, o en este navegador si no hay perfil)
    function farCargar() {
      try {
        if (o.perfil && window.Perfiles) { const pf = Perfiles.obtener(o.perfil.id); return ((pf && pf.nivel3 && pf.nivel3.farolillos) || []).slice(); }
        const gs = localStorage.getItem('n3_farolillos'); return gs ? JSON.parse(gs) : [];
      } catch (e) { return []; }
    }
    function farGuardar(id) {
      try {
        if (o.perfil && window.Perfiles) { Perfiles.actualizar(o.perfil.id, pf => { pf.nivel3 = pf.nivel3 || {}; const a = pf.nivel3.farolillos || []; if (a.indexOf(id) < 0) a.push(id); pf.nivel3.farolillos = a; }); }
        else localStorage.setItem('n3_farolillos', JSON.stringify(FAR));
      } catch (e) { }
    }
    let FAR = farCargar();
    const ov = document.createElement('div'); ov.id = 'ov'; marco.appendChild(ov);
    const bPausa = document.createElement('button'); bPausa.id = 'bPausa'; bPausa.type = 'button'; bPausa.textContent = ''; marco.appendChild(bPausa);
    const bMudo = document.createElement('button'); bMudo.id = 'bMudo'; bMudo.type = 'button'; mudo = !!(window.NJAudio && NJAudio.silenciado()); bMudo.textContent = mudo ? '🔇' : '🔊'; marco.appendChild(bMudo);   // arranca como lo dejó el jugador (silencio global)

    // ── ajuste de pantalla: columna 9:16 centrada (PC) o pantalla completa en vertical (celular) ──
    let q = 1, esc = 1;
    function ajustar() {
      const iw = window.innerWidth, ih = window.innerHeight;
      esc = Math.min(iw / W, ih / H);
      marco.style.width = Math.floor(W * esc) + 'px'; marco.style.height = Math.floor(H * esc) + 'px';
      marco.style.setProperty('--u', esc + 'px');
      q = clamp(esc * Math.min(window.devicePixelRatio || 1, 2), 0.6, 2.2);
      cv.width = Math.round(W * q); cv.height = Math.round(H * q);
      cv.style.width = '100%'; cv.style.height = '100%';
    }
    // El aviso "GIRA TU TELÉFONO" ya no atrapa al jugador: se quita solo al girar, ofrece girar automáticamente (NinjaOrient bloquea la
    // orientación aunque el teléfono tenga el bloqueo de rotación activado) y deja "Jugar así" (columna centrada) como salida.
    let jugarAsi = false;
    function vigilarGiro() {
      const mal = !jugarAsi && tactil() && innerWidth > innerHeight && innerHeight < 640;
      const g = document.getElementById('girar'); if (g) g.classList.toggle('on', mal);
      try { if (mal && S && S.corriendo && !S.pausa) pausar(true); } catch (e) { }
      return mal;
    }
    const refrescarGiro = () => { ajustar(); vigilarGiro(); };
    window.addEventListener('resize', refrescarGiro);
    window.addEventListener('orientationchange', () => setTimeout(refrescarGiro, 250));
    document.addEventListener('ninja-orient', refrescarGiro);
    ajustar(); vigilarGiro();
    (() => {
      const bA = document.getElementById('girarAuto'), bS = document.getElementById('girarAsi'), ios = document.getElementById('girarIos');
      if (bA) bA.onclick = () => { if (window.NinjaOrient) NinjaOrient.forzar('portrait'); };
      if (bS) bS.onclick = () => { jugarAsi = true; refrescarGiro(); };
      if (ios && window.NinjaOrient && NinjaOrient.iOS) { ios.style.display = 'block'; if (bA) bA.style.display = 'none'; }   // iOS no deja forzar la orientación
      if (window.NinjaOrient) NinjaOrient.querer('portrait');
    })();

    function intentarPantallaCompleta() {
      if (!tactil()) return;
      if (window.NinjaOrient) { NinjaOrient.forzar('portrait'); return; }
      const el = document.documentElement, rf = el.requestFullscreen || el.webkitRequestFullscreen;
      const lock = () => { try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('portrait').catch(() => {}); } catch (e) {} };
      try { if (rf && !document.fullscreenElement) { const p = rf.call(el, { navigationUI: 'hide' }); if (p && p.then) p.then(lock).catch(lock); else lock(); } else lock(); } catch (e) { lock(); }
    }

    // ───────────────────────── estado ─────────────────────────
    function nuevo() {
      return { dist: 0, v: CFG.VEL0, px: 1, tl: 1, jh: 0, jv: 0, jt: 0, slide: 0, inv: 0, hurt: 0, vidas: CFG.VIDAS, items: [], deco: [], filas: [], parts: [], fx: [], toasts: [],
        racha: 0, mejorRacha: 0, puntos: 0, aciertos: 0, errores: 0, golpes: 0, fallosSeg: 0, cazadas: 0, cazaOk: 0, repasos: [], fallos: {}, hudE: 0, cadena: [], monedas: 0, mundo: 0, qpas: 0, zp: 0, cortes: [{ d: 0, m: 0 }],
        plaza: false, espera: false, listo: false, filaAct: null, alegre: 0, alegreT: 0, pista: null, pistaHold: 0, iman: 0, escudo: 0, vuelo: 0, vueloD: 0, mAc: 0, mFa: 0, tutor: false, malSeg: 0,
        sp: { nextD: 30, qi: 0, tr: 0, mundo: 0, patM: false, cieloM: false, ultLane: -1, decoD: 8, evI: RI(0, 3), jr: 0, ultP: '', ultR: '', jUsadas: [] }, skate: 0, tiempo: 0, dash: 0, base: 0, sobre: null, combo: 0, comboT: 0, mult: 1, multMax: 1, multPulso: 0, invCtrl: false, viento: null, vientoT: 1.4, vientoAv: false, oscuro: 0, jefeHp: 3, jefeVis: false, jefeX: 1, jefeFlash: 0, jefeDerr: -1, nPod: 0, filaPod: null, hist: [], tAnim: 0, shake: 0, flash: 0, banner: null, amb: [], rings: [], polvo: [], lineas: [], temaF: 0, polvoT: 0, flashB: 0,
        retoOk: 0, retoTot: 0, foco: 0, warp: 0, filaReto: null,
        corriendo: false, pausa: false, fin: false, cae: 0, t: 0, farNuevos: [], farPuesto: {} };
    }

    // ───────────────────────── generador: carrera libre + plaza de pregunta ─────────────────────────
    function nuevaLane(s) { let l; do { l = RI(0, 2); } while (l === s.sp.ultLane && Math.random() < 0.7); s.sp.ultLane = l; return l; }
    function moneda(d, lane, h, tipo) { S.items.push({ k: 'coin', d, lane, h: h || 0, tomada: false, tipo }); }
    const SKB = { n: ['barril', 'caja', 'valla', 'roca', 'farol'], l: ['l_barril', 'l_caja', 'l_valla'] }, SKA = { n: ['torii', 'viga', 'puerta'], l: ['l_torii', 'puerta'] };
    function obs(d, lane, tipo) { const set = (tipo === 'bajo' ? SKB : SKA)[S.sp.mundo === 3 ? 'l' : 'n']; S.items.push({ k: 'obs', tipo, d, lane, skin: set[RI(0, set.length - 1)], roto: false }); }
    function filaPregunta(q, repaso) {
      const T = q.T, n = q.n, c = T * n, d = S.sp.nextD, cl = nuevaLane(S), vals = q.tipo === 'multiplo' ? distMult(c, T) : distractores(c, T, n);
      const row = { d, tipo: q.tipo, T, n, c, q0: q, res: false, hint: !!repaso, repaso: !!repaso, pasada: false, plaza: true, q: textoPregunta(q) };
      [0, 1, 2].forEach(l => S.items.push({ k: 'orb', d, lane: l, val: l === cl ? c : vals.pop(), ok: l === cl, row, tomado: false }));
      S.filas.push(row); return row;
    }
    // un tramo de carrera libre: monedas en líneas, arcos y zigzag, con obstáculos que dan monedas si los esquivas
    // v10: portales de poder, patrones libres con nubes-plataforma, muros, shurikens y vigas, eventos por tramo y jefe final
    function filaPoder(d) {
      const T = (PREGS[Math.min(PREGS.length - 1, S.sp.qi)] || PREGS[0]).T, n = RI(3, 9), c = T * n, vals = distractores(c, T, n), cl = nuevaLane(S);
      const row = { d, T, n, c, res: false, poder: true, plaza: false, q: T + ' × ' + n + ' = ?' };
      S.items.push({ k: 'portal', d: d - 8, final: false, arco: true, poder: true, txt: '⚡ ¡PODER!', pasado: false });
      [0, 1, 2].forEach(l => S.items.push({ k: 'orb', d, lane: l, val: l === cl ? c : vals.pop(), ok: l === cl, row, tomado: false }));
    }
    // ───────────────────────── v12 · RETOS SIN PARAR: se resuelven CORRIENDO (la pista no se detiene) ─────────────────────────
    //  ⚡ relámpago: ¿qué operación da 56? · 🔗 cadena: 7 · 14 · 21 · ? en 4 puertas seguidas · 🧠 memoria: los números se apagan y hay que recordar el carril
    //  Equivocarse NO quita corazones: rompe la racha y la multiplicación vuelve más adelante como pregunta de plaza (repaso).
    const opTxt = (T, n) => (Math.random() < 0.5 ? T + ' × ' + n : n + ' × ' + T);
    function nPond(T, lo, hi) {   // las que más le cuestan al niño salen con más probabilidad
      const w = []; let tot = 0;
      for (let n = lo; n <= hi; n++) { const k = T + 'x' + n, x = 1 + 3 * (((m3 && m3[k]) || 0) + ((S.fallos && S.fallos[k]) || 0)) + 1.5 * ((m2 && m2[k]) || 0); w.push([n, x]); tot += x; }
      let r = Math.random() * tot; for (const a of w) { r -= a[1]; if (r <= 0) return a[0]; } return hi;
    }
    function distOp(T, n) {   // dos operaciones parecidas que NO dan T × n
      const c = T * n, out = [], vistos = [c];
      mez([[T, n + 1], [T, n - 1], [T + 1, n], [T - 1, n], [T, n + 2], [T - 1, n + 1], [T + 1, n - 1], [n, T + 1]]).forEach(p => { const v = p[0] * p[1]; if (out.length < 2 && p[0] >= 2 && p[1] >= 2 && p[0] <= 10 && p[1] <= 10 && vistos.indexOf(v) < 0) { vistos.push(v); out.push(p); } });
      while (out.length < 2) { const a = RI(3, 9), b = RI(3, 9), v = a * b; if (vistos.indexOf(v) < 0) { vistos.push(v); out.push([a, b]); } }
      return out;
    }
    const tablaActual = () => (PREGS[Math.min(PREGS.length - 1, S.sp.qi)] || PREGS[0]).T;
    function arcoReto(d, tipo, txt, q) { S.items.push({ k: 'portal', d, final: false, arco: true, reto: tipo, txt, pasado: false, q: q || '' }); }
    function retoRel(s) {
      const T = tablaActual(), n = nPond(T, 3, 9), c = T * n, cl = nuevaLane(S), ds = distOp(T, n);
      const row = { d: s + 30, T, n, c, q0: { T, n, tipo: 'mult', inv: false }, res: false, reto: 'rel', plaza: false, q: '⚡ ¿Qué operación da ' + c + '?' };
      arcoReto(s, 'rel', '⚡ ¡RELÁMPAGO!', '');
      [0, 1, 2].forEach(l => { const p = ds.length ? ds.pop() : [T, n]; S.items.push({ k: 'orb', d: row.d, lane: l, val: l === cl ? opTxt(T, n) : p[0] + ' × ' + p[1], ok: l === cl, row, tomado: false }); });
      for (let i = 0; i < 4; i++) moneda(s + 38 + i * 2, i % 3, 0);
      return 46;
    }
    function retoSerie(s) {
      const T = tablaActual(), a = RI(4, 7), cad = { ok: 0, tot: 4, res: [] };
      arcoReto(s, 'serie', '🔗 ¡CADENA!', '');
      for (let k = 0; k < 4; k++) {
        const n = a + k, c = T * n, cl = nuevaLane(S), vals = distractores(c, T, n), dd = s + 28 + k * 11, t = [];
        for (let j = Math.max(1, n - 3); j < n; j++) t.push(T * j);
        const row = { d: dd, T, n, c, q0: { T, n, tipo: 'sigue', inv: false }, res: false, reto: 'serie', cad, idx: k, plaza: false, q: '🔗 ' + t.join(' · ') + ' · ?' };
        [0, 1, 2].forEach(l => S.items.push({ k: 'orb', d: dd, lane: l, val: l === cl ? c : vals.pop(), ok: l === cl, row, tomado: false }));
      }
      return 28 + 33 + 12;
    }
    function retoMem(s) {
      const T = tablaActual(), n = nPond(T, 3, 9), c = T * n, cl = nuevaLane(S), vals = distMult(c, T);
      const row = { d: s + 40, T, n, c, q0: { T, n, tipo: 'multiplo', inv: false }, res: false, reto: 'mem', plaza: false, q: '🧠' };
      arcoReto(s, 'mem', '🧠 ¡MEMORIZA!', '');
      [0, 1, 2].forEach(l => S.items.push({ k: 'orb', d: row.d, lane: l, val: l === cl ? c : vals.pop(), ok: l === cl, row, tomado: false }));
      for (let i = 0; i < 8; i++) moneda(s + 8 + i * 3.5, RI(0, 2), 0);   // monedas al azar mientras memoriza (no delatan nada)
      return 40 + 12;
    }
    // ⚔️ Guardián del mundo: 3 puertas seguidas «T × n = ?» sin parar; cada acierto le quita un punto de vida. Con 2 de 3 se rinde y da premio.
    function guardian(s, m) {
      const qi = Math.min(PREGS.length - 1, Math.max(0, S.sp.qi - 1)), T = PREGS[qi].T, g = { k: 'guardian', d: s + 74, m, hit: -9, burla: -9, hp: 3, estado: 0, t1: 0 }, cad = { ok: 0, tot: 3, res: [] }, usados = [];
      arcoReto(s, 'guard', '⚔️ ¡GUARDIÁN!', '');
      for (let k = 0; k < 3; k++) {
        let n; do { n = nPond(T, 4, 9); } while (usados.indexOf(n) >= 0 && usados.length < 5); usados.push(n);
        const c = T * n, cl = nuevaLane(S), vals = distractores(c, T, n), dd = s + 30 + k * 13;
        const row = { d: dd, T, n, c, q0: { T, n, tipo: 'mult', inv: false }, res: false, reto: 'guard', cad, idx: k, g, plaza: false, q: '⚔️ ' + T + ' × ' + n + ' = ?' };
        [0, 1, 2].forEach(l => S.items.push({ k: 'orb', d: dd, lane: l, val: l === cl ? c : vals.pop(), ok: l === cl, row, tomado: false }));
      }
      S.items.push(g); return 74 + 16;
    }
    function ponReto(s) {
      const M = S.sp.mundo, op = M === 0 ? ['rel'] : M === 1 ? ['rel', 'serie'] : ['rel', 'serie', 'mem'];
      let k = op[RI(0, op.length - 1)]; if (k === S.sp.ultR && op.length > 1) k = op[(op.indexOf(k) + 1) % op.length]; S.sp.ultR = k;
      return (k === 'serie' ? retoSerie : k === 'mem' ? retoMem : retoRel)(s);
    }
    function patronLibre(d, lane, suave, calma, M, ev) {
      /** @type {[string, number][]} */
      const A = [['linea', 14], ['arco', 12], ['zig', 10]];
      if (!suave) A.push(['tramp', 8]);
      if (!calma) A.push(['bajo', 10], ['alto', 8]);
      if (!suave && ev !== 'oscuro') A.push(['nube', 13]);
      if (!calma && M >= 1) A.push(['muro', 9], ['shu', 8], ['hueco', 11]);
      if (!calma && M >= 2) A.push(['viga', 8]);
      let tot = 0; A.forEach(a => { if (a[0] === S.sp.ultP) a[1] = +a[1] * 0.25; tot += +a[1]; });
      let r = Math.random() * tot, k = A[0][0]; for (const a of A) { r -= +a[1]; if (r <= 0) { k = a[0]; break; } }
      S.sp.ultP = k;
      switch (k) {
        case 'arco': { const H = [0, 60, 105, 130, 105, 60, 0]; for (let i = 0; i < 7; i++) moneda(d + i * 2.4, lane, H[i], i === 3 ? 'racha' : undefined); return 18; }
        case 'zig': { const Z = [0, 1, 2, 1, 0, 1, 2]; for (let i = 0; i < 7; i++) moneda(d + i * 3, Z[i], 0, i === 3 ? 'shuriken' : undefined); return 22; }
        case 'tramp': { S.items.push({ k: 'tramp', d, lane, tomado: false }); const Ht = [172, 284, 334, 324, 253, 122]; for (let i = 0; i < 6; i++) moneda(d + 1.5 * (i + 1), lane, Ht[i]); return 18; }
        case 'bajo': { obs(d + 7, lane, 'bajo'); const H = [0, 70, 120, 140, 120, 70, 0]; for (let i = 0; i < 7; i++) moneda(d + 2 + i * 1.6, lane, H[i]); return 20; }
        case 'alto': { obs(d + 6, lane, 'alto'); for (let i = 0; i < 5; i++) moneda(d + 2 + i * 2.4, lane, 0); return 18; }
        case 'nube': {   // plataforma de nube: salta, aterriza y corre por un tercer nivel lleno de monedas y bonos
          const L = 16; S.items.push({ k: 'plat', d: d + 6, hasta: d + 6 + L, lane });
          [0, 40, 80, 105, 122].forEach((h, i) => moneda(d + 1 + i * 1.3, lane, h));
          for (let i = 0; i < 7; i++) moneda(d + 8 + i * 1.9, lane, PLAT_H + 22);
          if (Math.random() < 0.6) S.items.push({ k: 'caja', d: d + 17, lane, tomado: false, h: PLAT_H + 6 });
          return L + 10;
        }
        case 'muro': { [0, 1, 2].forEach(l => { if (l !== lane) S.items.push({ k: 'obs', tipo: 'muro', d: d + 8, lane: l, roto: false }); }); for (let i = 0; i < 6; i++) moneda(d + 2 + i * 1.8, lane, 0); return 20; }
        case 'shu': { const izq = Math.random() < 0.5, l2 = RI(0, 2); S.items.push({ k: 'shu', d: d + 8, x: izq ? -0.35 : 2.35, dir: izq ? 1 : -1, act: false, roto: false, rot: 0 }); for (let i = 0; i < 5; i++) moneda(d + 12 + i * 2.2, l2, 0); return 22; }
        case 'hueco': {   // v12 · puente roto: hay que SALTAR (en los mundos avanzados hay dos huecos y un solo carril libre)
          S.items.push({ k: 'obs', tipo: 'hueco', d: d + 8, lane, roto: false });
          if (M >= 3) { const l2 = (lane + 1 + RI(0, 1)) % 3; S.items.push({ k: 'obs', tipo: 'hueco', d: d + 8, lane: l2, roto: false }); }
          const Hh = [0, 62, 108, 62, 0]; for (let i = 0; i < 5; i++) moneda(d + 5.6 + i * 1.1, lane, Hh[i]);
          return 20;
        }
        case 'viga': { S.items.push({ k: 'viga', d: d + 8, lane, roto: false, cayo: false, suelo: false }); const l2 = (lane + 1 + RI(0, 1)) % 3; for (let i = 0; i < 6; i++) moneda(d + 2 + i * 2, l2, 0); return 20; }
        default: for (let i = 0; i < 6; i++) moneda(d + i * 2.6, lane, 0); return 18;
      }
    }
    // ¿falta por colocar el farolillo `k` de este mundo? (no lo tiene ya el jugador ni se puso en esta partida)
    function farFalta(k) { const M = S.sp.mundo, id = M + k; return FAR_SLOTS[M] && FAR_SLOTS[M].indexOf(k) >= 0 && FAR.indexOf(id) < 0 && !S.farPuesto[id] ? id : null; }
    // escondites al final de un tramo normal: una nube-plataforma con el farolillo arriba, o un farolillo justo detrás de un muro
    function escondite(d, tipo, ev) {
      if (tipo !== 'normal' || ev === 'oscuro') return d;
      const k = farFalta('n') ? 'n' : farFalta('m') ? 'm' : null; if (!k) return d;
      const id = farFalta(k), lane = nuevaLane(S); S.farPuesto[id] = true; d += 4;
      if (k === 'n') {
        const L = 16; S.items.push({ k: 'plat', d: d + 6, hasta: d + 6 + L, lane });
        [0, 40, 80, 105, 122].forEach((h, i) => moneda(d + 1 + i * 1.3, lane, h));
        for (let i = 0; i < 5; i++) moneda(d + 8 + i * 1.9, lane, PLAT_H + 22);
        S.items.push({ k: 'far', id, d: d + 6 + L - 2.5, lane, h: PLAT_H + 40, tomado: false });
        return d + L + 10;
      }
      const lw = lane === 1 ? (Math.random() < 0.5 ? 0 : 2) : 1;   // el farolillo queda detrás de uno de los dos muros
      [0, 1, 2].forEach(l => { if (l !== lane) S.items.push({ k: 'obs', tipo: 'muro', d: d + 8, lane: l, roto: false }); });
      for (let i = 0; i < 6; i++) moneda(d + 2 + i * 1.8, lane, 0);
      S.items.push({ k: 'far', id, d: d + 8 + 4.2, lane: lw === lane ? (lane + 1) % 3 : lw, h: 0, tomado: false });
      return d + 20;
    }
    function patrones(d0, len, tipo, ev, poder) {
      if (tipo === 'cielo') {
        S.items.push({ k: 'nube', d: d0 + 4, hasta: d0 + len - 4, pasado: false });
        { const id = farFalta('c'); if (id) { S.farPuesto[id] = true; S.items.push({ k: 'far', id, d: d0 + len * 0.62, lane: RI(0, 1) * 2, h: 150, tomado: false }); } }
        for (let i = 0; i < 40; i++) { const dd = d0 + 12 + i * 2.2; if (dd > d0 + len - 6) break; moneda(dd, Math.round(1 + Math.sin(i * 0.5)), 120 + (i % 3) * 14, i === 12 ? 'gema' : undefined); if (i % 4 === 0) { moneda(dd, 0, 135); moneda(dd, 2, 135); } }
        return d0 + len;
      }
      let d = d0 + 6; const suave = tipo === 'suave', pat = tipo === 'pat', calma = suave || ev === 'inv' || ev === 'oscuro' || ev === 'lluvia', M = S.sp.mundo;
      if (!pat && S.vidas < CFG.VIDAS && Math.random() < 0.45) S.items.push({ k: 'vida', d: d0 + 12, lane: RI(0, 2), tomado: false });
      if (ev === 'viento') S.items.push({ k: 'zona', tipo: 'viento', d: d0 + 8, hasta: d0 + len - 4, dir: Math.random() < 0.5 ? -1 : 1 });
      if (ev === 'inv') S.items.push({ k: 'zona', tipo: 'inv', d: d0 + 8, hasta: d0 + len - 6 });
      if (ev === 'oscuro') S.items.push({ k: 'zona', tipo: 'oscuro', d: d0 + 5, hasta: d0 + len - 4 });
      if (ev === 'lluvia') { const lo = nuevaLane(S); S.items.push({ k: 'oro', d: d0 + 10, hasta: d0 + len - 6, lane: lo }); for (let dd = d0 + 12; dd < d0 + len - 8; dd += 1.9) moneda(dd, lo, 0, 'oro'); }
      if (pat) { S.items.push({ k: 'pat', d, lane: RI(0, 2), tomado: false }); d += 14; }
      const nRet = (!suave && ev !== 'inv' && ev !== 'viento') ? (pat ? 1 : M >= 2 ? 2 : 1) : 0; let rtI = 0;   // v12: retos sin parar (no en carriles invertidos ni con viento)
      let pp = !poder;
      while (d < d0 + len) {
        if (rtI < nRet && d > d0 + len * (rtI ? 0.72 : 0.3)) { rtI++; d += ponReto(d + 2) + 4; continue; }
        if (!pp && d > d0 + len * 0.45) { pp = true; filaPoder(d + 6); d += 30; continue; }
        const lane = nuevaLane(S); let usado = 18;
        if (pat) { obs(d, lane, Math.random() < 0.5 ? 'bajo' : 'alto'); for (let i = 1; i <= 4; i++) moneda(d + i * 2.4, lane, 0); usado = 14; }
        else usado = patronLibre(d, lane, suave, calma, M, ev);
        d += usado + 8;
      }
      if (pat) { S.items.push({ k: 'cofre', d: d + 2, lane: RI(0, 2), tomado: false, tAb: null }); d += 12; }
      return d;
    }
    // jefe final: el Rey del Caos lanza bolas de fuego en patrones; cada pregunta acertada le quita una vida
    function jefeQ(r) {
      const rangos = [[5, 6, 7], [6, 7, 8], [7, 8, 9]][r]; let q = null;
      for (let k = 0; k < 20; k++) { const T = TABLAS[RI(0, 2)], n = rangos[RI(0, 2)], id = T + 'x' + n; if (S.sp.jUsadas.indexOf(id) < 0) { S.sp.jUsadas.push(id); q = { T, n, tipo: 'mult', inv: Math.random() < 0.4 }; break; } }
      return q || { T: TABLAS[RI(0, 2)], n: rangos[RI(0, 2)], tipo: 'mult', inv: false };
    }
    function rondaJefe() {
      const sp = S.sp, r = sp.jr++, d0 = sp.nextD;
      if (r === 0) S.items.push({ k: 'jefe', d: d0 + 2 });
      const L = [[0, 2, 1, 0, 2], [1, 0, 2, 2, 0, 1], [0, 1, 2, 1, 0, 2, 1]][r]; let d = d0 + 24;
      L.forEach((ln, i) => {
        S.items.push({ k: 'obs', tipo: 'fuego', d, lane: ln, vd: 5 + r * 1.3, roto: false });
        let libre = (ln + 1) % 3;
        if (r === 2 && i % 2 === 1) { const l2 = (ln + 1) % 3; S.items.push({ k: 'obs', tipo: 'fuego', d: d + 1, lane: l2, vd: 5 + r * 1.3, roto: false }); libre = (ln + 2) % 3; }
        for (let c = 0; c < 3; c++) moneda(d + 3 + c * 2, libre, 0);
        d += 12;
      });
      const doorD = d + CFG.RAMPA + 6;
      const arcoQ = { k: 'portal', d: doorD - 26, final: false, arco: true, txt: '¡Pregunta!', pasado: false, q: '' }; S.items.push(arcoQ);
      const row = filaPregunta(jefeQ(r), false); row.jefe = true; arcoQ.q = row.q; sp.nextD = doorD + 18;
    }
    function portal(d, m, final) { S.items.push({ k: 'portal', d, final: !!final, txt: final ? '¡META!' : '¡Nuevo mundo!', pasado: false, sigM: m }); }
    function generar() {
      const sp = S.sp;
      while (!sp.fin && sp.nextD < S.dist + ZMAX) {
        if (sp.qi >= PREGS.length) { if (!sp.guardF) { sp.guardF = true; sp.nextD += 6 + guardian(sp.nextD + 6, 5); continue; } if (sp.jr < 3) { rondaJefe(); continue; } portal(sp.nextD, 0, true); sp.nextD += 30; sp.fin = true; break; }
        if (sp.tr >= CFG.PREG_MUNDO && !sp.guardM) { sp.guardM = true; sp.nextD += 6 + guardian(sp.nextD + 6, sp.mundo); continue; }
        if (sp.tr >= CFG.PREG_MUNDO) { sp.guardM = false; const m = Math.min(TEMAS.length - 1, sp.mundo + 1); portal(sp.nextD, m, false); moneda(sp.nextD + 12, 1, 0, 'bolsa'); S.cortes.push({ d: sp.nextD, m }); sp.mundo = m; sp.tr = 0; sp.patM = false; sp.cieloM = false; sp.nextD += 24; continue; }
        let tipo = sp.qi === 0 ? 'suave' : (sp.tr === 1 && !sp.patM) ? 'pat' : (sp.tr === 2 && !sp.cieloM) ? 'cielo' : 'normal';
        if (tipo === 'pat' && sp.mundo % 2 === 1) tipo = 'normal';   // en los mundos impares ese tramo es un evento en vez de patineta
        if (tipo === 'pat') sp.patM = true; if (tipo === 'cielo') sp.cieloM = true;
        const EVS = ['lluvia', 'viento', 'inv', 'oscuro'];
        const ev = (tipo === 'normal' && sp.qi >= 2 && Math.random() < 0.85) ? EVS[sp.evI++ % EVS.length] : null;
        const poder = (tipo === 'normal' || tipo === 'pat') && sp.qi >= 2 && (ev ? Math.random() < 0.4 : Math.random() < 0.7);
        const len = tipo === 'pat' ? 115 : tipo === 'cielo' ? 100 : tipo === 'suave' ? 80 : ev ? R(115, 130) : R(90, 115), d0 = sp.nextD; if (tipo === 'normal' && Math.random() < 0.55) S.items.push({ k: 'caja', d: d0 + 3, lane: RI(0, 2), tomado: false }); const dFin = escondite(patrones(d0, len, tipo, ev, poder), tipo, ev);
        const doorD = Math.max(dFin, d0 + len) + CFG.RAMPA + 6; sp.nextD = doorD;
        const rep = S.repasos.find(x => x.espera <= 0); let q, esRep = false;
        if (rep) { S.repasos.splice(S.repasos.indexOf(rep), 1); q = rep.q; esRep = true; } else { q = PREGS[sp.qi++]; sp.tr++; S.repasos.forEach(x => x.espera--); }
        const arcoQ = { k: 'portal', d: doorD - 26, final: false, arco: true, txt: '¡Pregunta!', pasado: false, q: '' }; S.items.push(arcoQ);
        arcoQ.q = filaPregunta(q, esRep).q; sp.nextD = doorD + 18;
      }
      // decorado a los lados, según el mundo en que esté esa parte de la pista
      while (sp.decoD < S.dist + ZMAX) {
        let m = 0; for (const c of S.cortes) if (c.d <= sp.decoD) m = c.m;
        const tema = TEMAS[m], set = ART[tema.deco], lado = Math.random() < 0.5 ? -1 : 1, dh = tema.dh;
        S.deco.push({ d: sp.decoD, off: lado * R(2.1, 3.4), img: set[RI(0, set.length - 1)], h: R(dh[0], dh[1]) });
        if (Math.random() < 0.5) S.deco.push({ d: sp.decoD + R(1, 4), off: -lado * R(2.1, 3.4), img: set[RI(0, set.length - 1)], h: R(dh[0], dh[1]) });
        sp.decoD += R(4.5, 7);
      }
    }

    // ───────────────────────── reglas ─────────────────────────
    function toast(txt, color, t) { S.toasts.push({ txt, color: color || '#fff', t: t || 1.3, t0: t || 1.3 }); if (S.toasts.length > 3) S.toasts.shift(); }
    function volarMoneda(x, y, n) { S.vuelan = S.vuelan || []; for (let i = 0; i < n; i++) S.vuelan.push({ x: x + R(-10, 10), y, t0: S.t, dl: i * 0.07, s: R(-1, 1) }); if (S.vuelan.length > 14) S.vuelan.splice(0, S.vuelan.length - 14); }
    function monedasVuelan() {
      if (!S.vuelan || !S.vuelan.length) return; S.vuelan = S.vuelan.filter(v => S.t - v.t0 - v.dl < 0.62);
      for (const v of S.vuelan) { const k = (S.t - v.t0 - v.dl) / 0.55; if (k < 0 || k > 1) continue; const e = k * k * (3 - 2 * k), im = IMG(ART.coin[Math.floor(S.t * 14) % 4]); if (!listo(im)) continue;
        const x = v.x + (123 - v.x) * e + Math.sin(k * Math.PI) * 46 * v.s, y = v.y + (70 - v.y) * e - Math.sin(k * Math.PI) * 70, hh = 36 - 12 * e, ww = hh * im.naturalWidth / im.naturalHeight; brillo(x, y, hh * 0.9, '255,215,100', 0.5); ctx.drawImage(im, x - ww / 2, y - hh / 2, ww, hh); }
    }
    function fx(k, x, y, dur, s0, s1, o) { S.fx.push(Object.assign({ k, x, y, t: 0, dur, s0, s1 }, o)); if (S.fx.length > 36) S.fx.shift(); }
    function chispas(x, y, col, n) { for (let i = 0; i < n; i++) S.parts.push({ x, y, vx: R(-220, 220), vy: R(-300, 60), life: R(0.4, 0.9), t: 0, c: col, r: R(3, 7) }); }
    function guardaFallo(row) {
      const k = row.T + 'x' + row.n; S.fallos[k] = (S.fallos[k] || 0) + 1; const h = (S.hechos = S.hechos || {}); (h[k] = h[k] || { a: 0, e: 0 }).e++;
      if (!row.repaso && !S.repasos.some(x => x.q.T === row.T && x.q.n === row.n)) S.repasos.push({ q: row.q0, espera: 1 });
    }
    function petalosRafaga(x, y, n, c1, c2) {   // ráfaga de pétalos al acertar o tomar un poder (no hay copias del personaje; en modo ligero no se dibuja)
      if (S.lite) return; S.petalos = S.petalos || [];
      for (let i = 0; i < n && S.petalos.length < 44; i++) S.petalos.push({ x: x + R(-14, 14), y: y + R(-10, 10), vx: R(-170, 170), vy: R(-300, -70), t: 0, life: R(0.9, 1.5), r: R(6, 11), rot: R(0, 6.3), vr: R(-7, 7), ph: R(0, 6.3), c: Math.random() < 0.5 ? c1 : c2 });
    }
    function recoge(it, x, y) {
      const row = it.row; it.tomado = true; row.res = true;
      if (row.reto) { recogeReto(it, row, x, y); return; }
      if (row.poder) { if (it.ok) darPoder(x, y); else { sfx.casi(); chispas(x, y, '#9aa3c7', 10); toast('Era ' + row.c + ' (' + row.T + ' × ' + row.n + ')', '#ffd18a', 1.8); } return; }
      if (!row.repaso && !row.jefe) S.qpas++;
      if (!row.repaso && !row.jefe) { if (it.ok) S.mAc++; else S.mFa++; }
      S.malSeg = it.ok ? 0 : S.malSeg + 1;
      if (it.ok) {
        { const k = row.T + 'x' + row.n, h = (S.hechos = S.hechos || {}); (h[k] = h[k] || { a: 0, e: 0 }).a++; }
        S.aciertos++; S.racha++; S.mejorRacha = Math.max(S.mejorRacha, S.racha); const gan = row.repaso ? 3 : 5 + Math.min(S.racha, 5);
        S.monedas += gan; S.puntos += 10 + Math.min(S.racha, 10) * 2; S.alegre = 1.1; S.alegreT = S.t; S.pista = null;
        sfx.bien(S.racha - 1); fx('fx_dest', x, y, 0.6, 120, 270); chispas(x, y, '#ffe27a', 28); chispas(x, y, '#ffffff', 10); anillo(x, y, '#ffd35a', 1.3); petalosRafaga(x, y, 10 + Math.min(S.racha, 8), '#ffd0e6', '#ff9ccb'); S.flashB = Math.max(S.flashB, 0.12);
        if (S.racha % 3 === 0) { S.items.push({ k: 'pat', d: row.d + 8, lane: S.tl, tomado: false }); toast('¡' + S.racha + ' seguidas! 🛹 ¡Premio!', '#7dffb0', 1.8); }
        else toast(['¡Bien!', '¡Eso es!', '¡Perfecto!', '¡Genial!'][RI(0, 3)] + ' +' + gan + ' 🪙', '#7dffb0', 1.2);
      } else {
        S.errores++; S.racha = 0; guardaFallo(row); sfx.casi(); chispas(x, y, '#9aa3c7', 10); anillo(x, y, '#9aa3c7', 0.7);
        { const hold = row.jefe ? 0 : Math.min(5.6, row.n * 0.36 + 2.2);   // el mundo se queda quieto un momento para que el niño vea los grupos con calma (no en el jefe)
          S.pista = { txt: secuencia(row.T, row.n), t: hold + 2.5, T: row.T, n: row.n, c: row.c, t0: S.t, hold, marca: 0 }; S.pistaHold = hold; }
        if (!S.pistaHold) toast('Casi… ' + row.T + ' × ' + row.n + ' = ' + row.c, '#ffd18a', 2);   // con la pista visual el pergamino ya dice el resultado
      }
      if (row.jefe) {
        if (it.ok) { S.jefeHp = Math.max(0, S.jefeHp - 1); S.jefeFlash = 1; sfx.golpeJefe(); chispas(W / 2 + (S.jefeX - 1) * LW * 0.4, 420, '#c9a0ff', 30); anillo(W / 2, 430, '#c9a0ff', 1.6); toast(S.jefeHp ? '💥 ¡Golpe al jefe!' : '💥 ¡JEFE VENCIDO!', '#d9b3ff', 2); if (!S.jefeHp) { S.jefeDerr = S.t; chispas(W / 2, 430, '#ffe27a', 50); S.flashB = 0.4; } }
        else toast('😈 ¡El jefe se ríe!', '#ff9ab5', 1.6);
      }
    }
    function recogeReto(it, row, x, y) {
      const k = row.T + 'x' + row.n, h = (S.hechos = S.hechos || {}); S.retoTot++;
      if (it.ok) {
        (h[k] = h[k] || { a: 0, e: 0 }).a++; S.retoOk++; S.aciertos++; S.racha++; S.mejorRacha = Math.max(S.mejorRacha, S.racha); S.malSeg = 0;
        const gan = 7 + Math.min(S.racha, 6); S.monedas += gan; S.puntos += 15 + Math.min(S.racha, 10) * 2; S.alegre = 1.1; S.alegreT = S.t;
        sfx.bien(S.racha - 1); fx('fx_dest', x, y, 0.6, 120, 270); chispas(x, y, '#ffe27a', 24); chispas(x, y, '#ffffff', 8); anillo(x, y, '#' + (row.reto === 'mem' ? 'ff9be0' : row.reto === 'serie' ? '7dffb0' : '7fe9ff'), 1.2); S.flashB = Math.max(S.flashB, 0.1);
        if (row.cad) { row.cad.ok++; row.cad.res[row.idx] = 1; }
        if (row.cad && row.idx === 3 && row.cad.ok === 4) { S.monedas += 30; S.puntos += 80; sfx.gana(); chispas(W / 2, 400, '#7dffb0', 40); anillo(W / 2, 420, '#7dffb0', 1.8); toast('🔗 ¡CADENA PERFECTA! +30 🪙', '#7dffb0', 2.4); }
        else toast(row.cad ? (row.reto === 'guard' ? '⚔️ ¡Golpe! ' + row.cad.ok + '/3' : '🔗 ' + row.cad.ok + ' de 4') : ['¡Al vuelo!', '¡Rápido!', '¡Bien visto!', '¡Reflejos!'][RI(0, 3)] + ' +' + gan + ' 🪙', '#7dffb0', 1.1);
        if (S.racha % 3 === 0) S.items.push({ k: 'pat', d: row.d + 8, lane: S.tl, tomado: false });   // premio patineta, igual que en la plaza
      } else {
        S.errores++; S.racha = 0; S.malSeg++; if (row.cad) row.cad.res[row.idx] = -1; guardaFallo(row); sfx.casi(); chispas(x, y, '#9aa3c7', 10); anillo(x, y, '#9aa3c7', 0.7);
        toast('Era ' + row.T + ' × ' + row.n + ' = ' + row.c, '#ffd18a', 2);
      }
      const g = row.g;
      if (g) {   // reacción del guardián
        if (it.ok) { g.hit = S.t; g.hp = Math.max(0, g.hp - 1); } else g.burla = S.t;
        if (row.idx === 2) {
          const ok3 = row.cad.ok; g.t1 = S.t;
          if (ok3 >= 2) { g.estado = 1; const gan = ok3 === 3 ? 60 : 40; S.monedas += gan; S.puntos += 120; sfx.gana(); S.flashB = 0.4; chispas(W / 2, 360, '#ffe27a', 40); anillo(W / 2, 400, '#ffe27a', 2); toast('🏆 ¡' + GNOMBRE[g.m] + ' vencido! +' + gan + ' 🪙', '#ffe27a', 2.6); if (ok3 === 3) darPoder(W / 2, 420); }
          else { g.estado = 2; toast('😅 ¡Casi! ' + GNOMBRE[g.m] + ' te deja pasar', '#ffd18a', 2.2); }
        }
      }
    }
    // ── v10: poderes, combo y choques ──
    function darPoder(x, y) {
      const k = ['dash', 'iman', 'escudo'][S.nPod++ % 3]; sfx.poder(); chispas(x, y, '#d9b3ff', 26); anillo(x, y, '#d9b3ff', 1.4); anillo(x, y, '#ffffff', 2.4); petalosRafaga(x, y, 18, '#e6ccff', '#b98cff'); S.puntos += 20; S.monedas += 5; S.flashB = Math.max(S.flashB, 0.1);
      if (k === 'dash') { S.dash = 3; S.inv = Math.max(S.inv, 0.3); toast('⚡ ¡DASH NINJA! 3 s', '#7fe9ff', 2.2); }
      else if (k === 'iman') { S.iman = 10; toast('🧲 ¡Imán de monedas!', '#e0c8ff', 2); }
      else { S.escudo = 12; toast('🛡 ¡Escudo!', '#9ad7ff', 2); }
    }
    function comboMoneda() {   // cada moneda seguida sube el combo: ×2 a las 6, ×3 a las 14, ×4 a las 24, ×5 a las 36 (3 s sin monedas o un golpe lo reinician)
      S.combo++; S.comboT = 3;
      const m = S.combo >= 36 ? 5 : S.combo >= 24 ? 4 : S.combo >= 14 ? 3 : S.combo >= 6 ? 2 : 1;
      if (m > S.mult) { S.mult = m; S.multPulso = 0.6; toast('🔥 COMBO ×' + m + '!', '#ffb347', 1.4); sfx.portal(); anillo(W / 2 + (S.px - 1) * LW, PY - 120, '#ffb347', 1.3); S.flashB = Math.max(S.flashB, 0.07); }
      S.multMax = Math.max(S.multMax, S.mult); return S.mult;
    }
    function rompe(it, dash) {
      const x = W / 2 + (it.lane - 1) * LW, y = PY - 90; S.puntos += 5; S.monedas += dash ? 1 : 2; sfx.bien(2);
      fx('fx_choque', x, y, 0.45, 90, 210); if (/caja|barril|valla/.test(it.skin || '')) fx('fx_tabl', x, y + 10, 0.55, 130, 270); chispas(x, y, dash ? '#7fe9ff' : '#ff9ad5', 16); anillo(x, y, dash ? '#aef3ff' : '#ffb3e6', 0.8); toast(dash ? '⚡ ¡Atraviesas! +1 🪙' : '¡Crash! +2 🪙', dash ? '#7fe9ff' : '#ff9ad5', 0.7);
    }
    function golpe() {
      if (S.inv > 0 || S.dash > 0) return;
      if (S.escudo > 0) { S.escudo = 0; S.inv = 1; sfx.bien(3); chispas(W / 2 + (S.px - 1) * LW, PY - 100, '#9ad7ff', 24); anillo(W / 2 + (S.px - 1) * LW, PY - 100, '#9ad7ff', 1.2); toast('🛡 ¡El escudo te protegió!', '#9ad7ff', 1.4); return; }
      S.vidas--; S.golpes++; S.combo = 0; S.mult = 1; S.comboT = 0; S.inv = CFG.INV; S.hurt = 0.55; S.shake = 0.35; S.flash = 0.35; sfx.golpe();
      chispas(W / 2 + (S.px - 1) * LW, PY - 80, '#ff6a6a', 18);
      if (S.vidas <= 0) { S.cae = 1.2; toast('¡Tranquilo! Seguimos', '#ffd18a', 1.6); }
    }
    function reaparecer() { S.vidas = CFG.VIDAS; S.inv = 2.5; S.cae = 0; }
    function accion(a) {
      if (!S || !S.corriendo || S.pausa || S.fin || S.cae > 0) return;
      if (TUTO) tutoAccion(a);
      if (S.plaza && !S.listo) S.listo = true; // en la plaza, cualquier gesto significa «ya elegí, seguimos»
      if (S.pistaHold > 0) { if (S.pista && S.t - S.pista.t0 > S.pista.n * 0.36 + 0.9) S.pistaHold = 0; return; }   // durante la pista visual no hay nada que esquivar; un toque (cuando ya se vieron los grupos) sigue
      if (a === 'listo') return;
      if (S.vuelo > 0 && a !== 'izq' && a !== 'der') return;
      if (S.invCtrl && !S.plaza) { if (a === 'izq') a = 'der'; else if (a === 'der') a = 'izq'; }   // evento: carriles invertidos
      if (a === 'izq') { if (S.tl > 0) S.cambio = { dir: -1, t: 0.3 }; S.tl = Math.max(0, S.tl - 1); }
      else if (a === 'der') { if (S.tl < 2) S.cambio = { dir: 1, t: 0.3 }; S.tl = Math.min(2, S.tl + 1); }
      else if (a === 'salta') { if (S.jh > S.base + 1) S.salBuf = 0.12; if (S.jh <= S.base + 1) { S.jv = S.skate > 0 ? 1060 : 900; S.jt = 0; S.slide = 0; sfx.salto(); S.sj = S.t; S.sq = null; despega(); } }
      else if (a === 'baja') { if (S.jh > S.base + 1) S.jv = -1500; else if (S.sobre) { S.soltada = S.sobre; S.sobre = null; S.base = 0; S.jv = -250; S.jt = 0.3; sfx.desliza(); } else if (S.slide <= 0) { S.slide = 0.75; sfx.desliza(); fx('fx_humo', W / 2 + (S.px - 1) * LW, PY - 16, 0.55, 150, 240); } }
    }

    const AYUDA = {
      bajo: ['⬆  Desliza hacia arriba: ¡salta!', '⬆  ¡Salta con la flecha ↑!'], alto: ['⬇  Desliza hacia abajo: ¡agáchate!', '⬇  ¡Agáchate con la flecha ↓!'],
      muro: ['↔  ¡Pasa por el hueco del muro!', '↔  ¡Pasa por el hueco del muro!'], fuego: ['🔥  ¡Salta o cambia de carril!', '🔥  ¡Salta o cambia de carril!'],
      viga: ['⚠  ¡Cambia de carril: cae una viga!', '⚠  ¡Cambia de carril: cae una viga!'], shu: ['✦  ¡Salta la shuriken!', '✦  ¡Salta la shuriken con ↑!'],
      plat: ['☁️  ¡Salta para subir a la nube!', '☁️  ¡Salta con ↑ para subir a la nube!'],
      hueco: ['🕳  ¡Salta el hueco del puente!', '🕳  ¡Salta el hueco con ↑!']
    };
    const clave = it => it.k === 'obs' ? it.tipo : it.k, esPeligro = it => it.k === 'obs' || it.k === 'viga' || it.k === 'shu' || it.k === 'plat';
    // ── v10: todo lo que se mueve o cambia con el mundo (plataformas, shurikens, vigas, bolas del jefe y eventos) ──
    function mundoVivo(dt, jugando) {
      let sobre = null, inv = false, vz = null, osc = 0, fire = null;
      for (const it of S.items) {
        const z = it.d - S.dist, k = it.k;
        if (k === 'plat') {
          if (!jugando || S.vuelo > 0) continue;
          if (!(S.dist >= it.d - 1.8 && S.dist <= it.hasta && Math.abs(S.px - it.lane) < 0.62)) { if (S.soltada === it) S.soltada = null; continue; }
          if (S.sobre === it) sobre = it;
          else if (!S.sobre && S.soltada !== it && S.jv <= 0 && S.jh >= PLAT_H - 28 && S.jh <= PLAT_H + 75) {
            S.sobre = it; sobre = it; S.base = PLAT_H; S.jh = PLAT_H; S.jv = 0; S.jt = 0; S.puntos += 10; sfx.portal(); S.sq = { t0: S.t, f: 0.5 }; sfx.aterriza(0.6);
            chispas(W / 2 + (S.px - 1) * LW, PY - PLAT_H, '#ffffff', 22); anillo(W / 2 + (S.px - 1) * LW, PY - PLAT_H, '#bfe6ff', 1.2); toast('☁️ ¡Sobre la nube!', '#bfe6ff', 1.2);
          }
        } else if (k === 'shu') {
          if (it.roto) continue;
          if (!it.act && z < 26) { it.act = true; sfx.alerta(); }
          if (it.act) { it.x += it.dir * 1.8 * dt; if (it.x > 2.35) { it.x = 2.35; it.dir = -1; } else if (it.x < -0.35) { it.x = -0.35; it.dir = 1; } it.rot += dt * 16; }
          if (jugando && it.act && Math.abs(z) < 0.6 && Math.abs(S.px - it.x) < 0.5) {
            if (S.dash > 0 || S.skate > 0) { it.roto = true; it.lane = clamp(Math.round(it.x), 0, 2); rompe(it, S.dash > 0); }
            else if (S.jh - S.base <= 60) { it.roto = true; golpe(); }
          }
        } else if (k === 'viga') {
          if (it.roto) continue;
          if (!it.av && z < 38) { it.av = true; sfx.alerta(); }
          if (!it.cayo && z < 17) { it.cayo = true; it.tc = S.t; }
          if (it.cayo && !it.suelo && S.t - it.tc >= 0.28) { it.suelo = true; S.shake = Math.max(S.shake, 0.2); sfx.golpe(); chispas(W / 2 + (it.lane - 1) * LW, PY - 20, '#c9b79a', 12); }
          if (it.suelo && jugando && Math.abs(z) < 0.7 && Math.abs(S.px - it.lane) < 0.55) { it.roto = true; if (S.dash > 0 || S.skate > 0) rompe(it, S.dash > 0); else golpe(); }
        } else if (k === 'obs' && it.vd && !it.roto) {
          if (!it.act && z < 36) it.act = true;
          if (it.act) it.d -= it.vd * dt;
          if (z > -1 && (!fire || z < fire.d - S.dist)) fire = it;
        } else if (k === 'zona') {
          const dentro = S.dist >= it.d && S.dist <= it.hasta;
          if (!it.ann && z < 24) { it.ann = true; toast(it.tipo === 'viento' ? '🌪 ¡Viento de lado!' : it.tipo === 'inv' ? '🔄 ¡Carriles al revés!' : '🌙 ¡Sigue las luciérnagas!', '#cfe8ff', 2.2); sfx.alerta(); }
          if (dentro) { if (it.tipo === 'viento') vz = it; else if (it.tipo === 'inv') inv = true; else osc = Math.max(osc, clamp((S.dist - it.d) / 7, 0, 1) * clamp((it.hasta - S.dist) / 7, 0, 1)); }
        } else if (k === 'oro') {
          if (!it.ann && z < 26) { it.ann = true; toast('🌸 ¡Carril dorado!', '#ffe27a', 2.2); sfx.portal(); }
        } else if (k === 'jefe') {
          if (!S.jefeVis && z < 50) { S.jefeVis = true; S.banner = { s: '¡JEFE FINAL!', sub: 'Esquiva sus ataques y responde', T: '👹', t: 3.2, t0: 3.2 }; sfx.jefe(); }
        }
      }
      if (!jugando) { S.sobre = null; S.base = 0; } else if (S.sobre && S.sobre !== sobre) { S.sobre = null; S.base = 0; S.jv = 0; S.jt = 0.3; }
      // eventos
      if (inv && !S.invCtrl) toast('🔄 ¡← y → al revés!', '#ffb3ff', 1.8);
      if (!inv && S.invCtrl) toast('✅ ¡Controles normales!', '#bff5d0', 1.2);
      S.invCtrl = inv; S.viento = vz; S.oscuro += clamp(osc - S.oscuro, -dt * 2, dt * 2);
      if (vz && jugando && !S.plaza) {
        S.vientoT -= dt;
        if (S.vientoT < 0.9 && !S.vientoAv) { S.vientoAv = true; sfx.viento(); }
        if (S.vientoT <= 0) {
          S.vientoT = R(1.9, 2.8); S.vientoAv = false; const nt = clamp(S.tl + vz.dir, 0, 2);
          if (nt !== S.tl) { S.tl = nt; S.cambio = { dir: vz.dir, t: 0.3 }; toast(vz.dir < 0 ? '🌪 ← ¡Viento!' : '¡Viento! → 🌪', '#cfe8ff', 0.9); }
        }
      } else { S.vientoAv = false; if (!vz) S.vientoT = 1.4; }
      { const dj = (fire ? fire.lane : 1) - S.jefeX; if (Math.abs(dj) > 0.05) S.jefeDir = dj > 0 ? 1 : -1; S.jefeX += clamp(dj, -dt * 2.2, dt * 2.2); }
      // portal de poder más cercano (para mostrar su pregunta arriba)
      let fp = null; for (const it of S.items) if (it.k === 'orb' && it.row.poder && !it.row.res) { const z = it.d - S.dist; if (z > -1 && z < 42) { fp = it.row; break; } }
      S.filaPod = fp;
      let fr = null; for (const it of S.items) if (it.k === 'orb' && it.row.reto && !it.row.res) { const z = it.d - S.dist; if (z > -1 && z < (it.row.reto === 'mem' ? MEM_VISTA : 46) && (!fr || it.d < fr.d)) fr = it.row; }
      if (fr && !fr.ann) { fr.ann = true; sfx.alerta(); const tr = (S.tutoR = S.tutoR || {}); if (!tr[fr.reto]) { tr[fr.reto] = 1; toast(fr.reto === 'rel' ? '⚡ ¡Reto relámpago!' : fr.reto === 'serie' ? '🔗 ¡Cadena de 4!' : fr.reto === 'guard' ? '⚔️ ¡Guardián del mundo!' : '🧠 ¡Memoriza!', '#cfe8ff', 2.2); } }
      S.filaReto = fr;
      S.foco += ((fr && jugando ? clamp((70 - (fr.d - S.dist)) / 22, 0, 1) : 0) - S.foco) * Math.min(1, dt * 2.5);
      if (S.warp > 0) S.warp = Math.max(0, S.warp - dt * 0.9);
    }

    // ───────────────────────── actualización ─────────────────────────
    function paso(dt) {
      if (!S || !S.corriendo || S.pausa) return;
      dt = Math.min(dt, 0.05); S.t += dt;
      if (!S.introHecho && S.t >= 0.8) { S.introHecho = true; const cx = W / 2 + (S.px - 1) * LW; chispas(cx, PY - 6, '#ffe9b8', 14); anillo(cx, PY, '#ffffff', 1.2); petalosRafaga(cx, PY - 120, 10, '#ffd0e6', '#ff9ccb'); }   // aterriza tras la entrada
      if (S.fin) {
        if (S.celeb != null) S.px += clamp(1 - S.px, -dt * 3, dt * 3);
        for (const p of S.parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 700 * dt; } S.parts = S.parts.filter(p => p.t < p.life); for (const e of S.fx) e.t += dt; S.fx = S.fx.filter(e => e.t < e.dur); for (const r of S.rings) r.t += dt; S.rings = S.rings.filter(r => r.t < r.dur);
        if (S.celeb != null && S.t - S.celeb < 2.3) { S.confT = (S.confT || 0) - dt; if (S.confT <= 0) { S.confT = 0.22; const cx = W / 2 + (S.px - 1) * LW; chispas(cx + R(-60, 60), PY - 230, ['#ffe27a', '#ff9ad5', '#7dffb0', '#9ad7ff'][RI(0, 3)], 14); petalosRafaga(cx + R(-90, 90), PY - 250, 7, '#ffd0e6', '#ff9ccb'); } }
        return;
      }
      // la pista se frena sola al llegar a la plaza de pregunta y espera (sin reloj) hasta que el niño decida
      const fila = S.filas.find(f => !f.res && !f.pasada), dz = fila ? fila.d - S.dist : 999;
      if (fila !== S.filaAct) { S.filaAct = fila; S.listo = false; if (fila && S.malSeg >= 2 && !fila.hint) { fila.hint = true; toast('💡 Mira la puerta verde', '#bff5d0', 2.2); } }
      S.plaza = !!fila && dz < CFG.RAMPA; S.espera = S.plaza && dz <= CFG.ESPERA + 0.3 && !S.listo;
      if (S.plaza && fila && !fila.habl) { fila.habl = true; hablar(fila); }
      S.zp += ((S.plaza ? 1 : 0) - S.zp) * Math.min(1, dt * 3);
      const base = Math.min(CFG.VEL_MAX, CFG.VEL0 + CFG.VEL_SUBE * S.mundo + Math.max(0, S.racha - 4) * 0.02); let vObj = base + (S.mult - 1) * 0.15;
      if (S.dash > 0 && !S.plaza) vObj = base * 1.45;
      if (S.plaza) { const k = clamp((dz - CFG.ESPERA) / (CFG.RAMPA - CFG.ESPERA), 0, 1); vObj = CFG.VPLAZA + (base - CFG.VPLAZA) * k; if (dz <= CFG.ESPERA + 0.3) vObj = S.listo ? CFG.VPLAZA + 1.4 : 0; }
      if (S.tiempo > 0 && !S.plaza) vObj *= 0.62;
      if (S.pistaHold > 0) { S.pistaHold -= dt; vObj = 0; const pi = S.pista; if (pi) { const k = Math.min(pi.n, Math.floor((S.t - pi.t0) / 0.36) + 1); if (k > pi.marca) { pi.marca = k; tono(520 + 38 * k, 0.14, 'sine', 0.07); } } }
      if (S.cae > 0) { S.cae -= dt; S.v = Math.max(0, S.v - 20 * dt); if (S.cae <= 0) reaparecer(); }
      else { if (S.vuelo <= 0 && S.skate <= 0) { const es = escaleraInfo(); if (es) vObj = Math.min(vObj, Math.max(vObj * (1 - 0.4 * es.lento), 5.2)); } S.v += clamp(vObj - S.v, -16 * dt, 7 * dt); }
      S.dist += S.v * dt; S.tAnim += dt * (Math.max(S.v, S.espera ? 5 : 0) / CFG.VEL0);
      { const w0 = 26; S.pxv = (S.pxv || 0) + (w0 * w0 * (S.tl - S.px) - 2 * w0 * (S.pxv || 0)) * dt; S.pxv = clamp(S.pxv, -14, 14); S.px += S.pxv * dt; if (Math.abs(S.tl - S.px) < 0.002 && Math.abs(S.pxv) < 0.05) { S.px = S.tl; S.pxv = 0; } }   // resorte amortiguado: arranca suave, frena sin golpe
      { // cámara con inercia: sigue al héroe en carril y salto, se anticipa al cambio de carril y se agacha al deslizar
        const C = S.cam || (S.cam = { x: 0, y: 0, r: 0 }), k = 1 - Math.exp(-dt * 5.5), kr = 1 - Math.exp(-dt * 7);
        const ox = clamp((S.px - 1) * 6 + (S.tl - S.px) * 3.5, -8, 8), oy = clamp(S.jh * 0.05 - (S.slide > 0 ? 3 : 0) - (S.cae > 0 ? 6 : 0), -6, 11);
        C.x += (ox - C.x) * k; C.y += (oy - C.y) * k; C.r += ((S.pxv || 0) * 0.0007 - C.r) * kr;   // r: giro leve según la velocidad lateral
      }
      if (S.vuelo > 0) { S.jh = 135 + Math.sin(S.t * 4) * 12; S.jv = 0; if (S.dist >= S.vueloD) { S.vuelo = 0; toast('¡Aterrizaje!', '#9ad7ff', 1); sfx.salto(); } }
      else if (S.jh > S.base || S.jv > 0) { S.jt += dt; S.jv -= (S.jv > 0 ? 2700 : 3500) * (sobreObstaculo() ? 0.7 : 1) * dt; S.jh += S.jv * dt; if (S.jh <= S.base && S.jv <= 0) { const vi = -S.jv; S.jh = S.base; S.jv = 0; if (!S.base) aterriza(vi); } }
      if (S.cambio && S.cambio.t > 0) S.cambio.t -= dt;
      if (S.mult > 1 && !S.plaza && !S.lite && Math.random() < dt * (5 + S.mult * 4)) chispas(W / 2 + (S.px - 1) * LW + R(-34, 34), PY - R(10, 170), Math.random() < 0.5 ? '#ffb347' : '#ffe27a', 1);
      if (S.skate > 0 && !S.plaza && Math.random() < dt * 30) chispas(W / 2 + (S.px - 1) * LW + R(-16, 16), PY - 4, Math.random() < 0.5 ? '#ffd35a' : '#ff9ad5', 2);
      if (S.skate > 0 && !S.plaza) { S.skate -= dt; if (S.skate <= 0) { S.skate = 0; toast('Se acabó la patineta', '#ffd18a', 1.2); } }
      if (S.slide > 0) S.slide -= dt; if (S.inv > 0) S.inv -= dt; if (S.hurt > 0) S.hurt -= dt; if (S.shake > 0) S.shake -= dt; if (S.flash > 0) S.flash -= dt;
      if (!S.plaza) {
        if (S.tiempo > 0) S.tiempo -= dt; if (S.iman > 0) S.iman -= dt; if (S.escudo > 0) S.escudo -= dt;
        if (S.dash > 0) { S.dash -= dt; if (S.dash <= 0) { S.dash = 0; toast('Fin del dash', '#bfefff', 1); } }
        if (S.comboT > 0) { S.comboT -= dt; if (S.comboT <= 0) { if (S.mult > 1) toast('Combo terminado', '#ffd18a', 1); S.combo = 0; S.mult = 1; } }
      }
      if (S.multPulso > 0) S.multPulso -= dt; if (S.jefeFlash > 0) S.jefeFlash -= dt;
      if (S.alegre > 0) S.alegre -= dt; if (S.pista) { S.pista.t -= dt; if (S.pista.t <= 0) S.pista = null; }
      S.hist.push({ t: S.t, px: S.px, jh: S.jh }); while (S.hist.length && S.hist[0].t < S.t - 1.4) S.hist.shift();
      efectos(dt); generar(); mundoVivo(dt, S.cae <= 0);
      const jugando = S.cae <= 0;
      for (const it of S.items) {
        const z = it.d - S.dist;
        if (it.k === 'far' && !it.avisado && !it.tomado && z < 26 && z > 2) { it.avisado = true; sfx.farAviso(); }
        if (it.k === 'orb' && !it.tomado && !it.row.res && jugando && Math.abs(z) < 1.2 && Math.abs(S.px - it.lane) < 0.6) recoge(it, W / 2 + (it.lane - 1) * LW, yz(0) - 120);
        else if (it.k === 'coin' && !it.tomada && jugando && Math.abs(z) < 1.1 && Math.abs(S.px - it.lane) < (S.iman > 0 ? 1.7 : 0.6) && (S.iman > 0 || Math.abs(S.jh - it.h) < 85)) {
          it.tomada = true; const g = comboMoneda() + (S.racha >= 3 ? 1 : 0), esp = it.tipo === 'gema' || it.tipo === 'bolsa' || it.tipo === 'racha' || it.tipo === 'shuriken', val = it.tipo === 'gema' ? 10 : it.tipo === 'bolsa' ? 15 : it.tipo === 'racha' || it.tipo === 'shuriken' ? 3 : it.tipo === 'oro' ? g + 2 : g, cx = W / 2 + (it.lane - 1) * LW, cy = PY - 60 - it.h; S.monedas += val; S.puntos += val;
          volarMoneda(cx, cy, esp ? 3 : 1);
          if (esp) { sfx.bien(3); chispas(cx, cy, '#ffe27a', 22); fx('fx_dest', cx, cy, 0.55, 90, 210); toast('+' + val + ' 🪙', '#ffe27a', 0.9); } else { sfx.moneda(S.combo); chispas(cx, cy, it.tipo === 'oro' ? '#fff2a0' : S.mult > 1 ? '#ffb347' : '#ffd35a', 4); fx('fx_dest', cx, cy, 0.32, 46, 92); }
        }
        else if (it.k === 'obs' && !it.roto && jugando && Math.abs(z) < (it.tipo === 'hueco' ? 0.9 : 0.6) && Math.abs(S.px - it.lane) < 0.55) {
          const esquiva = it.tipo === 'hueco' ? S.jh > 20 : it.tipo === 'bajo' ? S.jh > altoObs(it) * 0.78 : it.tipo === 'fuego' ? S.jh > 70 : it.tipo === 'muro' ? S.jh > 140 : S.slide > 0;
          if (!esquiva) { it.roto = true; if (S.dash > 0) rompe(it, true); else if (S.skate > 0) { S.puntos += 5; S.monedas += 2; sfx.bien(2); fx('fx_choque', W / 2 + (it.lane - 1) * LW, PY - 90, 0.45, 90, 210); chispas(W / 2 + (it.lane - 1) * LW, PY - 90, '#ff9ad5', 16); anillo(W / 2 + (it.lane - 1) * LW, PY - 90, '#ffb3e6', 0.8); toast('¡Crash! +2 🪙', '#ff9ad5', 0.7); } else golpe(); }
        } else if (it.k === 'pat' && !it.tomado && jugando && Math.abs(z) < 1.2 && Math.abs(S.px - it.lane) < 0.6) {
          it.tomado = true; S.skate = 8; S.puntos += 20; sfx.portal(); fx('fx_remo', W / 2 + (it.lane - 1) * LW, PY - 90, 0.8, 90, 250); chispas(W / 2 + (it.lane - 1) * LW, PY - 100, '#ff9ad5', 26); anillo(W / 2 + (it.lane - 1) * LW, PY - 100, '#ffd35a', 1.3); toast('🛹 ¡Patineta ninja!', '#ff9ad5', 1.8);
        } else if (it.k === 'caja' && !it.tomado && jugando && Math.abs(z) < 1.2 && Math.abs(S.px - it.lane) < 0.6 && Math.abs(S.jh - (it.h || 0)) < 105) {
          it.tomado = true; const ops = ['iman', 'escudo', 'reloj'].filter(k => (k === 'reloj' ? S.tiempo : S[k]) <= 0), pk = ops.length ? ops[RI(0, ops.length - 1)] : 'escudo'; S.puntos += 15; sfx.portal(); fx('fx_remo', W / 2 + (it.lane - 1) * LW, PY - 90, 0.8, 90, 240); fx('pu_cajaAb', W / 2 + (it.lane - 1) * LW, PY - 100, 0.7, 120, 150, { sube: true }); chispas(W / 2 + (it.lane - 1) * LW, PY - 100, '#c9a0ff', 26); anillo(W / 2 + (it.lane - 1) * LW, PY - 100, '#e0c8ff', 1.3);
          if (pk === 'iman') { S.iman = 10; fx('fx_iman', W / 2 + (S.px - 1) * LW, PY - 110, 0.9, 110, 260); toast('🧲 ¡Imán de monedas!', '#c9a0ff', 1.8); }
          else if (pk === 'reloj') { S.tiempo = 8; S.flashB = Math.max(S.flashB, 0.15); toast('⏳ ¡Tiempo ninja! Todo va más lento', '#9ad7ff', 2); }
          else { S.escudo = 12; toast('🛡 ¡Escudo!', '#9ad7ff', 1.8); }
        } else if (it.k === 'nube' && !it.pasado && z < 0.5) {
          it.pasado = true; S.vuelo = 1; S.vueloD = it.hasta; S.skate = 0; sfx.portal(); fx('fx_remo', W / 2 + (S.px - 1) * LW, PY - 100, 0.9, 100, 280); chispas(W / 2, PY - 120, '#ffffff', 30); anillo(W / 2, PY - 120, '#9ad7ff', 1.6); toast('☁️ ¡Tabla voladora!', '#9ad7ff', 2);
        } else if (it.k === 'tramp' && !it.tomado && jugando && S.vuelo <= 0 && S.jh < 60 && Math.abs(z) < 0.8 && Math.abs(S.px - it.lane) < 0.6) {
          it.tomado = true; S.jv = 1350; S.jt = 0; S.slide = 0; S.puntos += 5; sfx.salto(); sfx.bien(4); fx('fx_remo', W / 2 + (it.lane - 1) * LW, PY - 20, 0.5, 60, 170); toast('¡Trampolín!', '#ffe27a', 0.9);
        } else if (it.k === 'vida' && !it.tomado && jugando && Math.abs(z) < 1.2 && Math.abs(S.px - it.lane) < 0.7) {
          it.tomado = true; S.vidas = Math.min(CFG.VIDAS, S.vidas + 1); S.puntos += 10; sfx.portal(); fx('fx_dest', W / 2 + (it.lane - 1) * LW, PY - 100, 0.7, 120, 260); chispas(W / 2 + (it.lane - 1) * LW, PY - 100, '#ff9ad5', 20); toast('💛 ¡Un corazón más!', '#ffb3d9', 1.6);
        } else if (it.k === 'far' && !it.tomado && jugando && Math.abs(z) < 1.3 && Math.abs(S.px - it.lane) < 0.7 && Math.abs(S.jh - it.h) < 95) {
          it.tomado = true; it.tAb = S.t; const esNuevo = FAR.indexOf(it.id) < 0; if (esNuevo) { FAR.push(it.id); S.farNuevos.push(it.id); farGuardar(it.id); }
          S.monedas += 50; S.puntos += 60; sfx.gana(); const fx0 = W / 2 + (it.lane - 1) * LW; fx('fx_dest', fx0, PY - 60 - it.h, 1, 150, 360); chispas(fx0, PY - 60 - it.h, '#ffd35a', 44); anillo(fx0, PY - 60 - it.h, '#fff3b0', 1.8); S.flashB = Math.max(S.flashB, 0.1);
          toast('🏮 ¡Farolillo dorado! ' + FAR.length + '/' + FAR_TOTAL + ' · +50 🪙', '#ffd35a', 2.4);
        } else if (it.k === 'cofre' && !it.tomado && jugando && Math.abs(z) < 1.3 && Math.abs(S.px - it.lane) < 0.7) {
          it.tomado = true; it.tAb = S.t; S.monedas += 25; S.puntos += 30; sfx.gana(); fx('fx_dest', W / 2 + (it.lane - 1) * LW, PY - 110, 0.9, 140, 340); chispas(W / 2 + (it.lane - 1) * LW, PY - 100, '#ffe27a', 40); anillo(W / 2 + (it.lane - 1) * LW, PY - 100, '#fff3b0', 1.5); toast('🎁 ¡Cofre! +25 🪙', '#ffe27a', 1.8);
        } else if (it.k === 'portal' && !it.pasado && z < 0) {
          it.pasado = true;
          if (it.arco) { sfx.plaza(); chispas(W / 2, 330, '#9ad7ff', 14); }
          else {
            const est = S.mFa === 0 ? 3 : S.mFa === 1 ? 2 : 1, bono = 10 + est * 5; S.monedas += bono; S.puntos += bono * 2; S.mAc = 0; S.mFa = 0;
            toast('🎁 ' + '⭐'.repeat(est) + ' +' + bono + ' 🪙', '#ffe27a', 2.6); chispas(W / 2, 420, '#ffe27a', 30);
            if (it.final) { terminar(); return; }
            S.mundo = it.sigM; S.warp = 1; ponBanner(S.mundo, PREGS[Math.min(PREGS.length - 1, S.qpas)].T, 3); S.puntos += 50; S.flashB = 0.5; sfx.portal(); chispas(W / 2, 330, '#ffe27a', 30); anillo(W / 2, 420, '#fff3b0', 1.6); }
        }
      }
      { const tu = S.tuto || (S.tuto = {}); for (const it of S.items) if (esPeligro(it) && !it.cont && it.d - S.dist < -1) { it.cont = true; tu[clave(it)] = (tu[clave(it)] || 0) + 1; } }
      // filas que pasaron sin que se recogiera nada
      for (const f of S.filas) {
        if (!f.pasada && f.d - S.dist < -1.8) {
          f.pasada = true;
          if (!f.res && jugando) { f.res = true; guardaFallo(f); S.racha = 0; toast('Era ' + f.c + ' (' + f.T + ' × ' + f.n + ')', '#ffd18a', 1.6); }
        }
      }
      S.items = S.items.filter(i => (i.hasta != null ? i.hasta : i.d) - S.dist > -5); S.deco = S.deco.filter(i => i.d - S.dist > -6); S.filas = S.filas.filter(f => f.d - S.dist > -12);
      for (const p of S.parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 700 * dt; } S.parts = S.parts.filter(p => p.t < p.life); for (const e of S.fx) e.t += dt; S.fx = S.fx.filter(e => e.t < e.dur);
      for (const t of S.toasts) t.t -= dt; S.toasts = S.toasts.filter(t => t.t > 0);
      if (S.banner && S.banner.t > 0) S.banner.t -= dt;
    }

    // ───────────────────────── dibujo ─────────────────────────
    function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
    function spr(img, off, z, hh, alpha) {
      if (!listo(img)) return; const p = pz(z); if (p <= 0 || z < -4) return;
      const x = W / 2 + off * LW * p - (S.px - 1) * LW * p * 0.0, y = yz(z), ht = hh * p, wd = ht * img.naturalWidth / img.naturalHeight;
      ctx.globalAlpha = (alpha == null ? 1 : alpha) * clamp((ZMAX - z) / 26, 0, 1); ctx.drawImage(img, x - wd / 2, y - ht, wd, ht); ctx.globalAlpha = 1;
    }
    // ───────────────────────── música de fondo (sencilla, cambia con el mundo; M la silencia) ─────────────────────────
    const mus = { t: 0, paso: 0 };
    const NOTAS = [[220, 261.63, 293.66, 329.63, 392], [293.66, 329.63, 369.99, 440, 493.88], [196, 233.08, 261.63, 293.66, 349.23], [329.63, 392, 440, 493.88, 587.33], [261.63, 293.66, 329.63, 392, 440], [246.94, 293.66, 329.63, 370, 440]], PAT = [0, 2, 4, 2, 3, 2, 4, 1];
    function musica(dt) {
      if (mudo || !AC || S.fin || S.pausa) return; mus.t -= dt; if (mus.t < -1) mus.t = 0; if (mus.t > 0) return;
      mus.t += 60 / (150 + S.mundo * 3 + (S.mult - 1) * 10) / 2; const sc = NOTAS[Math.min(NOTAS.length - 1, S.mundo)], i = mus.paso++ % 8;
      if (S.espera && i % 2) return; // en la plaza de pregunta suena más tranquila
      tono(sc[PAT[i]], 0.28, 'triangle', 0.03); if (i % 4 === 0) tono(sc[0] / 2, 0.5, 'sine', 0.05); if (i === 6) tono(sc[4] * 2, 0.2, 'sine', 0.018);
    }
    // ───────────────────────── física visual: despegue, aterrizaje, escalones ─────────────────────────
    function despega() {
      const hx = W / 2 + (S.px - 1) * LW; for (let i = 0; i < 5; i++) { const lado = i % 2 ? 1 : -1; S.polvo.push({ x: hx + lado * R(8, 22), y: PY - 2, vx: lado * R(40, 120), vy: R(-70, -20), life: R(0.25, 0.45), t: 0, r: R(5, 9) }); }
      (S.ondas = S.ondas || []).push({ x: hx, y: PY + 2, t: 0, f: 0.4 });
    }
    function aterriza(vi) {
      if (vi < 250) return; const f = clamp(vi / 1300, 0.25, 1), hx = W / 2 + (S.px - 1) * LW; S.sq = { t0: S.t, f }; S.bump = Math.max(S.bump || 0, f); if (f > 0.6) fx('fx_onda', hx, PY - (S.escal || 0) - 4, 0.5, 140, 340);
      for (let i = 0; i < 6 + Math.round(8 * f); i++) { const lado = i % 2 ? 1 : -1; S.polvo.push({ x: hx + lado * R(10, 30), y: PY - 2 - (S.escal || 0), vx: lado * R(70, 230) * (0.5 + f), vy: R(-110, -30), life: R(0.35, 0.65), t: 0, r: R(7, 13) }); }
      (S.ondas = S.ondas || []).push({ x: hx, y: PY + 2 - (S.escal || 0), t: 0, f }); if (vi > 500) sfx.aterriza(f);
    }
    // Obstáculo bajo (barril, caja, valla…) de su carril que está justo debajo: se mide con su altura real dibujada, no con un número fijo,
    // así los pies pasan POR ENCIMA y no a través. Mientras está sobre uno, la gravedad es más suave (más tiempo en el aire por encima).
    function altoObs(it) { return (SKIN[it.skin] || SKIN.barril).h; }
    function sobreObstaculo() {
      for (const it of S.items) { if (it.k !== 'obs' || it.tipo !== 'bajo' || it.roto) continue; const z = it.d - S.dist; if (z < 2.4 && z > -0.7 && Math.abs(S.px - it.lane) < 0.6) return true; }
      return false;
    }
    // ESCALERA DEL PORTAL. Con la geometría real del sprite (PORT) se calcula en qué peldaño está la Sakura según la distancia al portal:
    //  · sus pies se apoyan en cada peldaño (no lo atraviesan), pegando un saltito con estiramiento y polvito al subir al siguiente,
    //  · el cuerpo se achica un poco al subir (se aleja) y recupera su tamaño arriba,
    //  · la carrera se frena un poco en la escalera para que se vea que la sube, y se recupera sola al salir.
    function escaleraInfo() {
      const im = IMG(ART.portal); if (!listo(im)) return null;
      let z = null; for (const it of S.items) if (it.k === 'portal') { const d = it.d - S.dist; if (d < 3.6 && d > -3.4 && (z === null || Math.abs(d) < Math.abs(z))) z = d; }
      if (z === null) return null;
      const K = RW * 2.05 * pz(z) / PORT.w, yb = yz(z), ys = PORT.h - (yb - PY) / K;      // ys: dónde cae el pie dentro del sprite (coordenadas del sprite)
      const dx = Math.abs((S.px - 1) * LW), c = clamp(1 - (dx - PORT.medio * K * 0.85) / (0.45 * LW), 0, 1);   // 1 = en el carril de la escalera, 0 = en un carril lateral
      let idx = 0; for (let j = 0; j < PORT.frentes.length; j++) if (ys <= PORT.frentes[j]) idx = j + 1;
      if (ys < PORT.tope) idx = PORT.frentes.length + 1;                                   // ya pasó el último peldaño: suelo llano
      const alt = idx >= 1 && idx <= PORT.frentes.length ? PY - (yb - (PORT.h - PORT.apoyos[idx - 1]) * K) : 0;
      const ramp = z > 1.2 ? clamp((3.4 - z) / 2.2, 0, 1) : z > -2.6 ? 1 : clamp((z + 3.2) / 0.6, 0, 1);
      const wIn = z > 2.6 ? 0 : z > 1.2 ? (2.6 - z) / 1.4 : z > -2.6 ? 1 : clamp((z + 3.1) / 0.5, 0, 1), off = (PORT.cx - PORT.w / 2) * K * c * wIn;   // la escalera del sprite queda a la derecha del centro del arco
      return { z, idx, c, off, alt: alt * c, prog: clamp((PORT.frentes[0] - ys) / (PORT.frentes[0] - PORT.tope), 0, 1), lento: c * ramp };
    }
    function escalones(dt) {
      const e = (S.vuelo > 0 || S.skate > 0) ? null : escaleraInfo(), tgt = e ? e.alt : 0, prev = S.escal || 0;
      S.escal = prev + (tgt - prev) * Math.min(1, dt * 26); S.escX = (S.escX || 0) + ((e ? e.off : 0) - (S.escX || 0)) * Math.min(1, dt * 12);
      const idx = e && e.c > 0.5 ? e.idx : 0;
      if (idx >= 1 && idx <= PORT.frentes.length && idx > (S._idxE || 0) && S.jh <= 1 && S.cae <= 0) {
        S.hop = { t0: S.t }; const hx = W / 2 + (S.px - 1) * LW;
        for (let i = 0; i < 4; i++) S.polvo.push({ x: hx + R(-22, 22), y: PY - 2 - S.escal, vx: R(-60, 60), vy: R(-55, -18), life: R(0.22, 0.4), t: 0, r: R(4, 8) });
      }
      S._idxE = idx;
      S.escHop = S.hop && S.t - S.hop.t0 < 0.2 ? 9 * Math.sin(Math.PI * (S.t - S.hop.t0) / 0.2) : 0;
      const kT = e && e.idx >= 1 && e.idx <= PORT.frentes.length ? 1 - 0.07 * e.prog * e.c : 1;
      S.escK = (S.escK || 1) + (kT - (S.escK || 1)) * Math.min(1, dt * 8);
    }
    // ───────────────────────── efectos y atmósfera ─────────────────────────
    const cacheBg = []; let vineta = null;
    const UI = 'assets/ui/hud/';
    const easeBack = x => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
    function temaIdx() { return S.mundo; }
    function ponBanner(m, T, t) { S.banner = { s: TEMAS[m].nombre, sub: '¡Ahora la tabla del ' + T + '!', T, t: t || 2.6, t0: t || 2.6 }; }
    function anillo(x, y, c, esc) { S.rings.push({ x, y, c, esc: esc || 1, t: 0, dur: 0.6 }); }
    function nuevaAmb(p, inicial) {
      const t = TEMAS[temaIdx()].amb; p.tipo = t; p.t = 0; p.ph = R(0, 6.3); p.life = R(5, 10);
      if (t === 0) { p.x = R(20, W - 20); p.y = R(HOR + 30, PY); p.vx = R(-12, 12); p.vy = R(-10, 10); p.r = R(2, 3.6); }
      else if (t === 1) { p.x = R(0, W); p.y = inicial ? R(-20, H * 0.8) : -20; p.vx = R(10, 40); p.vy = R(40, 90); p.r = R(5, 9); p.rot = R(0, 6.3); }
      else { p.x = R(0, W); p.y = inicial ? R(HOR, H) : H + 10; p.vx = R(-14, 14); p.vy = -R(40, 110); p.r = R(1.6, 3.2); }
    }
    function efectos(dt) {
      if (S.salBuf > 0) { S.salBuf -= dt; if (S.jh <= S.base + 1 && S.cae <= 0 && !S.plaza) { S.salBuf = 0; accion('salta'); } }   // salto «guardado» 0,12 s: tocar justo antes de aterrizar no se pierde
      musica(dt);
      S.ema = (S.ema || 0.0167) * 0.95 + dt * 0.05; S.slowT = S.ema > 0.026 ? (S.slowT || 0) + dt : 0; if (S.slowT > 1.5 || (window.NinjaCalidad && window.NinjaCalidad.nivel === 'baja')) S.lite = true;
      const ob = temaIdx(); S.temaF += clamp(ob - S.temaF, -dt * 0.45, dt * 0.45); if (S.flashB > 0) S.flashB -= dt;
      const n = S.lite ? 10 : 26; while (S.amb.length < n) { const p = {}; nuevaAmb(p, true); S.amb.push(p); } if (S.amb.length > n) S.amb.length = n;
      for (const p of S.amb) {
        p.t += dt; p.ph += dt * 2.2; p.x += p.vx * dt + Math.sin(p.ph) * (p.tipo === 1 ? 30 : 10) * dt; p.y += p.vy * dt + (p.tipo === 0 ? Math.cos(p.ph * 0.7) * 10 * dt : 0); if (p.tipo === 1) p.rot += dt * 2;
        if (p.t > p.life || p.y < -30 || p.y > H + 30 || p.x < -30 || p.x > W + 30 || (p.tipo !== TEMAS[ob].amb && p.t > 1.5)) nuevaAmb(p, false);
      }
      S.polvoT -= dt; if (S.polvoT <= 0 && S.cae <= 0 && S.jh <= S.base + 1) { S.polvoT = S.slide > 0 ? 0.025 : 0.07; const hx = W / 2 + (S.px - 1) * LW; S.polvo.push({ x: hx + R(-16, 16), y: PY - S.base - 2 + R(-3, 3), vx: R(-35, 35), vy: R(-70, -25), life: R(0.35, 0.6), t: 0, r: R(6, 12) }); }
      for (const p of S.polvo) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += dt * 14; } S.polvo = S.polvo.filter(p => p.t < p.life); S.ondas = (S.ondas || []).filter(o => (o.t += dt) < 0.45); S.bump = Math.max(0, (S.bump || 0) - dt * 3.5); escalones(dt);
      for (const r of S.rings) r.t += dt; S.rings = S.rings.filter(r => r.t < r.dur);
      { // pétalos de cerezo que se desprenden del pelo y la bufanda (más al ir rápido, en dash o en racha); no hay copias del personaje
        S.petalos = S.petalos || [];
        if (!S.lite && S.celeb == null && !S.plaza && !S.fin && S.cae <= 0) {
          const vel = clamp((S.v - CFG.VEL0) / (CFG.VEL_MAX - CFG.VEL0), 0, 1), rate = 2.5 + 9 * vel + (S.dash > 0 ? 16 : 0) + (S.racha >= 4 ? 5 : 0);
          if (S.petalos.length < 26 && Math.random() < dt * rate) { const hx = W / 2 + (S.px - 1) * LW; const lado = Math.random() < 0.5 ? -1 : 1; S.petalos.push({ x: hx + lado * R(36, 84), y: PY - (S.jh || 0) - R(90, 210), vx: lado * R(15, 70), vy: R(10, 45), t: 0, life: R(0.9, 1.6), r: R(5, 9), rot: R(0, 6.3), vr: R(-5, 5), ph: R(0, 6.3), c: Math.random() < 0.5 ? '#ffd0e6' : '#ff9ccb' }); }
        }
        for (const p of S.petalos) { p.t += dt; p.x += (p.vx + Math.sin(p.t * 5 + p.ph) * 32) * dt; p.y += (p.vy + 150 * p.t) * dt; p.rot += p.vr * dt; }
        S.petalos = S.petalos.filter(p => p.t < p.life);
      }
      const n2 = S.lite ? 0 : 16; while (S.lineas.length < n2) S.lineas.push({ a: 0, r: R(60, 900), l: 100, reset: true }); if (S.lineas.length > n2) S.lineas.length = n2;
      for (const l of S.lineas) { if (l.reset || l.r > 1100) { l.a = Math.PI / 2 + (Math.random() < 0.5 ? -1 : 1) * R(0.42, 1.1); l.r = R(80, 260); l.l = R(70, 170); l.reset = false; } l.r += (650 + S.v * 80) * dt; }
    }
    function cacheTema(i) {
      if (cacheBg[i]) return cacheBg[i]; const c = document.createElement('canvas'); c.width = W + 120; c.height = H + 120; const x = c.getContext('2d'), t = TEMAS[i], hy = HOR + 60;
      let g = x.createLinearGradient(0, 0, 0, hy + 20); g.addColorStop(0, t.cielo[0]); g.addColorStop(1, t.cielo[1]); x.fillStyle = g; x.fillRect(0, 0, c.width, hy + 20);
      x.fillStyle = 'rgba(255,255,255,.8)'; for (let k = 0; k < 40; k++) { const sx = (k * 197) % c.width, sy = (k * 83) % (hy - 90); x.fillRect(sx, sy, k % 5 === 0 ? 3 : 2, k % 5 === 0 ? 3 : 2); }
      const mg = x.createRadialGradient(470, 180, 6, 470, 180, 100); mg.addColorStop(0, 'rgba(255,248,214,.95)'); mg.addColorStop(0.25, 'rgba(255,240,190,.5)'); mg.addColorStop(1, 'rgba(255,240,190,0)'); x.fillStyle = mg; x.fillRect(360, 70, 220, 220);
      x.fillStyle = '#fff6d6'; x.beginPath(); x.arc(470, 180, 26, 0, 7); x.fill();
      g = x.createLinearGradient(0, hy, 0, c.height); g.addColorStop(0, t.pasto[0]); g.addColorStop(1, t.pasto[1]); x.fillStyle = g; x.fillRect(0, hy + 8, c.width, c.height - hy);
      cacheBg[i] = c; return c;
    }
    const cachePanoC = {};
    function cachePano(i) {
      if (cachePanoC[i]) return cachePanoC[i]; const t = TEMAS[i]; if (!t.pano) return null; const m = IMG(t.pano); if (!listo(m)) return null;
      const h = HOR + 78, w = Math.round(h * m.naturalWidth / m.naturalHeight), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
      x.drawImage(m, 0, 0, w, h); x.globalCompositeOperation = 'destination-out'; const g = x.createLinearGradient(0, h - 96, 0, h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); x.fillStyle = g; x.fillRect(0, h - 96, w, 96);
      return (cachePanoC[i] = c);
    }
    function fondoDib(ta, tb, f) {
      ctx.drawImage(cacheTema(ta), -60, -60); if (f > 0.01 && tb !== ta) { ctx.globalAlpha = f; ctx.drawImage(cacheTema(tb), -60, -60); ctx.globalAlpha = 1; }
      const lst = [[ta, 1 - f, 0.85]]; if (f > 0.01 && tb !== ta) lst.push([tb, f, f * 0.85]);
      lst.forEach(c => {
        const tm = TEMAS[c[0]], pc = tm.pano ? cachePano(c[0]) : null;
        if (pc) { ctx.globalAlpha = clamp(c[1], 0, 1); const off = -md(S.dist * 0.55 + S.t * 1.5 + (S.px - 1) * 14, pc.width); for (let x = off; x < W; x += pc.width) ctx.drawImage(pc, Math.round(x), 0); ctx.globalAlpha = 1; return; }   // v12: panorama SIN COSTURA que se desliza en bucle con la distancia

        if (c[2] <= 0.01) return; const m = IMG(BG + tm.bg + '.png'); if (!listo(m)) return; const hh = 200, ww = hh * m.naturalWidth / m.naturalHeight, off = -((S.dist * 0.5 + (S.px - 1) * 30) % ww);
        ctx.globalAlpha = c[2]; for (let x = off - ww; x < W + 60; x += ww) ctx.drawImage(m, x, HOR - hh + 16, ww, hh); ctx.globalAlpha = 1;
      });
    }
    // ───────────────────────── v11 · PARALLAX DE VARIAS CAPAS ─────────────────────────
    // De atrás hacia adelante:  cielo + panorama (fondoDib) → islas LEJANAS → nubes suaves → islas MEDIAS → nubes de FRENTE
    //   → camino y objetos → primer plano BORROSO (siluetas del decorado que pasan rápido por los costados).
    // Cada capa se mueve distinto: con el carril (S.px) y con la distancia recorrida (S.dist), más una deriva propia por tiempo.
    // Como dependen de S.dist, todo se detiene solo cuando la pista espera en la plaza. En modo S.lite (teléfonos lentos) no se dibujan.
    const md = (a, b) => ((a % b) + b) % b;
    const CAPAS_ISLA = [
      { n: 3, h: [48, 68], y: [128, 200], par: 10, deriva: 2.4, dist: 0.10, al: 0.7, bruma: 0.5, max: 130, libre: 6 },   // lejanas: pequeñas, con bruma, casi quietas
      { n: 2, h: [100, 128], y: [186, 236], par: 30, deriva: 6, dist: 0.5, al: 0.95, bruma: 0.22, max: 230, libre: -54 }     // medias: grandes, nítidas, se mueven más
    ];
    const cacheBruma = {};
    /** Sprite reducido y teñido con el color de la niebla del mundo (así las capas lejanas se funden con el cielo). */
    function brumaSprite(im, key, col, k, maxW) {
      if (cacheBruma[key]) return cacheBruma[key];
      const s0 = Math.min(1, maxW / im.naturalWidth), c = document.createElement('canvas'); c.width = Math.max(2, Math.round(im.naturalWidth * s0)); c.height = Math.max(2, Math.round(im.naturalHeight * s0));
      const x = c.getContext('2d'); if (!x) return im; x.drawImage(im, 0, 0, c.width, c.height); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = k; x.fillStyle = rgb(col); x.fillRect(0, 0, c.width, c.height);
      return (cacheBruma[key] = c);
    }
    function islasCapa(L, ta, tb, f) {
      if (S.lite) return;
      const C = CAPAS_ISLA[L], arr = ART.par_islas, pares = [[ta, 1 - f]]; if (f > 0.01 && tb !== ta) pares.push([tb, f]);
      for (let k = 0; k < C.n; k++) {
        const sp = arr[Math.floor(hash(L * 97 + k * 13 + 5) * arr.length)], im = IMG(sp); if (!listo(im)) continue;
        const h = C.h[0] + hash(L * 31 + k * 7 + 1) * (C.h[1] - C.h[0]), w = h * im.naturalWidth / im.naturalHeight, per = W + w + 220;
        const x = md(hash(L * 53 + k * 11 + 3) * per - S.t * C.deriva * (k % 2 ? 1 : 0.7) - S.dist * C.dist - (S.px - 1) * C.par, per) - w - 110;
        const y = Math.min(C.y[0] + hash(L * 71 + k * 17 + 9) * (C.y[1] - C.y[0]), HOR - h - C.libre) + Math.sin(S.t * 0.55 + k * 2.1 + L) * (3 + L * 3);
        pares.forEach(pr => { ctx.globalAlpha = C.al * pr[1]; ctx.drawImage(brumaSprite(im, sp + '|' + pr[0] + '|' + L, TEMAS[pr[0]].rn, C.bruma, C.max), x, y, w, h); });
      }
      ctx.globalAlpha = 1;
    }
    // ───────────────────────── v12 · CIELO VIVO ─────────────────────────
    // Siluetas del horizonte (cañas, árboles, pagodas, volcanes, cristales, mesetas) con parallax + farolillos que suben al cielo (el nombre del nivel).
    // Regla de oro: toda capa que se repite reaparece FUERA de la pantalla o con transparencia 0, así el fondo nunca «salta».
    function cieloVivo(ta, tb, f) {
      if (S.lite) return;
      const base = HOR + 16, lst = [[ta, 1 - f]]; if (f > 0.01 && tb !== ta) lst.push([tb, f]);
      lst.forEach(pr => {
        const m = pr[0], col = mix(TEMAS[m].rn, [6, 4, 22], 0.62);
        for (let k = 0; k < 8; k++) {
          const w = 70 + hash(m * 31 + k * 7 + 1) * 90, per = W + w + 160, h = 54 + hash(m * 13 + k * 5 + 3) * 70;
          const x = md(hash(m * 17 + k * 11 + 2) * per - S.dist * 0.22 - (S.px - 1) * 20 - S.t * 0.6, per) - w - 80;
          ctx.globalAlpha = 0.68 * pr[1]; ctx.fillStyle = rgb(col); ctx.beginPath();
          if (m === 0) { for (let j = 0; j < 4; j++) { const bh = h * (0.8 + 0.5 * hash(k * 9 + j)), bx = x + j * w / 4; ctx.rect(bx, base - bh, 5, bh); ctx.moveTo(bx - 8, base - bh * 0.7); ctx.lineTo(bx + 2, base - bh * 0.85); ctx.lineTo(bx + 14, base - bh * 0.66); ctx.closePath(); } }
          else if (m === 1) { ctx.rect(x + w * 0.46, base - h * 0.55, 8, h * 0.55); ctx.ellipse(x + w / 2, base - h * 0.78, w * 0.42, h * 0.3, 0, 0, 7); ctx.ellipse(x + w * 0.3, base - h * 0.62, w * 0.22, h * 0.2, 0, 0, 7); ctx.ellipse(x + w * 0.72, base - h * 0.64, w * 0.22, h * 0.2, 0, 0, 7); }
          else if (m === 2) { for (let j = 0; j < 3; j++) { const bw = w * (0.55 - 0.12 * j), by = base - j * h * 0.3, x0 = x + (w - bw) / 2; ctx.rect(x0, by - h * 0.2, bw, h * 0.2); ctx.moveTo(x0 - 10, by - h * 0.2); ctx.lineTo(x + w / 2, by - h * 0.34); ctx.lineTo(x0 + bw + 10, by - h * 0.2); ctx.closePath(); } }
          else if (m === 3) { ctx.moveTo(x, base); ctx.lineTo(x + w * 0.4, base - h); ctx.lineTo(x + w * 0.6, base - h); ctx.lineTo(x + w, base); ctx.closePath(); }
          else if (m === 4) { for (let j = 0; j < 3; j++) { const x0 = x + j * w / 3; ctx.moveTo(x0, base); ctx.lineTo(x0 + w / 6, base - h * (0.7 + 0.5 * hash(k * 5 + j))); ctx.lineTo(x0 + w / 3, base); ctx.closePath(); } }
          else { ctx.moveTo(x, base); ctx.lineTo(x + w * 0.1, base - h * 0.6); ctx.lineTo(x + w * 0.3, base - h * 0.65); ctx.lineTo(x + w * 0.35, base - h); ctx.lineTo(x + w * 0.7, base - h * 0.95); ctx.lineTo(x + w * 0.8, base - h * 0.5); ctx.lineTo(x + w, base); ctx.closePath(); }
          ctx.fill();
          if (m === 3) brillo(x + w / 2, base - h, 38, '255,120,40', 0.5 * pr[1]);
        }
      });
      ctx.globalAlpha = 1;
      const bc = mix(TEMAS[ta].rb, TEMAS[tb].rb, f);
      for (let k = 0; k < 9; k++) {   // farolillos flotantes: nacen transparentes cerca del horizonte, suben, crecen y se desvanecen arriba
        const per = 400, y0 = md(hash(k * 41 + 7) * per + S.t * (11 + k * 1.3), per), prog = y0 / per, y = HOR + 34 - y0, esc = 0.45 + 1.15 * prog;
        const x = clamp(hash(k * 19 + 5) * (W - 20) + 10 + Math.sin(S.t * 0.5 + k * 1.9) * 18 - (S.px - 1) * (10 + k * 3), 8, W - 8), al = clamp(prog * 6, 0, 1) * clamp((1 - prog) * 5, 0, 1) * 0.9;
        if (al <= 0.02) continue;
        const w = 24 * esc, h = 32 * esc;
        brillo(x, y, 46 * esc, rgb(mix(bc, [255, 190, 90], 0.5)).slice(4, -1), 0.5 * al);
        ctx.save(); ctx.globalAlpha = al; ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = Math.max(1, esc); ctx.beginPath(); ctx.moveTo(x, y + h / 2); ctx.lineTo(x, y + h / 2 + 12 * esc); ctx.stroke();
        const g = ctx.createLinearGradient(0, y - h / 2, 0, y + h / 2); g.addColorStop(0, rgb(mix(bc, [255, 255, 255], 0.55))); g.addColorStop(1, rgb(mix(bc, [255, 120, 40], 0.45)));
        ctx.fillStyle = g; ctx.beginPath();
        if ((f < 0.5 ? ta : tb) === 4) { ctx.moveTo(x, y - h * 0.62); ctx.lineTo(x + w * 0.58, y); ctx.lineTo(x, y + h * 0.62); ctx.lineTo(x - w * 0.58, y); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.stroke(); }
        else {
          const sp = IMG(ART.farolillo[k % ART.farolillo.length]);
          if (listo(sp)) { const hh = h * 2.3, ww = hh * sp.naturalWidth / sp.naturalHeight; ctx.translate(x, y); ctx.rotate(Math.sin(S.t * 0.9 + k * 2.1) * 0.1); ctx.drawImage(sp, -ww / 2, -hh * 0.4, ww, hh); }   // farolillo de papel con cinta (arte real); mece suave
          else { ctx.ellipse(x, y, w / 2, h / 2, 0, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(60,25,10,.7)'; ctx.fillRect(x - w * 0.32, y - h / 2 - 2 * esc, w * 0.64, 3 * esc); ctx.fillRect(x - w * 0.32, y + h / 2 - esc, w * 0.64, 3 * esc); }
        }
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }
    function nubesFrente() {
      if (S.lite) return;
      const arr = ART.par_nubes, ta = Math.floor(S.temaF), tb = Math.min(TEMAS.length - 1, ta + 1), f = S.temaF - ta, pares = [[ta, 1 - f]]; if (f > 0.01 && tb !== ta) pares.push([tb, f]);
      for (let k = 0; k < 4; k++) {
        const sp = arr[k % arr.length], im = IMG(sp); if (!listo(im)) continue;
        const w = 150 + hash(k * 19 + 2) * 90, h = w * im.naturalHeight / im.naturalWidth, per = W + w + 260;
        const x = md(hash(k * 23 + 4) * per - S.t * (8 + k * 2.5) - S.dist * 0.34 - (S.px - 1) * 46, per) - w - 130, y = 96 + hash(k * 29 + 6) * 110 + Math.sin(S.t * 0.4 + k) * 4;
        pares.forEach(pr => { ctx.globalAlpha = 0.34 * pr[1]; ctx.drawImage(brumaSprite(im, sp + '|' + pr[0] + '|n', TEMAS[pr[0]].rn, 0.45, 260), x, y, w, h); });
      }
      ctx.globalAlpha = 1;
    }
    const cacheBorrosa = {};
    /** Desenfoque barato: se reduce el sprite dos veces y el navegador lo suaviza al ampliarlo; además se oscurece con el color del mundo. */
    function borrosa(im, key, col) {
      if (cacheBorrosa[key]) return cacheBorrosa[key];
      /** @type {CanvasImageSource} */ let src = im; let sw = im.naturalWidth, sh = im.naturalHeight;
      [128, 40].forEach(t => { const s0 = t / Math.max(sw, sh); if (s0 >= 1) return; const c = document.createElement('canvas'); c.width = Math.max(2, Math.round(sw * s0)); c.height = Math.max(2, Math.round(sh * s0)); const x = c.getContext('2d'); if (!x) return; x.drawImage(src, 0, 0, c.width, c.height); src = c; sw = c.width; sh = c.height; });
      const o = document.createElement('canvas'); o.width = sw; o.height = sh; const x = o.getContext('2d'); if (x) { x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 0.6; x.fillStyle = rgb(col); x.fillRect(0, 0, sw, sh); }
      return (cacheBorrosa[key] = { c: o, w: sw, h: sh });
    }
    function primerPlano(ta, tb, f) {
      if (S.lite || S.fin) return;
      const calma = 1 - 0.7 * S.zp, pares = [[ta, 1 - f]]; if (f > 0.01 && tb !== ta) pares.push([tb, f]);   // en la plaza casi desaparece para no tapar las respuestas
      pares.forEach(pr => {
        const arr = [].concat(ART[TEMAS[pr[0]].deco] || []); if (!arr.length) return;
        for (let k = 0; k < 4; k++) {
          const v = S.dist * 0.017 + k * 0.25, n = Math.floor(v), u = v - n, e = u * u, side = k % 2 ? 1 : -1;
          const sp = arr[Math.floor(hash(n * 7 + k * 31 + pr[0] * 101) * arr.length)], im = IMG(sp); if (!listo(im)) continue;
          const b = borrosa(im, sp + '|' + pr[0], TEMAS[pr[0]].rc1), hp = 150 + e * 800, wp = hp * b.w / b.h;
          const x = W / 2 + side * (170 + e * 330) - (S.px - 1) * (26 + e * 150), y = HOR + 24 + e * H * 0.6;
          ctx.globalAlpha = clamp(pr[1] * calma * Math.min(1, u * 5) * (1 - e * 0.3) * 0.72, 0, 1); ctx.drawImage(b.c, x - wp / 2, y - hp, wp, hp);
        }
      });
      ctx.globalAlpha = 1;
    }
    // ───────────────────────── capas visuales extra (todo procedural, no necesita imágenes) ─────────────────────────
    // adoquines con juntas escalonadas + detalle del suelo por mundo, nubes, rayos de luz, aurora (hielo), tormenta (trueno) y corrección de color
    let adoR = null, nubesC = null, nubesO = null;
    const GRADOS = [['#35d6b0', '#ffd36b'], ['#ff8fcf', '#ffd0a8'], ['#5a7bff', '#ffb86b'], ['#ff6a2a', '#ffd36b'], ['#6fe0ff', '#a8d0ff'], ['#8a6bff', '#ffe27a']].map(p => p.map(hexA));
    function hash(n) { n = (n ^ 61) ^ (n >>> 16); n = (n + (n << 3)) | 0; n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); n = n ^ (n >>> 15); return (n >>> 0) / 4294967296; }
    function adoquin(y, p, z, w, paso) {
      const r = Math.floor((z + S.dist) / 2.2), mu = Math.min(TEMAS.length - 1, Math.round(S.temaF));
      if (adoR !== null && adoR !== r) { ctx.fillStyle = 'rgba(0,0,0,.17)'; ctx.fillRect(W / 2 - w, y, w * 2, Math.max(1, 1.6 * p)); ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.fillRect(W / 2 - w, y + Math.max(1, 1.6 * p), w * 2, Math.max(1, p)); }
      ctx.fillStyle = 'rgba(0,0,0,.13)'; const st = (r & 1) * 0.275, jw = Math.max(1, 1.5 * p); if (p > 0.3) { ctx.beginPath(); for (let u = -1.65 + st; u < 1.7; u += 0.55) ctx.rect(W / 2 + u * LW * p - jw / 2, y, jw, paso + 1); ctx.fill(); }
      if (adoR !== r && p > 0.2) {
        const h = hash(r * 7 + 13), ux = (hash(r * 3 + 1) * 2 - 1) * RW * p * 0.8, x = W / 2 + ux;
        if (mu === 3 && h < 0.3) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,120,30,.55)'; ctx.fillRect(x, y, (20 + hash(r + 5) * 40) * p, Math.max(1.5, 3 * p)); ctx.restore(); }
        else if (mu === 4 && h < 0.4) { const a = 0.35 + 0.35 * Math.sin(S.t * 3 + r), s = 5 * p; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(220,245,255,' + a + ')'; ctx.fillRect(x - s, y, s * 2, Math.max(1, 1.4 * p)); ctx.fillRect(x - Math.max(.7, .7 * p), y - s * 0.8, Math.max(1.4, 1.4 * p), s * 1.6); ctx.restore(); }
        else if (mu === 5 && h < 0.22) { ctx.fillStyle = 'rgba(150,170,255,.16)'; ctx.beginPath(); ctx.ellipse(x, y, 42 * p, 7 * p, 0, 0, 7); ctx.fill(); }
        else if (mu === 1 && h < 0.35) { ctx.fillStyle = 'rgba(255,190,225,.55)'; ctx.beginPath(); ctx.ellipse(x, y, 7 * p, 3.5 * p, hash(r) * 3, 0, 7); ctx.fill(); }
        else if (mu === 0 && h < 0.3) { ctx.fillStyle = 'rgba(90,200,120,.4)'; ctx.beginPath(); ctx.ellipse(x, y, 9 * p, 3 * p, hash(r) * 3, 0, 7); ctx.fill(); }
        else if (mu === 2 && h < 0.18) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,210,120,.28)'; ctx.beginPath(); ctx.ellipse(x, y, 16 * p, 4 * p, 0, 0, 7); ctx.fill(); ctx.restore(); }
      }
      adoR = r;
    }
    function nubesCache(osc) {
      const c = document.createElement('canvas'); c.width = 1080; c.height = 200; const x = c.getContext('2d');
      for (let i = 0; i < 9; i++) { const cx = (i * 131 + 60) % 1080, cy = 40 + ((i * 57) % 110), s = 50 + ((i * 37) % 40);
        for (let k = 0; k < 6; k++) { const ox = cx + (k - 2.5) * s * 0.5, oy = cy + Math.sin(k * 1.3 + i) * s * 0.2, r = s * (0.55 + ((k * 13 + i * 7) % 10) / 30), g = x.createRadialGradient(ox, oy, 0, ox, oy, r); g.addColorStop(0, osc ? 'rgba(15,10,35,.55)' : 'rgba(255,255,255,.5)'); g.addColorStop(1, osc ? 'rgba(15,10,35,0)' : 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(ox - r, oy - r, r * 2, r * 2); } }
      return c;
    }
    function nubesDib() {
      if (S.lite) return; const osc = S.temaF > 4.5, c = osc ? (nubesO || (nubesO = nubesCache(true))) : (nubesC || (nubesC = nubesCache(false))), off = -((S.t * 7 + S.dist * 0.12 + (S.px - 1) * 24) % 1080);
      ctx.globalAlpha = osc ? 0.9 : 0.32; ctx.drawImage(c, off, 30); ctx.drawImage(c, off + 1080, 30); ctx.globalAlpha = 1;
    }
    function auroraDib() {
      if (S.lite) return; const a = clamp(1 - Math.abs(S.temaF - 4), 0, 1); if (a <= 0.02) return; ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 3; k++) { const col = k === 0 ? '80,255,200' : k === 1 ? '120,200,255' : '200,140,255', g = ctx.createLinearGradient(0, 0, 0, 110); g.addColorStop(0, 'rgba(' + col + ',0)'); g.addColorStop(0.25, 'rgba(' + col + ',' + (0.26 * a) + ')'); g.addColorStop(1, 'rgba(' + col + ',0)'); ctx.fillStyle = g;
        for (let x = -60; x < W + 60; x += 20) { const y = 70 + k * 34 + Math.sin(x * 0.011 + S.t * 0.55 + k * 1.7) * 24 + Math.sin(x * 0.027 - S.t * 0.3) * 8; ctx.translate(x, y); ctx.fillRect(0, 0, 21, 110); ctx.translate(-x, -y); } }
      ctx.restore();
    }
    function rayosLuz(Tm) {
      if (S.lite) return; ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 4; k++) { const x0 = 360 + k * 46 + Math.sin(S.t * 0.22 + k * 1.3) * 24, g = ctx.createLinearGradient(x0, 0, x0 - 300, H * 0.75); g.addColorStop(0, rgb(Tm.borde, 0.11)); g.addColorStop(1, rgb(Tm.borde, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x0, -20); ctx.lineTo(x0 + 52, -20); ctx.lineTo(x0 - 280, H * 0.75); ctx.lineTo(x0 - 370, H * 0.75); ctx.closePath(); ctx.fill(); }
      ctx.restore();
    }
    function rayoDib() {
      const a = clamp((S.temaF - 4.4) / 0.6, 0, 1); if (a <= 0 || S.pausa) return; const r = S.rayo || (S.rayo = { next: 2, t0: -9, pts: [] });
      if (S.t > r.next) { r.t0 = S.t; r.next = S.t + R(3, 7); let x = R(80, W - 80), y = -10; r.pts = [[x, y]]; while (y < HOR + 10) { y += R(24, 46); x += R(-34, 34); r.pts.push([x, y]); } if (!mudo) tono(60, 0.8, 'sawtooth', 0.04, 0.25); }
      const el = S.t - r.t0; if (el > 0.4) return; const k = clamp(1 - el / 0.4, 0, 1) * (0.6 + 0.4 * Math.sin(el * 60)) * a;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(210,225,255,' + (0.2 * k) + ')'; ctx.fillRect(-60, -60, W + 120, H + 120);
      ctx.strokeStyle = 'rgba(230,240,255,' + k + ')'; ctx.lineWidth = 3; ctx.shadowColor = '#bcd0ff'; ctx.shadowBlur = 18; ctx.beginPath(); r.pts.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke(); ctx.restore();
    }
    function lluviaDib() {
      const a = clamp((S.temaF - 4.2) / 0.8, 0, 1); if (a <= 0 || S.lite) return; ctx.save(); ctx.strokeStyle = 'rgba(190,205,255,' + (0.28 * a) + ')'; ctx.lineWidth = 1.4; ctx.beginPath();
      for (let i = 0; i < 70; i++) { const x = ((i * 97.3) + S.t * 70) % (W + 80) - 40, y = ((i * 131.7) + S.t * 950) % (H + 60) - 30; ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 36); } ctx.stroke(); ctx.restore();
    }
    function gradoDib(ta, tb, f) {
      if (S.lite) return;
      const A = GRADOS[ta], B = GRADOS[tb], g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, rgb(mix(A[0], B[0], f))); g.addColorStop(1, rgb(mix(A[1], B[1], f)));
      ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = 0.38; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
    }

    function camino(Tm) {
      const paso = S.lite ? 6 : 4; let prev = null; adoR = null;
      for (let y = HOR + 8; y < H + 90; y += paso) {
        const p = (y - HOR) / (PY - HOR); if (p <= 0.01) continue; const z = Z0 * (1 / p - 1), par = Math.floor((z + S.dist) / 5) % 2 === 0, w = RW * p, ff = clamp(1 - p * 1.9, 0, 0.7);
        ctx.fillStyle = rgb(mix(par ? Tm.c1 : Tm.c2, Tm.niebla, ff)); ctx.fillRect(W / 2 - w, y, w * 2, paso + 1);
        const cw = 15 * p + 1.5, fino = Math.max(1, 2.5 * p);
        ctx.fillStyle = rgb(mix(par ? [150, 140, 170] : [118, 108, 140], Tm.niebla, ff)); ctx.fillRect(W / 2 - w - cw, y, cw, paso + 1); ctx.fillRect(W / 2 + w, y, cw, paso + 1);
        ctx.fillStyle = rgb(mix(Tm.borde, Tm.niebla, ff), 0.75); ctx.fillRect(W / 2 - w - cw, y, fino, paso + 1); ctx.fillRect(W / 2 + w + cw - fino, y, fino, paso + 1);
        if (prev !== null && prev !== par) { ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(W / 2 - w, y, w * 2, Math.max(1, 2.2 * p)); ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.fillRect(W / 2 - w, y + Math.max(1, 2.2 * p), w * 2, Math.max(1, 1.2 * p)); }
        prev = par; if (!S.lite && p > 0.14) adoquin(y, p, z, w, paso);
        if (par) { ctx.fillStyle = 'rgba(255,255,255,' + (0.22 * (1 - ff)) + ')'; const lw = Math.max(1, 3 * p); ctx.fillRect(W / 2 - LW * p * 0.5 - lw / 2, y, lw, paso + 1); ctx.fillRect(W / 2 + LW * p * 0.5 - lw / 2, y, lw, paso + 1); }
      }
    }
    // Marcas sobre el suelo propias de cada mundo (hojas, pétalos, reflejos, grietas, destellos, charcos)
    const hz = n => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };
    function marcasCamino(ta, tb, f) {
      if (S.lite) return;
      const dib = (m, al) => {
        if (al <= 0.02) return; ctx.save(); ctx.globalAlpha = al;
        for (let k = Math.floor((S.dist - 2) / 3); k * 3 - S.dist < 60; k++) {
          const z = k * 3 - S.dist; if (z < 0.4 || hz(k * 2.1) > 0.72) continue;
          const h2 = hz(k * 3.7 + 1), h3 = hz(k * 5.3 + 2), p = pz(z) * 1.35, x = W / 2 + (h2 * 2 - 1) * RW * 0.88 * p, y = yz(z), a = clamp((ZMAX - z) / 30, 0, 1);
          ctx.save(); ctx.translate(x, y); ctx.globalAlpha = al * a;
          if (m === 0) { ctx.rotate(h3 * 3.14); ctx.scale(1, 0.55); ctx.fillStyle = h3 > 0.5 ? 'rgba(130,205,110,.8)' : 'rgba(80,160,90,.8)'; ctx.beginPath(); ctx.ellipse(0, 0, 11 * p, 3.6 * p, 0, 0, 7); ctx.fill(); }
          else if (m === 1) { ctx.rotate(h3 * 6); ctx.scale(1, 0.55); ctx.fillStyle = h3 > 0.5 ? 'rgba(255,175,210,.9)' : 'rgba(255,205,225,.9)'; ctx.beginPath(); ctx.ellipse(0, 0, 7 * p, 3.4 * p, 0, 0, 7); ctx.fill(); }
          else if (m === 2) { ctx.scale(1, 0.32); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 46 * p); g.addColorStop(0, 'rgba(255,200,100,' + (0.34 + 0.08 * Math.sin(S.t * 4 + k)) + ')'); g.addColorStop(1, 'rgba(255,150,60,0)'); ctx.fillStyle = g; ctx.fillRect(-46 * p, -46 * p, 92 * p, 92 * p); }
          else if (m === 3) { ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,' + (120 + Math.round(60 * h3)) + ',40,' + (0.75 + 0.2 * Math.sin(S.t * 5 + k)).toFixed(2) + ')'; ctx.lineWidth = Math.max(1, 3.2 * p); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-26 * p, 0); ctx.lineTo(-8 * p, -5 * p * (0.6 + h3)); ctx.lineTo(6 * p, 3 * p); ctx.lineTo(24 * p, -4 * p); ctx.stroke(); ctx.lineWidth = Math.max(1, 1.4 * p); ctx.strokeStyle = 'rgba(255,240,170,.9)'; ctx.stroke(); }
          else if (m === 4) { const tw = 0.4 + 0.6 * Math.abs(Math.sin(S.t * 2.4 + k * 1.7)); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(200,240,255,' + (0.85 * tw).toFixed(2) + ')'; const r = 13 * p * tw; ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(r * 0.22, -r * 0.22); ctx.lineTo(r, 0); ctx.lineTo(r * 0.22, r * 0.22); ctx.lineTo(0, r); ctx.lineTo(-r * 0.22, r * 0.22); ctx.lineTo(-r, 0); ctx.lineTo(-r * 0.22, -r * 0.22); ctx.closePath(); ctx.fill(); }
          else { ctx.scale(1, 0.3); ctx.fillStyle = 'rgba(40,30,90,.45)'; ctx.beginPath(); ctx.arc(0, 0, 36 * p, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(190,175,255,.55)'; ctx.lineWidth = Math.max(1, 2 * p * 3); const rp = ((S.t * 0.9 + h3) % 1); ctx.globalAlpha *= 1 - rp; ctx.beginPath(); ctx.arc(0, 0, (8 + 26 * rp) * p, 0, 7); ctx.stroke(); }
          ctx.restore();
        }
        ctx.restore();
      };
      dib(ta, 1 - f); if (tb !== ta) dib(tb, f);
    }
    function charcos() {
      if (S.lite) return; ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (const d of S.deco) {
        if (!esLuz(d.img)) continue; const z = d.d - S.dist; if (z < -3 || z > 60) continue;
        const p = pz(z), x = W / 2 + d.off * LW * p, y = yz(z), rad = 190 * p, fl = 0.85 + 0.15 * Math.sin(S.t * 9 + d.d);
        ctx.save(); ctx.translate(x - Math.sign(d.off) * rad * 0.35, y); ctx.scale(1, 0.3); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rad);
        g.addColorStop(0, 'rgba(255,190,100,' + (0.5 * fl * clamp((ZMAX - z) / 30, 0, 1)) + ')'); g.addColorStop(1, 'rgba(255,150,60,0)'); ctx.fillStyle = g; ctx.fillRect(-rad, -rad, rad * 2, rad * 2); ctx.restore();
      }
      ctx.restore();
    }
    function niebla(Tm) { const g = ctx.createLinearGradient(0, HOR - 40, 0, HOR + 170); g.addColorStop(0, rgb(Tm.niebla, 0)); g.addColorStop(0.28, rgb(Tm.niebla, 0.62)); g.addColorStop(1, rgb(Tm.niebla, 0)); ctx.fillStyle = g; ctx.fillRect(-60, HOR - 40, W + 120, 210); }
    function brillo(x, y, r, col, a) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(' + col + ',' + a + ')'); g.addColorStop(1, 'rgba(' + col + ',0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.restore(); }
    function postes(d) {
      const z = d - S.dist; if (z < -3) return; const p = pz(z), z2 = z + 8, p2 = pz(z2), a = clamp((ZMAX - z) / 26, 0, 1), idx = Math.round(d / 8);
      for (const lado of [-1, 1]) {
        const x = W / 2 + lado * (RW + 22) * p, y = yz(z), h = 58 * p, wd = 11 * p + 1, x2 = W / 2 + lado * (RW + 22) * p2, y2 = yz(z2), h2 = 58 * p2;
        ctx.globalAlpha = a; ctx.strokeStyle = '#6b3b22'; ctx.lineWidth = Math.max(1, 4 * p); ctx.beginPath(); ctx.moveTo(x, y - h * 0.72); ctx.lineTo(x2, y2 - h2 * 0.72); ctx.moveTo(x, y - h * 0.4); ctx.lineTo(x2, y2 - h2 * 0.4); ctx.stroke();
        ctx.fillStyle = '#8a4a2b'; ctx.fillRect(x - wd / 2, y - h, wd, h); ctx.fillStyle = '#c0392b'; ctx.fillRect(x - wd * 0.8, y - h - 6 * p, wd * 1.6, 7 * p); ctx.globalAlpha = 1;
        brillo(x, y - h - 6 * p, 30 * p + 2, '255,205,110', 0.6 * a * (0.8 + 0.2 * Math.sin(S.t * 7 + idx)));
      }
    }
    // v12 · farolillo de CRISTAL (Cristales de Hielo): prisma facetado con brillo que titila; los retos conservan su color
    function cristalOrbe(x, y, r, p, pal) {
      const T = { x, y: y - r * 1.3 }, B = { x, y: y + r * 1.3 }, UL = { x: x - r * 0.82, y: y - r * 0.55 }, UR = { x: x + r * 0.82, y: y - r * 0.55 }, LL = { x: x - r * 0.82, y: y + r * 0.55 }, LR = { x: x + r * 0.82, y: y + r * 0.55 }, C = { x, y };
      const col = pal ? [pal.a, pal.a, pal.b, pal.c] : ['#f2fdff', '#c9f3ff', '#7fd3f6', '#3f8fd8'], caras = [[T, UL, C], [T, UR, C], [UL, LL, B, C], [UR, LR, B, C]];
      ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(1, 3 * p); ctx.strokeStyle = '#2a5a9a';
      caras.forEach((c, i) => { ctx.fillStyle = col[i]; ctx.beginPath(); ctx.moveTo(c[0].x, c[0].y); for (let k = 1; k < c.length; k++) ctx.lineTo(c[k].x, c[k].y); ctx.closePath(); ctx.fill(); ctx.stroke(); });
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = Math.max(1, 2 * p); ctx.beginPath(); ctx.moveTo(x - r * 0.5, y - r * 0.72); ctx.lineTo(x - r * 0.24, y - r * 0.2); ctx.stroke();
      ctx.strokeStyle = '#8fd0ff'; ctx.lineWidth = Math.max(1, 4 * p); ctx.beginPath(); ctx.moveTo(x, y + r * 1.3); ctx.lineTo(x, y + r * 1.72); ctx.stroke();
      ctx.fillStyle = '#e6fbff'; ctx.strokeStyle = '#2a5a9a'; ctx.lineWidth = Math.max(1, 2 * p); ctx.beginPath(); ctx.moveTo(x, y + r * 1.72); ctx.lineTo(x + r * 0.12, y + r * 1.88); ctx.lineTo(x, y + r * 2.04); ctx.lineTo(x - r * 0.12, y + r * 1.88); ctx.closePath(); ctx.fill(); ctx.stroke();
      const tw = 0.5 + 0.5 * Math.sin(S.t * 4 + x * 0.05), sx = x + r * 0.45, sy = y - r * 0.85, sz = r * (0.16 + 0.12 * tw);   // destello en cruz
      ctx.fillStyle = 'rgba(255,255,255,' + (0.6 + 0.4 * tw) + ')'; ctx.beginPath(); ctx.moveTo(sx, sy - sz * 1.8); ctx.lineTo(sx + sz * 0.3, sy - sz * 0.3); ctx.lineTo(sx + sz * 1.8, sy); ctx.lineTo(sx + sz * 0.3, sy + sz * 0.3); ctx.lineTo(sx, sy + sz * 1.8); ctx.lineTo(sx - sz * 0.3, sy + sz * 0.3); ctx.lineTo(sx - sz * 1.8, sy); ctx.lineTo(sx - sz * 0.3, sy - sz * 0.3); ctx.closePath(); ctx.fill();
    }
    function orbe(it, z) {
      const p = pz(z), x = W / 2 + (it.lane - 1) * LW * p, bob = Math.sin(S.t * 3 + it.lane * 1.7) * 6, y = yz(z) - (100 + bob) * p, r = (it.row.plaza ? 76 : 66) * p, row = it.row;
      if (it.tomado) return; let a = clamp((ZMAX - z) / 26, 0, 1); if (row.res) a *= 0.3; if (z < 0) a *= clamp(1 + z / 0.9, 0, 1); if (a <= 0) return;
      const hint = row.hint && it.ok && !row.res, pulso = hint ? 1 + 0.12 * Math.sin(S.t * 8) : 1, pod = !!row.poder, pal = row.reto ? PALR[row.reto] : null, oculto = row.reto === 'mem' && !row.res && z < MEM_OCULTA;
      if (!row.res && z > 0.4) brillo(x, yz(z), r * 1.9, hint && it.ok ? '90,255,150' : pod ? '200,140,255' : pal ? pal.g : '110,190,255', 0.3 * a);
      if (!row.res && !S.lite && z < 34 && z > 1) { for (let k = 1; k <= 3; k++) { const z2 = z + k * 2.6, p2 = pz(z2); brillo(W / 2 + (it.lane - 1) * LW * p2, yz(z2) - (100 + bob) * p2, 66 * p2 * 0.85, '255,190,90', a * 0.28 / k); } }
      ctx.save(); ctx.globalAlpha = a;
      ctx.strokeStyle = 'rgba(60,30,10,.85)'; ctx.lineWidth = Math.max(1, 3 * p); ctx.beginPath(); ctx.moveTo(x, y - r * 1.15); ctx.lineTo(x, y - r * 2.4); ctx.stroke();
      ctx.restore(); brillo(x, y, r * 2.2 * pulso, pod ? '210,150,255' : pal ? pal.g : '255,185,80', (oculto ? 0.3 : 0.7) * a);
      ctx.save(); ctx.globalAlpha = a;
      const cri = S.mundo === 4 && !pod; if (cri) cristalOrbe(x, y, r, p, pal);
      else { const b = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r * 1.1); b.addColorStop(0, pod ? '#f3e6ff' : pal ? pal.a : '#fff4c9'); b.addColorStop(0.55, pod ? '#b074f0' : pal ? pal.b : '#ffa63d'); b.addColorStop(1, pod ? '#5a2aa8' : pal ? pal.c : '#d4551c'); ctx.fillStyle = b; ctx.beginPath(); ctx.ellipse(x, y, r * 0.92, r * 1.08, 0, 0, 7); ctx.fill();
      ctx.lineWidth = Math.max(1, 3 * p); ctx.strokeStyle = '#8a2b0e'; ctx.stroke();
      ctx.strokeStyle = 'rgba(120,40,10,.35)'; ctx.lineWidth = Math.max(1, 2 * p); ctx.beginPath(); ctx.ellipse(x, y, r * 0.45, r * 1.08, 0, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.ellipse(x, y, r * 0.8, r * 1.08, 0, 0, 7); ctx.stroke();
      ctx.fillStyle = '#3a1a10'; ctx.strokeStyle = '#f0b43c'; ctx.lineWidth = Math.max(1, 2 * p); rr(x - r * 0.42, y - r * 1.2, r * 0.84, r * 0.24, r * 0.08); ctx.fill(); ctx.stroke(); rr(x - r * 0.42, y + r * 0.97, r * 0.84, r * 0.24, r * 0.08); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#ffcf5a'; ctx.lineWidth = Math.max(1, 4 * p); ctx.beginPath(); ctx.moveTo(x, y + r * 1.2); ctx.lineTo(x, y + r * 1.75); ctx.stroke(); ctx.fillStyle = '#ffcf5a'; ctx.beginPath(); ctx.arc(x, y + r * 1.8, r * 0.1, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#fff7de'; ctx.strokeStyle = hint ? '#35e07a' : '#b8741c'; ctx.lineWidth = Math.max(1.5, (hint ? 4.5 : 2.5) * p); rr(x - r * 0.78, y - r * 0.44, r * 1.56, r * 0.88, r * 0.2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#3a1d05'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = ''+Math.round(r * (String(oculto ? '?' : it.val).length > 2 ? 0.66 : 0.8)) + 'px ' + FUENTE; ctx.fillText(oculto ? '?' : it.val, x, y + r * 0.04);
      ctx.restore();
    }
    // Puerta baja: abertura libre de 165 px (la Sakura de pie mide ~215, deslizándose ~110) con vigas rojas, placa dorada y tejadillo
    function puerta(x, y, p, a) {
      const w = LW * 0.5, H1 = 165;
      ctx.save(); ctx.translate(x, y); ctx.scale(p, p); ctx.globalAlpha = a;
      [-1, 1].forEach(sg => { const px = sg * w, g = ctx.createLinearGradient(px - 9, 0, px + 9, 0); g.addColorStop(0, '#e24a3a'); g.addColorStop(0.5, '#b3261e'); g.addColorStop(1, '#7a1612');
        ctx.fillStyle = '#4a4455'; ctx.fillRect(px - 17, -22, 34, 22); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(px - 17, -22, 34, 4);
        ctx.fillStyle = g; ctx.fillRect(px - 9, -222, 18, 200); ctx.fillStyle = '#ffd35a'; ctx.fillRect(px - 10, -62, 20, 4); ctx.fillRect(px - 10, -150, 20, 3); });
      ctx.fillStyle = '#c0281f'; ctx.fillRect(-w - 14, -H1 - 18, 2 * w + 28, 18); ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fillRect(-w - 14, -H1 - 4, 2 * w + 28, 4); ctx.fillStyle = '#ffd35a'; ctx.fillRect(-w - 14, -H1 - 18, 2 * w + 28, 3);
      ctx.fillStyle = '#3a1218'; ctx.fillRect(-26, -H1 - 52, 52, 30); ctx.strokeStyle = '#ffd35a'; ctx.lineWidth = 3; ctx.strokeRect(-26, -H1 - 52, 52, 30); ctx.fillStyle = '#ffd35a'; ctx.beginPath(); ctx.arc(0, -H1 - 37, 6, 0, 7); ctx.fill();
      ctx.fillStyle = '#c0281f'; ctx.fillRect(-w - 24, -H1 - 76, 2 * w + 48, 22);
      ctx.fillStyle = '#2b1a24'; ctx.beginPath(); ctx.moveTo(-w - 52, -H1 - 78); ctx.lineTo(w + 52, -H1 - 78); ctx.lineTo(w + 34, -H1 - 104); ctx.lineTo(-w - 34, -H1 - 104); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd35a'; ctx.fillRect(-w - 52, -H1 - 80, 2 * w + 104, 3);
      ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(-w + 9, -H1, 2 * w - 18, 14);
      ctx.restore(); ctx.globalAlpha = 1;
    }
    const SKIN = {
      barril: { a: 'ob_barril', h: 120 }, caja: { a: 'ob_caja', h: 112 }, valla: { a: 'ob_valla', h: 104 }, roca: { a: 'ob_roca', h: 118 }, farol: { a: 'ob_farol', h: 92 },
      l_barril: { a: 'lv_barril', h: 120 }, l_caja: { a: 'lv_caja', h: 112 }, l_valla: { a: 'lv_valla', h: 106 },
      torii: { a: 'ob_torii', h: 300 }, viga: { a: 'ob_viga', h: 250, cuelga: 118 }, l_torii: { a: 'lv_torii', h: 236 }, puerta: { a: 'ob_puente', h: 340 }
    }; // los de «agacharse» dejan un hueco libre de unos 150 px (la Sumire deslizándose mide ~110)
    // v12 · guardián de mundo: sprite de frente en medio de la pista; tiembla al recibir un golpe, se balancea si fallas y se rinde (o se aparta) al terminar
    function guardianDib(it, z) {
      const im = IMG(ART.guard[it.m]); if (!listo(im) || z < -2) return;
      const p = pz(z), yb = yz(z), th = S.t - it.hit, tb = S.t - it.burla, tv = it.estado ? S.t - it.t1 : 0;
      let a = clamp((ZMAX - z) / 26, 0, 1), esc = 1 + 0.025 * Math.sin(S.t * 2.4), rot = 0, dx = 0, dy = 0;
      if (th < 0.35) { dx = Math.sin(th * 70) * 9 * (1 - th / 0.35); esc *= 1 - 0.07 * (1 - th / 0.35); }
      if (tb < 0.9) rot = Math.sin(tb * 13) * 0.07 * (1 - tb / 0.9);
      if (it.estado === 1) { a *= clamp(1 - tv / 1.1, 0, 1); dy = -tv * 90; esc *= 1 + tv * 0.3; rot = tv * 2.6; }
      else if (it.estado === 2) { a *= clamp(1 - tv / 1.3, 0, 1); dx = tv * tv * 130 * (it.m % 2 ? 1 : -1); }
      if (a <= 0.01) return;
      const wd = LW * 3.1 * p * esc, ht = wd * im.naturalHeight / im.naturalWidth, x = W / 2 + dx * p;
      brillo(x, yb - ht * 0.5 + dy * p, ht * 0.75, rgb(TEMAS[it.m].rb).slice(4, -1), 0.28 * a);
      ctx.save(); ctx.globalAlpha = a; ctx.translate(x, yb + dy * p); ctx.rotate(rot); ctx.drawImage(im, -wd / 2, -ht, wd, ht);
      if (th < 0.18) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * 0.55 * (1 - th / 0.18); ctx.drawImage(im, -wd / 2, -ht, wd, ht); }
      ctx.restore();
      if (!it.estado && z < 48) {   // barra de vida (3 corazones de energía)
        ctx.save(); ctx.globalAlpha = a; for (let i = 0; i < 3; i++) { const bx = x + (i - 1) * 34 * p * 2.2, by = yb - ht - 8 * p; ctx.fillStyle = i < it.hp ? '#ff4a5a' : 'rgba(20,10,40,.7)'; ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1, 2 * p); rr(bx - 15 * p * 2, by - 7 * p * 2, 30 * p * 2, 14 * p * 2, 6 * p * 2); ctx.fill(); ctx.stroke(); } ctx.restore();
      }
    }
    // v12 · hueco del puente: un tramo del camino que falta (se ve el abismo con un brillo del color del mundo). Se salta con ↑.
    function huecoDib(it, z) {
      // Hueco del puente dibujado en perspectiva real (sin sprite plano): abismo en trapecio, pared vertical del borde lejano
      // (se ve porque la cámara mira desde atrás y arriba) y tablones rotos en los dos labios, más grandes cuanto más cerca.
      const zA = Math.max(it.d - 2.1 - S.dist, -3), zB = Math.min(it.d + 2.1 - S.dist, ZMAX - 1); if (zB <= zA || zB < -3) return;
      const a = clamp((ZMAX - z) / 26, 0, 1), bor = TEMAS[S.mundo].rb, cx = it.lane - 1;
      const pN = pz(zA), pF = pz(zB), yN = yz(zA), yF = yz(zB), wN = LW * 1.13 * pN, wF = LW * 1.13 * pF, xN = W / 2 + cx * LW * pN, xF = W / 2 + cx * LW * pF;
      const rd = k => { const x = Math.sin(it.d * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
      ctx.save(); ctx.globalAlpha = a;
      // 1) abismo: trapecio que se oscurece hacia el fondo
      const ga = ctx.createLinearGradient(0, yF, 0, yN); ga.addColorStop(0, '#34165a'); ga.addColorStop(0.5, '#13072b'); ga.addColorStop(1, '#05010c');
      ctx.fillStyle = ga; ctx.beginPath(); ctx.moveTo(xN - wN / 2, yN); ctx.lineTo(xF - wF / 2, yF); ctx.lineTo(xF + wF / 2, yF); ctx.lineTo(xN + wN / 2, yN); ctx.closePath(); ctx.fill();
      // 2) pared vertical del borde de enfrente (cara de los tablones y vigas rotas que caen al vacío)
      const hF = Math.min((yN - yF) * 0.85, 110 * pF + 14), gw = ctx.createLinearGradient(0, yF, 0, yF + hF);
      gw.addColorStop(0, '#8a5630'); gw.addColorStop(0.3, '#55311c'); gw.addColorStop(1, 'rgba(19,7,43,0)');
      ctx.fillStyle = gw; ctx.fillRect(xF - wF / 2, yF, wF, hF);
      ctx.strokeStyle = 'rgba(14,5,24,.6)'; ctx.lineWidth = Math.max(1, 2.2 * pF);
      for (let k = 1; k < 6; k++) { const xx = xF - wF / 2 + wF * k / 6; ctx.beginPath(); ctx.moveTo(xx, yF); ctx.lineTo(xx, yF + hF * (0.45 + 0.45 * rd(k))); ctx.stroke(); }
      // 3) tablones colgando de la pared y una cuerda suelta
      ctx.fillStyle = '#7b4a26'; for (let k = 0; k < 3; k++) { const xx = xF - wF / 2 + wF * (0.18 + 0.32 * k + 0.08 * rd(k + 9)), l = hF * (0.4 + 0.4 * rd(k + 3)), ww = wF * 0.07; ctx.save(); ctx.translate(xx, yF + 2 * pF); ctx.rotate((rd(k + 5) - 0.5) * 0.3); ctx.fillRect(-ww / 2, 0, ww, l); ctx.restore(); }
      // 4) labios: extremos de tablones irregulares que entran al hueco (lejano hacia abajo, cercano hacia arriba)
      const NT = 7;
      for (let lado = 0; lado < 2; lado++) {
        const y0 = lado ? yN : yF, x0 = lado ? xN : xF, w0 = lado ? wN : wF, p0 = lado ? pN : pF, dir = lado ? -1 : 1;
        for (let k = 0; k < NT; k++) {
          const l = (5 + 15 * rd(k + (lado ? 40 : 0))) * p0, bx = x0 - w0 / 2 + w0 * k / NT, bw = w0 / NT - Math.max(1, 1.4 * p0);
          ctx.fillStyle = '#b97a3e'; ctx.fillRect(bx, Math.min(y0, y0 + dir * l), bw, Math.abs(l));
          ctx.fillStyle = '#e0a45e'; ctx.fillRect(bx, Math.min(y0, y0 + dir * l), bw, Math.max(1, 2.2 * p0));
          ctx.strokeStyle = 'rgba(30,12,12,.7)'; ctx.lineWidth = Math.max(1, 1.5 * p0); ctx.strokeRect(bx, Math.min(y0, y0 + dir * l), bw, Math.abs(l));
        }
      }
      ctx.restore();
      const zc = Math.max(it.d - S.dist, 0.5), pc = pz(zc);
      brillo(W / 2 + cx * LW * pc, yz(zc), 60 * pc + 6, rgb(bor).slice(4, -1), 0.3 * a * (0.8 + 0.2 * Math.sin(S.t * 5)));
      if (z < 40 && z > 2) { const pz2 = pz(z); ctx.fillStyle = '#ffe27a'; ctx.font = '' + Math.round(40 * pz2) + 'px ' + FUENTE; ctx.textAlign = 'center'; ctx.fillText('⬆', W / 2 + cx * LW * pz2, yz(z) - 70 * pz2); }
    }
    function muroDib(x, y, p, a) {
      const w = LW * 0.99 * p, h = 135 * p; ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#6a4f66'; ctx.fillRect(x - w / 2, y - h, w, h);
      ctx.strokeStyle = 'rgba(20,8,30,.55)'; ctx.lineWidth = Math.max(1, 2 * p);
      for (let r = 0; r < 5; r++) { const yy = y - h * (r + 1) / 5, off = r % 2 ? w / 6 : 0; ctx.beginPath(); ctx.moveTo(x - w / 2, yy); ctx.lineTo(x + w / 2, yy); for (let c = 0; c < 3; c++) { const xx = x - w / 2 + off + c * w / 3; ctx.moveTo(xx, yy); ctx.lineTo(xx, yy + h / 5); } ctx.stroke(); }
      ctx.fillStyle = '#c0392b'; ctx.fillRect(x - w / 2, y - h - 7 * p, w, 9 * p); ctx.restore();
    }
    function fuegoDib(it, z, x, y, p) {
      if (it.vd && z > 36) return; const a = clamp((ZMAX - z) / 26, 0, 1) * (it.vd ? clamp((36 - z) / 3, 0, 1) : 1), r = 36 * p * (1 + 0.08 * Math.sin(S.t * 20 + it.d)), yy = y - 50 * p;
      ctx.save(); ctx.globalAlpha = a * 0.3; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(x, y, r * 1.1, r * 0.32, 0, 0, 7); ctx.fill();
      for (let k = 3; k >= 1; k--) { const z2 = z + k * 2.2, p2 = pz(z2); ctx.globalAlpha = a * 0.3 / k; ctx.fillStyle = '#ff7a2a'; ctx.beginPath(); ctx.arc(W / 2 + (it.lane - 1) * LW * p2, yz(z2) - 50 * p2, 30 * p2, 0, 7); ctx.fill(); }
      ctx.restore(); brillo(x, yy, r * 2.6, '255,120,40', 0.7 * a);
      ctx.save(); ctx.globalAlpha = a; const g = ctx.createRadialGradient(x - r * 0.2, yy - r * 0.2, r * 0.1, x, yy, r); g.addColorStop(0, '#fff6c0'); g.addColorStop(0.5, '#ff9a2a'); g.addColorStop(1, '#d4300e'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, yy, r, 0, 7); ctx.fill(); ctx.restore();
    }
    function estrella(x, y, r, rot, fill, lw) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.beginPath(); for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * 0.38 : r, an = i * Math.PI / 4; ctx.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); }
      ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = '#2a2a44'; ctx.lineWidth = lw; ctx.stroke(); ctx.restore();
    }
    function shuDib(it, z) {
      if (it.roto || z < -2) return; const p = pz(z), x = W / 2 + (it.x - 1) * LW * p, y = yz(z) - 46 * p, a = clamp((ZMAX - z) / 26, 0, 1), r = 34 * p;
      ctx.save(); ctx.globalAlpha = a * 0.28; ctx.fillStyle = '#ff4a4a'; ctx.fillRect(W / 2 - LW * 1.75 * p, yz(z) - 2 * p, LW * 3.5 * p, 4 * p);
      ctx.globalAlpha = a * 0.3; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(x, yz(z), r * 0.9, r * 0.28, 0, 0, 7); ctx.fill();
      if (it.act) for (let k = 3; k >= 1; k--) { ctx.globalAlpha = a * 0.16 * (4 - k) / 3; estrella(x - it.dir * k * 22 * p, y, r * 0.9, it.rot - k * 0.4, '#cfd8ff', 1); }
      ctx.restore(); brillo(x, y, r * 2.2, '255,90,90', 0.5 * a);
      ctx.save(); ctx.globalAlpha = a; estrella(x, y, r, it.rot, '#d8def8', Math.max(1, 2.5 * p)); ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.arc(x, y, r * 0.18, 0, 7); ctx.fill(); ctx.restore();
    }
    function vigaDib(it, z) {
      if (it.roto || z < -2) return; const p = pz(z), x = W / 2 + (it.lane - 1) * LW * p, y = yz(z), a = clamp((ZMAX - z) / 26, 0, 1);
      if (!it.suelo) {
        ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(255,40,40,' + (0.3 + 0.2 * Math.sin(S.t * 10)) + ')'; ctx.beginPath(); ctx.ellipse(x, y, LW * 0.46 * p, 15 * p, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = 'rgba(255,80,80,.9)'; ctx.lineWidth = Math.max(1, 3 * p); ctx.stroke();
        if (!it.cayo) { ctx.fillStyle = '#ffdede'; ctx.font = ''+Math.round(44 * p) + 'px ' + FUENTE; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('⚠', x, y - 40 * p); }
        ctx.restore();
      }
      if (it.cayo) {
        const f = clamp((S.t - it.tc) / 0.28, 0, 1), off = (1 - f * f) * 420 * p, w = LW * 0.5 * p, h = 165 * p;
        ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#7a4a2a'; ctx.fillRect(x - w / 2, y - h - off, w, h); ctx.fillStyle = '#d4a63c';
        ctx.fillRect(x - w / 2 - 3 * p, y - h - off + h * 0.15, w + 6 * p, 12 * p); ctx.fillRect(x - w / 2 - 3 * p, y - h - off + h * 0.7, w + 6 * p, 12 * p);
        ctx.strokeStyle = '#2d1608'; ctx.lineWidth = Math.max(1, 2 * p); ctx.strokeRect(x - w / 2, y - h - off, w, h); ctx.restore();
      }
    }
    function platDib(it) {
      const zA = it.d - S.dist, zB = it.hasta - S.dist;
      for (let zz = Math.min(zB, ZMAX - 1); zz >= Math.max(zA, -3); zz -= 1.3) {
        const p = pz(zz), x = W / 2 + (it.lane - 1) * LW * p, yg = yz(zz), y = yg - PLAT_H * p, a = clamp((ZMAX - zz) / 26, 0, 1) * clamp((zz + 3) / 3, 0, 1);
        ctx.globalAlpha = a * 0.22; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(x, yg, LW * 0.45 * p, 9 * p, 0, 0, 7); ctx.fill();
        ctx.globalAlpha = a; ctx.fillStyle = '#b9cdf0'; for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.ellipse(x + k * 34 * p, y + 22 * p, 40 * p, 20 * p, 0, 0, 7); ctx.fill(); }
        ctx.fillStyle = '#f6f9ff'; for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.ellipse(x + k * 34 * p, y + (k ? 15 : 10) * p, 40 * p, 20 * p, 0, 0, 7); ctx.fill(); }
      }
      ctx.globalAlpha = 1;
      const zm = clamp((zA + zB) / 2, 0.5, ZMAX - 2); if (zB > 0) brillo(W / 2 + (it.lane - 1) * LW * pz(zm), yz(zm) - PLAT_H * pz(zm), 120 * pz(zm), '200,230,255', 0.35);
      if (zA > 2 && zA < 42) {
        const p = pz(zA), tx = W / 2 + (it.lane - 1) * LW * p, ty = yz(zA) - (PLAT_H + 70) * p;
        ctx.save(); ctx.globalAlpha = clamp((ZMAX - zA) / 26, 0, 1); ctx.fillStyle = '#bfe6ff'; ctx.strokeStyle = 'rgba(10,5,30,.9)'; ctx.lineWidth = Math.max(1, 5 * p); ctx.font = ''+Math.round(30 * p) + 'px ' + FUENTE; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.strokeText('⬆ ☁️ ¡SALTA!', tx, ty); ctx.fillText('⬆ ☁️ ¡SALTA!', tx, ty); ctx.restore();
      }
    }
    function oroDib(it) {
      const zA = Math.max(it.d - S.dist, -2), zB = Math.min(it.hasta - S.dist, ZMAX - 2); if (zB <= zA) return;
      const pa = pz(zA), pb = pz(zB), xa = W / 2 + (it.lane - 1) * LW * pa, xb = W / 2 + (it.lane - 1) * LW * pb, wa = LW * 0.46 * pa, wb = LW * 0.46 * pb, ya = yz(zA), yb = yz(zB);
      ctx.save(); const g = ctx.createLinearGradient(0, yb, 0, ya); g.addColorStop(0, 'rgba(255,226,120,0)'); g.addColorStop(1, 'rgba(255,214,90,' + (0.38 + 0.1 * Math.sin(S.t * 6)) + ')');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(xa - wa, ya); ctx.lineTo(xa + wa, ya); ctx.lineTo(xb + wb, yb); ctx.lineTo(xb - wb, yb); ctx.closePath(); ctx.fill();
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,240,170,.8)';
      for (let i = 0; i < 10; i++) { const zz = zA + ((i * 7.3 + S.t * 14) % Math.max(1, zB - zA)), pp = pz(zz); ctx.beginPath(); ctx.arc(W / 2 + (it.lane - 1) * LW * pp + Math.sin(i * 3 + S.t * 4) * 30 * pp, yz(zz) - (30 + 40 * ((S.t * 1.5 + i * 0.37) % 1)) * pp, 3.5 * pp + 1, 0, 7); ctx.fill(); }
      ctx.restore();
    }
    function jefeDib() {
      const V = window.VILLAIN_MANIFEST, zb = 38, p = pz(zb), alpha = (S.jefeHp > 0 || S.jefeDerr < 0) ? 1 : clamp(1 - (S.t - S.jefeDerr) / 1.2, 0, 1); if (alpha <= 0) return;
      const x = W / 2 + (S.jefeX - 1) * LW * p * 1.3, yb = yz(zb) - 20 * p + Math.sin(S.t * 2.2) * 8 * p;
      const carga = S.items.some(i => i.k === 'obs' && i.vd && !i.roto && !i.act && i.d - S.dist < 52 && i.d - S.dist > 0);
      ctx.save(); ctx.globalAlpha = alpha * ((S.jefeFlash > 0 && Math.floor(S.t * 20) % 2) ? 0.45 : 1);
      brillo(x, yb - 160 * p, 280 * p, carga ? '255,80,60' : '150,40,255', (carga ? 0.55 : 0.4) + 0.1 * Math.sin(S.t * 6));
      const fr = V && V.walk && V.walk.length > 6 ? V.walk.slice(5) : null; let hecho = false;
      if (fr) { const f = fr[Math.floor(S.t * 16) % fr.length], im = IMG('assets/characters/villain/' + f.file); if (listo(im)) { const k = 3.7 * p; ctx.translate(x, yb); if ((S.jefeDir || 1) < 0) ctx.scale(-1, 1); ctx.drawImage(im, -f.ax * k, -f.ay * k, f.w * k, f.h * k); hecho = true; } }
      if (!hecho) { ctx.font = Math.round(300 * p) + 'px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText('👹', x, yb); }
      ctx.restore();
    }
    function jefeBarra() {
      const w = 300, x = (W - w) / 2, y = 226, hp = S.jefeHp / 3;
      ctx.save(); ctx.fillStyle = 'rgba(10,5,30,.8)'; rr(x - 4, y - 4, w + 8, 30, 15); ctx.fill(); ctx.strokeStyle = '#c9a0ff'; ctx.lineWidth = 3; ctx.stroke();
      if (hp > 0) { const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, '#ff3d6a'); g.addColorStop(1, '#ff9a3d'); ctx.fillStyle = g; rr(x, y, w * hp, 22, 11); ctx.fill(); }
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '16px ' + FUENTE; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(10,5,30,.95)';
      const t = '👹 REY DEL CAOS · ' + S.jefeHp + '/3'; ctx.strokeText(t, W / 2, y + 12); ctx.fillText(t, W / 2, y + 12); ctx.restore();
    }
    function comboHud() {
      if (S.mult > 1 || S.combo >= 3) {
        const pul = 1 + 0.22 * clamp(S.multPulso / 0.6, 0, 1), col = ['#ffe27a', '#ffe27a', '#ffb347', '#ff8a3d', '#ff5a5a', '#ff3d9a'][S.mult];
        ctx.save(); ctx.translate(W - 16, 80); ctx.scale(pul, pul); ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(10,5,30,.92)'; ctx.font = '34px ' + FUENTE;
        const t = S.mult > 1 ? '🔥 ×' + S.mult : '✨ ' + S.combo;
        if (S.mult > 1) { const tw = ctx.measureText(t).width, n = 5 + S.mult * 2; ctx.save();
          for (let i = 0; i < n; i++) { const ph = (S.t * 1.7 + i * 0.31) % 1, fx = -tw * ((i + 0.5) / n) + Math.sin(S.t * 6 + i) * 3, fy = 12 - ph * (26 + 9 * S.mult), r = (13 + 3.2 * S.mult) * (1 - ph * 0.75), g = ctx.createRadialGradient(fx, fy, 0, fx, fy, r);
            g.addColorStop(0, 'rgba(255,245,170,' + (1 * (1 - ph * 0.6)).toFixed(2) + ')'); g.addColorStop(0.5, 'rgba(255,120,30,' + (0.85 * (1 - ph * 0.6)).toFixed(2) + ')'); g.addColorStop(1, 'rgba(255,60,20,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(fx, fy, r, 0, 7); ctx.fill(); } ctx.restore(); }
        ctx.strokeText(t, 0, 0); ctx.fillStyle = col; ctx.fillText(t, 0, 0);
        ctx.font = '15px ' + FUENTE; ctx.lineWidth = 4; ctx.strokeText('COMBO ' + S.combo, 0, 24); ctx.fillStyle = '#fff'; ctx.fillText('COMBO ' + S.combo, 0, 24);
        const f = clamp(S.comboT / 3, 0, 1); ctx.fillStyle = 'rgba(10,5,30,.7)'; ctx.fillRect(-96, 36, 96, 7); ctx.fillStyle = col; ctx.fillRect(-96, 36, 96 * f, 7); ctx.restore();
      }
      if (S.vientoAv && S.viento) { ctx.save(); ctx.globalAlpha = 0.6 + 0.4 * Math.sin(S.t * 18); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '64px ' + FUENTE; ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(10,5,30,.9)'; const tx = S.viento.dir < 0 ? '⟵ 🌪' : '🌪 ⟶'; ctx.strokeText(tx, W / 2, 520); ctx.fillStyle = '#cfe8ff'; ctx.fillText(tx, W / 2, 520); ctx.restore(); }
    }
    function oscuroDib() {
      const k = S.oscuro; if (k <= 0.02) return;
      ctx.save(); const cx = W / 2 + (S.px - 1) * LW * 0.35, cy = PY - 170, g = ctx.createRadialGradient(cx, cy, 100, cx, cy, 380);
      g.addColorStop(0, 'rgba(3,2,16,0)'); g.addColorStop(1, 'rgba(3,2,16,' + (0.96 * k).toFixed(3) + ')'); ctx.fillStyle = g; ctx.fillRect(-200, -200, W + 400, H + 400); ctx.restore();
      for (const it of S.items) {   // luciérnagas: marcan el camino de monedas
        if (it.k !== 'coin' || it.tomada) continue; const z = it.d - S.dist; if (z < -1 || z > 50) continue;
        const p = pz(z), x = W / 2 + (it.lane - 1) * LW * p + Math.sin(S.t * 3 + it.d) * 8 * p, y = yz(z) - (46 + it.h) * p - 10 * p * Math.sin(S.t * 4 + it.d);
        brillo(x, y, 26 * p + 8, '200,255,140', 0.85 * k);
      }
    }
    function obstaculo(it, z) {
      if (it.roto) return; const p = pz(z), x = W / 2 + (it.lane - 1) * LW * p, y = yz(z), a = clamp((ZMAX - z) / 26, 0, 1), sk = SKIN[it.skin] || SKIN.barril;
      if (it.tipo === 'fuego') { fuegoDib(it, z, x, y, p); return; }
      if (it.tipo === 'hueco') { huecoDib(it, z); return; }
      ctx.fillStyle = 'rgba(0,0,0,.33)'; ctx.beginPath(); ctx.ellipse(x, y, LW * 0.42 * p, 12 * p, 0, 0, 7); ctx.fill();
      if (it.tipo === 'muro') { muroDib(x, y, p, a); return; }
      if (it.tipo === 'bajo') { spr(IMG(ART[sk.a]), it.lane - 1, z, sk.h); if (z < 40 && z > 2) { ctx.fillStyle = '#ffe27a'; ctx.font = ''+Math.round(40 * p) + 'px ' + FUENTE; ctx.textAlign = 'center'; ctx.fillText('⬆', x, y - (sk.h + 30) * p); } }
      else {
        let top = 290;
        if (sk.proc) puerta(x, y, p, a);
        else { const im = IMG(ART[sk.a]); if (listo(im)) { const ht = sk.h * p, wd = ht * im.naturalWidth / im.naturalHeight; ctx.globalAlpha = a; ctx.drawImage(im, x - wd / 2, y - (sk.cuelga || 0) * p - ht, wd, ht); ctx.globalAlpha = 1; } top = sk.h + (sk.cuelga || 0) + 24; }
        if (z < 40 && z > 2) { ctx.fillStyle = '#7fe3ff'; ctx.font = ''+Math.round(40 * p) + 'px ' + FUENTE; ctx.textAlign = 'center'; ctx.fillText('⬇', x, y - top * p); }
      }
    }
    // El portal se dibuja en dos partes: 'alto' (arco, pilares, rótulo) y 'suelo' (escalera, rocas, plantas). Así la Sakura pisa los peldaños (suelo va ANTES que ella)
    // y pasa por debajo del arco (alto va DESPUÉS). La escalera no está centrada en el sprite: es la heroína quien se acomoda sobre ella (ver escaleraInfo).
    // v11 · la pregunta cuelga del arco como un pergamino (dos varas, cuerdas y papel) y se ve crecer al acercarse
    function pergaminoDib(x, yTop, wd, p, txt, a) {
      const w = wd * 0.5, h = w * 0.4, x0 = x - w / 2, vara = Math.max(3, 9 * p), balanceo = Math.sin(S.t * 1.3) * 2 * p;
      ctx.save(); ctx.globalAlpha = a * 0.95; ctx.translate(balanceo, 0);
      ctx.strokeStyle = '#6b3b22'; ctx.lineWidth = Math.max(1, 3 * p); ctx.beginPath(); ctx.moveTo(x0 + w * 0.12, yTop - h * 0.3); ctx.lineTo(x0 + w * 0.12, yTop); ctx.moveTo(x0 + w * 0.88, yTop - h * 0.3); ctx.lineTo(x0 + w * 0.88, yTop); ctx.stroke();
      const g = ctx.createLinearGradient(0, yTop, 0, yTop + h); g.addColorStop(0, '#fff3cf'); g.addColorStop(1, '#ecd18c'); ctx.fillStyle = g; ctx.fillRect(x0 + 3 * p, yTop, w - 6 * p, h);
      ctx.fillStyle = '#b3261e'; rr(x0 - 4 * p, yTop - vara * 0.5, w + 8 * p, vara, vara / 2); ctx.fill(); rr(x0 - 4 * p, yTop + h - vara * 0.5, w + 8 * p, vara, vara / 2); ctx.fill();
      ctx.fillStyle = '#ffd35a'; [x0 - 6 * p, x0 + w + 6 * p].forEach(cx => { ctx.beginPath(); ctx.arc(cx, yTop, vara * 0.55, 0, 7); ctx.arc(cx, yTop + h, vara * 0.55, 0, 7); ctx.fill(); });
      let fs = Math.round(34 * p * 1.3); ctx.font = ''+fs + 'px ' + FUENTE; const mw = ctx.measureText(txt).width; if (mw > w * 0.86) { fs = Math.max(6, Math.floor(fs * w * 0.86 / mw)); ctx.font = ''+fs + 'px ' + FUENTE; }
      ctx.fillStyle = '#4a2410'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x, yTop + h / 2 + 1);
      ctx.restore(); ctx.globalAlpha = 1;
    }
    function portalDib(it, z, parte) {
      const p = pz(z), im = IMG(ART.portal), y = yz(z); if (!listo(im) || z < -3) return; parte = parte || 'todo';
      const wd = RW * 2.05 * p, ht = wd * im.naturalHeight / im.naturalWidth, x = W / 2, a = clamp((ZMAX - z) / 26, 0, 1), col = it.final ? '255,226,120' : it.poder ? '210,150,255' : it.reto ? PALR[it.reto].g : '170,230,255';
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const gs = ctx.createRadialGradient(x, y, 0, x, y, wd * 0.6); gs.addColorStop(0, 'rgba(' + col + ',' + (0.5 * a) + ')'); gs.addColorStop(1, 'rgba(' + col + ',0)');
      ctx.save(); ctx.translate(0, 0); ctx.scale(1, 0.28); ctx.translate(0, y / 0.28 - y); ctx.fillStyle = gs; ctx.beginPath(); ctx.arc(x, y, wd * 0.6, 0, 7); ctx.fill(); ctx.restore();
      const pul = 0.75 + 0.25 * Math.sin(S.t * 3), gb = ctx.createLinearGradient(0, y - ht, 0, 0); gb.addColorStop(0, 'rgba(' + col + ',' + (0.4 * a * pul) + ')'); gb.addColorStop(1, 'rgba(' + col + ',0)');
      ctx.fillStyle = gb; ctx.fillRect(x - wd * 0.28, 0, wd * 0.56, y - ht + 4); ctx.restore();
      ctx.globalAlpha = a;
      { const nw = im.naturalWidth, nh = im.naturalHeight, sc = wd / nw, corte = Math.round(nh * PORT.corte / PORT.h), dx = 0;
        if (parte !== 'suelo') ctx.drawImage(im, 0, 0, nw, corte, x - wd / 2, y - ht, wd, corte * sc);
        if (parte !== 'alto') ctx.drawImage(im, 0, corte, nw, nh - corte, x - wd / 2 + dx, y - ht + corte * sc, wd, (nh - corte) * sc); }
      if (parte === 'suelo') { ctx.globalAlpha = 1; return; }
      const bw = wd * 0.8, bh = 46 * p * 1.6, by = y - ht - bh * 0.55; ctx.fillStyle = 'rgba(20,10,40,.88)'; rr(x - bw / 2, by, bw, bh, 12 * p); ctx.fill(); ctx.lineWidth = 3 * p; ctx.strokeStyle = '#ffe27a'; ctx.stroke();
      ctx.fillStyle = '#ffe27a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = ''+Math.round(34 * p) + 'px ' + FUENTE; ctx.fillText(it.txt, x, by + bh / 2); ctx.globalAlpha = 1;
      if (it.arco && it.q && z > -1.5) pergaminoDib(x, y - ht * 0.62, wd, p, it.q, a);
    }
    function cajaDib(it, z) {
      if (it.tomado || z < -2) return; const p = pz(z), a = clamp((ZMAX - z) / 26, 0, 1), x = W / 2 + (it.lane - 1) * LW * p, y = yz(z) - (50 + (it.h || 0) + 8 * Math.sin(S.t * 4 + it.d)) * p, r = 34 * p, im = IMG(ART.pu_caja);
      brillo(x, y, r * 2.6, '190,140,255', 0.6 * a); ctx.globalAlpha = a;
      if (listo(im)) { const hh = r * 2.7, ww = hh * im.naturalWidth / im.naturalHeight; ctx.drawImage(im, x - ww / 2, y - hh / 2, ww, hh); }
      else { ctx.fillStyle = '#7a3fd0'; ctx.strokeStyle = '#ffd35a'; ctx.lineWidth = Math.max(1.5, 3 * p); rr(x - r, y - r, r * 2, r * 2, r * 0.22); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = ''+Math.round(r * 1.2) + 'px ' + FUENTE; ctx.fillText('?', x, y + r * 0.06); }
      ctx.globalAlpha = 1;
    }
    function trampDib(it, z) {
      if (z < -3) return; const p = pz(z), x = W / 2 + (it.lane - 1) * LW * p, y = yz(z);
      ctx.fillStyle = 'rgba(0,0,0,.33)'; ctx.beginPath(); ctx.ellipse(x, y, LW * 0.4 * p, 11 * p, 0, 0, 7); ctx.fill(); spr(IMG(ART.ob_tramp), it.lane - 1, z, 84);
      if (!it.tomado && z < 40 && z > 2) { ctx.fillStyle = '#ffe27a'; ctx.font = ''+Math.round(34 * p) + 'px ' + FUENTE; ctx.textAlign = 'center'; ctx.fillText('⬆⬆', x, y - 118 * p); }
    }
    function vidaDib(it, z) {
      if (it.tomado || z < -2) return; const p = pz(z), a = clamp((ZMAX - z) / 26, 0, 1), x = W / 2 + (it.lane - 1) * LW * p, y = yz(z) - (74 + 9 * Math.sin(S.t * 4 + it.d)) * p, im = IMG(ART.pu_vida);
      brillo(x, y, 70 * p, '255,150,200', 0.55 * a); if (!listo(im)) return; ctx.globalAlpha = a; const hh = 64 * p * (1 + 0.05 * Math.sin(S.t * 8)), ww = hh * im.naturalWidth / im.naturalHeight; ctx.drawImage(im, x - ww / 2, y - hh / 2, ww, hh); ctx.globalAlpha = 1;
    }
    // farolillo dorado: dibujado con formas (sin imágenes nuevas), brilla y flota para que se vea desde lejos
    function farDib(it, z) {
      if (it.tomado || z < -2) return;
      const p = pz(z), a = clamp((ZMAX - z) / 26, 0, 1), x = W / 2 + (it.lane - 1) * LW * p, bob = Math.sin(S.t * 3 + it.d) * 6, y = yz(z) - (46 + it.h + bob) * p, r = 36 * p;
      brillo(x, y, r * 3.4, '255,200,80', (0.5 + 0.2 * Math.sin(S.t * 6)) * a);
      ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y);
      ctx.strokeStyle = '#8a5a12'; ctx.lineWidth = Math.max(1, 2.5 * p); ctx.beginPath(); ctx.moveTo(0, -r * 2.2); ctx.lineTo(0, -r * 1.2); ctx.stroke();
      ctx.fillStyle = '#b8741a'; ctx.fillRect(-r * 0.55, -r * 1.25, r * 1.1, r * 0.28); ctx.fillRect(-r * 0.5, r * 0.98, r, r * 0.24);
      const g = ctx.createRadialGradient(0, -r * 0.15, r * 0.1, 0, 0, r * 1.15); g.addColorStop(0, '#fffbd0'); g.addColorStop(0.55, '#ffd24a'); g.addColorStop(1, '#d9820f');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.85, r * 1.05, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(140,70,0,.55)'; ctx.lineWidth = Math.max(1, 1.6 * p); [0.38, 0.72].forEach(k => { ctx.beginPath(); ctx.ellipse(0, 0, r * 0.85 * k, r * 1.05, 0, 0, 7); ctx.stroke(); });
      ctx.strokeStyle = '#e0451f'; ctx.lineWidth = Math.max(1, 3 * p); ctx.beginPath(); ctx.moveTo(0, r * 1.2); ctx.lineTo(0, r * 1.75); ctx.stroke();
      ctx.fillStyle = '#e0451f'; ctx.beginPath(); ctx.ellipse(0, r * 1.8, r * 0.16, r * 0.3, 0, 0, 7); ctx.fill();
      if (!S.lite) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 3; i++) { const an = S.t * 2 + i * 2.1, sx = Math.cos(an) * r * 1.5, sy = Math.sin(an * 1.3) * r * 1.2, sr = r * 0.2 * (0.6 + 0.4 * Math.sin(S.t * 8 + i)); ctx.beginPath(); ctx.moveTo(sx, sy - sr); ctx.lineTo(sx + sr * 0.25, sy); ctx.lineTo(sx, sy + sr); ctx.lineTo(sx - sr * 0.25, sy); ctx.fill(); } }
      ctx.restore();
    }
    function cofreDib(it, z) {
      if (z < -3) return; const p = pz(z), a = clamp((ZMAX - z) / 26, 0, 1), x = W / 2 + (it.lane - 1) * LW * p, y = yz(z), abierto = it.tomado, im = IMG(abierto ? ART.pu_cofreAb : ART.pu_cofre);
      ctx.fillStyle = 'rgba(0,0,0,.33)'; ctx.beginPath(); ctx.ellipse(x, y, LW * 0.36 * p, 11 * p, 0, 0, 7); ctx.fill();
      if (!abierto) brillo(x, y - 50 * p, 90 * p, '255,215,110', (0.35 + 0.15 * Math.sin(S.t * 5)) * a);
      if (!listo(im)) return; ctx.globalAlpha = a; const hh = (abierto ? 116 : 98) * p, ww = hh * im.naturalWidth / im.naturalHeight; ctx.drawImage(im, x - ww / 2, y - hh, ww, hh); ctx.globalAlpha = 1;
    }
    function nubeDib(it, z) {
      if (it.pasado && z < -2) return; const p = pz(z), a = clamp((ZMAX - z) / 26, 0, 1), x = W / 2, y = yz(z), wd = RW * 2.1 * p; if (z < -3) return;
      brillo(x, y - 60 * p, wd * 0.55, '180,225,255', 0.5 * a); ctx.globalAlpha = a * 0.95; ctx.fillStyle = '#ffffff';
      for (let k = -4; k <= 4; k++) { ctx.beginPath(); ctx.arc(x + k * wd / 9, y - (36 + (k % 2 ? 16 : 0)) * p, (30 + (4 - Math.abs(k)) * 4) * p, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#7fd0ff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = ''+Math.round(34 * p) + 'px ' + FUENTE; ctx.fillText('☁️ TABLA VOLADORA', x, y - 120 * p); ctx.globalAlpha = 1;
    }
    function monedaDib(it, z) {
      if (it.tomada || z < -2) return; const p = pz(z), a = clamp((ZMAX - z) / 26, 0, 1), ln = (S.iman > 0 && Math.abs(it.lane - S.px) <= 1.7) ? it.lane + (S.px - it.lane) * clamp(1 - z / 16, 0, 1) : it.lane, x = W / 2 + (ln - 1) * LW * p, y = yz(z) - (46 + it.h) * p;
      const tp = it.tipo, r = (tp === 'bolsa' ? 44 : tp === 'shuriken' ? 30 : tp === 'gema' ? 33 : tp === 'racha' ? 31 : tp === 'oro' ? 31 : 25) * p * (tp === 'racha' ? 1 + 0.06 * Math.sin(S.t * 7) : 1);
      const im = IMG(tp === 'shuriken' ? ART.shuriken : tp === 'gema' ? ART.gema : tp === 'bolsa' ? ART.bolsa : tp === 'racha' ? ART.coinRacha : ART.coin[Math.floor(S.t * 8 + it.d * 0.7) % 4]);
      brillo(x, y, r * (tp === 'oro' ? 2.4 : 1.9), tp === 'gema' ? '190,120,255' : tp === 'oro' ? '255,236,130' : '255,210,90', (tp === 'oro' ? 0.7 : 0.45) * a); ctx.globalAlpha = a;
      if (listo(im)) { const hh = r * 2, ww = hh * im.naturalWidth / im.naturalHeight; if (tp === 'shuriken') { ctx.save(); ctx.translate(x, y); ctx.rotate(S.t * 6 + it.d); ctx.drawImage(im, -ww / 2, -hh / 2, ww, hh); ctx.restore(); } else ctx.drawImage(im, x - ww / 2, y - hh / 2, ww, hh); } else { ctx.fillStyle = '#ffd35a'; ctx.beginPath(); ctx.arc(x, y, r * 0.8, 0, 7); ctx.fill(); }
      const gl = (S.t * 0.55 + it.d * 0.137) % 1; if (!tp && !S.lite && gl < 0.14) { const k = Math.sin(gl / 0.14 * Math.PI), sr = r * 0.85 * k, gx = x - r * 0.28, gy = y - r * 0.34; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.beginPath(); ctx.moveTo(gx, gy - sr); ctx.lineTo(gx + sr * 0.2, gy - sr * 0.2); ctx.lineTo(gx + sr, gy); ctx.lineTo(gx + sr * 0.2, gy + sr * 0.2); ctx.lineTo(gx, gy + sr); ctx.lineTo(gx - sr * 0.2, gy + sr * 0.2); ctx.lineTo(gx - sr, gy); ctx.lineTo(gx - sr * 0.2, gy - sr * 0.2); ctx.closePath(); ctx.fill(); ctx.restore(); }
      ctx.globalAlpha = 1;
    }
    function patDib(it, z) {
      if (it.tomado || z < -3) return; const p = pz(z), a = clamp((ZMAX - z) / 26, 0, 1), x = W / 2 + (it.lane - 1) * LW * p, y = yz(z) - (46 + 10 * Math.sin(S.t * 5 + it.d)) * p;
      ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(p, p);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 105); g.addColorStop(0, 'rgba(255,150,220,.65)'); g.addColorStop(1, 'rgba(255,150,220,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 105, 0, 7); ctx.fill(); ctx.restore();
      ctx.rotate(-0.14 + 0.06 * Math.sin(S.t * 4 + it.d));
      ctx.fillStyle = '#e2208f'; [-46, 46].forEach(wx => { ctx.beginPath(); ctx.arc(wx, 24, 12, 0, 7); ctx.fill(); ctx.strokeStyle = '#4a0b32'; ctx.lineWidth = 3; ctx.stroke(); });
      ctx.fillStyle = '#241238'; rr(-72, -14, 144, 30, 15); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#ffd35a'; ctx.stroke();
      ctx.fillStyle = '#ff8fcf'; for (let i = 0; i < 5; i++) { const a2 = i * 1.2566; ctx.beginPath(); ctx.arc(Math.cos(a2) * 7, 1 + Math.sin(a2) * 7, 5, 0, 7); ctx.fill(); } ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.arc(0, 1, 3.4, 0, 7); ctx.fill();
      ctx.restore(); ctx.globalAlpha = 1;
    }
    // Zorro compañero (de espalda): corre al lado, se sienta a esperar en la plaza, salta si aciertas y señala cuando hay pista
    function pintaZorro(hx) {
      if (S.vuelo > 0) return; const lado = S.px < 1.15 ? 1 : -1; S.zx = S.zx == null ? lado : S.zx + (lado - S.zx) * 0.07;
      let nom, im, dy = 0; const hh = 128;
      if (S.celeb != null) nom = 'zo_celebra';
      else if (S.pista && S.t - S.pista.t0 < 2.2) nom = 'zo_senala';
      else if (S.alegre > 0) { nom = 'zo_salto'; dy = -Math.abs(Math.sin((S.t - S.alegreT) * 9)) * 26; }
      else if (S.espera) nom = 'zo_espera';
      else { im = IMG(ART.zo_run[Math.floor(S.tAnim * 10 + 2) % 4]); dy = -Math.abs(Math.sin(S.tAnim * 10 * 0.8)) * 5; }
      if (nom) im = IMG(ART[nom]); if (!listo(im)) return;
      const x = clamp(hx + S.zx * 108, 52, W - 52), y = PY + 26 + dy * 0, ww = hh * im.naturalWidth / im.naturalHeight;
      ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(x, PY + 26, ww * 0.34, 8, 0, 0, 7); ctx.fill();
      ctx.drawImage(im, x - ww / 2, y + dy - hh, ww, hh);
    }
    function pintaHeroeE(x, y, k, estado, alpha) {
      const clon = alpha != null && alpha < 1, sk = S.skate > 0 && !clon && estado !== 'hurt' && estado !== 'win'; let f, mir = false, inclina = true;
      if (estado === 'espera') { const L = fb('celebra'); f = L[6 + (Math.floor(S.t / 0.7) % 2)]; inclina = false; }
      else if (estado === 'win') {
        const L = fb('celebra'), seq = [0, 1, 2, 3, 4, 5, 4, 5, 4, 5, 4, 5]; f = L[seq[Math.min(seq.length - 1, Math.floor((S.t - (S.celeb != null ? S.celeb : S.alegreT)) / 0.2))]]; inclina = false;
      } else if (estado === 'vuelo' && fb('jump').length > 4) { f = fb('jump')[4]; inclina = true;
      } else if (sk && fb('patin').length >= 12) {   // patineta de ESPALDA real (assets/nivel3/heroe/sakura/patin_*): 6 cuadros de crucero, 2 curvas, ollie en 3 fases y agachada
        const L = fb('patin');
        if (estado === 'jump') { const q = clamp(S.jt / 0.68, 0, 0.99); f = L[q < 0.18 ? 8 : q < 0.8 ? 9 : 10]; }
        else if (estado === 'slide') f = L[11];
        else if (S.cambio && S.cambio.t > 0) { f = L[S.cambio.dir < 0 ? 7 : 6]; inclina = false; }
        else f = L[Math.floor(S.tAnim * 12) % 6];
      }
      else if (estado === 'run' && !clon && S.dash > 0 && fb('esquiva').length > 6) { f = fb('esquiva')[6]; }   // dash ninja: cuerpo lanzado hacia adelante
      else if (estado === 'run' && !clon && S.cambio && S.cambio.t > 0 && fb('carril').length >= 4) {
        const L = fb('carril'); f = L[[1, 2, 2, 3][Math.min(3, Math.floor((1 - S.cambio.t / 0.3) * 4))]]; mir = S.cambio.dir < 0; inclina = false; // las hojas se inclinan hacia la derecha; para la izquierda se voltean
      } else {
        const L = fb(estado === 'hurt' ? 'hurt' : estado === 'slide' ? 'esquiva' : estado === 'jump' ? 'jump' : 'run'), n = L.length; let i;
        if (estado === 'hurt') i = Math.floor(clamp((0.55 - S.hurt) / 0.55, 0, 0.99) * n);
        else if (estado === 'slide') i = [0, 1, 2, 2, 3][Math.floor(clamp((0.75 - S.slide) / 0.75, 0, 0.99) * 5)];   // entrar, ir bajo, mano al suelo, levantarse
        else if (estado === 'jump') i = Math.floor(clamp(S.jt / 0.68, 0, 0.99) * n);
        else i = Math.floor(S.tAnim * 10) % n;
        f = L[i];
      }
      if (!f) return; const im = IMG(HB.base + f.file); if (!listo(im)) return;
      ctx.save(); ctx.translate(x, y); ctx.globalAlpha = alpha == null ? 1 : alpha;
      if (inclina) ctx.rotate(clamp((S.tl - S.px) * 0.16, -0.2, 0.2));
      if (S._fx && !clon) { ctx.translate(0, S._fx.oy); ctx.scale(S._fx.sx, S._fx.sy); }
      if (mir) ctx.scale(-1, 1);
      if (!clon && !S.lite) { ctx.shadowColor = S.hurt > 0 ? 'rgba(255,70,70,.9)' : S.dash > 0 ? 'rgba(120,230,255,.9)' : S.escudo > 0 ? 'rgba(150,215,255,.8)' : S.racha >= 4 ? 'rgba(255,205,100,.85)' : 'rgba(255,130,205,.6)'; ctx.shadowBlur = 14; }   // luz de contorno que cambia con el estado
      ctx.drawImage(im, -f.ax * k, -f.ay * k, f.w * k, f.h * k); ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
      ctx.restore(); ctx.globalAlpha = 1;
    }
    function pintaHeroe(x, y, k, estado, flip, alpha) {
      if (HB) return pintaHeroeE(x, y, k, estado, alpha);
      ctx.save(); ctx.translate(x, y); ctx.globalAlpha = alpha == null ? 1 : alpha;
      if (S._fx && !(alpha != null && alpha < 1)) { ctx.translate(0, S._fx.oy); ctx.scale(S._fx.sx, S._fx.sy); }
      let lista = estado === 'hurt' ? fr('hurt') : estado === 'slide' ? fr('slide') : estado === 'jump' ? fr('jump') : (estado === 'win' ? fr('win') : fr('run')), idx = 0;
      if (!lista.length) lista = fr('run');
      if (lista.length) {
        const A = HM.animations; if (estado === 'run') idx = Math.floor(S.tAnim * (A.run.fps || 14) * 0.55) % lista.length;
        else if (estado === 'jump') idx = clamp(Math.floor(clamp(S.jt / 0.7, 0, 0.99) * lista.length), 0, lista.length - 1);
        else if (estado === 'slide') idx = Math.min(lista.length - 1, Math.floor((0.75 - S.slide) * 14)); else idx = Math.floor(S.t * 10) % lista.length;
        const f = lista[idx], im = IMG(HM.base + (HM.rutaJuego ? HM.rutaJuego(f.file) : f.file));
        if (listo(im)) { ctx.scale(flip ? -1 : 1, 1); ctx.drawImage(im, -f.ax * k, -f.ay * k, f.w * k, f.h * k); }
      } else { ctx.font = '120px serif'; ctx.textAlign = 'center'; ctx.fillText('🥷', 0, -20); }
      ctx.restore(); ctx.globalAlpha = 1;
    }
    function dibujaHeroes() {
      const hx = W / 2 + (S.px - 1) * LW + (S.escX || 0), hy = PY - S.jh - (S.escal || 0) - (S.escHop || 0) + (S.t < 0.8 ? 300 * Math.pow(1 - S.t / 0.8, 3) : 0), est = (S.celeb != null && HB) ? 'win' : S.hurt > 0 ? 'hurt' : S.vuelo > 0 ? 'vuelo' : (S.alegre > 0 && HB && S.jh - S.base <= 1) ? 'win' : (S.espera && HB && S.skate <= 0 && S.jh - S.base <= 1) ? 'espera' : S.jh - S.base > 1 ? 'jump' : S.slide > 0 ? 'slide' : 'run', flip = S.tl < S.px - 0.15, parpadeo = S.inv > 0 && S.dash <= 0 && S.celeb == null && Math.floor(S.t * 14) % 2 === 0;
      S._fx = null; if (S.racha >= 4) brillo(hx, hy - 100, 150, '255,200,90', 0.22 + 0.06 * Math.sin(S.t * 6));
      if (S.dash > 0) {   // la única "copia" del personaje: estela corta y con intención, solo mientras dura el dash (antes las copias de la racha parecían un error)
        brillo(hx, hy - 100, 170, '120,230,255', 0.35 + 0.08 * Math.sin(S.t * 30));
        for (let i = 3; i >= 1; i--) { const h = S.hist.find(e => e.t >= S.t - 0.075 * i) || S.hist[0]; if (h) pintaHeroe(W / 2 + (h.px - 1) * LW, PY - h.jh - (S.escal || 0), kHeroe * (S.escK || 1), est, flip, 0.34 - i * 0.07); }
      }
      if (S.vuelo > 0) { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(hx, PY + 4, 46, 9, 0, 0, 7); ctx.fill(); brillo(hx, hy + 6, 110, '150,215,255', 0.5); ctx.fillStyle = 'rgba(255,255,255,.95)'; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.arc(hx + k * 24, hy + 6 + (k % 2 ? 6 : 0), 22 - Math.abs(k) * 3, 0, 7); ctx.fill(); } }
      if (S.mult > 1 && !S.lite) brillo(hx, hy - 100, 130 + 22 * S.mult, '255,160,50', 0.14 + 0.05 * S.mult + 0.03 * Math.sin(S.t * 8));
      pintaZorro(hx);
      if (S.skate > 0 && HB) { const iv = IMG(ART.fx_vel); if (listo(iv)) { [-1, 1].forEach(sg => { ctx.save(); ctx.globalAlpha = 0.5 + 0.2 * Math.sin(S.t * 18 + sg); ctx.translate(hx + sg * 88, hy - 70); ctx.rotate(Math.PI / 2 * sg); const ww = 150, hh2 = ww * iv.naturalHeight / iv.naturalWidth; ctx.drawImage(iv, -ww / 2, -hh2 / 2, ww, hh2); ctx.restore(); }); } }
      if (S.dash > 0 && !S.lite) { const id = IMG(ART.fx_dash); if (listo(id)) { const L = 260, Hh = L * id.naturalHeight / id.naturalWidth; ctx.save(); ctx.translate(hx, hy + 20); ctx.rotate(-Math.PI / 2); ctx.globalAlpha = 0.55 + 0.2 * Math.sin(S.t * 30); ctx.drawImage(id, -0.85 * L, -Hh / 2, L, Hh); ctx.restore(); } }   // dash: la flecha de velocidad sale detrás del héroe hacia el horizonte
      { // sombra en el suelo (se encoge y aclara con la altura) + estela al cambiar de carril
        const alt = clamp(S.jh / 260, 0, 1); if (S.vuelo <= 0) { const sa = 0.5 * (1 - 0.65 * alt), sr = 56 * (1 - 0.35 * alt); ctx.save(); ctx.translate(hx, PY + 4 - (S.escal || 0)); ctx.scale(1, 0.23); const gs = ctx.createRadialGradient(0, 0, 0, 0, 0, sr); gs.addColorStop(0, 'rgba(0,0,0,' + sa + ')'); gs.addColorStop(0.55, 'rgba(0,0,0,' + sa * 0.5 + ')'); gs.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gs; ctx.beginPath(); ctx.arc(0, 0, sr, 0, 7); ctx.fill(); ctx.restore(); }   // sombra de contacto suave: centro más oscuro y borde difuso
        { const al2 = clamp(S.jh / 260, 0, 1); if (al2 > 0.12 && S.vuelo <= 0 && !S.lite) { const im = IMG(ART.marca_aterriza); if (listo(im)) { const w = 120, h = w * im.naturalHeight / im.naturalWidth; ctx.save(); ctx.globalAlpha = 0.25 + 0.5 * al2; ctx.drawImage(im, hx - w / 2, PY + 10 - (S.escal || 0) - h, w, h); ctx.restore(); } } }   // marca de aterrizaje: se ve en el suelo dónde caerás
        if (!S.lite && Math.abs(S.tl - S.px) > 0.2 && S.celeb == null) for (let g = 2; g >= 1; g--) { const h = S.hist.find(e => e.t >= S.t - 0.05 * g) || S.hist[0]; if (h) pintaHeroe(W / 2 + (h.px - 1) * LW, hy, kHeroe, est, flip, 0.16 * (3 - g)); }
        let sx = 1, sy = 1, oy = 0;
        if (S.jh - S.base > 1 || S.vuelo > 0) { const st = S.vuelo > 0 ? 0 : clamp(Math.abs(S.jv) / 1200, 0, 1); sy = 1 + 0.16 * st; sx = 1 - 0.1 * st; if (S.sj != null && S.t - S.sj < 0.18) { const k = (S.t - S.sj) / 0.18; sy += 0.12 * (1 - k); sx -= 0.08 * (1 - k); } }
        else if (S.slide <= 0) { const n = Math.max(2, fb('run').length || 8), b = Math.abs(Math.sin(S.tAnim * 10 / (n / 2) * Math.PI)); oy = -3 * b; sy = 1 + 0.018 * b; sx = 1 - 0.01 * b; }
        if (S.sq && S.t - S.sq.t0 < 0.3) { const k = (S.t - S.sq.t0) / 0.3, sp = Math.exp(-4.2 * k) * Math.cos(12 * k) * S.sq.f; sy *= 1 - 0.28 * sp; sx *= 1 + 0.22 * sp; }
        if (S.hop && S.t - S.hop.t0 < 0.2 && S.jh - S.base <= 1) { const q = Math.sin(Math.PI * (S.t - S.hop.t0) / 0.2); sy *= 1 + 0.1 * q; sx *= 1 - 0.06 * q; }
        S._fx = { sx, sy, oy };
      }
      if (!S.lite && S.iman > 0 && S.vuelo <= 0) {   // aura del imán: anillo en el suelo con destellos que giran (alcance real: 1,7 carriles)
        const rx = LW * 1.7, ry = rx * 0.2, al = clamp(S.iman / 1.5, 0, 1) * (0.5 + 0.12 * Math.sin(S.t * 7)); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(190,150,255,' + al * 0.55 + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(hx, PY + 4 - (S.escal || 0), rx, ry, 0, 0, 7); ctx.stroke();
        for (let k = 0; k < 6; k++) { const a = S.t * 1.8 + k * Math.PI / 3; brillo(hx + Math.cos(a) * rx, PY + 4 - (S.escal || 0) + Math.sin(a) * ry, 15, '215,185,255', al); } ctx.restore(); }
      for (const p of (S.petalos || [])) { const a = clamp(Math.min(p.t / 0.15, (p.life - p.t) / 0.5), 0, 1); ctx.save(); ctx.globalAlpha = 0.9 * a; ctx.fillStyle = p.c; ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, 0.55 + 0.45 * Math.abs(Math.sin(p.t * 6 + p.ph))); ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, 7); ctx.fill(); ctx.restore(); }
      if (!parpadeo) pintaHeroe(hx, hy, kHeroe * (S.escK || 1), est, flip, 1);
      S._fx = null;
      if (S.hurt > 0) { const ie = IMG(ART.fx_estr); if (listo(ie)) { const ww = 112, hh2 = ww * ie.naturalHeight / ie.naturalWidth; ctx.save(); ctx.globalAlpha = clamp(S.hurt / 0.4, 0, 1); ctx.translate(hx, hy - 212); ctx.rotate(S.t * 5); ctx.drawImage(ie, -ww / 2, -hh2 / 2, ww, hh2); ctx.restore(); } }
      if (S.escudo > 0) { const ib = IMG(ART.fx_burb), al = (S.escudo < 3 && Math.floor(S.t * 8) % 2) ? 0.25 : 0.5; ctx.save(); ctx.globalAlpha = al;
        if (listo(ib)) { const ww = 226 + 6 * Math.sin(S.t * 6); ctx.drawImage(ib, hx - ww / 2, hy - 104 - ww / 2, ww, ww); }
        else { ctx.fillStyle = 'rgba(120,200,255,.16)'; ctx.strokeStyle = 'rgba(160,225,255,.85)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(hx, hy - 100, 100 + 4 * Math.sin(S.t * 6), 0, 7); ctx.fill(); ctx.stroke(); } ctx.restore(); }
    }
    function dibAmb() {
      ctx.save();
      for (const p of S.amb) {
        const fade = clamp(Math.min(p.t / 0.8, (p.life - p.t) / 0.8), 0, 1); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
        if (p.tipo === 0) { brillo(p.x, p.y, p.r * 5, '220,255,140', (0.4 + 0.4 * Math.sin(p.ph * 1.6)) * fade); }
        else if (p.tipo === 1) { ctx.globalAlpha = 0.85 * fade; ctx.fillStyle = '#ffc2e0'; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, Math.abs(Math.sin(p.ph)) * 0.6 + 0.4); ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, 7); ctx.fill(); ctx.restore(); }
        else { brillo(p.x, p.y, p.r * 4, '255,170,60', fade * (1 - p.t / p.life) * 0.9); }
      }
      ctx.restore();
    }
    function lineasVel() {
      const f = S.skate > 0 ? 1 : Math.max(S.warp || 0, clamp((S.v - CFG.VEL0 * 1.12) / (CFG.VEL0 * 0.3), 0, 1)); if (f <= 0.02 || S.plaza || S.fin) return;
      ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,' + (0.14 * f) + ')'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath();
      for (let i = 0; i < 16; i++) { const a = Math.PI * (0.06 + 0.88 * (i / 15)), r0 = 250 + ((S.t * 520 + i * 97) % 420), r1 = r0 + 70 + 40 * f, cx = W / 2, cy = HOR; ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 1.1); ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1 * 1.1); }
      ctx.stroke(); ctx.restore();
    }
    function dibEfectos() {
      lineasVel();
      if (S.viento) { ctx.save(); ctx.strokeStyle = 'rgba(230,245,255,.28)'; ctx.lineWidth = 2.5; for (let i = 0; i < 14; i++) { const yy = HOR + 30 + ((i * 137 + S.t * 160) % (H - HOR - 40)), xx = ((((S.t * 900 * S.viento.dir) + i * 211) % (W + 200)) + W + 200) % (W + 200) - 100; ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx - S.viento.dir * 70, yy + 6); ctx.stroke(); } ctx.restore(); }
      for (const e of S.fx) { const im = IMG(ART[e.k]); if (!listo(im)) continue; const k = e.t / e.dur, sz = e.s0 + (e.s1 - e.s0) * k, hh = sz * im.naturalHeight / im.naturalWidth; ctx.save(); ctx.globalAlpha = clamp(1 - k * k, 0, 1); ctx.translate(e.x, e.y - (e.sube ? k * 80 : 0)); if (e.k === 'fx_remo') ctx.rotate(k * 5); ctx.drawImage(im, -sz / 2, -hh / 2, sz, hh); ctx.restore(); } ctx.globalAlpha = 1;
      for (const o of (S.ondas || [])) { const k = o.t / 0.45, r = 30 + 120 * k * (0.6 + o.f); ctx.globalAlpha = (1 - k) * 0.45 * o.f + 0.05 * (1 - k); ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 5 * (1 - k) + 1; ctx.beginPath(); ctx.ellipse(o.x, o.y, r, r * 0.25, 0, 0, 7); ctx.stroke(); } ctx.globalAlpha = 1;
      for (const p of S.polvo) { ctx.globalAlpha = 0.28 * (1 - p.t / p.life); ctx.fillStyle = '#d9c9a8'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
      S.parts.forEach(p => { ctx.globalAlpha = clamp(1 - p.t / p.life, 0, 1); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }); ctx.globalAlpha = 1;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (const r of S.rings) { const k = r.t / r.dur, rad = (20 + k * 130) * r.esc; ctx.globalAlpha = 1 - k; ctx.strokeStyle = r.c; ctx.lineWidth = 9 * (1 - k) + 2; ctx.beginPath(); ctx.arc(r.x, r.y, rad, 0, 7); ctx.stroke(); if (k < 0.25) { ctx.fillStyle = r.c; ctx.globalAlpha = (0.25 - k) * 2; ctx.beginPath(); ctx.arc(r.x, r.y, rad * 0.8, 0, 7); ctx.fill(); } }
      const inten = clamp((S.v - CFG.VEL0) / (CFG.VEL_MAX - CFG.VEL0), 0, 1) * 0.8 + clamp(S.racha / 10, 0, 0.5);
      ctx.strokeStyle = '#ffffff'; for (const l of S.lineas) { const c = Math.cos(l.a), s = Math.sin(l.a), r1 = l.r, r2 = l.r + l.l * (0.6 + inten); ctx.globalAlpha = 0.05 + 0.13 * inten; ctx.lineWidth = 1.6 + 2 * inten * (l.r / 1000); ctx.beginPath(); ctx.moveTo(W / 2 + c * r1, HOR + 40 + s * r1); ctx.lineTo(W / 2 + c * r2, HOR + 40 + s * r2); ctx.stroke(); }
      ctx.restore(); ctx.globalAlpha = 1;
    }
    function vinetaDib() {
      if (!vineta) { vineta = document.createElement('canvas'); vineta.width = W; vineta.height = H; const x = vineta.getContext('2d'), g = x.createRadialGradient(W / 2, H * 0.52, H * 0.26, W / 2, H * 0.52, H * 0.78); g.addColorStop(0, 'rgba(5,2,18,0)'); g.addColorStop(1, 'rgba(5,2,18,.62)'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
      ctx.drawImage(vineta, 0, 0);
    }
    // v11 · pista visual: «n grupos de T» con monedas que aparecen de a un grupo, con el total corrido a la derecha
    function pistaGrupos(pi) {
      const T = pi.T, n = pi.n, el = S.t - pi.t0, vis = Math.min(n, Math.floor(el / 0.36) + 1), pc = 21, rp = n > 7 ? 19 : 23, d = 15;
      const pw = T * pc + 150, ph = n * rp + 112, x0 = W / 2 - pw / 2, y0 = 292, fade = clamp((pi.hold + 0.5 - el) / 0.5, 0, 1) * clamp(el / 0.25, 0, 1);
      ctx.save(); ctx.globalAlpha = fade * 0.96;
      const g = ctx.createLinearGradient(0, y0, 0, y0 + ph); g.addColorStop(0, '#fff3cf'); g.addColorStop(1, '#ecd18c'); ctx.fillStyle = g; ctx.strokeStyle = '#b8741c'; ctx.lineWidth = 4; rr(x0, y0, pw, ph, 22); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#b3261e'; rr(x0 - 8, y0 - 6, pw + 16, 14, 7); ctx.fill(); rr(x0 - 8, y0 + ph - 8, pw + 16, 14, 7); ctx.fill();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#4a2410'; ctx.font = '26px ' + FUENTE; ctx.fillText('Casi… ' + n + ' grupos de ' + T, W / 2, y0 + 30);
      for (let r = 0; r < Math.min(vis, n); r++) {
        const e = clamp((el - r * 0.36) / 0.22, 0, 1), cy = y0 + 62 + r * rp + rp / 2;
        for (let i = 0; i < T; i++) { const cx = x0 + 28 + i * pc + pc / 2, rad = d / 2 * (0.4 + 0.6 * e); ctx.fillStyle = '#ffcf3a'; ctx.strokeStyle = '#a8631b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, rad, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.65)'; ctx.beginPath(); ctx.arc(cx - rad * 0.3, cy - rad * 0.3, rad * 0.28, 0, 7); ctx.fill(); }
        ctx.globalAlpha = fade * 0.96 * e; ctx.textAlign = 'left'; ctx.font = ''+(n > 7 ? 18 : 21) + 'px ' + FUENTE; ctx.fillStyle = '#7a3a10'; ctx.fillText('= ' + T * (r + 1), x0 + 36 + T * pc, cy); ctx.globalAlpha = fade * 0.96;
      }
      if (vis >= n) { ctx.textAlign = 'center'; ctx.font = '30px ' + FUENTE; ctx.fillStyle = '#1f7a45'; ctx.fillText(T + ' × ' + n + ' = ' + pi.c, W / 2, y0 + ph - 28); }
      ctx.restore(); ctx.globalAlpha = 1;
    }
    function textoReto(fp) {
      if (!fp.reto) return '⚡ ' + fp.q;
      if (fp.reto === 'mem') return fp.d - S.dist > MEM_OCULTA ? '🧠 Memoriza el múltiplo de ' + fp.T : '🧠 ¿Dónde estaba el múltiplo de ' + fp.T + '?';
      return fp.q;
    }
    // v12 · panel de los retos sin parar, justo debajo de la pregunta
    function retoHud(row) {
      const z = row.d - S.dist; ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (row.reto === 'mem') {
        const its = S.items.filter(i => i.k === 'orb' && i.row === row), ver = z > MEM_OCULTA;
        for (let l = 0; l < 3; l++) {
          const it = its.find(i => i.lane === l); if (!it) continue; const cx = W / 2 + (l - 1) * 128, cy = 256;
          ctx.globalAlpha = 0.96; ctx.fillStyle = ver ? 'rgba(255,248,222,.97)' : 'rgba(25,10,50,.8)'; ctx.strokeStyle = ver ? '#e463c2' : 'rgba(255,255,255,.35)'; ctx.lineWidth = 3; rr(cx - 52, cy - 25, 104, 50, 14); ctx.fill(); ctx.stroke();
          ctx.fillStyle = ver ? '#3a1d05' : '#cdb8ff'; ctx.font = (ver ? 34 : 38) + 'px ' + FUENTE; ctx.fillText(ver ? String(it.val) : '?', cx, cy + 2);
        }
        if (ver) { const k = clamp((z - MEM_OCULTA) / (MEM_VISTA - MEM_OCULTA), 0, 1); ctx.globalAlpha = 0.9; ctx.fillStyle = 'rgba(10,5,30,.6)'; rr(W / 2 - 150, 290, 300, 10, 5); ctx.fill(); ctx.fillStyle = '#ff9be0'; rr(W / 2 - 150, 290, 300 * k, 10, 5); ctx.fill(); }
      } else if (row.reto === 'serie' || row.reto === 'guard') {
        const nt = row.cad.tot; if (row.reto === 'guard') { ctx.font = '22px ' + FUENTE; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(10,5,30,.95)'; ctx.fillStyle = '#ffe9a8'; const nm = '⚔️ ' + GNOMBRE[row.g.m]; ctx.strokeText(nm, W / 2, 272); ctx.fillText(nm, W / 2, 272); }
        for (let i = 0; i < nt; i++) {
          const cx = W / 2 + (i - (nt - 1) / 2) * 46, cy = 244, r = row.cad.res[i]; ctx.globalAlpha = 1;
          if (r === 1) brillo(cx, cy, 22, '255,210,90', 0.6);
          ctx.fillStyle = r === 1 ? '#ffe27a' : r === -1 ? '#ff6a6a' : 'rgba(255,255,255,.2)'; ctx.strokeStyle = i === row.idx ? '#ffffff' : 'rgba(255,255,255,.35)'; ctx.lineWidth = i === row.idx ? 3 : 2;
          ctx.beginPath(); ctx.arc(cx, cy, i === row.idx ? 11 + 1.5 * Math.sin(S.t * 8) : 9, 0, 7); ctx.fill(); ctx.stroke();
        }
      } else {
        const k = clamp(z / 46, 0, 1); ctx.globalAlpha = 0.9; ctx.fillStyle = 'rgba(10,5,30,.6)'; rr(W / 2 - 150, 240, 300, 12, 6); ctx.fill();
        ctx.fillStyle = k > 0.4 ? '#7fe9ff' : '#ff9a6a'; rr(W / 2 - 150, 240, 300 * k, 12, 6); ctx.fill();
              }
      ctx.restore();
    }
    function hud() {
      let g = ctx.createLinearGradient(0, 0, 0, 262); g.addColorStop(0, 'rgba(8,4,24,.8)'); g.addColorStop(1, 'rgba(8,4,24,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 262);
      const row = S.filaAct, e = { T: (row || PREGS[Math.min(PREGS.length - 1, S.qpas)]).T }, tema = TEMAS[S.mundo], mostrarQ = !!row && S.plaza;
      // retrato del héroe en medallón
      const nom = heroe === 'kage' ? 'antarez' : 'sakura', est = (S.hurt > 0 || S.vidas <= 1) ? 'herido' : (S.racha >= 4 ? 'radiante' : 'normal'), pi = IMG(UI + 'retratos/' + nom + '_' + est + '.png'), mi = IMG(ART.medallon);
      if (listo(pi)) { ctx.save(); ctx.beginPath(); ctx.arc(53, 51, 34, 0, 7); ctx.clip(); ctx.drawImage(pi, 17, 15, 72, 72); ctx.restore(); } if (listo(mi)) ctx.drawImage(mi, 6, 4, 94, 94);
      const hi = IMG(ART.corazon); for (let i = 0; i < CFG.VIDAS; i++) { ctx.globalAlpha = i < S.vidas ? 1 : 0.22; if (listo(hi)) ctx.drawImage(hi, 0, 0, 200, 175, 108 + i * 44, 14, 40, 35); else { ctx.fillStyle = '#ff5a7a'; ctx.font = '34px serif'; ctx.fillText('♥', 108 + i * 44, 44); } } ctx.globalAlpha = 1;
      monedasVuelan();
      const mo = IMG(ART.coin[Math.floor(S.t * 6) % 4]); if (listo(mo)) { const hh = 30, ww = hh * mo.naturalWidth / mo.naturalHeight; ctx.drawImage(mo, 123 - ww / 2, 56, ww, hh); }
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = '26px ' + FUENTE; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(10,5,30,.9)'; { const mt = S.monedas + (S.racha >= 3 ? '  ×2' : '');
        if (S._mPrev == null) S._mPrev = S.monedas; if (S.monedas > S._mPrev) { S.mBump = S.t; S.mFlot = S.mFlot || []; S.mFlot.push({ t: S.t, v: S.monedas - S._mPrev }); if (S.mFlot.length > 4) S.mFlot.shift(); } S._mPrev = S.monedas;
        const bp = Math.max(0, 1 - (S.t - (S.mBump || -9)) / 0.28), sc = 1 + 0.34 * bp; ctx.save(); ctx.translate(144, 72); ctx.scale(sc, sc); ctx.strokeText(mt, 0, 0); ctx.fillStyle = S.racha >= 3 ? '#fff3a0' : '#ffe27a'; ctx.fillText(mt, 0, 0); ctx.restore();
        const tx = 144 + ctx.measureText(mt).width + 16; ctx.font = '20px ' + FUENTE; (S.mFlot || []).forEach(f => { const k = (S.t - f.t) / 0.9; if (k >= 0 && k < 1) { ctx.globalAlpha = 1 - k; ctx.fillStyle = '#fff3a0'; ctx.strokeText('+' + f.v, tx, 72 - k * 30); ctx.fillText('+' + f.v, tx, 72 - k * 30); ctx.globalAlpha = 1; } }); ctx.font = '26px ' + FUENTE; }
      // insignia con el número de la tabla
      const ins = IMG(ART.insignia); if (listo(ins)) ctx.drawImage(ins, 300, 6, 90, 90);
      ctx.textAlign = 'center'; ctx.font = '42px ' + FUENTE; ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(10,5,30,.95)'; ctx.strokeText(e.T, 343, 48); ctx.fillStyle = '#fff'; ctx.fillText(e.T, 343, 48);
      ctx.fillStyle = tema.borde; ctx.font = '18px ' + FUENTE; ctx.lineWidth = 4; ctx.strokeText('🌍 ' + tema.nombre.toUpperCase(), W / 2, 112); ctx.fillText('🌍 ' + tema.nombre.toUpperCase(), W / 2, 112);
      // placa de la pregunta
      const ba = IMG(ART.barra); if (listo(ba)) ctx.drawImage(ba, 20, 124, 500, 89); else { ctx.fillStyle = 'rgba(15,8,40,.85)'; rr(24, 130, W - 48, 78, 18); ctx.fill(); }
      const fp = S.filaReto || S.filaPod, txt = mostrarQ ? row.q : fp ? textoReto(fp) : (S.jefeVis && !S.fin) ? '¡Esquiva al jefe!' : '¡Corre y junta monedas!';
      ctx.font = ''+(txt.length > 28 ? 24 : txt.length > 22 ? 28 : txt.length > 14 ? 34 : 46) + 'px ' + FUENTE; ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(8,20,60,.95)'; ctx.strokeText(txt, W / 2, 169); ctx.fillStyle = '#fff'; ctx.fillText(txt, W / 2, 169);
      if (S.jefeVis) jefeBarra(); else if (S.filaReto) retoHud(S.filaReto); else { const n = S.qpas % CFG.PREG_TABLA, X = i => W / 2 + (i - (CFG.PREG_TABLA - 1) / 2) * 40;
        for (let i = 0; i < CFG.PREG_TABLA; i++) { const on = i < n; if (on) brillo(X(i), 240, 17, '255,210,90', 0.55); ctx.fillStyle = on ? '#ffe27a' : 'rgba(255,255,255,.22)'; ctx.beginPath(); ctx.arc(X(i), 240, on ? 10 : 8, 0, 7); ctx.fill(); if (on) { ctx.strokeStyle = '#a8631b'; ctx.lineWidth = 2; ctx.stroke(); } } }
      if (S.pista && S.pista.t > 0 && S.pista.hold && S.t - S.pista.t0 < S.pista.hold + 0.5) pistaGrupos(S.pista);
      else if (S.pista && S.pista.t > 0) { ctx.globalAlpha = clamp(S.pista.t, 0, 1); ctx.font = '26px ' + FUENTE; ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(10,5,30,.95)'; ctx.textAlign = 'center'; ctx.strokeText('Pista: ' + S.pista.txt, W / 2, 280); ctx.fillStyle = '#bff5d0'; ctx.fillText('Pista: ' + S.pista.txt, W / 2, 280); ctx.globalAlpha = 1; }
      if (S.espera) { ctx.globalAlpha = 0.65 + 0.35 * Math.sin(S.t * 4); ctx.textAlign = 'center'; ctx.font = '28px ' + FUENTE; ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(10,5,30,.95)'; const t4 = tactil() ? 'Elige tu carril y toca para seguir' : 'Elige con ← → y pulsa Espacio'; { const tw4 = ctx.measureText(t4).width + 36; ctx.save(); ctx.globalAlpha = 0.8; ctx.fillStyle = 'rgba(10,5,30,.72)'; rr(W / 2 - tw4 / 2, 470 - 24, tw4, 48, 24); ctx.fill(); ctx.restore(); } ctx.strokeText(t4, W / 2, 470); ctx.fillStyle = '#ffffff'; ctx.fillText(t4, W / 2, 470); ctx.globalAlpha = 1;
        { const bw = 230, resp = 0.5 + 0.5 * Math.sin(S.t * 1.1), gc = ctx.createLinearGradient(W / 2 - bw / 2, 0, W / 2 + bw / 2, 0); gc.addColorStop(0, '#7fe3c4'); gc.addColorStop(1, '#9ad7ff');
          ctx.fillStyle = 'rgba(10,5,30,.55)'; rr(W / 2 - bw / 2 - 6, 372, bw + 12, 24, 12); ctx.fill(); ctx.fillStyle = gc; rr(W / 2 - bw / 2, 377, bw * (0.6 + 0.4 * resp), 14, 7); ctx.fill();
          ctx.textAlign = 'center'; ctx.font = '20px ' + FUENTE; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(10,5,30,.9)'; ctx.strokeText('🌿 Sin prisa, tú decides', W / 2, 414); ctx.fillStyle = '#d8f5ea'; ctx.fillText('🌿 Sin prisa, tú decides', W / 2, 414); } }
      // abajo: sombras y racha
      const ci = IMG(ART.clon); ctx.globalAlpha = S.dash > 0 ? 1 : 0.4; if (listo(ci)) ctx.drawImage(ci, 12, H - 66, 48, 48); ctx.globalAlpha = 1;
      ctx.textAlign = 'left'; ctx.font = '22px ' + FUENTE; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(10,5,30,.9)'; const t3 = 'Racha ' + S.racha + (S.racha >= 3 ? '  ✨ ×2 🪙' : ''); ctx.strokeText(t3, 68, H - 42); ctx.fillStyle = '#fff'; ctx.fillText(t3, 68, H - 42);
      if (S.skate > 0) { const w = 150 * clamp(S.skate / 8, 0, 1); ctx.fillStyle = 'rgba(10,5,30,.72)'; rr(W - 196, H - 62, 176, 36, 18); ctx.fill(); ctx.fillStyle = (S.skate < 2 && Math.floor(S.t * 8) % 2) ? '#ff6a6a' : '#ff9ad5'; rr(W - 180, H - 53, Math.max(6, w), 18, 9); ctx.fill(); const ip = IMG(ART.hud_patin); if (listo(ip)) ctx.drawImage(ip, W - 286, H - 63, 84, 36); else { ctx.textAlign = 'left'; ctx.font = '26px serif'; ctx.fillStyle = '#fff'; ctx.fillText('🛹', W - 224, H - 42); } }
      if (S.tiempo > 0) { ctx.fillStyle = 'rgba(90,160,255,' + (0.1 + 0.04 * Math.sin(S.t * 5)) * clamp(S.tiempo, 0, 1) + ')'; ctx.fillRect(0, 0, W, H); }
      { let yy = H - 112; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = '24px ' + FUENTE; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(10,5,30,.9)';
        [[null, S.dash, '#7fe9ff'], [ART.pu_iman, S.iman, '#e0c8ff'], [ART.pu_escudo, S.escudo, '#9ad7ff'], [ART.pu_reloj, S.tiempo || 0, '#9ad7ff']].forEach(c => { if (c[1] > 0) { const ic = c[0] ? IMG(c[0]) : null; if (!c[0]) { ctx.font = '30px serif'; ctx.fillText('⚡', 14, yy); ctx.font = '24px ' + FUENTE; } else if (listo(ic)) { const hh = 36, ww = hh * ic.naturalWidth / ic.naturalHeight; ctx.drawImage(ic, 12, yy - 20, ww, hh); } const tx = Math.ceil(c[1]) + ' s'; ctx.strokeText(tx, 54, yy); ctx.fillStyle = c[2]; ctx.fillText(tx, 54, yy); yy -= 42; } }); }
      // ayudas para aprender los controles (solo las primeras veces)
      if (!S.pausa && !S.fin && S.cae <= 0 && !S.plaza && S.vuelo <= 0) {
        const tu = S.tuto || {}; let ayuda = S.t < 6 ? (tactil() ? '←  Desliza para elegir carril  →' : '←  Usa las flechas para elegir carril  →') : null;
        const ob = S.items.find(i => esPeligro(i) && !i.roto && i.d - S.dist > 3 && i.d - S.dist < 17 && (tu[clave(i)] || 0) < 2);
        if (ob && S.skate <= 0 && S.dash <= 0) ayuda = AYUDA[clave(ob)][tactil() ? 0 : 1];
        if (ayuda) { ctx.globalAlpha = 0.75 + 0.25 * Math.sin(S.t * 6); ctx.textAlign = 'center'; ctx.font = '23px ' + FUENTE; ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(10,5,30,.92)'; ctx.strokeText(ayuda, W / 2, 872); ctx.fillStyle = '#fff6c2'; ctx.fillText(ayuda, W / 2, 872); ctx.globalAlpha = 1; }
      }
      comboHud();
      // avisos
      ctx.textAlign = 'center'; S.toasts.forEach((t, i) => { const a = clamp(t.t / 0.35, 0, 1) * clamp((t.t0 - t.t) / 0.1 + 0.2, 0, 1); ctx.globalAlpha = a; ctx.font = '36px ' + FUENTE; ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(10,5,30,.9)'; const ty = 330 + i * 48 - (t.t0 - t.t) * 22; ctx.strokeText(t.txt, W / 2, ty); ctx.fillStyle = t.color; ctx.fillText(t.txt, W / 2, ty); ctx.globalAlpha = 1; });
      // tarjeta animada de etapa
      const b = S.banner; if (b && b.t > 0) {
        const el = b.t0 - b.t, kin = clamp(el / 0.5, 0, 1), kout = clamp(b.t / 0.45, 0, 1), off = (1 - easeBack(kin)) * W, a = Math.min(kin * 1.6, 1) * kout;
        ctx.save(); ctx.globalAlpha = a; ctx.translate(off, 0);
        if (kin > 0.3) brillo(W / 2, 523, 250, '255,226,150', 0.32 * a);
        if (listo(ba)) ctx.drawImage(ba, 22, 478, 496, 89); if (listo(ins)) ctx.drawImage(ins, 14, 462, 112, 112);
        if (kin >= 1 && !b.boom) { b.boom = true; chispas(W / 2, 523, '#ffe27a', 26); chispas(70, 513, '#9ad7ff', 14); }
        { const sw = clamp((el - 0.45) / 0.8, 0, 1); if (kin >= 1 && sw > 0 && sw < 1) { ctx.save(); ctx.beginPath(); rr(44, 484, 452, 78, 34); ctx.clip(); const gx = 22 + sw * 560 - 60, g = ctx.createLinearGradient(gx - 80, 0, gx + 80, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(22, 478, 496, 89); ctx.restore(); } }
        ctx.textAlign = 'center'; ctx.font = '46px ' + FUENTE; ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(10,5,30,.95)'; ctx.strokeText(b.T, 70, 513); ctx.fillStyle = '#fff'; ctx.fillText(b.T, 70, 513);
        ctx.font = '38px ' + FUENTE; ctx.strokeStyle = 'rgba(8,20,60,.95)'; ctx.strokeText(b.s, W / 2 + 54, 523); ctx.fillStyle = '#fff'; ctx.fillText(b.s, W / 2 + 54, 523);
        ctx.font = '24px ' + FUENTE; ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(10,5,30,.95)'; ctx.strokeText(b.sub, W / 2, 600); ctx.fillStyle = '#ffe27a'; ctx.fillText(b.sub, W / 2, 600); ctx.restore();
      }
      // daño: esquinas rojas (y pulso si queda 1 corazón)
      const dano = clamp(S.flash / 0.35, 0, 1) + (S.vidas === 1 && S.cae <= 0 ? 0.3 + 0.15 * Math.sin(S.t * 5) : 0);
      if (dano > 0.01) { ctx.globalAlpha = clamp(dano, 0, 1); const sz = 250, E = [[ART.esqSI, 0, 0], [ART.esqSD, W - sz, 0], [ART.esqII, 0, H - sz], [ART.esqID, W - sz, H - sz]]; E.forEach(c => { const im = IMG(c[0]); if (listo(im)) ctx.drawImage(im, c[1], c[2], sz, sz); }); ctx.globalAlpha = 1; }
      if (S.flashB > 0) { ctx.fillStyle = 'rgba(255,248,214,' + (S.flashB * 0.9) + ')'; ctx.fillRect(0, 0, W, H); }
    }
    function dibuja() {
      ctx.setTransform(q, 0, 0, q, 0, 0); ctx.clearRect(0, 0, W, H);
      if (!S) { ctx.fillStyle = '#0a0618'; ctx.fillRect(0, 0, W, H); return; }
      const ta = Math.floor(S.temaF), tb = Math.min(TEMAS.length - 1, ta + 1), f = S.temaF - ta, A = TEMAS[ta], B = TEMAS[tb];
      const Tm = { c1: mix(A.rc1, B.rc1, f), c2: mix(A.rc2, B.rc2, f), borde: mix(A.rb, B.rb, f), niebla: mix(A.rn, B.rn, f) };
      ctx.save();
      const inten = clamp((S.v - CFG.VEL0) / (CFG.VEL_MAX - CFG.VEL0), 0, 1), zoom = 1 + 0.018 * inten + 0.012 * Math.min(1, S.racha / 8) + 0.03 * S.zp + 0.03 * (S.foco || 0) + 0.045 * (S.warp || 0), tilt = (S.tl - S.px) * 0.014, bob = S.cae > 0 || S.jh > 0 ? 0 : Math.sin(S.t * 11) * 1.6;
      const cam = S.cam || { x: 0, y: 0, r: 0 };
      ctx.translate(W / 2, PY); ctx.rotate(tilt + cam.r); ctx.scale(zoom, zoom); ctx.translate(-W / 2 - cam.x, -PY + cam.y + 7 * (S.foco || 0) + bob + (S.bump || 0) * 12);
      if (S.shake > 0) { const tr = S.shake * S.shake * 8, ts = S.t * 47; ctx.translate(Math.sin(ts * 1.3) * tr * 2.4, Math.cos(ts * 1.7) * tr * 2.4); ctx.rotate(Math.sin(ts * 0.9) * tr * 0.0016); }   // sacudida por «trauma»: decae cuadrática y sin saltos aleatorios
      if (window.NCam) NCam.n3.antes(ctx, S);
      fondoDib(ta, tb, f); cieloVivo(ta, tb, f); islasCapa(0, ta, tb, f); nubesDib(); islasCapa(1, ta, tb, f); nubesFrente(); auroraDib(); rayoDib(); camino(Tm); marcasCamino(ta, tb, f); charcos(); niebla(Tm);
      const cola = [];
      S.deco.forEach(d => { const z = d.d - S.dist; cola.push({ z, f: () => { spr(IMG(d.img === FAROL_ANIM[0] ? FAROL_ANIM[Math.floor(S.t * 8 + d.d * 5) % 8] : d.img), d.off, z, d.h); if (esLuz(d.img) && !S.lite) { const p = pz(z); brillo(W / 2 + d.off * LW * p, yz(z) - d.h * p * 0.72, 70 * p + 4, '255,190,100', (0.55 + 0.15 * Math.sin(S.t * 9 + d.d)) * clamp((ZMAX - z) / 30, 0, 1)); } } }); });
      for (let k = Math.floor((S.dist - 3) / 8); k * 8 - S.dist < ZMAX; k++) { const d = k * 8, z = d - S.dist; if (z >= -3) cola.push({ z, f: () => postes(d) }); }
      S.items.forEach(it => { const z = it.d - S.dist; if (it.k === 'plat' || it.k === 'oro') { const zB = it.hasta - S.dist; if (zB > -3 && z < ZMAX) cola.push({ z: it.k === 'plat' ? Math.max(zB, 0.2) : zB, f: () => it.k === 'plat' ? platDib(it) : oroDib(it) }); return; } if (it.k === 'zona' || it.k === 'jefe') return; if (z > -4 && z < ZMAX) cola.push({ z: (it.k === 'obs' && it.tipo === 'bajo' && z < 0 && z > -1.2 && S.jh > altoObs(it) * 0.55) ? 0.0002 : (it.k === 'orb' && S.espera && S.celeb == null && z < 7) ? -0.0005 : z, f: () => it.k === 'orb' ? orbe(it, z) : it.k === 'coin' ? monedaDib(it, z) : it.k === 'caja' ? cajaDib(it, z) : it.k === 'tramp' ? trampDib(it, z) : it.k === 'vida' ? vidaDib(it, z) : it.k === 'cofre' ? cofreDib(it, z) : it.k === 'far' ? farDib(it, z) : it.k === 'guardian' ? guardianDib(it, z) : it.k === 'nube' ? nubeDib(it, z) : it.k === 'obs' ? obstaculo(it, z) : it.k === 'shu' ? shuDib(it, z) : it.k === 'viga' ? vigaDib(it, z) : it.k === 'pat' ? patDib(it, z) : (z < 0 ? portalDib(it, z, 'alto') : portalDib(it, z)) }); if (it.k === 'portal' && z < 0 && z > -4) cola.push({ z: 0.0001, f: () => portalDib(it, z, 'suelo') }); });
      if (S.jefeVis && !S.fin) cola.push({ z: 40, f: jefeDib });
      cola.sort((a, b) => b.z - a.z); let heroeHecho = false;
      cola.forEach(c => { if (!heroeHecho && c.z < 0 && S.celeb == null) { dibujaHeroes(); heroeHecho = true; } c.f(); }); if (!heroeHecho) dibujaHeroes();
      primerPlano(ta, tb, f); dibAmb(); dibEfectos(); rayosLuz(Tm); lluviaDib(); oscuroDib();
      ctx.restore(); gradoDib(ta, tb, f); vinetaDib(); if (window.NCam) NCam.n3.encima(ctx, S); hud();
    }
    function bucle(t) {
      if (!vivo) return; raf = requestAnimationFrame(bucle); const dt = (t - ultimo) / 1000; ultimo = t;
      if (S) { S.cazaDe = S.filas.length ? S.cazadas - (S.cazaBase || 0) : S.cazadas; paso((isFinite(dt) && dt > 0 ? dt : 0) * (window.NCam ? NCam.n3.escala() : 1)); } dibuja();
    }

    // ───────────────────────── pantallas ─────────────────────────
    function pantalla(html, clase) { ov.className = clase || ''; ov.innerHTML = html; ov.style.display = html ? 'flex' : 'none'; }
    const retrato = est => '<div class="retrato"><img class="ret" src="' + UI + 'retratos/' + (heroe === 'kage' ? 'antarez' : 'sakura') + '_' + (est || 'normal') + '.png" alt=""><img class="mar" src="' + UI + 'marcos/medallon_marco.png" alt=""></div>';
    const BARRA = '<img class="barra" src="' + UI + 'extras/barra_ornamental_azul_dorada.png" alt="">';
    function inicio() {
      S = nuevo(); S.cazaBase = 0; PREGS = construir(m3, m2); tutoFin(true);
      pantalla(retrato('normal') + '<h1>CARRERA DE LOS FAROLILLOS</h1>' + BARRA + '<p class="sub">Corre, junta monedas 🪙 y elige la respuesta correcta de las tablas del <b>7, 8 y 9</b>.</p>' +
        '<button id="go" type="button">▶ JUGAR</button>', 'inicio');
      document.getElementById('go').onclick = () => { intentarPantallaCompleta(); try { ac() && ac().resume && ac().resume(); } catch (e) {} pantalla(''); S.corriendo = true; ponBanner(0, PREGS[0].T, 3); vigilarGiro(); tutoIni(); };
    }
    // ───────────── mini-tutorial no invasivo: aparece al empezar, no detiene el juego, se avanza haciendo el gesto y se puede omitir ─────────────
    /** @type {any} */ let TUTO = null;
    const tutoBox = document.createElement('div'); tutoBox.id = 'tuto'; marco.appendChild(tutoBox);
    function tutoPasos() {
      const t = tactil();
      return [
        { a: ['izq', 'der'], ic: '↔', tx: t ? 'Desliza a los lados para cambiar de carril' : 'Cambia de carril con ← →' },
        { a: ['salta'], ic: '↑', tx: t ? 'Desliza hacia arriba para saltar' : 'Salta con ↑' },
        { a: ['baja'], ic: '↓', tx: t ? 'Desliza hacia abajo para deslizarte bajo los arcos' : 'Deslízate bajo los arcos con ↓' },
        { a: [], ic: '🤔', tx: 'En cada plaza, elige con calma la respuesta correcta', fin: true }
      ];
    }
    function tutoVisto() { try { return localStorage.getItem('n3_tuto_v1') === '1'; } catch (e) { return false; } }
    function tutoMarca() { try { localStorage.setItem('n3_tuto_v1', '1'); } catch (e) { } }
    function tutoMuestra() {
      if (!TUTO) return; const p = TUTO.pasos[TUTO.i];
      tutoBox.innerHTML = '<span class="ti">' + p.ic + '</span><span class="tt">' + p.tx + '</span><button type="button" id="tutoOmitir">Omitir</button>';
      tutoBox.className = 'on'; document.getElementById('tutoOmitir').onclick = e => { e.stopPropagation(); tutoFin(false); };
    }
    function tutoIni() {
      if (tutoVisto()) return; TUTO = { pasos: tutoPasos(), i: 0, t: 0, ult: performance.now(), ok: false };
      tutoMuestra();
      TUTO.iv = setInterval(() => {
        if (!TUTO) return; const n = performance.now(), dt = (n - TUTO.ult) / 1000; TUTO.ult = n;
        if (!S || S.fin || !vivo) { tutoFin(true); return; }
        if (S.plaza) { tutoFin(false); return; }           // llegó la primera plaza: ya no estorbamos
        if (S.pausa || !S.corriendo) return;
        TUTO.t += dt; const p = TUTO.pasos[TUTO.i];
        if (TUTO.ok ? TUTO.t > 0.9 : TUTO.t > (p.fin ? 3.5 : 4.5)) tutoSig();
      }, 150);
    }
    function tutoSig() {
      if (!TUTO) return; const p = TUTO.pasos[TUTO.i]; if (p.fin) { tutoFin(false); return; }
      TUTO.i++; TUTO.t = 0; TUTO.ok = false; tutoBox.className = ''; setTimeout(tutoMuestra, 120);
    }
    function tutoAccion(a) {
      if (!TUTO || TUTO.ok) return; const p = TUTO.pasos[TUTO.i];
      if (p.a.indexOf(a) >= 0) { TUTO.ok = true; TUTO.t = 0; tutoBox.className = 'on ok'; tutoBox.querySelector('.ti').textContent = '✅'; }
    }
    function tutoFin(silencio) {
      if (TUTO) { clearInterval(TUTO.iv); if (!silencio) tutoMarca(); TUTO = null; }
      tutoBox.className = '';
    }
    function pausar(forzar) {
      if (!S || !S.corriendo || S.fin) return; if (S.pausa && !forzar) { S.pausa = false; pantalla(''); return; } if (S.pausa) return; S.pausa = true;
      pantalla('<h1>PAUSA</h1>' + BARRA + '<button id="seg" type="button">▶ SEGUIR</button><button id="sal" type="button" class="sec">⟵ SALIR</button>', 'pausa');
      document.getElementById('seg').onclick = () => { if (!vigilarGiro()) { S.pausa = false; pantalla(''); } };
      document.getElementById('sal').onclick = () => salir();
    }
    function salir() { tutoFin(true); if (S && !S.fin && S.corriendo) guardar(false); vivo = false; cancelAnimationFrame(raf); if (o.onSalir) o.onSalir(); }
    function terminar() {
      if (S.fin) return; S.fin = true; S.tl = 1; S.jh = 0; S.jv = 0; S.base = 0; S.sobre = null; S.dash = 0; S.slide = 0; S.skate = 0; sfx.gana();
      const conCel = !!(HB && fb('celebra').length);
      if (conCel) { S.celeb = S.t; const cx = W / 2 + (S.px - 1) * LW; chispas(cx, PY - 200, '#ffe27a', 40); anillo(cx, PY - 160, '#fff3b0', 1.8); setTimeout(() => { if (vivo) mostrarFin(); }, 2700); } else mostrarFin();
    }
    // guarda en el perfil: monedas, estadísticas y el «mapa de dificultad» (cada error suma 2, cada acierto resta 1; llega a 0 y se olvida)
    function guardar(completo, est) {
      if (!S || S.guardado || !o.perfil || !window.Perfiles) return; S.guardado = true;
      try { Perfiles.actualizar(o.perfil.id, p => {
        p.nivel3 = p.nivel3 || {}; p.nivel3.monedas = (p.nivel3.monedas || 0) + S.monedas;
        if (completo) { p.nivel3.completado = true; p.nivel3.mejor = Math.max(p.nivel3.mejor || 0, S.puntos); p.nivel3.estrellas = Math.max(p.nivel3.estrellas || 0, est || 1); p.nivel3.intentos = (p.nivel3.intentos || 0) + 1; }
        const f = p.nivel3.fallos || {}; Object.keys(S.hechos || {}).forEach(k => { const h = S.hechos[k], v = Math.max(0, (f[k] || 0) + h.e * 2 - h.a); if (v > 0) f[k] = v; else delete f[k]; });
        p.nivel3.fallos = f; m3 = Object.assign({}, f);
        p.estadisticas = p.estadisticas || { aciertos: 0, errores: 0, minutos: 0 }; p.estadisticas.aciertos += S.aciertos; p.estadisticas.errores += S.errores;
      }); if (Perfiles.registrarHechos) Perfiles.registrarHechos(o.perfil.id, S.hechos); } catch (e) {}
    }
    // resumen de los farolillos dorados al terminar: cuántos lleva, cuáles son nuevos y una pista de dónde buscar el siguiente
    function farFin() {
      const nu = S.farNuevos.length, falta = [];
      FAR_SLOTS.forEach((sl, m) => sl.forEach(k => { if (FAR.indexOf(m + k) < 0) falta.push({ m, k }); }));
      let h = '<p>🏮 Farolillos dorados: <b>' + FAR.length + '/' + FAR_TOTAL + '</b>' + (nu ? ' · ¡' + nu + (nu > 1 ? ' nuevos!' : ' nuevo!') : '') + '</p>';
      if (!falta.length) return h + '<p>🏆 ¡Los encontraste todos!</p>';
      const f = falta[0]; return h + '<p class="ctl">Pista: en <b>' + TEMAS[f.m].nombre + '</b>, ' + FAR_PISTA[f.k] + '.</p>';
    }
    function mostrarFin() {
      const tot = S.aciertos + S.errores, prec = tot ? S.aciertos / tot : 1, est = prec >= 0.9 && S.golpes <= 2 ? 3 : prec >= 0.75 ? 2 : 1;
      const dificiles = Object.keys(S.fallos).sort((a, b) => S.fallos[b] - S.fallos[a]).slice(0, 4).map(k => k.replace('x', ' × '));
      guardar(true, est);
      pantalla(retrato('radiante') + '<h1>¡NIVEL COMPLETADO!</h1>' + BARRA + '<div class="estrellas">' + [0, 1, 2].map(i => i < est ? '<span class="st" style="animation-delay:' + (0.4 + i * 0.4) + 's">⭐</span>' : '<span class="st0">⭐</span>').join('') + '</div>' +
        '<p>Monedas: <b><span id="cnM">' + S.monedas + '</span> 🪙</b> · Puntos: <b id="cnP">' + S.puntos + '</b> · Aciertos: <b>' + S.aciertos + '</b> · Mejor racha: <b>' + S.mejorRacha + '</b> · Mejor combo: <b>×' + S.multMax + '</b>' + (S.retoTot ? ' · Retos sin parar: <b>' + S.retoOk + '/' + S.retoTot + '</b>' : '') + '</p>' + (S.jefeVis ? '<p>' + (S.jefeHp === 0 ? '🏆 ¡Venciste al Rey del Caos!' : '👹 El Rey del Caos huyó herido… ¡inténtalo otra vez!') + '</p>' : '') + farFin() + (dificiles.length ? '<p>Para repasar: <b>' + dificiles.join(' · ') + '</b></p>' : '<p>¡Sin tablas difíciles! 🏆</p>') +
        '<button id="otra" type="button">↻ JUGAR OTRA VEZ</button><button id="sal2" type="button" class="sec">⟵ SALIR</button>', 'fin');
      document.getElementById('otra').onclick = () => { inicio(); };
      document.getElementById('sal2').onclick = () => salir();
      const cu = (id, a, ms) => { const el = document.getElementById(id); if (!el) return; const t0 = performance.now(); (function f(t) { const k = Math.min(1, (t - t0) / ms); el.textContent = String(Math.round(a * (1 - Math.pow(1 - k, 3)))); if (k < 1 && document.body.contains(el)) requestAnimationFrame(f); })(t0); };
      cu('cnM', S.monedas, 1400); cu('cnP', S.puntos, 1600);
      for (let i = 0; i < est; i++) setTimeout(() => { if (S.fin) { sfx.bien(i + 2); chispas(W / 2 + (i - 1) * 90, 300, '#ffe27a', 16); } }, 480 + i * 400);
    }

    // ───────────────────────── controles ─────────────────────────
    window.addEventListener('keydown', e => {
      const k = e.key; if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].indexOf(k) >= 0) e.preventDefault();
      if (k === 'ArrowLeft' || k === 'a' || k === 'A') accion('izq'); else if (k === 'ArrowRight' || k === 'd' || k === 'D') accion('der');
      else if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === ' ') accion('salta'); else if (k === 'ArrowDown' || k === 's' || k === 'S') accion('baja');
      else if (k === 'Enter') accion('listo'); else if (k === 'v' || k === 'V') { voz = !voz; toast(voz ? '🔊 Voz activada' : '🔇 Voz apagada', '#ffffff', 1.3); if (voz && S.filaAct && S.plaza) hablar(S.filaAct); } else if (k === 'p' || k === 'P' || k === 'Escape') pausar(); else if (k === 'm' || k === 'M') alternarSonido();
    });
    let t0 = null;
    marco.addEventListener('touchstart', e => { if (e.target.closest('button')) return; const t = e.changedTouches[0]; t0 = { x: t.clientX, y: t.clientY, hecho: false, ts: Date.now() }; e.preventDefault(); }, { passive: false });
    marco.addEventListener('touchmove', e => {
      if (!t0 || t0.hecho) return; const t = e.changedTouches[0], dx = t.clientX - t0.x, dy = t.clientY - t0.y, u = 20; e.preventDefault();
      if (Math.abs(dx) > u && Math.abs(dx) > Math.abs(dy)) { accion(dx < 0 ? 'izq' : 'der'); t0.hecho = true; } else if (Math.abs(dy) > u) { accion(dy < 0 ? 'salta' : 'baja'); t0.hecho = true; }
    }, { passive: false });
    marco.addEventListener('touchend', () => { if (t0 && !t0.hecho && Date.now() - t0.ts < 350) accion('listo'); t0 = null; });
    function alternarSonido() { mudo = !mudo; if (window.NJAudio) NJAudio.silenciar(mudo); bMudo.textContent = mudo ? '🔇' : '🔊'; }
    bPausa.onclick = () => pausar(); bMudo.onclick = alternarSonido;
    document.addEventListener('visibilitychange', () => { if (document.hidden) pausar(true); });
    window.addEventListener('pagehide', () => { if (S && !S.fin && S.corriendo) guardar(false); });

    inicio(); vigilarGiro(); raf = requestAnimationFrame(bucle);
    return { paso, accion, estado: () => S, dibuja, CFG, ET: PREGS, preguntas: () => PREGS, guardar };
  }

  window.Nivel3 = { iniciar };
})();
