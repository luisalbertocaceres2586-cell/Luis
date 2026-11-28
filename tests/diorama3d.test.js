// Diorama 3D (engine/nivel1/diorama3d.js): se activa, dibuja sin errores con un Three.js simulado y, si algo falla, vuelve al fondo original.
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '..', 'engine', 'nivel1', 'diorama3d.js'), 'utf8');
let renderFalla = false, renders = 0;
const base = class {
  constructor(...a) { this.args = a; this.position = { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } }; this.rotation = { z: 0 }; this.userData = {}; this.style = {}; this.repeat = { set() {} }; this.offset = { x: 0 };
    this.geometry = (a[0] && a[0].attributes) ? a[0] : { attributes: { position: {} }, dispose() {} }; this.material = a[1] || { dispose() {}, opacity: 1 }; this.children = []; this.image = { width: 1024, height: 683 }; }
  add(c) { this.children.push(c); } remove() {} traverse(f) { f(this); this.children.forEach(c => c.traverse && c.traverse(f)); } lerp() { return this; } lookAt() {} setPixelRatio() {} setSize() {} dispose() {} setAttribute() {}
  clone() { const c = new this.constructor(); c.image = this.image; return c; }
  render() { if (renderFalla) throw new Error('fallo simulado'); renders++; }
};
const THREE = new Proxy({}, { get: (_, n) => {
  if (n === 'WebGLRenderer') return class extends base { constructor() { super(); this.domElement = { style: {}, className: '' }; } };
  if (n === 'TextureLoader') return class { load(u, ok) { setTimeout(() => ok(new base()), 0); } };
  if (n === 'BufferGeometry') return class extends base { constructor() { super(); this.attributes = { position: {} }; } };
  if (typeof n === 'string' && /^[A-Z]/.test(n)) return class extends base {};
  return 1; } });
const ctx = { createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, fillStyle: '' };
const sandbox = { THREE, console: { warn() {}, log() {} }, performance, Math, setTimeout, Promise, Float32Array,
  document: { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }), head: { appendChild() {} } }, location: { search: '' }, devicePixelRatio: 1 };
sandbox.window = sandbox;
const S = { cam: 100, params: { variante: 'A' }, N: { ancho: 6000 }, movil: false };
let original = 0;
sandbox.N1core = { cx: { canvas: { style: { width: '1280px', height: '720px' }, parentNode: { insertBefore() {} } } }, S: () => S };
sandbox.N1prof = { bosque() { original++; return false; } };
sandbox.N1cam = { camY: () => -30 };
vm.runInNewContext(src, sandbox);
(async () => {
  assert(sandbox.N1dio && typeof sandbox.N1dio.activar === 'function', 'expone N1dio.activar');
  assert.strictEqual(await sandbox.N1dio.activar(), true, 'activar() devuelve true');
  await new Promise(r => setTimeout(r, 20));   // deja que «carguen» las texturas simuladas
  for (let i = 0; i < 5; i++) { S.cam += 40; assert.strictEqual(sandbox.N1prof.bosque(1), true, 'dibuja el diorama y evita el fondo 2D'); }
  assert(renders >= 5 && original === 0, 'renderiza y no llama al fondo original');
  S.N = { ancho: 9000 }; S.cam = 0; assert.strictEqual(sandbox.N1prof.bosque(1), true, 'reconstruye la escena al cambiar de nivel');
  renderFalla = true; assert.strictEqual(sandbox.N1prof.bosque(1), false, 'si falla, devuelve false para que el motor use su fondo');
  renderFalla = false; assert.strictEqual(sandbox.N1prof.bosque(1), false, 'tras un fallo se queda apagado'); assert(original >= 2, 'usa el fondo original tras fallar');
  console.log('diorama3d: OK');
})().catch(e => { console.error(e); process.exit(1); });
