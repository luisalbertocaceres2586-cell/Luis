// Pruebas: paquetes «sin internet» por mundo (precache.json → mundos), el pedido de cada página y el botón «Abrir en Chrome».
const assert = require('assert'), fs = require('fs'), path = require('path');
const raiz = f => path.join(__dirname, '..', f);
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('  ✓ ' + name); };
const P = JSON.parse(fs.readFileSync(raiz('precache.json'), 'utf8'));
const O = require('../engine/core/offline-mundos.js'), A = require('../engine/ui/abrir-chrome.js');

console.log('Paquetes por mundo');
ok('precache.json trae «base», un paquete por página de nivel y «resto»', () => {
  assert.ok(P.mundos, 'falta "mundos" (corre npm run precache)');
  const paginas = fs.readdirSync(raiz('.')).filter(f => /^nivel[\w-]*\.html$/.test(f)).map(f => f.replace('.html', ''));
  assert.ok(paginas.length >= 11);
  ['base', 'resto'].concat(paginas).forEach(k => { assert.ok(P.mundos[k], 'falta el paquete ' + k); assert.ok(Array.isArray(P.mundos[k].codigo) && Array.isArray(P.mundos[k].activos)); });
});
ok('todo lo del precache está en algún paquete y cada archivo listado existe', () => {
  const todos = new Set(); Object.values(P.mundos).forEach(v => v.codigo.concat(v.activos).forEach(f => todos.add(f)));
  P.codigo.concat(P.activos).forEach(f => assert.ok(todos.has(f), 'sin paquete: ' + f));
  Object.values(P.mundos).forEach(v => v.codigo.concat(v.activos).forEach(f => assert.ok(fs.existsSync(raiz(f)), 'no existe ' + f)));
});
ok('el paquete de cada mundo es liviano (≤ 25 MB) y la base también; solo «resto» puede ser grande', () => {
  Object.entries(P.mundos).forEach(([k, v]) => { if (k !== 'resto') assert.ok(v.mb <= 25, k + ' pesa ' + v.mb + ' MB'); });
});
ok('el Mundo 9 trae su motor y la base trae el selector', () => {
  const m9 = P.mundos.nivel9.codigo; ['nivel9.html', 'engine/nivel9/fisica.js', 'engine/nivel9/escena.js', 'engine/nivel9/niveles.js', 'engine/nivel9/logica.js'].forEach(f => assert.ok(m9.includes(f) || P.mundos.base.codigo.includes(f), f));
  ['index.html', 'engine/ui/selector-mundos.js', 'engine/core/sw-registro.js'].forEach(f => assert.ok(P.mundos.base.codigo.includes(f), f));
});
ok('el service worker baja por paquete, hace fila y no repite lo ya guardado', () => {
  const sw = fs.readFileSync(raiz('sw.js'), 'utf8');
  ['precargar(e.data.mundo)', 'lista.mundos', 'pendientes', "estado: 'sin-espacio'", 'cActivos.match(req)'].forEach(s => assert.ok(sw.includes(s), s));
  const reg = fs.readFileSync(raiz('engine/core/sw-registro.js'), 'utf8');
  assert.ok(reg.includes("modoTodo?undefined:'base'") && reg.includes('storage.persist'));
});

console.log('Pedido desde cada nivel');
ok('mundoDe saca el nombre del paquete de la ruta', () => {
  assert.strictEqual(O.mundoDe('/Luis/nivel9.html'), 'nivel9'); assert.strictEqual(O.mundoDe('/nivel1-3d.html'), 'nivel1-3d'); assert.strictEqual(O.mundoDe('/index.html'), null); assert.strictEqual(O.mundoDe('/mundos.html'), null);
});
ok('solo baja si el jugador activó el modo, y nunca con datos móviles, ahorro de datos o 2G', () => {
  assert.strictEqual(O.permitido(null, null), false); assert.strictEqual(O.permitido(null, '0'), false);
  assert.strictEqual(O.permitido(null, '1'), true); assert.strictEqual(O.permitido({ type: 'wifi', effectiveType: '4g' }, 'todo'), true);
  assert.strictEqual(O.permitido({ type: 'cellular' }, '1'), false); assert.strictEqual(O.permitido({ saveData: true }, '1'), false); assert.strictEqual(O.permitido({ effectiveType: 'slow-2g' }, '1'), false);
});
ok('todas las páginas de nivel cargan offline-mundos.js (después de webp.js si lo tienen)', () => {
  fs.readdirSync(raiz('.')).filter(f => /^nivel[\w-]*\.html$/.test(f)).forEach(f => {
    const h = fs.readFileSync(raiz(f), 'utf8'); assert.ok(h.includes('engine/core/offline-mundos.js'), f);
    if (h.includes('engine/core/webp.js')) assert.ok(h.indexOf('engine/core/webp.js') < h.indexOf('engine/core/offline-mundos.js'), f + ': webp.js debe ir primero');
  });
});

console.log('Abrir en Chrome');
ok('urlChrome convierte https→googlechromes y http→googlechrome, conservando ruta, parámetros y #', () => {
  assert.strictEqual(A.urlChrome('https://x.github.io/Luis/index.html?a=1#b'), 'googlechromes://x.github.io/Luis/index.html?a=1#b');
  assert.strictEqual(A.urlChrome('http://192.168.1.5:8080/'), 'googlechrome://192.168.1.5:8080/'); assert.strictEqual(A.urlChrome('file:///x'), null); assert.strictEqual(A.urlChrome(''), null);
});
ok('el botón aplica solo en iPhone/iPad con Safari (no en Chrome-iOS, no instalada, no Android, no computador)', () => {
  const S = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
  assert.strictEqual(A.aplica({ userAgent: S }), true);
  assert.strictEqual(A.aplica({ userAgent: S.replace('Version/17.0', 'CriOS/120.0') }), false);
  assert.strictEqual(A.aplica({ userAgent: S, standalone: true }), false);
  assert.strictEqual(A.aplica({ userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/120 Mobile Safari/537.36' }), false);
  assert.strictEqual(A.aplica({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15', platform: 'MacIntel', maxTouchPoints: 0 }), false);
  assert.strictEqual(A.aplica({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15', platform: 'MacIntel', maxTouchPoints: 5 }), true, 'iPad en modo escritorio');
});
ok('la imagen y la animación existen y la página principal carga el botón', () => {
  ['assets/ui/abrir-chrome.png', 'assets/ui/abrir-chrome.webp', 'assets/ui/sakura-lanza-chrome.gif'].forEach(f => assert.ok(fs.existsSync(raiz(f)), f));
  assert.ok(fs.readFileSync(raiz('index.html'), 'utf8').includes('engine/ui/abrir-chrome.js'));
});
console.log('\n' + n + ' pruebas de sin-internet y Chrome OK');
