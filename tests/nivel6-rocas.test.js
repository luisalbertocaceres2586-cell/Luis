// Nivel 6: las ROCAS FLOTANTES opcionales deben poder alcanzarse con la física real (salto desde el borde de la isla, o de la roca anterior)
// y no deben colarse en la secuencia isla-puente-isla que recorre el robot de nivel6-partida.test.js (window.__n6.PL).
const assert = require('assert');
const { crearEntorno } = require('./lib-nivel6.js');
const FD = 1 / 60, C = Math.SQRT1_2, S = Math.SQRT1_2;   // cámara fija a 45°

(async () => {
  const E = crearEntorno({ semilla: 1 }); await E.esperar(80);
  assert.deepStrictEqual(E.errores(), [], 'errores al cargar: ' + E.errores().join(' | '));
  const n = E.win.__n6, p = n.p; n.god = true; n.go();
  assert(n.ROCAS.length >= 4, 'faltan rocas flotantes (' + n.ROCAS.length + ')');
  assert(n.PL.length % 2 === 1 && n.PL.every((u, i) => i % 2 ? u.br : !u.br && !u.rock), 'n.PL debe ser isla, puente, isla… sin rocas');
  const tick = () => { n.step(FD); };
  const mover = (dx, dz) => { const d = Math.hypot(dx, dz) || 1; n.st.x = (C * dx - S * dz) / d; n.st.y = (-S * dx - C * dz) / d; };
  const saltar = v => E.tecla('Space', v);
  const reporte = [];
  for (const r of n.ROCAS) {
    const A = r.desde; assert(A, 'una roca no dice desde dónde se sube');
    const subida = r.top - A.top; assert(subida > 1 && subida <= 4.8, 'altura de roca fuera de lo razonable: ' + subida.toFixed(2));
    const eje = Math.abs(r.x - A.x) > Math.abs(r.z - A.z) ? 'x' : 'z', dir = Math.sign(eje === 'x' ? r.x - A.x : r.z - A.z);
    const borde = (eje === 'x' ? A.x + dir * A.w / 2 : A.z + dir * A.d / 2);
    for (const lejos of [1.5, 3]) {   // dos distancias de carrerilla
      p.x = eje === 'x' ? borde - dir * lejos : r.x; p.z = eje === 'z' ? borde - dir * lejos : r.z; p.y = A.top; p.vx = p.vz = p.vy = 0; p.gr = true; p.on = A; tick();
      let salto = false, doble = false, ok = false;
      for (let i = 0; i < 60 * 4 && !ok; i++) {
        // como una persona: carrerilla hasta el salto y, ya en el aire sobre la roca, suelta la palanca (el aire frena rápido)
        const dc = Math.abs((eje === 'x' ? p.x - r.x : p.z - r.z)); if (salto && dc < r.w / 2 + .2) { n.st.x = n.st.y = 0; } else mover(r.x - p.x, r.z - p.z);
        const resta = (borde - (eje === 'x' ? p.x : p.z)) * dir;
        if (!salto && p.gr && resta < 1) { saltar(1); salto = true; }
        if (salto && !p.gr && p.vy <= 0) saltar(0);   // salto SOSTENIDO hasta el ápice (soltar antes lo recorta: vy*0,6)
        const sobre = Math.abs(p.x - r.x) < r.w / 2 + .3 && Math.abs(p.z - r.z) < r.d / 2 + .3;
        if (salto && !doble && !p.gr && p.vy < -1 && !sobre && p.y < r.top + 2.5) { saltar(1); tick(); saltar(0); doble = true; }
        tick(); ok = p.on === r && p.gr;
      }
      n.st.x = n.st.y = 0; saltar(0);
      assert(ok, 'no se pudo subir a la roca (' + r.x.toFixed(1) + ', ' + r.z.toFixed(1) + ', +' + subida.toFixed(1) + ') desde ' + (A.rock ? 'la roca anterior' : A.art) + ' con carrerilla de ' + lejos);
      if (lejos === 1.5) reporte.push((doble ? 'doble' : 'simple') + ' +' + subida.toFixed(1));
    }
    // y el pergamino de bonus de la roca queda al alcance de quien está encima
    if (r.scb) { p.x = r.x; p.z = r.z; p.y = r.top; p.gr = true; p.on = r; tick(); assert(p.on === r, 'no se sostiene sobre la roca'); }
  }
  console.log('nivel6-rocas OK (' + n.ROCAS.length + ' rocas: ' + reporte.join(', ') + ')');
})().catch(e => { console.error(e); process.exit(1); });
