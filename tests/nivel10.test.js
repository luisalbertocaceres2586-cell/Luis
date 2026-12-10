const fs = require('fs'), path = require('path'), assert = require('assert');
const html = fs.readFileSync(path.join(__dirname, '..', 'nivel10.html'), 'utf8');
const js = html.match(/<script>([\s\S]*?)<\/script>/g).pop().replace(/<\/?script>/g, '');
assert.doesNotThrow(() => new Function(js), 'nivel10.html: el script debe ser JavaScript válido');
assert.ok((js.match(/\{id:'10-\d'/g) || []).length === 8, 'deben existir 8 subniveles');
['g1_cerezo', 'g2_farolillo', 'g4_golem', 'g3_dragon', 'g5_raijin'].forEach(g => assert.ok(fs.existsSync(path.join(__dirname, '..', 'assets/nivel3/arte/guardianes', g + '.png')), 'falta el jefe ' + g));
['dir', 'falt', 'div', 'mult'].forEach(t => assert.ok(js.includes("'" + t + "'"), 'falta el tipo de reto ' + t));
console.log('✓ nivel10: 8 subniveles, 5 jefes, 4 tipos de reto');
