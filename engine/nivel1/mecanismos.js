/* Mecanismos del Nivel 1: ESPEJOS DE LUZ y BALANCÍN DE PESAS (acertijos que se responden moviendo cosas del mundo).
 * Los datos los genera gen-nivel.js (estaciones con mecanica 'espejos' / 'balancin'); la lógica pura está en mecanismos-logica.js.
 * Se engancha a elementos.js con N1mec.paso / alReaparecer / dibujar / luces. La respuesta se registra con core.resolver (igual que los demás acertijos),
 * pero aquí equivocarse NO quita vida: solo cuenta el error y se puede volver a intentar (es para primaria, sin estrés). */
(function () {
  'use strict';
  const core = window.N1core, { G, clamp, rect, cruza } = core;
  const L = window.MecLogica;
  const S = () => core.S();
  const cx = () => core.cx;
  const M = {};
  window.N1mec = M;

  // ---------- arte ----------
  const A = 'assets/nivel1/mecanismos/';
  const NOM = ['espejo_bronce', 'base_giratoria', 'linterna_apagada', 'linterna_encendida', 'cristal_apagado', 'cristal_encendido', 'plataforma_colgante',
    'polea', 'balancin_tabla', 'pivote_piedra', 'contrapeso_roca', 'pesa_pequena'];
  const im = {}; let cargando = false;
  function cargar() { if (cargando) return; cargando = true; NOM.forEach(n => { const i = new Image(); i.onload = () => { im[n] = i; }; i.onerror = () => console.warn('[mecanismos] falta', n); i.src = A + n + '.png'; }); }
  const EXTRA = { tambor_taiko: 'assets/nivel1/items_jefe/tambor_taiko.png', palanca_off: 'assets/nivel1/objetos_extra/palanca_apagada.png', palanca_on: 'assets/nivel1/objetos_extra/palanca_encendida.png' };
  function cargarExtra() { Object.keys(EXTRA).forEach(n => { const i = new Image(); i.onload = () => { im[n] = i; }; i.onerror = () => console.warn('[mecanismos] falta', n); i.src = EXTRA[n]; }); }
  M.imagenes = im; cargar(); cargarExtra();

  const FUENTE = 'Lilita One,Inter,system-ui,sans-serif';
  const lista = tipo => S().est.filter(e => e.mecanica === tipo);
  const cerca = (e, d) => Math.abs(S().h.x - (e.x0 + e.ancho / 2)) < (d || 1400);
  // ¿golpeó el jugador esta caja (tajo o shuriken)? Cada golpe cuenta una sola vez
  function golpe(caja) {
    const s = S(); let g = !!(s.tajo && cruza(s.tajo, caja));
    s.shur.forEach(q => { if (!q.golpe && !q.obj && cruza(rect(q.x - 16, q.y - 16, 32, 32), caja)) { g = true; q.golpe = true; q.t = 0; } });
    return g;
  }
  const dibujar_img = (n, x, base, w, o) => {
    const m = im[n]; if (!m) return 0; const c = cx(), h = m.height * w / m.width; o = o || {};
    c.save(); if (o.a !== undefined) c.globalAlpha = o.a; c.drawImage(m, x - w / 2, base - h, w, h); c.restore(); return h;
  };
  function etiqueta(txt, x, y, tam, col) {
    const c = cx(); c.save(); c.font = tam + 'px ' + FUENTE; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = Math.max(4, tam * .22);
    c.strokeStyle = 'rgba(10,6,28,.9)'; c.strokeText(txt, x, y); c.fillStyle = col || '#fff'; c.fillText(txt, x, y); c.restore();
  }
  const resolver = (e, ok, x, y) => { if (core.resolver) core.resolver(e, ok, x, y); };

  // =====================================================================================================================
  //  ESPEJOS DE LUZ
  // =====================================================================================================================
  const LENTE = { fx: .56, fy: .52, w: 150 };   // dónde está la lente en el dibujo de la linterna (fracción del ancho/alto)
  function lentePos(m) { const h = im.linterna_apagada ? im.linterna_apagada.height * LENTE.w / im.linterna_apagada.width : 177; return { x: m.lx + (LENTE.fx - .5) * LENTE.w, y: G + 4 - h * (1 - LENTE.fy) }; }

  function pasoEspejo(e, dt) {
    const s = S(), m = e.mec, h = s.h; if (m.t === undefined) { m.t = 0; m.giro = 1; m.pos = m.estado; m.cd = 0; m.dwell = 0; m.evaluado = -1; m.flash = {}; }
    m.t += dt; m.giro = Math.min(1, m.giro + dt * 5); m.cd = Math.max(0, m.cd - dt);
    Object.keys(m.flash).forEach(k => { m.flash[k] = Math.max(0, m.flash[k] - dt); });
    if (e.resuelta) { const c = e.objetos.find(q => q.correcto); if (m.estado !== c.k) { m.estado = c.k; m.giro = 0; } return; }
    // golpear el espejo = girarlo a la siguiente posición
    const caja = rect(m.mx - 80, G - 230, 160, 235);
    if (m.cd <= 0 && golpe(caja)) {
      m.cd = .38; m.pos = m.estado; m.estado = L.siguientePos(m.estado); m.giro = 0; m.girado = true; e.girado = true; m.dwell = 0;
      core.chispas(m.mx, m.by, 10, '#ffe27a'); s.shake = Math.max(s.shake || 0, .05);
    }
    // el rayo apunta a un cristal: si se queda ahí un momento, cuenta como respuesta (solo después de que el jugador giró el espejo)
    if (m.girado && m.evaluado !== m.estado && m.giro >= 1) {
      m.dwell += dt;
      if (m.dwell >= .75) {
        m.evaluado = m.estado; const c = e.objetos[m.estado];
        if (c.correcto) { resolver(e, true, c.x, c.y); core.chispas(c.x, c.y, 34, '#9fe8ff'); m.flash.ok = 1.2; }
        else { resolver(e, false, c.x, c.y); m.flash['k' + c.k] = .9; s.shake = Math.max(s.shake || 0, .12); core.texto(c.x, c.y - 120, 'Ese no es', '#ffb3a8'); }
      }
    } else if (m.evaluado !== m.estado) m.dwell = 0;
    // un aviso la primera vez que el jugador se acerca
    if (!m.dicho && Math.abs(h.x - m.lx) < 600) { m.dicho = true; s.aviso = { t: 4.2, s: 'ESPEJO DE LUZ: golpéalo con tu espada (C) para girarlo y apuntar el rayo' }; }
  }

  // camino del rayo: linterna → espejo → cristal elegido
  function caminoRayo(e) {
    const m = e.mec, ln = lentePos(m), c = e.objetos[m.estado];
    return [{ x: ln.x, y: ln.y }, { x: m.mx, y: ln.y }, { x: c.x, y: c.y }];
  }

  function dibujarRayo(e, s) {
    const c = cx(), m = e.mec, ruta = caminoRayo(e);
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.lineJoin = 'round';
    const pasar = (w, col) => { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); ruta.forEach((p, i) => { const x = p.x - s.cam; if (i) c.lineTo(x, p.y); else c.moveTo(x, p.y); }); c.stroke(); };
    const flick = .85 + .15 * Math.sin((m.t || 0) * 18);
    pasar(20, 'rgba(255,200,80,' + (.16 * flick) + ')'); pasar(9, 'rgba(255,230,140,' + (.45 * flick) + ')'); pasar(3.2, 'rgba(255,255,235,.95)');
    // destellos que viajan por el rayo
    let total = 0; const seg = []; for (let i = 1; i < ruta.length; i++) { const d = Math.hypot(ruta[i].x - ruta[i - 1].x, ruta[i].y - ruta[i - 1].y); seg.push(d); total += d; }
    for (let k = 0; k < 6; k++) {
      let d = (((m.t || 0) * 260 + k * total / 6) % total), i = 0; while (i < seg.length - 1 && d > seg[i]) { d -= seg[i]; i++; }
      const a = ruta[i], b = ruta[i + 1], f = d / (seg[i] || 1); c.fillStyle = 'rgba(255,250,210,.8)'; c.beginPath(); c.arc(a.x + (b.x - a.x) * f - s.cam, a.y + (b.y - a.y) * f, 3.4, 0, 7); c.fill();
    }
    c.restore();
  }

  function dibujarEspejoObj(e, s) {
    const c = cx(), m = e.mec, ln = lentePos(m), x = m.mx - s.cam;
    // base y espejo
    dibujar_img('base_giratoria', x, G + 4, 150);
    const hb = im.base_giratoria ? im.base_giratoria.height * 150 / im.base_giratoria.width : 82;
    void hb;
    const mi = im.espejo_bronce; if (!mi) return;
    // la inclinación del espejo es la que reflejaría el rayo hacia el cristal; al girar se interpola desde la posición anterior
    const angDe = k => L.normalEspejo(L.anguloSalida({ crist: e.objetos, by: m.by, mx: m.mx }, k));
    let a0 = angDe(m.pos === undefined ? m.estado : m.pos), a1 = angDe(m.estado); const k = 1 - Math.pow(1 - clamp(m.giro, 0, 1), 3);
    let d = a1 - a0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    const ang = a0 + d * k, sw = m.giro < 1 ? Math.sin(m.giro * Math.PI) * 6 : 0;
    c.save(); c.translate(x, ln.y); c.rotate(ang); c.scale(.36, 1); c.drawImage(mi, -58, -63 - sw * 0, 116, 126); c.restore();
    // brillo del espejo cuando el rayo lo toca
    c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, ln.y, 2, x, ln.y, 46); g.addColorStop(0, 'rgba(255,240,170,.7)'); g.addColorStop(1, 'rgba(255,200,80,0)'); c.fillStyle = g; c.fillRect(x - 50, ln.y - 50, 100, 100); c.restore();
    if (!m.girado && cerca(e, 700)) {   // invitación: flechita sobre el espejo hasta que se golpea por primera vez
      c.save(); c.globalAlpha = .8 + .2 * Math.sin(s.t * 6); etiqueta('⚔ golpéame', x, ln.y - 112 + Math.sin(s.t * 4) * 5, 20, '#ffe27a'); c.restore();
    }
  }

  function dibujarLinterna(e, s) {
    const m = e.mec, x = m.lx - s.cam, n = im.linterna_encendida && im.linterna_apagada ? 'linterna_encendida' : 'linterna_apagada';
    const ap = im.linterna_apagada; if (!ap) return; const esc = LENTE.w / ap.width, enc = im.linterna_encendida;
    if (n === 'linterna_encendida' && enc) { const w = enc.width * esc, h = enc.height * esc; cx().drawImage(enc, x - w / 2, G + 4 - h, w, h); } else dibujar_img('linterna_apagada', x, G + 4, LENTE.w);
  }

  function dibujarCristal(e, c0, s) {
    const m = e.mec, c = cx(), x = c0.x - s.cam, y = c0.y, w = 104, esq = im.cristal_apagado;
    const luz = m.estado === c0.k, flash = m.flash && m.flash['k' + c0.k] > 0, ok = e.resuelta && c0.correcto;
    // plataforma colgante (los dos cristales de arriba): la cuerda sube hasta el borde de la pantalla
    if (c0.k > 0 && im.plataforma_colgante) {
      const pw = 176, ph = im.plataforma_colgante.height * pw / im.plataforma_colgante.width, top = y + 97 - ph * .62;
      c.save(); c.strokeStyle = 'rgba(96,66,34,.95)'; c.lineWidth = 5; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, top + 4); c.stroke(); c.restore();
      c.drawImage(im.plataforma_colgante, x - pw / 2, top, pw, ph);
    }
    const hh = esq ? esq.height * w / esq.width : 162, base = y + 0.60 * hh;
    if (esq) {
      const encendido = luz || ok, mi = encendido ? im.cristal_encendido : esq;
      if (mi) { const ww = encendido ? mi.width * (w / esq.width) : w, h2 = mi.height * ww / mi.width; c.drawImage(mi, x - ww / 2, base - h2 + (encendido ? 4 : 0), ww, h2); }
    }
    if (flash) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = m.flash['k' + c0.k] / .9; const g = c.createRadialGradient(x, y, 4, x, y, 90); g.addColorStop(0, '#ff5a3a'); g.addColorStop(1, 'rgba(255,60,30,0)'); c.fillStyle = g; c.fillRect(x - 100, y - 100, 200, 200); c.restore(); }
    etiqueta(String(c0.valor), x, y - 0.40 * hh - 20, 32, ok ? '#9ff5b8' : flash ? '#ff9a8a' : '#fff');
  }

  // =====================================================================================================================
  //  BALANCÍN DE PESAS
  // =====================================================================================================================
  const PESA = 66, TABLA_H = 46, TABLA_W = 390;
  function pivoteY() { const p = im.pivote_piedra; const h = p ? p.height * 200 / p.width : 150; return G + 4 - h + 6; }
  function extremoDer(b) { const py = pivoteY() - TABLA_H / 2, a = b.ang; return { x: b.px + Math.cos(a) * b.mitad, y: py + Math.sin(a) * b.mitad, a }; }

  function pasoBalancin(e, dt) {
    const s = S(), b = e.bal, h = s.h; if (b.t0 === undefined) { b.t0 = 0; b.cd = 0; b.cae = []; b.cuelga = 1; b.pasa = 0; b.ok = 0; b.vel = 0; b.shk = 0; }
    b.t0 += dt; b.cd = Math.max(0, b.cd - dt); b.shk = Math.max(0, b.shk - dt); b.cuelga = Math.min(1, b.cuelga + dt * 2.4);
    // tabla: muelle hacia la inclinación que corresponde al peso
    const obj = L.inclinacion(b.total, b.N), f = (obj - b.ang) * 90 - b.vel * 9; b.vel += f * dt; b.ang += b.vel * dt;
    // pesas que caen
    for (let i = b.cae.length - 1; i >= 0; i--) {
      const p = b.cae[i]; p.t += dt / .55; if (p.t >= 1) {
        b.cae.splice(i, 1); b.total += b.t; b.pesas++; const d = extremoDer(b); core.chispas(d.x - 50, d.y - 40, 8, '#ffe27a'); s.shake = Math.max(s.shake || 0, .07); b.vel += .35;
        const v = L.veredicto(b.total, b.N);
        if (v === 'ok') { b.ok = 1; resolver(e, true, d.x - 40, d.y - 120); core.chispas(b.px, G - 200, 30, '#7dff9a'); }
        else if (v === 'pasa') { b.pasa = 1.1; b.shk = .5; resolver(e, false, d.x - 40, d.y - 100); core.texto(b.px, G - 330, '¡Te pasaste de ' + b.N + '!', '#ffb3a8'); }
      }
    }
    if (b.pasa > 0) { b.pasa -= dt; if (b.pasa <= 0) { b.total = 0; b.pesas = 0; b.cuelga = 0; core.texto(b.px, G - 300, 'Empieza otra vez', '#fff'); } }
    // golpear la polea suelta una pesa
    if (!e.resuelta && b.cd <= 0 && b.pasa <= 0 && b.cae.length === 0) {
      if (golpe(rect(b.posteX - 80, G - 330, 160, 335))) {
        b.cd = .5; b.cae.push({ t: 0, x0: b.posteX - 70, y0: G - 200 }); b.cuelga = 0; core.chispas(b.posteX, G - 260, 8, '#fff'); b.hecho = true;
      }
    }
    if (!b.dicho && Math.abs(h.x - b.px) < 700) { b.dicho = true; s.aviso = { t: 4.6, s: 'BALANCÍN: golpea la polea (C) para soltar pesas hasta equilibrar. Cada pesa vale ' + b.t }; }
  }

  function dibujarBalancin(e, s) {
    const c = cx(), b = e.bal; if (b.t0 === undefined) return; const px = b.px - s.cam, py = pivoteY(), a = b.ang, sh = b.shk > 0 ? Math.sin(b.shk * 70) * 4 * b.shk : 0;
    dibujar_img('pivote_piedra', px, G + 4, 200);
    c.save(); c.translate(px + sh, py - TABLA_H / 2); c.rotate(a);
    if (im.balancin_tabla) c.drawImage(im.balancin_tabla, -TABLA_W / 2, -TABLA_H / 2, TABLA_W, TABLA_H);
    // piedra de N a la izquierda
    const r = im.contrapeso_roca; if (r) { const rw = 150, rh = r.height * rw / r.width; c.drawImage(r, -b.mitad + 6 - rw / 2, -TABLA_H / 2 - rh + 8, rw, rh); etiqueta(String(b.N), -b.mitad + 6, -TABLA_H / 2 - rh * .38, 36, '#fff'); }
    // pila de pesas a la derecha
    const pe = im.pesa_pequena; if (pe) L.pila(b.pesas, PESA).forEach(q => { const ph = pe.height * PESA / pe.width; c.drawImage(pe, b.mitad + q.dx - PESA / 2 + 18, -TABLA_H / 2 + q.dy - ph + 6, PESA, ph); etiqueta(String(b.t), b.mitad + q.dx + 18, -TABLA_H / 2 + q.dy - ph * .42, 22, '#e8f0ff'); });
    c.restore();
    // polea con la pesa colgada
    const x = b.posteX - s.cam, top = G - 290;
    c.save(); c.fillStyle = '#6b4a2a'; c.strokeStyle = '#0b1a2b'; c.lineWidth = 4; c.beginPath(); c.rect(x - 11, top + 60, 22, G + 4 - (top + 60)); c.fill(); c.stroke(); c.restore();
    const ph = dibujar_img('polea', x, top + 140, 132) || 0; void ph;
    if (!e.resuelta && b.pasa <= 0 && b.cae.length === 0 && im.pesa_pequena) {
      const k = b.cuelga, py2 = top + 150 + (1 - k) * -30, ww = PESA * k, hh = im.pesa_pequena.height * ww / im.pesa_pequena.width;
      c.save(); c.strokeStyle = 'rgba(150,112,60,.95)'; c.lineWidth = 4; c.beginPath(); c.moveTo(x - 62, top + 60); c.lineTo(x - 62, py2 - hh); c.stroke(); c.restore();
      c.drawImage(im.pesa_pequena, x - 62 - ww / 2, py2 - hh, ww, hh); etiqueta(String(b.t), x - 62, py2 - hh * .45, 22 * k, '#e8f0ff');
    }
    if (!b.hecho && !e.resuelta && cerca(e, 700)) { c.save(); c.globalAlpha = .8 + .2 * Math.sin(s.t * 6); etiqueta('⚔ golpea la polea', x, top - 12 + Math.sin(s.t * 4) * 5, 20, '#ffe27a'); c.restore(); }
    // pesas en el aire
    b.cae.forEach(p => {
      const d = extremoDer(b), tx = d.x - 18 - s.cam, ty = d.y - TABLA_H / 2 - (pe ? pe.height * PESA / pe.width : 60) * (1 + Math.floor(b.pesas / 3) * .86) + 10, f = p.t * p.t;
      const xx = (p.x0 - s.cam) + (tx - (p.x0 - s.cam)) * p.t, yy = p.y0 + (ty - p.y0) * f; if (pe) c.drawImage(pe, xx - PESA / 2, yy, PESA, pe.height * PESA / pe.width);
    });
    // la cuenta
    const txt = L.textoCuenta(b.pesas, b.t); if (txt && b.pasa <= 0) etiqueta(txt, px + b.mitad * .55, py - 235 - Math.floor((b.pesas - 1) / 3) * 36, 30, b.ok ? '#9ff5b8' : '#ffe27a');
    if (b.pasa > 0) etiqueta(b.total + ' > ' + b.N, px + b.mitad * .55, py - 235, 32, '#ff9a8a');
  }

  // =====================================================================================================================
  //  TAMBORES DE RITMO  (zona del Templo)
  // =====================================================================================================================
  let audio = null;
  function tono(k) {   // una nota por tambor (do-re-mi…) para que el ritmo se OIGA; si el navegador no deja, no pasa nada
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume();
      const o = audio.createOscillator(), g = audio.createGain(), f = [261.6, 293.7, 329.6, 392, 440, 523.3][k % 6], t = audio.currentTime;
      o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.16, t); g.gain.exponentialRampToValueAtTime(.001, t + .45); o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + .5);
    } catch (e) { /* sin sonido */ }
  }
  const CAJA_TAMBOR = d => rect(d.x - 72, G - 175, 144, 180);
  function pasoTambores(e, dt) {
    const s = S(), T = e.tam, h = s.h; if (T.t0 === undefined) { T.t0 = 0; T.fase = 'espera'; T.demo = 0; T.cd = 0; T.glow = {}; T.flash = {}; T.dado = {}; T.pausa = 0; T.dicho = false; }
    T.t0 += dt; T.cd = Math.max(0, T.cd - dt);
    Object.keys(T.glow).forEach(k => { if (T.glow[k] < 50) T.glow[k] = Math.max(0, T.glow[k] - dt); }); Object.keys(T.flash).forEach(k => { T.flash[k] = Math.max(0, T.flash[k] - dt); });
    if (e.resuelta) { if (T.fase !== 'fin') { T.fase = 'fin'; e.objetos.forEach(d => { T.glow[d.k] = 99; }); } return; }
    const primero = e.objetos[0];
    if (T.fase === 'espera') { if (Math.abs(h.x - primero.x) < 760) { T.fase = 'demo'; T.demo = 0; T.dado = {}; if (!T.dicho) { T.dicho = true; s.aviso = { t: 4.4, s: 'TAMBORES: escucha el ritmo (cuenta de ' + T.t + ' en ' + T.t + ') y repítelo con la espada (C)' }; } } return; }
    if (T.fase === 'pausa') { T.pausa -= dt; if (T.pausa <= 0) { T.fase = 'demo'; T.demo = 0; T.dado = {}; } return; }
    if (T.fase === 'demo') {
      T.demo += dt; const tm = L.tiemposDemo(T.n);
      tm.forEach((t0, k) => { if (T.demo >= t0 && !T.dado[k]) { T.dado[k] = true; T.glow[k] = .6; tono(k); const d = e.objetos.find(q => q.k === k); core.chispas(d.x, d.y - 120, 6, '#ffd36a'); } });
      if (T.demo > tm[T.n - 1] + .9) { T.fase = 'juego'; T.sig = 0; Object.keys(T.glow).forEach(k => { T.glow[k] = 0; }); s.aviso = { t: 2.4, s: '¡TU TURNO! Golpea los tambores en el mismo orden' }; }
      return;
    }
    // fase de juego: un golpe de espada = un tambor (el más cercano al frente del héroe)
    if (T.cd > 0) return; const c = s.tajo;
    /** @type {any} */
    let d = null;
    if (c) { let mejor = 1e9; e.objetos.forEach(q => { if (cruza(c, CAJA_TAMBOR(q))) { const dd = Math.abs(q.x - (h.x + h.dir * 70)); if (dd < mejor) { mejor = dd; d = q; } } }); }
    if (!d) s.shur.forEach(q => { if (d || q.golpe || q.obj) return; e.objetos.forEach(t => { if (!d && cruza(rect(q.x - 16, q.y - 16, 32, 32), CAJA_TAMBOR(t))) { d = t; q.golpe = true; q.t = 0; } }); });
    if (!d) return;
    T.cd = .28; const v = L.golpeTambor(T.sig, d.k, T.n); tono(d.k); core.chispas(d.x, d.y - 110, 10, '#ffd36a');
    if (v === 'mal') {
      T.flash[d.k] = .8; T.sig = 0; Object.keys(T.glow).forEach(k => { T.glow[k] = 0; }); resolver(e, false, d.x, d.y - 120); core.texto(d.x, d.y - 190, 'Escucha otra vez', '#ffb3a8'); s.shake = Math.max(s.shake || 0, .1);
      T.fase = 'pausa'; T.pausa = 1.3;
    } else {
      T.glow[d.k] = 99; T.sig++;
      if (v === 'termina') { resolver(e, true, d.x, d.y - 120); core.chispas(d.x, d.y - 120, 32, '#ffe27a'); }
    }
  }
  function dibujarTambores(e, s) {
    const T = e.tam, c = cx(); if (T.t0 === undefined) return; const im0 = im.tambor_taiko; if (!im0) return;
    const w = 150, h = im0.height * w / im0.width;
    e.objetos.forEach(d => {
      const x = d.x - s.cam, g = T.glow[d.k] || 0, f = T.flash[d.k] || 0, vivo = g > 0, k = vivo ? 1 + (g < 50 ? Math.sin(Math.min(g, .6) / .6 * Math.PI) * .06 : 0) : 1;
      c.save(); c.translate(x, G + 4); c.scale(k, k); c.drawImage(im0, -w / 2, -h, w, h); c.restore();
      if (vivo || f > 0) { c.save(); c.globalCompositeOperation = 'lighter'; const a = g > 50 ? .55 : Math.min(1, g / .5) * .8, gr = c.createRadialGradient(x, G - h * .5, 6, x, G - h * .5, 120); gr.addColorStop(0, f > 0 ? 'rgba(255,80,50,' + f + ')' : 'rgba(255,210,100,' + a + ')'); gr.addColorStop(1, 'rgba(255,150,50,0)'); c.fillStyle = gr; c.fillRect(x - 130, G - h * .5 - 130, 260, 260); c.restore(); }
      etiqueta(String(d.valor), x, G - h * .46, 34, f > 0 ? '#ff9a8a' : g > 50 ? '#9ff5b8' : '#fff');
    });
    // progreso: una fila de puntitos sobre los tambores (cuántos llevas del ritmo)
    const cxm = (e.objetos[0].x + e.objetos[e.objetos.length - 1].x) / 2 - s.cam, py = G - h - 46;
    for (let i = 0; i < T.n; i++) { c.beginPath(); c.arc(cxm + (i - (T.n - 1) / 2) * 30, py, 9, 0, 7); const on = e.resuelta || i < (T.sig || 0), pulso = T.fase === 'demo' && T.dado && T.dado[i]; c.fillStyle = on ? '#9ff5b8' : pulso ? '#ffd36a' : 'rgba(255,255,255,.25)'; c.fill(); c.lineWidth = 3; c.strokeStyle = 'rgba(10,6,28,.85)'; c.stroke(); }
    if (T.fase === 'demo') etiqueta('🥁 escucha…', cxm, py - 34, 26, '#ffe27a'); else if (T.fase === 'juego' && !e.resuelta) etiqueta('tu turno', cxm, py - 34, 26, '#ffe27a');
  }

  // =====================================================================================================================
  //  LABERINTO DE COMPUERTAS  (zona del Templo): palancas que cambian compuertas
  // =====================================================================================================================
  const COL = { rojo: '#ff5a4e', azul: '#4ea8ff', verde: '#5fe07a', dorado: '#ffd24a' };
  function labs() {
    const s = S(), N = s.N; if (!N._mec) N._mec = { pal: N.elem.filter(q => q.t === 'palancaT'), pan: N.elem.filter(q => q.t === 'labPanel') };
    return N._mec;
  }
  const rejasDe = (ids) => S().N.muros.filter(m => ids.indexOf(m.id) >= 0);
  function labAbierto(p) { return rejasDe(p.ids).every(m => m.abierta); }
  function pasoLaberintos(dt) {
    const s = S(), h = s.h, Q = labs(); if (!Q.pal.length) return;
    Q.pal.forEach(l => { l.cd = Math.max(0, (l.cd || 0) - dt); });
    Q.pan.forEach(p => {
      if (Math.abs(h.x - p.x) > 900) return; p.cd = Math.max(0, (p.cd || 0) - dt);
      if (!p.dicho) { p.dicho = true; p.golpes = 0; p.ayuda = 0; }
      const pals = Q.pal.filter(l => l.lab === p.k);
      // un solo golpe de espada mueve UNA palanca (la más cercana al frente del héroe); los shuriken no cuentan (así nadie se queda encerrado)
      if (p.cd <= 0 && s.tajo) {
        /** @type {any} */
        let l = null, mejor = 1e9; pals.forEach(q => { if (cruza(s.tajo, rect(q.x - 42, q.y - 100, 84, 110))) { const d = Math.abs(q.x - (h.x + h.dir * 70)); if (d < mejor) { mejor = d; l = q; } } });
        if (l) {
          p.cd = .4; l.on = !l.on; p.golpes++; rejasDe(l.toggles).forEach(m => { if (m.abierta && Math.abs(h.x - m.x) < 90) return; m.abierta = !m.abierta; core.chispas(m.x + 18, G - 260, 10, m.abierta ? '#8dff9d' : '#ff8a7a'); });
          core.chispas(l.x, l.y - 60, 14, COL[l.color] || '#ffe27a'); core.texto(l.x, l.y - 130, '¡CLAC!', COL[l.color] || '#ffe27a'); s.shake = Math.max(s.shake || 0, .05);
          if (!p.hecho && labAbierto(p)) { p.hecho = true; s.aviso = { t: 2.6, s: '¡TODAS LAS COMPUERTAS ABIERTAS!' }; rejasDe(p.ids).forEach(m => core.chispas(m.x + 18, G - 200, 18, '#8dff9d')); }
          // ayuda: tras 12 golpes sin resolver, dice qué palancas tirar (calculado desde el estado actual)
          else if (!p.hecho && p.golpes - p.ayuda * 12 >= 12) {
            const M = pals.map(q => rejasDe(p.ids).map(m => q.toggles.indexOf(m.id) >= 0)), est = rejasDe(p.ids).map(m => !!m.abierta), sol = L.minimaSolucion(M, est);
            if (sol) { p.ayuda++; s.aviso = { t: 5, s: 'PISTA: tira ' + (sol.length === 1 ? 'la palanca ' : 'las palancas ') + sol.map(i => pals[i].color).join(' y ') + ' (una vez cada una)' }; }
          }
        }
      }
      if (!p.visto && Math.abs(h.x - p.x) < 520) { p.visto = true; s.aviso = { t: 4.6, s: 'LABERINTO: cada palanca cambia algunas compuertas. ¡Deja TODAS abiertas! (espada C)' }; }
    });
  }
  function dibujarLaberinto(capa, s) {
    const c = cx(), Q = labs(); if (!Q.pal.length) return;
    if (capa === 'atras') {
      Q.pal.forEach(l => {
        const x = l.x - s.cam; if (x < -150 || x > 1430) return; const o = l.on ? im.palanca_on : im.palanca_off; if (!o) return;
        const bw = im.palanca_off ? im.palanca_off.width : o.width, w = 105 * o.width / bw, hh = o.height * w / o.width; c.drawImage(o, x - w / 2, l.y + 2 - hh, w, hh);
        const col = COL[l.color] || '#fff', gy = l.y - 124 + Math.sin(s.t * 3 + l.x) * 3;
        c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, gy, 2, x, gy, 30); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - 32, gy - 32, 64, 64); c.restore();
        c.beginPath(); c.arc(x, gy, 11, 0, 7); c.fillStyle = col; c.fill(); c.lineWidth = 3.5; c.strokeStyle = 'rgba(10,6,28,.9)'; c.stroke();
      });
      Q.pan.forEach(p => {   // tablero de luces: una por compuerta (verde = abierta, roja = cerrada)
        const rs = rejasDe(p.ids), x = p.x - s.cam, y = G - 292; if (x < -200 || x > 1480) return;
        const wb = rs.length * 46 + 22; c.save(); c.fillStyle = 'rgba(14,10,36,.72)'; c.strokeStyle = 'rgba(255,226,122,.55)'; c.lineWidth = 3; c.beginPath(); c.roundRect(x - wb / 2, y - 26, wb, 52, 14); c.fill(); c.stroke(); c.restore();
        rs.forEach((m, i) => { const lx = x - wb / 2 + 33 + i * 46; c.beginPath(); c.arc(lx, y, 14, 0, 7); c.fillStyle = m.abierta ? '#5ff08a' : '#ff5a4e'; c.fill(); c.lineWidth = 3; c.strokeStyle = 'rgba(10,6,28,.9)'; c.stroke(); etiqueta(String(i + 1), lx, y + 1, 17, '#10102a'); });
      });
    } else if (capa === 'frente') {   // sobre cada compuerta: su número y los puntitos de colores de las palancas que la cambian
      Q.pan.forEach(p => {
        const rs = rejasDe(p.ids); rs.forEach((m, i) => {
          const x = m.x + m.w / 2 - s.cam; if (x < -80 || x > 1360 || Math.abs(s.h.x - m.x) > 1500) return;
          const pals = Q.pal.filter(l => l.lab === p.k && l.toggles.indexOf(m.id) >= 0), y = G - 486;
          c.save(); c.fillStyle = 'rgba(14,10,36,.78)'; c.strokeStyle = m.abierta ? '#5ff08a' : '#ff5a4e'; c.lineWidth = 3; c.beginPath(); c.roundRect(x - 34, y - 24, 68, 48, 12); c.fill(); c.stroke(); c.restore();
          etiqueta(String(i + 1), x - 16, y - 1, 24, m.abierta ? '#9ff5b8' : '#ffb3a8');
          pals.forEach((l, j) => { c.beginPath(); c.arc(x + 6 + (j - (pals.length - 1) / 2) * 16 + 8, y - 1, 6.5, 0, 7); c.fillStyle = COL[l.color] || '#fff'; c.fill(); c.lineWidth = 2; c.strokeStyle = 'rgba(10,6,28,.9)'; c.stroke(); });
        });
      });
    }
  }

  // =====================================================================================================================
  //  ganchos de elementos.js
  // =====================================================================================================================
  M.paso = function (dt) {
    cargar(); const s = S(); if (!s || !s.est) return;
    s.est.forEach(e => { if (!cerca(e, 1700)) return; if (e.mecanica === 'espejos') pasoEspejo(e, dt); else if (e.mecanica === 'balancin') pasoBalancin(e, dt); else if (e.mecanica === 'tambores') pasoTambores(e, dt); });
    pasoLaberintos(dt);
  };
  M.alReaparecer = function () {
    { const s0 = S(); if (s0 && s0.est) s0.est.forEach(e => { if (e.mecanica === 'tambores' && e.tam && !e.resuelta) { e.tam.fase = 'espera'; e.tam.sig = 0; e.tam.glow = {}; e.tam.flash = {}; } }); }   // al reaparecer: lo resuelto queda resuelto; un balancín a medias se vacía
    const s = S(); if (!s || !s.est) return;
    s.est.forEach(e => { if (e.mecanica === 'balancin' && e.bal && !e.resuelta) { e.bal.total = 0; e.bal.pesas = 0; e.bal.cae = []; e.bal.pasa = 0; e.bal.ang = 0; e.bal.vel = 0; } });
  };
  M.dibujar = function (capa) {
    const s = S(); if (!s || !s.est) return; if (capa === 'atras' || capa === 'frente') dibujarLaberinto(capa, s); if (capa !== 'atras') return;
    s.est.forEach(e => {
      if (e.mecanica === 'tambores' && e.x0 < s.cam + 1280 + 200 && e.x0 + e.ancho > s.cam - 200) dibujarTambores(e, s);
      if (!(e.mecanica === 'espejos' || e.mecanica === 'balancin') || e.x0 > s.cam + 1280 + 200 || e.x0 + e.ancho < s.cam - 200) return;
      if (e.mecanica === 'espejos') {
        const m = e.mec; if (m.t === undefined) return;
        e.objetos.forEach(c0 => dibujarCristal(e, c0, s)); dibujarLinterna(e, s); dibujarRayo(e, s); dibujarEspejoObj(e, s);
      } else dibujarBalancin(e, s);
    });
  };
  M.luces = function (Ls) {   // en la cueva (oscura), la linterna y los cristales encendidos alumbran
    const s = S(); if (!s || !s.est) return;
    s.est.forEach(e => {
      if (e.mecanica === 'espejos' && e.mec && e.mec.t !== undefined && Math.abs(e.mec.mx - s.h.x) < 1100) { const ln = lentePos(e.mec); Ls.push({ x: e.mec.lx, y: ln.y, r: 210 }); Ls.push({ x: e.mec.mx, y: ln.y, r: 120 }); const c = e.objetos[e.mec.estado]; Ls.push({ x: c.x, y: c.y, r: 190 }); }
      if (e.mecanica === 'balancin' && e.bal && Math.abs(e.bal.px - s.h.x) < 1100) Ls.push({ x: e.bal.posteX, y: G - 200, r: 130 });
    });
  };
})();
