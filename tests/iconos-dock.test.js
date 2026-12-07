// Cada icono del dock (iconos-2026.js) y cada precarga de iconos en index.html deben apuntar a un archivo que existe: si no, el botón se queda con el emoji.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const raiz = path.join(__dirname, '..');
const js = fs.readFileSync(path.join(raiz, 'engine/ui/iconos-2026.js'), 'utf8');
const rutas = [...js.matchAll(/'((?:interfaz|iconos)\/icono_[a-z]+)'/g)].map(m => m[1]);
assert(rutas.length >= 8, 'no se encontraron los iconos del MAP');
rutas.forEach(r => assert(fs.existsSync(path.join(raiz, 'assets/intro-2026/' + r + '.webp')), 'falta el icono del dock: ' + r));
['Ranking', 'Logros', 'Historia'].forEach(e => assert(new RegExp(e + ":\\['(interfaz|iconos)/icono_(trofeo|medalla|pergamino)'").test(js), e + ' debe usar su icono propio'));
const html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
[...html.matchAll(/<link rel="preload" as="image" href="(assets\/intro-2026\/[^"]+)"/g)].forEach(m => assert(fs.existsSync(path.join(raiz, m[1])), 'precarga a un archivo que no existe: ' + m[1]));
console.log('iconos-dock OK');
