from PIL import Image
import numpy as np, json
from scipy import ndimage as nd
IMG='handoff/닫힌순환_자료/원본그림/%d.webp'   # 저장소 맨 위 폴더에서 실행
P=160
def runs(v):
    r=[];s=None
    for i,x in enumerate(list(v)+[0]):
        if x and s is None: s=i
        if not x and s is not None:
            if i-s>=4: r.append((s,i))
            s=None
    return r
poses={}
for n in [10,11,12,13,14,15,16,18,19,21,22,23]:
    a=np.array(Image.open(IMG%n).convert('RGB')).astype(np.uint8)
    fig=np.load('cut/f%d.npy'%n)
    H,W=fig.shape
    # 잘린 가장자리까지 다시 채움(열림 연산이 깎은 2~3px)
    for k in range(3):
        fig[k,:]=fig[3,:]; fig[-1-k,:]=fig[-4,:]; fig[:,k]=fig[:,3]; fig[:,-1-k]=fig[:,-4]
    # 패딩 + 거울 복사
    A=np.pad(a,((P,P),(P,P),(0,0)),mode='symmetric')
    F=np.pad(fig,((P,P),(P,P)),constant_values=False)
    ext=np.zeros_like(F)
    spikes=np.zeros_like(F)
    for side in ((('left','right') if n in (10,13) else ('top','left','right'))):
        v=fig[0,:] if side=='top' else fig[:,0] if side=='left' else fig[:,-1]
        for s,e in runs(v):
            L=e-s
            if side=='top' and n in (11,12):
                # 뾰족 머리: 잘린 가닥마다 끝이 뾰족한 삼각형으로 이어 그림
                h=int(min(P-5,max(18,L*1.8)))
                for d in range(h):
                    half=L/2*(1-d/h); c=(s+e)/2
                    x0,x1=int(P+c-half),int(P+c+half)+1
                    spikes[P-1-d,x0:x1]=True
                continue
            depth=min(P-5,max(10,L*0.42)); c=(s+e)/2; h=L/2+2
            for t in range(s-2,e+2):
                q=1-((t-c)/h)**2
                if q<=0: continue
                dd=int(depth*np.sqrt(q))
                if side=='top': ext[P-dd:P,P+t]=True
                elif side=='left': ext[P+t,P-dd:P]=True
                else: ext[P+t,P+W:P+W+dd]=True
    if n in (11,12):
        lab0,k0=nd.label(~fig); sz=nd.sum(~fig,lab0,range(1,k0+1)); small=[i+1 for i in range(k0) if sz[i]<4000]
        F[P:P+H,P:P+W]|=np.isin(lab0,small)
    # 가닥은 그 자리 머리색(가장 어두운 색)으로
    full=F|ext|spikes
    A2=A.copy()
    if spikes.any():
        hair=np.median(a[:40][fig[:40]&(a[:40].mean(2)<60)],axis=0) if (fig[:40]&(a[:40].mean(2)<60)).any() else np.array([10,10,10])
        A2[spikes]=hair.astype(np.uint8)
    alpha=nd.gaussian_filter(full.astype(float),0.8)
    rgba=np.dstack([A2,(alpha*255).astype(np.uint8)])
    img=Image.fromarray(rgba,'RGBA')
    # 자세 나누기
    lab,k=nd.label(nd.binary_dilation(full,iterations=10))
    if n==12:
        yy,xx=np.mgrid[0:full.shape[0],0:full.shape[1]]
        left=((yy-P<450)&(xx-P<292))|((yy-P>=450)&(xx-P<385))
        ar=nd.sum(full,lab,range(1,k+1)); big=lab==(1+int(np.argmax(ar)))
        lab=np.where(big&~left&(xx-P<741),k+1,np.where(big&(xx-P>=741)&(yy-P<560),0,lab)); k+=1
    objs=nd.find_objects(lab); areas=nd.sum(full,lab,range(1,k+1))
    if n==18:
        yy,xx=np.mgrid[0:full.shape[0],0:full.shape[1]]; X=xx-P
        lab=np.where(full,np.where(X<290,1,np.where(X<630,2,np.where(X<1000,3,4))),0); k=4
    objs=nd.find_objects(lab); areas=nd.sum(full,lab,range(1,k+1))
    bigs=[i+1 for i in range(k) if objs[i] is not None and areas[i]>40000]
    cent={b:nd.center_of_mass(lab==b) for b in bigs}
    for i in range(k):
        if i+1 in bigs or objs[i] is None: continue
        if areas[i]<6000: lab[lab==i+1]=0; continue
        c=nd.center_of_mass(lab==i+1)
        nb=min(bigs,key=lambda b:(cent[b][0]-c[0])**2+(cent[b][1]-c[1])**2)
        lab[lab==i+1]=nb
    objs=nd.find_objects(lab)
    boxes=[(objs[b-1],b) for b in bigs]
    boxes.sort(key=lambda b:(round((b[0][0].start)/200),b[0][1].start))
    lst=[]
    for j,((sy,sx),li) in enumerate(boxes):
        m=(lab==li)&full
        if n in (14,15):
            ys=np.nonzero(m.any(1))[0]; yb=ys.max(); gg=A2.mean(2); ss=A2.max(2).astype(int)-A2.min(2)
            m&=~((np.arange(m.shape[0])[:,None]>yb-40)&(gg>55)&(ss<26))
        sub=np.array(img).copy(); sub[...,3]=np.where(m,sub[...,3],0)
        im=Image.fromarray(sub,'RGBA'); im=im.crop(im.getbbox())
        fn='cut/p%d_%d.png'%(n,j); im.save(fn); lst.append([fn,im.width,im.height])
    poses[n]=lst; print(n,[(l[1],l[2]) for l in lst])
json.dump(poses,open('cut/poses.json','w'))
