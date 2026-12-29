/* engine/nivel1/villanos.js — villanos animados del Nivel 1 y Akari, la rival que persigue al héroe.
   Sprites: assets/nivel1/villanos/ (cuadros "hoja:índice"). */
(function (root) {
  'use strict';
  const core = root.N1core, DATA = root.N1VILLDATA; if (!core || !DATA) return;
  const G = 560, W = core.W, S = () => core.S(), img = {};
  Object.keys(DATA).forEach(k => { img[k] = new Image(); img[k].src = 'assets/nivel1/villanos/' + DATA[k].atlas; });
  const R = (h, a, b) => Array.from({ length: b - a + 1 }, (_, i) => h + ':' + (a + i));
  const L = (...x) => x.join(' ').split(' ');
  /** @type {any} */
  const ANIM = {
    brote: { andar: R(1, 0, 9), alerta: L('2:0 2:1 2:2 2:1'), aviso: L('2:1 2:2'), salto: L('2:3 2:4 2:5 2:6'), cd: L('2:6 2:0'), muere: L('2:7 2:8 2:8 2:9') },
    zorro: { andar: R(6, 0, 4), aviso: L('6:5 7:0 7:1 6:6 7:2'), carga: L('6:7 7:3 7:4 7:5 6:8'), cd: L('6:9'), muere: L('7:6 7:7 7:8 7:9') },
    lancero: { andar: R(3, 0, 9), aviso: L('4:0 4:1 4:2 5:0 5:1 5:2'), carga: L('4:3 4:4 4:5 4:6 5:3 5:4 5:5 5:6'), cd: L('4:7 5:7'), muere: L('4:8 5:8 4:9 5:9') }
  };
  // Akari: [cuadros, fps, repetir]
  /** @type {any} */
  const AK = {
    llegar: [L('10:29 9:42 10:28 10:26 9:32'), 7], saludo: [L('10:0 10:1 10:2 10:3 9:0'), 4], burla: [L('10:4 10:3 9:1 10:4'), 4, 1],
    enojo: [L('10:5 10:6 10:8 10:5'), 5], sorpresa: [L('10:6 10:7'), 6, 1], dormir: [L('10:9'), 1, 1], acecho: [L('9:2 9:25 10:16 10:17'), 3, 1],
    correr: [R(9, 3, 8).concat(L('10:10 10:11 10:12')), 14, 1], caminar: [L('8:1 8:2 8:3 8:4'), 8, 1], derrape: [L('10:15 9:9 9:10 9:11'), 12],
    salto: [L('10:13 10:14 9:12 9:31 9:16'), 9], muro: [L('10:18'), 1, 1],
    preparar: [L('8:5 8:6 10:19 9:18 9:19'), 9], kunai: [L('10:20 9:21 9:26 9:27'), 12],
    tajo: [L('9:13 9:14 9:15 9:17 10:22 10:23 10:24 10:25'), 16], giro: [L('8:7 9:22 9:23 9:24 9:30'), 14],
    magia: [L('10:30 9:28 9:29 10:31 10:21 10:22'), 8], zorro: [L('9:39 10:27 9:39'), 6],
    bloqueo: [L('10:32'), 1], dano: [L('8:8 10:33'), 8], mareo: [L('10:34 9:33 9:34 9:35'), 5, 1],
    caida: [L('10:35 10:36 10:37 9:36 9:37 9:38'), 6], irse: [L('8:9 9:20 10:38 10:28 10:29'), 8]
  };

  function cuadro(k, id, x, y, dir, alfa) {
    const f = DATA[k].cuadros[id], c = core.cx, im = img[k]; if (!f || !im.complete || !im.width) return false;
    c.save(); c.translate(x, y); if (dir < 0) c.scale(-1, 1); if (alfa < 1) c.globalAlpha = Math.max(0, alfa);
    c.drawImage(im, f[0], f[1], f[2], f[3], -f[4] * f[5], -f[3] * f[5], f[2] * f[5], f[3] * f[5]); c.restore(); return true;
  }
  const PIEL = { ninja: 'brote', ninjaAtk: 'zorro', lancero: 'lancero' };

  // salida ninja: se agacha, gira cada vez más rápido mientras sube y se deshace entre humo y pétalos
  function esfumar(e, x) {
    const c = core.cx, p = Math.min(1, e.at / (e.dur || 1.15)), y = e.y + 6;
    const agacha = p < .25 ? Math.sin(p / .25 * Math.PI) : 0, v = Math.max(0, (p - .25) / .75);
    if (v < .7) {
      const k = v / .7, giro = Math.cos(k * k * Math.PI * 5);
      c.save(); c.translate(x, y - 70 * k * k);
      c.scale((Math.abs(giro) < .12 ? .12 : giro) * (1 + .18 * agacha) * (1 - .5 * k), (1 - .2 * agacha) * (1 + .2 * k));
      cuadro('akari', AK.saludo[0][0], 0, 0, e.dir, 1 - k * k); c.restore();
    }
    if (v > 0) {
      c.save();
      for (let i = 0; i < 9; i++) {   // nube de humo morado que crece y se disipa
        const a = i * 2.4, d = 14 + 58 * v * (.6 + (i % 3) * .2);
        c.globalAlpha = .75 * Math.sin(Math.min(1, v * 1.4) * Math.PI / 2) * (1 - v);
        c.fillStyle = i % 2 ? '#8a5bc0' : '#c9a6ee';
        c.beginPath(); c.arc(x + Math.cos(a) * d, y - 58 + Math.sin(a) * d * .7 - 26 * v, 10 + 22 * v + (i % 3) * 4, 0, 6.283); c.fill();
      }
      c.globalAlpha = 1 - v; c.fillStyle = '#ff8fd0';
      for (let i = 0; i < 12; i++) { const a = i * .524 + v * 3, d = 20 + 120 * v; c.save(); c.translate(x + Math.cos(a) * d, y - 70 + Math.sin(a) * d * .6 + 40 * v * v); c.rotate(a * 2); c.fillRect(-5, -2.5, 10, 5); c.restore(); }
      c.restore();
    }
  }

  function dibujar(e) {
    const s = S(), x = e.x - s.cam;
    if (e.kind === 'akari') {
      if (!e.vivo) return true;
      const a = AK[e.a], n = a[0].length, i = Math.floor(e.at * a[1]), id = a[0][a[2] ? i % n : Math.min(i, n - 1)];
      if (e.a === 'irse') esfumar(e, x); else cuadro('akari', id, x, e.y - (e.z || 0) + 6, e.dir, 1);
      if (e.reto) pintarReto(e, x);
      if (e.dice) { const c = core.cx; c.save(); c.font = '20px Lilita One,Inter,sans-serif'; c.textAlign = 'center'; c.lineWidth = 5; c.strokeStyle = '#2a0b45'; c.fillStyle = '#f3dcff'; c.strokeText(e.dice, x, e.y - (e.z || 0) - 165); c.fillText(e.dice, x, e.y - (e.z || 0) - 165); c.restore(); }
      return true;
    }
    if (e.kind === 'oni') return oni(e, s, x);
    const k = PIEL[e.kind]; if (!k) return false; const A = ANIM[k];
    if (!img[k].width) return false;
    if (!e.vivo) {   // derrota animada antes de desaparecer
      if (e.finS !== s) { e.finS = s; e.fin = s.t; }
      const t = s.t - e.fin; if (t < 1.3 && x > -200 && x < W + 200) cuadro(k, A.muere[Math.min(A.muere.length - 1, Math.floor(t * 5))], x, e.y + 6, e.dir || 1, (1.3 - t) * 3);
      return true;
    }
    if (x < -200 || x > W + 200) return true;
    let lista = A.andar, i;
    if (e.fase && A[e.fase]) {
      if (e.faseAnt !== e.fase) { e.faseAnt = e.fase; e.faseT = s.t; }
      lista = A[e.fase]; i = Math.floor((s.t - e.faseT) * (e.fase === 'carga' ? 18 : 12));
      i = e.fase === 'carga' ? i % lista.length : Math.min(i, lista.length - 1);
    } else if (A.alerta && Math.abs(e.x - s.h.x) < 170) { lista = A.alerta; i = Math.floor(s.t * 6) % lista.length; }
    else { e.faseAnt = null; i = Math.floor(e.x / 16); i = ((e.dir < 0 ? -i : i) % lista.length + lista.length) % lista.length; }   // paso según distancia: sin patinar
    const dir = A.alerta && lista === A.alerta ? (s.h.x > e.x ? 1 : -1) : e.dir || 1;
    if (e.fase === 'aviso' && k === 'brote') { const c = core.cx; c.save(); c.fillStyle = '#ff5a5a'; c.font = '34px Lilita One,Inter,sans-serif'; c.textAlign = 'center'; c.fillText('!', x, e.y - 140); c.restore(); }
    return cuadro(k, lista[i], x, e.y + 6 - (k === 'brote' ? e.z || 0 : 0), dir, e.inv > 0 ? .5 : 1);
  }

  /** Ninja Brote: avisa, salta con tajo y descansa. true = hoy no patrulla. */
  function brote(e, dt) {
    const h = S().h, dx = h.x - e.x; dt = Math.min(dt, .05); e.espera = Math.max(0, (e.espera || 0) - dt);
    if (!e.fase) {
      if (e.espera || Math.abs(dx) > 190 || Math.abs(dx) < 60 || Math.abs(h.y - e.y) > 50) return false;
      e.fase = 'aviso'; e.f = .7; e.dir = dx > 0 ? 1 : -1;
    }
    e.f -= dt; let alto = 0;
    if (e.fase === 'aviso') { if (e.f <= 0) { e.fase = 'salto'; e.f = .45; } }
    else if (e.fase === 'salto') {
      e.x = Math.max(e.min, Math.min(e.max, e.x + e.dir * 260 * dt));
      alto = Math.sin(Math.PI * (1 - Math.max(0, e.f) / .45)) * 55;
      if (e.f <= 0) { e.fase = 'cd'; e.f = .7; }
    } else if (e.f <= 0) { e.fase = null; e.espera = 2.5; }
    e.z = alto; e.caja = core.rect(e.x - 30, e.y - 97 - alto, 60, 97);
    return true;
  }

  // ---------- jefe: Oni Kurogane ----------
  // [cuadros, fps, repetir]
  /** @type {any} */
  const ONI = {
    intro: [R(1, 0, 9), 4], andar: [R(2, 0, 9).concat(R(3, 0, 9)), 0, 1], aviso: [R(4, 0, 3), 6], carga: [R(4, 4, 7), 14, 1],
    mazo: [R(5, 0, 9), 6], cansado: [L('4:8 6:0 6:1 6:2 6:3 6:4 6:6 6:7 6:8 6:9'), 7], furia: [R(7, 0, 9), 6], cae: [L('6:4 6:2 6:3 6:6 6:5'), 3]
  };
  function oni(e, s, x) {
    if (!img.oni.width) return false;
    if (!e.vivo) {
      if (e.finS !== s) { e.finS = s; e.fin = s.t; }
      const t = s.t - e.fin, a = ONI.cae; if (t < 3.2) cuadro('oni', a[0][Math.min(a[0].length - 1, Math.floor(t * a[1]))], x, e.y + 8, e.dir || -1, 3.2 - t);
      return true;
    }
    const nombre = ONI[e.estado] ? e.estado : 'andar';
    if (e.estAnt !== nombre || e.estS !== s) { e.estAnt = nombre; e.estS = s; e.estT = s.t; }
    const a = ONI[nombre], n = a[0].length;
    let i = nombre === 'andar' ? Math.floor(Math.abs(e.x) / 11) : Math.floor((s.t - e.estT) * a[1]);
    i = a[2] ? i % n : Math.min(i, n - 1);
    const herido = e.inv > 0, c = core.cx;
    if (e.estado === 'aviso' || (e.estado === 'mazo' && !e.golpeo)) {   // aviso claro para los niños
      c.save(); c.fillStyle = '#ff5a5a'; c.font = '46px Lilita One,Inter,sans-serif'; c.textAlign = 'center'; c.fillText(e.estado === 'mazo' ? '¡Salta!' : '!', x, e.y - 265);
      if (e.estado === 'mazo') { c.globalAlpha = .3; c.beginPath(); c.ellipse(x, G, 250, 14, 0, 0, 6.283); c.fill(); }
      c.restore();
    }
    if (e.reto) pintarReto(e, x);
    cuadro('oni', herido ? (e.inv > .3 ? '6:4' : '6:3') : a[0][i], x, e.y + 8, e.dir || -1, 1);
    return true;
  }

  // ---------- Akari ----------
  const CITAS = [1100, 8200, 17000];   // tres encuentros, no cinco
  const DESCANSO = 90;                  // segundos como mínimo entre que escapa y vuelve
  let estaba = false, descanso = 0;
  const poner = (e, a, dur, dice) => { e.a = a; e.at = 0; e.dur = dur || AK[a][0].length / AK[a][1]; e.dice = dice || ''; };
  const eco = (x, y) => { if (root.N1toq) root.N1toq.toque(x, y); };   // sacude adornos y revienta farolillos
  let mundo = null, cita = 0;

  // En el Nivel 1 solo quedan los villanos animados (y el jefe Oni, que ya tiene animación).
  const FIJOS = ['arquero', 'rana', 'kappa', 'zorro', 'serpiente', 'escarabajo', 'arana'];
  const AIRE = ['tengu', 'murcielago', 'fantasma', 'fuego', 'aranaTecho'];
  function soloAnimados(s) {
    const nuevos = ['ninja', 'ninjaAtk', 'lancero']; let n = 0;
    s.enemigos = s.enemigos.filter(e => !AIRE.includes(e.kind) || e.emb);
    s.enemigos.forEach(e => {
      if (!FIJOS.includes(e.kind) && !AIRE.includes(e.kind)) return;
      e.kind = nuevos[n++ % 3];
      Object.assign(e, { y: G, z: 0, t: 0, fase: null, hp: 1, vx: e.vx || 60 });
      if (e.min == null || e.max == null) { e.min = e.x - 120; e.max = e.x + 120; }
    });
    s.enemigos.limpio = true;
  }

  function vigilar() {
    const s = S(); if (!s || !s.N || s.nivel2) return;
    if (!s.enemigos.limpio) soloAnimados(s);
    const o = s.enemigos.find(q => q.kind === 'oni' && q.vivo);   // el jefe pregunta cuando se cansa
    if (o) {
      if (o.estado !== 'cansado') { o.preg = false; o.reto = null; }
      else if (!o.preg) { o.preg = true; o.sube = 65; o.turno = o.turno || 2; const t = o.turno; o.turno = 2; nuevoReto(o); o.turno = t; o.t = 6; o.reto.t = o.reto.max = 6; }
    }
    const viva = s.enemigos.some(q => q.kind === 'akari' && q.vivo);
    if (mundo !== s) { mundo = s; cita = 0; estaba = viva; descanso = 0; while (s.h.x > CITAS[cita] + 600) cita++; }
    if (estaba && !viva) descanso = s.t + DESCANSO;
    estaba = viva;
    if (s.t < descanso) { while (cita < CITAS.length && s.h.x >= CITAS[cita]) cita++; return; }   // la cita que caiga en el descanso se pierde
    if (cita >= CITAS.length || s.h.x < CITAS[cita] || core.jefeActivo || core.emboscadaActiva || s.enemigos.some(q => q.kind === 'akari' && q.vivo)) return;
    const e = { kind: 'akari', vivo: true, x: s.h.x + 420, y: G, z: 0, vz: 0, dir: -1, golpes: 0, turno: cita, inv: 0, quieto: 0, caja: core.rect(0, -999, 1, 1) };
    cita++; poner(e, 'llegar'); s.enemigos.push(e); if (root.N1sfx) root.N1sfx.nota(2);
  }

  // Reto de tablas: tres burbujas sobre Akari. Es opcional y no pausa el juego.
  const falladas = [];   // tablas que se fallaron: vuelven a salir hasta acertarlas
  function nuevoReto(e) {
    const tope = e.turno < 2 ? 5 : 9, al = n => 2 + Math.floor(Math.random() * n);
    const [a, b] = falladas.length ? falladas[0] : [al(tope - 1), al(8)], r = a * b, ops = [r, r + a, r - b].sort(() => Math.random() - .5);
    e.reto = { a, b, q: a + ' × ' + b, r, ops, t: 12 };
  }
  const burbuja = (e, i) => ({ x: e.x + (i - 1) * 95, y: e.y - 225 - (e.sube || 0) });
  const retado = () => S().enemigos.find(q => q.vivo && q.reto);
  function responder(e, v) {
    const s = S(), q = e.reto; e.reto = null;
    const i = falladas.findIndex(f => f[0] === q.a && f[1] === q.b); if (i >= 0) falladas.splice(i, 1);
    if (v !== q.r) falladas.push([q.a, q.b]);
    if (e.kind === 'oni') {   // el último golpe siempre lo da el héroe
      if (v === q.r) {
        if (e.hp > 1) { e.hp--; e.inv = .7; }
        s.aviso = { t: 2, s: '¡Correcto! El Oni pierde fuerza' }; core.chispas(e.x, e.y - 130, 40, '#ffe27a'); if (root.N1sfx) root.N1sfx.nota(3);
      } else { s.aviso = { t: 2.5, s: '¡Casi! ' + q.q + ' = ' + q.r }; e.t = Math.min(e.t, .4); }
      return;
    }
    if (v === q.r) {
      s.pergaminos += 3; core.chispas(e.x, e.y - 80, 30, '#ffe27a'); core.texto(e.x, e.y - 190, '¡Correcto! +3', '#7dff9a');
      if (root.N1sfx) root.N1sfx.nota(3); poner(e, 'mareo', 2.5, '¡Sí que sabes!');
    } else poner(e, 'burla', 2.4, '¡Casi! ' + q.q + ' = ' + q.r);
  }
  function pintarReto(e, x) {
    const c = core.cx, q = e.reto; c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 4;
    c.font = '30px Lilita One,Inter,sans-serif'; c.strokeStyle = '#2a0b45'; c.fillStyle = '#fff'; c.strokeText(q.q + ' = ?', x, e.y - 285 - (e.sube || 0)); c.fillText(q.q + ' = ?', x, e.y - 285 - (e.sube || 0));
    q.ops.forEach((n, i) => { const b = burbuja(e, i), bx = b.x - S().cam; c.beginPath(); c.arc(bx, b.y, 36, 0, 6.283); c.fillStyle = '#5b2a86'; c.fill(); c.strokeStyle = '#ffe27a'; c.stroke(); c.fillStyle = '#fff'; c.fillText(n, bx, b.y + 2); });
    c.fillStyle = 'rgba(20,6,40,.6)'; c.fillRect(x - 100, e.y - 178 - (e.sube || 0), 200, 8); c.fillStyle = q.t > 4 ? '#7dff9a' : '#ffb03a'; c.fillRect(x - 100, e.y - 178 - (e.sube || 0), 200 * Math.max(0, q.t) / (q.max || 12), 8);
    c.restore();
  }
  root.addEventListener('keydown', ev => {   // computador: 1, 2 y 3 eligen la burbuja
    const i = ['1', '2', '3'].indexOf(ev.key), s = i >= 0 && S(); if (!s || s.pausa) return;
    const e = retado(); if (e) responder(e, e.reto.ops[i]);
  });

  function akari(e, dt, hb, golpeado) {
    const s = S(), h = s.h, dx = h.x - e.x, d = Math.abs(dx), lado = dx > 0 ? 1 : -1;
    dt = Math.min(dt, .05); e.at += dt; e.inv = Math.max(0, e.inv - dt); const fin = e.at >= e.dur;
    e.quieto = Math.abs(h.vx) < 20 ? e.quieto + dt : 0;
    if (e.z > 0 || e.vz > 0) { e.z = Math.max(0, e.z + e.vz * dt); e.vz = e.z ? e.vz - 1500 * dt : 0; }
    if (d > 1300) { e.vivo = false; return; }
    if (core.jefeActivo) { e.vivo = false; return; }   // la pelea final es solo del Oni
    e.caja = core.rect(e.x - 30, e.y - e.z - 120, 60, 120);
    const libre = !['llegar', 'irse', 'dano', 'mareo', 'caida'].includes(e.a);

    if (libre && e.inv <= 0 && golpeado(e, hb, { caja: e.caja, pisable: true })) {
      if (h.vy > 160) { h.vy = -650; h.cortado = true; }
      e.golpes++; e.inv = 1; core.chispas(e.x, e.y - 60, 16, '#c77dff'); s.shake = .12;
      e.reto = null; poner(e, e.golpes >= 3 ? 'caida' : 'dano', 0, e.golpes >= 3 ? '¡Imposible!' : '¡Ay!'); return;
    }
    if (e.reto) {
      e.reto.t -= dt; e.dir = lado;
      if (e.reto.t > 0 && d < 620) return;
      e.reto = null; poner(e, 'acecho', .5);
    }
    if (['tajo', 'giro'].includes(e.a)) {
      e.x += e.dir * 430 * dt; eco(e.x, G - 60);
      if (e.turno && h.inv <= 0 && core.cruza(hb, e.caja)) core.danio('ninjaAtk', e.dir);
    } else if (e.a === 'correr') e.x += e.dir * 330 * dt;
    else if (e.a === 'caminar') e.x += e.dir * 110 * dt;
    else if (e.a === 'derrape') e.x += e.dir * 140 * dt * Math.max(0, 1 - e.at / e.dur);
    else if (e.a === 'salto') e.x += e.dir * 300 * dt;
    if (!['tajo', 'giro', 'correr', 'derrape', 'salto', 'irse', 'caida'].includes(e.a)) e.dir = lado;

    if (e.a === 'dormir' || e.a === 'burla') { if (e.quieto < .2 && e.a === 'dormir') poner(e, 'sorpresa', .5, '¿!?'); else if (e.at >= e.dur) poner(e, 'acecho', .5); return; }
    if (!fin) return;
    switch (e.a) {
      case 'llegar': poner(e, 'saludo', 1.6, ['¿Sabes tus tablas?', 'Otra vez tú...', '¡Atrápame!', 'No pasarás', '¡Último duelo!'][e.turno % 5]); break;
      case 'saludo': nuevoReto(e); poner(e, 'acecho', 12); break;
      case 'preparar': poner(e, 'kunai'); if (e.turno && d > 120) s.flechas.push({ x: e.x + lado * 50, y: e.y - 70, vx: lado * 390, t: 2.4 }); break;
      case 'caida': poner(e, 'irse', 1.15, '¡Volveré!'); break;
      case 'irse': e.vivo = false; core.texto(e.x, e.y - 110, 'Akari escapó', '#d9a8ff'); break;
      case 'dano': poner(e, 'mareo', 1.2); break;
      case 'mareo': poner(e, 'enojo', .9, '¡Ya verás!'); break;
      case 'tajo': case 'giro': poner(e, 'derrape'); break;
      case 'correr': poner(e, 'derrape'); break;
      default: {
        if (e.quieto > 5) { poner(e, 'dormir', 3, 'Zzz...'); break; }
        if (d > 520) { poner(e, Math.random() < .5 ? 'correr' : 'caminar', .7); break; }
        e.paso = (e.paso || e.turno) + 1;
        const plan = d < 190 ? ['salto', 'bloqueo', 'tajo', 'burla', 'giro'] : ['preparar', 'acecho', 'magia', 'correr', 'zorro', 'preparar', 'muro', 'tajo'];
        const a = plan[e.paso % plan.length];
        if (a === 'salto') { e.vz = 620; e.z = 1; e.dir = -lado; }
        if (a === 'zorro' || a === 'magia') for (let i = -1; i < 2; i++) eco(e.x + i * 140, G - 90);
        poner(e, a, a === 'burla' ? 1.2 : a === 'acecho' || a === 'muro' ? .8 : a === 'bloqueo' ? .5 : 0, a === 'burla' ? 'Je, je' : '');
      }
    }
  }
  /** El jugador toca a Akari con el dedo. */
  function toque(x, y) {
    const s = S(); if (!s) return;
    const r = retado();
    if (r) { const i = r.reto.ops.findIndex((n, j) => { const b = burbuja(r, j); return Math.hypot(b.x - x, b.y - y) < 46; }); if (i >= 0) { responder(r, r.reto.ops[i]); return; } }
    const e = s.enemigos.find(q => q.kind === 'akari' && q.vivo);
    if (e && Math.abs(e.x - x) < 60 && y > e.y - e.z - 150 && y < e.y && ['saludo', 'acecho', 'caminar', 'muro'].includes(e.a)) poner(e, 'sorpresa', .8, '¡Eh, no me toques!');
  }
  root.N1villanos = { brote, dibujar, akari, toque, vigilar };
})(window);
