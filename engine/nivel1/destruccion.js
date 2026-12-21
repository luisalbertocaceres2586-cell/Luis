/* Destrucción real del Nivel 1: los objetos se rompen poco a poco con cada tajo de espada.
 *
 *  · Cada objeto tiene 10 fotogramas (intacto → restos) recortados de hojas de sprites (assets/nivel1/destruccion/, ver LEEME.md).
 *    Cada golpe avanza uno o varios cuadros, lanza astillas con gravedad, sacude el objeto y suena la madera.
 *  · CARRETA: se empuja y se desliza con cada golpe; la rueda (radios y aro) GIRA de verdad según lo que avanza; el cuerpo se balancea
 *    al rodar y el farol cuelga como un péndulo y alumbra (brillo cálido que titila y se apaga al romperse). Desde el 4.º golpe la rueda
 *    se rompe y ya no rueda; al final no queda nada. Si hace falta para seguir, se repara con E (en el celular, el botón 💬).
 *  · CAJAS de madera de los retos, VALLAS, CARTELES y FAROLES de templo: mismo sistema (los decorados que se destruyen no se reparan).
 *  · Los datos (cuadros, anclas, luces, capas de la rueda y del farol) los genera tools/n1_recortar_destruccion.py en destruccion-datos.js.
 * Si este archivo o sus imágenes no cargan, el motor dibuja los sprites de siempre (todo se comprueba antes de usar N1des). */
(function () {
  'use strict';
  const core = window.N1core, DATA = window.N1_DESTRUCCION; if (!core || !DATA) return;
  const { G, W, clamp, rect, cruza } = core;
  const S = () => core.S();
  const D = {}; window.N1des = D;

  // ================= utilidades =================
  const hash = x => { let h = Math.imul(Math.round(x * 7.3) | 0, 2654435761) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return (h >>> 0) / 4294967296; };
  const sfx = (n, a) => { try { if (window.N1sfx && window.N1sfx[n]) window.N1sfx[n](a); } catch (e) { /* sin sonido */ } };
  const IMG = {}, PEDIDO = {};
  function get(oid, nombre) {   // imagen ya cargada (o null: la pide y sigue)
    if (!nombre) return null; const k = oid + '/' + nombre, v = IMG[k]; if (v) return v;
    if (v === undefined) { IMG[k] = null; const i = new Image(); i.onload = () => { IMG[k] = i; }; i.onerror = () => { IMG[k] = false; console.warn('[Nivel1] falta', DATA[oid].base + nombre); }; i.src = DATA[oid].base + nombre; }
    return null;
  }
  function pedir(oid) {   // baja todos los cuadros y capas de un objeto (una sola vez)
    if (PEDIDO[oid]) return; PEDIDO[oid] = 1; const o = DATA[oid]; if (!o) return;
    o.frames.forEach(f => get(oid, f.f));
    if (o.capas) Object.keys(o.capas).forEach(k => { const c = o.capas[k]; get(oid, c.base); get(oid, c.rueda_img); if (c.farol_img) get(oid, c.farol_img); });
  }
  const idxPara = (o, hits) => Math.min(9, Math.round(hits * 9 / o.golpes));
  /** cuadro k colocado con su ancla (centro del cuerpo, base en el suelo) en (sx, gy); ancho = ancho del cuadro 1 en pantalla */
  function marco(oid, k, sx, gy, ancho) {
    const o = DATA[oid], f = o.frames[k], im = get(oid, f.f); if (!im) return null;
    const sc = ancho / o.frames[0].w; return { im, f, sc, ox: sx - f.ax * sc, oy: gy - f.ay * sc };
  }
  const GL = {};
  function glow(col) {
    const k = col.join(','); if (GL[k]) return GL[k]; const n = 128, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    g.addColorStop(0, 'rgba(' + k + ',.95)'); g.addColorStop(.25, 'rgba(' + k + ',.45)'); g.addColorStop(.6, 'rgba(' + k + ',.12)'); g.addColorStop(1, 'rgba(' + k + ',0)'); x.fillStyle = g; x.fillRect(0, 0, n, n); return GL[k] = c;
  }
  const fxq = () => { const q = window.NinjaCalidad; return q && typeof q.fx === 'number' ? q.fx : 1; };   // calidad del equipo (0.3–1)

  // ================= astillas (trozos que saltan, caen, rebotan y se desvanecen) =================
  const MAT = { madera: ['#8a5226', '#b8743a', '#d79a52', '#5e3718'], piedra: ['#8c8f94', '#6b6e73', '#a9ada8'], papel: ['#ff9c3a', '#ffd27a', '#e0561f'], hoja: ['#7fc241', '#4f9a2d', '#a6d13f'], metal: ['#4a4d57', '#2f3138'], teja: ['#26356b', '#1b2650'], cuerda: ['#c9a25a', '#a8803f'], bambu: ['#7fb83a', '#5a9a28', '#d8d27a'] };
  let PART = [];
  const TROZOS = {};
  /** Esquirlas con la textura REAL del cuadro que se está rompiendo (un trocito de la madera, la piedra o el bambú del propio objeto), con contorno. Se arman una vez por cuadro. */
  function trozos(oid, k) {
    const key = oid + '#' + k; if (TROZOS[key] !== undefined) return TROZOS[key];
    const o = DATA[oid], f = o && o.frames[k], im = f && get(oid, f.f); if (!im) return null;   // aún no cargó: sin esquirlas con textura por ahora
    let out = [];
    try {
      const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
      const dt = x.getImageData(0, 0, im.width, im.height).data, sc = o.ancho / o.frames[0].w;
      for (let n = 0, t = 0; n < 9 && t < 600; t++) {
        const px = Math.random() * im.width | 0, py = Math.random() * im.height | 0; if (dt[(py * im.width + px) * 4 + 3] < 235) continue;
        const S = 12 + Math.random() * 14, r = S / sc / 2, c = document.createElement('canvas'); c.width = c.height = Math.ceil(S) + 4; const g = c.getContext('2d');
        g.translate(c.width / 2, c.height / 2); g.beginPath(); const nv = 4 + (Math.random() * 2 | 0);
        for (let i = 0; i < nv; i++) { const a = i / nv * 6.283 + Math.random() * .5, rr = S / 2 * (.65 + Math.random() * .4); g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr * (.6 + Math.random() * .3)); }
        g.closePath(); g.save(); g.clip(); g.drawImage(im, px - r, py - r, r * 2, r * 2, -S / 2, -S / 2, S, S); g.restore();
        g.lineWidth = 1.3; g.lineJoin = 'round'; g.strokeStyle = 'rgba(25,12,5,.9)'; g.stroke(); out.push(c); n++;
      }
    } catch (e) { out = []; }
    return TROZOS[key] = out;
  }
  function astillas(x, y, n, mats, dir, fuerza, fuente) {
    const tz = fuente ? trozos(fuente.oid, fuente.k) : null;
    n = Math.max(3, Math.ceil(n * fxq()));
    for (let i = 0; i < n && PART.length < 150; i++) {
      const m = mats[i % mats.length], cols = MAT[m], grande = m === 'piedra' || m === 'teja', f = fuerza || 1;
      PART.push({ x: x + (Math.random() - .5) * 46, y: y + (Math.random() - .5) * 34, vx: (dir || 0) * (60 + Math.random() * 170) * f + (Math.random() - .5) * 150, vy: -(110 + Math.random() * 280) * f, r: Math.random() * 6, vr: (Math.random() - .5) * 15,
        w: (grande ? 6 : 5) + Math.random() * (grande ? 8 : 12), h: 3 + Math.random() * (grande ? 6 : 3.5), c: cols[(Math.random() * cols.length) | 0], t: 1.7 + Math.random() * 1.3,
        spr: tz && tz.length && i % 5 !== 4 ? tz[(Math.random() * tz.length) | 0] : null, hh: 0 });
    }
  }
  const MATS = { carreta: ['madera', 'madera', 'madera', 'metal', 'cuerda'], caja: ['madera', 'madera', 'madera', 'metal', 'cuerda'], valla: ['madera', 'madera', 'madera', 'hoja', 'piedra'], cartel: ['madera', 'madera', 'hoja', 'hoja', 'madera'], farol: ['madera', 'teja', 'papel', 'papel', 'madera'], farol_colgante: ['papel', 'madera', 'papel'], piedra: ['piedra', 'piedra', 'piedra', 'hoja', 'piedra'], bambu: ['bambu', 'bambu', 'hoja', 'hoja', 'piedra'] };
  const matsDe = (o, d) => MATS[o.mats] || (o.tipo === 'farol' ? MATS.farol : (d.tipo === 'cartel' ? MATS.cartel : MATS.valla));

  D.paso = function (dt) {
    PART.forEach(p => {
      p.vy += 1000 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; p.t -= dt;
      const gy = G + 2 - (p.hh || 0);
      if (p.y > gy) { p.y = gy; if (Math.abs(p.vy) > 70) { p.vy *= -.33; p.vx *= .62; p.vr *= .6; } else { p.vy = 0; p.vx *= .85; p.vr *= .7; } }
    });
    PART = PART.filter(p => p.t > 0);
  };

  // ================= estados y reglas de cada objeto =================
  function nuevo(oid) { return { oid, hits: 0, idx: 0, vis: 0, cd: 0, sh: 0, ang: 0, angV: 0, t9: 0, rep: 0, repFrom: 0 }; }
  const REP_T = 1.05;   // segundos que dura la reparación (los cuadros se arman al revés)
  function alturaRel(o, idx) { if (idx >= 9) return 0; return clamp(o.frames[idx].h / o.frames[0].h, 0, 1); }

  // ---------- CARRETA ----------
  D.carretaPaso = function (t, dt, s, h) {
    let e = t.des;
    if (!e) {
      e = t.des = nuevo(hash(t.x0 === undefined ? t.x : t.x0) < .5 ? 'carreta_a' : 'carreta_b'); if (!DATA[e.oid]) e.oid = 'carreta_a';
      Object.assign(e, { fA: 0, fV: 0, rueda: 0, px: t.x, vxs: 0, h0: t.h, min0: t.min, max0: t.max, luz: 1 });
    }
    const o = DATA[e.oid]; if (Math.abs(t.x - s.h.x) < 1800) pedir(e.oid);
    // movimiento visual: lo que avanza hace girar la rueda; lo que acelera balancea cuerpo y farol
    const dx = t.x - e.px; e.px = t.x; const vx = dt > 0 ? dx / dt : 0; e.vxs += (vx - e.vxs) * Math.min(1, dt * 9);
    e.rueda += dx / 33; if (e.rueda > 6.2832) e.rueda -= 6.2832; else if (e.rueda < -6.2832) e.rueda += 6.2832;
    const viento = core.viento ? core.viento(t.x, s.t) : .3;
    e.angV += (((clamp(e.vxs * .00055, -.04, .04)) - e.ang) * 75 - 7 * e.angV) * dt; e.ang += e.angV * dt;
    e.fV += (((-e.vxs * .0017 + (viento - .3) * .05 + Math.sin(s.t * 1.9 + t.x * .02) * .014) - e.fA) * 40 - 2.3 * e.fV) * dt; e.fA = clamp(e.fA + e.fV * dt, -.75, .75);
    e.cd = Math.max(0, e.cd - dt);
    // reparación en curso
    if (e.rep > 0) {
      e.rep = Math.max(0, e.rep - dt); e.vis = Math.round(e.repFrom * e.rep / REP_T);
      if (Math.random() < dt * 14) core.chispas(t.x + (Math.random() - .5) * 120, t.y - 20 - Math.random() * 70, 2, '#ffe27a');
      if (e.rep <= 0) {
        e.hits = 0; e.idx = 0; e.vis = 0; t.fin = false; t.atasc = false; t.h = e.h0; t.min = e.min0; t.max = e.max0; e.luz = 1; e.oculta = false; e.a = 1;
        core.chispas(t.x, t.y - 60, 16, '#8fffb0'); core.texto(t.x, t.y - t.h - 24, '¡REPARADA!', '#8fffb0'); sfx('acierto');
      }
      return;
    }
    e.vis = e.idx;
    if (t.fin) { const age = s.t - e.t9; e.a = age < 2.4 ? 1 : clamp(1 - (age - 2.4) / .9, 0, 1); e.oculta = age > 3.3; return; }
    // golpe de espada
    if (e.cd <= 0 && s.tajo && cruza(s.tajo, rect(t.x - t.w / 2 - 6, t.y - e.h0, t.w + 12, e.h0))) {
      const dir = h.dir || 1; e.hits++; const antes = e.idx; e.idx = idxPara(o, e.hits); e.vis = e.idx; e.cd = .3;
      if (!t.atasc) { const nx = clamp(t.x + dir * 26, t.min, t.max); if (Math.abs(nx - t.x) > .2) { t.x = nx; t.movio = true; } }
      e.angV += dir * 2.4; e.fV += dir * 7.5; s.shake = Math.max(s.shake || 0, e.idx >= 9 ? .1 : .035);
      astillas(t.x, t.y - e.h0 * .55, 8 + (e.idx - antes) * 3, MATS.carreta, dir, 1, { oid: e.oid, k: antes });
      core.chispas(t.x - dir * 20, t.y - e.h0 * .5, 7, '#d8c08a'); sfx('madera', e.idx / 9);
      t.h = e.h0 * alturaRel(o, e.idx);
      if (e.idx >= 3 && !t.atasc) { t.atasc = true; t.min = t.x; t.max = t.x; core.texto(t.x, t.y - e.h0 - 18, '¡RUEDA ROTA!', '#ffb36a'); }
      if (e.idx >= 9) {
        t.fin = true; e.t9 = s.t; t.h = 0; core.texto(t.x, t.y - e.h0 - 18, '¡DESTRUIDA!', '#ffe27a'); sfx('crash'); astillas(t.x, t.y - 30, 22, MATS.carreta, dir, 1.3, { oid: e.oid, k: antes });
        core.chispas(t.x, t.y - 40, 20, '#d8c08a'); s.shake = Math.max(s.shake || 0, .16);
      }
    }
    // luz del farol: baja a medida que se rompe
    const f0 = o.frames[0].luz, fk = o.frames[e.idx].luz; e.luz = fk && f0 ? clamp(fk.n / f0.n, 0, 1) * (e.idx >= 6 ? .8 : 1) : 0;
  };

  D.dibujarCarreta = function (c, t, sx, s) {
    const e = t.des; if (!e) return false; const o = DATA[e.oid]; if (!o) return false; pedir(e.oid);
    if (e.oculta) return true;
    const k = e.vis, gy = t.y + 6, px = sx - 26, m = marco(e.oid, k, px, gy, 190); if (!m) return false;
    const capa = o.capas && o.capas[k], imB = capa && get(e.oid, capa.base), imR = capa && get(e.oid, capa.rueda_img), imF = capa && capa.farol_img && get(e.oid, capa.farol_img);
    const vivo = !!(capa && imB && imR), ea = e.a === undefined ? 1 : e.a;
    if (!(window.N1prof && N1prof.sombraSuave && N1prof.sombraSuave(px + 8, t.y + 5, m.f.w * m.sc * .5, 10, .42 * ea, 0))) { c.save(); c.globalAlpha = ea; c.fillStyle = 'rgba(10,5,30,.3)'; c.beginPath(); c.ellipse(px + 10, t.y + 4, m.f.w * m.sc * .42, 9, 0, 0, 7); c.fill(); c.restore(); }   // sombra en el suelo
    c.save();
    c.globalAlpha = ea;
    c.translate(px, gy); c.rotate(e.ang); c.translate(-px, -gy);   // balanceo alrededor del suelo
    c.translate(m.ox, m.oy); c.scale(m.sc, m.sc);
    if (vivo) {
      c.drawImage(imB, 0, 0);
      const r = capa.rueda, rho = r.rx / r.ry;   // la rueda gira en su propio plano (elipse): radios y buje; el aro exterior queda quieto
      c.save(); c.translate(r.x + r.cx, r.y + r.cy); c.scale(rho, 1); c.rotate(e.rueda); c.scale(1 / rho, 1); c.drawImage(imR, -r.cx, -r.cy); c.restore();
      c.save(); c.beginPath(); c.ellipse(r.x + r.cx, r.y + r.cy, 11, 14, 0, 0, 6.3); c.clip(); c.drawImage(imR, r.x, r.y); c.restore();   // el buje no gira
      if (capa.farol && imF) { const f = capa.farol; c.save(); c.translate(f.x + f.px, f.y + f.py); c.rotate(e.fA); c.drawImage(imF, -f.px, -f.py); c.restore(); }
    } else c.drawImage(m.im, 0, 0);
    // luz del farol (aditiva): titila, se mueve con el farol y deja una mancha cálida en el piso
    const lz = m.f.luz; if (lz && e.luz > .02) {
      let lx = lz.x, ly = lz.y;
      if (vivo && capa.farol) { const f = capa.farol, ox = lz.x - (f.x + f.px), oy = lz.y - (f.y + f.py), cs = Math.cos(e.fA), sn = Math.sin(e.fA); lx = f.x + f.px + ox * cs - oy * sn; ly = f.y + f.py + ox * sn + oy * cs; }
      const fl = .62 + .2 * Math.sin(s.t * 11 + t.x * .01) + .1 * Math.sin(s.t * 23 + 1.3), a = clamp(fl * e.luz, 0, 1), R = lz.r * 5.4;
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = (e.a === undefined ? 1 : e.a) * a * .85; c.drawImage(glow([255, 160, 70]), lx - R, ly - R, R * 2, R * 2);
      c.globalAlpha = (e.a === undefined ? 1 : e.a) * a * .5; c.drawImage(glow([255, 176, 90]), lx - R * 1.35, m.f.ay - R * .18, R * 2.7, R * .36);
    }
    c.restore();
    return true;
  };

  function reparar(t) {
    const e = t.des; if (!e || e.rep > 0) return; e.repFrom = e.vis = e.idx; e.rep = REP_T; e.oculta = false; e.a = 1; t.fin = true;
    core.texto(t.x, t.y - e.h0 - 24, 'REPARANDO...', '#ffe27a'); sfx('reparar');
  }

  // ---------- CAJAS de madera de los retos ----------
  D.cajaPaso = function (c, dt, s) {
    if (c.peso >= 2) return false;   // las de piedra no se rompen
    let e = c.des; if (!e) { e = c.des = nuevo('caja_madera'); e.h0 = c.h; }
    const o = DATA.caja_madera; if (!o) return false; if (Math.abs(c.x - s.h.x) < 1800) pedir('caja_madera');
    e.cd = Math.max(0, e.cd - dt); e.sh = Math.max(0, e.sh - dt * 3.2); e.angV += (-e.ang * 95 - 7 * e.angV) * dt; e.ang += e.angV * dt;
    if (e.rep > 0) {
      e.rep = Math.max(0, e.rep - dt); e.vis = Math.round(e.repFrom * e.rep / REP_T);
      if (e.rep <= 0) { D.cajaReset(c); core.chispas(c.x, G - 40, 12, '#8fffb0'); core.texto(c.x, G - 120, '¡REPARADA!', '#8fffb0'); sfx('acierto'); }
      return true;
    }
    if (c.destruida) { const age = s.t - e.t9; e.a = age < 2.2 ? 1 : clamp(1 - (age - 2.2) / .9, 0, 1); e.oculta = age > 3.1; return true; }
    e.vis = e.idx;
    if (c.estado === 'ok' && e.cd <= 0 && s.tajo && cruza(s.tajo, rect(c.x - c.w / 2 - 6, G - c.lift - (e.h0 || c.h), c.w + 12, e.h0 || c.h))) {
      const dir = s.h.dir || 1; e.hits++; const antes = e.idx; e.idx = idxPara(o, e.hits); e.vis = e.idx; e.cd = .3; e.sh = 1; e.angV += dir * 2.2;
      const nx = clamp(c.x + dir * 9, c.min, c.max); c.x = nx; c.movio = true;
      astillas(c.x, G - c.lift - (e.h0 || c.h) * .5, 7 + (e.idx - antes) * 3, MATS.caja, dir, .9, { oid: 'caja_madera', k: antes }); core.chispas(c.x - dir * 16, G - c.lift - 30, 5, '#d8c08a'); sfx('madera', e.idx / 9); s.shake = Math.max(s.shake || 0, .03);
      c.h = (e.h0 || c.h) * Math.max(.5, alturaRel(o, Math.min(e.idx, 8)));
      if (e.idx >= 9) { c.estado = 'rota'; c.destruida = true; c.rt = 99; e.t9 = s.t; e.a = 1; core.texto(c.x, G - 120, '¡DESTRUIDA!', '#ffe27a'); sfx('crash'); astillas(c.x, G - 30, 16, MATS.caja, dir, 1.2, { oid: 'caja_madera', k: antes }); s.shake = Math.max(s.shake || 0, .1); }
    }
    return false;
  };
  D.cajaReset = function (c) {   // vuelve entera (reparada, o al reaparecer el héroe)
    const e = c.des; if (!e) return; const h0 = e.h0; Object.assign(e, nuevo('caja_madera'), { h0 }); c.h = h0 || c.h; c.destruida = false; c.rt = 0;
    if (c.estado === 'rota' || c.estado === 'cae') { c.estado = 'ok'; c.x = c.x0 === undefined ? c.x : c.x0; c.cy = 0; c.vy = 0; c.rot = 0; c.lift = 0; c.sinApoyo = 0; }
  };
  D.dibujarCaja = function (c, s) {
    const e = c.des; if (!e || c.peso >= 2 || !DATA.caja_madera) return false;
    if (!(c.estado === 'ok' || c.destruida)) return false; if (e.oculta) return true;
    const w = c.w + 18, x = c.x - s.cam, y = G - c.lift + (c.cy || 0) + 4, m = marco('caja_madera', e.rep > 0 ? e.vis : e.idx, x, y, w); if (!m) return false;
    const cx = core.cx, ea = (c.a === undefined ? 1 : c.a) * (e.a === undefined ? 1 : e.a), fw = Math.min(1.1, m.f.w / DATA.caja_madera.frames[0].w);
    if (!(window.N1prof && N1prof.sombraSuave && N1prof.sombraSuave(x, G + 5, w * .56 * fw, 9, .4 * ea, 0))) { cx.save(); cx.globalAlpha = ea; cx.fillStyle = 'rgba(10,5,30,.28)'; cx.beginPath(); cx.ellipse(x, G + 3, w * .5, 8, 0, 0, 7); cx.fill(); cx.restore(); }
    cx.save(); cx.globalAlpha = ea;
    cx.translate(x, y); cx.rotate(e.ang * .8); cx.translate(-x, -y); cx.drawImage(m.im, m.ox, m.oy, m.f.w * m.sc, m.f.h * m.sc); cx.restore(); return true;
  };
  function repararCaja(c) { const e = c.des; if (!e || e.rep > 0) return; e.repFrom = e.vis = 9; e.rep = REP_T; e.oculta = false; e.a = 1; core.texto(c.x, G - 120, 'REPARANDO...', '#ffe27a'); sfx('reparar'); }

  // ---------- REJA DE BAMBÚ: al abrirse (acertijo resuelto) estalla en pedazos del propio sprite ----------
  const REJA = { im: null, piezas: [] };
  function piezasReja(im, w, h) {   // el sprite alto de la reja cortado en trozos (4 columnas × 10 filas), a su tamaño en pantalla
    if (REJA.im === im && REJA.piezas.length) return REJA.piezas;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'), sw = Math.min(im.width, im.height * w / h);
    g.drawImage(im, (im.width - sw) / 2, 0, sw, im.height, 0, 0, w, h);   // igual que core.tira: la franja central
    const C = 4, F = 10, pw = w / C, ph = h / F, out = [];
    for (let f = 0; f < F; f++) for (let c = 0; c < C; c++) {
      const p = document.createElement('canvas'); p.width = Math.ceil(pw) + 2; p.height = Math.ceil(ph) + 2; p.getContext('2d').drawImage(cv, c * pw - 1, f * ph - 1, pw + 2, ph + 2, 0, 0, p.width, p.height); out.push({ c: p, cx: (c + .5) * pw, cy: (f + .5) * ph });
    }
    REJA.im = im; REJA.piezas = out; return out;
  }
  /** Llamado por elementos.js cuando una reja pasa de cerrada a abierta estando cerca. Devuelve true si la hizo pedazos (entonces ya no se dibuja). */
  D.romperReja = function (m, s, im) {
    if (!im || !im.width || Math.abs(s.h.x - (m.x + m.w / 2)) > 720 || PART.length > 90) return false;
    const x0 = m.x - 20, y0 = m.y - 8, w = m.w + 40, h = m.h + 8, dir = s.h.x < m.x ? 1 : -1, piezas = piezasReja(im, w, h);
    piezas.forEach(p => {
      const alto = 1 - (p.cy / h);   // 0 abajo … 1 arriba: lo de arriba sale más hacia arriba y a los lados
      PART.push({ x: x0 + p.cx, y: y0 + p.cy, vx: dir * (40 + Math.random() * 150) + (Math.random() - .5) * 200, vy: -(60 + Math.random() * 220) * (.4 + alto), r: 0, vr: (Math.random() - .5) * 9,
        w: p.c.width, h: p.c.height, c: '#5a9a28', t: 2.2 + Math.random() * 1.1, spr: p.c, hh: p.c.height * .32 });
    });
    core.chispas(m.x + m.w / 2, G - 30, 16, '#d8c08a'); core.chispas(m.x + m.w / 2, m.y + 80, 8, '#8fd16a'); sfx('crash'); s.shake = Math.max(s.shake || 0, .09); return true;
  };
  // ---------- CAMPANA DEL DOJO (reto «golpéala 3 veces»): cada golpe la abolla y la agrieta, sin dejar de funcionar ----------
  D.dibujarCampana = function (c, r, x, sw) {
    if (!DATA.campana_templo) return false; if (Math.abs(r.x - S().h.x) < 1800) pedir('campana_templo');
    const k = Math.min(3, r.n || 0), m = marco('campana_templo', k, x, G + 4, 150); if (!m) return false;
    c.save(); c.translate(x, G + 4); c.rotate(sw * .35); c.translate(-x, -(G + 4)); c.drawImage(m.im, m.ox, m.oy, m.f.w * m.sc, m.f.h * m.sc); c.restore(); return true;
  };
  D.golpeCampana = function (r) {   // virutas de bronce y madera con la textura de la propia campana
    const k = Math.min(3, Math.max(0, (r.n || 1) - 1)); astillas(r.x, G - 110, 7, ['metal', 'madera', 'cuerda'], (S().h.dir || 1), .8, { oid: 'campana_templo', k });
  };

  // ---------- DECORADOS (vallas, carteles y faroles de templo) ----------
  const FAROLES = ['farol_templo_a', 'farol_templo_b', 'farol_templo_flor', 'farol_piedra'], TOROS = ['toro_piedra_a', 'toro_piedra_b', 'toro_piedra_c', 'toro_piedra_d'];
  function adaptar(d) {
    if (d._adap === undefined) {
      d._adap = false; let oid = null; const hh = hash(d.x);
      if (d.tipo === 'valla') oid = hh < .5 ? 'valla_aspa' : 'valla_bambu';
      else if (d.tipo === 'cartel') oid = hh < .5 ? 'cartel_flecha_a' : 'cartel_flecha_b';
      else if (d.tipo === 'kitsune' && !d.premio && !d.oculto && !d.rompible && hash(d.x * 1.7 + 3) < .65) { d.tipo = 'farolTemplo'; oid = FAROLES[Math.floor(hash(d.x * 2.3) * FAROLES.length) % FAROLES.length]; }
      else if (d.tipo === 'farolTemplo') oid = FAROLES[Math.floor(hash(d.x * 2.3) * FAROLES.length) % FAROLES.length];
      else if (d.tipo === 'toro') oid = TOROS[Math.floor(hash(d.x * 1.3 + 7) * TOROS.length) % TOROS.length];   // conserva su premio: lo abre el primer golpe (ambiente.js)
      else if (d.tipo === 'bambu') oid = hash(d.x * .9 + 2) < .5 ? 'bambu_macolla_a' : 'bambu_macolla_b';
      if (oid && DATA[oid]) { d.des = nuevo(oid); d._adap = true; }
    }
    if (!d._adap) return null; const s = S(); if (s && Math.abs(d.x - s.cam - W / 2) < 1900) pedir(d.des.oid); return d.des;
  }
  D.adaptar = adaptar;
  D.dim = function (d) { const e = adaptar(d); if (!e) return null; const o = DATA[e.oid], f = o.frames[Math.min(e.idx, 9)]; return { w: o.ancho, hh: f.h * o.ancho / o.frames[0].w }; };
  /** Sombra del decorado que se rompe: sigue el ancho del cuadro visible y se va con los restos. null = no es de este módulo (sombra de siempre). */
  D.sombraDeco = function (d) {
    const e = d.des; if (!e) return null; const o = DATA[e.oid]; if (!o || d.roto) return { rx: 0, a: 0 };
    let a = .3; if (e.idx >= 9) { const age = S().t - e.t9; a = age < 2.4 ? .22 : Math.max(0, .22 * (1 - (age - 2.4))); }
    return { rx: o.ancho * .42 * Math.min(1.15, o.frames[Math.min(e.idx, 9)].w / o.frames[0].w), a };
  };
  D.golpeDeco = function (d, dir) {
    const e = d.des; if (!e || e.idx >= 9 || d.roto) return; const o = DATA[e.oid], s = S(); const hh = D.dim(d).hh;
    e.hits++; const antes = e.idx; e.idx = idxPara(o, e.hits); e.sh = 1;
    astillas(d.x, G - hh * .5, 7 + (e.idx - antes) * 3, matsDe(o, d), dir, .95); sfx('madera', e.idx / 9); s.shake = Math.max(s.shake || 0, .025);
    if (e.idx >= 9) { e.t9 = s.t; if (d.rompible && window.N1amb && N1amb.premioRotura) N1amb.premioRotura(d); sfx('crash'); astillas(d.x, G - 24, 14, matsDe(o, d), dir, 1.2); s.shake = Math.max(s.shake || 0, .07); core.chispas(d.x, G - 30, 12, '#d8c08a'); }
  };
  D.dibujarDeco = function (d, sx, capa) {
    const e = adaptar(d); if (!e) return false; const o = DATA[e.oid], s = S(), cx = core.cx;
    const m = marco(e.oid, e.idx, sx, G + 4, o.ancho); if (!m) return false;
    let a = 1; if (e.idx >= 9) { const age = s.t - e.t9; if (age > 3.4) { d.roto = true; return true; } a = age < 2.4 ? 1 : clamp(1 - (age - 2.4), 0, 1); }
    e.sh = Math.max(0, e.sh - (1 / 60) * 3);
    const hh = m.f.h * m.sc, T = window.N1amb ? N1amb.pose(d, hh) : null;
    cx.globalAlpha = (capa === 'frente' && Math.abs(d.x - s.h.x) < 170 ? .35 : 1) * a;
    cx.save(); if (T) { cx.translate(sx, T.py); cx.rotate(T.rot); cx.scale(1, T.sy); cx.translate(-sx, -T.py); }
    if (e.sh > 0) { const k = Math.sin(s.t * 70) * e.sh * 4; cx.translate(k, 0); }
    cx.drawImage(m.im, m.ox, m.oy, m.f.w * m.sc, m.f.h * m.sc);
    const lz = m.f.luz;   // farol de templo: la luz se debilita y titila a medida que se rompe
    if (o.tipo === 'farol' && lz) {
      const f0 = o.frames[0].luz, rel = f0 ? clamp(lz.n / f0.n, 0, 1) : 1, fl = .66 + .18 * Math.sin(s.t * 9 + d.x * .01) + .1 * Math.sin(s.t * 19 + d.x), al = clamp(fl * rel * (1 - Math.max(0, e.idx - 6) * .25), 0, 1);
      const gx = m.ox + lz.x * m.sc, gyy = m.oy + lz.y * m.sc, R = Math.max(70, lz.r * m.sc * 4.2); cx.globalCompositeOperation = 'lighter'; const col = o.luz || [255, 190, 90];
      cx.globalAlpha *= 1; cx.globalAlpha = a * al * .8; cx.drawImage(glow(col), gx - R, gyy - R, R * 2, R * 2);
      cx.globalAlpha = a * al * .45; cx.drawImage(glow(col), gx - R * 1.3, G - R * .16, R * 2.6, R * .32); cx.globalCompositeOperation = 'source-over';
    }
    cx.restore(); cx.globalAlpha = 1;
    if (window.N1amb && !(d.tipo === 'cartel' && e.idx >= 6)) N1amb.extra(d, sx, G + 4 - hh, o.ancho);
    return true;
  };

  // ================= reparar (E / botón 💬) y avisos =================
  const necesita = t => t.des && (t.fin || t.atasc) && !(t.des.rep > 0);
  D.interactuar = function () {
    const s = S(); if (!s || !s.N || s.nivel2) return false; const h = s.h;
    for (const t of s.N.elem) if (t.t === 'carreta' && necesita(t) && Math.abs(h.x - t.x) < 240 && Math.abs(h.y - G) < 170) { reparar(t); return true; }
    const Q = s.N._p; if (Q) for (const c of Q.cajas) if (c.destruida && c.des && !(c.des.rep > 0) && Math.abs(h.x - c.x) < 220 && Math.abs(h.y - G) < 170) { repararCaja(c); return true; }
    return false;
  };
  function aviso(c, x, y, txt) {
    const s = S(); c.save(); c.font = '16px Lilita One,Inter,sans-serif'; const tw = c.measureText(txt).width + 34, bx = clamp(x - tw / 2, 12, W - tw - 12), by = y - 44 - Math.sin(s.t * 5) * 2;
    c.globalAlpha = .96; core.caja(bx, by, tw, 38, 10, 'rgba(18,8,51,.92)', '#8fffb0');
    c.beginPath(); c.moveTo(x - 8, by + 38); c.lineTo(x + 8, by + 38); c.lineTo(x, by + 49); c.closePath(); c.fillStyle = 'rgba(18,8,51,.92)'; c.fill();
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, bx + tw / 2, by + 20); c.restore();
  }
  D.dibujar = function (capa) {
    if (capa !== 'frente') return; const s = S(), c = core.cx; if (!s || !s.N) return;
    PART.forEach(p => { const x = p.x - s.cam; if (x < -30 || x > W + 30) return; c.save(); c.globalAlpha = clamp(p.t * 1.6, 0, 1); c.translate(x, p.y); c.rotate(p.r); if (p.spr) c.drawImage(p.spr, -p.spr.width / 2, -p.spr.height / 2); else { c.fillStyle = p.c; c.strokeStyle = 'rgba(30,14,4,.85)'; c.lineWidth = 1.2; c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); c.strokeRect(-p.w / 2, -p.h / 2, p.w, p.h); } c.restore(); });
    const h = s.h, txt = '🔧 E · REPARAR';
    s.N.elem.forEach(t => { if (t.t === 'carreta' && necesita(t) && Math.abs(h.x - t.x) < 420) aviso(c, t.x - s.cam - 20, t.y - (t.fin ? 40 : (t.h || 90)) - 14, t.fin ? txt : '🔧 E · REPARAR RUEDA'); });
    const Q = s.N._p; if (Q) Q.cajas.forEach(b => { if (b.destruida && b.des && !(b.des.rep > 0) && Math.abs(h.x - b.x) < 420) aviso(c, b.x - s.cam, G - 50, txt); });
  };
  D.estado = () => ({ particulas: PART.length, cargado: Object.keys(PEDIDO) });
})();
