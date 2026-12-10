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
for (const r of pw) { const f = r.replace(/N7\+'/, 'assets/nivel7/').replace(/N10\+'/, 'assets/nivel10/').replace(/'/g, ''); assert(fs.existsSync(path.join(raiz, f)), 'falta arte del poder: ' + f); }
for (const k of ['hielo', 'oro', 'ojo', 'escudo', 'vida', 'limpia']) assert(new RegExp(k + ':N(7|10)').test(html), 'poder ' + k);
console.log('nivel10 OK');
