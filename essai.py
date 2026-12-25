import subprocess as sp,sys,os,json,time,urllib.request,traceback
import websocket
R=sys.argv[1];os.makedirs(R,exist_ok=True);J=open(R+'/journal.txt','w')
def dit(*a):print(*a,flush=True);print(*a,file=J,flush=True)
def adb(*a,b=False,t=90):
    try: p=sp.run(['adb',*a],capture_output=True,timeout=t)
    except sp.TimeoutExpired:
        if a[0]=='install': raise
        dit('adb lent',a[:4]);return b'' if b else ''
    return p.stdout if b else (p.stdout+p.stderr).decode(errors='replace')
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
    adb('shell','settings','put','global','hide_error_dialogs','1');adb('logcat','-c');
    for k in range(3):
        try: dit(adb('install','-r','essai.apk',t=150));break
        except sp.TimeoutExpired: dit('installation bloquée, on recommence');sp.run(['adb','reboot'],timeout=60);time.sleep(20);sp.run(['adb','wait-for-device'],timeout=200);time.sleep(60)
    dit(adb('shell','wm','size'))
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
    def tape(q,m=1.6):
        r=js(w,'(()=>{const e=[...document.querySelectorAll("button")].find(b=>b.offsetParent&&(%r[0]==="="?b.textContent.includes(%r.slice(1)):b.matches(%r)));if(!e)return null;e.scrollIntoView({block:"nearest"});const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()'%(q,q,q if q[0]!='=' else 'x'))
        if not isinstance(r,list): dit('ABSENT',q,r);return
        adb('shell','input','tap',*pt(*r));time.sleep(m)
    js(w,"window.ERR=[];addEventListener('error',e=>ERR.push(e.message))");js(w,"langue('fr')");time.sleep(8)
    # mise à jour de l'appli depuis l'appli
    def ver(): return re.search(r'versionCode=(\d+)',adb('shell','dumpsys','package',P)).group(1)
    def ecran():
        adb('shell','uiautomator','dump','/sdcard/u.xml');return adb('shell','cat','/sdcard/u.xml')
    def appuie(rx):
        x=ecran();m=re.search(r'text="(?:%s)"[^>]*?bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"'%rx,x,re.I)
        if not m: dit('pas de bouton',rx,re.findall(r'text="([^"]+)"',x)[:12]);return False
        a=list(map(int,m.groups()));adb('shell','input','tap',str((a[0]+a[2])//2),str((a[1]+a[3])//2));return True
    js(w,"localStorage.temoin='garde';P.pieces=777;sauver();menu();majOuvrir()");time.sleep(2);cap('40-maj');dit('avant',ver())
    dit('version web',js(w,'CrokiApp.version()'),'csp',js(w,"!!document.querySelector('meta[http-equiv]')"),'eval bloque',js(w,"fetch('https://example.com').then(()=>'PASSE').catch(()=>'bloque')"),'supabase',js(w,"fetch('https://lhhuyysxuuiaksvtafbd.supabase.co/rest/v1/').then(r=>'joint '+r.status).catch(e=>'echec '+e)"))
    # une autre appli se fait passer pour la réponse d'Android
    adb('shell','am','start','-n',P+'/.Jeu','-a','io.github.dreguel.croki.MAJ','--ei','android.content.pm.extra.STATUS','0');time.sleep(2);dit('faux message',js(w,'typeof majE!=="undefined"&&majE'))
    adb('shell','am','start','-n',P+'/.Jeu','-a','io.github.dreguel.croki.MAJ','--ei','android.content.pm.extra.STATUS','4');time.sleep(2);dit('faux echec',js(w,'typeof majE!=="undefined"&&majE'))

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
        if ver()=='6': break
    cap('46-apres');dit('version installee',ver());time.sleep(3);adb('shell','am','start','-n',P+'/.Jeu');time.sleep(12);w=ouvrir();time.sleep(4)
    dit('ERR',js(w,'JSON.stringify(window.ERR||[])'));dit('relance',js(w,"[typeof pret!=='undefined'&&pret,localStorage.temoin,P.pieces,CrokiApp.apkDispo(),$('#maj').hidden].join()"));cap('47-relance')
except Exception: dit(traceback.format_exc());cap('99-erreur')
open(R+'/logcat.txt','w').write('\n'.join(l for l in adb('logcat','-d').splitlines() if any(x in l for x in('chromium','AndroidRuntime','croki','Croki','ibrat','WebView')))[-60000:])
