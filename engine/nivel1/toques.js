/* engine/nivel1/toques.js — TODO RESPONDE en el Nivel 1: cada adorno se tambalea, suena y suelta algo al tocarlo,
   al pasar corriendo junto a él o al aterrizar cerca. Tocar el cielo lanza un remolino de hojas.
   Solo ambiente: no cambia la lógica del nivel. */
(function (root) {
  'use strict';
  const core = root.N1core; if (!core) return;
  const S = () => core.S(), W = core.W, G = 560;
  /** @type {Array<any>} */
  const TIPOS = [
    [/farol|faro|brasero|linterna/i, { col: ['#ffe27a', '#ffb347'], g: -60, son: 'nota', brilla: true }],
    [/cerezo/i, { col: ['#ff8fb8', '#ffc2d8'], g: 70, son: 'paso' }],
    [/pino|bambu|arbol|flor|arbusto|raices/i, { col: ['#d9822b', '#e8b23a', '#8fd14f'], g: 80, son: 'paso' }],
    [/fuente|estanque/i, { col: ['#8fe3ff', '#c9f3ff'], g: 420, son: 'rebote' }],
    [/cristal|hongo|runa|altar/i, { col: ['#b9a0ff', '#8fe3ff'], g: -40, son: 'nota', brilla: true }],
    [/./, { col: ['#e9dcc0', '#c9a06a'], g: 320, son: 'madera' }]
  ];
  const tipoDe = t => TIPOS.find(x => x[0].test(t))[1];
  /** @type {any} */
  let st = null;
  let parts = [], ondas = [];
  const estado = () => { const s = S(); if (st !== s) { st = s; parts = []; ondas = []; rotos.clear(); s.tocados = 0; } return s; };

  function medida(d) {
    let z = root.N1des && root.N1des.dim(d); if (z) return z;
    const q = core.DECO[d.tipo]; if (!q) return null;
    return { w: q[1], hh: q[1] * 1.2 };
  }
  function soltar(x, y, p, n) {
    for (let i = 0; i < n && parts.length < 160; i++) parts.push({ x: x + (Math.random() - .5) * 50, y: y + (Math.random() - .5) * 30,
      vx: (Math.random() - .5) * 170, vy: -40 - Math.random() * 130, g: p.g, t: .8 + Math.random() * .8, r: 3 + Math.random() * 4,
      a: Math.random() * 6, col: p.col[i % p.col.length], brilla: p.brilla });
  }
  function mover(d, fuerza, dir, sonar) {
    const m = medida(d); if (!m) return;
    const q = d.tq || (d.tq = { a: 0, v: 0 }), p = tipoDe(d.tipo), alto = d.techo ? m.hh * .6 : G - m.hh * .7;
    q.v += dir * fuerza * (m.hh > 220 ? .6 : 1.5);
    soltar(d.x, alto, p, Math.round(3 + fuerza * 8));
    if (sonar && root.N1sfx && root.N1sfx[p.son]) root.N1sfx[p.son](Math.abs(Math.round(d.x / 90)) % 4);
  }

  // farolillos flotantes: uno cada PASO px; revientan al tocarlos o al saltar contra ellos y vuelven a los 8 s
  const PASO = 620, rotos = new Map(), COLF = ['#ff6b6b', '#ffb03a', '#c77dff', '#4fd1c5'];
  function farolillos(s) {
    const out = [];
    for (let i = Math.max(1, Math.floor((s.cam - 80) / PASO)); i * PASO < s.cam + W + 80; i++) {
      if (s.t - (rotos.has(i) ? rotos.get(i) : -99) < 8) continue;
      out.push({ i, x: i * PASO + Math.sin(s.t * .8 + i) * 18, y: G - 215 - (i % 3) * 25 + Math.sin(s.t * 1.6 + i * 2) * 10, col: COLF[i % 4] });
    }
    return out;
  }
  function reventar(s, f) { rotos.set(f.i, s.t); soltar(f.x, f.y, { col: [f.col, '#fff3b8'], g: 190 }, 18); if (root.N1sfx) root.N1sfx.nota(f.i % 4); }

  const T = root.N1toq = {
    toque(x, y) {
      const s = estado(); if (!s || s.nivel2 || !s.N || s.pausa) return;
      ondas.push({ x, y, t: .4 }); if (root.N1villanos) root.N1villanos.toque(x, y);
      const f = farolillos(s).find(f => Math.hypot(f.x - x, f.y - y) < 40);
      if (f) { reventar(s, f); return; }
      let mejor = /** @type {any} */ (null), md = 1e9;
      s.N.deco.forEach(d => {
        const m = !d.roto && medida(d); if (!m) return;
        const top = d.techo ? 0 : G - m.hh - 60, base = d.techo ? m.hh : G + 10, dx = Math.abs(x - d.x);
        if (dx < Math.max(45, m.w * .5) && y > top && y < base && dx < md) { md = dx; mejor = d; }
      });
      if (mejor) { if (!mejor.tq) s.tocados++; mover(mejor, 1, x < mejor.x ? 1 : -1, true); }
      else if (y < G - 260) { soltar(x, y, TIPOS[2][1], 18); if (root.N1sfx) root.N1sfx.kunai(); }
    },
    paso(dt) {
      const s = estado(); if (!s || s.nivel2 || !s.N || s.pausa) return; dt = Math.min(dt, .05);
      const h = s.h, golpe = h.suelo && st.enAire > 300; st.enAire = h.suelo ? 0 : Math.max(0, h.vy);
      farolillos(s).forEach(f => { if (Math.abs(f.x - h.x) < 38 && Math.abs(f.y - (h.y - 80)) < 55) reventar(s, f); });
      s.N.deco.forEach(d => {
        const dx = d.x - h.x;
        if (!d.roto && !d.techo && Math.abs(dx) < 220) {
          const cerca = Math.abs(dx) < 45 && h.suelo;
          if (cerca && !d.rozado && Math.abs(h.vx) > 120) mover(d, .35, Math.sign(h.vx), false);
          d.rozado = cerca;
          if (golpe) mover(d, .5 * (1 - Math.abs(dx) / 220), Math.sign(dx) || 1, false);
        }
        const q = d.tq; if (q) { q.v += (-90 * q.a - 5 * q.v) * dt; q.a = Math.max(-.22, Math.min(.22, q.a + q.v * dt)); }
      });
      parts.forEach(p => { p.t -= dt; p.vy += p.g * dt; p.vx *= 1 - dt; p.x += p.vx * dt; p.y = Math.min(G, p.y + p.vy * dt); p.a += dt * 5; });
      parts = parts.filter(p => p.t > 0);
      ondas.forEach(o => { o.t -= dt; }); ondas = ondas.filter(o => o.t > 0);
    },
    /** Aplica el tambaleo antes de dibujar un adorno. true = hay que hacer cx.restore(). */
    antes(cx, d) {
      const q = d.tq; if (!q || Math.abs(q.a) < .002) return false;
      const x = d.x - S().cam, y = d.techo ? -4 : G + 4;
      cx.save(); cx.translate(x, y); cx.rotate(q.a); cx.scale(1 + Math.abs(q.a) * .25, 1 - Math.abs(q.a) * .25); cx.translate(-x, -y); return true;
    },
    dibujar() {
      const s = estado(), cx = core.cx; if (!s || s.nivel2 || !s.N) return;
      cx.save();
      farolillos(s).forEach(f => {
        const x = f.x - s.cam; cx.globalAlpha = .95;
        cx.fillStyle = 'rgba(255,220,130,.25)'; cx.beginPath(); cx.arc(x, f.y, 34, 0, 6.283); cx.fill();
        cx.fillStyle = f.col; cx.beginPath(); cx.ellipse(x, f.y, 17, 21, 0, 0, 6.283); cx.fill();
        cx.fillStyle = 'rgba(255,240,180,.8)'; cx.beginPath(); cx.ellipse(x, f.y, 7, 15, 0, 0, 6.283); cx.fill();
        cx.fillStyle = '#5a3a22'; cx.fillRect(x - 9, f.y - 24, 18, 5); cx.fillRect(x - 9, f.y + 19, 18, 5); cx.fillRect(x - 1, f.y + 24, 2, 10);
      });
      parts.forEach(p => {
        cx.globalAlpha = Math.min(1, p.t * 2); cx.globalCompositeOperation = p.brilla ? 'lighter' : 'source-over'; cx.fillStyle = p.col;
        cx.beginPath(); cx.ellipse(p.x - s.cam, p.y, p.r, p.r * (p.brilla ? 1 : .5), p.a, 0, 6.283); cx.fill();
      });
      cx.globalCompositeOperation = 'source-over'; cx.strokeStyle = '#fff'; cx.lineWidth = 2;
      ondas.forEach(o => { cx.globalAlpha = o.t * 2; cx.beginPath(); cx.arc(o.x - s.cam, o.y, 8 + (.4 - o.t) * 110, 0, 6.283); cx.stroke(); });
      // destellos: invitan a tocar hasta que el jugador haya probado 3 adornos
      if (s.tocados < 3) s.N.deco.forEach(d => {
        const x = d.x - s.cam, m = !d.roto && !d.tq && !d.techo && x > 0 && x < W && medida(d); if (!m) return;
        const k = Math.max(0, Math.sin(s.t * 3 + d.x)), y = G - Math.min(m.hh, 260) * .8, r = 4 + 8 * k;
        cx.globalAlpha = k; cx.fillStyle = '#fff6c2'; cx.beginPath();
        for (let i = 0; i < 8; i++) { const q = i * .785, rr = i % 2 ? r * .25 : r; cx.lineTo(x + Math.cos(q) * rr, y + Math.sin(q) * rr); }
        cx.fill();
      });
      cx.restore();
    }
  };
})(window);
