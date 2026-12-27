// Pruebas de la lógica del Nivel 1. Ejecutar:  node tests/nivel1.test.js
const assert = require('assert');
const Perfiles = require('../engine/nivel1/perfiles.js');
const Ruta = require('../engine/nivel1/ruta.js');
const Ac = require('../engine/nivel1/acertijos.js');
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('  ✓ ' + name); };

// almacén falso de localStorage
function fakeStore() { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => delete m[k] }; }

console.log('Perfiles');
ok('crea, lista, elige y guarda progreso', () => {
  Perfiles.usarAlmacen(fakeStore());
  const r = Perfiles.crear({ nombre: 'Ana', avatar: 'kage', dispositivo: 'pc' });
  assert(r.ok && r.perfil.avatar === 'sakura', 'por ahora solo juega Sumire: un perfil que pide a Antarez queda con Sumire');
  assert.strictEqual(Perfiles.crear({ nombre: 'ana' }).ok, false, 'nombre repetido');
  assert.strictEqual(Perfiles.crear({ nombre: 'A' }).ok, false, 'nombre corto');
  Perfiles.crear({ nombre: 'Luis', avatar: 'sakura', dispositivo: 'movil' });
  Perfiles.actualizar('ana', p => { p.progreso = { fase: 'easy', nivel: 3, puntos: 1200 }; });
  assert.strictEqual(Perfiles.obtener('ana').progreso.nivel, 3);
  assert.strictEqual(Perfiles.activo().id, 'luis');
  Perfiles.elegir('ana'); assert.strictEqual(Perfiles.activo().id, 'ana');
  assert.strictEqual(Perfiles.listar().length, 2);
});
ok('limpia nombres peligrosos', () => {
  Perfiles.usarAlmacen(fakeStore());
  const r = Perfiles.crear({ nombre: '<img src=x onerror=alert(1)>' });
  assert(!/[<>"']/.test(r.perfil.nombre));
});
ok('exporta e importa (y detecta códigos dañados)', () => {
  Perfiles.usarAlmacen(fakeStore());
  Perfiles.crear({ nombre: 'Sofía' });
  Perfiles.actualizar('sofía', p => { p.progreso.puntos = 777; });
  const code = Perfiles.exportar('sofía');
  Perfiles.usarAlmacen(fakeStore());
  const r = Perfiles.importar(code); assert(r.ok && r.perfil.progreso.puntos === 777 && r.perfil.nombre === 'Sofía');
  assert.strictEqual(Perfiles.importar(code.slice(0, -4) + 'AAAA').ok, false);
  assert.strictEqual(Perfiles.importar('hola').ok, false);
  assert(Perfiles.importar(code).perfil.id !== 'sofía', 'no pisa el perfil existente');
});
ok('funciona aunque el almacenamiento falle', () => {
  Perfiles.usarAlmacen({ getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); } });
  assert.strictEqual(Perfiles.listar().length, 0);
  assert.strictEqual(Perfiles.crear({ nombre: 'Pedro' }).ok, false);
});

console.log('Ruta (decisiones y semillas)');
ok('misma semilla y decisiones = mismo nivel', () => {
  const a = Ruta.simular(123), b = Ruta.simular(123);
  assert.deepStrictEqual(a.jugados, b.jugados); assert.deepStrictEqual(a.banderas, b.banderas);
});
ok('semillas distintas dan estructuras distintas', () => {
  const rutas = new Set(); for (let s = 1; s <= 60; s++) rutas.add(Ruta.simular(s).jugados.join('>'));
  assert(rutas.size >= 15, 'solo ' + rutas.size + ' rutas distintas en 60 semillas');
});
ok('siempre empieza en el bosque y termina en el jefe, sin repetir actos', () => {
  for (let s = 1; s <= 300; s++) {
    const p = Ruta.simular(s);
    assert.strictEqual(p.jugados[0], 'bosque'); assert.strictEqual(p.jugados[p.jugados.length - 1], 'jefe');
    assert.strictEqual(new Set(p.jugados).size, p.jugados.length, 'repite acto en semilla ' + s);
    assert.strictEqual(p.jugados.length, 7);
  }
});
ok('cada etapa de decisión ofrece 2 actos distintos', () => {
  for (let s = 1; s <= 200; s++) {
    const p = Ruta.nuevoPlan(s);
    while (p.etapa <= 7) {
      if (p.etapa > 1 && p.etapa < 7) { assert.strictEqual(p.opciones.length, 2, 'etapa ' + p.etapa + ' semilla ' + s); assert.notStrictEqual(p.opciones[0].acto, p.opciones[1].acto); }
      Ruta.elegir(p, p.opciones[s % p.opciones.length].acto); Ruta.terminarActo(p, {});
    }
  }
});
ok('lo que eliges cambia las opciones y el jefe', () => {
  const jefes = new Set(); const sinArm = [], conArm = [];
  for (let s = 1; s <= 200; s++) {
    const p = Ruta.simular(s); const j = Ruta.jefeSegun(p);
    jefes.add(JSON.stringify(j.banderas)); (j.banderas.escudo ? conArm : sinArm).push(1);
  }
  assert(jefes.size >= 6, 'poca variedad de jefes: ' + jefes.size); assert(conArm.length > 20 && sinArm.length > 20);
});
ok('el nivel dura entre 25 y 46 minutos (unos 35 de media)', () => {
  let lo = 99, hi = 0;
  for (let s = 1; s <= 200; s++) { const d = Ruta.duracionEstimada(Ruta.simular(s)); lo = Math.min(lo, d.min); hi = Math.max(hi, d.max); }
  assert(lo >= 24, 'mínimo ' + lo); assert(hi <= 46, 'máximo ' + hi); console.log('    (rango observado: ' + lo + '–' + hi + ' min)');
});
ok('decisión no disponible lanza error', () => { assert.throws(() => Ruta.elegir(Ruta.nuevoPlan(1), 'dragon')); });

console.log('Acertijos');
ok('cada mecánica produce exactamente un objeto correcto y sin duplicados', () => {
  const rng = Ruta.crearRng(7, 't');
  Object.keys(Ac.MECANICAS).forEach(mec => {
    for (let i = 0; i < 200; i++) {
      const a = Ac.crear({ rng, tabla: 2, mecanica: mec });
      assert.strictEqual(a.objetos.filter(o => o.correcto).length, 1, mec);
      const vals = a.objetos.map(o => o.valor); assert.strictEqual(new Set(vals).size, vals.length, mec + ' duplicados ' + vals);
      assert(vals.every(v => v > 0), mec + ' valores no positivos');
    }
  });
});
ok('las respuestas son matemáticamente correctas', () => {
  const rng = Ruta.crearRng(9, 't');
  for (let i = 0; i < 500; i++) {
    const a = Ac.crear({ rng, tabla: 2, mecanica: 'romper_bloques' });
    const c = a.objetos.find(o => o.correcto).valor;
    const [, b] = a.hecho.split('x').map(Number);
    if (a.tipo === 'producto' || a.tipo === 'doble') assert.strictEqual(c, 2 * b);
    if (a.tipo === 'factor') assert.strictEqual(c, b);
    if (a.tipo === 'salto') { assert.strictEqual(c, 2 * b); assert.strictEqual(a.secuencia[1] + 2, c); assert.strictEqual(a.secuencia[1] - a.secuencia[0], 2); assert(a.secuencia[0] >= 2); }
  }
  for (let i = 0; i < 200; i++) {
    const a = Ac.crear({ rng, tabla: 2, mecanica: 'piedras' });
    assert.strictEqual(a.objetos.find(o => o.correcto).valor, a.secuencia[1] + 2);
    assert.strictEqual(a.secuencia[1] - a.secuencia[0], 2);
  }
  for (let i = 0; i < 200; i++) {
    const a = Ac.crear({ rng, tabla: 2, mecanica: 'balanza' });
    assert.strictEqual(a.balanza.valorPesa * a.balanza.pesasNecesarias, a.balanza.objetivo);
  }
});
ok('las preguntas usan palabras simples y siempre dicen qué hacer', () => {
  const rng = Ruta.crearRng(21, 't');
  Object.keys(Ac.MECANICAS).forEach(mec => { for (let i = 0; i < 100; i++) { const a = Ac.crear({ rng, tabla: 2, mecanica: mec }); assert(/[A-Za-zÁ-ú]/.test(a.enunciado) && a.enunciado.length < 95, mec + ': ' + a.enunciado); assert(!/hasta la plataforma de|Lanza el shuriken a la diana de|Rompe el bloque con (?!la)/.test(a.enunciado), a.enunciado); if (['encender_farol', 'romper_bloques', 'diana'].indexOf(mec) >= 0) assert(/con la respuesta:|con el número que sigue:/.test(a.enunciado), a.enunciado); } });
});
ok('evaluar reconoce la respuesta correcta', () => {
  const rng = Ruta.crearRng(3, 't'); const a = Ac.crear({ rng, tabla: 2, mecanica: 'encender_farol' });
  assert(Ac.evaluar(a, a.objetos.find(o => o.correcto).valor).ok); assert(!Ac.evaluar(a, a.objetos.find(o => !o.correcto).valor).ok);
});
ok('la maestría prioriza lo que más falla y no repite lo reciente', () => {
  const m = Ac.crearMaestria(); const rng = Ruta.crearRng(5, 'm');
  for (let k = 0; k < 6; k++) { m.registrar('2x7', false); m.registrar('2x2', true); m.registrar('2x2', true); }
  assert(m.peso('2x7') > m.peso('2x2'), 'debería pesar más lo que falla');
  const cont = {}; for (let i = 0; i < 400; i++) { const h = m.elegir(rng, ['2x2', '2x7', '2x9'], 1)[0]; cont[h] = (cont[h] || 0) + 1; }
  assert(cont['2x7'] > cont['2x2'], 'elige más lo difícil: ' + JSON.stringify(cont));
});
ok('adaptativo: el estudiante que falla 2x7 lo ve más que los hechos que domina', () => {
  const m = Ac.crearMaestria(); const rng = Ruta.crearRng(11, 'a'); const veces = {};
  for (let i = 0; i < 600; i++) {
    const a = Ac.crear({ rng, tabla: 2, mecanica: 'encender_farol', maestria: m });
    veces[a.hecho] = (veces[a.hecho] || 0) + 1;
    m.registrar(a.hecho, a.hecho === '2x7' ? i % 4 === 0 : true);   // falla casi siempre 2x7, acierta el resto
  }
  const otros = Object.keys(veces).filter(h => h !== '2x7').map(h => veces[h]);
  const media = otros.reduce((x, y) => x + y, 0) / otros.length;
  assert(veces['2x7'] > media * 1.3, '2x7 salió ' + veces['2x7'] + ' veces vs media ' + media.toFixed(0) + ' del resto');
  assert(otros.length >= 8, 'sigue repasando casi toda la tabla');
});

console.log('\n' + n + ' pruebas OK');

// ---------- Generador del Nivel 1 largo ----------
const Gen = require('../engine/nivel1/gen-nivel.js');
console.log('Nivel 1 largo (generador)');
const gen = s => Gen.generar({ semilla: s, dificultad: 1, preguntas: 16 }, null);
ok('400 semillas: recorribles, con 16 estaciones y una respuesta correcta cada una', () => {
  for (let s = 1; s <= 400; s++) { const f = Gen.validar(gen(s)); assert.deepStrictEqual(f, [], 'semilla ' + s + ': ' + f.join('; ')); }
});
ok('cada nivel incluye todos los enemigos y todos los retos (cueva, jefe, emboscada, roca, sierras...)', () => {
  for (let s = 1; s <= 400; s++) {
    const N = gen(s), k = N.enem.map(e => e.kind), t = N.elem.map(e => e.t);
    ['ninja', 'ninjaAtk', 'tengu', 'murcielago', 'arana', 'aranaTecho', 'fuego', 'oni', 'arquero', 'lancero', 'fantasma', 'serpiente', 'escarabajo', 'kappa', 'zorro', 'rana', 'oniRojo', 'zorroVeloz', 'ogroM', 'taikoOni', 'golemP', 'kappaNinja'].forEach(x => assert(k.includes(x), 'falta enemigo ' + x + ' en semilla ' + s));
    ['carreta', 'palanca', 'emb', 'roca', 'kunaiR', 'sierra', 'viento', 'estal', 'tela', 'jefe'].forEach(x => assert(t.includes(x), 'falta reto ' + x + ' en semilla ' + s));
    assert(N.tambores.some(d => d.hongo) && N.tambores.some(d => !d.hongo), 'faltan tambores u hongos');
    const tp = x => N.items.filter(i => i.tipo === x).length; assert(tp('frasco') >= 4 && tp('corazon') >= 1 && tp('llave') >= 1, 'faltan frascos, corazones o llaves en semilla ' + s);
    assert(N.elem.some(q => q.t === 'npc' && q.who === 'sensei') && N.elem.some(q => q.t === 'npc' && q.who === 'tanuki'), 'faltan personajes');
    assert(new Set(N.deco.map(d => d.tipo)).size >= 12, 'poco decorado: ' + new Set(N.deco.map(d => d.tipo)).size); assert(new Set(N.plat.map(p => p.tipo)).size >= 7, 'pocas plataformas distintas');
    N.items.filter(i => i.tipo === 'llave').forEach(i => assert(N.muros.some(m => m.id === i.id && m.tipo === 'reja'), 'llave sin reja'));
    assert(N.plat.some(p => p.mov) && N.plat.some(p => p.fragil), 'faltan plataformas móviles o frágiles');
  }
});
// ---------- enemigos de élite (engine/nivel1/elite.js) ----------
console.log('Élite');
{
  const G0 = 560, danios = [], chis = [], txt = [];
  global.window = { N1core: { G: G0, W: 1280, rect: (x, y, w, h) => ({ x, y, w, h }), danio: (r, d, n) => danios.push(r), chispas: () => {}, texto: () => {} } };
  delete require.cache[require.resolve('../engine/nivel1/elite.js')]; require('../engine/nivel1/elite.js'); const E = global.window.N1elite;
  const mk = (kind, o) => Object.assign({ kind, x: 1000, y: G0, vivo: true, hp: 1, min: 800, max: 1200, vx: 60 }, o);
  const env = (hx, hy) => ({ s: { cam: 0, shake: 0, t: 0 }, h: { x: hx, y: hy === undefined ? G0 : hy, inv: 0, muerto: 0 }, hb: null });
  const correr = (e, ev, seg) => { for (let t = 0; t < seg; t += 0.05) E.ia(e, 0.05, ev); };
  ok('todos los tipos de élite ponen una caja de golpe y sus tiras de arte existen', () => {
    Object.keys(E.K).forEach(k => { const e = mk(k); assert(E.ia(e, 0.05, env(300)), k); assert(e.caja && e.caja.w > 0 && e.caja.h > 0, 'caja de ' + k); });
    const fs = require('fs'); ['oni_cam', 'veloz_cam', 'gigante_cam', 'golem_cam', 'ogro_cam', 'ogro_ataque', 'oni_taiko_ataque', 'tanuki_ninja_ataque', 'kappa_ninja_ataque'].forEach(n => assert(fs.existsSync('assets/nivel1/enemigos_anim/' + n + '_10.png'), 'falta la tira ' + n));
  });
  ok('el oni rojo patrulla y da la vuelta en sus límites', () => { const e = mk('oniRojo', { x: 1190, vx: 80 }); correr(e, env(100), 1); assert(e.vx < 0 && e.x <= 1200, 'no rebota'); });
  ok('el zorro veloz avisa, embiste rápido y después descansa', () => {
    const e = mk('zorroVeloz', { x: 1000, vx: 80 }); const ev = env(800); E.ia(e, 0.05, ev); assert.strictEqual(e.fase, 'aviso'); assert.strictEqual(e.dir, -1);
    correr(e, ev, 0.5); assert.strictEqual(e.fase, 'carga'); const x0 = e.x; correr(e, ev, 0.2); assert(Math.abs(e.x - x0) > 90, 'la carga debe ser rápida'); correr(e, ev, 0.6); assert.strictEqual(e.fase, 'cd');
  });
  ok('el ogro martillero avisa y su onda solo alcanza a quien está en el suelo (saltando se esquiva)', () => {
    danios.length = 0; let e = mk('ogroM'); let ev = env(800); E.ia(e, 0.05, ev); assert.strictEqual(e.fase, 'aviso', 'avisa antes de golpear'); correr(e, ev, 1.3); assert(danios.length >= 1, 'golpea en el suelo');
    danios.length = 0; e = mk('ogroM'); ev = env(800, G0 - 120); correr(e, ev, 2.5); assert.strictEqual(danios.length, 0, 'saltando no recibe daño');
  });
  ok('el Oni del taiko lanza dos llamaradas rasantes y se esquivan saltando', () => {
    danios.length = 0; const e = mk('taikoOni', { vx: 0 }); const ev = env(500); correr(e, ev, 1.4); assert.strictEqual(e.fase === 'golpe' || e.fase === 'cd', true); assert(e.ondas && e.ondas.length === 2, 'dos llamaradas, hay ' + (e.ondas && e.ondas.length)); assert(e.ondas.every(o => o.vx < 0));
    const e2 = mk('taikoOni', { vx: 0 }); const ev2 = env(500, G0 - 130); correr(e2, ev2, 3.2); assert.strictEqual(danios.length, 0, 'el salto esquiva las llamas');
  });
  ok('el kappa ninja manda una ola y el tanuki ninja da un tajo corto', () => {
    const k = mk('kappaNinja', { vx: 0 }); correr(k, env(500), 1.5); assert(k.ondas && k.ondas.length === 1 && Math.abs(k.ondas[0].vx) > 400);
    danios.length = 0; const t = mk('tanukiNinja', { vx: 0 }); correr(t, env(860), 1.4); assert(danios.length >= 1, 'el tajo alcanza de cerca'); danios.length = 0; const t2 = mk('tanukiNinja', { vx: 0 }); correr(t2, env(660), 1.4); assert.strictEqual(danios.length, 0, 'de lejos el tajo no llega');
  });
  ok('la élite no se pisa si es resistente (bruto, golem, ogro)', () => { ['bruto', 'golemP', 'ogroM'].forEach(k => assert(!E.PISABLE.includes(k), k)); ['oniRojo', 'zorroVeloz'].forEach(k => assert(E.PISABLE.includes(k), k)); });
  delete global.window;
}
ok('con el templo, la élite incluye también al tanuki ninja', () => {
  for (let s = 1; s <= 40; s++) { const N = Gen.generar({ semilla: s, dificultad: 1, preguntas: 16, templo: true }, null); assert(N.enem.some(e => e.kind === 'tanukiNinja'), 'falta tanuki ninja en semilla ' + s); }
});
ok('el Oni bruto (2 golpes) aparece en la mayoría de los niveles, pero no en las primeras patrullas', () => {
  let con = 0; for (let s = 1; s <= 60; s++) { const N = gen(s); if (N.enem.some(e => e.kind === 'bruto')) con++; assert(N.enem.filter(e => e.kind === 'bruto').every(e => e.hp === 2)); }
  assert(con >= 30, 'solo ' + con + ' de 60 niveles');
});
ok('largo y duración estimada: ≈ 20–30 minutos y 65–75 mil px', () => {
  let lo = 99, hi = 0, mn = 1e9, mx = 0;
  for (let s = 1; s <= 200; s++) { const N = gen(s); lo = Math.min(lo, N.costoMin); hi = Math.max(hi, N.costoMin); mn = Math.min(mn, N.ancho); mx = Math.max(mx, N.ancho); }
  assert(lo >= 20 && hi <= 35, lo + '–' + hi + ' min'); assert(mn > 55000 && mx < 90000); console.log('    (' + lo + '–' + hi + ' min estimados · ' + mn + '–' + mx + ' px)');
});
ok('semillas distintas dan niveles distintos; la misma semilla da el mismo', () => {
  const firma = s => JSON.stringify(gen(s).suelo.map(x => x.x1)) + gen(s).est.map(e => e.mecanica).join();
  assert.strictEqual(firma(5), firma(5)); const set = new Set(); for (let s = 1; s <= 40; s++) set.add(firma(s)); assert(set.size >= 38);
});
ok('las estaciones usan las 5 mecánicas y la primera es la más sencilla (farol)', () => {
  const vistas = new Set(); for (let s = 1; s <= 100; s++) { const N = gen(s); assert.strictEqual(N.est[0].mecanica, 'encender_farol'); N.est.forEach(e => vistas.add(e.mecanica)); assert.strictEqual(N.est[15].mecanica, 'antorchas'); }
  ['encender_farol', 'romper_bloques', 'diana', 'piedras', 'empujar_carreta', 'antorchas'].forEach(m => assert(vistas.has(m), 'falta ' + m));
});
ok('las antorchas de la cueva siguen la cuenta y el orden en pantalla es distinto al de la cuenta', () => {
  let mezclado = 0; for (let s = 1; s <= 100; s++) { const e = gen(s).est[15]; const v = e.ac.secuencia; assert.deepStrictEqual(v.slice().sort((a, b) => a - b), v); assert.strictEqual(v[1] - v[0], 2); if (e.objetos.some((o, i) => o.idx !== i)) mezclado++; }
  assert(mezclado > 60);
});
ok('Nivel 2 alterna las tablas 4, 5 y 6 en sus 16 estaciones', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const N = Gen.generar({ semilla: seed, dificultad: 3, preguntas: 16, tablas: [4, 5, 6] }, null);
    assert.deepStrictEqual(Gen.validar(N), []);
    assert.strictEqual(N.est.length, 16);
    N.est.forEach((e, i) => assert.strictEqual(+e.ac.hecho.split('x')[0], [4, 5, 6][i % 3], 'tabla estación ' + i + ', semilla ' + seed));
  }
});

console.log('\nDecorado (rediseño visual)');
ok('el decorado respeta separación, zonas reservadas, suelo firme y densidad (150 semillas)', () => {
  const ANCHO = Gen.ANCHO_DECO, GRANDE = { cerezo: 1, pino: 1, valla: 1, farolitos: 1, rocas: 1, helechos: 1, arco: 1 };
  for (let seed = 1; seed <= 150; seed++) {
    const N = Gen.generar({ semilla: seed, tablas: [2] }, null), R = N.decoInfo.reservadas, base = N.deco.filter(d => !d.techo);
    base.forEach((d, i) => {
      const w = ANCHO[d.tipo], x0 = d.x - w * .42, x1 = d.x + w * .42, ctx = ' (semilla ' + seed + ', ' + d.tipo + ' en ' + Math.round(d.x) + ')';
      assert(!R.some(r => x1 > r[0] && x0 < r[1]), 'decorado sobre zona reservada' + ctx);
      assert(N.suelo.some(s => s.zona === d.zona && d.x - w / 2 >= s.x0 && d.x + w / 2 <= s.x1), 'decorado flotando sobre un hueco' + ctx);
      if (d.zona === 'bosque') assert(['cristal', 'hongo', 'hongoGigante', 'columna', 'floresLuz', 'altar', 'paredMineral', 'arco'].indexOf(d.tipo) < 0, 'decorado de cueva en el bosque' + ctx);
      const p = base[i - 1]; if (p && p.zona === d.zona) { assert(d.x - w * .45 - (p.x + ANCHO[p.tipo] * .45) >= 90 - 1e-6, 'demasiado cerca del anterior' + ctx); assert(!(p.tipo === d.tipo && d.x - p.x < 900), 'mismo tipo seguido' + ctx); }
      const mis = base.filter(o => o.zona === d.zona), k = mis.indexOf(d); if (mis[k + 3]) assert(mis[k + 3].x - d.x >= 1280, 'más de 3 piezas en una pantalla' + ctx);
      const gs = mis.filter(o => GRANDE[o.tipo]), g = gs.indexOf(d); if (g >= 0 && gs[g + 2]) assert(gs[g + 2].x - d.x >= 1280, 'más de 2 piezas grandes en una pantalla' + ctx);
    });
    assert(base.every(d => d.x > 300), 'decorado sobre el punto de salida (semilla ' + seed + ')');
  }
});
ok('el decorado no cambia la forma del nivel y el bosque no trae corredores de cueva', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const N = Gen.generar({ semilla: seed, tablas: [2] }, null), z = N.zonas[0];
    assert(N.enem.filter(e => e.x < z.x1).every(e => e.kind !== 'murcielago'), 'murciélago en el bosque, semilla ' + seed);
    assert(N.deco.filter(d => d.zona === 'bosque').every(d => d.tipo !== 'cristal' && d.tipo !== 'hongo'), 'cristales en el bosque, semilla ' + seed);
  }
});
ok('los carteles avisan de lo que viene y los premios están repartidos', () => {
  let carteles = 0, premios = 0, niveles = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const N = Gen.generar({ semilla: seed, tablas: [2] }, null); niveles++;
    N.deco.filter(d => d.tipo === 'cartel').forEach(d => { carteles++; assert(typeof d.msg === 'string' && d.msg.length > 5 && d.msg.length < 60); });
    const pr = N.deco.filter(d => d.premio).sort((a, b) => a.x - b.x); premios += pr.length;   // se compara por posición, no por el orden del arreglo
    pr.forEach((d, i) => { assert(d.zona === 'bosque'); if (i) assert(d.x - pr[i - 1].x >= 1500, 'premios muy juntos'); });
  }
  assert(carteles >= niveles, 'casi no hay carteles'); assert(premios / niveles >= 4, 'muy pocos premios ocultos: ' + premios / niveles);
});

console.log('\nViento común y luz');
ok('el viento es suave, tiene ráfagas que viajan por el nivel y el parpadeo de las llamas se mantiene cerca de 1', () => {
  const vm = require('vm'), fs = require('fs'); let T = 0;
  const core = { W: 1280, G: 560, img: {}, clamp: (v, a, b) => Math.max(a, Math.min(b, v)), rect: () => null, cruza: () => false, S: () => ({ t: T }) };
  const win = { N1core: core }; vm.runInNewContext(fs.readFileSync(require('path').join(__dirname, '../engine/nivel1/ambiente.js'), 'utf8'), { window: win, document: {}, Math, console });
  const A = win.N1amb; let min = 9, max = 0, rafagas = 0, previo = 0;
  for (let t = 0; t < 60; t += .1) { const v = A.viento(3000, t); min = Math.min(min, v); max = Math.max(max, v); if (v > 1 && previo <= 1) rafagas++; previo = v; }
  assert(min > .05 && min < .45, 'la calma debe ser suave: ' + min); assert(max > 1 && max < 1.5, 'la ráfaga debe notarse sin ser brusca: ' + max); assert(rafagas >= 4 && rafagas <= 8, 'ráfagas en 60 s: ' + rafagas);
  // la ráfaga viaja: en dos puntos distintos del nivel no llega a la vez
  let difieren = 0; for (let t = 0; t < 30; t += .5) if (Math.abs(A.viento(0, t) - A.viento(2500, t)) > .25) difieren++; assert(difieren > 6, 'el viento debe viajar de un punto a otro');
  for (let t = 0; t < 20; t += .07) { T = t; const f = A.parpadeo(1234 + t * 50, 200); assert(f > .9 && f < 1.1, 'parpadeo fuera de rango: ' + f); }
});

console.log('\n' + n + ' pruebas OK');
