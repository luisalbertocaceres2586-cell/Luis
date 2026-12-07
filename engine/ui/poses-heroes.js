/* engine/ui — Poses de los héroes en el menú principal (usa las ilustraciones de assets/intro-2026/sakura y /kage).
   · Al entrar al menú (termina la intro): cada ninja APARECE con su pose de aparición (Kage se teletransporta primero) y luego sigue su animación normal.
   · Al pulsar JUGAR: el ninja elegido celebra con su pose de VICTORIA un momento, justo antes del portal.
   · A los 30 s sin tocar nada el ninja elegido descansa (Sakura medita; assets/intro-2026/sakura/sakura_meditacion.webp).
   · Al elegir un ninja hace su movimiento (Sakura gira con viento, Antarez ataca con estela) y, en reposo, un gesto cada ~15 s (viento / salto).
   Solo se superpone una imagen sobre el canvas del héroe (menu-2026.js sigue dibujando igual). Respeta prefers-reduced-motion y el modo de pocos efectos. */
(function () {
  'use strict';
  const S0 = document.getElementById('S0');
  if (!S0 || S0.dataset.ph) return; S0.dataset.ph = '1';
  const A = 'assets/intro-2026/';
  const CARPETA = { mario: 'sakura', peach: 'kage' };            // en el menú "mario" = Sakura Eve y "peach" = el ninja oscuro
  const calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (calm) return;

  const s = document.createElement('style'); s.id = 'ph-css';
  s.textContent =
    '#m26 .m26-hero .ph-pose{position:absolute;left:0;top:0;width:100%;height:var(--hh);object-fit:contain;object-position:center bottom;z-index:3;pointer-events:none;opacity:0;' +
    'filter:drop-shadow(0 14px 14px rgba(0,0,0,.5));transition:opacity .22s}' +
    '#m26 .m26-hero.ph-on .ph-pose{opacity:1}' +
    '#m26 .m26-hero.ph-on canvas{opacity:0}' +
    '#m26 .m26-hero .ph-boom{position:absolute;left:50%;top:calc(var(--hh)*.78);width:92%;max-width:none;translate:-50% -50%;z-index:4;pointer-events:none;opacity:0;mix-blend-mode:screen}' +
    '#m26 .m26-hero .ph-boom.go{animation:phBoom .95s ease-out both}' +
    '@keyframes phBoom{0%{scale:.25;opacity:0}25%{opacity:.95}100%{scale:1.3;opacity:0}}' +
    '#m26 .m26-hero .ph-fx{position:absolute;left:50%;top:calc(var(--hh)*.5);width:120%;max-width:none;translate:-50% -50%;z-index:4;pointer-events:none;opacity:0;mix-blend-mode:screen}' +
    '#m26 .m26-hero .ph-fx.go{animation:phFx 1.05s ease-out both}' +
    '@keyframes phFx{0%{scale:.4;rotate:-40deg;opacity:0}30%{opacity:.95}100%{scale:1.25;rotate:120deg;opacity:0}}' +
    '#m26 .m26-hero.ph-calma .ph-fx{animation:phCalma 4.2s ease-in-out infinite}' +
    '@keyframes phCalma{0%,100%{scale:.85;opacity:.25}50%{scale:1.05;opacity:.75}}' +
    'html.fx-low #m26 .ph-boom,html.fx-low #m26 .ph-fx{display:none}';
  document.head.appendChild(s);

  const hero = id => S0.querySelector('.m26-hero[data-hero="' + id + '"]');
  const url = (id, n) => A + CARPETA[id] + '/' + CARPETA[id] + '_' + n + '.webp';
  const PRE = { mario: ['aparicion', 'victoria'], peach: ['aparicion', 'victoria', 'teletransporte'] };   // Sakura no tiene teletransporte
  ['mario', 'peach'].forEach(id => PRE[id].forEach(n => { const i = new Image(); i.src = url(id, n); }));

  function capa(b) {
    let img = b.querySelector('.ph-pose');
    if (!img) {
      img = new Image(); img.className = 'ph-pose'; img.alt = ''; img.draggable = false; b.appendChild(img);
      img.onerror = () => { const id = b.dataset.hero; if (/meditacion/.test(img.src) && CARPETA[id]) img.src = url(id, 'idle'); };   // meditación sin archivo válido → pose normal
    }
    return img;
  }
  function boom(b) {
    /** @type {any} */
    let e = b.querySelector('.ph-boom');
    if (!e) { e = new Image(); e.className = 'ph-boom'; e.alt = ''; e.draggable = false; e.src = A + 'efectos/explosion_magica.webp'; b.appendChild(e); }
    e.classList.remove('go'); void e.offsetWidth; e.classList.add('go');
  }
  /* muestra una pose sobre el héroe; ms = cuánto se queda (0 = hasta la siguiente orden) */
  function pose(id, nombre, ms, conBoom) {
    /** @type {any} */
    const b = hero(id); if (!b) return;
    const img = capa(b); img.src = url(id, nombre);
    b.classList.add('ph-on'); if (conBoom) boom(b);
    clearTimeout(b.__ph); if (ms) b.__ph = setTimeout(() => b.classList.remove('ph-on'), ms);
  }
  function quitar(id) {
    /** @type {any} */
    const b = hero(id); if (b) { clearTimeout(b.__ph); b.classList.remove('ph-on'); } }

  /* entrada: Sakura aparece; el ninja oscuro se teletransporta y aparece */
  function entrada() {
    if (document.documentElement.classList.contains('fx-low')) return;
    setTimeout(() => pose('mario', 'aparicion', 1250, true), 250);
    setTimeout(() => pose('peach', 'teletransporte', 700, false), 250);
    setTimeout(() => pose('peach', 'aparicion', 1200, true), 950);
  }
  let was = S0.classList.contains('n26In');
  new MutationObserver(() => { const now = S0.classList.contains('n26In'); if (now && !was) entrada(); was = now; })
    .observe(S0, { attributes: true, attributeFilter: ['class'] });

  /* JUGAR: el ninja elegido celebra antes de que arranque el portal (no retrasa el juego: solo se superpone) */
  document.addEventListener('click', e => {
    const b = e.target && e.target.closest && e.target.closest('#btnStart');
    if (!b || !S0.classList.contains('on')) return;
    const sel = S0.dataset.sel === 'peach' ? 'peach' : 'mario';
    pose(sel, 'victoria', 1600, true);
  }, true);

  /* efecto suelto sobre el héroe (vórtice, estela…) */
  function fx(id, ruta) {
    const b = hero(id); if (!b) return;
    /** @type {any} */
    let e = b.querySelector('.ph-fx');
    if (!e) { e = new Image(); e.className = 'ph-fx'; e.alt = ''; e.draggable = false; b.appendChild(e); }
    e.src = A + ruta; e.classList.remove('go'); void e.offsetWidth; e.classList.add('go');
  }
  const LISTO = { mario: ['aparicion', 'giro', 'viento'], peach: ['aparicion', 'ataque', 'salto'] };
  ['mario', 'peach'].forEach(id => LISTO[id].forEach(n => { const i = new Image(); i.src = url(id, n); }));
  /* movimiento propio del ninja al elegirlo; y un gesto de vez en cuando mientras el menú está en reposo */
  const MOV = { mario: ['giro', 'auras/aura_viento_rosa.webp'], peach: ['ataque', 'efectos/estela_energia.webp'] };
  const GESTO = { mario: ['viento', 'efectos/vortice_viento.webp'], peach: ['salto', 'efectos/estela_energia.webp'] };
  const libre = () => S0.classList.contains('on') && S0.classList.contains('n26In') && !document.getElementById('n26') && !document.getElementById('pfOverlay') && !document.getElementById('pn26') && !document.hidden;
  let sel = S0.dataset.sel;
  new MutationObserver(() => {
    const nuevo = S0.dataset.sel; if (nuevo === sel) return; sel = nuevo;
    if (!libre() || !MOV[nuevo]) return;
    pose(nuevo, MOV[nuevo][0], 950, true); fx(nuevo, MOV[nuevo][1]);
  }).observe(S0, { attributes: true, attributeFilter: ['data-sel'] });
  (function gesto() {
    setTimeout(() => {
      if (libre() && !document.documentElement.classList.contains('fx-low') && GESTO[sel]) { pose(sel, GESTO[sel][0], 1000, false); fx(sel, GESTO[sel][1]); }
      gesto();
    }, 11000 + Math.random() * 6000);
  })();

  /* Reposo largo (30 s sin tocar nada): el ninja elegido descansa — Sakura medita con un aura rosa, Antarez se queda en guardia con aura violeta.
     Cualquier toque, tecla o movimiento del mouse lo despierta. Usa la pose de meditación; si su archivo falla, usa la pose normal. */
  const CALMA = { mario: ['meditacion', 'efectos/aura_rosa.webp'], peach: ['idle', 'efectos/aura_violeta.webp'] };
  let dormido = null, reloj = 0;
  function despertar() {
    if (dormido) { const b = hero(dormido); if (b) b.classList.remove('ph-calma'); quitar(dormido); dormido = null; }
    clearTimeout(reloj); reloj = setTimeout(descansar, 30000);
  }
  function descansar() {
    if (!libre() || !CALMA[sel] || dormido) { reloj = setTimeout(descansar, 8000); return; }
    const b = hero(sel); if (!b) return;
    dormido = sel; pose(sel, CALMA[sel][0], 0, false); fx(sel, CALMA[sel][1]);
    const e = b.querySelector('.ph-fx'); if (e) { e.classList.remove('go'); b.classList.add('ph-calma'); }
  }
  ['pointerdown', 'keydown', 'touchstart', 'wheel'].forEach(ev => document.addEventListener(ev, despertar, { passive: true, capture: true }));
  let mv = 0; document.addEventListener('pointermove', () => { const n = Date.now(); if (dormido || n - mv > 2500) { mv = n; despertar(); } }, { passive: true, capture: true });
  reloj = setTimeout(descansar, 30000);

  window.PosesHeroes = { pose, quitar, entrada, fx };
})();
