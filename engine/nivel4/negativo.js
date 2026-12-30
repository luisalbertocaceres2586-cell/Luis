/* Mundo 4 · EL MUNDO NEGATIVO — dibujo, controles y flujo del nivel.
   La lógica (gravedad, fantasmas, retos) vive en logica.js; aquí solo se muestra y se anima.
   · Toda la sala se dibuja en "negativo" (invertida, gris, con contraste) usando modos de mezcla del canvas
     (funcionan también en Safari/iPhone, que no soporta ctx.filter).
   · Cada cristal restaurado suelta una mancha de tinta que devuelve el color por zonas. El fondo del mundo
     también va tomando color a medida que avanzas de sala.
   · Un toque en ⟲ ⟳ gira TODA la sala 90°: el héroe y los objetos se mantienen de pie, el mundo gira.
   Todo lo que se dibuja usa imágenes que ya existen en el repositorio. */
(function () {
  'use strict';
  const Lg = window.Nivel4Logica, SA = window.Nivel4Salas;
  const W = 960, H = 540, T = 56, RS = T * 9, RX = 28, RY = 18, PX = 592, PW = 340;
  const FUENTE = 'Lilita One,Trebuchet MS,Verdana,sans-serif';
  const COL = ['#35d6ff', '#ff5bd1', '#ffd84a'];
  const NOMBRE_RETO = { mult: 'Resultado', sec: 'Secuencia', sombra: 'Sombra' };
  const SIMB = { L: '◀', R: '▶', CW: '⟳', CCW: '⟲' };
  const ACC_TXT = { L: '◀ camina a la izquierda', R: '▶ camina a la derecha', CW: '⟳ gira la sala a la derecha', CCW: '⟲ gira la sala a la izquierda' };
  const CIRC = ['①', '②', '③'];
  // guía del primer nivel: se avanza sola cuando el jugador hace lo que se pide
  const COACH = [
    { ids: ['R', 'L'], msg: () => '👋 ¡Hola! Toca ▶' + (tactil() ? '' : ' (o la flecha →)') + ' para CAMINAR hacia la derecha.' },
    { ids: ['CW', 'CCW'], msg: () => '¡Muy bien! Ahora toca ⟳' + (tactil() ? '' : ' (o la tecla E)') + ' para GIRAR la sala: el suelo cambia y Sumire cae hacia él.' },
    { ids: [], msg: () => 'Lee la pregunta del panel y busca la losa con el resultado. ¡Camina y gira hasta pisarla!' }
  ];
  // explicación corta al entrar en cada sala nueva
  const INTRO = {
    2: ['👻 Las casillas de color con borde punteado son <b>fantasmas</b>: las atraviesas.', '💎 Resuelve la pregunta del <b>mismo color</b> y esas casillas se vuelven sólidas.', '① ② Hay <b>DOS preguntas</b>: cada una tiene su número y su color. Sus losas llevan ese mismo número.'],
    3: ['🪨 La <b>sombra de piedra</b> también cae cuando giras la sala.', '◎ Tu meta: dejarla caer sobre el <b>interruptor</b>.', '⚠️ Los pinchos te mandan al inicio, ¡sin castigo!'],
    4: ['Aquí vienen <b>las 3 preguntas</b> juntas: resultado, secuencia y sombra.', '👉 El panel marca cuál conviene hacer <b>PRIMERO</b>.', '💡 Si te pierdes, toca 💡: te muestra los próximos pasos.']
  };
  Object.assign(INTRO, {
    5: ['📦 La <b>caja</b> se empuja caminando contra ella y <b>cae</b> cuando giras la sala.', '⚠️ Si la dejas caer sobre unos <b>pinchos</b>, los tapa y puedes pasar por encima.'],
    6: ['📦 Las cajas sirven de <b>escalón</b>: déjalas caer donde necesites subir.', '🔄 Piensa hacia dónde caerán antes de girar.'],
    7: ['🗝️ Pisa la <b>llave</b> y la <b>puerta</b> del mismo color se abre para siempre.', '🚪 Sin la llave, la puerta no te deja pasar.'],
    8: ['🟩 La <b>placa de peso</b> mantiene abierta la puerta verde SOLO mientras algo la pisa.', '📦 Una caja puede quedarse ahí por ti… ¡pero cae cuando giras!'],
    9: ['🌀 Hay dos <b>portales gemelos</b> (A y B): entras por uno y sales por el otro.', '⬇️ Al salir, la gravedad te hace caer otra vez.'],
    13: ['🔥 Los <b>fuegos fatuos</b> dan un paso cada vez que tú haces algo, y rebotan en las paredes.', '⟳ Esta sala tiene un <b>límite de giros</b>: míralo arriba a la derecha.'],
    14: ['👹 ¡El <b>Guardián del Color</b>! Cada cristal que restauras REORDENA la sala.', '⚡ Son 3 fases, con todo lo que aprendiste: cajas, portales y fuegos que patrullan.', '💡 Si te pierdes, toca 💡.']
  });
  const AYUDA_HTML = '<h1>¿CÓMO SE JUEGA?</h1><div class="reglas"><span>⟲ ⟳ <b>GIRAR</b>: toda la sala gira y cambia el suelo. Sumire cae hacia el nuevo suelo.</span><span>◀ ▶ <b>CAMINAR</b> por el suelo.</span>' +
    '<span>① ② ③ <b>PREGUNTAS</b>: cada una tiene su número y su color. Sus losas llevan ese mismo número y color.</span><span>👻 <b>FANTASMAS</b>: se atraviesan hasta que resuelvas la pregunta de su color.</span>' +
    '<span>💎 Resuelve todas las preguntas y se abre el 🌀 <b>PORTAL</b>.</span><span>↶ Deshacer · ↺ Reiniciar · 💡 Pista: te dice el siguiente paso</span></div>';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const tactil = () => { try { return matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window; } catch (e) { return false; } };
  // Zonas del Mundo 4: cada grupo de salas tiene su propio paisaje (menos monotonía) y el color se recupera por zona.
  const ZONAS = [
    { ini: 0, tema: 't_ice', nombre: 'Valle helado', col: '#7cc8ff' },
    { ini: 3, tema: 't_night', nombre: 'Noche de tinta', col: '#a79bff' },
    { ini: 6, tema: 't_storm', nombre: 'Cumbres de tormenta', col: '#b4c0d6' },
    { ini: 9, tema: 't_jungle', nombre: 'Jardín de cristal', col: '#d58bff' },
    { ini: 12, tema: 't_lava', nombre: 'Corazón del Guardián', col: '#ff9a4a' }
  ];
  const zonaDe = i => { let z = 0; ZONAS.forEach((c, k) => { if (i >= c.ini) z = k; }); return z; };
  const zonaFin = z => (z + 1 < ZONAS.length ? ZONAS[z + 1].ini - 1 : SA.salas.length - 1);
  const hash = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7 + 1.7) * 43758.5453; return v - Math.floor(v); };

  // ───────────────────────── imágenes (todas ya existen en el repositorio) ─────────────────────────
  const A = 'assets/', UI = A + 'ui/hud/';
  const RUTA = {
    fondo: A + 'environment/backgrounds/themes/montanas_ice.png', guardia: A + 'nivel1/enemigos/guardia_piedra.png',
    pinchos: A + 'nivel2/extras/pinchos.png', cristal: A + 'nivel2/extras/cristales_azules.png', portal: A + 'nivel2/extras/portal_piedra.png',
    interr: A + 'nivel2/extras/teletransporte.png', farol: A + 'nivel1/decorado/farol_templo.png', kitsune: A + 'nivel1/decorado/estatua_kitsune.png',
    bambu: A + 'nivel1/decorado/bambu_primer_plano.png', torii: A + 'nivel1/decorado/torii_activo.png',
    // arte propio del Mundo 4 (hojas 1 y 2). Si alguna falta, el juego sigue con el dibujo por código.
    n_muro: A + 'nivel4/bloques/muro_piedra.png', n_fantasma: A + 'nivel4/bloques/bloque_fantasma.png',
    n_b1: A + 'nivel4/bloques/bloque_cian.png', n_b2: A + 'nivel4/bloques/bloque_magenta.png', n_b3: A + 'nivel4/bloques/bloque_dorado.png',
    n_losa0: A + 'nivel4/bloques/losa_apagada.png', n_losa1: A + 'nivel4/bloques/losa_encendida.png', n_pinchos: A + 'nivel4/bloques/pinchos_sombra.png',
    n_sw0: A + 'nivel4/objetos/interruptor_apagado.png', n_sw1: A + 'nivel4/objetos/interruptor_encendido.png',
    n_portal0: A + 'nivel4/objetos/portal_cerrado.png', n_portal1: A + 'nivel4/objetos/portal_abierto.png', n_golem: A + 'nivel4/objetos/sombra_de_piedra.png',
    d_0: A + 'nivel4/decorado/farolillo_flotante.png', d_1: A + 'nivel4/decorado/torii_roto.png', d_2: A + 'nivel4/decorado/bambu_seco.png', d_3: A + 'nivel4/decorado/kitsune_de_piedra.png',
    d_4: A + 'nivel4/decorado/roca_flotante.png', d_5: A + 'nivel4/decorado/cerezo_marchito.png', d_6: A + 'nivel4/decorado/hongo_luminoso.png', d_7: A + 'nivel4/decorado/pergamino_runas.png',
    e_tinta1: A + 'nivel4/efectos/mancha_tinta_1.png', e_tinta2: A + 'nivel4/efectos/mancha_tinta_2.png', e_onda: A + 'nivel4/efectos/onda_de_color.png', e_destello: A + 'nivel4/efectos/destello_cristal.png',
    e_estrellas: A + 'nivel4/efectos/lluvia_de_estrellas.png', e_petalos: A + 'nivel4/efectos/petalos_de_cerezo.png', e_niebla: A + 'nivel4/efectos/niebla_gris.png', e_espiral: A + 'nivel4/efectos/espiral_de_giro.png',
    b_CCW: A + 'nivel4/botones/boton_giro_antihorario.png', b_L: A + 'nivel4/botones/boton_izquierda.png', b_R: A + 'nivel4/botones/boton_derecha.png', b_CW: A + 'nivel4/botones/boton_giro_horario.png',
    b_deshacer: A + 'nivel4/botones/boton_deshacer.png', b_reiniciar: A + 'nivel4/botones/boton_reiniciar.png', b_pista: A + 'nivel4/botones/boton_pista.png', b_pausa: A + 'nivel4/botones/boton_pausa.png',
    n_g1: A + 'nivel4/objetos/gema_cian.png', n_g2: A + 'nivel4/objetos/gema_magenta.png', n_g3: A + 'nivel4/objetos/gema_dorada.png',
    // fondos por zona (ya existen en el repositorio; cada zona del nivel tiene su paisaje)
    t_ice: A + 'environment/backgrounds/themes/montanas_ice.png', t_night: A + 'environment/backgrounds/themes/montanas_night.png',
    t_storm: A + 'environment/backgrounds/themes/montanas_storm.png', t_lava: A + 'environment/backgrounds/themes/montanas_lava.png',
    // arte NUEVO del Mundo 4 sacado del repositorio (niveles 1, 7, 9 y 10): cristal frágil, gemas de cielo, fuegos fatuos, cajas, decorado y zona nueva
    f_0: A + 'nivel9/bloques/bloque_cristal.png', f_1: A + 'nivel9/bloques/bloque_cristal_fisurado.png', f_2: A + 'nivel9/bloques/bloque_cristal_por_romperse.png',
    f_esq: A + 'nivel9/destruccion/destruccion_cristal_esquirlas.png', f_anillo: A + 'nivel9/efectos/anillos/anillo_suelo_cian.png', f_anillo2: A + 'nivel9/efectos/anillos/anillo_suelo_violeta.png',
    g_star: A + 'nivel10/gemas/gema_estrella_dorada.png', g_dest: A + 'nivel7/ui/efectos/destello_dorado_a.png',
    w_0: A + 'nivel1/enemigos_anim/fuego_flotar_8.png', w_1: A + 'nivel1/enemigos_anim/fuego_alerta_8.png',
    c_0: A + 'nivel9/bloques/caja_madera_clasica.png', c_1: A + 'nivel9/bloques/caja_madera_sakura.png', c_2: A + 'nivel9/bloques/caja_hierro_b.png',
    d_8: A + 'nivel9/decorado/cerezo_con_farol.png', d_9: A + 'nivel9/decorado/torii_rojo_negro.png', d_10: A + 'nivel9/decorado/estandarte_sakura_mastil.png',
    d_11: A + 'nivel9/decorado/portico_madera_soga.png', d_12: A + 'nivel9/decorado/bambu_grupo.png',
    t_jungle: A + 'environment/backgrounds/themes/montanas_jungle.png',
    // marcos del HUD (ya existen en assets/ui/hud/marcos)
    h_insignia: UI + 'marcos/insignia_nivel.png', h_medallon: UI + 'marcos/medallon_marco.png'
  };
  const cache = {};
  const IMG_VACIA = new Image();   // botones sin sprite (p. ej. «?»): no se pide ninguna URL
  function IMG(src) { if (!src) return IMG_VACIA; let i = cache[src]; if (!i) { i = new Image(); i.src = src; cache[src] = i; } return i; }
  const listo = i => i && i.complete && i.naturalWidth > 0;

  // ───────────────────────── sonido sencillo ─────────────────────────
  let AC = null, mudo = false;
  function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = false; } } return AC || null; }
  // Bus de eco compartido (retardo corto con realimentación filtrada): da «cuerpo» y espacio a campanas y acordes.
  let BUS = /** @type {any} */ (null);
  function bus(a) {
    if (BUS && BUS.a === a) return BUS;
    const d = a.createDelay(1), fb = a.createGain(), lp = a.createBiquadFilter(), wet = a.createGain(), send = a.createGain();
    d.delayTime.value = .23; fb.gain.value = .34; lp.type = 'lowpass'; lp.frequency.value = 2600; wet.gain.value = .38; send.gain.value = 1;
    send.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(wet); wet.connect(a.destination);
    return (BUS = { a, send });
  }
  /** Nota: f (Hz), d (s), tipo, vol, ini (s), f2 (glissando), eco (0–1), det (centésimas: capas desafinadas), dest (nodo de salida). */
  function tono(f, d, tipo, vol, ini, f2, eco, det, dest) {
    if (mudo) return; const a = ac(); if (!a) return;
    try {
      const t = a.currentTime + (ini || 0), g = a.createGain(), v = (vol || 0.1) * (det ? .6 : 1);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      [0].concat(det ? [det, -det] : []).forEach(c => { const o = a.createOscillator(); o.type = tipo || 'sine'; o.frequency.setValueAtTime(f, t); if (c) o.detune.value = c; if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); o.connect(g); o.start(t); o.stop(t + d + 0.05); });
      g.connect(dest || a.destination); if (eco) { const sd = a.createGain(); sd.gain.value = eco; g.connect(sd); sd.connect(bus(a).send); }
    } catch (e) { }
  }
  /** Ruido filtrado (golpes, soplidos, brillo): fc (Hz) y f2 (barrido), q, tipo de filtro. */
  function ruido(d, vol, ini, fc, q, tipo, f2, dest) {
    if (mudo) return; const a = ac(); if (!a) return;
    try {
      const t = a.currentTime + (ini || 0), n = Math.max(1, Math.floor(a.sampleRate * d)), buf = a.createBuffer(1, n, a.sampleRate), x = buf.getChannelData(0);
      for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1;
      const sr = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain(); sr.buffer = buf; fl.type = tipo || 'bandpass'; fl.frequency.setValueAtTime(fc || 1000, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + d); fl.Q.value = q || 1;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || .05, t + Math.min(.05, d * .3)); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      sr.connect(fl); fl.connect(g); g.connect(dest || a.destination); sr.start(t); sr.stop(t + d + .05);
    } catch (e) { }
  }
  const sfx = {
    giro() { ruido(.5, .05, 0, 500, 1.2, 'bandpass', 2600); tono(220, 0.4, 'sawtooth', 0.04, 0, 660, .2); tono(330, 0.4, 'sine', 0.05, 0.05, 110, .2); },
    paso() { tono(160, 0.06, 'triangle', 0.05); ruido(.05, .02, 0, 1800, .8, 'bandpass'); },
    aterriza() { tono(95, 0.18, 'sine', 0.1, 0, 45); ruido(.14, .06, 0, 520, .7, 'lowpass'); },
    losa() { tono(520, 0.1, 'triangle', 0.07, 0, 0, .15, 6); },
    bien() { [523, 659, 784, 1047].forEach((f, i) => tono(f, 0.32, 'triangle', 0.1, i * 0.08, 0, .3, 7)); },
    cristal() { [392, 523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tono(f, 0.55, 'sine', 0.085, i * 0.07, 0, .5, 8)); tono(130, .9, 'sine', .07, 0, 260, .2); ruido(.7, .03, .12, 6000, .6, 'highpass'); },
    error() { tono(200, 0.24, 'square', 0.05, 0, 0, 0, 14); tono(150, 0.3, 'square', 0.05, 0.12, 0, 0, 14); ruido(.12, .03, 0, 900, .8, 'lowpass'); },
    muerte() { tono(300, 0.5, 'sawtooth', 0.07, 0, 50, .2, 15); ruido(.45, .05, 0, 900, .7, 'lowpass', 120); },
    gana() { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tono(f, 0.5, 'triangle', 0.12, i * 0.12, 0, .45, 6)); tono(262, 1.2, 'sine', .08, .5, 0, .4, 5); },
    transicion() { ruido(.9, .05, 0, 300, 1, 'bandpass', 3000); tono(140, 0.8, 'sawtooth', 0.04, 0, 520, .2); tono(520, 0.5, 'sine', 0.05, 0.6, 880, .4); },
    zona() { [392, 494, 587, 784].forEach((f, i) => tono(f, 0.6, 'triangle', 0.08, 0.15 + i * 0.1, 0, .5, 6)); },
    vuelo() { tono(500, .55, 'sine', .05, 0, 1500, .4); ruido(.5, .025, 0, 2000, 1, 'bandpass', 6000); },
    llega() { [1047, 1568].forEach((f, i) => tono(f, .3, 'triangle', .07, i * .06, 0, .5, 5)); }
  };

  // ───────────────────────── música ambiente por zona ─────────────────────────
  // Generativa (sin archivos): un colchón grave que respira + notas sueltas de una escala propia de cada zona, con eco.
  const MUSICA = [
    { raiz: 261.63, esc: [0, 2, 4, 7, 9, 12, 14, 16], tempo: 2.6, onda: 'sine', dron: 'triangle', dens: .8, eco: .6, vol: .05 },                          // Valle helado: campanitas claras
    { raiz: 220.00, esc: [0, 3, 5, 7, 10, 12, 15], tempo: 3.2, onda: 'triangle', dron: 'sine', dens: .65, eco: .7, vol: .05 },                          // Noche de tinta: suave y misteriosa
    { raiz: 146.83, esc: [0, 2, 3, 5, 7, 9, 10, 12], tempo: 2.2, onda: 'sine', dron: 'sawtooth', dens: .7, eco: .5, vol: .045, trueno: true },           // Cumbres de tormenta: grave, con truenos lejanos
    { raiz: 196.00, esc: [0, 4, 7, 11, 12, 16, 19, 23], tempo: 1.9, onda: 'sine', dron: 'triangle', dens: .9, eco: .85, vol: .05 },                          // Jardín de cristal: campanas brillantes
    { raiz: 164.81, esc: [0, 1, 4, 5, 7, 8, 12, 13], tempo: 1.7, onda: 'triangle', dron: 'sawtooth', dens: .75, eco: .4, vol: .05, pulso: true }        // Corazón del Guardián: tenso, con latido
  ];
  const semitono = (raiz, k) => raiz * Math.pow(2, k / 12);
  const musica = /** @type {any} */ ({
    z: -1, a: null, g: null, dron: [], sig: 0, paso: 3, duckV: 1,
    zona(z) {
      if (z === this.z && this.a) return; if (this.a) this.parar();
      const a = ac(); if (!a || mudo || z < 0) return; this.z = z; this.arranca(a, MUSICA[z % MUSICA.length]);
    },
    arranca(a, M) {
      try {
        const t = a.currentTime, g = a.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(1, t + 2.5); g.connect(a.destination);
        this.a = a; this.g = g; this.duckV = 1; this.sig = t + .6; this.paso = 3; this.dron = [];
        const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520; lp.connect(g);
        const lfo = a.createOscillator(), lg = a.createGain(); lfo.frequency.value = .07; lg.gain.value = 180; lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
        const dg = a.createGain(); dg.gain.value = M.vol * .8; dg.connect(lp);
        [[0, 0], [7, 4], [-12, -3]].forEach(c => { const o = a.createOscillator(); o.type = M.dron; o.frequency.value = semitono(M.raiz, c[0]) / 2; o.detune.value = c[1]; o.connect(dg); o.start(); this.dron.push(o); });
        this.dron.push(lfo);
      } catch (e) { this.a = null; this.g = null; }
    },
    nota(f, d, tipo, vol, t, eco) {
      const a = this.a; if (!a || !this.g) return;
      try { const o = a.createOscillator(), g = a.createGain(); o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .05); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(this.g);
        if (eco) { const sd = a.createGain(); sd.gain.value = eco; g.connect(sd); sd.connect(bus(a).send); } o.start(t); o.stop(t + d + .05); } catch (e) { }
    },
    /** Se llama en cada cuadro: programa la siguiente nota un poco antes de que toque. */
    tick() {
      const a = this.a; if (!a || this.z < 0) return; const M = MUSICA[this.z % MUSICA.length], t = a.currentTime;
      if (t + .3 < this.sig) return;
      const ini = Math.max(this.sig, t + .02);
      if (Math.random() < M.dens) {
        this.paso = Math.max(0, Math.min(M.esc.length - 1, this.paso + Math.floor(Math.random() * 5) - 2));
        const f = semitono(M.raiz, M.esc[this.paso]) * (Math.random() < .25 ? 2 : 1);
        this.nota(f, 2.4 + Math.random() * 1.6, M.onda, M.vol, ini, M.eco); if (Math.random() < .22) this.nota(f * 1.5, 2, M.onda, M.vol * .6, ini + .05, M.eco);
      }
      if (M.pulso) this.nota(semitono(M.raiz, 0) / 2, .5, 'sine', M.vol * 1.6, ini, 0);
      if (M.trueno && Math.random() < .12) ruido(2.2, .05, ini - t, 160, .7, 'lowpass', 60, this.g);
      this.sig = ini + M.tempo * (.7 + Math.random() * .8);
    },
    /** Baja el volumen cuando hay pausa, tarjetas o transición. */
    duck(b) { const v = b ? .4 : 1; if (this.a && this.g && v !== this.duckV) { this.duckV = v; try { this.g.gain.setTargetAtTime(v, this.a.currentTime, .3); } catch (e) { } } },
    parar() {
      const a = this.a, g = this.g, d = this.dron; this.a = null; this.g = null; this.dron = []; this.z = -1;
      if (!a || !g) return;
      try { g.gain.cancelScheduledValues(a.currentTime); g.gain.setTargetAtTime(.0001, a.currentTime, .25); } catch (e) { }
      setTimeout(() => { d.forEach(o => { try { o.stop(); } catch (e) { } }); try { g.disconnect(); } catch (e) { } }, 1500);
    }
  });

  Object.assign(INTRO, {
    10: ['💠 El <b>cristal frágil</b> es sólido, pero se <b>agrieta</b> cada vez que algo ATERRIZA encima (caminar no cuenta).', '💥 A la <b>segunda caída</b> se rompe y deja un hueco. ¡Sube, vuelve a caer… y rómpelo para pasar!', '⭐ Las <b>gemas de cielo</b> son opcionales: recógelas para el bonus.'],
    11: ['📦 Una <b>caja</b> que cae sobre el cristal también lo golpea: ¡úsala de martillo!', '⚠️ Cuidado: bajo el cristal te esperan <b>pinchos</b>. ¿Quién cae primero?'],
    12: ['🔥 Un <b>fuego fatuo</b> patrulla mientras tú piensas… ¡da un paso por cada acción tuya!', '💠 Mezcla cristales que se rompen con una secuencia. ¡Piensa cada giro!']
  });
  function iniciar(o) {
    mudo = !!(window.NJAudio && NJAudio.silenciado());   // arranca como lo dejó el jugador (silencio global)
    o = o || {};
    Object.keys(RUTA).forEach(k => IMG(RUTA[k]));
    const marco = document.getElementById('marco'), cv = document.getElementById('cv'), ctx = cv.getContext('2d');
    const heroe = o.heroe === 'kage' ? 'kage' : 'sakura';
    const HM = heroe === 'kage' ? window.ANTAREZ_MANIFEST : window.SAKURA_EVE_MANIFEST;
    const frames = n => (HM && HM.animations && HM.animations[n] && HM.animations[n].frames) || [];
    const fps = n => (HM && HM.animations && HM.animations[n] && HM.animations[n].fps) || 8;
    ['idle', 'walk'].forEach(n => frames(n).forEach(f => IMG(HM.base + (HM.rutaJuego ? HM.rutaJuego(f.file) : f.file))));
    const POSES = ['caer_1', 'caer_2', 'aterrizar', 'girar_mundo', 'pensando', 'asustada', 'celebrar_1', 'celebrar_2'];
    const poseImg = n => IMG(A + 'nivel4/heroe/' + (heroe === 'kage' ? 'antarez' : 'sakura') + '/' + n + '.png');
    POSES.forEach(poseImg);
    const retrato = UI + 'retratos/' + (heroe === 'kage' ? 'antarez' : 'sakura') + '_normal.png'; IMG(retrato);
    const ov = document.createElement('div'); ov.id = 'ov'; marco.appendChild(ov);

    // ── lienzos auxiliares (a la resolución del lienzo principal) ──
    let q = 1, esc = 1, rc, nc, vc, tc, mc, lc, rcx, ncx, vcx, tcx, mcx, lcx, bgNeg = /** @type {any} */ ({});
    const mk = () => { const c = document.createElement('canvas'); c.width = c.height = Math.round(RS * q); return c; };
    function ajustar() {
      const iw = window.innerWidth, ih = window.innerHeight; esc = Math.min(iw / W, ih / H);
      marco.style.width = Math.floor(W * esc) + 'px'; marco.style.height = Math.floor(H * esc) + 'px'; marco.style.setProperty('--u', (esc * 0.62) + 'px');
      q = clamp(esc * Math.min(window.devicePixelRatio || 1, 2), 0.6, 2); cv.width = Math.round(W * q); cv.height = Math.round(H * q); cv.style.width = '100%'; cv.style.height = '100%';
      rc = mk(); nc = mk(); vc = mk(); tc = mk(); mc = mk(); lc = mk(); lcx = lc.getContext('2d'); rcx = rc.getContext('2d'); ncx = nc.getContext('2d'); vcx = vc.getContext('2d'); tcx = tc.getContext('2d'); mcx = mc.getContext('2d'); bgNeg = {};
    }
    window.addEventListener('resize', ajustar); ajustar();

    // ───────────────────────── estado ─────────────────────────
    let E = null, V = null, salaIdx = 0, vivo = true, raf = 0, ultimo = 0, pausa = false, enJuego = false, pila = [], tablasDelNivel = [2, 3, 4, 5, 6, 7, 8, 9];
    const tot = { errores: 0, aciertos: 0, pistas: 0, pasos: 0, deshacer: 0, estrellas: [] };
    const fallos = Object.assign({}, (o.perfil && o.perfil.nivel4 && o.perfil.nivel4.fallos) || {});
    const toasts = []; let particulas = [];
    const zonaVis = { cur: -1, prev: -1, t0: -99 };   // zona cuyo paisaje se ve (y la anterior, mientras dura el fundido)
    let musicaOn = false;                              // la música ambiente solo suena después del primer toque (política de audio del navegador)
    /** @type {any} */ let trans = null;                  // transición entre salas (sale → título → abre)
    const nearB = /** @type {any} */ ({});             // capa cercana del paisaje, ya horneada por tema
    const toast = (t, c, d) => !toasts.some(x => x.t === t) && toasts.push({ t, c: c || '#fff', d: d || 2.2, t0: performance.now() / 1000 });

    function cargarSala(i, mantenerNumeros) {
      salaIdx = i; const def = SA.copia(i);
      { const z = zonaDe(i); if (zonaVis.cur < 0) zonaVis.cur = z; else if (z !== zonaVis.cur) { zonaVis.prev = zonaVis.cur; zonaVis.cur = z; zonaVis.t0 = performance.now() / 1000; } }
      E = Lg.crear(def); E.tablas = def.tablas; E.def = def;
      // evitar repetir las preguntas que el niño ya domina: pesa más lo que falló
      Lg.rellenar(E, def.tablas, Math.random, null);
      pila = [];
      V = { hx: E.hero.x, hy: E.hero.y, en: E.enemigos.map(e => ({ x: e.x, y: e.y })), cj: E.cajas.map(e => ({ x: e.x, y: e.y })), pm: E.moviles.map(e => ({ x: e.x, y: e.y })), fr: E.frag.map(f => f.n), gm: E.gm, ang: 0, angObj: 0, mira: 1, mov: 0, cola: [], seg: null, pend: null, inks: /** @type {any[]} */ ([]), ordenRest: [], restPos: {}, t0: performance.now() / 1000, fx: [], pista: null, ultimaAccion: performance.now() / 1000, aterrizaT: 0, susto: 0, tShake: {}, aviso: performance.now() / 1000, erroresSala: 0, pistasSala: 0, ganaT: 0, muertoT: 0, rVis: 0, orden: /** @type {number[]} */ ([]), coach: null, guiaPasos: null, guiaMeta: 0, nudge: false, idle: false };
      try { const pl = Lg.plan(E, 400000); if (pl) V.orden = pl.orden.slice(0, E.retos.length); } catch (e) { /* sin plan: no se marca «primero» */ }
      if (def.tinte0 > 0) V.inks.push({ cx: 0, cy: 0, t0: -99, rMax: def.tinte0 * 14 * T, base: true, lobes: lobulos(i + 7) });
      const ex = findXY('X'); if (ex && V.inks[0]) { V.inks[0].cx = (ex[0] + .5) * T; V.inks[0].cy = (ex[1] + .5) * T; }
      particulas = [];
    }
    function findXY(c) { for (let y = 0; y < E.h; y++) for (let x = 0; x < E.w; x++) if (E.mapa[y][x] === c) return [x, y]; return null; }
    function lobulos(seed) { const r = []; for (let k = 0; k < 7; k++) r.push({ a: hash(seed, k) * 6.283, d: 0.15 + hash(k, seed) * 0.5, s: 0.55 + hash(seed + k, 3) * 0.45 }); return r; }

    // ───────────────────────── animación de las acciones ─────────────────────────
    const SPEED = { giro: 0.45, paso: 0.13, cae: 0.085 };
    function accion(a) {
      if (!enJuego || pausa || !E || E.gana) return;
      if (V.seg || V.cola.length) { V.pend = a; return; }
      if (E.muerto) return;
      const antes = Lg.clonar(E), rAntes = E.r;
      const res = Lg.aplicar(E, a, true);
      if (!res.valida) { if (a === 'L' || a === 'R') { V.tShake.hero = performance.now() / 1000; tono(110, 0.08, 'square', 0.04); } else if (res.sinGiros) { toast('🔄 ¡Sin giros! Solo puedes caminar. Toca ↶ para deshacer.', '#ffb3b3', 3); tono(140, 0.2, 'square', 0.05); } return; }
      pila.push(antes); if (pila.length > 200) pila.shift(); tot.pasos++; V.ultimaAccion = performance.now() / 1000; V.nudge = false; V.idle = false;
      if (V.guiaPasos) { if (V.guiaPasos[0] === a) { V.guiaPasos.shift(); V.pista = V.guiaPasos.length ? { a: V.guiaPasos[0], hasta: Infinity } : null; if (!V.guiaPasos.length) V.guiaPasos = null; } else { V.guiaPasos = null; V.pista = null; } }
      if (V.coach) { if (V.coach.paso === 0 && (a === 'L' || a === 'R')) V.coach.paso = 1; else if (V.coach.paso === 1 && (a === 'CW' || a === 'CCW')) V.coach.paso = 2; }
      V.mira = (a === 'L') ? -1 : (a === 'R') ? 1 : V.mira;
      const trazo = res.trazo || [];
      if (a === 'CW' || a === 'CCW') { V.angObj += a === 'CW' ? 90 : -90; V.cola.push({ tipo: 'giro', dur: SPEED.giro, desde: V.ang, hasta: V.angObj }); sfx.giro(); vib(10); if (E.maxGiros != null) { const q = E.maxGiros - E.giros; if (q === 1) toast('⚠️ Te queda 1 giro', '#ffe27a', 2.2); else if (q === 0) toast('🔄 ¡Sin giros! Ahora solo caminas', '#ffb3b3', 2.6); } }
      let prev = { hero: { x: antes.hero.x, y: antes.hero.y }, enemigos: antes.enemigos.map(e => ({ x: e.x, y: e.y })), cajas: antes.cajas.map(e => ({ x: e.x, y: e.y })) };
      let ci = 0;   // cada casilla de caída tarda menos que la anterior: la gravedad ACELERA
      trazo.forEach((s, i) => {
        if ((a === 'CW' || a === 'CCW') && i === 0) { prev = s; return; }
        V.cola.push({ tipo: (i === 0 && (a === 'L' || a === 'R')) ? 'paso' : 'cae', dur: s.tp ? .26 : (i === 0 && (a === 'L' || a === 'R')) ? SPEED.paso : Math.max(.04, SPEED.cae * Math.pow(.9, ci++) * 1.12), de: prev, a: s });
        prev = s;
      });
      V.cola.push({ tipo: 'fin', dur: 0, ev: res.ev });
    }
    function avanzaCola(dt) {
      let guard = 0;
      while (guard++ < 8) {
        if (!V.seg) { if (!V.cola.length) break; V.seg = V.cola.shift(); V.seg.t = 0; if (V.seg.tipo === 'fin') { finAccion(V.seg.ev); V.seg = null; continue; } }
        const s = V.seg; s.t += dt; const k = clamp(s.t / s.dur, 0, 1);
        if (s.tipo === 'giro') V.ang = lerp(s.desde, s.hasta, ease(k) + (REDUCIR ? 0 : .045 * Math.sin(Math.PI * clamp((k - .55) / .45, 0, 1))));
        else { const kh = s.a.tp ? (k < .5 ? 0 : 1) : k; V.hx = lerp(s.de.hero.x, s.a.hero.x, kh); V.hy = lerp(s.de.hero.y, s.a.hero.y, kh); V.en = s.a.enemigos.map((e, i) => ({ x: lerp(s.de.enemigos[i].x, e.x, k), y: lerp(s.de.enemigos[i].y, e.y, k) })); V.cj = s.a.cajas.map((e, i) => ({ x: lerp(s.de.cajas[i].x, e.x, k), y: lerp(s.de.cajas[i].y, e.y, k) })); V.mov = s.a.tp ? 0 : 1; if (s.tipo === 'paso') polvoEmpuje(s); }
        if (k >= 1) { dt = s.t - s.dur; if (s.tipo === 'cae') { V.cn = (V.cn || 0) + 1; sfxCajas(s); sfxAter(s); } else if (s.tipo === 'paso') sfx.paso(); if (s.a) sincSnap(s.a); V.seg = null; if (!V.cola.length) V.mov = 0; } else break;
      }
      if (!V.seg && !V.cola.length) { V.fr = E.frag.map(f => f.n); V.gm = E.gm; V.mov = 0; V.hx = E.hero.x; V.hy = E.hero.y; V.en = E.enemigos.map(e => ({ x: e.x, y: e.y })); V.cj = E.cajas.map(e => ({ x: e.x, y: e.y })); if (V.pend) { const p = V.pend; V.pend = null; accion(p); } }
    }
    /** Polvo al empujar una caja: se arrastra por el suelo. */
    function polvoEmpuje(s) { if (!s.de.cajas) return; s.de.cajas.forEach((c, i) => { const b = s.a.cajas[i]; if ((c.x !== b.x || c.y !== b.y) && V.cj[i] && Math.random() < .5) chispas(cx(V.cj[i].x), cx(V.cj[i].y) + T * .38, '#e0cba0', 1); }); }
    /** Una caja que deja de moverse = aterrizó: golpe seco, polvo, temblor según la altura y aplastamiento. */
    function sfxCajas(s) {
      if (!s.a.cajas) return; const ahora = performance.now() / 1000; V.cajaT = V.cajaT || []; V.cajaSq = V.cajaSq || [];
      s.a.cajas.forEach((b, i) => {
        const c = s.de.cajas[i]; if (c.x === b.x && c.y === b.y) return;
        if (V.cola.some(q => q.a && q.a.cajas && q.a.cajas[i] && (q.a.cajas[i].x !== b.x || q.a.cajas[i].y !== b.y))) return;   // todavía va cayendo
        const n = V.cn || 1; V.cajaT[i] = ahora; V.cajaSq[i] = Math.min(.3, .1 + n * .04);
        tono(70, .16, 'square', .09); tono(46, .24, 'triangle', .08, .02); chispas(cx(b.x), cx(b.y) + T * .3, '#e0cba0', 8 + Math.min(10, n * 2)); camara(2 + Math.min(6, n * 1.2), .24, .004); vib(n > 2 ? 16 : 8); if (n >= 3) destello(cx(b.x), cx(b.y) + T * .3, '#ffe9b0', T * 2.2, .35);
      });
    }
    function sfxAter(s) { if (s.a.hero.x === E.hero.x && s.a.hero.y === E.hero.y && !V.cola.some(c => c.tipo === 'cae')) { sfx.aterriza(); V.aterrizaT = performance.now() / 1000; const n = V.cn || 1; V.sq = Math.min(.26, .07 + n * .035); if (n >= 3) destello(cx(E.hero.x), cx(E.hero.y) + T * .3, '#ffffff', T * 2.4, .4); V.cn = 0; camara(2 + Math.min(6, n * 1.4), .26, .006 + Math.min(.02, n * .004)); vib(n > 2 ? 14 : 8); chispas((E.hero.x + .5) * T, (E.hero.y + 1) * T - 4, '#ffffff', 6 + Math.min(10, n * 2)); } }

    // ───────────────────────── cristal frágil y gemas de cielo: efectos al ocurrir (cada casilla de la animación) ─────────────────────────
    /** Pasa lo que cambió en esta casilla de la animación (grietas, gemas) al dibujo y lanza sus efectos justo cuando ocurre. */
    function sincSnap(a) {
      if (!a || !a.fr || !V.fr) return;
      a.fr.forEach((n, i) => { const v = V.fr[i] || 0; if (n > v && E.frag[i]) fragilGolpe(i, n); V.fr[i] = n; });
      if (a.gm !== V.gm) { for (let i = 0; i < E.gemas.length; i++) if ((a.gm & (1 << i)) && !((V.gm || 0) & (1 << i))) gemaRecogida(i, a.gm); V.gm = a.gm; }
    }
    /** n = golpes recibidos: 1 → agrietado, 2 → roto (flash, esquirlas y anillo; lo que estaba encima sigue cayendo). */
    function fragilGolpe(i, n) {
      const f = E.frag[i], ahora = performance.now() / 1000;
      if (n < 2) {
        tono(1760, .07, 'triangle', .07); tono(1320, .12, 'sine', .06, .03); ruido(.08, .05, 0, 5200, 1, 'highpass'); chispas(cx(f.x), cx(f.y), '#bdf3ff', 14);
        efecto('f_anillo', f.x, f.y + .3, ahora, .55, T * .5, T * 1.9); camara(2.4, .2, .004); vib(8); toast('💠 ¡Se agrietó! Otro aterrizaje y se rompe.', '#bdf3ff', 2.6);
      } else {
        [880, 660, 440].forEach((fq, k) => tono(fq, .18, 'sawtooth', .06, k * .04, fq / 3, .1)); ruido(.35, .09, 0, 3600, .9, 'highpass'); chispas(cx(f.x), cx(f.y), '#ff9be8', 34); chispas(cx(f.x), cx(f.y), '#bdf3ff', 18);
        efecto('f_2', f.x, f.y, ahora, .22, T * 1.1, T * 1.3); efecto('f_esq', f.x, f.y, ahora + .04, .85, T * .9, T * 2.8, .45); efecto('f_anillo2', f.x, f.y + .3, ahora, .65, T * .6, T * 2.6);
        destello(cx(f.x), cx(f.y), '#d58bff', T * 3.2, .5); camara(6, .4, .02); vib([20, 30, 20]); toast('💥 ¡El cristal se rompió!', '#ff9be8', 2.3);
      }
    }
    function gemaRecogida(i, mask) {
      const q = E.gemas[i], ahora = performance.now() / 1000, n = bits(mask), t = E.gemas.length;
      [1319, 1568, 2093].forEach((fq, k) => tono(fq, .28, 'triangle', .08, k * .06, 0, .4, 5)); chispas(cx(q.x), cx(q.y), '#ffe27a', 24); destello(cx(q.x), cx(q.y), '#ffd84a', T * 2.6, .6);
      efecto('g_dest', q.x, q.y, ahora, .6, T * .6, T * 2.1); efecto('e_estrellas', q.x, q.y - .4, ahora, 1.1, T * 1, T * 2); vib(10); V.gemT = ahora;
      toast('⭐ ¡Gema de cielo! ' + n + '/' + t + (n === t ? ' — ¡todas!' : ''), '#ffe27a', 2);
    }

    function finAccion(ev) {
      const ahora = performance.now() / 1000;
      (ev || []).forEach(e => {
        if (e.t === 'cristal') {
          V.restPos[e.n] = [(e.x + .5) * T, (e.y + .5) * T]; V.ordenRest.push(e.n);
          const idx = V.ordenRest.length, req = bits(E.req), frac = E.fases ? (E.fase + 1) / E.fases.length : (req <= 1 ? 1 : idx / req);
          V.inks.push({ n: e.n, cx: (e.x + .5) * T, cy: (e.y + .5) * T, t0: ahora, rMax: (frac >= 1 ? 15 : lerp(4.6, 10, Math.pow(frac, 1.3))) * T, lobes: lobulos(e.n * 13 + salaIdx) });
          chispas((e.x + .5) * T, (e.y + .5) * T, COL[e.n - 1], 46); sfx.cristal();
          V.alegreT = ahora; V.lentoT0 = ahora;   // el héroe salta de alegría y el tiempo se frena un instante
          if (!REDUCIR) { V.vuelos = V.vuelos || []; V.gemLlega = V.gemLlega || {}; const pp = pantallaDe(e.x, e.y); V.vuelos.push({ n: e.n, x0: pp[0], y0: pp[1], t0: ahora + .35, dur: .85 }); V.gemLlega[e.n] = ahora + 1.2; setTimeout(() => { if (vivo) sfx.vuelo(); }, 350); }
          V.hit = ahora + .09; camara(6.5, .6, .03, .09); vib([18, 40, 30]); destello((e.x + .5) * T, (e.y + .5) * T, COL[e.n - 1], T * 5, .9);
          efecto(V.ordenRest.length % 2 ? 'e_tinta1' : 'e_tinta2', e.x, e.y, ahora, 1.1, T * .6, T * 3.4); efecto('e_onda', e.x, e.y, ahora, 1.3, T * .8, T * 9); efecto('e_destello', e.x, e.y, ahora, .7, T * .8, T * 2.6); efecto('e_estrellas', e.x, e.y - .6, ahora + .15, 1.5, T * 1.2, T * 2.4);
          toast('✨ ¡Cristal ' + NOMBRE_RETO[retoDe(e.n).tipo].toLowerCase() + ' restaurado!', COL[e.n - 1], 2.4);
        } else if (e.t === 'acierto') { sfx.bien(); tot.aciertos++; registrar(retoMult(), true); finCoach(); const rm = retoMult(); if (rm) rm.malos = 0; }
        else if (e.t === 'paso') { sfx.losa(); chispas((e.x + .5) * T, (e.y + .5) * T, '#ffffff', 10); }
        else if (e.t === 'error') {
          sfx.error(); camara(3.2, .3, 0); vib(25); V.susto = ahora; V.tShake['p' + e.pad] = ahora; tot.errores++; V.erroresSala++;
          const r = E.retos.find(r => r.pads && r.pads[e.pad]);
          finCoach(); if (r) r.malos = (r.malos || 0) + 1;
          if (r && r.tipo === 'mult') { registrar(r, false); toast('Casi… ' + r.q.T + ' × ' + r.q.n + ' no es ' + r.pads[e.pad].n + '. ¡Inténtalo otra vez!', '#ffb3b3', 3); if (r.malos >= 2) toast('💡 Cuenta de ' + r.q.T + ' en ' + r.q.T + ': ' + Lg.cuentaDe(r.q.T, r.q.n).join(', ') + ', …', '#ffe27a', 5); }
          else { toast('Ese no era el siguiente. ¡Empieza la secuencia de nuevo!', '#ffb3b3', 3); if (r && r.malos >= 2) toast('💡 Empieza por el ' + r.T + ', luego el ' + r.T * 2 + ', luego el ' + r.T * 3, '#ffe27a', 5); }
        } else if (e.t === 'interruptor') { chispas((e.x + .5) * T, (e.y + .5) * T, COL[2], 20); sfx.losa(); }
        else if (e.t === 'empuja') { tono(120, .09, 'square', .06); tono(90, .12, 'triangle', .05, .05); chispas(cx(e.x), (e.y + 1) * T - 4, '#e6c79a', 8); camara(1.6, .15, 0); vib(6); }
        else if (e.t === 'llave') { [880, 1175, 1568].forEach((f, i) => tono(f, .22, 'triangle', .09, i * .07)); const lc = e.n === 1 ? '#ffd84a' : '#ff6b6b'; chispas(cx(e.x), cx(e.y), lc, 26); destello(cx(e.x), cx(e.y), lc, T * 3, .7); camara(3, .3, .01); vib([12, 20, 12]); toast('🗝️ ¡Llave! La puerta ' + (e.n === 1 ? 'dorada' : 'roja') + ' se abre', lc, 2.6); }
        else if (e.t === 'portal') { sfx.giro(); chispas(cx(e.x), cx(e.y), '#b57bff', 22); chispas(cx(e.x2), cx(e.y2), '#4be3d0', 22); destello(cx(e.x2), cx(e.y2), '#4be3d0', T * 3, .7); camara(2.4, .25, .008); vib(14); }
        else if (e.t === 'fase') {
          Lg.reordenar(E); pila = []; V.restPos = {}; V.ordenRest = []; V.abierto = false; V.guiaPasos = null; V.pista = null; V.inks.forEach(k => { if (!k.base) k.n = -1; });
          lucesSala = -1; V.hx = E.hero.x; V.hy = E.hero.y; V.en = E.enemigos.map(q => ({ x: q.x, y: q.y })); V.cj = E.cajas.map(q => ({ x: q.x, y: q.y })); V.pm = E.moviles.map(q => ({ x: q.x, y: q.y }));
          const dd = ((0 - V.angObj) % 360 + 540) % 360 - 180; V.angObj += dd; V.cola.push({ tipo: 'giro', dur: .7, desde: V.ang, hasta: V.angObj });
          V.faseT = ahora; for (let q = 0; q < 26; q++) chispas(Math.random() * RS, Math.random() * RS, q % 2 ? '#9a90c8' : '#d9b3ff', 2); sfx.giro(); sfx.cristal(); camara(14, .9, .05); vib([30, 40, 30, 40, 80]); destello(RS / 2, RS / 2, '#c28bff', T * 8, 1.2);
          toast('⚡ ¡El Guardián reordena la sala! Fase ' + (E.fase + 1) + ' de ' + E.fases.length, '#d9b3ff', 3.2);
          try { const pl = Lg.plan(E, 400000); V.orden = pl ? pl.orden.slice(0, E.retos.length) : []; } catch (er) { V.orden = []; }
        }
        else if (e.t === 'muerte') { sfx.muerte(); V.muertoT = ahora; V.hit = ahora + .08; camara(10, .6, .045, .08); vib([60, 30, 60]); chispas(cx(E.hero.x), cx(E.hero.y), '#ff4d6d', 38); destello(cx(E.hero.x), cx(E.hero.y), '#ff4d6d', T * 3.6, .6); setTimeout(() => { if (vivo) reaparecer(); }, 900); }
        else if (e.t === 'gana') { V.ganaT = ahora; camara(5, .7, .025); vib([20, 40, 20, 40, 60]); for (let i = 0; i < 4; i++) efecto('e_petalos', 1 + i * 2, -1, ahora + i * .3, 2.8, T * 1.6, T * 1.6, 9.5); efecto('e_estrellas', E.hero.x, E.hero.y - 1, ahora, 1.6, T * 1.4, T * 2.8); sfx.gana(); setTimeout(() => { if (vivo) salaCompletada(); }, 1500); }
      });
      if (E.rest === E.req && !V.abierto && !E.gana) { V.abierto = true; V.abiertoT = ahora; camara(2.6, .45, .012); { const px = findXY('X'); if (px) destello(cx(px[0]), cx(px[1]), '#fff3b0', T * 6, 1.1); } vib([12, 30, 12]); toast('🌀 ¡El portal está abierto!', '#fff3b0', 2.6); }
    }
    const finCoach = () => { if (V.coach) { V.coach = null; V0.coachHecho = true; } };
    const bits = m => { let n = 0; while (m) { n += m & 1; m >>= 1; } return n; };
    const retoDe = n => E.retos.find(r => r.cristal === n);
    const retoMult = () => E.retos.find(r => r.tipo === 'mult');
    function registrar(r, ok) { if (!r || !r.q || !r.q.T || !r.q.n) return; const k = r.q.T + 'x' + r.q.n; fallos[k] = Math.max(0, (fallos[k] || 0) + (ok ? -1 : 2)); if (!fallos[k]) delete fallos[k]; }

    function retrocede() {   // salas con piezas nuevas: tras caer en pinchos se vuelve UNA acción atrás (las cajas y pinchos móviles vuelven con el héroe)
      const m = E.muertes + 1, er = E.errores, ac = E.aciertos, e = pila.pop(); e.retos = E.retos; e.errores = er; e.aciertos = ac; e.muertes = m; e.def = E.def; e.tablas = E.tablas; E = e;
      E.muerto = false; V.muertoT = 0; const d = ((E.r * 90 - V.angObj) % 360 + 540) % 360 - 180; V.angObj += d; V.cola.push({ tipo: 'giro', dur: 0.4, desde: V.ang, hasta: V.angObj });
      V.hx = E.hero.x; V.hy = E.hero.y; V.en = E.enemigos.map(x => ({ x: x.x, y: x.y })); V.cj = E.cajas.map(x => ({ x: x.x, y: x.y })); V.pm = E.moviles.map(x => ({ x: x.x, y: x.y })); V.abierto = E.rest === E.req;
      V.inks = V.inks.filter(k => k.base || (E.rest & (1 << (k.n - 1)))); V.ordenRest = V.ordenRest.filter(n => E.rest & (1 << (n - 1)));
      toast('Los pinchos te devolvieron un paso. ¡Sin castigo!', '#ffe27a', 2.4);
    }
    function reaparecer() {
      if (E.def && E.def.id >= 5 && pila.length) { retrocede(); return; }
      E.muerto = false; V.muertoT = 0; E.muertes++; E.r = 0; E.hero.x = E.inicio.x; E.hero.y = E.inicio.y;
      let g = 0; while ((E.mapa[E.hero.y][E.hero.x] !== '.' && E.mapa[E.hero.y][E.hero.x] !== 'H') && g++ < 20) E.hero.y--;
      Lg.caer(E, null);
      const d = ((0 - V.angObj) % 360 + 540) % 360 - 180; V.angObj += d;
      V.cola.push({ tipo: 'giro', dur: 0.5, desde: V.ang, hasta: V.angObj }); V.hx = E.hero.x; V.hy = E.hero.y; V.en = E.enemigos.map(e => ({ x: e.x, y: e.y }));
      toast('Los pinchos te devolvieron al inicio. ¡Sin problema!', '#ffe27a', 2.4);
    }
    function deshacer() {
      if (!enJuego || pausa || V.seg || V.cola.length) return; if (!pila.length) { toast('No hay nada que deshacer', '#ffffff', 1.2); return; }
      V.guiaPasos = null; V.pista = null; const e = pila.pop(); e.retos = E.retos; e.errores = E.errores; e.aciertos = E.aciertos; e.def = E.def; e.tablas = E.tablas; E = e; tot.deshacer++;
      const d = ((E.r * 90 - V.angObj) % 360 + 540) % 360 - 180; V.angObj += d; V.cola.push({ tipo: 'giro', dur: 0.3, desde: V.ang, hasta: V.angObj });
      V.hx = E.hero.x; V.hy = E.hero.y; V.en = E.enemigos.map(x => ({ x: x.x, y: x.y })); V.cj = E.cajas.map(x => ({ x: x.x, y: x.y })); V.pm = E.moviles.map(x => ({ x: x.x, y: x.y })); V.abierto = E.rest === E.req;
      V.inks = V.inks.filter(k => k.base || (E.rest & (1 << (k.n - 1)))); V.ordenRest = V.ordenRest.filter(n => E.rest & (1 << (n - 1))); sfx.paso();
    }
    function reiniciar() {
      if (!enJuego || pausa) return; V.guiaPasos = null; V.pista = null; const nums = E.todosRetos.map(r => JSON.parse(JSON.stringify({ q: r.q, pads: r.pads })));
      const def = SA.copia(salaIdx); const antE = E.errores; const nuevoE = Lg.crear(def); nuevoE.todosRetos.forEach((r, i) => { r.q = nums[i].q; r.pads = nums[i].pads; }); nuevoE.tablas = def.tablas; nuevoE.def = def; nuevoE.errores = antE;
      E = nuevoE; pila = []; V.cola = []; V.seg = null; V.pend = null; lucesSala = -1; V.hx = E.hero.x; V.hy = E.hero.y; V.en = E.enemigos.map(e => ({ x: e.x, y: e.y })); V.cj = E.cajas.map(e => ({ x: e.x, y: e.y })); V.pm = E.moviles.map(e => ({ x: e.x, y: e.y }));
      const d = ((0 - V.angObj) % 360 + 540) % 360 - 180; V.angObj += d; V.cola.push({ tipo: 'giro', dur: 0.4, desde: V.ang, hasta: V.angObj });
      V.inks = V.inks.filter(k => k.base); V.ordenRest = []; V.abierto = false; toast('Sala reiniciada', '#ffffff', 1.4);
    }
    function pista() {
      if (!enJuego || pausa || V.seg || V.cola.length) return;
      const pl = Lg.plan(E, 300000);
      if (!pl) { toast('Desde aquí no hay salida. Usa ↶ Deshacer o ↺ Reiniciar.', '#ffe27a', 3.2); return; }
      if (!pl.sol.length) return;
      V.guiaPasos = pl.sol.slice(0, 3); V.pista = { a: V.guiaPasos[0], hasta: Infinity }; tot.pistas++; V.pistasSala++;
      const rr0 = pl.hitos.length ? E.retos.findIndex(r => r.cristal === pl.hitos[0].n) : -1; V.guiaMeta = rr0 + 1;
      toast('💡 Siguiente paso: ' + ACC_TXT[pl.sol[0]], '#ffe27a', 3.4);
    }
    const recomendado = () => {
      if (!E || E.retos.length < 2) return 0; const ord = V.orden || [];
      for (let i = 0; i < ord.length; i++) if (!(E.rest & (1 << (ord[i] - 1)))) return ord[i];
      const r = E.retos.find((q, i) => !E.hechoReto[i]); return r ? r.cristal : 0;
    };
    /** La meta de ahora, en una frase: la pregunta que conviene hacer primero (según el solucionador). */
    function meta() {
      if (E.rest === E.req) return { txt: '¡Todo restaurado! Corre al portal de salida', c: '#fff3b0', n: 0 };
      const rc = recomendado(), r = rc ? retoDe(rc) : E.retos.find((q, i) => !E.hechoReto[i]); if (!r) return null;
      const txt = r.tipo === 'mult' ? 'Resuelve ' + r.q.T + ' × ' + r.q.n + ' y pisa su resultado' : r.tipo === 'sec' ? 'Pisa ' + r.orden.map((_, i) => r.T * (i + 1)).join(' → ') + ' en orden' : 'Lleva la sombra de piedra al interruptor ◎';
      return { txt, c: COL[r.cristal - 1], n: E.retos.indexOf(r) + 1 };
    }
    function ayudaHtml() {
      if (!E || !E.def || E.def.id < 5) return AYUDA_HTML;
      const extra = '<span>📦 <b>CAJA</b>: empújala caminando; cae con la gravedad. Tapa pinchos y sirve de escalón.</span><span>🗝️ <b>LLAVE</b> abre su puerta · 🟩 <b>PLACA</b> abre su puerta mientras algo la pisa.</span>' +
        '<span>🌀 <b>PORTALES</b> A y B son gemelos · 🔥 <b>FUEGOS FATUOS</b> dan un paso por cada acción tuya.</span><span>💠 <b>CRISTAL FRÁGIL</b>: se agrieta cada vez que algo ATERRIZA encima y se rompe a la 2ª caída.</span><span>⭐ <b>GEMAS DE CIELO</b>: opcionales, ¡dan el bonus «perfecto»!</span><span>⟳ Algunas salas tienen <b>límite de giros</b>.</span>';
      return AYUDA_HTML.replace(/<\/div>$/, extra + '</div>');
    }
    function ayuda() {
      if (!enJuego || pausa || (E && E.gana)) return; pausa = true;
      pantalla(ayudaHtml() + '<button id="vale" type="button">▶ ¡A JUGAR!</button>', 'pausa');
      document.getElementById('vale').onclick = () => { pausa = false; pantalla(''); V.ultimaAccion = performance.now() / 1000; };
    }

    // ───────────────────────── efectos con imagen (tinta, onda, destello, estrellas, pétalos) ─────────────────────────
    /** x,y en casillas del mundo; crece de s0 a s1 (px) y se desvanece. caida = casillas que baja mientras dura. */
    function efecto(k, x, y, t0, dur, s0, s1, caida) { V.fx.push({ k, x: (x + .5) * T, y: (y + .5) * T, t0, dur, s0, s1, caida: (caida || 0) * T }); }
    function dibujaEfectos(g, now) {
      V.fx = V.fx.filter(f => now - f.t0 < f.dur);
      V.fx.forEach(f => { const p = (now - f.t0) / f.dur; if (p < 0) return; const im = IMG(RUTA[f.k]); if (!listo(im)) return;
        const e = 1 - Math.pow(1 - p, 3), s = lerp(f.s0, f.s1, e), a = f.k === 'e_petalos' ? Math.sin(Math.PI * p) : (p < .15 ? p / .15 : 1 - Math.pow((p - .15) / .85, 1.5)), r = im.naturalHeight / im.naturalWidth;
        local(g, f.x + (f.k === 'e_petalos' ? Math.sin(p * 6) * 14 : 0), f.y + f.caida * p - (f.k === 'e_estrellas' ? p * T * .8 : 0), () => { g.globalAlpha = clamp(a, 0, 1); g.drawImage(im, -s / 2, -s * r / 2, s, s * r); g.globalAlpha = 1; });
      });
    }
    // ───────────────────────── partículas ─────────────────────────
    function chispas(x, y, c, n) { const ga = V ? V.ang * Math.PI / 180 : 0, gx = Math.sin(ga), gy = Math.cos(ga); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = 40 + Math.random() * 190; particulas.push({ x, y, vx: Math.cos(a) * v - gx * 30, vy: Math.sin(a) * v - gy * 30, t: 0, vida: 0.6 + Math.random() * 0.8, c, r: 2 + Math.random() * 3.5 }); } }

    // ───────────────────────── dibujo ─────────────────────────
    function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
    function local(g, x, y, fn) { g.save(); g.translate(x, y); g.rotate(-V.ang * Math.PI / 180); fn(); g.restore(); }
    const cx = x => (x + .5) * T;
    /** Inercia: al girar la sala, héroe, cajas y sombras se balancean como péndulos sobre sus pies. */
    function balanceo(g) { if (REDUCIR || !V || !V.dA) return; const r = clamp(-V.dA * .025, -.3, .3); g.translate(0, T / 2); g.rotate(r); g.translate(0, -T / 2); }
    function solidoVis(x, y) { const t = E.mapa[y][x]; if (t === '#') return true; if (!Lg.esFantasma(t)) return false; const n = t.charCodeAt(0) - 49; if (!(E.rest & (1 << (n + 0)))) return false;
      const k = V.inks.find(k => k.n === n + 1); if (!k) return true; const d = Math.hypot(cx(x) - k.cx, cx(y) - k.cy), r = k.rMax * ease(clamp((performance.now() / 1000 - k.t0) / 1.1, 0, 1)); return d <= r || (performance.now() / 1000 - k.t0) > 1.4; }

    /** 0 = zona sin color · 1 = zona restaurada (el color vuelve poco a poco dentro de CADA zona). */
    function colorZona() {
      const z = Math.max(0, zonaVis.cur), ini = ZONAS[z].ini, n = zonaFin(z) - ini + 1;
      const frac = V && V.ganaT ? 1 : (E && E.req ? bits(E.rest) / bits(E.req) : 0);
      return clamp((salaIdx - ini + frac) / n, 0, 1);
    }

    // — sala en color (mundo normal), se dibuja sin rotar; luego se convierte a negativo —
    // ───────────────────────── paisaje por zonas con parallax ─────────────────────────
    /** Capa cercana: la mitad baja del paisaje, oscurecida y con el borde de arriba desvanecido (se hornea una vez por tema). */
    function capaCercana(clave, im) {
      let c = nearB[clave]; if (c) return c;
      const nh = im.naturalHeight, sh = Math.round(nh * .6);
      c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = sh; const b = c.getContext('2d');
      b.drawImage(im, 0, nh - sh, im.naturalWidth, sh, 0, 0, im.naturalWidth, sh);
      b.globalCompositeOperation = 'multiply'; b.fillStyle = 'rgb(150,150,185)'; b.fillRect(0, 0, c.width, sh);
      b.globalCompositeOperation = 'destination-in'; const gr = b.createLinearGradient(0, 0, 0, sh); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.5, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); b.fillStyle = gr; b.fillRect(0, 0, c.width, sh);
      nearB[clave] = c; return c;
    }
    /** Dos capas que se mueven a distinta velocidad (lejana y cercana). La sala gira, pero el paisaje se queda de pie; al girar y al avanzar de sala el paisaje se desplaza. */
    function capasPaisaje(g, clave, a, now) {
      const im = IMG(RUTA[clave]); if (!listo(im) || a <= 0) return;
      const frac = V && V.ganaT ? 1 : (E && E.req ? bits(E.rest) / bits(E.req) : 0), prog = clamp((salaIdx + frac) / SA.salas.length, 0, 1);
      const ang = (V ? V.ang : 0) * Math.PI / 180, calma = REDUCIR ? 0 : 1, deriva = Math.sin(now * .045) * .04 * calma;
      const nw = im.naturalWidth, nh = im.naturalHeight, HH = RS * 1.45;   // cubre el cuadrado aunque gire
      g.save(); g.translate(RS / 2, RS / 2); g.rotate(-ang);
      { const sc = HH / nh, w = nw * sc, u = clamp(.5 + .07 * Math.sin(ang) + .28 * (prog - .5) + deriva, 0, 1);
        g.globalAlpha = .5 * a; g.drawImage(im, -HH / 2 - u * (w - HH), -HH / 2, w, HH); }
      { const cer = capaCercana(clave, im), sc = HH / nh * 1.3, w = cer.width * sc, h = cer.height * sc, u = clamp(.5 + .16 * Math.sin(ang) + .6 * (prog - .5) + deriva * 2, 0, 1);
        g.globalAlpha = .55 * a; g.drawImage(cer, -HH / 2 - u * (w - HH), HH / 2 - h + 12 * Math.cos(ang) * calma, w, h); }
      g.restore(); g.globalAlpha = 1;
    }
    function paisajeSala(g, now) {
      if (zonaVis.cur < 0) return;
      const k = zonaVis.prev >= 0 ? clamp((now - zonaVis.t0) / 1.6, 0, 1) : 1;
      if (k < 1) capasPaisaje(g, ZONAS[zonaVis.prev].tema, 1, now);
      capasPaisaje(g, ZONAS[zonaVis.cur].tema, k, now);
    }

    function dibujaSala(now) {
      const g = rcx; g.setTransform(q, 0, 0, q, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, RS, RS);
      const gr = g.createLinearGradient(0, 0, RS, RS); gr.addColorStop(0, '#ffe3f1'); gr.addColorStop(.5, '#ffc9a8'); gr.addColorStop(1, '#9fe3ff'); g.fillStyle = gr; g.fillRect(0, 0, RS, RS);
      paisajeSala(g, now);
      if (E.fases && !REDUCIR) { const gi = IMG(RUTA.n_golem); if (listo(gi)) { const tf = V.faseT ? clamp(1 - (now - V.faseT) / 1.4, 0, 1) : 0;
        local(g, RS / 2, RS / 2, () => { const h = RS * .84, w = h * gi.naturalWidth / gi.naturalHeight; g.globalAlpha = .2 + .06 * Math.sin(now * 1.4) + .3 * tf; g.drawImage(gi, -w / 2, -h / 2 + Math.sin(now * 1.4) * 4, w, h); g.globalAlpha = 1; }); } }
      // rejilla tenue + decorado de fondo (de pie)
      g.strokeStyle = 'rgba(80,40,120,.10)'; g.lineWidth = 1; for (let i = 1; i < 9; i++) { g.beginPath(); g.moveTo(i * T, 0); g.lineTo(i * T, RS); g.moveTo(0, i * T); g.lineTo(RS, i * T); g.stroke(); }
      const deco = [RUTA.farol, RUTA.kitsune, RUTA.bambu, RUTA.torii];
      for (let y = 1; y < 8; y++) for (let x = 1; x < 8; x++) if (E.mapa[y][x] === '.' && hash(x + salaIdx * 9, y) > 0.88) {
        const pool = POOL_DECO[zonaDe(salaIdx)] || POOL_DECO[0], nuevo = IMG(RUTA['d_' + pool[Math.floor(hash(x * 3 + salaIdx, y * 7) * pool.length)]]), im = listo(nuevo) ? nuevo : IMG(deco[(x + y + salaIdx) % 4]);
        if (listo(im)) local(g, cx(x), cx(y), () => { g.globalAlpha = .55; const k = Math.min(T * 1.1 / im.naturalWidth, T * 1.15 / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k; g.drawImage(im, -w / 2, T / 2 - h, w, h); g.globalAlpha = 1; });
      }
      // 1ª pasada: costados (dan volumen 3D), 2ª: caras
      const celdas = []; for (let y = 0; y < E.h; y++) for (let x = 0; x < E.w; x++) { const t = E.mapa[y][x]; if (t === '#' || (Lg.esFantasma(t) && solidoVis(x, y))) celdas.push([x, y, t]); }
      celdas.forEach(c => local(g, cx(c[0]), cx(c[1]), () => { g.fillStyle = 'rgba(10,6,30,.65)'; rr(g, -T / 2 + 5, -T / 2 + 6, T, T, 6); g.fill(); }));
      celdas.forEach(c => local(g, cx(c[0]), cx(c[1]), () => bloque(g, c[2], c[0], c[1])));
      // fantasmas sin restaurar
      for (let y = 0; y < E.h; y++) for (let x = 0; x < E.w; x++) { const t = E.mapa[y][x]; if (Lg.esFantasma(t) && !solidoVis(x, y)) local(g, cx(x), cx(y), () => fantasma(g, +t, x, y, now)); }
      // casillas especiales
      for (let y = 0; y < E.h; y++) for (let x = 0; x < E.w; x++) { const t = E.mapa[y][x]; if (t === '.' || t === '#' || Lg.esFantasma(t)) continue; local(g, cx(x), cx(y), () => especial(g, t, x, y, now)); }
      gemasDib(g, now);
      // sombras de piedra y héroe
      V.en.forEach(e => local(g, cx(e.x), cx(e.y), () => enemigo(g, now)));
      V.cj.forEach((c, i) => local(g, cx(c.x), cx(c.y), () => { const tA = V.cajaT && V.cajaT[i] ? now - V.cajaT[i] : 9, q = tA < .4 && !REDUCIR ? (V.cajaSq[i] || .12) * Math.exp(-tA * 9) * Math.cos(tA * 24) : 0, enPlaca = E.placas.some(pl => E.cajas[i] && E.cajas[i].x === pl[0] && E.cajas[i].y === pl[1]); caja(g, now, q, enPlaca); }));
      V.pm.forEach((p, i) => local(g, cx(p.x), cx(p.y), () => movil(g, now, E.moviles[i], p)));
      local(g, cx(V.hx), cx(V.hy), () => dibujaHeroe(g, now));
      dibujaEfectos(g, now);
      // partículas
      particulas.forEach(p => { g.globalAlpha = clamp(1 - p.t / p.vida, 0, 1); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.283); g.fill(); }); g.globalAlpha = 1;
    }
    function bloque(g, t, x, y) {
      const fan = Lg.esFantasma(t), c = fan ? COL[+t - 1] : null;
      const spr = fan ? IMG(RUTA['n_b' + t]) : muroZona(); if (spr && (spr.getContext || listo(spr))) { g.drawImage(spr, -T / 2 - 1, -T / 2 - 1, T + 2, T + 2); return; }
      const gr = g.createLinearGradient(-T / 2, -T / 2, T / 2, T / 2);
      if (fan) { gr.addColorStop(0, '#fff'); gr.addColorStop(.3, c); gr.addColorStop(1, '#2a2a6a'); } else { gr.addColorStop(0, '#6e4fb0'); gr.addColorStop(.5, '#46307f'); gr.addColorStop(1, '#25173f'); }
      g.fillStyle = gr; rr(g, -T / 2, -T / 2, T, T, 6); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-T / 2 + 6, T / 2 - 4); g.lineTo(-T / 2 + 2, -T / 2 + 6); g.arcTo(-T / 2 + 2, -T / 2 + 2, -T / 2 + 8, -T / 2 + 2, 5); g.lineTo(T / 2 - 6, -T / 2 + 2); g.stroke();
      g.strokeStyle = 'rgba(10,0,40,.5)'; g.beginPath(); g.moveTo(T / 2 - 2, -T / 2 + 8); g.lineTo(T / 2 - 2, T / 2 - 6); g.lineTo(-T / 2 + 8, T / 2 - 2); g.stroke();
      // grietas y musgo (siempre iguales para cada casilla)
      g.strokeStyle = 'rgba(20,10,50,.35)'; g.lineWidth = 1.4; g.beginPath(); const h1 = hash(x, y), h2 = hash(y, x + 5); g.moveTo(-T / 2 + h1 * T, -T / 2 + 4); g.lineTo(-T / 2 + h1 * T + 8, -4 + h2 * 10); g.lineTo(-T / 2 + h2 * T, T / 2 - 4); g.stroke();
      if (!fan) { g.fillStyle = 'rgba(120,230,130,.75)'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(-T / 2 + 6 + hash(x + i, y) * (T - 12), -T / 2 + 5 + hash(y, x + i) * 12, 2 + hash(i, x + y) * 2.4, 0, 6.283); g.fill(); } }
      else { g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.moveTo(-8, -T / 2 + 6); g.lineTo(2, -T / 2 + 6); g.lineTo(-10, 8); g.lineTo(-18, 8); g.closePath(); g.fill(); }
    }
    function fantasma(g, n, x, y, now) {
      const c = COL[n - 1], pulso = .5 + .5 * Math.sin(now * 2.2 + x + y);
      const sp = IMG(RUTA.n_fantasma); if (listo(sp)) { g.globalAlpha = .38 + .2 * pulso; g.drawImage(sp, -T / 2, -T / 2, T, T); g.globalAlpha = 1; }
      g.fillStyle = c; g.globalAlpha = .1 + .08 * pulso; rr(g, -T / 2 + 3, -T / 2 + 3, T - 6, T - 6, 6); g.fill(); g.globalAlpha = .85;
      g.strokeStyle = c; g.lineWidth = 2; g.setLineDash([6, 5]); g.lineDashOffset = -now * 12; rr(g, -T / 2 + 3, -T / 2 + 3, T - 6, T - 6, 6); g.stroke(); g.setLineDash([]);
      g.globalAlpha = .5; g.lineWidth = 1.2; g.beginPath(); for (let i = -2; i <= 2; i++) { g.moveTo(-T / 2 + 6, i * 11 + 6 * Math.sin(now * 2 + i)); g.lineTo(T / 2 - 6, i * 11 - 8); } g.stroke(); g.globalAlpha = 1;
    }
    function texto(g, s, x, y, tam, col, borde, alin) { if (tam < 30) tam = Math.round(tam * 1.3); g.font = ''+tam + 'px ' + FUENTE; g.textAlign = alin || 'center'; g.textBaseline = 'middle'; if (borde) { g.lineWidth = Math.max(3, tam / 5); g.strokeStyle = borde; g.lineJoin = 'round'; g.strokeText(s, x, y); } g.fillStyle = col; g.fillText(s, x, y); }
    // ───────────────────────── piezas nuevas: caja, llave, puertas, placa, portales gemelos, pinchos móviles ─────────────────────────
    const pisada = (x, y) => (E.hero.x === x && E.hero.y === y) || E.enemigos.some(e => e.x === x && e.y === y) || E.cajas.some(e => e.x === x && e.y === y);
    const placaActiva = () => E.placas.some(p => pisada(p[0], p[1]));
    /** Caja de madera: tablones con vetas, flejes con remaches, aplastamiento al caer y brillo verde si pesa sobre una placa. */
    // ───────────────────────── arte nuevo: muros teñidos por zona, cristal frágil, gemas, fuegos fatuos ─────────────────────────
    const MURO_TINTE = ['#6fb4ff', null, '#9db0cc', '#d48cff', '#ff7e4a'], murosZ = /** @type {any} */ ({});
    /** El muro de piedra de siempre, teñido según la zona (hielo, tormenta, cristal, lava) para que cada zona se vea distinta. */
    function muroZona() {
      const z = zonaDe(salaIdx), t = MURO_TINTE[z], im = IMG(RUTA.n_muro); if (!t || !listo(im)) return im;
      let c = murosZ[z]; if (c) return c;
      c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const k = c.getContext('2d');
      k.drawImage(im, 0, 0); k.globalCompositeOperation = 'source-atop'; k.globalAlpha = .4; k.fillStyle = t; k.fillRect(0, 0, c.width, c.height);
      murosZ[z] = c; return c;
    }
    const CAJA_ZONA = [0, 1, 2, 1, 2], POOL_DECO = [[0, 4, 3, 7], [6, 5, 1, 8], [1, 2, 7, 9], [6, 4, 0, 12], [2, 10, 11, 1]];
    /** Cristal frágil: intacto → agrietado (tiembla y late en rosa) → se rompe (ya no se dibuja). Dos puntitos dicen cuántos aterrizajes aguanta. */
    function fragilDib(g, x, y, now) {
      const i = E.frag.findIndex(f => f.x === x && f.y === y); if (i < 0) return;
      const n = V.fr && V.fr[i] !== undefined ? V.fr[i] : E.frag[i].n; if (n >= 2) return;
      const sp = IMG(n === 0 ? RUTA.f_0 : RUTA.f_1), pul = .5 + .5 * Math.sin(now * (n ? 7 : 2.2) + x * 1.7 + y), tem = n && !REDUCIR ? Math.sin(now * 45 + x * 3) * 1.1 : 0;
      g.fillStyle = 'rgba(10,6,30,.65)'; rr(g, -T / 2 + 5, -T / 2 + 6, T, T, 8); g.fill();
      g.save(); g.translate(tem, 0);
      if (listo(sp)) { const h = T * 1.06, w = h * sp.naturalWidth / sp.naturalHeight; g.drawImage(sp, -w / 2, T / 2 - h + 3, w, h); }
      else { g.fillStyle = '#b05cff'; rr(g, -T / 2 + 3, -T / 2 + 3, T - 6, T - 6, 8); g.fill(); }
      g.restore();
      g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = (n ? .24 : .1) + .12 * pul; g.fillStyle = n ? '#ff8ad8' : '#9fe8ff'; rr(g, -T / 2 + 5, -T / 2 + 5, T - 10, T - 10, 8); g.fill(); g.restore();
      for (let k = 0; k < 2 - n; k++) { const px = (k - (1 - n) / 2) * 11; g.fillStyle = 'rgba(10,0,40,.7)'; g.beginPath(); g.arc(px, T / 2 - 7, 4.6, 0, 6.283); g.fill(); g.fillStyle = n ? '#ff7ac8' : '#9fe8ff'; g.beginPath(); g.arc(px, T / 2 - 7, 3.2, 0, 6.283); g.fill(); }
    }
    /** Gemas de cielo sin recoger: flotan, giran y brillan (siempre de pie, aunque la sala gire). */
    function gemasDib(g, now) {
      if (!E.gemas || !E.gemas.length) return; const im = IMG(RUTA.g_star);
      E.gemas.forEach((q, i) => {
        if ((V.gm || 0) & (1 << i)) return;
        local(g, cx(q.x), cx(q.y), () => {
          const b = REDUCIR ? 0 : Math.sin(now * 2.6 + i * 2) * 3.5, pul = .5 + .5 * Math.sin(now * 3.1 + i);
          g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(0, b, 2, 0, b, T * .62); gr.addColorStop(0, 'rgba(255,226,120,' + (.45 + .25 * pul).toFixed(2) + ')'); gr.addColorStop(1, 'rgba(255,226,120,0)'); g.fillStyle = gr; g.fillRect(-T, -T + b, T * 2, T * 2); g.restore();
          if (listo(im)) { const h = T * .74, w = h * im.naturalWidth / im.naturalHeight; g.save(); g.translate(0, b); if (!REDUCIR) g.scale(Math.cos(now * 1.7 + i * 1.3) * .22 + .88, 1); g.drawImage(im, -w / 2, -h / 2, w, h); g.restore(); }
          else texto(g, '★', 0, b, 30, '#ffd84a', '#5a3a00');
        });
      });
    }
    function caja(g, now, sq, verde) {
      const w = T * .88, h = T * .88, x = -w / 2, y = T / 2 - h - 1;
      g.save(); balanceo(g); g.translate(0, T / 2); g.scale(1 + (sq || 0), 1 - (sq || 0)); g.translate(0, -T / 2);
      const sh = g.createRadialGradient(0, T / 2 - 2, 2, 0, T / 2 - 2, T * .5); sh.addColorStop(0, 'rgba(8,4,24,.6)'); sh.addColorStop(1, 'rgba(8,4,24,0)'); g.fillStyle = sh; g.beginPath(); g.ellipse(0, T / 2 - 2, T * .5, 7, 0, 0, 6.283); g.fill();
      if (verde) { g.shadowColor = '#6dffc8'; g.shadowBlur = 18; }
      { const csp = IMG(RUTA['c_' + CAJA_ZONA[zonaDe(salaIdx)]]); if (listo(csp)) { const ch = T * .94, cw = ch * csp.naturalWidth / csp.naturalHeight; g.drawImage(csp, -cw / 2, T / 2 - ch - 1, cw, ch); g.shadowBlur = 0; g.restore(); return; } }
      const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#e0aa62'); gr.addColorStop(.5, '#b87a3a'); gr.addColorStop(1, '#6e421c');
      g.fillStyle = gr; rr(g, x, y, w, h, 6); g.fill(); g.shadowBlur = 0;
      g.save(); rr(g, x, y, w, h, 6); g.clip();
      g.strokeStyle = 'rgba(70,36,12,.55)'; g.lineWidth = 1.4; for (let i = 1; i < 4; i++) { const yy = y + h * i / 4; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + w, yy); g.stroke(); }
      g.strokeStyle = 'rgba(255,225,170,.22)'; g.lineWidth = 1; for (let i = 0; i < 7; i++) { const yy = y + 5 + i * (h - 10) / 6, ox = (i % 3) * 7; g.beginPath(); g.moveTo(x + 4 + ox, yy); g.bezierCurveTo(x + w * .35, yy - 2, x + w * .6, yy + 2, x + w - 6, yy); g.stroke(); }
      g.restore();
      g.strokeStyle = '#3f200a'; g.lineWidth = 3; rr(g, x + 1, y + 1, w - 2, h - 2, 6); g.stroke();
      g.fillStyle = '#4a4f66'; g.fillRect(x + 4, y + h * .42, w - 8, h * .16); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(x + 4, y + h * .42, w - 8, 2);
      g.fillStyle = '#4a4f66'; g.fillRect(x + w * .42, y + 4, w * .16, h - 8); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x + w * .42, y + 4, 2, h - 8);
      g.fillStyle = '#d9dcef'; [[x + 8, y + 8], [x + w - 8, y + 8], [x + 8, y + h - 8], [x + w - 8, y + h - 8], [x + w * .5, y + h * .5]].forEach(q => { g.beginPath(); g.arc(q[0], q[1], 2.4, 0, 6.283); g.fill(); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(q[0] + .8, q[1] + .8, 1.1, 0, 6.283); g.fill(); g.fillStyle = '#d9dcef'; });
      g.strokeStyle = 'rgba(255,240,200,.55)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 7, y + 2); g.lineTo(x + w - 7, y + 2); g.stroke();
      g.restore();
    }
    /** Pincho móvil: gira, deja una estela y muestra con una flechita hacia dónde patrulla (la dirección está en el mundo; aquí se rota a la vista). */
    function movil(g, now, m, p) {
      const r = T * .27, a = V.ang * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
      if (m && p) { const vx = m.x - p.x, vy = m.y - p.y, d = Math.hypot(vx, vy);
        if (d > .04 && !REDUCIR) { const ux = (vx * ca - vy * sa) / d, uy = (vx * sa + vy * ca) / d; for (let j = 3; j >= 1; j--) { g.globalAlpha = .16 * (4 - j) / 3; g.fillStyle = '#ff5c7a'; g.beginPath(); g.arc(-ux * j * T * .2, -uy * j * T * .2, r * (1 - j * .12), 0, 6.283); g.fill(); } g.globalAlpha = 1; } }
      const wim = IMG(m && m.dy ? RUTA.w_1 : RUTA.w_0);
      if (listo(wim)) {   // fuego fatuo animado (8 cuadros del Nivel 1); la hoja trae los cuadros en fila
        const nf = 8, fw = wim.naturalWidth / nf, fh = wim.naturalHeight, h = T * 1.02, w = h * fw / fh, fr = REDUCIR ? 0 : Math.floor(now * 11 + (p ? p.x * 3 + p.y : 0)) % nf, flota = REDUCIR ? 0 : Math.sin(now * 5 + (p ? p.x : 0)) * 2.5;
        g.save(); g.globalCompositeOperation = 'lighter'; const gl = g.createRadialGradient(0, flota, 2, 0, flota, T * .62); gl.addColorStop(0, 'rgba(120,255,170,.45)'); gl.addColorStop(1, 'rgba(120,255,170,0)'); g.fillStyle = gl; g.fillRect(-T, -T + flota, T * 2, T * 2); g.restore();
        g.drawImage(wim, fr * fw, 0, fw, fh, -w / 2, -h / 2 + flota - 2, w, h);
      } else {
      g.save(); g.shadowColor = '#ff2e5b'; g.shadowBlur = 14 + 6 * Math.sin(now * 6); g.rotate(now * 2.6); g.fillStyle = '#ff5c7a';
      for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.beginPath(); g.moveTo(-5, -r); g.lineTo(0, -r - 11); g.lineTo(5, -r); g.closePath(); g.fill(); }
      g.shadowBlur = 0; const cg = g.createRadialGradient(-3, -3, 1, 0, 0, r); cg.addColorStop(0, '#5a1f46'); cg.addColorStop(1, '#2a0c20'); g.fillStyle = cg; g.beginPath(); g.arc(0, 0, r, 0, 6.283); g.fill(); g.lineWidth = 3; g.strokeStyle = '#ff8fa3'; g.stroke();
      g.fillStyle = '#ffd1dc'; g.beginPath(); g.arc(0, 0, r * .38, 0, 6.283); g.fill(); g.fillStyle = '#ff2e5b'; g.beginPath(); g.arc(0, 0, r * .16, 0, 6.283); g.fill(); g.restore();
      }
      if (m) { const dx = m.dx * ca - m.dy * sa, dy = m.dx * sa + m.dy * ca, ax = dx * T * .47, ay = dy * T * .47, ang = Math.atan2(dy, dx);
        g.save(); g.translate(ax, ay); g.rotate(ang); g.fillStyle = 'rgba(255,215,225,.9)'; g.beginPath(); g.moveTo(6, 0); g.lineTo(-4, -5); g.lineTo(-4, 5); g.closePath(); g.fill(); g.restore(); }
    }
    /** Llave: gira como una moneda, brilla y suelta destellos. */
    function llaveDib(g, now, n) {
      const c = n === 1 ? '#ffd84a' : '#ff6b6b', b = Math.sin(now * 3) * 3, gi = Math.cos(now * 2.2);
      g.save(); g.translate(0, -2 + b); g.scale(Math.max(.28, Math.abs(gi)), 1); g.shadowColor = c; g.shadowBlur = 16; g.strokeStyle = c; g.lineWidth = 4.5; g.lineCap = 'round';
      g.beginPath(); g.arc(-7, -7, 7, 0, 6.283); g.stroke(); g.beginPath(); g.moveTo(-2, -2); g.lineTo(12, 12); g.stroke();
      g.beginPath(); g.moveTo(8, 8); g.lineTo(13, 3); g.moveTo(11, 11); g.lineTo(16, 6); g.stroke(); g.restore();
      for (let i = 0; i < 3; i++) { const t = (now * .8 + i / 3) % 1; g.globalAlpha = Math.sin(Math.PI * t) * .9; g.fillStyle = '#fff'; const ox = Math.sin(i * 2.1 + 1) * T * .3, oy = -T * .3 + t * -T * .2; g.beginPath(); g.arc(ox, oy + b, 1.6, 0, 6.283); g.fill(); } g.globalAlpha = 1;
    }
    /** Puerta que SE DESLIZA hacia arriba al abrirse (ap: 0 cerrada → 1 abierta). */
    function puertaDib(g, ap, c, now) {
      if (ap > .3) { g.globalAlpha = Math.min(.5, (ap - .3) * .8); g.strokeStyle = c; g.lineWidth = 2; g.setLineDash([5, 5]); rr(g, -T / 2 + 4, -T / 2 + 4, T - 8, T - 8, 6); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
      if (ap > .985) return;
      g.save(); g.beginPath(); g.rect(-T / 2, -T / 2, T, T); g.clip(); g.translate(0, -ap * (T - 2));
      const gr = g.createLinearGradient(-T / 2, -T / 2, T / 2, T / 2); gr.addColorStop(0, '#5a4a7a'); gr.addColorStop(1, '#2b2147');
      g.fillStyle = gr; rr(g, -T / 2 + 1, -T / 2 + 1, T - 2, T - 2, 6); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.1)'; g.lineWidth = 1; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(-T / 2 + 5, -T / 2 + i * T / 4); g.lineTo(T / 2 - 5, -T / 2 + i * T / 4); g.stroke(); }
      g.strokeStyle = c; g.lineWidth = 3.5; rr(g, -T / 2 + 4, -T / 2 + 4, T - 8, T - 8, 5); g.stroke();
      g.shadowColor = c; g.shadowBlur = 8; g.fillStyle = c; g.beginPath(); g.arc(0, -3, 8, 0, 6.283); g.fill(); g.fillRect(-3, 0, 6, 12); g.shadowBlur = 0;
      g.fillStyle = '#1a1030'; g.beginPath(); g.arc(0, -3, 3, 0, 6.283); g.fill();
      g.restore();
      if (ap > .04 && ap < .96) { g.globalAlpha = .8; g.fillStyle = c; g.fillRect(-T / 2 + 3, T / 2 - 3 - ap * (T - 2), T - 6, 3); g.globalAlpha = 1; }
    }
    /** Placa de peso: se hunde al pisarla y brilla. */
    function placaDib(g, now, k) {
      const h = 9 - 5 * k; g.fillStyle = 'rgba(10,6,30,.5)'; rr(g, -T * .4, T / 2 - 10, T * .8, 11, 3); g.fill();
      g.save(); g.fillStyle = k > .5 ? '#6dffc8' : '#2fbf9a'; if (k > .05) { g.shadowColor = '#6dffc8'; g.shadowBlur = 16 * k; } rr(g, -T * .36, T / 2 - h - 1, T * .72, h, 3); g.fill(); g.restore();
      g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-T * .3, T / 2 - h - 1, T * .6, 1.6);
    }
    /** Portal gemelo: remolino con partículas que son "succionadas" hacia el centro. */
    function portalDib(g, now, t) {
      const c = t === 'W' ? '#b57bff' : '#4be3d0', r = T * .44, gr = g.createRadialGradient(0, 0, 2, 0, 0, r);
      gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(.3, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = .88; g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, 6.283); g.fill(); g.globalAlpha = 1;
      g.lineWidth = 3; g.strokeStyle = c; g.lineCap = 'round'; for (let i = 0; i < 3; i++) { g.save(); g.rotate(now * (1.6 + i * .5) * (i % 2 ? -1 : 1)); g.beginPath(); g.arc(0, 0, r * (.5 + i * .2), 0, 2.2); g.stroke(); g.restore(); }
      if (!REDUCIR) for (let i = 0; i < 9; i++) { const u = (now * .7 + i / 9) % 1, rad = r * (1.15 - u), ang = now * 2.2 + i * .7 + u * 5; g.globalAlpha = Math.sin(Math.PI * u) * .9; g.fillStyle = '#fff'; g.beginPath(); g.arc(Math.cos(ang) * rad, Math.sin(ang) * rad, 1.7 * (1 - u * .5), 0, 6.283); g.fill(); } g.globalAlpha = 1;
      texto(g, t === 'W' ? 'A' : 'B', 0, 1, 15, '#fff', 'rgba(10,0,40,.9)');
    }
    function nuevaPieza(g, t, x, y, now) {
      const ap = V.ap || { D: 0, G: 0, P: 0 };
      if (t === 'F') { fragilDib(g, x, y, now); return true; }
      if (t === 'K' || t === 'J') { const n = t === 'K' ? 1 : 2; if (!(E.llaves & n)) llaveDib(g, now, n); return true; }
      if (t === 'D' || t === 'G') { puertaDib(g, ap[t], t === 'D' ? '#ffd84a' : '#ff6b6b', now); return true; }
      if (t === 'T') { V.pl = V.pl || {}; const kk = x + ',' + y; if (V.pl[kk] === undefined) V.pl[kk] = pisada(x, y) ? 1 : 0; placaDib(g, now, V.pl[kk]); return true; }
      if (t === 'P') { puertaDib(g, ap.P, '#4be3d0', now); return true; }
      if (t === 'W' || t === 'Z') { portalDib(g, now, t); return true; }
      return false;
    }
    /** Cada fotograma: los pinchos móviles, las puertas y las placas se mueven con suavidad (no de golpe). */
    function suavizaMoviles(dt) {
      if (!E || !V) return; if (!V.pm || V.pm.length !== E.moviles.length) V.pm = E.moviles.map(m => ({ x: m.x, y: m.y }));
      const k = 1 - Math.exp(-dt * 16); E.moviles.forEach((m, i) => { const p = V.pm[i]; p.x += (m.x - p.x) * k; p.y += (m.y - p.y) * k; });
      V.ap = V.ap || { D: 0, G: 0, P: 0 }; const tgt = { D: E.llaves & 1 ? 1 : 0, G: E.llaves & 2 ? 1 : 0, P: E.placas.length && placaActiva() ? 1 : 0 }, ka = 1 - Math.exp(-dt * 6);
      if (V.pAnt !== undefined && V.pAnt !== tgt.P) { tono(tgt.P ? 760 : 420, .09, 'square', .05); tono(tgt.P ? 1020 : 300, .12, 'triangle', .04, .06); camara(1.2, .18, 0); }
      V.pAnt = tgt.P; ['D', 'G', 'P'].forEach(q => { V.ap[q] += (tgt[q] - V.ap[q]) * ka; });
      if (V.pl) { const kp = 1 - Math.exp(-dt * 14); Object.keys(V.pl).forEach(q => { const [px, py] = q.split(',').map(Number); V.pl[q] += ((pisada(px, py) ? 1 : 0) - V.pl[q]) * kp; }); }
    }
    function especial(g, t, x, y, now) {
      if (nuevaPieza(g, t, x, y, now)) return;
      if (t === '^') { const im = IMG(listo(IMG(RUTA.n_pinchos)) ? RUTA.n_pinchos : RUTA.pinchos); if (listo(im)) { const w = T * .95, h = w * im.naturalHeight / im.naturalWidth; g.drawImage(im, -w / 2, T / 2 - h, w, h); } return; }
      if (t === 'S') { const on = E.retos.some((r, i) => r.tipo === 'sombra' && E.hechoReto[i]), nuevo = IMG(on ? RUTA.n_sw1 : RUTA.n_sw0); if (listo(nuevo)) { const h = T * (on ? 1.25 : 1.05), w = h * nuevo.naturalWidth / nuevo.naturalHeight; g.drawImage(nuevo, -w / 2, T / 2 - h + 2, w, h); return; } const im = IMG(RUTA.interr); const k = on ? 1 : .8 + .2 * Math.sin(now * 3); if (listo(im)) { const w = T * 1.05, h = w * im.naturalHeight / im.naturalWidth; g.globalAlpha = .75 + .25 * k; g.drawImage(im, -w / 2, T / 2 - h + 2, w, h); g.globalAlpha = 1; } else { g.fillStyle = COL[2]; g.fillRect(-T / 3, T / 2 - 8, T * .66, 8); } return; }
      if (t === 'X') {
        const abierto = E.rest === E.req, nuevoP = IMG(abierto ? RUTA.n_portal1 : RUTA.n_portal0), im = listo(nuevoP) ? nuevoP : IMG(RUTA.portal);
        if (listo(im)) { const h = T * 1.1, w = h * im.naturalWidth / im.naturalHeight; g.globalAlpha = listo(nuevoP) ? 1 : (abierto ? 1 : .45); g.drawImage(im, -w / 2, T / 2 - h, w, h); g.globalAlpha = 1; }
        if (abierto && !listo(nuevoP)) { g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, T * .42 + 3 * Math.sin(now * 5), 0, 6.283); g.stroke(); }
        return;
      }
      // losas de respuesta (a b c) y de secuencia (p q r)
      const reto = E.retos.find(r => r.pads && r.pads[t]); if (!reto) return;
      const pad = reto.pads[t], c = COL[reto.cristal - 1], hecho = E.hechoReto[E.retos.indexOf(reto)];
      const sh = V.tShake['p' + t] ? clamp(1 - (now - V.tShake['p' + t]) / 0.5, 0, 1) : 0, dx = Math.sin(now * 60) * 5 * sh;
      const iluminada = reto.tipo === 'sec' && E.prog[E.retos.indexOf(reto)] > reto.orden.indexOf(t);
      g.translate(dx, 0);
      const lo = IMG(hecho || iluminada ? RUTA.n_losa1 : RUTA.n_losa0);
      if (listo(lo)) {
        const w = T * .92, h = w * lo.naturalHeight / lo.naturalWidth, hunde = sh > 0 ? 2 : 0;
        g.globalAlpha = .3 + .12 * Math.sin(now * 3 + x); g.fillStyle = c; g.beginPath(); g.ellipse(0, T / 2 - h * .5, T * .5, h * .55, 0, 0, 6.283); g.fill(); g.globalAlpha = 1;
        g.drawImage(lo, -w / 2, T / 2 - h + 1 + hunde, w, h);
        if (sh > 0) { g.globalAlpha = .45 * sh; g.fillStyle = '#ff3b3b'; g.fillRect(-w / 2, T / 2 - h + 1, w, h); g.globalAlpha = 1; }
        texto(g, String(pad.n), 0, T / 2 - h / 2 + 1, pad.n > 99 ? 19 : 23, '#fff', 'rgba(10,0,40,.9)');
        return;
      }
      g.fillStyle = 'rgba(10,6,30,.55)'; rr(g, -T * .44, T / 2 - 14, T * .88, 14, 5); g.fill();
      const gr = g.createLinearGradient(0, T / 2 - 14, 0, T / 2); gr.addColorStop(0, sh > 0 ? '#ff6a6a' : (hecho || iluminada ? '#fff' : c)); gr.addColorStop(1, '#222'); g.fillStyle = gr; rr(g, -T * .44, T / 2 - 14, T * .88, 11, 5); g.fill();
      g.globalAlpha = .28 + .12 * Math.sin(now * 3 + x); g.fillStyle = c; g.beginPath(); g.arc(0, 0, T * .36, 0, 6.283); g.fill(); g.globalAlpha = 1;
      texto(g, String(pad.n), 0, -2, pad.n > 99 ? 20 : 24, '#fff', 'rgba(10,0,40,.85)');
      if (reto.tipo === 'sec') texto(g, '', 0, -T * .5, 10, '#fff');
    }
    function enemigo(g, now) {
      balanceo(g);
      const im = IMG(listo(IMG(RUTA.n_golem)) ? RUTA.n_golem : RUTA.guardia); g.fillStyle = 'rgba(10,6,30,.5)'; g.beginPath(); g.ellipse(0, T / 2 - 2, T * .38, 6, 0, 0, 6.283); g.fill();
      if (listo(im)) { const h = T * 1.08 + Math.sin(now * 2) * 1.2, w = h * im.naturalWidth / im.naturalHeight; g.drawImage(im, -w / 2, T / 2 - h + 2, w, h); } else { g.fillStyle = '#777'; g.fillRect(-T / 3, -T / 3, T * .66, T * .8); }
    }
    /** Poses propias del héroe en este mundo (Sakura y Antarez). Si falta la imagen se usan los cuadros normales. */
    /** ¿Hay pinchos al lado (8 casillas), o un guardia / pincho móvil a menos de ~1,8 casillas? Entonces el héroe se asusta. */
    function cercaPeligro() {
      if (!E || E.muerto || E.gana) return false; const hx = E.hero.x, hy = E.hero.y;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const x = hx + dx, y = hy + dy; if (y >= 0 && y < E.h && x >= 0 && x < E.w && E.mapa[y][x] === '^') return true; }
      return V.pm.some(m => Math.hypot(m.x - V.hx, m.y - V.hy) < 1.8) || V.en.some(m => Math.hypot(m.x - V.hx, m.y - V.hy) < 1.8);
    }
    function poseHeroe(now) {
      if (V.ganaT) return (Math.floor((now - V.ganaT) * 2) % 2) ? 'celebrar_2' : 'celebrar_1';
      if (V.muertoT && now - V.muertoT < 1.3) return 'asustada';
      if (V.susto && now - V.susto < 0.9) return 'asustada';
      if (V.alegreT && now - V.alegreT < .6) return 'celebrar_1';
      if (V.seg && V.seg.tipo === 'giro') return 'girar_mundo';
      if (V.seg && V.seg.tipo === 'cae' && (V.seg.de.hero.x !== V.seg.a.hero.x || V.seg.de.hero.y !== V.seg.a.hero.y)) return (Math.floor(now * 9) % 2) ? 'caer_2' : 'caer_1';
      if (V.mov) return null;
      if (V.aterrizaT && now - V.aterrizaT < 0.25) return 'aterrizar';
      if (!V.cola.length && cercaPeligro()) return 'asustada';
      if ((V.pista && now < V.pista.hasta) || (enJuego && !pausa && now - V.ultimaAccion > 8)) return 'pensando';
      return null;
    }
    function dibujaHeroe(g, now) {
      if (V.seg && V.seg.a && V.seg.a.tp) { const f = Math.abs(clamp(V.seg.t / V.seg.dur, 0, 1) - .5) * 2; g.scale(Math.max(.05, f), 1 + (1 - f) * .6); g.globalAlpha = f; }
      g.fillStyle = 'rgba(10,6,30,.5)'; g.beginPath(); g.ellipse(0, T / 2 - 2, T * .3, 5.5, 0, 0, 6.283); g.fill();
      if (!REDUCIR) {   // aplastar al aterrizar y estirarse al caer (sobre los pies)
        const tA = V.aterrizaT ? now - V.aterrizaT : 9; let sx = 1, sy = 1;
        if (tA < .35) { const q = (V.sq || .12) * Math.exp(-tA * 9) * Math.cos(tA * 26); sx = 1 + q; sy = 1 - q; } else if (V.seg && V.seg.tipo === 'cae' && V.mov) { sx = .93; sy = 1.09; }
        g.translate(0, T / 2); g.scale(sx, sy); g.translate(0, -T / 2);
      }
      balanceo(g);
      if (V.alegreT && !V.ganaT && !REDUCIR) {   // salto de alegría al restaurar un cristal: sube estirándose y baja aplastándose
        const k = (now - V.alegreT) / .6; if (k >= 0 && k < 1) { const s1 = Math.sin(Math.PI * k); g.translate(0, -s1 * T * .3); g.translate(0, T / 2); g.scale(1 - .08 * s1, 1 + .14 * s1); g.translate(0, -T / 2); }
      }
      if (V.seg && V.seg.tipo === 'paso' && !REDUCIR) {   // al caminar: pequeño salto y ladeo hacia donde va
        const k = clamp(V.seg.t / V.seg.dur, 0, 1), a = V.ang * Math.PI / 180, dxw = V.seg.a.hero.x - V.seg.de.hero.x, dyw = V.seg.a.hero.y - V.seg.de.hero.y, sxs = dxw * Math.cos(a) - dyw * Math.sin(a);
        g.translate(0, -Math.sin(Math.PI * k) * T * .07); g.translate(0, T / 2); g.rotate(Math.sign(sxs) * .1 * Math.sin(Math.PI * k)); g.translate(0, -T / 2);
      }
      const pn = poseHeroe(now);
      if (pn) {
        const pim = poseImg(pn), ref = poseImg('pensando');
        if (listo(pim) && listo(ref)) {
          const k = (T * 1.3) / ref.naturalHeight, w = pim.naturalWidth * k, h = pim.naturalHeight * k, dis0 = V.muertoT ? clamp((now - V.muertoT) / 1.1, 0, 1) : 0;
          g.save(); g.translate(0, T / 2 - 2); g.scale(V.mira < 0 ? -1 : 1, 1); if (dis0 > 0) g.globalAlpha = 1 - dis0 * .6;
          if (pn === 'asustada' && !V.muertoT && !(V.susto && now - V.susto < .9) && !REDUCIR) g.translate(Math.sin(now * 55) * 1.1, 0);   // tiembla cerca del peligro
          if (pn.indexOf('celebrar') === 0 && V.ganaT) g.translate(0, -Math.abs(Math.sin((now - V.ganaT) * 5)) * 7);
          g.drawImage(pim, -w / 2, -h, w, h); g.restore(); return;
        }
      }
      const anim = V.mov ? 'walk' : 'idle', lst = frames(anim); if (!lst.length) { g.fillStyle = '#fff'; g.fillRect(-10, -T / 2, 20, T); return; }
      const ref = frames('idle')[0] || lst[0], k = (T * 1.3) / ref.h;
      const f = lst[Math.floor(now * fps(anim)) % lst.length], im = IMG(HM.base + (HM.rutaJuego ? HM.rutaJuego(f.file) : f.file));
      const sh = V.tShake.hero ? clamp(1 - (now - V.tShake.hero) / 0.25, 0, 1) : 0, dis = V.muertoT ? clamp((now - V.muertoT) / 0.8, 0, 1) : 0;
      g.save(); g.translate(Math.sin(now * 70) * 3 * sh, T / 2 - 2); g.scale(V.mira < 0 ? -1 : 1, 1); if (dis > 0) g.globalAlpha = 1 - dis;
      if (listo(im)) g.drawImage(im, -f.ax * k, -f.ay * k, f.w * k, f.h * k); g.restore();
    }

    // — conversión a negativo + tinta de color —
    function componer(now) {
      const g = ncx; g.setTransform(q, 0, 0, q, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, RS, RS); g.drawImage(rc, 0, 0, RS, RS);
      g.globalCompositeOperation = 'difference'; g.fillStyle = '#fff'; g.fillRect(0, 0, RS, RS);                 // invertir
      g.globalCompositeOperation = 'saturation'; g.fillStyle = '#808080'; g.fillRect(0, 0, RS, RS);              // gris
      tcx.setTransform(q, 0, 0, q, 0, 0); tcx.globalCompositeOperation = 'source-over'; tcx.clearRect(0, 0, RS, RS); tcx.drawImage(nc, 0, 0, RS, RS);
      g.globalCompositeOperation = 'overlay'; g.drawImage(tc, 0, 0, RS, RS); g.globalCompositeOperation = 'soft-light'; g.drawImage(tc, 0, 0, RS, RS);   // contraste
      g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(205,215,240,1)'; g.fillRect(0, 0, RS, RS); g.globalCompositeOperation = 'source-over';
      // máscara de tinta
      const m = mcx; m.setTransform(q, 0, 0, q, 0, 0); m.globalCompositeOperation = 'source-over'; m.clearRect(0, 0, RS, RS);
      V.inks.forEach(k => { const p = ease(clamp((now - k.t0) / 1.1, 0, 1)); if (p <= 0) return; const R = k.rMax * p; blob(m, k.cx, k.cy, R); k.lobes.forEach(l => blob(m, k.cx + Math.cos(l.a) * R * l.d, k.cy + Math.sin(l.a) * R * l.d, R * l.s)); });
      vcx.setTransform(q, 0, 0, q, 0, 0); vcx.globalCompositeOperation = 'source-over'; vcx.clearRect(0, 0, RS, RS); vcx.drawImage(rc, 0, 0, RS, RS); vcx.globalCompositeOperation = 'destination-in'; vcx.drawImage(mc, 0, 0, RS, RS); vcx.globalCompositeOperation = 'source-over';
    }
    function blob(m, x, y, r) { if (r < 1) return; const gr = m.createRadialGradient(x, y, r * .78, x, y, r); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); m.fillStyle = gr; m.beginPath(); m.arc(x, y, r, 0, 6.283); m.fill(); }

    /** Fondo exterior (márgenes y detrás del panel): el paisaje de la zona, en negativo, que va recuperando su color. */
    function fondoTema(g, clave, a, color) {
      const im = IMG(RUTA[clave]); if (!listo(im) || a <= 0) return;
      const s = Math.max(W / im.naturalWidth, H / im.naturalHeight), dx = (W - im.naturalWidth * s) / 2, dy = (H - im.naturalHeight * s) / 2, dw = im.naturalWidth * s, dh = im.naturalHeight * s;
      let b = bgNeg[clave];
      if (!b) { b = bgNeg[clave] = document.createElement('canvas'); b.width = Math.round(W * q); b.height = Math.round(H * q); const c = b.getContext('2d'); c.setTransform(q, 0, 0, q, 0, 0);
        c.drawImage(im, dx, dy, dw, dh);
        c.globalCompositeOperation = 'difference'; c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'saturation'; c.fillStyle = '#808080'; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgb(190,200,225)'; c.fillRect(0, 0, W, H); }
      g.globalAlpha = a; g.drawImage(b, 0, 0, W, H);
      if (color > 0) { g.globalAlpha = a * color; g.drawImage(im, dx, dy, dw, dh); }
      g.globalAlpha = 1;
    }
    function fondo(g, now) {
      g.fillStyle = '#080a18'; g.fillRect(0, 0, W, H);
      if (zonaVis.cur >= 0) {
        const k = zonaVis.prev >= 0 ? clamp((now - zonaVis.t0) / 1.6, 0, 1) : 1;
        if (k < 1) fondoTema(g, ZONAS[zonaVis.prev].tema, 1, 1);
        fondoTema(g, ZONAS[zonaVis.cur].tema, k, colorZona());
        if (k >= 1) Object.keys(bgNeg).forEach(c => { if (c !== ZONAS[zonaVis.cur].tema) delete bgNeg[c]; });   // libera memoria de la zona anterior
      }
      g.fillStyle = 'rgba(6,8,20,.55)'; g.fillRect(0, 0, W, H);
    }

    // ───────────────────────── panel y botones ─────────────────────────
    const BTN = [], presion = {};
    const ARTE_BTN = { CCW: 'girar_izq', L: 'izquierda', R: 'derecha', CW: 'girar_der', reiniciar: 'reintentar', pista: 'pista', pausa: 'pausa', deshacer: 'deshacer', ayuda: 'ayuda' };
    (function () { const y1 = 354, w = 76, gp = 10; ['CCW', 'L', 'R', 'CW'].forEach((a, i) => BTN.push({ id: a, x: PX + 8 + i * (w + gp), y: y1, w, h: 84 }));
      ['deshacer', 'reiniciar', 'pista', 'pausa'].forEach((a, i) => BTN.push({ id: a, x: PX + 8 + i * (w + gp), y: y1 + 92, w, h: 54 })); })();
    BTN.push({ id: 'ayuda', x: RX + RS - 46, y: RY + 8, w: 38, h: 38 });   // «?» pequeño en la esquina del tablero (no tiene sprite)
    const resaltado = id => { const t = performance.now() / 1000; return !!((V.pista && t < V.pista.hasta && V.pista.a === id) || (V.coach && COACH[V.coach.paso].ids.indexOf(id) >= 0) || (id === 'pista' && V.idle)); };
    function boton(g, b, now) {
      const pistaA = resaltado(b.id), pulso = pistaA ? .5 + .5 * Math.sin(now * 9) : 0, im = IMG(ARTE_BTN[b.id] ? 'assets/ui/botones/' + ARTE_BTN[b.id] + '.webp' : RUTA['b_' + b.id]);
      if (b.id === 'ayuda') { const pr0 = presion.ayuda ? clamp(1 - (now - presion.ayuda) / 0.16, 0, 1) : 0, cx0 = b.x + b.w / 2, cy0 = b.y + b.h / 2; g.fillStyle = 'rgba(10,10,30,.88)'; g.beginPath(); g.arc(cx0, cy0, 18 - 2 * pr0, 0, 6.283); g.fill(); g.strokeStyle = '#ffe27a'; g.lineWidth = 2.5; g.stroke(); texto(g, '?', cx0, cy0 + 1, 22, '#ffe27a'); return; }
      const pr = presion[b.id] ? clamp(1 - (now - presion[b.id]) / 0.16, 0, 1) : 0, esc2 = 1 - .08 * pr;
      if (listo(im)) {
        g.save(); g.translate(b.x + b.w / 2, b.y + b.h / 2 + pr * 2); g.scale(esc2, esc2);
        if (pistaA) { g.shadowColor = '#ffe27a'; g.shadowBlur = 16 + 12 * pulso; }
        const lw = ARTE_BTN[b.id] ? Math.min(b.w, b.h) : b.w, lh = ARTE_BTN[b.id] ? lw : b.h; g.drawImage(im, -lw / 2, -lh / 2, lw, lh); g.restore(); return;
      }
      const gr = g.createLinearGradient(0, b.y, 0, b.y + b.h); gr.addColorStop(0, pistaA ? '#ffe27a' : '#4a4a7a'); gr.addColorStop(1, '#20203f');
      g.fillStyle = gr; rr(g, b.x, b.y, b.w, b.h, 12); g.fill(); g.lineWidth = pistaA ? 3 : 2; g.strokeStyle = pistaA ? 'rgba(255,226,122,' + (.6 + .4 * pulso) + ')' : 'rgba(255,255,255,.28)'; g.stroke();
      g.font = '22px ' + FUENTE; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText({ CCW: '⟲', CW: '⟳', L: '◀', R: '▶', deshacer: '↶', reiniciar: '↺', pista: '💡', pausa: 'II' }[b.id] || '', b.x + b.w / 2, b.y + b.h / 2);
    }
    const gris = {};
    function gemaGris(im, n) { if (gris[n]) return gris[n]; const c = document.createElement('canvas'); c.width = 64; c.height = 64; const k = c.getContext('2d'); const r = Math.min(64 / im.naturalWidth, 64 / im.naturalHeight); k.drawImage(im, 32 - im.naturalWidth * r / 2, 32 - im.naturalHeight * r / 2, im.naturalWidth * r, im.naturalHeight * r); k.globalCompositeOperation = 'saturation'; k.fillStyle = '#808080'; k.fillRect(0, 0, 64, 64); k.globalCompositeOperation = 'source-atop'; k.fillStyle = 'rgba(15,15,35,.55)'; k.fillRect(0, 0, 64, 64); gris[n] = c; return c; }
    function gema(g, x, y, n, on, now) {
      const im = IMG(RUTA['n_g' + n]);
      if (listo(im)) { const r = Math.min(40 / im.naturalWidth, 40 / im.naturalHeight), w = im.naturalWidth * r, h = im.naturalHeight * r;
        if (on) { g.save(); g.shadowColor = COL[n - 1]; g.shadowBlur = 14 + 6 * Math.sin(now * 3); g.drawImage(im, x - w / 2, y - h / 2, w, h); g.restore(); }
        else g.drawImage(gemaGris(im, n), x - 20, y - 20, 40, 40);
        return; }
      g.save(); g.translate(x, y); const c = COL[n - 1];
      g.beginPath(); g.moveTo(0, -16); g.lineTo(13, -4); g.lineTo(8, 14); g.lineTo(-8, 14); g.lineTo(-13, -4); g.closePath();
      if (on) { const gr = g.createLinearGradient(-13, -16, 13, 14); gr.addColorStop(0, '#fff'); gr.addColorStop(.4, c); gr.addColorStop(1, c); g.fillStyle = gr; g.shadowColor = c; g.shadowBlur = 14 + 6 * Math.sin(now * 3); g.fill(); g.shadowBlur = 0; }
      else { g.fillStyle = '#2a2a3a'; g.fill(); g.strokeStyle = '#6a6a85'; g.lineWidth = 2; g.stroke(); }
      g.restore();
    }
    /** Distintivo redondo con el número de la pregunta (① ② ③) en su color. */
    function insignia(g, x, y, n, c, ok, r) {
      g.save(); g.fillStyle = ok ? '#4fd17f' : c; g.strokeStyle = 'rgba(10,0,40,.9)'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.stroke(); g.fill();
      texto(g, ok ? '✔' : String(n), x, y + 1, r * 1.3, '#10082e'); g.restore();
    }
    /** Pantalla (x, y) del centro de una casilla del mundo, con la sala girada. */
    function pantallaDe(x, y) { const a = V.ang * Math.PI / 180, dx = (x + .5) * T - RS / 2, dy = (y + .5) * T - RS / 2; return [RX + RS / 2 + dx * Math.cos(a) - dy * Math.sin(a), RY + RS / 2 + dx * Math.sin(a) + dy * Math.cos(a)]; }
    function etiqueta(g, s, x, y, c) { g.font = '18px ' + FUENTE; const w = g.measureText(s).width + 22; g.fillStyle = 'rgba(10,10,30,.88)'; rr(g, x - w / 2, y - 16, w, 32, 14); g.fill(); g.strokeStyle = c; g.lineWidth = 2; g.stroke(); texto(g, s, x, y + 1, 13, '#fff'); }
    /** Capa EN COLOR sobre el tablero (el tablero va en negativo/gris): une cada losa, fantasma y sombra con su pregunta. */
    function capaColor(g, now) {
      g.save(); rr(g, RX, RY, RS, RS, 14); g.clip();
      const a = V.ang * Math.PI / 180, pul = .5 + .5 * Math.sin(now * 4), num = r => E.retos.indexOf(r) + 1;
      const anillo = (x, y, c, k) => { const p = pantallaDe(x, y); g.save(); g.translate(p[0], p[1]); g.rotate(a); g.globalAlpha = .12 + .1 * pul; g.fillStyle = c; rr(g, -T / 2 + 3, -T / 2 + 3, T - 6, T - 6, 9); g.fill(); g.globalAlpha = k; g.strokeStyle = c; g.lineWidth = 3; rr(g, -T / 2 + 3, -T / 2 + 3, T - 6, T - 6, 9); g.stroke(); g.restore(); };
      const marca = (x, y, r, rad) => { const p = pantallaDe(x, y); insignia(g, p[0] - T / 2 + 11, p[1] - T / 2 + 11, num(r), COL[r.cristal - 1], false, rad || 10); };
      const sombraReto = E.retos.find(q => q.tipo === 'sombra'), sombraPend = sombraReto && !E.hechoReto[E.retos.indexOf(sombraReto)];
      for (let y = 0; y < E.h; y++) for (let x = 0; x < E.w; x++) {
        const t = E.mapa[y][x]; if (t === '.' || t === '#') continue;
        if (Lg.esFantasma(t)) { if (!solidoVis(x, y)) { const r = retoDe(+t); if (r) { anillo(x, y, COL[r.cristal - 1], .5); marca(x, y, r, 9); } } continue; }
        const r = E.retos.find(q => q.pads && q.pads[t]);
        if (r) {
          const k = E.retos.indexOf(r); if (E.hechoReto[k]) continue; const c = COL[r.cristal - 1];
          if (r.tipo === 'sec') {
            const i = r.orden.indexOf(t); if (E.prog[k] > i) { anillo(x, y, '#7ee89a', .85); continue; }
            anillo(x, y, c, E.prog[k] === i ? .6 + .4 * pul : .5); marca(x, y, r); const p = pantallaDe(x, y); texto(g, (i + 1) + 'º', p[0] + T / 2 - 12, p[1] - T / 2 + 11, 13, '#fff', 'rgba(10,0,40,.95)');
          } else { anillo(x, y, c, .8); marca(x, y, r); }
          continue;
        }
        if (t === 'S' && sombraPend) { anillo(x, y, COL[sombraReto.cristal - 1], .9); marca(x, y, sombraReto); }
        if (t === 'X') { const p = pantallaDe(x, y), falta = bits(E.req) - bits(E.rest); if (falta <= 0) { g.strokeStyle = 'rgba(255,255,255,' + (.5 + .4 * pul) + ')'; g.lineWidth = 3; g.beginPath(); g.arc(p[0], p[1], T * .55 + 3 * pul, 0, 6.283); g.stroke(); etiqueta(g, '🌀 SALIDA', p[0], p[1] - T * .78, '#fff3b0'); } else etiqueta(g, '🔒 faltan ' + falta + ' 💎', p[0], p[1] - T * .78, '#9fb0ff'); }
      }
      if (sombraPend) V.en.forEach(e => { const p = pantallaDe(e.x, e.y); insignia(g, p[0], p[1] - T * .9, num(sombraReto), COL[sombraReto.cristal - 1], false, 10); });
      g.restore();
    }
    /** Cuadro de texto con ajuste de línea, anclado por arriba (abajo = false) o por abajo (abajo = true). */
    function pildora(g, s, yBase, c, tam, abajo) {
      const base = tam; if (tam < 30) tam = Math.round(tam * 1.3);
      g.font = ''+tam + 'px ' + FUENTE; const mw = RS - 40, pal = s.split(' '), lin = []; let ln = '';
      pal.forEach(p => { const t = ln ? ln + ' ' + p : p; if (g.measureText(t).width > mw - 30 && ln) { lin.push(ln); ln = p; } else ln = t; }); if (ln) lin.push(ln);
      const w = Math.min(mw, Math.max.apply(null, lin.map(l => g.measureText(l).width)) + 30), h = lin.length * (tam + 5) + 12, x = RX + RS / 2 - w / 2, y = abajo ? yBase - h : yBase;
      g.fillStyle = 'rgba(10,10,30,.9)'; rr(g, x, y, w, h, 14); g.fill(); g.strokeStyle = c; g.lineWidth = 2; g.stroke();
      lin.forEach((l, i) => texto(g, l, RX + RS / 2, y + 6 + (tam + 5) * i + (tam + 5) / 2, base, '#fff'));
    }
    /** Franja de arriba: la META de ahora. Franja de abajo: lo que toca hacer (guía, pista o consejo). */
    function bandas(g, now) {
      g.save(); rr(g, RX, RY, RS, RS, 14); g.clip();
      const m = meta();
      if (m) {
        const maxW = RS - 100, pad = m.n ? 82 : 40; let tam = 20; const px = () => (Math.round(tam * 1.3)) + 'px ' + FUENTE; g.font = px();
        while (tam > 11 && g.measureText(m.txt).width + pad > maxW) { tam--; g.font = px(); }
        const w = Math.min(maxW, g.measureText(m.txt).width + pad), mid = RX + (RS - 50) / 2, x = mid - w / 2;   // deja libre la esquina del botón «?»
        g.fillStyle = 'rgba(10,10,30,.9)'; rr(g, x, RY + 8, w, 36, 18); g.fill(); g.strokeStyle = m.c; g.lineWidth = 2; g.stroke();
        if (m.n) { insignia(g, x + 22, RY + 26, m.n, m.c, false, 13); texto(g, '🎯 ' + m.txt, x + 42, RY + 27, tam, '#fff', null, 'left'); } else texto(g, '🌀 ' + m.txt, mid, RY + 27, tam, '#fff');
      }
      let msg = '', col = '#ffe27a';
      if (V.guiaPasos && V.guiaPasos.length) msg = '💡 Ahora: ' + ACC_TXT[V.guiaPasos[0]] + (V.guiaPasos.length > 1 ? '   ·   luego: ' + V.guiaPasos.slice(1).map(a => SIMB[a]).join(' ') : '') + (V.guiaMeta ? '   ·   vas por ' + CIRC[V.guiaMeta - 1] : '');
      else if (V.coach) msg = COACH[V.coach.paso].msg();
      else if (V.idle) msg = '¿Te atascaste? Toca 💡 y te muestro el siguiente paso.';
      else if (now - V.aviso < 12 && E.def.aviso) { msg = E.def.aviso; col = '#9fb0ff'; }
      if (msg) pildora(g, msg, RY + RS - 10, col, 15, true);
      g.restore();
    }
    // ───────────────────────── HUD del panel (marco, ruta de salas, tarjetas que se voltean, cristales que vuelan) ─────────────────────────
    /** Reduce el tamaño de letra hasta que el texto quepa en `ancho`. */
    function tamFit(g, str, tam, ancho, min) { let t = tam; g.font = t + 'px ' + FUENTE; while (t > (min || 13) && g.measureText(str).width > ancho) { t -= 1; g.font = t + 'px ' + FUENTE; } return t; }
    /** Rótulo pequeño en mayúsculas con letras separadas (nivel bajo de la jerarquía tipográfica). */
    function rotulo(g, str, x, y, c, alin) { g.save(); try { /** @type {any} */ (g).letterSpacing = '1.5px'; } catch (e) { } texto(g, str, x, y, 11, c, null, alin || 'left'); g.restore(); }
    const zonaAct = () => ZONAS[Math.max(0, zonaVis.cur)];
    const gemasReq = () => [1, 2, 3].filter(m => E.req & (1 << (m - 1)));
    /** Posición en el panel (centro) del cristal n: ahí aterriza el cristal que vuela desde el tablero. */
    function posGema(n) { return [PX + 24 + Math.max(0, gemasReq().indexOf(n)) * 40, 158]; }
    function marcoPanel(g) {
      const zc = zonaAct().col, x = PX - 10, y = 14, w = PW + 20, h = 512;
      const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(24,26,70,.94)'); gr.addColorStop(1, 'rgba(10,10,30,.94)');
      g.fillStyle = gr; rr(g, x, y, w, h, 20); g.fill();
      const bo = g.createLinearGradient(0, y, 0, y + h); bo.addColorStop(0, '#f2d27a'); bo.addColorStop(.5, '#a9812f'); bo.addColorStop(1, '#f2d27a');
      g.strokeStyle = bo; g.lineWidth = 3; rr(g, x, y, w, h, 20); g.stroke();
      g.globalAlpha = .35; g.strokeStyle = zc; g.lineWidth = 1.5; rr(g, x + 5, y + 5, w - 10, h - 10, 16); g.stroke(); g.globalAlpha = 1;
      [[x + 12, y + 12], [x + w - 12, y + 12], [x + 12, y + h - 12], [x + w - 12, y + h - 12]].forEach(p => { g.fillStyle = '#e8c566'; g.beginPath(); g.arc(p[0], p[1], 3.2, 0, 6.283); g.fill(); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(p[0] - 1, p[1] - 1, 1.1, 0, 6.283); g.fill(); });
    }
    function cabeceraPanel(g) {
      const z = zonaAct(), jefe = !!E.fases, nom = SA.salas[salaIdx].nombre;
      const ins = IMG(RUTA.h_insignia);
      if (listo(ins)) g.drawImage(ins, PX - 6, 24, 62, 62); else { g.fillStyle = '#c9a24a'; rr(g, PX, 28, 52, 52, 10); g.fill(); }
      texto(g, String(salaIdx + 1), PX + 25, 56, 25, '#fff', '#0a0a2a');
      rotulo(g, (jefe ? '⚔ ' : '') + z.nombre.toUpperCase(), PX + 62, 40, jefe ? '#d9b3ff' : z.col);
      texto(g, nom, PX + 62, 64, tamFit(g, nom, 23, 190, 14), '#fff', 'rgba(0,0,30,.85)', 'left');
      const imr = IMG(retrato), px0 = PX + PW - 34, py0 = 56;
      if (listo(imr)) { g.save(); g.beginPath(); g.arc(px0, py0, 26, 0, 6.283); g.clip(); g.drawImage(imr, px0 - 26, py0 - 26, 52, 52); g.restore(); }
      const md = IMG(RUTA.h_medallon); if (listo(md)) g.drawImage(md, px0 - 37, py0 - 37, 74, 74); else { g.strokeStyle = '#ffe27a'; g.lineWidth = 3; g.beginPath(); g.arc(px0, py0, 28, 0, 6.283); g.stroke(); }
      const ln = g.createLinearGradient(PX, 0, PX + PW, 0); ln.addColorStop(0, 'rgba(242,210,122,.9)'); ln.addColorStop(1, 'rgba(242,210,122,0)'); g.fillStyle = ln; g.fillRect(PX, 98, PW - 4, 2);
    }
    /** Ruta de las salas: hechas (según sus estrellas), la actual late, las que faltan están apagadas; el jefe es un rombo. */
    function rutaSalas(g, now, y) {
      const n = SA.salas.length, x0 = PX + 14, x1 = PX + PW - 18, st = (x1 - x0) / Math.max(1, n - 1), zc = zonaAct().col;
      g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 4; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke();
      g.strokeStyle = '#ffd84a'; g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + salaIdx * st, y); g.stroke(); g.lineCap = 'butt';
      ZONAS.forEach((zz, k) => { if (k === 0) return; const xx = x0 + (zz.ini - .5) * st; g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(xx, y - 10); g.lineTo(xx, y + 10); g.stroke(); });
      for (let i = 0; i < n; i++) {
        const x = x0 + i * st, hecha = i < salaIdx || (i === salaIdx && !!V.ganaT), act = i === salaIdx && !V.ganaT, est = tot.estrellas[i] || 0, jefe = i === n - 1, r = act ? 9.5 + 1.2 * Math.sin(now * 5) : 7;
        g.save(); if (act) { g.shadowColor = zc; g.shadowBlur = 14; }
        g.fillStyle = hecha ? (est >= 3 ? '#ffd84a' : est === 2 ? '#d7defa' : est === 1 ? '#e3a56f' : '#9aa6d6') : act ? '#35d6ff' : '#1c1c3c';
        g.beginPath(); if (jefe) { g.moveTo(x, y - r - 2); g.lineTo(x + r + 2, y); g.lineTo(x, y + r + 2); g.lineTo(x - r - 2, y); g.closePath(); } else g.arc(x, y, r, 0, 6.283);
        g.fill(); g.lineWidth = 1.5; g.strokeStyle = hecha || act ? 'rgba(10,10,40,.9)' : 'rgba(255,255,255,.25)'; g.stroke(); g.restore();
        if (act) texto(g, String(i + 1), x, y + 1, 11, '#06223a');
      }
    }
    /** Una tarjeta de pregunta. Al resolverse se VOLTEA (0,6 s): del enunciado «3 × 4 = ?» a la respuesta «3 × 4 = 12» en verde. */
    function tarjeta(g, r, k, y, h, now, rec) {
      const okReal = !!(E.hechoReto[k] || (E.rest & (1 << (r.cristal - 1))));
      if (!okReal) delete V.retoOkT[k]; else if (V.retoOkT[k] === undefined) V.retoOkT[k] = now;
      const fp = okReal ? clamp((now - V.retoOkT[k]) / .6, 0, 1) : 0, flip = okReal && fp < 1 && !REDUCIR, ok = okReal && (!flip || fp >= .5);
      const c = COL[r.cristal - 1], primero = !okReal && rec === r.cristal && E.retos.length > 1, ccx = PX + (PW - 4) / 2, ccy = y + h / 2, t1 = y + h * .38, t2 = y + h * .78;
      g.save();
      if (flip) { g.translate(ccx, ccy); g.scale(Math.max(.04, Math.abs(Math.cos(fp * Math.PI))), 1); g.translate(-ccx, -ccy); g.shadowColor = c; g.shadowBlur = 18; }
      const bg = g.createLinearGradient(0, y, 0, y + h);
      if (ok) { bg.addColorStop(0, 'rgba(80,200,120,.28)'); bg.addColorStop(1, 'rgba(40,130,80,.16)'); } else { bg.addColorStop(0, 'rgba(255,255,255,.10)'); bg.addColorStop(1, 'rgba(255,255,255,.04)'); }
      g.fillStyle = bg; rr(g, PX, y, PW - 4, h, 10); g.fill(); g.lineWidth = 1.5; g.strokeStyle = ok ? 'rgba(126,232,154,.55)' : 'rgba(255,255,255,.14)'; g.stroke();
      if (primero) { g.strokeStyle = 'rgba(255,226,122,' + (.5 + .4 * Math.sin(now * 5)) + ')'; g.lineWidth = 2.5; rr(g, PX, y, PW - 4, h, 10); g.stroke(); }
      g.shadowBlur = 0; g.fillStyle = c; g.fillRect(PX, y + 7, 5, h - 14); insignia(g, PX + 25, ccy, k + 1, c, ok, 15);
      const tx = PX + 48; let l2 = '';
      if (r.tipo === 'mult') { texto(g, r.q.T + ' × ' + r.q.n + ' = ' + (ok ? r.q.T * r.q.n : '?'), tx, t1, 24, ok ? '#9fe8b0' : '#fff', null, 'left'); l2 = 'Pisa la losa con el resultado'; }
      else if (r.tipo === 'sec') {
        const n = r.orden.length, cw = 52, gap = 22;
        for (let i = 0; i < n; i++) {
          const cx0 = tx + i * (cw + gap), hecho = ok || E.prog[k] > i, sig = !ok && E.prog[k] === i;
          g.fillStyle = hecho ? 'rgba(80,200,120,.35)' : 'rgba(255,255,255,.1)'; rr(g, cx0, t1 - 13, cw, 26, 8); g.fill(); g.strokeStyle = sig ? 'rgba(255,226,122,' + (.6 + .4 * Math.sin(now * 6)) + ')' : (hecho ? '#7ee89a' : c); g.lineWidth = sig ? 3 : 2; g.stroke();
          texto(g, String(r.T * (i + 1)), cx0 + cw / 2, t1 + 1, 17, hecho ? '#c9ffd8' : '#fff');
          if (i < n - 1) texto(g, '→', cx0 + cw + gap / 2, t1 + 1, 15, '#c9c6e6');
        }
        l2 = 'Pisa las losas en este orden (' + E.prog[k] + '/' + n + ')';
      } else { texto(g, 'Sombra de piedra', tx, t1, 20, ok ? '#9fe8b0' : '#fff', null, 'left'); l2 = 'Llévala al interruptor ◎'; }
      texto(g, ok ? '¡Cristal restaurado!' : l2, tx, t2, 12, ok ? '#9fe8b0' : '#c9c6e6', null, 'left');
      if (ok) texto(g, '✔', PX + PW - 24, t2, 22, '#7ee89a'); else if (primero) texto(g, '👉 PRIMERO', PX + PW - 12, t2, 12, '#ffe27a', null, 'right');
      g.restore();
    }
    /** Cristales que vuelan en curva desde su casilla del tablero hasta el contador del panel (con estela). */
    function vuelosGemas(g, now) {
      if (!V.vuelos || !V.vuelos.length) return;
      for (let i = V.vuelos.length - 1; i >= 0; i--) {
        const f = V.vuelos[i], p = (now - f.t0) / f.dur; if (p < 0) continue;
        const dst = posGema(f.n);
        if (p >= 1) { V.vuelos.splice(i, 1); V.gemPop = V.gemPop || {}; V.gemPop[f.n] = now; sfx.llega(); continue; }
        const pos = u => { const e = ease(u), mx = (f.x0 + dst[0]) / 2, my = Math.min(f.y0, dst[1]) - 110, a = (1 - e) * (1 - e), b = 2 * (1 - e) * e, c2 = e * e; return [a * f.x0 + b * mx + c2 * dst[0], a * f.y0 + b * my + c2 * dst[1]]; };
        for (let j = 5; j >= 0; j--) { const u = Math.max(0, p - j * .035), q2 = pos(u); g.save(); g.globalAlpha = (1 - j / 6) * .9; g.translate(q2[0], q2[1]); const sc = lerp(1.2, .72, ease(u)) * (1 - j * .06); g.scale(sc, sc); gema(g, 0, 0, f.n, true, now); g.restore(); }
      }
    }
    function panel(g, now) {
      V.retoOkT = V.retoOkT || {}; V.gemLlega = V.gemLlega || {}; V.gemPop = V.gemPop || {};
      marcoPanel(g); cabeceraPanel(g); rutaSalas(g, now, 116);
      // cristales: los que faltan en gris; los restaurados «llegan» cuando termina su vuelo
      rotulo(g, 'CRISTALES', PX + 4, 138, '#9fb0ff');
      const ns = gemasReq(); let llegados = 0;
      ns.forEach(n => {
        const p = posGema(n), on = !!(E.rest & (1 << (n - 1))) && now >= (V.gemLlega[n] || 0), pop = V.gemPop[n] ? clamp(1 - (now - V.gemPop[n]) / .5, 0, 1) : 0;
        g.save(); g.translate(p[0], p[1]); if (on) llegados++; g.scale(.72 * (1 + .35 * pop), .72 * (1 + .35 * pop)); gema(g, 0, 0, n, on, now);
        if (pop > 0) { g.globalAlpha = pop; g.strokeStyle = COL[n - 1]; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, lerp(34, 14, pop), 0, 6.283); g.stroke(); } g.restore();
      });
      texto(g, llegados + '/' + bits(E.req), PX + 24 + ns.length * 40 + 4, 156, 22, '#fff', 'rgba(0,0,30,.8)', 'left');
      if (E.gemas && E.gemas.length) {   // gemas de cielo (bonus): las recogidas brillan, las que faltan son un contorno
        const gi = IMG(RUTA.g_star), pg = V.gemT ? clamp(1 - (now - V.gemT) / .5, 0, 1) : 0;
        E.gemas.forEach((q, i) => { const on = !!((V.gm || 0) & (1 << i)), gx = PX + 196 + i * 27; g.save(); g.translate(gx, 156); if (on) g.scale(1 + .3 * pg, 1 + .3 * pg);
          if (listo(gi)) { g.globalAlpha = on ? 1 : .28; g.drawImage(gi, -12, -12, 24, 24); } else texto(g, '★', 0, 0, 20, on ? '#ffd84a' : '#555');
          if (!on) { g.globalAlpha = .45; g.strokeStyle = '#ffe27a'; g.lineWidth = 1.5; g.setLineDash([3, 3]); g.beginPath(); g.arc(0, 0, 13, 0, 6.283); g.stroke(); } g.restore(); });
      }
      { const inv = (E.llaves & 1 ? '🗝️' : '') + (E.llaves & 2 ? '🔑' : ''); if (inv) texto(g, inv, PX + PW - (E.maxGiros != null ? 84 : 8), 156, 20, '#fff', null, 'right');
        if (E.maxGiros != null) { const qg = E.maxGiros - E.giros, cg = qg <= 1 ? '#ff9b9b' : '#ffe27a'; g.fillStyle = 'rgba(255,255,255,.08)'; rr(g, PX + PW - 74, 138, 70, 36, 12); g.fill(); g.strokeStyle = cg; g.lineWidth = 2; g.stroke(); texto(g, '⟳ ' + qg, PX + PW - 39, 151, 19, cg); texto(g, 'giros', PX + PW - 39, 166, 10, '#c9c6e6'); }
        if (E.fases) { const n = E.fases.length, bx = PX + 40, bw = PW - 48, sw = bw / n, gi = IMG(RUTA.n_golem);
          if (listo(gi)) { const hh = 30, ww = hh * gi.naturalWidth / gi.naturalHeight, tr = V.faseT && now - V.faseT < .8 ? Math.sin(now * 60) * 3 : 0; g.drawImage(gi, PX + 4 + tr, 180, ww, hh); }
          texto(g, 'GUARDIÁN DEL COLOR · FASE ' + (E.fase + 1) + ' / ' + n, bx, 187, 11, '#d9b3ff', null, 'left');
          for (let i = 0; i < n; i++) { g.fillStyle = i < E.fase ? '#4fd17f' : i === E.fase ? 'rgba(255,90,120,' + (.55 + .35 * Math.sin(now * 4)).toFixed(2) + ')' : 'rgba(255,255,255,.12)'; rr(g, bx + i * sw + 2, 195, sw - 4, 11, 5); g.fill(); } } }
      // preguntas: cada una con su NÚMERO y su COLOR (los mismos de sus losas en el tablero)
      const y0 = E.fases ? 214 : 184, nr = E.retos.length, paso = Math.min(60, Math.floor((350 - y0) / Math.max(1, nr))), rec = recomendado();
      E.retos.forEach((r, k) => tarjeta(g, r, k, y0 + k * paso, paso - 6, now, rec));
      if (y0 + nr * paso <= 304) estrellasHUD(g, 310);   // si sobra sitio: las estrellas que llevas en esta sala
      g.fillStyle = 'rgba(255,255,255,.04)'; rr(g, PX - 2, 346, PW + 0, 168, 14); g.fill();
      BTN.forEach(b => boton(g, b, now));
      texto(g, tactil() ? 'Gira la sala y camina para llegar al portal' : '← → caminar · Q/E girar · Z deshacer · R reiniciar · H pista · ? ayuda', PX + PW / 2, 512, 10.5, '#8e8cb8');
    }
    function ajusteTexto(g, s, x, y, w, tam, col) { g.font = tam + 'px ' + FUENTE; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillStyle = col; const pal = s.split(' '); let ln = '', yy = y; pal.forEach(p => { const t = ln ? ln + ' ' + p : p; if (g.measureText(t).width > w && ln) { g.fillText(ln, x, yy); yy += tam + 3; ln = p; } else ln = t; }); if (ln) g.fillText(ln, x, yy); }

    // ───────────────────────── cámara y «game feel» ─────────────────────────
    // Sacudidas, golpe de zoom, congelado de impacto (hit-stop) y vibración. Respeta «reducir movimiento» del sistema.
    const REDUCIR = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();
    const camEv = /** @type {any[]} */ ([]), destellos = /** @type {any[]} */ ([]);
    function camara(mag, dur, zoom, retraso) { camEv.push({ t0: performance.now() / 1000 + (retraso || 0), dur, mag: REDUCIR ? mag * .2 : mag, zoom: REDUCIR ? 0 : (zoom || 0) }); if (camEv.length > 8) camEv.shift(); }
    function camaraAhora(now) {
      let ox = 0, oy = 0, z = 0;
      for (let i = camEv.length - 1; i >= 0; i--) { const e = camEv[i], k = (now - e.t0) / e.dur; if (k < 0) continue; if (k >= 1) { camEv.splice(i, 1); continue; } const d = (1 - k) * (1 - k); ox += Math.sin(now * 71 + i * 1.7) * e.mag * d; oy += Math.cos(now * 59 + i * 2.3) * e.mag * d; z += e.zoom * d; }
      return { ox, oy, z };
    }
    function vib(p) { if (REDUCIR) return; try { if (tactil() && navigator.vibrate) navigator.vibrate(p); } catch (e) { } }
    function destello(x, y, c, r, dur) { destellos.push({ x, y, c, r, dur, t0: performance.now() / 1000 }); if (destellos.length > 10) destellos.shift(); }
    const rgb = c => { if (Array.isArray(c)) return c; const n = parseInt(String(c).slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
    const mundoSin = () => 1 - (V.ganaT ? 1 : bits(E.rest) / Math.max(1, bits(E.req)));   // 1 = mundo sin color · 0 = restaurado

    // ───────────────────────── iluminación dinámica ─────────────────────────
    // Mapa de luz: la sala se oscurece según le falte color y cada fuente «abre» un círculo de luz; encima, un brillo aditivo (bloom).
    let lucesFijas = /** @type {any[]|null} */ (null), lucesSala = -1;
    function lucesDeSala() {
      if (lucesFijas && lucesSala === salaIdx) return lucesFijas;
      lucesSala = salaIdx; const L = lucesFijas = [];
      for (let y = 0; y < E.h; y++) for (let x = 0; x < E.w; x++) {
        const t = E.mapa[y][x];
        if (t === 'X') L.push({ x: cx(x), y: cx(y), r: T * 3.4, c: [255, 226, 140], tipo: 'portal', b: 1 });
        else if (t === 'S') L.push({ x: cx(x), y: cx(y), r: T * 2, c: [120, 255, 215], tipo: 'sw', b: 1 });
        else if (t === '^') L.push({ x: cx(x), y: cx(y), r: T * 1.3, c: [255, 70, 110], tipo: 'pin', b: .6 });
        else if (t === 'W') L.push({ x: cx(x), y: cx(y), r: T * 2.2, c: [181, 123, 255], tipo: 'pw', b: 1 });
        else if (t === 'Z') L.push({ x: cx(x), y: cx(y), r: T * 2.2, c: [75, 227, 208], tipo: 'pz', b: 1 });
        else if (t === 'K' || t === 'J') L.push({ x: cx(x), y: cx(y), r: T * 1.6, c: t === 'K' ? [255, 216, 74] : [255, 107, 107], tipo: 'llave', n: t === 'K' ? 1 : 2, b: 1 });
        else if (t === '.' && x > 0 && x < 8 && y > 0 && y < 8 && hash(x + salaIdx * 9, y) > 0.88) {
          const d = Math.floor(hash(x * 3 + salaIdx, y * 7) * 8);
          if (d === 0) L.push({ x: cx(x), y: cx(y), r: T * 2.3, c: [255, 190, 110], tipo: 'farol', b: 1 });
          else if (d === 6) L.push({ x: cx(x), y: cx(y), r: T * 1.9, c: [90, 255, 200], tipo: 'hongo', b: 1 });
        }
      }
      return L;
    }
    function luz(g, now) {
      const sin = mundoSin(), L = lcx;
      L.setTransform(q, 0, 0, q, 0, 0); L.globalCompositeOperation = 'source-over'; L.clearRect(0, 0, RS, RS);
      L.fillStyle = 'rgba(6,8,28,' + (.04 + .40 * sin).toFixed(3) + ')'; L.fillRect(0, 0, RS, RS);
      const ls = lucesDeSala().filter(l => !(l.tipo === 'llave' && (E.llaves & l.n))).map((l, i) => ({ x: l.x, y: l.y, r: l.r * (1 + .05 * Math.sin(now * 6 + i * 2.1)), c: l.c, a: l.tipo === 'portal' ? (V.abierto ? 1 : .35) : 1, b: l.b }));
      ls.push({ x: cx(V.hx), y: cx(V.hy), r: T * 2.7, c: [255, 214, 150], a: .9, b: .4 });
      V.pm.forEach((p, i) => ls.push({ x: cx(p.x), y: cx(p.y), r: T * 1.9, c: [255, 70, 110], a: .8, b: .75 }));
      V.cj.forEach((c, i) => { if (E.placas.some(pl => E.cajas[i] && E.cajas[i].x === pl[0] && E.cajas[i].y === pl[1])) ls.push({ x: cx(c.x), y: cx(c.y), r: T * 1.8, c: [109, 255, 200], a: .8, b: .8 }); });
      Object.keys(V.restPos).forEach((k, i) => { const p = V.restPos[k]; ls.push({ x: p[0], y: p[1], r: T * 3.1 * (1 + .06 * Math.sin(now * 3 + i)), c: rgb(COL[+k - 1]), a: .85, b: 1 }); });
      for (let i = destellos.length - 1; i >= 0; i--) { const d = destellos[i], k = (now - d.t0) / d.dur; if (k >= 1) { destellos.splice(i, 1); continue; } if (k < 0) continue; ls.push({ x: d.x, y: d.y, r: d.r * (.5 + .7 * k), c: rgb(d.c), a: 1 - k, b: 1.6 }); }
      L.globalCompositeOperation = 'destination-out';
      ls.forEach(l => { const gr = L.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r); gr.addColorStop(0, 'rgba(0,0,0,' + Math.min(1, l.a).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)'); L.fillStyle = gr; L.fillRect(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2); });
      L.globalCompositeOperation = 'source-over';
      g.drawImage(lc, 0, 0, RS, RS);
      g.save(); g.globalCompositeOperation = 'lighter';
      ls.forEach(l => { const col = l.c.join(','), gr = g.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r); gr.addColorStop(0, 'rgba(' + col + ',' + (.30 * l.a * l.b).toFixed(3) + ')'); gr.addColorStop(.45, 'rgba(' + col + ',' + (.10 * l.a * l.b).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(' + col + ',0)'); g.fillStyle = gr; g.fillRect(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2); });
      for (let i = 0; i < 22; i++) {   // motas de polvo / luciérnagas
        const x = ((hash(i, 1) * RS + now * (3 + hash(i, 2) * 6) + Math.sin(now * .4 + i) * 16) % RS + RS) % RS, y = ((hash(i, 3) * RS - now * (5 + hash(i, 4) * 7)) % RS + RS) % RS, a = (.18 + .22 * (.5 + .5 * Math.sin(now * 1.7 + i * 2.3))).toFixed(3);
        g.fillStyle = sin > .5 ? 'rgba(170,190,255,' + a + ')' : 'rgba(255,230,170,' + a + ')'; g.beginPath(); g.arc(x, y, 1 + hash(i, 5) * 1.6, 0, 6.283); g.fill();
      }
      g.restore();
    }
    /** Dibuja la sala dentro de su ventana: cámara (sacudida/zoom), estela de giro y luz. Se llama con el recorte ya aplicado. */
    function ventana(g, now) {
      const cm = camaraAhora(now), giro = V.seg && V.seg.tipo === 'giro' ? clamp(V.seg.t / V.seg.dur, 0, 1) : -1;
      let dA = V.angPrev === undefined ? 0 : V.ang - V.angPrev; V.angPrev = V.ang; if (Math.abs(dA) > 25) dA = 0; V.dA = dA;
      const z = 1 + cm.z - (giro >= 0 && !REDUCIR ? .05 * Math.sin(Math.PI * giro) : 0);
      g.save(); g.translate(RX + RS / 2 + cm.ox, RY + RS / 2 + cm.oy); g.scale(z, z); g.rotate(V.ang * Math.PI / 180);
      if (!REDUCIR && Math.abs(dA) > .4) for (let j = 2; j >= 1; j--) { g.save(); g.rotate(-dA * j * 1.4 * Math.PI / 180); g.globalAlpha = clamp(Math.abs(dA) * .035, 0, .3) / j; g.drawImage(nc, -RS / 2, -RS / 2, RS, RS); g.drawImage(vc, -RS / 2, -RS / 2, RS, RS); g.restore(); }
      g.drawImage(nc, -RS / 2, -RS / 2, RS, RS); g.drawImage(vc, -RS / 2, -RS / 2, RS, RS);
      g.save(); g.translate(-RS / 2, -RS / 2); luz(g, now); g.restore();
      g.restore();
      if (V.muertoT && now - V.muertoT < .7) { const k = (now - V.muertoT) / .7, cxm = RX + RS / 2, cym = RY + RS / 2, gr = g.createRadialGradient(cxm, cym, RS * .15, cxm, cym, RS * .75); gr.addColorStop(0, 'rgba(255,40,70,0)'); gr.addColorStop(1, 'rgba(255,40,70,' + (.55 * (1 - k)).toFixed(3) + ')'); g.fillStyle = gr; g.fillRect(RX, RY, RS, RS); }
    }

    // ───────────────────────── transición entre salas ─────────────────────────
    // 1) «sale»: zoom hacia el portal y se cierra un iris de tinta · 2) «título»: tarjeta con zona, sala y ruta · 3) «abre»: el iris se abre sobre el héroe.
    const T_SALE = .95, T_TITULO = 1.8, T_ABRE = 1.05, R_IRIS = Math.hypot(W, H) * 1.05;
    function transicion(alCargar, alTerminar) {
      const now = performance.now() / 1000, xy = findXY('X') || [4, 4], pp = pantallaDe(xy[0], xy[1]);
      trans = { fase: 'sale', t0: now, px: pp[0], py: pp[1], alCargar, alTerminar, zonaNueva: false, salta: false, finT: 0 };
      sfx.transicion();
    }
    const durTitulo = t => (t.finT ? t.finT - t.t0 + .3 : T_TITULO);
    function pasoTrans(now) {
      const t = trans; if (!t) return; const e = now - t.t0;
      if (t.fase === 'sale' && e >= T_SALE) {
        const z0 = zonaVis.cur; t.alCargar(); t.zonaNueva = zonaVis.cur !== z0; t.fase = 'titulo'; t.t0 = now; if (t.zonaNueva) sfx.zona();
      } else if (t.fase === 'titulo') {
        if (t.salta && !t.finT) t.finT = now;
        if (e >= durTitulo(t)) { t.fase = 'abre'; t.t0 = now; const hp = pantallaDe(V.hx, V.hy); t.px = hp[0]; t.py = hp[1]; destello(cx(V.hx), cx(V.hy), '#ffe27a', T * 3, 1); sfx.aterriza(); }
      } else if (t.fase === 'abre' && e >= T_ABRE) { const fin = t.alTerminar; trans = null; fin(); }
    }
    /** Zoom de cámara alrededor del portal (al salir) o del héroe (al entrar). */
    function zoomTrans(now) {
      if (!trans || REDUCIR) return null; const t = trans, e = now - t.t0;
      if (t.fase === 'sale') return { x: t.px, y: t.py, s: 1 + .6 * ease(clamp(e / T_SALE, 0, 1)) };
      if (t.fase === 'abre') return { x: t.px, y: t.py, s: 1 + .25 * (1 - ease(clamp(e / T_ABRE, 0, 1))) };
      return null;
    }
    function iris(g, x, y, r) {
      if (r >= R_IRIS) return; if (r <= 1) { g.fillStyle = '#04050c'; g.fillRect(0, 0, W, H); return; }
      const gr = g.createRadialGradient(x, y, r * .72, x, y, r); gr.addColorStop(0, 'rgba(4,5,12,0)'); gr.addColorStop(1, 'rgba(4,5,12,1)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    }
    function irisTrans(g, now) {
      if (!trans || trans.fase === 'titulo') return; const t = trans, e = now - t.t0;
      if (t.fase === 'sale') {
        const k = clamp(e / T_SALE, 0, 1);
        if (REDUCIR) { g.fillStyle = 'rgba(4,5,12,' + k.toFixed(3) + ')'; g.fillRect(0, 0, W, H); return; }
        const on = IMG(RUTA.e_onda); if (listo(on) && k < .7) { const sz = lerp(T, T * 7, ease(k / .7)); g.save(); g.globalAlpha = .85 * (1 - k / .7); g.drawImage(on, t.px - sz / 2, t.py - sz * on.naturalHeight / on.naturalWidth / 2, sz, sz * on.naturalHeight / on.naturalWidth); g.restore(); }
        iris(g, t.px, t.py, R_IRIS * Math.pow(1 - ease(k), 1.3));
      } else {
        const k = clamp(e / T_ABRE, 0, 1);
        if (REDUCIR) { g.fillStyle = 'rgba(4,5,12,' + (1 - k).toFixed(3) + ')'; g.fillRect(0, 0, W, H); return; }
        iris(g, t.px, t.py, R_IRIS * (1 - Math.pow(1 - k, 2.2)));
      }
    }
    /** Tarjeta de título de la sala: zona (si cambia), «SALA n DE N», nombre y la ruta de las salas con sus estrellas. */
    function dibujaTitulo(g, now) {
      const t = trans, e = now - t.t0, D = durTitulo(t), ap = (d, dur) => ease(clamp((e - d) / (dur || .45), 0, 1));
      const gr = g.createRadialGradient(W / 2, H * .46, 40, W / 2, H * .46, W * .62); gr.addColorStop(0, 'rgba(70,40,130,.5)'); gr.addColorStop(1, 'rgba(4,5,12,.86)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      const sala = SA.salas[salaIdx], n = SA.salas.length, z = ZONAS[Math.max(0, zonaVis.cur)];
      if (t.zonaNueva) { const a = ap(.1); g.globalAlpha = a; texto(g, 'ZONA ' + (zonaVis.cur + 1) + ' · ' + z.nombre.toUpperCase(), W / 2 - (REDUCIR ? 0 : (1 - a) * 70), 138, 26, '#ffe27a', 'rgba(60,20,0,.85)');
        g.strokeStyle = 'rgba(255,226,122,' + (.7 * a).toFixed(3) + ')'; g.lineWidth = 2; g.beginPath(); g.moveTo(W / 2 - 150 * a, 164); g.lineTo(W / 2 + 150 * a, 164); g.stroke(); g.globalAlpha = 1; }
      { const a = ap(.3); g.globalAlpha = a; texto(g, 'SALA ' + sala.id + ' DE ' + n, W / 2, 214, 20, '#9fb0ff'); g.globalAlpha = 1; }
      { const a = ap(.45, .55); g.globalAlpha = a; texto(g, sala.nombre, W / 2, 278 + (REDUCIR ? 0 : (1 - a) * 24), 54, '#fff', 'rgba(0,0,30,.85)'); g.globalAlpha = 1; }
      const hi = poseImg('girar_mundo');
      if (listo(hi)) { const h = 170, w = h * hi.naturalWidth / hi.naturalHeight, a = ap(.35, .6); g.save(); g.globalAlpha = a; g.translate(W * .87, 300 + Math.sin(now * 2) * 6); g.rotate(REDUCIR ? 0 : (1 - a) * -1.4 + Math.sin(now * 1.3) * .05); g.drawImage(hi, -w / 2, -h / 2, w, h); g.restore(); }
      // ruta de salas: hechas (según sus estrellas), la actual late y las que faltan, apagadas
      { const a = ap(.6, .5), sep = Math.min(56, 600 / Math.max(1, n - 1)), x0 = W / 2 - (n - 1) * sep / 2, y0 = 388; g.globalAlpha = a;
        g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 4; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + (n - 1) * sep, y0); g.stroke();
        g.strokeStyle = '#ffd84a'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + salaIdx * sep, y0); g.stroke();
        for (let i = 0; i < n; i++) { const x = x0 + i * sep, hecha = i < salaIdx, act = i === salaIdx, est = tot.estrellas[i] || 0, r = act ? 14 + 2.5 * Math.sin(now * 5) : 10;
          g.fillStyle = hecha ? (est >= 3 ? '#ffd84a' : est === 2 ? '#d7defa' : est === 1 ? '#e3a56f' : '#8f93b8') : act ? '#35d6ff' : 'rgba(255,255,255,.14)';
          if (act) { g.shadowColor = '#35d6ff'; g.shadowBlur = 16; } g.beginPath(); g.arc(x, y0, r, 0, 6.283); g.fill(); g.shadowBlur = 0;
          texto(g, String(i + 1), x, y0 + 1, act ? 14 : 11, hecha || act ? '#10102a' : '#8f93b8'); }
        g.globalAlpha = 1; }
      if (e > .7 && !t.finT) { g.globalAlpha = .45 + .3 * Math.sin(now * 4); texto(g, tactil() ? 'Toca para continuar' : 'Pulsa Espacio o toca para continuar', W / 2, 500, 14, '#9d9bc4'); g.globalAlpha = 1; }
      const neg = Math.max(1 - clamp(e / .4, 0, 1), clamp((e - (D - .3)) / .3, 0, 1));   // entra y sale desde negro
      if (neg > 0) { g.fillStyle = 'rgba(4,5,12,' + neg.toFixed(3) + ')'; g.fillRect(0, 0, W, H); }
    }

    // ───────────────────────── ambiente por zona y adornos ─────────────────────────
    const mod = (v, m) => ((v % m) + m) % m;
    /** Partículas del ambiente de cada zona, dibujadas en PANTALLA: caen hacia «abajo», que es el suelo de ese momento, así que siguen la gravedad al girar la sala. */
    function ambienteZona(g, now) {
      const z = Math.max(0, zonaVis.cur);
      if (z === 0) {   // Valle helado: nieve
        for (let i = 0; i < 52; i++) { const sz = 1.1 + hash(i, 1) * 2.4, vy = 14 + sz * 9, x = RX + mod(hash(i, 2) * RS + Math.sin(now * .5 + i * 1.7) * 14, RS), y = RY + mod(hash(i, 3) * RS + now * vy, RS);
          g.fillStyle = 'rgba(235,245,255,' + (.45 + .3 * Math.sin(now * 1.3 + i)).toFixed(2) + ')'; g.beginPath(); g.arc(x, y, sz, 0, 6.283); g.fill(); }
      } else if (z === 1) {   // Noche de tinta: luciérnagas que vagan y laten
        g.save(); g.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 26; i++) { const x = RX + mod(hash(i, 2) * RS + Math.sin(now * .3 + i * 2) * 40, RS), y = RY + mod(hash(i, 3) * RS + Math.cos(now * .25 + i * 3) * 30, RS), a = Math.pow(.5 + .5 * Math.sin(now * 1.6 + i * 2.3), 2);
          if (a < .03) continue; const gr = g.createRadialGradient(x, y, 0, x, y, 11); gr.addColorStop(0, 'rgba(210,255,150,' + (.85 * a).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(210,255,150,0)'); g.fillStyle = gr; g.fillRect(x - 11, y - 11, 22, 22); }
        g.restore();
      } else if (z === 2) {   // Cumbres de tormenta: lluvia en diagonal y un relámpago lento cada ~11 s
        g.strokeStyle = 'rgba(200,215,240,.32)'; g.lineWidth = 1; g.beginPath();
        for (let i = 0; i < 70; i++) { const vy = 520 + hash(i, 4) * 220, x = RX + mod(hash(i, 2) * RS - now * 60, RS), y = RY + mod(hash(i, 3) * RS + now * vy, RS); g.moveTo(x, y); g.lineTo(x - 2.2, y + 11); }
        g.stroke();
        const ph = mod(now, 11); if (ph < .5) { g.fillStyle = 'rgba(225,235,255,' + (.2 * (1 - ph / .5)).toFixed(3) + ')'; g.fillRect(RX, RY, RS, RS); }   // fundido suave: sin parpadeos bruscos
      } else if (z === 3) {   // Jardín de cristal: motas violeta y celestes que suben y centellean
        g.save(); g.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 36; i++) { const x = RX + mod(hash(i, 2) * RS + Math.sin(now * .6 + i * 1.3) * 18, RS), y = RY + mod(hash(i, 3) * RS - now * (9 + hash(i, 1) * 15), RS), a = Math.pow(.5 + .5 * Math.sin(now * 2.1 + i * 1.9), 2);
          if (a < .04) continue; const gr = g.createRadialGradient(x, y, 0, x, y, 9); gr.addColorStop(0, (i % 2 ? 'rgba(213,139,255,' : 'rgba(130,232,255,') + (.8 * a).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - 9, y - 9, 18, 18); }
        g.restore();
      } else {   // Corazón del Guardián: brasas que suben
        g.save(); g.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 42; i++) { const sz = 1 + hash(i, 1) * 2.2, vy = -(22 + sz * 14), x = RX + mod(hash(i, 2) * RS + Math.sin(now * 1.2 + i) * 12, RS), y = RY + mod(hash(i, 3) * RS + now * vy, RS);
          g.fillStyle = 'rgba(255,' + Math.round(140 + hash(i, 5) * 80) + ',60,' + (.35 + .35 * Math.sin(now * 7 + i)).toFixed(2) + ')'; g.beginPath(); g.arc(x, y, sz, 0, 6.283); g.fill(); }
        g.restore();
      }
    }
    /** Marco dorado de la ventana del tablero (igual al del panel), con remaches y un halo del color de la zona. */
    function marcoSala(g) {
      const x = RX - 6, y = RY - 6, w = RS + 12, h = RS + 12, bo = g.createLinearGradient(0, y, 0, y + h); bo.addColorStop(0, '#f2d27a'); bo.addColorStop(.5, '#a9812f'); bo.addColorStop(1, '#f2d27a');
      g.save(); g.strokeStyle = bo; g.lineWidth = 3.5; rr(g, x, y, w, h, 18); g.stroke();
      g.globalAlpha = .35; g.strokeStyle = zonaAct().col; g.lineWidth = 1.5; rr(g, x - 3, y - 3, w + 6, h + 6, 21); g.stroke(); g.globalAlpha = 1;
      [[x + 11, y + 11], [x + w - 11, y + 11], [x + 11, y + h - 11], [x + w - 11, y + h - 11]].forEach(pt => { g.fillStyle = '#e8c566'; g.beginPath(); g.arc(pt[0], pt[1], 3.2, 0, 6.283); g.fill(); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(pt[0] - 1, pt[1] - 1, 1.1, 0, 6.283); g.fill(); });
      g.restore();
    }
    /** Confeti de colores al restaurar una sala: cae durante ~4 s por encima del tablero. */
    function confeti(g, now) {
      if (!V.ganaT || REDUCIR) return; const e = now - V.ganaT; if (e < 0 || e > 4.5) return;
      const pal = [COL[0], COL[1], COL[2], '#ffffff', '#ffe27a'];
      for (let i = 0; i < 110; i++) {
        const t = e - hash(i, 11) * 1.2; if (t < 0) continue;
        const x = RX + hash(i, 12) * RS + Math.sin(t * (2 + hash(i, 14) * 3) + i) * 26 + (hash(i, 15) - .5) * 40 * t, y = RY - 20 + t * (90 + hash(i, 13) * 120); if (y > RY + RS + 10) continue;
        g.save(); g.translate(x, y); g.rotate(t * (3 + hash(i, 16) * 6) + i); g.scale(1, Math.cos(t * 7 + i)); g.globalAlpha = clamp((4.5 - e) / 1.2, 0, 1); g.fillStyle = pal[i % 5]; g.fillRect(-4, -2.5, 8, 5); g.restore();
      }
    }
    function estrella(g, x, y, r, on) {
      g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rad = k % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad); } g.closePath();
      g.fillStyle = on ? '#ffd84a' : 'rgba(255,255,255,.14)'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = on ? 'rgba(120,70,0,.8)' : 'rgba(255,255,255,.2)'; g.stroke();
    }
    /** Franja del panel: las estrellas que llevas ahora en esta sala (bajan con errores y pistas) y el conteo. */
    function estrellasHUD(g, y) {
      const est = estrellasSala(); g.fillStyle = 'rgba(255,255,255,.05)'; rr(g, PX, y, PW - 4, 32, 10); g.fill();
      rotulo(g, 'ESTRELLAS', PX + 10, y + 16, '#9fb0ff'); for (let i = 0; i < 3; i++) estrella(g, PX + 116 + i * 26, y + 16, 10, i < est);
      texto(g, 'Errores ' + V.erroresSala + ' · Pistas ' + V.pistasSala, PX + PW - 12, y + 17, 12, '#c9c6e6', null, 'right');
    }

    function dibuja(now) {
      const g = ctx; g.setTransform(q, 0, 0, q, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      pasoTrans(now);
      if (trans && trans.fase === 'titulo') { fondo(g, now); dibujaTitulo(g, now); return; }
      const zm = zoomTrans(now); if (zm) { g.save(); g.translate(zm.x, zm.y); g.scale(zm.s, zm.s); g.translate(-zm.x, -zm.y); }
      fondo(g, now); dibujaSala(now); componer(now);
      g.save(); rr(g, RX, RY, RS, RS, 14); g.clip(); g.fillStyle = '#04050c'; g.fillRect(RX, RY, RS, RS);
      ventana(g, now); g.restore();
      // niebla gris (mundo sin color) y espiral al girar
      g.save(); rr(g, RX, RY, RS, RS, 14); g.clip();
      const nie = IMG(RUTA.e_niebla), sinColor = 1 - (V.ganaT ? 1 : bits(E.rest) / Math.max(1, bits(E.req)));
      if (listo(nie) && sinColor > 0) for (let i = 0; i < 3; i++) { const w = 340, x = RX - 160 + ((now * (7 + i * 3) + i * 210) % (RS + 320)), y = RY + RS * (.12 + i * .3) + Math.sin(now * .5 + i) * 18; g.globalAlpha = .17 * sinColor; g.drawImage(nie, x, y, w, w * nie.naturalHeight / nie.naturalWidth); }
      g.globalAlpha = 1;
      if (V.seg && V.seg.tipo === 'giro') { const esp = IMG(RUTA.e_espiral); if (listo(esp)) { const k = clamp(V.seg.t / V.seg.dur, 0, 1), cw = V.seg.hasta > V.seg.desde, sz = RS * .9; g.translate(RX + RS / 2, RY + RS / 2); g.rotate(V.ang * Math.PI / 180 * .35); if (!cw) g.scale(-1, 1); g.globalAlpha = Math.sin(Math.PI * k) * .85; g.drawImage(esp, -sz / 2, -sz * esp.naturalHeight / esp.naturalWidth / 2, sz, sz * esp.naturalHeight / esp.naturalWidth); g.globalAlpha = 1; } }
      g.restore();
      if (!REDUCIR) { g.save(); rr(g, RX, RY, RS, RS, 14); g.clip(); ambienteZona(g, now); g.restore(); }
      // marco de la ventana y viñeta
      g.save(); rr(g, RX, RY, RS, RS, 14); g.clip(); const vg = g.createRadialGradient(RX + RS / 2, RY + RS / 2, RS * .32, RX + RS / 2, RY + RS / 2, RS * .75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,12,.6)'); g.fillStyle = vg; g.fillRect(RX, RY, RS, RS);
      if (V.faseT && now - V.faseT < 1.3) { const kf = (now - V.faseT) / 1.3; g.fillStyle = 'rgba(190,120,255,' + (.55 * (1 - kf)).toFixed(3) + ')'; g.fillRect(RX, RY, RS, RS); g.globalAlpha = Math.sin(Math.PI * clamp(kf * 1.1, 0, 1)); texto(g, '¡EL GUARDIÁN REORDENA LA SALA!', RX + RS / 2, RY + RS / 2, 26, '#fff', 'rgba(40,0,80,.9)'); g.globalAlpha = 1; }
      if (V.ganaT) { const k = clamp((now - V.ganaT) / 1.2, 0, 1); g.fillStyle = 'rgba(255,255,255,' + (.5 * (1 - k)) + ')'; g.fillRect(RX, RY, RS, RS); } g.restore();
      const col = bits(E.rest) ? COL[[1, 2, 3].filter(n => E.rest & (1 << (n - 1)))[0] - 1] : 'rgba(255,255,255,.35)'; g.strokeStyle = col; g.lineWidth = 3; g.shadowColor = col; g.shadowBlur = 14; rr(g, RX, RY, RS, RS, 14); g.stroke(); g.shadowBlur = 0; marcoSala(g);
      if ((enJuego || pausa) && !E.gana) { capaColor(g, now); bandas(g, now); }
      panel(g, now); vuelosGemas(g, now); confeti(g, now);
      // avisos
      let ty = 74; for (let i = toasts.length - 1; i >= 0; i--) { const t = toasts[i], e = now - t.t0; if (e > t.d) { toasts.splice(i, 1); continue; } }
      toasts.slice(-2).forEach((t, i) => { const e = now - t.t0, a = clamp(Math.min(e / 0.2, (t.d - e) / 0.4), 0, 1); g.globalAlpha = a * .93; g.font = '16px ' + FUENTE; const w = g.measureText(t.t).width + 28; g.fillStyle = 'rgba(10,10,30,.8)'; rr(g, RX + RS / 2 - w / 2, ty + i * 36 - 4, w, 30, 15); g.fill(); g.strokeStyle = t.c; g.lineWidth = 2; g.stroke(); texto(g, t.t, RX + RS / 2, ty + i * 36 + 11, 16, t.c); g.globalAlpha = 1; });
      if (zm) g.restore();
      irisTrans(g, now);
    }

    // ───────────────────────── pantallas ─────────────────────────
    function pantalla(html, clase) { ov.className = clase || ''; ov.innerHTML = html; ov.style.display = html ? 'flex' : 'none'; }
    const retratoH = () => '<div class="retrato"><img class="ret" src="' + retrato + '" alt=""><img class="mar" src="' + UI + 'marcos/medallon_marco.png" alt=""></div>';
    const BARRA = '<img class="barra" src="' + UI + 'extras/barra_ornamental_azul_dorada.png" alt="">';
    let salaInicial = clamp((o.sala | 0) - 1, 0, SA.salas.length - 1);   // opcional: abrir directamente una sala (1–4), útil para probar
    const arranca = () => { enJuego = true; musicaOn = true; V.aviso = V.ultimaAccion = performance.now() / 1000; if (salaIdx === 0 && !V0.coachHecho) V.coach = { paso: 0 }; };
    /** Explicación corta al entrar en una sala nueva (si tiene); luego empieza el juego. */
    function introSala(cb) {
      const it = INTRO[SA.salas[salaIdx].id]; if (!it) { pantalla(''); cb(); return; }
      enJuego = false;
      pantalla(retratoH() + '<h1>SALA ' + SA.salas[salaIdx].id + ' · ' + SA.salas[salaIdx].nombre + '</h1>' + BARRA + '<div class="reglas">' + it.map(t => '<span>' + t + '</span>').join('') + '</div><button id="vamos" type="button">▶ ¡VAMOS!</button>');
      document.getElementById('vamos').onclick = () => { pantalla(''); cb(); };
    }
    function inicio() {
      cargarSala(salaInicial); salaInicial = 0; enJuego = false;
      pantalla(retratoH() + '<h1>EL MUNDO NEGATIVO</h1>' + BARRA + '<p>El color se escapó de este mundo. ¡Devuélveselo resolviendo las tablas!</p>' +
        '<div class="reglas"><span>1️⃣ <b>GIRA</b> la sala ⟲ ⟳: el suelo cambia</span><span>2️⃣ <b>CAMINA</b> ◀ ▶ hasta la losa con la respuesta</span><span>3️⃣ Cada pregunta restaura un 💎 y abre el 🌀 portal</span></div>' +
        '<p class="ctl">' + (tactil() ? 'Usa los botones de abajo a la derecha. Toca 💡 si necesitas ayuda y ? para ver las reglas.' : 'Flechas ← → caminan · Q / E giran la sala · Z deshace · R reinicia · H pista · ? ayuda · P pausa') + '</p><button id="go" type="button">▶ JUGAR</button>');
      document.getElementById('go').onclick = () => { try { ac() && ac().resume && ac().resume(); } catch (e) { } pantalla(''); arranca(); };
    }
    function pausar() {
      if (!enJuego || (E && E.gana)) return; if (pausa) { pausa = false; pantalla(''); return; } pausa = true;
      pantalla('<h1>PAUSA</h1>' + BARRA + '<button id="seg" type="button">▶ SEGUIR</button><button id="mut" type="button" class="sec">' + (mudo ? '🔇 SONIDO APAGADO' : '🔊 SONIDO') + '</button><button id="sal" type="button" class="sec">⟵ SALIR</button>', 'pausa');
      document.getElementById('seg').onclick = () => { pausa = false; pantalla(''); }; document.getElementById('sal').onclick = () => salir();
      { const bm = document.getElementById('mut'); if (bm) bm.onclick = () => { mudo = !mudo; if (window.NJAudio) NJAudio.silenciar(mudo); bm.textContent = mudo ? '🔇 SONIDO APAGADO' : '🔊 SONIDO'; }; }
    }
    function salir() { guardar(false); musicaOn = false; musica.parar(); vivo = false; cancelAnimationFrame(raf); if (o.onSalir) o.onSalir(); }
    function estrellasSala() { return V.erroresSala <= 1 && V.pistasSala === 0 ? 3 : V.erroresSala <= 4 && V.pistasSala <= 1 ? 2 : 1; }
    /** Línea del bonus de gemas de cielo en la tarjeta de fin de sala (vacía si la sala no tiene). */
    function gemasH() { const t = E.gemas ? E.gemas.length : 0; if (!t) return ''; const n = bits(E.gm || 0); return '<p>⭐ Gemas de cielo: <b>' + n + '/' + t + '</b>' + (n === t ? ' · <b>¡PERFECTO!</b> 🌟' : ' · ¡vuelve a intentarlo por el bonus!') + '</p>'; }
    function salaCompletada() {
      const est = estrellasSala(); tot.estrellas[salaIdx] = est; const ultima = salaIdx >= SA.salas.length - 1; guardar(ultima, ultima ? mediaEstrellas() : 0); enJuego = false;
      const estH = '<div class="estrellas">' + [0, 1, 2].map(i => i < est ? '<span class="st" style="animation-delay:' + (0.3 + i * 0.35) + 's">⭐</span>' : '<span class="st0">⭐</span>').join('') + '</div>';
      if (!ultima) {
        pantalla(retratoH() + '<h1>¡SALA RESTAURADA!</h1>' + BARRA + estH + '<p>' + SA.salas[salaIdx].nombre + ' recuperó su color. Errores: <b>' + V.erroresSala + '</b> · Pistas: <b>' + V.pistasSala + '</b></p>' + gemasH() + '<button id="sig" type="button">SIGUIENTE SALA ▶</button><button id="sal2" type="button" class="sec">⟵ SALIR</button>', 'fin');
        document.getElementById('sig').onclick = () => { pantalla(''); transicion(() => { V0.coachHecho = true; cargarSala(salaIdx + 1); }, () => introSala(arranca)); };
        document.getElementById('sal2').onclick = () => salir();
      } else {
        const m = mediaEstrellas();
        pantalla(retratoH() + '<h1>¡EL COLOR HA VUELTO!</h1>' + BARRA + '<div class="estrellas">' + [0, 1, 2].map(i => i < m ? '<span class="st" style="animation-delay:' + (0.3 + i * 0.35) + 's">⭐</span>' : '<span class="st0">⭐</span>').join('') + '</div><p>Restauraste las ' + SA.salas.length + ' salas del Mundo Negativo. Aciertos: <b>' + tot.aciertos + '</b> · Errores: <b>' + tot.errores + '</b> · Pistas: <b>' + tot.pistas + '</b></p><button id="otra" type="button">↻ JUGAR OTRA VEZ</button><button id="sal3" type="button" class="sec">⟵ SALIR</button>', 'fin');
        document.getElementById('otra').onclick = () => { tot.errores = tot.aciertos = tot.pistas = 0; tot.estrellas = []; V0.guardado = false; inicio(); }; document.getElementById('sal3').onclick = () => salir();
      }
    }
    const V0 = { guardado: false, coachHecho: false };
    const mediaEstrellas = () => { const a = tot.estrellas.filter(Boolean); return a.length ? clamp(Math.round(a.reduce((s, x) => s + x, 0) / a.length), 1, 3) : 1; };
    function guardar(completo, est) {
      if (!o.perfil || !window.Perfiles) return;
      try { Perfiles.actualizar(o.perfil.id, p => {
        p.nivel4 = p.nivel4 || {}; p.nivel4.salaMax = Math.max(p.nivel4.salaMax || 0, salaIdx + (E && E.gana ? 1 : 0));
        if (completo && !V0.guardado) { V0.guardado = true; p.nivel4.completado = true; p.nivel4.estrellas = Math.max(p.nivel4.estrellas || 0, est || 1); p.nivel4.intentos = (p.nivel4.intentos || 0) + 1; p.nivel4.mejor = Math.max(p.nivel4.mejor || 0, tot.aciertos * 100 - tot.errores * 10 - tot.pistas * 15); }
        else if (!completo && !p.nivel4.intentos) p.nivel4.intentos = 0;
        if (E && E.gemas && E.gemas.length) { p.nivel4.gemas = p.nivel4.gemas || {}; const k = String(SA.salas[salaIdx].id); p.nivel4.gemas[k] = Math.max(p.nivel4.gemas[k] || 0, bits(E.gm || 0)); }
        p.nivel4.fallos = Object.assign({}, fallos);
        p.estadisticas = p.estadisticas || { aciertos: 0, errores: 0, minutos: 0 }; p.estadisticas.aciertos += tot.aciertos; p.estadisticas.errores += tot.errores; tot.aciertos = 0; tot.errores = 0;
      }); } catch (e) { }
    }

    // ───────────────────────── controles ─────────────────────────
    window.addEventListener('keydown', e => {
      const k = e.key; if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].indexOf(k) >= 0) e.preventDefault();
      if (trans) { if (trans.fase === 'titulo' && (k === ' ' || k === 'Enter')) trans.salta = true; return; }   // durante la transición no se juega
      if (k === 'ArrowLeft' || k === 'a' || k === 'A') accion('L'); else if (k === 'ArrowRight' || k === 'd' || k === 'D') accion('R');
      else if (k === 'q' || k === 'Q' || k === 'ArrowUp') accion('CCW'); else if (k === 'e' || k === 'E' || k === 'ArrowDown') accion('CW');
      else if (k === 'z' || k === 'Z' || k === 'Backspace') deshacer(); else if (k === 'r' || k === 'R') reiniciar(); else if (k === 'h' || k === 'H') pista(); else if (k === '?' || k === 'i' || k === 'I') ayuda();
      else if (k === 'p' || k === 'P' || k === 'Escape') pausar(); else if (k === 'm' || k === 'M') { mudo = !mudo; if (window.NJAudio) NJAudio.silenciar(mudo); toast(mudo ? '🔇 Sonido apagado' : '🔊 Sonido activado', '#fff', 1.2); }
    });
    function punto(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; }
    cv.addEventListener('pointerdown', e => {
      if (trans) { if (trans.fase === 'titulo') trans.salta = true; return; }
      const p = punto(e); const b = BTN.find(b => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h); if (!b) return; e.preventDefault();
      try { ac() && ac().resume && ac().resume(); } catch (er) { }
      presion[b.id] = performance.now() / 1000; if (b.id === 'deshacer') deshacer(); else if (b.id === 'reiniciar') reiniciar(); else if (b.id === 'pista') pista(); else if (b.id === 'ayuda') ayuda(); else if (b.id === 'pausa') pausar(); else accion(b.id);
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { pausar(); musica.parar(); } });
    window.addEventListener('pagehide', () => { guardar(false); musica.parar(); });

    /** Cámara lenta (~0,4 s) al restaurar un cristal: arranca a 30 % de velocidad y vuelve a la normal suavemente. */
    function escalaTiempo(now) { if (REDUCIR || !V || V.lentoT0 === undefined) return 1; const k = (now - V.lentoT0 - .09) / .4; return k >= 1 ? 1 : lerp(.3, 1, ease(clamp(k, 0, 1))); }
    function bucle(t) {
      if (!vivo) return; raf = requestAnimationFrame(bucle); const dt = Math.min(0.05, (t - ultimo) / 1000 || 0); ultimo = t; const now = t / 1000, dtJ = dt * escalaTiempo(now);
      if (V && enJuego && !pausa && !V.seg && !V.cola.length && E && !E.gana && !E.muerto && now - V.ultimaAccion > 18) { V.idle = true; if (!V.nudge) { V.nudge = true; toast('💡 ¿Te atascaste? Toca 💡 para ver el siguiente paso', '#ffe27a', 4); } }
      if (V) { if (!pausa) { if (now >= (V.hit || 0)) avanzaCola(dtJ); suavizaMoviles(dtJ); const gaa = (V.ang || 0) * Math.PI / 180, gxs = Math.sin(gaa), gys = Math.cos(gaa); for (let i = particulas.length - 1; i >= 0; i--) { const p = particulas[i]; p.t += dtJ; p.x += p.vx * dtJ; p.y += p.vy * dtJ; p.vx += gxs * 180 * dtJ; p.vy += gys * 180 * dtJ; if (p.t > p.vida) particulas.splice(i, 1); } }
        dibuja(now); }
      if (musicaOn) { if (mudo) musica.parar(); else { musica.zona(zonaVis.cur); musica.duck(pausa || !enJuego || !!trans); musica.tick(); } }
    }
    inicio(); raf = requestAnimationFrame(bucle);
    return { accion, deshacer, reiniciar, pista, ayuda, estado: () => E, visual: () => V };
  }

  window.Nivel4 = { iniciar };
})();
