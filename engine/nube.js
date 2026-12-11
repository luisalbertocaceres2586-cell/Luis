/* Nube — Ninja Multiplicación
 * Cuentas con apodo + clave y progreso guardado en una hoja de Google (Apps Script), para poder jugar desde
 * cualquier dispositivo sin depender solo de localStorage. NO se pide ningún dato personal: solo apodo y clave.
 *
 * Cómo funciona (sin tocar el resto del juego):
 *  - Se "fotografían" las claves de localStorage que son progreso (ver CLAVES / PREFIJOS) y se suben como un JSON.
 *  - Un gancho en Storage.setItem avisa cuando cambia alguna; se guarda en la nube 2,5 s después (con pausa).
 *  - Al abrir el juego con la sesión iniciada se compara con la nube y gana lo más reciente.
 *  - Al iniciar sesión en un dispositivo con progreso distinto al de la nube, se le pregunta al jugador cuál conservar.
 *  - La cuenta ES el jugador: el apodo es el nombre del perfil (perfil-ui.js lo crea y lo elige solo, sin pedir nombre).
 *    Solo se sincroniza el perfil de la cuenta (no los demás jugadores que haya en el mismo dispositivo).
 *  - Recuperar la clave: código de rescate (XXXX-XXXX-XXXX) que se muestra al crear la cuenta.
 *  - Clases y rankings: código de clase (lo da el docente) y rankings de la clase y de todos (solo apodo y puntaje).
 *
 * Funciona en navegador y en Node (para las pruebas: Nube.crear({ store, fetch })). */
(/** @param {any} root @param {(...deps: any[]) => any} factory */ function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Nube = factory();
})(typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const API_URL = 'https://script.google.com/macros/s/AKfycbw0F6vIsqJE63E764x3iuAp7YUUuqC3ldkqaj8wbkYmV7prh_rpO6Khw_JVWkkZS2t7/exec';
  const K_SESION = 'ninja_nube_sesion_v1';   // { nick, token } — solo identifica la sesión, no es progreso
  const K_TS = 'ninja_nube_ts_v1';
  const K_PERFILES = 'ninja_perfiles_v1';
  const K_CONFIG = 'ninja_nube_config_v1';   // datos del aviso de privacidad que manda el servidor (responsable, contacto, claves visibles)
  const K_CUENTA = 'ninja_nube_cuenta_v1';   // { clase: {codigo, nombre} | null, ranking: bool } — datos de la cuenta, no es progreso           // momento del último cambio local (para saber qué copia es más reciente)
  const global_ = typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : {};
  const versionLegal = () => (global_.Legal && global_.Legal.CONFIG && global_.Legal.CONFIG.version) || '1.0';
  const MAX_JSON = 45000;                    // mismo límite que el servidor (Code.gs)
  const NICK_RE = /^[A-Za-z0-9_]{3,16}$/;
  const CLAVE_MIN = 4;

  // Claves de localStorage que cuentan como progreso (las demás son preferencias del dispositivo: volumen, botones, etc.)
  const CLAVES = [
    'mpl_v10_sv',                 // partida guardada (fase, nivel, puntos)
    'mpl_v10_lb',                 // ranking local
    'ninja_mult_table_stats_v1',  // aciertos por tabla
    'ninja_mult_stars_v1',        // estrellas por nivel
    'ninja_perfiles_v1',          // perfiles, maestría y avance del nivel 1
    'ninja_achievements_v1',      // logros
    'ninja_repaso_v1',            // operaciones que más se fallan
    'n2cfg'                       // elecciones del nivel 2 (preferencia: se sincroniza pero no cuenta como "tener progreso")
  ];
  const PREFIJOS = ['n2_'];       // n2_<perfil>_cp, n2_<perfil>_tut… (checkpoints del nivel 2)
  const PREFS = ['n2cfg'];

  const esProgreso = k => CLAVES.indexOf(k) >= 0 || PREFIJOS.some(p => k.indexOf(p) === 0);
  // Mismo cálculo que Perfiles.idDe (perfiles.js): el id del perfil que corresponde a un apodo
  const perfilId = nick => String(nick || '').toLowerCase().replace(/[^a-z0-9áéíóúñü]+/g, '-');
  // Claves "n2_<jugador>_…" de OTROS jugadores del mismo dispositivo: no pertenecen a esta cuenta
  const deOtro = (k, id) => k.indexOf('n2_') === 0 && (!id || k.indexOf('n2_' + id + '_') !== 0);
  const esPref = k => PREFS.indexOf(k) >= 0;
  const estable = d => JSON.stringify(Object.keys(d || {}).sort().map(k => [k, d[k]]));

  const MENSAJES = {
    nick_invalido: 'El apodo debe tener de 3 a 16 letras, números o _ (sin espacios).',
    clave_corta: 'La clave debe tener al menos ' + CLAVE_MIN + ' caracteres.',
    nick_en_uso: 'Ese apodo ya está en uso. Prueba con otro.',
    credenciales: 'Apodo o clave incorrectos.',
    demasiados_intentos: 'Demasiados intentos. Espera 10 minutos y vuelve a probar.',
    sesion: 'Tu sesión terminó. Inicia sesión de nuevo.',
    ocupado: 'El servidor está muy ocupado ahora mismo (muchos jugadores a la vez). Espera unos segundos e inténtalo otra vez.',
    sin_consentimiento: 'Un adulto responsable debe leer el aviso de privacidad y autorizar la cuenta.',
    clase_invalida: 'Ese código de clase no existe o está desactivado. Pídeselo a tu profe.',
    sin_clase: 'Todavía no estás en ninguna clase.',
    codigo_invalido: 'Ese código de rescate no es correcto. Revisa que lo escribiste igual (letras y números).',
    sin_codigo: 'Esta cuenta aún no tiene código de rescate. Pídele a tu profe o a tus padres que te restablezcan la clave.',
    muy_grande: 'El progreso es demasiado grande para guardarlo en la nube.',
    red: 'No hay conexión con el servidor. Revisa tu internet e inténtalo otra vez.',
    error_servidor: 'El servidor tuvo un problema. Inténtalo en un momento.',
    accion_invalida: 'Respuesta inesperada del servidor.'
  };
  const mensajeDe = e => MENSAJES[e] || 'Algo salió mal. Inténtalo otra vez.';

  /** @param {{store:any, fetch:any, url?:string, now?:()=>number, espera?:number, maxEspera?:number, retardos?:number[], on?:any}} o */
  function crear(o) {
    const store = o.store, doFetch = o.fetch, url = o.url || API_URL;
    const ahora = o.now || Date.now, on = o.on || {};
    // Guardar: espera a que el niño deje de jugar un momento (6 s), pero nunca más de 30 s seguidos sin guardar.
    // Menos escrituras = el servidor aguanta una clase entera a la vez.
    const espera = o.espera == null ? 6000 : o.espera, maxEspera = o.maxEspera == null ? 30000 : o.maxEspera;
    const retardos = o.retardos || [900, 2200];
    let aplicando = false, timer = null, primerCambio = 0, ultimoEnviado = null, ultimoVisto = null, guardando = false, otraVez = false, conflicto = null;

    /* ───────── almacenamiento ───────── */
    const parsear = t => { try { return JSON.parse(t); } catch (e) { return null; } };
    function leerPerfiles() {
      const d = parsear(store.getItem(K_PERFILES));
      return d && d.v === 1 && d.perfiles && typeof d.perfiles === 'object' ? d : { v: 1, activo: null, perfiles: {} };
    }
    // De la lista de jugadores del dispositivo solo viaja el de esta cuenta
    function soloPerfil(raw, id) {
      const d = parsear(raw);
      return d && d.perfiles && d.perfiles[id] ? JSON.stringify({ v: 1, activo: id, perfiles: { [id]: d.perfiles[id] } }) : null;
    }
    function leerDatos(nick) {
      const id = nick ? perfilId(nick) : null, d = {};
      for (let i = 0; i < store.length; i++) {
        const k = store.key(i);
        if (!k || !esProgreso(k) || deOtro(k, id)) continue;
        const v = store.getItem(k); if (v == null) continue;
        if (k === K_PERFILES) { const uno = id ? soloPerfil(v, id) : null; if (uno) d[k] = uno; continue; }
        d[k] = v;
      }
      return d;
    }
    const nickActual = () => { const s = sesion(); return s ? s.nick : null; };

    /* datos de la cuenta que manda el servidor (clase y si aparece en los rankings) */
    function cuenta() {
      try { const c = JSON.parse(store.getItem(K_CUENTA) || 'null'); if (c && typeof c === 'object') return { clase: c.clase || null, ranking: c.ranking !== false }; } catch (e) {}
      return { clase: null, ranking: true };
    }
    function guardarCuenta(c) {
      if (!c || typeof c !== 'object') return;
      try { store.setItem(K_CUENTA, JSON.stringify({ clase: c.clase && c.clase.codigo ? { codigo: String(c.clase.codigo), nombre: String(c.clase.nombre || '') } : null, ranking: c.ranking !== false })); } catch (e) {}
    }
    const tieneProgreso = d => Object.keys(d || {}).some(k => !esPref(k));
    function snapshot(nick) { return { v: 1, ts: Number(store.getItem(K_TS)) || 0, datos: leerDatos(nick || nickActual()) }; }
    function normalizar(p) {
      if (p && typeof p === 'object' && p.datos && typeof p.datos === 'object') return { v: 1, ts: Number(p.ts) || 0, datos: p.datos };
      return { v: 1, ts: 0, datos: {} };
    }
    // La copia de la nube reemplaza lo de esta cuenta; los demás jugadores del dispositivo no se tocan.
    function aplicar(snap, nick) {
      nick = nick || nickActual(); const id = perfilId(nick);
      aplicando = true;
      try {
        Object.keys(leerDatos(nick)).forEach(k => { if (k !== K_PERFILES) store.removeItem(k); });
        const loc = leerPerfiles(), habia = !!loc.perfiles[id];
        delete loc.perfiles[id];
        const datos = snap.datos || {};
        Object.keys(datos).forEach(k => {
          if (!esProgreso(k) || typeof datos[k] !== 'string' || deOtro(k, id)) return;
          if (k === K_PERFILES) { const inc = parsear(datos[k]); if (inc && inc.perfiles && inc.perfiles[id]) loc.perfiles[id] = inc.perfiles[id]; }
          else store.setItem(k, datos[k]);
        });
        if (loc.perfiles[id]) loc.activo = id; else if (loc.activo === id) loc.activo = null;
        if (habia || loc.perfiles[id]) store.setItem(K_PERFILES, JSON.stringify(loc));
        store.setItem(K_TS, String(snap.ts || ahora()));
        ultimoEnviado = ultimoVisto = estable(leerDatos(nick));
      } finally { aplicando = false; }
    }
    function borrarLocal(nick) {
      nick = nick || nickActual(); const id = perfilId(nick);
      aplicando = true;
      try {
        Object.keys(leerDatos(nick)).forEach(k => { if (k !== K_PERFILES) store.removeItem(k); });
        const loc = leerPerfiles();
        if (loc.perfiles[id]) { delete loc.perfiles[id]; if (loc.activo === id) loc.activo = null; store.setItem(K_PERFILES, JSON.stringify(loc)); }
        store.removeItem(K_TS); ultimoEnviado = ultimoVisto = null;
      } finally { aplicando = false; }
    }

    /* ───────── sesión ───────── */
    function sesion() {
      try { const s = JSON.parse(store.getItem(K_SESION) || 'null'); return s && s.nick && s.token ? s : null; } catch (e) { return null; }
    }
    function ponerSesion(s) { try { s ? store.setItem(K_SESION, JSON.stringify(s)) : store.removeItem(K_SESION); } catch (e) {} }

    /* ───────── red ───────── */
    // Sin cabeceras personalizadas (el cuerpo va como text/plain): así Apps Script no exige CORS preflight.
    async function llamar(accion, datos, opc) {
      const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const t = ctl ? setTimeout(() => ctl.abort(), 20000) : null;
      try {
        const r = await doFetch(url, {
          method: 'POST', body: JSON.stringify(Object.assign({ action: accion }, datos || {})),
          signal: ctl ? ctl.signal : undefined, keepalive: !!(opc && opc.keepalive)
        });
        const j = await r.json();
        return j && typeof j === 'object' ? j : { ok: false, error: 'error_servidor' };
      } catch (e) { return { ok: false, error: 'red' }; }
      finally { if (t) clearTimeout(t); }
    }
    // Acciones que se pueden repetir sin riesgo si falla la conexión. 'ocupado' (el servidor no llegó a hacer nada)
    // se reintenta siempre; 'red' y 'error_servidor' solo en estas, para no crear dos cuentas ni cambiar dos veces una clave.
    const REPETIBLES = { check: 1, checkclass: 1, config: 1, load: 1, save: 1, top: 1, setranking: 1, joinclass: 1, login: 1 };
    const pausa = ms => new Promise(r => setTimeout(r, ms));
    async function api(accion, datos, opc) {
      let r;
      for (let intento = 0; ; intento++) {
        r = await llamar(accion, datos, opc);
        const transitorio = r.error === 'ocupado' || ((r.error === 'red' || r.error === 'error_servidor') && REPETIBLES[accion]);
        if (r.ok || !transitorio || (opc && opc.keepalive) || intento >= retardos.length) return r;
        // espera creciente + un poco de azar, para que 30 niños no reintenten todos en el mismo instante
        await pausa(retardos[intento] + (o.retardos ? 0 : Math.random() * 600));
      }
    }

    /* datos del aviso de privacidad (responsable, contacto, si el administrador puede ver las claves) */
    function config() {
      try { const c = JSON.parse(store.getItem(K_CONFIG) || 'null'); if (c && typeof c === 'object') return c; } catch (e) {}
      return {};
    }
    async function cargarConfig() {
      const r = await api('config', {});
      if (!r || !r.ok) return config();
      const c = { responsable: String(r.responsable || ''), contacto: String(r.contacto || ''), clavesVisibles: r.clavesVisibles !== false, exigeConsentimiento: r.exigeConsentimiento !== false, versionLegal: String(r.versionLegal || '') };
      try { store.setItem(K_CONFIG, JSON.stringify(c)); } catch (e) {}
      return c;
    }

    /* ───────── cuentas ───────── */
    async function disponible(nick) {
      nick = String(nick || '').trim();
      if (!NICK_RE.test(nick)) return { ok: false, error: 'nick_invalido' };
      return api('check', { nick });
    }
    const avisarSesion = motivo => { if (on.sesion) { try { on.sesion(nickActual(), motivo); } catch (e) {} } };
    function caducar() { ponerSesion(null); if (on.sesionExpirada) on.sesionExpirada(); avisarSesion('expirada'); }

    async function registrar(nick, clave, clase, consentimiento) {
      nick = String(nick || '').trim(); clave = String(clave || ''); clase = String(clase || '').trim();
      if (!NICK_RE.test(nick)) return { ok: false, error: 'nick_invalido' };
      if (clave.length < CLAVE_MIN) return { ok: false, error: 'clave_corta' };
      if (!Number(store.getItem(K_TS))) store.setItem(K_TS, String(ahora()));
      const snap = snapshot(nick);
      const r = await api('register', { nick, pass: clave, progress: snap, clase, consentimiento: { aceptado: !!(consentimiento && consentimiento.aceptado), version: versionLegal() } });
      if (r.ok) { ponerSesion({ nick, token: r.token }); guardarCuenta(r.cuenta || { clase: null, ranking: true }); ultimoEnviado = ultimoVisto = estable(snap.datos); avisarSesion('entrar'); }
      return r;
    }
    // Lo que sigue a un inicio de sesión correcto (con clave o con código de rescate)
    async function tras(nick, r) {
      if (r.nick && NICK_RE.test(String(r.nick))) nick = String(r.nick);   // el apodo tal como se registró (mayúsculas incluidas)
      ponerSesion({ nick, token: r.token });
      guardarCuenta(r.cuenta || { clase: null, ranking: true });
      const nube = normalizar(r.progress), local = snapshot(nick);
      const nubeTiene = tieneProgreso(nube.datos), localTiene = tieneProgreso(local.datos);
      /** @type {any} */ let res;
      if (!nubeTiene) {
        if (localTiene) { await guardarYa({ force: true }); res = { ok: true, accion: 'subido' }; }
        else res = { ok: true, accion: 'nada' };
      } else if (estable(nube.datos) === estable(local.datos)) { ultimoEnviado = ultimoVisto = estable(local.datos); res = { ok: true, accion: 'nada' }; }   // ya estaba igual: no hay que recargar
      else if (!localTiene) { aplicar(nube, nick); res = { ok: true, accion: 'cargado' }; }
      else { conflicto = nube; return { ok: true, accion: 'conflicto', nube, local }; }   // la sesión se anuncia al resolverlo
      avisarSesion('entrar');
      return res;
    }
    /** Devuelve { ok, accion: 'cargado' | 'subido' | 'nada' | 'conflicto', tieneRescate } */
    async function entrar(nick, clave) {
      nick = String(nick || '').trim(); clave = String(clave || '');
      if (!NICK_RE.test(nick)) return { ok: false, error: 'nick_invalido' };
      const r = await api('login', { nick, pass: clave });
      if (!r.ok) return r;
      const res = await tras(nick, r); res.tieneRescate = r.tieneRescate !== false; return res;
    }
    /** Olvidó la clave: con el código de rescate crea una nueva y entra. Devuelve además `rescate` (código NUEVO). */
    async function recuperar(nick, codigo, nueva) {
      nick = String(nick || '').trim(); nueva = String(nueva || '');
      if (!NICK_RE.test(nick)) return { ok: false, error: 'nick_invalido' };
      if (nueva.length < CLAVE_MIN) return { ok: false, error: 'clave_corta' };
      if (!String(codigo || '').trim()) return { ok: false, error: 'codigo_invalido' };
      const r = await api('recover', { nick, codigo: String(codigo), newpass: nueva });
      if (!r.ok) return r;
      const res = await tras(nick, r); res.rescate = r.rescate; res.tieneRescate = true; return res;
    }
    async function cambiarClave(actual, nueva) {
      const s = sesion(); if (!s) return { ok: false, error: 'sesion' };
      if (String(nueva || '').length < CLAVE_MIN) return { ok: false, error: 'clave_corta' };
      const r = await api('changepass', { nick: s.nick, token: s.token, pass: String(actual || ''), newpass: String(nueva) });
      if (!r.ok && r.error === 'sesion') caducar();
      return r;
    }
    /** Genera un código de rescate nuevo (reemplaza al anterior). Pide la clave actual. */
    async function nuevoCodigo(actual) {
      const s = sesion(); if (!s) return { ok: false, error: 'sesion' };
      const r = await api('newrescue', { nick: s.nick, token: s.token, pass: String(actual || '') });
      if (!r.ok && r.error === 'sesion') caducar();
      return r;
    }
    /** Elimina la cuenta y todo su progreso de la nube (pide la clave) y limpia este dispositivo. */
    async function borrarCuenta(clave) {
      const s = sesion(); if (!s) return { ok: false, error: 'sesion' };
      const r = await api('delete', { nick: s.nick, pass: String(clave || '') });
      if (r.ok) { await salir({ borrarLocal: true }); }
      return r;
    }
    /** ¿Existe y está activo este código de clase? → { ok, valid, nombre } (para mostrar el nombre al escribirlo) */
    async function verificarClase(codigo) {
      codigo = String(codigo || '').trim();
      if (!codigo) return { ok: true, valid: false, nombre: '' };
      return api('checkclass', { codigo });
    }
    /** Unirse a una clase con su código. Código vacío = salir de la clase. */
    async function unirseClase(codigo) {
      const s = sesion(); if (!s) return { ok: false, error: 'sesion' };
      const r = await api('joinclass', { nick: s.nick, token: s.token, codigo: String(codigo || '').trim() });
      if (r.ok) guardarCuenta(r.cuenta); else if (r.error === 'sesion') caducar();
      return r;
    }
    /** Aparecer (true) o no (false) en los rankings. */
    async function verEnRanking(visible) {
      const s = sesion(); if (!s) return { ok: false, error: 'sesion' };
      const r = await api('setranking', { nick: s.nick, token: s.token, visible: !!visible });
      if (r.ok) guardarCuenta(r.cuenta); else if (r.error === 'sesion') caducar();
      return r;
    }
    /** Ranking de 'clase' o de 'todos'. Antes sube el avance pendiente para que el puntaje propio esté al día. */
    async function ranking(ambito, limite) {
      const s = sesion(); if (!s) return { ok: false, error: 'sesion' };
      await guardarYa();
      const r = await api('top', { nick: s.nick, token: s.token, ambito: ambito === 'clase' ? 'clase' : 'todos', limite: limite || 10 });
      if (!r.ok && r.error === 'sesion') caducar();
      return r;
    }
    /** Resuelve el conflicto de entrar(): 'nube' (usar lo de la nube) o 'local' (usar lo de este dispositivo). */
    async function resolver(eleccion) {
      const nube = conflicto; conflicto = null;
      if (eleccion === 'nube' && nube) { aplicar(nube); avisarSesion('entrar'); return { ok: true, accion: 'cargado' }; }
      store.setItem(K_TS, String(ahora()));
      await guardarYa({ force: true });
      avisarSesion('entrar');
      return { ok: true, accion: 'subido' };
    }
    async function salir(opc) {
      if (timer) { clearTimeout(timer); timer = null; }
      const nick = nickActual();
      ponerSesion(null); conflicto = null; try { store.removeItem(K_CUENTA); } catch (e) {}
      if (opc && opc.borrarLocal) borrarLocal(nick);
      avisarSesion('salir');
    }

    /* ───────── guardado ───────── */
    function cambio(clave) {
      if (aplicando || !esProgreso(clave)) return;
      const nick = nickActual();
      if (nick) {
        // Solo cuenta como cambio si cambió algo de ESTA cuenta (no los demás jugadores del dispositivo)
        if (deOtro(clave, perfilId(nick))) return;
        const foto = estable(leerDatos(nick));
        if (foto === ultimoVisto) return;
        ultimoVisto = foto;
      }
      try { store.setItem(K_TS, String(ahora())); } catch (e) {}
      if (!nick) return;
      if (timer) clearTimeout(timer);
      const t = Date.now();
      if (!primerCambio) primerCambio = t;
      timer = setTimeout(() => { guardarYa(); }, Math.max(0, Math.min(espera, maxEspera - (t - primerCambio))));
    }
    async function guardarYa(opc) {
      opc = opc || {};
      if (timer) { clearTimeout(timer); timer = null; }
      primerCambio = 0;
      const s = sesion();
      if (!s) return { ok: false, error: 'sin_sesion' };
      if (guardando) { otraVez = true; return { ok: true, enCurso: true }; }
      const snap = snapshot(), clave = estable(snap.datos);
      if (!opc.force && clave === ultimoEnviado) return { ok: true, igual: true };
      if (JSON.stringify(snap).length > MAX_JSON) { if (on.estado) on.estado('muy_grande'); return { ok: false, error: 'muy_grande' }; }
      guardando = true; if (on.estado) on.estado('guardando');
      let r;
      try { r = await api('save', { nick: s.nick, token: s.token, progress: snap }, { keepalive: !!opc.keepalive }); }
      finally { guardando = false; }
      if (r.ok) { ultimoEnviado = clave; if (on.estado) on.estado('guardado', ahora()); }
      else if (r.error === 'sesion') caducar();
      else if (on.estado) on.estado('error', r.error);
      if (otraVez) { otraVez = false; guardarYa(); }
      return r;
    }
    /** Al abrir el juego con sesión: gana la copia más reciente (por fecha del último cambio). */
    async function sincronizarAlAbrir() {
      const s = sesion();
      if (!s) return { ok: true, accion: 'sin_sesion' };
      const r = await api('load', { nick: s.nick, token: s.token });
      if (!r.ok) {
        if (r.error === 'sesion') caducar();
        return { ok: false, error: r.error };
      }
      if (r.cuenta) guardarCuenta(r.cuenta);
      const nube = normalizar(r.progress), local = snapshot(s.nick);
      ultimoEnviado = estable(nube.datos);
      if (estable(nube.datos) === estable(local.datos)) return { ok: true, accion: 'nada' };
      if (tieneProgreso(nube.datos) && nube.ts > local.ts) { aplicar(nube, s.nick); return { ok: true, accion: 'cargado' }; }
      await guardarYa({ force: true });
      return { ok: true, accion: 'subido' };
    }

    ultimoVisto = nickActual() ? estable(leerDatos(nickActual())) : null;
    return {
      snapshot, aplicar, sesion, cuenta, disponible, registrar, entrar, recuperar, cambiarClave, nuevoCodigo, borrarCuenta, verificarClase, unirseClase, verEnRanking, ranking, resolver, salir,
      cambio, guardarYa, sincronizarAlAbrir, config, cargarConfig, get pendiente() { return !!timer; }
    };
  }

  /* ═════════════════════════ Navegador: gancho + interfaz ═════════════════════════ */
  const oyentes = [];   // perfil-ui.js se suscribe para crear/elegir el jugador de la cuenta (ver Nube.alCambiarSesion)
  function nickGuardado() {
    try { const s = JSON.parse(localStorage.getItem(K_SESION) || 'null'); return s && s.nick && s.token ? s.nick : null; } catch (e) { return null; }
  }

  function iniciarNavegador() {
    let ls; try { ls = window.localStorage; ls.length; } catch (e) { return null; }   // almacenamiento bloqueado
    if (!window.fetch) return null;

    const ui = { estado: 'inactivo', hora: 0, sinRescate: false, listeners: [] };
    const avisar = () => ui.listeners.forEach(f => { try { f(); } catch (e) {} });
    const n = crear({
      store: ls, fetch: window.fetch.bind(window),
      on: {
        estado: (e, h) => { ui.estado = e; if (h) ui.hora = typeof h === 'number' ? h : ui.hora; avisar(); },
        sesionExpirada: () => { ui.estado = 'expirada'; avisar(); },
        sesion: (nick, motivo) => { oyentes.forEach(f => { try { f(nick, motivo); } catch (e) {} }); avisar(); }
      }
    });

    // Gancho: avisa cuando el juego escribe una clave de progreso (sin modificar el resto del código)
    const P = Storage.prototype, setO = P.setItem, remO = P.removeItem;
    P.setItem = function (k) { const r = setO.apply(this, arguments); try { if (this === ls) n.cambio(String(k)); } catch (e) {} return r; };
    P.removeItem = function (k) { const r = remO.apply(this, arguments); try { if (this === ls) n.cambio(String(k)); } catch (e) {} return r; };

    // Guardar al salir / ocultar la pestaña
    const volcar = () => { if (n.sesion() && n.pendiente) n.guardarYa({ keepalive: true }); };
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') volcar(); });
    window.addEventListener('pagehide', volcar);
    window.addEventListener('online', () => { if (n.sesion()) n.guardarYa(); });

    // Al abrir: traer lo más reciente de la nube (y recargar una vez si cambió)
    const recargar = () => {
      let t = 0; try { t = Number(sessionStorage.getItem('ninja_nube_rl')) || 0; } catch (e) {}
      if (Date.now() - t < 20000) return;
      try { sessionStorage.setItem('ninja_nube_rl', String(Date.now())); } catch (e) {}
      aviso('☁️ Progreso actualizado desde la nube');
      setTimeout(() => location.reload(), 1200);
    };
    // Un pequeño retraso al azar evita que toda una clase pida lo mismo en el mismo segundo al empezar.
    if (n.sesion()) setTimeout(() => { n.sincronizarAlAbrir().then(r => { if (r && r.accion === 'cargado') recargar(); avisar(); }); }, Math.random() * 1500);

    if (!window.NUBE_SIN_UI) montarUI(n, ui, recargar);
    return n;
  }

  /* ───────── interfaz ───────── */
  let toastEl = null, toastT = null;
  function aviso(txt) {
    if (!document.body) return;
    if (!toastEl) { toastEl = el('div', { className: 'nb-toast', role: 'status' }); document.body.appendChild(toastEl); }
    toastEl.textContent = txt; toastEl.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 3000);
  }
  function el(tag, props, hijos) {
    const e = document.createElement(tag);
    Object.keys(props || {}).forEach(k => {
      if (k === 'ariaLabel') e.setAttribute('aria-label', props[k]);
      else if (k === 'style') e.style.cssText = props[k];
      else e[k] = props[k];
    });
    (hijos || []).forEach(h => e.appendChild(typeof h === 'string' ? document.createTextNode(h) : h));
    return e;
  }

  const CSS = '' +
    '.nb-btn{position:fixed;left:10px;bottom:10px;z-index:99990;width:46px;height:46px;border-radius:50%;border:2px solid rgba(255,255,255,.35);background:rgba(20,24,60,.85);color:#fff;font-size:22px;cursor:pointer}' +
    '.nb-btn[data-e="guardado"],.nb-btn[data-e="guardando"]{border-color:#4ade80}.nb-btn[data-e="error"],.nb-btn[data-e="expirada"],.nb-btn[data-e="muy_grande"]{border-color:#fb923c}' +
    '.m26-d[data-nube] .m26-i{position:relative}.m26-d[data-nube][data-e="guardado"] .m26-i:after,.m26-d[data-nube][data-e="guardando"] .m26-i:after{content:"";position:absolute;right:-4px;bottom:-2px;width:9px;height:9px;border-radius:50%;background:#4ade80;border:1px solid #0b1030}' +
    '.m26-d[data-nube][data-e="error"] .m26-i:after,.m26-d[data-nube][data-e="expirada"] .m26-i:after,.m26-d[data-nube][data-e="muy_grande"] .m26-i:after{content:"";position:absolute;right:-4px;bottom:-2px;width:9px;height:9px;border-radius:50%;background:#fb923c;border:1px solid #0b1030}' +
    '.nb-ov{position:fixed;inset:0;z-index:2147483000;background:rgba(3,5,20,.78);display:flex;align-items:center;justify-content:center;padding:12px;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}' +
    '.nb-box{width:min(380px,100%);max-height:94vh;overflow:auto;background:#12163a;color:#eef;border:2px solid #5b6cff;border-radius:16px;padding:18px;box-shadow:0 10px 40px rgba(0,0,0,.6)}' +
    '.nb-box h2{margin:0 0 6px;font-size:20px}.nb-box p{margin:6px 0;font-size:14px;line-height:1.4;color:#cfd4ff}' +
    '.nb-tabs{display:flex;gap:6px;margin:10px 0}.nb-tabs button{flex:1;padding:9px;border-radius:10px;border:1px solid #444b9a;background:#1b2050;color:#cfd4ff;font-size:14px;cursor:pointer}.nb-tabs button.on{background:#5b6cff;color:#fff;border-color:#5b6cff}' +
    '.nb-box label{display:block;margin:10px 0 4px;font-size:13px;color:#aab}.nb-box input{width:100%;box-sizing:border-box;padding:11px;border-radius:10px;border:1px solid #444b9a;background:#0b0e2a;color:#fff;font-size:16px}' +
    '.nb-row{display:flex;gap:6px}.nb-row input{flex:1}.nb-row button{padding:0 12px}' +
    '.nb-go,.nb-sec{margin-top:12px;width:100%;padding:12px;border-radius:12px;border:0;font-size:16px;font-weight:700;cursor:pointer}.nb-go{background:#22c55e;color:#04130a}.nb-sec{background:#252a63;color:#eef}.nb-go:disabled,.nb-sec:disabled{opacity:.55;cursor:default}' +
    '.nb-rk{display:flex;align-items:center;gap:8px;padding:7px 10px;border-radius:10px;background:#0b0e2a;margin:4px 0;font-size:15px}.nb-rk.yo{background:#2b3190;border:1px solid #8fa0ff}.nb-rk .p{width:38px;text-align:center;font-weight:700;color:#ffe27a}.nb-rk .n{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.nb-rk .s{font-weight:700;color:#86efac}' +
    '.nb-box .nb-chk{display:flex;gap:8px;align-items:center;margin-top:14px;font-size:13px;color:#cfd4ff}.nb-box .nb-chk input{width:auto}' +
    '.nb-link{display:block;margin:12px auto 0;background:none;border:0;color:#9fb0ff;font-size:14px;text-decoration:underline;cursor:pointer}' +
    '.nb-code{margin:12px 0;padding:14px 8px;text-align:center;font:700 24px ui-monospace,Menlo,Consolas,monospace;letter-spacing:2px;color:#ffe27a;background:#0b0e2a;border:2px dashed #f6c768;border-radius:12px;user-select:all;word-break:break-all}' +
    '.nb-warn{margin:10px 0;padding:9px 11px;border-left:4px solid #fb923c;background:rgba(251,146,60,.12);border-radius:6px;font-size:13px;color:#ffd9b0}' +
    '.nb-msg{min-height:18px;margin-top:8px;font-size:13px}.nb-msg.bad{color:#ff8a8a}.nb-msg.ok{color:#86efac}.nb-msg.mid{color:#cfd4ff}' +
    '.nb-close{float:right;background:none;border:0;color:#aab;font-size:22px;cursor:pointer;line-height:1}' +
    '.nb-toast{position:fixed;left:50%;bottom:70px;transform:translateX(-50%) translateY(20px);opacity:0;z-index:2147483001;background:#12163a;color:#fff;border:1px solid #5b6cff;border-radius:12px;padding:10px 16px;font:14px system-ui,sans-serif;pointer-events:none;transition:.3s}.nb-toast.on{opacity:1;transform:translateX(-50%)}';

  function montarUI(n, ui, recargar) {
    const st = el('style', {}); st.textContent = CSS; document.head.appendChild(st);

    /* botón: dentro del dock del menú principal si existe; si no, flotante */
    const btn = el('button', { type: 'button', title: 'Cuenta y nube', ariaLabel: 'Cuenta y nube' });
    btn.dataset.nube = '1';
    let rotulo = null;
    const poner = (dock) => {
      if (dock) { btn.className = 'm26-d'; btn.innerHTML = '<i class="m26-i">☁️</i><span class="m26-l">Cuenta</span>'; rotulo = btn.querySelector('.m26-l'); dock.insertBefore(btn, dock.lastElementChild); }
      else { btn.className = 'nb-btn'; btn.textContent = '☁️'; document.body.appendChild(btn); }
      pintarBoton();
    };
    let intentos = 0;
    (function buscar() {
      const dock = document.querySelector('.m26-dock');
      if (dock || ++intentos > 12) return poner(dock);
      setTimeout(buscar, 400);
    })();
    function pintarBoton() {
      const s = n.sesion();
      btn.dataset.e = s ? ui.estado : 'inactivo';
      if (rotulo) rotulo.textContent = s ? s.nick.slice(0, 9) : 'Cuenta';
    }
    ui.listeners.push(pintarBoton); pintarBoton();
    btn.addEventListener('click', abrir);

    function abrir() {
      if (document.querySelector('.nb-ov')) return;
      const ov = el('div', { className: 'nb-ov' }), box = el('div', { className: 'nb-box', role: 'dialog' });
      ov.appendChild(box); document.body.appendChild(ov);
      let refrescar = () => {}, fijo = false;          // fijo: no se cierra tocando fuera (pantalla del código de rescate)
      const cerrar = () => { ui.listeners = ui.listeners.filter(f => f !== refrescar); ov.remove(); };
      ov.addEventListener('click', e => { if (e.target === ov && !fijo) cerrar(); });
      const pintar = (fn) => { ui.listeners = ui.listeners.filter(f => f !== refrescar); fijo = false; box.textContent = ''; refrescar = fn() || (() => {}); ui.listeners.push(refrescar); };
      const cab = (t, sinCerrar) => {
        const h = [el('h2', { textContent: t })];
        if (!sinCerrar) h.unshift(el('button', { className: 'nb-close', type: 'button', textContent: '×', ariaLabel: 'Cerrar', onclick: cerrar }));
        h.forEach(x => box.appendChild(x));
      };
      const put = (...xs) => xs.forEach(x => box.appendChild(x));
      const ojo = (input) => el('button', { type: 'button', className: 'nb-sec', textContent: '👁', style: 'margin:0;width:auto', ariaLabel: 'Mostrar u ocultar la clave', onclick: () => { input.type = input.type === 'password' ? 'text' : 'password'; } });
      const campoClave = (ph, auto) => el('input', { type: 'password', autocomplete: auto, placeholder: ph });
      const enlaceLegal = () => el('button', { className: 'nb-link', type: 'button', style: 'font-size:12px;opacity:.8', textContent: '⚖️ Privacidad, términos y créditos', onclick: () => { if (window.Legal && window.Legal.abrir) window.Legal.abrir(); } });
      const numero = x => Number(x || 0).toLocaleString('es');
      // Comprueba el código de clase mientras se escribe y muestra el nombre de la clase
      const vigilarClase = (input, msg) => {
        let t = null, seq = 0;
        input.addEventListener('input', () => {
          clearTimeout(t); msg.className = 'nb-msg mid'; msg.textContent = '';
          const v = input.value.trim(); if (v.length < 4) return;
          msg.textContent = 'Revisando…'; const mi = ++seq;
          t = setTimeout(async () => {
            const r = await n.verificarClase(v); if (mi !== seq) return;
            if (!r.ok) { msg.className = 'nb-msg bad'; msg.textContent = mensajeDe(r.error); }
            else if (r.valid) { msg.className = 'nb-msg ok'; msg.textContent = '✅ Clase: ' + (r.nombre || 'encontrada'); }
            else { msg.className = 'nb-msg bad'; msg.textContent = '❌ ' + mensajeDe('clase_invalida'); }
          }, 500);
        });
      };
      const msgDe = (e, ctx) => (ctx === 'actual' && e === 'credenciales') ? 'La clave actual no es correcta.' : mensajeDe(e);

      /* ── con sesión ── */
      function vistaSesion() {
        const s = n.sesion();
        if (!s) { pintar(() => vistaEntrada('entrar')); return null; }
        cab('☁️ Tu cuenta');
        const quien = el('p', {}); quien.appendChild(document.createTextNode('Jugador: ')); quien.appendChild(el('b', { textContent: s.nick }));
        const est = el('p', { className: 'nb-msg mid' });
        const txt = () => {
          const m = { guardando: 'Guardando…', error: 'No se pudo guardar. Se reintentará.', muy_grande: mensajeDe('muy_grande'), expirada: mensajeDe('sesion') };
          if (ui.estado === 'guardado' && ui.hora) return '✅ Guardado a las ' + new Date(ui.hora).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          return m[ui.estado] || 'Tu progreso se guarda solo cada vez que juegas.';
        };
        est.textContent = txt();
        const cu = n.cuenta();
        put(quien, el('p', { textContent: cu.clase ? '🏫 Clase: ' + (cu.clase.nombre || cu.clase.codigo) : '🏫 Aún no estás en una clase' }), est);
        if (ui.sinRescate) put(el('div', { className: 'nb-warn', textContent: '⚠️ Tu cuenta no tiene código de rescate. Genera uno para poder recuperar tu clave si la olvidas.' }));
        const ya = el('button', { className: 'nb-sec', type: 'button', textContent: 'Guardar ahora', onclick: async () => { ya.disabled = true; await n.guardarYa({ force: true }); ya.disabled = false; } });
        put(el('button', { className: 'nb-go', type: 'button', textContent: '🏆 Ranking', onclick: () => pintar(() => vistaRanking()) }), ya,
          el('button', { className: 'nb-sec', type: 'button', textContent: cu.clase ? '🏫 Mi clase' : '🏫 Unirme a una clase', onclick: () => pintar(vistaClase) }),
          el('button', { className: 'nb-sec', type: 'button', textContent: '🔑 Cambiar clave', onclick: () => pintar(vistaCambiarClave) }),
          el('button', { className: 'nb-sec', type: 'button', textContent: '🆘 Código de rescate', onclick: () => pintar(vistaNuevoCodigo) }),
          el('button', { className: 'nb-sec', type: 'button', textContent: '🗑️ Eliminar mi cuenta', onclick: () => pintar(vistaEliminarCuenta) }),
          enlaceLegal(),
          el('button', { className: 'nb-sec', type: 'button', textContent: 'Cerrar sesión', onclick: async () => {
            await n.guardarYa(); await n.salir();
            if (confirm('¿Borrar también el progreso de ESTE dispositivo?\n(Tu progreso sigue guardado en la nube. Elige "Aceptar" si es un equipo compartido.)')) { await n.salir({ borrarLocal: true }); location.reload(); return; }
            pintarBoton(); pintar(() => vistaEntrada('entrar'));
          } }));
        return () => { if (!n.sesion()) { pintar(() => vistaEntrada('entrar')); return; } est.textContent = txt(); };
      }

      /* ── cambiar clave ── */
      function vistaCambiarClave() {
        cab('🔑 Cambiar clave');
        const act = campoClave('Tu clave de ahora', 'current-password'), nue = campoClave('Mínimo ' + CLAVE_MIN + ' caracteres', 'new-password');
        const msg = el('div', { className: 'nb-msg' }), go = el('button', { className: 'nb-go', type: 'button', textContent: 'Guardar clave nueva' });
        put(el('label', { textContent: 'Clave actual' }), act, el('label', { textContent: 'Clave nueva' }), el('div', { className: 'nb-row' }, [nue, ojo(nue)]), go, msg,
          el('button', { className: 'nb-link', type: 'button', textContent: '← Volver', onclick: () => pintar(vistaSesion) }));
        go.addEventListener('click', async () => {
          msg.className = 'nb-msg mid'; msg.textContent = 'Guardando…'; go.disabled = true;
          const r = await n.cambiarClave(act.value, nue.value); go.disabled = false;
          if (!r.ok) { msg.className = 'nb-msg bad'; msg.textContent = msgDe(r.error, 'actual'); if (r.error === 'sesion') pintar(() => vistaEntrada('entrar')); return; }
          pintar(vistaSesion); aviso('🔑 Clave cambiada');
        });
        setTimeout(() => act.focus(), 50);
        return null;
      }

      /* ── eliminar la cuenta (exigido por Google Play) ── */
      function vistaEliminarCuenta() {
        cab('🗑️ Eliminar mi cuenta');
        put(el('p', { textContent: 'Se borrarán para siempre tu apodo, tu clave y todo tu progreso guardado en la nube. Esto no se puede deshacer.' }));
        const act = campoClave('Tu clave de ahora', 'current-password');
        const msg = el('div', { className: 'nb-msg' }), go = el('button', { className: 'nb-go', type: 'button', textContent: 'Eliminar para siempre' });
        put(el('label', { textContent: 'Escribe tu clave para confirmar' }), act, go, msg,
          el('button', { className: 'nb-link', type: 'button', textContent: '← No, volver', onclick: () => pintar(vistaSesion) }));
        go.addEventListener('click', async () => {
          if (!act.value) { msg.className = 'nb-msg bad'; msg.textContent = 'Escribe tu clave para confirmar.'; return; }
          if (!confirm('¿Seguro que quieres eliminar tu cuenta y todo tu progreso? No se puede recuperar.')) return;
          msg.className = 'nb-msg mid'; msg.textContent = 'Eliminando…'; go.disabled = true;
          const r = await n.borrarCuenta(act.value); go.disabled = false;
          if (!r.ok) { msg.className = 'nb-msg bad'; msg.textContent = msgDe(r.error, 'actual'); if (r.error === 'sesion') pintar(() => vistaEntrada('entrar')); return; }
          location.reload();
        });
        setTimeout(() => act.focus(), 50);
        return null;
      }

      /* ── código de rescate nuevo (estando conectado) ── */
      function vistaNuevoCodigo() {
        cab('🆘 Código de rescate');
        put(el('p', { textContent: 'Con este código podrás crear una clave nueva si algún día la olvidas. Al generar uno nuevo, el anterior deja de servir.' }));
        const act = campoClave('Tu clave de ahora', 'current-password');
        const msg = el('div', { className: 'nb-msg' }), go = el('button', { className: 'nb-go', type: 'button', textContent: 'Generar código' });
        put(el('label', { textContent: 'Escribe tu clave para confirmar' }), act, go, msg,
          el('button', { className: 'nb-link', type: 'button', textContent: '← Volver', onclick: () => pintar(vistaSesion) }));
        go.addEventListener('click', async () => {
          msg.className = 'nb-msg mid'; msg.textContent = 'Generando…'; go.disabled = true;
          const r = await n.nuevoCodigo(act.value); go.disabled = false;
          if (!r.ok) { msg.className = 'nb-msg bad'; msg.textContent = msgDe(r.error, 'actual'); if (r.error === 'sesion') pintar(() => vistaEntrada('entrar')); return; }
          ui.sinRescate = false; pintar(() => vistaRescate(r.rescate, () => pintar(vistaSesion)));
        });
        setTimeout(() => act.focus(), 50);
        return null;
      }

      /* ── mostrar el código de rescate (una sola vez) ── */
      function vistaRescate(codigo, despues) {
        fijo = true;
        cab('🆘 Tu código de rescate', true);
        put(el('p', { textContent: 'Anótalo en un papel o pídele a un adulto que lo guarde. Si algún día olvidas tu clave, con este código podrás crear una nueva.' }),
          el('div', { className: 'nb-code', textContent: codigo }));
        const cop = el('button', { className: 'nb-sec', type: 'button', textContent: '📋 Copiar código', onclick: async () => {
          try { await navigator.clipboard.writeText(codigo); cop.textContent = '✅ Copiado'; } catch (e) { cop.textContent = 'Selecciónalo y cópialo a mano'; }
        } });
        put(cop, el('div', { className: 'nb-warn', textContent: 'Solo se muestra esta vez. Si lo pierdes, puedes generar otro dentro de tu cuenta.' }),
          el('button', { className: 'nb-go', type: 'button', textContent: 'Ya lo anoté, continuar', onclick: despues }));
        return null;
      }

      /* ── mi clase / unirme a una clase ── */
      function vistaClase() {
        const cu = n.cuenta();
        cab('🏫 Mi clase');
        const volver = el('button', { className: 'nb-link', type: 'button', textContent: '← Volver', onclick: () => pintar(vistaSesion) });
        if (cu.clase) {
          put(el('p', {}, ['Estás en la clase ', el('b', { textContent: cu.clase.nombre || cu.clase.codigo })]),
            el('p', { textContent: 'Tu docente puede ver tu avance y compites en el ranking de tu clase.' }));
          const msg = el('div', { className: 'nb-msg' });
          put(el('button', { className: 'nb-sec', type: 'button', textContent: 'Salir de la clase', onclick: async () => {
            if (!confirm('¿Salir de la clase? Dejarás de aparecer en su ranking.')) return;
            const r = await n.unirseClase(''); if (!r.ok) { msg.className = 'nb-msg bad'; msg.textContent = msgDe(r.error); return; }
            pintar(vistaSesion); aviso('Saliste de la clase');
          } }), msg, volver);
          return null;
        }
        put(el('p', { textContent: 'Escribe el código de clase que te dio tu profe. Así compites con tus compañeros.' }));
        const cod = el('input', { type: 'text', maxLength: 10, autocapitalize: 'characters', autocomplete: 'off', spellcheck: false, placeholder: 'Ej: K7M24P', style: 'text-transform:uppercase;letter-spacing:2px' });
        const msgCod = el('div', { className: 'nb-msg mid' }), msg = el('div', { className: 'nb-msg' });
        const go = el('button', { className: 'nb-go', type: 'button', textContent: 'Unirme a la clase' });
        put(el('label', { textContent: 'Código de clase' }), cod, msgCod, go, msg, volver);
        vigilarClase(cod, msgCod);
        const enviar = async () => {
          msg.className = 'nb-msg mid'; msg.textContent = 'Uniéndote…'; go.disabled = true;
          const r = await n.unirseClase(cod.value); go.disabled = false;
          if (!r.ok) { msg.className = 'nb-msg bad'; msg.textContent = mensajeDe(r.error); if (r.error === 'sesion') pintar(() => vistaEntrada('entrar')); return; }
          pintar(vistaSesion); aviso('🏫 ¡Ya estás en la clase!');
        };
        go.addEventListener('click', enviar);
        cod.addEventListener('keydown', e => { if (e.key === 'Enter') enviar(); });
        setTimeout(() => cod.focus(), 50);
        return null;
      }

      /* ── ranking: de mi clase o de todos ── */
      function vistaRanking(ambito) {
        const cu = n.cuenta();
        ambito = ambito === 'todos' ? 'todos' : (ambito === 'clase' || cu.clase) ? (cu.clase ? 'clase' : 'todos') : 'todos';
        cab('🏆 Ranking');
        const tabs = el('div', { className: 'nb-tabs' }, [
          el('button', { type: 'button', textContent: '🏫 Mi clase', className: ambito === 'clase' ? 'on' : '', onclick: () => pintar(() => cu.clase ? vistaRanking('clase') : vistaClase()) }),
          el('button', { type: 'button', textContent: '🌍 Todos', className: ambito === 'todos' ? 'on' : '', onclick: () => pintar(() => vistaRanking('todos')) })
        ]);
        const caja = el('div', { textContent: 'Cargando…', className: 'nb-msg mid' }), pie = el('p', { className: 'nb-msg mid' });
        const chk = el('input', { type: 'checkbox', checked: cu.ranking });
        chk.addEventListener('change', async () => { chk.disabled = true; await n.verEnRanking(chk.checked); pintar(() => vistaRanking(ambito)); });
        put(tabs, caja, pie, el('label', { className: 'nb-chk' }, [chk, 'Aparecer en los rankings (solo se ve tu apodo y tu puntaje)']),
          el('button', { className: 'nb-link', type: 'button', textContent: '← Volver', onclick: () => pintar(vistaSesion) }));
        n.ranking(ambito).then(r => {
          if (!box.contains(caja)) return;                       // ya cambió de pantalla
          caja.className = ''; caja.textContent = '';
          if (!r.ok) {
            if (r.error === 'sesion') return pintar(() => vistaEntrada('entrar'));
            caja.className = 'nb-msg bad'; caja.textContent = mensajeDe(r.error); return;
          }
          if (r.clase && ambito === 'clase') caja.appendChild(el('p', { textContent: 'Clase: ' + (r.clase.nombre || r.clase.codigo) }));
          if (!r.top.length) caja.appendChild(el('p', { textContent: 'Todavía no hay nadie en este ranking. ¡Juega y aparece aquí!' }));
          r.top.forEach(f => caja.appendChild(el('div', { className: 'nb-rk' + (f.yo ? ' yo' : '') }, [
            el('span', { className: 'p', textContent: f.pos === 1 ? '🥇' : f.pos === 2 ? '🥈' : f.pos === 3 ? '🥉' : '#' + f.pos }),
            el('span', { className: 'n', textContent: f.nick }),
            el('span', { className: 's', textContent: numero(f.puntaje) + ' pts' })
          ])));
          if (r.oculto) pie.textContent = '🙈 Estás oculto: no apareces en la lista. Activa la casilla de abajo para participar.';
          else if (r.yo && r.yo.pos) pie.textContent = '📍 Tu posición: #' + r.yo.pos + ' de ' + r.total + ' · ' + numero(r.yo.puntaje) + ' puntos';
          else pie.textContent = 'Todavía no apareces en la lista: ¡juega para sumar puntos!';
        });
        return null;
      }

      /* ── conflicto ── */
      function vistaConflicto() {
        cab('¿Qué progreso conservar?');
        put(el('p', { textContent: 'Hay progreso distinto en este dispositivo y en tu cuenta. Elige cuál quieres usar (el otro se reemplaza).' }));
        const hecho = (res) => { pintarBoton(); if (res.accion === 'cargado') { cerrar(); recargar(); } else pintar(vistaSesion); };
        put(el('button', { className: 'nb-go', type: 'button', textContent: '☁️ Usar el de mi cuenta', onclick: async () => hecho(await n.resolver('nube')) }),
          el('button', { className: 'nb-sec', type: 'button', textContent: '📱 Usar el de este dispositivo', onclick: async () => hecho(await n.resolver('local')) }));
        return null;
      }

      // Qué hacer cuando ya se entró (por clave o por código de rescate)
      function continuar(r) {
        ui.estado = 'guardado'; ui.hora = Date.now(); ui.sinRescate = r.tieneRescate === false; pintarBoton();
        if (r.accion === 'conflicto') return pintar(vistaConflicto);
        if (r.accion === 'cargado') { cerrar(); recargar(); return; }
        pintar(vistaSesion); aviso('☁️ ¡Listo! Tu progreso se guardará solo');
      }

      /* ── sin sesión: entrar / crear cuenta ── */
      function vistaEntrada(modo) {
        modo = modo === 'crear' ? 'crear' : 'entrar';
        cab('☁️ Guarda tu progreso');
        put(el('p', { textContent: 'Crea un apodo y una clave para seguir jugando desde cualquier dispositivo. Tu apodo será tu nombre en el juego. No uses tu nombre real ni datos personales.' }));
        const tabs = el('div', { className: 'nb-tabs' }, [
          el('button', { type: 'button', textContent: 'Entrar', className: modo === 'entrar' ? 'on' : '', onclick: () => pintar(() => vistaEntrada('entrar')) }),
          el('button', { type: 'button', textContent: 'Crear cuenta', className: modo === 'crear' ? 'on' : '', onclick: () => pintar(() => vistaEntrada('crear')) })
        ]);
        const nick = el('input', { type: 'text', maxLength: 16, autocapitalize: 'none', autocomplete: 'username', spellcheck: false, placeholder: 'Ej: ninja_veloz' });
        const clave = campoClave('Mínimo ' + CLAVE_MIN + ' caracteres', modo === 'crear' ? 'new-password' : 'current-password');
        const msgNick = el('div', { className: 'nb-msg mid' }), msg = el('div', { className: 'nb-msg' });
        let chkAdulto = null;
        const go = el('button', { className: 'nb-go', type: 'button', textContent: modo === 'crear' ? 'Crear cuenta' : 'Entrar' });
        const cls = el('input', { type: 'text', maxLength: 10, autocapitalize: 'characters', autocomplete: 'off', spellcheck: false, placeholder: 'Ej: K7M24P', style: 'text-transform:uppercase;letter-spacing:2px' });
        const msgCls = el('div', { className: 'nb-msg mid' });
        put(tabs, el('label', { textContent: 'Apodo' }), nick, msgNick, el('label', { textContent: 'Clave' }), el('div', { className: 'nb-row' }, [clave, ojo(clave)]));
        if (modo === 'crear') { put(el('label', { textContent: 'Código de clase (opcional, te lo da tu profe)' }), cls, msgCls); vigilarClase(cls, msgCls); }
        if (modo === 'crear') {
          const notaClave = () => (n.config().clavesVisibles !== false ? '🔑 Usa una clave que solo uses en este juego: tu profe puede verla para ayudarte si la olvidas.' : '🔑 Usa una clave que solo uses en este juego.');
          const nota = el('p', { className: 'nb-msg mid', textContent: notaClave() });
          n.cargarConfig().then(() => { if (box.contains(nota)) nota.textContent = notaClave(); }).catch(() => {});
          chkAdulto = el('input', { type: 'checkbox' });
          put(nota, el('label', { className: 'nb-chk' }, [chkAdulto, el('span', { textContent: 'Un adulto responsable (papá, mamá, acudiente o profe) leyó el aviso de privacidad y autoriza que yo juegue con una cuenta.' })]),
            el('button', { className: 'nb-link', type: 'button', textContent: '📄 Leer el aviso de privacidad', onclick: () => { if (window.Legal && window.Legal.abrir) window.Legal.abrir('privacidad'); else aviso('El aviso de privacidad no está disponible ahora.'); } }));
        }
        put(go, msg);
        if (modo === 'entrar') put(el('button', { className: 'nb-link', type: 'button', textContent: '¿Olvidaste tu clave?', onclick: () => pintar(() => vistaRecuperar(nick.value)) }));
        put(enlaceLegal());

        let t = null, seq = 0;
        nick.addEventListener('input', () => {
          clearTimeout(t); msgNick.className = 'nb-msg mid'; msgNick.textContent = '';
          if (modo !== 'crear') return;
          const v = nick.value.trim(); if (!v) return;
          if (!NICK_RE.test(v)) { msgNick.className = 'nb-msg bad'; msgNick.textContent = mensajeDe('nick_invalido'); return; }
          msgNick.textContent = 'Revisando…';
          const mi = ++seq;
          t = setTimeout(async () => {
            const r = await n.disponible(v); if (mi !== seq) return;
            if (!r.ok) { msgNick.className = 'nb-msg bad'; msgNick.textContent = mensajeDe(r.error); }
            else if (r.available) { msgNick.className = 'nb-msg ok'; msgNick.textContent = '✅ ¡Ese apodo está libre!'; }
            else { msgNick.className = 'nb-msg bad'; msgNick.textContent = '❌ ' + mensajeDe('nick_en_uso'); }
          }, 500);
        });

        const enviar = async () => {
          if (modo === 'crear' && !(chkAdulto && chkAdulto.checked)) { msg.className = 'nb-msg bad'; msg.textContent = 'Pídele a un adulto que lea el aviso de privacidad y marca la casilla para crear tu cuenta.'; return; }
          msg.className = 'nb-msg mid'; msg.textContent = modo === 'crear' ? 'Creando tu cuenta…' : 'Entrando…'; go.disabled = true;
          const r = modo === 'crear' ? await n.registrar(nick.value, clave.value, cls.value, { aceptado: true }) : await n.entrar(nick.value, clave.value);
          go.disabled = false;
          if (!r.ok) { msg.className = 'nb-msg bad'; msg.textContent = mensajeDe(r.error); return; }
          if (modo === 'crear') { ui.estado = 'guardado'; ui.hora = Date.now(); pintarBoton(); return pintar(() => vistaRescate(r.rescate, () => { pintar(vistaSesion); aviso('☁️ ¡Listo! Tu progreso se guardará solo'); })); }
          continuar(r);
        };
        go.addEventListener('click', enviar);
        [nick, clave].forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') enviar(); }));
        setTimeout(() => nick.focus(), 50);
        return null;
      }

      /* ── olvidé mi clave: código de rescate ── */
      function vistaRecuperar(nickInicial) {
        cab('🔑 Recuperar mi clave');
        put(el('p', { textContent: 'Escribe tu apodo y el código de rescate que anotaste al crear tu cuenta. Después elige una clave nueva.' }));
        const nick = el('input', { type: 'text', maxLength: 16, autocapitalize: 'none', autocomplete: 'username', spellcheck: false, placeholder: 'Tu apodo', value: String(nickInicial || '') });
        const cod = el('input', { type: 'text', maxLength: 20, autocapitalize: 'characters', autocomplete: 'off', spellcheck: false, placeholder: 'XXXX-XXXX-XXXX', style: 'text-transform:uppercase;letter-spacing:1px' });
        const nue = campoClave('Clave nueva (mínimo ' + CLAVE_MIN + ')', 'new-password');
        const msg = el('div', { className: 'nb-msg' }), go = el('button', { className: 'nb-go', type: 'button', textContent: 'Crear clave nueva y entrar' });
        put(el('label', { textContent: 'Apodo' }), nick, el('label', { textContent: 'Código de rescate' }), cod, el('label', { textContent: 'Clave nueva' }), el('div', { className: 'nb-row' }, [nue, ojo(nue)]), go, msg,
          el('div', { className: 'nb-warn', textContent: '¿No tienes el código? Pídele a tu profe o a tus padres que te restablezcan la clave.' }),
          el('button', { className: 'nb-link', type: 'button', textContent: '← Volver', onclick: () => pintar(() => vistaEntrada('entrar')) }));
        const enviar = async () => {
          msg.className = 'nb-msg mid'; msg.textContent = 'Revisando…'; go.disabled = true;
          const r = await n.recuperar(nick.value, cod.value, nue.value); go.disabled = false;
          if (!r.ok) { msg.className = 'nb-msg bad'; msg.textContent = mensajeDe(r.error); return; }
          pintar(() => vistaRescate(r.rescate, () => continuar(r)));   // el código anterior ya no sirve: se entrega uno nuevo
        };
        go.addEventListener('click', enviar);
        [nick, cod, nue].forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') enviar(); }));
        setTimeout(() => (nick.value ? cod : nick).focus(), 50);
        return null;
      }

      pintar(n.sesion() ? vistaSesion : () => vistaEntrada('entrar'));
    }
    window.Nube.abrir = abrir;
  }

  const api = {
    crear, esProgreso, perfilId, CLAVES, PREFIJOS, API_URL, NICK_RE, abrir: function () {},
    /** Apodo con sesión iniciada (o null). Lo usa perfil-ui.js para no pedir el nombre otra vez. */
    nickActivo: nickGuardado,
    /** Datos del aviso de privacidad (responsable, contacto…), guardados en este dispositivo. */
    config: function () { return api.instancia ? api.instancia.config() : (function () { try { return JSON.parse(localStorage.getItem(K_CONFIG) || '{}') || {}; } catch (e) { return {}; } })(); },
    cargarConfig: function () { return api.instancia ? api.instancia.cargarConfig() : Promise.resolve({}); },
    /** fn(nick|null, motivo) cuando entra o sale una cuenta. motivo: 'entrar' | 'salir' | 'expirada'. */
    alCambiarSesion: function (fn) { if (typeof fn === 'function') oyentes.push(fn); }
  };
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    const arrancar = () => { try { api.instancia = iniciarNavegador(); } catch (e) { if (window.console) console.warn('Nube: no se pudo iniciar', e); } };
    // se ejecuta cuando exista window.Nube (la fábrica ya devolvió api): se difiere al siguiente tick
    setTimeout(() => { window.Nube = window.Nube || api; if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar); else arrancar(); }, 0);
  }
  return api;
});
