// Mecanismos del Nivel 1: espejos de luz y balancín de pesas (lógica pura + generación). Se prueba con node: node tests/mecanismos.test.js
const assert = require('assert');
const Gen = require('../engine/nivel1/gen-nivel.js');
const Mec = require('../engine/nivel1/mecanismos-logica.js');
let n = 0;
const ok = (nombre, f) => { f(); n++; console.log('  ✓ ' + nombre); };

ok('balancín: veredicto y equilibrio', () => {
  assert.strictEqual(Mec.veredicto(6, 8), 'falta'); assert.strictEqual(Mec.veredicto(8, 8), 'ok'); assert.strictEqual(Mec.veredicto(10, 8), 'pasa');
  assert.strictEqual(Mec.inclinacion(8, 8), 0); assert.ok(Mec.inclinacion(0, 8) < 0, 'lado de la piedra baja'); assert.ok(Mec.inclinacion(12, 8) > 0, 'lado de las pesas baja');
  assert.ok(Math.abs(Mec.inclinacion(0, 8)) <= Mec.BAL.topeAng + 1e-9);
});
ok('balancín: cuenta en pantalla (suma repetida y multiplicación)', () => {
  assert.strictEqual(Mec.textoCuenta(0, 3), ''); assert.strictEqual(Mec.textoCuenta(3, 4), '4 + 4 + 4 = 12'); assert.strictEqual(Mec.textoCuenta(6, 4), '6 × 4 = 24');
  assert.strictEqual(Mec.pila(7, 60).length, 7);
});
ok('espejos: la normal del espejo es la bisectriz (ley de reflexión)', () => {
  [0.2, 0.5, -0.4].forEach(a => {
    const n1 = Mec.normalEspejo(a), nx = Math.cos(n1), ny = Math.sin(n1), dx = Math.cos(a), dy = Math.sin(a);   // reflejo de (1,0) sobre la normal
    const p = 1 * nx, rx = 1 - 2 * p * nx, ry = 0 - 2 * p * ny; assert.ok(Math.abs(rx - dx) < 1e-9 && Math.abs(ry - dy) < 1e-9, 'refleja hacia el cristal');
  });
});
ok('600 semillas: cada nivel trae 2 espejos y 2 balancines resolubles y validados', () => {
  let esp = 0, bal = 0;
  for (let s = 1; s <= 600; s++) {
    const N = Gen.generar({ semilla: s, tabla: 2 + (s % 9) }, null), f = Gen.validar(N); assert.deepStrictEqual(f, [], 'semilla ' + s + ': ' + f.join());
    N.est.forEach(e => {
      if (e.mecanica === 'espejos') {
        esp++; assert.strictEqual(e.objetos.length, 3); assert.strictEqual(e.objetos.filter(o => o.correcto).length, 1);
        assert.ok(!e.objetos[e.mec.estado].correcto, 'nunca empieza apuntando a la respuesta');
        assert.deepStrictEqual(e.objetos.map(o => o.k).sort(), [0, 1, 2]); assert.strictEqual(new Set(e.objetos.map(o => o.valor)).size, 3, 'valores distintos');
        // girando el espejo se llega a todos los cristales (3 posiciones)
        const vistos = new Set(); let p = e.mec.estado; for (let i = 0; i < 3; i++) { vistos.add(p); p = Mec.siguientePos(p); } assert.strictEqual(vistos.size, 3);
        assert.ok(e.puertaX > e.objetos[0].x, 'la puerta queda después de los cristales');
      }
      if (e.mecanica === 'balancin') { bal++; assert.strictEqual(e.bal.b * e.bal.t, e.bal.N); assert.ok(e.bal.b >= 2 && e.bal.b <= 8); assert.ok(e.bal.posteX > e.bal.px && e.bal.posteX < e.puertaX); }
    });
  }
  assert.strictEqual(esp, 1200); assert.strictEqual(bal, 1200);
});
ok('el nivel sigue teniendo 16 estaciones y su duración estimada sube', () => {
  const N = Gen.generar({ semilla: 7, tabla: 3 }, null); assert.strictEqual(N.est.length, 16); assert.ok(N.costoMin > 30, 'duración estimada ' + N.costoMin);
});
console.log(n + ' pruebas OK');
