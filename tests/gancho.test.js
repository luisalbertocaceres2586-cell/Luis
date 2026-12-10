// Gancho 2026 (engine/ui/gancho-2026.js): racha de días, tabla del día y reglas de crédito.
const assert = require('assert');
const G = require('../engine/ui/gancho-2026.js');

const hoy = '2026-12-09', ayer = '2026-12-08';
// fecha / ayer (cruce de mes y de año, con hora local)
assert.strictEqual(G.fecha(new Date(2026, 11, 9, 23, 59)), '2026-12-09');
assert.strictEqual(G.ayerDe(new Date(2026, 11, 1)), '2026-11-30');
assert.strictEqual(G.ayerDe(new Date(2027, 0, 1)), '2026-12-31');

// 1ª visita: solo fija la base, sin dar crédito por práctica anterior
let e = G.racha(null, 50, hoy, ayer);
assert.deepStrictEqual(e, { racha: 0, mejor: 0, dia: null, total: 50 });
assert.deepStrictEqual(G.racha(e, 50, hoy, ayer), e, 'sin práctica nueva no cambia nada');
// primera práctica → racha 1 hoy
e = G.racha(e, 58, hoy, ayer);
assert.strictEqual(e.racha, 1); assert.strictEqual(e.dia, hoy); assert.strictEqual(e.total, 58);
// más práctica el MISMO día no suma otro día
assert.strictEqual(G.racha(e, 99, hoy, ayer).racha, 1);
// al día siguiente, practicar suma
let e2 = G.racha(e, 70, '2026-12-10', hoy);
assert.strictEqual(e2.racha, 2); assert.strictEqual(e2.mejor, 2);
// se saltó un día → empieza de nuevo, pero se recuerda la mejor
let e3 = G.racha(e2, 80, '2026-12-13', '2026-12-12');
assert.strictEqual(e3.racha, 1); assert.strictEqual(e3.mejor, 2);
// el total baja (perfil importado/reiniciado): solo reajusta la base
let e4 = G.racha(e2, 5, '2026-12-11', '2026-12-10');
assert.strictEqual(e4.racha, 2); assert.strictEqual(e4.total, 5);

// estado para mostrar
assert.deepStrictEqual(G.estadoRacha(null, hoy, ayer), { estado: 'nueva', dias: 0 });
assert.deepStrictEqual(G.estadoRacha({ racha: 3, dia: hoy }, hoy, ayer), { estado: 'hecha', dias: 3 });
assert.deepStrictEqual(G.estadoRacha({ racha: 3, dia: ayer }, hoy, ayer), { estado: 'pendiente', dias: 3 });
assert.deepStrictEqual(G.estadoRacha({ racha: 3, dia: '2026-12-01' }, hoy, ayer), { estado: 'nueva', dias: 0 });

// total de práctica: estadísticas + maestría
assert.strictEqual(G.totalPractica(null), 0);
assert.strictEqual(G.totalPractica({ estadisticas: { aciertos: 5, errores: 2 }, maestria: { '7x8': { a: 3, e: 1 } } }), 11);

// tabla del día
const d = new Date(2026, 11, 9);
let t = G.tablaDelDia({}, d);
assert.strictEqual(t.origen, 'fecha'); assert.ok(t.t >= 2 && t.t <= 9);
assert.strictEqual(G.tablaDelDia({}, d).t, G.tablaDelDia(null, d).t, 'misma fecha → misma tabla');
t = G.tablaDelDia({ '7x8': { a: 2, e: 6 }, '7x9': { a: 1, e: 1 }, '4x6': { a: 9, e: 1 }, '3x3': { a: 1, e: 0 } }, d);
assert.strictEqual(t.t, 7); assert.strictEqual(t.origen, 'floja'); assert.strictEqual(t.pct, 30); assert.strictEqual(t.n, 10);
t = G.tablaDelDia({ '4x6': { a: 9, e: 1 }, '5x5': { a: 10, e: 0 } }, d);
assert.strictEqual(t.origen, 'repaso'); assert.strictEqual(t.t, 4, 'todas dominadas → repasa la de menor acierto');
t = G.tablaDelDia({ '9x9': { a: 1, e: 2 } }, d);
assert.strictEqual(t.origen, 'fecha', 'menos de 4 intentos no cuenta como dato');
// mundo sugerido
assert.strictEqual(G.mundoDeTabla(8), 'farolillos'); assert.strictEqual(G.mundoDeTabla(5), 'viaje'); assert.strictEqual(G.mundoDeTabla(2), 'senda');
console.log('gancho OK');
