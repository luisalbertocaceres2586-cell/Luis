/* Mundo 8 · Burbujas Ninja — LÓGICA PURA (sin dibujo, sin DOM). Se puede probar en Node.
   Dinámica de Bubble Shooter: apuntar y lanzar, rebotar en las paredes, pegar en el techo/burbujas, juntar 3+ del mismo color,
   las burbujas que quedan sin sostén CAEN (valen doble), el techo baja si fallas varias veces seguidas.
   Mejoras propias: Sakura y Antarez se cargan con los colores de su equipo y disparan un poder dirigido (fila / tajo),
   Pergamino del Sensei (pregunta de multiplicar → +3 lanzamientos y burbuja arcoíris), pergaminos que hay que hacer caer,
   sellos de piedra que se rompen con combos a su lado, burbuja bomba y burbuja arcoíris.
   El estado E se actualiza AL INSTANTE; cada acción devuelve `pasos` (datos planos) para que la pantalla los anime:
     {t:'vuelo',path,r,c,b} {t:'pop',celdas,pts,casc} {t:'cae',celdas} {t:'perg',celdas} {t:'piedra',celdas} {t:'baja',fila,par} {t:'poder',quien,r,c,celdas}
   Celdas: {k:'g',t:0..5,e:null|'b'|'a'} burbuja · {k:'perg'} pergamino · {k:'stone',hp} sello de piedra · {k:'sombra',t} burbuja de color oculto
     · {k:'esp',s:'capullo'|'linterna'|'humo'|'kunai'|'nudo'|'espejo',edad} pieza especial · null vacío.
   Pasos extra: {t:'esp',celdas} {t:'revela',celdas} {t:'florece',celdas}. */
(/** @param {any} root @param {(...deps: any[]) => any} factory */ function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Nivel8Logica = factory();
})(typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const W = 9, LIM = 11, HF = Math.sqrt(3) / 2;      // columnas, fila-límite (si una burbuja llega aquí se pierde), alto de fila
  const CARGA_PODER = 100, CARGA_SABIO = 12, GANA_CARGA = 8, MIN_ANG = 0.2;
  const ESP = { c: 'capullo', l: 'linterna', h: 'humo', k: 'kunai', n: 'nudo', m: 'espejo' };   // piezas especiales del mapa
  const EQUIPO = [0, 0, 0, 1, 1, 1];                  // agua, cerezo y bambú cargan a Sakura; farolillo, fuego y shuriken a Antarez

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
        else if (ESP[ch]) p = { k: 'esp', s: ESP[ch], edad: 0 };
        else if (ch === 'O') p = { k: 'sombra', t: entero(E, E.tipos) };
        else if (/[A-F]/.test(ch)) p = { k: 'sombra', t: ch.charCodeAt(0) - 65 };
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
    E.rows.forEach(f => f.forEach(p => { if (p && (p.k === 'g' || p.k === 'sombra') && p.t >= 0) hay.add(p.t); }));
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
    let x = W / 2, y = posY(E.lim + 1.2), vx = Math.sin(ang), vy = -Math.cos(ang), pasos = 0, rebotes = 0;
    const path = [{ x, y }], paso = 0.05; let golpe = null;
    while (pasos++ < 4000) {
      x += vx * paso; y += vy * paso;
      if (x < 0.5) { x = 0.5 + (0.5 - x); vx = -vx; path.push({ x: 0.5, y }); }
      else if (x > W - 0.5) { x = W - 0.5 - (x - (W - 0.5)); vx = -vx; path.push({ x: W - 0.5, y }); }
      if (y <= 0.5) { y = 0.5; break; }
      const r0 = Math.round((y - 0.5) / HF); let choca = false, espejo = null;
      for (let r = Math.max(0, r0 - 1); r <= Math.min(E.rows.length - 1, r0 + 1) && !choca; r++) {
        for (let c = 0; c < E.rows[r].length; c++) {
          const p = E.rows[r][c]; if (!p) continue;
          const dx = posX(E, r, c) - x, dy = posY(r) - y;
          if (dx * dx + dy * dy < 0.78 * 0.78) { if (p.k === 'esp' && p.s === 'espejo') espejo = [r, c]; else { choca = true; golpe = [r, c]; break; } }
        }
      }
      if (!choca && espejo) {               // el espejo desvía el tiro; si lo mandaría hacia abajo, se pega a él
        const nx0 = x - posX(E, espejo[0], espejo[1]), ny0 = y - posY(espejo[0]), ln = Math.hypot(nx0, ny0) || 1, nx = nx0 / ln, ny = ny0 / ln, dot = vx * nx + vy * ny;
        if (dot < 0) {
          vx -= 2 * dot * nx; vy -= 2 * dot * ny; rebotes++; path.push({ x, y });
          if (vy > -0.05 || rebotes > 5) { choca = true; golpe = espejo; } else { x += nx * 0.12; y += ny * 0.12; }
        }
      }
      if (choca) break;
    }
    path.push({ x, y });
    let mejor = null, md = 1e9; const cand = [];
    if (golpe) vecinos(E, golpe[0], golpe[1]).forEach(v => cand.push(v));
    else for (let c = 0; c < ancho(E, 0); c++) cand.push([0, c]);
    cand.forEach(([r, c]) => { if (celda(E, r, c)) return; const d = (posX(E, r, c) - x) ** 2 + (posY(r) - y) ** 2; if (d < md) { md = d; mejor = [r, c]; } });
    if (golpe && golpe[0] + 1 >= E.rows.length) {       // el golpe está en la última fila: se permite crecer una fila más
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

  /** Reacción de una pieza especial al romperse (por combo a su lado, poder o bomba). */
  function reaccion(E, p, r, c, pasos, extra) {
    if (p.s === 'capullo') E.premio = 'a';                    // reventarlo a tiempo regala una arcoíris
    else if (p.s === 'kunai') E.movs++;                       // +1 tiro
    else if (p.s === 'linterna') {                            // ilumina las sombras cercanas
      const lista = [];
      E.rows.forEach((f, rr) => f.forEach((q, cc) => { if (q && q.k === 'sombra' && (posX(E, rr, cc) - posX(E, r, c)) ** 2 + (posY(rr) - posY(r)) ** 2 <= 2.3 * 2.3) lista.push([rr, cc]); }));
      extra.push(...lista);
    }
  }
  const frag = p => p && p.k === 'esp' && p.s !== 'espejo';

  /** Quita una lista de [r,c] (burbujas o pergaminos), golpea los sellos y piezas vecinas y deja caer lo que quede sin sostén. */
  function limpiar(E, lista, pasos, casc, directo) {
    const celdas = [], vistos = new Set(), K = (r, c) => r * 100 + c, espR = [], ilum = [];
    lista.forEach(([r, c]) => {
      const p = celda(E, r, c); if (!p || vistos.has(K(r, c))) return; vistos.add(K(r, c));
      if (p.k === 'perg') return;                       // los pergaminos no se rompen: solo se recogen cuando caen
      if (p.k === 'stone') { if (directo) { E.rows[r][c] = null; E.piedras++; celdas.push({ r, c, b: p, piedra: true }); } return; }
      if (p.k === 'esp') { if (directo && frag(p)) { E.rows[r][c] = null; espR.push({ r, c, s: p.s }); reaccion(E, p, r, c, pasos, ilum); } return; }
      const b = p.k === 'sombra' ? { k: 'g', t: p.t, e: null } : Object.assign({}, p);
      celdas.push({ r, c, b }); E.rows[r][c] = null;
      if (b.k === 'g') { E.sabio++; sumaCarga(E, b); contar(E, b); }
    });
    if (!celdas.length && !espR.length) return 0;
    const n = celdas.filter(o => o.b.k === 'g').length, pts = n * 60 * Math.max(1, casc);
    E.puntos += pts; E.mejorCascada = Math.max(E.mejorCascada, casc);
    if (celdas.length) pasos.push({ t: 'pop', celdas, pts, casc });
    // lo que está pegado a lo que se rompió: sellos (golpe), piezas especiales (se rompen) y sombras (se revelan)
    const golpes = new Map(), rotas = new Map(), revel = new Map();
    celdas.concat(espR).forEach(o => vecinos(E, o.r, o.c).forEach(([r, c]) => {
      const q = celda(E, r, c); if (!q) return;
      if (q.k === 'stone') golpes.set(K(r, c), [r, c]); else if (frag(q)) rotas.set(K(r, c), [r, c]); else if (q.k === 'sombra') revel.set(K(r, c), [r, c]);
    }));
    if (golpes.size) {
      const lst = [];
      golpes.forEach(([r, c]) => { const p = E.rows[r][c]; p.hp--; if (p.hp <= 0) { E.rows[r][c] = null; E.piedras++; lst.push({ r, c, hp: 0 }); } else lst.push({ r, c, hp: p.hp }); });
      pasos.push({ t: 'piedra', celdas: lst }); E.puntos += lst.filter(o => o.hp <= 0).length * 300;
    }
    rotas.forEach(([r, c]) => { const q = E.rows[r][c]; E.rows[r][c] = null; espR.push({ r, c, s: q.s }); reaccion(E, q, r, c, pasos, ilum); });
    if (espR.length) { E.puntos += espR.length * 150; pasos.push({ t: 'esp', celdas: espR.map(o => Object.assign({}, o)) }); }
    ilum.forEach(([r, c]) => revel.set(K(r, c), [r, c]));
    if (revel.size) {
      const lst = []; revel.forEach(([r, c]) => { const q = E.rows[r][c]; if (q && q.k === 'sombra') { E.rows[r][c] = { k: 'g', t: q.t, e: null }; lst.push({ r, c, t: q.t }); } });
      if (lst.length) pasos.push({ t: 'revela', celdas: lst });
    }
    caidas(E, pasos, casc);
    return n + espR.length;
  }

  /** Todo lo que no esté unido al techo (fila 0) ni a un nudo de soga cae: las burbujas valen doble y los pergaminos se recogen. */
  function caidas(E, pasos, casc) {
    const conect = new Set(), K = (r, c) => r * 100 + c, pila = [];
    E.rows.forEach((f, r) => f.forEach((p, c) => { if (p && (r === 0 || (p.k === 'esp' && p.s === 'nudo'))) { conect.add(K(r, c)); pila.push([r, c]); } }));
    while (pila.length) { const [r, c] = pila.pop(); vecinos(E, r, c).forEach(([a, b]) => { if (celda(E, a, b) && !conect.has(K(a, b))) { conect.add(K(a, b)); pila.push([a, b]); } }); }
    const caen = [], perg = [];
    E.rows.forEach((f, r) => f.forEach((p, c) => {
      if (!p || conect.has(K(r, c))) return;
      if (p.k === 'perg') { perg.push({ r, c, b: p }); E.colect++; }
      else if (p.k === 'stone') { caen.push({ r, c, b: p }); E.piedras++; }
      else if (p.k === 'esp') { caen.push({ r, c, b: p }); if (p.s === 'kunai') E.movs++; }
      else { const b = p.k === 'sombra' ? { k: 'g', t: p.t, e: null } : Object.assign({}, p); caen.push({ r, c, b }); E.sabio++; sumaCarga(E, b); contar(E, b); }
      E.rows[r][c] = null;
    }));
    if (caen.length) { const pts = caen.length * 120 * Math.max(1, casc); E.puntos += pts; pasos.push({ t: 'cae', celdas: caen, pts }); }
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
    florecer(E, pasos);
    recortar(E);
    cerrar(E, pasos);
    return { valido: true, pasos };
  }

  /** Cada tiro envejece los capullos: a los 3 avisan y al 4.º florecen, sembrando hasta 2 burbujas a su alrededor. */
  function florecer(E, pasos) {
    const lst = [];
    E.rows.forEach((f, r) => f.forEach((p, c) => {
      if (!p || p.k !== 'esp' || p.s !== 'capullo') return;
      p.edad = (p.edad || 0) + 1; if (p.edad < 4) return;
      const madre = burb(entero(E, E.tipos)); E.rows[r][c] = madre;
      const sem = vecinos(E, r, c).filter(([a, b]) => !celda(E, a, b)); const sembradas = [];
      for (let i = 0; i < 2 && sem.length; i++) { const [a, b] = sem.splice(entero(E, sem.length), 1)[0]; const q = burb(entero(E, E.tipos)); E.rows[a][b] = q; sembradas.push({ r: a, c: b, b: Object.assign({}, q) }); }
      lst.push({ r, c, b: Object.assign({}, madre), sem: sembradas });
    }));
    if (lst.length) pasos.push({ t: 'florece', celdas: lst });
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
    limpiar(E, lista, pasos, 2, true); E.cargas[quien] = 0; if (E.premio) { E.sig = burb(E.sig.t, E.premio); E.premio = null; } recortar(E); cerrarTurnoPoder(E);   // el poder no se recarga con sus propias víctimas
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
      else { const total = E.rows.reduce((s, f) => s + f.filter(p => p && p.k !== 'stone' && !(p.k === 'esp' && p.s === 'espejo')).length, 0); meta = 1; actual = total === 0 ? 1 : 0; }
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

  return { W, LIM, HF, CARGA_PODER, CARGA_SABIO, crear, trayectoria, disparar, cambiar, usarPoder, poderListo, sabioListo, pregunta, responderSabio, progreso, metasCumplidas, estrellas, bonusFinal, mejorTiro, florecer, caidas, posX, posY, ancho, impar, vecinos, nuevaBurbuja };
});
