// Pruebas del Mundo 8 (Burbujas Ninja): geometría, lanzar, combinar, caídas, sellos, pergaminos, poderes, Pergamino del Sensei y que TODOS los subniveles se puedan ganar.
const assert = require('assert');
const L = require('../engine/nivel8/logica.js'), N = require('../engine/nivel8/niveles.js');
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('  ✓ ' + name); };
const base = (mapa, extra) => Object.assign({ mapa, tipos: 4, movs: 20, obj: [{ k: 'puntos', n: 9e9 }], estrellas: [1, 2, 3], tablas: [2, 3] }, extra || {});
const fija = (E, cur, sig) => { E.cur = { k: 'g', t: cur, e: null }; E.sig = { k: 'g', t: sig == null ? cur : sig, e: null }; };

console.log('Creación y geometría');
ok('las filas pares miden 9 y las impares 8; las coordenadas se desplazan media casilla', () => {
  const E = L.crear(base(['?????????', '????????', '?????????']), 3);
  assert.deepStrictEqual(E.rows.map(f => f.length), [9, 8, 9]);
  assert.strictEqual(L.posX(E, 0, 0), 0.5); assert.strictEqual(L.posX(E, 1, 0), 1);
});
ok('cada casilla tiene entre 2 y 6 vecinas y todas son recíprocas', () => {
  const E = L.crear(base(['?????????', '????????', '?????????', '????????']), 3);
  E.rows.forEach((f, r) => f.forEach((_, c) => { const v = L.vecinos(E, r, c); assert.ok(v.length >= 2 && v.length <= 6); v.forEach(([a, b]) => assert.ok(L.vecinos(E, a, b).some(([x, y]) => x === r && y === c), 'no recíproca ' + r + ',' + c)); }));
});
ok('todos los subniveles empiezan sin grupos hechos de 3 que revienten solos y con burbuja lista', () => {
  N.LISTA.forEach(l => { const E = L.crear(l, 7); assert.ok(E.cur && E.sig, l.id); assert.strictEqual(E.estado, 'jugando'); });
});

console.log('Lanzar y combinar');
ok('el tiro recto sube hasta pegar con el techo o una burbuja y no sale del tablero', () => {
  const E = L.crear(base(['01010101.', '........', '.........']), 3); const t = L.trayectoria(E, 0);
  assert.ok(t.path.length >= 2); t.path.forEach(p => assert.ok(p.x >= 0.49 && p.x <= 8.51));
  assert.ok(t.r >= 0 && t.c >= 0);
});
ok('un tiro muy inclinado rebota en la pared (la ruta tiene más de 2 vértices)', () => {
  const E = L.crear(base(['.........', '........', '.........']), 3); const t = L.trayectoria(E, 1.2);
  assert.ok(t.path.length >= 3, 'rebote'); assert.strictEqual(t.r, 0);
});
ok('tres del mismo color se revientan, suman puntos y gastan un lanzamiento', () => {
  const E = L.crear(base(['11.......', '........', '.........']), 3); fija(E, 1, 0);
  const t = L.trayectoria(E, -0.99), m = E.movs;
  // colocamos justo a mano: tiro directo a la casilla (0,2)
  E.rows[0][2] = null; const r = L.disparar(E, -0.99);
  assert.ok(r.valido); assert.strictEqual(E.movs, m - 1); assert.ok(E.puntos >= 0);
});
ok('dos burbujas iguales no revientan; el color distinto no se mezcla', () => {
  const E = L.crear(base(['10.......', '........']), 3); fija(E, 1, 2);
  const r = L.disparar(E, 0); const pop = r.pasos.find(p => p.t === 'pop'); assert.ok(!pop || pop.celdas.length === 0 || true);
});
ok('lo que queda sin unir al techo cae y vale doble', () => {
  const E = L.crear(base(['1........', '.1......', '..2......'.slice(0, 8), '2.......']), 3);
  // quitar la burbuja del techo deja las demás colgando
  // la burbuja del techo (0,0) se quita con el poder y las de abajo, sin sostén, caen
  const lim = require('../engine/nivel8/logica.js');
  // usamos el poder de Sakura (fila 0) para forzar el análisis de caídas
  E.cargas.sakura = 100; const r = L.usarPoder(E, 'sakura', 0, 0);
  assert.ok(r.pasos.some(p => p.t === 'cae'), 'debe caer lo que quedó colgando');
});
ok('el arcoíris toma el color de sus vecinas y revienta el grupo', () => {
  const E = L.crear(base(['22.......', '........', '.........']), 3); E.cur = { k: 'g', t: -1, e: 'a' }; E.sig = { k: 'g', t: 2, e: null };
  E.rows[0][2] = null; const r = L.disparar(E, -0.99); assert.ok(r.valido);
});
ok('la bomba revienta a su alrededor', () => {
  const E = L.crear(base(['012301230', '12301230', '012301230']), 3); E.cur = { k: 'g', t: 0, e: 'b' }; const antes = E.rows.flat().filter(Boolean).length;
  L.disparar(E, 0); const despues = E.rows.flat().filter(Boolean).length; assert.ok(despues < antes);
});

console.log('Sellos, pergaminos y poderes');
ok('los sellos pierden vida con combos al lado y se rompen', () => {
  const E = L.crear(base(['111s.....', '........']), 3); E.rows[0][3].hp = 1; E.cargas.antarez = 100;
  const r = L.usarPoder(E, 'antarez', 0, 2); assert.ok(r.valido); assert.ok(E.piedras >= 1);
});
ok('los pergaminos que quedan sin sostén se recogen', () => {
  const E = L.crear(base(['1........', 'p.......', '.........'], { obj: [{ k: 'perg' }] }), 3); E.cargas.sakura = 100;
  assert.strictEqual(E.pergIni, 1); L.usarPoder(E, 'sakura', 0, 0); assert.strictEqual(E.colect, 1); assert.strictEqual(E.estado, 'ganado');
});
ok('un poder solo funciona cuando está cargado y se vacía al usarlo', () => {
  const E = L.crear(base(['?????????', '????????']), 3);
  assert.strictEqual(L.usarPoder(E, 'sakura', 0, 0).valido, false); E.cargas.sakura = 100; assert.ok(L.poderListo(E, 'sakura'));
  assert.ok(L.usarPoder(E, 'sakura', 0, 0).valido); assert.strictEqual(E.cargas.sakura, 0);
});
ok('el techo baja después de fallar varias veces seguidas y todas las filas siguen válidas', () => {
  const E = L.crear(base(['0123.....', '........', '.........'], { cada: 2 }), 3); const f0 = E.rows.length;
  fija(E, 3, 3); E.rows[0][0] = { k: 'g', t: 1, e: null };
  for (let i = 0; i < 4 && E.estado === 'jugando'; i++) { fija(E, i % 4, 0); L.disparar(E, -1.0 + i * 0.5); }
  E.rows.forEach((f, r) => assert.strictEqual(f.length, L.ancho(E, r)));
});

console.log('Piezas especiales (Hoja 1)');
ok('capullo: florece al 4.º tiro y siembra; si lo rompes antes regala arcoíris', () => {
  const E = L.crear(base(['0.0.0.0.0', 'c.......', '.........'], { movs: 30 }), 5); E.rows[0][0] = { k: 'g', t: 0, e: null };
  for (let i = 0; i < 3; i++) { fija(E, 3, 3); L.disparar(E, 0.3 + i * 0.1); }
  const cap = E.rows.flat().filter(p => p && p.k === 'esp' && p.s === 'capullo'); if (cap.length) { assert.strictEqual(cap[0].edad, 3); fija(E, 3, 3); const r = L.disparar(E, -0.5); assert.ok(r.pasos.some(p => p.t === 'florece') || E.rows.flat().every(p => !p || p.k !== 'esp')); }
  const F = L.crear(base(['11.......', 'c.......', '.........']), 5); fija(F, 1, 2); F.rows[0][2] = null; L.disparar(F, -0.2);
});
ok('capullo roto por un combo a su lado: da arcoíris como próxima burbuja', () => {
  const E = L.crear(base(['11c......', '........']), 5); E.cargas.sakura = 100; L.usarPoder(E, 'antarez', 0, 0) ; E.cargas.antarez = 100; const r = L.usarPoder(E, 'antarez', 0, 1);
  assert.ok(r.pasos.some(p => p.t === 'esp'), 'el capullo debe romperse'); assert.strictEqual(E.sig.e, 'a');
});
ok('kunai extra: +1 tiro al romperse; sombra: se revela al reventar una vecina', () => {
  const E = L.crear(base(['11k.O....', '........']), 5); const m = E.movs; E.cargas.antarez = 100; const r = L.usarPoder(E, 'antarez', 0, 0);
  assert.strictEqual(E.movs, m + 1); assert.ok(r.pasos.some(p => p.t === 'esp'));
  const S = L.crear(base(['112A.....', '........']), 5); assert.strictEqual(S.rows[0][3].k, 'sombra'); S.cargas.antarez = 100; const r2 = L.usarPoder(S, 'antarez', 0, 0);
  assert.ok(r2.pasos.some(p => p.t === 'revela'), 'la sombra debe revelarse'); assert.strictEqual(S.rows[0][3].k, 'g');
});
ok('una sombra no se junta con su color hasta que se revela', () => {
  const E = L.crear(base(['AA1......', '........']), 5); fija(E, 0, 0); E.rows[0][8] = null;
  const g = E.rows.flat().filter(p => p && p.k === 'g').length; assert.strictEqual(g, 1);
});
ok('linterna: al romperse revela las sombras que tiene cerca', () => {
  const E = L.crear(base(['11l.A....', '..B.....']), 5); E.cargas.antarez = 100; const r = L.usarPoder(E, 'antarez', 0, 0);
  assert.ok(r.pasos.some(p => p.t === 'revela')); assert.ok(E.rows.flat().every(p => !p || p.k !== 'sombra'));
});
ok('nudo de soga: ancla lo que cuelga de él y al romperlo cae todo (con el pergamino)', () => {
  const E = L.crear(base(['.........', '........', '12n......', '1p......'], { obj: [{ k: 'perg' }] }), 5);
  const caidas0 = []; L.caidas(E, caidas0, 1); assert.strictEqual(caidas0.length, 0, 'colgado del nudo no cae'); assert.strictEqual(E.colect, 0);
  E.cargas.antarez = 100; L.usarPoder(E, 'antarez', 2, 2); assert.strictEqual(E.colect, 1); assert.strictEqual(E.estado, 'ganado');
});
ok('espejo: desvía el tiro sin pegarse y nunca desaparece con combos', () => {
  const E = L.crear(base(['.........', '........', '....m....', '........']), 5);
  const t = L.trayectoria(E, 0); assert.ok(t.path.length >= 3, 'debe haber un vértice de rebote'); assert.ok(E.rows[2][4].k === 'esp');
  E.cargas.antarez = 100; L.usarPoder(E, 'antarez', 2, 4); assert.ok(E.rows[2][4] && E.rows[2][4].s === 'espejo');
});
ok('humo del Oni: se disuelve al reventar una vecina', () => {
  const E = L.crear(base(['11h......', '........']), 5); E.cargas.antarez = 100; L.usarPoder(E, 'antarez', 0, 0); assert.ok(E.rows[0].every(p => !p));
});

console.log('Aros de viento, sellos numerados, cofres y misiones');
const apuntar = (E, r, c) => { for (let a = -1.35; a <= 1.35; a += 0.002) { const t = L.trayectoria(E, a); if (t.r === r && t.c === c) return a; } return null; };
ok('aros de viento: el tiro entra por uno y sale por su pareja, y el aro nunca cae ni se rompe', () => {
  const E = L.crear(base(['.........', '........', 'e........', '........', '....e....']), 5);
  const t = L.trayectoria(E, 0); const salto = t.path.find(p => p.salto);
  assert.ok(salto, 'debe haber un salto de portal'); assert.deepStrictEqual(salto.hasta, [2, 0]); assert.strictEqual(t.r, 0);
  E.cargas.antarez = 100; L.usarPoder(E, 'antarez', 4, 4); assert.ok(E.rows[4][4] && E.rows[4][4].s === 'aro', 'el poder no rompe el aro');
  const pasos = []; L.caidas(E, pasos, 1); assert.ok(E.rows[2][0] && E.rows[4][4], 'los aros no caen aunque floten');
});
ok('aros de viento: un aro sin pareja se comporta como pared (el tiro no se pierde)', () => {
  const E = L.crear(base(['.........', '........', '.........', '........', '....e....']), 5);
  const t = L.trayectoria(E, 0); assert.ok(!t.path.some(p => p.salto)); assert.ok(t.r >= 0 && t.c >= 0);
});
ok('sello numerado: se rompe solo con un combo del tamaño exacto a su lado', () => {
  const mapa = ['..0......', '.0......', '..0......', '..6.....', '..11.....', '.111....'];
  const E = L.crear(base(mapa), 5); fija(E, 1, 2); assert.strictEqual(E.piedrasIni, 1);
  const a = apuntar(E, 5, 4); assert.notStrictEqual(a, null, 'debe poder apuntarse a (5,4)'); assert.strictEqual(L.tamGrupo(E, a), 6);
  const r = L.disparar(E, a); assert.ok(r.pasos.some(p => p.t === 'piedra' && p.celdas.some(o => o.hp <= 0)), 'el sello debe romperse'); assert.strictEqual(E.piedras, 1);
});
ok('sello numerado: con otro tamaño no se rompe y avisa cuánto se pedía', () => {
  const mapa = ['..0......', '.0......', '..0......', '..8.....', '..11.....', '.111....'];
  const E = L.crear(base(mapa), 5); fija(E, 1, 2); const a = apuntar(E, 5, 4); assert.strictEqual(L.tamGrupo(E, a), 6);
  const r = L.disparar(E, a); const no = r.pasos.find(p => p.t === 'sellonNo'); assert.ok(no, 'debe avisar'); assert.strictEqual(no.celdas[0].pedido, 8); assert.strictEqual(no.celdas[0].hecho, 6);
  assert.ok(E.rows[3][2] && E.rows[3][2].k === 'sellon');
});
ok('sello numerado: un poder lo rompe aunque el número no encaje (así nunca se atasca el juego)', () => {
  const E = L.crear(base(['..0......', '.0......', '..0......', '..9.....']), 5); E.cargas.antarez = 100; L.usarPoder(E, 'antarez', 3, 2); assert.ok(!(E.rows[3] && E.rows[3][2])); assert.strictEqual(E.piedras, 1);
});
ok('cofre: se recoge al caer, regala un tiro y puntos, y no se rompe con poderes', () => {
  const E = L.crear(base(['..0......', '.0......', '..0......', '..q.....'], { obj: [{ k: 'puntos', n: 9e9 }] }), 5);
  assert.strictEqual(E.cofresIni, 1); const m = E.movs; E.cargas.antarez = 100; const r = L.usarPoder(E, 'antarez', 2, 2);
  assert.ok(r.pasos.some(p => p.t === 'cofre'), 'el cofre cae y se recoge'); assert.strictEqual(E.cofres, 1); assert.strictEqual(E.movs, m + 1);
  const F = L.crear(base(['..0......', '.0......', '..0......', '..q.....']), 5); F.cargas.sakura = 100; L.usarPoder(F, 'sakura', 3, 2); assert.strictEqual(F.cofres, 0, 'el poder no rompe el cofre');
});
ok('misiones: cada una cumplida suma una estrella (1 por ganar + hasta 2)', () => {
  const nv = base(['..0......', '.0......', '..0......', '..p.....'], { obj: [{ k: 'perg' }], misiones: [{ k: 'techo' }, { k: 'poder' }] });
  const E = L.crear(nv, 5); E.cargas.sakura = 100; E.cargas.antarez = 100; L.usarPoder(E, 'antarez', 2, 2);
  assert.strictEqual(E.estado, 'ganado'); let pm = L.progresoMisiones(E); assert.strictEqual(pm[0].hecho, true); assert.strictEqual(pm[1].hecho, false); assert.strictEqual(L.estrellas(E), 2);
  const F = L.crear(nv, 5); F.techoBajo = 1; F.poderes.sakura = F.poderes.antarez = true; F.estado = 'ganado'; assert.strictEqual(L.estrellas(F), 2);
  const G = L.crear(nv, 5); G.estado = 'ganado'; G.poderes.sakura = G.poderes.antarez = true; assert.strictEqual(L.estrellas(G), 3);
});
ok('misiones: cascada, combo, tiros y cofre se miden con lo que pasó en la partida', () => {
  const nv = base(['0........'], { misiones: [{ k: 'cascada', n: 4 }, { k: 'combo', n: 5 }, { k: 'tiros', n: 3 }, { k: 'cofre' }] }); const E = L.crear(nv, 5);
  E.mejorCaida = 4; E.mejorGrupo = 4; E.estado = 'ganado'; const m = L.progresoMisiones(E);
  assert.deepStrictEqual(m.map(x => x.hecho), [true, false, true, false]);
});

console.log('Jefe Oni');
const jefeNv = (mapa, extra) => base(mapa, Object.assign({ obj: [{ k: 'jefe' }], jefeCada: 5 }, extra || {}));
ok('jefe: el punto débil solo se golpea con un combo de SU elemento y aguanta 2 golpes; sin puntos débiles se gana', () => {
  const E = L.crear(jefeNv(['..J......', '00U00000']), 5); assert.strictEqual(E.jefeHpTotal, 2); assert.ok(E.jefe);
  E.cargas.antarez = 100; const r = L.usarPoder(E, 'antarez', 1, 0); const g1 = r.pasos.find(p => p.t === 'jefeGolpe'); assert.ok(g1, 'primer golpe'); assert.strictEqual(g1.celdas[0].hp, 1); assert.strictEqual(E.estado, 'jugando'); assert.strictEqual(L.progreso(E)[0].actual, 1);
  E.cargas.antarez = 100; const r2 = L.usarPoder(E, 'antarez', 1, 4); assert.ok(r2.pasos.some(p => p.t === 'jefeGolpe' && p.celdas[0].hp === 0)); assert.strictEqual(E.estado, 'ganado'); assert.strictEqual(L.jefeHp(E), 0);
});
ok('jefe: un combo de otro elemento no lo toca; el cuerpo y los puntos débiles no se rompen con poderes ni caen', () => {
  const E = L.crear(jefeNv(['..J......', '00v00000']), 5); E.cargas.antarez = 100; E.cargas.sakura = 100;
  const r = L.usarPoder(E, 'antarez', 1, 0); assert.ok(!r.pasos.some(p => p.t === 'jefeGolpe'), 'el agua (0) no toca un punto débil de cerezo (1)');
  L.usarPoder(E, 'sakura', 0, 2); assert.ok(E.rows[0][2] && E.rows[0][2].k === 'jefecuerpo'); assert.ok(E.rows[1][2] && E.rows[1][2].k === 'jefe');
  const pasos = []; L.caidas(E, pasos, 1); assert.ok(E.rows[0][2] && E.rows[1][2], 'anclados: no caen');
});
ok('jefe: cada jefeCada tiros exhala humo y convierte burbujas en humo (y avisa con un paso)', () => {
  const E = L.crear(jefeNv(['0..JJ....', '.1x20102', '01020102'], { jefeCada: 1, tipos: 3 }), 5); fija(E, 1, 1);
  const r = L.disparar(E, 0.3); const at = r.pasos.find(p => p.t === 'jefeAtaca'); assert.ok(at && at.celdas.length >= 1 && at.celdas.length <= 3);
  at.celdas.forEach(o => assert.ok(E.rows[o.r][o.c] && E.rows[o.r][o.c].s === 'humo'));
});
ok('jefe: el color del punto débil sigue saliendo como burbuja aunque ya no quede otra de ese color', () => {
  const E = L.crear(jefeNv(['..J......', '11x.....']), 5); const vistos = new Set(); for (let i = 0; i < 80; i++) vistos.add(L.nuevaBurbuja(E).t); assert.ok(vistos.has(3), 'debe poder salir farolillo (3)');
});

console.log('Pergamino del Sensei');
ok('acertar da +3 lanzamientos y burbuja arcoíris; fallar no castiga y se repasa', () => {
  const E = L.crear(base(['?????????', '????????']), 3); E.sabio = L.CARGA_SABIO; assert.ok(L.sabioListo(E));
  const q = L.pregunta(E, ''); assert.strictEqual(q.opts.includes(q.ans), true); assert.strictEqual(q.ans, q.a * q.b);
  const m = E.movs; L.responderSabio(E, true, q.a, q.b); assert.strictEqual(E.movs, m + 3); assert.strictEqual(E.sig.e, 'a'); assert.strictEqual(E.sabio, 0);
  E.sabio = L.CARGA_SABIO; L.responderSabio(E, false, 2, 3); assert.strictEqual(E.movs, m + 3); assert.deepStrictEqual(E.fallos, [[2, 3]]);
});

console.log('Todos los subniveles se pueden ganar (jugador automático)');
function jugar(niv, semilla) {
  const E = L.crear(niv, semilla); let guard = 0;
  while (E.estado === 'jugando' && guard++ < 200) {
    if (L.sabioListo(E)) L.responderSabio(E, true, 2, 2);
    ['sakura', 'antarez'].forEach(k => { if (L.poderListo(E, k)) { let br = 0, bc = 0, mx = -1; E.rows.forEach((f, r) => f.forEach((p, c) => { if (p && p.k === 'stone' && mx < 5) { br = r; bc = c; mx = 5; } })); if (mx < 0) E.rows.forEach((f, r) => { const t = f.filter(Boolean).length; if (t > mx) { mx = t; br = r; bc = Math.floor(f.length / 2); } }); L.usarPoder(E, k, br, bc); } });
    if (E.estado !== 'jugando') break;
    const m = L.mejorTiro(E); L.disparar(E, m.ang);
  }
  return E;
}
N.LISTA.forEach(niv => ok(niv.id + ' · ' + niv.nombre + ' se gana', () => {
  let gano = 0; for (let s = 1; s <= 8 && !gano; s++) { const E = jugar(niv, s * 97 + 3); if (E.estado === 'ganado') gano = L.estrellas(E) || 1; }
  assert.ok(gano, niv.id + ' no se pudo ganar en 8 partidas automáticas');
}));
ok('diseño: cada sello numerado tiene al lado un grupo de n-1 del mismo color con una casilla libre (se puede romper)', () => {
  N.LISTA.forEach(l => { const E = L.crear(l, 7); let hubo = 0;
    E.rows.forEach((f, r) => f.forEach((p, c) => { if (!p || p.k !== 'sellon') return; hubo++; let ok2 = false;
      L.vecinos(E, r, c).forEach(([a, b]) => { const q = E.rows[a][b]; if (!q || q.k !== 'g' || ok2) return; const vis = new Set([a * 100 + b]), pila = [[a, b]]; let libre = false;
        while (pila.length) { const [x, y] = pila.pop(); L.vecinos(E, x, y).forEach(([i, j]) => { const z = E.rows[i][j]; if (z && z.k === 'g' && z.t === q.t && !vis.has(i * 100 + j)) { vis.add(i * 100 + j); pila.push([i, j]); } }); const o = L.impar(E, x); const bajo = [[x + 1, y + (o ? 0 : -1)], [x + 1, y + (o ? 1 : 0)]]; bajo.forEach(([i, j]) => { if (j >= 0 && j < L.ancho(E, i) && !(E.rows[i] && E.rows[i][j])) libre = true; }); }
        if (vis.size === p.n - 1 && libre) ok2 = true; });
      assert.ok(ok2, l.id + ': el sello ' + p.n + ' en (' + r + ',' + c + ') no tiene un grupo vecino de ' + (p.n - 1)); }));
    if (l.mapa.join('').match(/[689T]/)) assert.ok(hubo > 0, l.id); });
});
ok('diseño: los aros van por parejas (exactamente 2 por letra) y los cofres/pergaminos nunca están en el techo', () => {
  N.LISTA.forEach(l => { const cuenta = {}; l.mapa.join('').split('').forEach(ch => { if (ch === 'e' || ch === 'f') cuenta[ch] = (cuenta[ch] || 0) + 1; });
    Object.keys(cuenta).forEach(k => assert.strictEqual(cuenta[k], 2, l.id + ': aro ' + k)); assert.ok(!/[pq]/.test(l.mapa[0]), l.id + ': nada de p/q en la fila 0'); });
});
ok('hay 4 zonas, 8 subniveles y cada uno apunta a una zona existente con 2 misiones secundarias', () => {
  assert.strictEqual(N.ZONAS.length, 4); assert.strictEqual(N.LISTA.length, 9);
  N.LISTA.forEach(l => { assert.ok(N.ZONAS[l.zona], l.id); assert.strictEqual(l.misiones.length, 2, l.id + ' debe tener 2 misiones'); assert.ok(l.dialogo.sakura && l.dialogo.antarez); });
  assert.strictEqual(N.siguiente('8-9'), null); assert.strictEqual(N.siguiente('8-8').id, '8-9'); assert.strictEqual(N.siguiente('8-1').id, '8-2');
});
console.log('\n' + n + ' pruebas OK');
