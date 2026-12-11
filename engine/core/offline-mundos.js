/* engine/core — «Sin internet» POR MUNDOS. Al entrar a una página de nivel (nivelN.html) pide al service worker que guarde SOLO el paquete de ese mundo
   (ver paquetes en precache.json → "mundos" y precargar(mundo) en sw.js). Así no se bajan decenas de MB de golpe: en iPhone el espacio es limitado.
   Solo actúa si el jugador activó el modo sin internet (?offline=1 o ?offline=todo en el juego, se recuerda en el teléfono), nunca con datos móviles
   ni con «ahorro de datos», y una sola vez por mundo y sesión. Se apaga con ?offline=0 (lo mismo que apaga todo el modo). */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api; else root.NinjaOffline = api;
  if (typeof document !== 'undefined' && root.document) api.iniciar(root);
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  /** nombre del paquete según la página: '/Luis/nivel9.html' → 'nivel9';  '/index.html' → null */
  function mundoDe(ruta) { const m = /\/(nivel[\w-]*)\.html?$/.exec(String(ruta || '')); return m ? m[1] : null; }
  /** ¿conviene bajar ahora? (función pura: se prueba con node) */
  function permitido(con, modo) {
    if (modo !== '1' && modo !== 'todo') return false;
    if (!con) return true;
    return !(con.saveData || con.type === 'cellular' || /(^|-)2g$/.test(String(con.effectiveType || '')));
  }
  function iniciar(win) {
    const nav = win.navigator; if (!nav || !('serviceWorker' in nav)) return null;
    const mundo = mundoDe(win.location && win.location.pathname); if (!mundo) return null;
    let modo = null; try { modo = win.localStorage.getItem('ninja_sw_offline'); } catch (e) { /* sin almacenamiento */ }
    if (!permitido(nav.connection, modo)) return null;
    if (/[?&](sw|offline)=0/.test((win.location && win.location.search) || '')) return null;
    const clave = 'nj_off_' + mundo; try { if (win.sessionStorage.getItem(clave)) return null; win.sessionStorage.setItem(clave, '1'); } catch (e) { /* ignorar */ }
    function aviso(txt) {
      try { const d = win.document.createElement('div'); d.textContent = txt; d.style.cssText = 'position:fixed;left:50%;bottom:calc(14px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:99999;background:rgba(6,3,26,.92);color:#fff;font:600 13px system-ui,sans-serif;padding:7px 14px;border:1px solid #ffd54a;border-radius:12px;pointer-events:none';
        (win.document.body || win.document.documentElement).appendChild(d); win.setTimeout(() => d.remove(), 3500); } catch (e) { /* ignorar */ }
    }
    nav.serviceWorker.addEventListener('message', ev => { const d = ev.data; if (d && d.tipo === 'precarga' && d.mundo === mundo && d.estado === 'listo') aviso('✅ Este mundo ya funciona sin internet'); });
    // se espera a que el nivel termine de cargar y se quede quieto: no compite con lo que el jugador está esperando
    const pedir = () => nav.serviceWorker.ready.then(reg => { const w = reg.active || nav.serviceWorker.controller; if (w) w.postMessage({ tipo: 'precargar', mundo }); }).catch(() => { });
    const lanzar = () => win.setTimeout(() => (win.requestIdleCallback || (f => f()))(pedir), 6000);
    if (win.document.readyState === 'complete') lanzar(); else win.addEventListener('load', lanzar);
    return { mundo };
  }
  return { mundoDe, permitido, iniciar };
});
