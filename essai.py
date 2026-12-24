import subprocess as sp,sys,os,json,time,urllib.request,traceback
import websocket
R=sys.argv[1];os.makedirs(R,exist_ok=True);J=open(R+'/journal.txt','w')
def dit(*a):print(*a,flush=True);print(*a,file=J,flush=True)
def adb(*a,b=False,t=90):
    p=sp.run(['adb',*a],capture_output=True,timeout=t);return p.stdout if b else (p.stdout+p.stderr).decode(errors='replace')
def cap(n):
    d=adb('exec-out','screencap','-p',b=True);open(f'{R}/{n}.png','wb').write(d);dit('capture',n,len(d))
P='io.github.dreguel.croki'
def ouvrir():
    pid=adb('shell','pidof',P).strip();adb('forward','tcp:9222',f'localabstract:webview_devtools_remote_{pid}')
    for _ in range(30):
        try:
            l=json.load(urllib.request.urlopen('http://127.0.0.1:9222/json',timeout=5));u=[x for x in l if x['type']=='page'][0]['webSocketDebuggerUrl']
            return websocket.create_connection(u,timeout=60,suppress_origin=True)
        except Exception as e: err=e;time.sleep(2)
    raise err
n=0
def js(w,e,attend=True):
    global n;n+=1;w.send(json.dumps(dict(id=n,method='Runtime.evaluate',params=dict(expression=e,returnByValue=True,awaitPromise=True))))
    while 1:
        m=json.loads(w.recv())
        if m.get('id')==n: r=m['result'];return r['result'].get('value') if 'exceptionDetails' not in r else 'ERREUR '+json.dumps(r['exceptionDetails'])[:600]
try:
    adb('shell','settings','put','global','hide_error_dialogs','1');adb('logcat','-c');dit(adb('install','-r','essai.apk',t=300));dit(adb('shell','wm','size'))
    adb('shell','settings','put','secure','immersive_mode_confirmations','confirmed')
    dit(adb('shell','am','start','-W','-n',P+'/.Jeu'));time.sleep(1.5);cap('01-lancement')
    w=ouvrir();dit('agent',js(w,'navigator.userAgent'))
    for _ in range(40):
        if js(w,'typeof pret!=="undefined"&&pret') is True: break
        time.sleep(1.5)
    time.sleep(5);dit('pret',js(w,'[pret,typeof CrokiApp.vibre,CrokiApp.version(),innerWidth,innerHeight,devicePixelRatio,JSON.stringify(Rendu.etatQ())].join()'))
    dit('webgl',js(w,'(()=>{const g=Rendu.ren().getContext(),e=g.getExtension("WEBGL_debug_renderer_info");return [e&&g.getParameter(e.UNMASKED_RENDERER_WEBGL),g.getError(),Rendu.ren().info.programs.map(p=>p.diagnostics?JSON.stringify(p.diagnostics).slice(0,400):"").filter(Boolean).join("//")].join(" | ")})()'))
    time.sleep(3);dit('maj proposee',js(w,"[CrokiApp.apkDispo(),$('#maj').hidden].join()"));js(w,"$('#maj').hidden||majFermer()")
    time.sleep(1);cap('02-menu');dit('position',js(w,'JSON.stringify(Rendu.monstre.ou())'));time.sleep(3)
    js(w,'P.tuto=1');d=float(js(w,'devicePixelRatio'))
    off=js(w,'0') or 0
    # décalage de la page dans l'écran (barre d'état)
    import re
    haut=re.search(r'statusBars[^\n]*?\[0,0\]\[\d+,(\d+)\]',adb('shell','dumpsys','window'));H=int(haut.group(1)) if haut else round(2400-js(w,'innerHeight')*d);dit('barre',H)
    def pt(x,y):return str(int(x*d)),str(int(y*d+H))
    # ANR du lanceur de l'émulateur : on ferme la boîte
    adb('shell','settings','put','global','hide_error_dialogs','1');adb('shell','am','broadcast','-a','android.intent.action.CLOSE_SYSTEM_DIALOGS')
    b=js(w,'(()=>{const r=$("#bjouer").getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()');adb('shell','input','tap',*pt(*b));time.sleep(1.2);cap('03-chute');time.sleep(6);cap('04-jeu');dit('etat',js(w,'etat'))
    for k in range(7):
        c=js(w,'''(()=>{if(etat!=="jeu")return null;const L=%d;let b=null;for(const[m,c]of Dico.resoudre(G.g.map(lue)))if(!b||Math.abs(m.length-L)<Math.abs(b.m.length-L))b={m,c};return b&&{m:b.m,p:b.c.map(i=>Rendu.pos2(i))}})()'''%(3+k%4))
        if not isinstance(c,dict): dit('mot?',c);break
        a=js(w,'G.score');p=[pt(*q) for q in c['p']]
        cmd=' ; '.join(['input motionevent DOWN %s %s'%p[0]]+['input motionevent MOVE %s %s'%q for q in p[1:]]);adb('shell',cmd)
        if k==1: cap('05-trace')
        adb('shell','input motionevent UP %s %s'%p[-1])
        if k in(2,3): cap('06-croque-%d'%k)
        time.sleep(4);dit('mot',c['m'],a,'->',js(w,'G.score'),js(w,'JSON.stringify(Rendu.etatQ())'))
    cap('07-apres')
    dit('vibrations',adb('shell','dumpsys','vibrator_manager')[-1500:] if '29' not in R else adb('shell','dumpsys','vibrator')[-1500:])
    js(w,'Rendu.monstre.joie(1.4);Rendu.feu(1)');time.sleep(1);cap('08-feu');js(w,'Rendu.feu(0)')
    adb('shell','input','keyevent','4');time.sleep(2);cap('09-retour');dit('apres retour',js(w,'etat'))
    adb('shell','input','keyevent','3');time.sleep(4);adb('shell','am','start','-n',P+'/.Jeu');time.sleep(4);cap('10-reprise')
    w=ouvrir();dit('reprise',js(w,'etat'));js(w,'$("#bquitter").click()');time.sleep(3);
    def tape(q,m=1.6):
        r=js(w,'(()=>{const e=[...document.querySelectorAll("button")].find(b=>b.offsetParent&&(%r[0]==="="?b.textContent.includes(%r.slice(1)):b.matches(%r)));if(!e)return null;e.scrollIntoView({block:"nearest"});const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()'%(q,q,q if q[0]!='=' else 'x'))
        if not isinstance(r,list): dit('ABSENT',q,r);return
        adb('shell','input','tap',*pt(*r));time.sleep(m)
    js(w,"langue('fr')");time.sleep(8);js(w,"window.ERR=[];addEventListener('error',e=>ERR.push(e.message));addEventListener('unhandledrejection',e=>ERR.push(''+e.reason))")
    tape('#bflamme');cap('20-serie');tape('#bfermer');tape('#balbum');cap('21-album');tape('#bfermer');js(w,'P.mange=25000');tape('#bevo');cap('22-croki');tape('=Langue tirée',.5);cap('23-langue');tape('#bfermer')
    tape('#brang',5);cap('24-classement');js(w,"$('#nomM').value='Test Android';$('#paysM').value='FR'");tape('=C’est parti',5);cap('25-inscrit');dit('places',js(w,'JSON.stringify(P.monde.places)'),js(w,"document.querySelectorAll('.ligne.moi').length"))
    tape('=Monde',4);cap('26-monde');tape('=Cette semaine',4);cap('27-semaine');tape('=Mon profil');tape('=Quitter le class');tape('=Sûr',5);dit('parti',js(w,'!P.monde.id'));tape('#bfermer')
    tape('#bduel');cap('28-duel');tape('=Lancer un duel',5);js(w,"motGeant('delicieux')");time.sleep(.35);cap('29-geant');dit('duel',js(w,"[etat,!!G.duel,G.t].join()"));
    for _ in range(3): js(w,"(()=>{const c=[...Dico.resoudre(G.g.map(lue))].sort((a,b)=>b[0].length-a[0].length)[0],u=c[1].map(i=>G.g[i]);manger(u,Dico.lire(u.map(lue)))})()");time.sleep(1.2)
    cap('29b-mots');js(w,"pop(T.duel,{cls:'xl',y:.45})");js(w,'G.t=89.5');time.sleep(9);cap('30-fin-duel');tape('#bmenu',2);cap('31-menu')
    tape('#bzen');js(w,"$('#feuille').hidden||$('#feuille .corps .bouton').click()");time.sleep(5);cap('32-zen');dit('zen',js(w,'[etat,G&&G.zen].join()'));js(w,"pauser();$('#bquitter').click()");time.sleep(2);js(w,'feteNiveau(5);P.pieces+=120;gainPieces()');time.sleep(.3);cap('33-fete');dit('ERREURS JS',js(w,'JSON.stringify(ERR)'))
    js(w,'$("#bdress").click()');time.sleep(4);cap('11-dressing');js(w,'fermer();fRegl()');time.sleep(2);cap('12-reglages')
    # mise à jour de l'appli depuis l'appli
    def ver(): return re.search(r'versionCode=(\d+)',adb('shell','dumpsys','package',P)).group(1)
    def ecran():
        adb('shell','uiautomator','dump','/sdcard/u.xml');return adb('shell','cat','/sdcard/u.xml')
    def appuie(rx):
        x=ecran();m=re.search(r'text="(?:%s)"[^>]*?bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"'%rx,x,re.I)
        if not m: dit('pas de bouton',rx,re.findall(r'text="([^"]+)"',x)[:12]);return False
        a=list(map(int,m.groups()));adb('shell','input','tap',str((a[0]+a[2])//2),str((a[1]+a[3])//2));return True
    js(w,"localStorage.temoin='garde';P.pieces=777;sauver();menu();majOuvrir()");time.sleep(2);cap('40-maj');dit('avant',ver())
    tape('#maj .bouton',2);dit('sans droit',js(w,'majE'));cap('41-droit');tape('#maj .bouton',3);cap('42-reglage')
    adb('shell','appops','set',P,'REQUEST_INSTALL_PACKAGES','allow');adb('shell','input','keyevent','4');time.sleep(.6);cap('43-dl')
    for k in range(20):
        x=ecran()
        if re.search(r'text="(Update|Install)"',x,re.I): break
        time.sleep(2)
    cap('44-android');dit('refus',appuie('Cancel'));time.sleep(3);w=ouvrir();dit('apres refus',js(w,'majE'));cap('45-refus')
    tape('#maj .bouton',4)
    for k in range(20):
        if re.search(r'text="(Update|Install)"',ecran(),re.I): break
        time.sleep(2)
    dit('accord',appuie('Update|Install'))
    for k in range(20):
        time.sleep(2)
        if ver()=='4': break
    cap('46-apres');dit('version installee',ver());time.sleep(3);adb('shell','am','start','-n',P+'/.Jeu');time.sleep(12);w=ouvrir();time.sleep(4)
    dit('relance',js(w,"[typeof pret!=='undefined'&&pret,localStorage.temoin,P.pieces,CrokiApp.apkDispo(),$('#maj').hidden].join()"));cap('47-relance')
except Exception: dit(traceback.format_exc());cap('99-erreur')
open(R+'/logcat.txt','w').write('\n'.join(l for l in adb('logcat','-d').splitlines() if any(x in l for x in('chromium','AndroidRuntime','croki','Croki','ibrat','WebView')))[-60000:])
