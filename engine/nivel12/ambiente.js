/* Mundo 12 · AMBIENTES de los 8 subniveles, dibujados con canvas (cielo, horizonte, suelo, farolillos, partículas).
   Son un reemplazo vistoso hasta que lleguen las hojas de arte 4 y 5; el dibujo no toca la lógica del juego. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else /** @type {any} */ (root).Nivel12Ambiente = factory();
})(typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const AMB = [
    { nombre: 'Puerta del Pueblo', deco: 'torii', vig: 'rgba(60,20,40,.40)',   cielo: ['#3b3f86', '#f08a4b'], astro: 'sol',  hor: 'colinas',  sil: '#2a2350', luz: '#ffd98a', suelo: ['#6b5a3a', '#5d4d32'], patron: 'tierra',    part: 'petalos' },
    { nombre: 'Camino de Arroz', deco: 'arroz', vig: 'rgba(30,40,60,.35)',     cielo: ['#2c4a7a', '#f2b36b'], astro: 'sol',  hor: 'terrazas', sil: '#2b3a5a', luz: '#ffd98a', suelo: ['#52704b', '#46634a'], patron: 'agua',      part: 'petalos' },
    { nombre: 'Puente de Bambú', deco: 'bambu', vig: 'rgba(10,40,35,.40)',     cielo: ['#1f3b5a', '#8fc7a8'], astro: 'luna', hor: 'bambu',    sil: '#1f4a45', luz: '#d8ffd0', suelo: ['#a67c3d', '#926a30'], patron: 'tablas',    part: 'hojas' },
    { nombre: 'Aldea de Farolillos', deco: 'cuerda', vig: 'rgba(10,5,40,.55)', cielo: ['#12153a', '#3a2b6e'], astro: 'luna', hor: 'tejados',  sil: '#14122c', luz: '#ffb347', suelo: ['#5b6178', '#4d526a'], patron: 'adoquin',   part: 'petalos' },
    { nombre: 'Bosque de Niebla', deco: 'pino', vig: 'rgba(5,25,25,.55)',    cielo: ['#16223a', '#4f6e6e'], astro: 'luna', hor: 'pinos',    sil: '#16302f', luz: '#cfe8d0', suelo: ['#2f4a3a', '#284132'], patron: 'musgo',     part: 'luciernagas' },
    { nombre: 'Cascada Sagrada', deco: 'roca', vig: 'rgba(10,40,80,.35)',     cielo: ['#1d3f6e', '#8fd0ff'], astro: 'sol',  hor: 'cascada',  sil: '#2a4a68', luz: '#ffffff', suelo: ['#4f6a7a', '#435c6b'], patron: 'roca',      part: 'gotas' },
    { nombre: 'Templo en Ruinas', deco: 'columna', vig: 'rgba(40,15,40,.50)',    cielo: ['#2a1f3d', '#a85a4a'], astro: 'luna', hor: 'ruinas',   sil: '#25172e', luz: '#ffd98a', suelo: ['#6a6071', '#5b5263'], patron: 'losas',     part: 'polvo' },
    { nombre: 'Castillo Oni', deco: 'estandarte', vig: 'rgba(60,0,10,.60)',        cielo: ['#220f2a', '#b3303a'], astro: 'luna', hor: 'castillo', sil: '#1a0a18', luz: '#ff5a3a', suelo: ['#2b2430', '#211b26'], patron: 'obsidiana', part: 'brasas' }
  ];
  const hz = (a, b) => (((a * 73856093) ^ (b * 19349663)) >>> 0) / 4294967296;

  function cielo(cx, W, H, a, t, sinAstro) {
    const g = cx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, a.cielo[0]); g.addColorStop(1, a.cielo[1]); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    for (let i = 0; i < 28; i++) { cx.fillStyle = 'rgba(255,255,255,' + (0.25 + 0.5 * Math.abs(Math.sin(t * 1.2 + i))) * (a.astro === 'luna' ? 1 : 0.35) + ')'; cx.fillRect(hz(i, 7) * W, hz(i, 3) * H * 0.35, 2, 2); }
    if (sinAstro) return;
    const ax = W * 0.8, ay = H * 0.16, r = Math.min(W, H) * 0.07;
    cx.fillStyle = a.astro === 'sol' ? '#ffd27a' : '#fff2cf'; cx.beginPath(); cx.arc(ax, ay, r, 0, 7); cx.fill();
    if (a.astro === 'luna') { cx.fillStyle = 'rgba(0,0,0,.12)'; cx.beginPath(); cx.arc(ax - r * 0.3, ay + r * 0.1, r * 0.25, 0, 7); cx.fill(); }
  }

  const mezcla = (c1, c2, k) => { const p = (c) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); const A = p(c1), B = p(c2); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  /** Horizonte en dos capas: una lejana más clara y pequeña, y la cercana. */
  function horizonte(cx, a, X, W, yb, h, t, soloLejos) {
    capa(cx, Object.assign({}, a, { sil: mezcla(a.sil, a.cielo[1], 0.55) }), X + h * 0.4, W, yb, h * 0.72, t * 0.5);
    if (!soloLejos) capa(cx, a, X, W, yb, h, t);
    const g = cx.createLinearGradient(0, yb - h * 0.35, 0, yb); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, mezcla(a.cielo[1], '#ffffff', 0.15) + '55'); cx.fillStyle = g; cx.fillRect(X, yb - h * 0.35, W, h * 0.35);
  }
  function capa(cx, a, X, W, yb, h, t) {
    cx.fillStyle = a.sil; const casa = (x, w, hh) => { cx.fillRect(x, yb - hh, w, hh); cx.beginPath(); cx.moveTo(x - w * 0.15, yb - hh); cx.lineTo(x + w / 2, yb - hh - w * 0.4); cx.lineTo(x + w * 1.15, yb - hh); cx.fill(); };
    const luz = (x, y) => { cx.fillStyle = a.luz; cx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 3 + x); cx.fillRect(x, y, 3, 3); cx.globalAlpha = 1; cx.fillStyle = a.sil; };
    const n = Math.ceil(W / (h * 0.9));
    if (a.hor === 'colinas' || a.hor === 'terrazas') {
      cx.beginPath(); cx.moveTo(X, yb); for (let x = 0; x <= W; x += 8) cx.lineTo(X + x, yb - h * (0.35 + 0.25 * Math.sin(x * 0.012) + (a.hor === 'terrazas' ? 0.1 * Math.round(Math.sin(x * 0.02) * 3) / 3 : 0))); cx.lineTo(X + W, yb); cx.fill();
      for (let i = 0; i < n; i++) if (hz(i, 11) > 0.45) { casa(X + i * h * 0.9, h * 0.3, h * 0.22); luz(X + i * h * 0.9 + h * 0.1, yb - h * 0.14); }
    } else if (a.hor === 'bambu') {
      for (let i = 0; i < W / 9; i++) { const bh = h * (0.55 + 0.5 * hz(i, 5)); cx.fillRect(X + i * 9, yb - bh, 5, bh); cx.fillStyle = a.luz; cx.globalAlpha = 0.25; for (let k = 1; k < 4; k++) cx.fillRect(X + i * 9, yb - bh * k / 4, 5, 1); cx.globalAlpha = 1; cx.fillStyle = a.sil; }
    } else if (a.hor === 'tejados') {
      for (let i = 0; i < n * 1.4; i++) { const w = h * (0.45 + 0.4 * hz(i, 2)), x = X + i * h * 0.62, hh = h * (0.3 + 0.35 * hz(i, 9)); casa(x, w, hh); luz(x + w * 0.2, yb - hh * 0.6); luz(x + w * 0.6, yb - hh * 0.4); }
    } else if (a.hor === 'pinos') {
      for (let i = 0; i < W / 14; i++) { const x = X + i * 14, th = h * (0.6 + 0.5 * hz(i, 4)); for (let k = 0; k < 3; k++) { cx.beginPath(); cx.moveTo(x - 9 + k, yb - th * (0.25 * k)); cx.lineTo(x + 5, yb - th * (0.25 * k + 0.45)); cx.lineTo(x + 19 - k, yb - th * (0.25 * k)); cx.fill(); } }
      const g = cx.createLinearGradient(0, yb - h, 0, yb); g.addColorStop(0, 'rgba(200,225,220,0)'); g.addColorStop(1, 'rgba(200,225,220,.45)'); cx.fillStyle = g; cx.fillRect(X, yb - h, W, h);
    } else if (a.hor === 'cascada') {
      cx.beginPath(); cx.moveTo(X, yb); cx.lineTo(X + W * 0.25, yb - h * 0.7); cx.lineTo(X + W * 0.5, yb - h * 0.95); cx.lineTo(X + W * 0.75, yb - h * 0.6); cx.lineTo(X + W, yb); cx.fill();
      for (let i = 0; i < 6; i++) { cx.fillStyle = 'rgba(235,248,255,.8)'; cx.fillRect(X + W * 0.46 + i * 4, yb - h * 0.9 + ((t * 40 + i * 9) % 12), 2, h * 0.9 - 12); }
    } else if (a.hor === 'ruinas') {
      for (let i = 0; i < n; i++) { const hh = h * (0.35 + 0.6 * hz(i, 6)), x = X + i * h * 0.9; cx.fillRect(x, yb - hh, h * 0.16, hh); cx.fillRect(x - 3, yb - hh - 3, h * 0.16 + 6, 4); if (hz(i, 8) > 0.55) cx.fillRect(x, yb - h * 1.05, h * 0.9, 5); }
    } else {
      for (let i = 0; i < n; i++) { const x = X + i * h * 0.95, hh = h * (0.4 + 0.5 * hz(i, 1)); cx.fillRect(x, yb - hh, h * 0.7, hh); for (let k = 0; k < 3; k++) { cx.beginPath(); cx.moveTo(x - 4 + k * 3, yb - hh - k * h * 0.14); cx.lineTo(x + h * 0.35, yb - hh - k * h * 0.14 - h * 0.18); cx.lineTo(x + h * 0.7 + 4 - k * 3, yb - hh - k * h * 0.14); cx.fill(); } luz(x + h * 0.3, yb - hh * 0.55); }
    }
  }

  /** Decorado propio de cada ambiente, apoyado en el borde superior del tablero. */
  function decorado(cx, a, X, W, yb, h, t) {
    const d = a.deco, uno = (x) => {
      cx.save(); cx.translate(x, yb);
      if (d === 'torii') { cx.fillStyle = '#c0392b'; cx.fillRect(-h * 0.5, -h * 0.85, h * 0.1, h * 0.85); cx.fillRect(h * 0.4, -h * 0.85, h * 0.1, h * 0.85); cx.fillRect(-h * 0.62, -h * 0.9, h * 1.24, h * 0.1); cx.fillStyle = '#2a1a1a'; cx.fillRect(-h * 0.5, -h * 0.7, h, h * 0.07); cx.fillStyle = '#ffd98a'; cx.beginPath(); cx.arc(0, -h * 0.55, h * 0.07, 0, 7); cx.fill(); }
      else if (d === 'arroz') { for (let i = -3; i <= 3; i++) { cx.strokeStyle = i % 2 ? '#d9b84a' : '#8bc34a'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(i * 6, 0); cx.quadraticCurveTo(i * 6 + Math.sin(t * 2 + i) * 4, -h * 0.4, i * 9 + Math.sin(t * 2 + i) * 6, -h * 0.7); cx.stroke(); cx.fillStyle = '#e9c85a'; cx.beginPath(); cx.ellipse(i * 9 + Math.sin(t * 2 + i) * 6, -h * 0.72, 2, 6, 0.4, 0, 7); cx.fill(); } }
      else if (d === 'bambu') { for (let i = -2; i <= 2; i++) { const bh = h * (0.7 + 0.35 * hz(i + 9, 3)); cx.fillStyle = '#5bb07a'; cx.fillRect(i * 9, -bh, 6, bh); cx.fillStyle = '#2f7a52'; for (let k = 1; k < 4; k++) cx.fillRect(i * 9, -bh * k / 4, 6, 2); cx.fillStyle = '#7bd08f'; cx.beginPath(); cx.ellipse(i * 9 + 12, -bh + 4, 9, 3, -0.4, 0, 7); cx.fill(); } }
      else if (d === 'cuerda') { cx.strokeStyle = '#3a2a1a'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(-h * 0.7, -h * 0.9); cx.quadraticCurveTo(0, -h * 0.55, h * 0.7, -h * 0.9); cx.stroke(); ['#ff5a3d', '#ffc247', '#ff8fb0', '#3fb68b', '#ff5a3d'].forEach((c, i) => { const q = (i - 2) / 2.4, lx = q * h * 0.7, ly = -h * 0.9 + (1 - q * q) * h * 0.34; const g = cx.createRadialGradient(lx, ly + 6, 1, lx, ly + 6, 16); g.addColorStop(0, 'rgba(255,200,120,.5)'); g.addColorStop(1, 'rgba(255,200,120,0)'); cx.fillStyle = g; cx.fillRect(lx - 16, ly - 10, 32, 32); cx.fillStyle = c; cx.beginPath(); cx.ellipse(lx, ly + 6, 6, 8, 0, 0, 7); cx.fill(); }); }
      else if (d === 'pino') { cx.fillStyle = '#3a2a22'; cx.fillRect(-3, -h * 0.5, 6, h * 0.5); cx.fillStyle = '#1f4a3a'; for (let k = 0; k < 4; k++) { cx.beginPath(); cx.moveTo(-h * (0.38 - k * 0.07), -h * (0.2 + k * 0.17)); cx.lineTo(0, -h * (0.55 + k * 0.17)); cx.lineTo(h * (0.38 - k * 0.07), -h * (0.2 + k * 0.17)); cx.fill(); } }
      else if (d === 'roca') { cx.fillStyle = '#5b7280'; cx.beginPath(); cx.moveTo(-h * 0.5, 0); cx.lineTo(-h * 0.35, -h * 0.7); cx.lineTo(h * 0.1, -h * 0.85); cx.lineTo(h * 0.5, 0); cx.fill(); cx.fillStyle = 'rgba(235,248,255,.85)'; for (let i = 0; i < 3; i++) cx.fillRect(-h * 0.05 + i * 5, -h * 0.8 + ((t * 45 + i * 8) % 10), 3, h * 0.78 - 10); cx.fillStyle = 'rgba(210,240,255,.7)'; cx.beginPath(); cx.ellipse(0, -2, h * 0.35, 5, 0, 0, 7); cx.fill(); }
      else if (d === 'columna') { cx.fillStyle = '#8a8296'; cx.fillRect(-h * 0.14, -h * 0.75, h * 0.28, h * 0.75); cx.fillStyle = '#6f677d'; cx.fillRect(-h * 0.2, -h * 0.8, h * 0.4, h * 0.07); cx.beginPath(); cx.moveTo(-h * 0.14, -h * 0.75); cx.lineTo(-h * 0.02, -h * 0.95); cx.lineTo(h * 0.14, -h * 0.75); cx.fill(); cx.fillStyle = 'rgba(255,200,90,.5)'; cx.fillRect(-2, -h * 0.5, 4, 8); cx.strokeStyle = '#4a7a3a'; cx.beginPath(); cx.moveTo(-h * 0.14, 0); cx.quadraticCurveTo(-h * 0.25, -h * 0.3, -h * 0.1, -h * 0.5); cx.stroke(); }
      else { cx.fillStyle = '#4a3320'; cx.fillRect(-2, -h * 1.0, 4, h); cx.fillStyle = '#ffc247'; cx.fillRect(-4, -h * 1.02, 8, 5); cx.fillStyle = '#1a0a18'; cx.beginPath(); cx.moveTo(2, -h * 0.95); for (let i = 0; i <= 6; i++) cx.lineTo(2 + i * h * 0.07 + Math.sin(t * 3 + i) * 2, -h * (0.95 - i * 0.02) + (i % 2) * 4); cx.lineTo(2 + h * 0.42, -h * 0.45); cx.lineTo(2, -h * 0.5); cx.fill(); cx.fillStyle = '#e2452d'; cx.fillRect(4, -h * 0.82, h * 0.3, 3); cx.fillStyle = '#ffc247'; cx.beginPath(); cx.arc(2 + h * 0.2, -h * 0.68 + Math.sin(t * 3) * 1.5, h * 0.07, 0, 7); cx.fill(); }
      cx.restore();
    };
    uno(X + W * 0.06); uno(X + W * 0.5); uno(X + W * 0.94);
  }
  /** Viñeta de luz: oscurece los bordes con el color del ambiente. */
  function vig(cx, W, H, color) { const g = cx.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.35, W / 2, H * 0.55, Math.max(W, H) * 0.75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, color); cx.fillStyle = g; cx.fillRect(0, 0, W, H); }

  /** Textura de una casilla (f = carril, k = columna) según el patrón del ambiente. */
  function suelo(cx, a, x, y, c, f, k, t) {
    cx.fillStyle = (f + k) % 2 ? a.suelo[0] : a.suelo[1]; cx.fillRect(x, y, c, c);
    const r = (i) => hz(f * 31 + k, i), p = a.patron; cx.lineWidth = 1;
    if (p === 'tierra') { cx.fillStyle = 'rgba(0,0,0,.18)'; for (let i = 0; i < 4; i++) cx.fillRect(x + r(i) * c, y + r(i + 9) * c, 2, 2); cx.strokeStyle = '#6fa24a'; for (let i = 0; i < 2; i++) { const gx = x + r(i + 20) * c * 0.8 + c * 0.1, gy = y + r(i + 30) * c * 0.8 + c * 0.15; cx.beginPath(); cx.moveTo(gx, gy); cx.lineTo(gx - 2, gy - c * 0.1); cx.moveTo(gx, gy); cx.lineTo(gx + 2, gy - c * 0.12); cx.stroke(); } }
    else if (p === 'agua') { cx.strokeStyle = 'rgba(200,230,255,.35)'; cx.beginPath(); cx.arc(x + c * 0.5, y + c * 0.55, c * (0.12 + 0.1 * ((t * 0.5 + r(1)) % 1)), 0, 7); cx.stroke(); cx.strokeStyle = '#8bc34a'; for (let i = 0; i < 3; i++) { const gx = x + c * (0.2 + 0.3 * i), gy = y + c * 0.9; cx.beginPath(); cx.moveTo(gx, gy); cx.lineTo(gx + Math.sin(t * 2 + i + k) * 2, gy - c * 0.22); cx.stroke(); } }
    else if (p === 'tablas') { cx.strokeStyle = 'rgba(60,35,10,.45)'; cx.beginPath(); cx.moveTo(x, y + c * 0.5); cx.lineTo(x + c, y + c * 0.5); cx.moveTo(x + c * 0.33, y); cx.lineTo(x + c * 0.33, y + c); cx.moveTo(x + c * 0.66, y); cx.lineTo(x + c * 0.66, y + c); cx.stroke(); cx.fillStyle = 'rgba(60,35,10,.4)'; cx.beginPath(); cx.arc(x + c * (0.15 + 0.7 * r(2)), y + c * (0.2 + 0.6 * r(3)), 2, 0, 7); cx.fill(); }
    else if (p === 'adoquin') { cx.strokeStyle = 'rgba(0,0,0,.3)'; for (let i = 1; i < 3; i++) { cx.beginPath(); cx.moveTo(x, y + c * i / 3); cx.lineTo(x + c, y + c * i / 3); cx.stroke(); } for (let i = 0; i < 3; i++) { const o = (i % 2) * c * 0.25; cx.beginPath(); cx.moveTo(x + c * 0.5 + o, y + c * i / 3); cx.lineTo(x + c * 0.5 + o, y + c * (i + 1) / 3); cx.stroke(); } if (r(5) > 0.6) { cx.fillStyle = '#ffb7d0'; cx.beginPath(); cx.arc(x + r(6) * c, y + r(7) * c, 2, 0, 7); cx.fill(); } }
    else if (p === 'musgo') { cx.fillStyle = 'rgba(120,190,110,.09)'; for (let i = 0; i < 3; i++) { cx.beginPath(); cx.arc(x + r(i) * c, y + r(i + 4) * c, c * 0.14, 0, 7); cx.fill(); } cx.strokeStyle = 'rgba(40,25,15,.5)'; cx.beginPath(); cx.moveTo(x + c * 0.1, y + c * 0.8); cx.quadraticCurveTo(x + c * 0.5, y + c * 0.5, x + c * 0.9, y + c * 0.7); cx.stroke(); }
    else if (p === 'roca') { cx.strokeStyle = 'rgba(0,0,0,.25)'; cx.beginPath(); cx.moveTo(x + r(1) * c, y); cx.lineTo(x + r(2) * c, y + c * 0.5); cx.lineTo(x + r(3) * c, y + c); cx.stroke(); cx.strokeStyle = 'rgba(180,230,255,.3)'; cx.beginPath(); cx.moveTo(x + c * 0.1, y + c * 0.3 + Math.sin(t * 2 + k) * 2); cx.lineTo(x + c * 0.9, y + c * 0.32); cx.stroke(); }
    else if (p === 'losas') { cx.strokeStyle = 'rgba(0,0,0,.3)'; cx.strokeRect(x + 1, y + 1, c - 2, c - 2); if (r(4) > 0.5) { cx.beginPath(); cx.moveTo(x + c * 0.2, y + c * 0.2); cx.lineTo(x + c * 0.5, y + c * 0.55); cx.lineTo(x + c * 0.4, y + c * 0.9); cx.stroke(); } cx.fillStyle = 'rgba(255,200,90,' + (0.15 + 0.1 * Math.sin(t * 2 + f + k)) + ')'; cx.fillRect(x + c * 0.45, y + c * 0.45, 4, 4); }
    else { cx.strokeStyle = 'rgba(255,70,40,' + (0.45 + 0.3 * Math.sin(t * 3 + f * 2 + k)) + ')'; cx.beginPath(); cx.moveTo(x + r(1) * c, y); cx.lineTo(x + r(2) * c, y + c * 0.5); cx.lineTo(x + r(3) * c, y + c); cx.stroke(); }
  }

  /** Farolillo guardián de un carril (procedural). */
  function farolillo(cx, x, y, s, on, t) {
    const fl = on ? 0.85 + 0.15 * Math.sin(t * 7 + y) : 0;
    if (on) { const g = cx.createRadialGradient(x, y, 2, x, y, s * 1.1); g.addColorStop(0, 'rgba(255,190,90,' + 0.5 * fl + ')'); g.addColorStop(1, 'rgba(255,190,90,0)'); cx.fillStyle = g; cx.fillRect(x - s * 1.1, y - s * 1.1, s * 2.2, s * 2.2); }
    cx.fillStyle = '#6a3b1d'; cx.fillRect(x - 2, y + s * 0.35, 4, s * 0.55);
    const g = cx.createLinearGradient(x - s * 0.4, 0, x + s * 0.4, 0); if (on) { g.addColorStop(0, '#b3281a'); g.addColorStop(0.5, '#ff6a3d'); g.addColorStop(1, '#b3281a'); } else { g.addColorStop(0, '#4a5068'); g.addColorStop(0.5, '#6a7088'); g.addColorStop(1, '#4a5068'); }
    cx.fillStyle = g; cx.beginPath(); cx.ellipse(x, y, s * 0.36, s * 0.42, 0, 0, 7); cx.fill(); cx.strokeStyle = 'rgba(20,10,10,.7)'; cx.stroke();
    cx.fillStyle = on ? '#ffc247' : '#8a8fa6'; cx.fillRect(x - s * 0.2, y - s * 0.48, s * 0.4, 4); cx.fillRect(x - s * 0.2, y + s * 0.4, s * 0.4, 4);
    if (!on) { cx.strokeStyle = 'rgba(200,205,225,.5)'; cx.beginPath(); cx.moveTo(x, y - s * 0.5); cx.quadraticCurveTo(x + 5 * Math.sin(t * 2), y - s * 0.8, x, y - s * 1.05); cx.stroke(); }
  }

  /** Partículas del ambiente (pétalos, luciérnagas, hojas, gotas, polvo, brasas). */
  function crearPart(n) { const a = []; for (let i = 0; i < n; i++) a.push({ x: hz(i, 1), y: hz(i, 2), v: 0.03 + 0.05 * hz(i, 3), f: hz(i, 4) * 6 }); return a; }
  function dibujarPart(cx, ps, tipo, W, H, t) {
    ps.forEach(p => {
      const sube = tipo === 'brasas' || tipo === 'luciernagas', y = ((p.y + (sube ? -1 : 1) * t * p.v) % 1 + 1) % 1, x = (p.x + Math.sin(t * 0.8 + p.f) * 0.03 + (sube ? 0 : t * 0.01)) % 1;
      const px = x * W, py = y * H;
      cx.fillStyle = tipo === 'petalos' ? 'rgba(255,183,208,.85)' : tipo === 'hojas' ? 'rgba(150,210,110,.8)' : tipo === 'gotas' ? 'rgba(200,235,255,.7)' : tipo === 'polvo' ? 'rgba(220,190,160,.4)' : tipo === 'brasas' ? 'rgba(255,120,50,' + (0.4 + 0.5 * Math.abs(Math.sin(t * 3 + p.f))) + ')' : 'rgba(230,255,160,' + (0.3 + 0.6 * Math.abs(Math.sin(t * 2 + p.f))) + ')';
      cx.beginPath(); if (tipo === 'petalos' || tipo === 'hojas') cx.ellipse(px, py, 4, 2.2, p.f + t, 0, 7); else cx.arc(px, py, tipo === 'gotas' ? 1.5 : 2.2, 0, 7); cx.fill();
    });
  }
  return { AMB, cielo, horizonte, decorado, vig, suelo, farolillo, crearPart, dibujarPart };
});
