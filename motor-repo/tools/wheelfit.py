# Fit each tyre from the lower arc of the car's silhouette (the part below the body sill).
import numpy as np, glob, os, json
from PIL import Image
out={}
for f in sorted(glob.glob('motor-repo/static/img/cars/*.webp')):
    n=os.path.basename(f)[:-5]
    a=np.array(Image.open(f).convert('RGBA'))[...,3]>100; h,w=a.shape
    b=np.array([ (np.where(a[:,x])[0].max() if a[:,x].any() else -1) for x in range(w)])
    sill=np.median(b[int(w*.4):int(w*.6)])
    res=[]
    for x0,x1 in ((0,w//2),(w//2,w)):
        xs=np.arange(x0,x1); ys=b[x0:x1]
        m=ys>sill+h*0.015
        # keep the biggest contiguous run (the tyre)
        idx=np.where(m)[0]
        if len(idx)<10: res.append(None); continue
        runs=np.split(idx,np.where(np.diff(idx)>3)[0]+1); run=max(runs,key=len)
        X=xs[run].astype(float); Y=ys[run].astype(float)
        # algebraic circle fit  x^2+y^2+Dx+Ey+F=0
        A=np.c_[X,Y,np.ones_like(X)]; rhs=-(X**2+Y**2)
        D,E,F=np.linalg.lstsq(A,rhs,rcond=None)[0]
        cx,cy=-D/2,-E/2; r=np.sqrt(cx**2+cy**2-F)
        res.append([round(cx/w*100,2),round(cy/h*100,2),round(r/w*100,2)])
    out[n]=res; print(n,round(sill/h*100,1),res)
json.dump(out,open('rec/wheels2.json','w'))
