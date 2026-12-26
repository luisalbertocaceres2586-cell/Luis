/* Luz ambiental en GLSL para menú y mundos: rayos de luna, resplandor y luciérnagas.
   Baja resolución, 30 fps, se pausa al jugar y se apaga sola con «menos movimiento», sin WebGL o en equipos lentos. */
(function(){
'use strict';
if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
const cv=document.createElement('canvas');cv.id='njLuz';cv.setAttribute('aria-hidden','true');
const gl=cv.getContext('webgl',{alpha:false,antialias:false,depth:false,powerPreference:'low-power'});
if(!gl)return;
const FS=`precision mediump float;uniform vec2 r;uniform float t;
float h(float n){return fract(sin(n)*43758.5453);}
void main(){vec2 p=gl_FragCoord.xy/r;float a=r.x/r.y;vec2 d=(p-vec2(.82,1.08))*vec2(a,1.);
float g=atan(d.y,d.x),l=length(d);
float ray=pow(.5+.5*sin(g*17.+t*.25),3.)*(.5+.5*sin(g*29.-t*.18));
vec3 c=vec3(.30,.40,.85)*ray*smoothstep(1.5,.1,l)*.20+vec3(.45,.35,.75)*exp(-l*3.)*.22;
for(int i=0;i<12;i++){float n=float(i);vec2 q=vec2(h(n)+.03*sin(t*.6+n),fract(h(n+7.)+t*(.012+.014*h(n+3.))));
float k=length((p-q)*vec2(a,1.));c+=vec3(1.,.72,.32)*(.0016/(k+.004))*.35*(.6+.4*sin(t*2.+n*3.))*smoothstep(.12,0.,k);}
gl_FragColor=vec4(c,1.);}`;
function sh(tp,src){const s=gl.createShader(tp);gl.shaderSource(s,src);gl.compileShader(s);return s;}
const pr=gl.createProgram();
gl.attachShader(pr,sh(gl.VERTEX_SHADER,'attribute vec2 v;void main(){gl_Position=vec4(v,0.,1.);}'));
gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);
if(!gl.getProgramParameter(pr,gl.LINK_STATUS))return;
gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
const R=gl.getUniformLocation(pr,'r'),T=gl.getUniformLocation(pr,'t');
cv.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:1900;mix-blend-mode:screen;display:none';
let prev=0,lentos=0,id=0,vis=false;
/* solo sobre el menú principal o el selector de mundos, nunca sobre una partida ni la intro */
function enMenu(){if(document.getElementById('n26'))return false;
  const s=document.getElementById('S0');if(s&&s.classList.contains('on'))return true;
  const m=document.querySelector('.mw-pro');return !!(m&&m.getClientRects().length);}
function cuadro(ms){id=requestAnimationFrame(cuadro);if(!vis||ms-prev<32)return;
  if(prev&&ms-prev>70&&ms-prev<300){if(++lentos>60){parar();return;}}
  prev=ms;const w=Math.max(1,innerWidth/3|0),h=Math.max(1,innerHeight/3|0);
  if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;gl.viewport(0,0,w,h);}
  gl.uniform2f(R,w,h);gl.uniform1f(T,ms/1000);gl.drawArrays(gl.TRIANGLES,0,3);}
const reloj=setInterval(()=>{const v=!document.hidden&&enMenu();if(v!==vis){vis=v;prev=0;cv.style.display=v?'block':'none';}},400);
function parar(){cancelAnimationFrame(id);clearInterval(reloj);cv.remove();}
cv.addEventListener('webglcontextlost',parar);
document.body.appendChild(cv);id=requestAnimationFrame(cuadro);
})();
