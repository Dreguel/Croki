#!/usr/bin/env python3
"""Prépare la version « site » du jeu (sans aucun appel extérieur) et la liste que l'appli Android lit pour se mettre à jour.
Usage : publier.py [dossier_source] ; sans source, refait seulement version.txt pour les fichiers du dépôt."""
import sys,hashlib,pathlib,shutil,os,subprocess,tempfile
R=pathlib.Path(sys.argv[2]) if len(sys.argv)>2 else pathlib.Path(__file__).resolve().parent.parent
if len(sys.argv)>1:
    for p in pathlib.Path(sys.argv[1]).iterdir(): shutil.copy(p,R/p.name)
    s=(R/'index.html').read_text()
    for a,b in [('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js','three.min.js'),
        ('https://fonts.googleapis.com/css2?family=Lilita+One&family=Nunito:wght@700;900&display=swap','polices.css'),
        ('<meta name="viewport"','<meta http-equiv="Content-Security-Policy" content="default-src \'self\';script-src \'self\' \'unsafe-inline\';style-src \'self\' \'unsafe-inline\';img-src \'self\' data: blob:;media-src \'self\' data: blob:;connect-src \'self\' https://lhhuyysxuuiaksvtafbd.supabase.co;object-src \'none\';base-uri \'none\';form-action \'none\'">\n<link rel="icon" href="icone-180.png"><link rel="apple-touch-icon" href="icone-180.png"><link rel="manifest" href="manifest.webmanifest">\n<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="theme-color" content="#0f8fae">\n<meta name="viewport"')]:
        assert s.count(a)==1,a; s=s.replace(a,b)
    (R/'index.html').write_text(s)
SUF={'.html','.js','.css','.txt','.png','.woff2','.webmanifest'}
F=sorted(p.name for p in R.iterdir() if p.is_file() and p.suffix in SUF and p.name!='version.txt')
L=[hashlib.sha256((R/n).read_bytes()).hexdigest()+'  '+n for n in F]
v=R/'version.txt';old=v.read_text().split('\n') if v.exists() else ['version 0','apk 1']
if old[2:2+len(L)]!=L or len([x for x in old[2:] if x])!=len(L): old[0]='version '+str(int(old[0].split()[1])+1)
if os.environ.get('VERSION'): old[0]='version '+os.environ['VERSION']
if os.environ.get('APK'): old[1]='apk '+os.environ['APK']
v.write_text('\n'.join([old[0],old[1],*L])+'\n');print(old[0],old[1],len(L),'fichiers')

# L'appli (1.4 et plus) refuse une liste non signée : CLE=/chemin/croki.keystore MDP=... outils/publier.py ...
sig=R/'version.sig'
if os.environ.get('CLE') and os.environ.get('MDP'):
    with tempfile.TemporaryDirectory() as t:
        os.chmod(t,0o700);e=dict(os.environ);lance=lambda *a:subprocess.run(a,check=True,capture_output=True,env=e).stdout
        lance('keytool','-importkeystore','-srckeystore',e['CLE'],'-srcstorepass:env','MDP','-destkeystore',t+'/c.p12','-deststoretype','PKCS12','-deststorepass:env','MDP')
        lance('openssl','pkcs12','-in',t+'/c.p12','-nocerts','-nodes','-passin','env:MDP','-out',t+'/c.pem')
        lance('openssl','dgst','-sha256','-sign',t+'/c.pem','-out',t+'/s',str(v));import base64;sig.write_text(base64.b64encode(open(t+'/s','rb').read()).decode()+'\n')
    print('liste signée')
else:
    sig.unlink(missing_ok=True);print('ATTENTION : liste non signée, les applis ne la prendront pas')
