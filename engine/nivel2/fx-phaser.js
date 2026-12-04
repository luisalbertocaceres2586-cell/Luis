/* engine/nivel2/fx-phaser.js — capa visual con PHASER para el Nivel 2.
 * Phaser dibuja SOLO partículas ambientales sobre el canvas del juego (transparente, no recibe toques):
 *   dunas  → arena que el viento arrastra hacia atrás
 *   mina   → chispas de cristal que flotan, con brillo
 *   cielo  → destellos y motas de nube que pasan rápido
 *   templo → brasas y polvo dorado que suben
 * La lógica (preguntas, puertas, checkpoints) NO cambia: esta capa solo LEE el estado S.
 * Seguridad: phaser.min.js se descarga recién al empezar el nivel; si falla, el juego sigue igual.
 * Apagar: ?fx=0 en la dirección, o «reducir movimiento» del sistema (queda casi sin partículas).
 * Rayos de luz suaves que se mecen según el mundo (azul en la mina, dorado en el templo, rosado en el cielo, lunar en las dunas).
 * Además lanza RÁFAGAS en los momentos clave:  ctl.evento('acierto'|'error'|'dano'|'escudo'|'gota'|'checkpoint'|'jefe'|'victoria', x, y)
 *   N2Phaser.montar(root, canvasJuego, () => S, W, H)  →  { destruir(), evento(tipo, x, y) }                          */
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

  // Rayos de luz: color, intensidad máxima y de dónde caen (x en pantalla)
  const RAYOS = {
    dunas:  { tint: 0xcdd8ff, a: 0.10, xs: [700, 800, 880], ang: -0.42 },
    mina:   { tint: 0x6fd6ff, a: 0.16, xs: [150, 420, 700, 900], ang: 0.22 },
    cielo:  { tint: 0xffd9a0, a: 0.15, xs: [200, 480, 760], ang: -0.3 },
    templo: { tint: 0xffc86a, a: 0.17, xs: [130, 400, 640, 880], ang: 0.2 },
  };

  function montar(contenedor, lienzoJuego, leerS, W, H) {
    const nulo = { destruir() {} };
    if (apagado() || !contenedor || !leerS) return nulo;
    let juego = null, muerto = false;
    const cola = [];   // eventos que llegan antes de que Phaser termine de cargar (máx. 8)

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
          g.fillStyle(0xffffff, 1); g.fillRoundedRect(0, 0, 64, 4, 2); g.generateTexture('n2_raya', 64, 4); g.clear();
          g.lineStyle(6, 0xffffff, 1); g.strokeCircle(64, 64, 58); g.generateTexture('n2_aro', 128, 128); g.clear();
          g.fillStyle(0xffffff, 1); g.fillRect(0, 0, 10, 16); g.generateTexture('n2_confeti', 10, 16); g.destroy();
          // textura del rayo: franja vertical que se funde arriba, abajo y en los bordes
          const ct = this.textures.createCanvas('n2_rayo', 96, 512), c2 = ct.getContext();
          const gv = c2.createLinearGradient(0, 0, 0, 512); gv.addColorStop(0, 'rgba(255,255,255,0.9)'); gv.addColorStop(0.55, 'rgba(255,255,255,0.35)'); gv.addColorStop(1, 'rgba(255,255,255,0)');
          c2.fillStyle = gv; c2.fillRect(0, 0, 96, 512);
          c2.globalCompositeOperation = 'destination-in';
          const gh = c2.createLinearGradient(0, 0, 96, 0); gh.addColorStop(0, 'rgba(0,0,0,0)'); gh.addColorStop(0.5, 'rgba(0,0,0,1)'); gh.addColorStop(1, 'rgba(0,0,0,0)');
          c2.fillStyle = gh; c2.fillRect(0, 0, 96, 512); ct.refresh();
          this.rayos = [];
          Object.keys(RAYOS).forEach(id => {
            const R = RAYOS[id];
            R.xs.forEach((x, k) => {
              const im = this.add.image(x, -10, 'n2_rayo').setOrigin(0.5, 0).setBlendMode('ADD').setTint(R.tint).setAlpha(0);
              im.setScale(1.2 + (k % 2) * 0.9, 0.78); im.setRotation(R.ang + (k - 1) * 0.05);
              this.tweens.add({ targets: im, rotation: im.rotation + 0.09, duration: 4200 + k * 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
              this.rayos.push({ im, id, max: R.a * (0.7 + 0.3 * ((k * 37) % 3) / 2), fase: k * 1.7 });
            });
          });
          this.ex = {};
          const radial = (tex, tint, vel, vida, esc, extra) => this.add.particles(0, 0, tex, Object.assign({
            speed: { min: vel[0], max: vel[1] }, angle: { min: 0, max: 360 }, lifespan: { min: vida[0], max: vida[1] },
            scale: { start: esc[0], end: esc[1] }, alpha: { start: 1, end: 0 }, tint, blendMode: 'ADD', emitting: false, rotate: { min: 0, max: 360 },
          }, extra || {}));
          const aro = (tint, fin) => this.add.particles(0, 0, 'n2_aro', { lifespan: 520, speed: 0, scale: { start: 0.15, end: fin }, alpha: { start: 0.85, end: 0 }, tint, blendMode: 'ADD', emitting: false });
          this.ex.acierto = radial('n2_chispa', [0x53e08a, 0xffe27a, 0xffffff, 0x6fd6ff], [160, 460], [500, 1100], [1.3, 0], { gravityY: 260 });
          this.ex.aciertoAro = aro([0x53e08a, 0xffe27a], 1.6);
          this.ex.error = radial('n2_punto', [0xff7a5a, 0xffb0a0], [60, 220], [350, 700], [1.2, 0], { gravityY: -40 });
          this.ex.dano = radial('n2_punto', [0xff3b3b, 0xff8a5a], [120, 420], [400, 800], [1.4, 0], { gravityY: 380 });
          this.ex.escudo = radial('n2_chispa', [0x6fd6ff, 0xb6f0ff, 0xffffff], [100, 340], [500, 950], [1.2, 0]);
          this.ex.escudoAro = aro([0x6fd6ff, 0xffffff], 2.2);
          this.ex.gota = radial('n2_punto', [0x6fd6ff, 0xb6f0ff], [40, 160], [260, 520], [0.9, 0], { gravityY: 220 });
          this.ex.checkpoint = radial('n2_chispa', [0xffe27a, 0xffad58, 0xffffff], [160, 520], [700, 1500], [1.5, 0], { gravityY: 160 });
          this.ex.checkpointAro = aro([0xffe27a, 0xffad58], 3);
          this.ex.jefe = radial('n2_punto', [0xff5a3a, 0xff9a3a, 0xe3b8ff], [200, 620], [700, 1500], [1.6, 0], { gravityY: -80 });
          this.ex.confeti = this.add.particles(0, 0, 'n2_confeti', { x: { min: 0, max: W }, y: -20, lifespan: 2600, speedY: { min: 120, max: 320 }, speedX: { min: -90, max: 90 },
            scale: { min: 0.7, max: 1.4 }, rotate: { min: 0, max: 360 }, tint: [0xffe27a, 0x53e08a, 0xff7fae, 0x6fd6ff, 0xffffff], alpha: { start: 1, end: 0.2 }, emitting: false });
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
        rafaga(tipo, x, y) {
          const E = this.ex; if (!E) return;
          x = typeof x === 'number' ? x : W / 2; y = typeof y === 'number' ? y : H / 2;
          const red = reducido(), n = n0 => (red ? Math.ceil(n0 / 3) : n0), cam = this.cameras.main;
          switch (tipo) {
            case 'acierto': E.acierto.explode(n(26), x, y); if (!red) E.aciertoAro.explode(1, x, y); break;
            case 'error': E.error.explode(n(12), x, y); break;
            case 'dano': E.dano.explode(n(22), x, y); if (!red) { cam.flash(160, 255, 50, 50, true); cam.shake(220, 0.006); } break;
            case 'escudo': E.escudo.explode(n(24), x, y); if (!red) E.escudoAro.explode(1, x, y); break;
            case 'gota': E.gota.explode(n(8), x, y); break;
            case 'checkpoint': E.checkpoint.explode(n(40), x, y); if (!red) { E.checkpointAro.explode(1, x, y); cam.flash(220, 255, 226, 122, true); } break;
            case 'jefe': E.jefe.explode(n(60), W - 80, H / 2); if (!red) { cam.shake(520, 0.012); cam.flash(260, 255, 60, 40, true); } break;
            case 'victoria': if (!red) { E.confeti.start(); this.time.delayedCall(2600, () => E.confeti.stop()); } E.acierto.explode(n(60), W / 2, 220); E.checkpointAro.explode(1, W / 2, 220); break;
            default: break;
          }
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
          while (cola.length) { const q = cola.shift(); this.rafaga(q[0], q[1], q[2]); }
          const v = Math.min(1, Math.max(0, (S.v || 0) / 700));
          this.k += (v - this.k) * 0.08;
          const amb = S.puente || S.fase === 'puente' ? 'templo' : S.amb;
          this.poner(AMB[amb] ? amb : 'dunas');
          const t = this.time.now / 1000, red = reducido();
          this.rayos.forEach(r => {   // cada rayo se enciende en su mundo y se apaga al salir; «respira» despacio
            const meta = r.id === this.actual ? r.max * (0.75 + 0.25 * Math.sin(t * 0.9 + r.fase)) * (red ? 0.5 : 1) : 0;
            r.im.alpha += (meta - r.im.alpha) * 0.04;
          });
          // en pausa o al terminar se congelan las partículas (el canvas queda estático detrás del menú)
          Object.keys(this.em).forEach(id => { this.em[id].timeScale = jugando ? 1 : 0; });
          Object.keys(this.ex).forEach(id => { this.ex[id].timeScale = S.pausa ? 0 : 1; });   // las ráfagas siguen en la pantalla de victoria, solo se detienen con la pausa
          caja.style.visibility = (S.est === 'play' || S.est === 'pausa' || S.est === 'gano') ? 'visible' : 'hidden';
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
      evento(tipo, x, y) { if (!muerto && cola.length < 8) cola.push([tipo, x, y]); },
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
