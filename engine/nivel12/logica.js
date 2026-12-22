/* Mundo 12 · Defensa de la Aldea — LÓGICA PURA (preguntas, oleadas, defensas, combate, valores y estrellas). Sin DOM: se prueba en Node.
   Cada respuesta correcta da Chi; el Chi se gasta en colocar defensas en 5 carriles. nivel12.html solo dibuja y pasa los toques.

   SISTEMA DE VALORES: cada defensa tiene un NIVEL (1 Común … 5 Mítica). A más nivel: más daño, más Chi, más espera para volver a colocarla
   (recarga) y más estrellas necesarias para desbloquearla. La más débil (Sumire, nivel 1) es la más fácil de tener; las más fuertes
   se consiguen avanzando en el mundo. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else /** @type {any} */ (root).Nivel12Logica = factory();
})(typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const COLS = 9, FILAS = 5, VIDAS = 3, CHI_ACIERTO = 2, RACHA_MAX = 5, CHI_ESTALLIDO = 3, COSTO_REPARAR = 1;
  const CAMINO = 2.4;   // columnas de camino fuera del tablero: solo visual (el enemigo entra corriendo por ahí; la lógica no cambia)

  /** Niveles de valor. `estrellas` = estrellas del mundo (máx. 24) para desbloquear las defensas de ese nivel. */
  const TIERS = [
    { n: 1, nombre: 'Común',      estrellas: 0,  color: '#8bc34a' },
    { n: 2, nombre: 'Rara',       estrellas: 3,  color: '#4aa3ff' },
    { n: 3, nombre: 'Épica',      estrellas: 8,  color: '#b266ff' },
    { n: 4, nombre: 'Legendaria', estrellas: 14, color: '#ff9a3c' },
    { n: 5, nombre: 'Mítica',     estrellas: 20, color: '#ffd24a' }
  ];

  /** Catálogo de defensas. tipo: disparo (a distancia) · melee (bloquea y corta) · muro · trampa (daña a quien pisa la casilla) · apoyo (da Chi o cura)
      · carril (golpea todo su carril) · inst (poder inmediato). costo = Chi; rec = segundos de espera para volver a colocarla. */
  const DEF = {
    // ---- nivel 1 · Común
    arquero:       { tier: 1, cat: 'defensa', tipo: 'disparo', nombre: 'Sumire',           costo: 1,  rec: 1.5, hp: 3,  dano: 1,   cd: 1.3,           info: 'Lanza kunai por su carril' },
    estacas:       { tier: 1, cat: 'trampa',  tipo: 'trampa',  nombre: 'Estacas de bambú', costo: 1,  rec: 2,   hp: 1,  dano: 1.5, cd: 1,   usos: 3,    info: 'Hiere a quien pisa la casilla' },
    troncos:       { tier: 1, cat: 'defensa', tipo: 'muro',    nombre: 'Barricada',        costo: 1,  rec: 2,   hp: 8,                                   info: 'Frena a los Oni' },
    humo:          { tier: 1, cat: 'poder',   tipo: 'inst',    nombre: 'Humo de pétalos',  costo: 2,  rec: 6,   seg: 6,                                 info: 'Ralentiza todo el carril' },
    // ---- nivel 2 · Rara
    antarez:       { tier: 2, cat: 'defensa', tipo: 'melee',   nombre: 'Antarez',          costo: 3,  rec: 4,   hp: 10, dano: 2,   cd: 1.1,           info: 'Bloquea y corta con su katana' },
    piedra:        { tier: 2, cat: 'defensa', tipo: 'muro',    nombre: 'Muro de piedra',   costo: 2,  rec: 4,   hp: 20,                                  info: 'Muro resistente' },
    pinchos:       { tier: 2, cat: 'trampa',  tipo: 'trampa',  nombre: 'Pinchos',          costo: 2,  rec: 4,   hp: 1,  dano: 3,   cd: 1,   usos: 4,    info: 'Trampa de daño medio' },
    torre_arquera: { tier: 2, cat: 'defensa', tipo: 'disparo', nombre: 'Torre arquera',    costo: 3,  rec: 5,   hp: 6,  dano: 1.5, cd: 1,             info: 'Flechas por su carril' },
    kunoichi:      { tier: 2, cat: 'defensa', tipo: 'melee',   nombre: 'Kunoichi roja',    costo: 3,  rec: 5,   hp: 6,  dano: 1,   cd: 0.5,           info: 'Katana muy rápida' },
    trueno:        { tier: 2, cat: 'poder',   tipo: 'inst',    nombre: 'Raiden',           costo: 4,  rec: 10,  dano: 4,                                   info: 'Rayo que golpea todo el carril' },
    // ---- nivel 3 · Épica
    canon:         { tier: 3, cat: 'defensa', tipo: 'disparo', nombre: 'Cañón',            costo: 5,  rec: 8,   hp: 8,  dano: 3,   cd: 2.4, splash: 1.2, info: 'Bala con daño en área' },
    takeo:         { tier: 3, cat: 'defensa', tipo: 'disparo', nombre: 'Arquero verde',    costo: 5,  rec: 8,   hp: 4,  dano: 2,   cd: 0.8,           info: 'Disparo rápido y fuerte' },
    ninja_azul:    { tier: 3, cat: 'defensa', tipo: 'melee',   nombre: 'Ninja azul',       costo: 5,  rec: 8,   hp: 8,  dano: 2,   cd: 0.6,           info: 'Doble daga veloz' },
    escudo:        { tier: 3, cat: 'defensa', tipo: 'muro',    nombre: 'Escudo de cristal', costo: 4, rec: 8,   hp: 35,                                  info: 'Muro enorme' },
    cristal:       { tier: 3, cat: 'defensa', tipo: 'apoyo',   nombre: 'Altar de Chi',     costo: 4,  rec: 8,   hp: 4,  chi: 1,    cada: 5,           info: 'Da +1 Chi cada 5 s' },
    barril:        { tier: 3, cat: 'trampa',  tipo: 'trampa',  nombre: 'Barril de púas',   costo: 4,  rec: 8,   hp: 1,  dano: 7,   cd: 1.5, usos: 2,    info: 'Golpe fuerte, 2 usos' },
    fuego:         { tier: 3, cat: 'poder',   tipo: 'inst',    nombre: 'Brasero',          costo: 5,  rec: 12,  seg: 8,                                   info: 'Quema el carril 8 s' },
    // ---- nivel 4 · Legendaria
    cohetes:       { tier: 4, cat: 'defensa', tipo: 'disparo', nombre: 'Lanzacohetes',     costo: 8,  rec: 12,  hp: 8,  dano: 5,   cd: 3.2, splash: 1.8, info: 'Cohete con gran área' },
    torre_rayo:    { tier: 4, cat: 'defensa', tipo: 'disparo', nombre: 'Torre de rayo',    costo: 8,  rec: 12,  hp: 8,  dano: 3,   cd: 1.5, perfora: 3,  info: 'El rayo atraviesa 3 enemigos' },
    maestro:       { tier: 4, cat: 'defensa', tipo: 'carril',  nombre: 'Maestro',          costo: 7,  rec: 12,  hp: 5,  dano: 2,   cd: 3,             info: 'Daña a todo el carril' },
    ninja_fuego:   { tier: 4, cat: 'defensa', tipo: 'melee',   nombre: 'Ninja de fuego',   costo: 8,  rec: 12,  hp: 12, dano: 4,   cd: 0.9,           info: 'Katana de llamas' },
    sierra:        { tier: 4, cat: 'trampa',  tipo: 'trampa',  nombre: 'Sierra',           costo: 6,  rec: 10,  hp: 1,  dano: 2,   cd: 0.5, usos: 10,   info: 'Corta muchas veces' },
    hielo:         { tier: 4, cat: 'poder',   tipo: 'inst',    nombre: 'Hielo',            costo: 7,  rec: 16,  seg: 5,                                   info: 'Congela el carril 5 s' },
    // ---- nuevas (arte de las hojas 9-13)
    espantapajaros:{ tier: 2, cat: 'defensa', tipo: 'muro',    nombre: 'Espantapájaros',   costo: 2,  rec: 4,   hp: 12,                                  info: 'Señuelo barato que frena a los Oni' },
    red_cuerdas:   { tier: 2, cat: 'trampa',  tipo: 'trampa',  nombre: 'Red de cuerdas',   costo: 2,  rec: 5,   hp: 1,  dano: 0.5, cd: 1,   usos: 2,  atonta: 3, info: 'Inmoviliza 3 s a quien la pisa' },
    paraguas:      { tier: 3, cat: 'defensa', tipo: 'muro',    nombre: 'Paraguas wagasa',  costo: 4,  rec: 8,   hp: 28, antiaereo: true,            info: 'Frena también a los fantasmas voladores' },
    taiko:         { tier: 3, cat: 'defensa', tipo: 'apoyo',   nombre: 'Taiko aliado',     costo: 4,  rec: 8,   hp: 5,  acelera: 1.35, radio: 2, cada: 99, info: 'Acelera a las defensas cercanas' },
    campana:       { tier: 3, cat: 'poder',   tipo: 'inst',    nombre: 'Campana del templo', costo: 5, rec: 12, seg: 4,                                 info: 'Aturde a todo el carril 4 s' },
    espejo:        { tier: 3, cat: 'poder',   tipo: 'inst',    nombre: 'Espejo revelador', costo: 3,  rec: 10,  seg: 10,                                 info: 'Disipa la niebla del carril 10 s' },
    komainu:       { tier: 4, cat: 'defensa', tipo: 'muro',    nombre: 'Guardián Komainu', costo: 6,  rec: 12,  hp: 40, refleja: 1.5,                 info: 'Muro que devuelve daño a quien lo ataca' },
    rueda:         { tier: 4, cat: 'poder',   tipo: 'inst',    nombre: 'Rueda de agua',    costo: 6,  rec: 14,  dano: 1, empuja: 2.5,                  info: 'Empuja a los enemigos del carril hacia atrás' },
    // ---- nivel 5 · Mítica
    samurai:       { tier: 5, cat: 'defensa', tipo: 'disparo', nombre: 'Torre samurái',    costo: 12, rec: 20,  hp: 16, dano: 6,   cd: 0.9, perfora: 2,  info: 'La más poderosa' },
    kitsune:       { tier: 5, cat: 'defensa', tipo: 'apoyo',   nombre: 'Kitsune',          costo: 10, rec: 20,  hp: 10, cura: 2,   cada: 3, radio: 2,   info: 'Cura a los defensores cercanos' },
    mazo:          { tier: 5, cat: 'trampa',  tipo: 'trampa',  nombre: 'Mazo colgante',    costo: 9,  rec: 18,  hp: 1,  dano: 14,  cd: 2,   usos: 4,    info: 'Golpe devastador' },
    tormenta:      { tier: 5, cat: 'poder',   tipo: 'inst',    nombre: 'Tormenta',         costo: 14, rec: 30,  dano: 8,                                   info: 'Rayos en los 5 carriles' }
  };
  Object.keys(DEF).forEach(k => { DEF[k].estrellas = TIERS[DEF[k].tier - 1].estrellas; });

  /** Enemigos: vida, velocidad (casillas/s), daño por segundo a lo que bloquea. `vuela` = no lo frenan los muros ni lo hieren las trampas. */
  const ENE = {
    oni:      { hp: 3,  v: 0.22, dps: 1 },
    veloz:    { hp: 2,  v: 0.38, dps: 1 },
    sombra:   { hp: 3,  v: 0.44, dps: 1 },
    arana:    { hp: 3,  v: 0.50, dps: 1 },
    ogro:     { hp: 6,  v: 0.20, dps: 1.5 },
    kitsune:  { hp: 6,  v: 0.24, dps: 1 },
    fantasma: { hp: 4,  v: 0.26, dps: 1, vuela: true },
    gigante:  { hp: 9,  v: 0.14, dps: 2 },
    golem:    { hp: 16, v: 0.10, dps: 2.5 },
    sello:    { hp: 5,  v: 0.20, dps: 1,   sello: true },    // Oni portasello: inmune hasta que se responde bien una operación
    tambor:   { hp: 5,  v: 0.20, dps: 1.2, tambor: true },   // Oni tambor: acelera a los Oni cercanos de su carril
    tanuki:   { hp: 8,  v: 0.22, dps: 1,   niebla: true },   // Tanuki de niebla: la niebla enlentece los disparos de su carril
    kappa:    { hp: 7,  v: 0.26, dps: 1.2 },
    jefe:     { hp: 40, v: 0.10, dps: 3 }
  };

  /** 8 subniveles: tablas, tipos de pregunta, enemigos totales, pausa entre apariciones (s), mezcla de enemigos. */
  const NIVELES = [
    { id: 1, nombre: 'Puerta del Pueblo',    tablas: [2, 3, 5],             tipos: ['mult'],                  n: 12, gap: 11,  mezcla: ['oni'],                                               chi0: 5 },
    { id: 2, nombre: 'Camino de Arroz',      tablas: [4, 6],                tipos: ['mult'],                  n: 14, gap: 10,  mezcla: ['oni', 'oni', 'veloz'],                               chi0: 4,
      lodo: [{ fila: 1, col: 4 }, { fila: 3, col: 5 }, { fila: 2, col: 7 }] },
    { id: 3, nombre: 'Puente de Bambú',      tablas: [7, 8, 9],             tipos: ['mult'],                  n: 18, gap: 9,   mezcla: ['oni', 'veloz', 'sombra'],                            chi0: 3,
      rotos: [{ fila: 0, col: 3 }, { fila: 2, col: 4 }, { fila: 4, col: 3 }] },
    { id: 4, nombre: 'Aldea de Farolillos',  tablas: [2, 3, 4, 5],          tipos: ['falta'],                 n: 20, gap: 8.5, mezcla: ['oni', 'veloz', 'ogro', 'gigante', 'tambor'],            chi0: 3 },
    { id: 5, nombre: 'Bosque de Niebla',     tablas: [6, 7, 8, 9],          tipos: ['falta'],                 n: 22, gap: 8,   mezcla: ['oni', 'sombra', 'arana', 'ogro', 'golem', 'tanuki'],   chi0: 3 },
    { id: 6, nombre: 'Cascada Sagrada',      tablas: [2, 3, 4, 5, 6, 7, 8, 9], tipos: ['div'],                n: 24, gap: 7.5, mezcla: ['oni', 'veloz', 'fantasma', 'ogro', 'golem', 'kappa'],   chi0: 3 },
    { id: 7, nombre: 'Templo en Ruinas',     tablas: [2, 3, 4, 5, 6, 7, 8, 9], tipos: ['mult', 'falta', 'div'], n: 26, gap: 7,   mezcla: ['sombra', 'fantasma', 'ogro', 'golem', 'kitsune', 'sello'], chi0: 3 },
    { id: 8, nombre: 'Castillo Oni',         tablas: [2, 3, 4, 5, 6, 7, 8, 9], tipos: ['mult', 'falta', 'div'], n: 28, gap: 7,   mezcla: ['ogro', 'sombra', 'fantasma', 'golem', 'golem', 'gigante', 'gigante', 'arana', 'kitsune', 'sello', 'tambor'], hpx: 1.7, chi0: 3, jefe: true }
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
      cola, total: cola.length, enemigos: [], defensores: [], lentos: [0, 0, 0, 0, 0], fuego: [0, 0, 0, 0, 0], hielo: [0, 0, 0, 0, 0], recarga: {}, golpes: [],
      uid: 1, estado: 'jugando', q: null,
      pistas: 1, sellosRotos: 0, niebla: [0, 0, 0, 0, 0], claro: [0, 0, 0, 0, 0], rotos: (nivel.rotos || []).map(r => ({ fila: r.fila, col: r.col })) };
    P.q = pregunta(nivel.tablas, nivel.tipos, P.S.sem + 1);
    return P;
  }

  /** Responde la pregunta activa. Acierto: +Chi y pregunta nueva. Error: esa opción se tacha y se puede reintentar, sin castigo de tiempo. */
  function responder(P, opcion) {
    if (P.estado !== 'jugando') return { ok: false };
    if (P.q.opts[opcion] === P.q.ans) {
      const bono = P.racha >= 2 ? 1 : 0;
      P.racha++; P.aciertos++; P.chi += CHI_ACIERTO + bono; P.puntos += 300;
      const estallido = P.racha % RACHA_MAX === 0;   // 5 aciertos seguidos: Estallido de Chi (+3 Chi) y una pista nueva
      if (estallido) { P.chi += CHI_ESTALLIDO; P.pistas = Math.min(2, P.pistas + 1); }
      let selloRoto = null;                           // cada acierto rompe el sello del Oni portasello que va más adelantado
      const sel = P.enemigos.filter(e => e.sello && e.hp > 0).sort((a, b) => a.x - b.x)[0];
      if (sel) { sel.sello = false; P.sellosRotos++; selloRoto = { fila: sel.fila, x: sel.x }; }
      P.q = pregunta(P.nivel.tablas, P.nivel.tipos, P.S.sem + 100 + P.aciertos * 31 + P.errores * 7);
      return { ok: true, chi: CHI_ACIERTO + bono + (estallido ? CHI_ESTALLIDO : 0), bono, estallido, selloRoto };
    }
    P.racha = 0; P.errores++;
    P.q.tachadas = P.q.tachadas || []; if (P.q.tachadas.indexOf(opcion) < 0) P.q.tachadas.push(opcion);   // la opción ya probada no cuenta como pista
    return { ok: false, opcion };
  }

  /** Pista (omamori): tacha una opción incorrecta de la pregunta activa. Una por subnivel, y otra más con cada Estallido de Chi (máx. 2). */
  function pista(P) {
    if (P.estado !== 'jugando' || P.pistas <= 0) return { ok: false };
    P.q.tachadas = P.q.tachadas || [];
    const k = P.q.opts.findIndex((v, i) => v !== P.q.ans && P.q.tachadas.indexOf(i) < 0);
    if (k < 0) return { ok: false };
    P.q.tachadas.push(k); P.pistas--;
    return { ok: true, opcion: k };
  }

  const celdaEn = (lista, fila, col) => (lista || []).some(r => r.fila === fila && r.col === col);
  /** Repara un tablón roto (Puente de Bambú) pagando 1 Chi. */
  function reparar(P, fila, col) {
    const i = (P.rotos || []).findIndex(r => r.fila === fila && r.col === col);
    if (P.estado !== 'jugando' || i < 0) return { ok: false, motivo: 'vacia' };
    if (P.chi < COSTO_REPARAR) return { ok: false, motivo: 'chi' };
    P.chi -= COSTO_REPARAR; P.rotos.splice(i, 1);
    return { ok: true };
  }
  /** Por qué NO se puede poner la defensa en esa casilla (null = se puede). Sin gastar nada. */
  function motivoCasilla(P, tipo, fila, col) {
    const d = DEF[tipo];
    if (!d || d.tipo === 'inst') return null;
    if (fila < 0 || fila >= FILAS || col < 0 || col > COLS - 3) return 'fuera';
    if (P.defensores.some(x => x.fila === fila && x.col === col)) return 'ocupada';
    if (celdaEn(P.rotos, fila, col)) return 'rota';
    if (d.tipo === 'trampa' && celdaEn(P.nivel.lodo, fila, col)) return 'lodo';
    return null;
  }

  /** ¿Está desbloqueada la defensa con estas estrellas del mundo? */
  function disponible(id, estrellasMundo) { return !!DEF[id] && estrellasMundo >= DEF[id].estrellas; }
  /** Segundos que faltan para poder volver a colocar la defensa. */
  function esperaRestante(P, id) { return Math.max(0, (P.recarga[id] || 0) - P.t); }
  /** Daño por segundo equivalente (para comparar defensas): perfora y área cuentan más; «carril» golpea a ~3 enemigos. */
  function dps(id) {
    const d = DEF[id]; if (!d || !d.dano || !d.cd) return 0;
    return d.dano / d.cd * (d.perfora || 1) * (d.splash ? 1.6 : 1) * (d.tipo === 'carril' ? 3 : 1);
  }

  let PACT = null;   // partida activa: herir() anota cada golpe en P.golpes para que la pantalla muestre el número de daño
  function herir(e, dano) { if (e.sello) return; e.hp -= dano; e.hit = 0.25; if (PACT && PACT.golpes && PACT.golpes.length < 200) PACT.golpes.push({ fila: e.fila, x: e.x, n: dano, tipo: e.tipo }); }

  /** Coloca una defensa o lanza un poder. Los `inst` actúan en el carril al instante y no ocupan casilla. */
  function colocar(P, tipo, fila, col) {
    PACT = P;
    const d = DEF[tipo];
    if (P.estado !== 'jugando' || !d || fila < 0 || fila >= FILAS) return { ok: false, motivo: 'fuera' };
    if (esperaRestante(P, tipo) > 0) return { ok: false, motivo: 'recarga' };
    if (P.chi < d.costo) return { ok: false, motivo: 'chi' };
    if (d.tipo === 'inst') {
      P.chi -= d.costo; P.recarga[tipo] = P.t + d.rec;
      if (tipo === 'humo') P.lentos[fila] = d.seg;
      else if (tipo === 'fuego') P.fuego[fila] = d.seg;
      else if (tipo === 'hielo') P.hielo[fila] = d.seg;
      else if (tipo === 'tormenta') P.enemigos.forEach(e => herir(e, d.dano));
      else if (tipo === 'campana') P.enemigos.forEach(e => { if (e.fila === fila) e.atonto = d.seg; });
      else if (tipo === 'rueda') P.enemigos.forEach(e => { if (e.fila === fila) { herir(e, d.dano); e.x = Math.min(COLS - 0.2, e.x + d.empuja); } });
      else if (tipo === 'espejo') { P.claro[fila] = d.seg; P.niebla[fila] = 0; }
      else P.enemigos.forEach(e => { if (e.fila === fila) herir(e, d.dano); });
      limpiar(P);
      return { ok: true, inst: true };
    }
    const mc = motivoCasilla(P, tipo, fila, col);
    if (mc) return { ok: false, motivo: mc };
    P.chi -= d.costo; P.recarga[tipo] = P.t + d.rec;
    P.defensores.push({ id: P.uid++, tipo, fila, col, hp: d.hp, hpMax: d.hp, usos: d.usos || 0,
      cd: d.tipo === 'apoyo' ? d.cada : d.tipo === 'trampa' ? 0 : d.cd ? d.cd * 0.5 : 0 });
    return { ok: true };
  }

  /** Pala: quita una defensa del tablero y devuelve la mitad de su costo, proporcional a lo que le queda de vida (o de usos si es trampa). */
  function quitar(P, fila, col) {
    const i = P.defensores.findIndex(d => d.fila === fila && d.col === col);
    if (P.estado !== 'jugando' || i < 0) return { ok: false, motivo: 'vacia' };
    const d = P.defensores[i], f = DEF[d.tipo], resto = f.tipo === 'trampa' ? d.usos / f.usos : d.hp / d.hpMax;
    const reembolso = Math.max(0, Math.floor(f.costo * resto * 0.5));
    P.defensores.splice(i, 1); P.chi += reembolso;
    return { ok: true, reembolso };
  }

  function limpiar(P, ev) {
    P.enemigos = P.enemigos.filter(e => { if (e.hp > 0) return true; P.matados++; P.puntos += 100; if (ev) ev.push({ t: 'kill', fila: e.fila, x: e.x, tipo: e.tipo }); return false; });
  }

  /** Avanza dt segundos. Devuelve eventos para dibujar: sale, flecha (con `key` de la defensa), tajo, onda, trampa, chi, cura, kill, fuga, golpe. */
  function tick(P, dt) {
    PACT = P;
    const ev = [];
    if (P.estado !== 'jugando') return ev;
    dt = Math.min(dt, 0.1); P.t += dt;
    while (P.cola.length && P.t >= P.cola[0].t) {
      const c = P.cola.shift(), s = ENE[c.tipo];
      const hp = Math.round(s.hp * (c.tipo === 'jefe' ? 1 : (1 + 0.18 * P.idx) * (P.nivel.hpx || 1)));   // hpx: refuerzo propio del subnivel
      P.enemigos.push({ id: P.uid++, tipo: c.tipo, fila: c.fila, x: COLS - 0.2, ent: CAMINO, hp, hpMax: hp, sello: !!s.sello });
      ev.push({ t: 'sale', tipo: c.tipo, fila: c.fila });
    }
    for (let f = 0; f < FILAS; f++) { P.lentos[f] = Math.max(0, P.lentos[f] - dt); P.fuego[f] = Math.max(0, P.fuego[f] - dt); P.hielo[f] = Math.max(0, P.hielo[f] - dt); P.niebla[f] = Math.max(0, P.niebla[f] - dt); P.claro[f] = Math.max(0, P.claro[f] - dt); }
    P.enemigos.forEach(e => {
      const s = ENE[e.tipo];
      if (e.ent > 0) e.ent = Math.max(0, e.ent - 3 * dt);                               // solo dibujo: entrada por el camino
      e.atk = Math.max(0, (e.atk || 0) - dt); e.hit = Math.max(0, (e.hit || 0) - dt);   // temporizadores de pose (atacando / golpeado)
      if (P.fuego[e.fila] > 0 && !e.sello) e.hp -= 1.5 * dt;                             // brasero: quema el carril
      if (s.niebla && P.claro[e.fila] <= 0) P.niebla[e.fila] = 0.3;                      // tanuki: la niebla cubre su carril salvo que el espejo la disipe
      if (P.hielo[e.fila] > 0) return;                                                   // congelado: no avanza ni ataca
      if (e.atonto > 0) { e.atonto -= dt; return; }                                      // aturdido (campana) o atrapado (red): no avanza ni ataca
      const b = P.defensores.find(d => DEF[d.tipo].tipo !== 'trampa' && (!s.vuela || DEF[d.tipo].antiaereo) && d.fila === e.fila && e.x <= d.col + 1.0 && e.x > d.col + 0.2);
      if (b) { b.hp -= s.dps * dt; const rf = DEF[b.tipo].refleja; if (rf && !e.sello) e.hp -= rf * dt; e.atk = 0.25; ev.push({ t: 'golpe', fila: e.fila, x: e.x }); }
      else {
        const tambor = P.enemigos.some(o => o !== e && o.hp > 0 && ENE[o.tipo].tambor && o.fila === e.fila && Math.abs(o.x - e.x) <= 1.5) ? 1.3 : 1;   // el tambor Oni da prisa a su carril
        const lodo = celdaEn(P.nivel.lodo, e.fila, Math.floor(e.x)) ? 0.6 : 1;                                                                           // el lodo del arrozal frena
        e.x -= s.v * dt * (P.lentos[e.fila] > 0 ? 0.5 : 1) * tambor * lodo;
      }
      if (e.x <= 0) { e.hp = 0; e.fuga = true; }
    });
    P.defensores = P.defensores.filter(d => d.hp > 0);
    const taikos = P.defensores.filter(t => DEF[t.tipo].acelera);
    const adelante = d => P.enemigos.filter(e => e.fila === d.fila && e.hp > 0 && e.x > d.col + 0.5).sort((a, b) => a.x - b.x);
    P.defensores.forEach(d => {
      const f = DEF[d.tipo];
      d.cd -= dt * (taikos.some(t => t !== d && Math.abs(t.fila - d.fila) <= 1 && Math.abs(t.col - d.col) <= DEF[t.tipo].radio) ? DEF[taikos[0].tipo].acelera : 1);
      if (f.tipo === 'disparo') {
        if (d.cd > 0) return;
        const obj = adelante(d); if (!obj.length) return;
        const golpeados = obj.slice(0, f.perfora || 1); golpeados.forEach(e => herir(e, f.dano));
        if (f.splash) obj.slice(golpeados.length).forEach(e => { if (Math.abs(e.x - golpeados[0].x) <= f.splash) herir(e, f.dano * 0.6); });
        d.cd = f.cd * (P.niebla[d.fila] > 0 ? 1.6 : 1); ev.push({ t: 'flecha', id: d.id, key: d.tipo, fila: d.fila, x0: d.col + 1, x1: golpeados[golpeados.length - 1].x });
      } else if (f.tipo === 'melee') {
        if (d.cd > 0) return;
        const b = P.enemigos.find(e => e.fila === d.fila && e.hp > 0 && e.x <= d.col + 1.0 && e.x > d.col + 0.2);
        if (b) { herir(b, f.dano); d.cd = f.cd; ev.push({ t: 'tajo', id: d.id, key: d.tipo, fila: d.fila, x: b.x }); }
      } else if (f.tipo === 'carril') {
        if (d.cd > 0) return;
        const obj = adelante(d); if (!obj.length) return;
        obj.forEach(e => herir(e, f.dano)); d.cd = f.cd; ev.push({ t: 'onda', id: d.id, key: d.tipo, fila: d.fila });
      } else if (f.tipo === 'trampa') {
        if (d.cd > 0) return;
        const pisan = P.enemigos.filter(e => e.fila === d.fila && e.hp > 0 && !ENE[e.tipo].vuela && e.x > d.col && e.x <= d.col + 1.0);
        if (!pisan.length) return;
        pisan.forEach(e => { herir(e, f.dano); if (f.atonta) e.atonto = f.atonta; }); d.cd = f.cd; d.usos--; ev.push({ t: 'trampa', id: d.id, key: d.tipo, fila: d.fila, col: d.col });
        if (d.usos <= 0) d.hp = 0;
      } else if (f.tipo === 'apoyo') {
        if (d.cd > 0) return;
        d.cd = f.cada;
        if (f.chi) { P.chi += f.chi; ev.push({ t: 'chi', id: d.id, key: d.tipo, fila: d.fila, col: d.col, n: f.chi }); }
        if (f.cura) P.defensores.forEach(o => { if (o !== d && Math.abs(o.fila - d.fila) <= 1 && Math.abs(o.col - d.col) <= f.radio && o.hp < o.hpMax) { o.hp = Math.min(o.hpMax, o.hp + f.cura); ev.push({ t: 'cura', fila: o.fila, col: o.col }); } });
      }
    });
    P.defensores = P.defensores.filter(d => d.hp > 0);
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


  return { COLS, FILAS, CAMINO, VIDAS, RACHA_MAX, TIERS, DEF, ENE, NIVELES, pregunta, crearPartida, responder, pista, reparar, motivoCasilla, colocar, quitar, tick, estrellas, disponible, esperaRestante, dps };
});
