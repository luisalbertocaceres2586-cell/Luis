// Pruebas del botón «Sin internet» (engine/ui/descarga-offline.js). Ejecutar: node tests/descarga-offline.test.js
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const ok = (n, f) => { f(); console.log('  ✓ ' + n); };
const memoria = {}; const root = { localStorage: { getItem: k => memoria[k] || null }, navigator: {}, console };
root.window = root;
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'engine/ui/descarga-offline.js'), 'utf8'), root);
const D = root.DescargaOffline;
ok('se exporta aunque no haya documento (no revienta en Node)', () => assert.ok(D && typeof D.texto === 'function'));
ok('texto inicial pide descargar y avisa del tamaño', () => assert.ok(/90 MB/.test(D.texto(null))));
ok('muestra el porcentaje mientras baja', () => assert.strictEqual(D.texto({ estado: 'bajando', hechos: 50, total: 200 }), 'Descargando… 25%'));
ok('avisa cuando termina', () => assert.ok(/Listo/.test(D.texto({ estado: 'listo' }))));
ok('avisa si falta espacio o fallan archivos', () => { assert.ok(/espacio/.test(D.texto({ estado: 'sin-espacio' }))); assert.ok(/Faltaron/.test(D.texto({ estado: 'incompleto' }))); });
ok('si ya se descargó antes, lo recuerda', () => { memoria['ninja_sw_offline_v'] = 'abc'; assert.ok(/Ya puedes jugar/.test(D.texto(null))); });
ok('está incluido en index.html', () => assert.ok(fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8').includes('engine/ui/descarga-offline.js')));
console.log('Botón sin internet OK');
