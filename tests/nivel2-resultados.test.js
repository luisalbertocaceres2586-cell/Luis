// Pruebas de engine/nivel2/resultados.js (pantalla de nivel superado). Ejecutar: node tests/nivel2-resultados.test.js
const assert = require('assert');
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('  ✓ ' + name); };
const R = require('../engine/nivel2/resultados.js');
const base = { gano: true, estr: 2, aci: 9, err: 3, punt: 1450, caidas: 0, mejorAntes: 900, jefe: { n: 'ESCORPIÓN', art: 'AL' }, premios: ['assets/nivel2/a.webp'] };
const cuenta = (s, re) => (s.match(re) || []).length;
console.log('Nivel 2 · resultados');
ok('enciende tantas estrellas como se ganaron (de 3 medallones)', () => { [0, 1, 2, 3].forEach(e => { const h = R.html({ ...base, estr: e }); assert.strictEqual(cuenta(h, /<i class="n2r-st/g), 3); assert.strictEqual(cuenta(h, /<i class="n2r-st on/g), e); }); });
ok('nuevo récord solo si supera el anterior (y hay puntos)', () => {
  assert(R.nuevoRecord({ punt: 1450, mejorAntes: 900 })); assert(!R.nuevoRecord({ punt: 800, mejorAntes: 900 })); assert(!R.nuevoRecord({ punt: 900, mejorAntes: 900 })); assert(!R.nuevoRecord({ punt: 0, mejorAntes: 0 }));
  assert(R.html(base).includes('NUEVO RÉCORD')); assert(!R.html({ ...base, punt: 500 }).includes('NUEVO RÉCORD'));
  assert(R.html({ ...base, punt: 500 }).includes('Récord <b>900'), 'si no es récord, muestra el récord a batir');
});
ok('contador de puntos: sube de 0 al total, sin pasarse', () => { assert.strictEqual(R.contado(1450, 0), 0); assert.strictEqual(R.contado(1450, 1), 1450); assert.strictEqual(R.contado(1450, 2), 1450); assert.strictEqual(R.contado(1450, -1), 0); let p = -1; for (let k = 0; k <= 1; k += .1) { const v = R.contado(1450, k); assert(v >= p); p = v; } });
ok('botones: NIVEL 3 solo si ganó; siempre repetir y volver al menú', () => {
  const g = R.html(base), p = R.html({ ...base, gano: false }); assert(g.includes('n2rN3') && g.includes('n2rRep') && g.includes('n2rSal')); assert(!p.includes('n2rN3') && p.includes('n2rRep'));
});
ok('escapa el texto (no deja pasar etiquetas) y muestra caídas solo si hubo', () => {
  const h = R.html({ ...base, jefe: { n: '<img src=x onerror=alert(1)>', art: '"' } }); assert(!h.includes('<img src=x')); assert(h.includes('&lt;img'));
  assert(!R.html(base).includes('Caídas')); assert(R.html({ ...base, caidas: 2 }).includes('Caídas <b>2'));
});
ok('accesible: diálogo con etiqueta y estrellas descritas', () => { const h = R.html(base); assert(h.includes('role="dialog"') && h.includes('aria-modal="true"') && h.includes('2 de 3 estrellas')); });
ok('sin documento (node) mostrar() no falla', () => { assert.strictEqual(R.mostrar(null, base), null); });
console.log(n + ' pruebas OK');
