// Compuerta de adulto (engine/compuerta-adulto.js): PIN, lectura corta, bloqueo; y que nube.js la use.  Ejecutar: node tests/compuerta-adulto.test.js
const assert = require('assert'), fs = require('fs'), path = require('path');
const mem = {}; global.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
const G = require('../engine/compuerta-adulto.js'), P = G._puras;

(async () => {
  // PIN: formato
  ['1234', '123456', '0000'].forEach(x => assert.ok(P.pinValido(x), x));
  ['123', '1234567', 'abcd', '12 4', ''].forEach(x => assert.ok(!P.pinValido(x), 'rechaza ' + x));

  // lectura corta: acepta números o palabras, sin importar mayúsculas, tildes ni espacios; no es una cuenta de multiplicar
  const q = P.PREGUNTAS[0];
  ['15', 'quince', ' Quince ', 'QUINCE'].forEach(x => assert.ok(P.respuestaCorrecta(q, x), x));
  ['', '14', 'diez', 'cinco'].forEach(x => assert.ok(!P.respuestaCorrecta(q, x), 'rechaza ' + x));
  assert.ok(P.PREGUNTAS.every(x => !/multipl|×|\bx\b|por \d/i.test(x.p)), 'ninguna pregunta es de multiplicar');
  const dos = P.elegirPreguntas(); assert.strictEqual(dos.length, 2); assert.notStrictEqual(dos[0], dos[1]);
  assert.ok(/doce meses/.test(P.TEXTO) && /quince días hábiles/.test(P.TEXTO), 'el texto contiene los datos que se preguntan');

  // la respuesta correcta de cada pregunta está de verdad en el texto
  const t = P.norm(P.TEXTO);
  assert.ok(t.includes('quince') && t.includes('diez') && t.includes('doce') && t.includes('adulto'));

  // PIN: se guarda con sal y hash (nunca en claro) y se comprueba
  assert.strictEqual(G.tienePin(), false);
  assert.strictEqual(await G.fijarPin('12'), false, 'no guarda un PIN inválido');
  assert.strictEqual(await G.fijarPin('4821'), true);
  assert.strictEqual(G.tienePin(), true);
  assert.ok(!JSON.stringify(mem).includes('4821'), 'el PIN no queda en claro en el almacenamiento');
  assert.strictEqual(await G.comprobarPin('4821'), true);
  assert.strictEqual(await G.comprobarPin('4822'), false);
  assert.strictEqual(await G.comprobarPin('abcd'), false);
  const s1 = JSON.parse(mem.ninja_adulto_pin_v1); await G.fijarPin('4821'); const s2 = JSON.parse(mem.ninja_adulto_pin_v1);
  assert.notStrictEqual(s1.s, s2.s, 'la sal cambia en cada PIN nuevo');
  assert.strictEqual(P.MAX_INTENTOS, 5);

  // nube.js usa la compuerta en las tres acciones y NO deja pasar si el módulo falta
  const nube = fs.readFileSync(path.join(__dirname, '..', 'engine', 'nube.js'), 'utf8');
  assert.ok(/adulto\('eliminar la cuenta'\)/.test(nube), 'eliminar cuenta pide al adulto');
  assert.ok(/adulto\('crear una cuenta'\)/.test(nube), 'crear cuenta pide al adulto');
  assert.ok(/adulto\('mostrar el apodo en los rankings'\)/.test(nube), 'activar ranking pide al adulto');
  assert.ok(/Promise\.resolve\(false\)/.test(nube), 'si falta el módulo, se niega (no se deja pasar)');
  assert.ok(/ranking: c\.ranking === true/.test(nube), 'el ranking está oculto por defecto en el cliente');
  assert.ok(/Seguridad en línea/.test(nube), 'recordatorio de seguridad en línea en el ranking');

  // las páginas que cargan nube.js cargan antes la compuerta
  ['index.html', 'nivel1.html', 'nivel2.html', 'nivel3.html'].forEach(f => {
    const h = fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
    const a = h.indexOf('engine/compuerta-adulto.js'), b = h.indexOf('engine/nube.js');
    assert.ok(a > -1 && a < b, f + ' carga la compuerta antes de nube.js');
  });
  console.log('compuerta-adulto: OK');
})().catch(e => { console.error(e); process.exit(1); });
