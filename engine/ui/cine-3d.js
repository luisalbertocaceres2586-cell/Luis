/* Cine 3D: luces, sombras, textura y profundidad en la intro (#n26) y el menú (#m26). ?fx=0 lo apaga. */
(()=>{'use strict';
if(/[?&]fx=0/.test(location.search))return;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const low=(navigator.deviceMemory||4)<=2||(navigator.hardwareConcurrency||4)<=2;
const grain='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><filter id="n"><feTurbulence baseFrequency=".8" numOctaves="3" stitchTiles="stitch"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>');
const css=document.createElement('style');
css.textContent=`.c3d{position:fixed;inset:0;width:100%;height:100%;pointer-events:none}
canvas.c3d{z-index:40;mix-blend-mode:screen}
.c3d-v{z-index:39;background:radial-gradient(ellipse at 50% 45%,transparent 52%,rgba(4,2,20,.6))}
.c3d-g{z-index:41;opacity:.08;mix-blend-mode:overlay;background:url("${grain}")}
#n26cv{scale:1.05;translate:calc(var(--px,0)*-14px) calc(var(--py,0)*-9px)}
.nxl,.m26-hero.on{perspective:800px}
.nxl img{rotate:y calc(var(--px,0)*13deg);filter:drop-shadow(0 6px 0 rgba(20,8,60,.85)) drop-shadow(0 18px 22px rgba(0,0,0,.6))}
.m26-hero.on img{rotate:y calc(var(--px,0)*10deg)}`+(low?'':`
.m26-hero.on{filter:drop-shadow(-5px 0 12px rgba(60,210,255,.5)) drop-shadow(5px 0 12px rgba(255,70,170,.45)) drop-shadow(0 22px 16px rgba(0,0,0,.6))}`);
document.head.append(css);

let tx=0,ty=0,px=0,py=0,last=0,moved=-1e9;
const aim=(x,y)=>{tx=Math.max(-1,Math.min(1,x));ty=Math.max(-1,Math.min(1,y));moved=performance.now();};
addEventListener('pointermove',e=>aim(e.clientX/innerWidth*2-1,e.clientY/innerHeight*2-1),{passive:true});
addEventListener('deviceorientation',e=>{if(e.gamma!=null)aim(e.gamma/30,(e.beta-45)/45);},{passive:true});

const parts=Array.from({length:low?18:46},(_,i)=>({x:Math.random(),y:Math.random(),z:.35+Math.random()*1.3,p:Math.random()*6.3,ember:i%4===0}));
const layers={};
function attach(){for(const id of ['n26','m26']){
  const root=document.getElementById(id),l=layers[id];
  if(!root||(l&&l.root===root&&l.cv.isConnected))continue;
  const v=document.createElement('div'),cv=document.createElement('canvas'),g=document.createElement('div');
  v.className='c3d c3d-v';cv.className='c3d';g.className='c3d c3d-g';root.append(v,cv,g);
  layers[id]={root,cv,x:cv.getContext('2d')};
}}
const glow=(c,x,y,r,col)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);};

function draw(l,t){
  const {root,cv,x:c}=l,s=getComputedStyle(root);
  if(!root.getClientRects().length||s.visibility==='hidden'||+s.opacity<.05)return;
  root.style.setProperty('--px',px.toFixed(3));root.style.setProperty('--py',py.toFixed(3));
  const W=cv.clientWidth,H=cv.clientHeight,d=low?.75:Math.min(devicePixelRatio,1.5);
  if(cv.width!==Math.round(W*d)||cv.height!==Math.round(H*d)){cv.width=Math.round(W*d);cv.height=Math.round(H*d);}
  c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,W,H);c.globalCompositeOperation='lighter';
  /* rayos de luna */
  for(let i=0;i<5;i++){
    const a=1.75+i*.2+Math.sin(t*.25+i*2)*.05,R=Math.hypot(W,H),ox=W*.82-px*30,oy=-40;
    const g=c.createRadialGradient(ox,oy,0,ox,oy,R);
    g.addColorStop(0,`rgba(150,190,255,${.11+.05*Math.sin(t*.7+i)})`);g.addColorStop(1,'transparent');
    c.fillStyle=g;c.beginPath();c.moveTo(ox,oy);c.arc(ox,oy,R,a,a+.075);c.fill();
  }
  /* luces de color */
  glow(c,W*(.08+px*.03),H*.78,W*.34,'rgba(255,50,150,.15)');
  glow(c,W*(.92+px*.03),H*.6,W*.34,'rgba(30,190,255,.14)');
  glow(c,W*(px+1)/2,H*(py+1)/2,170,'rgba(255,200,120,.10)');
  /* pedestal 3D: solo la mitad delantera, para que rodee al personaje */
  const hero=root.querySelector('.m26-hero.on');
  if(hero){
    const h=hero.getBoundingClientRect(),o=cv.getBoundingClientRect();
    const cx=h.left-o.left+h.width/2,cy=h.bottom-o.top-h.height*.07,r=h.width*.42;
    glow(c,cx,cy,r*1.1,'rgba(120,90,255,.20)');
    [[1,'#35e0ff',3],[1.16,'#ffd45a',1.5],[.82,'#ff5fb4',1.5]].forEach(([k,col,w])=>{
      c.strokeStyle=col;c.lineWidth=w;c.shadowColor=col;c.shadowBlur=14;
      c.beginPath();c.ellipse(cx,cy,r*k,r*k*.23,0,.05,Math.PI-.05);c.stroke();});
    c.fillStyle='#fff';
    for(let i=0;i<20;i++){const a=(i/20*6.283+t*.5)%6.283;if(a<3.14)c.fillRect(cx+Math.cos(a)*r-1.5,cy+Math.sin(a)*r*.23-1.5,3,3);}
    c.shadowBlur=0;
  }
  /* pétalos y brasas con profundidad */
  for(const p of parts){
    const u=((p.y+(p.ember?-1:1)*t*.025*p.z)%1+1)%1;
    const X=((p.x+Math.sin(t*.4+p.p)*.03)*W)-px*28*p.z,Y=u*(H+40)-20-py*16*p.z;
    if(p.ember){glow(c,X,Y,5*p.z,'rgba(255,170,60,.85)');continue;}
    if(p.z>1.45){glow(c,X,Y,18*p.z,'rgba(255,130,200,.28)');continue;}
    c.save();c.translate(X,Y);c.rotate(t*.8+p.p);c.scale(1,Math.cos(t*2+p.p));
    c.fillStyle=`rgba(255,150,205,${.28+p.z*.3})`;c.beginPath();c.ellipse(0,0,7*p.z,4*p.z,0,0,6.3);c.fill();c.restore();
  }
}
function loop(ms){
  requestAnimationFrame(loop);
  if(ms-last<32||document.hidden)return;last=ms;
  const t=calm?0:ms/1000;
  if(ms-moved>3000){tx=Math.sin(t*.4)*.45;ty=Math.cos(t*.3)*.25;}
  if(!calm){px+=(tx-px)*.08;py+=(ty-py)*.08;}
  for(const k in layers)if(layers[k].cv.isConnected)draw(layers[k],t);
}
attach();setInterval(attach,600);requestAnimationFrame(loop);
})();
