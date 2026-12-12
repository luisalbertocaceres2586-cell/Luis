// Mundo 11 «Torneo Clásico»: nivel original propio (nivel11.html). Ya no es una copia del index ni del juego tipo plataformas anterior.
const assert = require('assert'), fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..'), html = fs.readFileSync(path.join(raiz, 'nivel11.html'), 'utf8');
const Reg = require('../engine/ui/mundos-registro.js');

// 1) la tarjeta del selector abre nivel11.html con el héroe y el perfil, y es el Mundo 11
const m = Reg.obtener('clasico'), u = m.url({ id: 'ana', avatar: 'kage' });
assert.ok(m && !m.bloqueado && m.nivel === 'MUNDO 11', 'la tarjeta «Torneo Clásico» es el Mundo 11');
assert.ok(/^nivel11\.html\?/.test(u) && /heroe=kage/.test(u) && /perfil=ana/.test(u), 'abre nivel11.html con héroe y perfil');
assert.ok(!/clasico:\s*q\s*=>\s*continuar/.test(fs.readFileSync(path.join(raiz, 'engine/nivel1/perfil-ui.js'), 'utf8')), 'el selector ya no lo lanza dentro del index');

// 2) es un nivel propio y liviano: sin el motor/menú/intro del index, sin version.js (recargaba con ?v= y borraba ?heroe= y ?perfil=)
['engine/juego-principal.js', 'intro-2026.js', 'menu-2026.js', 'selector-mundos.js', 'perfil-ui.js', 'engine/core/version.js'].forEach(s => assert.ok(!html.includes(s), 'no debe cargar ' + s));
assert.ok(!/window\.NJ_BUILD\s*=/.test(html), 'sin NJ_BUILD');
assert.ok(html.includes('engine/core/ios-comun.js') && html.includes('engine/core/offline-mundos.js') && html.includes('engine/ui/portal-entrada.js') && html.includes('engine/nivel1/perfiles.js'), 'capas comunes de los niveles');
assert.ok(html.includes('index.html?mundos=1'), 'volver regresa al selector de mundos');
assert.ok(html.includes('id="iJugar"') && html.includes('id="pau"') && html.includes('id="res"') && html.includes('id="ctl"'), 'inicio, pausa, resultado y controles táctiles');

// 3) no se parece a Super Mario: sin tubos verdes ni ladrillos; usa el arte nuevo del Nivel 1 y los cuadros nuevos de Sakura/Antarez
assert.ok(!/pipe|tubo|NINJA_TILES/i.test(html), 'sin tubos ni mosaicos del juego anterior');
['terreno/suelo_bosque', 'terreno/plataforma_bambu', 'terreno/plataforma_piedra_toro', 'terreno/kunai_trampa', 'enemigos/ninja_sombra'].forEach(a => assert.ok(html.includes(a), 'usa ' + a));
assert.ok(html.includes('assets/characters/sakura_assets/sakura/manifest.js') && html.includes('assets/characters/antarez/manifest.js'), 'héroes nuevos por manifiesto');

// 4) todos los archivos que nombra existen (arte y scripts), y el JS del juego es válido
const arte = [...html.matchAll(/'(assets\/[\w\/.-]+\.webp)'/g)].map(x => x[1]);
assert.ok(arte.length >= 14, 'nombra el arte con rutas completas (así el precache lo encuentra)');
arte.forEach(a => assert.ok(fs.existsSync(path.join(raiz, a)), 'falta el arte ' + a));
(html.match(/<script src="([^"?]+)/g) || []).map(x => x.slice(13)).forEach(f => assert.ok(fs.existsSync(path.join(raiz, f)), 'falta el script ' + f));
const juego = html.match(/<script id="n11-juego">([\s\S]*?)<\/script>/)[1];
assert.doesNotThrow(() => new Function(juego), 'el JavaScript de nivel11.html es válido');

// 5) reglas del juego que no deben romperse
assert.ok(/barajar\(\[1,2\],R\)\.concat\(\[0\]\)/.test(html), 'el pergamino del suelo va al final (no se toca por accidente)');
assert.ok(!/P\.vy<-420/.test(html), 'el salto es siempre completo (un toque corto debe pasar una roca)');
assert.ok(/herir|derrota|nivelListo|guardar\(/.test(html), 'vidas, derrota, nivel superado y guardado de avance');

// 6) está en el precache para funcionar sin internet
assert.ok((p => p.codigo.concat(p.activos).includes('nivel11.html'))(JSON.parse(fs.readFileSync(path.join(raiz, 'precache.json'), 'utf8'))), 'nivel11.html está en precache.json');
console.log('  ✓ Mundo 11 «Torneo Clásico» (nivel propio, arte nuevo) OK');
