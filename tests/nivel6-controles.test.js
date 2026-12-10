// Nivel 6 · controles: diagonales con UNA tecla (para no depender de 3 teclas a la vez), salto orientado y control en el aire.
// Se ejecuta el nivel de verdad (tests/lib-nivel6.js) y se le dan teclas como las daría un teclado.
const assert = require('assert');
const { crearEntorno } = require('./lib-nivel6.js');
const pasos = (n, k) => { for (let i = 0; i < k; i++) n.step(1 / 60); };
const vel = p => Math.hypot(p.vx, p.vz);

(async () => {
  const nuevo = async () => { const E = crearEntorno(); await E.esperar(80); const n = E.win.__n6; n.go(); pasos(n, 30); return { E, n }; };

  // 1) una sola tecla = una diagonal (cuadrícula Q W E / A S D / Z X C y teclado numérico)
  for (const [tecla, l, r, u, d] of [['KeyQ', 1, 0, 1, 0], ['KeyE', 0, 1, 1, 0], ['KeyZ', 1, 0, 0, 1], ['KeyC', 0, 1, 0, 1], ['Numpad7', 1, 0, 1, 0], ['Numpad3', 0, 1, 0, 1], ['Home', 1, 0, 1, 0], ['PageDown', 0, 1, 0, 1], ['KeyX', 0, 0, 0, 1]]) {
    const { E, n } = await nuevo();
    E.tecla(tecla, 1); assert.deepStrictEqual([n.k.l, n.k.r, n.k.u, n.k.d], [l, r, u, d], tecla + ' no marca la dirección esperada');
    E.tecla(tecla, 0); assert.deepStrictEqual([n.k.l, n.k.r, n.k.u, n.k.d], [0, 0, 0, 0], tecla + ' no se soltó');
  }
  // soltar una diagonal no apaga la flecha que sigue pulsada
  { const { E, n } = await nuevo(); E.tecla('ArrowUp', 1); E.tecla('KeyQ', 1); E.tecla('KeyQ', 0); assert.strictEqual(n.k.u, 1, 'soltar Q apagó la flecha ↑'); assert.strictEqual(n.k.l, 0); }

  // 2) diagonal + salto con SOLO 2 teclas (Q + Espacio) y la diagonal se mantiene en el aire
  { const { E, n } = await nuevo(); E.tecla('KeyE', 1); pasos(n, 30); E.tecla('Space', 1); pasos(n, 6);
    assert(n.p.y > 0.4 && !n.p.gr, 'E + Espacio no saltó'); assert(vel(n.p) > 8, 'perdió la diagonal al saltar (v=' + vel(n.p).toFixed(1) + ')');
    E.tecla('Space', 0); E.tecla('KeyE', 0); }

  // 3) Z y X ya no saltan (son diagonal y atrás): solo mover
  { const { E, n } = await nuevo(); E.tecla('KeyX', 1); pasos(n, 8); E.tecla('KeyX', 0); assert(n.p.gr, 'X no debe saltar'); E.tecla('KeyZ', 1); pasos(n, 8); E.tecla('KeyZ', 0); assert(n.p.gr, 'Z no debe saltar'); }

  // 4) el salto sale ORIENTADO desde parada: quieta, mantengo ← y salto → ya va a toda velocidad hacia allí
  { const { E, n } = await nuevo(); assert(vel(n.p) < .5);
    E.tecla('ArrowLeft', 1); E.tecla('Space', 1); pasos(n, 3);
    assert(!n.p.gr && vel(n.p) > 8.5, 'el salto no salió orientado (v=' + vel(n.p).toFixed(1) + ')');
    E.tecla('Space', 0); E.tecla('ArrowLeft', 0); }

  // 5) en el aire se conserva el impulso si sueltas todo (antes frenaba en seco)
  { const { E, n } = await nuevo(); E.tecla('ArrowRight', 1); pasos(n, 30); E.tecla('Space', 1); pasos(n, 6); E.tecla('Space', 0);
    const v0 = vel(n.p); E.tecla('ArrowRight', 0); pasos(n, 18); const v1 = vel(n.p);
    assert(!n.p.gr && v1 > v0 * .55, 'soltar las flechas en el aire frena demasiado (' + v0.toFixed(1) + ' → ' + v1.toFixed(1) + ')'); }

  // 6) en el aire puedes CORREGIR: voy a la derecha, salto y pulso ← → en ~0.25 s ya me muevo hacia la izquierda
  { const { E, n } = await nuevo(); E.tecla('ArrowRight', 1); pasos(n, 30); E.tecla('Space', 1); pasos(n, 4); E.tecla('Space', 0);
    const x0 = n.p.x; E.tecla('ArrowRight', 0); E.tecla('ArrowLeft', 1); pasos(n, 16);
    const vx = n.p.vx * 1, vz = n.p.vz * 1; assert(!n.p.gr, 'ya aterrizó');
    E.tecla('ArrowLeft', 0); assert(n.p.vx !== undefined && Math.hypot(vx, vz) > 3, 'no responde a la corrección en el aire');
    // la velocidad ya apunta al lado contrario al del impulso inicial (punto ‹velocidad actual, dirección inicial› < 0)
    const nuevo2 = await nuevo(); nuevo2.E.tecla('ArrowRight', 1); pasos(nuevo2.n, 30); const d0 = { x: nuevo2.n.p.vx, z: nuevo2.n.p.vz };
    nuevo2.E.tecla('Space', 1); pasos(nuevo2.n, 4); nuevo2.E.tecla('Space', 0); nuevo2.E.tecla('ArrowRight', 0); nuevo2.E.tecla('ArrowLeft', 1); pasos(nuevo2.n, 16);
    assert(nuevo2.n.p.vx * d0.x + nuevo2.n.p.vz * d0.z < 0, 'no se puede invertir el salto en el aire'); }

  // 7) doble salto reorienta: salto recto, y en el aire pulso una diagonal + salto → cambia de rumbo
  { const { E, n } = await nuevo(); E.tecla('Space', 1); pasos(n, 4); E.tecla('Space', 0); pasos(n, 10);
    E.tecla('KeyC', 1); E.tecla('Space', 1); pasos(n, 3); assert(vel(n.p) > 9, 'el doble salto no reorientó (v=' + vel(n.p).toFixed(1) + ')'); E.tecla('Space', 0); E.tecla('KeyC', 0); }

  // 8) todo sigue sin errores y se puede dibujar con el anillo de aterrizaje
  { const { E, n } = await nuevo(); E.tecla('Space', 1); pasos(n, 6); E.tecla('Space', 0); E.cuadro(40); assert.deepStrictEqual(E.errores(), [], 'errores: ' + E.errores().join(' | ')); }

  console.log('nivel6-controles OK (diagonales de 1 tecla, salto orientado, control y corrección en el aire, doble salto reorienta)');
})().catch(e => { console.error(e); process.exit(1); });
