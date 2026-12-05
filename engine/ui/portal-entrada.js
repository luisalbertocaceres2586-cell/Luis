/* engine/ui — Portal de nivel: la misma pantalla de carga con portal violeta se ve al elegir un mundo
   Y al llegar a la página del nivel, así no hay corte ni se vuelve a ver el menú entre una y otra.
   · PortalNivel.mostrar({nombre, acento, entrada})  abre el portal (entrada=true: animación de apertura).
   · PortalNivel.revelar()  el portal se expande y deja ver el nivel.   · PortalNivel.preparar(nombre, acento)  lo deja anotado para la página siguiente.
   Usa assets/intro-2026/transiciones (portal_violeta, anillo_aparicion, destello_central). Respeta prefers-reduced-motion. */
(function () {
  'use strict';
  const KEY = 'ninja_portal_nivel', A = 'assets/intro-2026/transiciones/';
  const doc = document, root = window;
  const calm = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
  let ov = null, tope = 0;

  function css() {
    if (doc.getElementById('pn26-css')) return;
    const s = doc.createElement('style'); s.id = 'pn26-css';
    s.textContent =
      '#pn26{position:fixed;inset:0;z-index:100003;overflow:hidden;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center;' +
      'background:radial-gradient(circle at 50% 50%,var(--pn-ac,#7a3ad8) 0,#241047 38%,#0b0620 78%);font-family:var(--nj-font-ui,system-ui,sans-serif)}' +
      '#pn26 img{position:absolute;left:50%;top:50%;max-width:none;translate:-50% -50%;pointer-events:none;user-select:none;mix-blend-mode:screen}' +
      '#pn26 .pn-portal{width:min(135vmin,1000px);opacity:.92;animation:pnGira 22s linear infinite}' +
      '#pn26 .pn-anillo{width:min(78vmin,560px);opacity:.75;animation:pnGira 9s linear infinite reverse}' +
      '#pn26 .pn-flash{width:min(90vmin,640px);opacity:0}' +
      '#pn26.entra .pn-portal{animation:pnAbre 1s cubic-bezier(.2,.8,.2,1) both,pnGira 22s linear infinite}' +
      '#pn26.entra .pn-anillo{animation:pnAbre 1.1s .1s cubic-bezier(.2,.8,.2,1) both,pnGira 9s linear infinite reverse}' +
      '#pn26.entra .pn-flash{animation:pnFlash .9s ease-out both}' +
      '#pn26 .pn-txt{position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;gap:12px;transition:opacity .25s}' +
      '#pn26 small{letter-spacing:.3em;color:#ffe27a;font-size:13px;text-shadow:0 0 12px #000}' +
      '#pn26 h2{margin:0;font-family:var(--nj-font-brand,"Lilita One",sans-serif);font-weight:400;font-size:clamp(26px,6.4vh,50px);text-shadow:0 0 26px #000,0 2px 0 #0008}' +
      '#pn26 .pn-bar{width:min(260px,56vw);height:7px;border-radius:9px;background:#0006;overflow:hidden}' +
      '#pn26 .pn-bar i{display:block;height:100%;width:40%;border-radius:9px;background:#fff;animation:pnVa 1.15s ease-in-out infinite}' +
      '#pn26 p{margin:2px 0 0;font-size:13px;opacity:.8}' +
      '#pn26.abre{animation:pnFondo .85s ease-in forwards;pointer-events:none}' +
      '#pn26.abre .pn-txt{opacity:0}' +
      '#pn26.abre .pn-portal,#pn26.abre .pn-anillo{animation:pnSale .85s cubic-bezier(.5,0,.9,.4) forwards}' +
      '#pn26.abre .pn-flash{animation:pnFlash .85s ease-out both}' +
      '@keyframes pnGira{to{rotate:360deg}}' +
      '@keyframes pnAbre{0%{scale:.05;opacity:0}60%{opacity:1}100%{scale:1}}' +
      '@keyframes pnSale{0%{scale:1;opacity:.9}100%{scale:3.6;opacity:0}}' +
      '@keyframes pnFlash{0%{scale:.2;opacity:0}35%{opacity:.95}100%{scale:1.7;opacity:0}}' +
      '@keyframes pnFondo{0%{opacity:1}100%{opacity:0}}' +
      '@keyframes pnVa{0%{transform:translateX(-110%)}100%{transform:translateX(280%)}}' +
      '@media (prefers-reduced-motion:reduce){#pn26 *,#pn26{animation:none!important}#pn26 .pn-bar i{width:100%}}' +
      'html.fx-low #pn26 .pn-anillo,html.fx-low #pn26 .pn-flash{display:none}';
    (doc.head || doc.documentElement).appendChild(s);
  }

  function quitar() { root.clearTimeout(tope); if (ov) { ov.remove(); ov = null; } }

  function mostrar(o) {
    o = o || {}; quitar(); css();
    const d = doc.createElement('div'); d.id = 'pn26'; d.setAttribute('role', 'status'); d.setAttribute('aria-live', 'polite');
    if (o.entrada && !calm) d.className = 'entra';
    if (o.acento) d.style.setProperty('--pn-ac', o.acento);
    d.innerHTML = '<img class="pn-portal" alt="" draggable="false" src="' + A + 'portal_violeta.webp">' +
      '<img class="pn-anillo" alt="" draggable="false" src="' + A + 'anillo_aparicion.webp">' +
      '<img class="pn-flash" alt="" draggable="false" src="' + A + 'destello_central.webp">' +
      '<div class="pn-txt"><small>✦ CARGANDO NIVEL ✦</small><h2></h2><div class="pn-bar"><i></i></div><p>Preparando tu aventura…</p></div>';
    d.querySelector('h2').textContent = o.nombre || '';
    (doc.body || doc.documentElement).appendChild(d); ov = d;
    tope = root.setTimeout(revelar, o.tope || 25000);      // seguridad: nunca se queda para siempre
  }

  function revelar() {
    if (!ov) return; const d = ov; ov = null; root.clearTimeout(tope);
    if (calm) { d.remove(); return; }
    d.classList.remove('entra'); d.classList.add('abre'); setTimeout(() => d.remove(), 950);
  }

  function preparar(nombre, acento) {
    try { root.sessionStorage.setItem(KEY, JSON.stringify({ n: nombre || '', a: acento || '', t: Date.now() })); } catch (e) { /* sin sessionStorage: solo se pierde la continuidad */ }
  }

  // Página de nivel recién abierta: si venimos del selector, el portal ya está ahí desde el primer cuadro y se abre cuando todo cargó.
  try {
    const raw = root.sessionStorage.getItem(KEY);
    if (raw) {
      root.sessionStorage.removeItem(KEY);
      const d = JSON.parse(raw);
      if (d && Date.now() - d.t < 60000) {
        mostrar({ nombre: d.n, acento: d.a, entrada: false, tope: 15000 });
        const fin = () => root.setTimeout(revelar, 600);
        if (doc.readyState === 'complete') fin(); else root.addEventListener('load', fin);
      }
    }
  } catch (e) { /* ignorar */ }

  root.PortalNivel = { mostrar, revelar, preparar, quitar, activo: () => !!ov };
})();
