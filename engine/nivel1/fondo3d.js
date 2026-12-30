/* Fondo 3D real del bosque (Three.js): montañas, cerros, torii, cerezos y bambú a distintas distancias, con niebla.
 * Se dibuja aparte y se pega en el lienzo del juego. Si no hay WebGL o el equipo va lento, devuelve false
 * y motor.js usa el fondo 2D de siempre. Verlo a mano: ?fondo3d=1 */
(function () {
  'use strict';
  let T = window.THREE, pedido = false; const apagado = !/[?&]fondo3d=1/.test(location.search);   // apagado por defecto: el acabado no convenció
  const FOV = 45, SUELO = 160;            // el suelo del juego (G=560 de 720) queda a 160 sobre el borde inferior
  let r, escena, cam, D, falla = apagado, n = 0, medio = 0, capas = [], bambu = [], hojas, petalos, mat4, q, v, e;
  const azar = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const mat = c => new T.MeshLambertMaterial({ color: c, flatShading: true });

  // ancho visible a una distancia z (con margen): lo que sale por un lado vuelve por el otro
  const ancho = z => 2 * Math.tan(FOV * Math.PI / 360) * (D - z) * (16 / 9) + 500;
  function poner(obj, z, i, total) {
    const span = ancho(z); obj.position.z = z; escena.add(obj);
    capas.push({ obj, span, base: (i + azar() * .6) / total * span });
  }
  function malla(g, m, x, y, z, padre) { const o = new T.Mesh(g, m); o.position.set(x, y, z); padre.add(o); return o; }

  function armar() {
    const lienzo = document.createElement('canvas');
    r = new T.WebGLRenderer({ canvas: lienzo, alpha: true, antialias: false, powerPreference: 'high-performance' });
    r.setSize(768, 432, false);
    lienzo.addEventListener('webglcontextlost', () => { falla = true; });
    escena = new T.Scene(); escena.fog = new T.Fog(0xf0b6b0, 1100, 6200);
    D = 360 / Math.tan(FOV * Math.PI / 360);
    cam = new T.PerspectiveCamera(FOV, 16 / 9, 10, 9000);
    escena.add(new T.HemisphereLight(0xfff0e0, 0x3a4a6a, .95));
    const sol = new T.DirectionalLight(0xffd0a0, .6); sol.position.set(-1, .8, .6); escena.add(sol);
    // suelo que se pierde en el horizonte
    const piso = new T.Mesh(new T.PlaneGeometry(20000, 4800), mat(0x5c8a5a)); piso.rotation.x = -Math.PI / 2;
    piso.position.set(0, SUELO - 40, -2500); escena.add(piso); capas.push({ obj: piso, sigue: true });
    // montañas con nieve (muy lejos)
    for (let i = 0; i < 9; i++) {
      const h = 760 + azar() * 620, g = new T.Group();
      malla(new T.ConeGeometry(h * .85, h, 7), mat(0x6a6aa8), 0, h / 2, 0, g);
      malla(new T.ConeGeometry(h * .24, h * .28, 7), mat(0xfbeff6), 0, h * .87, 0, g);
      g.position.y = SUELO - 120; poner(g, -3600 - (i % 3) * 300, i, 9);
    }
    // cerros redondos
    for (let i = 0; i < 12; i++) {
      const g = new T.Group(), m = malla(new T.SphereGeometry(190 + azar() * 150, 10, 7), mat(i % 2 ? 0x4f8577 : 0x5f9a80), 0, 0, 0, g);
      m.scale.y = .55; g.position.y = SUELO - 50; poner(g, -1800 - (i % 3) * 320, i, 12);
    }
    // torii rojos
    const rojo = mat(0xd8473f);
    for (let i = 0; i < 4; i++) {
      const g = new T.Group();
      for (const x of [-80, 80]) malla(new T.CylinderGeometry(13, 16, 250, 8), rojo, x, 125, 0, g);
      malla(new T.BoxGeometry(260, 26, 40), rojo, 0, 252, 0, g); malla(new T.BoxGeometry(200, 16, 26), rojo, 0, 205, 0, g);
      g.position.y = SUELO - 30; g.rotation.y = .35; poner(g, -800 - (i % 2) * 650, i, 4);
    }
    // cerezos
    const copa = new T.IcosahedronGeometry(70, 0), rosa = [mat(0xff9ec4), mat(0xffc0d9)], tronco = mat(0x6b4a3a);
    for (let i = 0; i < 9; i++) {
      const g = new T.Group(); malla(new T.CylinderGeometry(10, 18, 150, 6), tronco, 0, 75, 0, g);
      for (let k = 0; k < 4; k++) malla(copa, rosa[k % 2], (azar() - .5) * 150, 165 + azar() * 80, (azar() - .5) * 80, g).scale.setScalar(.6 + azar() * .6);
      g.position.y = SUELO - 35; poner(g, -450 - (i % 3) * 420, i, 9);
    }
    // bambú cilíndrico, en una sola llamada de dibujo
    const N = 38, cana = new T.InstancedMesh(new T.CylinderGeometry(1, 1, 1, 7), mat(0x7fbf62), N);
    hojas = new T.InstancedMesh(new T.ConeGeometry(1, 1, 3), mat(0x66a84e), N * 3);
    for (let i = 0; i < N; i++) { const z = -620 - azar() * 1500; bambu.push({ z, span: ancho(z), base: azar() * ancho(z), h: 420 + azar() * 420, r: 6 + azar() * 6, f: azar() * 6 }); }
    cana.frustumCulled = hojas.frustumCulled = false; escena.add(cana, hojas); /** @type {any} */ (bambu).malla = cana;
    // pétalos flotando
    const p = new Float32Array(360); for (let i = 0; i < 360; i += 3) { p[i] = (azar() - .5) * 2600; p[i + 1] = azar() * 800; p[i + 2] = -azar() * 1200; }
    const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(p, 3));
    petalos = new T.Points(pg, new T.PointsMaterial({ color: 0xffd6ea, size: 9 })); petalos.frustumCulled = false; escena.add(petalos);
    mat4 = new T.Matrix4(); q = new T.Quaternion(); v = new T.Vector3(); e = new T.Euler();
  }

  const vuelta = (base, span, cx) => cx + ((((base - cx) % span) + span) % span) - span / 2;
  function mover(x, t) {
    cam.position.set(x, 390 + Math.sin(t * .35) * 6, D); cam.lookAt(x, 360, 0);
    for (const c of capas) c.obj.position.x = c.sigue ? x : vuelta(c.base, c.span, x);
    let k = 0;
    bambu.forEach((b, i) => {
      const bx = vuelta(b.base, b.span, x), mece = Math.sin(t * .9 + b.f) * .025;
      q.setFromEuler(e.set(0, 0, mece));
      /** @type {any} */ (bambu).malla.setMatrixAt(i, mat4.compose(v.set(bx, SUELO - 40 + b.h / 2, b.z), q, new T.Vector3(b.r, b.h, b.r)));
      for (let j = 0; j < 3; j++) {
        const lado = j % 2 ? 1 : -1; q.setFromEuler(e.set(0, 0, -lado * 1.9 + mece * 3));
        hojas.setMatrixAt(k++, mat4.compose(v.set(bx + lado * 34, SUELO + b.h * (.5 + j * .18), b.z), q, new T.Vector3(11, 80, 3)));
      }
    });
    /** @type {any} */ (bambu).malla.instanceMatrix.needsUpdate = hojas.instanceMatrix.needsUpdate = true;
    petalos.position.set(x + Math.sin(t * .2) * 60, -((t * 22) % 260), 0);
  }

  function dibuja(cx, camX, W, H, t) {
    if (falla) return false;
    if (!T && !(T = window.THREE)) {   // entrando desde la portada, Three.js aún no está: se pide una sola vez
      if (!pedido) { pedido = true; const s = document.createElement('script'); s.src = 'engine/vendor/three.min.js'; s.onerror = () => { falla = true; }; document.head.appendChild(s); }
      return false;
    }
    try {
      if (!r) armar();
      const t0 = performance.now();
      mover(camX + W / 2, t); r.render(escena, cam);
      const cielo = cx.createLinearGradient(0, 0, 0, H * .78);
      cielo.addColorStop(0, '#4b4a9c'); cielo.addColorStop(.55, '#b97bb8'); cielo.addColorStop(1, '#ffd0a8');
      cx.fillStyle = cielo; cx.fillRect(0, 0, W, H); cx.drawImage(r.domElement, 0, 0, W, H);
      // equipo lento: tras un calentamiento, si el 3D cuesta demasiado se apaga solo
      if (++n > 20) { medio += (performance.now() - t0 - medio) / Math.min(n - 20, 90); if (n > 110 && medio > 14) falla = true; }
      return true;
    } catch (err) { console.warn('[fondo3d]', err); falla = true; return false; }
  }
  window.N1f3d = { dibuja, estado: () => ({ activo: !falla && !!r, ms: +medio.toFixed(1) }) };
})();
