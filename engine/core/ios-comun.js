/* engine/core — Adaptación común para iPhone / iPad (Safari y app de pantalla de inicio) para TODAS las páginas de nivel.
   La página principal (index.html) ya trae engine/core/ios-fix.js; este archivo hace lo básico en las demás y se aparta si ve que ios-fix ya actuó.
   Solo actúa en iOS/iPadOS (o con ?ios=1 para probar en otro equipo; ?ios=0 lo apaga). En Android y computador no cambia nada.

   Qué hace (todo lo que iPhone hace distinto):
   1) Mide la pantalla visible de verdad (visualViewport, no 100vh que en Safari incluye las barras) y la deja en --nj-h / --nj-w / --nj-vh,
      y las zonas seguras (notch, isla dinámica, barra de inicio) en --sat / --sab / --sal / --sar. Se re-mide al girar (iOS tarda en avisar).
   2) Quita lo que rompe el juego: zoom con dos dedos, zoom con doble toque, rebote/arrastre de la página, menú de copiar/lupa al mantener pulsado.
   3) Pone las metas de «app» de Apple si faltan (pantalla completa al añadir a la pantalla de inicio, barra de estado translúcida, icono, título).
   4) Pantalla completa donde existe (Android, iPad): NJIos.pantallaCompleta(). En iPhone Safari NO existe: ahí la única forma es instalarlo
      («Compartir» → «Añadir a pantalla de inicio»), y la página principal lo avisa. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api; else root.NJIos = api;
  if (typeof document !== 'undefined' && root.document) api.iniciar(root);
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  /** Qué dispositivo es. nav/win se pasan para poder probarlo sin navegador. */
  function detectar(nav, win) {
    nav = nav || {}; win = win || {};
    const ua = nav.userAgent || '', plat = nav.platform || '', toques = nav.maxTouchPoints || 0;
    const iphone = /iPhone|iPod/.test(ua), ipad = /iPad/.test(ua) || (plat === 'MacIntel' && toques > 1);
    const ios = iphone || ipad;
    const mm = q => { try { return !!(win.matchMedia && win.matchMedia(q).matches); } catch (e) { return false; } };
    const standalone = nav.standalone === true || mm('(display-mode: standalone)') || mm('(display-mode: fullscreen)');
    const otroNavegador = /CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(ua);   // Chrome/Firefox/Edge en iOS también usan WebKit
    return { ios, iphone, ipad, android: /Android/.test(ua), standalone, safari: ios && /Safari/.test(ua) && !otroNavegador, otroNavegador: ios && otroNavegador };
  }

  const METAS = [
    ['apple-mobile-web-app-capable', 'yes'], ['mobile-web-app-capable', 'yes'],
    ['apple-mobile-web-app-status-bar-style', 'black-translucent'], ['apple-mobile-web-app-title', 'NINJA X'], ['format-detection', 'telephone=no']
  ];
  const CSS = `
:root{--sat:env(safe-area-inset-top,0px);--sab:env(safe-area-inset-bottom,0px);--sal:env(safe-area-inset-left,0px);--sar:env(safe-area-inset-right,0px)}
html.nj-ios{touch-action:manipulation;overscroll-behavior:none;-webkit-text-size-adjust:100%;text-size-adjust:100%;-webkit-tap-highlight-color:transparent}
html.nj-ios body{min-height:var(--nj-h,100%);overscroll-behavior:none;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
html.nj-ios input,html.nj-ios textarea,html.nj-ios select{font-size:16px!important;-webkit-user-select:text;user-select:text}
html.nj-ios input[type=range]{font-size:inherit!important}
html.nj-ios img,html.nj-ios canvas{-webkit-touch-callout:none;-webkit-user-drag:none}
html.nj-ios button,html.nj-ios [role=button]{touch-action:manipulation}
html.nj-ios canvas{touch-action:none}
`;

  /** ¿El toque ocurre dentro de algo que se puede desplazar (lista, mapa, tarjeta larga)? Entonces no se bloquea el arrastre. */
  function haySroll(el, win) {
    for (let n = el; n && n.nodeType === 1; n = n.parentNode) {
      let st; try { st = win.getComputedStyle(n); } catch (e) { return false; }
      const oy = st.overflowY, ox = st.overflowX;
      if (/(auto|scroll)/.test(oy) && n.scrollHeight > n.clientHeight + 1) return true;
      if (/(auto|scroll)/.test(ox) && n.scrollWidth > n.clientWidth + 1) return true;
    }
    const se = win.document.scrollingElement; return !!(se && se.scrollHeight > win.innerHeight + 2);
  }

  function iniciar(win) {
    const doc = win.document, Q = (win.location && win.location.search) || '';
    if (/[?&]ios=0/.test(Q)) return null;
    const d = detectar(win.navigator, win);
    if (!d.ios && !/[?&]ios=1/.test(Q)) return null;
    const html = doc.documentElement, yaFix = !!doc.getElementById('iosFixCss');   // ios-fix.js (página principal) ya hace casi todo
    html.classList.add('nj-ios'); if (d.iphone) html.classList.add('nj-iphone'); if (d.ipad) html.classList.add('nj-ipad'); if (d.standalone) html.classList.add('nj-app');

    // metas de app + icono (al «Añadir a pantalla de inicio» Safari las lee del documento)
    const head = doc.head || html;
    METAS.forEach(([n, c]) => { if (!doc.querySelector('meta[name="' + n + '"]')) { const m = doc.createElement('meta'); m.name = n; m.content = c; head.appendChild(m); } });
    if (!doc.querySelector('link[rel="apple-touch-icon"]')) { const l = doc.createElement('link'); l.rel = 'apple-touch-icon'; l.href = 'assets/icons/icon-192.webp'; head.appendChild(l); }

    const st = doc.createElement('style'); st.id = 'njIosCss'; st.textContent = CSS; head.appendChild(st);

    // medida real de la pantalla
    let t1 = 0, t2 = 0;
    function medir() {
      const vv = win.visualViewport, w = Math.round(vv && vv.width ? vv.width : win.innerWidth), h = Math.round(vv && vv.height ? vv.height : win.innerHeight);
      html.style.setProperty('--nj-h', h + 'px'); html.style.setProperty('--nj-w', w + 'px'); html.style.setProperty('--nj-vh', (h / 100) + 'px');
      html.classList.toggle('nj-horizontal', w > h); html.classList.toggle('nj-vertical', w <= h);
      return { w, h };
    }
    function medirConRetraso() { medir(); clearTimeout(t1); clearTimeout(t2); t1 = setTimeout(medir, 250); t2 = setTimeout(medir, 700); }   // iOS reporta tarde el tamaño al girar
    medir();
    win.addEventListener('resize', medirConRetraso); win.addEventListener('orientationchange', medirConRetraso);
    if (win.visualViewport) win.visualViewport.addEventListener('resize', medirConRetraso);

    // gestos que rompen el juego (si ios-fix.js ya los puso, no se duplican)
    if (!yaFix) {
      ['gesturestart', 'gesturechange', 'gestureend'].forEach(e => doc.addEventListener(e, ev => ev.preventDefault(), { passive: false }));
      doc.addEventListener('touchmove', ev => {
        if (ev.touches && ev.touches.length > 1) { ev.preventDefault(); return; }       // pellizcar para acercar
        if (!haySroll(ev.target, win)) ev.preventDefault();                               // rebote de la página
      }, { passive: false });
      doc.addEventListener('contextmenu', ev => { const t = ev.target; if (!(t && /^(INPUT|TEXTAREA)$/.test(t.tagName))) ev.preventDefault(); });
    }
    return { medir, d };
  }

  /** Pantalla completa donde el sistema la permite (Android, iPad, computador). En iPhone Safari devuelve false. */
  function pantallaCompleta(win) {
    win = win || (typeof window !== 'undefined' ? window : null); if (!win) return Promise.resolve(false);
    const el = win.document.documentElement, fn = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!fn) return Promise.resolve(false);
    try { const r = fn.call(el, { navigationUI: 'hide' }); return Promise.resolve(r).then(() => true, () => false); } catch (e) { return Promise.resolve(false); }
  }

  return { detectar, iniciar, haySroll, pantallaCompleta, METAS, CSS };
});
