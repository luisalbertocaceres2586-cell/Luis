/* Diorama 3D del Nivel 1 — «La Senda del Aprendiz Ninja»  (versión ALTERNATIVA, opcional)
 *
 * El juego NO cambia: la lógica, los puzzles, los enemigos, las habilidades, el HUD y el dibujo de plataformas, héroe y objetos siguen siendo
 * los del motor 2D (motor.js). Este módulo solo sustituye el FONDO del bosque: en vez de las capas 2D, dibuja con Three.js una escena en
 * profundidad real (capas con tus imágenes a distinta distancia, niebla, islas flotantes, cerezos, rayos de luz, pétalos y luciérnagas)
 * en un lienzo que va DETRÁS del lienzo 2D, que pasa a ser transparente.
 *
 * Se activa con N1dio.activar() (botón «Diorama 3D» de nivel1.html) o con ?3d=1. Sin eso no se carga nada (ni Three.js).
 * Si Three.js no carga o algo falla, se apaga solo y el motor usa su fondo de siempre (N1prof.bosque original).
 * La cámara 3D sigue a la del motor: el plano z=0 de la escena coincide 1:1 con los píxeles del mundo 2D. */
(function (root) {
  'use strict';
  const D = { on: false, fail: false, listo: false }; root.N1dio = D;
  const SKY = { A: ['#2b2468', '#ff8f6b', '#ffe3a3'], B: ['#3d5a80', '#98c1d9', '#e8f1f2'], C: ['#5c2a6e', '#e86a5c', '#ffd08a'] };
  const R3 = 'assets/nivel1/', RUTA = { lejosA: R3 + 'diorama/lejos_a.webp', lejosB: R3 + 'diorama/lejos_b.webp', medioA: R3 + 'diorama/medio_a.webp', medioB: R3 + 'diorama/medio_b.webp', medioC: R3 + 'diorama/medio_c.webp', cerezo: R3 + 'decorado_extra/cerezo_sakura.webp', isla: R3 + 'terreno/plataforma_piedra_toro.webp' };
  const W = 1280, H = 720, G = 560, D0 = 1000;   // D0: distancia de la cámara al plano de juego (z=0); con ella 1 unidad = 1 px del mundo 2D
  const rnd = (a, b) => a + Math.random() * (b - a);
  const rng = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  let T, rend, scene, cam, grp, S0, sky, texCache = {}, loader, anim = { rayos: [], islas: [], nieblas: [], nubes: null, luci: null }, t0 = 0, lastT = 0, sol = null, halo = null, cvJuego = null;

  function cargarTres() {
    return new Promise(res => {
      if (root.THREE) return res(true);
      const s = document.createElement('script'); s.src = 'engine/vendor/three.min.js'; s.onload = () => res(!!root.THREE); s.onerror = () => res(false); document.head.appendChild(s);
    });
  }
  function activar() {
    if (D.p) return D.p;
    D.p = cargarTres().then(ok => {
      try {
        if (!ok || !root.N1prof || typeof root.N1prof.bosque !== 'function') throw new Error('falta Three.js o N1prof');
        T = root.THREE; const orig = root.N1prof.bosque; D.orig = orig;
        root.N1prof.bosque = function (alfa) {
          if (D.on && !D.fail) { try { if (dibujar(alfa)) return true; } catch (e) { D.fail = true; console.warn('Diorama 3D apagado:', e); apagarLienzo(); } }
          return orig.apply(this, arguments);
        };
        D.on = true; D.listo = true; return true;
      } catch (e) { console.warn('Diorama 3D no disponible:', e.message); D.fail = true; return false; }
    });
    return D.p;
  }
  D.activar = activar;
  D.desactivar = () => { D.on = false; apagarLienzo(); };
  function apagarLienzo() { try { if (rend && rend.domElement) rend.domElement.style.display = 'none'; if (cvJuego) { cvJuego.style.background = ''; cvJuego.style.position = ''; cvJuego.style.zIndex = ''; } } catch (e) { /* nada */ } }

  // ---------- textura con caché (espejada para que no se vean costuras) ----------
  function textura(clave, alCargar) {
    const c = texCache[clave]; if (c && c.tex) { alCargar(c.tex); return; }
    if (c) { c.cbs.push(alCargar); return; }
    const e = texCache[clave] = { tex: null, cbs: [alCargar] };
    loader.load(RUTA[clave], tx => { tx.encoding = T.sRGBEncoding; tx.anisotropy = 4; e.tex = tx; e.cbs.forEach(f => f(tx)); e.cbs.length = 0; }, undefined, () => { /* imagen que falla: se omite esa capa */ });
  }
  const ar = tx => tx.image ? tx.image.width / tx.image.height : 1;
  function lienzoGrad(stops, w, h, horiz) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), g = horiz ? x.createLinearGradient(0, 0, w, 0) : x.createLinearGradient(0, 0, 0, h);
    stops.forEach(s => g.addColorStop(s[0], s[1])); x.fillStyle = g; x.fillRect(0, 0, w, h); return c;
  }
  function brillo() {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, '#fff'); g.addColorStop(.4, '#fffa'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c);
  }

  // ---------- escena ----------
  function crearRender(S) {
    const k = root.N1core; cvJuego = k.cx.canvas; const movil = !!(S.movil || S.dispositivo === 'movil');
    rend = new T.WebGLRenderer({ antialias: false, alpha: false, powerPreference: 'high-performance' });
    rend.setPixelRatio(movil ? 1 : Math.min(root.devicePixelRatio || 1, 1.5)); rend.setSize(W, H, false); rend.outputEncoding = T.sRGBEncoding;
    const c = rend.domElement; c.className = 'n1-3d'; c.style.cssText = 'position:absolute;inset:0;margin:auto;display:block;pointer-events:none';
    c.style.zIndex = '0'; cvJuego.parentNode.insertBefore(c, cvJuego); cvJuego.style.background = 'transparent'; cvJuego.style.position = 'relative'; cvJuego.style.zIndex = '1';   // el lienzo del juego debe quedar ENCIMA del 3D (si no, el 3D lo tapa y no se ve el juego)
    cam = new T.PerspectiveCamera(2 * Math.atan(H / 2 / D0) * 180 / Math.PI, W / H, 50, 12000); loader = new T.TextureLoader();
    D.movil = movil;
  }
  function montar(S) {
    const sk = SKY[S.params && S.params.variante] || SKY.A, ancho = (S.N && S.N.ancho) || 12000, rr = rng(7), movil = D.movil;
    if (grp) { scene.remove(grp); grp.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); }
    if (!scene) scene = new T.Scene();
    grp = new T.Group(); scene.add(grp); anim = { rayos: [], islas: [], nieblas: [], luci: null, nubes: null };
    const cielo = new T.CanvasTexture(lienzoGrad([[0, sk[0]], [.55 * (G + 40) / H, sk[1]], [(G + 40) / H, sk[2]], [1, sk[2]]], 2, 256)); cielo.encoding = T.sRGBEncoding; scene.background = cielo;
    const fogCol = new T.Color(sk[1]).lerp(new T.Color(sk[0]), .35); scene.fog = new T.Fog(fogCol, D0 + 600, D0 + 5200);
    const tinte = f => new T.Color(0xffffff).lerp(new T.Color(sk[1]), f);
    const cx0 = ancho / 2 + W / 2;
    // sol con halo, muy lejos (casi fijo en pantalla)
    const hl = brillo(), disco = new T.Mesh(new T.CircleGeometry(250, 40), new T.MeshBasicMaterial({ color: 0xfff8e2, fog: false })); disco.position.set(0, 0, -4600); disco.userData.fijo = 1; grp.add(disco);
    halo = new T.Mesh(new T.PlaneGeometry(2600, 2600), new T.MeshBasicMaterial({ map: hl, color: new T.Color(sk[2]), transparent: true, opacity: .75, fog: false, depthWrite: false, blending: T.AdditiveBlending })); halo.position.set(0, 0, -4610); halo.userData.fijo = 1; grp.add(halo); sol = disco;
    // capa de fondo: plano ancho con la imagen espejada; la base queda a la altura de pantalla bs
    function capa(clave, d, hs, bs, tint, op, orden) {
      textura(clave, tx => {
        const s = (D0 + d) / D0, ph = hs * s, pw = ancho + 2 * W * s + 3000, tt = tx.clone(); tt.needsUpdate = true; tt.wrapS = T.MirroredRepeatWrapping; tt.repeat.set(pw / (ph * ar(tx)), 1);
        const m = new T.Mesh(new T.PlaneGeometry(pw, ph), new T.MeshBasicMaterial({ map: tt, transparent: true, opacity: op, color: tint, depthWrite: false }));
        m.position.set(cx0, -H / 2 - (bs - H / 2) * s + ph / 2, -d); m.renderOrder = orden; grp.add(m);
      });
    }
    capa('lejosA', 2600, 760, G + 30, tinte(.55), .95, -10);
    capa('lejosB', 1700, 700, G + 30, tinte(.42), .9, -9);
    capa('medioA', 1000, 640, G + 30, tinte(.3), .95, -8);
    capa('medioB', 560, 600, G + 34, tinte(.16), .95, -7);
    capa('medioC', 300, 570, G + 40, tinte(.05), .9, -6);
    // islas de piedra flotantes en el medio plano
    textura('isla', tx => {
      const n = Math.max(4, Math.round(ancho / 1500));
      for (let i = 0; i < n; i++) {
        const d = 700 + rr() * 1500, s = (D0 + d) / D0, hs = 150 + rr() * 110, y = 120 + rr() * 170, x = (i + .2 + rr() * .6) / n * ancho;
        const m = new T.Mesh(new T.PlaneGeometry(hs * s * ar(tx), hs * s), new T.MeshBasicMaterial({ map: tx, transparent: true, alphaTest: .04, color: tinte(.35 + d / 4000), depthWrite: false }));
        m.position.set(x, -H / 2 - (y - H / 2) * s, -d); m.userData = { y0: m.position.y, ph: rr() * 6, a: 10 + rr() * 14 }; m.renderOrder = -5; grp.add(m); anim.islas.push(m);
      }
    });
    // cerezos detrás del plano de juego
    textura('cerezo', tx => {
      const n = Math.round(ancho / 700);
      for (let i = 0; i < n; i++) {
        const d = 260 + rr() * 520, s = (D0 + d) / D0, hs = 330 + rr() * 150, x = (i + rr()) / n * ancho;
        const m = new T.Mesh(new T.PlaneGeometry(hs * s * ar(tx), hs * s), new T.MeshBasicMaterial({ map: tx, transparent: true, alphaTest: .04, color: tinte(.12 + d / 3000), depthWrite: false }));
        m.position.set(x, -H / 2 - (G + 45 - H / 2) * s + hs * s / 2, -d); m.renderOrder = -4; grp.add(m);
      }
    });
    // bancos de niebla a distintas profundidades (se desplazan solos)
    const nb = document.createElement('canvas'); nb.width = 512; nb.height = 128; const nx = nb.getContext('2d');
    for (let i = 0; i < 18; i++) { const x = rr() * 512, y = 40 + rr() * 60, r = 40 + rr() * 60, g = nx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); nx.fillStyle = g; nx.fillRect(0, 0, 512, 128); }
    [[1800, 190, G + 30, .5], [900, 150, G + 36, .45], [380, 120, G + 46, .4]].forEach(([d, hs, bs, op], i) => {
      const s = (D0 + d) / D0, pw = ancho + 2 * W * s + 3000, tx = new T.CanvasTexture(nb); tx.wrapS = T.RepeatWrapping; tx.repeat.set(pw / (hs * s * 4), 1);
      const m = new T.Mesh(new T.PlaneGeometry(pw, hs * s), new T.MeshBasicMaterial({ map: tx, color: new T.Color(sk[2]).lerp(new T.Color(0xffffff), .4), transparent: true, opacity: op, depthWrite: false }));
      m.position.set(cx0, -H / 2 - (bs - H / 2) * s + hs * s / 2, -d); m.renderOrder = -3 + i * .1; m.userData.tx = tx; m.userData.v = (i + 1) * .004; grp.add(m); anim.nieblas.push(m);
    });
    // rayos de luz que entran entre el bambú (no en móvil)
    if (!movil) {
      const rg = lienzoGrad([[0, 'rgba(255,230,170,.0)'], [.25, 'rgba(255,230,170,.55)'], [1, 'rgba(255,230,170,0)']], 4, 128), rt = new T.CanvasTexture(rg); rt.encoding = T.sRGBEncoding;
      const n = Math.round(ancho / 480);
      for (let i = 0; i < n; i++) {
        const d = 800 + rr() * 800, s = (D0 + d) / D0, w = (70 + rr() * 150) * s, m = new T.Mesh(new T.PlaneGeometry(w, 1400 * s), new T.MeshBasicMaterial({ map: rt, transparent: true, opacity: .2, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
        m.position.set(i / n * ancho + rr() * 300, -H / 2 - (240 - H / 2) * s, -d); m.rotation.z = .38; m.userData.ph = rr() * 6; m.renderOrder = -2; grp.add(m); anim.rayos.push(m);
      }
    }
    // pétalos y luciérnagas: nube de puntos que sigue a la cámara (siempre detrás del plano de juego)
    function nube(n, col, tam, aditivo, yMin, yMax) {
      const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = rnd(-900, 900); a[i * 3 + 1] = rnd(yMin, yMax); a[i * 3 + 2] = -rnd(60, 1100); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a, 3));
      const p = new T.Points(g, new T.PointsMaterial({ map: hl, color: col, size: tam, transparent: true, depthWrite: false, blending: aditivo ? T.AdditiveBlending : T.NormalBlending, fog: false })); p.frustumCulled = false; grp.add(p); return { p, a, n, ad: aditivo };
    }
    anim.petalos = nube(movil ? 50 : 140, 0xffa6c6, 26, false, -700, 400); anim.luci = nube(movil ? 24 : 60, 0xffe27a, 34, true, -620, 150); t0 = performance.now() / 1000; lastT = t0;
  }

  function dibujar(alfa) {
    const k = root.N1core, S = k && k.S && k.S(); if (!S || !k.cx) return false;
    if (!rend) crearRender(S);
    if (S !== S0) { S0 = S; montar(S); }
    rend.domElement.style.display = 'block';
    const c = cvJuego, e = rend.domElement; if (e.style.width !== c.style.width) { e.style.width = c.style.width; e.style.height = c.style.height; }
    const camY = (root.N1cam && root.N1cam.camY) ? root.N1cam.camY() : 0, cxm = S.cam + W / 2, cym = camY - H / 2, ahora = performance.now() / 1000, dt = Math.min(.05, ahora - lastT); lastT = ahora;
    cam.position.set(cxm, cym, D0); cam.lookAt(cxm, cym, 0);
    // el sol y su halo siguen a la cámara (están en el infinito)
    if (sol) { const sx = cxm + 240 * 5.6 - (S.cam * .02) % 2000, sy = cym + 170 * 5.6 - camY * .0; sol.position.x = halo.position.x = sx; sol.position.y = halo.position.y = sy; }
    anim.islas.forEach(m => { m.position.y = m.userData.y0 + Math.sin(ahora * .5 + m.userData.ph) * m.userData.a; });
    anim.rayos.forEach(m => { m.material.opacity = .13 + .1 * Math.sin(ahora * .5 + m.userData.ph); });
    anim.nieblas.forEach(m => { m.userData.tx.offset.x += m.userData.v * dt; });
    [anim.petalos, anim.luci].forEach(c2 => {
      if (!c2) return; const a = c2.a;
      for (let i = 0; i < c2.n; i++) {
        const j = i * 3;
        if (c2.ad) { a[j] += Math.sin(ahora * .7 + i) * 18 * dt; a[j + 1] += Math.cos(ahora * .9 + i * 2) * 14 * dt; }
        else { a[j] -= 34 * dt; a[j + 1] -= (20 + (i % 5) * 6) * dt; a[j + 2] += Math.sin(ahora + i) * 8 * dt; }
        const mx = W / 2 * (D0 - a[j + 2]) / D0 + 60, my = H / 2 * (D0 - a[j + 2]) / D0 + 60, x0 = cxm - mx, y0 = cym - my;   // lo visible a la profundidad de cada punto
        a[j] = x0 + (((a[j] - x0) % (2 * mx)) + 2 * mx) % (2 * mx); a[j + 1] = y0 + (((a[j + 1] - y0) % (2 * my)) + 2 * my) % (2 * my);
      }
      c2.p.geometry.attributes.position.needsUpdate = true;
    });
    rend.render(scene, cam); return true;
  }
  // ?3d=1 en la dirección: se activa solo; ?3d=0 lo impide
  try { if (/[?&]3d=1\b/.test(root.location.search)) activar(); } catch (e) { /* nada */ }
})(window);
