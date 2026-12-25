// Série de jours, missions du jour, duel entre potes, mode Zen, album de mots et évolution de Croki.
const DUREE_DUEL=90,PTS_DUEL=[0,0,0,10,30,70,140,240,360,500,700];
const CLES={n:'gloup-partie',j:'gloup-partie-jour',d:'gloup-partie-duel',z:'gloup-partie-zen'};
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
const jauge=k=>{const j=el('div','jauge'),i=el('i');i.style.width=100*Math.max(0,Math.min(1,k))+'%';j.append(i);return j};

// ---------- série de jours ----------
const CADEAUX={3:[50],7:[150,'tete9'],30:[500,'poil8']};
// n = jours d'affilée encore valables (0 si un jour a été sauté)
const flamme=()=>{const f=P.flamme||{};return f.d===aujourd()||f.d===aujourd(-1)?f.n:0};
function allumer(lig){
  const j=aujourd();if(P.flamme&&P.flamme.d===j)return;
  const n=flamme()+1;P.flamme={d:j,n,max:Math.max(n,P.flamme&&P.flamme.max||0)};if(n>1)lig.push(dire(T.serie,n));
  const c=CADEAUX[n]||(n%30===0?[500]:null);if(c){P.pieces+=c[0];lig.push(dire(T.cadeau,n)+' : '+dire(T.gagne,c[0]));if(c[1]&&!P.achats[c[1]]){P.achats[c[1]]=1;lig.push(T.nouvTenue)}}
}
function fFlamme(){feuille(T.flammeT,(a,c)=>{
  c.textContent='';const n=flamme(),fait=P.flamme&&P.flamme.d===aujourd(),h=el('div','flgr');h.innerHTML=SVGF;h.append(el('b','gros',nf(n)));h.classList.toggle('eteinte',!fait);
  c.append(h,el('p','centre',fait?T.faitAuj:T.pasAuj));
  const g=el('div','paliers');for(const k of[3,7,30]){const d=el('div',n>=k?'ok':'');d.append(el('b','gros',dire(T.flammeJ,k)),el('span','',dire(T.gagne,CADEAUX[k][0])));if(CADEAUX[k][1])d.append(el('small','',T.nouvTenue));g.append(d)}
  c.append(g,el('p','avis centre',T.flammeAide))})}
const SVGF='<svg viewBox="0 0 24 24"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2.500-7C10 8 11 9 11.500 10 12.500 8 12.500 5 12 2z" fill="#ff7a1f"/><path d="M12 11c.5 2 3 3 3 5.500a3 3 0 0 1-6 0c0-2 2.500-3 3-5.500z" fill="#ffe04a"/></svg>';

// ---------- missions du jour ----------
const MODELES=[['mots',[12,20,35,60]],['l5',[3,6,10,16]],['l6',[1,2,4,7]],['combo',[4,6,9,14]],['fren',[1,2,3,5]],['spe',[2,4,7,12]],['score',[1500,4000,9000,18000]],['monde',[2,3,4,6]],['rare',[2,4,7,12]],['neuf',[10,20,35,60]],['avec',[4,7,11,16]],['deb',[2,4,6,9]]],MAXI=new Set(['combo','score','monde']);
const PRIX_M=25,COFFRE=50;
// un texte de mission, avec sa lettre s'il y en a une
const txtM=m=>dire(T.mi[m.k],m.n).replace('{l}',(m.l||'').toUpperCase());
function missionsDuJour(){
  const j=aujourd();if(P.missJ===j&&P.missions.length===3&&P.missions.every(m=>T.mi[m.k])){for(const m of P.missions)if(m.l&&m.lg!==P.lang)m.l=lettreM(j+m.k),m.lg=P.lang;return}
  const r=hasard('mission'+j),dispo=MODELES.slice(),debut=!P.parties;P.missJ=j;P.coffre=0;P.missions=[];
  for(let i=0;i<3;i++){const m=debut?MODELES[[0,1,3][i]]:dispo.splice(r()*dispo.length|0,1)[0],o={k:m[0],n:m[1][Math.min(3,P.faites/9|0)],x:0};if(o.k==='avec'||o.k==='deb'){o.l=lettreM(j+o.k);o.lg=P.lang}P.missions.push(o)}
}
// une lettre ni trop facile ni impossible dans la langue choisie
function lettreM(g){const L=T.poids.filter(([c,f])=>f>=2.5&&f<8&&c.length===1&&!VOY.has(c)).map(x=>x[0]);return L[hasard(g+P.lang)()*L.length|0]}
const MOTS_SEULS=new Set(['mots','l5','l6','rare','neuf','avec','deb']);
function avance(k,v=1){
  if(G&&G.sage&&!MOTS_SEULS.has(k))return;
  for(const m of P.missions)if(m.k===k&&!m.ok){m.x=MAXI.has(k)?Math.max(m.x,v):m.x+v;if(m.x>=m.n){m.x=m.n;m.ok=1;P.faites++;P.pieces+=PRIX_M;G&&G.reussies.push(txtM(m));pop(T.reussie+'  '+dire(T.gagne,PRIX_M),{cls:'xs',y:.26});Son.special();
    if(!P.coffre&&P.missions.every(q=>q.ok)){P.coffre=1;P.pieces+=COFFRE;G&&(G.coffre=1);Rendu.apres(1.6,()=>{pop(dire(T.coffre,COFFRE),{cls:'xs long',y:.27});Son.record()})}}}
}
function avanceLettres(mot){for(const m of P.missions)if(!m.ok&&m.l){if(m.k==='avec'&&mot.includes(m.l))avance('avec');else if(m.k==='deb'&&mot[0]===m.l)avance('deb')}}
function dessinerMissions(){
  const z=$('#missions');z.textContent='';missionsDuJour();
  const h=el('div','missT');h.append(el('b','',T.missJ),el('span','',P.missions.every(m=>m.ok)?'✓':dire(T.coffre,COFFRE)));z.append(h);
  if(P.missions.every(m=>m.ok)){z.append(el('div','missFin',T.missDem));return}
  for(const m of P.missions){const d=el('div','mission'+(m.ok?' faite':''));d.append(el('span','',txtM(m)),jauge(m.x/m.n),el('b','',m.ok?'✓':nf(m.x)+'/'+nf(m.n)));z.append(d)}
}

// ---------- mot raté ----------
// À chaque nouvelle grille on retient le plus long mot disponible ; à la fin on montre le meilleur jamais fait
function noter(mots){let b='';for(const m of mots)if(m.length>b.length&&m.length<11&&!G.vus[m])b=m;if(b.length>4&&!G.rates.includes(b)){G.rates.push(b);G.rates.sort((x,y)=>y.length-x.length);if(G.rates.length>25)G.rates.pop()}}
const ptsMot=m=>G.duel?PTS_DUEL[Math.min(10,m.length)]:REGLES.points[Math.min(10,m.length)]+[...m].reduce((a,c)=>a+(rare[c]||0),0);
function dessinerRate(m){
  const z=$('#rate');z.hidden=!m;if(!m)return;z.textContent='';z.append(el('span','',T.rateT));const t=el('div','tuiles');t.style.setProperty('--n',Math.max(7,m.length));[...Dico.joli(m)].forEach((c,i)=>{const b=el('b','gros',c);b.style.animationDelay=i*.07+'s';t.append(b)});z.append(t,el('small','','+'+nf(ptsMot(m))));
}

// ---------- mode Zen ----------
function lancerZen(){
  if(!pret)return;const r=lireLocal(CLES.z);if(r&&r.lang===P.lang&&r.g){nouvelle(r);return}
  if(P.vu.zen){nouvelle(null,'z');return}
  feuille(T.zen,(a,c)=>{c.textContent='';c.append(el('p','',T.zenAide),bouton(T.jouer,()=>{P.vu.zen=1;fermer();nouvelle(null,'z')}))});
}

// ---------- duel ----------
const duels=()=>P.duels||(P.duels={});
const grilleTxt=g=>g.map(l=>l==='qu'?'q':l).join(''),txtGrille=s=>[...s].map(c=>c==='q'?'qu':c);
function lancerDuel(d){nouvelle(null,'d',d)}
function nouveauDuel(){const s=Date.now().toString(36)+Math.random().toString(36).slice(2,6);lancerDuel({s,l:P.lang,g:grilleTxt(grille('duel'+s+P.lang)),t:Date.now(),eux:[]})}
function finDuel(){
  const D=duels(),d=G.duel;if(D[d.s])d.eux=D[d.s].eux;d.t=Date.now();d.moi={s:G.score,m:G.motsN,w:Object.keys(G.vus).sort((a,b)=>b.length-a.length).slice(0,40)};D[d.s]=d;
  for(const k of Object.keys(D).sort((a,b)=>D[b].t-D[a].t).slice(15))delete D[k];
}
const meilleurEux=d=>d.eux.reduce((a,x)=>!a||x.s>a.s?x:a,null);
function verdict(d){const e=meilleurEux(d);if(!e)return T.duelAtt;const k=d.moi.s-e.s;return k>0?dire(T.duelG,k):k<0?dire(T.duelP,-k).replace('{p}',e.n):T.duelE}
const codeDuel=d=>{const k=enc([1,(P.pseudo||'Croki').slice(0,14),d.l,d.s,d.g,d.moi.s,d.moi.m,d.moi.w.join(' ')]);return'DUEL-'+k+'.'+somme(k)};
function messageDuel(d){const c=codeDuel(d);return[dire(T.duelMsg,d.moi.s).replace('{p}',P.pseudo||'Croki'),T.duelCol,LIEN+'#'+c].join('\n')}
function lireDuel(t){
  const m=/DUEL-([\w-]+)\.([0-9a-z]{3})/.exec(t.replace(/\s+/g,''))||/DUEL-([\w-]+)\.([0-9a-z]{3})/.exec(t);if(!m||somme(m[1])!==m[2])return null;
  try{const[v,n,l,s,g,p,k,w]=dec(m[1]);if(v!==1||typeof n!=='string'||!Object.keys(LANGUES).includes(l)||!/^[a-z0-9]{6,20}$/.test(s)||s in{}||!/^[a-zñ]{25}$/.test(g)||!(p>=0&&p<1e6)||!(k>=0&&k<1e3)||typeof w!=='string')return null;
    return{l,s,g,lui:{n:n.slice(0,14)||'?',s:+p,m:+k,w:w.split(' ').filter(x=>/^[a-zñ]{3,20}$/.test(x)).slice(0,40)}}}catch(e){return null}
}
// Un duel arrive par le lien ou par un message collé
function recevoir(t){
  const r=lireDuel(t);if(!r)return false;
  let d=duels()[r.s];const deja=d&&d.moi;
  // mon propre message collé par erreur
  if(deja&&d.moi.s===r.lui.s&&d.moi.w.join()===r.lui.w.join()){voirDuel(r.s);return true}
  if(!d)d=duels()[r.s]={s:r.s,l:r.l,g:r.g,t:Date.now(),eux:[]};
  const i=d.eux.findIndex(x=>x.n===r.lui.n);if(i<0)d.eux.push(r.lui);else d.eux[i]=r.lui;d.eux=d.eux.slice(-8);d.t=Date.now();sauver();
  deja?voirDuel(r.s):defi(r.s);return true;
}
function defi(s){
  const d=duels()[s],e=meilleurEux(d);
  feuille(T.duelDe.replace('{p}',e.n),(a,c)=>{c.textContent='';const v=el('div','face');v.append(carte(e.n,nf(e.s)),carte(P.pseudo||T.toi,'?'));
    c.append(v,el('p','',T.duelAide),bouton(T.duelRel,async()=>{fermer();if(d.l!==P.lang){await langue(d.l);sauver()}if(pret)lancerDuel(d)}))});
}
function carte(n,s,gagne){const k=el('div','carte'+(gagne?' gagne':''));k.append(el('span','',n),el('b','gros',s));return k}
function voirDuel(s){
  const d=duels()[s];if(!d||!d.moi)return;const e=meilleurEux(d);
  feuille(T.duel,(a,c)=>{
    c.textContent='';if(e){const v=el('div','face');v.append(carte(P.pseudo||T.toi,nf(d.moi.s),d.moi.s>=e.s),carte(e.n,nf(e.s),e.s>=d.moi.s));c.append(v)}
    c.append(el('p','centre fort',e?verdict(d):T.duelEnvAide));
    c.append(bouton(e?T.duelRep:T.duelEnv,b=>envoyer(messageDuel(d),b)));
    if(!e){const v=el('div','face');v.append(carte(P.pseudo||T.toi,nf(d.moi.s)));c.append(v)}
    const A=new Set(d.moi.w),B=new Set(e?e.w:[]);
    const bloc=(t,L,cls)=>{if(!L.length)return;c.append(el('p','sous',t));const z=el('div','mots');L.sort((x,y)=>y.length-x.length).forEach(m=>z.append(el('span',cls,d.l===P.lang?Dico.joli(m):m.toUpperCase())));c.append(z)};
    if(e)bloc(T.communs,d.moi.w.filter(m=>B.has(m)),'deux');if(e)bloc(dire(T.que).replace('{p}',e.n),e.w.filter(m=>!A.has(m)),'lui');bloc(e?dire(T.que).replace('{p}',P.pseudo||T.toi):T.mots,d.moi.w.filter(m=>!B.has(m)),'moi');
    if(d.eux.length>1)for(const x of d.eux.slice().sort((p,q)=>q.s-p.s)){const l=el('div','ligne deuxc');l.append(el('span','',x.n),el('b','gros',nf(x.s)));c.append(l)}
  });
}
function fDuel(){
  if(!pret)return;
  feuille(T.duel,(a,c)=>{
    c.textContent='';const enC=lireLocal(CLES.d),ok=enC&&enC.duel&&enC.g;
    c.append(el('p','',T.duelAide));const ba=el('div','bareme');for(const L of[3,4,5,6,7,8]){const k=el('div');k.append(el('span','',L===8?'8+':L),el('b','gros',nf(PTS_DUEL[L])));ba.append(k)}c.append(ba);
    c.append(bouton(ok?T.reprendre:T.duelNeuf,async()=>{fermer();if(ok){if(enC.lang!==P.lang)await langue(enC.lang);if(pret)nouvelle(enC)}else nouveauDuel()}));
    const n=el('input','champ');n.maxLength=14;n.placeholder=T.pseudo;n.setAttribute('aria-label',T.pseudo);n.value=P.pseudo;n.autocomplete='off';n.oninput=()=>{P.pseudo=n.value.trim();sauver();publier()};
    const t=el('textarea','champ');t.id='colleDuel';t.rows=2;t.placeholder=T.duelColle;t.setAttribute('aria-label',T.duelColle);const av=el('p','avis');
    t.oninput=()=>{if(!/DUEL-/.test(t.value))return;if(!recevoir(t.value))av.textContent=T.codeKo};c.append(n,t,av);
    const L=Object.values(duels()).sort((x,y)=>y.t-x.t);if(L.length)c.append(el('p','sous',T.tesDuels));
    for(const d of L){const e=meilleurEux(d),b=bouton('',()=>d.moi?voirDuel(d.s):defi(d.s),'ligne duelL');b.append(el('span','',e?e.n:'…'),el('small','',d.moi?verdict(d):T.duelRel),el('b','gros',d.moi?nf(d.moi.s)+(e?' – '+nf(e.s):''):nf(e.s)));if(d.moi&&e)b.classList.add(d.moi.s>=e.s?'gagne':'perdu');c.append(b)}
  });
}
function lienRecu(){const h=decodeURIComponent(location.hash||'');if(!/DUEL-/.test(h))return;try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}if(etat==='menu')recevoir(h)}

// ---------- album ----------
const PALIERS={t:[50,150,400,1000,2500,5000],l:[1,10,30,80,160],r:[5,25,80,200,400]},PRIX_P=[30,60,120,200,350,500];
function compterAlbum(){
  const M=Object.keys(connus),longs=[],rares=[];for(const m of M){if(m.length>6)longs.push(m);const r=Dico.lire([...m]);if(r&&r.mot===m&&r.rang===0)rares.push(m)}
  return{M,longs,rares,n:{t:M.length,l:longs.length,r:rares.length}};
}
// donne les paliers atteints et pas encore payés
function paliers(A,lig=[]){
  P.pal=P.pal||{};const p=P.pal[P.lang]=P.pal[P.lang]||{t:0,l:0,r:0};
  for(const k in PALIERS)while(p[k]<PALIERS[k].length&&A.n[k]>=PALIERS[k][p[k]]){const g=PRIX_P[p[k]];P.pieces+=g;lig.push(T.al[k]+' : '+nf(PALIERS[k][p[k]])+'  '+dire(T.gagne,g));p[k]++;if(k==='t'&&PALIERS.t[p.t-1]===400&&!P.achats.tete10){P.achats.tete10=1;lig.push(T.nouvTenue)}}
  return lig;
}
function fAlbum(){
  if(!pret)return;const A=compterAlbum(),neufs=paliers(A);if(neufs.length){sauver();pieces();Son.record()}
  feuille(T.album,(a,c)=>{
    c.textContent='';if(neufs.length){const g=el('div','cad');neufs.slice(-5).forEach(x=>g.append(el('div','',x)));c.append(g)}
    if(!A.M.length)c.append(el('p','',T.alV));
    for(const k in PALIERS){const i=P.pal[P.lang][k],L=PALIERS[k],b=L[Math.min(i,L.length-1)],d=el('div','palier'),h=el('div');h.append(el('b','',T.al[k]),el('span','',i<L.length?nf(A.n[k])+' / '+nf(b):nf(A.n[k])+' ✓'));d.append(h,jauge(A.n[k]/b));if(i<L.length)d.append(el('small','',dire(T.gagne,PRIX_P[i])+(k==='t'&&b===400?' + '+T.nouvTenue:'')));c.append(d)}
    const bloc=(t,L,cls)=>{if(!L.length)return;c.append(el('p','sous',t));const z=el('div','mots');L.forEach(m=>z.append(el('span',cls,Dico.joli(m))));c.append(z)};
    bloc(T.alL,A.longs.concat(A.longs.length<12?A.M.filter(m=>m.length===6):[]).sort((x,y)=>y.length-x.length).slice(0,24),'moi');bloc(T.alR,A.rares.sort((x,y)=>y.length-x.length).slice(0,24),'rar');
  });
}

// ---------- évolution de Croki ----------
// lettres mangées, sorte (g grimace, b bruit, c couleur), ce qui se débloque
const EVO=[[0,'g','clin'],[150,'b','rot'],[400,'g','langue'],[900,'c',9],[1600,'b','rire'],[2600,'g','louche'],[4000,'c',10],[6000,'b','trompette'],[9000,'g','gonfle'],[13000,'c',11],[20000,'g','toupie']];
const mangees=()=>P.mange==null?P.mange=P.mots*4:P.mange;
const stade=(x=mangees())=>{let n=0;while(n+1<EVO.length&&x>=EVO[n+1][0])n++;return n};
const nomEvo=i=>T.evoG[i];
function donnerCouleurs(){const s=stade();EVO.forEach((e,i)=>{if(e[1]==='c'&&i<=s)P.achats['poil'+e[2]]=1})}
function nourrir(n){const a=stade();P.mange=mangees()+n;const b=stade();if(b>a){donnerCouleurs();G.evo=b;Rendu.apres(1.3,()=>{pop(T.evoUp,{cls:'xl moyen',y:.4});Rendu.monstre.joie(1.5);Rendu.brille(Rendu.monstre.ou(),'#ffe27a',30,1.5,.6);Son.monde();reaction(b)})}}
const sortes=k=>EVO.filter((e,i)=>e[1]===k&&i<=stade()).map(e=>e[2]);
const auHasard=L=>L[Math.random()*L.length|0];
function reaction(i){const e=EVO[i];if(e[1]==='g'){Rendu.monstre.grimace(e[2]);Son.vibre(20)}else if(e[1]==='b'){Son[e[2]]();Rendu.monstre.gueuleBref(e[2]==='rot'?.8:.5);Son.vibre(e[2]==='rot'?[60,30,90]:[20,40,20,40,20])}}
// Croki réagit quand on le touche, ou de temps en temps après un beau mot
function chatouille(){Son.demarrer();const s=stade(),L=EVO.map((e,i)=>i).filter(i=>i<=s&&EVO[i][1]!=='c');Rendu.monstre.joie(.35);reaction(auHasard(L))}
function apresMot(L){if(L<5||Math.random()<.45)return;const br=auHasard(sortes('b'));if(L>5&&br&&Math.random()<.5)reaction(EVO.findIndex(e=>e[2]===br));else Rendu.monstre.grimace(auHasard(sortes('g')))}
function fEvo(){
  donnerCouleurs();document.body.classList.add('essayage');
  feuille('Croki',(a,c)=>{
    c.textContent='';const s=stade(),x=mangees(),suiv=EVO[s+1];
    const h=el('div','palier'),l=el('div');l.append(el('b','',dire(T.evoN,x)),el('span','',suiv?dire(T.evoPro,suiv[0]-x):'✓'));h.append(l,jauge(suiv?(x-EVO[s][0])/(suiv[0]-EVO[s][0]):1));c.append(h);
    const g=el('div','grille evos');EVO.forEach((e,i)=>{const ok=i<=s,b=bouton('',()=>{if(e[1]==='c'){P.tenue={...P.tenue,poil:P.tenue.poil===e[2]?0:e[2]};sauver();Rendu.tenue(P.tenue);Rendu.monstre.joie(.8);fEvo()}else reaction(i)},'choix');b.disabled=!ok;
      if(e[1]==='c'){b.setAttribute('aria-pressed',P.tenue.poil===e[2])}b.append(el('i','sorte '+e[1]),el('span','',nomEvo(i)),el('small','',ok?'✓':nf(e[0])));if(ok&&e[1]==='c')b.firstChild.style.background=Tenues.L.poil[e[2]].c;g.append(b)});
    c.append(g,el('p','avis centre',T.evoAide));
  });
  Rendu.place(70,innerHeight-$('#feuille>div').offsetHeight-2);
}
