/* Mundo 9 · Lluvia de Shurikens — PANTALLA con Phaser. Dibuja lo que calcula fisica.js (Matter) y recibe los toques.
   Phaser solo se usa para dibujar (sprites, cámara, texto, entrada); la física corre en pasos fijos de 1/60 s con el mismo Matter que trae Phaser.
     const ctl = Nivel9Escena.crear({ contenedor, zona, cb })   →   ctl.cargar(ronda)  ctl.pausa(bool)  ctl.ayuda(bool)  ctl.destruir()
   cb: { listo(), tiro(info), evento(ev), fin(res), sfx(nombre, dato) } — la página (nivel9.html) pone el HUD, las preguntas y el sonido. */
(/** @param {any} root @param {(...deps: any[]) => any} factory */ function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api; else root.Nivel9Escena = api;
})(typeof window !== 'undefined' ? window : globalThis, function (root) {
  'use strict';
  const F = root.Nivel9Fisica || (typeof require === 'function' ? require('./fisica.js') : null);
  const NV = root.Nivel9Niveles || (typeof require === 'function' ? require('./niveles.js') : null);
  const RUTA = 'engine/vendor/phaser.min.js?v=3801';
  const VW = 1600, VH = 720;   // el mundo mide 1600 de ancho: se ve completo (en pantallas 2:1 casi sin franjas)
  let cargando = null;
  const api = {};
  const webp = p => (root.NJ_WEBP && root.NJ_WEBP.una ? root.NJ_WEBP.una(p) : p);
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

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

  /** @param {{contenedor:HTMLElement, zona:any, cb:any}} op */
  api.crear = function (op) {
    const ctl = { listo: false, escena: null, juego: null, _cola: [], estado: () => (ctl.escena ? ctl.escena.info() : null) };
    const pend = [];
    ctl.cargar = r => { if (ctl.escena && ctl.listo) ctl.escena.cargar(r); else pend.push(['cargar', r]); };
    ctl.pausa = b => { if (ctl.escena) ctl.escena.pausada = !!b; };
    ctl.ayuda = b => { if (ctl.escena) ctl.escena.ayuda = !!b; };
    ctl.tocarAire = () => { if (ctl.escena) ctl.escena.tocarAire(); };
    ctl.destruir = () => { try { if (ctl.juego) ctl.juego.destroy(true); } catch (e) { } ctl.juego = null; ctl.escena = null; };

    cargarPhaser().then(Phaser => {
      const Matter = Phaser.Physics.Matter.Matter;
      const ZONA = op.zona, cb = op.cb || {};
      const sfx = (n, d) => { try { cb.sfx && cb.sfx(n, d); } catch (e) { } };

      class Escena extends Phaser.Scene {
        constructor() { super('n9'); this.M = null; this.sp = []; this.parts = []; this.acc = 0; this.pausada = false; this.ayuda = true; this.estadoJ = 'vacio'; this.lento = 1; this.shake = 0; }

        preload() {
          const ya = {};
          Object.keys(NV.ARTE).forEach(k => { const p = NV.ARTE[k]; if (/\.(png|webp|jpg)$/.test(p) && !ya[k]) this.load.image(k, webp(p)); });
          [ZONA.fondo, ZONA.lejos, ZONA.suelo].forEach((p, i) => { if (p) this.load.image('zona' + i, webp(p)); });
          this.load.on('loaderror', f => { try { console.warn('[nivel9] no cargó', f.key, f.src); } catch (e) { } });
        }

        create() {
          const g = this.make.graphics({ x: 0, y: 0, add: false });
          const tex = (clave, fn, w, h) => { g.clear(); fn(g); g.generateTexture(clave, w, h); };
          tex('n9_punto', gg => { gg.fillStyle(0xffffff, 1); gg.fillCircle(8, 8, 8); }, 16, 16);
          tex('n9_brillo', gg => { for (let i = 8; i > 0; i--) { gg.fillStyle(0xffffff, 0.12 + (8 - i) * 0.02); gg.fillCircle(32, 32, i * 4); } }, 64, 64);
          tex('n9_astilla', gg => { gg.fillStyle(0xffffff, 1); gg.fillRect(0, 0, 14, 6); }, 14, 6);
          tex('n9_petalo', gg => { gg.fillStyle(0xffffff, 1); gg.fillEllipse(8, 5, 16, 10); }, 16, 10);
          tex('n9_estrella', gg => { gg.fillStyle(0xffffff, 1); gg.fillTriangle(16, 0, 20, 12, 12, 12); gg.fillTriangle(16, 32, 20, 20, 12, 20); gg.fillTriangle(0, 16, 12, 12, 12, 20); gg.fillTriangle(32, 16, 20, 12, 20, 20); }, 32, 32);
          const cam = this.cameras.main; cam.setBounds(0, 0, F.WW, VH); cam.setBackgroundColor(ZONA.cielo ? ZONA.cielo[0] : '#101030');
          this.capaFondo(); this.capaSuelo(); this.honda();
          this.gx = this.add.graphics().setDepth(30);               // cuerdas y puntería
          this.gl = this.add.graphics().setDepth(12);               // cadena kusari
          this.input.on('pointerdown', this.abajo, this); this.input.on('pointermove', this.mueve, this); this.input.on('pointerup', this.arriba, this); this.input.on('pointerupoutside', this.arriba, this);
          this.preparaPantalla();
          this.mundoHecho = false; ctl.escena = this; ctl.listo = true; cb.listo && cb.listo();
          this.time.delayedCall(2200, () => ctl.verificar && ctl.verificar());
          pend.splice(0).forEach(([m, a]) => this[m](a));
        }

        /** El lienzo se ajusta solo al contenedor (no con el modo FIT de Phaser, que se confunde cuando la página está girada por software)
            y los toques se convierten a coordenadas del juego sabiendo si la pantalla está girada (cb.rotacion() → 0, 1 = 90° o −1 = −90°). */
        preparaPantalla() {
          const cv = this.game.canvas, cont = cv.parentNode, IM = this.game.input, SM = this.game.scale;
          const ajustar = () => { const cw = cont.clientWidth || root.innerWidth, ch = cont.clientHeight || root.innerHeight, k = Math.min(cw / VW, ch / VH); cv.style.width = Math.floor(VW * k) + 'px'; cv.style.height = Math.floor(VH * k) + 'px'; cv.style.margin = '0'; };
          ajustar(); ctl.ajustar = ajustar; root.addEventListener('resize', ajustar);
          if (root.ResizeObserver) { try { new root.ResizeObserver(ajustar).observe(cont); } catch (e) { } }
          let ult = [0, 0]; const tp0 = IM.transformPointer.bind(IM);
          IM.transformPointer = function (pointer, px, py, wasMove) { ult = [px, py]; return tp0(pointer, px, py, wasMove); };
          const mapa = () => {
            const b = cv.getBoundingClientRect(), r = (cb.rotacion && cb.rotacion()) || 0, px = ult[0], py = ult[1];
            if (!r) return { x: (px - b.left) * VW / b.width, y: (py - b.top) * VH / b.height };
            const cu = r > 0 ? py - b.top : b.bottom - py, cvv = r > 0 ? b.right - px : px - b.left;
            return { x: cu * VW / b.height, y: cvv * VH / b.width };
          };
          SM.transformX = () => mapa().x; SM.transformY = () => mapa().y;
        }

        // ------------------------------------------------------------------------------ fondo
        capaFondo() {
          const Z = ZONA, W = VW, H = VH;
          if (Z.fondo && /\.jpg$/.test(Z.fondo)) {
            const t = this.textures.get('zona0').getSourceImage(), k = H / t.height;
            this.bg1 = this.add.tileSprite(0, 0, W, H, 'zona0').setOrigin(0).setScrollFactor(0).setDepth(-50); this.bg1.setTileScale(k, k); this.bg1.k = 0.12;
          } else {
            const c = this.textures.createCanvas('n9_cielo', 4, 256), cx = c.getContext(), gr = cx.createLinearGradient(0, 0, 0, 256);
            gr.addColorStop(0, Z.cielo[0]); gr.addColorStop(1, Z.cielo[1]); cx.fillStyle = gr; cx.fillRect(0, 0, 4, 256); c.refresh();
            this.add.image(0, 0, 'n9_cielo').setOrigin(0).setDisplaySize(W, H).setScrollFactor(0).setDepth(-60);
            if (Z.lejos) { const t = this.textures.get('zona1').getSourceImage(); this.bg2 = this.add.tileSprite(0, F.GY - 330, W, 401, 'zona1').setOrigin(0).setScrollFactor(0).setDepth(-55); this.bg2.k = 0.08; this.bg2.setTileScale(1, 1); }
            if (Z.fondo) { const im = this.add.image(W * 0.52, 190, 'zona0').setScrollFactor(0.05).setDepth(-52).setAlpha(0.95); im.setDisplaySize(1180, 1180 * 735 / 2125); }
          }
          // decorados lejanos de cada zona
          const deco = { bosque: [['cerezo', 760, 240, 0.9], ['farol', 1180, 90, 0.7], ['torii', 1480, 120, 0.9]], mina: [['cristalFondo', 700, 150, 1], ['cristalFondo2', 1250, 160, 1.1], ['cristalFondo', 1560, 110, 0.9]], cielo: [['nubeA', 650, 400, 1], ['nubeB', 1100, 330, 1.2], ['nubeA', 1500, 440, 0.9]], templo: [['farol', 840, 100, 1], ['farol', 1340, 100, 1], ['torii', 1580, 110, 0.9]] }[Z.id] || [];
          deco.forEach(([k, x, y, e]) => { const im = this.add.image(x, F.GY - y * 0.0 - 6, k).setOrigin(0.5, 1).setDepth(-30).setAlpha(Z.id === 'cielo' ? 0.8 : 0.9); const hh = Z.id === 'cielo' ? 150 : (y > 200 ? 250 : y + 90); if (Z.id === 'cielo') im.setPosition(x, y).setOrigin(0.5, 0.5); const s = hh * e / im.height; im.setScale(s); });
        }
        capaSuelo() {
          const GY = F.GY, Z = ZONA;
          if (Z.suelo) {
            const t = this.textures.get('zona2').getSourceImage(), alto = 118, k = alto / t.height;
            this.suelo = this.add.tileSprite(0, GY - 16, F.WW + 400, alto, 'zona2').setOrigin(0, 0).setDepth(-10); this.suelo.setTileScale(k, k);
            this.add.rectangle(0, GY + alto - 16, F.WW + 400, VH, Phaser.Display.Color.HexStringToColor(Z.cielo[0]).color, 1).setOrigin(0, 0).setDepth(-11);
          } else {
            this.add.rectangle(0, GY + 6, F.WW + 400, VH, 0xfff3ff, 0.96).setOrigin(0, 0).setDepth(-10);
            for (let x = -40; x < F.WW + 200; x += 170) { const n = this.add.image(x, GY + 10, x % 340 ? 'nubeA' : 'nubeB').setOrigin(0.5, 0.6).setDepth(-9).setAlpha(0.95); n.setScale(170 / n.width); }
          }
        }
        honda() {   // Lanzador KUSARI: poste de bambú con anillo de hierro; la cadena (dibujarLiga) va del anillo al shuriken que jalas
          const rx = F.SX + 8, ry = F.SY - 58, H = (F.GY - 8 - ry) / 0.89;   // el anillo (11 % desde arriba) queda justo sobre el shuriken en reposo
          this.poste = this.add.image(rx - (0.53 - 0.5) * H * 0.474, F.GY - 8, 'poste').setOrigin(0.5, 1).setDepth(-5); this.poste.setScale(H / this.poste.height);
          this.poste.x = rx - (0.53 - 0.5) * this.poste.displayWidth;
          this.anillo = { x: rx, y: ry }; this.bolsa = { x: F.SX, y: F.SY };
        }

        // ------------------------------------------------------------------------------ ronda
        cargar(r) {
          this.limpiarRonda();
          this.ronda = r; this.tirosCola = r.tiros.slice(); this.tirosUsados = 0; this.tropiezos = 0; this.ganada = false; this.finEnviado = false;
          const M = this.M = F.crear(Matter, r.def); M.asentar(170); this.acc = 0; this.lento = 1;
          this.sp = []; M.piezas.forEach(P => this.spritePieza(P));
          this.estaticosSprites = [];
          (r.def.estaticos || []).forEach(s => { const im = this.add.image(s.x, s.y - s.h / 2 - 6, s.img || 'plataforma').setOrigin(0.5, 0.17).setDepth(1); im.setScale((s.w * 2.0) / im.width); this.estaticosSprites.push(im); });
          this.bolsa.x = F.SX; this.bolsa.y = F.SY; this.proy = null; this.apunta = false;
          this.cameras.main.setScroll(0, 0); this.camObjetivo = 0; this.camPausa = 0;
          this.siguienteTiro(); sfx('ronda');
        }
        limpiarRonda() {
          if (this.M) { try { this.M.limpiar(); } catch (e) { } }
          this.sp.forEach(s => { s.img && s.img.destroy(); s.txt && s.txt.destroy(); }); this.sp = [];
          (this.estaticosSprites || []).forEach(s => s.destroy()); this.estaticosSprites = [];
          this.parts.forEach(p => p.o.destroy()); this.parts = [];
          if (this.proySp) { this.proySp.forEach(s => s.o.destroy()); this.proySp = []; }
          if (this.sprBolsa) { this.sprBolsa.destroy(); this.sprBolsa = null; }
          this.M = null; this.estadoJ = 'vacio';
        }
        spritePieza(P) {
          const b = P.body, s = { P, img: null, txt: null };
          s.img = this.add.image(b.position.x, b.position.y, P.img).setDepth(P.slot >= 0 ? 6 : 4);
          const rot = P.rot || 0; if (rot) s.img.setDisplaySize(P.h, P.w); else s.img.setDisplaySize(P.w, P.h);
          if (P.slot >= 0) { s.img.setDisplaySize(P.w + 16, P.h + 18); s.txt = this.add.text(b.position.x, b.position.y, String(P.valor), { fontFamily: 'Lilita One, Trebuchet MS, Verdana, sans-serif', fontSize: '38px', color: '#4a2400', stroke: '#fff0c8', strokeThickness: 5 }).setOrigin(0.5).setDepth(7); }
          if (P.guardia) s.img.setDepth(5);
          this.sp.push(s); return s;
        }

        siguienteTiro() {
          if (this.sprBolsa) { this.sprBolsa.destroy(); this.sprBolsa = null; }
          if (!this.tirosCola.length) { this.estadoJ = 'espera'; return; }
          const tipo = this.tirosCola[0], T = F.TIROS[tipo];
          this.tipoActual = tipo; this.estadoJ = 'listo';
          this.sprBolsa = this.add.image(F.SX, F.SY, T.img).setDepth(13); this.sprBolsa.setDisplaySize(T.r * 2.5, T.r * 2.5 * this.sprBolsa.height / this.sprBolsa.width);
          this.sprBolsa.setScale(0); this.tweens.add({ targets: this.sprBolsa, scaleX: T.r * 2.5 / this.sprBolsa.width, scaleY: T.r * 2.5 / this.sprBolsa.width, duration: 260, ease: 'Back.Out' });
          cb.tiro && cb.tiro({ tipo, restantes: this.tirosCola.length, usados: this.tirosUsados, cola: this.tirosCola.slice() });
        }

        // ------------------------------------------------------------------------------ entrada
        pt(p) { return { x: p.worldX, y: p.worldY }; }
        abajo(p) {
          if (this.pausada || !this.M || this.ganada) return;
          if (this.estadoJ === 'vuelo') { this.tocarAire(); return; }
          if (this.estadoJ !== 'listo') return;
          const w = this.pt(p); if (Math.hypot(w.x - F.SX, w.y - F.SY) < 150) { this.apunta = true; this.mueve(p); sfx('estira'); }
        }
        mueve(p) {
          if (!this.apunta) return;
          const w = this.pt(p); let dx = w.x - F.SX, dy = w.y - F.SY; const d = Math.hypot(dx, dy);
          if (d > F.PULL) { dx = dx / d * F.PULL; dy = dy / d * F.PULL; }
          if (F.SY + dy > F.GY - 30) dy = F.GY - 30 - F.SY;
          this.bolsa.x = F.SX + dx; this.bolsa.y = F.SY + dy;
        }
        arriba() {
          if (!this.apunta) return; this.apunta = false;
          const dx = F.SX - this.bolsa.x, dy = F.SY - this.bolsa.y, v = F.velocidad(dx, dy);
          if (v.u < 0.14) { this.bolsa.x = F.SX; this.bolsa.y = F.SY; return; }
          const tipo = this.tirosCola.shift(); this.tirosUsados++;
          if (this.sprBolsa) { this.sprBolsa.destroy(); this.sprBolsa = null; }
          const Y = this.M.lanzar(tipo, v.vx, v.vy, { x: this.bolsa.x, y: this.bolsa.y });
          this.bolsa.x = F.SX; this.bolsa.y = F.SY; this.estadoJ = 'vuelo'; this.esperaT = 0; this.camPausa = 0;
          sfx('lanza', v.u); cb.tiro && cb.tiro({ tipo: null, restantes: this.tirosCola.length, usados: this.tirosUsados, cola: this.tirosCola.slice(), lanzado: tipo });
        }
        tocarAire() { if (this.M && this.estadoJ === 'vuelo' && this.M.activar()) { /* los eventos del paso lo muestran */ } }

        // ------------------------------------------------------------------------------ partículas ligeras
        p(clave, x, y, o) {
          const im = this.add.image(x, y, clave).setDepth(o.d || 20); if (o.tint != null) im.setTint(o.tint); if (o.add) im.setBlendMode(Phaser.BlendModes.ADD);
          im.setScale(o.s0 == null ? 1 : o.s0); im.setAlpha(o.a0 == null ? 1 : o.a0); if (o.w) im.setDisplaySize(o.w, o.w * im.height / im.width);
          const pp = { o: im, vx: o.vx || 0, vy: o.vy || 0, g: o.g || 0, l: 0, m: o.m || 0.8, s0: im.scaleX, s1: o.s1 == null ? im.scaleX : (o.w ? o.s1 * im.scaleX : o.s1), a0: im.alpha, a1: o.a1 == null ? 0 : o.a1, vr: o.vr || 0, fr: o.fr || 0 };
          this.parts.push(pp); return pp;
        }
        chispas(x, y, n, tint, vel, tam, tex) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), v = rnd(0.3, 1) * vel; this.p(tex || 'n9_punto', x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v - vel * 0.2, g: 600, tint, add: true, s0: tam * rnd(0.6, 1.2) / 16, s1: 0, m: rnd(0.35, 0.8) }); } }
        astillas(x, y, n, tints, vel) { for (let i = 0; i < n; i++) { const a = rnd(-3.4, 0.2), v = rnd(0.35, 1) * vel; const pp = this.p('n9_astilla', x + rnd(-14, 14), y + rnd(-14, 14), { vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 900, tint: pick(tints), s0: rnd(0.8, 1.7), s1: 0.2, m: rnd(0.7, 1.4), vr: rnd(-9, 9), d: 21 }); } }

        // ------------------------------------------------------------------------------ eventos de la física → efectos
        evento(e) {
          cb.evento && cb.evento(e);
          const cam = this.cameras.main;
          if (e.t === 'golpe') {
            if (e.f > 300) { this.chispas(e.x, e.y, Math.min(14, 3 + (e.f / 300) | 0), 0xffe9a0, 260 + e.f * 0.05, 12); sfx('golpe', e.f); }
            if (e.f > 1400) { this.shake = Math.max(this.shake, 0.004); this.p('destello', e.x, e.y, { w: 90, add: true, m: 0.3, s1: 1.8, d: 22 }); }
          } else if (e.t === 'rompe') {
            const s = this.sp.find(q => q.P.id === e.id);
            if (s) { s.img && s.img.destroy(); s.txt && s.txt.destroy(); this.sp.splice(this.sp.indexOf(s), 1); }
            const col = { madera: [0x8a5a2b, 0xb8803c, 0x5a3a1a], piedra: [0x8a8a96, 0x6b6b78, 0xaaa8b4], hielo: [0xbfeaff, 0x7fd4ff, 0xffffff], cristal: [0x7fb4ff, 0xb07fff, 0xdff0ff], tnt: [0xffa347, 0xff6a3a, 0x5a3a1a], guardia: [0x2a2a38, 0xe03030, 0x5a5a6a] }[e.mat] || [0xcccccc];
            this.astillas(e.x, e.y, e.mat === 'piedra' ? 12 : 16, col, 420);
            const burst = { madera: 'astillasImg', piedra: 'escombrosImg', hielo: 'fragmentos', cristal: 'fragCristal' }[e.mat];   // arte de assets/nivel9/destruccion
            if (burst) this.p(burst, e.x, e.y, { w: e.mat === 'madera' ? 130 : 120, m: 0.55, s1: 1.35, a0: 1, d: 21 });
            if (e.mat === 'hielo' || e.mat === 'cristal') this.chispas(e.x, e.y, 8, 0xdff6ff, 300, 10);
            if (e.mat === 'guardia') { this.p('combo', e.x, e.y - 20, { w: 90, add: true, m: 0.5, s1: 1.7, vy: -60, d: 23 }); }
            this.textoFlot(e.x, e.y - 30, '+' + e.pts, '#ffe27a'); sfx('rompe', e.mat);
          } else if (e.t === 'grieta') {
            const s = this.sp.find(q => q.P.id === e.id); if (s) s.img.setTexture(e.etapa === 1 ? 'cristal2' : 'cristal3'); this.chispas(e.x || 0, e.y || 0, 5, 0xbfd8ff, 220, 9); sfx('grieta');
          } else if (e.t === 'explota') {
            this.p('explosion', e.x, e.y, { w: e.r * 1.9, add: false, m: 0.5, s1: 1.25, a0: 1, d: 24 });
            this.p('bomba', e.x, e.y, { w: e.r * 1.4, add: true, m: 0.4, s1: 1.8, d: 25 });
            const c = this.add.circle(e.x, e.y, 10, 0xffffff, 0).setStrokeStyle(6, 0xffe9a0, 0.9).setDepth(23); this.tweens.add({ targets: c, radius: e.r * 1.2, alpha: 0, duration: 420, ease: 'Cubic.Out', onComplete: () => c.destroy() });
            this.chispas(e.x, e.y, 24, 0xffa347, 520, 14); this.shake = Math.max(this.shake, 0.012); sfx('boom');
          } else if (e.t === 'tap') {
            const T = F.TIROS[e.tipo].tap;
            if (T === 'viento') this.p('rafaga', e.x, e.y, { w: 150, add: false, m: 0.6, s1: 1.9, vr: 4, d: 24 });
            else if (T === 'fuego') this.p('tajo', e.x, e.y, { w: 200, add: false, m: 0.45, s1: 1.4, d: 24 });
            else this.p('estallido', e.x, e.y, { w: 110, add: true, m: 0.35, s1: 1.7, d: 24 });
            this.chispas(e.x, e.y, 12, 0xffffff, 300, 10); sfx('tap', T);
          } else if (e.t === 'cuerda') {
            this.cortes = this.cortes || []; this.cortes.push({ ax: e.ax, ay: e.ay, bx: e.bx, by: e.by, t: 0 });
            this.chispas(e.x, e.y, 10, 0xffe9a0, 260, 10); sfx('corta');
          } else if (e.t === 'cae') {
            const s = this.sp.find(q => q.P.slot === e.slot);
            if (e.correcta) { this.ganada = true; this.ganadaT = 0; this.lento = 0.35; this.shake = 0.008; if (s) { s.img.setTexture('placaOk'); this.p('combo', e.x, e.y, { w: 180, add: true, m: 0.8, s1: 1.6, d: 26 }); }
              for (let i = 0; i < 5; i++) this.p('fuegos', rnd(this.cameras.main.scrollX + 300, this.cameras.main.scrollX + 1000), rnd(120, 330), { w: rnd(220, 340), add: true, m: 1.1, s1: 1.3, a0: 0.95, d: 27 });
              this.chispas(e.x, e.y, 30, 0xffe27a, 600, 14); sfx('acierta'); }
            else { this.tropiezos++; if (s) { s.img.setTexture('placaX'); this.textoFlot(e.x, e.y - 40, '✗ ' + s.P.valor, '#ff7a7a', 42); } sfx('tropiezo'); }
          } else if (e.t === 'finProy') { /* el tiro terminó */ }
        }
        textoFlot(x, y, txt, col, size) {
          const t = this.add.text(x, y, txt, { fontFamily: 'Lilita One, Trebuchet MS, Verdana, sans-serif', fontSize: (size || 28) + 'px', color: col || '#fff', stroke: '#2a1000', strokeThickness: 5 }).setOrigin(0.5).setDepth(40);
          this.tweens.add({ targets: t, y: y - 70, alpha: 0, duration: 1000, ease: 'Cubic.Out', onComplete: () => t.destroy() });
        }

        // ------------------------------------------------------------------------------ cuadro a cuadro
        update(_, dtMs) {
          const cam = this.cameras.main, dt = Math.min(dtMs, 100);
          if (this.bg1) this.bg1.tilePositionX = cam.scrollX * this.bg1.k / this.bg1.tileScaleX;
          if (this.bg2) this.bg2.tilePositionX = cam.scrollX * this.bg2.k;
          if (this.M && !this.pausada) {
            this.acc += dt * this.lento;
            let n = 0;
            while (this.acc >= F.DT && n < 8) { this.acc -= F.DT; n++; this.M.paso(); this.M.drenar().forEach(e => this.evento(e)); }
            this.sincronizar(cam, dt);
            this.logica(dt);
          }
          this.dibujarLiga(); this.dibujarFx(dt); this.ambiente(dt);
          if (this.shake > 0.0005) { cam.setFollowOffset && 0; cam.x = rnd(-1, 1) * this.shake * VW * 0.5; cam.y = rnd(-1, 1) * this.shake * VH * 0.5; this.shake *= 0.88; } else { cam.x = 0; cam.y = 0; }
        }
        sincronizar(cam, dt) {
          const M = this.M; this.gx.clear();
          this.sp.forEach(s => {
            const b = s.P.body; if (!s.P.vivo) return;
            s.img.setPosition(b.position.x, b.position.y).setRotation(b.angle + (s.P.rot || 0) * Math.PI / 180);
            if (s.txt) { s.txt.setPosition(b.position.x, b.position.y + 4).setRotation(b.angle); }
          });
          // cuerdas
          M.cuerdas.forEach(c => {
            if (!c.viva) return; const b = c.P.body, fx = b.position.x + Math.sin(b.angle) * (c.P.h / 2 - 4) * -1, fy = b.position.y - Math.cos(b.angle) * (c.P.h / 2 - 4);
            this.gx.lineStyle(5, 0x5a3a1a, 1); this.gx.beginPath(); this.gx.moveTo(c.ax, c.ay); this.gx.lineTo(fx, fy); this.gx.strokePath(); this.gx.lineStyle(2, 0xd9b27a, 1); this.gx.beginPath(); this.gx.moveTo(c.ax, c.ay); this.gx.lineTo(fx, fy); this.gx.strokePath();
          });
          (this.cortes || []).forEach(c => { c.t += dt; const u = c.t / 700; if (u < 1) { this.gx.lineStyle(4, 0x8a5a2b, 1 - u); this.gx.beginPath(); this.gx.moveTo(c.ax, c.ay + u * 40); this.gx.lineTo(c.ax + (c.bx - c.ax) * 0.5, c.ay + (c.by - c.ay) * 0.5 + u * 160); this.gx.strokePath(); } });
          // tiros en el aire
          this.proySp = this.proySp || [];
          const vivos = {}; M.proy.forEach(Y => { vivos[Y.id] = Y; let s = this.proySp.find(q => q.id === Y.id); const T = F.TIROS[Y.tipo];
            if (!s) { const o = this.add.image(Y.body.position.x, Y.body.position.y, T.img).setDepth(15); o.setScale(T.r * 2.5 / o.width); s = { id: Y.id, o, ult: 0 }; this.proySp.push(s); }
            s.o.setPosition(Y.body.position.x, Y.body.position.y).setRotation(Y.body.angle);
            s.ult += dt; if (s.ult > 22) { s.ult = 0; this.p('n9_brillo', Y.body.position.x, Y.body.position.y, { tint: Y.fuego || Y.tipo === 'antarez' ? 0xff8a2a : Y.tipo === 'sakura' ? 0xff8fd0 : Y.tipo === 'kunai' ? 0xff5050 : 0x7fd4ff, add: true, s0: 0.5, s1: 0.05, a0: 0.8, m: 0.45, d: 14 }); }
          });
          this.proySp = this.proySp.filter(s => { if (!vivos[s.id]) { s.o.destroy(); return false; } return true; });
          // cámara
          const first = M.proy[0];
          let objetivo = this.camObjetivo;
          if (first) objetivo = clamp(first.body.position.x - 560, 0, F.WW - VW); else if (this.estadoJ === 'espera' || this.estadoJ === 'vuelo') objetivo = clamp(this.camObjetivo, 0, F.WW - VW);
          if (!first && this.estadoJ === 'listo') { if (this.camPausa > 0) { this.camPausa -= 1; objetivo = this.camObjetivo; } else objetivo = 0; }
          this.camObjetivo = first ? objetivo : (this.estadoJ === 'listo' && this.camPausa <= 0 ? 0 : this.camObjetivo);
          cam.scrollX += (objetivo - cam.scrollX) * clamp(dt / 160, 0, 1);
        }
        logica(dt) {
          const M = this.M;
          if (this.ganada) { this.ganadaT += dt; if (this.ganadaT > 700) this.lento = Math.min(1, this.lento + dt / 900); if (this.ganadaT > 2300 && !this.finEnviado) { this.finEnviado = true; cb.fin && cb.fin({ ok: true, puntos: M.puntos, tiros: this.tirosUsados, restantes: this.tirosCola.length, tropiezos: this.tropiezos, guardias: M.guardiasCaidas }); } return; }
          if (this.estadoJ === 'vuelo') { this.esperaT += dt; if (M.proy.length === 0) { this.estadoJ = 'asienta'; this.esperaT = 0; } }
          else if (this.estadoJ === 'asienta') { this.esperaT += dt; if (M.reposo() || this.esperaT > 7000) { if (this.tirosCola.length) { this.estadoJ = 'listo'; this.camPausa = 25; this.siguienteTiro(); } else if (!this.finEnviado) { this.estadoJ = 'espera'; this.espera2 = 0; } } }
          else if (this.estadoJ === 'espera') { this.espera2 += dt; if (this.espera2 > 900 && !this.finEnviado) { this.finEnviado = true; cb.fin && cb.fin({ ok: false, puntos: M.puntos, tiros: this.tirosUsados, restantes: 0, tropiezos: this.tropiezos, guardias: M.guardiasCaidas }); } }
        }
        dibujarLiga() {
          const g = this.gl; g.clear(); if (!this.M) return;
          const bx = this.bolsa.x, by = this.bolsa.y, listo = this.estadoJ === 'listo';
          const R = this.anillo, ddx = bx - R.x, ddy = by - R.y, L = Math.hypot(ddx, ddy), nn = Math.max(3, Math.round(L / 15)), holgura = Math.max(0, 30 - L * 0.22), ux = ddx / (L || 1), uy = ddy / (L || 1);
          for (let k = 0; k < nn; k++) {   // eslabones: segmentos oscuros con brillo, con curva (holgura) cuando la cadena no está tensa
            const t0 = k / nn, t1 = (k + 0.62) / nn, sg = t => Math.sin(t * Math.PI) * holgura;
            const x0 = R.x + ddx * t0, y0 = R.y + ddy * t0 + sg(t0), x1 = R.x + ddx * t1, y1 = R.y + ddy * t1 + sg(t1), par = k % 2 === 0;
            g.lineStyle(par ? 11 : 8, 0x1c1c28, 1); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.strokePath();
            g.lineStyle(par ? 6 : 3.5, par ? 0x9aa0b8 : 0x6a6f88, 1); g.beginPath(); g.moveTo(x0 - uy * 0.5, y0 + ux * 0.5); g.lineTo(x1 - uy * 0.5, y1 + ux * 0.5); g.strokePath();
          }
          if (this.sprBolsa) { this.sprBolsa.setPosition(bx, by); this.sprBolsa.setRotation(this.sprBolsa.rotation + 0.04 * (this.apunta ? 0.2 : 1)); }
          // puntería: estrellas (assets/nivel9/mira) sobre la trayectoria prevista
          this.mira = this.mira || [];
          let usados = 0;
          if (this.apunta && listo) {
            const dx = F.SX - bx, dy = F.SY - by, v = F.velocidad(dx, dy);
            if (v.u > 0.1) { const pts = F.prediccion(this.tipoActual, v.vx, v.vy, this.ayuda ? 150 : 34, { x: bx, y: by }); pts.forEach((p, i) => { if (i % 3 !== 0) return; const a = this.ayuda ? 0.95 - i / 190 : 0.9 - i / 45; if (a <= 0.05) return;
              let o = this.mira[usados]; if (!o) { o = this.add.image(0, 0, 'miraPunto').setDepth(31); this.mira.push(o); }
              o.setVisible(true).setPosition(p.x, p.y).setAlpha(a).setRotation(i * 0.15); o.setDisplaySize(Math.max(9, 24 - i / 8), Math.max(9, 24 - i / 8)); usados++; }); }
          }
          for (let k = usados; k < this.mira.length; k++) this.mira[k].setVisible(false);
        }
        dibujarFx(dt) {
          const s = dt / 1000;
          this.parts = this.parts.filter(p => {
            p.l += s; const u = p.l / p.m; if (u >= 1) { p.o.destroy(); return false; }
            p.vy += p.g * s; p.o.x += p.vx * s; p.o.y += p.vy * s; p.o.rotation += p.vr * s;
            const sc = p.s0 + (p.s1 - p.s0) * u; p.o.setScale(sc); p.o.setAlpha(p.a0 + (p.a1 - p.a0) * u);
            return true;
          });
        }
        ambiente(dt) {
          const Z = ZONA, cam = this.cameras.main; this.ambT = (this.ambT || 0) + dt; if (this.ambT < 180) return; this.ambT = 0;
          const x = cam.scrollX + rnd(0, VW), y = rnd(-10, 200);
          if (Z.particulas === 'petalos') this.p('n9_petalo', x, y, { vx: rnd(-60, -20), vy: rnd(40, 80), g: 0, tint: pick([0xffb0cf, 0xff8fc0, 0xffd6e6]), s0: rnd(0.7, 1.3), s1: 0.8, a0: 0.9, m: 7, vr: rnd(-2, 2), d: -20 });
          else if (Z.particulas === 'chispas') this.p('n9_brillo', x, rnd(60, 600), { vx: rnd(-10, 10), vy: rnd(-30, -8), tint: pick([0x7fe9ff, 0xb07fff, 0xffd35a]), add: true, s0: rnd(0.12, 0.3), s1: 0.02, a0: 0.9, m: 3, d: -20 });
          else if (Z.particulas === 'motas') this.p('n9_punto', x, rnd(40, 560), { vx: rnd(-90, -40), vy: rnd(-6, 6), tint: 0xffffff, add: true, s0: rnd(0.15, 0.35), s1: 0.05, a0: 0.8, m: 3, d: -20 });
          else this.p('n9_brillo', x, rnd(400, 640), { vx: rnd(-20, 20), vy: rnd(-70, -30), tint: pick([0xffa347, 0xff6a3a, 0xffd35a]), add: true, s0: rnd(0.12, 0.3), s1: 0.02, a0: 0.9, m: 3, d: -20 });
        }
        info() { return { estado: this.estadoJ, tiros: this.tirosCola ? this.tirosCola.slice() : [], usados: this.tirosUsados, ganada: !!this.ganada, tropiezos: this.tropiezos, puntos: this.M ? this.M.puntos : 0, caidas: this.M ? this.M.caidas.slice() : [], scrollX: this.cameras.main.scrollX }; }
      }

      /* Si la GPU del celular no dibuja las imágenes con WebGL (pantalla negra con solo chispas), se pasa sola al modo Canvas y se recuerda.
         ?render=canvas fuerza Canvas · ?render=webgl fuerza WebGL. */
      const pref = () => { try { const q = new URLSearchParams(root.location.search).get('render'); if (q === 'canvas' || q === 'webgl') return q; return root.localStorage.getItem('n9_render') || ''; } catch (e) { return ''; } };
      let usaCanvas = pref() === 'canvas';
      const arrancar = () => {
        ctl.listo = false; ctl.escena = null;
        ctl.juego = new Phaser.Game({
          type: usaCanvas ? Phaser.CANVAS : Phaser.AUTO, parent: op.contenedor, backgroundColor: '#000000', transparent: false, width: VW, height: VH, render: { antialias: true, roundPixels: false, powerPreference: 'high-performance' },
          scale: { mode: Phaser.Scale.NONE }, input: { activePointers: 2, touch: { capture: true } }, scene: [Escena], audio: { noAudio: true }
        });
      };
      const pasarACanvas = () => {
        if (usaCanvas || !ctl.juego) return; usaCanvas = true;
        try { root.localStorage.setItem('n9_render', 'canvas'); } catch (e) { }
        try { ctl.juego.destroy(true); } catch (e) { }
        ctl.juego = null;
        try { const c = root.document.getElementById(op.contenedor); if (c) c.innerHTML = ''; } catch (e) { }
        arrancar();
      };
      ctl.verificar = forzar => {   // mira la imagen ya dibujada: si está toda negra, WebGL no funciona en este aparato
        try {
          const g = ctl.juego; if (!g || usaCanvas || !g.renderer || g.renderer.type !== Phaser.WEBGL) return;
          g.renderer.snapshotArea(0, 0, VW, VH, im => {
            const go = () => {
              try {
                const c = root.document.createElement('canvas'); c.width = 32; c.height = 16; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 32, 16);
                const d = x.getImageData(0, 0, 32, 16).data; let t = 0; for (let i = 0; i < d.length; i += 4) t += d[i] + d[i + 1] + d[i + 2];
                if (forzar || t / (512 * 3) < 6) pasarACanvas();
              } catch (e) { }
            };
            if (im.complete && im.naturalWidth) go(); else im.onload = go;
          });
        } catch (e) { }
      };
      arrancar();
    }).catch(e => { try { op.cb && op.cb.error && op.cb.error(e); } catch (x) { } });
    return ctl;
  };
  return api;
});
