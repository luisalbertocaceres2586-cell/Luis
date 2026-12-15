/* Pruebas de la capa de extras del Nivel 2 (engine/nivel2/extras.js): gemas, reto relámpago de múltiplos, meteoros, bombas,
   poderes nuevos (estrella ×2, rayo, gato, orbe) y que todo respete la zona de respuesta. Simula el juego con un lienzo falso.
   Uso: node tests/nivel2-extras.test.js */
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const root=path.join(__dirname,'..');
let pasadas=0;const ok=(n,f)=>{try{f();pasadas++;console.log('  ✓ '+n);}catch(e){console.log('  ✗ '+n+'\n    '+(e.stack||e).split('\n').slice(0,4).join('\n    '));process.exitCode=1;}};
const Extras=require(path.join(root,'engine/nivel2/extras.js'));

function entorno(conExtras,semilla){
  const ctx={console,Math:Object.create(Math),setTimeout:()=>0,clearTimeout(){},performance:{now:()=>0}};
  let sem=semilla||777;ctx.Math.random=()=>{sem=(sem*1664525+1013904223)%4294967296;return sem/4294967296;};
  ctx.window=ctx;ctx.location={search:'',href:''};ctx.matchMedia=()=>({matches:false});
  const mem={};ctx.localStorage={getItem:k=>k in mem?mem[k]:null,setItem:(k,v)=>{mem[k]=String(v);},removeItem:k=>{delete mem[k];}};
  const grad={addColorStop(){}};
  const lienzo=new Proxy({},{get:(t,p)=>p==='createLinearGradient'||p==='createRadialGradient'?()=>grad:(p in t?t[p]:()=>{}),set:(t,p,v)=>{t[p]=v;return true;}});
  const el=()=>{const e={style:{},children:[],appendChild(c){e.children.push(c);return c;},remove(){},addEventListener(){},removeEventListener(){},querySelector:()=>el(),querySelectorAll:()=>[],getBoundingClientRect:()=>({left:0,top:0,width:960,height:540}),getContext:()=>lienzo,set innerHTML(v){},set textContent(v){},click(){}};return e;};
  ctx.document={createElement:el,body:el(),addEventListener(){},removeEventListener(){},hidden:false};
  ctx.addEventListener=()=>{};ctx.removeEventListener=()=>{};
  ctx.Image=class{constructor(){this.complete=true;this.naturalWidth=100;this.naturalHeight=100;}set src(v){this._s=v;}get src(){return this._s;}};
  let cb=null;ctx.requestAnimationFrame=f=>{cb=f;return 1;};ctx.cancelAnimationFrame=()=>{cb=null;};ctx.AudioContext=undefined;ctx.ontouchstart=undefined;
  vm.createContext(ctx);
  ['assets/nivel2/manifest.js','engine/core/fisica-visual.js'].concat(conExtras?['engine/nivel2/extras.js']:[],['engine/nivel2/surf.js']).forEach(f=>vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),ctx));
  let ts=0;return{ctx,frame:()=>{ts+=33;const f=cb;if(f)f(ts);},S:()=>ctx.__n2()};
}
const nuevo=(o,conExtras,semilla)=>{const E=entorno(conExtras!==false,semilla);E.ctx.Nivel2.iniciar(Object.assign({debug:true,modo:'ruta',heroe:'sakura',dificultad:'tranquilo'},o));return E;};
function jugar(E,max,hasta){let n=0;for(;n<max;n++){const S=E.S();if(S.est!=='play'&&n>5)break;
  if(S.fase==='puente'&&S.puente&&S.puente.est==='juega'&&n%4===0){const P=S.puente,i=P.bl.findIndex(b=>b.est==='normal'&&b.v===P.vals[P.paso]);if(i>=0)E.ctx.__n2puente(i);}
  const g=S.gates.find(g=>!g.res);if(g&&g.x-S.d<1800)S.lane=g.q.ops.indexOf(g.q.ans);if(n%23===0)S.inputs.salto=true;E.frame();if(hasta&&hasta(S))return n;}return n;}
const limpiar=S=>{S.obs=S.obs.filter(o=>o.x>S.d+2500);S.drops=[];S.pows=[];S.cofres=[];S.pads=[];S.balas=[];S.x.gemas=[];S.x.retos=[];S.buitre=null;S.proxB=1e9;};
const alSuelo=S=>{S.z=0;S.vz=0;S.saltoBuf=0;S.inputs.salto=false;};
const obs=(S,x,l,tipo,h,alto)=>{const o={x,l,tipo,v:0,h,alto,hit:false,cd:-1,cambio:false,amb:S.amb};S.obs.push(o);return o;};

console.log('Nivel 2 · extras');
ok('opcionesReto: 3 números distintos, exactamente 1 múltiplo de la tabla',()=>{
  for(const t of [4,5,6])for(let n=2;n<=10;n++)for(let k=0;k<20;k++){const o=Extras.opcionesReto(t,n);assert.strictEqual(o.length,3);assert.strictEqual(new Set(o).size,3,'repetidos '+o);
    assert.strictEqual(o.filter(v=>v%t===0).length,1,t+'×'+n+' → '+o);assert(o.includes(t*n));assert(o.every(v=>v>0));}
});
ok('cuenta() y progreso del cofre',()=>{assert.strictEqual(Extras.cuenta(5,4),'5, 10, 15, 20…');assert.strictEqual(Extras.cofreProgreso(23),3);});
ok('todas las imágenes que usa existen en el repositorio',()=>{
  Object.entries(Extras.RUTAS).forEach(([k,r])=>assert(fs.existsSync(path.join(root,r)),k+' → falta '+r));
});
ok('recorrido completo con extras: sin errores y se vence al jefe',()=>{const E=nuevo({});jugar(E,40000,S=>S.est==='gano');assert.strictEqual(E.S().est,'gano');assert(E.S().x.gTot>0,'no recogió gemas');});
ok('los 4 vehículos y 3 dificultades dibujan con extras',()=>{['alfombra','vagoneta','tabla'].forEach(v=>{const E=nuevo({vehiculo:v});jugar(E,1500);});['normal','reto'].forEach(d=>{const E=nuevo({dificultad:d});jugar(E,1500);});});
ok('sin el módulo el nivel se juega igual (capa opcional)',()=>{const E=nuevo({},false);jugar(E,1500);assert.strictEqual(E.S().x,undefined);});
ok('gemas, retos y poderes nuevos nunca caen en la zona de respuesta (800 px antes de la puerta)',()=>{
  const E=nuevo({});let n=0;jugar(E,12000,S=>{const L=S.x;L.gemas.concat(L.retos).concat(S.pows.filter(p=>p.tipo.startsWith('x_'))).forEach(p=>{const g=S.gates.filter(g=>g.x>p.x).sort((a,b)=>a.x-b.x)[0];if(g){n++;assert(g.x-p.x>=780,'a '+(g.x-p.x)+' px de la puerta');}});return false;});assert(n>0);});
ok('aparecen gemas, retos, meteoros y bombas en las partidas normales (6 semillas)',()=>{
  const vistos={gem:0,reto:0,met:0,bom:0,x:0};[11,222,3333,44,555,6666].forEach(sem=>{const E=nuevo({},true,sem);jugar(E,30000,S=>{if(S.x.gemas.length)vistos.gem=1;if(S.x.retos.length)vistos.reto=1;S.obs.forEach(o=>{if(o.tipo==='met')vistos.met=1;if(o.tipo==='bom')vistos.bom=1;});if(S.pows.some(p=>p.tipo.startsWith('x_')))vistos.x=1;return S.fase==='jefe';});});
  assert.deepStrictEqual(vistos,{gem:1,reto:1,met:1,bom:1,x:1},JSON.stringify(vistos));});
ok('meteoro: avisa, no golpea en el aire, deja un cráter que sí golpea y se puede saltar',()=>{
  const E=nuevo({});jugar(E,30);const S=E.S();limpiar(S);S.vidas=5;S.inv=0;const l=Math.round(S.ly);
  const m=obs(S,S.d+700,l,'met',26,70);S.lane=l;let impacto=-1;
  for(let i=0;i<400&&impacto<0;i++){alSuelo(S);E.frame();if(m.impacto)impacto=i;if(!m.impacto)assert.strictEqual(S.vidas,5,'golpeó antes del impacto');}
  assert(impacto>0,'el meteoro nunca cayó');assert.strictEqual(m.activo,true);
  // otro meteoro: se salta
  const E2=nuevo({});jugar(E2,30);const S2=E2.S();limpiar(S2);S2.vidas=5;S2.inv=0;const l2=Math.round(S2.ly);S2.lane=l2;const m2=obs(S2,S2.d+520,l2,'met',26,70);
  for(let i=0;i<300&&S2.d<m2.x+80;i++){if(m2.impacto&&m2.x-S2.d<95&&m2.x-S2.d>0&&S2.z===0)S2.inputs.salto=true;E2.frame();}
  assert.strictEqual(S2.vidas,5,'saltar el cráter debía evitar el daño');
  // un tercero: se choca
  const E3=nuevo({});jugar(E3,30);const S3=E3.S();limpiar(S3);S3.vidas=5;S3.inv=0;const l3=Math.round(S3.ly);S3.lane=l3;const m3=obs(S3,S3.d+520,l3,'met',26,70);
  for(let i=0;i<300&&S3.d<m3.x+80;i++){alSuelo(S3);S3.saltoBuf=0;E3.frame();}
  assert.strictEqual(S3.vidas,4,'el cráter debía quitar 1 corazón');});
ok('bomba: quita 1 corazón y explota; con RAYO se rompe sin daño y da puntos',()=>{
  const E=nuevo({});jugar(E,30);const S=E.S();limpiar(S);S.vidas=5;S.inv=0;const l=Math.round(S.ly);S.lane=l;const b=obs(S,S.d+300,l,'bom',34,80);
  for(let i=0;i<200&&S.d<b.x+60;i++){alSuelo(S);E.frame();}assert.strictEqual(S.vidas,4);assert.strictEqual(b.boom,true);
  const E2=nuevo({});jugar(E2,30);const S2=E2.S();limpiar(S2);S2.vidas=5;S2.inv=0;S2.x.turbo=4;const l2=Math.round(S2.ly);S2.lane=l2;const p0=S2.punt;obs(S2,S2.d+300,l2,'bom',34,80);
  for(let i=0;i<200&&S2.x.turbo>3;i++){alSuelo(S2);S2.x.turbo=Math.max(S2.x.turbo,3.5);E2.frame();}assert.strictEqual(S2.vidas,5);assert(S2.punt>=p0+40,'sin puntos por romper');});
ok('rayo turbo protege también de los ataques (daño() devuelve false)',()=>{
  const E=nuevo({});jugar(E,30);const S=E.S();S.vidas=5;S.inv=0;S.x.turbo=3;S.balas.push({x:S.d+10,l:Math.round(S.ly),hit:false});alSuelo(S);E.frame();E.frame();assert.strictEqual(S.vidas,5);});
ok('reto relámpago: acertar da +200, suma a la maestría y no quita corazones; fallar no quita corazones y repite la tabla',()=>{
  const E=nuevo({});jugar(E,30);const S=E.S();limpiar(S);S.vidas=5;S.inv=0;const l=Math.round(S.ly);
  const ops=[0,1,2].map(i=>[20,24,23][i]);S.x.retos.push({x:S.d+400,t:6,n:4,m:24,key:'6x4',items:ops.map((v,i)=>({l:i,v,ok:v%6===0,est:'vivo'})),est:'espera',pick:false,ph:0});
  const r=S.x.retos[0],bien=r.items.findIndex(i=>i.ok),mal=(bien+1)%3;
  S.lane=mal;let p0=S.punt;for(let i=0;i<120&&!r.items[mal].est!=='mal'&&r.items[mal].est==='vivo';i++){alSuelo(S);S.lane=mal;S.ly=mal;E.frame();}
  assert.strictEqual(r.items[mal].est,'mal');assert.strictEqual(S.vidas,5);assert(S.fallos['6x4']>=1,'debe repetirse la tabla');assert.strictEqual(r.est,'espera','aún puede atrapar el bueno');
  for(let i=0;i<60&&r.est==='espera';i++){alSuelo(S);S.lane=bien;S.ly=bien;S.d=Math.min(S.d,r.x-10);E.frame();}
  assert.strictEqual(r.est,'ok');assert(S.punt>=p0+200);assert(S.hechos&&S.hechos['6x4']&&S.hechos['6x4'].a>=1&&S.hechos['6x4'].e>=1,'maestría');});
ok('10 gemas abren el cofre: +1 corazón (o +200 con vidas llenas)',()=>{
  const E=nuevo({});jugar(E,30);const S=E.S();limpiar(S);S.vidas=3;S.inv=0;S.x.cofre=9;const l=Math.round(S.ly);S.x.gemas.push({x:S.d+5,l,y:0,k:'g_rubi',ok:false,ph:0});alSuelo(S);E.frame();E.frame();
  assert.strictEqual(S.vidas,4);assert.strictEqual(S.x.cofre,0);
  S.vidas=5;S.x.cofre=9;S.x.gemas.push({x:S.d+5,l:Math.round(S.ly),y:0,k:'g_rubi',ok:false,ph:0});const p0=S.punt;alSuelo(S);E.frame();E.frame();assert(S.punt>=p0+200);});
ok('estrella ×2 duplica lo ganado; gato señala la puerta; orbe da un premio',()=>{
  const E=nuevo({});jugar(E,30);const S=E.S();limpiar(S);const dar=tipo=>{alSuelo(S);S.pows.push({x:S.d+5,l:Math.round(S.ly),tipo,ok:false});E.frame();E.frame();};
  dar('x_estrella2');assert(S.x.x2>0);const p0=S.punt;S.punt+=100;E.frame();assert(S.punt>=p0+200,'×2 no duplicó: '+(S.punt-p0));
  S.x.x2=0;const g=S.gates.find(g=>!g.res);g.ayuda=false;dar('x_gato');assert.strictEqual(S.gates.find(g=>!g.res).ayuda,true);
  const antes=JSON.stringify([S.vidas,S.x.gTot,S.x.x2>0,S.x.turbo>0,S.escudo]);dar('x_orbe');assert.notStrictEqual(JSON.stringify([S.vidas,S.x.gTot,S.x.x2>0,S.x.turbo>0,S.escudo]),antes,'el orbe no dio nada');
  S.x.turbo=0;dar('x_rayo');assert(S.x.turbo>0);});
ok('puente y checkpoint: el estado de extras se limpia sin errores',()=>{
  const E=nuevo({});let puentes=0;jugar(E,40000,S=>{if(S.fase==='puente')puentes++;return S.est==='gano';});assert(puentes>0);
  const E2=entorno(true);E2.ctx.localStorage.setItem('n2_anon_cp',JSON.stringify({ronda:4,punt:300,jefe:false}));E2.ctx.localStorage.setItem('n2_anon_tut','1');E2.ctx.Nivel2.iniciar({debug:true,modo:'continuar',heroe:'sakura'});jugar(E2,2000);assert(isFinite(E2.S().d));});
ok('la pantalla de resultados muestra las gemas',()=>{const R=require(path.join(root,'engine/nivel2/resultados.js'));assert(/Gemas/.test(R.html({gano:true,estr:3,aci:8,err:0,punt:900,gemas:14,jefe:{n:'X',art:'AL'},premios:[]})));assert(!/Gemas/.test(R.html({gano:true,estr:3,aci:8,err:0,punt:900,jefe:{n:'X',art:'AL'},premios:[]})));});
ok('arte v2: Sakura/Antarez (alfombra, vagoneta, tabla), interfaz y recompensas existen y el manifiesto los declara con «alto»',()=>{
  const ctx={window:{}};vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(root,'assets/nivel2/manifest.js'),'utf8'),ctx);const A=ctx.window.NIVEL2_ARTE;
  ['sakura','kage','antarez'].forEach(h=>['planeo','sube','baja','impulso','golpe','victoria'].forEach(e=>{const m=A['alfombra_'+h+'_'+e];assert(m&&m.alto>0,h+' '+e);m.frames.forEach(f=>assert(fs.existsSync(path.join(root,'assets/nivel2',f.f)),f.f));}));
  ['sakura','kage','antarez'].forEach(h=>['rueda','salto'].forEach(e=>assert(A['vagoneta_'+h+'_'+e])));
  ['aterriza','senala','giro'].forEach(e=>assert(A['alfombra_sakura_'+e],e));['aterriza','impulso','golpe','victoria','rampa'].forEach(e=>assert(A['vagoneta_sakura_'+e],e));assert(A.tabla_sakura_suelo&&A.tabla_sakura_salto);
  assert(!A.alfombra_kage_giro,'Antarez no tiene cuadro de giro: usa sube/baja/planeo');
  const f=Extras.RUTAS;['ui_mano_arriba','ui_mano_abajo','ui_cartel','ui_cartel_sel','ui_flecha','ui_huella','rw_orbe','rw_orbe_ok','rw_orbe_mal','rw_orbe_pista','rw_cofre','rw_cofre_abierto','rw_prisma'].forEach(k=>assert(f[k]&&fs.existsSync(path.join(root,f[k])),k));
  ['assets/nivel2/interfaz/boton_saltar.png','assets/nivel2/interfaz/boton_saltar_presionado.png','assets/nivel2/recompensas/medalla_jefe.png','assets/nivel2/recompensas/estrella_llena.png','assets/nivel2/recompensas/estrella_apagada.png'].forEach(r=>assert(fs.existsSync(path.join(root,r)),r));});
ok('las poses nuevas se eligen según el estado (golpe, victoria, aterriza, impulso, señala) sin errores en 3 vehículos × 2 héroes',()=>{
  ['alfombra','vagoneta','tabla'].forEach(v=>['sakura','kage'].forEach(h=>{const E=nuevo({vehiculo:v,heroe:h});jugar(E,300);const S=E.S();S.tGolpe=S.t;E.frame();S.est='play';S.boost=1;E.frame();S.onda={t0:S.t,f:1};E.frame();}));});
console.log('  '+pasadas+' pruebas OK');
