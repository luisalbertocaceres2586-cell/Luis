// Sakura del Nivel 1: arte (13 hojas × 10 cuadros) y lógica de qué pose usar. Sin navegador.
const fs = require('fs'), path = require('path'), assert = require('assert');
const raiz = path.join(__dirname, '..'), base = path.join(raiz, 'assets/characters/sakura_nivel1/');
const man = JSON.parse(fs.readFileSync(base + 'manifest.json', 'utf8'));
global.Image = class { set src(v) { this._s = v; } };
const N1exp = require('../engine/nivel1/expresion-sakura.js');

// ---- arte
const hojas = Object.keys(man.hojas);
assert.strictEqual(hojas.length, 20, 'deben ser 20 hojas');
hojas.forEach(n => {
  const h = man.hojas[n]; assert.strictEqual(h.frames.length, 10, n + ' debe tener 10 cuadros');
  assert(h.descripcion && h.titulo && h.etiquetas.length, n + ' sin descripción');
  h.frames.forEach(f => {
    assert(fs.existsSync(base + f.file), 'falta ' + f.file);
    assert(fs.existsSync(base + f.file.replace(/^frames\//, 'frames_juego/')), 'falta juego de ' + f.file);
    assert(f.w > 0 && f.h > 0 && f.ax > 0 && f.ay > 0 && f.ax < f.w && f.ay <= f.h, 'geometría rara en ' + f.file);
  });
});
assert(fs.readFileSync(base + 'manifest.js', 'utf8').startsWith('/*'), 'manifest.js');
assert(man.revision >= 2 && /const REV = (\d+)/.exec(fs.readFileSync(path.join(raiz, 'engine/nivel1/expresion-sakura.js'), 'utf8'))[1] == man.revision, 'REV del módulo = revision del manifiesto (si cambias el arte, sube las dos)');
assert(fs.readFileSync(base + 'manifest.js', 'utf8').includes('"revision":' + man.revision), 'manifest.js con la misma revisión');
assert(fs.readFileSync(path.join(raiz, 'nivel1.html'), 'utf8').includes('engine/nivel1/expresion-sakura.js'), 'nivel1.html no carga el módulo');
const desc = JSON.parse(fs.readFileSync(path.join(raiz, 'assets/descripciones.json'), 'utf8'));
hojas.forEach(n => assert(desc['assets/characters/sakura_nivel1/frames/' + n + '/' + n + '_01'], 'sin descripción en el banco: ' + n));

// ---- lógica
const mk = (o) => Object.assign({ t: 10, osc: 0, aciertos: 0, errores: 0, pergaminos: 0, ckp: [], est: [], enemigos: [], N: { gaps: [], haz: [], elem: [] }, h: { x: 500, y: 600, vx: 0, vy: 0, dir: 1, suelo: true, vida: 5 }, mod: { noche: 0 }, cam: 0 }, o);
function prep(S) { N1exp._poner(man); const E = N1exp.nuevoEstado(); N1exp._poner(man, E); return E; }
let S = mk(), E = prep(S);
// reposo normal: nada especial
assert.strictEqual(N1exp.decidir(S, S.h, 'idle', 0), null);
// antorcha al oscurecer
S = mk({ osc: .6 }); E = prep(S);
assert.strictEqual(N1exp.decidir(S, S.h, 'idle', 0).hoja, 'antorcha_idle');
S.h.vx = 90; assert.strictEqual(N1exp.decidir(S, S.h, 'walk', 0).hoja, 'antorcha_caminar');
S.h.vx = 150; assert.strictEqual(N1exp.decidir(S, S.h, 'walk', 0).hoja, 'antorcha_trote');
S.h.vx = 300; assert.strictEqual(N1exp.decidir(S, S.h, 'run', 0).hoja, 'antorcha_correr');
assert(N1exp.decidir(S, S.h, 'run', 0).llama, 'la antorcha lleva llama');
S.h.suelo = false; S.h.vy = -500; assert.strictEqual(N1exp.decidir(S, S.h, 'jump_rise', 0).hoja, 'antorcha_aire_a');
assert.strictEqual(N1exp.decidir(S, S.h, 'melee', .5).hoja, 'antorcha_ataque');
// empuje
S = mk(); E = prep(S); S.h.empuja = true; S.h.vx = 100; E.empIni = 0;
assert.strictEqual(N1exp.decidir(S, S.h, 'walk', 0).hoja, 'empujar_ciclo');
S.h.vx = 0; assert.strictEqual(N1exp.decidir(S, S.h, 'idle', 0).hoja, 'empujar_transicion');
// daño y derrota
S = mk(); E = prep(S);
assert.strictEqual(N1exp.decidir(S, S.h, 'hurt', .1).hoja, 'reaccion_dano');
assert.strictEqual(N1exp.decidir(S, S.h, 'death', .99).hoja, 'reaccion_dano');
// error → enfado; error seguido → más fuerte; acierto → alegría
S = mk(); E = prep(S); S.errores = 1; N1exp.paso(S, .016);
assert.strictEqual(N1exp.decidir(S, S.h, 'idle', 0).nombre === undefined && man.hojas.movimientos_extra.frames[N1exp.decidir(S, S.h, 'idle', 0).i].nombre, 'guardia_grito');
assert.strictEqual(N1exp.emoteActual(S).txt, '💢');
S.t += 5; S.errores = 2; N1exp.paso(S, .016); assert.strictEqual(E.racha, 2);
S.t += 5; S.errores = 3; N1exp.paso(S, .016); assert.strictEqual(E.racha, 3);
S.t += 5; S.aciertos = 1; N1exp.paso(S, .016); assert.strictEqual(E.racha, 0); assert.strictEqual(N1exp.emoteActual(S).txt, '✨');
// aburrimiento progresivo: sin tocar nada se sienta, bosteza, cabecea y se duerme
S = mk(); E = prep(S); const nombre = (d) => d && man.hojas[d.hoja].frames[d.i].nombre;
const vistos = []; for (let i = 0; i < 45 * 60; i++) { S.t += 1 / 60; N1exp.paso(S, 1 / 60); if (i % 60 === 59) vistos.push(nombre(N1exp.decidir(S, S.h, 'idle', 0))); }
assert.strictEqual(vistos[2], null, 'a los 3 s todavía normal');
assert.strictEqual(vistos[6], 'mira_arriba'); assert.strictEqual(vistos[10], 'piensa'); assert.strictEqual(vistos[12], 'encoge_hombros');
assert.strictEqual(vistos[16], 'sienta_abraza'); assert.strictEqual(vistos[20], 'sentada_neutral'); assert.strictEqual(vistos[24], 'aburrida_mano_mejilla'); assert.strictEqual(vistos[28], 'bosteza');
assert(['dormita_cabeza_baja', 'cabecea'].includes(vistos[33]), 'cabecea de sueño'); assert.strictEqual(vistos[41], 'durmiendo_acostada');
assert.strictEqual(N1exp.emoteActual(S).txt, '💤');
// despierta: se levanta, se vuelve hacia la cámara y se enoja; el juego la deja quieta 1,6 s
S.h.vx = 200; N1exp.paso(S, .016); assert.strictEqual(E.ti, 0, 'al moverse se acaba el aburrimiento');
assert(N1exp.congelada(S), 'congelada al despertar'); S.h.vx = 0;
S.t += .1; assert.strictEqual(nombre(N1exp.decidir(S, S.h, 'idle', 0)), 'apoya_manos_levantarse');
S.t += .5; assert.strictEqual(nombre(N1exp.decidir(S, S.h, 'idle', 0)), 'se_levanta');
S.t += .4; assert.strictEqual(nombre(N1exp.decidir(S, S.h, 'idle', 0)), 'brava_senala');
S.t += .4; assert.strictEqual(nombre(N1exp.decidir(S, S.h, 'idle', 0)), 'brazos_cruzados');
S.t += .5; assert(!N1exp.congelada(S), 'se descongela'); assert.strictEqual(N1exp.decidir(S, S.h, 'idle', 0), null);
// si solo estuvo sentada (sin dormir): se levanta rápido y sin congelar
S = mk(); E = prep(S); for (let i = 0; i < 20 * 60; i++) { S.t += 1 / 60; N1exp.paso(S, 1 / 60); }
S.h.vx = 200; N1exp.paso(S, .016); assert(!N1exp.congelada(S)); S.h.vx = 0; assert.strictEqual(nombre(N1exp.decidir(S, S.h, 'idle', 0)), 'se_levanta');
// fallos seguidos: 2.º brava de frente, 3.º regaña, 4.º triste
S = mk(); E = prep(S);
S.errores = 1; N1exp.paso(S, .016); S.t += 30; S.errores = 2; N1exp.paso(S, .016); S.errores = 2; S.t += 1;
S = mk(); E = prep(S); S.errores = 1; S.t = 100; N1exp.paso(S, .016); S.t = 105; S.errores = 2; N1exp.paso(S, .016);
assert.strictEqual(nombre(N1exp.decidir(S, S.h, 'idle', 0)), 'brava_senala'); assert.strictEqual(E.racha, 2);
S.t = 110; S.errores = 3; N1exp.paso(S, .016); assert.strictEqual(nombre(N1exp.decidir(S, S.h, 'idle', 0)), 'regana_dedo');
S.t = 115; S.errores = 4; N1exp.paso(S, .016); assert.strictEqual(nombre(N1exp.decidir(S, S.h, 'idle', 0)), 'triste_preocupada');
// el dibujo de frente se ve solo si está parada
S = mk(); E = prep(S); S.errores = 1; S.t = 100; N1exp.paso(S, .016); S.t = 105; S.errores = 2; N1exp.paso(S, .016);
assert.strictEqual(N1exp.decidir(S, S.h, 'idle', 0).frontal, true);
// con antorcha (anochecer) también se sienta y se duerme si no se toca nada
S = mk({ osc: .6 }); E = prep(S); for (let i = 0; i < 40 * 60; i++) { S.t += 1 / 60; N1exp.paso(S, 1 / 60); }
assert.strictEqual(nombre(N1exp.decidir(S, S.h, 'idle', 0)), 'durmiendo_acostada'); assert.strictEqual(N1exp.emoteActual(S).txt, '💤');
S = mk({ osc: .6 }); E = prep(S); for (let i = 0; i < 8 * 60; i++) { S.t += 1 / 60; N1exp.paso(S, 1 / 60); }
assert(/^antorcha_/.test(N1exp.decidir(S, S.h, 'idle', 0).hoja), 'a los 8 s todavía con la antorcha');
// con antorcha: dash, deslizar, kunai, pared y planeo tienen su pose
S = mk({ osc: .6 }); E = prep(S);
assert.strictEqual(N1exp.decidir(S, S.h, 'dash', 0).hoja, 'antorcha_dash_a'); assert.strictEqual(N1exp.decidir(S, S.h, 'slide', .3).hoja, 'antorcha_dash_a');
assert.strictEqual(N1exp.decidir(S, S.h, 'kunai', .2).hoja, 'antorcha_dash_b');
['wall_grab', 'wall_slide', 'wall_climb'].forEach(n => assert.strictEqual(nombre(N1exp.decidir(S, S.h, n, 0)), 'agarra_poste'));
assert.strictEqual(N1exp.decidir(S, S.h, 'glide', 0).hoja, 'antorcha_aire_pared');
// susto ante un abismo
S = mk(); E = prep(S); S.N.gaps = [{ x0: 560, x1: 800 }]; N1exp.paso(S, .3); S.t += 1;
assert.strictEqual(E.ctx, 'abismo'); E.ti = 1; assert.strictEqual(nombre(N1exp.decidir(S, S.h, 'idle', 0)), 'susto');
// vida baja: cansada
S = mk(); E = prep(S); S.h.vida = 1; N1exp.paso(S, 1); assert(/agachada_quieta|arrodillada/.test(nombre(N1exp.decidir(S, S.h, 'idle', 0))));
// Antarez no usa esto
N1exp.iniciar({ heroeId: 'kage', t: 0 }); assert.strictEqual(N1exp._estado(), null);
// manifiesto viejo en caché (sin revisión): se vuelve a pedir con otra dirección y entonces sí carga las 20 hojas
{
  const pedidos = []; global.window = {}; global.location = { search: '' };
  global.document = { head: { appendChild: sc => { pedidos.push(sc.src); setTimeout(() => { window.SAKURA_NIVEL1 = pedidos.length === 1 ? { hojas: { antorcha_idle: { frames: [] } } } : man; sc.onload(); }, 0); } }, createElement: () => ({}) };
  N1exp.iniciar({ heroeId: 'sakura', t: 0 });
  setTimeout(() => { assert.strictEqual(pedidos.length, 2, 'pidió el manifiesto dos veces'); assert(/[?&]r=2&t=\d+/.test(pedidos[1]), 'la segunda con otra dirección');
    assert.strictEqual(Object.keys(N1exp._tabla()).length, 20, 'cargó las 20 hojas'); delete global.window; delete global.document; console.log('manifiesto viejo → reintento OK'); }, 30);
}
console.log('nivel1-sakura-expresiones OK (' + hojas.length + ' hojas)');
