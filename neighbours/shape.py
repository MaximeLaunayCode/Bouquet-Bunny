# The body of a neighbour as one smooth surface: soft unions of ellipsoids, then marching cubes. x right, -y front, z up.
import numpy as np
from skimage.measure import marching_cubes
from scipy.ndimage import map_coordinates
hexl=lambda h:np.array([int(h[i:i+2],16)/255 for i in(1,3,5)])**2.2
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def ell(p,c,r):
    q=(p-np.array(c))/np.array(r);k=np.linalg.norm(q,axis=-1);g=np.linalg.norm(q/np.array(r),axis=-1)+1e-9;return k*(k-1)/g
def cap(p,a,b,ra,rb,flat=(1,1,1)):
    f=np.array(flat);p=p*f;a=np.array(a)*f;b=np.array(b)*f;d=b-a;t=np.clip(((p-a)@d)/(d@d),0,1);return np.linalg.norm(p-a-t[...,None]*d,axis=-1)-(ra+(rb-ra)*t)
def smin(a,b,k):h=np.maximum(k-np.abs(a-b),0)/k;return np.minimum(a,b)-h*h*k*.25
import os
VAR=os.environ.get('VAR','long');BABY,LOP,DRESS=VAR=='baby',VAR=='lop',VAR=='dress';TOON=VAR in('long','short')
_n=np.array([-1,0,.5,1.17,1.80]);_a=np.array([-1,0,.40,1.13,1.50]) if BABY else np.array([-1,0,.42,1.135,1.98]) if VAR=='long' else np.array([-1,0,.42,1.135,1.52]) if VAR=='short' else _n
from scipy.interpolate import PchipInterpolator
_T=np.linspace(-1,1.8,4000);_A=PchipInterpolator(_n,_a)(_T)
_s=lambda z:1+(.085*ss(.42,.66,z) if BABY else .07*ss(.42,.66,z)-.03*ss(1.1,1.3,z) if TOON else 0*z)
def W(p): # a point on this variation, moved back to where it sits on the first Nora
    z=np.interp(p[...,2],_A,_T);k=_s(z);return np.stack([p[...,0]/k,p[...,1]/k,z],-1)
def U(p):
    p=np.asarray(p,float);k=_s(p[...,2]);return np.stack([p[...,0]*k,p[...,1]*k,np.interp(p[...,2],_T,_A)],-1)
def nora(p):
    p=W(p);P=p;m=np.concatenate([np.abs(p[...,:1]),p[...,1:]],-1)
    head=ell(m,(0,0,.83),(.445,.375,.365));head=smin(head,ell(m,(.225,-.14,.725),(.195,.19,.155)),.16)
    if TOON:head=smin(ell(m,(0,0,.82),(.440,.375,.355)),ell(m,(.20,-.10,.70),(.215,.21,.165)),.20);head=smin(head,ell(m,(.036,-.350,.690),(.070,.050,.046)),.08)
    else:head=smin(head,ell(m,(.052,-.352,.715),(.080,.062,.058)),.07);head=smin(head,ell(m,(0,-.335,.665),(.06,.05,.04)),.06)
    body=smin(ell(m,(0,.03,.26),(.285,.25,.25)),ell(m,(0,.02,.42),(.20,.18,.16)),.14)
    body=smin(body,ell(m,(.15,-.15,.055),(.115,.175,.075)),.05);body=smin(body,cap(m,(.225,-.03,.43),(.092,-.300,.318),.074,.090),.02);tail=ell(m,(0,.30,.20),(.125,.12,.12));body=smin(body,tail,.03)
    d=smin(head,body,.03)
    fl=(1,1.9,1);R=smin(cap(P,(.155,.02,1.08),(.205,.03,1.42),.105,.125,fl),cap(P,(.205,.03,1.42),(.235,.03,1.60),.125,.075,fl),.05)
    L=smin(cap(P,(-.155,.02,1.08),(-.215,.02,1.40),.105,.120,fl),cap(P,(-.225,.0,1.43),(-.36,-.07,1.27),.108,.082,(1,1.5,1)),.07)
    if DRESS or BABY:L=smin(cap(P*np.array([-1,1,1]),(.155,.02,1.08),(.205,.03,1.42),.105,.125,fl),cap(P*np.array([-1,1,1]),(.205,.03,1.42),(.235,.03,1.60),.125,.075,fl),.05)
    if LOP:
        q=(1.5,1,1);R=smin(cap(m,(.20,.02,1.10),(.42,.0,1.03),.085,.10,(1,1,1.3)),cap(m,(.445,-.01,1.0),(.515,-.06,.62),.115,.135,q),.10);return smin(d,R,.05)
    return smin(smin(d,R,.07),L,.07)
def build(f,h=.0125,lo=(-.74,-.62,-.05),hi=(.74,.52,2.05 if VAR=='long' else 1.78)):
    ax=[np.arange(a,b,h) for a,b in zip(lo,hi)];G=np.stack(np.meshgrid(*ax,indexing='ij'),-1).astype('f4');D=np.stack([f(g) for g in G]);v,t,_,_=marching_cubes(D,0,spacing=(h,)*3);v+=np.array(lo);e=.004
    for _ in range(2): # settle on the surface
        g=np.stack([f(v+np.eye(3)[i]*e)-f(v-np.eye(3)[i]*e) for i in range(3)],-1)/(2*e);v-=f(v)[:,None]*g/((g**2).sum(1)[:,None]+1e-6)
    n=np.stack([f(v+np.eye(3)[i]*e)-f(v-np.eye(3)[i]*e) for i in range(3)],-1);n/=np.linalg.norm(n,axis=1)[:,None]+1e-9
    a,b,c=v[t[:,0]],v[t[:,1]],v[t[:,2]]
    if (np.cross(b-a,c-a)*n[t[:,0]]).sum()<0:t=t[:,::-1]
    return v,t,n
EYE=(.205,-.318,.770) if BABY else (.212,-.318,.765) if TOON else (.185,-.318,.792);ES=1.24 if BABY else 1.42 if TOON else 1.08 if DRESS else 1.
def coat(v,n,o):
    """colour, fur length and combing direction at each point"""
    v=W(v);x=np.abs(v[:,0]);y,z=v[:,1],v[:,2];F,B,I,BL=[hexl(o[k]) for k in('fur','belly','ear','blush')]
    c=np.tile(F,(len(v),1));mix=lambda c,k,q:c*(1-k[:,None])+q*k[:,None]
    c=mix(c,ss(.17,.10,x)*ss(-.10,-.17,y)*ss(.50,.42,z)*ss(.05,.12,z),B);c=mix(c,ss(.17,.09,np.hypot(x-.05,(z-.70)*1.1))*ss(-.24,-.30,y),B)
    ear=(z>1.12)&(not LOP)&(n[:,1]<-.35);cx=np.where((v[:,0]>0)|BABY|DRESS,.155+.05*np.clip((z-1.08)/.34,0,1.4),.155+.06*np.clip((z-1.08)/.32,0,1));k=ss(.080,.045,np.abs(x-cx))*ss(1.10,1.18,z)*ss(-.3,-.75,n[:,1]);k=np.where((v[:,0]<0)&(x>.27)&(not(BABY or DRESS)),0,k);k=k*(0 if LOP else 1)*ss(1.62,1.54,z);c=mix(c,k*.9,I)
    ex=ss(.100,.050,np.hypot(x-.272,(z-.700)*1.25))*ss(-.12,-.22,y);c=mix(c,ex*.50,BL) if not TOON else mix(c,ss(.082,.058,np.hypot(x-.312,(z-.652)*1.4))*ss(-.08,-.16,y)*.85,hexl('#fb9fa3'))
    L=np.full(len(v),.062);L=L*(1-.35*ss(-.20,-.32,y)*ss(.5,.6,z)*ss(1.05,.9,z));L=L*(1-.62*ss(.17,.08,np.hypot(x-.03,z-.70))*ss(-.26,-.32,y));L=L*(1-.45*ss(1.1,1.2,z));L=L*(1-.5*k);L=L*(1-.45*ss(.13,.07,z))
    L=np.where(np.linalg.norm(v-np.array([0,.30,.20]),axis=1)<.16,.085,L);L=L*(1-.35*ss(-.16,-.26,y)*ss(.45,.4,z)*ss(.2,.26,z)*(x<.17));L=L+.018*ss(.27,.38,x)*ss(.60,.68,z)*ss(.86,.76,z)
    de=np.hypot((x-EYE[0])/(.078*ES),(z-EYE[2])/(.090*ES));L=np.where((de<1.7)&(y<-.15),L*np.clip((de-.80)/.9,0,1),L);dn=np.hypot(x/.048,(z-.752)/.036) if not TOON else np.minimum(np.hypot(x/.034,(z-.722)/.024),np.hypot(x/.058,(z-.655)/.050));L=np.where((dn<1.7)&(y<-.3),L*np.clip((dn-.75)/.95,0,1),L)
    if LOP:q=ss(.40,.47,x)*ss(.5,.6,z);c=mix(c,q*.85,hexl('#e9c9a4'));L=L*(1-.25*q)
    if BABY:L=L*1.12
    if TOON:L=L*.55
    if DRESS:L=L*(1-ss(.50,.46,z)*ss(.13,.17,z)*(1-ss(.055,.02,np.abs(cap(np.stack([x,v[:,1],z],-1),(.225,-.03,.43),(.092,-.300,.318),.074,.090)))))
    comb=np.stack([v[:,0]*.5,np.zeros(len(v)),-np.ones(len(v))],-1);h=(z>.6);fc=v-np.array([0,-.42,.74]);fc/=np.linalg.norm(fc,axis=1)[:,None]+1e-6;comb=np.where((h&(z<1.12))[:,None],fc,comb);comb=np.where((z>1.12)[:,None]&(not LOP),np.array([0,0,1.]),comb);comb=np.where(((x>.40)&LOP)[:,None],np.array([0,0,-1.]),comb)
    return np.clip(c,0,1),L,comb
NORA=dict(fur='#fff6ea',belly='#fffaf3',ear='#fbd0c8',blush='#fbb4ac')
