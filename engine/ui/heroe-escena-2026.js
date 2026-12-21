/* Mini-escena al elegir ninja (Sakura / Antarez): plataforma, aura y golpe propios (arte de assets/ui-2026/fx), luz de fondo y sonido propio.
   Se engancha a selChar() DESPUÉS de menu-2026.js, así sirve para tocar, deslizar y teclado.
   Aditivo y a prueba de fallos: si falta algo, no hace nada. No toca la lógica del juego. */
(function () {
  'use strict';
  var S0 = document.getElementById('S0');
  if (!S0 || window.__heroeEscena2026) return;
  window.__heroeEscena2026 = 1;
  var html = document.documentElement;
  var reducir = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var ligero = function () { return html.classList.contains('fx-low'); };

  /* cada ninja: color de luz, aura y sonido propios */
  var PERFIL = {
    sakura: { color: 'rosa',    sonido: 'sakura',  arte: { beam: 'haz_de_luz', plat: 'plataforma_sakura',  aura: 'aura_viento_sakura',  extra: 'destello_estrellas', burst: 'explosion_petalos', ring: 'anillo_confirmacion' } },
    kage: { color: 'violeta', sonido: 'antarez', arte: { beam: 'haz_de_luz', plat: 'plataforma_antarez', aura: 'aura_sombra_antarez', extra: 'humo_sombra',        burst: 'corte_katana',      ring: 'anillo_confirmacion' } }
  };

  /* ---------- sonido (sintetizado: el repo no usa archivos de audio) ---------- */
  var ac = null;
  function ctx() {
    try {
      if (!ac) { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; ac = new AC(); }
      if (ac.state === 'suspended' && ac.resume) ac.resume();
    } catch (e) { return null; }
    return ac;
  }
  function tono(c, t, f0, f1, dur, tipo, vol) {
    var o = c.createOscillator(), g = c.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  var bufRuido = {};
  function ruido(c, t, dur, f0, f1, vol, tipoFiltro) {
    var k = dur + '|' + c.sampleRate, buf = bufRuido[k];
    if (!buf) {                                       // el ruido se genera una sola vez y se reutiliza (antes se rellenaba en cada toque)
      var n = Math.max(1, Math.floor(c.sampleRate * dur)); buf = c.createBuffer(1, n, c.sampleRate);
      var d = buf.getChannelData(0); for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; bufRuido[k] = buf;
    }
    var s = c.createBufferSource(); s.buffer = buf;
    var f = c.createBiquadFilter(); f.type = tipoFiltro; f.Q.value = 1.2;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    var g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(c.destination); s.start(t); s.stop(t + dur + 0.05);
  }
  function sonar(cual) {
    var c = ctx(); if (!c) return;
    try {
      var t = c.currentTime + 0.01;
      if (cual === 'sakura') {                       // viento + campanillas ascendentes
        ruido(c, t, 0.55, 500, 3200, 0.07, 'bandpass');
        [784, 1047, 1319, 1568].forEach(function (f, i) { tono(c, t + 0.07 * i, f, f, 0.42, 'sine', 0.07); tono(c, t + 0.07 * i, f * 2, f * 2, 0.3, 'triangle', 0.025); });
      } else {                                       // katana: «shing» metálico + golpe grave
        ruido(c, t, 0.32, 3000, 9000, 0.09, 'highpass');
        tono(c, t, 1760, 2637, 0.3, 'triangle', 0.05);
        tono(c, t + 0.05, 110, 55, 0.32, 'sine', 0.2);
        ruido(c, t + 0.05, 0.14, 400, 120, 0.1, 'lowpass');
      }
    } catch (e) {}
  }

  /* ---------- capas de cada ninja (se crean UNA vez; después solo se animan) ---------- */
  var luzEl = {};
  function luz(color) {
    var bg = document.getElementById('m26bg'); if (!bg) return null;
    if (luzEl[color] && luzEl[color].isConnected) return luzEl[color];
    var l = bg.querySelector('.j2-lux.' + color);
    if (!l) { l = document.createElement('div'); l.className = 'j2-lux ' + color; bg.appendChild(l); }
    return (luzEl[color] = l);
  }
  function el(cls, par) { var e = document.createElement('span'); e.className = cls; par.appendChild(e); return e; }
  var capas = {};
  var Q = window.Secuencias;
  function capaDe(id) {
    if (capas[id] && capas[id].cap.isConnected) return capas[id];
    var h = document.querySelector('#m26 .m26-hero[data-hero="' + id + '"]'); if (!h || !Q || !Q.hay(PERFIL[id].arte.aura)) return null;
    var cap = h.querySelector('.j2-layer');
    if (!cap) {
      var n = PERFIL[id].arte, urg = h.classList.contains('on');
      cap = document.createElement('span'); cap.className = 'j2-layer'; cap.setAttribute('aria-hidden', 'true');
      var o = { h: h, cap: cap };
      /* arte nuevo (assets/ui-2026/fx): cada capa es una secuencia de fotogramas con fundido continuo hecho solo con opacity en CSS */
      ['beam', 'plat', 'aura', 'extra'].forEach(function (k) { var e = Q.crear(n[k], 'j2-seq j2-' + k, { urgente: urg }); if (e) { cap.appendChild(e); o[k] = e; } });
      o.anillo = Q.una(n.ring, 'j2-ring2', urg); o.burst = Q.una(n.burst, 'j2-burst', urg);
      cap.appendChild(o.anillo); cap.appendChild(o.burst);
      var ref = h.querySelector('canvas');
      h.insertBefore(cap, ref || null);                // detrás del ninja
      capas[id] = o;
    } else if (!capas[id]) { capas[id] = { h: h, cap: cap }; }
    return capas[id];
  }
  /** Lanza una animación sobre un elemento que ya existe; si la anterior sigue, se corta (no se acumulan). */
  function anima(e, frames, opts) {
    if (!e || !e.animate) return null;
    try { if (e.__an) e.__an.cancel(); var a = e.animate(frames, opts); e.__an = a; return a; } catch (x) { return null; }
  }
  var EASE = 'cubic-bezier(.2,.8,.3,1)';
  function escena(id) {
    var p = PERFIL[id]; if (!p) return;
    var ahora = Date.now(); if (ahora - ultimo < 260) return; ultimo = ahora;
    sonar(p.sonido);
    try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) {}
    var o = capaDe(id); if (!o) return;
    /* luz de fondo: pulso del color del ninja */
    var l = luz(p.color);
    if (l && !reducir) anima(l, [{ opacity: 0 }, { opacity: 1, offset: .22 }, { opacity: .38, offset: .6 }, { opacity: 0 }], { duration: 1300, easing: 'ease-out' });
    if (reducir) return;
    /* la tarjeta «salta» (propiedad scale: no choca con el transform de la tarjeta) */
    anima(o.h, [{ scale: 1 }, { scale: 1.09, offset: .3 }, { scale: .985, offset: .62 }, { scale: 1 }], { duration: 520, easing: EASE });
    if (ligero()) return;                              // equipos modestos: solo luz y salto (las capas quedan en su primer fotograma)
    /* anillo de onda por el suelo y golpe propio de cada ninja (pétalos / corte de katana): cada vez un fotograma distinto */
    if (o.anillo) { Q.otra(o.anillo); anima(o.anillo, [{ opacity: .95, transform: 'translateX(-50%) scale(.3)' }, { opacity: 0, transform: 'translateX(-50%) scale(1.45)' }], { duration: 720, easing: EASE }); }
    if (o.burst) { Q.otra(o.burst); anima(o.burst, [{ opacity: 0, transform: 'translateX(-50%) scale(.45)' }, { opacity: 1, transform: 'translateX(-50%) scale(1)', offset: .3 }, { opacity: 0, transform: 'translateX(-50%) scale(1.25)' }], { duration: 780, easing: EASE }); }
  }
  var ultimo = 0;

  /* fotogramas de los golpes (anillo, pétalos, corte): se cargan y decodifican antes, porque en cada toque se cambia por otro */
  function precargar() { if (Q && Q.precargar) ['anillo_confirmacion', 'explosion_petalos', 'corte_katana'].forEach(function (n) { Q.precargar(n); }); }
  /* despierta el audio en el primer toque (antes del clic) para que el sonido no retrase la animación */
  addEventListener('pointerdown', function () { try { ctx(); } catch (e) {} }, { once: true, capture: true, passive: true });

  /* ---------- enganche: solo cuando el JUGADOR elige (no al cargar ni al cambiar de perfil) ---------- */
  var interactuo = false;
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { addEventListener(ev, function () { interactuo = true; }, { capture: true, passive: true }); });
  function menuVisible() { return S0.classList.contains('on') && !document.getElementById('pfOverlay') && !document.getElementById('n26'); }

  function enganchar() {
    /** @type {any} */
    var previa = window.selChar;
    if (typeof previa !== 'function' || previa.__heroeEscena) return !!(previa && previa.__heroeEscena);
    /** @type {any} */
    var nueva = function (c) {
      var r = previa.apply(this, arguments);
      try { if (interactuo && menuVisible()) escena(c); } catch (e) {}
      return r;
    };
    nueva.__heroeEscena = 1;
    window.selChar = nueva;
    return true;
  }
  /* prepara las capas de ambos ninjas desde el inicio y engancha selChar (reintenta por si el menú tarda) */
  var intentos = 0;
  var iv = setInterval(function () {
    intentos++;
    var listo = !!document.querySelector('#m26 .m26-hero');
    if (listo) { Object.keys(PERFIL).forEach(capaDe); Object.keys(PERFIL).forEach(function (k) { luz(PERFIL[k].color); }); if (enganchar()) { clearInterval(iv); if (window.requestIdleCallback) window.requestIdleCallback(precargar, { timeout: 3000 }); else setTimeout(precargar, 300);   /* en Chrome el 2.º argumento de requestIdleCallback es un objeto, no un número: daba TypeError */ } }
    if (intentos > 80) clearInterval(iv);
  }, 250);
})();
