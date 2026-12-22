// Menú principal: la tarjeta de cuenta NO debe volver a quedar debajo del marco de JUGAR ni del subtítulo del héroe.  Ejecutar: node tests/menu-cuenta.test.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const leer = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const css = ['menu-2026', 'portada-pro', 'coreografia-2026', 'heroe-escena-2026', 'ninjas-fx-2026'].map(n => [n, leer('engine/ui/' + n + '.css')]);

// 1) la altura del bloque nombre+subtítulo es UNA variable (antes: 40–64 px copiados en 6 hojas, y el texto se desbordaba sobre el botón)
css.forEach(([n, c]) => assert.ok(!/clamp\(40px,7vh,64px\)/.test(c), n + '.css vuelve a usar la altura fija de 40–64 px'));
const menu = css[0][1];
assert.ok(/--info-h:clamp\(66px,12\.5vh,88px\)/.test(menu), 'falta --info-h en #m26');
assert.ok(/--info-h:52px/.test(menu), 'celular horizontal necesita su --info-h');

// 2) la tarjeta vive en su propio contenedor y cambia de sitio según la pantalla
const js = leer('engine/ui/menu-2026.js');
assert.ok(/m26-cuenta/.test(js) && /matchMedia\('\(min-width:900px\) and \(min-height:521px\)'\)/.test(js), 'menu-2026.js debe colocar la tarjeta según el tamaño');
assert.ok(!/play\.insertBefore\(pf,start\)/.test(js), 'la tarjeta ya no se mete en la columna del botón JUGAR');
assert.ok(/#S0 \.m26-cuenta\{position:fixed/.test(menu), 'en pantallas anchas la tarjeta va fija en la esquina (fuera de #m26, que tiene perspective)');

// 3) la tarjeta muestra avatar + nombre + acción y es accesible
const pf = leer('engine/nivel1/perfil-ui.js');
assert.ok(/pf-av/.test(pf) && /pf-tx/.test(pf) && /aria-label/.test(pf) && /onkeydown/.test(pf), 'tarjeta sin avatar, texto o teclado');

// 4) el botón JUGAR usa el sprite nuevo (lienzo 377×236, cuerpo de 64 px) y las dos versiones existen alineadas
assert.ok(/236 \* sc/.test(leer('engine/ui/jugar-2026.js')) && /h \/ 64/.test(leer('engine/ui/jugar-2026.js')), 'jugar-2026.js debe escalar el sprite nuevo');
['jugar_reposo_9', 'jugar_brillo_9'].forEach(n => assert.ok(fs.existsSync(path.join(__dirname, '..', 'assets/ui-2026/menu/' + n + '.webp')), 'falta ' + n));

// 5) las versiones de los archivos tocados se subieron (si no, los jugadores verían el CSS viejo en caché)
const idx = leer('index.html');
['menu-2026.css?v=', 'menu-2026.js?v=', 'perfil-ui.js?v=', 'portada-pro.css?v=', 'jugar-2026.js?v='].forEach(x => assert.ok(idx.includes(x), 'index.html sin ' + x));
console.log('menu-cuenta: OK');
