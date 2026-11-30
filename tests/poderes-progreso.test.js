// Progreso de los poderes ninja del Nivel 1: umbrales de pergaminos acumulados, sellos, 3 mejoras por poder, prueba de maestría,
// guardado en el perfil y el Dojo. La física real se prueba en tests/navegador/habilidades.mjs.
// Ejecutar:  node tests/poderes-progreso.test.js
const assert = require('assert');
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('  ✓ ' + name); };

// ---- entorno mínimo (sin navegador): perfiles falsos y el "core" del motor ----
const perfiles = { luis: { id: 'luis' }, ana: { id: 'ana' } }; const almacen = {};
global.window = global; global.localStorage = { getItem: k => (k in almacen ? almacen[k] : null), setItem: (k, v) => { almacen[k] = String(v); } };
global.Perfiles = { obtener: id => JSON.parse(JSON.stringify(perfiles[id] || null)), actualizar: (id, fn) => { fn(perfiles[id]); return perfiles[id]; } };
const textos = []; const keys = {}; let estado = null;
global.document = { getElementById: () => null };
global.N1core = { S: () => estado, keys, texto: (x, y, t) => textos.push(t), chispas() { } };
const H = require('../engine/nivel1/habilidades.js');
const nuevaPartida = (perfil, extra) => { estado = Object.assign({ perfil: perfil || null, pergaminos: 0, h: { x: 0, y: 0 }, eligiendo: false, movil: false, N: { elem: [], est: [], gaps: [], meta: { x: 5000 } } }, extra); H.iniciar(estado, {}); return estado; };

console.log('Poderes · datos del diseño');
ok('umbrales crecientes y mucho más altos que antes (el primero ya no son 8 pergaminos)', () => {
  assert.deepStrictEqual(H.UMBRALES, [45, 110, 200, 320, 460, 620]);
  for (let i = 1; i < 6; i++) assert(H.UMBRALES[i] > H.UMBRALES[i - 1]);
  assert(H.UMBRALES[0] > 8 * 5);
});
ok('cada poder tiene exactamente 3 mejoras con texto y efecto, y una prueba de maestría', () => {
  H.DEFS.forEach(d => {
    assert.strictEqual(H.MEJORAS[d.id].length, 3, d.id);
    H.MEJORAS[d.id].forEach(m => { assert(m.txt && Object.keys(m.mod).length, d.id); Object.keys(m.mod).forEach(k => assert(k in H.P0, d.id + ' usa un parámetro que no existe: ' + k)); });
    assert(H.MAESTRIA[d.id].meta > 0 && H.MAESTRIA[d.id].txt, d.id);
  });
  assert.deepStrictEqual(H.COSTO_MEJORA, [1, 2, 3]);
});
ok('los efectos son pequeños: ningún valor cambia más de un 40 % respecto al base (salvo contadores e interruptores)', () => {
  H.DEFS.forEach(d => H.MEJORAS[d.id].forEach(m => Object.entries(m.mod).forEach(([k, v]) => {
    const b = H.P0[k]; if (!b) return;   // los que valen 0 de base son interruptores (imán, invulnerabilidad)
    assert(Math.abs(v - b) / Math.abs(b) <= .4 || k === 'paredVy' || k === 'dashAire', d.id + ' ' + k + ': ' + b + ' → ' + v);
  })));
});
ok('total de sellos para subir todo al máximo = 36 (6 poderes × 1+2+3)', () => assert.strictEqual(H.DEFS.length * H.COSTO_MEJORA.reduce((a, b) => a + b, 0), 36));

console.log('Poderes · mejoras y maestría');
ok('aplicarNiveles suma las mejoras en orden y vuelve a la base al quitarlas', () => {
  H.aplicarNiveles({ dash: 1, doble: 3, pared: 3 });
  assert.strictEqual(H.P.dashV, 1173); assert.strictEqual(H.P.dashCd, H.P0.dashCd); assert.strictEqual(H.P.saltoDoble, -955); assert.strictEqual(H.P.saltosExtra, 1);
  assert.strictEqual(H.P.paredSaltoVy, -930); assert.strictEqual(H.P.paredVy, 0);
  H.aplicarNiveles({}); assert.deepStrictEqual(Object.assign({}, H.P), H.P0);
});
ok('no se puede mejorar un poder que no se tiene, ni sin sellos', () => {
  const pr = H.progresoNuevo(); pr.sellos = 5;
  assert.strictEqual(H.puedeMejorar(pr, 'dash', 0).ok, false);
  pr.tiene.dash = true; pr.orden.push('dash'); pr.sellos = 0;
  const r = H.puedeMejorar(pr, 'dash', 0); assert(!r.ok && /falta 1 sello/.test(r.motivo), r.motivo);
});
ok('las mejoras cuestan 1, 2 y 3 sellos; la 3.ª exige la prueba de maestría', () => {
  const pr = H.progresoNuevo(); pr.tiene.gancho = true; pr.orden.push('gancho'); pr.sellos = 10;
  let r = H.comprarMejora(pr, 'gancho', 0); assert(r.ok && r.costo === 1 && pr.sellos === 9 && pr.mejoras.gancho === 1);
  r = H.comprarMejora(pr, 'gancho', 0); assert(r.ok && r.costo === 2 && pr.sellos === 7 && pr.mejoras.gancho === 2);
  r = H.comprarMejora(pr, 'gancho', H.MAESTRIA.gancho.meta - 1); assert(!r.ok && /Prueba de maestría/.test(r.motivo) && pr.sellos === 7 && pr.mejoras.gancho === 2, 'sin maestría no se compra');
  r = H.comprarMejora(pr, 'gancho', H.MAESTRIA.gancho.meta); assert(r.ok && r.costo === 3 && pr.sellos === 4 && pr.mejoras.gancho === 3);
  r = H.comprarMejora(pr, 'gancho', 999); assert(!r.ok && /máximo/.test(r.motivo) && pr.sellos === 4, 'no pasa de 3');
});
ok('el icono cambia de hoja con el nivel: I, I, II, III', () => assert.deepStrictEqual([0, 1, 2, 3].map(H.tierIcono), ['i', 'i', 'ii', 'iii']));
ok('normalizarProg corrige datos dañados o inventados', () => {
  const p = H.normalizarProg({ orden: ['dash', 'dash', 'volar'], mejoras: { dash: 9, doble: 2 }, sellos: -4, pergTotal: '120', mae: { dash: 7.9 } });
  assert.deepStrictEqual(p.orden, ['dash']); assert.strictEqual(p.mejoras.dash, 3); assert(!p.mejoras.doble, 'sin el poder no hay mejora');
  assert.strictEqual(p.sellos, 0); assert.strictEqual(p.pergTotal, 120); assert.strictEqual(p.mae.dash, 7);
  assert.deepStrictEqual(H.normalizarProg(null), H.progresoNuevo()); assert.deepStrictEqual(H.normalizarProg('x'), H.progresoNuevo());
});

console.log('Poderes · en la partida y guardado en el perfil');
ok('una partida nueva empieza SIN poderes y no abre el panel hasta los 45 pergaminos acumulados', () => {
  const s = nuevaPartida(perfiles.luis); assert.strictEqual(s.hab.orden.length, 0);
  s.pergaminos = 44; assert(!H.tocaPoder(s.hab, s), 'con 44 no'); H.revisar(); assert(!s.eligiendo);
  s.pergaminos = 45; assert(H.tocaPoder(s.hab, s), 'con 45 sí');
});
ok('elegir un poder lo guarda en el perfil, y la partida siguiente ya lo trae', () => {
  const s = estado; assert(H._ganar('doble').id === 'doble'); assert(s.hab.tiene.doble); assert.strictEqual(H._ganar('doble'), null, 'no se gana dos veces');
  assert.deepStrictEqual(perfiles.luis.poderes.orden, ['doble']); assert.strictEqual(perfiles.luis.poderes.pergTotal, 45);
  const s2 = nuevaPartida(perfiles.luis); assert(s2.hab.tiene.doble && s2.hab.orden.length === 1, 'el poder se conserva'); assert.strictEqual(s2.hab.pergBase, 45);
});
ok('los pergaminos SE ACUMULAN: en la segunda partida el siguiente poder llega a los 110 en total', () => {
  const s = estado; s.pergaminos = 64; assert(!H.tocaPoder(s.hab, s), '45 + 64 = 109: todavía no');
  s.pergaminos = 65; assert(H.tocaPoder(s.hab, s), '45 + 65 = 110: sí'); H._ganar('dash');
  assert.deepStrictEqual(perfiles.luis.poderes.orden, ['doble', 'dash']);
});
ok('guardar varias veces no cuenta dos veces los pergaminos', () => {
  const s = estado; s.pergaminos = 100; H.guardar(); H.guardar(); H.guardar(); assert.strictEqual(perfiles.luis.poderes.pergTotal, 145);
  const s2 = nuevaPartida(perfiles.luis); assert.strictEqual(s2.hab.pergBase, 145);
});
ok('cada perfil lleva su propio progreso', () => {
  const s = nuevaPartida(perfiles.ana); assert.strictEqual(s.hab.orden.length, 0); assert.strictEqual(s.hab.pergBase, 0);
});
ok('los sellos se ganan y se guardan al instante; cada 4 preguntas a la primera dan 1', () => {
  const s = nuevaPartida(perfiles.luis); H.sello(2, 'JEFE'); H.sello(1, 'SECRETO'); assert.strictEqual(perfiles.luis.poderes.sellos, 3); assert.strictEqual(s.hab.sellosRun, 3);
  [1, 2, 3].forEach(k => H.aPrimera(k)); assert.strictEqual(perfiles.luis.poderes.sellos, 3, 'con 3 todavía no');
  H.aPrimera(4); assert.strictEqual(perfiles.luis.poderes.sellos, 4); H.aPrimera(8); assert.strictEqual(perfiles.luis.poderes.sellos, 5);
  assert.deepStrictEqual(H.resumen(), { sellosRun: 5, sellos: 5, pergTotal: 145 });
  assert(textos.some(t => /\+2 🔱/.test(t)), 'avisa en pantalla');
});
ok('el Dojo compra una mejora, descuenta sellos, aplica el efecto y se conserva en la siguiente partida', () => {
  const s = estado; assert(s.hab.tiene.doble); const antes = H.P.saltoDoble; assert.strictEqual(antes, H.P0.saltoDoble);
  const pr = H.progreso(); const r = H.comprarMejora(pr, 'doble', 0); assert(r.ok); H.aplicarNiveles(pr.mejoras); H.guardar();
  assert.strictEqual(H.P.saltoDoble, -895); assert.strictEqual(perfiles.luis.poderes.mejoras.doble, 1); assert.strictEqual(perfiles.luis.poderes.sellos, 4);
  nuevaPartida(perfiles.luis); assert.strictEqual(H.P.saltoDoble, -895, 'la mejora vuelve a estar aplicada');
  nuevaPartida(perfiles.ana); assert.strictEqual(H.P.saltoDoble, H.P0.saltoDoble, 'otro perfil no la tiene');
});
ok('la práctica de cada poder se acumula entre partidas (para la prueba de maestría)', () => {
  let s = nuevaPartida(perfiles.luis); s.hab.doble.usos = 12; H.guardar(); assert.strictEqual(perfiles.luis.poderes.mae.doble, 12);
  s = nuevaPartida(perfiles.luis); s.hab.doble.usos = 5; H.guardar(); assert.strictEqual(perfiles.luis.poderes.mae.doble, 17, '12 de antes + 5 de ahora');
  H.guardar(); assert.strictEqual(perfiles.luis.poderes.mae.doble, 17, 'guardar otra vez no suma');
});
ok('sin perfil se guarda en el navegador (invitado)', () => {
  nuevaPartida(null); H._ganar('pared');
  assert.deepStrictEqual(JSON.parse(almacen.n1_poderes).orden, ['pared']);
  const s2 = nuevaPartida(null); assert(s2.hab.tiene.pared);
});
ok('tajo, doble salto y dash usan los nuevos parámetros (ancho del tajo, saltos extra, dashes en el aire)', () => {
  H.aplicarNiveles({ tajoAereo: 2 }); const h = { x: 500, y: 400, tajoAbajo: true }; assert.strictEqual(H.rectTajo(h, null).w, 250); H.aplicarNiveles({});
  assert.strictEqual(H.rectTajo(h, null).w, 180);
});
console.log('\n' + n + ' pruebas OK');
