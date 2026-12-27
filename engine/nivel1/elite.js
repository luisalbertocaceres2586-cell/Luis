/* engine/nivel1/elite.js — enemigos de élite del Nivel 1 (más retos), animados con tiras de 10 cuadros.
 *
 * Arte: assets/nivel1/enemigos_anim/*_10.png (tira horizontal de 10 cuadros iguales; el arte mira a la IZQUIERDA).
 * Se engancha en elementos.js: actualizarEnemigo() → N1elite.ia(e, dt, env) y dibujarEnemigo() → N1elite.dibujar(e, env).
 *
 *  oniRojo      patrulla (1 golpe)                               ← caminar «oni_cam»
 *  zorroVeloz   patrulla y EMBISTE: aviso «!» → carga rápida     ← caminar «veloz_cam»
 *  bruto        patrulla, aguanta 2 golpes, no se pisa           ← caminar «gigante_cam»
 *  golemP       patrulla lenta, aguanta 4 golpes, no se pisa     ← caminar «golem_cam»
 *  ogroM        patrulla y da un MARTILLAZO: la onda solo alcanza a quien está en el suelo (se esquiva saltando)
 *  taikoOni     centinela: lanza dos llamaradas rasantes seguidas (hay que saltarlas con ritmo)
 *  tanukiNinja  centinela: tajo violeta de corto alcance (aléjate o salta alto)
 *  kappaNinja   centinela: ola de agua rápida que corre por el suelo
 * Todos avisan antes de atacar (fase «aviso», con «!» rojo) para que el reto sea justo. */
(function (root) {
  'use strict';
  const core = root.N1core; if (!core) return;
  const G = core.G;
  // w,h: caja de golpe · alto: alto del dibujo · al: alcance para empezar el ataque · F: [aviso, golpe, espera] en segundos
  const K = {
    oniRojo:     { ia: 'patrulla', w: 56, h: 104, alto: 190, fps: 8,  walk: 'aOniCam' },
    zorroVeloz:  { ia: 'embiste',  w: 60, h: 90,  alto: 176, fps: 12, walk: 'aVelozCam', al: 380, F: [.45, .55, 1.5], vel: 600 },
    bruto:       { ia: 'patrulla', w: 66, h: 112, alto: 202, fps: 7,  walk: 'aBrutoCam' },
    golemP:      { ia: 'patrulla', w: 92, h: 124, alto: 232, fps: 5,  walk: 'aGolemCam' },
    ogroM:       { ia: 'martillo', w: 70, h: 116, alto: 216, fps: 6,  walk: 'aOgroCam', atk: 'aOgroAtk', atkAlto: 222, al: 340, F: [.85, .5, 1.3], radio: 190 },
    taikoOni:    { ia: 'centinela', w: 64, h: 100, alto: 200, atk: 'aTaikoAtk', al: 620, F: [.8, .5, 2.0] },
    tanukiNinja: { ia: 'centinela', w: 64, h: 100, alto: 196, atk: 'aTanukiAtk', al: 330, F: [.75, .55, 1.8] },
    kappaNinja:  { ia: 'centinela', w: 60, h: 96,  alto: 190, atk: 'aKappaAtk', al: 640, F: [.8, .55, 2.0] }
  };
  const PISABLE = ['oniRojo', 'zorroVeloz', 'taikoOni', 'tanukiNinja', 'kappaNinja'];   // bruto, golem y ogro no se pisan: hay que cortarlos o lanzarles shuriken
  const rect = core.rect;

  function iniciarAtaque(e, k, dx) { e.fase = 'aviso'; e.f = k.F[0]; e.dir = dx > 0 ? 1 : -1; e.fx = false; }

  /** IA de un cuadro. Devuelve true si el tipo es de élite (y deja e.caja puesta para el resto de comprobaciones de elementos.js). */
  function ia(e, dt, env) {
    const k = K[e.kind]; if (!k) return false;
    const s = env.s, h = env.h, dx = h.x - e.x; e.t = (e.t || 0) + dt; e.dir = e.dir || 1;
    // ondas en marcha (llamaradas / olas): corren por el suelo, así que se esquivan saltando
    if (e.ondas) {
      e.ondas.forEach(o => { o.x += o.vx * dt; o.t -= dt; if (h.inv <= 0 && !(h.muerto > 0) && h.y >= G - 45 && Math.abs(h.x - o.x) < o.r) core.danio(e.kind, o.vx > 0 ? 1 : -1); });
      e.ondas = e.ondas.filter(o => o.t > 0);
    }
    if (e.seg > 0) { e.seg -= dt; if (e.seg <= 0) e.ondas.push({ x: e.x + e.dir * 70, vx: e.dir * 300, t: 1.9, r: 46, tipo: 'fuego' }); }   // 2.ª llamarada del taiko
    const patrulla = () => { e.x += (e.vx || 0) * dt; if (e.x < e.min || e.x > e.max) { e.vx = -(e.vx || 1); e.x = Math.max(e.min, Math.min(e.max, e.x)); } e.dir = e.vx > 0 ? 1 : -1; };
    const cerca = Math.abs(dx) < (k.al || 0) && Math.abs(h.y - e.y) < 130 && h.y >= G - 10;

    if (k.ia === 'patrulla') patrulla();
    else if (k.ia === 'embiste') {
      if (e.fase === 'carga') { e.x += e.dir * k.vel * dt; e.f -= dt; if (e.f <= 0) { e.fase = 'cd'; e.f = k.F[2]; } }
      else if (e.fase === 'aviso') { e.f -= dt; if (e.f <= 0) { e.fase = 'carga'; e.f = k.F[1]; } }
      else if (e.fase === 'cd') { e.f -= dt; if (e.f <= 0) e.fase = null; }
      else { patrulla(); if (cerca) iniciarAtaque(e, k, dx); }
      e.x = Math.max(e.min - 130, Math.min(e.max + 130, e.x));
    } else {   // 'martillo' (patrulla) y 'centinela' (quieto): aviso → golpe → espera
      if (e.fase === 'aviso') { e.f -= dt; if (e.f <= 0) { e.fase = 'golpe'; e.f = k.F[1]; e.fx = false; } }
      else if (e.fase === 'golpe') {
        e.f -= dt;
        if (!e.fx && e.f <= k.F[1] * .72) { e.fx = true; golpe(e, k, h, s); }
        if (e.f <= 0) { e.fase = 'cd'; e.f = k.F[2]; }
      }
      else if (e.fase === 'cd') { e.f -= dt; if (e.f <= 0) e.fase = null; }
      else { if (k.ia === 'martillo') patrulla(); else e.dir = dx > 0 ? 1 : -1; if (cerca) iniciarAtaque(e, k, dx); }
    }
    e.caja = rect(e.x - k.w / 2, e.y - k.h, k.w, k.h);
    return true;
  }

  /** El instante del golpe: aquí nace el daño (onda, llamarada, tajo). */
  function golpe(e, k, h, s) {
    const d = e.dir;
    if (e.kind === 'ogroM') {   // martillazo: onda en el suelo delante del ogro
      s.shake = .35; core.chispas(e.x + d * 120, G - 20, 26, '#ffb347');
      if (h.inv <= 0 && h.y >= G - 30 && Math.abs(h.x - (e.x + d * 140)) < k.radio) core.danio('ogroM', h.x > e.x ? 1 : -1, 1);
    } else if (e.kind === 'taikoOni') {   // dos llamaradas rasantes, con medio segundo de ritmo
      e.ondas = e.ondas || []; e.ondas.push({ x: e.x + d * 70, vx: d * 300, t: 1.9, r: 46, tipo: 'fuego' }); e.seg = .32; s.shake = .2; core.chispas(e.x + d * 90, G - 20, 14, '#ff8a3a');
    } else if (e.kind === 'kappaNinja') {   // una ola de agua rápida
      e.ondas = e.ondas || []; e.ondas.push({ x: e.x + d * 60, vx: d * 440, t: 1.9, r: 52, tipo: 'agua' }); s.shake = .15; core.chispas(e.x + d * 80, G - 30, 14, '#7fd6ff');
    } else if (e.kind === 'tanukiNinja') {   // tajo violeta: alcanza delante hasta unos 270 px y hasta ~190 px de altura
      s.shake = .25; core.chispas(e.x + d * 110, G - 40, 18, '#b69cff');
      const dd = (h.x - e.x) * d; if (h.inv <= 0 && dd > -20 && dd < 270 && h.y > G - 190) core.danio('tanukiNinja', d, 1);
    }
  }

  // ---------- dibujo ----------
  function cuadroAtaque(e, k) {   // 0-4 preparación · 5-7 golpe · 8-9 espera
    const f = e.f, F = k.F;
    if (e.fase === 'aviso') return Math.min(4, Math.floor((1 - f / F[0]) * 5));
    if (e.fase === 'golpe') return 5 + Math.min(2, Math.floor((1 - f / F[1]) * 3));
    if (e.fase === 'cd') return 8 + Math.min(1, Math.floor((1 - f / F[2]) * 2 * 1.2));
    return 0;
  }
  function onda(c, o, x, t) {
    c.save(); c.translate(x, G - 30);
    if (o.tipo === 'fuego') {
      const g = c.createRadialGradient(0, -6, 4, 0, -6, 70); g.addColorStop(0, 'rgba(255,230,120,.95)'); g.addColorStop(.5, 'rgba(255,120,30,.6)'); g.addColorStop(1, 'rgba(255,60,0,0)');
      c.fillStyle = g; c.beginPath(); c.ellipse(0, -10, 70, 46, 0, 0, 7); c.fill();
      for (let i = 0; i < 4; i++) { const fx = (i - 1.5) * 20, fh = 34 + Math.sin(t * 14 + i * 1.7) * 12; c.fillStyle = i % 2 ? '#ff9a2e' : '#ffd24a'; c.beginPath(); c.moveTo(fx - 12, 6); c.quadraticCurveTo(fx - 4, -fh * .7, fx + (o.vx > 0 ? 8 : -8), -fh); c.quadraticCurveTo(fx + 8, -fh * .4, fx + 12, 6); c.closePath(); c.fill(); }
    } else {
      const g = c.createRadialGradient(0, -10, 4, 0, -10, 70); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.5, 'rgba(90,200,255,.55)'); g.addColorStop(1, 'rgba(40,140,255,0)');
      c.fillStyle = g; c.beginPath(); c.ellipse(0, -14, 72, 50, 0, 0, 7); c.fill();
      c.strokeStyle = '#d8f6ff'; c.lineWidth = 6; c.lineCap = 'round'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0, 14, 28 + i * 14 + Math.sin(t * 12 + i) * 3, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
    }
    c.restore();
  }
  function dibujar(e, env) {
    const k = K[e.kind]; if (!k) return false;
    const s = env.s, c = env.c, img = env.img, tira = env.tira, x = e.x - s.cam;
    if (!e.vivo) {   // se desvanece al caer
      if (e.finS !== s) { e.finS = s; e.fin = s.t; }
      const t = s.t - e.fin; if (t < .45 && x > -250 && x < core.W + 250) { c.save(); c.globalAlpha = 1 - t / .45; tira(img[k.walk || k.atk], 10, 0, x, e.y + 4 - t * 40, (k.alto) * (1 + t * .15), e.dir > 0); c.restore(); }
      return true;
    }
    if (x < -260 || x > core.W + 260) return true;
    const atacando = e.fase === 'aviso' || e.fase === 'golpe' || (e.fase === 'cd' && k.atk);
    if (e.fase === 'aviso') { c.save(); c.fillStyle = 'rgba(255,60,60,.92)'; c.font = '34px Lilita One,Inter,sans-serif'; c.textAlign = 'center'; c.fillText('!', x, e.y - k.alto - 6); c.restore(); }
    c.save(); if (e.inv > 0 && Math.floor(s.t * 24) % 2) c.globalAlpha = .55;
    let ok = false;
    if (k.ia === 'centinela') {   // quieto: respira en el cuadro 0; ataca con el ciclo completo
      const fr = atacando ? cuadroAtaque(e, k) : 0, resp = atacando ? 1 : 1 + Math.sin(s.t * 3 + e.x * .01) * .012;
      c.translate(x, e.y + 4); c.scale(1, resp); ok = tira(img[k.atk], 10, fr, 0, 0, k.alto, e.dir > 0);
    } else if (k.ia === 'martillo' && atacando) {
      ok = tira(img[k.atk], 10, cuadroAtaque(e, k), x, e.y + 4, k.atkAlto, e.dir > 0);
    } else {
      let fr = Math.floor(s.t * k.fps + (e.x || 0) * .013) % 10;
      if (k.ia === 'embiste') { if (e.fase === 'aviso') fr = 0; else if (e.fase === 'carga') fr = Math.floor(s.t * 20) % 10; else if (e.fase === 'cd') fr = 4; }
      const sh = img[k.walk], tr = e.fase === 'aviso' && k.ia === 'embiste' ? Math.sin(s.t * 60) * 2 : 0;
      ok = tira(sh, 10, fr, x + tr, e.y + 4, k.alto, e.dir > 0);
    }
    c.restore();
    if (e.ondas) e.ondas.forEach(o => onda(c, o, o.x - s.cam, s.t));
    return true;
  }
  root.N1elite = { ia, dibujar, K, PISABLE };
})(window);
