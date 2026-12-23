import os;HERE=os.path.dirname(os.path.abspath(__file__))+'/'
import bpy,numpy as np,math,time,sys;import shape as S
from mathutils import Matrix,Vector
W,H,SAMP,OUT,NH=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]),sys.argv[4],int(sys.argv[5]);VIEW=sys.argv[6] if len(sys.argv)>6 else 'front'
rng=np.random.default_rng(3);hexl=S.hexl;TAU=2*math.pi;bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;o=S.NORA
d=np.load(HERE+S.VAR+'.npz');v,f,n=d['v'],d['f'],d['n'];root=bpy.data.objects.new('root',None);s.collection.objects.link(root)
def put(ob,par=root):s.collection.objects.link(ob);ob.parent=par;return ob
def mesh(name,v,f,m,col=None,sub=0,par=root):
    me=bpy.data.meshes.new(name);me.from_pydata(np.asarray(v).tolist(),[],np.asarray(f).tolist());me.shade_smooth();me.materials.append(m)
    if col is not None:me.color_attributes.new('Col','FLOAT_COLOR','POINT').data.foreach_set('color',np.concatenate([col,np.ones((len(v),1))],1).astype('f4').ravel())
    ob=put(bpy.data.objects.new(name,me),par)
    if sub:q=ob.modifiers.new('s','SUBSURF');q.levels=0;q.render_levels=sub
    return ob
def mat(col=None,rough=.6,coat=0,sheen=0,trans=0,sss=0,emit=0):
    m=bpy.data.materials.new('m');m.use_nodes=True;nn,l=m.node_tree.nodes,m.node_tree.links;p=nn['Principled BSDF']
    if col is None:a=nn.new('ShaderNodeAttribute');a.attribute_name='Col';src=a.outputs['Color'];l.new(src,p.inputs['Base Color'])
    else:p.inputs['Base Color'].default_value=(*hexl(col),1);src=None
    for k,x in(('Roughness',rough),('Coat Weight',coat),('Coat Roughness',.03),('Sheen Weight',sheen),('Subsurface Weight',sss)):p.inputs[k].default_value=x
    p.inputs['Subsurface Radius'].default_value=(.06,.03,.02)
    if emit:p.inputs['Emission Color'].default_value=(1,1,1,1);p.inputs['Emission Strength'].default_value=emit
    if trans:
        t=nn.new('ShaderNodeBsdfTranslucent');x=nn.new('ShaderNodeMixShader');x.inputs[0].default_value=trans
        if src:l.new(src,t.inputs[0])
        else:t.inputs[0].default_value=(*hexl(col),1)
        l.new(p.outputs[0],x.inputs[1]);l.new(t.outputs[0],x.inputs[2]);l.new(x.outputs[0],nn['Material Output'].inputs[0])
    return m
fur=mat(rough=.55,sheen=.1,trans=.42);fp=fur.node_tree;fp.links.new([q for q in fp.nodes if q.type=='ATTRIBUTE'][0].outputs['Color'],fp.nodes['Principled BSDF'].inputs['Emission Color']);fp.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=.085
c,L,comb=S.coat(v,n,o);skin=c*np.array([.92,.80,.76]);mesh('body',v,f,mat(rough=.8),skin)
def strands(name,P,N,C,Ln,Cb,rad,lay=.55,wild=.22,clump=.35,k=6,par=root):
    keep=Ln>.004;P,N,C,Ln,Cb=[a[keep] for a in(P,N,C,Ln,Cb)];m=len(P);Cb=Cb-N*(Cb*N).sum(1)[:,None];Cb/=np.linalg.norm(Cb,axis=1)[:,None]+1e-6
    q=P*9;fl=np.stack([np.sin(q[:,1]*1.7+q[:,2]*1.1+1),np.sin(q[:,0]*1.9+q[:,2]*1.3+3),np.sin(q[:,0]*1.2+q[:,1]*2.1+5)],-1)*.22;D=N+Cb*lay+fl+rng.normal(0,wild,(m,3));D/=np.linalg.norm(D,axis=1)[:,None]
    from scipy.spatial import cKDTree
    g=rng.choice(m,m//26,False);_,j=cKDTree(P[g]).query(P);tip=(P[g]+D[g]*Ln[g][:,None])[j];Lr=Ln*rng.uniform(.65,1.12,m);t=np.linspace(0,1,k)[None,:,None]
    pts=P[:,None]+D[:,None]*(t*Lr[:,None,None])+Cb[:,None]*(t**2*Lr[:,None,None]*.35);pts=pts+(tip[:,None]-pts)*(clump*t**1.5);pts[:,0]-=N*.004
    h=bpy.data.hair_curves.new(name);h.add_curves([k]*m);h.position_data.foreach_set('vector',pts.astype('f4').ravel());h.attributes.new('radius','FLOAT','POINT').data.foreach_set('value',np.tile(rad*np.linspace(1,.18,k),m).astype('f4'))
    C=np.clip(C*rng.uniform(.88,1.08,(m,1)),0,1);h.attributes.new('Col','FLOAT_COLOR','CURVE').data.foreach_set('color',np.concatenate([C,np.ones((m,1))],1).astype('f4').ravel());h.materials.append(fur);return put(bpy.data.objects.new(name,h),par)
def sample(v,f,N):
    a,b,c=v[f[:,0]],v[f[:,1]],v[f[:,2]];A=np.linalg.norm(np.cross(b-a,c-a),axis=1);i=rng.choice(len(f),N,p=A/A.sum());r=rng.random((N,2));r=np.where(r.sum(1)[:,None]>1,1-r,r);return i,np.stack([1-r.sum(1),r[:,0],r[:,1]],1)
i,w=sample(v,f,NH);tri=f[i];P=np.einsum('ij,ijk->ik',w,v[tri]);N=np.einsum('ij,ijk->ik',w,n[tri]);N/=np.linalg.norm(N,axis=1)[:,None];C,Ls,Cb=S.coat(P,N,o)
strands('fur',P,N,np.clip(C,0,1)**.42,Ls*.88,Cb,.0019)
# eyes, nose, mouth
def ball(name,pos,r,m,rot=None,par=root):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40,ring_count=24);b=bpy.context.object;b.data.shade_smooth();b.data.materials.append(m);b.parent=par;b.matrix_local=Matrix.Translation(Vector(pos))@(rot or Matrix()).to_4x4()@Matrix.Diagonal((*r,1));return b
eye,white=mat('#1d0f0c',.10,1),mat('#ffffff',.3,0,emit=1.6)
en=eye.node_tree;tc=en.nodes.new('ShaderNodeTexCoord');sx=en.nodes.new('ShaderNodeSeparateXYZ');rp=en.nodes.new('ShaderNodeValToRGB');rp.color_ramp.elements[0].position=.06;rp.color_ramp.elements[0].color=(*hexl('#a05a34'),1);rp.color_ramp.elements[1].position=.52;rp.color_ramp.elements[1].color=(*hexl('#1a0c0a'),1);en.links.new(tc.outputs['Generated'],sx.inputs[0]);en.links.new(sx.outputs[1],rp.inputs[0]);en.links.new(rp.outputs[0],en.nodes['Principled BSDF'].inputs['Base Color'])
for h in(-1,1):
    ys=np.linspace(-.6,0,1200);E=S.U((h*S.EYE[0],S.EYE[1],S.EYE[2]));sd=S.nora(np.stack([np.full(1200,E[0]),ys,np.full(1200,E[2])],-1));e=Vector((E[0],float(ys[np.argmax(sd<0)])+.004,E[2]));K=S.ES;out=Vector((h*.42,-1,.02)).normalized();R=out.to_track_quat('Z','Y').to_matrix();ball('eye',e,(.066*K,.078*K,.046*K),eye,R)
    for dx,dy,r in((-.30,.40,.0225),(.36,-.44,.0105),(.40,.16,.0065)) if S.TOON else ((-.36,.42,.0195),(.36,-.40,.0095)):
        lx=dx-h*.12;ball('glint',e+R@Vector((lx*.066*K,dy*.078*K,.046*K*math.sqrt(1-lx*lx-dy*dy)+.0005)),(r*K,r*1.1*K,.004),white,R)
if not S.TOON:ball('nose',S.U((0,-.415,.752)),(.034,.022,.024),mat('#e9808a',.3,.5,sss=.3))
def tube(name,pts,r,m,par=root):
    pts=[tuple(S.U(p)) for p in pts]
    cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=4;cu.use_fill_caps=True;sp=cu.splines.new('NURBS');sp.points.add(len(pts)-1);[setattr(sp.points[k],'co',(*p,1)) for k,p in enumerate(pts)];sp.use_endpoint_u=True;sp.order_u=3;cu.materials.append(m);return put(bpy.data.objects.new(name,cu),par)
if not S.TOON:
    mouth=mat('#8a4540',.5)
    tube('m0',[(0,-.424,.735),(0,-.428,.712)],.0042,mouth)
    for h in(-1,1):tube('m',[(0,-.428,.712),(h*.022,-.432,.690),(h*.050,-.424,.692),(h*.064,-.412,.708)],.0045,mouth)
else: # a cartoon face: button nose, open smile, brows and lashes, all laid on the skin
    def skin(x,z,off=.006):
        p=S.U((x,-.3,z));ys=np.linspace(-.62,.1,1500);sd=S.nora(np.stack([np.full(1500,p[0]),ys,np.full(1500,p[2])],-1));return np.array([p[0],ys[np.argmax(sd<0)]-off,p[2]])
    ink=mat('#5a2a28',.5);p=skin(0,.722,.010);ball('nose',p,(.030,.018,.020),mat('#f08a94',.25,.6,sss=.3))
    def line(pts,r,m,off=.012):
        P=[skin(x,z,off) for x,z in pts];cu=bpy.data.curves.new('ln','CURVE');cu.dimensions='3D';cu.bevel_depth=1;cu.bevel_resolution=4;cu.use_fill_caps=True;sp=cu.splines.new('NURBS');sp.points.add(len(P)-1)
        for q,(a,b) in enumerate(zip(P,r if isinstance(r,(list,tuple)) else [r]*len(P))):sp.points[q].co=(*a,1);sp.points[q].radius=b
        sp.use_endpoint_u=True;sp.order_u=3;cu.materials.append(m);put(bpy.data.objects.new('ln',cu))
    # open mouth: a soft D with a tongue
    def disc(f,n,rings,m,off):
        V=[];F=[]
        for a in range(rings+1):
            for b in range(n):x,z=f(b/n*TAU,a/rings);V.append(skin(x,z,off))
        for a in range(rings):
            for b in range(n):F.append((a*n+b,a*n+(b+1)%n,(a+1)*n+(b+1)%n,(a+1)*n+b))
        mesh('mouth',V,F,m)
    D=lambda th,k:(.040*k*math.cos(th),.676+(.050*k*math.sin(th) if math.sin(th)<0 else .006*k*math.sin(th)))
    disc(D,40,6,mat('#7c2b34',.45),.010);disc(lambda th,k:(.024*k*math.cos(th),.642+.015*k*math.sin(th)),30,4,mat('#f28a92',.35,.3),.014)
    line([(0,.706),(0,.694),(0,.680)],.0038,ink,.011)
    for h in(-1,1):
        line([(0,.682),(h*.022,.672),(h*.046,.676),(h*.060,.692)],[.0045,.0048,.0045,.0030],ink,.013)
        line([(h*.165,.900),(h*.200,.914),(h*.238,.905)],[.004,.0075,.004],mat('#c99a7c',.8),.020)
        ex,ez,rx,rz=S.EYE[0],S.EYE[2],.066*S.ES/1.07,.078*S.ES*.97
        arc=lambda a,k=1.:(h*(ex+math.sin(a)*rx*k),ez+math.cos(a)*rz*k)
        line([arc(a,1.02) for a in np.linspace(-.75,1.25,9)],[.002,.005,.0068,.0078,.0082,.0082,.0078,.007,.005],ink,.020)
        for a,l in((.92,1.26),(1.22,1.24)):line([arc(a,1.02),arc(a+.05,1.13),arc(a+.02,l)],[.0065,.0045,.0015],ink,.022)
# knitted scarf: real stitches, in stripes
wool=mat(rough=.85,sheen=.6)
def knit(name,path,nrm,wide,thick,cols,rows,stitches,closed):
    """a padded strip: path(u)->centre, nrm(u)->(outward, across)"""
    nu,nv=rows*8,stitches*8;U=np.linspace(0,1,nu+(0 if closed else 1),endpoint=not closed);Vv=np.linspace(0,1,nv,endpoint=False);vs,cs=[],[]
    for u in U:
        p=path(u);a,b=nrm(u);th=Vv*TAU;w=wide(u) if callable(wide) else wide;x=np.cos(th);y=np.sin(th);sx=np.sign(x)*np.abs(x)**.75;sy=np.sign(y)*np.abs(y)**.75
        g=Vv*stitches;q=g-np.floor(g);bump=np.abs(np.sin(((u*rows)+np.abs(q-.5)*1.0)*math.pi))**.6*np.sin(q*math.pi)**.35;k=1+0*q;r=.013*bump
        nn=np.outer(sx/w**1,b)+np.outer(sy/thick,a);nn/=np.linalg.norm(nn,axis=1)[:,None];vs.append(p+np.outer(sx*w,b)+np.outer(sy*thick,a)+nn*r[:,None]);cc=cols(u);cs.append(np.tile(cc,(nv,1))*(.74+.26*bump[:,None]))
    A=np.arange(len(U)*nv).reshape(len(U),nv);B=np.roll(A,-1,0) if closed else A[1:];A2=A if closed else A[:-1];f=np.stack([A2,np.roll(A2,-1,1),np.roll(B,-1,1),B],-1).reshape(-1,4);V=S.U(np.concatenate(vs));ob=mesh(name,V,f,wool,np.concatenate(cs))
    me=ob.data;N=np.array([x.vector for x in me.vertex_normals]);k=rng.choice(len(V),min(len(V)*2,26000));cc=np.concatenate(cs)[k];strands(name+'fz',V[k],N[k],np.clip(cc*1.25,0,1),np.full(len(k),.022),np.tile([0,0,-.2],(len(k),1)),.0008,.2,.55,0,4);return ob
rose,cream=hexl('#fbb3bb'),hexl('#fffaf0');stripe=lambda n:(lambda u:cream if (u*n)%1>.72 else rose)
def ring(u):a=u*TAU;return np.array([math.sin(a)*.232,-math.cos(a)*.215+.0,.500-.020*math.cos(a)+.008*math.sin(a*3)])
def rn(u):a=u*TAU;return np.array([math.sin(a),-math.cos(a),.0]),np.array([0,0,1.])
if not S.DRESS:
    knit('scarf',ring,rn,.082,.068,stripe(9),56,9,True)
    for x0,ln,sw,tw in((.085,.235,.055,.18),(.150,.185,.105,-.12)):
        def pth(u,x0=x0,ln=ln,sw=sw):return np.array([x0+sw*u,-.255-.055*math.sin(u*2.4)+.02*u,.475-ln*u])
        def pn(u,tw=tw,sw=sw,ln=ln):a=np.array([.42+tw*u,-1,.12]);a/=np.linalg.norm(a);t=np.array([sw,0,-ln]);t/=np.linalg.norm(t);b=np.cross(a,t);return a,b/np.linalg.norm(b)
        knit('tail',pth,pn,lambda u:.052+.012*u,.019,(lambda u:cream if .62<u<.80 else rose),16,6,False)
        e=pth(1.);a,b=pn(1.)
        for q in np.linspace(-1,1,8):tube('fringe',[e+b*q*.055,e+b*q*.060+np.array([.004,-.004,-.022]),e+b*q*.066+np.array([.004+rng.normal(0,.004),.002,-.046])],.0058,mat('#fbb3bb',.85,sheen=.6) if int((q+1)*4)%2 else mat('#fffaf0',.85,sheen=.6))
    knit('knot',lambda u:np.array([.112+.012*math.sin(u*3.1),-.292-.022*math.sin(u*math.pi),.545-.115*u]),lambda u:(np.array([.35,-1,.5-1.0*u]),np.array([1.,.35,0])),lambda u:.050+.014*math.sin(u*math.pi),.030,lambda u:rose,8,6,False)
else:
    cloth=mat(rough=.8,sheen=.35,trans=.12);lin=mat('#fffaf2',.75,sheen=.3)
    def skirt(z0,z1,r0,r1,fold,nu,nv,gx,gz,lift=0):
        u=np.linspace(0,1,nu,endpoint=False)[None,:]*TAU;t=np.linspace(0,1,nv)[:,None];r=r0+(r1-r0)*t**.8+fold*t**1.3*np.sin(u*17+np.sin(u*3)*1.2)+lift;z=z0+(z1-z0)*t+.008*np.sin(u*17)*t;P=np.stack([np.sin(u)*r,-np.cos(u)*r*.95,z+0*u],-1);c1,c2=hexl('#f6a3ae'),hexl('#fff3ea');a=(np.sin(u*gx)>0)*.5+(np.sin(t*gz)>0)*.5;C=c2*(1-a[...,None])+c1*a[...,None];I=np.arange(nu*nv).reshape(nv,nu);q=np.roll(I,-1,1);F=np.stack([I[:-1],q[:-1],q[1:],I[1:]],-1).reshape(-1,4);mesh('dress',P.reshape(-1,3),F,cloth,np.broadcast_to(C,P.shape).reshape(-1,3))
    skirt(.50,.135,.215,.375,.020,1200,220,30,56)
    u=np.linspace(0,1,900,endpoint=False)[None,:]*TAU;t=np.linspace(0,1,24)[:,None];r=.372+.020*np.sin(u*17+np.sin(u*3)*1.2)+.03*t+.014*t*np.sin(u*52);P=np.stack([np.sin(u)*r,-np.cos(u)*r*.95,.142-.045*t+0*u],-1);I=np.arange(900*24).reshape(24,900);q=np.roll(I,-1,1);mesh('lace',P.reshape(-1,3),np.stack([I[:-1],q[:-1],q[1:],I[1:]],-1).reshape(-1,4),lin)
    for h in(-1,1): # a round white collar
        a=np.linspace(0,1,40)[None,:];t=np.linspace(0,1,16)[:,None];th=h*(.06+a*1.5);w=.125*np.sin(np.clip(a*1.02+.0,0,1)*math.pi)**.45;r=.205+w*t*.95;z=.515-.055*t-.05*t**2;P=np.stack([np.sin(th)*r,-np.cos(th)*(r+.035),z+.0*a],-1);I=np.arange(16*40).reshape(16,40);mesh('collar',P.reshape(-1,3),np.stack([I[:-1,:-1],I[:-1,1:],I[1:,1:],I[1:,:-1]],-1).reshape(-1,4),lin,sub=1)
    for h in(-1,1):ball('bow',(h*.052,-.315,.468),(.050,.022,.034),mat('#f07f92',.6,sheen=.4),Matrix.Rotation(h*.25,3,'Y'))
    ball('bowk',(0,-.328,.468),(.020,.020,.022),mat('#e56d82',.6,sheen=.4))
# a daisy tucked behind the ear
def daisy(pos,dirn,size,petal='#ffffff',eye='#f6b83a'):
    e=bpy.data.objects.new('daisy',None);put(e);e.matrix_local=Matrix.Translation(Vector(pos))@Vector(dirn).to_track_quat('Z','Y').to_matrix().to_4x4()@Matrix.Scale(size,4);pm=mat(petal,.5,0,.2,.35)
    for ly,(cnt,l0,t0) in enumerate(((13,1,.10),(11,.84,.32))):
        for i in range(cnt):
            u=np.linspace(-1,1,9)[None,:];t=np.linspace(0,1,16)[:,None];a=i*TAU/cnt+ly*.2+rng.normal(0,.04);ln=l0*rng.uniform(.93,1.05);w=.19*np.sin(np.minimum(1,t*1.05)*math.pi*.86+.25)**.7;r=.16+ln*.84*t*(1-.05*u**2);z=t0*t-.22*t**2+.05*u**2*np.ones_like(t)-.03*np.cos(u*9)*t+rng.normal(0,.02)*t;x=u*w;V=np.stack([r*math.cos(a)-x*math.sin(a),r*math.sin(a)+x*math.cos(a),z+.02*ly],-1).reshape(-1,3);I=np.arange(16*9).reshape(16,9);mesh('p',V,np.stack([I[:-1,:-1],I[:-1,1:],I[1:,1:],I[1:,:-1]],-1).reshape(-1,4),pm,sub=1,par=e)
    ball('c',(0,0,.05),(.27,.27,.17),mat(eye,.7),par=e);dm=mat('#f8c750',.7)
    for i in range(90):k=math.sqrt((i+.5)/90);a=i*2.39996;ball('s',(.26*k*math.cos(a),.26*k*math.sin(a),.05+.165*math.sqrt(1-k*k*.95)),(.026,)*3,dm,par=e)
daisy(*{'long':(S.U((.275,-.175,1.105)),(.45,-1,.55),.135),'short':(S.U((.275,-.175,1.105)),(.45,-1,.55),.135),'now':((.275,-.175,1.115),(.45,-1,.55),.125),'baby':(S.U((.275,-.175,1.115)),(.45,-1,.55),.135),'lop':((.335,-.135,1.075),(.5,-1,.5),.135),'dress':((.275,-.175,1.115),(.45,-1,.55),.125)}[S.VAR])
root.rotation_euler=(0,math.radians(0),math.radians(-13 if VIEW=='front' else -62))
if '--export' in sys.argv:
    import json,base64
    root.rotation_euler=(0,0,0);bpy.context.view_layer.update();out=[];big={'scarf':4200,'tail':1500,'knot':700};cnt=0
    for ob in list(s.objects):
        if ob.type not in('MESH','CURVE') or ob.name.startswith('body'):continue
        nm=ob.name.split('.')[0]
        if nm in('Sphere',):nm='ball'
        for m in list(ob.modifiers):ob.modifiers.remove(m)
        if ob.type=='CURVE':ob.data.bevel_resolution=1;ob.data.resolution_u=3
        if nm in big or (ob.type=='MESH' and len(ob.data.polygons)>300):m=ob.modifiers.new('d','DECIMATE');m.ratio=min(1,(big.get(nm) or (700 if ob.dimensions.length>.12 else 90))/(2*len(ob.data.polygons)))
        e=ob.evaluated_get(bpy.context.evaluated_depsgraph_get());me=e.to_mesh();me.calc_loop_triangles();M=np.array(ob.matrix_world);V0=np.array([x.co for x in me.vertices]);V=V0@M[:3,:3].T+M[:3,3];Nn=np.array([x.vector for x in me.vertex_normals])@np.linalg.inv(M[:3,:3]);Nn/=np.linalg.norm(Nn,axis=1)[:,None]+1e-9
        F=np.array([x.vertices for x in me.loop_triangles]);mt=ob.data.materials[0];b=mt.node_tree.nodes['Principled BSDF'];sh=.85 if b.inputs['Coat Weight'].default_value>.4 else 0
        if 'Col' in me.attributes and nm!='ball':a=np.zeros(len(V)*4,'f4');me.attributes['Col'].data.foreach_get('color',a);C=a.reshape(-1,4)[:,:3]
        else:C=np.tile(b.inputs['Base Color'].default_value[:3],(len(V),1))
        if mt==eye:C=hexl('#a05a34')*(1-S.ss(-.88,.04,V0[:,1]))[:,None]+hexl('#1a0c0a')*S.ss(-.88,.04,V0[:,1])[:,None]
        em=1. if mt==white else 0.;wl=.016 if nm in big else 0.
        Y=lambda a:np.stack([a[:,0],a[:,2],-a[:,1]],-1);A=np.concatenate([Y(V),Y(Nn),np.clip(C,0,1)**(1/2.2),np.full((len(V),1),wl),np.tile([sh,em,0.],(len(V),1))],1).astype('<f4');out.append((A,F+cnt));cnt+=len(V)
    A=np.concatenate([a for a,_ in out]);F=np.concatenate([f for _,f in out]).astype('<u4');json.dump(dict(v=base64.b64encode(A.tobytes()).decode(),i=base64.b64encode(F.tobytes()).decode()),open(HERE+S.VAR+'-parts.json','w'));print('PARTS',len(A),len(F));sys.exit()
# honey table, painted window
def light(kind,pos,at,e,col,size):
    L=bpy.data.lights.new('l',kind);L.energy=e;L.color=col;ob=bpy.data.objects.new('l',L);s.collection.objects.link(ob);ob.location=pos;ob.rotation_euler=(Vector(at)-Vector(pos)).to_track_quat('-Z','Y').to_euler()
    if kind=='SUN':L.angle=size
    else:L.shape='RECTANGLE';L.size,L.size_y=size
light('SUN',(-4,1.6,3.6),(0,0,.4),2.5,(1,.85,.62),.06);light('AREA',(-2.2,-3,2.6),(0,0,.7),70,(1,.94,.87),(2.4,2.4));light('AREA',(2.8,-1.2,1.2),(0,0,.7),24,(1,.80,.74),(1.6,2.4));light('AREA',(.4,3,2.4),(0,0,.9),70,(1,.93,.70),(3,2))
w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;b=w.node_tree.nodes['Background'];b.inputs[0].default_value=(1,.88,.74,1);b.inputs[1].default_value=.50
g=bpy.data.materials.new('wood');g.use_nodes=True;nn,l=g.node_tree.nodes,g.node_tree.links;tc=nn.new('ShaderNodeTexCoord');mp=nn.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(1.2,14,1);z=nn.new('ShaderNodeTexNoise');z.inputs['Scale'].default_value=2.2;z.inputs['Detail'].default_value=8;rp=nn.new('ShaderNodeValToRGB');rp.color_ramp.elements[0].position=.3;rp.color_ramp.elements[1].position=.75;rp.color_ramp.elements[0].color=(*hexl('#d08a49'),1);rp.color_ramp.elements[1].color=(*hexl('#f0b877'),1);l.new(tc.outputs['Object'],mp.inputs[0]);l.new(mp.outputs[0],z.inputs['Vector']);l.new(z.outputs[0],rp.inputs[0]);l.new(rp.outputs[0],nn['Principled BSDF'].inputs['Base Color']);nn['Principled BSDF'].inputs['Roughness'].default_value=.42
bpy.ops.mesh.primitive_plane_add(size=12,location=(0,3.4,-.022));bpy.context.object.data.materials.append(g)
c=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',c);s.collection.objects.link(co);s.camera=co;cam=Vector((0,-5.4,1.35));tg=Vector((0,0,.80))
if S.VAR=='long':cam=Vector((0,-5.9,1.42));tg=Vector((0,0,.92))
if VIEW=='face':cam=Vector((-.3,-3.4,1.05));tg=Vector((0.02,0,.80))
co.location=cam;co.rotation_euler=(tg-cam).to_track_quat('-Z','Y').to_euler();c.sensor_fit='VERTICAL';c.angle=.40;c.dof.use_dof=True;c.dof.focus_distance=(cam-Vector((0,-.35,.8))).length;c.dof.aperture_fstop=1.6
m=bpy.data.materials.new('bg');m.use_nodes=True;nn=m.node_tree.nodes;nn.remove(nn['Principled BSDF']);e=nn.new('ShaderNodeEmission');ti=nn.new('ShaderNodeTexImage');ti.image=bpy.data.images.load(HERE+'bg.png');m.node_tree.links.new(ti.outputs[0],e.inputs[0]);m.node_tree.links.new(e.outputs[0],nn['Material Output'].inputs[0])
bpy.ops.mesh.primitive_plane_add(size=1);pl=bpy.context.object;pl.data.materials.append(m);bpy.context.view_layer.update();fw=co.matrix_world.to_3x3()@Vector((0,0,-1));dd=(cam.y*-1)+4.2;hh=2*dd*math.tan(.2)*1.25;pl.matrix_world=Matrix.Translation(cam+fw*dd+Vector((0,0,.55)))@co.matrix_world.to_3x3().to_4x4()@Matrix.Diagonal((max(hh*.8,hh*W/H*1.05),max(hh,hh*W/H*1.31),1,1));pl.visible_shadow=False;pl.visible_diffuse=False
s.render.engine='CYCLES';y=s.cycles;y.samples=SAMP;y.use_adaptive_sampling=True;y.adaptive_threshold=.03;y.use_denoising=True;y.max_bounces=7;y.diffuse_bounces=5;y.sample_clamp_indirect=8;y.caustics_refractive=y.caustics_reflective=False
s.view_settings.view_transform='Standard';s.view_settings.exposure=.04;s.render.resolution_x,s.render.resolution_y=W,H;s.render.image_settings.file_format='PNG';s.render.filepath=OUT;t=time.time();bpy.ops.render.render(write_still=True);print('SECONDS',time.time()-t)
if '--save' in sys.argv:bpy.ops.wm.save_as_mainfile(filepath=HERE+'nora.blend',compress=True)
