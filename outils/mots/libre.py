# Dictionnaires allemand et italien, à partir de listes dont la licence autorise la réutilisation :
#  allemand : https://github.com/enz/german-wordlist (CC0) ; italien : Morph-it! 0.48 (CC BY-SA),
#  complété par les mots connus de wordfreq (CC BY-SA) présents dans la liste de 60 000 mots de https://github.com/napolux/paroleitaliane (MIT)
# usage : python3 libre.py <german-wordlist/words> <morph-it_048.txt> <paroleitaliane/paroleitaliane> <dossier de sortie>
import re,sys,collections,random,unicodedata
from wordfreq import get_frequency_dict,freq_to_zipf
W_DE,W_IT,P_IT,SORTIE=sys.argv[1:5]
lire=lambda n:set(w.strip().lower() for w in open(P_IT+'/'+n,encoding='utf8'))
src=open(__file__.replace('libre.py','dic2.py'),encoding='utf8').read().split('def chk(')[0];exec(src)
exec(open(__file__.replace('libre.py','garde.py'),encoding='utf8').read())
DELICAT=re.compile('selbstmord|suicid|porn|nazi|stupr|vergewal|genocid|pedof|padoph|terroris')
def de():
    for w in open(W_DE,encoding='utf8'): yield w.strip().lower()
def it():
    for l in open(W_IT,encoding='latin-1'):
        p=l.rstrip('\n').split('\t')
        if len(p)==3 and re.match(r'(NOUN|VER|ADJ|ADV|PRO|DET|PRE|CON|INT|AUX|MOD|CAU|ASP|TALE|NE|CE|CI|SI|WH|CHE|ART)',p[2]) and '-' not in p[0] and "'" not in p[0]: yield p[0].lower()
PLUS_IT='avocado made slow drag trolley basketball truck spring import tank restaurant broccoli spinaci zafferano aceto cannella termostato cisterna taverna tea spinola noci panza coppi merluzzo caverna lauro nardo malto nobel tartaruga corrado basilico rucola inusuale inusuali discapito fosfato egida sciacalli fintanto alleluia stalker omofobo omofoba omofobi gonfiabili salvia uranio alluminio aloe ambra azoto cannabis cassa merlo iris omega magenta karma tofu tablet podcast rapper smartphone tweet vegano vegana vegani vegane bullismo autostima tutorial dinosauro cupcake muffin drone droni noodles skateboard snowboard playlist babysitter smoothie info oddio cavolo placido uhm wow tao boot vin banner click proxy cache client hosting cluster foulard furbetti ramen metadati pomodorini fotocamere sovrappeso falda magma suor'.split()
NOMS=lire('9000_nomi_propri.txt')
EN={w:freq_to_zipf(f) for w,f in get_frequency_dict('en',wordlist='best').items()}
for l,g in(('de',de),('it',it)):
    F={w:freq_to_zipf(f) for w,f in get_frequency_dict(l,wordlist='best').items()};slur=set(SLUR[l].split());cru=set(CRU[l].split());oter=set(RETIRE.get(l,[]))-set(GARDE[l]) if l=='it' else set()
    if l=='it':
        noms=NOMS|lire('lista_38000_cognomi.txt')|{l.split('\t')[0].lower() for l in open(W_IT,encoding='latin-1') if '\tNPR' in l};sur=lire('60000_parole_italiane.txt')-noms
        # un mot écrit pareil dans presque toutes les langues est presque toujours un nom de lieu ou de personne
        aut=[get_frequency_dict(m,wordlist='best') for m in('en','fr','es','de','pt')];large=lire('280000_parole_italiane.txt')-noms
        plus=[w for w,f in F.items() if f>=2 and(w in sur or w in large and sum(freq_to_zipf(d[w])>=2.4 if w in d else False for d in aut)<4)]
    else: plus=[]
    best={}
    for w in list(g())+plus+EXTRA[l]+(PLUS_IT if l=='it' else []):
        k=norm(w,l)
        if not re.fullmatch('[a-z]{3,10}',k) or k in slur or k in oter or re.search('q(?!u)',k) or len(set(k))==1 or not re.search('[aeiouy]',k): continue
        f=max(F.get(w,0),F.get(w.replace('ß','ss'),0) if 'ß' in w else 0)
        if f==0 and len(k)>(7 if l=='de' else 8): continue
        if k not in best or f>best[k][0]: best[k]=(f,w)
    lines=[];prev='';n=collections.Counter()
    for k in sorted(best):
        f,w=best[k];com=f>=(3.3 if len(k)<5 else 3.0) and k not in cru and not DELICAT.search(k) and not(EN.get(w,0)>f+.9 and k not in GARDE[l]) and not(l=='it' and w in NOMS and k not in GARDE[l] and f<4);t='2' if com else '1' if f>=1.6 or len(k)<4 else '0';n[t]+=1;s=0
        while s<min(9,len(k),len(prev)) and k[s]==prev[s]: s+=1
        lines.append(f'{s}{k[s:]}{t}'+('' if w==k else '='+w));prev=k
    open(f'{SORTIE}/mots-{l}.txt','w',encoding='utf8').write('\n'.join(lines));print(l,len(best),dict(n))
