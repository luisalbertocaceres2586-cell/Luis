/* NINJA X — Portada 3D: capas con profundidad, parallax, pétalos y personajes (todo con tus imágenes) */
(function(){'use strict';
var S0=document.getElementById('S0');if(!S0||S0.dataset.p3d)return;S0.dataset.p3d='1';
var A='assets/intro-2026/';
var calm=matchMedia('(prefers-reduced-motion:reduce)').matches,fine=matchMedia('(pointer:fine)').matches;
/* [archivo, estilo, clase, profundidad z, escala s] — z negativo = lejos */
var L=[
 ['ambiente/luna.webp','right:4%;top:2%;width:clamp(230px,36vw,560px);--f:drop-shadow(0 0 60px rgba(150,200,255,.55))','fl',-520,1.52,0,14],
 ['ambiente/nube.webp','left:-8%;top:6%;width:clamp(260px,44vw,640px);--o:.8','dr',-430,1.43,.2,90],
 ['ambiente/isla_mediana.webp','left:3%;top:14%;width:clamp(150px,19vw,290px)','fl',-360,1.36,.3,9],
 ['ambiente/nube.webp','right:-10%;top:44%;width:clamp(240px,40vw,600px);--o:.65;transform-origin:center','dr',-300,1.3,.5,110],
 ['ambiente/templo.webp','right:1%;bottom:4%;width:clamp(230px,34vw,520px)','',-200,1.2,.6],
 ['ambiente/sakura_grande.webp','left:-4%;bottom:-2%;width:clamp(260px,36vw,560px)','',-110,1.11,.8],
 ['ambiente/farol.webp','left:27%;bottom:0;width:clamp(80px,10vw,160px);display:var(--lf,block)','',30,.97,1],
 ['ambiente/sakura_pequeno.webp','right:-3%;bottom:-3%;width:clamp(150px,22vw,330px)','',90,.91,1.1]];
var SIDE=[['auras/plataforma_rosa.webp','left:2%;bottom:1%;width:clamp(260px,25vw,400px)','p3d-aura',10,1],
 ['sakura/sakura_ready.webp','left:5%;bottom:6%;height:56vh;--f:drop-shadow(0 12px 22px rgba(0,0,0,.6))','fl',40,.96,1.3,5.5],
 ['auras/plataforma_violeta.webp','right:2%;bottom:1%;width:clamp(260px,25vw,400px)','p3d-aura',10,1],
 ['kage/kage_ready.webp','right:5%;bottom:6%;height:56vh;--f:drop-shadow(0 12px 22px rgba(0,0,0,.6))','fl',40,.96,1.5,6.2]];
var root=document.createElement('div');root.className='p3d';root.setAttribute('aria-hidden','true');
var h='<div class="p3d-dolly"><div class="p3d-world"><div class="p3d-rays"></div>';
function add(a,side){h+='<img class="p3d-i '+(side?'p3d-side ':'')+(a[2]||'')+'" src="'+A+a[0]+'" alt="" decoding="async" style="'+a[1]+';--z:'+a[3]+'px;--s:'+a[4]+';--d:'+(a[5]||0)+'s;--t:'+(a[6]||6)+'s" onerror="this.remove()">'}
L.forEach(function(a){add(a)});h+='<div class="p3d-fog"></div>';SIDE.forEach(function(a){add(a,1)});
h+='</div></div><canvas></canvas><div class="p3d-vig"></div>';root.innerHTML=h;
var bg=S0.querySelector('#introBg');(bg?bg.insertAdjacentElement('afterend',root):S0.insertBefore(root,S0.firstChild));
requestAnimationFrame(function(){requestAnimationFrame(function(){root.classList.add('on')})});
/* parallax con el puntero (en táctil, un balanceo suave) */
var world=root.querySelector('.p3d-world'),tx=0,ty=0,rx=0,ry=0;
if(fine)addEventListener('pointermove',function(e){tx=e.clientX/innerWidth-.5;ty=e.clientY/innerHeight-.5},{passive:true});
/* pétalos con profundidad (usa petalo.webp) */
var cv=root.querySelector('canvas'),cx=cv.getContext('2d'),W,H,P=[],pet=new Image();pet.src=A+'ambiente/petalo.webp';
function rnd(a,b){return a+Math.random()*(b-a)}
function mk(){return{x:rnd(0,W),y:rnd(-H,H),z:rnd(.35,1.5),r:rnd(0,6.28),v:rnd(-.03,.03),t:rnd(0,9)}}
function fit(){var d=Math.min(devicePixelRatio||1,1.5);W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;cx.setTransform(d,0,0,d,0,0);P=[];for(var i=0;i<(W<700?16:34);i++)P.push(mk())}
addEventListener('resize',fit);fit();
function tick(t){requestAnimationFrame(tick);if(document.hidden||!S0.classList.contains('on'))return;
 if(!calm){var sw=Math.sin(t/3000);rx+=((-ty*5+sw*.6)-rx)*.06;ry+=((tx*8+sw*1.2)-ry)*.06;world.style.cssText='--rx:'+rx.toFixed(2)+'deg;--ry:'+ry.toFixed(2)+'deg'}
 cx.clearRect(0,0,W,H);if(!pet.complete||!pet.naturalWidth||calm)return;
 for(var i=0;i<P.length;i++){var q=P[i];q.t+=.02;q.r+=q.v;q.y+=.4+q.z*.8;q.x-=.3+q.z*.7+Math.sin(q.t)*.5;
  if(q.y>H+30||q.x<-40){P[i]=mk();P[i].y=-30;P[i].x=rnd(0,W+260);continue}
  var s=14*q.z;cx.save();cx.globalAlpha=Math.min(1,.35+q.z*.4);cx.translate(q.x,q.y);cx.rotate(q.r);cx.drawImage(pet,-s/2,-s/2,s,s*pet.naturalHeight/pet.naturalWidth);cx.restore()}}
requestAnimationFrame(tick);
})();
