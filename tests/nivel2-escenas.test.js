// Pruebas de engine/nivel2/escenas.js (transición de zona y entrada del jefe).  Ejecutar: node tests/nivel2-escenas.test.js
const assert = require('assert');
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('  ✓ ' + name); };
const fakeCtx = () => { const calls = []; const base = { createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }) }; return new Proxy(base, { get: (t, k) => (k === 'calls' ? calls : (k in t ? t[k] : (...a) => { calls.push(String(k)); })), set: () => true }); };
const cargar = () => { delete require.cache[require.resolve('../engine/nivel2/escenas.js')]; return require('../engine/nivel2/escenas.js'); };
console.log('Nivel 2 · escenas');

ok('cambio de zona: se dibuja con barrido y rayas, y se retira al terminar', () => {
  const E = cargar(), S = { t: 10 }; E.zona(S, 'mina'); assert.strictEqual(S.esc.length, 1);
  S.t = 10.5; const cx = fakeCtx(); E.dibujar(cx, S, 960, 540); assert(cx.calls.includes('fill') && cx.calls.includes('stroke') && cx.calls.includes('fillRect'));
  S.t = 10 + E.DUR.zona + .01; E.dibujar(fakeCtx(), S, 960, 540); assert.strictEqual(S.esc.length, 0);
});
ok('entrada del jefe: ondas de choque y franjas de peligro', () => {
  const E = cargar(), S = { t: 5 }; E.jefe(S); S.t = 5.4; const cx = fakeCtx(); E.dibujar(cx, S, 960, 540);
  assert(cx.calls.includes('ellipse') && cx.calls.includes('clip'), 'ondas y franjas');
  S.t = 5 + E.DUR.jefe + .01; E.dibujar(fakeCtx(), S, 960, 540); assert.strictEqual(S.esc.length, 0);
});
ok('el tiempo es el del juego: con S.t quieto (pausa/hit-stop) la escena no avanza ni se borra', () => {
  const E = cargar(), S = { t: 3 }; E.zona(S, 'cielo'); for (let i = 0; i < 100; i++) E.dibujar(fakeCtx(), S, 960, 540); assert.strictEqual(S.esc.length, 1);
});
ok('si la partida se reinicia (S.t menor que el inicio) la escena se descarta', () => {
  const E = cargar(), S = { t: 50 }; E.jefe(S); S.t = 0; E.dibujar(fakeCtx(), S, 960, 540); assert.strictEqual(S.esc.length, 0);
});
ok('reducir movimiento: solo destellos suaves (sin barridos, rayas ni ondas)', () => {
  globalThis.matchMedia = () => ({ matches: true });
  try { const E = cargar(), S = { t: 0 }; E.zona(S, 'dunas'); E.jefe(S); S.t = .4; const cx = fakeCtx(); E.dibujar(cx, S, 960, 540);
    assert(!cx.calls.includes('stroke') && !cx.calls.includes('ellipse') && !cx.calls.includes('clip') && cx.calls.includes('fillRect')); }
  finally { delete globalThis.matchMedia; }
});
ok('apagado seguro: un fallo al dibujar apaga la capa sin romper el juego', () => {
  const E = cargar(), S = { t: 0 }; E.zona(S, 'mina'); S.t = .2; E.dibujar({ save() { throw new Error('boom'); } }, S, 960, 540);
  const cx = fakeCtx(); E.dibujar(cx, S, 960, 540); assert.strictEqual(cx.calls.length, 0); E._encender();
});
ok('sin cámara NCam no falla, y con cámara le pide un golpe y una luz', () => {
  const E = cargar(); assert.doesNotThrow(() => E.zona({ t: 0 }, 'mina'));
  const ll = []; globalThis.NCam = { n2: { golpe: (...a) => ll.push(['golpe', ...a]), luz: (...a) => ll.push(['luz', ...a]) } };
  try { E.jefe({ t: 0 }); assert(ll.some(x => x[0] === 'golpe' && x[3] > 0), 'hit-stop del jefe'); assert(ll.some(x => x[0] === 'luz')); } finally { delete globalThis.NCam; }
});
console.log(n + ' pruebas OK');
