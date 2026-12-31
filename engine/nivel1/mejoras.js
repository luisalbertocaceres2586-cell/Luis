/* Nivel 1: intro, impacto al golpear, villanos resaltados y premio al acertar. No cambia reglas ni colisiones. */
(function () {
  'use strict';
  const DUR = 14, TXT = ['BOSQUE DE BAMBÚ', 'El maestro te espera, aprendiz', 'Resuelve las multiplicaciones para abrir el camino', 'Los villanos brillan en rojo: ¡cuidado!', '¡A jugar!'];
  let st = null, visto = false;
  const saltar = () => { if (st && st.intro > .6) st.intro = DUR; };
  addEventListener('pointerdown', saltar); addEventListener('keydown', saltar);
  const vida = e => e.vivo ? (e.vida ?? e.hp ?? 1) : 0;
  function estado(S) {
    if (!st || st.S !== S) { st = { S, ac: S.aciertos, v: new Map(), alto: 0, destello: 0, chispas: [], vuelo: [], intro: S.nivel2 || visto || S.t > 1 ? DUR : 0, cam: S.cam }; visto = true; window.N1mej.st = st; }
    return st;
  }
  function chispa(x, y, n, col) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = 120 + Math.random() * 380; st.chispas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, t: .7, col }); } }
  // devuelve true cuando el juego debe quedarse quieto (intro o pausa de impacto)
  function congela(S, dt) {
    const m = estado(S);
    if (m.intro < DUR) { m.intro += dt; const p = Math.min(1, m.intro / DUR); S.cam = m.cam + Math.sin(p * Math.PI) * 1800; if (m.intro >= DUR) S.cam = m.cam; return true; }
    (S.enemigos || []).forEach(e => {
      const a = m.v.get(e), b = vida(e); m.v.set(e, b);
      if (a !== undefined && b < a) { m.alto = .09; m.destello = .16; S.shake = Math.max(S.shake, .22); chispa(e.x, e.y - 50, 22, '#fff2a8'); }
    });
    if (S.aciertos > m.ac) { m.ac = S.aciertos; const h = S.h; chispa(h.x, h.y - 90, 46, '#ffd95e'); m.farol = { x: h.x, y: h.y - 170, t: 1.4 }; for (let i = 0; i < 8; i++) m.vuelo.push({ x: h.x - S.cam, y: h.y - 90, t: -i * .07 }); }
    if (m.alto > 0) { m.alto -= dt; return true; }
    return false;
  }
  function encima(cx, S, W, H) {
    const m = estado(S), dt = 1 / 60; cx.save();
    (S.enemigos || []).forEach(e => {
      const x = e.x - S.cam; if (!e.vivo || x < -60 || x > W + 60) return;
      cx.strokeStyle = '#ff1f38'; cx.lineWidth = 5; cx.shadowColor = '#ff1f38'; cx.shadowBlur = 18; cx.beginPath(); cx.ellipse(x, e.y + 2, 46, 11, 0, 0, 7); cx.stroke(); cx.shadowBlur = 0;
      if (Math.abs(e.x - S.h.x) > 280 || x < 0 || x > W) return;
      const y = e.y - 128 + Math.sin(S.t * 9) * 4; cx.fillStyle = '#e8243c'; cx.strokeStyle = '#fff'; cx.lineWidth = 3; cx.beginPath(); cx.arc(x, y, 15, 0, 7); cx.fill(); cx.stroke(); cx.fillStyle = '#fff'; cx.font = 'bold 22px sans-serif'; cx.textAlign = 'center'; cx.fillText('!', x, y + 8);
    });
    cx.globalCompositeOperation = 'lighter';
    if (m.farol && m.farol.t > 0) { const f = m.farol; f.t -= dt; const x = f.x - S.cam, g = cx.createRadialGradient(x, f.y, 4, x, f.y, 170); g.addColorStop(0, 'rgba(255,235,160,' + Math.min(1, f.t) + ')'); g.addColorStop(1, 'rgba(255,170,40,0)'); cx.fillStyle = g; cx.fillRect(x - 170, f.y - 170, 340, 340); }
    m.chispas = m.chispas.filter(p => p.t > 0); m.chispas.forEach(p => { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 900 * dt; cx.globalAlpha = Math.max(0, p.t * 1.5); cx.fillStyle = p.col; cx.beginPath(); cx.arc(p.x - S.cam, p.y, 3 + p.t * 4, 0, 7); cx.fill(); });
    cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = 1;
    m.vuelo = m.vuelo.filter(v => v.t < 1); m.vuelo.forEach(v => { v.t += dt * 1.4; if (v.t < 0) return; const k = v.t * v.t, x = v.x + (60 - v.x) * k, y = v.y + (72 - v.y) * k - Math.sin(v.t * Math.PI) * 120; cx.font = '30px sans-serif'; cx.fillText('📜', x, y); });
    if (m.destello > 0) { m.destello -= dt; cx.fillStyle = 'rgba(255,255,255,' + Math.max(0, m.destello * 2) + ')'; cx.fillRect(-60, -420, W + 120, H + 700); }
    if (m.intro < DUR) {
      const i = Math.min(4, Math.floor(m.intro / DUR * 5)), f = (m.intro / DUR * 5) % 1; 
      cx.textAlign = 'center'; cx.fillStyle = 'rgba(12,5,35,.82)'; cx.fillRect(W / 2 - 440, H - 210, 880, 100); cx.globalAlpha = Math.max(0, Math.min(1, f * 5, (1 - f) * 5)); cx.fillStyle = '#ffd95e'; cx.font = (i ? '34px' : '48px') + ' Lilita One,Inter,sans-serif'; cx.fillText(TXT[i], W / 2, H - 158);
      cx.globalAlpha = .7; cx.fillStyle = '#fff'; cx.font = '18px Inter,sans-serif'; cx.fillText('Toca para saltar', W / 2, H - 128);
    }
    cx.restore();
  }
  window.N1mej = { congela, encima };
})();
