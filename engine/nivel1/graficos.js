/* Pase gráfico del Nivel 1 (WebGL): se aplica al mundo ya dibujado y antes del marcador. No toca jugabilidad.
 * Ruido fBm, normales y rugosidad en el suelo mojado, reflejo en los charcos, oclusión y sombra suave de contacto,
 * niebla y rayos, desenfoque al correr, resplandor y tono ACES. ?gfx=0 lo apaga; en equipos lentos se apaga solo. */
(function () {
  'use strict';
  let falla = /[?&]gfx=0/.test(location.search), gl, lienzo, chico, gc, U = {}, camAnt = null, vel = 0, n = 0, medio = 0;
  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x,-p.y)*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const FS = `precision mediump float;varying vec2 v;uniform sampler2D A,B;uniform float t,cam,vel,osc;uniform vec3 E[8];
  float h(vec2 p){return fract(sin(dot(mod(p,289.),vec2(12.9898,78.233)))*43758.5453);}
  float ru(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*ru(p);p*=2.03;a*=.5;}return s;}
  float luz(vec3 c){return dot(c,vec3(.299,.587,.114));}
  vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
  void main(){
    vec2 px=v*vec2(1280.,720.),mu=vec2(px.x+cam,px.y);
    vec3 c=texture2D(A,v).rgb;
    float borde=abs(v.x-.5)*2.,mb=vel*smoothstep(.55,1.,borde)*.012;           // desenfoque de movimiento
    if(mb>.0004){for(int i=1;i<5;i++)c+=texture2D(A,v+vec2(mb*(float(i)/4.-.5),0.)).rgb;c/=5.;}
    float suelo=smoothstep(556.,566.,px.y)*(1.-smoothstep(640.,700.,px.y));
    if(suelo>0.){
      float l=luz(c),dx=luz(texture2D(A,v+vec2(2./1280.,0.)).rgb)-l,dy=luz(texture2D(A,v+vec2(0.,2./720.)).rgb)-l;
      vec3 N=normalize(vec3(-dx*3.,-dy*3.,1.)),L=normalize(vec3(.5,-.6,.62));     // mapa de normales
      float mojado=smoothstep(.56,.66,fbm(mu*vec2(.012,.05))),rug=mix(.85,.15,mojado);   // rugosidad
      c*=1.+(dot(N,L)-L.z)*.55*suelo;
      if(mojado>0.){                                                                // reflejo planar en el charco
        float ola=(ru(mu*vec2(.05,.3)+t*1.6)-.5)*.006,fr=1.-smoothstep(560.,650.,px.y);
        vec3 r=texture2D(A,vec2(v.x+ola,(1120.-px.y)/720.)).rgb;
        c=mix(c,c*.6+r*.55,mojado*suelo*(.35+.4*fr));
      }
      c+=vec3(1.,.9,.75)*pow(max(dot(N,normalize(L+vec3(0,0,1))),0.),mix(60.,8.,rug))*(1.-rug)*.35*suelo*mojado;
    }
    for(int i=0;i<8;i++){vec3 e=E[i];if(e.z<=0.)continue;                           // oclusión de contacto y sombra suave
      vec2 d=(px-e.xy)/vec2(34.*e.z,9.*e.z),s=(px-e.xy-vec2(-30.,3.))/vec2(62.*e.z,11.*e.z);
      c*=1.-.34*exp(-dot(d,d))-.16*exp(-dot(s,s));}
    c*=1.-.14*exp(-pow((px.y-566.)/9.,2.));
    float banda=exp(-pow((px.y-470.)/95.,2.)),nie=fbm(vec2(mu.x*.004-t*.04,px.y*.012));   // niebla volumétrica
    c=mix(c,mix(vec3(.93,.83,.86),vec3(.45,.4,.7),osc),banda*smoothstep(.35,.8,nie)*.26);
    vec2 sol=vec2(.16,.04),paso=(sol-v)/10.,q=v;float ry=0.,p=1.;                      // rayos desde el sol
    for(int i=0;i<10;i++){q+=paso;ry+=max(luz(texture2D(B,q).rgb)-.82,0.)*p;p*=.88;}
    c+=vec3(1.,.82,.55)*ry*.05*(1.-smoothstep(.55,.8,v.y))*(1.-osc);
    vec3 bl=vec3(0.);                                                                  // resplandor en dos tamaños
    for(int i=0;i<8;i++){float a=float(i)*.785;vec2 o=vec2(cos(a),sin(a)*1.78);
      bl+=max(texture2D(B,v+o*.006).rgb-.84,0.)+max(texture2D(B,v+o*.016).rgb-.84,0.)*.6;}
    c+=bl*.07;
    vec3 lin=c*c;c=mix(c,sqrt(aces(lin*.92)),.5);                                     // ACES
    float g=luz(c);c=mix(vec3(g),c,1.08)*mix(vec3(.96,.98,1.07),vec3(1.05,1.01,.95),smoothstep(.2,.8,g));
    c+=(h(px+fract(t)*97.)-.5)*.018;
    gl_FragColor=vec4(c,1.);}`;
  function iniciar() {
    lienzo = document.createElement('canvas'); lienzo.width = 1280; lienzo.height = 720;
    gl = lienzo.getContext('webgl', { antialias: false, alpha: false }); if (!gl) throw new Error('sin WebGL');
    lienzo.addEventListener('webglcontextlost', () => { falla = true; });
    const pr = gl.createProgram();
    [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(([tipo, src]) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(pr, s); });
    gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    for (const k of ['A', 'B', 't', 'cam', 'vel', 'osc', 'E']) U[k] = gl.getUniformLocation(pr, k);
    [0, 1].forEach(i => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      for (const [p, val] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, p, val); });
    gl.uniform1i(U.A, 0); gl.uniform1i(U.B, 1);
    chico = document.createElement('canvas'); chico.width = 256; chico.height = 144; gc = chico.getContext('2d');
  }
  function subir(i, src) { gl.activeTexture(gl.TEXTURE0 + i); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src); }
  function post(cx, S, W, H) {
    if (falla) return false;
    try {
      if (!gl) iniciar();
      const t0 = performance.now(), d = camAnt == null ? 0 : Math.abs(S.cam - camAnt); camAnt = S.cam;
      vel += ((d > 60 ? 0 : Math.min(d / 9, 1)) - vel) * .2;   // un salto de cámara no cuenta como velocidad
      gc.drawImage(cx.canvas, 0, 0, 256, 144); subir(0, cx.canvas); subir(1, chico);
      const E = new Float32Array(24); let k = 0;
      [S.h].concat((S.enemigos || []).filter(e => e.vivo !== false && Math.abs(e.x - S.cam - W / 2) < W / 2)).slice(0, 8)
        .forEach(o => { if (o && o.y > 500 && o.y < 580) { E[k++] = o.x - S.cam; E[k++] = o.y + 2; E[k++] = 1; } });
      gl.uniform3fv(U.E, E); gl.uniform1f(U.t, S.t % 600); gl.uniform1f(U.cam, S.cam); gl.uniform1f(U.vel, vel); gl.uniform1f(U.osc, Math.min(1, S.osc || 0));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      cx.save(); cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(lienzo, 0, 0, cx.canvas.width, cx.canvas.height); cx.restore();
      if (++n > 30) { medio += (performance.now() - t0 - medio) / Math.min(n - 30, 90); if (n > 150 && medio > 12) falla = true; }
      return true;
    } catch (e) { console.warn('[graficos]', e.message); falla = true; return false; }
  }
  window.N1gfx = { post, estado: () => ({ activo: !falla && !!gl, ms: +medio.toFixed(1) }) };
})();
