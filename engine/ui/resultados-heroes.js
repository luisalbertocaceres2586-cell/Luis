/* engine/ui — El ninja elegido aparece en las pantallas de resultado del juego clásico (poses nuevas de assets/nivel4/heroe: Sakura y Antarez; efectos y auras de assets/intro-2026).
   · Nivel completado (S3): salta (pose salto) y aterriza celebrando (victoria) con su aura de color y un estallido.
   · Fin de la sesión (SWIN): los dos ninjas hacen su movimiento (giro / ataque), luego celebran junto a un anillo de poder.
   · Game over (S4): Sumire queda cabizbaja (idle, apagada); Antarez se desvanece en sombras con humo oscuro.
   Solo añade una capa detrás del panel (z-index -1); no toca los botones ni la lógica. Respeta prefers-reduced-motion. En pantallas pequeñas se hace más chico y se pega a la esquina. */
(function () {
  'use strict';
  // Entorno sin navegador completo (pruebas con DOM de mentira): no hace nada.
  if (typeof document === 'undefined' || typeof window === 'undefined' || !document.head || typeof document.head.appendChild !== 'function') return;
  const A = 'assets/intro-2026/';
  const CARP = { sakura: 'sakura', kage: 'kage' };
  const calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const H4 = 'assets/nivel4/heroe/', HC = { sakura: 'sakura', kage: 'antarez' };   // héroes actualizados: el ninja "kage" del menú es Antarez
  const NP = { aparicion: 'aterrizar', teletransporte: 'caer_1', victoria: 'celebrar_1', salto: 'caer_1', idle: 'pensando', ready: 'pensando', giro: 'girar_mundo', ataque: 'girar_mundo', viento: 'girar_mundo', meditacion: 'pensando', sombra: 'asustada' };   // pose de siempre → pose nueva
  const celeb = () => Math.random() < .5 ? 'celebrar_1' : 'celebrar_2';
  const pose = (id, n) => H4 + HC[id] + '/' + (n === 'victoria' ? celeb() : (NP[n] || n)) + '.png';
  const AURA = { sakura: 'efectos/aura_rosa.webp', kage: 'efectos/aura_violeta.webp' };

  const s = document.createElement('style'); s.id = 'rh-css';
  s.textContent =
    '.rh[data-h=kage] .a{filter:hue-rotate(-55deg)}.rh{position:absolute;bottom:1%;height:min(46vh,360px);aspect-ratio:.72;z-index:-1;pointer-events:none}' +
    '.rh.izq{left:3%}.rh.der{right:3%}' +
    '.rh img{position:absolute;left:50%;max-width:none;translate:-50% 0;user-select:none}' +
    '.rh .p{bottom:0;height:100%;filter:drop-shadow(0 12px 18px rgba(0,0,0,.6))}' +
    '.rh .a{bottom:6%;width:150%;mix-blend-mode:screen;opacity:.75;animation:rhGira 16s linear infinite}' +
    '.rh .f{bottom:0;width:140%;mix-blend-mode:screen;opacity:0}' +
    '.rh .f.go{animation:rhBoom 1s ease-out both}' +
    '.rh .h{bottom:-2%;width:130%;mix-blend-mode:screen;opacity:.8;animation:rhSube 3.5s ease-in-out infinite}' +
    '.rh.salta .p{animation:rhSalto .7s cubic-bezier(.3,.7,.4,1) both}' +
    '.rh.baja .p{filter:saturate(.8) brightness(.88) drop-shadow(0 12px 18px rgba(0,0,0,.6));animation:rhBaja 4s ease-in-out infinite}' +
    '.rh.baja .a{display:none}' +
    '.rh.festeja .p{animation:rhFiesta 1.4s ease-in-out infinite}' +
    '@keyframes rhGira{to{rotate:360deg}}' +
    '@keyframes rhBoom{0%{scale:.3;opacity:0}25%{opacity:.95}100%{scale:1.3;opacity:0}}' +
    '@keyframes rhSalto{0%{translate:-50% 8%}55%{translate:-50% -34%}100%{translate:-50% 0}}' +
    '@keyframes rhBaja{50%{translate:-50% 2.5%}}' +
    '@keyframes rhFiesta{50%{translate:-50% -3%}}' +
    '@keyframes rhSube{0%{translate:-50% 8%;opacity:.15}50%{opacity:.85}100%{translate:-50% -14%;opacity:0}}' +
    '@media (max-width:760px),(max-height:430px){.rh{height:min(40vh,250px);opacity:.92}.rh.izq{left:-3%}.rh.der{right:-3%}}' +
    '@media (prefers-reduced-motion:reduce){.rh *,.rh{animation:none!important}}';
  document.head.appendChild(s);

  function nuevo(pant, id, lado, extra) {
    quitar(pant);
    /** @type {any} */ const d = document.createElement('div'); d.className = 'rh ' + lado; d.dataset.h = id; d.setAttribute('aria-hidden', 'true'); if (extra) d.classList.add(extra);
    d.innerHTML = '<img class="a" alt="" draggable="false" src="' + A + AURA[id] + '">' +
      '<img class="p" alt="" draggable="false" src="' + pose(id, 'ready') + '"><img class="f" alt="" draggable="false" src="' + A + 'efectos/explosion_magica.webp">';
    pant.insertBefore(d, pant.firstChild); return d;
  }
  function quitar(pant) { pant.querySelectorAll('.rh').forEach(e => { clearTimeout(e.__t1); clearTimeout(e.__t2); e.remove(); }); }
  const poner = (d, id, n) => { const p = d.querySelector('.p'); p.src = pose(id, n); };
  const boom = d => { const f = d.querySelector('.f'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); };
  const heroe = () => {
    let c = 'sakura';
    try { c = (typeof _char !== 'undefined' && _char) || ''; } catch (e) { }
    if (!c) { try { const pf = window.Perfiles && window.Perfiles.activo(); if (pf) c = pf.avatar === 'kage' ? 'kage' : 'sakura'; } catch (e) { } }
    if (!c) { try { c = document.getElementById('S0').dataset.sel; } catch (e) { } }
    return c === 'kage' ? 'kage' : 'sakura';
  };

  function nivelCompleto(pant) {
    const id = heroe(), d = nuevo(pant, id, 'izq', calm ? '' : 'salta');
    poner(d, id, calm ? 'victoria' : 'salto');
    if (calm) return;
    d.__t1 = setTimeout(() => { poner(d, id, 'aparicion'); }, 420);   // aterriza agachado
    d.__t2 = setTimeout(() => { poner(d, id, 'victoria'); d.classList.remove('salta'); d.classList.add('festeja'); boom(d); }, 700);
  }
  function derrota(pant) {
    const id = heroe(), d = nuevo(pant, id, 'izq', 'baja');
    d.querySelector('.a').remove();
    poner(d, id, 'sombra');   // pose "asustada" para los dos
  }
  function sesionCompleta(pant) {
    const dl = nuevo(pant, 'sakura', 'izq', calm ? '' : 'festeja'), dr = nuevo2(pant, 'kage', 'der', calm ? '' : 'festeja');
    [[dl, 'sakura', 'giro'], [dr, 'kage', 'ataque']].forEach(([d, id, mov]) => {
      poner(d, id, calm ? 'victoria' : mov);
      if (calm) return;
      boom(d); d.__t1 = setTimeout(() => { poner(d, id, 'victoria'); boom(d); }, 900);
      const r = new Image(); r.className = 'a'; r.alt = ''; r.src = A + 'auras/anillo_poder.webp'; d.insertBefore(r, d.firstChild);
    });
  }
  function nuevo2(pant, id, lado, extra) { // segundo héroe: no borra al primero
    /** @type {any} */ const d = document.createElement('div'); d.className = 'rh ' + lado + (extra ? ' ' + extra : ''); d.dataset.h = id; d.setAttribute('aria-hidden', 'true');
    d.innerHTML = '<img class="a" alt="" draggable="false" src="' + A + AURA[id] + '"><img class="p" alt="" draggable="false" src="' + pose(id, 'ready') + '"><img class="f" alt="" draggable="false" src="' + A + 'efectos/explosion_magica.webp">';
    pant.insertBefore(d, pant.firstChild); return d;
  }

  const PANT = { S3: nivelCompleto, S4: derrota, SWIN: sesionCompleta };
  Object.keys(PANT).forEach(k => {
    const el = document.getElementById(k); if (!el) return;
    let was = el.classList.contains('on');
    new MutationObserver(() => {
      const now = el.classList.contains('on');
      if (now && !was) { try { PANT[k](el); } catch (e) { } } else if (!now && was) quitar(el);
      was = now;
    }).observe(el, { attributes: true, attributeFilter: ['class'] });
  });
  /* para otras pantallas (niveles 2, 5, 6…): window.HeroeResultado.ganar(contenedor) / perder / festejar / quitar */
  window.HeroeResultado = { ganar: nivelCompleto, perder: derrota, festejar: sesionCompleta, quitar };
  const TIENE = { sakura: ['salto', 'aparicion', 'victoria', 'sombra', 'giro'], kage: ['salto', 'aparicion', 'victoria', 'sombra', 'giro'] };   // solo las poses que existen
  ['sakura', 'kage'].forEach(id => TIENE[id].forEach(n => { setTimeout(() => { const i = new Image(); i.src = pose(id, n); }, 4000); }));
})();
