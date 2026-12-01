// Nivel 6: el catálogo de islas (ISL) debe estar definido antes de usarse, y cada isla que pide el nivel debe existir.
// (Una versión anterior perdió la línea `const ISL=…` y el nivel mostraba «Error: ISL is not defined».)
const fs = require('fs'); const path = require('path'); const assert = require('assert');
const R = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(R, 'nivel6.html'), 'utf8');

const def = html.search(/\bconst ISL\s*=/);
assert(def >= 0, 'nivel6.html no define «const ISL=» (catálogo de islas)');
const primerUso = html.search(/\bISL\s*\[|\bin ISL\b|Object\.keys\(ISL\)/);
assert(primerUso > def, 'ISL se usa antes de definirse en nivel6.html');

const m = html.match(/const ISL\s*=\s*(\{.*?\});\s*\n/s);
assert(m, 'no se pudo leer el catálogo ISL');
const ISL = JSON.parse(m[1]);
const claves = Object.keys(ISL);
assert(claves.length >= 12, 'el catálogo ISL tiene muy pocas islas: ' + claves.length);

for (const k of claves) {
  const v = ISL[k];
  assert(v.f && v.w > 0 && v.h > 0 && v.span > 0, 'isla ' + k + ' con datos incompletos');
  assert(fs.existsSync(path.join(R, v.f)), 'falta la imagen de la isla ' + k + ': ' + v.f);
}
const pedidas = [...new Set([...html.matchAll(/\bart:'([a-z_0-9]+)'/g)].map(x => x[1]))];
assert(pedidas.length > 0, 'el nivel no pide ninguna isla');
for (const a of pedidas) assert(ISL[a], 'el nivel 6 pide la isla «' + a + '» que no está en ISL');
console.log('nivel6-islas OK (' + claves.length + ' islas, ' + pedidas.length + ' usadas)');
