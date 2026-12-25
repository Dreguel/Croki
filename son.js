// Tous les sons sont fabriqués en direct (aucun fichier audio), plus les vibrations.
const Son=(()=>{
  let ac,maitre,busM,busF,bruit,ok=false;const reg={musique:true,sons:true,vibrations:true,fluide:false};
  const GAMME=[0,2,4,7,9],hz=n=>261.63*2**(n/12),note=i=>GAMME[((i%5)+5)%5]+12*Math.floor(i/5);
  function demarrer(){
    if(ac){if(ac.state!=='running')ac.resume().catch(()=>{});return}
    const A=self.AudioContext||self.webkitAudioContext;if(!A)return;
    try{
      ac=new A();const comp=ac.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=5;comp.connect(ac.destination);
      maitre=ac.createGain();maitre.gain.value=.85;maitre.connect(comp);
      busF=ac.createGain();busF.connect(maitre);
      busM=ac.createBiquadFilter();busM.type='lowpass';busM.frequency.value=9000;const g=ac.createGain();g.gain.value=.32;busM.connect(g);g.connect(maitre);
      const d=ac.createDelay(.5),r=ac.createGain(),w=ac.createGain();d.delayTime.value=.17;r.gain.value=.28;w.gain.value=.22;busF.connect(w);w.connect(d);d.connect(r);r.connect(d);d.connect(maitre);
      bruit=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const b=bruit.getChannelData(0);for(let i=0;i<b.length;i++)b[i]=Math.random()*2-1;
      ac.resume().catch(()=>{});ok=true;appliquer();
    }catch(e){ac=null}
  }
  const appliquer=()=>{if(!ok)return;busF.gain.value=reg.sons?1:0};
  function ton(f,t,dur,vol,type='sine',bus=busF,f2){
    const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.004);g.gain.exponentialRampToValueAtTime(.0008,t+dur);
    o.connect(g);g.connect(bus);o.start(t);o.stop(t+dur+.02);
  }
  function souffle(t,dur,vol,f,type='bandpass',q=1,f2,bus=busF){
    const s=ac.createBufferSource(),l=ac.createBiquadFilter(),g=ac.createGain();s.buffer=bruit;l.type=type;l.Q.value=q;l.frequency.setValueAtTime(f,t);if(f2)l.frequency.exponentialRampToValueAtTime(f2,t+dur);
    g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+dur);s.connect(l);l.connect(g);g.connect(bus);s.start(t,Math.random()*.5,dur+.02);
  }
  const jouer=f=>(...a)=>{if(ok&&reg.sons&&ac.state==='running')f(ac.currentTime+.002,...a)};
  const marimba=(t,n,v=.3)=>{const f=hz(n);ton(f,t,.32,v);ton(f*4,t,.07,v*.35);ton(f*2,t,.16,v*.2,'triangle')};
  const fx={
    lettre:jouer((t,i)=>{marimba(t,note(i+2),.34);souffle(t,.025,.12,3200)}),
    retour:jouer((t,i)=>marimba(t,note(i+2)-12,.18)),
    valide:jouer((t,i)=>{marimba(t,note(i+4),.2);marimba(t+.05,note(i+6),.2)}),
    rate:jouer(t=>{ton(150,t,.16,.3,'triangle',busF,90);souffle(t,.06,.15,300)}),
    // petite explosion croustillante
    crac:jouer((t,i)=>{souffle(t,.07,.5,1500+i*260,'bandpass',.8,700);souffle(t,.03,.35,5200,'highpass');ton(190+i*14,t,.09,.35,'sine',busF,70)}),
    glou:jouer((t,i)=>{ton(210+i*34,t,.11,.34,'sine',busF,430+i*60);souffle(t,.03,.12,900)}),
    accord:jouer((t,n)=>{const b=note(n);[0,4,7,12,16].forEach((d,k)=>marimba(t+k*.045,b+d,.2))}),
    boum:jouer(t=>{ton(130,t,.5,.8,'sine',busF,32);souffle(t,.45,.7,1800,'lowpass',.7,120);souffle(t,.05,.5,4000,'highpass')}),
    zap:jouer(t=>{for(let k=0;k<5;k++)ton(1800-k*230,t+k*.035,.05,.12,'sawtooth',busF,300);souffle(t,.25,.4,6000,'highpass')}),
    pose:jouer((t,i)=>{ton(240+i*9,t,.05,.1,'sine',busF,150);souffle(t,.018,.07,2100)}),
    special:jouer(t=>[0,4,7,11,14,19].forEach((d,k)=>marimba(t+k*.04,d+12,.16))),
    glace:jouer(t=>{for(let k=0;k<6;k++)ton(2400+Math.random()*2600,t+k*.022,.09,.1,'triangle');souffle(t,.14,.4,5200,'highpass')}),
    tinte:jouer(t=>{ton(2100,t,.12,.12,'triangle');ton(3150,t,.08,.07)}),
    or:jouer(t=>{[19,24,28,31].forEach((d,k)=>marimba(t+k*.06,d,.13))}),
    feu:jouer(t=>{souffle(t,.9,.75,300,'lowpass',.8,2600);souffle(t+.1,.7,.4,900,'bandpass',.6,3000);ton(70,t,.6,.5,'sawtooth',busF,140)}),
    melange:jouer(t=>{souffle(t,.4,.35,500,'bandpass',1.2,4000);for(let k=0;k<6;k++)marimba(t+k*.04,note(k*2%7),.1)}),
    frenesie:jouer(t=>{ton(110,t,.7,.3,'sawtooth',busF,880);souffle(t,.7,.4,400,'bandpass',2,7000);[12,16,19,24].forEach(d=>marimba(t+.62,d,.24))}),
    monde:jouer(t=>[0,4,7,12,7,12,16,19,24].forEach((d,k)=>marimba(t+k*.075,d,.26))),
    battement:jouer(t=>{ton(62,t,.16,.8,'sine',busF,40);ton(56,t+.19,.2,.6,'sine',busF,36)}),
    fin:jouer(t=>[12,9,5,0].forEach((d,k)=>{marimba(t+k*.17,d,.28);ton(hz(d-24),t+k*.17,.3,.3,'triangle')})),
    record:jouer(t=>[0,4,7,12,16,19,24,28].forEach((d,k)=>{marimba(t+k*.07,d,.24);marimba(t+.62+k*.012,d+(k%2?0:12),.12)})),
    compte:jouer((t,x)=>marimba(t,note(Math.floor(x*14)),.09)),
    rot:jouer(t=>{const o=ac.createOscillator(),l=ac.createOscillator(),lg=ac.createGain(),f=ac.createBiquadFilter(),g=ac.createGain(),D=.62;o.type='sawtooth';o.frequency.setValueAtTime(82,t);o.frequency.linearRampToValueAtTime(116,t+.16);o.frequency.exponentialRampToValueAtTime(58,t+D);l.type='square';l.frequency.setValueAtTime(31,t);l.frequency.linearRampToValueAtTime(19,t+D);lg.gain.value=26;l.connect(lg);lg.connect(o.frequency);f.type='bandpass';f.Q.value=2.2;f.frequency.setValueAtTime(320,t);f.frequency.linearRampToValueAtTime(760,t+.2);f.frequency.linearRampToValueAtTime(280,t+D);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.95,t+.04);g.gain.setValueAtTime(.95,t+D*.65);g.gain.exponentialRampToValueAtTime(.001,t+D);o.connect(f);f.connect(g);g.connect(busF);o.start(t);l.start(t);o.stop(t+D);l.stop(t+D)}),
    rire:jouer(t=>{for(let k=0;k<6;k++){const f=620-k*38+(k%2)*50;ton(f,t+k*.105,.085,.26,'triangle',busF,f*1.45);souffle(t+k*.105,.05,.1,1800)}}),
    trompette:jouer(t=>{[[0,392,.11],[.13,392,.11],[.26,523,.42]].forEach(([d,f,l])=>{ton(f,t+d,l,.16,'sawtooth');ton(f*1.005,t+d,l,.12,'square');ton(f*2,t+d,l*.7,.06,'triangle')})}),
    piece:jouer((t,i)=>{ton(1568*2**(i/24),t,.07,.12,'square');ton(2093*2**(i/24),t+.05,.16,.13,'square')}),
    frappe:jouer((t,i,n)=>{ton(150+i*16,t,.13,.55,'sine',busF,60);souffle(t,.05,.4,900+i*220);marimba(t,note(i+3),.2);if(i===n-1){ton(98,t,.55,.6,'sine',busF,38);souffle(t,.3,.35,3500,'lowpass',.7,300);[0,4,7,12].forEach(d=>marimba(t+.03,note(i+3)+d,.16))}}),
    niveau:jouer(t=>{[0,4,7,12].forEach((d,k)=>{marimba(t+k*.09,d+7,.26);ton(hz(d-5),t+k*.09,.12,.12,'sawtooth')});[7,11,14,19].forEach(d=>{marimba(t+.42,d+7,.2);ton(hz(d-5),t+.42,.5,.07,'sawtooth')})}),
    pop:jouer(t=>{ton(320,t,.12,.4,'sine',busF,900);souffle(t,.05,.3,1500)}),
    clic:jouer(t=>{marimba(t,7,.2);souffle(t,.02,.12,2500)})
  };
  // Petite boucle qui s'enrichit avec le combo
  let actif=false,pas=0,prochain=0,energie=0,transpo=0;
  const BASSE=[0,0,-3,-3,-7,-7,-5,-5],ACC=[[0,4,7],[0,4,7],[-3,0,4],[-3,0,4],[-7,-3,0],[-7,-3,0],[-5,-1,2],[-5,-1,2]],ARP=[0,2,1,2,0,1,2,1];
  function musique(){
    if(!ok||!actif||!reg.musique||ac.state!=='running'){prochain=0;return}
    if(!prochain||prochain<ac.currentTime-.3)prochain=ac.currentTime+.06;
    const dur=60/(104+energie*5)/4;
    while(prochain<ac.currentTime+.16){
      const s=pas%16,m=(pas/16|0)%8,t=prochain+(s%2?dur*.12:0),b=BASSE[m]+transpo,e=energie;
      if(s%4===0){ton(120,t,.16,.55,'sine',busM,42)}
      if(s%8===4)souffle(t,.11,.3,1900,'bandpass',.8,undefined,busM);
      if(e>=1&&s%2===0)souffle(t,.03,s%4===2?.22:.1,8000,'highpass',1,undefined,busM);
      if(e>=4)souffle(t,.02,.08,9500,'highpass',1,undefined,busM);
      if([0,3,6,10,12].includes(s))ton(hz(b-24),t,.2,.5,'triangle',busM);
      if(s===0||s===6)ACC[m].forEach(d=>ton(hz(d+transpo),t,.4,.1,'triangle',busM));
      if(e>=2&&(s%2===0||e>=5)){const d=ACC[m][ARP[(pas/(e>=5?1:2)|0)%8]];ton(hz(d+12+transpo),t,.14,.13,e>=5?'square':'sine',busM)}
      pas++;prochain+=dur;
    }
  }
  setInterval(musique,60);
  // Vibrations : API standard (Android), sinon l'interrupteur système d'iOS qui « tique » quand on le bascule
  const peut=typeof navigator.vibrate==='function';let etiq;
  if(!peut){etiq=document.createElement('label');const i=document.createElement('input');i.type='checkbox';i.setAttribute('switch','');i.tabIndex=-1;etiq.append(i);etiq.setAttribute('aria-hidden','true');etiq.style.cssText='position:fixed;left:0;top:0;opacity:.001;pointer-events:none;transform:scale(.1)';document.body.append(etiq)}
  const tic=()=>{try{etiq.click()}catch(e){}};
  // en dessous de 20 ms, la plupart des moteurs de téléphone n'ont pas le temps de démarrer
  function vibre(m){
    if(!reg.vibrations)return;
    if(peut||self.CrokiApp){
      const l=Array.isArray(m)?m:[m],max=Math.max(...l.filter((_,i)=>i%2===0)),d=l.map((x,i)=>i%2?Math.max(30,x):Math.round(Math.max(20,x*1.5)));
      if(self.CrokiApp&&CrokiApp.vibre){CrokiApp.vibre(d.join(','),max<=12?120:max<=25?190:255);return}
      m=d.map((x,i)=>i%2?x:Math.max(28,x));
    }
    if(peut){try{navigator.vibrate(m)}catch(e){}return}
    const l=Array.isArray(m)?m:[m];let t=0;
    l.forEach((d,i)=>{if(i%2===0){const n=Math.min(4,Math.ceil(d/22));for(let k=0;k<n;k++){const q=t+k*45;q?setTimeout(tic,q):tic()}}t+=d});
  }
  // un coup sec par lettre, f de 0 à 100 : l'appli 1.3 a de vrais clics, ailleurs on joue sur la durée et la force
  function tac(f){
    if(!reg.vibrations)return;f=Math.max(1,Math.min(100,Math.round(f)));const ms=Math.round(22+f*.2);
    if(self.CrokiApp&&CrokiApp.tac)CrokiApp.tac(f);
    else if(self.CrokiApp&&CrokiApp.vibre)CrokiApp.vibre(''+ms,Math.round(125+f*1.3));
    else if(peut){try{navigator.vibrate(ms)}catch(e){}}else tic();
  }
  return{...fx,demarrer,vibre,tac,reg,appliquer,
    musique(on){actif=on;if(on)pas=0},energie(e){energie=e},transpo(n){transpo=n},
    sourdine(x){if(ok)busM.frequency.setTargetAtTime(x?380:9000,ac.currentTime,.12)},
    dodo(){ac&&ac.state==='running'&&ac.suspend().catch(()=>{})},reveil(){ac&&ac.resume().catch(()=>{})}};
})();
