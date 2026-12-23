/* Portada: encoge a la heroína lo justo para que JUGAR y la barra inferior quepan en pantalla. */
(function(){
  'use strict';
  /* horizontal en celular: botones de al menos 44 px para dedos de niño */
  var css=document.createElement('style');
  css.textContent='@media (orientation:landscape) and (max-height:500px) and (pointer:coarse){#m26 .m26-dock button{min-width:44px!important;min-height:44px!important}#m26 .m26-dock{gap:4px!important}#S0 #pfChip{margin-left:6px!important;padding-right:10px!important}#S0 #pfChip .pf-tx b{white-space:normal!important;font-size:12px!important;line-height:1.1!important;letter-spacing:.02em!important;max-width:96px}}';
  document.head.appendChild(css);
  function iniciar(){
    var m=document.getElementById('m26');if(!m)return;
    var abajo=/** @type {HTMLElement} */(m.querySelector('.m26-bottom')),pend=0,ultimo='';
    function sobra(){return abajo.offsetTop+abajo.offsetHeight-m.clientHeight;}
    function ajustar(){
      pend=0;if(!abajo||!m.clientHeight)return;
      m.style.removeProperty('--hh');
      var lienzo=/** @type {HTMLElement} */(m.querySelector('.m26-hero.on canvas')||m.querySelector('.m26-hero canvas'));
      if(!lienzo)return;
      var h=lienzo.offsetHeight;
      for(var i=0;i<4&&sobra()>0&&h>90;i++){h=Math.max(90,h-sobra()-2);m.style.setProperty('--hh',h+'px','important');}
    }
    function pedir(){if(!pend)pend=requestAnimationFrame(ajustar);}
    addEventListener('resize',pedir);addEventListener('orientationchange',pedir);
    addEventListener('introdone',function(){pedir();setTimeout(pedir,600);});
    if(window.ResizeObserver)new ResizeObserver(function(){
      var clave=abajo.offsetHeight+'x'+m.clientWidth+'x'+m.clientHeight;
      if(clave!==ultimo){ultimo=clave;pedir();}
    }).observe(abajo);
    pedir();setTimeout(pedir,1500);
  }
  if(document.readyState==='complete')iniciar();else addEventListener('load',iniciar);
})();
