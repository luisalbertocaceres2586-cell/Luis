/* Escena 2026 del menú: arma las capas con los sprites de assets/intro-2026 dentro de #m26bg (creado por menu-2026.js).
   Escena viva: parallax con mouse, dedo y giroscopio, y una onda de luz al tocar el fondo (enciende faroles, luna y árboles). */
(function(){
'use strict';
const bg=document.getElementById('m26bg');if(!bg||document.getElementById('n26scene'))return;
const A='assets/intro-2026/ambiente/';
const sc=document.createElement('div');sc.id='n26scene';sc.setAttribute('aria-hidden','true');
const add=(cls,file,par)=>{const i=new Image();i.className=cls;i.src=A+file+'.webp';i.alt='';i.decoding='async';i.draggable=false;(par||sc).appendChild(i);return i;};
add('moon','luna');
add('cloud c1','nube');add('cloud c2','nube');add('cloud c3','nube');
add('isle i1','isla_mediana');add('isle i2','isla_pequena');
add('temple','templo');
add('tree t1','sakura_grande');add('tree t2','sakura_pequeno');
add('lamp l1','farol');add('lamp l2','farol');
const flare=document.createElement('div');flare.className='flare';sc.appendChild(flare);
for(let i=0;i<22;i++){const p=add('petal','petalo');p.style.left=(Math.random()*100)+'%';
  p.style.setProperty('--s',(8+Math.random()*16)+'px');p.style.setProperty('--dur',(8+Math.random()*10)+'s');p.style.setProperty('--dl',(-Math.random()*16)+'s');
  p.style.setProperty('--dx',((Math.random()-.2)*240)+'px');p.style.setProperty('--rot',((Math.random()-.5)*900)+'deg');}
const vg=bg.querySelector('.vg');bg.insertBefore(sc,vg||null);
/* ---------- escena viva ---------- */
const calm=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
if(calm)return;
const html=document.documentElement,S0=document.getElementById('S0');
const coarse=matchMedia('(pointer:coarse)').matches;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rnd=(a,b)=>a+Math.random()*(b-a);
const visible=()=>!html.classList.contains('ipActive')&&bg.getClientRects().length>0;
/* tx/ty: puntero o dedo — gx/gy: giroscopio — kx/ky: empujón al tocar — cx/cy: lo que se ve (suavizado). Rango -1..1 */
let tx=0,ty=0,gx=0,gy=0,kx=0,ky=0,cx=0,cy=0,raf=0;
function paso(){
  raf=0;
  kx*=.9;ky*=.9;if(Math.abs(kx)<.003)kx=0;if(Math.abs(ky)<.003)ky=0;
  const ox=clamp(tx+gx+kx,-1.2,1.2),oy=clamp(ty+gy+ky,-1.2,1.2);
  cx+=(ox-cx)*.12;cy+=(oy-cy)*.12;
  sc.style.setProperty('--px',cx.toFixed(3));sc.style.setProperty('--py',cy.toFixed(3));
  if(Math.abs(ox-cx)>.002||Math.abs(oy-cy)>.002||kx||ky)raf=requestAnimationFrame(paso);
}
const mover=()=>{if(!raf&&!document.hidden)raf=requestAnimationFrame(paso);};
/* mouse: sigue al puntero. Dedo: solo mientras arrastra (con eventos táctiles, porque el navegador cancela los de puntero al empezar a deslizar); al soltar la escena vuelve al centro */
addEventListener('pointermove',e=>{
  if(e.pointerType==='touch')return;
  tx=(e.clientX/innerWidth-.5)*2;ty=(e.clientY/innerHeight-.5)*2;mover();
},{passive:true});
addEventListener('touchmove',e=>{
  const d=e.touches[0];if(!d||!visible())return;
  tx=(d.clientX/innerWidth-.5)*2;ty=(d.clientY/innerHeight-.5)*2;mover();
},{passive:true});
const suelta=()=>{tx=0;ty=0;mover();};
addEventListener('touchend',e=>{if(!e.touches.length)suelta();},{passive:true});addEventListener('touchcancel',suelta,{passive:true});
/* giroscopio: Android lo activa solo; en iPhone pide permiso una vez, con un toque al fondo (nunca sobre un botón) */
let gOn=false,g0=null,gAng=-1,pidio=false;
const angulo=()=>{const o=screen.orientation;return ((o&&typeof o.angle==='number'?o.angle:(window.orientation||0))%360+360)%360;};
function giro(e){
  if(e.beta==null||e.gamma==null||!visible())return;
  const a=angulo();let x=e.gamma,y=e.beta;
  if(a===90){x=e.beta;y=-e.gamma;}else if(a===270){x=-e.beta;y=e.gamma;}else if(a===180){x=-e.gamma;y=-e.beta;}
  if(!g0||gAng!==a){g0={x,y};gAng=a;}
  g0.x+=(x-g0.x)*.004;g0.y+=(y-g0.y)*.004;   /* se recentra solo si cambias de postura */
  gx=clamp((x-g0.x)/22,-1,1);gy=clamp((y-g0.y)/22,-1,1);mover();
}
function activarGiro(){if(gOn)return;gOn=true;addEventListener('deviceorientation',giro,{passive:true});}
const DOE=/** @type {any} */(window).DeviceOrientationEvent;
const pideGiro=()=>typeof DOE!=='undefined'&&typeof DOE.requestPermission==='function';
const ios=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
let noGiro=false;try{noGiro=localStorage.getItem('nx_giro')==='no';}catch(e){}
function pedirGiro(){
  if(!coarse||gOn||pidio||noGiro||typeof DOE==='undefined')return;
  if(!ios||!pideGiro()){activarGiro();return;}   /* fuera de iPhone no hace falta permiso (Chrome ya lo da, aunque tenga requestPermission) */
  pidio=true;
  try{DOE.requestPermission().then(r=>{if(r==='granted')activarGiro();else if(ios){try{localStorage.setItem('nx_giro','no');}catch(e){}}}).catch(()=>{});}catch(e){}
}
/* Android y demás: se activa solo al cargar. iPhone/iPad: exige un gesto, así que espera un toque al fondo */
if(!ios)pedirGiro();
/* onda de luz: un toque al fondo (no a un botón) lanza un anillo de luz; al llegar a cada pieza la enciende */
const INTER='button,a,input,select,textarea,label,summary,[role="button"],[onclick]';
const LUCES={
  lamp:['drop-shadow(0 0 24px rgba(255,190,80,.6)) brightness(1)','drop-shadow(0 0 70px rgba(255,220,130,1)) brightness(2.35)'],
  moon:['drop-shadow(0 0 50px rgba(150,190,255,.72)) brightness(1)','drop-shadow(0 0 110px rgba(200,230,255,1)) brightness(1.6)'],
  tree:['drop-shadow(0 0 36px rgba(255,100,190,.28)) brightness(1)','drop-shadow(0 0 70px rgba(255,140,220,.95)) brightness(1.4)']
};
const petalo=A+'petalo.webp';
let ultima=0;
function onda(x,y){
  const t0=performance.now();if(t0-ultima<450)return;ultima=t0;
  kx=-(x/innerWidth-.5)*.7;ky=-(y/innerHeight-.5)*.7;mover();   /* las capas se sacuden un poco, cada una a su ritmo */
  if(html.classList.contains('fx-low')||!sc.animate)return;
  const r=sc.getBoundingClientRect(),px=x-r.left,py=y-r.top,R=Math.max(r.width,r.height);
  const w=document.createElement('div');w.className='wave';w.style.width=w.style.height=(R*2.4)+'px';sc.appendChild(w);
  const pos=`translate(${px}px,${py}px) translate(-50%,-50%)`;
  const a=w.animate([{transform:pos+' scale(.04)',opacity:.95},{transform:pos+' scale(1)',opacity:0}],{duration:1500,easing:'cubic-bezier(.2,.7,.25,1)'});
  a.onfinish=()=>w.remove();setTimeout(()=>w.remove(),2200);
  sc.querySelectorAll('.lamp,.moon,.tree').forEach(el=>{
    const b=el.getBoundingClientRect();if(!b.width||getComputedStyle(el).display==='none')return;
    const d=Math.hypot(b.left+b.width/2-x,b.top+b.height/2-y);
    const k=el.classList.contains('lamp')?'lamp':el.classList.contains('moon')?'moon':'tree',f=LUCES[k];
    el.animate([{filter:f[0]},{filter:f[1],offset:.22},{filter:f[0]}],{duration:2400,delay:clamp(d/(.84*R),0,1)*900,easing:'ease-out'});
  });
  for(let i=0;i<(coarse?6:9);i++){
    const p=new Image();p.src=petalo;p.alt='';p.className='pburst';p.draggable=false;p.style.width=rnd(11,22)+'px';sc.appendChild(p);
    const dx=rnd(-190,190),up=rnd(50,150),dn=rnd(60,170),rot=rnd(-540,540);
    const q=p.animate([
      {transform:`translate(${px}px,${py}px) rotate(0deg) scale(.4)`,opacity:1},
      {transform:`translate(${px+dx*.6}px,${py-up}px) rotate(${rot*.5}deg) scale(1)`,opacity:.95,offset:.35},
      {transform:`translate(${px+dx}px,${py+dn}px) rotate(${rot}deg) scale(.9)`,opacity:0}
    ],{duration:rnd(1300,2100),easing:'cubic-bezier(.2,.6,.3,1)'});
    q.onfinish=()=>p.remove();setTimeout(()=>p.remove(),2600);
  }
}
addEventListener('pointerdown',e=>{
  const t=e.target;if(!(t instanceof Element)||!S0||!S0.classList.contains('on')||!visible()||!S0.contains(t)||t.closest(INTER))return;
  onda(e.clientX,e.clientY);
},{passive:true,capture:true});
addEventListener('click',e=>{
  const t=e.target;if(!(t instanceof Element)||!S0||!S0.contains(t)||t.closest(INTER)||!visible())return;
  pedirGiro();
},{capture:true});
})();
