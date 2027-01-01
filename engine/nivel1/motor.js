/* Motor del Nivel 1 — Ninja Multiplicación (núcleo)
 * Una sola pantalla (canvas 1280×720 escalado) sin tocar el motor de los otros niveles.
 * Núcleo: carga de arte, entrada, física del héroe, sólidos, plataformas móviles, estaciones de acertijo,
 * apuntado con el shuriken (diana fija), tutoriales, cueva a oscuras, dibujo y pantallas.
 * Los elementos especiales (carretas, palancas, jefe, enemigos...) están en elementos.js. */
(function () {
  'use strict';
  const W = 1280, H = 720, G = 560, DT = 1 / 60;
  // Escala del héroe: antes medía ~113 px (el sensei ~175, el kappa ~120, el zorro ~120), así que se veía diminuto. ESC_HEROE agranda el dibujo (≈152 px)
  // y ESC_CAJA el cuerpo de colisión (algo menos, para que siga siendo justo). Todo lo que sale del cuerpo (espada, kunai, antorcha, sombra, textos) se escala con ESC_HEROE.
  const ESC_HEROE = 1.35, ESC_CAJA = 1.2;
  // Salto variable. PC: soltar corta el salto al instante (x0.55). CELULAR: un toque corto es ~80 ms, así que el salto se "compromete"
  // SALTO_MIN_MOVIL s antes de poder cortarse y el corte es suave (x0.8): un toque ya da ~90 % del salto, mantener da el 100 %.
  const SALTO_MIN_MOVIL = .18, SALTO_CORTE_MOVIL = .8, SALTO_CORTE_PC = .55;
  const A = 'assets/nivel1/';
  const IMGS = {
    suelo: 'terreno/suelo_bosque', sueloCueva: 'terreno/suelo_cueva', puente: 'terreno/puente_cuerda', bambu: 'terreno/plataforma_bambu', piedra: 'terreno/plataforma_piedra_toro',
    roca: 'terreno/roca_cueva_flotante', viga: 'terreno/viga_torre', kunai: 'terreno/kunai_trampa', bambuDeco: 'decorado/bambu_primer_plano', toro: 'decorado/toro_piedra',
    kitsune: 'decorado/estatua_kitsune', estandarte: 'decorado/estandarte_colgante', toriiOff: 'decorado/torii_inactivo', toriiOn: 'decorado/torii_activo', carreta: 'decorado/carreta_madera',
    farolOff: 'cueva/farol_papel_apagado', farolOn: 'cueva/farol_papel_encendido', estal: 'cueva/estalactita_grande', cristal: 'cueva/cristales_azules', hongo: 'cueva/hongos_luminosos',
    tela: 'cueva/telarana', antOn: 'cueva/antorcha_pared_encendida', antOff: 'cueva/antorcha_pared_apagada', boca: 'cueva/boca_cueva',
    ninja: 'enemigos/ninja_sombra', ninjaAtk: 'enemigos/ninja_sombra_ataque', tengu: 'enemigos/tengu_cuervo', murcielago: 'enemigos/murcielago', arana: 'enemigos/arana_colgante',
    fuego: 'enemigos/espiritu_fuego_fatuo', rocaG: 'enemigos/roca_gigante', oni: 'enemigos/oni_rojo_minijefe',
    pergamino: 'items_jefe/pergamino', onigiri: 'items_jefe/onigiri_curacion', taiko: 'items_jefe/tambor_taiko', sello: 'items_jefe/sello_piedra', orbe: 'items_jefe/orbe_energia',
    cerezo: 'decorado_extra/cerezo_sakura', pino: 'decorado_extra/pino_bonsai', rocasMusgo: 'decorado_extra/rocas_musgo', valla: 'decorado_extra/valla_madera', fuente: 'decorado_extra/fuente_bambu', farolitos: 'decorado_extra/farolitos_cuerda', cartel: 'decorado_extra/cartel_flecha', helechos: 'decorado_extra/helechos_luciernagas',
    sueloLajas: 'terreno_extra/suelo_bosque_lajas', sueloOtonal: 'terreno_extra/suelo_otonal', tronco: 'terreno_extra/tronco_caido', platFlores: 'terreno_extra/plataforma_flores', losa: 'terreno_extra/losa_runas', loto: 'terreno_extra/hoja_loto', platCristal: 'terreno_extra/plataforma_cristal', hongoPlat: 'terreno_extra/hongo_plataforma',
    columna: 'cueva_extra/estalagmita_columna', cristalesTecho: 'cueva_extra/cristales_techo', hongoGigante: 'cueva_extra/hongo_gigante', raices: 'cueva_extra/raices_colgantes', paredMineral: 'cueva_extra/pared_mineral', arco: 'cueva_extra/arco_ruinas', floresLuz: 'cueva_extra/flores_luminosas', altar: 'cueva_extra/altar_vela',
    arquero: 'enemigos_extra/ninja_arquero', lancero: 'enemigos_extra/ninja_lancero', fantasma: 'enemigos_extra/samurai_fantasma', serpiente: 'enemigos_extra/serpiente_cueva', escarabajo: 'enemigos_extra/escarabajo_cristal', kappa: 'enemigos_extra/kappa', zorro: 'enemigos_extra/zorro_fuego', rana: 'enemigos_extra/rana_gigante',
    sensei: 'objetos_extra/maestro_sensei', tanuki: 'objetos_extra/mercader_tanuki', palancaOff: 'objetos_extra/palanca_apagada', palancaOn: 'objetos_extra/palanca_encendida', frasco: 'objetos_extra/frasco_luz', llave: 'objetos_extra/llave_dorada', campana: 'objetos_extra/campana_templo', corazon: 'objetos_extra/corazon_jade',
    shuriken: 'animados/shuriken_espiritual_8', kunaiFx: 'animados/kunai_sakura_fx', antorchaAnim: 'animados/antorcha_llama_10',
    montanas: '../environment/levels/nivel1/n1_bg_montanas_lejos', nube: '../environment/levels/nivel1/nubes/nube_01'
  };
  // arte extra (decorado, cueva, terreno, enemigos, objetos, hojas del Oni): se carga en segundo plano, sin alargar la pantalla de carga
  const IMGS_EXTRA = {
    rejaBambu: 'muros/reja_bambu', paredBambu: 'muros/pared_bambu', muroPiedra: 'muros/muro_piedra',
    // arte de otros niveles para ambientar cada zona: Nivel 4 (torii roto, farolillo y roca flotantes, pergamino de runas, hongo luminoso),
    // luces comunes (faroles de piedra y brasero), Nivel 8 (pilar de la noche) y farol colgante
    torioRoto: '../nivel4/decorado/torii_roto', farolFlot: '../nivel4/decorado/farolillo_flotante', pergRunas: '../nivel4/decorado/pergamino_runas', rocaFlot: '../nivel4/decorado/roca_flotante', hongoLum: '../nivel4/decorado/hongo_luminoso',
    faroA: '../environment/props/lights/stone_lantern_a', faroB: '../environment/props/lights/stone_lantern_b', faroC: '../environment/props/lights/stone_lantern_c', faroD: '../environment/props/lights/stone_lantern_d',
    brasero: '../environment/props/lights/fire_brazier_c', farolColg: '../environment/props/lights/hanging_lantern_c', pilarNoche: '../nivel8/escenario/pared_noche',
    bgLejosA: '../environment/levels/nivel1/n1_bg_bambu_lejos_a', bgLejosB: '../environment/levels/nivel1/n1_bg_bambu_lejos_b',
    bgMedioA: '../environment/levels/nivel1/n1_bg_bambu_medio_a', bgMedioB: '../environment/levels/nivel1/n1_bg_bambu_medio_b', bgMedioC: '../environment/levels/nivel1/n1_bg_bambu_medio_c',
    cerezo: 'decorado_extra/cerezo_sakura', pino: 'decorado_extra/pino_bonsai', rocasMusgo: 'decorado_extra/rocas_musgo', valla: 'decorado_extra/valla_madera', cartel: 'decorado_extra/cartel_flecha',
    fuenteBambu: 'decorado_extra/fuente_bambu', farolitos: 'decorado_extra/farolitos_cuerda', helechos: 'decorado_extra/helechos_luciernagas', farolTemplo: 'decorado/farol_templo', pilar: 'decorado/pilar_rojo',
    jizo: 'decorado/santuario_jizo', bambuRoca: 'decorado/bambu_roca', emblema: 'decorado/estandarte_emblema', portalAzul: 'decorado/portal_azul',
    hongoG: 'cueva_extra/hongo_gigante', arcoRuinas: 'cueva_extra/arco_ruinas', floresLum: 'cueva_extra/flores_luminosas', paredMin: 'cueva_extra/pared_mineral', estalagmita: 'cueva_extra/estalagmita_columna',
    altarVela: 'cueva_extra/altar_vela', raices: 'cueva_extra/raices_colgantes', cristTecho: 'cueva_extra/cristales_techo',
    sueloLajas: 'terreno_extra/suelo_bosque_lajas', sueloOtonal: 'terreno_extra/suelo_otonal', platFlores: 'terreno_extra/plataforma_flores', hojaLoto: 'terreno_extra/hoja_loto', tronco: 'terreno_extra/tronco_caido',
    hongoPlat: 'terreno_extra/hongo_plataforma', losaRunas: 'terreno_extra/losa_runas', platCristal: 'terreno_extra/plataforma_cristal', alero: 'terreno/alero_tejas',
    ninjaLancero: 'enemigos_extra/ninja_lancero', ninjaArquero: 'enemigos_extra/ninja_arquero', kappa: 'enemigos_extra/kappa', zorroFuego: 'enemigos_extra/zorro_fuego', samuraiF: 'enemigos_extra/samurai_fantasma',
    serpCueva: 'enemigos_extra/serpiente_cueva', ranaG: 'enemigos_extra/rana_gigante', escarabajo: 'enemigos_extra/escarabajo_cristal', guardiaPiedra: 'enemigos/guardia_piedra', sombraPers: 'enemigos/sombra_perseguidora',
    palancaOff: 'objetos_extra/palanca_apagada', palancaOn: 'objetos_extra/palanca_encendida', campana: 'objetos_extra/campana_templo', mercader: 'objetos_extra/mercader_tanuki', sensei: 'objetos_extra/maestro_sensei',
    corazonJade: 'objetos_extra/corazon_jade', frascoLuz: 'objetos_extra/frasco_luz', oniCaminar: 'jefe/oni_caminar_8', oniAtaque: 'jefe/oni_ataque_6',
    // v · animaciones de enemigos: tiras de 8 cuadros iguales en una fila (se cargan en segundo plano; si no llegan, se usa la imagen fija)
    aNinjaCam: 'enemigos_anim/ninja_caminar_8', aNinjaCorrer: 'enemigos_anim/ninja_correr_8', aNinjaAtk: 'enemigos_anim/ninja_ataque_8',
    aAranaRep: 'enemigos_anim/arana_reposo_8', aAranaAtk: 'enemigos_anim/arana_ataque_8', aFuegoFlot: 'enemigos_anim/fuego_flotar_8', aFuegoAlerta: 'enemigos_anim/fuego_alerta_8', aGuardia: 'enemigos_anim/guardia_caminar_8',
    // élite (engine/nivel1/elite.js): tiras de 10 cuadros
    aOniCam: 'enemigos_anim/oni_cam_10', aVelozCam: 'enemigos_anim/veloz_cam_10', aBrutoCam: 'enemigos_anim/gigante_cam_10', aGolemCam: 'enemigos_anim/golem_cam_10', aOgroCam: 'enemigos_anim/ogro_cam_10', aOgroAtk: 'enemigos_anim/ogro_ataque_10',
    aTaikoAtk: 'enemigos_anim/oni_taiko_ataque_10', aTanukiAtk: 'enemigos_anim/tanuki_ninja_ataque_10', aKappaAtk: 'enemigos_anim/kappa_ninja_ataque_10'
  };
  const SKY = { A: ['#2b2468', '#ff8f6b', '#ffe3a3'], B: ['#3d5a80', '#98c1d9', '#e8f1f2'], C: ['#5c2a6e', '#e86a5c', '#ffd08a'] };
  const BANDERAS = { antorcha: 'una antorcha', armadura: 'la armadura samurái', aliado_mercader: 'la ayuda del mercader', bendicion_zorro: 'la bendición del zorro', llave_dojo: 'la llave del dojo', llave_portal: 'la llave del portal', vista_torre: 'vista desde la torre', pergamino_dragon: 'el pergamino del dragón', ritmo_tejados: 'ritmo de tejados' };

  let root, cv, cx, oc, ox, raf = 0, last = 0, acc = 0, S = null;
  const keys = {}, img = {}, surfCache = new Map();
  const core = { W, H, G, DT, img, keys };
  window.N1core = core;

  // ============ utilidades ============
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rect = (x, y, w, h) => ({ x, y, w, h });
  const cruza = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  Object.assign(core, { clamp, rect, cruza, S: () => S });
  const cargarImg = src => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => { console.warn('[Nivel1] falta', src); res(null); }; i.src = src; });
  const cargarScript = src => new Promise(res => { const s = document.createElement('script'); s.src = src; s.onload = () => res(true); s.onerror = () => res(false); document.head.appendChild(s); });
  function superficie(im) {
    if (!im) return 0; if (surfCache.has(im)) return surfCache.get(im);
    const w = Math.min(160, im.width), h = Math.round(im.height * w / im.width), c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); x.drawImage(im, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data; let r = 0;
    for (let y = 0; y < h; y++) { let n = 0; for (let k = Math.floor(w * .15); k < w * .85; k++) if (d[(y * w + k) * 4 + 3] > 120) n++; if (n / (w * .7) > 0.6) { r = y / h; break; } }
    surfCache.set(im, r); return r;
  }
  core.superficie = superficie;

  // Antarez usa el mismo formato de animaciones que Sakura, pero con algunos nombres distintos. Se hace una copia (sin tocar el manifiesto
  // original, que también usa el juego principal) con los nombres que espera dibujarSakuraEve().
  function adaptarAntarez(M0) {
    const an = Object.assign({}, M0.animations), alias = { jump_rise: 'jump_up', fall: 'fall_fast', glide_start: 'glide', crawl: 'crouch', slide: 'slide', wall_jump: 'wall_jump' };
    Object.keys(alias).forEach(k => { if (!an[k] && an[alias[k]]) an[k] = an[alias[k]]; });
    const tam = { jump_rise: 'jump_up', jump_fall: 'jump_fall' };   // por si falta alguna secuencia: nunca dejar al héroe invisible
    Object.keys(tam).forEach(k => { if (!an[k]) an[k] = an[tam[k]] || an.idle; });
    return Object.assign({}, M0, { animations: an, idle: an.idle.frames });
  }

  // ============ carga ============
  function persp() { const m = /[?&]persp=(\d)/.exec(location.search); if (m) return m[1] === '1'; try { return localStorage.getItem('sakura_persp') === '1'; } catch (e) { return false; } }
  async function cargar(heroe, progreso) {
    const sakura = heroe !== 'kage';
    // 'kage' es el id guardado en los perfiles; el personaje que se dibuja ahora es Antarez (assets/characters/antarez/)
    const hm = sakura ? 'SAKURA_EVE_MANIFEST' : 'ANTAREZ_MANIFEST';
    const manifestPath = sakura ? 'assets/characters/sakura_assets/sakura/manifest.js' : 'assets/characters/antarez/manifest.js?v=an2';
    if (!window[hm]) await cargarScript(manifestPath);
    if (sakura && persp()) { try { if (!window.SAKURA_PERSP_MANIFEST) await cargarScript('assets/characters/sakura_persp/manifest.js?v=1'); await cargarScript('assets/characters/sakura_persp/eve.js?v=2'); } catch (e) { } }   // Sumire con las hojas nuevas (?persp=1)
    let M = window[hm]; if (!M) throw new Error('No se encontró el manifest de ' + heroe);
    if (!sakura) M = adaptarAntarez(M);
    const base = M.base || 'assets/characters/' + (sakura ? heroe : 'antarez') + '/';
    const lista = Object.keys(IMGS).map(k => [k, A + IMGS[k] + '.png']);
    if (M.animations) {
      const files = new Set();
      Object.keys(M.animations).forEach(name => M.animations[name].frames.forEach(f => files.add(f.file)));
      files.forEach(file => lista.push([file, base + (M.rutaJuego ? M.rutaJuego(file) : file)]));
    } else {
      ['idle', 'run', 'jump', 'atk', 'hurt', 'death'].forEach(set => (M[set] || []).forEach((f, i) => lista.push(['h:' + set + ':' + i, base + f.file])));
    }
    let n = 0; const todas = Promise.all(lista.map(async ([k, src]) => { img[k] = await cargarImg(src); progreso(++n / lista.length); }));
    const alias = () => { if (M.animations) Object.keys(M.animations).forEach(name => M.animations[name].frames.forEach((f, i) => { img['h:' + name + ':' + i] = img[f.file]; })); };
    /* Si una imagen se atasca (red lenta o cortada), no dejar el nivel en la barra de carga para siempre: tras el tope arranca y las que falten aparecen al llegar. */
    await Promise.race([todas, new Promise(r => setTimeout(r, window.N1_TOPE_CARGA || 35000))]);
    alias(); todas.then(alias);
    Object.keys(IMGS_EXTRA).forEach(k => { cargarImg(A + IMGS_EXTRA[k] + '.png').then(im => { img[k] = im; }); });
    return M;
  }

  // ============ arranque ============
  async function iniciar(o) {
    o = o || {}; cerrar(true);
    const nivel2 = !!o.nivel2;
    const heroe = o.heroe === 'kage' ? 'kage' : 'sakura';
    crearPantalla();
    const barra = root.querySelector('#n1Barra'), msg = root.querySelector('#n1Msg'); msg.textContent = nivel2 ? 'Preparando el Desierto Nocturno…' : 'Preparando el bosque…';
    let M; try { M = await cargar(heroe, p => { barra.style.width = Math.round(p * 100) + '%'; }); } catch (e) { msg.textContent = 'No se pudo cargar: ' + e.message; return; }
    root.querySelector('#n1Carga').remove();
    Ruta.config.soloListos = true;
    const plan = o.plan || Ruta.nuevoPlan(o.semilla);
    if (!plan.jugados.length) Ruta.elegir(plan, 'bosque');
    const op = nivel2
      ? { params: { semilla: o.semilla || plan.semilla, dificultad: 3, preguntas: 16, tablas: [4, 5, 6], tema: 'desierto-noche', enemySpeed: 1.35, variante: 'A' } }
      : plan.opciones.find(x => x.acto === 'bosque') || plan.ultimo;
    const maestria = Acertijos.crearMaestria(o.perfil && o.perfil.maestria ? o.perfil.maestria : {});
    const N = GenNivel.generar(Object.assign({}, op.params, { preguntas: 16, templo: !nivel2, retos: !nivel2 }), maestria);
    if (nivel2) N.enem.forEach(e => { if (e.vx) e.vx *= op.params.enemySpeed; if (e.kind === 'ninjaAtk') e.chargeSpeed = 620; });
    const visto = Object.assign({}, o.perfil && o.perfil.tutoriales);
    S = {
      heroeId: heroe, nivel2, M, plan, params: op.params, N, maestria, perfil: o.perfil || null, onSalir: o.onSalir || null, onSiguiente: o.onSiguiente || null,
      movil: (o.dispositivo ? o.dispositivo === 'movil' : esMovilAuto()) || /[?&]movil=1/.test(location.search),
      h: { x: N.inicio.x, y: G, vx: 0, vy: 0, w: Math.round(34 * ESC_CAJA), h: Math.round(92 * ESC_CAJA), dir: 1, suelo: true, coyote: 0, buffer: 0, inv: 0, atk: 0, atkCd: 0, shCd: 0, kunaiT: 0, vida: 5, muerto: 0, aturdido: 0, pisando: null, anim: 0, lento: 0 },
      cam: 0, t: 0, tiempo: 0, vidaMax: 5, seguro: { x: N.inicio.x, y: G }, resp: { x: N.inicio.x, y: G },
      shur: [], kfx: [], part: [], hojas: [], textos: [], enemigos: N.enem, items: N.items.map(i => Object.assign({ tomado: false }, i)), est: N.est, ckp: N.ckp,
      pergaminos: 0, aciertos: 0, errores: 0, limpios: 0, pausa: false, fin: null, aviso: { t: 4, s: nivel2 ? 'DESIERTO NOCTURNO' : 'BOSQUE DE BAMBÚ' }, estSel: null, shake: 0, flash: 0,
      alto: 100 * ESC_HEROE / (M.idle[0].h || 200), flechas: [], luz: 330, osc: 0, mezcla: 0, zonaVista: 'bosque', apunta: null, tutoVisto: visto, tip: null, tipT: 0, movido: 0, saltos: 0, tajos: 0, rebotes: 0, tiros: 0, eligiendo: false, hab: null,
      mod: { g: 1, gc: 1, jv: 1, ag: 1, fr: 1, vv: 0, noche: 0 }, dir: null   // mod: gravedad, tope de caída, salto, agarre/fricción del suelo, viento y noche (los mueve el director)
    };
    N.plat.forEach(p => { p.X = p.x; p.Y = p.y; p.dX = 0; p.dY = 0; });
    for (let i = 0; i < 26; i++) S.hojas.push({ x: Math.random() * W, y: Math.random() * H, v: 20 + Math.random() * 30, r: Math.random() * 6, s: 5 + Math.random() * 6 });
    oc = document.createElement('canvas'); oc.width = W + 120; oc.height = H + 700; ox = oc.getContext('2d');   // con margen: la cámara vertical desplaza el mundo
    if (S.movil) crearTactil();
    if (window.N1amb) N1amb.reiniciar(); if (window.N1vida) N1vida.reiniciar(); if (window.N1atm) N1atm.reiniciar();
    if (window.N1hab) N1hab.iniciar(S, o);   // cada jugador usa los poderes que se ganó (se guardan en su perfil); ya no se regalan en el desierto
    if (window.N1dir && !nivel2) N1dir.iniciar(S, o);
    if (window.N1guia) { try { N1guia.iniciar(S); } catch (e) {} }   // guía visual de los primeros minutos (guia.js)
    if (window.N1exp) { try { N1exp.iniciar(S); } catch (e) {} }   // Sumire con antorcha, empuje y expresiones (expresion-sakura.js); si falla, se dibuja la Sumire de siempre
    window.addEventListener('keydown', onKey, true); window.addEventListener('keyup', onKeyUp, true); window.addEventListener('resize', ajustar);
    cv.addEventListener('pointerdown', onPointer);
    ajustar(); last = performance.now(); acc = 0; raf = requestAnimationFrame(bucle);
  }
  function cerrar(silencioso) {
    if (S && window.N1hab) N1hab.guardar();
    cancelAnimationFrame(raf); raf = 0;
    window.removeEventListener('keydown', onKey, true); window.removeEventListener('keyup', onKeyUp, true); window.removeEventListener('resize', ajustar);
    if (root) root.remove(); root = null; Object.keys(keys).forEach(k => delete keys[k]);
    const cb = S && S.onSalir; S = null; core.cartaEmpujada = core.vientoUsado = core.emboscadaActiva = core.rocaActiva = core.jefeActivo = false; if (!silencioso && cb) cb();
  }

  // ============ pantalla ============
  const CSS = `
#n1Root{position:fixed;inset:0;z-index:90000;background:#0a0618;display:flex;align-items:center;justify-content:center;overflow:hidden;font-family:var(--nj-font-display);color:#fff;touch-action:none;user-select:none}
#n1Root canvas{display:block;background:#000}
#n1Carga{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:radial-gradient(ellipse at 50% 35%,#3a1a6e,#0a0618);z-index:3}
#n1Carga .t{color:#FFC93C;font-size:clamp(12px,2.4vw,20px)}#n1Carga .b{width:min(420px,70vw);height:12px;border:2px solid #FFC93C;border-radius:8px;overflow:hidden}
#n1Barra{height:100%;width:0;background:linear-gradient(90deg,#ff4d9d,#ffc93c);transition:width .15s}#n1Msg{font-size:9px;color:#c9b8ff}
.n1Panel{position:absolute;inset:0;z-index:4;display:flex;align-items:center;justify-content:center;background:rgba(8,3,24,.82);padding:10px;overflow:auto}
.n1Card{width:min(820px,96vw);background:linear-gradient(180deg,#2a1257,#120833);border:2px solid #FFC93C;border-radius:14px;padding:clamp(14px,2.6vw,26px);box-shadow:0 0 40px rgba(255,201,60,.25)}
.n1Card h2{margin:0 0 8px;color:#FFC93C;font-size:clamp(13px,2.4vw,19px);text-align:center;text-shadow:0 2px 0 #7a3a00}
.n1Card p{font-size:clamp(13px,2vw,16px);line-height:1.9;color:#d9ccff;text-align:center;margin:6px 0}
.n1Stats{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin:12px 0}
.n1Stats div{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.2);border-radius:8px;padding:8px 10px;font-size:clamp(8px,1.4vw,10px);text-align:center;line-height:1.8}
.n1Stats b{display:block;color:#FFE27A;font-size:clamp(12px,2vw,16px)}
.n1Opc{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:14px 0}
.n1Op{cursor:pointer;font-family:inherit;text-align:left;color:#fff;background:rgba(255,255,255,.06);border:2px solid rgba(255,255,255,.25);border-radius:12px;padding:12px;font-size:clamp(13px,2vw,16px);line-height:1.9}
.n1Op:hover,.n1Op:focus{border-color:#FFC93C;background:rgba(255,201,60,.14);outline:none}.n1Op h3{margin:0 0 6px;color:#FFE27A;font-size:clamp(16px,2.4vw,20px)}
.n1Btn{font-family:inherit;cursor:pointer;border:0;border-radius:8px;padding:11px 15px;font-size:clamp(13px,2vw,15px);color:#1a0a33;background:linear-gradient(180deg,#FFE27A,#FFB300);box-shadow:0 3px 0 #8a5a00}
.n1Btn.sec{background:rgba(255,255,255,.14);color:#fff;box-shadow:0 3px 0 rgba(0,0,0,.4)}.n1Fila{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:12px}
.n1Tac{position:absolute;z-index:5;display:flex;gap:10px;bottom:14px;touch-action:none;user-select:none;-webkit-user-select:none}
.n1Tac button{width:clamp(54px,12vw,84px);height:clamp(54px,12vw,84px);border-radius:50%;border:2px solid rgba(255,255,255,.6);background:rgba(255,255,255,.18);color:#fff;font-size:clamp(16px,4vw,26px);touch-action:none;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}\n.n1Tac button.on{transform:scale(1.1);background:rgba(255,255,255,.42)}\n.n1Tac button.n1Salto{width:clamp(66px,15vw,100px);height:clamp(66px,15vw,100px);border-color:#9dffc2;background:rgba(80,230,140,.28)}`;
  function crearPantalla() {
    if (!document.getElementById('n1Css')) { const s = document.createElement('style'); s.id = 'n1Css'; s.textContent = CSS; document.head.appendChild(s); }
    root = document.createElement('div'); root.id = 'n1Root';
    root.innerHTML = '<div id="n1Carga"><div class="t">LA SENDA DEL APRENDIZ NINJA</div><div class="b"><div id="n1Barra"></div></div><div id="n1Msg"></div></div>';
    cv = document.createElement('canvas'); cv.width = W; cv.height = H; root.insertBefore(cv, root.firstChild); cx = cv.getContext('2d'); core.cx = cx; document.body.appendChild(root);
    { const g = cx, guardar = g.save.bind(g), volver = g.restore.bind(g); let abiertos = 0;   // red de seguridad contra el «zoom» acumulado
      g.save = () => { abiertos++; guardar(); }; g.restore = () => { if (abiertos > 0) abiertos--; volver(); };
      g.limpiar = () => { while (abiertos > 0) g.restore(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.shadowBlur = 0; }; }
    ['keydown', 'keyup', 'keypress'].forEach(t => root.addEventListener(t, e => e.stopPropagation()));
  }
  function ajustar() { if (!cv) return; const k = Math.min(innerWidth / W, innerHeight / H); cv.style.width = Math.floor(W * k) + 'px'; cv.style.height = Math.floor(H * k) + 'px'; }
  // si quien abre el nivel no dice el dispositivo (p. ej. nivel1.html suelto), se detecta aquí: dedo sin ratón = móvil
  function esMovilAuto() {
    try {
      if (window.NinjaDevice) return NinjaDevice.esMovil();
      const mm = q => matchMedia(q).matches, toca = ('ontouchstart' in window) || (navigator.maxTouchPoints || 0) > 0;   // misma regla que engine/core/dispositivo.js
      return (mm('(pointer:coarse)') && !mm('(any-pointer:fine)')) || (/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) && toca);
    } catch (_) { return false; }
  }
  function crearTactil() {
    const izq = document.createElement('div'), der = document.createElement('div'); izq.className = der.className = 'n1Tac'; izq.style.left = '14px'; der.style.right = '14px';
    const mkBtn = (txt, clase) => { const e = document.createElement('button'); e.textContent = txt; if (clase) e.className = clase; e.addEventListener('contextmenu', ev => ev.preventDefault()); return e; };
    // Todos los botones se registran en la capa táctil común (engine/core/tactil.js): halo de tolerancia, cruceta ◀▶ deslizable,
    // multitáctil independiente, toque mínimo (un toque más corto que un cuadro no se pierde) y soltado seguro (sin teclas pegadas).
    const reg = (e, tecla, o) => {
      e.dataset.k = tecla;   // la guía visual (guia.js) usa esto para hacer latir el botón que toca
      const dn = () => { pulsar(tecla); keys[tecla] = 1; if (tecla === 'Space' && navigator.vibrate) try { navigator.vibrate(10); } catch (_) {} };
      const up = () => { if (keys[tecla]) { soltar(tecla); keys[tecla] = 0; } };
      if (window.NinjaTouch) { window.NinjaTouch.add(e, Object.assign({ id: 'n1' + tecla, clase: 'on', down: dn, up }, o)); return; }
      let pid = null;   // respaldo sin la capa común: un puntero por botón
      e.addEventListener('pointerdown', ev => { ev.preventDefault(); pid = ev.pointerId; try { e.setPointerCapture(pid); } catch (_) {} e.classList.add('on'); dn(); });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => e.addEventListener(t, ev => { if (ev.pointerId !== pid) return; pid = null; e.classList.remove('on'); up(); }));
    };
    const b = (txt, tecla, cont, clase) => { const e = mkBtn(txt, clase); reg(e, tecla, { minHold: tecla === 'Space' ? 0 : 34 }); cont.appendChild(e); };
    const cruceta = cont => { const bi = mkBtn('◀'), bd = mkBtn('▶'); reg(bi, 'ArrowLeft', { grupo: 'dir', tol: .7, minHold: 40 }); reg(bd, 'ArrowRight', { grupo: 'dir', tol: .7, minHold: 40 }); cont.appendChild(bi); cont.appendChild(bd); };
    cruceta(izq); b('💬', 'KeyE', der); b('🗡', 'KeyC', der); b('✦', 'KeyF', der); b('⤒', 'Space', der, 'n1Salto'); root.appendChild(izq); root.appendChild(der);
  }

  // ============ entrada ============
  const CTRL = ['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyF', 'KeyC', 'KeyJ', 'KeyK', 'KeyZ', 'KeyX', 'ShiftLeft', 'ShiftRight', 'KeyV', 'KeyL', 'KeyG', 'KeyE'];
  /* Sakura despertando enojada (expresion-sakura.js): ~1,6 s quieta, sin moverse ni saltar */
  const quieta = () => !!(window.N1exp && N1exp.congelada(S));
  const izq = () => !quieta() && (keys.ArrowLeft || keys.KeyA), der = () => !quieta() && (keys.ArrowRight || keys.KeyD), salto = () => !quieta() && (keys.Space || keys.ArrowUp || keys.KeyW);
  const esF = c => c === 'KeyF' || c === 'KeyK' || c === 'KeyX';
  function pulsar(code) {
    if (!S) return;
    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') S.h.buffer = S.movil ? .16 : .12;
    if (window.N1hab && !S.eligiendo) N1hab.pulsar(code);   // dash, gancho
    if (esF(code) && !S.fin && !S.pausa && !S.eligiendo) empezarApuntar();
    if (code === 'KeyE' && !S.fin && !S.pausa && !S.eligiendo) { if (window.N1amb && N1amb.interactuar && N1amb.interactuar()) return; N1elem.interactuar(); }
    if (S.apunta && (code === 'ArrowLeft' || code === 'KeyA')) cambiarObjetivo(-1);
    if (S.apunta && (code === 'ArrowRight' || code === 'KeyD')) cambiarObjetivo(1);
  }
  function soltar(code) { if (!S) return; if (window.N1hab) N1hab.soltar(code); if (esF(code)) lanzar(); }
  core.pulsar = pulsar; core.soltar = soltar;
  function onKey(e) {
    if (!S) return;
    if (S.eligiendo) { e.preventDefault(); e.stopImmediatePropagation(); if (window.N1ret && N1ret.activo()) N1ret.tecla(e); else if (window.N1hab) N1hab.tecla(e); return; }
    if (e.code === 'KeyM' && window.NJAudio) { alternarSonido(); e.stopImmediatePropagation(); return; }   // M: silencio global
    if (CTRL.indexOf(e.code) >= 0) e.preventDefault();
    if (e.code === 'Escape' || e.code === 'KeyP') { if (S.apunta) { S.apunta = null; } else if (!S.fin) S.pausa = !S.pausa; return; }
    if (S.pausa && e.code === 'KeyU' && window.N1hab) { N1hab.abrirDojo(); return; }
    if (S.pausa && e.code === 'KeyR') { const o2 = { heroe: S.heroeId, dispositivo: S.movil ? 'movil' : 'pc', perfil: S.perfil && window.Perfiles ? Perfiles.obtener(S.perfil.id) : null, onSalir: S.onSalir, onSiguiente: S.onSiguiente, nivel2: S.nivel2 }; iniciar(o2); return; }
    if (S.pausa && e.code === 'KeyQ') { cerrar(); return; }
    if (!keys[e.code]) pulsar(e.code); keys[e.code] = 1; e.stopImmediatePropagation();
  }
  function onKeyUp(e) { if (!S) return; if (keys[e.code]) soltar(e.code); keys[e.code] = 0; if (CTRL.indexOf(e.code) >= 0) { e.preventDefault(); e.stopImmediatePropagation(); } }
  const ICONO_SONIDO = { x: W / 2 - 24, y: 8, w: 48, h: 46 };   // icono sonido arriba al centro (se dibuja en hud())
  const BTN_PAUSA = { x: W - 68, y: 8, w: 56, h: 46 };
  function alternarSonido() { const mudo = NJAudio.alternar(); S.aviso = { t: 1.4, s: mudo ? 'SONIDO APAGADO' : 'SONIDO ACTIVADO' }; }
  function pausaBotones() {
    const bw = 260, bh = 52, x = W / 2 - bw / 2, y0 = H / 2 + 10;
    return [
      { x, y: y0, w: bw, h: bh, t: 'SEGUIR', fn: () => { S.pausa = false; } },
      { x, y: y0 + 64, w: bw, h: bh, t: 'REINTENTAR', fn: () => { const o2 = { heroe: S.heroeId, dispositivo: S.movil ? 'movil' : 'pc', perfil: S.perfil && window.Perfiles ? Perfiles.obtener(S.perfil.id) : null, onSalir: S.onSalir, onSiguiente: S.onSiguiente, nivel2: S.nivel2 }; iniciar(o2); } },
      { x, y: y0 + 128, w: bw, h: bh, t: 'SALIR AL MENU', fn: () => cerrar() }
    ];
  }
  function tocarPausa(x, y) { for (const b of pausaBotones()) { if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { b.fn(); return true; } } return false; }
  function onPointer(e) {   // toque/clic: pausa, icono sonido, o objetivo
    if (S && cv) { const r0 = cv.getBoundingClientRect(), x0 = (e.clientX - r0.left) * W / r0.width, y0 = (e.clientY - r0.top) * H / r0.height;
      if (window.NJAudio) { const I = ICONO_SONIDO; if (x0 >= I.x && x0 <= I.x + I.w && y0 >= I.y && y0 <= I.y + I.h) { alternarSonido(); return; } }
      const P = BTN_PAUSA; if (!S.eligiendo && !S.fin && x0 >= P.x && x0 <= P.x + P.w && y0 >= P.y && y0 <= P.y + P.h) { S.pausa = !S.pausa; return; }
      if (S.pausa && tocarPausa(x0, y0)) return;
    }
    if (!S || S.fin || S.pausa || S.eligiendo) return; const r = cv.getBoundingClientRect(), sp = { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }, q = window.N1persp ? N1persp.inv(sp.x, sp.y) : sp, pm = window.N1cam ? N1cam.mundo(q.x, q.y) : q, px = pm.x + S.cam, py = pm.y;   // N1cam.mundo deshace el zoom y el desplazamiento de la cámara
    const est = S.estSel; if (!est) return; const lst = objetivos(est);
    let mejor = null, d = 70; lst.forEach(o => { const dd = Math.hypot(o.x - px, o.y - py); if (dd < d) { d = dd; mejor = o; } }); if (mejor) disparar(mejor, est);
  }

  // ============ efectos y daño ============
  const texto = (x, y, s, col) => S.textos.push({ x, y, s, col: col || '#fff', t: 1.1 });
  const chispas = (x, y, n, col) => { for (let i = 0; i < n; i++) S.part.push({ x, y, vx: (Math.random() - .5) * 300, vy: -Math.random() * 300 - 40, t: .5 + Math.random() * .4, col: col || '#ffd54a', r: 2 + Math.random() * 3 }); };
  function danio(razon, kx, cuanto) {
    const h = S.h; if (h.inv > 0 || h.muerto > 0) return; if (window.N1hab && N1hab.invulnerable()) return; cuanto = cuanto || 1;
    if (window.N1hab) N1hab.alDanio();
    if (window.N1dir) N1dir.alDanio();
    if (window.N1sfx) N1sfx.danio();
    h.vida -= cuanto; h.inv = 1.4; h.aturdido = .28; h.vy = -420; h.vx = (kx || -h.dir) * 260; h.suelo = false; S.shake = .25; S.flash = .2; S.apunta = null;
    texto(h.x, h.y - 145, '-' + cuanto + ' ♥', '#ff6b6b'); chispas(h.x, h.y - 50, 10, '#ff6b6b'); if (h.vida <= 0) h.muerto = 1.2;
  }
  function reaparecer() {
    const h = S.h; if (h.vida <= 0) { if (window.N1dir) N1dir.alMuerte(); h.vida = 3; S.aviso = { t: 2.5, s: 'VUELVES AL ÚLTIMO PUNTO DE CONTROL' }; h.x = S.resp.x; } else h.x = S.seguro.x;
    h.y = G - 400; h.vy = 0; h.vx = 0; h.inv = 1.6; h.muerto = 0; h.suelo = false; S.cam = clamp(h.x - 440, 0, S.N.ancho - W); S.apunta = null;
    if (window.N1hab) N1hab.alReaparecer();
    if (window.N1dir) N1dir.alReaparecer();
    N1elem.alReaparecer();
  }
  Object.assign(core, { texto, chispas, danio });

  // ============ plataformas ============
  function actualizarPlataformas(dt) {
    S.N.plat.forEach(p => {
      const ox = p.X, oy = p.Y;
      if (p.mov) { const f = Math.sin(S.t * p.mov.v + p.mov.f * 2); p.X = p.x + f * p.mov.rx; p.Y = p.y + f * p.mov.ry; } else { p.X = p.x; p.Y = p.y; }
      if (p.estado === 'cruje') { p.t -= dt; if (p.t <= 0) { p.estado = 'caida'; p.vy = 0; p.reset = 3.2; } }
      if (p.estado === 'caida') { p.vy += 1500 * dt; p.cy = (p.cy || 0) + p.vy * dt; if (p.fragil) { p.reset -= dt; if (p.reset <= 0 && Math.abs(S.h.x - p.x) > 260) { p.estado = 'firme'; p.cy = 0; } } }
      p.dX = p.X - ox; p.dY = p.Y - oy;
      if (formaDe(p)) {   // estructura con peso (puente): se hunde donde pisa el héroe, se sacude al aterrizar y rebota al irse
        const h = S.h, sg = p.sag || (p.sag = N1col.nuevo()), sobre = !!(h.suelo && h.pisando && h.pisando.tipo === 'plat' && h.pisando.p === p && h.muerto <= 0);
        if (sg.sobre && !sobre && !h.suelo && h.vy < -150) N1col.despegue(sg);
        N1col.paso(sg, dt, { sobre, u: (h.x - p.X) / p.w, anda: Math.abs(h.vx) > 40, t: S.t }); sg.sobre = sobre;
      }
    });
  }
  const platY = p => p.Y + (p.cy || 0);

  // ============ forma del piso de las estructuras ============
  // Las plataformas planas siguen usando su línea horizontal. El puente de cuerda usa el perfil REAL de su dibujo (colgante.js): el héroe
  // sube y baja con las tablas, y el puente se hunde con su peso. formaDe(p) devuelve null para todo lo que no tenga perfil.
  const FORMA_IMG = { puente: 'puente' }, formaCache = new WeakMap();
  function formaImg(im) {
    if (formaCache.has(im)) return formaCache.get(im);
    let pf = null;
    try {
      const w = Math.min(240, im.width), h = Math.round(im.height * w / im.width), c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d'); x.drawImage(im, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data, a = new Uint8Array(w * h);
      for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3];
      pf = N1col.perfilDesdeAlfa(a, w, h);
    } catch (e) { console.warn('[Nivel1] perfil del puente', e); }
    formaCache.set(im, pf); return pf;
  }
  function formaDe(p) {
    if (p._pf !== undefined) return p._pf;
    const k = FORMA_IMG[p.tipo]; if (!window.N1col || !k) return (p._pf = null);
    const im = img[k]; if (!im || !im.width) return null;            // la imagen aún no carga: se vuelve a intentar
    p._pf = formaImg(im); p._hh = im.height * p.w / im.width; return p._pf;
  }
  /* y del piso de la plataforma p en la posición x del mundo */
  function alturaPlat(p, x) {
    const base = platY(p), pf = formaDe(p); if (!pf) return base;
    const u = clamp((x - p.X) / p.w, 0, 1);
    return base + N1col.caida(pf, u, p._hh) + (p.sag ? N1col.desplaza(p.sag, u) : 0);
  }
  /* pendiente del piso (dy/dx) en x: positiva = baja hacia la derecha */
  const pendiente = (p, x) => (alturaPlat(p, x + 12) - alturaPlat(p, x - 12)) / 24;
  core.alturaPlat = alturaPlat;

  // ============ simulación ============
  function bucle(now) {
    raf = requestAnimationFrame(bucle); if (!S) return;
    acc += Math.min(0.1, (now - last) / 1000); last = now;
    let n = 0; while (acc >= DT && n++ < 6) { if (!S.pausa && !S.fin && !S.eligiendo && !(window.N1mej && N1mej.congela(S, DT))) paso(DT * (S.apunta ? .3 : 1) * (window.N1cam ? N1cam.escala() : 1)); acc -= DT; }
    dibujar();
  }
  const muroSolido = m => !(m.abierta || m.roto);
  core.muroSolido = muroSolido;
  const hayEnemigoCerca = () => S.enemigos.some(e => e.vivo && e.kind !== 'oni' && Math.abs(e.x - S.h.x) < 260);

  function paso(dt) {
    const h = S.h, N = S.N; S.t += dt; S.tiempo += dt;
    if (S.aviso && S.aviso.t > 0) S.aviso.t -= dt;
    h.inv = Math.max(0, h.inv - dt); h.aturdido = Math.max(0, h.aturdido - dt); h.atkCd = Math.max(0, h.atkCd - dt); h.shCd = Math.max(0, h.shCd - dt); h.kunaiT = Math.max(0, h.kunaiT - dt); h.atk = Math.max(0, h.atk - dt);
    h.saltoT = (h.saltoT || 0) + dt; h.buffer = Math.max(0, h.buffer - dt); h.coyote = Math.max(0, h.coyote - dt); h.lento = Math.max(0, h.lento - dt); S.shake = Math.max(0, S.shake - dt); S.flash = Math.max(0, S.flash - dt);
    if (h.muerto > 0) { h.muerto -= dt; h.vy += 2300 * dt; h.y += h.vy * dt; if (h.muerto <= 0) reaparecer(); return; }
    if (window.N1dir) N1dir.paso(dt);   // observa al jugador, sortea eventos y fija S.mod
    actualizarPlataformas(dt);
    if (h.pisando && h.pisando.tipo === 'plat' && h.suelo) { h.x += h.pisando.p.dX; h.y = alturaPlat(h.pisando.p, h.x); }

    const dirIn = S.apunta ? 0 : (der() ? 1 : 0) - (izq() ? 1 : 0);
    const hab = window.N1hab ? N1hab.antes(dt, dirIn) : { skipMove: false, skipGrav: false, tope: 0 };   // dash, pared, doble salto, planeo, gancho
    if (h.aturdido <= 0) {
      const tope = hab.tope || (h.lento > 0 ? 120 : (h.empuja ? 150 : 340)), a = h.suelo ? 3400 * S.mod.ag : 2300;
      if (hab.skipMove) { /* la habilidad manda sobre la velocidad horizontal */ } else if (dirIn) { h.vx += clamp(dirIn * tope + S.mod.vv - h.vx, -a * dt, a * dt); h.dir = dirIn; } else { const fr = 3000 * dt * (h.suelo ? S.mod.fr : 1); h.vx += clamp(S.mod.vv - h.vx, -fr, fr) * (h.suelo ? 1 : .4); }
      if (h.buffer > 0 && (h.suelo || h.coyote > 0) && !S.apunta) { h.vy = -900 * S.mod.jv; h.suelo = false; h.coyote = 0; h.buffer = 0; h.cortado = false; h.saltoT = 0; S.saltos++; if (window.N1sfx) N1sfx.salto(); chispas(h.x, h.y, 4, '#c8b48a'); }
      if (!salto() && h.vy < -330 && !h.cortado && (!S.movil || h.saltoT >= SALTO_MIN_MOVIL)) { h.vy *= S.movil ? SALTO_CORTE_MOVIL : SALTO_CORTE_PC; h.cortado = true; }
      if ((keys.KeyC || keys.KeyJ || keys.KeyZ) && h.atkCd <= 0 && !S.apunta) { h.atk = .28; h.atkCd = .38; h.tajoUsado = false; S.tajos++; if (window.N1hab) N1hab.alTajo(); }
    }
    h.empuja = false; if (!hab.skipGrav) h.vy = Math.min(1250 * S.mod.gc, h.vy + 2300 * S.mod.g * dt);
    if (window.N1hab) N1hab.despuesGravedad(dt);

    h.x += h.vx * dt; h.x = clamp(h.x, 20, N.ancho - 20); if (Math.abs(h.vx) > 40) S.movido += Math.abs(h.vx) * dt;
    resolverHorizontal();
    const antesY = h.y; h.y += h.vy * dt; let apoyo = null;
    if (h.vy >= 0) {
      for (const s of N.suelo) if (h.x >= s.x0 - 8 && h.x <= s.x1 + 8 && antesY <= G + 6 && h.y >= G) { apoyo = { y: G, tipo: 'suelo', s }; break; }
      for (const p of N.plat) { if (p.estado === 'caida') continue; const top = alturaPlat(p, h.x); if (h.x + h.w / 2 > p.X + 6 && h.x - h.w / 2 < p.X + p.w - 6) { const pega = p._pf && h.suelo && h.pisando && h.pisando.p === p && h.y < top && top - h.y <= 22;   /* bajando por la curva del puente: se queda pegada al piso, no "vuela" */
        if ((antesY <= top + 8 && h.y >= top) || pega) { if (!apoyo || top < apoyo.y) apoyo = { y: top, tipo: 'plat', p }; } } }
      for (const m of N.muros) { if (!muroSolido(m)) continue; if (h.x + h.w / 2 > m.x + 4 && h.x - h.w / 2 < m.x + m.w - 4 && antesY <= m.y + 8 && h.y >= m.y) { if (!apoyo || m.y < apoyo.y) apoyo = { y: m.y, tipo: 'muro', m }; } }
      N1elem.apoyos(h, antesY, (top, ref) => { if (!apoyo || top < apoyo.y) apoyo = { y: top, tipo: 'elem', ref }; });
    } else { for (const m of N.muros) { if (muroSolido(m) && h.x + h.w / 2 > m.x && h.x - h.w / 2 < m.x + m.w && antesY - h.h >= m.y + m.h - 4 && h.y - h.h < m.y + m.h) { h.y = m.y + m.h + h.h; h.vy = 80; } } }
    for (const t of N.tambores) {
      t.cd = Math.max(0, (t.cd || 0) - dt); t.rebote = Math.max(0, (t.rebote || 0) - dt); const top = t.y - 52;
      if (t.cd <= 0 && Math.abs(h.x - t.x) < 60 && h.y >= top && h.y <= t.y + 12 && h.vy >= 0) { h.y = top; h.vy = -1320 * S.mod.jv; h.suelo = false; t.rebote = .3; t.cd = .35; if (window.N1sfx) N1sfx.rebote(); S.rebotes++; chispas(t.x, top, 10, t.hongo ? '#7ff' : '#ffe27a'); texto(t.x, top - 40, t.hongo ? '¡BOING!' : '¡BOOM!', '#ffe27a'); apoyo = null; }
    }
    const estaba = h.suelo, vyPre = h.vy;
    if (apoyo) {
      if (!estaba && h.vy > 500) chispas(h.x, apoyo.y, 5, '#c8b48a');
      h.y = apoyo.y; h.vy = 0; h.suelo = true; h.coyote = S.movil ? .14 : .1; h.pisando = apoyo;
      if (apoyo.tipo === 'suelo' && h.x > apoyo.s.x0 + 70 && h.x < apoyo.s.x1 - 70 && !hayEnemigoCerca()) S.seguro = { x: h.x, y: G };
      if (apoyo.tipo === 'plat') { const p = apoyo.p; if (!estaba && p.sag) N1col.golpe(p.sag, vyPre, (h.x - p.X) / p.w); if (p.tipo === 'piedra_num') pisarPiedra(p); if (p.fragil && p.estado === 'firme') { p.estado = 'cruje'; p.t = .4; } }
    } else { if (h.suelo && h.vy >= 0) h.coyote = S.movil ? .14 : .1; h.suelo = false; h.pisando = null; }
    { let ob = 0; if (h.suelo && h.pisando && h.pisando.tipo === 'plat' && h.pisando.p._pf) ob = clamp(Math.atan(pendiente(h.pisando.p, h.x)) * .9, -.42, .42);   // el cuerpo sigue la inclinación de las tablas
      h.incl = (h.incl || 0) + (ob - (h.incl || 0)) * Math.min(1, dt * 14); if (Math.abs(h.incl) < .002) h.incl = 0; }
    if (window.FisicaVisual) { if (!S.fv) S.fv = FisicaVisual.nuevo(); const ev = FisicaVisual.paso(S.fv, dt, { suelo: h.suelo, vy: h.vy, vyImpacto: vyPre, vx: h.vx, vmax: 340, vref: 1000 }); if (ev && ev.tipo === 'aterriza' && ev.f > .3 && window.N1sfx) N1sfx.aterriza(ev.f); if (ev && ev.tipo === 'aterriza' && ev.f > .45) chispas(h.x, h.y, 3 + Math.round(5 * ev.f), '#c8b48a'); else if (ev && ev.tipo === 'despega') chispas(h.x, h.y, 3, '#c8b48a'); }
    if (h.suelo && S.dirPrev && h.dir !== S.dirPrev) chispas(h.x, h.y, 5, '#c8b48a'); S.dirPrev = h.dir;   // polvo al frenar y girar
    S.polvoT = (S.polvoT || 0) - dt; if (S.polvoT <= 0 && h.suelo && Math.abs(h.vx) > 150 && h.aturdido <= 0) { S.polvoT = .11; S.part.push({ x: h.x - h.dir * 16, y: h.y - 2, vx: -h.dir * (20 + Math.random() * 50), vy: -(25 + Math.random() * 60), t: .22 + Math.random() * .22, col: S.nivel2 ? '#e0c08a' : S.mezcla > .5 ? '#8fa3b8' : '#c8b48a', r: 2 + Math.random() * 2.5 }); }
    if (h.y > H + 160) { if (h.vida > 1) { h.vida--; texto(h.x, 300, '-1 ♥', '#ff6b6b'); S.shake = .3; reaparecer(); } else { h.vida = 0; h.muerto = .4; } return; }

    const hb = rect(h.x - h.w / 2 + 4, h.y - h.h, h.w - 8, h.h - 4); S.hb = hb;
    N.haz.forEach(z => { if (cruza(hb, rect(z.x + 6, z.y + 8, z.w - 12, z.h))) danio('kunai', h.x < z.x + z.w / 2 ? -1 : 1); });
    S.tajo = h.atk > .06 ? (window.N1hab ? N1hab.rectTajo(h, rect(h.dir > 0 ? h.x - 13 : h.x - 162, h.y - 190, 175, 200)) : rect(h.dir > 0 ? h.x - 13 : h.x - 162, h.y - 190, 175, 200)) : null; if (S.tajo) S.tajo.usado = !!h.tajoUsado;
    if (window.N1hab) N1hab.despuesTajo();

    S.shur.forEach(s => {
      s.t -= dt; s.a += dt * 20;
      if (s.obj) { const dx = s.obj.x - s.x, dy = s.obj.y - s.y, d = Math.hypot(dx, dy) || 1; s.dx = dx / d; s.dy = dy / d; s.x += dx / d * 980 * dt; s.y += dy / d * 980 * dt; if (d < 40) { s.t = 0; golpearObjetivo(s.est, s.obj, 'shuriken'); } } else s.x += s.vx * dt;
    });
    S.shur = S.shur.filter(s => {
      const vivo = s.t > 0 && s.x > S.cam - 120 && s.x < S.cam + W + 120;
      if (!vivo && s.kunai && s.t <= 0 && (s.golpe || s.obj)) S.kfx.push({ x: s.x, y: s.y, dx: s.dx, dy: s.dy, t: 0 });   // destello de impacto con pétalos
      return vivo;
    });
    S.kfx.forEach(f => { f.t += dt; }); S.kfx = S.kfx.filter(f => f.t < .34);

    S.items.forEach(i => {
      if (i.tomado) return; if (!cruza(hb, rect(i.x - 28, i.y - 28, 56, 56))) return;
      if (i.tipo === 'onigiri') { if (h.vida >= S.vidaMax) return; h.vida = Math.min(S.vidaMax, h.vida + 1); texto(i.x, i.y - 30, '+1 ♥', '#7dff9a'); }
      else if (i.tipo === 'frasco') { S.luz = 330; S.aviso = { t: 1.8, s: '¡LUZ RECARGADA!' }; texto(i.x, i.y - 30, '🔥 +LUZ', '#ffd54a'); }
      else if (i.tipo === 'corazon') { S.vidaMax = Math.min(7, S.vidaMax + 1); h.vida = S.vidaMax; S.aviso = { t: 2.4, s: '¡UN CORAZÓN MÁS!' }; texto(i.x, i.y - 30, '+1 ♥ máx.', '#7dff9a'); chispas(i.x, i.y, 22, '#5eff9a'); }
      else if (i.tipo === 'llave') { N.muros.forEach(q => { if (q.id === i.id) q.abierta = true; }); S.aviso = { t: 2.2, s: '¡LLAVE! SE ABRE LA REJA' }; texto(i.x, i.y - 30, '🔑', '#ffe27a'); chispas(i.x, i.y, 22, '#ffe27a'); }
      else { S.pergaminos++; texto(i.x, i.y - 30, '+1 📜', '#ffe27a'); }
      i.tomado = true; chispas(i.x, i.y, 8, '#ffe27a');
    });
    S.ckp.forEach(c => { if (!c.activo && Math.abs(h.x - c.x) < 70 && h.y >= G - 4) { c.activo = true; S.resp = { x: c.x, y: G }; S.seguro = { x: c.x, y: G }; h.vida = Math.min(S.vidaMax, h.vida + 2); S.luz = 250; S.aviso = { t: 2.2, s: 'PUNTO DE CONTROL · +2 ♥' }; chispas(c.x, G - 120, 24, '#ffd54a'); } });

    N1elem.paso(dt, hb); estaciones(); if (window.N1amb) N1amb.paso(dt); if (window.N1vida) N1vida.paso(dt); if (window.N1toq) N1toq.paso(dt); if (window.N1atm) { try { N1atm.paso(dt); } catch (e) {} } if (window.N1exp) { try { N1exp.paso(S, dt); } catch (e) {} }

    const cuevaX = N.cueva.x + 120, temploX = N.templo ? N.templo.x + 120 : 1e9, alC = S.nivel2 ? 0 : clamp((h.x - cuevaX) / 360, 0, 1) * (1 - clamp((h.x - temploX) / 360, 0, 1));   // el Templo está al aire libre: vuelve la luz
    S.mezcla += (alC - S.mezcla) * Math.min(1, dt * 3); S.osc = Math.max(S.mezcla, S.mod.noche);
    if (!S.nivel2 && S.zonaVista === 'bosque' && h.x > cuevaX + 100) { S.zonaVista = 'cueva'; S.aviso = { t: 3.5, s: 'CUEVA DE LAS LUCIÉRNAGAS' }; S.luz = 250; }
    if (!S.nivel2 && S.zonaVista === 'cueva' && N.templo && h.x > temploX + 100) { S.zonaVista = 'templo'; S.aviso = { t: 3.8, s: 'TEMPLO DE LOS MECANISMOS' }; S.luz = 330; }
    if (S.osc > .3) S.luz = Math.max(130, S.luz - 1.4 * dt);
    if (Math.abs(h.x - N.meta.x) < 80 && h.y >= G - 4) { if (S.est.every(e => e.resuelta)) terminar(); else if (!(S.avisoMeta > 0)) { S.aviso = { t: 2.5, s: 'TE FALTAN PREGUNTAS POR RESOLVER' }; S.avisoMeta = 3; } }
    if (S.avisoMeta > 0) S.avisoMeta -= dt;

    const obj = clamp(h.x - 430 + (window.N1cam ? N1cam.adelanto(h, dt) : h.dir * 70), 0, N.ancho - W); S.cam += (obj - S.cam) * Math.min(1, dt * 5);
    S.part.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 900 * dt; p.t -= dt; }); S.part = S.part.filter(p => p.t > 0);
    S.textos.forEach(t => { t.y -= 40 * dt; t.t -= dt; }); S.textos = S.textos.filter(t => t.t > 0);
    S.hojas.forEach(l => { const wv = window.N1amb ? N1amb.viento(S.cam + l.x, S.t) : 0; l.x -= (l.v + wv * 70) * dt; l.y += l.v * .5 * dt * (1 - .25 * Math.min(wv, 1)); l.r += dt * (1 + wv); if (l.x < -10 || l.y > H + 10) { l.x = W + 10; l.y = Math.random() * H * .6; } });
    S.estSel = null; S.est.forEach(e => { if (!e.resuelta && h.x > e.x0 - 260 && h.x < e.x0 + e.ancho + 40) S.estSel = e; });
    tutoriales(dt);
    if (window.N1hab) N1hab.revisar();   // ¿toca elegir una habilidad nueva?
  }

  function resolverHorizontal() {
    const h = S.h, N = S.N, hb = rect(h.x - h.w / 2, h.y - h.h, h.w, h.h - 2);
    S.est.forEach(e => { if (e.puertaX !== null && !e.resuelta) { const px = e.puertaX; if (h.x + h.w / 2 > px - 12 && h.x - h.w / 2 < px + 12 && h.y > G - 480) { h.x = h.x < px ? px - 12 - h.w / 2 : px + 12 + h.w / 2; h.vx = 0; } } });
    N.muros.forEach(m => { if (!muroSolido(m)) return; if (cruza(hb, m) && h.y > m.y + 8) { h.x = (h.x < m.x + m.w / 2) ? m.x - h.w / 2 : m.x + m.w + h.w / 2; h.vx = 0; } });
    N1elem.empujes(h, hb);
  }

  // ============ acertijos en el mundo ============
  const objetivos = e => e.mecanica === 'empujar_carreta' ? [] : e.objetos.filter(o => (o.estado === 'listo' || o.estado === 'apagada') && o.valor !== undefined);
  function pista(e) {
    const r = /^(\d+)x(\d+)$/.exec(e.ac.hecho); if (!r) return 'Piensa en grupos iguales.'; const t = +r[1], b = +r[2];
    if (e.mecanica === 'antorchas') return 'Empieza por el número más pequeño y suma ' + t + ' cada vez.';
    if (e.ac.secuencia && e.ac.secuencia.length === 2) { const u = e.ac.secuencia[1]; return 'Suma ' + t + ' al último número: ' + u + ' + ' + t + ' = ?'; }
    if (e.ac.tipo === 'factor') return 'Cuenta de ' + t + ' en ' + t + ' hasta llegar a ' + (t * b) + '. ¿Cuántas veces sumaste?';
    if (e.ac.tipo === 'mitad') return '¿Qué número sumado con él mismo da ' + (t * b) + '?';
    return t + ' × ' + b + ' es sumar ' + t + ' un total de ' + b + ' veces: ' + Array(b).fill(t).join(' + ');
  }
  function resolver(e, ok, x, y) {
    if (e.resuelta) return; S.maestria.registrar(e.ac.hecho, ok);
    if (window.N1sfx) { if (ok) N1sfx.acierto(); else N1sfx.error(); }
    if (ok) {
      e.resuelta = true; S.aciertos++; if (e.errores === 0) { S.limpios++; if (window.N1hab) N1hab.aPrimera(S.limpios); } chispas(x, y, 30, '#7dff9a'); texto(x, y - 50, '¡CORRECTO!', '#7dff9a'); S.aviso = { t: 1.6, s: '¡MUY BIEN!' };
      if (e.puertaX !== null) texto(e.puertaX, G - 160, 'SE ABRE EL PASO', '#ffe27a'); S.items.push({ x, y: y - 20, tipo: 'pergamino', tomado: false });
    } else { e.errores++; S.errores++; texto(x, y - 40, '¡CASI!', '#ff8a8a'); e.pistaVisible = true; if (S.osc > .3) S.luz = Math.max(130, S.luz - 28); }
  }
  core.resolver = resolver;
  function golpearObjetivo(e, o, via) {
    if (!e || e.resuelta) return;
    if (e.mecanica === 'antorchas') {
      if (o.estado === 'encendida') return;
      if (o.idx === e.sig) { o.estado = 'encendida'; e.sig++; if (e.sig < 4 && window.N1sfx) N1sfx.paso(); chispas(o.x, o.y, 14, '#ffb84a'); texto(o.x, o.y - 50, '✓', '#7dff9a'); if (e.sig === 4) resolver(e, true, o.x, o.y); }
      else { e.objetos.forEach(q => { q.estado = 'apagada'; }); e.sig = 0; resolver(e, false, o.x, o.y); danio('antorchas', S.h.x < o.x ? -1 : 1, 1); }
      return;
    }
    if (o.estado !== 'listo') return; const ok = !!o.correcto;
    if (e.mecanica === 'encender_farol') o.estado = ok ? 'encendido' : 'apagado'; else if (e.mecanica === 'romper_bloques') o.estado = 'roto'; else o.estado = ok ? 'acertada' : 'fallada';
    chispas(o.x, o.y, 20, ok ? '#7dff9a' : '#ff8a6b'); resolver(e, ok, o.x, o.y); if (!ok) danio(e.mecanica, S.h.x < o.x ? -1 : 1, 1);
  }
  function estaciones() {
    const tajo = S.tajo; if (!tajo || tajo.usado) return; const e = S.estSel; if (!e || e.resuelta) return; const lst = objetivos(e); if (!lst.length) return;
    let mejor = null, d = 1e9; lst.forEach(o => { const bb = rect(o.x - 44, o.y - 50, 88, 100); if (cruza(tajo, bb)) { const dd = Math.abs(o.x - S.h.x); if (dd < d) { d = dd; mejor = o; } } });
    if (mejor) { tajo.usado = true; S.h.tajoUsado = true; golpearObjetivo(e, mejor, 'tajo'); }
  }
  function pisarPiedra(p) {
    const e = S.est.find(q => q.mecanica === 'piedras' && q.objetos.indexOf(p) >= 0); if (!e || e.resuelta) return;
    if (p.correcta) { if (!p.ok) { p.ok = true; resolver(e, true, p.x + p.w / 2, p.Y - 60); } }
    else if (p.estado === 'firme') { p.estado = 'cruje'; p.t = .45; if (!p.contado) { p.contado = true; resolver(e, false, p.x + p.w / 2, p.Y - 60); } }
  }
  function empezarApuntar() {
    const e = S.estSel, h = S.h; const lst = e ? objetivos(e).filter(o => Math.abs(o.x - h.x) < 900) : [];
    if (lst.length) { lst.sort((a, b) => a.x - b.x); let k = 0, d = 1e9; lst.forEach((o, i) => { const dd = Math.abs(o.x - h.x - h.dir * 150); if (dd < d) { d = dd; k = i; } }); S.apunta = { e, sel: k, lst, t: 0 }; }
    else if (h.shCd <= 0 && h.aturdido <= 0) { h.shCd = .45; h.kunaiT = .34; S.tiros++; if (window.N1sfx) N1sfx.kunai(); S.shur.push({ x: h.x + h.dir * 40, y: h.y - 58 * ESC_HEROE, vx: 760 * h.dir, vy: 0, t: 1.2, a: 0, recto: true, kunai: S.heroeId === 'sakura', n0: S.t, dx: h.dir, dy: 0 }); }
  }
  const cambiarObjetivo = d => { const a = S.apunta; if (a) a.sel = (a.sel + d + a.lst.length) % a.lst.length; };
  function disparar(o, e) { const h = S.h; h.kunaiT = .34; S.tiros++; S.shur.push({ x: h.x + h.dir * 40, y: h.y - 58 * ESC_HEROE, vx: 0, vy: 0, t: 1.5, a: 0, obj: o, est: e, kunai: S.heroeId === 'sakura', n0: S.t, dx: h.dir, dy: 0 }); }
  function lanzar() { const a = S.apunta; if (!a) return; S.apunta = null; const o = a.lst[a.sel]; if (o && (o.estado === 'listo' || o.estado === 'apagada')) { if (window.N1sfx) N1sfx.kunai(); disparar(o, a.e); } }
  Object.assign(core, { objetivos, golpearObjetivo, pisarPiedra, resolver });   // resolver: lo usan los mecanismos y el robot de pruebas

  function terminar() {
    if (S.fin) return; S.fin = { t: 0 }; if (window.N1sfx) N1sfx.victoria(); const seg = Math.round(S.tiempo);
    if (window.N1hab) N1hab.guardar();   // pergaminos acumulados y práctica de los poderes
    if (!S.nivel2) Ruta.terminarActo(S.plan, {});
    if (S.perfil && window.Perfiles) Perfiles.actualizar(S.perfil.id, p => {
      p.maestria = S.maestria.estado; p.tutoriales = S.tutoVisto;
      const progresoNivel = /** @type {Nivel1Datos & Nivel2Datos} */ (S.nivel2 ? (p.nivel2 = p.nivel2 || {}) : (p.nivel1 = p.nivel1 || {}));
      if (!S.nivel2 && window.N1ret) progresoNivel.retos = N1ret.resumen();   // retos de ingenio: resueltos, pistas, errores y segundos
    if (!S.nivel2 && window.N1extra) progresoNivel.extras = N1extra.resumen();
      progresoNivel.plan = S.plan; progresoNivel.semilla = S.plan.semilla; progresoNivel.intentos = (progresoNivel.intentos || 0) + 1; progresoNivel.completados = (progresoNivel.completados || 0) + 1;
      p.estadisticas = p.estadisticas || { aciertos: 0, errores: 0, minutos: 0 }; p.estadisticas.aciertos += S.aciertos; p.estadisticas.errores += S.errores; p.estadisticas.minutos += Math.round(seg / 6) / 10;
      p.progreso = p.progreso || { fase: 'easy', nivel: 0, puntos: 0 }; p.progreso.puntos += S.pergaminos * 10 + S.aciertos * 50;
    });
    setTimeout(pantallaFinal, 900);
  }

  // ============ tutoriales (la primera vez que aparece cada cosa) ============
  const TUTOS = [
    { id: 'mover', txt: 'Camina', teclas: ['←', '→'], ok: () => S.movido > 160, cuando: () => S.t > .8 },
    { id: 'saltar', txt: 'Salta. Si mantienes la tecla, saltas más alto', teclas: ['ESPACIO'], ok: () => S.saltos > 1, cuando: () => S.movido > 200 },
    { id: 'tajo', txt: 'Pega con tu espada', teclas: ['C'], ok: () => S.tajos > 0, cuando: () => S.enemigos.some(e => e.vivo && e.kind !== 'oni' && e.x > S.h.x && e.x - S.h.x < 520 && Math.abs(e.y - S.h.y) < 250) },
    { id: 'secreto', txt: 'Lo que brilla ✦ esconde un tesoro: ¡pégale con tu espada!', teclas: ['C'], ok: () => (S.secretos || 0) > 0, cuando: () => S.tutoVisto.tajo && window.N1amb && N1amb.cercaPremio(430) },
    { id: 'apuntar', txt: 'Para lanzar el shuriken: mantén F, elige la respuesta con ← → y suelta F', teclas: ['F'], ok: () => S.tiros > 0, cuando: () => S.estSel && objetivos(S.estSel).length && Math.abs(S.estSel.x0 + 260 - S.h.x) < 480 },
    { id: 'apuntar2', txt: 'También puedes saltar y golpear la respuesta con tu espada', teclas: ['C'], ok: () => S.tajos > 2 || S.estSel === null, cuando: () => S.tutoVisto.apuntar && S.estSel && S.estSel.errores > 0 },
    { id: 'tambor', txt: '¡Salta sobre el tambor para rebotar muy alto!', teclas: ['ESPACIO'], ok: () => S.rebotes > 0, cuando: () => S.N.tambores.some(t => Math.abs(t.x - S.h.x) < 380 && t.x > S.h.x - 60) },
    { id: 'carreta', txt: 'Camina hacia la carreta para empujarla', teclas: ['→'], ok: () => core.cartaEmpujada, cuando: () => S.N.elem.some(e => e.t === 'carreta' && Math.abs(e.x - S.h.x) < 420) },
    { id: 'palanca', txt: 'Golpea la palanca con tu espada', teclas: ['C'], ok: () => S.N.elem.some(e => e.t === 'palanca' && e.on), cuando: () => S.N.elem.some(e => e.t === 'palanca' && !e.on && Math.abs(e.x - S.h.x) < 300) },
    { id: 'viento', txt: 'Mantén ESPACIO dentro del viento para subir', teclas: ['ESPACIO'], ok: () => core.vientoUsado, cuando: () => S.N.elem.some(e => e.t === 'viento' && Math.abs(e.x + e.w / 2 - S.h.x) < 300) },
    { id: 'emb', txt: '¡Cuidado! Vence a todos los ninjas para abrir la reja', teclas: ['C', 'F'], ok: () => false, cuando: () => core.emboscadaActiva },
    { id: 'roca', txt: '¡Corre! Salta las dagas y no te detengas', teclas: ['→', 'ESPACIO'], ok: () => false, cuando: () => core.rocaActiva },
    { id: 'ritmo', txt: 'Espera y pasa cuando no haya peligro', teclas: ['⏱'], ok: () => false, cuando: () => S.N.elem.some(e => (e.t === 'kunaiR' || e.t === 'sierra') && Math.abs(e.x - S.h.x) < 420 && e.x > S.h.x - 100) },
    { id: 'oscuro', txt: 'En la cueva está oscuro. Tu antorcha alumbra. Si te equivocas, la luz se hace más chica', teclas: ['🔥'], ok: () => false, cuando: () => S.osc > .5 && S.zonaVista === 'cueva' },
    { id: 'antorchas', txt: 'Enciende las antorchas del número más pequeño al más grande', teclas: ['C', 'F'], ok: () => false, cuando: () => S.estSel && S.estSel.mecanica === 'antorchas' && S.h.x > S.estSel.x0 - 100 },
    { id: 'espejos', txt: 'Golpea el espejo con tu espada para girarlo: el rayo debe tocar el cristal con la respuesta', teclas: ['C'], ok: () => S.est.some(e => e.mecanica === 'espejos' && e.girado), cuando: () => S.estSel && S.estSel.mecanica === 'espejos' && S.h.x > S.estSel.x0 - 100 },
    { id: 'balancin', txt: 'Golpea la polea para soltar pesas y equilibrar el balancín con la piedra', teclas: ['C'], ok: () => S.est.some(e => e.mecanica === 'balancin' && e.bal && e.bal.hecho), cuando: () => S.estSel && S.estSel.mecanica === 'balancin' && S.h.x > S.estSel.x0 - 100 },
    { id: 'tambores', txt: 'Escucha el ritmo de los tambores y repítelo con tu espada: cuenta de un número en un número', teclas: ['C'], ok: () => S.est.some(e => e.mecanica === 'tambores' && e.tam && e.tam.sig > 0), cuando: () => S.estSel && S.estSel.mecanica === 'tambores' && S.h.x > S.estSel.x0 - 100 },
    { id: 'laberinto', txt: 'Cada palanca cambia algunas compuertas (mira los puntitos de colores). Deja TODAS abiertas', teclas: ['C'], ok: () => S.N.elem.some(e => e.t === 'palancaT' && e.on), cuando: () => S.N.elem.some(e => e.t === 'labPanel' && Math.abs(S.h.x - e.x) < 500) },
    { id: 'jefe', txt: 'Esquiva sus embestidas. Golpéalo con C, con F o saltándole encima', teclas: ['C', 'F'], ok: () => false, cuando: () => core.jefeActivo },
    { id: 'sellos', txt: 'Rompe la pared de sellos con tu espada: ¡hay un tesoro detrás!', teclas: ['C'], ok: () => S.N.muros.some(m => m.rompible && m.roto), cuando: () => S.N.muros.some(m => m.rompible && !m.roto && m.x > S.h.x && m.x - S.h.x < 380) },
    { id: 'frasco', txt: 'Recoge los frascos de luz para recargar tu antorcha', teclas: ['🔥'], ok: () => S.items.some(i => i.tipo === 'frasco' && i.tomado), cuando: () => S.osc > .3 && S.items.some(i => i.tipo === 'frasco' && !i.tomado && i.x > S.h.x && i.x - S.h.x < 420) },
    { id: 'llave', txt: 'Toma la llave dorada para abrir la reja', teclas: ['🔑'], ok: () => S.items.some(i => i.tipo === 'llave' && i.tomado), cuando: () => S.items.some(i => i.tipo === 'llave' && !i.tomado && Math.abs(i.x - S.h.x) < 420) },
    { id: 'tanuki', txt: 'Junto al mercader pulsa E: 8 pergaminos por 2 corazones', teclas: ['E'], ok: () => S.N.elem.some(e => e.t === 'npc' && e.who === 'tanuki' && e.usos > 0), cuando: () => S.N.elem.some(e => e.t === 'npc' && e.who === 'tanuki' && Math.abs(e.x - S.h.x) < 230) },
    { id: 'arquero', txt: '¡Cuidado con las flechas! Salta para esquivarlas', teclas: ['ESPACIO'], ok: () => false, cuando: () => S.enemigos.some(e => e.vivo && e.kind === 'arquero' && Math.abs(e.x - S.h.x) < 760) },
    { id: 'escarabajo', txt: 'El escarabajo tiene caparazón duro: pégale con tu espada, no saltes sobre él', teclas: ['C'], ok: () => false, cuando: () => S.enemigos.some(e => e.vivo && e.kind === 'escarabajo' && Math.abs(e.x - S.h.x) < 560) },
    { id: 'tela', txt: 'La telaraña te frena. Córtala con tu espada', teclas: ['C'], ok: () => false, cuando: () => S.N.elem.some(e => e.t === 'tela' && !e.roto && Math.abs(e.x - S.h.x) < 300 && e.x > S.h.x - 40) }
  ];
  function tutoriales(dt) {
    if (window.N1guia) { try { if (N1guia.actualizar(S, dt, S.tutos || (S.tutos = TUTOS.concat(window.N1hab ? N1hab.TUTOS : [], window.N1dir ? N1dir.TUTOS : [])))) return; } catch (e) {} }   // ayudas dibujadas (guia.js); si fallara, sigue la tarjeta de texto de abajo
    if (S.tip) { S.tipT += dt; const t = S.tip; if (S.tipT > 1.5 && (t.ok() || S.tipT > 14)) { S.tutoVisto[t.id] = 1; S.tip = null; } return; }
    for (const t of TUTOS.concat(window.N1hab ? N1hab.TUTOS : [], window.N1dir ? N1dir.TUTOS : [])) { if (S.tutoVisto[t.id]) continue; let ok = false; try { ok = t.cuando(); } catch (e) {} if (ok) { S.tip = t; S.tipT = 0; break; } }
  }

  // ============ pantallas de fin y decisión ============
  const panel = html => { const d = document.createElement('div'); d.className = 'n1Panel'; d.innerHTML = '<div class="n1Card">' + html + '</div>'; root.appendChild(d); return d; };
  const mm = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  function pantallaFinal() {
    if (!S || !root) return; const ops = S.nivel2 || S.onSiguiente ? [] : S.plan.opciones || [];
    const titulo = S.nivel2 ? '¡NIVEL 2 COMPLETADO!' : '¡NIVEL 1 COMPLETADO!';
    const descripcion = S.nivel2 ? 'Superaste el Desierto Nocturno y dominaste las tablas ×4, ×5 y ×6.' : S.N.templo ? 'Atravesaste el Bosque de Bambú, la Cueva de las Luciérnagas y el Templo de los Mecanismos.' : 'Atravesaste el Bosque de Bambú y la Cueva de las Luciérnagas.';
    const d = panel('<h2>' + titulo + '</h2><p>' + descripcion + '</p><div class="n1Stats"><div><b>' + S.aciertos + '/' + S.est.length + '</b>preguntas</div><div><b>' + S.limpios + '</b>a la primera</div><div><b>' + S.errores + '</b>errores</div><div><b>' + S.pergaminos + '</b>pergaminos</div>' + (!S.nivel2 && window.N1ret && N1ret.resumen().total ? '<div><b>' + N1ret.resumen().resueltos + '/' + N1ret.resumen().total + '</b>retos 🧩</div>' : '') + (window.N1hab && S.hab ? '<div><b>+' + S.hab.sellosRun + '</b>sellos 🔱</div>' : '') + (window.N1dir && S.dir && S.dir.contados ? '<div><b>' + N1dir.contados() + '</b>eventos</div>' : '') + '<div><b>' + mm(S.tiempo) + '</b>tiempo</div></div>' + (ops.length ? '<p>¿Qué camino eliges? Lo que decidas cambia el resto del viaje.</p><div class="n1Opc" id="n1Ops"></div>' : '<p style="color:#ffc93c">' + (S.onSiguiente ? '¡Mundo terminado! Elige tu próxima aventura.' : '¡Buen trabajo, ninja!') + '</p><div class="n1Fila" id="n1Fin"></div>'));
    if (!ops.length) { botonesFin(d.querySelector('#n1Fin')); return; }
    const cont = d.querySelector('#n1Ops');
    ops.forEach((o, i) => { const b = document.createElement('button'); b.className = 'n1Op'; b.setAttribute('data-acto', o.acto); const est = '★'.repeat(o.riesgo) + '☆'.repeat(Math.max(0, 4 - o.riesgo)), rec = o.recompensa.length ? o.recompensa.map(r => BANDERAS[r] || r).join(', ') : 'ninguna'; b.innerHTML = '<h3>' + (i + 1) + '. ' + o.nombre + '</h3>' + o.pista + '<br><br>Riesgo: ' + est + '<br>Recompensa: ' + rec; b.addEventListener('click', () => elegirCamino(o.acto, d)); cont.appendChild(b); });
  }
  function botonesFin(fila) {
    fila.innerHTML = (window.N1hab && S.hab ? '<button class="n1Btn" id="n1Dojo">🥋 DOJO · MEJORAR PODERES</button>' : '') + '<button class="n1Btn" id="n1Otra">↻ ' + (S.nivel2 ? 'REPETIR NIVEL 2' : 'JUGAR OTRO NIVEL 1') + '</button>' + (S.onSiguiente ? '<button class="n1Btn" id="n1Sig">🌍 ELEGIR OTRO MUNDO</button>' : '') + '<button class="n1Btn sec" id="n1Menu">VOLVER AL MENÚ</button>';
    const bd = fila.querySelector('#n1Dojo'); if (bd) bd.onclick = () => N1hab.abrirDojo();
    fila.querySelector('#n1Otra').onclick = () => { const o2 = { heroe: S.heroeId, dispositivo: S.movil ? 'movil' : 'pc', perfil: S.perfil && window.Perfiles ? Perfiles.obtener(S.perfil.id) : null, onSalir: S.onSalir, onSiguiente: S.onSiguiente, nivel2: S.nivel2 }; iniciar(o2); };
    const bs = fila.querySelector('#n1Sig'); if (bs) bs.onclick = () => { const f = S.onSiguiente; cerrar(true); f(); };
    fila.querySelector('#n1Menu').onclick = () => cerrar();
  }
  function elegirCamino(acto, d) {
    Ruta.elegir(S.plan, acto); if (S.perfil && window.Perfiles) Perfiles.actualizar(S.perfil.id, p => { p.nivel1.plan = S.plan; }); const o = S.plan.ultimo; d.remove();
    const p2 = panel('<h2>ELEGISTE: ' + o.nombre.toUpperCase() + '</h2><p>' + o.pista + '</p><p>Tu decisión quedó guardada.</p><p style="color:#ffc93c">Este acto todavía se está construyendo.</p><div class="n1Fila" id="n1Fin"></div>'); botonesFin(p2.querySelector('#n1Fin'));
  }

  // ============ dibujo ============
  // descarta lo que queda por completo fuera del lienzo (la cámara nunca aleja el zoom: siempre ve MENOS que la pantalla)
  function fuera(x, y, w, h) {
    if (!cx.getTransform) return false;
    const m = cx.getTransform(), cw = cx.canvas.width, ch = cx.canvas.height;
    // caja que ocupa la imagen en pantalla (vale también con giro y escala)
    const X = [x, x + w, x, x + w], Y = [y, y, y + h, y + h];
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < 4; i++) { const px = m.a * X[i] + m.c * Y[i] + m.e, py = m.b * X[i] + m.d * Y[i] + m.f; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; }
    return x1 < -60 || x0 > cw + 60 || y1 < -60 || y0 > ch + 60;
  }
  function sprite(im, x, y, w, h, flip) { if (!im || fuera(x, y, w, h)) return; cx.save(); if (flip) { cx.translate(x + w, y); cx.scale(-1, 1); cx.drawImage(im, 0, 0, w, h); } else cx.drawImage(im, x, y, w, h); cx.restore(); }
  const porAncho = (im, x, base, w, flip) => { if (!im) return 0; const h = im.height * w / im.width; sprite(im, x - w / 2, base - h, w, h, flip); return h; };
  function etiqueta(s, x, y, tam, col) { tam = Math.round(tam * 1.25); cx.font = '' + tam + 'px Lilita One,Inter,sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineWidth = 5; cx.strokeStyle = 'rgba(20,8,40,.92)'; cx.strokeText(s, x, y); cx.fillStyle = col || '#fff'; cx.fillText(s, x, y); }
  Object.assign(core, { sprite, porAncho, etiqueta });

  function fondoDesiertoNoche(alpha) {
    if (window.N1prof && N1prof.desierto(alpha)) return;   // profundidad 2.5D (profundidad.js); si falla, sigue el fondo original
    cx.globalAlpha = alpha;
    const sky = cx.createLinearGradient(0, 0, 0, G + 40);
    sky.addColorStop(0, '#070b28'); sky.addColorStop(.58, '#17143b'); sky.addColorStop(1, '#4b2940');
    cx.fillStyle = sky; cx.fillRect(0, 0, W, H);
    for (let i = 0; i < 50; i++) {
      const x = ((i * 197 - S.cam * .04) % (W + 80) + W + 80) % (W + 80) - 40;
      const y = 22 + (i * 83 % 280), r = .7 + (i % 3) * .45;
      cx.globalAlpha = alpha * (.45 + .45 * Math.sin(S.t * 2 + i));
      cx.fillStyle = '#d9e8ff'; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fill();
    }
    cx.globalAlpha = alpha; cx.fillStyle = 'rgba(255,215,145,.88)'; cx.beginPath(); cx.arc(W * .79, H * .17, 30, 0, 7); cx.fill();
    cx.fillStyle = 'rgba(255,215,145,.12)'; cx.beginPath(); cx.arc(W * .79, H * .17, 54, 0, 7); cx.fill();
    for (let layer = 0; layer < 3; layer++) {
      const base = G - 24 + layer * 24, amp = 38 + layer * 28, speed = .05 + layer * .06;
      cx.fillStyle = ['rgba(44,34,72,.72)','rgba(78,48,70,.85)','rgba(122,70,62,.92)'][layer];
      cx.beginPath(); cx.moveTo(0, H); cx.lineTo(0, base);
      for (let x = 0; x <= W + 20; x += 20) cx.lineTo(x, base - Math.sin((x + S.cam * speed) * .006 + layer) * amp);
      cx.lineTo(W, H); cx.closePath(); cx.fill();
    }
    cx.globalAlpha = 1;
  }
  // ---- Fondo del bosque (rediseño): capas de bambú suaves, pre-dibujadas UNA vez en lienzos aparte ----
  // Antes eran ~60 barras planas semitransparentes que se redibujaban cada cuadro y se veían como un "código de barras".
  // Ahora: 2 capas lejanas (niebla azulada, casi sin contraste) + 1 capa media con nudos y hojas, todas con el cielo
  // despejado arriba (la máscara las desvanece) para que no cansen la vista ni compitan con lo jugable.
  const BG = { tiles: null };
  function azarBg(sem) { let a = sem >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function tallo(c, x, w, y0, y1, col, nudo, brillo, r) {
    const g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    g.addColorStop(0, col[0]); g.addColorStop(.38, col[1]); g.addColorStop(1, col[2]); c.fillStyle = g; c.fillRect(x - w / 2, y0, w, y1 - y0);
    c.fillStyle = brillo; c.fillRect(x - w * .22, y0, Math.max(1, w * .16), y1 - y0);
    let y = y1 - 40 - r() * 40; while (y > y0 + 20) { c.fillStyle = nudo; c.fillRect(x - w / 2 - 1, y, w + 2, Math.max(2, w * .16)); y -= 78 + r() * 52; }
  }
  function hojaBg(c, x, y, len, ang, col) {
    c.save(); c.translate(x, y); c.rotate(ang); c.fillStyle = col; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * .5, -len * .2, len, 0); c.quadraticCurveTo(len * .5, len * .12, 0, 0); c.fill(); c.restore();
  }
  function tileBambu(o) {   // o: {ancho, alto, n, w:[min,max], col, nudo, brillo, hojas, alfa, semilla, tope}
    const cv = document.createElement('canvas'); cv.width = o.ancho; cv.height = o.alto; const c = cv.getContext('2d'), r = azarBg(o.semilla), base = o.alto;
    const xs = []; for (let i = 0; i < o.n; i++) xs.push((i + .15 + r() * .7) * o.ancho / o.n);   // reparto regular con tirón: nunca dos pegados
    xs.forEach(x => {
      const w = o.w[0] + r() * (o.w[1] - o.w[0]), top = r() * o.alto * o.tope;
      [0, -o.ancho, o.ancho].forEach(dx => {   // se dibuja también a ambos lados para que la tira empalme sin costura
        if (x + dx < -60 || x + dx > o.ancho + 60) return; tallo(c, x + dx, w, top, base, o.col, o.nudo, o.brillo, r);
        if (o.hojas) for (let k = 0; k < 3; k++) { const hy = top + 60 + r() * (base - top) * .5, lado = r() < .5 ? -1 : 1; for (let j = 0; j < 3; j++) hojaBg(c, x + dx + lado * 2, hy + j * 7, 46 + r() * 30, (lado < 0 ? Math.PI : 0) + (r() - .5) * .9 - lado * .35, o.hojaCol); }
      });
    });
    // desvanecer arriba: el cielo queda limpio y el bambú "nace" de la niebla del suelo
    c.globalCompositeOperation = 'destination-in'; const m = c.createLinearGradient(0, 0, 0, o.alto);
    m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(.28, 'rgba(0,0,0,' + (o.alfa * .55) + ')'); m.addColorStop(.7, 'rgba(0,0,0,' + o.alfa + ')'); m.addColorStop(1, 'rgba(0,0,0,' + o.alfa + ')'); c.fillStyle = m; c.fillRect(0, 0, o.ancho, o.alto);
    return cv;
  }
  // Capas con las ilustraciones nuevas: se juntan en una tira, se enfrían un poco y se desvanecen arriba (una sola vez)
  function tiraImagenes(lista, alfa, tinte, alto) {
    const ws = lista.map(im => typeof im === 'number' ? im : Math.round(im.width * alto / im.height)), cv = document.createElement('canvas'); cv.width = ws.reduce((a, b) => a + b, 0); cv.height = alto; const c = cv.getContext('2d');
    let x = 0; lista.forEach((im, i) => { if (typeof im !== 'number') c.drawImage(im, x, 0, ws[i], alto); x += ws[i]; });   // un número = hueco vacío (deja respirar el fondo)
    if (tinte) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = tinte; c.fillRect(0, 0, cv.width, alto); }
    c.globalCompositeOperation = 'destination-in'; const m = c.createLinearGradient(0, 0, 0, alto);
    m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(.3, 'rgba(0,0,0,' + (alfa * .55) + ')'); m.addColorStop(.72, 'rgba(0,0,0,' + alfa + ')'); m.addColorStop(1, 'rgba(0,0,0,' + alfa + ')'); c.fillStyle = m; c.fillRect(0, 0, cv.width, alto);
    return cv;
  }
  function tilesBosque() {
    const alto = G + 40, I = img;
    if (!BG.conImagenes && I.bgLejosA && I.bgLejosB && I.bgMedioA && I.bgMedioB && I.bgMedioC) {
      BG.conImagenes = true;
      BG.tiles = [{ cv: tiraImagenes([I.bgLejosA, 260, I.bgLejosB, 260], .46, 'rgba(190,215,230,.2)', alto), par: .2 }, { cv: tiraImagenes([I.bgMedioA, 900, I.bgMedioC, 900, I.bgMedioB, 900], .3, 'rgba(120,170,195,.42)', alto), par: .36 }];
    }
    if (BG.tiles) return BG.tiles;
    BG.tiles = [
      { cv: tileBambu({ ancho: 1700, alto, n: 9, w: [8, 13], col: ['#8fb4c4', '#a9c8d2', '#86a9ba'], nudo: 'rgba(90,130,150,.55)', brillo: 'rgba(255,255,255,.18)', hojas: false, alfa: .34, semilla: 11, tope: .35 }), par: .20 },
      { cv: tileBambu({ ancho: 1900, alto, n: 7, w: [13, 20], col: ['#4f8f78', '#6aab8d', '#45806a'], nudo: 'rgba(30,80,62,.6)', brillo: 'rgba(230,255,220,.2)', hojas: true, hojaCol: 'rgba(70,140,100,.55)', alfa: .5, semilla: 29, tope: .28 }), par: .36 }
    ];
    return BG.tiles;
  }
  function fondoBosque(alpha) {
    if (window.N1prof && N1prof.bosque(alpha)) return;
    cx.globalAlpha = alpha; const c = SKY[S.params.variante] || SKY.A, g = cx.createLinearGradient(0, 0, 0, G + 40);
    g.addColorStop(0, c[0]); g.addColorStop(.55, c[1]); g.addColorStop(1, c[2]); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    // sol con resplandor suave (antes: dos círculos duros que parecían un anillo)
    const sx = 880 - (S.cam * .02) % 2000, sg = cx.createRadialGradient(sx, 190, 10, sx, 190, 190); sg.addColorStop(0, 'rgba(255,244,210,.95)'); sg.addColorStop(.3, 'rgba(255,236,190,.55)'); sg.addColorStop(1, 'rgba(255,220,170,0)'); cx.fillStyle = sg; cx.fillRect(sx - 200, -10, 400, 400);
    cx.fillStyle = 'rgba(255,248,226,.96)'; cx.beginPath(); cx.arc(sx, 190, 50, 0, 7); cx.fill();
    if (img.nube) for (let i = 0; i < 4; i++) { const spread = i * 300, baseX = (S.t * .3 + spread) % W, speedMult = .5 + i * .15, x = ((baseX - S.cam * .015 + (S.vd || 0) * (2 + i)) % (W + 800) + (W + 800)) % (W + 800) - 400, y = 60 + i * 55 + (Math.sin(S.t * .15 + i * .3) * 8); const w = 280 + i * 60; cx.globalAlpha = alpha * .75; cx.drawImage(img.nube, x, y, w, img.nube.height * w / img.nube.width); }
    cx.globalAlpha = alpha;
    if (img.montanas) { const mw = 1400, mh = img.montanas.height * mw / img.montanas.width, off = -((S.cam * .12) % mw); for (let x = off; x < W; x += mw) cx.drawImage(img.montanas, x, G - mh + 30, mw, mh); }
    const T = tilesBosque(), fog = (y0, a) => { const f = cx.createLinearGradient(0, y0, 0, G + 30); f.addColorStop(0, 'rgba(255,236,214,0)'); f.addColorStop(1, 'rgba(255,236,214,' + a + ')'); cx.fillStyle = f; cx.fillRect(0, y0, W, G + 40 - y0); };
    T.forEach((t, i) => {
      const tw = t.cv.width, o = -((S.cam * t.par) % tw);
      for (let x = o; x < W; x += tw) cx.drawImage(t.cv, x, 0);
      fog(G - (i ? 190 : 260), i ? .22 : .3);      // niebla entre capas: la lejana se pierde, la media queda un poco más definida
    }); cx.globalAlpha = alpha;
    // rayos de luz muy suaves (dan vida sin añadir objetos)
    cx.save(); cx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { const bx = ((i * 520 + 140 - S.cam * .08) % (W + 400) + (W + 400)) % (W + 400) - 200, a = .035 + .015 * Math.sin(S.t * .5 + i * 2); const rg = cx.createLinearGradient(bx, 0, bx + 160, G); rg.addColorStop(0, 'rgba(255,240,200,' + a + ')'); rg.addColorStop(1, 'rgba(255,240,200,0)'); cx.fillStyle = rg; cx.beginPath(); cx.moveTo(bx, 0); cx.lineTo(bx + 90, 0); cx.lineTo(bx + 260, G); cx.lineTo(bx + 60, G); cx.closePath(); cx.fill(); } cx.restore();
    const f = cx.createLinearGradient(0, G - 230, 0, G + 20); f.addColorStop(0, 'rgba(255,240,220,0)'); f.addColorStop(1, 'rgba(255,240,220,.32)'); cx.fillStyle = f; cx.fillRect(0, G - 230, W, 250); cx.globalAlpha = 1;
  }
  function fondoCueva(alpha) {
    if (window.N1prof && N1prof.cueva(alpha)) return;
    cx.globalAlpha = alpha; const g = cx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#07050f'); g.addColorStop(.6, '#150e2c'); g.addColorStop(1, '#241648'); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    for (let capa = 0; capa < 2; capa++) {
      const par = capa ? .35 : .18, sep = capa ? 170 : 130; cx.fillStyle = capa ? 'rgba(46,36,84,.8)' : 'rgba(30,22,60,.7)'; const o = -((S.cam * par) % sep);
      for (let x = o - sep; x < W + sep; x += sep) { const id = Math.floor((x + S.cam * par) / sep), j = (((id * 9301 + 49297) % 233280) + 233280) % 233280 / 233280, hh = 90 + j * 190; cx.beginPath(); cx.moveTo(x, 0); cx.lineTo(x + sep * .8, 0); cx.lineTo(x + sep * .4 + j * 20, hh); cx.fill(); }
    }
    for (let i = 0; i < 9; i++) { const x = ((i * 337 - S.cam * .3) % (W + 200) + W + 200) % (W + 200) - 100, y = 200 + (i * 97) % 260, r = 50 + (i * 31) % 40; const gl = cx.createRadialGradient(x, y, 0, x, y, r); gl.addColorStop(0, 'rgba(80,170,255,.28)'); gl.addColorStop(1, 'rgba(80,170,255,0)'); cx.fillStyle = gl; cx.fillRect(x - r, y - r, r * 2, r * 2); }
    cx.globalAlpha = 1;
  }
  function suelos() {
    const N = S.N;
    N.gaps.forEach(g => { if (g.x1 < S.cam || g.x0 > S.cam + W) return; const ab = cx.createLinearGradient(0, G, 0, H); ab.addColorStop(0, 'rgba(40,20,70,0)'); ab.addColorStop(.35, 'rgba(30,12,52,.85)'); ab.addColorStop(1, '#0a0418'); cx.fillStyle = ab; cx.fillRect(g.x0 - S.cam, G - 40, g.x1 - g.x0, H); });
    N.suelo.forEach(s => {
      if (s.x1 < S.cam - 20 || s.x0 > S.cam + W + 20) return;
      if (S.nivel2) {
        cx.save(); cx.beginPath(); cx.rect(s.x0 - S.cam, G, s.x1 - s.x0, H - G); cx.clip();
        const arena = cx.createLinearGradient(0, G, 0, H); arena.addColorStop(0, '#bd855d'); arena.addColorStop(.12, '#7b5149'); arena.addColorStop(1, '#241a35');
        cx.fillStyle = arena; cx.fillRect(s.x0 - S.cam, G, s.x1 - s.x0, H - G);
        cx.fillStyle = 'rgba(255,215,145,.7)'; cx.fillRect(s.x0 - S.cam, G, s.x1 - s.x0, 3);
        for (let x = Math.floor(Math.max(s.x0, S.cam - 220) / 170) * 170; x < Math.min(s.x1, S.cam + W + 220); x += 170) {
          const px = x - S.cam + 24, py = G + 24 + ((Math.floor(x / 170) * 31) % 70);
          cx.fillStyle = 'rgba(255,220,165,.16)'; cx.fillRect(px, py, 22, 2);
        }
        cx.restore(); return;
      }
      const pr = S.N.cueva && S.N.cueva.x ? s.x0 / S.N.cueva.x : 0, tile = s.zona === 'cueva' ? img.sueloCueva : s.zona === 'templo' ? (img.sueloLajas || img.suelo) : ((pr > .75 ? img.sueloOtonal : pr > .4 ? img.sueloLajas : null) || img.suelo); if (!tile) return; const tw = 440, th = tile.height * tw / tile.width, so = superficie(tile) * th;
      cx.save(); cx.beginPath(); cx.rect(s.x0 - S.cam, 0, s.x1 - s.x0, H); cx.clip();
      const gr = cx.createLinearGradient(0, G + th - so - 6, 0, H); if (s.zona === 'cueva') { gr.addColorStop(0, '#2a2a3c'); gr.addColorStop(1, '#0c0c18'); } else { gr.addColorStop(0, '#5a321c'); gr.addColorStop(1, '#1c0f08'); }
      cx.fillStyle = gr; cx.fillRect(s.x0 - S.cam, G - so + th - 4, s.x1 - s.x0, H);
      for (let x = Math.floor(Math.max(s.x0, S.cam - tw) / tw) * tw; x < Math.min(s.x1, S.cam + W + tw); x += tw) {
        let t2 = tile; if (s.zona !== 'cueva') { const v = (Math.imul(Math.floor(x / (tw * 4)) + S.params.semilla, 2654435761) >>> 0) % 5; t2 = v === 3 ? (img.sueloLajas || tile) : v === 4 ? (img.sueloOtonal || tile) : tile; }
        const th2 = t2.height * tw / t2.width, so2 = superficie(t2) * th2; const m = s.zona === 'cueva' ? 0 : t2.width * .07; cx.drawImage(t2, m, 0, t2.width - 2 * m, t2.height, x - S.cam, G - so2, tw + 1, th2);
      }
      cx.restore();
    });
  }
  const DECO = { torioRoto: ['torioRoto', 250], farolFlot: ['farolFlot', 90], pergRunas: ['pergRunas', 150], rocaFlot: ['rocaFlot', 160], hongoLum: ['hongoLum', 120], farolTemplo: ['farolTemplo', 104], faroA: ['faroA', 120], faroB: ['faroB', 95], faroC: ['faroC', 100], faroD: ['faroD', 100], brasero: ['brasero', 110], farolColg: ['farolColg', 70], pilarNoche: ['pilarNoche', 90],
    bambu: ['bambuDeco', 130], toro: ['toro', 110], kitsune: ['kitsune', 110], estandarte: ['estandarte', 100], cristal: ['cristal', 110], hongo: ['hongo', 100], cerezo: ['cerezo', 330], pino: ['pino', 250], rocas: ['rocasMusgo', 180], valla: ['valla', 210], fuente: ['fuente', 150], farolitos: ['farolitos', 190], cartel: ['cartel', 115], helechos: ['helechos', 200],
    columna: ['columna', 140], hongoGigante: ['hongoGigante', 150], floresLuz: ['floresLuz', 120], altar: ['altar', 130], arco: ['arco', 270], paredMineral: ['paredMineral', 150], cristalesTecho: ['cristalesTecho', 150], raices: ['raices', 170] };
  // flotan a cierta altura sobre el suelo: [altura, vaivén]
  const FLOTA = { farolFlot: [190, 9], rocaFlot: [95, 12] };
  // luz propia de los adornos: [color, radio, parpadeo, altura relativa del foco (0 = arriba, 1 = base)]
  const BRILLO = { brasero: ['255,150,60', 120, 1, .28], faroA: ['255,190,90', 80, .35, .3], faroB: ['255,190,90', 72, .35, .3], faroC: ['255,190,90', 74, .35, .28], faroD: ['255,190,90', 70, .35, .3], farolFlot: ['255,120,70', 78, .3, .55],
    farolColg: ['255,140,70', 80, .3, .8], pergRunas: ['255,226,122', 85, .25, .45], hongoLum: ['190,110,255', 105, .3, .4], rocaFlot: ['110,190,255', 100, .25, .55] };
  function brillo(d, x, w, hh) {
    const q = BRILLO[d.tipo], top = d.techo ? -4 : G + 4 - hh - (FLOTA[d.tipo] ? FLOTA[d.tipo][0] : 0), y = top + hh * q[3], pu = 1 + q[2] * (.35 * Math.sin(S.t * 7 + d.x * .3) + .2 * Math.sin(S.t * 13 + d.x));
    const r = q[1] * pu, g = cx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(' + q[0] + ',.42)'); g.addColorStop(1, 'rgba(' + q[0] + ',0)');
    cx.save(); cx.globalCompositeOperation = 'lighter'; cx.fillStyle = g; cx.fillRect(x - r, y - r, r * 2, r * 2); cx.restore();
  }
  core.tira = function (im, x, y, w, h) { const sw = Math.min(im.width, im.height * w / h); cx.drawImage(im, (im.width - sw) / 2, 0, sw, im.height, x, y, w, h); };   // franja central de un sprite alto (para hitbox estrechas)
  core.DECO = DECO;   // lo usa ambiente.js para saber el tamaño de cada decorado
  core.tilesBosque = tilesBosque;   // lo usa profundidad.js: las capas de bambú ilustradas se reutilizan en el parallax 2.5D
  function decorado(capa) {
    S.N.deco.forEach(d => {
      if (d.roto) return;
      if (d.capa !== capa || d.x < S.cam - 300 || d.x > S.cam + W + 300) return; const tq = window.N1toq && !S.nivel2 && N1toq.antes(cx, d); if (window.N1des && N1des.dibujarDeco(d, d.x - S.cam, capa)) { if (tq) cx.restore(); return; } const q = DECO[d.tipo], im = q && img[q[0]]; if (!im) { if (tq) cx.restore(); return; } const w = q[1], hh = im.height * w / im.width, x = d.x - S.cam; if (x + w / 2 < -70 || x - w / 2 > W + 70) { if (tq) cx.restore(); return; }
      cx.globalAlpha = tq ? 1 : capa !== 'frente' ? .62 : Math.abs(d.x - S.h.x) < 190 ? .22 : .5;
      const T = !d.techo && window.N1amb ? N1amb.pose(d, hh) : null; if (T) { cx.save(); cx.translate(x, T.py); cx.rotate(T.rot); cx.scale(1, T.sy); cx.translate(-x, -T.py); }
      if (d.techo) sprite(im, x - w / 2, -4, w, hh);
      else if (d.tipo === 'estandarte') sprite(im, x - w / 2, G - hh - 60, w, hh);
      else if (d.tipo === 'farolitos') { cx.strokeStyle = 'rgba(70,45,25,.85)'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(x - w * .38, G - 330); cx.lineTo(x - w * .38, 0); cx.moveTo(x + w * .38, G - 330); cx.lineTo(x + w * .38, 0); cx.stroke(); sprite(im, x - w / 2, G - 332, w, hh); }
      else if (FLOTA[d.tipo]) sprite(im, x - w / 2, G - FLOTA[d.tipo][0] - hh + Math.sin(S.t * 1.5 + d.x * .013) * FLOTA[d.tipo][1], w, hh);   // flotan y se mecen (farolillo y roca del Nivel 4)
      else sprite(im, x - w / 2, G + 4 - hh, w, hh);
      if (BRILLO[d.tipo]) brillo(d, x, w, hh);
      if (T) cx.restore();
      cx.globalAlpha = 1;
      if (tq) cx.restore();
      if (!d.techo && window.N1amb) N1amb.extra(d, x, d.tipo === 'estandarte' ? G - hh - 60 : d.tipo === 'farolitos' ? G - 332 : G + 4 - hh, w);
    });
    if (capa === 'atras') {
      S.ckp.forEach(c => { if (c.zona === 'cueva') { const sw = c.activo ? Math.sin(S.t * 3) * .06 : 0; cx.save(); cx.translate(c.x - S.cam, G + 4); cx.rotate(sw); porAncho(img.campana, 0, 0, 175); cx.restore(); } else porAncho(c.activo ? img.toriiOn : img.toriiOff, c.x - S.cam, G + 6, 230); });
      porAncho(img.toriiOn, S.N.meta.x - S.cam, G + 6, 300); porAncho(img.boca, S.N.cueva.x + 250 - S.cam, G + 10, 520);
    }
  }
  /* puente que se hunde: se dibuja en franjas verticales, cada una desplazada lo que le toca (los postes de los extremos no se mueven) */
  function dibujarColgante(im, p, dx, y, w, hh) {
    const n = Math.max(8, Math.ceil(w / 4));
    for (let i = 0; i < n; i++) { const u0 = i / n, u1 = (i + 1) / n; cx.drawImage(im, u0 * im.width, 0, (u1 - u0) * im.width, im.height, dx + u0 * w, y + N1col.desplaza(p.sag, (u0 + u1) / 2), (u1 - u0) * w + 1, hh); }
  }
  // dónde se puede pisar: filo claro arriba y tierra oscurecida debajo
  function filoSuelo() {
    S.N.suelo.forEach(s => {
      if (s.x1 < S.cam || s.x0 > S.cam + W) return;
      const x = s.x0 - S.cam, w = s.x1 - s.x0, y = s.y || G, g = cx.createLinearGradient(0, y + 20, 0, y + 120);
      // un poco menos de color y un tono pizarra: el suelo no compite con la heroína ni con los enemigos
      cx.save(); cx.globalCompositeOperation = 'saturation'; cx.globalAlpha = .42; cx.fillStyle = '#808080'; cx.fillRect(x, y - 2, w, H - y + 2); cx.restore();
      cx.fillStyle = 'rgba(38,62,92,.24)'; cx.fillRect(x, y - 2, w, H - y + 2);
      g.addColorStop(0, 'rgba(16,8,36,0)'); g.addColorStop(1, 'rgba(16,8,36,.68)'); cx.fillStyle = g; cx.fillRect(x, y + 20, w, H - y - 20);
      cx.fillStyle = 'rgba(20,10,40,.55)'; cx.fillRect(x + 3, y + 3, w - 6, 4);
      cx.fillStyle = '#ece6cf'; cx.fillRect(x + 3, y - 1, w - 6, 4);
    });
  }
  // halo claro detrás de la heroína para que se encuentre de un vistazo
  function focoHeroe() {
    const x = S.h.x - S.cam, y = S.h.y - 52, g = cx.createRadialGradient(x, y, 8, x, y, 92);
    g.addColorStop(0, 'rgba(255,244,200,.5)'); g.addColorStop(1, 'rgba(255,244,200,0)'); cx.fillStyle = g; cx.fillRect(x - 92, y - 92, 184, 184);
  }
  function plataformas() {
    S.N.plat.forEach(p => {
      if (p.X + p.w < S.cam - 120 || p.X > S.cam + W + 120) return; const top = platY(p); if (p.estado === 'caida' && top > H + 100) return;
      const im = { puente: img.puente, bambu: img.bambu, roca: img.roca, viga: img.viga, piedra: img.piedra, piedra_num: img.piedra, tronco: img.tronco, flores: img.platFlores, losa: img.losa, loto: img.loto, cristal: img.platCristal, hongoPlat: img.hongoPlat }[p.tipo]; if (!im) return;
      const w = p.tipo === 'piedra_num' ? p.w + 30 : p.w, hh = im.height * w / im.width, pf = formaDe(p), so = (pf ? pf.ref : superficie(im)) * hh; let dx = p.X - S.cam - (w - p.w) / 2; if (p.estado === 'cruje') dx += Math.sin(S.t * 70) * 3;
      if (pf && p.sag && N1col.activo(p.sag)) dibujarColgante(im, p, dx, top - so, w, hh); else sprite(im, dx, top - so, w, hh); if (p.estado !== 'caida' && !pf) { cx.fillStyle = '#fff3b8'; cx.fillRect(p.X - S.cam + 6, top - 1, p.w - 12, 4); } if (p.tipo === 'piedra_num' && p.valor !== null && p.valor !== undefined) etiqueta(String(p.valor), p.X + p.w / 2 - S.cam, top - 14, 26, p.fija ? '#fff' : '#ffe27a');
    });
    S.N.tambores.forEach(t => { if (t.x < S.cam - 100 || t.x > S.cam + W + 100) return; const sq = t.rebote > 0 ? 1 - Math.sin(t.rebote * 10) * .12 : 1; cx.save(); cx.translate(t.x - S.cam, t.y + 4); cx.scale(1 / sq, sq); porAncho(t.hongo ? img.hongo : img.taiko, 0, 0, t.hongo ? 120 : 130); cx.restore(); });
    S.N.haz.forEach(z => { if (z.x + z.w < S.cam - 20 || z.x > S.cam + W + 20) return; const k = img.kunai; if (k) { const hh = k.height * (z.w + 30) / k.width; sprite(k, z.x - S.cam - 15, z.y + z.h + 6 - hh, z.w + 30, hh); } });
    S.N.muros.forEach(m => { if (m.x + m.w < S.cam - 40 || m.x > S.cam + W + 40 || m.roto) return; if (m.tipo === 'escalada' && window.N1hab) N1hab.dibujarPared(m); else N1elem.dibujarMuro(m); });
  }
  function estacionesDibujo() {
    S.est.forEach(e => {
      if (e.x0 > S.cam + W + 100 || e.x0 + e.ancho < S.cam - 100) return;
      if (e.puertaX !== null) { const alto = 480, px = e.puertaX - S.cam, k = e.resuelta ? (e.abre = Math.min(1, (e.abre || 0) + .03)) : 0;
        if (img.rejaBambu) { cx.save(); cx.beginPath(); cx.rect(px - 70, 0, 140, G + 4); cx.clip(); core.tira(img.rejaBambu, px - 40, G - alto - 14 + k * (alto + 30), 80, alto + 18); cx.restore(); }
        else for (let i = -1; i <= 1; i++) { const im = img.bambuDeco; if (im) { cx.save(); cx.beginPath(); cx.rect(px - 40, G - alto, 80, alto); cx.clip(); sprite(im, px - 18 + i * 22, G - alto + k * (alto + 20), 54, alto + 20); cx.restore(); } } }
      if (e.mecanica === 'empujar_carreta') e.pads.forEach(p => { const px = p.x - S.cam; cx.fillStyle = p.estado === 'bien' ? '#3ac46a' : 'rgba(255,230,150,.9)'; cx.fillRect(px - 62, G - 6, 124, 10); cx.fillStyle = '#6b4a1c'; cx.fillRect(px - 62, G + 4, 124, 6); etiqueta(String(p.valor), px, G - 40, 26, '#fff'); cx.strokeStyle = 'rgba(255,255,255,.5)'; cx.setLineDash([6, 6]); cx.strokeRect(px - 62, G - 112, 124, 106); cx.setLineDash([]); });
      e.objetos.forEach(o => {
        if (e.mecanica === 'encender_farol') {
          cx.strokeStyle = 'rgba(60,35,20,.8)'; cx.lineWidth = 4; cx.beginPath(); cx.moveTo(o.x - S.cam, o.y - 150); cx.lineTo(o.x - S.cam, o.y - 40); cx.stroke();
          const im = o.estado === 'encendido' || (e.resuelta && o.correcto) ? img.farolOn : img.farolOff; if (im) { cx.save(); if (o.estado === 'apagado') cx.globalAlpha = .45; sprite(im, o.x - S.cam - 33, o.y - 47, 66, im.height * 66 / im.width); cx.restore(); } etiqueta(String(o.valor), o.x - S.cam, o.y - 4, 38, '#fff');
        } else if (e.mecanica === 'romper_bloques') { if (o.estado === 'roto') return; if (img.sello) sprite(img.sello, o.x - S.cam - 46, o.y - 46 + Math.sin(S.t * 2 + o.x) * 4, 92, 92); etiqueta(String(o.valor), o.x - S.cam, o.y + Math.sin(S.t * 2 + o.x) * 4, 38, '#fff'); }
        else if (e.mecanica === 'diana') {
          const x = o.x - S.cam; cx.strokeStyle = 'rgba(60,35,20,.8)'; cx.lineWidth = 4; cx.beginPath(); cx.moveTo(x, o.y - 120); cx.lineTo(x, o.y - 40); cx.stroke();
          const cols = o.estado === 'fallada' ? ['#552', '#633'] : o.estado === 'acertada' ? ['#2c7', '#fff'] : ['#d33', '#fff']; [44, 33, 22, 11].forEach((r, i) => { cx.fillStyle = i % 2 ? cols[1] : cols[0]; cx.beginPath(); cx.arc(x, o.y, r, 0, 7); cx.fill(); }); cx.lineWidth = 3; cx.strokeStyle = '#2a1408'; cx.beginPath(); cx.arc(x, o.y, 44, 0, 7); cx.stroke(); if (o.estado !== 'fallada') etiqueta(String(o.valor), x, o.y + 62, 34, '#fff');
        } else if (e.mecanica === 'antorchas') { const im = o.estado === 'encendida' ? img.antOn : img.antOff; if (im) sprite(im, o.x - S.cam - 40, o.y - 80, 80, im.height * 80 / im.width); etiqueta(String(o.valor), o.x - S.cam, o.y + 70, 36, o.estado === 'encendida' ? '#ffe27a' : '#fff'); }
      });
    });
  }
  // ── Proyectil de Sakura: dos kunai con estela violeta (coherente con su pose de lanzar). Hoja de 10 cuadros (assets/nivel1/animados/kunai_sakura_fx.png):
  // 0 destello, 1 salida, 2·3·4·7 vuelo (se mezclan entre sí para que sea fluido), 8 impacto con pétalos, 9 desvanecer. Los demás héroes siguen con la shuriken.
  const KF = { c: 5, w: 184, h: 161, px: 102, py: 83, s: .5 }, KVUELO = [2, 3, 4, 7, 3];
  function kunaiCuadro(im, i, a) { cx.globalAlpha = a; cx.drawImage(im, (i % KF.c) * KF.w, Math.floor(i / KF.c) * KF.h, KF.w, KF.h, -KF.px * KF.s, -KF.py * KF.s, KF.w * KF.s, KF.h * KF.s); }
  function kunaiOrienta(dx, dy) { cx.scale(dx < 0 ? -1 : 1, 1); cx.rotate(Math.atan2(dy || 0, Math.abs(dx) || 1)); }
  function dibujarKunai(s) {
    const im = img.kunaiFx; if (!im || !im.width) return false;
    const dx = s.dx != null ? s.dx : (s.vx < 0 ? -1 : 1);
    cx.save(); cx.translate(s.x - S.cam, s.y); kunaiOrienta(dx, s.dy);
    [[0, 0, 1, 0], [-26, -15, .92, 1]].forEach(([ox, oy, k, ph]) => {   // dos kunai, como en la pose
      const e = S.t - s.n0 + ph * .045; cx.save(); cx.translate(ox, oy); cx.scale(k, k);
      if (e < .06) kunaiCuadro(im, 0, 1); else if (e < .12) kunaiCuadro(im, 1, 1);
      else { const fase = (e - .12) * 13, i0 = Math.floor(fase) % KVUELO.length, i1 = (i0 + 1) % KVUELO.length; kunaiCuadro(im, KVUELO[i0], 1); kunaiCuadro(im, KVUELO[i1], fase % 1); }
      cx.restore();
    });
    cx.globalAlpha = 1; cx.restore(); return true;
  }
  function dibujarKunaiFx(f) {
    const im = img.kunaiFx; if (!im || !im.width) return;
    const dx = f.dx != null ? f.dx : 1; cx.save(); cx.translate(f.x - S.cam, f.y); kunaiOrienta(dx, f.dy);
    if (f.t < .12) { const k = .85 + f.t / .12 * .3; cx.scale(k, k); kunaiCuadro(im, 8, 1); } else { cx.scale(1.15, 1.15); kunaiCuadro(im, 9, Math.max(0, 1 - (f.t - .12) / .22)); }
    cx.globalAlpha = 1; cx.restore();
  }
  function dibujarSakuraEve() {
    const h = S.h, M = S.M, A = S.hab, now = performance.now() / 1000;
    const st = h._animState || (h._animState = { name: '', start: S.t, lastGrounded: null, landUntil: 0, wallJumps: 0, wallJumpUntil: 0, gliding: false, glideUntil: 0, kunaiT: 0 });
    if (st.lastGrounded === false && h.suelo) st.landUntil = S.t + .15;
    st.lastGrounded = h.suelo;
    if (A && A.pared && A.pared.usos > st.wallJumps) { st.wallJumps = A.pared.usos; st.wallJumpUntil = S.t + 2 / 12; }

    let name = 'idle', progress;
    if (S.fin) name = 'win';
    else if (h.muerto > 0) { name = 'death'; progress = 1 - h.muerto / 1.2; }
    else if (h.aturdido > 0) { name = 'hurt'; progress = 1 - h.aturdido / .28; }
    else if (h.tajoAbajo && h.atk > 0) { name = 'special'; progress = 1 - h.atk / .28; }
    else if (h.atk > 0) { name = 'melee'; progress = 1 - h.atk / .28; }
    else if (h.kunaiT > 0) { name = 'kunai'; progress = 1 - h.kunaiT / .34; }
    else if (A && A.dash && A.dash.t > 0) {
      const elapsed = .16 - A.dash.t;
      if (elapsed < .11) { name = 'slide'; progress = elapsed / .11; }
      else name = 'dash';
    } else if (S.t < st.wallJumpUntil) name = 'wall_jump';
    else if (A && A.pared && A.pared.cling) {
      if ((keys.ArrowUp || keys.KeyW) && h.vy < 0) name = 'wall_climb';
      else if (h.vy > 35) name = 'wall_slide';
      else name = 'wall_grab';
    } else if (!h.suelo) {
      if (A && A.planeando) {
        if (!st.gliding) { st.gliding = true; st.glideUntil = S.t + .3; }
        name = S.t < st.glideUntil ? 'glide_start' : 'glide';
      } else {
        st.gliding = false;
        name = A && A.gancho && A.gancho.on ? 'glide' : (h.vy > 650 ? 'fall' : (h.vy < 0 ? 'jump_rise' : 'jump_fall'));
      }
    } else if (S.t < st.landUntil) { st.gliding = false; name = 'land'; }
    else if (Math.abs(h.vx) > 40) { st.gliding = false; name = Math.abs(h.vx) < 200 ? 'walk' : 'run'; }
    else { st.gliding = false; name = 'idle'; }

    if (window.N1exp) { let ov = null; try { ov = N1exp.elegir(S, h, name, progress, now); } catch (e) { ov = null; } if (ov) { dibujarCuadroExp(ov, st, name); return; } }   // antorcha / empuje / expresión
    const anim = M.animations[name] || M.animations.idle; if (!anim || !anim.frames.length) return;
    if (st.name !== name) { st.name = name; st.start = now; }
    const count = anim.frames.length;
    let idx = progress === undefined ? Math.floor((now - st.start) * anim.fps) : Math.floor(Math.max(0, Math.min(.999999, progress)) * count);
    // correr/caminar: el paso sigue la velocidad real (sin «patinar» los pies al arrancar o frenar)
    if (progress === undefined && (name === 'walk' || name === 'run')) {
      const paso = Math.max(0, Math.min(.05, now - (st.ult == null ? now : st.ult))), k = Math.max(.55, Math.min(1.25, Math.abs(h.vx) / (name === 'walk' ? 140 : 340)));
      st.fase = (st.fase || 0) + paso * anim.fps * k; st.ult = now; idx = Math.floor(st.fase);
    } else st.ult = now;
    if (anim.loop) idx %= count; else idx = Math.min(count - 1, idx);
    const f = anim.frames[idx]; if (!f) return; const im = img[f.file]; if (!im) return;
    // los fotogramas de lanzar kunai y tajo abajo salen de otra hoja (pose en cuclillas dibujada ~23 % más chica); ×1.3 iguala el tamaño de su cabeza con el de correr
    const kAnim = (name === 'kunai' || name === 'special') && !M.sinReescalaKunai ? 1.3 : 1, s = S.alto * 1.155 * kAnim, w = f.w * s, hh = f.h * s, ax = f.ax * s, ay = f.ay * s;
    const groundOffset = h.suelo ? 4 : 0;
    if (window.N1hab) N1hab.sprite = { im, ax, ay, w, hh };
    if (h.inv > 0 && Math.floor(S.t * 20) % 2) return;
    { const al = alturaSombra(h); if (!(window.N1prof && N1prof.sombraHeroe(h, al, ESC_HEROE))) { cx.fillStyle = 'rgba(0,0,0,' + (.25 * (1 - .5 * al)) + ')'; cx.beginPath(); cx.ellipse(h.x - S.cam, (h.pisando ? h.y : G) + 4, 30 * ESC_HEROE * (1 - .3 * al), 7 * ESC_HEROE * (1 - .3 * al), 0, 0, 7); cx.fill(); } }
    cx.save(); cx.translate(h.x - S.cam, h.y + groundOffset); if (h.incl) cx.rotate(h.incl); { const T = fvTransform(h); if (T) { cx.translate(0, T.oy); cx.rotate(T.rot); cx.scale(T.sx, T.sy); } } if (h.dir < 0) cx.scale(-1, 1); cx.drawImage(im, -ax, -ay, w, hh);
    if (S.osc > .2 && img.antorchaAnim) { const fw = img.antorchaAnim.width / 10, fr = Math.floor(S.t * 14) % 10; cx.drawImage(img.antorchaAnim, fr * fw, 0, fw, img.antorchaAnim.height, 14 * ESC_HEROE, -112 * ESC_HEROE, 52 * ESC_HEROE, 52 * ESC_HEROE * img.antorchaAnim.height / fw); }
    cx.restore();
    if (h.atk > 0 && !h.tajoAbajo) { const p = 1 - h.atk / .28; cx.save(); cx.translate(h.x - S.cam, h.y - 60 * ESC_HEROE); cx.scale(h.dir, 1); cx.globalAlpha = Math.sin(p * Math.PI) * .9; cx.strokeStyle = '#fff6c2'; cx.lineWidth = 9 * ESC_HEROE; cx.lineCap = 'round'; cx.beginPath(); cx.arc(10 * ESC_HEROE, 0, 86 * ESC_HEROE, -1.1 + p * .9, .35 + p * .9); cx.stroke(); cx.strokeStyle = '#ffc93c'; cx.lineWidth = 4; cx.stroke(); cx.restore(); }
  }
  /* Dibuja un cuadro de Sakura del arte del Nivel 1 (antorcha, empuje, expresiones; ver expresion-sakura.js). Mismo tamaño, sombra y peso visual que
     el resto de Sumire. Si el cuadro lleva llama, le suma un resplandor cálido que parpadea y una luz propia en la oscuridad (S.lx/S.ly/S.lT). */
  function dibujarCuadroExp(ov, st, name) {
    const h = S.h, s = S.alto * 1.155, w = ov.w * s, hh = ov.h * s, ax = ov.ax * s, ay = ov.ay * s, groundOffset = h.suelo ? 4 : 0;
    st.name = name;
    if (window.N1hab) N1hab.sprite = { im: ov.im, ax, ay, w, hh };
    if (h.inv > 0 && Math.floor(S.t * 20) % 2) return;
    { const al = alturaSombra(h); if (!(window.N1prof && N1prof.sombraHeroe(h, al, ESC_HEROE))) { cx.fillStyle = 'rgba(0,0,0,' + (.25 * (1 - .5 * al)) + ')'; cx.beginPath(); cx.ellipse(h.x - S.cam, (h.pisando ? h.y : G) + 4, 30 * ESC_HEROE * (1 - .3 * al), 7 * ESC_HEROE * (1 - .3 * al), 0, 0, 7); cx.fill(); } }
    cx.save(); cx.translate(h.x - S.cam, h.y + groundOffset); if (h.incl) cx.rotate(h.incl); { const T = fvTransform(h); if (T) { cx.translate(0, T.oy); cx.rotate(T.rot); cx.scale(T.sx, T.sy); } } if (h.dir < 0 && !ov.frontal) cx.scale(-1, 1);   // los cuadros de frente (cámara) no se voltean
    cx.drawImage(ov.im, -ax, -ay, w, hh);
    if (ov.llama) {
      const lx = ov.llama.x * s, ly = ov.llama.y * s, fl = .82 + .12 * Math.sin(S.t * 23 + 1) + .08 * Math.sin(S.t * 37 + 2) + .06 * Math.sin(S.t * 11), R = (70 + ov.llama.r * s * 3) * fl, noche = Math.min(1, S.osc * 1.6);   // de día la llama no alumbra
      cx.globalCompositeOperation = 'lighter';
      const g = cx.createRadialGradient(lx, ly, 0, lx, ly, R); g.addColorStop(0, 'rgba(255,196,96,' + (.32 * noche * fl) + ')'); g.addColorStop(.35, 'rgba(255,128,36,' + (.2 * noche * fl) + ')'); g.addColorStop(1, 'rgba(255,90,0,0)');
      cx.fillStyle = g; cx.fillRect(lx - R, ly - R, R * 2, R * 2); cx.globalCompositeOperation = 'source-over';
      S.lx = h.x + (h.dir < 0 ? -lx : lx); S.ly = h.y + groundOffset + ly; S.lT = S.t;
    }
    cx.restore();
    if (h.atk > 0 && !h.tajoAbajo && !ov.sinArco) { const p = 1 - h.atk / .28; cx.save(); cx.translate(h.x - S.cam, h.y - 60 * ESC_HEROE); cx.scale(h.dir, 1); cx.globalAlpha = Math.sin(p * Math.PI) * .9; cx.strokeStyle = '#fff6c2'; cx.lineWidth = 9 * ESC_HEROE; cx.lineCap = 'round'; cx.beginPath(); cx.arc(10 * ESC_HEROE, 0, 86 * ESC_HEROE, -1.1 + p * .9, .35 + p * .9); cx.stroke(); cx.strokeStyle = '#ffc93c'; cx.lineWidth = 4; cx.stroke(); cx.restore(); }
  }
  function emoteExp() { if (window.N1exp && S && S.h && !(S.h.inv > 0 && Math.floor(S.t * 20) % 2)) { try { N1exp.dibujarEmote(cx, S, S.h, ESC_HEROE); } catch (e) {} } }
  const alturaSombra = h => Math.max(0, Math.min(1, ((h.pisando ? h.y : G) - h.y) / 220));
  // peso visual (estirar/aplastar/inclinar); se omite en las habilidades que ya tienen su propia pose (pared, dash, planeo, gancho)
  function fvTransform(h) {
    const A = S.hab; if (!window.FisicaVisual || !S.fv) return null;
    if (A && ((A.pared && A.pared.cling) || (A.dash && A.dash.t > 0) || A.planeando || (A.gancho && A.gancho.on)) || h.muerto > 0 || h.aturdido > 0) return null;
    return FisicaVisual.transformar(S.fv, { suelo: h.suelo, vy: h.vy, vx: h.vx, vmax: 340, vref: 1000, amp: .55 });
  }
  function dibujarHeroe() {
    if (window.N1hab) N1hab.estelas();
    const h = S.h, M = S.M; let set = 'idle', fps = 8, idx = 0;
    if (M.animations && (S.heroeId === 'sakura' || S.heroeId === 'kage')) { dibujarSakuraEve(); emoteExp(); return; }
    if (h.muerto > 0) set = 'death'; else if (h.aturdido > 0) set = 'hurt'; else if (h.atk > 0) set = 'atk'; else if (!h.suelo) set = 'jump'; else if (Math.abs(h.vx) > 40) { set = 'run'; fps = 26; }
    const arr = M[set] || M.idle;
    if (set === 'atk') idx = Math.min(arr.length - 1, Math.floor((1 - h.atk / .28) * arr.length)); else if (set === 'jump') idx = h.vy < -300 ? 0 : h.vy < -60 ? 1 : h.vy < 260 ? Math.min(2, arr.length - 1) : arr.length - 1;
    else if (set === 'hurt' || set === 'death') idx = Math.min(arr.length - 1, Math.floor(S.t * 12) % arr.length); else { h.anim += (1 / 60) * fps; idx = Math.floor(h.anim) % arr.length; }
    const f = arr[Math.min(idx, arr.length - 1)], im = img['h:' + set + ':' + Math.min(idx, arr.length - 1)] || img['h:idle:0']; if (!im || !f) return;
    const s = S.alto, w = f.w * s, hh = f.h * s, ax = f.ax * s, ay = f.ay * s; if (window.N1hab) N1hab.sprite = { im, ax, ay, w, hh }; if (h.inv > 0 && Math.floor(S.t * 20) % 2) return;
    { const al = alturaSombra(h); if (!(window.N1prof && N1prof.sombraHeroe(h, al, ESC_HEROE))) { cx.fillStyle = 'rgba(0,0,0,' + (.25 * (1 - .5 * al)) + ')'; cx.beginPath(); cx.ellipse(h.x - S.cam, (h.pisando ? h.y : G) + 4, 30 * ESC_HEROE * (1 - .3 * al), 7 * ESC_HEROE * (1 - .3 * al), 0, 0, 7); cx.fill(); } }
    cx.save(); cx.translate(h.x - S.cam, h.y); if (h.incl) cx.rotate(h.incl); { const T = fvTransform(h); if (T) { cx.translate(0, T.oy); cx.rotate(T.rot); cx.scale(T.sx, T.sy); } } if (h.dir < 0) cx.scale(-1, 1); cx.drawImage(im, -ax, -ay, w, hh);
    if (S.osc > .2 && img.antorchaAnim) { const fw = img.antorchaAnim.width / 10, fr = Math.floor(S.t * 14) % 10; cx.drawImage(img.antorchaAnim, fr * fw, 0, fw, img.antorchaAnim.height, 14 * ESC_HEROE, -112 * ESC_HEROE, 52 * ESC_HEROE, 52 * ESC_HEROE * img.antorchaAnim.height / fw); }
    cx.restore();
    if (h.atk > 0 && !h.tajoAbajo) { const p = 1 - h.atk / .28; cx.save(); cx.translate(h.x - S.cam, h.y - 60 * ESC_HEROE); cx.scale(h.dir, 1); cx.globalAlpha = Math.sin(p * Math.PI) * .9; cx.strokeStyle = '#fff6c2'; cx.lineWidth = 9 * ESC_HEROE; cx.lineCap = 'round'; cx.beginPath(); cx.arc(10 * ESC_HEROE, 0, 86 * ESC_HEROE, -1.1 + p * .9, .35 + p * .9); cx.stroke(); cx.strokeStyle = '#ffc93c'; cx.lineWidth = 4; cx.stroke(); cx.restore(); }
  }
  /* Luz propia de TODO lo que el estudiante tiene que leer o tocar en un acertijo (faroles, bloques, dianas, antorchas, piedras numeradas,
   * plataformas de la carreta), esté como esté, para que en la cueva nada quede a oscuras. Solo lo que está en pantalla (o casi). */
  function lucesAcertijos(L) {
    const a = S.cam - 220, b = S.cam + W + 220, pon = (x, y, r) => { if (x > a && x < b) L.push({ x, y, r }); };
    S.est.forEach(e => {
      if (e.x0 > b || e.x0 + e.ancho < a) return;
      if (e.mecanica === 'piedras') { S.N.plat.forEach(p => { if (p.tipo === 'piedra_num' && p.estado !== 'caida' && p.X > e.x0 - 60 && p.X < e.x0 + e.ancho + 60) pon(p.X + p.w / 2, platY(p) - 20, 130); }); return; }
      if (e.mecanica === 'empujar_carreta') { e.pads.forEach(p => pon(p.x, G - 55, 135)); if (e.cart) pon(e.cart.x, G - 60, 140); return; }
      e.objetos.forEach(o => {
        if (o.estado === 'roto') return;
        if (e.mecanica === 'antorchas' && o.estado === 'encendida') pon(o.x, o.y, 210);
        else if (o.estado === 'encendido') pon(o.x, o.y - 20, 150);
        else if (e.mecanica === 'diana') pon(o.x, o.y + 12, 155);
        else if (e.mecanica === 'antorchas') pon(o.x, o.y + 10, 135);
        else pon(o.x, o.y - 15, 140);
      });
    });
  }
  /* Los números del acertijo se vuelven a escribir ENCIMA de la oscuridad y de la viñeta (solo en la cueva): así siempre se leen a todo brillo,
   * estén donde estén en la pantalla. Mismas posiciones y colores que en el dibujo normal. */
  function etiquetasAcertijos() {
    const a = S.cam - 60, b = S.cam + W + 60, al = clamp((S.osc - .15) * 3, 0, 1), dib = (t, x, y, tam, col) => { if (x > a && x < b) { cx.globalAlpha = al; etiqueta(String(t), x - S.cam, y, tam, col); } };
    S.est.forEach(e => {
      if (e.x0 > b || e.x0 + e.ancho < a) return;
      if (e.mecanica === 'piedras') { S.N.plat.forEach(p => { if (p.tipo === 'piedra_num' && p.estado !== 'caida' && p.valor !== null && p.valor !== undefined && p.X > e.x0 - 60 && p.X < e.x0 + e.ancho + 60) dib(p.valor, p.X + p.w / 2, platY(p) - 14, 26, p.fija ? '#fff' : '#ffe27a'); }); return; }
      if (e.mecanica === 'empujar_carreta') { e.pads.forEach(p => dib(p.valor, p.x, G - 40, 26, '#fff')); return; }
      e.objetos.forEach(o => {
        if (e.mecanica === 'encender_farol') dib(o.valor, o.x, o.y - 4, 38, '#fff');
        else if (e.mecanica === 'romper_bloques') { if (o.estado !== 'roto') dib(o.valor, o.x, o.y + Math.sin(S.t * 2 + o.x) * 4, 38, '#fff'); }
        else if (e.mecanica === 'diana') { if (o.estado !== 'fallada') dib(o.valor, o.x, o.y + 62, 34, '#fff'); }
        else if (e.mecanica === 'antorchas') dib(o.valor, o.x, o.y + 70, 36, o.estado === 'encendida' ? '#ffe27a' : '#fff');
      });
    });
    cx.globalAlpha = 1;
  }
  function luces() {
    const L = [], h = S.h, fl = 1 + Math.sin(S.t * 13) * .04 + Math.sin(S.t * 31) * .03;
    L.push({ x: h.x, y: h.y - 70, r: S.luz * fl });
    if (S.lT !== undefined && S.t - S.lT < .15) L.push({ x: S.lx, y: S.ly, r: S.luz * .6 * fl });   // la llama de la antorcha alumbra donde está dibujada (expresion-sakura.js)
    S.ckp.forEach(c => { if (c.zona === 'cueva' && Math.abs(c.x - h.x) < 900) L.push({ x: c.x, y: G - 100, r: c.activo ? 290 : 110 }); });
    const LZ = { cristal: 125, hongo: 105, hongoGigante: 135, floresLuz: 120, altar: 200, cristalesTecho: 135 }; S.N.deco.forEach(d => { if (d.zona === 'cueva' && LZ[d.tipo] && Math.abs(d.x - h.x) < 800) L.push({ x: d.x, y: d.techo ? 110 : d.tipo === 'altar' ? G - 90 : G - 50, r: LZ[d.tipo] }); });
    S.items.forEach(i => { if (!i.tomado && (i.tipo === 'frasco' || i.tipo === 'llave' || i.tipo === 'corazon') && Math.abs(i.x - h.x) < 800) L.push({ x: i.x, y: i.y, r: 110 }); });
    lucesAcertijos(L);
    N1elem.luces(L); if (window.N1dir) N1dir.luces(L); S.shur.forEach(s => L.push({ x: s.x, y: s.y, r: 55 })); return L;
  }
  function oscuridad() {
    if (S.osc < .02) return; ox.globalCompositeOperation = 'source-over'; ox.setTransform(1, 0, 0, 1, 0, 0); ox.clearRect(0, 0, oc.width, oc.height); ox.setTransform(1, 0, 0, 1, 60, 420); ox.fillStyle = 'rgba(3,1,10,' + (.965 * S.osc) + ')'; ox.fillRect(-60, -420, W + 120, H + 700); ox.globalCompositeOperation = 'destination-out';
    luces().forEach(l0 => { const fl = window.N1amb ? N1amb.parpadeo(l0.x, l0.r) : 1, l = { x: l0.x, y: l0.y, r: l0.r * fl }, x = l.x - S.cam, y = l.y; if (x < -l.r || x > W + l.r) return; const g = ox.createRadialGradient(x, y, 0, x, y, l.r); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.55, 'rgba(0,0,0,.85)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ox.fillStyle = g; ox.fillRect(x - l.r, y - l.r, l.r * 2, l.r * 2); });
    ox.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(oc, -60, -420);
    const AL = []; lucesAcertijos(AL); AL.forEach(l => { const x = l.x - S.cam, hg = cx.createRadialGradient(x, l.y, 0, x, l.y, l.r * .55); hg.addColorStop(0, 'rgba(255,214,130,' + .2 * S.osc * (window.N1amb ? N1amb.parpadeo(l.x, l.r) : 1) + ')'); hg.addColorStop(1, 'rgba(255,214,130,0)'); cx.fillStyle = hg; cx.fillRect(x - l.r, l.y - l.r, l.r * 2, l.r * 2); });
    const h = S.h, lz = S.luz * (window.N1amb ? N1amb.parpadeo(h.x, S.luz) : 1), g = cx.createRadialGradient(h.x - S.cam, h.y - 70, 0, h.x - S.cam, h.y - 70, lz); g.addColorStop(0, 'rgba(255,170,60,' + .16 * S.osc + ')'); g.addColorStop(1, 'rgba(255,120,20,0)'); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    N1elem.ojos();
  }
  function dibujar() {
    if (!S || !cx) return;
    if (cx.limpiar) cx.limpiar();
    const sh = S.shake > 0 ? (Math.random() - .5) * 10 * S.shake * 4 : 0; cx.save(); cx.translate(sh, sh); if (window.N1cam) N1cam.antes(cx); cx.clearRect(-60, -420, W + 120, H + 700);
    if (S.nivel2) fondoDesiertoNoche(1);
    else { if (S.mezcla < .98) { if (!(window.N1f3d && N1f3d.dibuja(cx, S.cam, W, H, S.t)) && !(window.N1fr && N1fr.dibuja(cx, S.cam, W, H, S.t))) fondoBosque(1); } if (S.mezcla > .02) fondoCueva(S.mezcla); }
    if (window.N1dir && !S.nivel2) N1dir.fondo();
    if (!S.nivel2) decorado('atras'); suelos(); if (!S.nivel2) filoSuelo(); plataformas(); estacionesDibujo(); N1elem.dibujar('atras'); if (window.N1prof) N1prof.sombras(); if (window.N1persp) N1persp.suelo(cx); if (window.N1hab) N1hab.mundo();
    S.items.forEach(i => { if (i.tomado || i.x < S.cam - 60 || i.x > S.cam + W + 60) return; const im = { onigiri: img.onigiri, frasco: img.frasco, corazon: img.corazon, llave: img.llave }[i.tipo] || img.pergamino, w = { onigiri: 46, frasco: 46, corazon: 54, llave: 52 }[i.tipo] || 52; if (im) { const brilla = i.tipo === 'corazon' || i.tipo === 'llave'; if (brilla) { cx.save(); cx.shadowColor = '#ffe27a'; cx.shadowBlur = 14; } sprite(im, i.x - S.cam - w / 2, i.y - im.height * w / im.width / 2 + Math.sin(S.t * 3 + i.x) * 5, w, im.height * w / im.width); if (brilla) cx.restore(); } });
    if (window.N1vida && !S.nivel2) { N1vida.cesped(false); N1vida.criaturas(); }   // césped de atrás, mariposas, pajaritos, polvo (vida.js)
    cx.save(); cx.shadowColor = '#ff2036'; cx.shadowBlur = 16; N1elem.dibujar('enemigos'); cx.restore(); focoHeroe(); cx.save(); cx.shadowColor = '#ffffff'; cx.shadowBlur = 8; dibujarHeroe(); cx.restore(); if (window.N1hab) N1hab.encima(); N1elem.dibujar('frente');
    S.kfx.forEach(dibujarKunaiFx);
    S.shur.forEach(s => { if (s.kunai && dibujarKunai(s)) return; const im = img.shuriken; if (!im) return; const fw = im.width / 8, f = Math.floor(S.t * 20) % 8; cx.drawImage(im, f * fw, 0, fw, im.height, s.x - S.cam - 40, s.y - 40, 80, 80 * im.height / fw); });
    if (!S.nivel2) decorado('frente'); if (window.N1toq && !S.nivel2) N1toq.dibujar(); if (window.N1dir && !S.nivel2) N1dir.mundo();
    S.part.forEach(p => { cx.globalAlpha = clamp(p.t * 2, 0, 1); cx.fillStyle = p.col; cx.fillRect(p.x - S.cam - p.r / 2, p.y - p.r / 2, p.r, p.r); }); cx.globalAlpha = 1;
    if (window.N1amb && !S.nivel2) { N1amb.dibujar(); N1amb.luces(); }
    if (!S.nivel2 && S.mezcla < .5) S.hojas.forEach(l => { cx.save(); cx.translate(l.x, l.y); cx.rotate(l.r); cx.fillStyle = 'rgba(120,200,90,.75)'; cx.beginPath(); cx.ellipse(0, 0, l.s, l.s * .35, 0, 0, 7); cx.fill(); cx.restore(); });
    if (window.N1prof) N1prof.frente();   // primer plano desenfocado (pasa por delante del héroe)
    if (window.N1cam) N1cam.luces(cx);    // luces aditivas (camara.js)
    oscuridad(); if (window.N1atm && !S.nivel2) { try { N1atm.encima(); } catch (e) {} } if (window.N1dir && !S.nivel2) N1dir.encima();
    S.textos.forEach(t => { cx.globalAlpha = clamp(t.t * 2, 0, 1); etiqueta(t.s, t.x - S.cam, t.y, 22, t.col); }); cx.globalAlpha = 1;
    if (window.N1mej) N1mej.encima(cx, S, W, H);
    const v = cx.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, H * .95); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(10,0,30,.45)'); cx.fillStyle = v; cx.fillRect(-60, -420, W + 120, H + 700);
    if (S.osc > .15) etiquetasAcertijos();
    if (S.flash > 0) { cx.fillStyle = 'rgba(255,60,60,' + S.flash * 1.2 + ')'; cx.fillRect(-60, -420, W + 120, H + 700); }
    if (S.apunta) mira(); cx.restore(); if (window.N1persp) N1persp.encima(cx); if (window.N1cam) N1cam.encima(cx); if (root) root.classList.toggle('pausado', !!S.pausa); if (window.N1gfx && !S.nivel2) N1gfx.post(cx, S, W, H); hud();
  }
  function mira() {
    const a = S.apunta, h = S.h; a.t += 1 / 60; cx.fillStyle = 'rgba(10,4,30,.35)'; cx.fillRect(-60, -420, W + 120, H + 700);
    a.lst.forEach((q, i) => { const xx = q.x - S.cam; cx.strokeStyle = i === a.sel ? '#ffe27a' : 'rgba(255,255,255,.4)'; cx.lineWidth = i === a.sel ? 4 : 2; cx.beginPath(); cx.arc(xx, q.y, 56 + (i === a.sel ? Math.sin(a.t * 10) * 4 : 0), 0, 7); cx.stroke(); if (i === a.sel) { cx.setLineDash([10, 8]); cx.beginPath(); cx.moveTo(h.x - S.cam + h.dir * 30, h.y - 58); cx.lineTo(xx, q.y); cx.stroke(); cx.setLineDash([]); } });
    etiqueta('Elige con ← →  ·  suelta F para lanzar', W / 2, H - 70, 18, '#ffe27a');
  }
  function caja(x, y, w, h, r, fill, stroke) { cx.beginPath(); cx.roundRect ? cx.roundRect(x, y, w, h, r) : cx.rect(x, y, w, h); cx.fillStyle = fill; cx.fill(); if (stroke) { cx.lineWidth = 2; cx.strokeStyle = stroke; cx.stroke(); } }
  core.caja = caja;
  function tecla(t, x, y) { cx.font = '20px Lilita One,Inter,sans-serif'; const w = Math.max(40, cx.measureText(t).width + 22); caja(x, y, w, 42, 8, '#f4ead0', '#7a5a2a'); cx.fillStyle = 'rgba(0,0,0,.2)'; cx.fillRect(x + 4, y + 34, w - 8, 5); cx.fillStyle = '#2a1a0a'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(t, x + w / 2, y + 20); return w; }
  /* Preguntas sin responder: marca en la barra del camino y aviso para devolverse sin llegar a la meta. */
  function pendientes() {
    const h = S.h, medio = e => e.x0 + e.ancho / 2, atras = S.est.filter(e => !e.resuelta && h.x > e.x0 + e.ancho + 600);
    const signo = (x, y, r) => { cx.fillStyle = '#e8243c'; cx.strokeStyle = '#fff'; cx.lineWidth = 3; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fill(); cx.stroke(); cx.fillStyle = '#fff'; cx.font = 'bold ' + Math.round(r * 1.4) + 'px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('?', x, y + 1); };
    cx.save();
    atras.forEach(e => {
      signo(20 + (W - 40) * medio(e) / S.N.ancho, H - 32, 13 + Math.sin(S.t * 6) * 2);
      const x = medio(e) - S.cam; if (x > 30 && x < W - 30) signo(x, 190 + Math.sin(S.t * 5) * 8, 22);
      if (!e.avisada) { e.avisada = true; S.aviso = { t: 3.5, s: '¡OJO! DEJASTE UNA PREGUNTA ATRÁS' }; }
    });
    // también al devolverse: el aviso sigue hasta que la responda
    const faltan = S.est.filter(e => !e.resuelta && e.avisada);
    if (faltan.length && !S.estSel) {
      const cerca = faltan.reduce((a, b) => Math.abs(medio(b) - h.x) < Math.abs(medio(a) - h.x) ? b : a), izq = medio(cerca) < h.x;
      const t = (izq ? '◀ DEVUÉLVETE' : 'SIGUE ▶') + ' · falta' + (faltan.length > 1 ? 'n ' + faltan.length + ' preguntas' : ' 1 pregunta') + ' a ' + Math.round(Math.abs(medio(cerca) - h.x) / 50) + ' m';
      cx.font = '22px Lilita One,Inter,sans-serif'; const tw = cx.measureText(t).width + 40; caja(W / 2 - tw / 2, 132, tw, 40, 12, 'rgba(150,12,36,.92)', '#fff'); cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(t, W / 2, 153);
    }
    cx.restore();
  }
  function hud() {
    const h = S.h;
    if (window.NJAudio) { const I = ICONO_SONIDO; cx.save(); cx.globalAlpha = .8; caja(I.x, I.y + 4, I.w, I.h - 8, 10, 'rgba(10,4,30,.55)', 'rgba(255,201,60,.6)'); cx.font = '22px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = '#fff'; cx.fillText(NJAudio.silenciado() ? '🔇' : '🔊', I.x + I.w / 2, I.y + I.h / 2); cx.restore(); }
    for (let i = 0; i < S.vidaMax; i++) { cx.fillStyle = i < h.vida ? '#ff4d6d' : 'rgba(255,255,255,.18)'; cx.font = '30px sans-serif'; cx.textAlign = 'left'; cx.textBaseline = 'top'; cx.fillText('♥', 20 + i * 36, 14); if (h.vida > 0 && i === h.vida - 1) { cx.fillStyle = '#ffd54a'; cx.globalAlpha = .8; cx.fillRect(20 + i * 36 - 4, 10, 8, 8); cx.globalAlpha = 1; } }
    caja(20, 58, 120, 32, 8, 'rgba(10,4,30,.55)', 'rgba(255,201,60,.6)'); cx.font = '16px Lilita One,Inter,sans-serif'; cx.fillStyle = '#ffe27a'; cx.textAlign = 'left'; cx.fillText('📜 ' + S.pergaminos, 32, 65);
    const res = S.est.filter(e => e.resuelta).length; caja(W - 220, 14, 200, 38, 10, 'rgba(10,4,30,.55)', 'rgba(255,201,60,.6)'); cx.textAlign = 'center'; cx.fillStyle = '#fff'; cx.font = '15px Lilita One,Inter,sans-serif'; cx.fillText('PREGUNTAS ' + res + '/' + S.est.length, W - 120, 26);
    if (S.osc > .3) { caja(W - 220, 58, 200, 26, 8, 'rgba(10,4,30,.55)', 'rgba(255,150,40,.6)'); cx.fillStyle = '#ff9a3a'; cx.fillRect(W - 214, 64, 188 * clamp((S.luz - 100) / 160, 0, 1), 14); cx.font = '12px sans-serif'; cx.fillStyle = '#fff'; cx.fillText('🔥 LUZ', W - 170, 72); }
    const px = 20 + (W - 40) * clamp(h.x / S.N.ancho, 0, 1); cx.fillStyle = 'rgba(255,255,255,.2)'; cx.fillRect(20, H - 16, W - 40, 5); cx.fillStyle = '#ffc93c'; cx.fillRect(20, H - 16, px - 20, 5);
    S.est.forEach(e => { cx.fillStyle = e.resuelta ? '#7dff9a' : '#fff'; cx.fillRect(20 + (W - 40) * (e.x0 + e.ancho / 2) / S.N.ancho - 2, H - 20, 4, 13); }); cx.fillStyle = '#c84'; cx.fillRect(20 + (W - 40) * S.N.cueva.x / S.N.ancho - 2, H - 22, 4, 17); cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(px, H - 13, 8, 0, 7); cx.fill();
    /* columna izquierda del HUD: debajo de pergaminos, barra de poder e iconos de poderes; las cajas de gemas, retos y secretos se apilan desde S.hudY (antes se pisaban) */
    pendientes();
    S.hudY = S.hab ? (S.hab.orden.length ? 176 : 124) : 98;
    N1elem.hud(cx, caja);
    if (window.N1hab) N1hab.hud(cx, caja);
    if (window.N1dir) N1dir.hud(cx, caja);
    const e = S.estSel;
    if (e) {
      const t = e.ac.enunciado; let fs = 38; cx.font = '' + fs + 'px Lilita One,Inter,sans-serif'; while (cx.measureText(t).width > W - 160 && fs > 22) { fs--; cx.font = '' + fs + 'px Lilita One,Inter,sans-serif'; } const tw = Math.min(W - 60, cx.measureText(t).width + 60);
      caja(W / 2 - tw / 2, 14, tw, e.pistaVisible ? 108 : 66, 14, 'rgba(18,8,51,.88)', '#ffc93c'); cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(t, W / 2, 47);
      if (e.pistaVisible) { cx.font = '22px Inter,system-ui,sans-serif'; cx.fillStyle = '#ffe27a'; cx.fillText('💡 Pista: ' + pista(e), W / 2, 100); }
    }
    if (S.aviso && S.aviso.t > 0) { cx.globalAlpha = clamp(S.aviso.t, 0, 1); cx.font = '30px Lilita One,Inter,sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; const tw = cx.measureText(S.aviso.s).width + 70; caja(W / 2 - tw / 2, 150, tw, 62, 14, 'rgba(18,8,51,.85)', '#ffc93c'); cx.fillStyle = '#ffe27a'; cx.fillText(S.aviso.s, W / 2, 182); cx.globalAlpha = 1; }
    if (window.N1guia) { try { N1guia.hud(cx, caja, S); } catch (e) {} }
    if (S.tip && !S.apunta) {
      const t = S.tip; cx.font = '16px Inter,system-ui,sans-serif'; const tw = Math.min(W - 60, cx.measureText(t.txt).width + 40); let kw = 0; t.teclas.forEach(k => { cx.font = '20px Lilita One,Inter,sans-serif'; kw += Math.max(40, cx.measureText(k).width + 22) + 8; });
      const bw = Math.min(W - 40, Math.max(tw, kw + 40)), bx = W / 2 - bw / 2, by = H - 150, pulso = 1 + Math.sin(S.t * 6) * .03;
      cx.save(); cx.translate(W / 2, by + 50); cx.scale(pulso, pulso); cx.translate(-W / 2, -by - 50); caja(bx, by, bw, 100, 14, 'rgba(18,8,51,.92)', '#ffc93c');
      let kx = W / 2 - kw / 2 + 4; t.teclas.forEach(k => { kx += tecla(k, kx, by + 10) + 8; });
      cx.font = '16px Inter,system-ui,sans-serif'; cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(t.txt, W / 2, by + 74); cx.restore();
      if (img.sensei) { const sw = 84, sh = img.sensei.height * sw / img.sensei.width; sprite(img.sensei, bx - sw + 14, by + 104 - sh, sw, sh); }
    }
    if (S.pausa) {
      cx.fillStyle = 'rgba(8,3,24,.78)'; cx.fillRect(0, 0, W, H);
      cx.fillStyle = '#ffc93c'; cx.font = '52px Lilita One,Inter,sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('PAUSA', W / 2, H / 2 - 120);
      pausaBotones().forEach((b, i) => { caja(b.x, b.y, b.w, b.h, 14, i===0?'rgba(255,201,60,.24)':'rgba(255,255,255,.08)', i===0?'#ffc93c':'rgba(255,255,255,.35)'); cx.font = '22px Lilita One,Inter,sans-serif'; cx.fillStyle = i===0?'#ffe27a':'#fff'; cx.textAlign='center'; cx.textBaseline='middle'; cx.fillText(b.t, b.x+b.w/2, b.y+b.h/2+1); });
      cx.font = '16px Inter,system-ui,sans-serif'; cx.fillStyle = '#d9d2ff'; cx.textAlign='center'; cx.fillText('ESC/P seguir · R reintentar · U dojo · M sonido · Q salir', W / 2, H / 2 + 220);
      if (window.NJAudio) { cx.fillStyle = '#ffe27a'; cx.fillText(NJAudio.silenciado() ? 'Sonido: apagado' : 'Sonido: activado', W / 2, H / 2 + 248); }
    }
  }

  window.Nivel1 = { iniciar, cerrar, _estado: () => S, _debug: { G, DT, paso: n => { for (let i = 0; i < (n || 1); i++) paso(DT); }, keys } };
})();
