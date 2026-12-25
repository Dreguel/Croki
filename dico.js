// Dictionnaire : chargé une fois par langue, rangé dans un arbre de lettres.
// Chaque ligne du fichier : nb de lettres communes avec le mot d'avant, suite du mot, rang (2 courant, 1 moyen, 0 rare), =graphie accentuée.
const Dico=(()=>{
  const cache={};let D=null;
  async function charger(lang,surAvance){
    if(cache[lang]){D=cache[lang];return}
    const r=await fetch('mots-'+lang+'.txt');if(!r.ok)throw Error(r.status);
    let txt;
    if(r.body&&r.body.getReader){
      const lec=r.body.getReader(),dec=new TextDecoder();txt='';let n=0;
      for(;;){const{done,value}=await lec.read();if(done)break;n+=value.length;txt+=dec.decode(value,{stream:true});surAvance&&surAvance(n)}
    }else txt=await r.text();
    D=cache[lang]=construire(txt);
  }
  function construire(txt){
    let cap=1<<19;const ch=new Uint8Array(cap),enf=new Int32Array(cap),frere=new Int32Array(cap),der=new Int32Array(cap),
      rang=new Uint8Array(cap),com=new Uint8Array(cap),pile=new Int32Array(16),accents=new Map();
    let n=1,mot='',i=0,total=0;const L=txt.length;
    while(i<L){
      let f=txt.indexOf('\n',i);if(f<0)f=L;
      let s=txt.charCodeAt(i)-48,j=i+1,c;mot=mot.slice(0,s);
      for(;(c=txt.charCodeAt(j))>57;j++){
        const k=n++;ch[k]=c;const p=pile[s];
        if(der[p])frere[der[p]]=k;else enf[p]=k;
        der[p]=k;pile[++s]=k;mot+=txt[j];
      }
      const t=c-48;rang[pile[s]]=t+1;total++;
      if(t===2)for(let q=0;q<=s;q++)com[pile[q]]=1;
      if(j+1<f)accents.set(mot,txt.slice(j+2,f));
      i=f+1;
    }
    return{ch,enf,frere,rang,com,accents,total};
  }
  const suivant=(p,c)=>{let k=D.enf[p];while(k&&D.ch[k]!==c)k=D.frere[k];return k};
  // Cherche le mot formé par une suite de tuiles ("*" = joker). Renvoie {mot,rang} ou null.
  function lire(seq){
    let best=null;
    const va=(i,p,m)=>{
      if(i===seq.length){const r=D.rang[p];if(r&&(!best||r>best.rang+1))best={mot:m,rang:r-1};return}
      const t=seq[i];
      if(t==='*'){for(let k=D.enf[p];k;k=D.frere[k])va(i+1,k,m+String.fromCharCode(D.ch[k]));return}
      for(let a=0;a<t.length;a++){p=suivant(p,t.charCodeAt(a));if(!p)return}
      va(i+1,p,m+t);
    };
    va(0,0,'');return best;
  }
  const V=[];for(let i=0;i<25;i++){V[i]=[];const x=i%5,y=i/5|0;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const X=x+a,Y=y+b;if((a||b)&&X>=0&&X<5&&Y>=0&&Y<5)V[i].push(Y*5+X)}}
  // Tous les mots courants d'une grille : Map mot -> chemin
  function resoudre(g){
    const out=new Map(),vu=new Uint8Array(25),ch=[];
    const va=(i,p,m)=>{
      const t=g[i];
      if(t==='*'){for(let k=D.enf[p];k;k=D.frere[k])if(D.com[k])suite(i,k,m+String.fromCharCode(D.ch[k]));return}
      for(let a=0;a<t.length;a++){p=suivant(p,t.charCodeAt(a));if(!p||!D.com[p])return}
      suite(i,p,m+t);
    };
    const suite=(i,p,m)=>{
      vu[i]=1;ch.push(i);
      if(D.rang[p]===3&&ch.length>2&&!out.has(m))out.set(m,ch.slice());
      for(const v of V[i])if(!vu[v])va(v,p,m);
      vu[i]=0;ch.pop();
    };
    for(let i=0;i<25;i++)va(i,0,'');
    return out;
  }
  return{charger,lire,resoudre,V,joli:m=>(D.accents.get(m)||m).toUpperCase(),get total(){return D?D.total:0}};
})();
