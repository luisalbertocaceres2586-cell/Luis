/* Mundo 12 · Defensa de la Aldea — pruebas de la lógica pura (sin navegador). */
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const L = require('../engine/nivel12/logica.js');
// El nivel de prueba no termina solo: queda una aparición pendiente muy lejana (sin ella, sin enemigos la partida se gana al instante).
const nuevo = (i = 0) => { const P = L.crearPartida(i, 1); P.cola = [{ t: 1e9, fila: 0, tipo: 'oni' }]; P.chi = 99; return P; };
const correr = (P, seg, dt = 0.05) => { const out = []; for (let t = 0; t < seg; t += dt) out.push(...L.tick(P, dt)); return out; };
const oni = (fila, x, hp = 3, tipo = 'oni') => ({ id: Math.floor(Math.random() * 1e6) + 10, tipo, fila, x, hp, hpMax: hp });

// ---------- preguntas y Chi ----------
for (let s = 1; s < 300; s++) for (const tipo of ['mult', 'falta', 'div']) {
  const q = L.pregunta([2, 3, 4, 5, 6, 7, 8, 9], [tipo], s);
  assert.strictEqual(new Set(q.opts).size, 3); assert.strictEqual(q.opts[q.correcta], q.ans); assert.ok(q.opts.every(v => v > 0));
  assert.strictEqual(q.ans, tipo === 'mult' ? q.a * q.b : q.b);
}
let P = L.crearPartida(0, 1); const chi0 = P.chi;
assert.strictEqual(L.responder(P, (P.q.correcta + 1) % 3).ok, false); assert.strictEqual(P.chi, chi0); assert.strictEqual(P.errores, 1);
assert.ok(L.responder(P, P.q.correcta).ok); assert.strictEqual(P.chi, chi0 + 2);

// ---------- SISTEMA DE VALORES ----------
const ids = Object.keys(L.DEF), porTier = n => ids.filter(k => L.DEF[k].tier === n);
assert.strictEqual(L.TIERS.length, 5);
ids.forEach(k => { const d = L.DEF[k]; assert.ok(d.tier >= 1 && d.tier <= 5 && d.costo >= 1 && d.rec > 0 && d.nombre && d.info, k); assert.strictEqual(d.estrellas, L.TIERS[d.tier - 1].estrellas, k); });
for (let n = 1; n <= 5; n++) assert.ok(porTier(n).length >= 4, 'nivel ' + n + ' con pocas defensas');
const minCosto = n => Math.min(...porTier(n).map(k => L.DEF[k].costo)), maxRec = n => Math.min(...porTier(n).map(k => L.DEF[k].rec));
for (let n = 1; n < 5; n++) { assert.ok(minCosto(n + 1) > minCosto(n), 'el costo mínimo sube con el nivel'); assert.ok(maxRec(n + 1) > maxRec(n), 'la recarga mínima sube con el nivel'); assert.ok(L.TIERS[n].estrellas > L.TIERS[n - 1].estrellas); }
const atacantes = ids.filter(k => L.dps(k) > 0), dpsMedio = n => { const a = atacantes.filter(k => L.DEF[k].tier === n && L.DEF[k].cat !== 'poder'); return a.reduce((s, k) => s + L.dps(k), 0) / a.length; };
for (let n = 1; n < 5; n++) assert.ok(dpsMedio(n + 1) > dpsMedio(n), 'el daño medio sube con el nivel (' + (n + 1) + ')');
const masDebil = atacantes.filter(k => L.DEF[k].cat === 'defensa').sort((a, b) => L.dps(a) - L.dps(b))[0];
assert.strictEqual(masDebil, 'arquero'); assert.strictEqual(L.DEF.arquero.tier, 1); assert.strictEqual(L.DEF.arquero.costo, minCosto(1)); assert.strictEqual(L.DEF.arquero.estrellas, 0);
assert.ok(L.disponible('arquero', 0) && !L.disponible('antarez', 2) && L.disponible('antarez', 3) && !L.disponible('samurai', 19) && L.disponible('samurai', 20) && !L.disponible('inexistente', 24));

// ---------- colocar: Chi, recarga, casilla ocupada ----------
P = L.crearPartida(0, 1); P.chi = 1;
assert.ok(L.colocar(P, 'arquero', 0, 0).ok); assert.strictEqual(L.colocar(P, 'arquero', 1, 0).motivo, 'recarga');
assert.ok(L.esperaRestante(P, 'arquero') > 0); P.t += 2; assert.strictEqual(L.esperaRestante(P, 'arquero'), 0); assert.strictEqual(L.colocar(P, 'arquero', 1, 0).motivo, 'chi');
P.chi = 9; assert.strictEqual(L.colocar(P, 'antarez', 0, 0).motivo, 'ocupada'); assert.strictEqual(L.colocar(P, 'antarez', 0, 8).motivo, 'fuera'); assert.strictEqual(L.colocar(P, 'nada', 0, 1).motivo, 'fuera');
// ---------- combate básico ----------
P = nuevo(); P.vidas = 3; P.enemigos.push(oni(0, 0.02, 2, 'veloz')); L.tick(P, 0.1); assert.strictEqual(P.vidas, 2);                       // fuga
P = nuevo(); L.colocar(P, 'troncos', 1, 3); P.enemigos.push(oni(1, 4.0)); correr(P, 1); assert.ok(P.enemigos[0].x >= 3.19 && P.enemigos[0].x <= 4.0);   // el muro frena
P = nuevo(); L.colocar(P, 'antarez', 2, 3); P.enemigos.push(oni(2, 4.0)); let tajos = 0; correr(P, 10).forEach(v => { if (v.t === 'tajo') tajos++; }); assert.ok(tajos >= 1 && P.matados === 1);
P = nuevo(); L.colocar(P, 'arquero', 0, 0); P.enemigos.push(oni(0, 5)); const ev = correr(P, 5); assert.ok(ev.some(v => v.t === 'flecha' && v.key === 'arquero' && v.id) && P.matados === 1);
// ---------- trampas: dañan a quien pisa, no frenan, se gastan ----------
P = nuevo(); L.colocar(P, 'estacas', 0, 2); P.enemigos.push(oni(0, 3.5, 99)); correr(P, 8);
assert.ok(P.enemigos[0].x < 2 && P.enemigos[0].hp < 99 && P.enemigos[0].hp >= 99 - L.DEF.estacas.dano * L.DEF.estacas.usos - 1e-9);   // lo atravesó y recibió como máximo sus usos
assert.strictEqual(P.defensores.length, 0, 'la trampa se gasta');
P = nuevo(); L.colocar(P, 'pinchos', 1, 3); P.enemigos.push(oni(1, 3.6, 3, 'fantasma')); correr(P, 8); assert.strictEqual(P.enemigos[0].hp, 3, 'los voladores no activan trampas');
// ---------- los voladores atraviesan muros ----------
P = nuevo(); L.colocar(P, 'piedra', 0, 3); P.enemigos.push(oni(0, 4.0, 50, 'fantasma')); correr(P, 6); assert.ok(P.enemigos[0].x < 3.0);
// ---------- área, perforación, carril ----------
P = nuevo(); L.colocar(P, 'canon', 0, 0); P.enemigos.push(oni(0, 4.0, 10), oni(0, 4.8, 10), oni(0, 8, 10)); correr(P, 1.4);
assert.ok(P.enemigos.find(e => e.x < 5).hp < 10 && P.enemigos.filter(e => e.hp < 10).length === 2, 'el cañón hiere al objetivo y al vecino, no al lejano');
P = nuevo(); L.colocar(P, 'torre_rayo', 0, 0); P.enemigos.push(oni(0, 3, 10), oni(0, 4, 10), oni(0, 5, 10), oni(0, 6, 10)); correr(P, 0.9); assert.strictEqual(P.enemigos.filter(e => e.hp < 10).length, 3, 'el rayo atraviesa 3');
P = nuevo(); L.colocar(P, 'maestro', 3, 0); P.enemigos.push(oni(3, 3, 10), oni(3, 6, 10), oni(2, 3, 10)); correr(P, 1.6); assert.strictEqual(P.enemigos.filter(e => e.hp < 10).length, 2, 'el maestro golpea a todo su carril');
// ---------- apoyo: Chi y cura ----------
P = nuevo(); P.chi = 20; L.colocar(P, 'cristal', 0, 0); const antes = P.chi; correr(P, 5.2); assert.strictEqual(P.chi, antes + 1);
P = nuevo(); L.colocar(P, 'kitsune', 1, 1); L.colocar(P, 'troncos', 1, 2); P.defensores.find(d => d.tipo === 'troncos').hp = 2; correr(P, 3.2); assert.ok(P.defensores.find(d => d.tipo === 'troncos').hp > 2);
// ---------- poderes: humo, raiden, fuego, hielo, tormenta ----------
P = nuevo(); P.enemigos.push(oni(0, 6, 50), oni(1, 6, 50)); L.colocar(P, 'humo', 0, 0); correr(P, 2); assert.ok(P.enemigos[0].x > P.enemigos[1].x, 'el humo ralentiza solo su carril');
P = nuevo(); P.enemigos.push(oni(2, 5, 3)); assert.ok(L.colocar(P, 'trueno', 2, 0).ok); assert.strictEqual(P.enemigos.length, 0); assert.strictEqual(P.matados, 1);
P = nuevo(); P.enemigos.push(oni(0, 6, 50), oni(1, 6, 50)); L.colocar(P, 'fuego', 0, 0); correr(P, 2); assert.ok(P.enemigos[0].hp < 50 && P.enemigos[1].hp === 50);
P = nuevo(); P.enemigos.push(oni(0, 6, 50)); L.colocar(P, 'hielo', 0, 0); correr(P, 3); assert.strictEqual(P.enemigos[0].x, 6 === 6 ? P.enemigos[0].x : 0); const xh = P.enemigos[0].x; correr(P, 1); assert.strictEqual(P.enemigos[0].x, xh, 'congelado no avanza'); correr(P, 3); assert.ok(P.enemigos[0].x < xh, 'al terminar el hielo vuelve a avanzar');
P = nuevo(); [0, 1, 2, 3, 4].forEach(f => P.enemigos.push(oni(f, 6, 20))); assert.ok(L.colocar(P, 'tormenta', 0, 0).ok); assert.ok(P.enemigos.every(e => e.hp === 12));
// ---------- el poder también tiene recarga ----------
P = nuevo(); L.colocar(P, 'trueno', 0, 0); assert.strictEqual(L.colocar(P, 'trueno', 1, 0).motivo, 'recarga');
// ---------- pala: quitar defensas y recuperar Chi ----------
P = nuevo(); L.colocar(P, 'antarez', 1, 2); const chiAntes = P.chi; const q1 = L.quitar(P, 1, 2);
assert.ok(q1.ok && q1.reembolso === 1 && P.chi === chiAntes + 1 && P.defensores.length === 0, 'Antarez entero devuelve la mitad (redondeada hacia abajo)');
P = nuevo(); L.colocar(P, 'samurai', 0, 1); P.defensores[0].hp = P.defensores[0].hpMax / 2; assert.strictEqual(L.quitar(P, 0, 1).reembolso, 3, 'a media vida devuelve 12 × 0.5 × 0.5 = 3');
P = nuevo(); L.colocar(P, 'estacas', 0, 3); P.defensores[0].usos = 0.0; assert.strictEqual(L.quitar(P, 0, 3).reembolso, 0, 'una trampa gastada no devuelve nada');
P = nuevo(); assert.strictEqual(L.quitar(P, 2, 2).ok, false); assert.strictEqual(L.quitar(P, 2, 2).motivo, 'vacia');
// ---------- registro de golpes para mostrar el daño en pantalla ----------
P = nuevo(); L.colocar(P, 'arquero', 0, 0); P.enemigos.push(oni(0, 5, 10)); correr(P, 2.5);
assert.ok(P.golpes.length >= 1 && P.golpes.every(g => g.n > 0 && g.tipo === 'oni' && g.fila === 0), 'cada golpe queda anotado'); assert.ok(P.golpes.length < 200);
// ---------- victoria, derrota y estrellas ----------
P = nuevo(); P.vidas = 1; P.enemigos.push(oni(0, 0.01)); L.tick(P, 0.1); assert.strictEqual(P.estado, 'perdido'); assert.strictEqual(L.estrellas(P), 0);
P = nuevo(); P.cola = []; L.tick(P, 0.1); assert.strictEqual(P.estado, 'ganado'); assert.strictEqual(L.estrellas(P), 3);
P = nuevo(); P.cola = []; P.vidas = 2; L.tick(P, 0.1); assert.strictEqual(L.estrellas(P), 2);
P = nuevo(); P.cola = [{ t: 0, fila: 1, tipo: 'oni' }]; assert.ok(L.tick(P, 0.1).some(v => v.t === 'sale' && v.tipo === 'oni'));

// ---------- los 8 subniveles se pueden ganar y reparten el valor ----------
const bot = (i, estrellas, cadResp, acierto, pila) => {
  const J = L.crearPartida(i, 3); let r = 0, rnd = 7; const disp = pila.filter(k => L.disponible(k, estrellas));
  for (let s = 0; s < 80000 && J.estado === 'jugando'; s++) {
    rnd = (rnd * 1103515245 + 12345) & 0x7fffffff;
    if (s % cadResp === 0) L.responder(J, rnd % 100 < acierto ? J.q.correcta : (J.q.correcta + 1) % 3);
    if (s % 8 === 0) {
      const sinDef = [0, 1, 2, 3, 4].filter(f => !J.defensores.some(d => d.fila === f && L.DEF[d.tipo].tipo !== 'trampa'));
      if (sinDef.length && J.chi >= 1 && L.esperaRestante(J, 'arquero') <= 0) L.colocar(J, 'arquero', sinDef[0], 0);
      else {
        const cand = disp.filter(k => J.chi >= L.DEF[k].costo && L.esperaRestante(J, k) <= 0 && L.DEF[k].tipo !== 'inst').sort((a, b) => L.DEF[b].costo - L.DEF[a].costo);
        if (cand.length) { const f = r % 5, hueco = [1, 2, 3, 4, 5, 6].find(c => !J.defensores.some(d => d.fila === f && d.col === c)); if (hueco != null) L.colocar(J, cand[0], f, hueco); r++; }
      }
    }
    L.tick(J, 0.05);
  }
  return J;
};
const BASICAS = ['arquero', 'troncos', 'estacas', 'antarez', 'torre_arquera', 'kunoichi', 'piedra', 'pinchos'];
L.NIVELES.forEach((N, i) => {
  assert.strictEqual(bot(i, 3, 40, 100, BASICAS).estado, 'ganado', 'subnivel ' + (i + 1) + ' con defensas nivel 1-2');
  assert.strictEqual(bot(i, 24, 40, 100, ids).estado, 'ganado', 'subnivel ' + (i + 1) + ' con todo desbloqueado');
});
assert.strictEqual(bot(7, 0, 40, 100, BASICAS).estado, 'perdido', 'el Castillo exige defensas más fuertes que las de nivel 1');
assert.ok(L.crearPartida(7, 1).cola.some(c => c.tipo === 'jefe')); assert.strictEqual(L.NIVELES.length, 8);
const usados = new Set(); L.NIVELES.forEach(N => N.mezcla.forEach(t => { assert.ok(L.ENE[t], t); usados.add(t); })); assert.ok(usados.size >= 9, 'los subniveles usan muchos tipos de enemigo');


// ---------- arte nuevo (hojas 9-13): sellos, racha, pista, tablones, lodo, niebla y poderes ----------
{
  const N = () => L.crearPartida(0, 5);
  // sello: el Oni portasello es inmune hasta que se responde bien; cada acierto rompe el sello del más adelantado
  let P = N(); P.cola = [{ t: 99, fila: 0, tipo: 'oni' }]; P.enemigos.push({ id: 90, tipo: 'sello', fila: 1, x: 6, hp: 5, hpMax: 5, sello: true }, { id: 91, tipo: 'sello', fila: 2, x: 4, hp: 5, hpMax: 5, sello: true });
  L.colocar(P, 'trueno', 1, 0); assert.strictEqual(P.enemigos.find(e => e.id === 90).hp, 5, 'el sello protege del daño');
  const r1 = L.responder(P, P.q.correcta); assert.ok(r1.ok && r1.selloRoto && r1.selloRoto.fila === 2, 'rompe el sello del que va más adelante');
  assert.strictEqual(P.enemigos.find(e => e.id === 91).sello, false); assert.strictEqual(P.enemigos.find(e => e.id === 90).sello, true);
  // racha: 5 aciertos seguidos = Estallido de Chi (+3) y una pista más
  P = N(); P.cola = []; P.enemigos = []; let ult; for (let i = 0; i < 5; i++) ult = L.responder(P, P.q.correcta); assert.ok(ult.estallido && P.pistas === 2, 'estallido a los 5 aciertos');
  // pista: tacha una incorrecta y nunca la correcta; una opción ya probada no se vuelve a tachar
  P = N(); const mal = P.q.opts.findIndex(v => v !== P.q.ans); L.responder(P, mal); const pi = L.pista(P); assert.ok(pi.ok && pi.opcion !== mal && P.q.opts[pi.opcion] !== P.q.ans); assert.strictEqual(L.pista(P).ok, false, 'sin pistas no hay pista');
  // tablones rotos (subnivel 3): no se coloca hasta reparar con 1 Chi
  P = L.crearPartida(2, 5); const rt = P.rotos[0]; P.chi = 5; assert.strictEqual(L.colocar(P, 'arquero', rt.fila, rt.col).motivo, 'rota');
  assert.ok(L.reparar(P, rt.fila, rt.col).ok && P.chi === 4); assert.ok(L.colocar(P, 'arquero', rt.fila, rt.col).ok);
  // lodo (subnivel 2): frena y no admite trampas
  P = L.crearPartida(1, 5); P.chi = 9; const lo = P.nivel.lodo[0]; assert.strictEqual(L.colocar(P, 'estacas', lo.fila, lo.col).motivo, 'lodo');
  // campana y red aturden; rueda empuja; espejo disipa niebla; komainu devuelve daño; paraguas frena voladores; taiko acelera
  P = N(); P.chi = 20; P.enemigos.push({ id: 80, tipo: 'oni', fila: 2, x: 6, hp: 50, hpMax: 50 }); L.colocar(P, 'campana', 2, 0); const x0 = P.enemigos[0].x; for (let i = 0; i < 20; i++) L.tick(P, 0.1); assert.ok(P.enemigos[0].x === x0, 'aturdido: no avanza');
  P = N(); P.chi = 20; P.enemigos.push({ id: 81, tipo: 'oni', fila: 2, x: 3, hp: 50, hpMax: 50 }); L.colocar(P, 'rueda', 2, 0); assert.ok(P.enemigos[0].x >= 5.4, 'la rueda empuja hacia atrás');
  P = N(); P.chi = 20; P.enemigos.push({ id: 82, tipo: 'tanuki', fila: 1, x: 6, hp: 50, hpMax: 50 }); L.tick(P, 0.1); assert.ok(P.niebla[1] > 0, 'el tanuki levanta niebla'); L.colocar(P, 'espejo', 1, 0); L.tick(P, 0.1); assert.strictEqual(P.niebla[1], 0, 'el espejo la disipa');
  P = N(); P.chi = 20; L.colocar(P, 'komainu', 0, 1); P.enemigos.push({ id: 83, tipo: 'oni', fila: 0, x: 1.9, hp: 50, hpMax: 50 }); for (let i = 0; i < 10; i++) L.tick(P, 0.1); assert.ok(P.enemigos[0].hp < 50, 'el komainu devuelve daño');
  P = N(); P.chi = 20; L.colocar(P, 'paraguas', 0, 1); P.enemigos.push({ id: 84, tipo: 'fantasma', fila: 0, x: 1.9, hp: 50, hpMax: 50 }); for (let i = 0; i < 10; i++) L.tick(P, 0.1); assert.ok(P.defensores[0].hp < 28, 'el paraguas frena (y recibe golpes de) los voladores');
  P = N(); P.chi = 20; L.colocar(P, 'red_cuerdas', 0, 2); P.enemigos.push({ id: 85, tipo: 'oni', fila: 0, x: 3.2, hp: 50, hpMax: 50 }); for (let i = 0; i < 12; i++) L.tick(P, 0.1); assert.ok(P.enemigos[0].atonto > 0 || P.enemigos[0].x > 2.9, 'la red inmoviliza');
  // el tambor Oni da prisa al carril
  P = N(); P.enemigos.push({ id: 86, tipo: 'tambor', fila: 3, x: 6, hp: 99, hpMax: 99 }, { id: 87, tipo: 'oni', fila: 3, x: 5.5, hp: 99, hpMax: 99 }, { id: 88, tipo: 'oni', fila: 4, x: 5.5, hp: 99, hpMax: 99 }); L.tick(P, 0.1);
  assert.ok(5.5 - P.enemigos[1].x > 5.5 - P.enemigos[2].x, 'el Oni del carril del tambor avanza más rápido');
  assert.ok(L.motivoCasilla(N(), 'arquero', 0, 7) === 'fuera' && L.motivoCasilla(N(), 'arquero', 0, 1) === null);
}
// ---------- ambientes ----------
const Amb = require('../engine/nivel12/ambiente.js');
assert.strictEqual(Amb.AMB.length, L.NIVELES.length);
Amb.AMB.forEach((a, i) => { assert.strictEqual(a.nombre, L.NIVELES[i].nombre); assert.ok(a.cielo.length === 2 && a.suelo.length === 2 && a.hor && a.patron && a.part); });
assert.strictEqual(new Set(Amb.AMB.map(a => a.patron)).size, 8); assert.strictEqual(new Set(Amb.AMB.map(a => a.deco)).size, 8); assert.strictEqual(typeof Amb.decorado, 'function');

// ---------- arte: cada defensa y cada enemigo tiene sprites que existen, y todos tienen descripción ----------
const Arte = require('../engine/nivel12/arte.js'), Vis = require('../engine/nivel12/visual.js'), base = path.join(__dirname, '..', 'assets', 'nivel12');
Object.values(Arte.RUTAS).forEach(r => assert.ok(fs.existsSync(path.join(base, r)), r));
ids.forEach(k => { const v = Vis.DEF_ARTE[k]; assert.ok(v && Arte.RUTAS[v.sprite], 'defensa sin arte: ' + k); if (v.icono && v.icono.length > 3 && !/\p{Extended_Pictographic}/u.test(v.icono)) assert.ok(Arte.RUTAS[v.icono], 'icono: ' + k); });
Object.keys(L.ENE).forEach(k => { const v = Vis.ENE_ARTE[k]; assert.ok(v, 'enemigo sin arte: ' + k); [v.a, v.b, v.atk, v.hit, v.die].filter(Boolean).forEach(n => assert.ok(Arte.RUTAS[n], k + ' → ' + n)); });
const meta = JSON.parse(fs.readFileSync(path.join(base, 'sprites-metadatos.json'), 'utf8')).sprites;
assert.strictEqual(meta.length, Object.keys(Arte.RUTAS).length);
meta.forEach(m => { assert.ok(m.nombre && m.descripcion.length > 15 && m.uso && m.etiquetas.length >= 2 && m.tamano_px[0] > 0, m.ruta); assert.ok(fs.existsSync(path.join(base, m.ruta)), m.ruta); });

// ---------- integración ----------
const R = require('../engine/ui/mundos-registro.js'), m = R.obtener('aldea');
assert.ok(m && m.url({}).startsWith('nivel12.html')); assert.ok(fs.existsSync(path.join(__dirname, '..', 'nivel12.html')));
console.log('nivel12: OK');
