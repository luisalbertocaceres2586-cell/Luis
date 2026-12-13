// Mundo vivo del Nivel 1 (engine/nivel1/vida.js): césped con resortes, mariposas y pajaritos que reaccionan.
const assert = require('assert');
const V = require('../engine/nivel1/vida.js');
let n = 0; const ok = (nombre, f) => { f(); n++; console.log('  ✓ ' + nombre); };
function rng(seed) { let a = seed; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
console.log('Mundo vivo del Nivel 1');
ok('el césped vuelve a su sitio (resorte amortiguado) y nunca se desborda, ni con saltos de tiempo grandes', () => {
  const t = { a: 0, v: 9 }; for (let i = 0; i < 600; i++) { V.resorte(t, i % 7 === 0 ? .2 : 1 / 60, 0); assert.ok(Math.abs(t.a) <= 1.25 && Number.isFinite(t.v)); }
  assert.ok(Math.abs(t.a) < .01 && Math.abs(t.v) < .05, 'reposo: a=' + t.a.toFixed(3));
  const u = { a: 0, v: 0 }; for (let i = 0; i < 400; i++) V.resorte(u, 1 / 60, .5); assert.ok(Math.abs(u.a - .5) < .01, 'se queda inclinado mientras lo empujan');
});
ok('el héroe empuja el césped hacia el lado contrario y más fuerte si corre; en el aire o lejos no lo toca', () => {
  const G = V.G; assert.ok(V.empuje(110, 100, G, 0) > 0 && V.empuje(90, 100, G, 0) < 0);
  assert.ok(Math.abs(V.empuje(110, 100, G, 400)) > Math.abs(V.empuje(110, 100, G, 0)));
  assert.strictEqual(V.empuje(300, 100, G, 400), 0); assert.strictEqual(V.empuje(110, 100, G - 300, 0), 0);
  assert.ok(V.sacudida(150, 100, 190, 7) > 0 && V.sacudida(50, 100, 190, 7) < 0 && V.sacudida(400, 100, 190, 7) === 0);
});
ok('las mariposas HUYEN del héroe y del puntero', () => {
  const R = rng(4), m = V.nuevaMariposa(500, R); m.x = 500; m.y = V.G - 90; m.vx = m.vy = 0;
  const d0 = Math.hypot(m.x - 470, m.y - (V.G - 50)); for (let i = 0; i < 60; i++) V.pasoMariposa(m, 1 / 60, { hx: 470, hy: V.G, cur: null, flores: [] }, R);
  assert.ok(Math.hypot(m.x - 470, m.y - (V.G - 50)) > d0 + 30, 'se alejó del héroe');
  const q = V.nuevaMariposa(800, R); q.x = 800; q.y = 400; q.vx = q.vy = 0; for (let i = 0; i < 40; i++) V.pasoMariposa(q, 1 / 60, { hx: -999, hy: V.G, cur: { x: 780, y: 400 }, flores: [] }, R);
  assert.ok(q.x > 800, 'se apartó del puntero');
});
ok('en calma se posan en una flor y despegan cuando el héroe se acerca', () => {
  const R = rng(8), m = V.nuevaMariposa(600, R); m.x = 600; m.y = V.G - 80; m.espera = 0; const flor = { x: 640, y: V.G - 40 }; let posada = false;
  for (let i = 0; i < 60 * 12 && !posada; i++) { V.pasoMariposa(m, 1 / 60, { hx: 100, hy: V.G, cur: null, flores: [flor] }, R); posada = m.estado === 'posada'; }
  assert.ok(posada, 'se posó'); assert.ok(Math.hypot(m.x - flor.x, m.y - flor.y) < 1);
  V.pasoMariposa(m, 1 / 60, { hx: 600, hy: V.G, cur: null, flores: [flor] }, R); assert.strictEqual(m.estado, 'vuela', 'despega al acercarse el héroe');
});
ok('los pajaritos picotean en el suelo sin salirse del suelo firme y echan a volar si te acercas', () => {
  const R = rng(5), suelo = x => x > 400 && x < 700, b = V.nuevaAve(550, R); let hubo = false;
  for (let i = 0; i < 60 * 60; i++) { V.pasoAve(b, 1 / 60, { hx: -2000, hy: V.G, cur: null, suelo }, R); assert.ok(b.estado === 'suelo' && b.x > 395 && b.x < 705, 'x=' + b.x); if (b.pico > 0) hubo = true; }
  assert.ok(hubo, 'picotea');
  const canto = V.pasoAve(b, 1 / 60, { hx: b.x - 100, hy: V.G, cur: null, suelo }, R); assert.strictEqual(b.estado, 'vuela'); assert.ok(canto, 'canta al salir volando');
  for (let i = 0; i < 60 * 12 && b.estado !== 'fin'; i++) V.pasoAve(b, 1 / 60, { hx: b.x - 100, hy: V.G, cur: null, suelo }, R); assert.strictEqual(b.estado, 'fin', 'sale del cielo y se retira');
});
ok('un toque/puntero cerca también espanta al pajarito', () => {
  const R = rng(1), b = V.nuevaAve(550, R); V.pasoAve(b, 1 / 60, { hx: -2000, hy: V.G, cur: { x: 540, y: V.G - 14 }, suelo: () => true }, R); assert.strictEqual(b.estado, 'vuela');
});
console.log(n + ' pruebas del mundo vivo OK');
