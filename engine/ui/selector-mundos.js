/* Selector de Mundos — motor. Requiere engine/ui/mundos-registro.js.
 *
 *   SelectorMundos.abrir({
 *     perfil,                 // perfil activo (de Perfiles) o null
 *     lanzar: { senda: fn },  // opcional: lanzador por id de mundo → fn(perfil, mundo). Si falta, se usa mundo.url(perfil)
 *     cerrable: false,        // muestra ✕ y permite Esc
 *     onCerrar: fn
 *   });
 *   SelectorMundos.cerrar();   SelectorMundos.estado(perfil);   SelectorMundos.siguiente(perfil);
 *
 * El estado de cada mundo (nuevo / en curso / completado / estrellas) se DERIVA del perfil: los niveles ya lo guardan. */
(/** @param {any} root @param {(...deps: any[]) => any} factory */ function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(root);
  else root.SelectorMundos = factory(root);
})(typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : this, function (root) {
  'use strict';
  /** Solo se usa en el navegador (en Node las funciones que lo necesitan no se llaman). */
  const doc = /** @type {Document} */ (typeof document !== 'undefined' ? document : null);
  const VISTO_KEY = 'ninja_mundos_visto_v1';
  const presentando = () => !!(root.SakuraPresentadora && root.SakuraPresentadora.abierta && root.SakuraPresentadora.abierta());
  const CSS_HREF = 'engine/ui/selector-mundos.css?v=14';

  const pad = (n, w) => String(n).padStart(w || 2, '0');
  const rango = (pre, a, b, suf, w) => { const r = []; for (let i = a; i <= b; i++) r.push(pre + pad(i, w) + suf); return r; };
  const SK = 'assets/characters/sakura_assets/sakura/frames/';
  const AN = 'assets/characters/antarez/';
  const HEROES = {
    sakura: { idle: rango(SK + 'idle/sakura_idle_', 1, 10, '.png'), run: rango(SK + 'run/sakura_run_', 1, 10, '.png'), idleFps: 6, runFps: 14,
      alfombra: [0, 1].map(i => 'assets/nivel2/vehiculos/alfombra_sakura_planeo_0' + i + '_v2.png') },
    kage: { idle: [AN + 'mov_01.png', AN + 'mov_02.png'], run: rango(AN + 'run_', 1, 24, '.png'), idleFps: 2.5, runFps: 26,
      alfombra: [0, 1].map(i => 'assets/nivel2/vehiculos/alfombra_antarez_planeo_0' + i + '_v2.png') }
  };

  let R = null;        // estado de la pantalla abierta

  // ---------- sonidos de interfaz (WebAudio sintetizado: sin archivos) ----------
  const MUTE_KEY = 'ninja_mundos_mute_v1';
  let AC = null;
  const silenciado = () => { try { return root.localStorage.getItem(MUTE_KEY) === '1'; } catch (e) { return false; } };
  function ctxAudio() {
    if (AC) return AC;
    const C = root.AudioContext || root.webkitAudioContext; if (!C) return null;
    try { AC = new C(); } catch (e) { AC = null; } return AC;
  }
  function tono(f, dur, tipo, vol, f2, retraso) {
    if (silenciado()) return; const a = ctxAudio(); if (!a) return;
    try {
      if (a.state === 'suspended') a.resume();
      const t0 = a.currentTime + (retraso || 0), o = a.createOscillator(), g = a.createGain();
      o.type = tipo || 'sine'; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || .05, t0 + .012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + dur + .02);
    } catch (e) {}
  }
  const SND = {
    mover() { tono(660, .05, 'triangle', .035, 880); },
    elegir() { tono(330, .5, 'sawtooth', .04, 990); tono(660, .18, 'triangle', .05, null, .35); tono(990, .3, 'sine', .05, null, .5); },
    sello() { tono(140, .3, 'sine', .16, 45); tono(1175, .5, 'triangle', .04, null, .06); },
    bloqueado() { tono(180, .14, 'square', .03, 120); },
    sesion() { tono(520, .18, 'triangle', .04, 300); }
  };

  // ---------- estado derivado del perfil ----------
  function registro() { return (root.MundosRegistro && root.MundosRegistro.lista) || []; }
  function estado(perfil) {
    const libre = /[?&]libre=1/.test((root.location && root.location.search) || '');
    const cand = !libre && root.MundosRegistro && root.MundosRegistro.candados ? root.MundosRegistro.candados(perfil) : {};
    return registro().filter(m => !m.visible || m.visible(perfil)).map(m => {
      const prog = m.progreso ? m.progreso(perfil) : { estado: 'nuevo', estrellas: 0 };
      const c = cand[m.id];
      // candado por progreso: se muestra como 🔒 y dice qué mundo falta terminar (distinto de "Próximamente")
      if (c && c.bloqueado) return { mundo: m, prog: Object.assign({}, prog, { estado: 'bloqueado', candado: true, requiere: c.requiere, requiereNombre: c.requiereNombre }) };
      return { mundo: m, prog };
    });
  }
  /** Primer mundo jugable sin completar (o null si ya están todos). Es una sugerencia: nada se bloquea. */
  function siguiente(perfil) {
    const e = estado(perfil).find(x => !x.mundo.bloqueado && !x.mundo.fueraDeProgreso && x.prog.estado !== 'completado');
    return e ? e.mundo.id : null;
  }
  function leerVisto() { try { return JSON.parse(root.localStorage.getItem(VISTO_KEY) || '{}') || {}; } catch (e) { return {}; } }
  function guardarVisto(pid, ids) {
    try { const v = leerVisto(); v[pid] = Object.assign(v[pid] || {}, ids); root.localStorage.setItem(VISTO_KEY, JSON.stringify(v)); } catch (e) {}
  }

  // ---------- racha diaria 🔥 (días seguidos practicando) ----------
  const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  function hoyAyer() { const h = new Date(), a = new Date(h.getFullYear(), h.getMonth(), h.getDate() - 1); return { hoy: ymd(h), ayer: ymd(a) }; }
  /** Estado de la racha para mostrarla: {dias, activa (ya jugó hoy), enPeligro (jugó ayer, falta hoy)} */
  function estadoRacha(perfil) {
    const r = (perfil && perfil.racha) || {}, f = hoyAyer(), dias = r.dias | 0;
    if (!dias || !r.ultimo) return { dias: 0, activa: false, enPeligro: false, mejor: r.mejor | 0 };
    if (r.ultimo === f.hoy) return { dias, activa: true, enPeligro: false, mejor: r.mejor | 0 };
    if (r.ultimo === f.ayer) return { dias, activa: false, enPeligro: true, mejor: r.mejor | 0 };
    return { dias: 0, activa: false, enPeligro: false, mejor: r.mejor | 0 };   // se rompió
  }
  /** Se llama al EMPEZAR a jugar un mundo: cuenta el día de práctica. */
  function registrarPractica(perfil) {
    if (!perfil || !root.Perfiles || !root.Perfiles.actualizar) return;
    const f = hoyAyer();
    try {
      root.Perfiles.actualizar(perfil.id, q => {
        const r = q.racha || {};
        if (r.ultimo === f.hoy) return;
        const dias = r.ultimo === f.ayer ? (r.dias | 0) + 1 : 1;
        q.racha = { ultimo: f.hoy, dias, mejor: Math.max(r.mejor | 0, dias) };
      });
    } catch (e) {}
  }

  // ---------- dominio por tabla (a partir de perfil.maestria: claves "TxB" → {a, e, caja}) ----------
  /** Resumen de las tablas 2..10: aciertos, errores, % de acierto y estado (sin_datos | practicar | casi | dominada). */
  function resumenTablas(perfil) {
    const m = (perfil && perfil.maestria) || {}, out = [];
    for (let t = 2; t <= 10; t++) {
      let a = 0, e = 0, vistos = 0;
      Object.keys(m).forEach(k => { const p = k.split('x'); if (+p[0] === t && m[k]) { a += m[k].a | 0; e += m[k].e | 0; vistos++; } });
      const n = a + e, acc = n ? a / n : 0;
      out.push({ t, a, e, n, vistos, acc, estado: n < 4 ? 'sin_datos' : acc >= .85 ? 'dominada' : acc >= .6 ? 'casi' : 'practicar' });
    }
    return out;
  }
  /** La tabla con más fallos que ya tiene datos suficientes (o null si no hay ninguna por reforzar). */
  function tablaDebil(perfil) {
    const r = resumenTablas(perfil).filter(x => x.estado === 'practicar' || x.estado === 'casi');
    r.sort((x, y) => x.acc - y.acc || y.e - x.e); return r[0] || null;
  }

  // ---------- utilidades DOM ----------
  function el(tag, cls, html) { const e = doc.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function img(src, cls) { const i = doc.createElement('img'); i.src = src; i.alt = ''; i.draggable = false; if (cls) i.className = cls; return i; }
  function asegurarCss() {
    if (doc.querySelector('link[data-mw-css]')) return;
    const l = doc.createElement('link'); l.rel = 'stylesheet'; l.href = CSS_HREF; l.setAttribute('data-mw-css', '1'); doc.head.appendChild(l);
  }
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const ANIM_KEY = 'ninja_mundos_anim_v1';
  const prefAnim = () => { try { return root.localStorage.getItem(ANIM_KEY); } catch (e) { return null; } };
  const osReducido = () => !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
  // Las tarjetas se animan SIEMPRE, aunque el sistema pida «menos movimiento» (en muchos equipos compartidos ese ajuste viene activado sin que nadie lo sepa).
  // Solo se apagan si la persona toca el botón 🎞 (queda guardado). El resto de la accesibilidad del juego no cambia.
  const reducido = () => prefAnim() === '0';
  const sinHover = () => root.matchMedia && root.matchMedia('(hover: none)').matches;

  // ---------- partículas ----------
  function particulas(tipo, seed) {
    const w = el('div', 'mw-part ' + tipo), r = rng(seed), n = tipo === 'farolillos' ? 9 : 16;
    for (let i = 0; i < n; i++) {
      const p = el('i');
      const x = r() * 100, y = 35 + r() * 55;
      p.style.left = x + '%'; p.style.top = y + '%';
      p.style.setProperty('--d', (4 + r() * 6).toFixed(1) + 's'); p.style.setProperty('--w', (-r() * 9).toFixed(1) + 's');
      let dx = (r() - .5) * 60, dy = -(40 + r() * 90);
      if (tipo === 'farolillos') { dy = -(90 + r() * 140); dx = (r() - .5) * 34; p.style.top = (55 + r() * 40) + '%'; const s = .6 + r() * .9; p.style.scale = s; }
      if (tipo === 'petalos') { dy = 90 + r() * 90; dx = -40 - r() * 50; p.style.top = (r() * 40) + '%'; }
      if (tipo === 'arena') { p.style.top = (45 + r() * 45) + '%'; }
      p.style.setProperty('--dx', dx.toFixed(0) + 'px'); p.style.setProperty('--dy', dy.toFixed(0) + 'px');
      w.appendChild(p);
    }
    return w;
  }

  // ---------- capa de decorados que se desplaza en bucle (2 baldosas idénticas) ----------
  function capaProps(lista, capa) {
    if (!lista.length) return null;
    const c = el('div', 'mw-capa mw-' + capa);
    for (let t = 0; t < 2; t++) {
      const tile = el('div');
      lista.forEach(p => {
        const im = img(p.img, 'mw-prop' + (p.alto ? ' alto' : ''));
        im.style.left = p.x + '%'; im.style.height = p.h + '%';
        if (p.y != null) { im.style.bottom = p.y + '%'; }
        tile.appendChild(im);
      });
      c.appendChild(tile);
    }
    c.dataset.loop = (capa === 'cerca' || capa === 'alta') ? '9000' : '17000';
    return c;
  }

  // ---------- una tarjeta ----------
  function crearTarjeta(it, i, ctx) {
    const m = it.mundo, p = it.prog, hero = HEROES[ctx.heroe] || HEROES.sakura;
    const card = el('article', 'mw-card');
    card.tabIndex = 0; card.setAttribute('role', 'option'); card.dataset.id = m.id; card.dataset.estado = p.estado;
    card.style.setProperty('--acc', m.acento); card.style.setProperty('--acc2', m.acento2); card.style.setProperty('--i', i);
    card.setAttribute('aria-label', m.nombre + (p.estado === 'completado' ? ' (terminado)' : p.estado === 'bloqueado' ? (p.candado ? ' (bloqueado: termina ' + p.requiereNombre + ')' : ' (próximamente)') : ''));
    if (ctx.sig === m.id) card.dataset.sig = '1';

    const esc = el('div', 'mw-escena');
    esc.style.setProperty('--c1', m.cielo[0]); esc.style.setProperty('--c2', m.cielo[1]);
    if (m.flota) esc.appendChild(img(m.flota, 'mw-flota'));

    const fasesBack = [], fasesFront = [];
    m.fases.forEach((f, k) => {
      const back = el('div', 'mw-fase' + (k === 0 ? ' on' : '')), front = el('div', 'mw-fase' + (k === 0 ? ' on' : ''));
      back.style.setProperty('--s1', f.suelo[0]); back.style.setProperty('--s2', f.suelo[1]);
      const far = el('div', 'mw-capa mw-far' + (f.completo ? ' completo' : '')); far.appendChild(img(f.far));
      back.appendChild(far);
      if (!f.completo) back.appendChild(el('div', 'mw-suelo'));
      else { const s = el('div', 'mw-suelo bajo'); back.appendChild(s); }
      const props = (f.props || m.props || []);
      const cm = capaProps(props.filter(x => x.capa !== 'cerca'), 'medio'); if (cm) back.appendChild(cm);
      const cc = capaProps(props.filter(x => x.capa === 'cerca' && !x.alto), 'cerca'); if (cc) front.appendChild(cc);
      const ca = capaProps(props.filter(x => x.alto), 'alta'); if (ca) front.appendChild(ca);
      esc.appendChild(back); fasesBack.push(back); fasesFront.push(front);
    });

    // sombra + héroe + extra
    esc.appendChild(el('div', 'mw-sombra'));
    const heroe = el('img', 'mw-spr mw-heroe' + (m.heroe === 'vuela' ? ' vuela' : '')); heroe.alt = ''; heroe.draggable = false;
    const setH = m.heroe === 'vuela' ? { reposo: hero.alfombra, activo: hero.alfombra, fpsR: 3, fpsA: 8 } : { reposo: hero.idle, activo: hero.run, fpsR: hero.idleFps, fpsA: hero.runFps };
    heroe.src = setH.reposo[0];
    esc.appendChild(heroe);
    const sprites = [{ el: heroe, reposo: setH.reposo, activo: setH.activo, fpsR: setH.fpsR, fpsA: setH.fpsA, t: Math.random() * 3 }];
    if (m.extra) {
      const ex = m.extra, fr = ex.frames || [ex.img];
      const ee = img(fr[0], 'mw-spr mw-extra ' + (ex.lado || 'der')); ee.style.setProperty('--h', (ex.h || 30) + '%');
      if (ex.y != null) ee.style.bottom = 'calc(var(--g) + ' + ex.y + '%)';
      esc.appendChild(ee);
      if (fr.length > 1) sprites.push({ el: ee, reposo: fr, activo: fr, fpsR: (ex.fps || 8) * .35, fpsA: ex.fps || 8, t: 0 });
    }
    fasesFront.forEach(f => esc.appendChild(f));
    if (m.particulas) esc.appendChild(particulas(m.particulas, 1000 + i * 77));
    esc.appendChild(el('div', 'mw-vig'));
    card.appendChild(esc);

    // textos
    card.appendChild(el('div', 'mw-badge', m.nivel));
    let fasenom = null;
    if (m.fases.length > 1) { fasenom = el('div', 'mw-fasenom', m.fases[0].nombre); card.appendChild(fasenom); }
    const tags = { nuevo: '✨ NUEVO', en_curso: '▶ EN CURSO' };
    if (tags[p.estado]) card.appendChild(el('div', 'mw-tag', tags[p.estado] + (ctx.ultimo === m.id ? ' · 🕘' : '')));
    card.appendChild(el('div', 'mw-lock', '🔒'));
    if (p.candado) card.appendChild(el('div', 'mw-req', 'Termina <b>' + p.requiereNombre + '</b> para desbloquear'));
    const sello = el('div', 'mw-sello', '<small>MUNDO</small><b>✔</b><small>TERMINADO</small>');
    if (p.estado === 'completado' && !ctx.visto[m.id]) sello.classList.add('nuevo');
    card.appendChild(sello);
    card.appendChild(el('div', 'mw-sig')); card.appendChild(el('div', 'mw-flecha', '★ SIGUIENTE'));

    const info = el('div', 'mw-info');
    info.appendChild(el('h2', '', m.nombre));
    info.appendChild(el('p', '', m.lema));
    if (m.fases.length > 1) { const d = el('div', 'mw-dots'); m.fases.forEach((_, k) => d.appendChild(el('b', k === 0 ? 'on' : ''))); info.appendChild(d); }
    if (!m.bloqueado) {
      const ch = el('div', 'mw-chips');
      ch.appendChild(el('span', '', '✖ ' + m.tablas)); ch.appendChild(el('span', '', '⏱ ' + m.duracion));
      if (p.mejor > 0) ch.appendChild(el('span', '', '🏆 ' + p.mejor));
      if (m.id === 'senda' && ctx.debil) ch.appendChild(el('span', 'mw-refuerzo', '🎯 Refuerza el ×' + ctx.debil.t));
      if (ctx.ultimo === m.id) ch.appendChild(el('span', 'mw-ult', '🕘 Último'));
      ch.appendChild(el('span', 'mw-dif', '★'.repeat(m.dificultad) + '<u>' + '★'.repeat(Math.max(0, 3 - m.dificultad)) + '</u>'));
      info.appendChild(ch);
    }
    if (p.estado === 'completado' && m.id !== 'senda') info.appendChild(el('div', 'mw-estrellas', '★'.repeat(p.estrellas || 0) + '<u>' + '★'.repeat(Math.max(0, 3 - (p.estrellas || 0))) + '</u>'));
    const go = el('button', 'mw-go', p.estado === 'completado' ? '↻ REPETIR' : p.estado === 'en_curso' ? '▶ CONTINUAR' : '▶ JUGAR');
    go.type = 'button'; go.tabIndex = -1; info.appendChild(go);
    card.appendChild(info);

    const tj = { m, p, card, esc, heroe, sprites, fasesBack, fasesFront, fasenom, dots: info.querySelector('.mw-dots'), fase: 0, anims: [], vis: true, activo: false, bgIdx: i };
    if (!m.bloqueado && p.estado !== 'bloqueado' && root.PreviewMundos && m.demo) tj.demo = root.PreviewMundos.montar(esc, card, m, ctx.heroe, { pausa: reducido });
    return tj;
  }

  // ---------- animaciones (Web Animations API: se aceleran con playbackRate) ----------
  function iniciarAnims(t) {
    if (reducido()) return;
    t.anims.forEach(a => { try { a.cancel(); } catch (e) {} }); t.anims = [];
    t.card.querySelectorAll('.mw-capa[data-loop]').forEach(c => {
      t.anims.push(c.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-50%)' }], { duration: +c.dataset.loop, iterations: Infinity }));
    });
    t.card.querySelectorAll('.mw-far').forEach(far => {
      const im = far.querySelector('img'); if (!im) return;
      const medir = () => {
        const sw = t.esc.clientWidth, h = far.clientHeight; if (!sw || !h || !im.naturalWidth) return;
        const w = Math.round(h * im.naturalWidth / im.naturalHeight); im.style.width = w + 'px'; im.style.maxWidth = 'none'; im.style.height = '100%'; im.style.objectFit = 'fill';
        const dist = Math.max(0, w - sw); if (dist < 4) return;
        t.anims.push(far.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(' + (-dist) + 'px)' }], { duration: Math.min(60000, Math.max(14000, dist * 55)), direction: 'alternate', easing: 'ease-in-out', iterations: Infinity }));
        fijarRitmo(t);
      };
      if (im.complete && im.naturalWidth) medir(); else im.addEventListener('load', medir, { once: true });
    });
    fijarRitmo(t);
  }
  function fijarRitmo(t) { const r = t.activo ? 4 : (sinHover() ? 1 : 3); t.anims.forEach(a => { try { a.updatePlaybackRate(r); } catch (e) {} }); }
  function activar(t, on) {
    if (t.activo === on) return; t.activo = on; t.card.classList.toggle('mw-act', on && sinHover());
    fijarRitmo(t);
    if (R && on && !(sinHover() && R.root.classList.contains('mw-rejilla'))) { R.fondo(t.bgIdx); if (R.sonar && !sinHover()) SND.mover(); }
  }

  // ---------- bucle de frames de sprites ----------
  function bucle(ts) {
    if (!R) return;
    const dt = Math.min(.1, (ts - (R.ultimo || ts)) / 1000); R.ultimo = ts;
    if (!reducido() && !doc.hidden) {
      R.tarjetas.forEach(t => {
        if (!t.vis) return;
        t.sprites.forEach(s => {
          const act = t.activo || !sinHover(), lista = act ? s.activo : s.reposo, fps = act ? s.fpsA : s.fpsR;
          if (lista.length < 2) return;
          s.t += dt * fps; const f = lista[Math.floor(s.t) % lista.length];
          if (s.last !== f) { s.last = f; s.el.src = f; }
        });
      });
    }
    R.raf = root.requestAnimationFrame(bucle);
  }

  function ciclarFases(t) {
    t.fase = (t.fase + 1) % t.m.fases.length;
    t.fasesBack.forEach((f, k) => f.classList.toggle('on', k === t.fase));
    t.fasesFront.forEach((f, k) => f.classList.toggle('on', k === t.fase));
    if (t.fasenom) t.fasenom.textContent = t.m.fases[t.fase].nombre;
    if (t.dots) Array.prototype.forEach.call(t.dots.children, (d, k) => d.classList.toggle('on', k === t.fase));
  }

  // ---------- precarga: las tarjetas aparecen ya completas (útil con internet lento) ----------
  let precargado = false, LOAD = null;
  function precargar(urls, max, alAvanzar) {
    return new Promise(/** @param {(v?: void) => void} res */ res => {
      let n = 0; const total = urls.length; if (!total) return res();
      const fin = () => { clearTimeout(tm); res(); };
      const tm = setTimeout(res, max);
      urls.forEach(u => { const i = new Image(); const ok = () => { n++; alAvanzar && alAvanzar(n / total); if (n >= total) fin(); }; i.onload = ok; i.onerror = ok; i.src = u; });
    });
  }
  function urlsNecesarias(heroeId) {
    const reg = (root.MundosRegistro && root.MundosRegistro.imagenes) ? root.MundosRegistro.imagenes() : [];
    const h = HEROES[heroeId] || HEROES.sakura;
    return reg.concat(h.idle, h.run, h.alfombra);
  }

  // ---------- abrir / cerrar ----------
  // ---------- Selector en carrusel (por defecto) ----------
  // Un mundo grande y centrado; los vecinos asoman a los lados y se cambia deslizando (o con flechas / ← →).
  // Abajo, un mapa con TODOS los mundos numerados y su estado, para saber cuántos hay y saltar a cualquiera.
  // Ligero: nada se precarga de golpe; las imágenes se piden solo para el mundo centrado y sus vecinos, y solo el centrado se anima.
  // ?mundos=rejilla vuelve a la vista anterior (2 filas de tarjetas animadas).
  const PRO = () => !/[?&]mundos=rejilla/.test(String((root.location && root.location.search) || ''));

  function crearTarjetaPro(it, i, ctx) {
    const m = it.mundo, p = it.prog, hero = HEROES[ctx.heroe] || HEROES.sakura, bloq = !!m.bloqueado || p.estado === 'bloqueado';
    const card = el('article', 'mw-pc');
    card.tabIndex = -1; card.setAttribute('role', 'option'); card.dataset.id = m.id; card.dataset.estado = bloq ? 'bloqueado' : p.estado;
    card.style.setProperty('--acc', m.acento); card.style.setProperty('--acc2', m.acento2);
    if (ctx.sig === m.id) card.dataset.sig = '1';
    card.setAttribute('aria-label', m.nombre + (p.estado === 'completado' ? ' (terminado)' : p.estado === 'bloqueado' ? (p.candado ? ' (bloqueado: termina ' + p.requiereNombre + ')' : ' (próximamente)') : ''));
    const lazy = (src, cls) => { const im = el('img', cls || ''); im.alt = ''; im.draggable = false; im.decoding = 'async'; im.dataset.src = src; return im; };

    const esc = el('div', 'mw-pc-esc'); esc.style.setProperty('--c1', m.cielo[0]); esc.style.setProperty('--c2', m.cielo[1]);
    const f = m.fases[0];
    esc.style.setProperty('--s1', f.suelo[0]); esc.style.setProperty('--s2', f.suelo[1]);
    const far = el('div', 'mw-pc-far' + (f.completo ? ' completo' : '')); far.appendChild(lazy(f.far)); esc.appendChild(far);
    if (m.flota) esc.appendChild(lazy(m.flota, 'mw-pc-flota'));
    if (!f.completo) esc.appendChild(el('div', 'mw-pc-suelo'));
    (f.props || m.props || []).slice(0, 5).forEach(pr => {
      const im = lazy(pr.img, 'mw-pc-prop' + (pr.capa === 'cerca' ? ' cerca' : '')); im.style.left = pr.x + '%'; im.style.height = Math.round((pr.h || 40) * .8) + '%'; esc.appendChild(im);
    });
    if (m.extra) {
      const ex = m.extra, fr = ex.frames || [ex.img];
      const ee = lazy(fr[0], 'mw-pc-extra ' + (ex.lado || 'der')); ee.style.setProperty('--h', ex.h || 30); esc.appendChild(ee);
    }
    const setH = m.heroe === 'vuela' ? { lista: hero.alfombra, fps: 3 } : { lista: hero.idle, fps: hero.idleFps || 6 };
    const heroe = lazy(setH.lista[0], 'mw-pc-heroe' + (m.heroe === 'vuela' ? ' vuela' : '')); esc.appendChild(heroe);
    esc.appendChild(el('div', 'mw-vig'));
    esc.appendChild(el('div', 'mw-pc-glare'));
    if (!bloq && m.demo) esc.appendChild(el('div', 'mw-pc-live', '<i></i>VISTA PREVIA'));
    card.appendChild(esc);

    if (m.epico) card.appendChild(el('div', 'mw-pc-epico', '<span></span>')).firstChild.textContent = m.epico;
    card.appendChild(el('div', 'mw-pc-num', m.nivel));
    const tags = { nuevo: '✨ NUEVO', en_curso: '▶ EN CURSO' };
    if (tags[p.estado] && !bloq) card.appendChild(el('div', 'mw-pc-tag', tags[p.estado] + (ctx.ultimo === m.id ? ' · 🕘' : '')));
    if (ctx.sig === m.id && p.estado !== 'completado') card.appendChild(el('div', 'mw-pc-sig', '★ RECOMENDADO'));
    if (bloq) card.appendChild(el('div', 'mw-pc-lock', '🔒'));
    if (p.estado === 'completado' && !bloq) {
      const s = el('div', 'mw-pc-sello', '<b>✔</b><small>TERMINADO</small>');
      if (!ctx.visto[m.id]) s.classList.add('nuevo');
      card.appendChild(s);
    }

    const info = el('div', 'mw-pc-info');
    info.appendChild(el('h2', '', '')).textContent = m.epico || m.nombre;
    if (m.epico) info.appendChild(el('div', 'mw-pc-nom', '')).textContent = m.nombre;
    if (p.candado) info.appendChild(el('div', 'mw-pc-req', 'Termina <b>' + p.requiereNombre + '</b> para desbloquear'));
    else info.appendChild(el('p', '', bloq ? 'Próximamente: ' + m.lema : m.lema));
    if (!bloq) {
      const ch = el('div', 'mw-pc-chips');
      ch.appendChild(el('span', '', '✖ ' + m.tablas)); ch.appendChild(el('span', '', '⏱ ' + m.duracion));
      if (p.mejor > 0) ch.appendChild(el('span', '', '🏆 ' + p.mejor));
      if (m.id === 'senda' && ctx.debil) ch.appendChild(el('span', 'ref', '🎯 Refuerza el ×' + ctx.debil.t));
      ch.appendChild(el('span', 'dif', '★'.repeat(m.dificultad) + '<u>' + '★'.repeat(Math.max(0, 3 - m.dificultad)) + '</u>'));
      info.appendChild(ch);
    }
    if (p.estado === 'completado' && m.id !== 'senda') info.appendChild(el('div', 'mw-pc-est', '★'.repeat(p.estrellas || 0) + '<u>' + '★'.repeat(Math.max(0, 3 - (p.estrellas || 0))) + '</u>'));
    const go = el('button', 'mw-pc-go', bloq ? (p.candado ? '🔒 BLOQUEADO' : '🔒 PRÓXIMAMENTE') : p.estado === 'completado' ? '↻ REPETIR' : p.estado === 'en_curso' ? '▶ CONTINUAR' : '▶ JUGAR');
    go.type = 'button'; go.tabIndex = -1; info.appendChild(go);
    card.appendChild(info);
    return { m, p, bloq, card, esc, heroe, go, demo: null, sprites: [{ el: heroe, lista: setH.lista, fps: setH.fps, t: 0 }], anims: [], vis: true, part: null };
  }

  function montarPro(rootEl, items, ctx, perfil, opts, pid, bg, sig) {
    rootEl.classList.add('mw-pro');
    const total = items.length, tarjetas = items.map((it, i) => crearTarjetaPro(it, i, ctx));
    const stage = el('div', 'mw-pro-stage'), track = el('div', 'mw-pro-track');
    track.setAttribute('role', 'listbox'); track.setAttribute('aria-label', 'Mundos');
    tarjetas.forEach(t => track.appendChild(t.card)); stage.appendChild(track);
    const flecha = dir => { const b = el('button', 'mw-pro-fl ' + (dir < 0 ? 'izq' : 'der'), dir < 0 ? '‹' : '›'); b.type = 'button'; b.setAttribute('aria-label', dir < 0 ? 'Mundo anterior' : 'Mundo siguiente'); b.onclick = e => { e.stopPropagation(); ir(cur + dir, true); }; stage.appendChild(b); return b; };
    const bIzq = flecha(-1), bDer = flecha(1);
    rootEl.appendChild(stage);

    const mapa = el('nav', 'mw-pro-mapa'); mapa.setAttribute('aria-label', 'Todos los mundos');
    const cuenta = el('div', 'mw-pro-cuenta'); mapa.appendChild(cuenta);
    const fila = el('div', 'mw-pro-nodos'), ESTADO = { completado: 'terminado', en_curso: 'en curso', bloqueado: 'bloqueado', nuevo: 'nuevo' };
    const nodos = items.map((it, i) => {
      const w = el('div', 'mw-pro-nw'), b = el('button', 'mw-pro-nodo', '<b>' + (i + 1) + '</b>'); b.type = 'button'; b.dataset.estado = (it.mundo.bloqueado || it.prog.estado === 'bloqueado') ? 'bloqueado' : it.prog.estado;
      b.style.setProperty('--acc', it.mundo.acento); b.setAttribute('aria-label', 'Mundo ' + (i + 1) + ': ' + it.mundo.nombre + ' (' + (ESTADO[it.prog.estado] || 'nuevo') + ')');
      b.title = it.mundo.nombre; if (it.mundo.id === sig) b.dataset.sig = '1';
      b.onclick = e => { e.stopPropagation(); ir(i, true); };
      w.appendChild(b); fila.appendChild(w); return b;
    });
    mapa.appendChild(fila); rootEl.appendChild(mapa);
    rootEl.appendChild(el('footer', 'mw-pie', 'Desliza para cambiar de mundo · <kbd>←</kbd> <kbd>→</kbd> · <kbd>Enter</kbd> para jugar'));
    rootEl.appendChild(el('div', 'mw-iris', '<small>PREPÁRATE</small><h2></h2><div class="mw-carga"><i></i></div>'));
    ['keydown', 'keyup', 'keypress'].forEach(ev => rootEl.addEventListener(ev, e => e.stopPropagation()));
    doc.body.appendChild(rootEl);

    R = { sonar: false, pro: true, root: rootEl, track, tarjetas, perfil, opts, bg, ctx, timers: /** @type {number[]} */ ([]), io: null, raf: 0, lanzando: false, onKey: /** @type {((e: KeyboardEvent) => void) | null} */ (null),
      fondo(idx) { Array.prototype.forEach.call(bg.children, (b, k) => { if (Math.abs(k - idx) <= 1 && !b.style.backgroundImage && b.dataset.bg) b.style.backgroundImage = b.dataset.bg; b.classList.toggle('on', k === idx); }); } };

    let cur = -1, tick = 0, ultimoGiro = 0;
    const gap = () => parseFloat(root.getComputedStyle(track).columnGap) || 20;
    function cargarCerca(i) {
      [i - 1, i, i + 1].forEach(k => { const t = tarjetas[k]; if (!t || t.cargada) return; t.cargada = true;
        t.card.querySelectorAll('img[data-src]').forEach(im => { im.src = im.dataset.src; im.removeAttribute('data-src'); }); });
    }
    // Vista previa en vivo: una mini-partida real (PreviewMundos) en el mundo centrado y precargada en sus vecinos. Solo el centrado se anima; el resto queda en pausa.
    function demos(i) {
      const PM = root.PreviewMundos; if (!PM) return;
      tarjetas.forEach((t, k) => {
        const cerca = Math.abs(k - i) <= 1 && !t.bloq && !reducido();
        if (cerca && !t.demo) { try { t.demo = PM.montar(t.esc, t.card, t.m, ctx.heroe, { pausa: () => reducido() }); } catch (e) { t.demo = null; } }
        if (t.demo) { t.demo.visible(k === i); if (!cerca) { t.demo.destruir(); t.demo = null; } }
      });
    }
    function activar(i) {
      demos(i);
      tarjetas.forEach((t, k) => {
        const on = k === i; t.card.classList.toggle('act', on); t.card.tabIndex = on ? 0 : -1; t.card.setAttribute('aria-selected', on ? 'true' : 'false');
        if (on && t.m.particulas && !t.part && !reducido()) { t.part = particulas(t.m.particulas, 1000 + k * 77); t.esc.insertBefore(t.part, t.esc.querySelector('.mw-vig')); }
        if (!on && t.part) { t.part.remove(); t.part = null; }
      });
    }
    function fijar(i) {
      const antes = cur; cur = i; activar(i); cargarCerca(i); R.fondo(i); rootEl.style.setProperty('--acc', items[i].mundo.acento);
      nodos.forEach((n, k) => { n.classList.toggle('on', k === i); if (k === i) n.setAttribute('aria-current', 'true'); else n.removeAttribute('aria-current'); });
      const it = items[i]; cuenta.innerHTML = 'Mundo <b>' + (i + 1) + '</b> de <b>' + total + '</b> · <span></span>'; cuenta.querySelector('span').textContent = it.mundo.epico || it.mundo.nombre;
      bIzq.classList.toggle('off', i <= 0); bDer.classList.toggle('off', i >= total - 1);
      if (antes >= 0 && R.sonar) SND.mover();
      const t = tarjetas[i];
      if (t.card.querySelector('.mw-pc-sello.nuevo') && !t.sellado) { t.sellado = true; setTimeout(() => { if (R && R.root === rootEl) { SND.sello(); chispas(t.card); } }, 450); }
    }
    function medir() {
      tick = 0; const c = track.getBoundingClientRect(), cx = c.left + c.width / 2; let mejor = 0, md = 1e9;
      tarjetas.forEach((t, i) => {
        const b = t.card.getBoundingClientRect(), ad = Math.abs((b.left + b.width / 2 - cx) / (b.width + gap()));
        const sg = (b.left + b.width / 2 - cx) / (b.width + gap());
        t.card.style.setProperty('--s', (1 - Math.min(1, ad) * .2).toFixed(3)); t.card.style.setProperty('--o', (ad <= 1 ? 1 - ad * .55 : Math.max(0, .45 - (ad - 1) * .45)).toFixed(2)); t.card.style.setProperty('--r', Math.max(-1, Math.min(1, sg)).toFixed(3));
        if (ad < md) { md = ad; mejor = i; }
      });
      if (mejor !== cur) fijar(mejor);
    }
    function ir(i, suave) {
      i = Math.max(0, Math.min(total - 1, i)); const t = tarjetas[i]; cargarCerca(i);
      t.card.scrollIntoView({ behavior: suave && !reducido() ? 'smooth' : 'auto', inline: 'center', block: 'nearest' });
    }
    track.addEventListener('scroll', () => { if (!tick) tick = root.requestAnimationFrame(medir); }, { passive: true });
    root.addEventListener('resize', () => medir());

    // rueda del mouse (vertical) = pasar de mundo; arrastre con mouse; toque ya desliza solo (scroll-snap)
    track.addEventListener('wheel', e => { if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return; e.preventDefault(); const n = Date.now(); if (n - ultimoGiro < 260) return; ultimoGiro = n; ir(cur + (e.deltaY > 0 ? 1 : -1), true); }, { passive: false });
    // inclinación 3D de la tarjeta centrada según el mouse + brillo que la sigue (solo con puntero fino)
    track.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || reducido() || dr) return; const c = tarjetas[cur] && tarjetas[cur].card; if (!c) return;
      const r = c.getBoundingClientRect(), nx = ((e.clientX - r.left) / r.width - .5) * 2, ny = ((e.clientY - r.top) / r.height - .5) * 2;
      c.style.setProperty('--tx', Math.max(-1, Math.min(1, nx)).toFixed(2)); c.style.setProperty('--ty', Math.max(-1, Math.min(1, ny)).toFixed(2));
      c.style.setProperty('--gx', ((nx + 1) * 50).toFixed(0) + '%'); c.style.setProperty('--gy', ((ny + 1) * 50).toFixed(0) + '%');
    });
    track.addEventListener('pointerleave', () => { tarjetas.forEach(t => { t.card.style.removeProperty('--tx'); t.card.style.removeProperty('--ty'); }); });
    let dr = null, arrastro = false;
    track.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button !== 0) return; dr = { x: e.clientX, sl: track.scrollLeft, mov: false }; });
    rootEl.addEventListener('pointermove', e => { if (!dr) return; const dx = e.clientX - dr.x; if (!dr.mov && Math.abs(dx) > 6) { dr.mov = true; track.classList.add('arr'); } if (dr.mov) track.scrollLeft = dr.sl - dx; });
    rootEl.addEventListener('pointerup', () => { if (dr && dr.mov) { arrastro = true; setTimeout(() => { arrastro = false; }, 60); track.classList.remove('arr'); setTimeout(() => ir(cur, true), 0); } dr = null; });
    track.addEventListener('click', e => { if (arrastro) { e.stopPropagation(); e.preventDefault(); } }, true);

    tarjetas.forEach((t, i) => {
      t.card.addEventListener('click', () => { if (i === cur) elegir(t); else ir(i, true); });
      t.go.addEventListener('click', e => { e.stopPropagation(); if (i === cur) elegir(t); });
    });

    const onKey = e => {
      if (presentando()) return;   // Sumire está hablando: sus teclas (Enter/Esc) las maneja ella
      if (!R || R.root !== rootEl) return;
      if (R.panel) { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); cerrarPanel(); return; } if (e.key !== 'Tab') { e.stopImmediatePropagation(); if (e.key === 'Enter' || e.key === ' ') return; e.preventDefault(); } return; }
      e.stopImmediatePropagation(); if (R.lanzando) { e.preventDefault(); return; }
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); ir(cur + 1, true); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); ir(cur - 1, true); }
      else if (e.key === 'Home') { e.preventDefault(); ir(0, true); } else if (e.key === 'End') { e.preventDefault(); ir(total - 1, true); }
      else if (e.key === 'Enter' || e.key === ' ') { if (doc.activeElement && doc.activeElement.closest && doc.activeElement.closest('.mw-top')) return; e.preventDefault(); elegir(tarjetas[cur]); }
      else if (/^[1-9]$/.test(e.key) && tarjetas[+e.key - 1]) { e.preventDefault(); ir(+e.key - 1, true); }
      else if (e.key === 'Escape' && opts.cerrable) { e.preventDefault(); cerrar(); }
    };
    root.addEventListener('keydown', onKey, true); R.onKey = onKey;

    // el mundo centrado respira: su héroe mueve el reposo (solo él, unas 8 veces por segundo)
    (HEROES[ctx.heroe] || HEROES.sakura).idle.forEach(u => { const im = new Image(); im.src = u; });
    R.timers.push(root.setInterval(() => {
      if (doc.hidden || reducido() || !tarjetas[cur] || R.lanzando || tarjetas[cur].card.classList.contains('demo-on')) return;
      tarjetas[cur].sprites.forEach(s => { if (!s.el.src || s.lista.length < 2) return; s.t += .125 * s.fps; const f = s.lista[Math.floor(s.t) % s.lista.length]; if (s.last !== f) { s.last = f; s.el.src = f; } });
    }, 125));

    const first = Math.max(0, tarjetas.findIndex(t => t.m.id === sig));
    cargarCerca(first); fijar(first); R.fondo(first);
    root.requestAnimationFrame(() => { ir(first, false); root.requestAnimationFrame(medir); });
    setTimeout(() => { if (R) R.sonar = true; }, 900);
    if (root.NJ_PRECARGA && sig) root.NJ_PRECARGA.mundo(sig);   // baja en segundo plano el arte del próximo nivel

    const guiaKey = 'mw_guia_v2_' + pid; let vista = false; try { vista = root.localStorage.getItem(guiaKey) === '1'; } catch (e) { /* ignorar */ }
    if (!vista && perfil && !reducido()) {
      const g = el('div', 'mw-pro-guia', '👆 Desliza para ver los mundos · toca <b>JUGAR</b>'); rootEl.insertBefore(g, rootEl.querySelector('.mw-pro-mapa'));
      const quitar = () => { g.classList.add('fuera'); setTimeout(() => g.remove(), 400); try { root.localStorage.setItem(guiaKey, '1'); } catch (e) { /* ignorar */ } };
      R.timers.push(root.setTimeout(quitar, 9000)); track.addEventListener('pointerdown', quitar, { once: true }); rootEl.addEventListener('keydown', quitar, { once: true });
    }
    const vistos = {}; items.forEach(it => { if (it.prog.estado === 'completado') vistos[it.mundo.id] = true; });
    if (perfil) guardarVisto(pid, vistos);
    return R;
  }

  // ---------- Selector en pantalla dividida (por defecto) ----------
  // Izquierda: miniaturas de TODOS los mundos a la vez (con su estado). Derecha: vista previa grande y en vivo del mundo elegido.
  // Con el ratón basta pasar por encima para ver la vista previa y hacer clic para jugar; en pantallas táctiles, un toque elige y otro juega.
  // ?mundos=carrusel (o el botón de la cabecera) vuelve al carrusel; ?mundos=rejilla, a la rejilla antigua.
  const VISTA_KEY = 'ninja_mundos_vista_v1';
  function vistaElegida() {
    const m = /[?&]mundos=(carrusel|dividida)/.exec(String((root.location && root.location.search) || '')); if (m) return m[1];
    try { if (root.localStorage.getItem(VISTA_KEY) === 'carrusel') return 'carrusel'; } catch (e) {}
    return 'dividida';
  }

  function montarSplit(rootEl, items, ctx, perfil, opts, pid, bg, sig) {
    rootEl.classList.add('mw-pro', 'mw-split');
    const total = items.length, tarjetas = items.map((it, i) => crearTarjetaPro(it, i, ctx));
    const cuerpo = el('div', 'mw-sp-cuerpo'), grid = el('div', 'mw-sp-grid'), prev = el('div', 'mw-sp-prev');
    grid.setAttribute('role', 'listbox'); grid.setAttribute('aria-label', 'Mundos');
    const ESTADO = { completado: 'terminado', en_curso: 'en curso', bloqueado: 'bloqueado', nuevo: 'nuevo' };

    const minis = items.map((it, i) => {
      const m = it.mundo, p = it.prog, bloq = tarjetas[i].bloq, f = m.fases[0];
      const b = el('button', 'mw-sp-mini'); b.type = 'button'; b.tabIndex = -1; b.setAttribute('role', 'option'); b.setAttribute('aria-selected', 'false');
      b.dataset.estado = bloq ? 'bloqueado' : p.estado; if (m.id === sig && p.estado !== 'completado' && !bloq) b.dataset.sig = '1';
      b.style.setProperty('--acc', m.acento); b.style.setProperty('--acc2', m.acento2);
      b.style.setProperty('--c1', m.cielo[0]); b.style.setProperty('--c2', m.cielo[1]); b.style.setProperty('--s1', f.suelo[0]); b.style.setProperty('--s2', f.suelo[1]);
      b.setAttribute('aria-label', 'Mundo ' + (i + 1) + ': ' + m.nombre + ' (' + (bloq ? 'bloqueado' : (ESTADO[p.estado] || 'nuevo')) + ')');
      const arte = el('div', 'mw-sp-arte');
      if (!f.completo) arte.appendChild(el('div', 'mw-sp-suelo'));
      const im = img(f.far, 'mw-sp-far' + (f.completo ? ' completo' : '')); im.loading = 'lazy'; im.decoding = 'async'; arte.appendChild(im);
      // decorados, compañero y héroe: cada mundo se reconoce de un vistazo (no solo por el fondo)
      const hero = HEROES[ctx.heroe] || HEROES.sakura, suelta = (src, cls) => { const x = img(src, cls); x.loading = 'lazy'; x.decoding = 'async'; return x; };
      if (m.flota) arte.appendChild(suelta(m.flota, 'mw-sp-flota'));
      (f.props || m.props || []).filter(pr => pr.capa !== 'cerca' && !pr.alto).slice(0, 3).forEach(pr => { const x = suelta(pr.img, 'mw-sp-prop'); x.style.left = pr.x + '%'; x.style.height = Math.round((pr.h || 40) * .72) + '%'; arte.appendChild(x); });
      if (m.extra) { const ex = m.extra, x = suelta((ex.frames && ex.frames[0]) || ex.img, 'mw-sp-extra ' + (ex.lado || 'der')); x.style.setProperty('--h', ex.h || 30); arte.appendChild(x); }
      arte.appendChild(suelta(m.heroe === 'vuela' ? hero.alfombra[0] : hero.idle[0], 'mw-sp-heroe' + (m.heroe === 'vuela' ? ' vuela' : '')));
      b.appendChild(arte);
      b.appendChild(el('span', 'mw-sp-num', String(i + 1)));
      const marca = bloq ? '🔒' : p.estado === 'completado' ? '✔' : p.estado === 'en_curso' ? '▶' : '';
      if (marca) b.appendChild(el('span', 'mw-sp-marca', marca));
      if (b.dataset.sig) b.appendChild(el('span', 'mw-sp-sig', '★'));
      const nom = el('span', 'mw-sp-nom'); nom.appendChild(el('b')).textContent = m.epico || m.nombre;
      if (p.estado === 'completado' && !bloq && m.id !== 'senda') nom.appendChild(el('i', '', '★'.repeat(p.estrellas || 0) + '<u>' + '★'.repeat(Math.max(0, 3 - (p.estrellas || 0))) + '</u>'));
      b.appendChild(nom);
      grid.appendChild(b); return b;
    });
    cuerpo.appendChild(grid); cuerpo.appendChild(prev); rootEl.appendChild(cuerpo);
    rootEl.appendChild(el('footer', 'mw-pie', 'Pasa el ratón o toca un mundo · <kbd>←</kbd> <kbd>→</kbd> <kbd>↑</kbd> <kbd>↓</kbd> · <kbd>Enter</kbd> para jugar'));
    rootEl.appendChild(el('div', 'mw-iris', '<small>PREPÁRATE</small><h2></h2><div class="mw-carga"><i></i></div>'));
    ['keydown', 'keyup', 'keypress'].forEach(ev => rootEl.addEventListener(ev, e => e.stopPropagation()));
    doc.body.appendChild(rootEl);

    R = { sonar: false, pro: true, root: rootEl, track: grid, tarjetas, perfil, opts, bg, ctx, timers: /** @type {number[]} */ ([]), io: null, raf: 0, lanzando: false, onKey: /** @type {((e: KeyboardEvent) => void) | null} */ (null),
      fondo(idx) { Array.prototype.forEach.call(bg.children, (b, k) => { if (Math.abs(k - idx) <= 1 && !b.style.backgroundImage && b.dataset.bg) b.style.backgroundImage = b.dataset.bg; b.classList.toggle('on', k === idx); }); } };

    let cur = -1, hov = 0, ultimoGiro = 0;
    const columnas = () => Math.max(1, String(root.getComputedStyle(grid).gridTemplateColumns || '').split(' ').filter(Boolean).length);
    function mostrar(i) {
      i = Math.max(0, Math.min(total - 1, i)); if (i === cur) return;
      const antes = cur, ant = tarjetas[cur];
      if (ant) { ant.card.classList.remove('act'); if (ant.demo) { ant.demo.destruir(); ant.demo = null; } if (ant.part) { ant.part.remove(); ant.part = null; } ant.card.remove(); }
      cur = i; const t = tarjetas[i];
      t.card.querySelectorAll('img[data-src]').forEach(im => { im.src = im.dataset.src; im.removeAttribute('data-src'); });
      t.card.style.setProperty('--s', '1'); t.card.style.setProperty('--o', '1'); t.card.style.setProperty('--r', '0');
      prev.appendChild(t.card); t.card.classList.add('act'); t.card.tabIndex = 0;
      const PM = root.PreviewMundos;
      if (PM && !t.bloq && !reducido()) { try { t.demo = PM.montar(t.esc, t.card, t.m, ctx.heroe, { pausa: () => reducido() }); } catch (e) { t.demo = null; } if (t.demo) t.demo.visible(true); }
      if (t.m.particulas && !reducido()) { t.part = particulas(t.m.particulas, 1000 + i * 77); t.esc.insertBefore(t.part, t.esc.querySelector('.mw-vig')); }
      minis.forEach((b, k) => { const on = k === i; b.classList.toggle('on', on); b.tabIndex = on ? 0 : -1; b.setAttribute('aria-selected', on ? 'true' : 'false'); });
      try { minis[i].scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) {}
      R.fondo(i);
      if (antes >= 0 && R.sonar) SND.mover();
      if (t.card.querySelector('.mw-pc-sello.nuevo') && !t.sellado) { t.sellado = true; setTimeout(() => { if (R && R.root === rootEl) { SND.sello(); chispas(t.card); } }, 450); }
    }

    minis.forEach((b, i) => {
      b.addEventListener('click', () => { if (R && R.lanzando) return; if (i === cur) elegir(tarjetas[i]); else mostrar(i); });
      b.addEventListener('pointerenter', e => { if (e.pointerType !== 'mouse') return; root.clearTimeout(hov); hov = root.setTimeout(() => { if (R && !R.lanzando) mostrar(i); }, 120); });
    });
    grid.addEventListener('pointerleave', () => root.clearTimeout(hov));
    tarjetas.forEach((t, i) => {
      t.card.addEventListener('click', () => { if (i === cur) elegir(t); });
      t.go.addEventListener('click', e => { e.stopPropagation(); if (i === cur) elegir(t); });
    });
    // inclinación 3D de la vista previa según el mouse (solo con puntero fino)
    prev.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || reducido()) return; const c = tarjetas[cur] && tarjetas[cur].card; if (!c) return;
      const r = c.getBoundingClientRect(), nx = ((e.clientX - r.left) / r.width - .5) * 2, ny = ((e.clientY - r.top) / r.height - .5) * 2;
      c.style.setProperty('--tx', Math.max(-1, Math.min(1, nx)).toFixed(2)); c.style.setProperty('--ty', Math.max(-1, Math.min(1, ny)).toFixed(2));
      c.style.setProperty('--gx', ((nx + 1) * 50).toFixed(0) + '%'); c.style.setProperty('--gy', ((ny + 1) * 50).toFixed(0) + '%');
    });
    prev.addEventListener('pointerleave', () => { tarjetas.forEach(t => { t.card.style.removeProperty('--tx'); t.card.style.removeProperty('--ty'); }); });

    const onKey = e => {
      if (presentando()) return;   // Sumire está hablando: sus teclas (Enter/Esc) las maneja ella
      if (!R || R.root !== rootEl) return;
      if (R.panel) { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); cerrarPanel(); return; } if (e.key !== 'Tab') { e.stopImmediatePropagation(); if (e.key === 'Enter' || e.key === ' ') return; e.preventDefault(); } return; }
      e.stopImmediatePropagation(); if (R.lanzando) { e.preventDefault(); return; }
      const c = columnas();
      if (e.key === 'ArrowRight') { e.preventDefault(); mostrar(cur + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); mostrar(cur - 1); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); mostrar(cur + c <= total - 1 ? cur + c : cur); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); mostrar(cur - c >= 0 ? cur - c : cur); }
      else if (e.key === 'Home') { e.preventDefault(); mostrar(0); } else if (e.key === 'End') { e.preventDefault(); mostrar(total - 1); }
      else if (e.key === 'Enter' || e.key === ' ') { if (doc.activeElement && doc.activeElement.closest && doc.activeElement.closest('.mw-top')) return; e.preventDefault(); elegir(tarjetas[cur]); }
      else if (/^[1-9]$/.test(e.key) && tarjetas[+e.key - 1]) { e.preventDefault(); mostrar(+e.key - 1); }
      else if (e.key === 'Escape' && opts.cerrable) { e.preventDefault(); cerrar(); }
    };
    root.addEventListener('keydown', onKey, true); R.onKey = onKey;

    // el mundo elegido respira: su héroe mueve el reposo mientras la vista previa en vivo no está lista
    (HEROES[ctx.heroe] || HEROES.sakura).idle.forEach(u => { const im = new Image(); im.src = u; });
    R.timers.push(root.setInterval(() => {
      if (doc.hidden || reducido() || !tarjetas[cur] || R.lanzando || tarjetas[cur].card.classList.contains('demo-on')) return;
      tarjetas[cur].sprites.forEach(s => { if (!s.el.src || s.lista.length < 2) return; s.t += .125 * s.fps; const f = s.lista[Math.floor(s.t) % s.lista.length]; if (s.last !== f) { s.last = f; s.el.src = f; } });
    }, 125));

    const first = Math.max(0, tarjetas.findIndex(t => t.m.id === sig));
    mostrar(first);
    setTimeout(() => { if (R) R.sonar = true; }, 900);
    if (root.NJ_PRECARGA && sig) root.NJ_PRECARGA.mundo(sig);   // baja en segundo plano el arte del próximo nivel
    const vistos = {}; items.forEach(it => { if (it.prog.estado === 'completado') vistos[it.mundo.id] = true; });
    if (perfil) guardarVisto(pid, vistos);
    return R;
  }

  function abrir(opts) {
    if (!doc) return; opts = opts || {};
    cerrar(true); asegurarCss();
    setTimeout(() => { if (R && root.EscenasMundo) root.EscenasMundo.despues(R.perfil); }, 2500);
    if (!PRO() && !precargado && !opts._pre) {
      quitarCarga();
      const heroeP = (opts.perfil && opts.perfil.avatar === 'kage') ? 'kage' : (opts.heroe === 'kage' ? 'kage' : 'sakura');
      const l = el('div', 'mw-root mw-ini', '<div class="mw-ini-c"><div class="mw-ini-s">✦</div><b>Preparando mundos…</b><div class="mw-bar"><i></i></div></div>');
      doc.body.appendChild(l); LOAD = l;
      const barra = l.querySelector('.mw-bar i');
      precargar(urlsNecesarias(heroeP), 6000, f => { barra.style.width = Math.round(f * 100) + '%'; }).then(() => {
        precargado = true; if (LOAD !== l) return;           // si ya se canceló, no se abre
        quitarCarga(); abrir(Object.assign({}, opts, { _pre: true }));
      });
      return;
    }
    quitarCarga();
    const perfil = opts.perfil || null;
    const heroeId = (perfil && perfil.avatar === 'kage') ? 'kage' : (opts.heroe === 'kage' ? 'kage' : 'sakura');
    const items = estado(perfil), sig = siguiente(perfil);
    const pid = (perfil && perfil.id) || '_', visto = (leerVisto()[pid]) || {};
    const ctx = { debil: tablaDebil(perfil), heroe: heroeId, sig, visto, ultimo: perfil && perfil.mundos && perfil.mundos.ultimo };

    const rootEl = el('div', 'mw-root'); rootEl.setAttribute('role', 'dialog'); rootEl.setAttribute('aria-label', 'Elige tu mundo');
    const bg = el('div', 'mw-bg'); items.forEach((it, i) => { const b = el('i'); const u = 'url("' + it.mundo.fases[0].far + '")'; if (PRO()) b.dataset.bg = u; else b.style.backgroundImage = u; bg.appendChild(b); });
    rootEl.appendChild(bg);

    const jugables = items.filter(x => !x.mundo.bloqueado && !x.mundo.fueraDeProgreso), hechos = jugables.filter(x => x.prog.estado === 'completado').length;
    const top = el('header', 'mw-top');
    const tit = el('div', 'mw-title', '<small>' + (perfil ? '<span class="mw-avatar"><img alt="" draggable="false"></span>' : '') + '<span class="mw-nom"></span></small><h1>' + (jugables.length && hechos === jugables.length ? '¡ERES UN MAESTRO NINJA!' : 'ELIGE TU MUNDO') + '</h1>');
    const av = tit.querySelector('.mw-avatar img'); if (av) av.src = (HEROES[heroeId] || HEROES.sakura).idle[0];
    tit.querySelector('.mw-nom').textContent = perfil ? String(perfil.nombre || '').toUpperCase() : 'MUNDOS';
    top.appendChild(tit);
    const maestro = jugables.length > 0 && hechos === jugables.length;
    if (maestro) {
      rootEl.classList.add('mw-maestro');
      let ya = false; try { ya = root.sessionStorage.getItem('mw_maestro_' + pid) === '1'; root.sessionStorage.setItem('mw_maestro_' + pid, '1'); } catch (e) {}
      if (!ya && !reducido()) {
        const cf = el('div', 'mw-confeti'), cols = ['#ffe27a', '#ff9d4a', '#ff7aa8', '#7ad7ff', '#9dff9d', '#c9a3ff'], rr = rng(7);
        for (let k = 0; k < 46; k++) { const c = el('i'); c.style.left = (rr() * 100) + '%'; c.style.background = cols[k % cols.length]; c.style.setProperty('--d', (2.8 + rr() * 2.6).toFixed(1) + 's'); c.style.setProperty('--w', (rr() * 1.6).toFixed(2) + 's'); c.style.setProperty('--r', Math.round(rr() * 720 - 360) + 'deg'); cf.appendChild(c); }
        rootEl.appendChild(cf); setTimeout(() => cf.remove(), 7000);
        setTimeout(() => { tono(523, .16, 'triangle', .05); tono(659, .16, 'triangle', .05, null, .15); tono(784, .16, 'triangle', .05, null, .3); tono(1047, .5, 'triangle', .06, null, .45); }, 500);
      }
    }
    const rc = estadoRacha(perfil);
    if (perfil) {
      const chip = el('div', 'mw-racha' + (rc.activa ? ' activa' : rc.enPeligro ? ' peligro' : ''),
        '<span class="mw-fuego">🔥</span><b>' + rc.dias + '</b><span class="mw-racha-t">' + (rc.dias === 1 ? ' día' : ' días') + '</span>');
      chip.title = rc.activa ? '¡Racha activa! Ya practicaste hoy.' : rc.enPeligro ? '¡Juega hoy para no perder tu racha de ' + rc.dias + ' días!' : 'Juega cada día para armar tu racha';
      if (!rc.dias) chip.querySelector('.mw-racha-t').textContent = ' Empieza tu racha';
      top.appendChild(chip);
    }
    const pr = el('div', 'mw-prog', '🏯 <span><b>' + hechos + '</b> de ' + jugables.length + ' mundos</span><div class="mw-bar"><i></i></div>');
    top.appendChild(pr);
    if (perfil) {
      const tb = el('button', 'mw-mute mw-tablas', '📊'); tb.type = 'button'; tb.title = 'Mis tablas'; tb.setAttribute('aria-label', 'Ver cómo voy en cada tabla');
      tb.onclick = e => { e.stopPropagation(); R.ultimoFoco = doc.activeElement; abrirPanelTablas(); };
      top.appendChild(tb);
    }
    if (PRO()) {
      const car = vistaElegida() === 'carrusel';
      const vb = el('button', 'mw-mute mw-vista', car ? '▦' : '🎠'); vb.type = 'button'; vb.title = car ? 'Ver todos los mundos a la vez' : 'Ver los mundos en carrusel'; vb.setAttribute('aria-label', vb.title);
      vb.onclick = e => { e.stopPropagation(); if (R && R.lanzando) return; try { root.localStorage.setItem(VISTA_KEY, car ? 'dividida' : 'carrusel'); } catch (x) {} const o = R && R.opts; if (/[?&]mundos=(carrusel|dividida)/.test(String((root.location && root.location.search) || '')) && root.history && root.history.replaceState) { try { root.history.replaceState(null, '', String(root.location.pathname) + String(root.location.search).replace(/([?&])mundos=(carrusel|dividida)&?/, '$1').replace(/[?&]$/, '') + String(root.location.hash || '')); } catch (x2) {} } cerrar(true); if (o) abrir(o); };
      top.appendChild(vb);
    }
    // botón de animaciones: si el sistema pide «menos movimiento», aquí el niño o su familia puede activarlas (se recuerda)
    const an = el('button', 'mw-mute mw-anim' + (reducido() ? ' mw-anim-off' : ''), reducido() ? '⏸ Activar animaciones' : '🎞'); an.type = 'button'; an.title = reducido() ? 'Animaciones apagadas: tocar para activarlas' : 'Animaciones activadas: tocar para apagarlas'; an.setAttribute('aria-label', 'Activar o apagar las animaciones de las tarjetas');
    an.onclick = e => { e.stopPropagation(); try { root.localStorage.setItem(ANIM_KEY, reducido() ? '1' : '0'); } catch (x) {} const o = R && R.opts; cerrar(true); if (o) abrir(o); };
    top.appendChild(an);
    const mu = el('button', 'mw-mute', silenciado() ? '🔇' : '🔊'); mu.type = 'button'; mu.title = 'Sonido de los menús'; mu.setAttribute('aria-label', 'Activar o silenciar el sonido de los menús');
    mu.onclick = e => { e.stopPropagation(); const quiere = !silenciado(); try { root.localStorage.setItem(MUTE_KEY, quiere ? '1' : '0'); } catch (er) {} mu.textContent = quiere ? '🔇' : '🔊'; if (!quiere) SND.mover(); };
    top.appendChild(mu);
    if (root.EscenasMundo) {
      const hi = el('button', 'mw-mute', '📖'); hi.type = 'button'; hi.title = 'Ver las historias otra vez'; hi.setAttribute('aria-label', hi.title);
      hi.onclick = e => { e.stopPropagation(); root.EscenasMundo.repetir(R && R.perfil); hi.textContent = '✅'; setTimeout(() => { hi.textContent = '📖'; }, 1500); };
      top.appendChild(hi);
    }
    if (typeof opts.onCerrarSesion === 'function') {
      const s = el('button', 'mw-sesion', '<span class="mw-sesion-i">🚪</span><span class="mw-sesion-t">CERRAR SESIÓN</span>');
      s.type = 'button'; s.title = 'Cerrar sesión para que otra persona juegue'; s.setAttribute('aria-label', 'Cerrar sesión y cambiar de jugador');
      s.onclick = e => { e.stopPropagation(); if (R && R.lanzando) return; SND.sesion(); const cb = opts.onCerrarSesion; cerrar(true); cb(perfil); };
      top.appendChild(s);
    }
    if (opts.cerrable) { const x = el('button', 'mw-x', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Cerrar'); x.onclick = () => cerrar(); top.appendChild(x); }
    rootEl.appendChild(top);
    if (PRO()) { root.requestAnimationFrame(() => { const bi = pr.querySelector('.mw-bar i'); if (bi) bi.style.width = (jugables.length ? Math.round(hechos / jugables.length * 100) : 0) + '%'; }); return (vistaElegida() === 'carrusel' ? montarPro : montarSplit)(rootEl, items, ctx, perfil, opts, pid, bg, sig); }

    const track = el('div', 'mw-track'); track.setAttribute('role', 'listbox');
    rootEl.classList.add('mw-rejilla'); track.style.setProperty('--cols', String(Math.max(1, Math.ceil(items.length / 2)))); track.style.setProperty('--rows', '2');   // vista en 2 filas; en vertical el CSS pasa a 2 columnas
    const tarjetas = items.map((it, i) => crearTarjeta(it, i, ctx));
    tarjetas.forEach(t => track.appendChild(t.card));
    rootEl.appendChild(track);
    const nav = (dir) => { const b = el('button', 'mw-nav ' + (dir < 0 ? 'izq' : 'der'), dir < 0 ? '‹' : '›'); b.type = 'button'; b.setAttribute('aria-label', dir < 0 ? 'Mundos anteriores' : 'Mundos siguientes');
      b.onclick = e => { e.stopPropagation(); track.scrollBy({ left: dir * Math.max(200, tarjetas[0].card.offsetWidth + 20), behavior: reducido() ? 'auto' : 'smooth' }); }; rootEl.appendChild(b); return b; };
    const bIzq = nav(-1), bDer = nav(1);
    const actualizarNav = () => { const max = track.scrollWidth - track.clientWidth; bIzq.classList.toggle('on', max > 6 && track.scrollLeft > 6); bDer.classList.toggle('on', max > 6 && track.scrollLeft < max - 6); };
    let arr = null, arrastro = false;
    track.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button !== 0) return; arr = { x: e.clientX, sl: track.scrollLeft, mov: false }; });
    root.addEventListener('pointermove', e => {
      if (!arr) return; const dx = e.clientX - arr.x;
      if (!arr.mov && Math.abs(dx) > 7) { arr.mov = true; track.classList.add('mw-arr'); }
      if (arr.mov) track.scrollLeft = arr.sl - dx;
    });
    root.addEventListener('pointerup', () => { if (arr && arr.mov) { arrastro = true; setTimeout(() => { arrastro = false; }, 60); } arr = null; track.classList.remove('mw-arr'); });
    track.addEventListener('click', e => { if (arrastro) { e.stopPropagation(); e.preventDefault(); } }, true);
    track.addEventListener('scroll', actualizarNav, { passive: true }); root.addEventListener('resize', actualizarNav); setTimeout(actualizarNav, 400);
    rootEl.appendChild(el('footer', 'mw-pie', 'Elige el mundo que más te guste · puedes jugarlos en el orden que quieras · <kbd>←</kbd> <kbd>→</kbd> <kbd>↑</kbd> <kbd>↓</kbd> <kbd>Enter</kbd> · <kbd>1</kbd>–<kbd>' + Math.min(9, items.length) + '</kbd>'));
    const iris = el('div', 'mw-iris', '<small>PREPÁRATE</small><h2></h2><div class="mw-carga"><i></i></div>'); rootEl.appendChild(iris);

    // el juego escucha el teclado en todo el documento: aquí las teclas son solo del selector
    ['keydown', 'keyup', 'keypress'].forEach(ev => rootEl.addEventListener(ev, e => e.stopPropagation()));
    doc.body.appendChild(rootEl);

    R = { sonar: false, root: rootEl, track, tarjetas, perfil, opts, bg, ctx, timers: /** @type {number[]} */ ([]), io: /** @type {IntersectionObserver | null} */ (null), raf: 0, lanzando: false, onKey: /** @type {((e: KeyboardEvent) => void) | null} */ (null),
      fondo(idx) { Array.prototype.forEach.call(bg.children, (b, k) => b.classList.toggle('on', k === idx)); } };
    const first = tarjetas.findIndex(t => t.m.id === sig); R.fondo(first >= 0 ? first : 0);
    root.requestAnimationFrame(() => { pr.querySelector('.mw-bar i').style.width = (jugables.length ? Math.round(hechos / jugables.length * 100) : 0) + '%'; });

    tarjetas.forEach(t => {
      const c = t.card;
      c.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') activar(t, true); });
      c.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { activar(t, false); c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); } });
      c.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse' || reducido()) return;
        const b = c.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
        c.style.setProperty('--ry', ((x - .5) * 12).toFixed(2) + 'deg'); c.style.setProperty('--rx', ((.5 - y) * 9).toFixed(2) + 'deg');
        c.style.setProperty('--mx', (x * 100).toFixed(0) + '%'); c.style.setProperty('--my', (y * 100).toFixed(0) + '%');
      });
      c.addEventListener('focus', () => activar(t, true)); c.addEventListener('blur', () => activar(t, false));
      c.addEventListener('click', () => elegir(t));
      iniciarAnims(t);
      if (t.m.fases.length > 1 && !reducido()) R.timers.push(root.setInterval(() => { if (t.vis && !doc.hidden) ciclarFases(t); }, 3300));
    });

    // solo se animan las tarjetas visibles; en pantallas táctiles la tarjeta centrada se "despierta"
    if ('IntersectionObserver' in root) {
      R.io = new IntersectionObserver(es => es.forEach(en => {
        const t = tarjetas.find(x => x.card === en.target); if (!t) return;
        t.vis = en.isIntersecting; if (t.demo) t.demo.visible(t.vis); t.anims.forEach(a => { try { t.vis ? a.play() : a.pause(); } catch (e) {} });
        if (sinHover()) activar(t, en.intersectionRatio > .7 && !t.m.bloqueado);
      }), { root: track, threshold: [0, .7] });
      tarjetas.forEach(t => R.io.observe(t.card));
    }

    const onKey = e => {
      if (presentando()) return;   // Sumire está hablando: sus teclas (Enter/Esc) las maneja ella
      if (!R || R.root !== rootEl) return;
      if (R.panel) { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); cerrarPanel(); return; } if (e.key !== 'Tab') { e.stopImmediatePropagation(); if (e.key === 'Enter' || e.key === ' ') return; e.preventDefault(); return; } return; }
      e.stopImmediatePropagation();   // el juego no debe reaccionar a teclas mientras el selector está abierto
      const idx = tarjetas.findIndex(t => t.card === doc.activeElement);
      const ir = k => { const t = tarjetas[Math.max(0, Math.min(tarjetas.length - 1, k))]; t.card.focus({ preventScroll: true }); t.card.scrollIntoView({ behavior: reducido() ? 'auto' : 'smooth', inline: 'nearest', block: 'nearest' }); };
      if (e.key === 'ArrowRight') { e.preventDefault(); ir(idx < 0 ? 0 : idx + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); ir(idx < 0 ? 0 : idx - 1); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const cols = Math.max(1, parseInt(root.getComputedStyle(track).getPropertyValue('--cols'), 10) || 4); ir(idx < 0 ? 0 : idx + (e.key === 'ArrowDown' ? cols : -cols)); }
      else if (e.key === 'Home') { e.preventDefault(); ir(0); } else if (e.key === 'End') { e.preventDefault(); ir(tarjetas.length - 1); }
      else if ((e.key === 'Enter' || e.key === ' ') && idx >= 0) { e.preventDefault(); elegir(tarjetas[idx]); }
      else if (/^[1-9]$/.test(e.key) && tarjetas[+e.key - 1]) { e.preventDefault(); const t = tarjetas[+e.key - 1]; t.card.focus({ preventScroll: true }); elegir(t); }
      else if (e.key === 'Escape' && opts.cerrable) { e.preventDefault(); cerrar(); }
    };
    root.addEventListener('keydown', onKey, true);
    R.onKey = onKey;

    // al reabrir, se enfoca el mundo sugerido y se centra
    const foco = tarjetas[first >= 0 ? first : 0];
    setTimeout(() => { if (!R) return; try { foco.card.focus({ preventScroll: true }); foco.card.scrollIntoView({ inline: 'nearest', block: 'nearest' }); } catch (e) {} }, 60);
    if (root.NJ_PRECARGA && sig) root.NJ_PRECARGA.mundo(sig);   // baja en segundo plano el arte del próximo nivel
    R.raf = root.requestAnimationFrame(bucle);

    // ayuda para la primera visita de cada jugador
    const guiaKey = 'mw_guia_v1_' + pid; let vista = false; try { vista = root.localStorage.getItem(guiaKey) === '1'; } catch (e) {}
    if (!vista && perfil && root.SakuraPresentadora && root.SakuraPresentadora.decir) {
      // Sakura presentadora (engine/ui/presentadora.js): se marca como vista al terminar o al saltarla
      const marcar = () => { try { root.localStorage.setItem(guiaKey, '1'); } catch (e) {} };
      R.timers.push(root.setTimeout(() => {
        if (!R || root.SakuraPresentadora.abierta()) return;
        root.SakuraPresentadora.decir(root.SakuraPresentadora.guiones.mundos(perfil.nombre), { nombre: perfil.nombre, onfin: marcar });
      }, 700));
    } else if (!vista && perfil && !reducido()) {
      const objetivo = tarjetas[first >= 0 ? first : 0];
      const g = el('div', 'mw-guia', '👆 Toca un mundo para jugar.<br><small>¡Puedes elegir el que más te guste!</small>');
      objetivo.card.appendChild(g);
      const quitar = () => { g.classList.add('fuera'); setTimeout(() => g.remove(), 400); try { root.localStorage.setItem(guiaKey, '1'); } catch (e) {} };
      R.timers.push(root.setTimeout(quitar, 9000));
      track.addEventListener('pointerdown', quitar, { once: true }); rootEl.addEventListener('keydown', quitar, { once: true });
    }

    // sonido de hover solo después del arranque (evita el "tic" inicial) + sello con golpe y chispas
    setTimeout(() => { if (R) R.sonar = true; }, 900);
    tarjetas.forEach(t => { if (t.card.querySelector('.mw-sello.nuevo')) setTimeout(() => { if (!R) return; SND.sello(); chispas(t.card); }, 1050); });

    // lo que ya se vio con sello no vuelve a animarse
    const nuevosVistos = {}; items.forEach(it => { if (it.prog.estado === 'completado') nuevosVistos[it.mundo.id] = true; });
    if (perfil) guardarVisto(pid, nuevosVistos);
    return R;
  }

  function chispas(card) {
    if (reducido()) return; const s = card.querySelector('.mw-sello'); if (!s) return;
    const cb = card.getBoundingClientRect(), sb = s.getBoundingClientRect(), cx = sb.left + sb.width / 2 - cb.left, cy = sb.top + sb.height / 2 - cb.top;
    for (let i = 0; i < 16; i++) {
      const c = el('i', 'mw-chispa'), a = (i / 16) * Math.PI * 2 + Math.random() * .4, d = 38 + Math.random() * 46;
      c.style.left = cx + 'px'; c.style.top = cy + 'px'; c.style.setProperty('--cx', Math.cos(a) * d + 'px'); c.style.setProperty('--cy', Math.sin(a) * d + 'px');
      c.style.background = i % 3 ? '#ffe27a' : '#ff9d4a'; card.appendChild(c); setTimeout(() => c.remove(), 900);
    }
  }

  /** Texto corto con el avance del jugador, listo para pegar en WhatsApp o un correo. */
  function textoResumen(perfil) {
    const items = estado(perfil), jug = items.filter(x => !x.mundo.bloqueado && !x.mundo.fueraDeProgreso), hechos = jug.filter(x => x.prog.estado === 'completado');
    const rc = estadoRacha(perfil), res = resumenTablas(perfil), debil = tablaDebil(perfil);
    const L = ['📒 NINJA X — avance de ' + String((perfil && perfil.nombre) || 'jugador'), ''];
    L.push('🌍 Mundos terminados: ' + hechos.length + ' de ' + jug.length + (hechos.length ? ' (' + hechos.map(x => x.mundo.nombre).join(', ') + ')' : ''));
    L.push('🔥 Racha: ' + rc.dias + (rc.dias === 1 ? ' día' : ' días') + (rc.mejor > rc.dias ? ' (mejor: ' + rc.mejor + ')' : ''));
    const con = res.filter(x => x.estado !== 'sin_datos');
    if (con.length) {
      L.push('', '📊 Tablas:');
      con.forEach(x => L.push('  ×' + x.t + ': ' + Math.round(x.acc * 100) + '% de aciertos (' + x.a + ' bien, ' + x.e + ' mal) — ' + ({ dominada: 'dominada', casi: 'casi', practicar: 'a practicar' }[x.estado])));
      if (debil) L.push('', '🎯 Conviene reforzar la tabla del ' + debil.t + '.');
    } else L.push('', '📊 Todavía no hay respuestas registradas.');
    return L.join('\n');
  }
  function copiarTexto(txt) {
    const respaldo = () => { try { const t = doc.createElement('textarea'); t.value = txt; t.style.cssText = 'position:fixed;left:-9999px;top:0'; doc.body.appendChild(t); t.select(); const ok = doc.execCommand('copy'); t.remove(); return Promise.resolve(!!ok); } catch (e) { return Promise.resolve(false); } };
    if (root.navigator && root.navigator.clipboard && root.navigator.clipboard.writeText) return root.navigator.clipboard.writeText(txt).then(() => true, respaldo);
    return respaldo();
  }

  function abrirPanelTablas() {
    if (!R || R.panel || R.lanzando) return;
    const perfil = R.perfil, res = resumenTablas(perfil), debil = tablaDebil(perfil), hay = res.some(x => x.estado !== 'sin_datos');
    const NOM = { sin_datos: 'Sin practicar', practicar: 'A practicar', casi: 'Casi la dominas', dominada: '¡Dominada!' };
    const p = el('div', 'mw-panel'); p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Mis tablas');
    const caja = el('div', 'mw-panel-c');
    caja.appendChild(el('h3', '', '📊 MIS TABLAS'));
    const barras = el('div', 'mw-tbl');
    res.forEach(x => {
      const b = el('div', 'mw-tb ' + x.estado); b.title = x.t + ' × — ' + NOM[x.estado] + (x.n ? ' (' + x.a + ' bien, ' + x.e + ' mal)' : '');
      b.innerHTML = '<span class="mw-tb-p">' + (x.n >= 4 ? Math.round(x.acc * 100) + '%' : '') + '</span><div class="mw-tb-v"><i style="height:' + (x.n >= 4 ? Math.max(6, Math.round(x.acc * 100)) : 6) + '%"></i></div><b>×' + x.t + '</b>';
      barras.appendChild(b);
    });
    caja.appendChild(barras);
    const leyenda = el('div', 'mw-ley', '<span class="dominada">● Dominada</span><span class="casi">● Casi</span><span class="practicar">● A practicar</span><span class="sin_datos">● Sin datos</span>');
    caja.appendChild(leyenda);
    const msg = el('p', 'mw-panel-m');
    if (!hay) msg.textContent = 'Aún no hay datos. Juega La Senda del Aprendiz y aquí verás cómo vas en cada tabla.';
    else if (debil) msg.innerHTML = 'Te conviene reforzar la <b>tabla del ' + debil.t + '</b> (' + Math.round(debil.acc * 100) + '% de aciertos). La Senda del Aprendiz pone más preguntas de lo que más te cuesta.';
    else msg.textContent = '¡Muy bien! Dominas las tablas que has practicado. Sigue explorando mundos.';
    caja.appendChild(msg);
    const fila = el('div', 'mw-panel-b');
    const senda = R.tarjetas.find(t => t.m.id === 'senda');
    if (senda && (debil || !hay)) { const g = el('button', 'mw-go', hay ? '▶ PRACTICAR EN LA SENDA' : '▶ EMPEZAR EN LA SENDA'); g.type = 'button'; g.onclick = () => { cerrarPanel(); elegir(senda); }; fila.appendChild(g); }
    const cp = el('button', 'mw-go sec', '📋 COPIAR RESUMEN'); cp.type = 'button';
    cp.onclick = () => copiarTexto(textoResumen(perfil)).then(ok => { cp.textContent = ok ? '✔ ¡COPIADO!' : 'No se pudo copiar'; setTimeout(() => { cp.textContent = '📋 COPIAR RESUMEN'; }, 2200); });
    fila.appendChild(cp);
    const c = el('button', 'mw-go sec', 'CERRAR'); c.type = 'button'; c.onclick = cerrarPanel; fila.appendChild(c);
    caja.appendChild(fila);
    caja.appendChild(el('small', 'mw-panel-f', 'Cuenta tus respuestas en todos los mundos.'));
    p.appendChild(caja); p.addEventListener('click', e => { if (e.target === p) cerrarPanel(); });
    R.root.appendChild(p); R.panel = p; SND.mover();
    setTimeout(() => { const f = p.querySelector('button'); if (f) f.focus({ preventScroll: true }); }, 50);
  }
  function cerrarPanel() { if (!R || !R.panel) return; const p = R.panel; R.panel = null; p.classList.add('fuera'); setTimeout(() => p.remove(), 220); const t = R.tarjetas.find(x => x.card === R.ultimoFoco); if (t) t.card.focus({ preventScroll: true }); }

  function elegir(t) {
    if (!R || R.lanzando) return;
    if (t.m.bloqueado || t.p.estado === 'bloqueado') { SND.bloqueado(); t.card.animate([{ translate: '0' }, { translate: '-7px' }, { translate: '7px' }, { translate: '-4px' }, { translate: '0' }], { duration: 320 }); return; }
    R.lanzando = true; SND.elegir(); registrarPractica(R.perfil);
    try { root.sessionStorage.removeItem('ninja_abrir_mundos'); } catch (e) {}
    const rc = R.root.getBoundingClientRect(), b = t.card.getBoundingClientRect();
    const iris = R.root.querySelector('.mw-iris'); iris.style.setProperty('--ix', ((b.left + b.width / 2 - rc.left) / rc.width * 100).toFixed(1) + '%'); iris.style.setProperty('--iy', ((b.top + b.height / 2 - rc.top) / rc.height * 100).toFixed(1) + '%');
    iris.style.setProperty('--acc2', t.m.acento2); iris.querySelector('h2').textContent = t.m.nombre;
    t.card.classList.add('mw-elegida'); R.root.classList.add('mw-lanza');
    const perfil = R.perfil, opts = R.opts;
    try { if (perfil && root.Perfiles) root.Perfiles.actualizar(perfil.id, q => { q.mundos = q.mundos || {}; q.mundos.ultimo = t.m.id; }); } catch (e) {}
    const espera = reducido() ? 80 : (R.pro ? 800 : 1750);
    setTimeout(() => {
      const ir = () => {
      mostrarCarga(t.m.nombre, t.m.acento2);      // primero la pantalla de carga, luego se quita el selector: nunca se ve la elección de personaje
      cerrar(true);
      const f = opts.lanzar && opts.lanzar[t.m.id];
      const fresco = (perfil && root.Perfiles && root.Perfiles.obtener(perfil.id)) || perfil;
      if (f) { vigilarNivel(); try { f(fresco, t.m); } catch (e) { ocultarCarga(); throw e; } }
      else if (t.m.url) { if (root.PortalNivel) root.PortalNivel.preparar(t.m.nombre, t.m.acento2); root.location.href = t.m.url(fresco); }
      else ocultarCarga();
      };
      if (root.EscenasMundo) root.EscenasMundo.antes(t.m.id, perfil, ir); else ir();
    }, espera);
  }

  function quitarCarga() { if (LOAD) { LOAD.remove(); LOAD = null; } }

  // ---------- pantalla de carga del nivel ----------
  // Al elegir un mundo el selector se cierra, pero el nivel tarda en abrirse (otra página o scripts por descargar).
  // Sin esto se veía durante unos segundos la pantalla de elegir personaje, como si algo hubiera fallado.
  // Esta pantalla toma el relevo del iris SIN hueco y se queda hasta que el nivel esté listo (o la página cambie).
  let CARGANDO = null, VIGIA = 0;
  function estiloCarga() {
    if (doc.getElementById('mw-cargando-css')) return;
    const s = doc.createElement('style'); s.id = 'mw-cargando-css';
    s.textContent = '.mw-cargando{position:fixed;inset:0;z-index:100001;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center;color:#fff;' +
      'background:radial-gradient(circle,var(--acc2,#e0752d),#120826 75%);opacity:1;transition:opacity .45s ease;font-family:var(--nj-font-ui,system-ui,sans-serif)}' +
      '.mw-cargando.fuera{opacity:0;pointer-events:none}' +
      '.mw-cargando small{letter-spacing:.3em;color:#ffe27a;font-size:13px}' +
      '.mw-cargando h2{margin:0;font-family:var(--nj-font-brand,"Lilita One",sans-serif);font-weight:400;font-size:clamp(24px,6vh,46px);text-shadow:0 0 26px #000}' +
      '.mw-cargando .mw-cg{width:min(260px,56vw);height:7px;border-radius:9px;background:#0005;overflow:hidden}' +
      '.mw-cargando .mw-cg i{display:block;height:100%;width:40%;border-radius:9px;background:#fff;animation:mwCgVai 1.15s ease-in-out infinite}' +
      '.mw-cargando p{margin:4px 0 0;font-size:13px;opacity:.8}' +
      '@keyframes mwCgVai{0%{transform:translateX(-110%)}100%{transform:translateX(280%)}}' +
      '@media (prefers-reduced-motion:reduce){.mw-cargando .mw-cg i{animation:none;width:100%}}';
    doc.head.appendChild(s);
  }
  function mostrarCarga(nombre, acc2) {
    if (!doc) return;
    // Con el módulo del portal (engine/ui/portal-entrada.js) la carga es un portal violeta que sigue igual en la página del nivel.
    if (root.PortalNivel) { ocultarCarga(true); root.PortalNivel.mostrar({ nombre, acento: acc2, entrada: true }); CARGANDO = { portal: true }; return; }
    estiloCarga(); ocultarCarga(true);
    const o = el('div', 'mw-cargando', '<small>✦ CARGANDO NIVEL ✦</small><h2></h2><div class="mw-cg"><i></i></div><p>Preparando tu aventura…</p>');
    o.setAttribute('role', 'status'); o.setAttribute('aria-live', 'polite');
    if (acc2) o.style.setProperty('--acc2', acc2);
    o.querySelector('h2').textContent = nombre || '';
    doc.body.appendChild(o); CARGANDO = o;
  }
  function ocultarCarga(ya) {
    root.clearInterval(VIGIA); VIGIA = 0;
    const o = CARGANDO; if (!o) return; CARGANDO = null;
    if (o.portal) { if (root.PortalNivel) { if (ya) root.PortalNivel.quitar(); else root.PortalNivel.revelar(); } return; }
    if (ya) { o.remove(); return; }
    o.classList.add('fuera'); setTimeout(() => o.remove(), 500);
  }
  // Niveles que se abren en esta misma página: se quita sola cuando el nivel clásico ya está en pantalla (S2),
  // o cuando el lanzador avisa con CargaNivel.ocultar(). Tope de seguridad: 25 s.
  function vigilarNivel() {
    const t0 = Date.now(); root.clearInterval(VIGIA);
    VIGIA = root.setInterval(() => {
      if (!CARGANDO) { root.clearInterval(VIGIA); VIGIA = 0; return; }
      const s2 = doc.getElementById('S2'), listo = s2 && s2.classList.contains('on');
      if ((listo && Date.now() - t0 > 600) || Date.now() - t0 > 25000) ocultarCarga();
    }, 150);
  }
  if (typeof root.addEventListener === 'function') root.addEventListener('pageshow', e => { if (e.persisted) ocultarCarga(true); });
  root.CargaNivel = { mostrar: mostrarCarga, ocultar: () => setTimeout(ocultarCarga, 350), activa: () => !!CARGANDO };

  function cerrar(silencioso) {
    if (!R) { quitarCarga(); return; } const r = R; R = null;
    root.cancelAnimationFrame(r.raf); if (r.onKey) root.removeEventListener('keydown', r.onKey, true); r.timers.forEach(i => root.clearInterval(i)); if (r.io) r.io.disconnect();
    r.tarjetas.forEach(t => { t.anims.forEach(a => { try { a.cancel(); } catch (e) {} }); if (t.demo) t.demo.destruir(); });
    r.root.remove();
    if (!silencioso && r.opts.onCerrar) r.opts.onCerrar();
  }

  return { abrir, cerrar, estado, siguiente, estadoRacha, resumenTablas, tablaDebil, textoResumen, HEROES };
});
