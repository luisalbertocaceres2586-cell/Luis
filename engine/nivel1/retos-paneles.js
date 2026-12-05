/* Ventanas de pensar de los retos de ingenio del Nivel 1 (v2): armar el puente, mover rocas, girar espejos y equilibrar la balanza.
 * Se abren con E (o el botón 💬) frente al reto. Mientras están abiertas el juego queda en pausa (s.eligiendo) y las teclas pasan por tecla()
 * (motor.js las enruta aquí). Funcionan con teclado, ratón y toque. La lógica de cada tablero está en retos-logica.js (probada en Node).
 *   N1retPan.abrir(reto, { S, core, imgs, resolver, armar }) · cerrar() · activo() · tecla(evento) */
(function () {
  'use strict';
  const P = {}; window.N1retPan = P;
  const RL = () => window.RetosLogica;
  const CW = 720, CH = 430;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  /** @type {any} */ let el = null, st = null, def = null, api = null, cv = null, c = null, msgEl = null, btnsEl = null, tituloEl = null;
  let raf = 0, prevEleg = false;
  const sfx = (n, a) => { try { if (window.N1sfx && window.N1sfx[n]) window.N1sfx[n](a); } catch (e) { /* nada */ } };
  const ahora = () => performance.now() / 1000, contarPista = s => { s.r.pistas = (s.r.pistas || 0) + 1; }, contarError = s => { s.r.errores = (s.r.errores || 0) + 1; };
  const MAPA_CANA = { 2: 'bambu_a', 3: 'bambu_b', 4: 'bambu_c', 6: 'bambu_d' };
  const img = n => (api && api.imgs && api.imgs[n]) || null;

  // ---------- dibujo común ----------
  function fondo(g) {
    const gr = g.createLinearGradient(0, 0, 0, CH); gr.addColorStop(0, '#2b2468'); gr.addColorStop(.55, '#3d3a8c'); gr.addColorStop(1, '#1c1747'); g.fillStyle = gr; g.fillRect(0, 0, CW, CH);
    g.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 26; i++) g.fillRect((i * 97) % CW, (i * 53) % CH, 2, 2);
  }
  function dibImg(g, n, x, y, w, h, alpha) { const m = img(n); if (!m) return false; g.save(); if (alpha !== undefined) g.globalAlpha = alpha; g.drawImage(m, x, y, w, h === undefined ? m.height * w / m.width : h); g.restore(); return true; }
  function texto(g, t, x, y, tam, col, ali) { g.save(); g.font = 'bold ' + tam + 'px Lilita One,Inter,sans-serif'; g.textAlign = ali || 'center'; g.textBaseline = 'middle'; g.lineWidth = Math.max(3, tam * .2); g.strokeStyle = 'rgba(10,4,30,.9)'; g.lineJoin = 'round'; g.strokeText(t, x, y); g.fillStyle = col || '#fff'; g.fillText(t, x, y); g.restore(); }
  function pared(g, x, y, w, h) { g.save(); g.fillStyle = '#6a6f7c'; g.strokeStyle = '#25232f'; g.lineWidth = 3; g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, 6); else g.rect(x, y, w, h); g.fill(); g.stroke(); g.restore(); }
  function losaCelda(g, x, y, t, tono) { g.save(); g.fillStyle = tono || '#7d8795'; g.fillRect(x + 1, y + 1, t - 2, t - 2); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; g.strokeRect(x + 1.5, y + 1.5, t - 3, t - 3); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(x + 4, y + 4, t - 8, (t - 8) * .45); g.restore(); }

  // =====================================================================================================
  // PUENTE DE BAMBÚ: elige cañas hasta sumar justo la medida del abismo
  // =====================================================================================================
  const PUENTE = {
    titulo: '🌉 MESA DE ARMADO · PUENTE DE BAMBÚ',
    ayuda: 'El abismo mide {u} tramos. Toca las cañas de abajo para armar el puente: tiene que medir EXACTAMENTE {u}. Toca una caña puesta para quitarla.',
    init(s, r) { s.u = r.u; s.piezas = r.piezas; s.usadas = []; const suma = r.piezas.reduce((a, v) => a + v, 0); s.cell = Math.max(30, Math.min(54, Math.floor((CW - 90) / r.u), Math.floor((2 * (CW - 90) * .9 - 16 * r.piezas.length) / suma))); s.caj = []; },
    suma(s) { return s.usadas.reduce((a, i) => a + s.piezas[i], 0); },
    pintar(g, s, t) {
      fondo(g); const cell = s.cell, x0 = Math.round((CW - s.u * cell) / 2), yS = 118, suma = this.suma(s);
      pared(g, 0, 150, x0 - 8, 70); pared(g, x0 + s.u * cell + 8, 150, CW - (x0 + s.u * cell + 8), 70);
      g.fillStyle = 'rgba(5,2,20,.6)'; g.fillRect(x0 - 8, 150, s.u * cell + 16, 70);
      g.save(); g.setLineDash([6, 5]); g.strokeStyle = 'rgba(255,226,122,.55)'; g.lineWidth = 2; for (let i = 0; i < s.u; i++) g.strokeRect(x0 + i * cell + 2, yS, cell - 4, 44); g.restore();
      let px = x0; s.caj = [];
      s.usadas.forEach((i, k) => { const v = s.piezas[i], w = v * cell; if (!dibImg(g, MAPA_CANA[v], px + 1, yS, w - 2, 44)) { g.fillStyle = '#6faa3a'; g.fillRect(px + 1, yS, w - 2, 44); } texto(g, String(v), px + w / 2, yS + 22, 20, '#fff'); s.caj.push({ x: px, y: yS, w, h: 44, tipo: 'puesta', k }); px += w; });
      const ok = suma === s.u, pasado = suma > s.u;
      texto(g, ok ? '¡Justo! ' + suma + ' de ' + s.u : pasado ? 'Te pasaste por ' + (suma - s.u) : 'Llevas ' + suma + ' de ' + s.u + (suma ? ' · faltan ' + (s.u - suma) : ''), CW / 2, 84, 24, ok ? '#7dff9a' : pasado ? '#ff8a7a' : '#ffe27a');
      if (ok) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(125,255,154,' + (.12 + .08 * Math.sin(t * 6)) + ')'; g.fillRect(x0, yS - 6, s.u * cell, 56); g.restore(); }
      texto(g, 'Cañas disponibles (el número es su medida)', CW / 2, 246, 15, '#c9b8ff');
      let tx = 36, ty = 266; s.piezas.forEach((v, i) => {
        const w = v * cell; if (tx + w > CW - 30) { tx = 36; ty += 54; } const usada = s.usadas.indexOf(i) >= 0;
        if (!dibImg(g, MAPA_CANA[v], tx, ty, w, 44, usada ? .22 : 1)) { g.fillStyle = usada ? 'rgba(111,170,58,.25)' : '#6faa3a'; g.fillRect(tx, ty, w, 44); }
        if (!usada) texto(g, String(v), tx + w / 2, ty + 22, 20, '#fff'); else texto(g, '✓', tx + w / 2, ty + 22, 16, 'rgba(255,255,255,.4)');
        if (s.pista && s.pista.i === i && t < s.pista.hasta && !usada) { g.save(); g.strokeStyle = 'rgba(255,226,122,' + (.55 + .45 * Math.sin(t * 10)) + ')'; g.lineWidth = 4; g.shadowColor = '#ffe27a'; g.shadowBlur = 12; g.strokeRect(tx - 4, ty - 4, w + 8, 52); g.restore(); }
        s.caj.push({ x: tx, y: ty, w, h: 44, tipo: 'caña', i, usada }); tx += w + 16;
      });
    },
    clic(s, x, y) {
      const h = s.caj.find(q => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h); if (!h || s.fin) return;
      if (h.tipo === 'caña' && !h.usada) { s.usadas.push(h.i); sfx('paso'); const su = this.suma(s); decir(su > s.u ? 'Te pasaste por ' + (su - s.u) + ': quita una caña' : su === s.u ? '¡Justo! Pulsa CRUZAR' : 'Llevas ' + su + ' de ' + s.u); }
      else if (h.tipo === 'puesta') { s.usadas.splice(h.k, 1); sfx('paso'); decir('Quitaste una caña'); }
      refrescarBotones();
    },
    pista(s) {
      if (s.fin) return; contarPista(s); const p = RL().pistaPuente({ u: s.u, piezas: s.piezas }, s.usadas);
      if (p.tipo === 'listo') decir('¡Ya mide justo! Pulsa CRUZAR'); else if (p.tipo === 'quitar') { decir('Pista: con lo que pusiste ya no se puede llegar. Quita una caña'); sfx('error'); }
      else { s.pista = { i: p.i, hasta: ahora() + 3.5 }; decir('Pista: la caña que brilla te sirve'); }
    },
    tecla(s, code) { if (code === 'Enter' || code === 'Space') cruzar(); else if (code === 'Backspace' || code === 'KeyZ') { s.usadas.pop(); refrescarBotones(); } else if (code === 'KeyR') { s.usadas = []; refrescarBotones(); } },
    botones(s) { const su = this.suma(s); return [{ t: '✔ ¡CRUZAR!', f: cruzar, off: su !== s.u || s.usadas.length < 2 }, { t: '↩ Quitar última', f: () => { s.usadas.pop(); refrescarBotones(); }, sec: 1, off: !s.usadas.length }, { t: '⟲ Vaciar', f: () => { s.usadas = []; refrescarBotones(); }, sec: 1, off: !s.usadas.length }, { t: '💡 Pista', f: () => this.pista(s), sec: 1 }]; }
  };
  function cruzar() {
    if (!st || st.fin || def !== PUENTE) return; const su = PUENTE.suma(st);
    if (su !== st.u || st.usadas.length < 2) { contarError(st); decir(su < st.u ? 'Todavía no llega: faltan ' + (st.u - su) : 'Te pasaste por ' + (su - st.u)); sfx('error'); return; }
    const rr = st.r, sel = st.usadas.slice(); st.fin = performance.now(); st.accion = () => api.armar(rr, sel); sfx('acierto'); decir('¡El puente se arma!'); refrescarBotones();
  }

  // =====================================================================================================
  // ESTANQUE DE PIEDRAS (Sokoban): empuja rocas hasta rellenar los estanques
  // =====================================================================================================
  const ESTANQUE = {
    titulo: '🪨 ESTANQUE DE PIEDRAS',
    ayuda: 'Empuja las rocas contra el agua para rellenarla. Solo se empuja (no se jala) y el agua no se pisa. Flechas o toca el tablero. ¿Te atoraste? Deshacer o Reiniciar.',
    init(s, r) { const RLg = RL(); s.etapa = r.etapa || 0; s.total = r.etapas || RLg.SOKOBAN_TIERS.length; s.niv = RLg.tableroSoko(s.etapa, (r.vs || [])[s.etapa]); s.sk = RLg.sokoNuevo(s.niv); s.hist = []; },
    medidas(s) { const k = s.sk, t = Math.min(76, Math.floor((CW - 40) / k.w), Math.floor((CH - 40) / k.h)); return { t, ox: Math.round((CW - k.w * t) / 2), oy: Math.round((CH - k.h * t) / 2) + 6 }; },
    pintar(g, s, t) {
      fondo(g); const k = s.sk, M = this.medidas(s), T = M.t, cel = (x, y) => [M.ox + x * T, M.oy + y * T]; const kc = (x, y) => x + ',' + y;
      for (let y = 0; y < k.h; y++) for (let x = 0; x < k.w; x++) { if (k.muros.has(kc(x, y))) continue; const [px, py] = cel(x, y); losaCelda(g, px, py, T, (x + y) % 2 ? '#7b8493' : '#838c9b'); }
      k.pozos.forEach(q => { const [x, y] = q.split(',').map(Number), [px, py] = cel(x, y), lleno = k.rellenos.has(q); if (!dibImg(g, lleno ? 'estanque_lleno' : 'estanque_vacio', px - 2, py - 2, T + 4, T + 4)) { g.fillStyle = lleno ? '#6a7a8a' : '#2a6cb0'; g.fillRect(px, py, T, T); } });
      const obj = []; k.muros.forEach(q => { const [x, y] = q.split(',').map(Number); obj.push({ y, tipo: 'm', x }); }); k.rocas.forEach(q => { const [x, y] = q.split(',').map(Number); obj.push({ y: y + .01, tipo: 'r', x }); }); obj.push({ y: k.y + .02, tipo: 'p', x: k.x });
      obj.sort((a, b) => a.y - b.y).forEach(o => {
        const [px, py] = cel(o.x, Math.floor(o.y));
        if (o.tipo === 'm') { const m = img('pilar_runas'); if (m) { const w = T * 1.05, h = m.height * w / m.width; g.drawImage(m, px + (T - w) / 2, py + T - h + 4, w, h); } else pared(g, px, py, T, T); }
        else if (o.tipo === 'r') { const n = (o.x + Math.floor(o.y)) % 2 ? 'roca_musgo' : 'roca', m = img(n); if (m) { const w = T * .98, h = m.height * w / m.width; g.drawImage(m, px + (T - w) / 2, py + T - h + 2, w, h); } else { g.fillStyle = '#8a8f98'; g.beginPath(); g.arc(px + T / 2, py + T / 2, T * .4, 0, 7); g.fill(); } }
        else { g.save(); g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(px + T / 2, py + T * .86, T * .3, T * .1, 0, 0, 7); g.fill(); g.font = Math.round(T * .78) + 'px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🥷', px + T / 2, py + T * .52 + Math.sin(t * 4) * 1.5); g.restore(); }
      });
      if (s.pista && t < s.pista.hasta) { const [px, py] = cel(k.x, k.y), d = s.pista.d, off = Math.sin(t * 9) * 5; texto(g, d[0] > 0 ? '▶' : d[0] < 0 ? '◀' : d[1] > 0 ? '▼' : '▲', px + T / 2 + d[0] * (T * .85 + off), py + T / 2 + d[1] * (T * .85 + off), Math.round(T * .6), '#ffe27a'); }
      texto(g, 'Etapa ' + (s.etapa + 1) + '/' + s.total + ' · Estanques ' + k.rellenos.size + '/' + k.pozos.size + ' · Pasos ' + k.pasos, CW / 2, 20, 17, '#ffe27a');
    },
    mover(s, dx, dy) {
      if (s.fin) return; const RLg = RL(), antes = RLg.sokoCopia(s.sk), res = RLg.sokoMover(s.sk, dx, dy);
      if (!res.ok) { if (res.agua) { contarError(s); decir('¡El agua no se pisa! Empuja una roca para rellenarla'); sfx('error'); } return; }
      s.hist.push(antes); if (s.hist.length > 400) s.hist.shift(); sfx(res.relleno ? 'acierto' : 'paso');
      if (res.relleno) decir('¡Estanque relleno!');
      if (RLg.sokoResuelto(s.sk)) {
        s.fin = performance.now(); const ult = s.etapa + 1 >= s.total; decir(ult ? '¡Todos los estanques rellenos!' : '¡Etapa superada! Viene una más difícil');
        s.accion = () => { s.r.etapa = s.etapa + 1; if (ult) api.resolver(s.r); else { P._siguiente(); } }; if (!ult) s.noCierra = true;
      }
      refrescarBotones();
    },
    pista(s) {
      if (s.fin) return; contarPista(s); const c = RL().sokoCamino(s.sk);
      if (!c) { decir('Pista: esta posición ya no tiene salida. Usa Deshacer o Reiniciar'); sfx('error'); return; } if (!c.dir) return;
      s.pista = { d: c.dir, hasta: ahora() + 3 }; decir('Pista: mueve hacia ' + (c.dir[0] > 0 ? 'la derecha' : c.dir[0] < 0 ? 'la izquierda' : c.dir[1] > 0 ? 'abajo' : 'arriba') + ' (faltan ' + c.pasos + ' pasos)');
    },
    deshacer(s) { if (s.fin || !s.hist.length) return; s.sk = s.hist.pop(); sfx('paso'); refrescarBotones(); },
    reiniciar(s) { if (s.fin) return; contarError(s); s.sk = RL().sokoNuevo(s.niv); s.hist = []; decir('Tablero reiniciado'); refrescarBotones(); },
    clic(s, x, y) {
      const M = this.medidas(s), cx0 = Math.floor((x - M.ox) / M.t), cy0 = Math.floor((y - M.oy) / M.t); if (cx0 < 0 || cy0 < 0 || cx0 >= s.sk.w || cy0 >= s.sk.h) return;
      const dx = cx0 - s.sk.x, dy = cy0 - s.sk.y; if (!dx && !dy) return; if (Math.abs(dx) >= Math.abs(dy)) this.mover(s, Math.sign(dx), 0); else this.mover(s, 0, Math.sign(dy));
    },
    tecla(s, code) {
      if (code === 'ArrowLeft' || code === 'KeyA') this.mover(s, -1, 0); else if (code === 'ArrowRight' || code === 'KeyD') this.mover(s, 1, 0);
      else if (code === 'ArrowUp' || code === 'KeyW') this.mover(s, 0, -1); else if (code === 'ArrowDown' || code === 'KeyS') this.mover(s, 0, 1);
      else if (code === 'KeyZ' || code === 'Backspace') this.deshacer(s); else if (code === 'KeyR') this.reiniciar(s);
    },
    botones(s) { return [{ t: '◀', f: () => this.mover(s, -1, 0), pad: 1 }, { t: '▲', f: () => this.mover(s, 0, -1), pad: 1 }, { t: '▼', f: () => this.mover(s, 0, 1), pad: 1 }, { t: '▶', f: () => this.mover(s, 1, 0), pad: 1 }, { t: '↩ Deshacer', f: () => this.deshacer(s), sec: 1, off: !s.hist.length }, { t: '⟲ Reiniciar', f: () => this.reiniciar(s), sec: 1 }, { t: '💡 Pista', f: () => this.pista(s), sec: 1 }]; }
  };

  // =====================================================================================================
  // SANTUARIO DE ESPEJOS: toca los espejos para girarlos y lleva el rayo a todos los cristales
  // =====================================================================================================
  const ESPEJOS = {
    titulo: '🔆 SANTUARIO DE ESPEJOS',
    ayuda: 'El farol lanza un rayo hacia la derecha. Toca un espejo para girarlo ( / o \\ ). El rayo rebota en los espejos y se detiene en los pilares. ¡Enciende TODOS los cristales!',
    init(s, r) { const RLg = RL(); s.etapa = r.etapa || 0; s.total = r.etapas || RLg.ESPEJOS_TIERS.length; s.niv = RLg.tableroEspejos(s.etapa, (r.vs || [])[s.etapa]); s.o = s.niv.espejos.map(m => m.o); s.sel = 0; s.tr = RLg.trazar(s.niv, s.o); },
    medidas(s) { const n = s.niv, t = Math.min(80, Math.floor((CW - 40) / n.w), Math.floor((CH - 50) / n.h)); return { t, ox: Math.round((CW - n.w * t) / 2), oy: Math.round((CH - n.h * t) / 2) + 10 }; },
    pintar(g, s, t) {
      fondo(g); const n = s.niv, M = this.medidas(s), T = M.t, cc = (x, y) => [M.ox + x * T, M.oy + y * T];
      for (let y = 0; y < n.h; y++) for (let x = 0; x < n.w; x++) { const [px, py] = cc(x, y); losaCelda(g, px, py, T, (x + y) % 2 ? '#5b667b' : '#626e84'); }
      // rayo (debajo de los objetos pero encima del suelo)
      const tr = s.tr, pts = []; const e = cc(n.emisor.x, n.emisor.y); pts.push([e[0] + T / 2, e[1] + T / 2]);
      tr.celdas.forEach(q => { const p = cc(q.x, q.y); pts.push([p[0] + T / 2, p[1] + T / 2]); });
      if (tr.celdas.length) { const q = tr.celdas[tr.celdas.length - 1], p = cc(q.x, q.y); pts.push([p[0] + T / 2 + q.s[0] * T / 2, p[1] + T / 2 + q.s[1] * T / 2]); }
      g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.shadowColor = '#ffd23c'; g.shadowBlur = 16; g.strokeStyle = 'rgba(255,214,70,.9)'; g.lineWidth = Math.max(6, T * .13); g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke();
      g.shadowBlur = 0; g.strokeStyle = '#fffbe0'; g.lineWidth = Math.max(2, T * .04); g.stroke(); g.restore();
      const dib1 = (nom, x, y, esc) => { const [px, py] = cc(x, y), m = img(nom); if (m) { const w = T * (esc || 1), h = m.height * w / m.width; g.drawImage(m, px + (T - w) / 2, py + T - h + 2, w, h); return true; } return false; };
      if (!dib1('emisor', n.emisor.x, n.emisor.y, 1.05)) { const [px, py] = cc(n.emisor.x, n.emisor.y); g.fillStyle = '#c9a23c'; g.fillRect(px + 8, py + 8, T - 16, T - 16); }
      n.bloques.forEach(b => { if (!dib1('pilar_bloq', b.x, b.y, 1)) { const [px, py] = cc(b.x, b.y); pared(g, px + 6, py + 6, T - 12, T - 12); } });
      n.cristales.forEach((q, i) => { const on = tr.encendidos.has(i); if (!dib1(on ? 'cristal_on' : 'cristal_off', q.x, q.y, 1)) { const [px, py] = cc(q.x, q.y); g.fillStyle = on ? '#ffd23c' : '#9aa5b1'; g.beginPath(); g.arc(px + T / 2, py + T / 2, T * .3, 0, 7); g.fill(); } });
      n.espejos.forEach((m, i) => { const sel = i === s.sel, pis = s.pista && s.pista.i === i && t < s.pista.hasta; if (!dib1(s.o[i] === 0 ? 'espejo_a' : 'espejo_b', m.x, m.y, 1)) { const [px, py] = cc(m.x, m.y); g.save(); g.strokeStyle = '#9fd4ff'; g.lineWidth = 6; g.beginPath(); if (s.o[i] === 0) { g.moveTo(px + 10, py + T - 10); g.lineTo(px + T - 10, py + 10); } else { g.moveTo(px + 10, py + 10); g.lineTo(px + T - 10, py + T - 10); } g.stroke(); g.restore(); }
        const [px, py] = cc(m.x, m.y); g.save(); g.strokeStyle = pis ? 'rgba(255,226,122,' + (.6 + .4 * Math.sin(t * 10)) + ')' : sel ? '#ffffff' : 'rgba(255,226,122,' + (.35 + .25 * Math.sin(t * 4 + i)) + ')'; g.lineWidth = pis ? 6 : sel ? 4 : 2; if (pis) { g.shadowColor = '#ffe27a'; g.shadowBlur = 14; } g.setLineDash(sel || pis ? [] : [5, 5]); g.strokeRect(px + 3, py + 3, T - 6, T - 6); g.restore(); });
      texto(g, 'Etapa ' + (s.etapa + 1) + '/' + s.total + ' · Cristales ' + tr.encendidos.size + '/' + n.cristales.length, CW / 2, 20, 17, '#ffe27a');
    },
    girar(s, i) {
      if (s.fin || i < 0 || i >= s.o.length) return; const RLg = RL(); s.o[i] ^= 1; s.sel = i; s.tr = RLg.trazar(s.niv, s.o); sfx('paso');
      if (RLg.espejosResuelto(s.niv, s.o)) {
        s.fin = performance.now(); const ult = s.etapa + 1 >= s.total; sfx('acierto'); decir(ult ? '¡Todos los cristales encendidos!' : '¡Cristal encendido! Viene un tablero más difícil');
        s.accion = () => { s.r.etapa = s.etapa + 1; if (ult) api.resolver(s.r); else P._siguiente(); }; if (!ult) s.noCierra = true;
      } else decir(s.tr.encendidos.size ? 'Vas bien: ' + s.tr.encendidos.size + ' de ' + s.niv.cristales.length + ' cristales' : 'El rayo todavía no llega a un cristal');
      refrescarBotones();
    },
    clic(s, x, y) { const M = this.medidas(s), cx0 = Math.floor((x - M.ox) / M.t), cy0 = Math.floor((y - M.oy) / M.t), i = s.niv.espejos.findIndex(m => m.x === cx0 && m.y === cy0); if (i >= 0) this.girar(s, i); },
    tecla(s, code) {
      const n = s.o.length; if (code === 'ArrowRight' || code === 'KeyD' || code === 'ArrowDown' || code === 'KeyS') { s.sel = (s.sel + 1) % n; }
      else if (code === 'ArrowLeft' || code === 'KeyA' || code === 'ArrowUp' || code === 'KeyW') { s.sel = (s.sel + n - 1) % n; }
      else if (code === 'Space' || code === 'Enter') this.girar(s, s.sel); else if (code === 'KeyR') this.reiniciar(s);
    },
    pista(s) { if (s.fin) return; contarPista(s); const i = RL().espejosPista(s.niv, s.o); if (i < 0) return; s.sel = i; s.pista = { i, hasta: ahora() + 3.5 }; decir('Pista: prueba girar el espejo que brilla'); },
    reiniciar(s) { if (s.fin) return; contarError(s); s.o = s.niv.espejos.map(m => m.o); s.tr = RL().trazar(s.niv, s.o); decir('Espejos como al inicio'); refrescarBotones(); },
    botones(s) { return [{ t: '↻ Girar el espejo marcado', f: () => this.girar(s, s.sel) }, { t: '⟲ Reiniciar', f: () => this.reiniciar(s), sec: 1 }, { t: '💡 Pista', f: () => this.pista(s), sec: 1 }]; }
  };

  // =====================================================================================================
  // BALANZA DEL DOJO: tabla × k en un plato; pesas de 1, 2, 5 y 10 en el otro
  // =====================================================================================================
  const BALANZA = {
    titulo: '⚖️ BALANZA DEL DOJO',
    ayuda: 'En el plato izquierdo hay {k} monedas de {tabla}. Pon pesas en el plato derecho hasta EQUILIBRAR la balanza. Las pesas son limitadas: piensa cuáles usar.',
    init(s, r) { s.plan = r.plan; s.der = []; s.ang = -.2; s.cajas = []; },
    suma(s) { return s.der.reduce((a, v) => a + v, 0); },
    pintar(g, s, t) {
      fondo(g); const pl = s.plan, izq = pl.tabla * pl.k, der = this.suma(s), dif = izq - der, objAng = clamp(-dif * .018, -.24, .24) * (dif === 0 ? 0 : 1);
      s.ang += (objAng - s.ang) * .12; const L = 195, px = CW / 2, py = 100, cs = Math.cos(s.ang), sn = Math.sin(s.ang);
      const sop = img('bal_soporte'); if (sop) { const w = 130, h = sop.height * w / sop.width; g.drawImage(sop, px - w / 2, py - 40, w, h); }
      const br = img('bal_brazo'); g.save(); g.translate(px, py); g.rotate(s.ang); if (br) g.drawImage(br, -L - 14, -26, 2 * L + 28, (2 * L + 28) * br.height / br.width); else { g.fillStyle = '#b8862e'; g.fillRect(-L, -6, 2 * L, 12); } g.restore();
      const plato = (nom, ex, ey) => { const m = img(nom), w = 132, h = m ? m.height * w / m.width : 160; if (m) g.drawImage(m, ex - w / 2, ey - 8, w, h); return ey - 8 + h * .8; };
      const ly = plato('bal_plato_i', px - L * cs, py - L * sn), ry = plato('bal_plato_d', px + L * cs, py + L * sn);
      // monedas del plato izquierdo
      for (let i = 0; i < pl.k; i++) { const fila = i < 4 ? 0 : 1, col = fila ? i - 4 : i, n = fila ? pl.k - 4 : Math.min(4, pl.k), x = px - L * cs + (col - (n - 1) / 2) * 32, y = ly - 12 - fila * 30; g.save(); g.fillStyle = '#e0b030'; g.strokeStyle = '#7a5a10'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 15, 0, 7); g.fill(); g.stroke(); g.restore(); texto(g, String(pl.tabla), x, y + 1, 15, '#4a2e00'); }
      texto(g, pl.tabla + ' × ' + pl.k + ' = ?', px - L * cs, ly + 22, 20, '#ffe27a');
      // pesas puestas en el plato derecho (se quitan tocándolas)
      s.cajas = []; const ancho = v => ({ 1: 38, 2: 46, 5: 54, 10: 62 }[v]); let acum = 0; s.der.forEach(v => acum += ancho(v) * .72);
      let x = px + L * cs - acum / 2; s.der.forEach((v, i) => { const w = ancho(v), m = img('pesa_' + v), h = m ? m.height * w / m.width : w, aw = w * .72; if (m) g.drawImage(m, x + (aw - w) / 2, ry - h + 6, w, h); s.cajas.push({ x: x - 4, y: ry - h, w: aw + 8, h, tipo: 'puesta', i }); x += aw; });
      texto(g, 'Plato derecho: ' + der, px + L * cs, ry + 20, 20, dif === 0 ? '#7dff9a' : '#fff');
      if (dif === 0) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(125,255,154,' + (.12 + .08 * Math.sin(t * 6)) + ')'; g.fillRect(0, 0, CW, CH); g.restore(); texto(g, '¡EQUILIBRIO!', px, 26, 30, '#7dff9a'); }
      else texto(g, dif > 0 ? 'Falta peso a la derecha' : 'Te pasaste de peso', px, 26, 20, dif > 0 ? '#ffe27a' : '#ff8a7a');
      // existencias
      RL().PESAS.forEach((v, k) => {
        const usadas = s.der.filter(q => q === v).length, quedan = pl.stock[v] - usadas, bx = CW / 2 + (k - 1.5) * 150, w = ancho(v) * 1.4, m = img('pesa_' + v), h = m ? m.height * w / m.width : w, by = 420;
        if (m) { g.save(); g.globalAlpha = quedan > 0 ? 1 : .25; g.drawImage(m, bx - w / 2, by - h, w, h); g.restore(); }
        texto(g, '×' + quedan, bx + w / 2 + 18, by - 14, 18, quedan > 0 ? '#ffe27a' : 'rgba(255,255,255,.4)'); s.cajas.push({ x: bx - w / 2 - 6, y: by - h - 6, w: w + 12, h: h + 12, tipo: 'pesa', v, quedan });
        if (s.pista && s.pista.v === v && t < s.pista.hasta) { g.save(); g.strokeStyle = 'rgba(255,226,122,' + (.55 + .45 * Math.sin(t * 10)) + ')'; g.lineWidth = 4; g.shadowColor = '#ffe27a'; g.shadowBlur = 12; g.strokeRect(bx - w / 2 - 6, by - h - 6, w + 12, h + 12); g.restore(); }
      });
    },
    poner(s, v) {
      if (s.fin) return; const usadas = s.der.filter(q => q === v).length; if (usadas >= s.plan.stock[v]) { decir('Ya no quedan pesas de ' + v); sfx('error'); return; }
      s.der.push(v); sfx('paso'); const su = this.suma(s), tot = s.plan.tabla * s.plan.k;
      if (su === tot) { s.fin = performance.now(); sfx('acierto'); decir('¡Equilibrio! ' + s.plan.tabla + ' × ' + s.plan.k + ' = ' + tot + ' y usaste ' + s.der.length + ' pesas'); s.accion = () => api.resolver(s.r); }
      else { if (su > tot) contarError(s); decir(su > tot ? 'Te pasaste por ' + (su - tot) : 'Llevas ' + su + ' en el plato derecho'); } refrescarBotones();
    },
    clic(s, x, y) {
      const h = s.cajas.find(q => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h); if (!h || s.fin) return;
      if (h.tipo === 'pesa') this.poner(s, h.v); else if (h.tipo === 'puesta') { s.der.splice(h.i, 1); sfx('paso'); decir('Quitaste una pesa'); refrescarBotones(); }
    },
    pista(s) {
      if (s.fin) return; contarPista(s); const p = RL().pistaBalanza(s.plan, s.der);
      if (p.tipo === 'quitar') { decir('Pista: con lo que hay ya no se puede equilibrar. Quita la última pesa'); sfx('error'); }
      else if (p.tipo === 'pesa') { s.pista = { v: p.v, hasta: ahora() + 3.5 }; decir('Pista: pon una pesa de ' + p.v + ' (la que brilla)'); }
    },
    tecla(s, code) { const m = { Digit1: 1, Digit2: 2, Digit3: 5, Digit4: 10, Numpad1: 1, Numpad2: 2, Numpad3: 5, Numpad4: 10 }[code]; if (m) this.poner(s, m); else if (code === 'Backspace' || code === 'KeyZ') { s.der.pop(); refrescarBotones(); } else if (code === 'KeyR') { s.der = []; refrescarBotones(); } },
    botones(s) { return [{ t: '↩ Quitar última', f: () => { if (!s.fin) { s.der.pop(); refrescarBotones(); } }, sec: 1, off: !s.der.length }, { t: '⟲ Vaciar plato', f: () => { if (!s.fin) { s.der = []; refrescarBotones(); } }, sec: 1, off: !s.der.length }, { t: '💡 Pista', f: () => this.pista(s), sec: 1 }]; }
  };

  const DEFS = { puente: PUENTE, estanque: ESTANQUE, espejos: ESPEJOS, balanza: BALANZA };

  // ---------- ventana ----------
  const CSS = '#n1RetoPanel{z-index:6}#n1RetoPanel .rtCaja{width:min(800px,97vw)}#n1RetoPanel canvas{display:block;margin:8px auto;width:100%;height:auto;max-height:58vh;object-fit:contain;border:2px solid rgba(255,201,60,.45);border-radius:12px;touch-action:none;cursor:pointer;background:#1c1747}' +
    '#n1RetoPanel .rtMsg{min-height:2.4em;font-size:clamp(8px,1.5vw,11px)}#n1RetoPanel .n1Btn[disabled]{opacity:.38;cursor:default}#n1RetoPanel .rtPad{display:flex;gap:6px}#n1RetoPanel .rtPad .n1Btn{min-width:46px;font-size:clamp(14px,3vw,20px);padding:8px 12px}';
  function estilos() { if (typeof document !== 'undefined' && !document.getElementById('n1RetCss')) { const e = document.createElement('style'); e.id = 'n1RetCss'; e.textContent = CSS; document.head.appendChild(e); } }
  function decir(t) { if (st) st.msg = t; if (msgEl) msgEl.textContent = t; }
  function refrescarBotones() {
    if (!btnsEl || !def || !st) return; btnsEl.innerHTML = ''; const lista = def.botones(st).concat([{ t: '✖ Salir', f: () => P.cerrar(), sec: 1 }]); let pad = null;
    lista.forEach(b => { const e = document.createElement('button'); e.type = 'button'; e.className = 'n1Btn' + (b.sec ? ' sec' : ''); e.textContent = b.t; if (b.off) e.disabled = true; e.addEventListener('click', ev => { ev.preventDefault(); b.f(); }); if (b.pad) { if (!pad) { pad = document.createElement('div'); pad.className = 'rtPad'; btnsEl.appendChild(pad); } pad.appendChild(e); } else btnsEl.appendChild(e); });
  }
  function bucle() {
    if (!st) return; const t = performance.now() / 1000; try { def.pintar(c, st, t); } catch (e) { console.warn('[retos] dibujo', e); }
    if (st.fin && performance.now() - st.fin > 1200) avanzar();
    raf = requestAnimationFrame(bucle);
  }
  function avanzar() { if (!st || !st.fin) return; const a = st.accion, nc = st.noCierra; st.fin = 0; st.accion = null; st.noCierra = false; if (!nc) P.cerrar(); if (a) a(); }   // con etapa siguiente la ventana sigue abierta
  P._siguiente = function () { if (!st) return; const r = st.r; montar(r); decir('Etapa ' + ((r.etapa || 0) + 1) + ' de ' + (r.etapas || 1) + ': ¡un poco más difícil!'); };
  function montar(r) {
    def = DEFS[r.tipo]; st = /** @type {any} */ ({ r, msg: '' }); def.init(st, r);
    tituloEl.textContent = def.titulo; const ayuda = def.ayuda.replace(/\{u\}/g, st.u).replace('{k}', st.plan ? st.plan.k : '').replace('{tabla}', st.plan ? st.plan.tabla : ''); decir(ayuda); refrescarBotones();
  }
  P.activo = () => !!st;
  P.abrir = function (r, a) {
    if (st || typeof document === 'undefined') return; const raiz = document.getElementById('n1Root'), tipo = DEFS[r.tipo]; if (!raiz || !tipo) return;
    api = a; estilos(); const s = api.S(); prevEleg = s.eligiendo; s.eligiendo = true; s.apunta = null; Object.keys(api.core.keys).forEach(k => { api.core.keys[k] = 0; });
    el = document.createElement('div'); el.className = 'n1Panel'; el.id = 'n1RetoPanel'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.innerHTML = '<div class="n1Card rtCaja"><h2></h2><p class="rtMsg" aria-live="polite"></p><canvas width="' + CW + '" height="' + CH + '"></canvas><div class="n1Fila rtBtns"></div></div>'; raiz.appendChild(el);
    tituloEl = el.querySelector('h2'); msgEl = el.querySelector('.rtMsg'); btnsEl = el.querySelector('.rtBtns'); cv = el.querySelector('canvas'); c = cv.getContext('2d'); el.setAttribute('aria-label', tipo.titulo);
    cv.addEventListener('pointerdown', ev => { ev.preventDefault(); if (!st) return; const rc = cv.getBoundingClientRect(); def.clic(st, (ev.clientX - rc.left) * CW / rc.width, (ev.clientY - rc.top) * CH / rc.height); });
    el.addEventListener('pointerdown', ev => ev.stopPropagation());
    montar(r); raf = requestAnimationFrame(bucle);
  };
  P.cerrar = function () {
    if (!st) return; cancelAnimationFrame(raf); raf = 0; const s = api && api.S(); if (s) s.eligiendo = prevEleg; if (el) el.remove(); el = null; st = null; def = null; cv = null; c = null;
    if (api) Object.keys(api.core.keys).forEach(k => { api.core.keys[k] = 0; });
  };
  P.tecla = function (e) {
    if (!st || !def) return; if (e.code === 'Escape' || e.code === 'KeyQ') { P.cerrar(); return; } def.tecla(st, e.code);
  };
  P._defs = DEFS; P._ventana = () => ({ st, def, avanzar });   // para pruebas
})();
