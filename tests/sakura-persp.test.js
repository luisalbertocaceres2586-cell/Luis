/* Sakura · perspectivas: con ?persp=1 el manifiesto cambia a los cuadros nuevos (todos existen y tienen medidas) y sin la opción no se toca nada.
   Uso: node tests/sakura-persp.test.js */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const root = path.join(__dirname, '..');
function entorno(search, guardado) {
  const store = guardado ? { sakura_persp: guardado } : {};
  const ctx = { console, location: { search }, localStorage: { getItem: k => store[k] === undefined ? null : store[k], setItem: (k, v) => { store[k] = String(v); } } };
  ctx.window = ctx; vm.createContext(ctx);
  ['assets/characters/sakura_assets/sakura/manifest.js', 'assets/nivel3/heroe/manifest.js', 'assets/characters/sakura_persp/manifest.js', 'assets/characters/sakura_persp/eve.js']
    .forEach(f => vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx));
  return { ctx, store };
}
const existe = (base, file) => fs.existsSync(path.join(root, base, file));

// 1) sin opción: todo igual que antes
let { ctx } = entorno('');
assert(!ctx.SAKURA_EVE_MANIFEST.__persp && !ctx.NIVEL3_SAKURA_ESPALDA.__persp, 'sin ?persp=1 no debe cambiar nada');
assert.strictEqual(ctx.SakuraPersp.activo(), false);

// 2) ?persp=1: se guarda y cambia
let r = entorno('?persp=1'); ctx = r.ctx;
assert.strictEqual(r.store.sakura_persp, '1'); assert(ctx.SakuraPersp.activo());
const M = ctx.SAKURA_EVE_MANIFEST, B = ctx.NIVEL3_SAKURA_ESPALDA;
assert(M.__persp && B.__persp);
const orig = entorno('').ctx.SAKURA_EVE_MANIFEST;
Object.keys(orig.animations).forEach(n => assert(M.animations[n] && M.animations[n].frames.length, 'falta la animación ' + n));
Object.keys(M.animations).forEach(n => M.animations[n].frames.forEach(f => {
  assert(f.w > 0 && f.h > 0 && f.ax >= 0 && f.ay > 0, n + ' medidas ' + f.file);
  assert(existe(M.base, f.file), 'no existe ' + M.base + f.file);
}));
const o3 = entorno('').ctx.NIVEL3_SAKURA_ESPALDA;
Object.keys(o3.animations).forEach(n => { assert(B.animations[n] && B.animations[n].frames.length >= 1, 'nivel 3: falta ' + n); B.animations[n].frames.forEach(f => assert(existe(B.base, f.file), 'nivel 3: no existe ' + f.file)); });
assert(B.animations.carril.frames.length >= 4, 'el cambio de carril usa 4 cuadros');
['run', 'jump', 'roll'].forEach(n => assert(B.animations[n].frames[0].file.includes('espalda_'), 'nivel 3 ' + n + ' debe usar las hojas nuevas'));
assert.strictEqual(M.animations.jump.frames.length, 10, 'jump conserva 10 posiciones (el motor indexa 0-9)');
assert(M.idle[0].h > 300 && M.sinReescalaKunai);

// 3) ?persp=0 lo apaga aunque estuviera guardado
r = entorno('?persp=0', '1'); assert(!r.ctx.SAKURA_EVE_MANIFEST.__persp && r.store.sakura_persp === '0');
// 4) guardado de una visita anterior
r = entorno('', '1'); assert(r.ctx.SAKURA_EVE_MANIFEST.__persp);
console.log('✔ sakura-persp: ' + Object.keys(M.animations).length + ' animaciones, nivel 3 con ' + Object.keys(B.animations).length);
