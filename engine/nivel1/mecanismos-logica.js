/* Mecanismos del Nivel 1 — lógica pura (no usa el navegador, se prueba con node).
 * Dos retos nuevos que se responden moviendo cosas del mundo:
 *   · ESPEJOS DE LUZ: una linterna lanza un rayo; el estudiante golpea un espejo para girarlo (3 posiciones) y apunta el rayo
 *     al cristal que lleva la respuesta correcta.
 *   · BALANCÍN DE PESAS: una piedra de N pesa en un lado; golpeando la polea cae una pesa de valor t en el otro lado.
 *     Hay que equilibrar: N = t × (cuántas pesas)  →  multiplicar es sumar repetido, y se VE.
 * El dibujo y la simulación están en mecanismos.js; la colocación en el mundo la hace gen-nivel.js. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MecLogica = factory();
})(typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---------- ESPEJOS ----------
  const ESPEJO = { ancho: 1500, lx: 170, mx: 600, cx: 1130, puerta: 1410, nPos: 3, alturaLente: 85, alturas: [97, 290, 470] };

  /** Coloca linterna, espejo y 3 cristales (uno con la respuesta correcta). `objs` = acertijo.objetos; `rng` = generador con shuffle().
   *  Los cristales van a 3 alturas; en cuál queda la respuesta correcta se sortea. */
  function disposicionEspejos(o) {
    const G = o.G, x0 = o.x0, rng = o.rng;
    const buenos = o.objetos.filter(q => q.correcto), malos = o.objetos.filter(q => !q.correcto);
    if (buenos.length !== 1 || malos.length < 2) throw new Error('espejos: hacen falta 1 correcta y 2 distractores');
    const tres = rng.shuffle([buenos[0], malos[0], malos[1]]);
    const by = G - ESPEJO.alturaLente;
    const crist = tres.map((q, k) => ({ x: x0 + ESPEJO.cx, y: G - ESPEJO.alturas[k], valor: q.valor, correcto: !!q.correcto, k, estado: 'cristal' }));
    return { lx: x0 + ESPEJO.lx, mx: x0 + ESPEJO.mx, by, crist, estado: inicialEspejo(rng, crist), ancho: ESPEJO.ancho, puertaX: x0 + ESPEJO.puerta };
  }
  /** Posición inicial del espejo: nunca apunta a la respuesta correcta (así hay que girar al menos una vez). */
  function inicialEspejo(rng, crist) {
    const malas = crist.filter(c => !c.correcto).map(c => c.k);
    return malas[rng.int(0, malas.length - 1)];
  }
  /** Ángulo (radianes, y hacia arriba = negativo) del rayo que sale del espejo en la posición `estado`. */
  function anguloSalida(m, estado) {
    const c = m.crist[estado]; return Math.atan2(c.y - m.by, c.x - m.mx);
  }
  /** Ángulo de la normal del espejo (para dibujarlo inclinado): bisectriz entre el rayo que llega (→) y el que sale. */
  function normalEspejo(angSalida) {
    const nx = Math.cos(angSalida) - 1, ny = Math.sin(angSalida);
    if (Math.abs(nx) + Math.abs(ny) < 1e-6) return -Math.PI / 2;
    return Math.atan2(ny, nx);
  }
  /** Siguiente posición del espejo al golpearlo (da la vuelta). */
  function siguientePos(estado) { return (estado + 1) % ESPEJO.nPos; }
  /** Qué cristal ilumina el rayo con el espejo en esa posición (el rayo apunta siempre a uno). */
  function cristalIluminado(m, estado) { return m.crist[estado]; }

  // ---------- BALANCÍN ----------
  const BAL = { ancho: 1500, px: 560, mitad: 180, poste: 830, max: 8, min: 2, topeAng: 0.3 };
  /** ¿El acertijo 'balanza' cabe en el dibujo? (2 a 8 pesas) */
  function sirveBalanza(ac) { return !!(ac && ac.balanza && ac.balanza.pesasNecesarias >= BAL.min && ac.balanza.pesasNecesarias <= BAL.max); }
  function disposicionBalancin(o) {
    const b = o.ac.balanza; return { px: o.x0 + BAL.px, mitad: BAL.mitad, posteX: o.x0 + BAL.poste, t: b.valorPesa, N: b.objetivo, b: b.pesasNecesarias, total: 0, pesas: 0, ang: 0, ancho: BAL.ancho, puertaX: o.x0 + BAL.ancho - 90 };
  }
  /** Inclinación objetivo del balancín (rad). Negativo = el lado de la piedra baja (pesa más). 0 = equilibrio. */
  function inclinacion(total, N) { return Math.max(-BAL.topeAng, Math.min(BAL.topeAng, (total - N) / N * BAL.topeAng * 1.6)); }
  /** 'falta' (aún pesa más la piedra), 'ok' (equilibrio) o 'pasa' (te pasaste). */
  function veredicto(total, N) { return total === N ? 'ok' : total < N ? 'falta' : 'pasa'; }
  /** Posiciones (en el plano de la tabla, relativas al extremo derecho) de las n pesas apiladas: filas de 3. */
  function pila(n, ancho) {
    const r = []; for (let i = 0; i < n; i++) { const fila = Math.floor(i / 3), col = i % 3, enFila = Math.min(3, n - fila * 3); r.push({ dx: -(col - (enFila - 1) / 2) * ancho * 1.02 - ancho * 1.4, dy: -fila * ancho * .86 }); }
    return r;
  }
  /** Texto de la cuenta que ve el estudiante sobre la pila. */
  function textoCuenta(pesas, t) {
    if (!pesas) return ''; const total = pesas * t;
    return pesas <= 4 ? Array(pesas).fill(t).join(' + ') + ' = ' + total : pesas + ' × ' + t + ' = ' + total;
  }

  return { ESPEJO, BAL, disposicionEspejos, inicialEspejo, anguloSalida, normalEspejo, siguientePos, cristalIluminado, sirveBalanza, disposicionBalancin, inclinacion, veredicto, pila, textoCuenta };
});
