/* engine/nivel1/vida.js — MUNDO VIVO del Nivel 1: todo se mueve contigo y se puede tocar.
   ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
   · CÉSPED Y FLORES con resortes: se doblan al pasar corriendo, se sacuden con el aterrizaje, se mecen con el viento y suelta pétalos.
   · MARIPOSAS: revolotean, se posan en las flores y HUYEN del héroe, del puntero o de un toque.
   · PAJARITOS: picotean y saltan en el suelo; si te acercas (o los tocas) salen volando y cantan.
   · POLVO al correr y al caer, ondas al tocar la pantalla.
   · TOCAR / CLIC en el mundo: una ráfaga que dobla el pasto, espanta bichos y suelta pétalos. Al pasar el puntero, los bichos se apartan.
   Es solo ambiente: nunca bloquea, no daña y no toca la lógica del nivel. Si este archivo no se carga, el juego funciona igual (el motor comprueba window.N1vida).
   La parte «pura» (resortes, mariposas, pájaros) se prueba con node (tests/nivel1-vida.test.js). */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { /** @type {any} */ (root).N1vida = api; api.instalar(root); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const G = 560;

  // ───────────────────────── resorte del césped ─────────────────────────
  /** Un resorte amortiguado hacia `obj` (ángulo en rad). Estable para cualquier dt ≤ 0.05. */
  function resorte(t, dt, obj) {
    dt = Math.min(dt, .05); t.v += ((obj - t.a) * 40 - t.v * 5.4) * dt; t.a += t.v * dt; t.a = clamp(t.a, -1.25, 1.25); return t;
  }
  /** Inclinación objetivo de un mechón por el héroe cercano (se aleja de él, más si va rápido). */
  function empuje(x, hx, hy, hvx) {
    const d = Math.abs(x - hx), R = 62; if (d >= R || Math.abs(hy - G) > 90) return 0;
    return (x >= hx ? 1 : -1) * (1 - d / R) * (.5 + Math.min(Math.abs(hvx), 420) / 640);
  }
  /** Sacudida (impulso de velocidad) para un mechón a distancia dx de una explosión/aterrizaje/toque de radio R y fuerza f. */
  function sacudida(x, cx0, R, f) { const d = Math.abs(x - cx0); if (d >= R) return 0; return (x >= cx0 ? 1 : -1) * (1 - d / R) * f; }

  // ───────────────────────── mariposas ─────────────────────────
  const COL_MARI = [['#ff9a3c', '#ffd27a'], ['#5aa8ff', '#b9e0ff'], ['#ff7ab8', '#ffc4de'], ['#ffe14a', '#fff3a8'], ['#a98bff', '#d9ccff']];
  function nuevaMariposa(x, rnd) { rnd = rnd || Math.random; return { x, y: G - 50 - rnd() * 130, vx: (rnd() - .5) * 40, vy: 0, fase: rnd() * 6.28, ph: rnd() * 6.28, estado: 'vuela', espera: 3 + rnd() * 5, t: 0, col: Math.floor(rnd() * COL_MARI.length), flor: null, sz: 6.5 + rnd() * 3.5 }; }
  /** ctx = { hx, hy, cur:{x,y}|null, flores:[{x,y}] } */
  function pasoMariposa(m, dt, ctx, rnd) {
    rnd = rnd || Math.random; dt = Math.min(dt, .05); m.t += dt; m.fase += dt * (m.estado === 'posada' ? 2.2 : 17);
    const dh = Math.hypot(m.x - ctx.hx, m.y - (ctx.hy - 50)), dc = ctx.cur ? Math.hypot(m.x - ctx.cur.x, m.y - ctx.cur.y) : 1e9;
    const asusta = dh < (m.estado === 'posada' ? 85 : 120) || dc < (m.estado === 'posada' ? 60 : 100);
    if (m.estado === 'posada') {
      if (asusta || (m.espera -= dt) <= 0) { m.estado = 'vuela'; m.flor = null; m.espera = 4 + rnd() * 6; m.vy = -70; m.vx = (m.x >= ctx.hx ? 1 : -1) * (40 + rnd() * 40); }
      return m;
    }
    let ax = Math.cos(m.t * 1.1 + m.ph) * 55, ay = Math.sin(m.t * 1.7 + m.ph * 2) * 70;
    ay += (G - 120 - m.y) * .9;                                                   // tiende a volar a media altura
    if (asusta) { const fx = m.x - (dc < dh && ctx.cur ? ctx.cur.x : ctx.hx), fy = m.y - (dc < dh && ctx.cur ? ctx.cur.y : ctx.hy - 50), n = Math.hypot(fx, fy) || 1; ax += fx / n * 520; ay += fy / n * 520 - 120; }
    m.espera -= dt;
    if (!asusta && m.espera <= 0 && ctx.flores && ctx.flores.length) {              // ¿una flor cerca para posarse?
      /** @type {any} */ let mejor = null; let md = 1e9; ctx.flores.forEach(f => { const d = Math.hypot(f.x - m.x, f.y - m.y), dh2 = Math.abs(f.x - ctx.hx); if (d < md && d < 260 && dh2 > 130) { md = d; mejor = f; } });
      if (mejor) { m.flor = mejor; const dx = mejor.x - m.x, dy = mejor.y - m.y, n = Math.hypot(dx, dy) || 1; ax += dx / n * 160; ay += dy / n * 160; if (md < 9) { m.estado = 'posada'; m.x = mejor.x; m.y = mejor.y; m.vx = m.vy = 0; m.espera = 3 + rnd() * 4; return m; } } else m.espera = 2;
    }
    m.vx += ax * dt; m.vy += ay * dt; m.vx *= 1 - 1.4 * dt; m.vy *= 1 - 1.4 * dt;
    const v = Math.hypot(m.vx, m.vy), vmax = asusta ? 210 : 85; if (v > vmax) { m.vx *= vmax / v; m.vy *= vmax / v; }
    m.x += m.vx * dt; m.y += m.vy * dt; m.y = clamp(m.y, 60, G - 18); return m;
  }

  // ───────────────────────── pajaritos ─────────────────────────
  const COL_AVE = [{ cu: '#8b6a4a', al: '#6a4a30', pe: '#f2e3c8' }, { cu: '#4f8fd6', al: '#2f5fa0', pe: '#e9f3ff' }, { cu: '#d65a4a', al: '#8f3328', pe: '#ffe9d9' }];
  function nuevaAve(x, rnd) { rnd = rnd || Math.random; return { x, y: G + 2, vx: 0, vy: 0, estado: 'suelo', dir: rnd() < .5 ? -1 : 1, t: rnd() * 5, col: Math.floor(rnd() * COL_AVE.length), pico: 0, sal: 0, fase: 0, sig: 1 + rnd() * 2.5 }; }
  /** ctx = { hx, hy, cur, suelo:(x)=>bool }. Devuelve true si cantó en este paso. */
  function pasoAve(b, dt, ctx, rnd) {
    rnd = rnd || Math.random; dt = Math.min(dt, .05); b.t += dt; let canto = false;
    if (b.estado === 'suelo') {
      const dh = Math.abs(b.x - ctx.hx) + Math.abs(ctx.hy - G) * .3, dc = ctx.cur ? Math.hypot(b.x - ctx.cur.x, b.y - 16 - ctx.cur.y) : 1e9;
      if (dh < 175 || dc < 70) { b.estado = 'vuela'; b.dir = b.x >= ctx.hx ? 1 : -1; if (dc < dh && ctx.cur) b.dir = b.x >= ctx.cur.x ? 1 : -1; b.vx = b.dir * (150 + rnd() * 80); b.vy = -230 - rnd() * 90; b.fase = 0; canto = true; return canto; }
      b.sig -= dt; if (b.sig <= 0) { const acc = rnd(); b.sig = .9 + rnd() * 2.2; if (acc < .45) { b.pico = .45; } else if (acc < .8) { const nx = b.x + b.dir * (12 + rnd() * 18); if (ctx.suelo(nx)) { b.x = nx; b.sal = .28; } else b.dir *= -1; } else b.dir *= -1; }
      if (b.pico > 0) b.pico -= dt; if (b.sal > 0) b.sal -= dt; return canto;
    }
    b.fase += dt * 22; b.vx *= 1 - .12 * dt; b.vy += (-60 - b.vy) * .8 * dt; b.x += b.vx * dt; b.y += b.vy * dt + Math.sin(b.fase * .35) * 18 * dt;
    if (b.y < -80 || Math.abs(b.x - ctx.hx) > 1100) b.estado = 'fin';
    return canto;
  }

  // ───────────────────────── instalación en el juego ─────────────────────────
  function instalar(root) {
    const core = root.N1core; if (!core) return;
    const { W } = core, S = () => core.S(), V = root.N1vida;
    let E = null, cur = null, prev = { suelo: true, vy: 0 };
    const FLOR = ['#ff7ab8', '#ffd84a', '#ffffff', '#8fb8ff', '#ff9a5c'];
    const sg = () => { const s = S(); return s && s.N ? s.N.suelo : []; };
    const sobreSuelo = x => sg().some(q => x > q.x0 + 10 && x < q.x1 - 10);
    function nuevo(s) {
      return { S: s, chunks: new Map(), mari: [], aves: [], polvo: [], petalos: [], ondas: [], tPolvo: 0, tAve: 0 };
    }
    /** Mechones de césped de un tramo de 480 px del mundo, siempre iguales (generados con una semilla). */
    function chunk(ci) {
      let c = E.chunks.get(ci); if (c) return c; c = []; const x0 = ci * 480;
      for (let i = 0; i < 480 / 30; i++) {
        const x = x0 + i * 30 + hash(ci * 97 + i) * 24; if (!sobreSuelo(x)) continue;
        const r = hash(ci * 31 + i * 7.3), flor = hash(ci * 13 + i * 3.1) < .22;
        c.push({ x, h: 20 + r * 24 + (flor ? 10 : 0), n: 3 + Math.floor(hash(ci + i) * 3), a: 0, v: 0, fase: hash(i + ci * 5) * 6.28, flor: flor ? FLOR[Math.floor(hash(ci * 3 + i) * FLOR.length)] : null, fr: hash(ci * 11 + i * 2.2) < .45, tono: hash(ci * 5 + i * 9) });
      }
      E.chunks.set(ci, c); return c;
    }
    function visibles(s, mar) { const a = Math.floor((s.cam - mar) / 480), b = Math.floor((s.cam + W + mar) / 480), r = []; for (let ci = a; ci <= b; ci++) r.push.apply(r, chunk(ci)); return r; }
    function petalos(x, y, n, col) { for (let i = 0; i < n; i++) E.petalos.push({ x: x + (Math.random() - .5) * 20, y, vx: (Math.random() - .5) * 120, vy: -60 - Math.random() * 120, t: 1 + Math.random() * .8, r: 2.5 + Math.random() * 2, col, rot: Math.random() * 6, vr: (Math.random() - .5) * 9 }); }
    function polvo(x, y, n, fuerza) { for (let i = 0; i < n; i++) E.polvo.push({ x: x + (Math.random() - .5) * 18, y: y - 2, vx: (Math.random() - .5) * fuerza, vy: -10 - Math.random() * 24, t: .5 + Math.random() * .3, t0: .8, r: 4 + Math.random() * 5 }); }
    function cantar() { try { root.N1sfx && root.N1sfx.nota(Math.floor(Math.random() * 4)); } catch (e) {} }

    function alToque(wx, wy) {
      const s = S(); if (!s || !E) return;
      E.ondas.push({ x: wx, y: wy, t: .55, t0: .55 });
      visibles(s, 0).forEach(t => { const f = sacudida(t.x, wx, 190, 7); if (f) { t.v += f; if (t.flor && Math.abs(f) > 2.5 && Math.random() < .5) petalos(t.x, G - t.h, 2, t.flor); } });
      E.mari.forEach(m => { const d = Math.hypot(m.x - wx, m.y - wy); if (d < 150) { m.estado = 'vuela'; m.vx = (m.x - wx) / (d || 1) * 220; m.vy = -140; m.espera = 5; } });
      E.aves.forEach(b => { if (b.estado === 'suelo' && Math.abs(b.x - wx) < 140 && Math.abs(wy - G) < 130) { b.estado = 'vuela'; b.dir = b.x >= wx ? 1 : -1; b.vx = b.dir * 190; b.vy = -260; cantar(); } });
      polvo(wx, Math.min(wy, G), 4, 60);
    }
    function sal(ev) { const cv = core.cx && core.cx.canvas; if (!cv) return null; const r = cv.getBoundingClientRect(), s = S(); if (!s) return null; let x = (ev.clientX - r.left) * W / r.width, y = (ev.clientY - r.top) * core.H / r.height; if (root.N1cam && root.N1cam.mundo) { const q = root.N1cam.mundo(x, y); x = q.x; y = q.y; } return { x: x + s.cam, y }; }
    function enganchar() {
      const cv = core.cx && core.cx.canvas; if (!cv || cv.__vida) return; cv.__vida = 1;
      cv.addEventListener('pointermove', ev => { cur = sal(ev); }); cv.addEventListener('pointerleave', () => { cur = null; });
      cv.addEventListener('pointerdown', ev => { const p = sal(ev); if (p) { cur = p; alToque(p.x, p.y); if (root.N1toq) root.N1toq.toque(p.x, p.y); } });
    }

    V.paso = function (dt) {
      const s = S(); if (!s || s.nivel2 || !s.N || s.pausa) return; if (!E || E.S !== s) { E = nuevo(s); cur = null; } enganchar();
      const h = s.h, viv = 1 - clamp(s.mezcla || 0, 0, 1); if (viv < .05) return; dt = Math.min(dt, .05);
      // aterrizaje y carrera: polvo, sacudida del césped
      if (h.suelo && !prev.suelo && prev.vy > 260) { polvo(h.x, G, 9, 150); const f = clamp(prev.vy / 140, 2, 7); visibles(s, 0).forEach(t => { const k = sacudida(t.x, h.x, 170, f); if (k) { t.v += k; if (t.flor && Math.random() < .35) petalos(t.x, G - t.h, 1, t.flor); } }); E.ondas.push({ x: h.x, y: G, t: .45, t0: .45, suave: 1 }); }
      if (h.suelo && Math.abs(h.vx) > 190 && !h.muerto) { E.tPolvo -= dt; if (E.tPolvo <= 0) { E.tPolvo = .17; polvo(h.x - Math.sign(h.vx) * 14, G, 2, 40); } }
      prev = { suelo: h.suelo, vy: h.vy };
      // césped: resortes
      visibles(s, 120).forEach(t => {
        const w = root.N1amb && root.N1amb.viento ? root.N1amb.viento(t.x, s.t) : .3, brisa = -w * .2 + Math.sin(s.t * 1.7 + t.fase) * .035 * (.5 + w);
        const em = empuje(t.x, h.x, h.y, h.vx), ec = cur && Math.abs(cur.y - G) < 90 ? empuje(t.x, cur.x, G, 120) * .6 : 0;
        resorte(t, dt, brisa + em + ec);
        if (t.flor && Math.abs(em) > .45 && Math.random() < dt * 1.2) petalos(t.x, G - t.h, 1, t.flor);
      });
      // mariposas
      while (E.mari.length < 7) { const m = nuevaMariposa(s.cam + Math.random() * W * 1.4 - 100); E.mari.push(m); }
      const flores = []; visibles(s, 0).forEach(t => { if (t.flor && Math.abs(t.a) < .25) flores.push({ x: t.x, y: G - t.h - 4 }); });
      const ctx = { hx: h.x, hy: h.y, cur, flores };
      E.mari.forEach(m => { pasoMariposa(m, dt, ctx); if (m.x < s.cam - 350 || m.x > s.cam + W + 450) { m.x = s.cam + (Math.random() < .7 ? W + 80 + Math.random() * 280 : -80 - Math.random() * 200); m.y = G - 60 - Math.random() * 120; m.estado = 'vuela'; } });
      // pajaritos
      E.tAve -= dt; if (E.aves.length < 3 && E.tAve <= 0) { E.tAve = 1.5; for (let k = 0; k < 8; k++) { const x = h.x + 520 + Math.random() * 700; if (sobreSuelo(x) && !E.aves.some(b => Math.abs(b.x - x) < 200)) { E.aves.push(nuevaAve(x)); break; } } }
      const ca = { hx: h.x, hy: h.y, cur, suelo: sobreSuelo };
      E.aves.forEach(b => { if (pasoAve(b, dt, ca)) cantar(); }); E.aves = E.aves.filter(b => b.estado !== 'fin' && b.x > s.cam - 900);
      // partículas
      E.polvo.forEach(p => { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 2 * dt; p.r += 14 * dt; }); E.polvo = E.polvo.filter(p => p.t > 0);
      E.petalos.forEach(p => { p.t -= dt; p.vy += 90 * dt; p.vx += -(root.N1amb && root.N1amb.viento ? root.N1amb.viento(p.x, s.t) : .3) * 70 * dt; p.vx *= 1 - .8 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; if (p.y > G) { p.y = G; p.vy = 0; p.vx *= .7; } }); E.petalos = E.petalos.filter(p => p.t > 0);
      E.ondas.forEach(o => { o.t -= dt; }); E.ondas = E.ondas.filter(o => o.t > 0);
    };

    // ───────── dibujo ─────────
    function mechon(cx, t, x, esc) {
      const y0 = G + 5, h = t.h * esc, col = ['#2f7a3c', '#43a14a', '#6fc65a'], tc = ['#5ab34f', '#8fd96a', '#b6ec7a'];
      for (let i = 0; i < t.n; i++) {
        const f = (i - (t.n - 1) / 2) / Math.max(1, t.n - 1), a = t.a + f * .42 + Math.sin(t.fase + i * 2) * .03, hh = h * (.78 + .22 * Math.cos(i * 1.7 + t.fase));
        const tx = x + Math.sin(a) * hh, ty = y0 - Math.cos(a) * hh;
        cx.strokeStyle = col[i % 3]; cx.lineWidth = 3.2 * esc; cx.beginPath(); cx.moveTo(x + f * 10, y0); cx.quadraticCurveTo(x + f * 10 + Math.sin(a * .45) * hh * .5, y0 - hh * .55, tx, ty); cx.stroke();
        cx.strokeStyle = tc[(i + Math.floor(t.tono * 3)) % 3]; cx.lineWidth = 1.7 * esc; cx.beginPath(); cx.moveTo(x + f * 10 + Math.sin(a * .45) * hh * .5, y0 - hh * .55); cx.lineTo(tx, ty); cx.stroke();
      }
      if (t.flor) {
        const a = t.a, tx = x + Math.sin(a) * h, ty = y0 - Math.cos(a) * h; cx.strokeStyle = '#3f9a45'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(x, y0); cx.quadraticCurveTo(x + Math.sin(a * .5) * h * .5, y0 - h * .55, tx, ty); cx.stroke();
        cx.fillStyle = t.flor; for (let k = 0; k < 5; k++) { const q = k * 1.2566 + t.fase; cx.beginPath(); cx.arc(tx + Math.cos(q) * 4.2 * esc, ty + Math.sin(q) * 4.2 * esc, 3.1 * esc, 0, 6.283); cx.fill(); }
        cx.fillStyle = '#ffe27a'; cx.beginPath(); cx.arc(tx, ty, 2.4 * esc, 0, 6.283); cx.fill();
      }
    }
    V.cesped = function (frente) {
      const s = S(), cx = core.cx; if (!s || !E || E.S !== s || s.nivel2) return; const viv = 1 - clamp(s.mezcla || 0, 0, 1); if (viv < .05) return;
      cx.save(); cx.globalAlpha = viv; cx.lineCap = 'round';
      visibles(s, 60).forEach(t => { if (t.fr !== !!frente) return; const x = t.x - s.cam; if (x < -50 || x > W + 50) return; mechon(cx, t, x, frente ? 1.18 : .9); });
      cx.restore();
    };
    function mariposa(cx, m, s) {
      const x = m.x - s.cam, y = m.y, c = COL_MARI[m.col], ab = Math.abs(Math.cos(m.fase)), sz = m.sz; if (x < -30 || x > W + 30) return;
      cx.save(); cx.translate(x, y); cx.rotate(m.estado === 'posada' ? 0 : clamp(m.vx / 220, -.5, .5));
      for (let l = -1; l <= 1; l += 2) {
        cx.save(); cx.scale(l * (.25 + .75 * ab), 1);
        cx.fillStyle = c[0]; cx.beginPath(); cx.ellipse(sz * .55, -sz * .3, sz * .62, sz * .8, -.5, 0, 6.283); cx.fill();
        cx.fillStyle = c[1]; cx.beginPath(); cx.ellipse(sz * .42, sz * .55, sz * .4, sz * .5, .5, 0, 6.283); cx.fill();
        cx.fillStyle = 'rgba(40,20,60,.55)'; cx.beginPath(); cx.arc(sz * .6, -sz * .35, sz * .16, 0, 6.283); cx.fill(); cx.restore();
      }
      cx.fillStyle = '#3a2a4a'; cx.fillRect(-1, -sz * .7, 2, sz * 1.5); cx.restore();
    }
    function ave(cx, b, s) {
      const x = b.x - s.cam; if (x < -40 || x > W + 40) return; const c = COL_AVE[b.col], d = b.dir; cx.save();
      if (b.estado === 'suelo') {
        const rebote = b.sal > 0 ? -Math.sin((.28 - b.sal) / .28 * Math.PI) * 9 : 0, pic = b.pico > 0 ? Math.sin((.45 - b.pico) / .45 * Math.PI * 2) * .5 : 0;
        cx.translate(x, b.y + rebote); cx.scale(d, 1);
        cx.fillStyle = 'rgba(0,0,0,.18)'; cx.beginPath(); cx.ellipse(0, 2 - rebote, 10, 3, 0, 0, 6.283); cx.fill();
        cx.strokeStyle = '#7a5a3a'; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(-2, -4); cx.lineTo(-2, 1); cx.moveTo(3, -4); cx.lineTo(3, 1); cx.stroke();
        cx.fillStyle = c.cu; cx.beginPath(); cx.ellipse(0, -10, 10, 7.5, -.15, 0, 6.283); cx.fill(); cx.fillStyle = c.pe; cx.beginPath(); cx.ellipse(2, -7, 6, 4.5, 0, 0, 6.283); cx.fill();
        cx.fillStyle = c.al; cx.beginPath(); cx.ellipse(-2, -11, 6, 3.6, -.3, 0, 6.283); cx.fill(); cx.beginPath(); cx.moveTo(-9, -11); cx.lineTo(-17, -14); cx.lineTo(-16, -8); cx.closePath(); cx.fill();
        cx.save(); cx.translate(8, -15); cx.rotate(pic); cx.fillStyle = c.cu; cx.beginPath(); cx.arc(0, 0, 5, 0, 6.283); cx.fill(); cx.fillStyle = '#ffb347'; cx.beginPath(); cx.moveTo(4, -1); cx.lineTo(9, 1); cx.lineTo(4, 2); cx.closePath(); cx.fill(); cx.fillStyle = '#111'; cx.beginPath(); cx.arc(2, -1.2, 1.1, 0, 6.283); cx.fill(); cx.restore();
      } else {
        cx.translate(x, b.y); cx.scale(b.vx >= 0 ? 1 : -1, 1); const ale = Math.sin(b.fase);
        cx.fillStyle = c.cu; cx.beginPath(); cx.ellipse(0, 0, 10, 6, -.2, 0, 6.283); cx.fill(); cx.fillStyle = c.pe; cx.beginPath(); cx.ellipse(2, 2.5, 6, 3.5, 0, 0, 6.283); cx.fill();
        cx.fillStyle = c.al; cx.beginPath(); cx.moveTo(-9, 0); cx.lineTo(-17, -3); cx.lineTo(-16, 2); cx.closePath(); cx.fill();
        cx.save(); cx.translate(-1, -2); cx.rotate(-.4 - ale * .9); cx.beginPath(); cx.ellipse(-2, -9, 4.5, 11, 0, 0, 6.283); cx.fill(); cx.restore();
        cx.fillStyle = c.cu; cx.beginPath(); cx.arc(9, -2, 4.6, 0, 6.283); cx.fill(); cx.fillStyle = '#ffb347'; cx.beginPath(); cx.moveTo(12.5, -3); cx.lineTo(17, -1.5); cx.lineTo(12.5, -.5); cx.closePath(); cx.fill();
      }
      cx.restore();
    }
    V.criaturas = function () {   // detrás del héroe
      const s = S(), cx = core.cx; if (!s || !E || E.S !== s || s.nivel2) return; const viv = 1 - clamp(s.mezcla || 0, 0, 1); if (viv < .05) return;
      cx.save(); cx.globalAlpha = viv; E.aves.forEach(b => ave(cx, b, s)); E.mari.forEach(m => mariposa(cx, m, s));
      E.polvo.forEach(p => { const x = p.x - s.cam; cx.globalAlpha = viv * clamp(p.t / p.t0, 0, 1) * .38; cx.fillStyle = '#e9dcc0'; cx.beginPath(); cx.arc(x, p.y, p.r, 0, 6.283); cx.fill(); });
      E.petalos.forEach(p => { const x = p.x - s.cam; cx.globalAlpha = viv * clamp(p.t * 2, 0, 1); cx.save(); cx.translate(x, p.y); cx.rotate(p.rot); cx.fillStyle = p.col; cx.beginPath(); cx.ellipse(0, 0, p.r * 1.4, p.r * .7, 0, 0, 6.283); cx.fill(); cx.restore(); });
      E.ondas.forEach(o => { const k = 1 - o.t / o.t0, x = o.x - s.cam; cx.globalAlpha = viv * (1 - k) * .7; cx.strokeStyle = o.suave ? 'rgba(235,222,190,.9)' : 'rgba(255,255,255,.9)'; cx.lineWidth = 3 * (1 - k) + 1; cx.beginPath(); cx.ellipse(x, o.y, 14 + k * (o.suave ? 120 : 90), (14 + k * (o.suave ? 120 : 90)) * (o.suave ? .22 : 1), 0, 0, 6.283); cx.stroke(); });
      cx.restore();
    };
    V.reiniciar = function () { E = null; cur = null; prev = { suelo: true, vy: 0 }; };
    V._estado = () => E;
  }

  return { resorte, empuje, sacudida, nuevaMariposa, pasoMariposa, nuevaAve, pasoAve, instalar, COL_MARI, COL_AVE, G };
});
