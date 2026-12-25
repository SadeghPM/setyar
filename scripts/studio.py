"""Orthographic software renderer for the exercise diagrams. Units are cm."""
from math import sin,cos,radians
import numpy as np
from PIL import Image,ImageDraw

def v(x,y,z=0):return np.array([x,y,z],dtype=float)
X,Y,Z=v(1,0),v(0,1),v(0,0,1)
def unit(q):return q/max(np.linalg.norm(q),1e-8)
def frame(axis,ref):
    n=unit(axis)
    if abs(n@ref)>.99:ref=X if abs(n[0])<.9 else Y
    a=unit(np.cross(n,ref))
    return np.stack((n,a,np.cross(n,a)),axis=1)

steel='#9db3c7';dark='#40566c';rubber='#26394b';rim='#f0bd60';chrome='#dbe9f4'
class Studio:
    def __init__(self):
        self.items=[]
        self.angle=38
        self.pitch=13
    def shape(self,pos,axes,color,tube=False):
        self.items.append((pos,axes,np.array(list(bytes.fromhex(color[1:])),dtype=float),tube))
    def ball(self,q,r,c):
        self.shape(q,np.eye(3)*r,c)
    def oval(self,q,a,b,c,color):
        self.shape(q,np.column_stack([a,b,c]),color)
    def part(self,a,b,r,c,ratio=1,ref=Z):
        if np.linalg.norm(a-b)<.01:return
        self.shape((a+b)/2,frame(b-a,ref)*[np.linalg.norm(b-a)/2,r,r*ratio],c)
    def rod(self,a,b,r,c=steel):
        if np.linalg.norm(a-b)<.01:return
        self.shape((a+b)/2,frame(b-a,Z)*[np.linalg.norm(b-a)/2,r,r],c,True)
    def pad(self,a,b,width=14):
        for d in np.arange(-width,width+.1,3):
            self.rod(a+d*Z,b+d*Z,3.8,rubber)
        for side in (-1,1):
            self.rod(a+width*side*Z,b+width*side*Z,3.5,dark)
            self.rod(a+width*side*Z+Y*2,b+width*side*Z+Y*2,.7,steel)
    def bench(self,a,b,width=14):
        self.pad(a,b,width)
        for d in [.16,.84]:
            top=a*(1-d)+b*d
            base=top* v(1,0,1)+Y*2
            self.rod(base,top,2.4)
            self.rod(base-18*Z,base+18*Z,2.5,dark)
    def bar(self,center,axis=Z,small=False,bend=False):
        axis=unit(axis)
        def tube(x,y,r,c):self.rod(center+axis*x,center+axis*y,r,c)
        size=14 if small else (65 if bend else 91)
        if bend:
            pts=[center+axis*x+Y*y for x,y in [(-65,0),(-38,0),(-19,4),(0,0),(19,4),(38,0),(65,0)]]
            for a,b in zip(pts,pts[1:]):self.rod(a,b,1.65,chrome)
        else:tube(-size,size,1.5 if small else 1.8,chrome)
        for side in [-1,1]:
            m=(8 if small else size-20)*side
            r=8 if small else (13 if bend else 18)
            tube(m-2*side,m+side,3.5,rim)
            for i in range(2):
                start=m+i*side*(3 if small else 5)
                stop=start+side*(2.9 if small else 4.8)
                tube(start,stop,r-i*1.1,dark)
                tube(start+.3*side,stop-.5*side,r+.2-i*1.1,rubber)
                tube(stop,stop+.4*side,r-1.6-i*1.1,steel if i==0 else rim)
            tube(stop+.4*side,stop+.9*side,r*.73,dark)
            tube(stop+.9*side,stop+side*1.4,r*.5,rubber)
            tube(m,size*side,2.6,chrome)
    def view(self):
        a,b=map(radians,[self.angle,self.pitch])
        cam=v(sin(a)*cos(b),sin(b),cos(a)*cos(b))
        right=v(cos(a),0,-sin(a))
        return np.stack([right,np.cross(right,cam),cam])
    def projected(self):
        rot=self.view()
        for pos,axes,color,tube in self.items:
            m=rot@axes
            radius=np.abs(m[:,0])+np.linalg.norm(m[:,1:],axis=1) if tube else np.linalg.norm(m,axis=1)
            yield rot@pos,m,radius,color,tube
    def bounds(self):
        shapes=list(self.projected())
        return np.min([c-r for c,m,r,k,t in shapes],axis=0),np.max([c+r for c,m,r,k,t in shapes],axis=0)
    def paint(self,limits,size=640):
        low,high=limits
        scale=size*.915/max((high-low)[:2])
        center=(low+high)*.5
        bg=Image.new('RGB',(size,size),'#121e29')
        draw=ImageDraw.Draw(bg)
        for i in range(30 if (high[1]-low[1])>(high[0]-low[0]) else 0):
            w=(.45-.01*i)*size; h=w*.07; y=size*.936
            draw.ellipse((size/2-w,y-h,size/2+w,y+h),(17-i//4,30-i//2,41-i//2))
        rgb=np.array(bg,dtype=np.float32)
        depth=np.full((size,size),-np.inf)
        for pos,axes,r,color,tube in self.projected():
            x,y,z=(pos-center)*scale+v(size/2,size/2)
            rx,ry,_=r*scale+1
            l,t=max(0,int(x-rx)),max(0,int(y-ry))
            u,b=min(size,int(x+rx)+1),min(size,int(y+ry)+1)
            if l>=u or t>=b:continue
            inv=np.linalg.inv(axes*scale)
            # Intersect orthographic rays with each quadric and its flat end caps.
            M=inv[1:] if tube else inv
            A=M.T@M
            dx,dy=np.arange(l,u)[None,:]-x,np.arange(t,b)[:,None]-y
            aa=A[2,2]
            bb=A[2,0]*dx+A[2,1]*dy
            cc=A[0,0]*dx**2+2*A[0,1]*dx*dy+A[1,1]*dy**2-1
            disc=bb**2-aa*cc
            mask=disc>=0
            f=np.sqrt(np.maximum(0,disc))
            h=(f-bb)/max(aa,1e-16)
            if tube:
                a1=inv[0,2];d=inv[0,0]*dx+inv[0,1]*dy
                if abs(a1)<1e-9:mask&=abs(d)<=1
                else:
                    cap=(np.sign(a1)-d)/a1
                    mask&=(cap>=(-bb-f)/max(aa,1e-16))&(h>=cap-2/abs(a1))
                    if aa<1e-16:mask=cc<=0;h=cap+1
                    flat=cap<h
                    h=np.minimum(cap,h)
            mask&=z+h>depth[t:b,l:u]
            if not mask.any():continue
            yy,xx=np.where(mask)
            normal=A@np.stack([xx+l-x,yy+t-y,h[mask]])
            if tube and abs(a1)>=1e-9:normal[:,flat[mask]]=inv[0,:,None]*np.sign(a1)
            normal/=np.maximum(1e-10,np.linalg.norm(normal,axis=0))
            nx,ny,nz=normal
            light=.5+.51*np.maximum(0,-.35*nx-.65*ny+.67*nz)+.17*nx+.25*(1-nz)**3
            glint=36*np.maximum(0,-.2*nx-.4*ny+.894*nz)**22
            rgb[yy+t,xx+l]=light[:,None]*color+glint[:,None]
            depth[yy+t,xx+l]=z+h[mask]
        return Image.fromarray(np.clip(rgb,0,255).astype('uint8'))
