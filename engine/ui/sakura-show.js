/* engine/ui — SAKURA SHOW: la mini-intro sonora de Sumire Eve en el menú principal.
   Una escena corta que se repite: aparece con pétalos → CORRE → TAJO de katana que parte una multiplicación →
   lanza KUNAIS → explosión de pétalos → pose de VICTORIA → respira. Todo con los fotogramas reales de Sakura
   (assets/characters/sakura_assets/sakura/frames) y sonido sintetizado (el repo no usa archivos de audio).
   · Se pinta dentro del canvas del héroe de menu-2026.js (SakuraShow.paint) y se detiene solo si el menú se oculta.
   · El sonido suena en las 2 primeras vueltas y siempre que se toca a Sumire (respeta el botón 🔊 del menú).
   · Con "reducir movimiento" solo se ve su pose en reposo (y al tocarla, suena el destello).
   API: SakuraShow.paint(ctx, W, H, ahoraMs, ligero) · .tap() · .seek(segundos) · .T (duración del ciclo) */
(function () {
  'use strict';
  var BASE = 'assets/characters/sakura_assets/sakura/frames/';
  var REDUCIR = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var T = 10.6;                                   // duración de una vuelta (segundos)

  /* ---------- fotogramas ---------- */
  var ANIM = { idle: 10, run: 10, melee: 10, special: 10, hurt_death_win: 10 };
  var IMG = {};
  Object.keys(ANIM).forEach(function (a) {
    IMG[a] = [];
    for (var i = 1; i <= ANIM[a]; i++) {
      var im = new Image(); im.decoding = 'async';
      if (a !== 'idle') { try { im.fetchPriority = 'low'; } catch (e) { } }
      if (window.PrioridadCarga && PrioridadCarga.urgente) PrioridadCarga.urgente(im);
      im.src = BASE + a + '/sakura_' + a + '_' + (i < 10 ? '0' : '') + i + '.webp';
      IMG[a].push(im);
    }
  });
  function F(a, i) { var im = IMG[a][Math.max(0, Math.min(ANIM[a] - 1, i | 0))]; return im && im.complete && im.naturalWidth ? im : null; }

  /* ---------- sonido ---------- */
  var own = null;
  function actx() {
    try {
      if (typeof AC !== 'undefined' && AC) return AC;              // el contexto de audio del juego (respeta su silencio)
      if (!own) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; own = new C(); }
      return own;
    } catch (e) { return null; }
  }
  function mudo() { try { return typeof _muted !== 'undefined' && _muted; } catch (e) { return false; } }
  function listo() { var c = actx(); return !!(c && !mudo() && c.state === 'running'); }
  function despertar() { try { var c = actx(); if (c && !mudo() && c.state === 'suspended' && c.resume) c.resume(); } catch (e) { } }
  addEventListener('pointerdown', despertar, { capture: true, passive: true });
  addEventListener('keydown', despertar, { capture: true, passive: true });

  var ruidoBuf = null;
  function ruido(c, t, dur, f0, f1, vol, tipo) {
    if (!ruidoBuf || ruidoBuf.sampleRate !== c.sampleRate) {
      var n = Math.floor(c.sampleRate * 0.6); ruidoBuf = c.createBuffer(1, n, c.sampleRate);
      var d = ruidoBuf.getChannelData(0); for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    }
    var s = c.createBufferSource(); s.buffer = ruidoBuf;
    var f = c.createBiquadFilter(); f.type = tipo || 'bandpass'; f.Q.value = 1.1;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    var g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(c.destination); s.start(t); s.stop(t + Math.min(dur + 0.05, 0.58));
  }
  function tono(c, t, f0, f1, dur, tipo, vol) {
    var o = c.createOscillator(), g = c.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  var SND = {
    brillo: function (c, t) { ruido(c, t, 0.5, 600, 3400, 0.06, 'bandpass'); [784, 1047, 1319, 1568].forEach(function (f, i) { tono(c, t + 0.07 * i, f, f, 0.4, 'sine', 0.06); tono(c, t + 0.07 * i, f * 2, f * 2, 0.25, 'triangle', 0.02); }); },
    paso: function (c, t) { ruido(c, t, 0.07, 700, 220, 0.07, 'lowpass'); },
    viento: function (c, t) { ruido(c, t, 0.3, 400, 2600, 0.08, 'bandpass'); },
    shing: function (c, t) { ruido(c, t, 0.28, 3000, 9500, 0.08, 'highpass'); tono(c, t, 1760, 2637, 0.28, 'triangle', 0.05); },
    golpe: function (c, t) { tono(c, t, 160, 55, 0.24, 'sine', 0.2); ruido(c, t, 0.12, 900, 150, 0.1, 'lowpass'); tono(c, t, 1200, 600, 0.08, 'square', 0.03); },
    lanzar: function (c, t) { ruido(c, t, 0.14, 1400, 4200, 0.06, 'bandpass'); },
    clavar: function (c, t) { tono(c, t, 260, 120, 0.09, 'square', 0.08); ruido(c, t, 0.05, 2200, 900, 0.05, 'highpass'); },
    magia: function (c, t) { [523, 659, 784, 1047, 1319, 1568].forEach(function (f, i) { tono(c, t + 0.055 * i, f, f * 1.01, 0.32, 'triangle', 0.06); }); ruido(c, t, 0.5, 800, 5000, 0.05, 'bandpass'); },
    fanfarria: function (c, t) { [523, 659, 784, 1047].forEach(function (f, i) { tono(c, t + 0.09 * i, f, f, 0.22, 'square', 0.05); }); tono(c, t + 0.4, 1047, 1047, 0.55, 'triangle', 0.07); tono(c, t + 0.4, 1319, 1319, 0.55, 'sine', 0.05); }
  };
  var sonidoOn = true;
  function sonar(n) { if (!sonidoOn || !listo()) return; try { SND[n](actx(), actx().currentTime + 0.005); } catch (e) { } }

  /* ---------- estado ---------- */
  var t0 = null, ultimo = 0, vuelta = 0, disparados = {}, parts = [], textos = [], tocado = 0, perdido = false;
  function reiniciar(ahora, conSonido) { t0 = ahora; disparados = {}; parts = []; textos = []; sonidoOn = conSonido !== false; }
  function una(clave, t, tiempo, fn) { if (t >= tiempo && !disparados[clave]) { disparados[clave] = 1; fn(); } }
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var cl = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var ss = function (a, b, x) { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  var eo = function (x) { return 1 - Math.pow(1 - cl(x, 0, 1), 3); };

  /* ---------- partículas ---------- */
  function petalos(x, y, n, fuerza) { for (var i = 0; i < n; i++) { var a = rnd(0, Math.PI * 2), v = rnd(.3, 1) * fuerza; parts.push({ k: 'p', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - fuerza * .35, vida: 0, max: rnd(.9, 1.6), rot: rnd(0, 6), vr: rnd(-6, 6), s: rnd(.8, 1.5) }); } }
  function chispas(x, y, n, fuerza, col) { for (var i = 0; i < n; i++) { var a = rnd(0, Math.PI * 2), v = rnd(.4, 1) * fuerza; parts.push({ k: 's', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 0, max: rnd(.25, .5), s: rnd(.8, 1.6), col: col || '#fff2b0' }); } }
  function polvo(x, y, s) { parts.push({ k: 'd', x: x, y: y, vx: rnd(-30, -8) * s, vy: rnd(-22, -6) * s, vida: 0, max: rnd(.3, .5), s: rnd(.8, 1.4) * s }); }
  function pop(txt, x, y, col, tam) { textos.push({ t: txt, x: x, y: y, vida: 0, max: 1.1, col: col || '#ffd54a', tam: tam || 1 }); }

  function dibujaParts(x, dt, u, ligero) {
    var lim = ligero ? 30 : 80; if (parts.length > lim) parts.splice(0, parts.length - lim);
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i]; p.vida += dt; if (p.vida >= p.max) { parts.splice(i, 1); continue; }
      var k = p.vida / p.max;
      if (p.k === 'p') { p.vy += 60 * u * dt; p.vx *= .985; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
        x.save(); x.globalAlpha = (1 - k) * .95; x.translate(p.x, p.y); x.rotate(p.rot); x.fillStyle = k < .5 ? '#ffb3d9' : '#ff7fbf';
        x.beginPath(); x.ellipse(0, 0, 5.5 * u * p.s, 3 * u * p.s, 0, 0, 6.3); x.fill(); x.restore(); }
      else if (p.k === 's') { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .93; p.vy *= .93;
        x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = 1 - k; x.fillStyle = p.col; x.beginPath(); x.arc(p.x, p.y, 3.2 * u * p.s * (1 - k * .5), 0, 6.3); x.fill(); x.restore(); }
      else { p.x += p.vx * dt; p.y += p.vy * dt; x.save(); x.globalAlpha = (1 - k) * .45; x.fillStyle = '#e8d8ff'; x.beginPath(); x.arc(p.x, p.y, 6 * u * p.s * (.6 + k), 0, 6.3); x.fill(); x.restore(); }
    }
  }
  function dibujaTextos(x, dt, u) {
    for (var i = textos.length - 1; i >= 0; i--) {
      var q = textos[i]; q.vida += dt; if (q.vida >= q.max) { textos.splice(i, 1); continue; }
      var k = q.vida / q.max, a = k < .12 ? k / .12 : 1 - ss(.65, 1, k), sc = 1 + .25 * Math.sin(Math.min(1, k * 4) * Math.PI) * (1 - k);
      x.save(); x.globalAlpha = a; x.translate(q.x, q.y - 38 * u * k); x.scale(sc, sc); x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = '400 ' + (20 * u * q.tam) + 'px "Lilita One","NJ Display",Inter,system-ui,sans-serif'; x.lineJoin = 'round'; x.lineWidth = 5 * u; x.strokeStyle = 'rgba(30,5,50,.92)'; x.strokeText(q.t, 0, 0); x.fillStyle = q.col; x.fillText(q.t, 0, 0); x.restore();
    }
  }

  /* ---------- objetos de la escena ---------- */
  function rr(x, a, b, w, h, r) { x.beginPath(); if (x.roundRect) x.roundRect(a, b, w, h, r); else { x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); } }
  function ficha(x, cx, cy, tam, txt, brillo) {                    // la multiplicación flotante que hay que "cortar"
    x.save(); x.translate(cx, cy);
    var g = x.createLinearGradient(0, -tam / 2, 0, tam / 2); g.addColorStop(0, '#5ee0ff'); g.addColorStop(1, '#3a6cff');
    x.shadowColor = 'rgba(80,200,255,' + (.55 + .3 * (brillo || 0)) + ')'; x.shadowBlur = tam * .35;
    rr(x, -tam * .62, -tam * .42, tam * 1.24, tam * .84, tam * .2); x.fillStyle = g; x.fill();
    x.shadowBlur = 0; x.lineWidth = Math.max(2, tam * .06); x.strokeStyle = '#d8f6ff'; x.stroke();
    x.font = '400 ' + (tam * .5) + 'px "Lilita One","NJ Display",Inter,system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = tam * .08; x.strokeStyle = 'rgba(10,20,70,.85)'; x.lineJoin = 'round';
    x.strokeText(txt, 0, tam * .03); x.fillStyle = '#fff'; x.fillText(txt, 0, tam * .03); x.restore();
  }
  function mitades(x, cx, cy, tam, txt, k) {                       // la ficha partida en dos que sale volando
    var d = tam * (.25 + 1.0 * eo(k)), caida = tam * 1.4 * k * k, a = (1 - ss(.55, 1, k));
    [-1, 1].forEach(function (lado) {
      x.save(); x.globalAlpha = a; x.translate(cx + lado * d, cy + caida); x.rotate(lado * .9 * eo(k));
      x.beginPath(); x.rect(lado < 0 ? -tam : 0, -tam, tam, tam * 2); x.clip(); x.translate(-lado * 0, 0);
      ficha(x, 0, 0, tam, txt, 1); x.restore();
    });
  }
  function kunai(x, px, py, ang, u) {
    x.save(); x.translate(px, py); x.rotate(ang); x.scale(u, u);
    x.shadowColor = 'rgba(190,120,255,.9)'; x.shadowBlur = 8;
    x.fillStyle = '#d9dde8'; x.beginPath(); x.moveTo(16, 0); x.lineTo(2, -4.5); x.lineTo(-6, 0); x.lineTo(2, 4.5); x.closePath(); x.fill();
    x.shadowBlur = 0; x.fillStyle = '#6a3fa0'; x.fillRect(-14, -1.8, 9, 3.6);
    x.strokeStyle = '#ffd54a'; x.lineWidth = 2; x.beginPath(); x.arc(-17.5, 0, 3.4, 0, 6.3); x.stroke(); x.restore();
  }

  /* ---------- la escena ---------- */
  function escena(x, W, H, t, dt, ligero) {
    var u = H / 300;                                               // unidad: 1 = un trozo de la altura del lienzo
    var gy = H * .9, hs = H * .78, s = hs / 525;                   // suelo, altura de Sumire y escala de sus fotogramas
    var tam = Math.max(46, Math.min(W * .17, H * .26));
    var xIni = W * .16, xAtk = W * .47, xTile = W * .76;
    var fase, xs = xIni, anim = 'idle', idx = 0, alfa = 1, esc = 1;

    /* línea de tiempo */
    if (t < 1.1) { fase = 'aparece'; xs = xIni; anim = 'idle'; idx = t * 9; alfa = ss(0, .55, t); esc = 1 + .18 * (1 - eo(t / 1.1)); }
    else if (t < 2.7) { fase = 'corre'; var k = (t - 1.1) / 1.6; xs = xIni + (xAtk - xIni) * (k * (2 - k)); anim = 'run'; idx = (t - 1.1) * 15; }
    else if (t < 3.75) { fase = 'tajo'; xs = xAtk; anim = 'melee'; idx = (t - 2.7) * 12.5; }
    else if (t < 4.35) { fase = 'respira1'; xs = xAtk; anim = 'idle'; idx = t * 9; }
    else if (t < 5.45) { fase = 'kunai'; xs = xAtk; anim = 'special'; idx = (t - 4.35) * 9; }
    else if (t < 7.6) { fase = 'victoria'; xs = xAtk; anim = 'hurt_death_win'; idx = 8 + (Math.floor((t - 5.45) * 3.2) % 2); esc = 1 + .035 * Math.sin((t - 5.45) * 7); }
    else { fase = 'respira2'; xs = xAtk; anim = 'idle'; idx = t * 9; }
    if (t > T - .5) alfa = 1 - ss(T - .5, T, t);                    // se desvanece antes de repetir

    /* eventos (sonido + efectos) */
    una('b', t, .08, function () { sonar('brillo'); petalos(xIni, gy - hs * .45, 14, 90 * u); chispas(xIni, gy - hs * .5, 10, 120 * u); pop('¡SUMIRE!', W * .5, H * .16, '#ff9fd0', 1.05); });
    if (fase === 'corre') { var paso = Math.floor((t - 1.1) * 7.5); if (!disparados['p' + paso]) { disparados['p' + paso] = 1; sonar('paso'); polvo(xs - 24 * u, gy - 2 * u, u); polvo(xs - 12 * u, gy - 4 * u, u); } }
    una('v1', t, 1.2, function () { sonar('viento'); pop('¡CORRE!', W * .5, H * .16, '#9cf4ff'); });
    una('v2', t, 2.62, function () { sonar('viento'); pop('¡TAJO!', W * .5, H * .16, '#ffd54a', 1.15); });
    una('sh', t, 3.14, function () { sonar('shing'); });
    una('gp', t, 3.2, function () { sonar('golpe'); chispas(xTile, gy - H * .3, 22, 210 * u, '#bff3ff'); petalos(xTile, gy - H * .3, 10, 150 * u); pop('+56 ✓', xTile, gy - H * .42, '#7dff9a', 1.1); });
    una('v3', t, 4.36, function () { pop('¡KUNAIS!', W * .5, H * .16, '#d9b3ff', 1.15); });
    una('lz1', t, 4.62, function () { sonar('lanzar'); });
    una('lz2', t, 4.72, function () { sonar('lanzar'); });
    una('lz3', t, 4.82, function () { sonar('lanzar'); });
    una('cv', t, 5.02, function () { sonar('clavar'); chispas(xTile, gy - H * .3, 16, 170 * u, '#e6c8ff'); });
    una('mg', t, 5.08, function () { sonar('magia'); petalos(xTile, gy - H * .3, 26, 240 * u); petalos(xs + 20 * u, gy - hs * .5, 14, 170 * u); pop('+54 ✓', xTile, gy - H * .42, '#7dff9a', 1.1); });
    una('vi', t, 5.5, function () { sonar('fanfarria'); pop('¡VICTORIA!', W * .5, H * .16, '#ffd54a', 1.25); petalos(W * .5, gy - hs * .6, 30, 230 * u); chispas(xs, gy - hs * .7, 18, 200 * u); });
    if (fase === 'victoria' && !ligero && Math.random() < .35) petalos(rnd(W * .25, W * .75), H * .08, 1, 40 * u);

    /* suelo luminoso */
    x.save(); var gg = x.createRadialGradient(xs, gy + 2 * u, 2, xs, gy + 2 * u, hs * .45); gg.addColorStop(0, 'rgba(255,90,170,.5)'); gg.addColorStop(1, 'rgba(255,90,170,0)');
    x.globalAlpha = alfa; x.fillStyle = gg; x.beginPath(); x.ellipse(xs, gy + 2 * u, hs * .42, hs * .07, 0, 0, 6.3); x.fill(); x.restore();

    /* líneas de velocidad al correr */
    if (fase === 'corre' && !ligero) { x.save(); x.globalAlpha = .55; x.strokeStyle = 'rgba(190,235,255,.8)'; x.lineWidth = 2 * u;
      for (var i = 0; i < 5; i++) { var yy = gy - hs * (.15 + .14 * i) + Math.sin(t * 30 + i) * 2, l = rnd(26, 70) * u; x.beginPath(); x.moveTo(xs - 40 * u, yy); x.lineTo(xs - 40 * u - l, yy); x.stroke(); } x.restore(); }

    /* ficha 1 (se corta de un tajo) y ficha 2 (la clavan los kunais) */
    var flota = Math.sin(t * 3) * 3 * u;
    if (t > 1.0 && t < 3.2) { var e = ss(1.0, 1.6, t); x.save(); x.globalAlpha = e * alfa; ficha(x, xTile, gy - H * .3 + flota + (1 - e) * 20 * u, tam, '7 × 8', 0); x.restore(); }
    else if (t >= 3.2 && t < 4.1) { mitades(x, xTile, gy - H * .3, tam, '7 × 8', (t - 3.2) / .9); }
    if (t > 4.2 && t < 5.1) { var e2 = ss(4.2, 4.65, t), sac = t > 5.02 ? Math.sin((t - 5.02) * 90) * 3 * u : 0; x.save(); x.globalAlpha = e2 * alfa; ficha(x, xTile + sac, gy - H * .3 + flota + (1 - e2) * 20 * u, tam, '6 × 9', 0); x.restore(); }
    else if (t >= 5.1 && t < 5.9) { mitades(x, xTile, gy - H * .3, tam, '6 × 9', (t - 5.1) / .8); }

    /* Sumire */
    var im = F(anim, idx);
    if (im) {
      var w = im.naturalWidth * s * esc, h = im.naturalHeight * s * esc;
      x.save(); x.globalAlpha = alfa; if (fase === 'victoria' || fase === 'aparece') { x.shadowColor = 'rgba(255,100,190,.85)'; x.shadowBlur = 16 * u; }
      x.drawImage(im, xs - w / 2, gy + 8 * s - h, w, h); x.restore();
    }

    /* kunais en vuelo (3 en abanico) */
    if (t > 4.62 && t < 5.1) {
      for (var j = 0; j < 3; j++) {
        var ini = 4.62 + j * .1, k2 = (t - ini) / .3; if (k2 < 0 || k2 > 1) continue;
        var sx = xs + hs * .2, sy = gy - hs * (.5 - j * .03), ex = xTile - tam * .5, ey = gy - H * .3 + (j - 1) * tam * .22;
        var px = sx + (ex - sx) * k2, py = sy + (ey - sy) * k2 - Math.sin(k2 * Math.PI) * 6 * u;
        x.save(); x.globalAlpha = .35; x.strokeStyle = '#d9b3ff'; x.lineWidth = 2 * u; x.beginPath(); x.moveTo(px - 40 * u * k2, py + (sy - ey) * .08 * k2); x.lineTo(px, py); x.stroke(); x.restore();
        kunai(x, px, py, Math.atan2(ey - sy, ex - sx), u * 1.05);
      }
    }
    if (t >= 5.02 && t < 5.5) { for (var j2 = 0; j2 < 3; j2++) { x.save(); x.globalAlpha = 1 - ss(5.2, 5.5, t); kunai(x, xTile - tam * .5 + 6 * u, gy - H * .3 + (j2 - 1) * tam * .22, 0, u * 1.05); x.restore(); } }

    dibujaParts(x, dt, u, ligero);
    dibujaTextos(x, dt, u);
  }

  /* ---------- API ---------- */
  var tSeek = null;
  window.SakuraShow = {
    T: T,
    /** Pinta un fotograma en el contexto del canvas del héroe (W×H en píxeles del lienzo). */
    paint: function (x, W, H, ahora, ligero) {
      x.clearRect(0, 0, W, H);
      if (REDUCIR) { var im0 = F('idle', 0), u0 = H * .78 / 525; if (im0) x.drawImage(im0, W / 2 - im0.naturalWidth * u0 / 2, H * .9 + 8 * u0 - im0.naturalHeight * u0, im0.naturalWidth * u0, im0.naturalHeight * u0); return; }
      if (t0 == null || ahora - ultimo > 1500) { if (t0 != null) vuelta = 0; reiniciar(ahora, true); }   // el menú estuvo oculto: empieza de nuevo
      var dt = cl((ahora - ultimo) / 1000, 0, .08); ultimo = ahora;
      var t = tSeek != null ? tSeek : (ahora - t0) / 1000;
      if (tSeek == null && t >= T) { vuelta++; reiniciar(ahora, vuelta < 2 || tocado > 0); if (tocado > 0) tocado--; t = 0; dt = 0; }
      escena(x, W, H, t, dt, !!ligero);
    },
    /** Tocar a Sumire: repite la escena completa con sonido. */
    tap: function () { despertar(); if (REDUCIR) { sonidoOn = true; sonar('brillo'); return; } tocado = 1; reiniciar(performance.now(), true); },
    /** Solo para pruebas: fija el segundo de la escena (null = tiempo real). */
    seek: function (s) { tSeek = s; if (s != null) { disparados = {}; parts = []; textos = []; sonidoOn = false; } }
  };
})();
