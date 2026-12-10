// Mundo 10 «Corta y Gana»: la dificultad sube de forma pareja, hay control de velocidad y los poderes tienen su arte.
const assert = require('assert'), fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..'), html = fs.readFileSync(path.join(raiz, 'nivel10.html'), 'utf8');
const lista = html.match(/const LISTA=\[([\s\S]*?)\];\n/)[1];
const niveles = lista.split('\n').filter(l => l.startsWith('{id:')).map(l => ({
  id: l.match(/id:'([^']+)'/)[1], v: +l.match(/v:([\d.]+)/)[1], gap: +l.match(/gap:([\d.]+)/)[1], ex: +l.match(/ex:(\d+)/)[1], bom: +l.match(/bom:([\d.]+)/)[1], n: +l.match(/n:(\d+)/)[1]
}));
assert.strictEqual(niveles.length, 8, '8 niveles');
for (let i = 1; i < niveles.length; i++) {
  assert(niveles[i].v > niveles[i - 1].v, 'la velocidad de caída sube nivel a nivel: ' + niveles[i].id);
  assert(niveles[i].gap <= niveles[i - 1].gap, 'las oleadas se acercan o se mantienen: ' + niveles[i].id);
  assert(niveles[i].ex >= niveles[i - 1].ex && niveles[i].bom >= niveles[i - 1].bom, 'más gemas y bombas con el nivel: ' + niveles[i].id);
}
assert(niveles[0].v <= .55 && niveles[0].bom === 0, 'el primer nivel es lento y sin bombas');
assert(niveles[7].v <= 1.1, 'el último nivel no pasa de la velocidad original');
assert(/id="rit"/.test(html) && /type="range"/.test(html), 'hay deslizador de velocidad');
assert(/ctlVel\(\)/.test(html.split('function pausar')[1]), 'el deslizador también está en la pausa');
assert(/NL=Math\.max\(4/.test(html) && /S\.lane/.test(html), 'las gemas salen por carriles (no se encimen)');
// poderes: el arte existe
const pw = html.match(/const PWR=\{([^}]*)\}/)[1].split(',').map(x => x.split(':')[1]);
for (const r of pw) { const f = r.replace(/N7\+'/, 'assets/nivel7/').replace(/'/g, ''); assert(fs.existsSync(path.join(raiz, f)), 'falta arte del poder: ' + f); }
for (const k of ['hielo', 'oro', 'ojo', 'escudo', 'vida', 'limpia']) assert(new RegExp(k + ':N7').test(html), 'poder ' + k);
// escenarios, retos y jefes (incorporado desde el PR #134 sobre la versión actual)
const js = html.match(/<script>([\s\S]*?)<\/script>/g).pop().replace(/<\/?script>/g, '');
assert.doesNotThrow(() => new Function(js), 'nivel10.html: el script debe ser JavaScript válido');
['g1_cerezo', 'g2_farolillo', 'g4_golem', 'g3_dragon', 'g5_raijin'].forEach(g => assert.ok(fs.existsSync(path.join(raiz, 'assets/nivel3/arte/guardianes', g + '.png')), 'falta el jefe ' + g));
assert.strictEqual((js.match(/\['10-\d','g\d_/g) || []).length, 5, 'hay 5 jefes');
['dir', 'falt', 'div', 'mult'].forEach(t => assert.ok(js.includes("'" + t + "'"), 'falta el tipo de reto ' + t));
const esc = js.match(/const ESC=\{([^}]*)\}/)[1];
(js.match(/fon:\[([^\]]*)\]/g) || []).join(',').match(/pano_\w+/g).concat(js.match(/jf:'(pano_\w+)'/g).map(x => x.slice(4, -1))).forEach(n => {
  assert.ok(esc.includes(n + ':'), 'el fondo ' + n + ' no tiene escenario (ESC)');
  assert.ok(fs.existsSync(path.join(raiz, 'assets/nivel3/arte/mundos', n + '.jpg')), 'falta el fondo ' + n);
});
console.log('nivel10 OK · 8 subniveles, 5 jefes, 4 tipos de reto, escenarios con fondo');

// mejoras de diciembre: la respuesta ya no sale siempre primero, velocidad en juego y arte propio del mundo 10
assert(/splice\(p,0,nuevo\('f',S\.good\(\)\)\)/.test(html) && /S\.pre/.test(html), 'la respuesta correcta entra en un lugar al azar de la oleada y a veces llegan antes los señuelos');
assert(!/lst\.push\(nuevo\('f',S\.good\(\)\)\)/.test(html), 'la correcta ya no se mete siempre de primera');
assert(/id="vMas"/.test(html) && /id="vMenos"/.test(html) && /function setRIT/.test(html), 'hay botones + y − para cambiar la velocidad durante la partida');
assert(/max="300"/.test(html) && /Math\.min\(3,/.test(html), 'la velocidad llega hasta 300 %');
assert(/vTop/.test(html) && /n\.vmax/.test(html), 'se guarda la velocidad máxima con racha');
const n10 = [...html.matchAll(/N10\+'([^']*?\.png)/g)].map(m => m[1]);
assert(n10.length >= 7, 'se usa arte de assets/nivel10');
n10.forEach(f => assert.ok(fs.existsSync(path.join(raiz, 'assets/nivel10', f)), 'falta el arte assets/nivel10/' + f));
const bombas = html.match(/const BOM=\{([^}]*)\}/)[1].match(/\w+:/g).map(x => x.slice(0, -1));
(js.match(/'(calavera|humo|hielo|lava|rayo)'\]/g) || []).forEach(x => assert(bombas.includes(x.slice(1, -2)), 'bomba sin arte: ' + x));
console.log('nivel10 mejoras OK · orden al azar, velocidad en juego, bombas por escenario');
