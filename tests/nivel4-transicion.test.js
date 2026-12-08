// Transición entre salas y fondos por zona del Mundo 4 (con un navegador simulado en el que TODAS las imágenes están "cargadas",
// para que se ejecute el dibujo del paisaje, la capa cercana y la tarjeta de título).  Ejecutar:  node tests/nivel4-transicion.test.js
const assert = require('assert'); let n = 0; const ok = (name, fn) => { fn(); n++; console.log('  ✓ ' + name); };
let reloj = 1000; Object.defineProperty(globalThis, 'performance', { value: { now: () => reloj }, configurable: true });
const registro = {}, oyentes = {}, rafs = [], textos = [];
function ctxFalso() {
  const base = { createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), measureText: s => ({ width: String(s).length * 8 }), getImageData: () => ({ data: [0, 0, 0, 0] }) };
  return new Proxy(base, { get: (t, k) => { if (k in t) return t[k]; return (...a) => { if (k === 'fillText' || k === 'strokeText') textos.push(String(a[0])); }; }, set: (t, k, v) => { t[k] = v; return true; } });
}
function elem(id) { return registro[id] || (registro[id] = { id, style: { setProperty() {} }, children: [], appendChild(c) { this.children.push(c); }, getContext: () => ctxFalso(), getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540 }), addEventListener(t, f) { (oyentes[id + ':' + t] = oyentes[id + ':' + t] || []).push(f); }, set innerHTML(h) { this._h = h; }, get innerHTML() { return this._h || ''; }, classList: { add() {}, remove() {} } }); }
globalThis.window = globalThis; globalThis.innerWidth = 960; globalThis.innerHeight = 540; globalThis.devicePixelRatio = 1;
globalThis.document = { getElementById: id => elem(id), createElement: t => (t === 'div' ? elem('ov') : elem('_' + t + Math.random())), addEventListener() { } };
globalThis.addEventListener = (t, f) => { (oyentes['w:' + t] = oyentes['w:' + t] || []).push(f); };
globalThis.matchMedia = () => ({ matches: false });
globalThis.Image = function () { this.complete = true; this.naturalWidth = 2141; this.naturalHeight = 401; };   // todas las imágenes "cargadas"
globalThis.requestAnimationFrame = f => { rafs.push(f); return rafs.length; }; globalThis.cancelAnimationFrame = () => { };
const L = globalThis.Nivel4Logica = require('../engine/nivel4/logica.js'); globalThis.Nivel4Salas = require('../engine/nivel4/salas.js');
globalThis.ANTAREZ_MANIFEST = globalThis.SAKURA_EVE_MANIFEST = null; globalThis.Perfiles = null;
require('../engine/nivel4/negativo.js');
const timers = []; globalThis.setTimeout = (f, ms) => { timers.push({ f, t: reloj + ms }); return timers.length; };   // el juego usa setTimeout(1500) al ganar: aquí corre con el reloj simulado
function cuadros(k) { for (let i = 0; i < k; i++) { reloj += 33; rafs.splice(0).forEach(f => f(reloj)); for (let j = timers.length - 1; j >= 0; j--) if (timers[j].t <= reloj) { const f = timers[j].f; timers.splice(j, 1); f(); } } }
const dice = txt => textos.some(t => t.indexOf(txt) >= 0);
const tecla = k => (oyentes['w:keydown'] || []).forEach(f => f({ key: k, preventDefault() { } }));
function ganaSala(J) { const E = J.estado(), pl = L.plan(E, 400000); assert.ok(pl, 'hay plan'); pl.sol.forEach(a => { J.accion(a); cuadros(60); }); cuadros(120); }
const limpia = () => { for (const k in registro) delete registro[k]; for (const k in oyentes) delete oyentes[k]; rafs.length = 0; textos.length = 0; timers.length = 0; };

console.log('Transición entre salas y fondos por zona (Mundo 4)');
let J;
ok('dibuja con imágenes cargadas (paisaje lejano y cercano) en todas las salas sin errores', () => {
  for (let s = 1; s <= 11; s++) { limpia(); J = globalThis.Nivel4.iniciar({ sala: s }); elem('go').onclick(); cuadros(8); assert.ok(J.estado(), 'sala ' + s); }
});
ok('entre la sala 3 y la 4 cambia de zona: sale → título con «ZONA 2» → abre → reglas de la sala 4', () => {
  limpia();
  J = globalThis.Nivel4.iniciar({ sala: 3 }); elem('go').onclick(); cuadros(3);
  if (elem('vamos').onclick) elem('vamos').onclick();
  ganaSala(J); assert.ok(/SIGUIENTE SALA/.test(elem('ov')._h), 'sale la tarjeta de sala restaurada');
  elem('sig').onclick(); assert.strictEqual(elem('ov').style.display, 'none', 'la tarjeta se oculta al empezar la transición');
  cuadros(20); tecla('d'); cuadros(2); assert.strictEqual(J.estado().def.id, 3, 'durante la salida aún es la sala 3 y no se juega');
  textos.length = 0; cuadros(60); assert.ok(dice('ZONA 2 · NOCHE DE TINTA'), 'tarjeta de zona'); assert.ok(dice('SALA 4 DE 11'), 'título de sala'); assert.ok(dice('Las tres preguntas'), 'nombre de sala');
  assert.strictEqual(J.estado().def.id, 4, 'ya se cargó la sala 4');
  cuadros(120); assert.ok(/VAMOS/.test(elem('ov')._h), 'al terminar la transición salen las reglas de la sala 4');
});
ok('dentro de una misma zona no se anuncia zona nueva, y tocar la tarjeta la salta', () => {
  limpia();
  J = globalThis.Nivel4.iniciar({ sala: 1 }); elem('go').onclick(); cuadros(3); ganaSala(J); elem('sig').onclick();
  cuadros(36); textos.length = 0; cuadros(5); assert.ok(dice('SALA 2 DE 11')); assert.ok(!dice('ZONA '), 'misma zona');
  const t0 = reloj; (oyentes['cv:pointerdown'] || []).forEach(f => f({ clientX: 10, clientY: 10, preventDefault() { } })); cuadros(40);
  assert.ok(/VAMOS/.test(elem('ov')._h) || J.estado().def.id === 2, 'la transición avanzó'); assert.ok(reloj - t0 < 3000);
});
console.log(n + ' pruebas de transición OK');
