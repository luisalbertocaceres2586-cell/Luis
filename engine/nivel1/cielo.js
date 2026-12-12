/* engine/nivel1/cielo.js — CIELO NATURAL del Nivel 1: nubes con profundidad, aves, estrellas del anochecer y luz del sol.
   ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
   POR QUÉ EXISTE: antes la posición de cada nube era  S.t · (velocidad + viento(t))  — el viento (que sube y baja) estaba MULTIPLICADO por el
   tiempo total, así que cada ráfaga lanzaba las nubes hacia atrás y hacia adelante cientos de píxeles («van y vienen sin sentido»).
   AHORA: cada nube tiene su posición guardada y se mueve SOLO sumando un pasito  v · dt  (integración).  Nunca retrocede:
     · deriva siempre en el mismo sentido (hacia la izquierda, como el viento del nivel);
     · el viento solo la acelera o frena un poco, y suavizado con un filtro lento (sin tirones);
     · la cámara las desplaza con paralaje según su profundidad (lejanas casi quietas, cercanas más);
     · al salir de pantalla se reciclan por el lado contrario con otra forma y altura (fuera de vista, sin saltos).
   Capas: cirros altos y finos · nubes lejanas (pequeñas, pálidas, con neblina del horizonte) · medias · cercanas (grandes y brillantes).
   Extras: nubes que se iluminan cerca del sol · aves que cruzan en V · estrellas que titilan (cielos de atardecer) · sol que baja despacio · velo cálido según avanzas.
   Todo el arte sale de assets/environment/sky/clouds/ (ya estaba en el repositorio). Sin imágenes cargadas devuelve false y profundidad.js usa su nube de siempre. */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { /** @type {any} */ (root).N1cielo = api; }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const BASE = 'assets/environment/sky/clouds/';
  // nubes blancas/azuladas (cúmulos) · finas (cirros) · cálidas (atardecer)
  const CUMULOS = ['cloud_h03', 'cloud_h05', 'cloud_h06', 'cloud_h02', 'cloud_h07', 'cloud_i01', 'cloud_i03', 'cloud_i04', 'cloud_i05', 'cloud_i07', 'cloud_c01', 'cloud_h10'];
  const CIRROS = ['cloud_i02', 'cloud_i06', 'cloud_h04', 'cloud_h08', 'cloud_h09'];
  const CALIDAS = ['cloud_warm_i01', 'cloud_warm_i02', 'cloud_warm_i03'];
  const RUTAS = CUMULOS.concat(CIRROS);
  const RUTA_CALIDA = 'assets/environment/sky/clouds_warm/';
  // rutas completas (así el empaquetado sin conexión las ve y se pueden pedir todas al empezar, antes de que hagan falta)
  const PRECARGA = [
    'assets/environment/sky/clouds/cloud_h03.png', 'assets/environment/sky/clouds/cloud_h05.png', 'assets/environment/sky/clouds/cloud_h06.png', 'assets/environment/sky/clouds/cloud_h02.png',
    'assets/environment/sky/clouds/cloud_h07.png', 'assets/environment/sky/clouds/cloud_i01.png', 'assets/environment/sky/clouds/cloud_i03.png', 'assets/environment/sky/clouds/cloud_i04.png',
    'assets/environment/sky/clouds/cloud_i05.png', 'assets/environment/sky/clouds/cloud_i07.png', 'assets/environment/sky/clouds/cloud_c01.png', 'assets/environment/sky/clouds/cloud_h10.png',
    'assets/environment/sky/clouds/cloud_i02.png', 'assets/environment/sky/clouds/cloud_i06.png', 'assets/environment/sky/clouds/cloud_h04.png', 'assets/environment/sky/clouds/cloud_h08.png',
    'assets/environment/sky/clouds/cloud_h09.png', 'assets/environment/sky/clouds_warm/cloud_warm_i01.png', 'assets/environment/sky/clouds_warm/cloud_warm_i02.png', 'assets/environment/sky/clouds_warm/cloud_warm_i03.png'
  ];

  // Capas, de la más lejana a la más cercana. ancho = [mín, máx] en px del lienzo 1280×720 · par = paralaje con la cámara · v = deriva en px/s · y = [mín, máx]
  const CAPAS = [
    { id: 'cirro', n: 2, ancho: [560, 860], alto: .42, y: [8, 80], par: .006, v: 2.2, a: .24, bruma: 0, lista: CIRROS },
    { id: 'lejos', n: 4, ancho: [150, 250], alto: 1, y: [150, 285], par: .014, v: 4.0, a: .55, bruma: .42, lista: CUMULOS },
    { id: 'medio', n: 4, ancho: [250, 390], alto: 1, y: [70, 225], par: .032, v: 7.5, a: .74, bruma: .16, lista: CUMULOS },
    { id: 'cerca', n: 3, ancho: [390, 600], alto: 1, y: [18, 150], par: .056, v: 12.5, a: .86, bruma: 0, lista: CUMULOS }
  ];
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;

  // ───────────────────────── lógica pura (se prueba con node) ─────────────────────────
  function crear(W, rnd) {
    rnd = rnd || Math.random;
    const nubes = [];
    CAPAS.forEach((capa, li) => { for (let i = 0; i < capa.n; i++) { const c = { li, x: 0, w: 0, y: 0, key: '', flip: false, fase: rnd() * 6.283, per: .07 + rnd() * .08, amp: 1.5 + rnd() * 2.5, k: .85 + rnd() * .3 }; reroll(c, rnd); c.x = (-260 + (i + rnd() * .8) / capa.n * (W + 900)); nubes.push(c); } });
    return { nubes, W, t: null, vs: .4, aves: { prox: 5 + rnd() * 5, vuelo: null }, estrellas: Array.from({ length: 46 }, () => ({ x: rnd() * 1500, y: rnd() * 170, r: .6 + rnd() * 1.1, f: .6 + rnd() * 1.8, o: rnd() * 6.283 })) };
  }
  /** Nueva forma/altura para una nube (se llama al reciclarla fuera de pantalla). */
  function reroll(c, rnd, sinDisponibles) {
    const capa = CAPAS[c.li]; rnd = rnd || Math.random;
    c.w = lerp(capa.ancho[0], capa.ancho[1], rnd()); c.y = lerp(capa.y[0], capa.y[1], rnd()); c.flip = rnd() < .5; c.k = .85 + rnd() * .3;
    c.key = elegir(capa.lista, rnd); c.cal = rnd() < .4;
    c.pick = rnd();
  }
  function elegir(lista, rnd) { return lista[Math.floor(rnd() * lista.length) % lista.length]; }
  /** Avanza el cielo hasta el instante t. SOLO suma pasitos hacia delante: dt ≥ 0 y la deriva nunca cambia de sentido. */
  function avanzar(E, t, cam, vientoCrudo, rnd) {
    rnd = rnd || Math.random;
    let dt = E.t == null ? 0 : t - E.t; E.t = t; if (!(dt > 0)) dt = 0; dt = Math.min(dt, .1);
    // viento suavizado: constante de tiempo ≈ 4 s → las ráfagas solo aceleran o frenan despacio (rango ≈ ×0.8 … ×1.3)
    E.vs += (vientoCrudo - E.vs) * Math.min(1, dt / 4);
    const m = .8 + .35 * clamp(E.vs, 0, 1.4);
    E.nubes.forEach(c => {
      const capa = CAPAS[c.li]; c.x -= capa.v * m * c.k * dt;                          // deriva: siempre hacia la izquierda
      const sx = c.x - cam * capa.par;
      if (sx < -c.w - 140) { reroll(c, rnd); c.x = cam * capa.par + Math.max(E.W + 60, extremo(E, c, cam, 1) + hueco(c, rnd)); }       // salió por la izquierda → vuelve por la derecha, fuera de vista y separada de sus vecinas
      else if (sx > E.W + 560) { reroll(c, rnd); c.x = cam * capa.par + Math.min(-c.w - 80, extremo(E, c, cam, -1) - c.w - hueco(c, rnd)); }   // la cámara retrocedió mucho → entra por la izquierda
    });
    return dt;
  }
  const pantallaX = (c, cam) => c.x - cam * CAPAS[c.li].par;
  /** Borde más lejano (derecho si dir=1, izquierdo si dir=-1) de las OTRAS nubes de la misma capa: para que no se amontonen al reciclarse. */
  function extremo(E, c, cam, dir) {
    let e = dir > 0 ? -1e9 : 1e9;
    E.nubes.forEach(o => { if (o === c || o.li !== c.li) return; const x = pantallaX(o, cam); e = dir > 0 ? Math.max(e, x + o.w) : Math.min(e, x); });
    return e;
  }
  const hueco = (c, rnd) => 90 + rnd() * 240 + c.w * .12;

  // Bandada de aves: cruza el cielo cada 20-45 s en una V, con aleteo.
  function avesAvanzar(E, dt, rnd) {
    rnd = rnd || Math.random; const A = E.aves;
    if (!A.vuelo) { A.prox -= dt; if (A.prox <= 0) { const dir = rnd() < .5 ? -1 : 1; A.vuelo = { dir, x: dir > 0 ? -120 : E.W + 120, y: 70 + rnd() * 120, v: 38 + rnd() * 22, n: 5 + Math.floor(rnd() * 4), o: rnd() * 6, t: 0 }; } return; }
    const f = A.vuelo; f.t += dt; f.x += f.dir * f.v * dt; f.y += Math.sin(f.t * .35 + f.o) * 3 * dt;
    if ((f.dir > 0 && f.x > E.W + 200) || (f.dir < 0 && f.x < -200)) { A.vuelo = null; A.prox = 20 + rnd() * 25; }
  }

  // ───────────────────────── dibujo ─────────────────────────
  const IMG = {}, TINTES = {};
  function cargar(ruta) { let I = IMG[ruta]; if (!I) { if (typeof Image === 'undefined') return null; I = IMG[ruta] = new Image(); I.src = ruta; } return I.complete && I.naturalWidth ? I : null; }
  function img(k, calida) { return cargar((calida ? RUTA_CALIDA : BASE) + k + '.png'); }
  let precargado = false; function precargar() { if (precargado) return; precargado = true; PRECARGA.forEach(cargar); }
  function hexRgb(h) { const n = parseInt(String(h).replace('#', ''), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  /** Copia de una nube mezclada con un color (neblina del horizonte, luz del sol, atardecer): se hace UNA vez y queda en caché. */
  function tinte(I, clave, col, a) {
    const id = I.src + '|' + clave; let c = TINTES[id]; if (c) return c;
    c = document.createElement('canvas'); c.width = I.naturalWidth; c.height = I.naturalHeight; const x = c.getContext('2d');
    x.drawImage(I, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = a; x.fillStyle = 'rgb(' + col[0] + ',' + col[1] + ',' + col[2] + ')'; x.fillRect(0, 0, c.width, c.height);
    return TINTES[id] = c;
  }
  const VARIANTES = { A: { noche: true, calida: .5, sol: [255, 190, 130] }, B: { noche: false, calida: 0, sol: [255, 236, 190] }, C: { noche: true, calida: .35, sol: [255, 180, 140] } };
  const ESTADOS = new WeakMap();

  function estado(S, W) { let E = ESTADOS.get(S); if (!E) { E = crear(W); ESTADOS.set(S, E); } return E; }
  function progreso(S, W) { return S && S.N && S.N.ancho > W ? clamp(S.cam / (S.N.ancho - W), 0, 1) : 0; }

  /** Posición del sol: baja muy despacio a lo largo del nivel y su halo «respira». */
  function sol(S, W) { const p = progreso(S, W); return { sx: 880 - (S.cam * .02) % 2000, sy: 190 + p * 46, br: 1 + .035 * Math.sin(S.t * .7) }; }

  /** Estrellas que titilan (solo en cielos de atardecer, arriba donde el cielo es oscuro) + velo cálido que crece al avanzar. */
  function velo(k, S, alfa, variante, col) {
    try {
      const cx = k.cx, W = k.W, G = k.G, E = estado(S, W), v = VARIANTES[variante] || VARIANTES.A, p = progreso(S, W);
      if (v.noche) { cx.save(); cx.fillStyle = '#fff'; E.estrellas.forEach(s => { const x = ((s.x - S.cam * .004) % (W + 60) + W + 60) % (W + 60) - 30, a = (.18 + .5 * Math.pow(.5 + .5 * Math.sin(S.t * s.f + s.o), 2)) * (1 - s.y / 230); cx.globalAlpha = alfa * a; cx.beginPath(); cx.arc(x, s.y, s.r, 0, 6.283); cx.fill(); }); cx.restore(); }
      if (p > .01) { const g = cx.createLinearGradient(0, 0, 0, G + 40); g.addColorStop(0, 'rgba(255,170,110,0)'); g.addColorStop(.7, 'rgba(255,170,110,' + (.1 * p).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,150,90,' + (.16 * p).toFixed(3) + ')'); cx.globalAlpha = alfa; cx.fillStyle = g; cx.fillRect(-60, 0, W + 120, G + 40); }
      cx.globalAlpha = 1;
    } catch (e) { /* el cielo nunca debe romper el juego */ }
  }

  /** Dibuja nubes + aves. Devuelve false si aún no hay imágenes (profundidad.js usa entonces su nube de siempre). */
  function nubes(k, S, alfa, sx, sy, variante, horizonte, calidad) {
    try {
      if (typeof document === 'undefined') return false;
      const cx = k.cx, W = k.W, E = estado(S, W), v = VARIANTES[variante] || VARIANTES.A, hz = hexRgb(horizonte || '#ffe3a3'), lite = calidad != null && calidad <= 1;
      precargar(); let algo = false; RUTAS.forEach(r => { if (img(r)) algo = true; }); if (!algo) return false;
      const dt = avanzar(E, S.t, S.cam, k.viento ? k.viento(S.cam + W / 2, S.t) : .4);
      if (!lite) avesAvanzar(E, dt);
      CAPAS.forEach((capa, li) => {
        if (lite && li === 0) return;
        E.nubes.forEach(c => {
          if (c.li !== li) return;
          const calida = v.calida > 0 && li > 0 && c.pick < v.calida;
          const Ic = calida ? (img(CALIDAS[Math.floor(c.pick * 997) % CALIDAS.length], true) || img(c.key)) : img(c.key); if (!Ic) return;
          const x = pantallaX(c, S.cam), w = c.w, h = Math.min(Ic.naturalHeight * w / Ic.naturalWidth * capa.alto, 260), y = c.y + Math.sin(S.t * c.per + c.fase) * c.amp;
          if (x > W + 40 || x + w < -40) return;
          let src = Ic; if (capa.bruma > 0 && !lite) src = tinte(Ic, 'h' + li, hz, capa.bruma);       // lejanas: se funden con la neblina del horizonte
          cx.save(); cx.globalAlpha = alfa * capa.a; if (c.flip) { cx.translate(x + w, y); cx.scale(-1, 1); cx.drawImage(src, 0, 0, w, h); } else cx.drawImage(src, x, y, w, h);
          cx.restore();
          // las nubes cercanas al sol se iluminan (copia cálida, solo si está dentro del brillo del sol)
          const dx = x + w / 2 - sx, dy = y + h / 2 - sy, d = Math.sqrt(dx * dx + dy * dy);
          if (!lite && li > 0 && d < 460) { const warm = tinte(Ic, 'sol', v.sol, .6); cx.save(); cx.globalAlpha = alfa * capa.a * .6 * (1 - d / 460); if (c.flip) { cx.translate(x + w, y); cx.scale(-1, 1); cx.drawImage(warm, 0, 0, w, h); } else cx.drawImage(warm, x, y, w, h); cx.restore(); }
        });
      });
      if (!lite && E.aves.vuelo) aves(cx, E.aves.vuelo, alfa, v.noche);
      cx.globalAlpha = 1; return true;
    } catch (e) { return false; }
  }

  function aves(cx, f, alfa, oscuro) {
    cx.save(); cx.strokeStyle = oscuro ? 'rgba(25,18,48,.6)' : 'rgba(40,52,78,.55)'; cx.lineWidth = 1.5; cx.lineCap = 'round'; cx.globalAlpha = alfa;
    for (let i = 0; i < f.n; i++) {
      const fila = Math.ceil(i / 2), lado = i % 2 ? 1 : -1, bx = f.x - f.dir * fila * 17, by = f.y + (i ? lado * fila * 9 : 0) + Math.sin(f.t * 1.3 + i) * 1.5, s = 7 + (i ? 0 : 1.5), ale = Math.sin(f.t * 8 + i * .9) * s * .8;
      cx.beginPath(); cx.moveTo(bx - s, by - ale * .6); cx.quadraticCurveTo(bx - s * .45, by - s * .45 + ale * .25, bx, by); cx.quadraticCurveTo(bx + s * .45, by - s * .45 + ale * .25, bx + s, by - ale * .6); cx.stroke();
    }
    cx.restore();
  }

  return { crear, avanzar, reroll, pantallaX, avesAvanzar, nubes, velo, sol, CAPAS, RUTAS, CALIDAS, _estado: estado };
});
