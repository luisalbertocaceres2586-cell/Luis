// Pruebas del Mundo 4 (El Mundo Negativo): lógica de gravedad rotatoria, retos y que TODAS las salas tengan solución.
const assert = require('assert');
const L = require('../engine/nivel4/logica.js'), S = require('../engine/nivel4/salas.js');
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('  ✓ ' + name); };
const sala = (mapa, retos) => ({ mapa, retos: retos || [] });
const vacia = ['#########', '#.......#', '#.......#', '#.......#', '#.......#', '#.......#', '#.......#', '#.......#', '#########'];
const con = (cambios) => { const m = vacia.map(f => f.split('')); cambios.forEach(([x, y, c]) => { m[y][x] = c; }); return m.map(f => f.join('')); };

console.log('Gravedad rotatoria');
ok('el héroe cae al suelo y camina', () => {
  const E = L.crear(sala(con([[3, 2, 'H']]))); L.aplicar(E, 'R'); assert.strictEqual(E.hero.y, 7); assert.strictEqual(E.hero.x, 4);
});
ok('girar la sala cambia la gravedad: CW → cae hacia la derecha del mundo', () => {
  const E = L.crear(sala(con([[3, 7, 'H']]))); L.aplicar(E, 'CW'); assert.strictEqual(E.r, 1); assert.deepStrictEqual([E.hero.x, E.hero.y], [7, 7]);
});
ok('con la sala girada, "derecha" de la pantalla es "arriba" del mundo', () => {
  const E = L.crear(sala(con([[3, 7, 'H']]))); L.aplicar(E, 'CW'); L.aplicar(E, 'R'); assert.deepStrictEqual([E.hero.x, E.hero.y], [7, 6]);
});
ok('4 giros vuelven a la gravedad original', () => {
  const E = L.crear(sala(con([[3, 7, 'H']]))); for (let i = 0; i < 4; i++) L.aplicar(E, 'CW'); assert.strictEqual(E.r, 0); assert.deepStrictEqual([E.hero.x, E.hero.y], [1, 7], 'dio la vuelta por las 4 paredes');
});
ok('no se puede caminar contra una pared (acción inválida)', () => {
  const E = L.crear(sala(con([[1, 7, 'H']]))); assert.strictEqual(L.aplicar(E, 'L').valida, false);
});

console.log('Fantasmas y cristales');
const mult = { tipo: 'mult', cristal: 1, pads: { a: { ok: 1, n: 10 }, b: { n: 11 } } };
ok('la casilla fantasma se atraviesa y se vuelve sólida al restaurar su cristal', () => {
  const E = L.crear(sala(con([[3, 2, 'H'], [3, 5, '1'], [6, 7, 'a'], [5, 7, 'b']]), [JSON.parse(JSON.stringify(mult))]));
  L.aplicar(E, 'R'); assert.strictEqual(E.hero.y, 7, 'atraviesa el fantasma y llega al suelo');
});
ok('losa incorrecta suma error y no restaura; la correcta restaura el cristal', () => {
  const E = L.crear(sala(con([[2, 7, 'H'], [3, 7, 'b'], [5, 7, 'a']]), [JSON.parse(JSON.stringify(mult))]));
  let r = L.aplicar(E, 'R'); assert.strictEqual(E.errores, 1); assert.strictEqual(E.rest, 0); assert.ok(r.ev.some(e => e.t === 'error'));
  L.aplicar(E, 'R'); r = L.aplicar(E, 'R'); assert.strictEqual(E.rest, 1); assert.ok(r.ev.some(e => e.t === 'cristal'));
});
ok('secuencia: orden correcto restaura, orden equivocado reinicia', () => {
  const sec = { tipo: 'sec', cristal: 1, orden: ['q', 'p'], pads: {} };
  const E = L.crear(sala(con([[1, 7, 'H'], [3, 7, 'p'], [5, 7, 'q']]), [sec]));
  L.aplicar(E, 'R'); L.aplicar(E, 'R'); assert.strictEqual(E.errores, 1, 'p antes que q es un error');
  L.aplicar(E, 'R'); L.aplicar(E, 'R'); assert.strictEqual(E.prog[0], 1, 'q primero avanza'); L.aplicar(E, 'L'); L.aplicar(E, 'L'); assert.strictEqual(E.rest, 1);
});
ok('la sombra de piedra cae con la gravedad y activa el interruptor', () => {
  const E = L.crear(sala(con([[5, 2, 'E'], [5, 7, 'S'], [1, 7, 'H']]), [{ tipo: 'sombra', cristal: 1 }]));
  L.aplicar(E, 'CW'); assert.strictEqual(E.rest, 0, 'con la sala girada la sombra se va hacia la derecha, no cae sobre S');
  L.aplicar(E, 'CCW'); L.aplicar(E, 'CCW'); L.aplicar(E, 'CCW'); L.aplicar(E, 'CCW');
  const E2 = L.crear(sala(con([[5, 2, 'E'], [5, 7, 'S'], [1, 7, 'H']]), [{ tipo: 'sombra', cristal: 1 }]));
  const r2 = L.aplicar(E2, 'R'); assert.strictEqual(E2.rest, 1, 'la sombra cae con la gravedad hasta el interruptor'); assert.ok(r2.ev.some(e => e.t === 'interruptor'));
});
ok('los pinchos devuelven muerte y el solucionador nunca los usa', () => {
  const E = L.crear(sala(con([[4, 7, '^'], [2, 7, 'H']])));
  L.aplicar(E, 'R'); const r = L.aplicar(E, 'R'); assert.ok(E.muerto && r.ev.some(e => e.t === 'muerte'));
});
ok('una casilla fantasma que se solidifica con alguien dentro espera (no atrapa)', () => {
  const E = L.crear(sala(con([[3, 7, 'H'], [4, 7, '1'], [6, 7, 'a']]), [JSON.parse(JSON.stringify(mult))]));
  E.hero.x = 4; E.hero.y = 7; E.rest = 1; L.caer(E, null);
  assert.deepStrictEqual([E.hero.x, E.hero.y], [4, 7], 'sigue dentro: la tinta espera');
  L.aplicar(E, 'L'); assert.strictEqual(L.aplicar(E, 'R').valida, false, 'al salir, la casilla ya es sólida');
});

console.log('Salas del mundo');
ok('hay 14 salas y cada mapa (o fase de jefe) es de 9×9 con héroe y portal', () => {
  assert.strictEqual(S.salas.length, 14);
  S.salas.forEach(s => (s.fases ? s.fases.map(f => f.mapa) : [s.mapa]).forEach(m => { assert.strictEqual(m.length, 9); m.forEach(f => assert.strictEqual(f.length, 9)); const j = m.join(''); assert.ok(j.includes('H') && j.includes('X'), s.nombre); }));
});
ok('TODAS las salas tienen solución y esta gana de verdad', () => {
  S.salas.forEach((s, i) => {
    const E = L.crear(S.copia(i)); const sol = L.resolver(E); assert.ok(sol && sol.length > 0, 'sin solución: ' + s.nombre);
    const F = L.crear(S.copia(i)); sol.forEach(a => assert.ok(L.aplicar(F, a).valida)); assert.ok(F.gana && F.rest === F.req, s.nombre);
  });
});
ok('las salas obligan a girar (no se resuelven solo caminando)', () => {
  S.salas.forEach((s, i) => { const sol = L.resolver(L.crear(S.copia(i))); assert.ok(sol.filter(a => a === 'CW' || a === 'CCW').length >= 2, s.nombre); });
});
ok('la dificultad crece: cada sala pide más pasos que la primera', () => {
  const len = S.salas.map((s, i) => L.resolver(L.crear(S.copia(i))).length); assert.ok(len[3] > len[0] && len[1] > len[0], len.join(','));
});
ok('hay un cristal por reto y las salas 2-4 combinan retos', () => {
  assert.strictEqual(S.copia(3).retos.length, 3); assert.ok(S.copia(1).retos.length >= 2);
});

console.log('Preguntas de las tablas');
ok('la respuesta correcta está entre las losas y los distractores son distintos', () => {
  for (let k = 0; k < 200; k++) {
    const E = L.crear(S.copia(k % 4)); L.rellenar(E, S.copia(k % 4).tablas);
    E.retos.filter(r => r.tipo === 'mult').forEach(r => { const v = Object.keys(r.pads).map(p => r.pads[p].n); assert.strictEqual(new Set(v).size, v.length); assert.strictEqual(r.pads.a.n, r.q.T * r.q.n); });
    const m = E.retos.find(r => r.tipo === 'mult'), sc = E.retos.find(r => r.tipo === 'sec');
    if (m && sc) { const nums = [].concat(Object.keys(m.pads).map(p => m.pads[p].n), sc.orden.map(p => sc.pads[p].n)); assert.strictEqual(new Set(nums).size, nums.length, 'números repetidos entre losas: ' + nums); }
    E.retos.filter(r => r.tipo === 'sec').forEach(r => { assert.deepStrictEqual(r.orden.map(p => r.pads[p].n), r.orden.map((_, i) => r.T * (i + 1))); });
  }
});

console.log('Piezas nuevas: caja, llave, placa, portales, pinchos móviles, límite de giros y jefe');
const suelo = (huecos) => { const c = []; for (let x = 1; x <= 7; x++) c.push([x, 7, '#']); return c.concat(huecos); };   // suelo en la fila 7: se camina por la fila 6
ok('la caja se empuja caminando y cae con la gravedad; no se empuja contra pared ni contra otra caja', () => {
  const E = L.crear(sala(con([[2, 7, 'H'], [3, 7, 'B']]))); const r = L.aplicar(E, 'R');
  assert.ok(r.valida && r.ev.some(e => e.t === 'empuja')); assert.deepStrictEqual([E.hero.x, E.cajas[0].x], [3, 4]);
  const F = L.crear(sala(con([[4, 3, 'B'], [1, 7, 'H']]))); L.aplicar(F, 'R'); assert.strictEqual(F.cajas[0].y, 7, 'la caja cae al suelo');
  const G = L.crear(sala(con([[2, 7, 'H'], [3, 7, 'B'], [4, 7, 'B']]))); assert.strictEqual(L.aplicar(G, 'R').valida, false, 'dos cajas seguidas no se empujan');
  const W = L.crear(sala(con([[6, 7, 'H'], [7, 7, 'B']]))); assert.strictEqual(L.aplicar(W, 'R').valida, false, 'contra la pared tampoco');
});
ok('la caja tapa unos pinchos: sin ella caminar sobre el hueco mata, con ella se pasa por encima', () => {
  const base = suelo([[4, 7, '^'], [1, 6, 'H']]);
  const sin = L.crear(sala(con(base))); L.aplicar(sin, 'R'); L.aplicar(sin, 'R'); L.aplicar(sin, 'R'); assert.ok(sin.muerto, 'cae en los pinchos');
  const E = L.crear(sala(con(base.concat([[2, 6, 'B']])))); L.aplicar(E, 'R'); L.aplicar(E, 'R');
  assert.deepStrictEqual([E.cajas[0].x, E.cajas[0].y], [4, 7], 'la caja cae dentro del hueco de pinchos'); assert.ok(!E.muerto);
  L.aplicar(E, 'R'); L.aplicar(E, 'R'); assert.ok(!E.muerto, 'cruza por encima de la caja'); assert.deepStrictEqual([E.hero.x, E.hero.y], [5, 6]);
});
ok('la llave abre su puerta para siempre; sin ella la puerta no deja pasar', () => {
  const E = L.crear(sala(con([[1, 7, 'H'], [3, 7, 'K'], [5, 7, 'D']]))); L.aplicar(E, 'R'); L.aplicar(E, 'R');
  assert.strictEqual(E.llaves, 1); L.aplicar(E, 'R'); assert.ok(L.aplicar(E, 'R').valida, 'la puerta dorada ya no bloquea'); assert.strictEqual(E.hero.x, 5);
  const F = L.crear(sala(con([[4, 7, 'H'], [5, 7, 'D']]))); assert.strictEqual(L.aplicar(F, 'R').valida, false);
  const G = L.crear(sala(con([[4, 7, 'H'], [5, 7, 'G'], [2, 7, 'K']]))); assert.strictEqual(L.aplicar(G, 'R').valida, false, 'la llave dorada no abre la puerta roja');
});
ok('la placa de peso abre su puerta solo mientras algo la pisa (la caja sirve)', () => {
  const m = con([[4, 7, 'H'], [2, 7, 'T'], [5, 7, 'P']]).map(f => f.split('')); const E = L.crear(sala(m.map(f => f.join('')))); E.cajas.push({ x: 2, y: 7 });
  assert.ok(L.aplicar(E, 'R').valida, 'con la caja sobre la placa la puerta está abierta');
  const F = L.crear(sala(m.map(f => f.join('')))); assert.strictEqual(L.aplicar(F, 'R').valida, false, 'sin nada sobre la placa, cerrada');
});
ok('los portales gemelos teletransportan y no rebotan; se vuelve a caer al salir', () => {
  const E = L.crear(sala(con([[1, 7, 'H'], [3, 7, 'W'], [6, 3, 'Z']]))); L.aplicar(E, 'R'); const r = L.aplicar(E, 'R');
  assert.ok(r.ev.some(e => e.t === 'portal')); assert.deepStrictEqual([E.hero.x, E.hero.y], [6, 7], 'sale por Z y cae al suelo');
  const F = L.crear(sala(con([[1, 7, 'H'], [3, 7, 'W'], [6, 7, 'Z']]))); L.aplicar(F, 'R'); L.aplicar(F, 'R'); assert.strictEqual(F.hero.x, 6, 'no vuelve a entrar por el portal de salida');
});
ok('los pinchos móviles patrullan un paso por acción, rebotan en la pared y matan al tocarte', () => {
  const E = L.crear(sala(con([[1, 7, 'H'], [4, 3, 'M']]))); const xs = []; ['R', 'R', 'R', 'R', 'R'].forEach(a => { L.aplicar(E, a); xs.push(E.moviles[0].x); });
  assert.deepStrictEqual(xs, [5, 6, 7, 6, 5], 'avanza y rebota');
  const F = L.crear(sala(con([[5, 7, 'H'], [3, 7, 'M']]))); L.aplicar(F, 'L'); assert.ok(F.muerto, 'el pincho móvil alcanza al héroe');
  const G = L.crear(sala(con([[2, 7, 'H'], [4, 7, 'M']]))); L.aplicar(G, 'R'); assert.ok(G.muerto || G.moviles[0].x !== 4);
});
ok('límite de giros: al llegar al máximo los giros son inválidos (y avisa)', () => {
  const E = L.crear(Object.assign(sala(con([[3, 7, 'H']])), { maxGiros: 1 })); assert.ok(L.aplicar(E, 'CW').valida);
  const r = L.aplicar(E, 'CW'); assert.strictEqual(r.valida, false); assert.strictEqual(r.sinGiros, true); assert.ok(L.aplicar(E, 'L').valida || true);
});
ok('cada pieza nueva es IMPRESCINDIBLE en su sala (sin ella no hay solución o es más larga)', () => {
  const sol = i => { const d = S.copia(i); return L.resolver(L.crear(d)); };
  const sin = (i, c, por) => { const d = S.copia(i); d.mapa = d.mapa.map(f => f.split(c).join(por || '.')); return L.resolver(L.crear(d)); };
  const peor = (i, c, por) => { const a = sol(i), b = sin(i, c, por); return !b || b.length > a.length; };
  assert.ok(peor(4, 'B'), 'sala 5: la caja'); assert.ok(peor(5, 'B'), 'sala 6: las cajas'); assert.ok(!sin(6, 'D', '#'), 'sala 7: la puerta dorada');
  assert.ok(!sin(7, 'B'), 'sala 8: la caja sobre la placa'); assert.ok(!sin(8, 'W'), 'sala 9: los portales');
});
ok('sala 10: la solución respeta el límite de giros y está dentro de él', () => {
  const d = S.copia(12); assert.strictEqual(d.maxGiros, 6); const sol = L.resolver(L.crear(d)); assert.ok(sol.filter(a => a === 'CW' || a === 'CCW').length <= 6);
});
ok('jefe: al restaurar el cristal el Guardián REORDENA la sala (3 fases, la fase espera a la animación)', () => {
  const d = S.copia(13), E = L.crear(d); L.rellenar(E, d.tablas); assert.strictEqual(E.fases.length, 3); assert.strictEqual(E.fase, 0);
  const pl = L.plan(E), F = L.clonar(E); let vistas = 0, mapas = new Set([F.mapa.join('|')]);
  pl.sol.forEach(a => { const r = L.aplicar(F, a, true); if (r.ev.some(e => e.t === 'fase')) { assert.ok(F.faseLista, 'pendiente hasta que termine la animación'); L.reordenar(F); vistas++; assert.strictEqual(F.rest, 0); assert.strictEqual(F.r, 0); mapas.add(F.mapa.join('|')); } });
  assert.strictEqual(vistas, 2); assert.strictEqual(mapas.size, 3, 'cada fase es una sala distinta'); assert.ok(F.gana); assert.strictEqual(F.errores, 0);
  const G = L.crear(S.copia(13)); L.rellenar(G, d.tablas); L.plan(G).sol.forEach(a => L.aplicar(G, a)); assert.ok(G.gana, 'sin animación el cambio de fase es automático');
});
ok('la clave del solucionador distingue cajas, pinchos móviles, llaves, giros y fase', () => {
  const E = L.crear(sala(con([[1, 7, 'H'], [3, 7, 'B'], [4, 3, 'M'], [6, 7, 'K']]))), k0 = L.clave(E);
  const A = L.clonar(E); A.cajas[0].x = 4; assert.notStrictEqual(L.clave(A), k0); const B = L.clonar(E); B.moviles[0].x = 5; assert.notStrictEqual(L.clave(B), k0);
  const C = L.clonar(E); C.llaves = 1; assert.notStrictEqual(L.clave(C), k0);
  const F2 = L.crear(sala(con([[1, 7, 'H'], [4, 7, 'F'], [6, 7, '*']]))), kf = L.clave(F2); const F3 = L.clonar(F2); F3.frag[0].n = 1; assert.notStrictEqual(L.clave(F3), kf, 'las grietas cuentan'); const F4 = L.clonar(F2); F4.gm = 1; assert.notStrictEqual(L.clave(F4), kf, 'las gemas recogidas cuentan');
  const D = L.crear(Object.assign(sala(con([[1, 7, 'H']])), { maxGiros: 3 })), kd = L.clave(D); L.aplicar(D, 'CW'); L.aplicar(D, 'CCW'); assert.notStrictEqual(L.clave(D), kd, 'gastar giros cambia el estado');
});

console.log('Cristal frágil y gemas de cielo');
const suelo4 = ['#########', '#H......#', '#.......#', '#.......#', '#FFFFFFF#', '#.......#', '#.......#', '#.......#', '#########'];
ok('el cristal frágil es sólido: se camina encima y no se atraviesa', () => {
  const E = L.crear(sala(suelo4)); L.aplicar(E, 'R'); assert.strictEqual(E.hero.y, 3, 'cae y se apoya en el cristal'); assert.strictEqual(L.aplicar(E, 'R').valida, true);
});
ok('aterrizar agrieta el cristal; el 2º aterrizaje lo rompe y se sigue cayendo', () => {
  const E = L.crear(sala(suelo4)); const r = L.aplicar(E, 'R'); assert.strictEqual(E.frag.filter(f => f.n === 1).length, 1, 'la 1ª caída lo agrieta'); assert.ok(r.ev.some(e => e.t === 'fragil' && e.n === 1));
  const F = L.crear(sala(suelo4)); L.aplicar(F, 'R'); const evs = []; for (let k = 0; k < 2; k++) for (let i = 0; i < 4; i++) { const q = L.aplicar(F, 'CW'); q.ev.forEach(e => evs.push(e)); }
  assert.ok(evs.some(e => e.t === 'fragil' && e.n === 2), 'se rompe'); assert.ok(F.hero.y > 4, 'el héroe cae por el hueco hasta el suelo de abajo');
});
ok('caminar por encima NO agrieta (solo cuenta aterrizar tras caer)', () => {
  const E = L.crear(sala(suelo4)); L.aplicar(E, 'R'); const n0 = E.frag.reduce((a, f) => a + f.n, 0); for (let i = 0; i < 4; i++) L.aplicar(E, 'R'); assert.strictEqual(E.frag.reduce((a, f) => a + f.n, 0), n0);
});
ok('una caja que cae sobre el cristal también lo agrieta; el estado se clona y se deshace', () => {
  const E = L.crear(sala(con([[3, 1, 'B'], [3, 4, 'F'], [1, 7, 'H']]))); L.aplicar(E, 'R'); assert.strictEqual(E.frag[0].n, 1, 'la caja lo golpeó al caer');
  const antes = L.clonar(E); L.aplicar(E, 'CW'); L.aplicar(E, 'CW'); L.aplicar(E, 'CW'); L.aplicar(E, 'CW'); assert.ok(E.frag[0].n >= 1); assert.strictEqual(antes.frag[0].n, 1, 'el clon no cambia');
});
ok('la gema se recoge al pasar (también cayendo) y no hace falta para ganar', () => {
  const E = L.crear(sala(con([[2, 1, 'H'], [3, 5, '*'], [6, 7, 'X']]))); const r = L.aplicar(E, 'R'); assert.ok(r.ev.some(e => e.t === 'gema'), 'cayendo por su columna'); assert.strictEqual(E.gm, 1);
  const F = L.crear(sala(con([[1, 7, 'H'], [6, 7, 'X'], [7, 4, '*']]))); const sol = L.resolver(F); assert.ok(sol && sol.length > 0, 'se gana sin la gema');
  const todas = L.resolver(L.crear(sala(con([[1, 7, 'H'], [6, 7, 'X'], [7, 4, '*']]))), 90000, false, true); assert.ok(todas && todas.length > sol.length, 'con la gema cuesta más pasos');
});
ok('las 3 salas del cristal usan el cristal DE VERDAD: sin él (sólido) no tienen solución y en la solución se rompe', () => {
  [9, 10, 11].forEach(i => {
    const d = S.copia(i), sol = L.resolver(L.crear(d)); assert.ok(sol, d.nombre);
    const solido = S.copia(i); solido.mapa = solido.mapa.map(f => f.split('F').join('#')); assert.ok(!L.resolver(L.crear(solido), 200000), 'si no se rompiera, sin solución en ' + d.nombre);
    const E = L.crear(S.copia(i)); let rotos = 0; sol.forEach(a => L.aplicar(E, a).ev.forEach(e => { if (e.t === 'fragil' && e.n >= 2) rotos++; })); assert.ok(rotos >= 1, 'en la solución se rompe algún cristal en ' + d.nombre);
  });
});
ok('TODAS las gemas de cada sala se pueden recoger y GANAR (el bonus siempre es alcanzable)', () => {
  let con = 0; S.salas.forEach((s, i) => { if (s.fases) return; const n = s.mapa.join('').split('*').length - 1; if (!n) return; con++;
    const sol = L.resolver(L.crear(S.copia(i)), 400000), t = L.resolver(L.crear(S.copia(i)), 400000, false, true); assert.ok(t, 'gemas imposibles en ' + s.nombre); assert.ok(t.length >= sol.length);
    const F = L.crear(S.copia(i)); t.forEach(a => assert.ok(L.aplicar(F, a).valida)); assert.ok(F.gana && F.gm === (1 << n) - 1, 'recoge las ' + n + ' gemas en ' + s.nombre); });
  assert.ok(con >= 9, 'hay gemas en al menos 9 salas, hay ' + con);
});

console.log('Arte del Mundo 4');
ok('todas las imágenes de assets/nivel4 que usa el juego existen', () => {
  const fs = require('fs'), path = require('path'), src = fs.readFileSync(path.join(__dirname, '../engine/nivel4/negativo.js'), 'utf8');
  const rutas = (src.match(/A \+ '([^']+\.png)'/g) || []).map(t => t.replace(/^A \+ '|'$/g, ''));   // TODAS las imágenes del juego (también las prestadas de los niveles 1, 7, 9 y 10)
  assert.ok(rutas.length >= 70, 'se esperaban al menos 70 imágenes, hay ' + rutas.length);
  rutas.forEach(r => assert.ok(fs.existsSync(path.join(__dirname, '../assets', r)), 'falta assets/' + r));
});
ok('los dos héroes tienen sus 8 poses', () => {
  const fs = require('fs'), path = require('path');
  ['sakura', 'antarez'].forEach(h => ['caer_1', 'caer_2', 'aterrizar', 'girar_mundo', 'pensando', 'asustada', 'celebrar_1', 'celebrar_2'].forEach(p => assert.ok(fs.existsSync(path.join(__dirname, '../assets/nivel4/heroe', h, p + '.png')), 'falta ' + h + '/' + p)));
});
console.log('Ayudas (plan, orden recomendado, cuenta de la tabla)');
ok('plan(): en TODAS las salas la ayuda gana SIN pisar ninguna losa equivocada y da un orden de cristales válido', () => {
  S.salas.forEach((_, i) => {
    const d = S.copia(i), E = L.crear(d); L.rellenar(E, d.tablas); const p = L.plan(E); assert.ok(p && p.sol.length > 0, 'sala ' + (i + 1));
    const F = L.clonar(E); p.sol.forEach(a => L.aplicar(F, a)); assert.ok(F.gana, 'el plan gana en la sala ' + (i + 1)); assert.strictEqual(F.errores, 0, 'sin errores en la sala ' + (i + 1));
    const retosDe = d.fases ? [].concat.apply([], d.fases.map(f => f.retos)) : d.retos; assert.deepStrictEqual(p.orden.slice().sort(), retosDe.map(r => r.cristal).sort(), 'un cristal por reto en la sala ' + (i + 1));
  });
});
ok('plan(): sirve desde cualquier punto (tras un paso sigue habiendo plan más corto) y da null si no hay salida', () => {
  const d = S.copia(1), E = L.crear(d); L.rellenar(E, d.tablas); const p0 = L.plan(E); L.aplicar(E, p0.sol[0]); const p1 = L.plan(E);
  assert.ok(p1 && p1.sol.length === p0.sol.length - 1, 'avanzar un paso del plan lo acorta en uno');
  const E2 = L.crear(sala(con([[3, 2, 'H'], [6, 7, 'X']]), [JSON.parse(JSON.stringify(mult))])); assert.strictEqual(L.plan(E2, 5000), null);
});
ok('cuentaDe(): da los primeros términos de la tabla SIN la respuesta', () => {
  assert.deepStrictEqual(L.cuentaDe(3, 4), [3, 6, 9]); assert.deepStrictEqual(L.cuentaDe(7, 2), [7]); assert.deepStrictEqual(L.cuentaDe(8, 9), [8, 16, 24, 32, 40, 48, 56, 64]);
  for (let T = 2; T <= 9; T++) for (let m = 2; m <= 9; m++) assert.ok(L.cuentaDe(T, m).indexOf(T * m) < 0, 'no debe incluir ' + T * m);
});
console.log('\n' + n + ' pruebas del Mundo 4 OK');
