/* Retos de ingenio del Nivel 1 (v3): puente de bambú, estanque de piedras, santuario de espejos, balanza del dojo, linternas, sombras del guardián, sendero de múltiplos, jardín de lotos
 * y los 4 nuevos: camino de las losas (Sakura camina en Z), taller de sellos (secuencias), pozo de los frascos y candado del sensei.
 * Los DATOS los genera gen-nivel.js (elementos 'reto' + muros 'reja' y el tramo 'puenteSeg'); la lógica pura está en retos-logica.js;
 * las ventanas de pensar (puente, estanque, espejos, balanza, sendero, lotos) están en retos-paneles.js. Este archivo simula lo que pasa EN el mundo
 * (linternas que se golpean, guardián que mira, puente que se arma, rejas que se abren) y lo dibuja con las hojas de assets/nivel1/retos/.
 * Se engancha a elementos.js con N1ret.paso / alReaparecer / interactuar / dibujar / luces, igual que N1puz. */
(function () {
  'use strict';
  const core = window.N1core, { W, H, G, clamp, rect, cruza } = core;
  const S = () => core.S();
  const cx = () => core.cx;
  const R = window.RetosLogica;
  const P = {};
  window.N1ret = P;

  // ---------- arte (se carga en segundo plano: si falta algo, ese elemento no se dibuja y el reto sigue funcionando) ----------
  const A = 'assets/nivel1/retos/';
  const NOM = ['bambu_a', 'bambu_b', 'bambu_c', 'bambu_d', 'soga', 'poste', 'tabla', 'puente_ok',
    'lamp_rojo_off', 'lamp_azul_off', 'lamp_verde_off', 'lamp_dorado_off', 'lamp_rojo_on', 'lamp_azul_on', 'lamp_verde_on', 'lamp_dorado_on',
    'roca', 'roca_musgo', 'estanque_vacio', 'estanque_lleno', 'losa', 'loto', 'pilar_runas', 'farol_piedra',
    'espejo_a', 'espejo_b', 'cristal_off', 'cristal_on', 'emisor', 'rayo_h', 'pilar_bloq', 'base_giro',
    'bal_brazo', 'bal_plato_i', 'bal_plato_d', 'pesa_1', 'pesa_2', 'pesa_5', 'pesa_10', 'bal_soporte'];
  // arte reutilizado de otros niveles: burbujas elementales del Nivel 8, objetos del Nivel 1 y los cuadros de Sakura en perspectiva (los del Nivel 6)
  const SIMB = ['fuego', 'agua', 'bambu', 'shuriken', 'cerezo', 'bomba', 'arcoiris', 'farolillo'];
  const EXTRA = { pedestal_off: 'assets/nivel1/puzzles/pedestal_off.png', pedestal_on: 'assets/nivel1/puzzles/pedestal_on.png', caja_piedra: 'assets/nivel1/puzzles/caja_piedra.png',
    frasco_luz: 'assets/nivel1/objetos_extra/frasco_luz.png', llave_dorada: 'assets/nivel1/objetos_extra/llave_dorada.png', maestro_sensei: 'assets/nivel1/objetos_extra/maestro_sensei.png', cartel_flecha: 'assets/nivel1/decorado_extra/cartel_flecha.png', losa_runas: 'assets/nivel1/terreno_extra/losa_runas.png' };
  // festejo al resolver (efectos de «desaparición» y de retroalimentación del Nivel 7), gemas del Nivel 7 y estrellas/insignias de la interfaz común
  Object.assign(EXTRA, { fx_columna: 'assets/nivel7/efectos_desaparicion/vanish_a_columna_luz.png', fx_estallido: 'assets/nivel7/efectos_desaparicion/vanish_b_estallido_radial.png',
    fx_petalos: 'assets/nivel7/feedback/petalos.png', fx_onda: 'assets/nivel7/efectos_desaparicion/vanish_b_anillo_gemas.png', fx_lluvia: 'assets/nivel7/feedback/fuegos_artificiales.png',
    tres_estrellas: 'assets/ui/habilidades/tres_estrellas.webp', insignia_1: 'assets/ui/habilidades/insignia_i.webp', insignia_2: 'assets/ui/habilidades/insignia_ii.webp', insignia_3: 'assets/ui/habilidades/insignia_iii.webp', aura: 'assets/ui/habilidades/aura_maestria.webp' });
  const GEMAS = ['amarilla_sol', 'ambar_rayo', 'azul_ola', 'morada_luna', 'perla_copo', 'roja_llama', 'rosa_flor', 'verde_hoja'];
  GEMAS.forEach((g, i) => { EXTRA['gema_' + i] = 'assets/nivel7/gemas2/gema_' + g + '.png'; });
  SIMB.forEach(n => { EXTRA['bur_' + n] = 'assets/nivel8/burbujas/elementales/burbuja_' + n + '.png'; });
  const SAKURA_Z = ['vista_frente', 'vista_espalda', 'vista_lado_der', 'vista_lado_izq', 'vista_tres_cuartos_der_frente', 'vista_tres_cuartos_izq_frente', 'vista_tres_cuartos_der_espalda', 'vista_tres_cuartos_izq_espalda',
    'espalda_correr_a', 'espalda_correr_b', 'frente_correr_a', 'frente_correr_b', 'run_lado_01', 'run_lado_02', 'run_lado_03', 'run_lado_04', 'run_lado_05', 'run_lado_06', 'run_lado_07', 'run_lado_08'];
  const im = {}; let cargando = false, cargandoSakura = false;
  function cargarSakuraZ() {   // los 20 cuadros de Sumire en 8 direcciones; sus anclas (pies) salen del manifest de assets/characters/sakura_persp
    if (cargandoSakura) return; const PM = window.SAKURA_PERSP_MANIFEST;
    if (!PM) { if (typeof document === 'undefined') return; cargandoSakura = true; const sc = document.createElement('script'); sc.src = 'assets/characters/sakura_persp/manifest.js'; sc.onload = () => { cargandoSakura = false; if (window.SAKURA_PERSP_MANIFEST) cargarSakuraZ(); }; sc.onerror = () => console.warn('[retos] falta el manifest de Sakura'); document.head.appendChild(sc); return; }
    cargandoSakura = true; const ix = {}; Object.keys(PM.views).forEach(v => { ix[PM.views[v].file.replace('.png', '')] = PM.views[v]; });
    Object.keys(PM.animations).forEach(a => PM.animations[a].frames.forEach(f => { ix[f.file.replace('.png', '')] = f; }));
    SAKURA_Z.forEach(n => { const d = ix[n]; if (!d) return; const i = /** @type {any} */ (new Image()); i.onload = () => { i.ax = d.ax * i.width / d.w; i.ay = d.ay * i.height / d.h; im['sk_' + n] = i; }; i.onerror = () => console.warn('[retos] falta Sakura', n); i.src = PM.base + n + '.webp'; });
  }
  function cargar() {
    if (cargando) return; cargando = true;
    NOM.forEach(n => { const i = new Image(); i.onload = () => { im[n] = i; }; i.onerror = () => console.warn('[retos] falta', n); i.src = A + n + '.png'; });
    Object.keys(EXTRA).forEach(n => { const i = new Image(); i.onload = () => { im[n] = i; }; i.onerror = () => console.warn('[retos] falta', n); i.src = EXTRA[n]; });
    cargarSakuraZ();
  }
  P.imagenes = im; P.cargar = cargar;
  cargar();   // precarga inmediata: así todo está listo cuando el jugador llega al reto

  const COLS = ['rojo', 'azul', 'verde', 'dorado'], COLH = { rojo: '#ff5a3c', azul: '#4aa8ff', verde: '#5be07a', dorado: '#ffd23c' };
  const ease = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
  const sfx = (n, a) => { try { if (window.N1sfx && window.N1sfx[n]) window.N1sfx[n](a); } catch (e) { /* un sonido que falla no rompe el juego */ } };
  const TITULO = { puente: '¡PUENTE LISTO! El bambú aguanta', estanque: '¡ESTANQUES RELLENOS! Se abre la reja', espejos: '¡LA LUZ LLEGÓ A TODOS LOS CRISTALES! Se abre la reja',
    balanza: '¡BALANZA EN EQUILIBRIO! Se abre la reja', losasz: '¡CAMINO COMPLETO! Se abre la reja', secuencias: '¡SELLOS COMPLETOS! Se abre la reja', trasvase: '¡MEDIDA EXACTA! Se abre la reja', candado: '¡CANDADO ABIERTO! Se abre la reja', sendero: '¡CAMINO DESPEJADO! Se abre la reja', lotos: '¡EL JARDÍN FLORECIÓ! Se abre la reja', linternas: '¡LAS LINTERNAS TE OBEDECEN! Se abre la reja', sigilo: '¡PASASTE SIN QUE TE VIERAN! Se abre la reja' };

  // ---------- utilidades ----------
  // OJO: el cronómetro de cada reto es r.tm. Nunca usar r.t: es el TIPO del elemento ('reto') y pisarlo lo saca del nivel.
  const retos = () => { const N = S().N; if (!N._r) N._r = N.elem.filter(e => e.t === 'reto'); return N._r; };
  const platPuente = r => S().N.plat.find(p => p.tipo === 'puenteSeg' && p.id === r.id);
  function golpe(caja) {   // tajo o shuriken sobre una caja: igual que los pilares de colores
    const s = S(); let g = !!(s.tajo && cruza(s.tajo, caja));
    s.shur.forEach(q => { if (!q.golpe && !q.obj && cruza(rect(q.x - 16, q.y - 16, 32, 32), caja)) { g = true; q.golpe = true; q.t = 0; } });
    return g;
  }
  function recompensa(r, x) {
    const s = S(); x = x === undefined ? r.x : x;
    s.aviso = { t: 3.6, s: TITULO[r.tipo] }; s.shake = Math.max(s.shake || 0, .25); core.chispas(x, G - 140, 28, '#ffe27a'); sfx('victoria');
    for (let i = 0; i < 5; i++) s.items.push({ x: x - 100 + i * 50, y: G - 70, tipo: 'pergamino', tomado: false });
    s.retosResueltos = (s.retosResueltos || 0) + 1; festejar(r, x);
  }
  // ---------- festejo al resolver: luz, pétalos, gemas y estrellas (solo adorno: no cambia nada del juego) ----------
  function festejar(r, x) {
    const s = S(); if (!s.festejos) s.festejos = [];
    const est = r.estrellas || 1, n = 4 + est * 2, gemas = [];
    for (let i = 0; i < n; i++) gemas.push({ vx: (i - (n - 1) / 2) * 58 + ((i * 37) % 23 - 11), vy: -340 - (i * 53) % 160, g: (i * 3 + ((r.x | 0) % 8 + 8)) % GEMAS.length, rot: (i % 2 ? 1 : -1) * (2 + i % 3), w: 34 + (i * 7) % 14 });
    s.festejos.push({ tipo: 'reto', t: 0, dur: 3.8, x, y: G - 130, est, gemas });
  }
  const estrella = (c, x, y, R0, lleno) => {
    c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? R0 * .45 : R0; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath();
    if (lleno) { const g = c.createLinearGradient(x, y - R0, x, y + R0); g.addColorStop(0, '#fff3a8'); g.addColorStop(1, '#ffb524'); c.fillStyle = g; c.fill(); c.lineWidth = 3; c.strokeStyle = '#9a5a00'; c.stroke(); }
    else { c.fillStyle = 'rgba(40,30,70,.55)'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = 'rgba(255,255,255,.35)'; c.stroke(); }
  };
  function dibujarFestejos(s) {
    if (!s.festejos || !s.festejos.length) return; const c = cx();
    s.festejos.forEach(f => {
      const t = f.t, k = t / f.dur, X = f.x - s.cam; if (X < -500 || X > W + 500) return;
      if (f.tipo === 'rango') {   // insignia grande sobre el aura de maestría
        const a = Math.min(1, t / .5) * Math.min(1, (f.dur - t) / .6), pop = 1 + .25 * Math.max(0, 1 - t * 3) + .03 * Math.sin(t * 4);
        c.save(); c.globalAlpha = a * .9; dib('aura', X, f.y + 150 * pop, 330 * pop); c.globalAlpha = a; dib('insignia_' + f.rango, X, f.y + 112 * pop, 190 * pop);
        c.font = 'bold 26px Lilita One,Inter,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 6; c.strokeStyle = '#2a1450'; c.fillStyle = '#ffe27a'; const tx = R.RANGO_NOMBRE[f.rango]; c.strokeText(tx, X, f.y + 150); c.fillText(tx, X, f.y + 150); c.restore(); return;
      }
      // columna de luz sobre la reja + estallido + onda de color en el suelo
      if (t < 1.6) { const a = 1 - t / 1.6; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a * .35; dib('fx_columna', X, G + 12, 230, { a: a * .35 }); c.restore(); }
      if (t < 1.1) { const e = 1 - Math.pow(1 - t / 1.1, 3), w = 120 + 560 * e; c.save(); c.globalCompositeOperation = 'lighter'; dib('fx_estallido', X, f.y + w * .42, w, { a: (1 - t / 1.1) * .3 }); c.restore(); }
      if (t < 1.5) { const e = 1 - Math.pow(1 - t / 1.5, 3), w = 220 + 760 * e; c.save(); c.translate(X, G + 8); c.scale(1, .3); dib('fx_onda', 0, w * .45, w, { a: .4 * (1 - t / 1.5) }); c.restore(); }
      // pétalos (2★ y 3★) y fuegos artificiales (3★)
      if (f.est >= 2 && t < 3) dib('fx_petalos', X + Math.sin(t * 2) * 30, f.y - 40 - t * 40 + 190, 330, { a: Math.max(0, 1 - t / 3) * .9 });
      if (f.est === 3 && t < 2.6) dib('fx_lluvia', X, f.y - 230 + t * 150 + 190, 300, { a: Math.max(0, 1 - t / 2.6) * .95 });
      // gemas que saltan y caen
      f.gemas.forEach(g => { const gy = f.y + g.vy * t + 560 * t * t, gx = X + g.vx * t * .7; if (gy > G + 20) return; dib('gema_' + g.g, gx, gy + g.w / 2, g.w, { rot: g.rot * t, a: Math.min(1, (1 - k) * 3) }); });
      // estrellas ganadas (3★ usa la imagen «tres estrellas» de la interfaz)
      if (t > .4) {
        const a = Math.min(1, (t - .4) / .3) * Math.min(1, (f.dur - t) / .6);
        if (f.est === 3) { const pop = 1 + .2 * Math.max(0, 1 - (t - .4) * 3); c.save(); c.globalAlpha = a; dib('tres_estrellas', X, f.y - 70 + 90 * pop, 190 * pop); c.font = 'bold 24px Lilita One,Inter,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 6; c.strokeStyle = '#2a1450'; c.fillStyle = '#ffe27a'; c.strokeText('¡PERFECTO!', X, f.y - 100); c.fillText('¡PERFECTO!', X, f.y - 100); c.restore(); }
        else for (let i = 0; i < 3; i++) { const ti = t - .4 - i * .22; if (ti < 0) continue; const pop = ti < .3 ? 1 + .5 * Math.sin(ti / .3 * Math.PI) : 1; c.save(); c.globalAlpha = a; estrella(c, X + (i - 1) * 56, f.y - 40 - (i === 1 ? 10 : 0), 26 * pop, i < f.est); c.restore(); }
      }
    });
  }
  /** Marca el reto como resuelto, abre su reja y da el premio. Lo llaman los paneles y las simulaciones. */
  // cartel en pantalla: estrellas del reto y, al encadenar, la racha con Sumire. No tapa los toques y se va solo.
  function premio(estrellas, racha) {
    if (typeof document === 'undefined' || !document.body || !document.head || !document.createElement) return;
    if (!document.getElementById('n1PremioCss')) {
      const c = document.createElement('style'); c.id = 'n1PremioCss';
      c.textContent = '#n1Premio{position:fixed;left:50%;top:12%;transform:translateX(-50%);z-index:100000;pointer-events:none;display:flex;align-items:center;gap:12px;padding:8px 20px;border:3px solid #ffd34d;border-radius:20px;background:rgba(35,10,60,.94);box-shadow:0 0 26px rgba(255,80,170,.6);font-family:Lilita One,Inter,sans-serif;color:#fff;white-space:nowrap;animation:n1Pop .45s cubic-bezier(.2,1.6,.4,1),n1Fuera .4s 2.6s forwards}'
        + '#n1Premio img{height:clamp(70px,20vh,120px)}#n1Premio .e{font-size:clamp(34px,9vh,56px);line-height:1;color:#ffd34d}#n1Premio .e i{font-style:normal;color:#5b4a7a}#n1Premio .r{font-size:clamp(18px,4.6vh,26px);color:#ff9ed0;text-align:center}'
        + '@keyframes n1Pop{from{opacity:0;transform:translateX(-50%) scale(.4)}}@keyframes n1Fuera{to{opacity:0;transform:translate(-50%,-16px)}}@media (prefers-reduced-motion:reduce){#n1Premio{animation:none}}';
      document.head.appendChild(c);
    }
    const viejo = document.getElementById('n1Premio'); if (viejo) viejo.remove();
    const d = document.createElement('div'); d.id = 'n1Premio'; d.setAttribute('role', 'status');
    const n = Math.max(1, Math.min(3, estrellas || 1));
    d.innerHTML = (racha >= 2 ? '<img alt="" src="assets/intro-2026/sakura/sakura_victoria.webp">' : '')
      + '<div><div class="e" aria-label="' + n + ' de 3 estrellas">' + '<img class="njp" src="assets/ui/premios/estrella.webp" alt="★">'.repeat(n) + '<i>' + '<img class="njp njp-no" src="assets/ui/premios/estrella_plata.webp" alt="☆">'.repeat(3 - n) + '</i></div>'
      + (racha >= 2 ? '<div class="r">🔥 ¡Racha x' + racha + '!</div>' : '') + '</div>';
    document.body.appendChild(d); setTimeout(() => d.remove(), 3100);
  }
  function resolver(r, x) {
    if (r.resuelto) return; r.resuelto = true; r.t0 = S().t; r.seg = Math.max(0, Math.round(S().t - (r.tIni === undefined ? S().t : r.tIni)));
    S().N.muros.forEach(m => { if (m.tipo === 'reja' && m.id === r.id) m.abierta = true; });
    r.estrellas = R.estrellasReto(r);
    recompensa(r, x);
    // racha: retos seguidos sin ningún error (pedir pista quita estrella pero no corta la racha)
    const st0 = S(), fallos = (r.errores || 0) + (r.err || 0) + (r.vistos || 0);
    st0.rachaRetos = fallos === 0 ? (st0.rachaRetos || 0) + 1 : 0;
    try { premio(r.estrellas, st0.rachaRetos); } catch (e) { /* solo adorno */ }
    const todos = retos(); if (todos.length && todos.every(q => q.resuelto) && !S().maestroIngenio) maestro(x === undefined ? r.x : x);
  }
  /** Todos los retos resueltos: título y un corazón extra (+1 ♥ máx.), una sola vez por partida. */
  function maestro(x) {
    const s = S(); s.maestroIngenio = true; const rg = R.rangoEstrellas(estrellasTotal(), retos().length); s.aviso = { t: 5, s: '🧩 ¡MAESTRO DEL INGENIO! Resolviste los ' + retos().length + ' retos' + (rg ? ' · ' + R.RANGO_NOMBRE[rg] : '') };
    if (rg) { s.festejos = s.festejos || []; s.festejos.push({ tipo: 'rango', t: 0, dur: 5, x: x + 20, y: G - 330, rango: rg }); } core.chispas(x, G - 160, 40, '#ffd23c'); core.texto(x, G - 230, '¡MAESTRO DEL INGENIO!', '#ffe27a');
    s.items.push({ x: x + 150, y: G - 90, tipo: 'corazon', tomado: false });
  }
  const estrellasTotal = () => retos().reduce((a, r) => a + (r.resuelto ? (r.estrellas || 1) : 0), 0);
  P.resolver = resolver;
  const consola = ['puente', 'estanque', 'espejos', 'balanza', 'losasz', 'secuencias', 'trasvase', 'candado', 'sendero', 'lotos'];
  const cercano = () => { const h = S().h; return retos().find(r => consola.indexOf(r.tipo) >= 0 && !r.resuelto && !(r.tipo === 'puente' && r.armando) && Math.abs(r.x - h.x) < 200); };

  // ---------- simulación ----------
  P.paso = function (dt) {
    const s = S(), h = s.h; cargar();
    retos().forEach(r => {
      if (r.tipo !== 'sigilo' && Math.abs(r.x - h.x) > 2600) return;
      if (r.tipo === 'puente') pasoPuente(r, dt);
      else if (r.tipo === 'linternas') pasoLinternas(r, dt);
      else if (r.tipo === 'sigilo') pasoSigilo(r, dt);
    });
    s.retoCerca = P.activo() ? null : cercano() || null;
    if (s.festejos) { s.festejos.forEach(f => { f.t += dt; }); s.festejos = s.festejos.filter(f => f.t < f.dur); }
  };

  // puente: el panel llama a P.armar(r, sel); aquí se extiende el tramo mientras se anima
  P.armar = function (r, sel) { if (r.armando || r.resuelto) return; r.sel = sel.slice(); r.armando = true; r.k = 0; r.paso = 0; sfx('paso'); };
  function pasoPuente(r, dt) {
    if (!r.armando) return;
    const p = platPuente(r); r.k = Math.min(1, (r.k || 0) + dt / 1.6); if (p) p.w = p.len * ease(r.k);
    const n = Math.floor(r.k * r.sel.length + .0001); if (n > r.paso && r.k < 1) { r.paso = n; sfx('paso'); core.chispas(r.gx + r.g * r.k, G - 20, 6, '#9be56a'); S().shake = Math.max(S().shake || 0, .05); }
    if (r.k >= 1 && !r.resuelto) { if (p) p.w = p.len; resolver(r, r.gx + r.g / 2); }
  }

  // linternas: memoria de orden. Fases: espera → mostrar → turno → (pausa|error) → mostrar … → resuelto
  function pasoLinternas(r, dt) {
    const s = S(), h = s.h;
    if (r.fase === undefined) { r.fase = 'espera'; r.ronda = 0; r.tm = 0; r.prog = 0; r.err = 0; r.enc = [0, 0, 0, 0]; r.cd = [0, 0, 0, 0]; }
    for (let i = 0; i < 4; i++) { r.enc[i] = Math.max(0, r.enc[i] - dt); r.cd[i] = Math.max(0, r.cd[i] - dt); }
    if (r.resuelto) { r.fase = 'fin'; return; }
    const largo = r.rondas[r.ronda], paso = r.err >= 2 ? 1.2 : .9;   // si falla dos veces, la secuencia se muestra más despacio
    const mostrar = (t0) => { if (r.tIni === undefined) r.tIni = s.t; r.fase = 'mostrar'; r.tm = t0; r.ultI = -1; s.aviso = { t: 2.4, s: 'OBSERVA: ' + r.rondas[r.ronda] + ' luces' }; };
    if (r.fase === 'espera') { if (h.x > r.xs[0] - 700 && h.x < r.xs[3] + 400 && h.suelo) mostrar(-.9); return; }
    if (r.fase === 'mostrar') {
      if (Math.abs(h.x - r.x) > 1500) { r.fase = 'espera'; return; }
      r.tm += dt; if (r.tm < 0) return;
      const i = Math.floor(r.tm / paso), dentro = (r.tm % paso) < paso * .62;
      if (i < largo) { if (dentro && r.ultI !== i) { r.ultI = i; const l = r.seq[i]; r.enc[l] = paso * .62; sfx('nota', l); } }
      else { r.fase = 'turno'; r.prog = 0; r.tm = 0; s.aviso = { t: 2.2, s: 'TU TURNO: golpea las linternas en el mismo orden' }; }
      return;
    }
    if (r.fase === 'pausa' || r.fase === 'error') { r.tm += dt; if (r.tm > (r.fase === 'pausa' ? 1.6 : 1.3)) mostrar(-.6); return; }
    if (r.fase === 'turno') {
      let mejor = -1, d0 = 1e9;
      for (let i = 0; i < 4; i++) {
        if (r.cd[i] > 0) continue; const caja = rect(r.xs[i] - 46, G - 285, 92, 190); if (!golpe(caja)) continue;
        const dd = s.tajo ? Math.abs(r.xs[i] - (s.tajo.x + s.tajo.w / 2)) : 0; if (dd < d0) { d0 = dd; mejor = i; }
      }
      if (mejor < 0) return;
      const i = mejor; r.cd.fill(.3); r.enc[i] = .55; sfx('nota', i);
      if (r.seq[r.prog] === i) {
        r.prog++; core.chispas(r.xs[i], G - 190, 10, COLH[COLS[i]]);
        if (r.prog >= largo) {
          r.ronda++;
          if (r.ronda >= r.rondas.length) { r.enc = [1.2, 1.2, 1.2, 1.2]; resolver(r, r.xs[1] + 95); }
          else { r.fase = 'pausa'; r.tm = 0; sfx('acierto'); s.aviso = { t: 2.2, s: '¡BIEN! Ahora con ' + r.rondas[r.ronda] + ' luces' }; core.texto(r.xs[1] + 95, G - 330, 'RONDA ' + r.ronda + '/' + r.rondas.length, '#ffe27a'); }
        }
      } else {
        r.err++; r.fase = 'error'; r.tm = 0; sfx('error'); s.shake = Math.max(s.shake || 0, .2); core.texto(r.xs[i], G - 330, '¡Orden equivocado!', '#ff8a7a');
        if (r.err === 2) s.aviso = { t: 3, s: 'Tranquilo: ahora se muestra más despacio' };
      }
    }
  }

  // sigilo: el guardián alterna espalda → aviso → mira. Si te mueves mientras mira y no estás escondido, vuelves al inicio del tramo (sin daño).
  function pasoSigilo(r, dt) {
    const s = S(), h = s.h;
    if (r.fase === undefined) { r.fase = 'espalda'; r.tm = 0; r.vistos = 0; r.ult = h.x; r.alerta = 0; }
    r.alerta = Math.max(0, r.alerta - dt);
    if (r.resuelto) { r.fase = 'rendido'; return; }
    const dentro = h.x > r.a0 - 10 && h.x < r.a1 + 20, mov = Math.abs(h.x - r.ult) > .35 || !h.suelo; r.ult = h.x;
    if (!dentro) { r.fase = 'espalda'; r.tm = 0; r.oculto = false; return; }   // fuera del tramo el ciclo se reinicia para que siempre empiece con la espalda vuelta
    if (r.tIni === undefined) r.tIni = s.t; r.tm += dt;
    if (r.fase === 'espalda' && r.tm >= r.espalda) { r.fase = 'aviso'; r.tm = 0; }
    else if (r.fase === 'aviso' && r.tm >= r.aviso) { r.fase = 'mira'; r.tm = 0; }
    else if (r.fase === 'mira' && r.tm >= r.mira) { r.fase = 'espalda'; r.tm = 0; }
    r.oculto = r.esc.some(e => Math.abs(h.x - e) < 62);
    if (r.fase === 'mira' && mov && !r.oculto && !(h.muerto > 0)) {
      r.vistos++; r.alerta = 1.2; r.fase = 'espalda'; r.tm = 0; s.shake = Math.max(s.shake || 0, .3); sfx('error');
      core.texto(h.x, G - 200, '¡TE VIERON!', '#ff6a5a'); s.aviso = { t: 2.6, s: r.vistos >= 2 ? '¡TE VIERON! Espera quieto cuando mire. Usa el bambú para esconderte' : '¡TE VIERON! Vuelves al inicio del tramo' };
      h.x = r.a0 - 80; h.y = G; h.vy = 0; h.vx = 0; h.suelo = true; r.ult = h.x; return;
    }
    if (h.x >= r.a1 && h.suelo) resolver(r, r.gx);
  }

  /** Resumen para el perfil del estudiante y la pantalla final: cuántos retos resolvió y cómo le fue en cada uno (pistas, errores, segundos). */
  P.resumen = function () {
    const s = S(); if (!s) return { total: 0, resueltos: 0, pistas: 0, errores: 0, porReto: {} };
    const rs = retos(), porReto = {}; let pistas = 0, errores = 0;
    rs.forEach(r => { const e = (r.errores || 0) + (r.err || 0) + (r.vistos || 0), p = r.pistas || 0; pistas += p; errores += e; porReto[r.tipo] = { resuelto: !!r.resuelto, pistas: p, errores: e, segundos: r.seg || 0, intentos: r.intentos || 0, estrellas: r.resuelto ? (r.estrellas || 1) : 0 }; });
    const estrellas = estrellasTotal();
    return { total: rs.length, resueltos: rs.filter(r => r.resuelto).length, pistas, errores, maestro: !!s.maestroIngenio, estrellas, rango: R.rangoEstrellas(estrellas, rs.length), porReto };
  };
  P.alReaparecer = function () {   // lo resuelto se queda resuelto; lo demás vuelve a empezar su ciclo
    const s = S(); if (!s || !s.N._r) return;
    s.N._r.forEach(r => {
      if (r.resuelto) return;
      if (r.tipo === 'linternas' && r.fase !== undefined && r.fase !== 'espera') { r.fase = 'espera'; r.prog = 0; }
      if (r.tipo === 'sigilo') { r.fase = 'espalda'; r.tm = 0; r.ult = s.h.x; }
    });
    if (window.N1retPan && window.N1retPan.activo()) window.N1retPan.cerrar();
  };

  // ---------- interacción (tecla E / botón 💬): abre la ventana del reto que tengas delante ----------
  P.activo = () => !!(window.N1retPan && window.N1retPan.activo());
  P.interactuar = function () {
    const r = cercano(); if (!r || !window.N1retPan) return false; if (r.tIni === undefined) r.tIni = S().t; r.intentos = (r.intentos || 0) + 1;
    window.N1retPan.abrir(r, { S, core, imgs: im, resolver, armar: P.armar }); return true;
  };
  P.tecla = e => { if (window.N1retPan) window.N1retPan.tecla(e); };

  // ---------- dibujo ----------
  function dib(n, x, base, w, o) {
    const m = im[n]; if (!m) return 0; const c = cx(), h = m.height * w / m.width; o = o || {};
    c.save(); if (o.a !== undefined) c.globalAlpha = o.a; if (o.rot) { c.translate(x, base - h / 2); c.rotate(o.rot); c.drawImage(m, -w / 2, -h / 2, w, h); } else if (o.flip) { c.translate(x, base); c.scale(-1, 1); c.drawImage(m, -w / 2, -h, w, h); } else c.drawImage(m, x - w / 2, base - h, w, h); c.restore(); return h;
  }
  function etiquetaE(x, y, txt, s) {
    const c = cx(), t = 'E · ' + txt, pul = .85 + .15 * Math.sin(s.t * 5); c.save(); c.font = 'bold 15px Lilita One,Inter,sans-serif'; const w = c.measureText(t).width + 54;
    c.globalAlpha = pul; c.fillStyle = 'rgba(10,4,30,.82)'; c.strokeStyle = '#ffc93c'; c.lineWidth = 2; c.beginPath(); if (c.roundRect) c.roundRect(x - w / 2, y - 18, w, 36, 10); else c.rect(x - w / 2, y - 18, w, 36); c.fill(); c.stroke();
    c.fillStyle = '#ffc93c'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('💬', x - w / 2 + 10, y + 1); c.fillStyle = '#fff'; c.fillText(t, x - w / 2 + 38, y + 1); c.restore();
  }
  const MAPA_CANA = { 2: 'bambu_a', 3: 'bambu_b', 4: 'bambu_c', 6: 'bambu_d' };

  function dibujarPuente(r, s) {
    const c = cx(), x = r.x - s.cam;
    // regla del abismo: una marca por tramo y el número total, para poder medir con los ojos
    if (r.gx + r.g > s.cam - 50 && r.gx < s.cam + W + 50 && !r.resuelto) {
      c.save(); c.strokeStyle = 'rgba(255,226,122,.55)'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= r.u; i++) { const tx = r.gx - s.cam + i * r.U; c.moveTo(tx, G + 10); c.lineTo(tx, G + (i % 5 === 0 ? 38 : 26)); } c.moveTo(r.gx - s.cam, G + 22); c.lineTo(r.gx - s.cam + r.g, G + 22); c.stroke();
      c.fillStyle = '#ffe27a'; c.font = 'bold 22px Lilita One,Inter,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = '#000'; c.shadowBlur = 6; c.fillText('ABISMO: ' + r.u + ' tramos', r.gx - s.cam + r.g / 2, G + 62); c.restore();
    }
    if (x > -300 && x < W + 300) { dib('tabla', x - 78, G + 4, 96); dib('poste', x, G + 6, 86); dib('soga', x + 78, G + 6, 92); }
    // el puente armado (o armándose): las cañas elegidas, una tras otra
    if (r.armando || r.resuelto) {
      const sel = r.sel || [], ext = (r.resuelto ? 1 : ease(r.k || 0)) * r.g, x0 = r.gx - s.cam;
      c.save(); c.beginPath(); c.rect(x0 - 30, G - 70, ext + 30, 170); c.clip(); let px = x0;
      sel.forEach(i => { const v = r.piezas[i], m = im[MAPA_CANA[v]], w = v * r.U; if (m) c.drawImage(m, px, G - 4, w - 2, 40); else { c.fillStyle = '#6faa3a'; c.fillRect(px, G - 4, w - 2, 40); } px += w; });
      c.restore();
      c.save(); c.strokeStyle = '#8a5a2b'; c.lineWidth = 4; c.beginPath(); c.moveTo(x0, G - 78); c.quadraticCurveTo(x0 + ext / 2, G - 52, x0 + ext, G - 78); c.stroke(); c.restore();
      dib('poste', x0 + 4, G + 10, 66); if (r.resuelto || (r.k || 0) > .98) dib('poste', x0 + r.g - 4, G + 10, 66);
    }
    if (s.retoCerca === r) etiquetaE(x, G - 190, 'ARMAR PUENTE', s);
  }
  function dibujarConsola(r, s) {
    const x = r.x - s.cam; if (x < -320 || x > W + 320) return; const t = s.t, c = cx();
    if (r.tipo === 'estanque') {
      c.save(); c.translate(x - 130, G + 4); c.scale(1, .62); dib(r.resuelto ? 'estanque_lleno' : 'estanque_vacio', 0, 0, 180); c.restore();
      if (r.resuelto) dib('loto', x - 130, G - 20, 64, { a: Math.min(1, (t - (r.t0 || 0)) / 1.2) });
      dib('pilar_runas', x + 10, G + 6, 112); dib('farol_piedra', x + 130, G + 6, 92);
      if (!r.resuelto && r.etapa > 0) { c.save(); c.fillStyle = '#ffe27a'; c.font = 'bold 18px Lilita One,Inter,sans-serif'; c.textAlign = 'center'; c.shadowColor = '#000'; c.shadowBlur = 5; c.fillText(r.etapa + '/' + r.etapas, x + 10, G - 190); c.restore(); }
      if (s.retoCerca === r) etiquetaE(x + 10, G - 230, 'MOVER ROCAS', s);
    } else if (r.tipo === 'espejos') {
      const on = r.resuelto; dib('emisor', x - 90, G + 8, 130); dib(on ? 'cristal_on' : 'cristal_off', x + 130, G + 8, 104);
      if (on) { c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createLinearGradient(x - 40, 0, x + 120, 0); g.addColorStop(0, 'rgba(255,230,128,.9)'); g.addColorStop(1, 'rgba(255,230,128,.25)'); c.fillStyle = g; c.fillRect(x - 40, G - 84, 160, 10 + 3 * Math.sin(t * 8)); c.restore(); }
      if (s.retoCerca === r) etiquetaE(x + 20, G - 220, 'GUIAR LUZ', s);
    } else if (r.tipo === 'sendero') {
      const on = r.resuelto, m0 = ((r.plan && r.plan.etapas[0]) || {}).m || 2;   // tres losas con los primeros múltiplos de la tabla; el cristal se enciende al resolver
      [0, 1, 2].forEach(i => { c.save(); c.translate(x - 150 + i * 84, G + 4); c.scale(1, .62); dib('losa', 0, 0, 84); c.restore(); });
      c.save(); c.font = 'bold 22px Lilita One,Inter,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 4; c.strokeStyle = 'rgba(10,4,30,.9)'; c.lineJoin = 'round';
      [0, 1, 2].forEach(i => { const tt = String(m0 * (i + 1)); c.strokeText(tt, x - 150 + i * 84, G - 17); c.fillStyle = on ? '#bfffd6' : '#fff6c2'; c.fillText(tt, x - 150 + i * 84, G - 17); }); c.restore();
      if (on) { c.save(); c.globalCompositeOperation = 'lighter'; const lg = c.createRadialGradient(x + 130, G - 50, 4, x + 130, G - 50, 90); lg.addColorStop(0, 'rgba(255,230,140,.55)'); lg.addColorStop(1, 'rgba(255,200,60,0)'); c.fillStyle = lg; c.fillRect(x + 30, G - 150, 200, 200); c.restore(); }
      dib(on ? 'cristal_on' : 'cristal_off', x + 130, G + 8, 96); dib('farol_piedra', x - 230, G + 6, 66);
      if (!r.resuelto && r.etapa > 0) { c.save(); c.fillStyle = '#ffe27a'; c.font = 'bold 18px Lilita One,Inter,sans-serif'; c.textAlign = 'center'; c.shadowColor = '#000'; c.shadowBlur = 5; c.fillText(r.etapa + '/' + r.etapas, x, G - 150); c.restore(); }
      if (s.retoCerca === r) etiquetaE(x, G - 200, 'PISAR LOSAS', s);
    } else if (r.tipo === 'lotos') {
      const on = r.resuelto, tr = t - (r.t0 || 0);
      [-135, 135].forEach((d, i) => {
        const px = x + d; c.save(); c.translate(px, G + 4); c.scale(1, .62); dib('estanque_vacio', 0, 0, 150); c.restore();
        if (on) { c.save(); c.globalCompositeOperation = 'lighter'; const lg = c.createRadialGradient(px, G - 20, 4, px, G - 20, 100); lg.addColorStop(0, 'rgba(255,190,225,.5)'); lg.addColorStop(1, 'rgba(255,150,200,0)'); c.fillStyle = lg; c.fillRect(px - 100, G - 120, 200, 200); c.restore(); dib('loto', px, G - 4, 84, { a: Math.min(1, tr / 1.2) }); }
        else { c.save(); c.fillStyle = '#2d8b4a'; c.strokeStyle = '#17562c'; c.lineWidth = 2; c.beginPath(); c.ellipse(px, G - 8, 34, 14, 0, 0, 7); c.fill(); c.stroke(); const gr = c.createLinearGradient(0, G - 50, 0, G - 8); gr.addColorStop(0, '#ffd2e6'); gr.addColorStop(.6, '#e86fa8'); gr.addColorStop(1, '#7fbf6a'); c.fillStyle = gr; c.strokeStyle = '#8a2c5c'; c.beginPath(); c.moveTo(px, G - 52); c.quadraticCurveTo(px + 15, G - 32, px + 7, G - 10); c.lineTo(px - 7, G - 10); c.quadraticCurveTo(px - 15, G - 32, px, G - 52); c.closePath(); c.fill(); c.stroke(); c.restore(); }
      });
      dib('pilar_runas', x, G + 6, 96);
      if (!r.resuelto && r.etapa > 0) { c.save(); c.fillStyle = '#ffe27a'; c.font = 'bold 18px Lilita One,Inter,sans-serif'; c.textAlign = 'center'; c.shadowColor = '#000'; c.shadowBlur = 5; c.fillText(r.etapa + '/' + r.etapas, x, G - 150); c.restore(); }
      if (s.retoCerca === r) etiquetaE(x, G - 200, 'FLORECER LOTOS', s);
    } else if (r.tipo === 'balanza') {
      const pivY = G - 148, tr = t - (r.t0 || 0), ang = r.resuelto ? Math.sin(tr * 3) * .035 * Math.max(0, 1 - tr / 2) : -.17, L = 96;
      dib('bal_soporte', x, G + 8, 134); c.save(); c.translate(x, pivY); c.rotate(ang);
      const bm = im.bal_brazo; if (bm) c.drawImage(bm, -105, -29, 210, 210 * bm.height / bm.width); c.restore();
      const cs = Math.cos(ang), sn = Math.sin(ang);
      dib('bal_plato_i', x - L * cs, pivY - L * sn + 98, 62); dib('bal_plato_d', x + L * cs, pivY + L * sn + 98, 62);
      if (s.retoCerca === r) etiquetaE(x, G - 250, 'BALANZA', s);
    } else if (r.tipo === 'losasz') {   // tres losas en el suelo con los primeros números de la regla y un cartel
      const v = r.plan.etapas[0].valores, ok = r.resuelto;
      for (let i = 0; i < 3; i++) { const lx = x - 120 + i * 120, ly = G + 8 - (i === 1 ? 6 : 0); c.save(); c.translate(lx, ly); c.scale(1, .62); if (ok) c.filter = 'hue-rotate(60deg) brightness(1.1)'; dib('losa', 0, 0, 108); c.restore();
        c.save(); c.font = 'bold 26px Lilita One,Inter,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = '#000'; c.shadowBlur = 5; c.fillStyle = ok ? '#bfffd0' : '#fff'; c.fillText(String(v[i]), lx, ly - 36); c.restore(); }
      dib('cartel_flecha', x + 150, G + 6, 90);
      if (s.retoCerca === r) etiquetaE(x, G - 170, 'CAMINAR POR LAS LOSAS', s);
    } else if (r.tipo === 'secuencias') {   // pedestal con tres burbujas del Nivel 8 que flotan
      dib(r.resuelto ? 'pedestal_on' : 'pedestal_off', x, G + 8, 120);
      const it = r.plan[0].items; for (let i = 0; i < 3; i++) { const bx = x - 84 + i * 84, by = G - 150 + Math.sin(t * 2 + i * 1.3) * 8; dib('bur_' + it[i], bx, by, 70, { a: r.resuelto ? 1 : .92 }); }
      if (s.retoCerca === r) etiquetaE(x, G - 270, 'ARMAR LOS SELLOS', s);
    } else if (r.tipo === 'trasvase') {   // estanque y dos frascos
      c.save(); c.translate(x - 20, G + 4); c.scale(1, .62); dib(r.resuelto ? 'estanque_lleno' : 'estanque_vacio', 0, 0, 170); c.restore();
      dib('frasco_luz', x + 120, G + 6 + Math.sin(t * 2) * 2, 70); dib('frasco_luz', x + 175, G + 6 + Math.sin(t * 2 + 1) * 2, 52);
      if (s.retoCerca === r) etiquetaE(x, G - 190, 'MEDIR LITROS', s);
    } else if (r.tipo === 'candado') {   // cofre de piedra con la llave dorada y el sensei
      dib('caja_piedra', x, G + 6, 130); const ky = G - 150 + Math.sin(t * 2.4) * 7;
      if (r.resuelto) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(255,226,122,.35)'; c.beginPath(); c.arc(x, ky + 30, 60, 0, 7); c.fill(); c.restore(); }
      dib('llave_dorada', x, ky + 60, 62, { rot: Math.sin(t * 1.5) * .12 }); dib('maestro_sensei', x + 170, G + 6, 110);
      if (s.retoCerca === r) etiquetaE(x, G - 250, 'ABRIR EL CANDADO', s);
    }
  }
  function dibujarLinternas(r, s) {
    const c = cx(), x0 = r.xs[0] - s.cam - 120, x1 = r.xs[3] - s.cam + 120; if (x1 < -100 || x0 > W + 100) return; const t = s.t;
    c.save(); c.fillStyle = '#4a2e1a'; c.fillRect(x0, G - 470, 16, 470); c.fillRect(x1 - 16, G - 470, 16, 470); c.fillStyle = '#6b4424'; c.fillRect(x0 - 14, G - 478, x1 - x0 + 28, 18); c.fillStyle = '#8a5a2b'; c.fillRect(x0 - 14, G - 478, x1 - x0 + 28, 5); c.restore();
    r.xs.forEach((lx, i) => {
      const x = lx - s.cam, enc = r.enc ? r.enc[i] : 0, on = enc > 0 || (r.resuelto && Math.sin(t * 5 + i) > -.3), col = COLS[i], sway = Math.sin(t * 1.4 + i * 1.7) * 3;
      c.save(); c.strokeStyle = '#5a3a1a'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, G - 460); c.lineTo(x + sway, G - 280); c.stroke(); c.restore();
      const base = G - 105, mf = im['lamp_' + col + '_off'], mo = im['lamp_' + col + '_on'], k = 74 / (mf ? mf.width : 157);
      if (on) dib('lamp_' + col + '_on', x + sway, base, mo ? mo.width * k : 107); else dib('lamp_' + col + '_off', x + sway, base, 74);
      if (!r.resuelto && r.fase === 'turno') { c.save(); c.fillStyle = 'rgba(255,255,255,.55)'; c.font = 'bold 17px Lilita One,Inter,sans-serif'; c.textAlign = 'center'; c.fillText(String(i + 1), x + sway, base + 28); c.restore(); }
    });
    // rótulo y rondas
    const cxm = (x0 + x1) / 2; c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 20px Lilita One,Inter,sans-serif'; c.shadowColor = '#000'; c.shadowBlur = 6;
    const txt = r.resuelto ? '¡COMPLETO!' : r.fase === 'mostrar' ? 'OBSERVA…' : r.fase === 'turno' ? 'TU TURNO ' + r.prog + '/' + r.rondas[r.ronda] : r.fase === 'error' ? '¡OTRA VEZ!' : r.fase === 'pausa' ? '¡BIEN!' : 'Acércate para empezar';
    c.fillStyle = r.fase === 'turno' ? '#7dff9a' : r.fase === 'error' ? '#ff8a7a' : '#ffe27a'; c.fillText(txt, cxm, G - 505);
    for (let i = 0; i < r.rondas.length; i++) { c.beginPath(); c.arc(cxm - 24 + i * 24, G - 530, 7, 0, 7); c.fillStyle = i < (r.ronda || 0) || r.resuelto ? '#ffd23c' : 'rgba(255,255,255,.25)'; c.fill(); }
    c.restore();
  }
  function bambuEsc(x, s, a) {   // matorral de bambú (procedural): esconde al héroe cuando se dibuja delante de él
    const c = cx(); c.save(); c.globalAlpha = a; const hs = [196, 224, 178, 212, 190];
    hs.forEach((hh, i) => { const bx = x - 46 + i * 23 + Math.sin(s.t * .9 + i) * 1.2; c.fillStyle = i % 2 ? '#5c9a34' : '#6fb23d'; c.strokeStyle = '#1d3a10'; c.lineWidth = 2.5; c.beginPath(); if (c.roundRect) c.roundRect(bx - 8, G - hh, 16, hh + 6, 7); else c.rect(bx - 8, G - hh, 16, hh + 6); c.fill(); c.stroke(); c.strokeStyle = 'rgba(20,50,10,.7)'; c.lineWidth = 2; for (let k = 1; k < 5; k++) { c.beginPath(); c.moveTo(bx - 8, G - hh + k * hh / 5); c.lineTo(bx + 8, G - hh + k * hh / 5); c.stroke(); } });
    c.fillStyle = '#4f9a30'; c.strokeStyle = '#1d3a10'; c.lineWidth = 1.5;   // hojas en la punta de cada caña (nada de platos planos)
    hs.forEach((hh, i) => { const bx = x - 46 + i * 23 + Math.sin(s.t * .9 + i) * 1.2; [-1, 1].forEach(d => { c.save(); c.translate(bx, G - hh + 8 + (i % 2) * 6); c.rotate(d * (.75 + .1 * Math.sin(s.t * 1.3 + i))); c.beginPath(); c.ellipse(d * 15, 0, 17, 5, 0, 0, 7); c.fill(); c.stroke(); c.restore(); }); });
    c.restore();
  }
  function dibujarSigilo(r, s, capa) {
    const c = cx(), gx = r.gx - s.cam; if (r.a1 + 400 < s.cam || r.a0 - 500 > s.cam + W) return;
    if (capa === 'frente') { r.esc.forEach(e => { const x = e - s.cam; if (x > -120 && x < W + 120) bambuEsc(x, s, r.oculto && Math.abs(s.h.x - e) < 62 ? .93 : 1); }); return; }
    const mira = r.fase === 'mira', aviso = r.fase === 'aviso';
    // cono de luz: solo mientras mira (y parpadea al avisar)
    if ((mira || aviso) && !r.resuelto) {
      const a = mira ? .26 + .06 * Math.sin(s.t * 12) : (Math.floor(s.t * 8) % 2 ? .16 : .04); c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createLinearGradient(gx, 0, r.a0 - s.cam - 60, 0);
      g.addColorStop(0, 'rgba(255,90,60,' + a * 1.6 + ')'); g.addColorStop(1, 'rgba(255,90,60,' + a * .35 + ')'); c.fillStyle = g; c.beginPath(); c.moveTo(gx - 30, G - 150); c.lineTo(r.a0 - s.cam - 60, G + 4); c.lineTo(r.a0 - s.cam - 60, G - 330); c.closePath(); c.fill(); c.restore();
    }
    // el guardián de piedra: de espaldas (mira a la derecha) o vuelto hacia ti (reflejado)
    const m = core.img && core.img.guardiaPiedra; if (m && m.width) { const w = 190, h = m.height * w / m.width; c.save(); c.translate(gx, G + 6); if (mira || aviso) c.scale(-1, 1); if (r.resuelto) c.globalAlpha = Math.max(.45, 1 - (s.t - (r.t0 || 0)) * .3); if (!mira && !aviso) c.filter = 'brightness(.72)'; c.drawImage(m, -w / 2, -h, w, h); c.restore(); }
    else { c.save(); c.fillStyle = '#6c6f78'; c.fillRect(gx - 50, G - 150, 100, 150); c.restore(); }
    // semáforo sobre su cabeza
    const col = r.resuelto ? '#7dff9a' : mira ? '#ff4a3a' : aviso ? '#ffc93c' : '#4ade6b', sx = gx, sy = G - 285; c.save(); c.fillStyle = 'rgba(10,4,30,.8)'; c.beginPath(); c.arc(sx, sy, 20, 0, 7); c.fill(); c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 14; c.beginPath(); c.arc(sx, sy, 13, 0, 7); c.fill(); c.shadowBlur = 0;
    c.fillStyle = '#fff'; c.font = 'bold 18px Lilita One,Inter,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(mira ? '👁' : aviso ? '!' : r.resuelto ? '✔' : '💤', sx, sy + 1); c.restore();
    // letrero guía en el borde del tramo
    if (!r.resuelto && r.a0 - s.cam > -100 && r.a0 - s.cam < W + 100) { c.save(); c.fillStyle = 'rgba(10,4,30,.78)'; c.strokeStyle = '#ffc93c'; c.lineWidth = 2; const bx = r.a0 - s.cam - 70; c.fillRect(bx - 78, G - 190, 156, 54); c.strokeRect(bx - 78, G - 190, 156, 54); c.fillStyle = '#7dff9a'; c.font = 'bold 14px Lilita One,Inter,sans-serif'; c.textAlign = 'center'; c.fillText('VERDE: avanza', bx, G - 168); c.fillStyle = '#ff6a5a'; c.fillText('ROJO: ¡quieto!', bx, G - 148); c.restore(); }
  }

  P.dibujar = function (capa) {
    const s = S(); if (!s) return; if (capa === 'frente') dibujarFestejos(s); const vis = r => Math.abs(r.x - s.cam - W / 2) < W / 2 + (r.mitad || 300) + 300;
    retos().forEach(r => {
      if (!vis(r)) return;
      if (capa === 'atras') { if (r.tipo === 'puente') dibujarPuente(r, s); else if (r.tipo === 'linternas') dibujarLinternas(r, s); else if (r.tipo === 'sigilo') dibujarSigilo(r, s, 'atras'); else dibujarConsola(r, s); }
      else if (capa === 'frente' && r.tipo === 'sigilo') dibujarSigilo(r, s, 'frente');
    });
  };
  // luz propia: las linternas encendidas alumbran la cueva y las apagadas se ven un poco
  P.luces = function (L) {
    const s = S(); if (!s) return;
    retos().forEach(r => { if (r.tipo === 'lotos' && Math.abs(r.x - s.h.x) < 1100) [-135, 135].forEach(d => L.push({ x: r.x + d, y: G - 60, r: r.resuelto ? 230 : 70 })); });   // los lotos florecidos alumbran la cueva
    retos().forEach(r => { if (r.tipo !== 'linternas' || Math.abs(r.x - s.h.x) > 1100) return; r.xs.forEach((x, i) => { const on = r.enc && r.enc[i] > 0 || r.resuelto; L.push({ x, y: G - 190, r: on ? 210 : 95 }); }); });
  };
  // contador "Retos n/total": aparece al acercarte al primero y se queda; se pone dorado al completarlos todos
  P.hud = function (c, caja) {
    const s = S(); if (!s) return; const rs = retos(); if (!rs.length) return;
    // semáforo del sigilo siempre a la vista: el guardián puede quedar fuera de pantalla al inicio del tramo
    const sg = rs.find(r => r.tipo === 'sigilo' && !r.resuelto && s.h.x > r.a0 - 260 && s.h.x < r.a1 + 60);
    if (sg) {
      const mira = sg.fase === 'mira', av = sg.fase === 'aviso', col = mira ? '#ff4a3a' : av ? '#ffc93c' : '#4ade6b', txt = mira ? '¡QUIETO!' : av ? '¡CUIDADO!' : '¡AVANZA!';
      caja(W / 2 - 84, 62, 168, 36, 10, 'rgba(10,4,30,.72)', col);
      c.save(); c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 10; c.beginPath(); c.arc(W / 2 - 58, 80, 9, 0, 7); c.fill(); c.shadowBlur = 0;
      c.font = 'bold 19px Lilita One,Inter,sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText(txt, W / 2 - 40, 81); c.restore();
    }
    // linternas: el rótulo del mundo se oscurece con la cueva, así que el estado va también en un marcador fijo
    const ln = rs.find(r => r.tipo === 'linternas' && !r.resuelto && r.fase && r.fase !== 'espera' && Math.abs(r.x - s.h.x) < 1100);
    if (ln) {
      const turno = ln.fase === 'turno', err = ln.fase === 'error', col = turno ? '#7dff9a' : err ? '#ff8a7a' : '#ffe27a';
      const txt = turno ? 'TU TURNO ' + ln.prog + '/' + ln.rondas[ln.ronda] : err ? '¡OTRA VEZ!' : ln.fase === 'pausa' ? '¡BIEN!' : 'OBSERVA…';
      caja(W / 2 - 100, 62, 200, 52, 10, 'rgba(10,4,30,.72)', col);
      c.save(); c.font = 'bold 19px Lilita One,Inter,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(txt, W / 2, 80);
      for (let i = 0; i < ln.rondas.length; i++) { c.beginPath(); c.arc(W / 2 - 22 + i * 22, 102, 6, 0, 7); c.fillStyle = i < ln.ronda ? '#ffd23c' : 'rgba(255,255,255,.28)'; c.fill(); } c.restore();
    }
    const hechos = rs.filter(r => r.resuelto).length;
    if (!hechos && !rs.some(r => Math.abs(r.x - s.h.x) < 2600)) return; const todos = hechos === rs.length;
    const est = estrellasTotal(), rg = R.rangoEstrellas(est, rs.length), wc = 198 + (rg ? 34 : 0);
    const y0 = s.hudY !== undefined ? s.hudY : 144; s.hudY = y0 + 40;   // apilado del HUD izquierdo
    caja(20, y0, wc, 34, 10, 'rgba(10,4,30,.55)', todos ? '#7dff9a' : 'rgba(255,201,60,.6)');
    c.save(); c.font = 'bold 17px Lilita One,Inter,sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = todos ? '#7dff9a' : '#ffe27a'; c.fillText('🧩 Retos ' + hechos + '/' + rs.length + '  ⭐ ' + est, 34, y0 + 18); c.restore();
    if (rg && im['insignia_' + rg]) { const m = im['insignia_' + rg], h = 38, w = m.width * h / m.height; c.drawImage(m, 20 + wc - w - 6, y0 - 2, w, h); }
  };
})();
