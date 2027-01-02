/* sw.js — Ninja Multiplicación · caché local para abrir rápido y poder jugar sin internet.

   POR QUÉ: al abrir el juego se descargan ~840 archivos (≈ 53 MB). Con datos móviles eso es lento y caro, y sin internet no abre.
   Con este archivo los dibujos se guardan en el teléfono: la 2.ª vez abre casi al instante, gasta ~0 datos y funciona sin conexión.

   REGLAS (pensadas para que NUNCA quede una versión vieja atascada):
   · Código y páginas (html, js, css, json…): SIEMPRE se pide al servidor primero ("red primero"). Solo si no hay internet
     (o tarda más de 6 s) se usa la copia guardada. Así cada actualización del juego llega sola.
   · Imágenes y recursos de /assets/: se sirven desde el teléfono al instante ("caché primero") y, si la copia tiene más
     de 24 h, se renueva en segundo plano. Un dibujo cambiado llega como mucho al día siguiente (o antes si cambia su nombre).
   · version.json NUNCA se guarda: el aviso de "hay una versión nueva" necesita hablar con el servidor real.
   · Si algo sale mal: abrir el juego con  ?sw=0  lo desactiva y borra lo guardado en ese teléfono (?sw=1 lo vuelve a activar). */

const SHELL = 'ninja-shell-v1';
const ASSETS = 'ninja-assets-v1';
const TTL_ASSET = 24 * 60 * 60 * 1000;     // 24 h
const MAX_ARCHIVO = 8 * 1024 * 1024;       // no se guardan archivos de más de 8 MB
const MAX_ENTRADAS_CODIGO = 400;           // tope de entradas del caché de código (los scripts con ?v= viejos se van borrando)
const ESPERA_RED = 6000;                   // ms antes de usar la copia guardada si la red no responde

/* Lo mínimo para que el juego ABRA sin internet desde la primera instalación (requisito de PWA / Play Store):
   la página principal, la pantalla de "sin conexión", el manifest, los íconos y el código (≈ 5 MB, lista en precache.json).
   Los dibujos pesados (decenas de MB) se guardan al jugar o con la precarga opcional (?offline=1). Si algo falla aquí, se ignora:
   la instalación NUNCA se bloquea por esto. */
const NUCLEO = ['./', 'index.html', 'offline.html', 'manifest.json'];
const ICONOS = ['assets/icons/icon-192.png', 'assets/icons/icon-512.png', 'assets/icons/icon-maskable-192.png', 'assets/icons/icon-maskable-512.png'];
async function instalarNucleo() {
  try {
    const base = self.registration.scope;
    const cCodigo = await caches.open(SHELL), cActivos = await caches.open(ASSETS);
    const poner = async (r, cache, esActivo) => {
      try {
        const url = new URL(r, base).href;
        const net = await fetch(url, { cache: 'no-cache', credentials: 'same-origin' });
        if (!net || !net.ok || net.type !== 'basic') return;
        if (esActivo) await guardar(cActivos, new Request(url), net);
        else await cache.put(new Request(url), net);
      } catch (err) { /* sin red o sin espacio: se ignora */ }
    };
    await Promise.all(NUCLEO.map(r => poner(r, cCodigo, false)));
    await Promise.all(ICONOS.map(r => poner(r, cActivos, true)));
    try {
      const lista = await (await fetch(new URL('precache.json', base).href, { cache: 'no-cache' })).json();
      const codigoLista = (lista.codigo || []).filter(r => !NUCLEO.includes(r));
      let i = 0;
      await Promise.all(Array.from({ length: 6 }, async () => { while (i < codigoLista.length) await poner(codigoLista[i++], cCodigo, false); }));
    } catch (err) { /* sin precache.json: solo el núcleo */ }
  } catch (err) { /* nunca bloquea la instalación */ }
}
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(instalarNucleo()); });

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) {             // borra cachés de versiones anteriores de este sistema
      if (k.startsWith('ninja-') && k !== SHELL && k !== ASSETS) await caches.delete(k);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('message', e => {
  if (e.data === 'limpiar') e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('ninja-')) await caches.delete(k); })());
  else if (e.data && e.data.tipo === 'precargar') e.waitUntil(precargar(e.data.mundo));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;                 // fuentes de Google, etc.: que las maneje el navegador
  if (req.headers.has('range')) return;                            // audio/vídeo por trozos
  if (/\/version\.json$/.test(url.pathname)) return;               // siempre del servidor real
  if (/\/sw\.js$/.test(url.pathname)) return;
  if (/\/assets\//.test(url.pathname)) e.respondWith(activos(e));
  else e.respondWith(codigo(e));
});

/* ---- código y páginas: red primero, copia guardada si no hay internet ---- */
function conTiempo(p, ms) {
  return new Promise((ok, mal) => {
    const t = setTimeout(() => mal(new Error('tiempo')), ms);
    p.then(r => { clearTimeout(t); ok(r); }, er => { clearTimeout(t); mal(er); });
  });
}
/* Las páginas (navegación) se guardan UNA vez por ruta, sin importar los parámetros (?r=…, ?debug=1, ?perfil=…):
   el contenido es el mismo y el juego lee los parámetros con JavaScript. Evita llenar el teléfono de copias del mismo index.html. */
function claveDe(req) {
  if (req.mode === 'navigate') { const u = new URL(req.url); return new Request(u.origin + u.pathname); }
  return req;
}
async function recortar(cache) {                         // tope: si hay demasiadas entradas se borran las más antiguas
  try {
    const ks = await cache.keys();
    if (ks.length > MAX_ENTRADAS_CODIGO) for (const k of ks.slice(0, ks.length - MAX_ENTRADAS_CODIGO + 60)) await cache.delete(k);
  } catch (err) {}
}
async function codigo(e) {
  const req = e.request;
  const cache = await caches.open(SHELL);
  const clave = claveDe(req);
  /* Archivos con ?v= : la versión va en la dirección, así que la copia guardada sirve al instante y se renueva por detrás. */
  if (req.mode !== 'navigate' && /[?&]v=/.test(req.url)) {
    const copia = await cache.match(req);
    if (copia) {
      e.waitUntil(fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(n => (n && n.ok && n.type === 'basic') ? cache.put(clave, n) : null).catch(() => {}));
      return copia;
    }
  }
  try {
    // cache:'no-cache' → siempre pregunta al servidor (si no cambió, responde 304 y no gasta datos)
    const net = await conTiempo(fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }), ESPERA_RED);
    if (net && net.ok && net.type === 'basic') e.waitUntil(cache.put(clave, net.clone()).then(() => recortar(cache)).catch(() => {}));
    return net;
  } catch (err) {
    const hit = (await cache.match(clave)) || (await cache.match(req)) || (await cache.match(req, { ignoreSearch: true }));
    if (hit) return hit;
    if (req.mode === 'navigate') {
      const idx = (await cache.match('index.html', { ignoreSearch: true })) || (await cache.match('./', { ignoreSearch: true }));
      if (idx) return idx;
      const off = await cache.match('offline.html', { ignoreSearch: true });
      if (off) return off;
    }
    return Response.error();
  }
}

/* ---- imágenes y recursos: caché primero, se renueva en segundo plano pasadas 24 h ---- */
async function guardar(cache, req, net) {
  try {
    if (!net || net.status !== 200 || net.type !== 'basic') return;
    const len = +net.headers.get('content-length') || 0;
    if (len > MAX_ARCHIVO) return;
    const h = new Headers(net.headers);
    h.set('x-nj-t', String(Date.now()));
    const body = await net.clone().blob();
    if (body.size > MAX_ARCHIVO) return;
    await cache.put(req, new Response(body, { status: 200, statusText: 'OK', headers: h }));
  } catch (err) { /* sin espacio u otro problema: se ignora */ }
}
async function activos(e) {
  const req = e.request;
  const cache = await caches.open(ASSETS);
  const hit = await cache.match(req);
  if (hit) {
    const t = +hit.headers.get('x-nj-t') || 0;
    if (Date.now() - t > TTL_ASSET) {
      e.waitUntil((async () => { try { const net = await fetch(req.url, { cache: 'no-cache' }); await guardar(cache, req, net); } catch (err) {} })());
    }
    return hit;
  }
  try {
    const net = await fetch(req);
    e.waitUntil(guardar(cache, req, net));
    return net;
  } catch (err) {
    return Response.error();
  }
}

/* ---- precarga opcional: baja lo de precache.json para jugar sin internet ----
   Solo si el jugador lo pide (?offline=1, ver engine/core/sw-registro.js) y POR PAQUETES, para no bajar decenas de MB de golpe (en iPhone Safari
   el espacio es limitado y borra lo guardado si el sitio no se usa):
     · mundo = 'base'    → selector + lo compartido (se pide al abrir el juego)
     · mundo = 'nivelN'  → solo lo de ese mundo (lo pide la propia página del nivel al entrar, ver engine/core/offline-mundos.js)
     · sin mundo         → TODO (?offline=todo): código + recursos + «resto»
   · lo que ya está guardado NO se vuelve a descargar (solo baja lo que falta);
   · se detiene si no hay espacio suficiente en el teléfono;
   · avisa el avance a la página con postMessage({tipo:'precarga', mundo, hechos, total, estado}).
   Las peticiones se hacen en fila: si llega otra mientras se baja un paquete, espera su turno. */
let precargando = false;
const pendientes = [];
async function avisar(datos) {
  for (const c of await self.clients.matchAll({ includeUncontrolled: true })) c.postMessage(Object.assign({ tipo: 'precarga' }, datos));
}
async function precargar(mundo) {
  if (precargando) { if (!pendientes.includes(mundo || '')) pendientes.push(mundo || ''); return; }
  precargando = true;
  try {
    const lista = await (await fetch('precache.json', { cache: 'no-cache' })).json();
    const base = self.registration.scope;
    const abs = r => new URL(r, base).href;
    let codigo = lista.codigo, activos = lista.activos, mb = lista.mb || 0;
    if (mundo) {
      const pk = lista.mundos && lista.mundos[mundo];
      if (!pk) { await avisar({ estado: 'error', mundo }); return; }
      codigo = pk.codigo; activos = pk.activos; mb = pk.mb || 0;
    }
    try {
      const est = await navigator.storage.estimate();
      if (est && est.quota && (est.quota - est.usage) < mb * 1048576 * 1.3) { await avisar({ estado: 'sin-espacio', mb, mundo }); return; }
    } catch (err) { /* sin estimación: se intenta igual */ }
    const cCodigo = await caches.open(SHELL), cActivos = await caches.open(ASSETS);
    const trabajo = codigo.map(r => ({ r, codigo: true })).concat(activos.map(r => ({ r, codigo: false })));
    const total = trabajo.length;
    let hechos = 0, fallos = 0, i = 0;
    async function uno(t) {
      const url = abs(t.r), req = new Request(url);
      try {
        if (t.codigo) {
          if (mundo && (await cCodigo.match(req))) { /* paquete por mundo: el código ya guardado se renueva solo al jugar con internet */ }
          else {
            const net = await fetch(url, { cache: 'no-cache', credentials: 'same-origin' });
            if (net && net.ok && net.type === 'basic') await cCodigo.put(req, net);
          }
        } else if (!(await cActivos.match(req))) {
          await guardar(cActivos, req, await fetch(url));
        }
      } catch (err) { fallos++; }
      hechos++;
      if (hechos % 25 === 0 || hechos === total) await avisar({ estado: 'bajando', hechos, total, mundo });
    }
    await avisar({ estado: 'bajando', hechos: 0, total, mundo });
    await Promise.all(Array.from({ length: 6 }, async () => { while (i < total) await uno(trabajo[i++]); }));
    await avisar({ estado: fallos > total * 0.02 ? 'incompleto' : 'listo', hechos, total, fallos, v: lista.v, mundo });
  } catch (err) {
    await avisar({ estado: 'error', mundo });
  } finally {
    precargando = false;
    if (pendientes.length) { const sig = pendientes.shift(); precargar(sig || undefined); }
  }
}
