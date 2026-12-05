/* Generador/verificador de salas con las PIEZAS NUEVAS del Mundo 4 (caja, escalón, llave, placa, portal, pincho móvil y fases de jefe).
   Crea mapas al azar (con semilla) y se queda con los que: tienen solución de longitud razonable, obligan a girar,
   tienen un camino SIN pisar losas equivocadas y donde la pieza nueva es IMPRESCINDIBLE (se comprueba quitándola) y se USA de verdad.
   Uso:  node tools/n4-generar-piezas.js <caja|escalon|llave|placa|portal|movil|jefe2|jefe3> [semilla] [cuántas] [máx. giros] */
const L=require('../engine/nivel4/logica.js');
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const mode=process.argv[2], seed0=+process.argv[3]||1, quedan=+process.argv[4]||3;
const PERF={
 caja:   {min:12,max:30,paredes:[8,12],retos:['mult'],cajas:1,pinchos:[1,2],abl:[['B']]},
 escalon:{min:14,max:34,paredes:[8,12],retos:['mult'],cajas:2,pinchos:[0,0],abl:[['B']]},
 llave:  {min:16,max:36,paredes:[8,12],retos:['mult'],llave:1,abl:[['D','#'],['P','#']]},
 portal: {min:14,max:34,paredes:[7,11],retos:['mult','sec'],portal:1,abl:[['W'],['Z']]},
 placa: {min:14,max:34,paredes:[7,11],retos:['mult'],cajas:1,placa:1,abl:[['P','#'],['B','.']]},
 jefe2: {min:10,max:26,paredes:[7,11],retos:['sec'],portal:1,cr0:2,abl:[['W'],['Z']]},
 jefe3: {min:10,max:26,paredes:[8,12],retos:['sombra'],moviles:[1,2],pinchos:[0,1],cr0:3,abl:[]},
 movil:  {min:14,max:36,paredes:[8,12],retos:['mult','sombra'],moviles:[1,2],pinchos:[0,1],abl:[]}
};
const P=PERF[mode];
function gen(rnd){
  const R=(a,b)=>a+Math.floor(rnd()*(b-a+1));
  const m=[];for(let y=0;y<9;y++){m.push([]);for(let x=0;x<9;x++)m[y].push(x==0||y==0||x==8||y==8?'#':'.');}
  const libre=()=>{for(let i=0;i<200;i++){const x=R(1,7),y=R(1,7);if(m[y][x]==='.')return[x,y]}return null};
  const nw=R(P.paredes[0],P.paredes[1]);
  for(let i=0;i<nw;i++){let q=libre();if(!q)continue;let [x,y]=q,dx=rnd()<.5,len=R(1,3);for(let k=0;k<len;k++){const xx=x+(dx?k:0),yy=y+(dx?0:k);if(xx>7||yy>7)break;m[yy][xx]='#';}}
  const put=c=>{const q=libre();if(!q)return null;m[q[1]][q[0]]=c;return q};
  const nb=(x,y)=>[[x+1,y],[x-1,y],[x,y+1],[x,y-1]];
  // salida: en un "armario" con una sola entrada cuando hay puerta o portal
  let X=put('X'),retos=[],cr=P.cr0||1;
  if(P.llave||P.portal||P.placa){
    const vec=nb(X[0],X[1]).filter(([x,y])=>x>0&&y>0&&x<8&&y<8);
    const e=vec[R(0,vec.length-1)];
    vec.forEach(([x,y])=>{ if(!(x===e[0]&&y===e[1])&&m[y][x]==='.') m[y][x]='#'; });
    if(P.llave||P.placa){ m[e[1]][e[0]]= P.placa?'P':'D'; if(m[e[1]][e[0]]==='D') put('K'); else put('T'); /* placa + puerta */
      if(!m.some(r=>r.includes('K'))&&!m.some(r=>r.includes('T')))return null; }
    if(P.portal){ if(m[e[1]][e[0]]!=='.')return null; m[e[1]][e[0]]='Z'; // cerrar el armario del portal gemelo
      nb(e[0],e[1]).forEach(([x,y])=>{ if(x>0&&y>0&&x<8&&y<8&&!(x===X[0]&&y===X[1])&&m[y][x]==='.') m[y][x]='#'; }); put('W'); }
  }
  put('H');
  if(P.cajas){for(let i=0;i<P.cajas;i++)put('B');}
  if(P.retos.includes('mult')){put('a');put('b');put('c');retos.push({tipo:'mult',cristal:cr++,pads:{a:{ok:1},b:{},c:{}}});}
  if(P.retos.includes('sec')){put('p');put('q');put('r');retos.push({tipo:'sec',cristal:cr++,orden:['q','p','r'],pads:{}});}
  if(P.retos.includes('sombra')){put('E');put('S');retos.push({tipo:'sombra',cristal:cr++});}
  if(P.pinchos){const k=R(P.pinchos[0],P.pinchos[1]);for(let i=0;i<k;i++)put('^');}
  if(P.moviles){const k=R(P.moviles[0],P.moviles[1]);for(let i=0;i<k;i++)put(rnd()<.5?'M':'N');}
  return {mapa:m.map(r=>r.join('')),retos};
}
const res=(s,t)=>{const E=L.crear(JSON.parse(JSON.stringify(s)));return L.resolver(E,t||70000)};
let cnt=0;
for(let s=seed0;s<seed0+60000&&cnt<quedan;s++){
  const sala=gen(mulberry(s)); if(!sala)continue;
  let sol; try{sol=res(sala)}catch(e){continue}
  if(!sol||sol.length<P.min||sol.length>P.max)continue;
  const giros=sol.filter(a=>a==='CW'||a==='CCW').length; if(giros<2||giros>(+process.argv[5]||7))continue;
  { const Ex=L.crear(JSON.parse(JSON.stringify(sala))); if(!L.resolver(Ex,70000,true))continue; }   // debe existir un camino SIN pisar losas equivocadas
  let ok=true;
  for(const [c,por] of P.abl){ if(!sala.mapa.some(r=>r.includes(c)))continue;
    const d=JSON.parse(JSON.stringify(sala)); d.mapa=d.mapa.map(r=>r.split(c).join(por||'.'));
    const s2=res(d); if(s2&&s2.length<=sol.length+ (por==='#'?999:3)){ok=false;break;} }
  if(!ok)continue;
  if(mode==='caja'||mode==='escalon'){ const sinCaja=res(Object.assign({},sala,{mapa:sala.mapa.map(r=>r.split('B').join('.'))})); if(sinCaja&&sinCaja.length<=sol.length)continue; }
  // la pieza debe USARSE de verdad en la solución
  {const F=L.crear(JSON.parse(JSON.stringify(sala))); let usa=false;
   for(const a of sol){L.aplicar(F,a); const g=L.G[F.r];
     if(mode==='caja'&&F.cajas.some(c=>F.mapa[c.y][c.x]==='^'))usa=true;
     if(mode==='escalon'&&F.cajas.some(c=>F.hero.x===c.x-g[0]&&F.hero.y===c.y-g[1]))usa=true;
     if(mode==='llave'&&F.llaves)usa=true; if(mode==='placa'&&F.placas.some(q=>F.cajas.some(c=>c.x===q[0]&&c.y===q[1])))usa=true; if(mode==='portal'&&F.hero&&false)usa=true;}
   if((mode==='caja'||mode==='escalon'||mode==='llave'||mode==='placa')&&!usa)continue;}
  if(mode==='movil'||mode==='jefe3'){const d=JSON.parse(JSON.stringify(sala)); d.mapa=d.mapa.map(r=>r.split('M').join('.').split('N').join('.')); const s3=res(d); if(s3&&s3.join()===sol.join())continue;}
  cnt++;console.log('SEMILLA',s,'pasos',sol.length,'giros',giros);console.log(sala.mapa.join('\n'));console.log(sol.join(' '));
}
console.log('fin',mode,cnt);
