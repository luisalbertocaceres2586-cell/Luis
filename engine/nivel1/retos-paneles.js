/* Ventanas de pensar de los retos de ingenio del Nivel 1 (v2): armar el puente, mover rocas, girar espejos, equilibrar la balanza, cruzar el sendero de múltiplos y despertar el jardín de lotos.
 * Se abren con E (o el botón 💬) frente al reto. Mientras están abiertas el juego queda en pausa (s.eligiendo) y las teclas pasan por tecla()
 * (motor.js las enruta aquí). Funcionan con teclado, ratón y toque. La lógica de cada tablero está en retos-logica.js (probada en Node).
 *   N1retPan.abrir(reto, { S, core, imgs, resolver, armar }) · cerrar() · activo() · tecla(evento) */
(function () {
  'use strict';
  const P = {}; window.N1retPan = P;
  const RL = () => window.RetosLogica;
  const CW = 720, CH = 430;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  /** @type {any} */ let el = null, st = null, def = null, api = null, cv = null, c = null, msgEl = null, btnsEl = null, tituloEl = null;
  let raf = 0, prevEleg = false;
  const sfx = (n, a) => { try { if (window.N1sfx && window.N1sfx[n]) window.N1sfx[n](a); } catch (e) { /* nada */ } };
  const ahora = () => performance.now() / 1000, contarPista = s => { s.r.pistas = (s.r.pistas || 0) + 1; }, contarError = s => { s.r.errores = (s.r.errores || 0) + 1; };
  const MAPA_CANA = { 2: 'bambu_a', 3: 'bambu_b', 4: 'bambu_c', 6: 'bambu_d' };
  // ---------- arte extra del panel: marcos, botones, caras de héroes, gemas y fondo. Se carga en segundo plano (a los pocos segundos de empezar
  // el nivel o al abrir la primera ventana); si algo falta se usa el dibujo de siempre y el reto sigue funcionando ----------
  const XM = {
   "ret_sakura": "assets/ui/hud/retratos/sakura_normal.webp",
   "ret_sakura_ok": "assets/ui/hud/retratos/sakura_radiante.webp",
   "ret_kage": "assets/ui/hud/retratos/antarez_normal.png",
   "ret_kage_ok": "assets/ui/hud/retratos/antarez_radiante.png",
   "b_izq": "assets/nivel4/botones/boton_izquierda.png",
   "b_der": "assets/nivel4/botones/boton_derecha.png",
   "b_deshacer": "assets/nivel4/botones/boton_deshacer.png",
   "b_reiniciar": "assets/nivel4/botones/boton_reiniciar.png",
   "b_pista": "assets/nivel4/botones/boton_pista.png",
   "b_giro": "assets/nivel4/botones/boton_giro_horario.png",
   "insignia": "assets/ui/hud/marcos/insignia_nivel.webp",
   "medallon": "assets/ui/hud/marcos/medallon_marco.webp",
   "barra": "assets/ui/hud/extras/barra_ornamental_azul_dorada.webp",
   "gema_azul": "assets/nivel7/gemas/gema_azul_gota.png",
   "gema_cian": "assets/nivel4/objetos/gema_cian.png",
   "gema_dorada": "assets/nivel4/objetos/gema_dorada.png",
   "gema_magenta": "assets/nivel4/objetos/gema_magenta.png",
   "estrellas": "assets/nivel4/efectos/lluvia_de_estrellas.png",
   "destello": "assets/nivel4/efectos/destello_cristal.png",
   "antorcha": "assets/nivel1/cueva/antorcha_pared_encendida.webp",
   "cristales": "assets/nivel1/cueva/cristales_azules.webp",
   "bambuA": "assets/nivel1/diorama/lejos_a.webp",
   "bambuB": "assets/nivel1/diorama/medio_c.webp"
  };
  const xi = {}; let xCarg = false, xN = 0;
  function precargar() { if (xCarg || typeof Image === 'undefined') return; xCarg = true; Object.keys(XM).forEach(k => { const i = new Image(); i.onload = () => { xi[k] = i; xN++; }; i.onerror = () => console.warn('[retos] falta arte', k); i.src = XM[k]; }); }
  P.precargar = precargar; if (typeof Image !== 'undefined' && typeof setTimeout !== 'undefined') setTimeout(precargar, 3500);
  const img = n => (api && api.imgs && api.imgs[n]) || xi[n] || null;

  // ---------- dibujo común ----------
  /* Fondo: bosque de bambú de noche con luna, cristales y antorchas. Las capas fijas se pintan una sola vez en un lienzo aparte (y se rehacen si llega arte nuevo);
     encima solo se animan las llamas y las luciérnagas. */
  let fCache = null, fCacheN = -1;
  function fondoFijo(g) {
    const gr = g.createLinearGradient(0, 0, 0, CH); gr.addColorStop(0, '#1b1858'); gr.addColorStop(.5, '#2c2877'); gr.addColorStop(1, '#110e36'); g.fillStyle = gr; g.fillRect(0, 0, CW, CH);
    const lu = g.createRadialGradient(CW * .5, CH * .36, 8, CW * .5, CH * .36, CW * .55); lu.addColorStop(0, 'rgba(130,160,255,.30)'); lu.addColorStop(1, 'rgba(130,160,255,0)'); g.fillStyle = lu; g.fillRect(0, 0, CW, CH);
    const b1 = img('bambuA'), b2 = img('bambuB');
    if (b1) { g.save(); g.globalAlpha = .26; g.drawImage(b1, 0, CH - CW * b1.height / b1.width, CW, CW * b1.height / b1.width); g.restore(); }
    if (b2) { g.save(); g.globalAlpha = .38; g.translate(CW, 0); g.scale(-1, 1); g.drawImage(b2, 0, CH - CW * b2.height / b2.width + 14, CW, CW * b2.height / b2.width); g.restore(); }
    const ni = g.createLinearGradient(0, CH * .55, 0, CH); ni.addColorStop(0, 'rgba(12,8,48,0)'); ni.addColorStop(1, 'rgba(12,8,48,.6)'); g.fillStyle = ni; g.fillRect(0, CH * .55, CW, CH * .45);
    const cr = img('cristales'); if (cr) { const w = 74, h = cr.height * w / cr.width; g.drawImage(cr, 6, CH - h - 6, w, h); g.save(); g.translate(CW - 6, 0); g.scale(-1, 1); const w2 = 58; g.drawImage(cr, 0, CH - cr.height * w2 / cr.width - 6, w2, cr.height * w2 / cr.width); g.restore(); }
    const vi = g.createRadialGradient(CW / 2, CH / 2, CH * .35, CW / 2, CH / 2, CW * .62); vi.addColorStop(0, 'rgba(4,2,22,0)'); vi.addColorStop(1, 'rgba(4,2,22,.62)'); g.fillStyle = vi; g.fillRect(0, 0, CW, CH);
  }
  function fondo(g) {
    const t = ahora();
    if (!fCache || fCacheN !== xN) { fCache = null; try { const oc = document.createElement('canvas'); oc.width = CW; oc.height = CH; fondoFijo(oc.getContext('2d')); fCache = oc; fCacheN = xN; } catch (e) { fCache = null; } }
    if (fCache) g.drawImage(fCache, 0, 0); else fondoFijo(g);
    const an = img('antorcha');   // antorchas a los lados, con llama que parpadea
    [26, CW - 26].forEach((x, i) => {
      const y = CH * .5, fl = .5 + .5 * Math.sin(t * 7 + i * 2) * Math.sin(t * 3.1 + i);
      g.save(); g.globalCompositeOperation = 'lighter'; const lg = g.createRadialGradient(x, y - 20, 4, x, y - 20, 70); lg.addColorStop(0, 'rgba(255,170,60,' + (.26 + .1 * fl) + ')'); lg.addColorStop(1, 'rgba(255,120,20,0)'); g.fillStyle = lg; g.fillRect(x - 70, y - 90, 140, 140); g.restore();
      if (an) { const h = 92, w = h * an.width / an.height; g.save(); g.translate(x, y); if (i) g.scale(-1, 1); g.drawImage(an, -w / 2, -h / 2 - 10, w, h); g.restore(); }
    });
    g.save(); for (let i = 0; i < 16; i++) { const x = (i * 83 + t * (5 + i % 5) * 2) % CW, y = CH - ((t * (10 + (i % 6) * 3) + i * 57) % CH), a = .35 + .35 * Math.sin(t * 2 + i * 1.7); g.globalAlpha = Math.max(0, a); g.fillStyle = i % 3 ? '#a8dcff' : '#ffe27a'; g.beginPath(); g.arc(x, y, 1.4 + (i % 3) * .7, 0, 7); g.fill(); } g.restore();
  }
  function rr(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
  function marco(g) {   // marco dorado con luz azul y gemas en las esquinas (el mismo estilo de los botones)
    g.save(); g.lineJoin = 'round';
    g.lineWidth = 5; g.strokeStyle = '#b87a10'; rr(g, 3, 3, CW - 6, CH - 6, 16); g.stroke();
    g.lineWidth = 2.5; g.strokeStyle = '#ffd45a'; rr(g, 3, 3, CW - 6, CH - 6, 16); g.stroke();
    g.lineWidth = 1.5; g.strokeStyle = 'rgba(120,230,255,.5)'; rr(g, 9, 9, CW - 18, CH - 18, 12); g.stroke();
    [[11, 11], [CW - 11, 11], [11, CH - 11], [CW - 11, CH - 11]].forEach(([x, y]) => { g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillStyle = '#2d6bff'; g.strokeStyle = '#ffd45a'; g.lineWidth = 2; g.fillRect(-5, -5, 10, 10); g.strokeRect(-5, -5, 10, 10); g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(-2.5, -2.5, 3, 3); g.restore(); });
    g.restore();
  }
  function sombra(g, x, y, rx, ry) { g.save(); g.fillStyle = 'rgba(0,0,0,.32)'; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); g.restore(); }
  /** Indicadores de arriba: cápsulas azules con borde dorado y un icono que sobresale. lista = [{ ico, l: 'ETAPA', v: '2/3' }] */
  function pildoras(g, lista, y) {
    g.save(); g.textBaseline = 'middle'; const h = 30, sep = 22, F1 = 'bold 11px Lilita One,Inter,sans-serif', F2 = 'bold 17px Lilita One,Inter,sans-serif';
    const an = lista.map(p => { g.font = F1; const w1 = p.l ? g.measureText(p.l).width : 0; g.font = F2; return 30 + w1 + (p.l ? 8 : 0) + g.measureText(p.v).width + 16; });
    let x = (CW - an.reduce((a, b) => a + b, 0) - sep * (lista.length - 1)) / 2;
    lista.forEach((p, i) => {
      const w = an[i]; g.beginPath(); const r = h / 2; g.moveTo(x + r, y - h / 2); g.arcTo(x + w, y - h / 2, x + w, y + h / 2, r); g.arcTo(x + w, y + h / 2, x, y + h / 2, r); g.arcTo(x, y + h / 2, x, y - h / 2, r); g.arcTo(x, y - h / 2, x + w, y - h / 2, r); g.closePath();
      const gr = g.createLinearGradient(0, y - h / 2, 0, y + h / 2); gr.addColorStop(0, '#2a4496'); gr.addColorStop(1, '#0f1b4a'); g.fillStyle = gr; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#f2b631'; g.stroke();
      if (p.ico) dibImg(g, p.ico, x - 8, y - 19, 38, 38);
      let tx = x + 30; g.textAlign = 'left';
      if (p.l) { g.font = F1; g.fillStyle = '#8fd8ff'; g.fillText(p.l, tx, y + 1); tx += g.measureText(p.l).width + 8; }
      g.font = F2; g.lineWidth = 3; g.strokeStyle = 'rgba(10,4,30,.9)'; g.strokeText(p.v, tx, y + 1); g.fillStyle = '#ffe27a'; g.fillText(p.v, tx, y + 1);
      x += w + sep;
    });
    g.restore();
  }
  // ---------- chispas: gemas y destellos que saltan al rellenar un estanque o resolver el reto ----------
  const fx = [];
  function chispas(x, y, n, o) {
    o = o || {}; const gem = ['gema_cian', 'gema_dorada', 'gema_magenta', 'gema_azul'];
    if (o.flash) fx.push({ flash: 1, x, y, t: 0, vida: .55, tam: o.tam || 120 });
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = 70 + Math.random() * 200; fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 130, r: Math.random() * 6, vr: (Math.random() - .5) * 9, t: 0, vida: .8 + Math.random() * .7, ico: gem[i % gem.length], tam: 15 + Math.random() * 11 }); }
    if (fx.length > 160) fx.splice(0, fx.length - 160);
  }
  function polvo(x, y) { for (let i = 0; i < 12; i++) { const a = Math.random() * 6.283, v = 25 + Math.random() * 60; fx.push({ polvo: 1, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, t: 0, vida: .55 + Math.random() * .3, tam: 5 + Math.random() * 7 }); } }
  function pintarFx(g, dt) {
    for (let i = fx.length - 1; i >= 0; i--) {
      const p = fx[i]; p.t += dt; if (p.t > p.vida) { fx.splice(i, 1); continue; } const k = 1 - p.t / p.vida;
      if (p.polvo) { g.save(); g.globalAlpha = k * .55; g.fillStyle = '#cfc6d8'; g.beginPath(); g.arc(p.x + p.vx * p.t, p.y + p.vy * p.t, p.tam * (1.2 - k * .6), 0, 7); g.fill(); g.restore(); continue; }
      if (p.flash) { const m = img('destello'); if (m) { const w = p.tam * (.5 + 1.1 * (1 - k)); g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, k * 1.5); g.translate(p.x, p.y); g.rotate((1 - k) * .8); g.drawImage(m, -w / 2, -w * m.height / m.width / 2, w, w * m.height / m.width); g.restore(); } continue; }
      p.vy += 430 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; const m = img(p.ico);
      g.save(); g.globalAlpha = Math.min(1, k * 1.7); g.translate(p.x, p.y); g.rotate(p.r); if (m) { const w = p.tam; g.drawImage(m, -w / 2, -w * m.height / m.width / 2, w, w * m.height / m.width); } else { g.fillStyle = '#ffe27a'; g.fillRect(-3, -3, 6, 6); } g.restore();
    }
  }
  function triunfo(g) {   // cartel «¡LOGRADO!» con estrellas, mientras dura el 1,2 s de celebración
    if (!st._fxFin) { st._fxFin = 1; chispas(CW / 2, CH * .42, 34, { flash: 1, tam: 190 }); }
    const k = clamp((performance.now() - st.fin) / 1200, 0, 1), pop = clamp(k * 5, 0, 1), esc = .6 + .4 * (1 - Math.pow(1 - pop, 3));
    g.save(); g.translate(CW / 2, CH * .13); g.scale(esc, esc); g.globalAlpha = pop * (k > .85 ? (1 - k) / .15 : 1);
    if (!dibImg(g, 'barra', -210, -37, 420)) { g.fillStyle = 'rgba(20,40,110,.9)'; g.fillRect(-190, -22, 380, 44); }
    texto(g, '¡LOGRADO!', 0, -2, 28, '#fff6c2'); g.restore();
    const m = img('estrellas'); if (m) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .85 * (1 - k); for (let i = 0; i < 3; i++) { const w = 150 + i * 36, x = CW * (.2 + .3 * i), y = CH * .3 + ((k * 240 + i * 80) % 220); g.drawImage(m, x - w / 2, y - w * m.height / m.width / 2, w, w * m.height / m.width); } g.restore(); }
  }
  function heroeId() { const S = api && api.S && api.S(); return S && S.heroeId === 'kage' ? 'kage' : 'sakura'; }
  /** La cara del héroe elegido hace de ficha en los tableros (más grande y radiante al resolver). */
  function ficha(g, px, py, T, t, feliz) {
    const cx = px + T / 2, bob = Math.sin(t * 4) * 1.6, d = T * .98, h = heroeId(), m = (feliz && img('ret_' + h + '_ok')) || img('ret_' + h);
    sombra(g, cx, py + T * .9, T * .32, T * .1);
    if (m) { g.save(); g.shadowColor = feliz ? 'rgba(255,226,122,.95)' : 'rgba(120,230,255,.55)'; g.shadowBlur = feliz ? 20 : 10; g.drawImage(m, cx - d / 2, py + T * .46 - d / 2 + bob, d, d); g.restore(); }
    else { g.save(); g.font = Math.round(T * .78) + 'px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🥷', cx, py + T * .52 + bob); g.restore(); }
  }
  function dibImg(g, n, x, y, w, h, alpha) { const m = img(n); if (!m) return false; g.save(); if (alpha !== undefined) g.globalAlpha = alpha; g.drawImage(m, x, y, w, h === undefined ? m.height * w / m.width : h); g.restore(); return true; }
  function texto(g, t, x, y, tam, col, ali) { tam = Math.round(Math.max(tam, 17) * 1.15); g.save(); g.font = 'bold ' + tam + 'px Lilita One,Inter,sans-serif'; g.textAlign = ali || 'center'; g.textBaseline = 'middle'; g.lineWidth = Math.max(3, tam * .2); g.strokeStyle = 'rgba(10,4,30,.9)'; g.lineJoin = 'round'; g.strokeText(t, x, y); g.fillStyle = col || '#fff'; g.fillText(t, x, y); g.restore(); }
  function pared(g, x, y, w, h) {   // bloque de piedra: con las losas pintadas del repo si ya cargaron, o gris liso
    g.save(); g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, 6); else g.rect(x, y, w, h); const m = img('losa');
    if (m) { g.clip(); const L = Math.max(34, Math.min(h, 70)); for (let yy = y; yy < y + h; yy += L) for (let xx = x; xx < x + w; xx += L) g.drawImage(m, xx, yy, L, L); const sh = g.createLinearGradient(0, y, 0, y + h); sh.addColorStop(0, 'rgba(255,255,255,.10)'); sh.addColorStop(1, 'rgba(8,4,30,.45)'); g.fillStyle = sh; g.fillRect(x, y, w, h); g.restore(); g.save(); g.strokeStyle = '#1d1a35'; g.lineWidth = 3; g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, 6); else g.rect(x, y, w, h); g.stroke(); g.restore(); return; }
    g.fillStyle = '#6a6f7c'; g.strokeStyle = '#25232f'; g.lineWidth = 3; g.fill(); g.stroke(); g.restore();
  }
  function losaCelda(g, x, y, t, tono) { g.save(); g.fillStyle = tono || '#7d8795'; g.fillRect(x + 1, y + 1, t - 2, t - 2); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; g.strokeRect(x + 1.5, y + 1.5, t - 3, t - 3); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(x + 4, y + 4, t - 8, (t - 8) * .45); g.restore(); }

  // =====================================================================================================
  // PUENTE DE BAMBÚ: elige cañas hasta sumar justo la medida del abismo
  // =====================================================================================================
  const PUENTE = {
    titulo: '🌉 MESA DE ARMADO · PUENTE DE BAMBÚ',
    ayuda: 'Arma un puente que mida justo {u}. Toca las cañas. Para quitar una, tócala arriba.',
    init(s, r) { s.u = r.u; s.piezas = r.piezas; s.usadas = []; const suma = r.piezas.reduce((a, v) => a + v, 0); s.cell = Math.max(30, Math.min(54, Math.floor((CW - 90) / r.u), Math.floor((2 * (CW - 90) * .9 - 16 * r.piezas.length) / suma))); const filas = c => r.piezas.reduce((q, v) => { const w = v * c; if (q.x + w > CW - 30) { q.x = 36; q.n++; } q.x += w + 16; return q; }, { x: 36, n: 1 }).n; while (s.cell > 24 && filas(s.cell) > 2) s.cell--; s.caj = []; },
    suma(s) { return s.usadas.reduce((a, i) => a + s.piezas[i], 0); },
    pintar(g, s, t) {
      fondo(g); const cell = s.cell, x0 = Math.round((CW - s.u * cell) / 2), yS = 134, H = 58, suma = this.suma(s), ok = suma === s.u, pasado = suma > s.u;
      texto(g, 'El puente debe medir ' + s.u, CW / 2, 42, 34, '#ffffff');
      const cuenta = s.usadas.length ? s.usadas.map(i => s.piezas[i]).join(' + ') + ' = ' + suma : 'Llevas 0';
      texto(g, cuenta + (ok ? '  ¡Justo!' : pasado ? '  (sobran ' + (suma - s.u) + ')' : '  (faltan ' + (s.u - suma) + ')'), CW / 2, 96, 30, ok ? '#7dff9a' : pasado ? '#ff8a7a' : '#ffe27a');
      pared(g, 0, 165, x0 - 8, 62); pared(g, x0 + s.u * cell + 8, 165, CW - (x0 + s.u * cell + 8), 62);
      g.fillStyle = 'rgba(5,2,20,.6)'; g.fillRect(x0 - 8, 165, s.u * cell + 16, 62);
      g.save(); g.setLineDash([6, 5]); g.strokeStyle = 'rgba(255,226,122,.8)'; g.lineWidth = 2; for (let i = 0; i < s.u; i++) g.strokeRect(x0 + i * cell + 2, yS, cell - 4, H); g.restore();
      let px = x0; s.caj = [];
      s.usadas.forEach((i, k) => { const v = s.piezas[i], w = v * cell; if (!dibImg(g, MAPA_CANA[v], px + 1, yS, w - 2, H)) { g.fillStyle = '#6faa3a'; g.fillRect(px + 1, yS, w - 2, H); } texto(g, String(v), px + w / 2, yS + H / 2, 30, '#fff'); s.caj.push({ x: px, y: yS, w, h: H, tipo: 'puesta', k }); px += w; });
      if (ok) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(125,255,154,' + (.12 + .08 * Math.sin(t * 6)) + ')'; g.fillRect(x0, yS - 6, s.u * cell, H + 12); g.restore(); }
      texto(g, ok ? 'Ahora toca ¡CRUZAR!' : 'Toca una caña para ponerla', CW / 2, 250, 23, '#e4dbff');
      let tx = 36, ty = 276; s.piezas.forEach((v, i) => {
        const w = v * cell; if (tx + w > CW - 30) { tx = 36; ty += H + 12; } const usada = s.usadas.indexOf(i) >= 0;
        if (!dibImg(g, MAPA_CANA[v], tx, ty, w, H, usada ? .2 : 1)) { g.fillStyle = usada ? 'rgba(111,170,58,.25)' : '#6faa3a'; g.fillRect(tx, ty, w, H); }
        if (!usada) texto(g, String(v), tx + w / 2, ty + H / 2, 30, '#fff');
        if (s.pista && s.pista.i === i && t < s.pista.hasta && !usada) { g.save(); g.strokeStyle = 'rgba(255,226,122,' + (.55 + .45 * Math.sin(t * 10)) + ')'; g.lineWidth = 4; g.shadowColor = '#ffe27a'; g.shadowBlur = 12; g.strokeRect(tx - 4, ty - 4, w + 8, H + 8); g.restore(); }
        s.caj.push({ x: tx, y: ty - 5, w, h: H + 10, tipo: 'caña', i, usada }); tx += w + 16;
      });
    },
    clic(s, x, y) {
      const h = s.caj.find(q => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h); if (!h || s.fin) return;
      if (h.tipo === 'caña' && !h.usada) { s.usadas.push(h.i); sfx('paso'); const su = this.suma(s); decir(su > s.u ? 'Te pasaste por ' + (su - s.u) + ': quita una caña' : su === s.u ? '¡Justo! Pulsa CRUZAR' : 'Llevas ' + su + ' de ' + s.u); }
      else if (h.tipo === 'puesta') { s.usadas.splice(h.k, 1); sfx('paso'); decir('Quitaste una caña'); }
      refrescarBotones();
    },
    pista(s) {
      if (s.fin) return; contarPista(s); const p = RL().pistaPuente({ u: s.u, piezas: s.piezas }, s.usadas);
      if (p.tipo === 'listo') decir('¡Ya mide justo! Pulsa CRUZAR'); else if (p.tipo === 'quitar') { decir('Pista: con lo que pusiste ya no se puede llegar. Quita una caña'); sfx('error'); }
      else { s.pista = { i: p.i, hasta: ahora() + 3.5 }; decir('Pista: la caña que brilla te sirve'); }
    },
    tecla(s, code) { if (code === 'Enter' || code === 'Space') cruzar(); else if (code === 'Backspace' || code === 'KeyZ') { s.usadas.pop(); refrescarBotones(); } else if (code === 'KeyR') { s.usadas = []; refrescarBotones(); } },
    botones(s) { const su = this.suma(s); return [{ t: '✔ ¡CRUZAR!', f: cruzar, off: su !== s.u || s.usadas.length < 2 }, { t: '↩ Quitar última', f: () => { s.usadas.pop(); refrescarBotones(); }, sec: 1, off: !s.usadas.length }, { t: '⟲ Vaciar', f: () => { s.usadas = []; refrescarBotones(); }, sec: 1, off: !s.usadas.length }, { t: '💡 Pista', f: () => this.pista(s), sec: 1 }]; }
  };
  function cruzar() {
    if (!st || st.fin || def !== PUENTE) return; const su = PUENTE.suma(st);
    if (su !== st.u || st.usadas.length < 2) { contarError(st); decir(su < st.u ? 'Todavía no llega: faltan ' + (st.u - su) : 'Te pasaste por ' + (su - st.u)); sfx('error'); return; }
    const rr = st.r, sel = st.usadas.slice(); st.fin = performance.now(); st.accion = () => api.armar(rr, sel); sfx('acierto'); decir('¡El puente se arma!'); refrescarBotones();
  }

  // =====================================================================================================
  // ESTANQUE DE PIEDRAS (Sokoban): empuja rocas hasta rellenar los estanques
  // =====================================================================================================
  const ESTANQUE = {
    titulo: '🪨 ESTANQUE DE PIEDRAS',
    ayuda: 'Empuja las rocas contra el agua para rellenarla. Solo se empuja (no se jala) y el agua no se pisa. Flechas o toca el tablero. ¿Te atoraste? Deshacer o Reiniciar.',
    init(s, r) { const RLg = RL(); s.etapa = r.etapa || 0; s.total = r.etapas || RLg.SOKOBAN_TIERS.length; s.niv = RLg.tableroSoko(s.etapa, (r.vs || [])[s.etapa]); s.sk = RLg.sokoNuevo(s.niv); s.hist = []; },
    medidas(s) { const k = s.sk, t = Math.min(76, Math.floor((CW - 40) / k.w), Math.floor((CH - 64) / k.h)); return { t, ox: Math.round((CW - k.w * t) / 2), oy: 48 + Math.round((CH - 60 - k.h * t) / 2) }; },
    pintar(g, s, t) {
      fondo(g); const k = s.sk, M = this.medidas(s), T = M.t, cel = (x, y) => [M.ox + x * T, M.oy + y * T]; const kc = (x, y) => x + ',' + y;
      for (let y = 0; y < k.h; y++) for (let x = 0; x < k.w; x++) {   // una losa de piedra pintada bajo cada casilla
        if (k.muros.has(kc(x, y))) continue; const [px, py] = cel(x, y);
        if (dibImg(g, 'losa', px - 1, py - 1, T + 2, T + 2)) { if ((x + y) % 2) { g.fillStyle = 'rgba(20,20,80,.15)'; g.fillRect(px + 3, py + 3, T - 6, T - 6); } } else losaCelda(g, px, py, T, (x + y) % 2 ? '#7b8493' : '#838c9b');
      }
      k.pozos.forEach(q => {
        const [x, y] = q.split(',').map(Number), [px, py] = cel(x, y), lleno = k.rellenos.has(q);
        if (!dibImg(g, lleno ? 'estanque_lleno' : 'estanque_vacio', px - 2, py - 2, T + 4, T + 4)) { g.fillStyle = lleno ? '#6a7a8a' : '#2a6cb0'; g.fillRect(px, py, T, T); }
        if (!lleno) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .18 + .12 * Math.sin(t * 3 + px); g.fillStyle = '#7fe3ff'; g.beginPath(); g.ellipse(px + T / 2, py + T / 2, T * .28, T * .18, 0, 0, 7); g.fill(); g.restore(); }
      });
      const obj = []; k.muros.forEach(q => { const [x, y] = q.split(',').map(Number); obj.push({ y, tipo: 'm', x }); }); k.rocas.forEach(q => { const [x, y] = q.split(',').map(Number); obj.push({ y: y + .01, tipo: 'r', x }); }); obj.push({ y: k.y + .02, tipo: 'p', x: k.x });
      obj.sort((a, b) => a.y - b.y).forEach(o => {
        const [px, py] = cel(o.x, Math.floor(o.y));
        if (o.tipo === 'm') { sombra(g, px + T / 2, py + T * .93, T * .42, T * .12); const m = img('pilar_runas'); if (m) { const w = T * 1.05, h = m.height * w / m.width; g.drawImage(m, px + (T - w) / 2, py + T - h + 4, w, h); } else pared(g, px, py, T, T); }
        else if (o.tipo === 'r') { sombra(g, px + T / 2, py + T * .9, T * .38, T * .11); const n = (o.x + Math.floor(o.y)) % 2 ? 'roca_musgo' : 'roca', m = img(n); if (m) { const w = T * .98, h = m.height * w / m.width; g.drawImage(m, px + (T - w) / 2, py + T - h + 2, w, h); } else { g.fillStyle = '#8a8f98'; g.beginPath(); g.arc(px + T / 2, py + T / 2, T * .4, 0, 7); g.fill(); } }
        else ficha(g, px, py, T, t, !!s.fin);
      });
      if (s.pista && t < s.pista.hasta) {   // flecha de pista: el botón de flecha del juego, latiendo hacia donde hay que empujar
        const [px, py] = cel(k.x, k.y), d = s.pista.d, off = Math.sin(t * 9) * 5, m = img('b_der'), ax = px + T / 2 + d[0] * (T * .92 + off), ay = py + T / 2 + d[1] * (T * .92 + off);
        if (m) { const w = T * .6, h = w * m.height / m.width; g.save(); g.translate(ax, ay); g.rotate(Math.atan2(d[1], d[0])); g.shadowColor = '#ffe27a'; g.shadowBlur = 16; g.drawImage(m, -w / 2, -h / 2, w, h); g.restore(); }
        else texto(g, d[0] > 0 ? '▶' : d[0] < 0 ? '◀' : d[1] > 0 ? '▼' : '▲', ax, ay, Math.round(T * .6), '#ffe27a');
      }
      pildoras(g, [{ ico: 'insignia', l: 'ETAPA', v: (s.etapa + 1) + '/' + s.total }, { ico: 'gema_azul', l: 'ESTANQUES', v: k.rellenos.size + '/' + k.pozos.size }, { l: 'PASOS', v: String(k.pasos) }], 24);
    },
    mover(s, dx, dy) {
      if (s.fin) return; const RLg = RL(), antes = RLg.sokoCopia(s.sk), res = RLg.sokoMover(s.sk, dx, dy);
      if (!res.ok) { if (res.agua) { contarError(s); decir('¡El agua no se pisa! Empuja una roca para rellenarla'); sfx('error'); } return; }
      s.hist.push(antes); if (s.hist.length > 400) s.hist.shift(); sfx(res.relleno ? 'acierto' : 'paso');
      if (res.relleno) { decir('¡Estanque relleno!'); const M = this.medidas(s); chispas(M.ox + (s.sk.x + dx + .5) * M.t, M.oy + (s.sk.y + dy + .5) * M.t, 18, { flash: 1, tam: M.t * 2 }); }
      if (RLg.sokoResuelto(s.sk)) {
        s.fin = performance.now(); const ult = s.etapa + 1 >= s.total; decir(ult ? '¡Todos los estanques rellenos!' : '¡Etapa superada! Viene una más difícil');
        s.accion = () => { s.r.etapa = s.etapa + 1; if (ult) api.resolver(s.r); else { P._siguiente(); } }; if (!ult) s.noCierra = true;
      }
      refrescarBotones();
    },
    pista(s) {
      if (s.fin) return; contarPista(s); const c = RL().sokoCamino(s.sk);
      if (!c) { decir('Pista: esta posición ya no tiene salida. Usa Deshacer o Reiniciar'); sfx('error'); return; } if (!c.dir) return;
      s.pista = { d: c.dir, hasta: ahora() + 3 }; decir('Pista: mueve hacia ' + (c.dir[0] > 0 ? 'la derecha' : c.dir[0] < 0 ? 'la izquierda' : c.dir[1] > 0 ? 'abajo' : 'arriba') + ' (faltan ' + c.pasos + ' pasos)');
    },
    deshacer(s) { if (s.fin || !s.hist.length) return; s.sk = s.hist.pop(); sfx('paso'); refrescarBotones(); },
    reiniciar(s) { if (s.fin) return; contarError(s); s.sk = RL().sokoNuevo(s.niv); s.hist = []; decir('Tablero reiniciado'); refrescarBotones(); },
    clic(s, x, y) {
      const M = this.medidas(s), cx0 = Math.floor((x - M.ox) / M.t), cy0 = Math.floor((y - M.oy) / M.t); if (cx0 < 0 || cy0 < 0 || cx0 >= s.sk.w || cy0 >= s.sk.h) return;
      const dx = cx0 - s.sk.x, dy = cy0 - s.sk.y; if (!dx && !dy) return; if (Math.abs(dx) >= Math.abs(dy)) this.mover(s, Math.sign(dx), 0); else this.mover(s, 0, Math.sign(dy));
    },
    tecla(s, code) {
      if (code === 'ArrowLeft' || code === 'KeyA') this.mover(s, -1, 0); else if (code === 'ArrowRight' || code === 'KeyD') this.mover(s, 1, 0);
      else if (code === 'ArrowUp' || code === 'KeyW') this.mover(s, 0, -1); else if (code === 'ArrowDown' || code === 'KeyS') this.mover(s, 0, 1);
      else if (code === 'KeyZ' || code === 'Backspace') this.deshacer(s); else if (code === 'KeyR') this.reiniciar(s);
    },
    botones(s) { return [{ t: '◀', f: () => this.mover(s, -1, 0), pad: 1 }, { t: '▲', f: () => this.mover(s, 0, -1), pad: 1 }, { t: '▼', f: () => this.mover(s, 0, 1), pad: 1 }, { t: '▶', f: () => this.mover(s, 1, 0), pad: 1 }, { t: '↩ Deshacer', f: () => this.deshacer(s), sec: 1, off: !s.hist.length }, { t: '⟲ Reiniciar', f: () => this.reiniciar(s), sec: 1 }, { t: '💡 Pista', f: () => this.pista(s), sec: 1 }]; }
  };

  // =====================================================================================================
  // SANTUARIO DE ESPEJOS: toca los espejos para girarlos y lleva el rayo a todos los cristales
  // =====================================================================================================
  const ESPEJOS = {
    titulo: '🔆 SANTUARIO DE ESPEJOS',
    ayuda: 'El farol lanza un rayo hacia la derecha. Toca un espejo para girarlo ( / o \\ ). El rayo rebota en los espejos y se detiene en los pilares. ¡Enciende TODOS los cristales!',
    init(s, r) { const RLg = RL(); s.etapa = r.etapa || 0; s.total = r.etapas || RLg.ESPEJOS_TIERS.length; s.niv = RLg.tableroEspejos(s.etapa, (r.vs || [])[s.etapa]); s.o = s.niv.espejos.map(m => m.o); s.sel = 0; s.tr = RLg.trazar(s.niv, s.o); },
    medidas(s) { const n = s.niv, t = Math.min(80, Math.floor((CW - 40) / n.w), Math.floor((CH - 64) / n.h)); return { t, ox: Math.round((CW - n.w * t) / 2), oy: 46 + Math.round((CH - 58 - n.h * t) / 2) }; },
    pintar(g, s, t) {
      fondo(g); const n = s.niv, M = this.medidas(s), T = M.t, cc = (x, y) => [M.ox + x * T, M.oy + y * T];
      for (let y = 0; y < n.h; y++) for (let x = 0; x < n.w; x++) { const [px, py] = cc(x, y); if (dibImg(g, 'losa', px - 1, py - 1, T + 2, T + 2)) { if ((x + y) % 2) { g.fillStyle = 'rgba(20,20,80,.18)'; g.fillRect(px + 3, py + 3, T - 6, T - 6); } } else losaCelda(g, px, py, T, (x + y) % 2 ? '#5b667b' : '#626e84'); }
      // rayo (debajo de los objetos pero encima del suelo)
      const tr = s.tr, pts = []; const e = cc(n.emisor.x, n.emisor.y); pts.push([e[0] + T / 2, e[1] + T / 2]);
      tr.celdas.forEach(q => { const p = cc(q.x, q.y); pts.push([p[0] + T / 2, p[1] + T / 2]); });
      if (tr.celdas.length) { const q = tr.celdas[tr.celdas.length - 1], p = cc(q.x, q.y); pts.push([p[0] + T / 2 + q.s[0] * T / 2, p[1] + T / 2 + q.s[1] * T / 2]); }
      g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.shadowColor = '#ffd23c'; g.shadowBlur = 16; g.strokeStyle = 'rgba(255,214,70,.9)'; g.lineWidth = Math.max(6, T * .13); g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke();
      g.shadowBlur = 0; g.strokeStyle = '#fffbe0'; g.lineWidth = Math.max(2, T * .04); g.stroke(); g.restore();
      const dib1 = (nom, x, y, esc) => { const [px, py] = cc(x, y), m = img(nom); if (m) { const w = T * (esc || 1), h = m.height * w / m.width; g.drawImage(m, px + (T - w) / 2, py + T - h + 2, w, h); return true; } return false; };
      if (!dib1('emisor', n.emisor.x, n.emisor.y, 1.05)) { const [px, py] = cc(n.emisor.x, n.emisor.y); g.fillStyle = '#c9a23c'; g.fillRect(px + 8, py + 8, T - 16, T - 16); }
      n.bloques.forEach(b => { if (!dib1('pilar_bloq', b.x, b.y, 1)) { const [px, py] = cc(b.x, b.y); pared(g, px + 6, py + 6, T - 12, T - 12); } });
      n.cristales.forEach((q, i) => { const on = tr.encendidos.has(i); if (!dib1(on ? 'cristal_on' : 'cristal_off', q.x, q.y, 1)) { const [px, py] = cc(q.x, q.y); g.fillStyle = on ? '#ffd23c' : '#9aa5b1'; g.beginPath(); g.arc(px + T / 2, py + T / 2, T * .3, 0, 7); g.fill(); } });
      n.espejos.forEach((m, i) => { const sel = i === s.sel, pis = s.pista && s.pista.i === i && t < s.pista.hasta; if (!dib1(s.o[i] === 0 ? 'espejo_a' : 'espejo_b', m.x, m.y, 1)) { const [px, py] = cc(m.x, m.y); g.save(); g.strokeStyle = '#9fd4ff'; g.lineWidth = 6; g.beginPath(); if (s.o[i] === 0) { g.moveTo(px + 10, py + T - 10); g.lineTo(px + T - 10, py + 10); } else { g.moveTo(px + 10, py + 10); g.lineTo(px + T - 10, py + T - 10); } g.stroke(); g.restore(); }
        const [px, py] = cc(m.x, m.y); g.save(); g.strokeStyle = pis ? 'rgba(255,226,122,' + (.6 + .4 * Math.sin(t * 10)) + ')' : sel ? '#ffffff' : 'rgba(255,226,122,' + (.35 + .25 * Math.sin(t * 4 + i)) + ')'; g.lineWidth = pis ? 6 : sel ? 4 : 2; if (pis) { g.shadowColor = '#ffe27a'; g.shadowBlur = 14; } g.setLineDash(sel || pis ? [] : [5, 5]); g.strokeRect(px + 3, py + 3, T - 6, T - 6); g.restore(); });
      pildoras(g, [{ ico: 'insignia', l: 'ETAPA', v: (s.etapa + 1) + '/' + s.total }, { ico: 'cristal_on', l: 'CRISTALES', v: tr.encendidos.size + '/' + n.cristales.length }], 24);
    },
    girar(s, i) {
      if (s.fin || i < 0 || i >= s.o.length) return; const RLg = RL(); s.o[i] ^= 1; s.sel = i; s.tr = RLg.trazar(s.niv, s.o); sfx('paso');
      if (RLg.espejosResuelto(s.niv, s.o)) {
        s.fin = performance.now(); const ult = s.etapa + 1 >= s.total; sfx('acierto'); decir(ult ? '¡Todos los cristales encendidos!' : '¡Cristal encendido! Viene un tablero más difícil');
        s.accion = () => { s.r.etapa = s.etapa + 1; if (ult) api.resolver(s.r); else P._siguiente(); }; if (!ult) s.noCierra = true;
      } else decir(s.tr.encendidos.size ? 'Vas bien: ' + s.tr.encendidos.size + ' de ' + s.niv.cristales.length + ' cristales' : 'El rayo todavía no llega a un cristal');
      refrescarBotones();
    },
    clic(s, x, y) { const M = this.medidas(s), cx0 = Math.floor((x - M.ox) / M.t), cy0 = Math.floor((y - M.oy) / M.t), i = s.niv.espejos.findIndex(m => m.x === cx0 && m.y === cy0); if (i >= 0) this.girar(s, i); },
    tecla(s, code) {
      const n = s.o.length; if (code === 'ArrowRight' || code === 'KeyD' || code === 'ArrowDown' || code === 'KeyS') { s.sel = (s.sel + 1) % n; }
      else if (code === 'ArrowLeft' || code === 'KeyA' || code === 'ArrowUp' || code === 'KeyW') { s.sel = (s.sel + n - 1) % n; }
      else if (code === 'Space' || code === 'Enter') this.girar(s, s.sel); else if (code === 'KeyR') this.reiniciar(s);
    },
    pista(s) { if (s.fin) return; contarPista(s); const i = RL().espejosPista(s.niv, s.o); if (i < 0) return; s.sel = i; s.pista = { i, hasta: ahora() + 3.5 }; decir('Pista: prueba girar el espejo que brilla'); },
    reiniciar(s) { if (s.fin) return; contarError(s); s.o = s.niv.espejos.map(m => m.o); s.tr = RL().trazar(s.niv, s.o); decir('Espejos como al inicio'); refrescarBotones(); },
    botones(s) { return [{ t: '↻ Girar el espejo marcado', f: () => this.girar(s, s.sel) }, { t: '⟲ Reiniciar', f: () => this.reiniciar(s), sec: 1 }, { t: '💡 Pista', f: () => this.pista(s), sec: 1 }]; }
  };

  // =====================================================================================================
  // BALANZA DEL DOJO: tabla × k en un plato; pesas de 1, 2, 5 y 10 en el otro
  // =====================================================================================================
  const BALANZA = {
    titulo: '⚖️ BALANZA DEL DOJO',
    ayuda: 'En el plato izquierdo hay {k} monedas de {tabla}. Pon pesas en el plato derecho hasta EQUILIBRAR la balanza. Las pesas son limitadas: piensa cuáles usar.',
    init(s, r) { s.plan = r.plan; s.der = []; s.ang = -.2; s.cajas = []; },
    suma(s) { return s.der.reduce((a, v) => a + v, 0); },
    pintar(g, s, t) {
      fondo(g); const pl = s.plan, izq = pl.tabla * pl.k, der = this.suma(s), dif = izq - der, objAng = clamp(-dif * .018, -.24, .24) * (dif === 0 ? 0 : 1);
      s.ang += (objAng - s.ang) * .12; const L = 195, px = CW / 2, py = 100, cs = Math.cos(s.ang), sn = Math.sin(s.ang);
      const sop = img('bal_soporte'); if (sop) { const w = 130, h = sop.height * w / sop.width; g.drawImage(sop, px - w / 2, py - 40, w, h); }
      const br = img('bal_brazo'); g.save(); g.translate(px, py); g.rotate(s.ang); if (br) g.drawImage(br, -L - 14, -26, 2 * L + 28, (2 * L + 28) * br.height / br.width); else { g.fillStyle = '#b8862e'; g.fillRect(-L, -6, 2 * L, 12); } g.restore();
      const plato = (nom, ex, ey) => { const m = img(nom), w = 132, h = m ? m.height * w / m.width : 160; if (m) g.drawImage(m, ex - w / 2, ey - 8, w, h); return ey - 8 + h * .8; };
      const ly = plato('bal_plato_i', px - L * cs, py - L * sn), ry = plato('bal_plato_d', px + L * cs, py + L * sn);
      // monedas del plato izquierdo
      for (let i = 0; i < pl.k; i++) { const fila = i < 4 ? 0 : 1, col = fila ? i - 4 : i, n = fila ? pl.k - 4 : Math.min(4, pl.k), x = px - L * cs + (col - (n - 1) / 2) * 32, y = ly - 12 - fila * 30; g.save(); g.fillStyle = '#e0b030'; g.strokeStyle = '#7a5a10'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 15, 0, 7); g.fill(); g.stroke(); g.restore(); texto(g, String(pl.tabla), x, y + 1, 15, '#4a2e00'); }
      texto(g, pl.tabla + ' × ' + pl.k + ' = ?', px - L * cs, ly + 22, 20, '#ffe27a');
      // pesas puestas en el plato derecho (se quitan tocándolas)
      s.cajas = []; const ancho = v => ({ 1: 38, 2: 46, 5: 54, 10: 62 }[v]); let acum = 0; s.der.forEach(v => acum += ancho(v) * .72);
      let x = px + L * cs - acum / 2; s.der.forEach((v, i) => { const w = ancho(v), m = img('pesa_' + v), h = m ? m.height * w / m.width : w, aw = w * .72; if (m) g.drawImage(m, x + (aw - w) / 2, ry - h + 6, w, h); s.cajas.push({ x: x - 4, y: ry - h, w: aw + 8, h, tipo: 'puesta', i }); x += aw; });
      texto(g, 'Plato derecho: ' + der, px + L * cs, ry + 20, 20, dif === 0 ? '#7dff9a' : '#fff');
      if (dif === 0) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(125,255,154,' + (.12 + .08 * Math.sin(t * 6)) + ')'; g.fillRect(0, 0, CW, CH); g.restore(); texto(g, '¡EQUILIBRIO!', px, 26, 30, '#7dff9a'); }
      else texto(g, dif > 0 ? 'Falta peso a la derecha' : 'Te pasaste de peso', px, 26, 20, dif > 0 ? '#ffe27a' : '#ff8a7a');
      // existencias
      RL().PESAS.forEach((v, k) => {
        const usadas = s.der.filter(q => q === v).length, quedan = pl.stock[v] - usadas, bx = CW / 2 + (k - 1.5) * 150, w = ancho(v) * 1.4, m = img('pesa_' + v), h = m ? m.height * w / m.width : w, by = 420;
        if (m) { g.save(); g.globalAlpha = quedan > 0 ? 1 : .25; g.drawImage(m, bx - w / 2, by - h, w, h); g.restore(); }
        texto(g, '×' + quedan, bx + w / 2 + 18, by - 14, 18, quedan > 0 ? '#ffe27a' : 'rgba(255,255,255,.4)'); s.cajas.push({ x: bx - w / 2 - 6, y: by - h - 6, w: w + 12, h: h + 12, tipo: 'pesa', v, quedan });
        if (s.pista && s.pista.v === v && t < s.pista.hasta) { g.save(); g.strokeStyle = 'rgba(255,226,122,' + (.55 + .45 * Math.sin(t * 10)) + ')'; g.lineWidth = 4; g.shadowColor = '#ffe27a'; g.shadowBlur = 12; g.strokeRect(bx - w / 2 - 6, by - h - 6, w + 12, h + 12); g.restore(); }
      });
    },
    poner(s, v) {
      if (s.fin) return; const usadas = s.der.filter(q => q === v).length; if (usadas >= s.plan.stock[v]) { decir('Ya no quedan pesas de ' + v); sfx('error'); return; }
      s.der.push(v); sfx('paso'); const su = this.suma(s), tot = s.plan.tabla * s.plan.k;
      if (su === tot) { s.fin = performance.now(); sfx('acierto'); decir('¡Equilibrio! ' + s.plan.tabla + ' × ' + s.plan.k + ' = ' + tot + ' y usaste ' + s.der.length + ' pesas'); s.accion = () => api.resolver(s.r); }
      else { if (su > tot) contarError(s); decir(su > tot ? 'Te pasaste por ' + (su - tot) : 'Llevas ' + su + ' en el plato derecho'); } refrescarBotones();
    },
    clic(s, x, y) {
      const h = s.cajas.find(q => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h); if (!h || s.fin) return;
      if (h.tipo === 'pesa') this.poner(s, h.v); else if (h.tipo === 'puesta') { s.der.splice(h.i, 1); sfx('paso'); decir('Quitaste una pesa'); refrescarBotones(); }
    },
    pista(s) {
      if (s.fin) return; contarPista(s); const p = RL().pistaBalanza(s.plan, s.der);
      if (p.tipo === 'quitar') { decir('Pista: con lo que hay ya no se puede equilibrar. Quita la última pesa'); sfx('error'); }
      else if (p.tipo === 'pesa') { s.pista = { v: p.v, hasta: ahora() + 3.5 }; decir('Pista: pon una pesa de ' + p.v + ' (la que brilla)'); }
    },
    tecla(s, code) { const m = { Digit1: 1, Digit2: 2, Digit3: 5, Digit4: 10, Numpad1: 1, Numpad2: 2, Numpad3: 5, Numpad4: 10 }[code]; if (m) this.poner(s, m); else if (code === 'Backspace' || code === 'KeyZ') { s.der.pop(); refrescarBotones(); } else if (code === 'KeyR') { s.der = []; refrescarBotones(); } },
    botones(s) { return [{ t: '↩ Quitar última', f: () => { if (!s.fin) { s.der.pop(); refrescarBotones(); } }, sec: 1, off: !s.der.length }, { t: '⟲ Vaciar plato', f: () => { if (!s.fin) { s.der = []; refrescarBotones(); } }, sec: 1, off: !s.der.length }, { t: '💡 Pista', f: () => this.pista(s), sec: 1 }]; }
  };

  // =====================================================================================================
  // CAMINO DE LAS LOSAS (eje Z): Sakura camina en 8 direcciones por una sala de losas con números y pisa solo las de la regla, en orden
  // =====================================================================================================
  const LOSASZ = {
    titulo: '🧭 CAMINO DE LAS LOSAS',
    ayuda: 'Camina con las flechas o WASD (o toca el suelo). Pisa SOLO las losas de la regla, en orden. Si pisas una equivocada vuelves a la última buena.',
    init(s, r) {
      s.etapa = r.etapa || 0; s.total = r.plan.etapas.length; s.et = r.plan.etapas[s.etapa]; s.prog = 0; const et = s.et;
      const TW = Math.min(124, Math.floor((CW - 50) / et.w)), TH = Math.min(Math.round(TW * .62), Math.floor((CH - 128) / et.h)); s.TW = TW; s.TH = TH; s.ox = Math.round((CW - et.w * TW) / 2); s.oy = 116;
      s.px = (et.inicio % et.w) + .5; s.py = Math.floor(et.inicio / et.w) + .5; s.sec = 0; s.cur = et.inicio; s.hechas = []; s.obj = null; s.marcha = 0; s.flash = null; s.aturdida = 0; s.parp = 0; s.sp = Math.max(46, Math.min(112, TH * 1.8));
    },
    celdaDe(s, px, py) { const fx = px - Math.floor(px), fy = py - Math.floor(py); if (Math.abs(fx - .5) > .38 || Math.abs(fy - .5) > .38) return -1; return Math.floor(py) * s.et.w + Math.floor(px); },
    paso(s, dt, t) {
      if (s.fin) return; const et = s.et, tk = P.teclas || {}; s.aturdida = Math.max(0, s.aturdida - dt);
      let dx = (tk.ArrowRight || tk.KeyD ? 1 : 0) - (tk.ArrowLeft || tk.KeyA ? 1 : 0), dy = (tk.ArrowDown || tk.KeyS ? 1 : 0) - (tk.ArrowUp || tk.KeyW ? 1 : 0), mov = false;
      if (s.aturdida > 0) { dx = 0; dy = 0; s.obj = null; }
      else if (dx || dy) { s.obj = null; } else if (s.obj) { const ex = s.obj.x - s.px, ey = s.obj.y - s.py, d = Math.hypot(ex, ey); if (d < .06) s.obj = null; else { dx = ex / d; dy = ey / d; } }
      if (dx || dy) { const m = Math.hypot(dx, dy), v = 2.5 * dt; dx /= m; dy /= m; s.px = clamp(s.px + dx * v, .22, et.w - .22); s.py = clamp(s.py + dy * v, .22, et.h - .22); mov = true; s.marcha += v; s.sec = ((Math.round(Math.atan2(dx, -dy) / (Math.PI / 4)) % 8) + 8) % 8; }
      s.mueve = mov; const cur = this.celdaDe(s, s.px, s.py);
      if (cur >= 0 && cur !== s.cur) {
        s.cur = cur; const RLg = RL(), r = RLg.losasPisar(et, s.prog, cur);
        if (r.res === 'ok') {
          s.prog = r.prog; s.hechas.push(cur); sfx(s.prog >= et.n ? 'acierto' : 'paso'); decir('¡Bien! ' + et.celdas[cur] + (s.prog < et.n ? ' · ahora, ¿cuál sigue?' : ' · ¡completaste el camino!'));
          if (s.prog >= et.n) { s.fin = performance.now(); const ult = s.etapa + 1 >= s.total; s.accion = () => { s.r.etapa = s.etapa + 1; if (ult) api.resolver(s.r); else P._siguiente(); }; if (!ult) s.noCierra = true; }
          refrescarBotones();
        } else if (r.res === 'mal') {
          contarError(s); sfx('error'); s.flash = { i: cur, hasta: t + .9 }; s.aturdida = .55; s.obj = null; const ref = RLg.losasRefugio(et, s.prog); s.px = (ref % et.w) + .5; s.py = Math.floor(ref / et.w) + .5; s.cur = ref;
          decir('¡' + et.celdas[cur] + ' no es! Vuelves a la última losa buena. Piensa: ¿qué número sigue?');
        }
      }
    },
    pos(s, gx, gy) { return [s.ox + gx * s.TW, s.oy + gy * s.TH]; },
    sprite(s, t) {   // sectores de 45° (0 espalda · 1 3/4 esp. der · 2 lado der · 3 3/4 frente der · 4 frente · 5 3/4 frente izq · 6 lado izq · 7 3/4 esp. izq)
      const V = ['vista_espalda', 'vista_tres_cuartos_der_espalda', 'vista_lado_der', 'vista_tres_cuartos_der_frente', 'vista_frente', 'vista_tres_cuartos_izq_frente', 'vista_lado_izq', 'vista_tres_cuartos_izq_espalda'], sec = s.sec;
      if (!s.mueve) return { n: V[sec], flip: false };
      const k = Math.floor(s.marcha * 5);
      if (sec === 2 || sec === 6) return { n: 'run_lado_0' + (1 + k % 8), flip: sec === 6 };
      if (sec === 0) return { n: 'espalda_correr_' + (k % 2 ? 'b' : 'a'), flip: false };
      if (sec === 4) return { n: 'frente_correr_' + (k % 2 ? 'b' : 'a'), flip: false };
      return { n: V[sec], flip: false, bote: Math.abs(Math.sin(s.marcha * 9)) * 4 };
    },
    pintar(g, s, t) {
      fondo(g); const et = s.et, TW = s.TW, TH = s.TH, RLg = RL(), sig = et.camino[s.prog];
      texto(g, 'Etapa ' + (s.etapa + 1) + '/' + s.total + ' · Losas ' + s.prog + '/' + et.n, CW / 2, 18, 17, '#ffe27a');
      texto(g, et.texto, CW / 2, 44, 15, '#c9b8ff');
      const vals = s.hechas.map(i => et.celdas[i]); texto(g, vals.length ? vals.join('  →  ') + '  →  ?' : 'Tu camino: ?', CW / 2, 70, 19, '#7dff9a');
      // suelo de la sala (un marco oscuro, y debajo las losas)
      g.fillStyle = 'rgba(8,4,28,.55)'; g.fillRect(s.ox - 8, s.oy - 8, et.w * TW + 16, et.h * TH + 16);
      for (let y = 0; y < et.h; y++) for (let x = 0; x < et.w; x++) {
        const i = y * et.w + x, px = s.ox + x * TW, py = s.oy + y * TH, hecha = s.hechas.indexOf(i) >= 0, ini = i === et.inicio, fl = s.flash && s.flash.i === i && t < s.flash.hasta;
        if (!dibImg(g, 'losa', px + 3, py + 2, TW - 6, TH - 4)) losaCelda(g, px, py, Math.min(TW, TH * 1.6), '#7d8795');
        g.save(); if (hecha || ini) { g.fillStyle = hecha ? 'rgba(80,255,130,.38)' : 'rgba(255,210,60,.28)'; g.fillRect(px + 3, py + 2, TW - 6, TH - 4); } if (fl) { g.fillStyle = 'rgba(255,60,50,' + (.55 * (s.flash.hasta - t) / .9 + .15) + ')'; g.fillRect(px + 3, py + 2, TW - 6, TH - 4); } g.restore();
        if (ini) texto(g, '⛩ INICIO', px + TW / 2, py + TH / 2, Math.round(TH * .32), '#ffe27a');
        else texto(g, String(et.celdas[i]), px + TW / 2, py + TH / 2 + 1, Math.round(TH * (hecha ? .5 : .56)), hecha ? '#d8ffe0' : fl ? '#ffd0c8' : '#ffffff');
      }
      if (s.pista && t < s.pista.hasta && sig !== undefined) { const px = s.ox + (sig % et.w) * TW, py = s.oy + Math.floor(sig / et.w) * TH; g.save(); g.strokeStyle = 'rgba(255,226,122,' + (.6 + .4 * Math.sin(t * 10)) + ')'; g.lineWidth = 4; g.shadowColor = '#ffe27a'; g.shadowBlur = 14; g.strokeRect(px + 4, py + 3, TW - 8, TH - 6); g.restore(); }
      if (s.obj) { const [ox, oy] = this.pos(s, s.obj.x, s.obj.y); g.save(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; g.beginPath(); g.ellipse(ox, oy, 11, 5, 0, 0, 7); g.stroke(); g.restore(); }
      // Sakura (sprites de assets/characters/sakura_persp, los mismos que usa el Nivel 6)
      const [sx, sy] = this.pos(s, s.px, s.py); g.save(); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(sx, sy, s.sp * .17, s.sp * .06, 0, 0, 7); g.fill(); g.restore();
      const sp = this.sprite(s, t), m = img('sk_' + sp.n);
      if (m && m.ax !== undefined) { const k = s.sp / 492, w = m.width * k, h = m.height * k, bote = sp.bote || 0; g.save(); g.translate(sx, sy - bote); if (s.aturdida > 0 && Math.floor(t * 14) % 2) g.globalAlpha = .45; if (sp.flip) g.scale(-1, 1); g.drawImage(m, -m.ax * k, -m.ay * k, w, h); g.restore(); }
      else { g.save(); g.font = Math.round(s.sp * .7) + 'px serif'; g.textAlign = 'center'; g.textBaseline = 'bottom'; g.fillText('🥷', sx, sy + 4); g.restore(); }
    },
    clic(s, x, y) { if (s.fin) return; const et = s.et; s.obj = { x: clamp((x - s.ox) / s.TW, .25, et.w - .25), y: clamp((y - s.oy) / s.TH, .25, et.h - .25) }; },
    mover(s, dx, dy) { if (s.fin) return; s.obj = { x: clamp(s.px + dx * .95, .25, s.et.w - .25), y: clamp(s.py + dy * .95, .25, s.et.h - .25) }; },
    pista(s) {
      if (s.fin) return; contarPista(s); const et = s.et, sig = et.camino[s.prog]; s.pista = { hasta: ahora() + 3.5 };
      decir('Pista: ' + (s.prog ? 'mira los números que ya pisaste (' + s.hechas.map(i => et.celdas[i]).join(', ') + ') y busca el que sigue. La losa que brilla es la buena.' : 'el primer número de la regla es ' + RL().losasValor(et.regla, 0) + '. La losa que brilla es la buena.'));
    },
    tecla(s, code) { if (code === 'KeyH') this.pista(s); },
    botones(s) { return [{ t: '◀', f: () => this.mover(s, -1, 0), pad: 1 }, { t: '▲', f: () => this.mover(s, 0, -1), pad: 1 }, { t: '▼', f: () => this.mover(s, 0, 1), pad: 1 }, { t: '▶', f: () => this.mover(s, 1, 0), pad: 1 }, { t: '💡 Pista', f: () => this.pista(s), sec: 1 }]; }
  };

  // =====================================================================================================
  // TALLER DE SELLOS: completa tres secuencias (dibujos, suma constante y una regla más difícil)
  // =====================================================================================================
  const SECUENCIAS = {
    titulo: '📜 TALLER DE SELLOS',
    ayuda: 'Cada pergamino tiene un hueco. Descubre la regla y toca la opción que lo completa (o pulsa 1, 2, 3 o 4).',
    init(s, r) { s.etapa = r.etapa || 0; s.total = r.plan.length; s.q = r.plan[s.etapa]; s.mal = []; s.ok = false; s.caj = []; s.pistaN = 0; },
    pintar(g, s, t) {
      fondo(g); const q = s.q, n = q.items.length, cel = Math.min(78, Math.floor((CW - 60) / n)), x0 = Math.round((CW - n * cel) / 2), y0 = 92;
      texto(g, 'Pergamino ' + (s.etapa + 1) + '/' + s.total, CW / 2, 18, 17, '#ffe27a'); texto(g, q.titulo, CW / 2, 46, 20, '#ffffff');
      g.save(); g.fillStyle = 'rgba(232,214,168,.92)'; g.strokeStyle = '#8a5a2b'; g.lineWidth = 4; g.beginPath(); if (g.roundRect) g.roundRect(x0 - 14, y0 - 12, n * cel + 28, cel + 24, 14); else g.rect(x0 - 14, y0 - 12, n * cel + 28, cel + 24); g.fill(); g.stroke(); g.restore();
      q.items.forEach((v, i) => {
        const x = x0 + i * cel, hueco = i === q.hueco, lleno = hueco && s.ok;
        if (hueco && !s.ok) { g.save(); g.setLineDash([6, 5]); g.strokeStyle = 'rgba(138,90,43,' + (.6 + .4 * Math.sin(t * 5)) + ')'; g.lineWidth = 3; g.strokeRect(x + 4, y0 + 2, cel - 8, cel - 8); g.restore(); texto(g, '?', x + cel / 2, y0 + cel / 2 - 2, Math.round(cel * .6), '#8a5a2b'); return; }
        const val = lleno ? q.respuesta : v; this.ficha(g, q, val, x, y0, cel, lleno, t);
      });
      const no = q.opciones.length, ow = 120, gap = 22, ox = Math.round((CW - (no * ow + (no - 1) * gap)) / 2), oy = 218; s.caj = [];
      texto(g, s.ok ? '¡Sello completo!' : '¿Cuál completa el pergamino?', CW / 2, 196, 17, s.ok ? '#7dff9a' : '#c9b8ff');
      q.opciones.forEach((v, i) => {
        const x = ox + i * (ow + gap), mal = s.mal.indexOf(i) >= 0, ok = s.ok && i === q.correcta, pis = s.pista && s.pista.i === i && t < s.pista.hasta;
        g.save(); g.fillStyle = ok ? 'rgba(80,255,130,.3)' : mal ? 'rgba(255,70,60,.28)' : 'rgba(255,255,255,.09)'; g.strokeStyle = pis ? 'rgba(255,226,122,' + (.6 + .4 * Math.sin(t * 10)) + ')' : ok ? '#7dff9a' : mal ? '#ff7a6a' : 'rgba(255,201,60,.55)'; g.lineWidth = pis ? 5 : 3; g.beginPath(); if (g.roundRect) g.roundRect(x, oy, ow, 150, 14); else g.rect(x, oy, ow, 150); g.fill(); g.stroke(); g.restore();
        this.ficha(g, q, v, x + (ow - 84) / 2, oy + 22, 84, false, t, mal ? .35 : 1); texto(g, String(i + 1), x + 14, oy + 16, 15, 'rgba(255,255,255,.6)');
        s.caj.push({ x, y: oy, w: ow, h: 150, i });
      });
      if (s.ok) texto(g, q.explica, CW / 2, 400, 15, '#ffe27a');
    },
    ficha(g, q, v, x, y, cel, lleno, t, a) {
      g.save(); if (a !== undefined) g.globalAlpha = a;
      if (q.tipo === 'simbolos') { const bob = lleno ? Math.sin(t * 6) * 2 : 0; if (!dibImg(g, 'bur_' + v, x + 3, y + 3 + bob, cel - 6, cel - 6)) texto(g, String(v).slice(0, 3), x + cel / 2, y + cel / 2, 16, '#3a2410'); }
      else { g.fillStyle = lleno ? 'rgba(80,255,130,.5)' : 'rgba(255,255,255,.55)'; g.strokeStyle = '#8a5a2b'; g.lineWidth = 2; g.beginPath(); if (g.roundRect) g.roundRect(x + 4, y + 4, cel - 8, cel - 8, 10); else g.rect(x + 4, y + 4, cel - 8, cel - 8); g.fill(); g.stroke(); texto(g, String(v), x + cel / 2, y + cel / 2 + 1, String(v).length > 2 ? Math.round(cel * .36) : Math.round(cel * .46), '#3a2410'); }
      g.restore();
    },
    elegir(s, i) {
      if (s.fin || s.ok || s.mal.indexOf(i) >= 0 || i < 0 || i >= s.q.opciones.length) return;
      if (RL().secResuelve(s.q, i)) {
        s.ok = true; s.fin = performance.now(); const ult = s.etapa + 1 >= s.total; sfx('acierto'); decir('¡Correcto! ' + s.q.explica);
        s.accion = () => { s.r.etapa = s.etapa + 1; if (ult) api.resolver(s.r); else P._siguiente(); }; if (!ult) s.noCierra = true; s.fin += 1400;   // un respiro más largo para leer la regla
      } else { s.mal.push(i); contarError(s); sfx('error'); decir('Ese no encaja. Mira cómo cambia cada paso y prueba otra.'); }
      refrescarBotones();
    },
    clic(s, x, y) { const h = s.caj.find(q => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h); if (h) this.elegir(s, h.i); },
    pista(s) {
      if (s.fin) return; contarPista(s); s.pistaN++; const q = s.q;
      if (s.pistaN === 1) decir(q.tipo === 'simbolos' ? 'Pista: los dibujos se repiten en grupos. ¿Cuántos dibujos tiene cada grupo?' : 'Pista: mira cuánto cambia de un número al siguiente (la diferencia o cuántas veces crece).');
      else { s.pista = { i: q.correcta, hasta: ahora() + 3.5 }; decir('Pista: ' + q.explica + ' La opción que brilla completa el sello.'); }
    },
    tecla(s, code) { const m = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Numpad1: 0, Numpad2: 1, Numpad3: 2, Numpad4: 3 }[code]; if (m !== undefined) this.elegir(s, m); },
    botones(s) { return [{ t: '💡 Pista', f: () => this.pista(s), sec: 1 }]; }
  };

  // =====================================================================================================
  // POZO DE LOS FRASCOS: medir litros exactos con dos frascos sin marcas
  // =====================================================================================================
  const TV_ETIQ = { llenarA: '🪣 Llenar A', llenarB: '🪣 Llenar B', vaciarA: '💧 Vaciar A', vaciarB: '💧 Vaciar B', AaB: 'A ➜ B', BaA: 'B ➜ A' };
  const TRASVASE = {
    titulo: '🏺 POZO DE LOS FRASCOS',
    ayuda: 'Los frascos no tienen marcas. Llena, vacía o vierte de uno al otro (se detiene cuando uno se llena o el otro se vacía) hasta dejar EXACTAMENTE la meta en un frasco.',
    init(s, r) { const RLg = RL(); s.etapa = r.etapa || 0; s.total = r.etapas || RLg.TRASVASE_TIERS.length; const q = RLg.tableroTrasvase(s.etapa, (r.vs || [])[s.etapa]); s.st = RLg.tvNuevo(q.a, q.b, q.m); s.da = 0; s.db = 0; s.min = RLg.tvPasosMin(q.a, q.b, q.m); s.hl = null; },
    pintar(g, s, t) {
      fondo(g); const st = s.st; s.da += (st.x - s.da) * .18; s.db += (st.y - s.db) * .18; const esc = Math.min(30, 250 / st.b);
      texto(g, 'Etapa ' + (s.etapa + 1) + '/' + s.total + ' · Pasos ' + st.pasos, CW / 2, 18, 17, '#ffe27a');
      texto(g, 'META: ' + st.m + ' litros en un frasco', CW / 2, 52, 24, '#7dff9a'); dibImg(g, 'frasco_luz', CW / 2 + 160, 30, 40);
      [[st.a, s.da, 'A', 190], [st.b, s.db, 'B', 470]].forEach(([cap, niv, nom, cx]) => {
        const alto = cap * esc, w = 92, y1 = 366, y0 = y1 - alto, meta = (nom === 'A' ? st.x : st.y) === st.m;
        g.save(); g.fillStyle = 'rgba(160,210,255,.12)'; g.strokeStyle = meta ? '#7dff9a' : '#bfe3ff'; g.lineWidth = meta ? 5 : 3; if (meta) { g.shadowColor = '#7dff9a'; g.shadowBlur = 18; }
        g.beginPath(); if (g.roundRect) g.roundRect(cx - w / 2, y0, w, alto, 12); else g.rect(cx - w / 2, y0, w, alto); g.fill(); g.stroke(); g.restore();
        const nh = niv * esc; if (nh > .5) { g.save(); g.beginPath(); if (g.roundRect) g.roundRect(cx - w / 2 + 3, y0 + 2, w - 6, alto - 4, 10); else g.rect(cx - w / 2 + 3, y0 + 2, w - 6, alto - 4); g.clip(); const gr = g.createLinearGradient(0, y1 - nh, 0, y1); gr.addColorStop(0, '#6fd0ff'); gr.addColorStop(1, '#2a7fd6'); g.fillStyle = gr; const ola = Math.sin(t * 3 + cx) * 1.6; g.fillRect(cx - w / 2, y1 - nh + ola, w, nh + 4); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(cx - w / 2, y1 - nh + ola, w, 3); g.restore(); }
        g.save(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.5; g.font = '12px Inter,sans-serif'; g.fillStyle = 'rgba(255,255,255,.5)'; g.textAlign = 'left'; for (let i = 1; i < cap; i++) { const yy = y1 - i * esc; g.beginPath(); g.moveTo(cx + w / 2 - 12, yy); g.lineTo(cx + w / 2, yy); g.stroke(); } g.restore();
        texto(g, 'Frasco ' + nom + ' · cap. ' + cap, cx, y1 + 22, 16, '#c9b8ff'); texto(g, (nom === 'A' ? st.x : st.y) + ' L', cx, y0 - 16, 22, meta ? '#7dff9a' : '#ffffff');
      });
      texto(g, 'Se puede lograr en ' + s.min + ' pasos. ¿Y tú?', CW / 2, 414, 14, 'rgba(201,184,255,.8)');
    },
    hacer(s, acc) {
      if (s.fin) return; const RLg = RL(); s.hl = null;
      if (!RLg.tvAccion(s.st, acc)) { sfx('error'); decir('Eso no cambia nada: elige otra acción'); return; }
      sfx('paso'); decir('Frasco A: ' + s.st.x + ' L · Frasco B: ' + s.st.y + ' L');
      if (RLg.tvResuelto(s.st)) { s.fin = performance.now(); const ult = s.etapa + 1 >= s.total; sfx('acierto'); decir('¡Exacto! ' + s.st.m + ' litros en ' + s.st.pasos + ' pasos' + (s.st.pasos <= s.min ? ' (¡el mínimo!)' : '')); s.accion = () => { s.r.etapa = s.etapa + 1; if (ult) api.resolver(s.r); else P._siguiente(); }; if (!ult) s.noCierra = true; }
      refrescarBotones();
    },
    reiniciar(s) { if (s.fin) return; contarError(s); s.st = RL().tvNuevo(s.st.a, s.st.b, s.st.m); s.hl = null; decir('Frascos vaciados: empieza de nuevo'); refrescarBotones(); },
    pista(s) {
      if (s.fin) return; contarPista(s); const c = RL().tvCamino(s.st); if (!c || !c.acc) { decir('Pista: desde aquí no hay salida corta. Prueba Reiniciar'); sfx('error'); return; }
      s.hl = c.acc; decir('Pista: ' + TV_ETIQ[c.acc].replace(/^\S+ /, '') + ' (faltan ' + c.pasos + ' pasos como mínimo). El botón con ⭐ es el que sigue.'); refrescarBotones();
    },
    tecla(s, code) { const m = { Digit1: 'llenarA', Digit2: 'llenarB', Digit3: 'vaciarA', Digit4: 'vaciarB', Digit5: 'AaB', Digit6: 'BaA' }[code]; if (m) this.hacer(s, m); else if (code === 'KeyR') this.reiniciar(s); },
    clic() { },
    botones(s) { const L = RL().TV_ACCIONES.map(a => ({ t: (s.hl === a ? '⭐ ' : '') + TV_ETIQ[a], f: () => this.hacer(s, a), hl: s.hl === a })); return L.concat([{ t: '⟲ Reiniciar', f: () => this.reiniciar(s), sec: 1 }, { t: '💡 Pista', f: () => this.pista(s), sec: 1 }]); }
  };

  // =====================================================================================================
  // CANDADO DEL SENSEI: deduce el código con las pistas (cada pista es verdadera; solo un código cumple todas)
  // =====================================================================================================
  const CANDADO = {
    titulo: '🔐 CANDADO DEL SENSEI',
    ayuda: 'Gira las ruedas (flechas ▲▼ o toca) hasta que el código cumpla TODAS las pistas del sensei. ◀ ▶ cambian de rueda. Pulsa ABRIR para probar.',
    init(s, r) { s.etapa = r.etapa || 0; s.total = r.plan.etapas.length; s.p = r.plan.etapas[s.etapa]; s.v = new Array(s.p.d).fill(s.p.min); s.sel = 0; s.caj = []; s.pistaN = 0; s.rojas = []; },
    cumple(s) { const RLg = RL(); return s.p.pistas.map(q => RLg.candadoCumple(q, s.v)); },
    pintar(g, s, t) {
      fondo(g); const p = s.p, cum = this.cumple(s); s.caj = [];
      texto(g, 'Candado ' + (s.etapa + 1) + '/' + s.total + ' · ' + p.d + ' cifras del ' + p.min + ' al ' + p.max + (p.distintas ? ' (sin repetir)' : ' (pueden repetirse)'), CW / 2, 18, 16, '#ffe27a');
      dibImg(g, 'maestro_sensei', 18, 44, 92); texto(g, '«Estas pistas', 64, 176, 14, '#c9b8ff'); texto(g, 'no mienten.»', 64, 194, 14, '#c9b8ff');
      p.pistas.forEach((q, i) => {
        const y = 62 + i * 36, ok = cum[i], hl = s.rojas.indexOf(i) >= 0; g.save(); g.fillStyle = hl ? 'rgba(255,90,70,.28)' : ok ? 'rgba(80,255,130,.14)' : 'rgba(255,255,255,.07)'; g.strokeStyle = hl ? '#ff7a6a' : ok ? 'rgba(125,255,154,.55)' : 'rgba(255,201,60,.4)'; g.lineWidth = 2; g.beginPath(); if (g.roundRect) g.roundRect(130, y - 15, CW - 150, 30, 8); else g.rect(130, y - 15, CW - 150, 30); g.fill(); g.stroke(); g.restore();
        texto(g, (i + 1) + '.', 148, y, 15, '#ffe27a'); texto(g, q.txt, 164, y, q.txt.length > 57 ? 17 : 20, '#ffffff', 'left'); texto(g, ok ? '✔' : '·', CW - 36, y, 16, ok ? '#7dff9a' : 'rgba(255,255,255,.35)');
      });
      const dw = 74, gap = 18, n = p.d, x0 = Math.round((CW - (n * dw + (n - 1) * gap)) / 2), y0 = 282;
      dibImg(g, 'caja_piedra', x0 - 96, y0 - 6, 70); dibImg(g, 'llave_dorada', x0 + n * (dw + gap) + 6, y0 - 12, 52);
      for (let i = 0; i < n; i++) {
        const x = x0 + i * (dw + gap), sel = i === s.sel, ok = this.vistoBien(s, i);
        g.save(); g.fillStyle = 'rgba(10,6,34,.85)'; g.strokeStyle = sel ? '#ffe27a' : 'rgba(255,201,60,.45)'; g.lineWidth = sel ? 4 : 2; g.beginPath(); if (g.roundRect) g.roundRect(x, y0, dw, 100, 12); else g.rect(x, y0, dw, 100); g.fill(); g.stroke(); g.restore();
        texto(g, '▲', x + dw / 2, y0 + 16, 20, sel ? '#ffe27a' : '#c9b8ff'); texto(g, String(s.v[i]), x + dw / 2, y0 + 52, 44, ok ? '#7dff9a' : '#ffffff'); texto(g, '▼', x + dw / 2, y0 + 88, 20, sel ? '#ffe27a' : '#c9b8ff');
        s.caj.push({ x, y: y0, w: dw, h: 50, i, d: 1 }, { x, y: y0 + 50, w: dw, h: 50, i, d: -1 });
      }
      if (s.fin) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(125,255,154,' + (.12 + .08 * Math.sin(t * 6)) + ')'; g.fillRect(0, 0, CW, CH); g.restore(); texto(g, '¡CLIC! El candado se abre', CW / 2, 250, 24, '#7dff9a'); }
    },
    vistoBien(s, i) { return !!s.abre && s.abre[i]; },
    girar(s, i, d) { if (s.fin) return; const p = s.p, n = p.max - p.min + 1; s.v[i] = ((s.v[i] - p.min + d + n) % n) + p.min; s.sel = i; s.abre = null; s.rojas = []; sfx('paso'); refrescarBotones(); },
    probar(s) {
      if (s.fin) return; const p = s.p, rep = p.distintas && new Set(s.v).size !== s.v.length;
      if (rep) { contarError(s); sfx('error'); decir('En este candado las cifras NO se repiten'); return; }
      const cum = this.cumple(s), mal = []; cum.forEach((c, i) => { if (!c) mal.push(i); });
      if (!mal.length) {
        s.fin = performance.now(); const ult = s.etapa + 1 >= s.total; s.abre = s.v.map(() => true); sfx('acierto'); decir('¡Abierto! El código era ' + s.v.join('') + ' y cumple todas las pistas');
        s.accion = () => { s.r.etapa = s.etapa + 1; if (ult) api.resolver(s.r); else P._siguiente(); }; if (!ult) s.noCierra = true;
      } else { contarError(s); sfx('error'); s.rojas = mal.slice(0, 2); decir('No abre: no cumple la pista ' + (mal[0] + 1) + (mal.length > 1 ? ' (y otras ' + (mal.length - 1) + ')' : '') + '. Léela despacio y ajusta.'); }
      refrescarBotones();
    },
    pista(s) {
      if (s.fin) return; contarPista(s); s.pistaN++; const cum = this.cumple(s), k = cum.indexOf(false);
      if (s.pistaN === 1 || k < 0) { if (k >= 0) { s.rojas = [k]; decir('Pista: empieza por la pista ' + (k + 1) + ': «' + s.p.pistas[k].txt + '»'); } else decir('Pista: ya cumples todas las pistas, pulsa ABRIR'); }
      else { const i = s.v.findIndex((v, j) => v !== s.p.codigo[j]); if (i >= 0) { s.sel = i; decir('Pista: la ' + ORDN[i] + ' rueda va en ' + s.p.codigo[i]); } }
    },
    clic(s, x, y) { const h = s.caj.find(q => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h); if (h) this.girar(s, h.i, h.d); },
    tecla(s, code) {
      if (code === 'ArrowLeft' || code === 'KeyA') s.sel = (s.sel + s.v.length - 1) % s.v.length; else if (code === 'ArrowRight' || code === 'KeyD') s.sel = (s.sel + 1) % s.v.length;
      else if (code === 'ArrowUp' || code === 'KeyW') this.girar(s, s.sel, 1); else if (code === 'ArrowDown' || code === 'KeyS') this.girar(s, s.sel, -1);
      else if (code === 'Enter' || code === 'Space') this.probar(s);
      else if (/^(Digit|Numpad)\d$/.test(code)) { const d = +code.slice(-1); if (d >= s.p.min && d <= s.p.max) { s.v[s.sel] = d; s.abre = null; s.rojas = []; sfx('paso'); s.sel = Math.min(s.v.length - 1, s.sel + 1); refrescarBotones(); } }
    },
    botones(s) { return [{ t: '🔓 ¡ABRIR!', f: () => this.probar(s) }, { t: '💡 Pista', f: () => this.pista(s), sec: 1 }]; }
  };
  const ORDN = ['primera', 'segunda', 'tercera', 'cuarta'];


  // =====================================================================================================
  // SENDERO DE MÚLTIPLOS: cruza el patio de losas pisando solo los múltiplos del número de la regla (las tablas de multiplicar)
  // =====================================================================================================
  const grieta = (g, px, py, T, q) => {   // losa rota: tinte rojo y grietas
    g.save(); g.fillStyle = 'rgba(150,20,30,.42)'; g.fillRect(px + 3, py + 3, T - 6, T - 6); g.strokeStyle = '#1a0d1c'; g.lineWidth = 2.5; g.lineCap = 'round'; g.lineJoin = 'round'; const a = ((q * 37) % 7) / 7 - .5;
    g.beginPath(); g.moveTo(px + T * (.5 + a * .2), py + T * .08); g.lineTo(px + T * .42, py + T * .32); g.lineTo(px + T * .58, py + T * .5); g.lineTo(px + T * .44, py + T * .7); g.lineTo(px + T * .52, py + T * .92);
    g.moveTo(px + T * .58, py + T * .5); g.lineTo(px + T * .86, py + T * .58); g.moveTo(px + T * .44, py + T * .7); g.lineTo(px + T * .14, py + T * .62); g.stroke(); g.restore();
  };
  const SENDERO = {
    titulo: '🧱 SENDERO DE MÚLTIPLOS',
    ayuda: 'Llega al cristal pisando SOLO las losas con múltiplos de {m}. Una losa equivocada se rompe y vuelves al inicio. Flechas o toca una losa vecina.',
    init(s, r) { const RLg = RL(), pl = r.plan; s.etapa = r.etapa || 0; s.total = r.etapas || pl.etapas.length; s.sd = RLg.senderoNuevo(pl.etapas[s.etapa]); s.mov = null; },
    medidas(s) { const k = s.sd, t = Math.min(96, Math.floor((CW - 70) / k.w), Math.floor((CH - 96) / k.h)); return { t, ox: Math.round((CW - k.w * t) / 2) + 8, oy: 52 + Math.round((CH - 52 - 16 - k.h * t) / 2) }; },
    pintar(g, s, t) {
      fondo(g); const k = s.sd, M = this.medidas(s), T = M.t, ms = performance.now(), cel = (x, y) => [M.ox + x * T, M.oy + y * T];
      for (let y = 0; y < k.h; y++) for (let x = 0; x < k.w; x++) {
        const q = y * k.w + x, [px, py] = cel(x, y), rota = k.rotas.has(q), meta = x === k.meta.x && y === k.meta.y, v = k.n[q];
        if (!dibImg(g, 'losa', px + 1, py + 1, T - 2, T - 2)) losaCelda(g, px, py, T, '#7b8493');
        if (k.visto.has(q) && !rota) { g.fillStyle = 'rgba(110,255,170,.20)'; g.fillRect(px + 4, py + 4, T - 8, T - 8); }
        if (rota) grieta(g, px, py, T, q);
        if (!meta) { g.save(); g.globalAlpha = rota ? .4 : 1; texto(g, String(v), px + T / 2, py + T / 2 + 2, Math.round(T * (String(v).length > 2 ? .34 : .44)), k.visto.has(q) && !rota ? '#d6ffe4' : '#fff6c2'); g.restore(); }
      }
      // al inicio, un farol de piedra; en la meta, el cristal que se enciende al llegar
      const [ix, iy] = cel(k.ini.x, k.ini.y), fl = img('farol_piedra'); if (fl) { const w = T * .62, h = fl.height * w / fl.width; g.drawImage(fl, ix - w - 6, iy + T - h + 2, w, h); }
      const [mx, my] = cel(k.meta.x, k.meta.y), on = senderoMeta(s), cr = img(on ? 'cristal_on' : 'cristal_off');
      if (cr) { const w = T * .84, h = cr.height * w / cr.width; if (on) { g.save(); g.globalCompositeOperation = 'lighter'; const lg = g.createRadialGradient(mx + T / 2, my + T * .45, 4, mx + T / 2, my + T * .45, T * .95); lg.addColorStop(0, 'rgba(255,230,140,.55)'); lg.addColorStop(1, 'rgba(255,200,60,0)'); g.fillStyle = lg; g.fillRect(mx - T / 2, my - T / 2, T * 2, T * 2); g.restore(); } sombra(g, mx + T / 2, my + T * .9, T * .3, T * .09); g.drawImage(cr, mx + (T - w) / 2, my + T * .94 - h, w, h); }
      let hx = k.x, hy = k.y, salto = 0;
      if (s.mov) { const kk = clamp((ms - s.mov.t0) / s.mov.dur, 0, 1), e = 1 - Math.pow(1 - kk, 3); hx = s.mov.x0 + (k.x - s.mov.x0) * e; hy = s.mov.y0 + (k.y - s.mov.y0) * e; if (s.mov.arco) salto = Math.sin(kk * Math.PI) * T * .7; if (kk >= 1) s.mov = null; }
      ficha(g, M.ox + hx * T, M.oy + hy * T - salto, T, t, !!s.fin);
      if (s.pista && t < s.pista.hasta) {
        const [px, py] = cel(k.x, k.y), d = s.pista.d, off = Math.sin(t * 9) * 5, m = img('b_der'), ax = px + T / 2 + d[0] * (T * .92 + off), ay = py + T / 2 + d[1] * (T * .92 + off);
        if (m) { const w = T * .6, h = w * m.height / m.width; g.save(); g.translate(ax, ay); g.rotate(Math.atan2(d[1], d[0])); g.shadowColor = '#ffe27a'; g.shadowBlur = 16; g.drawImage(m, -w / 2, -h / 2, w, h); g.restore(); }
        else texto(g, d[0] > 0 ? '▶' : d[0] < 0 ? '◀' : d[1] > 0 ? '▼' : '▲', ax, ay, Math.round(T * .6), '#ffe27a');
      }
      pildoras(g, [{ ico: 'insignia', l: 'ETAPA', v: (s.etapa + 1) + '/' + s.total }, { ico: 'gema_dorada', l: 'MÚLTIPLOS DE', v: String(k.m) }, { l: 'PASOS', v: String(k.pasos) }], 24);
    },
    mover(s, dx, dy) {
      if (s.fin) return; const RLg = RL(), k = s.sd, de = { x: k.x, y: k.y }, res = RLg.senderoMover(k, dx, dy);
      if (!res.ok) { if (res.rota) { decir('Esa losa ya se rompió. Busca otro camino'); sfx('error'); } return; } const M = this.medidas(s);
      if (res.roto) {
        contarError(s); const v = k.n[res.k]; s.mov = { x0: res.x, y0: res.y, t0: performance.now(), dur: 520, arco: 1 }; polvo(M.ox + (res.x + .5) * M.t, M.oy + (res.y + .5) * M.t);
        decir('¡Crack! ' + v + ' ÷ ' + k.m + ' = ' + Math.floor(v / k.m) + ' y sobran ' + (v % k.m) + ': no es múltiplo de ' + k.m + '. Vuelves al inicio'); sfx('error'); refrescarBotones(); return;
      }
      s.mov = { x0: de.x, y0: de.y, t0: performance.now(), dur: 140 }; const v = k.n[k.y * k.w + k.x]; sfx(res.meta ? 'acierto' : 'paso');
      if (!res.meta) decir('✔ ' + v + ' = ' + k.m + ' × ' + (v / k.m));
      else {
        s.fin = performance.now(); const ult = s.etapa + 1 >= s.total; chispas(M.ox + (k.x + .5) * M.t, M.oy + (k.y + .4) * M.t, 18, { flash: 1, tam: M.t * 2.2 });
        decir(ult ? '¡El cristal se encendió! Cruzaste el sendero' : '¡Etapa superada! Viene otro patio con otra tabla');
        s.accion = () => { s.r.etapa = s.etapa + 1; if (ult) api.resolver(s.r); else { P._siguiente(); } }; if (!ult) s.noCierra = true;
      }
      refrescarBotones();
    },
    pista(s) {
      if (s.fin) return; contarPista(s); const c = RL().senderoCamino(s.sd);
      if (!c) { decir('Pista: desde aquí no hay camino de múltiplos. Pulsa Reiniciar'); sfx('error'); return; } if (!c.dir) return;
      s.pista = { d: c.dir, hasta: ahora() + 3 }; decir('Pista: ve hacia ' + (c.dir[0] > 0 ? 'la derecha' : c.dir[0] < 0 ? 'la izquierda' : c.dir[1] > 0 ? 'abajo' : 'arriba') + ' (faltan ' + c.pasos + ' pasos por múltiplos de ' + s.sd.m + ')');
    },
    reiniciar(s) { if (s.fin) return; const k = s.sd; s.mov = { x0: k.x, y0: k.y, t0: performance.now(), dur: 420, arco: 1 }; k.x = k.ini.x; k.y = k.ini.y; decir('De vuelta al inicio. Las losas rotas siguen marcadas'); sfx('paso'); refrescarBotones(); },
    clic(s, x, y) {
      const M = this.medidas(s), cx0 = Math.floor((x - M.ox) / M.t), cy0 = Math.floor((y - M.oy) / M.t); if (cx0 < 0 || cy0 < 0 || cx0 >= s.sd.w || cy0 >= s.sd.h) return;
      const dx = cx0 - s.sd.x, dy = cy0 - s.sd.y; if (!dx && !dy) return; if (Math.abs(dx) >= Math.abs(dy)) this.mover(s, Math.sign(dx), 0); else this.mover(s, 0, Math.sign(dy));
    },
    tecla(s, code) {
      if (code === 'ArrowLeft' || code === 'KeyA') this.mover(s, -1, 0); else if (code === 'ArrowRight' || code === 'KeyD') this.mover(s, 1, 0);
      else if (code === 'ArrowUp' || code === 'KeyW') this.mover(s, 0, -1); else if (code === 'ArrowDown' || code === 'KeyS') this.mover(s, 0, 1); else if (code === 'KeyR') this.reiniciar(s);
    },
    botones(s) { return [{ t: '◀', f: () => this.mover(s, -1, 0), pad: 1 }, { t: '▲', f: () => this.mover(s, 0, -1), pad: 1 }, { t: '▼', f: () => this.mover(s, 0, 1), pad: 1 }, { t: '▶', f: () => this.mover(s, 1, 0), pad: 1 }, { t: '⟲ Al inicio', f: () => this.reiniciar(s), sec: 1 }, { t: '💡 Pista', f: () => this.pista(s), sec: 1 }]; }
  };
  const senderoMeta = s => !!s.fin || (s.sd.x === s.sd.meta.x && s.sd.y === s.sd.meta.y);

  // =====================================================================================================
  // JARDÍN DE LOTOS: tocar un loto cambia a él y a sus 4 vecinos; hay que hacer florecer todos
  // =====================================================================================================
  const back = k => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); };
  function brote(g, cx, cy, T, e, t) {   // loto dormido: hoja de nenúfar y un capullo cerrado
    g.save(); g.translate(cx, cy + T * .06); g.scale(.55 + .45 * e, .55 + .45 * e);
    g.fillStyle = '#2d8b4a'; g.strokeStyle = '#17562c'; g.lineWidth = 2; g.beginPath(); g.ellipse(0, T * .1, T * .34, T * .17, 0, 0, 7); g.fill(); g.stroke();
    g.fillStyle = '#1d6b38'; g.beginPath(); g.moveTo(0, T * .1); g.lineTo(T * .3, T * .02); g.lineTo(T * .3, T * .13); g.closePath(); g.fill();
    const gr = g.createLinearGradient(0, -T * .3, 0, T * .08); gr.addColorStop(0, '#ffd2e6'); gr.addColorStop(.55, '#e86fa8'); gr.addColorStop(1, '#7fbf6a');
    g.fillStyle = gr; g.strokeStyle = '#8a2c5c'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -T * .32); g.quadraticCurveTo(T * .2, -T * .12, T * .09, T * .08); g.lineTo(-T * .09, T * .08); g.quadraticCurveTo(-T * .2, -T * .12, 0, -T * .32); g.closePath(); g.fill(); g.stroke();
    g.restore();
    g.save(); g.globalAlpha = .55 + .35 * Math.sin(t * 2 + cx); g.fillStyle = '#bfe6ff'; g.font = 'bold ' + Math.round(T * .2) + 'px Lilita One,Inter,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('z', cx + T * .3, cy - T * .3 - (t * 6 % 5)); g.restore();
  }
  const LOTOS = {
    titulo: '🪷 JARDÍN DE LOTOS',
    ayuda: 'Haz florecer TODOS los lotos. Al tocar uno cambian él y sus 4 vecinos: los dormidos despiertan y los despiertos se duermen. Toca un estanque.',
    init(s, r) { const RLg = RL(), pl = r.plan; s.etapa = r.etapa || 0; s.total = r.etapas || pl.etapas.length; s.ini = pl.etapas[s.etapa]; s.lt = RLg.lotosNuevo(s.ini); s.par = s.ini.par; s.hist = []; s.ts = []; s.cur = Math.floor(s.lt.w * s.lt.h / 2); },
    medidas(s) { const k = s.lt, t = Math.min(96, Math.floor((CW - 70) / k.w), Math.floor((CH - 96) / k.h)); return { t, ox: Math.round((CW - k.w * t) / 2), oy: 52 + Math.round((CH - 52 - 16 - k.h * t) / 2) }; },
    pintar(g, s, t) {
      fondo(g); const L = s.lt, M = this.medidas(s), T = M.t, ms = performance.now(), n = L.w * L.h, af = s.fin ? [] : RL().lotosAfecta(L.w, L.h, s.cur);
      for (let q = 0; q < n; q++) {
        const x = q % L.w, y = Math.floor(q / L.w), px = M.ox + x * T, py = M.oy + y * T, cx = px + T / 2, cy = py + T * .52, on = L.on[q], kk = s.ts[q] ? clamp((ms - s.ts[q]) / 450, 0, 1) : 1, e = kk < 1 ? back(kk) : 1;
        if (!dibImg(g, 'estanque_vacio', px + 1, py + 1, T - 2, T - 2)) { g.fillStyle = '#2a6cb0'; g.fillRect(px + 2, py + 2, T - 4, T - 4); }
        if (on) {
          g.save(); g.globalCompositeOperation = 'lighter'; const lg = g.createRadialGradient(cx, cy - T * .05, 3, cx, cy - T * .05, T * .75); lg.addColorStop(0, 'rgba(255,190,225,' + (.45 + .1 * Math.sin(t * 3 + q)) * Math.min(1, e) + ')'); lg.addColorStop(1, 'rgba(255,150,200,0)'); g.fillStyle = lg; g.fillRect(px - T * .3, py - T * .3, T * 1.6, T * 1.6); g.restore();
          const m = img('loto'); if (m) { const w = T * .98 * Math.max(.05, e), h = m.height * w / m.width; g.drawImage(m, cx - w / 2, cy - h / 2 - T * .03 + Math.sin(t * 2 + q) * 1.2, w, h); } else { g.fillStyle = '#ff8fc0'; g.beginPath(); g.arc(cx, cy, T * .28, 0, 7); g.fill(); }
        } else { g.fillStyle = 'rgba(6,10,44,.34)'; g.fillRect(px + 3, py + 3, T - 6, T - 6); brote(g, cx, cy, T, e, t); }
      }
      if (!s.fin) {   // la vista previa de a quién cambia el toque (cursor dorado y vecinas en celeste)
        g.save(); af.forEach(q => { const x = q % L.w, y = Math.floor(q / L.w), px = M.ox + x * T, py = M.oy + y * T, c = q === s.cur; g.lineWidth = c ? 4 : 2.5; g.strokeStyle = c ? '#ffd45a' : 'rgba(125,255,234,.8)'; if (!c) g.setLineDash([6, 5]); rr(g, px + 3, py + 3, T - 6, T - 6, 10); g.stroke(); g.setLineDash([]); }); g.restore();
      }
      if (s.pista && t < s.pista.hasta) { const x = s.pista.k % L.w, y = Math.floor(s.pista.k / L.w), cx = M.ox + (x + .5) * T, cy = M.oy + (y + .5) * T, m = img('destello'), w = T * (1.1 + .25 * Math.sin(t * 9)); if (m) { g.save(); g.globalCompositeOperation = 'lighter'; g.translate(cx, cy); g.rotate(t * .8); g.drawImage(m, -w / 2, -w * m.height / m.width / 2, w, w * m.height / m.width); g.restore(); } g.save(); g.lineWidth = 4; g.strokeStyle = '#ffe27a'; g.globalAlpha = .6 + .4 * Math.sin(t * 9); rr(g, M.ox + x * T + 1, M.oy + y * T + 1, T - 2, T - 2, 12); g.stroke(); g.restore(); }
      pildoras(g, [{ ico: 'insignia', l: 'ETAPA', v: (s.etapa + 1) + '/' + s.total }, { ico: 'loto', l: 'FLORES', v: L.on.filter(v => v).length + '/' + n }, { l: 'TOQUES', v: L.toques + ' (mejor ' + s.par + ')' }], 24);
    },
    tocar(s, k) {
      if (s.fin) return; const RLg = RL(), L = s.lt, M = this.medidas(s), antes = L.on.slice(); s.hist.push(k); RLg.lotosTocar(L, k); s.cur = k; const ms = performance.now();
      RLg.lotosAfecta(L.w, L.h, k).forEach(q => { s.ts[q] = ms; if (L.on[q] && !antes[q]) chispas(M.ox + (q % L.w + .5) * M.t, M.oy + (Math.floor(q / L.w) + .4) * M.t, 3, {}); });
      sfx('paso');
      if (RLg.lotosResuelto(L)) {
        s.fin = ms; const ult = s.etapa + 1 >= s.total; chispas(CW / 2, CH * .5, 14, { flash: 1, tam: 200 }); sfx('acierto');
        decir(ult ? '¡Todo el jardín floreció!' : '¡Etapa superada! Viene un jardín más grande'); s.accion = () => { s.r.etapa = s.etapa + 1; if (ult) api.resolver(s.r); else { P._siguiente(); } }; if (!ult) s.noCierra = true;
      } else decir(L.on.filter(v => v).length + ' de ' + (L.w * L.h) + ' lotos florecidos');
      refrescarBotones();
    },
    mover(s, dx, dy) { if (s.fin) return; const L = s.lt, x = clamp(s.cur % L.w + dx, 0, L.w - 1), y = clamp(Math.floor(s.cur / L.w) + dy, 0, L.h - 1); s.cur = y * L.w + x; },
    pista(s) {
      if (s.fin) return; contarPista(s); const L = s.lt, sol = RL().lotosSolucion(L.w, L.h, L.on); if (!sol) { decir('Pista: este jardín ya no se puede resolver. Pulsa Reiniciar'); sfx('error'); return; } if (!sol.length) return;
      const k = sol[0]; s.pista = { k, hasta: ahora() + 3 }; decir('Pista: toca el loto de la fila ' + (Math.floor(k / L.w) + 1) + ', columna ' + (k % L.w + 1) + ' (faltan ' + sol.length + ' toques como mínimo)');
    },
    deshacer(s) { if (s.fin || !s.hist.length) return; const L = s.lt, k = s.hist.pop(), ms = performance.now(); RL().lotosTocar(L, k); L.toques -= 2; RL().lotosAfecta(L.w, L.h, k).forEach(q => { s.ts[q] = ms; }); s.cur = k; sfx('paso'); refrescarBotones(); },
    reiniciar(s) { if (s.fin) return; contarError(s); s.lt = RL().lotosNuevo(s.ini); s.hist = []; s.ts = []; decir('Jardín reiniciado'); refrescarBotones(); },
    clic(s, x, y) { const M = this.medidas(s), cx0 = Math.floor((x - M.ox) / M.t), cy0 = Math.floor((y - M.oy) / M.t); if (cx0 < 0 || cy0 < 0 || cx0 >= s.lt.w || cy0 >= s.lt.h) return; this.tocar(s, cy0 * s.lt.w + cx0); },
    tecla(s, code) {
      if (code === 'ArrowLeft' || code === 'KeyA') this.mover(s, -1, 0); else if (code === 'ArrowRight' || code === 'KeyD') this.mover(s, 1, 0);
      else if (code === 'ArrowUp' || code === 'KeyW') this.mover(s, 0, -1); else if (code === 'ArrowDown' || code === 'KeyS') this.mover(s, 0, 1);
      else if (code === 'Space' || code === 'Enter') this.tocar(s, s.cur); else if (code === 'KeyZ' || code === 'Backspace') this.deshacer(s); else if (code === 'KeyR') this.reiniciar(s);
    },
    botones(s) { return [{ t: '◀', f: () => this.mover(s, -1, 0), pad: 1 }, { t: '▲', f: () => this.mover(s, 0, -1), pad: 1 }, { t: '▼', f: () => this.mover(s, 0, 1), pad: 1 }, { t: '▶', f: () => this.mover(s, 1, 0), pad: 1 }, { t: '✔ Florecer', f: () => this.tocar(s, s.cur) }, { t: '↩ Deshacer', f: () => this.deshacer(s), sec: 1, off: !s.hist.length }, { t: '⟲ Reiniciar', f: () => this.reiniciar(s), sec: 1 }, { t: '💡 Pista', f: () => this.pista(s), sec: 1 }]; }
  };

  const DEFS = { puente: PUENTE, estanque: ESTANQUE, espejos: ESPEJOS, balanza: BALANZA, losasz: LOSASZ, secuencias: SECUENCIAS, trasvase: TRASVASE, candado: CANDADO, sendero: SENDERO, lotos: LOTOS };

  // ---------- ventana ----------
  const GEMA = XM.gema_cian;
  const CSS = '#n1RetoPanel{z-index:6}#n1RetoPanel .rtCaja{width:min(800px,97vw);background:linear-gradient(180deg,#201a63,#0d0a2c);border:3px solid #ffc93c;box-shadow:0 0 0 2px #7a3a00,0 0 44px rgba(255,201,60,.28)}' +
    '#n1RetoPanel .rtCab{display:flex;align-items:center;justify-content:center;gap:12px;margin-bottom:4px}#n1RetoPanel .rtCab h2{margin:0;letter-spacing:.5px}' +
    '#n1RetoPanel .rtHeroe{position:relative;width:clamp(46px,9vw,62px);height:clamp(46px,9vw,62px);flex:none;filter:drop-shadow(0 3px 4px rgba(0,0,0,.55))}#n1RetoPanel .rtHeroe img{position:absolute;display:block}#n1RetoPanel .rtRet{inset:11%;width:78%;height:78%;border-radius:50%}#n1RetoPanel .rtAro{inset:0;width:100%;height:100%}' +
    '#n1RetoPanel .rtIcoReto img{display:block;height:clamp(32px,6vw,46px);width:auto;filter:drop-shadow(0 3px 3px rgba(0,0,0,.55))}' +
    '#n1RetoPanel .rtMsg{display:flex;align-items:center;justify-content:center;gap:10px;min-height:4.3em;margin:4px 0 6px;padding:7px 12px;font-size:clamp(18px,2.4vw,18px);background:linear-gradient(180deg,rgba(24,38,102,.9),rgba(10,14,48,.92));border:2px solid #f2b631;border-radius:10px;box-shadow:inset 0 0 14px rgba(80,200,255,.22)}' +
    '#n1RetoPanel .rtMsg::before{content:"";flex:none;width:18px;height:21px;background:url(' + GEMA + ') center/contain no-repeat;filter:drop-shadow(0 0 5px rgba(80,220,255,.8))}' +
    '#n1RetoPanel canvas{display:block;margin:8px auto;width:100%;height:auto;max-height:58vh;object-fit:contain;border:0;border-radius:16px;box-shadow:0 6px 22px rgba(0,0,0,.55);touch-action:none;cursor:pointer;background:#1c1747}' +
    '#n1RetoPanel .rtBtns{align-items:flex-end;gap:clamp(6px,1.6vw,14px)}' +
    '#n1RetoPanel .rtIc{display:flex;flex-direction:column;align-items:center;gap:2px;max-width:104px;padding:2px 3px;background:none;border:0;border-radius:10px;cursor:pointer;color:#d9ccff;font-family:inherit;font-size:clamp(11px,1.6vw,13px);line-height:1.35;text-align:center;transition:transform .12s,filter .12s;-webkit-tap-highlight-color:transparent}' +
    '#n1RetoPanel .rtIc img{display:block;width:clamp(40px,7.5vw,56px);height:auto;pointer-events:none;filter:drop-shadow(0 3px 3px rgba(0,0,0,.55))}#n1RetoPanel .rtIc.an img{width:clamp(54px,10vw,76px)}#n1RetoPanel .rtIc.rot{margin:-5px 0}' +
    '#n1RetoPanel .rtIc:hover{transform:translateY(-2px) scale(1.07);filter:brightness(1.13)}#n1RetoPanel .rtIc:active{transform:scale(.93)}#n1RetoPanel .rtIc:focus-visible,#n1RetoPanel .n1Btn:focus-visible{outline:3px solid #7dffea;outline-offset:2px}' +
    '#n1RetoPanel .rtIc[disabled]{opacity:.4;filter:grayscale(1);cursor:default;transform:none}#n1RetoPanel .n1Btn[disabled]{opacity:.38;cursor:default}' +
    '#n1RetoPanel .n1Btn.sec{background:linear-gradient(180deg,#27408c,#101c4a);border:2px solid #f2b631;color:#fff;box-shadow:0 3px 0 #5a3a00}#n1RetoPanel .rtPad{display:flex;gap:clamp(3px,.8vw,6px)}' +
    '#n1RetoPanel .rtOk{display:flex;align-items:center;gap:8px;font-size:clamp(14px,2.2vw,18px);box-shadow:0 3px 0 #8a5a00,0 0 18px rgba(255,200,60,.5);animation:rtLat 1.4s ease-in-out infinite}#n1RetoPanel .rtOk img{height:clamp(20px,3.6vw,26px);width:auto}#n1RetoPanel .rtOk[disabled]{animation:none;box-shadow:0 3px 0 #8a5a00}@keyframes rtLat{50%{transform:scale(1.05)}}' +
    '@media (min-height:900px) and (min-width:560px){#n1RetoPanel .rtPad{display:grid;grid-template-columns:repeat(3,auto);align-items:end;justify-items:center}#n1RetoPanel .rtPad .rtIc:nth-child(2){grid-column:2;grid-row:1}#n1RetoPanel .rtPad .rtIc:nth-child(1){grid-column:1;grid-row:2}#n1RetoPanel .rtPad .rtIc:nth-child(3){grid-column:2;grid-row:2}#n1RetoPanel .rtPad .rtIc:nth-child(4){grid-column:3;grid-row:2}}' +
    '@media (max-height:560px){#n1RetoPanel{padding:4px}#n1RetoPanel .rtCaja{box-sizing:border-box;width:99vw;height:calc(100% - 2px);padding:6px 8px;display:grid;grid-template-columns:minmax(0,1fr) clamp(190px,30%,270px);grid-template-rows:auto minmax(0,1fr) auto;column-gap:8px}#n1RetoPanel .rtCab{grid-column:2;grid-row:1;gap:6px;margin:0}#n1RetoPanel .rtCab h2{font-size:13px;line-height:1.2}#n1RetoPanel .rtHeroe,#n1RetoPanel .rtIcoReto{display:none}#n1RetoPanel .rtMsg{grid-column:2;grid-row:2;align-self:stretch;min-height:0;overflow:auto;margin:4px 0;padding:6px 8px;font-size:clamp(15px,4.4vh,19px);line-height:1.3;color:#fff}#n1RetoPanel .rtMsg::before{display:none}#n1RetoPanel canvas{grid-column:1;grid-row:1/4;margin:0;width:100%;height:100%;min-height:0;max-height:none;background:none;box-shadow:none}#n1RetoPanel .rtBtns{grid-column:2;grid-row:3;margin:0;gap:5px;align-items:center}#n1RetoPanel .rtIc img{width:36px}#n1RetoPanel .rtIc.an img{width:46px}#n1RetoPanel .rtIc span{display:none}#n1RetoPanel .rtIc.rot{margin:0}#n1RetoPanel .rtOk{font-size:15px;padding:9px 12px}#n1RetoPanel .n1Btn.sec{padding:8px 12px}#n1RetoPanel .rtMsg{min-height:96px}#n1RetoPanel .rtBtns .n1Btn{padding:6px 8px;font-size:13px}}';
  function estilos() { if (typeof document !== 'undefined' && !document.getElementById('n1RetCss')) { const e = document.createElement('style'); e.id = 'n1RetCss'; e.textContent = CSS; document.head.appendChild(e); } }
  function decir(t) { if (st) st.msg = t; if (msgEl) msgEl.textContent = t; }
  // Cada botón de la lógica de los retos empieza por un símbolo (◀ ▲ ▼ ▶ ↩ ⟲ 💡 ↻ ✔): aquí se cambia por el botón ilustrado del juego sin tocar esa lógica.
  const BTN_ICO = { '◀': ['b_izq', 0], '▶': ['b_der', 0], '▲': ['b_izq', 90], '▼': ['b_izq', -90], '↩': ['b_deshacer'], '⟲': ['b_reiniciar'], '💡': ['b_pista'], '↻': ['b_giro'] };
  const ANCHOS = { b_deshacer: 1, b_reiniciar: 1, b_pista: 1 };
  function refrescarBotones() {
    if (!btnsEl || !def || !st) return; btnsEl.innerHTML = ''; const lista = def.botones(st).concat([{ t: '❓ ¿Cómo?', sec: 1, f: () => decir(st.msg === st.completa ? st.corta : st.completa) }, { t: '✖ Salir', f: () => P.cerrar(), sec: 1 }]); let pad = null;
    lista.forEach(b => {
      const e = document.createElement('button'); e.type = 'button'; const sim = String.fromCodePoint(b.t.codePointAt(0)), ic = BTN_ICO[sim], cap = b.t.replace(/^\S+\s*/, '');
      if (ic) {
        e.className = 'rtIc' + (ANCHOS[ic[0]] ? ' an' : '') + (ic[1] ? ' rot' : ''); e.setAttribute('aria-label', cap || b.t); e.setAttribute('title', cap || b.t);
        const im = document.createElement('img'); im.src = XM[ic[0]]; im.alt = ''; if (ic[1]) im.style.transform = 'rotate(' + ic[1] + 'deg)'; e.appendChild(im);
        if (cap) { const sp = document.createElement('span'); sp.textContent = cap; e.appendChild(sp); }
      } else if (sim === '✔') {
        e.className = 'n1Btn rtOk'; const im = document.createElement('img'); im.src = XM.gema_dorada; im.alt = ''; e.appendChild(im); const sp = document.createElement('span'); sp.textContent = cap; e.appendChild(sp);
      } else { e.className = 'n1Btn' + (b.sec ? ' sec' : ''); e.textContent = b.t; }
      if (b.off) e.disabled = true; if (b.hl) e.style.outline = '3px solid #ffe27a'; e.addEventListener('click', ev => { ev.preventDefault(); b.f(); });
      if (b.pad) { if (!pad) { pad = document.createElement('div'); pad.className = 'rtPad'; btnsEl.appendChild(pad); } pad.appendChild(e); } else btnsEl.appendChild(e);
    });
  }
  // misión en una sola línea: lo primero que lee el niño. La explicación completa sale con «¿Cómo?»
  const MISION = {
    puente: '🎯 Forma un puente de {u} con las cañas', estanque: '🎯 Empuja las rocas y tapa el agua',
    espejos: '🎯 Gira espejos y enciende los cristales', balanza: '🎯 Iguala los dos platos con pesas',
    losasz: '🎯 Pisa solo las losas de la regla', secuencias: '🎯 Toca lo que falta en el pergamino',
    trasvase: '🎯 Vierte hasta lograr la meta exacta', candado: '🎯 Cambia los números y cumple las pistas',
    sendero: '🎯 Pisa solo múltiplos de {m}', lotos: '🎯 Haz florecer todos los lotos'
  };
  let tPrev = 0;
  function bucle() {
    if (!st) return; const t = performance.now() / 1000, dt = Math.min(.05, tPrev ? t - tPrev : .016); tPrev = t; if (def.paso) { try { def.paso(st, dt, t); } catch (e) { console.warn('[retos] paso', e); } } if (!st) return;
    try { def.pintar(c, st, t); pintarFx(c, dt); if (st.fin) triunfo(c); marco(c); } catch (e) { console.warn('[retos] dibujo', e); }
    if (st.fin && performance.now() - st.fin > 1200) avanzar();
    raf = requestAnimationFrame(bucle);
  }
  function avanzar() { if (!st || !st.fin) return; const a = st.accion, nc = st.noCierra; st.fin = 0; st.accion = null; st.noCierra = false; if (!nc) P.cerrar(); if (a) a(); }   // con etapa siguiente la ventana sigue abierta
  P._siguiente = function () { if (!st) return; const r = st.r; montar(r); decir('Etapa ' + ((r.etapa || 0) + 1) + ' de ' + (r.etapas || 1) + ': ¡un poco más difícil!'); };
  const R = 'assets/nivel1/retos/';
  const ICO_RETO = { puente: R + 'bambu_b.png', estanque: R + 'roca_musgo.png', espejos: R + 'espejo_a.png', balanza: R + 'pesa_5.png', sendero: R + 'losa.png', lotos: R + 'loto.png',
    losasz: 'assets/nivel1/decorado_extra/cartel_flecha.png', secuencias: 'assets/nivel1/puzzles/pedestal_on.png', trasvase: 'assets/nivel1/objetos_extra/frasco_luz.png', candado: 'assets/nivel1/objetos_extra/llave_dorada.png' };   // icono junto al título de cada ventana
  function montar(r) {
    def = DEFS[r.tipo]; st = /** @type {any} */ ({ r, msg: '' }); def.init(st, r);
    tituloEl.textContent = def.titulo.replace(/^[^A-Za-zÀ-ú0-9]+/, ''); const ic = el && el.querySelector('.rtIcoReto img'); if (ic) ic.src = ICO_RETO[r.tipo] || R + 'roca.png'; const ayuda = def.ayuda.replace(/\{u\}/g, st.u).replace('{k}', st.plan ? st.plan.k : '').replace('{tabla}', st.plan ? st.plan.tabla : '').replace(/\{m\}/g, st.sd ? st.sd.m : ''); st.completa = ayuda; st.corta = (MISION[r.tipo] || ayuda).replace('{u}', st.u).replace('{m}', st.sd ? st.sd.m : ''); decir(st.corta); refrescarBotones();
  }
  P.activo = () => !!st;
  P.abrir = function (r, a) {
    if (st || typeof document === 'undefined') return; const raiz = document.getElementById('n1Root'), tipo = DEFS[r.tipo]; if (!raiz || !tipo) return;
    api = a; estilos(); const s = api.S(); prevEleg = s.eligiendo; s.eligiendo = true; s.apunta = null; Object.keys(api.core.keys).forEach(k => { api.core.keys[k] = 0; });
    el = document.createElement('div'); el.className = 'n1Panel'; el.id = 'n1RetoPanel'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.innerHTML = '<div class="n1Card rtCaja"><div class="rtCab"><span class="rtHeroe"><img class="rtRet" alt=""><img class="rtAro" alt=""></span><h2></h2><span class="rtIcoReto"><img alt=""></span></div><p class="rtMsg" aria-live="polite"></p><canvas width="' + CW + '" height="' + CH + '"></canvas><div class="n1Fila rtBtns"></div></div>'; raiz.appendChild(el);
    precargar(); const ri = el.querySelector('.rtRet'), ra = el.querySelector('.rtAro'); if (ri) ri.src = XM['ret_' + heroeId()]; if (ra) ra.src = XM.medallon;
    tituloEl = el.querySelector('h2'); msgEl = el.querySelector('.rtMsg'); btnsEl = el.querySelector('.rtBtns'); cv = el.querySelector('canvas'); c = cv.getContext('2d'); el.setAttribute('aria-label', tipo.titulo);
    cv.addEventListener('pointerdown', ev => { ev.preventDefault(); if (!st) return; const rc = cv.getBoundingClientRect(); const k = Math.min(rc.width / CW, rc.height / CH) || 1; def.clic(st, (ev.clientX - rc.left - (rc.width - CW * k) / 2) / k, (ev.clientY - rc.top - (rc.height - CH * k) / 2) / k); });
    el.addEventListener('pointerdown', ev => ev.stopPropagation());
    P.teclas = {}; if (window.addEventListener) window.addEventListener('keyup', alSoltar, true); montar(r); raf = requestAnimationFrame(bucle);
  };
  P.cerrar = function () {
    if (!st) return; if (window.removeEventListener) window.removeEventListener('keyup', alSoltar, true); P.teclas = {}; cancelAnimationFrame(raf); raf = 0; const s = api && api.S(); if (s) s.eligiendo = prevEleg; if (el) el.remove(); el = null; st = null; def = null; cv = null; c = null; fx.length = 0; tPrev = 0;
    if (api) Object.keys(api.core.keys).forEach(k => { api.core.keys[k] = 0; });
  };
  P.teclas = {};
  const alSoltar = e => { delete P.teclas[e.code]; };
  P.tecla = function (e) {
    if (!st || !def) return; if (e.code === 'Escape' || e.code === 'KeyQ') { P.cerrar(); return; } P.teclas[e.code] = 1; def.tecla(st, e.code);
  };
  P._defs = DEFS; P._ventana = () => ({ st, def, avanzar });   // para pruebas
})();
