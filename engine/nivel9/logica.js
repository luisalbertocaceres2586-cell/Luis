/* Mundo 9 · Lluvia de Shurikens — LÓGICA PURA (preguntas, rondas, puntos, estrellas, vidas). Sin dibujo, sin DOM: se prueba en Node.
   La física vive en fisica.js; la pantalla (nivel9.html + escena.js) solo dibuja y pasa los toques. */
(/** @param {any} root @param {(...deps: any[]) => any} factory */ function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Nivel9Logica = factory();
})(typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const VIDAS = 3, PTS_CORRECTA = 5000, PTS_TIRO = 1500, PTS_TROPIEZO = 800;

  function azar(S) {
    S.sem = (S.sem + 0x6D2B79F5) | 0;
    let t = Math.imul(S.sem ^ (S.sem >>> 15), 1 | S.sem);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const entero = (S, n) => Math.floor(azar(S) * n);
  function barajar(S, a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = entero(S, i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  /** Pregunta a × b con 3 opciones (la correcta y dos que se parecen). `evitar` = pares ya usados en este subnivel. */
  function pregunta(tablas, semilla, evitar) {
    const S = { sem: semilla | 0 }; evitar = evitar || [];
    let a = 0, b = 0, intentos = 0;
    do { a = tablas[entero(S, tablas.length)]; b = 2 + entero(S, 8); intentos++; } while (intentos < 30 && evitar.some(p => (p[0] === a && p[1] === b) || (p[0] === b && p[1] === a)));
    if (entero(S, 2)) { const t = a; a = b; b = t; }
    const ans = a * b, cand = [a * (b + 1), a * (b - 1), (a + 1) * b, (a - 1) * b, ans + 10, ans - 10, ans + a, ans - b, Math.floor(ans / 10) + (ans % 10) * 10, ans + 2, ans - 2];
    const malas = [];
    barajar(S, cand).forEach(v => { if (v > 0 && v !== ans && malas.indexOf(v) < 0 && malas.length < 2) malas.push(v); });
    for (let k = 1; malas.length < 2; k++) { const v = ans + k * 3; if (malas.indexOf(v) < 0) malas.push(v); }
    const opts = barajar(S, [ans, malas[0], malas[1]]);
    return { a, b, ans, opts, correcta: opts.indexOf(ans) };
  }

  /** Lo que necesita fisica.crear para una ronda (sin dibujo). */
  function armarRonda(nivel, idx, semilla, evitar) {
    const r = nivel.rondas[idx], q = pregunta(nivel.tablas, (semilla | 0) + idx * 7919, evitar);
    return {
      pregunta: q, tiros: r.tiros.slice(), par: r.par || Math.max(2, r.tiros.length - 2),
      def: { piezas: r.piezas || [], colgantes: r.colgantes || [], estaticos: r.estaticos || [], viento: r.viento || 0, vientoPer: r.vientoPer || 140, vientoBase: r.vientoBase || 0, opciones: q.opts, correcta: q.correcta, semilla: (semilla | 0) + idx * 31 }
    };
  }

  function crearPartida(nivel, semilla) {
    return { nivel, sem: semilla == null ? 12345 : semilla | 0, ronda: 0, vidas: VIDAS, puntos: 0, tropiezos: 0, rondasOk: 0, perdidas: 0, sobrantes: 0, fallos: [], usados: [], estado: 'jugando', tiros: 0 };
  }
  /** Cierra una ronda ganada: suma puntos de destrucción, +5000 por acertar, +1500 por tiro sobrante y −800 por cada tropiezo. */
  function ganarRonda(P, puntosFisica, tirosSobrantes, tropiezos) {
    P.rondasOk++; P.sobrantes += tirosSobrantes; P.tropiezos += tropiezos;
    P.puntos += Math.max(0, puntosFisica + PTS_CORRECTA + tirosSobrantes * PTS_TIRO - tropiezos * PTS_TROPIEZO);
    P.ronda++; if (P.ronda >= P.nivel.rondas.length) P.estado = 'ganado';
    return P.estado;
  }
  /** Ronda sin tiros: pierde una vida (la ronda se repite). Sin vidas, se pierde el subnivel. */
  function perderRonda(P, tropiezos) {
    P.perdidas++; P.tropiezos += tropiezos; P.vidas--;
    if (P.vidas <= 0) P.estado = 'perdido';
    return P.estado;
  }
  function anotarFallo(P, q) { if (!P.fallos.some(f => f[0] === q.a && f[1] === q.b)) P.fallos.push([q.a, q.b]); }

  /** ★ terminar · ★★ puntos ≥ estrellas[0] y ≤ 1 tropiezo · ★★★ puntos ≥ estrellas[1] y 0 tropiezos. */
  function estrellas(P) {
    if (P.estado !== 'ganado') return 0;
    const [e2, e3] = P.nivel.estrellas;
    if (P.puntos >= e3 && P.tropiezos === 0) return 3;
    if (P.puntos >= e2 && P.tropiezos <= 1) return 2;
    return 1;
  }

  return { VIDAS, PTS_CORRECTA, PTS_TIRO, PTS_TROPIEZO, azar, pregunta, armarRonda, crearPartida, ganarRonda, perderRonda, anotarFallo, estrellas };
});
