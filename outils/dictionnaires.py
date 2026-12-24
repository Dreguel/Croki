import json,re,unicodedata,glob,sys,collections,os
from wordfreq import get_frequency_dict,freq_to_zipf
from multiprocessing import Pool
LANGS='fr en es pt de it'.split()
def norm(w,l):
    w=w.replace('œ','oe').replace('æ','ae').replace('ß','ss')
    if l=='es': w=w.replace('ñ','\1')
    w=''.join(c for c in unicodedata.normalize('NFD',w) if unicodedata.category(c)!='Mn')
    return w.replace('\1','ñ')
EXTRA=dict(fr='wifi selfie taf meuf teuf relou keuf ouf vlog blog blogs podcast podcasts tuto tutos appli applis emoji emojis spam geek geeks kebab sushi sushis burger burgers mojito airbag startup hashtag stream coach'.split(),
 en='wifi selfie selfies vlog blog blogs podcast emoji emojis app apps'.split(),es='wifi selfie blog'.split(),pt='wifi selfie blog'.split(),de='wlan handy selfie blog app apps'.split(),it='wifi selfie blog app'.split())
# insultes discriminatoires : retirées complètement
SLUR=dict(fr='negre negres negresse negresses bougnoule bougnoules youpin youpins youpine bicot bicots tapette tapettes pede pedes gouine gouines tarlouze chinetoque chinetoques niakoue niakoues tafiole tafioles nazi nazie nazis nazies raton ratons viol viols violer viole violee violeur',
 en='nigger niggers nigga niggas faggot faggots fag fags kike kikes spic spics chink chinks gook gooks coon coons dyke dykes tranny retard retards paki pakis wog wogs wop wops nazi nazis rape raped rapes raper rapist rapists cunt cunts darkie darky',
 es='maricon maricones marica maricas sudaca sudacas nazi nazis violar violador',pt='viado viados bicha bichas crioulo estupro estupros nazista nazi',
 de='neger negern negers nazi nazis kanake kanaken schwuchtel vergewaltigen zigeuner fotze fotzen',it='negro negri negra negre frocio froci ricchione nazista nazisti stupro stupri stuprare')
# mots crus : acceptés, jamais proposés
CRU=dict(fr='con cons conne connes connard connards connasse cul culs pute putes putain putains salope salopes salaud salauds merde merdes merdeux chier chie chies bite bites couille couilles encule encules enculer enculee nique niquer niques niquent baise baiser baises foutre sexe sexes sexy porno pornos bordel bordels penis vagin vulve sein seins nichon nichons pisse pisser pisses tuer tue tues tuent mort morts sperme anal anus suicide suicides branler branle queer seche',
 en='shit shits fuck fucks fucked ass asses arse arses bitch bitches cock cocks dick dicks pussy tit tits sex sexy porn slut sluts whore whores penis vagina anal anus cum piss pissed crap damn hell kill killed kills killer dead die dies suicide semen boob boobs sperm bastard',
 es='puta putas puto putos mierda mierdas joder jode jodido cono culo culos polla pollas teta tetas sexo porno pene vagina verga cabron cabrones coger mear matar mata muerte muerto suicidio semen anal ano',
 pt='puta putas merda merdas foder fode fodido caralho porra cu cus bunda buceta sexo porno penis vagina teta tetas mama matar mata morte morto suicidio semen anal anus cona',
 de='scheisse scheiss arsch arsche ficken fick fickt hure huren titten schwanz sex sexy porno penis vagina toten tot tod tote selbstmord anal anus sperma pisse kacke',
 it='cazzo cazzi merda merde culo culi puttana puttane troia troie fica fiche figa scopare scopa stronzo stronzi sesso porno pene vagina tette tetta uccidere morte morto suicidio sperma anale ano coglione coglioni')
def chk(a):
    l,ws=a
    from spylls.hunspell import Dictionary
    import tempfile,shutil
    src=glob.glob(f'ex_dictionary-{l}-*/package')[0]
    t=tempfile.mkdtemp(); shutil.copy(src+'/index.aff',t+'/d.aff'); shutil.copy(src+'/index.dic',t+'/d.dic')
    d=Dictionary.from_files(t+'/d'); out=[]
    for w in ws:
        try:
            if l=='de': ok=d.lookup(w,allow_nosuggest=True) if False else (d.lookup(w) or d.lookup(w.capitalize()))
            else: ok=d.lookup(w)
        except Exception: ok=False
        if ok: out.append(w)
    return out
if __name__=='__main__':
    os.makedirs('dist',exist_ok=True)
    for l in LANGS:
        F={w:freq_to_zipf(f) for w,f in get_frequency_dict(l,wordlist='best').items()}
        if l=='fr': W=[w for w in json.load(open('/home/claude/dict/package/index.json')) if w==w.lower()]
        elif l=='en': W=json.load(open(glob.glob('ex_an-array-of-english*/package/index.json')[0]))
        else:
            C=[w for w in F if re.fullmatch('[a-zñ]{3,10}',norm(w,l)) and (l!='de' or F[w]>=1.3)]
            with Pool(2) as p: W=sum(p.map(chk,[(l,C[0::2]),(l,C[1::2])]),[])
        W=list(W)+EXTRA[l]
        best={}
        slur=set(SLUR[l].split()); cru=set(CRU[l].split())
        for w in W:
            k=norm(w,l)
            if not re.fullmatch('[a-zñ]{3,10}',k) or k in slur or re.search('q(?!u)',k): continue
            if len(set(k))==1: continue
            f=F.get(w,0)
            if f==0 and len(k)>8: continue
            if k not in best or f>best[k][0]: best[k]=(f,w)
        # graphie affichée : w (accents)
        lines=[];prev=''
        for k in sorted(best):
            f,w=best[k]
            com=f>=(3.3 if len(k)<5 else 3.0) and k not in cru
            if l=='fr' and len(k)==3: com=f>=4 and k not in cru
            t='2' if com else ('1' if f>=1.6 or len(k)<4 else '0')
            s=0
            while s<min(9,len(k),len(prev)) and k[s]==prev[s]: s+=1
            disp='' if w==k else '='+w
            lines.append(f'{s}{k[s:]}{t}{disp}'); prev=k
        open(f'dist/mots-{l}.txt','w').write('\n'.join(lines))
        t=collections.Counter(re.search(r'[a-zñ](\d)(=|$)',x).group(1) for x in lines)
        import random,zlib
        random.seed(1)
        c3=[k for k in best if len(k)==3 and best[k][0]>=3.3]
        lf=collections.Counter(''.join(k for k in best if best[k][0]>=3)); tot=sum(lf.values())
        print(l,len(best),dict(t),os.path.getsize(f'dist/mots-{l}.txt')//1000,'ko gz',len(zlib.compress(open(f'dist/mots-{l}.txt','rb').read()))//1000)
        print(' ',random.sample([v[1] for v in best.values() if v[0]>=3],25)); print(' ',c3[:150])
        print(' ',{a:round(100*b/tot,1) for a,b in lf.most_common()},flush=True)
