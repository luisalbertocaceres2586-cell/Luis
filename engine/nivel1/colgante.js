/* Estructuras con forma y peso (Nivel 1): el puente de cuerda.
 * Antes el héroe caminaba por una línea horizontal imaginaria sin importar el dibujo. Aquí se resuelven dos cosas:
 *  1) PERFIL: se lee la imagen (canal alfa) y se mide por dónde van de verdad las tablas del puente, columna a columna
 *     (se ignoran las cuerdas finas y los postes). Se ajusta una parábola a la zona central para tener una curva limpia.
 *     El resultado es cuánto "cuelga" el puente respecto a sus extremos, como fracción del alto del dibujo.
 *  2) PESO: el puente es un sistema de dos modos de vibración con resorte y amortiguación. Donde pisa el héroe se hunde,
 *     al aterrizar se sacude más fuerte, y al irse rebota hasta quedar quieto.
 * Lógica pura (sin DOM): la usa motor.js y se prueba en Node (tests/colgante.test.js). */
(function (root) {
  'use strict';
  const M = 64;                                   // muestras del perfil a lo ancho (u = 0..1)
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const impar = n => (n % 2 ? n : n + 1);

  /* alfa: arreglo w*h con el canal alfa (0..255). Devuelve { w, h, ref, fr } o null si no se reconoce un puente.
   * fr[i] = cuánto más abajo está la tabla (fracción del alto) en u = i/M respecto al nivel de los extremos, nunca negativo.
   * ref = fila (fracción del alto) donde queda el nivel de los extremos: ahí se alinea el piso a ambos lados. */
  function perfilDesdeAlfa(alfa, w, h, umbral) {
    umbral = umbral || 128;
    if (!alfa || w < 16 || h < 8 || alfa.length < w * h) return null;
    const rMin = .09 * h, rMax = .45 * h, top = new Float64Array(w), mala = new Uint8Array(w);
    for (let c = 0; c < w; c++) {
      // la tabla es la franja opaca MÁS GRUESA de la columna: la cuerda es muy fina y el poste es altísimo
      let mejor = 0, ini = 0, racha = 0, st = 0;
      for (let r = 0; r <= h; r++) {
        const on = r < h && alfa[r * w + c] > umbral;
        if (on) { if (racha === 0) st = r; racha++; } else { if (racha > mejor) { mejor = racha; ini = st; } racha = 0; }
      }
      top[c] = ini; mala[c] = (mejor < rMin || mejor > rMax) ? 1 : 0;
    }
    let buenas = 0; for (let c = 0; c < w; c++) if (!mala[c]) buenas++;
    if (buenas < w * .3) return null;
    // rellenar las columnas malas (huecos entre tablas, postes) uniendo las buenas vecinas
    const t = new Float64Array(w); let prev = -1;
    for (let c = 0; c < w; c++) {
      if (!mala[c]) { t[c] = top[c]; if (prev >= 0 && c - prev > 1) for (let k = prev + 1; k < c; k++) t[k] = top[prev] + (top[c] - top[prev]) * (k - prev) / (c - prev); else if (prev < 0) for (let k = 0; k < c; k++) t[k] = top[c]; prev = c; }
    }
    for (let k = prev + 1; k < w; k++) t[k] = top[prev];
    // mediana (quita picos de una tabla) y promedio móvil (suaviza)
    const mw = impar(Math.max(3, Math.floor(w * .09))), med = new Float64Array(w), aw = Math.max(3, Math.floor(w * .07)), liso = new Float64Array(w);
    for (let c = 0; c < w; c++) { const v = []; for (let k = -(mw >> 1); k <= (mw >> 1); k++) v.push(t[clamp(c + k, 0, w - 1)]); v.sort((a, b) => a - b); med[c] = v[v.length >> 1]; }
    for (let c = 0; c < w; c++) { let s = 0; for (let k = 0; k < aw; k++) s += med[clamp(c + k - (aw >> 1), 0, w - 1)]; liso[c] = s / aw; }
    // parábola y = a + b·x + c·x² (x en 0..1) sobre la zona central, por mínimos cuadrados
    const lo = Math.floor(w * .16), hi = Math.floor(w * .84); let n = 0;
    const S = [0, 0, 0, 0, 0], T = [0, 0, 0];
    for (let c = lo; c < hi; c++) {
      if (mala[c]) continue; const x = c / (w - 1), y = liso[c]; n++;
      let xp = 1; for (let k = 0; k < 5; k++) { S[k] += xp; if (k < 3) T[k] += xp * y; xp *= x; }
    }
    if (n < 12) return null;
    const A = [[S[0], S[1], S[2], T[0]], [S[1], S[2], S[3], T[1]], [S[2], S[3], S[4], T[2]]];
    for (let i = 0; i < 3; i++) {                  // eliminación gaussiana 3×3
      let p = i; for (let r = i + 1; r < 3; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
      if (Math.abs(A[p][i]) < 1e-12) return null; [A[i], A[p]] = [A[p], A[i]];
      for (let r = i + 1; r < 3; r++) { const f = A[r][i] / A[i][i]; for (let k = i; k < 4; k++) A[r][k] -= f * A[i][k]; }
    }
    const co = [0, 0, 0]; for (let i = 2; i >= 0; i--) { let s = A[i][3]; for (let k = i + 1; k < 3; k++) s -= A[i][k] * co[k]; co[i] = s / A[i][i]; }
    const y = x => co[0] + co[1] * x + co[2] * x * x;
    const ref = (y(.12) + y(.88)) / 2, fr = new Float32Array(M + 1);
    for (let i = 0; i <= M; i++) { const u = i / M; fr[i] = u < .12 || u > .88 ? 0 : Math.max(0, (y(u) - ref) / h); }
    if (Math.max.apply(null, Array.from(fr)) < .02) return null;   // casi plano: no es un puente colgante
    return { w, h, ref: ref / h, fr };
  }

  /* cuánto baja la tabla (en píxeles del mundo) en u (0..1) para un dibujo de alto hh */
  function caida(pf, u, hh) {
    const f = clamp(u, 0, 1) * M, i = Math.min(M - 1, Math.floor(f)), k = f - i;
    return (pf.fr[i] + (pf.fr[i + 1] - pf.fr[i]) * k) * hh;
  }

  // ===== peso y balanceo =====
  // Dos modos: 1 = el puente entero se hunde (curva sin(πu)); 2 = onda que acompaña al héroe (sin(2πu)). A = hundimiento estático en px.
  const MODOS = [{ w: 2 * Math.PI * 2.3, z: .2, A: 15, k: 1 }, { w: 2 * Math.PI * 4.6, z: .22, A: 5, k: 2 }];
  const nuevo = () => ({ a: [0, 0], v: [0, 0], carga: 0, u: .5, sobre: false });
  const forma = (k, u) => Math.sin(k * Math.PI * clamp(u, 0, 1));

  /* o = { sobre: ¿está el héroe encima?, u: posición 0..1, anda: ¿camina?, t: tiempo } */
  function paso(c, dt, o) {
    const n = Math.max(1, Math.ceil(dt / (1 / 120))), h = dt / n;
    for (let s = 0; s < n; s++) {
      c.carga += ((o.sobre ? 1 : 0) - c.carga) * Math.min(1, h * 10);           // el peso se reparte al pisar y se libera al irse
      if (o.sobre) c.u = clamp(o.u, 0, 1);
      const bob = o.sobre && o.anda ? .16 * Math.sin(2 * Math.PI * 3.1 * (o.t || 0)) : 0;   // el paso hace cabecear el puente
      for (let i = 0; i < 2; i++) {
        const m = MODOS[i], meta = c.carga * (1 + bob) * m.A * forma(m.k, c.u);
        c.v[i] += (m.w * m.w * (meta - c.a[i]) - 2 * m.z * m.w * c.v[i]) * h; c.a[i] = clamp(c.a[i] + c.v[i] * h, -40, 40);
      }
    }
    if (!o.sobre && c.carga < .001 && Math.abs(c.a[0]) < .02 && Math.abs(c.a[1]) < .02 && Math.abs(c.v[0]) < .05 && Math.abs(c.v[1]) < .05) { c.a[0] = c.a[1] = c.v[0] = c.v[1] = 0; c.carga = 0; }
  }
  /* aterrizaje: la velocidad de caída se vuelve un golpe que sacude al puente */
  function golpe(c, vy, u) { const v = clamp(vy, 0, 1200); c.v[0] += v * .2 * forma(1, u); c.v[1] += v * .08 * forma(2, u); c.u = clamp(u, 0, 1); c.carga = Math.max(c.carga, v / 1200 * .9); }   // un golpe fuerte carga el peso de golpe; pisar suave lo reparte poco a poco
  /* despegue: al empujar para saltar, el héroe hunde un instante el puente */
  function despegue(c, u) { c.v[0] += 70 * forma(1, u == null ? c.u : u); }
  /* desplazamiento vertical actual (px, positivo = hacia abajo) en u */
  const desplaza = (c, u) => c.a[0] * forma(1, u) + c.a[1] * forma(2, u);
  const activo = c => c.a[0] !== 0 || c.a[1] !== 0 || c.v[0] !== 0 || c.v[1] !== 0 || c.carga !== 0;

  const API = { perfilDesdeAlfa, caida, nuevo, paso, golpe, despegue, desplaza, activo, MODOS, M };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.N1col = API;
})(typeof window !== 'undefined' ? window : globalThis);
