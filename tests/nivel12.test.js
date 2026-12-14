/* Mundo 12 · Defensa de la Aldea — pruebas de la lógica pura (sin navegador). */
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const L = require('../engine/nivel12/logica.js');

// Preguntas: 3 opciones distintas, la correcta está y es única, en los 3 tipos.
for (let s = 1; s < 300; s++) for (const tipo of ['mult', 'falta', 'div']) {
  const q = L.pregunta([2, 3, 4, 5, 6, 7, 8, 9], [tipo], s);
  assert.strictEqual(new Set(q.opts).size, 3); assert.strictEqual(q.opts[q.correcta], q.ans); assert.ok(q.opts.every(v => v > 0));
  const m = tipo === 'mult' ? q.a * q.b : q.b; assert.strictEqual(q.ans, m);
}
// Chi: acierto suma, error no resta y se puede reintentar.
let P = L.crearPartida(0, 1); const chi0 = P.chi;
assert.strictEqual(L.responder(P, (P.q.correcta + 1) % 3).ok, false); assert.strictEqual(P.chi, chi0); assert.strictEqual(P.errores, 1);
assert.ok(L.responder(P, P.q.correcta).ok); assert.strictEqual(P.chi, chi0 + 2);
// Colocar: sin Chi no deja; casilla ocupada no deja; trueno limpia el carril.
P = L.crearPartida(0, 1); P.chi = 1;
assert.ok(L.colocar(P, 'arquero', 0, 0).ok); assert.strictEqual(L.colocar(P, 'arquero', 1, 0).motivo, 'chi');
P.chi = 5; assert.strictEqual(L.colocar(P, 'antarez', 0, 0).motivo, 'ocupada');
P.enemigos.push({ id: 99, tipo: 'oni', fila: 2, x: 5, hp: 3, hpMax: 3 }); assert.ok(L.colocar(P, 'trueno', 2, 0).ok); assert.strictEqual(P.enemigos.length, 0); assert.strictEqual(P.matados, 1);
// Fuga: un Oni sin defensa pierde una vida.
P = L.crearPartida(0, 1); P.cola = []; P.enemigos.push({ id: 1, tipo: 'veloz', fila: 0, x: 0.02, hp: 2, hpMax: 2 }); L.tick(P, 0.1); assert.strictEqual(P.vidas, 2);
// Muro frena: el Oni no avanza mientras el muro vive.
P = L.crearPartida(0, 1); P.cola = []; P.chi = 9; L.colocar(P, 'antarez', 1, 3); P.enemigos.push({ id: 1, tipo: 'oni', fila: 1, x: 4.0, hp: 3, hpMax: 3 }); for (let i = 0; i < 20; i++) L.tick(P, 0.05); assert.ok(P.enemigos[0].x >= 3.19 && P.enemigos[0].x <= 4.0);
// Antarez corta al Oni que bloquea (y lo derrota con el tiempo).
P = L.crearPartida(0, 1); P.cola = []; P.chi = 9; L.colocar(P, 'antarez', 2, 3); P.enemigos.push({ id: 5, tipo: 'oni', fila: 2, x: 4.0, hp: 3, hpMax: 3 });
let tajos = 0; for (let i = 0; i < 200 && P.enemigos.length; i++) L.tick(P, 0.05).forEach(v => { if (v.t === 'tajo') tajos++; }); assert.ok(tajos >= 1 && P.matados === 1);
// Derrota y victoria; estrellas.
P = L.crearPartida(0, 1); P.vidas = 1; P.cola = []; P.enemigos.push({ id: 1, tipo: 'oni', fila: 0, x: 0.01, hp: 3, hpMax: 3 }); L.tick(P, 0.1); assert.strictEqual(P.estado, 'perdido'); assert.strictEqual(L.estrellas(P), 0);
P = L.crearPartida(0, 1); P.cola = []; L.tick(P, 0.1); assert.strictEqual(P.estado, 'ganado'); assert.strictEqual(L.estrellas(P), 3);
P = L.crearPartida(0, 1); P.cola = []; P.vidas = 2; L.tick(P, 0.1); assert.strictEqual(L.estrellas(P), 2);
// Los 8 subniveles son jugables (un bot que responde y coloca arqueros los gana) y el último tiene jefe.
L.NIVELES.forEach((N, i) => {
  const J = L.crearPartida(i, 3); let r = 0;
  for (let s = 0; s < 60000 && J.estado === 'jugando'; s++) { if (s % 40 === 0) L.responder(J, J.q.correcta); if (s % 10 === 0 && J.chi >= 1) { L.colocar(J, r % 3 === 0 ? 'antarez' : 'arquero', r % 5, Math.floor(r / 5) % 4); r++; } L.tick(J, 0.05); }
  assert.strictEqual(J.estado, 'ganado', 'subnivel ' + (i + 1));
});
assert.ok(L.crearPartida(7, 1).cola.some(c => c.tipo === 'jefe')); assert.strictEqual(L.NIVELES.length, 8);
// Integración: la tarjeta está en el registro y la página existe.
const R = require('../engine/ui/mundos-registro.js'), m = R.obtener('aldea');
assert.ok(m && m.url({}).startsWith('nivel12.html')); assert.ok(fs.existsSync(path.join(__dirname, '..', 'nivel12.html')));
// Ambientes: uno por subnivel, con los mismos nombres, y el módulo se carga sin navegador.
const Amb = require('../engine/nivel12/ambiente.js');
assert.strictEqual(Amb.AMB.length, L.NIVELES.length);
Amb.AMB.forEach((a, i) => { assert.strictEqual(a.nombre, L.NIVELES[i].nombre); assert.ok(a.cielo.length === 2 && a.suelo.length === 2 && a.hor && a.patron && a.part); });
assert.strictEqual(new Set(Amb.AMB.map(a => a.patron)).size, 8); assert.strictEqual(new Set(Amb.AMB.map(a => a.deco)).size, 8); assert.strictEqual(typeof Amb.decorado, 'function');
P = L.crearPartida(0, 1); P.cola = [{ t: 0, fila: 1, tipo: 'oni' }]; assert.ok(L.tick(P, 0.1).some(v => v.t === 'sale' && v.tipo === 'oni'));
console.log('nivel12: OK');
