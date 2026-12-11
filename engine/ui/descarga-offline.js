/* Botón «Sin internet» del menú principal: descarga TODO el juego al dispositivo (≈ 90 MB) para jugar sin conexión.
   Usa el service worker (sw.js) a través de window.NinjaSW.precargar() y el evento 'ninja-precarga' (engine/core/sw-registro.js).
   Es la parte «funciona sin conexión» que pide Google Play: el núcleo ya se guarda solo; esto añade los dibujos pesados. */
(function (root, fab) {
  'use strict';
  var api = fab(root);
  root.DescargaOffline = api;
  if (typeof document === 'undefined' || root.DESCARGA_OFFLINE_SIN_UI) return;
  var iniciar = function () { try { api.montar(); } catch (e) { if (root.console) root.console.warn('DescargaOffline:', e); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})(typeof window !== 'undefined' ? window : this, function (root) {
  var doc = root.document || null, KV = 'ninja_sw_offline_v';
  var api = {};

  function listoGuardado() { try { return !!root.localStorage.getItem(KV); } catch (e) { return false; } }
  function soporta() { return !!(root.navigator && root.navigator.serviceWorker); }
  function el(t, p, hijos) { var e = doc.createElement(t); Object.keys(p || {}).forEach(function (k) { e[k] = p[k]; }); (hijos || []).forEach(function (h) { e.appendChild(h); }); return e; }

  /** Texto para mostrar según el último aviso del service worker. */
  api.texto = function (d) {
    if (!d) return listoGuardado() ? '✅ Ya puedes jugar sin internet' : 'Descargar el juego para jugar sin internet (≈ 90 MB; mejor con wifi).';
    switch (d.estado) {
      case 'bajando': return d.total ? 'Descargando… ' + Math.round(100 * (d.hechos || 0) / d.total) + '%' : 'Preparando…';
      case 'listo': return '✅ Listo: el juego ya funciona sin internet';
      case 'incompleto': return '⚠️ Faltaron algunos archivos. Vuelve a pulsar con buena conexión para completarlos.';
      case 'sin-espacio': return '⚠️ No hay espacio suficiente en el teléfono. Libera espacio e inténtalo de nuevo.';
      default: return '⚠️ No se pudo descargar. Revisa tu conexión e inténtalo de nuevo.';
    }
  };

  api.abrir = function () {
    if (doc.getElementById('dlOffline')) return;
    var estado = el('p', { textContent: api.texto(root.NinjaSW && root.NinjaSW.precarga) });
    estado.style.cssText = 'margin:12px 0;line-height:1.4';
    var barra = el('div'); barra.style.cssText = 'height:10px;border-radius:6px;background:#2a2f66;overflow:hidden;margin:8px 0';
    var relleno = el('div'); relleno.style.cssText = 'height:100%;width:0;background:#ffb02e;transition:width .3s'; barra.appendChild(relleno);
    var ir = el('button', { type: 'button', textContent: 'Descargar ahora' });
    var cerrar = el('button', { type: 'button', textContent: 'Cerrar' });
    [ir, cerrar].forEach(function (b) { b.style.cssText = 'font:inherit;font-weight:700;padding:12px 20px;border:0;border-radius:999px;margin:6px 6px 0 0;cursor:pointer;background:#ffb02e;color:#1b1000'; });
    cerrar.style.background = '#444a8a'; cerrar.style.color = '#fff';
    var caja = el('div', {}, [el('h2', { textContent: '📴 Jugar sin internet' }), estado, barra, ir, cerrar]);
    caja.style.cssText = 'background:#12163a;color:#dfe3ff;border:2px solid #5b6cff;border-radius:16px;padding:20px;max-width:420px;width:calc(100% - 40px);font-family:system-ui,sans-serif';
    caja.querySelector('h2').style.margin = '0 0 4px';
    var fondo = el('div', { id: 'dlOffline' }, [caja]);
    fondo.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.7);display:flex;align-items:center;justify-content:center';
    function refrescar(d) {
      estado.textContent = api.texto(d);
      relleno.style.width = d && d.estado === 'bajando' && d.total ? Math.round(100 * (d.hechos || 0) / d.total) + '%' : (d && d.estado === 'listo') || (!d && listoGuardado()) ? '100%' : '0';
      ir.disabled = !!(d && d.estado === 'bajando');
    }
    function alAvisar(ev) { refrescar(ev.detail); }
    root.addEventListener('ninja-precarga', alAvisar);
    function salir() { root.removeEventListener('ninja-precarga', alAvisar); if (fondo.parentNode) fondo.parentNode.removeChild(fondo); }
    cerrar.addEventListener('click', salir);
    fondo.addEventListener('click', function (e) { if (e.target === fondo) salir(); });
    ir.addEventListener('click', function () {
      if (!soporta()) { estado.textContent = '⚠️ Este navegador no permite guardar el juego sin internet.'; return; }
      if (root.navigator.onLine === false) { estado.textContent = '⚠️ Conéctate a internet para descargar el juego.'; return; }
      if (root.NinjaSW && root.NinjaSW.precargar) { estado.textContent = 'Preparando…'; ir.disabled = true; root.NinjaSW.precargar(); }
      else estado.textContent = '⚠️ Todavía se está preparando la app. Espera unos segundos y vuelve a intentarlo.';
    });
    doc.body.appendChild(fondo);
    refrescar(root.NinjaSW && root.NinjaSW.precarga);
  };

  /** Botón en el dock del menú principal (como ⚖️ Legal); si no hay dock, un botón pequeño abajo a la izquierda. */
  api.montar = function () {
    if (!soporta()) return;
    var btn = el('button', { type: 'button', title: 'Jugar sin internet' });
    btn.dataset.offline = '1';
    btn.addEventListener('click', api.abrir);
    var intentos = 0;
    (function buscar() {
      var dock = doc.querySelector('.m26-dock');
      if (dock) { btn.className = 'm26-d'; btn.innerHTML = '<i class="m26-i">📴</i><span class="m26-l">Sin internet</span>'; dock.insertBefore(btn, dock.lastElementChild); return; }
      if (++intentos > 12) { return; }          // sin menú principal (p. ej. dentro de un nivel) no se muestra nada
      setTimeout(buscar, 400);
    })();
  };
  return api;
});
