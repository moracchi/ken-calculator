"""木目テクスチャと、けんちゃんの絵の切りぬきを作る。使い方: python3 make_textures.py 絵.jpg"""
import sys,numpy as np
from PIL import Image,ImageOps,ImageFilter
rng=np.random.default_rng(2078); N=1024
OUT=__file__.rsplit('/',2)[0]+'/img/'
fy=np.fft.fftfreq(N)[:,None]*N; fx=np.fft.fftfreq(N)[None]*N
def noise(cx,cy,p=1.0):
    """周期ノイズ。cx,cy=横・縦の細かさ"""
    f=np.fft.fft2(rng.standard_normal((N,N))); r=np.sqrt((fx/cx)**2+(fy/cy)**2)
    n=np.fft.ifft2(f*np.exp(-r**2)*(r>0)*(1/(1+r))**p).real; return (n-n.mean())/n.std()
def ramp(t,stops):
    t=np.clip(t,0,1); xs=[s[0] for s in stops]
    return np.stack([np.interp(t,xs,[s[1][i] for s in stops]) for i in range(3)],-1)
def grain(rings,warp,fine,rc=.17):
    """木目(たて)。0..1"""
    x=np.linspace(0,1,N,endpoint=False)[None]
    w=noise(3,1.2)*warp+noise(9,2)*warp*.25
    ring=.5+.5*np.sin(2*np.pi*(rings*x+w)); ring=ring**1.6
    f=noise(420,9,0)*.55+noise(150,3,.2)*.5
    slow=noise(5,1.5)
    pores=np.clip(noise(420,26,0)-1.35,0,2)
    return .5+(ring-.5)*rc+f*.078*fine+slow*.055-pores*.10, f, pores
def save(a,name,q=84): Image.fromarray(np.clip(a,0,255).astype(np.uint8)).save(OUT+name,quality=q,method=6); print(name)
# かべ：赤みのある つきいた(たて目)
g,f,p=grain(9,.8,1.25,.09)
wall=ramp(g,[(0,(58,28,13)),(.3,(112,60,30)),(.52,(150,86,46)),(.75,(178,108,62)),(1,(206,138,84))]); save(wall,'wall.webp')
# つくえ・ひきだし：たてに作って横にする。すこし大きな木目
g2,f2,p2=grain(4,1.9,.95)
desk=ramp(g2,[(0,(68,34,16)),(.3,(120,68,34)),(.52,(160,97,52)),(.75,(190,122,70)),(1,(218,152,96))]).transpose(1,0,2); save(desk,'desk.webp')
# ドア：灰色がかった こげ茶
g3,_,_=grain(8,.6,1.1,.09)
door=ramp(g3,[(0,(62,38,22)),(.3,(104,68,42)),(.52,(134,91,58)),(.75,(156,110,72)),(1,(182,136,94))]); save(door,'door.webp')
# ゆか：いた張り
fl=np.zeros((N,N,3)); ro=np.zeros((N,N)); n=8; h=N//n
for i in range(n):
    g4=np.roll(np.roll(g2.T if i%2 else g3.T,rng.integers(N),1),rng.integers(N),0)[i*h:(i+1)*h]
    tone=rng.uniform(-.07,.07,3); cuts=sorted((rng.integers(0,N)+np.arange(2)*N//2+rng.integers(-60,60,2))%N)
    row=np.zeros((h,N,3)); t=np.zeros(N); t[:]=tone[0]; t[cuts[0]:cuts[1]]=tone[1]
    row=ramp(g4+t[None],[(0,(58,28,13)),(.3,(108,58,28)),(.52,(148,86,44)),(.75,(176,110,62)),(1,(206,142,88))])
    e=np.minimum(np.arange(h),h-1-np.arange(h)); d=np.clip(e/3,0,1)[:,None]*np.ones((1,N))
    for c in cuts: d*=np.clip(np.abs(((np.arange(N)-c+N//2)%N)-N//2)/2.5,0,1)[None]
    row*= (.32+.68*d)[...,None]; fl[i*h:(i+1)*h]=row; ro[i*h:(i+1)*h]=.38+.22*np.clip(1-g4,0,1)+(1-d)*.4
save(fl,'floor.webp')
# つやのむら(緑チャンネルを使う)
r=np.clip(.52-(g2.T-.5)*.7+p2.T*.12+noise(4,3)*.03,0,1)*255; save(np.stack([r]*3,-1),'rough.webp',70)
# けんちゃんの絵：紙の影を消して白くする
im=ImageOps.exif_transpose(Image.open(sys.argv[1])).convert('RGB'); a=np.asarray(im,float)
small=im.resize((192,144)).filter(ImageFilter.MaxFilter(13)).filter(ImageFilter.GaussianBlur(9)).resize(im.size,Image.BICUBIC)
b=a/np.asarray(small,float)*252; b=255*(np.clip(b/255,0,1)**1.35)
b=b[:1084]                               # 下の つくえは切る
d=Image.fromarray(np.clip(b,0,255).astype(np.uint8)); d.save(OUT+'drawing.webp',quality=86,method=6)
# 「カチッ」の文字だけ透明に
k=np.asarray(d.crop((206,862,300,930)).resize((376,272),Image.LANCZOS),float); lum=k.mean(-1); sat=k.max(-1)-k.min(-1)
al=np.clip((165-lum-sat*.8)/70,0,1); o=np.zeros(k.shape[:2]+(4,)); o[...,:3]=40; o[...,3]=al*255
Image.fromarray(o.astype(np.uint8)).save(OUT+'kachi.webp',quality=80)
