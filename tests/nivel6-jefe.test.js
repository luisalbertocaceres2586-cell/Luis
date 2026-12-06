// Nivel 6: Guardián (jefe), kunai, cofres y pistas del zorro, ejecutados con la física real (tests/lib-nivel6.js).
const assert = require('assert');
const { crearEntorno } = require('./lib-nivel6.js');
const FD = 1 / 60;
const pasos = (n, k) => { for (let i = 0; i < k; i++) n.step(FD); };

(async () => {
  const E = crearEntorno({ semilla: 3 }); await E.esperar(80);
  assert.deepStrictEqual(E.errores(), [], 'errores al cargar: ' + E.errores().join(' | '));
  const n = E.win.__n6, p = n.p, PL = n.PL, G = PL[PL.length - 1], b = n.boss;
  n.go();
  // el guardián vigila la última isla y tiene vida
  assert.strictEqual(G.ch.t, 'jefe'); assert.strictEqual(b.alive, 1); assert.strictEqual(b.hp, b.maxhp);
  // kunai: Sakura en la isla del guardián le lanza uno y le quita 1 de vida (con apuntado automático)
  n.god = true; p.on = G; p.x = G.x; p.z = G.z + 6; p.y = G.top; p.vx = p.vz = p.vy = 0; p.gr = true;
  pasos(n, 5);
  const hp0 = b.hp; let tiros = 0;
  for (let i = 0; i < 120 && b.hp === hp0; i++) { if (i % 24 === 0) { n.attack(b.x - p.x, b.z - p.z); tiros++; } n.step(FD); }
  assert.strictEqual(b.hp, hp0 - 1, 'un kunai debe quitar 1 de vida al guardián');
  // enfriamiento: dos disparos seguidos solo lanzan un kunai
  pasos(n, 30); const activos = () => n.KN.filter(k => k.on).length;
  n.attack(1, 0); n.attack(1, 0); assert.strictEqual(activos(), 1, 'el enfriamiento no limita los kunai');
  // las bolas de fuego del guardián hacen daño si no hay modo dios
  n.god = false; pasos(n, 60);
  const f = n.FB.find(x => !x.on); f.on = 1; f.life = 3; f.x = p.x; f.y = p.y + 1.1; f.z = p.z; f.vx = f.vy = f.vz = 0; f.m.visible = true;
  const h0 = n.hearts; n.step(FD); assert.strictEqual(n.hearts, h0 - 1, 'una bola de fuego debe quitar un corazón');
  // cofres: uno por isla con reto (menos la del guardián); aparecen al resolver y se abren al pisarlos
  assert.strictEqual(n.CF.length, 10); assert(n.CF.every(c => !c.on && !c.m.visible), 'los cofres deben empezar ocultos');
  const c = n.CF[0]; c.on = true; c.m.visible = true; n.god = true;
  p.on = c.host; p.x = c.x; p.z = c.z; p.y = c.host.top; p.vx = p.vz = p.vy = 0;
  const cof0 = n.cofres; pasos(n, 3);
  assert.strictEqual(c.open, true, 'el cofre no se abrió al pisarlo'); assert.strictEqual(n.cofres, cof0 + 1);
  // dibujo con todo activo, sin excepciones
  E.cuadro(60); assert.deepStrictEqual(E.errores(), [], 'errores al dibujar: ' + E.errores().join(' | '));
  console.log('nivel6-jefe OK (guardián, kunai, fuego, cofres)');
  process.exit(0);
})().catch(e => { console.error(e.message || e); process.exit(1); });
