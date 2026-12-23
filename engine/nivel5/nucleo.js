/* engine/nivel5/nucleo.js — lógica pura del Nivel 5 «El Diorama Giratorio» (sin Three.js: se prueba con node).
 * IDEA: el mundo es 3D de verdad (x, z, y) pero se juega «aplanado» en la vista actual (Q/E giran 90°).
 *   · h = coordenada horizontal en pantalla, d = profundidad, según la vista (0..3).
 *   · Se ATERRIZA sobre lo que se ve aplanado (la profundidad se ajusta a la plataforma: «salto al fondo»).
 *   · Las PAREDES, techos, pinchos, enemigos y bolas de fuego son 3D reales: solo te frenan si están a tu profundidad.
 *   · Mientras gira la vista, el tiempo se detiene (nadie te golpea ni te caes mientras decides).
 * Física: paso fijo, coyote, buffer de salto, salto variable, doble salto, hielo, baja gravedad, trampolín, cinta, derrumbe,
 * plataformas móviles, cañones, kunai (J). */
(function (root, f) { const a = f(); if (typeof module === 'object' && module.exports) module.exports = a; else root.Nivel5Core = a; })(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const RV = [[1, 0], [0, -1], [-1, 0], [0, 1]];   // «derecha» de la pantalla en el mundo, por vista
  const DV = [[0, 1], [1, 0], [0, -1], [-1, 0]];   // «hacia la cámara», por vista
  const C = { speed: 8.5, acc: 16, accIce: 2.2, accAir: 12, jump: 15.5, jump2: 13, grav: 38, lowG: 13, cut: .55, coyote: .1, buffer: .13,
    hw: .4, hh: 2.2, fall: -18, rotT: .45, step: .3, kuV: 24, kuLife: .9, kuCd: .4, tram: 26, term: -32 };
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ===== Datos del nivel =====
   * P(id, x, z, top, w, d, th, tema, extras): centro (x,z), cara superior «top», ancho w (en x), fondo d (en z), grosor th.
   * Cada tramo del camino vive en un «carril» distinto de z, para que girar la vista no regale atajos:
   *   carril 0 (inicio) · -10 (perspectiva) · -30 (hielo, cañones, acertijo) · -52 (torre) · -72 (cima).
   * Las plataformas del mismo carril quedan «alineadas» al girar 90°, y eso es justo lo que se aprovecha en el reto 1. */
  const P = (id, x, z, top, w, d, th, tm, o) => Object.assign({ id, x, z, top, w, d, th, tm }, o || {});

  function nivel(rng) {
    const PL = [
      P('a0', 0, 0, 0, 10, 8, 4, 'bosque'),
      P('a1', 9.5, 0, 1.2, 4, 4, 2, 'bosque'),
      P('a2', 15.5, 0, 2.4, 4, 4, 2, 'bosque'),
      /* RETO 1 · perspectiva: b1 y b2 están a 16 de distancia en x (imposible de lado) pero en el mismo carril z (alineadas al girar) */
      P('b1', 15.5, -10, 3.6, 4, 4, 2, 'lajas', { cp: 1 }),
      P('b2', 36, -10, 4.8, 4, 4, 2, 'lajas'),
      P('g0', 39.5, -10, 12.8, 1, 4, 8, 'puerta', { gate: 'g0' }),          // compuerta: se abre con el tambor (kunai)
      /* RETO 2 · hielo + pinchos, enemigo, cañones, trampolín */
      P('c1', 45, -30, 4.8, 10, 4, 2, 'cueva', { ice: 1 }),
      P('c2', 56, -30, 6, 6, 4, 2, 'azotea', { cp: 2 }),
      P('c3', 64.5, -30, 6, 9, 4, 2, 'azotea', { conv: [-2.2, 0] }),
      P('c4', 73, -30, 6, 6, 5, 2, 'runas', { tram: 73 }),
      P('c5', 79.5, -30, 14, 5, 4, 2, 'runas'),
      P('m1', 86, -30, 14, 4, 4, 2, 'runas', { mv: { ax: 'x', amp: 2.4, sp: .9, ph: 0 } }),
      /* RETO 3 · acertijo de matemáticas (compuerta g1) */
      P('d1', 96, -30, 14, 12, 4, 2, 'azotea'),
      P('g1', 103, -30, 22, 1, 4, 8, 'puerta', { gate: 'g1' }),
      P('d2', 107.5, -30, 14, 6, 4, 2, 'bosque', { cp: 3 }),
      /* RETO 4 · torre de baja gravedad, plataformas que se derrumban y salto «al fondo» */
      P('e1', 114.5, -52, 15, 3, 3, 2, 'bosque'),
      P('e2', 122, -52, 21, 3, 3, 2, 'lajas'),
      P('e3', 129, -52, 27, 3, 3, 2, 'runas', { crumble: 1 }),
      P('e4', 129, -72, 33, 3, 3, 2, 'runas'),
      P('e5', 122, -72, 39, 3, 3, 2, 'lajas', { crumble: 1 }),
      P('e6', 115, -72, 43, 4, 4, 2, 'bosque', { cp: 4 }),
      /* RETO 5 · acertijo de lengua (compuerta g2) y portal */
      P('f1', 106, -72, 43, 10, 4, 2, 'azotea', { cp: 5 }),
      P('g2', 100.5, -72, 51, 1, 4, 8, 'puerta', { gate: 'g2' }),
      P('f2', 94.5, -72, 43, 11, 6, 3, 'bosque', { goal: 1 }),          // arena del Oni Guardián
      /* piedras agrietadas: se rompen con un kunai. s1 tapa el camino (obligatoria); s2 esconde un rincón con cofre (el doble salto también llega) */
      P('s1', 109.6, -30, 20, 2.2, 4, 6, 'piedra', { brk: 1 }),
      P('s2', -4, 0, 3.8, 2, 8, 3.8, 'piedra', { brk: 1 }),
      P('h1', -8.8, 0, 0, 4, 4, 4, 'bosque'),
      /* rincón secreto: se llega por el teletransporte de c2; puente colgante que cede */
      P('k1', 58, -62, 12, 5, 4, 2, 'lajas'),
      P('k2', 64.5, -62, 12, 7, 4, .7, 'puente', { crumble: 1 }),
      P('k3', 71, -62, 12, 5, 4, 2, 'lajas')
    ];
    const byId = {}; for (const q of PL) { byId[q.id] = q; q.bx = q.x; q.bz = q.z; q.btop = q.top; q.gone = false; q.open = false; q.cr = 0; q.gt = 0; q.fy = 0; setExt(q); }
    const at = (id, dx, dy, dz) => { const q = byId[id]; return { x: q.x + dx, y: q.top + dy, z: q.z + (dz || 0) }; };
    /** @type {any[]} */ const items = [];
    const sc = (id, dx, dy, dz) => items.push(Object.assign({ type: 'scroll', on: 1 }, at(id, dx || 0, dy == null ? 1.5 : dy, dz)));
    const orb = (id, dx, dz) => items.push(Object.assign({ type: 'orb', on: 1 }, at(id, dx || 0, 1.8, dz)));
    const rice = (id, dx) => items.push(Object.assign({ type: 'rice', on: 1 }, at(id, dx || 0, 1.2)));
    sc('a0', 3); sc('a0', -3); sc('a1'); sc('a2');
    sc('b1'); orb('b2');
    sc('c1', -2); sc('c1', 2); sc('c2'); sc('c3', -2); sc('c3', 2, 3.2); sc('c5'); rice('c2', 1);
    sc('d1', -4); sc('d1', 4); orb('d2'); rice('d2', -1.5); sc('d2', 1.5);
    sc('e2'); sc('e3'); sc('e4'); sc('e5'); sc('e6'); sc('f1', -2); sc('f1', 3.5);
    sc('h1', -.8); sc('k1', -1); sc('k2', -2.2); sc('k2', 0, 1.7); sc('k2', 2.2); rice('k1', 1.5);
    const chest = (id, dx, amt, kind) => items.push(Object.assign({ type: 'chest', amt, kind, done: 0, on: 1 }, at(id, dx, .1)));
    chest('h1', .8, 4, 1); chest('k3', 0, 5, 2);
    items.push({ type: 'orb', on: 0, drop: 1, x: 91.3, y: 43 + 1.8, z: -72, y0: 43 + 1.8 });   // el orbe 3 lo suelta el jefe
    for (const it of items) { it.y0 = it.y; }
    const nScroll = items.filter(i => i.type === 'scroll').length + items.filter(i => i.type === 'chest').reduce((a, c) => a + c.amt, 0);
    const shuf = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
    const QS = [], pads = [];
    function riddle(id, host, xs, text, ops, gate, hint) {
      const q = byId[host], ord = shuf([0, 1, 2]);
      const g = { id, text, hint, gate, solved: false, host: q, hx: q.x, hz: q.z, hy: q.top, pads: [] };
      ord.forEach((o, i) => { const pd = { g, q, x: xs[i], z: q.z, top: q.top, val: ops[o], ok: o === 0, st: 0, tm: 0 }; g.pads.push(pd); pads.push(pd); });
      QS.push(g);
    }
    riddle('mat', 'd1', [92.5, 96, 99.5], '¿Cuánto es 8 × 7?', ['56', '63', '48'], 'g1', 'Pisa la losa con la respuesta correcta; una errada te cuesta un corazón.');
    riddle('len', 'f1', [103.5, 106.5, 109.5], 'Un sinónimo de «veloz» es…', ['rápido', 'lento', 'pesado'], 'g2', 'Pisa la losa correcta para abrir la compuerta del portal.');
    const tg = [{ x: 44, y: 8.2, z: -10, gate: 'g0', hit: false }];
    const sp = [{ x: 48.6, z: -30, top: 4.8, w: 2.6 }];
    const EN = [
      { t: 'ninja', h: 2.3, ax: 'x', cx: 56.6, cz: -30, cy: 6, amp: 1.4, sp: 1.1, ph: 0, alive: 1 },
      { t: 'fuego', h: 1.7, ax: 'x', cx: 125.5, cz: -52, cy: 24, vy: 2.6, amp: 1.4, sp: .9, ph: 0, alive: 1 }
    ];
    const cann = [
      { x: 61, y: 7.2, z: -50, dx: 0, dz: 1, per: 2.6, tm: .6, spd: 9 },
      { x: 66.5, y: 7.2, z: -50, dx: 0, dz: 1, per: 2.6, tm: 1.9, spd: 9 }
    ];
    /* sierras: se mueven por un riel en x, y o z (en z solo te alcanzan cuando pasan por TU profundidad: se ven opacas) */
    const SW = [
      { ax: 'z', cx: 79.5, cz: -30, cy: 15.1, amp: 4, sp: 1.6, ph: 0 },
      { ax: 'y', cx: 118.8, cz: -72, cy: 42.4, amp: 2.1, sp: 1.3, ph: 0 },
      { ax: 'x', cx: 106.6, cz: -30, cy: 15.1, amp: 1.5, sp: 1.9, ph: 1 }
    ];
    /* teletransportes: quédate encima ~0,7 s. Cada uno te lleva a su pareja (otro carril de profundidad) */
    const TP = [
      { id: 't1', host: 'c2', x: 54.2, to: 't2' }, { id: 't2', host: 'k1', x: 56.4, to: 't1' },
      { id: 't3', host: 'k3', x: 70.2, to: 't4' }, { id: 't4', host: 'c2', x: 58.2, to: 't3' }
    ];
    TP.forEach(t => { t.q = byId[t.host]; t.z = t.q.z; t.top = t.q.top; });
    const boss = { alive: 1, hp: 8, max: 8, cx: 94, amp: 2.2, x: 94, z: -72, y: 43, h: 4.4, st: 'dormant', hit: 0, tm: 0, n: 0, ph: 0, kind: 'x' };
    const zn = { x0: 111, x1: 140, z0: -80, z1: -40, y0: 14.6, y1: 70 };
    const hints = [
      { x: -1, z: 0, r: 3, y: 0, m2: 1, m: 'Las piedras agrietadas se rompen con un kunai (J). ¿Qué esconde la de la izquierda?' },
      { x: 2, z: 0, r: 5, m: 'Mover: A/D o flechas · Saltar: Espacio (¡otra vez en el aire para el doble salto!) · Kunai: J' },
      { x: 15.5, z: 0, r: 5, m: 'Las plataformas del fondo te atrapan: salta hacia arriba y caerás sobre ellas.' },
      { x: 15.5, z: -10, r: 4, m: '🔄 Q/E giran el diorama. Gira y salta: lo que queda alineado, queda a tu alcance.' },
      { x: 36, z: -10, r: 4, m: '🥁 Salta y lanza un kunai (J) al tambor para abrir la compuerta.' },
      { x: 45, z: -30, r: 4, m: '🧊 Hielo resbaladizo: frena antes de los pinchos.' },
      { x: 62, z: -30, r: 5, m: '🔥 Gira la vista (Q/E) para ver venir las bolas de fuego.' },
      { x: 73, z: -30, r: 3, m: '🌀 ¡Trampolín! Suelta la dirección para controlar la caída.' },
      { x: 116, z: -52, r: 5, m: '🪶 Baja gravedad: saltas altísimo. Las plataformas rojizas se derrumban.' },
      { x: 129, z: -52, r: 4, m: '↗ Salta hacia arriba: la plataforma del fondo te atrapa.' },
      { x: 79.5, z: -30, r: 5, m: '🪚 La sierra va y viene en profundidad: opaca = está en tu plano. Gira para ver su recorrido.' },
      { x: 106, z: -30, r: 3.5, m: '🪨 Una piedra agrietada cierra el paso: ¡rómpela con un kunai (J)!' },
      { x: 55, z: -30, r: 2.2, m: '✨ Teletransporte: quédate encima un momento. Parece llevar a un lugar escondido…' },
      { x: 106, z: -72, r: 5, m: '👹 Guardián a la vista: lanza kunais (J) o písale la cabeza. Salta sus ondas.' }
    ];
    return { PL, byId, items, nScroll, QS, pads, tg, sp, EN, cann, SW, TP, boss, zn, hints, spawn: { x: -2, z: 0, y: 0 }, portal: { x: 90.5, z: -72, top: 43 } };
  }
  function setExt(q) { q.x0 = q.x - q.w / 2; q.x1 = q.x + q.w / 2; q.z0 = q.z - q.d / 2; q.z1 = q.z + q.d / 2; }

  function crear(o) {
    o = o || {};
    const rng = o.rng || Math.random, L = nivel(rng);
    const W = { C, RV, DV, PL: L.PL, byId: L.byId, items: L.items, nScroll: L.nScroll, QS: L.QS, pads: L.pads, tg: L.tg, sp: L.sp, EN: L.EN, cann: L.cann, SW: L.SW, TP: L.TP, boss: L.boss, WV: [], tpDwell: 0, tpLock: null, zn: L.zn, portal: L.portal,
      FB: [], KU: [], p: { x: L.spawn.x, y: L.spawn.y, z: L.spawn.z, vh: 0, vy: 0, gr: true, dir: 1, jumps: 0, on: null, coy: 0, buf: 0, sq: 0, cut: false, atk: 0, kt: 0, low: false },
      k: { l: 0, r: 0, j: 0 }, view: 0, vn: 0, rotT: 0, hearts: 3, inv: 0, orbs: 0, score: 0, t: 0, over: false, cp: { x: L.spawn.x, z: L.spawn.z, y: L.spawn.y, n: 0 },
      ox: 0, oz: 0, curQ: null, noHurt: !!o.noHurt, noMove: !!o.noMove, god: false, onEvent: null, _hint: {}, _orbMsg: -9 };
    for (const q of W.PL) if ((q.gate && (o.openAll || o.openGates)) || (q.brk && o.openAll)) q.open = true;
    const p = W.p, k = W.k;
    const emit = (a, b) => { if (W.onEvent) W.onEvent(a, b); };
    const H = (x, z) => x * RV[W.view][0] + z * RV[W.view][1], D = (x, z) => x * DV[W.view][0] + z * DV[W.view][1];
    const ext = q => { const a = H(q.x0, q.z0), b = H(q.x1, q.z1), c = D(q.x0, q.z0), d = D(q.x1, q.z1); return [Math.min(a, b), Math.max(a, b), Math.min(c, d), Math.max(c, d)]; };
    const act = q => !q.gone && !q.open;
    W.H = H; W.D = D; W.ext = ext; W.act = act;
    const inZone = () => { const z = W.zn; return p.x > z.x0 && p.x < z.x1 && p.z > z.z0 && p.z < z.z1 && p.y > z.y0 && p.y < z.y1; };
    function respawn() { p.x = W.cp.x; p.z = W.cp.z; p.y = W.cp.y + .4; p.vh = p.vy = 0; p.gr = false; p.on = null; p.jumps = 1; W.ox = W.oz = 0; W.FB.length = 0; W.KU.length = 0; W.WV.length = 0; W.tpDwell = 0; const B = W.boss; if (B.alive) { B.hp = B.max; B.st = 'dormant'; B.x = B.cx; } }
    function hurt() {
      if (W.inv > 0 || W.god || W.noHurt) return;
      W.hearts--; W.inv = 1.6; p.vy = 11; p.jumps = 1; p.vh = -p.dir * 7; p.gr = false; p.on = null; emit('hurt');
      if (W.hearts <= 0) { W.hearts = 3; respawn(); emit('sinCorazones'); }
    }
    function die() { if (W.noHurt) { respawn(); return; } W.hearts--; if (W.hearts <= 0) { W.hearts = 3; emit('sinCorazones'); } respawn(); W.inv = 1.2; emit('die'); }
    function moveQ(q, nx, nz, nt) { const dx = nx - q.x, dz = nz - q.z, dy = nt - q.top; q.x = nx; q.z = nz; q.top = nt; setExt(q); if (p.on === q && p.gr) { p.x += dx; p.z += dz; p.y += dy; } }
    W.rot = function (d) { if (W.rotT > 0 || W.over) return false; W.vn += d; W.view = ((W.vn % 4) + 4) % 4; W.rotT = C.rotT; p.vh = 0; emit('rot', d); return true; };
    W.press = function () { p.buf = C.buffer; };
    W.throwK = function () {
      if (p.atk > 0 || W.rotT > 0 || W.over) return false; p.atk = C.kuCd; p.kt = .38;
      const vx = RV[W.view][0] * p.dir, vz = RV[W.view][1] * p.dir;
      W.KU.push({ x: p.x + vx * .6, y: p.y + (p.gr ? 1.25 : 1.35), z: p.z + vz * .6, vx: vx * C.kuV, vz: vz * C.kuV, life: C.kuLife, dir: p.dir }); emit('kunai'); return true;
    };
    W.breakStone = q => { if (q.open) return; q.open = true; emit('rompe', q); };
    W.openGate = id => { for (const q of W.PL) if (q.gate === id && !q.open) { q.open = true; emit('gate', q); } };
    W.place = function (q, hOff, view) { if (view != null) { W.view = view; W.vn = view; } const e = ext(q); const h = (e[0] + e[1]) / 2 + (hOff || 0), d = (e[2] + e[3]) / 2; p.x = h * RV[W.view][0] + d * DV[W.view][0]; p.z = h * RV[W.view][1] + d * DV[W.view][1]; p.y = q.top; p.vh = p.vy = 0; p.gr = true; p.on = q; p.jumps = 0; W.ox = W.oz = 0; };

    function step(dt) {
      if (W.over) return;
      if (W.rotT > 0) { W.rotT -= dt; return; }
      W.t += dt; W.inv -= dt; p.atk -= dt; p.kt -= dt;
      const t = W.t;
      for (const q of W.PL) {
        if (q.mv && !W.noMove) { const a = q.mv, s = Math.sin(t * a.sp + a.ph) * a.amp; moveQ(q, q.bx + (a.ax === 'x' ? s : 0), q.bz + (a.ax === 'z' ? s : 0), q.btop + (a.ax === 'y' ? s : 0)); }
        if (q.crumble && !W.noMove) {
          if (!q.gone) { if (p.on === q && p.gr) q.cr += dt; else q.cr = Math.max(0, q.cr - dt * .5); if (q.cr > .75) { q.gone = true; q.gt = 0; emit('crumble', q); } }
          else { q.gt += dt; q.fy -= 14 * dt; if (q.gt > 4) { q.gone = false; q.cr = 0; q.fy = 0; } }
        }
      }
      if (p.gr && p.on && p.on.conv) { p.x += p.on.conv[0] * dt; p.z += p.on.conv[1] * dt; }
      let h = H(p.x, p.z), d = D(p.x, p.z);
      const a = k.r - k.l, ice = p.gr && p.on && p.on.ice;
      p.vh += (a * C.speed - p.vh) * Math.min(1, (p.gr ? (ice ? C.accIce : C.acc) : C.accAir) * dt); if (a) p.dir = a;
      if (p.gr) p.coy = C.coyote; else p.coy -= dt;
      p.buf -= dt;
      if (!p.gr && p.coy <= 0 && p.jumps === 0) p.jumps = 1;
      if (p.buf > 0) {
        if (p.gr || (p.coy > 0 && p.jumps === 0)) { p.vy = C.jump; p.jumps = 1; p.gr = false; p.on = null; p.buf = 0; p.coy = 0; p.cut = true; p.sq = -.25; emit('jump'); }
        else if (p.jumps < 2) { p.vy = C.jump2; p.jumps = 2; p.buf = 0; p.cut = false; p.sq = -.2; emit('jump2'); }
      }
      if (p.cut && !k.j && p.vy > 4) { p.vy *= C.cut; p.cut = false; }
      if (p.vy <= 0) p.cut = false;
      p.low = inZone(); p.vy -= (p.low ? C.lowG : C.grav) * dt; if (p.vy < C.term) p.vy = C.term;
      /* horizontal: paredes 3D reales (solo a tu profundidad) */
      const oh = h, oy = p.y; h += p.vh * dt;
      for (const q of W.PL) {
        if (!act(q)) continue; const e = ext(q);
        if (d < e[2] - .3 || d > e[3] + .3) continue;
        if (!(p.y + C.step < q.top && p.y + C.hh > q.top - q.th)) continue;
        if (oh + C.hw <= e[0] + .001 && h + C.hw > e[0]) { h = e[0] - C.hw; p.vh = 0; }
        else if (oh - C.hw >= e[1] - .001 && h - C.hw < e[1]) { h = e[1] + C.hw; p.vh = 0; }
      }
      /* vertical: techo 3D y aterrizaje sobre lo aplanado */
      let ny = p.y + p.vy * dt;
      if (p.vy > 0) for (const q of W.PL) {
        if (!act(q)) continue; const e = ext(q), bot = q.top - q.th;
        if (h + .3 > e[0] && h - .3 < e[1] && d > e[2] - .3 && d < e[3] + .3 && p.y + C.hh <= bot + .02 && ny + C.hh > bot) { ny = bot - C.hh; p.vy = 0; }
      }
      p.y = ny; const was = p.gr; p.gr = false; let b = null;
      if (p.vy <= 0) for (const q of W.PL) {
        if (!act(q)) continue; const e = ext(q);
        if (h + .35 > e[0] && h - .35 < e[1] && oy >= q.top - .08 && p.y <= q.top) {
          if (!b || q.top > b.top + .01) b = q;
          else if (Math.abs(q.top - b.top) <= .01) { const eb = ext(b); if (Math.abs((e[2] + e[3]) / 2 - d) < Math.abs((eb[2] + eb[3]) / 2 - d)) b = q; }
        }
      }
      if (b) {
        const e = ext(b), m = Math.min(.6, (e[3] - e[2]) / 2), nd = cl(d, e[2] + m, e[3] - m);
        if (nd !== d) { const dd = nd - d; W.ox -= dd * DV[W.view][0]; W.oz -= dd * DV[W.view][1]; d = nd; }
        const fv = p.vy; p.y = b.top; p.vy = 0; p.gr = true; p.on = b; p.jumps = 0; if (!was) { p.sq = .3; emit('land', fv); }
        if (b.tram != null && Math.abs(h - H(b.tram, b.z)) < 1.3) { p.vy = C.tram; p.gr = false; p.on = null; p.jumps = 1; p.cut = false; p.sq = -.35; emit('tram'); }
        if (b.cp && b.cp > W.cp.n) { W.cp = { x: b.x, z: b.z, y: b.top, n: b.cp }; emit('cp', b); }
      } else p.on = null;
      p.x = h * RV[W.view][0] + d * DV[W.view][0]; p.z = h * RV[W.view][1] + d * DV[W.view][1];
      if (p.y < C.fall) die();
      const f = Math.pow(.0004, dt); W.ox *= f; W.oz *= f; p.sq *= Math.pow(.001, dt);
      interact(dt, h, d);
    }

    function interact(dt, h, d) {
      const t = W.t;
      const near = (x, y, z, rh, ry, rd) => Math.abs(H(x, z) - h) < rh && Math.abs(D(x, z) - d) < rd && Math.abs(y - (p.y + 1.1)) < ry;
      for (const it of W.items) if (it.on && near(it.x, it.y, it.z, 1.3, 1.7, 2.5)) {
        if (it.type === 'rice' && W.hearts >= 3) continue;
        it.on = 0;
        if (it.type === 'orb') { W.orbs++; emit('orb', W.orbs); } else if (it.type === 'rice') { W.hearts = Math.min(3, W.hearts + 1); emit('rice'); } else { W.score++; emit('scroll', W.score); }
      }
      for (const s of W.sp) if (Math.abs(H(s.x, s.z) - h) < s.w / 2 + .25 && Math.abs(D(s.x, s.z) - d) < 1.7 && p.y < s.top + .8) hurt();
      for (const e of W.EN) {
        if (!e.alive) continue;
        const s = Math.sin(t * e.sp + e.ph), c = Math.cos(t * e.sp + e.ph);
        if (e.ax === 'x') { e.x = e.cx + e.amp * s; e.z = e.cz; } else { e.z = e.cz + e.amp * s; e.x = e.cx; }
        e.y = e.t === 'fuego' ? e.cy + e.vy * Math.sin(t * 2.2 + e.ph) : e.cy; e.sd = c >= 0 ? 1 : -1;
        if (Math.abs(H(e.x, e.z) - h) < .85 && Math.abs(D(e.x, e.z) - d) < 1.6 && p.y < e.y + e.h && p.y + C.hh > e.y) {
          if (e.t === 'ninja' && p.vy < -2 && p.y > e.y + e.h * .5) { e.alive = 0; p.vy = 14; p.jumps = 1; p.gr = false; p.on = null; W.score += 3; emit('stomp', e); } else hurt();
        }
      }
      for (const c of W.cann) { c.tm -= dt; if (c.tm <= 0) { c.tm += c.per; W.FB.push({ x: c.x, y: c.y, z: c.z, vx: c.dx * c.spd, vz: c.dz * c.spd, life: 6 }); emit('cannon', c); } }
      for (let i = W.FB.length - 1; i >= 0; i--) {
        const f = W.FB[i]; f.x += f.vx * dt; f.z += f.vz * dt; f.life -= dt;
        if (Math.abs(H(f.x, f.z) - h) < .8 && Math.abs(D(f.x, f.z) - d) < 1 && f.y > p.y - .3 && f.y < p.y + C.hh + .3) { hurt(); f.life = 0; emit('boom', f); }
        if (f.life <= 0) W.FB.splice(i, 1);
      }
      for (let i = W.KU.length - 1; i >= 0; i--) {
        const q = W.KU[i]; q.x += q.vx * dt; q.z += q.vz * dt; q.life -= dt; let kill = q.life <= 0;
        const qh = H(q.x, q.z), qd = D(q.x, q.z);
        for (const e of W.EN) if (e.alive && Math.abs(H(e.x, e.z) - qh) < 1 && Math.abs(D(e.x, e.z) - qd) < 2 && Math.abs(e.y + e.h / 2 - q.y) < e.h / 2 + .5) { e.alive = 0; W.score += 2; kill = true; emit('kill', e); }
        for (const g of W.tg) if (!g.hit && Math.abs(H(g.x, g.z) - qh) < 1.1 && Math.abs(D(g.x, g.z) - qd) < 2.2 && Math.abs(g.y - q.y) < 1.3) { g.hit = true; kill = true; W.openGate(g.gate); emit('tambor', g); }
        for (const r of W.PL) if (r.brk && !r.open) { const e = ext(r); if (qh > e[0] - .6 && qh < e[1] + .6 && qd > e[2] - 1.5 && qd < e[3] + 1.5 && q.y > r.top - r.th - .3 && q.y < r.top + .3) { W.breakStone(r); kill = true; } }
        const B = W.boss; if (B.alive && B.st !== 'dormant' && B.hit <= 0 && Math.abs(H(B.x, B.z) - qh) < 1.6 && Math.abs(D(B.x, B.z) - qd) < 2.4 && q.y > B.y && q.y < B.y + B.h + .3) { bossHit(1); kill = true; }
        if (kill) W.KU.splice(i, 1);
      }
      for (const pd of W.pads) {
        if (pd.st === 1) { pd.tm -= dt; if (pd.tm <= 0) pd.st = 0; }
        if (pd.st === 0 && !pd.g.solved && p.gr && p.on === pd.q && Math.abs(p.x - pd.x) < 1.15 && Math.abs(p.z - pd.z) < 2.3) {
          if (pd.ok) { pd.g.solved = true; for (const o of pd.g.pads) o.st = o.ok ? 2 : 3; W.openGate(pd.g.gate); emit('acierto', pd.g); }
          else { pd.st = 1; pd.tm = 1.4; emit('error', pd); hurt(); }
        }
      }
      for (const s of W.SW) {
        const o = Math.sin(t * s.sp + s.ph) * s.amp; s.x = s.cx + (s.ax === 'x' ? o : 0); s.y = s.cy + (s.ax === 'y' ? o : 0); s.z = s.cz + (s.ax === 'z' ? o : 0);
        if (Math.abs(H(s.x, s.z) - h) < 1.15 && Math.abs(D(s.x, s.z) - d) < 1.25 && p.y < s.y + 1.1 && p.y + C.hh > s.y - 1.1) { hurt(); emit('sierra', s); }
      }
      bossStep(dt, h, d);
      for (const it of W.items) if (it.type === 'chest' && !it.done && Math.abs(H(it.x, it.z) - h) < 1.5 && Math.abs(D(it.x, it.z) - d) < 2.5 && Math.abs(it.y - p.y) < 2.2) { it.done = 1; W.score += it.amt; emit('cofre', it); }
      /* teletransportes: hay que quedarse encima, no basta con pasar corriendo */
      if (W.tpLock && Math.abs(p.x - W.tpLock.x) + Math.abs(p.z - W.tpLock.z) > 1.7) W.tpLock = null;
      let onTp = null; if (p.gr) for (const tp of W.TP) if (p.on === tp.q && tp !== W.tpLock && Math.abs(p.x - tp.x) < 1 && Math.abs(p.z - tp.z) < 2.4) onTp = tp;
      if (onTp) { W.tpDwell += dt; W.tpAt = onTp; if (W.tpDwell >= .7) {
        const to = W.TP.find(x => x.id === onTp.to), ox = p.x, oz = p.z; p.x = to.x; p.z = to.z; p.y = to.top; p.vh = p.vy = 0; p.gr = true; p.on = to.q; p.jumps = 0; W.ox += ox - p.x; W.oz += oz - p.z; W.tpLock = to; W.tpDwell = 0; emit('tele', to);
      } } else W.tpDwell = Math.max(0, W.tpDwell - dt * 2);
      W.curQ = null; for (const g of W.QS) if (!g.solved && Math.abs(p.x - g.hx) < 11 && Math.abs(p.z - g.hz) < 8 && Math.abs(p.y - g.hy) < 6) W.curQ = g;
      for (let i = 0; i < L_hints.length; i++) { const hh = L_hints[i]; if (!W._hint[i] && Math.hypot(p.x - hh.x, p.z - hh.z) < hh.r && Math.abs(p.y - (hh.y == null ? p.y : hh.y)) < 8) { W._hint[i] = 1; emit('hint', hh.m); } }
      const gl = W.PL.find(q => q.goal);
      if (!W.over && p.on === gl && Math.abs(h - H(W.portal.x, W.portal.z)) < 1.8) {
        if (W.orbs >= 3) { W.over = true; emit('win'); try{const v=JSON.parse(localStorage.getItem('ninja_escenas_v1'))||{};v['giratoriogano:'+(localStorage.getItem('ninja_escenas_jugando')||'local')]=1;localStorage.setItem('ninja_escenas_v1',JSON.stringify(v));}catch(e){} } else if (t - W._orbMsg > 3) { W._orbMsg = t; emit('faltanOrbes', 3 - W.orbs); }
      }
    }
    function bossHit(n) {
      const B = W.boss; B.hp -= n; B.hit = .4; emit('jefeGolpe', B);
      if (B.hp <= 0) { B.hp = 0; B.alive = 0; B.st = 'muerto'; W.WV.length = 0; for (const it of W.items) if (it.drop) it.on = 1; emit('jefe', B); }
    }
    /* Oni Guardián: camina por la arena, avisa (rojo), golpea el suelo y manda ondas; a media vida las manda también en profundidad */
    function bossStep(dt, h, d) {
      const B = W.boss, t = W.t; if (B.st === undefined) { B.st = 'dormant'; B.x = B.cx; B.hit = 0; B.tm = 0; B.n = 0; B.ph = 0; B.kind = 'x'; }
      for (let i = W.WV.length - 1; i >= 0; i--) {
        const w = W.WV[i]; w.x += w.vx * dt; w.z += w.vz * dt; w.life -= dt;
        if (Math.abs(H(w.x, w.z) - h) < .85 && Math.abs(D(w.x, w.z) - d) < 1.3 && p.y < B.y + 1) { hurt(); emit('golpeOnda', w); }
        if (w.life <= 0) W.WV.splice(i, 1);
      }
      if (!B.alive) return;
      B.z = L_boss_z; B.hit -= dt;
      if (B.st === 'dormant') { if (p.on === W.byId.f2) { B.st = 'walk'; B.tm = 1.8; emit('jefeInicia', B); } else return; }
      if (B.st === 'walk') { B.ph += dt * .9; B.x = B.cx + B.amp * Math.sin(B.ph); B.tm -= dt;
        if (B.tm <= 0) { B.n++; B.kind = B.hp <= 2 ? 'xz' : (B.hp <= 5 && B.n % 2 === 0) ? 'z' : 'x'; B.st = 'tele'; B.tm = .85; emit('telegrafia', B); } }
      else if (B.st === 'tele') { B.tm -= dt; if (B.tm <= 0) { B.st = 'slam'; B.tm = .5; const v = 9.5, y = B.y;
        if (B.kind !== 'z') { W.WV.push({ x: B.x, z: B.z, vx: v, vz: 0, life: 1.1, k: 'x' }, { x: B.x, z: B.z, vx: -v, vz: 0, life: 1.1, k: 'x' }); }
        if (B.kind !== 'x') { W.WV.push({ x: B.x, z: B.z, vx: 0, vz: v, life: 1.0, k: 'z' }, { x: B.x, z: B.z, vx: 0, vz: -v, life: 1.0, k: 'z' }); }
        emit('onda', B); } }
      else if (B.st === 'slam') { B.tm -= dt; if (B.tm <= 0) { B.st = 'walk'; B.tm = B.hp > 5 ? 2.4 : B.hp > 2 ? 1.8 : 1.3; } }
      if (Math.abs(H(B.x, B.z) - h) < 1.2 && Math.abs(D(B.x, B.z) - d) < 1.8 && p.y < B.y + B.h - .6) {
        if (p.vy < -3 && p.y > B.y + B.h - 1.5) { if (B.hit <= 0) { bossHit(2); p.vy = 16; p.jumps = 1; p.gr = false; p.on = null; emit('stomp', B); } } else hurt();
      }
    }
    const L_boss_z = L.boss.z;
    const L_hints = L.hints;
    W.step = step; W.respawn = respawn; W.hurt = hurt;
    return W;
  }
  return { crear, nivel, C, RV, DV };
});
