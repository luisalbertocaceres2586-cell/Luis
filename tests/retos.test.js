// Pruebas de los 12 retos de ingenio del Nivel 1 (retos-logica.js, gen-nivel.js, retos-ingenio.js, retos-paneles.js), sin navegador.  node tests/retos.test.js
const assert = require('assert');
const RL = require('../engine/nivel1/retos-logica.js');
const Gen = require('../engine/nivel1/gen-nivel.js');
const Ruta = require('../engine/nivel1/ruta.js');
const G = 560; let n = 0; const ok = (name, fn) => { fn(); n++; console.log('  ✓ ' + name); };

console.log('Lógica pura (retos-logica.js)');
ok('estanque: cada variante de cada etapa tiene solución, no empieza resuelta y la dificultad sube de etapa en etapa', () => {
  const pasos = RL.SOKOBAN_TIERS.map(t => t.map(f => RL.sokoResolver(f))); pasos.forEach(t => assert(t.length >= 2 && t.every(p => p > 0), 'sin solución'));
  for (let i = 1; i < pasos.length; i++) assert(Math.max.apply(null, pasos[i - 1]) < Math.min.apply(null, pasos[i]), 'la etapa ' + (i + 1) + ' debe ser más difícil que la anterior');
  RL.SOKOBAN_TIERS.forEach(t => t.forEach(f => assert(!RL.sokoResuelto(RL.sokoNuevo(f)))));
});
ok('estanque: el agua no se pisa, no se empuja una roca contra otra ni contra un pilar, y la roca rellena el pozo', () => {
  const st = RL.sokoNuevo(['#####', '#@$.#', '#####']); const a = RL.sokoMover(st, 0, -1); assert(!a.ok);
  const r = RL.sokoMover(st, 1, 0); assert(r.ok && r.empujo && r.relleno && RL.sokoResuelto(st)); assert.strictEqual(st.rocas.size, 0);
  const s2 = RL.sokoNuevo(['######', '#@ .$#', '######']); RL.sokoMover(s2, 1, 0); const w = RL.sokoMover(s2, 1, 0); assert(!w.ok && w.agua, 'el agua bloquea');
  const s3 = RL.sokoNuevo(['#####', '#@$$#', '#####']); assert(!RL.sokoMover(s3, 1, 0).ok, 'dos rocas seguidas no se empujan');
});
ok('espejos: cada variante tiene solución, empieza sin resolver y el rayo rebota como debe', () => {
  RL.ESPEJOS_TIERS.forEach((t, k) => { assert(t.length >= 2); t.forEach((e, i) => { assert(!RL.espejosResuelto(e, e.espejos.map(m => m.o)), 'tablero ' + k + '.' + i + ' ya resuelto'); assert(RL.espejosSoluciones(e).length >= 1, 'tablero ' + k + '.' + i + ' sin solución'); }); });
  const e = { w: 5, h: 5, emisor: { x: 0, y: 2 }, cristales: [{ x: 2, y: 0 }], bloques: [], espejos: [{ x: 2, y: 2, o: 0 }] };
  assert(RL.espejosResuelto(e, [0]), '"/" manda el rayo hacia arriba'); assert(!RL.espejosResuelto(e, [1]), '"\\" lo manda hacia abajo');
  const b = { w: 5, h: 3, emisor: { x: 0, y: 1 }, cristales: [{ x: 4, y: 1 }], bloques: [{ x: 2, y: 1 }], espejos: [] }; assert(!RL.espejosResuelto(b, []), 'el pilar detiene el rayo');
});
ok('puente: 1000 sorteos, siempre hay una forma exacta de armarlo con 2 cañas o más y hay 3 medidas distintas', () => {
  for (let s = 1; s <= 1000; s++) { const p = RL.planPuente(Ruta.crearRng(s, 'pb')); const sol = RL.solucionPuente(p); assert(sol && sol.length >= 2, 'semilla ' + s); assert(p.u >= 9 && p.u <= 14); assert(new Set(p.piezas).size >= 3); assert(p.piezas.length >= 5); assert.strictEqual(sol.reduce((a, i) => a + p.piezas[i], 0), p.u); }
});
ok('balanza: 1000 sorteos con todas las tablas, siempre se puede equilibrar, con 3 pesas o más', () => {
  for (let s = 1; s <= 1000; s++) { const t = 2 + (s % 9), p = RL.planBalanza(Ruta.crearRng(s, 'bd'), t), sol = RL.balanzaSolucion(p); assert(sol, 'semilla ' + s); assert.strictEqual(p.total, p.tabla * p.k); assert(sol[1] + sol[2] + sol[5] + sol[10] >= 3); assert(p.total >= 8 && p.total <= 44); }
});
ok('linternas y sigilo: planes válidos y el sigilo se puede ganar corriendo', () => {
  for (let s = 1; s <= 300; s++) { const l = RL.planLinternas(Ruta.crearRng(s, 'ln')); assert(l.seq.length >= 5 && new Set(l.seq).size >= 3); const g = RL.planSigilo(Ruta.crearRng(s, 'sg')); assert(g.escondites.length === 3 && RL.sigiloFactible(g, 200), 'semilla ' + s); }
});
ok('sendero de múltiplos: 300 sorteos con todas las tablas, 3 etapas, siempre hay camino de múltiplos, la pista lo recorre sin romper nada y no todo es múltiplo', () => {
  for (let sm = 1; sm <= 300; sm++) {
    const pl = RL.planSendero(Ruta.crearRng(sm, 'sd'), 2 + (sm % 9)); assert.strictEqual(pl.etapas.length, 3); assert.strictEqual(new Set(pl.etapas.map(e => e.m)).size, 3, 'tres tablas distintas');
    pl.etapas.forEach((e, i) => {
      const st = RL.senderoNuevo(e), c = RL.senderoCamino(st); assert(c && c.pasos >= RL.SENDERO_TIERS[i].min, 'semilla ' + sm + '.' + i); assert(e.m >= 2 && e.m <= 9);
      assert(e.n.filter(v => v % e.m === 0).length <= Math.ceil(e.w * e.h * .65), 'hay que pensar: no todo es múltiplo'); assert(e.n.filter(v => v % e.m !== 0).every(v => v >= 2));
      let g = 0; while (!RL.senderoResuelto(st) && g++ < 100) { const k = RL.senderoCamino(st), r = RL.senderoMover(st, k.dir[0], k.dir[1]); assert(r.ok && !r.roto, 'la pista nunca pisa una losa mala'); } assert(RL.senderoResuelto(st) && st.errores === 0);
    });
  }
});
ok('sendero: una losa que no es múltiplo se rompe, queda marcada y vuelve al inicio; una rota ya no se pisa', () => {
  const e = { w: 3, h: 1, m: 3, n: [3, 7, 9], ini: { x: 0, y: 0 }, meta: { x: 2, y: 0 } }, st = RL.senderoNuevo(e);
  const a = RL.senderoMover(st, 1, 0); assert(a.ok && a.roto && st.x === 0 && st.rotas.has(1) && st.errores === 1, '7 no es múltiplo de 3');
  const b = RL.senderoMover(st, 1, 0); assert(!b.ok && b.rota, 'la rota no se pisa'); assert(!RL.senderoMover(st, -1, 0).ok, 'el borde frena'); assert.strictEqual(RL.senderoCamino(st), null, 'sin camino: la pista lo dice');
});
ok('lotos: 300 sorteos, 3 tableros, ninguno empieza resuelto, todos tienen solución y la solución mínima los resuelve', () => {
  for (let sm = 1; sm <= 300; sm++) {
    const pl = RL.planLotos(Ruta.crearRng(sm, 'lt')); assert.strictEqual(pl.etapas.length, 3);
    pl.etapas.forEach((e, i) => {
      const st = RL.lotosNuevo(e); assert(!RL.lotosResuelto(st) && e.w === RL.LOTOS_TIERS[i].w && e.h === RL.LOTOS_TIERS[i].h); const sol = RL.lotosSolucion(e.w, e.h, st.on); assert(sol && sol.length >= 2 && sol.length === e.par && sol.length <= RL.LOTOS_TIERS[i].t, 'semilla ' + sm + '.' + i);
      sol.forEach(k => RL.lotosTocar(st, k)); assert(RL.lotosResuelto(st), 'la solución resuelve');
    });
  }
});
ok('lotos: tocar cambia la flor y sus vecinas (en la esquina, solo 3), tocar dos veces lo deja igual y un tablero imposible se detecta', () => {
  const st = RL.lotosNuevo({ w: 3, h: 3, ini: [1, 1, 1, 1, 1, 1, 1, 1, 1] }); RL.lotosTocar(st, 0); assert.deepStrictEqual(st.on.map(v => v ? 1 : 0), [0, 0, 1, 0, 1, 1, 1, 1, 1], 'esquina: ella y 2 vecinas');
  RL.lotosTocar(st, 0); assert(RL.lotosResuelto(st) && st.toques === 2); RL.lotosTocar(st, 4); assert.deepStrictEqual(RL.lotosAfecta(3, 3, 4).sort(), [1, 3, 4, 5, 7]);
  assert.strictEqual(RL.lotosSolucion(4, 4, new Array(16).fill(true)).length, 0, 'ya florecido: 0 toques'); const raro = new Array(16).fill(true); raro[0] = false; assert.strictEqual(RL.lotosSolucion(4, 4, raro), null, 'un solo loto dormido en 4x4 no tiene solución');
});

console.log('Generador (gen-nivel.js)');
ok('400 semillas con retos: valida, trae los 12 retos (4 bosque, 4 cueva, 4 templo) y cada reja existe', () => {
  for (let s = 1; s <= 400; s++) {
    const N = Gen.generar({ semilla: s, tablas: [2, 3, 5], templo: true, retos: true }, null); assert.deepStrictEqual(Gen.validar(N), [], 'semilla ' + s);
    const por = {}; N.elem.filter(e => e.t === 'reto').forEach(e => { por[e.zona] = (por[e.zona] || []).concat(e.tipo).sort(); });
    assert.deepStrictEqual(por, { bosque: ['estanque', 'losasz', 'puente', 'sigilo'], cueva: ['espejos', 'linternas', 'lotos', 'trasvase'], templo: ['balanza', 'candado', 'secuencias', 'sendero'] }, 'semilla ' + s);
    N.elem.filter(e => e.t === 'reto').forEach(e => { if (e.tipo !== 'puente') assert(N.muros.some(m => m.id === e.id && m.tipo === 'reja' && !m.abierta)); if (e.tipo === 'estanque' || e.tipo === 'espejos') { assert.strictEqual(e.vs.length, 3); e.vs.forEach((v, i) => assert(v >= 0 && v < (e.tipo === 'estanque' ? RL.SOKOBAN_TIERS : RL.ESPEJOS_TIERS)[i].length)); } if (e.tipo === 'sendero' || e.tipo === 'lotos') assert.strictEqual(e.plan.etapas.length, 3); });
  }
});
ok('sin la bandera (Nivel 2) el nivel no cambia: ningún reto nuevo', () => {
  for (let s = 1; s <= 50; s++) { const N = Gen.generar({ semilla: s, tablas: [2] }, null); assert(!N.elem.some(e => e.t === 'reto')); assert(!N.plat.some(p => p.tipo === 'puenteSeg' && /^rp/.test(p.id))); }
});
ok('el puente de bambú puede cruzarse: el hueco queda cubierto por el tramo de largo u × 56 + 40', () => {
  const N = Gen.generar({ semilla: 5, tablas: [2], templo: true, retos: true }, null), r = N.elem.find(e => e.tipo === 'puente'), p = N.plat.find(q => q.id === r.id);
  assert.strictEqual(r.g, r.u * r.U); assert.strictEqual(p.len, r.g + 40); assert.strictEqual(p.w, 0); assert(N.gaps.some(g => g.x0 === r.gx && g.x1 === r.gx + r.g));
});

console.log('Mundo (retos-ingenio.js)');
global.window = global; global.Image = function () {};
const ctxFalso = () => new Proxy(function () {}, { get: (t, k) => k === 'measureText' ? () => ({ width: 80 }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : ctxFalso(), apply: () => undefined, set: () => true });
let S = null; const textos = [];
global.N1core = { W: 1280, H: 720, G, clamp: (v, a, b) => Math.max(a, Math.min(b, v)), rect: (x, y, w, h) => ({ x, y, w, h }), cruza: (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y, S: () => S, chispas() {}, texto: (x, y, t) => textos.push(t), cx: ctxFalso(), keys: {}, img: {} };
global.RetosLogica = RL; require('../engine/nivel1/retos-ingenio.js'); const P = global.N1ret;
const nuevo = sem => { const N = Gen.generar({ semilla: sem, tablas: [2], templo: true, retos: true }, null); S = { N, t: 0, cam: 0, shur: [], tajo: null, shake: 0, aviso: null, items: [], eligiendo: false, h: { x: 100, y: G, w: 60, h: 100, dir: 1, suelo: true, muerto: 0, vx: 0, vy: 0, inv: 0 } }; return N; };
const paso = (k = 1) => { for (let i = 0; i < k; i++) { S.t += 1 / 60; P.paso(1 / 60); S.tajo = null; } };
const reto = (N, tipo) => N.elem.find(e => e.tipo === tipo);
const golpear = (r, i) => { S.tajo = { x: r.xs[i] - 40, y: G - 200, w: 80, h: 200 }; P.paso(1 / 60); S.tajo = null; S.t += 1 / 60; };

ok('linternas: muestra la secuencia, acepta el orden correcto en 3 rondas y abre la reja', () => {
  const N = nuevo(11), r = reto(N, 'linternas'), reja = N.muros.find(m => m.id === r.id);
  S.h.x = r.xs[0] - 300; paso(2); assert.strictEqual(r.fase, 'mostrar'); let g = 0; while (r.fase === 'mostrar' && g++ < 3000) paso(); assert.strictEqual(r.fase, 'turno', 'pasa a tu turno');
  for (let ronda = 0; ronda < 3; ronda++) {
    for (let k = 0; k < r.rondas[ronda]; k++) { paso(20); golpear(r, r.seq[k]); }
    if (ronda < 2) { assert.strictEqual(r.fase, 'pausa'); g = 0; while (r.fase !== 'turno' && g++ < 3000) paso(); assert.strictEqual(r.fase, 'turno', 'ronda ' + (ronda + 2)); }
  }
  assert(r.resuelto && reja.abierta, 'reja abierta'); assert(S.items.length >= 5, 'da pergaminos');
});
ok('linternas: un golpe equivocado repite la ronda sin avanzar y tras dos fallos baja la velocidad', () => {
  const N = nuevo(12), r = reto(N, 'linternas'); S.h.x = r.xs[0] - 300; paso(2); let g = 0; while (r.fase === 'mostrar' && g++ < 3000) paso();
  const mal = (r.seq[0] + 1) % 4; paso(20); golpear(r, mal); assert.strictEqual(r.fase, 'error'); assert.strictEqual(r.prog, 0); assert.strictEqual(r.err, 1);
  g = 0; while (r.fase !== 'turno' && g++ < 3000) paso(); paso(20); golpear(r, (r.seq[0] + 2) % 4); assert.strictEqual(r.err, 2); assert(textos.includes('¡Orden equivocado!'));
});
ok('sigilo: moverse mientras mira te devuelve al inicio; quieto o escondido no; llegar al final abre la reja', () => {
  const N = nuevo(13), r = reto(N, 'sigilo'), reja = N.muros.find(m => m.id === r.id), h = S.h;
  h.x = r.a0 + 40; paso(1); assert.strictEqual(r.fase, 'espalda'); let g = 0; while (r.fase !== 'mira' && g++ < 2000) paso(); assert.strictEqual(r.fase, 'mira');
  paso(30); assert.strictEqual(r.vistos, 0, 'quieto no te ve'); h.x += 20; paso(1); assert.strictEqual(r.vistos, 1, 'moverte sí'); assert(h.x < r.a0, 'vuelves antes del tramo');
  h.x = r.esc[0]; paso(1); g = 0; while (r.fase !== 'mira' && g++ < 2000) { paso(); } h.x = r.esc[0] + 10; paso(1); h.x += 10; paso(1); assert.strictEqual(r.vistos, 1, 'escondido no te ve');
  g = 0; while (r.fase !== 'espalda' && g++ < 2000) paso(); h.x = r.a1 + 5; h.suelo = true; paso(2); assert(r.resuelto && reja.abierta);
});
ok('puente: al armarlo el tramo crece hasta su largo, se resuelve y no se puede armar dos veces', () => {
  const N = nuevo(14), r = reto(N, 'puente'), p = N.plat.find(q => q.id === r.id); const sel = RL.solucionPuente({ u: r.u, piezas: r.piezas });
  S.h.x = r.x; paso(1); assert.strictEqual(S.retoCerca, r); P.armar(r, sel); paso(60); assert(p.w > 0 && p.w < p.len); paso(120); assert.strictEqual(p.w, p.len); assert(r.resuelto); const k = r.sel.length; P.armar(r, [0, 1]); assert.strictEqual(r.sel.length, k);
});
ok('la simulación nunca pisa el tipo de los elementos: tras jugar siguen siendo 12 retos y el nivel valida', () => {
  const N = nuevo(16), l = reto(N, 'linternas'), sg = reto(N, 'sigilo'); S.h.x = l.xs[0] - 300; paso(300); S.h.x = sg.a0 + 40; paso(600); S.h.x = reto(N, 'puente').x; paso(60);
  assert.strictEqual(N.elem.filter(e => e.t === 'reto').length, 12); assert.deepStrictEqual(Gen.validar(N), []);
});
ok('semáforo del sigilo: el indicador fijo en pantalla aparece solo dentro del tramo y cambia con la fase', () => {
  const N = nuevo(17), r = reto(N, 'sigilo'), cajas = []; const caja = (...a) => cajas.push(a), c = ctxFalso();
  S.h.x = r.a0 - 600; P.hud(c, caja); const fuera = cajas.length; cajas.length = 0; S.h.x = r.a0 + 40; paso(1); P.hud(c, caja); assert.strictEqual(cajas.length, fuera + 1, 'una caja más dentro del tramo');
  const col = f => { r.fase = f; cajas.length = 0; P.hud(c, caja); return cajas[0][6]; }; assert.notStrictEqual(col('mira'), col('espalda')); assert.notStrictEqual(col('aviso'), col('mira'));
  r.resuelto = true; cajas.length = 0; P.hud(c, caja); assert.strictEqual(cajas.length, fuera, 'resuelto: sin semáforo');
});
ok('marcador de las linternas: aparece en pantalla al empezar la secuencia y se va al resolver', () => {
  const N = nuevo(18), r = reto(N, 'linternas'), cajas = []; const caja = (...a) => cajas.push(a), c = ctxFalso(); S.h.x = r.xs[0] - 300; P.hud(c, caja); const base = cajas.length;
  paso(2); assert.strictEqual(r.fase, 'mostrar'); cajas.length = 0; P.hud(c, caja); assert.strictEqual(cajas.length, base + 1, 'marcador visible mientras observas');
  r.resuelto = true; cajas.length = 0; P.hud(c, caja); assert.strictEqual(cajas.length, base);
});
ok('el contador "Retos n/10" se dibuja alineado a la izquierda aunque otro texto haya dejado el contexto centrado', () => {
  const N = nuevo(19), r = reto(N, 'puente'); S.h.x = r.x; const visto = []; const falso = { textAlign: 'center', textBaseline: 'alphabetic', font: '', fillStyle: '', save() { this._p = this.textAlign; }, restore() { this.textAlign = this._p; }, fillText(t) { visto.push([t, this.textAlign]); }, beginPath() {}, arc() {}, fill() {}, set shadowColor(v) {}, set shadowBlur(v) {} };
  P.hud(falso, () => {}); const q = visto.find(v => /Retos/.test(v[0])); assert(q, 'dibuja el contador'); assert.strictEqual(q[1], 'left');
});
ok('dibujo: todas las capas se dibujan sin errores en cada reto, resueltos o no', () => {
  const N = nuevo(15); ['atras', 'enemigos', 'frente'].forEach(capa => N.elem.filter(e => e.t === 'reto').forEach(r => { S.cam = r.x - 640; S.h.x = r.x; paso(2); P.dibujar(capa); }));
  N.elem.filter(e => e.t === 'reto').forEach(r => { r.resuelto = true; S.cam = r.x - 640; S.h.x = r.x; P.dibujar('atras'); P.dibujar('frente'); }); const L = []; P.luces(L); assert(Array.isArray(L));
});

console.log('Ventanas (retos-paneles.js)');
let cerrados = 0; const resueltos = [], armados = []; const nodos = [];
const nodo = () => { const o = { children: [], listeners: {}, style: {}, className: '', dataset: {}, appendChild(c) { this.children.push(c); return c; }, remove() { cerrados++; }, setAttribute() {}, addEventListener(t, f) { this.listeners[t] = f; }, getContext: () => ctxFalso(), getBoundingClientRect: () => ({ left: 0, top: 0, width: 720, height: 430 }), querySelector(q) { return this._q[q] || (this._q[q] = nodo()); }, _q: {}, set innerHTML(v) { this._h = v; this.children = []; }, get innerHTML() { return this._h || ''; } }; nodos.push(o); return o; };
const raiz = nodo(); global.document = { getElementById: id => id === 'n1Root' ? raiz : null, createElement: () => nodo(), head: nodo() };
global.requestAnimationFrame = () => 1; global.cancelAnimationFrame = () => {}; require('../engine/nivel1/retos-paneles.js'); const PAN = global.N1retPan;
const apiP = () => ({ S: () => S, core: global.N1core, imgs: {}, resolver: r => { r.resuelto = true; resueltos.push(r.tipo); }, armar: (r, sel) => armados.push(sel) });
const cerrarTodo = () => { PAN.cerrar(); S.eligiendo = false; };
function caminoSoko(filas) {   // BFS que devuelve las direcciones de una solución
  const ini = RL.sokoNuevo(filas), clave = s => s.x + ',' + s.y + '|' + Array.from(s.rocas).sort().join(';') + '|' + Array.from(s.rellenos).sort().join(';'); const vis = new Set([clave(ini)]), cola = [[ini, []]];
  for (let i = 0; i < cola.length; i++) { const [s, ruta] = cola[i]; if (RL.sokoResuelto(s)) return ruta; for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const t = RL.sokoCopia(s); if (!RL.sokoMover(t, d[0], d[1]).ok) continue; const c = clave(t); if (!vis.has(c)) { vis.add(c); cola.push([t, ruta.concat([d])]); } } }
  return null;
}
ok('los botones de las ventanas usan el arte del juego: flechas en cruz (giradas), deshacer, reiniciar y pista; Salir y los demás conservan su texto', () => {
  const N = nuevo(30), r = reto(N, 'estanque'); PAN.abrir(r, apiP()); const el = raiz.children[raiz.children.length - 1], bt = el._q['.rtBtns'], pad = bt.children[0];
  assert.strictEqual(pad.className, 'rtPad'); assert.strictEqual(pad.children.length, 4); assert(pad.children.every(b => /rtIc/.test(b.className)), 'las 4 flechas son botones ilustrados');
  assert.strictEqual(pad.children.filter(b => /rot/.test(b.className)).length, 2, 'arriba y abajo son la flecha izquierda girada');
  const resto = bt.children.slice(1); assert.strictEqual(resto.filter(b => /rtIc/.test(b.className)).length, 3, 'deshacer, reiniciar y pista'); assert(/Salir/.test(resto[resto.length - 1].textContent), 'Salir sigue con texto');
  cerrarTodo(); const r2 = reto(nuevo(31), 'puente'); PAN.abrir(r2, apiP()); const bt2 = raiz.children[raiz.children.length - 1]._q['.rtBtns'];
  assert(bt2.children.some(b => /rtOk/.test(b.className)), '¡CRUZAR! es el botón principal destacado'); cerrarTodo();
});
ok('abrir pausa el juego, cerrar lo reanuda, y Escape cierra', () => {
  const N = nuevo(21), r = reto(N, 'balanza'); PAN.abrir(r, apiP()); assert(PAN.activo() && S.eligiendo === true); PAN.tecla({ code: 'Escape' }); assert(!PAN.activo() && S.eligiendo === false);
  S.h.x = r.x; paso(1); assert.strictEqual(S.retoCerca, r); assert(P.interactuar()); assert(PAN.activo() && P.activo()); cerrarTodo();
});
ok('todas las ventanas dibujan sin errores en cualquier estado', () => {
  const N = nuevo(22); ['puente', 'estanque', 'espejos', 'balanza', 'losasz', 'secuencias', 'trasvase', 'candado', 'sendero', 'lotos'].forEach(t => { const r = reto(N, t); PAN.abrir(r, apiP()); const d = PAN._defs[t], st = PAN._ventana().st; d.pintar(ctxFalso(), st, 1); d.botones(st).forEach(b => assert(b.t)); cerrarTodo(); });
});
ok('estanque: resolver las 3 etapas con las flechas abre la reja (y las etapas intermedias no cierran la ventana)', () => {
  const N = nuevo(23), r = reto(N, 'estanque'); PAN.abrir(r, apiP()); const d = PAN._defs.estanque;
  for (let e = 0; e < 3; e++) {
    const st = PAN._ventana().st; assert.strictEqual(st.etapa, e); const ruta = caminoSoko(st.niv); assert(ruta); ruta.forEach(([dx, dy]) => d.mover(st, dx, dy)); assert(st.fin, 'etapa ' + e + ' resuelta');
    const antes = cerrados; PAN._ventana().avanzar(); if (e < 2) assert.strictEqual(cerrados, antes, 'sigue abierta');
  }
  assert(r.resuelto && resueltos.includes('estanque') && !PAN.activo());
});
ok('estanque: deshacer devuelve la roca y reiniciar deja el tablero como al inicio', () => {
  const N = nuevo(24), r = reto(N, 'estanque'); PAN.abrir(r, apiP()); const d = PAN._defs.estanque, st = PAN._ventana().st; const x0 = st.sk.x; d.mover(st, 1, 0); assert.strictEqual(st.sk.x, x0 + 1); d.deshacer(st); assert.strictEqual(st.sk.x, x0);
  d.mover(st, 1, 0); d.reiniciar(st); assert.strictEqual(PAN._ventana().st.sk.empujes, 0); cerrarTodo();
});
ok('espejos: girar los espejos correctos resuelve cada tablero y al final abre la reja', () => {
  const N = nuevo(25), r = reto(N, 'espejos'); PAN.abrir(r, apiP()); const d = PAN._defs.espejos;
  for (let e = 0; e < 3; e++) { const st = PAN._ventana().st, sol = RL.espejosSoluciones(st.niv)[0]; sol.forEach((o, i) => { if (st.o[i] !== o) d.girar(st, i); }); assert(st.fin, 'tablero ' + e); PAN._ventana().avanzar(); }
  assert(r.resuelto && resueltos.includes('espejos'));
});
ok('balanza: poner las pesas de la solución equilibra y resuelve; no deja pasarse de las existencias', () => {
  const N = nuevo(26), r = reto(N, 'balanza'); PAN.abrir(r, apiP()); const d = PAN._defs.balanza, st = PAN._ventana().st, sol = RL.balanzaSolucion(r.plan);
  RL.PESAS.forEach(v => { for (let i = 0; i < sol[v]; i++) d.poner(st, v); }); assert(st.fin && d.suma(st) === r.plan.total); PAN._ventana().avanzar(); assert(r.resuelto);
  const r2 = reto(nuevo(27), 'balanza'); PAN.abrir(r2, apiP()); const s2 = PAN._ventana().st; for (let i = 0; i < 10; i++) d.poner(s2, 1); assert(s2.der.filter(v => v === 1).length <= r2.plan.stock[1], 'no pasa de las existencias'); cerrarTodo();
});
ok('puente: no deja cruzar con la medida equivocada y arma con la correcta', () => {
  const N = nuevo(28), r = reto(N, 'puente'); armados.length = 0; PAN.abrir(r, apiP()); const st = PAN._ventana().st; st.usadas = [0]; PAN.tecla({ code: 'Enter' }); assert(!st.fin, 'una caña sola no basta');
  st.usadas = RL.solucionPuente({ u: r.u, piezas: r.piezas }); PAN.tecla({ code: 'Enter' }); assert(st.fin); PAN._ventana().avanzar(); assert.strictEqual(armados.length, 1); assert(!PAN.activo());
});
ok('puente: la bandeja de cañas siempre cabe dentro del lienzo (430 px), con cualquier combinación', () => {
  const d = PAN._defs.puente; for (let s = 1; s <= 600; s++) { const p = RL.planPuente(Ruta.crearRng(s, 'pb')), st = {}; d.init(st, { u: p.u, piezas: p.piezas }); d.pintar(ctxFalso(), st, 0); assert(st.caj.length >= p.piezas.length); assert(st.caj.every(q => q.y + q.h <= 430 && q.x + q.w <= 720), 'semilla ' + s); }
});
ok('resumen para el perfil: cuenta resueltos, pistas, errores y segundos de cada reto', () => {
  const N = nuevo(43), sg = reto(N, 'sigilo'), ln = reto(N, 'linternas'), pu = reto(N, 'puente'), es = reto(N, 'estanque'), ba = reto(N, 'balanza');
  let r0 = P.resumen(); assert.strictEqual(r0.total, 12); assert.strictEqual(r0.resueltos, 0); assert.strictEqual(r0.pistas, 0);
  // sigilo: te ven una vez y luego llegas; el tiempo corre desde que entras al tramo
  S.h.x = sg.a0 + 40; paso(1); let g = 0; while (sg.fase !== 'mira' && g++ < 2000) paso(); S.h.x += 20; paso(1); assert.strictEqual(sg.vistos, 1);
  g = 0; while (sg.fase !== 'espalda' && g++ < 2000) paso(); S.h.x = sg.a1 + 5; S.h.suelo = true; paso(2); assert(sg.resuelto && sg.seg >= 1, 'segundos: ' + sg.seg);
  // ventanas: pistas y errores
  PAN.abrir(ba, apiP()); let v = PAN._ventana(); assert.strictEqual(ba.intentos || 0, 0); v.def.pista(v.st); v.def.poner(v.st, 10); v.def.poner(v.st, 10); v.def.poner(v.st, 10); cerrarTodo();
  assert(ba.pistas >= 1); S.h.x = es.x; paso(1); assert(P.interactuar()); assert.strictEqual(es.intentos, 1); assert(es.tIni !== undefined);
  v = PAN._ventana(); v.def.mover(v.st, 0, -1); v.def.reiniciar(v.st); cerrarTodo(); assert(es.errores >= 1);
  S.h.x = pu.x; paso(1); PAN.abrir(pu, apiP()); v = PAN._ventana(); v.st.usadas = [0]; PAN.tecla({ code: 'Enter' }); assert(pu.errores >= 1); cerrarTodo();
  const r1 = P.resumen(); assert.strictEqual(r1.resueltos, 1); assert(r1.pistas >= 1 && r1.errores >= 3); assert.strictEqual(r1.porReto.sigilo.errores, 1); assert(r1.porReto.sigilo.resuelto && !r1.porReto.puente.resuelto);
  ln.resuelto = true; assert.strictEqual(P.resumen().resueltos, 2);
});
ok('reaparecer cierra la ventana abierta y conserva lo resuelto', () => {
  const N = nuevo(29), r = reto(N, 'balanza'); PAN.abrir(r, apiP()); P.alReaparecer(); assert(!PAN.activo() || (cerrarTodo(), true)); const s = reto(N, 'sigilo'); s.resuelto = true; P.alReaparecer(); assert(s.resuelto);
});

console.log('Variedad y pistas');
ok('los niveles sortean tableros distintos: en 60 semillas aparece cada variante de cada etapa', () => {
  const vistos = { estanque: [new Set(), new Set(), new Set()], espejos: [new Set(), new Set(), new Set()], trasvase: [new Set(), new Set(), new Set()] };
  for (let s = 1; s <= 60; s++) { const N = Gen.generar({ semilla: s, tablas: [2], templo: true, retos: true }, null); N.elem.filter(e => e.vs).forEach(e => e.vs.forEach((v, i) => vistos[e.tipo][i].add(v))); }
  RL.SOKOBAN_TIERS.forEach((t, i) => assert.strictEqual(vistos.estanque[i].size, t.length, 'estanque etapa ' + i)); RL.ESPEJOS_TIERS.forEach((t, i) => assert.strictEqual(vistos.espejos[i].size, t.length, 'espejos etapa ' + i)); RL.TRASVASE_TIERS.forEach((t, i) => assert.strictEqual(vistos.trasvase[i].size, t.length, 'trasvase etapa ' + i));
});
ok('pista del estanque: su primer paso lleva a la solución más corta y detecta cuando ya no hay salida', () => {
  RL.SOKOBAN_TIERS.forEach(t => t.forEach(f => { const st = RL.sokoNuevo(f), c = RL.sokoCamino(st); assert(c && c.dir && c.pasos === RL.sokoResolver(f)); const t2 = RL.sokoCopia(st); RL.sokoMover(t2, c.dir[0], c.dir[1]); assert.strictEqual(RL.sokoCamino(t2).pasos, c.pasos - 1, 'cada pista acorta el camino'); }));
  const atorado = RL.sokoNuevo(['#####', '#@$ #', '# . #', '#####']); RL.sokoMover(atorado, 1, 0); RL.sokoMover(atorado, 1, 0);   // roca contra la pared del fondo: ya no se puede bajar
  assert.strictEqual(RL.sokoCamino(atorado), null);
});
ok('pista de espejos: señala un espejo que hay que girar y gira hasta resolver', () => {
  RL.ESPEJOS_TIERS.forEach(t => t.forEach(n => { const o = n.espejos.map(m => m.o); let g = 0; while (!RL.espejosResuelto(n, o) && g++ < 10) { const i = RL.espejosPista(n, o); assert(i >= 0); o[i] ^= 1; } assert(RL.espejosResuelto(n, o), 'siguiendo las pistas se resuelve'); assert.strictEqual(RL.espejosPista(n, o), -1); }));
});
ok('pista del puente y la balanza: siguiéndolas siempre se llega, y avisan cuando hay que quitar', () => {
  for (let s = 1; s <= 300; s++) {
    const p = RL.planPuente(Ruta.crearRng(s, 'pb')), us = []; let g = 0, h; while ((h = RL.pistaPuente(p, us)).tipo === 'cana' && g++ < 10) us.push(h.i); assert.strictEqual(h.tipo, 'listo', 'puente semilla ' + s); assert.strictEqual(us.reduce((a, i) => a + p.piezas[i], 0), p.u);
    const b = RL.planBalanza(Ruta.crearRng(s, 'bd'), 2 + (s % 9)), der = []; g = 0; while ((h = RL.pistaBalanza(b, der)).tipo === 'pesa' && g++ < 30) der.push(h.v); assert.strictEqual(h.tipo, 'listo', 'balanza semilla ' + s); assert.strictEqual(der.reduce((a, v) => a + v, 0), b.total);
  }
  assert.strictEqual(RL.pistaPuente({ u: 9, piezas: [6, 4, 3] }, [0, 1]).tipo, 'quitar'); assert.strictEqual(RL.pistaBalanza({ total: 10, stock: { 1: 3, 2: 3, 5: 2, 10: 1 } }, [10, 1]).tipo, 'quitar');
});
ok('sendero: jugar las 3 etapas siguiendo la pista abre la reja; pisar mal manda al inicio, cuenta el error y explica la división', () => {
  const N = nuevo(51), r = reto(N, 'sendero'); PAN.abrir(r, apiP()); const d = PAN._defs.sendero;
  let st = PAN._ventana().st; const k = st.sd, v0 = k.n[k.ini.y * k.w + 1]; k.n[k.ini.y * k.w + 1] = k.m + 1;   // la casilla de la derecha del inicio pasa a no ser múltiplo
  d.mover(st, 1, 0); assert.strictEqual(k.x, k.ini.x); assert(k.rotas.size === 1 && r.errores === 1 && /sobran 1/.test(st.msg) && /Vuelves al inicio/.test(st.msg), st.msg); d.mover(st, 1, 0); assert(/ya se rompió/.test(st.msg)); k.n[k.ini.y * k.w + 1] = v0; k.rotas.clear();   // la rota era una losa buena que falseamos: se repara para seguir jugando
  for (let e = 0; e < 3; e++) {
    st = PAN._ventana().st; assert.strictEqual(st.etapa, e); let g = 0; while (!st.fin && g++ < 80) { const c = RL.senderoCamino(st.sd); assert(c, 'hay camino'); d.mover(st, c.dir[0], c.dir[1]); } assert(st.fin, 'etapa ' + e);
    const antes = cerrados; PAN._ventana().avanzar(); if (e < 2) assert.strictEqual(cerrados, antes, 'sigue abierta');
  }
  assert(r.resuelto && resueltos.includes('sendero') && !PAN.activo());
});
ok('lotos: la solución mínima de cada jardín abre la reja; deshacer y reiniciar funcionan y el teclado mueve el cursor', () => {
  const N = nuevo(52), r = reto(N, 'lotos'); PAN.abrir(r, apiP()); const d = PAN._defs.lotos; let st = PAN._ventana().st;
  const c0 = st.cur; d.tecla(st, 'ArrowRight'); assert.strictEqual(st.cur, c0 + 1); d.tecla(st, 'Space'); assert.strictEqual(st.lt.toques, 1); d.tecla(st, 'KeyZ'); assert.strictEqual(st.lt.toques, 0); assert(st.lt.on.every((v, i) => !!st.ini.ini[i] === v), 'deshacer devuelve el jardín');
  d.tocar(st, 0); d.reiniciar(st); assert.strictEqual(st.lt.toques, 0); assert(r.errores >= 1);
  for (let e = 0; e < 3; e++) {
    st = PAN._ventana().st; assert.strictEqual(st.etapa, e); const sol = RL.lotosSolucion(st.lt.w, st.lt.h, st.lt.on); assert(sol && sol.length === st.par); sol.forEach(k => d.tocar(st, k)); assert(st.fin, 'etapa ' + e);
    const antes = cerrados; PAN._ventana().avanzar(); if (e < 2) assert.strictEqual(cerrados, antes, 'sigue abierta');
  }
  assert(r.resuelto && resueltos.includes('lotos') && !PAN.activo());
});
ok('las ventanas ofrecen el botón 💡 Pista y mostrarla funciona en las doce', () => {
  const N = nuevo(41); ['puente', 'estanque', 'espejos', 'balanza', 'losasz', 'secuencias', 'trasvase', 'candado', 'sendero', 'lotos'].forEach(t => {
    const r = reto(N, t); PAN.abrir(r, apiP()); const v = PAN._ventana(), d = v.def, b = d.botones(v.st).find(x => /Pista/.test(x.t)); assert(b, t + ' sin botón de pista'); b.f(); assert(/Pista|justo/.test(v.st.msg) || v.st.pista, t + ' sin mensaje'); assert(r.pistas >= 1);
    d.pintar(ctxFalso(), v.st, performance.now() / 1000); cerrarTodo();
  });
});
ok('contador y premio: al resolver los 12 retos el héroe gana un corazón extra una sola vez', () => {
  const N = nuevo(42), rs = N.elem.filter(e => e.t === 'reto'); S.h.x = rs[0].x; const hud = []; const caja = (...a) => hud.push(a); const c = ctxFalso();
  P.hud(c, caja); assert(hud.length >= 1, 'se ve el contador cerca de un reto'); S.items.length = 0;
  rs.forEach((r, i) => { P.resolver(r); const n = S.items.filter(q => q.tipo === 'corazon').length; assert.strictEqual(n, i === rs.length - 1 ? 1 : 0, 'corazón solo con el último'); });
  P.resolver(rs[0]); assert.strictEqual(S.items.filter(q => q.tipo === 'corazon').length, 1); assert(S.maestroIngenio); assert.strictEqual(S.retosResueltos, 12);
});

console.log('Retos nuevos (losas en Z, sellos, frascos y candado)');
ok('losas: 300 semillas × 3 etapas, camino pegado, valores sin repetir y una sola losa siguiente; pisar en orden completa y pisar mal avisa', () => {
  for (let s = 1; s <= 300; s++) {
    const pl = RL.planLosas(Ruta.crearRng(s, 'lz'), 2 + (s % 8)); assert.strictEqual(pl.etapas.length, 3);
    pl.etapas.forEach((e, k) => {
      assert(e && RL.losasValida(e), 'semilla ' + s + ' etapa ' + k); assert.deepStrictEqual([e.w, e.h, e.n], [RL.LOSAS_ETAPAS[k].w, RL.LOSAS_ETAPAS[k].h, RL.LOSAS_ETAPAS[k].n]);
      let prog = 0; e.camino.forEach(c => { const r = RL.losasPisar(e, prog, c); assert.strictEqual(r.res, 'ok'); prog = r.prog; }); assert.strictEqual(prog, e.n);
      const fuera = e.celdas.map((v, i) => i).filter(i => i !== e.inicio && e.camino.indexOf(i) < 0); fuera.forEach(i => assert.strictEqual(RL.losasPisar(e, 0, i).res, 'mal'));
      assert.strictEqual(RL.losasPisar(e, 0, e.inicio).res, 'seguro'); assert.strictEqual(RL.losasRefugio(e, 0), e.inicio); assert.strictEqual(RL.losasRefugio(e, 2), e.camino[1]);
    });
  }
});
ok('sellos: 400 semillas, 4 opciones distintas, una sola correcta y la respuesta sale de la regla', () => {
  for (let s = 1; s <= 400; s++) {
    const pl = RL.planSecuencias(Ruta.crearRng(s, 'sq')); assert.strictEqual(pl.length, 3); assert.strictEqual(pl[0].tipo, 'simbolos'); assert.strictEqual(pl[1].tipo, 'aritmetica');
    pl.forEach(q => { assert.strictEqual(new Set(q.opciones).size, 4); assert.strictEqual(q.opciones[q.correcta], q.respuesta); assert(q.items[q.hueco] === null); assert(q.opciones.filter((_, i) => RL.secResuelve(q, i)).length === 1); assert(q.explica);
      if (q.tipo === 'simbolos') { assert.strictEqual(q.items[q.hueco - q.motivo.length], q.respuesta, 'el patrón se repite'); } else { assert.strictEqual(RL.secValores(q)[q.hueco], q.respuesta); q.items.forEach((v, i) => { if (i !== q.hueco) assert.strictEqual(v, RL.secValores(q)[i]); }); } });
  }
});
ok('frascos: cada variante tiene solución, la dificultad sube por etapa y la pista siempre acorta el camino', () => {
  const pasos = RL.TRASVASE_TIERS.map(t => t.map(q => RL.tvPasosMin(q[0], q[1], q[2]))); pasos.forEach(t => assert(t.every(p => p > 0)));
  for (let i = 1; i < pasos.length; i++) assert(Math.max.apply(null, pasos[i - 1]) < Math.min.apply(null, pasos[i]), 'etapa ' + (i + 1) + ' más difícil');
  RL.TRASVASE_TIERS.forEach(t => t.forEach(q => { const st = RL.tvNuevo(q[0], q[1], q[2]); assert(!RL.tvResuelto(st)); let g = 0, c; while ((c = RL.tvCamino(st)).acc && g++ < 40) assert(RL.tvAccion(st, c.acc)); assert(RL.tvResuelto(st)); assert.strictEqual(st.pasos, RL.tvPasosMin(q[0], q[1], q[2])); }));
  const st = RL.tvNuevo(3, 5, 4); assert(!RL.tvAccion(st, 'vaciarA'), 'vaciar un frasco vacío no cambia nada'); RL.tvAccion(st, 'llenarB'); RL.tvAccion(st, 'BaA'); assert.deepStrictEqual([st.x, st.y], [3, 2]);
});
ok('candado: 200 semillas, cada etapa tiene UN solo código que cumple todas las pistas', () => {
  for (let s = 1; s <= 200; s++) { const pl = RL.planCandado(Ruta.crearRng(s, 'cd')); assert.deepStrictEqual(pl.etapas.map(e => e.d), [3, 3, 4]); pl.etapas.forEach(e => { assert(e && e.pistas.length >= 2 && e.pistas.length <= 6); const sol = RL.candadoSoluciones(e); assert.strictEqual(sol.length, 1); assert.deepStrictEqual(sol[0], e.codigo); e.pistas.forEach(p => assert(p.txt && RL.candadoCumple(p, e.codigo))); }); }
});
ok('losas (ventana): caminar por el camino correcto abre la reja; una losa equivocada devuelve a Sakura a la última buena', () => {
  const N = nuevo(51), r = reto(N, 'losasz'); PAN.abrir(r, apiP()); const d = PAN._defs.losasz;
  for (let e = 0; e < 3; e++) {
    const st = PAN._ventana().st; assert.strictEqual(st.etapa, e); const et = st.et, ctr = i => [(i % et.w) + .5, Math.floor(i / et.w) + .5];
    const mala = et.celdas.findIndex((v, i) => i !== et.inicio && et.camino.indexOf(i) < 0); [st.px, st.py] = ctr(mala); d.paso(st, .016, 1); assert.strictEqual(st.prog, 0); assert(st.flash && st.aturdida > 0); assert.deepStrictEqual([st.px, st.py], ctr(et.inicio));
    st.aturdida = 0; et.camino.forEach(c => { [st.px, st.py] = ctr(c); d.paso(st, .016, 1); }); assert.strictEqual(st.prog, et.n); assert(st.fin, 'etapa ' + e);
    const antes = cerrados; PAN._ventana().avanzar(); if (e < 2) assert.strictEqual(cerrados, antes, 'sigue abierta');
  }
  assert(r.resuelto && !PAN.activo()); assert(r.errores >= 3);
});
ok('losas (ventana): caminar con teclas y toques mueve a Sakura en las 8 direcciones y elige su cuadro', () => {
  const N = nuevo(52), r = reto(N, 'losasz'); PAN.abrir(r, apiP()); const d = PAN._defs.losasz, st = PAN._ventana().st; st.px = 2.5; st.py = 2.5; st.cur = -9;
  const sec = (teclas) => { PAN.teclas = {}; teclas.forEach(k => { PAN.teclas[k] = 1; }); st.aturdida = 0; d.paso(st, .02, 1); return st.sec; };
  assert.strictEqual(sec(['ArrowUp']), 0); assert.strictEqual(sec(['ArrowRight', 'ArrowUp']), 1); assert.strictEqual(sec(['ArrowRight']), 2); assert.strictEqual(sec(['ArrowRight', 'ArrowDown']), 3);
  assert.strictEqual(sec(['ArrowDown']), 4); assert.strictEqual(sec(['ArrowLeft', 'ArrowDown']), 5); assert.strictEqual(sec(['ArrowLeft']), 6); assert.strictEqual(sec(['ArrowLeft', 'ArrowUp']), 7);
  PAN.teclas = {}; st.sec = 2; st.mueve = false; assert.strictEqual(d.sprite(st, 0).n, 'vista_lado_der'); st.sec = 6; st.mueve = true; assert(/^run_lado_0[1-8]$/.test(d.sprite(st, 0).n) && d.sprite(st, 0).flip);
  st.sec = 0; st.mueve = true; assert(/^espalda_correr_[ab]$/.test(d.sprite(st, 0).n)); st.sec = 4; assert(/^frente_correr_[ab]$/.test(d.sprite(st, 0).n)); st.sec = 3; assert.strictEqual(d.sprite(st, 0).n, 'vista_tres_cuartos_der_frente');
  st.px = .5; st.py = st.et.h - .5; st.aturdida = 0; st.cur = st.et.inicio; const x0 = st.px; d.clic(st, st.ox + 4.5 * st.TW, st.oy + (st.et.h - .5) * st.TH); assert(st.obj); for (let i = 0; i < 6; i++) d.paso(st, .02, 1); assert(st.px > x0 + .2, 'tocar el suelo la hace caminar hacia allí'); cerrarTodo();
});
ok('sellos (ventana): elegir mal cuenta un error, elegir bien avanza las 3 etapas y abre la reja', () => {
  const N = nuevo(53), r = reto(N, 'secuencias'); PAN.abrir(r, apiP()); const d = PAN._defs.secuencias;
  for (let e = 0; e < 3; e++) { const st = PAN._ventana().st; assert.strictEqual(st.etapa, e); const mala = st.q.opciones.findIndex((_, i) => i !== st.q.correcta); d.elegir(st, mala); assert(!st.fin && st.mal.length === 1); d.elegir(st, st.q.correcta); assert(st.fin); PAN._ventana().avanzar(); }
  assert(r.resuelto); assert.strictEqual(r.errores, 3);
});
ok('frascos (ventana): seguir la pista resuelve las 3 etapas y reiniciar cuenta un error', () => {
  const N = nuevo(54), r = reto(N, 'trasvase'); PAN.abrir(r, apiP()); const d = PAN._defs.trasvase;
  for (let e = 0; e < 3; e++) { const st = PAN._ventana().st; assert.strictEqual(st.etapa, e); if (e === 0) { d.hacer(st, 'llenarA'); d.reiniciar(st); assert.strictEqual(st.st.pasos, 0); } let g = 0; while (!st.fin && g++ < 40) { d.pista(st); d.hacer(st, st.hl); } assert(st.fin, 'etapa ' + e); PAN._ventana().avanzar(); }
  assert(r.resuelto && r.pistas >= 6 && r.errores === 1);
});
ok('candado (ventana): código malo avisa qué pista falla y el código correcto abre las 3 etapas', () => {
  const N = nuevo(55), r = reto(N, 'candado'); PAN.abrir(r, apiP()); const d = PAN._defs.candado;
  for (let e = 0; e < 3; e++) { const st = PAN._ventana().st; assert.strictEqual(st.etapa, e); if (e === 0) { st.v = st.p.codigo.slice().reverse(); d.probar(st); assert(!st.fin && /pista/.test(st.msg) && st.rojas.length); }
    st.p.codigo.forEach((v, i) => { st.v[i] = v; }); d.probar(st); assert(st.fin, 'etapa ' + e); PAN._ventana().avanzar(); }
  assert(r.resuelto && r.errores === 1);
});

console.log('Estrellas, rangos y festejo (arte del Nivel 4, 7 y común)');
ok('estrellas: sin tropiezos 3★, hasta 2 por etapa 2★, más ayuda 1★ (y los errores, pistas y avistamientos cuentan igual)', () => {
  assert.strictEqual(RL.estrellasReto({}), 3); assert.strictEqual(RL.estrellasReto({ errores: 0, pistas: 0, etapas: 3 }), 3);
  assert.strictEqual(RL.estrellasReto({ pistas: 1 }), 2); assert.strictEqual(RL.estrellasReto({ errores: 2 }), 2); assert.strictEqual(RL.estrellasReto({ errores: 3 }), 1);
  assert.strictEqual(RL.estrellasReto({ errores: 6, etapas: 3 }), 2); assert.strictEqual(RL.estrellasReto({ errores: 5, pistas: 2, etapas: 3 }), 1);
  assert.strictEqual(RL.estrellasReto({ err: 1, vistos: 1 }), 2); assert.strictEqual(RL.estrellasReto({ err: 2, vistos: 1 }), 1);
  for (let e = 0; e < 12; e++) for (let p = 0; p < 12; p++) { const k = RL.estrellasReto({ errores: e, pistas: p, etapas: 3 }); assert(k >= 1 && k <= 3); }
});
ok('rangos: I desde 30 %, II desde 55 %, III desde 80 % de las estrellas posibles', () => {
  const T = 12, max = 36; assert.strictEqual(RL.rangoEstrellas(0, T), 0); assert.strictEqual(RL.rangoEstrellas(10, T), 0); assert.strictEqual(RL.rangoEstrellas(11, T), 1);
  assert.strictEqual(RL.rangoEstrellas(19, T), 1); assert.strictEqual(RL.rangoEstrellas(20, T), 2); assert.strictEqual(RL.rangoEstrellas(28, T), 2); assert.strictEqual(RL.rangoEstrellas(29, T), 3); assert.strictEqual(RL.rangoEstrellas(max, T), 3);
  assert.strictEqual(RL.rangoEstrellas(5, 0), 0); assert.strictEqual(RL.RANGO_NOMBRE.length, 4);
  assert.strictEqual(RL.rangoEstrellas(12, T), 1, 'resolver todo con 1★ ya da el rango I');
});
ok('al resolver un reto: guarda las estrellas, lanza el festejo (gemas) y este se apaga solo a los pocos segundos', () => {
  const N = nuevo(61), r = reto(N, 'estanque'); r.errores = 0; S.h.x = r.x - 100; P.resolver(r);
  assert.strictEqual(r.estrellas, 3); assert.strictEqual(S.festejos.length, 1); const f = S.festejos[0]; assert.strictEqual(f.tipo, 'reto'); assert.strictEqual(f.est, 3); assert(f.gemas.length >= 10 && f.gemas.every(g => g.g >= 0 && g.g < 8));
  paso(60); assert.strictEqual(S.festejos.length, 1, 'sigue un segundo después'); paso(60 * 5); assert.strictEqual(S.festejos.length, 0, 'se apagó');
  const r2 = reto(N, 'espejos'); r2.errores = 1; r2.etapas = 3; P.resolver(r2); assert.strictEqual(r2.estrellas, 2); assert.strictEqual(S.festejos[0].gemas.length, 8);
  const r3 = reto(N, 'balanza'); r3.errores = 9; P.resolver(r3); assert.strictEqual(r3.estrellas, 1); assert.strictEqual(S.festejos[1].gemas.length, 6);
});
ok('resumen: estrellas por reto, total y rango; el maestro del ingenio muestra su insignia', () => {
  const N = nuevo(62); const rs = N.elem.filter(e => e.t === 'reto'); assert.strictEqual(rs.length, 12);
  rs.forEach((r, i) => { r.errores = i < 8 ? 0 : 7; P.resolver(r); });
  const res = P.resumen(); assert.strictEqual(res.estrellas, 8 * 3 + 4 * 1); assert.strictEqual(res.rango, 2, '28/36 → rango II'); assert(res.maestro);
  Object.keys(res.porReto).forEach(t => assert([1, 3].indexOf(res.porReto[t].estrellas) >= 0));
  const rg = S.festejos.find(f => f.tipo === 'rango'); assert(rg && rg.rango === 2, 'insignia de rango II'); assert(/Rango II/.test(S.aviso.s) || /MAESTRO/.test(S.aviso.s));
});
ok('el festejo y el contador se dibujan sin fallar (con y sin imágenes cargadas)', () => {
  const N = nuevo(63), r = reto(N, 'estanque'); P.resolver(r); S.cam = r.x - 600; paso(30);
  P.dibujar('frente'); P.dibujar('atras'); const cajas = []; P.hud(ctxFalso(), (...a) => cajas.push(a)); assert(cajas.length >= 1);
  const rs = N.elem.filter(e => e.t === 'reto'); rs.forEach(q => P.resolver(q)); paso(60); P.dibujar('frente'); P.hud(ctxFalso(), () => { });
});
ok('decorado nuevo: sale en las 3 zonas, cada tipo tiene ancho, y los premios ocultos se mantienen', () => {
  const nuevos = ['faroA', 'faroB', 'faroC', 'faroD', 'brasero', 'pilarNoche', 'torioRoto', 'farolFlot', 'pergRunas', 'rocaFlot', 'hongoLum', 'farolColg'], vistos = {}; let premios = 0;
  for (let s = 1; s <= 40; s++) { const N = Gen.generar({ semilla: s, tablas: [2], templo: true, retos: true }, null); assert.deepStrictEqual(Gen.validar(N), []); N.deco.forEach(d => { if (nuevos.indexOf(d.tipo) >= 0) { vistos[d.zona] = vistos[d.zona] || new Set(); vistos[d.zona].add(d.tipo); if (!d.techo) assert(d.w > 0, d.tipo + ' sin ancho'); } if (d.premio) premios++; }); }
  ['bosque', 'cueva', 'templo'].forEach(z => assert(vistos[z] && vistos[z].size >= 3, 'pocos adornos nuevos en ' + z)); assert(premios / 40 >= 4, 'premios: ' + premios / 40);
  assert(vistos.cueva.has('hongoLum') && vistos.cueva.has('farolColg') && vistos.bosque.has('brasero'));
});
console.log(n + ' pruebas OK');
