// La capa de partículas con Phaser del Nivel 2 no debe romper nada: tiene los 4 ambientes y, sin navegador, no hace nada.
const assert = require('assert');
const fx = require('../engine/nivel2/fx-phaser.js');
['dunas', 'mina', 'cielo', 'templo'].forEach(id => {
  const a = fx._AMB[id]; assert.ok(a, 'falta el ambiente ' + id);
  assert.ok(a.tint.length >= 2 && a.freq > 0 && a.vida[1] > a.vida[0], 'config inválida en ' + id);
});
const c = fx.montar(null, null, null, 960, 540);   // sin contenedor: devuelve un controlador vacío
assert.strictEqual(typeof c.destruir, 'function'); c.destruir();
console.log('nivel2-fx-phaser OK');
// el controlador acepta eventos aunque no haya Phaser (no debe lanzar errores)
const c2 = fx.montar(null, null, null, 960, 540); assert.doesNotThrow(() => { if (c2.evento) c2.evento('acierto', 1, 2); });
