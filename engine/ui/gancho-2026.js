/* Gancho para volver y para instalar — pastilla 🔥 en el menú + pergamino que se despliega con:
 *   · Racha de días (cuenta un día cuando el jugador REALMENTE practicó: sus aciertos/errores guardados subieron).
 *   · Tabla del día: su tabla más floja (con sus datos de maestría) o, si aún no hay datos, una tabla por fecha.
 *   · Novedad (un mundo nuevo, se muestra una vez por aparato) — se cambia en NOVEDAD_ID.
 *   · «Instalar el juego» (Chrome/Edge/Android: evento beforeinstallprompt; en iPhone ya lo avisa ios-fix.js).
 * Todo en localStorage (ninja_gancho_v1). Aditivo y a prueba de fallos: no toca la lógica del juego.
 * La lógica pura (racha, tabla del día) se prueba con node: tests/gancho.test.js */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.Gancho2026 = api; if (root.document) api.iniciar(root); }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  /* ► Mundo que se anuncia como «Nuevo». Cámbialo al id de tu mundo más reciente (ver engine/ui/mundos-registro.js). */
  var NOVEDAD_ID = 'shurikens';
  var KEY = 'ninja_gancho_v1';
  var DIA = 86400000;

  /* ---------------- lógica pura ---------------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function fecha(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function ayerDe(d) { var a = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1); return fecha(a); }
  function diaDelAno(d) { return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / DIA); }

  /** Cuánto ha practicado el perfil en total (aciertos + errores guardados, y los de la maestría por tabla). Solo se compara si SUBE. */
  function totalPractica(p) {
    if (!p) return 0;
    var s = p.estadisticas || {}, t = (s.aciertos | 0) + (s.errores | 0), m = p.maestria || {};
    Object.keys(m).forEach(function (k) { if (m[k]) t += (m[k].a | 0) + (m[k].e | 0); });
    return t;
  }
  /** Siguiente estado de la racha. entry = {racha, mejor, dia, total} | null. Nunca da crédito por práctica anterior a la primera visita. */
  function racha(entry, total, hoy, ayer) {
    if (!entry) return { racha: 0, mejor: 0, dia: null, total: total };
    var e = { racha: entry.racha | 0, mejor: entry.mejor | 0, dia: entry.dia || null, total: entry.total | 0 };
    if (total < e.total) { e.total = total; return e; }                  // perfil importado/reiniciado: solo se reajusta la base
    if (total > e.total) {
      if (e.dia !== hoy) { e.racha = (e.dia === ayer) ? e.racha + 1 : 1; e.dia = hoy; }
      e.mejor = Math.max(e.mejor, e.racha); e.total = total;
    }
    return e;
  }
  /** Estado para mostrar: 'hecha' (ya practicó hoy) | 'pendiente' (la racha sigue viva, falta hoy) | 'nueva' (sin racha). */
  function estadoRacha(entry, hoy, ayer) {
    if (!entry || !entry.dia) return { estado: 'nueva', dias: 0 };
    if (entry.dia === hoy) return { estado: 'hecha', dias: entry.racha | 0 };
    if (entry.dia === ayer) return { estado: 'pendiente', dias: entry.racha | 0 };
    return { estado: 'nueva', dias: 0 };
  }
  /** Tabla del día. Con datos (≥4 intentos): la de menor acierto que aún no está dominada (meta 85 %, igual que el selector de mundos).
   *  Sin datos: una tabla 2..9 según la fecha. Devuelve {t, pct, meta, n, origen: 'floja' | 'fecha' | 'repaso'}. */
  function tablaDelDia(maestria, d) {
    var m = maestria || {}, filas = [];
    for (var t = 2; t <= 9; t++) {
      var a = 0, e = 0;
      Object.keys(m).forEach(function (k) { var p = k.split('x'); if (+p[0] === t && m[k]) { a += m[k].a | 0; e += m[k].e | 0; } });
      var n = a + e; filas.push({ t: t, n: n, acc: n ? a / n : 0 });
    }
    var conDatos = filas.filter(function (f) { return f.n >= 4; });
    var flojas = conDatos.filter(function (f) { return f.acc < 0.85; }).sort(function (x, y) { return x.acc - y.acc || x.t - y.t; });
    if (flojas.length) return { t: flojas[0].t, pct: Math.round(flojas[0].acc * 100), meta: 85, n: flojas[0].n, origen: 'floja' };
    if (conDatos.length) { var r = conDatos.sort(function (x, y) { return x.acc - y.acc || x.t - y.t; })[0]; return { t: r.t, pct: Math.round(r.acc * 100), meta: 85, n: r.n, origen: 'repaso' }; }
    return { t: (diaDelAno(d) % 8) + 2, pct: 0, meta: 85, n: 0, origen: 'fecha' };
  }
  function mundoDeTabla(t) { return t >= 7 ? 'farolillos' : t >= 4 ? 'viaje' : 'senda'; }

  /* ---------------- interfaz ---------------- */
  function iniciar(w) {
    var doc = w.document, S0 = doc.getElementById('S0');
    if (!S0 || doc.getElementById('g26Pill')) return;
    var html = doc.documentElement;
    var reducir = !!(w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var st = leer(), deferred = null, abierto = false, tCierre = 0, ultTotal = -1;

    function leer() { try { var d = JSON.parse(w.localStorage.getItem(KEY) || 'null'); if (d && typeof d === 'object') { d.perfiles = d.perfiles || {}; d.aviso = d.aviso || {}; return d; } } catch (e) {} return { perfiles: {}, aviso: {}, novedad: null, instalar: null }; }
    function guardar() { try { w.localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
    function perfil() { try { return w.Perfiles && w.Perfiles.activo ? w.Perfiles.activo() : null; } catch (e) { return null; } }
    function mk(tag, cls, par, txt) { var e = doc.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; if (par) par.appendChild(e); return e; }
    function standalone() { try { return w.navigator.standalone === true || (w.matchMedia && (w.matchMedia('(display-mode: standalone)').matches || w.matchMedia('(display-mode: fullscreen)').matches)); } catch (e) { return false; } }
    function puedeInstalar() { return !!deferred && !standalone() && !(st.instalar && st.instalar.rechazo && Date.now() - st.instalar.rechazo < 14 * DIA); }
    function mundo(id) { try { return w.MundosRegistro && w.MundosRegistro.obtener ? w.MundosRegistro.obtener(id) : null; } catch (e) { return null; } }
    function hayNovedad() { return !!(NOVEDAD_ID && mundo(NOVEDAD_ID) && st.novedad !== NOVEDAD_ID); }

    /* --- racha: se actualiza cuando el jugador practicó --- */
    function actualizar() {
      var p = perfil(); if (!p || !p.id) return null;
      var hoy = new Date(), h = fecha(hoy), a = ayerDe(hoy), tot = totalPractica(p);
      var prev = st.perfiles[p.id] || null, sig = racha(prev, tot, h, a);
      if (!prev || JSON.stringify(prev) !== JSON.stringify(sig)) { st.perfiles[p.id] = sig; guardar(); }
      return { p: p, entry: sig, est: estadoRacha(sig, h, a), hoy: h };
    }

    /* --- pastilla --- */
    var pill = mk('button', 'g26-pill', S0); pill.id = 'g26Pill'; pill.type = 'button';
    pill.setAttribute('aria-expanded', 'false'); pill.setAttribute('aria-controls', 'g26Panel'); pill.setAttribute('aria-label', 'Tu racha y el reto del día');
    var ico = mk('img', 'g26-fuego', pill); ico.alt = ''; ico.src = 'assets/intro-2026/interfaz/icono_fuego.webp'; ico.draggable = false;
    var num = mk('span', 'g26-num', pill, '0'); var punto = mk('i', 'g26-punto', pill);

    /* --- pergamino --- */
    var panel = mk('div', 'g26-panel', S0); panel.id = 'g26Panel'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Tu aventura de hoy');
    mk('div', 'g26-rodillo', panel);
    var cuerpoW = mk('div', 'g26-cuerpoW', panel), cuerpo = mk('div', 'g26-cuerpo', cuerpoW);
    mk('div', 'g26-rodillo b', panel);

    function fila(par, clase) { var f = mk('div', 'g26-fila ' + (clase || ''), par); return f; }
    function dibujar() {
      cuerpo.textContent = '';
      var ctx = actualizar(), p = ctx && ctx.p;
      mk('div', 'g26-tit', cuerpo, p ? '¡Hola, ' + p.nombre + '!' : '¡Tu aventura de hoy!');
      /* racha */
      var f1 = fila(cuerpo, 'racha'); var im = mk('img', 'g26-fi', f1); im.alt = ''; im.src = ico.src;
      if (ctx && ctx.est.estado === 'hecha') im.src = 'assets/ui-2026/iconos/icono_regalo.webp';      /* racha del día cumplida: regalo (arte 2026) */
      var t1 = mk('div', 'g26-tx', f1);
      if (!ctx) { mk('b', null, t1, 'Racha de días'); mk('span', null, t1, 'Elige quién juega para guardar tu racha.'); }
      else if (ctx.est.estado === 'hecha') { mk('b', null, t1, '¡Racha de ' + ctx.est.dias + (ctx.est.dias === 1 ? ' día!' : ' días!')); mk('span', null, t1, 'Hoy ya practicaste. Tu mejor racha: ' + Math.max(ctx.entry.mejor, ctx.est.dias) + '.'); }
      else if (ctx.est.estado === 'pendiente') { mk('b', null, t1, 'Racha de ' + ctx.est.dias + (ctx.est.dias === 1 ? ' día' : ' días')); mk('span', null, t1, 'Juega hoy y llegas a ' + (ctx.est.dias + 1) + '. ¡No la pierdas!'); }
      else { mk('b', null, t1, 'Empieza tu racha'); mk('span', null, t1, 'Practica hoy y suma tu primer día.'); }
      /* tabla del día */
      var td = tablaDelDia(p ? p.maestria : null, new Date()), f2 = fila(cuerpo, 'tabla');
      var t2 = mk('div', 'g26-tx', f2);
      mk('b', null, t2, td.origen === 'fecha' ? 'Tabla del día: la del ' + td.t : td.origen === 'repaso' ? 'Repasa la tabla del ' + td.t : 'Tu reto: la tabla del ' + td.t);
      var barra = mk('div', 'g26-barra', t2), rel = mk('i', null, barra); rel.style.width = Math.min(100, Math.round(td.pct / td.meta * 100)) + '%';
      mk('span', null, t2, td.n ? 'Llevas ' + td.pct + '% de aciertos · meta ' + td.meta + '%' : '¡Juega para medir cuánto sabes de ella!');
      var mw = mundo(mundoDeTabla(td.t)); if (mw) mk('span', 'g26-sug', t2, 'Prueba: ' + mw.nombre);
      /* novedad */
      if (hayNovedad()) { var m = mundo(NOVEDAD_ID), f3 = fila(cuerpo, 'nuevo'), im3 = mk('img', 'g26-fi', f3); im3.alt = ''; im3.src = 'assets/intro-2026/interfaz/icono_pergamino.webp'; var t3 = mk('div', 'g26-tx', f3); mk('b', null, t3, '✨ Nuevo: ' + m.nombre); mk('span', null, t3, (m.nivel ? m.nivel.charAt(0) + m.nivel.slice(1).toLowerCase() + ' · ' : '') + 'ya puedes jugarlo.'); }
      /* instalar */
      if (puedeInstalar()) {
        var f4 = fila(cuerpo, 'instalar'), t4 = mk('div', 'g26-tx', f4); mk('b', null, t4, '📲 Instala el juego'); mk('span', null, t4, 'Ábrelo desde tu pantalla de inicio, a pantalla completa.');
        var bi = mk('button', 'g26-btn', f4, 'Instalar'); bi.type = 'button';
        bi.addEventListener('click', function () {
          var d = deferred; if (!d) return; deferred = null;
          try { d.prompt(); (d.userChoice || Promise.resolve({})).then(function (r) { if (!r || r.outcome !== 'accepted') { st.instalar = { rechazo: Date.now() }; guardar(); } dibujar(); refrescar(); }); } catch (e) {}
          dibujar(); refrescar();
        });
      }
      var cerrar = mk('button', 'g26-cerrar', cuerpo, 'Cerrar'); cerrar.type = 'button'; cerrar.setAttribute('aria-label', 'Cerrar'); cerrar.addEventListener('click', function () { cerrarPanel(); });
    }
    function refrescar() {
      var ctx = actualizar(), n = ctx ? ctx.est.dias : 0;
      num.textContent = String(n);
      pill.classList.toggle('apagada', !ctx || ctx.est.estado === 'nueva');
      pill.classList.toggle('urge', !!ctx && ctx.est.estado === 'pendiente');
      punto.style.display = (hayNovedad() || puedeInstalar()) ? 'block' : 'none';
    }

    function abrir(auto) {
      if (abierto) return; abierto = true; dibujar();
      panel.classList.add('abierto'); pill.setAttribute('aria-expanded', 'true');
      if (!st.aviso) st.aviso = {}; var p = perfil(); st.aviso[p && p.id ? p.id : 'invitado'] = fecha(new Date());
      if (hayNovedad()) st.novedad = NOVEDAD_ID;                      // se anuncia una sola vez por aparato
      guardar(); refrescar();
      clearTimeout(tCierre); if (auto) tCierre = setTimeout(cerrarPanel, 8500);
    }
    function cerrarPanel() { if (!abierto) return; abierto = false; clearTimeout(tCierre); panel.classList.remove('abierto'); pill.setAttribute('aria-expanded', 'false'); refrescar(); }

    pill.addEventListener('click', function () { abierto ? cerrarPanel() : abrir(false); });
    ['pointerenter', 'pointerdown', 'touchstart', 'focusin'].forEach(function (ev) { panel.addEventListener(ev, function () { clearTimeout(tCierre); }, { passive: true }); });
    doc.addEventListener('pointerdown', function (e) { if (abierto && e.target && e.target.closest && !e.target.closest('#g26Panel') && !e.target.closest('#g26Pill')) cerrarPanel(); }, true);
    w.addEventListener('keydown', function (e) { if (e.key === 'Escape') cerrarPanel(); });

    w.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; refrescar(); });
    w.addEventListener('appinstalled', function () { deferred = null; st.instalar = { instalada: true }; guardar(); if (abierto) dibujar(); refrescar(); });

    /* --- cuándo aparecer solo: una vez al día por jugador, cuando el menú está libre --- */
    function menuLibre() { var tm = doc.getElementById('tutorialModal'); return S0.classList.contains('on') && !doc.getElementById('n26') && !doc.getElementById('pfOverlay') && !(tm && tm.style.display.indexOf('flex') >= 0); }
    var libreDesde = 0;
    setInterval(function () {
      var libre = menuLibre();
      pill.style.visibility = libre ? 'visible' : 'hidden';
      if (!libre) { libreDesde = 0; if (abierto) cerrarPanel(); return; }
      if (!libreDesde) libreDesde = Date.now();
      var p = perfil(), id = p && p.id ? p.id : 'invitado', tot = totalPractica(p);
      if (tot !== ultTotal) { ultTotal = tot; refrescar(); if (abierto) dibujar(); }
      /* no se abre sola (tapaba el logo): el punto de la llama avisa que hay algo sin ver */
      var sinVer = !st.aviso || st.aviso[id] !== fecha(new Date());
      punto.style.display = (sinVer || hayNovedad() || puedeInstalar()) ? 'block' : 'none';
    }, 1000);
    w.addEventListener('introdone', function () { setTimeout(refrescar, 300); });
    refrescar();
  }

  return { racha: racha, estadoRacha: estadoRacha, tablaDelDia: tablaDelDia, totalPractica: totalPractica, mundoDeTabla: mundoDeTabla, fecha: fecha, ayerDe: ayerDe, iniciar: iniciar, NOVEDAD_ID: NOVEDAD_ID };
});
