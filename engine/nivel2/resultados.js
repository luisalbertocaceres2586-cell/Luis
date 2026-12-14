/* engine/nivel2/resultados.js — pantalla de «Nivel superado» del Nivel 2 con el lenguaje visual de la intro 2026:
 * panel de cristal, medallones de estrella que se encienden una a una (con sonido ascendente), puntos que suben contando,
 * cinta de «NUEVO RÉCORD», trofeo del jefe y botones dorados. Respeta «reducir movimiento» (todo aparece de golpe).
 *   N2Resultados.mostrar(contenedor, datos)  →  datos: { jefe:{n,art}, estr, aci, err, gemas, punt, caidas, mejorAntes, premios:[url], gano,
 *                                                         onRepetir, onNivel3, onSalir, sonido(freq, seg) }
 *   N2Resultados.html(datos)                 →  el HTML (función pura, se prueba con node). */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api; else root.N2Resultados = api;
})(typeof window !== 'undefined' ? window : globalThis, function (root) {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const IMG = 'assets/intro-2026/interfaz/';
  const T = { estrella0: .55, entreEstrellas: .45, puntos0: .4, puntosDur: 1.3 };

  const CSS = `
.n2r{position:absolute;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 28%,rgba(58,34,118,.93) 0%,rgba(20,12,64,.95) 50%,rgba(5,7,26,.97) 100%);animation:n2rIn .45s ease-out both;font-family:var(--nj-font-body,Inter,system-ui,sans-serif)}
.n2r-card{box-sizing:border-box;width:min(560px,94vw);max-height:97%;overflow:auto;border:30px solid transparent;border-image:url(${IMG}panel_cristal.webp) 84 fill/30px stretch;padding:0 6px 6px;text-align:center;color:#fff;filter:drop-shadow(0 24px 44px rgba(0,0,0,.65)) drop-shadow(0 0 24px rgba(157,85,233,.35))}
.n2r-prem{display:flex;justify-content:center;align-items:flex-end;gap:14px;min-height:96px}
.n2r-prem img{height:92px;filter:drop-shadow(0 0 14px rgba(255,200,60,.65));animation:n2rDrop .7s cubic-bezier(.2,1.5,.4,1) both}
.n2r-prem img+img{animation-delay:.15s}
.n2r-h{margin:6px 0 2px;font:400 clamp(24px,5.2vw,34px)/1.1 var(--nj-font-display,"Lilita One",system-ui,sans-serif);color:#ffe27a;text-shadow:0 3px 0 #7a4a00,0 0 18px rgba(255,200,60,.45);animation:n2rUp .5s .2s ease-out both}
.n2r-sub{margin:0 0 6px;color:#b8e8ff;font-size:14px;letter-spacing:.06em;animation:n2rUp .5s .3s ease-out both}
.n2r-stars{display:flex;justify-content:center;gap:6px;margin:4px 0}
.n2r-st{width:62px;height:62px;background:url(assets/nivel2/recompensas/estrella_apagada.png) center/contain no-repeat,url(${IMG}icono_estrella.webp) center/contain no-repeat;opacity:.85}
.n2r-st.on{background:url(assets/nivel2/recompensas/estrella_llena.png) center/contain no-repeat,url(${IMG}icono_estrella.webp) center/contain no-repeat;opacity:1;filter:drop-shadow(0 0 12px rgba(255,200,60,.85));animation:n2rPop .55s cubic-bezier(.2,1.7,.4,1) both;animation-delay:var(--d,0s)}
.n2r-punt{font:400 clamp(34px,8vw,46px)/1 var(--nj-font-display,"Lilita One",system-ui,sans-serif);color:#fff;text-shadow:0 3px 0 rgba(0,0,0,.5);margin:6px 0 2px}
.n2r-rec{display:inline-block;margin:2px 0 6px;padding:3px 14px;border-radius:99px;background:linear-gradient(#ffd45a,#ff9d2e);color:#3a1d00;font-weight:900;font-size:13px;letter-spacing:.08em;animation:n2rRib .6s var(--d,2s) cubic-bezier(.2,1.6,.4,1) both}
.n2r-fila{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin:8px 0}
.n2r-fila span{background:rgba(8,13,44,.6);border:1px solid rgba(157,85,233,.4);border-radius:10px;padding:6px 12px;font-size:14px}
.n2r-fila b{color:#ffe27a}
.n2r-btns{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin-top:8px;animation:n2rUp .5s var(--d,1.6s) ease-out both}
.n2r-btn{cursor:pointer;font:900 15px/1 inherit;color:#2a1300;min-height:48px;padding:0 4px;border:14px solid transparent;border-image:url(${IMG}boton_principal.webp) 70 110 70 90 fill/14px 22px 14px 18px stretch;background:none;border-radius:0;transition:transform .18s,filter .18s;filter:drop-shadow(0 6px 10px rgba(255,170,40,.35))}
.n2r-btn.gh{border-image:url(${IMG}boton_secundario.webp) 55 90 55 70 fill/12px 21px 12px 17px stretch;color:#fff;filter:drop-shadow(0 6px 10px rgba(157,85,233,.4))}
.n2r-btn:hover,.n2r-btn:focus-visible{transform:translateY(-2px) scale(1.04);filter:drop-shadow(0 8px 16px rgba(255,190,70,.6)) brightness(1.1);outline:none}
.n2r-btn:active{transform:scale(.96)}
@keyframes n2rIn{from{opacity:0}to{opacity:1}}
@keyframes n2rUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@keyframes n2rDrop{0%{opacity:0;transform:translateY(-60px) scale(.6)}100%{opacity:1;transform:none}}
@keyframes n2rPop{0%{opacity:0;transform:scale(0) rotate(-40deg)}100%{opacity:1;transform:none}}
@keyframes n2rRib{from{opacity:0;transform:scale(.3) rotate(-8deg)}to{opacity:1;transform:rotate(-2deg)}}
@media(prefers-reduced-motion:reduce){.n2r,.n2r-prem img,.n2r-h,.n2r-sub,.n2r-st.on,.n2r-rec,.n2r-btns{animation:none!important}}
`;

  /** valor que muestra el contador de puntos en el instante k (0..1): sube rápido y frena al final */
  function contado(total, k) { k = Math.max(0, Math.min(1, k)); return Math.round(total * (1 - Math.pow(1 - k, 3))); }
  const nuevoRecord = d => (d.punt | 0) > 0 && (d.punt | 0) > (d.mejorAntes | 0);

  function html(d) {
    const estr = Math.max(0, Math.min(3, d.estr | 0)), j = d.jefe || {};
    let st = ''; for (let i = 0; i < 3; i++) st += '<i class="n2r-st' + (i < estr ? ' on' : '') + '" style="--d:' + (T.estrella0 + i * T.entreEstrellas).toFixed(2) + 's"></i>';
    const dRec = (T.estrella0 + estr * T.entreEstrellas + .2).toFixed(2) + 's';
    return '<div class="n2r-card" role="dialog" aria-modal="true" aria-label="Nivel superado">' +
      '<div class="n2r-prem">' + (d.premios || []).map(u => '<img src="' + esc(u) + '" alt="">').join('') + '</div>' +
      '<h2 class="n2r-h">¡DERROTASTE ' + esc(j.art) + ' ' + esc(j.n) + '!</h2><p class="n2r-sub">NIVEL 2 SUPERADO</p>' +
      '<div class="n2r-stars" aria-label="' + estr + ' de 3 estrellas">' + st + '</div>' +
      '<div class="n2r-punt" data-puntos="' + (d.punt | 0) + '">' + (d.punt | 0) + '</div>' +
      (nuevoRecord(d) ? '<div class="n2r-rec" style="--d:' + dRec + '">¡NUEVO RÉCORD!</div>' : '') +
      '<div class="n2r-fila"><span>Aciertos <b>' + (d.aci | 0) + '</b></span><span>Errores <b>' + (d.err | 0) + '</b></span>' + (d.gemas > 0 ? '<span><img src="assets/nivel2/nuevo/gema_rubi.png" alt="" style="height:18px;vertical-align:-4px"> Gemas <b>' + (d.gemas | 0) + '</b></span>' : '') +
      (d.caidas ? '<span>Caídas <b>' + (d.caidas | 0) + '</b></span>' : '') + (!nuevoRecord(d) && d.mejorAntes ? '<span>Récord <b>' + (d.mejorAntes | 0) + '</b></span>' : '') + '</div>' +
      '<div class="n2r-btns" style="--d:' + (T.puntos0 + T.puntosDur).toFixed(2) + 's"><button class="n2r-btn" id="n2rRep">↻ REPETIR</button>' + (d.gano ? '<button class="n2r-btn" id="n2rN3">🏮 NIVEL 3</button>' : '') + '<button class="n2r-btn gh" id="n2rSal">VOLVER AL MENÚ</button></div></div>';
  }

  function mostrar(cont, d) {
    const doc = root.document; if (!doc || !cont) return null;
    if (!doc.getElementById('n2rCss')) { const s = doc.createElement('style'); s.id = 'n2rCss'; s.textContent = CSS; doc.head.appendChild(s); }
    const red = (() => { try { return !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } })();
    const p = doc.createElement('div'); p.className = 'n2r'; p.innerHTML = html(d); cont.appendChild(p);
    const cerrar = f => () => { timers.forEach(clearTimeout); cancelAnimationFrame(raf); p.remove(); if (f) f(); };
    const timers = []; let raf = 0;
    const num = p.querySelector('.n2r-punt'), total = d.punt | 0;
    if (!red && total > 0 && num) {                                   // los puntos suben contando
      num.textContent = '0'; const t0 = root.performance.now() + T.puntos0 * 1000;
      const paso = now => { const k = (now - t0) / (T.puntosDur * 1000); num.textContent = String(contado(total, k)); if (k < 1) raf = root.requestAnimationFrame(paso); };
      raf = root.requestAnimationFrame(paso);
    }
    if (!red && d.sonido) for (let i = 0; i < Math.max(0, Math.min(3, d.estr | 0)); i++) timers.push(setTimeout(() => d.sonido([523, 659, 784][i], .25), (T.estrella0 + i * T.entreEstrellas) * 1000));
    const rep = p.querySelector('#n2rRep'), n3 = p.querySelector('#n2rN3'), sal = p.querySelector('#n2rSal');
    if (rep) rep.onclick = cerrar(d.onRepetir); if (n3) n3.onclick = cerrar(d.onNivel3); if (sal) sal.onclick = cerrar(d.onSalir);
    const foco = n3 || rep; if (foco) timers.push(setTimeout(() => { try { foco.focus({ preventScroll: true }); } catch (e) { /* nada */ } }, red ? 0 : (T.puntos0 + T.puntosDur) * 1000));
    return p;
  }
  return { mostrar, html, contado, nuevoRecord, T };
});
