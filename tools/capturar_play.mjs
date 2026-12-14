#!/usr/bin/env node
/* Toma las capturas de la ficha de Google Play (1920×1080) con un navegador sin pantalla.
 *
 * Instalación (una sola vez, fuera del repo):
 *     npm i --no-save puppeteer-core @sparticuz/chromium
 * Uso, desde la raíz del repo:
 *     node tools/capturar_play.mjs            # todas las escenas
 *     node tools/capturar_play.mjs 03         # solo la escena que empiece por «03»
 * Salida: docs/playstore/capturas/NN-nombre.jpg
 * Cada escena abre una página del juego, pulsa los botones indicados y espera unos segundos.
 * Se usa un navegador nuevo por escena porque los niveles pesados pueden tumbarlo. */
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SALIDA = path.join(RAIZ, 'docs', 'playstore', 'capturas');
const MIME = { '.html': 'text/html;charset=utf-8', '.js': 'text/javascript;charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

// pagina · botones que se pulsan en orden (texto, expresión regular) · segundos de espera · teclas «tecla:ms»
const ESCENAS = [
  { id: '01-elige-tu-mundo', pagina: 'mundos.html', botones: [], espera: 4500 },
  { id: '02-bosque-de-bambu', pagina: 'nivel1.html', botones: ['^\\s*▶?\\s*JUGAR\\s*$'], espera: 6000, teclas: 'ArrowRight:1800,Space:200' },
  { id: '03-alfombra-multiplicaciones', pagina: 'nivel2.html', botones: ['sin tutorial'], espera: 6000, teclas: 'ArrowRight:1200' },
  { id: '04-festival-de-gemas', pagina: 'nivel7.html', botones: ['Primer Brote', 'A jugar'], espera: 5000 },
  { id: '05-burbujas-ninja', pagina: 'nivel8.html', botones: ['Primer Disparo', 'A lanzar'], espera: 5000 },
  { id: '06-lluvia-de-shurikens', pagina: 'nivel9.html', botones: ['Primer Lanzamiento', 'A lanzar'], espera: 5000 },
  { id: '07-islas-en-el-cielo', pagina: 'nivel6.html', botones: ['^\\s*▶?\\s*JUGAR\\s*$'], espera: 5000, teclas: 'ArrowRight:1500,Space:200' },
];

function servidor(puerto = 8321) {
  return new Promise(ok => {
    const s = http.createServer((q, r) => {
      let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
      const f = path.join(RAIZ, p);
      if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end('no'); }
      r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
    }).listen(puerto, () => ok(s));
  });
}

const esperar = ms => new Promise(r => setTimeout(r, ms));
const filtro = process.argv[2];

const { default: chromium } = await import('@sparticuz/chromium');
const { default: puppeteer } = await import('puppeteer-core');
const srv = await servidor();
fs.mkdirSync(SALIDA, { recursive: true });

for (const e of ESCENAS.filter(x => !filtro || x.id.startsWith(filtro))) {
  const navegador = await puppeteer.launch({
    args: [...chromium.args.filter(a => !/single-process|no-zygote/.test(a)), '--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    executablePath: await chromium.executablePath(), headless: 'shell',
  });
  try {
    const p = await navegador.newPage();
    await p.setViewport({ width: 1920, height: 1080 });
    await p.goto('http://localhost:8321/' + e.pagina, { waitUntil: 'load', timeout: 60000 });
    await esperar(4500);
    for (const [i, b] of e.botones.entries()) {
      if (i) await esperar(1800);
      const texto = await p.evaluate(patron => {
        const c = [...document.querySelectorAll('button, [role=button], a, div')]
          .filter(el => { const r = el.getBoundingClientRect(); return r.width > 30 && r.height > 15 && new RegExp(patron, 'i').test((el.textContent || '').trim()) && el.children.length < 6; })
          .sort((x, y) => x.textContent.length - y.textContent.length);
        if (c[0]) { c[0].click(); return c[0].textContent.trim().slice(0, 24); } return null;
      }, b);
      if (!texto) console.log('  aviso: no se encontró el botón', b);
    }
    await esperar(e.espera);
    for (const t of (e.teclas || '').split(',').filter(Boolean)) { const [k, ms] = t.split(':'); await p.keyboard.down(k); await esperar(+ms || 300); await p.keyboard.up(k); }
    await esperar(1200);
    const destino = path.join(SALIDA, e.id + '.jpg');
    await p.screenshot({ path: destino, type: 'jpeg', quality: 90 });
    console.log('listo', path.relative(RAIZ, destino));
  } catch (err) {
    console.log('falló', e.id, String(err.message).slice(0, 80));
  } finally { await navegador.close(); }
}
srv.close();
