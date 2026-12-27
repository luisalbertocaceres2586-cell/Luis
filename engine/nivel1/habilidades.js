/* Habilidades ninja del Nivel 1 — Fase 1 "Sentirse ninja".
 *
 * Seis habilidades que el jugador desbloquea con pergaminos y ELIGE en qué orden:
 *   💨 Dash          SHIFT (o V / L)   impulso rápido, invulnerable mientras dura. 1 en el aire hasta tocar suelo/pared/rebotar.
 *   🌀 Doble salto   ESPACIO en el aire un segundo salto.
 *   🪂 Planeo        mantén ESPACIO al caer: caes despacio y llegas más lejos.
 *   🧗 Pared         empuja contra una pared de bambú o piedra al caer: te agarras; ESPACIO salta de ella.
 *   ⚔️ Tajo aéreo    en el aire, ↓ + C: tajo hacia abajo; rebotas sobre enemigos y trampas de kunai.
 *   🪝 Gancho        mantén G (o E) cerca de una argolla ◎: te balanceas; ← → impulsan; suelta (o salta) para salir volando.
 *
 * Este archivo trae la lógica y el dibujo. motor.js solo llama a unos ganchos (N1hab.antes, despuesGravedad, pulsar...).
 * La parte "pura" (umbrales, argollas, física de la cuerda) no usa el navegador y se prueba en Node.
 * Las habilidades NO son obligatorias: el nivel se puede terminar sin ninguna; sirven para ir más rápido,
 * alcanzar tesoros (chimeneas de bambú) y tener más control sobre lo que pasa. */
(/** @param {any} root @param {(...deps: any[]) => any} factory */ function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api; else root.N1hab = api;
})(typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const G = 560;

  const DEFS = [
    { id: 'dash', icono: '💨', nombre: 'DASH NINJA', tecla: 'SHIFT', teclas: ['SHIFT'], desc: 'Te lanzas en línea recta y NADA te puede herir mientras dura. En el aire solo una vez hasta tocar suelo.' },
    { id: 'doble', icono: '🌀', nombre: 'DOBLE SALTO', tecla: '2×ESP', teclas: ['ESPACIO', 'ESPACIO'], desc: 'Un segundo salto en el aire. Se recarga al tocar suelo o pared, o al rebotar.' },
    { id: 'planeo', icono: '🪂', nombre: 'PLANEO', tecla: 'ESP…', teclas: ['ESPACIO (mantener)'], desc: 'Mantén ESPACIO mientras caes: bajas despacio y llegas mucho más lejos.' },
    { id: 'pared', icono: '🧗', nombre: 'AGARRE DE PARED', tecla: '← →', teclas: ['← →', 'ESPACIO'], desc: 'Empuja contra una pared al caer para agarrarte y deslizarte. ESPACIO salta de la pared. ¡Hay tesoros arriba de las chimeneas de bambú!' },
    { id: 'tajoAereo', icono: '⚔️', nombre: 'TAJO AÉREO', tecla: '↓+C', teclas: ['↓', 'C'], desc: 'En el aire, mantén ↓ y pulsa C: tajo hacia abajo. ¡Rebotas sobre enemigos y trampas de kunai!' },
    { id: 'gancho', icono: '🪝', nombre: 'GANCHO', tecla: 'G', teclas: ['G (mantener)'], desc: 'Mantén G cerca de una argolla ◎ y balancéate. ← → te impulsan; suelta o salta para salir volando.' }
  ];
  // pergaminos ACUMULADOS en el perfil (suman de partida en partida) para ganar la 1.ª, 2.ª, 3.ª... habilidad.
  // Cada nivel trae ~120-150: la 1.ª llega a un tercio del primer nivel, la 2.ª al final de él y las 6 piden unas cinco partidas completas.
  const UMBRALES = [45, 110, 200, 320, 460, 620];
  // P0 = valores base. P = base + las mejoras que tenga el jugador (aplicarNiveles); el resto del archivo lee siempre P.
  const P0 = {
    dashT: .16, dashV: 1020, dashCd: .5, invExtra: .12, dashAire: 1,
    saltoDoble: -830, saltosExtra: 0, planeoVy: 150, planeoTope: 430, planeoIman: 0, paredVy: 130, paredSaltoVy: -870, paredSaltoVx: 440, bloqueoPared: .2, graciaPared: .14,
    ganchoRango: 560, ganchoMin: 140, ganchoVmax: 1150, bombeo: 1500, ganchoSalto: 380, pogoVy: -880, pogoInv: 0, tajoAncho: 180
  };
  const P = Object.assign({}, P0);
  const DASH_KEYS = ['ShiftLeft', 'ShiftRight', 'KeyV', 'KeyL'], GANCHO_KEYS = ['KeyG', 'KeyE'];

  // =================== parte pura (se prueba en Node) ===================
  const umbral = n => (n < UMBRALES.length ? UMBRALES[n] : Infinity);

  // ---------- mejoras: cada poder se mejora 3 veces gastando SELLOS 🔱 (jefe, tesoros secretos y preguntas a la primera) ----------
  // La 3.ª mejora, además, pide una prueba de maestría: usar bien el poder. Los efectos son pequeños a propósito.
  const COSTO_MEJORA = [1, 2, 3];
  const MEJORAS = {
    dash: [{ txt: '+15 % de distancia', mod: { dashV: 1173 } }, { txt: 'Se recarga más rápido (0,5 s → 0,35 s)', mod: { dashCd: .35 } }, { txt: '¡2 dashes seguidos en el aire!', mod: { dashAire: 2 } }],
    doble: [{ txt: '+8 % de altura', mod: { saltoDoble: -895 } }, { txt: '+15 % de altura', mod: { saltoDoble: -955 } }, { txt: 'Un tercer salto corto en el aire', mod: { saltosExtra: 1 } }],
    planeo: [{ txt: 'Caes más despacio', mod: { planeoVy: 120 } }, { txt: '+15 % de velocidad al planear', mod: { planeoTope: 495 } }, { txt: 'Atrae los pergaminos cercanos mientras planeas', mod: { planeoIman: 170 } }],
    pared: [{ txt: 'Te deslizas más lento', mod: { paredVy: 95 } }, { txt: 'Salto de pared más fuerte', mod: { paredSaltoVy: -930, paredSaltoVx: 480 } }, { txt: 'Te quedas agarrado sin resbalar', mod: { paredVy: 0, graciaPared: .18 } }],
    tajoAereo: [{ txt: 'Rebote más alto', mod: { pogoVy: -950 } }, { txt: 'El tajo cubre más ancho', mod: { tajoAncho: 250 } }, { txt: 'Rebote potente + medio segundo de invulnerabilidad', mod: { pogoVy: -1010, pogoInv: .45 } }],
    gancho: [{ txt: '+10 % de alcance', mod: { ganchoRango: 615 } }, { txt: 'Más impulso al balancearte', mod: { bombeo: 1750 } }, { txt: 'Sales lanzado con más fuerza al soltar', mod: { ganchoSalto: 520, ganchoVmax: 1300 } }]
  };
  const MAESTRIA = { dash: { meta: 10, txt: 'esquivar 10 peligros con el dash' }, doble: { meta: 30, txt: 'dar 30 dobles saltos' }, planeo: { meta: 60, txt: 'planear 60 segundos' },
    pared: { meta: 25, txt: 'hacer 25 saltos de pared' }, tajoAereo: { meta: 15, txt: 'rebotar 15 veces con el tajo' }, gancho: { meta: 20, txt: 'engancharte 20 veces' } };
  const SELLOS = { jefe: 2, secreto: 1, aPrimera: 1, cadaAPrimera: 4 };   // 2 por vencer al jefe · 1 por tesoro secreto · 1 por cada 4 preguntas a la primera

  // progreso que se guarda en el perfil (perfil.poderes): poderes ganados, mejoras de cada uno, sellos, pergaminos acumulados y práctica de cada poder
  const progresoNuevo = () => ({ tiene: {}, orden: [], mejoras: {}, sellos: 0, pergTotal: 0, mae: {} });
  function normalizarProg(x) {
    const p = progresoNuevo(); if (!x || typeof x !== 'object') return p;
    (Array.isArray(x.orden) ? x.orden : []).forEach(id => { if (DEFS.some(d => d.id === id) && !p.tiene[id]) { p.tiene[id] = true; p.orden.push(id); } });
    DEFS.forEach(d => { const u = x.mejoras ? Math.floor(+x.mejoras[d.id]) : 0, m = x.mae ? Math.floor(+x.mae[d.id]) : 0; if (p.tiene[d.id] && u > 0) p.mejoras[d.id] = Math.min(3, u); if (m > 0) p.mae[d.id] = m; });
    p.sellos = Math.max(0, Math.floor(+x.sellos) || 0); p.pergTotal = Math.max(0, Math.floor(+x.pergTotal) || 0); return p;
  }
  const nivelMejora = (pr, id) => (pr.mejoras && pr.mejoras[id]) || 0;
  const tierIcono = u => (u >= 3 ? 'iii' : u === 2 ? 'ii' : 'i');   // arte del icono: hoja de nivel I, II o III
  /* P = base + todas las mejoras compradas (se llama al empezar y cada vez que se compra una) */
  function aplicarNiveles(mejoras) { Object.assign(P, P0); DEFS.forEach(d => { const u = (mejoras && mejoras[d.id]) || 0; for (let k = 0; k < u; k++) Object.assign(P, MEJORAS[d.id][k].mod); }); }
  /* ¿se puede comprar la siguiente mejora de `id`? `uso` = lo practicado con ese poder (la 3.ª mejora exige la prueba de maestría) */
  function puedeMejorar(pr, id, uso) {
    if (!pr.tiene[id]) return { ok: false, motivo: 'Aún no tienes este poder' };
    const u = nivelMejora(pr, id); if (u >= 3) return { ok: false, motivo: 'Poder al máximo' };
    const c = COSTO_MEJORA[u]; if (pr.sellos < c) return { ok: false, motivo: 'Te ' + (c - pr.sellos > 1 ? 'faltan ' : 'falta ') + (c - pr.sellos) + ' sello' + (c - pr.sellos > 1 ? 's' : '') };
    if (u === 2 && (uso || 0) < MAESTRIA[id].meta) return { ok: false, motivo: 'Prueba de maestría: ' + MAESTRIA[id].txt + ' (' + Math.floor(uso || 0) + '/' + MAESTRIA[id].meta + ')' };
    return { ok: true, costo: c };
  }
  function comprarMejora(pr, id, uso) {
    const r = puedeMejorar(pr, id, uso); if (!r.ok) return r;
    pr.sellos -= r.costo; pr.mejoras[id] = nivelMejora(pr, id) + 1; return { ok: true, costo: r.costo, nivel: pr.mejoras[id] };
  }
  const hash = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

  /* Argollas del gancho de un nivel: una en medio de cada hueco ancho y "ramas" cada ~1100 px.
   * Nunca dentro de la arena del jefe, de las emboscadas ni de las puertas de acertijo (para no poder esquivar un reto). */
  function anclas(N) {
    const veto = [];
    (N.elem || []).forEach(t => { if (typeof t.x0 !== 'number') return; if (t.t === 'jefe') veto.push([t.x0 - 300, t.x1 + 300]); else if (t.t === 'emb') veto.push([t.x0 - 150, t.x1 + 150]); });
    (N.est || []).forEach(e => veto.push([e.x0 - 120, e.x0 + (e.ancho || 0) + 120]));
    const fin = N.meta ? N.meta.x : 1e9, out = [];
    const poner = (x, y, tipo) => { if (x < 300 || x > fin - 300 || veto.some(v => x >= v[0] && x <= v[1]) || out.some(a => Math.abs(a.x - x) < 380)) return; out.push({ x: Math.round(x), y, tipo }); };
    (N.gaps || []).forEach((g, i) => { if (g.x1 - g.x0 >= 220) poner((g.x0 + g.x1) / 2, G - 300 - Math.round(hash(i) * 50), 'hueco'); });
    for (let x = 900, i = 0; x < fin - 400; x += 1050 + Math.round(hash(i + 50) * 500), i++) poner(x, G - 290 - Math.round(hash(i + 90) * 90), 'rama');
    return out.sort((a, b) => a.x - b.x);
  }
  /* La argolla que el gancho agarraría desde (hx, hy): arriba del héroe, a menos de `rango`, mejor si está hacia donde mira. */
  function elegirAncla(lista, hx, hy, dir, rango) {
    let mejor = null, ms = Infinity;
    for (const a of lista) {
      const dx = a.x - hx; if (dx > rango || dx < -rango) continue;
      const dy = a.y - hy; if (dy > -60) continue;
      const d = Math.hypot(dx, dy); if (d > rango || d < P.ganchoMin * .6) continue;
      const sc = d + (dx * dir < 0 ? 140 : 0); if (sc < ms) { ms = sc; mejor = a; }
    }
    return mejor;
  }
  /* Un paso de la cuerda: si el siguiente punto queda más lejos de la argolla que el largo L, se proyecta sobre el círculo
   * y la velocidad se corrige (así se conserva el movimiento de péndulo). */
  function restringirCuerda(px, py, vx, vy, dt, ax, ay, L, vmax) {
    let nx = px + vx * dt, ny = py + vy * dt; const dx = nx - ax, dy = ny - ay, d = Math.hypot(dx, dy);
    if (d > L) { nx = ax + dx / d * L; ny = ay + dy / d * L; vx = (nx - px) / dt; vy = (ny - py) / dt; }
    const v = Math.hypot(vx, vy); if (v > vmax) { vx *= vmax / v; vy *= vmax / v; }
    return { vx, vy };
  }
  const rectTajo = (h, base) => (h.tajoAbajo ? { x: h.x - P.tajoAncho / 2, y: h.y - 30, w: P.tajoAncho, h: 175 } : base);

  // =================== navegador ===================
  const core = () => (typeof window !== 'undefined' ? window.N1core : null);
  const S = () => { const c = core(); return c && c.S ? c.S() : null; };
  const keysDe = () => core().keys;
  const salto = () => { const K = keysDe(); return K.Space || K.ArrowUp || K.KeyW; };

  // ---------- progreso guardado: en el perfil (perfil.poderes) o, sin perfil, en este navegador ----------
  let PROG = progresoNuevo(), PERFIL_ID = null;
  const hayPerfiles = () => typeof window !== 'undefined' && window.Perfiles;
  function leerProg(perfil) {
    try {
      if (perfil && hayPerfiles()) { const pf = window.Perfiles.obtener(perfil.id); return normalizarProg(pf && pf.poderes); }
      if (typeof localStorage !== 'undefined') { const t = localStorage.getItem('n1_poderes'); return normalizarProg(t ? JSON.parse(t) : null); }
    } catch (e) { }
    return progresoNuevo();
  }
  function escribirProg() {
    try {
      if (PERFIL_ID && hayPerfiles()) window.Perfiles.actualizar(PERFIL_ID, pf => { pf.poderes = PROG; });
      else if (typeof localStorage !== 'undefined') localStorage.setItem('n1_poderes', JSON.stringify(PROG));
    } catch (e) { }
  }
  // lo practicado con cada poder = lo ya guardado + lo de esta partida (para la prueba de maestría de la 3.ª mejora)
  const usoPoder = (A, id) => (id === 'dash' ? A.maeD : id === 'doble' ? A.doble.usos : id === 'planeo' ? Math.floor(A.planeoSeg) : id === 'pared' ? A.pared.usos : id === 'tajoAereo' ? A.pogos : A.gancho.usos);
  const usoTotal = (A, id) => (PROG.mae[id] || 0) + usoPoder(A, id) - (A.maeBase[id] || 0);
  /* guarda pergaminos acumulados y práctica (se puede llamar las veces que sea: nunca cuenta dos veces) */
  function guardarPartida() {
    const s = S(), A = s && s.hab; if (!A) return;
    PROG.pergTotal = Math.max(PROG.pergTotal, A.pergBase + s.pergaminos);
    DEFS.forEach(d => { if (PROG.tiene[d.id]) { PROG.mae[d.id] = usoTotal(A, d.id); A.maeBase[d.id] = usoPoder(A, d.id); } });
    escribirProg();
  }
  /* sellos 🔱: los pide el motor al vencer al jefe, abrir un tesoro secreto o acertar 4 preguntas a la primera */
  function sello(n, motivo) {
    const s = S(), A = s && s.hab; if (!A) return;
    PROG.sellos += n; A.sellosRun += n; guardarPartida();
    core().texto(s.h.x, s.h.y - 125, '+' + n + ' 🔱' + (motivo ? ' ' + motivo : ''), '#7dffcf'); core().chispas(s.h.x, s.h.y - 90, 14, '#7dffcf');
  }
  function aPrimera(n) { if (n > 0 && n % SELLOS.cadaAPrimera === 0) sello(SELLOS.aPrimera, 'A LA PRIMERA'); }
  const resumen = () => { const s = S(), A = s && s.hab; return { sellosRun: A ? A.sellosRun : 0, sellos: PROG.sellos, pergTotal: PROG.pergTotal }; };

  function crearEstado() {
    return {
      tiene: {}, orden: [], eligiendo: false, panel: null, tac: null, dojo: null, pergBase: 0, sellosRun: 0, maeD: 0, maeBase: {}, invP: 0,
      invT: 0, esqCd: 0, pogoCd: 0, pogos: 0, estela: [], anclas: [], cand: null, sinAncla: -9,
      dash: { t: 0, cd: 0, dir: 1, usado: false, aire: 0, usos: 0 }, doble: { usado: false, n: 0, usos: 0 }, planeando: false, planeoSeg: 0,
      pared: { lado: 0, gracia: 0, lock: 0, cling: false, usos: 0 }, gancho: { on: false, ax: 0, ay: 0, L: 0, cd: 0, t: 0, usos: 0 }
    };
  }
  function iniciar(sx, o) {
    const A = sx.hab = crearEstado(); A.anclas = anclas(sx.N);
    PERFIL_ID = (sx.perfil && sx.perfil.id) || null; PROG = leerProg(sx.perfil); A.pergBase = PROG.pergTotal; aplicarNiveles(PROG.mejoras);
    PROG.orden.forEach(id => { A.tiene[id] = true; A.orden.push(id); });   // los poderes ya ganados en partidas anteriores
    let ids = (o && o.habilidades) || null;
    if (!ids && typeof location !== 'undefined') { const m = /[?&]hab=([^&]+)/.exec(location.search); if (m) ids = decodeURIComponent(m[1]).split(','); }   // ?hab=todas  ·  ?hab=dash,gancho  (pruebas)
    if (ids && ids[0] === 'todas') ids = DEFS.map(d => d.id);
    (ids || []).forEach(id => { if (DEFS.some(d => d.id === id) && !A.tiene[id]) { A.tiene[id] = true; A.orden.push(id); } });
    botones();
  }

  // ---------- consultas del mundo ----------
  /* ¿hay una pared agarrable pegada al héroe? -1 = a su izquierda, 1 = a su derecha, 0 = ninguna */
  function tocaPared(s) {
    const h = s.h;
    for (const m of s.N.muros) {
      if (!core().muroSolido(m) || (m.tipo !== 'escalada' && m.tipo !== 'muro')) continue;     // las rejas y los sellos no se escalan
      if (!(h.y - h.h < m.y + m.h - 6 && h.y - 6 > m.y)) continue;
      if (h.x > m.x + m.w / 2 && Math.abs((h.x - h.w / 2) - (m.x + m.w)) <= 5) return -1;
      if (h.x < m.x + m.w / 2 && Math.abs((h.x + h.w / 2) - m.x) <= 5) return 1;
    }
    return 0;
  }
  /* distancia hasta el suelo o plataforma que tiene debajo (para no gastar el doble salto justo antes de aterrizar) */
  function distSuelo(s) {
    const h = s.h; let d = Infinity;
    for (const g of s.N.suelo) if (h.x >= g.x0 - 8 && h.x <= g.x1 + 8 && h.y <= G + 6) d = Math.min(d, G - h.y);
    for (const p of s.N.plat) { if (p.estado === 'caida') continue; const top = window.N1core && window.N1core.alturaPlat ? window.N1core.alturaPlat(p, h.x) : (p.Y !== undefined ? p.Y : p.y) + (p.cy || 0); if (h.x + h.w / 2 > (p.X !== undefined ? p.X : p.x) + 6 && h.x - h.w / 2 < (p.X !== undefined ? p.X : p.x) + p.w - 6 && top >= h.y - 4) d = Math.min(d, top - h.y); }
    return d;
  }
  const recargar = A => { A.doble.usado = false; A.doble.n = 0; A.dash.usado = false; A.dash.aire = 0; };

  // ---------- acciones ----------
  function intentarDash() {
    const s = S(), A = s && s.hab; if (!A || !A.tiene.dash || s.fin || s.pausa || s.eligiendo) return;
    const h = s.h; if (A.dash.cd > 0 || h.aturdido > 0 || h.muerto > 0 || (!h.suelo && A.dash.usado)) return;
    const K = keysDe(), d = (K.ArrowRight || K.KeyD ? 1 : 0) - (K.ArrowLeft || K.KeyA ? 1 : 0);
    soltarGancho(); s.apunta = null;
    A.dash.dir = d || h.dir; A.dash.t = P.dashT; A.dash.cd = P.dashCd; A.dash.usos++; if (!h.suelo) { A.dash.aire++; A.dash.usado = A.dash.aire >= P.dashAire; }
    A.invT = P.dashT + P.invExtra; h.dir = A.dash.dir; core().chispas(h.x, h.y - 40, 10, '#9fe8ff');
  }
  function intentarGancho() {
    const s = S(), A = s && s.hab; if (!A || !A.tiene.gancho || A.gancho.on || A.gancho.cd > 0 || s.fin || s.pausa || s.eligiendo) return;
    const h = s.h; if (h.aturdido > 0 || h.muerto > 0) return;
    const a = elegirAncla(A.anclas, h.x, h.y - 70, h.dir, P.ganchoRango);
    if (!a) { if (s.t - A.sinAncla > 1.6) { A.sinAncla = s.t; core().texto(h.x, h.y - 175, 'Busca una argolla ◎', '#ffe27a'); } return; }
    const g = A.gancho; g.on = true; g.ax = a.x; g.ay = a.y; g.L = Math.max(P.ganchoMin, Math.hypot(a.x - h.x, a.y - (h.y - 70))); g.t = 0; g.usos++; A.dash.t = 0;
    core().chispas(a.x, a.y, 10, '#ffe27a');
  }
  function soltarGancho(conSalto) {
    const s = S(), A = s && s.hab; if (!A || !A.gancho.on) return;
    A.gancho.on = false; A.gancho.cd = .22; recargar(A);
    if (conSalto) { s.h.vy -= P.ganchoSalto; s.h.cortado = true; }
  }
  function pogo() {
    const s = S(), A = s.hab, h = s.h; if (A.pogoCd > 0) return;
    h.vy = P.pogoVy; h.suelo = false; h.cortado = true; h.tajoAbajo = false; recargar(A); A.pogoCd = .15; A.pogos++; if (P.pogoInv) A.invP = Math.max(A.invP, P.pogoInv); s.shake = Math.max(s.shake, .08);
    core().chispas(h.x, h.y + 10, 14, '#fff6c2'); core().texto(h.x, h.y - 145, '¡REBOTE!', '#fff6c2');
  }
  function pulsar(code) {
    if (DASH_KEYS.indexOf(code) >= 0) intentarDash(); else if (GANCHO_KEYS.indexOf(code) >= 0) intentarGancho();
  }
  function soltar(code) { if (GANCHO_KEYS.indexOf(code) >= 0) soltarGancho(); }

  // ---------- ganchos que motor.js llama cada paso ----------
  function antes(dt, dirIn) {
    const s = S(), h = s.h, A = s.hab, res = { skipMove: false, skipGrav: false, tope: 0 };
    if (!A) return res;
    const dec = k => Math.max(0, k - dt);
    A.invT = dec(A.invT); A.dash.cd = dec(A.dash.cd); A.gancho.cd = dec(A.gancho.cd); A.pogoCd = dec(A.pogoCd); A.esqCd = dec(A.esqCd); A.invP = dec(A.invP);
    A.pared.gracia = dec(A.pared.gracia); A.pared.lock = dec(A.pared.lock); A.estela = A.estela.filter(e => (e.t -= dt) > 0);
    if (h.atk <= 0) h.tajoAbajo = false;
    if (h.suelo) { recargar(A); A.pared.lado = 0; A.pared.gracia = 0; }
    A.planeando = false; A.pared.cling = false;
    if (h.aturdido > 0) { soltarGancho(); A.dash.t = 0; return res; }
    A.cand = A.tiene.gancho && !A.gancho.on ? elegirAncla(A.anclas, h.x, h.y - 70, h.dir, P.ganchoRango) : null;

    if (A.dash.t > 0) {                                           // --- dash: línea recta, sin gravedad, invulnerable
      A.dash.t -= dt; h.vx = A.dash.dir * P.dashV; h.vy = 0; h.dir = A.dash.dir;
      A.estela.push({ x: h.x, y: h.y, dir: h.dir, t: .22 }); if (A.dash.t <= 0) h.vx = A.dash.dir * 420;
      res.skipMove = res.skipGrav = true; return res;
    }
    if (A.tiene.pared && !h.suelo && !A.gancho.on) {              // --- pared: agarre, deslizar y salto
      const lado = tocaPared(s);
      if (lado && dirIn === lado && h.vy >= -50) {
        A.pared.cling = true; A.pared.lado = lado; A.pared.gracia = P.graciaPared; h.dir = lado; recargar(A);
        if (Math.floor(s.t * 12) !== Math.floor((s.t - dt) * 12)) core().chispas(h.x + lado * 17, h.y - 30, 2, '#cbbfa0');
      }
      if (A.pared.gracia > 0 && h.buffer > 0) {
        const l = A.pared.lado; h.vy = P.paredSaltoVy; h.vx = -l * P.paredSaltoVx; h.dir = -l; h.buffer = 0; h.cortado = true; h.suelo = false;
        A.pared.lock = P.bloqueoPared; A.pared.gracia = 0; A.pared.cling = false; A.pared.usos++; recargar(A); core().chispas(h.x + l * 17, h.y - 40, 8, '#cbbfa0');
      }
    }
    if (A.pared.lock > 0) res.skipMove = true;                    // justo tras saltar de la pared se conserva el impulso
    if (A.tiene.doble && !h.suelo && h.coyote <= 0 && h.buffer > 0 && !A.doble.usado && !s.apunta && !A.gancho.on && A.pared.gracia <= 0 && !(h.vy > 0 && distSuelo(s) < 40)) {
      h.vy = A.doble.n === 0 ? P.saltoDoble : P.saltoDoble * .72; h.buffer = 0; h.cortado = false; h.saltoT = 0; A.doble.n++; A.doble.usado = A.doble.n >= 1 + P.saltosExtra; A.doble.usos++;
      for (let i = 0; i < 6; i++) s.part.push({ x: h.x + (i - 2.5) * 10, y: h.y, vx: (i - 2.5) * 60, vy: 40 + Math.random() * 60, t: .35, col: '#cfe8ff', r: 4 });
    }
    if (A.gancho.on) {                                            // --- gancho: balanceo (la cuerda se aplica después de la gravedad)
      res.skipMove = true;
      if (dirIn) { h.vx += dirIn * P.bombeo * dt; h.dir = dirIn; }
      if (h.suelo) h.vx *= .88;
      if (h.buffer > 0) { h.buffer = 0; soltarGancho(true); }
    } else if (A.tiene.planeo && !h.suelo && h.vy > 40 && salto() && !A.pared.cling && !s.apunta) { A.planeando = true; A.planeoSeg += dt; res.tope = P.planeoTope; if (P.planeoIman) imantar(s, dt); }
    return res;
  }
  /* mejora III del planeo: los pergaminos cercanos vuelan hacia el héroe (el motor los recoge igual que siempre al tocarlo) */
  function imantar(s, dt) {
    const h = s.h, r = P.planeoIman;
    for (const i of s.items) {
      if (i.tomado || (i.tipo && i.tipo !== 'pergamino')) continue;
      const dx = h.x - i.x, dy = (h.y - 60) - i.y, d = Math.hypot(dx, dy); if (d < r && d > 8) { i.x += dx / d * 420 * dt; i.y += dy / d * 420 * dt; }
    }
  }
  function despuesGravedad(dt) {
    const s = S(), h = s.h, A = s.hab; if (!A) return;
    const g = A.gancho;
    if (g.on) { g.t += dt; const r = restringirCuerda(h.x, h.y - 70, h.vx, h.vy, dt, g.ax, g.ay, g.L, P.ganchoVmax); h.vx = r.vx; h.vy = r.vy; if (Math.abs(h.vx) > 30) h.dir = h.vx > 0 ? 1 : -1; }
    else if (A.planeando) h.vy = Math.min(h.vy, P.planeoVy);
    if (A.pared.cling && h.vy > P.paredVy) h.vy = P.paredVy;
  }
  function alTajo() { const s = S(), h = s.h; h.tajoAbajo = !!(s.hab && s.hab.tiene.tajoAereo && !h.suelo && (keysDe().ArrowDown || keysDe().KeyS)); }
  function despuesTajo() {
    const s = S(), A = s.hab, h = s.h; if (!A || !h.tajoAbajo || !s.tajo || A.pogoCd > 0) return;
    for (const z of s.N.haz) if (core().cruza(s.tajo, { x: z.x, y: z.y, w: z.w, h: z.h })) { pogo(); return; }
  }
  function alGolpear(via) { const s = S(); if (s && s.hab && via === 'tajo' && s.h.tajoAbajo) pogo(); }
  function invulnerable() {
    const s = S(), A = s && s.hab; if (!A) return false;
    if (A.invT > 0) { if (A.esqCd <= 0) { A.esqCd = .5; A.maeD++; core().texto(s.h.x, s.h.y - 155, '¡ESQUIVA!', '#9fe8ff'); } return true; }   // cada esquiva con dash cuenta para la maestría
    return A.invP > 0;   // el rebote potente del tajo también protege un momento
  }
  function alDanio() { const s = S(), A = s && s.hab; if (!A) return; soltarGancho(); A.dash.t = 0; }
  function alReaparecer() { const s = S(), A = s && s.hab; if (!A) return; soltarGancho(); A.dash.t = 0; A.invT = 0; A.planeando = false; A.pared.cling = false; A.pared.gracia = 0; recargar(A); }
  /* ¿ya tiene los pergaminos acumulados (de partidas anteriores + esta) para ganar otro poder? */
  const tocaPoder = (A, s) => A.orden.length < DEFS.length && A.pergBase + s.pergaminos >= umbral(A.orden.length);
  function revisar() {
    const s = S(), A = s && s.hab; if (!A || A.eligiendo || s.fin || !tocaPoder(A, s)) return;
    abrirPanel();
  }

  // =================== panel para elegir habilidad ===================
  // arte de la ventana (hojas recortadas en assets/ui/habilidades/); si una imagen no carga, se ve el emoji de siempre
  const UIH = 'assets/ui/habilidades/';
  // rutas completas de lo que usa la ventana (sirve para precargarlas y para que el precache offline las vea)
  const ARTE_PANEL = ['assets/ui/habilidades/banner.webp', 'assets/ui/habilidades/tecla.webp', 'assets/ui/habilidades/pergamino.webp', 'assets/ui/habilidades/marco_normal.webp', 'assets/ui/habilidades/marco_sel.webp',
    'assets/ui/habilidades/i_dash.webp', 'assets/ui/habilidades/i_doble.webp', 'assets/ui/habilidades/i_planeo.webp', 'assets/ui/habilidades/i_pared.webp', 'assets/ui/habilidades/i_tajoAereo.webp', 'assets/ui/habilidades/i_gancho.webp'];
  let arteListo = false;
  function precargarArte() { if (arteListo || typeof Image === 'undefined') return; arteListo = true; ARTE_PANEL.forEach(f => { try { new Image().src = f; } catch (e) { } }); }
  if (typeof window !== 'undefined' && typeof setTimeout === 'function' && typeof Image !== 'undefined') setTimeout(precargarArte, 3000);
  const CSS = `.n1HabW{--bh:clamp(60px,10.5vh,90px);--cw:clamp(84px,min(22vw,25vh),180px)}
.n1HabBan{box-sizing:border-box;height:var(--bh);width:min(620px,94%);margin:0 auto 4px;display:flex;align-items:center;justify-content:center;border:0 solid transparent;border-image:url(${UIH}banner.webp) 0 56 fill/0 calc(var(--bh)*.315) stretch}
.n1HabW .n1HabBan h2{margin:0;padding:0 2px;color:#5a2a06;text-shadow:0 1px 0 #ffe9b0;font-size:clamp(9px,1.9vw,16px);line-height:1.3}
.n1HabW p.n1HabInfo{display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap}.n1HabPerg{height:1.9em;width:auto;vertical-align:middle}
.n1HabGrid{display:grid;grid-template-columns:repeat(3,var(--cw));justify-content:center;gap:clamp(6px,1.6vh,14px) clamp(8px,2.4vw,26px);margin:12px 0 8px}
.n1HabCard.n1Op{display:flex;flex-direction:column;align-items:center;gap:4px;padding:0;border:0;background:none;border-radius:10px;text-align:center;font-size:inherit;line-height:1.4;-webkit-tap-highlight-color:transparent}
.n1HabCard.n1Op:hover,.n1HabCard.n1Op:focus{background:none;border:0}
.n1HabMarco{position:relative;display:block;width:100%;aspect-ratio:340/311;transition:transform .15s}
.n1HabMarco img{position:absolute;display:block;pointer-events:none;user-select:none;-webkit-user-drag:none}
.n1HabMarco .mk{left:0;top:0;width:100%;height:100%}
.n1HabMarco .ms{left:-2.4%;top:-9.3%;width:103.2%;height:120.6%;opacity:0;transition:opacity .15s}
.n1HabMarco .ic{left:22%;top:25%;width:56%;height:50%;object-fit:contain;filter:drop-shadow(0 3px 3px rgba(0,0,0,.45))}
.n1HabMarco .emo{position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);font-size:clamp(26px,5vw,44px);text-align:center}
.n1HabMarco .num{position:absolute;left:6%;top:4%;min-width:1.7em;padding:.15em .3em;border-radius:50%;background:#ffc93c;color:#4a2a00;font-size:clamp(8px,1.4vw,11px);line-height:1.2;box-shadow:0 2px 0 #8a5a00;z-index:2}
.n1HabCard .nom{color:#FFE27A;font-size:clamp(7px,1.35vw,11px);line-height:1.35;text-shadow:0 2px 0 rgba(0,0,0,.6)}
.n1HabCard.sel .nom{color:#fff}.n1HabCard.sel .n1HabMarco{transform:translateY(-3px) scale(1.04)}.n1HabCard.sel .n1HabMarco .ms{opacity:1}.n1HabCard.sel .n1HabMarco .mk{opacity:0}
.n1HabDet{display:flex;align-items:center;gap:12px;flex-wrap:wrap;justify-content:center;margin:6px auto 4px;max-width:720px;padding:clamp(8px,1.6vh,14px) clamp(10px,2vw,18px);border-radius:12px;border:2px solid #7a4a12;background:linear-gradient(180deg,#fbe9c0,#ecd29a);box-shadow:inset 0 0 0 2px rgba(255,255,255,.35),0 4px 0 rgba(0,0,0,.35)}
.n1HabDet .tx{flex:1 1 260px;text-align:left}.n1HabDet .t{color:#5a2a06;font-size:clamp(9px,1.6vw,13px);margin-bottom:5px}
.n1HabDet .d{color:#4a3014;font-size:clamp(7px,1.3vw,10px);line-height:1.8}
.n1HabDet .k,.n1HabCard .k{display:inline-block;box-sizing:border-box;height:2.5em;line-height:2.5em;margin-left:6px;padding:0 1.5em;border:0 solid transparent;border-image:url(${UIH}tecla.webp) 0 62 fill/0 .9em stretch;background:none;border-radius:0;color:#3a2108;font-size:clamp(7px,1.15vw,9px);white-space:nowrap;vertical-align:middle}
.n1HabDet .n1Btn{flex:0 0 auto}.n1HabPie{margin-top:8px}
@media(max-width:560px){.n1HabGrid{grid-template-columns:repeat(2,var(--cw))}}`;
  const CSS2 = `.n1HabCard.lock .n1HabMarco .ic{filter:grayscale(1) brightness(.45)}
.n1HabCard.lock.sel .n1HabMarco .mk{opacity:1}.n1HabCard.lock.sel .n1HabMarco .ms{opacity:0}.n1HabCard.lock.sel .n1HabMarco{filter:drop-shadow(0 0 7px #ffd35a)}
.n1Estr{display:flex;justify-content:center;gap:2px;height:clamp(10px,1.7vw,15px)}.n1Estr img{height:100%;width:auto}
.n1HabInfo img.sl{height:1.9em;width:auto;vertical-align:middle}
.n1Cost{display:inline-flex;align-items:center;gap:4px;vertical-align:middle}.n1Cost img{height:1.6em;width:auto}
.n1HabDet .lv{display:inline-block;margin-left:8px;padding:.1em .6em;border-radius:999px;background:#5a2a06;color:#ffe27a;font-size:.85em}
.n1HabDet .ef{margin:4px 0 0;padding-left:1.1em;color:#4a3014;font-size:clamp(7px,1.3vw,10px);line-height:1.8}.n1HabDet .nx{margin-top:6px;color:#5a2a06;font-size:clamp(7px,1.3vw,10px);line-height:1.8}
.n1HabDet .no{color:#9a2a1a}.n1Bar{height:8px;border-radius:4px;background:rgba(60,30,0,.25);overflow:hidden;margin-top:4px;max-width:260px}.n1Bar i{display:block;height:100%;background:#3aa86a}
.n1HabDet .bt{display:flex;flex-direction:column;gap:6px;align-items:stretch}.n1HabDet .n1Btn[disabled]{opacity:.45;cursor:not-allowed}`;
  function estilos() { if (!document.getElementById('n1HabCss')) { const st = document.createElement('style'); st.id = 'n1HabCss'; st.textContent = CSS + CSS2; document.head.appendChild(st); } }
  const emo = d => '<span class="emo">' + d.icono + '</span>';
  function abrirPanel() {
    const s = S(), A = s.hab, raiz = document.getElementById('n1Root'); if (!raiz) return; precargarArte();
    estilos();
    const K = keysDe(); Object.keys(K).forEach(k => { K[k] = 0; });
    A.eligiendo = s.eligiendo = true; s.apunta = null;
    const lista = DEFS.filter(d => !A.tiene[d.id]), el = document.createElement('div'); el.className = 'n1Panel'; el.id = 'n1HabPanel';
    const falla = 'onerror="this.style.display=\'none\'"';
    el.innerHTML = '<div class="n1Card n1HabW"><div class="n1HabBan"><h2>¡NUEVA HABILIDAD NINJA!</h2></div>' +
      '<p class="n1HabInfo">Llevas <img class="n1HabPerg" src="' + UIH + 'pergamino.webp" alt="📜" ' + falla + '> <b>' + (A.pergBase + s.pergaminos) + '</b> pergaminos en total · Elige: ← → y ENTER, el número, o toca una (toca otra vez para confirmar).</p><div class="n1HabGrid">' +
      lista.map((d, i) => '<button class="n1Op n1HabCard" type="button" data-id="' + d.id + '"><span class="n1HabMarco"><img class="mk" src="' + UIH + 'marco_normal.webp" alt="" ' + falla + '><img class="ms" src="' + UIH + 'marco_sel.webp" alt="" ' + falla + '>' +
        '<img class="ic" src="' + UIH + 'i_' + d.id + '.webp" alt="' + d.icono + '" onerror="this.outerHTML=\'' + emo(d).replace(/'/g, '&#39;') + '\'"><span class="num">' + (i + 1) + '</span></span><span class="nom">' + d.nombre + '</span></button>').join('') +
      '</div><div class="n1HabDet" id="n1HabDet"></div><p class="n1HabPie">' + (lista.length > 1 ? 'Las demás las ganas con más pergaminos.' : 'Esta es la última habilidad.') + '</p></div>';
    raiz.appendChild(el);
    A.panel = { el, lista, sel: 0, t0: performance.now() };
    el.querySelectorAll('.n1HabCard').forEach((b, i) => { b.addEventListener('click', () => { if (performance.now() - A.panel.t0 < 500) return; if (A.panel.sel === i) elegir(b.getAttribute('data-id')); else { A.panel.sel = i; marcar(); } }); });
    marcar();
  }
  function marcar() {
    const A = S().hab; if (!A.panel) return; const sel = A.panel.lista[A.panel.sel];
    A.panel.el.querySelectorAll('.n1HabCard').forEach((b, i) => b.classList.toggle('sel', i === A.panel.sel));
    const det = A.panel.el.querySelector('#n1HabDet'); if (!det || !sel) return;
    det.innerHTML = '<div class="tx"><div class="t">' + sel.nombre + sel.teclas.map(k => '<span class="k">' + k + '</span>').join('') + '</div><div class="d">' + sel.desc + '</div></div><button class="n1Btn" type="button" id="n1HabOk">✔ ELEGIR</button>';
    det.querySelector('#n1HabOk').addEventListener('click', () => { if (performance.now() - A.panel.t0 > 500) elegir(sel.id); });
  }
  function tecla(e) {
    const s = S(), A = s && s.hab; if (!A || e.repeat) return;
    if (A.dojo) { dojoTecla(e); return; }
    if (!A.panel) return;
    const n = A.panel.lista.length, ok = performance.now() - A.panel.t0 > 500; let i = A.panel.sel;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') i = (i + 1) % n; else if (e.code === 'ArrowLeft' || e.code === 'KeyA') i = (i + n - 1) % n;
    else if (e.code === 'ArrowDown') i = Math.min(n - 1, i + 3); else if (e.code === 'ArrowUp') i = Math.max(0, i - 3);
    else if (/^Digit[1-9]$/.test(e.code) && +e.code.slice(5) <= n) { if (ok) elegir(A.panel.lista[+e.code.slice(5) - 1].id); return; }
    else if (e.code === 'Enter' || e.code === 'Space') { if (ok) elegir(A.panel.lista[i].id); return; }
    A.panel.sel = i; marcar();
  }
  /* el poder pasa a ser del jugador para siempre: se anota en la partida y en el perfil */
  function ganarPoder(id) {
    const s = S(), A = s && s.hab, d = DEFS.find(q => q.id === id); if (!A || !d || A.tiene[id]) return null;
    A.tiene[id] = true; A.orden.push(id); if (!PROG.tiene[id]) { PROG.tiene[id] = true; PROG.orden.push(id); } guardarPartida(); return d;
  }
  function elegir(id) {
    const s = S(), A = s && s.hab; if (!A || !A.panel || A.tiene[id]) return;
    const d = ganarPoder(id); if (!d) return;
    A.panel.el.remove(); A.panel = null; A.eligiendo = s.eligiendo = false;
    const K = keysDe(); Object.keys(K).forEach(k => { K[k] = 0; });
    s.aviso = { t: 3, s: d.icono + ' ' + d.nombre }; core().chispas(s.h.x, s.h.y - 60, 30, '#ffe27a'); botones();
  }

  // =================== DOJO: gastar sellos para mejorar los poderes (se abre con U en la pausa y desde la pantalla final) ===================
  // rutas completas (las ve el precache sin conexión; se precargan al abrir el Dojo)
  const ARTE_DOJO = ['assets/ui/habilidades/sello.webp', 'assets/ui/habilidades/marco_bloq.webp', 'assets/ui/habilidades/estrella_llena.webp', 'assets/ui/habilidades/estrella_vacia.webp',
    'assets/ui/habilidades/ii_dash.webp', 'assets/ui/habilidades/ii_doble.webp', 'assets/ui/habilidades/ii_planeo.webp', 'assets/ui/habilidades/ii_pared.webp', 'assets/ui/habilidades/ii_tajoAereo.webp', 'assets/ui/habilidades/ii_gancho.webp',
    'assets/ui/habilidades/iii_dash.webp', 'assets/ui/habilidades/iii_doble.webp', 'assets/ui/habilidades/iii_planeo.webp', 'assets/ui/habilidades/iii_pared.webp', 'assets/ui/habilidades/iii_tajoAereo.webp', 'assets/ui/habilidades/iii_gancho.webp'];
  function abrirDojo() {
    const s = S(), A = s && s.hab, raiz = typeof document !== 'undefined' && document.getElementById('n1Root'); if (!A || A.dojo || A.panel || !raiz) return;
    estilos(); guardarPartida(); if (typeof Image !== 'undefined') ARTE_DOJO.forEach(f => { try { new Image().src = f; } catch (e) { } });
    const K = keysDe(); Object.keys(K).forEach(k => { K[k] = 0; });
    const el = document.createElement('div'); el.className = 'n1Panel'; el.id = 'n1DojoPanel'; raiz.appendChild(el);
    A.dojo = { el, sel: Math.max(0, DEFS.findIndex(d => PROG.tiene[d.id])), t0: performance.now(), prev: s.eligiendo, msg: '' }; s.eligiendo = true;   // mientras está abierto, las teclas pasan por tecla()
    pintarDojo();
  }
  function cerrarDojo() {
    const s = S(), A = s && s.hab; if (!A || !A.dojo) return;
    A.dojo.el.remove(); s.eligiendo = A.dojo.prev; A.dojo = null; guardarPartida();
    const K = keysDe(); Object.keys(K).forEach(k => { K[k] = 0; });
  }
  function mejorarSel() {
    const s = S(), A = s && s.hab, D = A && A.dojo; if (!D || performance.now() - D.t0 < 400) return;
    const d = DEFS[D.sel], r = comprarMejora(PROG, d.id, usoTotal(A, d.id)); if (!r.ok) return;
    aplicarNiveles(PROG.mejoras); guardarPartida(); D.msg = '✔ ' + d.nombre + ' subió al nivel ' + ['I', 'II', 'III', 'MÁX'][r.nivel] + ' · ' + MEJORAS[d.id][r.nivel - 1].txt;
    core().chispas(s.h.x, s.h.y - 60, 26, '#ffe27a'); pintarDojo();
  }
  function dojoTecla(e) {
    const A = S().hab, D = A.dojo, n = DEFS.length; let i = D.sel;
    if (e.code === 'Escape' || e.code === 'KeyU' || e.code === 'KeyQ') { cerrarDojo(); return; }
    if (e.code === 'ArrowRight' || e.code === 'KeyD') i = (i + 1) % n; else if (e.code === 'ArrowLeft' || e.code === 'KeyA') i = (i + n - 1) % n;
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') i = Math.min(n - 1, i + 3); else if (e.code === 'ArrowUp' || e.code === 'KeyW') i = Math.max(0, i - 3);
    else if (/^Digit[1-6]$/.test(e.code)) i = +e.code.slice(5) - 1;
    else if (e.code === 'Enter' || e.code === 'Space') { mejorarSel(); return; }
    else return;
    D.sel = i; D.msg = ''; pintarDojo();
  }
  function pintarDojo() {
    const s = S(), A = s.hab, D = A.dojo; if (!D) return;
    const img = (f, cl, alt) => '<img class="' + cl + '" src="' + UIH + f + '.webp" alt="' + alt + '" onerror="this.style.display=\'none\'">';
    const cards = DEFS.map((d, i) => {
      const tiene = !!PROG.tiene[d.id], u = nivelMejora(PROG, d.id);
      return '<button class="n1Op n1HabCard' + (tiene ? '' : ' lock') + (i === D.sel ? ' sel' : '') + '" type="button" data-i="' + i + '"><span class="n1HabMarco">' + img(tiene ? 'marco_normal' : 'marco_bloq', 'mk', '') + img('marco_sel', 'ms', '') +
        '<img class="ic" src="' + UIH + tierIcono(u) + '_' + d.id + '.webp" alt="' + d.icono + '" onerror="this.outerHTML=\'<span class=emo>' + d.icono + '</span>\'"></span><span class="nom">' + d.nombre + '</span>' +
        (tiene ? '<span class="n1Estr">' + [0, 1, 2].map(k => img(k < u ? 'estrella_llena' : 'estrella_vacia', '', '★')).join('') + '</span>' : '') + '</button>';
    }).join('');
    const d = DEFS[D.sel], tiene = !!PROG.tiene[d.id], u = nivelMejora(PROG, d.id), uso = usoTotal(A, d.id), r = puedeMejorar(PROG, d.id, uso), sig = u < 3 ? MEJORAS[d.id][u] : null, M = MAESTRIA[d.id];
    let det;
    if (!tiene) det = '<div class="tx"><div class="t">' + d.nombre + '</div><div class="d">🔒 Aún no la tienes. Los poderes se ganan con pergaminos: el siguiente llega a los <b>' + umbral(A.orden.length) + '</b> pergaminos en total (llevas ' + PROG.pergTotal + ') y tú eliges cuál.</div></div>';
    else det = '<div class="tx"><div class="t">' + d.nombre + '<span class="lv">NIVEL ' + ['I', 'II', 'III', 'MÁX'][u] + '</span></div>' +
      (u ? '<ul class="ef">' + MEJORAS[d.id].slice(0, u).map(m => '<li>' + m.txt + '</li>').join('') + '</ul>' : '<div class="d">' + d.desc + '</div>') +
      (sig ? '<div class="nx"><b>Mejora ' + (u + 1) + ':</b> ' + sig.txt + ' · <span class="n1Cost">' + img('sello', '', '🔱') + '×' + COSTO_MEJORA[u] + '</span></div>' : '<div class="nx">⭐ ¡Este poder está al máximo!</div>') +
      (u === 2 ? '<div class="nx">Prueba de maestría: ' + M.txt + ' (' + Math.min(Math.floor(uso), M.meta) + '/' + M.meta + ')<div class="n1Bar"><i style="width:' + Math.min(100, uso / M.meta * 100) + '%"></i></div></div>' : u < 2 ? '<div class="d">La mejora 3 también pedirá una prueba: ' + M.txt + '.</div>' : '') +
      (sig && !r.ok ? '<div class="nx no">' + r.motivo + '</div>' : '') + '</div><div class="bt"><button class="n1Btn" type="button" id="n1DojoOk"' + (r.ok ? '' : ' disabled') + '>' + (sig ? '⬆ MEJORAR' : '★ AL MÁXIMO') + '</button></div>';
    D.el.innerHTML = '<div class="n1Card n1HabW"><div class="n1HabBan"><h2>🥋 DOJO NINJA</h2></div>' +
      '<p class="n1HabInfo">Tienes ' + img('sello', 'sl', '🔱') + ' <b>' + PROG.sellos + '</b> sellos · ' + img('pergamino', 'sl', '📜') + ' <b>' + PROG.pergTotal + '</b> pergaminos en total · Cada poder se mejora 3 veces.</p>' +
      '<div class="n1HabGrid">' + cards + '</div><div class="n1HabDet">' + det + '</div>' +
      '<p class="n1HabPie">' + (D.msg || 'Sellos 🔱: vence al jefe (2), abre tesoros secretos (1) y acierta 4 preguntas a la primera (1).') + '</p><div class="n1Fila"><button class="n1Btn sec" type="button" id="n1DojoX">CERRAR (ESC)</button></div></div>';
    D.el.querySelectorAll('.n1HabCard').forEach(b => b.addEventListener('click', () => { D.sel = +b.getAttribute('data-i'); D.msg = ''; pintarDojo(); }));
    const ok = D.el.querySelector('#n1DojoOk'); if (ok) ok.addEventListener('click', mejorarSel);
    D.el.querySelector('#n1DojoX').addEventListener('click', cerrarDojo);
  }

  // =================== botones táctiles de las habilidades ===================
  function botones() {
    const s = S(), A = s && s.hab, raiz = document.getElementById('n1Root'); if (!A || !s.movil || !raiz) return;
    if (A.tac) { A.tac.remove(); A.tac = null; }
    const defs = []; if (A.tiene.dash) defs.push(['💨', 'ShiftLeft']); if (A.tiene.gancho) defs.push(['🪝', 'KeyG']); if (A.tiene.tajoAereo) defs.push(['⬇', 'ArrowDown']);
    if (!defs.length) return;
    const c = document.createElement('div'); c.className = 'n1Tac'; c.style.right = '14px'; c.style.bottom = 'clamp(74px,17vw,112px)'; const K = keysDe();
    defs.forEach(([txt, code]) => {
      const b = document.createElement('button'); b.textContent = txt;
      const on = ev => { ev.preventDefault(); if (!K[code]) core().pulsar(code); K[code] = 1; }, off = ev => { ev.preventDefault(); if (K[code]) core().soltar(code); K[code] = 0; };
      b.addEventListener('pointerdown', on); ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => b.addEventListener(t, off)); c.appendChild(b);
    });
    raiz.appendChild(c); A.tac = c;
  }

  // =================== tutoriales (los usa motor.js junto a los suyos) ===================
  const hab = () => S().hab;
  const TUTOS = [
    { id: 'h_dash', txt: 'SHIFT: lánzate en un dash. ¡Mientras dura, nada te puede herir!', teclas: ['SHIFT'], ok: () => hab().dash.usos > 0, cuando: () => hab().tiene.dash },
    { id: 'h_doble', txt: 'Pulsa ESPACIO otra vez en el aire para un segundo salto', teclas: ['ESPACIO', 'ESPACIO'], ok: () => hab().doble.usos > 0, cuando: () => hab().tiene.doble },
    { id: 'h_planeo', txt: 'Mantén ESPACIO mientras caes para planear', teclas: ['ESPACIO'], ok: () => hab().planeoSeg > .5, cuando: () => hab().tiene.planeo },
    { id: 'h_pared', txt: 'Al caer, empuja contra una pared para agarrarte · ESPACIO salta de ella. ¡Prueba las chimeneas de bambú!', teclas: ['← →', 'ESPACIO'], ok: () => hab().pared.usos > 0, cuando: () => hab().tiene.pared },
    { id: 'h_tajo', txt: 'En el aire, mantén ↓ y pulsa C: tajo hacia abajo. ¡Rebotas sobre enemigos y kunai!', teclas: ['↓', 'C'], ok: () => hab().pogos > 0, cuando: () => hab().tiene.tajoAereo },
    { id: 'h_gancho', txt: 'Mantén G junto a una argolla ◎ y balancéate · ← → impulsan · suelta o salta para salir volando', teclas: ['G'], ok: () => hab().gancho.usos > 0, cuando: () => hab().tiene.gancho }
  ];

  // =================== dibujo ===================
  const ctx = () => core().cx;
  function mundo() {                                              // argollas del gancho y flechas guía de las chimeneas
    const s = S(), c = ctx(), A = s.hab, cam = s.cam, t = s.t;
    A.anclas.forEach(a => {
      const x = a.x - cam; if (x < -60 || x > 1340) return;
      const activo = A.tiene.gancho, objetivo = A.cand === a, enUso = A.gancho.on && A.gancho.ax === a.x;
      c.strokeStyle = activo ? 'rgba(130,90,45,.9)' : 'rgba(130,90,45,.35)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, -500); c.lineTo(x, a.y - 15); c.stroke();
      if (objetivo || enUso) { const r = 44 + Math.sin(t * 8) * 4, g = c.createRadialGradient(x, a.y, 4, x, a.y, r); g.addColorStop(0, 'rgba(255,226,122,.75)'); g.addColorStop(1, 'rgba(255,226,122,0)'); c.fillStyle = g; c.fillRect(x - r, a.y - r, r * 2, r * 2); }
      c.globalAlpha = activo ? 1 : .4; c.lineWidth = 6; c.strokeStyle = '#8a6a22'; c.beginPath(); c.arc(x, a.y, 14, 0, 7); c.stroke(); c.lineWidth = 3; c.strokeStyle = '#ffd86a'; c.beginPath(); c.arc(x, a.y, 14, 3.4, 5.2); c.stroke(); c.globalAlpha = 1;
    });
    if (!A.tiene.pared) return;
    s.N.muros.forEach(m => {
      if (m.tipo !== 'escalada' || m.lado !== 'izq') return; const p = s.N.muros.find(q => q.par === m.par && q.lado === 'der'); if (!p) return;
      const x0 = m.x + m.w - cam, x1 = p.x - cam; if (x1 < -50 || x0 > 1330) return;
      for (let i = 0; i < 5; i++) { const ph = (t * 1.1 + i / 5) % 1, y = m.y + m.h - 30 - ph * (m.h - 60); c.globalAlpha = Math.sin(ph * Math.PI) * .55; c.fillStyle = '#ffe27a'; const cxm = (x0 + x1) / 2; c.beginPath(); c.moveTo(cxm, y - 14); c.lineTo(cxm + 16, y + 8); c.lineTo(cxm - 16, y + 8); c.closePath(); c.fill(); }
      c.globalAlpha = 1;
    });
  }
  function dibujarPared(m) {                                      // pared de bambú de la chimenea
    const s = S(), c = ctx(), x = m.x - s.cam, P = window.N1core && window.N1core.img.paredBambu;
    if (P) { window.N1core.tira(P, x - 8, m.y - 6, m.w + 16, m.h + 6); return; }
    const g = c.createLinearGradient(x, 0, x + m.w, 0);
    g.addColorStop(0, '#2f6b3a'); g.addColorStop(.35, '#7fc16a'); g.addColorStop(.7, '#4f9a4f'); g.addColorStop(1, '#23512d'); c.fillStyle = g; c.fillRect(x, m.y, m.w, m.h);
    c.fillStyle = '#1d4425'; for (let y = m.y + 10; y < m.y + m.h; y += 64) { c.fillRect(x - 3, y, m.w + 6, 7); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(x + 6, y - 40, 5, 34); c.fillStyle = '#1d4425'; }
    c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 2; c.strokeRect(x, m.y, m.w, m.h);
    c.fillStyle = '#e9d9a6'; c.fillRect(x - 4, m.y + m.h - 10, m.w + 8, 10);
  }
  function estelas() {                                            // imágenes fantasma del dash (detrás del héroe)
    const s = S(), A = s.hab, c = ctx(), sp = api.sprite; if (!A || !sp || !A.estela.length) return;
    c.save(); c.globalCompositeOperation = 'lighter';
    A.estela.forEach(e => { c.globalAlpha = Math.max(0, e.t / .22) * .4; c.save(); c.translate(e.x - s.cam, e.y); if (e.dir < 0) c.scale(-1, 1); c.drawImage(sp.im, -sp.ax, -sp.ay, sp.w, sp.hh); c.restore(); });
    c.restore();
  }
  function encima() {                                             // cuerda, tajo hacia abajo, aura del dash
    const s = S(), c = ctx(), h = s.h, A = s.hab, cam = s.cam; if (!A) return;
    const hx = h.x - cam, hy = h.y - 95;
    if (A.gancho.on) {
      const g = A.gancho, k = Math.min(1, g.t / .09), ex = hx + (g.ax - cam - hx) * k, ey = hy + (g.ay - hy) * k;
      c.lineCap = 'round'; c.strokeStyle = '#4a2e14'; c.lineWidth = 5; c.beginPath(); c.moveTo(hx, hy); c.lineTo(ex, ey); c.stroke(); c.strokeStyle = '#d8b070'; c.lineWidth = 2; c.stroke();
      c.fillStyle = '#ffd86a'; c.beginPath(); c.arc(ex, ey, 5, 0, 7); c.fill();
    }
    // (el planeo ya no dibuja paracaídas: lo muestra la capa del propio sprite — glide_start / glide)
    if (h.tajoAbajo && h.atk > 0) {
      const p = 1 - h.atk / .28; c.save(); c.translate(hx, h.y - 10); c.globalAlpha = Math.sin(p * Math.PI) * .95; c.lineCap = 'round';
      c.strokeStyle = '#fff6c2'; c.lineWidth = 10; c.beginPath(); c.arc(0, 0, 100, .35 + p * .5, Math.PI - .35 - p * .5); c.stroke(); c.strokeStyle = '#ffc93c'; c.lineWidth = 4; c.stroke(); c.restore();
    }
    if (A.dash.t > 0) { c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(hx, h.y - 50, 4, hx, h.y - 50, 70); g.addColorStop(0, 'rgba(160,230,255,.55)'); g.addColorStop(1, 'rgba(160,230,255,0)'); c.fillStyle = g; c.fillRect(hx - 70, h.y - 120, 140, 140); c.restore(); }
  }
  function hud(c, caja) {
    const s = S(), A = s.hab, n = A.orden.length, sig = umbral(n), prev = n ? UMBRALES[n - 1] : 0, tot = A.pergBase + s.pergaminos;
    if (n < DEFS.length) { caja(20, 92, 170, 14, 6, 'rgba(10,4,30,.65)', 'rgba(255,201,60,.8)'); c.fillStyle = '#ffc93c'; c.fillRect(23, 95, 164 * Math.max(0, Math.min(1, (tot - prev) / (sig - prev))), 8); }
    c.font = 'bold 15px Inter,system-ui,sans-serif'; c.fillStyle = '#ffe27a'; c.textAlign = 'left'; c.textBaseline = 'top'; c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = 'rgba(10,4,30,.9)'; const rot = (n < DEFS.length ? 'PODER ' + tot + '/' + sig + '   ' : '') + '🔱 ' + PROG.sellos; c.strokeText(rot, 22, 108); c.fillText(rot, 22, 108);
    A.orden.forEach((id, i) => {
      const d = DEFS.find(q => q.id === id), x = 20 + i * 50, y = 124;
      const uso = (id === 'dash' && A.dash.t > 0) || (id === 'planeo' && A.planeando) || (id === 'pared' && A.pared.cling) || (id === 'gancho' && A.gancho.on) || (id === 'doble' && A.doble.usado && !s.h.suelo);
      caja(x, y, 44, 44, 9, uso ? 'rgba(255,201,60,.35)' : 'rgba(10,4,30,.6)', uso ? '#ffc93c' : 'rgba(255,255,255,.35)');
      c.font = '22px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.globalAlpha = (id === 'dash' && A.dash.cd > 0 && !uso) || (id === 'gancho' && A.cand === null && !A.gancho.on) ? .45 : 1; c.fillStyle = '#fff'; c.fillText(d.icono, x + 22, y + 19); c.globalAlpha = 1;
      if (id === 'dash' && A.dash.cd > 0) { c.fillStyle = '#9fe8ff'; c.fillRect(x + 3, y + 41, 38 * (1 - A.dash.cd / P.dashCd), 3); }
      c.font = '9px Lilita One,Inter,sans-serif'; c.fillStyle = '#ffe27a'; c.fillText(d.tecla, x + 22, y + 38);
    });
  }

  const api = { DEFS, UMBRALES, P, TUTOS, umbral, anclas, elegirAncla, restringirCuerda, rectTajo, DASH_KEYS, GANCHO_KEYS,
    iniciar, antes, despuesGravedad, alTajo, despuesTajo, alGolpear, invulnerable, alDanio, alReaparecer, revisar, tecla, pulsar, soltar,
    mundo, dibujarPared, estelas, encima, hud, sprite: null,
    // progreso: pergaminos acumulados, sellos y mejoras (parte pura probada en tests/poderes-progreso.test.js)
    P0, COSTO_MEJORA, MEJORAS, MAESTRIA, SELLOS, progresoNuevo, normalizarProg, nivelMejora, tierIcono, aplicarNiveles, puedeMejorar, comprarMejora,
    sello, aPrimera, guardar: guardarPartida, abrirDojo, resumen, progreso: () => PROG,
    tocaPoder, _ganar: ganarPoder, _elegir: elegir, _abrirPanel: abrirPanel, _pogo: pogo };
  if (typeof window !== 'undefined' && window.N1core) window.N1core.alGolpear = alGolpear;
  return api;
});
