// Classement en ligne (monde et pays). Rien ne part tant que le joueur n'a pas choisi de participer.
const SERVEUR={url:'https://lhhuyysxuuiaksvtafbd.supabase.co',cle:'sb_publishable_ODm0Tvz3G0rITXZHL7RI5w_g93rjwt7'};
const PAYS='FR BE CH CA LU MC PT ES BR IT DE AT GB IE US MA DZ TN SN CI CM CD MG GA BJ TG ML BF GN HT RE GP MQ GF MU NL DK SE NO FI IS PL CZ SK HU RO BG GR HR SI RS BA AL MK ME EE LV LT UA MD TR CY MT AD SM MX AR CL CO PE VE EC BO PY UY CR PA GT HN SV NI DO CU PR AO MZ CV GW ST TL AU NZ ZA NG GH KE EG IL LB AE SA QA IN PK BD LK TH VN ID MY SG PH JP KR CN TW HK'.split(' ');
// l'ancienne appli (1.1 et avant) ne laisse pas passer le classement : il faut installer la nouvelle
const vieilleAppli=()=>!!self.CrokiApp&&!CrokiApp.apkDispo;
const enLigne=()=>!!SERVEUR.url&&!vieilleAppli();
const drapeau=c=>/^[A-Z]{2}$/.test(c)?String.fromCodePoint(...[...c].map(x=>127397+x.charCodeAt(0))):'';
const nomPays=c=>{try{return new Intl.DisplayNames([P.lang],{type:'region'}).of(c)}catch(e){return NOMS[c]||c}};
// téléphones trop vieux pour connaître les noms de pays
const NOMS={FR:'France',PT:'Portugal',ES:'España',DE:'Deutschland',IT:'Italia',BE:'Belgique',CH:'Suisse',LU:'Luxembourg',CA:'Canada',GB:'United Kingdom',IE:'Ireland',US:'USA',BR:'Brasil',AT:'Österreich',MA:'Maroc',DZ:'Algérie',TN:'Tunisie',SN:'Sénégal',CI:'Côte d’Ivoire',MX:'México',AR:'Argentina'};
const PARLANG={fr:'FR',en:'GB',es:'ES',pt:'PT',de:'DE',it:'IT'};
const monPays=()=>P.monde&&P.monde.pays||(navigator.languages||[navigator.language]).map(l=>(/-([A-Z]{2})\b/.exec(l)||[])[1]).find(c=>PAYS.includes(c))||PARLANG[P.lang];
async function appel(f,corps){
  if(!enLigne())throw Error('hors');const c=self.AbortController&&new AbortController(),t=setTimeout(()=>c&&c.abort(),9000);
  try{const r=await fetch(SERVEUR.url+'/rest/v1/rpc/'+f,{method:'POST',headers:{apikey:SERVEUR.cle,'Content-Type':'application/json'},body:JSON.stringify(corps),signal:c&&c.signal});if(!r.ok){let m='';try{m=(await r.json()).message}catch(e){}throw Error(m||r.status)}return await r.json()}finally{clearTimeout(t)}
}
const hexa=n=>{const a=new Uint8Array(n);crypto.getRandomValues(a);return[...a].map(x=>x.toString(16).padStart(2,'0')).join('')};
const uuid=()=>{const h=hexa(16);return h.slice(0,8)+'-'+h.slice(8,12)+'-4'+h.slice(13,16)+'-a'+h.slice(17,20)+'-'+h.slice(20)};
const semaine=()=>{const d=new Date();d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);return d.toISOString().slice(0,10)};
const recMax=()=>Math.max(0,...Object.values(P.rec));
async function envoyerScore(){
  const m=P.monde;if(!m||!m.id)return null;const s=m.sem&&m.sem.d===semaine()?m.sem.s:0;
  const r=await appel('croki_score',{p_id:m.id,p_cle:m.cle,p_nom:m.nom,p_pays:m.pays,p_lang:P.lang,p_rec:Math.min(3e6,recMax()),p_sem:Math.min(3e6,s)});
  m.att=0;m.places=r;ecrireLocal('gloup',P);return r;
}
// après une partie normale : la meilleure de la semaine est gardée même hors connexion, elle partira plus tard
function scoreMonde(score){
  const w=semaine(),m=P.monde=P.monde||{};if(!m.sem||m.sem.d!==w)m.sem={d:w,s:0};const mieux=score>m.sem.s;m.sem.s=Math.max(m.sem.s,score);
  if(!m.id||!enLigne())return Promise.resolve(null);const av=m.places;if(!mieux&&!m.att&&av)return Promise.resolve({r:av,av});
  m.att=1;return envoyerScore().then(r=>({r,av}),()=>null);
}
const relance=()=>{if(P.monde&&P.monde.att&&enLigne())envoyerScore().catch(()=>{})};
addEventListener('online',relance);
const phrasePlaces=r=>drapeau(r.pays)+' '+nomPays(r.pays)+' : n° '+nf(r.p)+'   🌍 '+T.mondial+' : n° '+nf(r.m);

function onglets2(L,actif,cls){const o=el('div','onglets '+(cls||''));for(const[k,t,f]of L){const b=bouton(t,f,'choix');b.dataset.k=k;b.setAttribute('aria-pressed',k===actif);o.append(b)}return o}
let ongM='',semM=false,tourM=0;
// k : m monde, p pays, a potes ; « j » et « r » (grille du jour, records) ouvrent l'onglet des potes
function classement(k){
  if(k==='j'||k==='r'){onglet=k;k='a'}ongM=k||ongM||'p';const pays=monPays();
  feuille(T.classement,(a,c)=>{
    c.textContent='';c.append(onglets2([['p',drapeau(pays)+' '+nomPays(pays),()=>classement('p')],['m','🌍 '+T.mondial,()=>classement('m')],['a',T.potes,()=>classement('a')]],ongM,'trois'));
    if(ongM==='a'){potes(c);return}
    c.append(onglets2([['s',T.semaine,()=>{semM=true;classement(ongM)}],['t',T.toujours,()=>{semM=false;classement(ongM)}]],semM?'s':'t','fins'));
    const z=el('div');z.id='rangsM';c.append(z);chargerRangs(z);
    if(!(P.monde&&P.monde.id))c.append(inscription());else c.append(bouton(T.monProfil,profil,'lien'));
  });
}
async function chargerRangs(z){
  const n=++tourM,vieux=k=>n!==tourM||!z.isConnected;z.textContent='';for(let i=0;i<4;i++)z.append(el('div','ligne vide'));
  try{
    if(P.monde&&P.monde.att)await envoyerScore().catch(()=>{});
    const r=await appel('croki_rangs',{p_id:P.monde&&P.monde.id||null,p_pays:ongM==='p'?monPays():null,p_semaine:semM});if(vieux())return;
    z.textContent='';if(!r.top.length){z.append(el('p','centre',T.rangVide));return}
    const lig=(x,i)=>{const d=el('div','ligne monde'+(x.moi?' moi':'')+(x.k<4?' pod'+x.k:''));d.style.animationDelay=Math.min(i,12)*.035+'s';d.append(el('b','gros',x.k<4?['🥇','🥈','🥉'][x.k-1]:nf(x.k)),el('span','',(ongM==='m'?drapeau(x.p)+' ':'')+x.n),el('b','gros',nf(x.s)));z.append(d)};
    r.top.forEach(lig);if(r.moi&&!r.top.some(x=>x.moi)){z.append(el('div','trou','···'));lig({...r.moi,moi:true},12)}
    z.append(el('p','avis centre',dire(T.nbJoueurs,r.total)));
  }catch(e){if(!vieux()){z.textContent='';z.append(el('p','centre',vieilleAppli()?T.majT:enLigne()?T.horsLigne:T.pasServeur));if(vieilleAppli())z.append(bouton(T.majOui,()=>{location.href='https://github.com/Dreguel/Croki/raw/main/Croki.apk'},'choix large'));if(enLigne())z.append(bouton(T.reessayer,()=>chargerRangs(z),'choix large'))}}
}
function choixPays(){const s=el('select','champ');s.setAttribute('aria-label',T.tonPays);PAYS.map(c=>[c,nomPays(c)]).sort((x,y)=>x[1].localeCompare(y[1],P.lang)).forEach(([c,n])=>{const o=el('option','',drapeau(c)+' '+n);o.value=c;s.append(o)});s.value=monPays();return s}
function champNom(){const n=el('input','champ');n.maxLength=14;n.placeholder=T.pseudo;n.setAttribute('aria-label',T.pseudo);n.value=P.pseudo;n.autocomplete='off';return n}
function formulaire(txt,fait){
  const f=el('div','inscr'),n=champNom(),s=choixPays(),av=el('p','avis centre');n.id='nomM';s.id='paysM';
  const b=bouton(txt,async()=>{
    const nom=n.value.replace(/\s+/g,' ').trim();if(nom.length<2){av.textContent=T.nomKo;n.focus();return}
    b.disabled=true;av.textContent='';const m=P.monde=P.monde||{},avant={...m};m.nom=nom;m.pays=s.value;if(!m.id){m.id=uuid();m.cle=hexa(24)}
    try{await envoyerScore();P.pseudo=nom;sauver();fait(m)}catch(e){P.monde=avant;b.disabled=false;av.textContent=e.message==='nom'?T.nomKo:T.horsLigne}
  });
  f.append(n,s,b,av);return f;
}
function fete(m){Son.record();Son.vibre([30,40,60]);classement(ongM==='a'?'p':ongM)}
function inscription(){const d=el('div');if(!enLigne())return d;d.append(el('p','sous',T.participer),el('p','',T.visible),formulaire(T.rejoindre,fete),bouton(LEGAL[P.lang][0],fLegal,'lien'));return d}
function profil(){feuille(T.monProfil,(a,c)=>{
  c.textContent='';if(P.monde.places)c.append(el('p','centre fort',phrasePlaces(P.monde.places)));c.append(formulaire(T.enregistrer,fete));
  let sur=false;const q=bouton(T.quitterC,async()=>{if(!sur){sur=true;q.textContent=T.surQuitter;return}q.disabled=true;try{await appel('croki_partir',{p_id:P.monde.id,p_cle:P.monde.cle});P.monde={sem:P.monde.sem,pays:P.monde.pays};sauver();classement('p')}catch(e){q.disabled=false;q.textContent=T.horsLigne;sur=false}},'lien');c.append(q);
})}
