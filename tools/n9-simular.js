#!/usr/bin/env node
/* Mundo 9 — simulador/«bot»: prueba muchos tiros en la física REAL de cada ronda (con cada pergamino como el correcto) y dice
   cuántos tiros distintos la ganan. Sirve para comprobar que ninguna ronda es imposible y para calibrar la dificultad.
   Uso:  node tools/n9-simular.js [9-3] [--ronda 1] [--rapido]      Necesita matter-js (npm i --no-save matter-js@0.19.0; es el mismo que trae Phaser). */
const path = require('path');
let Matter; try { Matter = require('matter-js'); } catch (e) { try { Matter = require('/tmp/mt/node_modules/matter-js'); } catch (e2) { console.error('Falta matter-js: npm i --no-save matter-js@0.19.0'); process.exit(2); } }
const F = require('../engine/nivel9/fisica.js'), N = require('../engine/nivel9/niveles.js'), L = require('../engine/nivel9/logica.js');
const args = process.argv.slice(2), idSel = args.find(a => /^9-\d$/.test(a)), rIdx = args.includes('--ronda') ? +args[args.indexOf('--ronda') + 1] : null, rapido = args.includes('--rapido');

function disparo(rd, slot, tipo, ang, u, tap, semilla) {
  const def = Object.assign({}, rd.def, { correcta: slot, opciones: rd.def.opciones });
  const M = F.crear(Matter, def); M.asentar(160);
  const T = F.TIROS[tipo], so = F.salida(ang, u);
  M.lanzar(tipo, so.vx, so.vy, { x: so.x, y: so.y });
  let tapped = tap == null || !T.tap, t;
  for (t = 0; t < 640; t++) {
    M.paso(); if (!tapped && t === tap) { M.activar(); tapped = true; }
    if (t > 40 && M.reposo()) break;
  }
  const bien = M.caidas[slot], mal = M.caidas.filter((c, i) => c && i !== slot).length;
  M.limpiar();
  return { bien, mal, puntos: M.puntos, t };
}
const angs = [], us = [];
for (let a = 0.12; a <= 1.4; a += rapido ? 0.09 : 0.045) angs.push(+a.toFixed(3));
for (let u = 0.35; u <= 1.001; u += rapido ? 0.16 : 0.08) us.push(+u.toFixed(2));

let total = 0, malos = 0; const t0 = Date.now();
N.LISTA.filter(l => !idSel || l.id === idSel).forEach(nivel => {
  nivel.rondas.forEach((_, ri) => {
    if (rIdx != null && ri !== rIdx) return;
    const rd = L.armarRonda(nivel, ri, 1234, []);
    const tipos = Array.from(new Set(rd.tiros)), fila = [];
    for (let slot = 0; slot < 3; slot++) {
      let limpias = 0, sucias = 0, probadas = 0, mejor = null; const porTipo = {};
      tipos.forEach(tipo => {
        const taps = F.TIROS[tipo].tap ? rapido ? [null, 30, 50] : [null, 22, 38, 56] : [null];
        let ok = 0;
        angs.forEach(a => us.forEach(u => taps.forEach(tp => {
          const r = disparo(rd, slot, tipo, a, u, tp); probadas++;
          if (r.bien && r.mal === 0) { limpias++; ok++; if (!mejor || r.puntos > mejor.puntos) mejor = { tipo, a, u, tp, puntos: r.puntos }; }
          else if (r.bien) sucias++;
        })));
        porTipo[tipo] = ok;
      });
      fila.push({ slot, limpias, sucias, probadas, porTipo, mejor });
    }
    const q = rd.pregunta; total++;
    const peor = fila.reduce((m, f) => Math.min(m, f.limpias), 1e9);
    if (peor === 0) malos++;
    console.log(nivel.id + ' R' + (ri + 1) + ' (' + q.a + '×' + q.b + ') ' + fila.map(f => 'P' + f.slot + (f.slot === rd.pregunta.correcta ? '*' : '') + ': ' + f.limpias + '/' + f.probadas + ' limpias' + (f.limpias ? '' : ' ⚠ SIN SOLUCIÓN') + ' [' + Object.entries(f.porTipo).map(([k, v]) => k[0] + v).join(' ') + ']').join('  ') + (peor === 0 ? '   ← IMPOSIBLE' : ''));
  });
});
console.log('\n' + total + ' rondas · ' + malos + ' con algún pergamino imposible · ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s');
process.exit(malos ? 1 : 0);
