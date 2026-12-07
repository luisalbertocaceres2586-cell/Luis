/* Mundo 7 · Festival de Gemas Ninja — LÓGICA PURA (sin dibujo, sin DOM). Se puede probar en Node.
   Es un "tres en raya de gemas" con la dinámica clásica (intercambiar, combinar 3+, caídas en cascada, especiales)
   más mejoras propias del juego:
     · Dos héroes (Sakura y Antarez) que se cargan con las gemas de su color y disparan un poder dirigido.
     · Pergamino del Sensei: una pregunta de multiplicar que, al acertar, regala movimientos y un especial (sin castigo si fallas).
     · Metas con operaciones ("6 × 4 gemas"), losas que apagar, sellos de piedra que romper y pergaminos que bajar.
     · Si no quedan jugadas, el tablero se baraja solo; pista automática; los movimientos sobrantes se convierten en bonus.
   El estado E se actualiza AL INSTANTE; cada acción devuelve una lista de `pasos` (datos planos) para que la pantalla los anime:
     {t:'swap',a,b} {t:'mal',a,b} {t:'limpia',celdas,crea,puntos,cascada} {t:'cae',movs} {t:'perg',celdas}
     {t:'piedra',celdas} {t:'losa',celdas} {t:'baraja',movs} {t:'poder',quien,r,c,celdas} {t:'crea',celdas}
   Piezas: {id,k:'g',t:0..5,e:null|'h'|'v'|'b'|'a'} gema · {id,k:'perg'} pergamino · {id,k:'stone',hp} sello de piedra. */
(/** @param {any} root @param {(...deps: any[]) => any} factory */ function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Nivel7Logica = factory();
})(typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const CARGA_SABIO = 14;      // gemas que hay que limpiar para que el Pergamino del Sensei esté listo
  const CARGA_PODER = 100;
  const COLORES_SAKURA = [0, 1, 2];     // cian · magenta · verde
  const COLORES_ANTAREZ = [3, 4, 5];    // dorada · roja · blanca
  const PUNTOS_GEMA = 60;

  // ---------- azar reproducible (el estado vive en E.sem para poder clonar) ----------
  function azar(E) {
    E.sem = (E.sem + 0x6D2B79F5) | 0;
    let t = Math.imul(E.sem ^ (E.sem >>> 15), 1 | E.sem);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const entero = (E, n) => Math.floor(azar(E) * n);
  const K = (r, c) => r * 100 + c;

  const gema = (E, t, e) => ({ id: E.nid++, k: 'g', t, e: e || null });
  const esGema = p => !!p && p.k === 'g';
  const esMovible = p => !!p && (p.k === 'g' || p.k === 'perg');
  const esEspecial = p => esGema(p) && !!p.e;
  const dentro = (E, r, c) => r >= 0 && c >= 0 && r < E.h && c < E.w && !E.muro[r][c];

  // ---------- creación ----------
  /** nivel = {mapa:[textos], tipos, movs, obj:[...], estrellas:[a,b,c], tablas:[...]}
      Mapa: '.' casilla · '#' hueco · 'j' losa · 'J' losa doble · 's' sello de piedra · 'S' sello doble · 'p' pergamino */
  function crear(nivel, semilla) {
    const h = nivel.mapa.length, w = nivel.mapa[0].length;
    const E = {
      w, h, tipos: nivel.tipos, movs: nivel.movs, movsIni: nivel.movs, puntos: 0, nid: 1, sem: (semilla == null ? 12345 : semilla) | 0,
      muro: [], P: [], losa: [], obj: nivel.obj.map(o => Object.assign({}, o)), estrellas: nivel.estrellas || [0, 0, 0], tablas: nivel.tablas || [2, 3],
      cuenta: [0, 0, 0, 0, 0, 0], piedras: 0, hielos: 0, hieloIni: 0, especiales: 0, colect: 0, losasIni: 0, piedrasIni: 0, pergIni: 0,
      cargas: { sakura: 0, antarez: 0 }, sabio: 0, fallos: [], mejorCascada: 0, estado: 'jugando', jugadas: 0, preguntas: { ok: 0, mal: 0 }
    };
    for (let r = 0; r < h; r++) {
      E.muro.push([]); E.P.push([]); E.losa.push([]);
      for (let c = 0; c < w; c++) {
        const ch = nivel.mapa[r][c]; E.muro[r].push(ch === '#'); E.P[r].push(null);
        E.losa[r].push(ch === 'j' ? 1 : ch === 'J' ? 2 : 0);
        if (E.losa[r][c]) E.losasIni++;
      }
    }
    for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
      const ch = nivel.mapa[r][c];
      if (ch === '#') continue;
      if (ch === 'p') { E.P[r][c] = { id: E.nid++, k: 'perg' }; E.pergIni++; }
      else if (ch === 's' || ch === 'S') { E.P[r][c] = { id: E.nid++, k: 'stone', hp: ch === 'S' ? 2 : 1 }; E.piedrasIni++; }
    }
    llenarInicial(E);
    for (let i = 0; i < 40 && !hayJugada(E); i++) llenarInicial(E);
    ponerHielo(E, nivel);
    return E;
  }

  /** Congela las gemas de las casillas 'i' (1 capa) e 'I' (2 capas). La gema congelada no se puede mover, pero sí cuenta en las combinaciones. */
  function ponerHielo(E, nivel) {
    for (let r = 0; r < E.h; r++) for (let c = 0; c < E.w; c++) {
      const ch = nivel.mapa[r][c], p = E.P[r][c];
      if ((ch === 'i' || ch === 'I') && esGema(p)) { p.hielo = ch === 'I' ? 2 : 1; E.hieloIni++; }
    }
    // el hielo no debe dejar el tablero sin jugadas: si pasa, se prueba otra semilla de relleno
    for (let i = 0; i < 40 && !hayJugada(E); i++) {
      for (let r = 0; r < E.h; r++) for (let c = 0; c < E.w; c++) { const p = E.P[r][c]; if (esGema(p) && !p.hielo) p.t = entero(E, E.tipos); }
      // quitar tríos accidentales
      for (let r = 0; r < E.h; r++) for (let c = 0; c < E.w; c++) { const p = E.P[r][c]; if (esGema(p) && !p.hielo) { let n = 0; while (n++ < 12 && buscarGrupos(E).some(g => g.celdas.some(q => q.r === r && q.c === c))) p.t = (p.t + 1) % E.tipos; } }
    }
  }

  function llenarInicial(E) {
    for (let r = 0; r < E.h; r++) for (let c = 0; c < E.w; c++) {
      if (E.muro[r][c]) continue;
      const p = E.P[r][c]; if (p && p.k !== 'g') continue;
      let t, intentos = 0;
      do {
        t = entero(E, E.tipos); intentos++;
        const iz = c >= 2 && esGema(E.P[r][c - 1]) && esGema(E.P[r][c - 2]) && E.P[r][c - 1].t === t && E.P[r][c - 2].t === t;
        const ar = r >= 2 && esGema(E.P[r - 1][c]) && esGema(E.P[r - 2][c]) && E.P[r - 1][c].t === t && E.P[r - 2][c].t === t;
        if (!iz && !ar) break;
      } while (intentos < 30);
      E.P[r][c] = gema(E, t);
    }
  }

  // ---------- detección ----------
  const emparejable = p => esGema(p) && p.e !== 'a';

  /** Todas las rachas horizontales y verticales de 3+ (con sus grupos conectados). */
  function buscarGrupos(E, pref) {
    const runs = [];
    for (let r = 0; r < E.h; r++) {
      let c = 0;
      while (c < E.w) {
        const p = E.P[r][c];
        if (!emparejable(p) || E.muro[r][c]) { c++; continue; }
        let d = c + 1; while (d < E.w && !E.muro[r][d] && emparejable(E.P[r][d]) && E.P[r][d].t === p.t) d++;
        if (d - c >= 3) { const cel = []; for (let x = c; x < d; x++) cel.push({ r, c: x }); runs.push({ dir: 'h', t: p.t, cel }); }
        c = d;
      }
    }
    for (let c = 0; c < E.w; c++) {
      let r = 0;
      while (r < E.h) {
        const p = E.P[r][c];
        if (!emparejable(p) || E.muro[r][c]) { r++; continue; }
        let d = r + 1; while (d < E.h && !E.muro[d][c] && emparejable(E.P[d][c]) && E.P[d][c].t === p.t) d++;
        if (d - r >= 3) { const cel = []; for (let x = r; x < d; x++) cel.push({ r: x, c }); runs.push({ dir: 'v', t: p.t, cel }); }
        r = d;
      }
    }
    if (!runs.length) return [];
    // unir rachas que comparten casillas
    const padre = runs.map((_, i) => i), raiz = i => (padre[i] === i ? i : (padre[i] = raiz(padre[i])));
    const dueno = {};
    runs.forEach((run, i) => run.cel.forEach(q => { const k = K(q.r, q.c); if (k in dueno) padre[raiz(i)] = raiz(dueno[k]); else dueno[k] = i; }));
    const mapa = {};
    runs.forEach((run, i) => { const g = raiz(i); (mapa[g] = mapa[g] || []).push(run); });
    return Object.keys(mapa).map(g => {
      const rs = mapa[g], set = {}; rs.forEach(x => x.cel.forEach(q => { set[K(q.r, q.c)] = q; }));
      const celdas = Object.keys(set).map(k => set[k]);
      const t = rs[0].t, maxLen = Math.max.apply(null, rs.map(x => x.cel.length));
      const hay = rs.some(x => x.dir === 'h'), vay = rs.some(x => x.dir === 'v');
      const elegir = lista => {
        if (pref) for (const q of pref) if (lista.some(z => z.r === q.r && z.c === q.c)) return { r: q.r, c: q.c };
        return lista[Math.floor((lista.length - 1) / 2)];
      };
      let crea = null;
      if (maxLen >= 5) { const run = rs.filter(x => x.cel.length === maxLen)[0]; crea = { e: 'a', t: -1, pos: elegir(run.cel) }; }
      else if (hay && vay) {
        const hs = {}; rs.filter(x => x.dir === 'h').forEach(x => x.cel.forEach(q => { hs[K(q.r, q.c)] = 1; }));
        const cruces = []; rs.filter(x => x.dir === 'v').forEach(x => x.cel.forEach(q => { if (hs[K(q.r, q.c)]) cruces.push(q); }));
        crea = { e: 'b', t, pos: cruces.length ? elegir(cruces) : elegir(celdas) };
      } else if (maxLen === 4) {
        const run = rs.filter(x => x.cel.length === 4)[0];
        crea = { e: run.dir === 'h' ? 'v' : 'h', t, pos: elegir(run.cel) };   // 4 en fila ⇒ raya perpendicular (como el original)
      }
      return { t, celdas, crea };
    });
  }

  // ---------- efectos de especiales ----------
  function efecto(E, r, c, p) {
    const out = [];
    if (p.e === 'h') for (let x = 0; x < E.w; x++) out.push({ r, c: x });
    else if (p.e === 'v') for (let y = 0; y < E.h; y++) out.push({ r: y, c });
    else if (p.e === 'b') for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (Math.abs(y) + Math.abs(x) <= 2) out.push({ r: r + y, c: c + x });
    else if (p.e === 'a') {                   // arcoíris suelto (arrastrado por una cadena): limpia el color más abundante
      const n = [0, 0, 0, 0, 0, 0]; for (let y = 0; y < E.h; y++) for (let x = 0; x < E.w; x++) { const q = E.P[y][x]; if (esGema(q) && q.t >= 0) n[q.t]++; }
      let mejor = 0; for (let i = 1; i < E.tipos; i++) if (n[i] > n[mejor]) mejor = i;
      for (let y = 0; y < E.h; y++) for (let x = 0; x < E.w; x++) { const q = E.P[y][x]; if (esGema(q) && q.t === mejor) out.push({ r: y, c: x }); }
    }
    return out.filter(q => dentro(E, q.r, q.c));
  }

  /** Expande una cadena: los especiales alcanzados también se activan. Devuelve {limpia:{k→celda}, golpes:{k→celda}, activados:n}. */
  function expandir(E, iniciales) {
    const limpia = {}, golpes = {}, vistos = {}; let activados = 0;
    const cola = iniciales.slice();
    while (cola.length) {
      const q = cola.pop();
      if (!dentro(E, q.r, q.c)) continue;
      const k = K(q.r, q.c), p = E.P[q.r][q.c];
      if (vistos[k]) continue; vistos[k] = 1;
      if (!p) continue;
      if (p.k === 'g') {
        limpia[k] = q;
        if (p.e && !(p.hielo > 0)) { activados++; efecto(E, q.r, q.c, p).forEach(z => cola.push(z)); }
      } else if (p.k === 'stone') golpes[k] = q;
    }
    return { limpia, golpes, activados };
  }

  // ---------- caída y relleno ----------
  function caida(E) {
    const movs = [];
    for (let c = 0; c < E.w; c++) {
      let r = E.h - 1;
      while (r >= 0) {
        if (E.muro[r][c]) { r--; continue; }
        let top = r; while (top - 1 >= 0 && !E.muro[top - 1][c]) top--;          // segmento [top..r]
        let escribe = r;
        for (let y = r; y >= top; y--) {
          const p = E.P[y][c]; if (!p) continue;
          if (y !== escribe) { E.P[escribe][c] = p; E.P[y][c] = null; movs.push({ id: p.id, de: { r: y, c }, a: { r: escribe, c }, nueva: false, pieza: copia(p) }); }
          escribe--;
        }
        const vacias = escribe - top + 1;
        for (let k = 0; k < vacias; k++) {
          const dest = top + (vacias - 1 - k);
          const p = gema(E, entero(E, E.tipos)); E.P[dest][c] = p;
          movs.push({ id: p.id, de: { r: top - 1 - k, c }, a: { r: dest, c }, nueva: true, pieza: copia(p) });
        }
        r = top - 1;
      }
    }
    return movs;
  }
  const copia = p => Object.assign({}, p);

  /** Un pergamino sale cuando llega al fondo de su columna (el borde del tablero o un hueco justo debajo). */
  function recogerPerg(E) {
    const sal = [];
    for (let c = 0; c < E.w; c++) for (let r = 0; r < E.h; r++) {
      if (E.muro[r][c]) continue;
      const fondo = r === E.h - 1 || E.muro[r + 1][c];
      const p = E.P[r][c];
      if (fondo && p && p.k === 'perg') { sal.push({ r, c, id: p.id }); E.P[r][c] = null; E.colect++; E.puntos += 400; }
    }
    return sal;
  }

  // ---------- resolución en cascada ----------
  /** Aplica una limpieza (grupos + efectos) y devuelve el paso. `forzado` = casillas extra (efecto de combo o de poder). */
  function aplicarLimpieza(E, grupos, forzado, cascada, opciones) {
    opciones = opciones || {};
    const ini = []; const nuevos = [];
    grupos.forEach(g => { g.celdas.forEach(q => ini.push(q)); if (g.crea) { const pv = E.P[g.crea.pos.r][g.crea.pos.c]; if (!(pv && pv.hielo > 0)) nuevos.push(g.crea); } });
    (forzado || []).forEach(q => ini.push(q));
    const nuevosPos = {}; nuevos.forEach(n => { nuevosPos[K(n.pos.r, n.pos.c)] = n; });
    // las casillas donde nacerá un especial no se limpian (salvo que una cadena las alcance)
    const sinPivote = ini.filter(q => !nuevosPos[K(q.r, q.c)]);
    const ex = expandir(E, sinPivote);
    const celdas = [], crea = [];
    let ptsEsp = 0;
    const adyacentes = {}, hielosRotos = [];
    Object.keys(ex.limpia).forEach(k => {
      const q = ex.limpia[k], p = E.P[q.r][q.c];
      if (p.hielo > 0) {                                  // congelada: se agrieta pero se queda
        p.hielo--; hielosRotos.push({ r: q.r, c: q.c, id: p.id, hp: p.hielo, t: p.t });
        if (p.hielo <= 0) { E.hielos++; ptsEsp += 120; }
        return;
      }
      celdas.push({ r: q.r, c: q.c, id: p.id, t: p.t, e: p.e });
      if (p.t >= 0) {
        E.cuenta[p.t]++;
        const mia = COLORES_SAKURA.indexOf(p.t) >= 0 ? 'sakura' : 'antarez', otra = mia === 'sakura' ? 'antarez' : 'sakura';
        E.cargas[mia] = Math.min(CARGA_PODER, E.cargas[mia] + 4); E.cargas[otra] = Math.min(CARGA_PODER, E.cargas[otra] + 1);
      }
      E.sabio = Math.min(CARGA_SABIO, E.sabio + 1);
      E.P[q.r][q.c] = null;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(d => { const rr = q.r + d[0], cc = q.c + d[1]; if (dentro(E, rr, cc)) adyacentes[K(rr, cc)] = { r: rr, c: cc }; });
    });
    // especiales nuevos
    Object.keys(nuevosPos).forEach(k => {
      const n = nuevosPos[k];
      const p = E.P[n.pos.r][n.pos.c];
      if (p && esGema(p)) { p.e = n.e; E.especiales++; if (n.e === 'a') p.t = -1; crea.push({ r: n.pos.r, c: n.pos.c, id: p.id, e: n.e, t: p.t }); ptsEsp += n.e === 'a' ? 200 : 100; }
    });
    // sellos de piedra: golpe directo (efectos) o gema limpia al lado
    const piedras = [];
    const tocar = q => { const p = E.P[q.r][q.c]; if (p && p.k === 'stone') { p.hp -= (opciones.rompeTodo ? 9 : 1); piedras.push({ r: q.r, c: q.c, id: p.id, hp: Math.max(0, p.hp) }); if (p.hp <= 0) { E.P[q.r][q.c] = null; E.piedras++; ptsEsp += 150; } } };
    const ya = {};
    Object.keys(ex.golpes).forEach(k => { ya[k] = 1; tocar(ex.golpes[k]); });
    if (!opciones.sinAdyacentes) Object.keys(adyacentes).forEach(k => { if (!ya[k]) { ya[k] = 1; tocar(adyacentes[k]); } });
    // losas bajo todo lo limpiado
    const losas = [];
    celdas.forEach(q => { if (E.losa[q.r][q.c] > 0) { E.losa[q.r][q.c]--; losas.push({ r: q.r, c: q.c, hp: E.losa[q.r][q.c] }); ptsEsp += 80; } });
    const mult = 1 + 0.25 * Math.min(cascada - 1, 8);
    const puntos = Math.round((celdas.length * PUNTOS_GEMA + ptsEsp + ex.activados * 120) * mult);
    E.puntos += puntos;
    if (cascada > E.mejorCascada) E.mejorCascada = cascada;
    /** @type {any[]} */
    const pasos = [{ t: 'limpia', celdas, crea, puntos, cascada, activados: ex.activados }];
    if (hielosRotos.length) pasos.push({ t: 'hielo', celdas: hielosRotos });
    if (piedras.length) pasos.push({ t: 'piedra', celdas: piedras });
    if (losas.length) pasos.push({ t: 'losa', celdas: losas });
    return pasos;
  }

  /** Cascada completa hasta que el tablero queda quieto. `primera` (opcional) = {forzado:[celdas], opciones}. */
  function resolver(E, pref, primera) {
    const pasos = []; let cascada = 0;
    if (primera) {
      cascada = 1;
      aplicarLimpieza(E, [], primera.forzado, cascada, primera.opciones).forEach(p => pasos.push(p));
      rellenar(E, pasos);
    }
    for (let seguridad = 0; seguridad < 60; seguridad++) {
      const grupos = buscarGrupos(E, seguridad === 0 ? pref : null);
      if (!grupos.length) break;
      cascada++;
      aplicarLimpieza(E, grupos, null, cascada).forEach(p => pasos.push(p));
      rellenar(E, pasos);
    }
    return pasos;
  }
  function rellenar(E, pasos) {
    for (let i = 0; i < 12; i++) {
      const movs = caida(E); if (movs.length) pasos.push({ t: 'cae', movs });
      const perg = recogerPerg(E);
      if (perg.length) { pasos.push({ t: 'perg', celdas: perg }); continue; }
      break;
    }
  }

  // ---------- jugadas ----------
  function intercambiable(E, a, b) {
    if (!dentro(E, a.r, a.c) || !dentro(E, b.r, b.c)) return false;
    if (Math.abs(a.r - b.r) + Math.abs(a.c - b.c) !== 1) return false;
    return esMovible(E.P[a.r][a.c]) && esMovible(E.P[b.r][b.c]) && !(E.P[a.r][a.c].hielo > 0) && !(E.P[b.r][b.c].hielo > 0);
  }
  function trocar(E, a, b) { const t = E.P[a.r][a.c]; E.P[a.r][a.c] = E.P[b.r][b.c]; E.P[b.r][b.c] = t; }
  const combinaEspeciales = (p, q) => esGema(p) && esGema(q) && (p.e === 'a' || q.e === 'a' || (p.e && q.e));

  /** ¿Esta permuta hace algo? (sin modificar nada) */
  function valida(E, a, b) {
    if (!intercambiable(E, a, b)) return false;
    const p = E.P[a.r][a.c], q = E.P[b.r][b.c];
    if (combinaEspeciales(p, q)) return true;
    trocar(E, a, b); const ok = buscarGrupos(E).length > 0; trocar(E, a, b);
    return ok;
  }

  function hayJugada(E) {
    for (let r = 0; r < E.h; r++) for (let c = 0; c < E.w; c++) {
      if (c + 1 < E.w && valida(E, { r, c }, { r, c: c + 1 })) return true;
      if (r + 1 < E.h && valida(E, { r, c }, { r: r + 1, c })) return true;
    }
    return false;
  }
  function jugadas(E) {
    const out = [];
    for (let r = 0; r < E.h; r++) for (let c = 0; c < E.w; c++) {
      if (c + 1 < E.w && valida(E, { r, c }, { r, c: c + 1 })) out.push([{ r, c }, { r, c: c + 1 }]);
      if (r + 1 < E.h && valida(E, { r, c }, { r: r + 1, c })) out.push([{ r, c }, { r: r + 1, c }]);
    }
    return out;
  }

  /** Combos de especiales (el jugador intercambió dos piezas y al menos una es especial). Devuelve casillas a limpiar. */
  function efectoCombo(E, a, b) {
    const p = E.P[a.r][a.c], q = E.P[b.r][b.c], out = [{ r: a.r, c: a.c }, { r: b.r, c: b.c }];
    const todas = f => { const l = []; for (let y = 0; y < E.h; y++) for (let x = 0; x < E.w; x++) { const z = E.P[y][x]; if (esGema(z) && f(z)) l.push({ r: y, c: x }); } return l; };
    const arco = p.e === 'a' ? p : q, otro = arco === p ? q : p;
    if (p.e === 'a' || q.e === 'a') {
      // el arcoíris que se gasta deja de ser especial (si no, su efecto suelto limpiaría de más)
      if (otro.e === 'a') { p.e = null; q.e = null; p.t = 0; q.t = 0; return { cel: todas(() => true), bonus: 1500 }; }
      arco.e = null; arco.t = otro.t;
      if (!otro.e) return { cel: out.concat(todas(z => z.t === otro.t)), bonus: 300 };
      // arcoíris + especial: todas las gemas de ese color pasan a ser ese especial y se activan
      const lista = todas(z => z.t === otro.t);
      lista.forEach(z => { const g = E.P[z.r][z.c]; g.e = otro.e === 'b' ? 'b' : (otro.e === 'h' || otro.e === 'v' ? ((z.r + z.c) % 2 ? 'h' : 'v') : otro.e); });
      return { cel: out.concat(lista), bonus: 900 };
    }
    const kind = [p.e, q.e].sort().join('');
    const c = b;
    if (kind === 'hh' || kind === 'hv' || kind === 'vv') { for (let x = 0; x < E.w; x++) out.push({ r: c.r, c: x }); for (let y = 0; y < E.h; y++) out.push({ r: y, c: c.c }); return { cel: out, bonus: 400 }; }
    if (kind === 'bh' || kind === 'bv') { for (let d = -1; d <= 1; d++) { for (let x = 0; x < E.w; x++) out.push({ r: c.r + d, c: x }); for (let y = 0; y < E.h; y++) out.push({ r: y, c: c.c + d }); } return { cel: out, bonus: 700 }; }
    // bomba + bomba: explosión enorme
    for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (Math.abs(y) + Math.abs(x) <= 4) out.push({ r: c.r + y, c: c.c + x });
    return { cel: out, bonus: 900 };
  }

  /** Acción principal. Devuelve {valido, pasos}. Si no es válida no consume movimiento (la pantalla sacude las gemas). */
  function intercambiar(E, a, b) {
    if (E.estado !== 'jugando') return { valido: false, pasos: [] };
    if (!valida(E, a, b)) return { valido: false, pasos: intercambiable(E, a, b) ? [{ t: 'mal', a, b }] : [] };
    const pasos = [{ t: 'swap', a: { r: a.r, c: a.c }, b: { r: b.r, c: b.c } }];
    const p0 = E.P[a.r][a.c], q0 = E.P[b.r][b.c];
    const combo = combinaEspeciales(p0, q0);
    trocar(E, a, b);
    E.movs--; E.jugadas++;
    if (combo) {
      const ef = efectoCombo(E, a, b);
      E.puntos += ef.bonus;
      const ps = resolver(E, [b, a], { forzado: ef.cel, opciones: {} });
      ps.forEach(p => pasos.push(p));
    } else {
      resolver(E, [b, a]).forEach(p => pasos.push(p));
    }
    cerrarTurno(E, pasos);
    return { valido: true, pasos };
  }

  function barajar(E) {
    const celdas = [], piezas = [];
    for (let r = 0; r < E.h; r++) for (let c = 0; c < E.w; c++) { const p = E.P[r][c]; if (esMovible(p)) { celdas.push({ r, c }); piezas.push(p); } }
    for (let intento = 0; intento < 60; intento++) {
      for (let i = piezas.length - 1; i > 0; i--) { const j = entero(E, i + 1); const t = piezas[i]; piezas[i] = piezas[j]; piezas[j] = t; }
      celdas.forEach((q, i) => { E.P[q.r][q.c] = piezas[i]; });
      if (!buscarGrupos(E).length && hayJugada(E)) break;
    }
    return celdas.map(q => { const p = E.P[q.r][q.c]; return { id: p.id, a: { r: q.r, c: q.c }, pieza: copia(p) }; });
  }

  function cerrarTurno(E, pasos) {
    // ¿meta lograda?
    if (metasCumplidas(E)) { E.estado = 'ganado'; return; }
    if (E.movs <= 0) { E.estado = 'perdido'; return; }
    if (!hayJugada(E)) { const movs = barajar(E); pasos.push({ t: 'baraja', movs }); const extra = resolver(E); extra.forEach(p => pasos.push(p)); if (metasCumplidas(E)) E.estado = 'ganado'; }
  }

  // ---------- poderes de los héroes ----------
  function poderListo(E, quien) { return E.estado === 'jugando' && E.cargas[quien] >= CARGA_PODER; }
  /** Sakura: lluvia de kunai sobre toda la fila. Antarez: tajo de fuego 3×3 que rompe sellos de un golpe. */
  function usarPoder(E, quien, r, c) {
    if (!poderListo(E, quien) || !dentro(E, r, c)) return { valido: false, pasos: [] };
    const cel = [];
    if (quien === 'sakura') for (let x = 0; x < E.w; x++) cel.push({ r, c: x });
    else for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) cel.push({ r: r + y, c: c + x });
    const util = cel.filter(q => dentro(E, q.r, q.c));
    E.cargas[quien] = 0;
    const pasos = [{ t: 'poder', quien, r, c, celdas: util }];
    resolver(E, null, { forzado: util, opciones: { rompeTodo: quien === 'antarez', sinAdyacentes: false } }).forEach(p => pasos.push(p));
    cerrarTurno(E, pasos);
    return { valido: true, pasos };
  }

  // ---------- Pergamino del Sensei ----------
  function sabioListo(E) { return E.estado === 'jugando' && E.sabio >= CARGA_SABIO; }
  /** Genera una pregunta con las tablas del nivel. Las que más falló el niño (E.fallos) salen más seguido. */
  function pregunta(E, evitar) {
    const tabs = E.tablas && E.tablas.length ? E.tablas : [2, 3];
    let a, b, intentos = 0;
    do {
      a = tabs[entero(E, tabs.length)]; b = 1 + entero(E, 10); intentos++;
      if (E.fallos && E.fallos.length && azar(E) < 0.35) { const f = E.fallos[entero(E, E.fallos.length)]; a = f[0]; b = f[1]; }
    } while (evitar && evitar === a + 'x' + b && intentos < 10);
    if (azar(E) < 0.5) { const t = a; a = b; b = t; }
    const ans = a * b, op = new Set([ans]);
    const cand = [ans + a, ans - a, ans + b, ans - b, ans + 10, ans - 10, (a + 1) * b, a * (b + 1), (a - 1) * b, a * (b - 1), ans + 1, ans - 1, ans + 2];
    while (op.size < 4 && cand.length) { const x = cand.splice(entero(E, cand.length), 1)[0]; if (x > 0 && x !== ans) op.add(x); }
    let n = 1; while (op.size < 4) op.add(ans + n++);
    const opts = Array.from(op); for (let i = opts.length - 1; i > 0; i--) { const j = entero(E, i + 1); const t = opts[i]; opts[i] = opts[j]; opts[j] = t; }
    return { a, b, ans, opts };
  }
  /** Responder. Acierto: +3 movimientos, un especial en el tablero y un poco de carga a los héroes. Fallo: el pergamino se recarga a medias, sin castigo. */
  function responderSabio(E, ok, a, b) {
    const pasos = [];
    if (ok) {
      E.preguntas.ok++; E.sabio = 0; E.movs += 3;
      E.cargas.sakura = Math.min(CARGA_PODER, E.cargas.sakura + 25); E.cargas.antarez = Math.min(CARGA_PODER, E.cargas.antarez + 25);
      const libres = []; for (let r = 0; r < E.h; r++) for (let c = 0; c < E.w; c++) { const p = E.P[r][c]; if (esGema(p) && !p.e && !(p.hielo > 0)) libres.push({ r, c }); }
      if (libres.length) {
        const q = libres[entero(E, libres.length)], p = E.P[q.r][q.c]; p.e = entero(E, 2) ? 'h' : 'v';
        pasos.push({ t: 'crea', celdas: [{ r: q.r, c: q.c, id: p.id, e: p.e, t: p.t }] });
      }
    } else {
      E.preguntas.mal++; E.sabio = Math.floor(CARGA_SABIO * 0.5);
      E.fallos = E.fallos || []; if (!E.fallos.some(f => f[0] === a && f[1] === b)) E.fallos.push([a, b]);
    }
    return { pasos };
  }
  /** Meta con operación: tocar la meta y acertar revela el número (la meta se cumple igual aunque no la contestes). */
  function metaProducto(o) { return o.mult ? o.mult[0] * o.mult[1] : o.n; }

  // ---------- metas ----------
  function progreso(E) {
    return E.obj.map(o => {
      let actual = 0, meta = 0;
      if (o.k === 'puntos') { actual = E.puntos; meta = o.n; }
      else if (o.k === 'gema') { actual = E.cuenta[o.t]; meta = metaProducto(o); }
      else if (o.k === 'losas') { let rest = 0; for (let r = 0; r < E.h; r++) for (let c = 0; c < E.w; c++) if (E.losa[r][c] > 0) rest++; actual = E.losasIni - rest; meta = E.losasIni; }
      else if (o.k === 'perg') { actual = E.colect; meta = o.n || E.pergIni; }
      else if (o.k === 'piedras') { actual = E.piedras; meta = o.n || E.piedrasIni; }
      else if (o.k === 'hielos') { actual = E.hielos; meta = o.n || E.hieloIni; }
      else if (o.k === 'especiales') { actual = E.especiales; meta = o.n; }
      else if (o.k === 'cascada') { actual = E.mejorCascada; meta = o.n; }
      return { k: o.k, t: o.t, mult: o.mult || null, actual: Math.min(actual, meta), meta, hecho: actual >= meta };
    });
  }
  function metasCumplidas(E) { return progreso(E).every(p => p.hecho); }
  function estrellas(E) {
    if (E.estado !== 'ganado') return 0;
    const bonus = E.movs * 300, tot = E.puntos + bonus;
    return tot >= E.estrellas[2] ? 3 : tot >= E.estrellas[1] ? 2 : 1;
  }
  function bonusFinal(E) { return E.estado === 'ganado' ? E.movs * 300 : 0; }

  // ---------- ayuda / bot ----------
  function clonar(E) {
    const C = Object.assign({}, E);
    C.muro = E.muro; C.P = E.P.map(f => f.map(p => (p ? Object.assign({}, p) : null))); C.losa = E.losa.map(f => f.slice());
    C.cuenta = E.cuenta.slice(); C.cargas = Object.assign({}, E.cargas); C.obj = E.obj; C.preguntas = Object.assign({}, E.preguntas);
    C.fallos = E.fallos ? E.fallos.slice() : E.fallos;
    return C;
  }
  /** Mejor jugada según lo que más ayuda a las metas (sirve como pista y como bot de pruebas). */
  function mejorJugada(E) {
    let mejor = null, valor = -1;
    jugadas(E).forEach(j => {
      const C = clonar(E); C.sem = (E.sem ^ 0x5bd1e995) + valor * 7 + j[0].r * 31 + j[0].c * 17;   // no "adivina" el relleno real
      const r = intercambiar(C, j[0], j[1]); if (!r.valido) return;
      const pr = progreso(C), pr0 = progreso(E);
      let v = (C.puntos - E.puntos) / 100;
      pr.forEach((p, i) => { if (p.k !== 'puntos') v += (p.actual - pr0[i].actual) * (p.k === 'cascada' ? 40 : 12); });
      if (C.estado === 'ganado') v += 1e4;
      v += azar(E) * 0.5;
      if (v > valor) { valor = v; mejor = j; }
    });
    return mejor;
  }

  return {
    CARGA_SABIO, CARGA_PODER, COLORES_SAKURA, COLORES_ANTAREZ,
    crear, buscarGrupos, intercambiar, valida, hayJugada, jugadas, mejorJugada, barajar, clonar,
    usarPoder, poderListo, sabioListo, pregunta, responderSabio, metaProducto, progreso, metasCumplidas, estrellas, bonusFinal,
    dentro, esGema, esMovible
  };
});
