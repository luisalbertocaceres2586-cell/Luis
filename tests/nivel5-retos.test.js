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
/* piedra agrietada s1: cierra el paso; un kunai la rompe */
{
  const W = nuevo(); W.place(W.byId.d2, -2, 0); W.k.r = 1; run(W, 1.2); assert(W.p.x < 108.5, 'la piedra frena el paso: x=' + W.p.x);
  W.k.r = 0; W.p.dir = 1; W.throwK(); run(W, .5); assert(W.byId.s1.open, 'el kunai rompe la piedra'); W.k.r = 1; run(W, 1.2); assert(W.p.x > 110, 'sin piedra se puede pasar');
}
/* sierra: va y viene en profundidad y te hiere si te quedas en su camino */
{
  const W = nuevo(); let h = 0; W.onEvent = e => { if (e === 'hurt') h++; }; W.place(W.byId.c5, 0, 0); run(W, 6); assert(h > 0, 'la sierra de c5 hiere');
  const V = nuevo(); V.place(V.byId.c5, 0, 0); V.noHurt = true; run(V, 6); assert.strictEqual(V.hearts, 3);
}
/* teletransporte: hay que quedarse encima; no rebota de ida y vuelta; pasar corriendo no activa */
{
  const W = nuevo({ noHurt: true }); W.place(W.byId.c2, 0, 0); W.p.x = 53.2; W.k.r = 1; run(W, .5); W.k.r = 0; assert(W.p.on.id === 'c2', 'cruzar corriendo no teletransporta');
  W.p.x = 54.2; W.p.z = -30; W.p.vh = 0; run(W, .5); assert(W.p.on.id === 'c2', 'aún no'); run(W, .4); assert.strictEqual(W.p.on.id, 'k1', 'tras ~0,7 s te lleva al rincón secreto'); run(W, 2); assert.strictEqual(W.p.on.id, 'k1', 'no rebota solo');
  W.p.x = 59.5; run(W, .3); W.p.x = 56.4; W.p.vh = 0; run(W, 1); assert.strictEqual(W.p.on.id, 'c2', 'la pareja te devuelve');
}
/* cofres: suman sus pergaminos una sola vez */
{
  const W = nuevo({ noHurt: true }); const c = W.items.find(i => i.type === 'chest'); W.place(W.byId.h1, 0, 0); W.p.x = c.x; W.p.z = c.z; run(W, .2); assert(c.done && W.score >= 4, 'el cofre da +4'); const sc0 = W.score; run(W, 1); assert.strictEqual(W.score, sc0, 'solo se abre una vez');
  assert(W.nScroll >= 30, 'el total de pergaminos incluye cofres: ' + W.nScroll);
}
/* Oni Guardián: despierta al entrar, manda ondas que se esquivan saltando, cae con kunais y suelta el orbe 3 */
{
  const W = nuevo(); W.place(W.byId.f2, 3.5, 0); assert.strictEqual(W.boss.st, 'dormant'); run(W, .1); assert.notStrictEqual(W.boss.st, 'dormant', 'despierta al entrar a la arena');
  let hb = 0; W.onEvent = e => { if (e === 'hurt') hb++; }; run(W, 14); assert(hb > 0, 'las ondas del jefe golpean a quien se queda quieto');
  const V = nuevo({ noHurt: true }); V.place(V.byId.f2, 3.5, 0); V.orbs = 2; let n = 0;
  run(V, 40, () => { V.p.dir = V.H(V.boss.x, V.boss.z) >= V.H(V.p.x, V.p.z) ? 1 : -1; if (V.boss.alive && ++n % 27 === 0) V.throwK(); });
  assert(!V.boss.alive && V.boss.hp === 0, 'el jefe cae con los kunais: hp ' + V.boss.hp);
  const orb = V.items.find(i => i.drop); assert(orb.on, 'suelta el orbe');
  V.p.x = orb.x; V.p.z = orb.z; V.p.vh = 0; run(V, .3); assert.strictEqual(V.orbs, 3, 'recoge el orbe 3'); V.p.x = V.portal.x; run(V, .3); assert(V.over, 'con el jefe vencido y 3 orbes se gana');
}
console.log('nivel5-retos OK');
