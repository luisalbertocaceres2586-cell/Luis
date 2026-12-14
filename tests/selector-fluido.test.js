// Pantalla «Elige tu ninja»: que siga fluida. Guardas para que nadie vuelva a meter lo que la trababa:
// filtros/mezclas/3D en las tarjetas, animaciones que re-pintan `filter` en cada fotograma, desenfoque de fondo y efectos viejos apilados.
const fs = require('fs'), assert = require('assert');
const L = n => fs.readFileSync(n, 'utf8');
const css = ['menu-2026', 'portada-pro', 'menu-compacto', 'heroe-escena-2026', 'ninjas-fx-2026', 'escena-2026'].map(n => [n, L('engine/ui/' + n + '.css')]);

// 1) reglas de la tarjeta del ninja: nada de filter, 3D ni translateZ
css.forEach(([n, c]) => c.split('}').filter(r => /\.m26-hero(?![\w-])/.test(r.split('{')[0]) && !/canvas|\.m26-(nm|tg|info|floor|ring|aura)/.test(r.split('{')[0])).forEach(r => {
  const cuerpo = r.split('{')[1] || '';
  assert(!/(^|;)\s*filter\s*:/.test(cuerpo), n + ': filter en la tarjeta del ninja → ' + r.trim().slice(0, 90));
  assert(!/preserve-3d|translateZ|rotateY|rotateX/.test(cuerpo), n + ': 3D en la tarjeta → ' + r.trim().slice(0, 90));
}));
// 2) el canvas del ninja se repinta a 30 fps: sin filter (cada fotograma lo recalcularía)
css.forEach(([n, c]) => c.split('}').filter(r => /m26-hero[^{]*canvas/.test(r.split('{')[0])).forEach(r => assert(!/filter\s*:/.test(r.split('{')[1] || ''), n + ': filter en el canvas del ninja')));
// 3) sin mix-blend-mode en los efectos de selección ni en la luz de fondo
assert(!/mix-blend-mode/.test(L('engine/ui/heroe-escena-2026.css')), 'heroe-escena-2026.css sin mix-blend-mode');
assert(!/#m26bg[^{]*\.gl[^{]*\{[^}]*mix-blend-mode/.test(L('engine/ui/menu-2026.css')), 'fondo .gl sin mix-blend-mode');
// 4) ningún @keyframes de la pantalla anima filter (re-pinta todo cada fotograma)
['escena-2026', 'menu-2026', 'ninjas-fx-2026', 'heroe-escena-2026'].forEach(n => {
  const c = L('engine/ui/' + n + '.css'); const re = /@keyframes\s+([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*)\}/g; let m;
  while ((m = re.exec(c))) { if (/^(n26moon|n26lamp|m26Aura|ninja\w+|j2\w+|m26(bob|float|drift|up))$/.test(m[1])) assert(!/filter\s*:/.test(m[2]), n + ': @keyframes ' + m[1] + ' anima filter'); }
});
// 5) sin desenfoque de fondo (backdrop-filter) en el menú
['menu-2026', 'portada-pro', 'menu-compacto'].forEach(n => assert(!/backdrop-filter\s*:\s*blur/.test(L('engine/ui/' + n + '.css')), n + ': backdrop-filter blur'));
// 6) efectos viejos fuera: la selección usa solo heroe-escena-2026
const idx = L('index.html');
assert(!/cambio-2026\.(js|css)/.test(idx), 'index.html no debe cargar cambio-2026 (efecto viejo)');
assert(!/fx-plat|fx-burst|fx-extra/.test(L('engine/ui/ninjas-fx-2026.js')), 'ninjas-fx-2026.js ya no crea capas viejas');
// 7) las capas nuevas se crean una vez y se reutilizan (nada de crear/borrar nodos al tocar)
const js = L('engine/ui/heroe-escena-2026.js');
const escena = js.slice(js.indexOf('function escena('), js.indexOf('var ultimo'));
assert(!/createElement|appendChild|\.remove\(\)|offsetWidth/.test(escena), 'escena() no debe crear/borrar nodos ni forzar reflow');
assert(/bufRuido/.test(js), 'el ruido del sonido se reutiliza');
console.log('selector-fluido OK');
