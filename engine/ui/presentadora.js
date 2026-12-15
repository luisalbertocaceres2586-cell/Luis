/* engine/ui/presentadora.js — Sakura presentadora animada.
 *
 * Qué hace: muestra a Sakura (de frente) diciendo un guion con globo de texto. Combina poses del banco
 * assets/characters/sakura_expresiones, cambios de cámara (plano entero ↔ primer plano de la cara),
 * gestos (cada frase puede tener su pose) y sincronía de labios (la boca se abre según las vocales del texto).
 *
 * Uso:
 *   SakuraPresentadora.decir([ '¡Hola!', { texto: 'Mira esto', pose: 'senala' }, { texto: 'Gracias', pose: 'pulgar' } ],
 *                            { nombre: 'Ana', onfin: (saltado) => {} });
 *   SakuraPresentadora.abierta();   // true mientras habla (el selector de mundos usa esto para ignorar teclas)
 *   SakuraPresentadora.cerrar();
 *   SakuraPresentadora.guiones.mundos(nombre)   // presentación del selector de mundos
 *
 * Poses (clave → archivo): ver POSES. 'habla' = primer plano con la boca animada; el resto son planos enteros con gesto.
 * Para añadir una pose: agrégala a POSES con su ruta COMPLETA (así el modo sin internet la guarda) y sus datos de poses.json.
 * Respeta «reducir movimiento»: sin escritura gradual, sin zoom animado ni boca animada.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(root);
  else /** @type {any} */ (root).SakuraPresentadora = factory(root);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  'use strict';
  const D = 'assets/characters/sakura_expresiones/';
  // f = ruta WebP (el PNG hermano es el respaldo) · w/h = tamaño del dibujo · cara = banda ninja (fracciones) · boca = solo 'habla'
  const POSES = {
    habla: {f: D+'base/sakura_base_01_neutral.webp', w: 240, h: 464, cara: {cx: 0.598, cy: 0.244, w: 0.238}, boca: {dx: -0.04, dy: 1.16, w: 0.42}},
    saluda: {f: D+'base/sakura_base_02_saluda.webp', w: 240, h: 466, cara: {cx: 0.612, cy: 0.251, w: 0.242}},
    senala: {f: D+'base/sakura_base_03_senala.webp', w: 233, h: 465, cara: {cx: 0.584, cy: 0.258, w: 0.249}},
    explica: {f: D+'base/sakura_base_04_explica.webp', w: 269, h: 465, cara: {cx: 0.537, cy: 0.249, w: 0.212}},
    piensa: {f: D+'base/sakura_base_05_piensa.webp', w: 237, h: 465, cara: {cx: 0.605, cy: 0.248, w: 0.241}},
    sorprendida: {f: D+'base/sakura_base_06_sorprendida.webp', w: 244, h: 474, cara: {cx: 0.596, cy: 0.241, w: 0.234}},
    alegre: {f: D+'base/sakura_base_08_alegre.webp', w: 248, h: 473, cara: {cx: 0.601, cy: 0.246, w: 0.234}},
    pulgar: {f: D+'base/sakura_base_10_pulgar_guino.webp', w: 246, h: 466, cara: {cx: 0.618, cy: 0.251, w: 0.228}},
    libro: {f: D+'presentadora/sakura_presentadora_01_presenta_libro.webp', w: 301, h: 485, cara: {cx: 0.659, cy: 0.257, w: 0.183}},
    pizarra: {f: D+'presentadora/sakura_presentadora_02_pizarra.webp', w: 372, h: 481, cara: {cx: 0.517, cy: 0.243, w: 0.132}},
    idea: {f: D+'presentadora/sakura_presentadora_04_idea_bombilla.webp', w: 303, h: 489, cara: {cx: 0.559, cy: 0.206, w: 0.149}},
    duda: {f: D+'presentadora/sakura_presentadora_07_duda_interrogacion.webp', w: 289, h: 482, cara: {cx: 0.63, cy: 0.207, w: 0.18}},
    celebra: {f: D+'presentadora/sakura_presentadora_08_celebra_salto.webp', w: 292, h: 463, cara: {cx: 0.604, cy: 0.185, w: 0.147}},
    grafica: {f: D+'presentadora/sakura_presentadora_09_muestra_grafica.webp', w: 319, h: 482, cara: {cx: 0.817, cy: 0.413, w: 0.285}}
  };
  const POSE_INICIAL = 'habla';
  const ZOOM_CARA = 2.25;           // aumento del primer plano
  const OBJ_X = 0.5, OBJ_Y = 0.40;  // dónde cae la cara en la ventana al acercar (fracción)
  const MS_LETRA = 34;

  // ---------- lógica pura (se prueba sin navegador) ----------
  /** Abertura de la boca por letra: 0 cerrada · 1 poco · 2 media · 3 muy abierta */
  function visemas(texto) {
    return Array.from(String(texto)).map(ch => {
      const c = ch.toLowerCase();
      if (/[aáàäoóòö]/.test(c)) return 3;
      if (/[eéèëiíìïuúùü]/.test(c)) return 2;
      if (/[bmp\s.,;:!?¡¿…\-—()"'«»]/.test(c)) return 0;
      return 1;
    });
  }
  /** Convierte el guion (texto, lista, objetos) en [{texto, pose}] y rellena {nombre}. */
  function normalizar(guion, nombre) {
    const lista = Array.isArray(guion) ? guion : [guion];
    return lista.filter(x => x != null && x !== '').map(x => {
      const o = typeof x === 'string' ? { texto: x } : Object.assign({}, x);
      o.texto = String(o.texto == null ? '' : o.texto).replace(/\{nombre\}/g, nombre || '').replace(/\s+,/g, ',').replace(/\s{2,}/g, ' ').trim();
      if (!POSES[o.pose]) o.pose = POSE_INICIAL;
      return o;
    }).filter(o => o.texto);
  }
  /** Cámara: traslación y zoom para una ventana de ancho×alto. Primer plano → cara centrada; plano entero → sin mover. */
  function encuadre(ancho, alto, pose, primerPlano) {
    const p = POSES[pose] || POSES[POSE_INICIAL];
    const cuerpoW = alto * p.w / p.h;
    const ox = ancho / 2 + (p.cara.cx - 0.5) * cuerpoW, oy = p.cara.cy * alto;
    if (!primerPlano) return { z: 1, tx: 0, ty: 0, cuerpoW: cuerpoW, left: (ancho - cuerpoW) / 2 };
    return { z: ZOOM_CARA, tx: ancho * OBJ_X - ox * ZOOM_CARA, ty: alto * OBJ_Y - oy * ZOOM_CARA, cuerpoW: cuerpoW, left: (ancho - cuerpoW) / 2 };
  }
  /** Posición de la boca (en % del dibujo) para el overlay; null si la pose no tiene boca animable. */
  function bocaPct(pose) {
    const p = POSES[pose]; if (!p || !p.boca) return null;
    const bw = p.cara.w;   // ancho de la banda (fracción del ancho)
    return { x: (p.cara.cx + p.boca.dx * bw) * 100, y: (p.cara.cy + p.boca.dy * bw * (p.w / p.h)) * 100, w: p.boca.w * bw * 100 };
  }

  const guiones = {
    mundos: function (nombre) {
      return [
        { pose: 'saluda', texto: nombre ? '¡Hola, {nombre}! Soy Sumire y voy a acompañarte en tu aventura.' : '¡Hola! Soy Sumire y voy a acompañarte en tu aventura.' },
        { pose: 'habla', texto: 'Cada mundo es un entrenamiento distinto de multiplicaciones. ¡Practicar te hará un ninja muy veloz!' },
        { pose: 'senala', texto: 'Toca la tarjeta de un mundo para entrar. Algunos se abren cuando terminas el anterior.' },
        { pose: 'idea', texto: 'Un consejo: si fallas, no pasa nada. ¡Cada intento te entrena más!' },
        { pose: 'pulgar', texto: '¡Tú puedes! Elige tu primer mundo.' }
      ];
    }
  };

  // ---------- pantalla ----------
  const doc = root.document;
  let activa = null;
  const reducido = () => { try { return !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } };

  const CSS = '.sp-root{position:fixed;inset:0;z-index:100200;font-family:inherit;color:#fff;touch-action:manipulation;-webkit-tap-highlight-color:transparent;animation:sp-in .35s ease both}' +
    '.sp-root.sp-fuera{animation:sp-out .3s ease both;pointer-events:none}' +
    '.sp-fondo{position:absolute;inset:0;background:radial-gradient(ellipse at 25% 85%,#2a0a4acc,#05020fb8 70%)}' +
    '.sp-fila{position:absolute;left:max(10px,env(safe-area-inset-left));right:max(10px,env(safe-area-inset-right));bottom:max(10px,env(safe-area-inset-bottom));display:flex;align-items:flex-end;gap:clamp(8px,1.6vw,22px);pointer-events:none}' +
    '.sp-escena{position:relative;flex:0 0 auto;width:min(34vw,46vh,360px);aspect-ratio:3/4;border-radius:24px;overflow:hidden;border:3px solid #ffd0f0;' +
    'background:radial-gradient(circle at 50% 38%,#ff9be0 0,#a23be8 52%,#2a0f5e 100%);box-shadow:0 12px 34px #000a,0 0 0 4px #7b2bd966,0 0 30px 4px #ff5fb455}' +
    '.sp-cam{position:absolute;left:0;top:0;width:100%;height:100%;transform-origin:0 0;transition:transform .65s cubic-bezier(.3,.7,.2,1);will-change:transform}' +
    '.sp-pose{position:absolute;inset:0}.sp-pose.sp-pop{animation:sp-pop .42s cubic-bezier(.2,1.4,.4,1)}' +
    '.sp-cuerpo{position:absolute;top:0;bottom:0;animation:sp-resp 3.4s ease-in-out infinite;transform-origin:50% 100%}' +
    '.sp-img{position:absolute;inset:0;width:100%;height:100%;object-fit:fill;display:block;filter:drop-shadow(0 4px 6px #0007);-webkit-user-drag:none;user-select:none}' +
    '.sp-boca{position:absolute;transform:translate(-50%,-50%);border-radius:50%;opacity:0;aspect-ratio:1/.5;background:radial-gradient(ellipse at 50% 75%,#ff7fa6 0 28%,#8c1740 30% 100%);box-shadow:0 0 0 .09em #2a0a2e;transition:opacity .05s}' +
    '.sp-boca[data-v="1"]{opacity:1;height:auto;aspect-ratio:1/.38}.sp-boca[data-v="2"]{opacity:1;aspect-ratio:1/.62}.sp-boca[data-v="3"]{opacity:1;aspect-ratio:1/.9}' +
    '.sp-burbuja{position:relative;flex:1 1 auto;max-width:min(56vw,620px);margin-bottom:clamp(6px,3vh,28px);padding:clamp(12px,2.2vh,20px) clamp(14px,2vw,24px);border-radius:22px;background:linear-gradient(#fff,#ffeaf8);color:#3a1550;' +
    'border:3px solid #ff8fd3;box-shadow:0 10px 28px #0009;pointer-events:auto;cursor:pointer}' +
    '.sp-burbuja:before{content:"";position:absolute;left:-14px;bottom:26px;border:9px solid transparent;border-right:14px solid #ff8fd3}' +
    '.sp-nom{font-weight:800;letter-spacing:.06em;font-size:clamp(11px,1.9vh,14px);color:#d1359a;text-transform:uppercase;margin-bottom:4px}' +
    '.sp-texto{font-size:clamp(15px,3vh,24px);line-height:1.3;font-weight:700;min-height:2.6em}' +
    '.sp-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}' +
    '.sp-pie{display:flex;justify-content:space-between;align-items:center;margin-top:8px;font-size:clamp(11px,2vh,14px);color:#7a3a9a}' +
    '.sp-sig{font-weight:800;animation:sp-lat 1s ease-in-out infinite}.sp-saltar{pointer-events:auto;border:0;background:#f3d3ee;color:#6a2a86;border-radius:99px;padding:5px 12px;font:inherit;font-weight:700;cursor:pointer}' +
    '@keyframes sp-in{from{opacity:0}to{opacity:1}}@keyframes sp-out{to{opacity:0}}' +
    '@keyframes sp-pop{0%{transform:scale(.93) rotate(-2deg)}60%{transform:scale(1.035) rotate(1deg)}100%{transform:none}}' +
    '@keyframes sp-resp{0%,100%{transform:translateY(0) scaleY(1)}50%{transform:translateY(-.7%) scaleY(1.008)}}' +
    '@keyframes sp-lat{0%,100%{opacity:.45}50%{opacity:1}}' +
    '@media (max-width:640px) and (orientation:portrait){.sp-fila{flex-direction:column;align-items:stretch}.sp-escena{width:min(60vw,38vh);align-self:center}.sp-burbuja{max-width:none;margin-bottom:0}.sp-burbuja:before{display:none}}' +
    '@media (prefers-reduced-motion:reduce){.sp-cuerpo,.sp-pose.sp-pop,.sp-sig{animation:none}.sp-cam{transition:none}.sp-root{animation:none}}';

  function asegurarCss() {
    if (!doc || doc.getElementById('sp-css')) return;
    const s = doc.createElement('style'); s.id = 'sp-css'; s.textContent = CSS; (doc.head || doc.documentElement).appendChild(s);
  }
  function el(tag, cls, html) { const e = doc.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function precargar(poses) {
    return Promise.all(poses.map(k => new Promise(res => {
      const p = POSES[k]; if (!p || !root.Image) return res();
      const i = new root.Image(); i.onload = i.onerror = () => res(); i.src = p.f; setTimeout(res, 3000);
    })));
  }

  function decir(guion, opts) {
    opts = opts || {};
    const lineas = normalizar(guion, opts.nombre);
    if (!doc || !lineas.length) { if (opts.onfin) opts.onfin(false); return { cerrar() {} }; }
    cerrar(true); asegurarCss();
    const quieta = reducido();
    const rootEl = el('div', 'sp-root'); rootEl.setAttribute('role', 'dialog'); rootEl.setAttribute('aria-label', 'Sumire te habla');
    const fondo = el('div', 'sp-fondo');
    const fila = el('div', 'sp-fila');
    const escena = el('div', 'sp-escena');
    const cam = el('div', 'sp-cam'), posEl = el('div', 'sp-pose'), cuerpo = el('div', 'sp-cuerpo');
    const img = el('img', 'sp-img'); img.alt = ''; img.draggable = false; img.decoding = 'async';
    const boca = el('div', 'sp-boca'); boca.setAttribute('data-v', '0');
    cuerpo.appendChild(img); cuerpo.appendChild(boca); posEl.appendChild(cuerpo); cam.appendChild(posEl); escena.appendChild(cam);
    const bur = el('div', 'sp-burbuja');
    const sr = el('span', 'sp-sr'); sr.setAttribute('aria-live', 'polite');
    const nom = el('div', 'sp-nom', 'Sumire'), txt = el('div', 'sp-texto'); txt.setAttribute('aria-hidden', 'true');
    const pie = el('div', 'sp-pie'), sig = el('span', 'sp-sig', ''), saltar = el('button', 'sp-saltar', 'Saltar ✕'); saltar.type = 'button';
    pie.appendChild(sig); pie.appendChild(saltar);
    bur.appendChild(nom); bur.appendChild(txt); bur.appendChild(sr); bur.appendChild(pie);
    fila.appendChild(escena); fila.appendChild(bur); rootEl.appendChild(fondo); rootEl.appendChild(fila);

    const S = { i: -1, tipeando: false, timer: 0, idx: 0, vis: [], letras: [], cerrada: false, pose: null };
    activa = { el: rootEl, cerrar: fin, S: S };

    function medida() { const r = escena.getBoundingClientRect(); return { w: r.width || 300, h: r.height || 400 }; }
    function aplicarCamara(pose, animar) {
      const m = medida(), primer = pose === 'habla', e = encuadre(m.w, m.h, pose, primer);
      if (!animar || quieta) cam.style.transition = 'none';
      cam.style.transform = 'translate(' + e.tx.toFixed(1) + 'px,' + e.ty.toFixed(1) + 'px) scale(' + e.z + ')';
      if (!animar || quieta) { void cam.offsetWidth; cam.style.transition = ''; }
      cuerpo.style.width = e.cuerpoW.toFixed(1) + 'px'; cuerpo.style.left = e.left.toFixed(1) + 'px';
    }
    function ponerPose(k) {
      const p = POSES[k]; S.pose = k;
      img.onerror = () => { if (/\.webp$/.test(img.src)) img.src = p.f.replace(/\.webp$/, '.png'); };
      img.src = p.f;
      const b = bocaPct(k);
      if (b && !quieta) { boca.style.left = b.x + '%'; boca.style.top = b.y + '%'; boca.style.width = b.w + '%'; boca.hidden = false; } else boca.hidden = true;
      boca.setAttribute('data-v', '0');
      posEl.classList.remove('sp-pop'); void posEl.offsetWidth; if (!quieta) posEl.classList.add('sp-pop');
      aplicarCamara(k, true);
    }
    function parar() { if (S.timer) { root.clearInterval(S.timer); S.timer = 0; } S.tipeando = false; boca.setAttribute('data-v', '0'); }
    function terminarLinea() {
      parar(); txt.textContent = S.letras.join('');
      const ult = S.i >= lineas.length - 1;
      sig.textContent = ult ? '¡Listo! ✓' : 'Toca para seguir ▸';
    }
    function mostrar(i) {
      parar(); S.i = i; const l = lineas[i];
      S.letras = Array.from(l.texto); S.vis = visemas(l.texto); S.idx = 0; sr.textContent = l.texto; txt.textContent = ''; sig.textContent = '';
      ponerPose(l.pose);
      if (quieta) { terminarLinea(); return; }
      S.tipeando = true;
      S.timer = root.setInterval(() => {
        S.idx++; txt.textContent = S.letras.slice(0, S.idx).join('');
        boca.setAttribute('data-v', String(S.vis[S.idx - 1] || 0));
        if (S.idx >= S.letras.length) terminarLinea();
      }, MS_LETRA);
    }
    function avanzar() {
      if (S.cerrada) return;
      if (S.tipeando) { S.idx = S.letras.length; terminarLinea(); return; }
      if (S.i >= lineas.length - 1) fin(false); else mostrar(S.i + 1);
    }
    function fin(saltado) {
      if (S.cerrada) return; S.cerrada = true; parar();
      root.removeEventListener('resize', onResize); doc.removeEventListener('keydown', onKey, true);
      if (activa && activa.el === rootEl) activa = null;
      rootEl.classList.add('sp-fuera'); root.setTimeout(() => { if (rootEl.parentNode) rootEl.parentNode.removeChild(rootEl); }, quieta ? 0 : 320);
      if (opts.onfin) { try { opts.onfin(!!saltado); } catch (e) {} }
    }
    const onResize = () => aplicarCamara(S.pose, false);
    const onKey = e => {
      const k = e.key;
      if (k === 'Enter' || k === ' ' || k === 'ArrowRight') { e.preventDefault(); e.stopImmediatePropagation(); avanzar(); }
      else if (k === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); fin(true); }
    };
    fondo.addEventListener('click', avanzar); bur.addEventListener('click', e => { if (e.target !== saltar) avanzar(); });
    saltar.addEventListener('click', e => { e.stopPropagation(); fin(true); });
    root.addEventListener('resize', onResize); doc.addEventListener('keydown', onKey, true);
    doc.body.appendChild(rootEl);
    precargar(Array.from(new Set(lineas.map(l => l.pose)))).then(() => { if (!S.cerrada) mostrar(0); });
    return { cerrar: () => fin(true) };
  }
  function cerrar(silencio) { if (activa) { const a = activa; activa = null; try { a.cerrar(!silencio); } catch (e) {} } }
  function abierta() { return !!activa; }

  return { decir, cerrar, abierta, guiones, POSES, visemas, normalizar, encuadre, bocaPct };
});
