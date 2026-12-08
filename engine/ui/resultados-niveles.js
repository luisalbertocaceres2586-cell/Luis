/* engine/ui — El ninja del perfil aparece en las pantallas de resultado que aún no tenían uno: Nivel 2 (tarjeta «Nivel superado») y niveles 5 y 6 (pantalla final «¡Lo lograste!»).
   Los niveles 3, 4, 7 y 8 ya traen sus propios retratos. Usa window.HeroeResultado de resultados-heroes.js (cárgalo antes). No toca botones ni lógica: solo añade una capa detrás del panel. */
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const H = window.HeroeResultado; if (!H) return;
  const doc = document, hechos = new WeakSet();
  const unaVez = (fn) => { let q = 0; return () => { if (q) return; q = setTimeout(() => { q = 0; try { fn(); } catch (e) { /* nunca romper el juego por un adorno */ } }, 120); }; };

  /* Nivel 2: N2Resultados.mostrar() agrega div.n2r; si trae el botón al Nivel 3 es victoria, si no, derrota */
  const revisarN2 = unaVez(() => {
    doc.querySelectorAll('.n2r').forEach(p => {
      if (hechos.has(p)) return; hechos.add(p);
      (p.querySelector('#n2rN3') ? H.ganar : H.perder)(p);
    });
  });
  if (doc.body) new MutationObserver(revisarN2).observe(doc.body, { childList: true, subtree: true });

  /* Niveles 5 y 6: la pantalla #ini sirve de inicio y de final; al ganar cambia su título a «¡Lo lograste…!» */
  const ini = doc.getElementById('ini');
  if (ini) {
    const revisarIni = unaVez(() => {
      const visible = getComputedStyle(ini).display !== 'none';
      const h1 = ini.querySelector('h1'), gano = !!h1 && /lograste|completad/i.test(h1.textContent || '');
      if (visible && gano) { if (!ini.querySelector('.rh')) H.ganar(ini); } else H.quitar(ini);
    });
    new MutationObserver(revisarIni).observe(ini, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['style', 'class'] });
    revisarIni();
  }
})();
