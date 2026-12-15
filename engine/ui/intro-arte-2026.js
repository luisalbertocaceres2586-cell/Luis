/* Intro 2026: faroles flotantes (carga) y esquinas de cine (historia), con el arte de assets/ui-2026/intro.
   Se engancha a #n26, que crea intro-2026.js. Solo añade imágenes decorativas; no toca la lógica de la intro. */
(function () {
  'use strict';
  const A = 'assets/ui-2026/intro/';
  function img(n, c) {
    const i = new Image();
    if (window.PrioridadCarga) PrioridadCarga.urgente(i);
    i.src = A + n + '.webp'; i.className = c; i.alt = ''; i.decoding = 'async'; i.draggable = false; i.setAttribute('aria-hidden', 'true'); return i;
  }
  function montar(root) {
    if (root.dataset.ia26) return; root.dataset.ia26 = '1';
    const f = document.createElement('div'); f.className = 'ia26-faroles'; f.setAttribute('aria-hidden', 'true');
    [['5%', 1, 0], ['90%', .8, -7], ['80%', .55, -13], ['14%', .6, -18]].forEach(([x, s, d]) => {
      const l = img('farol_flotante', 'ia26-farol'); l.style.cssText = '--x:' + x + ';--s:' + s + ';animation-delay:' + d + 's'; f.appendChild(l);
    });
    root.insertBefore(f, root.firstChild);
    ['tl', 'tr', 'bl', 'br'].forEach(k => root.appendChild(img('esquina_cine', 'ia26-esq ' + k)));
  }
  const ver = () => { const r = document.getElementById('n26'); if (r) montar(r); return !!r; };
  if (!ver()) {
    const mo = new MutationObserver(() => { if (ver()) mo.disconnect(); });
    mo.observe(document.documentElement, { childList: true, subtree: true });
    setTimeout(() => mo.disconnect(), 20000);
  }
})();
