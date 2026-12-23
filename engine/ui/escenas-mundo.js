/* Escenas de historia antes y después de cada mundo del selector «Elige tu mundo».
   La llama selector-mundos.js; no cambia reglas. Cada escena sale una vez; ?escenas=0 las apaga. */
(function(){
'use strict';
if(/[?&]escenas=0/.test(location.search))return;
const A='assets/',KEY='ninja_escenas_v1';
/* mundo del selector: [montañas, cielo, horizonte, suelo, nombre, villano, héroe] */
const M={
senda:['jungle','#17265a','#5d9fd8','#2f7a4a','Sombras del Bambú','¡El bosque y sus tablas son míos!','Los recuperaré, paso a paso.'],
viaje:['desert','#f5a04a','#ffe6a8','#d99a45','Cuatro Cielos, Una Alfombra','¡Escondí las tablas del 4, 5 y 6!','Volaré por cuatro cielos a buscarlas.'],
farolillos:['night','#0b1440','#6a3f7f','#3a2440','Noche de Mil Farolillos','¡Apagué las tablas del 7, 8 y 9!','Las encenderé una por una.'],
negativo:['night','#05030f','#3b2a66','#221a3d','El Mundo al Revés','¡Aquí todo está de cabeza!','Entonces giraré el mundo.'],
giratorio:['ice','#5a7fd0','#d8ecff','#8fb6d8','El Portal de los Tres Orbes','¡Nunca reunirás los tres orbes!','Saltaré y giraré hasta lograrlo.'],
diorama:['jungle','#4db8ff','#ffd6ea','#4a9a55','Islas en el Cielo','¡Romperé los caminos del cielo!','Una ninja siempre halla el camino.'],
gemas:['night','#3a0f4a','#e07ab0','#5a2a50','El Festival de las Gemas','¡El festival se cancela!','Juntaré las gemas correctas.'],
burbujas:['water','#063a6b','#35b5c9','#12647a','Tormenta de Burbujas','¡Atrapé las respuestas en burbujas!','Pues las reventaré.'],
shurikens:['storm','#1a2138','#7a8bb0','#36405a','Lluvia de Shurikens','¡No acertarás ni una!','Primero pienso y luego lanzo.'],
corte:['night','#4a1030','#c85a8a','#4a2038','Corta y Gana','¡Mis gemas falsas te engañarán!','Solo cortaré la respuesta correcta.'],
clasico:['lava','#2a0c1e','#c8552b','#4a1c10','El Gran Torneo','¡Ganaré yo el torneo!','Las sé todas. ¡Empecemos!'],
aldea:['jungle','#3f7fc0','#ffe0b0','#5a8a3a','Defensa de la Aldea','¡Invadiré tu aldea!','Multiplicar y dividir la protegerán.']};
const V=A+'characters/villain_expresiones/base/mago_caos_';
const H={sakura:['Sumire',A+'characters/sakura_expresiones/base/sakura_base_',['01_neutral','03_senala','08_alegre']],
  kage:['Antarez',A+'characters/heroe_azul_expresiones/base/heroe_azul_base_',['01_neutral','03_senala','08_alegre_punio']]};
const css=document.createElement('style');css.textContent=`
#esc{position:fixed;inset:0;z-index:2147483000;overflow:hidden;color:#fff;font-family:'Lilita One',var(--nj-font-display),system-ui,sans-serif;cursor:pointer;user-select:none}
#esc .w{position:absolute;inset:0;transition:filter 1.4s}#esc.gris .w{filter:grayscale(1) brightness(.6)}
#esc .m{position:absolute;left:0;right:0;bottom:16%;height:46%;background-position:center bottom;background-size:auto 100%;background-repeat:repeat-x}
#esc .s{position:absolute;left:0;right:0;bottom:0;height:20%;border-top:6px solid #ffffff55}
#esc img{position:absolute;bottom:13%;height:min(44vh,54vw);transition:transform .7s,opacity .5s;filter:drop-shadow(0 10px 6px #0006)}
#esc .h{left:3%;transform:translateX(-170%)}#esc .v{right:3%;transform:translateY(-50%) scale(.5);opacity:0}
#esc.ch .h,#esc.cv .v{transform:none;opacity:1}
#esc .d{position:absolute;left:50%;transform:translateX(-50%);top:calc(12vh + env(safe-area-inset-top,0px));width:min(86%,620px);box-sizing:border-box;padding:12px 18px;background:#111a3eee;border:3px solid #ffd36b;border-radius:18px;text-align:center;font-size:clamp(17px,4.4vmin,29px);line-height:1.3}
#esc .d b{display:block;font-weight:400;font-size:.65em;color:#ffd36b}
#esc img{transition:transform .7s,opacity .5s,filter .4s,translate .4s}#esc img.habla{translate:0 -12px;scale:1.08}#esc img.calla{filter:brightness(.55)}
#esc .d small{display:block;font-size:.5em;opacity:.65;margin-top:4px}
#esc button{position:absolute;right:14px;top:calc(10px + env(safe-area-inset-top,0px));font:inherit;border:0;border-radius:30px;padding:10px 20px;background:#ffd36b;color:#1b1440}`;
document.head.appendChild(css);
let cerrar=null,ac=null;
const mudo=()=>{try{return localStorage.getItem('ninja_mundos_mute_v1')==='1'||localStorage.getItem('ninja_mult_muted')==='1';}catch(e){return false;}};
function son(notas,tipo,paso,vol){
  if(mudo())return;
  try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume();
    notas.forEach((f,n)=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+n*paso;o.type=tipo;o.frequency.value=f;
      g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+paso*1.8);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+paso*2);});
  }catch(e){}
}
const SON={narra:()=>son([330,247],'sine',.22,.12),villano:()=>son([196,185,147],'sawtooth',.14,.07),
  heroe:()=>son([523,659,784],'triangle',.09,.13),gana:()=>son([523,659,784,1047],'triangle',.13,.15)};
const de=p=>':'+((p&&p.id)||'local');
const vistas=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{};}catch(e){return{};}};
/* voz del navegador (sin archivos). Si no hay voz, la escena avanza por tiempo como antes */
const tts=window.speechSynthesis;
const vozEs=()=>{const v=tts.getVoices().filter(x=>/^es/i.test(x.lang));
  for(const l of ['es[-_]CO','es[-_]US','es[-_]MX','es[-_]419']){const m=v.find(x=>new RegExp(l,'i').test(x.lang));if(m)return m;}return v[0];};
function decir(texto,tono,ritmo,alTerminar){
  if(!tts||mudo())return false;
  try{tts.cancel();const u=new SpeechSynthesisUtterance(texto.replace(/[«»…]/g,' '));const v=vozEs();
    if(v){u.voice=v;u.lang=v.lang;}else u.lang='es-US';u.pitch=tono;u.rate=ritmo;u.onend=alTerminar;tts.speak(u);return true;}catch(e){return false;}
}
const callar=()=>{try{if(tts)tts.cancel();}catch(e){}};
if(tts){tts.getVoices();addEventListener('pointerdown',()=>{try{tts.speak(new SpeechSynthesisUtterance(''));}catch(e){}},{once:true,capture:true});}
function escena(id,fase,perfil,luego){
  const m=M[id],marca=id+fase+de(perfil),v=vistas();
  if(!m||v[marca])return luego&&luego();
  v[marca]=1;try{localStorage.setItem(KEY,JSON.stringify(v));}catch(e){}
  const h=H[perfil&&perfil.avatar==='kage'?'kage':'sakura'];
  const hi=i=>h[1]+h[2][i]+'.webp',vi=n=>V+n+'.webp';
  /* [clases, quién, texto, pose héroe, pose villano] */
  const en3d=id==='senda'&&fase==='antes'&&!!window.Escena3D;
  let pasos=fase==='antes'
    ?[['gris','',m[4]+' perdió su color…',hi(0),vi('02_rie_colmillos')],['gris cv','Rey del Caos',m[5],hi(0),vi('02_rie_colmillos')],['gris cv ch',h[0],m[6],hi(1),vi('03_senala')]]
    :[['cv ch',h[0],'¡Lo logramos! ¡'+m[4]+' vuelve a brillar!',hi(2),vi('07_asustado')],['cv ch','Rey del Caos','¡Nooo! ¡Mi hechizo!',hi(2),vi('07_asustado')]];
  const e=document.createElement('div');e.id='esc';e.className=fase==='antes'?'gris':'gris cv ch';
  e.innerHTML=`<div class="w" style="background:linear-gradient(${m[1]},${m[2]} 75%)"><div class="m" style="background-image:url(${A}environment/backgrounds/themes/montanas_${m[0]}.${m[0]==='water'||m[0]==='lava'?'png':'webp'})"></div><div class="s" style="background:${m[3]}"></div></div><img class="h" alt="${h[0]}"><img class="v" alt="Rey del Caos"><div class="d" aria-live="polite"></div><button type="button">Saltar</button>`;
  let tres=null;
  if(en3d){e.querySelector('.w').remove();e.querySelectorAll('img').forEach(x=>x.remove());tres=window.Escena3D.crear(e,n=>h[1]+n+'.webp',vi);pasos=window.Escena3D.pasos(h[0]);}
  [hi(0),hi(1),hi(2),vi('03_senala'),vi('07_asustado'),vi('06_invoca_brazos_arriba')].forEach(s=>{new Image().src=s;});
  document.body.appendChild(e);
  let i=0,t,listo=false;const q=s=>e.querySelector(s);
  const fin=()=>{if(listo)return;listo=true;clearTimeout(t);callar();removeEventListener('keydown',tecla,true);e.remove();cerrar=null;if(luego)luego();};
  const paso=()=>{clearTimeout(t);callar();const p=pasos[i++];if(!p)return fin();
    e.className='';void e.offsetWidth;e.className=p[0];if(tres)tres.toma(i-1);
    const habla=p[1]==='Rey del Caos'?'.v':p[1]?'.h':'';
    if(!tres)['.h','.v'].forEach(c=>{q(c).classList.toggle('habla',c===habla);q(c).classList.toggle('calla',!!habla&&c!==habla);});
    if(p[2])(fase==='despues'&&i===1?SON.gana:habla==='.v'?SON.villano:habla?SON.heroe:SON.narra)();if(!tres){q('.h').src=p[3];q('.v').src=p[4];}q('.d').innerHTML=(p[1]?'<b>'+p[1]+'</b>':'')+p[2]+'<small>Toca para seguir ▸</small>';q('.d').style.display=p[2]?'':'none';const n=i,dur=tres?Math.max(p[3],p[2].length*95):Math.max(3600,p[2].length*95),[tono,ritmo]=habla==='.v'?[.6,.9]:habla?[h[0]==='Antarez'?1.1:1.4,1]:[1,.95];
    /* con voz: espera a que termine; el tope cubre celulares que no avisan el final */
    const voz=!!p[2]&&decir(p[2],tono,ritmo,()=>{if(!listo&&n===i){clearTimeout(t);t=setTimeout(paso,900);}});
    t=setTimeout(paso,voz?dur+3500:dur);};
  const tecla=k=>{k.stopImmediatePropagation();k.preventDefault();if(k.repeat)return;if(k.key==='Escape')fin();else if(k.key==='Enter'||k.key==='ArrowRight')paso();};
  addEventListener('keydown',tecla,true);
  e.addEventListener('click',paso);q('button').addEventListener('click',ev=>{ev.stopPropagation();fin();});
  cerrar=fin;void e.offsetWidth;paso();
}
window.EscenasMundo={
  /* borra las marcas de «ya visto» de ese niño (conserva sus victorias) para repetir las historias */
  repetir(perfil){const v=vistas(),fin=de(perfil);Object.keys(v).forEach(k=>{if(k.endsWith(fin)&&!k.includes('gano'))delete v[k];});try{localStorage.setItem(KEY,JSON.stringify(v));}catch(e){}},
  antes(id,perfil,ir){try{localStorage.setItem('ninja_escenas_jugando',(perfil&&perfil.id)||'local');}catch(e){}escena(id,'antes',perfil,ir);},
  /* al volver al selector: celebra UN mundo que se vio empezar y ya figura completado */
  despues(perfil){
    const R=window.MundosRegistro,v=vistas();if(!R||cerrar)return;
    const m=R.lista.find(x=>{try{return M[x.id]&&v[x.id+'antes'+de(perfil)]&&!v[x.id+'despues'+de(perfil)]&&(v[x.id+'gano'+de(perfil)]||x.progreso(perfil).estado==='completado');}catch(e){return false;}});
    if(m)escena(m.id,'despues',perfil);
  }
};
})();
