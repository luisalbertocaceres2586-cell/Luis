// Cada icono del dock (iconos-2026.js) debe apuntar a un archivo que existe en assets/ui-2026/iconos: si no, el botón se queda con el emoji.
// Y cada precarga de imágenes en index.html debe apuntar a un archivo real.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const raiz = path.join(__dirname, '..');
const js = fs.readFileSync(path.join(raiz, 'engine/ui/iconos-2026.js'), 'utf8');
const rutas = [...js.matchAll(/U\+'(icono_[a-z_]+)'/g)].map(m => m[1]);
assert(rutas.length >= 8, 'no se encontraron los iconos del MAP');
rutas.forEach(r => assert(fs.existsSync(path.join(raiz, 'assets/ui-2026/iconos/' + r + '.webp')), 'falta el icono del dock: ' + r));
[['Ranking', 'icono_ranking_trofeo'], ['Logros', 'icono_logros_medalla'], ['Historia', 'icono_historia_libro'], ['Sonido', 'icono_sonido'], ['Cuenta', 'icono_cuenta_usuario']]
  .forEach(([e, f]) => assert(new RegExp(e + ":\\[U\\+'" + f + "'").test(js), e + ' debe usar su icono propio (' + f + ')'));
// las claves son únicas y NO chocan con las de iconos-datos.js (si chocaran se pintaría el icono antiguo incrustado)
const claves = [...js.matchAll(/,'(u_[a-z0-9]+)'\]/g)].map(m => m[1]);
assert(claves.length >= 8, 'no se encontraron las claves del MAP');
const datos = fs.readFileSync(path.join(raiz, 'assets/intro-2026/datos/iconos-datos.js'), 'utf8');
claves.forEach(k => assert(!new RegExp('\\b' + k + ':"data:image').test(datos), 'la clave ' + k + ' choca con un icono incrustado antiguo'));
// el icono de sonido sigue sabiendo si está silenciado
assert(/u_sonido/.test(js), 'el estado silenciado debe seguir funcionando');
const html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
[...html.matchAll(/<link rel="preload" as="image" href="(assets\/[^"]+)"/g)].forEach(m => assert(fs.existsSync(path.join(raiz, m[1])), 'precarga a un archivo que no existe: ' + m[1]));
console.log('iconos-dock OK');
