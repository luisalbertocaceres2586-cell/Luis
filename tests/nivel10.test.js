// Mundo 10 «Corta y Gana»: dificultad pareja, control de velocidad, carriles, poderes con arte, 5 jefes y 4 tipos de reto.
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
// jefes y retos (PR #134): el script es JS válido, hay 8 subniveles, 5 jefes con arte y 4 tipos de reto
const js = html.match(/<script>([\s\S]*?)<\/script>/g).pop().replace(/<\/?script>/g, '');
assert.doesNotThrow(() => new Function(js), 'nivel10.html: el script debe ser JavaScript válido');
assert.ok((js.match(/\{id:'10-\d'/g) || []).length === 8, 'deben existir 8 subniveles');
['g1_cerezo', 'g2_farolillo', 'g4_golem', 'g3_dragon', 'g5_raijin'].forEach(g => assert.ok(fs.existsSync(path.join(raiz, 'assets/nivel3/arte/guardianes', g + '.png')), 'falta el jefe ' + g));
['dir', 'falt', 'div', 'mult'].forEach(k => assert.ok(js.includes("'" + k + "'"), 'falta el tipo de reto ' + k));
// los poderes de ambas ramas conviven: sonido y efecto de la ráfaga/corazón asignados a limpia/vida
assert.ok(/SON\.limpia=SON\.rafaga/.test(js) && /SON\.vida=SON\.corazon/.test(js), 'sonidos de limpia y vida');
assert.ok(/rafaga:N7\+'poderes\/rafaga_sakura\.png'/.test(js) && fs.existsSync(path.join(raiz, 'assets/nivel7/poderes/rafaga_sakura.png')), 'efecto visual de la ráfaga');
console.log('nivel10 OK: velocidad, carriles, poderes, 5 jefes y 4 tipos de reto');
