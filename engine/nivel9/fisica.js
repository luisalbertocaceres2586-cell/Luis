/* Mundo 9 · Lluvia de Shurikens — FÍSICA (sin dibujo, sin DOM). Funciona igual en Node y en el navegador:
   recibe el espacio de nombres de Matter (en el navegador es Phaser.Physics.Matter.Matter, el mismo que empaqueta Phaser).
   Así las pruebas de Node simulan EXACTAMENTE lo que verá el jugador y comprueban que cada ronda se puede ganar.

   Mundo en píxeles, y hacia abajo. Suelo: y = GY. Honda: (SX, SY).
   Una ronda se arma con una lista de piezas que «caen» una sobre otra en el orden dado:  [nombre, x, extra?]
     'P0' 'P1' 'P2' son los 3 pergaminos con las respuestas (el motor decide cuál lleva la correcta).
   Cada paso (1/60 s) deja eventos en  mundo.eventos  para que la pantalla los anime:
     {t:'golpe', x,y, f}  {t:'rompe', id, mat, x,y, pts}  {t:'grieta', id, etapa}  {t:'explota', x,y,r}
     {t:'cae', slot, correcta, via, x,y}  {t:'cuerda', x,y}  {t:'proy', ...}  {t:'tap', tipo, x,y}  {t:'finProy', id}              */
(/** @param {any} root @param {(...deps: any[]) => any} factory */ function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Nivel9Fisica = factory();
})(typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const WW = 1600, WH = 720, GY = 640, SX = 232, SY = 452;     // mundo, suelo y honda
  const G = 1.2, VMAX = 21.5, VMIN = 7, PULL = 118;             // gravedad (× Matter), velocidad máx./mín. del tiro (px por paso), estirón máximo de la liga (px)
  const DT = 1000 / 60;
  const E0 = 70;                                                // energía de impacto que se ignora (roces y apoyos)

  // Materiales: dens = densidad · fr = fricción · rs = rebote · e = energía de impacto que aguanta (cada «golpe fuerte» le quita vida)
  const MAT = {
    madera:  { dens: 0.0014, fr: 0.6,  rs: 0.05, e: 560,  pts: 500 },
    piedra:  { dens: 0.0026, fr: 0.85, rs: 0.03, e: 2300, pts: 900 },
    hielo:   { dens: 0.0011, fr: 0.03, rs: 0.08, e: 260,  pts: 350 },
    cristal: { dens: 0.0016, fr: 0.35, rs: 0.12, e: 1500, pts: 800 },   // 3 etapas (intacto · fisurado · por romperse)
    tnt:     { dens: 0.0013, fr: 0.55, rs: 0.05, e: 160,  pts: 1200 },
    guardia: { dens: 0.0012, fr: 0.5,  rs: 0.05, e: 480,  pts: 3000 },
    placa:   { dens: 0.0007, fr: 0.32, rs: 0.04, e: Infinity, pts: 0 }
  };
  // Piezas: w×h en píxeles, mat, img (clave de imagen que usa la pantalla), ch = esquina cortada (la caja no «se clava» en las esquinas)
  const PIEZAS = {
    caja:    { w: 72,  h: 72,  mat: 'madera',  img: 'caja' },
    caja2:   { w: 72,  h: 72,  mat: 'madera',  img: 'caja2' },
    barril:  { w: 66,  h: 84,  mat: 'madera',  img: 'barril', ch: 12 },
    tabla:   { w: 196, h: 34,  mat: 'madera',  img: 'bambu' },
    tablaC:  { w: 120, h: 34,  mat: 'madera',  img: 'bambu' },
    poste:   { w: 34,  h: 124, mat: 'madera',  img: 'bambu', rot: 90 },
    posteL:  { w: 34,  h: 184, mat: 'madera',  img: 'bambu', rot: 90 },
    roca:    { w: 96,  h: 84,  mat: 'piedra',  img: 'roca', ch: 26 },
    losa:    { w: 176, h: 58,  mat: 'piedra',  img: 'losa' },
    pilar:   { w: 58,  h: 168, mat: 'piedra',  img: 'muro' },
    pilarC:  { w: 58,  h: 108, mat: 'piedra',  img: 'muro' },
    hielo:   { w: 72,  h: 72,  mat: 'hielo',   img: 'hielo', ch: 5 },
    cristal: { w: 70,  h: 80,  mat: 'cristal', img: 'cristal', ch: 10 },
    tnt:     { w: 70,  h: 82,  mat: 'tnt',     img: 'tnt', ch: 10 },
    guardia: { w: 50,  h: 88,  mat: 'guardia', img: 'ninja_sombra', ch: 8 },
    arquero: { w: 50,  h: 90,  mat: 'guardia', img: 'ninja_arquero', ch: 8 },
    placa:   { w: 122, h: 64,  mat: 'placa',   img: 'placa' }
  };
  // Tiros: r = radio · dens · fa = fricción del aire · img · nombre · tap = qué hace al tocar de nuevo en el aire
  const TIROS = {
    azul:    { r: 23, dens: 0.0050, fa: 0.002, img: 'shu_azul',    nombre: 'Shuriken azul',   tap: 'impulso',  txt: 'Toca en el aire: ¡acelera!' },
    dorado:  { r: 21, dens: 0.0036, fa: 0.002, img: 'shu_dorado',  nombre: 'Shuriken triple', tap: 'triple',   txt: 'Toca en el aire: ¡se divide en 3!' },
    acero:   { r: 25, dens: 0.0080, fa: 0.001, img: 'shu_acero',   nombre: 'Shuriken pesado', tap: 'picado',   txt: 'Toca en el aire: ¡cae en picada!' },
    kunai:   { r: 20, dens: 0.0040, fa: 0.002, img: 'kunai',       nombre: 'Kunai explosivo', tap: 'explota',  txt: 'Toca en el aire: ¡explota!' },
    sakura:  { r: 22, dens: 0.0030, fa: 0.002, img: 'orbe_sakura', nombre: 'Orbe de Sakura',  tap: 'viento',   txt: 'Toca en el aire: ¡ráfaga que empuja!' },
    antarez: { r: 22, dens: 0.0034, fa: 0.002, img: 'orbe_antarez',nombre: 'Tajo de Antarez', tap: 'fuego',    txt: 'Toca en el aire: ¡quema la madera!' }
  };

  function azar(S) {                                             // generador determinista (mulberry32)
    S.sem = (S.sem + 0x6D2B79F5) | 0;
    let t = Math.imul(S.sem ^ (S.sem >>> 15), 1 | S.sem);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Coloca las piezas «cayendo» una sobre otra. Devuelve rectángulos {nombre,x,y,w,h,...} con y = centro. */
  function armar(def) {
    const rects = [], est = (def.estaticos || []).map(s => ({ x: s.x, y: s.y, w: s.w, h: s.h, est: true }));
    const tope = (x0, x1) => {
      let top = GY;
      est.forEach(e => { if (x1 > e.x - e.w / 2 + 3 && x0 < e.x + e.w / 2 - 3) top = Math.min(top, e.y - e.h / 2); });
      rects.forEach(r => { if (x1 > r.x - r.w / 2 + 3 && x0 < r.x + r.w / 2 - 3) top = Math.min(top, r.y - r.h / 2); });
      return top;
    };
    (def.piezas || []).forEach(p => {
      const nombre = p[0], x = p[1], ex = p[2] || {};
      const slot = /^P[0-2]$/.test(nombre) ? +nombre[1] : -1, base = PIEZAS[slot >= 0 ? 'placa' : nombre];
      if (!base) throw new Error('pieza desconocida: ' + nombre);
      const w = base.w, h = base.h, top = ex.y != null ? ex.y + h / 2 : tope(x - w / 2, x + w / 2);
      rects.push({ nombre: slot >= 0 ? 'placa' : nombre, slot, x, y: top - h / 2 - 0.4, w, h, ang: ex.ang || 0 });
    });
    return { rects, est };
  }

  /** @param {any} Matter  @param {any} def  {piezas,estaticos,colgantes,viento,tiros,opciones:[a,b,c],correcta:0..2,semilla}  */
  function crear(Matter, def, op) {
    const { Engine, Composite, Bodies, Body, Events, Constraint, Sleeping } = Matter;
    op = op || {};
    const engine = Engine.create({ enableSleeping: true, positionIterations: 12, velocityIterations: 9, constraintIterations: 4 });
    engine.gravity.y = G;
    const S = { sem: (def.semilla == null ? 7 : def.semilla) | 0 };
    const M = {
      engine, Matter, def, eventos: [], piezas: [], placas: [null, null, null], proy: [], cuerdas: [], pasos: 0, puntos: 0, vientoA: 0,
      correcta: def.correcta, opciones: def.opciones || ['?', '?', '?'], caidas: [false, false, false], enRonda: true, sigId: 1,
      contactos: 0, rompidas: 0, guardiasTotal: 0, guardiasCaidas: 0, quietos: 0, sombra: null
    };
    const add = b => { Composite.add(engine.world, b); return b; };

    // suelo y paredes
    M.suelo = add(Bodies.rectangle(WW / 2, GY + 60, WW * 3, 120, { isStatic: true, friction: 0.9, restitution: 0.02, label: 'suelo' }));
    M.suelo.n9 = { tipo: 'suelo' };
    (def.estaticos || []).forEach(s => {
      const b = add(Bodies.rectangle(s.x, s.y, s.w, s.h, { isStatic: true, friction: 0.9, restitution: 0.02, label: 'estatico', chamfer: s.ch ? { radius: s.ch } : undefined }));
      b.n9 = { tipo: 'estatico', img: s.img || null, w: s.w, h: s.h };
    });

    // piezas
    const arm = armar(def);
    arm.rects.forEach(r => {
      const base = PIEZAS[r.nombre], mat = MAT[base.mat];
      const b = Bodies.rectangle(r.x, r.y, r.w, r.h, {
        density: mat.dens, friction: mat.fr, frictionStatic: Math.max(0.5, mat.fr), restitution: mat.rs, frictionAir: 0.012, slop: 0.04, sleepThreshold: 50,
        chamfer: base.ch ? { radius: base.ch } : undefined, label: 'pieza'
      });
      const hp = r.nombre === 'placa' ? Infinity : 1;
      const P = { id: M.sigId++, nombre: r.nombre, mat: base.mat, img: base.img, rot: base.rot || 0, w: r.w, h: r.h, body: b, hp, etapa: 0, vivo: true, slot: r.slot, x0: r.x, y0: r.y, tocoSuelo: false, lento: 0, guardia: base.mat === 'guardia' };
      if (r.slot >= 0) { P.valor = M.opciones[r.slot]; P.correcta = r.slot === M.correcta; M.placas[r.slot] = P; }
      if (P.guardia) M.guardiasTotal++;
      b.n9 = { tipo: 'pieza', P };
      M.piezas.push(P); add(b);
    });

    // cuerdas: una pieza (o pergamino) cuelga de un punto fijo; un tiro que cruza la cuerda la corta
    (def.colgantes || []).forEach(c => {
      const nombre = c.p, slot = /^P[0-2]$/.test(nombre) ? +nombre[1] : -1, base = PIEZAS[slot >= 0 ? 'placa' : nombre], mat = MAT[base.mat];
      const y = c.y + c.largo + base.h / 2;
      const b = Bodies.rectangle(c.x, y, base.w, base.h, { density: mat.dens, friction: mat.fr, restitution: mat.rs, frictionAir: 0.012, chamfer: base.ch ? { radius: base.ch } : undefined, label: 'pieza', sleepThreshold: 9999 });
      const P = { id: M.sigId++, nombre: slot >= 0 ? 'placa' : nombre, mat: base.mat, img: base.img, rot: base.rot || 0, w: base.w, h: base.h, body: b, hp: slot >= 0 ? Infinity : 1, etapa: 0, vivo: true, slot, x0: c.x, y0: y, tocoSuelo: false, lento: 0, guardia: base.mat === 'guardia', colgante: true };
      if (slot >= 0) { P.valor = M.opciones[slot]; P.correcta = slot === M.correcta; M.placas[slot] = P; }
      if (P.guardia) M.guardiasTotal++;
      b.n9 = { tipo: 'pieza', P };
      add(b); M.piezas.push(P);
      const k = Constraint.create({ pointA: { x: c.x, y: c.y }, bodyB: b, pointB: { x: 0, y: -base.h / 2 + 4 }, length: c.largo, stiffness: 0.95, damping: 0.02 });
      add(k);
      M.cuerdas.push({ k, ax: c.x, ay: c.y, P, viva: true, largo: c.largo });
    });

    // ------------------------------------------------------------------ colisiones → daño
    const masa = b => (b.isStatic ? Infinity : b.mass);
    const Pde = b => (b.n9 && b.n9.tipo === 'pieza' ? b.n9.P : null);
    const Yde = b => (b.n9 && b.n9.tipo === 'proy' ? b.n9.Y : null);
    function dañar(P, d, x, y) {
      if (!P.vivo || !isFinite(P.hp) || d <= 0) return;
      const antes = P.hp; P.hp -= d;
      if (P.mat === 'cristal') { const et = P.hp > 0.66 ? 0 : P.hp > 0.33 ? 1 : 2; if (et !== P.etapa && P.hp > 0) { P.etapa = et; M.eventos.push({ t: 'grieta', id: P.id, etapa: et, x, y }); } }
      if (P.hp <= 0 && antes > 0) romper(P, x == null ? P.body.position.x : x, y == null ? P.body.position.y : y);
    }
    function romper(P, x, y) {
      if (!P.vivo) return;
      P.vivo = false; M.rompidas++;
      const pts = MAT[P.mat].pts; M.puntos += pts;
      M.eventos.push({ t: 'rompe', id: P.id, mat: P.mat, img: P.img, x: P.body.position.x, y: P.body.position.y, w: P.w, h: P.h, pts, ang: P.body.angle });
      if (P.guardia) M.guardiasCaidas++;
      Composite.remove(engine.world, P.body);
      M.cuerdas.forEach(c => { if (c.viva && c.P === P) { c.viva = false; Composite.remove(engine.world, c.k); } });
      if (P.mat === 'tnt') explotar(P.body.position.x, P.body.position.y, 190, 1, true);
    }
    function explotar(x, y, r, f, daño) {
      M.eventos.push({ t: 'explota', x, y, r });
      engine.world.bodies.forEach(b => {
        if (b.isStatic) return;
        const dx = b.position.x - x, dy = b.position.y - y, d = Math.hypot(dx, dy);
        if (d > r) return;
        const k = 1 - d / r, nx = d < 1 ? 0 : dx / d, ny = d < 1 ? -1 : dy / d;
        Sleeping.set(b, false);
        const imp = b.mass * (0.011 * f) * (0.35 + k) * 16;
        Body.applyForce(b, b.position, { x: nx * imp * 0.1, y: (ny - 0.35) * imp * 0.1 });
        const P = Pde(b); if (P && daño) dañar(P, k * 2.2 * f * (P.mat === 'piedra' ? 0.5 : 1), b.position.x, b.position.y);
      });
    }
    M.explotar = explotar;

    Events.on(engine, 'collisionStart', ev => {
      ev.pairs.forEach(pr => {
        const A = pr.bodyA, B = pr.bodyB;
        if (A.isSensor || B.isSensor) return;
        const nx = pr.collision.normal.x, ny = pr.collision.normal.y;
        const vn = Math.abs((A.velocity.x - B.velocity.x) * nx + (A.velocity.y - B.velocity.y) * ny);
        const mA = masa(A), mB = masa(B), me = mA === Infinity ? mB : mB === Infinity ? mA : (mA * mB) / (mA + mB);
        const E = 0.5 * me * vn * vn, pa = Pde(A), pb = Pde(B), ya = Yde(A), yb = Yde(B), y = ya || yb;
        const px = pr.collision.supports && pr.collision.supports[0] ? pr.collision.supports[0].x : (A.position.x + B.position.x) / 2;
        const py = pr.collision.supports && pr.collision.supports[0] ? pr.collision.supports[0].y : (A.position.y + B.position.y) / 2;
        if (y) { y.toco = true; M.contactos++; }
        if (E > 60) { if (!A.isStatic && A.isSleeping) Sleeping.set(A, false); if (!B.isStatic && B.isSleeping) Sleeping.set(B, false); }
        if (E > 140) M.eventos.push({ t: 'golpe', x: px, y: py, f: E, proy: !!y });
        [[pa, A], [pb, B]].forEach(([P]) => {
          if (!P) return;
          if (P.slot >= 0 && (A === M.suelo || B === M.suelo)) caer(P, 'suelo');
          if (!isFinite(P.hp)) return;
          const bonus = y && y.fuego && P.mat === 'madera' ? 2.2 : 1;
          const d = (E - E0) / MAT[P.mat].e * bonus;
          if (d > 0) dañar(P, d, px, py);
        });
      });
    });

    function caer(P, via) {
      if (P.slot < 0 || M.caidas[P.slot]) return;
      M.caidas[P.slot] = true; P.cayo = true;
      M.eventos.push({ t: 'cae', slot: P.slot, correcta: P.correcta, via, x: P.body.position.x, y: P.body.position.y });
    }

    // ------------------------------------------------------------------ tiros
    function lanzar(tipo, vx, vy, desde) {
      const T = TIROS[tipo]; if (!T) throw new Error('tiro desconocido: ' + tipo);
      const x = desde ? desde.x : SX, y = desde ? desde.y : SY;
      const b = Bodies.circle(x, y, T.r, { density: T.dens, friction: 0.3, restitution: 0.28, frictionAir: T.fa, label: 'proy', sleepThreshold: 9999 });
      const Y = { id: M.sigId++, tipo, r: T.r, body: b, usado: false, toco: false, lento: 0, edad: 0, fuego: false, hijo: false };
      b.n9 = { tipo: 'proy', Y };
      add(b); Body.setVelocity(b, { x: vx, y: vy }); Body.setAngularVelocity(b, 0.35);
      M.proy.push(Y); M.eventos.push({ t: 'proy', id: Y.id, tipo, x, y });
      return Y;
    }
    function activar() {
      const Y = M.proy.find(p => !p.usado && !p.toco && !p.hijo); if (!Y) return false;
      Y.usado = true; const b = Y.body, T = TIROS[Y.tipo], v = b.velocity, p = b.position;
      M.eventos.push({ t: 'tap', tipo: Y.tipo, x: p.x, y: p.y });
      if (T.tap === 'impulso') { Body.setVelocity(b, { x: v.x * 1.55, y: v.y * 1.25 }); }
      else if (T.tap === 'triple') {
        [-0.2, 0.2].forEach(a => {
          const c = Math.cos(a), s = Math.sin(a), h = lanzar(Y.tipo, v.x * c - v.y * s, v.x * s + v.y * c, { x: p.x, y: p.y }); h.usado = true; h.hijo = true;
        });
        Body.setVelocity(b, { x: v.x, y: v.y });
      }
      else if (T.tap === 'picado') { Body.setVelocity(b, { x: Math.max(3, v.x * 0.35), y: 25 }); Body.setAngularVelocity(b, 0.6); }
      else if (T.tap === 'explota') { explotar(p.x, p.y, 175, 1.05, true); Y.muerto = true; }
      else if (T.tap === 'viento') { explotar(p.x, p.y, 230, 0.9, false); Body.setVelocity(b, { x: v.x * 0.6, y: v.y * 0.6 }); }
      else if (T.tap === 'fuego') { Y.fuego = true; explotar(p.x, p.y, 125, 0.35, true); Body.setVelocity(b, { x: v.x * 1.15, y: v.y * 1.1 }); }
      return true;
    }
    M.lanzar = lanzar; M.activar = activar;

    // ------------------------------------------------------------------ cuerdas: ¿el tiro cruzó la cuerda en este paso?
    const cruza = (p0, p1, a, b2, r) => {                        // distancia entre el segmento p0→p1 y a→b2 menor que r
      const sd = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1; let t = ((px - ax) * dx + (py - ay) * dy) / l; t = Math.max(0, Math.min(1, t)); return Math.hypot(px - (ax + t * dx), py - (ay + t * dy)); };
      for (let i = 0; i <= 4; i++) { const u = i / 4, px = p0.x + (p1.x - p0.x) * u, py = p0.y + (p1.y - p0.y) * u; if (sd(px, py, a.x, a.y, b2.x, b2.y) < r) return true; }
      return false;
    };
    function revisarCuerdas() {
      M.cuerdas.forEach(c => {
        if (!c.viva) return;
        const b = c.P.body, fin = { x: b.position.x + Math.sin(b.angle) * (c.P.h / 2 - 4) * -1, y: b.position.y - Math.cos(b.angle) * (c.P.h / 2 - 4) };
        for (const Y of M.proy) {
          const q = Y.body; if (!q || !Y.prev) continue;
          if (cruza(Y.prev, q.position, { x: c.ax, y: c.ay }, fin, Y.r * 0.7 + 3)) {
            c.viva = false; c.P.cuerdaCortada = true; Composite.remove(engine.world, c.k); Sleeping.set(b, false);
            M.eventos.push({ t: 'cuerda', x: (c.ax + fin.x) / 2, y: (c.ay + fin.y) / 2, ax: c.ax, ay: c.ay, bx: fin.x, by: fin.y });
            break;
          }
        }
      });
    }

    // ------------------------------------------------------------------ un paso (1/60 s)
    function paso() {
      M.pasos++;
      const viento = def.viento ? def.viento * Math.sin(M.pasos / (def.vientoPer || 140)) + (def.vientoBase || 0) : 0; M.vientoA = viento;
      M.proy.forEach(Y => { Y.prev = { x: Y.body.position.x, y: Y.body.position.y }; });
      // Matter no despierta a tiempo a una pieza dormida que recibe un golpe directo (el tiro «rebotaría en una pared»): se despiertan las que están al alcance del tiro antes del paso
      M.proy.forEach(Y => {
        const p = Y.body.position, v = Y.body.velocity, al = Y.r + Math.hypot(v.x, v.y) + 14;
        M.piezas.forEach(P => { if (P.vivo && P.body.isSleeping) { const q = P.body.position; if (Math.abs(q.x - p.x) < al + P.w / 2 && Math.abs(q.y - p.y) < al + P.h / 2) Sleeping.set(P.body, false); } });
      });
      if (viento) {
        const empuja = b => { if (!b.isStatic && !b.isSleeping) Body.applyForce(b, b.position, { x: viento * b.mass / 277.8, y: 0 }); };
        M.proy.forEach(Y => empuja(Y.body));
        M.piezas.forEach(P => { if (P.vivo && (P.slot >= 0 || P.mat === 'hielo')) empuja(P.body); });
      }
      Engine.update(engine, DT);
      revisarCuerdas();
      // pergaminos: ¿se cayeron fuera del mundo o bajaron mucho y quedaron quietos?
      M.placas.forEach(P => {
        if (!P || P.cayo) return;
        const p = P.body.position, v = Math.hypot(P.body.velocity.x, P.body.velocity.y);
        if (p.y > GY + 40 || p.x < -150 || p.x > WW + 250) { caer(P, 'fuera'); return; }
        // «cayó» = ya no está donde estaba (se movió > 85 px) y se quedó quieto en otro sitio; el que cuelga de cuerda solo cuenta si la cuerda se cortó
        if (!P.colgante || P.cuerdaCortada) { const desp = Math.hypot(p.x - P.x0, p.y - P.y0); if (desp > 85) { P.lento = v < 0.45 ? P.lento + 1 : 0; if (P.lento > 40) caer(P, 'movida'); } else P.lento = 0; }
      });
      // tiros: terminan cuando se salen, se quedan quietos o pasa mucho tiempo
      for (let i = M.proy.length - 1; i >= 0; i--) {
        const Y = M.proy[i], b = Y.body, p = b.position, v = Math.hypot(b.velocity.x, b.velocity.y); Y.edad++;
        Y.lento = Y.toco && v < 0.9 ? Y.lento + 1 : 0;
        if (Y.muerto || p.x > WW + 400 || p.x < -300 || p.y > GY + 300 || Y.lento > 60 || Y.edad > 540) {
          Composite.remove(engine.world, b); M.proy.splice(i, 1); M.eventos.push({ t: 'finProy', id: Y.id, x: p.x, y: p.y });
        }
      }
      // piezas que salen del mundo
      M.piezas.forEach(P => { if (P.vivo && (P.body.position.y > GY + 260 || P.body.position.x > WW + 500 || P.body.position.x < -400)) { P.vivo = false; Composite.remove(engine.world, P.body); M.cuerdas.forEach(c => { if (c.P === P && c.viva) { c.viva = false; Composite.remove(engine.world, c.k); } }); } });
      // ¿todo quieto?
      let vmax = 0; M.piezas.forEach(P => { if (P.vivo && !P.body.isSleeping) vmax = Math.max(vmax, Math.hypot(P.body.velocity.x, P.body.velocity.y)); });
      M.quietos = (M.proy.length === 0 && vmax < 0.35) ? M.quietos + 1 : 0;
    }
    M.paso = paso;
    M.reposo = () => M.quietos > 45;
    M.drenar = () => { const e = M.eventos; M.eventos = []; return e; };

    /** Calienta el castillo: lo deja asentado y dormido para que no tiemble al empezar. */
    M.asentar = pasos => {
      for (let i = 0; i < (pasos || 140); i++) Engine.update(engine, DT);
      M.piezas.forEach(P => { if (P.vivo) { Body.setVelocity(P.body, { x: 0, y: 0 }); Body.setAngularVelocity(P.body, 0); if (!P.colgante) Sleeping.set(P.body, true); } });
      M.piezas.forEach(P => { P.x0 = P.body.position.x; P.y0 = P.body.position.y; });
      M.eventos = []; M.pasos = 0; M.quietos = 0;
      M.caidas = [false, false, false]; M.piezas.forEach(P => { P.cayo = false; P.lento = 0; });
    };
    M.limpiar = () => { Events.off(engine); Composite.clear(engine.world, false); Engine.clear(engine); };
    return M;
  }

  /** Convierte el jalón (del punto de la honda al punto de la liga) en velocidad de tiro. */
  function velocidad(dx, dy) {
    const d = Math.hypot(dx, dy), u = Math.min(1, d / PULL), v = VMIN + (VMAX - VMIN) * u;
    return d < 1 ? { vx: 0, vy: 0, u: 0 } : { vx: dx / d * v, vy: dy / d * v, u };
  }
  /** Salida del tiro para un ángulo (rad, hacia arriba-derecha) y una fuerza u (0–1): la bolsa está jalada hacia atrás y el tiro sale desde ahí. */
  function salida(ang, u) {
    const d = u * PULL, v = VMIN + (VMAX - VMIN) * u;
    return { x: SX - Math.cos(ang) * d, y: SY + Math.sin(ang) * d, vx: Math.cos(ang) * v, vy: -Math.sin(ang) * v };
  }
  /** Trayectoria prevista (sin choques) con la misma integración de Matter. */
  function prediccion(tipo, vx, vy, n, desde) {
    const T = TIROS[tipo] || TIROS.azul, pts = []; let x = desde ? desde.x : SX, y = desde ? desde.y : SY;
    for (let i = 0; i < (n || 120); i++) { vx *= (1 - T.fa); vy *= (1 - T.fa); vy += G * 0.2778; x += vx; y += vy; pts.push({ x, y }); if (y > GY + 40 || x > WW + 100) break; }
    return pts;
  }

  return { WW, WH, GY, SX, SY, G, VMAX, VMIN, PULL, DT, MAT, PIEZAS, TIROS, crear, armar, velocidad, prediccion, salida, azar };
});
