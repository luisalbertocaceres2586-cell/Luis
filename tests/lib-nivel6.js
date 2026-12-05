// Entorno mínimo para EJECUTAR nivel6.html en Node (sin navegador ni dependencias): three.min.js real + DOM simulado.
// Sirve para detectar errores de arranque (nombres sin definir, etc.) y probar la lógica del nivel.
const fs = require('fs'); const path = require('path'); const vm = require('vm');
const R = path.resolve(__dirname, '..');

function crearEntorno(opts) {
  opts = opts || {};
  const html = fs.readFileSync(path.join(R, opts.archivo || 'nivel6.html'), 'utf8');
  const ctx2d = new Proxy({}, { get: (t, k) => (k === 'createLinearGradient' || k === 'createRadialGradient') ? () => ({ addColorStop() {} }) : (k in t ? t[k] : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
  const els = {}; const winL = {}; const docL = {}; const timers = [];
  const emitir = (L, n, ev) => (L[n] || []).forEach(f => f(ev));
  function el(tag) {
    const e = { tagName: String(tag).toUpperCase(), style: {}, children: [], _l: {}, textContent: '', innerHTML: '', disabled: false, width: 0, height: 0, id: '',
      classList: { _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, toggle(c, v) { (v === undefined ? !this._s.has(c) : v) ? this._s.add(c) : this._s.delete(c); }, contains(c) { return this._s.has(c); } },
      addEventListener(n, f) { (this._l[n] = this._l[n] || []).push(f); }, removeEventListener() {}, appendChild(c) { this.children.push(c); return c; }, prepend(c) { this.children.unshift(c); },
      parentNode: { insertBefore(n, ref) { (this.hijos = this.hijos || []).push(n); } },
      setAttribute(k, v) { this['@' + k] = v; }, getBoundingClientRect() { return { left: 0, top: 0, width: 132, height: 132 }; }, setPointerCapture() {}, focus() {},
      click() { if (typeof this.onclick === 'function') this.onclick({}); }, getContext() { return ctx2d; } };
    return e;
  }
  const win = {};
  const ctx = vm.createContext(win);
  Object.assign(win, {
    window: win, self: win, console: opts.console || console, URLSearchParams, setTimeout: (f, ms) => { const h = setTimeout(f, ms); return h; }, clearTimeout,
    location: { search: opts.search == null ? '?heroe=sakura' : opts.search, href: '', reload() { win.__recargado = true; } },
    document: { hidden: false, body: el('body'), getElementById: id => els[id] || (els[id] = Object.assign(el('div'), { id })), createElement: el,
      addEventListener(n, f) { (docL[n] = docL[n] || []).push(f); } },
    addEventListener(n, f) { (winL[n] = winL[n] || []).push(f); }, matchMedia: () => ({ matches: !!opts.tactil }), devicePixelRatio: 1, innerWidth: 1280, innerHeight: 720,
    performance: { now: () => Date.now() }, navigator: { getGamepads: () => [] },
    sessionStorage: { getItem: () => null, setItem() {} }, localStorage: { getItem: () => null, setItem() {} },
    requestAnimationFrame: f => { win.__raf = f; return 1; }, AudioContext: undefined
  });
  win.__els = els;
  if (opts.semilla != null) {   // azar reproducible (acertijos, runas…): Math.random del nivel pasa a ser una secuencia fija
    let q = (opts.semilla >>> 0) || 1;
    win.__rand = () => { q = (q + 0x6D2B79F5) >>> 0; let x = q; x = Math.imul(x ^ x >>> 15, x | 1); x ^= x + Math.imul(x ^ x >>> 7, x | 61); return ((x ^ x >>> 14) >>> 0) / 4294967296; };
    vm.runInContext('Math.random = __rand', ctx);
  }
  const lanzar = (nombre, codigo) => { try { vm.runInContext(codigo, ctx, { filename: nombre }); } catch (e) { win.__errores = (win.__errores || []); win.__errores.push(nombre + ': ' + e.message); } };
  // THREE real, con cargador de texturas y renderer simulados (no hay GL ni red)
  const parchear = () => {
    const T = win.THREE; if (!T) return;
    T.TextureLoader = class { constructor(m) { this.m = m; } load(url) { const t = new T.Texture({ width: 64, height: 64, src: url }); if (this.m) { this.m.itemStart(url); setTimeout(() => this.m.itemEnd(url), 0); } return t; } };
    T.WebGLRenderer = class { constructor() { if (opts.sinWebGL) throw new Error('WebGL no disponible'); this.domElement = el('canvas'); this.frames = 0; this.outputEncoding = 0; } setPixelRatio() {} setSize() {} render() { this.frames++; } };
  };
  const re = /<script([^>]*)>([\s\S]*?)<\/script>/g; let m; const cargados = [];
  while ((m = re.exec(html))) {
    const src = (/src="([^"]+)"/.exec(m[1]) || [])[1];
    if (src) {
      const f = src.split('?')[0]; cargados.push(f);
      lanzar(f, fs.readFileSync(path.join(R, f), 'utf8')); if (/three\.min/.test(f)) parchear();
    } else lanzar('nivel-inline', m[2]);
  }
  return {
    win, cargados, html, els: new Proxy(els, { get: (t, k) => typeof k === 'string' ? win.document.getElementById(k) : t[k] }),
    tecla(code, v) { emitir(winL, v ? 'keydown' : 'keyup', { code, preventDefault() {}, repeat: false }); },
    cuadro(n) { for (let i = 0; i < (n || 1); i++) { const f = win.__raf; if (f) f(Date.now() + 16.7 * (this._n = (this._n || 0) + 1)); } },
    docEvento(n, ev) { emitir(docL, n, ev || {}); },
    esperar: ms => new Promise(r => setTimeout(r, ms || 30)),
    errores: () => win.__errores || []
  };
}
module.exports = { crearEntorno };
