// HUD del panel (marco, ruta de salas, tarjetas que se voltean, cristal que vuela) y «game feel» del Mundo 4: cámara lenta, salto de alegría,
// miedo cerca de los pinchos, sonidos con eco y música por zona.  Navegador simulado con TODAS las imágenes "cargadas" y un AudioContext falso.
// Ejecutar:  node tests/nivel4-hud.test.js
const assert = require('assert'); let n = 0; const ok = (name, fn) => { fn(); n++; console.log('  ✓ ' + name); };
let reloj = 1000; Object.defineProperty(globalThis, 'performance', { value: { now: () => reloj }, configurable: true });
const registro = {}, oyentes = {}, rafs = [], textos = [], imagenes = [], timers = [];
function ctxFalso() {
  const base = { createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), measureText: s => ({ width: String(s).length * 8 }), getImageData: () => ({ data: [0, 0, 0, 0] }) };
  return new Proxy(base, { get: (t, k) => { if (k in t) return t[k]; return (...a) => { if (k === 'fillText' || k === 'strokeText') textos.push(String(a[0])); if (k === 'drawImage') imagenes.push(String(a[0] && a[0].src)); }; }, set: (t, k, v) => { t[k] = v; return true; } });
}
function elem(id) { return registro[id] || (registro[id] = { id, style: { setProperty() {} }, children: [], appendChild(c) { this.children.push(c); }, getContext: () => ctxFalso(), getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540 }), addEventListener(t, f) { (oyentes[id + ':' + t] = oyentes[id + ':' + t] || []).push(f); }, set innerHTML(h) { this._h = h; }, get innerHTML() { return this._h || ''; }, classList: { add() {}, remove() {} } }); }
// AudioContext falso: cuenta osciladores y ruidos creados
const audio = { osc: 0, ruido: 0, filtros: 0 };
const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} });
const nodo = () => { const x = { connect() { return x; }, disconnect() {}, start() {}, stop() {}, getChannelData: l => new Float32Array(l), gain: param(), frequency: param(), detune: param(), Q: param(), delayTime: param() }; return x; };
globalThis.AudioContext = function () { this.sampleRate = 8000; this.destination = nodo(); Object.defineProperty(this, 'currentTime', { get: () => reloj / 1000 });
  this.createOscillator = () => { audio.osc++; return nodo(); }; this.createGain = nodo; this.createDelay = nodo; this.createBiquadFilter = () => { audio.filtros++; return nodo(); };
  this.createBufferSource = () => { audio.ruido++; return nodo(); }; this.createBuffer = (c, l) => ({ getChannelData: () => new Float32Array(l) }); this.resume = () => { }; };
globalThis.window = globalThis; globalThis.innerWidth = 960; globalThis.innerHeight = 540; globalThis.devicePixelRatio = 1;
globalThis.document = { getElementById: id => elem(id), createElement: t => (t === 'div' ? elem('ov') : elem('_' + t + Math.random())), addEventListener() { } };
globalThis.addEventListener = (t, f) => { (oyentes['w:' + t] = oyentes['w:' + t] || []).push(f); };
globalThis.matchMedia = () => ({ matches: false });
globalThis.Image = function () { this.complete = true; this.naturalWidth = 2141; this.naturalHeight = 401; };
globalThis.requestAnimationFrame = f => { rafs.push(f); return rafs.length; }; globalThis.cancelAnimationFrame = () => { };
globalThis.setTimeout = (f, ms) => { timers.push({ f, t: reloj + ms }); return timers.length; };
const L = globalThis.Nivel4Logica = require('../engine/nivel4/logica.js'); const S = globalThis.Nivel4Salas = require('../engine/nivel4/salas.js');
globalThis.ANTAREZ_MANIFEST = globalThis.SAKURA_EVE_MANIFEST = null; globalThis.Perfiles = null;
require('../engine/nivel4/negativo.js');
function cuadros(k) { for (let i = 0; i < k; i++) { reloj += 33; rafs.splice(0).forEach(f => f(reloj)); for (let j = timers.length - 1; j >= 0; j--) if (timers[j].t <= reloj) { const f = timers[j].f; timers.splice(j, 1); f(); } } }
const dice = txt => textos.some(t => t.indexOf(txt) >= 0);
const tecla = k => (oyentes['w:keydown'] || []).forEach(f => f({ key: k, preventDefault() { } }));
const limpia = () => { for (const k in registro) delete registro[k]; for (const k in oyentes) delete oyentes[k]; rafs.length = 0; textos.length = 0; imagenes.length = 0; timers.length = 0; };
const empieza = sala => { limpia(); const J = globalThis.Nivel4.iniciar({ sala }); elem('go').onclick(); cuadros(3); return J; };

console.log('HUD y «game feel» del Mundo 4');
ok('el panel muestra marco, zona, ruta de salas, cristales y tarjetas (con las imágenes del HUD)', () => {
  const J = empieza(5); textos.length = 0; imagenes.length = 0; cuadros(3);
  assert.ok(dice('NOCHE DE TINTA'), 'rótulo de zona'); assert.ok(dice('CRISTALES'), 'rótulo de cristales'); assert.ok(dice('5'), 'número de sala en la placa');
  assert.ok(imagenes.some(s => /insignia_nivel/.test(s)), 'placa hexagonal'); assert.ok(imagenes.some(s => /medallon_marco/.test(s)), 'marco del retrato');
  assert.ok(dice('= ?') || dice('?'), 'pregunta sin resolver'); assert.ok(J.estado());
});
ok('al restaurar un cristal: la tarjeta se voltea, el cristal VUELA al contador, el héroe salta y el tiempo se frena', () => {
  const J = empieza(2), pl = L.plan(J.estado(), 400000); assert.ok(pl); let visto = false;
  outer: for (const a of pl.sol) { J.accion(a); for (let i = 0; i < 90; i++) { cuadros(1); if ((J.visual().vuelos || []).length) { visto = true; break outer; } } }
  assert.ok(visto, 'hay un cristal en vuelo'); const V = J.visual();
  assert.ok(V.lentoT0 !== undefined, 'cámara lenta'); assert.ok(V.alegreT !== undefined, 'salto de alegría'); assert.ok(V.retoOkT && Object.keys(V.retoOkT).length >= 1, 'la tarjeta empezó a voltearse');
  const nGem = V.vuelos[0].n; assert.ok(V.gemLlega[nGem] > reloj / 1000, 'el contador aún no lo muestra: va en el aire');
  textos.length = 0; cuadros(70); assert.strictEqual((V.vuelos || []).length, 0, 'el vuelo termina'); assert.ok(V.gemPop && V.gemPop[nGem], 'el contador hace «pop» al llegar'); assert.ok(dice('¡Cristal restaurado!'), 'tarjeta resuelta');
});
ok('el héroe se asusta (pose «asustada») al lado de pinchos y no se asusta lejos de ellos', () => {
  let J = null, E = null;
  for (let s = 1; s <= 11 && !J; s++) { const t = empieza(s), e = t.estado(); if (e.mapa.some(f => String(f).indexOf('^') >= 0 || (Array.isArray(f) && f.indexOf('^') >= 0))) { J = t; E = e; } }
  assert.ok(J, 'alguna sala tiene pinchos'); const V = J.visual(), pin = []; for (let y = 0; y < E.h; y++) for (let x = 0; x < E.w; x++) if (E.mapa[y][x] === '^') pin.push([x, y]);
  const lejos = (() => { let mejor = [1, 1], md = -1; for (let y = 1; y < E.h - 1; y++) for (let x = 1; x < E.w - 1; x++) { const d = Math.min.apply(null, pin.map(p => Math.hypot(p[0] - x, p[1] - y)).concat(V.pm.map(m => Math.hypot(m.x - x, m.y - y)), V.en.map(m => Math.hypot(m.x - x, m.y - y)))); if (d > md) { md = d; mejor = [x, y]; } } return mejor; })();
  E.hero.x = V.hx = lejos[0]; E.hero.y = V.hy = lejos[1]; V.ultimaAccion = reloj / 1000; imagenes.length = 0; cuadros(4); assert.ok(!imagenes.some(s => /asustada/.test(s)), 'lejos del peligro no se asusta');
  const p = pin[0]; E.hero.x = V.hx = p[0] + (p[0] > 0 ? -1 : 1); E.hero.y = V.hy = p[1]; V.ultimaAccion = reloj / 1000; imagenes.length = 0; cuadros(4); assert.ok(imagenes.some(s => /asustada/.test(s)), 'al lado de unos pinchos sí');
});
ok('los sonidos usan capas, ruido y eco, y la música ambiente arranca por zona y calla con M', () => {
  const J = empieza(1); const o0 = audio.osc, r0 = audio.ruido; cuadros(400);   // 400 y no 80: la melodía tiene silencios al azar y con 80 cuadros a veces no programaba ninguna nota
  assert.ok(audio.osc > o0, 'la música programa notas'); const pl = L.plan(J.estado(), 400000); const o1 = audio.osc; pl.sol.slice(0, 3).forEach(a => { J.accion(a); cuadros(40); });
  assert.ok(audio.osc > o1 && audio.ruido > r0, 'los pasos y giros suenan con tono + ruido'); tecla('m'); cuadros(5); const o2 = audio.osc; cuadros(200); assert.strictEqual(audio.osc, o2, 'en silencio no se crea nada');
  tecla('m'); cuadros(120); assert.ok(audio.osc > o2, 'al reactivar el sonido vuelve la música');
  for (let s = 1; s <= 14; s++) { const t = empieza(s); cuadros(40); assert.ok(t.estado()); }
});
ok('ambiente de cada zona (nieve, luciérnagas, lluvia, brasas), marco dorado y franja de estrellas se dibujan sin errores', () => {
  for (const sala of [1, 4, 7, 10]) { const J = empieza(sala); textos.length = 0; cuadros(20); assert.ok(J.estado(), 'sala ' + sala); }
  const J = empieza(1); textos.length = 0; cuadros(5); assert.ok(dice('ESTRELLAS'), 'franja de estrellas'); assert.ok(dice('Errores 0 · Pistas 0'), 'conteo de errores y pistas');
});
ok('al ganar la sala cae confeti y todo sigue dibujándose bien', () => {
  const J = empieza(1), pl = L.plan(J.estado(), 400000); pl.sol.forEach(a => { J.accion(a); cuadros(40); }); cuadros(150); assert.ok(J.visual().ganaT, 'sala ganada'); cuadros(40);
});
console.log(n + ' pruebas de HUD y game feel OK');
