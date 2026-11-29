// Pruebas de engine/core/precarga-niveles.js (funciones puras) y de que precache.json lleve la lista por nivel.
const assert = require('assert');
const P = require('../engine/core/precarga-niveles.js');
assert.strictEqual(P.permitido(undefined), true);
assert.strictEqual(P.permitido({ saveData: true }), false, 'ahorro de datos: no precargar');
assert.strictEqual(P.permitido({ effectiveType: '2g' }), false);
assert.strictEqual(P.permitido({ effectiveType: 'slow-2g' }), false);
assert.strictEqual(P.permitido({ effectiveType: '4g' }), true);
assert.deepStrictEqual(P.imagenes(['a/x.webp', 'a/x.webp', 'a/y.json', 'a/z.PNG']), ['a/x.webp', 'a/z.PNG']);
assert.strictEqual(P.NIVEL_DE_MUNDO.senda, 'nivel1');
const { generar } = require('../tools/generar_precache.js');
const j = generar();
assert.ok(j.niveles && j.niveles.nivel1 && j.niveles.nivel1.length > 10, 'precache.json debe traer los recursos de nivel1');
Object.keys(j.niveles).forEach(n => j.niveles[n].forEach(f => assert.ok(f.includes('/' + n + '/'), f + ' no es de ' + n)));
console.log('precarga-niveles OK');
