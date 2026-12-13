// Sakura presentadora + banco de poses de frente. Ejecutar:  node tests/presentadora.test.js
const assert = require('assert'), fs = require('fs'), path = require('path');
const raiz = path.resolve(__dirname, '..');
const P = require('../engine/ui/presentadora.js');
let n = 0; const ok = (nombre, fn) => { fn(); n++; console.log('  ✓ ' + nombre); };
const leer = f => fs.readFileSync(path.join(raiz, f), 'utf8');
const R = 'assets/characters/sakura_expresiones/';
const man = JSON.parse(leer(R + 'poses.json'));
const todas = Object.values(man.sets).flatMap(s => s.poses);

console.log('Banco de poses');
ok('68 poses de Sakura (4 series de 10 + 28 con capa)', () => {
  assert.strictEqual(todas.length, 68);
  assert.deepStrictEqual(Object.values(man.sets).map(s => s.poses.length), [10, 10, 10, 10, 28]);
});
ok('cada pose tiene PNG y WebP, nombre y descripción', () => {
  todas.forEach(p => {
    ['.png', '.webp'].forEach(e => assert.ok(fs.existsSync(path.join(raiz, R + p.archivo + e)), 'falta ' + p.archivo + e));
    assert.ok(p.nombre && p.descripcion.length > 15 && p.etiquetas.length, p.id);
    assert.ok(['abierta', 'cerrada', 'no-visible'].includes(p.boca), p.id);
  });
});
ok('manifest.js es copia fiel de poses.json', () => {
  const g = {}; new Function('window', leer(R + 'manifest.js'))(g);
  assert.deepStrictEqual(g.SAKURA_EXPRESIONES, man);
});
ok('el héroe azul (10 poses) está guardado con su lista', () => {
  const a = JSON.parse(leer('assets/characters/heroe_azul_expresiones/poses.json'));
  assert.strictEqual(a.poses.length, 10);
  a.poses.forEach(p => assert.ok(fs.existsSync(path.join(raiz, 'assets/characters/heroe_azul_expresiones/' + p.archivo + '.webp'))));
});
ok('héroe azul (combate) y Mago del Caos chibi: 10 poses cada uno, con PNG, WebP y descripción', () => {
  const d = JSON.parse(leer('assets/descripciones.json'));
  const h = JSON.parse(leer('assets/characters/heroe_azul_expresiones/poses.json'));
  const v = JSON.parse(leer('assets/characters/villain_expresiones/poses.json'));
  assert.strictEqual(h.combate.length, 10); assert.strictEqual(v.poses.length, 10);
  [['assets/characters/heroe_azul_expresiones/', h.combate], ['assets/characters/villain_expresiones/', v.poses]].forEach(([ruta, lista]) => lista.forEach(p => {
    ['.png', '.webp'].forEach(e => assert.ok(fs.existsSync(path.join(raiz, ruta + p.archivo + e)), 'falta ' + p.archivo + e));
    assert.ok(p.nombre && p.descripcion.length > 15, p.id); assert.ok(d[ruta + p.archivo], 'sin descripción en el banco: ' + p.id);
  }));
});
ok('todas las poses están descritas en el banco (descripciones.json)', () => {
  const d = JSON.parse(leer('assets/descripciones.json'));
  todas.forEach(p => assert.ok(d[R + p.archivo] && d[R + p.archivo].descripcion.length > 40, p.id));
});

console.log('Presentadora');
ok('las poses del módulo existen y coinciden con poses.json (tamaño y cara)', () => {
  Object.entries(P.POSES).forEach(([k, p]) => {
    assert.ok(fs.existsSync(path.join(raiz, p.f)) && fs.existsSync(path.join(raiz, p.f.replace(/\.webp$/, '.png'))), k);
    const ref = todas.find(q => R + q.archivo + '.webp' === p.f); assert.ok(ref, k + ' no está en poses.json');
    assert.strictEqual(p.w, ref.ancho); assert.strictEqual(p.h, ref.alto); assert.deepStrictEqual(p.cara, ref.cara);
  });
});
ok('la pose "habla" tiene boca animable y cae dentro del dibujo', () => {
  const b = P.bocaPct('habla'); assert.ok(b && b.x > 0 && b.x < 100 && b.y > 0 && b.y < 100 && b.w > 3 && b.w < 30);
  assert.strictEqual(P.bocaPct('senala'), null);
});
ok('sincronía de labios: vocales abren más que consonantes; espacios y b/m/p cierran', () => {
  assert.deepStrictEqual(P.visemas('a e t m'), [3, 0, 2, 0, 1, 0, 0]);
  assert.strictEqual(P.visemas('Sí').length, 2);
});
ok('el guion se normaliza: {nombre}, pose desconocida → habla, vacíos fuera', () => {
  const g = P.normalizar(['Hola {nombre} !', { texto: 'x', pose: 'noexiste' }, '', null, { texto: 'y', pose: 'senala' }], 'Ana');
  assert.deepStrictEqual(g.map(x => x.pose), ['habla', 'habla', 'senala']); assert.ok(/^Hola Ana/.test(g[0].texto));
  assert.ok(P.normalizar('{nombre}', '').length === 0);
});
ok('cámara: plano entero no mueve; primer plano acerca y centra la cara', () => {
  const e = P.encuadre(300, 400, 'saluda', false); assert.strictEqual(e.z, 1); assert.strictEqual(e.tx, 0);
  const c = P.encuadre(300, 400, 'habla', true); assert.ok(c.z > 2);
  const p = P.POSES.habla, ox = 150 + (p.cara.cx - 0.5) * c.cuerpoW, oy = p.cara.cy * 400;
  assert.ok(Math.abs(ox * c.z + c.tx - 150) < 0.01 && Math.abs(oy * c.z + c.ty - 160) < 0.01);
});
ok('todas las poses del guion de los mundos existen', () => {
  P.guiones.mundos('Ana').forEach(l => assert.ok(P.POSES[l.pose], l.pose));
});
ok('está conectada: scripts en index/mundos y el selector la usa sin romper teclas', () => {
  ['index.html', 'mundos.html'].forEach(f => assert.ok(/engine\/ui\/presentadora\.js/.test(leer(f)), f));
  const s = leer('engine/ui/selector-mundos.js');
  assert.ok(/SakuraPresentadora\.decir/.test(s)); assert.strictEqual((s.match(/if \(presentando\(\)\) return;/g) || []).length, 3);
  assert.ok(leer('index.html').indexOf('presentadora.js') < leer('index.html').indexOf('selector-mundos.js'));
});
console.log('presentadora OK (' + n + ')');
