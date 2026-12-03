// Nivel 6: el catálogo de islas (ISL) debe existir, cargarse ANTES de usarse y cubrir cada isla que pide el nivel.
// Historia: el catálogo era una sola línea de 4 KB dentro de nivel6.html y se perdió cuatro veces («Error: ISL is not defined»)
// cada vez que alguien volvía a guardar esa zona del archivo. Ahora vive en engine/nivel6/islas.js, una isla por línea.
const fs = require('fs'); const path = require('path'); const assert = require('assert');
const R = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(R, 'nivel6.html'), 'utf8');
const ARCHIVO = 'engine/nivel6/islas.js';

// 1) el HTML carga el catálogo, y antes que el script del nivel
const tag = html.search(/<script[^>]+src="engine\/nivel6\/islas\.js(\?[^"]*)?"/);
assert(tag >= 0, 'nivel6.html no carga ' + ARCHIVO);
const inline = html.search(/<script>/);
assert(inline > tag, 'el catálogo de islas debe cargarse antes del script del nivel');
assert(!/\bconst ISL\s*=/.test(html), 'ISL debe vivir en ' + ARCHIVO + ', no dentro de nivel6.html (una línea de 4 KB se pierde al editar)');

// 2) el archivo define el catálogo y es legible
const js = fs.readFileSync(path.join(R, ARCHIVO), 'utf8');
assert(/\bconst ISL\s*=/.test(js), ARCHIVO + ' no define «const ISL=»');
let ISL; try { ISL = new Function(js + '\n;return ISL;')(); } catch (e) { assert.fail(ARCHIVO + ' no se puede evaluar: ' + e.message); }
const claves = Object.keys(ISL);
assert(claves.length >= 12, 'el catálogo ISL tiene muy pocas islas: ' + claves.length);
assert(js.split('\n').every(l => l.length < 600), 'hay una línea demasiado larga en ' + ARCHIVO + ' (una isla por línea)');

// 3) datos completos e imágenes existentes
for (const k of claves) {
  const v = ISL[k];
  assert(v.f && v.w > 0 && v.h > 0 && v.span > 0, 'isla ' + k + ' con datos incompletos');
  assert(fs.existsSync(path.join(R, v.f)), 'falta la imagen de la isla ' + k + ': ' + v.f);
}

// 4) toda isla que pide el nivel está en el catálogo
const pedidas = [...new Set([...html.matchAll(/\bart:'([a-z_0-9]+)'/g)].map(x => x[1]))];
assert(pedidas.length > 0, 'el nivel no pide ninguna isla');
for (const a of pedidas) assert(ISL[a], 'el nivel 6 pide la isla «' + a + '» que no está en ISL');
console.log('nivel6-islas OK (' + claves.length + ' islas, ' + pedidas.length + ' usadas)');
