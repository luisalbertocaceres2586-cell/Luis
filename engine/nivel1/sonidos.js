/* engine/nivel1/sonidos.js — efectos de sonido del Nivel 1 (salto, aterrizaje, rebote, golpe, acierto, error, kunai, victoria).
 * Hasta ahora el Nivel 1 solo sonaba en los tambores del templo; los demás niveles ya tenían sus efectos.
 * Son sonidos sintetizados (sin archivos) en el mismo estilo de los niveles 2-4. Pasan por ac.destination, así que respetan el
 * silencio y el volumen de engine/core/audio-maestro.js. Se puede apagar con ?sfx=0. Si el navegador no deja audio, no pasa nada.
 *   N1sfx.salto() · aterriza(f 0-1) · rebote() · danio() · acierto() · error() · kunai() · paso() · victoria() */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api; else root.N1sfx = api.instalar();
})(typeof window !== 'undefined' ? window : globalThis, function (root) {
  'use strict';
  // cada sonido = lista de notas { f: Hz inicial, f2: Hz final (opcional, desliza), d: segundos, t: onda, v: volumen, at: retraso }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const PLAN = {
    salto: () => [{ f: 330, f2: 620, d: .14, t: 'triangle', v: .05, at: 0 }],
    aterriza: f => [{ f: 150, f2: 70, d: .13, t: 'sine', v: .03 + .06 * clamp(f == null ? .6 : f, 0, 1), at: 0 }],
    rebote: () => [{ f: 220, f2: 720, d: .22, t: 'sine', v: .07, at: 0 }, { f: 440, f2: 1100, d: .16, t: 'triangle', v: .03, at: .04 }],
    danio: () => [{ f: 230, f2: 90, d: .28, t: 'sawtooth', v: .07, at: 0 }, { f: 150, f2: 60, d: .2, t: 'square', v: .04, at: .04 }],
    acierto: () => [523.3, 659.3, 784].map((f, i) => ({ f, d: .16, t: 'triangle', v: .06, at: i * .07 })),
    error: () => [{ f: 196, f2: 150, d: .22, t: 'square', v: .045, at: 0 }, { f: 147, f2: 110, d: .24, t: 'square', v: .045, at: .12 }],
    kunai: () => [{ f: 900, f2: 300, d: .12, t: 'triangle', v: .04, at: 0 }],
    paso: () => [{ f: 660, d: .09, t: 'sine', v: .05, at: 0 }],
    nota: i => [{ f: [392, 494, 587, 698][(i | 0) & 3], d: .32, t: 'sine', v: .07, at: 0 }, { f: [784, 988, 1175, 1397][(i | 0) & 3], d: .2, t: 'triangle', v: .02, at: 0 }],
    madera: f => [{ f: 190 + 60 * clamp(f || 0, 0, 1), f2: 80, d: .09, t: 'square', v: .05, at: 0 }, { f: 520, f2: 240, d: .05, t: 'sawtooth', v: .03, at: 0 }, { f: 120, f2: 60, d: .12, t: 'sine', v: .06, at: .02 }],
    crash: () => [{ f: 160, f2: 50, d: .3, t: 'sawtooth', v: .07, at: 0 }, { f: 300, f2: 90, d: .22, t: 'square', v: .04, at: .03 }, { f: 90, f2: 40, d: .35, t: 'sine', v: .08, at: .05 }],
    reparar: () => [{ f: 420, f2: 300, d: .08, t: 'square', v: .04, at: 0 }, { f: 430, f2: 320, d: .08, t: 'square', v: .04, at: .16 }, { f: 523.3, d: .14, t: 'triangle', v: .06, at: .34 }, { f: 784, d: .24, t: 'triangle', v: .06, at: .46 }],
    victoria: () => [523.3, 659.3, 784, 1046.5].map((f, i) => ({ f, d: i === 3 ? .55 : .2, t: 'triangle', v: .06, at: i * .12 }))
  };

  function instalar() {
    let ac = null; const ult = {};
    let off = false; try { if (root.location && /[?&]sfx=0\b/.test(root.location.search)) off = true; } catch (e) { /* nada */ }
    function contexto() {
      if (ac === false) return null;
      if (!ac) { try { const C = root.AudioContext || root.webkitAudioContext; ac = C ? new C() : false; } catch (e) { ac = false; } }
      if (ac && ac.state === 'suspended' && ac.resume) { try { ac.resume(); } catch (e) { /* nada */ } }
      return ac || null;
    }
    function tocar(notas) {
      const a = contexto(); if (!a) return;
      const t0 = a.currentTime;
      notas.forEach(n => {
        try {
          const o = a.createOscillator(), g = a.createGain(), t = t0 + (n.at || 0);
          o.type = n.t || 'sine'; o.frequency.setValueAtTime(n.f, t);
          if (n.f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, n.f2), t + n.d);
          g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(n.v, t + .008); g.gain.exponentialRampToValueAtTime(0.0001, t + n.d);
          o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + n.d + .03);
        } catch (e) { /* un sonido que falla no rompe el juego */ }
      });
    }
    const api = /** @type {any} */ ({});
    Object.keys(PLAN).forEach(nombre => {
      api[nombre] = arg => {
        if (off) return; const ahora = root.performance && root.performance.now ? root.performance.now() : Date.now();
        if (ult[nombre] != null && ahora - ult[nombre] < 45) return;   // sin ametrallar el mismo sonido
        ult[nombre] = ahora; try { tocar(PLAN[nombre](arg)); } catch (e) { /* nada */ }
      };
    });
    return api;
  }
  return { instalar, PLAN };
});
