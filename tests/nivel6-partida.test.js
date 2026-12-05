// Nivel 6: PARTIDA AUTOMÁTICA COMPLETA. Un robot juega con la física real (tests/lib-nivel6.js) de la isla 1 al portal:
// resuelve el reto de cada isla (pergaminos, sellos, reloj, acertijos, runas, ninjas), cruza cada puente saltando, recoge los 3 orbes y
// llega al portal. Si una edición de diseño (brechas, alturas, retos) deja el nivel imposible de terminar, esto lo dice y señala dónde.
// (Usa «god» para que el daño no estorbe: el daño ya se prueba en nivel6-arranque.test.js.)
const assert = require('assert');
const { crearEntorno } = require('./lib-nivel6.js');
const FD = 1 / 60, C = Math.SQRT1_2, S = Math.SQRT1_2;   // la cámara está fija a 45°

async function jugar(semilla) {
  const E = crearEntorno({ semilla }); await E.esperar(80);
  assert.deepStrictEqual(E.errores(), [], 'errores al cargar: ' + E.errores().join(' | '));
  const n = E.win.__n6, p = n.p, PL = n.PL; n.god = true; n.go();
  let t = 0, donde = 'inicio';
  const falla = msg => { throw new Error('[' + donde + '] ' + msg + ' (t=' + t.toFixed(1) + ' s, x=' + p.x.toFixed(1) + ' z=' + p.z.toFixed(1) + ' y=' + p.y.toFixed(1) + ')'); };
  const tick = () => { n.step(FD); t += FD; if (p.y < -10) falla('Sakura se cayó al vacío'); };
  const mover = (dx, dz) => { const d = Math.hypot(dx, dz) || 1; n.st.x = (C * dx - S * dz) / d; n.st.y = (-S * dx - C * dz) / d; };
  const parar = () => { n.st.x = n.st.y = 0; };
  const saltar = v => E.tecla('Space', v);
  function ir(tx, tz, tol, max) {
    for (let i = 0; i < (max || 900); i++) { if (Math.hypot(tx - p.x, tz - p.z) < (tol || .5)) { parar(); tick(); return; } mover(tx - p.x, tz - p.z); tick(); }
    falla('no llegó a (' + tx.toFixed(1) + ', ' + tz.toFixed(1) + ')');
  }
  function esperarPuente(b) { for (let i = 0; i < 240 && !(b.rs === 0 && b.top > -9000); i++) tick(); if (!(b.top > -9000)) falla('el puente no apareció tras resolver el reto'); }
  // salta de una plataforma a la siguiente (la brecha es recta: por z o por x)
  function cruzar(A, B) {
    const eje = Math.abs(B.z - A.z) > Math.abs(B.x - A.x) ? 'z' : 'x', dir = Math.sign(eje === 'z' ? B.z - A.z : B.x - A.x);
    ir(eje === 'z' ? B.x : p.x, eje === 'z' ? p.z : B.z, .4);
    const borde = eje === 'z' ? A.z + dir * A.d / 2 : A.x + dir * A.w / 2; let salto = false, doble = false; const t0 = t;
    while (!(p.on === B && p.gr)) {
      if (t - t0 > 8) { saltar(0); falla('no logró cruzar de ' + A.art + ' a ' + B.art + ' (brecha demasiado grande o puente inalcanzable)'); }
      mover(B.x - p.x, B.z - p.z);
      const resta = (borde - (eje === 'z' ? p.z : p.x)) * dir;
      if (!salto && p.gr && p.on === A && resta < 1) { saltar(1); salto = true; }
      if (salto && p.vy <= 5) saltar(0);
      const sobreB = Math.abs(p.x - B.x) < B.w / 2 + .3 && Math.abs(p.z - B.z) < B.d / 2 + .3;
      if (salto && !doble && !p.gr && p.vy < -1 && !sobreB && p.y < B.top + 2.5) { saltar(1); tick(); saltar(0); doble = true; }
      tick();
    }
    parar(); saltar(0); tick();
  }
  // Los ninjas patrullan en línea recta por x. Sakura se coloca en la línea (z) de uno, en el centro de su patrulla, y salta justo cuando
  // llegará bajo ella en la fase de descenso (~0,7 s después del salto): así cae encima, que es como se vence a un ninja.
  function aplastar(u) {
    const t0 = t, vivos = () => n.EN.filter(e => e.p === u && e.alive), ant = new Map();
    while (vivos().length) {
      if (t - t0 > 90) falla('no se pudo vencer a los ninjas (quedan ' + vivos().length + ')');
      const e = vivos().sort((a, b) => Math.abs(a.z - p.z) - Math.abs(b.z - p.z))[0];
      const vx = ant.has(e) ? (e.x - ant.get(e)) / FD : 0; ant.set(e, e.x); const dx = e.x - p.x;
      if (p.gr) {
        if (Math.hypot(u.x - p.x, e.z - p.z) > .3) mover(u.x - p.x, e.z - p.z); else parar();
        const tt = Math.abs(vx) > .5 && vx * dx < 0 ? Math.abs(dx) / Math.abs(vx) : 99;
        if (Math.abs(p.z - e.z) < .6 && tt > .52 && tt < .8) saltar(1);
      } else if (p.vy < 5) saltar(0);
      tick();
    }
    saltar(0); parar(); tick();
  }
  function simon(u) {
    const [ctr, ...ru] = u.pls; ir(ctr.x, ctr.z, .5);
    for (let i = 0; i < 900 && !(u.sim && u.sim.st === 2); i++) tick();
    if (!(u.sim && u.sim.st === 2)) falla('la secuencia de runas no terminó de mostrarse');
    for (const j of u.sim.seq.slice()) { const q = ru.find(r => r.j === j); ir(ctr.x, ctr.z, .8); ir(q.x, q.z, .5); tick(); tick(); }
  }
  // El Guardián del portal: el robot le lanza kunai (el apuntado automático los dirige) hasta vencerlo.
  function jefe(u) {
    const b = n.boss, t0 = t; let lanzados = 0;
    while (b.alive) {
      if (t - t0 > 60) falla('no se pudo vencer al guardián (le quedan ' + b.hp + ' de ' + b.maxhp + ')');
      n.attack(b.x - p.x, b.z - p.z); lanzados++;
      for (let i = 0; i < 24; i++) tick();   // 0,4 s hasta el siguiente kunai
    }
    assert(lanzados >= b.maxhp, 'el guardián cayó con menos kunai de los que tiene de vida');
  }
  function resolver(u) {
    const c = u.ch; if (!c) return;
    if (c.t === 'items') for (const [dx, dz] of u.scr) ir(u.x + dx, u.z + dz, .6);
    else if (c.t === 'placas' || c.t === 'reloj') for (const q of u.pls) ir(q.x, q.z, .5);
    else if (c.t === 'acertijo') { const q = u.pls.find(r => r.ok); if (!q) falla('el acertijo no tiene opción correcta'); ir(q.x, q.z, .5); }
    else if (c.t === 'simon') simon(u);
    else if (c.t === 'enemigos') aplastar(u);
    else if (c.t === 'jefe') jefe(u);
    else falla('tipo de reto desconocido: ' + c.t);
    for (let i = 0; i < 30 && !u.ok; i++) tick();
    if (!u.ok) falla('el reto «' + c.t + '» no se dio por resuelto');
  }

  const islas = PL.filter(u => !u.br); assert(islas.length >= 11, 'faltan islas');
  assert.strictEqual(n.CF.length, 10, 'debe haber un cofre por cada isla con reto (menos la del guardián)');
  const margenes = [];
  for (let i = 0; i < PL.length; i += 2) {
    const u = PL[i]; donde = 'isla ' + (i / 2 + 1) + ' (' + u.art + ')';
    assert(p.on === u || i === 0, 'Sakura no está sobre ' + donde);
    resolver(u);
    if (u.orb) { const antes = n.orbs; ir(u.x + u.orb[0], u.z + u.orb[1], .5); for (let k = 0; k < 10; k++) tick(); if (n.orbs !== antes + 1) falla('no se pudo recoger el orbe'); }
    if (i + 2 < PL.length) {
      const b = PL[i + 1]; donde = 'puente ' + (i / 2 + 1) + '→' + (i / 2 + 2);
      esperarPuente(b); cruzar(u, b); cruzar(b, PL[i + 2]);
      if (u.tmr > 0) margenes.push(+u.tmr.toFixed(1));
    }
  }
  donde = 'portal'; const G = PL[PL.length - 1];
  assert.strictEqual(n.orbs, 3, 'faltaron orbes: ' + n.orbs + ' de 3');
  ir(G.x, G.z - 2.5, 1.2); for (let k = 0; k < 20; k++) tick();
  assert.strictEqual(n.boss.alive, 0, 'el guardián sigue vivo');
  assert(/lograste/i.test(E.els.tit.innerHTML), 'no apareció la pantalla de victoria: «' + E.els.tit.innerHTML + '»');
  return { islas: islas.length, seg: t, margenes };
}

(async () => {
  const semillas = [1, 2, 3, 4, 5], resumen = [];
  for (const sm of semillas) { try { const r = await jugar(sm); resumen.push(r); } catch (e) { throw new Error('semilla ' + sm + ': ' + (e.message || e)); } }
  const mar = resumen.flatMap(r => r.margenes), segs = resumen.map(r => Math.round(r.seg));
  assert(mar.length > 0 && Math.min(...mar) >= 1.5, 'el reto del reloj deja menos de 1,5 s de margen incluso a un robot perfecto (' + mar.join('/') + ' s): un niño no llegaría; sube tm o acerca el puente');
  console.log('nivel6-partida OK (' + semillas.length + ' partidas con azar distinto: 11 islas, 3 orbes, ' + segs.join('/') + ' s simulados; margen mínimo del reloj ' + Math.min(...mar) + ' s)');
  process.exit(0);
})().catch(e => { console.error(e.message || e); process.exit(1); });
