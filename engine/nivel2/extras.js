/* engine/nivel2/extras.js — retos nuevos, interacciones e imágenes extra del Nivel 2 «Viaje por 4 mundos».
 * Es una capa OPCIONAL: surf.js la usa solo si existe (window.N2Extras); si falta o falla, el nivel se juega igual que antes.
 * Todo el arte sale del repositorio (assets/effects, assets/environment/props y copias livianas de assets/nivel10 en assets/nivel2/nuevo/).
 *
 *  RETOS Y OBJETOS NUEVOS
 *   💎 Gemas ............ arcos de gemas de colores por el camino (según el mundo). 10 gemas abren un COFRE DE GEMAS (+1 corazón o +200).
 *   ⚡ Reto relámpago ... tres gemas con número, una por carril: ¡atrapa el que es MÚLTIPLO de la tabla! (suma a la maestría del perfil).
 *   ☄️ Meteoros ......... un aro rojo en el suelo avisa dónde cae; deja un cráter ardiente que se salta (dunas y templo).
 *   💣 Bombas ........... obstáculos con la imagen de cada mundo (lava, hielo, rayo, calavera). Explotan al tocarlas.
 *   ⭐ Estrella ×2 ...... 10 s de puntos dobles.   ⚡ Rayo ... 4 s de turbo: rompes todo lo que toques.
 *   🐱 Gato de la suerte . te señala la puerta correcta.   🔮 Orbe misterioso ... premio sorpresa.
 *  VISUAL: decorado por mundo, primer plano con parallax, brasas/chispas flotando, explosiones, humo, haz de luz,
 *          aros de acierto, jefe que estalla al vencerlo y lluvia de gemas.
 *
 *  Uso desde surf.js:   const X = N2Extras.crear(api)   y luego los ganchos  X.nuevo(S) · X.generar(...) · X.actualizar(S, dt) · X.dib*(…) · X.hud(…)
 *  Las funciones puras (opcionesReto, cuenta, ...) se prueban con node: tests/nivel2-extras.test.js */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api; else root.N2Extras = api;
})(typeof window !== 'undefined' ? window : globalThis, function (root) {
  'use strict';

  const INTRO = 'assets/intro-2026/', UI = 'assets/nivel2/interfaz/', RW = 'assets/nivel2/recompensas/', NUEVO = 'assets/nivel2/nuevo/', FXD = 'assets/effects/', PR = 'assets/environment/props/', SK = 'assets/environment/sky/';
  const RUTAS = {
    // gemas, poderes, bombas (copias de 128 px de assets/nivel10, ver assets/nivel2/nuevo/)
    g_rubi: NUEVO + 'gema_rubi.png', g_cristal: NUEVO + 'gema_cristal.png', g_esmeralda: NUEVO + 'gema_esmeralda.png', g_amatista: NUEVO + 'gema_amatista.png',
    g_topacio: NUEVO + 'gema_topacio.png', g_arco: NUEVO + 'gema_arcoiris.png', g_estrella: NUEVO + 'gema_estrella.png', orbe: NUEVO + 'orbe_misterioso.png',
    cofre: NUEVO + 'cofre_gemas.png', trofeo: NUEVO + 'trofeo.png',
    // efectos de celebración de la intro (assets/intro-2026): pétalos y remolino rosa para Sakura, destellos para Antarez, círculo mágico para los poderes
    fx_petalos: INTRO + 'efectos/petalos.webp', fx_viento_rosa: INTRO + 'auras/aura_viento_rosa.webp', fx_chispas: INTRO + 'efectos/particulas.webp', fx_circulo: INTRO + 'efectos/anillo_energia.webp',
    // interfaz táctil y recompensas del arte v2 (assets/nivel2/interfaz y assets/nivel2/recompensas)
    ui_mano_arriba: UI + 'mano_desliza_arriba.png', ui_mano_abajo: UI + 'mano_desliza_abajo.png', ui_mano_toca: UI + 'mano_toca.png', ui_cartel: UI + 'cartel_carril.png', ui_cartel_sel: UI + 'cartel_carril_elegido.png',
    ui_huella: UI + 'huella_zorrito.png', ui_flecha: UI + 'flecha_dorada.png', ui_burbuja: UI + 'burbuja_zorrito.png',
    rw_orbe: RW + 'orbe_reto.png', rw_orbe_ok: RW + 'orbe_acertado.png', rw_orbe_mal: RW + 'orbe_fallado.png', rw_orbe_pista: RW + 'orbe_pista.png', rw_cofre: RW + 'cofre_gemas_cerrado.png', rw_cofre_abierto: RW + 'cofre_gemas_abierto.png', rw_prisma: RW + 'gema_prisma.png', rw_estrella: RW + 'estrella_llena.png', rw_estrella_off: RW + 'estrella_apagada.png',
    x_estrella2: NUEVO + 'poder_estrella2x.png', x_rayo: NUEVO + 'poder_rayo.png', x_gato: NUEVO + 'poder_gato.png', x_orbe: NUEVO + 'orbe_misterioso.png',
    b_lava: NUEVO + 'bomba_lava.png', b_hielo: NUEVO + 'bomba_hielo.png', b_rayo: NUEVO + 'bomba_rayo.png', b_calavera: NUEVO + 'bomba_calavera.png',
    // efectos (hojas 3×2) y meteoro: assets/effects
    exp_fuego: FXD + 'explosion_fuego_a.png', exp_fuego2: FXD + 'explosion_fuego_b.png', exp_magia: FXD + 'explosion_magia_a.png', exp_hielo: FXD + 'explosion_hielo_a.png',
    crater: FXD + 'fx_crater_fuego.png', humo: FXD + 'fx_humo.png', anillos: FXD + 'fx_anillos_magia.png', anillosF: FXD + 'fx_anillos_fuego.png', haz: FXD + 'fx_haz.png',
    br_fuego: FXD + 'fx_brasas_fuego.png', br_hielo: FXD + 'fx_brasas_hielo.png', br_magia: FXD + 'fx_brasas_magia.png',
    m_cab: FXD + 'meteoro_cabeza.png', m_est: FXD + 'meteoro_estela.png',
    // decorado y primer plano: assets/environment
    d_costillas: PR + 'nature/bone_ribs_a.png', d_arbol: PR + 'nature/dead_tree_a.png', d_urnas: PR + 'objects/urns_c.png', d_runa: PR + 'structures/rune_stone_a.png',
    d_estandarte: PR + 'objects/banner_pole_d.png', d_cr_morado: PR + 'crystals/crystal_purple_a.png', d_cr_azul: PR + 'crystals/crystal_blue_d.png', d_cr_pico: PR + 'crystals/crystal_spire_c.png',
    d_antorcha: PR + 'structures/cave_torch_d.png', d_cueva: PR + 'structures/cave_blue_crystals_b.png', d_barril: PR + 'objects/barrel_c.png', d_farol_col: PR + 'lights/hanging_lantern_c.png',
    d_farol_pie: PR + 'lights/stone_lantern_a.png', d_brasero: PR + 'lights/fire_brazier_c.png', d_columnas: PR + 'structures/ruined_pillars_b.png', d_arco: PR + 'structures/ruined_arch_a.png',
    d_dragon: PR + 'structures/dragon_statue_d.png', f_rocas_b: PR + 'decor/rocks_low_e.png', f_rocas_p: PR + 'decor/rocks_flat_e.png', f_farolpeq: PR + 'lights/stone_lantern_small_e.png',
    f_nube1: SK + 'clouds/cloud_h02.png', f_nube2: SK + 'clouds/cloud_d01.png'
  };
  const PRECARGA = ['ui_mano_arriba', 'ui_mano_abajo', 'ui_cartel', 'ui_cartel_sel', 'ui_flecha', 'ui_huella', 'rw_orbe', 'rw_orbe_ok', 'rw_orbe_mal', 'rw_orbe_pista', 'rw_cofre', 'rw_cofre_abierto', 'rw_prisma', 'rw_estrella', 'rw_estrella_off', 'fx_petalos', 'fx_viento_rosa', 'fx_chispas', 'fx_circulo', 'g_rubi', 'g_cristal', 'g_esmeralda', 'g_amatista', 'g_topacio', 'g_arco', 'g_estrella', 'orbe', 'cofre', 'x_estrella2', 'x_rayo', 'x_gato', 'b_lava', 'b_hielo', 'b_rayo', 'b_calavera',
    'exp_fuego', 'exp_magia', 'crater', 'humo', 'anillos', 'm_cab', 'm_est'];
  // decorado detrás del primer carril (clave, alto en px) y primer plano bajo el último carril
  const DECOR = {
    dunas: [['d_costillas', 66], ['d_arbol', 96], ['d_urnas', 60], ['d_runa', 100], ['d_estandarte', 124]],
    mina: [['d_cr_morado', 88], ['d_cr_azul', 94], ['d_cr_pico', 100], ['d_antorcha', 92], ['d_barril', 56], ['d_cueva', 88]],
    cielo: [['d_farol_col', 96], ['d_farol_pie', 90], ['d_cr_azul', 72]],
    templo: [['d_brasero', 88], ['d_columnas', 118], ['d_arco', 128], ['d_dragon', 108], ['d_farol_pie', 104], ['d_estandarte', 128], ['d_runa', 104]]
  };
  const FG = {
    dunas: [['f_rocas_b', 42], ['f_rocas_p', 34], ['d_costillas', 44]], mina: [['d_cr_morado', 56], ['d_cr_azul', 58], ['f_rocas_b', 40], ['d_barril', 44]],
    cielo: [['f_nube1', 64], ['f_nube2', 56]], templo: [['d_urnas', 50], ['f_rocas_p', 36], ['f_farolpeq', 58]]
  };
  const GEMAS_AMB = { dunas: ['g_topacio', 'g_rubi'], mina: ['g_cristal', 'g_amatista'], cielo: ['g_estrella', 'g_cristal', 'g_amatista'], templo: ['g_rubi', 'g_topacio', 'g_esmeralda'] };
  const VALOR = { g_rubi: 25, g_topacio: 25, g_esmeralda: 30, g_cristal: 25, g_amatista: 30, g_estrella: 50, g_arco: 100 };
  const BOMBA = { dunas: 'b_lava', mina: 'b_hielo', cielo: 'b_rayo', templo: 'b_calavera' };
  const BRASAS = { mina: 'br_hielo', cielo: 'br_magia', templo: 'br_fuego' };
  const GEMAS_COFRE = 10, T_METEORO = 1.05, DUR_TURBO = 4, DUR_X2 = 10;
  const HEAD = { w: 560, h: 380, ax: 189, ay: 258, r: 114 }, TRAIL = { w: 1100, h: 352, ax: 1050, ay: 183 }, HEAD_DIR = Math.atan2(0.52, -0.85);   // igual que engine/poderes/meteorito.js
  const clampN = (v, a, b) => Math.max(a, Math.min(b, v));

  // ───────────────────────── funciones puras (se prueban con node) ─────────────────────────
  /** Tres números, uno por carril: el múltiplo de t (t×n) y dos cercanos que NO son múltiplos de t. rnd() → [0,1) */
  function opcionesReto(t, n, rnd) {
    rnd = rnd || Math.random; const m = t * n;
    const cand = [m - 1, m + 1, m + 2, m - 2, m + t - 1, m - t + 1, m + t + 1, m - t - 1].filter(v => v > 0 && v % t !== 0 && v !== m);
    const mez = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const x = a[i]; a[i] = a[j]; a[j] = x; } return a; };
    const dis = mez(Array.from(new Set(cand))).slice(0, 2);
    return mez([m, dis[0], dis[1]]);
  }
  /** «4, 8, 12…» — la cuenta de t en t, para la pista del reto */
  const cuenta = (t, k) => { const a = []; for (let i = 1; i <= (k || 3); i++) a.push(t * i); return a.join(', ') + '…'; };
  /** gemas necesarias para el próximo cofre */
  const cofreProgreso = g => g % GEMAS_COFRE;

  // ───────────────────────── fábrica ─────────────────────────
  function crear(api) {
    const { W, H, X_H, CARR, laneY, clamp, R, RI, pick } = api;
    const IM = {}, Ctor = root.Image;
    const img = k => { let m = IM[k]; if (!m) { const s = RUTAS[k]; if (!s || !Ctor) return null; m = IM[k] = new Ctor(); m.src = s; } return m.complete && m.naturalWidth ? m : null; };
    PRECARGA.forEach(img);
    const reducido = (() => { try { return !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } })();

    // base centrada en (x,y); alto en px. o: { ang, flip, alfa, modo, centro }
    function dib(cx, k, x, y, alto, o) {
      const m = img(k); if (!m) return false; o = o || {}; const w = m.naturalWidth * alto / m.naturalHeight;
      cx.save(); cx.translate(x, y); if (o.ang) cx.rotate(o.ang); if (o.flip) cx.scale(-1, 1); if (o.alfa != null) cx.globalAlpha = o.alfa; if (o.modo) cx.globalCompositeOperation = o.modo;
      cx.drawImage(m, -w / 2, o.centro ? -alto / 2 : -alto, w, alto); cx.restore(); return true;
    }
    // cuadro f de una hoja de animación 3×2; ancho en px; base centrada (o centro:true)
    function hoja(cx, k, f, x, y, ancho, o) {
      const m = img(k); if (!m) return false; o = o || {}; const cw = m.naturalWidth / 3, ch = m.naturalHeight / 2, alto = ancho * ch / cw; f = clamp(f | 0, 0, 5);
      cx.save(); cx.translate(x, y); if (o.flip) cx.scale(-1, 1); if (o.alfa != null) cx.globalAlpha = o.alfa; if (o.modo) cx.globalCompositeOperation = o.modo;
      cx.drawImage(m, (f % 3) * cw, Math.floor(f / 3) * ch, cw, ch, -ancho / 2, o.centro ? -alto / 2 : -alto, ancho, alto); cx.restore(); return true;
    }
    const nuevoEstado = S => ({ gemas: [], retos: [], fx: [], parts: [], vuelo: [], decor: [], gTot: 0, cofre: 0, cofreAnim: 0, retosOk: 0, retosMal: 0, errReto: 0, turbo: 0, x2: 0, lastPunt: (S && S.punt) || 0, pulso: 0, visto: {} });
    const una = (S, k, txt, t) => { if (!S.x.visto[k]) { S.x.visto[k] = 1; api.msg(txt, t || 2.6); } };

    // ───────────────────────── efectos ─────────────────────────
    /** efecto de UNA imagen (pétalos, destellos, remolino): crece un poco, sube y se desvanece. Se dibuja en pantalla en (sx,sy) */
    function imgFx(S, k, sx, sy, ancho, dur, o) { if (reducido && k !== 'fx_circulo') dur *= .6; S.x.fx.push(Object.assign({ img: k, sx, sy, ancho, dur: dur || 1, t: 0, delay: 0, subir: 34 }, o || {})); }
    const heroXY = S => ({ x: X_H, y: laneY(S.d, S.ly) - S.z - 56 });
    function celebrar(S, grande) {
      const h = heroXY(S), sak = api.hero === 'sakura';
      imgFx(S, sak ? 'fx_petalos' : 'fx_chispas', h.x - 6, h.y + 26, grande ? 175 : 130, grande ? 1.3 : 1.0, { subir: 40, a: sak ? .85 : .8 });
      if (grande && sak) imgFx(S, 'fx_viento_rosa', h.x, h.y + 30, 130, 1.2, { subir: 10, modo: 'lighter', a: .4 });
    }
    function explosion(S, wx, l, k, ancho, o) { S.x.fx.push(Object.assign({ k, wx, l, dy: 0, ancho, dur: .75, t: 0, delay: 0 }, o || {})); }
    function enPantalla(S, sx, sy, k, ancho, o) { S.x.fx.push(Object.assign({ k, sx, sy, ancho, dur: .75, t: 0, delay: 0 }, o || {})); }
    function lluvia(S, x, y, n, ks) {
      const L = S.x; ks = ks || ['g_rubi', 'g_cristal', 'g_esmeralda', 'g_topacio', 'g_amatista', 'g_arco'];
      for (let i = 0; i < n; i++) { const a = R(-2.7, -.45), v = R(180, 520); L.parts.push({ k: pick(ks), x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: R(1.1, 1.8), t0: 1.8, rot: R(0, 6), vr: R(-6, 6), w: R(22, 34) }); }
      if (L.parts.length > 90) L.parts.splice(0, L.parts.length - 90);
    }
    const boom = (f, d, vol) => { api.beep(f, d, 'sawtooth', vol || .07); setTimeout(() => api.beep(f * .55, d * 1.3, 'sine', .08), 60); };

    // ───────────────────────── gemas ─────────────────────────
    function arcoGemas(S, x, l, amb) {
      const ks = GEMAS_AMB[amb] || GEMAS_AMB.dunas, medio = Math.random() < .22 ? 'g_arco' : pick(ks);
      for (let k = 0; k < 5; k++) S.x.gemas.push({ x: x - 100 + k * 50, l, y: 36 + 50 * Math.sin(Math.PI * k / 4), k: k === 2 ? medio : ks[k % ks.length], ok: false, ph: R(0, 6) });
    }
    function recogerGema(S, g) {
      const L = S.x; g.ok = true; L.gTot++; L.cofre++; L.pulso = 1; const v = VALOR[g.k] || 25; S.punt += v;
      api.beep(1100 + Math.min(L.cofre, 10) * 70, .07, 'triangle', .05);
      api.chispas(X_H + 10, laneY(S.d, S.ly) - S.z - 56, 6, g.k === 'g_arco' ? ['#fff', '#ff9aff', '#9affff'] : ['#fff', '#ffe27a'], 150, .45);
      const hx = X_H, hy = laneY(S.d, S.ly) - S.z - 50; L.vuelo.push({ k: g.k, x: hx, y: hy, sx: hx, sy: hy, t: 0 });
      if (g.k === 'g_arco') { api.pop('+' + v, hx, hy - 40, '#ff9aff', 30); lluvia(S, hx, hy, 6); }
      if (L.cofre >= GEMAS_COFRE) abrirCofre(S);
    }
    function abrirCofre(S) {
      const L = S.x; L.cofre = 0; L.cofreAnim = 2; const hx = X_H, hy = laneY(S.d, S.ly) - 120;
      if (S.vidas < api.cfg.VIDAS) { S.vidas++; api.msg('¡COFRE DE GEMAS! +1 corazón', 2.4); api.pop('+1 ♥', hx, hy - 30, '#ff6f8f', 36); } else { S.punt += 200; api.msg('¡COFRE DE GEMAS! +200', 2.4); api.pop('+200', hx, hy - 30, '#ffe27a', 36); }
      celebrar(S, true); lluvia(S, hx, hy, 18); enPantalla(S, hx, hy + 60, 'anillos', 230, { modo: 'lighter', dur: .7, centro: true }); L.cofreGrande = { t0: S.t, x: hx, y: hy };
      api.sonidoOk(); setTimeout(() => api.beep(1320, .25, 'triangle', .06), 220);
    }

    // ───────────────────────── reto relámpago de múltiplos ─────────────────────────
    function nuevoReto(S, x0, largo, h) {
      if (S.x.retos.some(r => r.est === 'espera' && r.x > S.d)) return;                      // uno a la vez
      const q = api.pregunta(S.fallos), [t, n] = q.key.split('x').map(Number);
      const lane = (x, l) => !S.obs.some(o => o.l === l && Math.abs(o.x - x) < 125) && !S.x.gemas.some(g => g.l === l && !g.ok && Math.abs(g.x - x) < 110)
        && !S.pows.some(p => p.l === l && Math.abs(p.x - x) < 140) && !S.cofres.some(c => c.l === l && Math.abs(c.x - x) < 140) && !S.pads.some(p => p.l === l && Math.abs(p.x - x) < 200);
      for (let i = 0; i < 30; i++) {
        const x = Math.round(R(h.a + 40, Math.max(h.a + 60, h.b - 80)));
        if (![0, 1, 2].every(l => lane(x, l))) continue;
        const ops = opcionesReto(t, n);
        S.drops = S.drops.filter(d => Math.abs(d.x - x) > 80);                              // las gotas que estorban se quitan: el reto se ve limpio
        S.x.retos.push({ x, t, n, m: t * n, key: q.key, items: ops.map((v, l) => ({ l, v, ok: v % t === 0, est: 'vivo' })), est: 'espera', pick: false, ph: R(0, 6) });
        return;
      }
    }
    function elegirReto(S, r, it) {
      const L = S.x, hx = X_H, hy = laneY(S.d, S.ly) - S.z - 60;
      r.pick = true;
      if (it.ok) {
        r.est = 'ok'; L.retosOk++; L.errReto = 0; S.punt += 200; S.racha = Math.max(S.racha, 0); api.hecho(r.key, true); L.cofre += 3; L.pulso = 1; L.gTot += 1;
        api.msg('¡' + it.v + ' = ' + r.t + ' × ' + r.n + '! ¡Múltiplo de ' + r.t + '!', 2.4); api.pop('+200', hx, hy - 40, '#d9a8ff', 34); api.sonidoOk();
        lluvia(S, hx, hy, 14); enPantalla(S, hx, hy + 70, 'anillos', 220, { modo: 'lighter', dur: .65, centro: true }); r.items.forEach(o => { if (o !== it) o.est = 'humo'; });
        if (L.cofre >= GEMAS_COFRE) abrirCofre(S);
      } else {
        it.est = 'mal'; L.retosMal++; L.errReto++; r.errs = (r.errs || 0) + 1; api.hecho(r.key, false); S.fallos[r.key] = (S.fallos[r.key] || 0) + 1;
        api.msg(it.v + ' no está en la tabla del ' + r.t + ' · ' + cuenta(r.t, 4), 2.8); api.beep(220, .2, 'triangle'); S.shake = Math.max(S.shake, .12);
        enPantalla(S, hx + 40, hy + 60, 'humo', 120, { dur: .8 });
        if (r.items.every(o => o.est !== 'vivo')) r.est = 'fallo';
      }
    }
    const retoActivo = S => S.x.retos.find(r => r.est === 'espera' && r.x - S.d < 1150 && r.x - S.d > -40);

    // ───────────────────────── poderes nuevos ─────────────────────────
    function recoger(S, p, px, py) {
      const L = S.x, t = p.tipo; if (t.slice(0, 2) !== 'x_') return false;
      const hy = laneY(S.d, S.ly) - 60;
      if (t === 'x_estrella2') { L.x2 = DUR_X2; api.msg('¡ESTRELLA ×2! Puntos dobles ' + DUR_X2 + ' s', 2.2); api.pop('×2', px, py, '#ffe27a', 34); }
      else if (t === 'x_rayo') { L.turbo = DUR_TURBO; api.msg('¡RAYO TURBO! Rompes todo lo que toques', 2.4); api.pop('⚡', px, py, '#8fe9ff', 36); enPantalla(S, px, hy + 40, 'exp_magia', 190); boom(160, .22); }
      else if (t === 'x_gato') { const g = api.siguienteGate(); if (g) g.ayuda = true; api.msg('¡GATO DE LA SUERTE! Te señala la puerta correcta', 2.6); api.pop('🍀', px, py, '#8dffb0', 34); enPantalla(S, px, hy + 40, 'anillos', 200, { modo: 'lighter', centro: true, dur: .65 }); }
      else if (t === 'x_orbe') premioOrbe(S, px, py);
      api.chispas(px, hy, 16, ['#fff', '#ffe27a', '#d9a8ff'], 240, .8); return true;
    }
    function premioOrbe(S, px, py) {
      const L = S.x, opciones = ['gemas', 'x2', 'turbo'];
      if (S.vidas < api.cfg.VIDAS) opciones.push('corazon'); if (!S.escudo) opciones.push('escudo');
      const r = pick(opciones); enPantalla(S, px, py + 70, 'exp_magia', 210);
      if (r === 'gemas') { api.msg('¡ORBE! Lluvia de gemas', 2.2); L.gTot += 6; L.cofre += 6; S.punt += 150; lluvia(S, px, py, 20); if (L.cofre >= GEMAS_COFRE) abrirCofre(S); }
      else if (r === 'x2') { L.x2 = DUR_X2; api.msg('¡ORBE! Estrella ×2 · puntos dobles', 2.2); }
      else if (r === 'turbo') { L.turbo = DUR_TURBO; api.msg('¡ORBE! Rayo turbo', 2.2); }
      else if (r === 'corazon') { S.vidas++; api.msg('¡ORBE! +1 corazón', 2.2); api.pop('+1 ♥', px, py - 30, '#ff6f8f', 34); }
      else { S.escudo = true; api.msg('¡ORBE! Escudo mágico', 2.2); }
    }

    // ───────────────────────── obstáculos nuevos ─────────────────────────
    function chocar(S, ob) {
      if (ob.tipo === 'met' && ob.activo === false) return true;
      if (S.x.turbo > 0) { explosion(S, ob.x, ob.l, ob.tipo === 'bom' ? 'exp_fuego' : 'exp_magia', 150); S.punt += 40; api.pop('+40', X_H + 60, laneY(S.d, ob.l) - 90, '#8fe9ff', 26); boom(140, .2); ob.x = S.d - 5000; return true; }
      if (ob.tipo === 'bom') { explosion(S, ob.x, ob.l, S.amb === 'mina' ? 'exp_hielo' : 'exp_fuego', 190); S.shake = Math.max(S.shake, .3); boom(100, .3); ob.boom = true; }
      else if (ob.tipo === 'met') { enPantalla(S, X_H, laneY(S.d, ob.l) + 4, 'humo', 130, { dur: .8 }); }
      return false;
    }
    function actualizarMeteoro(S, ob, dt) {
      if (ob.go === undefined) { ob.go = false; ob.activo = false; ob.t = 0; }
      const dx = ob.x - S.d;
      if (!ob.go && dx < S.v * 1.4 + 90) { ob.go = true; ob.t = 0; api.beep(900, .5, 'sine', .035); una(S, 'met', '☄️ ¡Meteoro! Mira el aro rojo del suelo y cambia de carril', 3); }
      if (ob.go && !ob.impacto) { ob.t += dt; if (ob.t >= T_METEORO) { ob.impacto = true; ob.activo = true; ob.t = T_METEORO; ob.t2 = 0; explosion(S, ob.x, ob.l, 'exp_fuego', 230); S.shake = Math.max(S.shake, .22); boom(90, .35, .08); api.chispas(ob.x - (S.d - X_H), laneY(ob.x, ob.l) - 20, 14, ['#ffb347', '#ff7a3a', '#ffe27a'], 260, .8); } }
      else if (ob.impacto) ob.t2 += dt;
    }
    function dibObs(cx, S, ob, x, y) {
      if (ob.tipo === 'bom') {
        if (ob.boom) return true; const k = BOMBA[ob.amb || S.amb] || 'b_lava', p = 1 + .035 * Math.sin(S.t * 9 + ob.x), a = (ob.amb || S.amb) === 'cielo' ? Math.sin(S.t * 2 + ob.x) * 5 - 8 : 0;
        cx.save(); cx.globalAlpha = .3; cx.fillStyle = '#000'; cx.beginPath(); cx.ellipse(x, y + 5, 30, 7, 0, 0, 7); cx.fill(); cx.restore();
        return dib(cx, k, x, y + 6 + a, ob.alto * p);
      }
      if (ob.tipo !== 'met') return false;
      const dx = ob.x - S.d;
      if (!ob.impacto) {
        if (dx > 1100) return true;
        const fuerte = !!ob.go, pul = fuerte ? .55 + .35 * Math.sin(S.t * 16) : .22 + .1 * Math.sin(S.t * 5), r = fuerte ? 1 + .1 * Math.sin(S.t * 16) : 1;
        cx.save(); cx.translate(x, y + 4); cx.fillStyle = 'rgba(255,70,30,' + (pul * .35) + ')'; cx.beginPath(); cx.ellipse(0, 0, 52 * r, 17 * r, 0, 0, 7); cx.fill();
        cx.strokeStyle = 'rgba(255,150,60,' + (pul + .25) + ')'; cx.lineWidth = fuerte ? 4 : 2.5; if (cx.setLineDash) cx.setLineDash([9, 6]); cx.lineDashOffset = -S.t * 40; cx.beginPath(); cx.ellipse(0, 0, 52 * r, 17 * r, 0, 0, 7); cx.stroke(); cx.restore();
        if (fuerte) {                                                         // el meteoro entra en diagonal desde arriba a la derecha y cae exactamente sobre el aro
          const k = clampN(ob.t / T_METEORO, 0, 1), kk = Math.pow(k, 1.55), x0 = x + 430, y0 = -120, tx = x, ty = y - 20, mx = x0 + (tx - x0) * kk, my = y0 + (ty - y0) * kk, ang = Math.atan2(ty - y0, tx - x0);
          cx.save(); cx.translate(mx, my); cx.save(); cx.rotate(ang); cx.globalAlpha = .9; const m = img('m_est'); if (m) { const sc = 340 / TRAIL.w; cx.drawImage(m, -TRAIL.ax * sc, -TRAIL.ay * sc, TRAIL.w * sc, TRAIL.h * sc); } cx.restore();
          cx.rotate(ang - HEAD_DIR); const c = img('m_cab'); if (c) { const hs = 92 / (HEAD.r * 2); cx.drawImage(c, -HEAD.ax * hs, -HEAD.ay * hs, HEAD.w * hs, HEAD.h * hs); } cx.restore();
        }
        return true;
      }
      const t2 = ob.t2 || 0, f = t2 < .3 ? 0 : (Math.floor(S.t * 5) % 2), gl = .45 + .25 * Math.sin(S.t * 11 + ob.x);
      cx.save(); cx.globalCompositeOperation = 'lighter'; const gr = cx.createRadialGradient(x, y - 14, 4, x, y - 14, 70); gr.addColorStop(0, 'rgba(255,150,50,' + gl + ')'); gr.addColorStop(1, 'rgba(255,90,20,0)'); cx.fillStyle = gr; cx.fillRect(x - 80, y - 90, 160, 120); cx.restore();
      return hoja(cx, 'crater', f, x, y + 14, 150);
    }
    const tipos = (amb, r) => {
      const a = [];
      if (amb === 'dunas') { if (r >= 2) a.push('met'); if (r >= 3) a.push('bom'); }
      else if (amb === 'mina') { if (r >= 2) a.push('bom'); }
      else if (amb === 'cielo') { if (r >= 4) a.push('bom'); }
      else if (amb === 'templo') { if (r >= 6) a.push('met', 'bom'); }
      return a;
    };

    // ───────────────────────── generación (se llama desde generarExtras de surf.js) ─────────────────────────
    function generar(S, x0, largo, amb, h) {
      const L = S.x, r = S.rondaGen - 1, lst = DECOR[amb] || DECOR.dunas; let p;
      for (let k = 0; k < 4; k++) { const [id, alto] = pick(lst); L.decor.push({ k: id, x: x0 + RI(0, largo), alto: Math.round(alto * R(.9, 1.25) * 1.12), dy: amb === 'cielo' ? -RI(20, 110) : 0, flip: Math.random() < .5 }); }
      if (r >= 1 && Math.random() < (api.cfg.DENS > 1 ? .8 : .7)) nuevoReto(S, x0, largo, h);
      for (let k = 0; k < 3 && Math.random() < .85; k++) { p = h.lugar(); if (p && !L.retos.some(q => Math.abs(q.x - p.x) < 260 && q.x > x0)) { arcoGemas(S, p.x, p.l, amb); break; } }
      if (Math.random() < .38 && (p = h.lugar()) && !L.retos.some(q => Math.abs(q.x - p.x) < 160 && q.x > x0)) S.pows.push({ x: p.x, l: p.l, tipo: pick(r >= 2 ? ['x_estrella2', 'x_gato', 'x_orbe', 'x_rayo'] : ['x_estrella2', 'x_gato', 'x_orbe']) });
    }

    // ───────────────────────── actualización ─────────────────────────
    function actualizar(S, dt) {
      const L = S.x; if (!L) return; const lh = clamp(Math.round(S.ly), 0, 2);
      L.pulso = Math.max(0, L.pulso - dt * 3); L.cofreAnim = Math.max(0, L.cofreAnim - dt); L.turbo = Math.max(0, L.turbo - dt); L.x2 = Math.max(0, L.x2 - dt);
      // gemas (el imán también las atrae)
      L.gemas.forEach(g => {
        if (g.ok) return; const dx = g.x - S.d;
        if (S.iman > 0 && dx > -40 && dx < 320) { g.l = lh; g.x += (S.d - g.x) * Math.min(1, dt * 5); g.y += (S.z + 30 - g.y) * Math.min(1, dt * 5); }
        if (g.l === lh && Math.abs(g.x - S.d) < 38 && Math.abs(S.z - g.y) < 86) recogerGema(S, g);
      });
      // retos relámpago
      L.retos.forEach(r => {
        if (r.est !== 'espera') return; const dx = r.x - S.d; if (dx < 1100) una(S, 'reto', '⚡ ¡Reto relámpago! Atrapa la gema que es múltiplo de la tabla', 3.2);
        r.items.forEach(it => { if (it.est === 'vivo' && r.est === 'espera' && it.l === lh && Math.abs(dx) < 44 && S.z < 110) elegirReto(S, r, it); });
        if (r.est === 'espera' && dx < -70) { r.est = 'perdido'; if (!r.pick) { api.msg('¡Se escaparon las gemas! Era ' + r.m + ' (' + r.t + ' × ' + r.n + ')', 2.6); } }
      });
      // meteoros y bombas
      S.obs.forEach(ob => { if (ob.tipo === 'met') actualizarMeteoro(S, ob, dt); else if (ob.tipo === 'bom' && ob.x - S.d < 900) una(S, 'bom', '💣 ¡Bombas! Salta o cambia de carril: explotan al tocarlas', 2.8); });
      // ambiente: arena al viento en las dunas, polvo de cristal cayendo en la mina (partículas diminutas, nada de bloques)
      if (!reducido && S.fase === 'ruta') {
        if (S.amb === 'dunas' && Math.random() < dt * 12) S.fx.push({ x: W + 8, y: R(laneY(S.d, 0) - 40, H - 20), vx: -R(380, 760), vy: R(-14, 22), t: R(.9, 1.5), t0: 1.5, c: pick(['#f3c98b', '#ffe1ad', '#e9b676']), r: R(.9, 2) });
        if (S.amb === 'mina' && Math.random() < dt * 5) S.fx.push({ x: R(0, W), y: -6, vx: R(-14, 14), vy: R(34, 80), t: R(2, 3.4), t0: 3.4, c: pick(['#9fe8ff', '#cfa8ff', '#fff']), r: R(1.1, 2.2) });
      }
      // alfombra: estela suave de destellos detrás (el color depende del héroe)
      if (!reducido && api.veh && api.veh() === 'alfombra' && Math.random() < dt * 14) S.fx.push({ x: X_H - 52 + R(-6, 6), y: laneY(S.d, S.ly) - S.z - R(6, 34), vx: -R(60, 150), vy: R(-26, 10), t: R(.35, .7), t0: .7, c: pick(api.hero === 'sakura' ? ['#ff9ad6', '#d9a8ff', '#fff'] : ['#9fd8ff', '#ffe27a', '#fff']), r: R(1.2, 2.6) });
      // turbo: estela eléctrica
      if (L.turbo > 0 && Math.random() < dt * 40) S.fx.push({ x: X_H - 30 + R(-10, 10), y: laneY(S.d, S.ly) - S.z - R(10, 90), vx: -R(120, 320), vy: R(-60, 60), t: R(.25, .5), t0: .5, c: pick(['#8fe9ff', '#fff', '#5aa8ff']), r: R(1.5, 3.5) });
      // estrella ×2: lo ganado en este cuadro cuenta doble
      if (S.punt > L.lastPunt && L.x2 > 0) S.punt += S.punt - L.lastPunt;
      L.lastPunt = S.punt;
      const lej = x => x > S.d - 400;
      L.gemas = L.gemas.filter(g => lej(g.x)); L.decor = L.decor.filter(d => d.x > S.d - 500); L.retos = L.retos.filter(r => r.x > S.d - 500);
    }
    function fxUpdate(S, dt) {   // se llama en todos los estados (también en pausa de victoria / caída)
      const L = S.x; if (!L) return;
      L.fx.forEach(f => { if (f.delay > 0) { f.delay -= dt; return; } f.t += dt; }); L.fx = L.fx.filter(f => f.t < f.dur);
      L.parts.forEach(p => { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 1100 * dt; p.rot += p.vr * dt; }); L.parts = L.parts.filter(p => p.t > 0 && p.y < H + 60);
      L.vuelo.forEach(v => { v.t += dt * 1.8; const k = Math.min(1, v.t), e = k * k * (3 - 2 * k); v.x = v.sx + (W - 208 - v.sx) * e; v.y = v.sy + (140 - v.sy) * e - Math.sin(Math.PI * e) * 50; }); L.vuelo = L.vuelo.filter(v => v.t < 1);
    }
    const purgar = (S, lej) => { const L = S.x; if (!L) return; L.gemas = L.gemas.filter(g => lej(g.x)); L.retos = L.retos.filter(r => lej(r.x)); };
    const limpiar = S => { const L = S.x; if (!L) return; L.gemas = []; L.retos = []; L.decor = []; L.turbo = 0; L.x2 = 0; L.parts = []; L.vuelo = []; L.fx = []; L.lastPunt = S.punt; };

    // ───────────────────────── dibujo ─────────────────────────
    function dibDecor(cx, S, cam) {
      S.x.decor.forEach(d => { const x = d.x - cam; if (x < -120 || x > W + 120) return; dib(cx, d.k, x, laneY(d.x, 0) - CARR / 2 + 8 + (d.dy || 0), d.alto, { flip: d.flip, alfa: S.amb === 'cielo' ? .88 : null }); });
    }
    // primer plano bajo el último carril: pasa más rápido (parallax) y da profundidad
    function dibFg(cx, S, cam) {
      const lst = FG[S.amb] || FG.dunas, par = 1.35, paso = 230, c2 = cam * par;
      for (let i = Math.floor(c2 / paso) - 1; i * paso < c2 + W + paso; i++) {
        const h1 = hash(i, 11), h2 = hash(i + 7, 29); if (h1 < .38) continue;
        const [k, alto] = lst[Math.floor(h2 * lst.length) % lst.length], x = i * paso + h2 * 110 - c2, y0 = laneY(cam + x, 2) + CARR / 2, y = Math.min(H - 6, y0 + 56 + hash(i, 5) * 22);
        if (S.amb === 'cielo') dib(cx, k, x, y0 + 40 + hash(i, 3) * 40, alto * 1.7, { alfa: .5 + .15 * Math.sin(S.t + i) }); else dib(cx, k, x, y, alto * (.9 + h1 * .4), { alfa: .96, flip: h1 > .7 });
      }
    }
    const hash = (a, b) => { let n = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
    function dibLane(cx, S, l, cam) {
      const L = S.x;
      S.gates.forEach(g => {                                                              // rastro de huellas hacia la puerta correcta
        if (g.res || !g.ayuda || g.corr !== l) return; const dx0 = g.x - S.d; if (dx0 > 1000 || dx0 < 160) return;
        for (let i = 0; ; i++) { const wx = S.d + 150 + i * 85; if (wx > g.x - 95) break; const x = wx - cam, a = clampN(.25 + .75 * Math.max(0, Math.sin(S.t * 5 - i * .9)), 0, 1); dib(cx, 'ui_huella', x, laneY(wx, l) - 8 + (i % 2 ? 7 : -7), 26, { alfa: a * .9 }); }
      });
      L.gemas.forEach(g => {
        if (g.l !== l || g.ok) return; const x = g.x - cam, y = laneY(g.x, l) - g.y; if (x < -30 || x > W + 30) return;
        const bob = Math.sin(S.t * 4 + g.ph) * 3; cx.save(); cx.globalAlpha = .25; cx.fillStyle = '#000'; cx.beginPath(); cx.ellipse(x, laneY(g.x, l) + 3, 11, 4, 0, 0, 7); cx.fill(); cx.restore();
        if (g.k === 'g_arco' || g.k === 'g_estrella') { cx.save(); cx.globalCompositeOperation = 'lighter'; const gr = cx.createRadialGradient(x, y + bob, 2, x, y + bob, 30); gr.addColorStop(0, 'rgba(255,230,160,.5)'); gr.addColorStop(1, 'rgba(255,230,160,0)'); cx.fillStyle = gr; cx.fillRect(x - 32, y + bob - 32, 64, 64); cx.restore(); }
        dib(cx, g.k, x, y + 17 + bob, 36);
      });
      L.retos.forEach(r => {
        if (r.est === 'perdido') return; const dx = r.x - S.d, x = r.x - cam; if (x < -70 || x > W + 70) return;
        r.items.forEach(it => {
          if (it.l !== l || it.est === 'humo') return; const mal = it.est === 'mal'; if (mal && S.t - (it.tMal || (it.tMal = S.t)) > .9) return;
          const y = laneY(r.x, l) - 46, bob = mal ? 0 : Math.sin(S.t * 3.4 + r.ph + l) * 4;
          const pista = r.est === 'espera' && L.errReto >= api.cfg.PISTA_TRAS_ERRORES && it.ok;
          if (!mal) { cx.save(); cx.globalCompositeOperation = 'lighter'; const cc = pista ? '83,224,138' : '190,140,255', gr = cx.createRadialGradient(x, y + bob, 6, x, y + bob, 62); gr.addColorStop(0, 'rgba(' + cc + ',' + (.5 + .2 * Math.sin(S.t * 6 + l)) + ')'); gr.addColorStop(1, 'rgba(' + cc + ',0)'); cx.fillStyle = gr; cx.fillRect(x - 66, y + bob - 66, 132, 132); cx.restore(); }
          if (r.est === 'ok' && !it.ok) return;
          const k = mal ? 'rw_orbe_mal' : (r.est === 'ok' && it.ok) ? 'rw_orbe_ok' : pista ? 'rw_orbe_pista' : 'rw_orbe';
          if (!dib(cx, k, x, y + bob + 36, 74, { alfa: mal ? clampN(1 - (S.t - it.tMal) / .9, 0, 1) : (dx < 40 && r.est !== 'espera' ? .6 : 1) })) dib(cx, 'orbe', x, y + bob + 32, 64);
          if (!mal) { const txt = String(it.v); api.T(txt, x, y + bob + 13, txt.length > 2 ? 22 : 26, '#fff', 'center', 6); }
        });
      });
    }
    function dibFx(cx, S, cam) {
      const L = S.x;
      // brasas / chispas que flotan (según el mundo) — dos cuadros mezclados para que titilen suave
      const bk = BRASAS[S.amb], mb = bk && !reducido ? img(bk) : null;
      if (mb) { const ff = (S.t * 2.2) % 6, f0 = Math.floor(ff), a = ff - f0, w = 460, off = -((cam * .25) % w); for (let k = 0; k < 4; k++) { const bx = w / 2 + k * w + off; hoja(cx, bk, f0, bx, H + 10, w, { alfa: (1 - a) * .42, modo: 'lighter' }); hoja(cx, bk, (f0 + 1) % 6, bx, H + 10, w, { alfa: a * .42, modo: 'lighter' }); } }
      // explosiones, humo, aros, haz de luz
      L.fx.forEach(f => {
        if (f.delay > 0) return;
        if (f.img) { const q = f.t / f.dur, m = img(f.img); if (m) { const w = f.ancho * (.7 + .4 * Math.min(1, q * 2)), h = w * m.naturalHeight / m.naturalWidth; cx.save(); cx.globalAlpha = Math.min(1, q * 6) * Math.min(1, (1 - q) * 2.4) * (f.a == null ? .95 : f.a); if (f.modo) cx.globalCompositeOperation = f.modo; cx.drawImage(m, f.sx - w / 2, f.sy - f.subir * q - h * .62, w, h); cx.restore(); } return; }
        const kk = f.t / f.dur, fr = Math.min(5, Math.floor(kk * 6)), x = f.sx != null ? f.sx : f.wx - cam, y = f.sy != null ? f.sy : laneY(f.wx, f.l) + (f.dy || 0) + 8;
        hoja(cx, f.k, fr, x, y, f.ancho, { alfa: kk > .75 ? (1 - kk) * 4 : 1, modo: f.modo, centro: f.centro });
      });
      // cofre de gemas abierto que sube y se desvanece al reclamar el premio
      if (L.cofreGrande) { const k = (S.t - L.cofreGrande.t0) / 1.6; if (k >= 1) L.cofreGrande = null; else dib(cx, 'rw_cofre_abierto', L.cofreGrande.x, L.cofreGrande.y - 30 - k * 60, 84 + 14 * Math.sin(Math.min(1, k * 3) * 3.14), { alfa: k > .6 ? 1 - (k - .6) / .4 : 1 }); }
      // lluvia de gemas
      L.parts.forEach(p => dib(cx, p.k, p.x, p.y, p.w, { ang: p.rot, alfa: clampN(p.t * 2, 0, 1), centro: true }));
      // aura del turbo y de la estrella ×2 sobre el héroe
      const hx = X_H, hy = laneY(S.d, S.ly) - S.z - 56;
      { const luz = { dunas: '150,180,255', mina: '110,170,255', cielo: '255,170,220', templo: '255,180,90' }[S.amb] || '255,255,255', gl = cx.createRadialGradient(hx, hy, 8, hx, hy, 105);   // luz del mundo sobre el héroe
        cx.save(); cx.globalCompositeOperation = 'lighter'; gl.addColorStop(0, 'rgba(' + luz + ',.13)'); gl.addColorStop(1, 'rgba(' + luz + ',0)'); cx.fillStyle = gl; cx.fillRect(hx - 110, hy - 110, 220, 220); cx.restore(); }
      if (L.turbo > 0 || L.x2 > 0) { const m = img('fx_circulo'); if (m) { const gy = laneY(S.d, S.ly) + 2, w = 190, h = 62, a = (L.turbo > 0 ? Math.min(1, L.turbo) : Math.min(1, L.x2)) * (.55 + .2 * Math.sin(S.t * 5)); cx.save(); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = a; cx.translate(hx - 4, gy); cx.scale(1 + .03 * Math.sin(S.t * 3), 1); cx.drawImage(m, -w / 2, -h * .8, w, h); cx.restore(); } }
      if (L.turbo > 0) {
        const a = L.turbo < 1 ? L.turbo : 1; cx.save(); cx.globalCompositeOperation = 'lighter'; const gr = cx.createRadialGradient(hx, hy, 10, hx, hy, 105); gr.addColorStop(0, 'rgba(140,230,255,' + (.28 * a) + ')'); gr.addColorStop(.7, 'rgba(90,170,255,' + (.2 * a) + ')'); gr.addColorStop(1, 'rgba(90,170,255,0)'); cx.fillStyle = gr; cx.fillRect(hx - 110, hy - 110, 220, 220);
        cx.strokeStyle = 'rgba(200,245,255,' + (.8 * a) + ')'; cx.lineWidth = 2.4; cx.lineCap = 'round';
        for (let i = 0; i < 3; i++) { cx.beginPath(); let px = hx + R(-60, 60), py = hy - 70; cx.moveTo(px, py); for (let s = 0; s < 5; s++) { px += R(-14, 14); py += 28; cx.lineTo(px, py); } cx.stroke(); } cx.restore();
      }
      if (L.x2 > 0) { cx.save(); cx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const an = S.t * 2.2 + i * 1.57, sx = hx + Math.cos(an) * 66, sy = hy - 20 + Math.sin(an) * 30; cx.fillStyle = 'rgba(255,226,122,.85)'; cx.fillRect(sx - 2, sy - 2, 4, 4); cx.fillRect(sx - .7, sy - 6, 1.4, 12); cx.fillRect(sx - 6, sy - .7, 12, 1.4); } cx.restore(); }
    }
    function bordeTurbo(cx, S) {
      if (!(S.x.turbo > 0)) return; const a = (S.x.turbo < 1 ? S.x.turbo : 1) * (.18 + .1 * Math.sin(S.t * 14));
      cx.save(); cx.globalCompositeOperation = 'lighter'; const g = cx.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, W * .62); g.addColorStop(0, 'rgba(90,170,255,0)'); g.addColorStop(1, 'rgba(120,220,255,' + a * 2 + ')'); cx.fillStyle = g; cx.fillRect(0, 0, W, H); cx.restore();
    }
    /** icono de la interfaz (arte v2) centrado-abajo en (x,y), alto en px. Devuelve false si la imagen aún no cargó (surf.js usa entonces el texto de siempre) */
    function dibIco(cx, k, x, y, alto, alfa) { return dib(cx, k, x, y, alto, { alfa: alfa == null ? null : alfa }); }
    /** cartel de carril de madera (normal/elegido) con una gemita del color del carril a la izquierda; el número lo escribe surf.js */
    function dibCartel(cx, x, y, w, h, activo, col) {
      const m = img(activo ? 'ui_cartel_sel' : 'ui_cartel'); if (!m) return false;
      cx.drawImage(m, x, y, w, h); cx.save(); cx.fillStyle = col; cx.strokeStyle = 'rgba(20,10,40,.9)'; cx.lineWidth = 2; cx.beginPath(); cx.arc(x + 14, y + h / 2, 5.5, 0, 7); cx.fill(); cx.stroke(); cx.restore(); return true;
    }
    /** burbuja de Zorrito con una huella: aparece sobre él mientras hay una pista activa (sin texto) */
    function dibBurbuja(cx, S, x, y) {
      const bob = Math.sin(S.t * 4) * 3, a = .8 + .2 * Math.sin(S.t * 6);
      if (!dib(cx, 'ui_burbuja', x, y + bob, 46)) return false;
      dib(cx, 'ui_huella', x - 3, y + bob - 12, 17, { alfa: a }); return true;
    }
    /** tarjeta con la imagen del mundo al que se entra (se ve en el aviso de cambio de mundo); usa la imagen de fondo que el juego ya cargó */
    function dibMundo(cx, S, fondoId, x, y, w, h) {
      const m = api.arteImg && api.arteImg(fondoId); if (!m || !m.naturalWidth) return false;
      const r = Math.max(w / m.naturalWidth, h / m.naturalHeight), sw = w / r, sh = h / r;
      cx.save(); cx.beginPath(); if (cx.roundRect) cx.roundRect(x, y, w, h, 14); else cx.rect(x, y, w, h); cx.clip();
      cx.drawImage(m, (m.naturalWidth - sw) / 2, (m.naturalHeight - sh) / 2, sw, sh, x, y, w, h); cx.restore();
      cx.save(); cx.strokeStyle = '#ffe27a'; cx.lineWidth = 4; cx.beginPath(); if (cx.roundRect) cx.roundRect(x, y, w, h, 14); else cx.rect(x, y, w, h); cx.stroke(); cx.restore(); return true;
    }
    function dibPoder(cx, S, pw, x, y) {
      const k = pw.tipo; if (!RUTAS[k]) return false; const pul = 1 + .06 * Math.sin(S.t * 5 + pw.x);
      cx.save(); cx.globalCompositeOperation = 'lighter'; const gr = cx.createRadialGradient(x, y - 24, 4, x, y - 24, 40); gr.addColorStop(0, 'rgba(255,240,170,.5)'); gr.addColorStop(1, 'rgba(255,240,170,0)'); cx.fillStyle = gr; cx.fillRect(x - 42, y - 66, 84, 84); cx.restore();
      return dib(cx, k, x, y, 52 * pul);
    }
    function hudIconos(cx, S, ix, iy) {
      const L = S.x; if (!L) return ix;
      const ic = (k, t, max, col) => { dib(cx, k, ix + 17, iy, 34); if (t > 0) { cx.save(); cx.strokeStyle = col; cx.lineWidth = 3; cx.beginPath(); cx.arc(ix + 17, iy - 17, 19, -Math.PI / 2, -Math.PI / 2 + 6.283 * clampN(t / max, 0, 1)); cx.stroke(); cx.restore(); api.T(Math.ceil(t) + 's', ix + 17, iy + 14, 12, '#fff', 'center', 3); } ix += 44; };
      if (L.x2 > 0) ic('x_estrella2', L.x2, DUR_X2, '#ffe27a'); if (L.turbo > 0) ic('x_rayo', L.turbo, DUR_TURBO, '#8fe9ff');
      return ix;
    }
    function hud(cx, S) {
      const L = S.x; if (!L) return;
      bordeTurbo(cx, S);
      // contador de gemas y barra del cofre (derecha, bajo el nombre del mundo)
      const gx = W - 214, gy = 138, pul = 1 + L.pulso * .3;
      if (!dib(cx, 'rw_prisma', gx, gy + 26, 30 * pul)) dib(cx, 'g_rubi', gx, gy + 24, 26 * pul); api.T('×' + L.gTot, gx + 18, gy + 20, 20, '#fff', 'left', 4);
      const bx = W - 160, by = gy + 8, bw = 108, seg = bw / GEMAS_COFRE, lleno = L.cofre;
      api.caja(bx - 2, by - 2, bw + 4, 14, 7, 'rgba(10,6,30,.7)', lleno >= GEMAS_COFRE - 2 ? '#ffe27a' : '#9d7cff', 2);
      for (let i = 0; i < GEMAS_COFRE; i++) if (i < lleno) api.caja(bx + i * seg + 1, by, seg - 2, 10, 3, i >= GEMAS_COFRE - 2 ? '#ffe27a' : '#b08cff');
      if (!dib(cx, L.cofreAnim > 0 ? 'rw_cofre_abierto' : 'rw_cofre', W - 34, gy + 30, 36 + (L.cofreAnim > 0 ? 6 * Math.sin(S.t * 18) : 0))) dib(cx, 'cofre', W - 34, gy + 30, 32);
      // gemas que vuelan al contador
      L.vuelo.forEach(v => dib(cx, v.k, v.x, v.y + 12, 24 * (1 - .3 * Math.min(1, v.t)), { alfa: 1 }));
      // racha: estrellas del arte v2 (llenas = aciertos seguidos, hasta 5); la última rebota cuando sube
      const rc = clampN(S.racha || 0, 0, 5);
      if (rc !== L.rachaVista) { if (rc > (L.rachaVista || 0)) L.rachaT = S.t; L.rachaVista = rc; }
      if (rc > 0) for (let i = 0; i < 5; i++) { const sube = i === rc - 1 ? Math.max(0, 1 - (S.t - (L.rachaT || -9)) * 3) : 0; dib(cx, i < rc ? 'rw_estrella' : 'rw_estrella_off', 146 + i * 21, 108 - sube * 7, 19 + sube * 7, { alfa: i < rc ? 1 : .35 }); }
      // pastilla del reto relámpago
      const r = retoActivo(S);
      if (r) {
        const w = 440, h = 44, x = W / 2 - w / 2, y = 128, p = .5 + .5 * Math.sin(S.t * 6);
        cx.save(); api.caja(x, y, w, h, 14, 'rgba(26,10,56,.9)', 'rgba(' + (190 + 40 * p | 0) + ',140,255,1)', 3);
        dib(cx, 'orbe', x + 28, y + 38, 38); api.T('RETO RELÁMPAGO · ¡atrapa el múltiplo de ' + r.t + '!', x + 54, y + 20, 17, '#e9d0ff', 'left', 4);
        if (api.cfg.PISTA_TRAS_ERRORES < 99) api.T('Cuenta de ' + r.t + ' en ' + r.t + ': ' + cuenta(r.t, 4), x + 54, y + 38, 13, '#bfeaff', 'left', 3); cx.restore();
      }
    }

    // ───────────────────────── eventos del juego ─────────────────────────
    function acierto(S, gx, gy) { celebrar(S, S.racha >= 3); enPantalla(S, gx, gy + 76, 'anillos', 210, { modo: 'lighter', centro: true, dur: .65 }); if (S.racha >= 3) lluvia(S, gx, gy, 5 + Math.min(S.racha, 8)); }
    function error(S, gx, gy) { enPantalla(S, gx, gy + 76, 'humo', 150, { dur: .85 }); }
    function checkpoint(S, wx) { explosion(S, wx, 1, 'haz', 130, { dur: 1.1, modo: 'lighter', dy: 6 }); lluvia(S, wx - (S.d - X_H), laneY(wx, 1) - 80, 10); }
    function jefeGolpe(S) { const j = S.jefe; if (!j) return; const px = j.px || W - 150, py = j.py || 250; enPantalla(S, px, py + 60, 'exp_magia', 250); enPantalla(S, px + RI(-50, 50), py - 20, 'exp_fuego', 170, { delay: .12 }); boom(120, .3); lluvia(S, px, py, 6); }
    function jefeAtaque(S, lanes) { lanes.forEach(l => explosion(S, S.d + 30, l, 'exp_fuego', 200)); }
    function jefeFin(S) {
      const j = S.jefe, px = (j && j.px) || W - 150, py = (j && j.py) || 250;
      celebrar(S, true); for (let i = 0; i < 7; i++) enPantalla(S, px + RI(-95, 95), py + RI(-30, 100), pick(['exp_fuego', 'exp_magia', 'exp_fuego2']), RI(190, 280), { delay: i * .26 });
      enPantalla(S, px, py + 130, 'haz', 260, { delay: .5, dur: 1.4, modo: 'lighter' }); setTimeout(() => lluvia(S, W / 2, 150, 26), 700); lluvia(S, px, py, 14);
    }
    const resumen = S => (S && S.x ? { gemas: S.x.gTot, retosOk: S.x.retosOk, retosMal: S.x.retosMal } : { gemas: 0, retosOk: 0, retosMal: 0 });

    return { nuevo: S => { S.x = nuevoEstado(S); }, limpiar, purgar, tipos, generar, actualizar, fxUpdate, chocar, recoger, dibObs, dibIco, dibCartel, dibBurbuja, dibMundo, dibPoder, dibDecor, dibFg, dibLane, dibFx, hudIconos, hud, acierto, error, checkpoint, jefeGolpe, jefeAtaque, jefeFin, resumen, turbo: S => !!(S.x && S.x.turbo > 0), _img: img };
  }

  return { crear, opcionesReto, cuenta, cofreProgreso, RUTAS, DECOR, FG, GEMAS_COFRE, T_METEORO };
});
