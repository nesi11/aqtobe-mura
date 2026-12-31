import json,os,re,io,shutil,glob
from PIL import Image
W=os.path.expanduser('~/w/'); S=W+'site2/'; SRC=W+'site/'
os.makedirs(S,exist_ok=True)
if not os.path.exists(S+'img'): shutil.copytree(SRC+'img',S+'img')
shutil.copy(SRC+'map.json',S+'map.json')
objs=json.load(open(W+'data/all.json')); old=json.load(open(W+'data/old.json'))
ERAS=[
 dict(id=1,roman='I',name='Ежелгі дала',span='б.з.д. III мыңжылдық – б.з.д. III ғ.',text='Қорғандар мен бейіттер — даладағы ең көне «жазба». Ойыл, Қобда, Ырғыз бойындағы обалар бұл өңірде мыңдаған жыл бұрын малшы тайпалар мен сақ-сармат тайпалары өмір сүргенін көрсетеді.'),
 dict(id=2,roman='II',name='Хандар мен батырлар',span='XIV – XVIII ғғ.',text='Ортағасырлық қорымдар, Кіші жүз билеушілері мен батырларының жерленген орындары. Абат-Байтақ, Хан моласы, Асан-Қожа, Қарасақал некропольдері осы кезеңнен басталады.'),
 dict(id=3,roman='III',name='Кесенелер мен жәрмеңкелер',span='XIX ғасыр',text='Даладағы кесенелер мен мешіттер, Көкжар жәрмеңкесі, алғашқы орыс-қазақ училищелері. Киіз үй пішінін тас пен кірпішке көшірген шеберлердің ғасыры.'),
 dict(id=4,roman='IV',name='Жаңа заман мен соғыс',span='1900 – 1990 жж.',text='XX ғасыр басындағы мешіттер мен мектептер, Ақтөбенің өнеркәсіп ғимараттары, Ұлы Отан соғысы мен кеңес кезеңінің ескерткіштері.'),
 dict(id=5,roman='V',name='Тәуелсіздік жылдары',span='1991 – 2024 жж.',text='Тәуелсіздік жылдары тарихи тұлғаларға, батырлар мен ақындарға, қасіретті оқиғалардың құрбандарына қойылған ескерткіштер мен қайта тұрғызылған кесенелер.'),
]
CRED=old['CREDITS']; CRED['VA']['url']='https://visitaktobe.kz'
def kind(t):
    t=t.split(' · ')[0]
    return {'Монументтік өнер':'Ескерткіш','Сәулет ескерткіші':'Сәулет','Инженерлік құрылыс':'Сәулет','Кешен':'Киелі орын','Кесене және қорым':'Киелі орын'}.get(t,t)
def dkey(d):
    if d.startswith('Ақтөбе қаласы'): return 'Ақтөбе қаласы'
    if d.startswith('Ақтөбе облысы'): return 'Әйтеке би ауданы' if 'Талдық' in d else d
    return d
def short(n):
    n=re.sub(r'\s*[:(].*$','',n); return n if len(n)<=34 else n[:32].rsplit(' ',1)[0]+'…'
out=[]
for i,o in enumerate(objs,1):
    o=dict(o); o['no']=i; o['kind']=kind(o['type']); o['dkey']=dkey(o['district']); o['short']=short(o['name'])
    ph=[]
    if o['src']=='old':
        for p in o['photos']:
            if os.path.exists(S+p['src']): ph.append(p)
    else:
        for k,p in enumerate(o['photos']):
            f=f'img/{o["id"]}-{k}.jpg'
            if os.path.exists(S+f): ph.append(dict(src=f,cap=o['name'] if k==0 else '',by=p['by'],page=p['page']))
    o['photos']=ph
    t=f'img/{o["id"]}-t.jpg'
    if ph and not os.path.exists(S+t):
        im=Image.open(S+ph[0]['src']); im.thumbnail((560,560)); im.save(S+t,'JPEG',quality=72)
    o['thumb']=t if ph else ''
    for k in ['src','era_old']: o.pop(k,None)
    out.append(o)

NM='/tmp/vend/node_modules/'
os.makedirs(S+'vendor',exist_ok=True); os.makedirs(S+'fonts',exist_ok=True)
shutil.copy(NM+'three/build/three.module.min.js',S+'vendor/three.module.min.js')
shutil.copy(NM+'leaflet/dist/leaflet.js',S+'vendor/leaflet.js')
shutil.copy(NM+'three/LICENSE',S+'vendor/three.LICENSE'); shutil.copy(NM+'leaflet/LICENSE',S+'vendor/leaflet.LICENSE')
FONTS=''
for fam,ws in [('oswald',[500,600,700]),('golos-text',[400,500,600]),('ibm-plex-mono',[500,600])]:
    for w in ws:
        c=open(NM+f'@fontsource/{fam}/{w}.css').read()
        for blk in re.findall(r'@font-face\s*\{[^}]*\}',c):
            f=re.search(r'url\(\./files/([^)]+\.woff2)\)',blk).group(1)
            if not re.search(r'-(cyrillic|cyrillic-ext|latin|latin-ext)-\d+-normal',f): continue
            shutil.copy(NM+f'@fontsource/{fam}/files/'+f,S+'fonts/'+f)
            FONTS+=blk.replace('./files/','fonts/').replace('format(woff2)',"format('woff2')")+'\n'
places=open(W+'data/places.js').read()
places=json.loads(re.sub(r"'",'"',places[places.find('['):]).rstrip(';'))
D=dict(eras=ERAS,credits=CRED,places=places,objects=out)
data='window.D='+json.dumps(D,ensure_ascii=False,separators=(',',':'))+';'
css=open(W+'data/lf.css').read()+'\n'+FONTS+'\n'+''.join(open(W+'src2/'+f).read() for f in ['head.css','pages.css'])+open('/tmp/mob.css').read()+open(W+'src2/tail.css').read()
js=open(W+'src2/app.js').read()
shutil.copy(W+'src2/journey.js',S+'journey.js')
ic=lambda p:f'<svg viewBox="0 0 24 24">{p}</svg>'
html=f'''<!DOCTYPE html>
<html lang="kk">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Aqtöbe Mūra · 100 нысан</title>
<meta name="claude:search" content="Ақтөбе облысының 100 тарихи-мәдени нысанының қазақ тіліндегі сайты: 3D дала жолы (4500 жыл бір жолмен), дәуір құлпытасы, нысандар реестрі, нысан паспорты және облыс картасы. Мұра каталогы, ескерткіштер тізімі, интерактивті хронология.">
<meta name="color-scheme" content="light">
<meta name="description" content="Ақтөбе облысының 100 тарихи-мәдени нысаны: хронология, дәуірлер, карта, дереккөздер.">
<meta name="theme-color" content="#0D1110">
<script type="importmap">{{"imports":{{"three":"./vendor/three.module.min.js"}}}}</script>
<style>{css}</style>
</head>
<body>
<a class="skip" href="#app">Мазмұнға өту</a>
<header class="top">
  <a class="brand" href="#home"><svg viewBox="-1.5 -1.5 3 3" aria-hidden="true"><g fill="none" stroke="currentColor"><circle r="1" stroke-width=".22"/><path d="M-.72 -.22Q0 -.6 .72 -.22M-.72 .22Q0 .6 .72 .22M-.22 -.72Q-.6 0 -.22 .72M.22 -.72Q.6 0 .22 .72" stroke-width=".12"/></g></svg><b>AQTÖBE MŪRA</b><span>100 нысан</span></a>
  <nav class="nav" aria-label="Негізгі мәзір"><a href="#home" data-nav="home">Басты бет</a><a href="#nysandar" data-nav="nysandar">Реестр</a><a href="#karta" data-nav="karta">Карта</a><a href="#derekkozder" data-nav="derekkozder">Дереккөздер</a></nav>
  <button class="qbtn" id="qbtn" aria-label="Іздеу"><svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></button>
</header>
<main id="app" tabindex="-1"></main>
<nav class="tabbar" aria-label="Мобиль мәзір">
  <a href="#home" data-nav="home">{ic('<path d="M3 11 12 4l9 7v9h-6v-6H9v6H3z"/>')}Басты</a>
  <a href="#nysandar" data-nav="nysandar">{ic('<path d="M4 6h16M4 12h16M4 18h16"/>')}Реестр</a>
  <a href="#karta" data-nav="karta">{ic('<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14"/>')}Карта</a>
  <a href="#derekkozder" data-nav="derekkozder">{ic('<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7"/>')}Дерек</a>
</nav>
<script src="vendor/leaflet.js"></script>
<script>{data}</script>
<script>{js}</script>
</body>
</html>'''
open(S+'index.html','w').write(html)
print(len(html), sum(1 for o in out if o['photos']), 'with photo;', sum(1 for o in out if o.get('approx')),'approx')
