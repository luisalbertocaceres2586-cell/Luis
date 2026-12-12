// Filtro de apodos ofensivos (servidor/Code.gs) y contenido mínimo del aviso según la Ley 1581 de 2012.  Ejecutar: node tests/apodos-y-ley1581.test.js
const fs = require('fs'), vm = require('vm'), assert = require('assert');

// --- 1) Filtro de apodos: se extrae solo esa parte del servidor, sin simular Google ---
const src = fs.readFileSync(__dirname + '/../servidor/Code.gs', 'utf8');
const ini = src.indexOf('const APODOS_PROHIBIDOS_'), fin = src.indexOf('function validPass');
assert(ini > 0 && fin > ini, 'No se encontró el filtro de apodos en Code.gs');
const ctx = {}; vm.createContext(ctx); vm.runInContext(src.slice(ini, fin) + ';this.validNick=validNick;this.ofensivo=apodoOfensivo_;', ctx);
['calculo', 'computadora', 'Sakura_09', 'ninja_x', 'tabla7', 'disputa', 'Pequena', 'matematico'].forEach(n => assert.strictEqual(ctx.validNick(n), true, n + ' debería ser válido'));
['puta', 'Mi3rda', 'ninja_puto', 'hitler99', 'gonorrea1', 'p0rn0', 'fuck_you'].forEach(n => assert.strictEqual(ctx.validNick(n), false, n + ' debería bloquearse'));
assert.strictEqual(ctx.validNick('ab'), false); assert.strictEqual(ctx.validNick('con espacio'), false);

// --- 2) Aviso de privacidad: lo que exige la Ley 1581 / Decreto 1377 ---
const L = require('../engine/legal.js');
assert(L && L.secciones, 'Legal.secciones no existe');
const txt = JSON.stringify(L.secciones({ responsable: 'X', contacto: 'x@x.co', domicilio: 'Villa del Rosario, Colombia', clavesVisibles: false })).toLowerCase();
['1581', '1377', 'superintendencia de industria y comercio', '10 días hábiles', '15 días hábiles', 'transmisión internacional', 'voluntario', 'domicilio', 'revocar'].forEach(t => assert(txt.includes(t), 'Falta en el aviso: ' + t));
assert(!txt.includes('el administrador del juego puede verla'), 'No debe decir que se ven las claves si clavesVisibles=false');

// --- 3) La versión del aviso coincide entre juego y servidor ---
const vJuego = /version:\s*'([\d.]+)'/.exec(fs.readFileSync(__dirname + '/../engine/legal.js', 'utf8'))[1];
const vServ = /VERSION_LEGAL\s*=\s*'([\d.]+)'/.exec(src)[1];
assert.strictEqual(vJuego, vServ, 'CONFIG.version y VERSION_LEGAL deben coincidir');
console.log('apodos-y-ley1581: OK');
