// Cielo natural del Nivel 1 (engine/nivel1/cielo.js): las nubes derivan SIEMPRE en un sentido, sin ir y venir, y se reciclan fuera de pantalla.
const assert = require('assert');
const C = require('../engine/nivel1/cielo.js');
let n = 0; const ok = (nombre, f) => { f(); n++; console.log('  ✓ ' + nombre); };
function rng(seed) { let a = seed; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
// el viento del nivel (ambiente.js): brisa + ráfagas que viajan; sube y baja entre ≈0.15 y 1.35
const viento = (x, T) => { const base = .28 + .12 * Math.sin(T * .33 + x * .0004), f = Math.sin(T * .55 + x / 900 + 1.3 * Math.sin(T * .12)), g = f > 0 ? f * f * f : 0; return base + g * .95; };
const W = 1280;

console.log('Cielo del Nivel 1');
ok('con la cámara quieta, ninguna nube retrocede jamás (15 minutos, con ráfagas)', () => {
  const R = rng(7), E = C.crear(W, R); let atras = 0, saltos = 0;
  const prev = E.nubes.map(c => C.pantallaX(c, 0));
  for (let f = 0; f < 60 * 900; f++) {
    const t = f / 60; C.avanzar(E, t, 0, viento(640, t), R);
    E.nubes.forEach((c, i) => { const x = C.pantallaX(c, 0), d = x - prev[i]; if (Math.abs(d) > 300) saltos++; else if (d > 1e-9) atras++; prev[i] = x; });
  }
  assert.strictEqual(atras, 0, 'una nube retrocedió ' + atras + ' veces'); assert.ok(saltos > 10, 'se reciclan al salir (' + saltos + ')');
});
ok('antes sí iban y venían: la fórmula vieja (viento × tiempo) hacía retroceder las nubes cientos de veces', () => {
  let atras = 0, x0 = null;
  for (let f = 0; f < 60 * 120; f++) { const t = 200 + f / 60, wv = viento(640, t), x = -(t * (14 + wv * 18)); if (x0 != null && x > x0) atras++; x0 = x; }
  assert.ok(atras > 100, 'la fórmula vieja retrocedía ' + atras + ' cuadros');
});
ok('la velocidad de deriva es suave: nunca da tirones aunque el viento cambie de golpe', () => {
  const R = rng(3), E = C.crear(W, R); let t = 0, maxAc = 0, vPrev = null; const x0 = E.nubes[10];   // una nube grande
  C.avanzar(E, 0, 0, .15, R);
  for (let f = 1; f < 60 * 60; f++) { t = f / 60; const raf = (Math.floor(t / 5) % 2) ? 1.35 : .15, xa = x0.x; C.avanzar(E, t, 0, raf, R); const d = xa - x0.x; if (d < 0 || d > 5) { vPrev = null; continue; } const v = d * 60; if (vPrev != null) maxAc = Math.max(maxAc, Math.abs(v - vPrev) * 60); vPrev = v; }
  assert.ok(maxAc < 2, 'aceleración brusca ' + maxAc.toFixed(2) + ' px/s²');
});
ok('la cámara las mueve con paralaje: más lejos = menos (cirros < lejanas < medias < cercanas)', () => {
  const p = C.CAPAS.map(c => c.par); for (let i = 1; i < p.length; i++) assert.ok(p[i] > p[i - 1]);
  const R = rng(5), E = C.crear(W, R); C.avanzar(E, 0, 0, .4, R); const a = E.nubes.map(c => C.pantallaX(c, 0)), b = E.nubes.map(c => C.pantallaX(c, 100));
  E.nubes.forEach((c, i) => assert.ok(Math.abs((a[i] - b[i]) - 100 * C.CAPAS[c.li].par) < 1e-9));
});
ok('al reciclarse una nube queda FUERA de la pantalla (no aparece de golpe en medio del cielo)', () => {
  const R = rng(11), E = C.crear(W, R); let reciclos = 0;
  for (let f = 0; f < 60 * 600; f++) { const t = f / 60, cam = 3000 + 2500 * Math.sin(t * .05); const antes = E.nubes.map(c => c.x); C.avanzar(E, t, cam, .5, R);
    E.nubes.forEach((c, i) => { if (Math.abs(c.x - antes[i]) > 300) { reciclos++; const x = C.pantallaX(c, cam); assert.ok(x >= W || x + c.w <= -20, 'reapareció a la vista en x=' + x.toFixed(0)); } }); }
  assert.ok(reciclos > 20);
});
ok('si el tiempo retrocede (reinicio del nivel) o salta, las nubes no se mueven ni se disparan', () => {
  const R = rng(2), E = C.crear(W, R); C.avanzar(E, 100, 0, .4, R); const x = E.nubes.map(c => c.x);
  C.avanzar(E, 5, 0, .4, R); assert.deepStrictEqual(E.nubes.map(c => c.x), x, 'tiempo atrás: sin movimiento');
  C.avanzar(E, 5000, 0, .4, R); E.nubes.forEach((c, i) => assert.ok(x[i] - c.x <= C.CAPAS[c.li].v * 1.2 * .1 + 1e-9 || Math.abs(c.x - x[i]) > 300, 'salto de tiempo acotado (dt ≤ 0,1 s)'));
});
ok('las aves cruzan el cielo y vuelven a esperar; las nubes usan sólo imágenes que existen en el repositorio', () => {
  const R = rng(9), E = C.crear(W, R); let vistas = 0, vio = false;
  for (let f = 0; f < 60 * 300; f++) { C.avesAvanzar(E, 1 / 60, R); if (E.aves.vuelo) { if (!vio) vistas++; vio = true; assert.ok(E.aves.vuelo.x > -400 && E.aves.vuelo.x < W + 400); } else vio = false; }
  assert.ok(vistas >= 5, 'bandadas en 5 minutos: ' + vistas);
  const fs = require('fs'), path = require('path'), src = fs.readFileSync(path.join(__dirname, '../engine/nivel1/cielo.js'), 'utf8');
  [...src.matchAll(/'(assets\/[^']+\.png)'/g)].forEach(m => assert.ok(fs.existsSync(path.join(__dirname, '..', m[1])), 'falta ' + m[1]));
});
ok('sin navegador (node) nubes() no rompe: devuelve false y profundidad.js usa su nube de siempre', () => { assert.strictEqual(C.nubes({ cx: {}, W, viento: null }, { t: 0, cam: 0 }, 1, 880, 190, 'A', '#fff', 2), false); });
console.log(n + ' pruebas del cielo OK');
