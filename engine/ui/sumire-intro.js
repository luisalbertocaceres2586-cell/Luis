/* engine/ui/sumire-intro.js — Sumire viva en la portada: intro épica a pantalla completa (una vez por sesión, se salta al tocar)
   y después escenario con todas sus animaciones y Hanabi. Sustituye a SakuraShow (misma interfaz paint/tap). */
(function () {
  'use strict';
  const D = window.SUMIREDATA; if (!D) return;
  const QUIETO = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const img = {};
  // cada hoja se descarga y se DECODIFICA antes de usarla; si el AVIF falla, se usa el WebP
  let listas = 0;
  ['sumire', 'hanabi', 'borrador', 'efectos'].forEach(n => {
    const probar = ext => { const i = new Image(); i.fetchPriority = 'high'; if (window.PrioridadCarga && PrioridadCarga.urgente) PrioridadCarga.urgente(i); i.src = 'assets/portada/sumire/' + n + '.' + ext; img[n] = i;
      return i.decode().then(() => { listas++; }); };
    probar('avif').catch(() => probar('webp')).catch(() => {});
  });
  const hoja = k => { const n = +k.split(':')[0]; return n < 6 ? img.sumire : n === 6 ? img.hanabi : n === 7 ? img.efectos : img.borrador; };
  const lista = s => s.split(' ');
  // k = "hoja:cuadro"; (x, y) = pies; s = píxeles de pantalla por píxel de atlas
  function pon(c, k, x, y, s, o) {
    const f = D[k], im = hoja(k); if (!f || !im.complete || !im.naturalWidth) return; o = o || {};
    c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); if (o.esp) c.scale(-1, 1); c.globalAlpha = o.a == null ? 1 : Math.max(0, Math.min(1, o.a));
    c.drawImage(im, f[0], f[1], f[2], f[3], -f[4] * s, o.centro ? -f[3] * s / 2 : -f[3] * s, f[2] * s, f[3] * s); c.restore();
  }
  const fx = (c, i, x, y, ancho, t, dur, giro) => { if (t < 0 || t > dur) return; const k = '7:' + i, f = D[k], p = t / dur;
    pon(c, k, x, y, ancho * (.6 + .6 * p) / f[2], { centro: true, a: Math.min(.7, (1 - p) * 1.6), rot: giro ? p * giro : 0 }); };

  // ---------- sonido: campanitas cortas y suaves ----------
  let ac = null;
  function son(notas) {
    try {
      if (localStorage.getItem('ninja_mult_muted') === '1') return;
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); if (ac.state !== 'running') return;
      notas.forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .09;
        o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(.04, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + .22);
        o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + .25); });
    } catch (e) {}
  }
  const /** @type {any[]} */ SONIDOS = [[1.4, [392, 523]], [3.3, [330, 262]], [7.3, [523, 659, 784]], [8.4, [659, 880]], [11, [523, 659, 784, 1047]]];

  // ---------- escenario de la portada ----------
  // cada acción sale una vez por vuelta; entre ellas Sumire queda quieta respirando
  const ACTOS = [['3:0 3:1', 2], ['2:3 2:4', 2], ['1:4 1:5 1:6 1:7', 4], ['3:2 3:3', 1.6], ['2:5 2:6', 1.6], ['4:0 4:1 4:2 4:3 4:7', 8],
    ['4:4 4:5 4:6', 6], ['5:0 5:1 5:2 5:3', 6], ['3:4 3:5 3:6', 2], ['5:4 5:5 5:6 5:7', 6], ['1:0 1:1 1:2 1:3', 7], ['2:1 2:2 2:7 3:7', 3]].map(a => [lista(a[0]), a[1]]);
  let acto = 0, t0 = null;
  function escenario(c, W, H, ahora) {
    c.clearRect(0, 0, W, H); if (t0 == null) t0 = ahora;
    let t = (ahora - t0) / 1000; const calma = acto % 2 === 0, a = calma ? null : ACTOS[((acto - 1) / 2) % ACTOS.length];
    const dur = calma ? 2.6 : Math.max(a[0].length / a[1], 1.2) + .4;
    if (t > dur) { acto++; t0 = ahora; t = 0; }
    const k = calma || !a ? '2:0' : a[0][Math.min(a[0].length - 1, Math.floor(t * a[1]))];
    const s = Math.min(H * .84 / 330, W * .74 / 330), x = W / 2, y = H * .95 + (calma ? Math.sin(ahora / 420) * H * .006 : 0), g = ahora / 1000;
    pon(c, '7:3', x, H * .94, W * .75 / D['7:3'][2], { centro: true, a: .35 + .15 * Math.sin(g * 2), rot: 0 });
    for (let p = 0; p < 7; p++) { const u = (g * .18 + p / 7) % 1; pon(c, p % 2 ? '7:1' : '7:14', W * ((p * .37) % 1), H * (1.05 - u), W * .14 / D['7:1'][2], { centro: true, a: (1 - u) * .7, rot: g + p }); }
    pon(c, k, x, y, s);
    const h = calma ? 0 : 1 + ((acto - 1) / 2) % 7; pon(c, '6:' + h, W * .83, H * .97 - (!calma && (h === 3 || h === 7) ? Math.sin(Math.min(1, t) * Math.PI) * H * .08 : 0), s * .62);
    if (!calma && (k[0] === '4' || k[0] === '5')) fx(c, k[0] === '4' ? 2 : 0, x, H * .6, W * .8, t % .8, .8);
  }

  // ---------- intro a pantalla completa ----------
  // pista: [inicio, cuadros, fps, xInicial, xFinal, altura (fracción), salto]
  const SU = [[0, '1:0', 1, .35, .35], [.7, '1:1 1:2', 3, .1, .35, .5, 0], [1.4, '1:3', 1, .35, .35], [1.8, '2:0 2:1 2:2', 6, .35, .35], [2.3, '1:4 1:5 1:6 1:7', 6, .35, .35], [3.4, '2:5', 1, .3, .3],
    [4.4, '2:6', 1, .3, .3], [5, '4:0', 1, .25, .45], [5.5, '4:1', 1, .45, .55], [5.9, '4:2 4:3', 5, .4, .25, 0, .25], [6.5, '4:4 4:5 4:6 4:7', 5, .28, .45],
    [7.3, '5:0 5:1 5:2 5:3 5:4 5:5 5:6 5:7', 6, .35, .45], [8.7, '3:7 2:7', 1.6, .5, .5, 0, .06], [10, '2:3 2:4', 1.8, .5, .5], [11.1, '3:0 3:1 3:2 3:3', 2, .5, .5], [13.1, '3:6 3:4 3:5', 1.7, .5, .5]];
  const BO = [[2.9, '8:0 8:1 8:2 8:3', 4, .75, .72], [4.6, '8:4', 1, .7, .92], [5.6, '8:1 8:5', 3, .85, .72], [7.6, '8:6', 1, .72, .72], [8.3, '8:7', 1, .72, .72]];
  const HA = [[4.8, '6:2', 1, -.1, .6], [5.8, '6:4 6:5', 1.2, .6, .6], [7.4, '6:0', 1, .15, .15], [8.6, '6:6 6:7 6:1 6:3', 3, .2, .25]];
  const FIN = 15;
  function actor(c, pista, t, W, piso, s, H, fin) {
    let j = -1; pista.forEach((q, i) => { if (t >= q[0]) j = i; }); if (j < 0 || t > fin) return null;
    const q = pista[j], sig = pista[j + 1] ? pista[j + 1][0] : FIN, p = Math.min(1, (t - q[0]) / (sig - q[0])), l = lista(q[1]);
    const k = l[Math.min(l.length - 1, Math.floor((t - q[0]) * q[2]))], x = W * (q[3] + (q[4] - q[3]) * p);
    const y = piso - H * (q[5] ? q[5] * (1 - p) : 0) - H * (q[6] || 0) * Math.sin(Math.PI * p) + Math.sin(t * 7) * 2;
    pon(c, k, x, y, s, { a: Math.min(1, (t - pista[0][0]) * 4) }); return [x, y];
  }
  function intro() {
    const cv = document.createElement('canvas'), c = cv.getContext('2d');
    cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:100000;touch-action:none;transition:opacity .5s';
    cv.setAttribute('aria-label', 'Intro de Sumire. Toca para saltarla.'); document.body.appendChild(cv);
    let ini = null, fin = false, nota = 0;
    const cerrar = () => { if (fin) return; fin = true; cv.style.opacity = '0'; removeEventListener('keydown', tecla, true); setTimeout(() => cv.remove(), 500); t0 = null; acto = 0; };
    const tecla = e => { e.stopImmediatePropagation(); e.preventDefault(); if (['Enter', ' ', 'Escape'].includes(e.key)) cerrar(); };
    addEventListener('keydown', tecla, true); cv.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); }; cv.onclick = e => { e.stopPropagation(); cerrar(); };
    (function cuadro(ahora) {
      if (fin) return; requestAnimationFrame(cuadro);
      if (ini == null) ini = ahora;
      const t = (ahora - ini) / 1000; while (nota < SONIDOS.length && t >= SONIDOS[nota][0]) son(SONIDOS[nota++][1]);
      const d = Math.min(devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight;
      if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
      c.setTransform(d, 0, 0, d, 0, 0);
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#12062e'); g.addColorStop(.7, t > 8.3 ? '#8a2a7a' : t > 2.9 ? '#2a0f55' : '#4a1a6e'); g.addColorStop(1, '#12062e'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      const s = Math.min(H * .5 / 330, W * .66 / 330), piso = H * .76, m = 330 * s;
      c.save(); const temblor = [1.4, 7.6, 8.3].some(v => t > v && t < v + .25) ? 8 : 0; c.translate((Math.random() - .5) * temblor, (Math.random() - .5) * temblor);
      for (let p = 0; p < 14; p++) { const u = (t * .2 + p / 14) % 1; pon(c, p % 2 ? '7:1' : '7:9', W * ((p * .29) % 1), H * u, 40 / D['7:1'][2] * (1 + p % 3), { centro: true, a: .55, rot: t + p }); }
      fx(c, 3, W * .35, piso, m * 1.6, t, 1.4, 1); fx(c, 0, W * .35, piso - m / 2, m * 1.5, t - .2, 1.2);
      fx(c, 6, W * .35, piso, m * 1.7, t - 1.4, .6); fx(c, 12, W * .75, piso, m, t - 2.8, .7); fx(c, 5, W * .5, piso, m, t - 5.5, .6); fx(c, 11, W * .25, piso - m / 2, m, t - 4.8, .6);
      actor(c, BO, t, W, piso, s, H, 9);
      actor(c, SU, t, W, piso, s, H, FIN);
      actor(c, HA, t, W, piso, s * .75, H, FIN);
      for (let n = 0; n < 6; n++) {   // los números robados vuelan hacia Borrador y regresan con Sumire
        const ida = Math.min(1, Math.max(0, (t - 3.3 - n * .12) / .7)), vuelta = Math.min(1, Math.max(0, (t - 8.4 - n * .08) / .8));
        if (!ida || (t > 4.7 && !vuelta)) continue;
        const u = vuelta || ida, ax = vuelta ? W * .72 : W * .3, bx = vuelta ? W * (.09 + n * .165) : W * .74;
        c.font = 'bold ' + Math.round(Math.min(m * .14, W * .055)) + 'px "Lilita One",sans-serif'; c.textAlign = 'center'; c.fillStyle = '#ffd84a'; c.strokeStyle = '#4a1a00'; c.lineWidth = 4;
        const x = ax + (bx - ax) * u, y = piso - m * (.6 + .6 * Math.sin(Math.PI * u)) - (vuelta ? u * m * .4 : 0); c.strokeText('2×' + (n + 2), x, y); c.fillText('2×' + (n + 2), x, y);
      }
      fx(c, 10, W * .55, piso - m / 2, m, t - 6.6, .4); fx(c, 2, W * .58, piso - m / 2, m * 1.2, t - 6.9, .5); fx(c, 13, W * .72, piso - m / 2, m, t - 7.6, .5);
      fx(c, 4, W * .55, piso - m / 2, m * 1.4, t - 7.5, .8); fx(c, 6, W * .72, piso, m * 1.6, t - 8.3, .8); fx(c, 7, W * .72, piso - m / 2, m, t - 8.3, .9, 2);
      fx(c, 8, W * .5, piso, m * 1.8, t - 8.7, 1.4); fx(c, 9, W * .5, piso - m, m * 1.5, t - 9, 1.6); fx(c, 15, W * .5, piso - m / 2, m * 1.8, t - 10.2, 1.5, 2);
      c.restore();
      c.textAlign = 'center'; c.lineWidth = 6; c.strokeStyle = '#2a0b45'; c.fillStyle = '#fff'; c.font = Math.round(Math.min(W * .065, H * .08)) + 'px "Lilita One",sans-serif';
      const txt = t < 2.9 ? (t > 1.6 ? 'SUMIRE EVE' : '') : t < 5 ? '¡Borrador robó las tablas!' : t < 8.3 ? '¡A recuperarlas!' : '¿Jugamos?';
      if (txt) { c.strokeText(txt, W / 2, H * .15); c.fillText(txt, W / 2, H * .15); }
      c.globalAlpha = .7; c.font = '14px sans-serif'; c.fillText('Toca para saltar', W / 2, H - 24); c.globalAlpha = 1;
      if (t > FIN) cerrar();
    })(performance.now());
  }

  if (!QUIETO) window.SakuraShow = { T: 0, paint: (c, W, H, ahora) => escenario(c, W, H, ahora), tap: () => { son([659, 880]); acto = acto % 2 ? acto + 2 : acto + 1; t0 = null; }, seek() {} };

  window.SumireIntro = intro;   // el botón Historia del menú la repite
  let vista = false; try { vista = sessionStorage.getItem('sumire_intro') === '1'; } catch (e) {}
  const q = location.search, S0 = document.getElementById('S0');
  if (QUIETO || !S0 || (/[?&](intro=0|mundos=1)/.test(q) && !/[?&]sumire=1/.test(q)) || (vista && !/[?&]sumire=1/.test(q))) return;
  const espera = setInterval(() => {
    if (listas < 4 || !window.__introDone || !S0.classList.contains('on') || document.getElementById('n26') || document.getElementById('pfOverlay') || document.getElementById('tutorialModal')?.style.display.includes('flex')) return;
    clearInterval(espera); try { sessionStorage.setItem('sumire_intro', '1'); } catch (e) {} intro();
  }, 400);
})();
