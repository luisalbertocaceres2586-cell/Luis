// Arte de interfaz 2026 (assets/ui-2026): que existan todos los archivos que usa el juego, que las secuencias estén completas,
// que los efectos antiguos del selector ya no se carguen y que cada imagen guardada tenga su descripción.   node tests/arte-ui-2026.test.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const R = p => path.join(__dirname, '..', p), leer = p => fs.readFileSync(R(p), 'utf8');
const base = 'assets/ui-2026';

// 1) todo lo que el manifiesto lista existe, y las secuencias tienen todos sus fotogramas
const man = JSON.parse(leer(base + '/manifest.json'));
Object.keys(man.sprites).forEach(k => assert.ok(fs.existsSync(R(`${base}/${k}.webp`)), 'falta el sprite ' + k));
const seqJs = leer(base + '/datos/secuencias.js');
const seq = JSON.parse(seqJs.slice(seqJs.indexOf('{'), seqJs.lastIndexOf('}') + 1));
assert.deepStrictEqual(Object.keys(seq).sort(), Object.keys(man.secuencias).sort(), 'secuencias.js y manifest.json no coinciden');
Object.entries(seq).forEach(([n, d]) => { assert.ok(d.n >= 3 && d.n <= 6, n + ': de 3 a 6 fotogramas (hay keyframes para 2–6)'); for (let i = 0; i < d.n; i++) assert.ok(fs.existsSync(R(`${base}/fx/${n}/f${i}.webp`)), `falta ${n}/f${i}`); });

// 2) las secuencias que el juego pide existen
const usadas = new Set();
['engine/ui/ninjas-fx-2026.js', 'engine/ui/poses-heroes.js', 'engine/ui/coreografia-2026.js'].forEach(f => { for (const m of leer(f).matchAll(/'((?:aura|plataforma|haz|anillo|explosion|corte|humo|destello)_[a-z_]+)'/g)) usadas.add(m[1]); });
assert.ok(usadas.size >= 8, 'no se detectaron las secuencias usadas');
usadas.forEach(n => assert.ok(seq[n], 'el juego pide la secuencia «' + n + '» y no existe'));

// 3) ninguna ruta assets/ui-2026/... escrita en CSS/JS/HTML apunta a un archivo inexistente
const fuentes = [].concat(fs.readdirSync(R('engine/ui')).map(f => 'engine/ui/' + f), ['index.html']).filter(f => /\.(css|js|html)$/.test(f));
let n = 0;
fuentes.forEach(f => { for (const m of leer(f).matchAll(/assets\/ui-2026\/([a-z_0-9\/]+\.(?:webp|js|png))/g)) { n++; assert.ok(fs.existsSync(R(base + '/' + m[1])), `${f} usa un archivo que no existe: ${m[1]}`); } });
assert.ok(n >= 12, 'se esperaban muchas referencias a assets/ui-2026 (' + n + ')');

// 4) los efectos ANTIGUOS del selector ya no se cargan
const viejos = ['auras/plataforma_rosa', 'auras/plataforma_violeta', 'auras/aura_viento_rosa', 'auras/aura_sombra', 'auras/espiral_sakura', 'auras/explosion_seleccion', 'efectos/explosion_magica',
  'efectos/aura_rosa', 'efectos/aura_violeta', 'efectos/estela_energia', 'efectos/vortice_viento', 'transiciones/anillo_aparicion', 'transiciones/humo_magico', 'transiciones/cortina_energia',
  'transiciones/destello_central', 'transiciones/rafaga_viento', 'auras/humo_oscuro', 'fx_destello', 'fx_onda'];
['engine/ui/ninjas-fx-2026.js', 'engine/ui/poses-heroes.js', 'engine/ui/coreografia-2026.js', 'engine/ui/heroe-escena-2026.js', 'engine/ui/heroe-escena-2026.css', 'engine/ui/seleccion-fx-2026.css'].forEach(f => {
  const t = leer(f);
  // poses-heroes conserva las rutas viejas solo como CLAVES para traducirlas al arte nuevo (tabla NUEVO) y como respaldo si faltara la secuencia
  const sinTabla = f.endsWith('poses-heroes.js') ? t.replace(/const NUEVO = \{[\s\S]*?\};/, '').replace(/const MOV[\s\S]*?\n  const libre/, '\n  const libre').replace(/const CALMA = [^\n]*\n/, '') : t;
  viejos.forEach(v => assert.ok(!sinTabla.includes(v), `${f} todavía usa el efecto antiguo ${v}`));
});
assert.ok(!fs.existsSync(R('engine/ui/cambio-2026.js')) && !fs.existsSync(R('engine/ui/cambio-2026.css')), 'cambio-2026 (efecto viejo) debe estar eliminado');
const idx = leer('index.html');
assert.ok(!/cambio-2026/.test(idx), 'index.html todavía carga cambio-2026');
['secuencias-2026.css', 'seleccion-fx-2026.css', 'menu-arte-2026.css', 'intro-arte-2026.css', 'secuencias-2026.js', 'intro-arte-2026.js', 'datos/secuencias.js'].forEach(a => assert.ok(idx.includes(a), 'index.html no carga ' + a));
assert.ok(idx.indexOf('datos/secuencias.js') < idx.indexOf('engine/ui/secuencias-2026.js') && idx.indexOf('engine/ui/secuencias-2026.js') < idx.indexOf('engine/ui/ninjas-fx-2026.js'), 'orden de scripts: datos → secuencias → ninjas-fx');
assert.ok(/\.m26-aura,#m26 \.m26-hero \.m26-floor/.test(leer('engine/ui/menu-arte-2026.css')), 'las capas viejas m26-aura/m26-floor deben quedar ocultas');

// 5) cada sprite guardado tiene su descripción en el LEEME
const leeme = leer(base + '/LEEME.md');
Object.keys(man.sprites).filter(k => !/^menu\/(jugar_|bandeja_dock_)/.test(k)).forEach(k => assert.ok(leeme.includes('`' + k + '.webp`'), 'LEEME sin descripción de ' + k));
// 6) los originales de las 11 hojas están guardados
assert.strictEqual(fs.readdirSync(R('assets/_originales/ui-2026')).filter(f => f.endsWith('.webp')).length, 11, 'deben guardarse las 11 hojas originales');
console.log('arte-ui-2026: OK (' + Object.keys(man.sprites).length + ' sprites, ' + Object.keys(seq).length + ' secuencias)');
