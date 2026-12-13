// Que todo lo que el Nivel 3 pide por ruta exista de verdad (evita errores 404 y decorado invisible).
const fs = require('fs'), path = require('path'), assert = require('assert');
const raiz = path.join(__dirname, '..');
const js = fs.readFileSync(path.join(raiz, 'engine/nivel3/corredor.js'), 'utf8');
const prefijos = {};
for (const m of js.matchAll(/\b(NA|NT|D1|D2|DL|PA)\s*=\s*(?:'([^']+)'|NA\s*\+\s*'([^']+)')/g)) prefijos[m[1]] = m[2] != null ? m[2] : (prefijos.NA || '') + m[3];
const existe = r => ['', '.webp'].some(x => fs.existsSync(path.join(raiz, r.replace(/\.(png|jpg|jpeg)$/i, x || '.$1'))) ) || fs.existsSync(path.join(raiz, r));
const rutas = new Set();
for (const m of js.matchAll(/\b(NA|NT|D1|D2|DL)\s*\+\s*'([^']+\.(?:png|jpg|webp))'/g)) { if (!prefijos[m[1]]) continue; rutas.add(prefijos[m[1]] + m[2]); }
for (const m of js.matchAll(/'(assets\/[^']+\.(?:png|jpg|webp))'/g)) rutas.add(m[1]);
const faltan = [...rutas].filter(r => !existe(r));
assert.deepStrictEqual(faltan, [], 'El Nivel 3 pide imágenes que no existen: ' + faltan.join(', '));
// los cuadros del farol animado (se arman con un bucle)
for (let i = 1; i <= 8; i++) assert(fs.existsSync(path.join(raiz, 'assets/nivel3/arte-templo-nocturno/animados/animado_farol_piedra_mini_' + i + '.png')), 'falta el cuadro ' + i + ' del farol animado');
console.log('nivel3 arte existe OK · ' + rutas.size + ' rutas comprobadas');
