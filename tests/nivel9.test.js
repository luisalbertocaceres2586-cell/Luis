// Pruebas del Mundo 9 (Lluvia de Shurikens): datos de los 8 subniveles, preguntas, puntos/estrellas/vidas y física (con matter-js si está instalado).
// La comprobación completa «¿se puede ganar cada ronda con cada pergamino?» la hace  node tools/n9-simular.js  (tarda unos minutos).
const assert = require('assert');
const fs = require('fs'), path = require('path');
const F = require('../engine/nivel9/fisica.js'), N = require('../engine/nivel9/niveles.js'), L = require('../engine/nivel9/logica.js');
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('  ✓ ' + name); };
let Matter = null; try { Matter = require('matter-js'); } catch (e) { /* opcional */ }

console.log('Datos');
ok('hay 4 zonas y 8 subniveles (2 por zona) con ids 9-1 … 9-8', () => {
  assert.strictEqual(N.ZONAS.length, 4); assert.deepStrictEqual(N.LISTA.map(l => l.id), ['9-1', '9-2', '9-3', '9-4', '9-5', '9-6', '9-7', '9-8']);
  N.ZONAS.forEach((z, i) => assert.strictEqual(N.deZona(i).length, 2, z.id));
  assert.strictEqual(N.siguiente('9-8'), null); assert.strictEqual(N.siguiente('9-1').id, '9-2');
});
ok('cada ronda trae exactamente tres pergaminos (P0, P1, P2), piezas conocidas y tiros válidos', () => {
  N.LISTA.forEach(l => {
    assert.ok(l.rondas.length >= 2, l.id); assert.ok(l.estrellas[0] < l.estrellas[1], l.id);
    l.rondas.forEach((r, i) => {
      const nombres = (r.piezas || []).map(p => p[0]).concat((r.colgantes || []).map(c => c.p)), placas = nombres.filter(x => /^P[0-2]$/.test(x)).sort();
      assert.deepStrictEqual(placas, ['P0', 'P1', 'P2'], l.id + ' R' + (i + 1));
      nombres.filter(x => !/^P[0-2]$/.test(x)).forEach(x => assert.ok(F.PIEZAS[x], l.id + ': pieza ' + x));
      assert.ok(r.tiros.length >= 4 && r.tiros.every(t => F.TIROS[t]), l.id + ' tiros');
    });
  });
});
ok('todas las imágenes que usa el nivel existen en el repo', () => {
  const faltan = Object.entries(N.ARTE).filter(([, p]) => /\.(png|jpg|webp)$/.test(p) && !fs.existsSync(path.join(__dirname, '..', p))).map(([k]) => k);
  const zonas = []; N.ZONAS.forEach(z => [z.fondo, z.lejos, z.suelo].forEach(p => { if (p && !fs.existsSync(path.join(__dirname, '..', p))) zonas.push(p); }));
  assert.deepStrictEqual(faltan.concat(zonas), []);
});
ok('la página y el registro apuntan a los archivos del mundo', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'nivel9.html'), 'utf8');
  ['engine/nivel9/fisica.js', 'engine/nivel9/niveles.js', 'engine/nivel9/logica.js', 'engine/nivel9/escena.js'].forEach(s => assert.ok(html.includes(s), s));
  assert.ok(fs.existsSync(path.join(__dirname, '..', 'engine/vendor/phaser.min.js')));
});

console.log('Preguntas, puntos y vidas');
ok('la pregunta es a×b con 3 opciones distintas, una correcta, y es repetible con la misma semilla', () => {
  for (let s = 1; s < 200; s++) {
    const q = L.pregunta([2, 3, 5, 7, 9], s), q2 = L.pregunta([2, 3, 5, 7, 9], s);
    assert.deepStrictEqual(q, q2); assert.strictEqual(q.ans, q.a * q.b); assert.strictEqual(new Set(q.opts).size, 3); assert.strictEqual(q.opts[q.correcta], q.ans);
    assert.ok(q.opts.every(v => v > 0));
  }
});
ok('no repite preguntas ya hechas del subnivel (cuando hay de dónde elegir)', () => {
  const usados = []; for (let i = 0; i < 7; i++) { const q = L.pregunta([7], 100 + i, usados); assert.ok(!usados.some(p => p[0] === q.a && p[1] === q.b), 'repetida'); usados.push([q.a, q.b]); }
});
ok('armarRonda entrega lo que necesita la física (opciones y correcta)', () => {
  const r = L.armarRonda(N.obtener('9-2'), 1, 77, []);
  assert.strictEqual(r.def.opciones.length, 3); assert.strictEqual(r.def.opciones[r.def.correcta], r.pregunta.ans); assert.ok(r.tiros.length >= 4);
});
ok('puntos: +5000 por acertar, +1500 por tiro sobrante, −800 por tropiezo; las estrellas dependen de puntos y tropiezos', () => {
  const nv = N.obtener('9-1'), P = L.crearPartida(nv, 1);
  L.ganarRonda(P, 2000, 2, 0); assert.strictEqual(P.puntos, 2000 + 5000 + 3000); assert.strictEqual(P.estado, 'jugando');
  L.ganarRonda(P, 500, 0, 2); assert.strictEqual(P.estado, 'ganado'); assert.strictEqual(P.puntos, 10000 + 500 + 5000 - 1600);
  assert.strictEqual(L.estrellas(P), 1, 'con 2 tropiezos solo 1 estrella');
  const Q = L.crearPartida(nv, 1); L.ganarRonda(Q, 9000, 2, 0); L.ganarRonda(Q, 9000, 2, 0); assert.strictEqual(L.estrellas(Q), 3);
  const R = L.crearPartida(nv, 1); L.ganarRonda(R, 4000, 0, 1); L.ganarRonda(R, 4000, 0, 0); assert.strictEqual(L.estrellas(R), 2);
});
ok('3 vidas: cada ronda sin tiros resta una; sin vidas se pierde el subnivel y no da estrellas', () => {
  const P = L.crearPartida(N.obtener('9-3'), 5); assert.strictEqual(P.vidas, 3);
  assert.strictEqual(L.perderRonda(P, 0), 'jugando'); assert.strictEqual(L.perderRonda(P, 0), 'jugando'); assert.strictEqual(L.perderRonda(P, 0), 'perdido');
  assert.strictEqual(L.estrellas(P), 0);
});
ok('los fallos se anotan una sola vez para el repaso final', () => {
  const P = L.crearPartida(N.obtener('9-1'), 1), q = { a: 7, b: 8 }; L.anotarFallo(P, q); L.anotarFallo(P, q); assert.strictEqual(P.fallos.length, 1);
});

console.log('Física');
ok('la velocidad del tiro crece con el jalón y se limita al máximo', () => {
  assert.strictEqual(F.velocidad(0, 0).u, 0);
  const a = F.velocidad(-60, 0), b = F.velocidad(-300, 0); assert.ok(Math.hypot(a.vx, a.vy) < Math.hypot(b.vx, b.vy)); assert.ok(Math.abs(Math.hypot(b.vx, b.vy) - F.VMAX) < 1e-9);
  const s = F.salida(0.7, 1); assert.ok(s.x < F.SX && s.y > F.SY, 'sale desde la bolsa jalada hacia atrás y abajo');
});
if (!Matter) console.log('  (matter-js no está instalado: se omiten las pruebas de simulación; instálalo con  npm i --no-save matter-js@0.19.0 )');
else {
  ok('cada castillo se asienta y queda quieto sin que caiga ningún pergamino', () => {
    N.LISTA.forEach(l => l.rondas.forEach((_, i) => {
      const rd = L.armarRonda(l, i, 99, []), M = F.crear(Matter, rd.def); M.asentar(170); for (let t = 0; t < 240; t++) M.paso();
      let mov = 0; M.piezas.forEach(P => { if (P.colgante) return; mov = Math.max(mov, Math.hypot(P.body.position.x - P.x0, P.body.position.y - P.y0)); });
      assert.ok(mov < 3, l.id + ' R' + (i + 1) + ' se movió ' + mov.toFixed(1)); assert.deepStrictEqual(M.caidas, [false, false, false], l.id + ' R' + (i + 1)); M.limpiar();
    }));
  });
  ok('la trayectoria prevista coincide con la simulada (la ayuda de puntería no miente)', () => {
    const M = F.crear(Matter, { semilla: 1, opciones: [1, 2, 3], correcta: 0, piezas: [] }); M.asentar(5);
    ['azul', 'acero'].forEach(tipo => { const so = F.salida(0.7, 0.8), Y = M.lanzar(tipo, so.vx, so.vy, { x: so.x, y: so.y }), pr = F.prediccion(tipo, so.vx, so.vy, 60, { x: so.x, y: so.y });
      for (let i = 0; i < 55; i++) { M.paso(); assert.ok(Math.hypot(Y.body.position.x - pr[i].x, Y.body.position.y - pr[i].y) < 1.5, tipo + ' paso ' + i); } });
  });
  ok('un tiro directo despierta y empuja al pergamino (no rebota como en una pared)', () => {
    const rd = L.armarRonda(N.obtener('9-6'), 0, 1234, []); let movio = false;
    for (let a = 0.25; a <= 0.8 && !movio; a += 0.02) {
      const M = F.crear(Matter, Object.assign({}, rd.def, { correcta: 0 })); M.asentar(170);
      const so = F.salida(a, 0.8); M.lanzar('azul', so.vx, so.vy, { x: so.x, y: so.y }); let golpeo = false;
      for (let t = 0; t < 110; t++) { M.paso(); if (M.drenar().some(e => e.t === 'golpe')) golpeo = true; }
      if (golpeo && Math.abs(M.placas[0].body.position.x - M.placas[0].x0) > 5) movio = true; M.limpiar();
    }
    assert.ok(movio, 'algún tiro debía mover al pergamino');
  });
  ok('el kunai explota con el toque, la dinamita rompe a sus vecinos y el pergamino que cae se avisa una sola vez', () => {
    const rd = L.armarRonda(N.obtener('9-4'), 0, 5, []), M = F.crear(Matter, rd.def); M.asentar(170);
    const t = M.piezas.find(p => p.mat === 'tnt'); M.explotar(t.body.position.x, t.body.position.y, 190, 1, true);
    for (let i = 0; i < 400; i++) M.paso(); const ev = M.drenar();
    assert.ok(ev.some(e => e.t === 'explota')); assert.ok(ev.filter(e => e.t === 'cae' && e.slot === 0).length <= 1);
  });
  ok('una cuerda se corta cuando el tiro la cruza y el pergamino cae', () => {
    const rd = L.armarRonda(N.obtener('9-5'), 0, 3, []), M = F.crear(Matter, Object.assign({}, rd.def, { correcta: 0 })); M.asentar(170);
    const c = M.cuerdas[0]; assert.ok(c.viva); M.lanzar('azul', 20, 0.0, { x: c.ax - 200, y: c.ay + 30 }); for (let t = 0; t < 90; t++) M.paso();
    assert.ok(!c.viva, 'la cuerda debía cortarse');
  });
  ok('las rondas se pueden ganar: prueba rápida de ronda 1 de 9-1 con cada pergamino como correcto', () => {
    const rd = L.armarRonda(N.obtener('9-1'), 0, 1234, []);
    for (let slot = 0; slot < 3; slot++) {
      let gano = false;
      for (let a = 0.15; a <= 1.3 && !gano; a += 0.05) for (let u = 0.6; u <= 1.001 && !gano; u += 0.05) {
        const M = F.crear(Matter, Object.assign({}, rd.def, { correcta: slot })); M.asentar(150); const so = F.salida(a, u); M.lanzar('azul', so.vx, so.vy, { x: so.x, y: so.y });
        for (let t = 0; t < 520; t++) { M.paso(); if (t > 40 && M.reposo()) break; } gano = M.caidas[slot] && M.caidas.filter((c, i) => c && i !== slot).length === 0; M.limpiar();
      }
      assert.ok(gano, 'sin solución para el pergamino ' + slot);
    }
  });
}
console.log('\n' + n + ' pruebas del Mundo 9 OK');
