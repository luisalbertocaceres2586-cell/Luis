/* engine/nivel1/atmosfera.js — ATMÓSFERA de las zonas oscuras del Nivel 1 (solo ambiente: no toca la lógica ni bloquea nada).
   ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
   · CUEVA DE LAS LUCIÉRNAGAS: luciérnagas de verdad. Vagan despacio, titilan cada una a su ritmo (encienden y apagan con suavidad),
     se apartan del héroe y se dispersan cuando das un tajo. Se dibujan ENCIMA de la oscuridad, así brillan donde todo está negro.
   · TEMPLO: motas de luz doradas (como brasas suaves) que suben del suelo, titilan, se mecen con el viento y se apagan arriba; de vez en cuando una grande.
   · Se ajusta sola a la calidad del equipo (NinjaCalidad.fx / .sombra): en equipos lentos hay menos y sin resplandor grande.
   Si este archivo no se carga, el juego funciona igual (el motor comprueba window.N1atm). La parte «pura» se prueba con node
   (tests/nivel1-atmosfera.test.js). */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { /** @type {any} */ (root).N1atm = api; api.instalar(root); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const G = 560;
  const TAU = Math.PI * 2;

  // ───────────────────────── luciérnagas (parte pura) ─────────────────────────
  /** Una luciérnaga nueva dentro de [x0, x1] (coordenadas del mundo). `sem` hace que cada una sea distinta. */
  function nuevaLuciernaga(sem, x0, x1) {
    const h = k => hash(sem * 7.31 + k * 3.17);
    return { x: x0 + h(1) * (x1 - x0), y: G - 40 - h(2) * 230, ph: h(3) * TAU, per: 1.9 + h(4) * 2.2, vx: 0, vy: 0, col: h(5) < .62 ? 0 : 1, tam: .75 + h(6) * .6, sem };
  }
  /** Brillo 0..1 de la luciérnaga en el instante t: un pulso suave que enciende y apaga (nunca del todo apagada: queda un puntito). */
  function brillo(l, t) {
    const p = (Math.sin(t * TAU / l.per + l.ph) + 1) / 2;   // 0..1
    return clamp(Math.pow(p, 2.4) * .92 + .08, 0, 1);
  }
  /** Mueve una luciérnaga dt segundos. (hx,hy) = héroe; `susto` > 0 la dispersa; `viento` empuja un poco. Devuelve la misma luciérnaga. */
  function pasoLuciernaga(l, dt, t, hx, hy, susto, viento) {
    dt = Math.min(dt, .05);
    const dx = l.x - hx, dy = (l.y - (hy - 60)), d = Math.hypot(dx, dy) || 1;
    let ax = Math.cos(t * .63 + l.ph) * 15 + (viento || 0) * 10, ay = Math.sin(t * 1.07 + l.ph * 1.7) * 11;
    if (d < 95) { const k = (1 - d / 95) * 150; ax += dx / d * k; ay += dy / d * k; }                 // se aparta del héroe
    if (susto > 0 && d < 220) { const k = susto * (1 - d / 220) * 420; ax += dx / d * k; ay += dy / d * k; }   // y huye del tajo
    l.vx += (ax - l.vx) * Math.min(1, dt * 2.2); l.vy += (ay - l.vy) * Math.min(1, dt * 2.2);
    l.x += l.vx * dt; l.y += l.vy * dt;
    if (l.y < G - 285) l.vy += 40 * dt; else if (l.y > G - 26) l.vy -= 60 * dt;                      // se queda a media altura
    l.y = clamp(l.y, G - 310, G - 14); return l;
  }

  // ───────────────────────── brasas (parte pura) ─────────────────────────
  function nuevaBrasa(sem, x0, x1, desdeAbajo) {
    const h = k => hash(sem * 5.77 + k * 2.31);
    return { x: x0 + h(1) * (x1 - x0), y: desdeAbajo ? G + 18 - h(2) * 30 : G - h(2) * 330, vy: -(26 + h(3) * 46), ph: h(4) * TAU, tam: 1.2 + h(5) * 2.2, vida: 0, dur: 4 + h(6) * 4.5, gran: h(7) > .93, sem };
  }
  /** Sube la brasa dt segundos; devuelve false si ya se apagó (hay que reciclarla). */
  function pasoBrasa(b, dt, t, viento) {
    dt = Math.min(dt, .05); b.vida += dt; b.y += b.vy * dt; b.x += (Math.sin(t * 1.4 + b.ph) * 14 + (viento || 0) * 26) * dt;
    return b.vida < b.dur && b.y > G - 420;
  }
  /** Opacidad de la brasa a lo largo de su vida: se enciende rápido y se apaga despacio. */
  function opacidadBrasa(b) { const u = b.vida / b.dur; return clamp(Math.min(u * 8, 1) * (1 - u) * (1 - u) * 1.9, 0, 1); }

  // ───────────────────────── instalación en el motor ─────────────────────────
  function instalar(win) {
    const core = win.N1core; if (!core) return;
    const A = { lu: [], br: [], K: { cueva: 0, templo: 0 }, susto: 0, t: 0 };
    const S = () => core.S();
    const fx = () => { const c = win.NinjaCalidad; return c && typeof c.fx === 'number' ? c.fx : 1; };
    const sombra = () => { const c = win.NinjaCalidad; return c && typeof c.sombra === 'number' ? c.sombra : 1; };
    const SPR = {};
    function glow(r, g, b) {   // resplandor pre-dibujado (se dibuja una sola vez por color)
      const k = r + ',' + g + ',' + b; if (SPR[k]) return SPR[k];
      const n = 64, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), gr = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
      gr.addColorStop(0, 'rgba(' + k + ',1)'); gr.addColorStop(.18, 'rgba(' + k + ',.55)'); gr.addColorStop(.5, 'rgba(' + k + ',.12)'); gr.addColorStop(1, 'rgba(' + k + ',0)'); x.fillStyle = gr; x.fillRect(0, 0, n, n); return SPR[k] = c;
    }
    A.reiniciar = function () { A.lu = []; A.br = []; A.K.cueva = 0; A.K.templo = 0; A.susto = 0; };
    function zona(s, tipo) { return (s.N.zonas || []).find(z => z.tipo === tipo); }
    A.paso = function (dt) {
      const s = S(); if (!s || !s.N || s.nivel2) return; A.t += dt; const h = s.h, W = core.W;
      const viento = core.viento ? core.viento(h.x, A.t) - .3 : 0;
      [['cueva', 300], ['templo', 300]].forEach(([tipo, margen0]) => { const margen = +margen0;
        const z = zona(s, tipo), dentro = z && h.x > z.x0 - margen && h.x < z.x1 + margen;
        A.K[tipo] += ((dentro ? 1 : 0) - A.K[tipo]) * Math.min(1, dt * (dentro ? 1.6 : 2.4));
        if (A.K[tipo] < .01) A.K[tipo] = 0;
      });
      A.susto = s.tajo ? 1 : Math.max(0, A.susto - dt * 1.8);
      const cu = zona(s, 'cueva'), te = zona(s, 'templo'), f = fx();
      // luciérnagas: siempre alrededor de la pantalla, solo dentro de la cueva
      const nL = A.K.cueva > 0 ? Math.round(38 * f) : 0, xa = s.cam - 140, xb = s.cam + W + 140;
      while (A.lu.length < nL) A.lu.push(nuevaLuciernaga(Math.random() * 9999, xa, xb));
      if (A.lu.length > nL) A.lu.length = nL;
      A.lu.forEach(l => {
        pasoLuciernaga(l, dt, A.t, h.x, h.y, A.susto, viento);
        if (l.x < xa - 200) { l.x = xb - Math.random() * 120; l.y = G - 40 - Math.random() * 230; } else if (l.x > xb + 200) { l.x = xa + Math.random() * 120; l.y = G - 40 - Math.random() * 230; }
      });
      // brasas: del templo
      const nB = A.K.templo > 0 ? Math.round(46 * f) : 0;
      while (A.br.length < nB) A.br.push(nuevaBrasa(Math.random() * 9999, s.cam - 60, s.cam + W + 60, false));
      if (A.br.length > nB) A.br.length = nB;
      for (let i = 0; i < A.br.length; i++) {
        const b = A.br[i]; if (!pasoBrasa(b, dt, A.t, viento) || b.x < s.cam - 260 || b.x > s.cam + W + 260) A.br[i] = nuevaBrasa(Math.random() * 9999, s.cam - 60, s.cam + W + 60, true);
      }
    };
    /** Se dibuja DESPUÉS de la oscuridad (así las luciérnagas y brasas brillan encima de lo negro). */
    A.encima = function () {
      const s = S(), cx = core.cx; if (!s || !cx || s.nivel2 || (A.K.cueva <= 0 && A.K.templo <= 0)) return; const sb = sombra();
      cx.save(); cx.globalCompositeOperation = 'lighter';
      if (A.K.cueva > 0) A.lu.forEach(l => {
        const x = l.x - s.cam, b = brillo(l, A.t) * A.K.cueva; if (x < -40 || x > core.W + 40 || b < .02) return;
        const c = l.col ? [150, 255, 215] : [205, 255, 120];
        if (sb > .2) { const r = (24 + 38 * b) * l.tam; cx.globalAlpha = .85 * b * Math.min(1, sb + .3); cx.drawImage(glow(c[0], c[1], c[2]), x - r, l.y - r, r * 2, r * 2); }
        cx.globalAlpha = Math.min(1, .35 + b * .75); cx.fillStyle = 'rgb(' + (c[0] + 40) + ',255,' + Math.min(255, c[2] + 40) + ')'; cx.beginPath(); cx.arc(x, l.y, (1.5 + 1.8 * b) * l.tam, 0, TAU); cx.fill();
      });
      if (A.K.templo > 0) A.br.forEach(b => {
        const x = b.x - s.cam, o = opacidadBrasa(b) * A.K.templo * (.7 + .3 * Math.sin(A.t * 7 + b.ph * 3)); if (x < -30 || x > core.W + 30 || o < .02) return;
        const k = clamp(b.vida / b.dur, 0, 1), r = 255, g = Math.round(225 - 70 * k), bl = Math.round(140 - 90 * k), tam = b.tam * (b.gran ? 2.2 : 1.2) * (1 - k * .4);   // motas doradas de luz de templo
        if (sb > .2) { const R = tam * (b.gran ? 13 : 8.5); cx.globalAlpha = o * .85 * Math.min(1, sb + .3); cx.drawImage(glow(r, g, bl), x - R, b.y - R, R * 2, R * 2); }
        cx.globalAlpha = Math.min(1, o + .2); cx.fillStyle = 'rgb(255,' + Math.min(255, g + 60) + ',' + Math.min(255, bl + 70) + ')'; cx.beginPath(); cx.arc(x, b.y, Math.max(.8, tam * .55), 0, TAU); cx.fill();
      });
      cx.restore();
    };
    A.estado = () => ({ luciernagas: A.lu.length, brasas: A.br.length, K: { cueva: A.K.cueva, templo: A.K.templo } });
    win.N1atm = Object.assign(win.N1atm || {}, A);
  }

  return { instalar, nuevaLuciernaga, brillo, pasoLuciernaga, nuevaBrasa, pasoBrasa, opacidadBrasa, G };
});
