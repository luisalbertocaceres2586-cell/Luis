/* engine/core/precarga-niveles.js — baja en segundo plano el arte del PRÓXIMO nivel mientras el jugador está en el selector de mundos.
   Así, al entrar al nivel las imágenes ya están en el caché del navegador y la barra de carga pasa casi al instante.
   · La lista sale de precache.json (clave "niveles", la genera tools/generar_precache.js; cada archivo de /nivelN/).
   · Es amable con los datos móviles: no hace nada con «ahorro de datos» ni con conexión 2G, se detiene si la pestaña se oculta
     y baja pocas imágenes a la vez, con prioridad baja, para no estorbar lo que el jugador está viendo.
   · Una sola vez por nivel y sesión. Se apaga con ?precarga=0. */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { const g = /** @type {any} */ (root); g.NJ_PRECARGA = api.instalar(root); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const NIVEL_DE_MUNDO = { senda: 'nivel1', viaje: 'nivel2', farolillos: 'nivel3', negativo: 'nivel4', diorama: 'nivel1' };

  /** ¿conviene bajar cosas extra con esta conexión? (función pura: se prueba con node) */
  function permitido(con) {
    if (!con) return true;
    if (con.saveData) return false;
    return !/(^|-)2g$/.test(String(con.effectiveType || ''));
  }
  /** de la lista de un nivel, solo imágenes y sin repetir (sonidos/json los pide el nivel cuando los necesita) */
  function imagenes(lista) {
    const vistos = Object.create(null);
    return (lista || []).filter(u => /\.(webp|png|jpe?g|gif)$/i.test(u) && !vistos[u] && (vistos[u] = 1));
  }

  function instalar(w) {
    const hechos = Object.create(null);
    const conc = 3;
    let lista = null;
    function cargarLista() {
      if (lista) return Promise.resolve(lista);
      return w.fetch('precache.json').then(r => r.json()).then(j => (lista = j.niveles || {})).catch(() => (lista = {}));
    }
    function idle(fn) { (w.requestIdleCallback || (f => w.setTimeout(f, 400)))(fn); }

    function nivel(id) {
      if (!id || hechos[id] || /[?&]precarga=0/.test((w.location && w.location.search) || '')) return;
      if (!permitido(w.navigator && w.navigator.connection)) return;
      hechos[id] = 1;
      idle(() => cargarLista().then(L => {
        const urls = imagenes(L[id]); let i = 0;
        function uno() {
          if (i >= urls.length) return;
          if (w.document && w.document.hidden) { w.setTimeout(uno, 2000); return; }   // pestaña oculta: esperar, no gastar datos
          const im = new w.Image(); im.decoding = 'async'; if ('fetchPriority' in im) im.fetchPriority = 'low';
          im.onload = im.onerror = uno; im.src = urls[i++];
        }
        for (let k = 0; k < conc; k++) uno();
      }));
    }
    /** por id de mundo del selector: 'senda' → nivel1, 'viaje' → nivel2… */
    function mundo(idMundo) { nivel(NIVEL_DE_MUNDO[idMundo]); }
    return { nivel, mundo };
  }
  return { instalar, permitido, imagenes, NIVEL_DE_MUNDO };
});
