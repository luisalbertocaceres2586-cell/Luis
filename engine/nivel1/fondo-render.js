/* Fondo del bosque en capas, con tres zonas que se funden al avanzar y movimiento propio (nubes, islas que flotan,
 * cascada, rayos, pétalos, luciérnagas y bambú que se mece). Si falta la imagen principal devuelve false. */
(function () {
  'use strict';
  const img = src => { const i = new Image(); if (window.PrioridadCarga && PrioridadCarga.urgente) PrioridadCarga.urgente(i); i.src = src; return i; };
  const E = 'assets/environment/';
  const I = { valle: img('assets/nivel1/fondo_render/valle.webp'), bambu: img('assets/nivel1/fondo_render/bambu.webp'),
    montes: img(E + 'backgrounds/scenery/mountains_ice.webp'), islas: img(E + 'backgrounds/scenery/floating_islands_sakura.webp'), nube: img(E + 'levels/nivel1/nubes/nube_01.webp') };
  const lista = i => i.complete && i.naturalWidth > 0;
  const mod = (a, m) => ((a % m) + m) % m;
  const CORTES = [6000, 13000], FUNDE = 1100;   // dónde cambia la zona (distancia recorrida)
  let tira = null;

  function cielo(cx, W, H, c) { const g = cx.createLinearGradient(0, 0, 0, H * .85); g.addColorStop(0, c[0]); g.addColorStop(.55, c[1]); g.addColorStop(1, c[2]); cx.fillStyle = g; cx.fillRect(0, 0, W, H); }
  // repite una capa a lo ancho: par = cuánto sigue a la cámara (lejos = poco)
  function capa(cx, im, W, cam, par, y, ancho, hueco, alfa, fase) {
    if (!lista(im)) return;
    const alto = ancho * im.naturalHeight / im.naturalWidth, paso = ancho + hueco, antes = cx.globalAlpha;
    cx.globalAlpha = antes * alfa;
    for (let x = -mod(cam * par + (fase || 0), paso); x < W; x += paso) cx.drawImage(im, x, y, ancho, alto);
    cx.globalAlpha = antes;
  }
  const nubes = (cx, W, cam, t, alfa) => {
    capa(cx, I.nube, W, cam, .05, 40, 520, 430, alfa * .75, t * 9);
    capa(cx, I.nube, W, cam, .11, 190, 330, 560, alfa * .55, t * 20 + 300);
  };

  function valle(cx, cam, W, H, t) {
    if (!tira) { const w = Math.round(I.valle.naturalWidth * H / I.valle.naturalHeight), c = document.createElement('canvas'); c.width = w * 2; c.height = H;
      const g = c.getContext('2d'); g.drawImage(I.valle, 0, 0, w, H); g.translate(w * 2, 0); g.scale(-1, 1); g.drawImage(I.valle, 0, 0, w, H); tira = c; }
    const x = -mod(cam * .18, tira.width), medio = tira.width / 2;
    cx.drawImage(tira, x, 0); cx.drawImage(tira, x + tira.width, 0);
    // la cascada corre (también en la copia en espejo)
    const k = H / 768;
    for (const base of [x, x + tira.width]) for (const [cxw, s] of [[935 * k, 1], [tira.width - 935 * k, -1]]) {
      const px = base + cxw; if (px < -60 || px > W + 60) continue;
      cx.fillStyle = 'rgba(255,255,255,.55)';
      for (let i = 0; i < 14; i++) { const yy = 392 + mod(t * 150 + i * 31, 125); cx.fillRect(px - 36 + (i * 17) % 70, yy * k, 2.5, 16); }
    }
    nubes(cx, W, cam, t, .45);
  }
  function cumbres(cx, cam, W, H, t) {
    cielo(cx, W, H, ['#2f6fd0', '#8cc4f2', '#ffe1c4']);
    capa(cx, I.montes, W, cam, .06, 150, 1100, -120, .85);
    nubes(cx, W, cam, t, 1);
    capa(cx, I.islas, W, cam, .17, 185 + Math.sin(t * .7) * 9, 1000, 160, 1, 240);
  }
  function anochecer(cx, cam, W, H, t) {
    cielo(cx, W, H, ['#141040', '#4a2a78', '#c4608c']);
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
    cx.save(); ZONAS[z](cx, cam, W, H, t);
    const falta = z < CORTES.length ? CORTES[z] - cam : Infinity;
    if (falta < FUNDE) { cx.globalAlpha = 1; const a = 1 - falta / FUNDE;
      const f = dibuja.f || (dibuja.f = document.createElement('canvas')); if (f.width !== W) { f.width = W; f.height = H; }
      const g = f.getContext('2d'); ZONAS[z + 1](g, cam, W, H, t); cx.globalAlpha = a; cx.drawImage(f, 0, 0); cx.globalAlpha = 1; }
    // rayos de luz que respiran
    cx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) { const rx = mod(i * 470 - cam * .1, W + 300) - 150; cx.fillStyle = 'rgba(255,230,190,' + (.035 + .02 * Math.sin(t * .8 + i * 2)) + ')';
      cx.beginPath(); cx.moveTo(rx, 0); cx.lineTo(rx + 90, 0); cx.lineTo(rx - 130, H * .8); cx.lineTo(rx - 280, H * .8); cx.fill(); }
    cx.globalCompositeOperation = 'source-over';
    cx.fillStyle = 'rgba(60,45,120,.12)'; cx.fillRect(0, 0, W, H);
    // capa cercana: bambú que se mece y pasa más rápido que el paisaje
    if (lista(I.bambu)) for (let i = 0; i < 2; i++) {
      const bx = mod(i * 860 + 120 - cam * .55, W + 700) - 200, al = 440 + i * 60;
      cx.save(); cx.translate(bx, 610); cx.rotate(Math.sin(t * .9 + i * 1.7) * .018); cx.globalAlpha = .65;
      cx.drawImage(I.bambu, 0, -al, al * I.bambu.naturalWidth / I.bambu.naturalHeight, al); cx.restore();
    }
    for (let i = 0; i < 28; i++) { const cerca = i % 4 === 0, px = mod(i * 197 - cam * (cerca ? 1 : .45) + Math.sin(t + i) * 30, W + 40) - 20, py = mod(i * 89 + t * (cerca ? 46 : 22), H * .76);
      cx.fillStyle = cerca ? 'rgba(255,170,205,.9)' : 'rgba(255,205,225,.65)'; cx.beginPath(); cx.ellipse(px, py, cerca ? 6 : 3.5, cerca ? 3 : 2, t * 1.4 + i, 0, 6.283); cx.fill(); }
    cx.restore(); return true;
  }
  window.N1fr = { dibuja };
})();
