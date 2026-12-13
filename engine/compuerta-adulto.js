/**
 * Compuerta de adulto (Google Play · política de Familias: «acción de adulto»).
 *
 * Se pide antes de: crear una cuenta, eliminarla, mostrar el apodo en los rankings y abrir enlaces a otros sitios.
 *  · Uso normal: un PIN de 4 a 6 dígitos que ELIGE el adulto. Se guarda solo en este dispositivo (con sal y hash).
 *  · Crear o recuperar el PIN: una lectura corta con preguntas sobre un texto. NO es una cuenta de multiplicar
 *    (los niños de este juego las resuelven). Es un filtro razonable, no una barrera infalible.
 *  · 5 intentos fallidos bloquean la compuerta 5 minutos.
 *
 * API:  CompuertaAdulto.pedir(motivo) → Promise<boolean>     CompuertaAdulto.abrirEnlace(url)
 * Si el juego se ejecuta sin DOM (pruebas en Node), solo se exponen las funciones puras de abajo.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(root);
  else /** @type {any} */ (root).CompuertaAdulto = factory(root);
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this), function (root) {
  'use strict';

  const K_PIN = 'ninja_adulto_pin_v1';        // { s: sal, h: hash }
  const K_BLOQUEO = 'ninja_adulto_bloqueo_v1'; // { n: intentos, hasta: ms }
  const VALIDEZ_MS = 2 * 60 * 1000;           // tras acertar, 2 minutos sin volver a pedirlo
  const MAX_INTENTOS = 5, BLOQUEO_MS = 5 * 60 * 1000;
  let validoHasta = 0;

  /* ── lectura corta ── */
  const TEXTO = 'NINJA X guarda solo un apodo inventado, el progreso del juego y la constancia de que un adulto autorizó la cuenta. ' +
    'El responsable debe contestar las consultas en máximo diez días hábiles y los reclamos en máximo quince días hábiles. ' +
    'Las cuentas que pasan doce meses sin actividad se eliminan automáticamente. ' +
    'Por defecto, el apodo de un menor no aparece en los rankings: solo un adulto puede activarlo.';
  const PREGUNTAS = [
    { p: '¿Cuántos días hábiles como máximo tiene el responsable para contestar un reclamo? (escribe el número)', r: ['15', 'quince'] },
    { p: '¿Cuántos días hábiles como máximo tiene el responsable para contestar una consulta? (escribe el número)', r: ['10', 'diez'] },
    { p: '¿Cuántos meses sin actividad deben pasar para que una cuenta se elimine sola? (escribe el número)', r: ['12', 'doce'] },
    { p: '¿Quién puede activar que el apodo de un menor aparezca en los rankings? (una palabra: «un …»)', r: ['adulto', 'un adulto'] }
  ];
  const norm = s => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, '').trim().replace(/\s+/g, ' ');
  function respuestaCorrecta(pregunta, texto) { const t = norm(texto); return !!t && pregunta.r.some(x => norm(x) === t); }
  function elegirPreguntas(rnd) {
    rnd = rnd || Math.random;
    const a = PREGUNTAS.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a.slice(0, 2);
  }
  const pinValido = p => /^\d{4,6}$/.test(String(p));

  /* ── almacenamiento y hash del PIN ── */
  const store = () => { try { return root.localStorage; } catch (e) { return null; } };
  function leer(k) { try { return JSON.parse(store().getItem(k) || 'null'); } catch (e) { return null; } }
  function guardar(k, v) { try { store().setItem(k, JSON.stringify(v)); } catch (e) {} }
  function sal() { try { const b = new Uint8Array(12); root.crypto.getRandomValues(b); return Array.prototype.map.call(b, x => x.toString(16).padStart(2, '0')).join(''); } catch (e) { return String(Date.now()) + Math.random().toString(16).slice(2); } }
  async function hashPin(pin, s) {
    const dato = 'ninjax|' + s + '|' + pin;
    try {
      const buf = await root.crypto.subtle.digest('SHA-256', new TextEncoder().encode(dato));
      return Array.prototype.map.call(new Uint8Array(buf), x => x.toString(16).padStart(2, '0')).join('');
    } catch (e) {                                   // contexto sin crypto.subtle: hash simple (es un filtro para niños, no un secreto)
      let h = 2166136261; for (let i = 0; i < dato.length; i++) { h ^= dato.charCodeAt(i); h = Math.imul(h, 16777619); }
      return 'f' + (h >>> 0).toString(16);
    }
  }
  const tienePin = () => { const d = leer(K_PIN); return !!(d && d.s && d.h); };
  async function fijarPin(pin) { if (!pinValido(pin)) return false; const s = sal(); guardar(K_PIN, { s: s, h: await hashPin(pin, s) }); return true; }
  async function comprobarPin(pin) { const d = leer(K_PIN); if (!d || !pinValido(pin)) return false; return (await hashPin(pin, d.s)) === d.h; }

  /* ── bloqueo por intentos ── */
  function restoBloqueo() { const b = leer(K_BLOQUEO); return b && b.hasta > Date.now() ? b.hasta - Date.now() : 0; }
  function fallo() { const b = leer(K_BLOQUEO) || { n: 0, hasta: 0 }; b.n = (b.hasta && b.hasta <= Date.now()) ? 1 : b.n + 1; if (b.n >= MAX_INTENTOS) { b.hasta = Date.now() + BLOQUEO_MS; b.n = 0; } guardar(K_BLOQUEO, b); return b; }
  function acierto() { guardar(K_BLOQUEO, { n: 0, hasta: 0 }); validoHasta = Date.now() + VALIDEZ_MS; }

  const api = { _puras: { TEXTO, PREGUNTAS, respuestaCorrecta, elegirPreguntas, pinValido, norm, MAX_INTENTOS, BLOQUEO_MS, VALIDEZ_MS }, tienePin, fijarPin, comprobarPin };
  if (typeof document === 'undefined') return api;

  /* ── interfaz ── */
  function el(t, props, hijos) {
    const e = document.createElement(t);
    Object.keys(props || {}).forEach(k => { if (k === 'style') e.style.cssText = props[k]; else e[k] = props[k]; });
    (hijos || []).forEach(h => e.appendChild(typeof h === 'string' ? document.createTextNode(h) : h));
    return e;
  }
  const CAJA = 'background:#12163a;color:#dfe3ff;border:2px solid #5b6cff;border-radius:14px;padding:18px;max-width:420px;width:calc(100% - 32px);font:16px/1.5 system-ui,sans-serif;box-sizing:border-box;max-height:90vh;overflow:auto';
  const CAMPO = 'width:100%;box-sizing:border-box;padding:12px;border:2px solid #5b6cff;border-radius:10px;background:#1d2250;color:#fff;font-size:1.1rem;margin:6px 0';
  const BTN = 'width:100%;padding:12px;border:0;border-radius:999px;font:700 1rem system-ui,sans-serif;margin-top:10px;cursor:pointer;background:#ffe27a;color:#1b1f3a';
  const BTN2 = 'width:100%;padding:10px;border:0;background:transparent;color:#aab3ff;font:600 .95rem system-ui,sans-serif;margin-top:6px;cursor:pointer;text-decoration:underline';

  function pedir(motivo) {
    if (Date.now() < validoHasta) return Promise.resolve(true);
    return new Promise(function (resolver) {
      const fondo = el('div', { style: 'position:fixed;inset:0;background:rgba(0,0,0,.78);z-index:2147483000;display:flex;align-items:center;justify-content:center' });
      const caja = el('div', { role: 'dialog', 'aria-modal': 'true', style: CAJA });
      fondo.appendChild(caja); document.body.appendChild(fondo);
      const cerrar = ok => { if (fondo.parentNode) fondo.parentNode.removeChild(fondo); resolver(!!ok); };
      const pintar = (hijos) => { caja.textContent = ''; hijos.forEach(h => caja.appendChild(h)); };
      const msg = () => el('div', { style: 'min-height:1.4em;font-weight:700;color:#ff8a8a', 'aria-live': 'polite' });
      const cancelar = () => el('button', { type: 'button', style: BTN2, textContent: 'Cancelar', onclick: () => cerrar(false) });
      const asunto = motivo ? ' para ' + motivo : '';

      function vistaBloqueo() {
        const m = Math.ceil(restoBloqueo() / 60000);
        pintar([el('h2', { style: 'margin:0 0 8px;font-size:1.2rem', textContent: '🔒 Demasiados intentos' }),
          el('p', { textContent: 'Espera ' + m + ' minuto(s) y vuelve a intentarlo.' }), cancelar()]);
      }
      function vistaPin() {
        if (restoBloqueo()) return vistaBloqueo();
        const pin = el('input', { type: 'password', inputMode: 'numeric', maxLength: 6, autocomplete: 'off', style: CAMPO, placeholder: 'PIN de adulto' });
        const m = msg();
        const go = el('button', { type: 'button', style: BTN, textContent: 'Continuar' });
        const probar = async () => {
          if (restoBloqueo()) return vistaBloqueo();
          if (await comprobarPin(pin.value)) { acierto(); return cerrar(true); }
          fallo(); pin.value = ''; if (restoBloqueo()) return vistaBloqueo();
          m.textContent = 'PIN incorrecto.';
        };
        go.addEventListener('click', probar); pin.addEventListener('keydown', e => { if (e.key === 'Enter') probar(); });
        pintar([el('h2', { style: 'margin:0 0 8px;font-size:1.2rem', textContent: '👨‍👩‍👧 Solo para adultos' }),
          el('p', { textContent: 'Escribe tu PIN de adulto' + asunto + '.' }), pin, m, go,
          el('button', { type: 'button', style: BTN2, textContent: 'Olvidé mi PIN', onclick: () => vistaLectura(true) }), cancelar()]);
        setTimeout(() => pin.focus(), 30);
      }
      function vistaLectura(reiniciar) {
        if (restoBloqueo()) return vistaBloqueo();
        const preguntas = elegirPreguntas();
        const campos = preguntas.map(() => el('input', { type: 'text', autocomplete: 'off', style: CAMPO }));
        const m = msg(), go = el('button', { type: 'button', style: BTN, textContent: 'Verificar' });
        go.addEventListener('click', () => {
          if (preguntas.every((q, i) => respuestaCorrecta(q, campos[i].value))) return vistaCrearPin(reiniciar);
          fallo(); if (restoBloqueo()) return vistaBloqueo();
          m.textContent = 'Alguna respuesta no es correcta. Lee el texto con calma.';
        });
        const bloque = [el('h2', { style: 'margin:0 0 8px;font-size:1.2rem', textContent: reiniciar ? '🔑 Recuperar el PIN' : '👨‍👩‍👧 Solo para adultos' }),
          el('p', { textContent: (reiniciar ? 'Para elegir un PIN nuevo' : 'Para elegir tu PIN de adulto') + asunto + ', lee este texto y responde:' }),
          el('blockquote', { style: 'margin:8px 0;padding:8px 12px;border-left:4px solid #5b6cff;font-size:.95rem', textContent: TEXTO })];
        preguntas.forEach((q, i) => { bloque.push(el('label', { style: 'display:block;margin-top:8px;font-weight:600', textContent: q.p }), campos[i]); });
        bloque.push(m, go, cancelar()); pintar(bloque);
      }
      function vistaCrearPin(reiniciar) {
        const a = el('input', { type: 'password', inputMode: 'numeric', maxLength: 6, autocomplete: 'off', style: CAMPO, placeholder: 'PIN nuevo (4 a 6 números)' });
        const b = el('input', { type: 'password', inputMode: 'numeric', maxLength: 6, autocomplete: 'off', style: CAMPO, placeholder: 'Repite el PIN' });
        const m = msg(), go = el('button', { type: 'button', style: BTN, textContent: 'Guardar PIN y continuar' });
        go.addEventListener('click', async () => {
          if (!pinValido(a.value)) { m.textContent = 'El PIN debe tener de 4 a 6 números.'; return; }
          if (a.value !== b.value) { m.textContent = 'Los dos PIN no coinciden.'; return; }
          await fijarPin(a.value); acierto(); cerrar(true);
        });
        pintar([el('h2', { style: 'margin:0 0 8px;font-size:1.2rem', textContent: '🔐 Elige tu PIN de adulto' }),
          el('p', { textContent: 'Elige un PIN que los niños no conozcan. Lo pediremos para crear o eliminar cuentas, activar el ranking y abrir enlaces externos. Se guarda solo en este dispositivo.' }), a, b, m, go, cancelar()]);
        setTimeout(() => a.focus(), 30);
      }
      tienePin() ? vistaPin() : vistaLectura(false);
    });
  }

  /* ── enlaces a otros sitios: se piden al adulto antes de salir del juego ── */
  function mismoSitio(u) { try { return new URL(u, location.href).origin === location.origin; } catch (e) { return true; } }
  async function abrirEnlace(url) {
    if (mismoSitio(url)) { location.href = url; return true; }
    if (!(await pedir('abrir un enlace a otro sitio'))) return false;
    root.open(url, '_blank', 'noopener,noreferrer'); return true;
  }
  document.addEventListener('click', function (e) {
    const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    const h = a.getAttribute('href') || '';
    if (!/^(https?:)?\/\//i.test(h) || mismoSitio(h)) return;
    e.preventDefault(); e.stopPropagation();
    abrirEnlace(a.href);
  }, true);

  api.pedir = pedir; api.abrirEnlace = abrirEnlace;
  return api;
});
