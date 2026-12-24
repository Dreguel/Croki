import json,glob,re,os,names,geonamescache,pickle
exec(open('dic2.py').read().split("if __name__")[0])
def charge(l):
    D={};m=''
    for x in open(f'dist/mots-{l}.txt').read().split('\n'):
        g=re.match(r'(\d)([a-zñ]+)(\d)(?:=(.*))?$',x);m=m[:int(g[1])]+g[2];D[m]=(int(g[3]),g[4] or m)
    return D
d=os.path.dirname(names.__file__);N=set()
for f,n in(('dist.male.first',1300),('dist.female.first',4300),('dist.all.last',12000)):
    for x in open(d+'/'+f).read().split('\n')[:n]:
        if x: N.add(x.split()[0].lower())
g=geonamescache.GeonamesCache();V=set()
for c in g.get_cities().values():
    if c['population']>90000: V.add(norm(c['name'].lower(),'x'))
for c in g.get_countries().values(): V.add(norm(c['name'].lower(),'x'));
PROP=N|V
if __name__=='__main__':
    S=set(norm(x.lower(),'es') for x in json.load(open(glob.glob('ex_an-array-of-spanish*/package/index.json')[0])))
    es=charge('es');enc=re.compile('(me|te|se|lo|la|le|los|las|les|nos|os|isimo|isima|isimos|isimas)$')
    print('ES extra',' '.join(es[k][1] for k in es if es[k][0]==2 and k not in S and not enc.search(k)))
    print('ES prop dans S',' '.join(k for k in es if es[k][0]==2 and k in S and k in PROP))
    for l in('fr','pt','it','en'):
        D=charge(l);print('\n'+l.upper(),' '.join(v[1] for k,v in D.items() if v[0]==2 and k in PROP))
