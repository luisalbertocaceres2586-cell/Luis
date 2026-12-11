#!/usr/bin/env node
/**
 * Genera precache.json: la lista de archivos que el juego necesita para abrir SIN internet.
 * sw.js la usa cuando se le pide "precargar" (ver engine/core/sw-registro.js). Es determinista: no lleva fecha,
 * así que solo cambia cuando cambia la lista de verdad (y no ensucia el historial de git).
 *
 * Uso:   node tools/generar_precache.js           → escribe precache.json
 *        node tools/generar_precache.js --check   → falla si precache.json está desactualizado
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { RAIZ, referenciasServidas: referencias, paquetesPorMundo, tam } = require('./lib-referencias');

function generar() {
  const { activos, codigo } = referencias();
  const A = [...activos].sort(), C = [...codigo].sort();
  const bytes = A.reduce((s, f) => s + tam(f), 0) + C.reduce((s, f) => s + tam(f), 0);
  const huella = crypto.createHash('sha1').update(A.concat(C).map(f => f + ':' + tam(f)).join('\n')).digest('hex').slice(0, 10);
  // recursos propios de cada nivel (carpeta /nivelN/): los usa engine/core/precarga-niveles.js para bajar el nivel siguiente en segundo plano
  const niveles = {};
  for (const f of A) { const m = f.match(/\/(nivel\d+)\//); if (m) (niveles[m[1]] = niveles[m[1]] || []).push(f); }
  // paquetes por mundo: «base» (selector + lo compartido) y uno por página de nivel. Cada paquete suma, además, lo que el escáner global
  // encontró dentro de la carpeta de ese nivel (assets/nivelN/…). Lo que no cae en ningún paquete queda en «resto» (solo con ?offline=todo).
  const paq = paquetesPorMundo(), mundos = {}, usados = new Set();
  const peso = l => +(l.reduce((t, f) => t + tam(f), 0) / 1048576).toFixed(1);
  for (const [k, v] of Object.entries(paq)) {
    const act = new Set(v.activos); const m = k.match(/^nivel(\d+)/);
    if (m) for (const f of A) if (f.includes('/nivel' + m[1] + '/')) act.add(f);
    mundos[k] = { codigo: v.codigo, activos: [...act].sort() };
  }
  for (const k of Object.keys(mundos)) { if (k === 'base') continue; mundos[k].activos = mundos[k].activos.filter(f => !mundos.base.activos.includes(f)); }
  Object.values(mundos).forEach(v => v.codigo.concat(v.activos).forEach(f => usados.add(f)));
  mundos.resto = { codigo: C.filter(f => !usados.has(f)), activos: A.filter(f => !usados.has(f)) };
  for (const v of Object.values(mundos)) v.mb = peso(v.codigo.concat(v.activos));
  return {
    _nota: 'Generado por tools/generar_precache.js (lo hace solo GitHub al publicar). No editar a mano.',
    v: huella,
    mb: +(bytes / 1048576).toFixed(1),
    codigo: C,
    activos: A,
    niveles,
    mundos,
  };
}

if (require.main === module) {
  const destino = path.join(RAIZ, 'precache.json');
  const nuevo = JSON.stringify(generar(), null, 1) + '\n';
  if (process.argv.includes('--check')) {
    const actual = fs.existsSync(destino) ? fs.readFileSync(destino, 'utf8') : '';
    if (actual !== nuevo) { console.error('precache.json está desactualizado: ejecuta  node tools/generar_precache.js'); process.exit(1); }
    console.log('precache.json al día'); process.exit(0);
  }
  const previo = fs.existsSync(destino) ? fs.readFileSync(destino, 'utf8') : '';
  if (previo === nuevo) console.log('precache.json sin cambios');
  else { fs.writeFileSync(destino, nuevo); console.log('precache.json actualizado'); }
  const j = JSON.parse(nuevo);
  console.log(`  ${j.codigo.length} archivos de código + ${j.activos.length} recursos ≈ ${j.mb} MB`);
  console.log('  paquetes: ' + Object.entries(j.mundos).map(([k, v]) => k + ' ' + v.mb + ' MB').join(' · '));
}
module.exports = { generar };
