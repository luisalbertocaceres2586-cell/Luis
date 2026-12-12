/* Generador/verificador de salas con el CRISTAL FRÁGIL (F) y las GEMAS DE CIELO (*) del Mundo 4.
   Mismo método que n4-generar-piezas.js: mapas al azar (con semilla) y se queda con los que tienen solución razonable,
   obligan a girar, tienen un camino SIN losas equivocadas, y donde el cristal frágil es IMPRESCINDIBLE y se ROMPE de verdad en la solución.
   Después coloca las gemas bonus en casillas que cuestan unos pasos extra (opcionales pero que valen la pena).
   Uso:  node tools/n4-generar-cristal.js <suelo|martillo|reto> [semilla] [cuántas] [máx. giros] */
const L = require('../engine/nivel4/logica.js');
function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const mode = process.argv[2] || 'suelo', seed0 = +process.argv[3] || 1, quedan = +process.argv[4] || 3, maxG = +process.argv[5] || 9;
const PERF = {
  suelo:   { min: 10, max: 30, paredes: [5, 9], retos: ['mult'], frag: [5, 8], tira: true, pinchos: [0, 0], cajas: 0 },
  martillo:{ min: 14, max: 38, paredes: [6, 10], retos: ['mult'], frag: [3, 6], tira: true, pinchos: [1, 2], cajas: 1 },
  reto:    { min: 16, max: 44, paredes: [6, 10], retos: ['mult', 'sec'], frag: [3, 6], tira: true, pinchos: [0, 1], cajas: 1, moviles: [1, 1] }
};
const P = PERF[mode];
function gen(rnd) {
  const R = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const m = []; for (let y = 0; y < 9; y++) { m.push([]); for (let x = 0; x < 9; x++) m[y].push(x == 0 || y == 0 || x == 8 || y == 8 ? '#' : '.'); }
  const libre = () => { for (let i = 0; i < 200; i++) { const x = R(1, 7), y = R(1, 7); if (m[y][x] === '.') return [x, y]; } return null; };
  const put = c => { const q = libre(); if (!q) return null; m[q[1]][q[0]] = c; return q; };
  const nw = R(P.paredes[0], P.paredes[1]);
  for (let i = 0; i < nw; i++) { const q = libre(); if (!q) continue; let [x, y] = q; const dx = rnd() < .5, len = R(1, 3); for (let k = 0; k < len; k++) { const xx = x + (dx ? k : 0), yy = y + (dx ? 0 : k); if (xx > 7 || yy > 7) break; m[yy][xx] = '#'; } }
  // cristal frágil: una tira recta (un "suelo de cristal") de 3 a 5 casillas + algunas sueltas
  const nf = R(P.frag[0], P.frag[1]); let puestas = 0;
  if (P.tira) { const dx = rnd() < .5, len = Math.min(nf, R(3, 5)), x0 = R(1, dx ? 8 - len : 7), y0 = R(1, dx ? 7 : 8 - len); for (let k = 0; k < len; k++) { const xx = x0 + (dx ? k : 0), yy = y0 + (dx ? 0 : k); if (m[yy][xx] === '.') { m[yy][xx] = 'F'; puestas++; } } }
  for (; puestas < nf; puestas++) put('F');
  put('X'); put('H');
  const retos = []; let cr = 1;
  for (let i = 0; i < P.cajas; i++) put('B');
  if (P.retos.includes('mult')) { put('a'); put('b'); put('c'); retos.push({ tipo: 'mult', cristal: cr++, pads: { a: { ok: 1 }, b: {}, c: {} } }); }
  if (P.retos.includes('sec')) { put('p'); put('q'); put('r'); retos.push({ tipo: 'sec', cristal: cr++, orden: ['q', 'p', 'r'], pads: {} }); }
  if (P.pinchos) { const k = R(P.pinchos[0], P.pinchos[1]); for (let i = 0; i < k; i++) put('^'); }
  if (P.moviles) { const k = R(P.moviles[0], P.moviles[1]); for (let i = 0; i < k; i++) put(rnd() < .5 ? 'M' : 'N'); }
  return { mapa: m.map(r => r.join('')), retos };
}
const clon = o => JSON.parse(JSON.stringify(o));
const res = (s, t, ev, g) => L.resolver(L.crear(clon(s)), t || 90000, ev, g);
/** ¿Se rompe de verdad algún cristal durante la solución? */
function rompe(sala, sol) { const E = L.crear(clon(sala)); let rotos = 0; sol.forEach(a => { const r = L.aplicar(E, a, false); r.ev.forEach(e => { if (e.t === 'fragil' && e.n >= 2) rotos++; }); }); return rotos; }
/** Coloca 1-2 gemas en casillas libres cuyo recorrido extra (con TODAS las gemas) esté entre 3 y 11 pasos. */
function ponGemas(sala, sol, cuantas) {
  const cand = []; const m = sala.mapa.map(f => f.split(''));
  for (let y = 1; y < 8; y++) for (let x = 1; x < 8; x++) if (m[y][x] === '.') {
    const t = sala.mapa.slice(); t[y] = t[y].slice(0, x) + '*' + t[y].slice(x + 1);
    const s2 = res({ mapa: t, retos: sala.retos }, 60000, false, true); if (!s2) continue;
    const extra = s2.length - sol.length; if (extra >= 3 && extra <= 11) cand.push({ x, y, extra });
  }
  if (!cand.length) return null;
  cand.sort((a, b) => b.extra - a.extra); const out = []; const usados = [];
  for (const c of cand) { if (out.length >= cuantas) break; if (usados.some(u => Math.abs(u.x - c.x) + Math.abs(u.y - c.y) < 3)) continue; usados.push(c); out.push(c); }
  const t = sala.mapa.map(f => f.split('')); out.forEach(c => { t[c.y][c.x] = '*'; });
  const mapa = t.map(f => f.join('')); const s3 = res({ mapa, retos: sala.retos }, 80000, false, true);
  return s3 ? { mapa, retos: sala.retos, extra: s3.length - sol.length } : null;
}
let cnt = 0;
for (let s = seed0; s < seed0 + 120000 && cnt < quedan; s++) {
  const sala = gen(mulberry(s)); if (!sala) continue;
  let sol; try { sol = res(sala); } catch (e) { continue; }
  if (!sol || sol.length < P.min || sol.length > P.max) continue;
  const giros = sol.filter(a => a === 'CW' || a === 'CCW').length; if (giros < 3 || giros > maxG) continue;
  if (!res(sala, 90000, true)) continue;                                   // camino SIN losa equivocada
  if (rompe(sala, sol) < 1) continue;                                      // el cristal se rompe de verdad
  const sinF = res({ mapa: sala.mapa.map(f => f.split('F').join('#')), retos: sala.retos }); if (sinF && sinF.length <= sol.length + 2) continue;   // imprescindible
  if (P.cajas && sol.length && !res({ mapa: sala.mapa.map(f => f.split('B').join('.')), retos: sala.retos })) { /* la caja es necesaria: mejor aún */ }
  const g = ponGemas(sala, sol, mode === 'suelo' ? 1 : 2);
  console.log('// semilla ' + s + ' · ' + mode + ' · pasos ' + sol.length + ' · giros ' + giros + (g ? ' · gemas +' + g.extra + ' pasos' : ' · sin gemas'));
  console.log(JSON.stringify((g || sala).mapa)); console.log('// solución: ' + sol.join(' ')); cnt++;
}
if (!cnt) console.log('ninguna sala encontrada con esos parámetros');
