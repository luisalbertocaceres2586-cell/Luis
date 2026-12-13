/* Protege lo que Google Play y la ley exigen, para que un cambio futuro no lo estropee:
 *  1) El juego que se distribuye no contiene personajes ni marcas ajenas.
 *  2) No hay vínculos con un colegio ni con docentes (el juego es de uso general).
 *  3) El aviso legal y el servidor tienen la misma versión y el contacto del autor.
 *  4) El manifiesto web, los íconos y las páginas legales existen y cumplen los límites de la tienda.
 *  5) El título de la ficha no pasa de 30 caracteres (límite de Google Play). */
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const RAIZ = path.join(__dirname, '..');
const leer = p => fs.readFileSync(path.join(RAIZ, p), 'utf8');
const existe = p => fs.existsSync(path.join(RAIZ, p));

// ── archivos que se distribuyen con el juego ──
function archivos(dir, acum = []) {
  for (const e of fs.readdirSync(path.join(RAIZ, dir), { withFileTypes: true })) {
    const rel = path.posix.join(dir, e.name);
    if (e.isDirectory()) { if (!['vendor', 'node_modules', '_originales', '_previews'].includes(e.name)) archivos(rel, acum); }
    else if (/\.(js|css|html|json)$/.test(e.name)) acum.push(rel);
  }
  return acum;
}
const distribuidos = [
  ...fs.readdirSync(RAIZ).filter(f => /\.(html|json)$/.test(f) && f !== 'precache.json'),
  ...archivos('engine'),
  ...['assets/descripciones.json', 'assets/banco-arte.json'].filter(existe),
];

// 1) marcas y personajes ajenos
const MARCAS = /\b(mario|peach|luigi|bowser|nintendo|pok[eé]mon|pikachu|sonic|naruto|sasuke|goku|zelda|disney|pixar|candy ?crush|subway ?surfers?|angry ?birds?|geometry ?dash|fruit ?ninja)\b/i;
const malas = [];
for (const f of distribuidos) {
  const t = leer(f).split('\n');
  t.forEach((l, i) => {
    if (l.length > 20000) return;
    const m = MARCAS.exec(l);
    if (m) malas.push(f + ':' + (i + 1) + '  «' + m[0] + '»');
  });
}
assert.deepStrictEqual(malas, [], 'marcas o personajes ajenos en el juego:\n  ' + malas.slice(0, 10).join('\n  '));

// 2) sin vínculos con un colegio ni docentes (el aviso de seguridad «no escribas tu colegio» sí es válido)
const ESCUELA = /\b(docentes?|(?<!tu )colegio|bol[ií]var|colbol[ií]var|profe luis|profesor luis|mis estudiantes|c[oó]digo de clase)\b/i;
const escuela = [];
for (const f of distribuidos) {
  if (f.startsWith('assets/')) continue;                 // los catálogos de arte describen imágenes, no textos del juego
  leer(f).split('\n').forEach((l, i) => {
    if (l.length > 20000) return;
    const m = ESCUELA.exec(l);
    if (m) escuela.push(f + ':' + (i + 1) + '  «' + m[0] + '»');
  });
}
assert.deepStrictEqual(escuela, [], 'menciones a colegio/docentes en el juego:\n  ' + escuela.slice(0, 10).join('\n  '));

// 2b) el juego no carga nada de servidores de terceros (la política de privacidad dice que no hay terceros):
//     solo se permite el servidor de cuentas de Google Apps Script, la propia página y espacios de nombres
const PERMITIDOS = ['script.google.com', 'luisalbertocaceres2586-cell.github.io', 'www.w3.org', 'localhost', 'sitio'];
const externos = [];
for (const f of distribuidos) {
  if (f.startsWith('assets/') || f === 'package-lock.json' || f === 'package.json') continue;
  leer(f).split('\n').forEach((l, i) => {
    if (l.length > 8000) return;
    for (const m of l.matchAll(/https?:\/\/([A-Za-z0-9.-]+)/g)) {
      if (!PERMITIDOS.includes(m[1])) externos.push(f + ':' + (i + 1) + '  ' + m[0]);
    }
  });
}
assert.deepStrictEqual(externos, [], 'el juego referencia servidores de terceros (revisa la política de privacidad y Seguridad de los datos):\n  ' + externos.slice(0, 10).join('\n  '));

// 3) aviso legal ↔ servidor
const legal = leer('engine/legal.js');
const verLegal = (/version:\s*'([^']+)'/.exec(legal) || [])[1];
const verServidor = (/const VERSION_LEGAL\s*=\s*'([^']+)'/.exec(leer('servidor/Code.gs')) || [])[1];
assert.ok(verLegal && verLegal === verServidor, 'engine/legal.js (' + verLegal + ') y servidor/Code.gs (' + verServidor + ') deben tener la misma versión del aviso');
assert.ok(/contacto:\s*'[^'\s]+@[^'\s]+\.[a-z]{2,}'/.test(legal), 'el aviso legal debe traer un correo de contacto');
assert.ok(/responsable:\s*'Luis Alberto Avellaneda Cáceres'/.test(legal), 'el aviso legal debe nombrar al responsable');
assert.ok(/ChatGPT/.test(legal) && /Claude/.test(legal), 'los créditos deben declarar el arte con IA y la ayuda de Claude');

// 4) manifiesto, íconos y páginas obligatorias
const man = JSON.parse(leer('manifest.json'));
assert.ok(man.name && man.short_name && man.short_name.length <= 12, 'manifest: name y short_name (máx. 12)');
assert.ok(man.start_url && man.scope && man.display, 'manifest: start_url, scope y display');
const tiene = (sz, prop) => (man.icons || []).some(i => i.sizes === sz && (i.purpose || 'any').split(' ').includes(prop));
assert.ok(tiene('192x192', 'any') && tiene('512x512', 'any'), 'manifest: íconos 192 y 512');
assert.ok(tiene('512x512', 'maskable'), 'manifest: ícono maskable 512 (Android adaptativo)');
for (const i of man.icons) assert.ok(existe(i.src.replace(/^\.\//, '')), 'falta el ícono ' + i.src);
for (const p of ['privacidad.html', 'privacy-en.html', 'eliminar-cuenta.html', 'offline.html', 'sw.js', '.nojekyll', '.well-known/assetlinks.json.plantilla']) {
  assert.ok(existe(p), 'falta ' + p);
}
const pol = leer('privacidad.html');
assert.ok(/luis2586ac@gmail\.com/.test(pol) && /Luis Alberto Avellaneda/.test(pol), 'la política de privacidad debe traer responsable y contacto');

// 5) título de la ficha ≤ 30 caracteres
const titulo = (/\*\*T[ií]tulo \(m[aá]x\. 30\):\*\*\s*`([^`]+)`/.exec(leer('docs/playstore/FICHA_TIENDA.md')) || [])[1];
assert.ok(titulo && titulo.length <= 30, 'el título de la ficha debe tener 30 caracteres o menos (tiene ' + (titulo || '').length + ')');
const twa = JSON.parse(leer('docs/playstore/twa-manifest.json'));
assert.ok(twa.name.length <= 30 && twa.launcherName.length <= 12, 'twa-manifest: name ≤ 30 y launcherName ≤ 12');
assert.strictEqual(twa.name, titulo, 'el nombre del TWA debe coincidir con el título de la ficha');

console.log('Play: limpieza legal y requisitos de empaquetado OK');
