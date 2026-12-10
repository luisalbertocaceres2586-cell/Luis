// Nivel 5 (engine/nivel5/nucleo.js): física básica y, sobre todo, que el nivel SE PUEDE TERMINAR y que los retos no tienen atajos.
// Un «bot» prueba muchas combinaciones de carrera/salto/doble salto desde cada plataforma, en las 4 vistas, y arma el grafo de lo alcanzable.
const assert = require('assert'), path = require('path');
const N = require(path.join(__dirname, '..', 'engine', 'nivel5', 'nucleo.js'));
const DT = 1 / 60, seed = () => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

/* --- física básica --- */
{
  const W = N.crear({ rng: seed() });
  for (let i = 0; i < 60; i++) W.step(DT);
  assert(W.p.gr && Math.abs(W.p.y) < 1e-6, 'empieza de pie en el suelo');
  W.k.r = 1; for (let i = 0; i < 30; i++) W.step(DT); assert(W.p.x > -2 + 3, 'camina a la derecha');
  W.k.r = 0; W.k.j = 1; W.press(); let max = 0; for (let i = 0; i < 90; i++) { W.step(DT); max = Math.max(max, W.p.y); }
  assert(max > 2.6 && max < 3.4, 'salto simple ~3 de alto, fue ' + max);
  const W2 = N.crear({ rng: seed() }); W2.k.j = 1; W2.press(); for (let i = 0; i < 20; i++) W2.step(DT); W2.press(); let m2 = 0; for (let i = 0; i < 120; i++) { W2.step(DT); m2 = Math.max(m2, W2.p.y); }
  assert(m2 > max + 1.5, 'el doble salto llega más alto: ' + m2 + ' vs ' + max);
  const W3 = N.crear({ rng: seed() }); W3.rot(1); const v = W3.view; for (let i = 0; i < 40; i++) W3.step(DT); assert(v === 1 && W3.rotT <= 0, 'gira la vista y termina de girar');
  const W4 = N.crear({ rng: seed() }); W4.place(W4.byId.b1, 0, 0); const y0 = W4.p.y; W4.rot(1); W4.step(DT * 10); assert.strictEqual(W4.p.y, y0, 'al girar el tiempo se detiene');
}

/* --- bot de alcance --- */
function pruebas(opts) {
  const W = N.crear(Object.assign({ rng: seed(), noHurt: true, noMove: true }, opts));
  const q0 = W.PL, ids = q0.map(q => q.id), edges = {};
  // una posición de salida «dentro» de una pared cerrada (compuerta o piedra) no es alcanzable en el juego: se descarta
  const dentro = (q, hOff, view) => { W.place(q, hOff, view); const h = W.H(W.p.x, W.p.z), d = W.D(W.p.x, W.p.z);
    return W.PL.some(r => r !== q && W.act(r) && r.top > q.top + .3 && r.top - r.th < q.top + 2.2 && (() => { const e = W.ext(r); return h + .4 > e[0] && h - .4 < e[1] && d > e[2] - .3 && d < e[3] + .3; })()); };
  const sim = (q, hOff, view, dir, runT, kind, delay, air) => {
    if (dentro(q, hOff, view)) return null;
    W.place(q, hOff, view); W.hearts = 3; W.k.l = W.k.r = W.k.j = 0; W.p.dir = dir || 1;
    let t = 0, jumped = false, j2 = false, jt = 0;
    for (let i = 0; i < 60 * 4.5; i++, t += DT) {
      if (dir > 0) { W.k.r = 1; W.k.l = 0; } else if (dir < 0) { W.k.l = 1; W.k.r = 0; } else { W.k.l = W.k.r = 0; }
      if (!jumped && t >= runT) { if (kind === 'walk') { /* solo camina */ } else { W.k.j = 1; W.press(); jumped = true; jt = t; } }
      if (jumped && kind === 'cut' && t - jt > .12) W.k.j = 0;
      if (jumped && (kind === 'dbl' || kind === 'dblcut') && !j2 && t - jt >= delay) { W.press(); j2 = true; }
      if (jumped && air && t - jt > air) { W.k.l = W.k.r = 0; }
      W.step(DT);
      if (W.p.gr && W.p.on && W.p.on !== q && (jumped || kind === 'walk')) return W.p.on.id;
      if (W.p.y < -17 || W.p.vy === 0 && W.p.on === null && W.p.y < -16) return null;
    }
    return null;
  };
  for (const q of q0) {
    if (q.gate || q.brk) continue;
    for (let view = 0; view < 4; view++) for (const hOff of [-1, 0, 1]) {
      const e = W.ext(q), half = (e[1] - e[0]) / 2 - .6, off = hOff * Math.max(0, half);
      for (const dir of [-1, 0, 1]) for (const runT of [0, .2, .5]) {
        for (const [kind, delay] of [['walk', 0], ['hold', 0], ['cut', 0], ['dbl', .25], ['dbl', .5]]) for (const air of [0, .5]) {
          if (kind === 'walk' && (runT > 0 || air)) continue;
          const r = sim(q, off, view, dir, runT, kind, delay, air);
          if (r) { const k = q.id + '>' + r; (edges[k] = edges[k] || new Set()).add(view); }
        }
      }
    }
  }
  const adj = {}; for (const k in edges) { const [a, b] = k.split('>'); (adj[a] = adj[a] || []).push(b); }
  const seen = new Set(['a0']), todo = ['a0']; while (todo.length) { const a = todo.pop(); for (const b of adj[a] || []) if (!seen.has(b)) { seen.add(b); todo.push(b); } }
  return { edges, seen, W };
}

const abierto = process.env.N5_ONLY_CLOSED ? null : pruebas({ openAll: true });
if (process.env.N5_STONE) { const r = pruebas({ openGates: true }); for (const k in r.edges) if (/>(e1|e2|d2)$/.test(k)) console.log(k, [...r.edges[k]].join('')); console.log([...r.seen].join(',')); process.exit(0); }
const cerrado = pruebas({});
const sinRomper = process.env.N5_ONLY_CLOSED ? null : pruebas({ openGates: true });
if (process.env.N5_VERBOSE && abierto) { for (const k in abierto.edges) console.log(k, [...abierto.edges[k]].join('')); }
if (process.env.N5_ONLY_CLOSED) { for (const k in cerrado.edges) { const [a,b]=k.split('>'); console.log(k,[...cerrado.edges[k]].join('')); } console.log('seen',[...cerrado.seen].join(',')); process.exit(0); }
const meta = abierto.W.PL.find(q => q.goal).id;
assert(abierto.seen.has(meta), 'con las compuertas abiertas se llega a la meta. Alcanzado: ' + [...abierto.seen].join(','));
for (const q of abierto.W.PL) if (!q.gate && !q.brk && !q.crumble) assert(abierto.seen.has(q.id), 'plataforma inalcanzable: ' + q.id);
// reto 1: b1→b2 solo se cruza girando la vista
const e12 = abierto.edges['b1>b2'] ? [...abierto.edges['b1>b2']] : [];
assert(e12.length && e12.every(v => v % 2 === 1), 'b1→b2 solo con la vista girada (vistas 1/3), salió: ' + e12.join());
// los retos no se saltan: con las compuertas cerradas no se llega a lo que está detrás
for (const id of ['c1', 'd2', 'f2']) assert(!cerrado.seen.has(id), 'atajo detectado: se llega a ' + id + ' sin abrir la compuerta');
assert(cerrado.seen.has('b2'), 'b2 (orbe 1) se alcanza girando la vista');
// la piedra agrietada s1 es obligatoria: aun con las compuertas abiertas, sin romperla no se llega a la torre ni al jefe
for (const id of ['e1', 'e6', 'f2']) assert(!sinRomper.seen.has(id), 'atajo: se llega a ' + id + ' sin romper la piedra s1');
assert(sinRomper.seen.has('d2'), 'con las compuertas abiertas se llega hasta d2');
console.log('nivel5 OK · alcanzables con compuertas abiertas:', abierto.seen.size, '· sin abrir:', [...cerrado.seen].join(','));
