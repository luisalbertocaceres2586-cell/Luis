// Nivel 5: cada reto funciona como se explica (tambor→compuerta, acertijos, cañones, trampolín, derrumbe, meta).
const assert = require('assert'), path = require('path');
const N = require(path.join(__dirname, '..', 'engine', 'nivel5', 'nucleo.js'));
const DT = 1 / 60, seed = () => { let s = 11; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const nuevo = o => N.crear(Object.assign({ rng: seed() }, o));
const run = (W, s, f) => { for (let i = 0; i < Math.round(s * 60); i++) { if (f) f(i * DT); W.step(DT); } };

/* tambor: salto + kunai a la altura del tambor abre la compuerta g0; sin kunai, no */
{
  const W = nuevo(); W.place(W.byId.b2, 0, 0); W.k.j = 1; W.press(); let tirado = false;
  run(W, 1.2, t => { if (!tirado && W.p.vy < 3 && W.p.y > 6.0) { W.throwK(); tirado = true; } });
  assert(tirado && W.byId.g0.open && W.tg[0].hit, 'el kunai lanzado en el salto abre la compuerta del tambor');
  const V = nuevo(); V.place(V.byId.b2, 0, 0); V.throwK(); run(V, 1.2); assert(!V.byId.g0.open, 'un kunai a ras de suelo no alcanza el tambor');
  const U = nuevo(); U.place(U.byId.b2, 0, 0); U.k.r = 1; run(U, .6); assert(U.p.x < 39, 'la compuerta cerrada frena a Sakura');
}
/* acertijo de mates: la losa correcta abre g1, la incorrecta cuesta un corazón y se puede reintentar */
{
  const W = nuevo(); const g = W.QS[0]; const bad = g.pads.find(p => !p.ok), ok = g.pads.find(p => p.ok);
  W.place(W.byId.d1, 0, 0); W.p.x = bad.x; run(W, .2); assert.strictEqual(W.hearts, 2, 'losa errada: -1 corazón'); assert(!g.solved && !W.byId.g1.open);
  run(W, 1.6); W.place(W.byId.d1, 0, 0); W.p.x = ok.x; W.p.z = ok.z; W.p.vh = 0; run(W, .3); assert(g.solved && W.byId.g1.open, 'losa correcta: abre la compuerta');
  assert(g.pads.every(p => p.st >= 2), 'las losas quedan marcadas');
}
/* cañón: una bola de fuego te alcanza si te quedas quieto; el doble salto la esquiva */
{
  const W = nuevo(); W.place(W.byId.c3, 0, 0); run(W, 4); assert(W.hearts < 3, 'la bola de fuego golpea');
  const V = nuevo(); V.place(V.byId.c3, 0, 0); let esq = 0; run(V, 8, t => { const f = V.FB.find(f => Math.abs(f.z - V.p.z) < 3.2); if (f && V.p.gr) { V.k.j = 1; V.press(); } else if (!f) V.k.j = 0; });
  assert(V.hearts >= 2, 'saltando a tiempo se esquiva al menos parte de las bolas: ' + V.hearts);
}
/* trampolín: lanza a la plataforma alta c5 */
{
  const W = nuevo({ noHurt: true }); W.place(W.byId.c4, -1.2, 0); W.k.r = 1; let toca = false; run(W, 3, () => { if (W.p.on && W.p.on.id === 'c5') toca = true; });
  assert(toca, 'el trampolín te sube a c5');
}
/* plataforma que se derrumba: cae tras ~0,75 s y vuelve a salir */
{
  const W = nuevo(); W.place(W.byId.e3, 0, 0); run(W, .6); assert(!W.byId.e3.gone, 'aún aguanta'); run(W, .4); assert(W.byId.e3.gone, 'se derrumba'); run(W, 4.5); assert(!W.byId.e3.gone, 'reaparece');
}
/* baja gravedad: el mismo salto llega bastante más alto en la torre */
{
  const A = nuevo({ noHurt: true }); A.place(A.byId.e1, 0, 0); A.k.j = 1; A.press(); let a = 0; run(A, 2, () => { a = Math.max(a, A.p.y - A.byId.e1.top); });
  const B = nuevo({ noHurt: true }); B.place(B.byId.a1, 0, 0); B.k.j = 1; B.press(); let b = 0; run(B, 2, () => { b = Math.max(b, B.p.y - B.byId.a1.top); });
  assert(a > b * 2, 'baja gravedad: ' + a.toFixed(1) + ' vs normal ' + b.toFixed(1));
}
/* enemigos: pisar al ninja lo derrota; el kunai también */
{
  const W = nuevo(); const e = W.EN[0]; W.place(W.byId.c2, 0, 0); W.p.y = e.cy + 3; W.p.gr = false; W.p.on = null; W.p.vy = -8; W.p.x = e.cx; W.p.z = e.cz; W.step(DT); run(W, .3);
  assert(!e.alive, 'pisar al ninja lo derrota');
}
/* meta: sin los 3 orbes no abre; con ellos, sí */
{
  const W = nuevo(); W.place(W.byId.f2, 0, 0); W.p.x = W.portal.x; run(W, .3); assert(!W.over, 'sin orbes no se termina');
  W.orbs = 3; run(W, .3); assert(W.over, 'con 3 orbes y en el portal se gana');
}
/* girar detiene el tiempo y conserva el orden de lo que ves aplanado */
{
  const W = nuevo(); W.place(W.byId.b1, 0, 0); W.rot(1); const t0 = W.t; run(W, .2); assert.strictEqual(W.t, t0, 'el tiempo se detiene al girar'); run(W, .5); assert(W.t > t0);
}
console.log('nivel5-retos OK');
