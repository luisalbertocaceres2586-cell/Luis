// Mundo 10: el arte nuevo de assets/nivel10 existe, está descrito y las bombas/poderes del juego lo usan bien.
const assert = require('assert'), fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..'), html = fs.readFileSync(path.join(raiz, 'nivel10.html'), 'utf8');
const leeme = fs.readFileSync(path.join(raiz, 'assets/nivel10/LEEME.md'), 'utf8');
const meta = JSON.parse(fs.readFileSync(path.join(raiz, 'assets/nivel10/sprites-metadatos.json'), 'utf8')).sprites;
assert.strictEqual(meta.length, 56, '56 sprites con metadatos');
for (const m of meta) {
  assert(fs.existsSync(path.join(raiz, 'assets/nivel10', m.ruta)), 'falta ' + m.ruta);
  assert(m.nombre && m.descripcion && m.uso && m.etiquetas.length, 'metadatos incompletos en ' + m.ruta);
  assert(leeme.includes('`' + m.ruta + '`'), 'LEEME.md no describe ' + m.ruta);
}
const push = html.match(/FR\.push\((.*?)\.map\(a=>\[N10/s)[1];
const gemas = [...push.matchAll(/\['(gemas\/[a-z_]+)','#/g)].map(m => m[1] + '.png');
const usadas = [...html.matchAll(/N10\+'([a-z]+\/[a-z0-9_]+\.png)'/g)].map(m => m[1]).concat(gemas);
assert(gemas.length >= 6, 'las 6 gemas nuevas están en la lista de gemas');
assert(usadas.length >= 19, 'el nivel conecta al menos 19 sprites nuevos');
for (const u of usadas) assert(fs.existsSync(path.join(raiz, 'assets/nivel10', u)), 'nivel10.html usa un sprite que no existe: ' + u);
for (const tipo of ['calavera', 'humo', 'hielo', 'rayo', 'lava']) assert(html.includes(tipo + ':N10+'), 'bomba sin sprite: ' + tipo);
for (const tp of ['iman', 'azar']) assert(html.includes(tp + ':N10+'), 'poder sin sprite: ' + tp);
assert(/TP2=\[[^\]]*'iman'[^\]]*'azar'/.test(html), 'imán y orbe sorpresa salen desde la zona 2');
assert(!/TP1=\[[^\]]*'(iman|azar)'/.test(html), 'los primeros niveles no tienen poderes nuevos');
console.log('✓ nivel10-sprites.test.js');
