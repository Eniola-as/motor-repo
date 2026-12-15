import numpy as np, glob, os, json, sys
from PIL import Image, ImageDraw
W=json.load(open(sys.argv[1]))
tiles=[]
for n,ws in W.items():
    im=Image.open(f'motor-repo/static/img/cars/{n}.webp').convert('RGBA'); w,h=im.size
    bg=Image.new('RGBA',im.size,(230,230,230,255)); bg.alpha_composite(im); d=ImageDraw.Draw(bg)
    for wh in ws:
        if not wh: continue
        x,y,r=wh[0]/100*w,wh[1]/100*h,wh[2]/100*w
        d.ellipse((x-r,y-r,x+r,y+r),outline=(255,0,255),width=4); d.line((x-6,y,x+6,y),fill=(255,0,255),width=3)
    for k in ('head','glass'):
        pass
    d.text((8,8),n,fill=(0,0,0)); bg=bg.convert('RGB'); bg.thumbnail((700,300)); tiles.append(bg)
s=Image.new('RGB',(1400,310*5),'white')
for k,t in enumerate(tiles): s.paste(t,((k%2)*700,(k//2)*310))
s.save('rec/wheelsheet.jpg',quality=80)
