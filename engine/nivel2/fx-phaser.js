/* engine/nivel2/fx-phaser.js — capa visual con PHASER para el Nivel 2.
 * Phaser dibuja SOLO partículas ambientales sobre el canvas del juego (transparente, no recibe toques):
 *   dunas  → arena que el viento arrastra hacia atrás
 *   mina   → chispas de cristal que flotan, con brillo
 *   cielo  → destellos y motas de nube que pasan rápido
 *   templo → brasas y polvo dorado que suben
 * La lógica (preguntas, puertas, checkpoints) NO cambia: esta capa solo LEE el estado S.
 * Seguridad: phaser.min.js se descarga recién al empezar el nivel; si falla, el juego sigue igual.
 * Apagar: ?fx=0 en la dirección, o «reducir movimiento» del sistema (queda casi sin partículas).
 *   N2Phaser.montar(root, canvasJuego, () => S, W, H)  →  { destruir() }                          */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api; else root.N2Phaser = api;
})(typeof window !== 'undefined' ? window : globalThis, function (root) {
  'use strict';
  const RUTA = 'engine/vendor/phaser.min.js?v=3801';
  let cargando = null;
  const api = {};

  const apagado = () => { try { return /[?&]fx=0\b/.test(root.location.search); } catch (e) { return false; } };
  const reducido = () => { try { return !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } };

  function cargarPhaser() {
    if (root.Phaser) return Promise.resolve(root.Phaser);
    if (cargando) return cargando;
    cargando = new Promise((ok, mal) => {
      const s = root.document.createElement('script'); s.src = RUTA; s.async = true;
      s.onload = () => (root.Phaser ? ok(root.Phaser) : mal(new Error('sin Phaser')));
      s.onerror = () => { cargando = null; mal(new Error('no se pudo cargar Phaser')); };
      root.document.head.appendChild(s);
    });
    return cargando;
  }

  // Cada ambiente: textura, color, dirección y ritmo. «k» (0..1) = velocidad del juego, así el viento acompaña tu carrera.
  const AMB = {
    dunas:  { tex: 'n2_raya', tint: [0xf5d9a0, 0xe8b872, 0xfff0c8], y: [250, 540], freq: 28, vida: [800, 1400], vx: [-820, -420], vy: [-10, 30], esc: [1.1, 0.4], alfa: [0.5, 0], mezcla: 'NORMAL' },
    mina:   { tex: 'n2_chispa', tint: [0x7fe9ff, 0xffd35a, 0xff9a3a], y: [60, 540], freq: 55, vida: [2200, 3800], vx: [-130, -50], vy: [-60, -15], esc: [1.1, 0], alfa: [0.95, 0], mezcla: 'ADD' },
    cielo:  { tex: 'n2_punto', tint: [0xffffff, 0xd9c4ff, 0xbfeaff], y: [0, 540], freq: 30, vida: [900, 1700], vx: [-900, -450], vy: [-8, 8], esc: [1.3, 0.3], alfa: [0.8, 0], mezcla: 'ADD' },
    templo: { tex: 'n2_punto', tint: [0xffa347, 0xff6a3a, 0xe3b8ff], y: [300, 560], freq: 45, vida: [2000, 3400], vx: [-100, -30], vy: [-110, -35], esc: [1.0, 0], alfa: [1, 0], mezcla: 'ADD' },
  };

  function montar(contenedor, lienzoJuego, leerS, W, H) {
    const nulo = { destruir() {} };
    if (apagado() || !contenedor || !leerS) return nulo;
    let juego = null, muerto = false;

    cargarPhaser().then(Phaser => {
      if (muerto) return;
      const caja = root.document.createElement('div');
      caja.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:' + lienzoJuego.style.width + ';aspect-ratio:' + W + '/' + H + ';max-height:100vh;pointer-events:none;overflow:hidden';
      contenedor.appendChild(caja);

      class Escena extends Phaser.Scene {
        constructor() { super('n2fx'); this.em = {}; this.actual = null; this.k = 0.5; }
        create() {
          const g = this.make.graphics({ x: 0, y: 0, add: false });
          g.fillStyle(0xffffff, 1); g.fillCircle(8, 8, 8); g.generateTexture('n2_punto', 16, 16); g.clear();
          g.fillStyle(0xffffff, 0.35); g.fillCircle(16, 16, 16); g.fillStyle(0xffffff, 1);                              // chispa de 4 puntas con halo
          g.fillTriangle(16, 0, 20, 16, 12, 16); g.fillTriangle(16, 32, 20, 16, 12, 16); g.fillTriangle(0, 16, 16, 12, 16, 20); g.fillTriangle(32, 16, 16, 12, 16, 20);
          g.generateTexture('n2_chispa', 32, 32); g.clear();
          g.fillStyle(0xffffff, 1); g.fillRoundedRect(0, 0, 64, 4, 2); g.generateTexture('n2_raya', 64, 4); g.destroy();
          const self = this, red = reducido();
          Object.keys(AMB).forEach(id => {
            const a = AMB[id], f = () => self.k;
            const e = this.add.particles(W + 40, 0, a.tex, {
              x: { min: W + 20, max: W + 120 }, y: { min: a.y[0], max: a.y[1] },
              lifespan: { min: a.vida[0], max: a.vida[1] },
              speedX: { onEmit: () => (a.vx[0] + Math.random() * (a.vx[1] - a.vx[0])) * (0.55 + 0.9 * f()) },
              speedY: { min: a.vy[0], max: a.vy[1] },
              scale: { start: a.esc[0], end: a.esc[1] },
              alpha: { start: a.alfa[0] * (red ? 0.4 : 1), end: a.alfa[1] },
              tint: a.tint, blendMode: a.mezcla, frequency: red ? a.freq * 3 : a.freq, quantity: 1, emitting: false,
              rotate: id === 'dunas' ? 0 : { min: 0, max: 360 },
            });
            this.em[id] = e;
          });
        }
        poner(id) {
          if (id === this.actual) return;
          if (this.actual && this.em[this.actual]) this.em[this.actual].stop();   // las que ya viven se apagan solas (fundido natural)
          this.actual = id;
          const e = this.em[id]; if (!e) return;
          e.start();
        }
        update() {
          let S = null; try { S = leerS(); } catch (er) { S = null; }
          if (!S) return;
          const jugando = S.est === 'play' && !S.pausa;
          const v = Math.min(1, Math.max(0, (S.v || 0) / 700));
          this.k += (v - this.k) * 0.08;
          const amb = S.puente || S.fase === 'puente' ? 'templo' : S.amb;
          this.poner(AMB[amb] ? amb : 'dunas');
          // en pausa o al terminar se congelan las partículas (el canvas queda estático detrás del menú)
          Object.keys(this.em).forEach(id => { this.em[id].timeScale = jugando ? 1 : 0; });
          caja.style.visibility = (S.est === 'play' || S.est === 'pausa') ? 'visible' : 'hidden';
        }
      }

      juego = new Phaser.Game({
        type: Phaser.AUTO, parent: caja, width: W, height: H, transparent: true, banner: false,
        audio: { noAudio: true }, input: { mouse: false, touch: false, keyboard: false, gamepad: false },
        scale: { mode: Phaser.Scale.NONE }, fps: { target: 60, smoothStep: true }, render: { antialias: true, powerPreference: 'low-power' },
        scene: Escena,
      });
      api._juego = juego;   // solo lectura, para pruebas
      const c = juego.canvas; if (c) c.style.cssText = 'width:100%;height:100%;display:block;pointer-events:none';
    }).catch(() => { /* sin Phaser el juego se ve igual que antes */ });

    return {
      destruir() {
        muerto = true;
        try { if (juego) juego.destroy(true); } catch (e) { /* nada */ }
        juego = null;
      },
    };
  }

  api.montar = montar; api._AMB = AMB;
  return api;
});
