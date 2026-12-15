/* Botón A JUGAR protagonista (marco dorado, chispas, pétalos) y modo Familia. Aditivo y a prueba de fallos:
   si algo no existe, simplemente no hace nada. No toca la lógica del juego. */
(function () {
  'use strict';
  var html = document.documentElement;
  var reducir = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var KEY = 'ninja_profe_ui';
  var plaque = null, ultimaPos = '';

  function ligero() { return html.classList.contains('fx-low'); }

  /* ---------- marco dorado ---------- */
  function ensure() {
    var start = document.querySelector('#m26 #btnStart');
    if (!start || !start.parentElement) return;
    var play = start.parentElement;
    if (!plaque || plaque.parentElement !== play) {
      plaque = document.createElement('span');
      plaque.className = 'j26-placa';
      plaque.setAttribute('aria-hidden', 'true');
      play.insertBefore(plaque, play.firstChild);
      ultimaPos = '';
      bind(start);
      requestAnimationFrame(function () { plaque && plaque.classList.add('j26-on'); });
    }
    posicionar(start);
  }
  function posicionar(start) {
    var w = start.offsetWidth, h = start.offsetHeight;
    if (!plaque || !w || !h) return;
    /* sprite assets/ui-2026/menu/jugar_*_9.webp: lienzo 377×236 px; el cuerpo dorado mide 64 px de alto y empieza a 74 px del borde;
       cada extremo (adornos + margen para chispas) ocupa 145 px. Todo se escala para que el cuerpo del sprite coincida con el botón real. */
    var sc = h / 64;
    var H = Math.round(236 * sc);                     // alto del sprite
    var cap = Math.round(145 * sc);                   // ancho de cada extremo
    var W = Math.min(w + Math.round(148 * sc), window.innerWidth - 8);
    var left = Math.round(start.offsetLeft + w / 2 - W / 2);
    var top = Math.round(start.offsetTop + h / 2 - H / 2);
    var firma = [W, H, left, top, cap].join(',');
    if (firma === ultimaPos) return;
    ultimaPos = firma;
    var s = plaque.style;
    s.width = W + 'px'; s.height = H + 'px'; s.left = left + 'px'; s.top = top + 'px';
    s.setProperty('--j26-cap', cap + 'px');
  }

  /* ---------- efectos ---------- */
  function capa() {
    var c = document.createElement('div');
    c.className = 'j26-fx';
    document.body.appendChild(c);
    return c;
  }
  function centro(el) {
    var r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width };
  }
  function explosion(start) {
    if (reducir || !document.body || !start.animate) return;
    var c0 = centro(start), c = capa();
    c.style.transform = 'translate(' + c0.x + 'px,' + c0.y + 'px)';
    var ring = document.createElement('div');
    ring.className = 'j26-ring';
    c.appendChild(ring);
    ring.animate([{ opacity: 0, transform: 'scale(.35)' }, { opacity: 1, transform: 'scale(1.05)', offset: .3 }, { opacity: 0, transform: 'scale(1.7)' }],
      { duration: 800, easing: 'ease-out', fill: 'forwards' });
    var n = ligero() ? 7 : 16;
    for (var i = 0; i < n; i++) {
      var p = document.createElement('i');
      p.className = 'j26-p';
      c.appendChild(p);
      var a = (Math.PI * 2 * i) / n + Math.random() * .6;
      var d = 90 + Math.random() * 130;
      var dx = Math.cos(a) * d, dy = Math.sin(a) * d * .75 - 40;
      var rot = (Math.random() - .5) * 720;
      p.animate([
        { opacity: 1, transform: 'translate(0,0) rotate(0deg) scale(.6)' },
        { opacity: 1, transform: 'translate(' + dx + 'px,' + dy + 'px) rotate(' + rot / 2 + 'deg) scale(1)', offset: .55 },
        { opacity: 0, transform: 'translate(' + dx * 1.15 + 'px,' + (dy + 90) + 'px) rotate(' + rot + 'deg) scale(.8)' }
      ], { duration: 900 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' });
    }
    setTimeout(function () { c.remove(); }, 1700);
  }
  var ultChispas = 0;
  function chispas(start) {
    var ahora = Date.now();
    if (reducir || !start.animate || ahora - ultChispas < 700) return;
    ultChispas = ahora;
    var r = start.getBoundingClientRect(), c = capa(), n = ligero() ? 3 : 7;
    c.style.transform = 'translate(' + r.left + 'px,' + r.top + 'px)';
    for (var i = 0; i < n; i++) {
      var s = document.createElement('i');
      s.className = 'j26-s';
      s.style.left = Math.round(Math.random() * r.width) + 'px';
      s.style.top = Math.round(Math.random() * r.height * .5) + 'px';
      c.appendChild(s);
      s.animate([{ opacity: 0, transform: 'translateY(6px) scale(.4)' }, { opacity: 1, transform: 'translateY(-14px) scale(1)', offset: .35 }, { opacity: 0, transform: 'translateY(-46px) scale(.3)' }],
        { duration: 750 + Math.random() * 450, delay: i * 60, easing: 'ease-out', fill: 'both' });
    }
    setTimeout(function () { c.remove(); }, 1700);
  }
  function caliente(on) { if (plaque) plaque.classList.toggle('j26-hot', !!on); }
  function bind(start) {
    if (start.__j26) return;
    start.__j26 = 1;
    start.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { caliente(1); chispas(start); } });
    start.addEventListener('pointerleave', function () { caliente(0); });
    start.addEventListener('focus', function () { caliente(1); });
    start.addEventListener('blur', function () { caliente(0); });
    start.addEventListener('pointerdown', function () {
      caliente(1); explosion(start);
      setTimeout(function () { caliente(0); }, 650);
    }, { passive: true });
  }

  /* ---------- modo Familia: Reporte oculto; pulsación larga (1,2 s) en el logo lo muestra/oculta ---------- */
  function profeOn() { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } }
  function aplicarProfe() { html.classList.toggle('j26-profe', profeOn() || /[?&]profe=1\b/.test(location.search)); }
  function aviso(txt) {
    var t = document.createElement('div');
    t.className = 'j26-toast';
    t.textContent = txt;
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 2500);
  }
  var timer = 0;
  function cancelar() { if (timer) { clearTimeout(timer); timer = 0; } }
  document.addEventListener('pointerdown', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('#m26 #introTitle') : null;
    if (!t) return;
    cancelar();
    timer = setTimeout(function () {
      timer = 0;
      var nuevo = !profeOn();
      try { localStorage.setItem(KEY, nuevo ? '1' : '0'); } catch (err) {}
      aplicarProfe();
      aviso(nuevo ? '📊 Modo familia activado: Reporte visible' : 'Modo familia desactivado');
    }, 1200);
  }, true);
  ['pointerup', 'pointercancel', 'pointermove'].forEach(function (ev) { document.addEventListener(ev, cancelar, true); });

  aplicarProfe();
  ensure();
  setInterval(ensure, 800);                              // el menú se arma tarde y se redibuja; esto lo mantiene alineado
  window.addEventListener('resize', ensure);
  window.addEventListener('orientationchange', function () { setTimeout(ensure, 200); });
})();
