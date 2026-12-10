/* Asigna a cada botón del dock su icono premium según su etiqueta y mantiene el estado "silenciado" del botón de sonido. */
(function(){
'use strict';
const P='assets/intro-2026/';
const MAP={Ranking:['interfaz/icono_trofeo','trofeo'],Logros:['interfaz/icono_medalla','medalla'],Reporte:['interfaz/icono_rayo','rayo'],
  Sonido:['iconos/icono_sonido','sonido'],'Créditos':['interfaz/icono_corazon','corazon'],Historia:['interfaz/icono_pergamino','pergamino'],Cuenta:['iconos/icono_jugador','jugador'],Progreso:['interfaz/icono_fuego','fuego']};
function marcar(i){
  const b=i.closest('.m26-d'),l=b&&b.querySelector('.m26-l');if(!l)return;
  const m=MAP[(l.textContent||'').trim()];if(!m)return;
  if(i.dataset.ic===m[1]){estado(i);return;}
  if(i.dataset.icp===m[1])return;                       /* ya se está pidiendo (o falló: se queda el emoji, sin reintentar) */
  i.dataset.icp=m[1];
  /* El emoji sigue visible hasta que la imagen haya llegado; antes el botón quedaba vacío mientras bajaba (conexión lenta). */
  const inc=window.ICONOS_26&&window.ICONOS_26[m[1]];
  if(inc){   /* incrustado: ya está en memoria, se asigna al instante (sin esperar onload) */
    i.dataset.ic=m[1];i.style.setProperty('--ic','url("'+inc+'")');
    if(!i.__mo){i.__mo=1;new MutationObserver(()=>estado(i)).observe(i,{childList:true,characterData:true,subtree:true});}
    estado(i);return;}
  const url=new URL(P+m[0]+'.webp',document.baseURI).href,im=new Image();   /* data URI incrustado (iconos-datos.js): sin descarga; si falta, el archivo */   /* ruta absoluta: dentro de una variable CSS se resolvería desde la hoja de estilos */
  im.onload=()=>{if(i.dataset.icp!==m[1])return;i.dataset.ic=m[1];i.style.setProperty('--ic','url("'+url+'")');
    if(!i.__mo){i.__mo=1;new MutationObserver(()=>estado(i)).observe(i,{childList:true,characterData:true,subtree:true});}
    estado(i);};
  im.src=url;
}
function estado(i){if(i.dataset.ic==='sonido')i.dataset.mute=/🔇/.test(i.textContent)?'1':'0';}
function todo(){document.querySelectorAll('#m26 .m26-d .m26-i').forEach(marcar);}
todo();
/* el menú puede armarse después de este script: se vigila el documento (con rAF para no gastar de más) */
let pend=0;new MutationObserver(()=>{if(pend)return;pend=requestAnimationFrame(()=>{pend=0;todo();});}).observe(document.body,{childList:true,subtree:true});
})();
