from flag2 import *
from garde import *
import pickle,collections,zlib,random
H={l:pickle.load(open(f'h_{l}.pkl','rb')) for l in('fr','en','pt-pt','de')}
S=set(norm(x.lower(),'es') for x in json.load(open(glob.glob('ex_an-array-of-spanish*/package/index.json')[0])))
def fz(l,w): return F[l].get(norm(w,'x'),0)
DE_OTE="""aachen adolph adria adriane agadir alberts albrecht algiers alleen altamira altona angelika anja anneliese annemarie arie arndt augsburg augustin bachmann barden barringer barrington basel baskin batiste baumann behr bergmann bergstrom bernhard bernhardt bethlehem bettina betts bielefeld birgit birnbaum blumenau bochum bolzano borden borland bosse bottrop bratton brauer braunstein bremen bremer brest britta bruegge brugge brussels buchholz bullen burchard busse cadiz canberra cardin chiles christa christin christoper clemens coats connors coventry curacao dagmar darmstadt daum delphine dirks donaustadt duisburg dusseldorf ebert eckstein edens eder edinburgh edmunds eggen eichhorn eide eisenberg eisenhauer elche eleonore elke entebbe erdmann erfurt esslingen feinberg feinstein feldmann franke franks freiburg fuchs furth garnes gerda gerhardt gisela golda gott? gottfried gottingen gracia graz grenada gunter guss? gutersloh haag haider halley hamburg hammel? hannelore hass? hecht? hedwig hedy heike heilbronn heine helms henkel herold herta hertha hilde hildebrand hildegard hildesheim hinz hitachi hofmann hofmeister hohn holm holstein horst? hutton ingeborg ingolstadt innsbruck isaacs jacks jahn janina jena jurgens jutta kaminski kandahar karlsruhe kassel katharina kathrin kaufmann? keil? kenia kerstin kiel kitts klassen? koblenz koller koln konrad krefeld kreuzberg kuhlmann kunz lafontaine lahr lehmann leister leonore liane limerick linz lisbeth lubeck maas magdeburg mainz malmo mangan manie? mannheim manns margarete marita marzahn matthias maurer? mauritius moll? moller mombasa monika moores moron mulheim munster? mutter? namur neubauer neufeld neukolln neuss nordstrom nussbaum? oberhausen ochs? offenbach oldenburg osnabruck ostrom paderborn paulette paulus pfister pforzheim pieper pilsen polen potsdam quint? regensburg reinhard renate reutlingen rhone rieger ries robins rohrbach rosenbaum rosenblatt rosenfeld rostock salzburg salzgitter samarkand sams samuels sandberg sauls schlegel schmid scholl scholz schoneberg schott schroder schweitzer schwerin seidel sigrid skopje smolensk sommers sonnenberg soweto spotts stavanger stefanie steffen steffens steinbach steinberg sternberg stockport stormy strickland stromberg strunk susanne taft tanja thailand thora tims trier tubingen ukraine ulm ulrike ute vogt vollmer walther waltraud wallach weinberg wertsx westberg westfall wieland wiens wiesbaden wilds winterthur wuppertal wurzburg zander? zimmermann? zuber zwickau hugo sachsen bayern hessen berlin deutschland europa afrika asien amerika frankreich italien spanien russland england schottland irland schweiz griechenland""".split()
DE_OTE=set(w for w in DE_OTE if not w.endswith('?'))
ABRL=dict(
fr='airbus parkinson phoenix cola douai'.split(),
en=[],
es='abc aprox coord depto der dir dpto dto etc fra gral gta hab ing jun led lic nro num pag pags pat pol prof pts reg rep rev sig soc sra sras sres sta tel trad univ and the her yes top? york zambia murcia newton maxwell romina weber webs? franklin ton? spa? agustin ali jan robert africa europa asia guantanamo isabel roberto davidson rob gen evo eje? men? ben bob pts gob noe ser?'.split(),
it='ecc etc civ alt? fil gnu xvi end her men the day san? sai? eta? gen dir don? all and age ape? ago? man? max? tim liz sam? pat? bob lor col? ade ian art? bug? ice? cor ras? pol liv lee ann sue? may? del? isa? leo eva ada ida ivo noe'.split(),
pt='abc abr etc evo fev goa gus han hei isa jan jun jul nov out? noe rpm rom sec? seg set? sta sor? soo uno? uns? und von zoe leu? lou bob tom? ben max? ann iva? pat top? del? der der aba? abu rob gen? rey kim lee sue ian and the her yes you man? isabel roberto milano davidson africa europa'.split(),
de='abt? bde bsp div eli udo uwe ute? lud liz tim max udo dow don reg? pkw? gen? isa ute joy pop? rio rom uno? web? ada ali amy ann bob che cia dan eva fbi ian ivo kim lee leo leon mac new pol run? sam sue tom van von? the and her aug apr jan feb okt nov dez str tel usw evtl bzw ggf inkl etc vgl nr? wog'.split())
for l in ABRL: ABRL[l]=set(w.rstrip('?') for w in ABRL[l] if not w.endswith('?'))
ROM=re.compile('^[ivx]{3,}$')
EN_PLUS='bitcoin bitcoins cosplay plugin plugins meetup meetups vape vapes vaping inline onsite offsite lemme runtime popup popups slideshow stepmom stepdad laundromat ransomware clickbait hoverboard smartwatch boolean dataset datasets retweet retweets retweeted bullseye goldmine headbutt schoolyard steampunk netbook checkbox worksite waterhole smurf smurfs spacetime goosebumps emoji emojis website websites online email emails internet smartphone podcast podcasts'.split()
FR_NON=set('anti com viol? viole violer violeur nazi nazis nazie nazies negre negres enculer niquer niques sida? high bad thread like martin macron claude king master caroline marcel martin isabelle williams augustin valentin bull enc die http https british states masters trans? thread queen made hunter after king kings latino? man rangers state shirts pet remix? mgr shit fan? dei abc hlm? oct nov dec sep conf coll quo pts ibn avr fevr ter? kremlin indes sorbonne bourges aquitaine galles quimper tesla madison newton buffalo sui sin caron besson nasser russo cherry creek poe creek ost import? hits? bloom gamer? ramon tin same small step? replay? ouin zoe focus? drama? bretonne? hermes chalon jacqueline adele charia? dires? hub? prod? psy? psycho? soccer? hardcore? ouest lez proto? tao? outaouais couillard curie body? hot? big? good? news? people? low hard? dark? street? center cegep eugenie nexus? fanny douglas hans aurelie marshall mayo? augustin chatelet gray homophobe? moliere king valentine madison niçois genevois lillois rennais nantais toulousain bruxellois'.split())
FR_NON=set(w for w in FR_NON if not w.endswith('?'))
res={}
REST={l:v.split() for l,v in dict(fr='cola',en='',
es='aja dara delgado hare manuela marine pilar quito castillo bunker brandy calderon crespo led magdalena malta rock vieira swing web webs watts rap karma kit angeles ara conte espinosa navarro navarra barbados centurion serena soso rosita gen evo eje men serio',
pt='bone bones chao irma mao poe barbara cora sue vivi web prime more render force cole cuba grosso hei lia malta reina sacramento dane dana castro cisco russo ali greta frances set out sec leu noe doa temple marta conte',
de='damon dunn dunne hauser horner forster fuller kramer lowe range ruben russel strange tate wolfe ara fuchs iris kai koller metro page plant platt register real roman salto stock story song urban vital vitale vogt war wog button brauer bremer pack power roll baptist marge smart spring solange anders fidel kiel franke gen san reg pkw pkws lkw lkws abt pop web uni weber wild wade bar mir',
it='gia ali alice alt bari dover erica fil hai lane lor mali mina pardo ricci russo sacramento sue steward stock swing thai vince vivi americana melo lombardi stalker dara sara ago eta san sai col del tom ras ape don sua tue mai').items()}
GARDE['it']+=['dara'];GARDE['es']+=['marques'];GARDE['de']+=['weber'];SS=pickle.load(open('ss.pkl','rb'))
DELICAT=re.compile('suicid|selbstmord|porn|nazi|estupr|stupr|vergewal|genocid|pedof|pedoph|paedoph|terroris|^viola[cdt]|^violen')
for l in LANGS:
    D={k:[t,w] for k,(t,w) in charge(l).items()};n0=len(D);charge0={k:v[1] for k,v in D.items() if v[0]==2};slur=set(SLUR[l].split());cru=set(CRU[l].split())
    dep=dict((k,v[1]) for k,v in D.items())
    if l=='fr':
        for w,v in H['fr'].items():
            k=norm(w,l)
            if v[0] and k not in D and re.fullmatch('[a-z]{3,10}',k) and not re.search('q(?!u)',k) and w not in FR_NON and k not in FR_NON and k not in slur and k not in PROP and re.search('[aeiouy]',k) and not (len(k)<4 and k not in('bio','fun','rap','spa','psy','bug','bip','mix','tag','geo','eco')): D[k]=[1 if fz(l,w)>=2 else 0,w]
        for w in 'smartphone smartphones info infos perso drone drones manga mangas fan fans clown? bio web rappeur rappeurs clash coach? doudou labo labos appart apparts plateforme tweet tweets buzz cloud expo expos ordi manif resto restos matos hacker hackers cookie cookies pixel pixels quiz sniper replay streaming casting techno clim spoiler feeling vintage glamour shoot? mama speed deal deals'.split():
            if w.endswith('?'): continue
            D.setdefault(norm(w,l),[1,w]); 
            if fz(l,w)>=3: D[norm(w,l)][0]=2
    if l=='en':
        for k,v in D.items():
            if v[0]==2 and not H['en'].get(v[1],(0,))[0]: v[0]=1
        for w in EN_PLUS: D[w]=[2 if fz(l,w)>=3 else 1,w]
    if l=='es':
        enc=re.compile('(me|te|se|lo|la|le|los|las|les|nos|os|isimo|isima|isimos|isimas)$')
        for k in list(D):
            if k not in S and not enc.search(k) and (k in PROP or len(k)<4 or not re.search('[aeiou]',k)): del D[k]
        for w,f in F['es'].items():
            if w in S and w not in D and f>=1.6 and re.fullmatch('[a-z]{3,10}',w) and w not in PROP and not re.search('q(?!u)|k|w',w) and w not in slur: D[w]=[1 if f>=2 else 0,w]
    if l=='pt':
        for w,v in H['pt-pt'].items():
            k=norm(w,l)
            if v[0] and k not in D and k not in PROP and re.fullmatch('[a-z]{3,10}',k) and k not in slur and not re.search('q(?!u)',k) and re.search('[aeiou]',k) and len(k)>3: f=fz(l,w);D[k]=[2 if f>=3.2 else 1 if f>=1.6 else 0,w]
    if l in GARDE:
        for k in suspects(l,{k:tuple(v) for k,v in D.items()}):
            if k not in GARDE[l]: D.pop(k,None)
    if l=='de':
        D.pop('helmut',None)
        for k,(v,f) in SS.items(): D[k]=[2 if f>=(3.3 if len(k)<5 else 3) else 1 if f>=1.6 else 0,v]
        for k in DE_OTE|set(RETIRE['de']): D.pop(k,None)
        # majuscule seulement + prénom ou ville rare : on l'accepte encore mais on ne le propose jamais
        for k,v in D.items():
            if v[0]==2 and k in PROP and not H['de'].get(v[1],(0,0))[0] and k not in GARDE['de'] and fz('de',k)<3.3: v[0]=1
    for k in REST[l]:
        if k in dep and k not in D and k not in slur: D[k]=[charge(l)[k][0],dep[k]]
    for k in list(D):
        if k in REST[l]: continue
        if k in ABRL[l] or ROM.match(k) or k in slur or (not re.search('[aeiouy]',k) and k not in('hum','pst','psst','brr','brrr','chut','cwm','cwms','shh','tss','rhythm','myth','hmm','mhm')): del D[k]
        elif (k in cru or DELICAT.search(k)) and D[k][0]==2: D[k][0]=1
    lines=[];prev=''
    for k in sorted(D):
        t,w=D[k];s=0
        while s<min(9,len(k),len(prev)) and k[s]==prev[s]: s+=1
        lines.append(f'{s}{k[s:]}{t}'+('' if w==k else '='+w));prev=k
    open(f'dist/mots-{l}.txt','w').write('\n'.join(lines));res[l]=D
    ote=[w for k,w in dep.items() if k not in D];aj=[v[1] for k,v in D.items() if k not in dep];random.seed(4)
    print(f'\n{l}: {n0} -> {len(D)} ; retirés {len(ote)}, ajoutés {len(aj)} ; courants {sum(v[0]==2 for v in D.values())}')
    print('  remis:',' '.join(D[k][1] for k in REST[l] if k in D))
T=dict(fr='maison chat chien manger mangeons etait ete noel oeuf coeur fete eleve jouer infos smartphone soleil voiture bonjour merci ecole',en='house cat dog eating been friend colour color website letters water happy',es='casa perro gato niño niños comer comido estaba arbol corazon amigo leche queso hacerlo',pt='casa cao gato comer facto autocarro telemovel onibus celular pequeno almoço coraçao amigo leite agua menino',de='haus hund katze essen gegessen schon strasse madchen baum wasser kinder freund grun apfel fussball',it='casa cane gatto mangiare mangiato amico cuore latte acqua bambino perche scuola sara')
N=dict(de='hitchcock guantanamo hamburg helmut angela berlin',es='roberto agustin africa murcia etc',it='roberto milano ecc xvi',pt='roberto milano etc isabel',fr='paris martin macron',en='paris')
for l in LANGS: print(l,'MANQUE',[w for w in T[l].split() if norm(w,l) not in res[l]],'EN TROP',[w for w in N.get(l,'').split() if w in res[l]])
