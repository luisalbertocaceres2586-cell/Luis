// Banco de arte: lógica de engine/core/banco-arte.js + coherencia de assets/banco-arte.json (lo genera tools/generar_banco_arte.js).
const fs = require('fs'); const path = require('path'); const assert = require('assert');
const R = path.resolve(__dirname, '..');
const { crear, precargarCon } = require('../engine/core/banco-arte.js');

// --- lógica con datos de mentira ---
const B = crear({ items: [
  { id: 'n1-farol-rojo', ruta: 'assets/n1/farol_rojo.png', nivel: 'nivel1', categoria: 'decorado', tipo: 'imagen', usada: true, nombre: 'Farol rojo', descripcion: 'Farol de papel rojo encendido', etiquetas: ['farol', 'rojo', 'luz'] },
  { id: 'c-farol-azul', ruta: 'assets/c/farol_azul.png', nivel: 'comun', categoria: 'decorado', tipo: 'imagen', usada: false, nombre: 'Farol azul', descripcion: 'farol azul (auto)', auto: true, etiquetas: ['farol', 'azul'] },
  { id: 'n1-oni', ruta: 'assets/n1/oni_1.png', patron: 'assets/n1/oni_{n}.png', desde: 1, hasta: 3, cuadros: 3, nivel: 'nivel1', categoria: 'jefes', tipo: 'serie', usada: true, nombre: 'Oni caminar', descripcion: 'Jefe oni', etiquetas: ['oni', 'jefe', 'caminar'] },
  { id: 'x', ruta: 'assets/x/f01.png', patron: 'assets/x/f{n:2}.png', desde: 1, hasta: 12, numeros: [1, 2, 12], nivel: 'comun', categoria: 'efectos', tipo: 'serie', usada: true, nombre: 'X', descripcion: 'x', etiquetas: [] },
] });
assert.deepStrictEqual(B.buscar('farol').map(e => e.id), ['n1-farol-rojo', 'c-farol-azul'], 'descritas a mano primero');
assert.deepStrictEqual(B.buscar('Farol AZÚL').map(e => e.id), ['c-farol-azul'], 'sin tildes ni mayúsculas');
assert.deepStrictEqual(B.buscar('farol', { nivel: 'comun' }).map(e => e.id), ['c-farol-azul']);
assert.deepStrictEqual(B.buscar('', { categoria: 'jefes' }).map(e => e.id), ['n1-oni']);
assert.deepStrictEqual(B.buscar('', { usada: false }).map(e => e.id), ['c-farol-azul']);
assert.deepStrictEqual(B.buscar('farol dragon'), [], 'todas las palabras deben coincidir');
assert.deepStrictEqual(B.urls('n1-oni'), ['assets/n1/oni_1.png', 'assets/n1/oni_2.png', 'assets/n1/oni_3.png']);
assert.deepStrictEqual(B.urls(B.obtener('x')), ['assets/x/f01.png', 'assets/x/f02.png', 'assets/x/f12.png'], 'ceros a la izquierda y huecos');
assert.deepStrictEqual(B.urls('n1-farol-rojo'), ['assets/n1/farol_rojo.png']);

// --- el índice real: cada ruta existe, ids únicos, series completas ---
const j = path.join(R, 'assets/banco-arte.json');
assert.ok(fs.existsSync(j), 'falta assets/banco-arte.json: ejecuta npm run banco');
const datos = JSON.parse(fs.readFileSync(j, 'utf8'));
const real = crear(datos);
const ids = new Set();
for (const e of datos.items) {
  assert.ok(!ids.has(e.id), 'id repetido ' + e.id); ids.add(e.id);
  for (const u of real.urls(e)) assert.ok(fs.existsSync(path.join(R, u)), 'no existe ' + u + ' (' + e.id + ') → ejecuta: npm run banco');
  if (e.webp) assert.ok(fs.existsSync(path.join(R, e.webp)), 'no existe ' + e.webp);
  assert.ok(e.nivel && e.categoria && e.nombre && e.descripcion, 'faltan metadatos en ' + e.id);
}
assert.ok(datos.items.length > 100);
assert.ok(real.buscar('', { categoria: 'enemigos' }).length > 0);

// --- precarga: tope de descargas simultáneas y progreso ---
let vivas = 0, maxVivas = 0; const prog = [];
precargarCon(u => new Promise((ok, mal) => { vivas++; maxVivas = Math.max(maxVivas, vivas); setTimeout(() => { vivas--; u === 'mala' ? mal(new Error()) : ok('img:' + u); }, 2); }),
  ['a', 'b', 'c', 'mala', 'e', 'f', 'g'], { concurrencia: 3, alProgreso: p => prog.push(p) })
  .then(m => {
    assert.ok(maxVivas <= 3, 'no más de 3 a la vez');
    assert.strictEqual(m.get('a'), 'img:a'); assert.strictEqual(m.get('mala'), null, 'una que falla no detiene el resto');
    assert.strictEqual(prog[prog.length - 1], 1);
    console.log('banco-arte OK:', datos.items.length, 'entradas');
  }).catch(e => { console.error(e); process.exit(1); });
