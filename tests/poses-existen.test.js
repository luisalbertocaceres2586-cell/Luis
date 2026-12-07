// Las precargas de poses de los ninjas solo deben pedir archivos que existen (antes: 404 en sakura_teletransporte, sakura_sombra, sakura_ataque y kage_giro).
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const raiz = path.join(__dirname, '..');
const CARPETA = { mario: 'sakura', peach: 'kage' };
const leer = f => fs.readFileSync(path.join(raiz, f), 'utf8');
const objeto = (src, nombre) => {
  const m = new RegExp('const ' + nombre + ' = (\\{[^}]*\\})').exec(src);
  assert(m, 'no se encontró ' + nombre);
  return Function('return ' + m[1])();
};
const revisar = (origen, tabla) => Object.keys(tabla).forEach(id => tabla[id].forEach(n => {
  const f = 'assets/intro-2026/' + CARPETA[id] + '/' + CARPETA[id] + '_' + n + '.webp';
  assert(fs.existsSync(path.join(raiz, f)), origen + ' precarga una pose que no existe: ' + f);
}));
revisar('poses-heroes.js (PRE)', objeto(leer('engine/ui/poses-heroes.js'), 'PRE'));
revisar('resultados-heroes.js (TIENE)', objeto(leer('engine/ui/resultados-heroes.js'), 'TIENE'));
// portada3d.js: la lista de Sakura no debe incluir 'teletransporte'
const p3 = leer('portada3d.js');
assert(/h==='kage'\?\['aparicion','ready','victoria','teletransporte'\]:\['aparicion','ready','victoria'\]/.test(p3), 'portada3d.js precarga poses que Sakura no tiene');
['aparicion', 'ready', 'victoria'].forEach(n => assert(fs.existsSync(path.join(raiz, 'assets/intro-2026/sakura/sakura_' + n + '.webp'))));
['aparicion', 'ready', 'victoria', 'teletransporte'].forEach(n => assert(fs.existsSync(path.join(raiz, 'assets/intro-2026/kage/kage_' + n + '.webp'))));
console.log('poses-existen OK');
