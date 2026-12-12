// Pruebas de la adaptación para iPhone/iPad (engine/core/ios-comun.js) y de que TODAS las páginas la traen.
const assert = require('assert'), fs = require('fs'), path = require('path');
const I = require('../engine/core/ios-comun.js');
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('  ✓ ' + name); };
const raiz = f => path.join(__dirname, '..', f);

const UA_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const UA_IPHONE_CHROME = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0 Mobile/15E148 Safari/604.1';
const UA_MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';
const UA_ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36';

console.log('Detección');
ok('reconoce iPhone con Safari, iPhone con Chrome, iPad en modo escritorio, Mac, y Android', () => {
  assert.deepStrictEqual([I.detectar({ userAgent: UA_IPHONE }).iphone, I.detectar({ userAgent: UA_IPHONE }).safari], [true, true]);
  const c = I.detectar({ userAgent: UA_IPHONE_CHROME }); assert.ok(c.ios && c.otroNavegador && !c.safari);
  const ipad = I.detectar({ userAgent: UA_MAC, platform: 'MacIntel', maxTouchPoints: 5 }); assert.ok(ipad.ipad && ipad.ios);
  assert.strictEqual(I.detectar({ userAgent: UA_MAC, platform: 'MacIntel', maxTouchPoints: 0 }).ios, false);
  const a = I.detectar({ userAgent: UA_ANDROID }); assert.ok(a.android && !a.ios);
});
ok('sabe si está instalada en la pantalla de inicio (standalone)', () => {
  assert.strictEqual(I.detectar({ userAgent: UA_IPHONE, standalone: true }).standalone, true);
  assert.strictEqual(I.detectar({ userAgent: UA_IPHONE }, { matchMedia: q => ({ matches: q === '(display-mode: standalone)' }) }).standalone, true);
  assert.strictEqual(I.detectar({ userAgent: UA_IPHONE }, { matchMedia: () => ({ matches: false }) }).standalone, false);
});
ok('haySroll deja pasar el arrastre dentro de listas desplazables y lo bloquea fuera', () => {
  const win = { innerHeight: 400, document: { scrollingElement: { scrollHeight: 400 } }, getComputedStyle: el => ({ overflowY: el.oy || 'visible', overflowX: 'visible' }) };
  const lista = { nodeType: 1, oy: 'auto', scrollHeight: 900, clientHeight: 300, parentNode: null }, hijo = { nodeType: 1, parentNode: lista }, suelto = { nodeType: 1, parentNode: null };
  assert.strictEqual(I.haySroll(hijo, win), true); assert.strictEqual(I.haySroll(suelto, win), false);
  win.document.scrollingElement.scrollHeight = 900; assert.strictEqual(I.haySroll(suelto, win), true, 'si la página entera se desplaza, tampoco se bloquea');
});

ok('detecta el navegador interno de Instagram/Facebook (y no confunde Safari ni Chrome)', () => {
  assert.strictEqual(I.detectar({ userAgent: UA_IPHONE + ' Instagram 300.0' }).enApp, true);
  assert.strictEqual(I.detectar({ userAgent: UA_IPHONE + ' [FBAN/FBIOS;FBAV/450]' }).enApp, true);
  assert.strictEqual(I.detectar({ userAgent: UA_IPHONE }).enApp, false); assert.strictEqual(I.detectar({ userAgent: UA_IPHONE_CHROME }).enApp, false);
});
ok('el icono de pantalla de inicio es PNG en todas las páginas (iOS no siempre acepta WebP ahí)', () => {
  fs.readdirSync(raiz('.')).filter(f => /\.html$/.test(f)).forEach(f => { const h = fs.readFileSync(raiz(f), 'utf8'); assert.ok(!/apple-touch-icon[^>]*\.webp/.test(h), f); });
  assert.ok(fs.existsSync(raiz('assets/icons/icon-192.png')));
});

console.log('Aplicación');
ok('iniciar() en un iPhone pone clases, metas, medida de pantalla y bloquea los gestos; en Android no hace nada', () => {
  const mk = ua => {
    const metas = [], clases = new Set(), props = {}, oyentes = {};
    const doc = { head: { appendChild: e => metas.push(e) }, documentElement: { classList: { add: c => clases.add(c), toggle: (c, v) => v ? clases.add(c) : clases.delete(c) }, style: { setProperty: (k, v) => { props[k] = v; } } },
      querySelector: () => null, getElementById: () => null, createElement: t => ({ tag: t }), addEventListener: (e, f, o) => { (oyentes[e] = oyentes[e] || []).push([f, o]); } };
    const win = { document: doc, navigator: { userAgent: ua }, location: { search: '' }, innerWidth: 852, innerHeight: 393, addEventListener: () => { }, getComputedStyle: () => ({}) };
    return { win, metas, clases, props, oyentes };
  };
  const a = mk(UA_IPHONE); assert.ok(I.iniciar(a.win)); assert.ok(a.clases.has('nj-ios') && a.clases.has('nj-iphone') && a.clases.has('nj-horizontal'));
  assert.strictEqual(a.props['--nj-h'], '393px'); assert.strictEqual(a.props['--nj-w'], '852px');
  assert.ok(a.metas.filter(m => m.name === 'apple-mobile-web-app-capable').length === 1 && a.metas.some(m => m.rel === 'apple-touch-icon'));
  ['gesturestart', 'touchmove'].forEach(e => assert.ok(a.oyentes[e] && a.oyentes[e].every(([, o]) => o && o.passive === false), e + ' debe poder cancelarse'));
  const b = mk(UA_ANDROID); assert.strictEqual(I.iniciar(b.win), null); assert.strictEqual(b.clases.size, 0);
  const c = mk(UA_IPHONE); c.win.location.search = '?ios=0'; assert.strictEqual(I.iniciar(c.win), null);
});

console.log('Páginas');
ok('todas las páginas de nivel traen ios-comun.js y las metas de app; la principal trae ios-fix.js', () => {
  const paginas = fs.readdirSync(raiz('.')).filter(f => /\.html$/.test(f) && f !== 'index.html' && !['offline.html', 'privacidad.html', 'privacy-en.html', 'eliminar-cuenta.html'].includes(f));  // utilitarias: no son niveles
  assert.ok(paginas.length >= 11, 'faltan páginas: ' + paginas.join());
  paginas.forEach(f => { const h = fs.readFileSync(raiz(f), 'utf8'); assert.ok(h.includes('engine/core/ios-comun.js'), f + ' sin ios-comun.js'); assert.ok(/apple-mobile-web-app-capable/.test(h), f + ' sin meta de app'); assert.ok(/viewport-fit=cover/.test(h), f + ' sin viewport-fit'); });
  assert.ok(fs.readFileSync(raiz('index.html'), 'utf8').includes('engine/core/ios-fix.js'));
});
ok('el selector esconde descripción y fichas en pantallas bajas AL FINAL del CSS (si no, otras reglas lo anulan) y compacta la cabecera', () => {
  const css = fs.readFileSync(raiz('engine/ui/selector-mundos.css'), 'utf8'), i = css.lastIndexOf('@media (max-height:540px){.mw-pc-info p,.mw-pc-chips{display:none}');
  assert.ok(i > css.indexOf('.mw-pc-info p{display:-webkit-box'), 'la regla de pantalla baja debe ir después de la que muestra el párrafo');
  assert.ok(/@media \(max-height:430px\)\{[^}]*\.mw-top\{/.test(css.slice(i)) || css.slice(i).includes('.mw-racha-t,.mw-sesion-t{display:none}'));
});
ok('el nivel 9 usa la pantalla completa común y compacta el HUD en pantallas bajas', () => {
  const h = fs.readFileSync(raiz('nivel9.html'), 'utf8'); assert.ok(h.includes('NJIos.pantallaCompleta')); assert.ok(h.includes('max-height:430px'));
});
console.log('\n' + n + ' pruebas de iPhone OK');
