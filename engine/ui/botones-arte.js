/* Arte de los botones de sistema y menú (hojas 4 y 5). Marca cada botón con su icono; el aspecto está en botones-arte.css.
   Los botones solo de icono se vuelven medallones; los de texto conservan el texto y ganan un medallón a la izquierda. */
(function () {
  'use strict';
  const BASE = (document.currentScript && /** @type {HTMLScriptElement} */ (document.currentScript).src || 'engine/ui/botones-arte.js').replace(/engine\/ui\/[^/]*$/, 'assets/ui/botones/');
  /** @type {[string, string, string?][]} selector, icono, 'solo' si el botón no lleva texto */
  const REGLAS = [
    ['#pauseBtn,#bPausa,#pz', 'pausa', 'solo'], ['#bMenu', 'menu', 'solo'], ['#bSon,#mSon,#bMudo', 'sonido', 'solo'], ['#bSalir,#mSal', 'salir', 'solo'],
    ['#go,#vamos,.mw-go,#iJugar,#seg,#pSeguir,#pCont,#pC,#seguir,#btnCont,#mVolver,.seg', 'jugar'],
    ['#tutNextBtn,#tOm,#tutoX,#tutoOmitir,#sk', 'siguiente'],
    ['#btnNext,#fS,#rSig,#bS,#fSig,#sig', 'nivel_siguiente'], ['#pMapa', 'mapa'], ['#vale', 'confirmar'], ['#mbEdit', 'mover'],
    ['#btnRetry,#pRepetir,#rRep,#n2rRep,#r2,#otra,#bR,#fRep,#fR,#pRei,#pR', 'reintentar'],
    ['#btnHome,#btnOHome,#btnWHome', 'casa'], ['#sal,#sal2,#sal3,#pSalir,#pSal,#ex,#s2,#n2rSal,#n1Menu', 'salir'],
    ['#iVolver,#rVolver,#bV', 'volver'], ['#bFull', 'pantalla_completa', 'solo'], ['#mbReset', 'restablecer', 'solo'], ['#bGirar', 'girar_pantalla', 'solo'], ['#girarAuto,#pG,.auto,.ra-auto', 'girar_pantalla'], ['#btnLb', 'podio'], ['#achievementsButton', 'medalla'], ['#btnMuteMenu,#btnMutePause,#pSonido,#mut', 'sonido']
  ];
  const ADORNO = /^[\s✥🗺✓✔▶◀⬅←⟵↻↺→🏠🏆🏅🔊🔇🔄️]+|[\s▶→️]+$/gu;
  function marcar(b) {
    if (b.closest && b.closest('#m26 .m26-dock')) return;   // la barra de la portada ya tiene sus iconos (iconos-2026.js)
    const r = REGLAS.find(x => b.matches(x[0]));
    if (!r) return;
    const solo = r[2] === 'solo', t = b.textContent || '';
    b.style.setProperty('--bta', 'url("' + BASE + r[1] + '.webp")');
    b.classList.add(solo ? 'bta-solo' : 'bta-txt');
    if (r[1] === 'sonido') b.classList.toggle('bta-mudo', /🔇|OFF|APAGADO|: NO/.test(t) || (solo && b.getAttribute('aria-pressed') === 'true' && !/🔊/.test(t)));
    if (b.id === 'bFull') b.style.setProperty('--bta', 'url("' + BASE + (document.fullscreenElement ? 'salir_pantalla' : r[1]) + '.webp")');
    if (r[1] === 'pausa') b.classList.toggle('bta-seguir', /▶/.test(t));
    if (!solo) b.childNodes.forEach(n => { if (n.nodeType === 3 && n.nodeValue) { const v = n.nodeValue.replace(ADORNO, ''); if (v && v !== n.nodeValue) n.nodeValue = v; } });
  }
  let pendiente = false;
  const todos = () => { pendiente = false; document.querySelectorAll('button').forEach(marcar); };
  const pedir = () => { if (!pendiente) { pendiente = true; setTimeout(todos, 30); } };
  const iniciar = () => { todos(); document.addEventListener('fullscreenchange', pedir); new MutationObserver(pedir).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['aria-pressed'] }); };
  if (typeof document.querySelectorAll !== 'function' || typeof MutationObserver !== 'function') return;
  if (document.body) iniciar(); else document.addEventListener('DOMContentLoaded', iniciar);
})();
