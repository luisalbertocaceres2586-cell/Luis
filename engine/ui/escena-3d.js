/* Cinemática 3D (CSS 3D, sin librerías) del mundo «Sombras del Bambú».
   La cámara es {x,y,z: punto que mira, d: distancia, p: inclinación, g: giro}. */
(function(){
'use strict';
const A='assets/nivel1/',D=A+'decorado/',X=A+'decorado_extra/';
const css=`#esc .e3{position:absolute;inset:0;overflow:hidden;perspective-origin:50% 50%;background:linear-gradient(#0d1b4a,#3d6ea8 55%,#9fd3c0);transition:filter 1.2s}
#esc.gris .e3{background:linear-gradient(#07080f,#2a2d3a 55%,#555a66)}
#esc.gris .e3 .o:not(.pj),#esc.gris .e3 .luna{filter:grayscale(.95) brightness(.55)!important}
#esc .e3 img.pj{filter:drop-shadow(0 0 14px #fff7)}
#esc .e3 .mundo,#esc .e3 .mundo *{transform-style:preserve-3d}#esc .e3 .mundo{position:absolute;left:50%;top:50%}
#esc .e3 .o{position:absolute;left:0;top:0;transform-origin:50% 100%;pointer-events:none}
#esc .e3 img.o{bottom:auto;right:auto;max-width:none;filter:none;transition:opacity .6s}
#esc .e3 .suelo{width:5000px;height:3400px;transform-origin:50% 50%;background:radial-gradient(ellipse 12% 60% at 50% 55%,#b9a77a 0 40%,#b9a77a00 100%),repeating-radial-gradient(circle at 30% 40%,#2f6b3a 0 30px,#3d8246 30px 70px)}
#esc .e3 .niebla{width:4200px;height:260px;background:linear-gradient(#cfe9ff00,#cfe9ff66,#cfe9ff00)}
#esc .e3 .luna{position:absolute;right:14%;top:12%;width:14vmin;height:14vmin;border-radius:50%;background:#fff6cf;box-shadow:0 0 60px 20px #fff2b455}
#esc .e3 i.o{width:14px;height:9px;border-radius:80% 0;background:#b6e86a;animation:cae 6s linear infinite}
@keyframes cae{from{translate:0 -120px;rotate:0deg}to{translate:140px 420px;rotate:540deg}}
#esc .e3::after{content:'';position:absolute;inset:0;box-shadow:inset 0 0 18vmin 6vmin #000a}
#esc.flash .e3::before{content:'';position:absolute;inset:0;z-index:2;background:#fff;animation:fl 1.1s forwards}@keyframes fl{0%{opacity:0}35%{opacity:.95}100%{opacity:0}}
#esc.temblor .e3{animation:tb .5s 2}@keyframes tb{25%{translate:-12px 5px}50%{translate:10px -6px}75%{translate:-6px 2px}}
@media (prefers-reduced-motion:reduce){#esc .e3 i{display:none}#esc.temblor .e3{animation:none}}`;
const cam=(x,y,z,d,p,g)=>({x,y,z,d,p,g});
/* [desde, hasta, segundos, clases, quién, texto, villano] */
/** @type {any[]} */
const TOMAS=[
 [cam(0,500,-600,1100,-28,0),cam(0,230,-400,500,-6,0),4,'','','En el Bosque de Bambú, las tablas brillaban en paz…',0],
 [cam(0,170,100,250,-3,0),cam(0,170,-550,0,0,0),3.6,'','','Cada farol guardaba un resultado.',0],
 [cam(-520,160,-350,100,-2,16),cam(460,160,-350,100,-2,-16),3,'','','',0],
 [cam(0,200,-500,400,4,0),cam(0,240,-520,-120,9,0),3.6,'gris v temblor','Rey del Caos','¡El bosque y sus tablas son míos!','02_rie_colmillos'],
 [cam(150,230,-520,-330,6,-24),cam(150,230,-520,-380,3,22),3,'gris v','','','06_invoca_brazos_arriba'],
 [cam(0,220,-500,200,-4,10),cam(0,380,-500,900,-20,-6),3,'gris v temblor','','Y el bosque perdió su color.','06_invoca_brazos_arriba'],
 [cam(-210,190,0,-200,0,18),cam(-210,205,0,-400,2,6),3.6,'gris v ch','@','Los recuperaré, paso a paso.','03_senala'],
 [cam(-120,210,-150,0,-5,-14),cam(-30,210,-350,-60,-3,-8),3,'gris v ch','','','03_senala'],
 [cam(-30,190,-250,250,-4,-20),cam(-30,190,-250,150,-2,20),3.2,'gris v ch','Rey del Caos','¡Atrápame si puedes, ninja!','02_rie_colmillos'],
 [cam(0,180,-300,200,-2,0),cam(0,180,-900,-420,0,0),2.6,'ch flash','@','¡Allá voy!','07_asustado']];
function crear(caja,heroe,villano){
  if(!document.getElementById('e3css')){const s=document.createElement('style');s.id='e3css';s.textContent=css;document.head.appendChild(s);}
  const e=document.createElement('div');e.className='e3';e.innerHTML='<div class="luna"></div><div class="mundo"></div>';caja.prepend(e);
  const m=e.querySelector('.mundo'),carteles=[];
  /* coloca un objeto: x a la derecha, y sobre el suelo, z hacia la cámara; (w,h) para anclar la base */
  const pon=(el,x,y,z,w,h,extra)=>{el.classList.add('o');el.style.width=w+'px';if(h)el.style.height=h+'px';
    el.dataset.t=`translate3d(${x-w/2}px,${-y-(h||w)}px,${z}px)`;el.style.transform=el.dataset.t+(extra||'');m.appendChild(el);return el;};
  const img=(src,x,z,w,h,y,borroso)=>{const i=new Image();i.src=src;i.alt='';i.style.objectFit='contain';i.style.objectPosition='bottom';if(borroso)i.style.filter=`blur(${borroso}px)`;return pon(i,x,y||0,z,w,h);};
  const capa=(src,z,h,blur,op)=>{const d=document.createElement('div');d.style.cssText=`background:url(${src}) repeat-x bottom/auto 100%;filter:blur(${blur}px);opacity:${op}`;pon(d,0,0,z,5200,h);};
  const s=document.createElement('div');s.className='suelo';pon(s,0,-1700,-1000,5000,3400,' rotateX(90deg)');
  capa(A+'diorama/lejos_a.webp',-2000,1100,3,.55);capa(A+'diorama/lejos_b.webp',-1550,950,1.5,.75);capa(A+'diorama/medio_a.webp',-1100,850,0,1);
  [-1350,-800,-300].forEach(z=>{const n=document.createElement('div');n.className='niebla';pon(n,0,-60,z,4200,260);});
  img(D+'torii_activo.webp',0,-800,520,520);
  [[-330,-150],[330,-150],[-330,-520],[330,-520]].forEach(([x,z])=>img(D+'toro_piedra.webp',x,z,130,200));
  img(D+'estatua_kitsune.webp',-520,-600,170,230);img(D+'estatua_kitsune.webp',520,-600,170,230);
  img(X+'cerezo_sakura.webp',-780,-850,480,480);img(X+'cerezo_sakura.webp',800,-700,430,430);
  img(X+'rocas_musgo.webp',560,-200,240,180);img(X+'helechos_luciernagas.webp',-540,-100,240,200);
  img(X+'farolitos_cuerda.webp',-230,-620,260,190,330);img(X+'farolitos_cuerda.webp',230,-620,260,190,330);
  [[-700,-300],[700,-350],[-900,-600],[940,-900],[-620,-1000],[640,-1050]].forEach(([x,z])=>img(D+'bambu_roca.webp',x,z,300,640));
  img(D+'bambu_primer_plano.webp',-620,320,240,760,-40,5);img(D+'bambu_primer_plano.webp',650,260,240,760,-40,5);
  const v=img(villano('02_rie_colmillos'),150,-520,300,330),h=img(heroe('03_senala'),-210,0,200,250);carteles.push(v,h);v.classList.add('pj');h.classList.add('pj');
  for(let k=0;k<34;k++){const p=document.createElement('i');p.style.animationDelay=(-k*.53)+'s';pon(p,(k*397%1500)-750,120+(k*89%380),200-(k*211%1200),14,9);}
  let raf=0;const quieto=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const pintar=c=>{const k=Math.max(innerHeight/620,Math.min(innerWidth/900,innerHeight/420));e.style.perspective=900*k+'px';
    m.style.transform=`scale3d(${k},${k},${k}) translateZ(${-c.d}px) rotateX(${c.p}deg) rotateY(${c.g}deg) translate3d(${-c.x}px,${c.y}px,${-c.z}px)`;
    carteles.forEach(el=>{el.style.transform=`${el.dataset.t} rotateY(${-c.g}deg)`;});};
  return{
    toma(i){const[a,b,seg,clases,,,pose]=TOMAS[i];cancelAnimationFrame(raf);
      v.style.opacity=/\bv\b/.test(clases)?1:0;h.style.opacity=/\bch\b/.test(clases)?1:0;if(pose)v.src=villano(pose);
      let t0=0;const paso=t=>{if(!e.isConnected)return;t0=t0||t;const u=Math.min(1,(t-t0)/(seg*1300)),s=u*u*(3-2*u),c={};
        for(const q in a)c[q]=a[q]+(b[q]-a[q])*s;pintar(c);if(u<1)raf=requestAnimationFrame(paso);};
      if(quieto)pintar(b);else{pintar(a);raf=requestAnimationFrame(paso);}}
  };
}
window.Escena3D={crear,pasos:nombre=>TOMAS.map(t=>[t[3],t[4]==='@'?nombre:t[4],t[5],t[2]*1000])};
})();
