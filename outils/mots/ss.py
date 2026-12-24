from flag2 import *
from spylls.hunspell import Dictionary
import tempfile,shutil,pickle,itertools
t=tempfile.mkdtemp();s=glob.glob('ex_dictionary-de-3*/package')[0];shutil.copy(s+'/index.aff',t+'/d.aff');shutil.copy(s+'/index.dic',t+'/d.dic');d=Dictionary.from_files(t+'/d')
D=charge('de');o={}
for w,f in get_frequency_dict('de',wordlist='best').items():
    k=norm(w,'de')
    if 'ss' in w and freq_to_zipf(f)>=1.3 and re.fullmatch('[a-z]{3,10}',k) and k not in D:
        v=w.replace('ss','ß')
        if d.lookup(v): o[k]=(v,freq_to_zipf(f))
        elif d.lookup(v.capitalize()): o[k]=(v,freq_to_zipf(f))
pickle.dump(o,open('ss.pkl','wb'));print(len(o),[v[0] for v in sorted(o.values(),key=lambda x:-x[1])[:60]])
