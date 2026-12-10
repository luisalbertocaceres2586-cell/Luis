// Cuadros de Sakura para jugar (frames_juego/, mitad de tamaño): deben existir todos los que pide el manifiesto, con la mitad de medidas
// que declara f.w × f.h (si no, el héroe se vería del tamaño equivocado). Menú e intro siguen usando frames/ (tamaño completo).
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const R = path.resolve(__dirname, '..');
const ctx = { window: {} }; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(R, 'assets/characters/sakura_assets/sakura/manifest.js'), 'utf8'), ctx);
const M = ctx.SAKURA_EVE_MANIFEST; assert(M && M.juego && M.rutaJuego, 'el manifiesto debe declarar juego y rutaJuego');
const dim = f => { const b = fs.readFileSync(f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };   // PNG
let n = 0; const vistos = new Set();
for (const a of Object.values(M.animations)) for (const f of a.frames) {
  if (vistos.has(f.file)) continue; vistos.add(f.file);
  const p = path.join(R, M.base, M.rutaJuego(f.file));
  assert(fs.existsSync(p), 'falta ' + p + ' → regenera los cuadros de juego');
  const [w, h] = dim(p);
  assert(Math.abs(w - f.w * M.juego.res) <= 1 && Math.abs(h - f.h * M.juego.res) <= 1, `${f.file}: mide ${w}×${h}, se esperaba ${f.w * M.juego.res}×${f.h * M.juego.res}`);
  assert(fs.existsSync(p.replace(/\.png$/, '.webp')), 'falta el .webp de ' + p);
  n++;
}
console.log('sakura-frames-juego OK:', n, 'cuadros a mitad de tamaño');
