(function () {
  'use strict';
  const core = window.N1core, { G, W, rect, cruza, clamp } = core;
  const S = () => core.S();
  const cx = () => core.cx;
  const X = {};
  window.N1extra = X;

  const A = 'assets/nivel1/';
  const NOM = {
    campana: A + 'objetos_extra/campana_templo.png',
    corazon: A + 'objetos_extra/corazon_jade.png',
    farolOff: A + 'cueva/farol_papel_apagado.png',
    farolOn: A + 'cueva/farol_papel_encendido.png',
    farolPiedra: A + 'decorado/farol_templo.png',
    cartel: A + 'decorado_extra/cartel_flecha.png',
    altar: A + 'cueva_extra/altar_vela.png',
    cofre: A + 'objetos_extra/frasco_luz.png',
    sello: A + 'items_jefe/sello_piedra.png'
  };
  const im = {}; let carg = false;
  function cargar() {
    if (carg) return; carg = true;
    Object.keys(NOM).forEach(k => { const i = new Image(); i.onload = () => { im[k] = i; }; i.src = NOM[k]; });
  }

  function txt(x, y, s, col) { core.texto(x, y, s, col); }
  function boom(x, y, n, col) { core.chispas(x, y, n, col); }
  function sfx(n, a) { try { if (window.N1sfx && window.N1sfx[n]) window.N1sfx[n](a); } catch (e) {} }

  function lista() { const s = S(); if (!s || !s.N) return []; if (!s.N._x) s.N._x = s.N.elem.filter(e => e.tx); return s.N._x; }
  function cerca(r, d) { const h = S().h; return Math.abs(h.x - r.x) < (d || 150); }
  function golpeCaja(b) { const s = S(); let g = !!(s.tajo && cruza(s.tajo, b)); s.shur.forEach(q => { if (!q.golpe && !q.obj && cruza(rect(q.x - 16, q.y - 16, 32, 32), b)) { g = true; q.golpe = true; q.t = 0; } }); return g; }
  function dar(x, y, tipo, n) { const s = S(); for (let i = 0; i < (n || 1); i++) s.items.push({ x: x + (i - ((n || 1) - 1) / 2) * 42, y: y - (i % 2) * 18, tipo: tipo || 'pergamino', tomado: false }); }
  function resuelto(r, msg) { if (r.ok) return; r.ok = true; const s = S(); s.extrasOk = (s.extrasOk || 0) + 1; s.aviso = { t: 2.2, s: msg || 'RETO SECRETO COMPLETO' }; sfx('victoria'); boom(r.x, (r.y || G) - 90, 18, '#ffe27a'); }
  function premio(r, x, y) { dar(x, y, 'pergamino', 3); txt(x, y - 70, '+3', '#ffe27a'); resuelto(r); }

  function pasoCampana(r, dt) {
    if (r.cd > 0) r.cd -= dt;
    const b = rect(r.x - 44, G - 170, 88, 170);
    if (!r.ok && r.cd <= 0 && golpeCaja(b)) {
      r.n = (r.n || 0) + 1; r.cd = .35; r.swing = 1; sfx('paso'); boom(r.x, G - 120, 10, '#ffd36a');
      txt(r.x, G - 180, r.n + '/3', '#ffe27a');
      if (window.N1des) N1des.golpeCampana(r);
      if (r.n >= 3) { premio(r, r.x, G - 80); r.swing = 1.4; }
      else S().aviso = { t: 1.2, s: 'TOCA LA CAMPANA 3 VECES' };
    }
    r.swing = Math.max(0, (r.swing || 0) - dt * 1.4);
  }
  function pasoFaroles(r, dt) {
    r.t = (r.t || 0) + dt;
    if (r.ok) return;
    let enc = 0;
    r.lamps.forEach((l, i) => {
      l.cd = Math.max(0, (l.cd || 0) - dt);
      const b = rect(r.x + l.dx - 34, G - 150, 68, 150);
      if (!l.on && l.cd <= 0 && golpeCaja(b)) { l.on = true; l.cd = .3; sfx('nota', i); boom(r.x + l.dx, G - 110, 10, '#8fffb0'); txt(r.x + l.dx, G - 170, 'OK', '#8fffb0'); }
      if (l.on) enc++;
    });
    if (enc >= r.lamps.length) { premio(r, r.x, G - 80); }
  }
  function pasoCofre(r, abrir) {
    if (r.ok) return;
    if (abrir && cerca(r, 110)) {
      r.lock = true;
      resuelto(r, 'COFRE SECRETO ENCONTRADO');
      dar(r.x, G - 80, 'corazon', 1); dar(r.x, G - 100, 'pergamino', 2);
      txt(r.x, G - 170, 'SECRETO!', '#7dff9a');
      return true;
    }
    return false;
  }
  function pasoCarrera(r, dt) {
    const h = S().h;
    if (r.ok) return;
    if (!r.on) {
      if (Math.abs(h.x - r.x) < 60) { r.on = true; r.left = r.time || 14; S().aviso = { t: 2, s: 'CARRERA NINJA: LLEGA A LA META' }; sfx('nota', 2); }
      return;
    }
    r.left -= dt;
    if (Math.abs(h.x - r.x2) < 70) { premio(r, r.x2, G - 80); S().aviso = { t: 2.2, s: 'RAPIDO COMO EL VIENTO!' }; return; }
    if (r.left <= 0) { r.on = false; r.left = 0; S().aviso = { t: 1.8, s: 'INTENTALO OTRA VEZ' }; txt(h.x, G - 180, 'TIEMPO!', '#ff9f8a'); }
  }
  function pasoDiana(r, dt) {
    if (r.ok) return;
    r.opts.forEach(o => {
      o.cd = Math.max(0, (o.cd || 0) - dt);
      const b = rect(r.x + o.dx - 40, G - 150, 80, 120);
      if (o.cd <= 0 && golpeCaja(b)) {
        o.cd = .35;
        if (o.v === r.answer) { premio(r, r.x + o.dx, G - 90); }
        else { txt(r.x + o.dx, G - 170, 'CASI', '#ff9f8a'); sfx('error'); boom(r.x + o.dx, G - 120, 8, '#ff8a6b'); S().h.inv = Math.max(S().h.inv, .2); }
      }
    });
  }

  X.paso = function (dt) {
    const s = S(); if (!s || s.nivel2) return; cargar();
    lista().forEach(r => {
      if (Math.abs(r.x - s.h.x) > 1800) return;
      if (r.tx === 'campana') pasoCampana(r, dt);
      else if (r.tx === 'faroles') pasoFaroles(r, dt);
      else if (r.tx === 'cofre') pasoCofre(r);
      else if (r.tx === 'carrera') pasoCarrera(r, dt);
      else if (r.tx === 'diana') pasoDiana(r, dt);
    });
  };

  X.interactuar = function () {
    const s = S(); if (!s || s.nivel2) return false;
    for (const r of lista()) {
      if (r.ok) continue;
      if (r.tx === 'cofre' && cerca(r, 110)) { return !!pasoCofre(r, true); }
      if (r.tx === 'carrera' && cerca(r, 120) && !r.on) { r.on = true; r.left = r.time || 14; S().aviso = { t: 2, s: 'CARRERA NINJA: LLEGA A LA META' }; sfx('nota', 2); return true; }
    }
    return false;
  };

  function dibujarCartel(x, y, texto, col) {
    const c = cx(), s = S(), xx = x - s.cam;
    c.save(); c.font = 'bold 18px Lilita One,Inter,sans-serif'; const w = Math.max(120, c.measureText(texto).width + 34);
    c.fillStyle = 'rgba(10,4,30,.78)'; c.strokeStyle = col || '#ffc93c'; c.lineWidth = 2;
    c.beginPath(); if (c.roundRect) c.roundRect(xx - w / 2, y - 20, w, 38, 10); else c.rect(xx - w / 2, y - 20, w, 38); c.fill(); c.stroke();
    c.fillStyle = col || '#ffe27a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(texto, xx, y); c.restore();
  }

  X.dibujar = function (capa) {
    const s = S(); if (!s || s.nivel2) return; const c = cx();
    lista().forEach(r => {
      const x = r.x - s.cam; if (x < -400 || x > W + 400) return;
      if (r.tx === 'campana' && capa === 'atras') {
        const m = im.campana; const sw = (r.swing || 0) * Math.sin((s.t || 0) * 10) * .12;
        if (window.N1des && N1des.dibujarCampana(c, r, x, sw)) { if (!r.ok && cerca(r, 180)) dibujarCartel(x, G - 210, 'GOLPEA LA CAMPANA  ' + (r.n || 0) + '/3', '#ffd36a'); return; }
        c.save(); c.translate(x, G + 4); c.rotate(sw); if (m) { const w = 120, h = m.height * w / m.width; c.drawImage(m, -w / 2, -h, w, h); } else { c.fillStyle = '#c89a3a'; c.fillRect(-20, -140, 40, 120); }
        c.restore();
        if (!r.ok && cerca(r, 180)) dibujarCartel(x, G - 210, 'GOLPEA LA CAMPANA  ' + (r.n || 0) + '/3', '#ffd36a');
      }
      if (r.tx === 'faroles' && capa === 'atras') {
        r.lamps.forEach(l => {
          const lx = x + l.dx; const m = l.on ? (im.farolOn || im.farolPiedra) : (im.farolOff || im.farolPiedra);
          if (m) { const w = 72, h = m.height * w / m.width; c.drawImage(m, lx - w / 2, G + 6 - h, w, h); }
          if (l.on) { c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(lx, G - 90, 0, lx, G - 90, 90); g.addColorStop(0, 'rgba(120,255,170,.35)'); g.addColorStop(1, 'rgba(120,255,170,0)'); c.fillStyle = g; c.fillRect(lx - 90, G - 180, 180, 180); c.restore(); }
        });
        if (!r.ok && cerca(r, 260)) dibujarCartel(x, G - 230, 'ENCIENDE LOS 3 FAROLES', '#9fffb8');
      }
      if (r.tx === 'cofre' && capa === 'atras') {
        const yy = (r.y || G);
        const m = im.altar || im.cofre; if (m) { const w = 120, h = m.height * w / m.width; c.save(); if (r.ok) c.globalAlpha = .7; c.drawImage(m, x - w / 2, yy + 6 - h, w, h); c.restore(); }
        if (!r.ok) { const bob = Math.sin((s.t || 0) * 3) * 6; const cm = im.corazon; if (cm) { const w = 42, h = cm.height * w / cm.width; c.drawImage(cm, x - w / 2, yy - 150 + bob, w, h); } }
        if (!r.ok && cerca(r, 120)) dibujarCartel(x, yy - 220, (S().movil ? 'TOCA E / INTERACTUA' : 'PULSA E') + '  COFRE SECRETO', '#7dff9a');
      }
      if (r.tx === 'carrera' && capa === 'atras') {
        const cimg = im.cartel; if (cimg) { const w = 86, h = cimg.height * w / cimg.width; c.drawImage(cimg, x - w / 2, G + 6 - h, w, h); const x2 = r.x2 - s.cam; c.save(); c.filter = 'hue-rotate(90deg)'; c.drawImage(cimg, x2 - w / 2, G + 6 - h, w, h); c.restore(); }
        c.save(); c.strokeStyle = r.ok ? 'rgba(120,255,150,.45)' : 'rgba(255,226,122,.35)'; c.lineWidth = 3; c.setLineDash([10, 10]); c.beginPath(); c.moveTo(x, G - 30); c.lineTo(r.x2 - s.cam, G - 30); c.stroke(); c.setLineDash([]); c.restore();
        if (!r.ok) dibujarCartel(x, G - 210, r.on ? ('CARRERA! ' + Math.max(0, r.left).toFixed(1) + 's') : (S().movil ? 'ACERCATE/INTERACTUA: CARRERA' : 'PULSA E O ACERCATE: CARRERA'), r.on ? '#7dff9a' : '#ffe27a');
        if (r.ok) dibujarCartel(r.x2 - s.cam, G - 210, 'META COMPLETA', '#7dff9a');
      }
      if (r.tx === 'diana' && capa === 'atras') {
        const aimg = im.altar; if (aimg) { const w = 110, h = aimg.height * w / aimg.width; c.drawImage(aimg, x - w / 2, G + 6 - h, w, h); }
        dibujarCartel(x, G - 240, r.preg, '#ffe27a');
        r.opts.forEach(o => {
          const ox = x + o.dx; const sm = im.sello; if (sm) { const w = 76, h = sm.height * w / sm.width; c.save(); if (r.ok && o.v !== r.answer) c.globalAlpha = .35; c.drawImage(sm, ox - w / 2, G - 20 - h, w, h); c.restore(); }
          c.save(); c.font = 'bold 28px Lilita One,Inter,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 5; c.strokeStyle = '#2a1450'; c.strokeText(String(o.v), ox, G - 58); c.fillStyle = (r.ok && o.v === r.answer) ? '#7dff9a' : '#fff'; c.fillText(String(o.v), ox, G - 58); c.restore();
        });
        if (!r.ok && cerca(r, 280)) dibujarCartel(x, G - 290, 'GOLPEA LA RESPUESTA CORRECTA', '#ffd36a');
      }
    });
  };

  X.luces = function (L) {
    const s = S(); if (!s || s.nivel2) return;
    lista().forEach(r => {
      if (Math.abs(r.x - s.h.x) > 1200) return;
      if (r.tx === 'campana') L.push({ x: r.x, y: G - 120, r: r.ok ? 180 : 110 });
      if (r.tx === 'cofre' && !r.ok) L.push({ x: r.x, y: G - 110, r: 150 });
      if (r.tx === 'faroles') r.lamps.forEach(l => { if (l.on) L.push({ x: r.x + l.dx, y: G - 120, r: 180 }); });
      if (r.tx === 'diana') L.push({ x: r.x, y: G - 130, r: 120 });
      if (r.tx === 'carrera') { L.push({ x: r.x, y: G - 90, r: 100 }); L.push({ x: r.x2, y: G - 90, r: r.ok ? 180 : 100 }); }
    });
  };

  X.hud = function (c, caja) {
    const s = S(); if (!s || s.nivel2) return; const rs = lista(); if (!rs.length) return;
    const ok = rs.filter(r => r.ok).length;
    if (!ok && !rs.some(r => Math.abs(r.x - s.h.x) < 1800)) return;
    const y0 = s.hudY !== undefined ? s.hudY : 184; s.hudY = y0 + 36;   // apilado del HUD izquierdo
    caja(20, y0, 210, 30, 10, 'rgba(10,4,30,.52)', ok === rs.length ? '#7dff9a' : 'rgba(120,255,180,.55)');
    c.save(); c.font = 'bold 15px Lilita One,Inter,sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = ok === rs.length ? '#7dff9a' : '#bfffd0';
    c.fillText('Secretos/Retos ' + ok + '/' + rs.length, 34, y0 + 16); c.restore();
    const car = rs.find(r => r.tx === 'carrera' && r.on && !r.ok);
    if (car) { caja(W / 2 - 90, 104, 180, 34, 10, 'rgba(10,4,30,.72)', '#7dff9a'); c.save(); c.font = 'bold 18px Lilita One,Inter,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#7dff9a'; c.fillText('TIEMPO ' + Math.max(0, car.left).toFixed(1) + 's', W / 2, 122); c.restore(); }
  };

  X.resumen = function () {
    const rs = lista(); return { total: rs.length, resueltos: rs.filter(r => r.ok).length };
  };
})();
