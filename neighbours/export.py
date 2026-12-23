import os;HERE=os.path.dirname(os.path.abspath(__file__))+'/'
import bpy,numpy as np,sys,json,base64;import shape as S
from scipy.spatial import cKDTree
bpy.ops.wm.read_factory_settings(use_empty=True);d=np.load(HERE+S.VAR+'.npz');v,f=d['v'],d['f'];me=bpy.data.meshes.new('b');me.from_pydata(v.tolist(),[],f.tolist());o=bpy.data.objects.new('b',me);bpy.context.scene.collection.objects.link(o);m=o.modifiers.new('d','DECIMATE');m.ratio=5200/len(f)
e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();V=np.array([x.co for x in e.vertices]);e.calc_loop_triangles();F=np.array([x.vertices for x in e.loop_triangles]);h=.004;n=np.stack([S.nora(V+np.eye(3)[i]*h)-S.nora(V-np.eye(3)[i]*h) for i in range(3)],-1);n/=np.linalg.norm(n,axis=1)[:,None]
C,L,cb=S.coat(V,n,S.NORA);cb=cb-n*(cb*n).sum(1)[:,None];cb/=np.linalg.norm(cb,axis=1)[:,None]+1e-6;Y=lambda a:np.stack([a[:,0],a[:,2],-a[:,1]],-1)
ys=np.linspace(-.6,0,1200);sd=S.nora(np.stack([np.full(1200,S.EYE[0]),ys,np.full(1200,S.EYE[2])],-1))
A=np.concatenate([Y(V),Y(n),C**(1/2.2),L[:,None]*.66,Y(cb)],1).astype('<f4');json.dump(dict(v=base64.b64encode(A.tobytes()).decode(),i=base64.b64encode(F.astype('<u4').tobytes()).decode(),eye=[S.EYE[0],S.EYE[2],-float(ys[np.argmax(sd<0)])]),open(HERE+S.VAR+'.json','w'));print(len(V),len(F))
