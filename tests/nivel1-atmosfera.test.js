// Atmósfera del Nivel 1 (atmosfera.js): luciérnagas de la cueva y brasas del templo. Se prueba la parte pura, sin navegador.
const assert = require('assert');
const A = require('../engine/nivel1/atmosfera.js');
const ok = (c, m) => { assert(c, m); console.log('  ✓ ' + m); };

console.log('Luciérnagas');
const l = A.nuevaLuciernaga(12.5, 1000, 2000);
ok(l.x >= 1000 && l.x <= 2000 && l.y < A.G && l.y > A.G - 320, 'nace dentro de la pantalla y por encima del suelo');
ok(JSON.stringify(A.nuevaLuciernaga(3, 0, 100)) === JSON.stringify(A.nuevaLuciernaga(3, 0, 100)), 'la misma semilla da la misma luciérnaga');
let mn = 1, mx = 0; for (let t = 0; t < l.per * 2; t += .05) { const b = A.brillo(l, t); mn = Math.min(mn, b); mx = Math.max(mx, b); assert(b >= 0 && b <= 1); }
ok(mx > .85 && mn < .2 && mn >= .08 - 1e-9, 'titila: enciende casi del todo y se apaga a un puntito');
const m = A.nuevaLuciernaga(5, 500, 600); m.x = 500; m.y = A.G - 120; m.vx = m.vy = 0;
for (let i = 0; i < 40; i++) A.pasoLuciernaga(m, 1 / 60, i / 60, 500, A.G - 60 + 60 - 60, 0, 0);
ok(Math.hypot(m.x - 500, m.y - (A.G - 120)) > 0, 'se mueve');
const c = A.nuevaLuciernaga(9, 1000, 1010); c.x = 1000; c.y = A.G - 100; c.vx = c.vy = 0;
const d0 = Math.hypot(c.x - 1020, c.y - (A.G - 100 - 60 + 60));
for (let i = 0; i < 60; i++) A.pasoLuciernaga(c, 1 / 60, i / 60, 1030, A.G - 40, 0, 0);
ok(Math.hypot(c.x - 1030, c.y - (A.G - 100)) > 30, 'se aparta del héroe que se le acerca');
const s1 = A.nuevaLuciernaga(2, 800, 810); s1.x = 800; s1.y = A.G - 100; const s2 = Object.assign({}, s1);
for (let i = 0; i < 30; i++) { A.pasoLuciernaga(s1, 1 / 60, i / 60, 860, A.G - 40, 1, 0); A.pasoLuciernaga(s2, 1 / 60, i / 60, 860, A.G - 40, 0, 0); }
ok(Math.abs(s1.x - 860) > Math.abs(s2.x - 860), 'el tajo las dispersa más');
const q = A.nuevaLuciernaga(4, 0, 10); for (let i = 0; i < 600; i++) A.pasoLuciernaga(q, 1 / 30, i / 30, -9999, 0, 0, 1);
ok(q.y <= A.G - 14 && q.y >= A.G - 310, 'siempre queda a media altura (no se hunde ni se escapa)');

console.log('Brasas');
const b = A.nuevaBrasa(7, 0, 1000, true);
ok(b.y > A.G - 20 && b.vy < 0, 'nace en el suelo y sube');
let vivo = true, pasos = 0, y0 = b.y; while (vivo && pasos < 4000) { vivo = A.pasoBrasa(b, 1 / 30, pasos / 30, 0); pasos++; }
ok(!vivo && b.y < y0, 'sube y al final se apaga (se recicla)');
const b2 = A.nuevaBrasa(8, 0, 10, true); const ops = []; for (let i = 0; i <= 20; i++) { b2.vida = b2.dur * i / 20; ops.push(A.opacidadBrasa(b2)); }
ok(ops[0] === 0 && ops[ops.length - 1] === 0 && Math.max(...ops) > .5 && ops.every(o => o >= 0 && o <= 1), 'nace y muere sin parpadeos: opacidad 0 → máximo → 0');
ok(ops.indexOf(Math.max(...ops)) < 6, 'se enciende rápido y se apaga despacio');
console.log('nivel1-atmosfera OK');
