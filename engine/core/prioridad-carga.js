/* Prioridad de carga — la intro y el título bajan primero; los cientos de sprites del juego bajan después.
   Antes el navegador pedía ~800 imágenes de golpe (27 MB) y la página se quedaba congelada.
   · Las imágenes que el juego crea desde scripts esperan a que la intro esté lista (o 12 s como máximo) y se sueltan en tandas pequeñas.
   · Las de la intro, el logo y la portada no esperan.  · PrioridadCarga.liberar() las suelta todas de inmediato.
   · ?carga=0 desactiva este mecanismo.  Nada se cancela: solo cambia el orden en que se piden. */
(function(){'use strict';
var P=window.HTMLImageElement&&HTMLImageElement.prototype,d=P&&Object.getOwnPropertyDescriptor(P,'src');
if(!d||!d.set||/[?&]carga=0/.test(location.search))return;
var URG=/assets\/(intro-2026|logo-ninja-x|intro-premium|ui-2026\/(menu|iconos|selector|intro))\/|f6bc290b80|ui\/select\/(sakura|antarez)_3|floating_islands_sakura|villain\/portrait|explosion_magia_a|fx_grieta_cielo_magia|sakura_run_01|antarez_run_01|\.svg|^data:|^blob:/;
var cola=[],activo=true,timer=0,PO='fetchPriority' in P,DEMORA=1500;   /* al terminar la intro el menú pide sus imágenes primero; el resto espera 1,5 s */
function soltar(el){var v=el.__ps;if(v===undefined)return;el.__ps=undefined;try{d.set.call(el,v);}catch(e){}}
var LOTE=4;
function tanda(){timer=0;var n=0;while(cola.length&&n++<LOTE)soltar(cola.shift());if(cola.length)timer=setTimeout(tanda,LOTE>4?40:60);}
/* todo=true (el jugador tocó la pantalla): antes se soltaban TODAS de golpe (~800 peticiones + decodificación = juego congelado).
   Ahora se aceleran las tandas (12 cada 40 ms) y el juego sigue respondiendo. Sin toque, la primera tanda espera DEMORA para que el menú vaya primero. */
function liberar(todo){activo=false;if(todo){LOTE=12;if(timer){clearTimeout(timer);timer=0;}}if(!timer&&cola.length)timer=setTimeout(tanda,todo?0:DEMORA);}
Object.defineProperty(P,'src',{configurable:true,enumerable:d.enumerable,
 get:function(){if(this.__ps!==undefined){try{return new URL(this.__ps,location.href).href;}catch(e){return this.__ps;}}return d.get.call(this);},
 set:function(v){var s=String(v),u=this.__urg||URG.test(s);
  if(PO&&!u){try{this.fetchPriority='low';}catch(e){}}
  if(activo&&!u&&s){if(this.__ps===undefined)cola.push(this);this.__ps=v;return;}
  this.__ps=undefined;d.set.call(this,v);}});
/* urgente(img): marca una imagen que el jugador ve YA (menú, iconos): no espera en la cola y se pide con prioridad alta */
function urgente(im){try{im.__urg=1;if(PO)im.fetchPriority='high';}catch(e){}return im;}
window.PrioridadCarga={liberar:liberar,urgente:urgente,pendientes:function(){return cola.length;}};
setTimeout(function(){liberar(false);},12000);
addEventListener('introdone',function(){liberar(false);});
addEventListener('pointerdown',function(){if(!activo&&cola.length)liberar(true);},true);
})();
