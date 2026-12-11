/* engine/ui — Botón «Abrir en Chrome» para iPhone/iPad.
   El enlace de un chat abre en el navegador predeterminado (casi siempre Safari) y una página NO puede cambiar eso. Lo que sí se puede es ofrecer un botón que,
   con el esquema de Chrome (googlechromes://…), vuelva a abrir ESTE mismo juego en Chrome si está instalado. Si no lo está, Safari muestra su aviso
   («dirección no válida»): por eso antes se explica y, si la página sigue visible unos segundos después, se avisa que Chrome no parece estar instalado.
   · Solo se muestra en iOS/iPadOS dentro de Safari o del navegador interno de otra app (no en Chrome, no en la app instalada, no en Android ni computador).
   · Se puede cerrar con la ✕ (no vuelve a salir en 7 días). ?chrome=1 lo fuerza (para probar), ?chrome=0 lo apaga. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api; else root.NJAbrirChrome = api;
  if (typeof document !== 'undefined' && root.document) api.iniciar(root);
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const KEY = 'nj_chrome_no', DIAS = 7, IMG = 'assets/ui/abrir-chrome.png', GIF = 'assets/ui/sakura-lanza-chrome.gif';

  /** https://sitio/ruta?x#y → googlechromes://sitio/ruta?x#y   (http → googlechrome://). Otros esquemas: null. */
  function urlChrome(href) {
    const m = /^(https?):\/\/(.+)$/i.exec(String(href || '')); if (!m) return null;
    return (m[1].toLowerCase() === 'https' ? 'googlechromes://' : 'googlechrome://') + m[2];
  }
  /** ¿Tiene sentido ofrecerlo? (iPhone/iPad, no ya en Chrome/Firefox/Edge de iOS, no instalada en la pantalla de inicio) */
  function aplica(nav) {
    nav = nav || {}; const ua = nav.userAgent || '';
    const ios = /iPhone|iPod|iPad/.test(ua) || (nav.platform === 'MacIntel' && (nav.maxTouchPoints || 0) > 1);
    if (!ios) return false;
    if (/CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(ua)) return false;      // ya está en Chrome (u otro navegador propio)
    if (nav.standalone === true) return false;                         // instalada en la pantalla de inicio: ya va a pantalla completa
    return true;
  }
  function iniciar(win) {
    const doc = win.document, Q = (win.location && win.location.search) || '';
    if (/[?&]chrome=0/.test(Q)) return null;
    const forzar = /[?&]chrome=1/.test(Q);
    if (!forzar && !aplica(win.navigator)) return null;
    try { const t = +win.localStorage.getItem(KEY) || 0; if (!forzar && Date.now() - t < DIAS * 864e5) return null; } catch (e) { /* ignorar */ }
    if (doc.getElementById('njChromeBtn')) return null;

    const css = doc.createElement('style');
    css.textContent = '#njChromeBtn{position:fixed;right:max(8px,env(safe-area-inset-right,0px));bottom:calc(86px + env(safe-area-inset-bottom,0px));z-index:100500;width:clamp(104px,24vw,150px);padding:0;border:0;background:none;filter:drop-shadow(0 6px 10px #0009);animation:njChromePop .5s cubic-bezier(.2,1.6,.4,1) both,njChromeBob 3s ease-in-out 1s infinite}'
      + '#njChromeBtn img{display:block;width:100%;height:auto;pointer-events:none}#njChromeBtn:active{transform:scale(.94)}'
      + '#njChromeX{position:absolute;top:-6px;left:-6px;width:26px;height:26px;border-radius:50%;border:1.5px solid #fff8;background:#150a30e6;color:#fff;font:800 13px/1 system-ui;display:grid;place-items:center;padding:0}'
      + '@keyframes njChromePop{from{transform:scale(0) rotate(-12deg);opacity:0}}@keyframes njChromeBob{50%{transform:translateY(-4px)}}'
      + '#njChromeSheet{position:fixed;inset:0;z-index:100600;display:grid;place-items:center;padding:14px;background:#0a0420e8;touch-action:manipulation}'
      + '#njChromeSheet .c{width:min(420px,100%);max-height:100%;overflow:auto;text-align:center;background:linear-gradient(#3a2466,#1a0f33);border:2px solid #ffc24799;border-radius:20px;padding:12px 16px 14px;color:#fff4e6;font:600 14px/1.35 system-ui,sans-serif}'
      + '#njChromeSheet img{width:min(150px,38vw);height:auto;filter:drop-shadow(0 4px 8px #0008)}#njChromeSheet h3{margin:2px 0 6px;color:#ffc247;font-size:19px}#njChromeSheet p{margin:4px 0}#njChromeSheet small{color:#d6c8e8}'
      + '#njChromeSheet button{font:800 15px system-ui;border:0;border-radius:13px;padding:10px 20px;margin:7px 4px 0;touch-action:manipulation}.njOk{background:linear-gradient(#ffd97a,#ffa63a);color:#3a2000;box-shadow:0 4px 0 #a8620f}.njNo{background:#5b5486;color:#fff}';
    doc.head.appendChild(css);

    const btn = doc.createElement('button'); btn.id = 'njChromeBtn'; btn.type = 'button'; btn.setAttribute('aria-label', 'Abrir este juego en Chrome');
    btn.innerHTML = '<img alt="Abrir en Chrome" src="' + IMG + '"><span id="njChromeX" role="button" aria-label="Cerrar">✕</span>';
    doc.body.appendChild(btn);
    const cerrar = () => { btn.remove(); try { win.localStorage.setItem(KEY, String(Date.now())); } catch (e) { /* ignorar */ } };
    btn.querySelector('#njChromeX').addEventListener('click', ev => { ev.stopPropagation(); cerrar(); });
    btn.addEventListener('click', () => abrirHoja());

    function abrirHoja() {
      const dest = urlChrome(win.location.href); if (!dest) return;
      const s = doc.createElement('div'); s.id = 'njChromeSheet';
      s.innerHTML = '<div class="c"><img alt="" src="' + GIF + '"><h3>Abrir en Chrome</h3><p>Este mismo juego se volverá a abrir en <b>Chrome</b>.</p>'
        + '<p><small>Si no tienes Chrome instalado, Safari mostrará un aviso: toca <b>OK</b> y sigue jugando aquí.</small></p>'
        + '<button type="button" class="njOk">Abrir en Chrome</button><button type="button" class="njNo">Ahora no</button><div id="njChromeMsg"></div></div>';
      doc.body.appendChild(s);
      s.querySelector('.njNo').onclick = () => s.remove();
      s.querySelector('.njOk').onclick = () => {
        let salio = false; const marca = () => { if (doc.hidden) salio = true; };
        doc.addEventListener('visibilitychange', marca);
        win.location.href = dest;
        win.setTimeout(() => {
          doc.removeEventListener('visibilitychange', marca);
          if (!salio && doc.body.contains(s)) s.querySelector('#njChromeMsg').innerHTML = '<p><small>⚠️ Parece que Chrome no está instalado. Puedes seguir en Safari o instalarlo desde la App Store.</small></p>';
        }, 2200);
      };
    }
    return { btn };
  }
  return { urlChrome, aplica, iniciar };
});
