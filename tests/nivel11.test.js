// Mundo 11 «Torneo Clásico»: la partida original como página propia (nivel11.html), no como el index del juego.
const assert = require('assert'), fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..'), html = fs.readFileSync(path.join(raiz, 'nivel11.html'), 'utf8');
const Reg = require('../engine/ui/mundos-registro.js');

// 1) la tarjeta del selector abre nivel11.html con el héroe y el perfil, y es el Mundo 11
const m = Reg.obtener('clasico');
assert.ok(m && !m.bloqueado && m.nivel === 'MUNDO 11', 'la tarjeta «Torneo Clásico» es el Mundo 11');
assert.ok(/^nivel11\.html\?/.test(m.url({ id: 'ana', avatar: 'kage' })) && /heroe=kage/.test(m.url({ id: 'ana', avatar: 'kage' })) && /perfil=ana/.test(m.url({ id: 'ana', avatar: 'kage' })));
assert.ok(!/clasico:\s*q\s*=>\s*continuar/.test(fs.readFileSync(path.join(raiz, 'engine/nivel1/perfil-ui.js'), 'utf8')), 'el selector ya no lo lanza dentro del index');

// 2) la página es del juego clásico pero NO es el index: sin intro, sin menú, sin selector, con su arranque propio
assert.ok(/<title>[^<]*Torneo Clásico/.test(html), 'título propio');
assert.ok(html.includes('id="n11Inicio"') && html.includes('id="n11Jugar"') && html.includes('n11-arranque'), 'tiene pantalla de inicio y arranque propio');
['intro-2026.js', 'menu-2026.js', 'selector-mundos.js', 'perfil-ui.js', 'portada3d.js', 'jugar-2026.js'].forEach(s => assert.ok(!html.includes('/' + s) , 'no debe cargar ' + s));
assert.ok(html.includes('engine/core/ios-comun.js') && html.includes('engine/ui/portal-entrada.js'), 'trae la capa de iPhone y el portal de entrada como los demás mundos');
assert.ok(html.includes('engine/juego-principal.js') && html.includes('engine/ui/hud-nuevo.js') && html.includes('engine/ui/barra-progreso.js'), 'usa el motor del juego clásico');
assert.ok(html.includes("index.html?mundos=1") && /window\.showS=function/.test(html), 'volver / inicio regresan al selector de mundos');
assert.ok(/#S2\.scr/.test(html), 'la pantalla de juego (#S2) es transparente: si no, tapa el canvas y solo se ve el HUD');

// 3) todos los scripts que carga existen y el arranque es JavaScript válido
(html.match(/<script src="([^"?]+)/g) || []).map(x => x.slice(13)).forEach(f => assert.ok(fs.existsSync(path.join(raiz, f)), 'falta el script ' + f));
const arranque = html.match(/<script id="n11-arranque">([\s\S]*?)<\/script>/)[1];
assert.doesNotThrow(() => new Function(arranque), 'el arranque de nivel11.html debe ser JavaScript válido');

// 3b) héroes del motor (sakura/kage) y SIN version.js/NJ_BUILD: version.js recarga con ?v= y borra ?heroe= y ?perfil= (el torneo perdía el jugador)
assert.ok(/var CH=kage\?'kage':'sakura'/.test(html), 'usa los ids de héroe del motor');
assert.ok(!/window\.NJ_BUILD\s*=/.test(html) && !html.includes('engine/core/version.js'), 'no lleva NJ_BUILD ni version.js (eso es del index)');

// 4) está en el precache para que funcione sin internet
assert.ok((p => p.codigo.concat(p.activos).includes('nivel11.html'))(JSON.parse(fs.readFileSync(path.join(raiz, 'precache.json'), 'utf8'))), 'nivel11.html está en precache.json');
console.log('  ✓ Mundo 11 «Torneo Clásico» (nivel11.html) OK');
