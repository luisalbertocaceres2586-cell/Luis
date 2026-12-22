/* Secuencias de fotogramas 2026: efectos (auras, plataformas, humo, destellos…) que se mueven encadenando varias versiones del mismo dibujo con fundido.
   · Secuencias.crear(nombre, clase)  → <span> con todos los fotogramas apilados (se anima solo con CSS; sin JS por cuadro, gasta casi nada).
   · Secuencias.una(nombre, clase)    → <img> con UN fotograma al azar (para golpes de un solo uso: explosión, corte, anillo).
   Los datos (cuántos fotogramas, tamaño) salen de assets/ui-2026/datos/secuencias.js, generado por tools/procesar_arte_ui_2026.py. */
(function () {
  'use strict';
  const D = () => window.UI26_SEQ || {};
  const base = 'assets/ui-2026/fx/';
  const url = (n, i) => new URL(base + n + '/f' + i + '.webp', document.baseURI).href;
  function img(n, i, clase, urg) {
    const e = new Image();
    if (urg && window.PrioridadCarga) PrioridadCarga.urgente(e);        // se ve ya: que no espere en la cola de engine/core/prioridad-carga.js
    e.src = url(n, i); e.alt = ''; e.decoding = 'async'; e.draggable = false; e.setAttribute('aria-hidden', 'true');
    if (clase) e.className = clase; return e;
  }
  function crear(nombre, clase, opt) {
    const d = D()[nombre]; if (!d) return null;
    opt = opt || {};
    const s = document.createElement('span'); s.className = (clase || '') + ' fx-seq n' + d.n; s.setAttribute('aria-hidden', 'true');
    s.style.setProperty('--ar', d.w + ' / ' + d.h);
    s.style.setProperty('--n', d.n);
    s.style.setProperty('--per', (opt.periodo || d.n * 0.55) + 's');          // vuelta completa: unos 0,55 s por fotograma
    for (let i = 0; i < d.n; i++) { const e = img(nombre, i, 'sq', opt.urgente); e.style.setProperty('--i', String(i)); s.appendChild(e); }
    return s;
  }
  function una(nombre, clase, urg) {
    const d = D()[nombre]; if (!d) return null;
    const e = img(nombre, Math.floor(Math.random() * d.n), clase, urg); e.style.setProperty('--ar', d.w + ' / ' + d.h); e.dataset.seq = nombre; e.dataset.f = e.src; return e;
  }
  /* cambia un fotograma suelto por otro distinto (cada golpe se ve un poco diferente) */
  function otra(e) {
    const d = D()[e.dataset.seq]; if (!d || d.n < 2) return;
    let i; do { i = Math.floor(Math.random() * d.n); } while (url(e.dataset.seq, i) === e.src); e.src = url(e.dataset.seq, i);
  }
  /* pone en un <img> que ya existe un fotograma al azar de la secuencia (urgente: se ve ya) */
  function poner(e, nombre) {
    const d = D()[nombre]; if (!d) return false;
    if (window.PrioridadCarga) PrioridadCarga.urgente(e);
    e.src = url(nombre, Math.floor(Math.random() * d.n)); return true;
  }
  /* carga y decodifica todos los fotogramas (urgente) */
  function precargar(nombre) {
    const d = D()[nombre]; if (!d) return;
    for (let i = 0; i < d.n; i++) { const e = img(nombre, i, '', true); if (e.decode) e.decode().catch(function () {}); }
  }
  window.Secuencias = { crear, una, otra, poner, precargar, hay: n => !!D()[n] };
})();
