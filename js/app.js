(()=>{
'use strict';
const $=(s,r=document)=>r.querySelector(s);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const VERSION='1.4.0'; // bump on each release; shown next to the title
const f2=n=>Math.round(n*100)/100;
const SQRT3_2=Math.sqrt(3)/2;
/* ---------- backlit view (a viewing preference, not part of the design) ---------- */
const VIEW={lit:false,bright:75,warm:60,room:12};
try{Object.assign(VIEW,JSON.parse(localStorage.getItem('kumiko.view.v1')||'{}'));}catch(e){}
const saveV=()=>{try{localStorage.setItem('kumiko.view.v1',JSON.stringify(VIEW));}catch(e){}};
const mixc=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const hexc=c=>'#'+c.map(v=>clamp(Math.round(v),0,255).toString(16).padStart(2,'0')).join('');
function lightParams(){
 const t=VIEW.warm/100,b=VIEW.bright/100,a=VIEW.room/100;
 const src=mixc([228,238,255],[255,168,80],t);            // lamp colour: daylight -> candle
 const hot=mixc(src,[255,255,255],.62-.3*t);              // brightest spot on the paper
 const c0=hot.map(v=>v*Math.min(1,.15+1.15*b)),c2=src.map(v=>v*(.06+.78*b));
 const c1=mixc(c0,c2,.4);
 const k=.05+.6*a,tint=[.085,.055,.035].map(v=>v*(1-k)*(.6+.4*b));
 return {c0:hexc(c0),c1:hexc(c1),c2:hexc(c2),rim:hexc(mixc(src,[255,255,255],.35)),rimO:f2(.08+.32*b),
  mat:`${f2(k)} 0 0 0 ${tint[0].toFixed(3)} 0 ${f2(k)} 0 0 ${tint[1].toFixed(3)} 0 0 ${f2(k)} 0 ${tint[2].toFixed(3)} 0 0 0 1 0`};
}
function applyLight(){
 if(!VIEW.lit)return;const P=lightParams(),q=s=>document.getElementById(s);
 [['lamp0','c0'],['lamp1','c1'],['lamp2','c2']].forEach(([id,k])=>q(id)&&q(id).setAttribute('stop-color',P[k]));
 for(const id of ['litM','litM2'])q(id)&&q(id).setAttribute('values',P.mat);
 if(q('litRimC')){q('litRimC').setAttribute('flood-color',P.rim);q('litRimC').setAttribute('flood-opacity',P.rimO);}
 if(q('litEdge')){q('litEdge').setAttribute('stroke',P.rim);q('litEdge').setAttribute('opacity',f2(P.rimO*.6));}
}

/* ---------- pattern libraries ---------- */
// Square patterns: segments in unit-cell coordinates [x1,y1,x2,y2]
const CR=[[.5,0,.5,1],[0,.5,1,.5]];
const XX=[[0,0,1,1],[1,0,0,1]];
const DI=[[.5,0,1,.5],[1,.5,.5,1],[.5,1,0,.5],[0,.5,.5,0]];
const ND=[[.5,.25,.75,.5],[.75,.5,.5,.75],[.5,.75,.25,.5],[.25,.5,.5,.25]];
const OC=[[1/3,0,0,1/3],[2/3,0,1,1/3],[1,2/3,2/3,1],[1/3,1,0,2/3]];
const G3=[[1/3,0,1/3,1],[2/3,0,2/3,1],[0,1/3,1,1/3],[0,2/3,1,2/3]];
const G4=[.25,.5,.75].flatMap(t=>[[t,0,t,1],[0,t,1,t]]);
const RAYS=[[0,0,1,.5],[0,0,.5,1],[1,0,0,.5],[1,0,.5,1],[0,1,1,.5],[0,1,.5,0],[1,1,0,.5],[1,1,.5,0]];
const SQ={
 none:{n:'Empty',s:[]},
 cross:{n:'Cross (4 panes)',s:CR},
 x:{n:'X / diagonals',s:XX},
 star:{n:'Star (cross + X)',s:[...CR,...XX]},
 diamond:{n:'Diamond',s:DI},
 diacross:{n:'Diamond + cross',s:[...DI,...CR]},
 diax:{n:'Diamond + X',s:[...DI,...XX]},
 hemp:{n:'Hemp star (asanoha-style)',s:[...DI,...CR,...XX]},
 nested:{n:'Nested diamonds',s:[...DI,...ND]},
 g3:{n:'Koshi 3×3',s:G3},
 g4:{n:'Koshi 4×4',s:G4},
 hslat:{n:'Slats (rotatable)',s:[.25,.5,.75].map(t=>[0,t,1,t])},
 oct:{n:'Octagon',s:OC},
 octcross:{n:'Octagon + cross',s:[...OC,...CR]},
 rays:{n:'Eight-point rays',s:RAYS},
 goma:{n:'Goma (approx.: diamond + corner ticks)',s:[...DI,[0,0,.25,.25],[1,0,.75,.25],[1,1,.75,.75],[0,1,.25,.75]]}
};
// Triangle patterns: segments in barycentric coords of (apex, base-left, base-right)
const V=[[1,0,0],[0,1,0],[0,0,1]],G=[1/3,1/3,1/3],M=[[.5,.5,0],[0,.5,.5],[.5,0,.5]];
const mix=(p,q,t)=>p.map((v,i)=>v*(1-t)+q[i]*t);
const ASA=V.map(v=>[G,v]), YY=M.map(m=>[G,m]);
const ALT=[[V[0],M[1]],[V[1],M[2]],[V[2],M[0]]];
const INN=[[M[0],M[1]],[M[1],M[2]],[M[2],M[0]]];
const THIRDS=[0,1,2].flatMap(k=>{const a=V[k],o=[V[(k+1)%3],V[(k+2)%3]];return [1/3,2/3].map(t=>[mix(a,o[0],t),mix(a,o[1],t)]);});
// helpers: chords parallel to each side at barycentric weight t; corner chords; per-vertex points
const CHORDS=t=>[0,1,2].map(k=>[mix(V[(k+1)%3],V[k],t),mix(V[(k+2)%3],V[k],t)]);
const CORNERS=t=>[0,1,2].map(k=>[mix(V[k],V[(k+1)%3],t),mix(V[k],V[(k+2)%3],t)]);
const PT=(k,main,rest)=>{const p=[rest,rest,rest];p[k]=main;return p;};
const RINDO=[[V[1],mix(V[0],V[2],.3)],[V[2],mix(V[0],V[1],.3)]];
const DPT=[.46,.27,.27],DA=[.2,.8,0],DB=[.2,0,.8];
// Pattern geometry measured from published kumiko drawings (see README). pivot: the cell orients itself toward a
// vertex chosen by position — 'r3': every third lattice vertex (each cell has one), 'k2': every other vertex on a 2×2 grid (some cells stay empty).
const TRI={
 none:{n:'Mitsugumite',s:[]},
 asanoha:{n:'Asanoha (hemp leaf)',s:ASA},
 y:{n:'Tsumisshi-Kikko',s:YY},
 tsuno:{n:'Tsunoasanoha',s:[0,1,2].map(k=>[V[k],PT(k,.2,.4)])},
 yaeasa:{n:'Yaeasa',s:[...ASA,...[0,1,2].map(k=>[G,PT(k,1/6,5/12)]),...[0,1,2].flatMap(k=>[[PT(k,.86,.07),PT((k+1)%3,1/6,5/12)],[PT(k,.86,.07),PT((k+2)%3,1/6,5/12)]])]},
 niyu:{n:'Niyuasanoha',s:[...[0,1,2].map(k=>[G,PT(k,1/6,5/12)]),...[0,1,2].flatMap(k=>[[PT(k,.86,.07),PT((k+1)%3,1/6,5/12)],[PT(k,.86,.07),PT((k+2)%3,1/6,5/12)]])]},
 shippo:{n:'Shippouasanoha',s:[],arcs:[[0,1],[1,2],[2,0]]},
 goma:{n:'Goma',s:CHORDS(1/6)},
 kawari:{n:'Kawarigoma',s:CHORDS(.4)},
 mikado:{n:'Mikado (Mikadotsunagi)',s:CHORDS(1/3)},
 sakura:{n:'Sakura',s:[...CORNERS(.25),...[0,1,2].map(k=>[G,PT(k,.75,.125)])]},
 benten:{n:'Bebten-Kikko',s:[[PT(0,.7,.15),PT(1,.7,.15)],[PT(1,.7,.15),PT(2,.7,.15)],[PT(2,.7,.15),PT(0,.7,.15)],...CORNERS(.25)]},
 rindo:{n:'Rindo',s:RINDO,pivot:'r3',corner:true},
 // side strips (15° either side of the middle) first, the middle strip from the corner last: it covers their ends,
 // so each side strip shows from the corner formed by the middle strip and the lattice
 rindoasa:{n:'Rindo asa-no-ha',s:[...[15,45].map(d=>{const r=d*Math.PI/180,t=Math.sin(r)/Math.sin(2*Math.PI/3-r);return [V[0],mix(V[1],V[2],t)];}),[V[0],mix(V[1],V[2],.5)]],pivot:'r3'},
 dahlia:{n:'Dahlia',s:[[V[0],DPT],[DPT,DA],[DPT,DB],[DA,DB]],pivot:'r3'},
 alt:{n:'Altitudes',s:ALT},
 inner:{n:'Inner triangle',s:INN},
 innerasa:{n:'Inner triangle + asanoha',s:[...INN,...ASA]},
 thirds:{n:'Thirds grid',s:THIRDS},
 slats:{n:'Slats (rotatable)',s:[1/3,2/3].map(t=>[mix(V[0],V[1],t),mix(V[0],V[2],t)])}
};
const lib=l=>l==='tri'?TRI:SQ;

/* ---------- woods ---------- */
const WOODS=[
 {id:'hinoki',name:'Hinoki (cypress)',color:'#ecd29a'},
 {id:'sugi',name:'Sugi (cedar)',color:'#d8a868'},
 {id:'kiri',name:'Kiri (paulownia)',color:'#efe3c8'},
 {id:'ash',name:'Ash, whitewashed',color:'#d6d0c0'},
 {id:'keyaki',name:'Keyaki (zelkova)',color:'#a66b3c'},
 {id:'cherry',name:'Cherry',color:'#b0522e'},
 {id:'walnut',name:'Walnut',color:'#5a3b26'},
 {id:'kuro',name:'Ebonised (kuro)',color:'#2b211b'}
];

/* ---------- state ---------- */
let S, LAY, hist=[], fut=[];
const B={tool:'paint',p:'star',w:'hinoki',t:'default',a:0,useA:false,useP:true,useW:false,useT:false,partner:'none',mh:false,mv:false};

function defaults(){
 return {format:'kumiko-designer',version:1,name:tr('Untitled panel'),lattice:'tri',rot:false,cols:9,rows:6,cell:70,
  frame:{width:24,wood:'keyaki'},grid:{width:8,wood:'hinoki'},strip:{width:4,wood:'sugi'},
  depth:{frame:30,grid:20,strip:17},bg:'washi',grain:true,dims:true,woods:WOODS.map(w=>({...w})),cells:{}};
}
function fillWith(p,onlyKeys){ LAY=layout(); for(const c of LAY.cells){ S.cells[c.k]={p}; } }
function defaultPat(l){return l==='tri'?'asanoha':'diacross';}

/* ---------- geometry ---------- */
function layout(){
 const {lattice,cols,rows,cell}=S; const cells=[],lat=[]; let W,H;
 if(lattice==='sq'){
  W=cols*cell;H=rows*cell;
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const x=c*cell,y=r*cell;
   cells.push({k:r+','+c,r,c,x,y,w:cell,h:cell,poly:[[x,y],[x+cell,y],[x+cell,y+cell],[x,y+cell]]});}
  for(let c=1;c<cols;c++)lat.push([c*cell,0,c*cell,H]);
  for(let r=1;r<rows;r++)lat.push([0,r*cell,W,r*cell]);
 }else{
  const ci=S.rot?rows:cols,ri=S.rot?cols:rows;
  const s=cell,h=s*SQRT3_2;W=ci*s;H=ri*h;
  for(let r=0;r<ri;r++)for(let i=-1;i<=2*ci-1;i++){
   const up=(((i+r)%2)+2)%2===0;
   const pts=up?[[(i+1)*s/2,r*h],[i*s/2,(r+1)*h],[(i+2)*s/2,(r+1)*h]]
               :[[(i+1)*s/2,(r+1)*h],[i*s/2,r*h],[(i+2)*s/2,r*h]];
   cells.push({k:r+','+i,r,c:i,up,pts,poly:pts});
  }
  for(let r=1;r<ri;r++)lat.push([0,r*h,W,r*h]);
  for(let k=-ri;k<=ci+ri;k++){const x0=s/2+k*s;
   lat.push([x0,0,x0+ri*s/2,H]);lat.push([x0,0,x0-ri*s/2,H]);}
  if(S.rot){const sw=([x,y])=>[y,x];
   for(const c of cells){c.pts=c.pts.map(sw);c.poly=c.pts;}
   for(let j=0;j<lat.length;j++){const [a,b,c,d]=lat[j];lat[j]=[b,a,d,c];}
   [W,H]=[H,W];}
 }
 const map=new Map(cells.map(c=>[c.k,c]));
 const lat2=lat.filter(l=>clipLen(l,W,H)>1);
 return {W,H,cells,map,lat:lat2};
}
function clipLen([x1,y1,x2,y2],W,H){
 let t0=0,t1=1;const dx=x2-x1,dy=y2-y1,p=[-dx,dx,-dy,dy],q=[x1,W-x1,y1,H-y1];
 for(let i=0;i<4;i++){
  if(p[i]===0){if(q[i]<0)return 0;}
  else{const t=q[i]/p[i];
   if(p[i]<0){if(t>t1)return 0;if(t>t0)t0=t;}else{if(t<t0)return 0;if(t<t1)t1=t;}}
 }
 return (t1-t0)*Math.hypot(dx,dy);
}
function cellPts(g){return g.poly||g.pts||[[g.x,g.y],[g.x+g.w,g.y],[g.x+g.w,g.y+g.h],[g.x,g.y+g.h]];}
// which of a triangle cell's vertices the pattern turns toward (-1 = none, the cell stays empty)
function pivotOf(g,mode,a){
 if(!g.k)return 0; // thumbnails and measuring: first vertex
 const s=S.cell,h=s*SQRT3_2;
 const lat=g.pts.map(([x,y])=>{if(S.rot)[x,y]=[y,x];const r=Math.round(y/h),k=Math.round(x/(s/2));return [(k-r-1)/2,r];});
 const m=(v,n)=>((v%n)+n)%n;
 if(mode==='r3'){const t=m(a,3);return lat.findIndex(([A,B])=>m(A-B,3)===t);}
 const t=[[0,0],[1,0],[0,1]][m(a,3)];return lat.findIndex(([A,B])=>m(A,2)===t[0]&&m(B,2)===t[1]);
}
function triMap(l,id,g,a){ // barycentric → absolute, honouring rotation or pivot
 const P=lib(l)[id];let j=null;
 if(P&&P.pivot){j=pivotOf(g,P.pivot,a);if(j<0)return null;}
 const rot=b=>{if(j!==null)return [b[(3-j)%3],b[(4-j)%3],b[(5-j)%3]];let r=b;for(let i=0;i<a;i++)r=[r[2],r[0],r[1]];return r;};
 return b=>(b=rot(b),[b[0]*g.pts[0][0]+b[1]*g.pts[1][0]+b[2]*g.pts[2][0],b[0]*g.pts[0][1]+b[1]*g.pts[1][1]+b[2]*g.pts[2][1]]);
}
function absSegs(l,id,g,a=0){
 const P=lib(l)[id]; if(!P)return [];
 if(l==='sq')return P.s.map(([x1,y1,x2,y2])=>{let p=[x1,y1],q=[x2,y2];
  for(let i=0;i<a;i++){p=[1-p[1],p[0]];q=[1-q[1],q[0]];}
  return [g.x+p[0]*g.w,g.y+p[1]*g.h,g.x+q[0]*g.w,g.y+q[1]*g.h];});
 const f=triMap(l,id,g,a);if(!f)return [];
 return P.s.map(([p,q])=>[...f(p),...f(q)]);
}
function absArcs(l,id,g,a=0){ // arcs between two cell vertices, bowing into the cell (radius 0.95 × side)
 const P=lib(l)[id];if(!P||!P.arcs||l!=='tri')return [];
 const f=triMap(l,id,g,a);if(!f)return [];
 const c=f([1/3,1/3,1/3]);
 return P.arcs.map(([i,j])=>{const A=f(V[i]),B=f(V[j]),L=Math.hypot(B[0]-A[0],B[1]-A[1]),R=.95*L,mx=(A[0]+B[0])/2,my=(A[1]+B[1])/2;
  let nx=-(B[1]-A[1])/L,ny=(B[0]-A[0])/L;if(nx*(c[0]-mx)+ny*(c[1]-my)>0){nx=-nx;ny=-ny;}
  const dd=Math.sqrt(R*R-L*L/4),ox=mx+nx*dd,oy=my+ny*dd;
  let a0=Math.atan2(A[1]-oy,A[0]-ox),a1=Math.atan2(B[1]-oy,B[0]-ox);if(a1-a0>Math.PI)a1-=2*Math.PI;if(a0-a1>Math.PI)a1+=2*Math.PI;
  return {ox,oy,R,a0,a1,len:R*Math.abs(a1-a0)};});
}
function clipPoly(P,C){ // Sutherland–Hodgman against a convex polygon
 let ar=0;for(let i=0;i<C.length;i++){const p=C[i],q=C[(i+1)%C.length];ar+=p[0]*q[1]-q[0]*p[1];}const sg=ar>0?1:-1;
 let out=P;
 for(let i=0;i<C.length&&out.length;i++){const a=C[i],b=C[(i+1)%C.length],side=p=>sg*((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]));
  const inp=out;out=[];
  for(let j=0;j<inp.length;j++){const p=inp[j],q=inp[(j+1)%inp.length],dp=side(p),dq=side(q);
   if(dp>=0)out.push(p);if((dp>=0)!==(dq>=0)){const t=dp/(dp-dq);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);}}}
 return out;
}
// Strips of one cell as polygons: clipped to the cell, with mitred joints where strips meet inside it.
function cellPolys(l,id,g,a,w,gw=0){
 const poly=cellPts(g),P0=lib(l)[id];let segs=absSegs(l,id,g,a);
 if(P0&&P0.corner&&gw>0){ // strips that end on a cell corner start from the lattice's inner corner instead
  const cx=poly.reduce((t,p)=>t+p[0],0)/poly.length,cy=poly.reduce((t,p)=>t+p[1],0)/poly.length;
  const mv=(x,y)=>{const i=poly.findIndex(p=>Math.hypot(p[0]-x,p[1]-y)<1e-6*(1+Math.abs(x)+Math.abs(y)));if(i<0)return [x,y];
   const p=poly[i],q=poly[(i+1)%poly.length],r=poly[(i+poly.length-1)%poly.length],ang=Math.acos(((q[0]-p[0])*(r[0]-p[0])+(q[1]-p[1])*(r[1]-p[1]))/(Math.hypot(q[0]-p[0],q[1]-p[1])*Math.hypot(r[0]-p[0],r[1]-p[1])));
   const d=(gw/2)/Math.sin(ang/2),L=Math.hypot(cx-p[0],cy-p[1]);return [p[0]+(cx-p[0])/L*d,p[1]+(cy-p[1])/L*d];};
  segs=segs.map(([x1,y1,x2,y2])=>[...mv(x1,y1),...mv(x2,y2)]);}
 const arcs=absArcs(l,id,g,a),out=[];
 const sz=Math.hypot(poly[1][0]-poly[0][0],poly[1][1]-poly[0][1]),eps=sz*1e-4;
 const onEdge=p=>poly.some((A,i)=>{const B=poly[(i+1)%poly.length],L=Math.hypot(B[0]-A[0],B[1]-A[1]);return Math.abs((B[0]-A[0])*(p[1]-A[1])-(B[1]-A[1])*(p[0]-A[0]))/L<eps*20;});
 const S2=segs.map(([x1,y1,x2,y2])=>{const L=Math.hypot(x2-x1,y2-y1);return {A:[x1,y1],B:[x2,y2],L,u:L?[(x2-x1)/L,(y2-y1)/L]:[1,0]};}).filter(q=>q.L>eps);
 const same=(p,q)=>Math.abs(p[0]-q[0])<eps*5&&Math.abs(p[1]-q[1])<eps*5;
 let thru=false;
 const dirsAt=N=>{const D=[];thru=false;for(const q of S2){
   if(same(q.A,N))D.push(q.u);else if(same(q.B,N))D.push([-q.u[0],-q.u[1]]);
   else{const t=((N[0]-q.A[0])*q.u[0]+(N[1]-q.A[1])*q.u[1]);const d=Math.abs((N[0]-q.A[0])*q.u[1]-(N[1]-q.A[1])*q.u[0]);
    if(d<eps*5&&t>eps&&t<q.L-eps){D.push(q.u);D.push([-q.u[0],-q.u[1]]);thru=true;}}}
  return D;};
 const end=(N,e)=>{ // returns [rightPt, (tip), leftPt] relative to direction e (pointing into the strip)
  const m=[-e[1],e[0]],h=w/2,P=(t,sd)=>[N[0]+e[0]*t+m[0]*h*sd,N[1]+e[1]*t+m[1]*h*sd];
  if(onEdge(N))return [P(-w*2,-1),P(-w*2,1)];
  let ccw=7,cw=7;
  for(const d of dirsAt(N)){const cr=e[0]*d[1]-e[1]*d[0],dt=e[0]*d[0]+e[1]*d[1];let ph=Math.atan2(cr,dt);if(Math.abs(ph)<1e-6)continue;if(ph<0)ph+=2*Math.PI;
   ccw=Math.min(ccw,ph);cw=Math.min(cw,2*Math.PI-ph);}
  if(ccw>6.5)return [P(0,-1),P(0,1)]; // free end: square cut
  const tt=ph=>clamp(h/Math.tan(ph/2),-w*1.5,w*4);
  const r=P(tt(cw),-1),lft=P(tt(ccw),1);
  return !thru&&ccw<Math.PI-1e-6&&cw<Math.PI-1e-6?[r,N,lft]:[r,lft];}; // butting into a through strip: cut flat at its edge
 for(const q of S2){const nu=[-q.u[0],-q.u[1]];const ea=end(q.A,q.u),eb=end(q.B,nu);
  const pg=clipPoly([...ea,...eb],poly);if(pg.length>2)out.push(pg);}
 for(const c of arcs){const n=Math.max(8,Math.ceil(Math.abs(c.a1-c.a0)*24)),ex=(c.a1>c.a0?1:-1)*w/c.R,o=[],i=[];
  for(let k=0;k<=n;k++){const t=c.a0-ex+(c.a1-c.a0+2*ex)*k/n,cs=Math.cos(t),sn=Math.sin(t);o.push([c.ox+cs*(c.R+w/2),c.oy+sn*(c.R+w/2)]);i.push([c.ox+cs*(c.R-w/2),c.oy+sn*(c.R-w/2)]);}
  const pg=clipPoly([...o,...i.reverse()],poly);if(pg.length>2)out.push(pg);}
 return out;
}
const polyStr=pg=>`<polygon points="${pg.map(p=>f2(p[0])+','+f2(p[1])).join(' ')}"/>`;

/* ---------- drawing ---------- */
function shade(hex,k){
 const n=parseInt(hex.slice(1),16);let r=n>>16,g=(n>>8)&255,b=n&255;
 r=clamp(Math.round(r*k),0,255);g=clamp(Math.round(g*k),0,255);b=clamp(Math.round(b*k),0,255);
 return '#'+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1);
}
const woodColor=id=>{const w=S.woods.find(w=>w.id===id);return w?w.color:'#c9a26b';};
function strip([x1,y1,x2,y2],w,ext){
 const dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy);if(L<1e-6)return '';
 const ux=dx/L,uy=dy/L;x1-=ux*ext;y1-=uy*ext;x2+=ux*ext;y2+=uy*ext;
 const nx=-uy*w/2,ny=ux*w/2;
 return `<polygon points="${f2(x1+nx)},${f2(y1+ny)} ${f2(x2+nx)},${f2(y2+ny)} ${f2(x2-nx)},${f2(y2-ny)} ${f2(x1-nx)},${f2(y1-ny)}"/>`;
}
function cellInner(c,S_=S,L=S_.lattice){
 const d=S_.cells[c.k];if(!d||!d.p||d.p==='none')return '';
 const w=d.t||S_.strip.width,pg=cellPolys(L,d.p,c,d.a||0,w,S_.grid.width);if(!pg.length)return '';
 const col=woodColor(d.w||S_.strip.wood);
 return `<g fill="${col}" stroke="${shade(col,.55)}" stroke-width=".35" stroke-linejoin="round">${pg.map(polyStr).join('')}</g>`;
}
function render(){
 LAY=layout();const {W,H,cells,lat}=LAY;const f=S.frame.width;
 // The frame's inner edge stands where a lattice strip's inner edge would (half a lattice width in from the
 // outermost lattice line), so cells along the frame look and join exactly like cells inside the lattice.
 const g2=S.grid.width/2,o=f-g2,IW=W-2*g2,IH=H-2*g2;
 const TW=IW+2*f,TH=IH+2*f,mx=Math.max(TW,TH),pad=S.dims?mx*.07:mx*.02;
 const svg=$('#svg');svg.setAttribute('viewBox',`${f2(-pad)} ${f2(-pad)} ${f2(TW+2*pad)} ${f2(TH+2*pad)}`);
 const fc=woodColor(S.frame.wood),gc=woodColor(S.grid.wood),gw=S.grid.width;
 const bg={washi:'url(#paper)',glow:'url(#glow)',dark:'#1b1815',none:null}[S.bg];
 const lit=VIEW.lit,rb=f2(clamp(Math.min(S.strip.width,gw)*.16,.25,1.4));
 let h=`<defs>
  <clipPath id="clip"><rect x="${g2}" y="${g2}" width="${IW}" height="${IH}"/></clipPath>
  <linearGradient id="paper" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#faf4e4"/><stop offset="1" stop-color="#eadfc4"/></linearGradient>
  <radialGradient id="glow"><stop offset="0" stop-color="#fff6d8"/><stop offset="1" stop-color="#e8b95a"/></radialGradient>
  <filter id="grain" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
   <feTurbulence type="fractalNoise" baseFrequency="0.12 0.5" numOctaves="2" seed="7" result="n"/>
   <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.16  0 0 0 0 0.08  0 0 0 0 0.02  0 0 0 0.55 -0.2" result="a"/>
   <feComposite in="a" in2="SourceAlpha" operator="in" result="g"/>
   <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="g"/></feMerge>
  </filter>`;
 if(lit)h+=`
  <radialGradient id="lamp" cx=".5" cy=".46" r=".78"><stop id="lamp0" offset="0"/><stop id="lamp1" offset=".55"/><stop id="lamp2" offset="1"/></radialGradient>
  <filter id="washi" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
   <feTurbulence type="fractalNoise" baseFrequency="0.05 0.08" numOctaves="4" seed="11" result="n"/>
   <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.25  0 0 0 0 0.15  0 0 0 0 0.05  -0.25 0 0 0 0.13" result="a"/>
   <feComposite in="a" in2="SourceGraphic" operator="in" result="m"/>
   <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="m"/></feMerge>
  </filter>
  <filter id="litWood" color-interpolation-filters="sRGB">
   <feColorMatrix id="litM" in="SourceGraphic" type="matrix" result="d"/>
   <feGaussianBlur in="SourceAlpha" stdDeviation="${rb}" result="b"/>
   <feComposite in="SourceAlpha" in2="b" operator="arithmetic" k2="1.6" k3="-1.6" result="e"/>
   <feFlood id="litRimC"/><feComposite in2="e" operator="in" result="rim"/>
   <feMerge><feMergeNode in="d"/><feMergeNode in="rim"/></feMerge>
  </filter>
  <filter id="litDark" color-interpolation-filters="sRGB"><feColorMatrix id="litM2" type="matrix"/></filter>
  <filter id="soft" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="${f2(rb*2)}"/></filter>`;
 h+=`</defs>`;
 if(lit)h+=`<rect x="${f2(-pad)}" y="${f2(-pad)}" width="${f2(TW+2*pad)}" height="${f2(TH+2*pad)}" fill="#0d0b09"/><rect x="${f}" y="${f}" width="${IW}" height="${IH}" fill="url(#lamp)" filter="url(#washi)"/>`;
 else if(bg)h+=`<rect x="${f}" y="${f}" width="${IW}" height="${IH}" fill="${bg}"/>`;
 h+=lit?`<g><g filter="url(#litWood)"><g transform="translate(${o} ${o})" clip-path="url(#clip)">`:`<g${S.grain?' filter="url(#grain)"':''}><g transform="translate(${o} ${o})" clip-path="url(#clip)">`;
 h+=`<g id="cellsLayer">`+cells.map(c=>`<g data-cg="${c.k}">${cellInner(c)}</g>`).join('')+`</g>`;
 h+=`<g fill="${gc}" stroke="${shade(gc,.55)}" stroke-width=".4">${lat.map(l=>strip(l,gw,gw)).join('')}</g>`;
 h+=lit?`</g></g>`:`</g>`;
 const ec=shade(fc,.55);
 if(lit)h+=`<g filter="url(#litDark)">`;
 h+=`<path fill="${fc}" fill-rule="evenodd" stroke="${ec}" stroke-width=".6" d="M0 0H${TW}V${TH}H0Z M${f} ${f}V${TH-f}H${TW-f}V${f}Z"/>`;
 if(f>0)h+=`<path fill="none" stroke="${ec}" stroke-width=".5" d="M0 0L${f} ${f}M${TW} 0L${TW-f} ${f}M0 ${TH}L${f} ${TH-f}M${TW} ${TH}L${TW-f} ${TH-f}"/>`;
 if(lit){h+=`</g>`;if(f>0)h+=`<rect id="litEdge" x="${f}" y="${f}" width="${IW}" height="${IH}" fill="none" stroke-width="${f2(Math.max(gw,1)*.6)}" filter="url(#soft)" pointer-events="none"/>`;}
 h+=`</g>`;
 h+=`<g class="hits" transform="translate(${o} ${o})" clip-path="url(#clip)">`+cells.map(c=>`<polygon class="hit" data-k="${c.k}" points="${c.poly.map(p=>f2(p[0])+','+f2(p[1])).join(' ')}"/>`).join('')+`</g>`;
 if(S.dims){const fs=mx*.028,col='#b9ad98';
  h+=`<g class="dim" fill="${col}" stroke="${col}" font-family="system-ui,sans-serif" font-size="${f2(fs)}">
   <path d="M0 ${f2(TH+pad*.45)}H${TW}M0 ${f2(TH+pad*.3)}V${f2(TH+pad*.6)}M${TW} ${f2(TH+pad*.3)}V${f2(TH+pad*.6)}" fill="none" stroke-width=".8"/>
   <text x="${TW/2}" y="${f2(TH+pad*.45+fs*1.05)}" text-anchor="middle" stroke="none">${f2(TW)} mm</text>
   <path d="M${f2(TW+pad*.45)} 0V${TH}M${f2(TW+pad*.3)} 0H${f2(TW+pad*.6)}M${f2(TW+pad*.3)} ${TH}H${f2(TW+pad*.6)}" fill="none" stroke-width=".8"/>
   <text transform="translate(${f2(TW+pad*.45+fs*1.05)} ${TH/2}) rotate(-90)" text-anchor="middle" stroke="none">${f2(TH)} mm</text></g>`;}
 svg.innerHTML=h;applyLight();
 $('#size').textContent=`Panel ${f2(TW)} × ${f2(TH)} mm  (opening ${f2(IW)} × ${f2(IH)}) · ${cells.length} cells`;
 renderMats();
}
function redrawCell(k){
 const c=LAY.map.get(k),g=$(`[data-cg="${k}"]`);if(c&&g)g.innerHTML=cellInner(c);
}

/* ---------- materials ---------- */
function renderMats(){
 const m=new Map();
 const add=(wid,w,len,label)=>{const key=wid+'|'+w+'|'+(label||'');let e=m.get(key);if(!e){e={wid,w,len:0,n:0,label};m.set(key,e);}e.len+=len;e.n++;};
 const {W,H}=LAY,f=S.frame.width,TW=W-S.grid.width+2*f,TH=H-S.grid.width+2*f;
 if(f>0){add(S.frame.wood,f,TW,'frame');add(S.frame.wood,f,TW,'frame');add(S.frame.wood,f,TH,'frame');add(S.frame.wood,f,TH,'frame');}
 for(const l of LAY.lat){const L=clipLen(l,W,H);if(L>1)add(S.grid.wood,S.grid.width,L,'lattice');}
 for(const c of LAY.cells){const d=S.cells[c.k];if(!d||!d.p||d.p==='none')continue;
  for(const s of absSegs(S.lattice,d.p,c,d.a||0)){const L=clipLen(s,W,H);if(L>1)add(d.w||S.strip.wood,d.t||S.strip.width,L);}
  for(const r of absArcs(S.lattice,d.p,c,d.a||0))add(d.w||S.strip.wood,d.t||S.strip.width,r.len,'arc');}
 const rows=[...m.values()].sort((a,b)=>b.len-a.len);
 $('#mats').innerHTML=rows.map(e=>{const w=S.woods.find(x=>x.id===e.wid);
  return `<div class="mat"><i style="background:${woodColor(e.wid)}"></i><span>${esc(tr(w?w.name:'Unknown wood'))} · ${e.label==='frame'?tr('frame')+' ':''}${e.w} × ${e.label==='frame'?S.depth.frame:e.label==='lattice'?S.depth.grid:S.depth.strip} mm${e.label==='lattice'?' '+tr('lattice'):e.label==='arc'?' '+tr('bent (arc)'):''}</span><b>${e.n} ${tr('pcs')} · ${(e.len/1000).toFixed(2)} m</b></div>`;}).join('')||'<div class="hint">Nothing yet.</div>';
}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---------- UI sync ---------- */
// Wood dropdowns: the native <select> keeps the value; a swatch list is drawn over it.
const WOOD_SELECTS=['bWood','frameWood','gridWood','stripWood','picWood'];
const pickColor=id=>woodColor(id==='default'?S.strip.wood:id);
function woodLabel(id){if(id==='default'){const w=S.woods.find(x=>x.id===S.strip.wood);return 'Default'+(w?': '+w.name:'');}const w=S.woods.find(x=>x.id===id);return w?w.name:id;}
function refreshWoodPicks(){
 for(const sid of WOOD_SELECTS){const sel=$('#'+sid);if(!sel)continue;
  let wp=sel.previousElementSibling;
  if(!wp||!wp.classList.contains('wpick')){wp=document.createElement('div');wp.className='wpick';
   wp.innerHTML='<button type="button" class="wbtn" aria-haspopup="listbox" aria-expanded="false"><i class="sw"></i><span></span></button><div class="wlist" role="listbox"></div>';
   sel.before(wp);sel.hidden=true;
   wp.querySelector('.wbtn').onclick=e=>{e.preventDefault();const o=!wp.classList.contains('open');closeWoodPicks();if(o){wp.classList.add('open');wp.querySelector('.wbtn').setAttribute('aria-expanded','true');(wp.querySelector('.wlist .sel')||wp.querySelector('.wlist button')).focus();}};
   wp.querySelector('.wlist').onclick=e=>{const b=e.target.closest('button');if(!b)return;e.preventDefault();closeWoodPicks();
    if(sel.value!==b.dataset.v){sel.value=b.dataset.v;sel.dispatchEvent(new Event('change'));}refreshWoodPicks();wp.querySelector('.wbtn').focus();};}
  const v=sel.value,opts=[...sel.options].map(o=>o.value);
  wp.querySelector('.wbtn .sw').style.backgroundColor=pickColor(v);
  wp.querySelector('.wbtn span').textContent=woodLabel(v);
  wp.querySelector('.wlist').innerHTML=opts.map(o=>`<button type="button" role="option" aria-selected="${o===v}" data-v="${esc(o)}" class="${o===v?'sel':''}"><i class="sw" style="background-color:${esc(pickColor(o))}"></i>${esc(woodLabel(o))}</button>`).join('');
 }
}
function closeWoodPicks(){document.querySelectorAll('.wpick.open').forEach(w=>{w.classList.remove('open');w.querySelector('.wbtn').setAttribute('aria-expanded','false');});}
// arrow keys move through an open wood list
addEventListener('keydown',e=>{const wl=e.target.closest&&e.target.closest('.wlist');if(!wl||!/^(ArrowDown|ArrowUp|Home|End)$/.test(e.key))return;e.preventDefault();
 const bs=[...wl.querySelectorAll('button')],i=bs.indexOf(e.target);
 const j={ArrowDown:Math.min(bs.length-1,i+1),ArrowUp:Math.max(0,i-1),Home:0,End:bs.length-1}[e.key];bs[j].focus();});
function woodOpts(withDefault){return (withDefault?'<option value="default">Default</option>':'')+S.woods.map(w=>`<option value="${esc(w.id)}">${esc(w.name)}</option>`).join('');}
function thumb(l,id){
 const col='#7a4f26',cs=(l==='sq')?{x:0,y:0,w:100,h:100}:{pts:[[50,0],[0,86.6],[100,86.6]]};
 const segs=cellPolys(l,id,cs,0,6,7).map(polyStr).join('');
 const frame=l==='sq'?`<rect x="0" y="0" width="100" height="100" fill="none" stroke="#c4a778" stroke-width="7"/>`:`<polygon points="50,0 0,86.6 100,86.6" fill="none" stroke="#c4a778" stroke-width="7" stroke-linejoin="round"/>`;
 return `<svg viewBox="-6 -6 112 ${l==='sq'?112:99}"><g fill="${col}" stroke="#3d2813" stroke-width=".8">${segs}</g>${frame}</svg>`;
}
function syncLit(){
 $('#tLight').classList.toggle('on',VIEW.lit);$('.stage').classList.toggle('lit',VIEW.lit);
 $('#lBright').value=VIEW.bright;$('#lWarm').value=VIEW.warm;$('#lRoom').value=VIEW.room;
}
function toggleLit(){VIEW.lit=!VIEW.lit;saveV();render();syncLit();}
function syncUI(){
 const L=S.lattice;
 $('#name').value=S.name;
 $('#latSq').classList.toggle('on',L==='sq');$('#latTri').classList.toggle('on',L==='tri');
 $('#lblCols').textContent=L==='sq'?'Cells across':S.rot?'Triangle rows across':'Triangle sides across';
 $('#lblRows').textContent=L==='sq'?'Cells down':S.rot?'Triangle sides down':'Triangle rows';
 $('#rotRow').style.display=L==='tri'?'flex':'none';$('#rot').checked=!!S.rot;
 $('#cols').value=S.cols;$('#rows').value=S.rows;$('#cell').value=S.cell;$('#fw').value=S.frame.width;
 $('#gridW').value=S.grid.width;$('#stripW').value=S.strip.width;
 for(const id of ['frameWood','gridWood','stripWood'])$('#'+id).innerHTML=woodOpts(false);
 $('#frameWood').value=S.frame.wood;$('#gridWood').value=S.grid.wood;$('#stripWood').value=S.strip.wood;
 $('#bWood').innerHTML=woodOpts(true);if(!S.woods.some(w=>w.id===B.w))B.w='default';$('#bWood').value=B.w;
 $('#bWidth').innerHTML='<option value="default">Default</option>'+[2,3,4,5,6,8,10,12,16].map(n=>`<option value="${n}">${n} mm</option>`).join('');$('#bWidth').value=B.t;
 const na=L==='tri'?3:4,st=L==='tri'?120:90;if(B.a>=na)B.a=0;
 $('#bAngle').innerHTML=Array.from({length:na},(_,i)=>`<option value="${i}">${i*st}°</option>`).join('');$('#bAngle').value=B.a;
 $('#partner').innerHTML=Object.entries(lib(L)).map(([k,v])=>`<option value="${k}">${v.n}</option>`).join('');
 if(!lib(L)[B.partner])B.partner='none';$('#partner').value=B.partner;
 if(!lib(L)[B.p])B.p=defaultPat(L);
 syncLit();renderPicPal();
 $('#dF').value=S.depth.frame;$('#dG').value=S.depth.grid;$('#dS').value=S.depth.strip;
 $('#bg').value=S.bg;$('#grain').checked=S.grain;$('#dims').checked=S.dims;
 $('#useP').checked=B.useP;$('#useW').checked=B.useW;$('#useT').checked=B.useT;$('#useA').checked=B.useA;
 $('#pats').innerHTML=Object.keys(lib(L)).map(id=>`<button class="pat${id===B.p?' on':''}" data-p="${id}" title="${esc(lib(L)[id].n)}" aria-label="${esc(lib(L)[id].n)}" aria-pressed="${id===B.p}">${thumb(L,id)}</button>`).join('');
 $('#patName').textContent='Brush: '+lib(L)[B.p].n;
 $('#woods').innerHTML=S.woods.map((w,i)=>`<div class="wrow"><input type="color" value="${w.color}" data-wi="${i}" data-f="color" aria-label="Colour of ${esc(w.name)}"><input type="text" value="${esc(tr(w.name))}" data-wi="${i}" data-f="name" aria-label="Name of wood ${i+1}"><button data-wdel="${i}" title="Remove ${esc(w.name)}" aria-label="Remove ${esc(w.name)}">✕</button></div>`).join('');
 $('#mH').classList.toggle('on',B.mh);$('#mV').classList.toggle('on',B.mv);
 document.querySelectorAll('.toolbar button,#tools button,.seg button').forEach(b=>{if(!b.classList.contains('ico')&&b.id!=='undo'&&b.id!=='redo')b.setAttribute('aria-pressed',b.classList.contains('on'));});
 for(const [id,t] of [['tPaint','paint'],['tErase','erase'],['tPick','pick'],['tRot','rotate']])$('#'+id).classList.toggle('on',B.tool===t);
 $('#undo').disabled=!hist.length;$('#redo').disabled=!fut.length;
 refreshWoodPicks();
}

/* ---------- history / persistence ---------- */
function snapshot(){hist.push(JSON.stringify(S));if(hist.length>100)hist.shift();fut=[];$('#undo').disabled=false;$('#redo').disabled=true;}
function restore(json){S=JSON.parse(json);}
function undo(){if(!hist.length)return;fut.push(JSON.stringify(S));restore(hist.pop());full();}
function redo(){if(!fut.length)return;hist.push(JSON.stringify(S));restore(fut.pop());full();}
function full(){render();syncUI();save();}
function mutate(fn){snapshot();fn();full();}
let saveT;function save(){clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem('kumiko.designer.v1',JSON.stringify(S));}catch(e){}},300);}

/* ---------- import / export ---------- */
function normalize(o){
 if(!o||typeof o!=='object'||o.format!=='kumiko-designer')throw new Error('Not a Kumiko Designer file');
 const d=defaults(),L=o.lattice==='tri'?'tri':'sq';
 const num=(v,a,b,dv)=>Number.isFinite(+v)?clamp(+v,a,b):dv;
 const n={format:d.format,version:1,name:String(o.name||'Untitled panel').slice(0,80),lattice:L,rot:L==='tri'&&o.rot===true,
  cols:Math.round(num(o.cols,1,60,d.cols)),rows:Math.round(num(o.rows,1,80,d.rows)),cell:num(o.cell,10,400,d.cell),
  frame:{width:num(o.frame&&o.frame.width,0,200,d.frame.width),wood:String(o.frame&&o.frame.wood||'keyaki')},
  grid:{width:num(o.grid&&o.grid.width,.5,60,d.grid.width),wood:String(o.grid&&o.grid.wood||'hinoki')},
  strip:{width:num(o.strip&&o.strip.width,.5,40,d.strip.width),wood:String(o.strip&&o.strip.wood||'sugi')},
  depth:{frame:num(o.depth&&o.depth.frame,3,200,d.depth.frame),grid:num(o.depth&&o.depth.grid,2,200,d.depth.grid),strip:num(o.depth&&o.depth.strip,1,200,d.depth.strip)},
  bg:['washi','glow','dark','none'].includes(o.bg)?o.bg:'washi',grain:o.grain!==false,dims:o.dims!==false,woods:[],cells:{}};
 const src=Array.isArray(o.woods)&&o.woods.length?o.woods:d.woods;
 for(const w of src){if(w&&typeof w.id==='string'&&/^#[0-9a-f]{6}$/i.test(w.color))n.woods.push({id:w.id.slice(0,40),name:String(w.name||w.id).slice(0,40),color:w.color.toLowerCase()});}
 if(!n.woods.length)n.woods=d.woods;
 const has=id=>n.woods.some(w=>w.id===id),first=n.woods[0].id;
 for(const k of ['frame','grid','strip'])if(!has(n[k].wood))n[k].wood=first;
 S=n;const lay=layout(),pl=lib(L);
 for(const [k,v] of Object.entries(o.cells||{})){
  if(v&&v.p==='vslat'&&L==='sq')v={...v,p:'hslat',a:1};
  if(!lay.map.has(k)||!v||!pl[v.p])continue;
  const c={p:v.p};if(typeof v.w==='string'&&has(v.w))c.w=v.w;if(Number.isFinite(+v.t)&&+v.t>0)c.t=clamp(+v.t,.5,40);
  const na=L==='tri'?3:4;if(Number.isInteger(v.a)&&v.a>0&&v.a<na)c.a=v.a;
  n.cells[k]=c;
 }
 return n;
}
function loadText(t){
 try{const o=JSON.parse(t);snapshot();normalize(o);B.p=defaultPat(S.lattice);full();toast('Loaded “'+S.name+'”');}
 catch(e){hist.pop();toast('Could not load: '+e.message);}
}
const slug=()=>(S.name||'kumiko').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'kumiko';
const jsonText=()=>JSON.stringify(S,null,1);
function svgString(){
 const el=$('#svg').cloneNode(true);el.querySelectorAll('.hits').forEach(n=>n.remove());el.removeAttribute('role');el.removeAttribute('aria-label');
 const vb=el.getAttribute('viewBox').split(' ').map(Number);
 el.setAttribute('xmlns','http://www.w3.org/2000/svg');
 el.setAttribute('width',Math.round(vb[2]*2));el.setAttribute('height',Math.round(vb[3]*2));
 el.removeAttribute('id');el.removeAttribute('style');
 return '<?xml version="1.0" encoding="UTF-8"?>\n'+el.outerHTML;
}
async function pngBlob(){
 const url=URL.createObjectURL(new Blob([svgString()],{type:'image/svg+xml'}));
 const img=new Image();await new Promise((res,rej)=>{img.onload=res;img.onerror=()=>rej(new Error('render failed'));img.src=url;});
 const vb=$('#svg').getAttribute('viewBox').split(' ').map(Number),sc=2000/vb[2];
 const cv=document.createElement('canvas');cv.width=2000;cv.height=Math.round(vb[3]*sc);
 cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);URL.revokeObjectURL(url);
 return await new Promise((res,rej)=>cv.toBlob(b=>b?res(b):rej(new Error('PNG failed')),'image/png'));
}
async function saveBlob(filename,blob){
 let dl=null;try{dl=window.claude&&await window.claude.use('downloads');}catch(e){}
 if(dl){
  try{await dl.save({filename,data:blob});toast('Saved '+filename);return;}
  catch(e){
   if(/declin|cancel|denied|reject/i.test(String(e&&(e.code||e.message||e))))return toast('Save cancelled');
   try{await dl.save({filename,data:new Uint8Array(await blob.arrayBuffer())});toast('Saved '+filename);return;}catch(e2){}
  }
 }
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename;document.body.appendChild(a);a.click();a.remove();
 toast('Download requested — if nothing happens, use Copy JSON instead');
}
async function copyText(t){
 try{await navigator.clipboard.writeText(t);return true;}catch(e){}
 const ta=$('#io');ta.value=t;ta.select();try{return document.execCommand('copy');}catch(e){return false;}
}
let toastT;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('show'),2800);}

/* ---------- painting ---------- */
function mirrors(k){
 const c=LAY.map.get(k);if(!c)return [];const out=new Set([k]);const {cols,rows,lattice}=S;
 const add=(r,i)=>{const kk=r+','+i;if(LAY.map.has(kk))out.add(kk);};
 if(lattice==='sq'){
  if(B.mh)add(c.r,cols-1-c.c);if(B.mv)add(rows-1-c.r,c.c);if(B.mh&&B.mv)add(rows-1-c.r,cols-1-c.c);
 }else{
  const ci=S.rot?rows:cols,ri=S.rot?cols:rows,mh=S.rot?B.mv:B.mh,mv=S.rot?B.mh:B.mv,okV=ri%2===0;
  if(mh)add(c.r,2*ci-c.c-2);
  if(mv&&okV)add(ri-1-c.r,c.c);
  if(mh&&mv&&okV)add(ri-1-c.r,2*ci-c.c-2);
 }
 return [...out];
}
function applyBrush(d,mir){
 if(B.useP)d.p=B.p;
 if(B.useW){if(B.w==='default')delete d.w;else d.w=B.w;}
 if(B.useT){if(B.t==='default')delete d.t;else d.t=+B.t;}
 if(B.useA){const n=S.lattice==='tri'?3:4,a=mir?(n-B.a)%n:B.a;if(a)d.a=a;else delete d.a;}
}
function paintCell(k,first){
 if(B.tool==='pick'){const d=S.cells[k]||{p:'none'};B.p=d.p||'none';B.w=d.w||'default';B.t=d.t?String(d.t):'default';B.a=d.a||0;B.useA=!!d.a;B.useP=true;B.useW=!!d.w;B.useT=!!d.t;B.tool='paint';syncUI();return;}
 const n=S.lattice==='tri'?3:4;let na=null,tool=B.tool;
 // clicking a cell that already holds the brush's pattern rotates it one step instead
 if(first&&tool==='paint'&&B.useP&&B.p!=='none'&&(S.cells[k]||{}).p===B.p)tool='rotate';
 if(tool==='rotate'){const d0=S.cells[k]||{p:'none'};na=((d0.a||0)+1)%n;}
 for(const kk of mirrors(k)){
  const d=S.cells[kk]||(S.cells[kk]={p:'none'}),mir=kk!==k;
  if(tool==='erase'){d.p='none';delete d.w;delete d.t;delete d.a;}
  else if(tool==='rotate'){const a=mir?(n-na)%n:na;if(a)d.a=a;else delete d.a;}
  else applyBrush(d,mir);
  redrawCell(kk);
 }
}
function fillAll(partnerMode){
 mutate(()=>{
  for(const c of LAY.cells){
   const d=S.cells[c.k]||(S.cells[c.k]={p:'none'});
   const alt=partnerMode&&(S.lattice==='sq'?(c.r+c.c)%2===1:!c.up);
   if(alt){d.p=B.partner;}else applyBrush(d,false);
  }
 });
}

/* ---------- presets ---------- */
const PRESETS={
 shoji:{n:'Classic shoji (plain koshi)',f(){const s=defaults();Object.assign(s,{lattice:'sq',name:'Shoji screen',cols:5,rows:12,cell:60});s.frame={width:28,wood:'hinoki'};s.grid={width:7,wood:'hinoki'};s.strip.wood='hinoki';return [s,()=>'none'];}},
 shojig3:{n:'Shoji with fine 3×3 koshi',f(){const s=defaults();Object.assign(s,{lattice:'sq',name:'Fine koshi shoji',cols:4,rows:9,cell:90});s.frame={width:30,wood:'hinoki'};s.grid={width:8,wood:'hinoki'};s.strip={width:3,wood:'hinoki'};return [s,()=>'g3'];}},
 asanoha:{n:'Asanoha panel (60° lattice)',f(){const s=defaults();Object.assign(s,{name:'Asanoha panel',lattice:'tri',cols:6,rows:12,cell:90});s.frame={width:26,wood:'keyaki'};s.grid={width:5,wood:'sugi'};s.strip={width:3,wood:'hinoki'};return [s,()=>'asanoha'];}},
 checker:{n:'Checker: star / diamond, two woods',f(){const s=defaults();Object.assign(s,{lattice:'sq',name:'Checker panel',cols:8,rows:8,cell:70});s.frame={width:26,wood:'walnut'};s.grid={width:7,wood:'walnut'};s.strip={width:3.5,wood:'hinoki'};return [s,c=>(c.r+c.c)%2?{p:'diacross',w:'sugi'}:{p:'star',w:'kiri'}];}},
 ranma:{n:'Ranma transom (wide, mirrored)',f(){const s=defaults();Object.assign(s,{lattice:'sq',name:'Ranma transom',cols:14,rows:4,cell:60});s.frame={width:30,wood:'kuro'};s.grid={width:6,wood:'kuro'};s.strip={width:3,wood:'sugi'};
  return [s,c=>{const m=Math.min(c.c,13-c.c);return {p:['rays','hemp','diacross','star'][m%4],w:m%2?'kiri':'hinoki'};}];}},
 stars:{n:'Yaeasa & inner triangle, dark',f(){const s=defaults();Object.assign(s,{name:'Dark triangles',lattice:'tri',cols:5,rows:10,cell:100});s.bg='glow';s.frame={width:24,wood:'kuro'};s.grid={width:6,wood:'kuro'};s.strip={width:3,wood:'cherry'};return [s,c=>c.up?{p:'innerasa'}:{p:'yaeasa',w:'kiri'}];}},
 sampler:{n:'Pattern sampler (square)',f(){const s=defaults();Object.assign(s,{lattice:'sq',name:'Pattern sampler',cols:4,rows:4,cell:90});s.frame={width:24,wood:'keyaki'};s.grid={width:8,wood:'sugi'};s.strip={width:4,wood:'hinoki'};const ids=Object.keys(SQ);return [s,c=>({p:ids[(c.r*4+c.c+0)%ids.length]})];}}
};
function applyPreset(id){
 const P=PRESETS[id];if(!P)return;
 snapshot();const [s,fn]=P.f();S=s;LAY=layout();
 for(const c of LAY.cells){const r=fn(c);S.cells[c.k]=typeof r==='string'?{p:r}:r;}
 B.p=defaultPat(S.lattice);if(S.lattice==='sq'&&B.p==='diacross')B.p='star';
 full();toast('Loaded preset: '+P.n);
}
function newBlank(){
 snapshot();S=defaults();LAY=layout();for(const c of LAY.cells)S.cells[c.k]={p:'none'};B.p=defaultPat(S.lattice);full();
}

/* ---------- events ---------- */
function bindNum(id,get,set,lo,hi){
 $('#'+id).addEventListener('change',e=>{const v=clamp(+e.target.value||lo,lo,hi);if(v===get()){e.target.value=v;return;}mutate(()=>set(v));});
}
function prune(){LAY=layout();for(const k of Object.keys(S.cells))if(!LAY.map.has(k))delete S.cells[k];for(const c of LAY.cells)if(!S.cells[c.k])S.cells[c.k]={p:'none'};}
function init(){
 $('#preset').innerHTML='<option value="">Choose…</option>'+Object.entries(PRESETS).map(([k,v])=>`<option value="${k}">${v.n}</option>`).join('');
 $('#preset').onchange=e=>{if(e.target.value)applyPreset(e.target.value);e.target.value='';};
 $('#name').addEventListener('change',e=>mutate(()=>{S.name=e.target.value.trim()||'Untitled panel';}));
 const setLat=l=>{if(S.lattice===l)return;mutate(()=>{S.lattice=l;S.rot=false;S.cells={};B.p=defaultPat(l);if(l==='tri'){S.cell=Math.max(S.cell,70);}LAY=layout();for(const c of LAY.cells)S.cells[c.k]={p:defaultPat(l)};});};
 $('#rot').onchange=e=>mutate(()=>{S.rot=e.target.checked;[S.cols,S.rows]=[S.rows,S.cols];});
 $('#latSq').onclick=()=>setLat('sq');$('#latTri').onclick=()=>setLat('tri');
 bindNum('cols',()=>S.cols,v=>{S.cols=Math.round(v);prune();},1,60);
 bindNum('rows',()=>S.rows,v=>{S.rows=Math.round(v);prune();},1,80);
 bindNum('cell',()=>S.cell,v=>{S.cell=v;},15,300);
 bindNum('fw',()=>S.frame.width,v=>{S.frame.width=v;},0,120);
 bindNum('gridW',()=>S.grid.width,v=>{S.grid.width=v;},.5,40);
 bindNum('stripW',()=>S.strip.width,v=>{S.strip.width=v;},.5,30);
 $('#frameWood').onchange=e=>mutate(()=>{S.frame.wood=e.target.value;});
 $('#gridWood').onchange=e=>mutate(()=>{S.grid.wood=e.target.value;});
 $('#stripWood').onchange=e=>mutate(()=>{S.strip.wood=e.target.value;});
 $('#bg').onchange=e=>mutate(()=>{S.bg=e.target.value;});
 $('#grain').onchange=e=>mutate(()=>{S.grain=e.target.checked;});
 $('#dims').onchange=e=>mutate(()=>{S.dims=e.target.checked;});
 $('#bWood').onchange=e=>{B.w=e.target.value;B.useW=true;syncUI();};
 $('#bWidth').onchange=e=>{B.t=e.target.value;B.useT=true;syncUI();};
 $('#bAngle').onchange=e=>{B.a=+e.target.value;B.useA=true;syncUI();};
 for(const id of ['useP','useW','useT','useA'])$('#'+id).onchange=e=>{B[id]=e.target.checked;};
 $('#partner').onchange=e=>{B.partner=e.target.value;};
 $('#pats').onclick=e=>{const b=e.target.closest('.pat');if(!b)return;B.p=b.dataset.p;B.useP=true;if(B.tool!=='paint')B.tool='paint';syncUI();};
 for(const [id,t] of [['tPaint','paint'],['tErase','erase'],['tPick','pick'],['tRot','rotate']])$('#'+id).onclick=()=>{B.tool=t;syncUI();};
 $('#mH').onclick=()=>{B.mh=!B.mh;syncUI();};$('#mV').onclick=()=>{B.mv=!B.mv;syncUI();};
 $('#tLight').onclick=toggleLit;
 $('#t3d').onclick=open3D;
 bindNum('dF',()=>S.depth.frame,v=>{S.depth.frame=v;},3,200);bindNum('dG',()=>S.depth.grid,v=>{S.depth.grid=v;},2,200);bindNum('dS',()=>S.depth.strip,v=>{S.depth.strip=v;},1,200);
 for(const id of ['dF','dG','dS'])$('#'+id).addEventListener('change',()=>{if(T3.on&&T3.lib){build3D();sync3D();}});
 $('#v3stl').onclick=()=>export3D('stl');$('#v3glb').onclick=()=>export3D('glb');$('#v3close').onclick=close3D;$('#v3reset').onclick=()=>T3.lib&&frame3D();
 $('#v3front').onclick=()=>{T3.lit=false;sync3D();};$('#v3back').onclick=()=>{T3.lit=true;sync3D();};$('#v3paper').onchange=()=>T3.lib&&sync3D();
 $('#picFile').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)loadPic(f);};
 $('#picGo').onclick=()=>picGenerate(false);
 let picT;const picLive=()=>{clearTimeout(picT);picT=setTimeout(()=>{if(PIC.img&&PIC.mark===hist.length)picGenerate(true);else picPreview();},140);};
 for(const id of ['picBri','picCon'])$('#'+id).addEventListener('input',picLive);
 for(const id of ['picDith','picVary','picInv','picStain','picFit'])$('#'+id).addEventListener('change',picLive);
 $('#picWood').onchange=e=>{PIC.wood=e.target.value;picLive();};
 $('#picPal').onclick=e=>{const b=e.target.closest('[data-pp]');if(!b)return;const id=b.dataset.pp;PIC.off.has(id)?PIC.off.delete(id):PIC.off.add(id);renderPicPal();picLive();};
 for(const [id,k] of [['lBright','bright'],['lWarm','warm'],['lRoom','room']])$('#'+id).addEventListener('input',e=>{VIEW[k]=+e.target.value;applyLight();saveV();});
 $('#undo').onclick=undo;$('#redo').onclick=redo;
 $('#fillAll').onclick=()=>fillAll(false);$('#checker').onclick=()=>fillAll(true);
 // woods palette
 let pend=false;
 $('#woods').addEventListener('input',e=>{const i=e.target.dataset.wi;if(i==null)return;if(!pend){snapshot();pend=true;}
  S.woods[i][e.target.dataset.f]=e.target.value;
  if(e.target.dataset.f==='color'){render();}
 });
 $('#woods').addEventListener('change',e=>{pend=false;full();});
 $('#woods').addEventListener('click',e=>{const i=e.target.dataset.wdel;if(i==null)return;if(S.woods.length<2)return toast('Keep at least one wood');
  mutate(()=>{const [w]=S.woods.splice(+i,1),fb=S.woods[0].id;
   for(const k of ['frame','grid','strip'])if(S[k].wood===w.id)S[k].wood=fb;
   for(const d of Object.values(S.cells))if(d.w===w.id)delete d.w;});});
 $('#addWood').onclick=()=>mutate(()=>{let n=1;while(S.woods.some(w=>w.id==='custom'+n))n++;S.woods.push({id:'custom'+n,name:'Custom stain '+n,color:'#8c5a34'});});
 // save / load
 $('#dlJson').onclick=()=>saveBlob(slug()+'.kumiko.json',new Blob([jsonText()],{type:'application/json'}));
 $('#cpJson').onclick=async()=>{const t=jsonText();$('#io').value=t;toast(await copyText(t)?'JSON copied':'Select the text box and copy it');};
 $('#dlSvg').onclick=()=>saveBlob(slug()+'.svg',new Blob([svgString()],{type:'image/svg+xml'}));
 $('#dlPng').onclick=async()=>{try{saveBlob(slug()+'.png',await pngBlob());}catch(e){toast('PNG export failed: '+e.message);}};
 $('#loadTxt').onclick=()=>{const t=$('#io').value.trim();if(!t)return toast('Paste JSON first');loadText(t);$('#fileDlg').close();};
 $('#reset').onclick=()=>{newBlank();$('#fileDlg').close();};
 const dlg=$('#fileDlg');
 $('#fNew').onclick=()=>{newBlank();toast('New blank panel. Ctrl+Z brings the old one back');};
 $('#fOpen').onclick=()=>$('#file').click();
 $('#fSave').onclick=()=>$('#dlJson').click();
 $('#fMore').onclick=()=>dlg.showModal();
 $('#fileDlgX').onclick=()=>dlg.close();
 dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close();});
 $('#file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(f){$('#fileDlg').close();loadText(await f.text());}};
 const drop=$('#drop');let dc=0;
 addEventListener('dragenter',e=>{e.preventDefault();dc++;drop.style.display='flex';});
 addEventListener('dragleave',e=>{dc=Math.max(0,dc-1);if(!dc)drop.style.display='none';});
 addEventListener('dragover',e=>e.preventDefault());
 addEventListener('pointerdown',e=>{if(!e.target.closest('.wpick'))closeWoodPicks();});
 $('#ver').textContent='v'+VERSION;
 addEventListener('drop',async e=>{e.preventDefault();dc=0;drop.style.display='none';const f=e.dataTransfer.files[0];if(f){if(/^image\//.test(f.type))loadPic(f);else loadText(await f.text());}});
 addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&!e.altKey&&/^[so]$/i.test(e.key)&&!T3.on){e.preventDefault();$(e.key.toLowerCase()==='s'?'#dlJson':'#file').click();return;}
  if($('#fileDlg').open)return;
  if(/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))return;
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo();}
  else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'){e.preventDefault();redo();}
  else if(e.key==='Escape'&&document.querySelector('.wpick.open'))closeWoodPicks();
  else if(e.key==='Escape'&&T3.on)close3D();
  else if(T3.on)return;
  else if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.key.toLowerCase()==='l'){e.preventDefault();toggleLit();}
  else if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&({b:1,e:1,i:1,r:1})[e.key.toLowerCase()]){e.preventDefault();B.tool={b:'paint',e:'erase',i:'pick',r:'rotate'}[e.key.toLowerCase()];syncUI();}
  else if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.key==='3'){e.preventDefault();open3D();}});
 // canvas painting
 const svg=$('#svg');let down=false,last=null;
 const hitAt=e=>{const el=document.elementFromPoint(e.clientX,e.clientY);return el&&el.dataset&&el.dataset.k;};
 svg.addEventListener('pointerdown',e=>{if(e.button>0)return;const k=hitAt(e);if(!k)return;
  if(B.tool!=='pick')snapshot();down=true;last=k;try{svg.setPointerCapture(e.pointerId);}catch(_){}paintCell(k,true);});
 svg.addEventListener('pointermove',e=>{if(!down)return;const k=hitAt(e);if(k&&k!==last){last=k;paintCell(k);}});
 const end=()=>{if(!down)return;down=false;last=null;renderMats();$('#undo').disabled=!hist.length;$('#redo').disabled=!fut.length;save();};
 svg.addEventListener('pointerup',end);svg.addEventListener('pointercancel',end);
}

/* ---------- picture → kumiko ---------- */
const PIC={img:null,off:new Set(['slats','hslat']),wood:null,mark:-1};
const OPEN=new Map();
function polyPath(x,poly){x.beginPath();poly.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath();}
function cellOpen(id,w){ // fraction of a cell's area that lets light through (lattice + infill strips)
 const L=S.lattice,gw=S.grid.width,s=S.cell,key=[L,id,w,gw,s].join('|');if(OPEN.has(key))return OPEN.get(key);
 const h=L==='sq'?s:s*SQRT3_2,R=140,k=R/s;
 const g=L==='sq'?{x:0,y:0,w:s,h:s,poly:[[0,0],[s,0],[s,s],[0,s]]}:{pts:[[s/2,0],[0,h],[s,h]]},poly=g.poly||g.pts;
 const cv=document.createElement('canvas');cv.width=R;cv.height=Math.ceil(h*k);
 const x=cv.getContext('2d',{willReadFrequently:true});x.setTransform(k,0,0,k,0,0);
 x.fillStyle='#fff';polyPath(x,poly);x.fill();
 const px=()=>x.getImageData(0,0,cv.width,cv.height).data;let d=px(),area=0,lit=0;
 for(let i=3;i<d.length;i+=4)if(d[i]>127)area++;
 x.save();polyPath(x,poly);x.clip();x.strokeStyle='#000';x.lineWidth=gw;polyPath(x,poly);x.stroke();
 x.fillStyle='#000';for(const pg of cellPolys(L,id,g,0,w,gw)){polyPath(x,pg);x.fill();}
 x.restore();d=px();for(let i=0;i<d.length;i+=4)if(d[i+3]>127&&d[i]>127)lit++;
 const o=area?lit/area:0;OPEN.set(key,o);return o;
}
function picTones(){
 const L=S.lattice,ids=Object.keys(lib(L)).filter(id=>!PIC.off.has(id));
 const ws=$('#picVary').checked?[2,3,4,5,6,8].filter(w=>w<S.cell*.2):[S.strip.width];
 const t=[];for(const id of ids)for(const w of (id==='none'?[S.strip.width]:ws))t.push({id,w,q:Math.pow(cellOpen(id,w),1/2.2)});
 if(t.length<2)return null;
 const lo=Math.min(...t.map(a=>a.q)),hi=Math.max(...t.map(a=>a.q));if(hi-lo<1e-3)return null;
 for(const a of t)a.n=(a.q-lo)/(hi-lo);
 return t.sort((a,b)=>a.n-b.n);
}
function picLuma(W,H){ // picture centre-cropped to the panel's shape, as 0..1 brightness
 const img=PIC.img,sc=360/Math.max(W,H),cw=Math.max(2,Math.round(W*sc)),ch=Math.max(2,Math.round(H*sc));
 const iw=img.naturalWidth,ih=img.naturalHeight,pr=W/H;let sx=0,sy=0,sw=iw,sh=ih;
 if(iw/ih>pr){sw=ih*pr;sx=(iw-sw)/2;}else{sh=iw/pr;sy=(ih-sh)/2;}
 const cv=document.createElement('canvas');cv.width=cw;cv.height=ch;const x=cv.getContext('2d',{willReadFrequently:true});
 x.drawImage(img,sx,sy,sw,sh,0,0,cw,ch);const d=x.getImageData(0,0,cw,ch).data,lum=new Float32Array(cw*ch);
 for(let i=0;i<lum.length;i++)lum[i]=(.2126*d[i*4]+.7152*d[i*4+1]+.0722*d[i*4+2])/255;
 return {lum,cw,ch,sc};
}
function picAdjust(vals){ // auto-levels, then brightness / contrast / invert
 const srt=[...vals].sort((a,b)=>a-b),lo=srt[Math.floor(srt.length*.02)],hi=srt[Math.ceil(srt.length*.98)-1]||1;
 const g=Math.pow(2,-(+$('#picBri').value)/40),c=Math.pow(2,(+$('#picCon').value)/25),inv=$('#picInv').checked;
 return vals.map(v=>{v=hi-lo>.02?(v-lo)/(hi-lo):.5;v=clamp(v,0,1);v=Math.pow(v,g);v=clamp(.5+(v-.5)*c,0,1);return inv?1-v:v;});
}
function inPoly(x,y,P){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const [xi,yi]=P[i],[xj,yj]=P[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c;}return c;}
function picPreview(){
 const cv=$('#picCv');if(!PIC.img){cv.style.display='none';return;}
 const L=layout(),{lum,cw,ch}=picLuma(L.W,L.H),v=picAdjust(Array.from(lum));
 cv.width=cw;cv.height=ch;const x=cv.getContext('2d'),im=x.createImageData(cw,ch);
 v.forEach((g,i)=>{const b=Math.round(g*255);im.data[i*4]=b;im.data[i*4+1]=Math.round(b*.93);im.data[i*4+2]=Math.round(b*.8);im.data[i*4+3]=255;});
 x.putImageData(im,0,0);cv.style.display='block';
}
function fitRows(){
 const ar=PIC.img.naturalWidth/PIC.img.naturalHeight;let best=S.rows,be=1e9;
 for(let r=1;r<=80;r++){S.rows=r;const l=layout(),e=Math.abs(Math.log(l.W/l.H/ar));if(e<be){be=e;best=r;}}
 S.rows=best;prune();
}
function picGenerate(live){
 if(!PIC.img)return toast('Choose a picture first');
 const tones=picTones();if(!tones)return toast('Leave at least two patterns with different density switched on');
 if(!(live&&PIC.mark===hist.length))snapshot();
 if($('#picFit').checked)fitRows();
 LAY=layout();const {W,H,cells}=LAY,{lum,cw,ch,sc}=picLuma(W,H);
 const raw=cells.map(c=>{const P=c.poly,xs=P.map(p=>p[0]),ys=P.map(p=>p[1]);
  const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),st=Math.max((x1-x0)/7,1/sc);
  let sum=0,n=0;
  for(let y=y0+st/2;y<y1;y+=st)for(let x=x0+st/2;x<x1;x+=st)if(inPoly(x,y,P)){
   const i=clamp(Math.floor(y*sc),0,ch-1)*cw+clamp(Math.floor(x*sc),0,cw-1);sum+=lum[i];n++;}
  if(!n){const cx=(x0+x1)/2,cy=(y0+y1)/2;sum=lum[clamp(Math.floor(cy*sc),0,ch-1)*cw+clamp(Math.floor(cx*sc),0,cw-1)];n=1;}
  return sum/n;});
 const val=picAdjust(raw),dith=$('#picDith').checked,stain=$('#picStain').checked&&PIC.wood;
 // process in reading order, spreading each cell's rounding error onto nearby unprocessed cells
 const cen=cells.map(c=>[c.poly.reduce((a,p)=>a+p[0],0)/c.poly.length,c.poly.reduce((a,p)=>a+p[1],0)/c.poly.length]);
 const band=S.lattice==='sq'?S.cell:S.cell*.29;
 const ord=cells.map((_,i)=>i).sort((a,b)=>Math.round(cen[a][1]/band)-Math.round(cen[b][1]/band)||cen[a][0]-cen[b][0]);
 const rank=new Int32Array(cells.length);ord.forEach((i,r)=>rank[i]=r);
 const bs=S.cell*1.15,grid=new Map(),bk=(x,y)=>Math.floor(x/bs)+','+Math.floor(y/bs);
 cen.forEach(([x,y],i)=>{const k=bk(x,y);(grid.get(k)||grid.set(k,[]).get(k)).push(i);});
 const err=new Float32Array(cells.length);
 for(const i of ord){
  const v=clamp(val[i]+err[i],0,1);let best=tones[0];for(const t of tones)if(Math.abs(t.n-v)<Math.abs(best.n-v))best=t;
  const d={p:best.id};if(best.w!==S.strip.width)d.t=best.w;if(stain&&val[i]<.2)d.w=PIC.wood;
  S.cells[cells[i].k]=d;
  if(!dith)continue;
  const e=(v-best.n)*.9,[cx,cy]=cen[i],gx=Math.floor(cx/bs),gy=Math.floor(cy/bs),nb=[];
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const j of grid.get((gx+a)+','+(gy+b))||[]){
   if(rank[j]<=rank[i])continue;const dd=Math.hypot(cen[j][0]-cx,cen[j][1]-cy);if(dd<bs)nb.push([j,1/dd]);}
  const ws=nb.reduce((a,q)=>a+q[1],0);for(const [j,w] of nb)err[j]+=e*w/ws;
 }
 render();syncUI();save();picPreview();PIC.mark=hist.length;
 if(!live)toast(`Generated ${cells.length} cells from the picture — Ctrl+Z undoes it`);
}
function renderPicPal(){
 const L=S.lattice,ids=Object.keys(lib(L)).map(id=>[id,cellOpen(id,S.strip.width)]).sort((a,b)=>b[1]-a[1]);
 $('#picPal').innerHTML=ids.map(([id,o])=>`<button class="pat${PIC.off.has(id)?' off':''}" data-pp="${id}" title="${esc(lib(L)[id].n)}">${thumb(L,id)}<small>${Math.round(o*100)}%</small></button>`).join('');
 const dk=[...S.woods].sort((a,b)=>{const l=h=>{const n=parseInt(h.slice(1),16);return (n>>16)*.3+((n>>8)&255)*.59+(n&255)*.11;};return l(a.color)-l(b.color);})[0];
 if(!S.woods.some(w=>w.id===PIC.wood))PIC.wood=dk&&dk.id;
 $('#picWood').innerHTML=woodOpts(false);$('#picWood').value=PIC.wood;refreshWoodPicks();
}
function loadPic(file){
 const url=URL.createObjectURL(file),img=new Image();
 img.onload=()=>{PIC.img=img;PIC.mark=-1;$('#picInfo').textContent=`${file.name||'picture'} · ${img.naturalWidth}×${img.naturalHeight}`;$('#picSec').open=true;picPreview();toast('Picture loaded — press Generate');};
 img.onerror=()=>toast('Could not read that image');img.src=url;
}

/* ---------- 3D preview (three.js, loaded on first use) ---------- */
const T3={lib:null,on:false,lit:null};
function insetPoly(P,d){ // convex polygon shrunk by d on every side
 let ar=0;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];ar+=p[0]*q[1]-q[0]*p[1];}const sg=ar>0?1:-1,n=P.length;
 const L=P.map((p,i)=>{const q=P[(i+1)%n],dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy),nx=-dy/l*sg,ny=dx/l*sg;return [p[0]+nx*d,p[1]+ny*d,dx,dy];});
 return L.map((a,i)=>{const b=L[(i+n-1)%n],den=b[2]*a[3]-b[3]*a[2];if(Math.abs(den)<1e-9)return [a[0],a[1]];const t=((a[0]-b[0])*a[3]-(a[1]-b[1])*a[2])/den;return [b[0]+b[2]*t,b[1]+b[3]*t];});
}
// lengthen a lattice line at both ends, so its square-cut ends sit outside the panel and get clipped flush
function extLine([x1,y1,x2,y2],e){const dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy)||1,ux=dx/L*e,uy=dy/L*e;return [x1-ux,y1-uy,x2+ux,y2+uy];}
function stripPts([x1,y1,x2,y2],w){const dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy);if(L<1e-6)return null;const nx=-dy/L*w/2,ny=dx/L*w/2;return [[x1+nx,y1+ny],[x2+nx,y2+ny],[x2-nx,y2-ny],[x1-nx,y1-ny]];}
async function open3D(){
 $('#v3').style.display='flex';T3.on=true;$('#v3msg').textContent='';
 if(!T3.lib){$('#v3msg').textContent='Loading three.js…';
  try{const THREE=await import('three'),{OrbitControls}=await import('three/addons/controls/OrbitControls.js'),{mergeGeometries}=await import('three/addons/utils/BufferGeometryUtils.js');
   T3.lib={THREE,OrbitControls,mergeGeometries};init3D();}
  catch(e){$('#v3msg').textContent='The 3D preview needs an internet connection to load three.js.';return;}
  $('#v3msg').textContent='';}
 if(T3.lit===null)T3.lit=VIEW.lit;
 build3D();sync3D();resize3D();frame3D();loop3D();
}
function close3D(){T3.on=false;$('#v3').style.display='none';}
function init3D(){
 const {THREE,OrbitControls}=T3.lib,el=$('#v3cv');
 const r=new THREE.WebGLRenderer({antialias:true});r.setPixelRatio(Math.min(devicePixelRatio,2));r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;
 r.toneMapping=THREE.ACESFilmicToneMapping;el.appendChild(r.domElement);
 const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(35,1,1,200000),ctl=new OrbitControls(cam,r.domElement);ctl.enableDamping=true;
 const hemi=new THREE.HemisphereLight(0xfff4e6,0x6b5c4c,1.1),key=new THREE.DirectionalLight(0xfff1dc,2.2),back=new THREE.PointLight(0xffc98a,0,0,0);
 key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-0.0004;scene.add(hemi,key,key.target,back);
 Object.assign(T3,{r,scene,cam,ctl,hemi,key,back,group:null});
 new ResizeObserver(resize3D).observe(el);
}
function resize3D(){if(!T3.r)return;const el=$('#v3cv'),w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;T3.r.setSize(w,h,false);T3.cam.aspect=w/h;T3.cam.updateProjectionMatrix();}
function loop3D(){if(!T3.on||T3.looping)return;T3.looping=true;const tick=()=>{if(!T3.on){T3.looping=false;return;}T3.ctl.update();T3.r.render(T3.scene,T3.cam);requestAnimationFrame(tick);};tick();}
function build3D(){
 const {THREE,mergeGeometries}=T3.lib;
 if(T3.group){T3.scene.remove(T3.group);T3.group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});}
 LAY=layout();const {W,H,cells,lat}=LAY,f=S.frame.width,gw=S.grid.width;
 const DF=S.depth.frame,DG=S.depth.grid,DS=S.depth.strip;  // frame, lattice and infill depths (mm)
 const g2=gw/2,rect=[[g2,g2],[W-g2,g2],[W-g2,H-g2],[g2,H-g2]],geos=[],col=new THREE.Color();let nth=0;
 const add=(pts,hex,depth,holes)=>{
  let a=0;for(let i=0;i<pts.length;i++){const p=pts[i],q=pts[(i+1)%pts.length];a+=p[0]*q[1]-q[0]*p[1];}if(Math.abs(a)<.02)return;
  const sh=new THREE.Shape(pts.map(([x,y])=>new THREE.Vector2(x-W/2,H/2-y)));
  if(holes)for(const hp of holes)sh.holes.push(new THREE.Path(hp.map(([x,y])=>new THREE.Vector2(x-W/2,H/2-y))));
  if(!holes)depth+=((nth++)%5-2)*.12;
  const g=new THREE.ExtrudeGeometry(sh,{depth,bevelEnabled:false,curveSegments:1});g.translate(0,0,-depth/2);
  col.set(hex);const j=1+(Math.random()-.5)*.1,n=g.attributes.position.count,c=new Float32Array(n*3);
  for(let i=0;i<n;i++){c[i*3]=col.r*j;c[i*3+1]=col.g*j;c[i*3+2]=col.b*j;}g.setAttribute('color',new THREE.BufferAttribute(c,3));geos.push(g);};
 // lattice
 for(const l of lat){const p=stripPts(extLine(l,gw),gw);if(p){const c=clipPoly(p,rect);if(c.length>2)add(c,woodColor(S.grid.wood),DG);}}
 // infill
 for(const c of cells){const d=S.cells[c.k];if(!d||!d.p||d.p==='none')continue;const w=d.t||S.strip.width,hex=woodColor(d.w||S.strip.wood);
  const inner=insetPoly(cellPts(c),gw/2);
  for(const pg of cellPolys(S.lattice,d.p,c,d.a||0,w,gw)){const q=clipPoly(clipPoly(pg,inner),rect);if(q.length>2)add(q,hex,DS);}}
 // frame
 if(f>0)add([[g2-f,g2-f],[W-g2+f,g2-f],[W-g2+f,H-g2+f],[g2-f,H-g2+f]],woodColor(S.frame.wood),DF,[[[g2,g2],[g2,H-g2],[W-g2,H-g2],[W-g2,g2]]]);
 const group=new THREE.Group();
 if(geos.length){const g=mergeGeometries(geos);geos.forEach(x=>x.dispose());
  const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.75,metalness:0}));m.castShadow=m.receiveShadow=true;group.add(m);T3.wood=m;}else T3.wood=null;
 const paper=new THREE.Mesh(new THREE.PlaneGeometry(W,H),new THREE.MeshStandardMaterial({color:0xf3ead6,roughness:.95,emissive:0xffd29a,emissiveIntensity:0,side:THREE.DoubleSide}));
 paper.position.z=-DG/2-.6;paper.receiveShadow=true;group.add(paper);T3.paper=paper;
 T3.scene.add(group);T3.group=group;T3.size=Math.max(W+2*f,H+2*f);
 const k=T3.key,R=T3.size;k.position.set(-R*.6,R*.8,R*1.4);k.target.position.set(0,0,0);
 Object.assign(k.shadow.camera,{left:-R*.8,right:R*.8,top:R*.8,bottom:-R*.8,near:1,far:R*5});k.shadow.camera.updateProjectionMatrix();
 T3.back.position.set(0,0,-R*.6);
}
function sync3D(){
 const {THREE}=T3.lib,lit=T3.lit,paperOn=$('#v3paper').checked;
 $('#v3front').classList.toggle('on',!lit);$('#v3back').classList.toggle('on',lit);
 T3.paper.visible=paperOn;
 T3.hemi.intensity=lit?.12:1;T3.key.intensity=lit?.25:2.2;
 T3.paper.material.emissiveIntensity=lit&&paperOn?1.6:0;T3.paper.material.color.set(lit?0xb8a888:0xf3ead6);
 T3.back.intensity=lit&&!paperOn?T3.size*T3.size*4:0;
 T3.scene.background=new THREE.Color(lit?0x0b0908:0x2a2522);
 T3.r.toneMappingExposure=lit?1.15:1;
}
async function export3D(kind){
 if(!T3.wood)return toast('Nothing to export');
 const {THREE}=T3.lib,name=slug();
 try{
  if(kind==='stl'){const {STLExporter}=await import('three/addons/exporters/STLExporter.js');
   const dv=new STLExporter().parse(T3.wood,{binary:true});saveBlob(name+'.stl',new Blob([dv],{type:'model/stl'}));}
  else{const {GLTFExporter}=await import('three/addons/exporters/GLTFExporter.js');
   const root=new THREE.Group(),w=T3.wood.clone();root.add(w);if(T3.paper.visible)root.add(T3.paper.clone());
   root.scale.setScalar(.001); // glTF units are metres
   const buf=await new GLTFExporter().parseAsync(root,{binary:true});saveBlob(name+'.glb',new Blob([buf],{type:'model/gltf-binary'}));}
 }catch(e){toast('Export failed: '+e.message);}
}
function frame3D(){const R=T3.size,d=R*1.75;T3.cam.near=R*.02;T3.cam.far=R*30;T3.cam.updateProjectionMatrix();T3.ctl.minDistance=R*.08;T3.ctl.maxDistance=R*8;T3.cam.position.set(R*.32,R*.12,d);T3.ctl.target.set(0,0,0);T3.ctl.update();}

/* ---------- language (English / Hungarian) ---------- */
// English is the source text everywhere. In Hungarian, a MutationObserver swaps visible text and
// title / aria-label / placeholder attributes through HU (exact strings) and HU_RX (strings with values).
let LANG=(()=>{try{const l=localStorage.getItem('kumiko.lang');if(l==='hu'||l==='en')return l;}catch(e){}
 const pref=(navigator.languages&&navigator.languages[0])||navigator.language||'en';return /^hu\b/i.test(pref)?'hu':'en';})();
// for text built in code (and stored wood names): show it in the current language
const tr=s=>LANG==='hu'?toHU(String(s)):(HU_REV[s]??s);
const I18N_ATTRS=['title','aria-label','placeholder'];
let i18nBusy=false;
function i18nText(n){if(n.__shown!==n.data)n.__en=n.data;const v=LANG==='hu'?toHU(n.__en):n.__en;if(v!==n.data)n.data=v;n.__shown=n.data;}
function i18nAttrs(el){if(!el.getAttribute)return;for(const a of I18N_ATTRS){if(!el.hasAttribute(a))continue;
 el.__enA=el.__enA||{};el.__shA=el.__shA||{};const cur=el.getAttribute(a);if(el.__shA[a]!==cur)el.__enA[a]=cur;
 const v=LANG==='hu'?toHU(el.__enA[a]):el.__enA[a];if(v!==cur)el.setAttribute(a,v);el.__shA[a]=v;}}
const skipI18n=el=>el.closest&&el.closest('#svg svg, #svg, textarea, script, style, .pat svg');
function i18nTree(root){
 if(root.nodeType===3){if(!skipI18n(root.parentElement||document.body))i18nText(root);return;}
 if(root.nodeType!==1||skipI18n(root))return;
 i18nAttrs(root);
 const w=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT,{acceptNode:n=>n.nodeType===1&&(n.tagName==='svg'||n.tagName==='TEXTAREA'||n.tagName==='SCRIPT'||n.tagName==='STYLE')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});
 let n;while((n=w.nextNode()))n.nodeType===3?i18nText(n):i18nAttrs(n);}
function i18nApply(){i18nBusy=true;try{i18nTree(document.body);}finally{i18nBusy=false;}
 document.documentElement.lang=LANG;document.title=LANG==='hu'?'Kumiko Tervező':'Kumiko Designer';
 document.querySelectorAll('.lang button').forEach(b=>{const on=b.dataset.lang===LANG;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);});}
new MutationObserver(ms=>{if(i18nBusy)return;i18nBusy=true;try{for(const m of ms){
  if(m.type==='childList')m.addedNodes.forEach(i18nTree);
  else if(m.type==='characterData')i18nText(m.target);
  else if(m.type==='attributes'&&!skipI18n(m.target))i18nAttrs(m.target);}}finally{i18nBusy=false;}})
 .observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:I18N_ATTRS});
function setLang(l){if(l===LANG)return;LANG=l;try{localStorage.setItem('kumiko.lang',l);}catch(e){}
 i18nApply();full();}

/* ---------- boot ---------- */
(function boot(){
 let loaded=false;
 try{const t=localStorage.getItem('kumiko.designer.v1');if(t){normalize(JSON.parse(t));loaded=true;}}catch(e){}
 if(!loaded){S=defaults();LAY=layout();
  for(const c of LAY.cells)S.cells[c.k]={p:defaultPat(S.lattice)};}
 B.p=S.lattice==='tri'?defaultPat('tri'):'star';init();render();syncUI();i18nApply();
 document.querySelectorAll('.lang button').forEach(b=>b.onclick=()=>setLang(b.dataset.lang));
 window.__kumiko={get S(){return S;},normalize,jsonText,applyPreset,svgString,layout:()=>LAY,B,paintCell,mutate,fillAll,undo,redo,loadText,setLat:l=>$(l==='tri'?'#latTri':'#latSq').click()};
})();
})();
