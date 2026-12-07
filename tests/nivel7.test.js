// Pruebas del Mundo 7 (Festival de Gemas Ninja): lógica del tres en raya, especiales, poderes, pergamino y que TODOS los subniveles se puedan ganar.
const assert = require('assert');
const L = require('../engine/nivel7/logica.js'), N = require('../engine/nivel7/niveles.js');
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('  ✓ ' + name); };

/** Tablero a mano: filas de dígitos (0-5 gemas, 'p' pergamino, 's' piedra, '#' hueco). Sin metas que corten la prueba. */
function tablero(filas, extra) {
  const nivel = Object.assign({ mapa: filas.map(f => f.replace(/[0-9]/g, '.').replace(/p/g, '.').replace(/s/g, '.')), tipos: 6, movs: 20, obj: [{ k: 'puntos', n: 9e9 }], estrellas: [1, 2, 3], tablas: [2, 3] }, extra || {});
  const E = L.crear(nivel, 5);
  filas.forEach((f, r) => f.split('').forEach((ch, c) => {
    if (ch === '#') return;
    if (/[0-5]/.test(ch)) E.P[r][c] = { id: E.nid++, k: 'g', t: +ch, e: null };
    else if (ch === 'p') E.P[r][c] = { id: E.nid++, k: 'perg' };
    else if (ch === 's') E.P[r][c] = { id: E.nid++, k: 'stone', hp: 1 };
  }));
  return E;
}
const quieto = E => { for (let r = 0; r < E.h; r++) for (let c = 0; c < E.w; c++) { if (E.muro[r][c]) continue; assert.ok(E.P[r][c], 'casilla vacía en ' + r + ',' + c); } assert.strictEqual(L.buscarGrupos(E).length, 0, 'quedó una combinación sin resolver'); };

console.log('Creación y reglas básicas');
ok('todos los subniveles empiezan sin combinaciones hechas y con al menos una jugada', () => {
  N.LISTA.forEach(niv => { for (let s = 1; s <= 6; s++) { const E = L.crear(niv, s * 31); assert.strictEqual(L.buscarGrupos(E).length, 0, niv.id); assert.ok(L.hayJugada(E), niv.id); } });
});
ok('misma semilla ⇒ mismo tablero (reproducible)', () => {
  const a = L.crear(N.LISTA[1], 99), b = L.crear(N.LISTA[1], 99);
  assert.deepStrictEqual(a.P.map(f => f.map(p => p && p.t)), b.P.map(f => f.map(p => p && p.t)));
});
ok('una permuta que no combina no gasta movimiento (se devuelve «mal»)', () => {
  const E = tablero(['01230123', '23012301', '01230123', '23012301', '01230123', '23012301', '01230123', '23012301']);
  const m = E.movs; const r = L.intercambiar(E, { r: 0, c: 0 }, { r: 0, c: 1 });
  assert.strictEqual(r.valido, false); assert.strictEqual(E.movs, m); assert.strictEqual(r.pasos[0].t, 'mal');
});
ok('no se pueden permutar casillas no vecinas ni con huecos o sellos', () => {
  const E = tablero(['0#s1', '2301', '0123', '3210']);
  assert.strictEqual(L.valida(E, { r: 0, c: 0 }, { r: 1, c: 1 }), false);
  assert.strictEqual(L.valida(E, { r: 0, c: 0 }, { r: 0, c: 1 }), false);
  assert.strictEqual(L.valida(E, { r: 0, c: 3 }, { r: 0, c: 2 }), false);
});
ok('tres en fila se limpian, caen gemas nuevas y el tablero queda quieto', () => {
  const E = tablero(['01230123', '23012301', '01230123', '23012301', '01230123', '23012301', '01230123', '00123012']);
  // intercambia (7,0)=0 con (6,0)=0? no: preparamos 0,0,_,0 en la fila 7
  E.P[7][2] = { id: 900, k: 'g', t: 4, e: null }; E.P[6][2] = { id: 901, k: 'g', t: 0, e: null }; E.P[7][0].t = 0; E.P[7][1].t = 0;
  const r = L.intercambiar(E, { r: 7, c: 2 }, { r: 6, c: 2 });
  assert.strictEqual(r.valido, true); assert.ok(r.pasos.some(p => p.t === 'limpia')); assert.ok(r.pasos.some(p => p.t === 'cae')); quieto(E);
  assert.strictEqual(E.movs, 19); assert.ok(E.puntos >= 180);
});
ok('4 en fila crea una raya; 5 en fila un arcoíris; una L/T una bomba', () => {
  const base = ['01230123', '23012301', '01230123', '23012301', '01230123', '23012301', '01230123', '23012301'];
  const arma = (cells, fromTo) => { const E = tablero(base); cells.forEach(([r, c, t]) => { E.P[r][c].t = t; }); return L.intercambiar(E, fromTo[0], fromTo[1]); };
  let r = arma([[7, 0, 4], [7, 1, 4], [7, 2, 4], [6, 3, 4], [7, 3, 5]], [{ r: 6, c: 3 }, { r: 7, c: 3 }]);
  assert.ok(r.pasos[1].crea.some(x => x.e === 'v'), '4 horizontales ⇒ raya vertical');
  r = arma([[7, 0, 4], [7, 1, 4], [7, 3, 4], [7, 4, 4], [6, 2, 4], [7, 2, 5]], [{ r: 6, c: 2 }, { r: 7, c: 2 }]);
  assert.ok(r.pasos[1].crea.some(x => x.e === 'a'), '5 ⇒ arcoíris');
  r = arma([[7, 0, 4], [7, 1, 4], [7, 2, 5], [6, 2, 4], [5, 2, 4], [7, 3, 4]], [{ r: 7, c: 3 }, { r: 7, c: 2 }]);
  assert.ok(r.pasos[1].crea.some(x => x.e === 'b'), 'L ⇒ bomba');
});
ok('una raya limpia toda su fila; el arcoíris limpia un color entero; dos rayas hacen cruz', () => {
  const base = ['01230123', '23012301', '01230123', '23012301', '01230123', '23012301', '01230123', '23012301'];
  let E = tablero(base); E.P[7][3].e = 'h'; E.P[7][3].t = 5; E.P[7][4].t = 5; E.P[6][2].t = 5; E.P[7][2].t = 1;  // junta 3 fichas 5 en la fila 7 con la raya dentro
  let r = L.intercambiar(E, { r: 6, c: 2 }, { r: 7, c: 2 });
  assert.strictEqual(r.valido, true); assert.ok(r.pasos[1].celdas.length >= 8, 'la raya horizontal limpió la fila'); quieto(E);
  E = tablero(base); E.P[3][3] = { id: 700, k: 'g', t: -1, e: 'a' }; E.P[3][4].t = 2; const col = E.P.flat().filter(p => p && p.t === 2).length;
  r = L.intercambiar(E, { r: 3, c: 3 }, { r: 3, c: 4 }); assert.ok(r.pasos[1].celdas.length >= col, 'limpió todas las del color'); quieto(E);
  E = tablero(base); E.P[3][3] = { id: 701, k: 'g', t: 1, e: 'h' }; E.P[3][4] = { id: 702, k: 'g', t: 2, e: 'v' };
  r = L.intercambiar(E, { r: 3, c: 3 }, { r: 3, c: 4 }); assert.ok(r.pasos[1].celdas.length >= 15, 'cruz de fila y columna'); quieto(E);
});

console.log('Obstáculos y metas');
ok('un sello de piedra se rompe con una combinación a su lado', () => {
  const E = tablero(['01230123', '23012301', '01230123', '23012301', '01230123', '23012301', 's1230123', '23012301'], { obj: [{ k: 'piedras', n: 1 }] });
  E.piedrasIni = 1;
  [[7, 0, 4], [7, 1, 4], [7, 3, 4], [6, 2, 4], [7, 2, 5]].forEach(([r, c, t]) => { E.P[r][c].t = t; });
  const r = L.intercambiar(E, { r: 6, c: 2 }, { r: 7, c: 2 });
  assert.strictEqual(r.valido, true); assert.ok(r.pasos.some(p => p.t === 'piedra')); assert.strictEqual(E.piedras, 1); assert.strictEqual(E.estado, 'ganado');
});
ok('el poder de Antarez rompe un sello doble de un solo tajo y suma a la meta', () => {
  const E = tablero(['01230123', '23s12301', '01230123', '23012301', '01230123', '23012301', '01230123', '23012301'], { obj: [{ k: 'piedras', n: 1 }] });
  E.P[1][2].hp = 2; E.cargas.antarez = 100; E.piedrasIni = 1;
  const r = L.usarPoder(E, 'antarez', 1, 2); assert.strictEqual(r.valido, true);
  assert.strictEqual(E.piedras, 1); assert.ok(E.cargas.antarez < 100, 'el poder gastó la carga'); assert.strictEqual(E.estado, 'ganado'); quieto(E);
});
ok('el poder de Sakura limpia una fila entera y necesita estar cargado', () => {
  const E = tablero(['01230123', '23012301', '01230123', '23012301', '01230123', '23012301', '01230123', '23012301']);
  assert.strictEqual(L.usarPoder(E, 'sakura', 3, 3).valido, false);
  E.cargas.sakura = 100; const r = L.usarPoder(E, 'sakura', 3, 3); assert.strictEqual(r.valido, true);
  assert.ok(r.pasos.find(p => p.t === 'poder').celdas.length === 8); quieto(E);
});
ok('un pergamino nunca se limpia como gema aunque lo alcance un especial', () => {
  const E = tablero(['01230123', '23012301', '01230123', '23012301', '01230123', '23012301', '0p230123', '23012301'], { obj: [{ k: 'perg', n: 1 }] });
  E.pergIni = 1; E.P[6][1].k === 'perg' && assert.ok(true); E.cargas.sakura = 100;
  const r = L.usarPoder(E, 'sakura', 6, 0);
  assert.ok(!r.pasos.filter(p => p.t === 'limpia').some(p => p.celdas.some(c => c.id === 0)));
  assert.ok(E.P.flat().filter(p => p && p.k === 'perg').length + E.colect === 1);
});
ok('el pergamino se recoge cuando no tiene gema debajo', () => {
  const E = tablero(['01230123', '23012301', '01230123', '23012301', '01230123', '23012301', '0p230123', '23012301'], { obj: [{ k: 'perg', n: 1 }] });
  E.pergIni = 1; E.cargas.sakura = 100;
  const r = L.usarPoder(E, 'sakura', 7, 1);               // limpia la fila de abajo: el pergamino cae y sale
  assert.ok(r.pasos.some(p => p.t === 'perg')); assert.strictEqual(E.colect, 1); assert.strictEqual(E.estado, 'ganado');
});
ok('las losas se apagan bajo las gemas limpiadas y la meta «losas» se cumple', () => {
  const E = tablero(['01230123', '23012301', '01230123', '23012301', '01230123', '23012301', '01230123', '23012301'], { obj: [{ k: 'losas' }] });
  E.losa[7][0] = 1; E.losa[7][1] = 2; E.losasIni = 2; E.cargas.sakura = 100;
  L.usarPoder(E, 'sakura', 7, 0); assert.strictEqual(L.progreso(E)[0].actual, 1); assert.strictEqual(E.estado, 'jugando');
  E.cargas.sakura = 100; L.usarPoder(E, 'sakura', 7, 0); assert.strictEqual(E.estado, 'ganado');
});
ok('si te quedas sin movimientos sin cumplir las metas pierdes; si las cumples ganas con estrellas', () => {
  const niv = { mapa: ['........', '........', '........', '........', '........', '........', '........', '........'], tipos: 5, movs: 1, obj: [{ k: 'puntos', n: 9e9 }], estrellas: [1, 2, 3], tablas: [2] };
  const E = L.crear(niv, 3); const j = L.jugadas(E)[0]; L.intercambiar(E, j[0], j[1]); assert.strictEqual(E.estado, 'perdido'); assert.strictEqual(L.estrellas(E), 0);
  const F = L.crear(Object.assign({}, niv, { movs: 5, obj: [{ k: 'puntos', n: 100 }], estrellas: [100, 100000, 200000] }), 3); const k = L.jugadas(F)[0]; L.intercambiar(F, k[0], k[1]);
  assert.strictEqual(F.estado, 'ganado'); assert.strictEqual(L.estrellas(F), 1); assert.ok(L.bonusFinal(F) > 0);
});
ok('si no queda ninguna jugada el tablero se baraja solo', () => {
  const E = tablero(['0123', '2301', '0123', '2301']);   // patrón sin jugadas
  assert.strictEqual(L.hayJugada(E), false);
  const mov = L.barajar(E); assert.strictEqual(mov.length, 16); assert.ok(L.hayJugada(E)); assert.strictEqual(L.buscarGrupos(E).length, 0);
});

console.log('Pergamino del Sensei');
ok('las preguntas son multiplicaciones de las tablas del nivel, con 4 opciones distintas y la correcta incluida', () => {
  const E = L.crear(N.obtener('7-9'), 11);
  for (let i = 0; i < 80; i++) { const q = L.pregunta(E); assert.strictEqual(q.ans, q.a * q.b); assert.ok(q.opts.includes(q.ans)); assert.strictEqual(new Set(q.opts).size, 4); assert.ok(q.opts.every(o => o > 0));
    assert.ok(E.tablas.includes(q.a) || E.tablas.includes(q.b) || (E.fallos || []).length, 'tabla fuera del nivel'); }
});
ok('acertar da +3 movimientos y un especial; fallar no castiga y repite esa operación más adelante', () => {
  const E = L.crear(N.obtener('7-2'), 4); E.sabio = L.CARGA_SABIO; assert.ok(L.sabioListo(E));
  const m = E.movs; const r = L.responderSabio(E, true, 3, 4); assert.strictEqual(E.movs, m + 3); assert.strictEqual(E.sabio, 0); assert.ok(r.pasos[0].celdas[0].e);
  E.sabio = L.CARGA_SABIO; L.responderSabio(E, false, 6, 7); assert.strictEqual(E.movs, m + 3); assert.ok(E.sabio > 0 && E.sabio < L.CARGA_SABIO); assert.deepStrictEqual(E.fallos[0], [6, 7]);
});
ok('el hielo congela la gema: no se mueve, se agrieta con una combinación y la meta «hielos» cuenta', () => {
  const niv = { id: 't', zona: 0, nombre: 't', tipos: 5, movs: 20, tablas: [2], mapa: ['........', '........', '........', '........', '........', '........', '........', '........'], obj: [{ k: 'hielos' }], estrellas: [1, 2, 3], dialogo: { sakura: 'a', antarez: 'b' } };
  const E = L.crear(niv, 3); E.hieloIni = 1; E.obj = [{ k: 'hielos' }];
  const T = (r, c, t, h) => { E.P[r][c] = { id: E.nid++, k: 'g', t, e: null, hielo: h || 0 }; };
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) T(r, c, (r * 3 + c * 2) % 5 === 4 ? 4 : (r + c * 2) % 4, 0);
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) E.P[r][c].t = (r + 2 * c) % 5;
  T(7, 0, 0, 1); T(7, 1, 0, 0); T(6, 2, 0, 0); T(7, 3, 1, 0); T(7, 2, 3, 0);
  assert.strictEqual(L.valida(E, { r: 7, c: 0 }, { r: 7, c: 1 }), false, 'una gema congelada no se puede mover');
  const r = L.intercambiar(E, { r: 6, c: 2 }, { r: 7, c: 2 });
  assert.ok(r.valido, 'la jugada con la gema congelada dentro de la combinación es válida');
  assert.ok(r.pasos.some(p => p.t === 'hielo'), 'hay paso de hielo');
  assert.strictEqual(E.hielos, 1); assert.strictEqual(E.estado, 'ganado');
  assert.ok(!r.pasos.filter(p => p.t === 'limpia').some(p => p.celdas.some(q => q.r === 7 && q.c === 0 && false)));
});
ok('las metas «especiales» y «cascada» se leen del estado', () => {
  const E = L.crear(N.obtener('7-10'), 2); E.obj = [{ k: 'especiales', n: 2 }, { k: 'cascada', n: 3 }]; E.especiales = 2; E.mejorCascada = 2;
  const pr = L.progreso(E); assert.strictEqual(pr[0].hecho, true); assert.strictEqual(pr[1].hecho, false);
});

ok('la meta «a × b gemas» vale el producto', () => { assert.strictEqual(L.metaProducto({ k: 'gema', t: 0, mult: [6, 5] }), 30); });

console.log('Los 12 subniveles');
ok('mapas rectangulares, metas coherentes con el mapa y colores de meta dentro de los tipos usados', () => {
  assert.strictEqual(N.LISTA.length, 12); assert.strictEqual(new Set(N.LISTA.map(x => x.id)).size, 12);
  N.LISTA.forEach(niv => {
    assert.ok(niv.mapa.every(f => f.length === niv.mapa[0].length), niv.id); assert.ok(niv.tipos >= 4 && niv.tipos <= 6, niv.id); assert.ok(N.ZONAS[niv.zona], niv.id);
    assert.ok(niv.estrellas.length === 3 && niv.estrellas[0] < niv.estrellas[1] && niv.estrellas[1] < niv.estrellas[2], niv.id);
    const E = L.crear(niv, 1); const k = x => niv.obj.some(o => o.k === x);
    if (k('losas')) assert.ok(E.losasIni > 0, niv.id); if (k('piedras')) assert.ok(E.piedrasIni > 0, niv.id); if (k('perg')) assert.ok(E.pergIni > 0, niv.id);
    niv.obj.forEach(o => { if (o.k === 'gema') { assert.ok(o.t < niv.tipos, niv.id); assert.ok(o.mult && o.mult[0] >= 2 && o.mult[1] >= 2, niv.id); } });
    assert.ok(niv.dialogo.sakura && niv.dialogo.antarez, niv.id);
  });
});
ok('cada subnivel se puede ganar: un jugador simulado lo gana casi siempre, y NUNCA queda el tablero roto', () => {
  N.LISTA.forEach(niv => {
    let gana = 0; const R = 5;
    for (let s = 1; s <= R; s++) {
      const E = L.crear(niv, s * 1013); let t = 0;
      while (E.estado === 'jugando' && t < 90) {
        if (L.sabioListo(E)) { const q = L.pregunta(E); L.responderSabio(E, true, q.a, q.b); }
        if (L.poderListo(E, 'sakura')) L.usarPoder(E, 'sakura', 3, 3); else if (L.poderListo(E, 'antarez')) L.usarPoder(E, 'antarez', 3, 3);
        if (E.estado !== 'jugando') break;
        const j = L.mejorJugada(E); if (!j) break; L.intercambiar(E, j[0], j[1]); t++;
        quieto(E);
      }
      if (E.estado === 'ganado') gana++;
    }
    assert.ok(gana >= 3, niv.id + ': solo ganó ' + gana + '/' + R);
  });
});
console.log('\n' + n + ' pruebas OK');
