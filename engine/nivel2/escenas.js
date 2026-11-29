/* engine/nivel2/escenas.js — «escenas» de cine del Nivel 2: transición entre ambientes y entrada del jefe.
 * Es una capa que se dibuja ENCIMA del juego y DEBAJO del HUD/banner (no tapa los carriles ni las puertas):
 *   · cambio de zona → destello, barrido de luz diagonal del color del ambiente, rayas de velocidad y barra de luz bajo el título
 *   · entrada del jefe → pulso rojo en los bordes, ondas de choque y franjas de peligro arriba y abajo
 * Los tiempos usan S.t (el reloj del juego), así que se congelan con la pausa y con el hit-stop. Se alimentan desde surf.js con
 *   N2Escenas.zona(S, amb) · N2Escenas.jefe(S)   y se pintan con   N2Escenas.dibujar(cx, S, W, H).
 * Respeta «reducir movimiento» (solo destellos suaves, sin barridos ni ondas). Si algo falla, se apaga sola. */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api; else root.N2Escenas = api;
})(typeof window !== 'undefined' ? window : globalThis, function (root) {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = t => 1 - Math.pow(1 - t, 3);
  const ACC = { dunas: [255, 196, 110], mina: [255, 170, 60], cielo: [150, 220, 255], templo: [200, 150, 255] };
  const DUR = { zona: 1.6, jefe: 2.4 };
  const est = { off: false };
  const reducido = () => { try { return !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } };
  try { if (root.location && /[?&]cam=0\b/.test(root.location.search)) est.off = true; } catch (e) { /* nada */ }

  const lista = S => S.esc || (S.esc = []);
  const cam = (z, rgb, r, vida) => { try { const C = root.NCam && root.NCam.n2; if (!C) return; C.golpe(z, 0, 0); C.luz(480, 270, r, rgb, vida, 1, true); } catch (e) { /* sin cámara */ } };

  function zona(S, amb) {
    if (est.off || !S) return;
    lista(S).push({ tipo: 'zona', amb, t0: S.t || 0, dur: DUR.zona });
    cam(.035, ACC[amb] || ACC.dunas, 520, .5);
  }
  function jefe(S) {
    if (est.off || !S) return;
    lista(S).push({ tipo: 'jefe', t0: S.t || 0, dur: DUR.jefe });
    try { const C = root.NCam && root.NCam.n2; if (C) { C.golpe(.08, 0, .12); C.luz(480, 270, 560, [255, 70, 55], .55, 1, true); } } catch (e) { /* sin cámara */ }
  }

  function dibZona(cx, e, k, W, H, a, red) {
    const c = ACC[e.amb] || ACC.dunas, rgb = c.join(',');
    const f = clamp(1 - k / .3, 0, 1);
    if (f > 0) { cx.fillStyle = 'rgba(255,255,255,' + (.26 * f * a) + ')'; cx.fillRect(0, 0, W, H); }
    const g = Math.sin(Math.PI * clamp(k * 1.1, 0, 1));          // barra de luz bajo el título (el banner vive en y≈215)
    if (g > 0) {
      const gr = cx.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, 'rgba(' + rgb + ',0)'); gr.addColorStop(.5, 'rgba(' + rgb + ',' + (.34 * g * a) + ')'); gr.addColorStop(1, 'rgba(' + rgb + ',0)');
      cx.fillStyle = gr; cx.fillRect(W * (.5 - .5 * g), 197, W * g, 38);
    }
    if (red) return;
    const p = ease(clamp(k / .6, 0, 1)), x = -260 + p * (W + 520);   // barrido diagonal
    cx.fillStyle = 'rgba(' + rgb + ',' + (.2 * (1 - .6 * p)) + ')';
    cx.beginPath(); cx.moveTo(x, 0); cx.lineTo(x + 190, 0); cx.lineTo(x + 110, H); cx.lineTo(x - 80, H); cx.closePath(); cx.fill();
    cx.strokeStyle = 'rgba(255,255,255,' + (.3 * (1 - k)) + ')'; cx.lineWidth = 2; cx.beginPath();   // rayas de velocidad
    for (let i = 0; i < 12; i++) { const y = (i * 47 + 13) % H, len = 120 + (i * 53) % 160, x0 = k * (900 + i * 70) - len; cx.moveTo(x0, y); cx.lineTo(x0 + len, y); }
    cx.stroke();
  }
  function dibJefe(cx, e, k, W, H, a, red) {
    const gr = cx.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, W * .65);
    gr.addColorStop(0, 'rgba(255,40,30,0)'); gr.addColorStop(1, 'rgba(255,40,30,' + (.46 * (1 - k) * a) + ')');
    cx.fillStyle = gr; cx.fillRect(0, 0, W, H);
    if (red) return;
    for (let j = 0; j < 2; j++) {                                  // ondas de choque
      const kk = clamp((k - j * .12) / .7, 0, 1); if (kk <= 0 || kk >= 1) continue;
      const r = kk * W * .75; cx.strokeStyle = 'rgba(255,110,80,' + (.6 * (1 - kk)) + ')'; cx.lineWidth = 2 + 12 * (1 - kk);
      cx.beginPath(); cx.ellipse(W / 2, H * .5, r, r * .55, 0, 0, 6.2832); cx.stroke();
    }
    const al = clamp(Math.min(k / .12, (1 - k) / .3), 0, 1);       // franjas de peligro
    if (al > 0) {
      cx.save(); cx.globalAlpha = al * .85;
      [0, H - 14].forEach(y0 => { cx.save(); cx.beginPath(); cx.rect(0, y0, W, 14); cx.clip(); cx.fillStyle = '#12090c'; cx.fillRect(0, y0, W, 14);
        cx.fillStyle = '#e8c31f'; const off = (k * 260) % 56; for (let x = -56 + off; x < W + 56; x += 56) { cx.beginPath(); cx.moveTo(x, y0 + 14); cx.lineTo(x + 14, y0 + 14); cx.lineTo(x + 28, y0); cx.lineTo(x + 14, y0); cx.closePath(); cx.fill(); } cx.restore(); });
      cx.restore();
    }
  }

  function dibujar(cx, S, W, H) {
    if (est.off || !cx || !S || !S.esc || !S.esc.length) return;
    try {
      const t = S.t || 0, red = reducido(), a = red ? .35 : 1;
      for (let i = S.esc.length - 1; i >= 0; i--) {
        const e = S.esc[i], k = (t - e.t0) / e.dur;
        if (k < 0 || k >= 1) { S.esc.splice(i, 1); continue; }   // k<0: la partida se reinició
        cx.save(); cx.globalCompositeOperation = 'lighter';
        if (e.tipo === 'zona') dibZona(cx, e, k, W, H, a, red); else dibJefe(cx, e, k, W, H, a, red);
        cx.restore();
      }
    } catch (err) { est.off = true; }
  }
  return { zona, jefe, dibujar, DUR, ACC, _apagar: () => { est.off = true; }, _encender: () => { est.off = false; } };
});
