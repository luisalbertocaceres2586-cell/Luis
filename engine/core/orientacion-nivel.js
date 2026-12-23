/* engine/core — ORIENTACIÓN DE UNA PÁGINA (celulares)
   Menús, intro y selector de mundos van en VERTICAL; solo los niveles que necesitan ancho piden HORIZONTAL.
   Se usa con una sola etiqueta (carga orientacion.js por su cuenta):
     <script src="engine/core/orientacion-nivel.js?v=1"></script>                      → horizontal (con aviso "gira tu teléfono")
     <script src="engine/core/orientacion-nivel.js?v=1" data-modo="portrait"></script>  → vertical (selector de mundos)
   Solo actúa en celulares (lado corto < 700 px): tabletas y computadores no se tocan. */
(function () {
  'use strict';
  if (typeof document === 'undefined' || typeof setInterval !== 'function' || typeof screen === 'undefined') return;
  var girar = !!(document.currentScript && document.currentScript.hasAttribute('data-girar'));
  var modo = (document.currentScript && document.currentScript.getAttribute('data-modo')) === 'portrait' ? 'portrait' : 'landscape';

  function iniciar() {
    var O = window.NinjaOrient; if (!O) return;
    var telefono = O.tactil && Math.min(screen.width || innerWidth, screen.height || innerHeight) < 700;
    if (!telefono) return;
    O.querer(modo);
    if (modo === 'portrait') return;
    var css = document.createElement('style');
    css.textContent = '#giraAviso{position:fixed;inset:0;z-index:99998;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center;padding:24px;' +
      'background:radial-gradient(ellipse at 50% 40%,#2a0f5e 0%,#0b0426 60%,#04010f 100%);color:#fff;font-family:var(--nj-font-display,"Lilita One",system-ui,sans-serif)}' +
      '#giraAviso.on{display:flex}#giraAviso h2{margin:0;font-size:clamp(22px,7vw,30px);color:#FFD54A;text-shadow:0 0 14px #FF9A00,3px 3px 0 #000}' +
      '#giraAviso p{margin:0;max-width:300px;font-size:16px;line-height:1.5;color:#DCE3FF;font-family:var(--nj-font-ui,system-ui,sans-serif)}' +
      '#giraAviso .gt{width:70px;height:118px;border:6px solid #FFE08A;border-radius:16px;animation:giraT 2.4s ease-in-out infinite;box-shadow:0 0 24px rgba(255,200,80,.6)}' +
      '@keyframes giraT{0%,20%{transform:rotate(0)}55%,80%{transform:rotate(-90deg)}100%{transform:rotate(0)}}' +
      '#giraAviso button{font:inherit;font-size:18px;padding:12px 22px;border-radius:12px;border:2px solid #FFE08A;background:#FFD54A;color:#1a0f3a;cursor:pointer;touch-action:manipulation}' +
      '#giraAviso button.asi{background:transparent;color:#DCE3FF;border-color:#ffffff55;font-size:15px;padding:8px 14px}' +
      '@media (prefers-reduced-motion:reduce){#giraAviso .gt{animation:none}}';
    document.head.appendChild(css);
    var av = document.createElement('div'); av.id = 'giraAviso';
    av.innerHTML = '<div class="gt"></div><h2>GIRA TU TELÉFONO</h2><p>Este nivel se juega en horizontal para que tengas más espacio.</p>' +
      (O.iOS ? '<p style="font-size:13px">En iPhone: apaga el candado de rotación en el Centro de control.</p>' : '<button type="button" class="auto">🔄 GIRAR AUTOMÁTICAMENTE</button>') +
      (girar && window.top === window ? '<button type="button" class="hz">📱 JUGAR EN HORIZONTAL AQUÍ</button>' : '') +
      '<button type="button" class="asi">Jugar así de todos modos</button>';
    function montar() {
      document.body.appendChild(av);
      var a = av.querySelector('.auto'); if (a) a.onclick = function () { O.forzar('landscape'); };
      var z = av.querySelector('.hz'); if (z) z.onclick = function () { location.replace('girar.html?u=' + encodeURIComponent(location.pathname.split('/').pop() + location.search)); };
      av.querySelector('.asi').onclick = function () { O.aceptarAsi(true); };
    }
    if (document.body) montar(); else document.addEventListener('DOMContentLoaded', montar);
    O.alCambiar(function (ok) { av.classList.toggle('on', !ok); });
  }

  if (window.NinjaOrient) iniciar();
  else { var s = document.createElement('script'); s.src = 'engine/core/orientacion.js?v=1'; s.onload = iniciar; (document.head || document.documentElement).appendChild(s); }
})();
