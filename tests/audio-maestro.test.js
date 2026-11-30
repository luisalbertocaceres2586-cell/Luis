// Pruebas de engine/core/audio-maestro.js. Ejecutar: node tests/audio-maestro.test.js
const assert = require('assert');
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('  ✓ ' + name); };
const M = require('../engine/core/audio-maestro.js');
console.log('Audio maestro');

ok('ganancia: silencio manda; volumen entre 0 y 1; valores raros → 1', () => {
  assert.strictEqual(M.ganancia('1', '0.5'), 0); assert.strictEqual(M.ganancia('0', '0.5'), .5); assert.strictEqual(M.ganancia(null, null), 1);
  assert.strictEqual(M.ganancia('0', '7'), 1); assert.strictEqual(M.ganancia('0', '-3'), 0); assert.strictEqual(M.ganancia('0', 'hola'), 1);
});

// AudioContext de mentira que imita lo que importa: destination, createGain, currentTime
function mundo(almac) {
  const w = { localStorage: { getItem: k => (k in almac ? almac[k] : null), setItem: (k, v) => { almac[k] = String(v); } } };
  class Falso { constructor() { this.currentTime = 0; this._dest = { real: true }; } get destination() { return this._dest; }
    createGain() { const g = { gain: { value: 1, setTargetAtTime(v) { this.value = v; } }, to: null, connect(x) { this.to = x; } }; return g; } }
  w.AudioContext = Falso; w.webkitAudioContext = Falso; w.setInterval = () => 0; return { w, Falso };
}
// instalar() usa el `root` con que se cargó el módulo: se recarga con un window falso
function cargarCon(w) { Object.keys(w).forEach(k => { globalThis[k] = w[k]; }); delete require.cache[require.resolve('../engine/core/audio-maestro.js')]; return require('../engine/core/audio-maestro.js').instalar(); }
const limpiar = ks => ks.forEach(k => delete globalThis[k]);
ok('envuelve AudioContext: destination es una ganancia que va al destino real; mismo valor para todos los contextos', () => {
  const almac = {}, { w } = mundo(almac), Nat = w.AudioContext; const api = cargarCon(w);
  try {
    assert(globalThis.AudioContext !== Nat && new globalThis.AudioContext() instanceof Nat);
    const a = new globalThis.AudioContext(), b = new globalThis.AudioContext(); const da = a.destination, db = b.destination;
    assert(da === a.destination, 'siempre la misma ganancia'); assert.strictEqual(da.to, a._dest, 'conecta al destino real'); assert.strictEqual(da.gain.value, 1);
    api.silenciar(true); assert.strictEqual(da.gain.value, 0); assert.strictEqual(db.gain.value, 0); assert.strictEqual(almac.ninja_mundos_mute_v1, '1');
    api.silenciar(false); api.volumen(.4); assert.strictEqual(da.gain.value, .4); assert.strictEqual(almac.ninja_volumen_v1, '0.4');
    assert.strictEqual(api.alternar(), true); assert.strictEqual(db.gain.value, 0);
  } finally { limpiar(['localStorage', 'AudioContext', 'webkitAudioContext', 'setInterval']); }
});
ok('respeta el silencio que ya estaba guardado (el del botón del selector) al crear un contexto nuevo', () => {
  const { w } = mundo({ ninja_mundos_mute_v1: '1', ninja_volumen_v1: '0.8' }); cargarCon(w);
  try { const c = new globalThis.AudioContext(); assert.strictEqual(c.destination.gain.value, 0); } finally { limpiar(['localStorage', 'AudioContext', 'webkitAudioContext', 'setInterval']); }
});
ok('sin AudioContext (o sin localStorage) no falla', () => {
  assert.doesNotThrow(() => cargarCon({ setInterval: () => 0 }));
  const { w } = mundo({}); w.localStorage = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); } };
  try { const api = cargarCon(w); api.silenciar(true); assert.strictEqual(api.silenciado(), true, 'se recuerda en la sesión'); assert.strictEqual(new globalThis.AudioContext().destination.gain.value, 0); } finally { limpiar(['localStorage', 'AudioContext', 'webkitAudioContext', 'setInterval']); }
});
console.log(n + ' pruebas OK');
