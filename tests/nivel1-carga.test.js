// El Nivel 1 se puede abrir de dos formas: nivel1.html (lista fija de <script>) y el selector de mundos (perfil-ui.js carga los
// módulos uno a uno al pulsar JUGAR). Si las dos listas se desajustan, el selector deja la pantalla negra (p. ej. "reading 'SOKOBAN_TIERS'").
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const raiz = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(raiz, 'nivel1.html'), 'utf8');
const ui = fs.readFileSync(path.join(raiz, 'engine/nivel1/perfil-ui.js'), 'utf8');
// módulos que nivel1.html carga desde engine/nivel1/ (perfiles.js y perfil-ui.js ya están en index.html)
const enHtml = [...html.matchAll(/engine\/nivel1\/([a-z0-9-]+)\.js/g)].map(m => m[1]).filter(n => n !== 'perfiles' && n !== 'perfil-ui');
const m = /const lista = \[([^\]]+)\]/.exec(ui);
assert(m, 'no se encontró la lista de módulos en perfil-ui.js');
const enUi = [...m[1].matchAll(/'([a-z0-9-]+)'/g)].map(x => x[1]);
assert.deepStrictEqual(enUi, enHtml, 'perfil-ui.js (cargarNivel1) debe cargar los mismos módulos y en el mismo orden que nivel1.html');
enUi.forEach(n => assert(fs.existsSync(path.join(raiz, 'engine/nivel1/' + n + '.js')), 'falta engine/nivel1/' + n + '.js'));
console.log('nivel1-carga OK');
