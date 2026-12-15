/* FX 2026: plataforma, aura y efecto de selección de cada ninja + divisor y destellos del logo. Solo añade capas; no toca la lógica de selección. */
(function(){
'use strict';
const root=document.getElementById('m26');if(!root||root.dataset.fx==='1')return;root.dataset.fx='1';
const P='assets/intro-2026/';
const mk=(src,cls,par,before)=>{const i=new Image();i.src=P+src;i.className=cls;i.alt='';i.decoding='async';i.draggable=false;i.setAttribute('aria-hidden','true');par.insertBefore(i,before||null);return i;};
/* Arte 2026 con secuencias de fotogramas (assets/ui-2026/fx). Reemplaza por completo los efectos anteriores. */
const Q=window.Secuencias;
const NEW={sakura:{beam:'haz_de_luz',plat:'plataforma_sakura',aura:'aura_viento_sakura',extra:'destello_estrellas',burst:'explosion_petalos',ring:'anillo_confirmacion'},
           kage:{beam:'haz_de_luz',plat:'plataforma_antarez',aura:'aura_sombra_antarez',extra:'humo_sombra',burst:'corte_katana',ring:'anillo_confirmacion'}};
root.querySelectorAll('.m26-hero').forEach(b=>{
  const nu=NEW[b.dataset.hero];if(!(Q&&nu&&Q.hay(nu.aura)))return;const first=b.firstChild;
  [['beam','fx fx-beam'],['extra','fx fx-extra'],['aura','fx fx-aura'],['plat','fx fx-plat']].forEach(([k,c])=>{const e=Q.crear(nu[k],c,{urgente:b.classList.contains('on')});if(e)b.insertBefore(e,first);});
  const burst=Q.una(nu.burst,'fx fx-burst'),ring=Q.una(nu.ring,'fx fx-ring');
  [ring,burst].forEach(e=>{if(e)b.appendChild(e);});
  const lanzar=()=>{[burst,ring].forEach(e=>{if(!e)return;if(e.dataset.seq)Q.otra(e);e.classList.remove('go');void e.offsetWidth;e.classList.add('go');});};
  let was=b.classList.contains('on');
  new MutationObserver(()=>{const on=b.classList.contains('on');if(on&&!was)lanzar();was=on;}).observe(b,{attributes:true,attributeFilter:['class']});
  b.addEventListener('click',lanzar);   /* también al volver a tocar al ya elegido */
});
const top=root.querySelector('.m26-top'),kick=top&&top.querySelector('.m26-kick');
if(top){mk('efectos/particulas.webp','m26-spark',top,top.firstChild);
  if(kick){const o=mk('identidad/divisor.webp','m26-orn',top);top.insertBefore(o,kick);}}
})();
