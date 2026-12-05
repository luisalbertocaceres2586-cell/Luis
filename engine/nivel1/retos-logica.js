/* Lógica pura de los retos de ingenio nuevos del Nivel 1 (v2): puente de bambú (armar), estanque de piedras (empujar),
 * santuario de espejos (girar), balanza del dojo (sumar), linternas (memoria) y sombras del guardián (sigilo).
 * Aquí NO hay dibujo ni DOM: solo datos, planes sorteados con el azar del nivel y comprobadores de solución.
 * gen-nivel.js usa los planes; retos-ingenio.js los dibuja y los simula; las pruebas (tests/retos.test.js) verifican que TODO tiene solución. */
(/** @param {any} root @param {(...deps: any[]) => any} factory */ function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RetosLogica = factory();
})(typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : this, function () {

  // ====================== 1. PUENTE DE BAMBÚ ======================
  // Cada caña mide 2, 3, 4 o 6 tramos (los nudos que se ven en su dibujo). El abismo mide `u` tramos: hay que llegar justo, ni más ni menos.
  const CANAS = [2, 3, 4, 6];
  function sumasPosibles(piezas) {
    let r = new Set([0]); piezas.forEach(p => { const n = new Set(r); r.forEach(s => n.add(s + p)); r = n; }); return r;
  }
  /** Sortea las cañas disponibles y la medida del abismo; siempre hay al menos una forma exacta de armarlo (con 2 cañas o más). */
  function planPuente(rng) {
    for (let k = 0; k < 200; k++) {
      const n = rng.int(5, 6), piezas = []; for (let i = 0; i < n; i++) piezas.push(rng.pick(CANAS));
      if (new Set(piezas).size < 3) continue;                              // al menos 3 medidas distintas: así hay que pensar
      const buenas = []; for (let u = 9; u <= 14; u++) if (solucionPuente({ u, piezas })) buenas.push(u);
      if (!buenas.length) continue;
      piezas.sort((a, b) => b - a);
      return { u: rng.pick(buenas), piezas };
    }
    return { u: 11, piezas: [6, 4, 3, 3, 2] };                              // respaldo (6+3+2 = 11)
  }
  /** Índices de `piezas` que suman exactamente `objetivo` usando al menos `min` piezas, o null. */
  function subconjunto(piezas, objetivo, min) {
    const n = piezas.length;
    for (let m = 1; m < (1 << n); m++) { let s = 0, c = 0; for (let i = 0; i < n; i++) if (m & (1 << i)) { s += piezas[i]; c++; } if (s === objetivo && c >= (min || 1)) { const r = []; for (let i = 0; i < n; i++) if (m & (1 << i)) r.push(i); return r; } }
    return null;
  }
  /** Una combinación de cañas (índices) que suma exactamente u con 2 cañas o más, o null. */
  const solucionPuente = plan => subconjunto(plan.piezas, plan.u, 2);
  /** Pista del puente: { tipo:'listo' } si ya mide justo, { tipo:'cana', i } con una caña (sin usar) que sirve, o { tipo:'quitar' } si con lo puesto ya no se puede llegar. */
  function pistaPuente(plan, usadas) {
    const suma = usadas.reduce((a, i) => a + plan.piezas[i], 0), resto = plan.u - suma; if (resto === 0) return { tipo: 'listo' };
    const libres = []; plan.piezas.forEach((v, i) => { if (usadas.indexOf(i) < 0) libres.push(i); });
    const sub = resto > 0 ? subconjunto(libres.map(i => plan.piezas[i]), resto, 1) : null; if (!sub) return { tipo: 'quitar' };
    let mejor = sub[0]; sub.forEach(k => { if (plan.piezas[libres[k]] > plan.piezas[libres[mejor]]) mejor = k; }); return { tipo: 'cana', i: libres[mejor] };
  }

  // ====================== 2. ESTANQUE DE PIEDRAS (tipo Sokoban) ======================
  // # pilar · $ roca · . estanque vacío (hay que rellenarlo) · @ ninja · espacio = losa. Una roca empujada a un estanque lo rellena y desaparece.
  // El ninja no puede pisar el agua; no se puede tirar de las rocas, solo empujar de una en una.
  // 3 etapas (fácil, media, difícil); cada una tiene varios tableros y cada nivel sortea uno por etapa, así las partidas no se repiten.
  const SOKOBAN_TIERS = [
    [['#######', '#@ $ .#', '#     #', '#######'],
     ['########', '#@ #   #', '#  $ . #', '#      #', '########']],
    [['#######', '#@  # #', '# $ . #', '# $ # #', '#  .  #', '#######'],
     ['########', '#@     #', '# $ #  #', '#   $. #', '# #  # #', '#  .   #', '########']],
    [['########', '#@     #', '# $ #  #', '#  $ # #', '# #.   #', '#   .  #', '########'],
     ['#########', '#@      #', '# $ $ # #', '#  #  . #', '# $   . #', '#  .    #', '#########'],
     ['########', '#@  #  #', '# $ $  #', '#  . # #', '# $  . #', '#   .  #', '########']]
  ];
  const SOKOBAN = SOKOBAN_TIERS.map(t => t[0]);                                  // el tablero base de cada etapa
  const tableroSoko = (etapa, v) => { const t = SOKOBAN_TIERS[etapa]; return t[(v | 0) % t.length]; };
  /** Sortea qué variante usa cada etapa. */
  const variantes = (rng, tiers) => tiers.map(t => rng.int(0, t.length - 1));
  const kc = (x, y) => x + ',' + y;
  function sokoNuevo(filas) {
    const st = { w: 0, h: filas.length, muros: new Set(), rocas: new Set(), pozos: new Set(), rellenos: new Set(), x: 0, y: 0, pasos: 0, empujes: 0 };
    filas.forEach((f, y) => { st.w = Math.max(st.w, f.length); for (let x = 0; x < f.length; x++) { const c = f[x]; if (c === '#') st.muros.add(kc(x, y)); else if (c === '$') st.rocas.add(kc(x, y)); else if (c === '.') st.pozos.add(kc(x, y)); else if (c === '@') { st.x = x; st.y = y; } } });
    return st;
  }
  const sokoCopia = st => ({ w: st.w, h: st.h, muros: st.muros, pozos: st.pozos, rocas: new Set(st.rocas), rellenos: new Set(st.rellenos), x: st.x, y: st.y, pasos: st.pasos, empujes: st.empujes });
  /** Mueve al ninja un paso (dx,dy). Devuelve { ok, empujo, relleno } y modifica st. No mueve si choca. */
  function sokoMover(st, dx, dy) {
    const nx = st.x + dx, ny = st.y + dy, k = kc(nx, ny);
    if (nx < 0 || ny < 0 || nx >= st.w || ny >= st.h || st.muros.has(k)) return { ok: false };
    if (st.rocas.has(k)) {
      const bx = nx + dx, by = ny + dy, bk = kc(bx, by);
      if (bx < 0 || by < 0 || bx >= st.w || by >= st.h || st.muros.has(bk) || st.rocas.has(bk)) return { ok: false };
      st.rocas.delete(k); let relleno = false;
      if (st.pozos.has(bk) && !st.rellenos.has(bk)) { st.rellenos.add(bk); relleno = true; } else st.rocas.add(bk);
      st.x = nx; st.y = ny; st.pasos++; st.empujes++; return { ok: true, empujo: true, relleno };
    }
    if (st.pozos.has(k) && !st.rellenos.has(k)) return { ok: false, agua: true };      // el agua no se pisa
    st.x = nx; st.y = ny; st.pasos++; return { ok: true };
  }
  const sokoResuelto = st => st.rellenos.size === st.pozos.size;
  /** Pista del estanque desde el estado ACTUAL: { dir:[dx,dy], pasos } con el primer paso de la solución más corta, { dir:null, pasos:0 } si ya está resuelto, o null si ya no tiene salida. */
  function sokoCamino(st0, tope) {
    if (sokoResuelto(st0)) return { dir: null, pasos: 0 };
    const clave = s => s.x + ',' + s.y + '|' + Array.from(s.rocas).sort().join(';') + '|' + Array.from(s.rellenos).sort().join(';'), ini = sokoCopia(st0), visto = new Set([clave(ini)]); tope = tope || 250000;
    /** @type {any[]} */ const cola = [[ini, 0, null]];
    for (let i = 0; i < cola.length; i++) {
      const [s, d, primero] = cola[i];
      for (const dir of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const t = sokoCopia(s), r = sokoMover(t, dir[0], dir[1]); if (!r.ok) continue; const c = clave(t), p = primero || dir;
        if (sokoResuelto(t)) return { dir: p, pasos: d + 1 };
        if (!visto.has(c)) { visto.add(c); cola.push([t, d + 1, p]); if (visto.size > tope) return null; }
      }
    }
    return null;
  }
  /** Pasos mínimos para resolver el tablero (búsqueda en anchura), -1 si no tiene solución. Solo para pruebas y diseño de tableros. */
  function sokoResolver(filas, tope) {
    const ini = sokoNuevo(filas), clave = s => s.x + ',' + s.y + '|' + Array.from(s.rocas).sort().join(';') + '|' + Array.from(s.rellenos).sort().join(';');
    const visto = new Set([clave(ini)]), /** @type {any[]} */ cola = [[ini, 0]]; tope = tope || 400000;
    for (let i = 0; i < cola.length; i++) {
      const [s, d] = cola[i]; if (sokoResuelto(s)) return d;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const t = sokoCopia(s), r = sokoMover(t, dx, dy); if (!r.ok) continue; const c = clave(t);
        if (!visto.has(c)) { visto.add(c); cola.push([t, d + 1]); if (visto.size > tope) return -2; }
      }
    }
    return -1;
  }

  // ====================== 3. SANTUARIO DE ESPEJOS ======================
  // El farol de luz (emisor) lanza un rayo hacia la derecha. Cada espejo se toca para girarlo entre "/" (o=0) y "\" (o=1).
  // El rayo rebota en los espejos, se detiene en un pilar y atraviesa los cristales: hay que encender TODOS los cristales.
  const DIR = { d: [1, 0], i: [-1, 0], a: [0, -1], b: [0, 1] };
  const ESPEJOS_TIERS = [
    [{ w: 6, h: 4, emisor: { x: 0, y: 2 }, cristales: [{ x: 3, y: 0 }], bloques: [{ x: 5, y: 2 }],
       espejos: [{ x: 3, y: 2, o: 1 }] },
     { w: 6, h: 4, emisor: { x: 0, y: 1 }, cristales: [{ x: 4, y: 3 }], bloques: [{ x: 2, y: 3 }],
       espejos: [{ x: 4, y: 1, o: 0 }] }],
    [{ w: 7, h: 5, emisor: { x: 0, y: 4 }, cristales: [{ x: 6, y: 1 }], bloques: [{ x: 5, y: 4 }, { x: 4, y: 3 }],
       espejos: [{ x: 3, y: 4, o: 1 }, { x: 3, y: 1, o: 1 }, { x: 5, y: 2, o: 0 }] },
     { w: 7, h: 5, emisor: { x: 0, y: 0 }, cristales: [{ x: 1, y: 3 }], bloques: [{ x: 6, y: 3 }],
       espejos: [{ x: 4, y: 0, o: 0 }, { x: 4, y: 3, o: 1 }, { x: 2, y: 2, o: 0 }] }],
    [{ w: 7, h: 6, emisor: { x: 0, y: 1 }, cristales: [{ x: 5, y: 3 }, { x: 3, y: 2 }], bloques: [{ x: 4, y: 3 }, { x: 1, y: 4 }],
       espejos: [{ x: 2, y: 1, o: 0 }, { x: 2, y: 4, o: 0 }, { x: 5, y: 4, o: 1 }, { x: 5, y: 2, o: 0 }] },
     { w: 7, h: 6, emisor: { x: 0, y: 4 }, cristales: [{ x: 3, y: 2 }, { x: 1, y: 0 }], bloques: [{ x: 5, y: 2 }, { x: 2, y: 3 }],
       espejos: [{ x: 3, y: 4, o: 1 }, { x: 3, y: 0, o: 0 }, { x: 5, y: 4, o: 1 }, { x: 1, y: 2, o: 0 }] }]
  ];
  const ESPEJOS = ESPEJOS_TIERS.map(t => t[0]);
  const tableroEspejos = (etapa, v) => { const t = ESPEJOS_TIERS[etapa]; return t[(v | 0) % t.length]; };
  /** Sigue el rayo. orient[i] es 0 ("/") o 1 ("\") del espejo i. Devuelve { celdas: [{x,y,d}], encendidos: Set de índices de cristal, fin: {x,y} }. */
  function trazar(niv, orient) {
    const celdas = [], enc = new Set(); let x = niv.emisor.x, y = niv.emisor.y, dx = 1, dy = 0, fin = { x, y };
    const bloque = {}, espejo = {}, cristal = {};
    niv.bloques.forEach(b => { bloque[kc(b.x, b.y)] = 1; }); niv.espejos.forEach((m, i) => { espejo[kc(m.x, m.y)] = i; }); niv.cristales.forEach((c, i) => { cristal[kc(c.x, c.y)] = i; });
    for (let paso = 0; paso < 80; paso++) {
      x += dx; y += dy; if (x < 0 || y < 0 || x >= niv.w || y >= niv.h) break;
      const k = kc(x, y); if (bloque[k]) { fin = { x: x - dx, y: y - dy, choca: true }; break; }
      fin = { x, y };
      if (espejo[k] !== undefined) { const o = orient[espejo[k]]; const t = o === 0 ? [-dy, -dx] : [dy, dx]; celdas.push({ x, y, d: [dx, dy], s: t, espejo: true }); dx = t[0]; dy = t[1]; continue; }
      if (cristal[k] !== undefined) enc.add(cristal[k]);
      celdas.push({ x, y, d: [dx, dy], s: [dx, dy] });
    }
    return { celdas, encendidos: enc, fin };
  }
  const espejosResuelto = (niv, orient) => trazar(niv, orient).encendidos.size === niv.cristales.length;
  /** Todas las combinaciones de giros que resuelven el tablero (para pruebas: debe haber al menos una y la inicial no debe ser una). */
  function espejosSoluciones(niv) {
    const n = niv.espejos.length, r = [];
    for (let m = 0; m < (1 << n); m++) { const o = []; for (let i = 0; i < n; i++) o.push((m >> i) & 1); if (espejosResuelto(niv, o)) r.push(o); }
    return r;
  }

  /** Pista de espejos: índice del espejo que hay que girar para acercarse a la solución más parecida a la posición actual, o -1 si ya está resuelto. */
  function espejosPista(niv, orient) {
    if (espejosResuelto(niv, orient)) return -1; let dm = 99, idx = -1;
    espejosSoluciones(niv).forEach(sl => { let d = 0, primero = -1; sl.forEach((o, i) => { if (o !== orient[i]) { d++; if (primero < 0) primero = i; } }); if (d < dm) { dm = d; idx = primero; } });
    return idx;
  }

  // ====================== 4. BALANZA DEL DOJO ======================
  // En el plato izquierdo hay `k` monedas de valor `tabla` (tabla × k). En el derecho se ponen pesas de 1, 2, 5 y 10, con existencias limitadas.
  const PESAS = [1, 2, 5, 10];
  function balanzaSolucion(plan) {   // existencias {1:n,2:n,5:n,10:n} → cuántas de cada una suman el total, o null
    const [a, b, c, d] = PESAS.map(v => plan.stock[v]);
    for (let i = 0; i <= d; i++) for (let j = 0; j <= c; j++) for (let l = 0; l <= b; l++) for (let m = 0; m <= a; m++) if (i * 10 + j * 5 + l * 2 + m === plan.total) return { 10: i, 5: j, 2: l, 1: m };
    return null;
  }
  /** Pista de la balanza: { tipo:'listo' }, { tipo:'pesa', v } con la pesa (la mayor) que conviene poner ahora, o { tipo:'quitar' } si con lo puesto ya no se puede equilibrar. */
  function pistaBalanza(plan, der) {
    const suma = der.reduce((a, v) => a + v, 0), resto = plan.total - suma; if (resto === 0) return { tipo: 'listo' }; if (resto < 0) return { tipo: 'quitar' };
    const stock = {}; PESAS.forEach(v => { stock[v] = plan.stock[v] - der.filter(q => q === v).length; }); if (PESAS.some(v => stock[v] < 0)) return { tipo: 'quitar' };
    const sol = balanzaSolucion({ total: resto, stock }); if (!sol) return { tipo: 'quitar' };
    for (let k = PESAS.length - 1; k >= 0; k--) if (sol[PESAS[k]] > 0) return { tipo: 'pesa', v: PESAS[k] };
    return { tipo: 'quitar' };
  }
  function planBalanza(rng, tabla) {
    tabla = Math.max(2, Math.min(10, tabla || 2));
    for (let k = 0; k < 300; k++) {
      const mult = rng.int(3, 7), total = tabla * mult; if (total < 8 || total > 44) continue;
      const stock = { 1: rng.int(2, 4), 2: rng.int(2, 4), 5: rng.int(1, 3), 10: rng.int(0, 2) };
      const plan = { tabla, k: mult, total, stock }, sol = balanzaSolucion(plan); if (!sol) continue;
      const piezas = sol[1] + sol[2] + sol[5] + sol[10]; if (piezas < 3) continue;         // nada de una sola pesa
      return plan;
    }
    return { tabla: 3, k: 6, total: 18, stock: { 1: 3, 2: 3, 5: 2, 10: 1 } };
  }

  // ====================== 5. LINTERNAS (memoria) ======================
  const RONDAS_LINTERNAS = [3, 4, 5];
  function planLinternas(rng) {
    for (let k = 0; k < 100; k++) {
      const s = []; for (let i = 0; i < 5; i++) s.push(rng.int(0, 3));
      let ok = new Set(s).size >= 3; for (let i = 2; i < s.length; i++) if (s[i] === s[i - 1] && s[i] === s[i - 2]) ok = false;
      if (ok) return { seq: s, rondas: RONDAS_LINTERNAS.slice() };
    }
    return { seq: [0, 2, 1, 3, 0], rondas: RONDAS_LINTERNAS.slice() };
  }

  // ====================== 6. SOMBRAS DEL GUARDIÁN (sigilo) ======================
  // El guardián da la espalda `espalda` s, avisa `aviso` s antes de girarse y mira `mira` s. Si te mueves mientras mira y no estás en un escondite, te ve.
  function planSigilo(rng) {
    const w = rng.int(950, 1100), n = 3, hide = [];
    for (let i = 0; i < n; i++) hide.push(Math.round(w * (0.2 + 0.27 * i) + rng.int(-30, 30)));
    return { w, escondites: hide, mira: 2.4, aviso: 0.7, espalda: 2.1 };
  }
  /** Tiempo (s) que necesita alguien que corre a `v` px/s para cruzar `w` px, sin contar esperas: sirve para comprobar que el reto se puede ganar. */
  function sigiloFactible(plan, v) {
    const ventana = plan.espalda + plan.aviso * .5, tramo = Math.max.apply(null, plan.escondites.map((e, i, a) => i ? e - a[i - 1] : e)); return tramo / v <= ventana + .01 || tramo / v <= ventana * 1.1;
  }

  return { CANAS, PESAS, SOKOBAN, SOKOBAN_TIERS, ESPEJOS, ESPEJOS_TIERS, RONDAS_LINTERNAS, DIR, planPuente, solucionPuente, subconjunto, pistaPuente, sumasPosibles,
    tableroSoko, tableroEspejos, variantes,
    sokoNuevo, sokoCopia, sokoMover, sokoResuelto, sokoResolver, sokoCamino, trazar, espejosResuelto, espejosSoluciones, espejosPista,
    planBalanza, balanzaSolucion, pistaBalanza, planLinternas, planSigilo, sigiloFactible };
});
