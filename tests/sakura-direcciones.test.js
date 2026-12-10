/* Sakura · 8 direcciones: las 5 animaciones nuevas existen (PNG + WebP), tienen medidas coherentes y nivel6.html las usa.
   Uso: node tests/sakura-direcciones.test.js */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const root = path.join(__dirname, '..');
const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root, 'assets/characters/sakura_persp/manifest.js'), 'utf8'), ctx);
const M = ctx.SAKURA_PERSP_MANIFEST, A = M.animations;
const NUEVAS = ['correr_espalda', 'correr_frente', 'correr_diag_espalda_der', 'correr_diag_frente_der', 'salto_frente'];
NUEVAS.forEach(n => {
  assert(A[n], 'falta la animación ' + n);
  assert.strictEqual(A[n].frames.length, 8, n + ' debe tener 8 cuadros');
  A[n].frames.forEach(f => {
    assert(f.w > 100 && f.h > 100 && f.ax > 0 && f.ay > 0, n + ' medidas ' + f.file);
    assert(f.ax < f.w && f.ay <= f.h + 80, n + ' ancla fuera del dibujo ' + f.file);
    ['png', 'webp'].forEach(e => assert(fs.existsSync(path.join(root, M.base, f.file.replace('.png', '.' + e))), 'falta ' + f.file.replace('.png', '.' + e)));
  });
});
// los ciclos de carrera comparten escala: alto mediano cercano al de run_lado
const med = a => { const v = a.map(f => f.h).sort((x, y) => x - y); return v[v.length >> 1]; };
NUEVAS.slice(0, 4).forEach(n => assert(Math.abs(med(A[n].frames) - med(A.run_lado.frames)) < 40, n + ' no está a la escala de run_lado'));
// descripción en el índice: cada cuadro nuevo aparece en INDICE.md
const indice = fs.readFileSync(path.join(root, 'assets/characters/sakura_persp/INDICE.md'), 'utf8');
NUEVAS.forEach(n => A[n].frames.forEach(f => assert(indice.includes(f.file.replace('.png', '.webp')), 'INDICE.md no lista ' + f.file)));
// nivel6.html usa las animaciones nuevas
const html = fs.readFileSync(path.join(root, 'nivel6.html'), 'utf8');
NUEVAS.forEach(n => assert(html.includes("'" + n + "'"), 'nivel6.html no usa ' + n));
console.log('✔ sakura-direcciones: 5 animaciones × 8 cuadros (PNG+WebP), a escala, indexadas y usadas en el nivel 6');
