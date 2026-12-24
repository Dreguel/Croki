// Les accessoires de Croki. Chaque entrée : prix en pièces, et une fonction qui construit l'objet 3D.
const Tenues=(()=>{
  const T=THREE,m=(c,r=.45,x={})=>new T.MeshStandardMaterial({color:c,roughness:r,side:T.DoubleSide,...x}),or=()=>m('#ffc02e',.2,{metalness:.5});
  const mk=(g,geo,mat,x=0,y=0,z=0,s=1)=>{const o=new T.Mesh(geo,mat);o.position.set(x,y,z);Array.isArray(s)?o.scale.set(...s):o.scale.setScalar(s);o.castShadow=true;g.add(o);return o};
  const S=(n=28)=>new T.SphereGeometry(1,n,Math.round(n*.7)),demi=()=>new T.SphereGeometry(1,30,14,0,Math.PI*2,0,Math.PI/2),cyl=(a,b,h,n=32,o=false)=>new T.CylinderGeometry(a,b,h,n,1,o),tor=(R,r,arc=Math.PI*2)=>new T.TorusGeometry(R,r,12,40,arc);
  const tube=(pts,r,n=24)=>new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),n,r,10);
  const forme=(f,d=.05)=>new T.ExtrudeGeometry(f,{depth:d,bevelEnabled:true,bevelSize:.02,bevelThickness:.02,bevelSegments:2,curveSegments:14});
  const etoile=(R,r,n=5)=>{const s=new T.Shape();for(let i=0;i<n*2;i++){const a=Math.PI/2+i*Math.PI/n,q=i%2?r:R;s[i?'lineTo':'moveTo'](Math.cos(a)*q,Math.sin(a)*q)}s.closePath();return s};
  const coeur=k=>{const s=new T.Shape();s.moveTo(0,-.9*k);s.bezierCurveTo(-1.5*k,.1*k,-.9*k,1.1*k,0,.45*k);s.bezierCurveTo(.9*k,1.1*k,1.5*k,.1*k,0,-.9*k);return s};
  // branches de lunettes
  const branches=(g,mat)=>{for(const s of[-1,1])mk(g,tube([[s*.68,1.32,1.12],[s*.95,1.36,.8],[s*1.04,1.36,.3]],.03),mat)};
  const L={
  tete:[null,
   {p:0,f(g){const r=m('#e0202f',.7),b=m('#ffffff',.9);mk(g,tor(.47,.12),b,0,1.93,.02).rotation.x=Math.PI/2;const k=new T.ConeGeometry(.46,.95,26,8,true),q=k.attributes.position;for(let i=0;i<q.count;i++){const u=(q.getY(i)+.475)/.95;q.setX(i,q.getX(i)+u*u*.5);q.setY(i,q.getY(i)-u*u*.2)}k.computeVertexNormals();mk(g,k,r,0,2.4,0);mk(g,S(18),b,.52,2.66,0,.13)}},
   {p:60,f(g){const b=m('#2f7df0',.5),j=m('#ffd23a',.5);mk(g,demi(),b,0,1.88,.02,[.5,.42,.5]);const v=mk(g,cyl(.44,.44,.05),j,0,1.9,.56,[1,1,1.1]);v.rotation.x=.42;mk(g,S(12),j,0,2.3,.02,.06)}},
   {p:90,f(g){const b=m('#ffffff',.75);mk(g,cyl(.42,.4,.42),b,0,2.06,.02);for(let i=0;i<7;i++){const a=i/7*6.283;mk(g,S(16),b,Math.cos(a)*.32,2.42,Math.sin(a)*.32,.23)}mk(g,S(18),b,0,2.5,0,.32)}},
   {p:130,f(g){const n=m('#211d2e',.3),r=m('#e8304f',.5);mk(g,cyl(.72,.72,.05),n,0,1.95,.02);mk(g,cyl(.46,.4,.68),n,0,2.3,.02);mk(g,cyl(.425,.415,.13),r,0,2.05,.02)}},
   {p:180,f(g){const r=m('#e5293e',.28),b=m('#fff6e6',.6);mk(g,cyl(.3,.36,.25),b,0,2,.02);mk(g,demi(),r,0,2.08,.02,[.74,.52,.74]);mk(g,cyl(.72,.4,.04),b,0,2.07,.02);for(const[a,e]of[[0,.75],[1.25,.62],[2.5,.7],[3.8,.62],[5.05,.68],[0,1.5]]){const q=mk(g,S(14),b,Math.sin(a)*Math.cos(e)*.74,2.08+Math.sin(e)*.52,.02+Math.cos(a)*Math.cos(e)*.74,[.12,.12,.05]);q.lookAt(Math.sin(a)*3,2.08+Math.sin(e)*2.4,Math.cos(a)*3)}}},
   {p:240,f(g){const a=m('#a9b3c4',.25,{metalness:.55}),i=m('#ffefc9',.35);mk(g,demi(),a,0,1.86,.02,[.55,.52,.55]);mk(g,tor(.55,.06),or(),0,1.88,.02).rotation.x=Math.PI/2;mk(g,tor(.54,.045,Math.PI),or(),0,1.86,.02).rotation.y=Math.PI/2;for(const s of[-1,1]){const k=tube([[s*.46,2.05,.05],[s*.86,2.16,.08],[s*.92,2.62,.05]],.13,16),q=k.attributes.position,c=new T.CatmullRomCurve3([[s*.46,2.05,.05],[s*.86,2.16,.08],[s*.92,2.62,.05]].map(p=>new T.Vector3(...p)));for(let n=0;n<q.count;n++){const u=Math.floor(n/11)/16,o=c.getPointAt(u),f=1-u*.92;q.setXYZ(n,o.x+(q.getX(n)-o.x)*f,o.y+(q.getY(n)-o.y)*f,o.z+(q.getZ(n)-o.z)*f)}k.computeVertexNormals();mk(g,k,i)}}},
   {p:320,f(g){const o=mk(g,tor(.42,.06),m('#ffe36b',.2,{emissive:'#ffcf1f',emissiveIntensity:.7}),0,2.62,0);o.rotation.x=Math.PI/2-.3}},
   {p:400,f(g){const c=['#ff6fa8','#ffd23a','#5fe0c8','#7ab6ff','#c08bff'];for(let i=0;i<5;i++)mk(g,cyl(.2*(1-(i+1)/5.6),.2*(1-i/5.6),.2,20),m(c[i],.2),0,1.98+i*.19,.22+i*.03);for(let i=0;i<9;i++){const a=i/9*6.283;const f=mk(g,S(12),m(c[i%5],.6),Math.cos(a)*.42,1.93,.05+Math.sin(a)*.42,.11)}}}],
  yeux:[null,
   {p:50,f(g){const n=m('#2a2238',.3);for(const s of[-1,1])mk(g,tor(.37,.045),n,s*.4,1.3,1.13);mk(g,tube([[-.05,1.36,1.14],[0,1.4,1.17],[.05,1.36,1.14]],.035),n);branches(g,n)}},
   {p:90,f(g){const n=m('#17131f',.06),k=S(24);for(const s of[-1,1])mk(g,k,n,s*.39,1.28,1.04,[.38,.3,.13]);mk(g,tube([[-.72,1.5,1.0],[0,1.53,1.16],[.72,1.5,1.0]],.05),n);branches(g,n)}},
   {p:150,f(g){const a=m('#ff3d8b',.12,{transparent:true,opacity:.86});for(const s of[-1,1])mk(g,forme(etoile(.46,.24)),a,s*.42,1.28,1.08);const n=m('#ffe03a',.3);mk(g,tube([[-.12,1.32,1.12],[0,1.36,1.15],[.12,1.32,1.12]],.04),n);branches(g,n)}},
   {p:150,f(g){const a=m('#ff2f4e',.12,{transparent:true,opacity:.86});for(const s of[-1,1])mk(g,forme(coeur(.36)),a,s*.42,1.26,1.08);const n=m('#fff',.3);mk(g,tube([[-.12,1.32,1.12],[0,1.36,1.15],[.12,1.32,1.12]],.04),n);branches(g,n)}},
   {p:120,f(g){const n=m('#1c1826',.5);mk(g,S(24),n,.39,1.29,.93,[.4,.38,.24]);mk(g,tube([[.62,1.56,.86],[.2,1.72,1.0],[-.4,1.8,.85],[-.9,1.62,.35]],.045),n);mk(g,tube([[.68,1.2,.95],[.95,1.1,.62],[1.12,1.05,.2]],.045),n)}}],
  cou:[null,
   {p:40,f(g){const r=m('#e8304f',.45);for(const s of[-1,1]){const k=mk(g,new T.ConeGeometry(.2,.36,20),r,s*.2,.4,1.15,[1,1,.55]);k.rotation.z=s*Math.PI/2}mk(g,S(16),m('#b81c3a',.45),0,.4,1.18,.095)}},
   {p:80,f(g){const a=m('#ff5a3c',.85),b=m('#fff2d8',.85);mk(g,tube([[-1.1,.74,.1],[-.95,.56,.62],[-.5,.42,1.05],[0,.37,1.19],[.5,.42,1.05],[.95,.56,.62],[1.1,.74,.1]],.125,40),a);for(let i=0;i<4;i++){const q=mk(g,new T.BoxGeometry(.26,.13,.1),i%2?b:a,.44+i*.02,.3-i*.125,1.2-i*.005);q.rotation.z=.1}}},
   {p:160,f(g){const r=m('#2f7df0',.5);for(const s of[-1,1])mk(g,tube([[s*.75,.72,.78],[s*.4,.5,1.12],[s*.06,.4,1.2]],.045),r);const d=mk(g,cyl(.21,.21,.06),or(),0,.27,1.2);d.rotation.x=Math.PI/2;mk(g,forme(etoile(.12,.055),.02),m('#fff3b8',.2),0,.27,1.24)}},
   {p:260,f(g){const r=m('#c4163c',.6),k=new T.CylinderGeometry(.72,1.5,1.55,40,8,true,Math.PI*.62,Math.PI*.76);const q=k.attributes.position;for(let i=0;i<q.count;i++){const a=Math.atan2(q.getX(i),q.getZ(i)),f=1+Math.sin(a*14)*.03*(1-(q.getY(i)+.78)/1.55);q.setX(i,q.getX(i)*f);q.setZ(i,q.getZ(i)*f)}k.computeVertexNormals();mk(g,k,r,0,.86,-.1,[1.12,1,1]);for(const s of[-1,1])mk(g,tube([[s*.95,1.1,.1],[s*.62,.62,.98],[s*.08,.44,1.17]],.05),or());mk(g,S(16),or(),0,.42,1.18,.11)}}],
  // pelages : couleur, ventre, motif (1 rayures, 2 taches, 3 arc-en-ciel)
  poil:[null,{p:100,c:'#3a3550',v:'#8f88ad',k:0},{p:100,c:'#f3f0ec',v:'#ffd9d2',k:0},{p:100,c:'#8a5cf0',v:'#dcc8ff',k:0},{p:100,c:'#22b98f',v:'#c5f7df',k:0},{p:220,c:'#ff8f1f',v:'#fff0d0',k:1},{p:260,c:'#f2bd55',v:'#fff2d2',k:2},{p:450,c:'#ff6a8a',v:'#ffffff',k:3}]};
  return{L,cats:['tete','yeux','cou','poil'],faire(cat,i){const g=new T.Group();if(i&&L[cat][i])L[cat][i].f(g);return g}};
})();
