import os;HERE=os.path.dirname(os.path.abspath(__file__))+'/'
import numpy as np,time,sys;import shape as S
t=time.time();v,f,n=S.build(S.nora);np.savez(HERE+S.VAR+'.npz',v=v,f=f,n=n);print(len(v),len(f),v.min(0),v.max(0),time.time()-t)
