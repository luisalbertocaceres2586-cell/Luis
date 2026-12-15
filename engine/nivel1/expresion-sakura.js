/* Sakura expresiva del Nivel 1 (N1exp): antorcha en la mano, empuje de carreta y reacciones a lo que pasa.
 *
 * Arte: assets/characters/sakura_nivel1/ (13 hojas × 10 cuadros, de perfil mirando a la derecha). Ver LEEME.md de esa carpeta.
 *   · ANTORCHA  (cuando hay oscuridad, S.osc > .2): idle, caminar, trotar, correr, saltar, atacar con fuego. La llama VIVE en el dibujo
 *     (10 formas distintas por animación) y el motor le suma un resplandor que parpadea y una luz propia en la oscuridad.
 *   · EMPUJE    (h.empuja): se apoya en la carreta, empuja con esfuerzo, se atasca y suelta.
 *   · EXPRESIONES: alegría al acertar, enfado al fallar (si falla seguido se vuelve hacia la cámara: brava, regaña, cruza los brazos, se rinde),
 *     susto ante abismos y pinchos, sorpresa ante un enemigo, saludo a los maestros, pensar ante un reto, observar el estanque, cansancio con poca vida,
 *     aterrizaje fuerte, daño y derrota. Sin tocar nada: mira arriba → piensa → se encoge de hombros → se sienta → se aburre → bosteza → cabecea →
 *     se duerme 💤; al volver el jugador se levanta, se vuelve hacia la cámara y se enoja (1,6 s sin mover: congelada()).
 *
 * motor.js solo llama a N1exp.iniciar / paso / elegir / emote. Si algo falla (manifiesto, imágenes), elegir() devuelve null y el motor
 * dibuja a Sakura de siempre: nada se rompe. Se carga por grupos y solo cuando hace falta (antorcha cerca de la cueva, empuje cerca de una
 * carreta, expresiones al empezar) para no gastar memoria en el móvil.
 *
 * Apagar: ?expresion=0 en la dirección. La lógica (decidir) no usa el DOM: se prueba con node (tests/nivel1-sakura-expresiones.test.js). */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else /** @type {any} */ (root).N1exp = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const BASE = 'assets/characters/sakura_nivel1/';
  /* REVISIÓN del arte: súbela cuando cambien hojas o cuadros. El juego guarda los recursos en caché y, si la dirección no cambia, el navegador sigue usando la lista vieja
     (por eso las poses nuevas no salían). Va en la dirección del manifiesto y de cada imagen, y el manifiesto debe traer la misma revisión. */
  const REV = 2;
  const GRUPOS = {
    antorcha: ['antorcha_idle', 'antorcha_caminar', 'antorcha_trote', 'antorcha_correr', 'antorcha_salto', 'antorcha_ataque', 'antorcha_recoger', 'antorcha_acciones', 'antorcha_dash_a', 'antorcha_dash_b', 'antorcha_aire_a', 'antorcha_aire_pared', 'antorcha_aire_b'],
    empuje: ['empujar_ciclo', 'empujar_transicion'],
    expresion: ['reaccion_dano', 'movimientos_extra', 'emociones', 'sentada', 'camara']
  };
  const CALMA_VX = 40;       // por debajo de esta velocidad se considera «quieta»
  const PRIO = { aburre: 0, ctx: 1, evento: 2, fuerte: 3 };
  // aburrimiento (segundos quieta): 5 mira arriba · 9 piensa · 12 se encoge de hombros · 14,5 se sienta · 18 · 23 mejilla en la mano · 27 bosteza · 31 cabecea · 37 duerme
  const T_SENTADA = 14.5, T_DUERME = 37, T_DESPIERTA = 1.6;

  let MAN = null, TAB = null, ex = null, S0 = null, apagado = false, escuchando = false;

  // ------------------------------------------------------------------ utilidades puras
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ciclo = (n, fps, t) => Math.floor(t * fps) % n;
  const idx = (hoja, nombre) => {
    const m = MAN && MAN.hojas[hoja]; if (!m) return -1;
    return m.frames.findIndex(f => f.nombre === nombre);
  };

  /** Estado interno nuevo (también lo usan las pruebas). */
  function nuevoEstado() {
    return {
      t0: 0, ti: 0, cuenta: 0, nombrePrev: '', nombreT: 0, seq: null, emote: null,
      ac: 0, er: 0, racha: 0, ultErr: -99, perg: 0, ckp: 0, enc: 0, vida: null, vyMax: 0, enAire: false, empPrev: false, empIni: -99, empFin: -99,
      hurtPrev: false, oscPrev: 0, congelaHasta: 0, entrada: false, teniaAntorcha: false, ceremonia: false, saludados: {}, vioEnemigo: false, ctx: '', ctxT: -9, cargaT: -9, cargados: {}
    };
  }

  /** Empieza una secuencia temporal de poses. seq = [[hoja, nombre], ...]; dur = segundos por cuadro; solo reemplaza si su prioridad es ≥. */
  function jugar(E, S, seq, dur, prio, emote, quieta) {
    if (E.seq && E.seq.hasta > S.t && E.seq.prio > prio) { if (emote && !E.emote) ponerEmote(E, S, emote); return; }
    E.seq = { seq, dur, ini: S.t, hasta: S.t + seq.length * dur, prio, quieta: quieta !== false };
    if (emote) ponerEmote(E, S, emote);
  }
  /** Con antorcha en la mano (cueva) se usan poses que la sostienen; si no, las normales. */
  const conAntorcha = (S, normal, torch) => (S.osc > .2 && torch) ? torch : normal;
  function ponerEmote(E, S, txt, dur) { E.emote = { txt, ini: S.t, hasta: S.t + (dur || 1.4) }; }

  // ------------------------------------------------------------------ vigilancia de eventos (cada cuadro, barata)
  function paso(S, dt) {
    if (!ex) return;
    const E = ex, h = S.h, N = S.N || {};
    const calma = h.suelo && Math.abs(h.vx) < CALMA_VX && !(h.atk > 0) && !(h.kunaiT > 0) && !(h.aturdido > 0) && !(h.muerto > 0) && !h.empuja;
    // —— tiempo sin hacer nada (aburrimiento)
    const tiAnt = E.ti;
    if (calma && !S.fin) E.ti += dt; else E.ti = 0;
    if ((E.ctx === 'enemigo' || E.ctx === 'pincho' || E.ctx === 'abismo') && E.ti > 4) E.ti = 4;          // ante un peligro no se sienta ni se duerme
    // —— volvió el jugador: si estaba sentada se levanta; si dormía, se levanta, se vuelve hacia la cámara y se enoja (el juego la deja quieta un momento)
    if (tiAnt >= T_SENTADA && (E.ti === 0 || E.entrada) && !S.fin) {
      if (tiAnt >= T_DUERME) {
        E.congelaHasta = S.t + T_DESPIERTA;
        jugar(E, S, [['sentada', 'apoya_manos_levantarse'], ['sentada', 'se_levanta'], ['camara', 'brava_senala'], ['camara', 'brazos_cruzados']], T_DESPIERTA / 4, PRIO.fuerte, '💢', false);
      } else jugar(E, S, [['sentada', 'se_levanta']], .32, PRIO.evento, null, false);
      E.ti = 0;
    }
    E.entrada = false;
    // —— aterrizaje fuerte
    if (!h.suelo) { E.enAire = true; E.vyMax = Math.max(E.vyMax, h.vy); }
    else if (E.enAire) { E.enAire = false; if (E.vyMax > 1000 && Math.abs(h.vx) < 150) jugar(E, S, [['movimientos_extra', 'aterriza_cuclillas']], .34, PRIO.evento, null, false); E.vyMax = 0; }
    // —— acierto / error
    if (S.aciertos > E.ac) { E.ac = S.aciertos; E.racha = 0; jugar(E, S, conAntorcha(S, E.ac % 3 === 0 ? [['camara', 'rie_ojos_cerrados'], ['emociones', 'celebra']] : [['emociones', E.ac % 2 ? 'celebra' : 'rie_puno'], ['emociones', 'celebra']], [['antorcha_acciones', 'alza_al_cielo'], ['antorcha_acciones', 'mira_arriba_alza']]), .55, PRIO.fuerte, '✨', false); }
    if (S.errores > E.er) {
      E.er = S.errores; E.racha = (S.t - E.ultErr < 25) ? E.racha + 1 : 1; E.ultErr = S.t;
      // 1.er fallo: molesta (de perfil) · 2.º seguido: brava, señala a la cámara · 3.º: regaña y cruza los brazos · 4.º+: se rinde, triste
      if (E.racha === 1) jugar(E, S, conAntorcha(S, [['movimientos_extra', 'guardia_grito']], [['antorcha_acciones', 'examina_cerca']]), .95, PRIO.fuerte, '💢', false);
      else if (E.racha === 2) jugar(E, S, conAntorcha(S, [['camara', 'brava_senala'], ['camara', 'brava_senala_2'], ['movimientos_extra', 'guardia_grito']], [['antorcha_acciones', 'examina_cerca'], ['antorcha_acciones', 'ilumina_suelo'], ['antorcha_acciones', 'examina_cerca']]), .5, PRIO.fuerte, '💢', false);
      else if (E.racha === 3) jugar(E, S, conAntorcha(S, [['camara', 'regana_dedo'], ['camara', 'brazos_cruzados'], ['camara', 'brazos_cruzados']], [['antorcha_acciones', 'examina_cerca'], ['antorcha_acciones', 'ilumina_suelo']]), .5, PRIO.fuerte, '💢', false);
      else jugar(E, S, conAntorcha(S, [['camara', 'triste_preocupada'], ['camara', 'triste_preocupada'], ['movimientos_extra', 'arrodillada']], [['antorcha_acciones', 'agachada_ilumina_suelo'], ['antorcha_acciones', 'ilumina_suelo']]), .8, PRIO.fuerte, '💧', false);
    }
    // —— pergaminos y puntos de control
    if ((S.pergaminos || 0) > E.perg) { E.perg = S.pergaminos; jugar(E, S, conAntorcha(S, [['emociones', 'rie_puno']], [['antorcha_acciones', 'alza_al_cielo']]), .7, PRIO.evento, '✨', false); }
    const nck = (S.ckp || []).filter(c => c.activo).length;
    if (nck > E.ckp) { E.ckp = nck; jugar(E, S, conAntorcha(S, [['emociones', 'saluda'], ['emociones', 'celebra']], [['antorcha_acciones', 'alza_al_cielo']]), .6, PRIO.evento, '♥', false); }
    // —— daño: al terminar, se recompone
    const herida = h.aturdido > 0;
    if (E.hurtPrev && !herida && !(h.muerto > 0) && h.suelo) jugar(E, S, [['camara', 'susto_manos_mejillas'], ['reaccion_dano', 'se_endereza'], ['reaccion_dano', 'guardia']], .3, PRIO.evento, null, true);
    if (herida && !E.hurtPrev) ponerEmote(E, S, '❗', .9);
    E.hurtPrev = herida;
    // —— antorcha: aparece / se guarda con el cambio de luz
    const oscuro = S.osc > .2;
    if (oscuro && !E.teniaAntorcha) {
      E.teniaAntorcha = true;
      if (!E.ceremonia && calma) { E.ceremonia = true; jugar(E, S, [['antorcha_recoger', 'recoge_suelo'], ['antorcha_recoger', 'levanta'], ['antorcha_recoger', 'alza_apagada'], ['antorcha_recoger', 'alza_encendida']], .34, PRIO.evento, null, true); }
    } else if (!oscuro && E.teniaAntorcha && S.osc < .12) { E.teniaAntorcha = false; if (calma) jugar(E, S, [['antorcha_acciones', 'guarda_espalda']], .5, PRIO.evento, null, true); }
    E.oscPrev = S.osc;
    // —— enciende una antorcha del acertijo (cueva)
    let enc = 0; (S.est || []).forEach(e => { if (e.mecanica === 'antorchas' && e.objetos) e.objetos.forEach(o => { if (o.estado === 'encendida') enc++; }); });
    if (enc > E.enc) jugar(E, S, [['antorcha_acciones', 'agachada_prende'], ['antorcha_acciones', 'ilumina_al_frente']], .4, PRIO.evento, '🔥', true);
    E.enc = enc;
    // —— empuje: inicio y fin suaves
    if (h.empuja && !E.empPrev) E.empIni = S.t;
    if (!h.empuja && E.empPrev && S.t - E.empIni > .35) { E.empFin = S.t; if (Math.abs(h.vx) < 60) jugar(E, S, [['empujar_transicion', 'afloja'], ['empujar_transicion', 'suelta_puno']], .22, PRIO.evento, null, true); }
    E.empPrev = !!h.empuja;
    // —— contexto del entorno (cada 0,2 s) y carga perezosa de imágenes (cada 0,5 s)
    if (S.t - E.ctxT > .2) { E.ctxT = S.t; E.ctx = contexto(S, E, N); }
    if (S.t - E.cargaT > .5) { E.cargaT = S.t; vigilarCarga(S, N); }
    if (E.emote && E.emote.hasta < S.t) E.emote = null;
  }

  /** Qué hay delante de Sakura ahora mismo. Devuelve una palabra: 'abismo' | 'pincho' | 'enemigo' | 'estanque' | 'reto' | 'maestro' | ''. */
  function contexto(S, E, N) {
    const h = S.h, d = h.dir || 1; let r = '';
    const delante = x => (x - h.x) * d;
    (N.gaps || []).forEach(g => { if (r) return; const e = d > 0 ? g.x0 : g.x1; const dd = delante(e); if (dd > -10 && dd < 120 && h.y >= (S.G || h.y) - 6) r = 'abismo'; });
    if (!r) (N.haz || []).forEach(z => { if (r) return; const dd = delante(z.x + z.w / 2); if (dd > 30 && dd < 190) r = 'pincho'; });
    if (!r) (S.enemigos || []).forEach(en => { if (r || !en.vivo) return; const dd = delante(en.x); if (dd > 0 && dd < 380 && Math.abs(en.y - h.y) < 200) { r = 'enemigo'; if (!E.vioEnemigo) { E.vioEnemigo = true; ponerEmote(E, S, '❗', .8); jugar(E, S, [['reaccion_dano', 'sorpresa']], .5, PRIO.evento, null, true); } } });
    if (r !== 'enemigo') E.vioEnemigo = false;
    if (!r) (N.elem || []).forEach(c => {
      if (r || c.x === undefined) return; const dx = Math.abs(c.x - h.x);
      if (c.t === 'npc' && dx < 230) { const k = (c.who || '') + c.x; if (!E.saludados[k]) { E.saludados[k] = 1; jugar(E, S, conAntorcha(S, [['emociones', 'saluda'], ['emociones', 'saluda'], ['emociones', 'celebra']], [['antorcha_acciones', 'ilumina_al_frente'], ['antorcha_acciones', 'alza_al_cielo']]), .45, PRIO.evento, '♪', true); } r = 'maestro'; }
      else if (c.t === 'reto' && c.tipo === 'estanque' && !c.resuelto && dx < 320) r = 'estanque';
      else if ((c.t === 'reto' && !c.resuelto && dx < 260) || (c.t === 'palanca' && dx < 160)) r = 'reto';
    });
    if (!r && S.estSel && !S.estSel.resuelta) r = 'reto';
    return r;
  }

  function vigilarCarga(S, N) {
    const h = S.h, E = ex;
    const cuevaCerca = N.cueva && N.cueva.x !== undefined && h.x > N.cueva.x - 1700;
    if ((S.osc > .02 || (S.mod && S.mod.noche > 0) || cuevaCerca || S.nivel2) && !E.cargados.antorcha) pedir('antorcha');
    if (!E.cargados.empuje && (N.elem || []).some(c => c.t === 'carreta' && Math.abs(c.x - h.x) < 1700)) pedir('empuje');
    if (!E.cargados.expresion && S.t > 1.2) pedir('expresion');
  }

  // ------------------------------------------------------------------ DECISIÓN: qué cuadro toca (sin tocar imágenes)
  /** Devuelve { hoja, i, llama?:true, sinArco?:true } o null (dibujar a Sakura normal). name/progress son los de motor.js. */
  function decidir(S, h, name, progress) {
    const E = ex; if (!E) return null;
    const t = S.t, calma = Math.abs(h.vx) < CALMA_VX;
    const pose = (hoja, nombre, extra) => { const i = idx(hoja, nombre); return i < 0 ? null : Object.assign({ hoja, i, llama: hoja.indexOf('antorcha') === 0, frontal: hoja === 'camara' }, extra); };
    const porProg = (hoja, nombres) => { const k = clamp(Math.floor(clamp(progress === undefined ? 0 : progress, 0, .9999) * nombres.length), 0, nombres.length - 1); return pose(hoja, nombres[k]); };
    const antorcha = S.osc > .2;
    /* tras 14,5 s quieta: se sienta, se aburre, bosteza, cabecea y se duerme (con o sin antorcha: al sentarse la deja a un lado) */
    const sentada = ti => ti < 18 ? pose('sentada', 'sienta_abraza') : ti < 23 ? pose('sentada', 'sentada_neutral') : ti < 27 ? pose('sentada', 'aburrida_mano_mejilla')
      : ti < 31 ? pose('sentada', 'bosteza') : ti < T_DUERME ? pose('sentada', Math.floor(t * .8) % 2 ? 'dormita_cabeza_baja' : 'cabecea') : pose('sentada', 'durmiendo_acostada');

    // 1) estados fuertes
    if (name === 'death') return porProg('reaccion_dano', ['recibe_golpe', 'despedida', 'en_el_aire', 'cae', 'aturdida_suelo']);
    if (name === 'hurt') return porProg('reaccion_dano', ['recibe_golpe', 'despedida']);
    if (name === 'win') { const k = Math.floor(t * 3) % 4; return k === 2 ? pose('camara', 'rie_ojos_cerrados') : pose('emociones', ['celebra', 'rie_puno', '', 'saluda'][k]); }
    if (name === 'idle' || name === 'walk' || name === 'run') {
      // 2) empujando la carreta
      if (h.empuja && h.suelo) {
        if (t - E.empIni < .26) return pose('empujar_transicion', t - E.empIni < .13 ? 'apoya_manos' : 'empuja');
        if (Math.abs(h.vx) > 12) return pose('empujar_ciclo', 'empuja_' + (1 + ciclo(10, clamp(Math.abs(h.vx) / 15, 4, 12), t)));
        return pose('empujar_transicion', ['esfuerzo_fuerte', 'esfuerzo_maximo', 'esfuerzo_agachada', 'esfuerzo_maximo'][Math.floor(t * 6) % 4]);
      }
      // 3) secuencia de un evento (alegría, enfado, saludo…)
      const q = E.seq;
      if (q && q.hasta > t && (!q.quieta || calma) && Math.abs(h.vx) < 220) { const k = clamp(Math.floor((t - q.ini) / q.dur), 0, q.seq.length - 1); const p = pose(q.seq[k][0], q.seq[k][1]); if (p) return p; }
    }
    // el aterrizaje fuerte también se muestra al caer de pie
    if (name === 'land') { const q = E.seq; if (q && q.hasta > t && !q.quieta) { const p = pose(q.seq[0][0], q.seq[0][1]); if (p) return p; } }

    // 4) con antorcha en la mano
    if (antorcha) {
      const fv = Math.abs(h.vx);
      if (name === 'idle') {
        if (E.ti >= T_SENTADA) { const sd = sentada(E.ti); if (sd) return sd; }
        if (E.ctx === 'reto' && E.ti > 1.4) return pose('antorcha_acciones', 'ilumina_al_frente', { llama: true });
        if (E.ti > 5) { const k = Math.floor((E.ti - 5) / 3.2) % 4; return pose('antorcha_acciones', ['examina_cerca', 'ilumina_suelo', 'mira_arriba_alza', 'ilumina_al_frente'][k], { llama: true }); }
        return { hoja: 'antorcha_idle', i: ciclo(10, 8, t), llama: true };
      }
      if (name === 'walk') return fv < 120 ? { hoja: 'antorcha_caminar', i: ciclo(10, 12, t), llama: true } : { hoja: 'antorcha_trote', i: ciclo(10, 14, t), llama: true };
      if (name === 'run') return { hoja: 'antorcha_correr', i: ciclo(10, 16, t), llama: true };
      // salto y caída: las hojas A/B dan más cuadros y se ve más fluido
      if (name === 'jump_rise') { const dt = t - E.nombreT; return { hoja: 'antorcha_aire_a', i: dt < .07 ? 0 : h.vy < -420 ? 2 : h.vy < -180 ? 3 : 4, llama: true }; }
      if (name === 'jump_fall') return h.vy < 150 ? { hoja: 'antorcha_aire_b', i: 4, llama: true } : { hoja: 'antorcha_aire_b', i: h.vy < 350 ? 5 : 6, llama: true };
      if (name === 'fall') return { hoja: 'antorcha_aire_b', i: 7, llama: true };
      if (name === 'land') return { hoja: 'antorcha_aire_b', i: t - E.nombreT < .09 ? 8 : 9, llama: true };
      // planeo, pared y poste
      if (name === 'glide_start') return { hoja: 'antorcha_aire_a', i: 5, llama: true };
      if (name === 'glide') return { hoja: 'antorcha_aire_pared', i: 6 + ciclo(4, 8, t), llama: true };
      if (name === 'wall_grab' || name === 'wall_slide' || name === 'wall_climb') return { hoja: 'antorcha_aire_pared', i: 5, llama: true };
      if (name === 'wall_jump') return { hoja: 'antorcha_aire_a', i: 1, llama: true };
      // dash, deslizar y kunai
      if (name === 'slide') return h.suelo ? { hoja: 'antorcha_dash_a', i: (progress || 0) < .6 ? 6 : 7, llama: true } : { hoja: 'antorcha_dash_a', i: (progress || 0) < .5 ? 2 : 3, llama: true };
      if (name === 'dash') return { hoja: 'antorcha_dash_a', i: 4, llama: true };
      if (name === 'kunai') return { hoja: 'antorcha_dash_b', i: (progress || 0) < .5 ? 8 : 9, llama: true };
      if (name === 'melee') { const k = clamp(Math.floor(clamp(progress === undefined ? 0 : progress, 0, .9999) * 10), 0, 9); return { hoja: 'antorcha_ataque', i: k, llama: true, sinArco: true }; }
      return null;
    }

    // 5) sin antorcha: contexto y aburrimiento (solo si está quieta en el suelo)
    if (name === 'idle' && h.suelo) {
      if (h.vida !== undefined && h.vida <= 1 && E.ti > .6) return pose('movimientos_extra', Math.floor(t * 1.4) % 2 ? 'agachada_quieta' : 'arrodillada');
      if (E.ctx === 'abismo') return pose('emociones', 'susto');
      if (E.ctx === 'pincho') return pose('reaccion_dano', 'sorpresa');
      if (E.ctx === 'enemigo') return pose('reaccion_dano', 'guardia');
      if (E.ctx === 'estanque' && E.ti > .8) return pose('emociones', 'observa_agachada');
      if (E.ctx === 'reto' && E.ti > 2) return pose('emociones', 'piensa');
      if (E.ctx === 'reto' && E.ti > 6) return pose('camara', 'mano_barbilla');
      const ti = E.ti;
      if (ti > 5) {
        if (ti < 9) return pose('emociones', 'mira_arriba');
        if (ti < 12) return pose('emociones', 'piensa');
        if (ti < 14.5) return pose('camara', 'encoge_hombros');
        return sentada(ti);
      }
    }
    return null;
  }

  /** Emote (icono sobre la cabeza) vigente: texto o ''. Depende del contexto y del aburrimiento. */
  function emoteActual(S) {
    const E = ex; if (!E) return null;
    if (E.emote && E.emote.hasta > S.t) return E.emote;
    const h = S.h, antorcha = S.osc > .2;
    if (h.suelo && Math.abs(h.vx) < CALMA_VX) {
      if (E.ti > 31) return { txt: '💤', ini: 0 };
      if (E.ti > 20 && E.ti <= 31) return { txt: '…', ini: 0 };
      if (E.ti > 12 && E.ti < 14.5 && !antorcha) return { txt: '…', ini: 0 };
      if (E.ctx === 'abismo' || E.ctx === 'pincho') return { txt: '❗', ini: 0 };
      if (E.ctx === 'reto' && E.ti > 2) return { txt: '❓', ini: 0 };
      if (E.ctx === 'estanque' && E.ti > .8) return { txt: '💧', ini: 0 };
    }
    return null;
  }

  // ------------------------------------------------------------------ IMÁGENES (carga por grupos)
  function crearTabla() {
    TAB = {};
    Object.keys(MAN.hojas).forEach(n => { TAB[n] = MAN.hojas[n].frames.map(f => Object.assign({ im: null, ok: false }, f)); });
    Object.keys(GRUPOS).forEach(g => GRUPOS[g].forEach(n => { if (!TAB[n]) console.warn('[N1exp] falta la hoja ' + n + ' en el manifiesto'); }));
  }
  function pedir(grupo) {
    const E = ex; if (!E || !MAN || !GRUPOS[grupo] || E.cargados[grupo]) return;
    E.cargados[grupo] = 1;
    const juego = (MAN.juego && MAN.juego.carpeta) || 'frames_juego/';
    GRUPOS[grupo].forEach(n => (TAB[n] || []).forEach(f => {
      const im = new Image(); f.im = im;
      im.onload = () => { f.ok = true; };
      im.onerror = () => { f.ok = false; if (typeof console !== 'undefined') console.warn('[N1exp] falta', f.file); };
      im.src = BASE + f.file.replace(/^frames\//, juego) + '?r=' + REV;
    }));
  }
  const hojaLista = n => !!TAB && !!TAB[n] && TAB[n].every(f => f.ok);

  /** Cuadro listo para dibujar o null. Si la hoja aún no cargó, null (se ve Sakura normal). */
  function elegir(S, h, name, progress, now) {
    if (!ex || !TAB || apagado) return null;
    if (name !== ex.nombrePrev) { ex.nombrePrev = name; ex.nombreT = S.t; }
    const d = decidir(S, h, name, progress); if (!d) return null;
    if (d.frontal && Math.abs(h.vx) > CALMA_VX * 2) return null;       // de frente solo si está parada: corriendo se vería rara
    if (!hojaLista(d.hoja)) return null;
    const f = TAB[d.hoja][d.i]; if (!f) return null;
    return { im: f.im, w: f.w, h: f.h, ax: f.ax, ay: f.ay, llama: d.llama ? f.llama || null : null, sinArco: !!d.sinArco, frontal: !!d.frontal, hoja: d.hoja, nombre: f.nombre };
  }

  /** true mientras Sakura se despierta enojada: el motor ignora izquierda/derecha/salto ese momento (1,6 s). */
  function congelada(S) { return !!ex && !!S && S.t < ex.congelaHasta; }
  function alEntrar() { if (ex) ex.entrada = true; }

  // ------------------------------------------------------------------ arranque
  function cargarManifiesto(cb) {
    if (typeof window !== 'undefined' && window.SAKURA_NIVEL1 && window.SAKURA_NIVEL1.revision >= REV) { cb(window.SAKURA_NIVEL1); return; }
    if (typeof document === 'undefined') return;
    const pedir = (url, reintento) => {
      const s = document.createElement('script'); s.src = url;
      s.onload = () => {
        const m = window.SAKURA_NIVEL1;
        if (m && m.revision >= REV) { if (typeof console !== 'undefined') console.info('[N1exp] manifiesto rev ' + m.revision + ' · ' + Object.keys(m.hojas).length + ' hojas'); cb(m); }
        else if (!reintento) pedir('assets/characters/sakura_nivel1/manifest.js?r=' + REV + '&t=' + Date.now(), true);    // copia vieja en caché: se pide de nuevo
        else if (typeof console !== 'undefined') console.warn('[N1exp] manifiesto viejo (rev ' + (m && m.revision) + ', se necesita ' + REV + ')');
      };
      s.onerror = () => { if (typeof console !== 'undefined') console.warn('[N1exp] sin manifiesto'); };
      document.head.appendChild(s);
    };
    pedir('assets/characters/sakura_nivel1/manifest.js?r=' + REV, false);
  }
  function iniciar(S, opciones) {
    ex = null; TAB = null; S0 = S;
    apagado = typeof location !== 'undefined' && /[?&]expresion=0/.test(location.search);
    if (apagado || !S || S.heroeId === 'kage') return;     // Antarez (kage) usa su propio arte
    ex = nuevoEstado(); ex.t0 = S.t || 0;
    if (typeof addEventListener === 'function' && !escuchando) { escuchando = true; ['keydown', 'pointerdown', 'touchstart'].forEach(function (k) { addEventListener(k, alEntrar, { capture: true, passive: true }); }); }
    const listo = m => { if (!ex || S0 !== S) return; MAN = m; crearTabla(); };
    if (opciones && opciones.manifiesto) { listo(opciones.manifiesto); return; }
    cargarManifiesto(listo);
  }

  /** Dibuja el icono sobre la cabeza (llámalo con el contexto 2D ya en pantalla). */
  function dibujarEmote(cx, S, h, esc) {
    const e = emoteActual(S); if (!e) return;
    const t = S.t, vida = e.ini ? clamp((S.t - e.ini) / .18, 0, 1) : 1;
    const x = h.x - S.cam + (h.dir || 1) * 6 * esc, y = h.y - 128 * esc - Math.sin(t * 5) * 3 - (1 - vida) * 10;
    cx.save(); cx.globalAlpha = vida; cx.font = '700 ' + Math.round(26 * esc) + 'px system-ui,sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.lineWidth = 4; cx.strokeStyle = 'rgba(20,10,40,.75)'; cx.strokeText(e.txt, x, y); cx.fillStyle = '#fff'; cx.fillText(e.txt, x, y); cx.restore();
  }

  return {
    GRUPOS, iniciar, paso, decidir, elegir, pedir, emoteActual, dibujarEmote, contexto, nuevoEstado, congelada,
    _estado: () => ex, _poner: (m, e) => { MAN = m; ex = e || nuevoEstado(); if (m) crearTabla(); }, _tabla: () => TAB, _jugar: jugar
  };
});
