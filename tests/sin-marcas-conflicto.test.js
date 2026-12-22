// Ningún archivo del juego puede llevar marcas de conflicto de git (<<<<<<<, =======, >>>>>>>): rompen el JS y dejan la pantalla negra.
const { execSync } = require('child_process'), fs = require('fs'), path = require('path'), assert = require('assert');
const raiz = path.join(__dirname, '..');
const archivos = execSync('git ls-files', { cwd: raiz, maxBuffer: 64 * 1024 * 1024 }).toString().split('\n').filter(f => /\.(js|mjs|html|css|json|ts)$/.test(f) && !/^(tests|tools)\//.test(f) && !/^assets\/_originales\//.test(f));
const malos = [];
for (const f of archivos) {
  let t; try { t = fs.readFileSync(path.join(raiz, f), 'utf8'); } catch (e) { continue; }
  if (/^(<<<<<<< |>>>>>>> )/m.test(t) || /^=======$/m.test(t) && /^<<<<<<< /m.test(t)) malos.push(f);
}
assert.deepStrictEqual(malos, [], 'Marcas de conflicto de git en: ' + malos.join(', '));
console.log('sin marcas de conflicto OK · ' + archivos.length + ' archivos revisados');
