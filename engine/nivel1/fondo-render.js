/* Fondo del bosque en capas, con tres zonas que se funden al avanzar y movimiento propio (nubes, islas que flotan,
 * cascada, rayos, pétalos, luciérnagas y bambú que se mece). Si falta la imagen principal devuelve false. */
(function () {
  'use strict';
  const img = src => { const i = new Image(); if (window.PrioridadCarga && PrioridadCarga.urgente) PrioridadCarga.urgente(i); i.src = src; return i; };
  const E = 'assets/environment/';
  const I = { valle: img('assets/nivel1/fondo_render/valle.webp'),
    montes: img(E + 'backgrounds/scenery/mountains_ice.webp'), islas: img(E + 'backgrounds/scenery/floating_islands_sakura.webp'), nube: img(E + 'levels/nivel1/nubes/nube_01.webp') };
  const lista = i => i.complete && i.naturalWidth > 0;
  const mod = (a, m) => ((a % m) + m) % m;
  const CORTES = [6000, 13000], FUNDE = 1100;   // dónde cambia la zona (distancia recorrida)
  let tira = null;

  function cielo(cx, W, H, c) { const g = cx.createLinearGradient(0, 0, 0, H * .85); g.addColorStop(0, c[0]); g.addColorStop(.55, c[1]); g.addColorStop(1, c[2]); cx.fillStyle = g; cx.fillRect(0, 0, W, H); }
  // repite una capa a lo ancho: par = cuánto sigue a la cámara (lejos = poco)
  // copia apagada (menos color, tono frío) de cada imagen; se calcula una sola vez y respeta la transparencia
  const APAGADAS = new Map();
  function apagada(im) {
    let c = APAGADAS.get(im); if (c) return c;
    c = document.createElement('canvas'); const k = Math.min(1, 900 / im.naturalWidth); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
    const g = c.getContext('2d'); g.drawImage(im, 0, 0, c.width, c.height);
    g.globalCompositeOperation = 'saturation'; g.globalAlpha = .68; g.fillStyle = '#808080'; g.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 1; g.fillStyle = 'rgba(40,62,92,.5)'; g.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = 'destination-in'; g.drawImage(im, 0, 0, c.width, c.height);
    APAGADAS.set(im, c); return c;
  }
  function capa(cx, im, W, cam, par, y, ancho, hueco, alfa, fase) {
    if (!lista(im)) return;
    const alto = ancho * im.naturalHeight / im.naturalWidth, paso = ancho + hueco, antes = cx.globalAlpha;
    cx.globalAlpha = antes * alfa;
    for (let x = -mod(cam * par + (fase || 0), paso); x < W; x += paso) cx.drawImage(apagada(im), x, y, ancho, alto);
    cx.globalAlpha = antes;
  }
  const nubes = (cx, W, cam, t, alfa) => {
    capa(cx, I.nube, W, cam, .05, 40, 520, 430, alfa * .75, t * 9);
    capa(cx, I.nube, W, cam, .11, 190, 330, 560, alfa * .55, t * 20 + 300);
  };

  // la cascada corre de verdad: su propio trozo de la imagen se desplaza hacia abajo en bucle; el estanque ondula
  function agua(cx, x, H, t, W) {
    const k = H / 768, w = tira.width / 2;
    for (const base of [x, x + tira.width]) for (const espejo of [false]) {
      const izq = x0 => Math.round(espejo ? tira.width - (x0[0] + x0[1]) * k : x0[0] * k);
      // cascada
      let sx = izq([905, 62]), an = Math.round(62 * k), y0 = Math.round(398 * k), al = Math.round(118 * k), d = Math.floor((t * 85) % al);
      if (base + sx < W && base + sx + an > 0) {
        // se compone aparte y se difuminan los bordes para que no se vea un recuadro
        const c = agua.c || (agua.c = document.createElement('canvas')), g = c.getContext('2d');
        c.width = an; c.height = al;
        g.drawImage(tira, sx, y0, an, al - d, 0, d, an, al - d);
        if (d) g.drawImage(tira, sx, y0 + al - d, an, d, 0, 0, an, d);
        g.globalCompositeOperation = 'destination-in';
        for (const [x1, y1] of [[an, 0], [0, al]]) { const m = g.createLinearGradient(0, 0, x1, y1);
          m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(.3, '#000'); m.addColorStop(.7, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = m; g.fillRect(0, 0, an, al); }
        cx.globalAlpha = .85; cx.drawImage(c, base + sx, y0); cx.globalAlpha = 1;
        for (let i = 0; i < 9; i++) { const f = (t * .9 + i * .113) % 1;   // espuma al caer
          cx.fillStyle = 'rgba(255,255,255,' + (.5 * (1 - f)) + ')'; cx.beginPath();
          cx.arc(base + sx + an * ((i * .37) % 1), y0 + al - 4 - Math.sin(f * 3.14) * 16, 2 + f * 5, 0, 6.283); cx.fill(); }
      }
      // estanque
      sx = izq([760, 240]); an = Math.round(240 * k);
      if (base + sx < W && base + sx + an > 0) for (let y = Math.round(527 * k), i = 0; y < 576 * k; y += 3, i++)
        cx.drawImage(tira, sx, y, an, 3, base + sx + Math.sin(t * 2.6 + i * .9) * 3.2, y, an, 3);
    }
  }
  function valle(cx, cam, W, H, t) {
    if (!tira) {   // pintura original nítida y a todo color; los extremos se funden (sin copia en espejo)
      const w = Math.round(I.valle.naturalWidth * H / I.valle.naturalHeight), O = 220;
      const c = document.createElement('canvas'), f = document.createElement('canvas'); c.width = w - O; c.height = f.height = H; f.width = O;
      const g = c.getContext('2d'), q = f.getContext('2d'); g.drawImage(I.valle, 0, 0, w, H);
      q.drawImage(I.valle, O - w, 0, w, H); q.globalCompositeOperation = 'destination-in';
      const m = q.createLinearGradient(0, 0, O, 0); m.addColorStop(0, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = m; q.fillRect(0, 0, O, H);
      g.drawImage(f, 0, 0); tira = c; }
    const x = -mod(cam * .18, tira.width);
    cx.drawImage(tira, x, 0); cx.drawImage(tira, x + tira.width, 0);
    agua(cx, x, H, t, W);
    // brillos de la cascada (también en la copia en espejo)
    const k = H / 768;
    for (const base of [x, x + tira.width]) for (const [cxw, s] of [[935 * k, 1]]) {
      const px = base + cxw; if (px < -60 || px > W + 60) continue;
      cx.fillStyle = 'rgba(255,255,255,.55)';
      for (let i = 0; i < 14; i++) { const yy = 392 + mod(t * 150 + i * 31, 125); cx.fillRect(px - 36 + (i * 17) % 70, yy * k, 2.5, 16); }
    }
  }
  const ARB = ['a', 'b', 'c', 'd'].map(n => img(E + 'props/nature/sakura_tree_' + n + '.webp'));
  function profundidad(cx, cam, W, H, t) {
    cx.globalAlpha = .85;
    for (let i = Math.floor((cam * .45 - 500) / 830); i * 830 - cam * .45 < W; i++) {
      const im = ARB[mod(i, 4)]; if (!lista(im)) continue;
      const h = 330 + mod(i * 67, 90), w = h * im.naturalWidth / im.naturalHeight;
      cx.drawImage(im, i * 830 - cam * .45 + Math.sin(t * .8 + i) * 2, 578 - h, w, h);
    }
    cx.globalAlpha = 1;
    const br = cx.createLinearGradient(0, 180, 0, 580); br.addColorStop(0, 'rgba(255,232,214,0)'); br.addColorStop(1, 'rgba(255,232,214,.5)'); cx.fillStyle = br; cx.fillRect(0, 180, W, 400);
    cx.save(); cx.globalCompositeOperation = 'lighter'; cx.fillStyle = 'rgba(255,214,150,.06)';
    for (let i = 0; i < 4; i++) { const a = 120 + i * 270 + Math.sin(t * .35 + i * 2) * 50; cx.beginPath(); cx.moveTo(a, 0); cx.lineTo(a + 80, 0); cx.lineTo(a - 180, 590); cx.lineTo(a - 320, 590); cx.fill(); }
    cx.restore();
  }
  function cumbres(cx, cam, W, H, t) {
    cielo(cx, W, H, ['#3d5570', '#77899c', '#a9a8a8']);
    capa(cx, I.montes, W, cam, .06, 150, 1100, -120, .85);
    nubes(cx, W, cam, t, 1);
    capa(cx, I.islas, W, cam, .17, 185 + Math.sin(t * .7) * 9, 1000, 160, 1, 240);
  }
  function anochecer(cx, cam, W, H, t) {
    cielo(cx, W, H, ['#161a2e', '#33405c', '#6d6a78']);
    cx.fillStyle = 'rgba(255,244,214,.95)'; cx.beginPath(); cx.arc(W * .74 - cam * .004 % 200, 130, 52, 0, 6.283); cx.fill();
    for (let i = 0; i < 60; i++) { cx.fillStyle = 'rgba(255,255,255,' + (.35 + .35 * Math.sin(t * 2 + i)) + ')'; cx.fillRect(mod(i * 211 - cam * .01, W), (i * 83) % 300, 2.5, 2.5); }
    capa(cx, I.montes, W, cam, .06, 200, 950, 40, .5, 500);
    capa(cx, I.islas, W, cam, .17, 170 + Math.sin(t * .6) * 10, 1150, 90, .9);
    cx.fillStyle = 'rgba(30,14,70,.34)'; cx.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) { const px = mod(i * 157 - cam * .5 + Math.sin(t * .8 + i) * 40, W), py = 260 + (i * 61) % 300 + Math.sin(t + i * 2) * 22;
      cx.fillStyle = 'rgba(255,230,120,' + (.45 + .45 * Math.sin(t * 3 + i)) + ')'; cx.beginPath(); cx.arc(px, py, 3, 0, 6.283); cx.fill(); }
  }
  const ZONAS = [valle, cumbres, anochecer];

  function dibuja(cx, cam, W, H, t) {
    if (!lista(I.valle)) return false;
    let z = 0; while (z < CORTES.length && cam >= CORTES[z]) z++;
    cx.save(); ZONAS[z](cx, cam, W, H, t); if (z === 0) profundidad(cx, cam, W, H, t);
    const falta = z < CORTES.length ? CORTES[z] - cam : Infinity;
    if (falta < FUNDE) { cx.globalAlpha = 1; const a = 1 - falta / FUNDE;
      const f = dibuja.f || (dibuja.f = document.createElement('canvas')); if (f.width !== W) { f.width = W; f.height = H; }
      const g = f.getContext('2d'); ZONAS[z + 1](g, cam, W, H, t); cx.globalAlpha = a; cx.drawImage(f, 0, 0); cx.globalAlpha = 1; }
    // las otras zonas también se enfrían y oscurecen para que resalte lo que se juega
    if (z > 0 || falta < FUNDE) { cx.fillStyle = 'rgba(22,44,80,' + (z > 0 ? .18 : .18 * (1 - falta / FUNDE)) + ')'; cx.fillRect(0, 0, W, H); }
    cx.restore(); return true;
  }
  window.N1fr = { dibuja };
})();
