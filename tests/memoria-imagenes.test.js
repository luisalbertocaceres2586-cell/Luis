// Memoria de imágenes por nivel: ningún nivel debe pasar su límite (tools/presupuesto.json → memoria_nivel_mb). Ver tools/memoria_imagenes.js
const { spawnSync } = require('child_process'); const path = require('path');
const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'tools', 'memoria_imagenes.js')], { encoding: 'utf8' });
if (r.status !== 0) { console.error(r.stdout + r.stderr); process.exit(1); }
console.log('memoria-imagenes OK');
