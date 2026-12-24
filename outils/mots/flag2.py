from flag import *
from wordfreq import get_frequency_dict,freq_to_zipf
F={}
for l in LANGS:
    F[l]={}
    for w,f in get_frequency_dict(l,wordlist='best').items():
        k=norm(w,'x');F[l][k]=max(F[l].get(k,0),freq_to_zipf(f))
def suspects(l,D,need=3,seuil=2.75):
    o=[]
    for k,v in D.items():
        k2=k.replace('ñ','n')
        n=sum(F[m].get(k2,0)>=seuil for m in LANGS if m!=l)
        if (k in PROP and n>=need) or (k in PROP and n>=2 and len(k)>4 and F[l].get(k2,0)<4 and all(F[m].get(k2,0)>=2 for m in LANGS)): o.append(k)
    return o
if __name__=='__main__':
    for l in ('es','it','pt','de'):
        D=charge(l);s=suspects(l,D);print('\n##',l,len(s),' '.join(sorted(s)))
