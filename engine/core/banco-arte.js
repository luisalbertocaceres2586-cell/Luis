/* engine/core/banco-arte.js — BUSCAR y PRECARGAR cualquier imagen del juego desde cualquier nivel.   window.BancoArte
   El índice lo genera tools/generar_banco_arte.js (npm run banco) en banco-arte.json, dentro de la carpeta de arte: ruta, nivel, categoría,
   medidas, peso, cuadros de animación, si ya la usa algún nivel, descripción y etiquetas de CADA imagen.

   Uso en un nivel nuevo:
     <script src="engine/core/webp.js"></script>          (ya está en todas las páginas: baja el .webp liviano solo)
     <script src="engine/core/banco-arte.js"></script>
     await BancoArte.cargar();
     const farol = BancoArte.buscar('farol rojo')[0];               // la mejor coincidencia
     const enemigos = BancoArte.buscar('', { categoria: 'enemigos', nivel: 'nivel1' });
     const oni = BancoArte.obtener('nivel1-jefe-oni-caminar');      // por id (míralo en assets/banco.html)
     BancoArte.urls(oni)            → ['assets/nivel1/jefe/oni_caminar_1.png', … _8.png]   (series: todos los cuadros)
     const imgs = await BancoArte.precargar([farol, oni], { alProgreso: p => barra.style.width = p * 100 + '%' });
     imgs.get(BancoArte.urls(farol)[0])  → <img> YA decodificada (dibujarla no traba el juego)

   Por qué ayuda a los FPS: precargar() decodifica cada imagen ANTES de empezar (img.decode()), con pocas descargas a la vez,
   y la guarda en memoria: al dibujarla en pleno juego no hay tirones. Las rutas se piden como .png y webp.js baja el .webp
   (60-70 % más liviano) cuando existe; si un navegador viejo no lo lee, cae solo al .png.
   Nada de esto mueve ni cambia imágenes: es un índice. El cerebro (crear) no usa el DOM: se prueba con node (tests/banco-arte.test.js). */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else /** @type {any} */ (root).BancoArte = api.enNavegador(root);
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /** quita tildes y pasa a minúsculas */
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }

  /** @param {{items:any[], categorias?:string[]}} datos  contenido de banco-arte.json (carpeta de arte) */
  function crear(datos) {
    const items = (datos && datos.items) || [];
    const porId = new Map(items.map(e => [e.id, e]));
    const texto = new Map(items.map(e => [e, {
      et: (e.etiquetas || []).map(norm),
      nom: norm(e.nombre), des: norm(e.descripcion) + ' ' + norm(e.uso), ruta: norm(e.ruta),
    }]));

    /** filtros: nivel ('nivel1' | 'comun' | ['nivel1','comun']), categoria, tipo ('imagen'|'serie'|'hoja'), usada (true/false), max */
    function buscar(consulta, filtros) {
      const f = filtros || {};
      const palabras = norm(consulta).split(/[^a-z0-9ñ]+/).filter(Boolean);
      const niveles = f.nivel ? [].concat(f.nivel) : null;
      const out = [];
      for (const e of items) {
        if (niveles && niveles.indexOf(e.nivel) < 0) continue;
        if (f.categoria && e.categoria !== f.categoria) continue;
        if (f.tipo && e.tipo !== f.tipo) continue;
        if (typeof f.usada === 'boolean' && e.usada !== f.usada) continue;
        let puntos = 0, todas = true;
        const t = /** @type {any} */ (texto.get(e));
        for (const p of palabras) {
          let s = 0;
          if (t.et.indexOf(p) >= 0) s = 5;
          else if (t.et.some(/** @param {string} x */ x => x.startsWith(p))) s = 3;
          if (t.nom.indexOf(p) >= 0) s += 3;
          if (t.des.indexOf(p) >= 0) s += 1;
          if (!s && t.ruta.indexOf(p) >= 0) s = 1;
          if (!s) { todas = false; break; }
          puntos += s;
        }
        if (!todas) continue;
        if (e.descripcion && !e.auto) puntos += 0.5;   // las descritas a mano primero
        out.push([puntos, e]);
      }
      out.sort((a, b) => b[0] - a[0] || a[1].ruta.localeCompare(b[1].ruta));
      return out.slice(0, f.max || 200).map(x => x[1]);
    }

    /** rutas de todos los cuadros (series) o de la imagen */
    function urls(e) {
      if (typeof e === 'string') e = porId.get(e);
      if (!e) return [];
      if (e.tipo !== 'serie' || !e.patron) return [e.ruta];
      const nums = e.numeros || Array.from({ length: e.hasta - e.desde + 1 }, (_, i) => e.desde + i);
      return nums.map(/** @param {number} n */ n => e.patron.replace(/\{n(?::(\d+))?\}/, (/** @type {string} */ _m, /** @type {string} */ d) => d ? String(n).padStart(+d, '0') : String(n)));
    }

    return {
      items, buscar, urls,
      obtener: /** @param {string} id */ id => porId.get(id) || null,
      deNivel: /** @param {string} n */ n => items.filter(e => e.nivel === n),
      categorias: () => (datos && datos.categorias) || [],
    };
  }

  /** precarga con pocas descargas a la vez y decodificación previa. cargarUna(url) → Promise<img> */
  function precargarCon(cargarUna, lista, opciones) {
    const o = opciones || {};
    const tope = Math.max(1, o.concurrencia || 6);
    const res = new Map();
    let i = 0, hechas = 0;
    const total = lista.length;
    function siguiente() {
      if (i >= total) return Promise.resolve();
      const u = lista[i++];
      return cargarUna(u).then(img => { res.set(u, img); }, () => { res.set(u, null); })
        .then(() => { hechas++; if (o.alProgreso) try { o.alProgreso(hechas / total, u); } catch (e) { /* */ } return siguiente(); });
    }
    const hilos = []; for (let k = 0; k < Math.min(tope, total); k++) hilos.push(siguiente());
    return Promise.all(hilos).then(() => res);
  }

  function enNavegador(w) {
    let banco = null, pendiente = null;
    const cache = new Map();   // url → Promise<img>
    function cargarImg(u) {
      if (cache.has(u)) return cache.get(u);
      const p = new Promise((ok, mal) => {
        const img = new w.Image();
        img.decoding = 'async';
        img.onload = () => { const d = img.decode ? img.decode().catch(() => {}) : Promise.resolve(); d.then(() => ok(img)); };
        img.onerror = () => { cache.delete(u); mal(new Error('No cargó ' + u)); };
        img.src = u;   // webp.js cambia a .webp si existe
      });
      p.then(img => { /** @type {any} */ (p).__img = img; }, () => {});
      cache.set(u, p);
      return p;
    }
    const api = {
      /** lee el índice (una sola vez). base: carpeta del juego si la página está en una subcarpeta ('../') */
      cargar(base) {
        if (banco) return Promise.resolve(api);
        if (!pendiente) pendiente = w.fetch((base || '') + 'assets/' + 'banco-arte.json')   // partido a propósito: así el índice (≈0,8 MB) no entra al precache de todos los jugadores
          .then(/** @param {any} r */ r => { if (!r.ok) throw new Error('banco-arte.json: ' + r.status); return r.json(); })
          .then(/** @param {any} d */ d => { banco = crear(d); return api; })
          .catch(/** @param {any} e */ e => { pendiente = null; throw e; });
        return pendiente;
      },
      listo: () => !!banco,
      /** índice suelto a partir de datos ya leídos (lo usa assets/banco.html) */
      crear,
      buscar: /** @param {string} q @param {any} [f] */ (q, f) => (banco ? banco.buscar(q, f) : []),
      obtener: /** @param {string} id */ id => (banco ? banco.obtener(id) : null),
      deNivel: /** @param {string} n */ n => (banco ? banco.deNivel(n) : []),
      urls: /** @param {any} e */ e => (banco ? banco.urls(e) : (e && e.ruta ? [e.ruta] : [])),
      /** entradas, ids o rutas → Map(url → <img> decodificada, o null si falló) */
      precargar(lista, opciones) {
        const us = [];
        for (const x of [].concat(lista || [])) {
          if (typeof x === 'string' && /\.(png|webp|jpe?g|gif|svg)$/i.test(x)) us.push(x);
          else for (const u of api.urls(x)) us.push(u);
        }
        return precargarCon(cargarImg, [...new Set(us)], opciones);
      },
      /** imagen ya precargada (o null) — para dibujar en el bucle sin esperar */
      imagen(u) { const p = /** @type {any} */ (cache.get(u)); return (p && p.__img) || null; },
    };
    return api;
  }

  return { crear, precargarCon, enNavegador, norm };
});
