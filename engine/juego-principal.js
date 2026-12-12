/* engine/juego-principal.js — script principal de Ninja Multiplicación.
   Antes vivía dentro de index.html (≈8 700 líneas). Se movió AQUÍ SIN CAMBIAR NINGUNA LÍNEA DE LÓGICA para que TypeScript
   pueda revisarlo y el navegador lo guarde en caché. Se carga en el mismo lugar y orden que antes (script clásico, sin defer). */

'use strict';
/* ═══════════════════════════════════════════════════
   MATES NINJA — v10
   • Salto normal (alcanza primera plataforma)
   • 15 preguntas por nivel
   • 10 niveles normales + pantalla victoria + modo difícil
   • Tutorial en pantalla nivel 1 (5s, no intrusivo)
   • Vida extra opcional mitad de nivel (×12)
═══════════════════════════════════════════════════ */

const CV = /** @type {HTMLCanvasElement} */ (document.getElementById('c'));
const CX = CV.getContext('2d');
// Brillo (shadowBlur) limitado: es la operación más cara del canvas. Los brillos grandes (14-55 px) pasan a 6 px.
(function(){
  const d=Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype,'shadowBlur');
  if(!d||!d.set)return;
  const MAXB=6;   // tope en calidad alta; NinjaCalidad.sombra lo reduce (media ×0,5 · baja ×0)
  Object.defineProperty(CX,'shadowBlur',{configurable:true,
    get(){return d.get.call(CX);},
    set(v){ const lite=(typeof _perfMode!=='undefined'&&_perfMode==='lite'); const M=window.NinjaCalidad?MAXB*window.NinjaCalidad.sombra:MAXB; d.set.call(CX,lite?0:(v>M?M:v)); }});
})();
let W = CV.width = window.innerWidth;
let H = CV.height = window.innerHeight;
function resizeCanvas(){
  W=CV.width=window.innerWidth;
  H=CV.height=window.innerHeight;
  if(GS && GS.running) layoutLevel();
}
window.addEventListener('resize', resizeCanvas);
document.addEventListener('fullscreenchange', ()=>{ setTimeout(resizeCanvas, 120); });
document.addEventListener('webkitfullscreenchange', ()=>{ setTimeout(resizeCanvas, 120); });

// ── AUDIO ──
const AC = new (window.AudioContext||window.webkitAudioContext)();
const uAC = () => { if(AC.state==='suspended' && !_muted) AC.resume(); }; // respects mute — never auto-resumes when muted
function tone(f,t,d,v,t0=0){
  if(_muted)return; // skip creating oscillator/gain nodes entirely while muted —
  // they were being built (and scheduled) on every call even with no audible
  // output, and the background music alone calls this ~8x every 200ms, which
  // adds up over a long session.
  try{ const o=AC.createOscillator(),g=AC.createGain(); o.connect(g);g.connect(AC.destination);
    o.type=t;o.frequency.value=f; const ts=AC.currentTime+t0;
    g.gain.setValueAtTime(v,ts); g.gain.exponentialRampToValueAtTime(.001,ts+d);
    o.start(ts);o.stop(ts+d+.01); }catch(e){}
}
const SFX={
  jump:   ()=>{ if(_muted)return; const o=AC.createOscillator(),g=AC.createGain(); o.connect(g);g.connect(AC.destination);
    o.type='square';o.frequency.setValueAtTime(200,AC.currentTime);o.frequency.linearRampToValueAtTime(500,AC.currentTime+.13);
    g.gain.setValueAtTime(.1,AC.currentTime);g.gain.exponentialRampToValueAtTime(.001,AC.currentTime+.15);o.start();o.stop(AC.currentTime+.17); },
  land:   ()=>tone(110,'square',.05,.07),
  coin:   ()=>{ tone(880,'square',.06,.12); tone(1100,'square',.07,.12,.07); },
  attack: ()=>{ // quick blade "shing" — sharp downward pitch sweep instead of two flat blips
    if(_muted)return;
    try{ const o=AC.createOscillator(),g=AC.createGain(); o.connect(g);g.connect(AC.destination);
      o.type='triangle';o.frequency.setValueAtTime(1400,AC.currentTime);o.frequency.exponentialRampToValueAtTime(420,AC.currentTime+.09);
      g.gain.setValueAtTime(.13,AC.currentTime);g.gain.exponentialRampToValueAtTime(.001,AC.currentTime+.1);o.start();o.stop(AC.currentTime+.11);
    }catch(e){}
    tone(200,'sawtooth',.05,.1,.04); },
  correct:()=>{ [523,659,784,1047].forEach((f,i)=>tone(f,'square',.09,.14,i*.07)); },
  wrong:  ()=>{ tone(200,'sawtooth',.12,.2); tone(150,'sawtooth',.14,.16,.13); },
  explode:()=>{ [300,200,150,100].forEach((f,i)=>tone(f,'sawtooth',.1,.18,i*.06)); },
  die:    ()=>{ [440,330,220,110].forEach((f,i)=>tone(f,'square',.12,.18,i*.11)); },
  clear:  ()=>{ [523,659,784,1047,1319,1568].forEach((f,i)=>tone(f,'triangle',.12,.16,i*.08)); },
  win:    ()=>{ [262,330,392,523,659,784,1047,1319].forEach((f,i)=>tone(f,'square',.14,.18,i*.1)); },
  tick:   ()=>tone(440,'square',.04,.08),
  combo:  ()=>{ tone(1319,'square',.07,.18); tone(1760,'square',.09,.2,.09); },
  life:   ()=>{ [523,784,1047,1568].forEach((f,i)=>tone(f,'triangle',.1,.18,i*.08)); },
};
// ── MUTE ── suspends the whole AudioContext, which silences every sound
// source at once (music + every SFX oscillator) without needing to touch
// each individual sound. Persisted so a muted classroom stays muted next
// time the page loads.
let _muted=false;
try{ _muted = localStorage.getItem('ninja_mult_muted')==='1'; }catch(e){}
function toggleMute(){
  _muted=!_muted;
  try{ uAC(); if(_muted) AC.suspend(); else AC.resume(); }catch(e){}
  try{ localStorage.setItem('ninja_mult_muted', _muted?'1':'0'); }catch(e){}
  _updateMuteButtons();
}
function _updateMuteButtons(){
  const label = _muted ? '🔇 SONIDO: OFF' : '🔊 SONIDO: ON';
  const b1=document.getElementById('btnMutePause'); if(b1) b1.textContent=label;
  const b2=document.getElementById('btnMuteMenu'); if(b2) b2.textContent=_muted?'🔇 SONIDO':'🔊 SONIDO';
}
if(_muted){ try{ AC.suspend(); }catch(e){} }
document.addEventListener('DOMContentLoaded', _updateMuteButtons);
setTimeout(_updateMuteButtons, 0);

// ── FIRST-TIME TUTORIAL ── shown once (per browser) so a new student
// doesn't have to guess the controls. Purely informational — never blocks
// anything the player already knows, one click ("SALTAR") skips it forever.
const TUT_KEY='ninja_mult_tutorial_seen_v1';
const TUT_STEPS=[
  {icon:'🕹️', pose:'caer_1', text:'← → o A / D para MOVERTE<br>↑ / W / ESPACIO para SALTAR'},
  {icon:'⏫', pose:'aterrizar', text:'Mantén el salto presionado<br>para saltar MÁS ALTO'},
  {icon:'⚔️', pose:'girar_mundo', text:'F para DISPARAR<br>X para un disparo especial'},
  {icon:'✖️', pose:'pensando', text:'¡Resuelve la tabla que aparece<br>para atacar al enemigo!'},
];
// En teléfono/tableta (detectado solo) las instrucciones hablan de los botones en pantalla, no del teclado.
const TUT_STEPS_M=[
  {icon:'👆', pose:'caer_1', text:'Usa los botones ◀ ▶ de la pantalla<br>para MOVERTE y ⬆ para SALTAR'},
  {icon:'⏫', pose:'aterrizar', text:'Mantén ⬆ presionado<br>para saltar MÁS ALTO'},
  {icon:'⚔️', pose:'girar_mundo', text:'Toca los botones de ataque<br>para DISPARAR y usar tu poder'},
  TUT_STEPS[3],
];
let _tutIdx=0;
function tutRender(){
  const s=((window.NinjaDevice&&NinjaDevice.esMovil())?TUT_STEPS_M:TUT_STEPS)[_tutIdx];
  // Sakura y Antarez (poses nuevas de assets/nivel4/heroe); si una imagen falla se muestra el emoji de siempre
  document.getElementById('tutStepIcon').innerHTML=s.pose?['sakura','antarez'].map(h=>`<img src="assets/nivel4/heroe/${h}/${s.pose}.png" alt="" draggable="false" style="height:92px;margin:0 6px;filter:drop-shadow(0 6px 6px rgba(0,0,0,.55))" onerror="this.outerHTML='${s.icon}'">`).join(''):s.icon;
  document.getElementById('tutStepText').innerHTML=s.text;
  document.getElementById('tutDots').innerHTML=TUT_STEPS.map((_,i)=>
    `<div style="width:7px;height:7px;border-radius:50%;background:${i===_tutIdx?'#FFD700':'rgba(255,255,255,.25)'}"></div>`).join('');
  document.getElementById('tutNextBtn').textContent = _tutIdx===TUT_STEPS.length-1 ? '¡A JUGAR! 🎮' : 'SIGUIENTE ▶';
}
function tutNext(){
  _tutIdx++;
  if(_tutIdx>=TUT_STEPS.length){ tutSkip(); return; }
  tutRender();
}
function tutSkip(){
  document.getElementById('tutorialModal').style.display='none';
  try{ localStorage.setItem(TUT_KEY,'1'); }catch(e){}
}
let _tutShownOnce=false;
function maybeShowTutorial(){
  if(_tutShownOnce) return; // guard against firing twice (DOMContentLoaded + fallback timer)
  let seen=false;
  try{ seen = localStorage.getItem(TUT_KEY)==='1'; }catch(e){}
  if(seen) return;
  _tutShownOnce=true;
  _tutIdx=0; tutRender();
  document.getElementById('tutorialModal').style.display='flex';
}
document.addEventListener('DOMContentLoaded', maybeShowTutorial);
setTimeout(maybeShowTutorial, 300); // fallback in case DOMContentLoaded already fired before this ran
let bgOff=false;
let _bgGen=0; // bumped on every bgPlay() so any earlier, still-pending
// setTimeout loop recognizes it's stale and stops — bgOff alone wasn't
// enough: a quick stop→play (e.g. pause/resume, retrying a level) could
// flip bgOff back to false before the old loop's next tick checked it,
// leaving two independent music loops running (and creating oscillators)
// at once, compounding with every retry.
function bgPlay(){
  bgOff=false;
  const myGen=++_bgGen;
  // Ninja theme, composed by code (same oscillator system as the SFX —
  // no audio files): Hirajoshi pentatonic scale (A·B·C·E·F) for an
  // oriental, tense feel, on a softer triangle wave instead of the old
  // bright chiptune square lead, plus a low pulsing bass drone and a
  // soft rhythmic tick underneath so it has more drive/momentum.
  const M=[440,0,349,0,330,0,262,247, 220,262,330,349,440,494,523,440,
           523,0,494,0,440,0,349,330, 330,349,330,262,247,220,0,0,
           440,523,659,523,440,349,330,0];
  const D=[.28,.14,.28,.14,.28,.14,.28,.34, .13,.13,.13,.13,.13,.13,.13,.22,
           .32,.14,.28,.14,.28,.14,.28,.34, .15,.15,.15,.15,.15,.15,.15,.15,
           .22,.22,.22,.22,.22,.28,.28,.4];
  const BASS=[110,0,110,165]; // A2 drone with an E3 lift — cycles independently of the melody
  const BD=.62;
  let i=0,t=AC.currentTime+.05;
  let bi=0,bt=AC.currentTime+.05;
  let pt=AC.currentTime+.05, pOn=true;
  (function s(){
    if(bgOff||myGen!==_bgGen)return; // stale loop from an earlier bgPlay() — stop for good
    const horizon=AC.currentTime+.45;
    while(t<horizon&&i<M.length){ if(M[i]>0)tone(M[i],'triangle',D[i]*.85,.05,t-AC.currentTime); t+=D[i]||.17; i++; }
    if(i>=M.length)i=0;
    while(bt<horizon){ if(BASS[bi]>0)tone(BASS[bi],'sine',BD*.9,.045,bt-AC.currentTime); bt+=BD; bi=(bi+1)%BASS.length; }
    while(pt<horizon){ tone(880,'square',.02,pOn?.018:.01,pt-AC.currentTime); pt+=.31; pOn=!pOn; }
    setTimeout(s,200);
  })();
}
function bgStop(){bgOff=true;}

// ── STORAGE ──
const LBK='mpl_v10_lb',SVK='mpl_v10_sv';
const getLB=()=>{try{return JSON.parse(localStorage.getItem(LBK)||'[]');}catch{return[];}};
const saveLB=e=>{let lb=getLB();lb=lb.filter(x=>!(x.name===e.name&&x.phase===e.phase));lb.push(e);lb.sort((a,b)=>b.score-a.score);lb=lb.slice(0,20);try{localStorage.setItem(LBK,JSON.stringify(lb));}catch{}};
const getRank=sc=>getLB().filter(x=>x.score>sc).length+1;

// ── LEVELS DEFINITION ──
// EASY: Each level focuses on ONE table in order (×2,×3,...×9,×10), level 10 mixes all
// HARD: Tables up to ×11 maximum (maxB=11)
const EASY_LEVELS = [
  {n:1,  label:'🌿 La Pradera Mágica',             tables:[2],          bg:'prairie', qs:15, timer:25000, pts:100, maxB:10, enemies:8,  platStyle:'grass',   bulletStyle:'fire',     goalType:'door',     groundColor:['#D09060','#A85828','#804010']},
  {n:2,  label:'🌙 La Noche Misteriosa',            tables:[3],          bg:'night',   qs:15, timer:24000, pts:110, maxB:10, enemies:9,  platStyle:'stone',   bulletStyle:'plasma',   goalType:'vortex',   groundColor:['#1A1030','#100820','#080412']},
  {n:3,  label:'❄️ La Tundra Encantada',            tables:[4],          bg:'ice',     qs:15, timer:22000, pts:120, maxB:10, enemies:10, platStyle:'ice',     bulletStyle:'ice',      goalType:'iceportal',groundColor:['#B0D8FF','#80B0E8','#4880C0']},
  {n:4,  label:'🏜️ El Desierto de las Dunas Doradas',tables:[5],          bg:'desert',  qs:15, timer:22000, pts:130, maxB:10, enemies:10, platStyle:'sand',    bulletStyle:'fire',     goalType:'pyramid',  groundColor:['#D4A042','#B07020','#7A4010']},
  {n:5,  label:'🌴 La Selva de los Secretos',      tables:[6],          bg:'jungle',  qs:15, timer:20000, pts:140, maxB:10, enemies:11, platStyle:'wood',    bulletStyle:'leaf',     goalType:'treehouse',groundColor:['#2A6010','#1A4008','#0A2004']},
  {n:6,  label:'🌊 El Abismo del Océano',           tables:[7],          bg:'water',   qs:15, timer:20000, pts:150, maxB:10, enemies:12, platStyle:'coral',   bulletStyle:'bubble',   goalType:'whirlpool',groundColor:['#0A3060','#061840','#030C20']},
  {n:7,  label:'🌆 Ciudad Neón del Futuro',         tables:[8],          bg:'neon_city',qs:15, timer:20000, pts:160, maxB:10, enemies:12, platStyle:'neon',   bulletStyle:'laser',  goalType:'warpgate',  groundColor:['#050010','#0A0020','#020008']},
  {n:8,  label:'🚀 La Galaxia Perdida',             tables:[9],          bg:'space',   qs:15, timer:18000, pts:170, maxB:10, enemies:13, platStyle:'metal',   bulletStyle:'laser',    goalType:'warpgate', groundColor:['#050510','#020208','#010104']},
  {n:9,  label:'🌋 El Volcán del Fuego Eterno',    tables:[10],         bg:'lava',    qs:15, timer:17000, pts:180, maxB:10, enemies:14, platStyle:'lava',    bulletStyle:'magma',    goalType:'lavagate', groundColor:['#3A0800','#200400','#100200']},
  {n:10, label:'🏆 El Gran Castillo del Saber',    tables:[2,3,4,5,6,7,8,9,10],bg:'castle',qs:15,timer:16000,pts:200,maxB:10,enemies:15,platStyle:'castle',bulletStyle:'rainbow',goalType:'castle',  groundColor:['#280028','#180018','#0A000A']},
];
// ── SESIÓN 2 — más épico, fondos nuevos, enemies nuevos, boss final ──
const HARD_LEVELS = [
  {n:'S2-1',label:'🌑 La Dimensión Oscura',        tables:[2,3,4,5,6],  bg:'crypt',  qs:15,timer:15000,pts:260,maxB:11,enemies:14,platStyle:'bone',    bulletStyle:'skull',  goalType:'crypt',  groundColor:['#120808','#0A0404','#060202'], session:2},
  {n:'S2-2',label:'⚡ Tormenta Eléctrica Infinita',tables:[4,5,6,7],    bg:'storm',  qs:15,timer:13000,pts:300,maxB:11,enemies:15,platStyle:'storm',   bulletStyle:'thunder',goalType:'storm',  groundColor:['#101028','#0A0C1A','#050810'], session:2},
  {n:'S2-3',label:'🌌 La Galaxia del Caos',        tables:[6,7,8,9],    bg:'galaxy', qs:15,timer:12000,pts:340,maxB:11,enemies:15,platStyle:'crystal', bulletStyle:'star',   goalType:'galaxy', groundColor:['#06001A','#030010','#010008'], session:2},
  {n:'S2-4',label:'😈 Las Fauces del Infierno',    tables:[7,8,9,10],   bg:'hell',   qs:15,timer:10000,pts:380,maxB:11,enemies:16,platStyle:'obsidian',bulletStyle:'magma',  goalType:'hell',   groundColor:['#1E0000','#120000','#080000'], session:2},
  {n:'S2-5',label:'💀 El Trono del Caos Final',    tables:[2,3,4,5,6,7,8,9,10,11],bg:'boss',qs:34,timer:9000,pts:450,maxB:11,enemies:38,platStyle:'gold',bulletStyle:'rainbow',goalType:'throne',groundColor:['#1A0020','#110015','#08000A'], session:2, epicBoss:true},
];

// ── STATE ──
const GS = {
  running:false, name:'JUGADOR', char:'sakura',
  phase:'easy',
  level:0,
  totalScore:0,
  score:0, lives:8, streak:0, maxStreak:0,
  qIdx:0, correct:0, wrong:0,
  allQsDone:false, doneFired:false, dying:false, lvStart:0,
  xp:0, xpLevel:0, // XP system
  ngPlus:0, // New Game+ level — each completed replay of Session 2 adds +10% difficulty
};
function curLevels(){ return GS.phase==='hard' ? HARD_LEVELS : EASY_LEVELS; }
function curLV(){ return curLevels()[GS.level]; }
// The final boss level (S2-5) is 3x wider than a normal level and sweeps
// through 3 themed zones on the way to the throne — this picks which
// background/power-pool to use for wherever the player currently is,
// while the level's actual platform layout (always castle-shaped) stays
// the same throughout for safety/consistency.
function zoneBgFor(lv){
  if(!lv || lv.n!=='S2-5') return lv?lv.bg:'prairie';
  const frac = WORLD_W>0 ? Math.max(0,Math.min(0.999,camX/WORLD_W)) : 0;
  if(frac<0.33) return 'boss';   // zone 1: the throne approach
  if(frac<0.66) return 'hell';   // zone 2: trial by fire
  return 'galaxy';               // zone 3: cosmic gauntlet before the throne
}

// ── KEYS ──
const K={};
document.addEventListener('keydown',e=>{ K[e.key]=1;K[e.code]=1; if([' ','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))e.preventDefault(); });
document.addEventListener('keyup',e=>{ K[e.key]=0;K[e.code]=0; });

// ── PHYSICS ──
// Sakura jumps higher than Kage (Kage compensates with dual shot)
// Better feel: snappier gravity, wider speed range
const GRAV       = 0.68;   // slightly lighter gravity = floatier, better platforming

const ninjaSpriteIdle=new Image(); ninjaSpriteIdle.src='assets/embebidas/6c2b4e19d2.png';
const pinkNinjaSpriteIdle=new Image(); pinkNinjaSpriteIdle.src='assets/embebidas/b87cf8098e.png';
// ── NINJA SPRITE ASSETS (real extracted frames, replaces lean-hack animation) ──
function _img(b64s){ const i=new Image(); i.src=/^assets\//.test(b64s)?b64s:'data:image/png;base64,'+b64s; return i; }

// ── PORTAL PNG SPRITES (reemplazan los efectos de canvas pesados) ──
const _PORTAL_B64={
  'portal_01_abierto':'assets/embebidas/44cc52d70f.png',
  'portal_01_cerrado':'assets/embebidas/fe5c3e0c92.png',
  'portal_02_abierto':'assets/embebidas/345d3fa0e6.png',
  'portal_02_cerrado':'assets/embebidas/77b95c315b.png',
  'portal_03_abierto':'assets/embebidas/f6d5c60b0c.png',
  'portal_03_cerrado':'assets/embebidas/b8bd001739.png',
  'portal_04_abierto':'assets/embebidas/f835123797.png',
  'portal_04_cerrado':'assets/embebidas/701ee3d8a6.png',
  'portal_05_abierto':'assets/embebidas/fc6d7dd829.png',
  'portal_05_cerrado':'assets/embebidas/571a248d45.png',
  'portal_06_abierto':'assets/embebidas/7c11e8d4c0.png',
  'portal_06_cerrado':'assets/embebidas/027715569e.png',
  'portal_07_abierto':'assets/embebidas/5c3fb529c2.png',
  'portal_07_cerrado':'assets/embebidas/85710b443a.png',
  'portal_08_abierto':'assets/embebidas/26034d030b.png',
  'portal_08_cerrado':'assets/embebidas/d8874b5346.png',
  'portal_09_abierto':'assets/embebidas/674d44fb5c.png',
  'portal_09_cerrado':'assets/embebidas/a5f9b0da06.png',
  'portal_10_abierto':'assets/embebidas/8c47ea42f6.png',
  'portal_10_cerrado':'assets/embebidas/777da6b665.png',
  'portal_11_cielo':'assets/embebidas/8b7b5c85e1.png',
};
const PORTAL_IMGS={};
for(const _k in _PORTAL_B64) PORTAL_IMGS[_k]=_img(_PORTAL_B64[_k]);
function _portalNumFor(gt,lv){
  switch(gt){
    case 'door':return 1; case 'vortex':return 2; case 'iceportal':return 3;
    case 'pyramid':return 4; case 'treehouse':return 5; case 'whirlpool':return 6;
    case 'warpgate':return (lv&&lv.n===8)?8:7;
    case 'lavagate':return 9; case 'castle':return 10;
  }
  return 0;
}
// Dibuja un portal PNG anclado a la base (sin shadowBlur, sin gradientes: 1 drawImage)
function drawPortalPNG(key,cx,baseY,pulse,open){
  const img=PORTAL_IMGS[key];
  if(!img||!img.complete||!img.naturalWidth)return;
  const size=Math.min(H*.34,260);
  const s=open?1+pulse*.018:1;
  const d=size*s;
  CX.drawImage(img,cx-d/2,baseY+4-d,d,d);
}

// ── SPRITES PNG: enemigos, jefes y efectos (reemplazan dibujo por código y shadowBlur) ──
const _SPR_B64={
  'boss_1_normal':'assets/embebidas/575c62a462.png',
  'boss_1_herido':'assets/embebidas/e3eafc42ce.png',
  'boss_2_normal':'assets/embebidas/134562ec01.png',
  'boss_2_herido':'assets/embebidas/5e01c9f6d2.png',
  'boss_3_normal':'assets/embebidas/4c0c0e32bc.png',
  'boss_3_herido':'assets/embebidas/220d3e24b1.png',
  'boss_4_normal':'assets/embebidas/c84a56606e.png',
  'boss_4_herido':'assets/embebidas/4de225cf8b.png',
  'boss_5_normal':'assets/embebidas/b4aefc1574.png',
  'boss_5_herido':'assets/embebidas/07d8155c20.png',
  'boss_6_normal':'assets/embebidas/19e21cad93.png',
  'boss_6_herido':'assets/embebidas/0bfa73493e.png',
  'boss_7_normal':'assets/embebidas/1eb1a9709b.png',
  'boss_7_herido':'assets/embebidas/507b183aa6.png',
  'en_ghost':'assets/embebidas/5c6c325d44.png',
  'en_skeleton':'assets/embebidas/278e40de43.png',
  'en_robot':'assets/embebidas/8de9ecfd3f.png',
  'en_ufo':'assets/embebidas/5764ecb1f6.png',
  'en_fish':'assets/embebidas/edfbb5d7b1.png',
  'en_jellyfish':'assets/embebidas/3d1cb52a43.png',
  'en_snowball':'assets/embebidas/077a95eee2.png',
  'en_fireling':'assets/embebidas/24d55c3c43.png',
  'en_cloud_enemy':'assets/embebidas/97ed4d5029.png',
  'en_thunder_enemy':'assets/embebidas/9db606382b.png',
  // Criaturas nuevas (assets/nivel1/enemigos, enemigos_extra y nivel2/enemigos) en lugar de las de estilo Mario
  'en_buzzy':'assets/nivel1/enemigos_extra/escarabajo_cristal.png',
  'en_koopa':'assets/nivel1/enemigos_extra/kappa.png',
  'en_tubeGoomba':'assets/nivel1/enemigos/ninja_sombra.png',
  'en_rana':'assets/nivel1/enemigos_extra/rana_gigante.png',
  'en_serpiente':'assets/nivel1/enemigos_extra/serpiente_cueva.png',
  'en_zorro':'assets/nivel1/enemigos_extra/zorro_fuego.png',
  'en_tengu':'assets/nivel1/enemigos/tengu_cuervo.png',
  'en_guardia':'assets/nivel1/enemigos/guardia_piedra.png',
  'en_escorpion':'assets/nivel2/enemigos/escorpion_walk_00.png',
  'fx_comet_orange1':'assets/embebidas/7b51d44abb.png',
  'fx_comet_orange2':'assets/embebidas/718acd57e2.png',
  'fx_comet_blue':'assets/embebidas/57e5edf8c5.png',
  'fx_comet_purple1':'assets/embebidas/9e868500a5.png',
  'fx_comet_purple2':'assets/embebidas/60576b25f9.png',
  'fx_star':'assets/nivel3/arte/monedas/shuriken.png',
  'fx_bubble':'assets/embebidas/cbfb28caf3.png',
  'fx_explosion1':'assets/embebidas/40a9d56099.png',
  'fx_explosion2':'assets/embebidas/3f59e7b68e.png',
  'fx_ice':'assets/embebidas/9568c4efc4.png',
  'fx_greenstar':'assets/embebidas/3b9b125dce.png',
  'fx_smoke1':'assets/embebidas/711d4cf0a5.png',
  'fx_smoke2':'assets/embebidas/04a951b907.png',
  'fx_smoke3':'assets/embebidas/375a67788c.png',
};
const SPR={};
for(const _k in _SPR_B64) SPR[_k]=_img(_SPR_B64[_k]);
const EN3={ghost:SPR.en_ghost,skeleton:SPR.en_skeleton,robot:SPR.en_robot,ufo:SPR.en_ufo,fish:SPR.en_fish,
  jellyfish:SPR.en_jellyfish,snowball:SPR.en_snowball,fireling:SPR.en_fireling,cloud_enemy:SPR.en_cloud_enemy,
  thunder_enemy:SPR.en_thunder_enemy,buzzy:SPR.en_buzzy,koopa:SPR.en_koopa,tubeGoomba:SPR.en_tubeGoomba,
  rana:SPR.en_rana,serpiente:SPR.en_serpiente,zorro:SPR.en_zorro,tengu:SPR.en_tengu,guardia:SPR.en_guardia,escorpion:SPR.en_escorpion};
const EN3_FACES_RIGHT={fish:true,koopa:true,rana:true,serpiente:true,tengu:true,escorpion:true};            // el resto mira de frente
const EN3_FLOAT={ghost:1,ufo:1,jellyfish:1,cloud_enemy:1,thunder_enemy:1,fireling:1,tengu:1};
const BOSS_BY_GOAL={crypt:3,storm:4,galaxy:5,hell:6,throne:7};     // jefe normal=1, épico=2 como respaldo
const _METEOR_SPR=['fx_comet_orange1','fx_comet_orange2','fx_comet_blue','fx_comet_purple1','fx_comet_purple2'];
// ── MODO ADMIN (solo para pruebas): escribir luis2319 en menos de 5 s abre los portales ──
let _ADMIN=false;
(function(){
  const CODE='luis2319', LIMIT=5000;
  let buf=[];
  document.addEventListener('keydown',function(e){
    if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||!e.key||e.key.length!==1)return;
    const now=Date.now();
    buf.push({k:e.key.toLowerCase(),t:now});
    while(buf.length>CODE.length)buf.shift();
    if(buf.length===CODE.length && buf.map(x=>x.k).join('')===CODE && (buf[buf.length-1].t-buf[0].t)<=LIMIT){
      buf=[];
      _ADMIN=!_ADMIN;
      let bd=document.getElementById('adminBadge');
      if(_ADMIN){
        if(!bd){bd=document.createElement('div');bd.id='adminBadge';
          bd.style.cssText='position:fixed;left:8px;bottom:8px;z-index:99999;background:rgba(0,0,0,.65);color:#FFD700;font:bold 11px monospace;padding:4px 8px;border:1px solid #FFD700;border-radius:6px;pointer-events:none';
          bd.textContent='🔓 ADMIN';document.body.appendChild(bd);}
      }else if(bd){bd.remove();}
      try{spawnTfx(W/2-130,H*.36,_ADMIN?'🔓 MODO ADMIN: PORTALES ABIERTOS':'🔒 MODO ADMIN DESACTIVADO',_ADMIN?'#FFD700':'#FF6666','clamp(10px,2vw,14px)');}catch(_){}
    }
  },true);
})();
// ── SPRITES PNG 2: proyectiles, monedas e impactos ──
const _SP2_B64={
  'bossp_fire':'assets/embebidas/3bdb926911.png',
  'bossp_ice':'assets/embebidas/68ddde20b5.png',
  'bossp_light':'assets/embebidas/78487d5a2c.png',
  'bossp_dark':'assets/embebidas/ecb13390e9.png',
  'bossp_poison':'assets/embebidas/bb67644dde.png',
  'energy_0':'assets/embebidas/94178bcbbc.png',
  'energy_1':'assets/embebidas/0942abc020.png',
  'energy_2':'assets/embebidas/c1395a206a.png',
  'kunai_0':'assets/embebidas/d66a7dd4f2.png',
  'kunai_1':'assets/embebidas/157b8fcffd.png',
  'kunai_2':'assets/embebidas/583b91c225.png',
  'shuriken_0':'assets/embebidas/7a2b9a0a11.png',
  'shuriken_1':'assets/embebidas/8907279e43.png',
  'shuriken_2':'assets/embebidas/75a78a9c0f.png',
  'impact_0':'assets/embebidas/5b08c2a74f.png',
  'impact_1':'assets/embebidas/28ef2bf019.png',
  'impact_2':'assets/embebidas/b1588d0d36.png',
  // Monedas nuevas (assets/nivel3/arte/monedas): flor de cerezo girando, 4 vistas en ida y vuelta
  'coin_0':'assets/nivel3/arte/monedas/coin_1.png',
  'coin_1':'assets/nivel3/arte/monedas/coin_2.png',
  'coin_2':'assets/nivel3/arte/monedas/coin_3.png',
  'coin_3':'assets/nivel3/arte/monedas/coin_4.png',
  'coin_4':'assets/nivel3/arte/monedas/coin_3.png',
  'coin_5':'assets/nivel3/arte/monedas/coin_2.png',
};
const SP2={};
for(const _k in _SP2_B64) SP2[_k]=_img(_SP2_B64[_k]);
// estilo de bala del jugador → sprite (los demás estilos conservan su dibujo simple)
const BULLET_SPR={fire:'bossp_fire',magma:'bossp_fire',ice:'bossp_ice',plasma:'energy_1',lightning:'bossp_light',thunder:'bossp_light',
  skull:'bossp_poison',spread:'bossp_poison',mega:'energy_2',rainbow:'energy_1',star:'shuriken_1',kunai:'kunai_1'};
const BULLET_SPIN={star:1,kunai:1};
const BULLET_NOROT={plasma:1,mega:1,rainbow:1};
function _spReady(im){return im&&im.complete&&im.naturalWidth>0;}
function _drawBulletSpr(bs,b,bsx){
  const key=BULLET_SPR[bs]; if(!key)return false;
  const im=SP2[key]; if(!_spReady(im))return false;
  const ar=im.naturalWidth/im.naturalHeight;
  let h=b.r*3.2*(bs==='mega'?1.6:1); const w=h*ar;
  CX.save(); CX.translate(bsx,b.y);
  const dir=b.vx<0?-1:1;
  if(BULLET_SPIN[bs]) CX.rotate(((Date.now()*0.02+(b.spawnTime||0)*0.001)%(Math.PI*2))*dir);
  else if(BULLET_NOROT[bs]) CX.rotate((Date.now()*0.004)*dir);
  else CX.rotate(dir>0?-2.356:0.785);        // la cabeza del proyectil apunta hacia donde vuela
  CX.drawImage(im,-w/2,-h/2,w,h);
  CX.restore();
  return true;
}
const _BOSSP_BY_GOAL={crypt:'bossp_poison',storm:'bossp_light',galaxy:'bossp_dark',hell:'bossp_fire',throne:'bossp_dark'};
function _drawCoinSpr(c,cx,cy){
  const n=6, idx=(((Math.floor(Date.now()/100+(c.t||0)*3))%n)+n)%n;
  const im=SP2['coin_'+idx]; if(!_spReady(im))return false;
  const mul=c.isHighCoin?1.9:(c.isSkyZone?1.5:(c.secret?1.8:1.0));
  const S=(c.h*1.7*mul)/190;   // las monedas nuevas miden ~200 px de alto
  const w=im.naturalWidth*S, h=im.naturalHeight*S;
  const mx=cx+c.w/2, my=cy+c.h/2;
  if(c.secret){ // aro pulsante barato (sin brillo)
    const pulse=0.5+Math.sin(Date.now()*.004)*0.5;
    CX.save();CX.globalAlpha=0.35+pulse*0.3;CX.strokeStyle='#FFD700';CX.lineWidth=2;
    CX.beginPath();CX.arc(mx,my,c.w*0.9+pulse*5,0,Math.PI*2);CX.stroke();CX.restore();
  }
  CX.drawImage(im,mx-w/2,my-h/2,w,h);
  return true;
}
// ── SPRITES PNG 3: plataformas y suelos por tema ──
const _SP3_B64={
  'floorL_obsidian':'assets/embebidas/c597d75902.png',
  'floor_castle':'assets/embebidas/3a3f7d3852.png',
  'floor_coral':'assets/embebidas/735668ec4c.png',
  'floor_crystal':'assets/embebidas/c743b2b72e.png',
  'floor_gold':'assets/embebidas/4e13482cf4.png',
  'floor_grass':'assets/embebidas/a9fd993b32.png',
  'floor_ice':'assets/embebidas/2c5dedcaf2.png',
  'floor_lava':'assets/embebidas/913e8b17db.png',
  'floor_metal':'assets/embebidas/3bde898c60.png',
  'floor_neon':'assets/embebidas/60f3d0a44e.png',
  'floor_sand':'assets/embebidas/2560a5008c.png',
  'floor_stone':'assets/embebidas/27c710a609.png',
  'floor_wood':'assets/embebidas/f10c81d6be.png',
  'plat_bone':'assets/embebidas/1661b34f08.png',
  'plat_castle':'assets/embebidas/f46b110d9b.png',
  'plat_coral':'assets/embebidas/0d51c91ed4.png',
  'plat_crystal':'assets/embebidas/c4b7658ef8.png',
  'plat_gold':'assets/embebidas/8be42f0558.png',
  'plat_grass':'assets/embebidas/aac4004f8f.png',
  'plat_ice':'assets/embebidas/143d5974e8.png',
  'plat_lava':'assets/embebidas/a539652c15.png',
  'plat_metal':'assets/embebidas/431c14f3ed.png',
  'plat_neon':'assets/embebidas/5afe38663e.png',
  'plat_obsidian':'assets/embebidas/10a884407f.png',
  'plat_sand':'assets/embebidas/ae970ead50.png',
  'plat_stone':'assets/embebidas/8c10d3f5e6.png',
  'plat_storm':'assets/embebidas/30af4f4bf4.png',
  'plat_wood':'assets/embebidas/170ba507b6.png',
};
const SP3={};
for(const _k in _SP3_B64) SP3[_k]=_img(_SP3_B64[_k]);
SP3.floor_obsidian=SP3.floorL_obsidian;
const FLOOR_MAP={grass:'grass',stone:'stone',ice:'ice',sand:'sand',wood:'wood',coral:'coral',neon:'neon',metal:'metal',lava:'lava',
  castle:'castle',bone:'stone',obsidian:'obsidian',crystal:'crystal',storm:'obsidian',gold:'gold'};
// Plataformas y suelo con PNG (sin gradientes ni brillos): suelo = fila de bloques + relleno; plataforma = 3 cortes
function _platSpr(pl,style,px,py){
  CX.shadowBlur=0;CX.shadowColor='rgba(0,0,0,0)';
  if(pl.type==='ground'){
    const im=SP3['floor_'+(FLOOR_MAP[style]||'stone')]; if(!_spReady(im))return false;
    const T=52, iw=im.naturalWidth, ih=im.naturalHeight;
    CX.save(); CX.beginPath(); CX.rect(px,py-8,pl.w,pl.h+8); CX.clip();
    const x0w=Math.floor(Math.max(pl.x,camX-T)/T)*T, x1w=Math.min(pl.x+pl.w,camX+W+T);
    const bodyH=T*0.62, sy=ih*0.40, sh=ih-sy;
    for(let wx=x0w;wx<x1w;wx+=T){
      const sx=wx-camX;
      CX.drawImage(im,sx,py-2,T+1,T);                       // fila superior con borde
      for(let yy=py-2+T-2;yy<py+pl.h;yy+=bodyH) CX.drawImage(im,0,sy,iw,sh,sx,yy,T+1,bodyH+1);  // relleno
    }
    CX.restore(); return true;
  }
  const im=SP3['plat_'+style]; if(!_spReady(im))return false;
  const iw=im.naturalWidth, ih=im.naturalHeight;
  const dh=Math.max(pl.h*1.4,30), dy=py-dh*0.14, k=dh/ih;
  const srcCap=iw*0.22, dstCap=Math.min(srcCap*k,pl.w/2);
  CX.drawImage(im,0,0,srcCap,ih,px,dy,dstCap,dh);
  CX.drawImage(im,iw-srcCap,0,srcCap,ih,px+pl.w-dstCap,dy,dstCap,dh);
  const midW=pl.w-2*dstCap;
  if(midW>0){
    CX.save(); CX.beginPath(); CX.rect(px+dstCap,dy-2,midW,dh+4); CX.clip();
    const tw=(iw-2*srcCap)*k;
    for(let xx=px+dstCap;xx<px+dstCap+midW;xx+=tw) CX.drawImage(im,srcCap,0,iw-2*srcCap,ih,xx,dy,tw+1,dh);
    CX.restore();
  }
  return true;
}
// ── SPRITES PNG 4: decoración por temática (apoyada en el suelo, detrás de plataformas y jugador) ──
const _SP4_B64={   // decorado con arte nuevo de los mundos 2, 3, 4, 7 y 9 (storm1 y storm2 siguen siendo las nubes)
  'asteroid':'assets/nivel4/decorado/roca_flotante.png',
  'burnttree':'assets/nivel4/decorado/cerezo_marchito.png',
  'bush1':'assets/nivel9/decorado/rocas_con_hierba.png',
  'bush2':'assets/nivel9/decorado/tabla_roca_musgo.png',
  'cactus':'assets/nivel2/obstaculos/cactus_saguaro.png',
  'coral':'assets/nivel7/obstaculos/cuenca_agua_loto.png',
  'deadtree':'assets/nivel4/decorado/cerezo_marchito.png',
  'fern':'assets/nivel4/decorado/bambu_seco.png',
  'icecrystal':'assets/nivel7/obstaculos/cristal_1_intacto.png',
  'lamp':'assets/nivel9/decorado/estandarte_sakura_mastil.png',
  'lavaspire':'assets/nivel2/obstaculos/roca_grande.png',
  'mushrooms':'assets/nivel4/decorado/hongo_luminoso.png',
  'neonsign':'assets/nivel3/arte/obstaculos/torii_bajo.png',
  'palm':'assets/nivel9/decorado/cerezo_con_farol.png',
  'pine':'assets/nivel7/obstaculos/cristal_2_fisurado.png',
  'pinkcrystal':'assets/nivel7/obstaculos/cristal_1_intacto.png',
  'planet':'assets/nivel4/decorado/roca_flotante.png',
  'storm1':'assets/embebidas/bcc73ba389.png',
  'storm2':'assets/embebidas/7d14dc304b.png',
  'tombstone':'assets/nivel4/decorado/kitsune_de_piedra.png',
  'torch':'assets/nivel3/arte/obstaculos/farol_roto.png',
  'tower':'assets/nivel9/decorado/torii_rojo_negro.png',
};
const SP4={};
for(const _k in _SP4_B64) SP4[_k]=_img(_SP4_B64[_k]);
const DECOR_H={tombstone:70,deadtree:100,cactus:84,palm:110,fern:48,coral:60,pine:84,icecrystal:84,lamp:118,neonsign:86,torch:60,
  planet:80,lavaspire:100,burnttree:96,pinkcrystal:74,bush1:56,bush2:44,mushrooms:52,asteroid:44,tower:120};
const DECOR_BY_BG={
  night:['tombstone','deadtree','lamp'], ice:['pine','icecrystal','pine'], desert:['cactus','cactus','deadtree'],
  jungle:['palm','fern','bush1','mushrooms','palm'], water:['coral','coral','pinkcrystal'], neon_city:['lamp','neonsign'],
  space:['asteroid','planet'], galaxy:['asteroid','planet','pinkcrystal'], lava:['lavaspire','burnttree','torch'],
  castle:['tower','torch'], crypt:['tombstone','deadtree','torch'], storm:['deadtree','lamp','deadtree'],
  hell:['lavaspire','burnttree','torch'], boss:['tower','torch','burnttree']};
function _drawDecorSpr(lv){
  if(typeof _skyZone!=='undefined'&&_skyZone)return;
  const bg=lv.bg, list=DECOR_BY_BG[bg]; if(!list)return;
  const SLOT=230, s0=Math.floor((camX-120)/SLOT), s1=Math.floor((camX+W+120)/SLOT);
  const grounds=platforms.filter(p=>p.type==='ground');
  if(!grounds.length)return;
  const prev=CX.imageSmoothingEnabled; CX.imageSmoothingEnabled=true;
  for(let s=s0;s<=s1;s++){
    if(s<1)continue;
    const h=(Math.imul(s,2654435761)>>>0);
    if(((h>>>8)%100)>=58)continue;
    const wx=s*SLOT+(h%110);
    if(wx<260||Math.abs(wx-flagX)<190)continue;
    const g=grounds.find(p=>wx>=p.x+30&&wx<=p.x+p.w-30); if(!g)continue;
    const key=list[(h>>>16)%list.length], im=SP4[key];
    if(!im||!im.complete||!im.naturalWidth)continue;
    const th=DECOR_H[key]*(0.9+((h>>>4)%25)/100), tw=th*im.naturalWidth/im.naturalHeight;
    CX.drawImage(im,wx-camX-tw/2,g.y+5-th,tw,th);
  }
  if(bg==='storm'){            // nubes de tormenta flotando (parallax lento)
    const st=SP4.storm1, st2=SP4.storm2;
    const C=420, c0=Math.floor((camX*0.35-200)/C), c1=Math.floor((camX*0.35+W+200)/C);
    for(let c=c0;c<=c1;c++){
      const h=(Math.imul(c,2246822519)>>>0), im=(h&1)?st:st2;
      if(!im||!im.complete||!im.naturalWidth)continue;
      const w=140+(h%50), hh=w*im.naturalHeight/im.naturalWidth;
      CX.globalAlpha=0.85;
      CX.drawImage(im,c*C+(h%120)-camX*0.35,H*0.08+(h>>>5)%90,w,hh);
    }
    CX.globalAlpha=1;
  }
  CX.imageSmoothingEnabled=prev;
}
// ── INTERFAZ con PNG: corazones del HUD y estrellas de resultados ──
const _HUD_HEART_FULL='assets/embebidas/de04917bad.png';
const _HUD_HEART_EMPTY='assets/embebidas/55fbe23079.png';
const _RES_STAR='assets/embebidas/5d2f0334f0.png';
(function(){
  const st=document.createElement('style');
  st.textContent='.hh{height:1.5em;width:auto;vertical-align:middle;margin-right:1px;image-rendering:auto}.si img{height:1.3em;width:auto;display:block}';
  document.head.appendChild(st);
  function fill(){ ['s1','s2','s3'].forEach(id=>{const e=document.getElementById(id); if(e&&!e.querySelector('img')) e.innerHTML='<img src="'+_RES_STAR+'" alt="">';}); }
  try{fill();}catch(_){}
  document.addEventListener('DOMContentLoaded',fill);
})();

(function(){
  const st=document.createElement('style');
  st.textContent=`
  #qpanel.qwide{width:min(360px,92vw);padding:5px 8px 7px}
  #qpanel.qwide #qexprWrap{aspect-ratio:auto;max-width:100%;min-height:0;margin:0 0 5px;background:none;border:0;box-shadow:none}
  #qpanel.qwide #qexprWrap::before{display:none}
  #qpanel.qwide #qexprWrap>#qexpr{position:static;display:block;padding:0;letter-spacing:0;font-size:inherit}
  .qtitle{font:900 clamp(13px,3vw,16px)/1.1 'Trebuchet MS',Verdana,sans-serif;color:#FFE066;text-shadow:0 2px 0 rgba(0,0,0,.85);text-align:center;margin:0 0 2px}
  .qhelp{font:700 clamp(10px,2.2vw,12px)/1.15 'Trebuchet MS',Verdana,sans-serif;color:#D8F1FF;text-shadow:1px 1px 0 rgba(0,0,0,.8);text-align:center;margin:0}
  .qhelp b{color:#FFE066}
  .seqrow{display:flex;align-items:center;justify-content:center;gap:2px;margin:3px 0 2px;flex-wrap:nowrap}
  .seqbox{min-width:clamp(28px,7vw,38px);padding:3px 2px;border-radius:7px;background:rgba(255,255,255,.14);border:2px solid #52c7ff;
    font:900 clamp(13px,3vw,17px)/1.1 'Trebuchet MS',Verdana,sans-serif;color:#fff;text-align:center;text-shadow:1px 1px 0 rgba(0,0,0,.7)}
  .seqq{background:#FFD34D;color:#222;border-color:#fff;text-shadow:none;animation:qp .8s ease-in-out infinite}
  .seqarr{font:900 clamp(8px,1.8vw,10px) 'Trebuchet MS',Verdana,sans-serif;color:#7fd8ff;min-width:clamp(16px,4vw,22px);text-align:center}
  #qpanel.qwide #agrid{grid-template-columns:repeat(2,1fr);gap:5px}
  #qpanel.qwide.qseq #agrid{grid-template-columns:repeat(4,1fr)}
  #qpanel.qwide .ans{font-family:'Trebuchet MS',Verdana,sans-serif;font-weight:900;font-size:clamp(13px,3vw,16px);padding:6px 4px;letter-spacing:0}
  #qpanel.qwide .ans-wide{font-size:clamp(12px,2.8vw,15px)}
  #qpanel.qwide .ans b{color:#FFE066}
  #qpanel.qwide .ans s{color:#ff8a8a}
  #qpanel.qwide .ans.ok b{color:#fff}
  `;
  document.head.appendChild(st);
})();
let _fxBursts=[];
function spawnKillBurst(wx,wy){
  const bg=(curLV()&&curLV().bg)||'';
  const main=bg==='ice'?'fx_ice':(bg==='jungle'?'fx_greenstar':(Math.random()<.5?'fx_explosion1':'fx_explosion2'));
  if(_fxBursts.length>14)_fxBursts.shift();
  _fxBursts.push({wx:wx,wy:wy,t0:performance.now(),main:main,smoke:['fx_smoke1','fx_smoke2','fx_smoke3'][(Math.random()*3)|0]});
}
function drawFxBursts(){
  if(!_fxBursts.length)return;
  const now=performance.now();
  for(let i=_fxBursts.length-1;i>=0;i--){
    const b=_fxBursts[i], age=(now-b.t0)/520;
    if(age>=1){_fxBursts.splice(i,1);continue;}
    const sx=b.wx-camX, sy=b.wy;
    const sm=SPR[b.smoke];
    if(sm&&sm.complete&&sm.naturalWidth){CX.globalAlpha=.7*(1-age);const d=50+age*40;CX.drawImage(sm,sx-d/2,sy-d/2-age*30,d,d*sm.naturalHeight/sm.naturalWidth);}
    const fl=SP2.impact_2;
    if(age<0.35&&_spReady(fl)){CX.globalAlpha=1-age/0.35;const d=50+age*110;CX.drawImage(fl,sx-d/2,sy-d/2,d,d*fl.naturalHeight/fl.naturalWidth);}
    const im=SPR[b.main];
    if(im&&im.complete&&im.naturalWidth){CX.globalAlpha=Math.min(1,(1-age)*1.6);const d=40+age*70;CX.drawImage(im,sx-d/2,sy-d/2,d,d*im.naturalHeight/im.naturalWidth);}
  }
  CX.globalAlpha=1;
}
const _HUD_BAR_B64 = "assets/embebidas/e21c99b9ff.png";
const hudBarImg = _img(_HUD_BAR_B64); // ninja plaque frame for the bottom XP/questions bar
const _B_pinkIdle='assets/embebidas/6fa363d763.png';
const _B_pinkCrouch='assets/embebidas/3fff77a76b.png';
const _B_pinkSlash1='assets/embebidas/2c1e0d0005.png';
const _B_pinkSlash2='assets/embebidas/50722d6b0b.png';
const _B_pinkSlash3='assets/embebidas/bb59f4e1fd.png';
const _B_pinkPoof='assets/embebidas/7727344f4c.png';
const _B_pinkBurst='assets/embebidas/e865ea389c.png';
const _B_pinkProj='assets/embebidas/e4a7f4a209.png';
const _B_blackIdle='assets/embebidas/a95a2bf7ef.png';
const _B_blackCrouch='assets/embebidas/cac1de1fc6.png';
const _B_blackSlash1='assets/embebidas/9269450c0d.png';
const _B_blackSlash2='assets/embebidas/310e2028b7.png';
const _B_blackSlash3='assets/embebidas/45006dfd36.png';
const _B_blackHurt='assets/embebidas/fa0403f69b.png';
const _B_blackFalling='assets/embebidas/f436456419.png';
const _B_blackCollapse1='assets/embebidas/d830a5f8cf.png';
const _B_blackCollapse2='assets/embebidas/e967e8da4d.png';
const _B_blackDust='assets/embebidas/1ef529ed13.png';
const _B_blackProj='assets/embebidas/534c0f8601.png';
const _B_blackBurst='assets/embebidas/f89f9f24e5.png';
const _B_pinkRun0='assets/embebidas/c1f5fd7c1b.png';
const _B_blackRun0='assets/embebidas/8c820f774b.png';
const _B_pinkRun1='assets/embebidas/c0754b9c82.png';
const _B_blackRun1='assets/embebidas/e94b7ad2e7.png';
const _B_pinkRun2='assets/embebidas/3c49d8e8b0.png';
const _B_blackRun2='assets/embebidas/4dcd7ba9a7.png';
const _B_pinkRun3='assets/embebidas/517f388700.png';
const _B_blackRun3='assets/embebidas/1a3f0d40ec.png';
const _B_pinkRun4='assets/embebidas/26ae8af9de.png';
const _B_blackRun4='assets/embebidas/54be6226fc.png';
const _B_pinkRun5='assets/embebidas/0d914d2ee3.png';
const _B_blackRun5='assets/embebidas/7afbe30ae1.png';
const _B_pinkRun6='assets/embebidas/5da6ec0b1c.png';
const _B_blackRun6='assets/embebidas/03addc3d40.png';
const _B_pinkRun7='assets/embebidas/ab2b9e57e6.png';
const _B_blackRun7='assets/embebidas/122e258cda.png';
const _B_pinkRun8='assets/embebidas/364eda5118.png';
const _B_blackRun8='assets/embebidas/270780bd81.png';
const _B_pinkRun9='assets/embebidas/bbfa16833c.png';
const _B_pinkRun10='assets/embebidas/be525a6522.png';
const _B_pinkRun11='assets/embebidas/e14bdb55b4.png';
const _B_blackRun10='assets/embebidas/ecdd11ca66.png';
const _B_blackRun9='assets/embebidas/78a5955c69.png';
const NJ = {
  pink: {
    idle:_img(_B_pinkIdle),
    run:[_img(_B_pinkRun0),_img(_B_pinkRun1),_img(_B_pinkRun2),_img(_B_pinkRun3),_img(_B_pinkRun4),_img(_B_pinkRun5),_img(_B_pinkRun6),_img(_B_pinkRun7),_img(_B_pinkRun8),_img(_B_pinkRun9),_img(_B_pinkRun10),_img(_B_pinkRun11)],
    crouch:_img(_B_pinkCrouch),
    slash:[_img(_B_pinkSlash1),_img(_B_pinkSlash2),_img(_B_pinkSlash3)],
    deathFrames:[_img(_B_pinkPoof)],
    burst:_img(_B_pinkBurst),
    proj:_img(_B_pinkProj),
    ribbonColors:['#E8117A','#B8005F'],
    vanish:true
  },
  black: {
    idle:_img(_B_blackIdle),
    run:[_img(_B_blackRun0),_img(_B_blackRun1),_img(_B_blackRun2),_img(_B_blackRun3),_img(_B_blackRun4),_img(_B_blackRun5),_img(_B_blackRun6),_img(_B_blackRun7),_img(_B_blackRun8),_img(_B_blackRun9),_img(_B_blackRun10)],
    crouch:_img(_B_blackCrouch),
    slash:[_img(_B_blackSlash1),_img(_B_blackSlash2),_img(_B_blackSlash3)],
    deathFrames:[_img(_B_blackHurt),_img(_B_blackFalling),_img(_B_blackCollapse1),_img(_B_blackCollapse2)],
    dust:_img(_B_blackDust),
    burst:_img(_B_blackBurst),
    proj:_img(_B_blackProj),
    ribbonColors:['#D81B2E','#B3121F'],
    vanish:false
  }
};
// ── AREA 1 ENEMY SPRITES (real art, replaces procedural goomba/koopa) ──
const _BE_mushroom='assets/embebidas/5c6c325d44.png';   // fantasma (antes: hongo)
const _BE_snail='assets/embebidas/2000a9a47a.png';
const _BE_bat='assets/embebidas/e407d1e4a9.png';
const _BE_boar='assets/embebidas/16fa78f0df.png';
const _BE_bee='assets/embebidas/ea2563e626.png';
const _BE_turtle='assets/embebidas/278e40de43.png';     // esqueleto (antes: tortuga)
const EN1 = {
  mushroom:_img(_BE_mushroom),
  snail:_img(_BE_snail),
  bat:_img(_BE_bat),
  boar:_img(_BE_boar),
  bee:_img(_BE_bee),
  turtle:_img(_BE_turtle),
};
// ── AREA 1 v2 — Japanese/ninja temple tileset (real art) ──
const _BJ_njGround='assets/embebidas/f0c064a7f3.png';
const _BJ_njPlatLong='assets/embebidas/4f23fb188a.png';
const _BJ_njPipe='assets/embebidas/ccbe9cd4fc.png';
const _BJ_njTorii='assets/embebidas/f9ea4eaacf.png';
const _BJ_njLanternPost='assets/embebidas/a8485d88f5.png';
const _BJ_njBamboo='assets/embebidas/2c1108f9d5.png';
const _BJ_njCherryTree='assets/embebidas/fee270bc18.png';
const _BP_cloud1='assets/embebidas/2e4a725323.png';
const _BP_cloud2='assets/embebidas/5653865bcc.png';
const _BP_cloud3='assets/embebidas/38eb82818c.png';
const _BP_cloud4='assets/embebidas/cb8106ba3e.png';
const _BP_cloud5='assets/embebidas/79fe99c7c7.png';
const _BP_cloud6='assets/embebidas/fa0cd505af.png';
const _BP_moon='assets/embebidas/6d4d246030.png';
const _BP_pagoda='assets/embebidas/209108044d.png';
const _BP_grass='assets/embebidas/e27d82a640.png';
const _BP_petal1='assets/embebidas/d7fcac3342.png';
const _BP_petal2='assets/embebidas/ebbeb28359.png';
const _BP_petal3='assets/embebidas/abc9cb9a01.png';
const _BP_petal4='assets/embebidas/08b7b2ad36.png';
const _BP_petal5='assets/embebidas/ce34ee6722.png';
const _BP_petal6='assets/embebidas/4888c71668.png';
const _BP_petal7='assets/embebidas/a9230c2397.png';
const _BP_fireflies2='assets/embebidas/1f4879c356.png';
const _BP_dusteffect2='assets/embebidas/13ee138cc5.png';
const _BPW_gun='assets/embebidas/a31181c78d.png';
const _BPW_dualshot='assets/embebidas/c0be5269e2.png';
const _BPW_rocket='assets/embebidas/bb74fa6b0b.png';
const _BPW_clone='assets/embebidas/6320096981.png';
const _BPW_bounce='assets/embebidas/82f2445ce8.png';
const _BPW_rainbowstorm='assets/embebidas/432dbeb9de.png';
const _BPW_lightning_storm='assets/embebidas/b5ff6f012e.png';
const _BPW_aura='assets/embebidas/ee4cc57cb2.png';
// Power drop icons — real badge art, one per power type;
// POWER_ICONS[type] is looked up in drawSkyItems() and falls back to the
// plain emoji-in-circle rendering for any type not illustrated yet.
const _BPW_superjump='assets/embebidas/db536e0389.png';
const _BPW_superjump3x='assets/embebidas/d511b221a3.png';
const _BPW_dash='assets/embebidas/bb819b3000.png';
const _BPW_float='assets/embebidas/265d13e16f.png';
const _BPW_gravity='assets/embebidas/9b3bd40b3d.png';
const _BPW_speed='assets/embebidas/3ca27f8a70.png';
const _BPW_shield='assets/embebidas/c50a88c998.png';
const _BPW_magnet='assets/embebidas/2b7a8569c2.png';
const _BPW_ghost='assets/embebidas/0eec398255.png';
const _BPW_phantom='assets/embebidas/c891e37bcc.png';
const _BPW_mirror='assets/embebidas/1c72f3ff6b.png';
const _BPW_timefreeze='assets/embebidas/ff96de8326.png';
const _BPW_timewarp='assets/embebidas/1653b74b65.png';
const _BPW_freeze='assets/embebidas/c3df555058.png';
const _BPW_berserker='assets/embebidas/86c3af3a41.png';
const _BPW_giant='assets/embebidas/845da583b0.png';
const _BPW_crown='assets/embebidas/2e07d7f4c8.png';
const _BPW_star='assets/embebidas/c891e37bcc.png';   // aura de sombra (antes: estrella)
const _BPW_life='assets/embebidas/a45bd20b0f.png';
const _BPW_meteor='assets/embebidas/daf17530a3.png';
const POWER_ICONS = {
  gun:_img(_BPW_gun), dualshot:_img(_BPW_dualshot), rocket:_img(_BPW_rocket), clone:_img(_BPW_clone),
  bounce:_img(_BPW_bounce), rainbowstorm:_img(_BPW_rainbowstorm), lightning_storm:_img(_BPW_lightning_storm), aura:_img(_BPW_aura),
  superjump:_img(_BPW_superjump), superjump3x:_img(_BPW_superjump3x), dash:_img(_BPW_dash),
  float:_img(_BPW_float), gravity:_img(_BPW_gravity), speed:_img(_BPW_speed),
  shield:_img(_BPW_shield), magnet:_img(_BPW_magnet), ghost:_img(_BPW_ghost), phantom:_img(_BPW_phantom),
  mirror:_img(_BPW_mirror), timefreeze:_img(_BPW_timefreeze), timewarp:_img(_BPW_timewarp), freeze:_img(_BPW_freeze),
  berserker:_img(_BPW_berserker), giant:_img(_BPW_giant), crown:_img(_BPW_crown),
  star:_img(_BPW_star), life:_img(_BPW_life), meteor:_img(_BPW_meteor),
};
const _BIN_stamp='assets/embebidas/6d06db7409.png';
const _BIN_lightpanel='assets/embebidas/37bf654bd0.png';
const _BIN_darkpanel='assets/embebidas/e71d430047.png';
const _BIN_sakura_run='assets/embebidas/94db1b0e8f.png';
const _BIN_kage_run='assets/embebidas/e63205ea51.png';
const _BIN_slash_fx='assets/embebidas/0e6e3fa33d.png';
const _BIN_aura_pink='assets/embebidas/aa7579742d.png';
const _BIN_aura_bluered='assets/embebidas/0a277d8d31.png';
const _BIN_stamp_check='assets/embebidas/51670ab8b6.png';
const _BIN_sakura_pose='assets/embebidas/56a7448bf8.png';
const _BIN_kage_pose='assets/embebidas/1deca1ab10.png';
const INTRO_ART = {
  stamp:_img(_BIN_stamp), lightpanel:_img(_BIN_lightpanel), darkpanel:_img(_BIN_darkpanel),
  sakuraRun:_img(_BIN_sakura_run), kageRun:_img(_BIN_kage_run), slash:_img(_BIN_slash_fx),
  auraPink:_img(_BIN_aura_pink), auraBlueRed:_img(_BIN_aura_bluered), stampCheck:_img(_BIN_stamp_check),
  sakuraPose:_img(_BIN_sakura_pose), kagePose:_img(_BIN_kage_pose),
};
const PRAIRIE_SKY = {
  clouds: [_img(_BP_cloud1),_img(_BP_cloud2),_img(_BP_cloud3),_img(_BP_cloud4),_img(_BP_cloud5),_img(_BP_cloud6)],
  moon: _img(_BP_moon),
  pagoda: _img(_BP_pagoda),
  grass: _img(_BP_grass),
  petals: [_img(_BP_petal1),_img(_BP_petal2),_img(_BP_petal3),_img(_BP_petal4),_img(_BP_petal5),_img(_BP_petal6),_img(_BP_petal7)],
  fireflies: _img(_BP_fireflies2),
  dust: _img(_BP_dusteffect2),
};
const NINJA_TILES = {
  ground:_img(_BJ_njGround), platLong:_img(_BJ_njPlatLong), pipe:_img(_BJ_njPipe),
  torii:_img(_BJ_njTorii), lanternPost:_img(_BJ_njLanternPost), bamboo:_img(_BJ_njBamboo), cherryTree:_img(_BJ_njCherryTree),
};
// ── NIVEL 1 · cielo de amanecer con capas independientes — arte en assets/environment/levels/nivel1/ ──
// Cada nube (assets/environment/levels/nivel1/nubes/*.png, lista en assets/environment/levels/nivel1/nubes.js) es un objeto con su propia
// velocidad, profundidad, tamaño y transparencia, así que se mueven unas sobre otras sin repetirse.
// Si algún PNG no carga, el nivel usa el fondo nocturno anterior (no se rompe nada).
const N1={imgs:{},nubes:[],inst:[],
  ok(){const m=this.imgs.mont;return !!(m&&m.complete&&m.naturalWidth>0&&this.nubes.some(i=>i.complete&&i.naturalWidth>0));},
  load(){
    const b='assets/environment/levels/nivel1/',m=new Image();m.src=b+'n1_bg_montanas_lejos.png';this.imgs.mont=m;
    (window.N1_NUBES||['nube_01.png']).forEach(f=>{const i=new Image();i.src=b+'nubes/'+f;this.nubes.push(i);});
    // instancias: 3 capas de profundidad; cada una con parámetros propios (determinista para que no "salte")
    const rnd=(n=>{let s=n;return()=>{s=(s*16807)%2147483647;return s/2147483647;};})(20261103);
    const capas=[{z:0,n:4,sc:[.22,.34],al:[.45,.6],sp:[.004,.009],par:[.02,.04],y:[.10,.42]},   // lejanas, tras las montañas
                 {z:1,n:4,sc:[.34,.52],al:[.65,.82],sp:[.010,.020],par:[.05,.09],y:[.04,.50]},  // medias
                 {z:2,n:3,sc:[.55,.85],al:[.82,.95],sp:[.022,.040],par:[.11,.18],y:[-.04,.30]}]; // cercanas, delante de las montañas
    capas.forEach(c=>{for(let k=0;k<c.n;k++){const R=(r)=>r[0]+rnd()*(r[1]-r[0]);
      this.inst.push({z:c.z,img:k%Math.max(1,this.nubes.length),sc:R(c.sc),al:R(c.al),sp:R(c.sp),par:R(c.par),y:R(c.y),
        flip:rnd()<.5,x0:rnd(),bob:rnd()*6.28,bobA:2+rnd()*5});}});
  },
  nube(c,GYv,t,z){
    const per0=W+700;
    for(const n of this.inst){
      if(n.z!==z)continue;const im=this.nubes[n.img%this.nubes.length];if(!im||!im.complete||!im.naturalWidth)continue;
      const cw=Math.min(W*1.1,GYv*1.15)*n.sc*1.9,ch=cw*(im.naturalHeight/im.naturalWidth),per=per0+cw;
      // posición propia: deriva a su velocidad + parallax con la cámara, envuelta en el ancho visible
      // deriva en px/segundo (t viene en milisegundos): lejanas ≈2 px/s, cercanas ≈20 px/s
      const x=(((n.x0*per - (t/1000)*n.sp*500 - camX*n.par)%per)+per)%per-cw;
      const y=GYv*n.y+Math.sin(t*.0006+n.bob)*n.bobA;
      c.globalAlpha=n.al;
      if(n.flip){c.save();c.translate(x+cw,y);c.scale(-1,1);c.drawImage(im,0,0,cw,ch);c.restore();}
      else c.drawImage(im,x,y,cw,ch);
    }
    c.globalAlpha=1;
  },
  draw(t){
    const I=this.imgs,GYv=groundY();
    // 1) cielo de amanecer (degradado en código)
    const g=CX.createLinearGradient(0,0,0,GYv);
    g.addColorStop(0,'#4F58C9');g.addColorStop(.36,'#A072DA');g.addColorStop(.62,'#F08CB4');g.addColorStop(.84,'#FFBE92');g.addColorStop(1,'#FFE0A6');
    CX.fillStyle=g;CX.fillRect(0,0,W,H);
    // 2) resplandor suave del amanecer en el horizonte (sin disco de sol)
    const gl=CX.createRadialGradient(W*.72,GYv*.9,0,W*.72,GYv*.9,Math.max(W,GYv)*.7);
    gl.addColorStop(0,'rgba(255,236,170,.55)');gl.addColorStop(.45,'rgba(255,190,140,.18)');gl.addColorStop(1,'rgba(255,190,140,0)');
    CX.fillStyle=gl;CX.fillRect(0,0,W,H);
    // 3) nubes lejanas y medias (detrás de las montañas)
    CX.save();this.nube(CX,GYv,t,0);this.nube(CX,GYv,t,1);CX.restore();
    // 4) dos capas de montañas con parallax
    const mr=I.mont.naturalWidth/I.mont.naturalHeight;
    [[.06,.30,.55],[.12,.40,1]].forEach(([par,hf,al])=>{
      const mh=Math.min(GYv*hf+40,330),mw=mh*mr,off2=(((camX*par)%mw)+mw)%mw;
      CX.save();CX.globalAlpha=al;
      for(let x=-off2;x<W;x+=mw)CX.drawImage(I.mont,x,GYv-mh+14,mw+1,mh);
      CX.restore();
    });
    // 5) nubes cercanas (delante de las montañas, detrás de las plataformas)
    CX.save();this.nube(CX,GYv,t,2);CX.restore();
  }
};
N1.load();
// ── AREA 1 v2 enemies — Ninja Bandido / Perro Demonio / Rata Ninja / Ave Cuervo / Espíritu Flotante ──
const _BN_ninja_walk='assets/embebidas/bb074fdc3c.png';
const _BN_ninja_dmg='assets/embebidas/8daa699c18.png';
const _BN_ninja_die1='assets/embebidas/88aa6bae66.png';
const _BN_ninja_die2='assets/embebidas/ce45521980.png';
const _BN_dog_walk='assets/embebidas/01abc11723.png';
const _BN_dog_dmg='assets/embebidas/fce7e9b070.png';
const _BN_dog_die1='assets/embebidas/cc76e35424.png';
const _BN_dog_die2='assets/embebidas/05f2294d68.png';
const _BN_rat_walk='assets/embebidas/aaa14acf1c.png';
const _BN_rat_dmg='assets/embebidas/f1b2e8b8a0.png';
const _BN_rat_die1='assets/embebidas/654038d81d.png';
const _BN_rat_die2='assets/embebidas/d39ba11305.png';
const _BN_crow_walk='assets/embebidas/15ed642278.png';
const _BN_crow_dmg='assets/embebidas/8cc0ae425b.png';
const _BN_crow_die1='assets/embebidas/02ffa1f23c.png';
const _BN_crow_die2='assets/embebidas/27abd2d2f0.png';
const _BN_spirit_walk='assets/embebidas/f73230dbcb.png';
const _BN_spirit_dmg='assets/embebidas/9dbafe5f01.png';
const _BN_spirit_die1='assets/embebidas/7de2393461.png';
const _BN_spirit_die2='assets/embebidas/e3f20ede35.png';
const EN1B = {
  ninja: { walk:_img(_BN_ninja_walk), dmg:_img(_BN_ninja_dmg), die:[_img(_BN_ninja_die1),_img(_BN_ninja_die2)] },
  dog: { walk:_img(_BN_dog_walk), dmg:_img(_BN_dog_dmg), die:[_img(_BN_dog_die1),_img(_BN_dog_die2)] },
  rat: { walk:_img(_BN_rat_walk), dmg:_img(_BN_rat_dmg), die:[_img(_BN_rat_die1),_img(_BN_rat_die2)] },
  crow: { walk:_img(_BN_crow_walk), dmg:_img(_BN_crow_dmg), die:[_img(_BN_crow_die1),_img(_BN_crow_die2)] },
  spirit: { walk:_img(_BN_spirit_walk), dmg:_img(_BN_spirit_dmg), die:[_img(_BN_spirit_die1),_img(_BN_spirit_die2)] },
};
// ── AREA 2 — lava/volcanic ninja temple tileset (real art) ──
const _BL_lvGround='assets/embebidas/2fa9d9a331.png';
const _BL_lvPlatLong='assets/embebidas/86657afddb.png';
const _BL_lvPipe='assets/embebidas/0243eed429.png';
const _BL_lvTorii='assets/embebidas/e52470b48d.png';
const _BL_lvDogStatue='assets/embebidas/49537eee88.png';
const _BL_lvLanternPost='assets/embebidas/c1d2677c98.png';
const _BL_lvBamboo='assets/embebidas/e31f463995.png';
const _BL_lvMapleTree='assets/embebidas/2ca33e9bd9.png';
const _BL_lvSpikeTrap='assets/embebidas/df73f4e41d.png';
const LAVA_TILES = {
  ground:_img(_BL_lvGround), platLong:_img(_BL_lvPlatLong), pipe:_img(_BL_lvPipe),
  torii:_img(_BL_lvTorii), dogStatue:_img(_BL_lvDogStatue), lanternPost:_img(_BL_lvLanternPost),
  bamboo:_img(_BL_lvBamboo), mapleTree:_img(_BL_lvMapleTree), spikeTrap:_img(_BL_lvSpikeTrap),
};
// ── AREA 2 enemies — Guerrero Oni / Babosa Tóxica / Arquero Sombra / Samurái Espectral / Araña Demonio ──
const _BN2_oni_walk='assets/embebidas/afabf2570a.png';
const _BN2_oni_dmg='assets/embebidas/18d2b50141.png';
const _BN2_oni_die1='assets/embebidas/45349a0e40.png';
const _BN2_oni_die2='assets/embebidas/c1fe7c23a6.png';
const _BN2_babosa_walk='assets/embebidas/0b38b0ae4b.png';
const _BN2_babosa_dmg='assets/embebidas/5dbc5c67c8.png';
const _BN2_babosa_die1='assets/embebidas/20fd18b265.png';
const _BN2_babosa_die2='assets/embebidas/4240cb7dd9.png';
const _BN2_arquero_walk='assets/embebidas/e12367f1cb.png';
const _BN2_arquero_dmg='assets/embebidas/3c144a5440.png';
const _BN2_arquero_die1='assets/embebidas/45fe4389ec.png';
const _BN2_arquero_die2='assets/embebidas/90256824d2.png';
const _BN2_samurai_walk='assets/embebidas/064ccc4b93.png';
const _BN2_samurai_dmg='assets/embebidas/eaf16ed7bc.png';
const _BN2_samurai_die1='assets/embebidas/266541fb68.png';
const _BN2_samurai_die2='assets/embebidas/fb405f0b9e.png';
const _BN2_arana_walk='assets/embebidas/86e6400d1a.png';
const _BN2_arana_dmg='assets/embebidas/22592421c9.png';
const _BN2_arana_die1='assets/embebidas/b41893a0d8.png';
const _BN2_arana_die2='assets/embebidas/0ef5dea568.png';
const EN2B = {
  oni: { walk:_img(_BN2_oni_walk), dmg:_img(_BN2_oni_dmg), die:[_img(_BN2_oni_die1),_img(_BN2_oni_die2)] },
  babosa: { walk:_img(_BN2_babosa_walk), dmg:_img(_BN2_babosa_dmg), die:[_img(_BN2_babosa_die1),_img(_BN2_babosa_die2)] },
  arquero: { walk:_img(_BN2_arquero_walk), dmg:_img(_BN2_arquero_dmg), die:[_img(_BN2_arquero_die1),_img(_BN2_arquero_die2)] },
  samurai: { walk:_img(_BN2_samurai_walk), dmg:_img(_BN2_samurai_dmg), die:[_img(_BN2_samurai_die1),_img(_BN2_samurai_die2)] },
  arana: { walk:_img(_BN2_arana_walk), dmg:_img(_BN2_arana_dmg), die:[_img(_BN2_arana_die1),_img(_BN2_arana_die2)] },
};
const SPD        = 4.5;    // base speed slightly higher for better feel
const SPD_TOAD   = 5.2;
const JUMP_SAKURA = -13.2;  // Sakura: highest jump
const JUMP_KAGE = -11.4;  // Kage: shorter jump (compensation: dual shot + extra life)
const JUMP       = -13.2;  // default alias
const JUMP_LUIGI = -13.5;

// ── WORLD ──
const WORLD_W_BASE = 5600;
let WORLD_W = WORLD_W_BASE; // recomputed per level in startLevel() — the final level (10) triples this
const PLAT_DY = -100; // platforms at this height — comfortable with new jump arc
let camX=0, enemies=[], coins=[], bullets=[];
/** @type {Plataforma[]} */
let platforms=[];
// ── PERFORMANCE GUARDS ──────────────────────────────────────────
// Powers like the rainbow storm used to flood `bullets` with hundreds of
// glowing entities (each drawn with shadowBlur + a particle trail), which
// froze the browser until the power expired. These caps keep the frame
// budget bounded no matter which power is active.
const MAX_BULLETS = 70;      // hard ceiling on live projectiles
const MAX_TRAIL   = 6;       // trail points kept per projectile
const HEAVY_FX_LIMIT = 28;   // above this, glow/shadowBlur is disabled
function pushBullet(b){
  if(bullets.length>=MAX_BULLETS) bullets.shift(); // drop the oldest
  bullets.push(b);
}
function fxHeavy(){ return bullets.length<=HEAVY_FX_LIMIT; }
let flagX = WORLD_W - 200; // recomputed in startLevel() once WORLD_W is set for the loaded level
let P={};
// Boss fight state
let bossFight={active:false,hp:5,maxHp:5,e:null};
let bossBullets=[]; // real boss attacks — the player must dodge these with movement/jump
// Pause state
let _paused=false;

function groundY(){ return Math.floor(H*0.82); }
// Local ground height at a given world x — only Area 1 (prairie) has raised
// mesas; every other background stays flat, matching layoutLevel's ground segments.
function groundYAt(worldX){
  const GY=groundY();
  const bg=curLV().bg;
  if(bg!=='prairie' && bg!=='night') return GY;
  if(worldX>=150 && worldX<600) return GY-60;   // Mesa A
  if(worldX>=1780 && worldX<2220) return GY-95; // Mesa B
  if(worldX>=3400 && worldX<3720) return GY-55; // Mesa C
  return GY;
}

// ── PLAYER INIT ──
function initP(){
  const iP=GS.char==='kage';
  P={ x:90, y:0, w:36, h:46, vx:0, vy:0,
      onGround:false, jumpHeld:0, jumping:false,
      facing:1, iframes:0, alive:true, anim:0,
      _kunaiT:0, _specialT:0,
      spd:SPD,
      _baseSpd:SPD,
      jumpForce: iP ? JUMP_KAGE : JUMP_SAKURA,   // Sakura jumps higher than Kage
      maxLives:8,
      starOn:false, starTimer:0,
      megaShoot:false, megaTimer:0,
      speedBoost:false, speedTimer:0,
      shieldOn:false, shieldTimer:0,
      ghostOn:false, ghostTimer:0,
      superJump:false, superJumpTimer:0,
      dashOn:false, dashTimer:0,
      lowGrav:false, lowGravTimer:0,
      auraOn:false, auraTimer:0,
      bounceBullets:false, bounceBulletsTimer:0,
      crownOn:false, crownTimer:0,
      magnetOn:false, magnetTimer:0,
      cloneOn:false, cloneTimer:0,
      turboOn:false, turboTimer:0,
      gunOn:false, gunTimer:0, gunAmmo:0,
      rocketOn:false, rocketTimer:0,
      dualShot:false, dualShotTimer:0,       // NEW: dual forward+back shot 15s
      timeFreeze:false, timeFreezeTimer:0,   // NEW: freeze all enemies 8s
      rainbowStorm:false, rainbowStormTimer:0, rainbowStormTick:0, // NEW: omnidirectional bullet storm 5s
      superjump3x:false, superjump3xTimer:0, // NEW: triple jump height 8s
      berserker:false, berserkerTimer:0,     // NEW: kill on touch 10s
      phantom:false, phantomTimer:0,         // NEW: teleport behind enemies 6s
      lightningStorm:false, lightningStormTimer:0, lightningStormTick:0, // NEW: lightning destroys all 8s
      mirrorOn:false, mirrorTimer:0,         // NEW: auto-copy correct answer once
      giantOn:false, giantTimer:0,           // NEW: giant mode stomps all 8s
      timewarpOn:false, timewarpTimer:0,     // NEW: enemies freeze + walk backwards 10s
      crouching:false,
      _baseW:36, _baseH:46, _squashY:1, _squashX:1,
      _jWas:false, _aWas:false, _xWas:false,
      coyote:0,
      jumpBuffer:0 };
  GS.lives=P.maxLives;
  P.y = groundY()-P.h-2;
}

// ── PIPES (ground decorations + enemy spawners) ──
let pipes=[];
let areaSpikes=[]; // Area 1 spike-trap strips: [{x,w}] — always sit on the local ground surface

// ── LAYOUT ──
// ── SECRET CHEAT CODE: Shift + 2 3 1 9  OR  God Icon + PIN ──
let _cheatSeq = [];
const _CHEAT_CODE = ['2','3','1','9'];
document.addEventListener('keydown', e => {
  if(e.shiftKey && ['2','3','1','9'].includes(e.key)){
    _cheatSeq.push(e.key);
    if(_cheatSeq.length > 4) _cheatSeq.shift();
    if(_cheatSeq.join('') === '2319'){
      _cheatSeq = [];
      // In-game: god mode powers. From menu: open level selector.
      if(GS.running){ _activateGodMode(); }
      else { openLevelSelector(); }
    }
  } else if(!e.shiftKey){
    _cheatSeq = [];
  }
});

// God mode icon PIN entry (appears when icon clicked on menu)
let _godPinBuf = '';
function _handleGodIconClick(){
  // Show subtle PIN prompt
  const existing = document.getElementById('godPinModal');
  if(existing){ existing.remove(); return; }
  const modal = document.createElement('div');
  modal.id = 'godPinModal';
  modal.style.cssText = `position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.01)`;
  modal.innerHTML = `
    <div style="background:linear-gradient(135deg,rgba(2,4,60,.98),rgba(0,2,38,.99));
      border:2px solid rgba(255,215,0,.3);border-radius:12px;padding:20px 24px;
      display:flex;flex-direction:column;gap:10px;align-items:center;
      box-shadow:0 0 40px rgba(0,0,0,.8);min-width:220px">
      <div style="font-family:var(--nj-font-display);font-size:9px;color:rgba(255,215,0,.5);letter-spacing:3px">● ● ● ●</div>
      <input id="godPinInput" type="password" maxlength="4" inputmode="numeric"
        style="width:120px;text-align:center;background:rgba(0,0,40,.9);
        border:2px solid rgba(255,215,0,.3);border-radius:6px;padding:8px;
        color:#FFD700;font-family:var(--nj-font-display);font-size:16px;letter-spacing:6px;outline:none"
        placeholder="____">
      <div id="godPinErr" style="font-family:var(--nj-font-display);font-size:7px;color:#FF4466;display:none">Clave incorrecta</div>
    </div>`;
  document.body.appendChild(modal);
  const inp = document.getElementById('godPinInput');
  inp.focus();
  inp.addEventListener('input', ()=>{
    if(inp.value.length === 4){
      if(inp.value === '2319'){
        modal.remove();
        openLevelSelector();
      } else {
        document.getElementById('godPinErr').style.display='block';
        inp.value='';
        setTimeout(()=>modal.remove(), 1200);
      }
    }
  });
  modal.addEventListener('click', e=>{ if(e.target===modal) modal.remove(); });
  document.addEventListener('keydown', function esc(e){ if(e.key==='Escape'){ modal.remove(); document.removeEventListener('keydown',esc); }});
}

function _activateGodMode(){
  if(!GS.running)return;
  // Star power 30 seconds — kills all enemies on touch
  P.starOn = true; P.starTimer = 1800; // 30s at 60fps
  // Turbo x3 — 30 seconds
  P.turboOn = true; P.turboTimer = 1800;
  P.spd = P._baseSpd * 3.0;
  // Max lives
  GS.lives = Math.min(GS.lives + 3, 8); updHUD();
  // Combo visual burst
  confetti(40);
  screenShake(8, 500);
  spawnPfx(W/2, H/2, '#FFD700', 20);
  spawnPfx(W/2, H/2, '#FF00FF', 14);
  spawnPfx(W/2, H/2, '#00FFFF', 14);
  spawnTfx(W/2 - 120, H * 0.3, '⚡ MODO MAESTRO ACTIVADO ⚡', '#FFD700', 'clamp(13px,2.5vw,19px)');
  setTimeout(()=>spawnTfx(W/2 - 60, H * 0.42, '🌟 x3 Vel + Invencible 30s 🌟', '#FF88FF', 'clamp(10px,2vw,14px)'), 400);
  SFX.win();
}

// ══════════════════════════════════════════════════════
// 🟦 GEOMETRY DASH MODE — Level 7  ·  NUEVA DINÁMICA
// ══════════════════════════════════════════════════════
// El cubo NUNCA se detiene. Las preguntas aparecen en un
// HUD flotante arriba. La respuesta se elige pasando por
// la PLATAFORMA correcta en el suelo (4 carriles) usando
// las teclas 1-2-3-4, o simplemente SALTANDO sobre la
// plataforma con el número correcto.
// ──────────────────────────────────────────────────────
let _gdMode=false, _gdSpeed=5.5, _gdScrollX=0;
let _gdY=0, _gdVY=0, _gdOnGround=true;
let _gdObstacles=[], _gdDeaths=0, _gdBeat=0;
let _gdParticles=[], _gdCubeRot=0;
let _gdFloor=0, _gdCeiling=0;
let _gdColors=['#FF6600','#FFCC00','#00FF88','#00CCFF','#FF00FF','#FF4444'];
let _gdColorIdx=0, _gdTrail=[], _gdIntro=0, _gdJumpHeld=false;

// New: active question shown as HUD (no popup, cube keeps moving)
let _gdCurQ=null;        // current question object {a,b,ans,opts[4]}
let _gdQAnswered=false;  // was last answer correct?
let _gdQFeedback=0;      // frames of feedback flash
let _gdQFeedbackOk=true;
let _gdAnswered=0;       // total questions answered correctly this run

// Answer lanes: 4 colored platforms that scroll in when a question is active
// Each lane has a number 1-4 and shows one of the 4 answer options
// Cube collides with lane to "answer" — or player presses 1/2/3/4 key
let _gdLanes=[];         // [{x, laneIdx (0-3), answered, correct, val, flashT}]
let _gdLaneSpacing=0;    // calculated from W

// ── Build track ───────────────────────────────────────
function _gdBuildTrack(startX, bonusMode){
  const obs=[]; let ox=startX;
  const QS=bonusMode?0:(curLV().qs||0);
  const totalSections=bonusMode?18:Math.max(QS,1);
  for(let i=0;i<totalSections;i++){
    for(let j=0;j<2+Math.floor(Math.random()*2);j++){
      ox+=180+Math.floor(Math.random()*180);
      const t=['spike','block','spike','double'][Math.floor(Math.random()*4)];
      obs.push({x:ox,type:t,answered:false,
        h:t==='block'?48:t==='double'?72:36,
        w:t==='block'?48:t==='double'?38:26});
    }
    if(!bonusMode&&i<QS){
      ox+=300+Math.floor(Math.random()*160);
      obs.push({x:ox,type:'qzone',answered:false,h:0,w:0,qIdx:i});
    }
  }
  ox+=500;
  obs.push({x:ox,type:'finish',answered:false,h:0,w:0});
  return obs;
}

// ── Generate a fresh question for the HUD ────────────
function _gdGenQ(){
  const lv=curLV();
  const tables=lv.tables, maxB=lv.maxB;
  const a=tables[Math.floor(Math.random()*tables.length)];
  const b=2+Math.floor(Math.random()*(maxB-1));
  const ans=a*b;
  const opts=[ans]; let tries=0;
  while(opts.length<4&&tries<200){
    tries++;
    let fk;
    const r=Math.random();
    if(r<.33) fk=ans+(1+Math.floor(Math.random()*4))*(Math.random()<.5?1:-1);
    else if(r<.66) fk=a*(b+(1+Math.floor(Math.random()*3))*(Math.random()<.5?1:-1));
    else fk=ans+(2+Math.floor(Math.random()*8))*(Math.random()<.5?1:-1);
    fk=Math.max(2,fk);
    if(!opts.includes(fk))opts.push(fk);
  }
  while(opts.length<4)opts.push(ans+opts.length*7+3);
  // Shuffle
  for(let i=opts.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[opts[i],opts[j]]=[opts[j],opts[i]];}
  return{a,b,ans,opts};
}

// ── Spawn answer lanes when cube passes a qzone ──────
function _gdSpawnLanes(qzoneX){
  _gdCurQ=_gdGenQ();
  _gdQAnswered=false;
  _gdLaneSpacing=Math.min(W*0.18,130);
  const totalW=_gdLaneSpacing*4;
  const startX=qzoneX+80; // lanes appear ahead of the qzone marker
  _gdLanes=_gdCurQ.opts.map((val,i)=>({
    x:startX+i*_gdLaneSpacing,
    laneIdx:i,
    val,
    correct:(val===_gdCurQ.ans),
    answered:false,
    flashT:0,
    flashOk:false,
  }));
}

// ── Key press 1-4 while question active ─────────────
function _gdPressAnswer(n){
  if(!_gdCurQ||_gdQAnswered)return;
  if(n<1||n>4)return;
  const lane=_gdLanes[n-1];
  if(!lane||lane.answered)return;
  _gdResolveAnswer(lane);
}

function _gdResolveAnswer(lane){
  if(!lane||lane.answered||_gdQAnswered)return;
  lane.answered=true;
  _gdQAnswered=true;
  if(lane.correct){
    lane.flashT=40; lane.flashOk=true;
    _gdAnswered++;
    GS.correct++; GS.streak++;
    if(GS.streak>GS.maxStreak)GS.maxStreak=GS.streak;
    const pts=Math.floor(curLV().pts*(P.crownOn?2:1));
    GS.score+=pts; GS.totalScore+=pts;
    GS.qIdx++; awardXP(50);
    SFX.correct(); flashGreen();
    spawnTfx(W/2-60,_gdFloor-90,'✅ +'+pts,'#00FF88','clamp(13px,2.5vw,20px)');
    if(GS.streak>=3) showComboBanner(GS.streak);
    updHUD(); checkWin();
  } else {
    lane.flashT=40; lane.flashOk=false;
    GS.wrong++; GS.streak=0; GS.lives--;
    SFX.wrong(); flashRed(); screenShake(4,200);
    spawnTfx(W/2-60,_gdFloor-90,`✗ Era ${_gdCurQ.ans}`,'#FF2244','clamp(13px,2.5vw,20px)');
    GS.qIdx++;
    updHUD();
    if(GS.lives<=0){setTimeout(()=>gameOver(),600);return;}
  }
  // Clear question after brief delay
  setTimeout(()=>{_gdCurQ=null;_gdLanes=[];},900);
}

function gdInit(){
  const isBonus=!!(curLV()&&curLV().gdBonus);
  _gdMode=true; _gdVY=0; _gdOnGround=true; _gdScrollX=0; _gdDeaths=0;
  _gdBeat=0; _gdCubeRot=0; _gdParticles=[]; _gdTrail=[]; _gdColorIdx=0;
  _gdIntro=80; _gdCurQ=null; _gdLanes=[]; _gdAnswered=0; _gdQAnswered=false;
  _gdFloor=H*0.72; _gdCeiling=H*0.12;
  _gdY=_gdFloor-30;
  _gdObstacles=_gdBuildTrack(W+260, isBonus);
  if(isBonus){
    spawnTfx(W/2-160,H*.32,'🟦 NINJA DASH — BONUS','#FFD700','clamp(13px,2.5vw,20px)');
    setTimeout(()=>spawnTfx(W/2-140,H*.44,'¡Recoge poderes y llega a la META! Sin preguntas 🎉','#AAFFCC','clamp(8px,1.4vw,11px)'),600);
    // Spawn many sky powers immediately for the bonus level
    setTimeout(()=>{for(let i=0;i<5;i++) setTimeout(()=>spawnSkyItem(),i*400);},1000);
  } else {
    spawnTfx(W/2-140,H*.32,'🟦 NINJA DASH','#00FFCC','clamp(15px,3vw,24px)');
    setTimeout(()=>spawnTfx(W/2-120,H*.44,'SALTA ↑  |  responde con 1·2·3·4','#FFFFFF','clamp(9px,1.6vw,13px)'),600);
  }
  tone(523,'square',.15,.3,0);tone(784,'square',.12,.3,.15);tone(1047,'square',.1,.3,.3);
}

function gdReset(){
  const isBonus=!!(curLV()&&curLV().gdBonus);
  _gdDeaths++;
  screenShake(5,200); SFX.wrong();
  spawnTfx(W/2-60,H*.35,`💀 MUERTE #${_gdDeaths}`,'#FF4444','clamp(13px,2.5vw,20px)');
  _gdFloor=H*0.72; _gdCeiling=H*0.12;
  _gdVY=0; _gdOnGround=true; _gdScrollX=0;
  _gdParticles=[]; _gdTrail=[]; _gdIntro=50;
  _gdY=_gdFloor-30;
  _gdCurQ=null; _gdLanes=[]; _gdQAnswered=false;
  _gdObstacles=_gdBuildTrack(W+260, isBonus);
}

function gdJumpFn(){
  if(!_gdMode||_gdIntro>0||!_gdOnGround)return;
  _gdVY=-13; _gdOnGround=false; _gdJumpHeld=true; SFX.jump();
  for(let i=0;i<6;i++) _gdParticles.push({
    x:80,y:_gdFloor,
    vx:(Math.random()-0.5)*5,vy:-2-Math.random()*4,
    life:1,r:3+Math.random()*4,hue:(_gdColorIdx*60)%360
  });
}

function gdUpdate(dt){
  if(!_gdMode)return;
  _gdFloor=H*0.72; _gdCeiling=H*0.12;
  if(_gdIntro>0){ _gdIntro=Math.max(0,_gdIntro-dt); _gdY=_gdFloor-30; _gdOnGround=true; return; }

  // ── Movement — NEVER stops ───────────────────────
  _gdScrollX+=_gdSpeed*dt;
  _gdSpeed=Math.min(10,5.5+_gdScrollX*0.00010);
  _gdBeat+=dt; if(_gdBeat>26){_gdBeat=0;_gdColorIdx=(_gdColorIdx+1)%_gdColors.length;}

  // Jump input
  const jNow=K['ArrowUp']||K[' ']||K['Space']||K['KeyW'];
  if(jNow&&!_gdJumpHeld) gdJumpFn();
  _gdJumpHeld=!!jNow;

  // Gravity
  _gdVY+=0.82*dt; _gdY+=_gdVY*dt;
  const floorRest=_gdFloor-30;
  if(_gdY>=floorRest){_gdY=floorRest;_gdVY=0;_gdOnGround=true;}
  if(_gdY<=_gdCeiling){_gdY=_gdCeiling;_gdVY=2;}
  _gdCubeRot+=(_gdOnGround?0:5.5)*dt;

  // Trail
  _gdTrail.push({x:80,y:_gdY+14,life:1,hue:(_gdColorIdx*60)%360});
  _gdTrail=_gdTrail.filter(t=>{t.life-=0.09*dt;return t.life>0;});
  _gdParticles=_gdParticles.filter(p=>{
    p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=0.15*dt;p.life-=0.05*dt;return p.life>0;
  });

  const cubeX=80, cubeSize=28, cubeY=_gdY;

  // ── Obstacles ────────────────────────────────────
  let hit=false;
  _gdObstacles.forEach(o=>{
    o.x-=_gdSpeed*dt;
    if(o.x>W+120||o.x<-200)return;

    if(o.type==='finish'){
      const isBonus=!!(curLV()&&curLV().gdBonus);
      if(cubeX+cubeSize>o.x&&(GS.allQsDone||_ADMIN||isBonus)){
        _gdMode=false; SFX.clear(); confetti(40);
        spawnTfx(W/2-80,H*.3,'🏁 ¡COMPLETADO!','#FFD700','clamp(14px,3vw,22px)');
        setTimeout(()=>levelDone(),800);
      }
      return;
    }
    if(o.answered)return;
    // Qzone: spawn answer lanes when cube is within sight range
    if(o.type==='qzone'&&o.x<W*0.7&&o.x>W*0.4&&!_gdCurQ&&!_gdQAnswered){
      o.answered=true; // mark so we don't spawn twice
      _gdSpawnLanes(o.x);
    }
    if(o.type!=='qzone'){
      const hx=cubeX+cubeSize>o.x-2&&cubeX<o.x+o.w+2;
      const hy=cubeY+cubeSize>_gdFloor-o.h-2&&cubeY<_gdFloor;
      if(hx&&hy)hit=true;
    }
  });
  _gdObstacles=_gdObstacles.filter(o=>o.x>-300);

  // ── Answer lanes ─────────────────────────────────
  _gdLanes.forEach(lane=>{
    lane.x-=_gdSpeed*dt;
    if(lane.flashT>0)lane.flashT-=dt;
    // Cube collision with lane platform (cube runs into it at ground level)
    if(!lane.answered&&!_gdQAnswered){
      const lw=70, lh=22;
      const lTop=_gdFloor-lh;
      const hx=cubeX+cubeSize>lane.x&&cubeX<lane.x+lw;
      const hy=cubeY+cubeSize>=lTop-2&&cubeY<_gdFloor;
      if(hx&&hy&&_gdOnGround){
        _gdResolveAnswer(lane);
      }
    }
  });
  // Remove lanes that scrolled off screen
  if(_gdLanes.length>0&&_gdLanes[_gdLanes.length-1].x<-80){
    // Unanswered — treat as timeout/wrong
    if(!_gdQAnswered&&_gdCurQ){
      GS.wrong++; GS.streak=0; GS.lives--;
      SFX.wrong(); flashRed();
      spawnTfx(W/2-60,_gdFloor-90,`⏰ Sin respuesta! Era ${_gdCurQ.ans}`,'#FF8800','clamp(11px,2vw,16px)');
      GS.qIdx++; updHUD();
      if(GS.lives<=0){setTimeout(()=>gameOver(),600);}
    }
    _gdCurQ=null; _gdLanes=[]; _gdQAnswered=false;
  }

  if(hit){
    _gdMode=false;
    for(let i=0;i<20;i++) _gdParticles.push({
      x:cubeX+14,y:cubeY+14,
      vx:(Math.random()-0.5)*12,vy:-4-Math.random()*7,
      life:1.3,r:3+Math.random()*7,hue:Math.random()*360
    });
    setTimeout(()=>{_gdMode=true;gdReset();},700);
  }
}

function gdHandleCorrect(){/* legacy stub — new mechanic uses _gdResolveAnswer */}

function gdRender(){
  if(!_gdMode)return;
  const t2=Date.now()*.001;

  // ── Background ───────────────────────────────────
  const bg=CX.createLinearGradient(0,0,0,H);
  bg.addColorStop(0,'#000B1E');bg.addColorStop(0.6,'#050D30');bg.addColorStop(1,'#0A1840');
  CX.fillStyle=bg;CX.fillRect(0,0,W,H);

  // Scrolling grid
  CX.save();CX.globalAlpha=0.08;CX.strokeStyle=_gdColors[_gdColorIdx];CX.lineWidth=1;
  const gs=80,go=_gdScrollX%gs;
  for(let gx=0;gx<W+gs;gx+=gs){CX.beginPath();CX.moveTo(gx-go,0);CX.lineTo(gx-go,H);CX.stroke();}
  for(let gy=0;gy<H;gy+=gs){CX.beginPath();CX.moveTo(0,gy);CX.lineTo(W,gy);CX.stroke();}
  CX.restore();

  // Floor glow
  CX.save();CX.shadowColor=_gdColors[_gdColorIdx];CX.shadowBlur=16;
  CX.fillStyle=_gdColors[_gdColorIdx];CX.fillRect(0,_gdFloor,W,H-_gdFloor);
  CX.restore();
  // Ceiling line
  CX.save();CX.fillStyle='rgba(255,255,255,.15)';CX.fillRect(0,_gdCeiling-2,W,2);CX.restore();

  // Trail
  _gdTrail.forEach(tr=>{
    CX.save();CX.globalAlpha=tr.life*.6;
    CX.fillStyle=`hsl(${tr.hue},100%,65%)`;
    CX.fillRect(tr.x-5,tr.y,10,20);
    CX.restore();
  });

  // ── Obstacles ────────────────────────────────────
  _gdObstacles.forEach(o=>{
    if(o.x>W+60||o.x<-80)return;
    CX.save();
    if(o.type==='spike'||o.type==='double'){
      const cnt=o.type==='double'?2:1;
      CX.shadowColor='#FF4444';CX.shadowBlur=14;CX.fillStyle='#FF3333';
      for(let si=0;si<cnt;si++){
        CX.beginPath();
        CX.moveTo(o.x+si*28,_gdFloor);
        CX.lineTo(o.x+si*28+14,_gdFloor-o.h);
        CX.lineTo(o.x+(si+1)*28,_gdFloor);
        CX.closePath();CX.fill();
        CX.strokeStyle='#FF8888';CX.lineWidth=1.5;CX.stroke();
      }
    } else if(o.type==='block'){
      CX.shadowColor='#8899FF';CX.shadowBlur=14;
      const bg2=CX.createLinearGradient(o.x,_gdFloor-o.h,o.x+o.w,_gdFloor);
      bg2.addColorStop(0,'#5566BB');bg2.addColorStop(1,'#2233AA');
      CX.fillStyle=bg2;CX.fillRect(o.x,_gdFloor-o.h,o.w,o.h);
      CX.strokeStyle='#AABBFF';CX.lineWidth=2;CX.strokeRect(o.x,_gdFloor-o.h,o.w,o.h);
      // Cross pattern
      CX.strokeStyle='rgba(255,255,255,.15)';CX.lineWidth=1;
      CX.beginPath();CX.moveTo(o.x,_gdFloor-o.h);CX.lineTo(o.x+o.w,_gdFloor);CX.stroke();
      CX.beginPath();CX.moveTo(o.x+o.w,_gdFloor-o.h);CX.lineTo(o.x,_gdFloor);CX.stroke();
    } else if(o.type==='finish'){
      const fw=16, fh=_gdFloor-_gdCeiling;
      const rainbow=['#FF0044','#FF8800','#FFD700','#00FF88','#00D4FF','#CC44FF'];
      rainbow.forEach((c,ri)=>{
        CX.fillStyle=c;CX.globalAlpha=0.65+Math.sin(t2*3+ri)*.35;
        CX.fillRect(o.x+ri*fw,_gdCeiling,fw,fh);
      });
      CX.globalAlpha=1;
      CX.shadowColor='#FFD700';CX.shadowBlur=22+Math.sin(t2*4)*8;
      CX.fillStyle='#FFFFFF';
      CX.font=`${Math.floor(W*.016)}px NJ Display,system-ui,sans-serif`;
      CX.textAlign='center';
      CX.fillText('🏁 META',o.x+rainbow.length*fw/2,_gdCeiling+55);
      CX.shadowBlur=0;
    }
    CX.restore();
  });

  // ── Answer Lanes ─────────────────────────────────
  const lw=70, lh=22;
  const laneColors=['#FF4488','#FFB800','#00CC88','#4488FF'];
  const laneKeys=['1','2','3','4'];
  _gdLanes.forEach((lane,i)=>{
    if(lane.x>W+80||lane.x<-100)return;
    CX.save();
    const isCorrect=lane.correct;
    const flashing=lane.flashT>0;
    const baseColor=laneColors[i];
    const alpha=lane.answered?0.3:1;

    // Platform body
    CX.globalAlpha=alpha;
    if(flashing){
      CX.shadowColor=lane.flashOk?'#00FF88':'#FF2244';
      CX.shadowBlur=30;
      CX.fillStyle=lane.flashOk?'rgba(0,255,100,.9)':'rgba(255,30,60,.9)';
    } else {
      CX.shadowColor=baseColor;CX.shadowBlur=12;
      const pg=CX.createLinearGradient(lane.x,_gdFloor-lh,lane.x+lw,_gdFloor);
      pg.addColorStop(0,baseColor+'CC');pg.addColorStop(1,baseColor+'66');
      CX.fillStyle=pg;
    }
    CX.fillRect(lane.x,_gdFloor-lh,lw,lh);

    // Platform top highlight
    CX.fillStyle='rgba(255,255,255,.25)';CX.fillRect(lane.x,_gdFloor-lh,lw,3);

    // Answer number label (key hint)
    CX.shadowBlur=0;
    CX.fillStyle=flashing?(lane.flashOk?'#FFFFFF':'#FFFFFF'):'#FFFFFF';
    CX.font=`${Math.floor(lw*.22)}px NJ Display,system-ui,sans-serif`;
    CX.textAlign='center';
    CX.fillText(laneKeys[i],lane.x+lw/2,_gdFloor-lh-8);

    // Answer value on platform
    CX.fillStyle=flashing&&lane.flashOk?'#00FF88':flashing?'#FF2244':'#FFFFFF';
    CX.font=`${Math.floor(lw*.26)}px NJ Display,system-ui,sans-serif`;
    CX.fillText(lane.val,lane.x+lw/2,_gdFloor-5);

    // Correct indicator — subtle star glow on correct lane
    if(isCorrect&&!lane.answered&&!_gdQAnswered){
      CX.globalAlpha=0.12+Math.sin(t2*4)*0.08;
      CX.fillStyle=baseColor;
      CX.fillRect(lane.x-4,_gdFloor-lh-40,lw+8,40);
    }
    CX.globalAlpha=1;
    CX.restore();
  });

  // ── Particles ────────────────────────────────────
  _gdParticles.forEach(p=>{
    CX.save();CX.globalAlpha=p.life;
    CX.shadowColor=`hsl(${p.hue},100%,65%)`;CX.shadowBlur=8;
    CX.fillStyle=`hsl(${p.hue},100%,65%)`;
    CX.beginPath();CX.arc(p.x,p.y,p.r*p.life,0,Math.PI*2);CX.fill();
    CX.restore();
  });

  // ── Cube ─────────────────────────────────────────
  const cs=28,cx2=80,cy2=_gdY;
  CX.save();
  CX.translate(cx2+cs/2,cy2+cs/2);CX.rotate(_gdCubeRot*Math.PI/180);
  CX.shadowColor=_gdColors[_gdColorIdx];CX.shadowBlur=20;
  CX.fillStyle=_gdColors[_gdColorIdx];CX.fillRect(-cs/2,-cs/2,cs,cs);
  CX.strokeStyle='#FFFFFF';CX.lineWidth=2.5;CX.strokeRect(-cs/2,-cs/2,cs,cs);
  CX.strokeStyle='rgba(255,255,255,.35)';CX.lineWidth=1;
  CX.beginPath();CX.moveTo(-cs/2,0);CX.lineTo(cs/2,0);CX.moveTo(0,-cs/2);CX.lineTo(0,cs/2);CX.stroke();
  CX.fillStyle=(GS.char==='luigi'?'#006600':'#CC2200');
  CX.fillRect(-8,-cs/2-7,16,7);CX.fillRect(-12,-cs/2-12,24,6);
  CX.restore();

  // ── Question HUD (floating, non-blocking) ────────
  if(_gdCurQ&&!_gdQAnswered){
    const qy=_gdCeiling+18;
    const qw=Math.min(W*0.55,380);
    const qx=W/2-qw/2;
    // Background
    CX.save();
    CX.globalAlpha=0.88;
    CX.fillStyle='rgba(0,5,30,.95)';
    if(CX.roundRect)CX.roundRect(qx,qy,qw,64,10);
    else CX.rect(qx,qy,qw,64);
    CX.fill();
    // Border — pulsing
    const pulse=0.5+Math.sin(t2*6)*0.5;
    CX.strokeStyle=`rgba(0,200,255,${0.5+pulse*0.5})`;CX.lineWidth=2;CX.stroke();
    CX.globalAlpha=1;
    // Expression
    const fs=Math.floor(W*.025);
    oTxt(`${_gdCurQ.a} × ${_gdCurQ.b} = ?`,W/2,qy+26,'#FFFFFF',fs,'center',3,'rgba(0,0,0,.9)');
    // Key hints below expression
    const hint=`[1] ${_gdCurQ.opts[0]}   [2] ${_gdCurQ.opts[1]}   [3] ${_gdCurQ.opts[2]}   [4] ${_gdCurQ.opts[3]}`;
    oTxt(hint,W/2,qy+50,'#AADDFF',Math.floor(W*.01),'center',2,'rgba(0,0,0,.8)');
    CX.restore();

    // Arrow pointing to correct lane from above
    const correctLane=_gdLanes.find(l=>l.correct&&!l.answered);
    if(correctLane&&correctLane.x>0&&correctLane.x<W){
      CX.save();
      CX.globalAlpha=0.08+Math.sin(t2*5)*0.06; // very subtle — don't give away answer!
      CX.fillStyle='#FFFFFF';
      const ax=correctLane.x+35, ayTop=_gdFloor-80, ayBot=_gdFloor-lh-16;
      CX.beginPath();CX.moveTo(ax,ayBot);CX.lineTo(ax-8,ayTop);CX.lineTo(ax+8,ayTop);CX.closePath();CX.fill();
      CX.restore();
    }
  }

  // ── Intro overlay ─────────────────────────────────
  if(_gdIntro>0){
    CX.save();
    CX.globalAlpha=Math.min(0.75,_gdIntro/80)*0.9;
    CX.fillStyle='rgba(0,0,20,.95)';CX.fillRect(0,0,W,H);
    const c2=`hsl(${(t2*80)%360},100%,65%)`;
    CX.globalAlpha=Math.min(1,_gdIntro/50);
    CX.shadowColor=c2;CX.shadowBlur=28;CX.fillStyle=c2;
    CX.font=`bold ${Math.floor(W*.028)}px monospace`;CX.textAlign='center';
    CX.fillText('🟦 NINJA DASH 🟦',W/2,H*.37);
    CX.shadowBlur=0;CX.fillStyle='rgba(255,255,255,.9)';
    CX.font=`${Math.floor(W*.014)}px monospace`;
    CX.fillText('↑ ESPACIO = saltar obstáculos',W/2,H*.50);
    CX.fillStyle='#FFD700';
    CX.fillText('1  2  3  4 = responder sin parar',W/2,H*.58);
    CX.restore();
  }

  // ── Bottom HUD ───────────────────────────────────
  CX.save();
  CX.fillStyle='rgba(0,0,0,.55)';
  if(CX.roundRect)CX.roundRect(10,H-52,260,26,5);else CX.rect(10,H-52,260,26);
  CX.fill();
  CX.fillStyle='#AAFFCC';CX.font='bold 10px monospace';CX.textAlign='left';
  CX.fillText(`🟦 GeoNinja  💀${_gdDeaths}  ✅${GS.qIdx}/${curLV().qs}  📏${Math.floor(_gdScrollX/100)}m`,18,H-34);
  CX.restore();
}
// XP thresholds: every ~2500 score points = 1 XP level (~4 levels of normal play)
const XP_PER_LEVEL = 2500;
let _xpBar = 0; // current XP within this level (0..XP_PER_LEVEL)
let _xpTotalLevels = 0; // how many XP level-ups happened total
let _xpRewardAnim = 0; // frames of reward animation

function awardXP(amount){
  _xpBar += amount;
  if(_xpBar >= XP_PER_LEVEL){
    _xpBar -= XP_PER_LEVEL;
    _xpTotalLevels++;
    _xpLevelUp();
  }
}
function _xpLevelUp(){
  _xpRewardAnim = 180; // 3s animation
  // Alternate: odd levels = +1 life, even = turbo speed burst
  const isLife = (_xpTotalLevels % 2 === 1);
  if(isLife){
    GS.lives = Math.min(GS.lives + 1, 8);
    updHUD();
    SFX.life();
    spawnTfx(W/2 - 80, H * 0.35, '⭐ ¡VIDA EXTRA!', '#FF4488', 'clamp(16px,3vw,26px)');
    spawnPfx(W/2, H*0.35, '#FF4488', 24);
    spawnPfx(W/2, H*0.35, '#FFD700', 16);
    confetti(40);
  } else {
    // Turbo speed — 3× speed for 10 seconds with sparkle trail
    P.turboOn = true;
    P.turboTimer = 600; // 10s at 60fps
    P.spd = P._baseSpd * 3.0;
    spawnTfx(W/2 - 100, H * 0.35, '⭐ ¡TURBO x3! 10s', '#FFD700', 'clamp(16px,3vw,26px)');
    SFX.combo();
    spawnPfx(W/2, H*0.35, '#FFD700', 20);
    spawnPfx(W/2, H*0.35, '#FFFFFF', 14);
    confetti(30);
  }
  screenShake(6, 300);
}
// Turbo trail sparkles
let _turboTrail = [];
const MAX_TURBO_TRAIL = 26; // hard cap — this power can run for up to 15s straight,
// so an uncapped trail (with per-particle shadowBlur) is exactly what was
// freezing the browser a few seconds after grabbing it.
function updateTurbo(dt){
  if(P.turboOn){
    P.turboTimer -= dt;
    if(P.turboTimer <= 0){
      P.turboOn = false;
      if(!P.speedBoost && !P.dashOn) P.spd = P._baseSpd;
      spawnTfx(P.x-camX, P.y-30, '💨 Turbo fin', '#888', 'clamp(9px,1.8vw,13px)');
    } else {
      // Spawn sparkle trail every few frames — skipped once the trail is
      // already full, so it can never keep growing past the cap
      if(_turboTrail.length < MAX_TURBO_TRAIL && Math.random() < 0.5*(window.NinjaCalidad?window.NinjaCalidad.fx:1)){
        _turboTrail.push({x:P.x+P.w/2-camX, y:P.y+P.h/2, life:1, r:4+Math.random()*5,
          vx:(Math.random()-0.5)*1.5, vy:-1-Math.random()*1.5,
          hue: Math.floor(Math.random()*60+30)});
      }
    }
  }
  _turboTrail = _turboTrail.filter(s=>{ s.life-=0.045*dt; s.x+=s.vx*dt; s.y+=s.vy*dt; return s.life>0; });
  if(_turboTrail.length>MAX_TURBO_TRAIL) _turboTrail.length=MAX_TURBO_TRAIL; // belt-and-braces
}
function drawTurboTrail(){
  if(!_turboTrail.length) return;
  // Perf guard: shadowBlur is the expensive part — drop it once there are
  // many particles or the game has already detected low FPS (_perfMode),
  // instead of paying full glow cost on every single sparkle every frame.
  const heavy = false; // sin shadowBlur
  _turboTrail.forEach(s=>{
    CX.save();
    CX.globalAlpha = s.life * 0.85;
    if(heavy){ CX.shadowColor = `hsl(${s.hue},100%,65%)`; CX.shadowBlur = 10; }
    CX.fillStyle = `hsl(${s.hue},100%,70%)`;
    CX.beginPath(); CX.arc(s.x, s.y, s.r*s.life, 0, Math.PI*2); CX.fill();
    CX.restore();
  });
}
function drawXPBar(){
  if(!GS.running) return;
  // Ninja plaque frame drawn over a canvas-filled progress
  // track — the plaque's own PNG has a transparent cut-out where the track
  // goes, so the fill we draw first is only visible through that cut-out.
  const barW = Math.min(W*0.52, 480);
  const barH = barW * (hudBarImg.height / hudBarImg.width || 158/1400);
  const bx = W/2 - barW/2, by = H - barH - 6;
  const pct = Math.min(1, _xpBar / XP_PER_LEVEL);
  // Track interior sits at ~21.5%–88.5% of the plaque width, ~31%–79% height
  const trackX = bx + barW*0.218, trackW = barW*(0.885-0.218);
  const trackY = by + barH*0.31, trackH = barH*(0.79-0.31);
  CX.save();
  CX.globalAlpha = 0.92;
  CX.fillStyle = 'rgba(3,6,20,.85)';
  if(CX.roundRect) CX.roundRect(trackX, trackY, trackW, trackH, trackH/2); else CX.rect(trackX, trackY, trackW, trackH);
  CX.fill();
  const xpG = CX.createLinearGradient(trackX, 0, trackX+trackW, 0);
  xpG.addColorStop(0, '#FF88FF'); xpG.addColorStop(0.5, '#FFD700'); xpG.addColorStop(1, '#00FFCC');
  CX.fillStyle = xpG;
  CX.shadowColor = '#FFD700'; CX.shadowBlur = fxHeavy()?10:0;
  const fillW = Math.max(trackH, trackW*pct); // never smaller than the rounded cap
  if(pct>0.01){ if(CX.roundRect) CX.roundRect(trackX, trackY, fillW, trackH, trackH/2); else CX.rect(trackX, trackY, fillW, trackH); CX.fill(); }
  CX.shadowBlur = 0;
  CX.restore();
  // Plaque artwork on top (its interior is transparent, border/icons/text opaque)
  if(hudBarImg.complete) CX.drawImage(hudBarImg, bx, by, barW, barH);
  // XP level badge, in the small left oval of the plaque
  CX.save(); CX.globalAlpha = 0.95;
  oTxt(`${_xpTotalLevels}`, bx + barW*0.126, by + barH*0.5+1, '#FFD700', Math.max(9,Math.floor(barH*.34)), 'center', 2, 'rgba(0,0,0,.85)');
  CX.restore();
  CX.save();
  CX.globalAlpha = 0.9;
  // Reward anim flash
  if(_xpRewardAnim > 0){
    _xpRewardAnim--;
    CX.globalAlpha = (_xpRewardAnim/180)*0.3*Math.sin(_xpRewardAnim*0.2);
    CX.fillStyle = '#FFD700';
    CX.fillRect(0,0,W,H);
  }
  CX.restore();
}
let _meteors = [];
// ── SKY ZONE STATE ──
let _skyZone=false, _skyZoneTimer=0, _skyZoneReturnX=0, _skyZoneReturnY=0, _skyZoneNear=false;
let _skyZoneElevator={y:0,vy:-4,active:false}; // elevator that flies player up/down
// ── RANDOM SURPRISE EVENTS ──────────────────────────────────────────
// ~35% of levels get ONE unannounced twist partway through (never more
// than one, never in the same spot twice) — an ambient meteor shower, a
// platform that suddenly starts moving, or a bonus elite enemy — so a
// level you've played before doesn't play out exactly the same way again.
function triggerSurpriseEvent(type){
  if(type==='meteor'){
    spawnTfx(W/2-70,H*.3,'☄️ ¡LLUVIA DE METEORITOS!','#FF8800','clamp(11px,2.2vw,17px)');
    screenShake(3,300);
    for(let i=0;i<10;i++){
      setTimeout(()=>{
        _meteors.push({x:camX+rnd(30,W-30), y:-30, vy:7+Math.random()*5, vx:(Math.random()-0.5)*3,
          r:10+Math.random()*14, trail:[], done:false, t:0});
      }, i*160);
    }
  } else if(type==='platform'){
    const candidates = platforms.filter(p=>p.type!=='ground' && !p.mvType && p.x>camX+80 && p.x<camX+W+700);
    if(candidates.length){
      const pl = candidates[Math.floor(Math.random()*candidates.length)];
      pl.mvType='horizontal'; pl.speed=1.3; pl.dir=Math.random()<0.5?1:-1;
      pl.minX=pl.x-55; pl.maxX=pl.x+55;
      movingPlatforms.push(pl);
      spawnTfx(pl.x-camX+pl.w/2, pl.y-20, '⚠️ ¡SE MUEVE!', '#FFCC00', 'clamp(10px,2vw,15px)');
      spawnPfx(pl.x-camX+pl.w/2, pl.y, '#FFCC00', 10);
      SFX.combo();
    }
  } else if(type==='elite'){
    GS._eliteSpawned=false; // let the normal elite-spawn logic fire a second one
  }
}
function spawnMeteorStorm(){
  // Kill all visible enemies first, then rain meteors visually
  const visEnemies = enemies.filter(e=>e.alive&&!e.beingQ); // never kill the enemy behind an open question
  visEnemies.forEach(e=>{
    if(e.alive){
      const esx=e.x-camX+e.w/2;
      spawnPfx(esx,e.y,'#FF4400',10);
      spawnPfx(esx,e.y,'#FF8800',7);
      GS.correct++;GS.qIdx++;GS.score+=80;GS.totalScore+=80;
      e.alive=false;
    }
  });
  updHUD();checkWin();
  // Rain meteor particles
  for(let i=0;i<18;i++){
    setTimeout(()=>{
      _meteors.push({
        x: camX + rnd(30, W-30),
        y: -30,
        vy: 8+Math.random()*6,
        vx: (Math.random()-0.5)*3,
        r: 12+Math.random()*18,
        trail: [],
        done: false,
        t: 0
      });
    }, i*120);
  }
}
function updateMeteors(dt){
  const GY = groundY();
  for(let i=_meteors.length-1;i>=0;i--){
    const m=_meteors[i];
    if(m.done){_meteors.splice(i,1);continue;}
    m.trail.push({x:m.x-camX,y:m.y,r:m.r*.7});
    if(m.trail.length>8)m.trail.shift();
    m.x+=m.vx*dt; m.y+=m.vy*dt;
    m.t++;
    if(m.y>GY){
      // Impact
      spawnPfx(m.x-camX,GY,'#FF6600',8);
      spawnPfx(m.x-camX,GY,'#FF2200',5);
      tone(120,'sawtooth',.12,.15,0);
      // Kill nearby enemies
      enemies.forEach(e=>{
        if(!e.alive)return;
        if(Math.abs(e.x-m.x)<60&&e.y>GY-80){
          e.alive=false;
          GS.correct++;GS.qIdx++;GS.score+=80;GS.totalScore+=80;
          updHUD();checkWin();
        }
      });
      m.done=true;
    }
  }
}
function drawMeteors(){
  _meteors.forEach(m=>{
    if(m.done)return;
    if(m._v===undefined) m._v=(Math.random()*_METEOR_SPR.length)|0;
    const im=SPR[_METEOR_SPR[m._v]];
    if(!im||!im.complete||!im.naturalWidth)return;
    const sx=m.x-camX, d=m.r*6;
    const ang=Math.atan2(m.vy||8,m.vx||0)-2.356;   // la cabeza del cometa apunta abajo-izquierda
    CX.save();
    CX.translate(sx,m.y);CX.rotate(ang);
    CX.drawImage(im,-d*.25,-d*.75,d,d);
    CX.restore();
  });
}

// ── SKY ZONE SYSTEM ──
function _enterSkyZone(portalWorldX){
  if(_skyZone)return;
  _skyZone=true;
  _skyZoneTimer=900;
  _skyZoneReturnX=P.x; // remember where player was
  SFX.life();
  spawnPfx(P.x-camX+P.w/2,P.y+P.h/2,'#FFD700',22);
  spawnPfx(P.x-camX+P.w/2,P.y+P.h/2,'#FFFFFF',12);
  spawnTfx(P.x-camX,P.y-50,'✨ ¡ZONA CIELO! Recoge monedas','#FFD700','clamp(12px,2.2vw,18px)');
  tone(523,'triangle',.15,.2,0);tone(784,'triangle',.12,.2,.1);tone(1047,'triangle',.1,.2,.2);
  // Land player on first low sky platform
  const skyMid = Math.floor(H * 0.60);
  P.x = 2520;
  P.y = skyMid - P.h - 2;
  P.vy = 0; P.vx = 0; P.onGround = true;
  camX = Math.max(0, P.x - W * 0.25);
  setTimeout(()=>{
    if(_skyZone) spawnTfx(P.x-camX+P.w/2, P.y-55,'↓ = bajar | ¡Salta a las nubes de arriba!','#FFE080','clamp(9px,1.8vw,13px)');
  }, 1000);
}
function _exitSkyZone(){
  if(!_skyZone)return;
  _skyZone=false;
  SFX.coin();
  // Drop player to ground at CURRENT horizontal position — no backward jump
  const landX = Math.max(100, Math.min(P.x, WORLD_W - 200));
  P.x = landX;
  P.y = groundY() - P.h - 2;
  P.vy = 0; P.vx = 0; P.onGround = true;
  camX = Math.max(0, Math.min(P.x - W * 0.3, WORLD_W - W));
  spawnTfx(P.x - camX + P.w/2, P.y - 55, '⬇️ ¡DE VUELTA!', '#00FFFF', 'clamp(12px,2.2vw,18px)');
  spawnPfx(P.x - camX + P.w/2, P.y, '#00FFFF', 18);
  tone(784,'triangle',.1,.2,0); tone(523,'triangle',.1,.2,.12);
}
function drawCollectibleSkyStars(){
  if(!_skyZone||!window._skyStars)return;
  const t2=Date.now()*.001, im=SPR.fx_star;
  if(!im||!im.complete||!im.naturalWidth)return;
  window._skyStars.forEach(s=>{
    if(s.taken)return;
    const sw=28,sh=28;
    const sx=s.wx-camX, sy=s.wy+Math.sin(s.t)*5;
    if(sx<-40||sx>W+40)return;
    const pulse=0.5+Math.sin(t2*3+s.t)*0.5;
    const d=(s.isHigh?sw*1.35:sw*1.05)+pulse*3;
    const cx=sx+sw/2, cy=sy+sh/2;
    CX.drawImage(im,cx-d/2,cy-d/2,d,d);
    CX.fillStyle=s.isHigh?'#FFD700':'#FFFFFF';
    CX.font="10px NJ Display,system-ui,sans-serif";
    CX.textAlign='center';
    CX.fillText('+'+s.pts,cx,sy+sh+14);
  });
}

function drawSkyZonePortal(){
  platforms.forEach(pl=>{
    if(!pl.isSkyPortal||!pl.portalActive)return;  // ← only the ONE portal platform
    const px=pl.x-camX, py=pl.y;
    if(px>W+100||px<-100)return;
    const t2=Date.now()*.001;
    const pulse2=0.5+Math.sin(t2*3)*.5;
    CX.save();
    // Portal de nube (PNG)
    { const _im=PORTAL_IMGS['portal_11_cielo'];
      if(_im&&_im.complete&&_im.naturalWidth){ const _d=130; CX.drawImage(_im,px+pl.w/2-_d/2,py+4-_d,_d,_d); } }
    // Label
    CX.globalAlpha=0.85+pulse2*.15;
    const fsSky=Math.floor(W*.008);
    oTxt('☁️ ZONA CIELO',px+pl.w/2,py-128,'#FFD700',fsSky,'center',3,'rgba(0,0,0,.9)');
    CX.restore();
  });
  // Show "press UP" prompt when player is nearby
  if(_skyZoneNear && !_skyZone){
    const t3=Date.now()*.001;
    const blink=Math.sin(t3*5)>.2;
    if(blink){
      const ppx=P.x-camX+P.w/2;
      const ppy=P.y-28;
      // Bubble background
      CX.save();
      CX.fillStyle='rgba(0,0,0,.75)';
      CX.beginPath();if(CX.roundRect)CX.roundRect(ppx-72,ppy-20,144,26,8);else CX.rect(ppx-72,ppy-20,144,26);
      CX.fill();
      CX.strokeStyle='#FFD700';CX.lineWidth=2;CX.stroke();
      oTxt('↑ ENTRAR A ZONA CIELO',ppx,ppy,'#FFD700',Math.floor(W*.0075),'center',2,'rgba(0,0,0,.9)');
      CX.restore();
    }
  }
  // Sky zone overlay when inside
  if(_skyZone){
    const t2=Date.now()*.001;
    // Dreamy gradient overlay to signal different area
    const skyOvG=CX.createLinearGradient(0,0,0,H*.5);
    skyOvG.addColorStop(0,'rgba(180,220,255,.18)');
    skyOvG.addColorStop(1,'rgba(255,255,255,0)');
    CX.fillStyle=skyOvG;CX.fillRect(0,0,W,H*.5);
    // Floating decorative clouds
    for(let ci=0;ci<4;ci++){
      const cx2=((ci*380+t2*25)%( W+200))-100;
      CX.save();CX.globalAlpha=0.22+Math.sin(t2*0.7+ci)*.08;
      drawCloud(cx2, H*.12+ci*H*.06, 140+ci*25, 40,'rgba(255,255,255,.9)');
      CX.restore();
    }
    // Timer bar at top
    const pct2=Math.max(0,_skyZoneTimer/900); // 900 = max timer
    CX.save();
    CX.globalAlpha=0.92;
    // Bar bg
    CX.fillStyle='rgba(0,0,0,.45)';
    if(CX.roundRect)CX.roundRect(W*.15,8,W*.7,12,6); else CX.rect(W*.15,8,W*.7,12);
    CX.fill();
    // Bar fill - changes color when low
    const tbg=CX.createLinearGradient(W*.15,0,W*.85,0);
    if(pct2>0.4){ tbg.addColorStop(0,'#00DDFF'); tbg.addColorStop(1,'#FFD700'); }
    else { tbg.addColorStop(0,'#FF4400'); tbg.addColorStop(1,'#FF8800'); }
    CX.fillStyle=tbg;
    if(CX.roundRect)CX.roundRect(W*.15,8,W*.7*pct2,12,6); else CX.rect(W*.15,8,W*.7*pct2,12);
    CX.fill();
    CX.globalAlpha=1;
    oTxt('☁️ ZONA CIELO — ¡RECOGE LAS MONEDAS!',W/2,32,'#FFD700',Math.floor(W*.009),'center',3,'rgba(0,0,0,.85)');
    oTxt('↓ para bajar ya',W/2,50,'rgba(255,255,180,.85)',Math.floor(W*.007),'center',2,'rgba(0,0,0,.7)');
    CX.restore();
  }
}

// ── MOVING PLATFORMS & LADDER ──
let movingPlatforms=[]; // {x,y,w,h,type:'elevator'|'horizontal', minV,maxV,speed,dir}
let ladders=[]; // {x,y,w,h,worldX,worldY}

function layoutLevel(){
  const GY=groundY();
  const lv=curLV();
  const bg=lv.bg;
  areaSpikes=[]; // reset — repopulated below for whichever area uses real spike sprites
  if(bg==='prairie'){
    // Area 1 — the ground itself now rises and falls (mesas), not just a
    // single flat line with platforms floating above it. Mesa zones are kept
    // clear of the moving-platform anchors and the sky portal (x=2880) below.
    const MESA_A=60, MESA_B=95, MESA_C=55; // step-up height in px (jump-friendly)
    platforms=[
      {x:-300, y:GY,          w:450,  h:H-GY+100,          type:'ground'},
      {x:150,  y:GY-MESA_A,   w:450,  h:H-(GY-MESA_A)+100, type:'ground'},
      {x:600,  y:GY,          w:1180, h:H-GY+100,          type:'ground'},
      {x:1780, y:GY-MESA_B,   w:440,  h:H-(GY-MESA_B)+100, type:'ground'},
      {x:2220, y:GY,          w:1180, h:H-GY+100,          type:'ground'},
      {x:3400, y:GY-MESA_C,   w:320,  h:H-(GY-MESA_C)+100, type:'ground'},
      {x:3720, y:GY,          w:(WORLD_W+300)-3720, h:H-GY+100, type:'ground'},
    ];
    // Spike traps ("trampas") — small fixed-width strips laid right on the
    // ground/mesa surface, placed in gaps clear of pipes, decor, elevators
    // and the sky portal so nothing overlaps.
    areaSpikes=[
      {x:1420,w:70},{x:2060,w:70},{x:2690,w:80},{x:3060,w:70},
      {x:3765,w:45},{x:4210,w:70},{x:4910,w:70},
    ];
  } else if(bg==='night'){
    // Area 2 — same proven mesa/spike layout shape as Area 1 (already tuned
    // to stay clear of the elevators/slider/portal), reskinned lava-red.
    const MESA_A=60, MESA_B=95, MESA_C=55;
    platforms=[
      {x:-300, y:GY,          w:450,  h:H-GY+100,          type:'ground'},
      {x:150,  y:GY-MESA_A,   w:450,  h:H-(GY-MESA_A)+100, type:'ground'},
      {x:600,  y:GY,          w:1180, h:H-GY+100,          type:'ground'},
      {x:1780, y:GY-MESA_B,   w:440,  h:H-(GY-MESA_B)+100, type:'ground'},
      {x:2220, y:GY,          w:1180, h:H-GY+100,          type:'ground'},
      {x:3400, y:GY-MESA_C,   w:320,  h:H-(GY-MESA_C)+100, type:'ground'},
      {x:3720, y:GY,          w:(WORLD_W+300)-3720, h:H-GY+100, type:'ground'},
    ];
    areaSpikes=[
      {x:1420,w:70},{x:2060,w:70},{x:2690,w:80},{x:3060,w:70},
      {x:3765,w:45},{x:4210,w:70},{x:4910,w:70},
    ];
  } else {
    platforms=[{x:-300,y:GY,w:WORLD_W+600,h:H-GY+100,type:'ground'}];
  }

  // Generate platform layout based on level theme
  // Each bg gets a unique structural pattern
  let rawPL=[];
  const A=-85, B=-115, C=-138, D=-85;  // all heights reachable with jump; D=A so no low blockers

  if(bg==='prairie'){
    // Area 1 — far fewer floating platforms than before, each placed for a
    // specific reason (never just scattered filler): a coin-reward hop right
    // after Mesa A, a two-step rise toward the elevator at x=1600, a "sky
    // bridge" that visually leads INTO the cloud portal at x=2880, a small
    // rise after Mesa C, and one finishing hop near the end. Every mesa is
    // already crossable by a normal jump on its own, so platforms are never
    // needed just to get past the raised ground — only as bonus coin routes.
    const E=-190, D=-155, C=-138, B=-115, A=-85, F=-60;
    rawPL=[
      // Post-Mesa-A coin hop (teaches the jump, rewards a coin)
      {x:720,dy:A,w:110},
      // Rising two-step toward the x=1600 elevator
      {x:1180,dy:B,w:130},
      // "Sky bridge" leading straight into the cloud portal at x=2880
      {x:2640,dy:B,w:190},
      // Small rise after Mesa C, placed clear of the x=3820-4080 slider
      {x:4150,dy:C,w:120},
      // Finishing coin hop near the end of the level
      {x:4820,dy:B,w:140},
    ];
  } else if(bg==='night'){
    // Area 2 — reuse the exact same proven floating-platform placements as
    // Area 1 (already tuned to avoid every elevator/slider/portal anchor).
    const E2=-190, D2=-155, C2=-138, B2=-115, A2=-85, F2=-60;
    rawPL=[
      {x:720,dy:A2,w:110},
      {x:1180,dy:B2,w:130},
      {x:2640,dy:B2,w:190},
      {x:4150,dy:C2,w:120},
      {x:4820,dy:B2,w:140},
    ];
  } else if(bg==='ice'){
    // Long flat ice shelves with big gaps
    rawPL=[{x:200,dy:A,w:220},{x:620,dy:A,w:180},{x:980,dy:B,w:200},
      {x:1350,dy:A,w:220},{x:1750,dy:C,w:160},{x:2100,dy:A,w:240},
      {x:2520,dy:B,w:190},{x:2890,dy:A,w:210},{x:3290,dy:C,w:170},
      {x:3680,dy:A,w:220},{x:4080,dy:B,w:185},{x:4460,dy:A,w:200},
      {x:4840,dy:C,w:160},{x:5200,dy:A,w:180}];
  } else if(bg==='desert'){
    // Low dune-style, mostly near ground level
    rawPL=[{x:300,dy:D,w:200},{x:650,dy:D,w:180},{x:980,dy:A,w:150},
      {x:1280,dy:D,w:200},{x:1600,dy:A,w:160},{x:1900,dy:D,w:190},
      {x:2230,dy:B,w:130},{x:2540,dy:D,w:210},{x:2860,dy:A,w:170},
      {x:3180,dy:D,w:190},{x:3500,dy:A,w:160},{x:3820,dy:D,w:200},
      {x:4150,dy:B,w:140},{x:4460,dy:D,w:180},{x:4790,dy:A,w:160}];
  } else if(bg==='jungle'){
    rawPL=[{x:220,dy:A,w:120},{x:440,dy:B,w:100},{x:650,dy:C,w:90},
      {x:840,dy:A,w:110},{x:1060,dy:C,w:95},{x:1270,dy:B,w:105},
      {x:1490,dy:A,w:120},{x:1700,dy:C,w:90},{x:1920,dy:B,w:110},
      {x:2150,dy:A,w:100},{x:2360,dy:C,w:95},{x:2580,dy:B,w:115},
      {x:2800,dy:A,w:120},{x:3010,dy:C,w:90},{x:3230,dy:B,w:100},
      {x:3450,dy:A,w:110},{x:3670,dy:C,w:95},{x:3890,dy:B,w:120},
      {x:4110,dy:A,w:105},{x:4340,dy:C,w:90},{x:4560,dy:B,w:115}];
  } else if(bg==='water'){
    // Wave-like pattern alternating high/low
    rawPL=[{x:280,dy:D,w:160},{x:560,dy:B,w:130},{x:820,dy:D,w:150},
      {x:1080,dy:C,w:120},{x:1340,dy:D,w:170},{x:1600,dy:B,w:140},
      {x:1870,dy:D,w:160},{x:2130,dy:C,w:125},{x:2390,dy:D,w:150},
      {x:2660,dy:B,w:135},{x:2920,dy:D,w:165},{x:3180,dy:C,w:120},
      {x:3450,dy:D,w:155},{x:3720,dy:B,w:140},{x:3980,dy:D,w:160},
      {x:4240,dy:C,w:125},{x:4510,dy:D,w:150},{x:4780,dy:B,w:135}];
  } else if(bg==='clouds'){
    // Fluffy clouds as platforms, very vertical, high in the air
    rawPL=[{x:200,dy:C,w:180},{x:470,dy:B,w:160},{x:720,dy:C,w:190},
      {x:990,dy:A,w:140},{x:1240,dy:C,w:175},{x:1500,dy:B,w:155},
      {x:1760,dy:C,w:185},{x:2020,dy:A,w:150},{x:2280,dy:C,w:170},
      {x:2550,dy:B,w:160},{x:2810,dy:C,w:180},{x:3070,dy:A,w:145},
      {x:3330,dy:C,w:175},{x:3600,dy:B,w:155},{x:3860,dy:C,w:185},
      {x:4130,dy:A,w:150},{x:4400,dy:C,w:170},{x:4670,dy:B,w:160}];
  } else if(bg==='space'){
    // Floating metal panels, irregular spacing
    rawPL=[{x:250,dy:B,w:90},{x:500,dy:A,w:80},{x:740,dy:C,w:85},
      {x:1000,dy:B,w:95},{x:1260,dy:A,w:80},{x:1530,dy:C,w:90},
      {x:1800,dy:B,w:85},{x:2060,dy:A,w:90},{x:2340,dy:C,w:80},
      {x:2600,dy:B,w:95},{x:2870,dy:A,w:85},{x:3140,dy:C,w:90},
      {x:3410,dy:B,w:80},{x:3680,dy:A,w:90},{x:3950,dy:C,w:85},
      {x:4230,dy:B,w:95},{x:4510,dy:A,w:80},{x:4790,dy:C,w:90}];
  } else if(bg==='lava'||bg==='hell'){
    // Very small lava platforms with wide gaps - hard
    rawPL=[{x:300,dy:D,w:100},{x:580,dy:A,w:85},{x:840,dy:B,w:90},
      {x:1110,dy:D,w:95},{x:1390,dy:C,w:80},{x:1660,dy:A,w:90},
      {x:1930,dy:D,w:100},{x:2210,dy:B,w:85},{x:2490,dy:A,w:90},
      {x:2770,dy:D,w:95},{x:3040,dy:C,w:80},{x:3320,dy:A,w:90},
      {x:3590,dy:D,w:100},{x:3870,dy:B,w:85},{x:4140,dy:A,w:90},
      {x:4420,dy:D,w:95},{x:4700,dy:C,w:80}];
  } else if(bg==='castle'||bg==='boss'){
    // Symmetrical castle battlements pattern
    rawPL=[{x:280,dy:A,w:150},{x:560,dy:C,w:120},{x:840,dy:A,w:150},
      {x:1120,dy:C,w:120},{x:1400,dy:B,w:140},{x:1680,dy:A,w:150},
      {x:1960,dy:C,w:120},{x:2240,dy:A,w:150},{x:2520,dy:B,w:140},
      {x:2800,dy:C,w:120},{x:3080,dy:A,w:150},{x:3360,dy:C,w:120},
      {x:3640,dy:B,w:140},{x:3920,dy:A,w:150},{x:4200,dy:C,w:120},
      {x:4480,dy:A,w:150},{x:4760,dy:B,w:140}];
  } else if(bg==='crypt'){
    rawPL=[{x:300,dy:B,w:110},{x:560,dy:D,w:130},{x:810,dy:A,w:100},
      {x:1060,dy:C,w:90},{x:1320,dy:B,w:110},{x:1580,dy:D,w:130},
      {x:1840,dy:A,w:100},{x:2100,dy:C,w:90},{x:2360,dy:B,w:110},
      {x:2620,dy:D,w:130},{x:2880,dy:A,w:100},{x:3140,dy:C,w:90},
      {x:3400,dy:B,w:110},{x:3660,dy:D,w:130},{x:3920,dy:A,w:100},
      {x:4180,dy:C,w:90},{x:4440,dy:B,w:110},{x:4700,dy:D,w:130}];
  } else if(bg==='storm'){
    rawPL=[{x:240,dy:A,w:100},{x:480,dy:C,w:85},{x:720,dy:B,w:95},
      {x:980,dy:A,w:105},{x:1230,dy:C,w:85},{x:1490,dy:B,w:100},
      {x:1750,dy:A,w:95},{x:2010,dy:C,w:90},{x:2280,dy:B,w:100},
      {x:2550,dy:A,w:95},{x:2810,dy:C,w:85},{x:3080,dy:B,w:100},
      {x:3350,dy:A,w:95},{x:3610,dy:C,w:90},{x:3880,dy:B,w:100},
      {x:4150,dy:A,w:95},{x:4410,dy:C,w:85},{x:4680,dy:B,w:100}];
  } else if(bg==='galaxy'){
    rawPL=[{x:220,dy:C,w:95},{x:460,dy:A,w:85},{x:700,dy:B,w:100},
      {x:960,dy:C,w:90},{x:1210,dy:A,w:85},{x:1470,dy:B,w:95},
      {x:1730,dy:C,w:90},{x:1990,dy:A,w:85},{x:2260,dy:B,w:100},
      {x:2530,dy:C,w:90},{x:2790,dy:A,w:85},{x:3060,dy:B,w:95},
      {x:3330,dy:C,w:90},{x:3590,dy:A,w:85},{x:3860,dy:B,w:100},
      {x:4130,dy:C,w:90},{x:4400,dy:A,w:85},{x:4670,dy:B,w:95}];
  } else {
    // fallback generic
    rawPL=[{x:260,dy:A,w:170},{x:520,dy:B,w:140},{x:760,dy:A,w:160},
      {x:990,dy:C,w:130},{x:1220,dy:B,w:175},{x:1460,dy:A,w:150},
      {x:1690,dy:C,w:130},{x:1880,dy:B,w:160},{x:2110,dy:A,w:185},
      {x:2350,dy:B,w:140},{x:2590,dy:C,w:130},{x:2810,dy:A,w:190},
      {x:3070,dy:B,w:155},{x:3290,dy:A,w:160},{x:3530,dy:C,w:130},
      {x:3770,dy:B,w:175},{x:4020,dy:A,w:165},{x:4270,dy:C,w:130}];
  }
  rawPL.forEach(p=>platforms.push({x:p.x,y:GY+p.dy,w:p.w,h:22,type:'plat'}));

  // ── MOVING PLATFORMS (elevators up/down, sliders left/right) ──
  movingPlatforms=[];
  const mvDefs=[
    {x:780,  minY:GY-160, maxY:GY-60,  speed:0.6, dir:1, w:110, type:'elevator'},
    {x:1600, minY:GY-140, maxY:GY-55,  speed:0.5, dir:-1,w:100, type:'elevator'},
    {x:2400, minX:2350,   maxX:2600,   speed:0.7, dir:1, w:90,  type:'horizontal', y:GY-100},
    {x:3200, minY:GY-150, maxY:GY-50,  speed:0.55,dir:1, w:120, type:'elevator'},
    {x:3900, minX:3820,   maxX:4080,   speed:0.8, dir:-1,w:95,  type:'horizontal', y:GY-90},
    {x:4600, minY:GY-130, maxY:GY-60,  speed:0.6, dir:1, w:105, type:'elevator'},
  ];
  mvDefs.forEach(d=>{
    const pl={x:d.x, y:d.y||d.minY||GY-100, w:d.w, h:22, type:'plat',
              moving:true, mvType:d.type,
              minY:d.minY, maxY:d.maxY,
              minX:d.minX, maxX:d.maxX,
              speed:d.speed, dir:d.dir};
    movingPlatforms.push(pl);
    platforms.push(pl);
  });

  // ── SKY ZONE PORTAL — cloud portal around x=2880 ──
  ladders=[];
  const portalX = 2880;
  const GYp = GY;
  platforms.push({x:portalX-40,y:GYp-18,w:80,h:18,type:'plat',isSkyPortal:true,portalActive:true});

  // Sky zone: low platforms at 60% height, high platforms 100px above (reachable with normal jump)
  const skyMid  = Math.floor(H * 0.60); // low row — comfortably in mid-screen
  const skyHigh = skyMid - 105;          // high row — exactly 105px above, reachable with JUMP=-11.5
  const skyZonePlatforms=[
    // Low row (player lands here first, wide and easy)
    {x:2500, y:skyMid,     w:280, h:24, type:'plat', isSkyZone:true, skyRow:'low'},
    {x:2840, y:skyMid+5,   w:260, h:24, type:'plat', isSkyZone:true, skyRow:'low'},
    {x:3160, y:skyMid,     w:260, h:24, type:'plat', isSkyZone:true, skyRow:'low'},
    {x:3480, y:skyMid+5,   w:240, h:24, type:'plat', isSkyZone:true, skyRow:'low'},
    {x:3780, y:skyMid,     w:220, h:24, type:'plat', isSkyZone:true, skyRow:'low'},
    // High row — 105px above low row, jump from low to reach
    {x:2620, y:skyHigh,    w:220, h:24, type:'plat', isSkyZone:true, skyRow:'high'},
    {x:2920, y:skyHigh-8,  w:200, h:24, type:'plat', isSkyZone:true, skyRow:'high'},
    {x:3240, y:skyHigh,    w:200, h:24, type:'plat', isSkyZone:true, skyRow:'high'},
    {x:3540, y:skyHigh-8,  w:180, h:24, type:'plat', isSkyZone:true, skyRow:'high'},
  ];
  skyZonePlatforms.forEach(p=>platforms.push(p));

  // Collectible STARS on sky platforms — these ARE the stars visible on the clouds
  // Each platform gets 1-2 floating stars that give XP when touched
  window._skyStars = [];
  skyZonePlatforms.forEach((sp)=>{
    const isHigh = sp.skyRow==='high';
    const count = isHigh ? 2 : 1;
    for(let si=0;si<count;si++){
      const offX = sp.w * (si+1)/(count+1);
      window._skyStars.push({
        wx: sp.x + offX,        // world X
        wy: sp.y - 38,          // float above platform surface
        taken: false,
        t: Math.random()*Math.PI*2,
        isHigh,
        pts: isHigh ? 200 : 100,
        xpVal: isHigh ? 120 : 60,
      });
    }
  });

  // Coins — floating gold coins above each platform (smaller bonus)
  skyZonePlatforms.forEach((sp)=>{
    const isHigh = sp.skyRow==='high';
    const spacing = isHigh ? 38 : 42;
    const numCoins = Math.max(1, Math.floor((sp.w - 40) / spacing));
    for(let ci=0; ci<numCoins; ci++){
      coins.push({
        x: sp.x + 20 + ci*spacing,
        y: sp.y - 28,
        w:18, h:18,
        taken:false, t:Math.random()*Math.PI*2,
        isSkyZone:true,
        isHighCoin: isHigh
      });
    }
  });

  // Pipes — only for surface levels, themed for others
  const hasPipes=['prairie','jungle','desert','night'].includes(bg);
  const pipeXs=hasPipes?[420,900,1560,2250,2960,3640,4350,5050]:[];
  pipes=pipeXs.map((px,i)=>({
    x:px, y:groundYAt(px)-70, w:50, h:70,
    spawnTimer:rnd(600,1000)+i*200,   // heavily staggered initial delays
    spawnCooldown:rnd(800,1100),        // slow re-spawn — only when screen clears
    spawned:false,
  }));

  // NO initial enemies — they spawn progressively via the spawn system
  // This prevents the screen from being flooded at start
  enemies=[];
  coins=[];
  bullets=[];
  _meteors=[];
  _skyZone=false; _skyZoneTimer=0; _skyZoneNear=false;
  window._skyStars=[];
  window._portalParticles=null; // reset portal particles each level
  rawPL.forEach(p=>{
    coins.push({x:p.x+p.w/2-9+rnd(-15,15),y:GY+p.dy-34,w:18,h:18,taken:false,t:Math.random()*Math.PI*2});
  });
  for(let i=0;i<12;i++){
    coins.push({x:280+i*450+rnd(0,80),y:GY-66-(i%3)*48,w:18,h:18,taken:false,t:Math.random()*Math.PI*2});
  }

  // ── HIDDEN SHORTCUT ── an optional elevated platform chain that skips a
  // stretch of the level. It always starts on top of a REAL existing
  // platform (never floating from nothing) so the first step is always
  // reachable, climbs gently (small height steps, always within normal
  // jump range) then comes back down to rejoin the main path — reachable
  // by anyone willing to explore, invisible to anyone who just runs
  // straight through. Skipped on very short levels and the tripled final
  // boss level, where the extra complexity isn't worth the risk.
  if((lv.qs||0)>=8 && lv.n!=='S2-5'){
    const x0 = WORLD_W*(0.2+Math.random()*0.25);
    const anchor = platforms.filter(p=>p.type!=='ground' && Math.abs(p.x-x0)<220)
      .sort((a,b)=>Math.abs(a.x-x0)-Math.abs(b.x-x0))[0];
    if(anchor){
      const chain=[];
      let cx=anchor.x+anchor.w*0.3, cy=anchor.y-30;
      const steps=6, peak=Math.floor(steps/2);
      for(let i=0;i<steps;i++){
        cx += 115+rnd(0,25);
        cy += (i<peak ? -(22+rnd(0,10)) : (22+rnd(0,10)));
        const w=60+rnd(0,20);
        const p={x:cx,y:cy,w,h:22,type:'plat'};
        chain.push(p); platforms.push(p);
      }
      // A little coin trail marks the way for anyone who looks up
      chain.forEach((p,i)=>{
        if(i%2===0) coins.push({x:p.x+p.w/2-9,y:p.y-26,w:18,h:18,taken:false,t:Math.random()*Math.PI*2});
      });
    }
  }

  // ── HIDDEN GOLDEN COIN ── one special bonus coin per level, always placed
  // on top of a REAL platform (never floating in open air) so it's always
  // reachable, just off the obvious path — a small reason to explore
  // instead of running straight through every level the same way.
  {
    const solidPlats = platforms.filter(p=>p.type!=='ground' && p.x>260 && p.x<WORLD_W-380);
    if(solidPlats.length){
      const pick = solidPlats[Math.floor(Math.random()*solidPlats.length)];
      coins.push({x:pick.x+pick.w/2-9, y:pick.y-34, w:18,h:18, taken:false,t:0,
        isHighCoin:true, secret:true});
    }
  }

  // ── TRUE FINAL LEVEL (S2-5): the world is 3x wider than normal, so the
  // whole hand-tuned battlement/elevator layout built above gets repeated
  // twice more, shifted along the extra length. This reuses the exact same
  // proven platform shapes instead of hand-authoring new ones — the safest
  // way to keep a much longer level just as populated as the original.
  if(lv.n==='S2-5'){
    const baseSolid = platforms.filter(p=>p.type!=='ground');
    const baseCoins = coins.slice();
    [1,2].forEach(rep=>{
      const off = WORLD_W_BASE*rep;
      baseSolid.forEach(p=>{
        const np=Object.assign({},p,{x:p.x+off});
        platforms.push(np);
        if(p.moving) movingPlatforms.push(np);
      });
      baseCoins.forEach(c=>coins.push(Object.assign({},c,{x:c.x+off})));
    });
  }
}

function getEnemyTypes(bg){
  const map={
    prairie:['ninja','dog','rat','crow','spirit'],
    night:['oni','babosa','arquero','samurai','arana'],
    ice:['snowball','buzzy'],
    desert:['escorpion','serpiente'],
    jungle:['rana','tubeGoomba'],
    water:['fish','jellyfish'],
    clouds:['cloud_enemy','tengu'],
    space:['robot','ufo'],
    lava:['fireling','zorro'],
    castle:['skeleton','guardia'],
    crypt:['ghost','skeleton'],
    storm:['thunder_enemy','tengu'],
    galaxy:['robot','ufo'],
    hell:['fireling','skeleton'],
    boss:['skeleton','fireling'],
  };
  return map[bg]||['tubeGoomba','koopa'];
}

// ── QUESTION ENGINE ──
let AQ=false, AQe=null, curQ=null, kbF=0, tiTick=null, tiLeft=0;
let AQbonus=false; // is this the bonus life question?

function rnd(a,b){return Math.floor(Math.random()*(b-a+1))+a;}

// ── SPACED-REPETITION TABLE TRACKING ────────────────────────────────
// Remembers, per multiplication table (2-12), how often the player gets it
// right vs wrong — across sessions, on this device — and skews which table
// gets asked next toward the weaker ones. Real review, not just variety.
const TABLE_STATS_KEY='ninja_mult_table_stats_v1';
function getTableStats(){ try{ return JSON.parse(localStorage.getItem(TABLE_STATS_KEY)||'{}'); }catch{ return {}; } }
function recordTableResult(table, correct){
  if(table==null) return;
  try{
    const s=getTableStats();
    const k=String(table);
    if(!s[k]) s[k]={c:0,w:0};
    if(correct) s[k].c++; else s[k].w++;
    localStorage.setItem(TABLE_STATS_KEY, JSON.stringify(s));
  }catch{}
}
function pickWeightedTable(tabs){
  const stats=getTableStats();
  const weights=tabs.map(t=>{
    const s=stats[String(t)];
    if(!s || (s.c+s.w)<3) return 1; // not enough data yet — neutral weight
    const wrongRate=s.w/(s.c+s.w);
    return 1 + wrongRate*3; // up to 4x more likely for a consistently-missed table
  });
  const total=weights.reduce((a,b)=>a+b,0);
  let r=Math.random()*total;
  for(let i=0;i<tabs.length;i++){ r-=weights[i]; if(r<=0) return tabs[i]; }
  return tabs[tabs.length-1];
}
// ── QUESTION VARIETY ──────────────────────────────────────────────
// Besides the classic "a × b = ?", three extra formats keep 10 levels of
// multiplication from feeling identical. Each returns the SAME shape the
// classic one does for the parts other code touches: `ans` is what a
// button's dataset.v must equal to be correct, `opts`/`optsMeta` are what
// fills the 4 buttons. For "false"/"greatest" the buttons show text labels
// and `ans` is the correct button's INDEX (0-3) rather than a value — every
// other place that reads curQ.ans (mirror power, wrong-answer reveal,
// onAns) already just compares dataset.v to curQ.ans, so this needs no
// changes anywhere else.
function _shuffle(arr){for(let i=arr.length-1;i>0;i--){const j=rnd(0,i);[arr[i],arr[j]]=[arr[j],arr[i]];}return arr;}
// Secuencia: "cuenta de N en N" con un número escondido. Las opciones falsas son errores típicos
// (casi el número correcto) y NUNCA coinciden con un número que ya se ve en la secuencia.
function genQSequence(tabs){
  const step=pickWeightedTable(tabs);
  const startMul=rnd(1,4);
  const seq=[0,1,2,3,4].map(i=>(startMul+i)*step);
  const askIdx=rnd(1,3);
  const ans=seq[askIdx];
  const bad=new Set(seq);
  let cands=[ans+1,ans-1,ans+2,ans-2,ans+3,ans-3,ans+10,ans-10,ans+step+1,ans-step-1].filter(v=>v>0&&!bad.has(v));
  cands=_shuffle([...new Set(cands)]);
  const near=cands.filter(v=>Math.abs(v-ans)<=3), far=cands.filter(v=>Math.abs(v-ans)>3);
  const opts=[ans];
  [...near,...far].forEach(v=>{ if(opts.length<4&&!opts.includes(v)) opts.push(v); });
  let k=1; while(opts.length<4){ const v=ans+k*step+k; if(!opts.includes(v)&&!bad.has(v))opts.push(v); k++; }
  _shuffle(opts);
  return{mode:'sequence',a:step,ans,opts,seq,askIdx,step,seqDisplay:seq.map((v,i)=>i===askIdx?'?':v).join(', ')};
}
// Cuatro cuentas DIFERENTES (ni la misma ni la misma al revés, ej. 3×4 y 4×3).
function _distinctProducts(tabs,n,minGap){
  for(let attempt=0;attempt<60;attempt++){
    const rows=[],usedKey=new Set(),usedVal=new Set();
    let guard=0;
    while(rows.length<n&&guard<300){
      guard++;
      const a=pickWeightedTable(tabs), b=rnd(2,9), val=a*b;
      const key=Math.min(a,b)+'x'+Math.max(a,b);
      if(usedKey.has(key)||usedVal.has(val))continue;
      usedKey.add(key);usedVal.add(val);rows.push({a,b,val});
    }
    if(rows.length<n)continue;
    const sorted=rows.map(r=>r.val).sort((x,y)=>y-x);
    if(minGap&&sorted[0]-sorted[1]<minGap)continue;     // el mayor debe distinguirse claramente
    return rows;
  }
  // respaldo: valores distintos sí o sí
  const rows=[],usedVal=new Set();
  for(let a=2;rows.length<n&&a<=9;a++){ const b=rnd(2,9),val=a*b; if(!usedVal.has(val)){usedVal.add(val);rows.push({a,b,val});} }
  return rows;
}
function genQFalse(tabs){
  const rows=_distinctProducts(tabs,4,0);
  const falseIdx=rnd(0,3);
  const r=rows[falseIdx], trueVal=r.val;
  // error típico: se pasa o se queda corto por 1, 2 o por una vez la tabla
  const options=_shuffle([1,-1,2,-2,r.a,-r.a].filter(d=>trueVal+d>0&&trueVal+d!==trueVal));
  const wrong=trueVal+(options[0]||1);
  const optsMeta=rows.map((x,i)=>({a:x.a,b:x.b,val:i===falseIdx?wrong:x.val,trueVal:x.val,
    label:`${x.a} × ${x.b} = ${i===falseIdx?wrong:x.val}`,full:`${x.a} × ${x.b} = ${x.val}`}));
  return{mode:'false',ans:falseIdx,optsMeta};
}
function genQGreatest(tabs){
  const rows=_distinctProducts(tabs,4,4);
  let best=0; for(let i=1;i<4;i++) if(rows[i].val>rows[best].val) best=i;
  const optsMeta=rows.map(x=>({a:x.a,b:x.b,val:x.val,label:`${x.a} × ${x.b}`,full:`${x.a} × ${x.b} = ${x.val}`}));
  return{mode:'greatest',ans:best,optsMeta};
}
function genQ(bonus=false, variety=true){
  const lv=curLV();
  const tabs=bonus?[2,3,4,5,6,7,8,9,10,11,12]:lv.tables;
  // Bonus-life and boss questions always stay classic (variety=false is
  // passed explicitly for those) so the highest-stakes moments stay
  // simple and reliable. Regular enemy questions mix in variety ~40%.
  if(!bonus && variety && Math.random()<0.4){
    const pick=Math.random();
    if(pick<0.34) return genQFalse(tabs);
    if(pick<0.67) return genQSequence(tabs);
    return genQGreatest(tabs);
  }
  const maxB=bonus?12:lv.maxB;
  const a=pickWeightedTable(tabs);
  const b=rnd(2,maxB);
  const ans=a*b;
  const opts=[ans]; let tries=0;
  while(opts.length<4&&tries<200){
    tries++;
    const r=Math.random(); let fk;
    if(r<.33)fk=ans+rnd(1,4)*(Math.random()<.5?1:-1);
    else if(r<.66)fk=a*(b+rnd(1,3)*(Math.random()<.5?1:-1));
    else fk=ans+rnd(2,9)*(Math.random()<.5?1:-1);
    fk=Math.max(2,fk); if(!opts.includes(fk))opts.push(fk);
  }
  while(opts.length<4)opts.push(ans+opts.length*9+7);
  for(let i=opts.length-1;i>0;i--){const j=rnd(0,i);[opts[i],opts[j]]=[opts[j],opts[i]];}
  return{mode:'classic',a,b,ans,opts};
}

function openQ(enemy){
  if(AQ)return;
  AQ=true; AQbonus=false; AQe=enemy;
  if(enemy){ enemy.beingQ=true; enemy.vx=0; enemy.hitFlash=22; }
  curQ=genQ();
  SFX.attack();
  buildQDom(false,'⚔️ ENEMIGO — ¡RESUELVE PARA ATACAR!');
  document.getElementById('qpanel').classList.remove('bonus');
  document.getElementById('qctx').classList.remove('bonus');
  document.getElementById('qpanel').classList.add('on');
  document.getElementById('tring').classList.add('on');
  startTimer();
}

function buildQDom(bonus,ctx){
  document.getElementById('qctx').textContent=ctx;
  const exprEl=document.getElementById('qexpr'), qp=document.getElementById('qpanel');
  qp.classList.toggle('qwide',curQ.mode!=='classic');
  qp.classList.toggle('qseq',curQ.mode==='sequence');
  if(curQ.mode==='sequence'){
    const boxes=curQ.seq.map((v,i)=>`<span class="seqbox${i===curQ.askIdx?' seqq':''}">${i===curQ.askIdx?'?':v}</span>`)
      .join(`<span class="seqarr">+${curQ.step}</span>`);
    exprEl.innerHTML=`<div class="qtitle">🔢 ¿Qué número falta?</div><div class="seqrow">${boxes}</div>`+
      `<div class="qhelp">Va de <b>${curQ.step} en ${curQ.step}</b> (+${curQ.step})</div>`;
  } else if(curQ.mode==='false'){
    exprEl.innerHTML=`<div class="qtitle">🔍 Encuentra el ERROR</div>`+
      `<div class="qhelp">Una cuenta está <b>mal</b>. Toca la equivocada.</div>`;
  } else if(curQ.mode==='greatest'){
    exprEl.innerHTML=`<div class="qtitle">🏆 ¿Cuál da el MAYOR resultado?</div>`+
      `<div class="qhelp">Calcula y toca el <b>mayor</b>.</div>`;
  } else {
    exprEl.innerHTML=
      `<span class="qnum">${curQ.a}</span><span class="qop"> × </span>`+
      `<span class="qnum">${curQ.b}</span><span class="qeq"> = </span><span class="qmark">?</span>`;
  }
  const grid=document.getElementById('agrid'); grid.innerHTML='';
  const usingMeta = curQ.mode==='false'||curQ.mode==='greatest';
  const items = usingMeta ? curQ.optsMeta.map((m,i)=>({v:i,label:m.label})) : curQ.opts.map(o=>({v:o,label:o}));
  items.forEach((it,i)=>{
    const btn=document.createElement('button');
    btn.className='ans'+(usingMeta?' ans-wide':''); btn.dataset.v=it.v;
    btn.innerHTML=`${it.label}<span class="kh">${i+1}</span>`;
    btn.addEventListener('click',()=>onAns(it.v,btn));
    grid.appendChild(btn);
  });
  kbF=0; updFocus();
}
// Al responder, muestra los resultados para que el niño aprenda (cuánto daba cada cuenta, cuál era el error).
function _revealQ(ok){
  if(!curQ)return;
  const btns=[...document.querySelectorAll('#agrid .ans')];
  if(curQ.mode==='greatest'){
    curQ.optsMeta.forEach((m,i)=>{ if(btns[i]) btns[i].innerHTML=`${m.a} × ${m.b} = <b>${m.val}</b>${i===curQ.ans?' 🏆':''}<span class="kh">${i+1}</span>`; });
  } else if(curQ.mode==='false'){
    curQ.optsMeta.forEach((m,i)=>{ if(btns[i]) btns[i].innerHTML = i===curQ.ans
      ? `${m.a} × ${m.b} = <s>${m.val}</s> <b>${m.trueVal}</b><span class="kh">${i+1}</span>`
      : `${m.a} × ${m.b} = ${m.val} ✓<span class="kh">${i+1}</span>`; });
  } else if(curQ.mode==='sequence'){
    const q=document.querySelector('#qexpr .seqq');
    if(q){ q.textContent=curQ.ans; q.style.animation='none'; q.style.background=ok?'#6dff9a':'#ff9a9a'; }
  }
}
let _answerLocked=false;
function onAns(val,btn){
  if(!AQ||!curQ||_answerLocked)return;
  _answerLocked=true; // lock immediately to prevent multi-click
  if(GS.doneFired){closeQ();_answerLocked=false;return;} // level already done, discard
  stopTimer(); uAC();
  const ok=+val===curQ.ans;
  if(curQ.a!=null) recordTableResult(curQ.a, ok); // spaced-repetition tracking
  btn.classList.add(ok?'ok':'bad');
  _revealQ(ok);
  const esx=AQe?AQe.x-camX+AQe.w/2:W/2;
  const esy=AQe?AQe.y:H*.4;

  if(AQbonus){
    // Bonus life question
    if(ok){
      GS.lives=Math.min(GS.lives+1,8);
      SFX.life(); flashGreen();
      spawnTfx(W/2-80,H*.35,'❤️ +1 VIDA','#FF6688','clamp(14px,3vw,22px)');
      updHUD();
    } else {
      SFX.wrong();
      spawnTfx(W/2-60,H*.35,`✗ Era ${curQ.ans}`,'#FF2244');
    }
    setTimeout(()=>closeQ(),ok?700:1200);
    return;
  }

  if(ok){
    GS.correct++; GS.streak++; if(GS.streak>GS.maxStreak)GS.maxStreak=GS.streak;
    if(window.NinjaAchievements)window.NinjaAchievements.record('correct',{streak:GS.streak});
    const lv=curLV();
    const mul=(P.starOn?2:1)*(P.crownOn?2:1)*(AQe&&AQe.elite?1.8:1);
    const comb=GS.streak>2?Math.floor(lv.pts*GS.streak*.3):0;
    const pts=Math.floor(lv.pts*mul)+comb;
    GS.score+=pts; GS.totalScore+=pts;
    awardXP(Math.floor(pts * 0.4) + 20); // XP = 40% of points + flat bonus
    SFX.correct(); flashGreen();
    // Handle boss fight
    if(GS._bossMode){
      bossFight.hp=Math.max(0,bossFight.hp-1);
      bossFight.active=false;bossFight.beingQ=false;GS._bossMode=false;
      screenShake(8,400);
      spawnPfx(W/2,H/2,'#FF4444',20);
      spawnPfx(W/2,H/2,'#FF8800',14);
      spawnTfx(W/2-80,H*.35,`💀 JEFE: ${bossFight.hp} VIDAS`,bossFight.hp>0?'#FF8800':'#00FF88','clamp(13px,2.5vw,19px)');
      const flashBoss=document.createElement('div');
      flashBoss.style.cssText='position:fixed;inset:0;background:rgba(255,50,0,.35);pointer-events:none;z-index:350;transition:opacity .2s;';
      document.body.appendChild(flashBoss);setTimeout(()=>{flashBoss.style.opacity='0';setTimeout(()=>flashBoss.remove(),250);},80);
      if(bossFight.hp<=0){
        SFX.win();confetti(60);
        spawnTfx(W/2-100,H*.28,'🏆 ¡JEFE DERROTADO!','#FFD700','clamp(15px,3vw,24px)');
        spawnPfx(W/2,H*.4,'#FFD700',30);spawnPfx(W/2,H*.4,'#FF4444',20);spawnPfx(W/2,H*.4,'#00FFCC',20);
        setTimeout(()=>levelDone(),1500);
      } else {
        setTimeout(()=>{
          spawnTfx(W/2-120,H*.42,'⚔️ ¡DISPARA O ACÉRCATE AL JEFE!','#FF8800','clamp(10px,2vw,14px)');
        },1200);
      }
      setTimeout(()=>closeQ(),800);return;
    }
    const wasElite = !!(AQe&&AQe.elite);
    if(AQe)killEnemy(AQe,esx,esy);
    if(wasElite){ spawnTfx(esx-30,esy-70,'👑 ¡ÉLITE DERROTADO!','#FFD700','clamp(12px,2.4vw,18px)'); spawnPfx(esx,esy,'#FFD700',16); confetti(18); }
    spawnTfx(esx-20,esy-50,`+${pts}${comb>0?' 🔥':''}`,P.starOn?'#FFD700':'#00FF88');
    if(GS.streak>=3){SFX.combo();showComboBanner(GS.streak);} screenShake(3,150);
    P.vy=-5;
    GS.qIdx++;
    updHUD(); checkWin();
  }else{
    GS.wrong++; GS.streak=0; GS.lives--;
    SFX.wrong(); flashRed();
    document.querySelectorAll('.ans').forEach(b=>{if(+b.dataset.v===curQ.ans)b.classList.add('ok');});
    const _ansLabel=(curQ.mode==='false'||curQ.mode==='greatest')?curQ.optsMeta[curQ.ans].full:curQ.ans;
    spawnTfx(esx-20,esy-50,`✗ ${_ansLabel}`,'#FF2244');
    // Reset boss state on wrong answer so it can be re-triggered
    if(GS._bossMode){
      bossFight.active=false;bossFight.beingQ=false;GS._bossMode=false;
      screenShake(5,250);
      spawnTfx(W/2-100,H*.42,'💀 ¡RESPUESTA INCORRECTA! Inténtalo de nuevo','#FF4466','clamp(9px,1.8vw,12px)');
      setTimeout(()=>closeQ(),1400);
      P.vx=-P.facing*5; P.vy=-4; P.iframes=90;
      updHUD();
      if(GS.lives<=0){setTimeout(()=>{closeQ();gameOver();},1400);}
      return;
    }
    P.vx=-P.facing*5; P.vy=-4; P.iframes=90;
    if(AQe){AQe.beingQ=false; AQe.vx=AQe.dir*.9;}
    updHUD();
    if(GS.lives<=0){setTimeout(()=>{closeQ();gameOver();},1300);return;}
  }
  setTimeout(()=>closeQ(),ok?600:1350);
}

function onTimeout(){
  if(!AQ)return;
  AQ=false;
  if(AQbonus){closeQ();return;} // timeout on bonus = just skip
  SFX.wrong(); flashRed();
  GS.lives--; GS.streak=0; GS.wrong++;
  document.querySelectorAll('.ans').forEach(b=>{if(+b.dataset.v===curQ?.ans)b.classList.add('ok');});
  spawnTfx(W/2-80,H*.35,'⏰ ¡TIEMPO!','#FF2244','clamp(13px,2.5vw,19px)');
  // Reset boss state on timeout
  if(GS._bossMode){
    bossFight.active=false;bossFight.beingQ=false;GS._bossMode=false;
    spawnTfx(W/2-100,H*.42,'💀 ¡Tiempo! Intenta de nuevo','#FF8800','clamp(9px,1.8vw,12px)');
    setTimeout(()=>closeQ(),1400);
    P.vx=-P.facing*5; P.vy=-4; P.iframes=90;
    updHUD();
    if(GS.lives<=0){setTimeout(()=>{closeQ();gameOver();},1400);}
    return;
  }
  P.vx=-P.facing*5; P.vy=-4; P.iframes=90;
  if(AQe){AQe.beingQ=false; AQe.vx=AQe.dir*.9;}
  GS.qIdx++;
  updHUD();
  if(GS.lives<=0){setTimeout(()=>{closeQ();gameOver();},1400);return;}
  setTimeout(()=>closeQ(),1400);
}

function closeQ(){
  document.getElementById('qpanel').classList.remove('on');
  document.getElementById('qpanel').classList.remove('bonus');
  document.getElementById('qctx').classList.remove('bonus');
  document.getElementById('tring').classList.remove('on');
  AQ=false; AQe=null; curQ=null; AQbonus=false;
  _answerLocked=false; // unlock for next question
}

let deathAnims=[];
function killEnemy(e,sx,sy){
  // If this enemy has real death-sprite frames, spawn a short-lived death
  // animation (falling → dust) at its last position before removing it —
  // otherwise it used to just vanish the instant the quiz was answered.
  if(EN1B[e.type] || EN2B[e.type]){
    deathAnims.push({type:e.type, x:e.x, y:e.y, w:e.w, h:e.h, dir:e.dir||-1, t:0});
  }
  e.alive=false; SFX.explode();
  // Explosión PNG dibujada en el canvas (antes: ~38 nodos DOM + emoji + flash a pantalla completa)
  spawnKillBurst(sx+camX,sy);
  spawnPfx(sx,sy,'#FFD700',5);
}

// ── TIMER ──
function startTimer(){
  const total=tiLeft=Math.round(curLV().timer*((curQ&&curQ.mode&&curQ.mode!=='classic')?1.5:1));
  const arc=document.getElementById('tarc'),num=document.getElementById('tnum');
  const qp=document.getElementById('qpanel');
  arc.style.strokeDashoffset='0'; arc.style.stroke='#00D4FF';
  num.style.color='#00D4FF'; clearInterval(tiTick);
  tiTick=setInterval(()=>{
    tiLeft-=100; const pct=tiLeft/total;
    arc.style.strokeDashoffset=String((1-pct)*113);
    num.textContent=String(Math.ceil(tiLeft/1000));
    if(pct<.25){
      arc.style.stroke='#FF2244';num.style.color='#FF2244';
      // Pulse qpanel border red when very low
      qp.style.borderColor='rgba(255,50,50,'+(0.6+Math.sin(Date.now()*.02)*.4)+')';
      qp.style.boxShadow='0 4px 30px rgba(255,30,30,.6),inset 0 1px 0 rgba(255,255,255,.1)';
      SFX.tick();
    } else if(pct<.5){
      arc.style.stroke='#FF8800';num.style.color='#FF8800';
      qp.style.borderColor='rgba(255,150,0,.7)';
      qp.style.boxShadow='0 4px 30px rgba(255,120,0,.4),inset 0 1px 0 rgba(255,255,255,.1)';
    } else {
      arc.style.stroke='#00D4FF';num.style.color='#00D4FF';
      qp.style.borderColor='rgba(0,180,255,.7)';
      qp.style.boxShadow='0 4px 30px rgba(0,150,255,.4),inset 0 1px 0 rgba(255,255,255,.1)';
    }
    if(tiLeft<=0){clearInterval(tiTick);onTimeout();}
  },100);
}
function stopTimer(){
  clearInterval(tiTick);
  document.getElementById('tnum').textContent='';
  // Reset qpanel to default style
  const qp=document.getElementById('qpanel');
  qp.style.borderColor=''; qp.style.boxShadow='';
}

// ── BONUS LIFE OFFER ──
let bonusShown=false, bonusQ=null;
function showBonusOffer(){
  if(bonusShown||AQ)return;
  bonusShown=true;
  bonusQ=genQ(true);
  document.getElementById('loQ').textContent=`${bonusQ.a} × ${bonusQ.b} = ?`;
  const ans=document.getElementById('loAns'); ans.innerHTML='';
  // Build answer buttons inside lifeOffer panel
  bonusQ.opts.forEach((opt,i)=>{
    const btn=document.createElement('button');
    btn.style.cssText=`flex:1;padding:6px 4px;border-radius:6px;border:2px solid rgba(0,255,100,.5);cursor:pointer;font-family:var(--nj-font-display);font-size:clamp(9px,1.8vw,12px);text-align:center;background:rgba(0,40,15,.9);color:#00FF88;transition:.1s;`;
    btn.textContent=opt;
    btn.addEventListener('click',()=>onBonusAns(opt));
    ans.appendChild(btn);
  });
  document.getElementById('lifeOffer').classList.add('on');
  // Auto-dismiss after 12s
  setTimeout(hideBonusOffer,12000);
}
function hideBonusOffer(){
  document.getElementById('lifeOffer').classList.remove('on');
}
function onBonusAns(val){
  hideBonusOffer(); uAC();
  if(+val===bonusQ.ans){
    GS.lives=Math.min(GS.lives+1,8);
    SFX.life(); flashGreen();
    spawnTfx(W/2-80,H*.35,'❤️ +1 VIDA EXTRA','#FF6688','clamp(14px,3vw,22px)');
    updHUD();
  } else {
    SFX.wrong();
    spawnTfx(W/2-80,H*.38,`✗ Era ${bonusQ.ans}`,'#FF2244');
  }
}

// ── ATTACK ──
let _attackCooldown=0, _spreadCooldown=0;
const MELEE_DUR=22;
function doMelee(){
  if(!GS.running||AQ||_paused)return; uAC();
  if(P._meleeT>0)return; // mid-swing already
  P._meleeT=MELEE_DUR;
  SFX.attack();
  const px=P.x+P.w/2, py=P.y+P.h/2;
  const RANGE=100;
  let nearest=null,nearD=9999;
  enemies.forEach(e=>{
    if(!e.alive||e.beingQ)return;
    const d=Math.hypot((e.x+e.w/2)-px,(e.y+e.h/2)-py);
    if(d<RANGE&&d<nearD){nearD=d;nearest=e;}
  });
  const nj=NJ[GS.char==='kage'?'black':'pink'];
  spawnPfx(P.x-camX+P.w/2+P.facing*18,P.y+P.h*.4,nj.ribbonColors[0],5);
  if(nearest) spawnShockwave(P.x-camX+P.w/2+P.facing*18,P.y+P.h*.4,nj.ribbonColors[0],55);
  if(nearest){ openQ(nearest); }
  else { spawnTfx(P.x-camX,P.y-34,'⚔️ CORTE!','#FFFFFF','clamp(11px,2.2vw,16px)'); }
}
function doAttack(spread=false, pitch=0){
  if(!GS.running||AQ||_paused)return; uAC();
  if(spread){
    if(_spreadCooldown>0)return;
    _spreadCooldown=35;
    P._specialT=36;P._kunaiT=0;
    const px=P.x+P.w/2,py=P.y+P.h/2;
    let nearest=null,nearD=9999;
    enemies.forEach(e=>{if(!e.alive||e.beingQ)return;const d=Math.hypot((e.x+e.w/2)-px,(e.y+e.h/2)-py);if(d<145&&d<nearD){nearD=d;nearest=e;}});
    if(nearest){openQ(nearest);}
    else{
      spawnBullet(-4);spawnBullet(0,'spread');spawnBullet(4);
      SFX.combo();
      spawnTfx(P.x-camX,P.y-34,'✨ TRIPLE!','#FFD700','clamp(11px,2.2vw,16px)');
    }
    return;
  }
  if(_attackCooldown>0)return;
  _attackCooldown=18;
  P._kunaiT=24;P._specialT=0;
  const px=P.x+P.w/2, py=P.y+P.h/2;
  const RANGE=145;
  let nearest=null,nearD=9999;
  enemies.forEach(e=>{
    if(!e.alive||e.beingQ)return;
    const d=Math.hypot((e.x+e.w/2)-px,(e.y+e.h/2)-py);
    if(d<RANGE&&d<nearD){nearD=d;nearest=e;}
  });
  if(nearest){openQ(nearest);}
  else{
    if(P.megaShoot){
      // MEGA SHOOT: 5 bullets in spread fan
      for(let i=-2;i<=2;i++)spawnBullet(i*5,'mega');
      SFX.win && SFX.combo();
      spawnTfx(P.x-camX,P.y-40,'💥 MEGA!','#FF4444','clamp(13px,2.5vw,20px)');
    } else {
      spawnBullet(0,'',pitch);
      if(P.cloneOn) spawnBullet(0,'clone_back',pitch); // fire backwards too
      SFX.attack();
    }
  }
}
function spawnBullet(vyOff=0, mode='', pitch=0){
  const lv=curLV();
  // Base shots always throw the player's own kunai/shuriken (from the sprite
  // sheet) instead of a level-themed orb — Mega/Spread keep their special looks.
  // TODO(código muerto): bs solo puede ser 'mega' | 'spread' | 'kunai'; las ramas 'laser', 'ice', 'plasma'… de abajo ya no se alcanzan.
  const bs=/** @type {string} */ (P.megaShoot?'mega':(mode==='spread'?'spread':mode==='clone_back'?'spread':'kunai'));
  const isLaser=(bs==='laser');
  const isMega=(bs==='mega');
  const speed=isMega?20:isLaser?18:13;
  const dirMul = mode==='clone_back' ? -P.facing : P.facing;
  // Aiming: holding ↑ throws on a rising arc, holding ↓ mid-air throws downward —
  // constant travel speed, only the direction changes, so control stays predictable.
  const vx = pitch ? dirMul*speed*Math.cos(pitch) : dirMul*speed;
  const vy = (isLaser?0:-1.5) + vyOff*0.6 + (pitch ? Math.sin(pitch)*speed*0.85 : 0);
  const fb={
    x:P.x+(dirMul>0?P.w+4:-14),
    y:P.y+P.h*0.3,
    vx, vy,
    r:isMega?18:13, life:1, trail:[], spawnTime:Date.now(),
    bounces:0, maxBounces:isLaser?0:2,
    type:'bullet', style:bs, char:GS.char,
    active:true,
  };
  pushBullet(fb);
  const mfx=P.x-camX+(P.facing>0?P.w+8:-8);
  const mfy=P.y+P.h*.3;
  const mfc=bs==='ice'?'#88DDFF':bs==='plasma'?'#CC00FF':bs==='laser'?'#FF0066':
            bs==='lightning'||bs==='thunder'?'#AADDFF':bs==='leaf'?'#44FF44':
            bs==='bubble'?'#00CCFF':bs==='skull'?'#00FF88':bs==='star'?'#FFFF00':
            bs==='gun'?'#FF8800':
            bs==='rainbow'?'#FF88FF':'#FF6600';
  // Muzzle flash — a bright core burst plus a quick directional streak, so a
  // throw reads as a real strike instead of just a dot leaving the hand.
  spawnPfx(mfx,mfy,'#FFFFFF',3);
  spawnPfx(mfx,mfy,mfc,isMega?9:6);
  P._squashX=(P._squashX||1)-dirMul*0.05; // tiny recoil, eased back next frame
  if(isMega) screenShake(3,90);
}
function spawnGunBullet(){
  // Gun: fires 2 parallel bullets (horizontal spread) at high speed
  const speed=22;
  for(let offset of [-4, 4]){
    const fb={
      x:P.x+(P.facing>0?P.w+4:-14),
      y:P.y+P.h*0.3+offset,
      vx:P.facing*speed, vy:offset*0.15,
      r:9, life:1, trail:[], spawnTime:Date.now(),
      bounces:0, maxBounces:0,
      type:'bullet', style:'gun',
      active:true,
    };
    pushBullet(fb);
  }
  const mfx=P.x-camX+(P.facing>0?P.w+8:-8);
  const mfy=P.y+P.h*.3;
  spawnPfx(mfx,mfy,'#FF8800',4);
  tone(880,'sawtooth',.03,.12,0);
}
function doJump(){
  if(!GS.running)return;
  const jumpMul = P.superjump3x ? 3.0 : (P.superJump ? 1.6 : 1.0);
  const isKage = GS.char==='kage';
  P.vy=P.jumpForce*jumpMul;
  P.onGround=false; P.jumping=true;
  P._squashY=1.22; P._squashX=0.85; // launch stretch — eases back to 1 in drawPlayer
  // Sakura holds jump longer (floatier peak); Kage has shorter hold = snappier arc
  P.jumpHeld = isKage ? 7 : 11;
  SFX.jump();
  // Jump dust particles
  const dustColor = isKage ? '#FFAADD' : '#DDDDDD';
  spawnPfx(P.x-camX+P.w/2, groundY()+2, dustColor, isKage?5:4);
  // Sakura: extra jump spark
  if(!isKage && _perfMode!=='lite'){
    spawnPfx(P.x-camX+P.w/2, P.y+P.h, '#88CCFF', 3);
  }
}

// ── STOMP ──
function checkStomp(){
  if(P.vy<=0)return;
  enemies.forEach(e=>{
    if(!e.alive||e.beingQ)return;
    const esx=e.x-camX;
    const xO=P.x-camX<esx+e.w&&P.x-camX+P.w>esx;
    const yO=P.y+P.h>=e.y-2&&P.y+P.h<=e.y+18;
    if(xO&&yO){P.vy=-5;SFX.land();openQ(e);}
  });
}

// ── WIN CHECK ──
function checkWin(){
  // Bonus GD level has no questions — allQsDone on init
  if(curLV()&&curLV().gdBonus&&!GS.allQsDone){ GS.allQsDone=true; return; }
  if(GS.doneFired)return; // already completed
  if(GS.qIdx>=curLV().qs&&!GS.allQsDone){
    GS.allQsDone=true;
    // Close any open question immediately to prevent frozen state
    if(AQ){ AQ=false; AQe=null; curQ=null; AQbonus=false;
      document.getElementById('qpanel').classList.remove('on');
      document.getElementById('tring').classList.remove('on');
      stopTimer();
    }
    spawnTfx(W/2-130,H*.36,'✅ ¡LISTO! CORRE A LA BANDERA','#FFD700','clamp(10px,2vw,14px)');
  }
}


// ── SKY ITEMS — themed per area, limited quantities per level ──
// Budget per level: 1 life, 1 star, 3 speed, + 3-5 themed randoms
let skyItems=[], skyItemTimer=400+Math.floor(Math.random()*300);
// Level power budget tracking
let _skyBudget = {};
function resetSkyBudget(){
  _skyBudget = { life:0, star:0, speed:0, themed:0 };
  _pcSpawnCount=0;
  hidePowerChooser();
}

// Themed powers per area bg
const THEMED_POWERS = {
  prairie:  [{type:'freeze',   emoji:'🌸',color:'#FF88CC',desc:'CONGELA enemigos 4s!',   dur:240},
             {type:'shield',   emoji:'🛡️',color:'#88FF88',desc:'ESCUDO 5s!',             dur:300},
             {type:'magnet',   emoji:'🧲',color:'#FFD700',desc:'¡IMÁN 15s! Atrae monedas',dur:900},
             {type:'clone',    emoji:'🔵',color:'#00FFFF',desc:'DOBLE FUEGO 15s!',        dur:900},
             {type:'gun',      emoji:'🔫',color:'#FF6622',desc:'¡PISTOLA 20s! Disparo rápido',dur:1200},
             {type:'rocket',   emoji:'🚀',color:'#FF44FF',desc:'¡COHETE 15s! Vuelo y turbo',dur:900},
             {type:'dualshot', emoji:'🔁',color:'#FF44FF',desc:'¡DOBLE DISPARO 15s!',         dur:900},
             {type:'timefreeze',emoji:'⏱️',color:'#00FFFF',desc:'¡TIEMPO CONGELADO 8s!',      dur:480},
             {type:'rainbowstorm',emoji:'🌈',color:'#FFD700',desc:'¡TORMENTA ARCOÍRIS 5s!',    dur:300},
             {type:'superjump3x',emoji:'🦘',color:'#AAFFAA',desc:'¡SALTO x3 durante 8s!',     dur:480},
             {type:'berserker', emoji:'💢',color:'#FF2200',desc:'¡BERSERKER 10s! Mata al tocar',dur:600},
             {type:'phantom',   emoji:'🌀',color:'#8844FF',desc:'¡FANTASMA 6s! Teletransporte',dur:360},
             {type:'lightning_storm',emoji:'⚡',color:'#FFFF00',desc:'¡RAYOS 8s! Destruye todo',dur:480},
             {type:'mirror',    emoji:'🪞',color:'#88DDFF',desc:'¡ESPEJO 12s! Copia respuesta buena',dur:720},
             {type:'giant',     emoji:'👊',color:'#FF8800',desc:'¡GIGANTE 8s! Aplasta todo',  dur:480},
             {type:'timewarp',  emoji:'🕰️',color:'#CC88FF',desc:'¡RETROCESO 10s! Vuelve al inicio',dur:600}],
  night:    [{type:'freeze',   emoji:'🌙',color:'#8888FF',desc:'¡Noche Quieta 4s!',      dur:240},
             {type:'ghost',    emoji:'👻',color:'#CCCCFF',desc:'FANTASMA 5s!',            dur:300},
             {type:'meteor',   emoji:'☄️',color:'#FF4400',desc:'¡METEOROS!',              dur:1},
             {type:'clone',    emoji:'🌑',color:'#AAAAFF',desc:'DOBLE FUEGO OSCURO 15s!', dur:900},
             {type:'gun',      emoji:'🔫',color:'#FF6622',desc:'¡PISTOLA NOCTURNA 20s!',  dur:1200},
             {type:'rocket',   emoji:'🚀',color:'#AA44FF',desc:'¡COHETE OSCURO 15s!',    dur:900}],
  ice:      [{type:'freeze',   emoji:'❄️',color:'#88EEFF',desc:'¡CONGELA todo 5s!',      dur:300},
             {type:'shield',   emoji:'🧊',color:'#AADDFF',desc:'ESCUDO HIELO 5s!',       dur:300},
             {type:'magnet',   emoji:'🧲',color:'#FFD700',desc:'IMÁN 15s!',        dur:900}],
  desert:   [{type:'bounce',   emoji:'🌵',color:'#DDCC44',desc:'BALA REBOTADORA 6s!',    dur:900},
             {type:'shield',   emoji:'🏜️',color:'#EEB830',desc:'ESCUDO ARENA 5s!',       dur:300},
             {type:'meteor',   emoji:'🌞',color:'#FF8800',desc:'¡LLUVIA SOLAR!',          dur:1},
             {type:'magnet',   emoji:'🧲',color:'#FFD700',desc:'IMÁN 15s!',        dur:900}],
  jungle:   [{type:'superjump',emoji:'🐒',color:'#44DD44',desc:'¡SUPER SALTO 8s!',       dur:480},
             {type:'ghost',    emoji:'🌿',color:'#88FF44',desc:'FANTASMA Vegetal 5s!',   dur:300},
             {type:'clone',    emoji:'🐛',color:'#44FF88',desc:'DOBLE FUEGO JUNGLA 15s!', dur:900},
             {type:'meteor',   emoji:'🌴',color:'#44AA00',desc:'¡COCOS EXPLOSIVOS!',      dur:1}],
  water:    [{type:'dash',     emoji:'🐠',color:'#00BBFF',desc:'¡DASH MARINO 6s!',       dur:900},
             {type:'freeze',   emoji:'🌊',color:'#0088CC',desc:'OLEADA Congela 4s!',     dur:240},
             {type:'magnet',   emoji:'🧲',color:'#FFD700',desc:'IMÁN 15s!',        dur:900}],
  clouds:   [{type:'dualshot', emoji:'🔁',color:'#FF88FF',desc:'¡DOBLE DISPARO 15s!',    dur:900},
             {type:'timefreeze',emoji:'⏱️',color:'#00EEFF',desc:'¡TIEMPO CONGELADO 8s!',   dur:480},
             {type:'rainbowstorm',emoji:'🌈',color:'#FFD700',desc:'¡TORMENTA ARCOÍRIS 5s!', dur:300},
             {type:'float',    emoji:'☁️',color:'#EEEEFF',desc:'FLOTADOR 8s!',            dur:480},
             {type:'superjump',emoji:'⚡',color:'#FFFF44',desc:'¡RAYO SALTADOR 6s!',     dur:900},
             {type:'clone',    emoji:'🌤️',color:'#DDEEFF',desc:'DOBLE FUEGO NUBE 15s!',   dur:900},
             {type:'meteor',   emoji:'⛈️',color:'#8899FF',desc:'¡TORMENTA DE RAYOS!',    dur:1}],
  space:    [{type:'gravity',  emoji:'🚀',color:'#AAAAFF',desc:'GRAVEDAD BAJA 8s!',      dur:480},
             {type:'bounce',   emoji:'🛸',color:'#FF88FF',desc:'LASER REBOTE 6s!',       dur:900},
             {type:'meteor',   emoji:'☄️',color:'#FF6600',desc:'¡LLUVIA METEÓRICA!',     dur:1},
             {type:'magnet',   emoji:'🧲',color:'#FFD700',desc:'IMÁN 15s!',        dur:900}],
  lava:     [{type:'aura',     emoji:'🔥',color:'#FF4400',desc:'AURA FUEGO 6s!',          dur:900},
             {type:'dash',     emoji:'🌋',color:'#FF6600',desc:'DASH VOLCÁNICO 5s!',     dur:300},
             {type:'meteor',   emoji:'🔥',color:'#FF2200',desc:'¡LLUVIA DE LAVA!',       dur:1},
             {type:'clone',    emoji:'🌋',color:'#FF6600',desc:'DOBLE FUEGO LAVA 15s!',   dur:900}],
  castle:   [{type:'crown',    emoji:'👑',color:'#FFD700',desc:'¡CORONA! 2x puntos 8s!', dur:480},
             {type:'aura',     emoji:'⚔️',color:'#CC88FF',desc:'AURA MÁGICA 5s!',        dur:300},
             {type:'magnet',   emoji:'🧲',color:'#FFD700',desc:'IMÁN 15s!',        dur:900},
             {type:'meteor',   emoji:'⚡',color:'#CC44FF',desc:'¡RELÁMPAGOS MÁGICOS!',   dur:1}],
  crypt:    [{type:'ghost',    emoji:'💀',color:'#886688',desc:'ESPÍRITU 6s!',            dur:900},
             {type:'aura',     emoji:'☠️',color:'#446644',desc:'AURA OSCURA 5s!',         dur:300},
             {type:'clone',    emoji:'🦇',color:'#663388',desc:'DOBLE FUEGO OSCURO 15s!', dur:900},
             {type:'meteor',   emoji:'💀',color:'#665566',desc:'¡LLUVIA MALDITA!',        dur:1}],
  storm:    [{type:'bounce',   emoji:'⚡',color:'#AAAAFF',desc:'RAYO REBOTADOR 6s!',     dur:900},
             {type:'superjump',emoji:'🌩️',color:'#CCCCFF',desc:'¡TORMENTA JUMP 8s!',    dur:480},
             {type:'magnet',   emoji:'🧲',color:'#FFD700',desc:'IMÁN 15s!',        dur:900},
             {type:'meteor',   emoji:'⛈️',color:'#5566FF',desc:'¡TORMENTA ELÉCTRICA!',   dur:1}],
  galaxy:   [{type:'gravity',  emoji:'🌌',color:'#8844FF',desc:'ANTI-GRAVEDAD 8s!',      dur:480},
             {type:'crown',    emoji:'💫',color:'#FFAAFF',desc:'COSMOS 2x pts 8s!',      dur:480},
             {type:'meteor',   emoji:'🌠',color:'#AA44FF',desc:'¡LLUVIA ESTELAR!',       dur:1},
             {type:'clone',    emoji:'🔭',color:'#8844FF',desc:'DOBLE FUEGO CÓSMICO 15s!',dur:900}],
  hell:     [{type:'aura',     emoji:'😈',color:'#FF2200',desc:'AURA INFERNAL 6s!',      dur:900},
             {type:'dash',     emoji:'🔥',color:'#FF4400',desc:'DASH DEMONIACO 5s!',     dur:300},
             {type:'meteor',   emoji:'😈',color:'#FF0000',desc:'¡LLUVIA INFERNAL!',      dur:1},
             {type:'clone',    emoji:'😈',color:'#CC2200',desc:'DOBLE FUEGO INFERNAL 15s!',dur:900}],
  boss:     [{type:'crown',    emoji:'👑',color:'#FFD700',desc:'¡CORONA ÉPICA 10s!',     dur:600},
             {type:'aura',     emoji:'🏆',color:'#FFDD00',desc:'AURA CAMPEÓN 6s!',       dur:900},
             {type:'meteor',   emoji:'💥',color:'#FF8800',desc:'¡CAÑÓN ÉPICO!',          dur:1},
             {type:'magnet',   emoji:'🧲',color:'#FFD700',desc:'IMÁN 15s!',        dur:900},
             {type:'gun',      emoji:'🔫',color:'#FFD700',desc:'¡PISTOLA ÉPICA 20s!',    dur:1200},
             {type:'rocket',   emoji:'🚀',color:'#FF8800',desc:'¡COHETE JEFE 15s!',      dur:900}],
};

function getAreaThemed(){
  const bg = zoneBgFor(curLV());
  const pool = THEMED_POWERS[bg] || THEMED_POWERS.prairie;
  return pool[rnd(0, pool.length-1)];
}

// ── POWER CHOOSER SYSTEM ──
// Every ~8th power that drops shows a chooser panel with 3 options
let _pcActive=false, _pcTimer=0, _pcMaxTimer=420; // 7s at 60fps
let _pcSpawnCount=0;

function showPowerChooser(){
  if(_pcActive||AQ||_paused)return;
  _pcActive=true;
  _pcTimer=_pcMaxTimer;

  // Generate 3 distinct power options
  const bg=zoneBgFor(curLV());
  const pool=THEMED_POWERS[bg]||THEMED_POWERS.prairie;
  const opts=[];
  const usedTypes=new Set();
  // Always include one "safe" option (life, shield, or magnet)
  const safePool=[
    {type:'life',   emoji:'🍄',color:'#00FF88',desc:'+1 VIDA EXTRA',dur:0,category:'safe'},
    {type:'shield', emoji:'🛡️',color:'#88FF88',desc:'ESCUDO PROTECTOR 5s',dur:300,category:'safe'},
    {type:'magnet', emoji:'🧲',color:'#FFD700',desc:'IMÁN DE MONEDAS 15s',dur:900,category:'safe'},
    {type:'star',   emoji:'🔰',color:'#FFFF00',desc:'INVENCIBLE 6s',dur:360,category:'safe'},
  ];
  opts.push({...safePool[rnd(0,safePool.length-1)],category:'safe'});
  usedTypes.add(opts[0].type);

  // Pick 2 unique themed powers
  let tries=0;
  while(opts.length<3&&tries<60){
    tries++;
    const t=pool[rnd(0,pool.length-1)];
    if(!usedTypes.has(t.type)){
      opts.push({...t,category:t.type==='meteor'||t.type==='berserker'||t.type==='lightning_storm'?'red':'cyan'});
      usedTypes.add(t.type);
    }
  }
  // Shuffle
  for(let i=opts.length-1;i>0;i--){const j=rnd(0,i);[opts[i],opts[j]]=[opts[j],opts[i]];}

  // Build DOM
  const grid=document.getElementById('pcGrid');
  grid.innerHTML='';
  opts.forEach((opt,i)=>{
    const btn=document.createElement('button');
    btn.className=`pc-btn ${opt.category||'cyan'}`;
    btn.innerHTML=`<span class="pc-emoji">${opt.emoji}</span><span class="pc-name">${opt.desc.split(' ')[0]}</span><span class="pc-desc">${opt.desc}</span>`;
    btn.addEventListener('click',()=>{
      uAC();
      hidePowerChooser();
      // Create a fake sky item and collect it
      const fakeItem={...opt,wx:P.x,y:P.y-30,taken:false,w:32,h:32,glowPhase:0};
      collectSkyItem(fakeItem,P.x-camX+P.w/2,P.y);
      spawnTfx(P.x-camX,P.y-50,'✨ ¡PODER ELEGIDO!','#FFD700','clamp(12px,2.4vw,18px)');
      screenShake(4,200);
    });
    grid.appendChild(btn);
  });

  document.getElementById('powerChooser').classList.add('on');
  SFX.life();
  screenShake(3,150);
  spawnTfx(W/2-120,H*.28,'⚡ ¡ELIGE TU PODER!','#FFD700','clamp(14px,2.8vw,22px)');
}

function hidePowerChooser(){
  _pcActive=false;
  document.getElementById('powerChooser').classList.remove('on');
}

function updatePowerChooser(dt){
  if(!_pcActive)return;
  _pcTimer-=dt;
  const pct=Math.max(0,_pcTimer/_pcMaxTimer);
  const fill=document.getElementById('pcTimerFill');
  if(fill) fill.style.width=(pct*100)+'%';
  if(pct<0.3&&fill) fill.style.background='linear-gradient(90deg,#FF4444,#FF8800)';
  if(_pcTimer<=0) hidePowerChooser();
}

function spawnSkyItem(){
  // ── POWER CHOOSER every ~8 items ──
  _pcSpawnCount++;
  if(_pcSpawnCount % 8 === 0 && GS.running && !_pcActive && !AQ){
    showPowerChooser();
    return;
  }

  // Decide what to drop — varied weights, speed is NOT overrepresented
  const budgetOk = {
    life:  _skyBudget.life  < 1,
    star:  _skyBudget.star  < 1,
    themed:_skyBudget.themed< 5,
  };

  // Build available list with balanced weights
  const avail=[];
  if(budgetOk.life)   avail.push('life','life');
  if(budgetOk.star)   avail.push('star');
  // Themed: 60% of drops — never just speed
  if(budgetOk.themed){
    for(let i=0;i<5;i++) avail.push('themed');
  }
  // Speed: only occasional (max 2 per level, lower weight)
  if(_skyBudget.speed<2) avail.push('speed');

  if(!avail.length){
    // Budget exhausted — drop a random themed anyway
    avail.push('themed');
  }

  const pick = avail[rnd(0,avail.length-1)];
  const spawnX=camX+rnd(80,W-80);
  let item;
  if(pick==='life'){
    _skyBudget.life++;
    item={type:'life',emoji:'🍄',color:'#00FF88',desc:'+1 VIDA'};
  } else if(pick==='star'){
    _skyBudget.star++;
    item={type:'star',emoji:'🔰',color:'#FFFF00',desc:'INVENCIBLE 6s!'};
  } else if(pick==='speed'){
    _skyBudget.speed = (_skyBudget.speed||0)+1;
    item={type:'speed',emoji:'💨',color:'#00FFFF',desc:'SÚPER VELOCIDAD 6s!'};
  } else {
    _skyBudget.themed++;
    const t=getAreaThemed();
    item={type:t.type,emoji:t.emoji,color:t.color,desc:t.desc,dur:t.dur};
  }
  skyItems.push({
    wx:spawnX, y:-30, vy:1.1, t:0,
    ...item,
    w:32, h:32, taken:false, glowPhase:Math.random()*Math.PI*2
  });
}
function updateSkyItems(dt){
  // Update power chooser timer
  updatePowerChooser(dt);

  skyItemTimer-=dt;
  const isGdBonus=!!(curLV()&&curLV().gdBonus);
  if(skyItemTimer<=0&&GS.running){
    // Bonus level: drop powers rapidly; normal: only when questions remain
    if(isGdBonus||!GS.allQsDone){
      skyItemTimer=isGdBonus?rnd(180,360):rnd(600,1000);
      spawnSkyItem();
    }
  }
  const GY=groundY();
  for(let i=skyItems.length-1;i>=0;i--){
    const s=skyItems[i];
    if(s.taken){skyItems.splice(i,1);continue;}
    s.y+=s.vy*dt; s.t+=0.04*dt;
    const sx=(s.wx-camX)+Math.sin(s.t*2)*8;
    const sy=s.y;
    if(P.x-camX<sx+s.w&&P.x-camX+P.w>sx&&P.y<sy+s.h&&P.y+P.h>sy){
      s.taken=true;
      collectSkyItem(s,sx,sy);
      continue;
    }
    if(s.y>GY+100){skyItems.splice(i,1);}
  }
}
function collectSkyItem(s,sx,sy){
  SFX.life();spawnPfx(sx,sy,s.color,12);
  const desc=s.desc||'';
  if(s.type==='speed'){
    P.speedBoost=true;P.speedTimer=360;P.spd=P._baseSpd*1.8;
    spawnTfx(sx,sy-40,'💨 '+desc,s.color,'clamp(12px,2.4vw,18px)');
  } else if(s.type==='life'){
    GS.lives=Math.min(GS.lives+1,8);
    spawnTfx(sx,sy-40,'🍄 '+desc,s.color,'clamp(12px,2.4vw,18px)');
    updHUD();
  } else if(s.type==='star'){
    P.starOn=true;P.starTimer=360;
    spawnTfx(sx,sy-40,'🌟 '+desc,s.color,'clamp(12px,2.4vw,18px)');
    const starNotes=[1047,1319,1568,2093,1568,2093,2637];
    starNotes.forEach((f,i)=>tone(f,'square',.08,.15,i*.09));
    const fl=document.getElementById('greenFlash');
    fl.style.background='radial-gradient(circle,rgba(255,255,0,.5),rgba(255,100,255,.3) 50%,transparent 75%)';
    fl.style.opacity='1';setTimeout(()=>{fl.style.opacity='0';fl.style.background='radial-gradient(circle,rgba(0,255,100,.28),transparent 65%)';},700);
    spawnPfx(sx,sy,'#FFFF00',16);spawnPfx(sx,sy,'#FF88FF',10);
  } else if(s.type==='freeze'){
    // FREEZE — stop all enemies for duration
    const dur=s.dur||240;
    enemies.forEach(e=>{if(e.alive){e._frozen=dur;e._frozenVx=e.vx;e.vx=0;}});
    spawnTfx(sx,sy-40,s.emoji+' '+desc,s.color,'clamp(12px,2.4vw,18px)');
    spawnPfx(sx,sy,'#88EEFF',18);tone(660,'sine',.12,.4,0);tone(440,'sine',.1,.4,.15);
  } else if(s.type==='shield'){
    // SHIELD — temporary invincibility without rainbow (blue glow)
    P.shieldOn=true;P.shieldTimer=s.dur||300;
    spawnTfx(sx,sy-40,s.emoji+' '+desc,s.color,'clamp(12px,2.4vw,18px)');
    tone(880,'square',.1,.3,0);tone(1100,'square',.08,.3,.1);
    spawnPfx(sx,sy,'#88FF88',14);
  } else if(s.type==='ghost'){
    // GHOST — pass through enemies without dying
    P.ghostOn=true;P.ghostTimer=s.dur||300;
    spawnTfx(sx,sy-40,s.emoji+' '+desc,s.color,'clamp(12px,2.4vw,18px)');
    tone(300,'sine',.1,.5,0);spawnPfx(sx,sy,'#CCCCFF',12);
  } else if(s.type==='superjump'){
    // SUPER JUMP — triple jump height
    P.superJump=true;P.superJumpTimer=s.dur||480;
    spawnTfx(sx,sy-40,s.emoji+' '+desc,s.color,'clamp(12px,2.4vw,18px)');
    tone(990,'square',.1,.25,0);tone(1320,'square',.09,.25,.1);
    spawnPfx(sx,sy,s.color,14);
  } else if(s.type==='dash'){
    // DASH — horizontal burst of speed
    P.dashOn=true;P.dashTimer=s.dur||360;P.spd=P._baseSpd*2.5;
    spawnTfx(sx,sy-40,s.emoji+' '+desc,s.color,'clamp(12px,2.4vw,18px)');
    tone(770,'sawtooth',.1,.2,0);spawnPfx(sx,sy,s.color,16);
  } else if(s.type==='gravity'||s.type==='float'){
    // LOW GRAVITY / FLOAT — floats and jumps extra high (float was defined
    // in the clouds power pool but had no handler at all — picking it up
    // silently did nothing; it now shares the proven lowGrav effect)
    P.lowGrav=true;P.lowGravTimer=s.dur||480;
    spawnTfx(sx,sy-40,s.emoji+' '+desc,s.color,'clamp(12px,2.4vw,18px)');
    tone(440,'sine',.1,.6,0);spawnPfx(sx,sy,'#AAAAFF',16);
  } else if(s.type==='aura'){
    // FIRE AURA — kills/hurts enemies that come close
    P.auraOn=true;P.auraTimer=s.dur||360;
    spawnTfx(sx,sy-40,s.emoji+' '+desc,s.color,'clamp(12px,2.4vw,18px)');
    tone(550,'sawtooth',.12,.3,0);spawnPfx(sx,sy,'#FF4400',18);
    const fl2=document.getElementById('greenFlash');
    fl2.style.background='radial-gradient(circle,rgba(255,60,0,.4),transparent 65%)';
    fl2.style.opacity='1';setTimeout(()=>{fl2.style.opacity='0';fl2.style.background='radial-gradient(circle,rgba(0,255,100,.28),transparent 65%)';},500);
  } else if(s.type==='bounce'){
    // BOUNCE BULLETS — bullets bounce off walls
    P.bounceBullets=true;P.bounceBulletsTimer=s.dur||360;
    spawnTfx(sx,sy-40,s.emoji+' '+desc,s.color,'clamp(12px,2.4vw,18px)');
    tone(660,'square',.1,.2,0);tone(880,'square',.08,.2,.1);spawnPfx(sx,sy,s.color,12);
  } else if(s.type==='crown'){
    // CROWN — double score for duration
    P.crownOn=true;P.crownTimer=s.dur||480;
    spawnTfx(sx,sy-40,s.emoji+' '+desc,s.color,'clamp(12px,2.4vw,18px)');
    const crownNotes=[523,659,784,1047];crownNotes.forEach((f,i)=>tone(f,'square',.1,.2,i*.08));
    spawnPfx(sx,sy,'#FFD700',16);spawnPfx(sx,sy,'#FFFFFF',8);
  } else if(s.type==='giant'||s.type==='magnet'){
    // MAGNET — attracts all coins on screen automatically for 8s
    P.magnetOn=true;P.magnetTimer=s.dur||480;
    spawnTfx(sx,sy-40,s.emoji+' ¡IMÁN! Atrae monedas',s.color,'clamp(12px,2.4vw,18px)');
    tone(660,'square',.1,.25,0);tone(880,'triangle',.1,.25,.1);
    spawnPfx(sx,sy,'#FFD700',18);spawnPfx(sx,sy,'#FFAA00',10);
    const flM=document.getElementById('greenFlash');flM.style.background='radial-gradient(circle,rgba(255,215,0,.5),transparent 65%)';flM.style.opacity='1';setTimeout(()=>{flM.style.opacity='0';flM.style.background='radial-gradient(circle,rgba(0,255,100,.28),transparent 65%)';},600);
  } else if(s.type==='mini'||s.type==='clone'){
    // CLONE — fires bullets in both directions for 6s
    P.cloneOn=true;P.cloneTimer=s.dur||360;
    spawnTfx(sx,sy-40,s.emoji+' ¡DOBLE FUEGO!',s.color,'clamp(12px,2.4vw,18px)');
    tone(1320,'square',.1,.2,0);tone(880,'square',.08,.2,.08);
    spawnPfx(sx,sy,'#00FFFF',14);spawnPfx(sx,sy,'#88FFFF',8);
  } else if(s.type==='meteor'){
    // METEOR — lluvia de meteoritos que destruye a todos los enemigos en pantalla
    spawnTfx(W/2-100,H*.3,s.emoji+' ¡METEORITOS!',s.color,'clamp(14px,2.8vw,22px)');
    tone(110,'sawtooth',.2,.6,0);tone(80,'sawtooth',.15,.6,.15);
    spawnMeteorStorm();
  } else if(s.type==='superjump3x'){
    // SUPER SALTO x3 — salta tres veces más alto durante 8s
    P.superJump=true; P.superJumpTimer=s.dur||480;
    P.superjump3x=true; P.superjump3xTimer=s.dur||480;
    spawnTfx(sx,sy-40,s.emoji+' ¡SALTO x3!',s.color,'clamp(12px,2.4vw,18px)');
    tone(990,'square',.12,.3,0);tone(1400,'square',.1,.3,.12);tone(1800,'square',.08,.3,.24);
    spawnPfx(sx,sy,'#AAFFAA',18);spawnPfx(sx,sy,'#FFFFFF',10);
    screenShake(4,200);
  } else if(s.type==='berserker'){
    // BERSERKER — mata enemigos al tocarlos durante 10s (como star pero sin arcoíris)
    P.berserker=true; P.berserkerTimer=s.dur||600;
    P.starOn=true; P.starTimer=s.dur||600;
    spawnTfx(sx,sy-40,s.emoji+' ¡BERSERKER!',s.color,'clamp(12px,2.4vw,18px)');
    tone(330,'sawtooth',.1,.4,0);tone(440,'sawtooth',.08,.4,.1);tone(550,'sawtooth',.06,.4,.2);
    spawnPfx(sx,sy,'#FF2200',20);spawnPfx(sx,sy,'#FF8800',14);spawnPfx(sx,sy,'#FFFF00',8);
    const flB=document.getElementById('redFlash');flB.style.background='radial-gradient(circle,rgba(255,50,0,.5),transparent 65%)';
    flB.style.opacity='1';setTimeout(()=>{flB.style.opacity='0';flB.style.background='radial-gradient(circle,rgba(255,0,50,.65),transparent 65%)';},700);
    screenShake(6,300);
  } else if(s.type==='phantom'){
    // PHANTOM — eres invisible y atraviesas enemigos + puedes teletransportarte 6s
    P.phantom=true; P.phantomTimer=s.dur||360;
    P.ghostOn=true; P.ghostTimer=s.dur||360;
    spawnTfx(sx,sy-40,s.emoji+' ¡FANTASMA CUÁNTICO!',s.color,'clamp(12px,2.4vw,18px)');
    tone(200,'sine',.15,.6,0);tone(280,'sine',.12,.6,.15);
    spawnPfx(sx,sy,'#8844FF',20);spawnPfx(sx,sy,'#CC88FF',12);
    // Teleport: jump instantly near nearest enemy
    setTimeout(()=>{
      if(!P.phantom)return;
      const nearE=enemies.filter(e=>e.alive&&!e.beingQ);
      if(nearE.length>0){
        const target=nearE[Math.floor(Math.random()*nearE.length)];
        P.x=Math.max(100,target.x-P.w-60);
        spawnPfx(P.x-camX+P.w/2,P.y,'#8844FF',14);
        spawnTfx(P.x-camX,P.y-40,'🌀 ¡TELETRANSPORTE!','#8844FF','clamp(10px,2vw,14px)');
      }
    },400);
    screenShake(4,250);
  } else if(s.type==='lightning_storm'){
    // RAYO ELÉCTRICO — dispara rayos automáticamente a todos los enemigos en pantalla 8s
    P.lightningStorm=true; P.lightningStormTimer=s.dur||480; P.lightningStormTick=0;
    spawnTfx(W/2-120,H*.3,s.emoji+' ¡TORMENTA ELÉCTRICA!',s.color,'clamp(14px,2.8vw,22px)');
    tone(660,'sawtooth',.1,.5,0);tone(880,'sawtooth',.1,.5,.1);tone(1100,'sawtooth',.1,.5,.2);
    spawnPfx(sx,sy,'#FFFF00',22);spawnPfx(sx,sy,'#AADDFF',14);spawnPfx(sx,sy,'#FFFFFF',10);
    screenShake(8,400);confetti(20);
  } else if(s.type==='mirror'){
    // ESPEJO — la próxima vez que aparezca una pregunta, la responde automáticamente correcta
    P.mirrorOn=true; P.mirrorTimer=s.dur||720;
    spawnTfx(sx,sy-40,s.emoji+' ¡AUTO-RESPUESTA!',s.color,'clamp(12px,2.4vw,18px)');
    tone(880,'sine',.12,.4,0);tone(1100,'sine',.1,.4,.12);tone(1320,'sine',.08,.4,.24);
    spawnPfx(sx,sy,'#88DDFF',18);spawnPfx(sx,sy,'#FFFFFF',12);
    screenShake(4,200);
    const flMir=document.getElementById('greenFlash');
    flMir.style.background='radial-gradient(circle,rgba(136,221,255,.45),transparent 65%)';
    flMir.style.opacity='1';setTimeout(()=>{flMir.style.opacity='0';flMir.style.background='radial-gradient(circle,rgba(0,255,100,.28),transparent 65%)';},600);
  } else if(s.type==='giant'){
    // GIGANTE — el jugador crece y aplasta enemigos al caminar (stomp automático)
    P.giantOn=true; P.giantTimer=s.dur||480;
    P.starOn=true; P.starTimer=s.dur||480; // kills on touch
    P.w=Math.round(P._baseW*1.5); P.h=Math.round(P._baseH*1.44); // grow player size relative to base
    spawnTfx(sx,sy-40,s.emoji+' ¡MODO GIGANTE!',s.color,'clamp(12px,2.4vw,18px)');
    tone(110,'sawtooth',.2,.5,0);tone(140,'sawtooth',.15,.5,.2);
    spawnPfx(sx,sy,'#FF8800',22);spawnPfx(sx,sy,'#FFDD00',14);
    screenShake(10,400);confetti(25);
    const flGi=document.getElementById('greenFlash');
    flGi.style.background='radial-gradient(circle,rgba(255,140,0,.5),transparent 65%)';
    flGi.style.opacity='1';setTimeout(()=>{flGi.style.opacity='0';flGi.style.background='radial-gradient(circle,rgba(0,255,100,.28),transparent 65%)';},700);
  } else if(s.type==='timewarp'){
    // RETROCESO TEMPORAL — los enemigos se mueven al revés y más lentos 10s
    P.timewarpOn=true; P.timewarpTimer=s.dur||600;
    enemies.forEach(e=>{if(e.alive){e._timewarp=true;e.vx*=-1.5;e.dir*=-1;}});
    spawnTfx(W/2-130,H*.3,s.emoji+' ¡RETROCESO TEMPORAL!',s.color,'clamp(12px,2.4vw,18px)');
    tone(440,'sine',.15,.6,0);tone(330,'sine',.15,.6,.15);tone(220,'sine',.12,.6,.3);
    spawnPfx(sx,sy,'#CC88FF',20);spawnPfx(sx,sy,'#FFFFFF',12);
    screenShake(6,300);
  } else if(s.type==='megaShoot'){
    P.megaShoot=true;P.megaTimer=300;
    spawnTfx(sx,sy-40,'⭐ '+desc,s.color,'clamp(12px,2.4vw,18px)');
    const fl3=document.getElementById('greenFlash');fl3.style.opacity='1';setTimeout(()=>fl3.style.opacity='0',500);
  } else if(s.type==='gun'){
    // GUN — fires 3x faster with special gun bullets for 20 seconds
    P.gunOn=true; P.gunTimer=s.dur||1200; P.gunAmmo=60; // 60 rapid shots
    _attackCooldown=0; // reset cooldown to allow immediate use
    spawnTfx(sx,sy-40,'🔫 '+desc,s.color,'clamp(12px,2.4vw,18px)');
    tone(330,'sawtooth',.07,.25,0); tone(440,'sawtooth',.06,.25,.08); tone(550,'sawtooth',.05,.25,.16);
    spawnPfx(sx,sy,'#FF6622',16); spawnPfx(sx,sy,'#FFCC00',10);
    const flG=document.getElementById('greenFlash');
    flG.style.background='radial-gradient(circle,rgba(255,120,0,.45),transparent 65%)';
    flG.style.opacity='1'; setTimeout(()=>{flG.style.opacity='0';flG.style.background='radial-gradient(circle,rgba(0,255,100,.28),transparent 65%)';},600);
    confetti(22);
  } else if(s.type==='rocket'){
    // ROCKET BOOTS — turbo x2.5 speed + low gravity + trail for 15s
    P.rocketOn=true; P.rocketTimer=s.dur||900;
    P.speedBoost=true; P.speedTimer=s.dur||900; P.spd=P._baseSpd*2.5;
    P.lowGrav=true; P.lowGravTimer=s.dur||900;
    spawnTfx(sx,sy-40,'🚀 '+desc,s.color,'clamp(12px,2.4vw,18px)');
    tone(200,'sawtooth',.12,.4,0); tone(300,'sawtooth',.1,.4,.1); tone(440,'sawtooth',.08,.4,.2);
    spawnPfx(sx,sy,'#FF44FF',18); spawnPfx(sx,sy,'#FFAA00',12); spawnPfx(sx,sy,'#FFFFFF',8);
    const flR=document.getElementById('greenFlash');
    flR.style.background='radial-gradient(circle,rgba(255,80,255,.5),rgba(255,150,0,.3) 50%,transparent 75%)';
    flR.style.opacity='1'; setTimeout(()=>{flR.style.opacity='0';flR.style.background='radial-gradient(circle,rgba(0,255,100,.28),transparent 65%)';},700);
    confetti(28); screenShake(5,300);
  } else if(s.type==='dualshot'){
    // DUAL SHOT — dispara adelante Y atrás simultáneamente 15s
    P.dualShot=true; P.dualShotTimer=s.dur||900;
    spawnTfx(sx,sy-40,'🔁 '+desc,s.color,'clamp(12px,2.4vw,18px)');
    tone(660,'square',.1,.2,0);tone(880,'square',.1,.2,.05);tone(660,'square',.08,.2,.1);
    spawnPfx(sx,sy,'#FF44FF',14);spawnPfx(sx,sy,'#FFAA00',10);
    const flD=document.getElementById('greenFlash');
    flD.style.background='radial-gradient(circle,rgba(255,100,255,.5),rgba(255,150,0,.3) 50%,transparent 75%)';
    flD.style.opacity='1';setTimeout(()=>{flD.style.opacity='0';flD.style.background='radial-gradient(circle,rgba(0,255,100,.28),transparent 65%)';},700);
    confetti(20);
  } else if(s.type==='timefreeze'){
    // TIME FREEZE — congela todos los enemigos 8s con efecto azul glitch
    P.timeFreeze=true; P.timeFreezeTimer=s.dur||480;
    enemies.forEach(e=>{if(e.alive){e._frozen=s.dur||480;e._frozenVx=e.vx;e.vx=0;}});
    spawnTfx(sx,sy-40,'⏱️ '+desc,s.color,'clamp(12px,2.4vw,18px)');
    tone(220,'sine',.15,.8,0);tone(110,'sine',.12,.8,.1);
    spawnPfx(sx,sy,'#00FFFF',20);spawnPfx(sx,sy,'#AAEEFF',14);
    const flT=document.getElementById('greenFlash');
    flT.style.background='radial-gradient(circle,rgba(0,220,255,.6),rgba(0,100,200,.4) 50%,transparent 75%)';
    flT.style.opacity='1';setTimeout(()=>{flT.style.opacity='0';flT.style.background='radial-gradient(circle,rgba(0,255,100,.28),transparent 65%)';},1200);
    screenShake(3,300);
  } else if(s.type==='rainbowstorm'){
    // RAINBOW STORM — tormenta de balas en todas las direcciones 5s
    P.rainbowStorm=true; P.rainbowStormTimer=s.dur||300; P.rainbowStormTick=0;
    spawnTfx(sx,sy-40,'🌈 '+desc,s.color,'clamp(12px,2.4vw,18px)');
    tone(1047,'square',.1,.15,0);tone(1319,'square',.1,.15,.05);tone(1568,'square',.1,.15,.1);tone(2093,'square',.1,.15,.15);
    spawnPfx(sx,sy,'#FF0044',12);spawnPfx(sx,sy,'#FFD700',12);spawnPfx(sx,sy,'#00FF88',10);spawnPfx(sx,sy,'#00D4FF',10);
    const flRs=document.getElementById('greenFlash');
    flRs.style.background='conic-gradient(#FF0044,#FF8800,#FFD700,#00FF88,#00D4FF,#CC44FF,#FF0044)';
    flRs.style.opacity='0.7';setTimeout(()=>{flRs.style.opacity='0';flRs.style.background='radial-gradient(circle,rgba(0,255,100,.28),transparent 65%)';},800);
    confetti(35); screenShake(6,400);
  }
}
function drawSkyItems(){
  const t2=Date.now()*.001;
  skyItems.forEach(s=>{
    if(s.taken||s._hide)return;
    const sx=(s.wx-camX)+Math.sin(s.t*2)*8;
    const sy=s.y;
    if(sx<-60||sx>W+60)return;
    CX.save();

    // === EPIC POWER PRESENTATION ===
    // Perf guard: with up to 9 of these possible on screen at once, and
    // each one doing 2 shadowBlur passes + 6 sparkles + a gradient beam,
    // this was never scaled down on slow devices — it now sheds the most
    // expensive parts (sparkles, blur) once the game detects low FPS.
    const _skyHeavy=_perfMode!=='lite';
    const pulse=0.5+Math.sin(t2*4)*0.5;
    const glowR=24+pulse*10;
    const hue=s.glowHue||((s.wx*17+s.glowPhase*180/Math.PI)%360);
    CX.shadowColor=s.color||`hsl(${hue},100%,65%)`;
    CX.shadowBlur=_skyHeavy?(20+pulse*16):0;

    // Pulsing outer ring
    CX.globalAlpha=0.35+pulse*0.3;
    CX.strokeStyle=s.color||`hsl(${hue},100%,70%)`;
    CX.lineWidth=3;
    CX.beginPath();CX.arc(sx+16,sy+16,glowR,0,Math.PI*2);CX.stroke();
    // Inner ring
    CX.globalAlpha=0.6+pulse*0.3;
    CX.lineWidth=2;
    CX.beginPath();CX.arc(sx+16,sy+16,18,0,Math.PI*2);CX.stroke();

    // Spinning star sparkles around item — skipped in lite mode
    if(_skyHeavy) for(let sp=0;sp<6;sp++){
      const sa=sp*Math.PI/3+t2*2;
      const sr=22+Math.sin(t2*3+sp)*4;
      CX.globalAlpha=0.5+Math.sin(t2*4+sp)*0.4;
      CX.fillStyle=s.color||'#FFD700';
      CX.beginPath();CX.arc(sx+16+Math.cos(sa)*sr,sy+16+Math.sin(sa)*sr,2.5,0,Math.PI*2);CX.fill();
    }

    // Main icon — real badge art when this power has been illustrated
    // (POWER_ICONS), otherwise the original dark-circle + emoji fallback
    CX.globalAlpha=1;
    CX.shadowBlur=0;
    const pIcon = POWER_ICONS[s.type];
    if(pIcon && pIcon.complete && pIcon.naturalWidth>0){
      const iSize=54;   // iconos nuevos (assets/ui/poderes), más grandes para que se lean bien
      CX.drawImage(pIcon,0,0,pIcon.naturalWidth,pIcon.naturalHeight,sx+16-iSize/2,sy+16-iSize/2,iSize,iSize);
    } else {
      CX.fillStyle='rgba(0,0,10,0.75)';
      CX.beginPath();CX.arc(sx+16,sy+16,18,0,Math.PI*2);CX.fill();
      CX.strokeStyle=s.color||'#FFD700';CX.lineWidth=2.5;
      CX.beginPath();CX.arc(sx+16,sy+16,18,0,Math.PI*2);CX.stroke();
      CX.font='22px serif';CX.textAlign='center';
      CX.fillText(s.emoji||'⭐',sx+16,sy+22);
    }

    // === POWER NAME LABEL — epic banner below ===
    const labelY=sy+50;
    const fullDesc=s.desc||s.type.toUpperCase();
    // Split into 2 lines if too long
    const words=fullDesc.split(' ');
    let line1='',line2='';
    words.forEach(w=>{if((line1+w).length<=14)line1+=(line1?' ':'')+w;else line2+=(line2?' ':'')+w;});
    const fontSize=Math.max(7,Math.floor(W*.011));
    const lw2=Math.max(100,Math.max(line1.length,line2.length)*fontSize*.72);
    // Banner background
    CX.globalAlpha=0.92;
    CX.fillStyle='rgba(0,0,15,0.95)';
    const bannerH=line2?36:22;
    if(CX.roundRect)CX.roundRect(sx+16-lw2/2,labelY-12,lw2,bannerH,6);
    else CX.rect(sx+16-lw2/2,labelY-12,lw2,bannerH);
    CX.fill();
    // Colored border
    CX.strokeStyle=s.color||'#FFD700';CX.lineWidth=2;CX.stroke();
    // Emoji accent on banner left
    CX.font='13px serif';CX.textAlign='left';
    CX.globalAlpha=0.85;
    CX.fillText(s.emoji||'⭐',sx+16-lw2/2+4,labelY+4);
    // Power name text
    CX.globalAlpha=1;
    CX.shadowColor=s.color||'#FFD700';CX.shadowBlur=_skyHeavy?8:0;
    CX.fillStyle='#FFFFFF';
    CX.font=`${fontSize}px NJ Display,system-ui,sans-serif`;
    CX.textAlign='center';
    CX.fillText(line1,sx+16+6,labelY+4);
    if(line2){
      CX.fillStyle=s.color||'#FFD700';
      CX.fillText(line2,sx+16+6,labelY+18);
    }
    CX.shadowBlur=0;

    // Vertical trailing light beam — skipped in lite mode (a tall gradient
    // fill per item adds up fast with several items on screen)
    if(_skyHeavy){
      CX.globalAlpha=0.15+pulse*0.1;
      const beam=CX.createLinearGradient(sx+16,0,sx+16,sy);
      beam.addColorStop(0,'rgba(0,0,0,0)');
      beam.addColorStop(1,s.color||'rgba(255,215,0,1)');
      CX.fillStyle=beam;
      CX.fillRect(sx+14,0,4,sy);
    }

    CX.restore();
  });
}

// ── PAUSE SYSTEM ──
function togglePause(){
  if(!GS.running&&!_paused)return;
  _paused=!_paused;
  const ov=document.getElementById('pauseOverlay');
  if(_paused){
    ov.classList.add('on');
    if(RAF){cancelAnimationFrame(RAF);RAF=null;}
    bgStop();
  } else {
    ov.classList.remove('on');
    startLoop();
    bgPlay();
  }
}

// ── MAIN LOOP ──
let RAF=null,lastT=0;
// Starting the main loop from outside loop() itself (pause→resume, level
// banner dismissed) used to just call requestAnimationFrame(loop) with no
// check — if it ever got called twice (e.g. a keypress and a click both
// dismissing the banner), two independent loops ran at once, doubling the
// update+render work every frame. This cancels any pending frame first so
// there is only ever one chain.
function startLoop(){
  if(RAF){ cancelAnimationFrame(RAF); RAF=null; }
  lastT=performance.now();
  RAF=requestAnimationFrame(loop);
}
// ── PERFORMANCE BUDGET ──
// Adaptively skip shadow effects on slow devices — checked every 20 frames
// (was 60) with a short 8-sample window (was 30), so this reacts within
// roughly 2-3 seconds of a real slowdown instead of the ~30s it used to
// take, which was slow enough that a short-lived power could tank the
// frame rate and be over again before this ever kicked in.
let _fpsHistory=[], _avgFPS=60, _perfMode='normal'; // 'normal'|'lite'
function _updatePerfMode(fps){
  if(window.NinjaCalidad){ _perfMode=window.NinjaCalidad.nivel==='baja'?'lite':'normal'; _avgFPS=fps; return; }   // engine/core/calidad.js
  _fpsHistory.push(fps);
  if(_fpsHistory.length>8)_fpsHistory.shift();
  _avgFPS=_fpsHistory.reduce((a,b)=>a+b,0)/_fpsHistory.length;
  if(_avgFPS < 40) _perfMode='lite';
  else if(_avgFPS > 52) _perfMode='normal';
}

// ── Interpolación de dibujo (engine/core/interpolacion.js) ──
const _NI=window.NinjaInterp?window.NinjaInterp.crear():null;
/** @type {any[]} */
const _interpLista=[];
let _camPrev=/** @type {number|undefined} */(undefined);
function _interpObjetos(){
  const L=_interpLista; L.length=0; L.push(P);
  for(const arr of [enemies,bullets,bossBullets,movingPlatforms]) for(let i=0;i<arr.length;i++) L.push(arr[i]);
  return L;
}
function _interpMarcar(){ if(!_NI)return; _NI.marcar(_interpObjetos()); _camPrev=camX; }
function _interpDibujar(alpha){
  if(!_NI){ render(); return; }
  _NI.aplicar(_interpObjetos(),alpha);
  const real=camX; camX=_NI.esc(_camPrev,real,alpha);
  try{ render(); }finally{ camX=real; _NI.restaurar(); }   // la física nunca ve valores interpolados
}

// Contadores del bucle principal, declarados aquí para que TypeScript conozca estas propiedades (0 y undefined se comportan igual en el código).
loop._acc=0; loop._tick=0; loop._lastTs=0; loop._errCount=0;
function loop(ts){
  if(!GS.running||_paused)return;
  RAF=requestAnimationFrame(loop);
  // Tight dt cap: never > 2.5 frames to prevent tunnelling on lag spikes
  // Also floor at 0.1 to skip frozen frames
  const rawDt=(ts-lastT)/16.67;
  const dt=rawDt<0.05?1:Math.min(rawDt,2.5);
  lastT=ts;
  // PASO FIJO: la física se calcula SIEMPRE en pasos de 1/60 s. Antes se escalaba con el tiempo real del
  // cuadro, y en celulares de 90/120 Hz (o con lag) la fricción, la inmunidad, los saltos y las colisiones
  // se comportaban distinto, dando sensación de "volar". Ahora es idéntico en todos los dispositivos.
  let _stepDt=(rawDt>0&&rawDt<6)?rawDt:1;
  if(Math.abs(_stepDt-1)<0.2)_stepDt=1;          // anula el jitter típico de 60 Hz
  loop._acc=Math.min((loop._acc||0)+Math.min(_stepDt,3),3.5);

  // Track FPS every 60 frames
  if(!loop._tick)loop._tick=0;
  loop._tick++;
  if(loop._tick%20===0){
    const fps=Math.min(120,1000/(ts-(loop._lastTs||ts-16)));
    _updatePerfMode(fps);
  }
  loop._lastTs=ts;

  applyShake();
  if(_gdMode || (curLV()&&curLV().gdMode&&GS.running)){
    gdUpdate(dt);
    gdRender();
    drawTurboTrail();
    drawXPBar();
    const gdBarFill=document.getElementById('gdBarFill');
    if(gdBarFill){
      const trackLen=curLV().qs*5*200;
      const pct=Math.min(100,(_gdScrollX/trackLen)*100);
      gdBarFill.style.width=pct+'%';
    }
    document.getElementById('gdBar').classList.add('on');
  } else {
    document.getElementById('gdBar').classList.remove('on');
    // SAFETY NET: any single bad frame (e.g. a power-up edge case) is caught
    // here so it never permanently freezes the whole game — it just skips
    // that frame and keeps going, and logs the error for debugging.
    try{
      let _n=0;
      // Pantallas de ≥ 90 Hz: se dibuja en CADA cuadro con la posición intermedia entre el paso anterior y el actual (la física no cambia).
      // En 60 Hz (o con calidad baja, o ?interp=0) todo sigue exactamente como antes.
      const _ip=!!(window.NinjaInterp&&window.NinjaCalidad&&window.NinjaCalidad.interp());
      while(loop._acc>=0.999&&_n<3){ if(_ip)_interpMarcar(); update(1); loop._acc-=1; _n++; }
      if(_ip) _interpDibujar(loop._acc);
      else if(_n>0) render();
    }catch(err){
      if(!loop._errCount)loop._errCount=0;
      loop._errCount++;
      console.error('[NINJA MULTIPLICACIÓN] frame error (recovered):',err);
      try{ render(); }catch(e2){ /* even render failed — still keep looping */ }
    }
  }
  // Refresh power pills every 45 frames (less DOM pressure)
  if(loop._tick%45===0) _updPowerPills();
}

function update(dt){
  if(!P.alive)return;
  // Death transition — the screen keeps rendering (see gameOver()) but
  // gameplay itself is frozen except a simple settle-with-gravity so the
  // player doesn't look stuck mid-air; nothing else updates (no more
  // enemy AI, spawns, input, or damage) while this plays out.
  if(GS.dying){
    P.vx*=0.9;
    P.vy=Math.min(P.vy+GRAV*dt,18);
    P.y=Math.min(P.y+P.vy*dt, groundY()-P.h);
    P.anim+=dt;
    return;
  }
  P.iframes=Math.max(0,P.iframes-1); P.anim+=dt;
  _attackCooldown=Math.max(0,_attackCooldown-1);
  _spreadCooldown=Math.max(0,_spreadCooldown-1);
  P._meleeT=Math.max(0,(P._meleeT||0)-1);
  P._kunaiT=Math.max(0,(P._kunaiT||0)-1);
  P._specialT=Math.max(0,(P._specialT||0)-1);
  if(deathAnims.length) deathAnims.forEach(d=>d.t+=dt);
  deathAnims=deathAnims.filter(d=>d.t<44);
  // Spike-trap damage (Area 1) — touching one hurts like any other hazard.
  // Must actually be down at the spike's own ground height, not just "on some
  // surface" — otherwise standing on a floating platform far above a spike
  // (same x range, totally different height) wrongly counted as touching it.
  if(areaSpikes.length && P.iframes<=0 && P.onGround && !P.starOn && !P.ghostOn && !P.shieldOn){
    const px1=P.x+8, px2=P.x+P.w-8;
    for(const sp of areaSpikes){
      const spikeGY=groundYAt(sp.x);
      if(px2>sp.x && px1<sp.x+sp.w && Math.abs((P.y+P.h)-spikeGY)<22){
        GS.lives--; GS.streak=0; P.iframes=100; flashRed(); screenShake(6,220); SFX.wrong();
        P.vx=(P.x+P.w/2<sp.x+sp.w/2?-1:1)*6; P.vy=-6;
        spawnPfx(P.x-camX+P.w/2,P.y+P.h*.7,'#FF3344',12);
        spawnTfx(P.x-camX-20,P.y-34,'🔺 ¡Trampa!','#FF4466','clamp(9px,1.8vw,12px)');
        updHUD();
        if(GS.lives<=0){gameOver();}
        break;
      }
    }
  }
  // Mega shoot timer
  if(P.megaShoot){P.megaTimer-=dt;if(P.megaTimer<=0){P.megaShoot=false;spawnTfx(P.x-camX,P.y-40,'💫 Mega terminado','#888','clamp(9px,1.8vw,13px)');}}
  // Star power timer
  if(P.starOn){P.starTimer-=dt;if(P.starTimer<=0)P.starOn=false;}
  // Speed boost timer
  if(P.speedBoost){P.speedTimer-=dt;if(P.speedTimer<=0){P.speedBoost=false;P.spd=P._baseSpd;}}
  // Shield
  if(P.shieldOn){P.shieldTimer-=dt;if(P.shieldTimer<=0){P.shieldOn=false;spawnTfx(P.x-camX,P.y-30,'🛡️ Escudo roto','#888','clamp(9px,1.8vw,13px)');}}
  // Ghost
  if(P.ghostOn){P.ghostTimer-=dt;if(P.ghostTimer<=0){P.ghostOn=false;spawnTfx(P.x-camX,P.y-30,'👻 Fin fantasma','#888','clamp(9px,1.8vw,13px)');}}
  // Super jump
  if(P.superJump){P.superJumpTimer-=dt;if(P.superJumpTimer<=0){P.superJump=false;}}
  // Dash
  if(P.dashOn){P.dashTimer-=dt;if(P.dashTimer<=0){P.dashOn=false;P.spd=P._baseSpd;spawnTfx(P.x-camX,P.y-30,'💨 Dash fin','#888','clamp(9px,1.8vw,13px)');}}
  // Low gravity
  if(P.lowGrav){P.lowGravTimer-=dt;if(P.lowGravTimer<=0){P.lowGrav=false;spawnTfx(P.x-camX,P.y-30,'🚀 Gravedad normal','#888','clamp(9px,1.8vw,13px)');}}
  // Fire Aura — kills enemies nearby each tick
  if(P.auraOn){
    P.auraTimer-=dt;
    if(P.auraTimer<=0){P.auraOn=false;spawnTfx(P.x-camX,P.y-30,'🔥 Aura apagada','#888','clamp(9px,1.8vw,13px)');}
    else if(Math.floor(P.auraTimer)%12===0){
      const pCX=P.x-camX;
      enemies.forEach(e=>{
        if(!e.alive||e.beingQ||GS.allQsDone)return;
        const esx=e.x-camX;
        if(Math.abs(esx-pCX)<90&&Math.abs(e.y-P.y)<60){
          killEnemy(e,esx+e.w/2,e.y);
          GS.correct++;GS.streak++;
          const auraPts=P.crownOn?240:120;
          GS.score+=auraPts;GS.totalScore+=auraPts;
          awardXP(40);
          spawnTfx(esx,e.y-30,'🔥+'+auraPts,'#FF4400','clamp(10px,2vw,14px)');
          if(!GS.allQsDone){ GS.qIdx++; }
          updHUD();checkWin();
        }
      });
    }
  }
  // Crown — double points (handled at score award time via P.crownOn)
  if(P.crownOn){P.crownTimer-=dt;if(P.crownTimer<=0){P.crownOn=false;spawnTfx(P.x-camX,P.y-30,'👑 Corona fin','#888','clamp(9px,1.8vw,13px)');}}
  // Bounce bullets timer
  if(P.bounceBullets){P.bounceBulletsTimer-=dt;if(P.bounceBulletsTimer<=0){P.bounceBullets=false;}}
  // MAGNET — attract nearby coins automatically
  if(P.magnetOn){
    P.magnetTimer-=dt;
    if(P.magnetTimer<=0){P.magnetOn=false;spawnTfx(P.x-camX,P.y-30,'🧲 Imán fin','#888','clamp(9px,1.8vw,13px)');}
    else {
      const px2=P.x, py2=P.y;
      coins.forEach(c=>{
        if(c.taken)return;
        const dx2=px2+P.w/2-(c.x+c.w/2);
        const dy2=py2+P.h/2-(c.y+c.h/2);
        const dist2=Math.sqrt(dx2*dx2+dy2*dy2);
        if(dist2<280){
          const speed2=Math.min(8, 280/dist2*2);
          c.x+=dx2/dist2*speed2*dt;
          c.y+=dy2/dist2*speed2*dt;
        }
      });
    }
  }
  // CLONE — fires in both directions when attacking
  if(P.cloneOn){P.cloneTimer-=dt;if(P.cloneTimer<=0){P.cloneOn=false;spawnTfx(P.x-camX,P.y-30,'🔵 Doble fin','#888','clamp(9px,1.8vw,13px)');}}
  // GUN — rapid fire mode with short cooldown override
  if(P.gunOn){
    P.gunTimer-=dt;
    if(P.gunTimer<=0||P.gunAmmo<=0){
      P.gunOn=false; P.gunAmmo=0;
      spawnTfx(P.x-camX,P.y-30,'🔫 Sin munición','#888','clamp(9px,1.8vw,13px)');
    } else {
      // Auto-fire: gun fires automatically every 8 frames (vs normal 18)
      if(_attackCooldown<=0 && !AQ && GS.running && !_paused){
        _attackCooldown=8; // much faster than normal 18
        const px3=P.x+P.w/2, py3=P.y+P.h/2;
        let nearest2=null, nearD2=9999;
        enemies.forEach(e=>{
          if(!e.alive||e.beingQ)return;
          const d=Math.hypot((e.x+e.w/2)-px3,(e.y+e.h/2)-py3);
          if(d<180&&d<nearD2){nearD2=d;nearest2=e;}
        });
        if(nearest2){ openQ(nearest2); P.gunAmmo--; }
        else { spawnGunBullet(); P.gunAmmo--; }
      }
    }
  }
  // ROCKET — update trail and keep low grav + speed active
  if(P.rocketOn){
    P.rocketTimer-=dt;
    if(P.rocketTimer<=0){
      P.rocketOn=false;
      if(!P.speedBoost) P.spd=P._baseSpd;
      spawnTfx(P.x-camX,P.y-30,'🚀 Cohete apagado','#888','clamp(9px,1.8vw,13px)');
    } else {
      // Same shared, capped trail as turbo — this was pushing straight into
      // _turboTrail with no length check at all (70% chance per frame for
      // up to 15s), which is what actually froze the browser.
      if(_turboTrail.length < MAX_TURBO_TRAIL && Math.random()<0.7){
        _turboTrail.push({x:P.x+P.w/2-camX, y:P.y+P.h,
          life:1, r:5+Math.random()*5,
          vx:(Math.random()-0.5)*2.5, vy:1+Math.random()*2,
          hue: Math.floor(Math.random()*60+270)});
      }
    }
  }
  // DUAL SHOT — auto-fires forward AND backward every 10 frames
  if(P.dualShot){
    P.dualShotTimer-=dt;
    if(P.dualShotTimer<=0){
      P.dualShot=false;
      spawnTfx(P.x-camX,P.y-30,'🔁 Dual fin','#888','clamp(9px,1.8vw,13px)');
    } else if(_attackCooldown<=0&&!AQ&&GS.running&&!_paused){
      _attackCooldown=10;
      // Fire forward toward nearest enemy
      let nearest=null,nearD=9999;
      enemies.forEach(e=>{if(!e.alive||e.beingQ)return;const d=Math.hypot((e.x-camX+e.w/2)-(P.x-camX+P.w/2),(e.y+e.h/2)-(P.y+P.h/2));if(d<220&&d<nearD){nearD=d;nearest=e;}});
      if(nearest){openQ(nearest);}
      else{
        // Dual bullets: forward + backward simultaneously
        const bx=P.x+P.w/2,by=P.y+P.h*.4;
        pushBullet({x:bx,y:by,vx:10,vy:-1,r:7,life:1,bounces:0,maxBounces:1,trail:[],style:'rainbow',spawnTime:Date.now()});
        pushBullet({x:bx,y:by,vx:-10,vy:-1,r:7,life:1,bounces:0,maxBounces:1,trail:[],style:'rainbow',spawnTime:Date.now()});
        // Also orbiting sparkles
        if(Math.random()<0.4) spawnPfx(P.x-camX+P.w/2,P.y+P.h/2,'#FF44FF',3);
      }
    }
  }
  // TIME FREEZE — visual clock-stopped effect (enemies already frozen via _frozen)
  if(P.timeFreeze){
    P.timeFreezeTimer-=dt;
    if(P.timeFreezeTimer<=0){
      P.timeFreeze=false;
      spawnTfx(P.x-camX,P.y-30,'⏱️ Tiempo normal','#888','clamp(9px,1.8vw,13px)');
    }
  }
  // RAINBOW STORM — fires bullets in 8 directions every 6 frames
  if(P.rainbowStorm){
    P.rainbowStormTimer-=dt;
    P.rainbowStormTick-=dt;
    if(P.rainbowStormTimer<=0){
      P.rainbowStorm=false;
      spawnTfx(P.x-camX,P.y-30,'🌈 Tormenta fin','#888','clamp(9px,1.8vw,13px)');
    } else if(P.rainbowStormTick<=0){
      P.rainbowStormTick=14;                    // was 6 — far fewer volleys
      const bx=P.x+P.w/2, by=P.y+P.h*.4;
      // 4 directions per volley instead of 8, and only if there is headroom
      const base=(Date.now()*0.05)%90;
      const hues=[base,base+90,base+180,base+270];
      hues.forEach(deg=>{
        if(bullets.length>=MAX_BULLETS-4)return;  // never flood the array
        const rad=deg*Math.PI/180;
        const spd=9+Math.random()*3;
        pushBullet({x:bx,y:by,vx:Math.cos(rad)*spd,vy:Math.sin(rad)*spd,r:6,life:1,bounces:0,maxBounces:0,trail:[],style:'rainbow',spawnTime:Date.now()});
      });
      if(fxHeavy()&&Math.random()<0.3) spawnPfx(P.x-camX+P.w/2,P.y+P.h/2,`hsl(${Math.random()*360|0},100%,65%)`,4);
    }
  }
  // SUPERJUMP 3X — handled in jump force (uses P.superJump flag already, 3x is set in doJump via superJump3x)
  if(P.superjump3x){
    P.superjump3xTimer-=dt;
    if(P.superjump3xTimer<=0){
      P.superjump3x=false; P.superJump=false;
      spawnTfx(P.x-camX,P.y-30,'🦘 Salto x3 fin','#888','clamp(9px,1.8vw,13px)');
    }
  }
  // BERSERKER — uses P.starOn so enemies are killed on touch, visual red aura
  if(P.berserker){
    P.berserkerTimer-=dt;
    if(P.berserkerTimer<=0){
      P.berserker=false; P.starOn=false; P.starTimer=0;
      spawnTfx(P.x-camX,P.y-30,'💢 Berserker fin','#888','clamp(9px,1.8vw,13px)');
    }
  }
  // PHANTOM — ghost mode + glow, already handled via P.ghostOn
  if(P.phantom){
    P.phantomTimer-=dt;
    if(P.phantomTimer<=0){
      P.phantom=false; P.ghostOn=false;
      spawnTfx(P.x-camX,P.y-30,'🌀 Phantom fin','#888','clamp(9px,1.8vw,13px)');
    }
  }
  // LIGHTNING STORM — auto-zap all enemies every 20 frames
  if(P.lightningStorm){
    P.lightningStormTimer-=dt;
    P.lightningStormTick-=dt;
    if(P.lightningStormTimer<=0){
      P.lightningStorm=false;
      spawnTfx(P.x-camX,P.y-30,'⚡ Rayo fin','#888','clamp(9px,1.8vw,13px)');
    } else if(P.lightningStormTick<=0){
      P.lightningStormTick=20;
      enemies.forEach(e=>{
        if(!e.alive||e.beingQ||GS.allQsDone)return;
        const esx=e.x-camX;
        if(esx>-100&&esx<W+100){
          // Draw lightning bolt from player to enemy
          const ex2=esx+e.w/2, ey2=e.y+e.h/2;
          const px2=P.x-camX+P.w/2, py2=P.y+P.h/2;
          // Zap sound
          tone(1200,'sawtooth',.03,.12,0);
          // Visual: spawn yellow particles along path
          for(let li=0;li<5;li++){
            const lx=px2+(ex2-px2)*(li/4);
            const ly=py2+(ey2-py2)*(li/4);
            spawnPfx(lx,ly,'#FFFF00',2);
          }
          spawnPfx(ex2,ey2,'#AADDFF',6);
          // Open question or kill
          if(!AQ){
            killEnemy(e,ex2,ey2);
            GS.correct++;GS.streak++;
            const lsPts=P.crownOn?160:80;
            GS.score+=lsPts;GS.totalScore+=lsPts;
            awardXP(40);
            if(!GS.allQsDone)GS.qIdx++;
            spawnTfx(ex2,ey2-30,'⚡+'+lsPts,'#FFFF00','clamp(10px,2vw,14px)');
            updHUD();checkWin();
          }
        }
      });
    }
  }
  // MIRROR — auto-answer next question correctly
  if(P.mirrorOn){
    P.mirrorTimer-=dt;
    if(P.mirrorTimer<=0){
      P.mirrorOn=false;
      spawnTfx(P.x-camX,P.y-30,'🪞 Espejo fin','#888','clamp(9px,1.8vw,13px)');
    }
    // Auto-answer: schedule AT MOST ONE pending timer per open question.
    // This used to fire a fresh setTimeout every single frame the question
    // stayed open — with mirror lasting up to 12s, that could stack up
    // dozens of redundant DOM-querying timers all firing in the same
    // window, which is exactly what was stuttering the game.
    if(AQ&&curQ&&!_answerLocked&&!P._mirrorScheduled){
      P._mirrorScheduled=true;
      setTimeout(()=>{
        P._mirrorScheduled=false;
        if(AQ&&curQ&&!_answerLocked&&P.mirrorOn){
          const correctBtn=Array.from(document.querySelectorAll('.ans')).find(b=>+b.dataset.v===curQ.ans);
          if(correctBtn){
            spawnTfx(W/2-80,H*.32,'🪞 ¡ESPEJO ACTÚA!','#88DDFF','clamp(13px,2.5vw,19px)');
            P.mirrorOn=false; P.mirrorTimer=0;
            correctBtn.click();
          }
        }
      },600);
    }
    if(!AQ) P._mirrorScheduled=false; // question closed — allow scheduling for the next one
  }
  // GIANT — grow player, stomp enemies automatically
  if(P.giantOn){
    P.giantTimer-=dt;
    // Giant visual pulsing
    if(Math.floor(P.giantTimer)%30===0&&P.giantTimer>0){
      spawnPfx(P.x-camX+P.w/2,P.y+P.h,'#FF8800',3);
    }
    if(P.giantTimer<=0){
      P.giantOn=false; P.starOn=false; P.starTimer=0;
      P.w=P._baseW; P.h=P._baseH; // restore to real base size (not a hardcoded guess)
      spawnTfx(P.x-camX,P.y-30,'👊 Gigante fin','#888','clamp(9px,1.8vw,13px)');
    }
  }
  // TIMEWARP — enemies walk backward
  if(P.timewarpOn){
    P.timewarpTimer-=dt;
    if(P.timewarpTimer<=0){
      P.timewarpOn=false;
      enemies.forEach(e=>{if(e.alive&&e._timewarp){delete e._timewarp;e.vx*=-1;e.dir*=-1;}});
      spawnTfx(P.x-camX,P.y-30,'🕰️ Tiempo normal','#888','clamp(9px,1.8vw,13px)');
    }
  }
  updateTurbo(dt);
  // Freeze — defrost enemies
  enemies.forEach(e=>{
    if(e._frozen>0){e._frozen-=dt;if(e._frozen<=0){e.vx=e._frozenVx||e.vx||-0.5;delete e._frozen;delete e._frozenVx;}}
  });
  // Update sky falling items
  updateSkyItems(dt);

  // ── MOVING PLATFORMS ──
  movingPlatforms.forEach(pl=>{
    const prevY=pl.y, prevX=pl.x;
    if(pl.mvType==='elevator'){
      pl.y+=pl.speed*pl.dir*dt;
      if(pl.y<=pl.minY){pl.y=pl.minY;pl.dir=1;}
      else if(pl.y>=pl.maxY){pl.y=pl.maxY;pl.dir=-1;}
      // Carry player if standing on it
      if(P.onGround){
        const px2=P.x,py2=P.y;
        if(px2+P.w>pl.x&&px2<pl.x+pl.w&&Math.abs(py2+P.h-prevY)<8){
          P.y+=pl.y-prevY;
        }
      }
    } else if(pl.mvType==='horizontal'){
      pl.x+=pl.speed*pl.dir*dt;
      if(pl.x<=pl.minX){pl.x=pl.minX;pl.dir=1;}
      else if(pl.x>=pl.maxX){pl.x=pl.maxX;pl.dir=-1;}
      // Carry player
      if(P.onGround){
        const px2=P.x,py2=P.y;
        if(px2+P.w>prevX&&px2<prevX+pl.w&&Math.abs(py2+P.h-pl.y)<8){
          P.x+=pl.x-prevX;
        }
      }
    }
  });

  // MOVEMENT — biome-flavored: ice is slippery (keeps sliding once you
  // stop), jungle rewards holding a direction (swinging-through-vines
  // momentum) via quicker acceleration, everything else is the normal feel.
  const _bg=curLV().bg;
  const _accel = _bg==='jungle' ? 2.05 : 1.6;
  const _friction = _bg==='ice' ? 0.955 : 0.78;
  if(K['ArrowLeft']||K['KeyA']){P.vx=Math.max(P.vx-_accel*dt,-P.spd);P.facing=-1;}
  else if(K['ArrowRight']||K['KeyD']){P.vx=Math.min(P.vx+_accel*dt,P.spd);P.facing=1;}
  else{P.vx*=_friction; if(Math.abs(P.vx)<0.3)P.vx=0;}

  // CROUCH — ↓ while on ground makes Sakura squat (visual + reduced hitbox)
  const wantCrouch = (K['ArrowDown']||K['KeyS']) && P.onGround && !_skyZone;
  if(wantCrouch && !P.crouching){
    const fullH = P.giantOn ? 66 : P._baseH; // respect giant mode's current height
    P._preCrouchH = fullH;
    const delta = fullH - 22;
    P.crouching=true; P.h=22; P.y+=delta; // squat: reduce height
  } else if(!wantCrouch && P.crouching){
    const fullH = P._preCrouchH || P._baseH;
    const delta = fullH - 22;
    P.crouching=false; P.h=fullH; P.y-=delta; // stand back up to the correct base height
  }
  // Exit sky zone on down key (only when in sky zone)
  if(_skyZone&&(K['ArrowDown']||K['KeyS'])){_exitSkyZone();}

  // JUMP — with coyote time (8 frames) and jump buffer (10 frames)
  const jP=K['ArrowUp']||K[' ']||K['Space']||K['KeyW'];
  if(jP && !P._jWas) P.jumpBuffer = 10;
  if(P.jumpBuffer > 0) P.jumpBuffer -= dt;
  if(P.onGround) P.coyote = 8;
  else if(P.coyote > 0) P.coyote -= dt;
  // Jump fires if buffered input meets coyote window
  if(P.jumpBuffer > 0 && (P.onGround || P.coyote > 0)) {
    doJump(); P.jumpBuffer = 0; P.coyote = 0;
  }
  if(jP&&P.jumping&&P.jumpHeld>0&&P.vy<0){P.vy-=0.30*dt;P.jumpHeld-=dt;}
  if(!jP)P.jumpHeld=0;
  P._jWas=!!jP;

  // ATTACK — F = normal shot, X = spread triple shot (or Kage dual forward+back)
  const aP=K['KeyF']||K['ControlLeft']||K['ControlRight']||K['KeyZ'];
  const xP=K['KeyX'];
  if(aP&&!P._aWas){
    // Aim with ↑/↓ at the moment of firing — up arcs the throw skyward
    // (great for enemies on platforms above you), down only angles downward
    // while airborne (grounded down would just hit the floor at your feet).
    let pitch=0;
    if(K['ArrowUp']||K['KeyW']) pitch=-0.5;
    else if((K['ArrowDown']||K['KeyS'])&&!P.onGround) pitch=0.42;
    doAttack(false, pitch);
  }
  if(xP&&!P._xWas){
    if(GS.char==='kage'){
      // Kage: X fires BOTH forward AND backward simultaneously (her special ability)
      if(_spreadCooldown<=0){
        _spreadCooldown=30;
        const bRad=13;
        // Forward bullet
        const fwdSpd=13*P.facing;
        pushBullet({x:P.x+(P.facing>0?P.w+4:-(bRad+4)),y:P.y+P.h*.35,vx:fwdSpd,vy:-1.5,r:bRad,life:1,bounces:0,maxBounces:2,trail:[],style:'kunai',char:GS.char,spawnTime:Date.now(),active:true});
        // Backward bullet (opposite direction — Kage's unique trait)
        pushBullet({x:P.x+(P.facing>0?-(bRad+4):P.w+4),y:P.y+P.h*.35,vx:-fwdSpd,vy:-1.5,r:bRad,life:1,bounces:0,maxBounces:2,trail:[],style:'kunai',char:GS.char,spawnTime:Date.now(),active:true});
        SFX.combo();
        spawnTfx(P.x-camX,P.y-34,'✨ ⟵ DUAL ⟶','#FF88BB','clamp(11px,2.2vw,16px)');
        spawnPfx(P.x-camX+P.w/2,P.y+P.h/2,'#FF88BB',6);
        spawnPfx(P.x-camX+P.w/2,P.y+P.h/2,'#FFAADD',4);
      }
    } else {
      doAttack(true); // triple spread for Sakura/others
    }
  }
  P._aWas=!!(aP);
  P._xWas=!!(xP);

  // MELEE — C = close-range sword slash (separate from F/X ranged attacks)
  const cP=K['KeyC'];
  if(cP&&!P._cWas)doMelee();
  P._cWas=!!cP;
  // Ease squash/stretch back to normal (1,1) — quick snap-back gives it a
  // springy, cartoon-like feel rather than a linear/robotic return.
  if(P._squashY===undefined){P._squashY=1;P._squashX=1;}
  P._squashY += (1-P._squashY)*Math.min(1,0.3*dt);
  P._squashX += (1-P._squashX)*Math.min(1,0.3*dt);

  // GRAVITY + move — low gravity power changes gravity constant; the
  // water level is floatier on top of that (jumps hang a bit longer,
  // falls are gentler), same trick used for the lowGrav power
  const _bgGravMul = _bg==='water' ? 0.8 : 1.0;
  const gravMul = (P.lowGrav ? 0.28 : 1.0) * _bgGravMul;
  P.vy=Math.min(P.vy+GRAV*gravMul*dt, P.lowGrav?8:(_bg==='water'?15:18));
  // Ascend-speed ceiling — tiered by jump state so it never clips a normal
  // jump (base jumpForce goes up to -13.5) and so the super-jump powers
  // actually feel different from each other instead of all being clamped
  // down to the same value.
  let maxAscend = -14.5;                 // headroom above the tallest base jump (Luigi -13.5)
  if(P.superjump3x)      maxAscend = -27; // dramatic triple jump
  else if(P.superJump)   maxAscend = -19; // moderate super jump
  if(P.lowGrav)           maxAscend = Math.min(maxAscend,-18); // low-gravity float
  P.vy=Math.max(P.vy, maxAscend);
  P.x+=P.vx*dt; P.y+=P.vy*dt;
  P.x=Math.max(0,Math.min(P.x,WORLD_W-P.w));

  // PLATFORMS
  const wasOnGround = P.onGround;
  const fallSpeedAtLanding = P.vy;
  P.onGround=false;
  platforms.forEach(pl=>{
    // Skip sky portal collision (it's a trigger, not solid)
    // Skip sky portal from solid collision (it's just a visual trigger zone)
    if(pl.isSkyPortal)return;
    // Sky zone platforms only solid when in sky zone
    if(pl.isSkyZone && !_skyZone)return;
    const px2=P.x,py2=P.y;
    if(px2+P.w<=pl.x||px2>=pl.x+pl.w||py2+P.h<=pl.y||py2>=pl.y+pl.h)return;
    const oT=(py2+P.h)-pl.y, oB=(pl.y+pl.h)-py2;
    const oL=(px2+P.w)-pl.x, oR=(pl.x+pl.w)-px2;
    // Landing on top always takes priority over side/ceiling resolution — this
    // stops the player from getting "bumped" sideways off a platform when
    // landing near its edge (a classic min-overlap-axis collision bug).
    if(P.vy>=0 && py2+P.h-P.vy*dt<=pl.y+8){
      P.y=pl.y-P.h;P.vy=0;P.onGround=true;P.jumping=false;
    } else {
      const m=Math.min(oT,oB,oL,oR);
      if(m===oB&&P.vy<0){P.y=pl.y+pl.h;P.vy=1;}
      else if(m===oL&&P.vx>0){P.x=pl.x-P.w;P.vx=0;}
      else if(m===oR&&P.vx<0){P.x=pl.x+pl.w;P.vx=0;}
    }
  });
  if(!wasOnGround && P.onGround){
    // Landing squash — proportional to how fast we were falling, so a small
    // hop barely squashes but a big fall lands with real weight/impact.
    const impact=Math.min(1,fallSpeedAtLanding/14);
    P._squashY=1-0.34*impact; P._squashX=1+0.28*impact;
    // Dust kicks up on every landing now (not just hard falls) — even a
    // small hop gets a couple of puffs, a big fall kicks up a real cloud.
    if(impact>0.12){
      const puffN=Math.round(2+impact*6);
      spawnPfx(P.x-camX+P.w*0.28, P.y+P.h, '#DDDDDD', Math.round(puffN*0.5));
      spawnPfx(P.x-camX+P.w*0.72, P.y+P.h, '#DDDDDD', Math.round(puffN*0.5));
      // Prairie gets its own themed leaf/dust puff (real art) on firmer landings
      if(impact>0.3 && curLV().bg==='prairie') spawnLeafBurst(P.x-camX+P.w*0.5, P.y+P.h);
    }
    if(impact>0.55){ SFX.land(); }
  }

  // Mid-level checkpoint — quietly remembers the furthest solid ground the
  // player has safely stood on, so a fall death respawns you close to
  // where you were instead of back at the start of the whole level.
  if(P.onGround && !_skyZone && P.x > (GS._checkpointX||120)){
    GS._checkpointX = P.x;
  }

  // Fire this level's random surprise event, if it rolled one, once the
  // player reaches the (randomly chosen) trigger point
  if(GS._surpriseType && !GS._surpriseFired && !GS.allQsDone){
    const qsNow=curLV().qs||10;
    if(GS.qIdx >= Math.floor(qsNow*GS._surpriseTriggerFrac)){
      GS._surpriseFired=true;
      triggerSurpriseEvent(GS._surpriseType);
    }
  }

  checkStomp();

  // Ceiling clamp — player cannot exit top of screen (more relaxed in sky zone)
  const ceilY = _skyZone ? 40 : 30;
  if(P.y < ceilY){ P.y = ceilY; if(P.vy < 0) P.vy = 0; }

  // Fall death — in sky zone just exit back to ground with no life penalty
  if(P.y > H + 80){
    if(_skyZone){ _exitSkyZone(); return; }
    GS.lives--; flashRed(); screenShake(5,200); SFX.wrong();
    spawnPfx(P.x-camX+P.w/2, H-20, '#FF3344', 10);
    // Respawn at the last mid-level checkpoint instead of the very start of
    // the level — losing a life should sting, but re-walking the whole
    // level from zero every single time is what made retries feel stale.
    P.x=GS._checkpointX||120; P.y=groundY()-P.h-2; P.vx=0;P.vy=0;P.iframes=120;
    camX = Math.max(0, Math.min(P.x - W * 0.3, WORLD_W - W));
    updHUD(); if(GS.lives<=0){gameOver();return;}
  }

  // Camera — smooth with slight look-ahead in movement direction
  const lookAhead = P.vx * 14;
  const tc = P.x - W * 0.30 + lookAhead;
  const camSpeed = P.onGround ? 0.10 : 0.07; // slower in air = more floaty feel
  camX += (tc - camX) * camSpeed * dt;
  camX = Math.max(0, Math.min(camX, WORLD_W - W));

  // ENEMIES
  enemies.forEach(e=>{
    if(!e.alive)return;
    if(AQ)return;   // pregunta abierta: ningún enemigo se mueve, anima ni aparece
    e.anim+=dt; e.iframes=Math.max(0,(e.iframes||0)-1);
    e.hitFlash=Math.max(0,(e.hitFlash||0)-dt);
    // Slide-in entrance animation from right edge
    if(e.slideIn > 0){ e.slideIn = Math.max(0, e.slideIn - 0.05*dt); }
    if(e.spawnGlow > 0){ e.spawnGlow = Math.max(0, e.spawnGlow - 0.04*dt); }
    if(!e.beingQ){
      // Soft steering toward player — but HOW an enemy steers depends on its
      // archetype, assigned once at spawn, so behavior stays consistent and
      // readable instead of flickering frame to frame.
      const pWorldX = P.x;
      const toDirX = pWorldX - e.x;
      const dist = Math.abs(toDirX);
      const baseSpd = (Math.abs(e.vx) || 0.55*(e.archSpd||1));
      let desiredVx;
      if(e.archetype === 'skittish'){
        // Hysteresis so it doesn't jitter right at the threshold: darts away
        // once the player gets close, then commits to a fresh charge once
        // the player backs off (or it's been retreating a little while).
        if(!e.retreating && dist < 85) e.retreating = true;
        else if(e.retreating && (dist > 150 || (e._retreatT=(e._retreatT||0)+dt) > 70)) { e.retreating = false; e._retreatT = 0; }
        desiredVx = (toDirX > 0 ? 1 : -1) * baseSpd * (e.retreating ? -1.3 : 1);
      } else {
        // normal & fast: straightforward chase, fast just moves quicker
        desiredVx = (toDirX > 0 ? 1 : -1) * baseSpd;
      }
      // Smoothly steer toward the desired direction but don't snap instantly
      e.vx += (desiredVx - e.vx) * 0.04 * dt;
      e.dir = e.vx > 0 ? 1 : -1;
      e.x += e.vx * dt;
      if(e.x < 50) { e.x = 50; e.vx = Math.abs(e.vx); e.dir = 1; }
      if(e.x > WORLD_W - 80) { e.x = WORLD_W - 80; e.vx = -Math.abs(e.vx); e.dir = -1; }
      // Track local terrain height as the enemy crosses Area 1's raised mesas,
      // instead of a fixed spawn-time value (which would leave it floating or
      // half-sunk once it walks onto/off a mesa).
      e.groundY = groundYAt(e.x + e.w/2) - e.h;
      e.y = Math.min(e.y + 2.5 * dt, e.groundY);
    }
    if(!e.beingQ&&P.iframes===0&&!AQ&&e.iframes===0){
      const esx=e.x-camX;
      const xO=P.x-camX<esx+e.w&&P.x-camX+P.w>esx;
      const yO=P.y<e.y+e.h&&P.y+P.h>e.y+6;
      if(xO&&yO){
        if(P.starOn){
          // STAR POWER: kill enemy instantly — guard against re-entry
          if(e.alive){ // double-check still alive (another kill may have just processed it)
            killEnemy(e, esx+e.w/2, e.y);
            GS.correct++; GS.streak++;
            const starPts=P.crownOn?300:150;
            GS.score+=starPts; GS.totalScore+=starPts;
            awardXP(60);
            spawnTfx(esx,e.y-40,'⭐ +'+starPts,'#FFD700','clamp(13px,2.5vw,19px)');
            SFX.correct(); screenShake(4,180);
            if(!GS.allQsDone){ GS.qIdx++; }
            updHUD(); checkWin();
          }
        } else if(P.ghostOn||P.shieldOn){
          // Ghost/Shield: bounce off enemy harmlessly — give player iframes to prevent loop
          P.vx=-P.facing*4; P.vy=-3; P.iframes=40; e.iframes=40;
          if(P.shieldOn) spawnPfx(esx+e.w/2,e.y,'#88FF88',8);
        } else {
          GS.lives--;GS.streak=0;SFX.wrong();flashRed();
          P.vx=-P.facing*6;P.vy=-4;P.iframes=100;e.iframes=60; screenShake(6,280);
          spawnTfx(P.x-camX,P.y-30,'💔','#FF2244','clamp(18px,3.5vw,26px)');
          updHUD(); if(GS.lives<=0){gameOver();return;}
        }
      }
    }
  });

  // ── SKY ZONE PORTAL CHECK ──
  if(!_skyZone){
    let nearPortal=false;
    platforms.forEach(pl=>{
      if(!pl.isSkyPortal||!pl.portalActive)return;
      const distX=Math.abs((P.x+P.w/2)-(pl.x+pl.w/2));
      if(distX<90&&P.onGround){
        nearPortal=true;
        _skyZoneNear=true;
        // Enter on UP key press
        if(K['ArrowUp']||K['KeyW']||K['Space']){
          _enterSkyZone(pl.x+pl.w/2);
        }
      }
    });
    if(!nearPortal) _skyZoneNear=false;
  } else {
    _skyZoneNear=false;
    _skyZoneTimer-=dt;
    const skyBottom = Math.floor(H * 0.82); // below the low platforms (which are at 60%)
    if(_skyZoneTimer<=0 || P.y > skyBottom){
      _exitSkyZone();
    }
  }

  // COINS
  coins.forEach(c=>{
    if(c.taken)return; c.t+=0.06*dt;
    if(c.isSkyZone && !_skyZone)return; // can't collect sky zone coins from ground
    const csx=c.x-camX, csy=c.y+Math.sin(c.t)*6;
    if(P.x-camX<csx+c.w&&P.x-camX+P.w>csx&&P.y<csy+c.h&&P.y+P.h>csy){
      c.taken=true; SFX.coin();
      const pts = c.secret ? 300 : (c.isHighCoin ? 150 : 50);
      GS.score+=pts; GS.totalScore+=pts;
      awardXP(c.secret ? 150 : (c.isHighCoin ? 80 : 30));
      if(c.secret){
        spawnTfx(csx, csy-28, '✨ ¡MONEDA SECRETA!', '#FFD700', 'clamp(12px,2.4vw,18px)');
        spawnPfx(csx, csy, '#FFD700', 18); confetti(16); screenShake(3,150);
      }
      spawnTfx(csx, csy-18, `+${pts}`, c.isHighCoin?'#FFD700':'#FFEE88','clamp(9px,1.8vw,14px)');
      updHUD();
    }
  });

  // ── SKY STARS — collectible stars in sky zone ──
  if(_skyZone && window._skyStars){
    window._skyStars.forEach(s=>{
      if(s.taken)return;
      s.t+=0.05*dt;
      const sw=28, sh=28;
      const sx=s.wx-camX, sy=s.wy+Math.sin(s.t)*5;
      // Collision with player (generous hitbox)
      if(P.x-camX < sx+sw && P.x-camX+P.w > sx && P.y < sy+sh && P.y+P.h > sy){
        s.taken=true;
        GS.score+=s.pts; GS.totalScore+=s.pts;
        awardXP(s.xpVal);
        SFX.correct();
        spawnTfx(sx, sy-22, `⭐ +${s.pts}`, s.isHigh?'#FFD700':'#FFEE55','clamp(11px,2.2vw,16px)');
        spawnPfx(sx+14, sy+14, '#FFD700', 12);
        updHUD();
        confetti(s.isHigh?18:10);
      }
    });
  }
  const GYf=groundY();
  for(let i=bullets.length-1;i>=0;i--){
    const b=bullets[i];
    b.vy+=0.45*dt;
    b.x+=b.vx*dt; b.y+=b.vy*dt;
    b.life-=0.003*dt;
    if(b.trail.length<MAX_TRAIL&&Math.random()<0.6)b.trail.push({wx:b.x,y:b.y,life:1,r:b.r*.7});
    b.trail=b.trail.filter(t=>{ t.life-=0.07*dt; return t.life>0; });
    if(b.trail.length>MAX_TRAIL)b.trail.splice(0,b.trail.length-MAX_TRAIL);
    // Bounce on ground
    if(b.y+b.r>=GYf&&b.bounces<b.maxBounces){
      b.vy=-Math.abs(b.vy)*0.65; b.y=GYf-b.r; b.bounces++;
      spawnPfx(b.x-camX,GYf,'#FF4400',3);
    }
    if(b.life<=0||b.x<camX-300||b.x>camX+W+300||(b.bounces>=b.maxBounces&&b.y>GYf+30)){
      bullets.splice(i,1); continue;
    }
    // Hit enemy — check all, splice only once
    let hitIdx=-1;
    for(let j=0;j<enemies.length;j++){
      const e=enemies[j];
      if(!e.alive||e.beingQ)continue;
      const bsx=b.x-camX, esx=e.x-camX;
      if(bsx+b.r>esx&&bsx-b.r<esx+e.w&&b.y+b.r>e.y&&b.y-b.r<e.y+e.h){
        hitIdx=j; break;
      }
    }
    if(hitIdx>=0){
      const e=enemies[hitIdx];
      const bsx=b.x-camX;
      bullets.splice(i,1);
      spawnPfx(bsx,b.y,'#FF6600',8);
      spawnShockwave(bsx,b.y,b.style==='mega'?'#FF3344':'#FFCC00',b.style==='mega'?95:60);
      openQ(e);
    }
  }

  // ── INTELLIGENT FRONT-ADVANCE SPAWN ENGINE v3 ──
  // Rules:
  // 1. Enemies spawn from the RIGHT (camera front) as player MOVES FORWARD
  // 2. Normally only 1 enemy on screen at a time — next one appears when current is defeated
  // 3. If player is slow (doesn't kill within ~8s), a 2nd can appear
  // 4. Hard limit: max 6 enemies accumulate on screen if player ignores them all
  // 5. New enemy spawns only when player advances (camX increases)

  const aliveEnemies = enemies.filter(e => e.alive);
  const visibleEnemies = aliveEnemies.filter(e => {
    const esx = e.x - camX;
    return esx > -100 && esx < W + 150;
  }).length;

  const MAX_VISIBLE = 6;   // absolute ceiling — never more than 6 on screen
  // Anti-softlock: if questions remain but we're out of budget, extend budget
  const questionsLeft = (curLV().qs||0) - GS.qIdx;
  if(questionsLeft > 0 && visibleEnemies === 0 && (GS._totalSpawned||0) >= curLV().qs + 5){
    GS._totalSpawned = curLV().qs; // reset budget so more can spawn
  }
  // NG+ adds 5 extra enemies per area on top of the normal budget
  const MAX_TOTAL   = (curLV().qs||0) + 8 + (GS.ngPlus||0)*5;
  const canSpawn    = !AQ && visibleEnemies < MAX_VISIBLE && (GS._totalSpawned||0) < MAX_TOTAL && !GS.allQsDone && !(_gdMode);

  // ── MID-LEVEL ELITE ("mini-jefe") ── once per level, right around the
  // halfway point, force one guaranteed bigger/glowing enemy worth extra
  // points — a checkpoint challenge before the final boss instead of 10
  // levels of identical little enemies. Short levels (qs<6) skip it.
  const forceElite = !AQ && !GS._eliteSpawned && !GS.allQsDone && !_gdMode
    && (curLV().qs||0)>=6 && GS.qIdx>=Math.floor((curLV().qs||10)/2)
    && visibleEnemies<MAX_VISIBLE;

  // Track player advance: only spawn when player has moved forward enough
  GS._lastCamX = GS._lastCamX || 0;
  const camAdvance = camX - GS._lastCamX;  // positive = moving right

  // Time-pressure multiplier: the longer no kill happens, the sooner next enemy appears
  GS._noKillTimer = (GS._noKillTimer || 0) + dt;
  GS._spawnTimer  = (GS._spawnTimer  || 500) - (AQ?0:dt);

  // Determine if we should spawn:
  // - Primary trigger: player advances AND timer ready AND screen has room
  // - Secondary trigger (pressure): been too long without killing, allow another
  const normalSlot    = visibleEnemies === 0;                         // screen is clear → spawn immediately when player moves
  const pressureSlot  = visibleEnemies < 2 && GS._noKillTimer > 480; // ~8s without kill → add one more
  const accumulSlot   = visibleEnemies < 4 && GS._noKillTimer > 900; // ~15s → add more
  const maxPressure   = visibleEnemies < 6 && GS._noKillTimer > 1500; // ~25s → max buildup

  const wantSpawn = normalSlot || pressureSlot || accumulSlot || maxPressure;

  // Cooldown between consecutive spawns: shorter if screen is clear, longer if enemies present
  const minCooldown = normalSlot ? 60 : pressureSlot ? 180 : accumulSlot ? 280 : 400;

  if((canSpawn && wantSpawn && GS._spawnTimer <= 0 && (camAdvance > 18 || normalSlot || pressureSlot)) || forceElite) {
    GS._lastCamX = camX;
    GS._noKillTimer = pressureSlot || accumulSlot || maxPressure ? GS._noKillTimer * 0.5 : 0; // partial reset on pressure spawn
    const progress = Math.min(GS.qIdx / Math.max(curLV().qs||1,1), 1);
    GS._spawnTimer = Math.max(minCooldown, 200 - Math.floor(progress * 80));

    const wave = GS._waveCount = (GS._waveCount||0) + 1;
    const lv2  = curLV();
    const types2 = getEnemyTypes(lv2.bg);
    const GY2    = groundY();

    // Wave announcement only when screen was clear (not on pressure spawns)
    if(normalSlot && wave % 4 === 0 && progress > 0.15) {
      const waveLabels = ['¡OLEADA!','¡ATAQUE!','¡CUIDADO!','¡AVANZANDO!','¡PELIGRO!'];
      spawnTfx(W - 130, H * .42, waveLabels[wave % waveLabels.length], '#FF6600', 'clamp(10px,2vw,14px)');
    }
    if(pressureSlot) spawnTfx(W - 110, H * .38, '¡REFUERZO!', '#FF3300', 'clamp(9px,1.8vw,13px)');

    // Spawn point: always from the RIGHT edge of camera
    const spawnEdgeX = camX + W + 50 + rnd(0, 60);
    const clampedX   = Math.min(WORLD_W - 100, spawnEdgeX);
    const spawnType  = types2[rnd(0, types2.length - 1)];
    const ngMul       = 1 + (GS.ngPlus||0) * 0.10; // +10% speed per NG+ cycle
    const speedMul   = (0.65 + progress * 0.35 + (pressureSlot ? 0.15 : 0)) * ngMul;
    // Enemy size: fixed 36×36 so they're always jumpable (no more giant enemies)
    // — the mid-level elite is the one deliberate exception, bigger and
    // slower so it reads as a real checkpoint, still cleanly jumpable.
    const EW=forceElite?54:36, EH=forceElite?54:36;

    // ── Enemy archetype — gives each spawn a distinct, consistent personality
    // instead of every enemy doing exactly the same walk-toward-player thing.
    // Weighted so most are still normal, but the player learns to read the
    // fast ones (⚡, come in hard) and the skittish ones (↩, dart back then
    // rush) rather than everything blurring into one identical behavior.
    const archRoll = Math.random();
    const archetype = forceElite ? 'normal' : (archRoll < 0.18 ? 'fast' : archRoll < 0.32 ? 'skittish' : 'normal');
    const archSpd = forceElite ? 0.85 : (archetype === 'fast' ? 1.55 : 1.0);
    if(forceElite){ GS._eliteSpawned=true; spawnTfx(W-120,H*.36,'👑 ¡RETO ÉLITE!','#FFD700','clamp(11px,2.2vw,16px)'); screenShake(4,180); }

    enemies.push({
      x: clampedX, y: groundYAt(clampedX+EW/2) - 80,
      w:EW, h:EH,
      vx: -0.70 * speedMul * archSpd, dir: -1,
      alive: true, beingQ: false, groundY: groundYAt(clampedX+EW/2) - EH,
      anim: rnd(0, 10), iframes: 0,
      type: spawnType,
      fromPipe: false,
      slideIn:   1.0,
      spawnGlow: 1.0,
      archetype, archSpd,
      elite: forceElite,
      retreating: false,
      effect: (()=>{
        const r=Math.random();
        const progress2 = Math.min(GS.qIdx / (curLV().qs||1), 1);
        if(progress2 < 0.2) return null;
        // In the tripled final level, bias the elemental effect toward
        // whichever of the 3 zones the player is currently in, so the
        // enemies visually match the zone (dark throne → fire trial →
        // electric cosmic gauntlet) instead of being purely random.
        if(curLV().n==='S2-5'){
          const zb=zoneBgFor(curLV());
          const zEff = zb==='hell' ? 'fire' : zb==='galaxy' ? 'electric' : 'dark';
          return r<0.55 ? zEff : null;
        }
        if(r < 0.15) return 'fire';
        if(r < 0.28) return 'electric';
        if(r < 0.38) return 'dark';
        return null;
      })(),
    });
    GS._totalSpawned = (GS._totalSpawned||0) + 1;

    // Spawn puff particles
    const ssx = clampedX - camX;
    if(ssx > -60 && ssx < W + 60) {
      spawnPfx(ssx + 19, GY2 - 38, '#FFFFFF', 5);
      spawnPfx(ssx + 19, GY2 - 38, '#FF8800', 4);
    }
  }

  // Reset no-kill timer whenever an enemy is killed (tracked via alive count drop)
  const nowAlive = enemies.filter(e => e.alive).length;
  if(nowAlive < (GS._prevAliveCount || 0)) {
    GS._noKillTimer = 0;
    GS._lastCamX    = camX; // also reset advance tracking so next spawn waits for movement
  }
  GS._prevAliveCount = nowAlive;

  // BONUS LIFE trigger at halfway
  const halfway=Math.floor(curLV().qs/2);
  if(GS.qIdx===halfway&&!bonusShown&&!AQ){
    setTimeout(showBonusOffer,1500);
  }

  // FLAG
  checkFlagBoss();
  updateBossAttacks(dt);
  if((P.x+P.w)>=flagX-20&&!GS.doneFired){
    const isHardBoss=['crypt','storm','galaxy','hell','throne'].includes(curLV().goalType||'door');
    if((GS.allQsDone||_ADMIN) && isHardBoss && (bossFight.hp<=0||_ADMIN)){levelDone();}
    else if(GS.allQsDone && isHardBoss && bossFight.hp>0){
      // Push player back slightly so they don't clip into boss
      P.x=flagX-P.w-120;P.vx=-2;
    }
    else if((GS.allQsDone||_ADMIN)&&!isHardBoss){levelDone();}
    else{P.x=flagX-P.w-25;P.vx=0;}
  }
}

// ── RENDER ──
const _clouds=Array.from({length:6},()=>({x:Math.random()*1.1,y:.06+Math.random()*.08,w:100+Math.random()*120,h:35+Math.random()*30}));
const _stars=Array.from({length:80},()=>({x:Math.random(),y:Math.random()*.75,r:.4+Math.random()*1.5,op:.4+Math.random()*.6}));
const _bigClouds=Array.from({length:10},()=>({x:Math.random(),y:.05+Math.random()*.55,w:180+Math.random()*200,h:60+Math.random()*80,op:.7+Math.random()*.3}));

function renderBg(lv){
  const bg=zoneBgFor(lv), t=Date.now();
  // Sky gradient per theme
  const skyC={
    prairie:['#241A3D','#3A2B5C','#4E3A72'],
    night:  ['#3A0F0A','#5C1A0E','#7A2810'],
    ice:    ['#A0C8FF','#80A8E8','#5080C0'],
    desert: ['#FFB040','#FF8020','#E06010'],
    jungle: ['#0A3008','#143810','#1A4A14'],
    water:  ['#001830','#002848','#003A5A'],
    clouds: ['#C8E0FF','#A8C8F0','#88B0E0'],
    space:  ['#000008','#000010','#000018'],
    lava:   ['#1A0000','#280400','#380600'],
    castle: ['#200020','#300030','#1A001A'],
    crypt:  ['#0A0505','#120808','#1A0B0B'],
    storm:  ['#0A0A18','#141428','#1A1A38'],
    galaxy: ['#00000A','#050010','#0A0018'],
    hell:   ['#1A0000','#260000','#320400'],
    neon_city:['#000008','#050015','#020010'],
  };
  const sc=skyC[bg]||skyC.prairie;
  const sky=CX.createLinearGradient(0,0,0,H);
  sky.addColorStop(0,sc[0]);sky.addColorStop(.6,sc[1]);sky.addColorStop(1,sc[2]);
  CX.fillStyle=sky;CX.fillRect(0,0,W,H);

  // Theme-specific bg elements
  if(bg==='prairie'){
    const t2p=t*.001;
    const co=(t*.025)%W;
    const _n1=N1.ok(); if(_n1) N1.draw(Date.now());
    if(!_n1){
    // Full moon — real painted art, soft glow rings kept
    // behind it for the same atmospheric halo the old vector version had
    const moonX=W*.82, moonY=H*.14;
    CX.save();
    for(let ri=0;ri<3;ri++){
      const rp=0.5+Math.sin(t2p*1.0+ri)*0.5;
      CX.globalAlpha=(0.05+ri*.03)*(0.8+rp*.2);
      CX.fillStyle='#E8E4FF';
      CX.beginPath();CX.arc(moonX,moonY,(34+ri*20)+rp*6,0,Math.PI*2);CX.fill();
    }
    CX.globalAlpha=1;
    if(PRAIRIE_SKY.moon.complete && PRAIRIE_SKY.moon.naturalWidth>0){
      const mImg=PRAIRIE_SKY.moon, mAr=mImg.naturalWidth/mImg.naturalHeight;
      const mR=32, mH=mR*2.3, mW=mH*mAr;
      CX.drawImage(mImg,0,0,mImg.naturalWidth,mImg.naturalHeight,moonX-mW/2,moonY-mH/2,mW,mH);
    } else {
      CX.shadowColor='#DCD8FF';CX.shadowBlur=26+Math.sin(t2p*1.2)*8;
      CX.fillStyle='#F4F2FF';
      CX.beginPath();CX.arc(moonX,moonY,30,0,Math.PI*2);CX.fill();
      CX.shadowBlur=0;
      CX.fillStyle='rgba(190,185,220,.35)';
      CX.beginPath();CX.arc(moonX-9,moonY-6,6,0,Math.PI*2);CX.fill();
      CX.beginPath();CX.arc(moonX+7,moonY+8,4,0,Math.PI*2);CX.fill();
      CX.beginPath();CX.arc(moonX+2,moonY-11,3,0,Math.PI*2);CX.fill();
    }
    CX.restore();

    // Faint stars scattered in the purple sky
    if(!window._prairieStars)window._prairieStars=Array.from({length:40},()=>({x:Math.random(),y:Math.random()*.55,r:.5+Math.random()*1.3,ph:Math.random()*Math.PI*2}));
    CX.save();
    window._prairieStars.forEach(s=>{
      const tw=0.4+Math.sin(t2p*1.3+s.ph)*0.35;
      CX.globalAlpha=tw;CX.fillStyle='#F0EEFF';
      CX.beginPath();CX.arc(s.x*W,s.y*H,s.r,0,Math.PI*2);CX.fill();
    });
    CX.restore();

    // Drifting clouds — 3 parallax layers, real painted art
    // cycled through 6 variants so the sky doesn't feel like one cloud
    // copy-pasted everywhere; falls back to the old vector blobs if the
    // art hasn't finished loading yet.
    const cloudDefs=[
      {y:.12,sc:1.4,spd:.020,alpha:.85,col:'rgba(150,130,190,.55)'},
      {y:.20,sc:1.0,spd:.014,alpha:.7,col:'rgba(130,110,175,.5)'},
      {y:.08,sc:0.7,spd:.009,alpha:.55,col:'rgba(170,150,205,.45)'},
    ];
    const cloudsReady = PRAIRIE_SKY.clouds[0] && PRAIRIE_SKY.clouds[0].complete && PRAIRIE_SKY.clouds[0].naturalWidth>0;
    cloudDefs.forEach((cd,li)=>{
      _clouds.forEach((cl,i)=>{
        const cx2=((cl.x*W+co*(cd.spd/0.025)*(1+i*.12))%W+W)%W;
        const cy2=cl.y*H*cd.y/cl.y*cd.sc+H*cd.y;
        CX.save(); CX.globalAlpha=cd.alpha;
        if(cloudsReady){
          const img=PRAIRIE_SKY.clouds[(li*7+i)%PRAIRIE_SKY.clouds.length];
          const ar=img.naturalWidth/img.naturalHeight;
          const cw=cl.w*cd.sc*2.1, ch=cw/ar;
          CX.drawImage(img,0,0,img.naturalWidth,img.naturalHeight,cx2-cw/2,cy2-ch/2,cw,ch);
        } else {
          drawCloud(cx2,cy2,cl.w*cd.sc,cl.h*cd.sc,cd.col);
        }
        CX.restore();
      });
    });

    // Far mountain silhouettes (2 layers) — dark purple, jagged peaks
    CX.save();
    CX.globalAlpha=0.4;
    CX.fillStyle='rgba(45,32,68,.6)';
    CX.beginPath();CX.moveTo(0,groundY()-20);
    for(let xi=0;xi<=W+50;xi+=30){
      CX.lineTo(xi,groundY()-50+Math.sin(xi*.007+t2p*.08)*40+Math.sin(xi*.018+t2p*.05)*20);
    }
    CX.lineTo(W,groundY());CX.lineTo(0,groundY());CX.closePath();CX.fill();
    CX.globalAlpha=0.55;
    CX.fillStyle='rgba(35,24,54,.75)';
    CX.beginPath();CX.moveTo(0,groundY());
    for(let xi=0;xi<=W+30;xi+=20){
      CX.lineTo(xi,groundY()-28+Math.sin(xi*.009+t2p*.12)*28+Math.sin(xi*.022+t2p*.09)*14);
    }
    CX.lineTo(W,groundY());CX.closePath();CX.fill();
    CX.restore();

    }
    // Distant pagoda on a hill — a fixed landmark (parallaxes slightly
    // slower than the near mountains) so the world feels like it has a
    // real place in it, not just an endless generic ridge line
    if(PRAIRIE_SKY.pagoda.complete && PRAIRIE_SKY.pagoda.naturalWidth>0){
      CX.save();
      const pImg=PRAIRIE_SKY.pagoda, pAr=pImg.naturalWidth/pImg.naturalHeight;
      const pH=Math.min(H*.32,220), pW=pH*pAr;
      const pgX=(((W*.28-camX*.05)%(W+pW*1.6))+W+pW*1.6)%(W+pW*1.6)-pW*0.8;
      CX.globalAlpha=0.85;
      CX.drawImage(pImg,0,0,pImg.naturalWidth,pImg.naturalHeight,pgX,groundY()-pH+8,pW,pH);
      CX.restore();
    }

    // Sakura petals drifting near the ground — real painted petals
    // cycled through 7 variants and gently rotating; falls
    // back to plain pink ellipses if the art isn't loaded yet
    CX.save();
    const flCo=(t*.015)%W;
    const flColors=['#FF9EC4','#FFB8D9','#FFFFFF'];
    const petalsReady = PRAIRIE_SKY.petals[0] && PRAIRIE_SKY.petals[0].complete && PRAIRIE_SKY.petals[0].naturalWidth>0;
    for(let fi=0;fi<10;fi++){
      const fx=((fi*148+flCo)%W+W)%W;
      const fy=groundY()-30+((fi*53)%80)+Math.sin(t2p*1.2+fi)*14;
      CX.globalAlpha=0.75;
      CX.save();
      CX.translate(fx,fy);CX.rotate(t2p*1.5+fi);
      if(petalsReady){
        const pImg=PRAIRIE_SKY.petals[fi%PRAIRIE_SKY.petals.length];
        const par=pImg.naturalWidth/pImg.naturalHeight;
        const ph=13, pw=ph*par;
        CX.drawImage(pImg,0,0,pImg.naturalWidth,pImg.naturalHeight,-pw/2,-ph/2,pw,ph);
      } else {
        CX.fillStyle=flColors[fi%flColors.length];
        CX.beginPath();CX.ellipse(0,0,4,2.4,0,0,Math.PI*2);CX.fill();
      }
      CX.restore();
    }
    CX.globalAlpha=1;CX.restore();

    // Fireflies drifting near the ground — small ambient glow points,
    // real art reused per firefly and gently bobbing
    if(!window._prairieFireflies)window._prairieFireflies=Array.from({length:7},()=>({x:Math.random(),yBase:0.62+Math.random()*.3,spd:0.15+Math.random()*.2,ph:Math.random()*Math.PI*2}));
    if(PRAIRIE_SKY.fireflies.complete && PRAIRIE_SKY.fireflies.naturalWidth>0){
      CX.save();
      const ffImg=PRAIRIE_SKY.fireflies, ffAr=ffImg.naturalWidth/ffImg.naturalHeight;
      window._prairieFireflies.forEach(ff=>{
        ff.x=(ff.x+ff.spd*0.0004)%1.08; if(ff.x>1.04)ff.x=-0.04;
        const fx=ff.x*W, fy=ff.yBase*H*0.5+H*0.42+Math.sin(t2p*1.8+ff.ph)*10;
        const flicker=0.5+Math.sin(t2p*4+ff.ph*3)*0.5;
        CX.globalAlpha=0.35+flicker*0.5;
        const fh=14+flicker*3, fw=fh*ffAr;
        CX.drawImage(ffImg,0,0,ffImg.naturalWidth,ffImg.naturalHeight,fx-fw/2,fy-fh/2,fw,fh);
      });
      CX.restore();
    }

    // Birds flying across sky
    if(!window._prairiebirds)window._prairiebirds=Array.from({length:6},(_,ii)=>({x:Math.random(),y:0.06+Math.random()*.12,spd:0.12+Math.random()*.18,flap:Math.random()*Math.PI*2}));
    window._prairiebirds.forEach(bird=>{
      bird.x=(bird.x+bird.spd*0.0003)%1.1;if(bird.x>1.05)bird.x=-0.05;
      bird.flap+=0.1;
      const bx=bird.x*W, by=bird.y*H;
      const fw=Math.sin(bird.flap)*3;
      CX.save();CX.strokeStyle='rgba(20,15,35,.55)';CX.lineWidth=1.5;
      CX.beginPath();CX.moveTo(bx-5,by+fw);CX.quadraticCurveTo(bx,by,bx+5,by+fw);CX.stroke();
      CX.restore();
    });
  } else if(bg==='night'){
    const t2n=t*.001;
    // Drifting embers instead of cold stars — warm amber/orange sparks
    _stars.forEach(s=>{
      const tw=Math.sin(t2n*1.2*s.op+s.x*15)*.5+.5;
      CX.globalAlpha=s.op*(.5+tw*.5);
      const sc=s.x<0.2?'#FFD700':s.x<0.45?'#FF8C30':s.x<0.7?'#FFB050':'#FF6020';
      if(s.r>1.2){
        CX.shadowColor=sc;CX.shadowBlur=4;
      }
      CX.fillStyle=sc;CX.beginPath();CX.arc(s.x*W,s.y*H,s.r,0,Math.PI*2);CX.fill();
    });
    CX.globalAlpha=1;CX.shadowBlur=0;

    // Glowing lava moon (a molten disc instead of a cool crescent)
    CX.save();
    CX.shadowColor='rgba(255,120,40,.7)';CX.shadowBlur=44;
    CX.fillStyle='#FF9A40';CX.beginPath();CX.arc(W*.8,H*.1,32,0,Math.PI*2);CX.fill();
    CX.fillStyle='#FFD080';CX.beginPath();CX.arc(W*.8-6,H*.1-6,20,0,Math.PI*2);CX.fill();
    for(let mr=1;mr<=3;mr++){
      CX.globalAlpha=0.05/mr;
      CX.fillStyle='#FF8020';
      CX.beginPath();CX.arc(W*.8,H*.1,38+mr*14,0,Math.PI*2);CX.fill();
    }
    CX.shadowBlur=0;CX.restore();

    // Faint volcanic haze band across sky
    CX.save();
    CX.globalAlpha=0.08+Math.sin(t2n*.3)*.02;
    const nbg=CX.createLinearGradient(0,H*.05,W,H*.35);
    nbg.addColorStop(0,'rgba(180,40,10,0)');nbg.addColorStop(.3,'rgba(200,60,10,.8)');nbg.addColorStop(.6,'rgba(180,80,20,.6)');nbg.addColorStop(1,'rgba(120,30,10,0)');
    CX.fillStyle=nbg;CX.fillRect(0,H*.05,W,H*.3);
    CX.restore();

    // Rising embers (replaces fireflies)
    _stars.slice(0,10).forEach((s,i)=>{
      const fx2=((s.x*W+t2n*12*(1+i*.1))%W+W)%W;
      const fy2=(s.y*H*.5+t2n*4*(i+1))%H;
      const glow=Math.sin(t2n*3+i)*0.5+0.5;
      CX.globalAlpha=glow*.65;
      CX.shadowColor='#FF9040';CX.shadowBlur=6;
      CX.fillStyle='#FFAA50';CX.beginPath();CX.arc(fx2,fy2,2.5+glow,0,Math.PI*2);CX.fill();
    });CX.globalAlpha=1;CX.shadowBlur=0;

    // Dark volcanic-rock silhouettes in back, with glowing lava window-cracks
    CX.fillStyle='rgba(28,8,6,.85)';
    for(let bi=0;bi<10;bi++){
      const bx2=((bi*150+80+(-camX*.1)%W+W)%W);
      const bh2=35+Math.sin(bi*.8)*50;
      CX.fillRect(bx2-22,groundY()-bh2,44,bh2);
      if(_perfMode!=='lite'){
        for(let wr=0;wr<3;wr++) for(let wc=0;wc<3;wc++){
          if(Math.sin(bi*7.3+wr*3.1+wc*2.7)>0.2){
            CX.fillStyle='rgba(255,140,40,.55)';
            CX.fillRect(bx2-16+wc*12,groundY()-bh2+wr*14+6,7,8);
          }
        }
      }
      CX.fillStyle='rgba(28,8,6,.85)';
    }
  } else if(bg==='ice'){
    // Heavy SNOW effect
    if(!window._snowFlakes)window._snowFlakes=Array.from({length:60},()=>({x:Math.random(),y:Math.random(),r:1+Math.random()*3,spd:0.2+Math.random()*0.5,drift:Math.random()*0.15-0.075,t:Math.random()*Math.PI*2}));
    window._snowFlakes.forEach(s=>{
      s.y+=s.spd/H*30; s.x+=s.drift/W*5+Math.sin(t*.001+s.t)*0.0003;
      if(s.y>1.05){s.y=-0.02;s.x=Math.random();}
      CX.globalAlpha=0.5+Math.sin(t*.002+s.t)*.2;
      CX.fillStyle='#E8F4FF';CX.beginPath();CX.arc(s.x*W,s.y*H,s.r,0,Math.PI*2);CX.fill();
    });
    CX.globalAlpha=1;
    // Aurora borealis
    CX.save();CX.globalAlpha=0.12+Math.sin(t*.001)*.05;
    const aur=CX.createLinearGradient(0,0,W,H*.3);
    aur.addColorStop(0,'rgba(0,255,200,0)');aur.addColorStop(.3,'rgba(0,255,200,.4)');aur.addColorStop(.7,'rgba(0,200,255,.3)');aur.addColorStop(1,'rgba(100,100,255,0)');
    CX.fillStyle=aur;CX.fillRect(0,0,W,H*.4);CX.restore();
    const co=(t*.015)%W;
    _clouds.forEach((cl,i)=>{const cx2=(cl.x*W+co*(.3+i*.1))%W;drawCloud(cx2,cl.y*H*.8,cl.w*1.3,cl.h*.8,'rgba(255,255,255,.7)');});
  } else if(bg==='desert'){
    const t2d=t*.001;
    // Distant dune silhouettes — 2 layers, same technique as the prairie
    // mountains, so the desert reads with the same sense of depth
    CX.save();
    CX.globalAlpha=0.35;
    CX.fillStyle='rgba(120,60,10,.55)';
    CX.beginPath();CX.moveTo(0,groundY());
    for(let xi=0;xi<=W+50;xi+=34){ CX.lineTo(xi,groundY()-40+Math.sin(xi*.006+t2d*.05)*26); }
    CX.lineTo(W,groundY());CX.closePath();CX.fill();
    CX.globalAlpha=0.5;
    CX.fillStyle='rgba(150,80,20,.6)';
    CX.beginPath();CX.moveTo(0,groundY());
    for(let xi=0;xi<=W+30;xi+=22){ CX.lineTo(xi,groundY()-22+Math.sin(xi*.01+t2d*.08)*16); }
    CX.lineTo(W,groundY());CX.closePath();CX.fill();
    CX.restore();
    // Distant pyramid silhouette, fixed in the world so it feels like a real landmark
    CX.save();CX.globalAlpha=0.4;CX.fillStyle='rgba(90,50,10,.7)';
    const pyx=((W*.72-camX*.15)%(W+220)+W+220)%(W+220)-110;
    CX.beginPath();CX.moveTo(pyx,groundY()-30);CX.lineTo(pyx+55,groundY()-95);CX.lineTo(pyx+110,groundY()-30);CX.closePath();CX.fill();
    CX.beginPath();CX.moveTo(pyx+130,groundY()-30);CX.lineTo(pyx+165,groundY()-70);CX.lineTo(pyx+200,groundY()-30);CX.closePath();CX.fill();
    CX.restore();
    // Heat shimmer lines
    for(let i=0;i<3;i++){
      const sy=H*.4+i*H*.08+Math.sin(t*.002+i)*(H*.01);
      CX.strokeStyle=`rgba(255,200,100,${0.06+i*.03})`;CX.lineWidth=2;
      CX.beginPath();CX.moveTo(0,sy);CX.lineTo(W,sy);CX.stroke();
    }
    CX.save();CX.shadowColor='#FFEE00';CX.shadowBlur=50;
    CX.fillStyle='#FFEE00';CX.beginPath();CX.arc(W*.5,H*.08,50,0,Math.PI*2);CX.fill();
    CX.restore();
    CX.fillStyle='rgba(255,230,0,.2)';CX.beginPath();CX.arc(W*.5,H*.08,75,0,Math.PI*2);CX.fill();
    CX.fillStyle='rgba(210,160,60,.25)';
    for(let i=0;i<4;i++){CX.beginPath();CX.ellipse((i*.28+.1)*W,groundY()+20,(0.18+i*.04)*W,H*.08,0,0,Math.PI*2);CX.fill();}
    // Dust particles floating
    _stars.slice(0,15).forEach((s,i)=>{
      const dx=(s.x*W+(t*.02*(1+i*.1)))%W;
      CX.globalAlpha=0.1+s.op*.1;CX.fillStyle='#C8A060';
      CX.beginPath();CX.arc(dx,s.y*H*.8,s.r*1.5,0,Math.PI*2);CX.fill();
    });CX.globalAlpha=1;
  } else if(bg==='jungle'){
    const t2j=t*.001;
    // Multi-layer background jungle trees
    const treeLayerDefs=[
      {alpha:.18,fill:'rgba(0,50,0,1)', prl:.22,count:10},
      {alpha:.35,fill:'rgba(0,80,5,1)', prl:.35,count:14},
      {alpha:.55,fill:'rgba(5,100,10,1)',prl:.50,count:18},
    ];
    treeLayerDefs.forEach((lay,li)=>{
      const co2=(-camX*lay.prl)%W;
      CX.globalAlpha=lay.alpha;
      for(let ti=0;ti<lay.count;ti++){
        const tx=((ti*(W/lay.count)+co2)%W+W)%W;
        const th=55+Math.sin(ti*.7+li)*30;
        const tw2=28+li*8;
        CX.fillStyle='rgba(40,20,5,.7)';CX.fillRect(tx-tw2*.15,groundY()-th,tw2*.3,th);
        CX.fillStyle=lay.fill;
        for(let ci=0;ci<3;ci++){
          const cx2=tx+(ci-1)*tw2*.35;
          const cy2=groundY()-th-tw2*.4+(ci%2)*tw2*.15;
          CX.beginPath();CX.ellipse(cx2,cy2,tw2*(.55+ci*.1),tw2*(.55+ci*.08),0,0,Math.PI*2);CX.fill();
        }
      }
      CX.globalAlpha=1;
    });
    // Fireflies
    _stars.forEach((s,i)=>{
      const fx=(s.x*WORLD_W-camX+t2j*12*(1+i%5*.1))%(W+200)-100;
      const fy=H*.3+s.y*H*.5+Math.sin(t2j*3+s.x*10)*20;
      CX.globalAlpha=Math.max(0,Math.sin(t2j*4+i))*s.op;
      CX.shadowColor='#CCFF44';CX.shadowBlur=4;
      CX.fillStyle='#CCFF44';CX.beginPath();CX.arc(fx,fy,2.5,0,Math.PI*2);CX.fill();
    });
    CX.globalAlpha=1;CX.shadowBlur=0;
    // Rain effect
    if(!window._rainDrops)window._rainDrops=Array.from({length:80},()=>({x:Math.random(),y:Math.random(),spd:0.8+Math.random()*0.5,len:8+Math.random()*10}));
    CX.save();CX.strokeStyle='rgba(150,220,150,.35)';CX.lineWidth=1;
    window._rainDrops.forEach(r=>{r.y+=r.spd/H*30;r.x+=r.spd/W*2;if(r.y>1.05){r.y=-0.02;r.x=Math.random();}const rx=r.x*W,ry=r.y*H;CX.beginPath();CX.moveTo(rx,ry);CX.lineTo(rx+r.len*.4,ry+r.len);CX.stroke();});
    CX.restore();
  } else if(bg==='water'){
    const t2w=t*.001;
    // Sunken ruins silhouette along the seabed — same depth trick as the
    // prairie mountains / desert dunes, themed for an underwater level
    CX.save();CX.globalAlpha=0.3;CX.fillStyle='rgba(0,30,60,.6)';
    CX.beginPath();CX.moveTo(0,groundY());
    for(let xi=0;xi<=W+40;xi+=30){ CX.lineTo(xi,groundY()-30+Math.sin(xi*.008+t2w*.04)*18); }
    CX.lineTo(W,groundY());CX.closePath();CX.fill();
    CX.restore();
    CX.save();CX.globalAlpha=0.45;CX.fillStyle='rgba(10,50,90,.65)';
    // A couple of broken columns poking up from the ruins
    const colX=((W*.6-camX*.2)%(W+200)+W+200)%(W+200)-100;
    CX.fillRect(colX,groundY()-70,14,70);CX.fillRect(colX+34,groundY()-50,14,50);
    CX.restore();
    // Fish school swimming past
    if(!window._fishSchool)window._fishSchool=Array.from({length:7},(_,i)=>({y:0.25+Math.random()*.35,spd:0.15+Math.random()*.15,ph:i}));
    CX.save();CX.strokeStyle='rgba(150,220,255,.5)';CX.lineWidth=1.5;
    window._fishSchool.forEach(f=>{
      const fx=((f.ph*140+t2w*40*f.spd*6)%(W+80))-40;
      const fy=f.y*H+Math.sin(t2w*2+f.ph)*10;
      CX.beginPath();CX.moveTo(fx-6,fy);CX.lineTo(fx+6,fy-3);CX.lineTo(fx+6,fy+3);CX.closePath();CX.stroke();
    });
    CX.restore();
    // Bubbles
    _stars.forEach((s,i)=>{
      const bx=(s.x*W)%(W+100)-50, by=(s.y*H-(t*.02*(1+i%5*.2)))%H;
      CX.globalAlpha=s.op*.5;CX.strokeStyle='rgba(100,200,255,.6)';CX.lineWidth=1.5;
      CX.beginPath();CX.arc(bx,by<0?by+H:by,s.r*1.5,0,Math.PI*2);CX.stroke();
    });
    CX.globalAlpha=1;
    // Caustic light beams
    for(let i=0;i<5;i++){
      CX.save();CX.globalAlpha=0.04+Math.sin(t*.002+i)*.03;
      CX.fillStyle='rgba(0,200,255,1)';
      const bx=(i*.22+.05)*W+Math.sin(t*.001+i)*30;
      CX.beginPath();CX.moveTo(bx-15,0);CX.lineTo(bx+15,0);CX.lineTo(bx+40,H);CX.lineTo(bx-40,H);CX.fill();
      CX.restore();
    }
  } else if(bg==='clouds'){
    // Sky base — lots of big puffy clouds as background
    _bigClouds.forEach((cl,i)=>{
      const co2=(t*.02*(1+i%3*.2))%W;
      const cx2=(cl.x*W+co2)%W;
      CX.globalAlpha=cl.op*.8;
      drawCloud(cx2,cl.y*H,cl.w,cl.h,'rgba(255,255,255,.9)');
      drawCloud(cx2-W,cl.y*H,cl.w,cl.h,'rgba(255,255,255,.9)');
    });
    CX.globalAlpha=1;
    // Rainbow
    const rx=W*.5, ry=H*1.2, rr=H*.9;
    for(let ri=0;ri<6;ri++){
      CX.strokeStyle=['#FF4444','#FF8800','#FFDD00','#44EE44','#2288FF','#CC44FF'][ri];
      CX.lineWidth=8;CX.globalAlpha=0.18;
      CX.beginPath();CX.arc(rx,ry,rr-ri*12,Math.PI,Math.PI*2);CX.stroke();
    }
    CX.globalAlpha=1;
  } else if(bg==='space'){
    // Dense stars
    _stars.forEach(s=>{CX.globalAlpha=s.op*(.5+Math.sin(t*.003+s.x*20)*.5);CX.fillStyle='#FFF';CX.beginPath();CX.arc(s.x*W,s.y*H,s.r,0,Math.PI*2);CX.fill();});
    CX.globalAlpha=1;
    // Nebula clouds
    for(let i=0;i<3;i++){
      CX.save();CX.globalAlpha=0.06+Math.sin(t*.001+i)*.02;
      const ng=CX.createRadialGradient((i*.35+.1)*W,(.2+i*.15)*H,0,(i*.35+.1)*W,(.2+i*.15)*H,150);
      const nc=['rgba(100,0,200,1)','rgba(0,100,200,1)','rgba(200,50,100,1)'][i];
      ng.addColorStop(0,nc);ng.addColorStop(1,'rgba(0,0,0,0)');
      CX.fillStyle=ng;CX.fillRect(0,0,W,H);CX.restore();
    }
    // Planet
    CX.fillStyle='rgba(80,40,160,.7)';CX.beginPath();CX.arc(W*.15,H*.18,55,0,Math.PI*2);CX.fill();
    CX.strokeStyle='rgba(120,80,200,.5)';CX.lineWidth=8;CX.beginPath();CX.ellipse(W*.15,H*.18,85,20,-.3,0,Math.PI*2);CX.stroke();
  } else if(bg==='lava'||bg==='hell'){
    // Lava glow at bottom
    CX.save();const lg=CX.createLinearGradient(0,H*.5,0,H);
    lg.addColorStop(0,'rgba(0,0,0,0)');lg.addColorStop(1,'rgba(255,40,0,.35)');
    CX.fillStyle=lg;CX.fillRect(0,H*.5,W,H*.5);CX.restore();
    // Floating fire particles
    _stars.forEach((s,i)=>{
      const fx=(s.x*W+(t*.01*(1+i%3*.3)))%W;
      const fy=(H-s.y*H*.6-(t*.04*(1+i%5*.2))%(H*.7));
      CX.globalAlpha=Math.max(0,s.op*(.4+Math.sin(t*.005+i)*.4));
      CX.fillStyle=i%2===0?'#FF4400':'#FF8800';
      CX.beginPath();CX.arc(fx,fy,s.r,0,Math.PI*2);CX.fill();
    });
    CX.globalAlpha=1;
    // Stars still visible (hell version)
    if(bg==='hell'){_stars.slice(0,20).forEach(s=>{CX.globalAlpha=s.op*.3;CX.fillStyle='#FF4444';CX.beginPath();CX.arc(s.x*W,s.y*H*.4,s.r*.6,0,Math.PI*2);CX.fill();});CX.globalAlpha=1;}
  } else if(bg==='castle'||bg==='boss'){
    const t2c=t*.001;
    // Distant castle skyline silhouette — towers + battlements, so the
    // scene has the same sense of depth as the other biomes instead of
    // being just a starfield with an occasional lightning bolt
    CX.save();CX.globalAlpha=0.4;CX.fillStyle='rgba(30,10,45,.7)';
    const cxo=((-camX*.18)%140+140)%140;
    for(let ti=-1;ti<=Math.ceil(W/140)+1;ti++){
      const tx=ti*140+cxo;
      const th=60+((ti*37)%3)*18;
      CX.fillRect(tx,groundY()-th,26,th);
      // battlement notches
      for(let bi=0;bi<3;bi++) CX.fillRect(tx+bi*9,groundY()-th-8,5,8);
      // conical roof
      CX.beginPath();CX.moveTo(tx-4,groundY()-th);CX.lineTo(tx+13,groundY()-th-26);CX.lineTo(tx+30,groundY()-th);CX.closePath();CX.fill();
    }
    CX.restore();
    _stars.forEach(s=>{CX.globalAlpha=s.op*.5;CX.fillStyle='#FFAAFF';CX.beginPath();CX.arc(s.x*W,s.y*H,s.r,0,Math.PI*2);CX.fill();});
    CX.globalAlpha=1;
    // Purple lightning in bg
    if(Math.random()<0.02){
      CX.save();CX.strokeStyle='rgba(200,100,255,.5)';CX.lineWidth=2;
      CX.beginPath();const lx=Math.random()*W;CX.moveTo(lx,0);CX.lineTo(lx+rnd(-60,60),H*.4);CX.lineTo(lx+rnd(-40,40),H*.7);CX.stroke();CX.restore();
    }
  } else if(bg==='neon_city'){
    // Futuristic neon city skyline
    const t2nc=Date.now()*.001;
    const buildingHs=[0.65,0.5,0.75,0.6,0.8,0.55,0.7,0.45,0.85,0.6,0.72,0.5];
    const buildingW2=W/buildingHs.length;
    buildingHs.forEach((bh2,i2)=>{
      const bx2=i2*buildingW2, by2=H*bh2;
      const hue2=(i2*30+t2nc*20)%360;
      CX.fillStyle=`rgba(5,0,20,0.95)`;
      CX.fillRect(bx2,by2,buildingW2-2,H-by2);
      // Neon windows
      const wCols=Math.floor(buildingW2/16), wRows=Math.floor((H-by2)/20);
      for(let wr=0;wr<wRows;wr++) for(let wc=0;wc<wCols;wc++){
        if((i2+wr+wc)%3!==0){
          const wh2=(hue2+i2*40+wr*10+wc*15)%360;
          CX.fillStyle=`hsla(${wh2},100%,65%,0.85)`;
          CX.fillRect(bx2+wc*16+3,by2+wr*20+3,9,12);
        }
      }
      CX.strokeStyle=`hsl(${(hue2+180)%360},100%,60%)`;
      CX.lineWidth=1.5;CX.shadowColor=`hsl(${hue2},100%,65%)`;CX.shadowBlur=6;
      CX.strokeRect(bx2,by2,buildingW2-2,H-by2);CX.shadowBlur=0;
    });
    // Floating neon rings
    for(let ri2=0;ri2<5;ri2++){
      const rh2=(t2nc*50+ri2*72)%360;
      const rx2=W*(0.1+ri2*0.18)+Math.sin(t2nc*0.5+ri2)*40;
      const ry2=H*(0.08+ri2*0.07)+Math.cos(t2nc*0.4+ri2)*20;
      CX.save();CX.globalAlpha=0.2+Math.sin(t2nc*2+ri2)*0.12;
      CX.strokeStyle=`hsl(${rh2},100%,70%)`;CX.lineWidth=2;
      CX.shadowColor=`hsl(${rh2},100%,65%)`;CX.shadowBlur=12;
      CX.beginPath();CX.arc(rx2,ry2,18+ri2*10+Math.sin(t2nc+ri2)*5,0,Math.PI*2);CX.stroke();
      CX.restore();
    }
    // Flying drones
    if(!window._neonCars)window._neonCars=Array.from({length:8},(_,ii)=>({x:Math.random(),y:0.08+Math.random()*0.45,spd:0.25+Math.random()*0.55,hue2:Math.random()*360}));
    window._neonCars.forEach(car=>{
      car.x=(car.x+car.spd*0.0004)%1.2; if(car.x>1.1)car.x=-0.1;
      const cx3=car.x*W, cy3=car.y*H;
      CX.save();CX.shadowColor=`hsl(${car.hue2},100%,65%)`;CX.shadowBlur=14;
      CX.fillStyle=`hsl(${car.hue2},100%,60%)`;CX.fillRect(cx3,cy3,22,7);
      CX.fillStyle='rgba(255,255,255,.6)';CX.fillRect(cx3+18,cy3+1,5,5);
      CX.globalAlpha=0.4;CX.fillStyle=`hsl(${car.hue2},100%,70%)`;CX.fillRect(cx3-25,cy3+2,25,3);
      CX.restore();
    });
    // Scan lines overlay
    CX.save();
    for(let sy2=0;sy2<H;sy2+=4){CX.globalAlpha=0.03;CX.fillStyle='rgba(0,0,0,1)';CX.fillRect(0,sy2,W,2);}
    CX.restore();
  } else if(bg==='storm'){
    _stars.forEach(s=>{CX.globalAlpha=s.op*.4;CX.fillStyle='#AAC8FF';CX.beginPath();CX.arc(s.x*W,s.y*H,s.r,0,Math.PI*2);CX.fill();});
    CX.globalAlpha=1;
    const co2=(t*.04)%W;
    _clouds.forEach((cl,i)=>{const cx2=(cl.x*W+co2*(1+i*.15))%W;drawCloud(cx2,cl.y*H*.6,cl.w*1.3,cl.h,'rgba(30,30,60,.75)');});
    // Lightning bolt
    if(Math.random()<0.015){
      CX.save();CX.strokeStyle='rgba(180,220,255,.9)';CX.lineWidth=3;CX.shadowColor='#AADDFF';CX.shadowBlur=20;
      CX.beginPath();const lx=Math.random()*W;CX.moveTo(lx,0);CX.lineTo(lx+rnd(-50,50),H*.35);CX.lineTo(lx+rnd(-30,30),H*.6);CX.stroke();CX.restore();
    }
    // HEAVY RAIN
    if(!window._stormRain)window._stormRain=Array.from({length:120},()=>({x:Math.random(),y:Math.random(),spd:1.2+Math.random()*0.8,len:12+Math.random()*8}));
    CX.save();CX.strokeStyle='rgba(150,200,255,.45)';CX.lineWidth=1.2;
    window._stormRain.forEach(r=>{r.y+=r.spd/H*25;r.x+=r.spd/W*4;if(r.y>1.05){r.y=-0.02;r.x=Math.random();}const rx=r.x*W,ry=r.y*H;CX.beginPath();CX.moveTo(rx,ry);CX.lineTo(rx+r.len*.6,ry+r.len);CX.stroke();});
    CX.restore();
  } else if(bg==='galaxy'){
    _stars.forEach(s=>{CX.globalAlpha=s.op*(.6+Math.sin(t*.003+s.x*20)*.4);CX.fillStyle=s.x>.5?'#FFCCFF':'#CCCCFF';CX.beginPath();CX.arc(s.x*W,s.y*H,s.r,0,Math.PI*2);CX.fill();});
    CX.globalAlpha=1;
    // Milky way band
    CX.save();CX.globalAlpha=0.08;
    const mw=CX.createLinearGradient(0,0,W,H);
    mw.addColorStop(0,'rgba(200,150,255,0)');mw.addColorStop(.4,'rgba(200,150,255,1)');mw.addColorStop(.6,'rgba(150,200,255,1)');mw.addColorStop(1,'rgba(150,200,255,0)');
    CX.fillStyle=mw;CX.fillRect(0,0,W,H);CX.restore();
    // Spinning galaxy
    CX.save();CX.globalAlpha=0.12+Math.sin(t*.001)*.04;
    const gg=CX.createRadialGradient(W*.75,H*.2,0,W*.75,H*.2,120);
    gg.addColorStop(0,'rgba(255,200,255,1)');gg.addColorStop(.5,'rgba(150,100,255,.5)');gg.addColorStop(1,'rgba(0,0,0,0)');
    CX.fillStyle=gg;CX.beginPath();CX.arc(W*.75,H*.2,120,0,Math.PI*2);CX.fill();CX.restore();
  }
}


// ── PARALLAX TERRAIN ──
// Reusable fluffy cloud puff — soft rounded silhouette built from overlapping
// circles (an original, generic cloud shape, not tied to any specific game's art).
function _drawCloudPuff(cx0,cy0,scale,alpha){
  CX.globalAlpha=alpha;
  CX.beginPath();
  CX.arc(cx0-18*scale,cy0+4*scale,13*scale,0,Math.PI*2);
  CX.arc(cx0-4*scale, cy0-6*scale,17*scale,0,Math.PI*2);
  CX.arc(cx0+14*scale,cy0-2*scale,15*scale,0,Math.PI*2);
  CX.arc(cx0+28*scale,cy0+5*scale,11*scale,0,Math.PI*2);
  CX.arc(cx0+6*scale, cy0+8*scale,16*scale,0,Math.PI*2);
  CX.fill();
}
// A layer of drifting clouds at a given parallax depth/height band.
function _drawCloudLayer(seed,count,band_y0,band_y1,speed,fill,alpha,minScale,maxScale){
  const off=-(camX*speed)%(W*1.4);
  for(let i=0;i<count;i++){
    const rx=((i*137+seed*53)%997)/997;      // pseudo-random but stable per index
    const ry=((i*311+seed*17)%613)/613;
    const span=W*1.4;
    const cx0=(((rx*span + off)%span)+span)%span - W*0.2;
    const cy0=band_y0+ry*(band_y1-band_y0);
    const sc=minScale+((i*71+seed)%100)/100*(maxScale-minScale);
    CX.fillStyle=fill;
    _drawCloudPuff(cx0,cy0,sc,alpha);
  }
  CX.globalAlpha=1;
}
// Original decorative background props (no relation to any existing game's art):
// tall bamboo stalks for jungle, jagged ice spires for ice, weathered stone
// pillars for castle/boss levels. Pure atmospheric decoration behind platforms.
function _drawBgProps(bg,GY,p1){
  if(bg==='jungle'){
    CX.fillStyle='rgba(20,60,10,.35)';
    for(let i=0;i<6;i++){
      const bx=((i*260+40+p1*.5)%W+W)%W, bh=90+((i*53)%40);
      for(let seg=0;seg<5;seg++){
        const sy=GY-seg*(bh/5);
        CX.beginPath();CX.ellipse(bx,sy,7,bh/10,0,0,Math.PI*2);CX.fill();
      }
      CX.fillRect(bx-3,GY-bh,6,bh);
    }
  } else if(bg==='ice'){
    CX.fillStyle='rgba(180,225,255,.30)';
    for(let i=0;i<7;i++){
      const ix=((i*190+p1*.42)%W+W)%W, ih=60+((i*37)%70);
      CX.beginPath();
      CX.moveTo(ix-16,GY);CX.lineTo(ix-4,GY-ih*0.6);CX.lineTo(ix,GY-ih);
      CX.lineTo(ix+5,GY-ih*0.55);CX.lineTo(ix+17,GY);CX.closePath();CX.fill();
      CX.fillStyle='rgba(255,255,255,.18)';
      CX.beginPath();CX.moveTo(ix-2,GY-ih*0.3);CX.lineTo(ix,GY-ih);CX.lineTo(ix+2,GY-ih*0.3);CX.closePath();CX.fill();
      CX.fillStyle='rgba(180,225,255,.30)';
    }
  } else if(bg==='castle'||bg==='boss'){
    CX.fillStyle='rgba(60,50,70,.30)';
    for(let i=0;i<5;i++){
      const px2=((i*300+120+p1*.3)%W+W)%W, ph=70+((i*29)%40);
      CX.fillRect(px2-9,GY-ph,18,ph);
      CX.fillRect(px2-13,GY-ph-8,26,10); // capital
      CX.fillStyle='rgba(20,10,30,.35)';CX.fillRect(px2-2,GY-ph+14,4,ph-14);
      CX.fillStyle='rgba(60,50,70,.30)';
    }
  }
}
function drawParallax(lv){
  var bg=zoneBgFor(lv), GY=groundY(), t=Date.now();
  var p1=-(camX*.28)%W, p2=-(camX*.45)%W;
  CX.save();
  if(bg==='prairie'){
    CX.fillStyle='rgba(70,55,100,.22)';
    for(var hx=-W;hx<W*2;hx+=W){
      CX.beginPath();CX.moveTo(hx+p1,GY);
      for(var i=0;i<=W;i+=50){CX.lineTo(hx+p1+i,GY-28-Math.sin((hx+p1+i)*.004)*32-Math.sin((hx+p1+i)*.009)*14);}
      CX.lineTo(hx+p1+W,GY);CX.closePath();CX.fill();
    }
    _drawCloudLayer(1,5,H*.08,H*.28,.16,'rgba(160,145,195,.4)',1,0.7,1.3);
    _drawCloudLayer(2,4,H*.15,H*.35,.24,'rgba(140,125,180,.3)',1,0.5,0.9);
  } else if(bg==='night'){
    CX.fillStyle='rgba(50,15,10,.65)';
    for(var bi=0;bi<12;bi++){var bx=((bi*140+100+p1*.35)%W+W)%W,bh=35+Math.sin(bi*.4)*45;CX.fillRect(bx-18,GY-bh,36,bh);}
    _drawCloudLayer(3,3,H*.1,H*.22,.12,'rgba(180,90,40,.22)',1,0.6,1.0);
  } else if(bg==='ice'){
    CX.fillStyle='rgba(160,210,255,.25)';
    for(var mi=0;mi<7;mi++){var mx=((mi*210+p1*.38)%W+W)%W,mh=55+Math.sin(mi*.5)*35;
      const mg=CX.createLinearGradient(0,GY-mh,0,GY);
      mg.addColorStop(0,'rgba(230,248,255,.5)');mg.addColorStop(1,'rgba(160,210,255,.25)');
      CX.fillStyle=mg;
      CX.beginPath();CX.moveTo(mx-50,GY);CX.lineTo(mx,GY-mh);CX.lineTo(mx+50,GY);CX.closePath();CX.fill();
      // snow cap
      CX.fillStyle='rgba(255,255,255,.7)';
      CX.beginPath();CX.moveTo(mx-12,GY-mh*.78);CX.lineTo(mx,GY-mh);CX.lineTo(mx+12,GY-mh*.78);CX.lineTo(mx+6,GY-mh*.7);CX.lineTo(mx,GY-mh*.82);CX.lineTo(mx-6,GY-mh*.7);CX.closePath();CX.fill();
    }
    CX.fillStyle='rgba(220,245,255,.18)';CX.fillRect(0,GY-7,W,9);
    _drawBgProps('ice',GY,p1);
    _drawCloudLayer(4,4,H*.08,H*.24,.15,'rgba(255,255,255,.5)',1,0.7,1.2);
  } else if(bg==='desert'){
    CX.fillStyle='rgba(200,155,55,.28)';
    for(var di=0;di<5;di++){var dx=((di*220+p2*.45)%W+W)%W;CX.beginPath();CX.ellipse(dx,GY,100,22,0,Math.PI,Math.PI*2);CX.fill();}
    CX.fillStyle='rgba(255,238,0,.65)';CX.beginPath();CX.arc(W*.5,H*.08,48,0,Math.PI*2);CX.fill();
    _drawCloudLayer(5,3,H*.1,H*.2,.13,'rgba(255,245,220,.35)',1,0.6,1.0);
  } else if(bg==='jungle'){
    CX.fillStyle='rgba(0,35,0,.42)';
    for(var ti=0;ti<9;ti++){var tx=((ti*130+p1*.33)%W+W)%W,th=70+Math.sin(ti*.6)*28;CX.beginPath();CX.arc(tx,GY-th+8,28+Math.sin(ti*.5)*8,0,Math.PI*2);CX.fill();CX.fillRect(tx-4,GY-th,8,th);}
    _drawBgProps('jungle',GY,p1);
    _drawCloudLayer(6,3,H*.06,H*.16,.1,'rgba(210,255,200,.25)',1,0.6,1.0);
  } else if(bg==='water'){
    CX.strokeStyle='rgba(0,200,255,.08)';CX.lineWidth=1;
    for(var wi=0;wi<6;wi++){CX.beginPath();for(var wx=0;wx<W;wx+=20)CX.lineTo(wx,GY-wi*10+Math.sin(wx*.05+t*.002+wi)*.5);CX.stroke();}
  } else if(bg==='space'){
    CX.globalAlpha=.07;CX.fillStyle='rgba(100,80,200,1)';CX.beginPath();CX.arc(W*.14,H*.2,52,0,Math.PI*2);CX.fill();
    CX.globalAlpha=.06;CX.strokeStyle='rgba(180,140,255,1)';CX.lineWidth=6;CX.beginPath();CX.ellipse(W*.14,H*.2,85,18,-.25,0,Math.PI*2);CX.stroke();
    CX.globalAlpha=1;
  } else if(bg==='lava'||bg==='hell'){
    CX.save();var lg=CX.createLinearGradient(0,H*.55,0,H);lg.addColorStop(0,'rgba(0,0,0,0)');lg.addColorStop(1,'rgba(255,50,0,.25)');CX.fillStyle=lg;CX.fillRect(0,H*.55,W,H*.45);CX.restore();
    _drawCloudLayer(7,3,H*.06,H*.16,.1,'rgba(80,20,10,.4)',1,0.7,1.2);
  } else if(bg==='castle'||bg==='boss'){
    CX.fillStyle='rgba(35,0,45,.48)';
    for(var ci=0;ci<4;ci++){var cx=((ci*360+90+p1*.33)%W+W)%W,ch=75+ci*18;CX.fillRect(cx-22,GY-ch,44,ch);for(var bi2=0;bi2<4;bi2++)CX.fillRect(cx-20+bi2*12,GY-ch-13,8,13);}
    _drawBgProps('castle',GY,p1);
  }
  CX.restore();
}

function render(){
  const lv=curLV();
  CX.clearRect(0,0,W,H);

  // ── PERFORMANCE: reduce shadow blur on lite mode ──
  const _origShadow = CX.shadowBlur;
  const shadowScale = _perfMode==='lite' ? 0.4 : 1.0;

  renderBg(lv);
  drawParallax(lv);
  _drawDecorSpr(lv);

  platforms.forEach(pl=>drawPlatform(pl,lv.bg,lv.platStyle||'grass'));
  if(lv.bg==='prairie'||lv.bg==='night') drawPrairieDecor();
  // Draw moving platform indicators (pulsing arrows)
  movingPlatforms.forEach(pl=>{
    if(!pl.moving)return;
    const px=pl.x-camX,py=pl.y;
    if(px>W+80||px<-80)return;
    CX.save();
    const pulse3=0.5+Math.sin(Date.now()*.005)*0.5;
    CX.globalAlpha=0.55+pulse3*.35;
    CX.fillStyle=pl.mvType==='elevator'?'#00FFAA':'#FFAA00';
    CX.strokeStyle='rgba(0,0,0,.45)';CX.lineWidth=1.5;
    // Arrow indicating direction — always floats clear ABOVE/beside the tile
    // art (never dips into it) so it reads as a UI hint, not a render glitch.
    if(pl.mvType==='elevator'){
      const baseY=py-10, tipY=pl.dir<0?baseY-10:baseY+8;
      CX.beginPath();CX.moveTo(px+pl.w/2-8,baseY);CX.lineTo(px+pl.w/2,tipY);CX.lineTo(px+pl.w/2+8,baseY);CX.closePath();
      CX.fill();CX.stroke();
    } else {
      const ax=px+(pl.dir>0?pl.w+10:-10);
      CX.beginPath();CX.moveTo(px+(pl.dir>0?pl.w:0),py+pl.h/2-6);CX.lineTo(ax,py+pl.h/2);CX.lineTo(px+(pl.dir>0?pl.w:0),py+pl.h/2+6);CX.closePath();
      CX.fill();CX.stroke();
    }
    CX.restore();
  });
  // Draw sky zone platforms with special cloud look when near sky zone area
  // (sky zone platforms already drawn by normal platform loop but styled specially via isSkyZone)
  drawSkyItems();
  drawCollectibleSkyStars();
  drawMeteors();
  drawFxBursts();
  drawTurboTrail();
  drawSkyZonePortal();
  // Bottom "PREGUNTAS" progress bar removed — the top HUD's ENEMIGOS chip
  // (killed/total) already shows this, so the bar was pure duplication.
  coins.forEach(c=>{
    if(c.taken)return;
    if(c.isSkyZone && !_skyZone)return;
    const cx=c.x-camX, cy=c.y+Math.sin(c.t)*6;
    // When magnet attracts — add golden trail glow
    if(P.magnetOn && !c.isSkyZone){
      const dx3=P.x+P.w/2-(c.x+c.w/2);
      const dy3=P.y+P.h/2-(c.y+c.h/2);
      if(Math.sqrt(dx3*dx3+dy3*dy3)<280){
        CX.save();
        CX.fillStyle='rgba(255,220,0,.3)';CX.beginPath();CX.arc(cx+c.w/2,cy+c.h/2,c.w,0,Math.PI*2);CX.fill();
        CX.restore();
      }
    }
    if(_drawCoinSpr(c,cx,cy)) return;
    CX.save();
    if(c.isSkyZone){
      // Sky zone coins — bigger, brighter, obvious
      const r = c.isHighCoin ? 14 : 11;
      const sp=Math.abs(Math.cos(c.t*2));
      CX.shadowColor= c.isHighCoin ? '#FFD700' : '#AAEEFF';
      CX.shadowBlur = c.isHighCoin ? 18 : 12;
      const cg=CX.createRadialGradient(cx+c.w/2,cy+c.h/2,0,cx+c.w/2,cy+c.h/2,r+2);
      if(c.isHighCoin){
        cg.addColorStop(0,'#FFFFFF'); cg.addColorStop(.3,'#FFE040'); cg.addColorStop(1,'#FF8800');
      } else {
        cg.addColorStop(0,'#FFFFFF'); cg.addColorStop(.3,'#FFE800'); cg.addColorStop(1,'#BB7700');
      }
      CX.fillStyle=cg;
      CX.beginPath(); CX.ellipse(cx+c.w/2, cy+c.h/2, sp*r+1, r, 0, 0, Math.PI*2); CX.fill();
      // Shine
      CX.fillStyle='rgba(255,255,255,.55)';
      CX.beginPath(); CX.ellipse(cx+c.w/2-3, cy+c.h/2-3, sp*(r*.4)+1, r*.38, 0, 0, Math.PI*2); CX.fill();
      // Star emoji above high coins
      if(c.isHighCoin){ CX.font='13px serif'; CX.textAlign='center'; CX.fillText('★',cx+c.w/2,cy-6); }
    } else if(c.secret){
      // Secret golden coin — a pulsing ring + star so it clearly reads as
      // something special worth going out of your way for
      const sp=Math.abs(Math.cos(c.t*2));
      const pulse=0.5+Math.sin(Date.now()*.004)*0.5;
      CX.save();
      CX.globalAlpha=0.35+pulse*0.3;
      CX.strokeStyle='#FFD700';CX.lineWidth=2;
      CX.beginPath();CX.arc(cx+c.w/2,cy+c.h/2,c.w*0.9+pulse*5,0,Math.PI*2);CX.stroke();
      CX.restore();
      CX.shadowColor='#FFD700';CX.shadowBlur=(_perfMode==='lite'?6:16);
      const cg=CX.createRadialGradient(cx+c.w/2,cy+c.h/2,0,cx+c.w/2,cy+c.h/2,c.w/2+3);
      cg.addColorStop(0,'#FFFFFF');cg.addColorStop(.35,'#FFE040');cg.addColorStop(1,'#FF8800');
      CX.fillStyle=cg;CX.beginPath();CX.ellipse(cx+c.w/2,cy+c.h/2,sp*(c.w/2+2)+1,c.h/2+2,0,0,Math.PI*2);CX.fill();
      CX.fillStyle='rgba(255,255,255,.55)';CX.beginPath();CX.ellipse(cx+c.w/2-2,cy+c.h/2-2,sp*c.w/5+1,c.h/5,0,0,Math.PI*2);CX.fill();
      CX.shadowBlur=0;CX.font='12px serif';CX.textAlign='center';CX.fillText('★',cx+c.w/2,cy-8);
    } else {
      // Normal ground coins
      const sp=Math.abs(Math.cos(c.t*2));
      const cg=CX.createRadialGradient(cx+c.w/2,cy+c.h/2,0,cx+c.w/2,cy+c.h/2,c.w/2+2);
      cg.addColorStop(0,'#FFF8A0');cg.addColorStop(.5,'#FFE000');cg.addColorStop(1,'#AA7000');
      CX.fillStyle=cg;CX.beginPath();CX.ellipse(cx+c.w/2,cy+c.h/2,sp*(c.w/2)+1,c.h/2,0,0,Math.PI*2);CX.fill();
      CX.fillStyle='rgba(255,255,255,.45)';CX.beginPath();CX.ellipse(cx+c.w/2-2,cy+c.h/2-2,sp*c.w/5+1,c.h/5,0,0,Math.PI*2);CX.fill();
    }
    CX.restore();
  });

  // Pipes (themed)
  pipes.forEach(pp=>{
    const px=pp.x-camX;
    if(px>W+60||px<-80)return;
    const py=pp.y;
    const bg=lv.bg;
    if(nvDrawEntrada(pp,px,py,bg))return;   // arte nuevo: entradas de mina / pozo en lugar de tubos
    if(bg==='prairie' && NINJA_TILES.pipe && NINJA_TILES.pipe.complete && NINJA_TILES.pipe.naturalWidth>0){
      // ── AREA 1 — real mossy stone pipe art, 3-slice stretched to fit any pipe height ──
      const img=NINJA_TILES.pipe;
      const ar=img.naturalWidth/img.naturalHeight;
      const capH=Math.min(40, img.naturalHeight*0.22); // top collar slice (source px)
      const drawW=pp.w+10;
      const dx=px-5;
      CX.save();
      CX.imageSmoothingEnabled=true;
      // top collar (kept at native proportions)
      const capDrawH=capH*(drawW/(img.naturalWidth));
      CX.drawImage(img,0,0,img.naturalWidth,capH, dx,py,drawW,capDrawH);
      // stretchy body fills the rest of the pipe's height
      const bodyDrawY=py+capDrawH;
      const bodyDrawH=Math.max(0,pp.h-capDrawH);
      if(bodyDrawH>0){
        CX.drawImage(img,0,capH,img.naturalWidth,img.naturalHeight-capH, dx,bodyDrawY,drawW,bodyDrawH);
      }
      CX.restore();
      return;
    }
    if(bg==='night' && LAVA_TILES.pipe && LAVA_TILES.pipe.complete && LAVA_TILES.pipe.naturalWidth>0){
      // ── AREA 2 — real lava pipe art, 3-slice stretched to fit any pipe height ──
      const img=LAVA_TILES.pipe;
      const capH=Math.min(40, img.naturalHeight*0.22);
      const drawW=pp.w+10;
      const dx=px-5;
      CX.save();
      CX.imageSmoothingEnabled=true;
      const capDrawH=capH*(drawW/(img.naturalWidth));
      CX.drawImage(img,0,0,img.naturalWidth,capH, dx,py,drawW,capDrawH);
      const bodyDrawY=py+capDrawH;
      const bodyDrawH=Math.max(0,pp.h-capDrawH);
      if(bodyDrawH>0){
        CX.drawImage(img,0,capH,img.naturalWidth,img.naturalHeight-capH, dx,bodyDrawY,drawW,bodyDrawH);
      }
      CX.restore();
      return;
    }
    const pg=CX.createLinearGradient(px,0,px+pp.w,0);
    const [c1,c2,c3]=bg==='desert'?['#A05010','#D08020','#804010']:
                       bg==='jungle'?['#0A4400','#1A7800','#063300']:
                       ['#1A6600','#3CB800','#0E4400'];
    pg.addColorStop(0,c1);pg.addColorStop(.3,c2);pg.addColorStop(1,c3);
    CX.fillStyle=pg;CX.fillRect(px+4,py,pp.w-8,pp.h);
    const rg=CX.createLinearGradient(px,0,px+pp.w,0);
    rg.addColorStop(0,c3);rg.addColorStop(.3,c2);rg.addColorStop(1,c1);
    CX.fillStyle=rg;CX.fillRect(px,py,pp.w,18);
    CX.fillStyle='rgba(255,255,255,.18)';CX.fillRect(px+6,py+2,8,pp.h-4);
    CX.fillStyle='rgba(0,0,0,.35)';CX.fillRect(px+pp.w-10,py,6,pp.h);
  });

  // BULLETS — always visible with glow + solid core
  const _heavy=fxHeavy();
  bullets.forEach(b=>{
    const bsx=b.x-camX;
    if(bsx<-100||bsx>W+100)return;
    CX.save();
    const bs=b.style||'fire';
    const age=(Date.now()-b.spawnTime)/1000;
    // Trail — skipped while many projectiles are live (perf guard)
    if(fxHeavy() && !BULLET_SPR[bs]) b.trail.forEach(t=>{
      const tx=t.wx-camX;
      if(bs==='ice')CX.fillStyle='rgba(100,200,255,0.5)';
      else if(bs==='plasma')CX.fillStyle='rgba(180,0,255,0.5)';
      else if(bs==='bubble')CX.fillStyle='rgba(100,200,255,0.3)';
      else if(bs==='laser')CX.fillStyle='rgba(255,0,100,0.5)';
      else if(bs==='lightning'||bs==='thunder')CX.fillStyle='rgba(200,220,255,0.5)';
      else if(bs==='leaf')CX.fillStyle='rgba(50,200,50,0.5)';
      else if(bs==='skull')CX.fillStyle='rgba(150,255,150,0.4)';
      else if(bs==='magma')CX.fillStyle='rgba(255,80,0,0.5)';
      else if(bs==='star'||bs==='rainbow')CX.fillStyle=`hsla(${(Date.now()*.3+t.wx*.1)%360},100%,70%,0.5)`;
      else CX.fillStyle='rgba(255,120,0,0.5)';
      CX.globalAlpha=t.life*0.6;
      CX.beginPath();CX.arc(tx,t.y,t.r,0,Math.PI*2);CX.fill();
    });
    CX.globalAlpha=1;
    // Solid core — always 100% opaque regardless of life value
    if(_drawBulletSpr(bs,b,bsx)){ /* sprite PNG */
    } else if(bs==='fire'||bs==='magma'){
      CX.shadowColor=bs==='magma'?'#FF4400':'#FF8800'; CX.shadowBlur=_heavy?22:0;
      const fg=CX.createRadialGradient(bsx,b.y,0,bsx,b.y,b.r*2.5);
      fg.addColorStop(0,'rgba(255,255,180,.9)');fg.addColorStop(.4,'rgba(255,100,0,.7)');fg.addColorStop(1,'rgba(200,0,0,0)');
      CX.fillStyle=fg;CX.beginPath();CX.arc(bsx,b.y,b.r*2.5,0,Math.PI*2);CX.fill();
      CX.fillStyle=bs==='magma'?'#FF4400':'#FF8800';
      CX.beginPath();CX.arc(bsx,b.y,b.r,0,Math.PI*2);CX.fill();
      CX.fillStyle='#FFFFC0';CX.beginPath();CX.arc(bsx-b.r*.3,b.y-b.r*.3,b.r*.45,0,Math.PI*2);CX.fill();
    } else if(bs==='ice'){
      CX.shadowColor='#00CCFF';CX.shadowBlur=_heavy?20:0;
      CX.fillStyle='#AAEEFF';CX.beginPath();CX.arc(bsx,b.y,b.r,0,Math.PI*2);CX.fill();
      CX.fillStyle='#FFFFFF';CX.beginPath();CX.arc(bsx-b.r*.3,b.y-b.r*.3,b.r*.4,0,Math.PI*2);CX.fill();
    } else if(bs==='plasma'){
      CX.shadowColor='#CC00FF';CX.shadowBlur=_heavy?14:0;
      CX.fillStyle='#EE00FF';CX.beginPath();CX.arc(bsx,b.y,b.r,0,Math.PI*2);CX.fill();
      CX.fillStyle='#FFFFFF';CX.beginPath();CX.arc(bsx-b.r*.3,b.y-b.r*.3,b.r*.4,0,Math.PI*2);CX.fill();
    } else if(bs==='bubble'){
      CX.strokeStyle='rgba(100,220,255,.9)';CX.lineWidth=2.5;
      CX.beginPath();CX.arc(bsx,b.y,b.r,0,Math.PI*2);CX.stroke();
      CX.fillStyle='rgba(180,240,255,.4)';CX.beginPath();CX.arc(bsx,b.y,b.r,0,Math.PI*2);CX.fill();
      CX.fillStyle='rgba(255,255,255,.7)';CX.beginPath();CX.arc(bsx-b.r*.3,b.y-b.r*.3,b.r*.3,0,Math.PI*2);CX.fill();
    } else if(bs==='laser'){
      // Laser beam — draw as a horizontal line + core
      CX.shadowColor='#FF0066';CX.shadowBlur=_heavy?16:0;
      CX.strokeStyle='#FF0088';CX.lineWidth=5;
      CX.beginPath();CX.moveTo(bsx-b.vx*.5,b.y);CX.lineTo(bsx+b.vx*.5,b.y);CX.stroke();
      CX.fillStyle='#FFFFFF';CX.beginPath();CX.arc(bsx,b.y,b.r*.6,0,Math.PI*2);CX.fill();
    } else if(bs==='lightning'||bs==='thunder'){
      CX.shadowColor='#AADDFF';CX.shadowBlur=_heavy?18:0;
      CX.fillStyle='#DDEEFF';CX.beginPath();CX.arc(bsx,b.y,b.r,0,Math.PI*2);CX.fill();
      // Spark lines
      CX.strokeStyle='#FFFFFF';CX.lineWidth=2;
      for(let sp=0;sp<4;sp++){const a=sp*Math.PI*.5+Date.now()*.01;CX.beginPath();CX.moveTo(bsx,b.y);CX.lineTo(bsx+Math.cos(a)*b.r*1.8,b.y+Math.sin(a)*b.r*1.8);CX.stroke();}
    } else if(bs==='leaf'){
      CX.fillStyle='#44EE44';CX.beginPath();CX.ellipse(bsx,b.y,b.r*1.4,b.r*.7,b.vx>0?-.5:.5,0,Math.PI*2);CX.fill();
      CX.fillStyle='#88FF88';CX.beginPath();CX.arc(bsx-b.r*.2,b.y-b.r*.2,b.r*.35,0,Math.PI*2);CX.fill();
    } else if(bs==='skull'){
      CX.shadowColor='#00FF88';CX.shadowBlur=_heavy?12:0;
      CX.fillStyle='#CCFFCC';CX.beginPath();CX.arc(bsx,b.y,b.r,0,Math.PI*2);CX.fill();
      CX.fillStyle='#003300';CX.beginPath();CX.arc(bsx-3,b.y-2,2.5,0,Math.PI*2);CX.fill();
      CX.beginPath();CX.arc(bsx+3,b.y-2,2.5,0,Math.PI*2);CX.fill();
    } else if(bs==='star'){
      const sc2=Date.now()*.005;
      CX.fillStyle=`hsl(${sc2*50%360},100%,70%)`;
      CX.beginPath();
      for(let p=0;p<5;p++){const a=p*Math.PI*.4-Math.PI*.5+sc2;CX.lineTo(bsx+Math.cos(a)*b.r*1.6,b.y+Math.sin(a)*b.r*1.6);const a2=a+Math.PI*.2;CX.lineTo(bsx+Math.cos(a2)*b.r*.6,b.y+Math.sin(a2)*b.r*.6);}
      CX.closePath();CX.fill();
    } else if(bs==='rainbow'){
      const hue=(Date.now()*.2+b.x*.1)%360;
      CX.shadowColor=`hsl(${hue},100%,60%)`;CX.shadowBlur=_heavy?14:0;
      CX.fillStyle=`hsl(${hue},100%,65%)`;CX.beginPath();CX.arc(bsx,b.y,b.r,0,Math.PI*2);CX.fill();
      CX.fillStyle='#FFFFFF';CX.beginPath();CX.arc(bsx-b.r*.3,b.y-b.r*.3,b.r*.35,0,Math.PI*2);CX.fill();
    } else if(bs==='mega'){
      // Mega shoot — huge glowing rainbow ball
      const hue2=(Date.now()*.5+b.x*.2)%360;
      CX.shadowColor='#FFFFFF';CX.shadowBlur=_heavy?30:0;
      for(let ring=3;ring>=1;ring--){CX.globalAlpha=0.25+ring*.15;CX.fillStyle=`hsl(${(hue2+ring*30)%360},100%,60%)`;CX.beginPath();CX.arc(bsx,b.y,b.r*ring*.8,0,Math.PI*2);CX.fill();}
      CX.globalAlpha=1;CX.fillStyle='#FFFFFF';CX.beginPath();CX.arc(bsx,b.y,b.r*.5,0,Math.PI*2);CX.fill();
    } else if(bs==='spread'){
      // Triple spread shot — green triple ball
      CX.shadowColor='#00FF88';CX.shadowBlur=_heavy?16:0;
      CX.fillStyle='#00FF88';CX.beginPath();CX.arc(bsx,b.y,b.r*.85,0,Math.PI*2);CX.fill();
      CX.fillStyle='#AAFFCC';CX.beginPath();CX.arc(bsx-b.r*.3,b.y-b.r*.3,b.r*.4,0,Math.PI*2);CX.fill();
    } else if(bs==='gun'){
      // Gun bullet — small sharp brass casing style
      CX.shadowColor='#FFAA00';CX.shadowBlur=_heavy?12:0;
      CX.fillStyle='#FF8800';
      CX.beginPath();
      CX.ellipse(bsx, b.y, b.r*1.5, b.r*0.6, 0, 0, Math.PI*2);
      CX.fill();
      // Bright tip
      CX.fillStyle='#FFEE44';
      CX.beginPath();
      const tipX = bsx + (P.facing > 0 ? b.r*1.2 : -b.r*1.2);
      CX.arc(tipX, b.y, b.r*0.5, 0, Math.PI*2);
      CX.fill();
      // Speed streak lines behind
      CX.strokeStyle='rgba(255,160,0,0.55)';CX.lineWidth=1.5;
      for(let sl=1;sl<=3;sl++){
        const sx2 = bsx - P.facing*(b.r*1.5 + sl*5);
        CX.beginPath();CX.moveTo(sx2, b.y-sl);CX.lineTo(sx2+P.facing*-4,b.y-sl);CX.stroke();
      }
    } else if(bs==='kunai'){
      // Real thrown-weapon sprite (from the character's own sheet), spinning as it flies
      const kimg = NJ[b.char==='kage'?'black':'pink'].proj;
      if(kimg && kimg.complete && kimg.naturalWidth>0){
        const kAR=kimg.naturalWidth/kimg.naturalHeight;
        const kh=b.r*2.6, kw=kh*kAR;
        const spin=(Date.now()*0.02 + (b.spawnTime||0)*0.001)%(Math.PI*2);
        CX.save();
        CX.translate(bsx,b.y);
        CX.rotate(spin*(b.vx<0?-1:1));
        CX.shadowColor=NJ[b.char==='kage'?'black':'pink'].ribbonColors[0];CX.shadowBlur=_heavy?10:0;
        CX.drawImage(kimg,-kw/2,-kh/2,kw,kh);
        CX.restore();
      } else {
        CX.fillStyle='#FF6600';CX.beginPath();CX.arc(bsx,b.y,b.r,0,Math.PI*2);CX.fill();
      }
    } else {
      CX.fillStyle='#FF6600';CX.beginPath();CX.arc(bsx,b.y,b.r,0,Math.PI*2);CX.fill();
      CX.fillStyle='#FFFF00';CX.beginPath();CX.arc(bsx-b.r*.3,b.y-b.r*.3,b.r*.4,0,Math.PI*2);CX.fill();
    }
    CX.shadowBlur=_heavy?0:0; CX.globalAlpha=1;
    CX.restore();
  });
  enemies.forEach(e=>{
    if(!e.alive)return;
    const esx=e.x-camX+(e.slideIn||0)*60;  // slide-in offset from right
    if(esx>W+100||esx<-100)return;
    // Shadow under enemy
    CX.save();CX.globalAlpha=0.28*(1-(e.slideIn||0));
    CX.fillStyle='rgba(0,0,0,.6)';CX.beginPath();CX.ellipse(esx+e.w/2,e.groundY+e.h+5,(e.w*.52)*(1-(e.slideIn||0)*0.5),5,0,0,Math.PI*2);CX.fill();
    CX.restore();
    drawEnemy(e,esx,e.y,lv.bg);

    // Archetype badge — a quick visual tell so the player learns to read
    // enemy behavior at a glance instead of every enemy looking identical.
    if(e.elite && e.slideIn<=0.1){
      CX.save();
      CX.globalAlpha=0.9+Math.sin(Date.now()*0.006)*0.1;
      oTxt('👑',esx+e.w/2,e.y-10,'#FFD700',Math.max(13,Math.floor(e.w*.4)),'center',3,'rgba(0,0,0,.75)');
      CX.restore();
    } else if(e.archetype==='fast' && e.slideIn<=0.1){
      CX.save();
      CX.globalAlpha=0.85+Math.sin(Date.now()*0.02)*0.15;
      oTxt('⚡',esx+e.w/2,e.y-8,'#FFEE00',Math.max(10,Math.floor(e.w*.38)),'center',3,'rgba(0,0,0,.7)');
      CX.restore();
    } else if(e.archetype==='skittish' && e.slideIn<=0.1){
      CX.save();
      CX.globalAlpha=e.retreating?0.95:0.55;
      oTxt(e.retreating?'↩':'?',esx+e.w/2,e.y-8,'#88EEFF',Math.max(9,Math.floor(e.w*.34)),'center',3,'rgba(0,0,0,.7)');
      CX.restore();
    }

    // Distance danger indicator — small colored dot above enemy showing proximity
    if(!e.beingQ && e.slideIn <= 0.1) {
      const dist = Math.abs((esx + e.w/2) - (P.x - camX + P.w/2));
      const proximity = Math.max(0, 1 - dist / (W * 0.6));
      if(proximity > 0.1) {
        CX.save();
        // Pulsing ring around enemy when close
        const ringR = e.w * 0.65 + Math.sin(Date.now() * 0.008) * 3;
        CX.globalAlpha = proximity * (0.4 + Math.sin(Date.now() * 0.012) * 0.25);
        CX.strokeStyle = proximity > 0.7 ? '#FF2244' : proximity > 0.4 ? '#FF8800' : '#FFD700';
        CX.lineWidth = 2;
        CX.beginPath(); CX.arc(esx + e.w/2, e.y + e.h/2, ringR, 0, Math.PI*2); CX.stroke();
        CX.restore();
      }
    }
  });
  // Death animations — falling/dust frames that play out after killEnemy(),
  // instead of the enemy just vanishing the instant the quiz is answered.
  deathAnims.forEach(d=>{
    const dsx=d.x-camX;
    if(dsx>W+100||dsx<-100)return;
    const spr=EN1B[d.type]||EN2B[d.type]; if(!spr)return;
    const half=22, img = d.t<half ? spr.die[0] : spr.die[1];
    if(!(img&&img.complete&&img.naturalWidth>0))return;
    const ar=img.naturalWidth/img.naturalHeight;
    const dh=d.h*1.5, dw=dh*ar;
    const fadeStart=30;
    const alpha = d.t<fadeStart ? 1 : Math.max(0,1-(d.t-fadeStart)/(44-fadeStart));
    CX.save();
    CX.globalAlpha=alpha;
    CX.imageSmoothingEnabled=true;
    if(d.dir>0){ CX.translate(dsx+d.w/2,0);CX.scale(-1,1);CX.translate(-(dsx+d.w/2),0); }
    CX.drawImage(img, dsx+d.w/2-dw/2, d.y+d.h-dh, dw, dh);
    CX.restore();
  });
  drawFlag(flagX-camX);

  if(P.alive){
    // Proximity danger vignette — red tint when enemy very close
    let minEnemyDist = 9999;
    enemies.forEach(e => {
      if(!e.alive) return;
      const d = Math.abs((e.x - camX + e.w/2) - (P.x - camX + P.w/2));
      if(d < minEnemyDist) minEnemyDist = d;
    });
    if(minEnemyDist < 90 && P.iframes === 0) {
      CX.save();
      CX.globalAlpha = (1 - minEnemyDist/90) * 0.18;
      CX.fillStyle = 'rgba(255,0,0,1)';
      CX.fillRect(0, 0, W, H);
      CX.restore();
    }
    if(P.iframes>0&&Math.floor(P.iframes/6)%2===0)CX.globalAlpha=0.35;
    drawPlayer(P.x-camX,P.y,P.facing,P.vx,P.onGround,P.starOn);
    CX.globalAlpha=1;
    CX.fillStyle='rgba(0,0,0,.2)';CX.beginPath();CX.ellipse(P.x-camX+P.w/2,groundY()+2,16,5,0,0,Math.PI*2);CX.fill();
  }

  // ATTACK INDICATOR near enemy (outlined so it's always visible)
  if(!AQ&&GS.running){
    let near=false;
    enemies.forEach(e=>{
      if(!e.alive||e.beingQ)return;
      if(Math.hypot((e.x-camX+e.w/2)-(P.x-camX+P.w/2),(e.y+e.h/2)-(P.y+P.h/2))<145)near=true;
    });
    if(near){
      CX.save();
      CX.globalAlpha=.85+Math.sin(Date.now()*.006)*.15;
      const fs=Math.floor(W*.012);
      oTxt('⚔️ F/CTRL=ATACAR  X=TRIPLE',P.x-camX+P.w/2,P.y-16,'#FFE000',fs,'center',4,'rgba(0,0,0,.95)');
      CX.restore();
    }
    // Power-up status is now shown as DOM pills (#powerPills) — no canvas overlay needed
  }

  // LEVEL 1 TUTORIAL OVERLAY — top-right box, first 8 seconds
  if(GS.phase==='easy'&&GS.level===0&&!('ontouchstart' in window)&&!(navigator.maxTouchPoints>0)){   // guía de teclado: no se muestra en pantallas táctiles
    const elT=(Date.now()-GS.lvStart)/1000;
    if(elT<8){
      const fade=elT<5?1:Math.max(0,1-(elT-5)/3);
      const fs=Math.floor(W*.009);
      const bw=Math.min(W*.42,295);
      const bx=W-bw-12,by=36;
      CX.save();
      CX.globalAlpha=fade*.92;
      CX.fillStyle='rgba(0,0,20,.9)';
      CX.beginPath();if(CX.roundRect)CX.roundRect(bx,by,bw,128,9);else CX.rect(bx,by,bw,128);
      CX.fill();
      CX.strokeStyle='#00AAFF';CX.lineWidth=2;CX.stroke();
      // Top accent line
      CX.strokeStyle='#FFD700';CX.lineWidth=2;
      CX.beginPath();CX.moveTo(bx+14,by);CX.lineTo(bx+bw-14,by);CX.stroke();
      // Text rows — white fill, black stroke = always readable
      oTxt('🎮 CONTROLES:',bx+12,by+19,'#00D4FF',fs,'left',3);
      oTxt('← → / A D  Mover     ↑/W/ESP Saltar',bx+12,by+37,'#FFFFFF',fs*.9,'left',3);
      oTxt('F / CTRL  ⚔️  Ataque     X  ✨  Triple',bx+12,by+55,'#FF9944',fs*.9,'left',3);
      oTxt('⬆️⬇️=Subir/bajar escalera  P=PAUSA',bx+12,by+73,'#88FF88',fs*.9,'left',3);
      oTxt('Recoge ⬆️=GIGANTE  ⬇️=MINI  ☄️=METEOROS',bx+12,by+91,'#FFD700',fs*.85,'left',3);
      oTxt('Plataformas con ▶ se mueven! ☝=Escalera',bx+12,by+109,'#FF88AA',fs*.85,'left',3);
      CX.restore();
    }
  }

  // PROGRESS BAR
  const pct=Math.min(1,GS.qIdx/curLV().qs);
  const pbx=W*.08, pby=H-13, pbw=W*.84, pbh=9;
  CX.fillStyle='rgba(0,0,0,.7)';
  if(CX.roundRect){ CX.beginPath();CX.roundRect(pbx,pby,pbw,pbh,4);CX.fill(); }
  else { CX.fillRect(pbx,pby,pbw,pbh); }
  const pbg=CX.createLinearGradient(pbx,0,pbx+pbw,0);
  pbg.addColorStop(0,'#CC44FF');pbg.addColorStop(.5,'#0088FF');pbg.addColorStop(1,'#00D4FF');
  // Animated shimmer on progress bar
  const shimX = ((Date.now()*.001)%1)*pbw*pct;
  CX.fillStyle=pbg;
  if(CX.roundRect){ CX.beginPath();CX.roundRect(pbx,pby,pbw*pct,pbh,4);CX.fill(); }
  else { CX.fillRect(pbx,pby,pbw*pct,pbh); }
  // Shimmer
  if(pct>0.05){
    CX.save();CX.globalAlpha=0.4;
    CX.fillStyle='rgba(255,255,255,.6)';
    const grd=CX.createLinearGradient(pbx+shimX-20,0,pbx+shimX+20,0);
    grd.addColorStop(0,'rgba(255,255,255,0)');grd.addColorStop(.5,'rgba(255,255,255,.6)');grd.addColorStop(1,'rgba(255,255,255,0)');
    CX.fillStyle=grd;
    CX.fillRect(pbx,pby,pbw*pct,pbh);
    CX.restore();
  }
  // Glow on bar end
  CX.save();CX.globalAlpha=0.6+Math.sin(Date.now()*.005)*.3;
  CX.shadowColor='#00D4FF';CX.shadowBlur=10;
  CX.fillStyle='#00FFFF';CX.fillRect(pbx+pbw*pct-2,pby,4,pbh);
  CX.restore();
  // Border
  CX.strokeStyle='rgba(0,200,255,.5)';CX.lineWidth=1;CX.strokeRect(pbx,pby,pbw,pbh);
  // Text
  const fsP=Math.floor(W*.009);
  oTxt(`${GS.qIdx}/${curLV().qs} preguntas`,W/2,H-17,'#FFFFFF',fsP,'center',3);

  // ENEMY INCOMING warning (screen is clear, player advancing, next enemy ready)
  const visN = enemies.filter(e=>e.alive).length;
  if(visN === 0 && GS._spawnTimer < 120 && !GS.allQsDone && (GS._totalSpawned||0) < curLV().qs + 5) {
    const warnAlpha = 0.4 + Math.sin(Date.now()*.025)*.35;
    CX.save(); CX.globalAlpha = warnAlpha;
    oTxt('⚠ ENEMIGO AVANZANDO...', W/2, H*.35, '#FF8800', Math.floor(W*.011), 'center', 4, 'rgba(0,0,0,.9)');
    CX.restore();
  }
  // PRESSURE indicator: enemies accumulating
  if(visN >= 4) {
    const pAlpha = 0.5 + Math.sin(Date.now()*.04)*.4;
    CX.save(); CX.globalAlpha = pAlpha;
    oTxt(`⚠ ${visN} ENEMIGOS EN PANTALLA`, W/2, H*.28, '#FF2244', Math.floor(W*.010), 'center', 4, 'rgba(0,0,0,.95)');
    CX.restore();
  }

  // RIGHT-EDGE DANGER INDICATOR — shows when enemies are close from the front
  const rightEdgeEnemy = enemies.find(e => e.alive && (e.x - camX) > W - 80 && (e.x - camX) < W + 150);
  if(rightEdgeEnemy || (GS._spawnTimer < 80 && visN === 0 && !GS.allQsDone)) {
    const dPulse = 0.4 + Math.sin(Date.now()*.03)*.35;
    CX.save();
    CX.globalAlpha = dPulse;
    // Red gradient from right edge
    const dGrad = CX.createLinearGradient(W-35, 0, W, 0);
    dGrad.addColorStop(0, 'rgba(255,40,0,0)');
    dGrad.addColorStop(1, 'rgba(255,40,0,.55)');
    CX.fillStyle = dGrad;
    CX.fillRect(W-35, 0, 35, H);
    // Arrow triangles
    for(let ay=H*.2; ay<H*.85; ay+=H*.18){
      CX.fillStyle=`rgba(255,100,0,${dPulse*.8})`;
      CX.beginPath();CX.moveTo(W-28,ay-12);CX.lineTo(W-6,ay);CX.lineTo(W-28,ay+12);CX.closePath();CX.fill();
    }
    CX.restore();
  }

  // FLAG PROMPT — outlined big text
  if((GS.allQsDone||_ADMIN)&&!GS.doneFired){
    CX.save();
    CX.globalAlpha=.9+Math.sin(Date.now()*.006)*.1;
    const fsF=Math.floor(W*.014);
    oTxt('🏁  ¡CORRE A LA BANDERA!',W/2,62,'#FFE040',fsF,'center',5,'rgba(0,0,0,.98)');
    CX.restore();
  }
  // BLOCKED FLAG MESSAGE
  if(!GS.allQsDone&&!_ADMIN&&!GS.doneFired){
    const rem=curLV().qs-GS.qIdx, fsx=flagX-camX;
    if(fsx>0&&fsx<W+100){
      CX.save();
      CX.globalAlpha=.8+Math.sin(Date.now()*.008)*.2;
      oTxt(`🔒 FALTAN ${rem} PREGUNTA${rem!==1?'S':''}`,fsx,groundY()-62,'#FF4444',Math.floor(W*.011),'center',5,'rgba(0,0,0,.98)');
      oTxt('DERROTA ENEMIGOS PRIMERO',fsx,groundY()-40,'#FFAA00',Math.floor(W*.009),'center',4,'rgba(0,0,0,.95)');
      CX.restore();
    }
  }

  // ── FOREGROUND GRASS ── real painted grass, drawn as
  // the very last thing so it sits IN FRONT of the player/enemies —
  // ground-level "closer than the camera" depth that nothing else in the
  // scene provides. Tiled across the screen width, anchored to the ground.
  if(lv.bg==='prairie' && PRAIRIE_SKY.grass.complete && PRAIRIE_SKY.grass.naturalWidth>0){
    CX.save();
    const gImg=PRAIRIE_SKY.grass, gAr=gImg.naturalWidth/gImg.naturalHeight;
    const gH=Math.min(H*.16,92), gW=gH*gAr;
    const gOff=((-camX*0.15)%gW+gW)%gW;
    CX.globalAlpha=0.94;
    for(let gx=-gOff-gW; gx<W+gW; gx+=gW){
      CX.drawImage(gImg,0,0,gImg.naturalWidth,gImg.naturalHeight,gx,H-gH+6,gW,gH);
    }
    CX.restore();
  }
}

// ── DRAW HELPERS ──
function drawCloud(cx,cy,w,h,col){
  // Multi-puff fluffy cloud
  CX.fillStyle=col;
  // Main body
  CX.beginPath();CX.ellipse(cx,cy,w*.5,h*.38,0,0,Math.PI*2);CX.fill();
  // Top puffs
  CX.beginPath();CX.ellipse(cx-w*.18,cy-h*.25,w*.28,h*.4,0,0,Math.PI*2);CX.fill();
  CX.beginPath();CX.ellipse(cx+w*.16,cy-h*.28,w*.24,h*.36,-0.1,0,Math.PI*2);CX.fill();
  // Side puffs
  CX.beginPath();CX.ellipse(cx-w*.36,cy,w*.2,h*.3,0.15,0,Math.PI*2);CX.fill();
  CX.beginPath();CX.ellipse(cx+w*.36,cy-h*.1,w*.18,h*.28,-0.1,0,Math.PI*2);CX.fill();
  // Soft shadow underneath
  CX.fillStyle='rgba(0,0,0,.07)';CX.beginPath();CX.ellipse(cx,cy+h*.2,w*.47,h*.16,0,0,Math.PI*2);CX.fill();
  // Inner highlight (top-left catch light)
  const hlCol=col.startsWith('rgba')?'rgba(255,255,255,.15)':'rgba(255,255,255,.2)';
  CX.fillStyle=hlCol;CX.beginPath();CX.ellipse(cx-w*.12,cy-h*.18,w*.2,h*.18,0,0,Math.PI*2);CX.fill();
}
// ── AREA 1 — landmark decorations (torii gate, lantern posts, bamboo,
// cherry-blossom tree) drawn at fixed world spots, anchored to the local
// ground height so they sit correctly on flat ground or on a mesa. ──
const PRAIRIE_DECOR=[
  {x:55,  type:'torii',  h:150},   // welcome gate right at the spawn point
  {x:1050,type:'bamboo', h:130},   // between Mesa A and the x=1600 elevator
  {x:1980,type:'lantern',h:120},   // atop Mesa B
  {x:2520,type:'lantern',h:120},   // beside the sky-bridge, guiding to the portal
  {x:3520,type:'bamboo', h:130},   // atop Mesa C
  {x:4450,type:'lantern',h:120},   // final stretch landmark
  {x:5280,type:'cherryTree',h:210},// flourish near the level's end
];
// ── AREA 2 — same landmark positions, reskinned lava-temple pieces (torii,
// lantern post, guardian dog statue, bamboo, red maple tree). ──
const NIGHT_DECOR=[
  {x:55,  type:'torii',  h:150},
  {x:1050,type:'dog',    h:110},
  {x:1980,type:'lantern',h:150},
  {x:2520,type:'lantern',h:150},
  {x:3520,type:'bamboo', h:130},
  {x:4450,type:'dog',    h:110},
  {x:5280,type:'maple',  h:200},
];
function drawPrairieDecor(){
  // Spike traps — jagged dark stone with a red-glint highlight (Area 1) or
  // the real spike-trap sprite (Area 2), sitting on the local ground surface.
  const isNight=curLV().bg==='night';
  areaSpikes.forEach(sp=>{
    const sx=sp.x-camX;
    if(sx>W+60||sx+sp.w<-60)return;
    const gTop=groundYAt(sp.x);
    if(isNight && LAVA_TILES.spikeTrap && LAVA_TILES.spikeTrap.complete && LAVA_TILES.spikeTrap.naturalWidth>0){
      const img=LAVA_TILES.spikeTrap;
      const ar=img.naturalWidth/img.naturalHeight;
      const dh=Math.min(46, sp.w/ar*1.3);
      CX.save();
      CX.imageSmoothingEnabled=true;
      CX.drawImage(img, sx, gTop-dh, sp.w, dh);
      CX.restore();
      return;
    }
    const n=Math.max(2,Math.round(sp.w/16));
    const spikeW=sp.w/n;
    CX.save();
    for(let i=0;i<n;i++){
      const bx0=sx+i*spikeW, bx1=bx0+spikeW, bxm=(bx0+bx1)/2;
      CX.fillStyle='#0E0812';
      CX.beginPath();CX.moveTo(bx0+1,gTop);CX.lineTo(bxm,gTop-spikeW*1.15);CX.lineTo(bx1-1,gTop);CX.closePath();CX.fill();
      CX.fillStyle='rgba(255,60,70,.55)';
      CX.beginPath();CX.moveTo(bxm-1.5,gTop-spikeW*0.35);CX.lineTo(bxm,gTop-spikeW*1.15);CX.lineTo(bxm+1.5,gTop-spikeW*0.35);CX.closePath();CX.fill();
    }
    CX.fillStyle='rgba(0,0,0,.5)';CX.fillRect(sx,gTop-2,sp.w,3);
    CX.restore();
  });
  const decorList = isNight ? NIGHT_DECOR : PRAIRIE_DECOR;
  decorList.forEach(d=>{
    const sx=d.x-camX;
    if(sx<-160||sx>W+160)return;
    const img = isNight ? (
                d.type==='torii'?LAVA_TILES.torii
              : d.type==='lantern'?LAVA_TILES.lanternPost
              : d.type==='bamboo'?LAVA_TILES.bamboo
              : d.type==='dog'?LAVA_TILES.dogStatue
              : LAVA_TILES.mapleTree
              ) : (
                d.type==='torii'?NINJA_TILES.torii
              : d.type==='lantern'?NINJA_TILES.lanternPost
              : d.type==='bamboo'?NINJA_TILES.bamboo
              : NINJA_TILES.cherryTree
              );
    if(!(img&&img.complete&&img.naturalWidth>0))return;
    const ar=img.naturalWidth/img.naturalHeight;
    const dh=d.h, dw=dh*ar;
    const groundTop=groundYAt(d.x);
    const dy=groundTop-dh+6; // small overlap so the base sits IN the grass, not floating above it
    CX.save();
    CX.imageSmoothingEnabled=true;
    CX.globalAlpha=0.96;
    CX.drawImage(img,sx-dw/2,dy,dw,dh);
    CX.restore();
  });
}
// ── TORNEO CLÁSICO · ARTE NUEVO: suelo continuo, entradas de enemigos (antes tubos) ──
// Las imágenes salen de los mundos nuevos (assets/nivel1, nivel7). El suelo es una franja de terreno con relieve, no una fila de cuadros.
const NV_IMG={};
function nvImg(r){
  if(!NV_IMG[r]){
    const i=_img('assets/'+r+'.png');
    // si una imagen falla al cargar (red lenta o cortada), se reintenta una vez antes de volver al arte de respaldo
    i.addEventListener('error',()=>{ if(!i._nvRetry){ i._nvRetry=1; setTimeout(()=>{ i.src='assets/'+r+'.png?r=1'; },500); } });
    NV_IMG[r]=i;
  }
  return NV_IMG[r];
}
const NV_SUELO={   // [imagen, tinte opcional [r,g,b,alfa]]
  prairie:['nivel1/terreno/suelo_bosque'],
  jungle:['nivel1/terreno_extra/suelo_bosque_lajas'],
  night:['nivel1/terreno/suelo_azotea'],
  water:['nivel1/terreno/suelo_cueva'],
  ice:['nivel1/terreno/suelo_cueva',[205,240,255,.42]],
  desert:['nivel1/terreno/suelo_azotea',[255,160,50,.42]],
  neon_city:['nivel1/terreno/alero_tejas',[190,60,255,.42]],
  space:['nivel1/terreno/suelo_cueva',[150,90,255,.45]],
  galaxy:['nivel1/terreno/suelo_cueva',[120,70,255,.5]],
  lava:['nivel1/terreno/suelo_cueva',[255,90,20,.45]],
  hell:['nivel1/terreno/suelo_azotea',[255,60,30,.45]],
  crypt:['nivel1/terreno/suelo_cueva',[90,40,140,.5]],
  storm:['nivel1/terreno/suelo_azotea',[90,140,220,.4]],
  boss:['nivel1/terreno/suelo_azotea',[200,30,60,.45]],
  castle:['nivel1/terreno/suelo_azotea'],
};
const NV_ENTRADA={prairie:'nivel7/obstaculos/mina_intacta',jungle:'nivel7/obstaculos/cuenca_vacia',desert:'nivel7/obstaculos/mina_derrumbada',night:'nivel7/obstaculos/mina_cargada'};
Object.keys(NV_SUELO).forEach(k=>nvImg(NV_SUELO[k][0]));Object.keys(NV_ENTRADA).forEach(k=>nvImg(NV_ENTRADA[k]));
const NV_TILES={};
function nvTile(bg){
  const k=(bg in NV_SUELO)?bg:'castle'; if(NV_TILES[k]) return NV_TILES[k];
  const d=NV_SUELO[k], im=nvImg(d[0]); if(!im.complete||!im.naturalWidth) return null;
  let c=im;
  if(d[1]){ const cv=document.createElement('canvas'); cv.width=im.naturalWidth; cv.height=im.naturalHeight; const x=cv.getContext('2d'); x.drawImage(im,0,0); x.globalCompositeOperation='source-atop'; x.fillStyle='rgba('+d[1][0]+','+d[1][1]+','+d[1][2]+','+d[1][3]+')'; x.fillRect(0,0,cv.width,cv.height); c=cv; }
  return NV_TILES[k]=c;
}
function nvDrawGround(pl,bg,px,py){
  const t=nvTile(bg);
  if(!t){ const k=(bg in NV_SUELO)?bg:'castle', im0=nvImg(NV_SUELO[k][0]); return !im0.complete; }   // mientras carga no se dibuja el suelo viejo; si la imagen falla, se usa el de siempre
  const iw=t.naturalWidth||t.width, ih=t.naturalHeight||t.height, ex=Math.round(iw*.012), sw=iw-ex*2;
  const dh=Math.min(Math.max(pl.h,96),150), dw=dh*sw/ih, top=py-6, rest=pl.h+6-dh;
  CX.save(); CX.shadowBlur=0; CX.shadowColor='rgba(0,0,0,0)';
  CX.beginPath(); CX.rect(px,py-16,pl.w,pl.h+16); CX.clip();
  const x0=Math.floor(Math.max(pl.x,camX-dw)/dw)*dw, x1=Math.min(pl.x+pl.w,camX+W+dw);
  for(let wx=x0;wx<x1;wx+=dw){
    const sx=Math.round(wx-camX);
    CX.drawImage(t,ex,0,sw,ih,sx,top,Math.ceil(dw)+1,dh);
    if(rest>0) CX.drawImage(t,ex,ih*.8,sw,ih*.2,sx,top+dh-1,Math.ceil(dw)+1,rest+1);   // relleno hacia abajo con la parte baja del terreno
  }
  CX.restore(); return true;
}
function nvDrawEntrada(pp,px,py,bg){
  const im=nvImg(NV_ENTRADA[bg]||NV_ENTRADA.prairie); if(!im.complete) return true; if(!im.naturalWidth) return false;
  const w=pp.w*2.0, h=w*im.naturalHeight/im.naturalWidth, bottom=py+pp.h+4;
  CX.save(); CX.shadowColor='rgba(0,0,0,.45)'; CX.shadowBlur=8; CX.drawImage(im,px+pp.w/2-w/2,bottom-h,w,h); CX.restore(); return true;
}
function drawPlatform(pl,bg,platStyle){
  const px=pl.x-camX,py=pl.y;
  if(px+pl.w<-50||px>W+50)return;
  // Sky zone platforms — only visible when in sky zone, drawn as cloud platforms
  if(pl.isSkyZone){
    if(!_skyZone)return;
    const t2=Date.now()*.001;
    const isHigh = pl.skyRow==='high';
    CX.save();
    CX.shadowColor= isHigh ? '#FFD700' : '#88CCFF';
    CX.shadowBlur=16;
    // Fluffy cloud puffs on top
    CX.fillStyle = isHigh ? 'rgba(255,248,180,1)' : 'rgba(235,248,255,1)';
    const puffCount = Math.max(3, Math.floor(pl.w/60));
    CX.beginPath();
    for(let pi=0;pi<puffCount;pi++){
      const puffX = px+30+pi*((pl.w-60)/(Math.max(puffCount-1,1)));
      const puffR = 24+Math.sin(t2*1.5+pi)*2;
      CX.ellipse(puffX, py+6, puffR, 20, 0, 0, Math.PI*2);
    }
    CX.fill();
    // Solid rectangular body underneath — this is what the player stands on
    CX.fillStyle = isHigh ? 'rgba(255,235,80,.98)' : 'rgba(200,235,255,.98)';
    CX.fillRect(px, py+12, pl.w, pl.h);
    // CLEAR bright top edge line — the exact standing surface
    CX.strokeStyle = isHigh ? '#FFC000' : '#55AAEE';
    CX.lineWidth=4;
    CX.beginPath(); CX.moveTo(px+2,py+12); CX.lineTo(px+pl.w-2,py+12); CX.stroke();
    // Small sparkle hint (not a star — real stars are drawn separately above)
    CX.font='11px serif'; CX.textAlign='center';
    if(isHigh){
      CX.globalAlpha=0.5+Math.sin(t2*3+px*.01)*0.3;
      CX.fillText('✨', px+pl.w/2, py-2+Math.sin(t2*3)*3);
    } else {
      CX.globalAlpha=0.4+Math.sin(t2*2+px*.01)*0.25;
      CX.fillText('☁️', px+pl.w/2, py-1+Math.sin(t2*2)*2);
    }
    CX.shadowBlur=0;
    CX.restore();
    return;
  }
  // Sky portal platform — invisible solid (drawn by drawSkyZonePortal instead)
  if(pl.isSkyPortal)return;
  const style=platStyle||'grass';
  // Moving platform glow effect
  if(pl.moving){
    CX.save();
    const mvPulse=0.4+Math.sin(Date.now()*.004)*0.3;
    CX.shadowColor=pl.mvType==='elevator'?'#00FFAA':'#FFAA00';
    CX.shadowBlur=8+mvPulse*6;
    CX.globalAlpha=1;
  }
  if(pl.type==='ground' && nvDrawGround(pl,bg,px,py)){ if(pl.moving)CX.restore(); return; }   // suelo nuevo (sin filas de ladrillos)
  // ── AREA 1 — Japanese/ninja temple tileset (real art) ──
  if(bg==='prairie'){
    if(pl.type==='ground'){
      // Ground is drawn as ONE continuous mossy-stone landmass: a single row
      // of the moss-cap tile along the top, then a solid dark-stone fill
      // beneath — NOT the tile repeated all the way down (that read as a
      // stack of separate little blocks / "small mountains" instead of solid
      // terrain).
      const img = NINJA_TILES.ground;
      const capH = 46; // visible moss-cap height for this strip
      if(img && img.complete && img.naturalWidth>0){
        const ar = img.naturalWidth/img.naturalHeight;
        const tileW = capH*ar;
        CX.save();
        CX.shadowBlur=0; CX.shadowColor='rgba(0,0,0,0)';
        CX.beginPath();CX.rect(px,py,pl.w,pl.h);CX.clip();
        // Solid dark-stone body first (fills all the way down, one continuous mass)
        const dirtGrad=CX.createLinearGradient(0,py+capH,0,py+pl.h);
        dirtGrad.addColorStop(0,'#4A3654');
        dirtGrad.addColorStop(1,'#1C1424');
        CX.fillStyle=dirtGrad;
        CX.fillRect(px,py+capH*0.5,pl.w,pl.h-capH*0.5);
        // A few subtle darker texture streaks so the stone isn't a flat dead fill
        CX.fillStyle='rgba(0,0,0,.18)';
        for(let sx=Math.floor(px/38)*38; sx<px+pl.w; sx+=38){
          CX.fillRect(sx+6,py+capH+10,10,pl.h);
        }
        // Moss-cap strip tiled along the top only
        const worldStartX = pl.x - (((pl.x%tileW)+tileW)%tileW);
        const startX = worldStartX - camX;
        for(let xx=startX; xx<px+pl.w; xx+=tileW){
          CX.drawImage(img,xx,py,tileW,capH);
        }
        CX.restore();
        CX.fillStyle='rgba(180,255,180,.10)';CX.fillRect(px,py,pl.w,2);
      }
      return;
    }
    const img = NINJA_TILES.platLong;
    if(img && img.complete && img.naturalWidth>0){
      const tileH = 30;
      const ar = img.naturalWidth/img.naturalHeight;
      const tileW = tileH*ar;
      // Stamp tiles with NO shadow/glow — the outer pl.moving block above set a
      // shadow that would otherwise outline every single tile (that's the
      // "broken seam" look). We suspend it here and re-apply a single clean
      // glow around the whole platform afterward instead.
      CX.save();
      CX.shadowBlur=0; CX.shadowColor='rgba(0,0,0,0)';
      CX.beginPath();CX.rect(px,py,pl.w,pl.h);CX.clip();
      // World-space tile phase (keyed off pl.x, not screen px) so tiles line
      // up consistently across adjacent platform/ground pieces regardless of
      // camera scroll or where each piece's own edge happens to fall.
      const worldStartX = pl.x - (((pl.x%tileW)+tileW)%tileW);
      const startX = worldStartX - camX;
      for(let yy=py; yy<py+pl.h; yy+=tileH){
        for(let xx=startX; xx<px+pl.w; xx+=tileW){
          CX.drawImage(img,xx,yy,tileW,tileH);
        }
      }
      CX.restore();
      if(pl.moving){
        // One clean outline around the whole shape — not per-tile
        CX.save();
        CX.shadowColor=pl.mvType==='elevator'?'#00FFAA':'#FFAA00';
        CX.shadowBlur=8;
        CX.strokeStyle=pl.mvType==='elevator'?'#00FFAA':'#FFAA00';
        CX.lineWidth=2;CX.globalAlpha=0.9;
        CX.strokeRect(px+1,py+1,pl.w-2,pl.h-2);
        CX.restore();
      }
      // subtle top-edge highlight so the seam between tiles blends together
      CX.fillStyle='rgba(180,255,180,.10)';CX.fillRect(px,py,pl.w,2);
    }
    if(pl.moving) CX.restore();
    return;
  }
  // ── AREA 2 — lava/volcanic ninja temple tileset (real art) ──
  if(_platSpr(pl,style,px,py)){ if(pl.moving) CX.restore(); return; }
  if(bg==='night'){
    if(pl.type==='ground'){
      const img = LAVA_TILES.ground;
      const capH = 46;
      if(img && img.complete && img.naturalWidth>0){
        const ar = img.naturalWidth/img.naturalHeight;
        const tileW = capH*ar;
        CX.save();
        CX.shadowBlur=0; CX.shadowColor='rgba(0,0,0,0)';
        CX.beginPath();CX.rect(px,py,pl.w,pl.h);CX.clip();
        // Solid dark volcanic-rock body (fills all the way down)
        const dirtGrad=CX.createLinearGradient(0,py+capH,0,py+pl.h);
        dirtGrad.addColorStop(0,'#3A1616');
        dirtGrad.addColorStop(1,'#160707');
        CX.fillStyle=dirtGrad;
        CX.fillRect(px,py+capH*0.5,pl.w,pl.h-capH*0.5);
        // Glowing ember cracks instead of plain streaks
        CX.fillStyle='rgba(255,110,20,.28)';
        for(let sx=Math.floor(px/38)*38; sx<px+pl.w; sx+=38){
          CX.fillRect(sx+6,py+capH+10,10,pl.h);
        }
        const worldStartX = pl.x - (((pl.x%tileW)+tileW)%tileW);
        const startX = worldStartX - camX;
        for(let xx=startX; xx<px+pl.w; xx+=tileW){
          CX.drawImage(img,xx,py,tileW,capH);
        }
        CX.restore();
        CX.fillStyle='rgba(255,160,60,.16)';CX.fillRect(px,py,pl.w,2);
      }
      return;
    }
    const img = LAVA_TILES.platLong;
    if(img && img.complete && img.naturalWidth>0){
      const tileH = 30;
      const ar = img.naturalWidth/img.naturalHeight;
      const tileW = tileH*ar;
      CX.save();
      CX.shadowBlur=0; CX.shadowColor='rgba(0,0,0,0)';
      CX.beginPath();CX.rect(px,py,pl.w,pl.h);CX.clip();
      const worldStartX = pl.x - (((pl.x%tileW)+tileW)%tileW);
      const startX = worldStartX - camX;
      for(let yy=py; yy<py+pl.h; yy+=tileH){
        for(let xx=startX; xx<px+pl.w; xx+=tileW){
          CX.drawImage(img,xx,yy,tileW,tileH);
        }
      }
      CX.restore();
      if(pl.moving){
        CX.save();
        CX.shadowColor=pl.mvType==='elevator'?'#00FFAA':'#FFAA00';
        CX.shadowBlur=8;
        CX.strokeStyle=pl.mvType==='elevator'?'#00FFAA':'#FFAA00';
        CX.lineWidth=2;CX.globalAlpha=0.9;
        CX.strokeRect(px+1,py+1,pl.w-2,pl.h-2);
        CX.restore();
      }
      CX.fillStyle='rgba(255,160,60,.16)';CX.fillRect(px,py,pl.w,2);
    }
    if(pl.moving) CX.restore();
    return;
  }
  if(pl.type==='ground'){
    const lv=curLV();
    const gc=lv.groundColor||['#D09060','#A85828','#804010'];
    // Only draw visible top strip (30px) with detail, rest is flat deep color
    const STRIP=30; // visible dirt strip height
    // Deep fill (below the strip) — flat dark color, no lines
    CX.fillStyle=gc[2];
    CX.fillRect(px,py+STRIP,pl.w,pl.h-STRIP);
    // Dirt strip (top 30px) with gradient
    const gg=CX.createLinearGradient(0,py,0,py+STRIP);
    gg.addColorStop(0,gc[0]);gg.addColorStop(0.5,gc[1]);gg.addColorStop(1,gc[2]);
    CX.fillStyle=gg;CX.fillRect(px,py,pl.w,STRIP);
    // Brick pattern only in the visible strip — horizontal lines
    CX.strokeStyle='rgba(0,0,0,.18)';CX.lineWidth=1;
    CX.beginPath();CX.moveTo(px,py+12);CX.lineTo(px+pl.w,py+12);CX.stroke();
    CX.beginPath();CX.moveTo(px,py+22);CX.lineTo(px+pl.w,py+22);CX.stroke();
    // Vertical brick dividers (staggered) only in strip
    const sx0=Math.floor(px/48)*48;
    for(let gx=sx0;gx<px+pl.w;gx+=48){
      CX.beginPath();CX.moveTo(gx,py);CX.lineTo(gx,py+12);CX.stroke();
      CX.beginPath();CX.moveTo(gx+24,py+12);CX.lineTo(gx+24,py+22);CX.stroke();
      CX.beginPath();CX.moveTo(gx,py+22);CX.lineTo(gx,py+STRIP);CX.stroke();
    }
    // Theme-specific top edge
    if(style==='grass'){
      // Rich multi-layer grass top
      CX.fillStyle='#4CC820';CX.fillRect(px,py,pl.w,7);
      CX.fillStyle='#5EE030';CX.fillRect(px,py,pl.w,3);
      // Shine highlight
      CX.fillStyle='rgba(120,255,60,.3)';CX.fillRect(px,py,pl.w,1);
      // Dense grass blades
      const bStart=Math.floor(px/8)*8;
      for(let gx2=bStart;gx2<px+pl.w;gx2+=7){
        if(gx2<px)continue;
        const h2=3+Math.sin(gx2*0.07)*2;
        const shade=0.5+Math.sin(gx2*0.12)*0.3;
        CX.fillStyle=`rgba(${40+shade*40},${180+shade*30},${15},0.8)`;
        CX.fillRect(gx2,py-h2,2,h2+1);
      }
      // Occasional flowers
      if(_perfMode!=='lite'){
        for(let gx2=px+15;gx2<px+pl.w-10;gx2+=28){
          const flHue=[0,30,55,280,120][Math.floor(gx2/28)%5];
          CX.fillStyle=`hsl(${flHue},100%,65%)`;
          CX.beginPath();CX.arc(gx2,py-5,3,0,Math.PI*2);CX.fill();
          CX.fillStyle='#FFD700';CX.beginPath();CX.arc(gx2,py-5,1.2,0,Math.PI*2);CX.fill();
        }
      }
    } else if(style==='ice'){
      CX.fillStyle='#88CCFF';CX.fillRect(px,py,pl.w,6);
      CX.fillStyle='rgba(220,245,255,.7)';CX.fillRect(px,py,pl.w,2);
    } else if(style==='sand'){
      CX.fillStyle='#E8C060';CX.fillRect(px,py,pl.w,6);
      // Small ripple lines
      CX.strokeStyle='rgba(180,140,40,.3)';CX.lineWidth=1;
      for(let gx2=px;gx2<px+pl.w;gx2+=60){CX.beginPath();CX.arc(gx2+30,py+3,20,Math.PI,0);CX.stroke();}
    } else if(style==='lava'){
      CX.fillStyle='#FF4400';CX.fillRect(px,py,pl.w,6);
      CX.fillStyle='#FF8800';CX.fillRect(px,py,pl.w,2);
      // Glowing cracks
      CX.shadowColor='#FF6600';CX.shadowBlur=8;
      CX.strokeStyle='rgba(255,120,0,.5)';CX.lineWidth=2;
      for(let cx2=px;cx2<px+pl.w;cx2+=80){CX.beginPath();CX.moveTo(cx2,py+3);CX.lineTo(cx2+40,py+9);CX.lineTo(cx2+80,py+3);CX.stroke();}
      CX.shadowBlur=0;
    } else if(style==='water'||style==='coral'){
      CX.fillStyle='#006699';CX.fillRect(px,py,pl.w,6);
      CX.fillStyle='rgba(100,200,255,.5)';CX.fillRect(px,py,pl.w,2);
    } else if(style==='cloud'){
      CX.fillStyle='rgba(230,240,255,.95)';CX.fillRect(px,py,pl.w,6);
      CX.fillStyle='#FFFFFF';CX.fillRect(px,py,pl.w,2);
    } else if(style==='metal'){
      CX.fillStyle='#667788';CX.fillRect(px,py,pl.w,6);
      CX.fillStyle='rgba(180,220,255,.4)';CX.fillRect(px,py,pl.w,2);
    } else if(style==='castle'||style==='gold'){
      CX.fillStyle='#8833AA';CX.fillRect(px,py,pl.w,6);
      CX.fillStyle='rgba(220,160,255,.5)';CX.fillRect(px,py,pl.w,2);
    } else if(style==='bone'){
      CX.fillStyle='#BBBB99';CX.fillRect(px,py,pl.w,6);
    } else {
      CX.fillStyle='rgba(255,255,255,.2)';CX.fillRect(px,py,pl.w,4);
    }
  } else {
    // Floating platforms styled by theme
    let [top,mid,bot,acc]=['#E07848','#C05828','#A04020','#FFA870'];
    if(style==='grass'){[top,mid,bot,acc]=['#5AC030','#A85828','#804010','#88EE44'];}
    else if(style==='stone'){[top,mid,bot,acc]=['#888899','#666677','#444455','#AAAACC'];}
    else if(style==='ice'){[top,mid,bot,acc]=['#C0E8FF','#80B8EE','#4488CC','#FFFFFF'];}
    else if(style==='sand'){[top,mid,bot,acc]=['#D4A042','#B07020','#7A4010','#F0C060'];}
    else if(style==='wood'){[top,mid,bot,acc]=['#4A8A14','#6B4010','#4A2C08','#88CC30'];}
    else if(style==='coral'){[top,mid,bot,acc]=['#FF8866','#CC4433','#882211','#FFAA88'];}
    else if(style==='cloud'){[top,mid,bot,acc]=['#FFFFFF','#D0E8FF','#A0C8F0','#FFFFFF'];}
    else if(style==='metal'){[top,mid,bot,acc]=['#8899BB','#445566','#223344','#AABBDD'];}
    else if(style==='lava'){[top,mid,bot,acc]=['#FF4400','#882200','#440800','#FF8800'];}
    else if(style==='castle'){[top,mid,bot,acc]=['#AA44BB','#662288','#331144','#DD88FF'];}
    else if(style==='gold'){[top,mid,bot,acc]=['#FFD700','#CC9900','#886600','#FFEE88'];}
    else if(style==='bone'){[top,mid,bot,acc]=['#DDDDC0','#AAAAAA','#888880','#FFFFEE'];}
    else if(style==='obsidian'){[top,mid,bot,acc]=['#1A0022','#120018','#0A0010','#4400AA'];}
    else if(style==='crystal'){[top,mid,bot,acc]=['#AA44FF','#6600CC','#440088','#DDAAFF'];}
    else if(style==='storm'){[top,mid,bot,acc]=['#4455AA','#222266','#111133','#8899FF'];}
    const b2=CX.createLinearGradient(px,py,px,py+pl.h);
    b2.addColorStop(0,mid);b2.addColorStop(1,bot);
    CX.fillStyle=b2;CX.fillRect(px,py,pl.w,pl.h);
    CX.fillStyle=top;CX.fillRect(px,py,pl.w,5);
    CX.fillStyle=acc;CX.fillRect(px,py,pl.w,2);
    CX.fillStyle='rgba(0,0,0,.4)';CX.fillRect(px,py+pl.h-3,pl.w,3);
    CX.fillStyle='rgba(0,0,0,.25)';CX.fillRect(px+pl.w-4,py+5,4,pl.h-5);
    // Pattern line
    CX.fillStyle='rgba(0,0,0,.15)';CX.fillRect(px+pl.w*.5,py,2,pl.h);
  }
  if(pl.moving) CX.restore();
}
// ── Unified real-sprite character renderer (idle/run-cycle/crouch/melee-slash/hurt) ──
// Replaces the old single-image "lean hack" with genuine frame animation pulled
// straight from the extracted spritesheets, so walking shows real leg motion.
// Fase de la carrera (0..1): avanza SIEMPRE hacia adelante según la distancia recorrida.
// Antes dependía de |P.x| con un ciclo de 40 px (≈9 cuadros del juego para 12 sprites → saltaba
// fotogramas) y al ir a la izquierda la animación se reproducía al revés.
// ── NINJAS NUEVOS (hoja de movimiento): correr 11, saltar 5, reposo, ataque y daño ──
const _NJX_META={"pink":{"refH":114.25,"k":{"run":1.0,"jump":1.0,"idle":1.0,"atk":0.763,"hurt":0.802},"run":[{"f":"pink_run_0","ax":37.2,"ay":114.5},{"f":"pink_run_1","ax":32.9,"ay":113.5},{"f":"pink_run_2","ax":33.3,"ay":115.5},{"f":"pink_run_3","ax":34.0,"ay":117.5},{"f":"pink_run_4","ax":37.0,"ay":118.5},{"f":"pink_run_5","ax":29.3,"ay":114.5},{"f":"pink_run_6","ax":31.1,"ay":115.5},{"f":"pink_run_7","ax":32.6,"ay":109.5},{"f":"pink_run_8","ax":38.0,"ay":116.5},{"f":"pink_run_9","ax":39.7,"ay":123.5},{"f":"pink_run_10","ax":34.7,"ay":119.5}],"jump":[{"f":"pink_jump_0","ax":29.9,"ay":146.5},{"f":"pink_jump_1","ax":36.6,"ay":138.5},{"f":"pink_jump_2","ax":48.9,"ay":154.5},{"f":"pink_jump_3","ax":39.6,"ay":122.5},{"f":"pink_jump_4","ax":38.0,"ay":146.5}],"idle":[{"f":"pink_idle_0","ax":42.1,"ay":117.5},{"f":"pink_idle_1","ax":36.9,"ay":106.5},{"f":"pink_idle_2","ax":37.2,"ay":108.5},{"f":"pink_idle_3","ax":35.9,"ay":109.5}],"atk":[{"f":"pink_atk_0","ax":60.0,"ay":130.5},{"f":"pink_atk_1","ax":67.7,"ay":133.5},{"f":"pink_atk_2","ax":57.8,"ay":128.5},{"f":"pink_atk_3","ax":56.5,"ay":129.5},{"f":"pink_atk_4","ax":44.7,"ay":138.5},{"f":"pink_atk_5","ax":62.5,"ay":138.5}],"hurt":[{"f":"pink_hurt_0","ax":63.8,"ay":144.0},{"f":"pink_hurt_1","ax":59.3,"ay":142.0},{"f":"pink_hurt_2","ax":67.8,"ay":133.0},{"f":"pink_hurt_3","ax":53.6,"ay":109.0}]},"black":{"refH":115.33333333333333,"k":{"run":1.169,"jump":1.102,"idle":1.0,"atk":0.873,"hurt":0.808},"run":[{"f":"black_run_0","ax":55.1,"ay":86.0},{"f":"black_run_1","ax":42.8,"ay":87.0},{"f":"black_run_2","ax":31.8,"ay":86.0},{"f":"black_run_3","ax":35.2,"ay":89.0},{"f":"black_run_4","ax":35.8,"ay":83.0},{"f":"black_run_5","ax":34.1,"ay":81.0},{"f":"black_run_6","ax":28.6,"ay":85.0},{"f":"black_run_7","ax":28.1,"ay":82.0},{"f":"black_run_8","ax":35.6,"ay":89.0},{"f":"black_run_9","ax":35.1,"ay":92.0},{"f":"black_run_10","ax":41.5,"ay":99.0}],"jump":[{"f":"black_jump_0","ax":37.3,"ay":120.0},{"f":"black_jump_1","ax":48.5,"ay":129.0},{"f":"black_jump_2","ax":40.2,"ay":142.0},{"f":"black_jump_3","ax":45.5,"ay":123.0},{"f":"black_jump_4","ax":41.0,"ay":103.0}],"idle":[{"f":"black_idle_0","ax":61.1,"ay":98.0},{"f":"black_idle_1","ax":39.0,"ay":99.0},{"f":"black_idle_2","ax":46.8,"ay":92.0}],"atk":[{"f":"black_atk_0","ax":63.2,"ay":132.0},{"f":"black_atk_1","ax":59.3,"ay":132.0},{"f":"black_atk_2","ax":75.8,"ay":137.0},{"f":"black_atk_3","ax":75.3,"ay":142.0},{"f":"black_atk_4","ax":70.1,"ay":139.0}],"hurt":[{"f":"black_hurt_0","ax":61.4,"ay":139.0},{"f":"black_hurt_1","ax":68.3,"ay":125.0},{"f":"black_hurt_2","ax":58.4,"ay":117.0},{"f":"black_hurt_3","ax":55.7,"ay":108.0},{"f":"black_hurt_4","ax":69.0,"ay":59.0}]}};
const _NJX_B64={
  'pink_run_0':'assets/embebidas/4a334094c7.png',
  'pink_run_1':'assets/embebidas/f9851418d1.png',
  'pink_run_2':'assets/embebidas/df27032085.png',
  'pink_run_3':'assets/embebidas/aec583227c.png',
  'pink_run_4':'assets/embebidas/cefd08ef9e.png',
  'pink_run_5':'assets/embebidas/b51c235650.png',
  'pink_run_6':'assets/embebidas/529201825e.png',
  'pink_run_7':'assets/embebidas/414d16ef60.png',
  'pink_run_8':'assets/embebidas/f9714be766.png',
  'pink_run_9':'assets/embebidas/1a77b5e20e.png',
  'pink_run_10':'assets/embebidas/7971b77a3e.png',
  'pink_jump_0':'assets/embebidas/6aa283ef7d.png',
  'pink_jump_1':'assets/embebidas/ac8c39d09d.png',
  'pink_jump_2':'assets/embebidas/8401d59240.png',
  'pink_jump_3':'assets/embebidas/47caf4a29e.png',
  'pink_jump_4':'assets/embebidas/2ea5305ed8.png',
  'pink_idle_0':'assets/embebidas/4acade8d63.png',
  'pink_idle_1':'assets/embebidas/23e19b8b72.png',
  'pink_idle_2':'assets/embebidas/dcffc451bb.png',
  'pink_idle_3':'assets/embebidas/3096bb7f92.png',
  'pink_atk_0':'assets/embebidas/d0c8d534e5.png',
  'pink_atk_1':'assets/embebidas/6ee832e723.png',
  'pink_atk_2':'assets/embebidas/f568d0e20c.png',
  'pink_atk_3':'assets/embebidas/815833927d.png',
  'pink_atk_4':'assets/embebidas/d4a14e1955.png',
  'pink_atk_5':'assets/embebidas/2d02fd74f9.png',
  'pink_hurt_0':'assets/embebidas/79d9d53152.png',
  'pink_hurt_1':'assets/embebidas/4f94f04318.png',
  'pink_hurt_2':'assets/embebidas/7c2c63879c.png',
  'pink_hurt_3':'assets/embebidas/296d954abc.png',
  'black_run_0':'assets/embebidas/2c722231dc.png',
  'black_run_1':'assets/embebidas/9fe0ba94da.png',
  'black_run_2':'assets/embebidas/08a9daffca.png',
  'black_run_3':'assets/embebidas/4c31ede24d.png',
  'black_run_4':'assets/embebidas/7a9b2de326.png',
  'black_run_5':'assets/embebidas/aa8ea64d19.png',
  'black_run_6':'assets/embebidas/dd9ac637fb.png',
  'black_run_7':'assets/embebidas/8db012ad5d.png',
  'black_run_8':'assets/embebidas/bd6d814e42.png',
  'black_run_9':'assets/embebidas/8b709546b9.png',
  'black_run_10':'assets/embebidas/f44df0edaa.png',
  'black_jump_0':'assets/embebidas/09ebb1f645.png',
  'black_jump_1':'assets/embebidas/06cdfdde6c.png',
  'black_jump_2':'assets/embebidas/1d63724291.png',
  'black_jump_3':'assets/embebidas/899a1bacea.png',
  'black_jump_4':'assets/embebidas/178f2d1012.png',
  'black_idle_0':'assets/embebidas/d4a77d0458.png',
  'black_idle_1':'assets/embebidas/836ce5a972.png',
  'black_idle_2':'assets/embebidas/77ef5e9b4f.png',
  'black_atk_0':'assets/embebidas/4e9717c889.png',
  'black_atk_1':'assets/embebidas/bffb73948d.png',
  'black_atk_2':'assets/embebidas/07e3df1225.png',
  'black_atk_3':'assets/embebidas/d1081fc9b5.png',
  'black_atk_4':'assets/embebidas/c34c555466.png',
  'black_hurt_0':'assets/embebidas/365e4c6956.png',
  'black_hurt_1':'assets/embebidas/bf682ce245.png',
  'black_hurt_2':'assets/embebidas/feb5a40596.png',
  'black_hurt_3':'assets/embebidas/3456310558.png',
  'black_hurt_4':'assets/embebidas/7afab5cbe2.png',
};
const NJX={};
(function(){
  for(const nj in _NJX_META){
    const d=_NJX_META[nj], X={refH:d.refH,k:d.k,ok:true};
    ['run','jump','idle','atk','hurt'].forEach(st=>{
      X[st]=d[st].map(fr=>({img:_img(_NJX_B64[fr.f]),ax:fr.ax,ay:fr.ay}));
    });
    NJX[nj]=X;
  }
})();
// Dibuja el ninja con los fotogramas nuevos. Escala única para todos los cuadros y pies anclados al suelo.
function _drawNinjaX(kind,bx,by,onGround,dxRun){
  const X=NJX[kind]; if(!X||P.crouching)return false;     // agachado: sigue usando el arte anterior
  const walking=onGround&&Math.abs(P.vx)>0.5;
  let fr=null, st='idle';
  if(P.iframes>60){ st='hurt'; fr=X.hurt[P.iframes>85?0:(P.iframes>72?1:2)]; }
  else if((P._meleeT||0)>0){
    st='atk';
    const prog=1-(P._meleeT/MELEE_DUR);
    fr=X.atk[Math.min(X.atk.length-1,Math.floor(prog*X.atk.length))];
  } else if(!onGround){
    st='jump';
    const vy=P.vy||0;
    fr=X.jump[vy<-7?0:vy<-2.5?1:vy<=1.5?2:vy<=6?3:4];
  } else if(walking){
    st='run';
    const n=X.run.length;
    fr=X.run[Math.floor(_advanceRunPhase(n,dxRun)*n)%n];
  } else {
    const n=X.idle.length, per=Math.max(1,2*n-2), st=Math.floor(Date.now()/170)%per;
    fr=X.idle[st<n?st:per-st];
  }
  if(!fr||!fr.img.complete||!fr.img.naturalWidth)return false;
  const S=(P.h*1.30)/X.refH*(X.k[st]||1);
  const w=fr.img.naturalWidth*S, h=fr.img.naturalHeight*S;
  const prev=CX.imageSmoothingEnabled; CX.imageSmoothingEnabled=true;
  CX.drawImage(fr.img,bx+P.w/2-fr.ax*S,by+P.h-fr.ay*S,w,h);
  CX.imageSmoothingEnabled=prev;
  return true;
}
const _RUN_PX_PER_FRAME=6.5;   // cadencia de la carrera: ciclo completo ≈ 78 px (antes 130). Bajar = más rápido
const _RUN_BLEND=false;   // true = fundido entre fotogramas (deja un ligero efecto fantasma)
function _advanceRunPhase(n,dx){
  const STRIDE=n*_RUN_PX_PER_FRAME;                    // px recorridos por fotograma (menos = pies más rápidos)
  const adv=Math.min(Math.max(dx,0.8),14)/STRIDE;
  P._runPh=((P._runPh||0)+adv)%1;
  return P._runPh;
}
function drawNinjaChar(kind, bx, by, vx, onGround, t){
  const NJK = NJ[kind];
  const _dxRun=Math.abs(P.x-(P._lastRunX===undefined?P.x:P._lastRunX)); P._lastRunX=P.x;
  if(_drawNinjaX(kind,bx,by,onGround,_dxRun))return;
  let imgNext=null, runFrac=0, isRun=false;
  const walking = onGround && Math.abs(vx)>0.5;
  const airborne = !onGround;
  const meleeActive = (P._meleeT||0) > 0;
  const hurtActive = P.iframes > 60 && NJK.deathFrames && NJK.deathFrames.length>0;

  let img, isCrouchPose=false, isSlashPose=false;
  if(hurtActive){
    img = NJK.deathFrames[0];
  } else if(meleeActive){
    const prog = 1-(P._meleeT/MELEE_DUR);
    const idx = Math.min(NJK.slash.length-1, Math.floor(prog*NJK.slash.length));
    img = NJK.slash[idx]; isSlashPose=true;
  } else if(P.crouching){
    img = NJK.crouch; isCrouchPose=true;
  } else if(walking){
    const n=NJK.run.length;
    const f=_advanceRunPhase(n,_dxRun)*n;
    const idx=Math.floor(f)%n;
    runFrac=f-Math.floor(f);
    img = NJK.run[idx];
    imgNext = NJK.run[(idx+1)%n];
    isRun=true;
  } else {
    img = NJK.idle;
  }

  if(!(img && img.complete && img.naturalWidth>0)){
    CX.fillStyle='#111';CX.fillRect(bx+5,by,26,50);
    return;
  }

  const effH = P.crouching ? (P._preCrouchH||P._baseH) : P.h;
  const nativeAR = img.naturalWidth/img.naturalHeight;
  let drawH = effH*1.30*(isCrouchPose?0.60:1);
  let drawW = drawH*nativeAR;
  let runScale=1;
  if(isRun){
    // Misma escala para todos los fotogramas (referencia: idle) → se conserva el movimiento real del arte
    const refH=(NJK.idle&&NJK.idle.naturalHeight)||img.naturalHeight;
    runScale=(effH*1.30)/refH;
    drawH=img.naturalHeight*runScale; drawW=img.naturalWidth*runScale;
  }
  const drawX = bx + P.w/2 - drawW/2;
  const phase = walking ? (P._runPh||0) : 0;
  const bodyBob = walking ? Math.abs(Math.sin(phase*Math.PI*2))*-2.4 : Math.sin(t*2.2)*-0.6;
  const airLean = airborne ? Math.max(-1,Math.min(1,-P.vy/12))*0.09 : 0;
  const runLean = walking ? -0.22 + Math.sin(phase*Math.PI*2)*0.05 : 0;
  const drawY = by + P.h - drawH + (isCrouchPose||isSlashPose?0:bodyBob);
  const prevSmooth=CX.imageSmoothingEnabled;
  CX.imageSmoothingEnabled=true;

  const pivotX=drawX+drawW*0.5, pivotY=drawY+drawH;
  CX.save();
  const totalLean=airLean+(isCrouchPose||isSlashPose?0:runLean);
  if(totalLean!==0){ CX.translate(pivotX,pivotY); CX.rotate(totalLean); CX.translate(-pivotX,-pivotY); }

  // Animated ribbon/cape trailing the wind — skipped on crouch/slash frames,
  // whose own art already carries cloth motion baked in.
  if(!isCrouchPose && !isSlashPose){
    const anchorX = drawX + drawW*0.16;
    const anchorY = drawY + drawH*0.35;
    const windT = Date.now()*0.001;
    const gust = walking ? 1 : (airborne?0.6:0.35);
    const windSpeed = walking ? 9.2 : 4.5;
    const segs=6;
    let px=anchorX, py=anchorY, ang=Math.PI*0.89;
    CX.lineCap='round';
    for(let i=1;i<=segs;i++){
      const segLen=drawW*0.09;
      const flap=Math.sin(windT*windSpeed - i*0.9)*(0.22+i*0.045)*gust;
      const droop=0.095+i*0.019;
      const segAng=ang+flap+droop;
      const nx=px+Math.cos(segAng)*segLen;
      const ny=py+Math.sin(segAng)*segLen*0.6;
      CX.strokeStyle= i%2? NJK.ribbonColors[0]:NJK.ribbonColors[1];
      CX.lineWidth=Math.max(1.2,drawW*0.078*(1-i/(segs+2)));
      CX.beginPath();CX.moveTo(px,py);CX.lineTo(nx,ny);CX.stroke();
      px=nx;py=ny;
    }
  }

  if(hurtActive) CX.filter='brightness(1.9) saturate(1.3)';
  CX.drawImage(img, 0,0,img.naturalWidth,img.naturalHeight, drawX, drawY, drawW, drawH);
  if(_RUN_BLEND && isRun && imgNext && imgNext.complete && imgNext.naturalWidth>0 && runFrac>0.03){
    // Fundido con el siguiente fotograma: sube la fluidez sin necesitar más sprites
    const nw=imgNext.naturalWidth*runScale, nh=imgNext.naturalHeight*runScale;
    CX.globalAlpha=runFrac;
    CX.drawImage(imgNext,0,0,imgNext.naturalWidth,imgNext.naturalHeight, bx+P.w/2-nw/2, by+P.h-nh+bodyBob, nw, nh);
    CX.globalAlpha=1;
  }
  if(hurtActive) CX.filter='none';

  // Running dust puffs at the feet
  if(walking && Math.sin(phase*Math.PI*4)<-0.8){
    CX.globalAlpha=0.35;CX.fillStyle='#CCCCCC';
    CX.beginPath();CX.ellipse(drawX+drawW*0.30,drawY+drawH-2,drawW*0.10,4,0,0,Math.PI*2);CX.fill();
    CX.globalAlpha=1;
  }

  CX.restore();
  CX.imageSmoothingEnabled=prevSmooth;
}
function drawPlayer(x,y,facing,vx,onGround,star){
  CX.save();
  // Crouch now uses a real drawn crouch-pose sprite (see drawNinjaChar) instead
  // of an artificial squash transform, so no extra scaling is applied here.
  if(!P.crouching){
    // Jump/land squash-and-stretch, anchored at the feet so it reads as
    // real weight/impact instead of the whole sprite floating/growing.
    const sy=P._squashY===undefined?1:P._squashY, sx=P._squashX===undefined?1:P._squashX;
    if(Math.abs(sy-1)>0.003||Math.abs(sx-1)>0.003){
      CX.translate(x + P.w/2, y + P.h);
      CX.scale(sx, sy);
      CX.translate(-(x + P.w/2), -(y + P.h));
    }
  }
  if(facing<0){CX.translate(x+P.w/2,0);CX.scale(-1,1);CX.translate(-(x+P.w/2),0);}
  const t=Date.now()*.01;
  // Star sparkle trail — rainbow particles behind player
  if(star && Math.random()<0.5){
    const trailX=x+P.w/2+(facing>0?-20:20);
    const trailY=y+P.h*0.5;
    const hue=Math.floor(Date.now()*.3)%360;
    CX.save();
    CX.shadowColor=`hsl(${hue},100%,70%)`;CX.shadowBlur=(_perfMode==='lite'?0:(16));
    CX.globalAlpha=0.7+Math.random()*0.3;
    CX.fillStyle=`hsl(${hue},100%,65%)`;
    const sz=4+Math.random()*6;
    CX.beginPath();CX.arc(trailX+(Math.random()-0.5)*12,trailY+(Math.random()-0.5)*18,sz,0,Math.PI*2);CX.fill();
    // Mini star shape
    CX.fillStyle='#FFFFFF';CX.beginPath();CX.arc(trailX,trailY-10,2,0,Math.PI*2);CX.fill();
    CX.restore();
  }
  // Mega shoot glow
  if(P.megaShoot){
    CX.shadowColor='#FFD700';CX.shadowBlur=(_perfMode==='lite'?0:(25+Math.sin(t*8)*10));
    // Sparkle ring
    for(let i=0;i<6;i++){const a=i*Math.PI/3+t*.5;CX.fillStyle=`hsl(${(i*60+t*20)%360},100%,70%)`;CX.globalAlpha=0.7;CX.beginPath();CX.arc(x+P.w/2+Math.cos(a)*28,y+P.h/2+Math.sin(a)*28,4,0,Math.PI*2);CX.fill();}
    CX.globalAlpha=1;
  }
  // Magnet aura — show magnetic field ring around player
  if(P.magnetOn){
    CX.save();
    const magT=Date.now()*.001;
    // Pulsing field ring showing attract radius
    CX.strokeStyle=`rgba(255,215,0,${0.15+Math.sin(magT*4)*.1})`;
    CX.lineWidth=2;CX.setLineDash([6,4]);
    CX.beginPath();CX.arc(x+P.w/2,y+P.h/2,280,0,Math.PI*2);CX.stroke();
    CX.setLineDash([]);
    // Inner glow
    CX.shadowColor='#FFD700';CX.shadowBlur=(_perfMode==='lite'?0:(18));
    for(let ri=0;ri<4;ri++){
      const rAngle=ri*Math.PI/2+magT*2;
      const rDist=28+ri*8;
      CX.globalAlpha=(0.5-ri*.08)*(0.7+Math.sin(magT*4+ri)*.3);
      CX.fillStyle='#FFD700';
      CX.beginPath();CX.arc(x+P.w/2+Math.cos(rAngle)*rDist, y+P.h/2+Math.sin(rAngle)*rDist*.5,4+ri,0,Math.PI*2);CX.fill();
    }
    CX.shadowColor='#FFD700';CX.shadowBlur=(_perfMode==='lite'?0:(10));
    CX.globalAlpha=0.35;CX.strokeStyle='#FFD700';CX.lineWidth=2;
    CX.beginPath();CX.ellipse(x+P.w/2,y+P.h/2,55,35,0,0,Math.PI*2);CX.stroke();
    CX.globalAlpha=1;CX.restore();
  }
  // Clone effect — dual side cyan glow
  if(P.cloneOn){
    CX.save();
    const clT=Date.now()*.015;
    CX.shadowColor='#00FFFF';CX.shadowBlur=(_perfMode==='lite'?0:(16+Math.sin(clT)*6));
    CX.globalAlpha=0.35+Math.sin(clT*2)*.2;
    // Ghost clone to the left
    CX.fillStyle='rgba(0,200,255,.4)';
    CX.fillRect(x-22,y+4,P.w,P.h);
    CX.globalAlpha=1;CX.restore();
  }
  // Speed boost trail
  if(P.speedBoost){
    CX.shadowColor='#00FFFF';CX.shadowBlur=(_perfMode==='lite'?0:(20));
    for(let i=1;i<=3;i++){CX.globalAlpha=0.15*i;CX.fillStyle='#00FFFF';CX.fillRect(x+facing*i*8,y+8,P.w,P.h-8);}
    CX.globalAlpha=1;
  }
  // Star rainbow + glow effect on player — canvas `filter` (hue-rotate/
  // brightness/blur) is a full-image post-process, far more expensive than
  // shadowBlur; it tanked FPS to ~3 while star was active. Skipped in lite
  // mode — the shadow glow below still reads as "powered up".
  if(star){
    if(_perfMode!=='lite') CX.filter=`hue-rotate(${Math.floor(t*22)}deg) brightness(1.5) saturate(2)`;
    CX.shadowColor=`hsl(${Math.floor(t*22)%360},100%,70%)`;
    CX.shadowBlur=(_perfMode==='lite'?0:(20+Math.sin(t*5)*8));
  }
  // Shield glow (blue-green)
  /* escudo: burbuja PNG al final de drawPlayer */
  // Ghost — semi-transparent (only apply if star is NOT active to avoid filter conflicts)
  if(P.ghostOn && !star){CX.globalAlpha=0.45+Math.sin(t*4)*0.15; if(_perfMode!=='lite') CX.filter='blur(1px) brightness(1.3)';}
  else if(P.ghostOn && star){CX.globalAlpha=0.5+Math.sin(t*4)*0.1;} // ghost+star: just alpha, no extra filter
  // Rocket glow (purple/pink)
  if(P.rocketOn){CX.shadowColor='#FF44FF';CX.shadowBlur=(_perfMode==='lite'?0:(16+Math.sin(t*5)*6));}
  // DUAL SHOT — spinning bi-directional arrows orbiting player
  if(P.dualShot){
    CX.save();
    const dt2=t*0.008;
    CX.shadowColor='#FF44FF';CX.shadowBlur=(_perfMode==='lite'?0:(14+Math.sin(dt2*8)*6));
    for(let side=0;side<2;side++){
      const angle=dt2*3+(side*Math.PI);
      const rx=x+P.w/2+Math.cos(angle)*32, ry=y+P.h/2+Math.sin(angle)*18;
      CX.globalAlpha=0.75+Math.sin(dt2*6+side)*0.25;
      CX.fillStyle=side===0?'#FF44FF':'#FFAA00';
      CX.beginPath();CX.arc(rx,ry,5,0,Math.PI*2);CX.fill();
      CX.strokeStyle='rgba(255,255,255,.5)';CX.lineWidth=1.5;
      CX.beginPath();CX.moveTo(x+P.w/2,y+P.h/2);CX.lineTo(rx,ry);CX.stroke();
    }
    CX.globalAlpha=1;CX.restore();
  }
  // TIME FREEZE — blue ice crystal aura, desaturated world tint
  if(P.timeFreeze){
    CX.save();
    const ft=t*0.006;
    CX.shadowColor='#00FFFF';CX.shadowBlur=(_perfMode==='lite'?0:(22+Math.sin(ft*5)*10));
    // Hexagonal ice rings
    for(let ring=0;ring<3;ring++){
      const r=22+ring*10+Math.sin(ft*3+ring)*4;
      const alpha=0.3-ring*0.08;
      CX.strokeStyle=`rgba(0,220,255,${alpha+Math.sin(ft*4)*.1})`;CX.lineWidth=2;
      CX.beginPath();
      for(let v=0;v<6;v++){
        const a=v*Math.PI/3+ft*(ring%2===0?1:-1)*0.5;
        if(v===0)CX.moveTo(x+P.w/2+Math.cos(a)*r,y+P.h/2+Math.sin(a)*r);
        else CX.lineTo(x+P.w/2+Math.cos(a)*r,y+P.h/2+Math.sin(a)*r);
      }
      CX.closePath();CX.stroke();
    }
    // Ice sparkles
    if(Math.random()<0.4){
      CX.globalAlpha=0.6+Math.random()*0.4;
      CX.fillStyle='#AAEEFF';
      const sx2=x+P.w/2+(Math.random()-0.5)*50;
      const sy2=y+P.h/2+(Math.random()-0.5)*40;
      CX.beginPath();CX.arc(sx2,sy2,2+Math.random()*3,0,Math.PI*2);CX.fill();
    }
    CX.globalAlpha=1;CX.restore();
  }
  // RAINBOW STORM — spinning rainbow halo + color pulse
  if(P.rainbowStorm){
    CX.save();
    const rt=t*0.012;
    for(let ring=0;ring<4;ring++){
      const hue=(rt*120+ring*90)%360;
      const r=18+ring*8+Math.sin(rt*5+ring)*5;
      CX.strokeStyle=`hsl(${hue},100%,65%)`;
      CX.lineWidth=3;
      CX.shadowColor=`hsl(${hue},100%,70%)`;CX.shadowBlur=(_perfMode==='lite'?0:(12));
      CX.globalAlpha=0.5+Math.sin(rt*4+ring)*.3;
      CX.beginPath();CX.arc(x+P.w/2,y+P.h/2,r,rt+ring,rt+ring+Math.PI*.7);CX.stroke();
    }
    CX.globalAlpha=1;CX.filter=`hue-rotate(${(rt*120)%360}deg) saturate(2)`;
    CX.restore();
  }
  // Aura — orange glow ring
  if(P.auraOn){
    CX.save();
    const aHue=(t*15)%360;
    CX.strokeStyle=`hsl(${aHue},100%,55%)`;CX.lineWidth=4;CX.shadowColor=`hsl(${aHue},100%,60%)`;CX.shadowBlur=(_perfMode==='lite'?0:(18));
    CX.beginPath();CX.arc(x+P.w/2,y+P.h/2,30+Math.sin(t*8)*5,0,Math.PI*2);CX.stroke();
    CX.restore();
  }
  // Berserker aura — red rage fire around player
  if(P.berserker){
    CX.save();
    const bt=Date.now()*.001;
    for(let fi=0;fi<8;fi++){
      const fa=fi*Math.PI/4+bt*2+Math.sin(bt*3+fi)*0.5;
      const fr=28+Math.sin(bt*4+fi)*6;
      CX.globalAlpha=0.5+Math.sin(bt*5+fi)*.3;
      CX.fillStyle=fi%2===0?'#FF2200':'#FF6600';
      CX.beginPath();CX.arc(x+P.w/2+Math.cos(fa)*fr,y+P.h/2+Math.sin(fa)*fr,5+Math.sin(bt*6+fi)*2,0,Math.PI*2);CX.fill();
    }
    CX.shadowColor='#FF2200';CX.shadowBlur=(_perfMode==='lite'?0:(25+Math.sin(bt*8)*10));
    CX.globalAlpha=0.2;CX.fillStyle='#FF4400';CX.fillRect(x-4,y-4,P.w+8,P.h+8);
    CX.globalAlpha=1;CX.restore();
  }
  // Phantom aura — purple swirling void
  if(P.phantom){
    CX.save();
    const pt=Date.now()*.001;
    for(let pi=0;pi<6;pi++){
      const pa=pi*Math.PI/3+pt*1.5;
      const pr=24+Math.sin(pt*3+pi)*8;
      CX.globalAlpha=0.4+Math.sin(pt*4+pi)*.25;
      CX.fillStyle=`hsl(${(pt*60+pi*60)%360+240},100%,65%)`;
      CX.beginPath();CX.arc(x+P.w/2+Math.cos(pa)*pr,y+P.h/2+Math.sin(pa)*pr,3,0,Math.PI*2);CX.fill();
    }
    CX.globalAlpha=1;CX.restore();
  }
  // Giant aura — orange earthquake rings
  if(P.giantOn){
    CX.save();
    const gt=Date.now()*.001;
    CX.shadowColor='#FF8800';CX.shadowBlur=(_perfMode==='lite'?0:(30+Math.sin(gt*8)*12));
    for(let ri=0;ri<3;ri++){
      CX.globalAlpha=(0.3-ri*.08)*(0.7+Math.sin(gt*5+ri)*.3);
      CX.strokeStyle=`hsl(${30+ri*15},100%,55%)`;CX.lineWidth=3+ri;
      CX.beginPath();CX.arc(x+P.w/2,y+P.h/2,32+ri*10+Math.sin(gt*4+ri)*5,0,Math.PI*2);CX.stroke();
    }
    CX.globalAlpha=1;CX.restore();
  }
  // Timewarp aura — purple clock distortion
  if(P.timewarpOn){
    CX.save();
    const tw=Date.now()*.001;
    CX.shadowColor='#CC88FF';CX.shadowBlur=(_perfMode==='lite'?0:(18+Math.sin(tw*5)*8));
    // Rotating clock hands
    for(let ci=0;ci<4;ci++){
      const ca=ci*Math.PI/2+tw*(-1.5); // reverse rotation
      CX.globalAlpha=0.45+Math.sin(tw*3+ci)*.2;
      CX.strokeStyle='#CC88FF';CX.lineWidth=2;
      CX.beginPath();CX.moveTo(x+P.w/2,y+P.h/2);
      CX.lineTo(x+P.w/2+Math.cos(ca)*28,y+P.h/2+Math.sin(ca)*28);CX.stroke();
    }
    CX.globalAlpha=0.18;CX.fillStyle='#8844CC';CX.fillRect(x-4,y-4,P.w+8,P.h+8);
    CX.globalAlpha=1;CX.restore();
  }
  // Lightning storm aura — electric zaps around player
  if(P.lightningStorm){
    CX.save();
    const lt=Date.now()*.001;
    CX.shadowColor='#FFFF00';CX.shadowBlur=(_perfMode==='lite'?0:(20+Math.sin(lt*10)*10));
    for(let li=0;li<4;li++){
      const la=li*Math.PI/2+lt*3;
      CX.strokeStyle=`rgba(255,255,${100+Math.random()*155},.8)`;CX.lineWidth=2;
      CX.beginPath();CX.moveTo(x+P.w/2,y+P.h/2);
      CX.lineTo(x+P.w/2+Math.cos(la)*35+rnd(-6,6),y+P.h/2+Math.sin(la)*25+rnd(-5,5));
      CX.stroke();
    }
    CX.globalAlpha=0.15;CX.fillStyle='#FFFF00';CX.fillRect(x-4,y-4,P.w+8,P.h+8);
    CX.globalAlpha=1;CX.restore();
  }
  const bx=x,by=y;
  drawNinjaChar(GS.char==='kage'?'black':'pink', bx, by, vx, onGround, t);
  // Jump effect sparkles
  if(!onGround){
    CX.globalAlpha=0.5;CX.fillStyle=star?'#FFD700':'rgba(100,200,255,.6)';
    CX.beginPath();CX.arc(bx+P.w/2+Math.sin(t*3)*6,by+P.h,3,0,Math.PI*2);CX.fill();
    CX.globalAlpha=1;
  }
  // GUN prop — draw a visible gun on the player's hand
  if(P.gunOn){
    const gx=facing>0?bx+P.w-2:bx-14;
    const gy=by+P.h*0.42;
    CX.save();
    if(facing<0){CX.translate(bx+P.w/2,0);CX.scale(-1,1);CX.translate(-(bx+P.w/2),0);}
    // Gun body
    CX.fillStyle='#AA5500';CX.fillRect(bx+P.w-4,by+16,18,7);
    // Gun barrel
    CX.fillStyle='#333';CX.fillRect(bx+P.w+8,by+14,12,4);
    // Trigger guard
    CX.strokeStyle='#883300';CX.lineWidth=1.5;CX.beginPath();CX.arc(bx+P.w+2,by+22,5,0,Math.PI,true);CX.stroke();
    // Muzzle flash (when firing - blink effect)
    if(Math.random()<0.3&&P.gunAmmo>0){
      CX.shadowColor='#FFAA00';CX.shadowBlur=(_perfMode==='lite'?0:(14));
      CX.fillStyle='rgba(255,200,0,0.85)';CX.beginPath();CX.arc(bx+P.w+20,by+16,5,0,Math.PI*2);CX.fill();
    }
    CX.restore();
  }
  // ROCKET BOOTS — draw flame exhausts beneath the player
  if(P.rocketOn){
    const t2=Date.now()*.001;
    CX.save();
    CX.globalAlpha=0.8+Math.sin(t2*15)*0.2;
    // Left boot flame
    const flameH=14+Math.sin(t2*18)*6;
    const flG=CX.createLinearGradient(bx+5,by+P.h,bx+5,by+P.h+flameH);
    flG.addColorStop(0,'#FFFFFF');flG.addColorStop(0.3,'#FF88FF');flG.addColorStop(1,'rgba(255,0,200,0)');
    CX.fillStyle=flG;CX.beginPath();CX.ellipse(bx+8,by+P.h+flameH*0.4,5,flameH*0.5,0,0,Math.PI*2);CX.fill();
    // Right boot flame
    const flameH2=12+Math.sin(t2*20)*7;
    const flG2=CX.createLinearGradient(bx+P.w-5,by+P.h,bx+P.w-5,by+P.h+flameH2);
    flG2.addColorStop(0,'#FFFFFF');flG2.addColorStop(0.3,'#FF44FF');flG2.addColorStop(1,'rgba(200,0,255,0)');
    CX.fillStyle=flG2;CX.beginPath();CX.ellipse(bx+P.w-8,by+P.h+flameH2*0.4,5,flameH2*0.5,0,0,Math.PI*2);CX.fill();
    CX.restore();
  }
  CX.filter='none';CX.shadowBlur=0;
  if(P.shieldOn){
    const bi=SPR.fx_bubble;
    if(bi&&bi.complete&&bi.naturalWidth){
      CX.globalAlpha=0.4+Math.sin(t*6)*0.1;
      const d=Math.max(P.w,P.h)*1.55;
      CX.drawImage(bi,x+P.w/2-d/2,y+P.h/2-d/2,d,d);
      CX.globalAlpha=1;
    }
  }
  CX.restore();
}
function drawEnemy(e,ex,ey,bg){
  const t=e.anim;
  CX.save();
  if(e.elite && !e.beingQ){CX.shadowColor='#FFD700';CX.shadowBlur=(_perfMode==='lite'?6:16)+Math.sin(t*.15)*8;}
  if(e.beingQ){CX.shadowColor='#FFD700';CX.shadowBlur=14+Math.sin(t*.2)*6;}
  const flipX=(e.vx>0||e.dir>0);
  if(flipX){CX.translate(ex+e.w/2,0);CX.scale(-1,1);CX.translate(-(ex+e.w/2),0);}

  // Spawn glow effect (fades in from right)
  if(e.spawnGlow > 0) {
    CX.shadowColor = '#FF8800';
    CX.shadowBlur = 30 * e.spawnGlow;
    CX.globalAlpha = 0.4 + 0.6 * (1 - e.spawnGlow);
  }

  // Slide-in: clip so enemy "slides" in from right
  if(e.slideIn > 0) {
    const clipOffset = e.slideIn * 50;
    CX.save();
    CX.beginPath();
    CX.rect(ex + clipOffset, ey - 10, e.w - clipOffset + 5, e.h + 20);
    CX.clip();
  }
  if(EN3[e.type]){
    // ── SPRITES PNG de enemigos (fantasma, esqueleto, robot, ovni, pez, medusa, nieve, llama, nube, rayo, buzzy, koopa, tubo) ──
    const img=EN3[e.type];
    if(img && img.complete && img.naturalWidth>0){
      const ar=img.naturalWidth/img.naturalHeight;
      const flyBob=EN3_FLOAT[e.type] ? Math.sin(t*.15)*5 : 0;
      const breathe=1+Math.sin(t*.1)*0.03;
      let dh=e.h*1.55*breathe, dw=dh*ar;
      if(dw>e.w*1.9){dw=e.w*1.9*breathe;dh=dw/ar;}
      const dx=ex+e.w/2-dw/2, dy=ey+e.h-dh+flyBob;
      const prevSmooth=CX.imageSmoothingEnabled;
      CX.imageSmoothingEnabled=true;
      const defaultFacesRight=!!EN3_FACES_RIGHT[e.type];
      const wantFaceRight=flipX;
      if(flipX){CX.translate(ex+e.w/2,0);CX.scale(-1,1);CX.translate(-(ex+e.w/2),0);} // deshacer volteo genérico
      if(wantFaceRight!==defaultFacesRight){CX.translate(ex+e.w/2,0);CX.scale(-1,1);CX.translate(-(ex+e.w/2),0);}
      if(e.hitFlash>0){CX.filter='brightness(1.6) saturate(1.3)';}
      CX.drawImage(img,dx,dy,dw,dh);
      CX.filter='none';
      CX.imageSmoothingEnabled=prevSmooth;
    }
  } else if(EN1B[e.type]){
    // ── AREA 1 v2 — real ninja-temple creature art (bandit/dog/rat/crow/spirit) ──
    // All these sprites face LEFT by default, so the correction here is the
    // mirror image of the old EN1 set's — undo the generic flip, then only
    // re-apply it when actually moving right.
    const spr=EN1B[e.type];
    const img = (e.hitFlash>0) ? spr.dmg : spr.walk;
    if(img && img.complete && img.naturalWidth>0){
      const ar=img.naturalWidth/img.naturalHeight;
      const flyBob=(e.type==='crow'||e.type==='spirit') ? Math.sin(t*.15)*5 : 0;
      const breathe=1+Math.sin(t*.1)*0.03;
      const dh=e.h*1.55*breathe;
      const dw=dh*ar;
      const dx=ex+e.w/2-dw/2;
      const dy=ey+e.h-dh+flyBob;
      const prevSmooth=CX.imageSmoothingEnabled;
      CX.imageSmoothingEnabled=true;
      const wantFaceRight=flipX;
      if(flipX){CX.translate(ex+e.w/2,0);CX.scale(-1,1);CX.translate(-(ex+e.w/2),0);} // undo generic flip
      if(!wantFaceRight){CX.translate(ex+e.w/2,0);CX.scale(-1,1);CX.translate(-(ex+e.w/2),0);} // flip only when moving LEFT (default art faces RIGHT)
      if(e.hitFlash>0){CX.filter='brightness(1.6) saturate(1.3)';}
      CX.drawImage(img,0,0,img.naturalWidth,img.naturalHeight,dx,dy,dw,dh);
      CX.filter='none';
      CX.imageSmoothingEnabled=prevSmooth;
    }
  } else if(EN2B[e.type]){
    // ── AREA 2 — real lava-temple creature art (oni/babosa/arquero/samurai/araña) ──
    // Unlike the Area 1 set, these don't all share one default facing (the
    // samurai and spider face right, the rest face left), so each type is
    // corrected against its own observed default, same as the original EN1 set.
    const spr=EN2B[e.type];
    const img = (e.hitFlash>0) ? spr.dmg : spr.walk;
    if(img && img.complete && img.naturalWidth>0){
      const ar=img.naturalWidth/img.naturalHeight;
      const breathe=1+Math.sin(t*.1)*0.03;
      const dh=e.h*1.55*breathe;
      const dw=dh*ar;
      const dx=ex+e.w/2-dw/2;
      const dy=ey+e.h-dh;
      const prevSmooth=CX.imageSmoothingEnabled;
      CX.imageSmoothingEnabled=true;
      const EN2_FACES_RIGHT={oni:true,babosa:true,arquero:true,samurai:true,arana:false};
      // Corrected against the actual art after cleanup: babosa's mouth/eye
      // sits on the right of its shell (faces right, was wrongly false);
      // arana's eye cluster sits on the left (faces left, was wrongly true).
      const defaultFacesRight=EN2_FACES_RIGHT[e.type]===true;
      const wantFaceRight=flipX;
      if(flipX){CX.translate(ex+e.w/2,0);CX.scale(-1,1);CX.translate(-(ex+e.w/2),0);} // undo generic flip
      if(wantFaceRight!==defaultFacesRight){CX.translate(ex+e.w/2,0);CX.scale(-1,1);CX.translate(-(ex+e.w/2),0);} // apply this type's correct flip
      if(e.hitFlash>0){CX.filter='brightness(1.6) saturate(1.3)';}
      CX.drawImage(img,0,0,img.naturalWidth,img.naturalHeight,dx,dy,dw,dh);
      CX.filter='none';
      CX.imageSmoothingEnabled=prevSmooth;
    }
  } else if(EN1[e.type]){
    // ── AREA 1 — real creature art (mushroom/snail/bat/boar/bee/turtle) ──
    // Each source icon has its own natural facing (the snail's head points
    // right, the bee's face points left, etc.) so the generic flip above is
    // corrected per-type here: undo it, then re-apply only if this specific
    // sprite's default facing doesn't already match the direction of travel.
    const img=EN1[e.type];
    if(img && img.complete && img.naturalWidth>0){
      const ar=img.naturalWidth/img.naturalHeight;
      const flyBob=(e.type==='bat'||e.type==='bee') ? Math.sin(t*.15)*5 : 0;
      const breathe=1+Math.sin(t*.1)*0.03;
      const dh=e.h*1.55*breathe;
      const dw=dh*ar;
      const dx=ex+e.w/2-dw/2;
      const dy=ey+e.h-dh+flyBob;
      const prevSmooth=CX.imageSmoothingEnabled;
      CX.imageSmoothingEnabled=true;
      // default facing confirmed from the actual art
      // (kunai-hand + lean = ninja faces left; dog/rat/crow all face right);
      // spirit's reaching claw arm is on its left, so it defaults to facing left too
      const EN1_FACES_RIGHT={mushroom:true,snail:true,bat:true,boar:true,bee:true,turtle:true};
      const defaultFacesRight=EN1_FACES_RIGHT[e.type]!==false;
      const wantFaceRight=flipX; // flipX===true means this enemy is moving right
      if(flipX){CX.translate(ex+e.w/2,0);CX.scale(-1,1);CX.translate(-(ex+e.w/2),0);} // undo the generic flip
      if(wantFaceRight!==defaultFacesRight){CX.translate(ex+e.w/2,0);CX.scale(-1,1);CX.translate(-(ex+e.w/2),0);} // apply the correct one
      CX.drawImage(img,0,0,img.naturalWidth,img.naturalHeight,dx,dy,dw,dh);
      CX.imageSmoothingEnabled=prevSmooth;
    }
  } else if(e.type==='tubeGoomba'){
    // Original "Fungus Critter" — wide flat spotted cap + stubby round body,
    // distinct silhouette from any known mushroom-enemy design.
    const wk=Math.floor(t*.12)%2;
    const squish=1+Math.sin(t*.14)*0.05; // idle breathing
    const capW=e.w*.56, capH=e.h*.26;
    const bodyCx=ex+e.w/2, capCy=ey+e.h*.32;
    // Body (stubby, rounded)
    const bg3=CX.createRadialGradient(bodyCx-6,ey+e.h*.62,4,bodyCx,ey+e.h*.6,e.w*.5);
    bg3.addColorStop(0,'#8FD84A');bg3.addColorStop(.6,'#4E9A1E');bg3.addColorStop(1,'#2E6810');
    CX.fillStyle=bg3;CX.beginPath();CX.ellipse(bodyCx,ey+e.h*.6,e.w*.42*squish,e.h*.34,0,0,Math.PI*2);CX.fill();
    // Belly patch
    CX.fillStyle='rgba(230,255,190,.55)';CX.beginPath();CX.ellipse(bodyCx,ey+e.h*.66,e.w*.2,e.h*.16,0,0,Math.PI*2);CX.fill();
    // Flat mushroom cap (wide dome, not the classic rounded blob shape)
    const capG=CX.createLinearGradient(bodyCx,capCy-capH,bodyCx,capCy+capH*.4);
    capG.addColorStop(0,'#B8483C');capG.addColorStop(1,'#7A2418');
    CX.fillStyle=capG;
    CX.beginPath();CX.ellipse(bodyCx,capCy,capW,capH,0,Math.PI,0,true);CX.closePath();CX.fill();
    // Cap rim shadow
    CX.fillStyle='rgba(0,0,0,.25)';CX.beginPath();CX.ellipse(bodyCx,capCy,capW,capH*0.5,0,0,Math.PI);CX.fill();
    // Spots on cap (original pattern — 3 cream spots)
    CX.fillStyle='rgba(255,240,220,.85)';
    [[-0.32,-0.35],[0.1,-0.55],[0.36,-0.22]].forEach(([ox,oy])=>{
      CX.beginPath();CX.ellipse(bodyCx+ox*capW,capCy+oy*capH*2,capW*.13,capH*.4,0,0,Math.PI*2);CX.fill();
    });
    // Eyes (with occasional blink for life — original round-eye style)
    const blink=(Math.floor(t*.05)%23===0);
    CX.fillStyle='#FFF8E0';
    if(!blink){
      CX.beginPath();CX.ellipse(ex+e.w*.36,ey+e.h*.5,5.5,6.5,0,0,Math.PI*2);CX.fill();
      CX.beginPath();CX.ellipse(ex+e.w*.62,ey+e.h*.5,5.5,6.5,0,0,Math.PI*2);CX.fill();
      CX.fillStyle='#1A2A00';
      CX.beginPath();CX.arc(ex+e.w*.37,ey+e.h*.51,2.6,0,Math.PI*2);CX.fill();
      CX.beginPath();CX.arc(ex+e.w*.63,ey+e.h*.51,2.6,0,Math.PI*2);CX.fill();
      CX.fillStyle='#FFF';
      CX.beginPath();CX.arc(ex+e.w*.375,ey+e.h*.495,1,0,Math.PI*2);CX.fill();
      CX.beginPath();CX.arc(ex+e.w*.635,ey+e.h*.495,1,0,Math.PI*2);CX.fill();
    } else {
      CX.strokeStyle='#1A2A00';CX.lineWidth=2;
      CX.beginPath();CX.moveTo(ex+e.w*.31,ey+e.h*.5);CX.lineTo(ex+e.w*.41,ey+e.h*.5);CX.stroke();
      CX.beginPath();CX.moveTo(ex+e.w*.57,ey+e.h*.5);CX.lineTo(ex+e.w*.67,ey+e.h*.5);CX.stroke();
    }
    // Tiny scurrying feet
    const ff=wk?2.5:-2.5;
    CX.fillStyle='#2E6810';
    CX.beginPath();CX.ellipse(ex+e.w*.3,ey+e.h+ff*.4,7,4,0,0,Math.PI*2);CX.fill();
    CX.beginPath();CX.ellipse(ex+e.w*.7,ey+e.h-ff*.4,7,4,0,0,Math.PI*2);CX.fill();

  }else if(e.type==='buzzy'){
    // Original "Crystal Carapace" — faceted gem-shell beetle with glowing core seams.
    const bg2=CX.createLinearGradient(ex,ey,ex+e.w,ey+e.h);
    bg2.addColorStop(0,'#5577DD');bg2.addColorStop(.4,'#2A3AA0');bg2.addColorStop(1,'#0A1250');
    CX.fillStyle=bg2;CX.beginPath();CX.ellipse(ex+e.w/2,ey+e.h*.6,e.w*.48,e.h*.4,0,0,Math.PI*2);CX.fill();
    // Faceted crystal panels (triangular facets, not a domed stripe pattern)
    const ccx=ex+e.w/2,ccy=ey+e.h*.6;
    CX.strokeStyle='rgba(140,180,255,.55)';CX.lineWidth=1.4;
    const facets=[[0,-1],[0.85,-0.4],[0.85,0.4],[0,1],[-0.85,0.4],[-0.85,-0.4]];
    facets.forEach(([fx,fy])=>{
      CX.beginPath();CX.moveTo(ccx,ccy);CX.lineTo(ccx+fx*e.w*.42,ccy+fy*e.h*.34);CX.stroke();
    });
    CX.beginPath();CX.arc(ccx,ccy,e.w*.14,0,Math.PI*2);CX.stroke();
    // Glowing core seam (pulses)
    const glowP=0.5+Math.sin(t*.1)*.5;
    CX.fillStyle=`rgba(150,220,255,${0.25+glowP*.35})`;
    CX.beginPath();CX.arc(ccx,ccy,e.w*.1,0,Math.PI*2);CX.fill();
    // Shell highlight
    CX.fillStyle='rgba(200,215,255,.22)';CX.beginPath();CX.ellipse(ex+e.w*.36,ey+e.h*.42,e.w*.16,e.h*.12,-.4,0,Math.PI*2);CX.fill();
    // Head — angular helm-like plate instead of a round dome
    CX.fillStyle='#161638';
    CX.beginPath();CX.moveTo(ex+e.w*.42,ey+e.h*.16);CX.lineTo(ex+e.w*.78,ey+e.h*.08);CX.lineTo(ex+e.w*.82,ey+e.h*.3);CX.lineTo(ex+e.w*.5,ey+e.h*.34);CX.closePath();CX.fill();
    CX.fillStyle='#FF5555';CX.beginPath();CX.arc(ex+e.w*.68,ey+e.h*.17,4,0,Math.PI*2);CX.fill();
    CX.fillStyle='#FFF';CX.beginPath();CX.arc(ex+e.w*.69,ey+e.h*.16,1.5,0,Math.PI*2);CX.fill();
    // Feet
    const fw2=Math.sin(t*.18)*3;
    CX.fillStyle='#161638';CX.fillRect(ex+2,ey+e.h-fw2,14,8);CX.fillRect(ex+e.w-16,ey+e.h+fw2,14,8);

  }else if(e.type==='koopa'){
    // Original "Shellback Drake" — hexagon-tiled shell + small dragon head/snout,
    // distinct from any turtle-style shelled-enemy silhouette.
    const bob=Math.sin(t*.13)*2;
    const cx0=ex+e.w*.44, cy0=ey+e.h*.58+bob;
    const sg=CX.createRadialGradient(cx0-8,cy0-8,4,cx0,cy0,e.w*.5);
    sg.addColorStop(0,'#D8E840');sg.addColorStop(.55,'#8AA400');sg.addColorStop(1,'#3A4A00');
    CX.fillStyle=sg;CX.beginPath();CX.ellipse(cx0,cy0,e.w*.44,e.h*.37,0,0,Math.PI*2);CX.fill();
    // Hexagon shell-plate pattern (original, not stripes)
    CX.strokeStyle='rgba(50,60,0,.45)';CX.lineWidth=1.3;
    const hexR=e.w*.11;
    for(let row=-1;row<=1;row++){
      for(let col=-1;col<=1;col++){
        const hx=cx0+col*hexR*1.6+(row%2!==0?hexR*.8:0), hy=cy0+row*hexR*1.3;
        if(Math.hypot(hx-cx0,hy-cy0)>e.w*.38)continue;
        CX.beginPath();
        for(let k=0;k<6;k++){const a=Math.PI/3*k-Math.PI/6;const px3=hx+Math.cos(a)*hexR*.55,py3=hy+Math.sin(a)*hexR*.55;k===0?CX.moveTo(px3,py3):CX.lineTo(px3,py3);}
        CX.closePath();CX.stroke();
      }
    }
    CX.fillStyle='rgba(255,255,255,.18)';CX.beginPath();CX.ellipse(cx0-e.w*.14,cy0-e.h*.16,e.w*.15,e.h*.1,-.4,0,Math.PI*2);CX.fill();
    // Small dragon-ish head with snout + brow ridge
    const headCx=ex+e.w*.68, headCy=ey+e.h*.24+bob*.5;
    CX.fillStyle='#EEC24A';
    CX.beginPath();CX.ellipse(headCx,headCy,e.w*.24,e.h*.19,0,0,Math.PI*2);CX.fill();
    CX.beginPath();CX.ellipse(headCx+e.w*.16,headCy+e.h*.04,e.w*.1,e.h*.07,0,0,Math.PI*2);CX.fill(); // snout
    // Brow ridge (dragon-like, not a turtle beak)
    CX.fillStyle='#C89A2A';CX.beginPath();
    CX.moveTo(headCx-e.w*.14,headCy-e.h*.12);CX.lineTo(headCx+e.w*.06,headCy-e.h*.2);CX.lineTo(headCx+e.w*.1,headCy-e.h*.08);CX.closePath();CX.fill();
    CX.fillStyle='#2A1A00';CX.beginPath();CX.arc(headCx+e.w*.08,headCy-e.h*.02,3.6,0,Math.PI*2);CX.fill();
    CX.fillStyle='#FFF';CX.beginPath();CX.arc(headCx+e.w*.095,headCy-e.h*.035,1.2,0,Math.PI*2);CX.fill();
    const fw=Math.sin(t*.15)*3;
    CX.fillStyle='#EEC24A';CX.fillRect(ex+2,ey+e.h-fw,12,8);CX.fillRect(ex+e.w-14,ey+e.h+fw,12,8);

  }else if(e.type==='ghost'){
    const pulse=0.7+Math.sin(t*.08)*.3;
    CX.globalAlpha=pulse*.85;
    CX.fillStyle='rgba(220,220,255,.9)';CX.beginPath();CX.ellipse(ex+e.w/2,ey+e.h*.5,e.w*.46,e.h*.45,0,0,Math.PI*2);CX.fill();
    // Wavy bottom
    CX.fillStyle='rgba(200,200,240,.8)';
    CX.beginPath();CX.moveTo(ex,ey+e.h*.8);
    for(let gx2=0;gx2<=e.w;gx2+=e.w/4)CX.lineTo(ex+gx2,ey+e.h*.8+Math.sin(t*.1+gx2*.3)*6);
    CX.lineTo(ex+e.w,ey+e.h*.5);CX.closePath();CX.fill();
    CX.globalAlpha=1;
    // Eyes
    CX.fillStyle='#AA0088';CX.beginPath();CX.ellipse(ex+e.w*.32,ey+e.h*.4,5,6,0,0,Math.PI*2);CX.fill();
    CX.beginPath();CX.ellipse(ex+e.w*.68,ey+e.h*.4,5,6,0,0,Math.PI*2);CX.fill();
    CX.fillStyle='#FF00FF';CX.beginPath();CX.arc(ex+e.w*.33,ey+e.h*.38,2,0,Math.PI*2);CX.fill();
    CX.beginPath();CX.arc(ex+e.w*.69,ey+e.h*.38,2,0,Math.PI*2);CX.fill();
  }else if(e.type==='snowball'){
    CX.fillStyle='#E0F4FF';CX.beginPath();CX.arc(ex+e.w/2,ey+e.h*.55,e.w*.46,0,Math.PI*2);CX.fill();
    CX.fillStyle='rgba(255,255,255,.6)';CX.beginPath();CX.ellipse(ex+e.w*.35,ey+e.h*.36,e.w*.16,e.h*.1,-.4,0,Math.PI*2);CX.fill();
    CX.fillStyle='#003366';CX.beginPath();CX.arc(ex+e.w*.35,ey+e.h*.42,5,0,Math.PI*2);CX.fill();
    CX.beginPath();CX.arc(ex+e.w*.65,ey+e.h*.42,5,0,Math.PI*2);CX.fill();
    CX.fillStyle='#FFF';CX.beginPath();CX.arc(ex+e.w*.36,ey+e.h*.41,2,0,Math.PI*2);CX.fill();
    CX.beginPath();CX.arc(ex+e.w*.66,ey+e.h*.41,2,0,Math.PI*2);CX.fill();
    CX.strokeStyle='#002244';CX.lineWidth=2.5;
    CX.beginPath();CX.moveTo(ex+e.w*.3,ey+e.h*.58);CX.quadraticCurveTo(ex+e.w*.5,ey+e.h*.68,ex+e.w*.7,ey+e.h*.58);CX.stroke();
  }else if(e.type==='fish'){
    const bob=Math.sin(t*.1)*4;
    CX.fillStyle='#0088CC';CX.beginPath();CX.ellipse(ex+e.w*.45,ey+e.h*.5+bob,e.w*.4,e.h*.28,0,0,Math.PI*2);CX.fill();
    // Tail
    CX.beginPath();CX.moveTo(ex+e.w*.1,ey+e.h*.5+bob);CX.lineTo(ex-4,ey+e.h*.3+bob);CX.lineTo(ex-4,ey+e.h*.7+bob);CX.closePath();CX.fill();
    // Scales
    CX.strokeStyle='rgba(0,60,150,.4)';CX.lineWidth=1.5;
    CX.beginPath();CX.arc(ex+e.w*.5,ey+e.h*.5+bob,e.w*.2,Math.PI*.3,Math.PI*.9);CX.stroke();
    CX.fillStyle='#FFFFFF';CX.beginPath();CX.arc(ex+e.w*.65,ey+e.h*.42+bob,5,0,Math.PI*2);CX.fill();
    CX.fillStyle='#003366';CX.beginPath();CX.arc(ex+e.w*.66,ey+e.h*.42+bob,3,0,Math.PI*2);CX.fill();
    CX.fillStyle='rgba(255,220,0,.9)';CX.beginPath();CX.ellipse(ex+e.w*.7,ey+e.h*.55+bob,6,4,0,0,Math.PI*2);CX.fill();
  }else if(e.type==='jellyfish'){
    const pulse=1+Math.sin(t*.08)*.15;
    CX.save();CX.scale(1,pulse);
    const jy=ey/pulse;
    CX.fillStyle='rgba(180,50,220,.7)';CX.beginPath();CX.ellipse(ex+e.w/2,(jy+e.h*.4),e.w*.44,e.h*.36,0,0,Math.PI*2);CX.fill();
    CX.fillStyle='rgba(220,100,255,.4)';CX.beginPath();CX.ellipse(ex+e.w*.35,(jy+e.h*.28),e.w*.18,e.h*.12,-.4,0,Math.PI*2);CX.fill();
    CX.restore();
    // Tentacles
    for(let tj=0;tj<4;tj++){
      const tx2=ex+e.w*(tj*.25+.1);
      CX.strokeStyle='rgba(200,100,255,.6)';CX.lineWidth=2;
      CX.beginPath();CX.moveTo(tx2,ey+e.h*.72);CX.lineTo(tx2+Math.sin(t*.12+tj)*8,ey+e.h+8);CX.stroke();
    }
    CX.fillStyle='#FFF';CX.beginPath();CX.arc(ex+e.w*.35,ey+e.h*.38,4,0,Math.PI*2);CX.fill();
    CX.beginPath();CX.arc(ex+e.w*.65,ey+e.h*.38,4,0,Math.PI*2);CX.fill();
  }else if(e.type==='robot'){
    // Boxy robot
    CX.fillStyle='#6688AA';CX.fillRect(ex+4,ey+8,e.w-8,e.h-8);
    CX.fillStyle='#8899BB';CX.fillRect(ex+6,ey+6,e.w-12,14); // head
    CX.fillStyle='#223344';CX.fillRect(ex+2,ey+4,e.w-4,16);
    // Visor
    CX.fillStyle='#00FFEE';CX.fillRect(ex+6,ey+7,e.w-12,6);
    CX.fillStyle='rgba(0,255,200,.3)';CX.fillRect(ex+6,ey+7,e.w-12,2);
    // Antenna
    CX.fillStyle='#AABBCC';CX.fillRect(ex+e.w/2-2,ey,4,8);CX.fillStyle='#FF4444';CX.beginPath();CX.arc(ex+e.w/2,ey,4,0,Math.PI*2);CX.fill();
    // Body lines
    CX.strokeStyle='rgba(0,200,255,.3)';CX.lineWidth=1;
    CX.strokeRect(ex+8,ey+22,e.w-16,e.h-28);
    // Feet
    const rs=Math.floor(t*.1)%2;
    CX.fillStyle='#445566';CX.fillRect(ex+2,ey+e.h-4+rs,12,6);CX.fillRect(ex+e.w-14,ey+e.h-4-rs,12,6);
  }else if(e.type==='ufo'){
    const hov=Math.sin(t*.06)*4;
    CX.fillStyle='rgba(0,255,180,.15)';CX.beginPath();CX.ellipse(ex+e.w/2,ey+e.h*.7+hov+8,e.w*.6,8,0,0,Math.PI*2);CX.fill();
    const ug=CX.createLinearGradient(ex,ey+hov,ex+e.w,ey+e.h+hov);
    ug.addColorStop(0,'#88CCFF');ug.addColorStop(.5,'#4499DD');ug.addColorStop(1,'#2255AA');
    CX.fillStyle=ug;CX.beginPath();CX.ellipse(ex+e.w/2,ey+e.h*.6+hov,e.w*.48,e.h*.28,0,0,Math.PI*2);CX.fill();
    CX.fillStyle='rgba(180,230,255,.5)';CX.beginPath();CX.ellipse(ex+e.w*.38,ey+e.h*.54+hov,e.w*.18,e.h*.1,-.3,0,Math.PI*2);CX.fill();
    const dg=CX.createLinearGradient(ex+2,ey+hov,ex+e.w-2,ey+e.h*.5+hov);
    dg.addColorStop(0,'#CCDDFF');dg.addColorStop(1,'#4466AA');
    CX.fillStyle=dg;CX.beginPath();CX.ellipse(ex+e.w/2,ey+e.h*.38+hov,e.w*.3,e.h*.26,0,0,Math.PI*2);CX.fill();
    // Windows
    for(let wi=0;wi<3;wi++){
      CX.fillStyle=`hsl(${(t*5+wi*60)%360},80%,60%)`;
      CX.beginPath();CX.arc(ex+e.w*(.25+wi*.25),ey+e.h*.58+hov,4,0,Math.PI*2);CX.fill();
    }
  }else if(e.type==='fireling'){
    const fl=Math.sin(t*.1);
    const fg2=CX.createRadialGradient(ex+e.w/2,ey+e.h*.5,0,ex+e.w/2,ey+e.h*.5,e.w*.5);
    fg2.addColorStop(0,'#FFFFFF');fg2.addColorStop(.3,'#FFEE00');fg2.addColorStop(.6,'#FF6600');fg2.addColorStop(1,'rgba(200,0,0,0)');
    CX.fillStyle=fg2;CX.beginPath();CX.arc(ex+e.w/2,ey+e.h*.5,e.w*.5*(1+fl*.1),0,Math.PI*2);CX.fill();
    // Flame tips
    for(let fi=0;fi<5;fi++){const fa=fi*Math.PI*.4+t*.05;CX.fillStyle='rgba(255,100,0,.6)';CX.beginPath();CX.arc(ex+e.w*.5+Math.cos(fa)*e.w*.42,ey+e.h*.5+Math.sin(fa)*e.h*.42,5+Math.random()*4,0,Math.PI*2);CX.fill();}
    CX.fillStyle='#1A0000';CX.beginPath();CX.arc(ex+e.w*.35,ey+e.h*.45,5,0,Math.PI*2);CX.fill();
    CX.beginPath();CX.arc(ex+e.w*.65,ey+e.h*.45,5,0,Math.PI*2);CX.fill();
    CX.fillStyle='#FFFFFF';CX.beginPath();CX.arc(ex+e.w*.36,ey+e.h*.44,2,0,Math.PI*2);CX.fill();
    CX.beginPath();CX.arc(ex+e.w*.66,ey+e.h*.44,2,0,Math.PI*2);CX.fill();
  }else if(e.type==='skeleton'){
    // Skeleton head
    CX.fillStyle='#EEEECC';CX.beginPath();CX.ellipse(ex+e.w*.5,ey+e.h*.28,e.w*.38,e.h*.28,0,0,Math.PI*2);CX.fill();
    // Eyes
    CX.fillStyle='#221100';CX.fillRect(ex+e.w*.26,ey+e.h*.18,8,8);CX.fillRect(ex+e.w*.56,ey+e.h*.18,8,8);
    // Nose holes
    CX.fillStyle='#443322';CX.fillRect(ex+e.w*.4,ey+e.h*.28,4,4);CX.fillRect(ex+e.w*.52,ey+e.h*.28,4,4);
    // Teeth
    for(let si=0;si<4;si++){CX.fillStyle=si%2?'#CCCC99':'#FFFFFF';CX.fillRect(ex+e.w*.28+si*6,ey+e.h*.4,5,6);}
    // Body
    CX.strokeStyle='#BBBBAA';CX.lineWidth=3;
    CX.beginPath();CX.moveTo(ex+e.w*.5,ey+e.h*.55);CX.lineTo(ex+e.w*.5,ey+e.h*.85);CX.stroke();
    CX.beginPath();CX.moveTo(ex+e.w*.22,ey+e.h*.62);CX.lineTo(ex+e.w*.78,ey+e.h*.62);CX.stroke();
    // Legs walk
    const sk=Math.sin(t*.14)*12;
    CX.beginPath();CX.moveTo(ex+e.w*.5,ey+e.h*.85);CX.lineTo(ex+e.w*.32+sk,ey+e.h+4);CX.stroke();
    CX.beginPath();CX.moveTo(ex+e.w*.5,ey+e.h*.85);CX.lineTo(ex+e.w*.68-sk,ey+e.h+4);CX.stroke();
  }else if(e.type==='cloud_enemy'){
    CX.fillStyle='rgba(180,180,200,.9)';
    CX.beginPath();CX.ellipse(ex+e.w*.5,ey+e.h*.55,e.w*.47,e.h*.35,0,0,Math.PI*2);CX.fill();
    CX.beginPath();CX.ellipse(ex+e.w*.28,ey+e.h*.4,e.w*.28,e.h*.3,0,0,Math.PI*2);CX.fill();
    CX.beginPath();CX.ellipse(ex+e.w*.72,ey+e.h*.42,e.w*.24,e.h*.28,0,0,Math.PI*2);CX.fill();
    CX.fillStyle='#444466';CX.beginPath();CX.arc(ex+e.w*.34,ey+e.h*.5,5,0,Math.PI*2);CX.fill();
    CX.beginPath();CX.arc(ex+e.w*.62,ey+e.h*.5,5,0,Math.PI*2);CX.fill();
    CX.strokeStyle='#222244';CX.lineWidth=2;
    CX.beginPath();CX.moveTo(ex+e.w*.3,ey+e.h*.68);CX.quadraticCurveTo(ex+e.w*.5,ey+e.h*.78,ex+e.w*.7,ey+e.h*.68);CX.stroke();
  }else if(e.type==='thunder_enemy'){
    // Electric crab/slug
    CX.fillStyle='#2233AA';CX.beginPath();CX.ellipse(ex+e.w*.5,ey+e.h*.55,e.w*.46,e.h*.38,0,0,Math.PI*2);CX.fill();
    CX.strokeStyle='#AABBFF';CX.lineWidth=2;
    CX.beginPath();CX.arc(ex+e.w*.5,ey+e.h*.55,e.w*.46,0,Math.PI*2);CX.stroke();
    CX.fillStyle='#CCDDFF';CX.beginPath();CX.arc(ex+e.w*.34,ey+e.h*.44,5,0,Math.PI*2);CX.fill();
    CX.beginPath();CX.arc(ex+e.w*.66,ey+e.h*.44,5,0,Math.PI*2);CX.fill();
    // Electric sparks
    if(Math.random()<0.4){CX.strokeStyle='rgba(200,220,255,.7)';CX.lineWidth=1.5;
      CX.beginPath();CX.moveTo(ex+e.w*.5,ey);CX.lineTo(ex+e.w*.5+rnd(-8,8),ey+10);CX.lineTo(ex+e.w*.5+rnd(-5,5),ey+20);CX.stroke();}
  }else{
    // Regular goomba (fallback)
    const wk=Math.floor(t*.12)%2;
    const gg2=CX.createLinearGradient(ex,ey,ex,ey+e.h);
    gg2.addColorStop(0,'#D06020');gg2.addColorStop(1,'#904010');
    CX.fillStyle=gg2;CX.beginPath();CX.ellipse(ex+e.w/2,ey+e.h*.54,e.w*.5,e.h*.42,0,0,Math.PI*2);CX.fill();
    CX.fillStyle='#E8A070';CX.beginPath();CX.ellipse(ex+e.w/2,ey+e.h*.3,e.w*.44,e.h*.3,0,0,Math.PI*2);CX.fill();
    CX.fillStyle='#1A0800';CX.beginPath();CX.ellipse(ex+e.w*.3,ey+e.h*.22,4,5,0,0,Math.PI*2);CX.fill();
    CX.beginPath();CX.ellipse(ex+e.w*.7,ey+e.h*.22,4,5,0,0,Math.PI*2);CX.fill();
    CX.fillStyle='#FFF';CX.beginPath();CX.arc(ex+e.w*.32,ey+e.h*.2,1.5,0,Math.PI*2);CX.fill();
    CX.beginPath();CX.arc(ex+e.w*.72,ey+e.h*.2,1.5,0,Math.PI*2);CX.fill();
    CX.strokeStyle='#500';CX.lineWidth=2.5;
    CX.beginPath();CX.moveTo(ex+4,ey+e.h*.14);CX.lineTo(ex+e.w*.38,ey+e.h*.18);CX.stroke();
    CX.beginPath();CX.moveTo(ex+e.w*.62,ey+e.h*.18);CX.lineTo(ex+e.w-4,ey+e.h*.14);CX.stroke();
    const ff=wk?2:-2;
    CX.fillStyle='#1A0800';
    CX.beginPath();CX.ellipse(ex+e.w*.28,ey+e.h+ff,8,5,0,0,Math.PI*2);CX.fill();
    CX.beginPath();CX.ellipse(ex+e.w*.72,ey+e.h-ff,8,5,0,0,Math.PI*2);CX.fill();
  }

  // Close slide-in clip
  if(e.slideIn > 0) { CX.restore(); }
  CX.globalAlpha = 1;
  CX.shadowBlur = 0;

  // ── SPECIAL ENEMY EFFECTS ──
  if(e.effect && e.alive){
    const et=Date.now()*.001;
    // Perf guard: with several elemental enemies on screen at once (common
    // in the longer/harder levels) these per-enemy particle loops add up —
    // trim them when the game has already detected low FPS instead of
    // paying full cost regardless of how many are on screen.
    const _effLite=_perfMode==='lite';
    if(e.effect==='fire'){
      // Flames around enemy
      CX.save();
      for(let fi=0;fi<(_effLite?3:6);fi++){
        const fa=fi*Math.PI/3+et*1.5+Math.sin(et*3+fi)*0.5;
        const fr=e.w*.5+Math.sin(et*4+fi*1.3)*4;
        const fx2=ex+e.w/2+Math.cos(fa)*fr;
        const fy2=ey+e.h/2+Math.sin(fa)*fr;
        const fsize=6+Math.sin(et*5+fi*2)*3;
        const fhue=Math.floor(Math.random()*30);
        CX.globalAlpha=0.55+Math.sin(et*6+fi)*.3;
        CX.fillStyle=`hsl(${fhue},100%,60%)`;
        CX.beginPath();CX.arc(fx2,fy2,fsize,0,Math.PI*2);CX.fill();
      }
      // Top flame wisps
      for(let wi=0;wi<(_effLite?2:4);wi++){
        CX.globalAlpha=0.5+Math.sin(et*4+wi)*.3;
        CX.fillStyle=wi%2===0?'#FF4400':'#FFAA00';
        const wh=8+Math.sin(et*3+wi)*4;
        CX.beginPath();CX.arc(ex+e.w*(.25+wi*.17),ey-wh*.5+Math.sin(et*4+wi*1.3)*3,4,0,Math.PI*2);CX.fill();
      }
      CX.globalAlpha=1;CX.restore();
    } else if(e.effect==='electric'){
      // Electric sparks / zapping aura
      CX.save();
      const pulse2=0.6+Math.sin(et*8)*.4;
      CX.globalAlpha=pulse2*.5;
      CX.strokeStyle='#AADDFF';CX.lineWidth=1.5;
      for(let si=0;si<(_effLite?2:5);si++){
        const sa=si*Math.PI*.4+et*3;
        const sr=e.w*.6+Math.sin(et*6+si)*5;
        CX.beginPath();CX.moveTo(ex+e.w/2,ey+e.h/2);
        CX.lineTo(ex+e.w/2+Math.cos(sa)*sr+rnd(-4,4),ey+e.h/2+Math.sin(sa)*sr+rnd(-4,4));
        CX.stroke();
      }
      // Blue ring
      CX.globalAlpha=0.4+Math.sin(et*6)*.3;
      CX.strokeStyle='#00AAFF';CX.lineWidth=2.5;
      CX.beginPath();CX.arc(ex+e.w/2,ey+e.h/2,e.w*.6+Math.sin(et*5)*3,0,Math.PI*2);CX.stroke();
      CX.globalAlpha=1;CX.restore();
    } else if(e.effect==='dark'){
      // Dark pulsing aura / shadow
      CX.save();
      for(let di=0;di<(_effLite?1:3);di++){
        const dr=e.w*(.55+di*.18)+Math.sin(et*3+di)*.5*(di+1);
        CX.globalAlpha=(0.25-di*.06)*(.7+Math.sin(et*4+di)*.3);
        CX.fillStyle=`rgba(80,0,120,1)`;
        CX.beginPath();CX.arc(ex+e.w/2,ey+e.h/2,dr,0,Math.PI*2);CX.fill();
      }
      // Purple orbiting orbs
      for(let oi=0;oi<(_effLite?1:3);oi++){
        const oa=et*2+oi*Math.PI*2/3;
        const orx=ex+e.w/2+Math.cos(oa)*e.w*.65;
        const ory=ey+e.h/2+Math.sin(oa)*e.h*.55;
        CX.globalAlpha=0.7;CX.fillStyle='#CC44FF';
        CX.beginPath();CX.arc(orx,ory,3.5,0,Math.PI*2);CX.fill();
      }
      CX.globalAlpha=1;CX.restore();
    }
  }

  // "?" bubble when being questioned
  if(e.beingQ){
    CX.fillStyle='rgba(0,0,0,.8)';CX.beginPath();
    if(CX.roundRect)CX.roundRect(ex-4,ey-40,e.w+8,32,7);else CX.rect(ex-4,ey-40,e.w+8,32);
    CX.fill();
    // Bold yellow border on bubble
    CX.strokeStyle='#FFD700';CX.lineWidth=2;CX.stroke();
    CX.fillStyle='#FFD700';
    CX.font=`${Math.floor(W*.025)}px NJ Display,system-ui,sans-serif`;
    CX.textAlign='center';CX.fillText('?',ex+e.w/2,ey-16);
  }
  CX.shadowBlur=0;CX.restore();
}
// Meta del nivel con arte nuevo (antes: asta con bandera)
function nvDrawMeta(fx,GY,jefe,pulse,abierta){
  const im=nvImg(jefe?'nivel9/decorado/torii_rojo_negro':'nivel9/decorado/estandarte_sakura_mastil');
  if(!im.complete||!im.naturalWidth) return false;
  const h=jefe?215:235, w=h*im.naturalWidth/im.naturalHeight;
  CX.save();
  if(abierta){ CX.shadowColor='#FFD700'; CX.shadowBlur=18+pulse*14; }
  CX.drawImage(im,fx+4-w/2,GY-h+6,w,h);
  CX.restore(); return true;
}
function drawFlag(fx){
  const GY=groundY(), t=Date.now(), lv=curLV();
  if(fx>W+100||fx<-100)return;
  const gt=lv.goalType||'door';
  const pulse=Math.sin(t*.004)*0.5+0.5;
  const wave=Math.sin(t*.005)*6;

  CX.save();
  // ── Portales de los niveles 1-10: PNG (cerrado/abierto), sin efectos de canvas pesados
  const _pn=_portalNumFor(gt,lv);
  if(_pn){
    const _pk='portal_'+String(_pn).padStart(2,'0')+((GS.allQsDone||_ADMIN)?'_abierto':'_cerrado');
    drawPortalPNG(_pk,fx,GY,pulse,!!(GS.allQsDone||_ADMIN));
  } else if(gt==='crypt'||gt==='storm'||gt==='galaxy'||gt==='hell'||gt==='throne'){
    // Hard mode boss: draw boss + flag pole — boss is drawn in drawBoss()
    // Ominous dark-energy wisps rising from the arena floor, so it reads as
    // a boss lair rather than a plain flagpole.
    for(let wi=0;wi<4;wi++){
      const wp=((t*.0004+wi*.27)%1);
      const wx=fx+Math.sin(t*.0015+wi*2)*24;
      CX.save();CX.globalAlpha=(1-wp)*0.3;
      CX.strokeStyle=(GS.allQsDone||_ADMIN)?'#FFD700':'#CC0044';CX.lineWidth=3;
      CX.beginPath();CX.moveTo(wx,GY-wp*140);CX.quadraticCurveTo(wx+14,GY-wp*140-20,wx,GY-wp*140-40);CX.stroke();
      CX.restore();
    }
    const pH=190;
    if(!nvDrawMeta(fx,GY,true,pulse,!!(GS.allQsDone||_ADMIN))){   // puerta torii nueva; si no carga, la bandera de siempre
      CX.fillStyle='rgba(0,0,0,.22)';CX.fillRect(fx+6,GY-pH,4,pH+6);
      const pg=CX.createLinearGradient(fx,0,fx+8,0);
      pg.addColorStop(0,'#DDD');pg.addColorStop(.4,'#FFF');pg.addColorStop(1,'#888');
      CX.fillStyle=pg;CX.fillRect(fx,GY-pH,8,pH+6);
      const fc=(GS.allQsDone||_ADMIN)?'#FFD700':'#FF2244';
      CX.fillStyle=fc;CX.shadowColor=fc;CX.shadowBlur=15+pulse*10;
      CX.beginPath();CX.moveTo(fx+8,GY-pH);CX.lineTo(fx+55,GY-pH+18+wave);CX.lineTo(fx+8,GY-pH+36);CX.closePath();CX.fill();
      if((GS.allQsDone||_ADMIN)){CX.font='16px serif';CX.textAlign='center';CX.fillText('💀',fx+28,GY-pH+27+wave/2);}

    }
    oTxt((GS.allQsDone||_ADMIN)?'¡VENCISTE!':'BOSS',fx+4,GY-pH-12,'#FF4444',Math.floor(W*.011),'center',4,'rgba(0,0,0,.95)');
    // Draw boss if hard mode
    if(GS.phase==='hard')drawBoss(fx,GY);
    if(GS.phase==='hard')drawBossBullets();
    return;
  } else {
    // Meta por defecto: estandarte de sakura (arte nuevo); si no carga, la bandera de siempre
    const pH=190;
    if(!nvDrawMeta(fx,GY,false,pulse,!!(GS.allQsDone||_ADMIN))){
      CX.fillStyle='rgba(0,0,0,.22)';CX.fillRect(fx+6,GY-pH,4,pH+6);
      const pg=CX.createLinearGradient(fx,0,fx+8,0);
      pg.addColorStop(0,'#DDD');pg.addColorStop(.4,'#FFF');pg.addColorStop(1,'#888');
      CX.fillStyle=pg;CX.fillRect(fx,GY-pH,8,pH+6);
      const wave2=Math.sin(t*.005)*5;
      const fc2=(GS.allQsDone||_ADMIN)?'#FFD700':'#3CB800';
      CX.fillStyle=fc2;CX.beginPath();CX.moveTo(fx+8,GY-pH);CX.lineTo(fx+55,GY-pH+18+wave2);CX.lineTo(fx+8,GY-pH+36);CX.closePath();CX.fill();
      if((GS.allQsDone||_ADMIN)){CX.font='16px serif';CX.textAlign='center';CX.fillText('⭐',fx+28,GY-pH+27+wave2/2);}

    }
    oTxt('META',fx+4,GY-pH-12,'#FFFFFF',Math.floor(W*.011),'center',4,'rgba(0,0,0,.95)');
  }
  CX.shadowBlur=0;CX.restore();
  if((GS.allQsDone||_ADMIN)&&!GS.doneFired){
    oTxt('🏁 ¡ENTRA!',fx,groundY()-140,'#FFE040',Math.floor(W*.014),'center',5,'rgba(0,0,0,.98)');
  }
}

// ── BOSS SYSTEM (hard mode) ──
function drawBoss(fx, GY){
  if(!bossFight.active&&bossFight.hp<=0)return;
  const t=Date.now(), pulse=Math.sin(t*.006)*0.5+0.5;
  const epic=!!(bossFight.epic);
  // Epic boss is MUCH larger and shrinks as HP drops dramatically
  const bw=epic ? (120+bossFight.hp*30) : (80+bossFight.hp*10);
  const bh=epic ? (150+bossFight.hp*28) : (100+bossFight.hp*12);
  const bx=fx-bw*0.6;
  const by=GY-bh;

  CX.save();

  {
    // ── JEFE: sprite PNG (normal / herido) en vez de cientos de trazos con shadowBlur ──
    const _gt=(curLV()&&curLV().goalType)||'';
    const _n=BOSS_BY_GOAL[_gt]||(epic?2:1);
    const _hurt=bossFight.hp<=Math.ceil(bossFight.maxHp/2);
    const _bi=SPR['boss_'+_n+(_hurt?'_herido':'_normal')];
    let _top=by;
    if(_bi&&_bi.complete&&_bi.naturalWidth){
      const ar=_bi.naturalWidth/_bi.naturalHeight;
      const breathe=1+Math.sin(t*.0035)*0.025;
      let dh=bh*1.1*breathe, dw=dh*ar;
      if(dw>bw*1.5){dw=bw*1.5*breathe;dh=dw/ar;}
      _top=GY+2-dh;
      CX.imageSmoothingEnabled=true;
      if(bossFight.hp===1) CX.globalAlpha=0.8+Math.sin(t*.02)*0.2;
      CX.drawImage(_bi,bx+bw/2-dw/2,_top,dw,dh);
      CX.globalAlpha=1;
    }
    CX.textAlign='center';
    for(let h=0;h<bossFight.maxHp;h++){
      CX.font=`${h<bossFight.hp?(epic?24:18):(epic?16:14)}px serif`;
      CX.globalAlpha=h<bossFight.hp?1:0.25;
      CX.fillText('💀',bx+bw*((h+0.5)/bossFight.maxHp),_top-6);
    }
  }

  CX.globalAlpha=1;
  if(!bossFight.active&&bossFight.hp>0){
    const fsDist=Math.floor(W*.012);
    const lbl=epic?'💀 ¡4 RESPUESTAS PARA VENCER!':'⚔️ ¡DERROTA AL JEFE!';
    const col=epic?`hsl(${(t*.04)%360},100%,65%)`:'#FF4444';
    oTxt(lbl,bx+bw/2,by-45,col,fsDist,'center',4,'rgba(0,0,0,.95)');
    oTxt(`${bossFight.hp}/${bossFight.maxHp} 💀`,bx+bw/2,by-65,'#FFD700',fsDist*.8,'center',3,'rgba(0,0,0,.95)');
  }
  if(bossFight.beingQ){
    CX.fillStyle='rgba(0,0,0,.88)';CX.beginPath();
    if(CX.roundRect)CX.roundRect(bx+bw/2-35,by-65,70,38,8);else CX.rect(bx+bw/2-35,by-65,70,38);CX.fill();
    CX.strokeStyle=epic?'#CC00FF':'#FFD700';CX.lineWidth=2;CX.stroke();
    const qColor=epic?`hsl(${(t*.04)%360},100%,70%)`:'#FFD700';
    CX.fillStyle=qColor;CX.font=`${Math.floor(W*.028)}px NJ Display,system-ui,sans-serif`;CX.textAlign='center';CX.fillText('?',bx+bw/2,by-38);
  }
  CX.restore();
}
function initBoss(){
  const epic=!!(curLV()&&curLV().epicBoss);
  const hp=epic?4:5;
  bossFight={active:false,hp:hp,maxHp:hp,e:null,beingQ:false,epic:epic,_lastHp:hp,
    encountered:false, attackTimer:epic?150:210, telegraph:0, attackKind:null};
  bossBullets=[];
}
function openBossQ(){
  if(bossFight.active||!GS.allQsDone||bossFight.hp<=0)return;
  bossFight.active=true;bossFight.beingQ=true;
  bossBullets=[]; bossFight.telegraph=0; // pause combat fairly while the question is open
  AQ=true;AQbonus=false;AQe=null;
  curQ=genQ(false,false); // boss questions stay classic — highest stakes
  SFX.attack();
  // Build special boss Q panel
  const qpanel=document.getElementById('qpanel');
  qpanel.classList.add('bonus');
  document.getElementById('qctx').textContent='💀 JEFE — ¡RESPONDE CORRECTAMENTE!';
  document.getElementById('qctx').classList.add('bonus');
  buildQDom(false,'💀 JEFE — ¡RESPONDE CORRECTAMENTE!');
  qpanel.classList.add('on');
  document.getElementById('tring').classList.add('on');
  startTimer();
  // Swap onAns to boss-specific
  GS._bossMode=true;
}

// ── FLAG CHECK FOR BOSS ──
// ── BOSS ATTACKS (real combat layer, not just quiz gate) ──
// While the boss is alive and no question is open, it periodically winds up
// and throws an attack the player must jump over or shoot down. This gives
// the fight an actual skill/logic layer beyond answering multiplication —
// dodge timing + choosing when to approach and trigger the next question.
function updateBossAttacks(dt){
  const GT=curLV().goalType||'door';
  const hardGoals=['crypt','storm','galaxy','hell','throne'];
  if(!hardGoals.includes(GT))return;
  if(bossFight.hp<=0)return;

  const playerMid=P.x+P.w/2, bossX=flagX;
  if(!bossFight.encountered && Math.abs(playerMid-bossX)<720){
    bossFight.encountered=true;
    screenShake(bossFight.epic?10:6,350);
    spawnTfx(W/2-110,H*.3,bossFight.epic?'👑 ¡EL REY DEL CAOS DESPIERTA!':'💀 ¡EL JEFE APARECE!',bossFight.epic?'#CC00FF':'#FF4444','clamp(13px,2.6vw,20px)');
    try{ tone(60,'sawtooth',.6,.3,0); }catch(e){}
  }
  if(!bossFight.encountered)return;

  const canAttack = !AQ && !bossFight.beingQ;
  if(canAttack){
    if(bossFight.telegraph>0){
      bossFight.telegraph-=dt;
      if(bossFight.telegraph<=0) _bossFire();
    } else {
      bossFight.attackTimer-=dt;
      if(bossFight.attackTimer<=0){
        bossFight.telegraph = bossFight.epic ? 40 : 50; // wind-up frames (visual charge)
        bossFight.attackKind = (bossFight.epic && Math.random()<0.45) ? 'pulse' : 'fireball';
        try{ tone(180,'sawtooth',.25,.15,0); }catch(e){}
      }
    }
  }

  // Move + collide boss projectiles
  const GY=groundY();
  for(let i=bossBullets.length-1;i>=0;i--){
    const bb=bossBullets[i];
    bb.x+=bb.vx*dt; bb.t=(bb.t||0)+dt;
    if(bb.kind==='pulse'){ bb.y=GY-18+Math.sin(bb.t*0.25)*6; } // ground-hugging wave
    // off-screen cleanup (world coords)
    if(bb.x<flagX-1400||bb.x>flagX+400){ bossBullets.splice(i,1); continue; }
    // shot down by the player's own bullets — dodge OR shoot, real choice
    let shotDown=false;
    for(let j=bullets.length-1;j>=0;j--){
      const pb=bullets[j];
      if(Math.abs(pb.x-bb.x)<26 && Math.abs(pb.y-bb.y)<26){
        bullets.splice(j,1); bossBullets.splice(i,1);
        spawnPfx(bb.x-camX,bb.y,bb.kind==='pulse'?'#CC66FF':'#FF8800',10);
        SFX.explode(); shotDown=true; break;
      }
    }
    if(shotDown)continue;
    // hit player
    const px=P.x+P.w/2, py=P.y+P.h/2;
    if(P.iframes<=0 && Math.abs(px-bb.x)<26 && Math.abs(py-bb.y)<24 && !P.ghostOn && !P.shieldOn){
      bossBullets.splice(i,1);
      GS.lives--; GS.streak=0; P.iframes=100; flashRed(); screenShake(6,220); SFX.wrong();
      P.vx=(px<bb.x?-1:1)*6; P.vy=-5;
      spawnPfx(px-camX,py,'#FF3344',12);
      spawnTfx(px-camX-30,py-40,'💥 ¡Golpe del jefe!','#FF4466','clamp(9px,1.8vw,12px)');
      updHUD();
      if(GS.lives<=0) gameOver();
    } else if(P.iframes<=0 && (P.shieldOn||P.ghostOn) && Math.abs(px-bb.x)<26 && Math.abs(py-bb.y)<24){
      bossBullets.splice(i,1);
      spawnPfx(px-camX,py,'#88CCFF',8);
      spawnTfx(px-camX-20,py-40,'🛡️ ¡Bloqueado!','#66CCFF','clamp(9px,1.8vw,12px)');
    }
  }
}
function _bossFire(){
  const epic=!!bossFight.epic;
  const bw=epic?(120+bossFight.hp*30):(80+bossFight.hp*10);
  const bh=epic?(150+bossFight.hp*28):(100+bossFight.hp*12);
  const bx=flagX-bw*0.6, GY=groundY();
  bossFight.attackTimer = epic ? (130+Math.random()*90) : (170+Math.random()*110);
  bossFight.telegraph=0;
  if(bossFight.attackKind==='pulse'){
    bossBullets.push({x:bx,y:GY-18,vx:-6.4,kind:'pulse'});
    screenShake(4,150);
  } else {
    bossBullets.push({x:bx,y:GY-bh*0.42,vx:-5.2,kind:'fireball'});
  }
  spawnPfx(bx-camX,GY-bh*0.4,epic?'#CC00FF':'#FF6600',8);
  try{ tone(epic?90:120,'square',.3,.2,0); }catch(e){}
}
function drawBossBullets(){
  const t=Date.now();
  const _gt=(curLV()&&curLV().goalType)||'';
  bossBullets.forEach(bb=>{
    const sx=bb.x-camX, sy=bb.y;
    const key=bb.kind==='pulse'?'energy_2':(_BOSSP_BY_GOAL[_gt]||'bossp_fire');
    const im=SP2[key];
    if(_spReady(im)){
      const ar=im.naturalWidth/im.naturalHeight;
      const h=bb.kind==='pulse'?44:40, w=h*ar;
      CX.save();CX.translate(sx,sy);
      if(bb.kind==='pulse') CX.rotate(t*0.006); else CX.rotate((bb.vx||-1)<0?0.785:-2.356);
      CX.drawImage(im,-w/2,-h/2,w,h);CX.restore();
    }
  });
  // Telegraph warning (boss charging up before it fires)
  if(bossFight.telegraph>0){
    const epic=!!bossFight.epic;
    const bw=epic?(120+bossFight.hp*30):(80+bossFight.hp*10);
    const bh=epic?(150+bossFight.hp*28):(100+bossFight.hp*12);
    const bx=flagX-bw*0.6-camX, GY2=groundY();
    const flick=Math.sin(t*.05)>0;
    CX.save();
    CX.globalAlpha=flick?0.9:0.4;
    CX.fillStyle=epic?'#FF00FF':'#FFCC00';
    CX.beginPath();CX.arc(bx+bw*0.5,GY2-bh*0.42,16,0,Math.PI*2);CX.fill();
    CX.restore();
  }
}

function checkFlagBoss(){
  const GT=curLV().goalType||'door';
  const hardGoals=['crypt','storm','galaxy','hell','throne'];
  if(!hardGoals.includes(GT))return;
  if(!GS.allQsDone||GS.doneFired)return;

  // Boss already dead → complete level
  if(bossFight.hp<=0){levelDone();return;}

  // Don't open a new question if one is already open
  if(AQ||bossFight.active)return;

  // Use WORLD coordinates (not screen) for reliable proximity
  const playerMid = P.x + P.w/2;
  const bossX = flagX; // boss is at flag position

  // Trigger on proximity (300 world px) OR bullet hit
  if(Math.abs(playerMid - bossX) < 300){
    openBossQ();
    return;
  }

  // Bullet hit check (world coords)
  const epic=!!(bossFight.epic);
  const bw=epic?(120+bossFight.hp*30):(80+bossFight.hp*10);
  const bh=epic?(150+bossFight.hp*28):(100+bossFight.hp*12);
  const bLeft=flagX - bw*0.6;
  const bRight=bLeft+bw;
  const bTop=groundY()-bh;

  for(let i=bullets.length-1;i>=0;i--){
    const b=bullets[i];
    if(b.x>bLeft && b.x<bRight && b.y>bTop && b.y<groundY()){
      bullets.splice(i,1);
      spawnPfx(b.x-camX, b.y,'#FF4444',6);
      openBossQ();
      break;
    }
  }
}

// ── TEXT WITH OUTLINE (always readable regardless of background) ──
/** @param {CanvasTextAlign} [align] */
function oTxt(text,x,y,fill,size,align='center',strokeW=3,strokeCol='rgba(0,0,0,.95)'){
  CX.font=`${size}px NJ Display,system-ui,sans-serif`;
  CX.textAlign=align;
  CX.lineWidth=strokeW+2;
  CX.strokeStyle=strokeCol;
  CX.lineJoin='round';
  CX.strokeText(text,x,y);
  CX.fillStyle=fill;
  CX.fillText(text,x,y);
}
let _lastScore=0, _lastStreak=0, _lastLives=99, _lifeMilestone=0;
function updHUD(){
  // Vida extra cada 10.000 puntos (máx. 8 vidas)
  {
    const _m=Math.floor(GS.totalScore/10000);
    if(_m<_lifeMilestone){ _lifeMilestone=_m; }
    else if(_m>_lifeMilestone){
      const _gain=_m-_lifeMilestone; _lifeMilestone=_m;
      if(GS.lives>0){
        GS.lives=Math.min(GS.lives+_gain,8);
        try{
          SFX.life();
          spawnTfx(W/2-110,H*.3,'🎉 +1 VIDA · '+(_m*10000).toLocaleString()+' PTS','#FF4488','clamp(14px,3vw,22px)');
          spawnPfx(W/2,H*.3,'#FFD700',20);
        }catch(e){}
      }
    }
  }
  document.getElementById('hName').textContent=GS.name.slice(0,10).toUpperCase();
  const sc=document.getElementById('hScore');
  sc.textContent=GS.totalScore.toLocaleString();
  if(GS.totalScore > _lastScore){ sc.classList.remove('score-bump'); void sc.offsetWidth; sc.classList.add('score-bump'); }
  _lastScore=GS.totalScore;
  const lv=curLV();
  document.getElementById('hLevel').textContent=(GS.phase==='hard'?'💀 S2-':'')+'NIVEL '+lv.n;
  document.getElementById('hQ').textContent=`${GS.qIdx}/${lv.qs}`;
  const stk=document.getElementById('hStreak');
  stk.textContent=`×${GS.streak}`;
  if(GS.streak > _lastStreak && GS.streak > 1){ stk.classList.remove('streak-pulse'); void stk.offsetWidth; stk.classList.add('streak-pulse'); }
  _lastStreak=GS.streak;
  const l=Math.max(0,GS.lives);
  const livEl=document.getElementById('hLives');
  livEl.innerHTML=('<img class="hh" src="'+_HUD_HEART_FULL+'">').repeat(l)+('<img class="hh" src="'+_HUD_HEART_EMPTY+'">').repeat(Math.max(0,8-l));
  if(l < _lastLives){ livEl.classList.remove('life-pulse'); void livEl.offsetWidth; livEl.classList.add('life-pulse'); }
  _lastLives=l;
  // Update power pills
  _updPowerPills();
}

function _updPowerPills(){
  const pills=document.getElementById('powerPills');
  if(!pills||!GS.running)return;
  const active=[];
  if(P.starOn&&!P.berserker) active.push({e:'🌟',c:'#FFFF00',bc:'rgba(255,200,0,.4)', t:Math.ceil(P.starTimer/60)+'s'});
  if(P.berserker) active.push({e:'💢',c:'#FF2200',bc:'rgba(255,30,0,.4)', t:Math.ceil(P.berserkerTimer/60)+'s'});
  if(P.superjump3x) active.push({e:'🦘',c:'#AAFFAA',bc:'rgba(100,255,100,.3)', t:Math.ceil(P.superjump3xTimer/60)+'s'});
  if(P.phantom)   active.push({e:'🌀',c:'#8844FF',bc:'rgba(130,60,255,.3)', t:Math.ceil(P.phantomTimer/60)+'s'});
  if(P.lightningStorm) active.push({e:'⚡',c:'#FFFF00',bc:'rgba(255,255,0,.3)', t:Math.ceil(P.lightningStormTimer/60)+'s'});
  if(P.shieldOn)   active.push({e:'🛡️',c:'#88FF88',bc:'rgba(0,200,80,.3)',  t:Math.ceil(P.shieldTimer/60)+'s'});
  if(P.ghostOn)    active.push({e:'👻',c:'#CCCCFF',bc:'rgba(150,150,255,.3)',t:Math.ceil(P.ghostTimer/60)+'s'});
  if(P.crownOn)    active.push({e:'👑',c:'#FFD700',bc:'rgba(255,180,0,.3)', t:Math.ceil(P.crownTimer/60)+'s'});
  if(P.magnetOn)   active.push({e:'🧲',c:'#FFD700',bc:'rgba(255,180,0,.3)', t:Math.ceil(P.magnetTimer/60)+'s'});
  if(P.auraOn)     active.push({e:'🔥',c:'#FF6600',bc:'rgba(255,80,0,.3)',  t:Math.ceil(P.auraTimer/60)+'s'});
  if(P.superJump)  active.push({e:'🐒',c:'#44DD44',bc:'rgba(0,180,0,.3)',   t:Math.ceil(P.superJumpTimer/60)+'s'});
  if(P.lowGrav)    active.push({e:'🚀',c:'#AAAAFF',bc:'rgba(100,100,255,.3)',t:Math.ceil(P.lowGravTimer/60)+'s'});
  if(P.cloneOn)    active.push({e:'🔵',c:'#00FFFF',bc:'rgba(0,200,255,.3)', t:Math.ceil(P.cloneTimer/60)+'s'});
  if(P.turboOn)    active.push({e:'⭐',c:'#FFEE00',bc:'rgba(255,200,0,.3)', t:Math.ceil(P.turboTimer/60)+'s'});
  if(P.gunOn)      active.push({e:'🔫',c:'#FF8822',bc:'rgba(255,120,0,.3)', t:P.gunAmmo+'x'});
  if(P.rocketOn)   active.push({e:'🚀',c:'#FF44FF',bc:'rgba(200,0,200,.3)', t:Math.ceil(P.rocketTimer/60)+'s'});
  if(P.dualShot)   active.push({e:'🔁',c:'#FF88FF',bc:'rgba(255,80,200,.3)',t:Math.ceil(P.dualShotTimer/60)+'s'});
  if(P.timeFreeze) active.push({e:'⏱️',c:'#00FFFF',bc:'rgba(0,200,255,.3)', t:Math.ceil(P.timeFreezeTimer/60)+'s'});
  if(P.rainbowStorm) active.push({e:'🌈',c:'#FFD700',bc:'rgba(255,180,0,.3)',t:Math.ceil(P.rainbowStormTimer/60)+'s'});
  if(P.mirrorOn)  active.push({e:'🪞',c:'#88DDFF',bc:'rgba(100,200,255,.3)', t:Math.ceil(P.mirrorTimer/60)+'s'});
  if(P.giantOn)   active.push({e:'👊',c:'#FF8800',bc:'rgba(255,120,0,.3)',  t:Math.ceil(P.giantTimer/60)+'s'});
  if(P.timewarpOn)active.push({e:'🕰️',c:'#CC88FF',bc:'rgba(180,100,255,.3)',t:Math.ceil(P.timewarpTimer/60)+'s'});
  if(P.dashOn)     active.push({e:'💨',c:'#00CCFF',bc:'rgba(0,180,255,.3)', t:Math.ceil(P.dashTimer/60)+'s'});
  // Only rebuild if changed
  const key=active.map(a=>a.e+a.t).join('|');
  if(pills._lastKey===key)return;
  pills._lastKey=key;
  pills.innerHTML='';
  pills.classList.toggle('on', active.length>0);
  active.forEach(p=>{
    const el=document.createElement('div');
    el.className='ppill';
    el.style.color=p.c; el.style.borderColor=p.bc; el.style.background=p.bc.replace('.3','.15');
    el.innerHTML=`${p.e} <span style="opacity:.85">${p.t}</span>`;
    pills.appendChild(el);
  });
}

// ── FX HELPERS ──
function flashRed(){const e=document.getElementById('redFlash');e.style.opacity='1';setTimeout(()=>e.style.opacity='0',480);}
function flashGreen(){const e=document.getElementById('greenFlash');e.style.opacity='1';setTimeout(()=>e.style.opacity='0',330);}
// Particle pool — hard cap to prevent DOM accumulation / slowdown
let _leafBurstCount=0;
const _LEAF_BURST_MAX=6;
function spawnLeafBurst(x,y){
  if(_leafBurstCount>=_LEAF_BURST_MAX)return;
  if(!(PRAIRIE_SKY.dust.complete && PRAIRIE_SKY.dust.naturalWidth>0))return;
  const el=document.createElement('img');
  el.src=PRAIRIE_SKY.dust.src;
  el.style.cssText=`position:fixed;left:${x}px;top:${y}px;width:70px;height:auto;
    transform:translate(-50%,-70%) scale(.7);opacity:.85;pointer-events:none;z-index:498;
    transition:transform .55s ease-out,opacity .55s ease-out;`;
  document.body.appendChild(el);_leafBurstCount++;
  requestAnimationFrame(()=>{ el.style.transform='translate(-50%,-90%) scale(1.15)'; el.style.opacity='0'; });
  setTimeout(()=>{el.remove();_leafBurstCount=Math.max(0,_leafBurstCount-1);},600);
}
let _shockCount=0;
const _SHOCK_MAX=12;
function spawnShockwave(x,y,color='#FF6600',size=70){
  if(_shockCount>=_SHOCK_MAX)return;
  const el=document.createElement('div');el.className='shockwave';
  el.style.cssText=`left:${x}px;top:${y}px;width:${size}px;height:${size}px;--sc:${color};`;
  document.body.appendChild(el);_shockCount++;
  setTimeout(()=>{el.remove();_shockCount=Math.max(0,_shockCount-1);},340);
}
let _pfxCount=0;
const _PFX_MAX=80;
function spawnPfx(x,y,color,n=8){
  const _q=window.NinjaCalidad?window.NinjaCalidad.fx:(_perfMode==='lite'?0.4:1);   // 1 alta · 0,6 media · 0,3 baja
  const _max=Math.ceil(_PFX_MAX*_q);
  if(_pfxCount>=_max)return; // hard cap — skip if already too many
  if(_q<1)n=Math.max(1,Math.ceil(n*_q)); // fewer DOM particles per burst while the game is already struggling
  const toSpawn=Math.min(n,_max-_pfxCount);
  for(let i=0;i<toSpawn;i++){
    const el=document.createElement('div');el.className='pfx';
    const a=(i/toSpawn)*Math.PI*2,d=28+Math.random()*55;
    el.style.cssText=`left:${x}px;top:${y}px;width:${8+Math.random()*7}px;height:${8+Math.random()*7}px;background:${color};--tx:${Math.cos(a)*d}px;--ty:${Math.sin(a)*d-40}px;--d:${.4+Math.random()*.45}s;`;
    document.body.appendChild(el);_pfxCount++;
    setTimeout(()=>{el.remove();_pfxCount=Math.max(0,_pfxCount-1);},900);
  }
}
let _tfxCount=0;
const _TFX_MAX=24;
function spawnTfx(x,y,txt,color='#FFD700',sz='clamp(11px,2.3vw,17px)'){
  if(_tfxCount>=_TFX_MAX)return;
  const el=document.createElement('div');el.className='tfx';
  el.style.cssText=`left:${x}px;top:${y}px;color:${color};font-size:${sz};--d:.95s;`+
    `text-shadow:-2px -2px 0 #000,2px -2px 0 #000,-2px 2px 0 #000,2px 2px 0 #000,0 0 12px ${color};`;
  el.textContent=txt;document.body.appendChild(el);_tfxCount++;
  setTimeout(()=>{el.remove();_tfxCount=Math.max(0,_tfxCount-1);},1000);
}
function confetti(n=50){
  if(_perfMode==='lite')return; // skip celebratory confetti outright while the game is already struggling
  const cap=Math.min(Math.ceil(Math.min(n,40)*(window.NinjaCalidad?window.NinjaCalidad.fx:1)),40); // cap confetti to 40 pieces max (menos en calidad media)
  const c=['#FF0044','#FFD700','#00FF88','#00D4FF','#CC44FF','#FF8800'];
  for(let i=0;i<cap;i++){
    const d=document.createElement('div'),sz=4+Math.random()*7;
    d.style.cssText=`position:fixed;top:${5+Math.random()*28}%;left:${10+Math.random()*80}%;width:${sz}px;height:${sz}px;background:${c[i%c.length]};border-radius:${Math.random()>.5?'50%':'2px'};pointer-events:none;z-index:999;animation:cff ${1+Math.random()*1.3}s ease-out ${Math.random()*.55}s forwards;--cx:${(Math.random()-.5)*220}px;--cy:${70+Math.random()*130}px;`;
    document.body.appendChild(d);setTimeout(()=>d.remove(),2800);
  }
}
function updFocus(){document.querySelectorAll('.ans').forEach((b,i)=>b.classList.toggle('kf',i===kbF));}

// ── KEYBOARD in game ──
document.addEventListener('keydown',e=>{
  uAC();
  const s2=document.getElementById('S2').classList.contains('on');
  if(!s2)return;
  // Pause
  if(e.key==='p'||e.key==='P'){e.preventDefault();togglePause();return;}
  if(_paused){if(e.key==='Escape'){togglePause();bgStop();stopTimer();closeQ();GS.running=false;if(RAF){cancelAnimationFrame(RAF);RAF=null;}showS(0);}return;}
  if(e.key==='Escape'){bgStop();stopTimer();closeQ();GS.running=false;if(RAF){cancelAnimationFrame(RAF);RAF=null;}showS(0);return;}
  // GD mode: 1-4 answers lanes (cube never stops)
  if(_gdMode){
    const n=parseInt(e.key);
    if(n>=1&&n<=4){e.preventDefault();_gdPressAnswer(n);return;}
  }
  if(AQ){
    const n=parseInt(e.key);
    if(n>=1&&n<=4){e.preventDefault();document.querySelectorAll('.ans')[n-1]?.click();}
    if(e.key==='ArrowLeft'){e.preventDefault();kbF=Math.max(0,kbF-1);updFocus();}
    if(e.key==='ArrowRight'){e.preventDefault();kbF=Math.min(3,kbF+1);updFocus();}
    if(e.key==='Enter'){e.preventDefault();document.querySelectorAll('.ans')[kbF]?.click();}
  }
});

// ── LEVEL FLOW ──
function startLevel(idx,phase){
  GS.running=false;_paused=false;
  document.getElementById('pauseOverlay').classList.remove('on');
  if(RAF){cancelAnimationFrame(RAF);RAF=null;}
  bgStop();stopTimer();closeQ();hideBonusOffer();
  _gdMode=false; _gdCurQ=null; _gdLanes=[]; _gdQAnswered=false;
  camX=0; GS.phase=phase||GS.phase;
  // Una partida guardada puede apuntar a un nivel que no existe (p. ej. el 10 de 10 al terminar la última fase): sin este ajuste
  // curLV() queda undefined y la pantalla se queda negra. Se lleva al último nivel válido de esa fase.
  { const _L=curLevels(); if(_L.length&&!_L[idx]) idx=Math.max(0,Math.min(_L.length-1,Number.isFinite(+idx)?Math.floor(+idx):0)); }
  GS.level=idx;
  // TRUE final level (Session 2's "El Trono del Caos Final", S2-5): a
  // genuinely longer journey — triple the world width so it takes far
  // longer to reach the epic boss, with three visually distinct zones
  // along the way (handled by zoneBgFor()) instead of one flat stretch.
  {
    const upcoming = curLevels()[idx];
    WORLD_W = (upcoming && upcoming.n==='S2-5') ? WORLD_W_BASE*3 : WORLD_W_BASE;
    flagX = WORLD_W - 200;
  }
  GS._levelStartLives = GS.lives; // snapshot for the level-end star rating (damage taken)
  GS.score=0;GS.streak=0;GS.maxStreak=0;
  GS.qIdx=0;GS.correct=0;GS.wrong=0;
  GS.doneFired=false;GS.allQsDone=false;
  bonusShown=false; bonusQ=null;
  _attackCooldown=0;_spreadCooldown=0;
  GS._spawnTimer=300; GS._totalSpawned=0; GS._waveCount=0; GS._eliteSpawned=false; GS.dying=false;
  GS._checkpointX=120; // mid-level checkpoint — updated as the player walks; reset fresh each level
  // Random surprise event — decided once per level so it's a genuine
  // surprise (not re-rolled every frame), fired later by triggerSurpriseEvent()
  GS._surpriseFired=false;
  GS._surpriseType = Math.random()<0.35 ? ['meteor','platform','elite'][rnd(0,2)] : null;
  GS._surpriseTriggerFrac = 0.55 + Math.random()*0.25;
  GS._lastCamX=0; GS._noKillTimer=0; GS._prevAliveCount=0;
  GS._bossMode=false;
  GS.lvStart=Date.now();
  skyItems=[];skyItemTimer=rnd(500,800);
  resetSkyBudget();
  initBoss();
  // Fullscreen first, then layout after a tick so dimensions are correct
  const doStart=()=>{
    resizeCanvas();
    layoutLevel(); initP(); updHUD();
    document.getElementById('hud').classList.add('on');
    document.getElementById('miniLB').classList.add('on');
    document.getElementById('pauseBtn').classList.add('on');
    document.getElementById('powerPills').classList.add('on');
    document.getElementById('powerPills').innerHTML='';
    document.getElementById('gdBar').classList.remove('on');
    document.getElementById('gdBarFill').style.width='0%';
    updateMiniLB();
    showS(2);
    render();
    if('ontouchstart' in window||window.innerWidth<700)document.getElementById('mctl').classList.add('on');
    const lv=curLV();
    document.getElementById('bnTitle').textContent=(GS.phase==='hard'?'💀 SESIÓN 2 — ':'🌟 ÁREA ')+(typeof lv.n === 'number' ? lv.n : lv.n);
    const physicsHint = lv.bg==='ice' ? ' — 🧊 ¡Piso resbaladizo!'
      : lv.bg==='jungle' ? ' — 🌴 ¡Más impulso al moverte!'
      : lv.bg==='water' ? ' — 💧 ¡Salto y caída más flotantes!' : '';
    document.getElementById('bnSub').textContent=lv.label+physicsHint;
    const tip=document.getElementById('bnTip');
    if(GS.phase==='easy'&&idx===0){
      tip.innerHTML='← → MOVER &nbsp;|&nbsp; ↑/ESPACIO SALTAR<br><span style="color:#FF9944">F / X / CTRL</span> &nbsp;⚔️ ATACAR ENEMIGO<br><span style="color:#FFD700">¡Resuelve la tabla para disparar!</span>';
      tip.style.display='block';
    }else{tip.style.display='none';}
    const banner=document.getElementById('banner');
    banner.classList.add('on');
    let dismissed=false;
    const dismiss=()=>{
      if(dismissed)return;dismissed=true;
      banner.classList.remove('on');
      document.removeEventListener('keydown',dKey);
      CV.removeEventListener('click',dCl);
      GS.running=true;bgPlay();
      // Start GD mode immediately before loop if this level has gdMode
      if(curLV().gdMode){ gdInit(); }
      startLoop();
    };
    const dKey=e=>{if(!['Escape','Tab'].includes(e.key))dismiss();};
    const dCl=()=>dismiss();
    setTimeout(()=>document.addEventListener('keydown',dKey),200);
    CV.addEventListener('click',dCl,{once:true});
    setTimeout(dismiss, 4000);
  };
  if(document.documentElement.requestFullscreen&&!document.fullscreenElement){
    document.documentElement.requestFullscreen().catch(()=>{}).finally(()=>setTimeout(doStart,150));
  } else { doStart(); }
}

function levelDone(){
  if(GS.doneFired)return;GS.doneFired=true;
  GS.running=false;bgStop();stopTimer();closeQ();hideBonusOffer();
  SFX.clear();confetti(60);
  const el=(Date.now()-GS.lvStart)/1000;
  const spd=Math.max(0,Math.floor((90-el)*2));
  const strB=GS.maxStreak>=5?220:GS.maxStreak>=3?110:0;
  GS.score+=spd+strB;GS.totalScore+=spd+strB;
  const lv=curLV();
  const isBonus=!!(lv&&lv.gdBonus);
  const qs=lv.qs||1;
  const pct=isBonus?1:(GS.correct/qs);
  // Stars now weigh accuracy, speed AND damage taken — not accuracy alone —
  // so a fast, careful run earns more than a slow one that just barely
  // scraped past the same question count.
  const livesLost = Math.max(0, (GS._levelStartLives ?? GS.lives) - GS.lives);
  const fastRun = el <= 70;
  let stars;
  if(isBonus) stars=3;
  else if(pct>=.92 && livesLost===0) stars=3;
  else if(pct>=.92 && livesLost<=2) stars=2;
  else if(pct>=.7 && livesLost<=1) stars=2;
  else if(pct>=.5) stars=1;
  else stars=0;
  if(stars===2 && pct>=.85 && fastRun && livesLost===0) stars=3;
  saveLevelStars(GS.phase, GS.level, stars);
  if(window.NinjaAchievements)window.NinjaAchievements.record('level-complete',{
    stars,damageFree:livesLost===0,phase:GS.phase,
    campaignComplete:GS.level>=curLevels().length-1
  });
  saveLB({name:GS.name,score:GS.totalScore,phase:GS.phase,level:lv.n,diff:GS.phase,date:Date.now()});
  updateMiniLB();
  const rank=getRank(GS.totalScore-1);
  document.getElementById('rOk').textContent=isBonus?'🎉 BONUS':(`${GS.correct}/${qs}`);
  document.getElementById('rSc').textContent=GS.score.toLocaleString();
  document.getElementById('rTot').textContent=GS.totalScore.toLocaleString();
  document.getElementById('rBon').textContent=`+${spd}${strB?` +${strB}🔥`:''}`;
  document.getElementById('rRnk').textContent=`#${rank}`;
  ['s1','s2','s3'].forEach((id,i)=>{
    const e=document.getElementById(id);e.classList.remove('on');
    if(i<stars)setTimeout(()=>{e.classList.add('on');SFX.coin();},400+i*480);
  });

  const levels=curLevels();
  if(GS.level>=levels.length-1){
    if(GS.phase==='easy'){
      setTimeout(()=>showWinEasy(),700);
    }else{
      setTimeout(()=>showWinHard(),700);
    }
  }else{
    document.getElementById('btnNext').textContent='SIGUIENTE →';
    setTimeout(()=>showS(3),700);
  }
  saveG();
}

function showWinEasy(){
  SFX.win(); confetti(100);
  const rank=getRank(GS.totalScore-1);
  document.getElementById('winMsg').innerHTML=
    `🌟 ¡${GS.name.toUpperCase()}, LO LOGRASTE!<br><br>`+
    `¡Completaste la Sesión 1 — 10 niveles! ¡Eres INCREÍBLE! 🎉<br><br>`+
    `<span style="color:#CC44FF">💀 SESIÓN 2 DESBLOQUEADA</span><br>`+
    `<span style="color:#FFD700">¡Enemigos nuevos, fondos épicos y BOSS FINAL!</span>`;
  document.getElementById('winSc').textContent=GS.totalScore.toLocaleString();
  document.getElementById('winRnk').textContent=`#${rank}`;
  document.getElementById('winExtra').textContent='💀 ¡PREPÁRATE PARA LA SESIÓN 2!';
  document.getElementById('btnHard').textContent='💀 ¡SESIÓN 2!';
  const ngBtn0=document.getElementById('btnNGPlus'); if(ngBtn0) ngBtn0.style.display='none';
  showS('WIN');
  setTimeout(()=>{
    showS(null);
    const ht=document.getElementById('hardTransition');
    ht.style.display='flex';
    // Change text to Session 2 theme
    const htTitle=ht.querySelector('.ht-title');
    const htSub=ht.querySelector('.ht-sub');
    const htFire=ht.querySelector('.ht-fire');
    if(htTitle) htTitle.textContent='¡SESIÓN 2 COMIENZA!';
    if(htSub) htSub.textContent='Enemigos más oscuros. Boss final. ¿Estás listo?';
    if(htFire) htFire.textContent='💀🌌💀';
    let cd=5;
    const cdEl=document.getElementById('htCountdown');
    const htc=document.getElementById('htBg');
    if(htc){htc.width=window.innerWidth;htc.height=window.innerHeight;
      const htcx=htc.getContext('2d');
      const htParticles=Array.from({length:40},()=>({x:Math.random(),y:1+Math.random()*.3,spd:.3+Math.random()*.8,size:6+Math.random()*18,hue:240+Math.random()*80}));
      function drawHT2(){if(!document.getElementById('hardTransition').style.display.includes('flex'))return;
        htcx.clearRect(0,0,htc.width,htc.height);
        htParticles.forEach(p=>{p.y-=p.spd/htc.height;if(p.y<-0.1)p.y=1.1;
          htcx.globalAlpha=0.5+Math.random()*.4;
          htcx.fillStyle=`hsl(${p.hue+Math.random()*30},100%,55%)`;
          htcx.beginPath();htcx.arc(p.x*htc.width,p.y*htc.height,p.size,0,Math.PI*2);htcx.fill();
        });htcx.globalAlpha=1;requestAnimationFrame(drawHT2);}
      drawHT2();}
    const cdTimer=setInterval(()=>{
      cd--;cdEl.textContent=cd+'...';
      if(cd<=0){clearInterval(cdTimer);ht.style.display='none';uAC();GS.phase='hard';startLevel(0,'hard');}
    },1000);
    const earlyKey=()=>{clearInterval(cdTimer);ht.style.display='none';document.removeEventListener('keydown',earlyKey);uAC();GS.phase='hard';startLevel(0,'hard');};
    document.addEventListener('keydown',earlyKey);
    ht.addEventListener('click',()=>earlyKey(),{once:true});
    document.getElementById('btnHard').onclick=()=>{clearInterval(cdTimer);ht.style.display='none';uAC();GS.phase='hard';startLevel(0,'hard');};
  },2500);
}
function showWinHard(){
  // EPIC finale — the true final boss (El Trono del Caos Final) just fell.
  // Bigger celebration than a normal level clear: layered confetti bursts,
  // a gold screen flash, and a New Game+ option instead of just "replay".
  SFX.win();
  confetti(120);
  setTimeout(()=>confetti(90),300);
  setTimeout(()=>confetti(90),650);
  flashRed(); // reuse the flash element but recolor it gold for this moment
  const rf=document.getElementById('redFlash');
  if(rf){ const prevBg=rf.style.background; rf.style.background='radial-gradient(circle,rgba(255,215,0,.55),rgba(255,150,0,.15))'; setTimeout(()=>{rf.style.background=prevBg||'';},700); }
  screenShake(6,400);
  const rank=getRank(GS.totalScore-1);
  const ngLabel = GS.ngPlus>0 ? ` (Sesión 2+ ×${GS.ngPlus})` : '';
  document.getElementById('winMsg').innerHTML=
    `👑 ¡${GS.name.toUpperCase()}, ERES EL MAESTRO SUPREMO!${ngLabel}<br><br>`+
    `¡Venciste la Sesión 2 y derrotaste al Boss Final en El Trono del Caos! 💀🔥<br>`+
    `¡Dominas TODAS las tablas de multiplicar! 🧮⭐<br><br>`+
    `¡Tu sensei está muy orgulloso de ti! 🎉`;
  document.getElementById('winSc').textContent=GS.totalScore.toLocaleString();
  document.getElementById('winRnk').textContent=`#${rank}`;
  document.getElementById('winExtra').textContent='👑 ¡CAMPEÓN SUPREMO — PUNTAJE GUARDADO!';
  document.getElementById('btnHard').textContent='↺ REJUGAR SESIÓN 2';
  // New Game+: replay Session 2 again with +10% enemy speed and +5 enemies
  // per area than last time — a real, escalating challenge instead of an
  // identical replay.
  const ngBtn=document.getElementById('btnNGPlus');
  if(ngBtn){
    ngBtn.style.display='inline-block';
    ngBtn.textContent=`🔥 SESIÓN 2+ (dificultad +${(GS.ngPlus+1)*10}%)`;
    ngBtn.onclick=()=>{
      GS.ngPlus=(GS.ngPlus||0)+1;
      uAC();GS.phase='hard';startLevel(0,'hard');
    };
  }
  showS('WIN');
}

function gameOver(){
  if(GS.doneFired)return;GS.doneFired=true;
  // FIX: the game used to set GS.running=false right here — but the main
  // loop() bails out instantly whenever GS.running is false, which killed
  // requestAnimationFrame immediately and left the canvas frozen on
  // whatever frame was mid-draw (player mid-fall, particles mid-burst) for
  // the whole 1s delay below. That dead frame is what read as "bugueado".
  // Now GS.running stays true so the loop (and render()) keep going — a
  // lightweight GS.dying branch in update() settles the player with simple
  // gravity instead of running full gameplay — and only the actual
  // transition to the Game Over screen stops it.
  GS.dying=true; stopTimer(); closeQ(); hideBonusOffer(); SFX.die();
  saveLB({name:GS.name,score:GS.totalScore,phase:GS.phase,level:curLV().n,diff:GS.phase,date:Date.now()});
  const rank=getRank(GS.totalScore-1);
  setTimeout(()=>{
    GS.running=false; GS.dying=false; bgStop();
    document.getElementById('overMsg').textContent=`Nivel ${curLV().n} — ${curLV().label}`;
    document.getElementById('oSc').textContent=GS.totalScore.toLocaleString();
    document.getElementById('oOk').textContent=`${GS.correct}/${curLV().qs}`;
    document.getElementById('oRnk').textContent=`#${rank}`;
    GS.totalScore=0;showS(4);
  },1000);
  delSave();
}

// ── LB ──
function buildLB(){
  const lb=getLB();const rows=document.getElementById('lbRows');rows.innerHTML='';
  if(!lb.length){rows.innerHTML=`<div style="font-family:var(--nj-font-display);font-size:clamp(7px,1.4vw,9px);color:rgba(100,150,200,.5);text-align:center;padding:14px">Sin puntuaciones aún.<br>¡Sé el primero!</div>`;return;}
  lb.slice(0,14).forEach((e,i)=>{
    const r=['🥇','🥈','🥉'][i]||`${i+1}.`;
    const d=document.createElement('div');d.className='lbrow'+(e.name===GS.name?' me':'');
    d.innerHTML=`<span class="lbrk ${i===0?'g':i===1?'s':i===2?'b':''}">${r}</span><span class="lbnm">${e.name}</span><span class="lbsc">${(e.score||0).toLocaleString()}</span><span style="font-size:11px">${e.phase==='hard'?'💀':'🌿'}</span>`;
    rows.appendChild(d);
  });
}

// ── SAVE ──
function _reportRows(){
  const stats=getTableStats();
  const tables=[2,3,4,5,6,7,8,9,10,11,12];
  return tables.map(t=>{
    const s=stats[String(t)]||{c:0,w:0};
    const total=s.c+s.w;
    const pct = total>0 ? Math.round(100*s.c/total) : null;
    return {t, c:s.c, w:s.w, total, pct};
  });
}
// ── Reporte por jugador (niveles 2 y 3): qué multiplicaciones le cuestan a cada niño ──
function _reportePerfiles(){
  const out=[];
  try{
    if(typeof Perfiles==='undefined') return out;
    Perfiles.listar().forEach(p=>{
      const n2=(p.nivel2&&p.nivel2.fallos)||{}, n3=(p.nivel3&&p.nivel3.fallos)||{}, tot={};
      Object.keys(n2).forEach(k=>tot[k]=(tot[k]||0)+n2[k]); Object.keys(n3).forEach(k=>tot[k]=(tot[k]||0)+n3[k]);
      const dificiles=Object.keys(tot).sort((a,b)=>tot[b]-tot[a]).slice(0,5).map(k=>[k.replace('x',' × '),tot[k]]);
      const n=p.nivel3||{}, jugo=!!(n.intentos||n.monedas||dificiles.length||(p.nivel2&&(p.nivel2.intentos||p.nivel2.completados)));
      if(jugo) out.push({nombre:p.nombre||p.id, estrellas:n.estrellas||0, monedas:n.monedas||0, intentos:n.intentos||0, n3ok:!!n.completado, dificiles});
    });
  }catch(e){}
  return out;
}
function _pintarReportePerfiles(){
  const el=document.getElementById('reportPerfiles'); if(!el) return; el.textContent='';
  const h=document.createElement('div'); h.style.cssText="font-family:var(--nj-font-display);font-size:clamp(7px,1.3vw,10px);color:#FFD27A;margin-bottom:6px;text-align:center"; h.textContent='🏮 POR JUGADOR · NIVELES 2 Y 3'; el.appendChild(h);
  const rows=_reportePerfiles();
  if(!rows.length){ const d=document.createElement('div'); d.style.cssText='font-size:12px;color:rgba(200,220,255,.6);text-align:center;padding:6px'; d.textContent='Aún no hay datos. Aparecen cuando los niños juegan con su perfil.'; el.appendChild(d); return; }
  rows.forEach(r=>{
    const d=document.createElement('div'); d.style.cssText='padding:6px 4px;border-bottom:1px solid rgba(255,200,80,.15);font-size:13px;color:#EAF4FF;line-height:1.5';
    const a=document.createElement('div'); a.style.fontWeight='bold'; a.textContent='🥷 '+r.nombre+'  ·  '+(r.n3ok?'⭐'.repeat(r.estrellas||1)+' Nivel 3 completado':'Nivel 3 en curso')+'  ·  🪙 '+r.monedas; d.appendChild(a);
    const b=document.createElement('div'); b.style.color=r.dificiles.length?'#FFB3A0':'#9DF2B6'; b.textContent=r.dificiles.length?'Para repasar: '+r.dificiles.map(x=>x[0]+' ('+x[1]+')').join(' · '):'Sin multiplicaciones difíciles por ahora ✔'; d.appendChild(b); el.appendChild(d);
  });
}
function showReport(){
  const rows=_reportRows();
  const el=document.getElementById('reportRows');
  el.innerHTML = rows.map(r=>{
    const barColor = r.pct==null ? '#555' : r.pct>=80 ? '#22CC66' : r.pct>=50 ? '#FFCC00' : '#FF4444';
    const barPct = r.pct==null ? 0 : r.pct;
    const label = r.pct==null ? 'Sin datos' : `${r.pct}% (${r.c}✓ / ${r.w}✗)`;
    return `<div style="display:flex;align-items:center;gap:8px;padding:5px 4px;border-bottom:1px solid rgba(0,180,255,.12)">
      <div style="font-family:var(--nj-font-display);font-size:clamp(9px,1.6vw,12px);color:#88DDFF;width:34px">×${r.t}</div>
      <div style="flex:1;height:12px;background:rgba(0,0,0,.4);border-radius:6px;overflow:hidden">
        <div style="height:100%;width:${barPct}%;background:${barColor};transition:width .3s"></div>
      </div>
      <div style="font-family:var(--nj-font-display);font-size:clamp(7px,1.3vw,10px);color:#CCE8FF;width:110px;text-align:right">${label}</div>
    </div>`;
  }).join('');
  _pintarReportePerfiles();
  showS(6);
}
function downloadReport(){
  const rows=_reportRows();
  const lines=[
    'REPORTE DE TABLAS DE MULTIPLICAR — NINJA X: GUARDIANES DE LAS TABLAS',
    'Generado: '+new Date().toLocaleString(),
    '',
    'Tabla | Aciertos | Fallos | % Acierto'
  ];
  rows.forEach(r=>{
    lines.push(`×${r.t}  |  ${r.c}  |  ${r.w}  |  ${r.pct==null?'Sin datos':r.pct+'%'}`);
  });
  const jug=_reportePerfiles();
  if(jug.length){ lines.push('','POR JUGADOR (niveles 2 y 3) — multiplicaciones a repasar (entre paréntesis, nivel de dificultad):'); jug.forEach(r=>lines.push(`${r.nombre}: ${r.dificiles.length?r.dificiles.map(x=>x[0]+' ('+x[1]+')').join(', '):'sin dificultades'}  | Nivel 3: ${r.n3ok?r.estrellas+'★':'en curso'}  | Monedas: ${r.monedas}`)); }
  const blob=new Blob([lines.join('\n')],{type:'text/plain'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url; a.download='reporte_tablas_'+Date.now()+'.txt';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function resetReport(){
  try{ localStorage.removeItem(TABLE_STATS_KEY); }catch{}
  showReport();
}
function saveG(){try{localStorage.setItem(SVK,JSON.stringify({name:GS.name,char:GS.char,phase:GS.phase,level:GS.level,totalScore:GS.totalScore,ts:Date.now()}));}catch{}}
// Per-level best star rating (1-3⭐), persisted so the level selector can
// show players which areas they've already mastered and which still have
// room to improve — keeps the best result, never overwrites with a worse one.
const LVSTARK='ninja_mult_stars_v1';
function getLevelStars(){ try{ return JSON.parse(localStorage.getItem(LVSTARK)||'{}'); }catch{ return {}; } }
function saveLevelStars(phase,idx,stars){
  try{
    const all=getLevelStars();
    const key=phase+'-'+idx;
    if(!all[key]||all[key]<stars){ all[key]=stars; localStorage.setItem(LVSTARK,JSON.stringify(all)); }
  }catch{}
}
function loadG(){try{return JSON.parse(localStorage.getItem(SVK)||'null');}catch{return null;}}
function delSave(){try{localStorage.removeItem(SVK);}catch{}}

// ── SCREEN ──
// ── LEVEL SELECTOR (O+P+L cheat) ──
let _lsOpen=false;
let _lsSelected=0; // index 0-9 easy, 10-19 hard
let _lsKeysHeld={};

function openLevelSelector(){
  _lsOpen=true;
  const modal=document.getElementById('levelSelectorModal');
  modal.style.display='flex';
  const eGrid=document.getElementById('lsEasyGrid');
  const hGrid=document.getElementById('lsHardGrid');
  eGrid.innerHTML=''; hGrid.innerHTML='';

  const lvNames=[
    ['🌅','Pradera',  EASY_LEVELS[0]],
    ['🌙','Noche',    EASY_LEVELS[1]],
    ['❄️','Hielo',    EASY_LEVELS[2]],
    ['🏜️','Desierto', EASY_LEVELS[3]],
    ['🌴','Jungla',   EASY_LEVELS[4]],
    ['💧','Océano',   EASY_LEVELS[5]],
    ['🟦','GD Dash',  EASY_LEVELS[6]],
    ['🚀','Galaxia',  EASY_LEVELS[7]],
    ['🌋','Volcán',   EASY_LEVELS[8]],
    ['🏰','Castillo', EASY_LEVELS[9]],
  ];
  const hardNames=[
    ['🌑','Oscuridad', HARD_LEVELS[0]],
    ['⚡','Tormenta',  HARD_LEVELS[1]],
    ['🌌','Galaxia',   HARD_LEVELS[2]],
    ['😈','Infierno',  HARD_LEVELS[3]],
    ['💀','Boss Final',HARD_LEVELS[4]],
  ];

  const _savedStars = getLevelStars();
  function makeBtn(icon,label,lv,idx,phase,grid){
    const btn=document.createElement('button');
    const isCurrent = GS.phase===phase && GS.level===idx;
    const starCount = _savedStars[phase+'-'+idx] || 0;
    const starRow = starCount>0 ? `<div style="font-size:clamp(5px,1vw,7px);color:#FFD700;margin-top:1px;letter-spacing:1px">${'★'.repeat(starCount)}${'☆'.repeat(3-starCount)}</div>` : '';
    const isEasy = phase==='easy';
    const baseColor = isEasy ? 'rgba(80,200,120,.35)' : 'rgba(255,80,80,.35)';
    const hoverColor = isEasy ? '#00FF88' : '#FF6666';
    const glowColor  = isEasy ? 'rgba(0,255,100,.5)' : 'rgba(255,60,60,.5)';
    btn.style.cssText=`
      font-family:var(--nj-font-display);
      background:${isCurrent?`rgba(${isEasy?'0,60,20':'60,0,5'},0.9)`:'rgba(0,0,30,.85)'};
      border:2px solid ${isCurrent?hoverColor:baseColor};
      border-radius:8px;padding:7px 3px;color:${isEasy?'#88FF88':'#FF8888'};
      cursor:pointer;text-align:center;transition:.12s;line-height:1.5;
      box-shadow:${isCurrent?`0 0 14px ${glowColor}`:'none'};`;
    btn.innerHTML=`
      <div style="font-size:clamp(16px,3vw,22px)">${icon}</div>
      <div style="font-size:clamp(6px,1.1vw,8px);margin-top:2px">${String(idx+1).padStart(2,'0')}</div>
      <div style="font-size:clamp(4px,.8vw,6px);color:rgba(200,230,200,.6);margin-top:1px">${label}</div>
      ${starRow}
      ${isCurrent?`<div style="font-size:clamp(3px,.6vw,5px);color:${hoverColor};margin-top:2px">▶ ACTUAL</div>`:''}`;
    btn.addEventListener('mouseenter',()=>{ btn.style.borderColor=hoverColor; btn.style.transform='translateY(-2px)'; btn.style.boxShadow=`0 4px 16px ${glowColor}`; });
    btn.addEventListener('mouseleave',()=>{ btn.style.borderColor=isCurrent?hoverColor:baseColor; btn.style.transform=''; btn.style.boxShadow=isCurrent?`0 0 14px ${glowColor}`:'none'; });
    btn.addEventListener('click',()=>goToLevel(idx,phase));
    grid.appendChild(btn);
  }

  lvNames.forEach(([icon,label,lv],i)=>makeBtn(icon,label,lv,i,'easy',eGrid));
  hardNames.forEach(([icon,label,lv],i)=>makeBtn(icon,label,lv,i,'hard',hGrid));
}

function closeLevelSelector(){
  _lsOpen=false;
  document.getElementById('levelSelectorModal').style.display='none';
}

function goToLevel(idx,phase){
  closeLevelSelector();
  // Stop current game if running
  if(GS.running){
    bgStop();stopTimer();closeQ();hideBonusOffer();
    GS.running=false;
    if(RAF){cancelAnimationFrame(RAF);RAF=null;}
  }
  // Small delay so the modal closes cleanly
  setTimeout(()=>{
    showS(2); // game screen
    startLevel(idx, phase);
  }, 80);
}

// Track O+P+L combo
let _oplBuffer='', _oplTimeout=null;
document.addEventListener('keydown',e=>{
  if(_lsOpen){
    if(e.key==='Escape'){ e.preventDefault(); closeLevelSelector(); }
    return;
  }
  // Build combo buffer
  const k=e.key.toLowerCase();
  if('opl'.includes(k)){
    _oplBuffer+=k;
    clearTimeout(_oplTimeout);
    _oplTimeout=setTimeout(()=>_oplBuffer='',1200);
    if(_oplBuffer.includes('o')&&_oplBuffer.includes('p')&&_oplBuffer.includes('l')){
      _oplBuffer='';
      e.preventDefault();
      openLevelSelector();
    }
  } else {
    _oplBuffer='';
  }
});


function showS(n){
  ['S0','S1','S2','S3','S4','S5','S6','SWIN'].forEach(s=>{
    const e=document.getElementById(s);if(!e)return;
    e.classList.remove('on');e.style.display='none';
  });
  const t=document.getElementById('S'+n)||document.getElementById('SWIN');
  if(!t)return;
  t.style.display='flex';t.classList.add('on');
  if(n!==2){
    document.getElementById('hud').classList.remove('on');
    document.getElementById('mctl').classList.remove('on');
    document.getElementById('banner').classList.remove('on');
    document.getElementById('miniLB').classList.remove('on');
    document.getElementById('pauseBtn').classList.remove('on');
    document.getElementById('powerPills').classList.remove('on');
    document.getElementById('gdBar').classList.remove('on');
  }
  // Restart intro bg animation when going to main menu
  if(n===0){setTimeout(startIntroAnimation,50);}
}


// ── SCREEN SHAKE ──
let _shakeT=0,_shakeAmp=0;
function screenShake(amp,ms){
  if(_perfMode==='lite')return; // don't add work on top of an already-slow frame
  _shakeAmp=Math.min(amp,6); _shakeT=Math.min(ms,220);
}
function applyShake(){
  if(_shakeT<=0){CV.style.transform='none';return;}
  _shakeT=Math.max(0,_shakeT-16);
  const sx=(Math.random()-.5)*_shakeAmp*2, sy=(Math.random()-.5)*_shakeAmp*2;
  CV.style.transform='translate('+sx+'px,'+sy+'px)';
}

// ── COMBO BANNER ──
function showComboBanner(streak){
  const msgs=['','','','🔥 ¡COMBO x3!','⚡ ¡x4!','💥 ¡SÚPER x5!','🌟 ¡x6!','👑 ¡MAESTRO!','🌈 ¡LEGENDARIO!'];
  const msg=msgs[Math.min(streak,msgs.length-1)]||('🏆 ×'+streak+'!');
  const colors=['','','','#FF8800','#FFAA00','#FF4400','#FFD700','#CC44FF','#00FFFF'];
  const c=colors[Math.min(streak,colors.length-1)]||'#FFD700';
  const sz=streak>=5?'clamp(18px,3.5vw,30px)':streak>=3?'clamp(14px,2.5vw,22px)':'clamp(12px,2vw,18px)';
  spawnTfx(W/2-120,H*.38,msg,c,sz);
  // Extra particles for big combos
  if(streak>=5){ confetti(25); screenShake(4,200); }
  else if(streak>=3){ spawnPfx(W/2,H*.4,c,10); }
}

// ── MINI LEADERBOARD ──
function updateMiniLB(){
  var rows=document.getElementById('mlbRows');
  if(!rows)return;
  var lb=getLB().slice(0,5);
  rows.innerHTML='';
  if(!lb.length){
    rows.innerHTML='<div style="font-size:8px;color:rgba(150,180,255,.6);text-align:center;padding:4px">¡Sé el primero!</div>';
    return;
  }
  lb.forEach(function(e,i){
    var medals=['🥇','🥈','🥉','4.','5.'];
    var r=medals[i]||((i+1)+'.');
    var isMe=(e.name===GS.name);
    var d=document.createElement('div');
    d.className='mlb-row'+(isMe?' me-row':'');
    d.innerHTML='<span class="mlb-rank">'+r+'</span>'+
      '<span class="mlb-name"'+(isMe?' style="color:#00D4FF"':'')+'>'+e.name.slice(0,9)+'</span>'+
      '<span class="mlb-score">'+(e.phase==='hard'?'🔥':'')+((e.score||0).toLocaleString())+'</span>';
    rows.appendChild(d);
  });
}

// ── BUTTON WIRING ──
let _char='sakura';
function selChar(c){_char=c;document.querySelectorAll('.hcard').forEach(b=>b.classList.remove('on'));document.querySelector(`[data-c="${c}"]`).classList.add('on');uAC();SFX.coin();}
document.getElementById('btnStart').addEventListener('click',()=>{
  uAC();
  GS.name=(_char==='kage'?'ANTAREZ':'SAKURA EVE')+'-'+Math.floor(100+Math.random()*900);
  GS.char=_char;GS.phase='easy';GS.totalScore=0;GS.level=0;
  _lifeMilestone=0;
  _xpBar=0; _xpTotalLevels=0; _xpRewardAnim=0; _turboTrail=[];
  startLevel(0,'easy');
});
document.getElementById('btnLb').addEventListener('click',()=>{uAC();buildLB();showS(1);confetti(24);});
document.getElementById('btnClrLb').addEventListener('click',()=>{if(confirm('¿Borrar ranking?')){localStorage.removeItem(LBK);buildLB();}});
document.getElementById('btnNext').addEventListener('click',()=>{uAC();startLevel(GS.level+1,GS.phase);});
document.getElementById('btnRetry').addEventListener('click',()=>{uAC();startLevel(GS.level,GS.phase);});
document.getElementById('btnHome').addEventListener('click',()=>showS(0));
document.getElementById('btnORet').addEventListener('click',()=>{uAC();startLevel(GS.level,GS.phase);});
document.getElementById('btnOHome').addEventListener('click',()=>{GS.totalScore=0;showS(0);});
document.getElementById('btnHard').addEventListener('click',()=>{uAC();GS.phase='hard';startLevel(0,'hard');});
document.getElementById('btnWHome').addEventListener('click',()=>{GS.totalScore=0;showS(0);});

// Continue button
(function(){
  const sv=loadG();if(!sv||!sv.totalScore)return;
  const btn=document.getElementById('btnCont');btn.style.display='block';
  const lvArr=sv.phase==='hard'?HARD_LEVELS:EASY_LEVELS;
  const lv=lvArr[sv.level]||lvArr[0];
  btn.innerHTML=`▶ CONTINUAR — NIVEL ${lv.n} · ${(sv.totalScore||0).toLocaleString()} pts`;
  btn.addEventListener('click',()=>{
    uAC();GS.name=sv.name||'JUGADOR';_char=({['ma'+'rio']:'sakura',['pe'+'ach']:'kage'})[sv.char]||sv.char||'sakura';   // las partidas viejas guardaban otros nombres internos
    if(_char!=='kage')_char='sakura';GS.char=_char;
    GS.phase=sv.phase||'easy';GS.level=sv.level||0;GS.totalScore=sv.totalScore||0;
    selChar(GS.char);
    startLevel(GS.level,GS.phase);
  });
})();

console.log('★ MATES NINJA v10 — listo!');

// ── EPIC CINEMATIC INTRO BACKGROUND ANIMATION ──
(function(){
  const ic=document.getElementById('introBg');
  if(!ic)return;
  function resizeIc(){ic.width=window.innerWidth;ic.height=window.innerHeight;}
  resizeIc();
  window.addEventListener('resize',resizeIc);
  const cx2=ic.getContext('2d');

  // Deep star field - 3 layers for parallax depth
  const starLayers=[
    Array.from({length:200},()=>({x:Math.random(),y:Math.random(),r:0.3+Math.random()*0.8,op:0.2+Math.random()*0.5,speed:0.15+Math.random()*0.2,hue:Math.floor(Math.random()*360)})),
    Array.from({length:80},()=>({x:Math.random(),y:Math.random(),r:0.8+Math.random()*1.5,op:0.4+Math.random()*0.5,speed:0.3+Math.random()*0.4,hue:Math.floor(Math.random()*360)})),
    Array.from({length:30},()=>({x:Math.random(),y:Math.random(),r:1.5+Math.random()*2.5,op:0.5+Math.random()*0.5,speed:0.5+Math.random()*0.6,hue:Math.floor(Math.random()*360)}))
  ];

  // Nebula clouds for atmosphere
  const nebulas=Array.from({length:6},()=>({
    x:Math.random(),y:0.1+Math.random()*0.6,
    rx:0.15+Math.random()*0.25,ry:0.08+Math.random()*0.12,
    hue:Math.floor(Math.random()*360),op:0.04+Math.random()*0.06
  }));

  // Floating math particles
  const mathSymbols=['×','÷','+','−','=','²','³','π','∞','√'];
  const particles=Array.from({length:22},()=>({
    x:Math.random()*window.innerWidth, y:Math.random()*window.innerHeight,
    sym:mathSymbols[Math.floor(Math.random()*mathSymbols.length)],
    size:10+Math.random()*20, speed:0.15+Math.random()*0.3,
    vx:(Math.random()-.5)*0.5, vy:-(0.1+Math.random()*0.3),
    op:0.08+Math.random()*0.18, hue:Math.floor(Math.random()*360),
    rot:Math.random()*Math.PI*2, rotSpd:(Math.random()-.5)*0.02
  }));

  // Shooting stars
  const shootingStars=[];
  let shootTimer=0;

  // Epic 3D grid floor
  let iraf;

  function spawnShootingStar(W2,H2){
    shootingStars.push({
      x: Math.random()*W2, y: 0,
      vx: (Math.random()-.5)*8, vy: 3+Math.random()*5,
      len: 60+Math.random()*120,
      life: 1, hue: Math.floor(Math.random()*60+20)
    });
  }

  function drawIntro(){
    const W2=ic.width, H2=ic.height, t=Date.now();
    const t2=t*0.001;

    // ── DEEP SPACE BACKGROUND with aurora ──
    cx2.clearRect(0,0,W2,H2);
    const g=cx2.createRadialGradient(W2*.5,H2*.3,0,W2*.5,H2*.5,W2*.9);
    g.addColorStop(0,'rgba(13,5,48,0)');g.addColorStop(0.55,'rgba(6,2,26,0.18)');g.addColorStop(1,'rgba(0,0,6,0.45)');
    cx2.fillStyle=g;cx2.fillRect(0,0,W2,H2);

    // Aurora borealis bands
    for(let ai=0;ai<3;ai++){
      const ay=H2*(0.15+ai*0.12)+Math.sin(t2*.4+ai*1.5)*H2*0.04;
      const aHue=(t2*15+ai*120)%360;
      cx2.save();
      const ag=cx2.createLinearGradient(0,ay-60,0,ay+60);
      ag.addColorStop(0,'rgba(0,0,0,0)');
      ag.addColorStop(0.3,`hsla(${aHue},100%,55%,0.04)`);
      ag.addColorStop(0.5,`hsla(${aHue},100%,60%,0.07)`);
      ag.addColorStop(0.7,`hsla(${aHue},100%,55%,0.04)`);
      ag.addColorStop(1,'rgba(0,0,0,0)');
      cx2.fillStyle=ag;
      // Wavy aurora shape
      cx2.beginPath();cx2.moveTo(0,ay-60);
      for(let xi=0;xi<=W2;xi+=20){
        cx2.lineTo(xi,ay+Math.sin(xi*0.008+t2*.6+ai)*28+Math.cos(xi*0.015+t2*.4)*14);
      }
      cx2.lineTo(W2,ay+60);cx2.lineTo(0,ay+60);cx2.closePath();cx2.fill();
      cx2.restore();
    }

    // Nebula blobs
    nebulas.forEach(nb=>{
      cx2.save();
      const ng=cx2.createRadialGradient(nb.x*W2,nb.y*H2,0,nb.x*W2,nb.y*H2,nb.rx*W2);
      ng.addColorStop(0,`hsla(${(nb.hue+t2*10)%360},100%,60%,${nb.op*1.5})`);
      ng.addColorStop(0.5,`hsla(${(nb.hue+60+t2*8)%360},80%,40%,${nb.op*0.7})`);
      ng.addColorStop(1,'rgba(0,0,0,0)');
      cx2.fillStyle=ng;
      cx2.beginPath();cx2.ellipse(nb.x*W2,nb.y*H2,nb.rx*W2,nb.ry*H2,0,0,Math.PI*2);cx2.fill();
      cx2.restore();
    });

    // ── STAR LAYERS (parallax) ──
    starLayers.forEach((layer,li)=>{
      layer.forEach(s=>{
        const tw=Math.sin(t2*s.speed*1.5+s.x*20)*0.4+0.6;
        cx2.globalAlpha=s.op*tw;
        // Larger stars get a cross shape
        if(s.r>1.8&&li===2){
          cx2.save();
          cx2.strokeStyle=`hsl(${(s.hue+t2*20)%360},100%,90%)`;
          cx2.lineWidth=s.r*.4;
          cx2.shadowColor=`hsl(${s.hue},100%,80%)`;cx2.shadowBlur=s.r*4;
          cx2.beginPath();cx2.moveTo(s.x*W2-s.r*2,s.y*H2);cx2.lineTo(s.x*W2+s.r*2,s.y*H2);
          cx2.moveTo(s.x*W2,s.y*H2-s.r*2);cx2.lineTo(s.x*W2,s.y*H2+s.r*2);cx2.stroke();
          cx2.restore();
        } else {
          cx2.fillStyle=`hsl(${(s.hue+t2*5)%360},60%,90%)`;
          cx2.beginPath();cx2.arc(s.x*W2,s.y*H2,s.r,0,Math.PI*2);cx2.fill();
        }
      });
    });
    cx2.globalAlpha=1;

    // ── SHOOTING STARS ──
    shootTimer-=1;
    if(shootTimer<=0&&Math.random()<0.3){ spawnShootingStar(W2,H2); shootTimer=80+Math.random()*120; }
    for(let si=shootingStars.length-1;si>=0;si--){
      const ss=shootingStars[si];
      ss.x+=ss.vx; ss.y+=ss.vy; ss.life-=0.025;
      if(ss.life<=0){shootingStars.splice(si,1);continue;}
      cx2.save();
      cx2.globalAlpha=ss.life*0.9;
      const sg=cx2.createLinearGradient(ss.x,ss.y,ss.x-ss.vx*ss.len/ss.vy,ss.y-ss.len);
      sg.addColorStop(0,`hsl(${ss.hue},100%,90%)`);
      sg.addColorStop(1,'rgba(255,255,255,0)');
      cx2.strokeStyle=sg; cx2.lineWidth=1.5;
      cx2.shadowColor=`hsl(${ss.hue},100%,80%)`; cx2.shadowBlur=6;
      cx2.beginPath();cx2.moveTo(ss.x,ss.y);cx2.lineTo(ss.x-ss.vx*(ss.len/ss.vy),ss.y-ss.len);cx2.stroke();
      cx2.restore();
    }

    // ── EPIC 3D PERSPECTIVE GRID (floor) ──
    const gridY=H2*0.78;
    const vanishX=W2/2, vanishY=gridY-H2*0.22;
    cx2.save();
    cx2.globalAlpha=0.18;
    const gridHue=(t2*20)%360;
    cx2.strokeStyle=`hsl(${gridHue},100%,55%)`;
    cx2.lineWidth=1;
    cx2.shadowColor=`hsl(${gridHue},100%,60%)`; cx2.shadowBlur=6;
    // Vertical lines (perspective)
    for(let gi=-10;gi<=10;gi++){
      const bx=W2/2+gi*(W2/11)+(t2*40)%(W2/11);
      cx2.globalAlpha=0.08+Math.abs(Math.sin(gi*.4+t2*.5))*0.1;
      cx2.beginPath();cx2.moveTo(vanishX,vanishY);cx2.lineTo(bx,H2);cx2.stroke();
    }
    // Horizontal lines (receding)
    for(let gi=0;gi<8;gi++){
      const gy=gridY+gi*(H2-gridY)/8;
      const pct=(gy-vanishY)/(H2-vanishY);
      const lx=vanishX-(vanishX)*pct;
      const rx=vanishX+(W2-vanishX)*pct;
      cx2.globalAlpha=0.04+pct*0.12;
      cx2.beginPath();cx2.moveTo(lx,gy);cx2.lineTo(rx,gy);cx2.stroke();
    }
    cx2.restore();

    // ── EPIC MOUNTAIN SILHOUETTES ──
    // Far mountains
    cx2.save();
    cx2.fillStyle='rgba(8,3,30,.85)';
    cx2.beginPath();cx2.moveTo(0,H2);
    for(let xi=0;xi<=W2;xi+=40){
      const my=H2*0.58+Math.sin(xi*0.006+t2*.12)*H2*0.08+Math.sin(xi*0.014+t2*.07)*H2*0.04;
      cx2.lineTo(xi,my);
    }
    cx2.lineTo(W2,H2);cx2.closePath();cx2.fill();

    // Mid mountains with glow
    const mHue=(t2*8+180)%360;
    cx2.fillStyle=`hsla(${mHue},60%,12%,.9)`;
    cx2.beginPath();cx2.moveTo(0,H2);
    for(let xi=0;xi<=W2;xi+=30){
      const my=H2*0.68+Math.sin(xi*0.01+t2*.18)*H2*0.06+Math.sin(xi*0.022+t2*.12)*H2*0.03;
      cx2.lineTo(xi,my);
    }
    cx2.lineTo(W2,H2);cx2.closePath();cx2.fill();

    // Foreground hills - darker with neon edge
    cx2.fillStyle='rgba(4,1,20,.96)';
    cx2.beginPath();cx2.moveTo(0,H2);
    for(let xi=0;xi<=W2;xi+=20){
      const hy=H2*0.78+Math.sin(xi*0.012+t2*.25)*H2*0.04+Math.sin(xi*0.025+t2*.18)*H2*0.02;
      cx2.lineTo(xi,hy);
    }
    cx2.lineTo(W2,H2);cx2.closePath();cx2.fill();

    // Neon horizon glow
    const hgHue=(t2*25)%360;
    const hg=cx2.createLinearGradient(0,H2*.72,0,H2*.82);
    hg.addColorStop(0,`hsla(${hgHue},100%,55%,0.12)`);
    hg.addColorStop(0.5,`hsla(${(hgHue+30)%360},100%,60%,0.06)`);
    hg.addColorStop(1,'rgba(0,0,0,0)');
    cx2.fillStyle=hg; cx2.fillRect(0,H2*.72,W2,H2*.1);

    cx2.restore();

    // ── FLOATING MATH SYMBOLS ──
    particles.forEach(p=>{
      p.x+=p.vx; p.y+=p.vy; p.rot+=p.rotSpd;
      if(p.y<-40){p.y=H2+20;p.x=Math.random()*W2;}
      if(p.x<-40)p.x=W2+20; if(p.x>W2+40)p.x=-20;
      cx2.save();
      cx2.globalAlpha=p.op*(0.6+Math.sin(t2*1.5+p.x*.01)*0.4);
      cx2.translate(p.x,p.y); cx2.rotate(p.rot);
      const ph=(p.hue+t2*30)%360;
      cx2.shadowColor=`hsl(${ph},100%,60%)`; cx2.shadowBlur=p.size*0.8;
      cx2.fillStyle=`hsl(${ph},100%,75%)`;
      cx2.font=`${p.size}px NJ Display,system-ui,sans-serif`;
      cx2.textAlign='center'; cx2.textBaseline='middle';
      cx2.fillText(p.sym,0,0);
      cx2.restore();
    });

    // ── ENERGY BEAMS (animated) ──
    for(let bi=0;bi<3;bi++){
      const bx=W2*(0.15+bi*0.35);
      const bph=(t2*60+bi*120)%360;
      const bintensity=Math.sin(t2*1.5+bi*2.1)*0.5+0.5;
      cx2.save();
      cx2.globalAlpha=0.04+bintensity*0.04;
      const bg2=cx2.createLinearGradient(bx,0,bx,H2*.7);
      bg2.addColorStop(0,`hsl(${bph},100%,60%)`);
      bg2.addColorStop(1,'rgba(0,0,0,0)');
      cx2.fillStyle=bg2;
      cx2.fillRect(bx-8,0,16,H2*.7);
      cx2.restore();
    }

    // ── PULSING CENTER GLOW ──
    const pulseV=Math.sin(t2*2)*0.5+0.5;
    const centerHue=(t2*30)%360;
    const cg=cx2.createRadialGradient(W2/2,H2*.38,0,W2/2,H2*.38,W2*.4);
    cg.addColorStop(0,`hsla(${centerHue},100%,50%,${0.05+pulseV*0.07})`);
    cg.addColorStop(0.4,`hsla(${(centerHue+60)%360},80%,40%,${0.02+pulseV*0.03})`);
    cg.addColorStop(1,'rgba(0,0,0,0)');
    cx2.fillStyle=cg; cx2.fillRect(0,0,W2,H2);

    if(document.getElementById('S0').classList.contains('on')){
      iraf=requestAnimationFrame(drawIntro);
    }
  }

  window.startIntroAnimation=function(){
    if(iraf)cancelAnimationFrame(iraf);
    if(document.getElementById('S0').classList.contains('on')){drawIntro();}
  };
  startIntroAnimation();
})();

// Neon typewriter subtitle complements the existing illustrated game logo.
(function(){
  const el=document.getElementById('menuTypewriter');
  if(!el)return;
  const text=el.textContent;el.textContent='';
  if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches){el.textContent=text;return;}
  let i=0;
  const type=()=>{if(i<text.length){el.textContent+=text[i++];setTimeout(type,55);}};
  setTimeout(type,450);
})();

// ── DRAW SAKURA & KAGE PREVIEW on canvas ──
(function(){
  // ── PINK NINJA (real sprite art, same source as in-game) ──
  const mc=document.getElementById('sakuraPreview');
  if(mc){
    mc.width=64;mc.height=80;
    const cx=mc.getContext('2d');
    cx.imageSmoothingEnabled=true;
    const drawSprite=()=>{
      cx.clearRect(0,0,64,80);
      const img=pinkNinjaSpriteIdle;
      if(img && img.complete && img.naturalWidth>0){
        const ar=img.naturalWidth/img.naturalHeight;
        const dh=76, dw=dh*ar;
        cx.drawImage(img,(64-dw)/2,2,dw,dh);
      }
    };
    if(pinkNinjaSpriteIdle.complete && pinkNinjaSpriteIdle.naturalWidth>0) drawSprite();
    else pinkNinjaSpriteIdle.addEventListener('load',drawSprite,{once:true});
  }
  // ── NINJA (real sprite art, same source as in-game) ──
  const pc=document.getElementById('kagePreview');
  if(pc){
    pc.width=64;pc.height=80;
    const cx=pc.getContext('2d');
    cx.imageSmoothingEnabled=true;
    const drawSprite=()=>{
      cx.clearRect(0,0,64,80);
      const img=ninjaSpriteIdle;
      if(img && img.complete && img.naturalWidth>0){
        const ar=img.naturalWidth/img.naturalHeight;
        const dh=76, dw=dh*ar;
        cx.drawImage(img,(64-dw)/2,2,dw,dh);
      }
    };
    if(ninjaSpriteIdle.complete && ninjaSpriteIdle.naturalWidth>0) drawSprite();
    else ninjaSpriteIdle.addEventListener('load',drawSprite,{once:true});
  }
})();

// ── DRAW LUIGI PREVIEW on canvas (kept for compatibility but hidden) ──
(function(){
  const cv=document.getElementById('luigiPreview');
  if(!cv)return;
})();


// ── DRAW MINI CHARS (reusable — used by the menu parade AND the cinematic intro) ──
function drawMiniSakura(canvasId){
  const mc=document.getElementById(canvasId);
  if(!mc)return;
  mc.width=48;mc.height=60;
  const cx=mc.getContext('2d');cx.imageSmoothingEnabled=true;
  const drawSprite=()=>{
    cx.clearRect(0,0,48,60);
    const img=pinkNinjaSpriteIdle;
    if(img && img.complete && img.naturalWidth>0){
      const ar=img.naturalWidth/img.naturalHeight;
      const dh=56, dw=dh*ar;
      cx.drawImage(img,(48-dw)/2,2,dw,dh);
    }
  };
  if(pinkNinjaSpriteIdle.complete && pinkNinjaSpriteIdle.naturalWidth>0) drawSprite();
  else pinkNinjaSpriteIdle.addEventListener('load',drawSprite,{once:true});
}
function drawMiniKage(canvasId){
  const pc=document.getElementById(canvasId);
  if(!pc)return;
  pc.width=48;pc.height=60;
  const cx=pc.getContext('2d');cx.imageSmoothingEnabled=true;
  const drawSprite=()=>{
    cx.clearRect(0,0,48,60);
    const img=ninjaSpriteIdle;
    if(img && img.complete && img.naturalWidth>0){
      const ar=img.naturalWidth/img.naturalHeight;
      const dh=56, dw=dh*ar;
      cx.drawImage(img,(48-dw)/2,2,dw,dh);
    }
  };
  if(ninjaSpriteIdle.complete && ninjaSpriteIdle.naturalWidth>0) drawSprite();
  else ninjaSpriteIdle.addEventListener('load',drawSprite,{once:true});
}
(function(){
  drawMiniSakura('sakuraParadeCanvas');
  drawMiniKage('kageParadeCanvas');
})();

// (La intro cinemática antigua se quitó: ahora la hace engine/ui/intro-2026.js)
(function(){
  const cv=document.getElementById('creditsBg');
  if(!cv)return;
  let craf=null;
  const stars2=Array.from({length:80},()=>({
    x:Math.random(), y:Math.random(),
    spd:0.0002+Math.random()*0.0004,
    r:0.5+Math.random()*2.5,
    hue:Math.floor(Math.random()*360)
  }));
  function drawCredBg(){
    const W2=cv.width=window.innerWidth, H2=cv.height=window.innerHeight;
    const cx2=cv.getContext('2d');
    cx2.clearRect(0,0,W2,H2);
    const t2=Date.now()*.001;
    // Drifting stars
    stars2.forEach(s=>{
      s.y-=s.spd; if(s.y<0){s.y=1;s.x=Math.random();}
      cx2.save();
      cx2.globalAlpha=0.5+Math.sin(t2*2+s.x*10)*0.4;
      cx2.shadowColor=`hsl(${s.hue},100%,70%)`;cx2.shadowBlur=8;
      cx2.fillStyle=`hsl(${(s.hue+t2*20)%360},100%,75%)`;
      cx2.beginPath();cx2.arc(s.x*W2,s.y*H2,s.r,0,Math.PI*2);cx2.fill();
      cx2.restore();
    });
    // Rotating neon rings
    for(let ri=0;ri<3;ri++){
      const rh=(t2*40+ri*120)%360;
      cx2.save();
      cx2.globalAlpha=0.06+ri*.02;
      cx2.strokeStyle=`hsl(${rh},100%,65%)`;cx2.lineWidth=2+ri;
      cx2.beginPath();cx2.arc(W2/2,H2/2,(120+ri*60)+Math.sin(t2+ri)*20,0,Math.PI*2);cx2.stroke();
      cx2.restore();
    }
    if(document.getElementById('S5').classList.contains('on')){
      craf=requestAnimationFrame(drawCredBg);
    }
  }
  // Trigger on S5 shown
  const origShow=window.showS;
  window.showS=function(n){
    origShow(n);
    if(n===5){if(craf)cancelAnimationFrame(craf);drawCredBg();}
  };
})();

// ── CONTROLES TÁCTILES: grandes, con brillo y movibles ──
(function(){
  const box=document.getElementById('mctl'); if(!box) return;
  const KEY='ninja_btn_pos_v3';
  /* ── POSICIONES ERGONÓMICAS (se calculan con el tamaño real de la pantalla) ──
     u = diámetro de un botón. Pulgar izquierdo: ◀ ▶ abajo y ⬇ entre ellos. Pulgar derecho: SALTAR grande en la esquina,
     ATACAR a su izquierda, y las acciones extra en arco por encima. Respeta el notch y deja libre el centro de la pantalla. */
  function njSafe(){
    const d=document.createElement('div');d.style.cssText='position:fixed;left:0;top:0;visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
    document.body.appendChild(d);const c=getComputedStyle(d),r={t:parseFloat(c.paddingTop)||0,r:parseFloat(c.paddingRight)||0,b:parseFloat(c.paddingBottom)||0,l:parseFloat(c.paddingLeft)||0};d.remove();return r;
  }
  function njLayout(){
    const w=window.innerWidth,h=window.innerHeight,u=Math.max(52,Math.min(76,0.15*h)),sa=njSafe();
    // ≥30 px del borde: el borde de la pantalla es la zona del gesto "atrás" de Android/iPhone, que cancela el toque
    const xm=Math.max(30,sa.l+14),xr=Math.max(30,sa.r+14),ym=Math.max(14,sa.b+10);
    const bl=(dx,dy)=>[(xm+dx)/w,(h-ym-dy)/h],br=(dx,dy)=>[(w-xr-dx)/w,(h-ym-dy)/h];
    const o={L:bl(.5*u,.5*u),R:bl(1.75*u,.5*u),B:bl(1.125*u,1.7*u),
           J:br(.75*u,.75*u),A:br(2.1*u,.5*u),D:br(3.55*u,.5*u),X:br(1.0*u,2.25*u),P:br(1.0*u,2.25*u),C:br(2.45*u,1.95*u)};
    return window.njZurdo?window.njZurdo(o):o;   /* modo zurdo (engine/core/ajustes-controles.js) */
  }
  window.njLayout=njLayout;
  const mkDEF=()=>{const l=njLayout();return{L:l.L,R:l.R,J:l.J,A:l.A,P:l.P};};
  let DEF=mkDEF();
  let pos=JSON.parse(JSON.stringify(DEF)),custom=false;
  try{ const sv=JSON.parse(localStorage.getItem(KEY)||'null'); if(sv){custom=true; for(const k in DEF) if(sv[k]&&sv[k].length===2) pos[k]=sv[k];} }catch(e){}
  const btns={L:document.getElementById('mbL'),R:document.getElementById('mbR'),J:document.getElementById('mbJ'),A:document.getElementById('mbA'),P:document.getElementById('mbP')};
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function place(k){
    const el=btns[k], r=el.offsetWidth/2||40;
    const w=window.innerWidth,h=window.innerHeight;
    const x=clamp(pos[k][0]*w,r,w-r), y=clamp(pos[k][1]*h,r,h-r);
    el.style.left=x+'px'; el.style.top=y+'px';
  }
  function placeAll(){ if(!custom){DEF=mkDEF();pos=JSON.parse(JSON.stringify(DEF));} for(const k in btns) place(k); }
  function save(){ custom=true; try{localStorage.setItem(KEY,JSON.stringify(pos));}catch(e){} }
  window.addEventListener('resize',placeAll);
  window.addEventListener('orientationchange',()=>setTimeout(placeAll,250));
  new MutationObserver(placeAll).observe(box,{attributes:true,attributeFilter:['class']});
  placeAll();

  let editMode=false;
  const eb=document.getElementById('mbEdit'), rb=document.getElementById('mbReset');
  eb.addEventListener('click',()=>{ editMode=!editMode; box.classList.toggle('edit',editMode); eb.textContent=editMode?'✔ LISTO':'✥ MOVER'; if(window.NinjaTouch) NinjaTouch.edicion(editMode); });
  // al ocultarse los controles (fin de partida, menú) se suelta todo: nunca queda una tecla pegada
  new MutationObserver(()=>{ if(!box.classList.contains('on')&&window.NinjaTouch) NinjaTouch.liberarTodo(true); }).observe(box,{attributes:true,attributeFilter:['class']});
  rb.addEventListener('click',()=>{ custom=false; try{localStorage.removeItem(KEY);}catch(e){} placeAll(); });
  box.addEventListener('contextmenu',e=>e.preventDefault());

  const HOLD_MS=800, MOVE_TOL=14;
  function press(k){
    if(k==='L') K.ArrowLeft=1; else if(k==='R') K.ArrowRight=1;
    else if(k==='J'){
      // ANTES: llamaba doJump() directo, sin comprobar el suelo -> saltos infinitos en el aire ("volar").
      // AHORA: igual que la tecla ↑ — el salto solo ocurre en el suelo (o con el margen "coyote"),
      // y mantener pulsado da salto más alto. El buffer asegura que un toque rápido no se pierda.
      K.ArrowUp=1; if(P&&P.alive!==false) P.jumpBuffer=10;
      if(window.NinjaTouchJump) NinjaTouchJump.down();   // pulsación mínima ~190 ms: un toque rápido = salto completo
    }
    else if(k==='P') K.KeyX=1;
    else if(k==='A') doAttack();
  }
  function release(k){ if(k==='L') K.ArrowLeft=0; else if(k==='R') K.ArrowRight=0; else if(k==='J'){ K.ArrowUp=0; if(window.NinjaTouchJump) NinjaTouchJump.up(); } else if(k==='P') K.KeyX=0; }

  // Toda la entrada de estos botones pasa por engine/core/tactil.js (NinjaTouch): halos de tolerancia, cruceta ◀▶ deslizable,
  // multitáctil independiente, toque mínimo y soltado seguro. Aquí solo se define QUÉ hace cada botón y el modo "mover".
  Object.keys(btns).forEach(k=>{
    const el=btns[k]; let st=null;
    const startDrag=()=>{
      st.drag=true; release(k);
      el.classList.remove('down'); el.classList.add('drag');
      const r=el.getBoundingClientRect();
      st.ox=st.sx-(r.left+r.width/2); st.oy=st.sy-(r.top+r.height/2);
      if(navigator.vibrate) try{navigator.vibrate(30);}catch(_){}
    };
    const o={
      id:k, grupo:(k==='L'||k==='R')?'dir':null, tol:(k==='L'||k==='R')?0.7:undefined,   // ◀ ▶: zona de toque mucho más generosa
      minHold:(k==='L'||k==='R')?40:(k==='J'?0:34),      // un toque más corto que un cuadro de juego no se pierde
      down(i){
        st={sx:i.x,sy:i.y,drag:false,timer:null,ox:0,oy:0};
        if(editMode){ startDrag(); return; }
        press(k);
        // Mantener ~0.8 s sin mover el dedo en ⚔️ / ✨ activa el modo mover. ◀ ▶ ⬆ se mueven con ✥ MOVER para no interrumpir
        // la caminata ni cortar los saltos largos / planeos.
        if(k==='A'||k==='P') st.timer=setTimeout(()=>{ if(st&&!st.drag) startDrag(); },HOLD_MS);
      },
      move(i){
        if(!st) return;
        if(!st.drag){ if(st.timer && Math.hypot(i.x-st.sx,i.y-st.sy)>MOVE_TOL){ clearTimeout(st.timer); st.timer=null; } return; }
        pos[k]=[(i.x-st.ox)/window.innerWidth,(i.y-st.oy)/window.innerHeight]; place(k);
      },
      up(){
        if(!st) return;
        clearTimeout(st.timer); release(k);
        if(st.drag){ save(); el.classList.remove('drag'); }
        st=null;
      }
    };
    if(window.NinjaTouch) NinjaTouch.add(el,o);
    else{   // respaldo si no cargó tactil.js: un puntero por botón (sin halos)
      let pid=null;
      el.addEventListener('pointerdown',e=>{ e.preventDefault(); pid=e.pointerId; try{el.setPointerCapture(pid);}catch(_){} el.classList.add('down'); o.down({x:e.clientX,y:e.clientY}); });
      el.addEventListener('pointermove',e=>{ if(e.pointerId===pid) o.move({x:e.clientX,y:e.clientY}); });
      const fin=e=>{ if(e.pointerId!==pid) return; pid=null; el.classList.remove('down'); o.up(); };
      ['pointerup','pointercancel','lostpointercapture'].forEach(t=>el.addEventListener(t,fin));
    }
  });
  window.addEventListener('blur',()=>{ K.ArrowLeft=0; K.ArrowRight=0; K.ArrowUp=0; K.KeyX=0; });
})();
