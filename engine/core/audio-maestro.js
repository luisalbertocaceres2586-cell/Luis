/* engine/core/audio-maestro.js — un solo control de sonido para TODO el juego (menús, niveles 1-4, intro).
 * Hoy cada archivo crea su propio AudioContext y conecta sus sonidos a `ac.destination`; por eso el botón de silencio del selector
 * de mundos solo callaba al selector y los niveles seguían sonando. Aquí se «envuelve» AudioContext: su `destination` pasa a ser una
 * ganancia maestra, así que TODO lo que ya suena (y lo que se agregue) respeta el silencio y el volumen sin tocar cada archivo.
 * · Silencio: misma clave que el selector (ninja_mundos_mute_v1) → lo que se silencia allí queda silenciado en los niveles.
 * · Volumen: ninja_volumen_v1 (0–1). Se sincroniza entre contextos, pestañas y con el botón del selector (revisa cada ~0,4 s).
 * Debe cargarse ANTES que el resto de scripts del motor. Si el navegador no deja envolver AudioContext, no hace nada.
 *   NJAudio.silenciado() · NJAudio.silenciar(bool) · NJAudio.alternar() · NJAudio.volumen([0–1]) · NJAudio.boton(opts) */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api; else root.NJAudio = api.instalar();
})(typeof window !== 'undefined' ? window : globalThis, function (root) {
  'use strict';
  const K_MUTE = 'ninja_mundos_mute_v1', K_VOL = 'ninja_volumen_v1';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const leer = k => { try { return root.localStorage.getItem(k); } catch (e) { return null; } };
  const escribir = (k, v) => { try { root.localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento: vale solo en esta sesión */ } };
  /** ganancia final a partir de lo guardado (función pura: se prueba con node) */
  function ganancia(mute, vol) {
    if (mute === '1' || mute === true) return 0;
    const v = vol == null || vol === '' ? 1 : parseFloat(vol);
    return isFinite(v) ? clamp(v, 0, 1) : 1;
  }

  function instalar() {
    const masters = [];     // { ctx, g }
    let sesionMute = null, sesionVol = null;   // si localStorage no funciona, se recuerda aquí
    const mute = () => (sesionMute != null ? sesionMute : leer(K_MUTE) === '1');
    const vol = () => (sesionVol != null ? sesionVol : (() => { const v = parseFloat(leer(K_VOL)); return isFinite(v) ? clamp(v, 0, 1) : 1; })());
    const objetivo = () => ganancia(mute(), vol());
    function aplicar() {
      const t = objetivo();
      masters.forEach(m => { try { m.g.gain.setTargetAtTime(t, m.ctx.currentTime, 0.03); } catch (e) { try { m.g.gain.value = t; } catch (e2) { /* nada */ } } });
      escuchas.forEach(f => { try { f(mute(), vol()); } catch (e) { /* nada */ } });
    }
    const escuchas = [];
    const api = {
      silenciado: mute,
      silenciar(b) { sesionMute = !!b; escribir(K_MUTE, b ? '1' : '0'); aplicar(); },
      alternar() { api.silenciar(!mute()); return mute(); },
      volumen(v) { if (v === undefined) return vol(); sesionVol = clamp(+v || 0, 0, 1); escribir(K_VOL, String(sesionVol)); aplicar(); return sesionVol; },
      alCambiar(f) { escuchas.push(f); },
      /** botón 🔊/🔇 ya conectado; el que llama le da posición con opts.estilo (cssText) */
      boton(opts) {
        const d = root.document; if (!d) return null; opts = opts || {};
        const b = d.createElement('button'); b.type = 'button';
        const pinta = () => { b.textContent = mute() ? '🔇' : '🔊'; b.title = mute() ? 'Activar sonido' : 'Silenciar'; b.setAttribute('aria-label', b.title); b.setAttribute('aria-pressed', mute() ? 'true' : 'false'); };
        pinta(); if (opts.estilo) b.style.cssText = opts.estilo;
        b.onclick = e => { if (e) { e.stopPropagation(); } api.alternar(); pinta(); };
        escuchas.push(pinta); return b;
      },
      _masters: masters, _objetivo: objetivo
    };

    const Nativa = root.AudioContext || root.webkitAudioContext;
    if (Nativa && !Nativa.__njMaestro) {
      try {
        class Maestro extends Nativa {
          get destination() {
            if (!this.__njMaster) {
              const real = super.destination, g = this.createGain();
              g.gain.value = objetivo(); g.connect(real); this.__njMaster = g; masters.push({ ctx: this, g });
            }
            return this.__njMaster;
          }
        }
        Maestro.__njMaestro = true;
        root.AudioContext = Maestro; if (root.webkitAudioContext) root.webkitAudioContext = Maestro;
      } catch (e) { /* si el navegador no lo permite, el sonido sigue como siempre */ }
    }
    // cambios hechos por otros scripts (el botón del selector escribe directo en localStorage) u otras pestañas
    let ult = objetivo();
    try { const h = root.setInterval && root.setInterval(() => { sesionMute = sesionVol = null; const t = objetivo(); if (t !== ult) { ult = t; aplicar(); } }, 400); if (h && h.unref) h.unref(); } catch (e) { /* nada */ }
    return api;
  }
  return { instalar, ganancia, K_MUTE, K_VOL };
});
