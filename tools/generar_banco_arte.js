#!/usr/bin/env node
/**
 * Genera el BANCO DE ARTE: un índice con metadatos de TODAS las imágenes del juego.   (npm run banco)
 *
 *   assets/banco-arte.json        índice que el juego puede consultar (engine/core/banco-arte.js → window.BancoArte)
 *   assets/banco-arte-fuentes.json hojas originales y previas (_originales, _hojas, _previews): NO se publican en el juego, sirven para volver a recortar
 *   assets/BANCO.md               resumen para personas (qué hay por nivel y categoría)
 *   assets/banco.html             buscador visual (ábrelo en el navegador)
 *
 * NO mueve ni renombra ninguna imagen (así ningún nivel se rompe). Solo describe lo que hay.
 * Por cada imagen (o serie de cuadros de animación) guarda:
 *   id, ruta (.png si existe, si no la que haya), webp (si tiene versión liviana), nivel, categoria, sub, tipo
 *   (imagen | serie | hoja), cuadros, patron, w, h, kb, usada (la usa algún nivel), usada_por (qué páginas/módulos),
 *   nombre, descripcion, uso, etiquetas.
 * Las descripciones se toman, en orden: assets/catalogo.json → tablas de CATALOGO.md y de cada LEEME.md → nombre del archivo.
 * Es seguro repetirlo cuando agregues imágenes: se regenera completo.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { referencias } = require('./lib-referencias');

const RAIZ = path.resolve(__dirname, '..');
const A = p => path.join(RAIZ, p);
const IMG = /\.(png|webp|jpe?g|gif|svg)$/i;
const FUENTE = /(^|\/)(_originales|_hojas|_hojas_originales|_previews|fuentes_originales|referencias)(\/|$)/;

// ---------- tamaño de imagen leyendo la cabecera (sin dependencias) ----------
function medidas(abs) {
  let fd, b = Buffer.alloc(64 * 1024);
  try { fd = fs.openSync(abs, 'r'); const n = fs.readSync(fd, b, 0, b.length, 0); b = b.subarray(0, n); } catch (e) { return null; } finally { if (fd) fs.closeSync(fd); }
  try {
    if (b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20)];
    if (b.toString('ascii', 0, 3) === 'GIF') return [b.readUInt16LE(6), b.readUInt16LE(8)];
    if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
      const t = b.toString('ascii', 12, 16);
      if (t === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
      if (t === 'VP8L') { const v = b.readUInt32LE(21); return [1 + (v & 0x3fff), 1 + ((v >> 14) & 0x3fff)]; }
      if (t === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
    }
    if (b[0] === 0xff && b[1] === 0xd8) {
      let i = 2;
      while (i < b.length - 9) {
        if (b[i] !== 0xff) { i++; continue; }
        const m = b[i + 1];
        if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
        i += 2 + b.readUInt16BE(i + 2);
      }
    }
    if (/\.svg$/i.test(abs)) {
      const s = b.toString('utf8');
      const w = /width="([\d.]+)/.exec(s), h = /height="([\d.]+)/.exec(s), vb = /viewBox="[\d.\s-]*?([\d.]+)\s+([\d.]+)"/.exec(s);
      if (w && h) return [Math.round(+w[1]), Math.round(+h[1])];
      if (vb) return [Math.round(+vb[1]), Math.round(+vb[2])];
    }
  } catch (e) { /* cabecera rara */ }
  return null;
}

// ---------- recorrer assets/ ----------
function listar(dir, out = []) {
  for (const e of fs.readdirSync(A(dir), { withFileTypes: true })) {
    const rel = dir + '/' + e.name;
    if (e.isDirectory()) listar(rel, out);
    else if (IMG.test(e.name)) out.push(rel);
  }
  return out;
}

// ---------- descripciones que ya existen ----------
const desc = new Map();       // ruta sin extensión → {nombre, descripcion, uso, etiquetas}
const sinExt = r => r.replace(/\.(png|webp|jpe?g|gif|svg)$/i, '');
function guardarDesc(ruta, d) { const k = sinExt(ruta); if (!desc.has(k)) desc.set(k, d); }

try {
  for (const e of JSON.parse(fs.readFileSync(A('assets/catalogo.json'), 'utf8')))
    guardarDesc(e.ruta, { nombre: e.nombre, descripcion: e.descripcion, uso: e.uso, etiquetas: e.etiquetas || [], grupo: e.grupo });
} catch (e) { /* sin catálogo previo */ }

// descripciones escritas a mano tras mirar cada imagen (assets/descripciones.json: ruta sin extensión → {nombre, descripcion, etiquetas, uso?, clave_codigo?})
let DESC_MANO = {};
try { DESC_MANO = JSON.parse(fs.readFileSync(A('assets/descripciones.json'), 'utf8')); } catch (e) { /* aún no existe */ }
for (const k in DESC_MANO) if (k.charAt(0) !== '_') {
  const d = DESC_MANO[k];
  guardarDesc(k, { nombre: d.nombre, descripcion: d.descripcion, uso: d.uso, etiquetas: (d.etiquetas || []).concat(d.clave_codigo ? [d.clave_codigo] : []), clave: d.clave_codigo });
}

// tablas markdown:  | `ruta` (×N) | **Nombre.** descripción | uso | tamaño |
function leerTablas(mdRel) {
  let txt; try { txt = fs.readFileSync(A(mdRel), 'utf8'); } catch (e) { return; }
  const base = path.posix.dirname(mdRel) + '/';
  for (const linea of txt.split('\n')) {
    const m = /^\|\s*`([^`]+\.(?:png|webp|jpe?g|gif|svg))`[^|]*\|([^|]*)\|([^|]*)\|/i.exec(linea);
    if (!m) continue;
    let ruta = m[1].trim();
    if (!ruta.startsWith('assets/')) ruta = fs.existsSync(A(base + ruta)) || ruta.includes('*') && !ruta.includes('/') ? base + ruta : 'assets/' + ruta;
    let texto = m[2].trim();
    const uso = m[3].trim();
    let nombre = '';
    const n = /^\*\*(.+?)\*\*\s*(.*)$/.exec(texto);
    if (n) { nombre = n[1].replace(/[.:]$/, ''); texto = n[2]; }
    const d = { nombre, descripcion: texto, uso, etiquetas: [] };
    if (ruta.includes('*')) {          // serie: escorpion_walk_*.png
      const dir = path.posix.dirname(ruta), pat = new RegExp('^' + path.posix.basename(ruta).replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$', 'i');
      try { for (const f of fs.readdirSync(A(dir))) if (pat.test(f)) guardarDesc(dir + '/' + f, d); } catch (e) { /* carpeta ausente */ }
    } else guardarDesc(ruta, d);
  }
}
(function buscarMd(dir) {
  for (const e of fs.readdirSync(A(dir), { withFileTypes: true })) {
    const rel = dir + '/' + e.name;
    if (e.isDirectory()) buscarMd(rel);
    else if (/\.md$/i.test(e.name)) leerTablas(rel);
  }
})('assets');

// ---------- vocabulario: inglés del nombre → español para buscar ----------
const ES = {
  platform: 'plataforma', platforms: 'plataformas', grass: 'pasto', stone: 'piedra', ice: 'hielo', lava: 'lava', wood: 'madera',
  crystal: 'cristal', crystals: 'cristales', desert: 'desierto', island: 'isla', islands: 'islas', cloud: 'nube', clouds: 'nubes',
  sky: 'cielo', sun: 'sol', moon: 'luna', storm: 'tormenta', wind: 'viento', vortex: 'vortice', tree: 'arbol', trees: 'arboles',
  rock: 'roca', rocks: 'rocas', water: 'agua', bridge: 'puente', bridges: 'puentes', light: 'luz', lights: 'luces', lantern: 'farol',
  props: 'decorado', decor: 'decorado', nature: 'naturaleza', structures: 'estructuras', objects: 'objetos', background: 'fondo',
  backgrounds: 'fondos', scenery: 'paisaje', mountains: 'montanas', mountain: 'montana', themes: 'temas', fire: 'fuego', magic: 'magia',
  explosion: 'explosion', ring: 'anillo', crack: 'grieta', crater: 'crater', smoke: 'humo', beam: 'haz', effects: 'efectos', fx: 'efectos',
  run: 'correr', walk: 'caminar', idle: 'reposo', attack: 'ataque', hit: 'golpe', hurt: 'herido', fall: 'caida', jump: 'salto',
  sprint: 'sprint', crouch: 'agachado', death: 'muerte', frames: 'cuadros', frame: 'cuadro', portrait: 'retrato', villain: 'villano',
  characters: 'personajes', icon: 'icono', icons: 'iconos', coin: 'moneda', gem: 'gema', star: 'estrella', heart: 'corazon',
  boss: 'jefe', enemy: 'enemigo', enemies: 'enemigos', hero: 'heroe', select: 'seleccion', intro: 'introduccion', layers: 'capas',
  logo: 'logo', fonts: 'fuentes', door: 'puerta', gate: 'compuerta', chest: 'cofre', key: 'llave', sword: 'espada', blade: 'espada',
  pagoda: 'pagoda', temple: 'templo', flower: 'flor', flowers: 'flores', leaf: 'hoja', leaves: 'hojas', bush: 'arbusto', vine: 'liana',
  torii: 'torii', bamboo: 'bambu', waterfall: 'cascada', sakura: 'sakura', warm: 'calido', night: 'noche', jungle: 'selva', fog: 'niebla',
};
const STOP = new Set(['assets', 'png', 'webp', 'jpg', 'gif', 'svg', 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'de', 'la', 'el', 'y', 'obj', 'img']);
function tokens(s) {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9ñ]+/)
    .filter(t => t && !STOP.has(t) && !/^\d+$/.test(t) && !/^[a-z]?\d{2,}$/.test(t) && !/^[0-9a-f]{8,}$/.test(t));
}

// ---------- clasificación por carpeta ----------
function nivelDe(r) {
  const m = /assets\/nivel(\d+)/.exec(r); if (m) return 'nivel' + m[1];
  if (/environment\/levels\/nivel(\d+)/.test(r)) return 'nivel' + /levels\/nivel(\d+)/.exec(r)[1];
  return 'comun';
}
// cada carpeta → categoría; se mira de la carpeta más profunda a la más general (nivel3/arte/obstaculos → obstáculos)
const SEG = {
  personajes: 'characters heroe heroes heroe_armadura heroes_extra companero sakura antarez kage sakura_assets antarez_sprites_procesados zorro guardianes',
  jefes: 'jefe jefes villain boss',
  enemigos: 'enemigos enemigos_anim enemigos_extra enemy enemies',
  poderes: 'poderes habilidades powers potenciadores lanzadores proyectiles kusari canon shurikens shurikens_aura kunai',
  efectos: 'effects efectos fx transiciones efectos-heroe efectos_desaparicion feedback alternativa destruccion impactos estelas anillos humo petalos',
  interfaz: 'ui hud botones marcos interfaz iconos icons select menu barra-vida retratos progreso pantalla mira tutorial',
  'portada-intro': 'intro intro-2026 intro-premium logo-ninja-x portada layers',
  'plataformas-terreno': 'platforms terreno terreno_extra muros plataformas tablas bloques islas',
  cielo: 'sky clouds nubes cielo sun_moon clouds_warm storm wind vortex',
  'fondos-escenario': 'backgrounds ambientes fondos escenario diorama cueva cueva_extra mundos scenery themes levels lava lights',
  'objetos-items': 'items items-comunes items_jefe objetos objetos_extra interactivos burbujas elementales especiales monedas gemas gemas2 pergaminos',
  'obstaculos-mecanismos': 'obstaculos mecanismos puzzles retos compuertas trampas capas',
  vehiculos: 'vehiculos',
  decorado: 'props decorado decorado_extra decor animados extras camino nature structures water bridges crystals objects',
  embebidas: 'embebidas',
};
const SEG_MAPA = {};
for (const c in SEG) for (const s of SEG[c].split(' ')) SEG_MAPA[s] = c;
function categoriaDe(r) {
  const partes = path.posix.dirname(r).split('/');
  for (let i = partes.length - 1; i >= 0; i--) if (SEG_MAPA[partes[i]]) return SEG_MAPA[partes[i]];
  return 'otros';
}

// ---------- uso real: qué archivos de código nombran cada imagen ----------
const { activos } = referencias();
const usadas = new Set([...activos].filter(f => IMG.test(f)).map(sinExt));
const codigo = [];
(function leerCodigo(dir) {
  for (const e of fs.readdirSync(A(dir), { withFileTypes: true })) {
    if (['node_modules', '.git', 'docs', 'tests', 'tools', 'types', 'servidor', 'assets', 'vendor'].includes(e.name)) continue;
    const rel = dir ? dir + '/' + e.name : e.name;
    if (e.isDirectory()) leerCodigo(rel);
    else if (/\.(html|js|css)$/.test(e.name) && !['sw.js', 'webp-mapa.js'].includes(e.name)) codigo.push([rel, fs.readFileSync(A(rel), 'utf8')]);
  }
})('');
// manifiestos dentro de assets (manifest.js, catalog.js) también "usan" imágenes: se cuentan con su nombre
(function leerManif(dir) {
  for (const e of fs.readdirSync(A(dir), { withFileTypes: true })) {
    const rel = dir + '/' + e.name;
    if (e.isDirectory()) { if (!FUENTE.test(rel)) leerManif(rel); }
    else if (/\.js$/.test(e.name)) codigo.push([rel, fs.readFileSync(A(rel), 'utf8')]);
  }
})('assets');
function usadaPor(carpeta, nombres) {
  const out = new Set();
  for (const [rel, txt] of codigo) {
    if (nombres.some(n => txt.includes(n))) out.add(rel);
  }
  if (!out.size) for (const [rel, txt] of codigo) if (txt.includes(carpeta)) out.add(rel);   // nombre armado con código: basta la carpeta
  return [...out].sort().slice(0, 12);
}

// ---------- armar entradas ----------
const todas = listar('assets');
const porBase = new Map();                // ruta sin extensión → {exts:Set}
for (const r of todas) {
  const k = sinExt(r);
  if (!porBase.has(k)) porBase.set(k, new Set());
  porBase.get(k).add(path.extname(r).slice(1).toLowerCase());
}
function rutaPrincipal(k, exts) {
  for (const e of ['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp']) if (exts.has(e)) return k + '.' + e;
}

// series de animación: misma carpeta + mismo prefijo + número final  (oni_caminar_1 … oni_caminar_8)
const series = new Map();
for (const [k, exts] of porBase) {
  const m = /^(.*\/)([^/]*?)(\d+)$/.exec(k);
  if (!m || !m[2] || /[0-9a-f]{8,}$/i.test(path.posix.basename(k))) continue;
  const sk = m[1] + m[2] + '#';
  if (!series.has(sk)) series.set(sk, []);
  series.get(sk).push({ k, n: +m[3], exts, digitos: m[3].length });
}
const enSerie = new Set();
for (const [sk, arr] of series) {
  if (arr.length < 3) { series.delete(sk); continue; }
  arr.sort((a, b) => a.n - b.n);
  for (const x of arr) enSerie.add(x.k);
}

function humano(k) {
  return path.posix.basename(k).replace(/[_-]+/g, ' ').replace(/\s*#$/, '').replace(/\s+\d+$/, '').trim()
    .replace(/^\w/, c => c.toUpperCase());
}
function etiquetasDe(k, extra) {
  const set = new Set();
  for (const t of tokens(k.replace(/^assets\//, ''))) { set.add(t); if (ES[t]) set.add(ES[t]); }
  for (const t of extra || []) for (const u of tokens(t)) set.add(u);
  return [...set].slice(0, 24);
}
function idDe(k) { return k.replace(/^assets\//, '').replace(/[#]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/-+$/, '').toLowerCase(); }

function entrada(k, exts, extraSerie) {
  const ruta = rutaPrincipal(extraSerie ? extraSerie.primero.k : k, extraSerie ? extraSerie.primero.exts : exts);
  const abs = A(ruta);
  const webpK = extraSerie ? extraSerie.primero.k : k;
  const tieneWebp = (extraSerie ? extraSerie.primero.exts : exts).has('webp');
  const med = medidas(abs) || [0, 0];
  let kb = 0;
  const miembros = extraSerie ? extraSerie.arr : [{ k, exts }];
  for (const x of miembros) {
    const e = x.exts.has('webp') ? 'webp' : [...x.exts][0];
    try { kb += fs.statSync(A(x.k + '.' + e)).size; } catch (err) { /* */ }
  }
  const sub = path.posix.dirname(k).replace(/^assets\//, '');
  const d = desc.get(extraSerie ? extraSerie.primero.k : k) || {};
  const fuente = FUENTE.test(k);
  const usada = miembros.some(x => usadas.has(x.k));
  const nombresBuscar = extraSerie ? [path.posix.basename(extraSerie.primero.k)] : [path.posix.basename(k)];
  const e = {
    id: idDe(k),
    ruta,
    webp: tieneWebp && !ruta.endsWith('.webp') ? webpK + '.webp' : undefined,
    nivel: nivelDe(k),
    categoria: categoriaDe(k.replace(/^assets\//, '')),
    sub,
    tipo: extraSerie ? 'serie' : (/hoja|sheet|_hojas/i.test(k) ? 'hoja' : 'imagen'),
    cuadros: extraSerie ? extraSerie.arr.length : undefined,
    patron: extraSerie ? extraSerie.patron : undefined,
    w: med[0], h: med[1],
    kb: Math.round(kb / 1024),
    usada,
    usada_por: usada && !fuente ? usadaPor(path.posix.dirname(k) + '/', nombresBuscar) : undefined,
    nombre: d.nombre || humano(k),
    descripcion: d.descripcion || undefined,
    uso: d.uso || undefined,
    clave_codigo: d.clave || undefined,
    etiquetas: etiquetasDe(k, [...(d.etiquetas || []), d.grupo || '', d.nombre || '']),
  };
  if (!e.descripcion) {
    const cat = e.categoria.replace('-', ' / ');
    e.descripcion = (extraSerie ? `Animación de ${e.cuadros} cuadros: ` : '') + `${humano(k).toLowerCase()} (${cat}, ${e.nivel === 'comun' ? 'arte común' : e.nivel.replace('nivel', 'nivel ')}). Descripción automática a partir del nombre.`;
    e.auto = true;
  }
  for (const c in e) if (e[c] === undefined) delete e[c];
  return e;
}

const banco = [], fuentes = [];
for (const [k, exts] of porBase) {
  if (enSerie.has(k)) continue;
  (FUENTE.test(k) ? fuentes : banco).push(entrada(k, exts));
}
for (const [sk, arr] of series) {
  const prim = arr[0];
  const ext = rutaPrincipal(prim.k, prim.exts).split('.').pop();
  const num = arr.every(x => x.digitos === prim.digitos) && prim.digitos > 1 ? `{n:${prim.digitos}}` : '{n}';
  const patron = sk.replace('#', num) + '.' + ext;
  const e = entrada(sk, prim.exts, { primero: prim, arr, patron });
  e.desde = arr[0].n; e.hasta = arr[arr.length - 1].n;
  if (arr.length !== e.hasta - e.desde + 1) e.numeros = arr.map(x => x.n);
  (FUENTE.test(sk) ? fuentes : banco).push(e);
}
banco.sort((a, b) => a.ruta.localeCompare(b.ruta));
fuentes.sort((a, b) => a.ruta.localeCompare(b.ruta));

const resumen = {};
for (const e of banco) {
  const n = resumen[e.nivel] || (resumen[e.nivel] = {});
  n[e.categoria] = (n[e.categoria] || 0) + 1;
}
const cab = {
  _leeme: 'GENERADO por tools/generar_banco_arte.js (npm run banco). No editar a mano: para mejorar una descripción, edítala en assets/catalogo.json o en el LEEME.md de su carpeta y vuelve a generar. Consulta desde el juego con engine/core/banco-arte.js (window.BancoArte).',
  generado: new Date().toISOString().slice(0, 10),
  total: banco.length,
  imagenes: banco.reduce((s, e) => s + (e.cuadros || 1), 0),
  sin_usar: banco.filter(e => !e.usada).length,
  categorias: [...new Set(banco.map(e => e.categoria))].sort(),
  niveles: Object.keys(resumen).sort(),
  resumen,
};
fs.writeFileSync(A('assets/banco-arte.json'), JSON.stringify({ ...cab, items: banco }));
fs.writeFileSync(A('assets/banco-arte-fuentes.json'), JSON.stringify({ _leeme: 'Hojas originales y previas: NO se cargan en el juego; sirven para volver a recortar.', total: fuentes.length, items: fuentes }));

// ---------- resumen legible ----------
let md = `# 🗂️ Banco de arte — índice automático\n\n> GENERADO por \`tools/generar_banco_arte.js\` (\`npm run banco\`). Buscador visual: abre **\`assets/banco.html\`** en el navegador.\n> Desde el código de un nivel: \`engine/core/banco-arte.js\` → \`BancoArte.buscar('fuego enemigo')\`. Guía: \`docs/BANCO_DE_ARTE.md\`.\n\n`;
md += `**${cab.total} entradas** (${cab.imagenes} imágenes, las animaciones cuentan como una serie) · **${cab.sin_usar}** todavía sin usar en ningún nivel, listas para reutilizar · ${fuentes.length} hojas originales aparte.\n\n`;
const cats = cab.categorias;
md += `| Nivel | ${cats.join(' | ')} |\n|---|${cats.map(() => '---:').join('|')}|\n`;
for (const n of cab.niveles) md += `| ${n} | ${cats.map(c => resumen[n][c] || '').join(' | ')} |\n`;
md += `\n## Categorías\n\n| Categoría | Qué agrupa |\n|---|---|\n` + [
  ['personajes', 'héroes (Sakura, Antarez, Kage), compañeros, armaduras'], ['jefes', 'jefes y villano'], ['enemigos', 'enemigos comunes'],
  ['poderes', 'íconos y arte de poderes y habilidades'], ['efectos', 'explosiones, destellos, transiciones, efectos del héroe'],
  ['interfaz', 'HUD, marcos, botones, íconos, selector'], ['portada-intro', 'intro, logo, portada'],
  ['plataformas-terreno', 'plataformas, suelos, muros, islas'], ['cielo', 'nubes, sol, luna, tormenta'],
  ['fondos-escenario', 'fondos, paisajes, cuevas, dioramas'], ['objetos-items', 'monedas, gemas, cofres, burbujas, objetos interactivos'],
  ['obstaculos-mecanismos', 'obstáculos, puzzles, compuertas, retos'], ['vehiculos', 'tablas de surf, vehículos'],
  ['decorado', 'árboles, faroles, puentes, decorados animados'], ['embebidas', 'imágenes sueltas extraídas de páginas'], ['otros', 'sin clasificar'],
].map(([c, q]) => `| \`${c}\` | ${q} |`).join('\n') + '\n';
fs.writeFileSync(A('assets/BANCO.md'), md);

console.log(`Banco de arte: ${cab.total} entradas (${cab.imagenes} imágenes), ${cab.sin_usar} sin usar, ${banco.filter(e => e.auto).length} con descripción automática · fuentes: ${fuentes.length}`);
console.log('assets/banco-arte.json', Math.round(fs.statSync(A('assets/banco-arte.json')).size / 1024) + ' KB');
