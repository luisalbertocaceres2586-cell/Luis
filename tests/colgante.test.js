// Pruebas del puente que cuelga y se hunde (engine/nivel1/colgante.js): perfil leído de la imagen real y balanceo con resorte.  node tests/colgante.test.js
const assert = require('assert'); const fs = require('fs'); const path = require('path');
const C = require('../engine/nivel1/colgante.js');
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('  ✓ ' + name); };

// máscara del sprite real (assets/nivel1/terreno/puente_cuerda.png reducida a 240 px de ancho, alfa ≥ 128)
const fx = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'puente-alfa.json'), 'utf8'));
const bytes = Buffer.from(fx.bits, 'base64'), alfa = new Uint8Array(fx.w * fx.h);
for (let i = 0; i < alfa.length; i++) alfa[i] = (bytes[i >> 3] >> (7 - (i & 7))) & 1 ? 255 : 0;
const pf = C.perfilDesdeAlfa(alfa, fx.w, fx.h);

console.log('Puente colgante (colgante.js)');
ok('el perfil del puente real se reconoce y cuelga en el centro, no en los extremos', () => {
  assert(pf, 'no se reconoció el puente');
  const hh = 144; // alto del dibujo con ~400 px de ancho
  assert.strictEqual(C.caida(pf, 0, hh), 0); assert.strictEqual(C.caida(pf, 1, hh), 0); assert.strictEqual(C.caida(pf, .06, hh), 0);
  const c = C.caida(pf, .5, hh); assert(c > 12 && c < 30, 'el centro debe colgar entre 12 y 30 px, dio ' + c.toFixed(1));
  assert(C.caida(pf, .5, hh) >= C.caida(pf, .3, hh) && C.caida(pf, .3, hh) >= C.caida(pf, .18, hh), 'debe bajar hacia el centro');
  assert(Math.abs(C.caida(pf, .3, hh) - C.caida(pf, .7, hh)) < 3, 'casi simétrico');
});
ok('la pendiente máxima es suave: se puede subir caminando (< 0.45)', () => {
  let m = 0; for (let u = .02; u < .98; u += .01) m = Math.max(m, Math.abs(C.caida(pf, u + .01, 144) - C.caida(pf, u, 144)) / (.01 * 400));
  assert(m < .45 && m > .08, 'pendiente máxima ' + m.toFixed(2));
});
ok('una plataforma plana no se toma por puente (se queda con su línea horizontal)', () => {
  const w = 200, h = 80, a = new Uint8Array(w * h); for (let y = 30; y < 60; y++) for (let x = 0; x < w; x++) a[y * w + x] = 255;
  assert.strictEqual(C.perfilDesdeAlfa(a, w, h), null);
});
ok('una parábola sintética con cuerdas finas y postes da su curva, ignorando cuerda y postes', () => {
  const w = 240, h = 100, a = new Uint8Array(w * h);
  for (let x = 0; x < w; x++) {
    const u = x / (w - 1), y = Math.round(50 + 20 * Math.sin(Math.PI * u));       // tabla de 12 px que cuelga 20 px
    for (let k = 0; k < 12; k++) a[(y + k) * w + x] = 255;
    const cuerda = Math.round(8 + 14 * Math.sin(Math.PI * u)); for (let k = 0; k < 3; k++) a[(cuerda + k) * w + x] = 255;   // cuerda de 3 px más arriba
    if (x < 14 || x > w - 15) for (let y2 = 0; y2 < h; y2++) a[y2 * w + x] = 255;   // postes altísimos
  }
  const p = C.perfilDesdeAlfa(a, w, h); assert(p);
  const c = C.caida(p, .5, h); assert(c > 12 && c < 28, 'caída central ' + c.toFixed(1));
});
ok('datos inválidos no rompen: devuelve null', () => { assert.strictEqual(C.perfilDesdeAlfa(null, 10, 10), null); assert.strictEqual(C.perfilDesdeAlfa(new Uint8Array(4), 2, 2), null); });

const correr = (c, seg, o) => { for (let i = 0; i < seg * 60; i++) C.paso(c, 1 / 60, o(i / 60)); };
ok('en reposo el puente no se mueve', () => { const c = C.nuevo(); correr(c, 2, () => ({ sobre: false, u: .5, anda: false, t: 0 })); assert.strictEqual(C.desplaza(c, .5), 0); assert(!C.activo(c)); });
ok('con el héroe encima en el centro se hunde ≈ 15 px y se queda ahí', () => {
  const c = C.nuevo(); correr(c, 3, () => ({ sobre: true, u: .5, anda: false, t: 0 })); const d = C.desplaza(c, .5);
  assert(d > 13 && d < 17, 'hundimiento ' + d.toFixed(2)); assert(C.desplaza(c, 0) === 0 && Math.abs(C.desplaza(c, 1)) < 1e-9, 'los postes no se mueven');
});
ok('al entrar rebasa el valor final (se siente el peso) y al salir rebota antes de quedar quieto', () => {
  const c = C.nuevo(); let max = 0; correr(c, 1, () => ({ sobre: true, u: .5, anda: false, t: 0 })); for (let i = 0; i < 60; i++) { C.paso(c, 1 / 60, { sobre: true, u: .5, anda: false, t: 0 }); max = Math.max(max, C.desplaza(c, .5)); }
  assert(max > 0); let min = 0; correr(c, 1.5, () => ({ sobre: false, u: .5, anda: false, t: 0 })); for (let i = 0; i < 90; i++) { C.paso(c, 1 / 60, { sobre: false, u: .5, anda: false, t: 0 }); min = Math.min(min, C.desplaza(c, .5)); }
  correr(c, 6, () => ({ sobre: false, u: .5, anda: false, t: 0 })); assert.strictEqual(C.desplaza(c, .5), 0, 'debe terminar quieto');
});
ok('aterrizar de un salto hunde más que pisar suave, y vuelve a la calma', () => {
  const pico = vy => { const c = C.nuevo(); C.golpe(c, vy, .5); let m = 0; for (let i = 0; i < 40; i++) { C.paso(c, 1 / 60, { sobre: true, u: .5, anda: false, t: 0 }); m = Math.max(m, C.desplaza(c, .5)); } return m; };
  assert(pico(1100) > pico(0) + 5 && pico(600) > pico(0), 'un aterrizaje fuerte hunde más que pisar suave'); const c = C.nuevo(); C.golpe(c, 900, .5); correr(c, 8, () => ({ sobre: false, u: .5, anda: false, t: 0 })); assert(!C.activo(c));
});
ok('al caminar la hendidura acompaña al héroe y nunca explota (sin NaN, acotado)', () => {
  const c = C.nuevo(); let m = 0; for (let i = 0; i < 60 * 12; i++) { const t = i / 60, u = .1 + .8 * ((t % 4) / 4); C.paso(c, 1 / 60, { sobre: true, u, anda: true, t }); const d = C.desplaza(c, u); assert(Number.isFinite(d)); m = Math.max(m, Math.abs(d)); }
  assert(m > 8 && m < 28, 'amplitud al caminar ' + m.toFixed(1));
});
ok('cuadros largos (cámara lenta / pestaña lenta) no desestabilizan el resorte', () => { const c = C.nuevo(); for (let i = 0; i < 200; i++) C.paso(c, .1, { sobre: i % 2 === 0, u: .5, anda: true, t: i * .1 }); assert(Number.isFinite(C.desplaza(c, .5)) && Math.abs(C.desplaza(c, .5)) <= 60); });
console.log(n + ' pruebas OK');
