/* Mini-escena al elegir ninja (Sakura / Antarez): aura propia, destello, luz de fondo y sonido propio.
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
    sakura: { color: 'rosa',    aura: 'rosa',    sonido: 'sakura',  vortice: true,  onda: false },
    kage: { color: 'violeta', aura: 'violeta', sonido: 'antarez', vortice: false, onda: true  }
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
  function ruido(c, t, dur, f0, f1, vol, tipoFiltro) {
    var n = Math.max(1, Math.floor(c.sampleRate * dur)), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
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

  /* ---------- capas de cada ninja ---------- */
  var lux = null;
  function luz(color) {
    var bg = document.getElementById('m26bg'); if (!bg) return null;
    var l = bg.querySelector('.j2-lux.' + color);
    if (!l) { l = document.createElement('div'); l.className = 'j2-lux ' + color; bg.appendChild(l); }
    return l;
  }
  function capaDe(id) {
    var h = document.querySelector('#m26 .m26-hero[data-hero="' + id + '"]'); if (!h) return null;
    var cap = h.querySelector('.j2-layer');
    if (!cap) {
      cap = document.createElement('span'); cap.className = 'j2-layer'; cap.setAttribute('aria-hidden', 'true');
      var a = document.createElement('span'); a.className = 'j2-aura ' + PERFIL[id].aura; cap.appendChild(a);
      var ref = h.querySelector('canvas');
      h.insertBefore(cap, ref || null);                // detrás del ninja
    }
    return { h: h, cap: cap };
  }
  function anima(el, frames, opts) { try { return el.animate ? el.animate(frames, opts) : null; } catch (e) { return null; } }
  function fx(cap, clase, frames, dur, delay) {
    var e = document.createElement('span'); e.className = 'j2-fx ' + clase; cap.appendChild(e);
    var an = anima(e, frames, { duration: dur, delay: delay || 0, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'both' });
    setTimeout(function () { e.remove(); }, dur + (delay || 0) + 120);
    return an;
  }

  var ultimo = 0;
  function escena(id) {
    var p = PERFIL[id]; if (!p) return;
    var ahora = Date.now(); if (ahora - ultimo < 300) return; ultimo = ahora;
    sonar(p.sonido);
    try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) {}
    var o = capaDe(id); if (!o) return;
    /* luz de fondo: pulso del color del ninja */
    var l = luz(p.color);
    if (l && !reducir) anima(l, [{ opacity: 0 }, { opacity: 1, offset: .22 }, { opacity: .38, offset: .6 }, { opacity: 0 }], { duration: 1500, easing: 'ease-out' });
    if (reducir) return;
    /* pop de la tarjeta */
    o.h.classList.remove('j2-pop'); void o.h.offsetWidth; o.h.classList.add('j2-pop');
    setTimeout(function () { o.h.classList.remove('j2-pop'); }, 560);
    /* destello dorado en el pecho */
    fx(o.cap, 'destello', [{ opacity: 0, transform: 'translateX(-50%) scale(.3) rotate(-20deg)' }, { opacity: 1, transform: 'translateX(-50%) scale(1.1) rotate(0deg)', offset: .35 }, { opacity: 0, transform: 'translateX(-50%) scale(1.5) rotate(25deg)' }], 750);
    if (p.onda) fx(o.cap, 'onda', [{ opacity: 0, transform: 'translateX(-50%) scale(.4)' }, { opacity: .95, transform: 'translateX(-50%) scale(.95)', offset: .35 }, { opacity: 0, transform: 'translateX(-50%) scale(1.5)' }], 900, 60);
    if (p.vortice && !ligero()) fx(o.cap, 'vortice', [{ opacity: 0, transform: 'translateX(-50%) translateY(26px) scale(.6) rotate(0deg)' }, { opacity: .9, transform: 'translateX(-50%) translateY(0) scale(1) rotate(80deg)', offset: .4 }, { opacity: 0, transform: 'translateX(-50%) translateY(-24px) scale(1.2) rotate(200deg)' }], 1100, 40);
  }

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
    if (listo) { Object.keys(PERFIL).forEach(capaDe); if (enganchar()) clearInterval(iv); }
    if (intentos > 80) clearInterval(iv);
  }, 250);
})();
