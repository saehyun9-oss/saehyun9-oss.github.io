from PIL import Image
import numpy as np
from scipy import ndimage as nd
IMG='handoff/닫힌순환_자료/원본그림/%d.webp'   # 저장소 맨 위 폴더에서 실행
OUT='cut/'   # 결과 폴더(저장소 맨 위에 생김, 올리지 말 것)
def mask(n):
    a=np.array(Image.open(IMG%n).convert('RGB')).astype(int)
    g=a.mean(2); sat=a.max(2)-a.min(2)
    if n in (11,12):
        m1=nd.uniform_filter(g,9); m2=nd.uniform_filter(g*g,9); sd=np.sqrt(np.maximum(0,m2-m1*m1))
        nl=(sat<18)&(g>170)
        cand=nl&((sd>6)|(g>236)|(g<207))
    elif n in (14,15):
        cand=((sat<34)&(g>95))|(g>238)
    elif n in (16,18,19,21,22,23):
        cand=(g>243)&(sat<14)
    else:
        cand=(g>232)&(sat<22)
    lab,k=nd.label(cand)
    sizes=nd.sum(np.ones_like(lab),lab,range(1,k+1))
    border=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
    big=set((np.nonzero(sizes>(300 if n in (11,12) else 4000))[0]+1).tolist())
    bg=np.isin(lab,list(border|big))
    if n not in (11,12):
        # 팔다리 사이에 갇힌 흰 공간: 주변이 어두운 옷/머리면 배경으로 (눈 흰자는 주변이 피부라 남김)
        for i in range(k):
            if i+1 in border or i+1 in big or sizes[i]<60: continue
            comp=lab==i+1
            sl=nd.find_objects(comp.astype(int))[0]
            y0,y1=max(0,sl[0].start-6),sl[0].stop+6; x0,x1=max(0,sl[1].start-6),sl[1].stop+6
            c=comp[y0:y1,x0:x1]; ring=nd.binary_dilation(c,iterations=5)&~c
            if g[y0:y1,x0:x1][ring].mean()<150: bg|=comp
    fig=~bg
    fig=nd.binary_opening(fig,iterations=2)
    fig=nd.binary_closing(fig,iterations=1)
    lab2,k2=nd.label(fig); s2=nd.sum(fig,lab2,range(1,k2+1))
    core=(g<110)|(sat>40)
    cs=nd.sum(core,lab2,range(1,k2+1))
    keep=np.isin(lab2,(np.nonzero((s2>1500)&(cs>800))[0]+1).tolist())
    near=nd.binary_dilation(keep,iterations=8)
    extra=[i+1 for i in range(k2) if s2[i]>1200 and cs[i]<=800 and near[lab2==i+1].mean()>0.02 and (n in (11,12))]
    fig=keep|np.isin(lab2,extra)
    fig=nd.binary_closing(fig,iterations=3)
    return a,fig
for n in [10,11,12,13,14,15,16,18,19,21,22,23]:
    a,fig=mask(n)
    # 부드러운 가장자리
    al=nd.gaussian_filter(fig.astype(float),0.8)
    rgba=np.dstack([a,(al*255).astype(int)]).astype('uint8')
    Image.fromarray(rgba,'RGBA').save(OUT+'m%d.png'%n)
    np.save(OUT+'f%d.npy'%n,fig)
    print(n,'top-row fig px',fig[0].sum(),fig[:3].sum())
