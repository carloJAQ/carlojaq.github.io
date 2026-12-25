import json,math,random,collections
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter,map_coordinates
from shapely.geometry import LineString,Point,Polygon,box,MultiLineString
from shapely.ops import unary_union
from shapely.strtree import STRtree
from shapely import affinity
random.seed(5)
o=json.load(open('rb.json'));LA,LO=-40.334,-72.955;H=1250
kx=111320*math.cos(math.radians(LA));ky=110950
X=lambda c:((c[0]-LO)*kx,-(c[1]-LA)*ky)
zona=box(-H,-H,H,H)
def lines(g):
    t=g['type'];c=g['coordinates'];return [c] if t=='LineString' else c if t=='MultiLineString' else []
def polys(e):
    g=e['g'];c=[g['coordinates']] if g['type']=='Polygon' else g['coordinates'] if g['type']=='MultiPolygon' else []
    return [Polygon([X(q) for q in p[0]],[[X(q) for q in h] for h in p[1:] if len(h)>3]).buffer(0) for p in c if len(p[0])>3]
def capa(k,f): return unary_union([p.buffer(.05) for e in o[k] if f(e['p']) for p in polys(e)]).intersection(zona)
flat=lambda g:[p for p in (g.geoms if hasattr(g,'geoms') else [g]) if p.geom_type=='Polygon' and not p.is_empty]
agua=capa('water',lambda p:p['class']!='swimming_pool');bosque=capa('landcover',lambda p:p['class']=='wood')
print({(e['p'].get('class'),e['p'].get('subclass')) for e in o['landcover']})
parque=capa('landcover',lambda p:p['class']=='grass' and p.get('subclass') in('park','garden','village_green','recreation_ground'))
cancha=capa('landuse',lambda p:p['class'] in('pitch','track','playground'))
resi=capa('landuse',lambda p:p['class']=='residential');noCasa=capa('landuse',lambda p:p['class'] in('school','cemetery','hospital','industrial','quarry','pitch','track'))
# ---- calles: se unen, se cortan en las esquinas y se les devuelve clase, sentido y nombre
ANCHO={'motorway':8,'primary':8,'secondary':8,'tertiary':8,'minor':6.6,'service':4.6,'track':3.6}
src=[]
for e in o['transportation']:
    p=e['p'];
    if p['class'] not in ANCHO: continue
    for l in lines(e['g']):
        q=[X(c) for c in l]
        if len(q)>1: src.append((LineString(q),p))
ls=[l for l,_ in src]
# pegar puntas sueltas a menos de 1,2 m
pt=collections.defaultdict(list);nod=[]
R=lambda v:(round(v[0]),round(v[1]))
def pega(c):
    k=(int(c[0]//2),int(c[1]//2))
    for i in(-1,0,1):
        for j in(-1,0,1):
            for q in pt[(k[0]+i,k[1]+j)]:
                if math.dist(q,c)<1.3:return q
    pt[k].append(c);return c
ls2=[]
for l in ls:
    c=[pega(q) for q in l.coords];d=[c[0]]
    for q in c[1:]:
        if q!=d[-1]:d.append(q)
    ls2.append(LineString(d) if len(d)>1 else l)
U=unary_union(ls2);tree=STRtree(ls2)
names=[(LineString([X(c) for c in l]),e['p']['name']) for e in o['transportation_name'] if e['p'].get('name') for l in lines(e['g']) if len(l)>1];nt=STRtree([a for a,_ in names])
cand=[]
for s in U.geoms:
    s=s.intersection(zona)
    if s.geom_type!='LineString' or s.length<.6: continue
    m=s.interpolate(.5,normalized=True);b=None
    for i in tree.query(m.buffer(2)):
        d=ls2[i].distance(m)
        if d<1 and (b is None or d<b[0]-.05): b=(d,i)
    if b is None: continue
    l,p=ls2[b[1]],src[b[1]][1];c=[(round(x,1),round(z,1)) for x,z in s.coords]
    if p.get('oneway')==1 and l.project(Point(c[0]))>l.project(Point(c[-1])): c.reverse()
    nm='';bd=7
    for i in nt.query(m.buffer(7)):
        d=names[i][0].distance(m)
        if d<bd and names[i][0].distance(s.interpolate(.2,normalized=True))<9:bd=d;nm=names[i][1]
    cand.append({'c':c,'k':p['class'],'o':1 if p.get('oneway')==1 else 0,'b':1 if p.get('brunnel')=='bridge' else 0,'s':1 if p.get('surface')=='unpaved' or p['class']=='track' else 0,'n':nm})
# unir tramos de grado 2 iguales
while True:
    g=collections.defaultdict(list)
    for i,e in enumerate(cand): g[e['c'][0]].append(i);g[e['c'][-1]].append(i)
    hecho=set();quita=set()
    for n,v in g.items():
        if len(v)!=2 or v[0]==v[1] or hecho&set(v): continue
        a,b=cand[v[0]],cand[v[1]]
        if any(a[k]!=b[k] for k in'kobs') or (a['n']!=b['n'] and a['n'] and b['n']): continue
        if a['o'] and not(a['c'][-1]==n and b['c'][0]==n) and not(b['c'][-1]==n and a['c'][0]==n): continue
        if b['c'][-1]==n and a['c'][0]==n:a,b=b,a;v=v[::-1]
        ca=a['c'] if a['c'][-1]==n else a['c'][::-1];cb=b['c'] if b['c'][0]==n else b['c'][::-1]
        cand[v[0]]={**a,'c':ca+cb[1:],'n':a['n'] or b['n']};quita.add(v[1]);hecho|=set(v)
    if not quita:break
    cand=[e for i,e in enumerate(cand) if i not in quita]
# duplicados de borde de cuadro
uni=[];
for e in sorted(cand,key=lambda e:-LineString(e['c']).length):
    l=LineString(e['c'])
    if l.length<12 and any(u['L'].buffer(1.2).contains(l) for u in uni):continue
    e['L']=l;uni.append(e)
nid={};N=[]
def nn(c):
    if c not in nid:nid[c]=len(N);N.append(c)
    return nid[c]
E=[];nms=[''];red=[]
for e in uni:
    if e['n'] not in nms:nms.append(e['n'])
    l=e['L'].simplify(.25);E.append([nn(e['c'][0]),nn(e['c'][-1]),e['k'],e['o'],e['b'],e['s'],nms.index(e['n']),[round(v,1) for c in l.coords for v in c]]);red.append((l,ANCHO[e['k']],e))
# componente principal
ad=collections.defaultdict(set)
for a in E:ad[a[0]].add(a[1]);ad[a[1]].add(a[0])
vis=set();comp=[]
for i in range(len(N)):
    if i in vis:continue
    st=[i];s=set()
    while st:
        x=st.pop()
        if x in s:continue
        s.add(x);st+=ad[x]
    vis|=s;comp.append(len(s))
print('nodos',len(N),'tramos',len(E),'componentes',sorted(comp)[-6:],'puentes',[(round(e['L'].length),e['n'],e['c'][0],e['c'][-1]) for e in uni if e['b']])
# ---- relieve
D=np.zeros((768,1024))
for i,x in enumerate(range(4870,4874)):
    for j,y in enumerate(range(10200,10203)):
        a=np.asarray(Image.open(f'd_{x}_{y}.png').convert('RGB')).astype(float);D[j*256:j*256+256,i*256:i*256+256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
D=gaussian_filter(D,4.5);PAS=20;G=2*H//PAS+1;n14=2**14
v=np.linspace(-H,H,G);xx,zz=np.meshgrid(v,v);lon=xx/kx+LO;lat=-zz/ky+LA
px=((lon+180)/360*n14-4870)*256-.5;py=((1-np.arcsinh(np.tan(np.radians(lat)))/math.pi)/2*n14-10200)*256-.5
T=map_coordinates(D,[py,px],order=1,mode='nearest')
rio=max(flat(agua),key=lambda p:p.area);dw=np.array([[rio.distance(Point(x,z)) if not rio.contains(Point(x,z)) else -rio.boundary.distance(Point(x,z)) for x in v] for z in v])
niv=round(float(np.percentile(T[dw<0],30)),1);print('relieve',T.min(),T.max(),'río',niv,'plaza',T[G//2-5:G//2+5,G//2-8].mean())
T=np.maximum(T,niv+1.2+np.clip(dw,0,60)*.03);T=np.where(dw<-4,niv-2.5,np.where(dw<18,np.minimum(T,niv+1.2+np.clip(dw,0,18)*.25),T));
# ---- edificios mapeados
ed=[];gs=[]
for e in o['building']:
    for p in polys(e):
        p=p.simplify(.4)
        if p.area<25 or not zona.contains(p) or any(p.intersection(q).area>.5*p.area for q in gs[-60:]):continue
        gs.append(p);ed.append([round(q,1) for c in list(p.exterior.coords)[:-1] for q in c]);
print('edificios',len(ed))
# algunos edificios están dibujados corridos en el mapa y pisan la calle: se recortan a la vereda
pista=unary_union([l.buffer(w/2+1.2) for l,w,e in red if e['k'] not in('service','track')]);ed2=[];gs2=[]
for p in gs:
    if p.intersects(pista):
        q=[g for g in flat(p.difference(pista)) if g.area>18]
        if not q:continue
        p=max(q,key=lambda g:g.area).simplify(.4)
    gs2.append(p);ed2.append([round(q,1) for c in list(p.exterior.coords)[:-1] for q in c])
print('recortados',sum(a!=b for a,b in zip(gs,gs2)),'quedan',len(ed2));ed,gs=ed2,gs2
# ---- casas en los sitios donde no hay edificio mapeado
vias=unary_union([l.buffer(w/2+1.9) for l,w,_ in red]);ev=unary_union([Point(152,-537).buffer(27),agua.buffer(12),bosque,parque,cancha,noCasa]+[g.buffer(1.5) for g in gs])
from shapely.prepared import prep
pv,pe,pr=prep(vias),prep(ev),prep(resi.buffer(5));grid=collections.defaultdict(list);casas=[]
plaza=(-150,-30)
for l,w,e in sorted(red,key=lambda r:list(ANCHO).index(r[2]['k'])):
    if e['b'] or e['k'] in('service','track','motorway'):continue
    for lado in(-1,1):
        s=random.uniform(6,10)
        while s<l.length-4:
            p=l.interpolate(s);q=l.interpolate(min(l.length,s+.5));p0=l.interpolate(max(0,s-.5));a=math.atan2(q.y-p0.y,q.x-p0.x)
            dc=math.hypot(p.x-plaza[0],p.y-plaza[1]);cen=dc<330 and e['k']!='minor' or dc<190
            f=random.uniform(9,15) if cen else random.uniform(6.5,9.5);d=random.uniform(9,14) if cen else random.uniform(6.5,9)
            off=w/2+(2.2 if cen else random.uniform(4.2,6.5))+d/2;x=p.x-math.sin(a)*off*lado;z=p.y+math.cos(a)*off*lado
            s+=f+(.4 if cen else random.uniform(3,6))
            if not pr.contains(Point(x,z)) or random.random()<.06:continue
            r=affinity.translate(affinity.rotate(box(-f/2,-d/2,f/2,d/2),a,use_radians=True,origin=(0,0)),x,z)
            if pv.intersects(r) or pe.intersects(r):continue
            k=(int(x//20),int(z//20))
            if any(r.intersects(o2) for i in(-1,0,1) for j in(-1,0,1) for o2 in grid[(k[0]+i,k[1]+j)]):continue
            grid[k].append(r);tipo=(2 if cen and random.random()<.55 else 1 if cen else 3 if random.random()<.16 else 0)
            ang=a+(math.pi if lado<0 else 0)   # el frente (−z local) mira a la calle
            casas.append([round(x,1),round(z,1),round(ang,2),round(f,1),round(d,1),tipo])
print('casas',len(casas))
# ---- árboles
arb=[];occ=unary_union([Point(152,-537).buffer(22),vias]+[g.buffer(3) for g in gs]);po=prep(occ);pagua=prep(agua.buffer(4))
def echa(g,cada,t,mx=9999):
    for p in flat(g):
        x0,z0,x1,z1=p.bounds;pp=prep(p)
        for _ in range(min(mx,int((x1-x0)*(z1-z0)/cada))):
            q=Point(random.uniform(x0,x1),random.uniform(z0,z1))
            if pp.contains(q) and not po.contains(q) and not pagua.contains(q):arb.append([round(q.x,1),round(q.y,1),t])
echa(bosque,75,0);echa(parque,190,1)
libre=zona.difference(unary_union([resi,bosque,agua,noCasa,cancha]));echa(libre,4200,0)
patio=resi.difference(unary_union([parque,cancha]));pc=[o2 for g in grid.values() for o2 in g];ct=STRtree(pc)
n0=len(arb);echa(patio,620,1);arb=arb[:n0]+[a for a in arb[n0:] if not len(ct.query(Point(a[0],a[1]).buffer(2),predicate='intersects'))]
print('árboles',len(arb))
# ---- lugares y caminitos de plaza
lug=[];ya=set();SI={'attraction','fire_station','town_hall','library','fuel','cemetery','hospital','school','place_of_worship','grocery','stadium','park','bus','sports_centre','lodging'}
for e in o['poi']:
    n=e['p'].get('name');c=e['p']['class']
    if not n or n in ya or c not in SI or e['g']['type']!='Point':continue
    x,z=X(e['g']['coordinates'])
    if abs(x)<H-40 and abs(z)<H-40:ya.add(n);lug.append([n,c,round(x,1),round(z,1)])
ps=parque.buffer(2);send=[]
for e in o['transportation']:
    if e['p']['class']=='path':
        for l in lines(e['g']):
            l=LineString([X(c) for c in l]).intersection(ps)
            for q in(l.geoms if hasattr(l,'geoms') else [l]):
                if q.geom_type=='LineString' and q.length>4:send.append([round(a,1) for c in q.simplify(.3).coords for a in c])
P=lambda g,t=1:[[round(a,1) for c in list(p.simplify(t).exterior.coords)[:-1] for a in c] for p in flat(g) if p.area>60]
J=dict(h=H,paso=PAS,rio=niv,alt=[int(round(t*10)) for t in T.ravel()],nodos=[a for c in N for a in c],tramos=E,nombres=nms,agua=P(agua),parques=P(parque,.5),canchas=P(cancha,.5),edificios=ed,casas=casas,arboles=arb,lugares=lug,senderos=send)
json.dump(J,open('riobueno.json','w'),ensure_ascii=False,separators=(',',':'));import os,gzip;print(os.path.getsize('riobueno.json'),len(gzip.compress(open('riobueno.json','rb').read())))
for l in lug:print(l,end=' ')
# ---- satélite
n15=2**15;xs=sorted({int(f.split('_')[0]) for f in os.listdir('sat')});ys=sorted({int(f.split('_')[1][:-4]) for f in os.listdir('sat')});M=Image.new('RGB',(256*len(xs),256*len(ys)))
for i,x in enumerate(xs):
    for j,y in enumerate(ys):M.paste(Image.open(f'sat/{x}_{y}.jpg').convert('RGB'),(i*256,j*256))
tx=lambda x:((x/kx+LO+180)/360*n15-xs[0])*256;ty=lambda z:((1-math.asinh(math.tan(math.radians(-z/ky+LA)))/math.pi)/2*n15-ys[0])*256
M.crop((int(tx(-H)),int(ty(-H)),int(tx(H)),int(ty(H)))).resize((768,768),Image.BICUBIC).save('terreno.webp',quality=82);M.resize((900,900*len(ys)//len(xs))).save('sat.png');print(os.path.getsize('terreno.webp'))
