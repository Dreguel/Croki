import re,json,glob,pickle,os,tempfile,shutil,sys
from multiprocessing import Pool
from wordfreq import get_frequency_dict,freq_to_zipf
sys.argv=['x'];exec(open('dic2.py').read().split("if __name__")[0])
def prep(l):
    t=tempfile.mkdtemp();s=[x for x in glob.glob(f'ex_dictionary-{l}-[0-9]*/package')][0]
    shutil.copy(s+'/index.aff',t+'/d.aff');shutil.copy(s+'/index.dic',t+'/d.dic');return t+'/d'
def chk2(a):
    l,ws=a
    from spylls.hunspell import Dictionary
    d=Dictionary.from_files(prep(l));o={}
    for w in ws:
        try:o[w]=(d.lookup(w),d.lookup(w.capitalize()) if l=='de' else False)
        except Exception:o[w]=(False,False)
    return o
def freq(l): return {w:freq_to_zipf(f) for w,f in get_frequency_dict(l,wordlist='best').items()}
def run(job):
    l,src,m=job;F=freq(src);ws=[w for w in F if F[w]>=m and re.fullmatch('[a-zñ]{3,10}',norm(w,src))]
    return l,chk2((l,ws))
if __name__=='__main__':
    with Pool(2) as p:
        for l,o in p.imap_unordered(run,[('fr','fr',2.0),('en','en',2.0),('pt-pt','pt',1.3),('de','de',1.3)]): pickle.dump(o,open(f'h_{l}.pkl','wb'));print(l,len(o),sum(v[0] or v[1] for v in o.values()),flush=True)
