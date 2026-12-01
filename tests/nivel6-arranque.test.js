// Nivel 6 EJECUTADO de verdad (three.min.js real + DOM simulado, ver tests/lib-nivel6.js): arranca sin errores, se mueve, salta,
// suena (N1sfx), hace daño, se pausa, y si falla WebGL lo explica. Detecta de golpe errores como «ISL is not defined».
const assert = require('assert'); const fs = require('fs'); const path = require('path');
const { crearEntorno } = require('./lib-nivel6.js');
const R = path.resolve(__dirname, '..');

const espia = () => { const llamadas = []; const o = { llamadas }; ['salto', 'aterriza', 'rebote', 'danio', 'acierto', 'error', 'kunai', 'paso', 'victoria'].forEach(n => { o[n] = a => llamadas.push(n); }); return o; };
const pasos = (n, k) => { for (let i = 0; i < k; i++) n.step(1 / 60); };

(async () => {
  // 1) arranque limpio
  {
    const E = crearEntorno(); await E.esperar(80);
    assert.deepStrictEqual(E.errores(), [], 'errores al cargar: ' + E.errores().join(' | '));
    assert.strictEqual(E.els.go.textContent, '▶ JUGAR', 'el botón no quedó en «JUGAR»: ' + E.els.go.textContent);
    assert(E.win.__n6, 'no se creó window.__n6 (el nivel no terminó de construirse)');
    E.win.__n6.go(); pasos(E.win.__n6, 120); E.cuadro(90);       // lógica + dibujo sin excepciones
    assert(E.win.__n6.PL.length >= 11, 'faltan islas');
  }
  // 2) Enter empieza, correr hacia el fondo, y el botón de silencio quedó en el HUD
  {
    const E = crearEntorno(); await E.esperar(80); const n = E.win.__n6;
    assert(E.els.ex.parentNode.hijos && E.els.ex.parentNode.hijos[0].id === 'mu', 'falta el botón de silencio en el HUD');
    E.tecla('Escape', 1); E.tecla('Escape', 0); assert.notStrictEqual(E.els.pausa.style.display, 'flex', 'no debe pausar antes de empezar');
    E.tecla('Enter', 1); E.tecla('Enter', 0);
    assert.strictEqual(E.els.ini.style.display, 'none', 'Enter no empezó el juego');
    const z0 = n.p.z; E.tecla('ArrowUp', 1); E.cuadro(60); E.tecla('ArrowUp', 0);
    assert(n.p.z < z0 - 1, 'Sakura no avanzó hacia el fondo (z ' + z0 + ' → ' + n.p.z + ')');
  }
  // 3) sonidos: salto, doble salto, aterrizaje
  {
    const E = crearEntorno(); await E.esperar(80); const n = E.win.__n6; const sp = espia(); E.win.N1sfx = sp; n.go();
    pasos(n, 30); assert.strictEqual(sp.llamadas.length, 0, 'no debe sonar nada al quedarse quieta (suena: ' + sp.llamadas + ')');
    E.tecla('Space', 1); pasos(n, 4); E.tecla('Space', 0); pasos(n, 12);
    assert(n.p.y > 0.5 && sp.llamadas.includes('salto'), 'el salto no sonó o no despegó');
    E.tecla('Space', 1); pasos(n, 3); E.tecla('Space', 0);
    assert.strictEqual(sp.llamadas.filter(x => x === 'salto').length, 2, 'el doble salto no sonó');
    pasos(n, 150); assert(n.p.gr && sp.llamadas.includes('aterriza'), 'no sonó el aterrizaje');
  }
  // 4) daño: corazón menos, sonido y destello
  {
    const E = crearEntorno(); await E.esperar(80); const n = E.win.__n6; const sp = espia(); E.win.N1sfx = sp; n.go();
    const u = n.PL.find(x => x.spk); assert(u, 'no hay ninguna isla con pinchos para probar');
    const [dx, dz] = u.spk; n.p.on = u; n.p.x = u.x + dx; n.p.z = u.z + dz; n.p.y = u.top;
    for (let i = 0; i < 600 && n.hearts === 3; i++) n.step(1 / 60);
    assert.strictEqual(n.hearts, 2, 'los pinchos no hicieron daño');
    assert(sp.llamadas.includes('danio'), 'no sonó el daño'); assert.strictEqual(E.els.dn.style.opacity, 0.9, 'no hubo destello');
  }
  // 5) pausa: congela el juego, se reanuda con Esc/P/botón, y se pausa sola al ocultar la pestaña
  {
    const E = crearEntorno(); await E.esperar(80); const n = E.win.__n6;
    E.tecla('Enter', 1); E.tecla('Enter', 0);
    E.tecla('Escape', 1); E.tecla('Escape', 0); assert.strictEqual(E.els.pausa.style.display, 'flex', 'Esc no pausó');
    E.tecla('KeyP', 1); E.tecla('KeyP', 0); assert.strictEqual(E.els.pausa.style.display, 'none', 'P no reanudó');
    // congelado de verdad: pausa a mitad de un salto y la gravedad también se detiene
    E.tecla('Space', 1); E.cuadro(6); E.tecla('Space', 0); assert(n.p.y > 0.3, 'no despegó para probar la pausa');
    E.tecla('Escape', 1); E.tecla('Escape', 0); const y0 = n.p.y, vy0 = n.p.vy; E.cuadro(60);
    assert.strictEqual(n.p.y, y0, 'en pausa Sakura sigue cayendo/subiendo'); assert.strictEqual(n.p.vy, vy0, 'en pausa sigue la gravedad');
    E.tecla('Escape', 1); E.tecla('Escape', 0); E.cuadro(10); assert.notStrictEqual(n.p.y, y0, 'al reanudar no se movió');
    E.cuadro(90); const z0 = n.p.z;
    E.tecla('ArrowUp', 1); E.cuadro(60); E.tecla('ArrowUp', 0); assert(n.p.z < z0 - 1, 'no se reanudó el movimiento');
    E.els.pz.click(); assert.strictEqual(E.els.pausa.style.display, 'flex', 'el botón ⏸ no pausó');
    E.els.seguir.click(); assert.strictEqual(E.els.pausa.style.display, 'none', 'el botón Continuar no reanudó');
    E.win.document.hidden = true; E.docEvento('visibilitychange'); assert.strictEqual(E.els.pausa.style.display, 'flex', 'no se pausó al ocultar la pestaña');
    E.tecla('Space', 1); E.tecla('Space', 0); assert.strictEqual(E.els.pausa.style.display, 'none', 'Espacio no reanudó la pausa');
  }
  // 6) sin WebGL: mensaje claro + reintentar (en vez de «Error: …» en el botón)
  {
    const E = crearEntorno({ sinWebGL: true, console: { log() {}, warn() {}, error() {} } }); await E.esperar(80);
    assert.strictEqual(E.els.go.textContent, '↻ Reintentar'); assert.strictEqual(E.els.tit.textContent, 'No se pudo iniciar el nivel');
    assert(/gráficos 3D/.test(E.els.msg.textContent) && /WebGL no disponible/.test(E.els.msg.textContent), 'mensaje poco claro: ' + E.els.msg.textContent);
    E.els.go.click(); assert(E.win.__recargado, 'Reintentar no recarga la página');
  }
  // 7) el script de sonidos está enlazado y en la lista de archivos que funcionan sin conexión
  {
    const html = fs.readFileSync(path.join(R, 'nivel6.html'), 'utf8'); const pre = require('../precache.json');
    assert(/engine\/nivel1\/sonidos\.js/.test(html), 'nivel6.html no carga sonidos.js');
    assert(pre.codigo.includes('engine/nivel1/sonidos.js'), 'sonidos.js no está en precache.json (sin conexión no sonaría)');
  }
  console.log('nivel6-arranque OK');
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
