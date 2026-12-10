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

  // ====================== 7. CAMINO DE LAS LOSAS (eje Z) ======================
  // Una sala de losas con números: Sakura camina en las 8 direcciones (delante, atrás, diagonales) y solo debe pisar, EN ORDEN, las losas de la regla
  // (una tabla, una serie que suma de a d, cuadrados o triangulares). Las demás son señuelos. Cada losa del camino toca a la anterior por un lado,
  // y ningún valor se repite en la sala, así que la «siguiente losa» siempre es una sola. 3 etapas: sala de 5×4, 6×5 y 7×6.
  const LOSAS_ETAPAS = [{ w: 5, h: 4, n: 5 }, { w: 6, h: 5, n: 7 }, { w: 7, h: 6, n: 8 }];
  /** Valor que va en la i-ésima losa del camino (i desde 0). */
  function losasValor(regla, i) {
    if (regla.tipo === 'tabla') return regla.k * (i + 1);
    if (regla.tipo === 'serie') return regla.a + regla.d * i;
    if (regla.tipo === 'cuadrados') return (i + 1) * (i + 1);
    return (i + 1) * (i + 2) / 2;   // triangulares: 1, 3, 6, 10, 15…
  }
  function losasTexto(regla) {
    if (regla.tipo === 'tabla') return 'Pisa en orden la tabla del ' + regla.k + ': ' + regla.k + '×1, ' + regla.k + '×2, ' + regla.k + '×3…';
    if (regla.tipo === 'serie') return 'Empieza en ' + regla.a + ' y suma ' + regla.d + ' cada vez: ' + regla.a + ', ' + (regla.a + regla.d) + ', ' + (regla.a + 2 * regla.d) + '…';
    if (regla.tipo === 'cuadrados') return 'Pisa los cuadrados en orden: 1×1, 2×2, 3×3…';
    return 'Pisa los triangulares en orden: 1, 3, 6, 10… (cada vez se suma uno más)';
  }
  /** Camino sin cruzarse de n+1 celdas (la primera es el inicio, abajo a la izquierda), cada una pegada a la anterior por un lado. */
  function losasCamino(rng, w, h, n) {
    const usada = new Set(), res = [{ x: 0, y: h - 1 }]; usada.add((h - 1) * w);
    const DIRS = [[1, 0], [0, -1], [-1, 0], [0, 1]];
    function dfs() {
      if (res.length === n + 1) return true;
      const u = res[res.length - 1];
      for (const d of rng.shuffle(DIRS)) {
        const x = u.x + d[0], y = u.y + d[1]; if (x < 0 || y < 0 || x >= w || y >= h || usada.has(y * w + x)) continue;
        // sin «pegarse» a sí mismo: así no hay atajos fáciles ni la sala se llena de losas buenas juntas
        let pega = 0; DIRS.forEach(e => { const k = (y + e[1]) * w + x + e[0]; if (x + e[0] >= 0 && y + e[1] >= 0 && x + e[0] < w && y + e[1] < h && usada.has(k)) pega++; }); if (pega > 1) continue;
        res.push({ x, y }); usada.add(y * w + x); if (dfs()) return true; res.pop(); usada.delete(y * w + x);
      }
      return false;
    }
    return dfs() ? res : null;
  }
  function planLosasEtapa(rng, k, e, tipo) {
    for (let intento = 0; intento < 60; intento++) {
      const cam = losasCamino(rng, e.w, e.h, e.n); if (!cam) continue;
      const regla = tipo === 'tabla' ? { tipo, k } : tipo === 'serie' ? { tipo, a: rng.int(2, 9), d: rng.int(3, 7) } : { tipo };
      const valores = []; for (let i = 0; i < e.n; i++) valores.push(losasValor(regla, i));
      const celdas = new Array(e.w * e.h).fill(null), camino = [];
      for (let i = 1; i < cam.length; i++) { const idx = cam[i].y * e.w + cam[i].x; celdas[idx] = valores[i - 1]; camino.push(idx); }
      const usados = new Set(valores), cand = [];
      valores.forEach(v => { [-1, 1, -2, 2, 10, -10].forEach(dv => cand.push(v + dv)); });
      if (regla.tipo === 'tabla') { for (let j = 1; j <= e.n + 2; j++) { cand.push(regla.k * (e.n + j)); cand.push((regla.k + 1) * j); cand.push((regla.k - 1) * j); } }
      if (regla.tipo === 'serie') { for (let j = 0; j < e.n; j++) { cand.push(regla.a + (regla.d + 1) * j); cand.push(regla.a + (regla.d - 1) * j); } cand.push(regla.a + regla.d * e.n); }
      if (regla.tipo === 'cuadrados') { for (let j = 1; j <= e.n + 1; j++) cand.push(j * (j + 1), j * 2, j * j + 1); }
      if (regla.tipo === 'triangulares') { for (let j = 1; j <= e.n + 1; j++) cand.push(j * j, j * (j + 1)); }
      const pool = rng.shuffle(cand.filter(v => v >= 1 && v <= 99 && !usados.has(v)));
      for (let i = 0; i < celdas.length; i++) {
        if (i === (cam[0].y * e.w + cam[0].x) || celdas[i] !== null) continue;
        let v = pool.find(q => !usados.has(q)); if (v === undefined) { v = rng.int(2, 99); while (usados.has(v)) v = rng.int(2, 99); }
        usados.add(v); celdas[i] = v;
      }
      return { w: e.w, h: e.h, n: e.n, inicio: cam[0].y * e.w + cam[0].x, camino, valores, celdas, regla, texto: losasTexto(regla) };
    }
    return null;
  }
  /** Las 3 etapas de la sala: tabla (la que toque en el nivel), serie que suma de a d y cuadrados o triangulares. */
  function planLosas(rng, tabla) {
    const k = Math.max(2, Math.min(9, tabla || 3)), tipos = ['tabla', 'serie', rng.pick(['cuadrados', 'triangulares'])];
    return { etapas: LOSAS_ETAPAS.map((e, i) => planLosasEtapa(rng, k, e, tipos[i])) };
  }
  /** Qué pasa al pisar la losa `idx` cuando ya llevas `prog` losas bien: { res: 'ok' | 'seguro' | 'mal', prog }. */
  function losasPisar(et, prog, idx) {
    if (prog < et.camino.length && idx === et.camino[prog]) return { res: 'ok', prog: prog + 1 };
    if (idx === et.inicio || et.camino.slice(0, prog).indexOf(idx) >= 0) return { res: 'seguro', prog };
    return { res: 'mal', prog };
  }
  /** Losa de la que vuelve Sakura tras un error (la última bien pisada, o el inicio). */
  const losasRefugio = (et, prog) => prog > 0 ? et.camino[prog - 1] : et.inicio;
  /** Revisa una etapa: caminos pegados, valores sin repetir y solo una losa buena a continuación. */
  function losasValida(et) {
    const w = et.w; let prev = et.inicio; const vistos = new Set();
    for (let i = 0; i < et.camino.length; i++) {
      const c = et.camino[i], dx = Math.abs((c % w) - (prev % w)), dy = Math.abs(Math.floor(c / w) - Math.floor(prev / w)); if (dx + dy !== 1) return false;
      if (et.celdas[c] !== losasValor(et.regla, i)) return false; prev = c;
    }
    et.celdas.forEach((v, i) => { if (i !== et.inicio) { if (v === null || vistos.has(v)) vistos.add(-1e9); vistos.add(v); } });
    return vistos.size === et.celdas.length - 1 && !vistos.has(-1e9) && et.celdas[et.inicio] === null;
  }

  // ====================== 8. TALLER DE SELLOS (secuencias) ======================
  // Tres pergaminos con un hueco: un patrón de símbolos (las burbujas del Nivel 8), una serie que suma siempre lo mismo y una regla más difícil
  // (se multiplica, las diferencias crecen, cuadrados o sube-y-baja). Cuatro opciones; solo una completa la secuencia.
  const SIMBOLOS = ['fuego', 'agua', 'bambu', 'shuriken', 'cerezo', 'bomba', 'arcoiris', 'farolillo'];
  function secValores(r) {   // la secuencia completa, calculada solo con la regla (las pruebas la comparan con lo que se muestra)
    const v = [];
    if (r.tipo === 'aritmetica') for (let i = 0; i < r.n; i++) v.push(r.a + r.d * i);
    else if (r.tipo === 'geometrica') for (let i = 0; i < r.n; i++) v.push(r.a * Math.pow(r.r, i));
    else if (r.tipo === 'diferencias') { let x = r.a; for (let i = 0; i < r.n; i++) { v.push(x); x += r.d + i; } }
    else if (r.tipo === 'cuadrados') for (let i = 0; i < r.n; i++) v.push((r.a + i) * (r.a + i));
    else if (r.tipo === 'alterna') { let x = r.a; for (let i = 0; i < r.n; i++) { v.push(x); x += i % 2 === 0 ? r.s : -r.b; } }
    return v;
  }
  function secExplica(r) {
    if (r.tipo === 'simbolos') return 'Los dibujos se repiten en grupos de ' + r.motivo.length + ': ' + r.motivo.join(', ') + '.';
    if (r.tipo === 'aritmetica') return 'Cada número es ' + r.d + ' más que el anterior (+' + r.d + ').';
    if (r.tipo === 'geometrica') return 'Cada número es ' + r.r + ' veces el anterior (×' + r.r + ').';
    if (r.tipo === 'diferencias') return 'Lo que se suma crece: +' + r.d + ', +' + (r.d + 1) + ', +' + (r.d + 2) + '…';
    if (r.tipo === 'cuadrados') return 'Son cuadrados seguidos: ' + r.a + '×' + r.a + ', ' + (r.a + 1) + '×' + (r.a + 1) + '…';
    return 'Sube ' + r.s + ', baja ' + r.b + ', sube ' + r.s + ', baja ' + r.b + '…';
  }
  function planSecuencias(rng) {
    // 1) patrón de símbolos, hueco al final
    const motivos = [['A', 'B'], ['A', 'A', 'B'], ['A', 'B', 'C'], ['A', 'B', 'B', 'C']], mot = rng.pick(motivos), sim = rng.shuffle(SIMBOLOS), mapa = { A: sim[0], B: sim[1], C: sim[2] };
    const motivo = mot.map(l => mapa[l]), items = []; for (let i = 0; i < motivo.length * 2; i++) items.push(motivo[i % motivo.length]);
    const resp = motivo[items.length % motivo.length];
    const opS = rng.shuffle([resp].concat(sim.filter(s => s !== resp).slice(0, 3)));
    const r1 = { tipo: 'simbolos', items: items.concat([null]), hueco: items.length, motivo, opciones: opS, correcta: opS.indexOf(resp), respuesta: resp, titulo: 'Sello 1 · ¿Qué dibujo sigue?' };
    // 2) serie aritmética con el hueco en medio
    const a = rng.int(2, 12), d = rng.int(2, 9), n = 6, v2 = secValores({ tipo: 'aritmetica', a, d, n }), h2 = rng.int(2, 4), c2 = v2[h2];
    const o2 = opcionesNum(rng, c2, [c2 - d + 1, c2 + d, c2 + 1, c2 - 1, c2 + 2, c2 + d - 1]);
    const r2 = { tipo: 'aritmetica', a, d, n, items: v2.map((x, i) => i === h2 ? null : x), hueco: h2, opciones: o2, correcta: o2.indexOf(c2), respuesta: c2, titulo: 'Sello 2 · ¿Qué número falta?' };
    // 3) regla más difícil, hueco al final
    const t3 = rng.pick(['geometrica', 'diferencias', 'cuadrados', 'alterna']); let r3;
    if (t3 === 'geometrica') r3 = { tipo: t3, a: rng.int(1, 4), r: rng.pick([2, 3]), n: 6 };
    else if (t3 === 'diferencias') r3 = { tipo: t3, a: rng.int(1, 6), d: rng.int(1, 3), n: 7 };
    else if (t3 === 'cuadrados') r3 = { tipo: t3, a: rng.int(2, 5), n: 6 };
    else { const s = rng.int(3, 7); r3 = { tipo: t3, a: rng.int(8, 16), s, b: rng.int(1, s - 1), n: 7 }; }
    const v3 = secValores(r3), c3 = v3[v3.length - 1], vis3 = v3.slice(0, -1), L = vis3.length, dl = vis3[L - 1] - vis3[L - 2];
    const o3 = opcionesNum(rng, c3, [vis3[L - 1] + dl, vis3[L - 1] + dl + 1, c3 - 1, c3 + 1, c3 + 2, vis3[L - 1] + (vis3[L - 1] - vis3[L - 3]) / 2 | 0, c3 - 2]);
    Object.assign(r3, { items: vis3.concat([null]), hueco: L, opciones: o3, correcta: o3.indexOf(c3), respuesta: c3, titulo: 'Sello 3 · Descubre la regla' });
    return [r1, r2, r3].map(r => Object.assign(r, { explica: secExplica(r) }));
  }
  /** 4 opciones distintas y positivas donde está la correcta; las demás salen de errores típicos (`cand`). */
  function opcionesNum(rng, correcta, cand) {
    const o = [correcta]; rng.shuffle(cand).forEach(v => { if (o.length < 4 && v > 0 && o.indexOf(v) < 0) o.push(v); });
    for (let k = 1; o.length < 4; k++) if (correcta + k > 0 && o.indexOf(correcta + k) < 0) o.push(correcta + k);
    return rng.shuffle(o);
  }
  const secResuelve = (r, i) => i === r.correcta;

  // ====================== 9. POZO DE LOS FRASCOS (trasvase) ======================
  // Dos frascos sin marcas. Se puede llenar uno, vaciarlo o verter de uno al otro hasta que uno se llene o el otro se vacíe.
  // Meta: dejar EXACTAMENTE `m` litros en algún frasco. Tres etapas; cada una pide más pasos que la anterior (comprobado con búsqueda en anchura).
  const TRASVASE_TIERS = [[[3, 5, 4], [5, 7, 4], [4, 9, 3], [3, 7, 2]], [[3, 7, 5], [4, 7, 5], [5, 9, 6], [4, 9, 6]], [[5, 7, 6], [3, 8, 4], [4, 9, 7], [5, 11, 8]]];
  const tvNuevo = (a, b, m) => ({ a, b, m, x: 0, y: 0, pasos: 0 });
  const tvResuelto = st => st.x === st.m || st.y === st.m;
  /** Aplica una acción: 'llenarA' 'llenarB' 'vaciarA' 'vaciarB' 'AaB' 'BaA'. Devuelve false si no cambia nada. */
  function tvAccion(st, acc) {
    const s = tvSiguiente(st, acc); if (s.x === st.x && s.y === st.y) return false; st.x = s.x; st.y = s.y; st.pasos++; return true;
  }
  function tvSiguiente(st, acc) {
    let x = st.x, y = st.y;
    if (acc === 'llenarA') x = st.a; else if (acc === 'llenarB') y = st.b; else if (acc === 'vaciarA') x = 0; else if (acc === 'vaciarB') y = 0;
    else if (acc === 'AaB') { const q = Math.min(x, st.b - y); x -= q; y += q; } else if (acc === 'BaA') { const q = Math.min(y, st.a - x); y -= q; x += q; }
    return { x, y };
  }
  const TV_ACCIONES = ['llenarA', 'llenarB', 'vaciarA', 'vaciarB', 'AaB', 'BaA'];
  /** Camino más corto desde el estado actual: { acc (primera acción), pasos } · null si ya está resuelto o no hay salida. */
  function tvCamino(st) {
    if (tvResuelto(st)) return { acc: null, pasos: 0 };
    const vistos = new Set([st.x + ',' + st.y]); let cola = [{ x: st.x, y: st.y, p: null, d: 0 }];
    while (cola.length) {
      const sig = [];
      for (const u of cola) for (const acc of TV_ACCIONES) {
        const t = tvSiguiente({ a: st.a, b: st.b, x: u.x, y: u.y }, acc), k = t.x + ',' + t.y; if (vistos.has(k)) continue; vistos.add(k);
        const nu = { x: t.x, y: t.y, p: u.p || acc, d: u.d + 1 }; if (t.x === st.m || t.y === st.m) return { acc: nu.p, pasos: nu.d }; sig.push(nu);
      }
      cola = sig;
    }
    return null;
  }
  const tvPasosMin = (a, b, m) => { const c = tvCamino(tvNuevo(a, b, m)); return c ? c.pasos : -1; };
  const tableroTrasvase = (etapa, v) => { const t = TRASVASE_TIERS[etapa]; const q = t[(v | 0) % t.length]; return { a: q[0], b: q[1], m: q[2] }; };

  // ====================== 10. CANDADO DEL SENSEI (deducción) ======================
  // Un código de cifras y varias pistas verdaderas; el generador añade pistas hasta que SOLO UN código las cumple (se comprueba probando todos).
  // 3 etapas: 3 cifras del 1 al 9 sin repetir · 3 cifras del 0 al 9 · 4 cifras del 1 al 9 sin repetir.
  const CANDADO_ETAPAS = [{ d: 3, min: 1, max: 9, distintas: true }, { d: 3, min: 0, max: 9, distintas: false }, { d: 4, min: 1, max: 9, distintas: true }];
  const ORD = ['primera', 'segunda', 'tercera', 'cuarta'];
  function candadoCumple(p, c) {
    if (p.t === 'suma') return c.reduce((a, v) => a + v, 0) === p.v;
    if (p.t === 'mayor') return c[p.i] > c[p.j];
    if (p.t === 'par') return c[p.i] % 2 === 0;
    if (p.t === 'impar') return c[p.i] % 2 === 1;
    if (p.t === 'doble') return c[p.i] === 2 * c[p.j];
    if (p.t === 'mult') return c[p.i] % p.v === 0 && c[p.i] > 0;
    if (p.t === 'prod') return c[p.i] * c[p.j] === p.v;
    if (p.t === 'dif') return c[p.i] - c[p.j] === p.v;
    if (p.t === 'menor') return c[p.i] < p.v;
    return false;
  }
  function candadoTexto(p) {
    const o = i => 'la ' + ORD[i] + ' cifra';
    if (p.t === 'suma') return 'Las cifras suman ' + p.v + '.';
    if (p.t === 'mayor') return 'La ' + ORD[p.i] + ' cifra es mayor que la ' + ORD[p.j] + '.';
    if (p.t === 'par') return 'La ' + ORD[p.i] + ' cifra es par.';
    if (p.t === 'impar') return 'La ' + ORD[p.i] + ' cifra es impar.';
    if (p.t === 'doble') return 'La ' + ORD[p.i] + ' cifra es el doble de la ' + ORD[p.j] + '.';
    if (p.t === 'mult') return 'La ' + ORD[p.i] + ' cifra es múltiplo de ' + p.v + ' (y no es cero).';
    if (p.t === 'prod') return 'Multiplica ' + o(p.i) + ' por ' + o(p.j) + ' y da ' + p.v + '.';
    if (p.t === 'dif') return 'La ' + ORD[p.i] + ' cifra es ' + p.v + ' más que la ' + ORD[p.j] + '.';
    return 'La ' + ORD[p.i] + ' cifra es menor que ' + p.v + '.';
  }
  function candadoTodos(e) {   // todos los códigos posibles de la etapa
    const res = []; const rec = (pre) => { if (pre.length === e.d) { res.push(pre.slice()); return; } for (let v = e.min; v <= e.max; v++) { if (e.distintas && pre.indexOf(v) >= 0) continue; pre.push(v); rec(pre); pre.pop(); } }; rec([]); return res;
  }
  function candadoSoluciones(plan) { return candadoTodos(plan).filter(c => plan.pistas.every(p => candadoCumple(p, c))); }
  function planCandadoEtapa(rng, e) {
    const todos = candadoTodos(e);
    for (let intento = 0; intento < 200; intento++) {
      const sec = rng.pick(todos), cand = [], S = sec.reduce((a, v) => a + v, 0);
      cand.push({ t: 'suma', v: S });
      for (let i = 0; i < e.d; i++) {
        cand.push({ t: sec[i] % 2 === 0 ? 'par' : 'impar', i });
        [2, 3, 4, 5].forEach(k => { if (sec[i] > 0 && sec[i] % k === 0) cand.push({ t: 'mult', i, v: k }); });
        if (sec[i] < 9) cand.push({ t: 'menor', i, v: sec[i] + 1 + (sec[i] < 8 ? rng.int(0, 1) : 0) });
        for (let j = 0; j < e.d; j++) {
          if (i === j) continue;
          if (sec[i] > sec[j]) cand.push({ t: 'mayor', i, j });
          if (sec[j] > 0 && sec[i] === 2 * sec[j]) cand.push({ t: 'doble', i, j });
          if (sec[i] - sec[j] > 0 && sec[i] - sec[j] <= 5) cand.push({ t: 'dif', i, j, v: sec[i] - sec[j] });
          if (i < j && sec[i] * sec[j] > 0) cand.push({ t: 'prod', i, j, v: sec[i] * sec[j] });
        }
      }
      const orden = rng.shuffle(cand), pistas = []; let rest = todos;
      for (const p of orden) {
        const nuevo = rest.filter(c => candadoCumple(p, c)); if (nuevo.length === rest.length) continue;   // una pista que no descarta nada no sirve
        pistas.push(p); rest = nuevo; if (rest.length === 1) break;
      }
      if (rest.length === 1 && pistas.length <= 6) return { d: e.d, min: e.min, max: e.max, distintas: e.distintas, codigo: sec, pistas: pistas.map(p => Object.assign({}, p, { txt: candadoTexto(p) })) };
    }
    return null;
  }
  function planCandado(rng) { return { etapas: CANDADO_ETAPAS.map(e => planCandadoEtapa(rng, e)) }; }

  // ====================== 11. SENDERO DE MÚLTIPLOS (tablas de multiplicar) ======================
  /* Un patio de losas con números. Hay que llegar al cristal pisando SOLO los múltiplos del número de la regla (la tabla). Una losa equivocada se
     rompe, queda marcada y el ninja vuelve al inicio. Cada tablero trae un camino de múltiplos garantizado y algunos callejones sin salida. */
  const SENDERO_TIERS = [{ w: 4, h: 3, min: 4 }, { w: 5, h: 4, min: 7 }, { w: 6, h: 4, min: 9 }];   // tamaño y largo mínimo (en pasos) del camino más corto
  const VEC = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  function senderoBfs(w, h, libre, ini, meta) {   // camino más corto sobre casillas libres: { pasos, dir } (dir = primer paso) o null
    const idx = (x, y) => y * w + x, dist = new Array(w * h).fill(-1), prim = new Array(w * h).fill(null); dist[idx(ini.x, ini.y)] = 0; const cola = [[ini.x, ini.y]];
    for (let i = 0; i < cola.length; i++) {
      const [x, y] = cola[i]; if (x === meta.x && y === meta.y) return { pasos: dist[idx(x, y)], dir: prim[idx(x, y)] };
      VEC.forEach(d => { const nx = x + d[0], ny = y + d[1]; if (nx < 0 || ny < 0 || nx >= w || ny >= h || dist[idx(nx, ny)] >= 0 || !libre(nx, ny)) return; dist[idx(nx, ny)] = dist[idx(x, y)] + 1; prim[idx(nx, ny)] = prim[idx(x, y)] || d; cola.push([nx, ny]); });
    }
    return null;
  }
  function planSenderoEtapa(rng, tier, m) {
    const w = tier.w, h = tier.h, n = w * h, idx = (x, y) => y * w + x;
    for (let intento = 0; intento < 600; intento++) {
      const ini = { x: 0, y: rng.int(0, h - 1) }, meta = { x: w - 1, y: rng.int(0, h - 1) }, camino = [ini], visto = new Set([idx(ini.x, ini.y)]); let gasto = 0;
      const rec = (x, y) => {   // paseo al azar que no repite casillas, de la salida al cristal
        if (x === meta.x && y === meta.y) return true; if (++gasto > 4000) return false;
        for (const d of rng.shuffle(VEC.slice())) { const nx = x + d[0], ny = y + d[1]; if (nx < 0 || ny < 0 || nx >= w || ny >= h || visto.has(idx(nx, ny))) continue; visto.add(idx(nx, ny)); camino.push({ x: nx, y: ny }); if (rec(nx, ny)) return true; camino.pop(); visto.delete(idx(nx, ny)); }
        return false;
      };
      if (!rec(ini.x, ini.y)) continue; if (camino.length - 1 < tier.min || camino.length > Math.ceil(n * .5)) continue;
      const libre = new Set(camino.map(c => idx(c.x, c.y)));
      const cand = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!libre.has(idx(x, y)) && VEC.some(d => libre.has(idx(x + d[0], y + d[1])) && x + d[0] >= 0 && x + d[0] < w)) cand.push(idx(x, y));
      rng.shuffle(cand).slice(0, 2 + (w > 4 ? 1 : 0)).forEach(k => { if (libre.size < Math.ceil(n * .65)) libre.add(k); });   // callejones sin salida: también son múltiplos, pero no llevan al cristal
      const corto = senderoBfs(w, h, (x, y) => libre.has(idx(x, y)), ini, meta); if (!corto || corto.pasos < tier.min) continue;
      // números: múltiplos de m en las casillas libres y "casi múltiplos" (m·k + algo) en las demás
      const kMax = m < 4 ? 24 : 12, mult = []; for (let k = 1; k <= 10; k++) mult.push(m * k);
      const falsos = []; for (let k = 0; k <= kMax; k++) for (let d = 1; d < m; d++) { const v = m * k + d; if (v >= 2) falsos.push(v); }
      const pm = rng.shuffle(mult.slice()), pf = rng.shuffle(falsos.slice()), nums = new Array(n); let im = 0, ifa = 0;
      for (let k = 0; k < n; k++) nums[k] = libre.has(k) ? pm[im++ % pm.length] : pf[ifa++ % pf.length];
      return { w, h, m, n: nums, ini, meta, largo: corto.pasos };
    }
    // respaldo: una calle recta de múltiplos
    const nums = []; for (let k = 0; k < n; k++) nums.push(Math.floor(k / w) === 0 ? m * ((k % w) + 1) : m * 11 + 1 + (k % (m - 1)));
    return { w, h, m, n: nums, ini: { x: 0, y: 0 }, meta: { x: w - 1, y: 0 }, largo: w - 1 };
  }
  /** Plan de un Sendero: 3 etapas, cada una con su tabla. La primera usa la tabla del nivel; las otras dos, tablas distintas y más difíciles. */
  function planSendero(rng, tabla) {
    const m0 = Math.max(2, Math.min(9, tabla || 2)), usadas = [m0], ms = [m0];
    for (let i = 1; i < SENDERO_TIERS.length; i++) { const op = []; for (let v = (i === 1 ? 2 : 4); v <= 9; v++) if (usadas.indexOf(v) < 0) op.push(v); const m = rng.pick(op); usadas.push(m); ms.push(m); }
    return { etapas: SENDERO_TIERS.map((t, i) => planSenderoEtapa(rng, t, ms[i])) };
  }
  function senderoNuevo(e) { return { w: e.w, h: e.h, m: e.m, n: e.n.slice(), x: e.ini.x, y: e.ini.y, ini: e.ini, meta: e.meta, rotas: new Set(), visto: new Set([e.ini.y * e.w + e.ini.x]), pasos: 0, errores: 0 }; }
  const senderoEsMultiplo = (st, x, y) => st.n[y * st.w + x] % st.m === 0;
  /** Un paso. { ok:false } si choca con el borde o con una losa ya rota; { ok:true, roto:true } si pisó un número que NO es múltiplo (la losa se rompe y vuelve al inicio). */
  function senderoMover(st, dx, dy) {
    const nx = st.x + dx, ny = st.y + dy; if (nx < 0 || ny < 0 || nx >= st.w || ny >= st.h) return { ok: false }; const k = ny * st.w + nx;
    if (st.rotas.has(k)) return { ok: false, rota: true };
    if (!senderoEsMultiplo(st, nx, ny)) { st.rotas.add(k); st.errores++; const de = { x: st.x, y: st.y }; st.x = st.ini.x; st.y = st.ini.y; return { ok: true, roto: true, k, x: nx, y: ny, de }; }
    st.x = nx; st.y = ny; st.pasos++; st.visto.add(k); return { ok: true, meta: nx === st.meta.x && ny === st.meta.y };
  }
  const senderoResuelto = st => st.x === st.meta.x && st.y === st.meta.y;
  /** Pista: el camino más corto de múltiplos desde donde estás: { dir, pasos } (o null si no hay). */
  function senderoCamino(st) {
    if (senderoResuelto(st)) return { dir: null, pasos: 0 };
    return senderoBfs(st.w, st.h, (x, y) => senderoEsMultiplo(st, x, y) && !st.rotas.has(y * st.w + x), { x: st.x, y: st.y }, st.meta);
  }

  // ====================== 12. JARDÍN DE LOTOS (luces apagadas con flores) ======================
  /* Una rejilla de estanques con un loto cada uno, dormido (cerrado) o florecido. Tocar un loto lo cambia a él y a sus 4 vecinos (arriba, abajo, izquierda, derecha).
     Hay que hacer florecer TODOS. Cada tablero se crea a partir del tablero resuelto con unos toques al azar, así que siempre tiene solución. */
  const LOTOS_TIERS = [{ w: 3, h: 3, t: 3 }, { w: 4, h: 4, t: 5 }, { w: 5, h: 4, t: 6 }];   // tamaño y toques con los que se desordena
  function lotosAfecta(w, h, k) {   // índices que cambian al tocar la casilla k (ella y sus vecinas)
    const x = k % w, y = Math.floor(k / w), r = [k]; if (x > 0) r.push(k - 1); if (x < w - 1) r.push(k + 1); if (y > 0) r.push(k - w); if (y < h - 1) r.push(k + w); return r;
  }
  const lotosNuevo = e => ({ w: e.w, h: e.h, on: e.ini.map(v => !!v), toques: 0 });
  function lotosTocar(st, k) { lotosAfecta(st.w, st.h, k).forEach(i => { st.on[i] = !st.on[i]; }); st.toques++; }
  const lotosResuelto = st => st.on.every(v => v);
  /** Los toques MÍNIMOS que hacen florecer todo desde este estado (lista de casillas), o null si no se puede. Álgebra sobre {0,1}: tocar dos veces = no tocar. */
  function lotosSolucion(w, h, on) {
    const n = w * h, filas = []; for (let i = 0; i < n; i++) { let f = 0; for (let j = 0; j < n; j++) if (lotosAfecta(w, h, j).indexOf(i) >= 0) f |= 1 << j; if (!on[i]) f |= 1 << n; filas.push(f); }   // bit n = "esta flor debe cambiar"
    const piv = [], libres = []; let r = 0;
    for (let c = 0; c < n; c++) {
      let p = -1; for (let i = r; i < n; i++) if ((filas[i] >> c) & 1) { p = i; break; } if (p < 0) { libres.push(c); continue; }
      const t = filas[p]; filas[p] = filas[r]; filas[r] = t; for (let i = 0; i < n; i++) if (i !== r && ((filas[i] >> c) & 1)) filas[i] ^= filas[r]; piv.push(c); r++;
    }
    for (let i = r; i < n; i++) if ((filas[i] >> n) & 1) return null;               // sin solución
    let base = 0; piv.forEach((c, i) => { if ((filas[i] >> n) & 1) base |= 1 << c; });
    const nulos = libres.map(f => { let v = 1 << f; piv.forEach((c, i) => { if ((filas[i] >> f) & 1) v |= 1 << c; }); return v; });
    let mejor = null, mejorW = 99; const pop = v => { let c = 0; while (v) { c += v & 1; v >>= 1; } return c; };
    for (let m = 0; m < (1 << nulos.length); m++) { let v = base; nulos.forEach((q, i) => { if ((m >> i) & 1) v ^= q; }); const pw = pop(v); if (pw < mejorW) { mejorW = pw; mejor = v; } }
    const sol = []; for (let k = 0; k < n; k++) if ((mejor >> k) & 1) sol.push(k); return sol;
  }
  function planLotos(rng) {
    return { etapas: LOTOS_TIERS.map(t => {
      const n = t.w * t.h;
      for (let intento = 0; intento < 200; intento++) {
        const ini = new Array(n).fill(1), st = { w: t.w, h: t.h, on: ini.map(() => true), toques: 0 };
        rng.shuffle(Array.from({ length: n }, (_, i) => i)).slice(0, t.t).forEach(k => lotosTocar(st, k));
        if (lotosResuelto(st)) continue; const sol = lotosSolucion(t.w, t.h, st.on); if (!sol || sol.length < 2) continue;
        return { w: t.w, h: t.h, ini: st.on.map(v => v ? 1 : 0), par: sol.length };
      }
      const ini = new Array(n).fill(1); lotosAfecta(t.w, t.h, 0).forEach(i => { ini[i] = 0; lotosAfecta(t.w, t.h, n - 1).forEach(j => { ini[j] = ini[j] ^ 1; }); }); return { w: t.w, h: t.h, ini, par: 2 };
    }) };
  }

  // ====================== 12. ESTRELLAS Y RANGOS ======================
  // Cada reto da de 1 a 3 estrellas según lo que costó resolverlo (errores + pistas + veces que te vieron, todo cuenta igual).
  // 3★ = limpio, sin errores ni pistas · 2★ = hasta 2 tropiezos por etapa · 1★ = lo resolviste, con más ayuda. Resolver siempre da al menos 1★.
  // El RANGO sale de las estrellas ganadas sobre el máximo posible del nivel (3 por reto): I desde 30 %, II desde 55 %, III desde 80 %.
  const RANGO_MIN = [0, .30, .55, .80];
  const retoTropiezos = r => (r.errores || 0) + (r.err || 0) + (r.vistos || 0) + (r.pistas || 0);
  function estrellasReto(r) {
    const t = retoTropiezos(r); if (t === 0) return 3;
    return t <= 2 * Math.max(1, r.etapas || 1) ? 2 : 1;
  }
  /** 0 (sin rango) · 1 (I) · 2 (II) · 3 (III) */
  function rangoEstrellas(estrellas, totalRetos) {
    const max = 3 * (totalRetos || 0); if (max <= 0) return 0; const f = estrellas / max;
    return f >= RANGO_MIN[3] ? 3 : f >= RANGO_MIN[2] ? 2 : f >= RANGO_MIN[1] ? 1 : 0;
  }
  const RANGO_NOMBRE = ['Aprendiz', 'Rango I · Genin', 'Rango II · Chunin', 'Rango III · Jonin'];

  return { CANAS, PESAS, SOKOBAN, SOKOBAN_TIERS, ESPEJOS, ESPEJOS_TIERS, RONDAS_LINTERNAS, DIR, planPuente, solucionPuente, subconjunto, pistaPuente, sumasPosibles,
    tableroSoko, tableroEspejos, variantes,
    sokoNuevo, sokoCopia, sokoMover, sokoResuelto, sokoResolver, sokoCamino, trazar, espejosResuelto, espejosSoluciones, espejosPista,
    planBalanza, balanzaSolucion, pistaBalanza, planLinternas, planSigilo, sigiloFactible,
    LOSAS_ETAPAS, planLosas, losasValor, losasTexto, losasPisar, losasRefugio, losasValida,
    SIMBOLOS, planSecuencias, secValores, secExplica, secResuelve,
    TRASVASE_TIERS, tvNuevo, tvAccion, tvResuelto, tvCamino, tvPasosMin, tableroTrasvase, TV_ACCIONES,
    CANDADO_ETAPAS, planCandado, candadoCumple, candadoSoluciones, candadoTexto,
    estrellasReto, rangoEstrellas, retoTropiezos, RANGO_MIN, RANGO_NOMBRE,
    SENDERO_TIERS, planSendero, senderoNuevo, senderoMover, senderoResuelto, senderoCamino, senderoEsMultiplo,
    LOTOS_TIERS, planLotos, lotosNuevo, lotosTocar, lotosResuelto, lotosSolucion, lotosAfecta };
});
