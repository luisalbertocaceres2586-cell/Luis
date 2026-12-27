/* engine/ui — Poses de los héroes en el menú principal (poses nuevas de assets/nivel4/heroe: Sakura y Antarez; efectos y auras de assets/intro-2026).
   · Al entrar al menú (termina la intro): cada ninja APARECE con su pose de aparición (Kage se teletransporta primero) y luego sigue su animación normal.
   · Al pulsar JUGAR: el ninja elegido celebra con su pose de VICTORIA un momento, justo antes del portal.
   · A los 30 s sin tocar nada el ninja elegido descansa (Sumire medita; assets/intro-2026/sakura/sakura_meditacion.webp).
   · Al elegir un ninja hace su movimiento (Sumire gira con viento, Antarez ataca con estela) y, en reposo, un gesto cada ~15 s (viento / salto).
   Solo se superpone una imagen sobre el canvas del héroe (menu-2026.js sigue dibujando igual). Respeta prefers-reduced-motion y el modo de pocos efectos. */
(function () {
  'use strict';
  const S0 = document.getElementById('S0');
  if (!S0 || S0.dataset.ph) return; S0.dataset.ph = '1';
  const A = 'assets/intro-2026/';
  const CARPETA = { sakura: 'sakura', kage: 'kage' };            // en el menú "sakura" = Sumire Eve y "kage" = el ninja oscuro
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
  const H4 = 'assets/nivel4/heroe/', HC = { sakura: 'sakura', kage: 'antarez' };   // héroes actualizados: el ninja "kage" del menú es Antarez
  const NP = { aparicion: 'aterrizar', teletransporte: 'caer_1', victoria: 'celebrar_1', salto: 'caer_1', idle: 'pensando', ready: 'pensando', giro: 'girar_mundo', ataque: 'girar_mundo', viento: 'girar_mundo', meditacion: 'pensando', sombra: 'asustada' };   // pose de siempre → pose nueva
  const celeb = () => Math.random() < .5 ? 'celebrar_1' : 'celebrar_2';
  const url = (id, n) => H4 + HC[id] + '/' + (n === 'victoria' ? celeb() : (NP[n] || n)) + '.png';
  const PRE = { sakura: ['aparicion', 'victoria'], kage: ['aparicion', 'victoria', 'teletransporte'] };   // Sumire no tiene teletransporte
  ['sakura', 'kage'].filter(id => id === 'sakura' || hero(id)).forEach(id => PRE[id].forEach(n => { const i = new Image(); i.src = url(id, n); }));

  function capa(b) {
    let img = b.querySelector('.ph-pose');
    if (!img) {
      img = new Image(); img.className = 'ph-pose'; img.alt = ''; img.draggable = false; b.appendChild(img);
      img.onerror = () => { const id = b.dataset.hero; if (HC[id] && !/pensando/.test(img.src)) img.src = url(id, 'idle'); };   // pose sin archivo válido → pose normal
    }
    return img;
  }
  function boom(b) {
    /** @type {any} */
    let e = b.querySelector('.ph-boom');
    if (!e) { e = new Image(); e.className = 'ph-boom'; e.alt = ''; e.draggable = false; b.appendChild(e); }
    if (window.Secuencias) Secuencias.poner(e, b.dataset.hero === 'kage' ? 'corte_katana' : 'explosion_petalos');      // arte nuevo (assets/ui-2026/fx): pétalos para Sakura, corte de katana para Antarez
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
    setTimeout(() => pose('sakura', 'aparicion', 1250, true), 250);
    setTimeout(() => pose('kage', 'teletransporte', 700, false), 250);
    setTimeout(() => pose('kage', 'aparicion', 1200, true), 950);
  }
  let was = S0.classList.contains('n26In');
  new MutationObserver(() => { const now = S0.classList.contains('n26In'); if (now && !was) entrada(); was = now; })
    .observe(S0, { attributes: true, attributeFilter: ['class'] });

  /* JUGAR: el ninja elegido celebra antes de que arranque el portal (no retrasa el juego: solo se superpone) */
  document.addEventListener('click', e => {
    const b = e.target && e.target.closest && e.target.closest('#btnStart');
    if (!b || !S0.classList.contains('on')) return;
    const sel = S0.dataset.sel === 'kage' ? 'kage' : 'sakura';
    pose(sel, 'victoria', 1600, true);
  }, true);

  /* efecto suelto sobre el héroe: cada dibujo antiguo se cambia por su equivalente de assets/ui-2026/fx */
  const NUEVO = { 'auras/aura_viento_rosa.webp': 'aura_viento_sakura', 'efectos/vortice_viento.webp': 'aura_viento_sakura', 'efectos/aura_rosa.webp': 'aura_viento_sakura',
    'efectos/estela_energia.webp': 'corte_katana', 'efectos/aura_violeta.webp': 'aura_sombra_antarez' };
  function fx(id, ruta) {
    const b = hero(id); if (!b) return;
    /** @type {any} */
    let e = b.querySelector('.ph-fx');
    if (!e) { e = new Image(); e.className = 'ph-fx'; e.alt = ''; e.draggable = false; b.appendChild(e); }
    const nuevo = NUEVO[ruta];
    if (window.Secuencias && nuevo && Secuencias.poner(e, nuevo)) e.style.filter = '';
    else { e.src = A + ruta; e.style.filter = id === 'kage' && /violeta|estela/.test(ruta) ? 'hue-rotate(-55deg)' : ''; }
    e.classList.remove('go'); void e.offsetWidth; e.classList.add('go');
  }
  const LISTO = { sakura: ['aparicion', 'giro', 'viento'], kage: ['aparicion', 'ataque', 'salto'] };
  ['sakura', 'kage'].filter(id => id === 'sakura' || hero(id)).forEach(id => LISTO[id].forEach(n => { const i = new Image(); i.src = url(id, n); }));
  /* movimiento propio del ninja al elegirlo; y un gesto de vez en cuando mientras el menú está en reposo */
  const MOV = { sakura: ['giro', 'auras/aura_viento_rosa.webp'], kage: ['ataque', 'efectos/estela_energia.webp'] };
  const GESTO = { sakura: ['viento', 'efectos/vortice_viento.webp'], kage: ['salto', 'efectos/estela_energia.webp'] };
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
  const CALMA = { sakura: ['meditacion', 'efectos/aura_rosa.webp'], kage: ['idle', 'efectos/aura_violeta.webp'] };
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
