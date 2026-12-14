/* Mundo 12 · Defensa de la Aldea — LÓGICA PURA (preguntas, oleadas, defensores, combate, estrellas). Sin DOM: se prueba en Node.
   Cada respuesta correcta da Chi; el Chi se gasta en colocar defensores en 5 carriles. nivel12.html solo dibuja y pasa los toques. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else /** @type {any} */ (root).Nivel12Logica = factory();
})(typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const COLS = 9, FILAS = 5, VIDAS = 3, CHI_ACIERTO = 2;

  /** Defensores: Sakura (lanza kunai), Antarez (guardián de katana), Humo de pétalos y Raiden (poderes). `inst` = efecto inmediato, no ocupa casilla. */
  const DEF = {
    arquero: { nombre: 'Sakura', costo: 1, hp: 3, cd: 1.3, dano: 1, info: 'Lanza kunai por su carril' },
    antarez: { nombre: 'Antarez', costo: 2, hp: 10, cd: 1, dano: 1, info: 'Bloquea y corta con su katana' },
    humo:    { nombre: 'Humo de pétalos', costo: 2, inst: true, seg: 6, info: 'Ralentiza todo el carril' },
    trueno:  { nombre: 'Raiden', costo: 3, inst: true, dano: 4, info: 'Golpea todo el carril' }
  };
  /** Enemigos: vida, velocidad (casillas/s), daño por segundo a lo que bloquea. */
  const ENE = {
    oni:     { hp: 3,  v: 0.22, dps: 1 },
    veloz:   { hp: 2,  v: 0.38, dps: 1 },
    gigante: { hp: 9,  v: 0.14, dps: 2 },
    jefe:    { hp: 40, v: 0.10, dps: 3 }
  };

  /** 8 subniveles: tablas, tipos de pregunta, enemigos totales, pausa entre apariciones (s), mezcla de enemigos. */
  const NIVELES = [
    { id: 1, nombre: 'Puerta del Pueblo',    tablas: [2, 3, 5],             tipos: ['mult'],                  n: 14, gap: 10,   mezcla: ['oni'],                          chi0: 4 },
    { id: 2, nombre: 'Camino de Arroz',      tablas: [4, 6],                tipos: ['mult'],                  n: 16, gap: 9.5, mezcla: ['oni', 'oni', 'veloz'],          chi0: 3 },
    { id: 3, nombre: 'Puente de Bambú',      tablas: [7, 8, 9],             tipos: ['mult'],                  n: 18, gap: 9,   mezcla: ['oni', 'veloz'],                 chi0: 3 },
    { id: 4, nombre: 'Aldea de Farolillos',  tablas: [2, 3, 4, 5],          tipos: ['falta'],                 n: 20, gap: 8.5, mezcla: ['oni', 'veloz', 'gigante'],      chi0: 3 },
    { id: 5, nombre: 'Bosque de Niebla',     tablas: [6, 7, 8, 9],          tipos: ['falta'],                 n: 22, gap: 8,   mezcla: ['oni', 'veloz', 'gigante'],      chi0: 3 },
    { id: 6, nombre: 'Cascada Sagrada',      tablas: [2, 3, 4, 5, 6, 7, 8, 9], tipos: ['div'],                n: 24, gap: 7.5, mezcla: ['oni', 'veloz', 'gigante'],      chi0: 3 },
    { id: 7, nombre: 'Templo en Ruinas',     tablas: [2, 3, 4, 5, 6, 7, 8, 9], tipos: ['mult', 'falta', 'div'], n: 26, gap: 7, mezcla: ['oni', 'veloz', 'gigante', 'veloz'], chi0: 3 },
    { id: 8, nombre: 'Castillo Oni',         tablas: [2, 3, 4, 5, 6, 7, 8, 9], tipos: ['mult', 'falta', 'div'], n: 28, gap: 7,   mezcla: ['oni', 'veloz', 'gigante'],      chi0: 3, jefe: true }
  ];

  function azar(S) {
    S.sem = (S.sem + 0x6D2B79F5) | 0;
    let t = Math.imul(S.sem ^ (S.sem >>> 15), 1 | S.sem);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const entero = (S, n) => Math.floor(azar(S) * n);
  function barajar(S, a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = entero(S, i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  /** Pregunta con 3 opciones. tipo: 'mult' a×b=?, 'falta' a×?=p, 'div' p÷a=?. Los distractores se parecen a la respuesta. */
  function pregunta(tablas, tipos, semilla) {
    const S = { sem: semilla | 0 };
    const a = tablas[entero(S, tablas.length)], b = 2 + entero(S, 8), p = a * b;
    const tipo = tipos[entero(S, tipos.length)];
    const ans = tipo === 'mult' ? p : b;
    const texto = tipo === 'mult' ? a + ' × ' + b + ' = ?' : tipo === 'falta' ? a + ' × ? = ' + p : p + ' ÷ ' + a + ' = ?';
    const cand = tipo === 'mult' ? [a * (b + 1), a * (b - 1), (a + 1) * b, (a - 1) * b, p + 10, p - 10] : [b + 1, b - 1, b + 2, b - 2, a, b + 10];
    const malas = [];
    barajar(S, cand).forEach(v => { if (v > 0 && v !== ans && malas.indexOf(v) < 0 && malas.length < 2) malas.push(v); });
    for (let k = 1; malas.length < 2; k++) { const v = ans + k * 3; if (malas.indexOf(v) < 0) malas.push(v); }
    const opts = barajar(S, [ans, malas[0], malas[1]]);
    return { tipo, a, b, ans, texto, opts, correcta: opts.indexOf(ans) };
  }

  function crearPartida(idx, semilla) {
    const nivel = NIVELES[idx], S = { sem: (semilla == null ? 20260 : semilla) + idx * 977 };
    const cola = [];
    for (let i = 0; i < nivel.n; i++) {
      const t = 6 + i * nivel.gap, ola = (i + 1) % 5 === 0 ? 3 : 1;   // cada 5.ª aparición llega una ola de 3 por carriles distintos
      const filas = barajar(S, [0, 1, 2, 3, 4]);
      for (let k = 0; k < ola; k++) cola.push({ t: t + k * 0.6, fila: filas[k], tipo: nivel.mezcla[entero(S, nivel.mezcla.length)] });
    }
    if (nivel.jefe) cola.push({ t: 6 + nivel.n * nivel.gap + 4, fila: 2, tipo: 'jefe' });
    const P = { idx, nivel, S, t: 0, vidas: VIDAS, chi: nivel.chi0, racha: 0, puntos: 0, aciertos: 0, errores: 0, matados: 0,
      cola, total: cola.length, enemigos: [], defensores: [], lentos: [0, 0, 0, 0, 0], uid: 1, estado: 'jugando', q: null };
    P.q = pregunta(nivel.tablas, nivel.tipos, P.S.sem + 1);
    return P;
  }

  /** Responde la pregunta activa. Acierto: +Chi y pregunta nueva. Error: esa opción se tacha y se puede reintentar, sin castigo de tiempo. */
  function responder(P, opcion) {
    if (P.estado !== 'jugando') return { ok: false };
    if (P.q.opts[opcion] === P.q.ans) {
      const bono = P.racha >= 2 ? 1 : 0;
      P.racha++; P.aciertos++; P.chi += CHI_ACIERTO + bono; P.puntos += 300;
      P.q = pregunta(P.nivel.tablas, P.nivel.tipos, P.S.sem + 100 + P.aciertos * 31 + P.errores * 7);
      return { ok: true, chi: CHI_ACIERTO + bono, bono };
    }
    P.racha = 0; P.errores++;
    return { ok: false, opcion };
  }

  /** Coloca un defensor. Los `inst` (humo, trueno) actúan en el carril al instante. */
  function colocar(P, tipo, fila, col) {
    const d = DEF[tipo];
    if (P.estado !== 'jugando' || !d || fila < 0 || fila >= FILAS) return { ok: false, motivo: 'fuera' };
    if (P.chi < d.costo) return { ok: false, motivo: 'chi' };
    if (d.inst) {
      P.chi -= d.costo;
      if (tipo === 'humo') P.lentos[fila] = d.seg;
      else P.enemigos.forEach(e => { if (e.fila === fila) { e.hp -= d.dano; e.hit = 0.25; } });
      limpiar(P);
      return { ok: true, inst: true };
    }
    if (col < 0 || col > COLS - 3) return { ok: false, motivo: 'fuera' };
    if (P.defensores.some(x => x.fila === fila && x.col === col)) return { ok: false, motivo: 'ocupada' };
    P.chi -= d.costo;
    P.defensores.push({ id: P.uid++, tipo, fila, col, hp: d.hp, cd: d.cd ? d.cd * 0.5 : 0 });
    return { ok: true };
  }

  function limpiar(P, ev) {
    P.enemigos = P.enemigos.filter(e => { if (e.hp > 0) return true; P.matados++; P.puntos += 100; if (ev) ev.push({ t: 'kill', fila: e.fila, x: e.x, tipo: e.tipo }); return false; });
  }

  /** Avanza dt segundos. Devuelve eventos para dibujar: flecha, kill, fuga, golpe. */
  function tick(P, dt) {
    const ev = [];
    if (P.estado !== 'jugando') return ev;
    dt = Math.min(dt, 0.1); P.t += dt;
    while (P.cola.length && P.t >= P.cola[0].t) { const c = P.cola.shift(), s = ENE[c.tipo]; const hp = Math.round(s.hp * (c.tipo === 'jefe' ? 1 : 1 + 0.18 * P.idx)); P.enemigos.push({ id: P.uid++, tipo: c.tipo, fila: c.fila, x: COLS - 0.2, hp, hpMax: hp }); ev.push({ t: 'sale', tipo: c.tipo, fila: c.fila }); }
    for (let f = 0; f < FILAS; f++) if (P.lentos[f] > 0) P.lentos[f] = Math.max(0, P.lentos[f] - dt);
    P.enemigos.forEach(e => {
      const s = ENE[e.tipo];
      e.atk = Math.max(0, (e.atk || 0) - dt); e.hit = Math.max(0, (e.hit || 0) - dt);   // temporizadores de pose (atacando / golpeado)
      const b = P.defensores.find(d => d.fila === e.fila && e.x <= d.col + 1.0 && e.x > d.col + 0.2);
      if (b) { b.hp -= s.dps * dt; e.atk = 0.25; ev.push({ t: 'golpe', fila: e.fila, x: e.x }); }
      else e.x -= s.v * dt * (P.lentos[e.fila] > 0 ? 0.5 : 1);
      if (e.x <= 0) { e.hp = 0; e.fuga = true; }
    });
    P.defensores = P.defensores.filter(d => d.hp > 0);
    P.defensores.forEach(d => {
      if (d.tipo !== 'arquero') return;
      d.cd -= dt;
      if (d.cd > 0) return;
      /** @type {any} */ let blanco = null;
      P.enemigos.forEach(e => { if (e.fila === d.fila && e.hp > 0 && e.x > d.col + 0.5 && (!blanco || e.x < blanco.x)) blanco = e; });
      if (blanco) { blanco.hp -= DEF.arquero.dano; blanco.hit = 0.25; d.cd = DEF.arquero.cd; ev.push({ t: 'flecha', id: d.id, fila: d.fila, x0: d.col + 1, x1: blanco.x }); }
    });
    P.defensores.forEach(d => {   // Antarez: corta al enemigo que bloquea
      if (d.tipo !== 'antarez') return;
      d.cd -= dt;
      if (d.cd > 0) return;
      const b = P.enemigos.find(e => e.fila === d.fila && e.hp > 0 && e.x <= d.col + 1.0 && e.x > d.col + 0.2);
      if (b) { b.hp -= DEF.antarez.dano; b.hit = 0.25; d.cd = DEF.antarez.cd; ev.push({ t: 'tajo', id: d.id, fila: d.fila, x: b.x }); }
    });
    P.enemigos.forEach(e => { if (e.fuga && e.hp <= 0) { P.vidas--; ev.push({ t: 'fuga', fila: e.fila }); } });
    P.enemigos = P.enemigos.filter(e => !(e.fuga && e.hp <= 0));
    limpiar(P, ev);
    if (P.vidas <= 0) P.estado = 'perdido';
    else if (!P.cola.length && !P.enemigos.length) { P.estado = 'ganado'; P.puntos += P.vidas * 500; }
    return ev;
  }

  /** 3 estrellas: sin perder vidas y con pocos errores; 2: máximo una vida perdida; 1: ganar. */
  function estrellas(P) {
    if (P.estado !== 'ganado') return 0;
    return P.vidas === VIDAS && P.errores <= 3 ? 3 : P.vidas >= VIDAS - 1 ? 2 : 1;
  }

  return { COLS, FILAS, VIDAS, DEF, ENE, NIVELES, pregunta, crearPartida, responder, colocar, tick, estrellas };
});
