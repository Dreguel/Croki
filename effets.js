// Petits plaisirs : pièces qui volent, mots géants, compteur qui rebondit, fête de niveau.
const doux=matchMedia('(prefers-reduced-motion:reduce)');
// Les pièces gagnées depuis le dernier passage au menu sautent de Croki jusqu'au compteur
let piecesVues=null,tourP=0;
function gainPieces(){
  const av=piecesVues,ap=P.pieces,b=$('#menu .pieces:not(#bflamme) b'),but=b.parentElement;piecesVues=ap;const moi=++tourP;
  if(av===null||ap<=av||doux.matches||!but.animate){pieces();return}
  b.textContent=nf(av);const N=Math.min(14,4+Math.ceil((ap-av)/12)),r=but.getBoundingClientRect(),X=r.left+22,Y=r.top+r.height/2,[x0,y0]=VUE.pay?Rendu.monstre.bouche():[innerWidth/2,innerHeight*.42];
  for(let i=0;i<N;i++){
    const p=el('i','volp');document.body.append(p);const a=Math.random()*6.28,d=50+Math.random()*75,x1=x0+Math.cos(a)*d,y1=y0+Math.sin(a)*d*.8;
    const an=p.animate([{transform:`translate(${x0}px,${y0}px) scale(.2)`,opacity:0},{transform:`translate(${x1}px,${y1}px) scale(1.25)`,opacity:1,offset:.32,easing:'cubic-bezier(.5,0,.8,.4)'},{transform:`translate(${X}px,${Y}px) scale(.8)`,opacity:1}],{duration:820,delay:350+i*62,fill:'both',easing:'cubic-bezier(.2,.9,.4,1)'});
    an.onfinish=()=>{p.remove();if(moi!==tourP)return;b.textContent=nf(av+(ap-av)*(i+1)/N);Son.piece(i);Son.vibre(9);but.animate([{transform:'scale(1)'},{transform:'scale(1.16)'},{transform:'scale(1)'}],{duration:150})};
  }
}
// Un mot de 6 lettres ou plus s'abat lettre par lettre au milieu de l'écran, puis file vers Croki
function motGeant(mot,pas=.065){
  const t=Dico.joli(mot),z=el('div','geant'),fin=t.length*pas;z.style.setProperty('--n',Math.max(6,t.length));
  [...t].forEach((c,i)=>{const b=el('b','gros',c);b.style.animationDelay=i*pas+'s';b.style.setProperty('--r',(Math.random()*14-7).toFixed(1)+'deg');z.append(b);Rendu.apres(i*pas+.1,()=>Son.frappe(i,t.length))});
  $('#pops').append(z);Rendu.apres(fin+.1,()=>{Rendu.secouer(.35+t.length*.04);Son.vibre([45,25,60])});setTimeout(()=>z.classList.add('part'),fin*1000+620);setTimeout(()=>z.remove(),fin*1000+1000);
}
function rebond(q,f=1.18){const e=$(q);if(!doux.matches&&e.animate)e.animate([{transform:'scale(1)'},{transform:`scale(${f})`,offset:.3},{transform:'scale(.95)',offset:.65},{transform:'scale(1)'}],{duration:330,easing:'ease-out'})}
function feteNiveau(n){
  $('#fniv').animate&&$('#fniv').animate([{transform:'scale(1)'},{transform:'scale(1.5)'},{transform:'scale(1)'}],{duration:500});
  Rendu.confettis();Son.niveau();Son.vibre([30,40,30,40,90]);const d=el('div','niveauSup gros',dire(T.niv,n)+' !');document.body.append(d);setTimeout(()=>d.remove(),1900);
}
