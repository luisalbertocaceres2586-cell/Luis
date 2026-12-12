/* Mundo 4 · El Mundo Negativo — LÓGICA PURA (sin dibujo, sin DOM). Se puede probar en Node.
   Idea: salas cuadradas de 9×9 casillas. Un toque gira TODA la sala 90° y cambia la gravedad.
   El héroe camina a izquierda/derecha (según como se ve la sala) y cae hacia donde apunta la gravedad.
   · Casillas fantasma (1, 2, 3): se atraviesan mientras estén en negativo y se vuelven SÓLIDAS cuando se restaura su cristal.
   · Retos que restauran un cristal:
       mult   → varias losas con números: pisa la que es el resultado de la tabla.
       sec    → pisa las losas en el orden de la tabla (3 · 6 · 9 …).
       sombra → la sombra de piedra cae con la gravedad: hay que dejarla caer sobre el interruptor.
   · Cuando todos los cristales de la sala están restaurados, el portal de salida se abre.
   · Piezas nuevas:
       B caja       → se empuja caminando contra ella y CAE con la gravedad; sirve de escalón o de tapa sobre unos pinchos.
       K / J llave  → al pisarla se abre para siempre la puerta D (dorada) / G (roja).
       T placa      → mientras algo (héroe, caja o sombra) la pisa, la puerta P está abierta; si se va, se cierra.
       W / Z        → portales gemelos: entrar por uno te saca por el otro (después se vuelve a caer).
       M / N        → pincho móvil: patrulla en horizontal (M) o vertical (N) un paso por cada acción tuya y rebota.
       F cristal frágil → sólido, pero se AGRIETA cada vez que algo (héroe, caja o sombra) ATERRIZA encima tras caer; al 2º aterrizaje se rompe y deja un hueco.
       * gema de cielo → bonus opcional: se recoge pasando por la casilla (también cayendo). No hace falta para ganar.
       sala.maxGiros → límite de giros de la sala.   sala.fases → sala de jefe que se reordena al restaurar cada cristal.
   Todo es por turnos y determinista, así un solucionador (BFS) puede comprobar que cada sala tiene solución
   y dar pistas. */
(/** @param {any} root @param {(...deps: any[]) => any} factory */ function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Nivel4Logica = factory();
})(typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // gravedad en coordenadas del mundo según cuántos giros horarios lleva la vista (r = 0..3)
  const G = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  // "derecha de la pantalla" en coordenadas del mundo para cada r
  const DER = [[1, 0], [0, -1], [-1, 0], [0, 1]];
  const ACCIONES = ['L', 'R', 'CW', 'CCW'];

  const esFantasma = t => t >= '1' && t <= '3';
  const LLAVE = { K: 1, J: 2 }, PUERTA_LLAVE = { D: 1, G: 2 }, GEMELO = { W: 'Z', Z: 'W' };

  /** Lee un mapa de texto: coloca héroe, sombras, cajas y pinchos móviles, y deja el resto como terreno fijo. */
  function leer(def) {
    const mapa = def.mapa.map(f => f.split('')), h = mapa.length, w = mapa[0].length;
    let hero = null; const enemigos = [], cajas = [], moviles = [], placas = [], portales = {}, frag = [], gemas = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = mapa[y][x];
      if (c === 'H') { hero = { x, y }; mapa[y][x] = '.'; }
      else if (c === 'E') { enemigos.push({ x, y }); mapa[y][x] = '.'; }
      else if (c === 'B') { cajas.push({ x, y }); mapa[y][x] = '.'; }
      else if (c === 'M') { moviles.push({ x, y, dx: 1, dy: 0 }); mapa[y][x] = '.'; }
      else if (c === 'N') { moviles.push({ x, y, dx: 0, dy: 1 }); mapa[y][x] = '.'; }
      else if (c === 'F') frag.push({ x, y, n: 0 });
      else if (c === '*') { gemas.push({ x, y }); mapa[y][x] = '.'; }
      else if (c === 'T') placas.push([x, y]);
      else if (c === 'W' || c === 'Z') portales[c] = [x, y];
    }
    if (!hero) throw new Error('La sala no tiene héroe (H)');
    let req = 0; (def.retos || []).forEach(r => { req |= 1 << (r.cristal - 1); });
    return { w, h, mapa, hero, enemigos, cajas, moviles, placas, portales, frag, gemas, retos: def.retos || [], req };
  }
  /** Pone en el estado el contenido de una fase (o de la sala entera si no es de jefe). */
  function cargar(E, def) {
    const L = leer(def);
    E.w = L.w; E.h = L.h; E.mapa = L.mapa; E.hero = L.hero; E.enemigos = L.enemigos; E.cajas = L.cajas; E.moviles = L.moviles;
    E.placas = L.placas; E.portales = L.portales; E.frag = L.frag; E.gemas = L.gemas; E.gm = 0; E.nota = []; E.retos = L.retos; E.req = L.req; E.rest = 0; E.r = 0;
    E.prog = L.retos.map(() => 0); E.hechoReto = L.retos.map(() => false); E.inicio = { x: L.hero.x, y: L.hero.y };
  }

  /** Crea el estado inicial de una sala. sala = {mapa:[9 textos], retos:[...]}  ó  {fases:[{mapa, retos}, …]} (jefe). */
  function crear(sala) {
    const fases = sala.fases || null, E = { llaves: 0, giros: 0, faseLista: false, maxGiros: sala.maxGiros == null ? null : sala.maxGiros, fase: 0, fases, errores: 0, aciertos: 0, muertes: 0, pasos: 0, gana: false, muerto: false };
    cargar(E, fases ? fases[0] : sala);
    E.fasesRetos = fases ? fases.map(f => f.retos || []) : [E.retos];
    E.todosRetos = [].concat.apply([], E.fasesRetos);
    return E;
  }

  function clonar(E) {
    return {
      w: E.w, h: E.h, mapa: E.mapa, hero: { x: E.hero.x, y: E.hero.y }, enemigos: E.enemigos.map(e => ({ x: e.x, y: e.y })),
      cajas: E.cajas.map(e => ({ x: e.x, y: e.y })), moviles: E.moviles.map(e => ({ x: e.x, y: e.y, dx: e.dx, dy: e.dy })), placas: E.placas, portales: E.portales, frag: E.frag.map(f => ({ x: f.x, y: f.y, n: f.n })), gemas: E.gemas, gm: E.gm, nota: [],
      r: E.r, rest: E.rest, req: E.req, prog: E.prog.slice(), hechoReto: E.hechoReto.slice(), retos: E.retos, inicio: E.inicio,
      llaves: E.llaves, giros: E.giros, faseLista: E.faseLista, maxGiros: E.maxGiros, fase: E.fase, fases: E.fases, fasesRetos: E.fasesRetos, todosRetos: E.todosRetos,
      errores: E.errores, aciertos: E.aciertos, muertes: E.muertes, pasos: E.pasos, gana: E.gana, muerto: E.muerto
    };
  }

  function moverEn(E, x, y, yo) {
    if (E.hero !== yo && E.hero.x === x && E.hero.y === y) return true;
    for (let i = 0; i < E.enemigos.length; i++) { const e = E.enemigos[i]; if (e !== yo && e.x === x && e.y === y) return true; }
    for (let i = 0; i < E.cajas.length; i++) { const e = E.cajas[i]; if (e !== yo && e.x === x && e.y === y) return true; }
    return false;
  }
  const FRAG_GOLPES = 2;   // aterrizajes que aguanta el cristal frágil antes de romperse
  const fragEn = (E, x, y) => E.frag.find(f => f.x === x && f.y === y);
  const fragRoto = (E, x, y) => { const f = fragEn(E, x, y); return !!f && f.n >= FRAG_GOLPES; };
  const hayMovil = (E, x, y) => E.moviles.some(m => m.x === x && m.y === y);
  /** ¿Algo pisa alguna placa? (héroe, caja o sombra) → las puertas P están abiertas. */
  const placaPisada = E => E.placas.some(p => moverEn(E, p[0], p[1], null));
  /** ¿Es esa casilla una puerta cerrada ahora mismo? (llave o placa) */
  function puertaCerrada(E, t) {
    if (PUERTA_LLAVE[t]) return !(E.llaves & PUERTA_LLAVE[t]);
    if (t === 'P') return !placaPisada(E);
    return false;
  }
  /** ¿Hay algo sólido en esa casilla para el que se mueve? */
  function bloquea(E, x, y, yo) {
    if (x < 0 || y < 0 || x >= E.w || y >= E.h) return true;
    const t = E.mapa[y][x];
    if (t === '#') return true;
    if (t === 'F' && !fragRoto(E, x, y)) return true;                                                         // el cristal frágil es sólido hasta que se rompe
    if (esFantasma(t) && (E.rest & (1 << (t.charCodeAt(0) - 49))) && !moverEn(E, x, y, null)) return true;   // la tinta espera si alguien está dentro de esa casilla
    if (puertaCerrada(E, t) && !moverEn(E, x, y, null)) return true;                                          // y la puerta también: no atrapa a nadie
    return moverEn(E, x, y, yo);
  }

  /** Recoge la gema de cielo que haya bajo el héroe (bonus opcional). */
  function recoger(E) {
    for (let i = 0; i < E.gemas.length; i++) { const q = E.gemas[i]; if (q.x === E.hero.x && q.y === E.hero.y && !(E.gm & (1 << i))) { E.gm |= 1 << i; E.nota.push({ t: 'gema', i, x: q.x, y: q.y }); } }
  }
  /** Pasa los avisos pendientes (gemas, grietas) a la lista de eventos de la acción. */
  function vuelca(E, ev) { while (E.nota.length) ev.push(E.nota.shift()); }

  /** Todos caen hacia la gravedad hasta apoyarse. Devuelve false si el héroe cayó en pinchos.
      Todo lo que CAE y se posa sobre un cristal frágil (F) lo agrieta; al 2º aterrizaje se rompe y se sigue cayendo. */
  function caer(E, trazo) {
    const g = G[E.r], cayo = new Set(); let ronda = 0, otra = true;
    while (otra && ronda++ < 8) {
      otra = false; let mueve = true, guarda = 0;
      while (mueve && guarda++ < 64) {
        mueve = false;
        const ms = [E.hero].concat(E.enemigos, E.cajas).sort((a, b) => (b.x * g[0] + b.y * g[1]) - (a.x * g[0] + a.y * g[1]));
        for (let i = 0; i < ms.length; i++) {
          const m = ms[i], nx = m.x + g[0], ny = m.y + g[1];
          if (!bloquea(E, nx, ny, m)) {
            m.x = nx; m.y = ny; mueve = true; cayo.add(m);
            if (m === E.hero) recoger(E);
            if (m === E.hero && (E.mapa[ny][nx] === '^' || hayMovil(E, nx, ny))) { E.muerto = true; if (trazo) trazo.push(instantanea(E)); return false; }
          }
        }
        if (mueve && trazo) trazo.push(instantanea(E));
      }
      cayo.forEach(m => {   // aterrizajes sobre cristal frágil
        const bx = m.x + g[0], by = m.y + g[1];
        if (bx < 0 || by < 0 || bx >= E.w || by >= E.h || E.mapa[by][bx] !== 'F') return;
        const f = fragEn(E, bx, by); if (!f || f.n >= FRAG_GOLPES) return;
        f.n++; E.nota.push({ t: 'fragil', x: bx, y: by, n: f.n, quien: m === E.hero ? 'h' : (E.cajas.indexOf(m) >= 0 ? 'c' : 's') });
        if (f.n >= FRAG_GOLPES) otra = true;   // se rompió: lo que estaba encima sigue cayendo
        if (trazo) trazo.push(instantanea(E));
      });
      cayo.clear();
    }
    return true;
  }
  function instantanea(E, tp) { return { hero: { x: E.hero.x, y: E.hero.y }, enemigos: E.enemigos.map(e => ({ x: e.x, y: e.y })), cajas: E.cajas.map(e => ({ x: e.x, y: e.y })), r: E.r, rest: E.rest, tp: !!tp, fr: E.frag.map(f => f.n), gm: E.gm }; }

  function restaurar(E, reto, ev, x, y) {
    const bit = 1 << (reto.cristal - 1);
    if (E.rest & bit) return;
    E.rest |= bit; ev.push({ t: 'cristal', n: reto.cristal, x, y });
  }

  /** Efectos al quedar quieto (pisar losas, llaves, portales, sombra sobre el interruptor).
      Devuelve true si cambió algo que obliga a volver a caer (llave recogida, portal usado). */
  function evaluar(E, ev, cambio, trazo) {
    const hx = E.hero.x, hy = E.hero.y, c = E.mapa[hy][hx]; let rep = false;
    E.retos.forEach((r, k) => {
      if (r.tipo === 'sombra') {
        if (E.hechoReto[k]) return;
        const ok = E.enemigos.some(e => E.mapa[e.y][e.x] === 'S');
        if (ok) { E.hechoReto[k] = true; const e = E.enemigos.find(q => E.mapa[q.y][q.x] === 'S'); restaurar(E, r, ev, e.x, e.y); ev.push({ t: 'interruptor', x: e.x, y: e.y }); }
      } else if (cambio && r.tipo === 'mult' && !E.hechoReto[k] && r.pads[c]) {
        if (r.pads[c].ok) { E.hechoReto[k] = true; E.aciertos++; ev.push({ t: 'acierto', x: hx, y: hy, pad: c }); restaurar(E, r, ev, hx, hy); }
        else { E.errores++; ev.push({ t: 'error', x: hx, y: hy, pad: c }); }
      } else if (cambio && r.tipo === 'sec' && !E.hechoReto[k] && r.orden.indexOf(c) >= 0) {
        const i = r.orden.indexOf(c);
        if (i === E.prog[k]) {
          E.prog[k]++; ev.push({ t: 'paso', x: hx, y: hy, pad: c, i });
          if (E.prog[k] >= r.orden.length) { E.hechoReto[k] = true; E.aciertos++; restaurar(E, r, ev, hx, hy); }
        } else if (i > E.prog[k]) { E.prog[k] = 0; E.errores++; ev.push({ t: 'error', x: hx, y: hy, pad: c }); }
      }
    });
    if (LLAVE[c] && !(E.llaves & LLAVE[c])) { E.llaves |= LLAVE[c]; ev.push({ t: 'llave', n: LLAVE[c], x: hx, y: hy }); rep = true; }
    if (cambio && GEMELO[c] && E.portales[GEMELO[c]]) {
      const o = E.portales[GEMELO[c]];
      if (!moverEn(E, o[0], o[1], E.hero)) { E.hero.x = o[0]; E.hero.y = o[1]; recoger(E); vuelca(E, ev); ev.push({ t: 'portal', x: hx, y: hy, x2: o[0], y2: o[1] }); if (trazo) trazo.push(instantanea(E, true)); rep = true; }
    }
    return rep;
  }

  /** ¿Puede pasar un pincho móvil por esa casilla? (no atraviesa paredes, puertas cerradas, cajas ni sombras) */
  function bloqueaMovil(E, x, y) {
    if (x < 0 || y < 0 || x >= E.w || y >= E.h) return true;
    const t = E.mapa[y][x];
    if (t === '#' || puertaCerrada(E, t) || (t === 'F' && !fragRoto(E, x, y))) return true;
    if (esFantasma(t) && (E.rest & (1 << (t.charCodeAt(0) - 49)))) return true;
    return E.cajas.some(c => c.x === x && c.y === y) || E.enemigos.some(c => c.x === x && c.y === y);
  }
  /** Cada acción tuya, los pinchos móviles dan un paso (y rebotan). Devuelve true si te alcanzan. */
  function moverMoviles(E) {
    E.moviles.forEach(m => {
      for (let intento = 0; intento < 2; intento++) {
        if (!bloqueaMovil(E, m.x + m.dx, m.y + m.dy)) { m.x += m.dx; m.y += m.dy; break; }
        m.dx = -m.dx; m.dy = -m.dy;
      }
    });
    return hayMovil(E, E.hero.x, E.hero.y);
  }

  /** Sala de jefe: el Guardián reordena la sala → empieza la siguiente fase (héroe en su H, cristales a cero). */
  function reordenar(E) { E.faseLista = false; E.fase++; cargar(E, E.fases[E.fase]); }

  /** Aplica una acción. Devuelve {valida, ev[], trazo[]}. Modifica E. */
  function aplicar(E, accion, conTrazo) {
    const ev = [], trazo = conTrazo ? [] : null;
    if (E.gana || E.muerto) return { valida: false, ev, trazo };
    let prev = E.hero.x + ',' + E.hero.y;
    if (accion === 'L' || accion === 'R') {
      const d = DER[E.r], s = accion === 'R' ? 1 : -1, nx = E.hero.x + d[0] * s, ny = E.hero.y + d[1] * s;
      const caja = E.cajas.find(c => c.x === nx && c.y === ny);
      if (caja) {   // empujar: la caja avanza una casilla si hay sitio detrás
        const bx = nx + d[0] * s, by = ny + d[1] * s;
        if (bloquea(E, bx, by, caja)) return { valida: false, ev, trazo };
        caja.x = bx; caja.y = by; ev.push({ t: 'empuja', x: bx, y: by });
      } else if (bloquea(E, nx, ny, E.hero)) return { valida: false, ev, trazo };
      E.hero.x = nx; E.hero.y = ny; recoger(E); vuelca(E, ev); if (trazo) trazo.push(instantanea(E));
      if (E.mapa[ny][nx] === '^' || hayMovil(E, nx, ny)) { E.muerto = true; ev.push({ t: 'muerte' }); return { valida: true, ev, trazo }; }
    } else if (accion === 'CW' || accion === 'CCW') {
      if (E.maxGiros != null && E.giros >= E.maxGiros) return { valida: false, ev, trazo, sinGiros: true };
      E.giros++; E.r = (E.r + (accion === 'CW' ? 1 : 3)) & 3;
      if (trazo) trazo.push(instantanea(E));
    } else return { valida: false, ev, trazo };
    E.pasos++;
    for (let vuelta = 0; vuelta < 8; vuelta++) {
      if (!caer(E, trazo)) { vuelca(E, ev); ev.push({ t: 'muerte' }); return { valida: true, ev, trazo }; }
      vuelca(E, ev);
      const pos = E.hero.x + ',' + E.hero.y, rest0 = E.rest;
      const rep = evaluar(E, ev, pos !== prev, trazo); prev = E.hero.x + ',' + E.hero.y;
      if (E.rest === rest0 && !rep) break;   // si se restauró un cristal (o hubo llave/portal), las casillas cambian → volver a caer
    }
    // sala de jefe: al restaurar el cristal de la fase, el Guardián REORDENA la sala (siguiente fase)
    if (E.fases && E.rest === E.req && E.fase < E.fases.length - 1) {
      // con animación (trazo) el dibujo debe terminar primero la acción: él llama a reordenar(); sin animación (solucionador) se hace aquí
      if (conTrazo) { E.faseLista = true; ev.push({ t: 'fase', k: E.fase + 1 }); } else { reordenar(E); ev.push({ t: 'fase', k: E.fase }); }
      return { valida: true, ev, trazo };
    }
    if (E.mapa[E.hero.y][E.hero.x] === 'X' && E.rest === E.req) { E.gana = true; ev.push({ t: 'gana' }); }
    else if (E.moviles.length && moverMoviles(E)) { E.muerto = true; ev.push({ t: 'muerte' }); }
    return { valida: true, ev, trazo };
  }

  /** Clave compacta del estado (para el solucionador). */
  function clave(E) {
    let k = E.hero.x + ',' + E.hero.y + ',' + E.r + ',' + E.rest;
    for (let i = 0; i < E.enemigos.length; i++) k += ',' + E.enemigos[i].x + '.' + E.enemigos[i].y;
    for (let i = 0; i < E.cajas.length; i++) k += ',c' + E.cajas[i].x + '.' + E.cajas[i].y;
    for (let i = 0; i < E.moviles.length; i++) k += ',m' + E.moviles[i].x + '.' + E.moviles[i].y + (E.moviles[i].dx + E.moviles[i].dy > 0 ? '+' : '-');
    for (let i = 0; i < E.prog.length; i++) k += ',' + E.prog[i] + (E.hechoReto[i] ? 'h' : '');
    if (E.llaves) k += ',k' + E.llaves;
    if (E.frag.length) k += ',F' + E.frag.map(f => f.n).join('');
    if (E.gemas.length) k += ',G' + E.gm;
    if (E.maxGiros != null) k += ',g' + E.giros;
    if (E.fases) k += ',f' + E.fase;
    return k;
  }

  /** BFS: camino más corto hasta ganar. Devuelve array de acciones o null (sin solución) — máx. `tope` estados.
      Con `evitaErrores` descarta los pasos que pisan una losa equivocada (para que las pistas nunca guíen a un error). */
  function resolver(E0, tope, evitaErrores, todasGemas) {
    tope = tope || 400000;
    if (E0.gana) return [];
    const ini = clonar(E0); ini.muerto = false;
    const vistos = new Map(); vistos.set(clave(ini), null);
    let frente = [ini]; const padre = new Map();
    let n = 0;
    while (frente.length) {
      const sig = [];
      for (let i = 0; i < frente.length; i++) {
        const E = frente[i], kE = clave(E);
        for (let a = 0; a < ACCIONES.length; a++) {
          const F = clonar(E); const res = aplicar(F, ACCIONES[a], false);
          if (!res.valida || F.muerto) continue;
          if (evitaErrores && res.ev.some(e => e.t === 'error')) continue;   // no pasar por una losa equivocada
          const kF = clave(F); if (vistos.has(kF)) continue;
          vistos.set(kF, true); padre.set(kF, [kE, ACCIONES[a]]);
          if (F.gana && todasGemas && F.gm !== (1 << F.gemas.length) - 1) continue;   // ganar SIN todas las gemas no vale
          if (F.gana) { const cam = []; let k = kF; while (padre.has(k)) { const p = padre.get(k); cam.push(p[1]); k = p[0]; } return cam.reverse(); }
          sig.push(F); if (++n > tope) return null;
        }
      }
      frente = sig;
    }
    return null;
  }

  // ───────────────────────── preguntas de las tablas ─────────────────────────
  const rnd = (a, b, r) => a + Math.floor((r || Math.random)() * (b - a + 1));
  function barajar(a, r) { r = r || Math.random; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  /** Pregunta a×b con distractores creíbles (errores típicos de las tablas). */
  function pregunta(tablas, r, evitar) {
    r = r || Math.random;
    let T, n, guard = 0;
    do { T = tablas[rnd(0, tablas.length - 1, r)]; n = rnd(2, 9, r); } while (evitar && evitar[T + 'x' + n] && guard++ < 20);
    const c = T * n, cand = [c + T, c - T, c + 1, c - 1, c + 2, c - 2, c + 10, c - 10, T * (n + 1), T * (n - 1), (T + 1) * n, (T - 1) * n].filter(v => v > 0 && v !== c);
    const uni = []; cand.forEach(v => { if (uni.indexOf(v) < 0) uni.push(v); });
    return { T, n, c, malos: barajar(uni, r) };
  }

  /** Reparte números a las losas de los retos `mult` y `sec` según la pregunta. Se reintenta hasta que
      ningún número se repita entre las losas de la sala (si no, el niño no sabría cuál es cuál).
      En una sala de jefe cada fase es un grupo aparte (solo una está a la vista a la vez). */
  function rellenar(E, tablas, r, evitar) {
    r = r || Math.random; let info = [];
    (E.fasesRetos || [E.retos]).forEach(grupo => {
      for (let intento = 0; intento < 60; intento++) {
        const parcial = []; const usados = [];
        grupo.forEach(reto => {
          if (reto.tipo === 'mult') {
            const q = pregunta(tablas, r, evitar); let i = 0; reto.q = q;
            Object.keys(reto.pads).forEach(k => { reto.pads[k].n = reto.pads[k].ok ? q.c : q.malos[i++]; usados.push(reto.pads[k].n); });
            parcial.push(reto);
          } else if (reto.tipo === 'sec') {
            const T = tablas[rnd(0, tablas.length - 1, r)]; reto.T = T; reto.q = { T, n: 0, c: 0 };
            reto.orden.forEach((k, i) => { reto.pads[k] = { n: T * (i + 1) }; usados.push(T * (i + 1)); });
            parcial.push(reto);
          }
        });
        info = info.filter(x => grupo.indexOf(x) < 0).concat(parcial);
        if (new Set(usados).size === usados.length) break;
      }
    });
    return info;
  }

  /** Plan de ayuda desde el estado actual: la solución más corta y EN QUÉ ORDEN restaura los cristales
      (p. ej. en la sala 4: sombra → secuencia → resultado). Devuelve {sol, orden, hitos} o null si no hay salida. */
  function plan(E0, tope) {
    const sol = resolver(E0, tope, true) || resolver(E0, tope, false); if (!sol) return null;   // 1º un camino SIN errores; si no existe, el más corto
    const F = clonar(E0); F.muerto = false; const orden = [], hitos = [];
    sol.forEach((a, i) => { const r = aplicar(F, a, false); r.ev.forEach(e => { if (e.t === 'cristal') { orden.push(e.n); hitos.push({ i, n: e.n }); } }); });
    return { sol, orden, hitos };
  }
  /** Pista de cálculo sin regalar la respuesta: los primeros n-1 términos de la tabla de T (3 × 4 → [3, 6, 9]). */
  function cuentaDe(T, n) { const a = []; for (let i = 1; i < n; i++) a.push(T * i); return a; }

  return { G, DER, ACCIONES, crear, cargar, reordenar, clonar, aplicar, resolver, clave, caer, pregunta, rellenar, esFantasma, barajar, plan, cuentaDe };
});
