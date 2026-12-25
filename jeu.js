// Règles, progression et interface.
const $=s=>document.querySelector(s);
const REGLES={faim:100,drain:.95,repas:[0,0,0,10,14,20,29,40,50,58,65],points:[0,0,0,30,60,120,220,380,600,900,1300],comboT:11,frenT:9,comboMax:8};
const P=Object.assign({v:1,xp:0,rec:{},mots:0,skin:0,lang:null,tuto:0,missions:[],faites:0,regl:{},parties:0,maj:0,pieces:-1,tenue:{},achats:{},jours:{},serie:{},pseudo:'',amis:{},vu:{},duels:{}},lireLocal('gloup')||{});
if(P.pieces<0)P.pieces=Math.min(250,40+niveau0(P.xp)*20);
function niveau0(x){let n=1;while(x>=Math.round(120*n**1.55))n++;return n}
let T,G=null,etat='menu',connus={},pret=false,dbDoc=null;
function lireLocal(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}}
function ecrireLocal(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
const nf=n=>Math.round(n).toLocaleString(P.lang),dire=(s,n)=>s.replace('{n}',typeof n==='number'?nf(n):n);
const seuil=n=>Math.round(120*(n-1)**1.55),niveau=xp=>{let n=1;while(xp>=seuil(n+1))n++;return n};
let rare={};

// ---------- sauvegarde ----------
let tSauve;
function sauver(){P.maj=Date.now();P.regl={...Son.reg};ecrireLocal('gloup',P);clearTimeout(tSauve);tSauve=setTimeout(()=>{if(dbDoc)dbDoc.set(JSON.parse(JSON.stringify(P))).catch(()=>{})},2500)}
async function nuage(){
  try{
    if(!window.claude||!claude.use)return;const db=await claude.use('db'),us=await claude.use('user');if(!db||!us)return;const id=await us.id();if(!id)return;
    const d=db.collection('data/users/'+id).doc('gloup'),s=await d.get();
    if(!s.exists&&s.metadata&&s.metadata.fromCache)return;
    if(s.exists){const q=s.data();if(q&&(q.xp>P.xp||q.xp===P.xp&&q.maj>P.maj)){const l=P.lang;Object.assign(P,JSON.parse(JSON.stringify(q)));if(etat!=='menu')P.lang=l;Object.assign(Son.reg,P.regl);Son.appliquer();if(Son.reg.fluide)Rendu.fluide(true);ecrireLocal('gloup',P);Rendu.skin(P.skin);Rendu.tenue(P.tenue);if(etat==='menu')P.lang!==l?langue(P.lang):menu()}}
    dbDoc=d;if(P.xp)sauver();brancher(db,id,us);
  }catch(e){}
}


// ---------- langue ----------
async function langue(l){
  P.lang=l;T=LANGUES[l];document.documentElement.lang=l;pret=false;
  const tot=T.poids.reduce((a,x)=>a+x[1],0);rare={};T.poids.forEach(([c,f])=>rare[c]=Math.min(60,Math.max(0,Math.round((3/(f/tot*100)-.7)*2)*5)));
  textes();menu();ecrireLocal('gloup',P);connus=Object.fromEntries((lireLocal('gloup-mots-'+l)||'').split(' ').filter(Boolean).map(m=>[m,1]));
  const b=$('#bjouer');b.disabled=true;b.style.fontSize='19px';b.textContent=T.charge;
  try{await Dico.charger(l,n=>{if(P.lang===l)b.textContent=T.charge+' · '+Math.round(n/1024)+(P.lang==='fr'?' Ko':' KB')});if(P.lang!==l)return;pret=true;b.disabled=false;b.style.fontSize='';b.textContent=sauvee()?T.reprendre:T.jouer;if(self.CrokiApp)CrokiApp.pret()}
  catch(e){if(P.lang===l){b.disabled=false;b.textContent=T.reessayer;$('#aide').textContent=T.erreur;$('#aide').hidden=false}}
}
function textes(){
  $('#lang').textContent=P.lang.toUpperCase();$('#lang').ariaLabel=T.langue;$('#bregl').ariaLabel=T.reglages;$('#bmel').ariaLabel=T.melange;$('#bpause').ariaLabel=T.pause;$('#bfermer').ariaLabel=T.fermer;
  for(const[k,t]of[['#bdress',T.dressing],['#brang',T.classement],['#balbum',T.album],['#bduel',T.duel],['#bzen',T.zen]])$(k+' span').textContent=t;$('#bpartage').textContent=T.partager;$('#bfinir').textContent=T.terminer;$('#bcompare').textContent=T.comparer;$('#bflamme').ariaLabel=T.flammeT;$('#pause h2').textContent=T.pause;$('#breprendre').textContent=T.reprendre;$('#bregl2').textContent=T.reglages;$('#bquitter').textContent=T.menu;$('#brejouer').textContent=T.rejouer;$('#bmenu').textContent=T.menu;
  const s=document.querySelectorAll('.stats span');s[0].textContent=T.mots;s[1].textContent=T.meilleur;s[2].textContent=T.combo;
}
const sauvee=()=>{const r=lireLocal('gloup-partie');return r&&r.lang===P.lang&&r.g?r:null};

// ---------- écrans ----------
function voir(e){etat=e;$('#hud').hidden=!(e==='jeu'||e==='pause');$('#menu').hidden=e!=='menu';$('#pause').hidden=e!=='pause';$('#fin').hidden=e!=='fin'}
// le monstre se met dans l'espace libre entre le titre et le bas de l'écran
var VUE={z:1,pay:false,bx:innerWidth/2};
function loger(){if(majPlace())return;const a=etat==='menu'?['#menu h1','#bjouer']:etat==='fin'?['#fin .info','#fin .bas']:null;if(!a)return;if(VUE.pay){const r=$(etat==='menu'?'#menu header':'#fin>div').getBoundingClientRect();Rendu.place($(a[0]).getBoundingClientRect().bottom+4,innerHeight-34,r.left+r.width/2,r.width)}else Rendu.place($(a[0]).getBoundingClientRect().bottom+4,$(a[1]).getBoundingClientRect().top-4)}
// à côté d'une fenêtre ouverte (dressing, évolution)
function logerFeuille(){const f=$('#feuille>div');if(VUE.pay){const l=f.offsetLeft*VUE.z;Rendu.place(50,innerHeight-34,l/2,l)}else Rendu.place(70,innerHeight-f.offsetHeight*VUE.z-2)}
function barreXP(b,n,xp){const l=niveau(xp);n.textContent=dire(T.niv,l);b.style.width=100*(xp-seuil(l))/(seuil(l+1)-seuil(l))+'%'}
function menu(){
  voir('menu');Rendu.menu(1);Rendu.chaleur(0);Rendu.poserMonde(0);Rendu.monstre.peur(0);Rendu.monstre.dodo(0);Rendu.monstre.taille(grandeur());Rendu.monstre.couronne(false);Son.musique(false);document.body.classList.remove('zen','duel');
  $('#aide').textContent=T.aide;$('#aide').hidden=P.mots>10;gainPieces();const jf=jourFait();$('#bjour span').textContent=T.jourC;$('#bjour small').textContent=jf?nf(jf.s):'';$('#bjour').classList.toggle('fait',!!jf);$('#bduel small').textContent=Object.values(duels()).filter(d=>!d.moi).length||'';{const n=flamme();$('#bflamme b').textContent=n;$('#bflamme').classList.toggle('eteinte',!(P.flamme&&P.flamme.d===aujourd()))}barreXP($('#mxp'),$('#mniv'),P.xp);$('#mrec').textContent=T.record+' '+nf(P.rec[P.lang]||0);
  dessinerMissions();$('#bregl').classList.toggle('neuf',!!apkNeuf());if(majAttend){majAttend=false;setTimeout(majOuvrir,500)}
  if(pret)$('#bjouer').textContent=sauvee()?T.reprendre:T.jouer;
  loger();
}
function feuille(titre,remplir){$('#feuille h2').textContent=titre;const c=$('#feuille .corps');c.textContent='';const g=document.createElement('div');g.className='grille';c.append(g);
  const aj=(txt,actif,f,o={})=>{const b=document.createElement('button');b.className='choix';if(actif!=null)b.setAttribute('aria-pressed',!!actif);if(o.t)b.append(o.t);b.append(txt);if(o.sous){const s=document.createElement('small');s.textContent=o.sous;b.append(s)}b.disabled=!!o.bloque;b.onclick=()=>{Son.demarrer();Son.clic();Son.vibre(12);f()};g.append(b)};
  remplir(aj,c);$('#feuille').hidden=false}
const fermer=()=>{$('#feuille').hidden=true;finDressing();loger();if(majAttend&&etat==='menu'){majAttend=false;setTimeout(majOuvrir,400)}};
const fLangue=()=>feuille(T.langue,a=>{for(const l in LANGUES)a(LANGUES[l].nom,l===P.lang,()=>{fermer();if(l!==P.lang){langue(l).then(sauver)}})});
const fRegl=()=>feuille(T.reglages,(a,c)=>{for(const k of['musique','sons','vibrations','fluide'])a(T[k],Son.reg[k],()=>{Son.reg[k]=!Son.reg[k];Son.appliquer();sauver();if(k==='vibrations')Son.vibre([60,60,120]);if(k==='fluide')Rendu.fluide(Son.reg.fluide);fRegl()});a(LEGAL[P.lang][0],null,fLegal);if(apkNeuf())a(T.majT,null,()=>{fermer();majOuvrir()});{const q=Rendu.etatQ(),p=document.createElement('p');p.className='avis';p.textContent='Croki'+(self.CrokiApp?' · version '+CrokiApp.version():'')+' · '+q[1]+' FPS · Q'+q[0];c.append(p)}});
const fSkins=()=>feuille(T.dressing,(a,c)=>{c.prepend(onglets('tuiles'));const n=niveau(P.xp);SKINS.forEach((s,i)=>{const t=document.createElement('div');t.className='t gros';t.style.background=s.corps[0];t.style.color=s.lettre;t.textContent='G';a(T.skins[i],i===P.skin,()=>{P.skin=i;Rendu.skin(i);sauver();fSkins()},{t,bloque:n<s.niv,sous:n<s.niv?dire(T.niv,s.niv):''})})});

// ---------- grille ----------
const VOY=new Set(['a','e','i','o','u','y']);
function piocher(cpt,rnd=Math.random){
  let v=0,n=0;for(const k in cpt){n+=cpt[k];if(VOY.has(k))v+=cpt[k]}
  for(let essai=0;;essai++){
    let r=rnd()*T.poids.reduce((a,x)=>a+x[1],0),l='e';for(const[c,w]of T.poids){r-=w;if(r<=0){l=c;break}}
    if(essai<12){const c=cpt[l]||0,vo=VOY.has(l);if(vo&&v>=12)continue;if(!vo&&n-v>=15)continue;if(c>=(l==='e'?4:vo?3:rare[l]>10?1:3))continue}
    cpt[l]=(cpt[l]||0)+1;return l;
  }
}
const lue=u=>u.type==='joker'?'*':u.type==='gel'?'#':u.l;
// Remplit les cases vides en cherchant une combinaison riche en mots courants
function remplir(budget=16,mini=16){
  const vides=[];for(let i=0;i<25;i++)if(!G.g[i])vides.push(i);if(!vides.length)return;
  if(G.colo){const N=[0,0,0,0,0],h=[0,0,0,0,0];vides.forEach(i=>N[i%5]++);for(let k=vides.length;k--;){const i=vides[k],c=i%5;G.g[i]=Rendu.creer(i,G.colo[c](),'',7+N[c]*.4,G.dTombe+.03*c+h[c]++*.055)}noter(Dico.resoudre(G.g.map(lue)).keys());return}
  const base={};G.g.forEach(u=>{if(u&&u.l!=='*')base[u.l]=(base[u.l]||0)+1});let best=null,t0=performance.now(),n=0;
  do{const cpt={...base},ls=vides.map(()=>piocher(cpt)),g=G.g.map(u=>u?lue(u):null);vides.forEach((i,k)=>g[i]=ls[k]);
    const s=Dico.resoudre(g);let q=0;for(const m of s.keys())if(!G.vus[m])q+=m.length>4?3:m.length>3?1.6:.7;
    if(!best||q>best.q)best={q,ls,s};n++}while((best.q<mini&&n<40||performance.now()-t0<budget)&&performance.now()-t0<budget*9&&!(best.q>mini*3.2));
  noter(best.s.keys());
  const col=[0,0,0,0,0];for(let k=vides.length;k--;)col[vides[k]%5]++;const rg=[0,0,0,0,0];
  for(let k=vides.length;k--;){const i=vides[k],c=i%5;G.g[i]=Rendu.creer(i,best.ls[k],surprise(),7+col[c]*.4,G.dTombe+.03*c+rg[c]++*.055)}
}
// type d'une nouvelle tuile en partie normale
function surprise(){
  if(G.zen)return'';
  if(G.motsN<3)return'';const r=Math.random(),n=k=>G.g.filter(u=>u&&u.type===k).length;
  if(r<.035)return'or';if(r<.056&&G.motsN>5&&G.feu<=0&&!n('piment'))return'piment';
  if(r<.056+Math.min(.09,.035+G.monde*.012)&&G.monde>1&&n('gel')<3){premiere('gel',T.gelAide);return'gel'}return'';
}
function premiere(k,txt){if(P.vu[k])return;P.vu[k]=1;Rendu.apres(1.1,()=>pop(txt,{cls:'xs long',y:.27}))}
function degeler(u){Rendu.changer(u,'');u.ph2=.5;Rendu.eclats(Rendu.centre(u),COULG,14,.9);Rendu.brille(Rendu.centre(u),'#d8f6ff',10,1);Son.glace();Son.vibre(30);G.score+=50;G.casse++}
const COULG=new THREE.Color('#c4efff');
function tomber(){
  for(let c=0;c<5;c++){let bas=4;for(let r=4;r>=0;r--){const u=G.g[r*5+c];if(u){if(r!==bas){G.g[bas*5+c]=u;G.g[r*5+c]=null;Rendu.vers(u,bas*5+c,G.dTombe+.02*c)}bas--}}}
}

// ---------- partie ----------
const grandeur=()=>1+stade()*.012;
function nouvelle(r,mode='n',duel=null){
  if(r){mode=r.mode||(r.jour?'j':'n');duel=r.duel||null}
  Son.demarrer();Rendu.vider();Rendu.lier([],0);
  G={g:Array(25).fill(null),ch:[],score:0,aff:0,faim:REGLES.faim,combo:1,comboT:0,comboM:1,fren:0,frenN:0,vus:{},motsN:0,best:null,monde:1,mange:0,mel:3,chance:0,chT:0,t:0,oisif:0,reussies:[],xp:0,dTombe:0,pret:0,tuto:!P.tuto,recA:P.rec[P.lang]||0,battu:false,mode,jour:mode==='j'?r&&r.jour||aujourd():null,duel,zen:mode==='z',sage:mode==='z'||mode==='d',duree:mode==='j'?DUREE_JOUR:mode==='d'?DUREE_DUEL:0,rates:[],coffre:0,evo:0,feu:0,vT:16,casse:0,or:0,lens:''};
  if(mode!=='n'){G.recA=0;G.tuto=false}if(G.jour)G.colo=colonnes(G.jour+P.lang);if(duel)G.colo=colonnes('duel'+duel.s+P.lang);
  Rendu.feu(0);const cl=document.body.classList;cl.toggle('jour',!!G.duree);cl.toggle('zen',G.zen);cl.toggle('duel',!!duel);$('#monde span').textContent=duel?T.mots:T.monde;
  if(r){const s=r;['score','faim','vus','motsN','best','monde','mange','mel','chance','t','comboM','xp','recA','battu','lens','or','rates'].forEach(k=>{if(s[k]!=null)G[k]=s[k]});if(s.col)s.col.forEach((n,c)=>{while(G.colo[c].lu()<n)G.colo[c]()});G.aff=G.score;s.g.forEach((x,i)=>G.g[i]=Rendu.creer(i,x[0],x[1],8,.02*i));G.tuto=false}
  else if(G.colo){const g0=G.jour?grille(G.jour+P.lang):txtGrille(duel.g);noter(Dico.resoudre(g0).keys());g0.forEach((l,i)=>G.g[i]=Rendu.creer(i,l,'',8,.25+.02*(24-i)))}
  else if(G.tuto)remplirTuto();else{G.dTombe=.25;remplir(60,26);G.dTombe=0}
  ecrireLocal(CLES[mode],null);if(G.duree)garderJour();voir('jeu');Rendu.menu(0);Rendu.poserMonde(G.monde-1);Rendu.monstre.dodo(0);Rendu.monstre.peur(0);Rendu.monstre.taille(grandeur()+Math.min(.18,(G.monde-1)*.03));Rendu.monstre.couronne(G.battu);Rendu.monstre.joie(.8);
  $('#pops').textContent='';$('#alerte').style.opacity=0;Son.sourdine(false);Son.energie(0);Son.transpo((G.monde-1)%4);Son.musique(true);Son.melange();majHud();
  if(!r)Rendu.apres(.9,()=>pop(G.jour?T.jour:duel?T.duel:G.zen?T.zen:T.monde+' '+G.monde,{cls:G.jour?'xl moyen':'xl',y:.45}));
}
function remplirTuto(){let ok=0;for(let n=0;n<40&&!ok;n++){Rendu.vider();G.g.fill(null);G.dTombe=.2;remplir(30,26);ok=[...Dico.resoudre(G.g.map(lue)).keys()].some(m=>m.length===4)}G.dTombe=0}
function exporter(){return{lang:P.lang,mode:G.mode,jour:G.jour,duel:G.duel,col:G.colo&&G.colo.map(f=>f.lu()),g:G.g.map(u=>[u.l,u.type==='vite'?'':u.type]),...Object.fromEntries(['score','faim','vus','motsN','best','monde','mange','mel','chance','t','comboM','xp','recA','battu','lens','or','rates'].map(k=>[k,G[k]]))}}
function garderJour(){if(G.g.every(Boolean))ecrireLocal(CLES[G.mode],exporter())}
function garderMots(){ecrireLocal('gloup-mots-'+P.lang,Object.keys(connus).slice(-9000).join(' '))}
var garder=()=>{if(G&&(etat==='jeu'||etat==='pause')&&!G.fini&&G.g.every(Boolean)){if(G.duree)garderJour();else if(G.motsN)ecrireLocal(CLES[G.mode],exporter());if(G.motsN){garderMots();sauver()}}};

function majHud(){$('#nbmel').textContent=G.mel;$('#bmel').style.opacity=G.mel?1:.45;$('#monde b').textContent=G.duel?G.motsN:G.monde;$('#score span').textContent=G.duel?(e=>e?e.n+' : '+nf(e.s):T.duel)(meilleurEux(G.duel)):G.zen?T.zen:G.jour?dire(T.jourN,numero(G.jour)):G.recA?T.record+' '+nf(Math.max(G.recA,G.score)):'';if(!G.duel)$('#combo b').textContent='×'+G.combo;$('#combo').style.opacity=G.duel||G.combo>1?1:0}
function pop(txt,{cls='',x=.5,y=.4,px}={}){const d=document.createElement('div');d.className='pop gros '+cls;d.textContent=txt;d.style.left=px?px[0]/VUE.z+'px':VUE.pay&&x===.5?VUE.bx/VUE.z+'px':x*100+'%';d.style.top=px?px[1]/VUE.z+'px':y*100+'%';$('#pops').append(d);setTimeout(()=>d.remove(),2700)}

const multi=()=>G.sage?1:Math.min(REGLES.comboMax,G.combo)*(G.fren>0?2:1);
function valeur(ch,mot){if(G.duel)return PTS_DUEL[Math.min(10,mot.length)];const L=Math.min(10,mot.length);let v=REGLES.points[L];for(const u of ch){v+=rare[u.l]||0;if(u.type==='or')v=v*2;if(u.type==='vite')v=v*3}return Math.round(v/5)*5*multi()}
function evaluer(){
  const ch=G.ch,m=$('#mot');G.val=null;
  if(!ch.length){m.hidden=true;Rendu.lier([],0);return}
  const r=ch.length>1?Dico.lire(ch.map(lue)):null,ok=r&&r.mot.length>2;
  if(ok)G.val=r;
  m.hidden=false;m.className='gros'+(G.val?' oui':'');m.firstElementChild.textContent=ok?Dico.joli(r.mot):ch.map(u=>u.type==='joker'?'★':u.l.toUpperCase()).join('');
  const s=m.lastElementChild;s.hidden=!ok;s.textContent=ok?'+'+nf(valeur(ch,r.mot)):'';
  m.style.fontSize=(m.firstElementChild.textContent.length>7?24:32)+'px';
  Rendu.lier(ch,G.val?2:1);
}
function toucher(i){
  const u=G.g[i],ch=G.ch;if(!u||!u.g.visible||u.mange)return;
  if(u.type==='gel'){if(G.tg!==u){G.tg=u;Rendu.trembler([u]);Son.tinte();Son.vibre(20);if(!ch.length)pop(T.gelAide,{cls:'xs long',y:.27})}return}G.tg=null;
  const k=ch.indexOf(u);
  if(k>=0){if(k===ch.length-2){ch.pop();Son.retour(ch.length);Son.tac(25);evaluer()}return}
  if(ch.length&&!Dico.V[ch[ch.length-1].i].includes(i))return;
  if(ch.length&&!u.pret&&Math.abs(u.y-u.ty)>.5)return;
  ch.push(u);u.vs+=3.5;const av=G.val;evaluer();Son.lettre(ch.length);Son.tac(38+ch.length*7+(G.val?20:0));if(G.val&&!av)Son.valide(ch.length);
  Rendu.onde(u,G.val?1.5:1);Rendu.brille(Rendu.centre(u),G.val?'#7dffa8':'#ffffff',G.val?6:3,.55,.32);Rendu.monstre.gueule(Math.min(.9,.15+ch.length*.13));G.oisif=0;
}
function relacher(){
  const ch=G.ch;if(!ch.length)return;
  if(G.val)manger(ch.slice(),G.val);
  else{
    Rendu.monstre.gueule(.15);
    if(ch.length>1){Rendu.trembler(ch);Son.rate();Son.vibre([14,40,14]);Rendu.lier(ch,3);const c=ch.slice();setTimeout(()=>{if(!G.ch.length)Rendu.lier([],0)},180);
      const m=$('#mot');m.className='gros non';m.lastElementChild.textContent=T.inconnu;m.lastElementChild.hidden=ch.length<3;clearTimeout(G.tm);G.tm=setTimeout(()=>{if(!G.ch.length)m.hidden=true},620)}
    else{Rendu.lier([],0);$('#mot').hidden=true}
  }
  G.ch=[];G.val=null;
}
function manger(ch,r){
  const mot=r.mot,L=mot.length;clearTimeout(G.tm);$('#mot').hidden=true;Rendu.lier([],0);
  if(G.sage)G.combo=1;else if(G.motsN&&G.comboT>0||G.fren>0){G.combo++;G.comboM=Math.max(G.comboM,G.combo);avance('combo',G.combo)}else G.combo=1;
  const pts=valeur(ch,mot);G.comboT=G.comboMax=Math.max(5.5,REGLES.comboT-(G.monde-1)*.6)+(L>4?1.5:0);
  G.vus[mot]=1;G.motsN++;G.oisif=0;if(!G.best||pts>G.best.pts)G.best={mot,pts};
  // cases soufflées par les tuiles spéciales
  const pris=new Set(ch),bonus=new Set();let boum=0,zap=0;
  const file=ch.filter(u=>u.type==='bombe'||u.type==='eclair');
  while(file.length){const u=file.shift(),x=u.i%5,y=u.i/5|0;u.type==='bombe'?boum++:zap++;G.g.forEach((w,i)=>{if(!w||pris.has(w)||bonus.has(w)||w.type==='gel')return;const X=i%5,Y=i/5|0;if(u.type==='bombe'?Math.abs(X-x)<2&&Math.abs(Y-y)<2:X===x||Y===y){bonus.add(w);if(w.type==='bombe'||w.type==='eclair')file.push(w)}})}
  G.lens+=Math.min(9,L);
  for(const u of ch)if(u.type==='vite'){G.or++;P.pieces+=5;Son.special();Rendu.anneau(Rendu.centre(u),'#ffd21f',2.4,.5);Rendu.apres(.35,()=>pop('×3  '+dire(T.gagne,5),{cls:'xs',y:.29}))}
  if(ch.some(u=>u.type==='piment')){G.feu=10;Rendu.apres(.55,()=>{Rendu.feu(1);Son.feu();Son.vibre([50,30,50,30,90]);Rendu.secouer(.6);pop(T.piment,{cls:'xl',y:.4})})}
  let brule=0;if(G.feu>0){const L=G.g.filter(w=>w&&!pris.has(w)&&!bonus.has(w)&&!w.type).sort(()=>Math.random()-.5).slice(0,4);L.forEach(w=>bonus.add(w));brule=L.length}
  const zone=new Set();for(const u of[...pris,...bonus])for(const v of Dico.V[u.i])zone.add(v);for(const v of zone){const w=G.g[v];if(w&&w.type==='gel'){bonus.delete(w);Rendu.apres(.1,()=>degeler(w));w.type='gele'}}
  const spe=ch.filter(u=>u.type&&!['or','vite','gele'].includes(u.type)).length;if(spe)avance('spe',spe);
  const ptsB=bonus.size*20*multi(),dern=ch[ch.length-1];
  const px=Rendu.pos2(dern.i);
  // chaque lettre éclate à son tour avec son coup, de plus en plus fort ; la dernière avalée fait un dernier « gloup »
  const N=ch.length,PAS_L=N>7?.065:.078,d0=N*PAS_L;
  ch.forEach((u,k)=>{G.g[u.i]=null;Rendu.croquer(u,k*PAS_L,()=>{Son.glou(k);if(k===N-1)Son.tac(70)},L>4?1.25:1);Rendu.apres(k*PAS_L,()=>{Son.crac(k);Son.tac(N>1?50+50*k/(N-1):60)})});
  if(boum||zap)Rendu.apres(d0,()=>{boum?Son.boum():Son.zap();Son.vibre([60,30,40]);Rendu.secouer(.75);pop(boum?T.bombe:T.eclair,{cls:'xl',y:.36})});
  let q=0;for(const u of bonus){G.g[u.i]=null;Rendu.anneau(Rendu.centre(u),boum||brule?'#ff8a2b':'#8feaff',1.3,.35);Rendu.croquer(u,d0+.04+q++*.018,q%3===0?()=>Son.glou(q%6):null,1.4)}
  // tuile gagnée : elle prend la place de la dernière lettre
  const don=G.duel?'':L>=7?'joker':L===6?'eclair':L===5?'bombe':'';G.dTombe=d0+(bonus.size?.12:.02);
  if(don){const i=dern.i,l=don==='joker'?'*':dern.type==='joker'?'e':dern.l;const n=Rendu.creer(i,l,don);n.g.visible=false;n.delai=d0;n.s=.2;n.vs=6;G.g[i]=n;Rendu.apres(d0,()=>{Rendu.anneau(Rendu.centre(n),MONDES[(G.monde-1)%6].vif,2.2,.5);Rendu.brille(Rendu.centre(n),MONDES[(G.monde-1)%6].vif,16,1,.6);Son.special()});if(!P.tutoS&&G.motsN<30){P.tutoS=1;Rendu.apres(1.2,()=>pop(T.tuto2,{cls:'xs',y:.3}))}}
  tomber();remplir();G.dTombe=0;
  // points, faim, ambiance
  G.score+=pts+ptsB;G.mange+=ch.length+bonus.size;nourrir(ch.length+bonus.size);avanceLettres(mot);Rendu.apres(d0+.9,()=>{if(etat==='jeu'&&G&&!G.fini)apresMot(L)});
  if(G.chT>0){G.chT=0;G.faim=38;$('#alerte').style.opacity=0;Son.sourdine(false);Rendu.monstre.peur(0);pop(T.sauve,{cls:'xl',y:.36});Son.record()}
  else G.faim=Math.min(REGLES.faim,G.faim+REGLES.repas[Math.min(10,L)]+bonus.size*1.5);
  const ba=$('#barre');ba.classList.remove('plein');void ba.offsetWidth;ba.classList.add('plein');clearTimeout(G.tb);G.tb=setTimeout(()=>ba.classList.remove('plein'),500);
  Son.accord(Math.min(9,G.combo-1));Son.energie(Math.min(6,G.combo-1));
  Rendu.anneau(Rendu.centre(dern),'#ffffff',1.6+L*.25);Rendu.secouer(.12+L*.045);if(L>5)Rendu.apres(d0,()=>Rendu.ralenti(.26));
  Rendu.apres(d0+.42,()=>Rendu.monstre.joie(Math.min(1.4,.5+L*.12)));
  pop('+'+nf(pts),{px:[Math.min(innerWidth-60,Math.max(60,px[0])),px[1]]});if(ptsB)Rendu.apres(.25,()=>pop('+'+nf(ptsB),{px:[VUE.bx,px[1]-50*VUE.z]}));
  if(L>=6)motGeant(mot,PAS_L);else if(L===5&&!boum&&!zap)Rendu.apres(.1,()=>pop(T.bravo[0],{cls:'xl',y:.36}));
  Rendu.apres(d0,()=>Rendu.souffle(dern,1+L*.35));rebond('#score b',1.08+Math.min(.3,L*.035));
  if(r.rang===0&&L>3){if(!G.duel)G.score+=50;avance('rare');Rendu.apres(.3,()=>pop(T.rare+(G.duel?'':' +50'),{cls:'xs',y:.29}))}
  if(!connus[mot]){connus[mot]=1;P.mots++;G.xp+=4;avance('neuf')}
  avance('mots');if(L>4)avance('l5');if(L>5)avance('l6');avance('score',G.score);
  if(!G.sage&&G.combo%5===0&&G.fren<=0)frenesie();else Rendu.chaleur(G.fren>0?1.15:Math.min(.8,(G.combo-1)*.18));
  if(G.mode==='n'&&!G.battu&&G.recA>0&&G.score>G.recA){G.battu=true;Rendu.apres(.6,()=>{Rendu.monstre.couronne(true);Son.record();Son.vibre([40,40,40,40,90]);pop(T.battu,{cls:'xl',y:.3})})}
  if(!G.duel&&G.mange>=but())mondeSuivant();
  if(G.tuto&&G.motsN>=2){G.tuto=false;P.tuto=1;sauver()}
  $('#combo').style.transform='scale(1.35)';setTimeout(()=>$('#combo').style.transform='',130);majHud();
}
const but=()=>24+G.monde*8;
function frenesie(){G.fren=REGLES.frenT;G.frenN++;avance('fren');Rendu.chaleur(1.15);Rendu.apres(.3,()=>{Son.frenesie();Son.vibre([30,30,30,30,30,30,80]);Rendu.secouer(.5);Rendu.vague();pop(T.frenesie,{cls:'xl',y:.42})})}
function mondeSuivant(){
  G.monde++;G.mange=0;G.mel=Math.min(5,G.mel+1);G.faim=Math.min(REGLES.faim,G.faim+30);const b=G.zen?0:200*(G.monde-1);G.score+=b;avance('monde',G.monde);
  Rendu.apres(.75,()=>{Rendu.poserMonde(G.monde-1);Rendu.vague();Rendu.monstre.taille(grandeur()+Math.min(.18,(G.monde-1)*.03));Rendu.monstre.joie(1.5);Son.monde();Son.transpo((G.monde-1)%4);Son.vibre([30,50,30,50,70]);Rendu.brille(Rendu.monstre.ou(),'#ffffff',40,1.7,.7);pop(T.monde+' '+G.monde+(b?'  +'+nf(b):''),{cls:'xl',y:.46})});
}
function melanger(){
  if(!G.mel||G.ch.length||etat!=='jeu'||G.fini)return;G.mel--;G.oisif=0;Son.melange();Son.vibre([15,30,15,30,15]);
  let best=null;for(let n=0;n<14;n++){const o=[...G.g.keys()].sort(()=>Math.random()-.5),g=o.map(k=>lue(G.g[k])),s=Dico.resoudre(g);let q=0;for(const m of s.keys())if(!G.vus[m])q+=m.length-2;if(!best||q>best.q)best={q,o}}
  const g=best.o.map(k=>G.g[k]);g.forEach((u,i)=>{G.g[i]=u;Rendu.vers(u,i,.012*i);u.ph2=.5});majHud();
}
function finir(){
  G.fini=true;G.ch=[];Rendu.lier([],0);$('#mot').hidden=true;$('#alerte').style.opacity=0;Son.musique(false);Son.sourdine(false);G.sage?Son.record():Son.fin();Son.vibre([80,60,120]);Rendu.chaleur(0);Rendu.monstre.peur(0);Rendu.monstre.dodo(G.sage?0:1);Rendu.monstre.gueule(.12);if(G.sage)Rendu.monstre.joie(1.2);
  let rate=null;for(const[m,c]of Dico.resoudre(G.g.map(lue)))if(!G.vus[m]&&m.length<9&&(!rate||m.length>rate.m.length))rate={m,c};
  if(rate){let k=0;const us=rate.c.map(i=>G.g[i]);us.forEach((u,j)=>Rendu.apres(.5+j*.1,()=>{Rendu.lier(us.slice(0,j+1),1);Son.lettre(j)}));Rendu.apres(.45,()=>pop(T.rate+' '+Dico.joli(rate.m),{cls:'xs long',y:.36}))}
  const memo=G.rates.concat(rate?rate.m:[]).filter(m=>!G.vus[m]).sort((a,b)=>b.length-a.length)[0];const lots=[];if(G.motsN)allumer(lots);if(G.duel)finDuel();
  Rendu.feu(0);P.parties++;const J=G.jour,recA=P.rec[P.lang]||0,bat=G.mode==='n'&&G.score>recA;if(bat)P.rec[P.lang]=G.score;
  const sous=G.zen?Math.min(40,G.motsN>>1):G.duel?G.motsN+10:G.motsN+(G.monde-1)*5+(J?25:0)+(bat&&recA?15:0);P.pieces+=sous;
  if(J){P.jours[P.lang]={d:J,s:G.score,m:G.motsN,c:G.comboM,b:G.lens.slice(0,30)};if(P.serie.d!==J)P.serie={d:J,n:P.serie.d===aujourd(-1)?(P.serie.n||0)+1:1}}ecrireLocal(CLES[G.mode],null);publier();
  const n0=niveau(P.xp),gain=Math.round(G.score/(G.zen?60:22))+G.motsN*3+G.xp+G.reussies.length*90,x0=P.xp;P.xp+=gain;garderMots();paliers(compterAlbum(),lots);sauver();
  const f=$('#fin');f.querySelector('h2').textContent=G.zen?T.zenFin:G.duree?T.tempsFini:T.fin;$('#brejouer').hidden=!!G.duree;$('#bpartage').hidden=!G.duree;const eux=G.duel&&meilleurEux(G.duel);$('#bpartage').textContent=G.duel?eux?T.duelRep:T.duelEnv:T.partager;$('#bcompare').hidden=!eux;dessinerRate(null);f.querySelector('.stats').children[2].lastElementChild.textContent=G.sage?T.longs:T.combo;const mode=G.mode,Du=G.duel;$('#fmots').textContent=G.motsN;$('#fbest').textContent=G.best?Dico.joli(G.best.mot):'–';$('#fbest').style.fontSize=G.best&&G.best.mot.length>7?'16px':'';$('#fcombo').textContent=G.sage?[...G.lens].filter(c=>c>4).length:'×'+G.comboM;
  const inf=f.querySelector('.info');inf.textContent='';const ga=f.querySelector('.gains');ga.textContent='';barreXP($('#fxp'),$('#fniv'),x0);
  const lig=(t,c)=>{const d=document.createElement('div');d.textContent=t;if(c)d.className=c;ga.append(d)};
  setTimeout(()=>{if(etat!=='jeu')return;voir('fin');Rendu.lier([],0);dessinerRate(memo);Rendu.menu(1);loger();Rendu.lacher();
    const t0=performance.now(),D=Math.min(1400,500+G.score/6),tot=f.querySelector('.total');let der=0;
    const va=()=>{if(etat!=='fin'||!G)return;const k=Math.min(1,(performance.now()-t0)/D);tot.textContent=nf(G.score*(1-(1-k)**3));if(k-der>.06){der=k;Son.compte(k);Son.vibre(5)}if(k<1&&etat==='fin')requestAnimationFrame(va);else if(etat==='fin'){
      if(bat&&recA>0||bat&&G.score){inf.innerHTML='';const b=document.createElement('div');b.className='record gros';b.textContent=T.battu;inf.append(b);Son.record();Rendu.monstre.dodo(0);Rendu.monstre.couronne(true);Rendu.monstre.joie(1.4);Son.vibre([40,40,90])}
      else{const q=rattrape(J?'j':'r'),e=recA-G.score;inf.textContent=Du?eux?verdict(Du):T.duelEnvAide:mode==='z'?'':J?(q?dire(T.passer,q.e).replace('{p}',q.n):liste('j').length>1?T.premier:T.demain+(P.serie.n>1?' '+dire(T.serie,P.serie.n):'')):dire(T.manque,e)}
      lig(dire(T.gagne,sous),'ok');
      barreXP($('#fxp'),$('#fniv'),P.xp);const n1=niveau(P.xp);if(n1>n0)feteNiveau(n1);if(mode==='n')scoreMonde(G.score).then(q=>{if(!q||etat!=='fin')return;const d=el('div','placeM',phrasePlaces(q.r));ga.prepend(d);if(q.av&&(q.r.m<q.av.m||q.r.p<q.av.p)){Son.accord(5);Son.vibre([20,30,40])}loger()});
      if(Du&&eux&&Du.moi.s>=eux.s){Son.record();Rendu.monstre.couronne(true);Rendu.monstre.joie(1.4)}G.reussies.forEach(m=>lig('✓ '+m,'ok'));if(G.coffre)lig(dire(T.coffre,COFFRE),'ok');if(G.evo)lig(T.evoUp+' '+nomEvo(G.evo),'ok');lots.slice(0,4).forEach(x=>lig(x,'ok'));{const l=SKINS.map((s,i)=>s.niv>n0&&s.niv<=n1?T.skins[i]:'').filter(Boolean);if(l.length)lig(T.debloque.replace('{s}',l.join(', ')),'ok')}loger();
    }};va()},rate?1900+rate.c.length*110:900);
}

// ---------- horloge du jeu ----------
let batt=0;
// La faim : très lente au début (barre pleine = environ 1 min 45), puis de plus en plus rapide
const vitesse=()=>REGLES.drain*(1+(G.t/95)**1.35+(G.t/210)**3+(G.monde-1)*.04);
function pas(dt){
  if(etat!=='jeu'||!G)return;
  if(G.aff!==G.score){G.aff+=Math.max(1,(G.score-G.aff)*Math.min(1,dt*9));if(G.aff>G.score)G.aff=G.score;$('#score b').textContent=nf(G.aff)}else if(!G.score)$('#score b').textContent=0;
  if(G.fini)return;G.t+=dt;G.oisif+=dt;
  if(G.fren>0){G.fren-=dt;if(G.fren<=0){G.fren=0;G.comboT=G.comboMax;Rendu.chaleur(Math.min(.8,(G.combo-1)*.18));Son.energie(Math.min(4,G.combo-1))}}
  else if(G.comboT>0&&!G.tuto){G.comboT-=dt;if(G.comboT<=0){G.comboT=0;if(G.combo>1){G.combo=1;Son.energie(0);Rendu.chaleur(0);majHud()}}}
  $('#acombo').setAttribute('stroke-dasharray',(G.fren>0?G.fren/REGLES.frenT:G.comboT/(G.comboMax||1))*100+' 100');
  $('#amonde').setAttribute('stroke-dasharray',Math.min(1,G.mange/but())*100+' 100');
  if(G.feu>0){G.feu-=dt;if(G.feu<=0){G.feu=0;Rendu.feu(0)}}
  if(G.duree){G.faim=100*(1-G.t/G.duree);if(G.duel){$('#acombo').setAttribute('stroke-dasharray',Math.max(0,G.faim)+' 100');$('#combo b').textContent=Math.max(0,Math.ceil(G.duree-G.t))}}else if(G.zen)G.faim=100;else for(const u of G.g)if(u&&u.type==='vite'){u.tv-=dt;if(u.tv<=0&&!G.ch.includes(u))Rendu.changer(u,'')}
  if(G.mode==='n'&&!G.tuto&&G.motsN>2){G.vT-=dt;if(G.vT<=0){G.vT=20+Math.random()*12;const l=G.g.filter(u=>u&&!u.type&&u.pret&&!G.ch.includes(u));if(l.length){const u=l[Math.random()*l.length|0];Rendu.changer(u,'vite');u.tv=10;Son.or();Rendu.anneau(Rendu.centre(u),'#ffd21f',2,.5);pop(T.vite,{cls:'xs',y:.27})}}}
  if(G.mode==='n'&&!G.tuto&&G.fren<=0&&!G.chT)G.faim-=vitesse()*dt*(G.t<3?0:1);
  const b=$('#barre'),bas=G.zen?false:G.duree?G.faim<900/G.duree:G.faim<24&&G.fren<=0;b.firstElementChild.style.transform='scaleX('+Math.max(0,G.faim)/100+')';b.classList.toggle('gel',G.fren>0);b.classList.toggle('bas',bas);
  if(!G.chT)Rendu.monstre.peur(bas?1-G.faim/24:0);
  if(bas||G.chT){batt-=dt;if(batt<=0){batt=G.chT?.55:.55+G.faim/40;Son.battement();Son.vibre([14,120,10])}}
  if(G.duree&&G.faim<=0){if(G.val)relacher();finir();return}
  if(G.faim<=0&&!G.chT){if(!G.chance){G.chance=1;G.chT=7;G.faim=0;$('#alerte').style.opacity=1;Son.sourdine(true);Rendu.monstre.peur(1);pop(T.chance,{cls:'xl',y:.4});Rendu.secouer(.4)}else if(!G.ch.length||!G.val){finir();return}}
  if(G.chT){G.chT-=dt;$('#acombo').setAttribute('stroke-dasharray',G.chT/7*100+' 100');$('#combo').style.opacity=1;$('#combo b').textContent=Math.max(0,Math.ceil(G.chT));if(G.chT<=0){G.chT=.001;if(G.val){relacher()}else{G.chT=0;finir();return}}}
  // coup de pouce quand on sèche
  const att=G.tuto?1.6:G.chT?2.5:G.duree?12:G.zen?15:7;if(G.oisif>att&&!G.ch.length&&Rendu.repos){G.oisif=G.tuto?-1.6:-1;indice()}
}
function indice(){
  let b=null;const vise=G.tuto?4:G.motsN<8?3.4:4;for(const[m,c]of Dico.resoudre(G.g.map(lue)))if(!G.vus[m]&&(!b||Math.abs(m.length-vise)<Math.abs(b.m.length-vise)))b={m,c};
  if(!b){G.mel=Math.max(1,G.mel);majHud();melanger();return}
  Rendu.indice(b.c.map(i=>G.g[i]));
  if(G.tuto){const d=$('#doigt'),pts=b.c.map(i=>Rendu.pos2(i)),t0=performance.now(),D=pts.length*330;pop(T.tuto.replace('{m}',Dico.joli(b.m)),{cls:'xs',px:[VUE.bx,pts.reduce((a,p)=>Math.min(a,p[1]),1e9)-46*VUE.z]});d.toggleAttribute('hidden',false);
    const va=()=>{const k=Math.min(1,(performance.now()-t0)/D)*(pts.length-1),a=Math.min(pts.length-2,k|0),f=k-a;d.style.left=(pts[a][0]+(pts[a+1][0]-pts[a][0])*f)/VUE.z+'px';d.style.top=(pts[a][1]+(pts[a+1][1]-pts[a][1])*f)/VUE.z+'px';if(performance.now()-t0<D+250&&!G.ch.length&&etat==='jeu')requestAnimationFrame(va);else d.toggleAttribute('hidden',true)};va()}
}

// ---------- doigt ----------
let doigtId=null,der=null;const toile=$('#toile');
toile.addEventListener('pointerdown',e=>{Son.demarrer();if(etat==='menu'){chatouille();return}if(etat!=='jeu'||G.fini||doigtId!==null)return;e.preventDefault();doigtId=e.pointerId;try{toile.setPointerCapture(e.pointerId)}catch(x){}der=Rendu.viser(e.clientX,e.clientY);if(der){const i=Rendu.caseA(der,.62);if(i>=0)toucher(i)}});
toile.addEventListener('pointermove',e=>{if(e.pointerId!==doigtId||etat!=='jeu'||!G.ch.length)return;
  const L=e.getCoalescedEvents?e.getCoalescedEvents():[];for(const v of L.length?L:[e]){const p=Rendu.viser(v.clientX,v.clientY);if(!p)continue;const a=der||p,n=Math.max(1,Math.ceil(a.distanceTo(p)/.12));for(let k=1;k<=n;k++){const i=Rendu.caseA(a.clone().lerp(p,k/n));if(i>=0)toucher(i)}der=p}});
const leve=e=>{if(e.pointerId!==doigtId)return;doigtId=null;der=null;Rendu.lacher();if(etat==='jeu'&&!G.fini)relacher()};
toile.addEventListener('pointerup',leve);toile.addEventListener('pointercancel',leve);
document.addEventListener('touchmove',e=>{if(e.target===toile)e.preventDefault()},{passive:false});

function pauser(){if(etat!=='jeu'||G.fini)return;$('#bfinir').hidden=!G.zen||!G.motsN;if(G.ch.length){G.ch=[];G.val=null;evaluer()}doigtId=null;garder();voir('pause');Son.sourdine(true)}
const appui=(s,f)=>$(s).onclick=()=>{Son.demarrer();Son.clic();Son.vibre(15);f()};
appui('#bjouer',()=>{if(!pret){langue(P.lang);return}nouvelle(sauvee())});appui('#brejouer',()=>nouvelle(null,G&&G.zen?'z':'n'));appui('#bfinir',()=>{voir('jeu');Son.sourdine(false);finir()});appui('#bduel',fDuel);appui('#bzen',lancerZen);appui('#balbum',fAlbum);appui('#bevo',fEvo);appui('#bflamme',fFlamme);appui('#bcompare',()=>voirDuel(G.duel.s));appui('#bmenu',()=>{Rendu.vider();G=null;menu()});
appui('#bpause',pauser);appui('#breprendre',()=>{voir('jeu');Son.sourdine(false)});appui('#bquitter',()=>{garder();Rendu.vider();G=null;Son.sourdine(false);menu()});
appui('#bjour',lancerJour);appui('#brang',()=>classement());appui('#bdress',dressing);$('#bpartage').onclick=e=>{Son.demarrer();Son.clic();if(G&&G.duel)envoyer(messageDuel(G.duel),e.currentTarget);else copier(e.currentTarget)};
appui('#bmel',()=>melanger());appui('#lang',fLangue);appui('#bregl',fRegl);appui('#bregl2',fRegl);appui('#bfermer',fermer);
$('#feuille').addEventListener('click',e=>{if(e.target.id==='feuille')fermer()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){pauser();Son.dodo()}else Son.reveil()});
addEventListener('pagehide',garder);

// ---------- démarrage ----------
Object.assign(Son.reg,P.regl);
Rendu.init(toile);if(Son.reg.fluide)Rendu.fluide(true);const placer=o=>{
  // tout l'habillage grandit avec la tablette, et passe sur deux colonnes quand elle est couchée
  const z=VUE.z=o.pay?Math.max(.78,Math.min(1.9,o.l/1000,o.h/640)):Math.max(1,Math.min(2,o.l/560,o.h/820)),h=document.documentElement;VUE.pay=o.pay;VUE.bx=o.pay?o.bx:o.l/2;
  h.classList.toggle('paysage',o.pay);h.style.setProperty('--z',z);h.style.setProperty('--cx',o.cx/z+'px');h.style.setProperty('--cw',Math.min(o.cw/z,560)+'px');
  $('#barre').style.setProperty('--large',(o.pay?Math.min(o.cw*.88,460*z):o.unite*5.6)/z+'px');
  $('#barre').style.top=(o.pay?o.h-12*z:o.plat+4)/z+'px';$('#mot').style.top=(o.pay?Math.max(150*z,o.tete-2):o.plat-5)/z+'px';$('#combo').style.top=$('#monde').style.top=(o.pay?74:(o.monstre-34)/z)+'px';
  if($('#feuille').hidden||!document.body.classList.contains('essayage'))loger();else logerFeuille()};placer.pas=pas;Rendu.surCadre(placer);
Rendu.skin(P.skin);P.tenue={tete:0,yeux:0,cou:0,poil:0,...P.tenue};Rendu.tenue(P.tenue);
if(!LANGUES[P.lang])P.lang=(navigator.languages||[navigator.language]).map(x=>x.slice(0,2).toLowerCase()).find(x=>LANGUES[x])||'fr';
if(!P.flamme&&P.serie.n)P.flamme={d:P.serie.d,n:P.serie.n,max:P.serie.n};
const lancer=langue(P.lang);nuage();lancer.then(()=>{if(pret)lienRecu();relance();if(apkNeuf()&&etat==='menu')majOuvrir()});addEventListener('hashchange',()=>{if(pret)lienRecu()});
if(window.claude&&claude.hot){claude.hot.snapshot&&claude.hot.snapshot(()=>{garder();return{r:G&&!G.fini&&etat!=='menu'&&G.g.every(Boolean)?exporter():null}});claude.hot.ready&&claude.hot.ready(async d=>{if(d&&d.r){await lancer;if(d.r.lang===P.lang&&pret&&etat==='menu'){nouvelle(d.r);voir('pause')}}})}
