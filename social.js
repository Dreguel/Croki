// Grille du jour, partage, classement et dressing.
const LIEN=/github\.io$/.test(location.hostname)?location.origin+location.pathname:'https://dreguel.github.io/Croki/',DUREE_JOUR=120;
const deux=n=>String(n).padStart(2,'0');
const aujourd=(k=0)=>{const d=new Date();d.setDate(d.getDate()+k);return d.getFullYear()+'-'+deux(d.getMonth()+1)+'-'+deux(d.getDate())};
const numero=d=>{const[a,m,j]=d.split('-').map(Number);return Math.round((Date.UTC(a,m-1,j)-Date.UTC(2026,11,24))/864e5)+1};
function hasard(texte){let h=1779033703;for(const c of texte)h=Math.imul(h^c.charCodeAt(0),3432918353),h=h<<13|h>>>19;return()=>{h=h+0x6D2B79F5|0;let t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const jourFait=()=>{const j=P.jours[P.lang];return j&&j.d===aujourd()?j:null};
const jourGarde=()=>{const r=lireLocal('gloup-partie-jour');return r&&r.lang===P.lang&&r.jour===aujourd()?r:null};
// Les lettres qui tombent dans chaque colonne sont les mêmes pour tout le monde
function colonnes(graine){
  const tot=T.poids.reduce((a,x)=>a+x[1],0);
  return[0,1,2,3,4].map(c=>{const r=hasard(graine+'col'+c);let suite=0,n=0;const f=()=>{n++;for(let e=0;;e++){let q=r()*tot,l='e';for(const[a,w]of T.poids){q-=w;if(q<=0){l=a;break}}const v=VOY.has(l);if(e<9&&(v&&suite>=1||!v&&suite<=-2))continue;suite=v?Math.max(1,suite+1):Math.min(-1,suite-1);return l}};f.lu=()=>n;return f});
}
function grille(graine){
  const r=hasard(graine);let best=null;
  for(let n=0;n<30;n++){const c={},g=Array.from({length:25},()=>piocher(c,r));let q=0;for(const m of Dico.resoudre(g).keys())q+=m.length>4?3:m.length>3?1.6:.7;if(!best||q>best.q)best={q,g}}
  return best.g;
}
function lancerJour(){
  const f=jourFait();if(f){classement('j');return}
  if(!pret)return;const r=jourGarde();if(r){nouvelle(r);return}
  feuille(dire(T.jourN,numero(aujourd())),(a,c)=>{c.textContent='';const p=document.createElement('p');p.textContent=T.jourAide;const b=bouton(T.jouer,()=>{fermer();nouvelle(null,'j')});c.append(p,b)});
}
function bouton(txt,f,cls='bouton'){const b=document.createElement('button');b.className=cls;b.textContent=txt;b.onclick=()=>{Son.demarrer();Son.clic();Son.vibre(12);f(b)};return b}

// ---------- appli Android ----------
// Appelées par l'appli : bouton retour, et « puis-je recharger la page pour une mise à jour ? »
function retour(){if(!$('#maj').hidden){if(!$('#maj .doux').hidden)majFermer();return true}if(!$('#feuille').hidden){fermer();return true}if(etat==='jeu'){pauser();return true}if(etat==='pause'){$('#breprendre').click();return true}if(etat==='fin'){$('#bmenu').click();return true}return false}
const rechargeable=()=>etat==='menu'&&$('#feuille').hidden&&$('#maj').hidden&&pret;

// ---------- partage ----------
const enc=o=>btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const dec=s=>JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))));
const somme=s=>{let h=7;for(const c of s)h=(h*31+c.charCodeAt(0))%46656;return h.toString(36).padStart(3,'0')};
function message(){
  const j=jourFait(),n=(P.pseudo||'Croki').slice(0,14),k=enc([1,n,P.lang,j?j.d:'',j?j.s:0,P.rec[P.lang]||0]),L=[];
  if(j){L.push('Croki · '+dire(T.jourN,numero(j.d))+' ('+P.lang.toUpperCase()+')',nf(j.s)+' pts · '+nf(j.m)+' '+T.mots.toLowerCase()+' · ×'+j.c,[...(j.b||'')].slice(0,24).map(c=>c>='7'?'🟪':c==='6'?'🟥':c==='5'?'🟧':c==='4'?'🟨':'⬜').join(''))}
  else L.push('Croki ('+P.lang.toUpperCase()+')',T.record+' : '+nf(P.rec[P.lang]||0)+' pts');
  L.push(LIEN,'CROKI-'+k+'.'+somme(k));return L.join('\n');
}
const copier=b=>envoyer(message(),b);
function envoyer(t,b){
  if(self.CrokiApp){CrokiApp.partager(t);return}
  const av=b.textContent,ok=()=>{b.textContent=T.copie;setTimeout(()=>b.textContent=av,1600)};
  const secours=()=>{const z=document.createElement('textarea');z.className='champ';z.readOnly=true;z.rows=6;z.value=t;feuille(T.partager,(a,c)=>{c.textContent='';const p=document.createElement('p');p.textContent=T.copieKo;c.append(p,z)});z.focus();z.select()};
  try{navigator.clipboard.writeText(t).then(ok,secours)}catch(e){secours()}
}
function lireMessage(t){
  const m=/CROKI-([\w-]+)\.([0-9a-z]{3})/.exec(t.replace(/\s+(?=[\w.-]*$)/g,''))||/CROKI-([\w-]+)\.([0-9a-z]{3})/.exec(t);if(!m||somme(m[1])!==m[2])return null;
  try{const[v,n,l,d,s,r]=dec(m[1]);if(v!==1||typeof n!=='string'||!Object.keys(LANGUES).includes(l)||typeof d!=='string'||!(+s>=0)||!(+r>=0)||s>1e8||r>1e8||!/^(\d{4}-\d\d-\d\d)?$/.test(d))return null;return{n:n.slice(0,14),l,d,s:+s,r:+r}}catch(e){return null}
}

// ---------- classement ----------
let base=null,moi=null,joueurs={},peutEcrire=false,tPub;
const cle=n=>'ami-'+[...n.toLowerCase()].map(c=>/[a-z0-9]/.test(c)?c:c.codePointAt(0).toString(36)).join('').slice(0,60);
function brancher(db,id,us){
  base=db;moi=id;
  db.collection('scores').onSnapshot(s=>{joueurs={};s.docs.forEach(d=>joueurs[d.id]=d.data());if(!$('#feuille').hidden&&$('#rangs'))rangs()},()=>{});
  us.isOwner().then(o=>{peutEcrire=!!o}).catch(()=>{});publier();
}
function publier(){clearTimeout(tPub);if(!base||!moi||!P.pseudo)return;tPub=setTimeout(()=>{const j={};for(const l in P.jours)j[l]={d:P.jours[l].d,s:P.jours[l].s};base.doc('scores/'+moi).set({n:P.pseudo,rec:{...P.rec},j}).catch(()=>{})},1800)}
function fusion(a,m){const o={n:m.n,rec:{...(a&&a.rec)},j:{...(a&&a.j)}};o.rec[m.l]=Math.max(o.rec[m.l]||0,m.r);const x=o.j[m.l];if(m.d&&(!x||m.d>x.d||m.d===x.d&&m.s>x.s))o.j[m.l]={d:m.d,s:m.s};return o}
function ajouterAmi(t){const m=lireMessage(t);if(!m)return null;const k=cle(m.n);P.amis[k]=fusion(P.amis[k],m);if(base&&peutEcrire)base.doc('scores/'+k).set(fusion(joueurs[k],m)).catch(()=>{});sauver();return m}
function liste(mode){
  const l=P.lang,d=aujourd(),v=o=>{if(!o||typeof o!=='object')return 0;if(mode==='r')return+(o.rec&&o.rec[l])||0;const j=o.j&&o.j[l];return j&&j.d===d?+j.s||0:0};
  const par={},met=(k,n,s)=>{if(s>0&&(!par[k]||s>par[k].s))par[k]={n:String(n||'?').slice(0,14),s}};
  for(const k in P.amis)met(k,P.amis[k].n,v(P.amis[k]));for(const k in joueurs)if(k!==moi)met(k.startsWith('ami-')?k:cle(String(joueurs[k].n||k)),joueurs[k].n,v(joueurs[k]));
  if(P.pseudo)delete par[cle(P.pseudo)];
  const mien={n:P.pseudo||T.toi,s:mode==='r'?P.rec[l]||0:(jourFait()||{s:0}).s,moi:true};
  const L=Object.values(par);if(mien.s||mode==='r')L.push(mien);return L.sort((a,b)=>b.s-a.s);
}
let onglet='j';
function rangs(){
  const z=$('#rangs');z.textContent='';const L=liste(onglet);
  if(!L.length){const p=document.createElement('p');p.textContent=T.vide;z.append(p)}
  L.slice(0,50).forEach((x,i)=>{const d=document.createElement('div');d.className='ligne'+(x.moi?' moi':'');const a=document.createElement('b');a.className='gros';a.textContent=i+1;const n=document.createElement('span');n.textContent=x.n;const s=document.createElement('b');s.className='gros';s.textContent=nf(x.s);d.append(a,n,s);z.append(d)});
}
function potes(c){
    const ong=onglets2([['j',T.auj,()=>classement('j')],['r',T.records,()=>classement('r')]],onglet,'fins');
    const r=document.createElement('div');r.id='rangs';c.append(ong,r);
    const n=document.createElement('input');n.id='pseudo';n.className='champ';n.maxLength=14;n.placeholder=T.pseudo;n.setAttribute('aria-label',T.pseudo);n.value=P.pseudo;n.autocomplete='off';n.oninput=()=>{P.pseudo=n.value.trim();sauver();rangs();publier()};
    const ami=document.createElement('textarea');ami.id='ami';ami.className='champ';ami.rows=2;ami.placeholder=T.coller;ami.setAttribute('aria-label',T.coller);
    const av=document.createElement('p');av.className='avis';ami.oninput=()=>{if(/DUEL-/.test(ami.value)&&recevoir(ami.value))return;if(!ami.value.includes('CROKI-'))return;const m=ajouterAmi(ami.value);if(m){av.textContent=dire(T.ajoute,m.n);ami.value='';Son.accord(3);rangs()}else av.textContent=T.codeKo};
    const f=jourFait();if(f&&onglet==='j'){const p=document.createElement('p');p.className='avis';p.textContent=T.demain+(P.serie.n>1?' '+dire(T.serie,P.serie.n):'');c.append(p)}
    c.append(bouton(T.partager,copier),n,ami,av);rangs();
}
function rattrape(mode){const L=liste(mode),i=L.findIndex(x=>x.moi);return i>0?{n:L[i-1].n,e:L[i-1].s-L[i].s+5}:null}

// ---------- dressing ----------
let essai=null,catD='tete',vues={};
const aMoi=(c,i)=>!i||!!P.achats[c+i]||!Tenues.L[c][i].don&&!Tenues.L[c][i].p;
function onglets(actif){
  const o=document.createElement('div');o.className='onglets cinq';
  for(const k of[...Tenues.cats,'tuiles']){const b=bouton(T[k],()=>{essai=null;Rendu.tenue(P.tenue);if(k==='tuiles')fSkins();else{catD=k;dressing()}},'choix');b.setAttribute('aria-pressed',k===actif);o.append(b)}
  return o;
}
function dressing(){
  essai=null;donnerCouleurs();document.body.classList.add('essayage');
  feuille(T.dressing,(a,c)=>{
    c.textContent='';const o=onglets(catD);
    const g=document.createElement('div');g.className='grille petits';
    Tenues.L[catD].forEach((it,i)=>{
      const b=bouton('',()=>{if(aMoi(catD,i)){essai=null;P.tenue={...P.tenue,[catD]:i};sauver();Rendu.tenue(P.tenue)}else{essai=i;Rendu.tenue({...P.tenue,[catD]:i})}Rendu.monstre.joie(.7);maj()},'choix');b.dataset.i=i;
      const t=document.createElement('div');t.className='vue';
      if(!i)t.textContent='✕';else if(catD==='poil')t.style.background=it.k===3?'conic-gradient(#ff5d6c,#ffb02e,#ffe64a,#5fe08a,#4ab8ff,#a87bff,#ff5d6c)':it.k===1?'repeating-linear-gradient(100deg,'+it.c+' 0 9px,#40210c 9px 14px)':it.k===2?'radial-gradient(circle at 30% 35%,#5a3313 0 13%,transparent 14%),radial-gradient(circle at 70% 60%,#5a3313 0 15%,transparent 16%),radial-gradient(circle at 38% 78%,#5a3313 0 9%,transparent 10%),'+it.c:it.c;
      else{const k=catD+i;t.style.backgroundImage='url('+(vues[k]=vues[k]||Rendu.vignette(catD,i))+')'}
      b.setAttribute('aria-label',T[catD]+' '+i);const s=document.createElement('small');b.append(t,s);g.append(b)});
    const ach=bouton('',()=>{const it=Tenues.L[catD][essai];if(!it||it.don||P.pieces<it.p)return;P.pieces-=it.p;P.achats[catD+essai]=1;P.tenue={...P.tenue,[catD]:essai};essai=null;sauver();Son.record();Son.vibre([30,40,60]);Rendu.monstre.joie(1.4);Rendu.brille(Rendu.monstre.ou(),'#ffe27a',30,1.5,.6);maj()});ach.id='bachat';
    const maj=()=>{pieces();g.querySelectorAll('button').forEach(b=>{const i=+b.dataset.i,m=aMoi(catD,i);b.setAttribute('aria-pressed',essai===null?P.tenue[catD]===i:essai===i);b.querySelector('small').textContent=!i?'':m?'✓':Tenues.L[catD][i].don?'🔒':'● '+Tenues.L[catD][i].p});const it=essai!==null&&Tenues.L[catD][essai];ach.style.visibility=it?'visible':'hidden';if(it&&it.don){ach.disabled=true;ach.textContent=T.don[it.don]}else if(it){ach.disabled=P.pieces<it.p;ach.textContent=ach.disabled?dire(T.manqueP,it.p-P.pieces):dire(T.acheter,it.p)}};
    c.append(o,g,ach);maj();
  });
  const r=$('#feuille>div').getBoundingClientRect();Rendu.place(70,innerHeight-$('#feuille>div').offsetHeight-2);
}
function finDressing(){if(!document.body.classList.contains('essayage'))return;document.body.classList.remove('essayage');Rendu.tenue(P.tenue);essai=null}
function pieces(){piecesVues=P.pieces;tourP++;document.querySelectorAll('.pieces:not(#bflamme) b').forEach(b=>b.textContent=nf(P.pieces))}
