// Nouvelle version de l'appli Android : Croki l'avale pendant qu'elle se télécharge, puis Android demande l'accord.
let majAttend=false,majE='',majDer=0;
const apkNeuf=()=>self.CrokiApp&&CrokiApp.apkDispo?CrokiApp.apkDispo():0;
function majPlace(){const m=$('#maj');if(!m||m.hidden)return false;if(VUE.pay){const r=m.firstElementChild.getBoundingClientRect();Rendu.place(r.bottom+6,innerHeight-34,r.left+r.width/2,r.width);return true}Rendu.place(m.firstElementChild.getBoundingClientRect().bottom+6,$('#maj .bas').getBoundingClientRect().top-8);return true}
function majOuvrir(){
  // jamais par-dessus une partie ou une fenêtre ouverte : on attend le menu
  if(etat!=='menu'||!$('#feuille').hidden||!pret){majAttend=true;return}
  document.body.classList.add('majA');$('#maj').hidden=false;Rendu.monstre.joie(1.1);Son.special();majAffiche('dispo');
}
function majFermer(){$('#maj').hidden=true;document.body.classList.remove('majA');majE='';Rendu.monstre.gueule(.15);Rendu.monstre.couronne(false);loger()}
function majAffiche(e,n=0){
  const m=$('#maj'),[ok,non]=m.querySelectorAll('button'),avant=majE;majE=e;
  const txt={dispo:T.majSous,droit:T.majDroit,dl:T.majDl,installe:T.majInst,attente:T.majAtt,echec:T.majKo}[e],b={dispo:T.majOui,droit:T.majAuto,attente:T.majRe,echec:T.majRe}[e];
  m.querySelector('h2').textContent=T.majT;m.querySelector('p').textContent=txt;ok.hidden=!b;ok.textContent=b||'';non.hidden=!b;non.textContent=T.majNon;
  const j=$('.avale');j.hidden=e!=='dl'&&e!=='installe';j.firstElementChild.style.width=n+'%';j.lastElementChild.textContent=Math.round(n)+' %';
  const f=()=>e==='droit'?CrokiApp.majDroit():(majDer=0,CrokiApp.majApk());
  ok.onclick=()=>{Son.demarrer();Son.clic();Son.vibre(15);f()};non.onclick=()=>{Son.clic();Son.vibre(10);majFermer()};
  if(e==='dl')while(majDer<n){majDer+=5;majMiette((majDer/5)%20)}
  if(e==='installe'&&avant!==e){Rendu.monstre.couronne(true);Rendu.confettis();Rendu.monstre.joie(1.5);Son.niveau();Son.vibre([30,40,30,40,90])}
  if(e==='echec'&&avant!==e){Son.rate();Son.vibre([14,40,14])}
  loger();
}
// une tuile saute du bord de l'écran jusque dans la gueule de Croki
function majMiette(k){
  const L='CROKIMIAMCROKIGLOUPS'[k],z=el('div','volt gros',L);Rendu.monstre.gueule(1);
  if(doux.matches||!z.animate){Son.glou(k%6);return}
  document.body.append(z);const b=Rendu.monstre.bouche(),g=k%2?-1:1,x0=innerWidth*(.5+g*.62),y0=innerHeight*(.62+Math.random()*.22),tour=(Math.random()*200-100)|0;
  z.animate([{transform:`translate(${x0}px,${y0}px) scale(1) rotate(0deg)`},{transform:`translate(${(x0+b[0])/2}px,${b[1]-110}px) scale(1.15) rotate(${tour/2}deg)`,offset:.55,easing:'ease-in'},{transform:`translate(${b[0]}px,${b[1]}px) scale(.25) rotate(${tour}deg)`}],{duration:620,delay:k%3*70,fill:'both',easing:'ease-out'}).onfinish=()=>{z.remove();Son.glou(k%6);Son.vibre(11);Rendu.monstre.mache()};
}
// appelé par l'appli : « dispo » (n = numéro), « droit », « dl » (n = pourcentage), « installe », « attente », « echec »
function majEtat(e,n){if(e==='dispo'){$('#bregl').classList.add('neuf');if($('#maj').hidden)majOuvrir()}else{if($('#maj').hidden)return;majAffiche(e,e==='installe'?100:n)}}
