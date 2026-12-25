// Toute la 3D : décor, plateau, tuiles, monstre, éclats. Aucune règle du jeu ici.
const MONDES=[
 {c1:'#2fd0d6',c2:'#0f8fae',plat:'#0b6480',creux:'#084a62',corps:'#ff5b38',ventre:'#ffb27a',vif:'#ffcf1f',iris:'#12a3b8'},
 {c1:'#ffc23a',c2:'#f5851d',plat:'#a8420d',creux:'#7c2d06',corps:'#1f93dd',ventre:'#9fe0ff',vif:'#ff3d78',iris:'#ff8a1f'},
 {c1:'#ff6f93',c2:'#d92a62',plat:'#861443',creux:'#610b2f',corps:'#ffc824',ventre:'#fff0a8',vif:'#2fe3d2',iris:'#2f7df0'},
 {c1:'#8fdc5a',c2:'#2f9e54',plat:'#125c3b',creux:'#0b432b',corps:'#ff6fb0',ventre:'#ffd3e6',vif:'#ffe03a',iris:'#27a35a'},
 {c1:'#4a68dd',c2:'#1c2c86',plat:'#111b5c',creux:'#0b1242',corps:'#ff8a1f',ventre:'#ffd79a',vif:'#6ff2ff',iris:'#1f9fe8'},
 {c1:'#f0502d',c2:'#a01220',plat:'#520713',creux:'#38040c',corps:'#35c9b0',ventre:'#c9fff0',vif:'#ffd23a',iris:'#ff7a1f'}];
const SKINS=[
 {niv:1,corps:['#fff6e6'],lettre:'#23314f',r:.22,m:0},
 {niv:2,corps:['#ff5d8f','#ffb02e','#35c6f0','#8bd450','#b07bff'],lettre:'#ffffff',r:.12,m:0},
 {niv:4,corps:['#6b3a1f','#7d4626'],lettre:'#ffe7c2',r:.3,m:0},
 {niv:6,corps:['#cdf3ff','#b4e8ff'],lettre:'#0a4f8a',r:.04,m:.12},
 {niv:9,corps:['#1c2233'],lettre:'#7dffb2',r:.4,m:.1,lueur:1},
 {niv:12,corps:['#c40f35','#a80c2d'],lettre:'#ffe9b8',r:.08,m:.25},
 {niv:16,corps:['#ffbe14','#ffcb33'],lettre:'#5b2b00',r:.12,m:.4}];
const Rendu=(()=>{
  const T=THREE,PAS=1.09,C=h=>new T.Color(h),calme=matchMedia('(prefers-reduced-motion:reduce)').matches;
  let ren,scene,cam,plateau,tuiles=[],monde=0,skin=0,t=0,chaleur=0,chaleurV=0,trauma=0,lent=0,file=[],geoL={},geoT,cadreFn,larg=0,haut=0,vh=10,sol=0,pay=false,plX=0,colX=0,colW=4,penX=0,penY=0,doigt=null,plan,liens=[],anneaux=[],vols=[];
  let place=null,fond,matPlat,matCreux,mon={},sec,etin,couleurs={},enMenu=1,menuV=1;
  const V3=(x,y,z)=>new T.Vector3(x,y,z),lerp=(a,b,k)=>a+(b-a)*k,amorti=(a,b,v,dt)=>a+(b-a)*(1-Math.exp(-v*dt));

  function boite(w,h,d,r,n=7){
    const g=new T.BoxGeometry(1,1,1,n,n,n),p=g.attributes.position,q=g.attributes.normal,B=[w/2-r,h/2-r,d/2-r],m=.5/n,v=[0,0,0];
    for(let i=0;i<p.count;i++){
      const o=[p.getX(i),p.getY(i),p.getZ(i)];let L=0;
      for(let k=0;k<3;k++){v[k]=o[k]-Math.sign(o[k])*m;L+=v[k]*v[k]}
      L=Math.sqrt(L);p.setXYZ(i,...v.map((x,k)=>B[k]*Math.sign(o[k])+x/L*r));q.setXYZ(i,v[0]/L,v[1]/L,v[2]/L);
    }
    return g;
  }
  function formes(c){
    const S=new T.ShapePath(),N=LETTRES[c].d.match(/[A-Z][^A-Z]*/g);
    for(const s of N){const a=s.slice(1).trim().split(' ').map(Number);
      if(s[0]==='M')S.moveTo(...a);else if(s[0]==='L')S.lineTo(...a);else if(s[0]==='Q')S.quadraticCurveTo(...a);else if(s[0]==='C')S.bezierCurveTo(...a)}
    return S.toShapes(false);
  }
  const relief={depth:.09,bevelEnabled:true,bevelThickness:.03,bevelSize:.018,bevelSegments:3,curveSegments:9};
  function lettre(l){
    if(geoL[l])return geoL[l];
    let g;
    if(l==='*'){
      const s=new T.Shape();for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2?.16:.34;s[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}
      g=new T.ExtrudeGeometry(s,{...relief,bevelSize:.035});
    }else{
      const sh=[];const U=l.toUpperCase();
      if(l==='qu'){sh.push(...formes('Q'));const g1=new T.ExtrudeGeometry(sh,relief),g2=new T.ExtrudeGeometry(formes('u'),relief);g2.translate(LETTRES.Q.w,0,0);
        g=new T.BufferGeometry();for(const a of['position','normal']){const A=g1.attributes[a].array,B=g2.attributes[a].array,F=new Float32Array(A.length+B.length);F.set(A);F.set(B,A.length);g.setAttribute(a,new T.BufferAttribute(F,3))}
      }else g=new T.ExtrudeGeometry(formes(U),relief);
      g.computeBoundingBox();const b=g.boundingBox,w=b.max.x-b.min.x,h=b.max.y-b.min.y,e=Math.min(.84,.7/w,.72/h);g.scale(e,e,1);
    }
    g.computeBoundingBox();const b=g.boundingBox;g.translate(-(b.max.x+b.min.x)/2,-(b.max.y+b.min.y)/2,0);
    return geoL[l]=g;
  }

  function init(canvas){
    ren=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
    ren.setPixelRatio(Math.min(devicePixelRatio||1,2));ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;ren.toneMapping=T.NoToneMapping;
    scene=new T.Scene();cam=new T.PerspectiveCamera(26,1,1,60);
    // studio lumineux pour les reflets
    const st=new T.Scene();st.background=C('#8a94a8');
    const pan=(c,i,w,h,x,y,z)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:C(c).multiplyScalar(i),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);st.add(m)};
    pan('#ffffff',7,7,4,-4,7,5);pan('#fff1d6',3,3,8,8,1,4);pan('#cfe4ff',2,9,3,0,-7,4);pan('#ffffff',2,10,10,0,0,-9);
    const pm=new T.PMREMGenerator(ren);scene.environment=pm.fromScene(st,.03).texture;pm.dispose();
    scene.add(new T.HemisphereLight('#ffffff','#8a90b4',.6));
    const sol1=new T.DirectionalLight('#fff1d8',1.75);sol1.position.set(-5,8,11);sol1.castShadow=true;sol1.shadow.mapSize.set(1024,1024);
    Object.assign(sol1.shadow.camera,{left:-6,right:6,top:8,bottom:-8,near:1,far:32});sol1.shadow.bias=-.0006;sol1.shadow.normalBias=.03;sol1.shadow.radius=5;scene.add(sol1);soleil=sol1;
    // décor : rayons, halo et bulles
    fond=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{a:{value:C(MONDES[0].c1)},b:{value:C(MONDES[0].c2)},t:{value:0},h:{value:0},r:{value:1},cy:{value:.3}},
      vertexShader:'varying vec2 u;void main(){u=position.xy;gl_Position=vec4(position.xy,1.,1.);}',
      fragmentShader:`varying vec2 u;uniform vec3 a,b;uniform float t,h,r,cy;
      float bul(vec2 p,float n,float v){p.y-=t*v;vec2 i=floor(p*n),f=fract(p*n)-.5;float k=fract(sin(dot(i,vec2(12.9,78.2)))*43758.5);f+=vec2(k-.5,fract(k*7.)-.5)*.45;float R=.09+.2*fract(k*13.);float d=length(f);return step(.45,k)*(smoothstep(R,R-.03,d)*.35+smoothstep(.035,.0,abs(d-R))*.65);}
      void main(){vec2 p=vec2(u.x*r,u.y-cy);float d=length(p),g=atan(p.y,p.x);
      float ray=smoothstep(-.12,.12,sin(g*9.+t*(.12+h*.9)));
      vec3 c=mix(a,b,smoothstep(.05,1.5,d));
      c=mix(c,a*1.12,ray*(.2+h*.32)*smoothstep(.1,.6,d));
      c+=.22*(1.+h)*exp(-d*3.2);
      c+=(bul(vec2(u.x*r,u.y),2.3,.035)+bul(vec2(u.x*r+3.,u.y),4.2,.06))*.12;
      c*=1.-.22*smoothstep(.6,1.5,abs(u.y)+.25*abs(u.x));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }`}));fond.frustumCulled=false;fond.renderOrder=-9;scene.add(fond);
    // plateau
    plateau=new T.Group();scene.add(plateau);
    matPlat=new T.MeshStandardMaterial({color:C(MONDES[0].plat),roughness:.32});matCreux=new T.MeshStandardMaterial({color:C(MONDES[0].creux),roughness:.65});
    const L=PAS*5+.42;
    const p1=new T.Mesh(boite(L,L,.7,.3,9),matPlat);p1.position.z=-.38;p1.receiveShadow=p1.castShadow=true;plateau.add(p1);
    const alv=boite(.99,.99,.16,.075,5),im=new T.InstancedMesh(alv,matCreux,25),M=new T.Matrix4();for(let i=0;i<25;i++){const[x,y]=pos(i);M.makeTranslation(x,y,-.03);im.setMatrixAt(i,M)}im.receiveShadow=true;plateau.add(im);
    geoT=boite(.98,.98,.52,.17,7);
    plan=new T.Plane();
    // cordon entre les lettres
    const mc=new T.MeshStandardMaterial({color:'#fff',emissive:C('#ffcf1f'),emissiveIntensity:.8,roughness:.3});couleurs.lien=mc;
    for(let i=0;i<24;i++){const m=new T.Mesh(new T.CylinderGeometry(.1,.1,1,12).scale(1,1,.4),mc);m.visible=false;plateau.add(m);liens.push(m)}
    // éclats de tuiles
    const N=calme?90:360;sec={n:N,i:0,p:[],mesh:new T.InstancedMesh(boite(.19,.19,.12,.035,3),new T.MeshStandardMaterial({roughness:.25}),N)};
    for(let i=0;i<N;i++){sec.p.push({v:0});sec.mesh.setMatrixAt(i,new T.Matrix4().makeScale(0,0,0));sec.mesh.setColorAt(i,C('#fff'))}
    sec.mesh.frustumCulled=false;scene.add(sec.mesh);
    // étincelles
    const E=calme?80:320,eg=new T.BufferGeometry();etin={n:E,i:0,p:Array.from({length:E},()=>({v:0})),pos:new Float32Array(E*3),col:new Float32Array(E*3),ta:new Float32Array(E),g:eg};
    eg.setAttribute('position',new T.BufferAttribute(etin.pos,3));eg.setAttribute('color',new T.BufferAttribute(etin.col,3));eg.setAttribute('ta',new T.BufferAttribute(etin.ta,1));
    const em=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{k:{value:400}},vertexShader:'attribute float ta;attribute vec3 color;varying vec3 c;uniform float k;void main(){c=color;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=ta*k/-m.z;gl_Position=ta<.01?vec4(2.,2.,2.,1.):projectionMatrix*m;}',
      fragmentShader:'varying vec3 c;void main(){vec2 p=abs(gl_PointCoord-.5)*2.;float d=pow(p.x,.55)+pow(p.y,.55);float a=smoothstep(1.,.75,d);if(a<.02)discard;gl_FragColor=vec4(mix(c,vec3(1.),smoothstep(.7,.1,d)),a);\n#include <colorspace_fragment>\n}'});
    etin.m=em;const pts=new T.Points(eg,em);pts.frustumCulled=false;pts.renderOrder=8;scene.add(pts);
    for(let i=0;i<8;i++){const m=new T.Mesh(new T.RingGeometry(.9,1,56),new T.MeshBasicMaterial({color:'#fff',transparent:true,depthWrite:false,opacity:0}));m.visible=false;m.renderOrder=7;scene.add(m);anneaux.push({m,v:0})}
    monstre();poserMonde(0,true);
    new ResizeObserver(taille).observe(canvas.parentNode);taille();
    const mobile=/Android|iPhone|iPad|Mobile/.test(navigator.userAgent);if(mobile){ren.shadowMap.type=T.PCFShadowMap;qualite(1)}
    // après un long passage en arrière-plan, Android peut vider la mémoire de la carte graphique
    canvas.addEventListener('webglcontextrestored',()=>{if(self.garder)self.garder();location.reload()});
    let av=performance.now(),lentN=0,nb=0;document.addEventListener('visibilitychange',()=>{nb=lentN=0;av=performance.now()});
    const boucle=n=>{requestAnimationFrame(boucle);const br=Math.max(0,Math.min(.05,(n-av)/1000));av=n; // l'heure de l'image peut être en retard sur av après une saccade : jamais de temps négatif
      if(document.hidden)return;
      nb++;lentN+=br||.016;if(nb===50){ips=Math.round(50/lentN);if(auto&&niv>0&&lentN/50>.0215)qualite(niv-1);nb=lentN=0}
      image(br)};
    requestAnimationFrame(boucle);
  }
  const pos=i=>[(i%5-2)*PAS,(2-(i/5|0))*PAS];
  function taille(force){
    const e=ren.domElement.parentNode,w=e.clientWidth,h=e.clientHeight;if(!w||!h||(!force&&w===larg&&h===haut))return;
    const saisie=/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement||{}).tagName||'')&&w===larg;larg=w;haut=h;ren.setSize(w,h,false);const a=w/h;cam.aspect=a;
    // couché (tablette tournée) : la grille à droite sur toute la hauteur, Croki à gauche. Le clavier qui s'ouvre ne compte pas.
    if(!saisie)pay=a>=1.15;
    vh=pay?Math.max(6.5,10/a):Math.max(10.15,6.15/a);cam.position.set(0,0,vh/2/Math.tan(13*Math.PI/180));cam.updateProjectionMatrix();cam.updateMatrixWorld();
    if(pay){const B=Math.min(vh*a,13)/2;plX=B-3.1;colW=plX-3+B;colX=-B+colW/2;sol=0}
    else{const jeu=vh-10.15;sol=-vh/2+3.12+Math.min(.75,jeu*.42);plX=colX=0}
    fond.material.uniforms.r.value=a;etin.m.uniforms.k.value=h*ren.getPixelRatio()*2.17;
    cadreFn&&cadreFn({plat:ecran(0,sol+PAS*2.5+.3)[1],monstre:ecran(0,sol+PAS*2.5+1.67)[1],unite:h/vh,l:w,h,pay,cx:ecran(colX,0)[0],cw:colW*h/vh,bx:ecran(plX,0)[0],tete:ecran(colX,-vh/2+.8+2.75*tailleP())[1]});
  }
  const tailleP=()=>Math.min(1.3,colW/3.3,(vh-3)/2.75);
  function ecran(x,y,z=0){const v=V3(x,y,z).project(cam);return[(v.x+1)/2*larg,(1-v.y)/2*haut]}

  // ---------- le perso ----------
  // Fourrure : la même forme répétée en couches de plus en plus larges, percées de brins.
  const poils=[];let leger=false;const uMotif={value:0},uTemps={value:0};
  // téléphone lent : deux fois moins de couches de poils
  let soleil,niv=2,ips=60,auto=true;
  function qualite(q){
    niv=q;leger=q<2;const f=[.36,.6,1][q];
    for(const o of poils){const g=o.geometry,n=Math.max(5,Math.round(g.n0*f)),h=g.attributes.h;h.array.set(couches(n));h.needsUpdate=true;g.instanceCount=n}
    const dp=devicePixelRatio||1;ren.setPixelRatio(q===2?Math.min(dp,2):q===1?Math.min(dp,1.6):Math.min(dp,1.15));soleil.castShadow=q>0;taille(true);
  }
  // couches de la plus longue à la plus courte : le téléphone évite de dessiner ce qui est caché
  const couches=n=>Float32Array.from({length:n},(_,i)=>1-i/(n-1));
  let grain;function bruitTex(){if(grain)return grain;const d=new Uint8Array(64*64*4);for(let i=0;i<d.length;i++)d[i]=Math.random()*256;grain=new T.DataTexture(d,64,64);grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.magFilter=grain.minFilter=T.NearestFilter;grain.needsUpdate=true;return grain}
  function poil(p,geo,n,len,dens,visage=0){
    const g=new T.InstancedBufferGeometry();g.index=geo.index;g.setAttribute('position',geo.attributes.position);g.setAttribute('normal',geo.attributes.normal);g.instanceCount=n;
    g.setAttribute('h',new T.InstancedBufferAttribute(couches(n),1));g.n0=n;
    const m=new T.ShaderMaterial({uniforms:{c:{value:mon.mc.color},v:{value:mon.mv.color},len:{value:len},d:{value:dens},vi:{value:visage},w:{value:mon.vent},mo:uMotif,tt:uTemps,bx:{value:bruitTex()},peur:mon.uPeur,centre:{value:geo.centre||V3(0,0,0)}},
      vertexShader:`attribute float h;uniform float len,vi,peur;uniform vec3 w,centre;varying vec3 p,n;varying float k,L;
      float trou(vec2 a,vec2 b){return smoothstep(.75,1.35,length(a/b));}
      void main(){p=position-centre;k=h;L=1.;
        if(vi>.5&&position.z>0.){vec2 q=vec2(abs(position.x),position.y);L=trou(q-vec2(.37,1.3),vec2(.4,.42))*trou(q-vec2(0.,.74),vec2(.5,.3))*.85+.15;}
        float l=len*L*(1.+peur*.5);vec3 q=position+normal*h*l;q+=(vec3(0.,-.42,0.)+w)*h*h*l*(1.-peur*.8);
        n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}`,
      fragmentShader:`uniform vec3 c,v;uniform float d,vi,mo,tt;uniform sampler2D bx;varying vec3 p,n;varying float k,L;
      vec4 al(vec2 q){return texture2D(bx,(q+.5)/64.);}
      void main(){vec3 a=abs(normalize(p)),s=normalize(p);vec2 u=a.z>=a.x&&a.z>=a.y?s.xy/a.z:a.y>=a.x?s.xz/a.y+7.:s.yz/a.x+13.;
        vec2 g=u*d,i=floor(g);vec4 al0=al(i);float r=al0.x;vec2 f=fract(g)-.5-(al0.yz-.5)*.5;
        if(k>0.&&length(f)>.62*(1.-k/(.45+.55*r)))discard;
        float ve=vi*smoothstep(.62,.42,length((p-vec3(0.,-.42,0.))*vec3(.8,1.05,0.)))*step(0.,p.z);
        vec3 b=mix(c,v,ve);
        if(mo>2.5)b=mix(.55+.45*cos(6.283*(p.y*.42+p.x*.12-tt*.18+vec3(0.,.33,.67))),v,ve*.55);
        else if(mo>1.5){vec2 z=u*4.2,zi=floor(z);vec2 zf=fract(z)-.5-(al(zi).xy-.5)*.4;float R=length(zf);b=mix(b,vec3(.16,.06,.02),smoothstep(.34,.28,R)*(1.-.55*smoothstep(.17,.11,R))*(1.-ve));}
        else if(mo>.5)b=mix(b,vec3(.05,.02,.02),smoothstep(.45,.75,sin(p.y*13.+abs(p.x)*4.+sin(p.x*7.)*.7))*(1.-ve));float lu=dot(normalize(n),normalize(vec3(-.4,.65,.7)))*.5+.5;
        vec3 o=b*mix(.5,1.14,k*.75+.25*(1.-L)+.1)*(.42+.82*lu);o+=b*pow(clamp(1.-n.z,0.,1.),2.5)*.55*(.4+k);o=mix(o,vec3(1.),.13*k*lu*(.5+r));
        gl_FragColor=vec4(o,1.);
        #include <colorspace_fragment>
        }`});
    const o=new T.Mesh(g,m);o.frustumCulled=false;p.add(o);poils.push(o);return o;
  }
  function monstre(){
    const g=new T.Group(),c=new T.Group();g.add(c);scene.add(g);
    const S=(col,r=.3,x={})=>new T.MeshStandardMaterial({color:col,roughness:r,...x});
    const mc=S('#ff5b38',.6),mv=S('#ffb27a',.5),blanc=S('#fffdf8',.08),noir=S('#120d1c',.05),rose=S('#ff8fa3',.45),gueule=S('#4d0820',.7),langue=S('#ff6484',.25),iris=S('#17a5b8',.12),sourcil=S('#7a1f10',.8);
    const joue=S('#ff7d8e',.6,{transparent:true,opacity:.55});
    mon={g,c,mc,mv,iris,sourcil,vent:V3(0,0,0),uPeur:{value:0}};
    const sp=new T.SphereGeometry(1,36,26),add=(p,geo,m,x,y,z,sx=1,sy=sx,sz=sx,ombre=false)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=ombre;p.add(o);return o};
    const oeuf=(sx,sy,sz,y=0,poire=0,n=26)=>{const G=new T.SphereGeometry(1,Math.round(n*1.4),n),p=G.attributes.position;for(let i=0;i<p.count;i++){const Y=p.getY(i),k=1-poire*Y;p.setXYZ(i,p.getX(i)*sx*k,Y*sy+y,p.getZ(i)*sz*k)}G.computeVertexNormals();G.centre=V3(0,y,0);return G};
    // corps
    const bg=oeuf(1.06,.94,.92,.98,.1,34);poil(c,bg,22,.2,17,1);const om=add(c,bg,mc,0,0,0,.99,1,.99,true);om.position.z=-.02;
    // oreilles souples
    const oreilles=[];for(const s of[-1,1]){const o=new T.Group();o.position.set(s*.62,1.6,-.12);c.add(o);const f=oeuf(.24,.46,.15,.4,-.12,16);poil(o,f,12,.11,9);add(o,sp,rose,0,.4,.13,.125,.29,.07);oreilles.push({o,s,a:0,v:0})}
    // houppette
    const houppe=new T.Group();houppe.position.set(0,1.88,.05);c.add(houppe);for(const[x,r,h]of[[-.1,.55,.3],[.02,.05,.4],[.12,-.5,.28]]){const k=new T.Group();k.rotation.z=r;k.position.x=x;houppe.add(k);poil(k,oeuf(.085,h/1.6,.085,h/2,.45,12),8,.07,6)}
    // queue
    const queue=new T.Group();queue.position.set(.82,.34,-.5);c.add(queue);poil(queue,oeuf(.23,.5,.23,.42,-.25,16),12,.14,9);
    // yeux
    const yeux=[];for(const s of[-1,1]){const y=new T.Group();y.position.set(s*.37,1.3,.79);c.add(y);add(y,sp,blanc,0,0,0,.335,.36,.27);
      const pu=new T.Group();y.add(pu);const ir=add(pu,sp,iris,-s*.02,-.01,.165,.225,.24,.125),no=add(pu,sp,noir,-s*.02,-.01,.225,.15,.165,.09);add(pu,sp,blanc,-.075,.09,.29,.062);add(pu,sp,blanc,.065,-.075,.295,.03);
      const pa=add(y,new T.SphereGeometry(1,28,14,0,Math.PI*2,0,Math.PI/2),mc,0,0,0,.358,.385,.33),so=add(c,new T.CapsuleGeometry(.05,.24,5,12),sourcil,s*.4,1.78,.86);yeux.push({s,y,pu,ir,no,pa,so})}
    // museau : nez, joues, gueule souriante
    add(c,sp,rose,0,1.035,1.085,.095,.07,.06);for(const s of[-1,1])add(c,sp,joue,s*.68,.95,.83,.16,.105,.07);
    const go=new T.SphereGeometry(1,40,24),q=go.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i);q.setY(i,(y>0?y*.16:y)+x*x*.3)}go.computeVertexNormals();
    const b=new T.Group();b.position.set(0,.84,.98);c.add(b);const trou=add(b,go,gueule,0,0,0,.45,.1,.13),la=add(b,sp,langue,0,0,.05,.26,.1,.1),dents=[];
    const dt=new T.CapsuleGeometry(.048,.075,6,12);for(const x of[-.27,-.09,.09,.27])dents.push({o:add(b,dt,blanc,x,0,.1),x,k:Math.abs(x)>.2?1.15:.85});
    // pattes : bras et pieds avec coussinets
    const bras=[];for(const s of[-1,1]){const a=new T.Group();a.position.set(s*.98,.98,.22);c.add(a);const i=new T.Group();i.rotation.z=s*.5;i.position.set(s*.06,0,0);a.add(i);poil(i,oeuf(.18,.36,.19,-.24,.2,16),12,.1,9);bras.push({a,s});
      const f=new T.Group();f.position.set(s*.5,.17,.66);f.rotation.z=-s*.18;g.add(f);poil(f,oeuf(.29,.32,.24,0,0,16),10,.08,9);add(f,sp,rose,0,-.06,.235,.135,.115,.05);for(const x of[-.14,0,.14])add(f,sp,rose,x,.135-Math.abs(x)*.25,.215,.05,.056,.04)}
    // couronne du record
    const co=new T.Group(),or=S('#ffc52e',.2,{metalness:.55});add(co,new T.CylinderGeometry(.36,.32,.19,24,1,true),or,0,0,0).material.side=T.DoubleSide;for(let i=0;i<7;i++){const a=i/7*Math.PI*2;add(co,new T.ConeGeometry(.095,.25,8),or,Math.sin(a)*.35,.19,Math.cos(a)*.35);add(co,sp,langue,Math.sin(a)*.35,.33,Math.cos(a)*.35,.045)}co.visible=false;c.add(co);
    Object.assign(mon,{yeux,trou,la,dents,bras,co,oreilles,houppe,queue,base:3,ouv:.15,ouvV:0,ouvC:.15,sq:1,sqV:0,cl:2,joie:0,peur:0,peurV:0,rx:0,ry:0,sx:0,saut:0,sautV:0,taille:1,tailleC:1,coY:6,cour:false,dodo:0,mache:0,vx:0,gr:null,joues:c});
  }
  function vieMonstre(dt){
    const m=mon;
    m.ouvV+=((m.ouvC-m.ouv)*260-m.ouvV*20)*dt;m.ouv=Math.max(.03,m.ouv+m.ouvV*dt);
    m.sqV=Math.max(-3.2,Math.min(2.6,m.sqV));m.sqV+=((1-m.sq)*190-m.sqV*13)*dt;m.sq=Math.max(.78,Math.min(1.2,m.sq+m.sqV*dt));
    m.sautV-=22*dt;m.saut+=m.sautV*dt;if(m.saut<0){if(m.sautV<-2.5)m.sqV-=Math.min(3,-m.sautV*.5);m.saut=0;m.sautV=0}
    m.joie=amorti(m.joie,0,1.1,dt);m.taille=amorti(m.taille,m.tailleC,5,dt);m.peurV=amorti(m.peurV,m.peur,6,dt);m.mache=Math.max(0,m.mache-dt);
    const lu=Math.min(1.25,1+(vh-10.15)*.09),jy=pay?-vh/2+.8:sol+PAS*2.5+.27,meY=place?vh/2-place[1]*vh/haut:-1.25;
    m.base=jy;m.sx=lerp(colX,place&&place[2]!=null?(place[2]/larg-.5)*vh*cam.aspect:0,menuV);const k=lerp(pay?tailleP():.86*lu,place?Math.max(.5,Math.min(1.7,(place[1]-place[0])*vh/haut/2.65,(place[3]?place[3]*vh/haut:cam.aspect*vh)/3.1)):1.3,menuV)*m.taille;
    m.g.position.set(m.sx,lerp(jy,meY,menuV)+m.saut,lerp(-.35,0,menuV));m.g.scale.setScalar(k);
    const ch=Math.min(1,chaleurV),res=Math.sin(t*2.1)*.018*(1+chaleurV),ma=m.mache>0?Math.sin(t*26)*.035:0;m.c.scale.set(1/Math.sqrt(m.sq)-res*.5-ma*.6,m.sq+res+ma,1/Math.sqrt(m.sq)-res*.5);
    m.c.position.x=m.peurV>.01?Math.sin(t*46)*.02*m.peurV:0;const pen=Math.sin(t*(chaleur>1?9:1.3))*(chaleur>1?.1:.03);m.c.rotation.z=pen;
    let rx=Math.sin(t*.7)*.3,ry=Math.sin(t*.9+1)*.12;if(doigt){rx=Math.max(-1,Math.min(1,(doigt.x-m.sx)/2.8));ry=Math.max(-1,Math.min(.6,(doigt.y-m.base-1)/4.5))}
    const ax=m.rx;m.rx=amorti(m.rx,rx,12,dt);m.ry=amorti(m.ry,ry,12,dt);m.vx=amorti(m.vx,Math.max(-1.6,Math.min(1.6,(m.rx-ax)/Math.max(dt,.008))),8,dt);m.c.rotation.y=m.rx*.26;m.c.rotation.x=-m.ry*.12;
    // grimace en cours : w monte puis redescend
    let gk='',gw=0;if(m.gr){m.gr.t+=dt;const u=m.gr.t/m.gr.d;if(u>=1)m.gr=null;else{gk=m.gr.k;gw=Math.min(1,u*6,(1-u)*5);gw=gw*gw*(3-2*gw);if(gk==='toupie')m.c.rotation.y+=(u*u*(3-2*u))*Math.PI*4;if(gk==='gonfle'){const f=Math.min(1,u*1.5);m.c.scale.x*=1+.2*gw*f;m.c.scale.z*=1+.14*gw*f;m.c.scale.y*=1-.05*gw}if(gk==='clin')m.c.rotation.z-=.13*gw;if(gk==='louche')m.c.rotation.z+=Math.sin(t*9)*.05*gw;if(gk==='langue')m.c.rotation.z+=.1*gw}}
    // le poil suit le mouvement et se hérisse quand il a peur
    m.vent.set(-m.vx*.2-pen*2+Math.sin(t*1.7)*.12,Math.max(-.35,Math.min(.35,-m.sautV*.07)),0);m.uPeur.value=m.peurV;
    m.cl-=dt;if(m.cl<-.14)m.cl=1.5+Math.random()*3.5;
    const ferme=m.dodo?.95:m.cl<0?1:Math.min(.22,m.joie*.18);
    for(const{s,y,pu,ir,no,pa,so}of m.yeux){pu.rotation.y=m.rx*.5;pu.rotation.x=-m.ry*.55;if(gk==='louche'){pu.rotation.y=lerp(pu.rotation.y,-s*.85,gw);pu.rotation.x=lerp(pu.rotation.x,.12,gw)}const e=1-m.peurV*.4+ch*.15+(gk==='gonfle'?-.3*gw:0);no.scale.set(.15*e,.165*e,.09);
      pa.rotation.x=lerp(-1.2-m.peurV*.25,1,gk==='clin'&&s>0?Math.max(ferme,gw):gk==='langue'?Math.max(ferme,.42*gw):gk==='clin'?Math.min(ferme,.1):ferme);y.scale.setScalar(1+m.peurV*.13+ch*.05);if(gk==='clin'&&s>0)y.scale.y*=1-.5*gw;
      so.rotation.z=Math.PI/2+s*(.12-m.peurV*.5+m.joie*.1+(m.dodo?-.3:0));so.position.y=1.77+m.peurV*.07+m.joie*.09+ch*.05-(m.dodo?.05:0)}
    const o=lerp(m.ouv,gk==='langue'?.5:gk==='louche'?.38:gk==='clin'?.34:gk==='gonfle'?.02:m.ouv,gw)+(m.mache>0?.1+.1*Math.sin(t*26):0),oy=.07+o*.5;m.trou.scale.set(.45-o*.05,oy,.13);m.la.scale.y=.03+o*.17;m.la.position.y=-oy*.62;m.la.visible=o>.1;m.la.position.z=.05;m.la.scale.x=.26;m.la.scale.z=.1;m.la.rotation.z=0;if(gk==='langue'||gk==='louche'){const q=gk==='langue'?gw:gw*.6;m.la.position.z=.05+.1*q;m.la.scale.x=lerp(.26,.17,q);m.la.scale.y+=.2*q;m.la.position.y-=.2*q;m.la.rotation.z=.18*q+Math.sin(t*14)*.09*q}
    for(const{o:d,x,k}of m.dents){d.position.y=x*x*1.45*oy+oy*.05-.035;d.scale.setScalar(k*Math.min(1,.55+o))}
    for(const{a,s}of m.bras)a.rotation.z=s*(m.joie*2.1+ch*.6+m.peurV*1.5+Math.sin(t*(3+chaleur*7)+s)*.12*(1+chaleur));
    for(const E of m.oreilles){const c=-E.s*(.38+m.peurV*.75-m.joie*.25-ch*.2+(m.dodo?.8:0))-pen*2-m.vx*.07+E.s*Math.max(-.4,Math.min(.4,m.sautV*.05));E.v+=((c-E.a)*120-E.v*9)*dt;E.a+=E.v*dt;E.o.rotation.z=E.a;E.o.rotation.x=Math.sin(t*1.9+E.s)*.05}
    m.houppe.rotation.z=m.oreilles[0].a*.35+.13;m.houppe.visible=!m.cour&&!porte.tete;if(porte.gtete)porte.gtete.visible=!m.cour;m.queue.rotation.z=-.75+Math.sin(t*(2.5+m.joie*9+chaleur*6))*(.16+m.joie*.25);
    if(feuV){feuT-=dt;if(feuT<=0){feuT=.035;const b=bouche(),i=etin.i;for(let k=0;k<2;k++){const i=etin.i;etin.p[i]={x:b.x+(Math.random()-.5)*.3,y:b.y,z:b.z+.3,vx:(Math.random()-.5)*3+m.rx*3,vy:-1.5-Math.random()*3,vz:3,v:.5+Math.random()*.3,ta:.9+Math.random()*.7};etin.p[i].d=etin.p[i].v;C(Math.random()<.5?'#ff5a1f':'#ffc21f').toArray(etin.col,i*3);etin.i=(i+1)%etin.n}etin.g.attributes.color.needsUpdate=true}m.ouvC=Math.max(m.ouvC,.6)}
    m.co.visible=m.cour;if(m.cour){m.coY=amorti(m.coY,1.98,7,dt);m.co.position.y=m.coY;m.co.rotation.y=t*.6}
  }
  // tenue portée : accessoires et pelage
  const porte={};let pelage=null,feuV=0,feuT=0;
  function tenue(o){for(const k of['tete','yeux','cou'])if(porte[k]!==(o[k]||0)){porte[k]=o[k]||0;if(porte['g'+k])mon.c.remove(porte['g'+k]);mon.c.add(porte['g'+k]=Tenues.faire(k,porte[k]))}
    pelage=o.poil?Tenues.L.poil[o.poil]:null;uMotif.value=pelage?pelage.k:0}
  function vignette(cat,i){
    const s=new T.Scene();s.background=C('#ffffff');s.environment=scene.environment;s.add(new T.HemisphereLight('#ffffff','#9aa0bb',1.1));const l=new T.DirectionalLight('#fff4de',1.8);l.position.set(-3,5,6);s.add(l);
    const g=Tenues.faire(cat,i);s.add(g);const b=new T.Box3().setFromObject(g),q=b.getCenter(V3(0,0,0)),z=b.getSize(V3(0,0,0)),r=Math.max(z.x,z.y)*.6,k=new T.PerspectiveCamera(24,1,.1,40);k.position.set(q.x+r*.7,q.y+r*.7,q.z+r/Math.tan(12*Math.PI/180)+z.z/2);k.lookAt(q);
    const pr=ren.getPixelRatio(),om=ren.shadowMap.enabled;ren.setPixelRatio(1);ren.setSize(150,150,false);ren.render(s,k);const u=ren.domElement.toDataURL('image/png');ren.setPixelRatio(pr);ren.setSize(larg,haut,false);ren.render(scene,cam);return u;
  }
  const bouche=()=>V3(mon.sx,mon.g.position.y+.74*mon.g.scale.x,mon.g.position.z+1.05*mon.g.scale.x);

  // ---------- tuiles ----------
  const SPE={bombe:{corps:'#2a2436',lettre:'#ff7b2e',r:.25,m:.35},eclair:{corps:'#12c8ff',lettre:'#ffffff',r:.12,m:.1},joker:{corps:'#ffffff',lettre:'#ff3d8b',r:.1,m:.1},or:{corps:'#ffc31a',lettre:'#6a2f00',r:.16,m:.35},vite:{corps:'#ffd21f',lettre:'#7a2c00',r:.08,m:.3},gel:{corps:'#a9dcf5',lettre:'#2c6fa0',r:.1,m:.05},piment:{corps:'#e8202c',lettre:'#fff3d6',r:.14,m:.05}};
  function habiller(u){
    const s=SPE[u.type]||SKINS[skin],h=[...u.l].reduce((a,c)=>a*7+c.charCodeAt(0),3);
    u.base=C(SPE[u.type]?s.corps:s.corps[h%s.corps.length]);u.mat.roughness=s.r;u.mat.metalness=s.m;u.lm.color.set(s.lettre);u.lm.metalness=s.m>.8?.2:0;
    u.lm.emissive.set(s.lueur||u.type==='bombe'?s.lettre:'#000000');u.lm.emissiveIntensity=s.lueur?.75:.6;
  }
  function icone(type){
    const g=new T.Group();
    if(type==='bombe'){const a=new T.Mesh(new T.SphereGeometry(.12,16,12),new T.MeshStandardMaterial({color:'#ff5a1f',emissive:'#ff3a00',emissiveIntensity:.7}));const m=new T.Mesh(new T.CylinderGeometry(.018,.018,.14,6),new T.MeshStandardMaterial({color:'#ffe9b0'}));m.position.set(.06,.13,0);m.rotation.z=-.5;g.add(a,m)}
    if(type==='eclair'){const s=new T.Shape();[[.04,.2],[-.13,-.03],[-.01,-.03],[-.05,-.2],[.13,.05],[.01,.05]].forEach((p,i)=>s[i?'lineTo':'moveTo'](...p));const a=new T.Mesh(new T.ExtrudeGeometry(s,{depth:.05,bevelSize:.015,bevelThickness:.015,bevelSegments:2}),new T.MeshStandardMaterial({color:'#ffe21f',emissive:'#ffb800',emissiveIntensity:.5}));g.add(a)}
    if(type==='piment'){const k=new T.Mesh(new T.ConeGeometry(.075,.32,14),new T.MeshStandardMaterial({color:'#ff7a1f',emissive:'#ff3000',emissiveIntensity:.5,roughness:.2}));k.rotation.z=2.5;const v=new T.Mesh(new T.SphereGeometry(.07,12,8),new T.MeshStandardMaterial({color:'#3fae3a'}));v.position.set(.1,.14,0);g.add(k,v)}
    g.position.set(.31,.31,.6);return g;
  }
  let geoG,matG;
  function decorer(u){
    if(u.g.ic){u.g.remove(u.g.ic);u.g.ic=null}if(u.g.glace){u.g.remove(u.g.glace);u.g.glace=null}
    if(['bombe','eclair','piment'].includes(u.type)){u.g.ic=icone(u.type);u.g.add(u.g.ic)}
    if(u.type==='gel'){geoG=geoG||boite(1.05,1.05,.78,.12,5);matG=matG||new T.MeshStandardMaterial({color:'#c8f1ff',transparent:true,opacity:.5,roughness:.03,emissive:'#6fd0ff',emissiveIntensity:.18});const m=new T.Mesh(geoG,matG);m.position.z=.36;m.renderOrder=3;u.g.glace=m;u.g.add(m)}
  }
  function changer(u,type){u.type=type;decorer(u);habiller(u);u.vs+=5
  }
  function creer(i,l,type,haut=0,delai=0){
    const g=new T.Group(),mat=new T.MeshStandardMaterial(),lm=new T.MeshStandardMaterial({roughness:.3});
    const b=new T.Mesh(geoT,mat),le=new T.Mesh(lettre(l),lm);b.position.z=.27;le.position.z=.5;b.castShadow=b.receiveShadow=true;le.castShadow=true;g.add(b,le);
    const u={g,mat,lm,le,l,type,i,y:0,vy:0,x:0,z:0,s:1,vs:0,r:0,vr:0,sel:0,delai,flash:0,pret:haut?0:1,ph:Math.random()*6};
    decorer(u);habiller(u);mat.color.copy(u.base);const[x,y]=pos(i);u.x=x;u.y=y+haut;u.ty=y;g.position.set(x,u.y,0);if(haut)u.g.visible=false;plateau.add(g);tuiles.push(u);return u;
  }
  function vers(u,i,delai=0){const[x,y]=pos(i);u.i=i;u.tx=x;u.ty=y;u.delai=delai;u.pret=0;if(Math.abs(u.x-x)>.01)u.gl=1}
  function oter(u){plateau.remove(u.g);u.mat.dispose();u.lm.dispose();const k=tuiles.indexOf(u);if(k>=0)tuiles.splice(k,1)}
  const vec=new T.Vector3(),col=new T.Color();
  function vieTuiles(dt){
    for(let k=tuiles.length;k--;){
      const u=tuiles[k];
      if(u.delai>0){u.delai-=dt;if(u.delai<=0)u.g.visible=true}
      else if(!u.pret){
        if(u.gl){u.x=amorti(u.x,u.tx,16,dt);u.y=amorti(u.y,u.ty,16,dt);if(Math.abs(u.x-u.tx)+Math.abs(u.y-u.ty)<.01){u.x=u.tx;u.y=u.ty;u.gl=0;u.pret=1}}
        else{u.vy-=62*dt;u.y+=u.vy*dt;if(u.y<=u.ty){u.y=u.ty;if(u.vy<-3){u.vs-=Math.min(7,-u.vy*.5);if(!u.toc){u.toc=1;Son.pose(24-u.i)}u.vy*=-.2}else{u.vy=0;u.pret=1;u.toc=0}}}
      }
      const cible=u.choisi?1:0;u.sel=amorti(u.sel,cible,22,dt);
      u.vs+=((1+cible*.07-u.s)*420-u.vs*17)*dt;u.s+=u.vs*dt;u.vr+=((0-u.r)*300-u.vr*12)*dt;u.r+=u.vr*dt;
      if(u.ph2)u.ph2=Math.max(0,u.ph2-dt);
      const on=menuV>.5?0:Math.sin(t*2.4-u.x*.7+u.y*.6)*.012,sa=u.ph2?Math.sin((1-u.ph2/.5)*Math.PI)*.42:0;
      u.g.position.set(u.x,u.y,u.sel*.3+on+sa);u.g.scale.set(2-u.s>0?1+(1-u.s)*.5+cible*.05:1,u.s,1+(1-u.s)*-.3);u.g.rotation.set(sa*-.5,u.sel*Math.sin(t*5+u.ph)*.07,u.r);
      col.copy(u.base);if(u.type==='joker')col.setHSL((t*.18+u.ph*.1)%1,.75,.72);
      if(u.choisi)col.set(u.choisi===2?'#5df08a':MONDES[monde].vif);if(u.choisi===3)col.set('#ff6a5a');
      u.mat.color.lerp(col,1-Math.exp(-20*dt));
      if(u.choisi===2){u.mat.emissive.set('#1f9d4a');u.mat.emissiveIntensity=.25+.2*Math.sin(t*14)}else if(u.type==='bombe'){u.mat.emissive.set('#ff3200');u.mat.emissiveIntensity=.12+.12*Math.sin(t*6)}else if(u.type==='eclair'){u.mat.emissive.set('#00a2ff');u.mat.emissiveIntensity=.15+.15*Math.sin(t*9+u.ph)}else if(u.type==='vite'){u.mat.emissive.set('#ff9a00');u.mat.emissiveIntensity=.25+.25*Math.sin(t*(u.tv<3?22:9));if(Math.random()<dt*7)brille(centre(u),'#fff0a0',1,.7,.5)}else if(u.type==='piment'){u.mat.emissive.set('#ff2a00');u.mat.emissiveIntensity=.12+.12*Math.sin(t*8)}else u.mat.emissiveIntensity=0;
      const enc=u.choisi&&(SKINS[skin].lettre==='#ffffff'||SKINS[skin].lueur||u.type);u.lm.emissiveIntensity=enc?0:SKINS[skin].lueur?.75:u.type==='bombe'?.6:0;
      u.lm.color.set(enc?'#23314f':(SPE[u.type]||SKINS[skin]).lettre);
      if(u.g.ic){u.g.ic.rotation.y=Math.sin(t*3+u.ph)*.7;u.g.ic.scale.setScalar(1+.12*Math.sin(t*7))}
    }
  }
  function lier(ch,etat){
    for(const u of tuiles)u.choisi=0;ch.forEach(u=>u.choisi=etat);
    const c=etat===2?'#2fe36b':etat===3?'#ff4b3a':MONDES[monde].vif;couleurs.lien.color.set(c);couleurs.lien.emissive.set(c);
    liens.forEach((m,k)=>{const a=ch[k],b=ch[k+1];m.visible=!!b;if(b){const dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy);m.position.set((a.x+b.x)/2,(a.y+b.y)/2,.85);m.scale.set(1,L,1);m.rotation.z=Math.atan2(dy,dx)-Math.PI/2}});
  }

  // les tuiles voisines s'enfoncent un peu quand on en touche une
  function onde(u,f=1){if(calme)return;for(const w of tuiles)if(w!==u&&w.pret&&!w.choisi&&Math.abs(w.x-u.x)<PAS*1.5&&Math.abs(w.y-u.y)<PAS*1.5)w.vs-=1.9*f}
  // et tout le plateau est soufflé autour d'un mot avalé
  function souffle(u,f=1){if(calme)return;for(const w of tuiles)if(w.pret){const dx=w.x-u.x,d=Math.hypot(dx,w.y-u.y);w.vs-=3.2*f/(1+d*.5);w.vr+=(dx>0?-1:1)*1.6*f/(1+d*.6)}}
  function confettis(){const p=mon.g.getWorldPosition(V3(0,0,0));p.y+=1.6;['#ff5a5f','#ffd23a','#4ad6a0','#4aa8ff','#c58bff'].forEach((c,i)=>apres(i*.06,()=>eclats(p,C(c),16,1.5)))}

  // ---------- effets ----------
  function eclats(p,c,n,f=1){
    if(calme)n=Math.ceil(n/4);
    for(let k=0;k<n;k++){const q=sec.p[sec.i];const a=Math.random()*6.28,v=(2+Math.random()*5)*f;Object.assign(q,{x:p.x+(Math.random()-.5)*.6,y:p.y+(Math.random()-.5)*.6,z:p.z+.3,vx:Math.cos(a)*v,vy:Math.sin(a)*v+3,vz:3+Math.random()*7*f,r:Math.random()*6,w:(Math.random()-.5)*18,s:.5+Math.random()*1.1,v:.8+Math.random()*.6});
      sec.mesh.setColorAt(sec.i,col.copy(c).multiplyScalar(.85+Math.random()*.3));sec.i=(sec.i+1)%sec.n}
    sec.mesh.instanceColor.needsUpdate=true;
  }
  function brille(p,c,n,f=1,ta=.5){
    if(calme)n=Math.ceil(n/4);c=C(c);
    for(let k=0;k<n;k++){const i=etin.i,a=Math.random()*6.28,v=(.6+Math.random()*4.5)*f;etin.p[i]={x:p.x,y:p.y,z:p.z+.5,vx:Math.cos(a)*v,vy:Math.sin(a)*v,vz:Math.random()*2,v:.45+Math.random()*.6,d:1,ta:ta*(.5+Math.random())};etin.p[i].d=etin.p[i].v;c.toArray(etin.col,i*3);etin.i=(i+1)%etin.n}
    etin.g.attributes.color.needsUpdate=true;
  }
  function anneau(p,c,r=2.4,d=.45){const a=anneaux.reduce((x,y)=>y.v<x.v?y:x);a.v=a.d=d;a.r=r;a.m.position.copy(p);a.m.position.z+=.8;a.m.material.color.set(c);a.m.visible=true}
  function vieEffets(dt){
    const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),S=V3(1,1,1);
    sec.p.forEach((q,i)=>{if(q.v<=0&&!q.on)return;q.on=1;q.v-=dt;q.vy-=20*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.vz-=9*dt;q.r+=q.w*dt;const s=Math.max(0,Math.min(1,q.v*3))*q.s;if(q.v<=0)q.on=0;M.compose(vec.set(q.x,q.y,q.z),Q.setFromEuler(E.set(q.r,q.r*.7,q.r*.4)),S.setScalar(s));sec.mesh.setMatrixAt(i,M)});sec.mesh.instanceMatrix.needsUpdate=true;
    etin.p.forEach((q,i)=>{if(q.v>0){q.v-=dt;const f=Math.exp(-3.2*dt);q.vx*=f;q.vy*=f;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;etin.pos.set([q.x,q.y,q.z],i*3);etin.ta[i]=q.v>0?q.ta*Math.sin(Math.min(1,q.v/q.d)*Math.PI*.85+.3):0}else etin.ta[i]=0});etin.g.attributes.position.needsUpdate=etin.g.attributes.ta.needsUpdate=true;
    for(const a of anneaux)if(a.v>0){a.v-=dt;const k=1-Math.max(0,a.v/a.d);a.m.scale.setScalar(.3+a.r*(1-(1-k)**3));a.m.material.opacity=(1-k)*.6;a.m.visible=a.v>0}
    for(let k=vols.length;k--;){const v=vols[k];v.t+=dt/v.d;const e=Math.min(1,v.t),q=e*e*(3-2*e),b=bouche(),i=1-q;
      v.m.position.set(i*i*v.a.x+2*i*q*v.c.x+q*q*b.x,i*i*v.a.y+2*i*q*v.c.y+q*q*b.y,i*i*v.a.z+2*i*q*v.c.z+q*q*b.z);v.m.scale.setScalar(v.k*(1.25-.75*q*q));v.m.rotation.set(q*3,q*v.s*5,q*v.s*3);
      if(e>=1){scene.remove(v.m);v.m.material.dispose();vols.splice(k,1);v.fin&&v.fin();mon.ouv=.12;mon.ouvV=6;mon.sqV+=.8;mon.mache=.45;brille(b,'#fff2b0',vols.length>5?1:3,.8,.28);if(!vols.length)mon.ouvC=.15}}
  }
  // une tuile éclate, sa lettre file dans la gueule
  function croquer(u,delai,fin,force=1){
    u.mange=true;mon.ouvC=1;
    apres(delai,()=>{const p=u.g.getWorldPosition(V3(0,0,0));eclats(p,u.mat.color,calme?3:11,force);brille(p,MONDES[monde].vif,5,.8);
      const m=new T.Mesh(u.le.geometry,new T.MeshStandardMaterial({color:u.type==='bombe'?'#ff7b2e':'#ffffff',emissive:MONDES[monde].vif,emissiveIntensity:.35,roughness:.2}));m.position.copy(p);scene.add(m);
      const s=Math.random()<.5?-1:1;vols.push({m,a:p.clone().setZ(1),c:V3(p.x+s*(1+Math.random()*1.4),p.y+1.2,3.4),t:0,d:.42,s,fin,k:plateau.scale.x});oter(u)});
  }
  const apres=(d,f)=>file.push({d,f});

  // ---------- image par image ----------
  function image(dr){
    if(lent>0)lent-=dr;const dt=dr*(lent>0?.28:1);t+=dt;
    for(let k=0;k<file.length;k++){file[k].d-=dt}const prets=file.filter(q=>q.d<=0);file=file.filter(q=>q.d>0);prets.forEach(q=>q.f());
    cadreFn&&cadreFn.pas&&cadreFn.pas(dr);
    const W=MONDES[monde],f=1-Math.exp(-3*dr),u=fond.material.uniforms;
    u.a.value.lerp(col.set(W.c1),f);u.b.value.lerp(col.set(W.c2),f);matPlat.color.lerp(col.set(W.plat),f);matCreux.color.lerp(col.set(W.creux),f);mon.mc.color.lerp(col.set(feuV?'#ff2a12':pelage?pelage.c:W.corps),f);mon.mv.color.lerp(col.set(feuV?'#ffb02e':pelage?pelage.v:W.ventre),f);uTemps.value=t;mon.iris.color.lerp(col.set(W.iris),f);mon.sourcil.color.lerp(col.set(pelage?pelage.c:W.corps).multiplyScalar(.28),f);
    chaleurV=amorti(chaleurV,chaleur,4,dr);menuV=amorti(menuV,enMenu,6,dr);u.t.value+=dr*(1+chaleurV*1.6);u.h.value=calme?0:Math.min(1.2,chaleurV);
    vieTuiles(dt);vieMonstre(dt);vieEffets(dt);
    u.cy.value=mon.g.position.y/(vh/2)+.2;
    penX=amorti(penX,doigt?(doigt.x-plX)*.022:Math.sin(t*.5)*.012,7,dr);penY=amorti(penY,doigt?(doigt.y-sol)*-.018:0,7,dr);
    plateau.rotation.set(-.07+penY,penX,0);plateau.position.set(plX,sol-menuV*9.5,0);
    trauma=Math.max(0,trauma-dr*1.9);const s=calme?0:trauma*trauma*.42;cam.position.x=Math.sin(t*61)*s;cam.position.y=Math.sin(t*53+2)*s;cam.rotation.z=Math.sin(t*47)*s*.06;
    ren.render(scene,cam);
  }
  function poserMonde(i,direct){monde=i%MONDES.length;if(direct){const W=MONDES[monde],u=fond.material.uniforms;u.a.value.set(W.c1);u.b.value.set(W.c2)}document.documentElement.style.setProperty('--vif',MONDES[monde].vif);document.documentElement.style.setProperty('--plat',MONDES[monde].plat);document.documentElement.style.setProperty('--creux',MONDES[monde].creux)}

  // position du doigt -> point du plateau et case touchée
  const ray=new T.Raycaster(),sou=new T.Vector2(),inter=new T.Vector3(),nor=new T.Vector3();
  function viser(x,y){
    const r=ren.domElement.getBoundingClientRect();sou.set((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2);ray.setFromCamera(sou,cam);
    plateau.updateMatrixWorld();nor.set(0,0,1).transformDirection(plateau.matrixWorld);plan.setFromNormalAndCoplanarPoint(nor,plateau.localToWorld(V3(0,0,.55)));
    if(!ray.ray.intersectPlane(plan,inter))return null;doigt={x:inter.x,y:inter.y};return plateau.worldToLocal(inter.clone());
  }
  function caseA(p,ray2=.45){const c=Math.round(p.x/PAS+2),l=Math.round(2-p.y/PAS);if(c<0||c>4||l<0||l>4)return-1;const i=l*5+c,[x,y]=pos(i);return Math.hypot(p.x-x,p.y-y)<ray2?i:-1}
  const centre=u=>u.g.getWorldPosition(V3(0,0,0));
  return{tenue,vignette,changer,onde,souffle,confettis,feu(v){feuV=v;if(!v)mon.ouvC=.15},init,creer,vers,oter,lier,croquer,eclats,brille,anneau,apres,viser,caseA,centre,ecran,poserMonde,habiller:()=>tuiles.forEach(habiller),
    vider(){tuiles.slice().forEach(oter);file=[]},lacher(){doigt=null},surCadre(f){cadreFn=f;larg=0;taille()},
    pos2:i=>{const[x,y]=pos(i);return ecran(x+plX,y+sol,.6)},
    place(a,b,x,l){place=[a,b,x,l]},skin(i){skin=i;tuiles.forEach(habiller)},chaleur(v){chaleur=v},menu(v){enMenu=v},secouer(v){trauma=Math.min(1,trauma+v)},ralenti(v){if(!calme)lent=v},
    indice(us){us.forEach((u,k)=>apres(k*.13,()=>{u.ph2=.5}))},trembler(us){us.forEach(u=>{u.vr+=(Math.random()<.5?-1:1)*9})},
    vague(){tuiles.forEach(u=>apres((u.i%5+(u.i/5|0))*.045,()=>{u.ph2=.5;u.vs+=4}))},
    monstre:{bouche(){const b=bouche();return ecran(b.x,b.y,b.z)},mache(){mon.mache=.4;mon.sqV+=.9;if(!vols.length)mon.ouvC=.35},joie(v=1){mon.joie=v;if(mon.saut<.35)mon.sautV=Math.max(mon.sautV,4+v*3);mon.sqV+=2},gueule(v){mon.ouvC=v},peur(v){mon.peur=v},couronne(v){if(v&&!mon.cour)mon.coY=6;mon.cour=v},taille(v){mon.tailleC=v},dodo(v){mon.dodo=v},grimace(k){mon.gr={k,t:0,d:k==='toupie'?1.1:1.5};if(k==='toupie'&&mon.saut<.35)mon.sautV=Math.max(mon.sautV,6);if(k==='gonfle')apres(1.42,()=>{Son.pop();mon.sqV-=2.4;brille(bouche(),'#ffffff',8,.9)})},gueuleBref(v){mon.ouvC=v;apres(.55,()=>{mon.ouvC=.15})},hoquet(){mon.sqV-=2.5},ou:()=>centre({g:mon.g})},
    get tuiles(){return tuiles},get repos(){return tuiles.every(u=>u.pret)},ren:()=>ren,etatQ:()=>[niv,ips],fluide(v){auto=!v;qualite(v?0:/Android|iPhone|iPad|Mobile/.test(navigator.userAgent)||navigator.maxTouchPoints>1?1:2)}};
})();
