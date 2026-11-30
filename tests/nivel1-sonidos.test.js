// Pruebas de engine/nivel1/sonidos.js. Ejecutar: node tests/nivel1-sonidos.test.js
const assert = require('assert');
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('  ✓ ' + name); };
const S = require('../engine/nivel1/sonidos.js');
console.log('Nivel 1 · sonidos');

ok('todos los sonidos tienen notas válidas (frecuencia, duración y volumen en rango)', () => {
  Object.keys(S.PLAN).forEach(k => { const ns = S.PLAN[k](.8); assert(ns.length >= 1, k); ns.forEach(x => { assert(x.f >= 80 && x.f <= 2200, k + ' f'); assert(x.d > 0 && x.d <= .7, k + ' d'); assert(x.v > 0 && x.v <= .1, k + ' v (no debe asustar)'); assert(!x.f2 || x.f2 > 0, k + ' f2'); assert((x.at || 0) >= 0 && (x.at || 0) < .5, k + ' at'); }); });
  ['salto', 'aterriza', 'rebote', 'danio', 'acierto', 'error', 'kunai', 'paso', 'victoria'].forEach(k => assert(S.PLAN[k], 'falta ' + k));
});
ok('el aterrizaje suena más fuerte cuanto más fuerte cae', () => { assert(S.PLAN.aterriza(1)[0].v > S.PLAN.aterriza(.2)[0].v); });
ok('acierto sube y error baja (para que el oído lo distinga sin mirar)', () => { const a = S.PLAN.acierto(), e = S.PLAN.error(); assert(a[2].f > a[0].f); assert(e[1].f < e[0].f); });

function mundo(search) {
  const nodos = []; const mk = tipo => ({ tipo, connect(x) { this.to = x; }, start() { this.ini = true; }, stop() {}, frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} } });
  class AC { constructor() { this.currentTime = 0; this.state = 'running'; this.destination = { fin: true }; nodos.ac = this; } createOscillator() { const o = mk('osc'); nodos.push(o); return o; } createGain() { return mk('gain'); } }
  const w = { AudioContext: AC, location: { search: search || '' }, performance: { now: (() => { let t = 0; return () => (t += 100); })() } };
  Object.keys(w).forEach(k => { globalThis[k] = w[k]; }); delete require.cache[require.resolve('../engine/nivel1/sonidos.js')];
  return { api: require('../engine/nivel1/sonidos.js').instalar(), nodos };
}
const limpiar = () => ['AudioContext', 'location', 'performance'].forEach(k => delete globalThis[k]);
ok('al sonar crea osciladores conectados a ac.destination (que es el volumen maestro)', () => {
  const { api, nodos } = mundo(); try { api.acierto(); assert.strictEqual(nodos.length, 3); const g = nodos[0].to; assert.strictEqual(g.to, nodos.ac.destination); } finally { limpiar(); }
});
ok('?sfx=0 lo apaga, y el mismo sonido no se repite en menos de 45 ms', () => {
  let m = mundo('?sfx=0'); try { m.api.salto(); assert.strictEqual(m.nodos.length, 0); } finally { limpiar(); }
  m = mundo(); try { const t = globalThis.performance; globalThis.performance = { now: () => 1000 }; m.api.salto(); m.api.salto(); assert.strictEqual(m.nodos.length, 1, 'el segundo salto seguido se ignora'); } finally { limpiar(); }
});
ok('sin AudioContext no falla', () => { const m = mundo(); delete globalThis.AudioContext; delete require.cache[require.resolve('../engine/nivel1/sonidos.js')]; const api = require('../engine/nivel1/sonidos.js').instalar(); try { assert.doesNotThrow(() => { api.victoria(); api.danio(); }); } finally { limpiar(); } });
console.log(n + ' pruebas OK');
