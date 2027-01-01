/* NINJA X — Portada 3D: capas con profundidad, parallax, pátalos y personajes (todo con tus imágenes).
   Portada3D.montar(padre,{antes,petalos,activo}) -> {raiz,quitar}. Se usa en la intro (#n26); el menú tiene su propia escena (escena-2026.js). */
(function(){'use strict';
var A='assets/intro-2026/',calm=matchMedia('(prefers-reduced-motion:reduce)').matches,fine=matchMedia('(pointer:fine)').matches;
var L=[
 ['ambiente/luna.webp','right:4%;top:2%;width:clamp(230px,36vw,560px);--f:drop-shadow(0 0 70px rgba(150,200,255,.7)) drop-shadow(0 0 140px rgba(120,160,255,.35))','fl',-560,1.55,0,14],
 ['ambiente/nube.webp','left:-10%;top:6%;width:clamp(280px,46vw,680px);--o:.72','dr',-460,1.44,.2,90],
 ['ambiente/isla_mediana.webp','left:2%;top:13%;width:clamp(170px,21vw,320px);--f:drop-shadow(0 18px 24px rgba(0,0,0,.45))','fl',-360,1.36,.25,9],
 ['ambiente/nube.webp','right:-12%;top:42%;width:clamp(260px,42vw,640px);--o:.58','dr',-300,1.3,.5,110],
 ['ambiente/templo.webp','right:1%;bottom:4%;width:clamp(250px,36vw,560px);--f:drop-shadow(0 18px 30px rgba(0,0,0,.55)) saturate(1.05)','',-200,1.2,.55],
 ['ambiente/sakura_grande.webp','left:-5%;bottom:-3%;width:clamp(280px,38vw,600px);--f:drop-shadow(0 10px 28px rgba(0,0,0,.45))','',-110,1.11,.75],
 ['ambiente/farol.webp','left:27%;bottom:0;width:clamp(90px,11vw,170px);--f:drop-shadow(0 0 22px rgba(255,190,90,.35))','',30,.97,1],
 ['ambiente/sakura_pequeno.webp','right:-4%;bottom:-4%;width:clamp(170px,24vw,360px);--f:drop-shadow(0 10px 24px rgba(0,0,0,.4))','',90,.91,1.05]];
var SIDE=[['auras/plataforma_rosa.webp','left:2%;bottom:1%;width:clamp(280px,27vw,430px)','p3d-aura',10,1],
 ['sakura/sakura_aparicion.webp','left:5%;bottom:6%;height:58vh;--f:drop-shadow(0 18px 28px rgba(0,0,0,.7)) drop-shadow(0 0 26px rgba(255,120,200,.25))','fl p3d-hero',60,.94,1.3,5.5,'sakura'],
 ['efectos/explosion_magica.webp','left:1%;bottom:2%;width:clamp(300px,32vw,520px)','p3d-boom',45,.96,0,6,'sakura'],
 ['auras/plataforma_violeta.webp','right:2%;bottom:1%;width:clamp(280px,27vw,430px)','p3d-aura',10,1],
 ['kage/kage_teletransporte.webp','right:5%;bottom:6%;height:58vh;--f:drop-shadow(0 18px 28px rgba(0,0,0,.7)) drop-shadow(0 0 26px rgba(255,120,100,.25))','fl p3d-hero',60,.94,1.5,6.2,'kage'],
 ['efectos/explosion_magica.webp','right:1%;bottom:2%;width:clamp(300px,32vw,520px)','p3d-boom',45,.96,0,6,'kage']];
/* secuencia de poses de cada héroe al entrar: [pose, ms desde que se monta, estallido] */
var SEC={sakura:[['aparicion',0,0],['aparicion',1350,1],['ready',3000,0]],kage:[['teletransporte',0,0],['teletransporte',1500,0],['aparicion',2400,1],['ready',4000,0]]};
var inst=[],tx=0,ty=0,px=0,py=0,corre=false;
/* equipos modestos: sin sombras pesadas ni rayos, para que la intro no se trabe */
var LITE=(navigator.deviceMemory||8)<=4||(navigator.hardwareConcurrency||8)<=4||/[?&]lite=1/.test(location.search);
/* mouse: sigue al puntero. Dedo: inclina la escena mientras arrastra (eventos táctiles: el navegador cancela los de puntero al deslizar) y al soltar vuelve al centro */
addEventListener('pointermove',function(e){if(e.pointerType==='touch')return;tx=e.clientX/innerWidth-.5;ty=e.clientY/innerHeight-.5;px=(e.clientX-innerWidth/2);py=(e.clientY-innerHeight/2)},{passive:true});
addEventListener('touchmove',function(e){var d=e.touches[0];if(!d)return;tx=d.clientX/innerWidth-.5;ty=d.clientY/innerHeight-.5;px=(d.clientX-innerWidth/2);py=(d.clientY-innerHeight/2)},{passive:true});
function suelta(){tx=0;ty=0;px=0;py=0}
addEventListener('touchend',function(e){if(!e.touches.length)suelta()},{passive:true});addEventListener('touchcancel',suelta,{passive:true});
function rnd(a,b){return a+Math.random()*(b-a)}
function img(a,side){return '<img class="p3d-i '+(side?'p3d-side ':'')+(a[2]||'')+'" src="'+A+a[0]+'" alt="" decoding="async" '+(a[7]?' data-h="'+a[7]+'"':'')+' style="'+a[1]+';--z:'+a[3]+'px;--s:'+a[4]+';--d:'+(a[5]||0)+'s;--t:'+(a[6]||6)+'s" onerror="this.remove()">'}
function montar(padre,o){o=o||{};
 var raiz=document.createElement('div');raiz.className='p3d'+(LITE?' p3d-lite':'');raiz.setAttribute('aria-hidden','true');if(o.z!=null)raiz.style.zIndex=o.z;
 var h='<div class="p3d-dolly"><div class="p3d-world"><div class="p3d-rays"></div><div class="p3d-rays2"></div>'+L.map(function(a){return img(a)}).join('')+'<div class="p3d-fog2"></div><div class="p3d-fog"></div>'+SIDE.map(function(a){return img(a,1)}).join('')+'</div></div>';
 var cv=null,cx,W,H,P=[],pet;
 var base=[].slice.call(raiz.querySelectorAll('.p3d-i:not(.p3d-side)'));
 var listo=new Promise(function(ok){var fin=function(){raiz.classList.add('listo');ok()};setTimeout(fin,7000);
  Promise.all(base.map(function(i){return i.decode?i.decode().catch(function(){}):null})).then(fin)});
 if(o.petalos!==false){h+='<canvas></canvas>'}
 h+='<div class="p3d-scan"></div><div class="p3d-vig"></div>';raiz.innerHTML=h;
 if(o.antes&&o.antes.parentNode===padre)padre.insertBefore(raiz,o.antes);else padre.insertBefore(raiz,padre.firstChild);
 requestAnimationFrame(function(){requestAnimationFrame(function(){raiz.classList.add('on')})});
 /* poses de los héroes: aparición al entrar y cualquier pose a pedido (it.pose('victoria')) */
 var HE=[].slice.call(raiz.querySelectorAll('.p3d-hero'));
 function poner(im,n){var h=im.dataset.h,u=A+h+'/'+h+'_'+n+'.webp';if(im.getAttribute('src')===u)return;im.src=u;
  if(!calm&&im.animate){try{im.animate([{transform:'scale(.88) translateY(18px)',filter:'brightness(1.6) saturate(.7)'},{transform:'scale(1) translateY(0)',filter:'none'}],{duration:520,easing:'cubic-bezier(.2,.9,.3,1.35)'})}catch(e){}}}
 function boom(h){var b=raiz.querySelector('.p3d-boom[data-h="'+h+'"]');if(!b||calm)return;b.classList.remove('go');void b.offsetWidth;b.classList.add('go')}
 var itx={hold:false};
 HE.forEach(function(im){var h=im.dataset.h,sec=SEC[h]||[];
  (h==='kage'?['aparicion','ready','victoria','teletransporte']:['aparicion','ready','victoria']).forEach(function(n){var i=new Image();i.src=A+h+'/'+h+'_'+n+'.webp'});
  if(!calm)sec.forEach(function(s){setTimeout(function(){if(itx.hold||!raiz.isConnected)return;poner(im,s[0]);if(s[2])boom(h)},(o.retraso!=null?o.retraso:1300)+s[1])});
  else poner(im,'ready')});

 var it={listo:listo,raiz:raiz,world:raiz.querySelector('.p3d-world'),rx:0,ry:0,ex:0,ey:0,activo:o.activo||function(){return true},fx:null};
 if(o.petalos!==false){cv=raiz.querySelector('canvas');cx=cv.getContext('2d');pet=new Image();pet.src=A+'ambiente/petalo.webp';
  var mk=function(){return{x:rnd(0,W),y:rnd(-H,H),z:rnd(.35,1.5),r:rnd(0,6.28),v:rnd(-.03,.03),t:rnd(0,9),s:rnd(.8,1.4)}};
  var fit=function(){var d=Math.min(devicePixelRatio||1,1.5);W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;cx.setTransform(d,0,0,d,0,0);P=[];for(var i=0;i<(W<700?18:38);i++)P.push(mk())};
  addEventListener('resize',fit);fit();
  it.fx=function(){cx.clearRect(0,0,W,H);if(!pet.complete||!pet.naturalWidth||calm)return;
   for(var i=0;i<P.length;i++){var q=P[i];q.t+=.02;q.r+=q.v;q.y+=.45+q.z*.9;q.x-=.35+q.z*.8+Math.sin(q.t)*.6;
    if(q.y>H+30||q.x<-40){P[i]=mk();P[i].y=-30;P[i].x=rnd(0,W+260);continue}
    var s=14*q.z*q.s;cx.save();cx.globalAlpha=Math.min(1,.28+q.z*.5);cx.translate(q.x,q.y);cx.rotate(q.r);cx.drawImage(pet,-s/2,-s/2,s,s*pet.naturalHeight/pet.naturalWidth);cx.restore()}}}
 it.pose=function(n,vuelve){itx.hold=true;HE.forEach(function(im){poner(im,n);boom(im.dataset.h)});if(vuelve)setTimeout(function(){HE.forEach(function(im){poner(im,'ready')})},vuelve)};
 it.quitar=function(){var i=inst.indexOf(it);if(i>=0)inst.splice(i,1);raiz.remove()};
 inst.push(it);if(!corre){corre=true;requestAnimationFrame(tick)}
 return it}
function tick(t){requestAnimationFrame(tick);if(document.hidden)return;
 for(var k=0;k<inst.length;k++){var it=inst[k];if(!it.activo())continue;
  if(!calm){var sw=Math.sin(t/2800);it.rx+=((-ty*6+sw*.5)-it.rx)*.06;it.ry+=((tx*9+sw*1.1)-it.ry)*.06;it.ex+=(px-it.ex)*.05;it.ey+=(py-it.ey)*.05;
    it.world.style.setProperty('--rx',it.rx.toFixed(2)+'deg');it.world.style.setProperty('--ry',it.ry.toFixed(2)+'deg');it.world.style.setProperty('--px',(-it.ex*.02).toFixed(1)+'px');it.world.style.setProperty('--py',(-it.ey*.02).toFixed(1)+'px');}
  if(it.fx)it.fx()}}
window.Portada3D={montar:montar};
})();
