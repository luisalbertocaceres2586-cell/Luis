/* Mundo 8 · Burbujas Ninja — LÓGICA PURA (sin dibujo, sin DOM). Se puede probar en Node.
   Dinámica de Bubble Shooter: apuntar y lanzar, rebotar en las paredes, pegar en el techo/burbujas, juntar 3+ del mismo color,
   las burbujas que quedan sin sostén CAEN (valen doble), el techo baja si fallas varias veces seguidas.
   Mejoras propias: Sakura y Antarez se cargan con los colores de su equipo y disparan un poder dirigido (fila / tajo),
   Pergamino del Sensei (pregunta de multiplicar → +3 lanzamientos y burbuja arcoíris), pergaminos que hay que hacer caer,
   sellos de piedra que se rompen con combos a su lado, burbuja bomba y burbuja arcoíris.
   El estado E se actualiza AL INSTANTE; cada acción devuelve `pasos` (datos planos) para que la pantalla los anime:
     {t:'vuelo',path,r,c,b} {t:'pop',celdas,pts,casc} {t:'cae',celdas} {t:'perg',celdas} {t:'piedra',celdas} {t:'baja',fila,par} {t:'poder',quien,r,c,celdas}
   Celdas: {k:'g',t:0..5,e:null|'b'|'a'} burbuja · {k:'perg'} pergamino · {k:'stone',hp} sello de piedra · null vacío. */
(/** @param {any} root @param {(...deps: any[]) => any} factory */ function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Nivel8Logica = factory();
})(typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const W = 9, LIM = 11, HF = Math.sqrt(3) / 2;      // columnas, fila-límite (si una burbuja llega aquí se pierde), alto de fila
  const CARGA_PODER = 100, CARGA_SABIO = 12, GANA_CARGA = 8, MIN_ANG = 0.2;
  const EQUIPO = [0, 0, 0, 1, 1, 1];                  // colores 0-2 cargan a Sakura, 3-5 a Antarez

  function azar(E) {
    E.sem = (E.sem + 0x6D2B79F5) | 0;
    let t = Math.imul(E.sem ^ (E.sem >>> 15), 1 | E.sem);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const entero = (E, n) => Math.floor(azar(E) * n);
  const impar = (E, r) => ((r + E.par) & 1) === 1;
  const ancho = (E, r) => (impar(E, r) ? W - 1 : W);
  const posX = (E, r, c) => c + 0.5 + (impar(E, r) ? 0.5 : 0);
  const posY = r => r * HF + 0.5;
  const burb = (t, e) => ({ k: 'g', t, e: e || null });

  /** Mapa: '0'-'5' burbuja · '?' color al azar · '.' vacío · 's' sello · 'S' sello doble · 'p' pergamino. Filas pares miden 9, impares 8. */
  function crear(nivel, semilla) {
    const E = {
      w: W, lim: LIM, par: 0, rows: [], tipos: nivel.tipos, movs: nivel.movs, movsIni: nivel.movs, puntos: 0,
      sem: (semilla == null ? 12345 : semilla) | 0, obj: nivel.obj.map(o => Object.assign({}, o)), estrellas: nivel.estrellas || [0, 0, 0],
      tablas: nivel.tablas || [2, 3], cada: nivel.cada || 5, fallosSeguidos: 0, cuenta: [0, 0, 0, 0, 0, 0], piedras: 0, colect: 0,
      cargas: { sakura: 0, antarez: 0 }, sabio: 0, estado: 'jugando', preguntas: { ok: 0, mal: 0 }, fallos: [], mejorCascada: 0, piedrasIni: 0, pergIni: 0,
      cur: null, sig: null
    };
    nivel.mapa.forEach((f, r) => {
      const fila = [];
      for (let c = 0; c < ancho(E, r); c++) {
        const ch = f[c] || '.';
        let p = null;
        if (/[0-5]/.test(ch)) p = burb(+ch);
        else if (ch === '?') p = burb(entero(E, E.tipos));
        else if (ch === 's' || ch === 'S') { p = { k: 'stone', hp: ch === 'S' ? 2 : 1 }; E.piedrasIni++; }
        else if (ch === 'p') { p = { k: 'perg' }; E.pergIni++; }
        fila.push(p);
      }
      E.rows.push(fila);
    });
    E.cur = nuevaBurbuja(E); E.sig = nuevaBurbuja(E);
    return E;
  }

  /** Elige un color que todavía exista en el tablero (así nunca te quedas sin jugada). */
  function nuevaBurbuja(E) {
    const hay = new Set();
    E.rows.forEach(f => f.forEach(p => { if (p && p.k === 'g' && p.t >= 0) hay.add(p.t); }));
    const lista = hay.size ? Array.from(hay) : Array.from({ length: E.tipos }, (_, i) => i);
    return burb(lista[entero(E, lista.length)]);
  }

  function vecinos(E, r, c) {
    const o = impar(E, r), res = [[r, c - 1], [r, c + 1], [r - 1, c + (o ? 0 : -1)], [r - 1, c + (o ? 1 : 0)], [r + 1, c + (o ? 0 : -1)], [r + 1, c + (o ? 1 : 0)]];
    return res.filter(([a, b]) => a >= 0 && a < E.rows.length && b >= 0 && b < ancho(E, a));
  }
  const celda = (E, r, c) => (E.rows[r] && E.rows[r][c]) || null;

  // ---------- trayectoria ----------
  /** Dirección: ang en radianes desde la vertical (negativo = izquierda). Devuelve la ruta (vértices) y la casilla donde se pega. */
  function trayectoria(E, ang) {
    const lim = Math.PI / 2 - MIN_ANG; ang = Math.max(-lim, Math.min(lim, ang));
    let x = W / 2, y = posY(E.lim + 1.2), vx = Math.sin(ang), vy = -Math.cos(ang), pasos = 0;
    const path = [{ x, y }], paso = 0.05; let golpe = null;
    while (pasos++ < 4000) {
      x += vx * paso; y += vy * paso;
      if (x < 0.5) { x = 0.5 + (0.5 - x); vx = -vx; path.push({ x: 0.5, y }); }
      else if (x > W - 0.5) { x = W - 0.5 - (x - (W - 0.5)); vx = -vx; path.push({ x: W - 0.5, y }); }
      if (y <= 0.5) { y = 0.5; break; }
      const r0 = Math.round((y - 0.5) / HF); let choca = false;
      for (let r = Math.max(0, r0 - 1); r <= Math.min(E.rows.length - 1, r0 + 1) && !choca; r++) {
        for (let c = 0; c < E.rows[r].length; c++) {
          if (!E.rows[r][c]) continue;
          const dx = posX(E, r, c) - x, dy = posY(r) - y;
          if (dx * dx + dy * dy < 0.78 * 0.78) { choca = true; golpe = [r, c]; break; }
        }
      }
      if (choca) break;
    }
    path.push({ x, y });
    // casilla vacía más cercana al punto final (entre las vecinas del golpe, o la fila 0)
    let mejor = null, md = 1e9;
    const cand = [];
    if (golpe) vecinos(E, golpe[0], golpe[1]).forEach(v => cand.push(v));
    else for (let c = 0; c < ancho(E, 0); c++) cand.push([0, c]);
    // si hay que bajar de la última fila, se permite crecer una fila más
    cand.forEach(([r, c]) => { if (celda(E, r, c)) return; const d = (posX(E, r, c) - x) ** 2 + (posY(r) - y) ** 2; if (d < md) { md = d; mejor = [r, c]; } });
    // filas nuevas debajo (el golpe está en la última fila)
    if (golpe && golpe[0] + 1 >= E.rows.length) {
      const r = golpe[0] + 1, o = ((r + E.par) & 1) === 1, n = o ? W - 1 : W;
      for (let c = 0; c < n; c++) { const px = c + 0.5 + (o ? 0.5 : 0), d = (px - x) ** 2 + (posY(r) - y) ** 2; if (Math.abs(px - posX(E, golpe[0], golpe[1])) <= 1.01 && d < md) { md = d; mejor = [r, c]; } }
    }
    if (!mejor) mejor = [0, Math.max(0, Math.min(ancho(E, 0) - 1, Math.round(x - 0.5)))];
    return { path, r: mejor[0], c: mejor[1] };
  }

  // ---------- quitar, caer, puntos ----------
  function sumaCarga(E, p) {
    if (p.k !== 'g' || p.t < 0) return;
    const k = EQUIPO[p.t] ? 'antarez' : 'sakura';
    E.cargas[k] = Math.min(CARGA_PODER, E.cargas[k] + GANA_CARGA);
  }
  function contar(E, p) { if (p.k === 'g' && p.t >= 0) E.cuenta[p.t]++; }

  /** Quita una lista de [r,c] (burbujas o pergaminos), golpea los sellos vecinos y deja caer lo que quede sin sostén. */
  function limpiar(E, lista, pasos, casc, directo) {
    const celdas = [], vistos = new Set(), K = (r, c) => r * 100 + c;
    lista.forEach(([r, c]) => {
      const p = celda(E, r, c); if (!p || vistos.has(K(r, c))) return; vistos.add(K(r, c));
      if (p.k === 'stone') { if (directo) { E.rows[r][c] = null; E.piedras++; celdas.push({ r, c, b: p, piedra: true }); } return; }
      celdas.push({ r, c, b: Object.assign({}, p) }); E.rows[r][c] = null;
      if (p.k === 'g') { E.sabio++; sumaCarga(E, p); contar(E, p); }
    });
    if (!celdas.length) return 0;
    const n = celdas.filter(o => o.b.k === 'g').length, pts = n * 60 * Math.max(1, casc);
    E.puntos += pts; E.mejorCascada = Math.max(E.mejorCascada, casc);
    pasos.push({ t: 'pop', celdas, pts, casc });
    // sellos pegados a lo que se rompió
    const golpes = new Map();
    celdas.forEach(o => vecinos(E, o.r, o.c).forEach(([r, c]) => { const p = celda(E, r, c); if (p && p.k === 'stone') golpes.set(K(r, c), [r, c]); }));
    if (golpes.size) {
      const lst = [];
      golpes.forEach(([r, c]) => { const p = E.rows[r][c]; p.hp--; if (p.hp <= 0) { E.rows[r][c] = null; E.piedras++; lst.push({ r, c, hp: 0 }); } else lst.push({ r, c, hp: p.hp }); });
      pasos.push({ t: 'piedra', celdas: lst }); E.puntos += lst.filter(o => o.hp <= 0).length * 300;
    }
    caidas(E, pasos, casc + 0);
    return n;
  }

  /** Todo lo que no esté unido al techo (fila 0) cae: las burbujas valen doble y los pergaminos se recogen. */
  function caidas(E, pasos, casc) {
    const conect = new Set(), K = (r, c) => r * 100 + c, pila = [];
    E.rows[0] && E.rows[0].forEach((p, c) => { if (p) { conect.add(K(0, c)); pila.push([0, c]); } });
    while (pila.length) { const [r, c] = pila.pop(); vecinos(E, r, c).forEach(([a, b]) => { if (celda(E, a, b) && !conect.has(K(a, b))) { conect.add(K(a, b)); pila.push([a, b]); } }); }
    const caen = [], perg = [], piedras = [];
    E.rows.forEach((f, r) => f.forEach((p, c) => {
      if (!p || conect.has(K(r, c))) return;
      if (p.k === 'perg') { perg.push({ r, c, b: p }); E.colect++; }
      else if (p.k === 'stone') { piedras.push({ r, c, b: p }); E.piedras++; }
      else { caen.push({ r, c, b: Object.assign({}, p) }); E.sabio++; sumaCarga(E, p); contar(E, p); }
      E.rows[r][c] = null;
    }));
    if (caen.length || piedras.length) { const pts = (caen.length + piedras.length) * 120 * Math.max(1, casc); E.puntos += pts; pasos.push({ t: 'cae', celdas: caen.concat(piedras), pts }); }
    if (perg.length) { E.puntos += perg.length * 400; pasos.push({ t: 'perg', celdas: perg }); }
  }

  // ---------- lanzar ----------
  function agrupar(E, r, c) {
    const p = celda(E, r, c); if (!p || p.k !== 'g') return [];
    let col = p.t;
    if (p.e === 'a') {                                  // arcoíris: toma el color vecino más repetido
      const n = {}; vecinos(E, r, c).forEach(([a, b]) => { const q = celda(E, a, b); if (q && q.k === 'g' && q.t >= 0) n[q.t] = (n[q.t] || 0) + 1; });
      col = +(Object.keys(n).sort((x, y) => n[y] - n[x])[0] ?? -1); p.t = col;
    }
    const vis = new Set([r * 100 + c]), pila = [[r, c]], out = [[r, c]];
    while (pila.length) { const [a, b] = pila.pop(); vecinos(E, a, b).forEach(([x, y]) => { const q = celda(E, x, y); if (q && q.k === 'g' && !vis.has(x * 100 + y) && (q.t === col || q.e === 'a')) { vis.add(x * 100 + y); pila.push([x, y]); out.push([x, y]); } }); }
    return out;
  }

  function disparar(E, ang) {
    if (E.estado !== 'jugando' || E.movs <= 0) return { valido: false, pasos: [] };
    const tr = trayectoria(E, ang), pasos = [], b = E.cur; let { r, c } = tr;
    while (E.rows.length <= r) E.rows.push(new Array(ancho(E, E.rows.length)).fill(null));
    E.movs--; E.rows[r][c] = Object.assign({}, b);
    pasos.push({ t: 'vuelo', path: tr.path, r, c, b: Object.assign({}, b) });
    let hizo = 0;
    if (b.e === 'b') {                                  // bomba: revienta ella y las 6 vecinas
      hizo = limpiar(E, [[r, c]].concat(vecinos(E, r, c)), pasos, 1, true);
    } else {
      const g = agrupar(E, r, c);
      if (g.length >= 3) hizo = limpiar(E, g, pasos, 1 + (g.length >= 6 ? 1 : 0));
      if (g.length >= 6) E.premio = 'b';
    }
    if (hizo) E.fallosSeguidos = 0; else E.fallosSeguidos++;
    if (!hizo) caidas(E, pasos, 1);
    // el techo baja cuando fallas varias veces seguidas
    if (!hizo && E.fallosSeguidos >= E.cada && E.movs > 0 && !metasCumplidas(E)) { E.fallosSeguidos = 0; bajarTecho(E, pasos); }
    recortar(E);
    cerrar(E, pasos);
    return { valido: true, pasos };
  }

  function bajarTecho(E, pasos) {
    E.par ^= 1;
    const fila = []; for (let c = 0; c < ancho(E, 0); c++) fila.push(burb(entero(E, E.tipos)));
    E.rows.unshift(fila); pasos.push({ t: 'baja', fila: fila.map(p => Object.assign({}, p)), par: E.par });
  }
  function recortar(E) { while (E.rows.length > 1 && E.rows[E.rows.length - 1].every(p => !p)) E.rows.pop(); }

  function cerrar(E, pasos) {
    E.cur = E.sig; E.sig = E.premio ? burb(E.sig.t, E.premio) : nuevaBurbuja(E); E.premio = null;
    if (E.cur.k === 'g' && E.cur.e == null && !E.rows.some(f => f.some(p => p && p.k === 'g' && p.t === E.cur.t)) && !E.rows.every(f => f.every(p => !p))) E.cur = nuevaBurbuja(E);
    const llego = E.rows.some((f, r) => r >= E.lim && f.some(p => p));
    if (llego) E.estado = 'perdido';
    else if (metasCumplidas(E)) E.estado = 'ganado';
    else if (E.movs <= 0) E.estado = 'perdido';
  }

  function cambiar(E) { if (E.estado !== 'jugando') return false; const t = E.cur; E.cur = E.sig; E.sig = t; return true; }

  // ---------- poderes de los héroes ----------
  const poderListo = (E, k) => E.estado === 'jugando' && E.cargas[k] >= CARGA_PODER;
  function usarPoder(E, quien, r, c) {
    if (!poderListo(E, quien)) return { valido: false, pasos: [] };
    r = Math.max(0, Math.min(E.rows.length - 1, r)); const pasos = [], lista = [];
    if (quien === 'sakura') E.rows[r].forEach((p, cc) => { if (p) lista.push([r, cc]); });       // lluvia de kunai: toda la fila
    else { const x0 = posX(E, r, Math.min(c, ancho(E, r) - 1)), y0 = posY(r); E.rows.forEach((f, rr) => f.forEach((p, cc) => { if (p && (posX(E, rr, cc) - x0) ** 2 + (posY(rr) - y0) ** 2 <= 2.1 * 2.1) lista.push([rr, cc]); })); }   // tajo de fuego: radio ~2
    pasos.push({ t: 'poder', quien, r, c, celdas: lista.map(([a, b]) => ({ r: a, c: b })) });
    limpiar(E, lista, pasos, 2, true); E.cargas[quien] = 0; recortar(E); cerrarTurnoPoder(E);   // el poder no se recarga con sus propias víctimas
    return { valido: true, pasos };
  }
  function cerrarTurnoPoder(E) { if (metasCumplidas(E)) E.estado = 'ganado'; }

  // ---------- Pergamino del Sensei ----------
  const sabioListo = E => E.estado === 'jugando' && E.sabio >= CARGA_SABIO;
  function pregunta(E, evitar) {
    const tabs = E.tablas; let a, b, k = 0;
    do { a = tabs[entero(E, tabs.length)]; b = 2 + entero(E, 8); k++; } while (a + 'x' + b === evitar && k < 8);
    const ans = a * b, op = new Set([ans]);
    [ans + a, ans - b, ans + b, ans - a, ans + 10, ans - 10, ans + 1].forEach(x => { if (op.size < 4 && x > 0 && x !== ans) op.add(x); });
    return { a, b, ans, opts: Array.from(op).sort(() => azar(E) - 0.5) };
  }
  function responderSabio(E, ok, a, b) {
    E.sabio = 0;
    if (ok) { E.preguntas.ok++; E.movs += 3; E.sig = burb(E.sig.t, 'a'); } else { E.preguntas.mal++; if (!E.fallos.some(f => f[0] === a && f[1] === b)) E.fallos.push([a, b]); }
    return { ok };
  }

  // ---------- metas, estrellas ----------
  function progreso(E) {
    return E.obj.map(o => {
      let actual = 0, meta = 0;
      if (o.k === 'puntos') { actual = Math.min(E.puntos, o.n); meta = o.n; }
      else if (o.k === 'gema') { meta = o.mult[0] * o.mult[1]; actual = Math.min(E.cuenta[o.t], meta); }
      else if (o.k === 'perg') { meta = E.pergIni; actual = Math.min(E.colect, meta); }
      else if (o.k === 'piedras') { meta = E.piedrasIni; actual = Math.min(E.piedras, meta); }
      else { const total = E.rows.reduce((s, f) => s + f.filter(p => p && p.k !== 'stone').length, 0); meta = 1; actual = total === 0 ? 1 : 0; }
      return Object.assign({}, o, { actual, meta, hecho: actual >= meta });
    });
  }
  const metasCumplidas = E => progreso(E).every(p => p.hecho);
  function estrellas(E) { if (E.estado !== 'ganado') return 0; const t = E.puntos + bonusFinal(E); return t >= E.estrellas[2] ? 3 : t >= E.estrellas[1] ? 2 : 1; }
  const bonusFinal = E => (E.estado === 'ganado' ? E.movs * 300 : 0);

  /** Para pruebas y pistas: ángulo que reventaría más burbujas (sin tocar E). */
  function mejorTiro(E) {
    let mejor = null, mp = -1;
    for (let a = -1.3; a <= 1.3; a += 0.04) {
      const T = JSON.parse(JSON.stringify(E)); disparar(T, a);
      const g = (T.puntos - E.puntos) + (T.colect - E.colect) * 3000 + (T.piedras - E.piedras) * 1500 + E.obj.reduce((a, o) => a + (o.k === 'gema' ? (T.cuenta[o.t] - E.cuenta[o.t]) * 900 : 0), 0) + (T.estado === 'perdido' ? -1e6 : 0);
      if (g > mp) { mp = g; mejor = a; }
    }
    return { ang: mejor, pts: mp };
  }

  return { W, LIM, HF, CARGA_PODER, CARGA_SABIO, crear, trayectoria, disparar, cambiar, usarPoder, poderListo, sabioListo, pregunta, responderSabio, progreso, metasCumplidas, estrellas, bonusFinal, mejorTiro, posX, posY, ancho, impar, vecinos, nuevaBurbuja };
});
